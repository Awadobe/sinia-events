import { createClient } from "@/lib/supabase/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ProfileForm } from "./profile-form";
import { LogOut, Ticket, Trophy, Calendar, ArrowLeft, Plus, ExternalLink, QrCode } from "lucide-react";
import Link from "next/link";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";

export const revalidate = 0;

// Achievement badge definitions
function getAchievements(totalRegistered: number, totalAttended: number) {
    const achievements = [];

    if (totalRegistered >= 1) {
        achievements.push({ icon: "🎟️", label: "First Registration", desc: "Registered for your first event" });
    }
    if (totalAttended >= 1) {
        achievements.push({ icon: "✅", label: "First Check-In", desc: "Attended your first event" });
    }
    if (totalAttended >= 3) {
        achievements.push({ icon: "🔥", label: "Active Member", desc: "Attended 3+ events" });
    }
    if (totalAttended >= 5) {
        achievements.push({ icon: "⭐", label: "Community Star", desc: "Attended 5+ events" });
    }
    if (totalAttended >= 10) {
        achievements.push({ icon: "🏆", label: "Radius Champion", desc: "Attended 10+ events" });
    }

    return achievements;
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
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        redirect("/login?next=/profile");
    }

    const admin = createAdminClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co",
        process.env.SUPABASE_SERVICE_ROLE_KEY || "placeholder"
    );

    // Fetch the user's profile
    const { data: profile } = await admin
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();

    // Fetch all registrations belonging to this user (by user_id OR case-insensitive email)
    // Using two separate parameterized queries ensures emails with '+' aliases match reliably.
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

    // Compute stats
    const totalRegistered = userTickets?.length || 0;
    const totalAttended = userTickets?.filter(t => t.checked_in).length || 0;
    const confirmedTickets = userTickets?.filter(t => t.status === "confirmed").length || 0;
    const achievements = getAchievements(totalRegistered, totalAttended);

    // Separate past and upcoming
    const now = new Date();
    const upcomingTickets = userTickets?.filter(t => {
        const event = (Array.isArray(t.events) ? t.events[0] : t.events) as TicketEvent | null;
        return event && new Date(event.date) >= now;
    }) || [];
    const pastTickets = userTickets?.filter(t => {
        const event = (Array.isArray(t.events) ? t.events[0] : t.events) as TicketEvent | null;
        return event && new Date(event.date) < now;
    }) || [];

    return (
        <div className="min-h-screen bg-[#faf9f7]">
            {/* Top Header */}
            <header className="sticky top-0 z-50 border-b border-black/5 bg-white/85 backdrop-blur-md">
                <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
                    <Link href="/" className="flex items-center gap-2 text-sm font-medium text-zinc-500 transition-colors hover:text-zinc-900">
                        <ArrowLeft className="h-4 w-4" />
                        Explore Events
                    </Link>
                    <div className="flex items-center gap-3">
                        <Link href="/organizer" className="text-sm font-medium text-zinc-600 transition-colors hover:text-zinc-900">
                            My Events
                        </Link>
                        <Link
                            href="/events/new"
                            className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-zinc-900 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-zinc-800"
                        >
                            <Plus className="h-3.5 w-3.5" />
                            Create Event
                        </Link>
                        <form action="/auth/signout" method="post">
                            <Button variant="outline" size="sm" type="submit">
                                <LogOut className="mr-2 h-4 w-4" />
                                Log Out
                            </Button>
                        </form>
                    </div>
                </div>
            </header>

            <div className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6">
                {/* Page Title */}
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-zinc-900">
                        My Profile &amp; Tickets
                    </h1>
                    <p className="mt-1 text-sm text-zinc-500">
                        Access your QR event tickets, view your attendance history, and update your host profile details.
                    </p>
                </div>

                {/* Stats Bar */}
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                    <div className="rounded-2xl border border-black/5 bg-white p-5 text-center shadow-sm">
                        <div className="text-3xl font-bold text-zinc-900">{totalRegistered}</div>
                        <div className="mt-1 text-xs font-medium uppercase tracking-wider text-zinc-400">Registered</div>
                    </div>
                    <div className="rounded-2xl border border-black/5 bg-white p-5 text-center shadow-sm">
                        <div className="text-3xl font-bold text-emerald-600">{totalAttended}</div>
                        <div className="mt-1 text-xs font-medium uppercase tracking-wider text-zinc-400">Attended</div>
                    </div>
                    <div className="rounded-2xl border border-black/5 bg-white p-5 text-center shadow-sm">
                        <div className="text-3xl font-bold text-zinc-900">{confirmedTickets}</div>
                        <div className="mt-1 text-xs font-medium uppercase tracking-wider text-zinc-400">Confirmed</div>
                    </div>
                    <div className="rounded-2xl border border-black/5 bg-white p-5 text-center shadow-sm">
                        <div className="text-3xl font-bold text-amber-500">{achievements.length}</div>
                        <div className="mt-1 text-xs font-medium uppercase tracking-wider text-zinc-400">Badges</div>
                    </div>
                </div>

                {/* Achievements Section */}
                {achievements.length > 0 && (
                    <div className="rounded-2xl border border-black/5 bg-white p-6 shadow-sm">
                        <div className="mb-4 flex items-center gap-2">
                            <Trophy className="h-5 w-5 text-amber-500" />
                            <h2 className="text-lg font-semibold text-zinc-900">Achievements</h2>
                        </div>
                        <div className="flex flex-wrap gap-3">
                            {achievements.map((badge) => (
                                <div
                                    key={badge.label}
                                    className="flex items-center gap-3 rounded-xl border border-amber-100 bg-gradient-to-br from-amber-50 to-orange-50 px-4 py-3 shadow-sm"
                                    title={badge.desc}
                                >
                                    <span className="text-2xl">{badge.icon}</span>
                                    <div>
                                        <div className="text-sm font-semibold text-zinc-800">{badge.label}</div>
                                        <div className="text-[11px] text-zinc-500">{badge.desc}</div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
                    {/* Profile Form Column */}
                    <div className="rounded-2xl border border-black/5 bg-white p-6 shadow-sm md:col-span-1">
                        <h2 className="text-lg font-semibold text-zinc-900">Personal &amp; Host Details</h2>
                        <p className="mb-4 mt-1 text-xs text-zinc-400">
                            Your display name and bio also appear on your public host page when you create events.
                        </p>
                        <ProfileForm profile={profile} email={user.email || ""} />
                    </div>

                    {/* Tickets/Events Column */}
                    <div className="space-y-6 md:col-span-2">
                        {/* Upcoming Tickets */}
                        <div className="rounded-2xl border border-black/5 bg-white p-6 shadow-sm">
                            <div className="mb-6 flex items-center gap-2 border-b pb-4 text-lg font-semibold">
                                <Calendar className="h-5 w-5 text-emerald-500" />
                                <h2>Upcoming Events &amp; Tickets</h2>
                                {upcomingTickets.length > 0 && (
                                    <Badge variant="secondary" className="ml-auto">{upcomingTickets.length}</Badge>
                                )}
                            </div>

                            {!upcomingTickets.length ? (
                                <div className="py-8 text-center text-zinc-400">
                                    <p>No upcoming events yet.</p>
                                    <Button asChild variant="link" className="mt-2">
                                        <Link href="/">Browse Events</Link>
                                    </Button>
                                </div>
                            ) : (
                                <div className="grid gap-3">
                                    {upcomingTickets.map((ticket) => {
                                        const event = (Array.isArray(ticket.events) ? ticket.events[0] : ticket.events) as TicketEvent | null;
                                        if (!event) return null;
                                        const eventHref = getEventPublicHref(event);

                                        return (
                                            <div
                                                key={ticket.id}
                                                className="flex flex-col justify-between gap-4 rounded-2xl border border-zinc-100 bg-zinc-50 p-4 transition-colors hover:border-zinc-200 sm:flex-row sm:items-center"
                                            >
                                                <div className="min-w-0">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <Link
                                                            href={eventHref}
                                                            className="font-semibold text-zinc-900 transition-colors hover:text-emerald-600"
                                                        >
                                                            {event.title}
                                                        </Link>
                                                        <Badge variant={ticket.status === "confirmed" ? "default" : "secondary"}>
                                                            {ticket.status}
                                                        </Badge>
                                                    </div>
                                                    <p className="mt-1 text-sm text-zinc-500">
                                                        {format(new Date(event.date), "MMM d, yyyy 'at' h:mm a")} · {event.location || "TBD"}
                                                    </p>
                                                </div>
                                                <div className="flex shrink-0 items-center gap-2">
                                                    <Link
                                                        href={`/events/${event.slug}/ticket?id=${ticket.id}`}
                                                        className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-zinc-800"
                                                    >
                                                        <QrCode className="h-3.5 w-3.5" />
                                                        View Ticket
                                                    </Link>
                                                    <Link
                                                        href={eventHref}
                                                        className="inline-flex items-center gap-1 rounded-xl border border-black/10 bg-white px-3 py-2 text-xs font-medium text-zinc-700 transition hover:bg-zinc-100"
                                                    >
                                                        Event
                                                        <ExternalLink className="h-3 w-3 text-zinc-400" />
                                                    </Link>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        {/* Past Tickets / Attendance History */}
                        <div className="rounded-2xl border border-black/5 bg-white p-6 shadow-sm">
                            <div className="mb-6 flex items-center gap-2 border-b pb-4 text-lg font-semibold">
                                <Ticket className="h-5 w-5 text-zinc-400" />
                                <h2>Attendance History</h2>
                                {pastTickets.length > 0 && (
                                    <Badge variant="secondary" className="ml-auto">{pastTickets.length}</Badge>
                                )}
                            </div>

                            {!pastTickets.length ? (
                                <div className="py-8 text-center text-zinc-400">
                                    <p>No past events yet. Your history will appear here.</p>
                                </div>
                            ) : (
                                <div className="grid gap-3">
                                    {pastTickets.map((ticket) => {
                                        const event = (Array.isArray(ticket.events) ? ticket.events[0] : ticket.events) as TicketEvent | null;
                                        if (!event) return null;
                                        const eventHref = getEventPublicHref(event);

                                        return (
                                            <div
                                                key={ticket.id}
                                                className="flex flex-col justify-between gap-3 rounded-2xl border border-zinc-100 bg-zinc-50/50 p-4 transition-colors hover:border-zinc-200 sm:flex-row sm:items-center"
                                            >
                                                <div className="min-w-0">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <Link
                                                            href={eventHref}
                                                            className="font-medium text-zinc-800 transition-colors hover:text-zinc-950"
                                                        >
                                                            {event.title}
                                                        </Link>
                                                        {ticket.checked_in ? (
                                                            <Badge variant="secondary" className="bg-emerald-100 text-emerald-800 hover:bg-emerald-100">
                                                                ✓ Attended
                                                            </Badge>
                                                        ) : (
                                                            <Badge variant="secondary" className="bg-zinc-100 text-zinc-500">
                                                                Registered
                                                            </Badge>
                                                        )}
                                                    </div>
                                                    <p className="mt-1 text-sm text-zinc-400">
                                                        {format(new Date(event.date), "MMM d, yyyy")} · {event.location || "TBD"}
                                                    </p>
                                                </div>
                                                <div className="flex shrink-0 items-center gap-2">
                                                    <Link
                                                        href={`/events/${event.slug}/ticket?id=${ticket.id}`}
                                                        className="inline-flex items-center gap-1.5 rounded-xl border border-black/10 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-100"
                                                    >
                                                        <QrCode className="h-3 w-3" />
                                                        Ticket
                                                    </Link>
                                                    <Link
                                                        href={eventHref}
                                                        className="inline-flex items-center gap-1 rounded-xl border border-black/10 bg-white px-3 py-1.5 text-xs font-medium text-zinc-600 transition hover:bg-zinc-100"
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
