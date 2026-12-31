import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { ensurePersonalHost } from "@/lib/hosts";
import { SiteHeader } from "@/components/site-header";
import {
    Calendar,
    Plus,
    Settings,
    ScanLine,
    UserRoundCog,
    ArrowRight,
    ShieldCheck,
    ExternalLink,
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
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) redirect("/login?next=/organizer");

    const personalHost = await ensurePersonalHost(admin, user);

    const [
        { data: platformStaff },
        { data: memberships },
        { data: collaborationsByUser },
        { data: collaborationsByEmail },
    ] = await Promise.all([
        user.email
            ? admin
                  .from("platform_admins")
                  .select("id")
                  .ilike("email", user.email)
                  .maybeSingle()
            : Promise.resolve({ data: null }),
        admin
            .from("host_organizers")
            .select("host_id, host:hosts(id, type, name, slug, description, logo_url)")
            .eq("user_id", user.id),
        admin
            .from("event_collaborators")
            .select(
                "id, role, event:events(id, title, date, status, slug, public_slug, location, host:hosts(slug, name))"
            )
            .eq("user_id", user.id)
            .eq("status", "active"),
        user.email
            ? admin
                  .from("event_collaborators")
                  .select(
                      "id, role, event:events(id, title, date, status, slug, public_slug, location, host:hosts(slug, name))"
                  )
                  .ilike("email", user.email)
                  .eq("status", "active")
            : Promise.resolve({ data: [] }),
    ]);

    const hosts = (memberships || [])
        .map((membership) =>
            Array.isArray(membership.host) ? membership.host[0] : membership.host
        )
        .filter(Boolean) as HostRecord[];

    const hostIds = hosts.map((host) => host.id);
    const primaryHost =
        hosts.find((host) => host.type === "individual") ||
        personalHost ||
        hosts[0] ||
        null;
    const extraOrgHosts = hosts.filter((host) => host.type === "organization");

    const [{ data: hostEvents }, { data: directEvents }] = await Promise.all([
        hostIds.length
            ? admin
                  .from("events")
                  .select(
                      "id, title, date, status, slug, public_slug, location, host_id, host:hosts(slug, name)"
                  )
                  .in("host_id", hostIds)
                  .order("date", { ascending: false })
            : Promise.resolve({ data: [] }),
        admin
            .from("events")
            .select(
                "id, title, date, status, slug, public_slug, location, host_id, host:hosts(slug, name)"
            )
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

    const collaborationMap = new Map<
        string,
        {
            id: string;
            role: "co_host" | "manager" | "check_in";
            event: EventSummary;
        }
    >();
    for (const collaboration of [
        ...(collaborationsByUser || []),
        ...(collaborationsByEmail || []),
    ]) {
        const event = (
            Array.isArray(collaboration.event)
                ? collaboration.event[0]
                : collaboration.event
        ) as EventSummary | null;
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
            badgeClass: "bg-[#EAF5EE] text-[#246344]",
            dotClass: "bg-[#2F7D57]",
            iconWrapClass: "bg-[#EAF5EE] text-[#2F7D57]",
            actionLabel: "Manage event & team",
            tab: "overview",
        },
        manager: {
            label: "Event Manager",
            badgeClass: "bg-[#EEF0FA] text-[#354396]",
            dotClass: "bg-[#4353B7]",
            iconWrapClass: "bg-[#EEF0FA] text-[#4353B7]",
            actionLabel: "Manage event",
            tab: "overview",
        },
        check_in: {
            label: "Check-In Staff",
            badgeClass: "bg-[#FBF4E6] text-[#945E14]",
            dotClass: "bg-[#C58225]",
            iconWrapClass: "bg-[#FBF4E6] text-[#C58225]",
            actionLabel: "Open check-in",
            tab: "checkin",
        },
    };

    return (
        <div className="min-h-screen bg-[#FAF9F5] text-[#141311]">
            <SiteHeader
                isAuthenticated={true}
                isPlatformAdmin={Boolean(platformStaff)}
                active="organizer"
            />

            <main className="mx-auto max-w-6xl space-y-10 px-4 py-10 sm:px-6">
                {/* Hero Row */}
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B84423]">
                            Organizer Workspace
                        </p>
                        <h1 className="font-serif-editorial mt-1 text-4xl text-[#141311] sm:text-5xl">
                            My Events
                        </h1>
                        <p className="mt-2 max-w-xl text-sm text-[#524E47]">
                            Create and manage all your gatherings from one account, and invite
                            co-hosts, managers, or door staff per event.
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5">
                        {primaryHost && (
                            <Link
                                href={`/hosts/${primaryHost.slug}`}
                                className="inline-flex items-center gap-1.5 rounded-full border border-[#141311]/14 bg-white px-4 py-2.5 text-sm font-semibold text-[#141311] shadow-[0_1px_3px_rgba(20,19,17,0.03)] transition hover:border-[#141311]/30 hover:bg-[#F3F0E8]/60"
                            >
                                Public Host Page
                                <ExternalLink className="h-3.5 w-3.5 text-[#524E47]" />
                            </Link>
                        )}
                        <Link
                            href="/events/new"
                            className="inline-flex items-center gap-2 rounded-full bg-[#141311] px-5 py-2.5 text-sm font-semibold text-[#FAF9F5] shadow-sm transition hover:bg-[#2A2825]"
                        >
                            <Plus className="h-4 w-4" />
                            Create Event
                        </Link>
                    </div>
                </div>

                {/* Hosted by You */}
                <section className="space-y-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="text-lg font-semibold text-[#141311]">
                                Hosted by You
                            </h2>
                            <p className="text-xs font-medium tabular-nums text-[#524E47]">
                                {ownedEvents.length}{" "}
                                {ownedEvents.length === 1 ? "event" : "events"}
                            </p>
                        </div>
                    </div>

                    {ownedEvents.length === 0 ? (
                        <div className="radius-card rounded-[1.75rem] border-dashed p-12 text-center">
                            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FDF0EB] text-[#D95D39]">
                                <Sparkles className="h-5 w-5" />
                            </div>
                            <h3 className="mt-4 text-base font-semibold text-[#141311]">
                                No events yet
                            </h3>
                            <p className="mx-auto mt-1.5 max-w-sm text-sm text-[#524E47]">
                                Publish your first event in minutes — collect RSVPs, share on
                                WhatsApp, and add co-hosts or door staff.
                            </p>
                            <Link
                                href="/events/new"
                                className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#141311] px-5 py-2.5 text-sm font-semibold text-[#FAF9F5] transition hover:bg-[#2A2825]"
                            >
                                <Plus className="h-4 w-4" />
                                Create your first event
                            </Link>
                        </div>
                    ) : (
                        <div className="grid gap-4 md:grid-cols-2">
                            {ownedEvents.map((event) => {
                                const publicUrl = getPublicEventPath(event);
                                const statusStyle =
                                    event.status === "draft"
                                        ? {
                                              pill: "bg-[#FBF4E6] text-[#945E14]",
                                              dot: "bg-[#C58225]",
                                          }
                                        : event.status === "cancelled"
                                          ? {
                                                pill: "bg-red-50 text-red-700",
                                                dot: "bg-red-500",
                                            }
                                          : {
                                                pill: "bg-[#EAF5EE] text-[#246344]",
                                                dot: "bg-[#2F7D57]",
                                            };

                                return (
                                    <div
                                        key={event.id}
                                        className="radius-card flex flex-col justify-between rounded-[1.75rem] p-5 transition-all hover:shadow-[0_12px_30px_rgba(20,19,17,0.07)]"
                                    >
                                        <div>
                                            <div className="flex items-start justify-between gap-3">
                                                <Link
                                                    href={`/admin/events/${event.slug}/manage/overview`}
                                                    className="line-clamp-2 text-[17px] font-semibold leading-snug text-[#141311] transition hover:text-[#B84423]"
                                                >
                                                    {event.title}
                                                </Link>
                                                <span
                                                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] ${statusStyle.pill}`}
                                                >
                                                    <span
                                                        className={`h-1.5 w-1.5 rounded-full ${statusStyle.dot}`}
                                                    />
                                                    {event.status}
                                                </span>
                                            </div>
                                            <div className="mt-3 space-y-1.5 text-xs font-medium text-[#524E47]">
                                                <p className="flex items-center gap-1.5 tabular-nums">
                                                    <Calendar className="h-3.5 w-3.5 shrink-0 text-[#78736A]" />
                                                    {new Date(event.date).toLocaleDateString("en", {
                                                        weekday: "short",
                                                        month: "short",
                                                        day: "numeric",
                                                        year: "numeric",
                                                    })}
                                                </p>
                                                {event.location && (
                                                    <p className="flex items-center gap-1.5 truncate">
                                                        <MapPin className="h-3.5 w-3.5 shrink-0 text-[#78736A]" />
                                                        <span className="truncate">
                                                            {event.location}
                                                        </span>
                                                    </p>
                                                )}
                                            </div>
                                        </div>

                                        <div className="mt-5 flex items-center gap-2 border-t border-[#141311]/[0.07] pt-4">
                                            <Link
                                                href={`/admin/events/${event.slug}/manage/overview`}
                                                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#141311] px-4 py-2 text-xs font-semibold text-[#FAF9F5] transition hover:bg-[#2A2825]"
                                            >
                                                Manage Event
                                                <ArrowRight className="h-3.5 w-3.5" />
                                            </Link>
                                            <Link
                                                href={publicUrl}
                                                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#141311]/12 bg-[#FAF9F5] px-4 py-2 text-xs font-semibold text-[#141311] transition hover:bg-[#F3F0E8]"
                                            >
                                                View Page
                                                <ExternalLink className="h-3 w-3 text-[#524E47]" />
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
                            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#4353B7]">
                                Event Team
                            </p>
                            <h2 className="mt-1 text-xl font-semibold text-[#141311]">
                                Assigned to You
                            </h2>
                            <p className="mt-0.5 text-sm text-[#524E47]">
                                Events where you were added as a Co-Host, Manager, or Check-In
                                Staff.
                            </p>
                        </div>
                        <div className="grid gap-4 md:grid-cols-2">
                            {assignedEvents.map(({ id, role, event }) => {
                                const hostValue = Array.isArray(event.host)
                                    ? event.host[0]
                                    : event.host;
                                const meta = roleMeta[role] || roleMeta.manager;
                                return (
                                    <Link
                                        key={id}
                                        href={`/admin/events/${event.slug}/manage/${meta.tab}`}
                                        className="radius-card group rounded-[1.75rem] p-5 transition-all hover:-translate-y-0.5 hover:shadow-[0_12px_30px_rgba(20,19,17,0.07)]"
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
                                                    <h3 className="font-semibold text-[#141311]">
                                                        {event.title}
                                                    </h3>
                                                    <span
                                                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] ${meta.badgeClass}`}
                                                    >
                                                        <span
                                                            className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`}
                                                        />
                                                        {meta.label}
                                                    </span>
                                                </div>
                                                <p className="mt-1 text-xs font-medium text-[#524E47] tabular-nums">
                                                    {hostValue?.name || "Event host"} ·{" "}
                                                    {new Date(event.date).toLocaleDateString("en", {
                                                        month: "short",
                                                        day: "numeric",
                                                        year: "numeric",
                                                    })}
                                                </p>
                                                {event.location && (
                                                    <p className="mt-1 truncate text-xs text-[#524E47]">
                                                        {event.location}
                                                    </p>
                                                )}
                                                <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#141311]">
                                                    {meta.actionLabel}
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

                {/* Host Profile Card */}
                {primaryHost && (
                    <section className="radius-card rounded-[1.75rem] p-6">
                        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                            <div>
                                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#524E47]">
                                    Your Public Host Profile
                                </p>
                                <h2 className="mt-1 text-lg font-semibold text-[#141311]">
                                    {primaryHost.name}
                                </h2>
                                <p className="mt-1 text-sm text-[#524E47]">
                                    {primaryHost.description ||
                                        "Share your host page so guests can see all your upcoming and past gatherings."}
                                </p>
                            </div>
                            <div className="flex shrink-0 flex-wrap items-center gap-2">
                                <Link
                                    href="/profile"
                                    className="rounded-full border border-[#141311]/12 bg-white px-4 py-2 text-xs font-semibold text-[#141311] transition hover:bg-[#F3F0E8]"
                                >
                                    Edit Name &amp; Bio
                                </Link>
                                <Link
                                    href={`/hosts/${primaryHost.slug}`}
                                    className="inline-flex items-center gap-1.5 rounded-full bg-[#F3F0E8] px-4 py-2 text-xs font-semibold text-[#141311] transition hover:bg-[#E9E4D8]"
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
                        <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#524E47]">
                            Additional Host Pages
                        </h2>
                        <div className="grid gap-4 md:grid-cols-2">
                            {extraOrgHosts.map((host) => (
                                <div
                                    key={host.id}
                                    className="radius-card flex items-center justify-between gap-4 rounded-2xl p-5"
                                >
                                    <div className="min-w-0">
                                        <p className="truncate font-semibold text-[#141311]">
                                            {host.name}
                                        </p>
                                        <Link
                                            href={`/hosts/${host.slug}`}
                                            className="text-xs font-medium text-[#524E47] hover:text-[#141311]"
                                        >
                                            /hosts/{host.slug} →
                                        </Link>
                                    </div>
                                    <Link
                                        href={`/organizer/hosts/${host.id}`}
                                        className="rounded-full border border-[#141311]/10 bg-[#FAF9F5] p-2.5 text-[#141311] transition hover:bg-[#F3F0E8]"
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
