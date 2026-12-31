import type { SupabaseClient, User } from "@supabase/supabase-js";
import { findAvailableSlug } from "@/lib/slugs";

export type HostRecord = {
    id: string;
    type: "individual" | "organization";
    name: string;
    slug: string;
    description: string | null;
    logo_url: string | null;
};

/**
 * Guarantees every authenticated user has a personal host profile so they can
 * immediately create and manage events (even if a DB signup trigger missed them).
 */
export async function ensurePersonalHost(
    admin: SupabaseClient,
    user: User
): Promise<HostRecord | null> {
    const { data: existingMembership } = await admin
        .from("host_organizers")
        .select("host:hosts!inner(id, type, name, slug, description, logo_url)")
        .eq("user_id", user.id)
        .eq("hosts.type", "individual")
        .limit(1)
        .maybeSingle();

    const existingHost = Array.isArray(existingMembership?.host)
        ? existingMembership?.host[0]
        : existingMembership?.host;
    if (existingHost) {
        return existingHost as HostRecord;
    }

    const { data: profile } = await admin
        .from("profiles")
        .select("name, org_name, bio, avatar_url")
        .eq("id", user.id)
        .maybeSingle();

    const displayName =
        profile?.org_name?.trim() ||
        profile?.name?.trim() ||
        (user.user_metadata?.full_name as string | undefined)?.trim() ||
        (user.user_metadata?.name as string | undefined)?.trim() ||
        user.email?.split("@")[0] ||
        "Event Organizer";

    const fallbackSlugBase = `organizer-${user.id.slice(0, 8)}`;
    const slug = await findAvailableSlug(fallbackSlugBase, async (candidate) => {
        const { data } = await admin.from("hosts").select("id").eq("slug", candidate).maybeSingle();
        return Boolean(data);
    });

    const { data: createdHost, error: hostError } = await admin
        .from("hosts")
        .insert({
            type: "individual",
            name: displayName,
            slug,
            description: profile?.bio || null,
            logo_url: profile?.avatar_url || null,
            status: "active",
            created_by: user.id,
        })
        .select("id, type, name, slug, description, logo_url")
        .single();

    if (hostError || !createdHost) {
        console.error("Failed to auto-provision personal host:", hostError);
        return null;
    }

    const { error: memberError } = await admin
        .from("host_organizers")
        .upsert({ host_id: createdHost.id, user_id: user.id, added_by: user.id });

    if (memberError) {
        console.error("Failed to link auto-provisioned personal host:", memberError);
        return null;
    }

    return createdHost as HostRecord;
}
