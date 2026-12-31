import { createClient } from "@/lib/supabase/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { ProfileForm } from "./profile-form";
import {
    Ticket,
    Trophy,
    Calendar,
    ExternalLink,
    QrCode,
    CheckCircle2,
    Flame,
    Star,
    Award,
} from "lucide-react";
import Link from "next/link";
import { format } from "date-fns";
import { SiteHeader } from "@/components/site-header";

export const revalidate = 0;

function getAchievements(totalRegistered: number, totalAttended: number) {
    const achievements: {
        id: string;
        label: string;
        desc: string;
        tint: string;
        iconColor: string;
    }[] = [];

    if (totalRegistered >= 1) {
        achievements.push({
            id: "registered",
            label: "First RSVP",
            desc: "Registered for your first event",
            tint: "bg-[#FDF0EB]",
            iconColor: "text-[#D95D39]",
        });
    }
    if (totalAttended >= 1) {
        achievements.push({
            id: "checkin",
            label: "First Check-In",
            desc: "Attended your first event",
            tint: "bg-[#EAF5EE]",
            iconColor: "text-[#2F7D57]",
        });
    }
    if (totalAttended >= 3) {
        achievements.push({
            id: "active",
            label: "Active Member",
            desc: "Attended 3+ events",
            tint: "bg-[#FBF4E6]",
            iconColor: "text-[#C58225]",
        });
    }
    if (totalAttended >= 5) {
        achievements.push({
            id: "star",
            label: "Community Star",
            desc: "Attended 5+ events",
            tint: "bg-[#EEF0FA]",
            iconColor: "text-[#4353B7]",
        });
    }
    if (totalAttended >= 10) {
        achievements.push({
            id: "champion",
            label: "Radius Champion",
            desc: "Attended 10+ events",
            tint: "bg-[#FBF4E6]",
            iconColor: "text-[#945E14]",
        });
    }

    return achievements;
}

function AchievementIcon({ id, className }: { id: string; className: string }) {
    switch (id) {
        case "registered":
            return <Ticket className={className} />;
        case "checkin":
            return <CheckCircle2 className={className} />;
        case "active":
            return <Flame className={className} />;
        case "star":
            return <Star className={className} />;
        default:
            return <Award className={className} />;
    }
}

type TicketEvent = {
    title: string;
    date: string;
    slug: string;
    public_slug?: string | null;
    location: string | null;
    event_type: string | null;
    host?: { slug: string } | { slug: string }[] | null;
};

function getEventPublicHref(event: TicketEvent) {
    const host = Array.isArray(event.host) ? event.host[0] : event.host;
    if (host?.slug && event.public_slug) {
        return `/hosts/${host.slug}/events/${event.public_slug}`;
    }
    return `/events/${event.slug}`;
}

export default async function UserProfilePage() {
    const supabase = createClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
        redirect("/login?next=/profile");
    }

    const admin = createAdminClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co",
        process.env.SUPABASE_SERVICE_ROLE_KEY || "placeholder"
    );

    const [{ data: profile }, { data: platformAdmin }] = await Promise.all([
        admin.from("profiles").select("*").eq("id", user.id).maybeSingle(),
        user.email
            ? admin
                  .from("platform_admins")
                  .select("id")
                  .ilike("email", user.email)
                  .maybeSingle()
            : Promise.resolve({ data: null }),
    ]);

    const ticketSelect = `
            id,
            status,
            checked_in,
            created_at,
            events (
                title,
                date,
                slug,
                public_slug,
                location,
                event_type,
                host:hosts (
                    slug
                )
            )
        `;

    const [{ data: ticketsByUserId }, { data: ticketsByEmail }] = await Promise.all([
        admin
            .from("registrations")
            .select(ticketSelect)
            .eq("user_id", user.id)
            .order("created_at", { ascending: false }),
        user.email
            ? admin
                  .from("registrations")
                  .select(ticketSelect)
                  .ilike("email", user.email)
                  .order("created_at", { ascending: false })
            : Promise.resolve({ data: [] }),
    ]);

    const ticketMap = new Map<string, NonNullable<typeof ticketsByUserId>[number]>();
    for (const t of [...(ticketsByUserId || []), ...(ticketsByEmail || [])]) {
        if (!ticketMap.has(t.id)) ticketMap.set(t.id, t);
    }
    const userTickets = Array.from(ticketMap.values()).sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );

    const totalRegistered = userTickets.length;
    const totalAttended = userTickets.filter((t) => t.checked_in).length;
    const confirmedTickets = userTickets.filter((t) => t.status === "confirmed").length;
    const achievements = getAchievements(totalRegistered, totalAttended);

    const now = new Date();
    const upcomingTickets = userTickets.filter((t) => {
        const event = (Array.isArray(t.events) ? t.events[0] : t.events) as TicketEvent | null;
        return event && new Date(event.date) >= now;
    });
    const pastTickets = userTickets.filter((t) => {
        const event = (Array.isArray(t.events) ? t.events[0] : t.events) as TicketEvent | null;
        return event && new Date(event.date) < now;
    });

    return (
        <div className="min-h-screen bg-[#FAF9F5] text-[#141311]">
            <SiteHeader
                isAuthenticated={true}
                isPlatformAdmin={Boolean(platformAdmin)}
                active="profile"
            />

            <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6">
                {/* Page Title */}
                <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B84423]">
                        Account &amp; Passes
                    </p>
                    <h1 className="font-serif-editorial mt-1 text-4xl text-[#141311] sm:text-5xl">
                        Profile &amp; Tickets
                    </h1>
                    <p className="mt-2 max-w-xl text-sm text-[#524E47]">
                        Open your QR passes, track your attendance history, and keep your host
                        details up to date.
                    </p>
                </div>

                {/* Stats Bar — crisp Inter + tabular-nums */}
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                    <div className="radius-card rounded-2xl p-5">
                        <div className="text-3xl font-bold tabular-nums text-[#141311]">
                            {totalRegistered}
                        </div>
                        <div className="mt-1 text-xs font-semibold uppercase tracking-[0.12em] text-[#524E47]">
                            Registered
                        </div>
                    </div>
                    <div className="radius-card rounded-2xl p-5">
                        <div className="text-3xl font-bold tabular-nums text-[#2F7D57]">
                            {totalAttended}
                        </div>
                        <div className="mt-1 text-xs font-semibold uppercase tracking-[0.12em] text-[#524E47]">
                            Attended
                        </div>
                    </div>
                    <div className="radius-card rounded-2xl p-5">
                        <div className="text-3xl font-bold tabular-nums text-[#141311]">
                            {confirmedTickets}
                        </div>
                        <div className="mt-1 text-xs font-semibold uppercase tracking-[0.12em] text-[#524E47]">
                            Confirmed
                        </div>
                    </div>
                    <div className="radius-card rounded-2xl p-5">
                        <div className="text-3xl font-bold tabular-nums text-[#C58225]">
                            {achievements.length}
                        </div>
                        <div className="mt-1 text-xs font-semibold uppercase tracking-[0.12em] text-[#524E47]">
                            Milestones
                        </div>
                    </div>
                </div>

                {/* Milestones Section — flat warm surfaces, zero gradients */}
                {achievements.length > 0 && (
                    <div className="radius-card rounded-[1.75rem] p-6">
                        <div className="mb-4 flex items-center gap-2">
                            <Trophy className="h-4 w-4 text-[#C58225]" />
                            <h2 className="text-base font-semibold text-[#141311]">
                                Milestones
                            </h2>
                        </div>
                        <div className="flex flex-wrap gap-3">
                            {achievements.map((badge) => (
                                <div
                                    key={badge.id}
                                    className="flex items-center gap-3 rounded-2xl border border-[#141311]/[0.08] bg-[#FAF9F5] px-4 py-3"
                                    title={badge.desc}
                                >
                                    <span
                                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${badge.tint}`}
                                    >
                                        <AchievementIcon
                                            id={badge.id}
                                            className={`h-4 w-4 ${badge.iconColor}`}
                                        />
                                    </span>
                                    <div>
                                        <div className="text-sm font-semibold text-[#141311]">
                                            {badge.label}
                                        </div>
                                        <div className="text-[11px] text-[#524E47]">
                                            {badge.desc}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
                    {/* Profile Form Column */}
                    <div className="radius-card rounded-[1.75rem] p-6 md:col-span-1">
                        <h2 className="text-base font-semibold text-[#141311]">
                            Personal &amp; Host Details
                        </h2>
                        <p className="mb-5 mt-1 text-xs leading-relaxed text-[#524E47]">
                            Your display name and bio also appear on your public host page when
                            you organize events.
                        </p>
                        <ProfileForm profile={profile} email={user.email || ""} />
                    </div>

                    {/* Tickets/Events Column */}
                    <div className="space-y-6 md:col-span-2">
                        {/* Upcoming Tickets */}
                        <div className="radius-card rounded-[1.75rem] p-6">
                            <div className="mb-5 flex items-center gap-2.5 border-b border-[#141311]/[0.07] pb-4">
                                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#EAF5EE] text-[#2F7D57]">
                                    <Calendar className="h-4 w-4" />
                                </span>
                                <h2 className="text-base font-semibold text-[#141311]">
                                    Upcoming Tickets
                                </h2>
                                {upcomingTickets.length > 0 && (
                                    <span className="ml-auto rounded-full bg-[#F3F0E8] px-2.5 py-0.5 text-xs font-semibold tabular-nums text-[#141311]">
                                        {upcomingTickets.length}
                                    </span>
                                )}
                            </div>

                            {!upcomingTickets.length ? (
                                <div className="py-10 text-center">
                                    <p className="text-sm text-[#524E47]">
                                        No upcoming tickets yet.
                                    </p>
                                    <Link
                                        href="/"
                                        className="mt-4 inline-flex items-center rounded-full bg-[#141311] px-4 py-2 text-xs font-semibold text-[#FAF9F5] transition hover:bg-[#2A2825]"
                                    >
                                        Browse Events
                                    </Link>
                                </div>
                            ) : (
                                <div className="grid gap-3">
                                    {upcomingTickets.map((ticket) => {
                                        const event = (
                                            Array.isArray(ticket.events)
                                                ? ticket.events[0]
                                                : ticket.events
                                        ) as TicketEvent | null;
                                        if (!event) return null;
                                        const eventHref = getEventPublicHref(event);

                                        return (
                                            <div
                                                key={ticket.id}
                                                className="flex flex-col justify-between gap-4 rounded-2xl border border-[#141311]/[0.08] bg-[#FAF9F5] p-4 transition-colors hover:border-[#141311]/20 sm:flex-row sm:items-center"
                                            >
                                                <div className="min-w-0">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <Link
                                                            href={eventHref}
                                                            className="font-semibold text-[#141311] transition-colors hover:text-[#B84423]"
                                                        >
                                                            {event.title}
                                                        </Link>
                                                        <span
                                                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] ${
                                                                ticket.status === "confirmed"
                                                                    ? "bg-[#EAF5EE] text-[#246344]"
                                                                    : "bg-[#FBF4E6] text-[#945E14]"
                                                            }`}
                                                        >
                                                            {ticket.status}
                                                        </span>
                                                    </div>
                                                    <p className="mt-1 text-xs font-medium tabular-nums text-[#524E47]">
                                                        {format(
                                                            new Date(event.date),
                                                            "MMM d, yyyy 'at' h:mm a"
                                                        )}{" "}
                                                        · {event.location || "TBD"}
                                                    </p>
                                                </div>
                                                <div className="flex shrink-0 items-center gap-2">
                                                    <Link
                                                        href={`/events/${event.slug}/ticket?id=${ticket.id}`}
                                                        className="inline-flex items-center gap-1.5 rounded-full bg-[#141311] px-4 py-2 text-xs font-semibold text-[#FAF9F5] transition hover:bg-[#2A2825]"
                                                    >
                                                        <QrCode className="h-3.5 w-3.5" />
                                                        View Ticket
                                                    </Link>
                                                    <Link
                                                        href={eventHref}
                                                        className="inline-flex items-center gap-1 rounded-full border border-[#141311]/12 bg-white px-3.5 py-2 text-xs font-semibold text-[#141311] transition hover:bg-[#F3F0E8]"
                                                    >
                                                        Event
                                                        <ExternalLink className="h-3 w-3 text-[#524E47]" />
                                                    </Link>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        {/* Attendance History */}
                        <div className="radius-card rounded-[1.75rem] p-6">
                            <div className="mb-5 flex items-center gap-2.5 border-b border-[#141311]/[0.07] pb-4">
                                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F3F0E8] text-[#524E47]">
                                    <Ticket className="h-4 w-4" />
                                </span>
                                <h2 className="text-base font-semibold text-[#141311]">
                                    Attendance History
                                </h2>
                                {pastTickets.length > 0 && (
                                    <span className="ml-auto rounded-full bg-[#F3F0E8] px-2.5 py-0.5 text-xs font-semibold tabular-nums text-[#524E47]">
                                        {pastTickets.length}
                                    </span>
                                )}
                            </div>

                            {!pastTickets.length ? (
                                <div className="py-8 text-center text-sm text-[#524E47]">
                                    Past events you register for will appear here.
                                </div>
                            ) : (
                                <div className="grid gap-3">
                                    {pastTickets.map((ticket) => {
                                        const event = (
                                            Array.isArray(ticket.events)
                                                ? ticket.events[0]
                                                : ticket.events
                                        ) as TicketEvent | null;
                                        if (!event) return null;
                                        const eventHref = getEventPublicHref(event);

                                        return (
                                            <div
                                                key={ticket.id}
                                                className="flex flex-col justify-between gap-3 rounded-2xl border border-[#141311]/[0.07] bg-[#FAF9F5]/70 p-4 transition-colors hover:border-[#141311]/15 sm:flex-row sm:items-center"
                                            >
                                                <div className="min-w-0">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <Link
                                                            href={eventHref}
                                                            className="font-semibold text-[#141311] transition-colors hover:text-[#524E47]"
                                                        >
                                                            {event.title}
                                                        </Link>
                                                        {ticket.checked_in ? (
                                                            <span className="rounded-full bg-[#EAF5EE] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[#246344]">
                                                                Attended
                                                            </span>
                                                        ) : (
                                                            <span className="rounded-full bg-[#F3F0E8] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[#524E47]">
                                                                Registered
                                                            </span>
                                                        )}
                                                    </div>
                                                    <p className="mt-1 text-xs tabular-nums text-[#524E47]">
                                                        {format(new Date(event.date), "MMM d, yyyy")}{" "}
                                                        · {event.location || "TBD"}
                                                    </p>
                                                </div>
                                                <div className="flex shrink-0 items-center gap-2">
                                                    <Link
                                                        href={`/events/${event.slug}/ticket?id=${ticket.id}`}
                                                        className="inline-flex items-center gap-1.5 rounded-full border border-[#141311]/12 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#141311] transition hover:bg-[#F3F0E8]"
                                                    >
                                                        <QrCode className="h-3 w-3" />
                                                        Ticket
                                                    </Link>
                                                    <Link
                                                        href={eventHref}
                                                        className="inline-flex items-center rounded-full border border-[#141311]/12 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#524E47] transition hover:text-[#141311]"
                                                    >
                                                        Event
                                                    </Link>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
