"use client";

import { useState, useEffect } from "react";
import { useParams, useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
    Loader2,
    CalendarDays,
    MapPin,
    ArrowLeft,
    CheckCircle2,
    Clock,
    Ticket,
    AlertCircle,
} from "lucide-react";
import { format } from "date-fns";
import QRCode from "qrcode";
import { EventCoverFallback } from "@/components/event-cover-fallback";

/* ─────────────── types ─────────────── */
interface EventData {
    id: string;
    title: string;
    event_type?: string;
    slug: string;
    public_slug?: string;
    host?: { slug: string } | null;
    date: string;
    end_date?: string;
    location?: string;
    is_virtual?: boolean;
    image_url?: string;
    theme_color?: string;
    theme_style?: string;
    theme_font?: string;
    theme_mode?: string;
    organizer?: { org_name?: string; name?: string };
}

interface RegistrationData {
    id: string;
    name: string;
    email: string;
    status: string;
    checked_in: boolean;
    checked_in_at?: string;
    created_at: string;
}

/* Refined solid editorial accents (no neon/AI gradients) */
const ACCENT_HEX: Record<string, string> = {
    slate: "#334155",
    rose: "#BE3A52",
    orange: "#D95D39",
    amber: "#B46D1B",
    emerald: "#2F7D57",
    sky: "#1E6F9F",
    indigo: "#4353B7",
    violet: "#6247AA",
    pink: "#B83B73",
    red: "#B9382C",
    cyan: "#197278",
    teal: "#1D6F63",
    lime: "#4D7C0F",
    yellow: "#A16207",
    fuchsia: "#9D2B8F",
    burgundy: "#7F1D3A",
    navy: "#1E3A5F",
    brown: "#7C4A2D",
    zinc: "#141311",
};

export default function TicketPage() {
    const params = useParams();
    const searchParams = useSearchParams();
    const slug = params.slug as string;
    const regId = searchParams.get("id");
    const invitationToken = searchParams.get("invite");

    const [loading, setLoading] = useState(true);
    const [event, setEvent] = useState<EventData | null>(null);
    const [registration, setRegistration] = useState<RegistrationData | null>(null);
    const [qrDataUrl, setQrDataUrl] = useState<string>("");
    const [error, setError] = useState<string>("");

    const baseEventHref =
        event?.host?.slug && event?.public_slug
            ? `/hosts/${event.host.slug}/events/${event.public_slug}`
            : `/events/${slug}`;
    const eventHref = `${baseEventHref}${invitationToken ? `?invite=${encodeURIComponent(invitationToken)}` : ""}`;

    useEffect(() => {
        if (!regId) {
            setError("No ticket ID provided.");
            setLoading(false);
            return;
        }
        const ticketId: string = regId;

        async function load() {
            try {
                const evRes = await fetch(
                    `/api/events/${slug}?t=${Date.now()}${invitationToken ? `&invite=${encodeURIComponent(invitationToken)}` : ""}`
                );
                if (!evRes.ok) {
                    setError("Event not found.");
                    setLoading(false);
                    return;
                }
                const evData = await evRes.json();
                setEvent(evData.event);

                const regRes = await fetch(
                    `/api/events/${slug}/registration?id=${encodeURIComponent(ticketId)}&t=${Date.now()}`
                );
                if (!regRes.ok) {
                    setError("Could not load this ticket.");
                    setLoading(false);
                    return;
                }
                const regData = await regRes.json();
                const found = regData.registration as RegistrationData | undefined;

                if (!found) {
                    setError("Ticket not found. Please check your link.");
                    setLoading(false);
                    return;
                }
                setRegistration(found);

                const checkInPayload = JSON.stringify({
                    type: "checkin",
                    registrationId: ticketId,
                    eventSlug: slug,
                });
                const qr = await QRCode.toDataURL(checkInPayload, {
                    width: 300,
                    margin: 2,
                    color: { dark: "#141311", light: "#ffffff" },
                    errorCorrectionLevel: "M",
                });
                setQrDataUrl(qr);
            } catch {
                setError("Something went wrong loading your ticket.");
            } finally {
                setLoading(false);
            }
        }
        load();
    }, [slug, regId, invitationToken]);

    const accent = ACCENT_HEX[event?.theme_color || "zinc"] || "#141311";

    /* ─── Loading ─── */
    if (loading) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-[#FAF9F5]">
                <Loader2 className="h-6 w-6 animate-spin text-[#524E47]" />
            </div>
        );
    }

    /* ─── Error ─── */
    if (error || !event || !registration) {
        return (
            <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#FAF9F5] px-6 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FDF0EB] text-[#D95D39]">
                    <AlertCircle className="h-6 w-6" />
                </div>
                <h1 className="text-xl font-bold text-[#141311]">
                    {error || "Ticket not found"}
                </h1>
                <Link
                    href={eventHref}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#141311] px-5 py-2.5 text-sm font-semibold text-[#FAF9F5]"
                >
                    <ArrowLeft className="h-4 w-4" /> Back to Event
                </Link>
            </div>
        );
    }

    const dateObj = new Date(event.date);
    const formattedDate = format(dateObj, "EEEE, MMMM d, yyyy");
    const formattedTime = format(dateObj, "h:mm a");
    const orgName =
        event.organizer?.org_name || event.organizer?.name || "Radius Host";

    return (
        /* Strictly Inter (font-sans) across the entire Digital QR Ticket Pass for clean scannability */
        <div className="min-h-screen bg-[#FAF9F5] font-sans text-[#141311]">
            {/* ─── Header bar ─── */}
            <header className="sticky top-0 z-50 border-b border-[#141311]/[0.07] bg-[#FAF9F5]/90 backdrop-blur-md">
                <div className="mx-auto flex max-w-lg items-center justify-between px-4 py-3.5 sm:px-5">
                    <Link
                        href={eventHref}
                        className="inline-flex items-center gap-2 text-sm font-semibold text-[#524E47] transition-colors hover:text-[#141311]"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Back to Event
                    </Link>
                    <Link
                        href="/profile"
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#141311]/12 bg-white px-3 py-1.5 text-xs font-semibold text-[#141311] transition hover:border-[#141311]/30"
                    >
                        <Ticket className="h-3.5 w-3.5 text-[#D95D39]" />
                        My Tickets
                    </Link>
                </div>
            </header>

            <div className="mx-auto max-w-lg space-y-5 px-4 py-8 sm:px-5">
                {/* ─── Archival Paper Boarding-Pass Card ─── */}
                <div className="radius-card-float relative overflow-hidden rounded-[2rem]">
                    {/* Subtle solid top accent strip */}
                    <div className="h-1.5 w-full" style={{ backgroundColor: accent }} />

                    {/* Framed cover artwork */}
                    <div className="p-3 pb-0">
                        <div className="relative h-40 w-full overflow-hidden rounded-[1.35rem] bg-[#F3F0E8]">
                            {event.image_url ? (
                                <Image
                                    src={event.image_url}
                                    alt={event.title}
                                    fill
                                    className="object-cover"
                                    unoptimized
                                />
                            ) : (
                                <EventCoverFallback
                                    title={event.title}
                                    category={event.event_type || "Admission Pass"}
                                />
                            )}
                        </div>
                    </div>

                    {/* Event Info — Bold Inter (never thin serif!) */}
                    <div className="px-6 pb-5 pt-5">
                        <div className="flex items-center justify-between gap-3">
                            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#524E47]">
                                {orgName}
                            </p>
                            {registration.checked_in ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF5EE] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.1em] text-[#246344]">
                                    <CheckCircle2 className="h-3 w-3" /> Checked In
                                </span>
                            ) : registration.status === "confirmed" ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF5EE] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.1em] text-[#246344]">
                                    <CheckCircle2 className="h-3 w-3" /> Confirmed
                                </span>
                            ) : (
                                <span className="inline-flex items-center gap-1 rounded-full bg-[#FBF4E6] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.1em] text-[#945E14]">
                                    <Clock className="h-3 w-3" /> Pending
                                </span>
                            )}
                        </div>

                        <h1 className="mt-2 text-2xl font-bold leading-snug tracking-[-0.02em] text-[#141311]">
                            {event.title}
                        </h1>

                        <div className="mt-5 space-y-3">
                            <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F3F0E8] text-[#141311]">
                                    <CalendarDays className="h-4 w-4" />
                                </div>
                                <div>
                                    <p className="text-sm font-semibold text-[#141311]">
                                        {formattedDate}
                                    </p>
                                    <p className="text-xs font-medium tabular-nums text-[#524E47]">
                                        {formattedTime}
                                    </p>
                                </div>
                            </div>

                            {event.location && (
                                <div className="flex items-center gap-3">
                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F3F0E8] text-[#141311]">
                                        <MapPin className="h-4 w-4" />
                                    </div>
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-semibold text-[#141311]">
                                            {event.location}
                                        </p>
                                        <p className="text-xs font-medium text-[#524E47]">
                                            {event.is_virtual ? "Online event" : "In-person venue"}
                                        </p>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* ─── Perforated Divider matching Warm Ivory #FAF9F5 ─── */}
                    <div className="relative my-1">
                        <div className="absolute -left-4 top-1/2 h-8 w-8 -translate-y-1/2 rounded-full border border-[#141311]/[0.09] bg-[#FAF9F5]" />
                        <div className="absolute -right-4 top-1/2 h-8 w-8 -translate-y-1/2 rounded-full border border-[#141311]/[0.09] bg-[#FAF9F5]" />
                        <div className="mx-7 border-t-2 border-dashed border-[#141311]/12" />
                    </div>

                    {/* ─── QR Code Section ─── */}
                    <div className="px-6 pb-7 pt-5 text-center">
                        {registration.checked_in ? (
                            <div className="space-y-2.5 py-4">
                                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#EAF5EE] text-[#2F7D57]">
                                    <CheckCircle2 className="h-6 w-6" />
                                </div>
                                <h3 className="text-lg font-bold text-[#141311]">
                                    Checked In
                                </h3>
                                <p className="text-sm text-[#524E47] tabular-nums">
                                    {registration.checked_in_at
                                        ? `Verified at ${format(new Date(registration.checked_in_at), "h:mm a, MMM d")}`
                                        : "Successfully checked in at the door"}
                                </p>
                            </div>
                        ) : (
                            <>
                                <p className="mb-4 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#524E47]">
                                    Present this QR code at entry
                                </p>
                                {qrDataUrl && (
                                    <div className="inline-block rounded-2xl border border-[#141311]/12 bg-white p-3.5 shadow-[0_2px_10px_rgba(20,19,17,0.04)]">
                                        <Image
                                            src={qrDataUrl}
                                            alt="Ticket QR Code"
                                            width={208}
                                            height={208}
                                            className="h-48 w-48 sm:h-52 sm:w-52"
                                        />
                                    </div>
                                )}
                                <p className="mt-3.5 text-xs font-medium text-[#524E47]">
                                    Pass ID{" "}
                                    <span className="rounded-md bg-[#F3F0E8] px-2 py-0.5 font-mono font-semibold text-[#141311]">
                                        {registration.id.slice(0, 8).toUpperCase()}
                                    </span>
                                </p>
                            </>
                        )}
                    </div>
                </div>

                {/* ─── Attendee Info Card ─── */}
                <div className="radius-card rounded-[1.5rem] px-5 py-4">
                    <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#524E47]">
                        Attendee
                    </p>
                    <div className="flex items-center gap-3.5">
                        <div
                            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-bold text-[#FAF9F5]"
                            style={{ backgroundColor: "#141311" }}
                        >
                            {registration.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                            <p className="truncate text-[15px] font-semibold text-[#141311]">
                                {registration.name}
                            </p>
                            <p className="truncate text-xs text-[#524E47]">
                                {registration.email}
                            </p>
                        </div>
                    </div>
                </div>

                {/* ─── Actions ─── */}
                <div className="flex flex-col gap-3 sm:flex-row">
                    <Link
                        href={eventHref}
                        className="flex-1 rounded-full bg-[#141311] py-3.5 text-center text-sm font-semibold text-[#FAF9F5] shadow-sm transition hover:bg-[#2A2825]"
                    >
                        View Event Details
                    </Link>
                    <Link
                        href="/"
                        className="flex-1 rounded-full border border-[#141311]/15 bg-white py-3.5 text-center text-sm font-semibold text-[#141311] shadow-[0_1px_3px_rgba(20,19,17,0.03)] transition hover:bg-[#F3F0E8]/70"
                    >
                        Browse All Events
                    </Link>
                </div>

                {/* ─── Footer ─── */}
                <p className="pt-3 text-center text-xs font-medium text-[#78736A]">
                    Issued via{" "}
                    <span className="font-semibold text-[#141311]">
                        Radius<span className="text-[#D95D39]">°</span>
                    </span>
                </p>
            </div>
        </div>
    );
}
