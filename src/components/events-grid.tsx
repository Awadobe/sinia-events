"use client";

import { useState, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { format } from "date-fns";
import { Calendar, MapPin, ArrowRight, Search, X } from "lucide-react";
import { EventCoverFallback } from "@/components/event-cover-fallback";

type EventItem = {
  id: string;
  title: string;
  date: string;
  end_date: string | null;
  location: string | null;
  image_url: string | null;
  event_type: string;
  slug: string;
  public_slug?: string;
  host?: { slug: string } | null;
  theme_color: string;
  is_virtual: boolean;
  is_featured?: boolean;
};

const EVENT_TYPE_FILTERS = [
  "All",
  "Bootcamp",
  "Workshop",
  "Hackathon",
  "Meetup",
  "Conference",
  "Webinar",
];

export function EventsGrid({
  events,
  userLocation,
}: {
  events: EventItem[];
  userLocation: string | null;
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState("All");

  const dynamicTypes = useMemo(() => {
    const typesFromData = events
      .map((e) => e.event_type)
      .filter(Boolean)
      .map((t) => t.charAt(0).toUpperCase() + t.slice(1).toLowerCase());
    const uniqueTypes = Array.from(new Set(typesFromData));
    const allTypes = [...EVENT_TYPE_FILTERS];
    uniqueTypes.forEach((t) => {
      if (!allTypes.some((f) => f.toLowerCase() === t.toLowerCase())) {
        allTypes.push(t);
      }
    });
    return allTypes;
  }, [events]);

  const filteredEvents = useMemo(() => {
    let result = events;

    if (activeFilter !== "All") {
      result = result.filter(
        (e) => e.event_type?.toLowerCase() === activeFilter.toLowerCase()
      );
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (e) =>
          e.title.toLowerCase().includes(q) ||
          e.event_type?.toLowerCase().includes(q) ||
          e.location?.toLowerCase().includes(q)
      );
    }

    return result;
  }, [events, activeFilter, searchQuery]);

  const featuredEvents = filteredEvents.filter((e) => e.is_featured);
  const regularEvents = filteredEvents.filter((e) => !e.is_featured);
  const displayEvents =
    featuredEvents.length > 0 ? [...featuredEvents, ...regularEvents] : filteredEvents;

  return (
    <div className="space-y-6">
      {/* Search + Filter Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B665D]" />
          <input
            type="text"
            placeholder="Search events, cities, or topics..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-full border border-[#141311]/14 bg-white py-2.5 pl-10 pr-9 text-sm text-[#141311] placeholder:text-[#78736A] shadow-[0_1px_3px_rgba(20,19,17,0.03)] transition focus:border-[#141311] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#6B665D] transition-colors hover:bg-[#F3F0E8] hover:text-[#141311]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <span className="hidden shrink-0 rounded-full border border-[#141311]/10 bg-white px-3.5 py-1.5 text-xs font-semibold tabular-nums text-[#524E47] sm:inline-flex">
          {filteredEvents.length} {filteredEvents.length === 1 ? "event" : "events"}
        </span>
      </div>

      {/* Filter Pills */}
      <div
        className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1"
        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
      >
        {dynamicTypes.map((type) => {
          const isSelected = activeFilter === type;
          return (
            <button
              type="button"
              key={type}
              onClick={() => setActiveFilter(type)}
              className={`shrink-0 rounded-full px-4 py-2 text-[13px] font-medium transition-colors ${
                isSelected
                  ? "bg-[#141311] text-[#FAF9F5] shadow-sm"
                  : "border border-[#141311]/10 bg-white text-[#524E47] hover:border-[#141311]/25 hover:text-[#141311]"
              }`}
            >
              {type}
            </button>
          );
        })}
      </div>

      {/* Events Grid */}
      {displayEvents.length === 0 ? (
        <div className="radius-card flex flex-col items-center justify-center rounded-[1.75rem] px-6 py-20 text-center">
          <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F3F0E8] text-[#524E47]">
            <Search className="h-6 w-6" />
          </div>
          <h3 className="text-lg font-semibold text-[#141311]">
            {searchQuery || activeFilter !== "All"
              ? "No matching events"
              : "No upcoming events yet"}
          </h3>
          <p className="mt-2 max-w-sm text-sm text-[#524E47]">
            {searchQuery || activeFilter !== "All"
              ? "Try adjusting your search or picking another category."
              : "New events are added regularly. Check back soon or host your own."}
          </p>
          {(searchQuery || activeFilter !== "All") && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setActiveFilter("All");
              }}
              className="mt-5 rounded-full border border-[#141311]/15 bg-[#FAF9F5] px-4 py-2 text-xs font-semibold text-[#141311] transition hover:bg-[#F3F0E8]"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {displayEvents.map((event) => (
            <Link
              href={
                event.host?.slug && event.public_slug
                  ? `/hosts/${event.host.slug}/events/${event.public_slug}`
                  : `/events/${event.slug}`
              }
              key={event.id}
              className={`radius-card group flex flex-col overflow-hidden rounded-[1.75rem] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_14px_34px_rgba(20,19,17,0.08)] ${
                event.is_featured ? "ring-1 ring-[#D95D39]/35" : ""
              }`}
            >
              {/* Framed Cover Area */}
              <div className="p-2.5 pb-0">
                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[1.25rem] bg-[#F3F0E8]">
                  {event.image_url ? (
                    <Image
                      src={event.image_url}
                      alt={event.title}
                      fill
                      className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      unoptimized
                    />
                  ) : (
                    <EventCoverFallback
                      title={event.title}
                      category={event.event_type}
                    />
                  )}

                  {/* Floating Date Chip */}
                  <div className="absolute left-3 top-3 flex min-w-[3.1rem] flex-col items-center justify-center rounded-xl border border-[#141311]/10 bg-white/95 px-2.5 py-1.5 text-center shadow-sm backdrop-blur-sm">
                    <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#B84423] leading-none">
                      {format(new Date(event.date), "MMM")}
                    </span>
                    <span className="mt-0.5 text-base font-bold tabular-nums text-[#141311] leading-none">
                      {format(new Date(event.date), "d")}
                    </span>
                  </div>

                  {/* Top-Right Flat Badges */}
                  <div className="absolute right-3 top-3 flex flex-col items-end gap-1.5">
                    {event.is_featured && (
                      <span className="rounded-full bg-[#D95D39] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-white shadow-sm">
                        Featured
                      </span>
                    )}
                    {userLocation &&
                      event.location?.toLowerCase().includes(userLocation) && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#2F7D57] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-white shadow-sm">
                          <MapPin className="h-2.5 w-2.5" /> Near Me
                        </span>
                      )}
                    {event.event_type && (
                      <span className="rounded-full border border-white/15 bg-[#141311]/75 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#FAF9F5] backdrop-blur-sm">
                        {event.event_type}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Card Body */}
              <div className="flex flex-grow flex-col p-5">
                <h3 className="mb-3 line-clamp-2 text-[17px] font-semibold leading-snug tracking-[-0.015em] text-[#141311] transition-colors group-hover:text-[#B84423]">
                  {event.title}
                </h3>

                <div className="mt-auto space-y-2">
                  <div className="flex items-center gap-2 text-[13px] text-[#524E47]">
                    <Calendar className="h-3.5 w-3.5 shrink-0 text-[#78736A]" />
                    <span className="truncate tabular-nums">
                      {format(new Date(event.date), "EEE, MMM d · h:mm a")}
                      {event.end_date &&
                        ` – ${format(new Date(event.end_date), "h:mm a")}`}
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

                {/* Footer */}
                <div className="mt-5 flex items-center justify-between border-t border-[#141311]/[0.07] pt-4">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF5EE] px-2.5 py-1 text-[11px] font-semibold text-[#246344]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#2F7D57]" />
                    Free RSVP
                  </span>
                  <div className="flex h-8 w-8 items-center justify-center rounded-full border border-[#141311]/10 bg-[#FAF9F5] text-[#141311] transition-colors group-hover:border-[#141311] group-hover:bg-[#141311] group-hover:text-[#FAF9F5]">
                    <ArrowRight className="h-3.5 w-3.5" />
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
