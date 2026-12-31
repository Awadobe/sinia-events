import { createClient as createAdminClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { requireEventManager } from "@/lib/auth";

export const dynamic = "force-dynamic";

const admin = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co",
    process.env.SUPABASE_SERVICE_ROLE_KEY || "placeholder"
);
const authClient = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co",
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "placeholder"
);

type CollaboratorRole = "co_host" | "manager" | "check_in";

function parseRole(raw: unknown): CollaboratorRole {
    if (raw === "co_host" || raw === "check_in") return raw;
    return "manager";
}

function getAppUrl(request: NextRequest) {
    if (process.env.NEXT_PUBLIC_APP_URL) return process.env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
    return request.nextUrl.origin.replace(/\/$/, "");
}

async function getEventId(slug: string) {
    const { data } = await admin.from("events").select("id").eq("slug", slug).maybeSingle();
    return data?.id || null;
}

export async function GET(
    request: NextRequest,
    { params }: { params: { slug: string } }
) {
    const access = await requireEventManager(params.slug);
    if (!access.canManageTeam) {
        return NextResponse.json({ error: "Only an event organizer or co-host can view the event team" }, { status: 403 });
    }
    const eventId = await getEventId(params.slug);
    if (!eventId) return NextResponse.json({ error: "Event not found" }, { status: 404 });

    const { data, error } = await admin
        .from("event_collaborators")
        .select("id, email, role, status, accept_token, created_at")
        .eq("event_id", eventId)
        .neq("status", "revoked")
        .order("created_at");
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    const appUrl = getAppUrl(request);
    const collaborators = (data || []).map((item) => ({
        id: item.id,
        email: item.email,
        role: item.role,
        status: item.status,
        created_at: item.created_at,
        invite_url: item.accept_token ? `${appUrl}/event-team/invitations/accept?token=${item.accept_token}` : null,
    }));

    return NextResponse.json(
        { collaborators, is_owner: access.isOwner || access.isAdmin },
        { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
}

export async function POST(
    request: NextRequest,
    { params }: { params: { slug: string } }
) {
    const access = await requireEventManager(params.slug);
    if (!access.canManageTeam) {
        return NextResponse.json({ error: "Only an event organizer or co-host can add collaborators" }, { status: 403 });
    }
    const eventId = await getEventId(params.slug);
    if (!eventId || !access.user) return NextResponse.json({ error: "Event not found" }, { status: 404 });

    const body = await request.json();
    const email = String(body.email || "").trim().toLowerCase();
    const role = parseRole(body.role);
    if (!email || !email.includes("@")) return NextResponse.json({ error: "A valid email is required" }, { status: 400 });

    if (role === "co_host" && !access.isOwner && !access.isAdmin) {
        return NextResponse.json({ error: "Only the event creator can appoint a Co-Host (Event Admin)." }, { status: 403 });
    }

    const { data: profile } = await admin.from("profiles").select("id").ilike("email", email).maybeSingle();
    const { data: collaborator, error } = await admin.from("event_collaborators").upsert({
        event_id: eventId,
        email,
        user_id: profile?.id || null,
        added_by: access.user.id,
        role,
        status: "active",
        accept_token: crypto.randomUUID(),
    }, { onConflict: "event_id,email" }).select("accept_token").single();

    if (error || !collaborator) {
        if (error?.code === "23514" && role === "co_host") {
            return NextResponse.json(
                { error: "Co-Host role requires running migration 31_event_cohost_role.sql in Supabase first." },
                { status: 400 }
            );
        }
        return NextResponse.json({ error: error?.message || "Could not add this team member." }, { status: 500 });
    }

    const appUrl = getAppUrl(request);
    const acceptancePath = `/event-team/invitations/accept?token=${collaborator.accept_token}`;
    const inviteUrl = `${appUrl}${acceptancePath}`;
    const callbackUrl = `${appUrl}/auth/confirm?next=${encodeURIComponent(acceptancePath)}`;
    const { error: emailError } = await authClient.auth.signInWithOtp({
        email,
        options: { shouldCreateUser: true, emailRedirectTo: callbackUrl },
    });

    if (emailError) console.error("Event collaborator invitation email failed:", emailError);
    return NextResponse.json({
        status: "added",
        invite_url: inviteUrl,
        email_sent: !emailError,
        email_notice: !emailError
            ? null
            : `Access was added, but the sign-in email was not delivered: ${emailError.message}. You can copy and share their invite link directly.`,
    }, { status: 201 });
}

export async function PATCH(
    request: NextRequest,
    { params }: { params: { slug: string } }
) {
    const access = await requireEventManager(params.slug);
    if (!access.canManageTeam) {
        return NextResponse.json({ error: "Only an event organizer or co-host can update roles" }, { status: 403 });
    }
    const eventId = await getEventId(params.slug);
    if (!eventId) return NextResponse.json({ error: "Event not found" }, { status: 404 });

    const body = await request.json();
    const collaboratorId = String(body.id || "").trim();
    const role = parseRole(body.role);
    if (!collaboratorId) return NextResponse.json({ error: "Collaborator ID is required" }, { status: 400 });

    if (role === "co_host" && !access.isOwner && !access.isAdmin) {
        return NextResponse.json({ error: "Only the event creator can appoint a Co-Host (Event Admin)." }, { status: 403 });
    }

    if (!access.isOwner && !access.isAdmin) {
        const { data: target } = await admin
            .from("event_collaborators")
            .select("role")
            .eq("id", collaboratorId)
            .eq("event_id", eventId)
            .maybeSingle();
        if (target?.role === "co_host") {
            return NextResponse.json({ error: "Only the event creator can change another Co-Host's role." }, { status: 403 });
        }
    }

    const { error } = await admin
        .from("event_collaborators")
        .update({ role })
        .eq("id", collaboratorId)
        .eq("event_id", eventId);

    if (error) {
        if (error.code === "23514" && role === "co_host") {
            return NextResponse.json(
                { error: "Co-Host role requires running migration 31_event_cohost_role.sql in Supabase first." },
                { status: 400 }
            );
        }
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ success: true });
}

export async function DELETE(
    request: NextRequest,
    { params }: { params: { slug: string } }
) {
    const access = await requireEventManager(params.slug);
    if (!access.canManageTeam) {
        return NextResponse.json({ error: "Only an event organizer or co-host can remove collaborators" }, { status: 403 });
    }
    const eventId = await getEventId(params.slug);
    const collaboratorId = request.nextUrl.searchParams.get("id");
    if (!eventId || !collaboratorId) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

    if (!access.isOwner && !access.isAdmin) {
        const { data: target } = await admin
            .from("event_collaborators")
            .select("role")
            .eq("id", collaboratorId)
            .eq("event_id", eventId)
            .maybeSingle();
        if (target?.role === "co_host") {
            return NextResponse.json({ error: "Only the event creator can remove a Co-Host." }, { status: 403 });
        }
    }

    const { error } = await admin.from("event_collaborators").update({ status: "revoked" }).eq("id", collaboratorId).eq("event_id", eventId);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true });
}
