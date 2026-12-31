"use client";

import { useEffect, useState, useRef } from "react";
import { useParams, useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import type { RegistrationAnswers, RegistrationField } from "@/lib/registration-fields";
import { EventCoverFallback } from "@/components/event-cover-fallback";

import { resolveTheme } from "@/lib/theme";
import {
    Calendar,
    MapPin,
    Users,
    Share2,
    Copy,
    CheckCircle2,
    Loader2,
    ExternalLink,
    X,
    Globe,
    Settings,
    Ticket,
    Search,
    ArrowLeft,
} from "lucide-react";

type OrganizerData = {
    id: string;
    org_name: string | null;
    name: string | null;
    avatar_url: string | null;
};

type HostData = {
    id: string;
    type: "individual" | "organization";
    name: string;
    slug: string;
    logo_url: string | null;
};

type EventData = {
    id: string;
    title: string;
    description: string | null;
    event_type: string;
    date: string;
    end_date: string | null;
    location: string | null;
    is_virtual: boolean;
    virtual_link: string | null;
    image_url: string | null;
    max_attendees: number | null;
    status: string;
    slug: string;
    theme_style: string;
    theme_color: string;
    theme_font: string;
    theme_mode: string;
    require_approval: boolean;
    registration_fields: RegistrationField[];
    organizer: OrganizerData | null;
    host: HostData | null;
};

/* ───── Helper: Generate Google Calendar URL ───── */
function googleCalendarUrl(event: EventData) {
    const start = new Date(event.date).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    const end = event.end_date
        ? new Date(event.end_date).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "")
        : new Date(new Date(event.date).getTime() + 2 * 60 * 60 * 1000)
            .toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    const params = new URLSearchParams({
        action: "TEMPLATE",
        text: event.title,
        dates: `${start}/${end}`,
        details: event.description || "",
        location: event.location || "",
    });
    return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/* ───── Helper: Generate iCal file ───── */
function downloadIcal(event: EventData) {
    const start = new Date(event.date).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    const end = event.end_date
        ? new Date(event.end_date).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "")
        : new Date(new Date(event.date).getTime() + 2 * 60 * 60 * 1000)
            .toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    const ical = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "BEGIN:VEVENT",
        `DTSTART:${start}`,
        `DTEND:${end}`,
        `SUMMARY:${event.title}`,
        `DESCRIPTION:${event.description || ""}`,
        `LOCATION:${event.location || ""}`,
        "END:VEVENT",
        "END:VCALENDAR",
    ].join("\r\n");
    const blob = new Blob([ical], { type: "text/calendar" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${event.slug}.ics`;
    a.click();
    URL.revokeObjectURL(url);
}

/* ───── Share helpers ───── */
function shareWhatsApp(event: EventData) {
    const url = window.location.href.split("?")[0];
    const text = `Check out this event: *${event.title}*\nDate: ${format(new Date(event.date), "EEE, MMM d · h:mm a")}\nLocation: ${event.location || "Online"}\n\n${url}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
}

function shareTwitter(event: EventData) {
    const url = window.location.href.split("?")[0];
    const text = `${event.title} — ${format(new Date(event.date), "MMM d")}`;
    window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`, "_blank");
}

function shareLinkedIn() {
    const url = window.location.href.split("?")[0];
    window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`, "_blank");
}

async function copyLink() {
    const url = window.location.href.split("?")[0];
    await navigator.clipboard.writeText(url);
    toast.success("Link copied!");
}

/* ───── Organizer display name helper ───── */
function getOrganizerName(organizer: OrganizerData | null, host?: HostData | null): string {
    if (host?.name) return host.name;
    if (!organizer) return "Radius Events";
    return organizer.org_name || organizer.name || "Radius Events";
}

function getOrganizerInitials(organizer: OrganizerData | null, host?: HostData | null): string {
    const name = getOrganizerName(organizer, host);
    return name
        .split(" ")
        .map((w) => w[0])
        .join("")
        .toUpperCase()
        .slice(0, 2);
}

/* ───── Crisp Social SVGs ───── */
function WhatsAppIcon() {
    return (
        <svg viewBox="0 0 24 24" className="h-4 w-4 text-[#2F7D57]" fill="currentColor" aria-hidden="true">
            <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2zm5.8 14.01c-.25.7-1.45 1.34-2 1.42-.51.08-1.15.11-1.86-.12-.43-.14-.98-.32-1.69-.63-2.97-1.28-4.91-4.27-5.06-4.47-.15-.2-1.21-1.61-1.21-3.07 0-1.46.77-2.18 1.04-2.48.27-.3.59-.37.79-.37.2 0 .4.01.57.01.18.01.43-.07.67.51.25.59.84 2.05.91 2.2.07.15.12.33.02.53-.1.2-.15.32-.3.5-.15.17-.31.39-.45.52-.15.15-.3.31-.13.61.17.3.77 1.27 1.65 2.06 1.13 1.01 2.09 1.32 2.39 1.47.3.15.47.12.64-.07.17-.2.74-.86.94-1.16.2-.3.4-.25.67-.15.27.1 1.73.82 2.03.96.3.15.5.22.57.35.08.13.08.73-.17 1.43z" />
        </svg>
    );
}

function XIcon() {
    return (
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-[#141311]" fill="currentColor" aria-hidden="true">
            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
    );
}

function LinkedInIcon() {
    return (
        <svg viewBox="0 0 24 24" className="h-4 w-4 text-[#0A66C2]" fill="currentColor" aria-hidden="true">
            <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
        </svg>
    );
}

/* ═══════════════════════════════════════════ */
/*           REGISTRATION MODAL               */
/* ═══════════════════════════════════════════ */

function CustomRegistrationField({
    field,
    value,
    onChange,
}: {
    field: RegistrationField;
    value: RegistrationAnswers[string] | undefined;
    onChange: (value: RegistrationAnswers[string]) => void;
}) {
    const inputClass =
        "w-full rounded-xl border border-[#141311]/15 bg-[#FAF9F5] px-4 py-3 text-sm text-[#141311] outline-none placeholder:text-[#78736A] transition focus:border-[#141311] focus:bg-white";
    const options = (field.options || []).filter(Boolean);
    return (
        <div>
            <label className="mb-1.5 block text-sm font-medium text-[#141311]">
                {field.label}
                {field.required && <span className="text-[#D95D39]"> *</span>}
            </label>
            {field.description && (
                <p className="mb-2 text-xs leading-relaxed text-[#524E47]">{field.description}</p>
            )}
            {field.type === "long_text" ? (
                <textarea
                    required={field.required}
                    rows={4}
                    value={String(value || "")}
                    onChange={(e) => onChange(e.target.value)}
                    className={`${inputClass} resize-none`}
                />
            ) : field.type === "select" ? (
                <select
                    required={field.required}
                    value={String(value || "")}
                    onChange={(e) => onChange(e.target.value)}
                    className={inputClass}
                >
                    <option value="">Select an option</option>
                    {options.map((option) => (
                        <option key={option} value={option}>
                            {option}
                        </option>
                    ))}
                </select>
            ) : field.type === "radio" ? (
                <div className="space-y-2">
                    {options.map((option) => (
                        <label
                            key={option}
                            className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#141311]/12 bg-[#FAF9F5] px-4 py-3 text-sm text-[#141311] transition hover:border-[#141311]/30"
                        >
                            <input
                                type="radio"
                                name={field.id}
                                required={field.required}
                                checked={value === option}
                                onChange={() => onChange(option)}
                                className="accent-[#141311]"
                            />
                            {option}
                        </label>
                    ))}
                </div>
            ) : field.type === "multi_select" ? (
                <div className="space-y-2">
                    {options.map((option) => {
                        const selected = Array.isArray(value) ? value : [];
                        return (
                            <label
                                key={option}
                                className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#141311]/12 bg-[#FAF9F5] px-4 py-3 text-sm text-[#141311] transition hover:border-[#141311]/30"
                            >
                                <input
                                    type="checkbox"
                                    checked={selected.includes(option)}
                                    onChange={(e) =>
                                        onChange(
                                            e.target.checked
                                                ? [...selected, option]
                                                : selected.filter((item) => item !== option)
                                        )
                                    }
                                    className="accent-[#141311]"
                                />
                                {option}
                            </label>
                        );
                    })}
                </div>
            ) : field.type === "checkbox" ? (
                <div className="grid grid-cols-2 gap-2">
                    <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#141311]/12 bg-[#FAF9F5] px-4 py-3 text-sm text-[#141311]">
                        <input
                            type="radio"
                            name={field.id}
                            required={field.required}
                            checked={value === true}
                            onChange={() => onChange(true)}
                            className="accent-[#141311]"
                        />
                        Yes
                    </label>
                    <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#141311]/12 bg-[#FAF9F5] px-4 py-3 text-sm text-[#141311]">
                        <input
                            type="radio"
                            name={field.id}
                            required={field.required}
                            checked={value === false}
                            onChange={() => onChange(false)}
                            className="accent-[#141311]"
                        />
                        No
                    </label>
                </div>
            ) : (
                <input
                    type={field.type === "number" ? "number" : field.type === "phone" ? "tel" : "text"}
                    required={field.required}
                    value={String(value || "")}
                    onChange={(e) => onChange(e.target.value)}
                    className={inputClass}
                />
            )}
        </div>
    );
}

function RegistrationModal({
    event,
    invitationToken,
    isAuthenticated,
    onClose,
    onSuccess,
}: {
    event: EventData;
    invitationToken?: string | null;
    isAuthenticated: boolean;
    onClose: () => void;
    onSuccess: (regId?: string, regEmail?: string) => void;
}) {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [customAnswers, setCustomAnswers] = useState<RegistrationAnswers>({});
    const overlayRef = useRef<HTMLDivElement>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);

        try {
            const res = await fetch("/api/events/register", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    event_id: event.id,
                    name,
                    email,
                    phone: null,
                    custom_answers: customAnswers,
                    invitation_token: invitationToken,
                }),
            });
            const result = await res.json();
            if (!res.ok) {
                toast.error(result.error || "Registration failed");
            } else {
                toast.success(
                    event.require_approval
                        ? "Your request has been submitted!"
                        : "You're registered! Your ticket is ready."
                );
                if (!isAuthenticated) {
                    try {
                        localStorage.setItem(
                            `registered_${event.slug}`,
                            JSON.stringify({
                                email,
                                name,
                                registrationId: result.registration?.id,
                            })
                        );
                    } catch {}
                }
                onSuccess(result.registration?.id, email);
            }
        } catch {
            toast.error("Something went wrong. Please try again.");
        }
        setSubmitting(false);
    };

    return (
        <div
            ref={overlayRef}
            onClick={(e) => {
                if (e.target === overlayRef.current) onClose();
            }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4"
            style={{ animation: "modalFadeIn 0.2s ease-out" }}
        >
            <div className="absolute inset-0 bg-[#141311]/45 backdrop-blur-sm" />

            <div
                className="relative z-10 max-h-[90vh] w-full max-w-md overflow-y-auto rounded-[1.75rem] border border-[#141311]/10 bg-white shadow-[0_24px_60px_rgba(20,19,17,0.18)]"
                style={{ animation: "modalSlideUp 0.25s ease-out" }}
            >
                <button
                    type="button"
                    onClick={onClose}
                    className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-[#F3F0E8] text-[#524E47] transition hover:bg-[#141311] hover:text-[#FAF9F5]"
                    aria-label="Close"
                >
                    <X className="h-4 w-4" />
                </button>

                <div className="p-7 sm:p-8">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#B84423]">
                        Registration
                    </p>
                    <h2 className="mt-1 text-xl font-bold tracking-tight text-[#141311]">
                        Your details
                    </h2>
                    <p className="mt-1 text-xs text-[#524E47]">
                        We&apos;ll send your QR ticket straight to your email.
                    </p>

                    <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-[#141311]">
                                Full name <span className="text-[#D95D39]">*</span>
                            </label>
                            <input
                                required
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="e.g. Aminata Camara"
                                className="w-full rounded-xl border border-[#141311]/15 bg-[#FAF9F5] px-4 py-3 text-sm text-[#141311] placeholder:text-[#78736A] transition focus:border-[#141311] focus:bg-white focus:outline-none"
                            />
                        </div>

                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-[#141311]">
                                Email address <span className="text-[#D95D39]">*</span>
                            </label>
                            <input
                                required
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="you@email.com"
                                className="w-full rounded-xl border border-[#141311]/15 bg-[#FAF9F5] px-4 py-3 text-sm text-[#141311] placeholder:text-[#78736A] transition focus:border-[#141311] focus:bg-white focus:outline-none"
                            />
                        </div>

                        {(event.registration_fields || []).map((field) => (
                            <CustomRegistrationField
                                key={field.id}
                                field={field}
                                value={customAnswers[field.id]}
                                onChange={(value) =>
                                    setCustomAnswers((answers) => ({ ...answers, [field.id]: value }))
                                }
                            />
                        ))}

                        <button
                            type="submit"
                            disabled={submitting || !name || !email}
                            className={cn(
                                "mt-2 w-full rounded-full py-3.5 text-sm font-semibold text-[#FAF9F5] shadow-sm transition",
                                submitting || !name || !email
                                    ? "cursor-not-allowed bg-[#141311]/30"
                                    : "bg-[#141311] hover:bg-[#2A2825] active:scale-[0.99]"
                            )}
                        >
                            {submitting ? (
                                <Loader2 className="mx-auto h-4 w-4 animate-spin" />
                            ) : event.require_approval ? (
                                "Request to Join"
                            ) : (
                                "Confirm Registration"
                            )}
                        </button>
                    </form>
                </div>
            </div>

            <style jsx>{`
                @keyframes modalFadeIn {
                    from { opacity: 0; }
                    to { opacity: 1; }
                }
                @keyframes modalSlideUp {
                    from { opacity: 0; transform: translateY(14px) scale(0.98); }
                    to { opacity: 1; transform: translateY(0) scale(1); }
                }
            `}</style>
        </div>
    );
}

/* ═══════════════════════════════════════════ */
/*               PAGE COMPONENT               */
/* ═══════════════════════════════════════════ */

export default function PublicEventPage() {
    const params = useParams();
    const searchParams = useSearchParams();
    const slug = params.slug as string;
    const invitationToken = searchParams.get("invite");

    const [event, setEvent] = useState<EventData | null>(null);
    const [attendeeCount, setAttendeeCount] = useState(0);
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [canManage, setCanManage] = useState(false);
    const [teamRole, setTeamRole] = useState<"manager" | "check_in" | null>(null);
    const [loading, setLoading] = useState(true);
    const [notFound, setNotFound] = useState(false);

    const [showModal, setShowModal] = useState(false);
    const [registered, setRegistered] = useState(false);
    const [registrationId, setRegistrationId] = useState<string | null>(null);
    const [registeredEmail, setRegisteredEmail] = useState<string | null>(null);
    const [showShare, setShowShare] = useState(false);

    useEffect(() => {
        async function load() {
            const [res, accessRes, accountRegistrationRes] = await Promise.all([
                fetch(
                    `/api/events/${slug}?t=${Date.now()}${invitationToken ? `&invite=${encodeURIComponent(invitationToken)}` : ""}`,
                    { cache: "no-store" }
                ),
                fetch(`/api/events/${slug}/access?t=${Date.now()}`),
                fetch(`/api/events/${slug}/registration?t=${Date.now()}`),
            ]);
            if (!res.ok) {
                setNotFound(true);
                setLoading(false);
                return;
            }
            const data = await res.json();
            setEvent(data.event);
            setAttendeeCount(data.attendee_count ?? 0);
            if (data.invitation_registration_id) {
                setRegistered(true);
                setRegistrationId(data.invitation_registration_id);
            }
            if (accessRes.ok) {
                const access = await accessRes.json();
                setIsAuthenticated(Boolean(access.authenticated));
                const isEventTeam = Boolean(access.is_event_team);
                setCanManage(isEventTeam);
                setTeamRole(access.is_check_in_staff ? "check_in" : isEventTeam ? "manager" : null);
            }
            setLoading(false);

            if (accountRegistrationRes.ok) {
                const accountRegistration = await accountRegistrationRes.json();
                if (accountRegistration.registration) {
                    setRegistered(true);
                    setRegistrationId(accountRegistration.registration.id);
                    setRegisteredEmail(accountRegistration.registration.email || null);
                } else if (!data.invitation_registration_id) {
                    setRegistered(false);
                    setRegistrationId(null);
                    setRegisteredEmail(null);
                }
                return;
            }

            try {
                const stored = localStorage.getItem(`registered_${slug}`);
                if (stored) {
                    const parsed = JSON.parse(stored);
                    if (parsed.registrationId) {
                        const regRes = await fetch(
                            `/api/events/${slug}/registration?id=${encodeURIComponent(parsed.registrationId)}&t=${Date.now()}`
                        );
                        if (regRes.ok) {
                            const regData = await regRes.json();
                            if (regData.registration) {
                                setRegistered(true);
                                setRegistrationId(regData.registration.id);
                                setRegisteredEmail(regData.registration.email || null);
                            }
                        }
                    }
                }
            } catch {}
        }
        load();
    }, [slug, invitationToken]);

    useEffect(() => {
        const handler = () => setShowShare(false);
        if (showShare) {
            document.addEventListener("click", handler);
            return () => document.removeEventListener("click", handler);
        }
    }, [showShare]);

    /* ───── Loading / Not found states ───── */
    if (loading) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-[#FAF9F5]">
                <Loader2 className="h-6 w-6 animate-spin text-[#524E47]" />
            </div>
        );
    }

    if (notFound || !event) {
        return (
            <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#FAF9F5] px-6 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F3F0E8] text-[#524E47]">
                    <Search className="h-6 w-6" />
                </div>
                <h1 className="font-serif-editorial text-3xl text-[#141311]">Event not found</h1>
                <p className="max-w-sm text-sm text-[#524E47]">
                    This event may have been removed or the link may be incorrect.
                </p>
                <Link
                    href="/"
                    className="mt-2 inline-flex items-center gap-2 rounded-full bg-[#141311] px-5 py-2.5 text-sm font-semibold text-[#FAF9F5]"
                >
                    <ArrowLeft className="h-4 w-4" />
                    Back to Explore
                </Link>
            </div>
        );
    }

    const eventDate = new Date(event.date);
    const isPast = eventDate.getTime() < Date.now();
    const isCancelled = event.status === "cancelled";
    const spotsLeft = event.max_attendees ? event.max_attendees - attendeeCount : null;
    const isFull = spotsLeft !== null && spotsLeft <= 0;
    const organizerName = getOrganizerName(event.organizer, event.host);
    const organizerInitials = getOrganizerInitials(event.organizer, event.host);
    const organizerImage = event.host?.logo_url || event.organizer?.avatar_url;

    const monthAbbr = format(eventDate, "MMM").toUpperCase();
    const dayNum = format(eventDate, "d");
    const dayOfWeek = format(eventDate, "EEEE");
    const fullDate = format(eventDate, "MMMM d");
    const startTime = format(eventDate, "h:mm a");
    const endTime = event.end_date ? format(new Date(event.end_date), "h:mm a") : null;
    const resolvedTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const timeZone = ["Africa/Freetown", "Africa/Monrovia", "Africa/Abidjan", "GMT", "UTC"].includes(
        resolvedTimeZone
    )
        ? "GMT (Sierra Leone)"
        : resolvedTimeZone.split("/").pop()?.replace(/_/g, " ") || "GMT";

    const theme = resolveTheme({
        color: event.theme_color,
        style: event.theme_style,
        font: event.theme_font,
        mode: event.theme_mode,
    });

    const ticketHref = registrationId
        ? `/events/${slug}/ticket?id=${registrationId}${invitationToken ? `&invite=${encodeURIComponent(invitationToken)}` : ""}`
        : null;

    const showMobileRsvpBar = !isCancelled && !isPast && (!isFull || registered);

    return (
        <div
            className="min-h-screen"
            style={{ background: theme.pageBackground, fontFamily: theme.fontFamily }}
        >
            {/* ───── Top Navigation Bar ───── */}
            <header
                className="sticky top-0 z-50 border-b backdrop-blur-md"
                style={{
                    backgroundColor: theme.headerBackground,
                    borderColor: theme.isDark ? "rgba(255,255,255,0.08)" : "rgba(20,19,17,0.07)",
                }}
            >
                <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
                    <Link
                        href="/"
                        className="inline-flex items-baseline gap-0.5 text-[19px] font-bold tracking-[-0.03em] transition-opacity hover:opacity-80"
                        style={{ color: theme.text }}
                    >
                        <span>Radius</span>
                        <span className="text-[#D95D39]" aria-hidden="true">°</span>
                    </Link>

                    <div className="flex items-center gap-2.5">
                        {canManage && (
                            <Link
                                href={`/admin/events/${slug}/manage/${teamRole === "check_in" ? "checkin" : "overview"}`}
                                className="inline-flex items-center gap-1.5 rounded-full bg-[#141311] px-4 py-2 text-[13px] font-semibold text-[#FAF9F5] shadow-sm transition hover:bg-[#2A2825]"
                            >
                                <Settings className="h-3.5 w-3.5" />
                                {teamRole === "check_in" ? "Check in" : "Manage"}
                            </Link>
                        )}

                        {/* Share dropdown */}
                        <div className="relative" onClick={(e) => e.stopPropagation()}>
                            <button
                                type="button"
                                onClick={() => setShowShare(!showShare)}
                                className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-semibold transition"
                                style={{
                                    backgroundColor: theme.isDark ? "rgba(255,255,255,0.1)" : "#FFFFFF",
                                    color: theme.text,
                                    border: `1px solid ${theme.cardBorder}`,
                                }}
                            >
                                <Share2 className="h-3.5 w-3.5" />
                                Share
                            </button>
                            {showShare && (
                                <div className="animate-in fade-in slide-in-from-top-2 absolute right-0 top-full z-50 mt-2 w-52 rounded-2xl border border-[#141311]/10 bg-white p-1.5 text-[#141311] shadow-[0_14px_36px_rgba(20,19,17,0.12)] duration-150">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            shareWhatsApp(event);
                                            setShowShare(false);
                                        }}
                                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[#141311] transition hover:bg-[#FAF9F5]"
                                    >
                                        <WhatsAppIcon />
                                        WhatsApp
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            shareTwitter(event);
                                            setShowShare(false);
                                        }}
                                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[#141311] transition hover:bg-[#FAF9F5]"
                                    >
                                        <XIcon />
                                        Twitter / X
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            shareLinkedIn();
                                            setShowShare(false);
                                        }}
                                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[#141311] transition hover:bg-[#FAF9F5]"
                                    >
                                        <LinkedInIcon />
                                        LinkedIn
                                    </button>
                                    <div className="my-1 border-t border-[#141311]/[0.07]" />
                                    <button
                                        type="button"
                                        onClick={() => {
                                            copyLink();
                                            setShowShare(false);
                                        }}
                                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[#141311] transition hover:bg-[#FAF9F5]"
                                    >
                                        <Copy className="h-3.5 w-3.5 text-[#524E47]" />
                                        Copy link
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </header>

            {/* ───── Main Content ───── */}
            <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
                <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(380px,460px)] lg:gap-12">
                    {/* ═══════ LEFT COLUMN (Cover + Host) ═══════ */}
                    <div className="order-2 space-y-6 lg:order-1">
                        {/* Framed Cover Artwork */}
                        <div
                            className="overflow-hidden rounded-[1.75rem] p-2.5 shadow-[0_8px_28px_rgba(20,19,17,0.05)]"
                            style={{
                                backgroundColor: theme.cardBackground,
                                border: `1px solid ${theme.cardBorder}`,
                            }}
                        >
                            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[1.25rem]">
                                {event.image_url ? (
                                    <Image
                                        src={event.image_url}
                                        alt={event.title}
                                        fill
                                        className="object-cover"
                                        unoptimized
                                        priority
                                    />
                                ) : (
                                    <EventCoverFallback
                                        title={event.title}
                                        category={event.event_type}
                                    />
                                )}
                            </div>
                        </div>

                        {/* Hosted By card */}
                        <div
                            className="rounded-[1.5rem] p-5 sm:p-6"
                            style={{
                                backgroundColor: theme.cardBackground,
                                border: `1px solid ${theme.cardBorder}`,
                            }}
                        >
                            <p
                                className="mb-3.5 text-[11px] font-semibold uppercase tracking-[0.16em]"
                                style={{ color: theme.textMuted }}
                            >
                                Hosted by
                            </p>
                            {event.host?.slug ? (
                                <Link
                                    href={`/hosts/${event.host.slug}`}
                                    className="group flex items-center gap-3.5"
                                >
                                    {organizerImage ? (
                                        <Image
                                            src={organizerImage}
                                            alt={organizerName}
                                            width={44}
                                            height={44}
                                            className="h-11 w-11 rounded-full object-cover ring-1 ring-black/10"
                                            unoptimized
                                        />
                                    ) : (
                                        <div
                                            className="flex h-11 w-11 items-center justify-center rounded-full text-sm font-bold text-white"
                                            style={{ backgroundColor: theme.primary }}
                                        >
                                            {organizerInitials}
                                        </div>
                                    )}
                                    <div>
                                        <p
                                            className="font-semibold group-hover:underline"
                                            style={{ color: theme.text }}
                                        >
                                            {organizerName}
                                        </p>
                                        <p className="text-xs" style={{ color: theme.textMuted }}>
                                            View host profile &amp; events
                                        </p>
                                    </div>
                                </Link>
                            ) : (
                                <div className="flex items-center gap-3.5">
                                    {organizerImage ? (
                                        <Image
                                            src={organizerImage}
                                            alt={organizerName}
                                            width={44}
                                            height={44}
                                            className="h-11 w-11 rounded-full object-cover ring-1 ring-black/10"
                                            unoptimized
                                        />
                                    ) : (
                                        <div
                                            className="flex h-11 w-11 items-center justify-center rounded-full text-sm font-bold text-white"
                                            style={{ backgroundColor: theme.primary }}
                                        >
                                            {organizerInitials}
                                        </div>
                                    )}
                                    <div>
                                        <p className="font-semibold" style={{ color: theme.text }}>
                                            {organizerName}
                                        </p>
                                        <p className="text-xs" style={{ color: theme.textMuted }}>
                                            Event Organizer
                                        </p>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* ═══════ RIGHT COLUMN (Details + Registration) ═══════ */}
                    <div className="order-1 space-y-6 lg:order-2">
                        {event.event_type && (
                            <span
                                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em]"
                                style={{
                                    backgroundColor: theme.isDark
                                        ? "rgba(255,255,255,0.08)"
                                        : "#FFFFFF",
                                    color: theme.textMuted,
                                    border: `1px solid ${theme.cardBorder}`,
                                }}
                            >
                                <span
                                    className="h-1.5 w-1.5 rounded-full"
                                    style={{ backgroundColor: theme.primary }}
                                />
                                {event.event_type}
                            </span>
                        )}

                        <h1
                            className="text-3xl font-bold leading-[1.15] tracking-[-0.025em] sm:text-4xl"
                            style={{ color: theme.text }}
                        >
                            {event.title}
                        </h1>

                        {/* Date & Location Rows */}
                        <div className="space-y-3.5">
                            <div className="flex items-start gap-3.5">
                                <div
                                    className="flex h-12 w-12 shrink-0 flex-col items-center justify-center overflow-hidden rounded-2xl shadow-[0_1px_4px_rgba(20,19,17,0.04)]"
                                    style={{
                                        backgroundColor: theme.cardBackground,
                                        border: `1px solid ${theme.cardBorder}`,
                                    }}
                                >
                                    <span
                                        className="text-[10px] font-bold uppercase leading-none"
                                        style={{ color: theme.primary }}
                                    >
                                        {monthAbbr}
                                    </span>
                                    <span
                                        className="mt-0.5 text-lg font-bold tabular-nums leading-none"
                                        style={{ color: theme.text }}
                                    >
                                        {dayNum}
                                    </span>
                                </div>
                                <div>
                                    <p className="text-[15px] font-semibold" style={{ color: theme.text }}>
                                        {dayOfWeek}, {fullDate}
                                    </p>
                                    <p
                                        className="mt-0.5 text-sm tabular-nums"
                                        style={{ color: theme.textMuted }}
                                    >
                                        {startTime}
                                        {endTime && ` – ${endTime}`} · {timeZone}
                                    </p>
                                </div>
                            </div>

                            {event.location && (
                                <div className="flex items-start gap-3.5">
                                    <div
                                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl shadow-[0_1px_4px_rgba(20,19,17,0.04)]"
                                        style={{
                                            backgroundColor: theme.cardBackground,
                                            border: `1px solid ${theme.cardBorder}`,
                                        }}
                                    >
                                        {event.is_virtual ? (
                                            <Globe className="h-5 w-5" style={{ color: theme.primary }} />
                                        ) : (
                                            <MapPin className="h-5 w-5" style={{ color: theme.primary }} />
                                        )}
                                    </div>
                                    <div>
                                        <p className="text-[15px] font-semibold" style={{ color: theme.text }}>
                                            {event.location}
                                        </p>
                                        <p className="mt-0.5 text-sm" style={{ color: theme.textMuted }}>
                                            {event.is_virtual ? "Online event" : "In-person venue"}
                                        </p>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* ─── Registration Card ─── */}
                        <div
                            className="overflow-hidden rounded-[1.75rem] shadow-[0_10px_30px_rgba(20,19,17,0.06)]"
                            style={{
                                backgroundColor: theme.cardBackground,
                                border: `1px solid ${theme.cardBorder}`,
                            }}
                        >
                            <div
                                className="flex items-center justify-between border-b px-6 py-4"
                                style={{ borderColor: theme.cardBorder }}
                            >
                                <p
                                    className="text-xs font-semibold uppercase tracking-[0.14em]"
                                    style={{ color: theme.textMuted }}
                                >
                                    Registration
                                </p>
                                {!isCancelled && !isPast && !isFull && (
                                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF5EE] px-2.5 py-1 text-[11px] font-semibold text-[#246344]">
                                        <span className="h-1.5 w-1.5 rounded-full bg-[#2F7D57]" />
                                        Free
                                    </span>
                                )}
                            </div>

                            <div className="p-6">
                                {isCancelled ? (
                                    <div className="py-5 text-center">
                                        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-red-50 text-red-600">
                                            <X className="h-5 w-5" />
                                        </div>
                                        <h4
                                            className="mt-3 text-lg font-semibold"
                                            style={{ color: theme.text }}
                                        >
                                            Event cancelled
                                        </h4>
                                        <p className="mt-1 text-sm" style={{ color: theme.textMuted }}>
                                            This event is no longer taking registrations. Contact the host
                                            for more information.
                                        </p>
                                    </div>
                                ) : registered ? (
                                    <div className="space-y-4 py-2 text-center">
                                        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#EAF5EE] text-[#2F7D57]">
                                            <CheckCircle2 className="h-6 w-6" />
                                        </div>
                                        <div>
                                            <h4
                                                className="text-lg font-bold"
                                                style={{ color: theme.text }}
                                            >
                                                You&apos;re registered
                                            </h4>
                                            <p
                                                className="mt-1 text-sm"
                                                style={{ color: theme.textMuted }}
                                            >
                                                {registeredEmail
                                                    ? `Confirmed for ${registeredEmail}.`
                                                    : "Your spot is saved. Open your QR pass below."}
                                            </p>
                                        </div>
                                        <div className="flex flex-col gap-2.5 pt-1">
                                            {ticketHref && (
                                                <Link
                                                    href={ticketHref}
                                                    className="inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:opacity-90"
                                                    style={{ backgroundColor: theme.primary }}
                                                >
                                                    <Ticket className="h-4 w-4" />
                                                    View My Ticket
                                                </Link>
                                            )}
                                            <a
                                                href={googleCalendarUrl(event)}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition"
                                                style={{
                                                    backgroundColor: theme.isDark
                                                        ? "rgba(255,255,255,0.08)"
                                                        : "#F3F0E8",
                                                    color: theme.text,
                                                }}
                                            >
                                                <Calendar className="h-3.5 w-3.5" />
                                                Add to Calendar
                                            </a>
                                            <button
                                                type="button"
                                                onClick={() => setShowModal(true)}
                                                className="pt-1 text-xs font-medium underline-offset-4 hover:underline"
                                                style={{ color: theme.textMuted }}
                                            >
                                                Register another person
                                            </button>
                                        </div>
                                    </div>
                                ) : isPast ? (
                                    <div className="flex items-center gap-3.5 py-2">
                                        <div
                                            className="flex h-11 w-11 items-center justify-center rounded-2xl"
                                            style={{
                                                backgroundColor: theme.isDark
                                                    ? "rgba(255,255,255,0.08)"
                                                    : "#F3F0E8",
                                            }}
                                        >
                                            <Calendar className="h-5 w-5" style={{ color: theme.textMuted }} />
                                        </div>
                                        <div>
                                            <p className="font-semibold" style={{ color: theme.text }}>
                                                Past Event
                                            </p>
                                            <p className="text-sm" style={{ color: theme.textMuted }}>
                                                Registration closed when this event concluded.
                                            </p>
                                        </div>
                                    </div>
                                ) : isFull ? (
                                    <div className="flex items-center gap-3.5 py-2">
                                        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FBF4E6] text-[#C58225]">
                                            <Users className="h-5 w-5" />
                                        </div>
                                        <div>
                                            <p className="font-semibold" style={{ color: theme.text }}>
                                                Sold Out
                                            </p>
                                            <p className="text-sm" style={{ color: theme.textMuted }}>
                                                This event has reached full capacity.
                                            </p>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        <div className="flex items-center justify-between text-sm">
                                            <span
                                                className="font-semibold tabular-nums"
                                                style={{ color: theme.text }}
                                            >
                                                {attendeeCount} going
                                            </span>
                                            {spotsLeft !== null && (
                                                <span
                                                    className={cn(
                                                        "rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums",
                                                        spotsLeft <= 10
                                                            ? "bg-[#FDF0EB] text-[#B84423]"
                                                            : "bg-[#F3F0E8] text-[#524E47]"
                                                    )}
                                                >
                                                    {spotsLeft} {spotsLeft === 1 ? "spot" : "spots"} left
                                                </span>
                                            )}
                                        </div>

                                        <p className="text-sm leading-relaxed" style={{ color: theme.textMuted }}>
                                            Welcome — reserve your spot below to receive your digital QR pass.
                                        </p>

                                        <button
                                            type="button"
                                            onClick={() => setShowModal(true)}
                                            className="w-full rounded-full py-3.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-90 active:scale-[0.99]"
                                            style={{ backgroundColor: theme.primary }}
                                        >
                                            {event.require_approval ? "Request to Join" : "Register for Event"}
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* ─── About Event ─── */}
                        {event.description && (
                            <div className="space-y-2.5 pt-2">
                                <h2
                                    className="text-xs font-semibold uppercase tracking-[0.16em]"
                                    style={{ color: theme.textMuted }}
                                >
                                    About Event
                                </h2>
                                <p
                                    className="whitespace-pre-wrap text-[15px] leading-relaxed"
                                    style={{ color: theme.isDark ? theme.textMuted : "#3E3B35" }}
                                >
                                    {event.description}
                                </p>
                            </div>
                        )}

                        {/* ─── Calendar Export Row ─── */}
                        <div className="flex flex-wrap gap-2.5 pt-1">
                            <a
                                href={googleCalendarUrl(event)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition hover:opacity-80"
                                style={{
                                    backgroundColor: theme.cardBackground,
                                    border: `1px solid ${theme.cardBorder}`,
                                    color: theme.text,
                                }}
                            >
                                <ExternalLink className="h-3.5 w-3.5" />
                                Google Calendar
                            </a>
                            <button
                                type="button"
                                onClick={() => downloadIcal(event)}
                                className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition hover:opacity-80"
                                style={{
                                    backgroundColor: theme.cardBackground,
                                    border: `1px solid ${theme.cardBorder}`,
                                    color: theme.text,
                                }}
                            >
                                <Calendar className="h-3.5 w-3.5" />
                                Download .ics
                            </button>
                        </div>
                    </div>
                </div>
            </main>

            {/* ───── Footer ───── */}
            <footer
                className={cn(
                    "mt-8 border-t py-8",
                    showMobileRsvpBar && "pb-24 lg:pb-8"
                )}
                style={{
                    borderColor: theme.isDark
                        ? "rgba(255,255,255,0.08)"
                        : "rgba(20,19,17,0.07)",
                }}
            >
                <div className="mx-auto flex max-w-6xl items-center justify-center gap-3 px-5">
                    {organizerImage ? (
                        <Image
                            src={organizerImage}
                            alt={organizerName}
                            width={28}
                            height={28}
                            className="h-7 w-7 rounded-full object-cover"
                            unoptimized
                        />
                    ) : (
                        <div
                            className="flex h-7 w-7 items-center justify-center rounded-full text-[10px] font-bold text-white"
                            style={{ backgroundColor: theme.primary }}
                        >
                            {organizerInitials}
                        </div>
                    )}
                    <p className="text-sm" style={{ color: theme.textMuted }}>
                        Presented by{" "}
                        <span className="font-semibold" style={{ color: theme.text }}>
                            {organizerName}
                        </span>
                    </p>
                </div>
            </footer>

            {/* ───── Sticky Mobile RSVP Bar ───── */}
            {showMobileRsvpBar && (
                <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#141311]/10 bg-[#FAF9F5]/95 px-4 py-3 backdrop-blur-md lg:hidden">
                    <div className="mx-auto flex max-w-lg items-center justify-between gap-3">
                        <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-[#141311]">
                                {format(eventDate, "EEE, MMM d · h:mm a")}
                            </p>
                            <p className="text-[11px] font-medium text-[#524E47] tabular-nums">
                                {registered
                                    ? "You're registered"
                                    : spotsLeft !== null
                                        ? `Free · ${spotsLeft} spots left`
                                        : `Free · ${attendeeCount} going`}
                            </p>
                        </div>
                        {registered && ticketHref ? (
                            <Link
                                href={ticketHref}
                                className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-semibold text-white shadow-sm"
                                style={{ backgroundColor: theme.primary }}
                            >
                                <Ticket className="h-3.5 w-3.5" />
                                View Ticket
                            </Link>
                        ) : (
                            <button
                                type="button"
                                onClick={() => setShowModal(true)}
                                className="shrink-0 rounded-full px-5 py-2.5 text-xs font-semibold text-white shadow-sm"
                                style={{ backgroundColor: theme.primary }}
                            >
                                {event.require_approval ? "Request Spot" : "Register"}
                            </button>
                        )}
                    </div>
                </div>
            )}

            {/* ───── Registration Modal ───── */}
            {showModal && (
                <RegistrationModal
                    event={event}
                    invitationToken={invitationToken}
                    isAuthenticated={isAuthenticated}
                    onClose={() => setShowModal(false)}
                    onSuccess={(regId, regEmail) => {
                        setShowModal(false);
                        setRegistered(true);
                        if (regId) setRegistrationId(regId);
                        if (regEmail) setRegisteredEmail(regEmail);
                        if (!event.require_approval) setAttendeeCount((c) => c + 1);
                    }}
                />
            )}
        </div>
    );
}
