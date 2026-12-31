import Image from "next/image";
import Link from "next/link";
import { format } from "date-fns";
import { Calendar, MapPin, ArrowRight, ArrowLeft, Clock } from "lucide-react";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { SiteHeader } from "@/components/site-header";
import { EventCoverFallback } from "@/components/event-cover-fallback";

const supabaseAdmin = createAdminClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co",
  process.env.SUPABASE_SERVICE_ROLE_KEY || "placeholder"
);

export const revalidate = 0;

async function getAllPastEvents() {
  const now = new Date().toISOString();
  const { data, error } = await supabaseAdmin
    .from("events")
    .select(
      "id, title, date, end_date, location, image_url, event_type, slug, public_slug, theme_color, is_virtual, host:hosts(slug)"
    )
    .eq("status", "published")
    .eq("visibility", "public")
    .lt("date", now)
    .order("date", { ascending: false });

  if (error) {
    console.error("Past events fetch error:", error);
    return [];
  }
  return (data || []).map((event) => ({
    ...event,
    host: Array.isArray(event.host) ? event.host[0] || null : event.host,
  }));
}

export default async function PastEventsPage() {
  const pastEvents = await getAllPastEvents();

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

  return (
    <div className="min-h-screen bg-[#FAF9F5] text-[#141311]">
      <SiteHeader
        isAuthenticated={Boolean(user)}
        isPlatformAdmin={Boolean(platformAdmin)}
        active="past"
      />

      {/* Page Header */}
      <section className="mx-auto max-w-6xl px-4 pb-8 pt-10 sm:px-6 sm:pt-14">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-[#524E47] transition-colors hover:text-[#141311]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Explore
        </Link>
        <div className="flex flex-wrap items-center gap-3.5">
          <h1 className="font-serif-editorial text-4xl text-[#141311] sm:text-5xl">
            Past Events
          </h1>
          {pastEvents.length > 0 && (
            <span className="rounded-full border border-[#141311]/10 bg-white px-3.5 py-1 text-xs font-semibold tabular-nums text-[#524E47]">
              {pastEvents.length} {pastEvents.length === 1 ? "event" : "events"}
            </span>
          )}
        </div>
        <p className="mt-3 max-w-xl text-base text-[#524E47]">
          Browse previous gatherings hosted on Radius and see what communities
          have put together.
        </p>
      </section>

      {/* Past Events Grid */}
      <section className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
        {pastEvents.length === 0 ? (
          <div className="radius-card flex flex-col items-center justify-center rounded-[1.75rem] px-6 py-20 text-center">
            <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F3F0E8] text-[#524E47]">
              <Calendar className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-semibold text-[#141311]">
              No past events yet
            </h3>
            <p className="mt-2 max-w-sm text-sm text-[#524E47]">
              Past events will appear here once they&apos;ve concluded.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {pastEvents.map((event) => (
              <Link
                href={
                  event.host?.slug && event.public_slug
                    ? `/hosts/${event.host.slug}/events/${event.public_slug}`
                    : `/events/${event.slug}`
                }
                key={event.id}
                className="radius-card group flex flex-col overflow-hidden rounded-[1.75rem] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_14px_34px_rgba(20,19,17,0.08)]"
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
                  <h3 className="mb-3 line-clamp-2 text-[17px] font-semibold leading-snug text-[#141311] transition-colors group-hover:text-[#524E47]">
                    {event.title}
                  </h3>

                  <div className="mt-auto space-y-2">
                    <div className="flex items-center gap-2 text-[13px] text-[#524E47]">
                      <Calendar className="h-3.5 w-3.5 shrink-0 text-[#78736A]" />
                      <span className="truncate tabular-nums">
                        {format(new Date(event.date), "MMM d, yyyy")}
                        {event.end_date &&
                          ` – ${format(new Date(event.end_date), "MMM d, yyyy")}`}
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

                  <div className="mt-5 flex items-center justify-between border-t border-[#141311]/[0.07] pt-4">
                    <span className="rounded-full bg-[#F3F0E8] px-2.5 py-1 text-[11px] font-semibold text-[#524E47]">
                      Concluded
                    </span>
                    <div className="flex h-8 w-8 items-center justify-center rounded-full border border-[#141311]/10 bg-[#FAF9F5] text-[#524E47] transition-colors group-hover:border-[#141311] group-hover:bg-[#141311] group-hover:text-[#FAF9F5]">
                      <ArrowRight className="h-3.5 w-3.5" />
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Footer */}
      <footer className="border-t border-[#141311]/[0.08] bg-white py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 sm:px-6 md:flex-row">
          <Link
            href="/"
            className="inline-flex items-baseline gap-0.5 text-base font-bold tracking-[-0.03em] text-[#141311]"
          >
            <span>Radius</span>
            <span className="text-[#D95D39]" aria-hidden="true">°</span>
          </Link>
          <p className="text-xs text-[#524E47]">
            Gatherings worth showing up for.
          </p>
        </div>
      </footer>
    </div>
  );
}
