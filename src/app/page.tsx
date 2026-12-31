import Link from "next/link";
import Image from "next/image";
import { format } from "date-fns";
import {
  Calendar,
  Clock,
  Lock,
  MapPin,
  ArrowRight,
  Search,
  TicketCheck,
  QrCode,
  Users,
} from "lucide-react";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { EventsGrid } from "@/components/events-grid";
import { SiteHeader } from "@/components/site-header";
import { EventCoverFallback } from "@/components/event-cover-fallback";

const supabaseAdmin = createAdminClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co",
  process.env.SUPABASE_SERVICE_ROLE_KEY || "placeholder"
);

export const revalidate = 0;

async function getUpcomingEvents() {
  const now = new Date().toISOString();
  const { data, error } = await supabaseAdmin
    .from("events")
    .select(
      "id, title, date, end_date, location, image_url, event_type, slug, public_slug, theme_color, is_virtual, is_featured, host:hosts!inner(slug, status)"
    )
    .eq("status", "published")
    .eq("visibility", "public")
    .gte("date", now)
    .eq("hosts.status", "active")
    .order("date", { ascending: true });

  if (error) {
    console.error("Upcoming events fetch error:", error);
    return [];
  }
  return (data || []).map((event) => ({
    ...event,
    host: Array.isArray(event.host) ? event.host[0] || null : event.host,
  }));
}

async function getPastEvents() {
  const now = new Date().toISOString();
  const { data, error } = await supabaseAdmin
    .from("events")
    .select(
      "id, title, date, end_date, location, image_url, event_type, slug, public_slug, theme_color, is_virtual, host:hosts!inner(slug, status)"
    )
    .eq("status", "published")
    .eq("visibility", "public")
    .lt("date", now)
    .eq("hosts.status", "active")
    .order("date", { ascending: false })
    .limit(5);

  if (error) {
    console.error("Past events fetch error:", error);
    return [];
  }
  return (data || []).map((event) => ({
    ...event,
    host: Array.isArray(event.host) ? event.host[0] || null : event.host,
  }));
}

export default async function HomePage() {
  const [upcomingEvents, pastEventsRaw] = await Promise.all([
    getUpcomingEvents(),
    getPastEvents(),
  ]);
  const hasMorePastEvents = pastEventsRaw.length > 4;
  const pastEvents = pastEventsRaw.slice(0, 4);

  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: platformAdmin } = user?.email
    ? await supabaseAdmin
        .from("platform_admins")
        .select("id")
        .ilike("email", user.email)
        .maybeSingle()
    : { data: null };

  const featuredHeroEvent = upcomingEvents[0] || null;

  return (
    <div className="min-h-screen bg-[#FAF9F5] text-[#141311]">
      <SiteHeader
        isAuthenticated={Boolean(user)}
        isPlatformAdmin={Boolean(platformAdmin)}
        active="explore"
      />

      {/* Editorial Warm Ivory Hero */}
      <section className="relative overflow-hidden border-b border-[#141311]/[0.07]">
        <div className="mx-auto max-w-6xl px-4 pb-16 pt-12 sm:px-6 sm:pb-20 sm:pt-16 lg:pb-24 lg:pt-20">
          <div className="relative mx-auto max-w-3xl text-center">
            {/* Rotating Editorial Stamp — desktop only */}
            <div
              className="pointer-events-none absolute -right-24 -top-6 hidden h-24 w-24 items-center justify-center lg:flex"
              aria-hidden="true"
            >
              <svg
                viewBox="0 0 100 100"
                className="animate-stamp-spin h-full w-full text-[#141311]/70"
              >
                <defs>
                  <path
                    id="radiusHeroStamp"
                    d="M 50, 50 m -36, 0 a 36,36 0 1,1 72,0 a 36,36 0 1,1 -72,0"
                  />
                </defs>
                <text
                  fill="currentColor"
                  fontSize="7.2"
                  fontWeight="600"
                  letterSpacing="2.4"
                >
                  <textPath href="#radiusHeroStamp">
                    RADIUS · LIVE EVENTS · FREETOWN ·
                  </textPath>
                </text>
              </svg>
              <span className="absolute h-2.5 w-2.5 rounded-full bg-[#D95D39]" />
            </div>

            {/* Eyebrow pill */}
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#141311]/10 bg-white px-3.5 py-1.5 text-xs font-semibold tracking-[0.06em] text-[#524E47] shadow-[0_1px_4px_rgba(20,19,17,0.03)]">
              <span className="h-2 w-2 rounded-full bg-[#D95D39]" />
              <span>Events &amp; Communities</span>
            </div>

            <h1 className="font-serif-editorial text-5xl leading-[1.03] tracking-[-0.02em] text-[#141311] sm:text-6xl lg:text-[4.75rem]">
              Gatherings worth
              <br />
              <em className="italic">showing up for.</em>
            </h1>

            <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-[#524E47] sm:text-lg">
              Discover events, host memorable experiences, send private
              invitations, and run fast door check-in — all in one calm place.
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/events/new"
                className="inline-flex items-center gap-2 rounded-full bg-[#141311] px-6 py-3 text-sm font-semibold text-[#FAF9F5] shadow-sm transition hover:bg-[#2A2825]"
              >
                Create an event
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#upcoming-events"
                className="inline-flex items-center gap-2 rounded-full border border-[#141311]/14 bg-white px-6 py-3 text-sm font-semibold text-[#141311] shadow-[0_1px_3px_rgba(20,19,17,0.04)] transition hover:border-[#141311]/30 hover:bg-[#F3F0E8]/60"
              >
                Explore events
              </a>
            </div>
          </div>

          {/* Editorial Hero Centerpiece Visual + Subtle Floating UI Cards */}
          <div className="relative mx-auto mt-12 max-w-5xl">
            <div className="radius-card-float overflow-hidden rounded-3xl p-2 sm:p-2.5">
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-[#E9E1D2] sm:aspect-[21/10]">
                <Image
                  src="/images/hero-networking.jpg"
                  alt="Community builders and attendees networking at a live Radius event"
                  fill
                  priority
                  className="object-cover object-[center_28%]"
                />
              </div>
            </div>

            {/* Floating Live Event Chip — Top Left (md+) */}
            <div className="radius-card-float pointer-events-none absolute -left-3 top-6 hidden max-w-[250px] rounded-2xl px-4 py-3 md:block lg:-left-6">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-[#D95D39]" />
                <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#B84423]">
                  Next on Radius
                </span>
              </div>
              <p className="mt-1 truncate text-sm font-semibold text-[#141311]">
                {featuredHeroEvent ? featuredHeroEvent.title : "Community Gatherings"}
              </p>
              <p className="mt-0.5 truncate text-xs text-[#524E47] tabular-nums">
                {featuredHeroEvent
                  ? `${format(new Date(featuredHeroEvent.date), "EEE, MMM d")} · ${featuredHeroEvent.location || "Online"}`
                  : "Freetown & online · Free RSVP"}
              </p>
            </div>

            {/* Floating QR Check-In Card — Bottom Right (md+) */}
            <div className="radius-card-float pointer-events-none absolute -right-3 bottom-6 hidden items-center gap-3 rounded-2xl px-4 py-3 md:flex lg:-right-6">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF5EE] text-[#2F7D57]">
                <QrCode className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-semibold text-[#141311]">
                  Instant QR Check-In
                </p>
                <p className="text-xs text-[#524E47]">
                  Scannable passes · Co-Host ready
                </p>
              </div>
            </div>
          </div>

          {/* Crisp Floating Capability Preview Strip */}
          <div className="mx-auto mt-8 grid max-w-5xl grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="radius-card flex items-start gap-3.5 rounded-2xl p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FDF0EB] text-[#D95D39]">
                <QrCode className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-semibold text-[#141311]">
                  Instant QR Passes
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-[#524E47]">
                  Scannable tickets sent immediately after RSVP.
                </p>
              </div>
            </div>

            <div className="radius-card flex items-start gap-3.5 rounded-2xl p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF5EE] text-[#2F7D57]">
                <Users className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-semibold text-[#141311]">
                  Co-Hosts &amp; Check-In Team
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-[#524E47]">
                  Add co-hosts, managers, and door staff in one click.
                </p>
              </div>
            </div>

            <div className="radius-card flex items-start gap-3.5 rounded-2xl p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FBF4E6] text-[#C58225]">
                <Lock className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-semibold text-[#141311]">
                  Public or Invite-Only
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-[#524E47]">
                  Share openly on WhatsApp or run private guest lists.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Upcoming Events — Searchable & Filterable */}
      <section
        id="upcoming-events"
        className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20"
      >
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B84423]">
              On the calendar
            </p>
            <h2 className="font-serif-editorial mt-1 text-3xl text-[#141311] sm:text-4xl">
              Upcoming Events
            </h2>
          </div>
          {hasMorePastEvents && (
            <Link
              href="/events/past"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#524E47] transition-colors hover:text-[#141311]"
            >
              Past events <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
        <EventsGrid events={upcomingEvents} userLocation={null} />
      </section>

      {/* What you can do with Radius */}
      <section className="border-y border-[#141311]/[0.07] bg-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#B84423]">
              From idea to arrival
            </p>
            <h2 className="font-serif-editorial mt-2 text-3xl text-[#141311] sm:text-5xl">
              Everything you need to host well.
            </h2>
            <p className="mt-4 text-base leading-7 text-[#524E47]">
              Start as a guest looking for something worth attending, or use
              Radius to plan, promote, and run the room yourself.
            </p>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            <article className="flex flex-col rounded-[1.75rem] border border-[#141311]/9 bg-[#FAF9F5] p-7">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FDF0EB] text-[#D95D39]">
                <Search className="h-5 w-5" />
              </span>
              <h3 className="mt-6 text-lg font-semibold text-[#141311]">
                Discover and attend
              </h3>
              <p className="mt-2.5 text-sm leading-6 text-[#524E47]">
                Explore public events from organizers and communities, register
                in seconds, and keep every QR ticket in one place.
              </p>
              <a
                href="#upcoming-events"
                className="mt-auto inline-flex items-center gap-1.5 pt-6 text-sm font-semibold text-[#141311] hover:text-[#B84423]"
              >
                See upcoming events <ArrowRight className="h-3.5 w-3.5" />
              </a>
            </article>

            <article className="flex flex-col rounded-[1.75rem] border border-[#141311]/9 bg-[#FAF9F5] p-7">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EAF5EE] text-[#2F7D57]">
                <TicketCheck className="h-5 w-5" />
              </span>
              <h3 className="mt-6 text-lg font-semibold text-[#141311]">
                Create and manage
              </h3>
              <p className="mt-2.5 text-sm leading-6 text-[#524E47]">
                Publish events, collect custom registration fields, add co-hosts
                and check-in staff, and export attendance lists.
              </p>
              <Link
                href="/events/new"
                className="mt-auto inline-flex items-center gap-1.5 pt-6 text-sm font-semibold text-[#141311] hover:text-[#246344]"
              >
                Create an event <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </article>

            <article className="flex flex-col rounded-[1.75rem] border border-[#141311]/9 bg-[#FAF9F5] p-7">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FBF4E6] text-[#C58225]">
                <Lock className="h-5 w-5" />
              </span>
              <h3 className="mt-6 text-lg font-semibold text-[#141311]">
                Run invite-only events
              </h3>
              <p className="mt-2.5 text-sm leading-6 text-[#524E47]">
                Host private or unlisted gatherings, send personal email
                invitations, approve guests, and scan QR passes at the door.
              </p>
              <Link
                href="/events/new"
                className="mt-auto inline-flex items-center gap-1.5 pt-6 text-sm font-semibold text-[#141311] hover:text-[#945E14]"
              >
                Host a private event <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </article>
          </div>
        </div>
      </section>

      {/* Past Events — Horizontal Scroll Strip */}
      {pastEvents.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="mb-8 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#524E47]">
                Archive
              </p>
              <div className="mt-1 flex items-center gap-3">
                <h2 className="font-serif-editorial text-3xl text-[#141311] sm:text-4xl">
                  Past Events
                </h2>
                <span className="rounded-full border border-[#141311]/10 bg-white px-3 py-1 text-xs font-semibold tabular-nums text-[#524E47]">
                  {pastEvents.length}
                  {hasMorePastEvents ? "+" : ""}
                </span>
              </div>
            </div>
            {hasMorePastEvents && (
              <Link
                href="/events/past"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#524E47] transition-colors hover:text-[#141311]"
              >
                View all past
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>

          <div
            className="-mx-1 flex snap-x snap-mandatory gap-5 overflow-x-auto px-1 pb-4"
            style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
          >
            {pastEvents.map((event) => (
              <Link
                href={
                  event.host?.slug && event.public_slug
                    ? `/hosts/${event.host.slug}/events/${event.public_slug}`
                    : `/events/${event.slug}`
                }
                key={event.id}
                className="radius-card group flex w-[285px] flex-shrink-0 snap-start flex-col overflow-hidden rounded-[1.75rem] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_14px_34px_rgba(20,19,17,0.08)] sm:w-[305px]"
              >
                <div className="p-2.5 pb-0">
                  <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[1.25rem] bg-[#F3F0E8]">
                    {event.image_url ? (
                      <Image
                        src={event.image_url}
                        alt={event.title}
                        fill
                        className="object-cover grayscale-[25%] transition-transform duration-500 group-hover:scale-[1.03]"
                        unoptimized
                      />
                    ) : (
                      <EventCoverFallback
                        title={event.title}
                        category={event.event_type || "Archive"}
                      />
                    )}

                    <div className="absolute left-3 top-3 flex min-w-[3.1rem] flex-col items-center justify-center rounded-xl border border-[#141311]/10 bg-white/95 px-2.5 py-1.5 text-center shadow-sm backdrop-blur-sm">
                      <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#524E47] leading-none">
                        {format(new Date(event.date), "MMM")}
                      </span>
                      <span className="mt-0.5 text-base font-bold tabular-nums text-[#141311] leading-none">
                        {format(new Date(event.date), "d")}
                      </span>
                    </div>

                    <div className="absolute right-3 top-3">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#141311]/75 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#FAF9F5] backdrop-blur-sm">
                        <Clock className="h-3 w-3" />
                        Ended
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-grow flex-col p-5">
                  <h3 className="mb-3 line-clamp-2 text-base font-semibold leading-snug text-[#141311] transition-colors group-hover:text-[#524E47]">
                    {event.title}
                  </h3>

                  <div className="mt-auto space-y-1.5">
                    <div className="flex items-center gap-2 text-[13px] text-[#524E47]">
                      <Calendar className="h-3.5 w-3.5 shrink-0 text-[#78736A]" />
                      <span className="truncate tabular-nums">
                        {format(new Date(event.date), "MMM d, yyyy")}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-[13px] text-[#524E47]">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-[#78736A]" />
                      <span className="truncate">
                        {event.is_virtual
                          ? "Online Event"
                          : event.location || "Location TBD"}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-[#141311]/[0.07] pt-3.5">
                    <span className="rounded-full bg-[#F3F0E8] px-2.5 py-1 text-[11px] font-semibold text-[#524E47]">
                      Concluded
                    </span>
                    <div className="flex h-7 w-7 items-center justify-center rounded-full border border-[#141311]/10 bg-[#FAF9F5] text-[#524E47] transition-colors group-hover:border-[#141311] group-hover:bg-[#141311] group-hover:text-[#FAF9F5]">
                      <ArrowRight className="h-3.5 w-3.5" />
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Bottom Host CTA */}
      <section className="mx-auto max-w-6xl px-4 pb-20 pt-8 sm:px-6">
        <div className="radius-card-float grid gap-8 rounded-[2rem] p-8 sm:p-12 lg:grid-cols-[1fr_auto] lg:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#B84423]">
              Host on Radius
            </p>
            <h2 className="font-serif-editorial mt-2 text-3xl text-[#141311] sm:text-4xl">
              Ready to host your next gathering?
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-[#524E47]">
              Sign in to publish events, invite co-hosts and check-in staff,
              send updates to guests, and manage attendance from one clean
              dashboard.
            </p>
          </div>
          <Link
            href="/events/new"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-[#141311] px-6 py-3.5 text-sm font-semibold text-[#FAF9F5] shadow-sm transition hover:bg-[#2A2825]"
          >
            Create an event <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#141311]/[0.08] bg-white py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 px-4 sm:px-6 md:flex-row">
          <Link
            href="/"
            className="inline-flex items-baseline gap-0.5 text-base font-bold tracking-[-0.03em] text-[#141311]"
          >
            <span>Radius</span>
            <span className="text-[#D95D39]" aria-hidden="true">°</span>
          </Link>
          <nav className="flex flex-wrap justify-center gap-6 text-xs font-medium text-[#524E47]">
            <a href="#upcoming-events" className="hover:text-[#141311]">
              Explore
            </a>
            <Link href="/events/past" className="hover:text-[#141311]">
              Past events
            </Link>
            <Link href="/organizer" className="hover:text-[#141311]">
              My events
            </Link>
            <Link href="/profile" className="hover:text-[#141311]">
              My tickets
            </Link>
            <Link href="/events/new" className="hover:text-[#141311]">
              Create an event
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
