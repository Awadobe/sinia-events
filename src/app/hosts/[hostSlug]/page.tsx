import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import {
    ArrowLeft,
    ArrowRight,
    Building2,
    Calendar,
    CalendarDays,
    MapPin,
    Clock,
} from "lucide-react";
import { format } from "date-fns";
import { SubscribeForm } from "./subscribe-form";
import { SiteHeader } from "@/components/site-header";
import { EventCoverFallback } from "@/components/event-cover-fallback";

export const dynamic = "force-dynamic";

const admin = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co",
    process.env.SUPABASE_SERVICE_ROLE_KEY || "placeholder"
);

type HostEvent = {
    id: string;
    title: string;
    date: string;
    location: string | null;
    event_type: string | null;
    public_slug: string;
    image_url: string | null;
    theme_color: string | null;
};

function EventCard({
    event,
    hostSlug,
    past = false,
}: {
    event: HostEvent;
    hostSlug: string;
    past?: boolean;
}) {
    return (
        <Link
            href={`/hosts/${hostSlug}/events/${event.public_slug}`}
            className="radius-card group flex flex-col overflow-hidden rounded-[1.75rem] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_14px_34px_rgba(20,19,17,0.08)]"
        >
            <div className="p-2.5 pb-0">
                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[1.25rem] bg-[#F3F0E8]">
                    {event.image_url ? (
                        <Image
                            src={event.image_url}
                            alt={event.title}
                            fill
                            className={`object-cover transition duration-500 group-hover:scale-[1.03] ${past ? "grayscale-[25%]" : ""}`}
                            unoptimized
                        />
                    ) : (
                        <EventCoverFallback
                            title={event.title}
                            category={event.event_type || (past ? "Archive" : "Event")}
                        />
                    )}
                    <div className="absolute left-3 top-3 rounded-full border border-[#141311]/10 bg-white/95 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#141311] shadow-sm backdrop-blur-sm">
                        {event.event_type || "Event"}
                    </div>
                    {past && (
                        <div className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-[#141311]/75 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#FAF9F5] backdrop-blur-sm">
                            <Clock className="h-3 w-3" />
                            Ended
                        </div>
                    )}
                </div>
            </div>

            <div className="flex flex-grow flex-col p-5">
                <h3 className="line-clamp-2 text-[17px] font-semibold leading-snug text-[#141311] transition-colors group-hover:text-[#B84423]">
                    {event.title}
                </h3>
                <div className="mt-auto space-y-2 pt-4 text-[13px] text-[#524E47]">
                    <p className="flex items-center gap-2">
                        <Calendar className="h-3.5 w-3.5 shrink-0 text-[#78736A]" />
                        <span className="truncate tabular-nums">
                            {format(new Date(event.date), "EEE, MMM d · h:mm a")}
                        </span>
                    </p>
                    {event.location && (
                        <p className="flex items-center gap-2">
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#78736A]" />
                            <span className="truncate">{event.location}</span>
                        </p>
                    )}
                </div>
                <div className="mt-5 flex items-center justify-between border-t border-[#141311]/[0.07] pt-4 text-xs font-semibold text-[#141311]">
                    <span>{past ? "View archive" : "See event details"}</span>
                    <div className="flex h-7 w-7 items-center justify-center rounded-full border border-[#141311]/10 bg-[#FAF9F5] text-[#141311] transition-colors group-hover:border-[#141311] group-hover:bg-[#141311] group-hover:text-[#FAF9F5]">
                        <ArrowRight className="h-3.5 w-3.5" />
                    </div>
                </div>
            </div>
        </Link>
    );
}

export default async function PublicHostPage({
    params,
}: {
    params: { hostSlug: string };
}) {
    const { data: host } = await admin
        .from("hosts")
        .select("id, type, name, slug, description, logo_url")
        .eq("slug", params.hostSlug)
        .eq("status", "active")
        .maybeSingle();
    if (!host) notFound();

    const [{ data }, authResult] = await Promise.all([
        admin
            .from("events")
            .select("id, title, date, location, event_type, public_slug, image_url, theme_color")
            .eq("host_id", host.id)
            .eq("status", "published")
            .eq("visibility", "public")
            .order("date", { ascending: true }),
        createClient().auth.getUser(),
    ]);

    const user = authResult.data.user;
    const { data: platformAdmin } = user?.email
        ? await admin
              .from("platform_admins")
              .select("id")
              .ilike("email", user.email)
              .maybeSingle()
        : { data: null };

    const now = Date.now();
    const events = (data || []) as HostEvent[];
    const upcoming = events.filter((event) => new Date(event.date).getTime() >= now);
    const past = events.filter((event) => new Date(event.date).getTime() < now).reverse();

    return (
        <div className="min-h-screen bg-[#FAF9F5] text-[#141311]">
            <SiteHeader
                isAuthenticated={Boolean(user)}
                isPlatformAdmin={Boolean(platformAdmin)}
                active="none"
            />

            <main className="mx-auto max-w-6xl px-4 pb-20 pt-8 sm:px-6 sm:pt-12">
                <Link
                    href="/"
                    className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-[#524E47] transition-colors hover:text-[#141311]"
                >
                    <ArrowLeft className="h-4 w-4" />
                    All Events
                </Link>

                {/* Elevated Warm Ivory Editorial Host Hero — zero rainbow gradients */}
                <section className="radius-card-float relative overflow-hidden rounded-[2rem] p-6 sm:p-10">
                    <div className="grid gap-8 lg:grid-cols-[1fr_360px] lg:items-end">
                        <div>
                            <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-[1.5rem] border border-[#141311]/10 bg-[#141311] text-xl font-bold text-[#FAF9F5] shadow-sm sm:h-24 sm:w-24">
                                {host.logo_url ? (
                                    <Image
                                        src={host.logo_url}
                                        alt={host.name}
                                        width={96}
                                        height={96}
                                        className="h-full w-full object-cover"
                                        unoptimized
                                    />
                                ) : (
                                    host.name.slice(0, 2).toUpperCase()
                                )}
                            </div>

                            <div className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#FDF0EB] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#B84423]">
                                <Building2 className="h-3.5 w-3.5" />
                                {host.type === "organization"
                                    ? "Organization"
                                    : "Independent Host"}
                            </div>

                            <h1 className="font-serif-editorial mt-3 text-4xl leading-tight text-[#141311] sm:text-5xl">
                                {host.name}
                            </h1>

                            <p className="mt-3 max-w-2xl text-base leading-relaxed text-[#524E47]">
                                {host.description ||
                                    "Discover the gatherings, conversations, and communities hosted here on Radius."}
                            </p>

                            <div className="mt-6 flex flex-wrap gap-2.5">
                                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF5EE] px-3.5 py-1.5 text-xs font-semibold tabular-nums text-[#246344]">
                                    <span className="h-1.5 w-1.5 rounded-full bg-[#2F7D57]" />
                                    {upcoming.length} upcoming
                                </span>
                                <span className="rounded-full bg-[#F3F0E8] px-3.5 py-1.5 text-xs font-semibold tabular-nums text-[#524E47]">
                                    {past.length} past {past.length === 1 ? "event" : "events"}
                                </span>
                            </div>
                        </div>

                        <SubscribeForm
                            hostId={host.id}
                            hostName={host.name}
                            enabled={process.env.NEXT_PUBLIC_ORG_SUBSCRIPTIONS_ENABLED === "true"}
                        />
                    </div>
                </section>

                {/* Upcoming Events */}
                <section className="mt-14">
                    <div className="mb-7 flex items-end justify-between gap-4">
                        <div>
                            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B84423]">
                                On the calendar
                            </p>
                            <h2 className="font-serif-editorial mt-1 text-3xl text-[#141311]">
                                Upcoming Events
                            </h2>
                        </div>
                        <span className="rounded-full border border-[#141311]/10 bg-white px-3.5 py-1 text-xs font-semibold tabular-nums text-[#524E47]">
                            {upcoming.length}
                        </span>
                    </div>

                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {upcoming.map((event) => (
                            <EventCard key={event.id} event={event} hostSlug={host.slug} />
                        ))}
                        {!upcoming.length && (
                            <div className="radius-card rounded-[1.75rem] p-12 text-center sm:col-span-2 lg:col-span-3">
                                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F3F0E8] text-[#524E47]">
                                    <CalendarDays className="h-6 w-6" />
                                </div>
                                <h3 className="mt-4 text-base font-semibold text-[#141311]">
                                    Nothing scheduled just yet
                                </h3>
                                <p className="mx-auto mt-1.5 max-w-md text-sm text-[#524E47]">
                                    Check back soon for new gatherings hosted by {host.name}.
                                </p>
                            </div>
                        )}
                    </div>
                </section>

                {/* Past Events */}
                {past.length > 0 && (
                    <section className="mt-16 border-t border-[#141311]/[0.08] pt-12">
                        <div className="mb-7 flex items-end justify-between gap-4">
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#524E47]">
                                    Archive
                                </p>
                                <h2 className="font-serif-editorial mt-1 text-3xl text-[#141311]">
                                    Past Events
                                </h2>
                            </div>
                            <span className="rounded-full border border-[#141311]/10 bg-white px-3.5 py-1 text-xs font-semibold tabular-nums text-[#524E47]">
                                {past.length}
                            </span>
                        </div>
                        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                            {past.map((event) => (
                                <EventCard
                                    key={event.id}
                                    event={event}
                                    hostSlug={host.slug}
                                    past
                                />
                            ))}
                        </div>
                    </section>
                )}

                {/* Bottom Explore CTA */}
                <div className="radius-card mt-16 rounded-[1.75rem] px-6 py-7 sm:flex sm:items-center sm:justify-between sm:px-8">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B84423]">
                            Keep exploring
                        </p>
                        <h2 className="font-serif-editorial mt-1 text-2xl text-[#141311] sm:text-3xl">
                            Discover more gatherings on Radius
                        </h2>
                    </div>
                    <Link
                        href="/"
                        className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#141311] px-5 py-3 text-sm font-semibold text-[#FAF9F5] transition hover:bg-[#2A2825] sm:mt-0"
                    >
                        Explore all events <ArrowRight className="h-4 w-4" />
                    </Link>
                </div>
            </main>
        </div>
    );
}
