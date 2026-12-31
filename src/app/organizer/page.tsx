import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { ensurePersonalHost } from "@/lib/hosts";
import {
    Calendar,
    Plus,
    Settings,
    ScanLine,
    UserRoundCog,
    ArrowRight,
    ShieldCheck,
    ExternalLink,
    Ticket,
    Sparkles,
    MapPin,
} from "lucide-react";

export const dynamic = "force-dynamic";

const admin = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co",
    process.env.SUPABASE_SERVICE_ROLE_KEY || "placeholder"
);

type HostRecord = {
    id: string;
    type: "individual" | "organization";
    name: string;
    slug: string;
    description: string | null;
    logo_url: string | null;
};

type EventSummary = {
    id: string;
    title: string;
    date: string;
    status: string;
    slug: string;
    public_slug: string | null;
    location: string | null;
    host_id: string | null;
    host: { slug: string; name: string } | { slug: string; name: string }[] | null;
};

function getPublicEventPath(event: {
    slug: string;
    public_slug?: string | null;
    host?: { slug: string } | { slug: string }[] | null;
}) {
    const hostObj = Array.isArray(event.host) ? event.host[0] : event.host;
    if (hostObj?.slug && event.public_slug) {
        return `/hosts/${hostObj.slug}/events/${event.public_slug}`;
    }
    return `/events/${event.slug}`;
}

export default async function OrganizerDashboard() {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect("/login?next=/organizer");

    // Ensure every Radius account has a ready-to-use personal host page (Luma-style)
    const personalHost = await ensurePersonalHost(admin, user);

    const [{ data: platformStaff }, { data: memberships }, { data: collaborationsByUser }, { data: collaborationsByEmail }] = await Promise.all([
        user.email
            ? admin.from("platform_admins").select("id").ilike("email", user.email).maybeSingle()
            : Promise.resolve({ data: null }),
        admin
            .from("host_organizers")
            .select("host_id, host:hosts(id, type, name, slug, description, logo_url)")
            .eq("user_id", user.id),
        admin
            .from("event_collaborators")
            .select("id, role, event:events(id, title, date, status, slug, public_slug, location, host:hosts(slug, name))")
            .eq("user_id", user.id)
            .eq("status", "active"),
        user.email
            ? admin
                .from("event_collaborators")
                .select("id, role, event:events(id, title, date, status, slug, public_slug, location, host:hosts(slug, name))")
                .ilike("email", user.email)
                .eq("status", "active")
            : Promise.resolve({ data: [] }),
    ]);

    const hosts = (memberships || [])
        .map((membership) => (Array.isArray(membership.host) ? membership.host[0] : membership.host))
        .filter(Boolean) as HostRecord[];

    const hostIds = hosts.map((host) => host.id);
    const primaryHost = hosts.find((host) => host.type === "individual") || personalHost || hosts[0] || null;
    const extraOrgHosts = hosts.filter((host) => host.type === "organization");

    // Fetch all events owned by this user (via any of their hosts OR organizer_id)
    const [{ data: hostEvents }, { data: directEvents }] = await Promise.all([
        hostIds.length
            ? admin
                .from("events")
                .select("id, title, date, status, slug, public_slug, location, host_id, host:hosts(slug, name)")
                .in("host_id", hostIds)
                .order("date", { ascending: false })
            : Promise.resolve({ data: [] }),
        admin
            .from("events")
            .select("id, title, date, status, slug, public_slug, location, host_id, host:hosts(slug, name)")
            .eq("organizer_id", user.id)
            .order("date", { ascending: false }),
    ]);

    const ownedEventsMap = new Map<string, EventSummary>();
    for (const ev of [...(hostEvents || []), ...(directEvents || [])]) {
        if (ev && !ownedEventsMap.has(ev.id)) {
            ownedEventsMap.set(ev.id, ev as EventSummary);
        }
    }
    const ownedEvents = Array.from(ownedEventsMap.values()).sort((a, b) => {
        if (a.status === "draft" && b.status !== "draft") return -1;
        if (b.status === "draft" && a.status !== "draft") return 1;
        return new Date(b.date).getTime() - new Date(a.date).getTime();
    });

    // Deduplicate assigned collaborations (exclude events user already owns)
    const collaborationMap = new Map<string, {
        id: string;
        role: "co_host" | "manager" | "check_in";
        event: EventSummary;
    }>();
    for (const collaboration of [...(collaborationsByUser || []), ...(collaborationsByEmail || [])]) {
        const event = (Array.isArray(collaboration.event) ? collaboration.event[0] : collaboration.event) as EventSummary | null;
        if (event && !ownedEventsMap.has(event.id)) {
            collaborationMap.set(event.id, {
                id: collaboration.id,
                role: collaboration.role as "co_host" | "manager" | "check_in",
                event,
            });
        }
    }
    const assignedEvents = Array.from(collaborationMap.values()).sort(
        (a, b) => new Date(b.event.date).getTime() - new Date(a.event.date).getTime()
    );

    const roleMeta = {
        co_host: {
            label: "Co-Host (Event Admin)",
            badgeClass: "bg-emerald-50 text-emerald-700",
            iconWrapClass: "bg-emerald-50 text-emerald-600",
            actionLabel: "Manage event & team",
            tab: "overview",
        },
        manager: {
            label: "Event Manager",
            badgeClass: "bg-indigo-50 text-indigo-700",
            iconWrapClass: "bg-indigo-50 text-indigo-600",
            actionLabel: "Manage event",
            tab: "overview",
        },
        check_in: {
            label: "Check-In Staff",
            badgeClass: "bg-amber-50 text-amber-700",
            iconWrapClass: "bg-amber-50 text-amber-600",
            actionLabel: "Open check-in",
            tab: "checkin",
        },
    };

    return (
        <div className="min-h-screen bg-[#faf9f7]">
            <header className="sticky top-0 z-40 border-b border-black/5 bg-white/90 backdrop-blur-md">
                <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
                    <Link href="/" className="flex items-center gap-2 font-semibold text-zinc-900">
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-900 text-xs font-bold text-white">
                            R
                        </span>
                        <span>Radius</span>
                    </Link>
                    <nav className="flex items-center gap-2 sm:gap-4">
                        <Link href="/" className="text-sm font-medium text-zinc-500 transition hover:text-zinc-900">
                            Explore
                        </Link>
                        <Link href="/profile" className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-600 transition hover:text-zinc-900">
                            <Ticket className="h-3.5 w-3.5" />
                            <span className="hidden sm:inline">My Tickets &amp; Profile</span>
                            <span className="sm:hidden">Tickets</span>
                        </Link>
                        {platformStaff && (
                            <Link href="/platform-admin" className="hidden md:inline-flex items-center gap-1 text-sm font-medium text-zinc-600 transition hover:text-zinc-900">
                                <ShieldCheck className="h-3.5 w-3.5" />
                                Platform Admin
                            </Link>
                        )}
                        <form action="/auth/signout" method="post">
                            <button className="text-sm text-zinc-500 transition hover:text-zinc-900">
                                Log out
                            </button>
                        </form>
                    </nav>
                </div>
            </header>

            <main className="mx-auto max-w-6xl space-y-10 px-5 py-10">
                {/* Hero Row */}
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                    <div>
                        <p className="text-xs font-bold uppercase tracking-widest text-zinc-400">Your Radius Account</p>
                        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-zinc-900">
                            My Events
                        </h1>
                        <p className="mt-1 text-sm text-zinc-500">
                            Create and manage all your events from one account, and collaborate with co-hosts and managers.
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5">
                        {primaryHost && (
                            <Link
                                href={`/hosts/${primaryHost.slug}`}
                                className="inline-flex items-center gap-1.5 rounded-xl border border-black/10 bg-white px-4 py-2.5 text-sm font-medium text-zinc-700 shadow-sm transition hover:bg-zinc-50"
                            >
                                Public Host Page
                                <ExternalLink className="h-3.5 w-3.5 text-zinc-400" />
                            </Link>
                        )}
                        <Link
                            href="/events/new"
                            className="inline-flex items-center gap-2 rounded-xl bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-zinc-800"
                        >
                            <Plus className="h-4 w-4" />
                            Create Event
                        </Link>
                    </div>
                </div>

                {/* Your Hosted Events */}
                <section className="space-y-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="text-lg font-semibold text-zinc-900">Hosted by You</h2>
                            <p className="text-xs text-zinc-500">
                                {ownedEvents.length} {ownedEvents.length === 1 ? "event" : "events"}
                            </p>
                        </div>
                    </div>

                    {ownedEvents.length === 0 ? (
                        <div className="rounded-3xl border border-dashed border-zinc-200 bg-white p-12 text-center shadow-sm">
                            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-500">
                                <Sparkles className="h-5 w-5" />
                            </div>
                            <h3 className="mt-4 text-base font-semibold text-zinc-900">No events yet</h3>
                            <p className="mx-auto mt-1 max-w-sm text-sm text-zinc-500">
                                Publish your first event in minutes—collect RSVPs, invite guests, and add co-hosts or check-in staff.
                            </p>
                            <Link
                                href="/events/new"
                                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-zinc-800"
                            >
                                <Plus className="h-4 w-4" />
                                Create your first event
                            </Link>
                        </div>
                    ) : (
                        <div className="grid gap-4 md:grid-cols-2">
                            {ownedEvents.map((event) => {
                                const publicUrl = getPublicEventPath(event);
                                return (
                                    <div
                                        key={event.id}
                                        className="flex flex-col justify-between rounded-3xl border border-black/5 bg-white p-5 shadow-sm transition hover:shadow-md"
                                    >
                                        <div>
                                            <div className="flex items-start justify-between gap-3">
                                                <Link
                                                    href={`/admin/events/${event.slug}/manage/overview`}
                                                    className="text-lg font-semibold text-zinc-900 transition hover:text-zinc-600 line-clamp-2"
                                                >
                                                    {event.title}
                                                </Link>
                                                <span
                                                    className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${
                                                        event.status === "draft"
                                                            ? "bg-amber-100 text-amber-700"
                                                            : event.status === "cancelled"
                                                                ? "bg-red-100 text-red-600"
                                                                : "bg-emerald-50 text-emerald-700"
                                                    }`}
                                                >
                                                    {event.status}
                                                </span>
                                            </div>
                                            <div className="mt-3 space-y-1 text-xs text-zinc-500">
                                                <p className="flex items-center gap-1.5">
                                                    <Calendar className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                                                    {new Date(event.date).toLocaleDateString("en", {
                                                        weekday: "short",
                                                        month: "short",
                                                        day: "numeric",
                                                        year: "numeric",
                                                    })}
                                                </p>
                                                {event.location && (
                                                    <p className="flex items-center gap-1.5 truncate">
                                                        <MapPin className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                                                        <span className="truncate">{event.location}</span>
                                                    </p>
                                                )}
                                            </div>
                                        </div>

                                        <div className="mt-5 flex items-center gap-2 border-t border-zinc-100 pt-4">
                                            <Link
                                                href={`/admin/events/${event.slug}/manage/overview`}
                                                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-zinc-800"
                                            >
                                                Manage Event
                                                <ArrowRight className="h-3.5 w-3.5" />
                                            </Link>
                                            <Link
                                                href={publicUrl}
                                                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-black/10 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-50"
                                            >
                                                View Page
                                                <ExternalLink className="h-3 w-3 text-zinc-400" />
                                            </Link>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </section>

                {/* Assigned Events (Co-Host, Event Manager, Check-In Staff) */}
                {assignedEvents.length > 0 && (
                    <section className="space-y-4">
                        <div>
                            <p className="text-xs font-bold uppercase tracking-widest text-indigo-500">Event Team</p>
                            <h2 className="mt-1 text-xl font-semibold text-zinc-900">Assigned to You</h2>
                            <p className="mt-0.5 text-sm text-zinc-500">
                                Events where you were added as a Co-Host, Manager, or Check-In Staff.
                            </p>
                        </div>
                        <div className="grid gap-4 md:grid-cols-2">
                            {assignedEvents.map(({ id, role, event }) => {
                                const hostValue = Array.isArray(event.host) ? event.host[0] : event.host;
                                const meta = roleMeta[role] || roleMeta.manager;
                                return (
                                    <Link
                                        key={id}
                                        href={`/admin/events/${event.slug}/manage/${meta.tab}`}
                                        className="group rounded-3xl border border-black/5 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                                    >
                                        <div className="flex items-start gap-4">
                                            <div className={`rounded-2xl p-3 ${meta.iconWrapClass}`}>
                                                {role === "check_in" ? (
                                                    <ScanLine className="h-5 w-5" />
                                                ) : role === "co_host" ? (
                                                    <ShieldCheck className="h-5 w-5" />
                                                ) : (
                                                    <UserRoundCog className="h-5 w-5" />
                                                )}
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <h3 className="font-semibold text-zinc-900">{event.title}</h3>
                                                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${meta.badgeClass}`}>
                                                        {meta.label}
                                                    </span>
                                                </div>
                                                <p className="mt-1 text-xs text-zinc-400">
                                                    {hostValue?.name || "Event host"} ·{" "}
                                                    {new Date(event.date).toLocaleDateString("en", {
                                                        month: "short",
                                                        day: "numeric",
                                                        year: "numeric",
                                                    })}
                                                </p>
                                                {event.location && (
                                                    <p className="mt-1 truncate text-xs text-zinc-400">{event.location}</p>
                                                )}
                                                <div className="mt-4 flex items-center gap-1 text-sm font-semibold text-zinc-700">
                                                    {meta.actionLabel}{" "}
                                                    <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" />
                                                </div>
                                            </div>
                                        </div>
                                    </Link>
                                );
                            })}
                        </div>
                    </section>
                )}

                {/* Host Profile / Existing Organization Pages */}
                {primaryHost && (
                    <section className="rounded-3xl border border-black/5 bg-white p-6 shadow-sm">
                        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                            <div>
                                <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                                    Your Public Host Profile
                                </p>
                                <h2 className="mt-1 text-lg font-semibold text-zinc-900">{primaryHost.name}</h2>
                                <p className="mt-1 text-sm text-zinc-500">
                                    {primaryHost.description || "Share your host page so guests can follow all your upcoming and past events."}
                                </p>
                            </div>
                            <div className="flex shrink-0 flex-wrap items-center gap-2">
                                <Link
                                    href="/profile"
                                    className="rounded-xl border border-black/10 px-3.5 py-2 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-50"
                                >
                                    Edit Name &amp; Bio
                                </Link>
                                <Link
                                    href={`/hosts/${primaryHost.slug}`}
                                    className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-100 px-3.5 py-2 text-xs font-semibold text-zinc-800 transition hover:bg-zinc-200"
                                >
                                    View Host Page
                                    <ExternalLink className="h-3 w-3" />
                                </Link>
                            </div>
                        </div>
                    </section>
                )}

                {extraOrgHosts.length > 0 && (
                    <section className="space-y-3">
                        <h2 className="text-sm font-semibold uppercase tracking-widest text-zinc-400">
                            Additional Host Pages
                        </h2>
                        <div className="grid gap-4 md:grid-cols-2">
                            {extraOrgHosts.map((host) => (
                                <div key={host.id} className="flex items-center justify-between gap-4 rounded-2xl border border-black/5 bg-white p-5 shadow-sm">
                                    <div className="min-w-0">
                                        <p className="truncate font-semibold text-zinc-900">{host.name}</p>
                                        <Link href={`/hosts/${host.slug}`} className="text-xs text-zinc-400 hover:text-zinc-700">
                                            /hosts/{host.slug} →
                                        </Link>
                                    </div>
                                    <Link
                                        href={`/organizer/hosts/${host.id}`}
                                        className="rounded-lg bg-zinc-100 p-2 text-zinc-600 transition hover:bg-zinc-200"
                                        title="Host settings"
                                    >
                                        <Settings className="h-4 w-4" />
                                    </Link>
                                </div>
                            ))}
                        </div>
                    </section>
                )}
            </main>
        </div>
    );
}
