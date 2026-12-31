"use client";

import { useEffect, useState } from "react";
import { useParams, usePathname } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { format } from "date-fns";
import { ArrowLeft, Calendar, MapPin, ExternalLink, Copy, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type EventData = {
    id: string;
    title: string;
    date: string;
    end_date: string | null;
    location: string | null;
    image_url: string | null;
    slug: string;
    status: string;
    event_type: string;
    is_virtual: boolean;
    public_slug: string;
    host: { slug: string } | null;
};

const TABS = [
    { id: "overview", label: "Overview", href: "overview" },
    { id: "guests", label: "Guests", href: "guests" },
    { id: "checkin", label: "Check In", href: "checkin" },
    { id: "edit", label: "Edit", href: "edit" },
    { id: "blast", label: "Blast", href: "blast" },
    { id: "team", label: "Team", href: "team" },
];

export default function ManageEventLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const params = useParams();
    const pathname = usePathname();
    const slug = params.slug as string;
    const [event, setEvent] = useState<EventData | null>(null);
    const [loading, setLoading] = useState(true);
    const [checkInOnly, setCheckInOnly] = useState(false);
    const [canManageTeam, setCanManageTeam] = useState(false);

    useEffect(() => {
        async function load() {
            const [res, accessRes] = await Promise.all([
                fetch(`/api/events/${slug}`),
                fetch(`/api/events/${slug}/access`),
            ]);
            if (res.ok) {
                const { event } = await res.json();
                setEvent(event);
            }
            if (accessRes.ok) {
                const access = await accessRes.json();
                setCheckInOnly(Boolean(access.is_check_in_staff));
                setCanManageTeam(
                    Boolean(
                        access.can_manage_team ??
                            (access.is_owner || access.is_co_host || access.is_admin)
                    )
                );
            }
            setLoading(false);
        }
        load();
    }, [slug]);

    const activeTab = TABS.find((t) => pathname.includes(`/manage/${t.href}`))?.id || "overview";
    const publicEventPath =
        event?.host?.slug && event.public_slug
            ? `/hosts/${event.host.slug}/events/${event.public_slug}`
            : `/events/${slug}`;

    const copyLink = async () => {
        await navigator.clipboard.writeText(`${window.location.origin}${publicEventPath}`);
        toast.success("Event link copied!");
    };

    if (loading) {
        return (
            <div className="flex min-h-[60vh] items-center justify-center bg-[#FAF9F5]">
                <Loader2 className="h-6 w-6 animate-spin text-[#524E47]" />
            </div>
        );
    }

    if (!event) {
        return (
            <div className="flex min-h-[60vh] items-center justify-center bg-[#FAF9F5]">
                <p className="text-sm font-medium text-[#524E47]">Event not found</p>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#FAF9F5] font-sans text-[#141311]">
            {/* Elevated Warm Ivory Management Header */}
            <div className="radius-card mb-8 overflow-hidden rounded-[1.75rem]">
                <div className="px-5 pt-4 sm:px-6">
                    {/* Row 1: Back + Actions */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
                        <Link
                            href="/organizer"
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#524E47] transition-colors hover:text-[#141311]"
                        >
                            <ArrowLeft className="h-3.5 w-3.5" />
                            My Events
                        </Link>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={copyLink}
                                className="inline-flex items-center gap-1.5 rounded-full border border-[#141311]/12 bg-[#FAF9F5] px-3.5 py-1.5 text-xs font-semibold text-[#141311] transition hover:bg-[#F3F0E8]"
                            >
                                <Copy className="h-3.5 w-3.5" />
                                Copy Link
                            </button>
                            <Link
                                href={publicEventPath}
                                target="_blank"
                                className="inline-flex items-center gap-1.5 rounded-full bg-[#141311] px-3.5 py-1.5 text-xs font-semibold text-[#FAF9F5] transition hover:bg-[#2A2825]"
                            >
                                <ExternalLink className="h-3.5 w-3.5" />
                                View Page
                            </Link>
                        </div>
                    </div>

                    {/* Row 2: Event Summary */}
                    <div className="flex items-center gap-4 border-t border-[#141311]/[0.07] py-4">
                        {event.image_url && (
                            <div className="relative h-14 w-14 flex-shrink-0 overflow-hidden rounded-2xl border border-[#141311]/10">
                                <Image
                                    src={event.image_url}
                                    alt={event.title}
                                    fill
                                    className="object-cover"
                                    unoptimized
                                />
                            </div>
                        )}
                        <div className="min-w-0 flex-1">
                            <h1 className="truncate text-lg font-bold tracking-tight text-[#141311] sm:text-xl">
                                {event.title}
                            </h1>
                            <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-[#524E47]">
                                <span className="flex items-center gap-1 tabular-nums">
                                    <Calendar className="h-3.5 w-3.5 text-[#78736A]" />
                                    {format(new Date(event.date), "EEE, MMM d, yyyy")}
                                </span>
                                {event.location && (
                                    <span className="flex items-center gap-1">
                                        <MapPin className="h-3.5 w-3.5 text-[#78736A]" />
                                        {event.location}
                                    </span>
                                )}
                            </div>
                        </div>
                        <span
                            className={cn(
                                "inline-flex flex-shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.08em]",
                                event.status === "published"
                                    ? "bg-[#EAF5EE] text-[#246344]"
                                    : event.status === "cancelled"
                                      ? "bg-red-50 text-red-700"
                                      : "bg-[#FBF4E6] text-[#945E14]"
                            )}
                        >
                            <span
                                className={cn(
                                    "h-1.5 w-1.5 rounded-full",
                                    event.status === "published"
                                        ? "bg-[#2F7D57]"
                                        : event.status === "cancelled"
                                          ? "bg-red-500"
                                          : "bg-[#C58225]"
                                )}
                            />
                            {event.status}
                        </span>
                    </div>

                    {/* Row 3: Pill Tab Strip */}
                    <div
                        className="flex gap-1.5 overflow-x-auto border-t border-[#141311]/[0.07] py-3"
                        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
                    >
                        {TABS.filter((tab) => {
                            if (tab.id === "team" && !canManageTeam) return false;
                            return !checkInOnly || tab.id === "checkin" || tab.id === "guests";
                        }).map((tab) => (
                            <Link
                                key={tab.id}
                                href={`/admin/events/${slug}/manage/${tab.href}`}
                                className={cn(
                                    "shrink-0 rounded-full px-4 py-1.5 text-[13px] font-semibold transition-colors",
                                    activeTab === tab.id
                                        ? "bg-[#141311] text-[#FAF9F5] shadow-sm"
                                        : "text-[#524E47] hover:bg-[#FAF9F5] hover:text-[#141311]"
                                )}
                            >
                                {tab.label}
                            </Link>
                        ))}
                    </div>
                </div>
            </div>

            {/* Tab Content */}
            <div className="mx-auto max-w-5xl">{children}</div>
        </div>
    );
}
