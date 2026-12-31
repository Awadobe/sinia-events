"use client";

import { useEffect, useState, useRef, useMemo } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
    ArrowLeft,
    Loader2,
    Upload,
    ImageIcon,
    X,
    MapPin,
    Clock,
    CalendarDays,
    Pencil,
    Globe,
    Check,
    Palette,
} from "lucide-react";

import { toast } from "sonner";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { RegistrationFieldBuilder } from "@/components/registration-field-builder";
import type { RegistrationField } from "@/lib/registration-fields";

/* ───── Event Categories with Default Covers ───── */
const EVENT_CATEGORIES = [
    { id: "Event", label: "General Event", cover: null },
    { id: "Bootcamp", label: "Bootcamp", cover: "/covers/bootcamp.png" },
    { id: "Workshop", label: "Workshop", cover: "/covers/workshop.png" },
    { id: "Hackathon", label: "Hackathon", cover: "/covers/hackathon.png" },
    { id: "Meetup", label: "Meetup", cover: "/covers/meetup.png" },
    { id: "Conference", label: "Conference", cover: "/covers/conference.png" },
    { id: "Webinar", label: "Webinar", cover: "/covers/webinar.png" },
];

/* ───── Theme Options ───── */
const THEME_STYLES = [
    { id: "minimal", label: "Minimal" },
    { id: "quantum", label: "Soft" },
    { id: "warp", label: "Deep" },
    { id: "confetti", label: "Festive" },
    { id: "pattern", label: "Editorial" },
    { id: "seasonal", label: "Warm" },
];

function buildThemeColor(id: string, hex: string) {
    return {
        id,
        hex,
        light: {
            bg: "#FAF9F5",
            accent: hex,
            text: "#141311",
            muted: "#524E47",
            card: "#FFFFFF",
            cardBorder: "rgba(20,19,17,0.12)",
            inputBg: "#FAF9F5",
        },
        dark: {
            bg: "#121110",
            accent: hex,
            text: "#FAF9F5",
            muted: "#A8A399",
            card: "#1C1B19",
            cardBorder: "rgba(250,249,245,0.12)",
            inputBg: "#24221F",
        },
    };
}

const THEME_COLORS = [
    {
        id: "zinc",
        hex: "#141311",
        light: {
            bg: "#FAF9F5",
            accent: "#141311",
            text: "#141311",
            muted: "#524E47",
            card: "#FFFFFF",
            cardBorder: "rgba(20,19,17,0.12)",
            inputBg: "#FAF9F5",
        },
        dark: {
            bg: "#121110",
            accent: "#FAF9F5",
            text: "#FAF9F5",
            muted: "#A8A399",
            card: "#1C1B19",
            cardBorder: "rgba(250,249,245,0.12)",
            inputBg: "#24221F",
        },
    },
    buildThemeColor("orange", "#D95D39"),
    buildThemeColor("emerald", "#2F7D57"),
    buildThemeColor("amber", "#B46D1B"),
    buildThemeColor("indigo", "#4353B7"),
    buildThemeColor("rose", "#BE3A52"),
    buildThemeColor("teal", "#1D6F63"),
    buildThemeColor("slate", "#334155"),
    buildThemeColor("navy", "#1E3A5F"),
    buildThemeColor("burgundy", "#7F1D3A"),
    buildThemeColor("brown", "#7C4A2D"),
    buildThemeColor("sky", "#1E6F9F"),
    buildThemeColor("violet", "#6247AA"),
];

const THEME_FONTS = [
    { id: "standard", label: "Inter", class: "font-sans" },
    { id: "classic", label: "Serif", class: "font-serif" },
];

const THEME_MODES = [
    { id: "light", label: "Light" },
    { id: "dark", label: "Dark" },
];

function useTheme(colorId: string, modeId: string, styleId: string, fontId: string) {
    return useMemo(() => {
        const colorDef = THEME_COLORS.find((c) => c.id === colorId) || THEME_COLORS[0];
        const isDark = modeId === "dark";
        const palette = isDark ? colorDef.dark : colorDef.light;
        const fontDef = THEME_FONTS.find((f) => f.id === fontId) || THEME_FONTS[0];

        return {
            isDark,
            palette,
            colorHex: colorDef.hex,
            fontClass: fontDef.class,
            pageBg: { backgroundColor: palette.bg },
            textPrimary: { color: palette.text },
            textMuted: { color: palette.muted },
            textAccent: { color: palette.accent },
            cardStyle: {
                backgroundColor: palette.card,
                borderColor: palette.cardBorder,
            },
            inputStyle: {
                backgroundColor: palette.inputBg,
                borderColor: palette.cardBorder,
                color: palette.text,
            },
            btnPrimary: {
                backgroundColor: palette.accent,
                color: isDark && colorDef.id === "zinc" ? "#141311" : "#FAF9F5",
            },
            btnSecondary: {
                backgroundColor: palette.inputBg,
                borderColor: palette.cardBorder,
                color: palette.text,
            },
            styleId,
        };
    }, [colorId, modeId, styleId, fontId]);
}

type EventFormData = {
    title: string;
    description: string;
    event_type: string;
    date: Date | undefined;
    end_date: Date | undefined;
    location: string;
    is_virtual: boolean;
    virtual_link: string;
    max_attendees: number | null;
    status: string;
    slug: string;
    require_approval: boolean;
    visibility: "public" | "unlisted" | "invite_only";
};

type HostOption = {
    id: string;
    type: "individual" | "organization";
    name: string;
    slug: string;
};

const initialFormData: EventFormData = {
    title: "",
    description: "",
    event_type: "Event",
    date: undefined,
    end_date: undefined,
    location: "",
    is_virtual: false,
    virtual_link: "",
    max_attendees: null,
    status: "draft",
    slug: "",
    require_approval: false,
    visibility: "public",
};

function generateSlug(title: string): string {
    return title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
}

function applyTime(date: Date, time: string): Date {
    const next = new Date(date);
    const [hours, minutes] = time.split(":").map(Number);
    next.setHours(hours, minutes, 0, 0);
    return next;
}

export default function CreateEventPage() {
    const router = useRouter();
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [formData, setFormData] = useState<EventFormData>(initialFormData);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitSuccess, setSubmitSuccess] = useState(false);

    const [coverImage, setCoverImage] = useState<string | null>(null);
    const [coverFile, setCoverFile] = useState<File | null>(null);
    const [coverSource, setCoverSource] = useState<"category" | "upload" | null>(null);
    const [editingCapacity, setEditingCapacity] = useState(false);

    const [themeStyle, setThemeStyle] = useState("minimal");
    const [themeColor, setThemeColor] = useState("zinc");
    const [themeFont, setThemeFont] = useState("standard");
    const [themeMode, setThemeMode] = useState("light");
    const [showTheme, setShowTheme] = useState(false);
    const [hosts, setHosts] = useState<HostOption[]>([]);
    const [selectedHostId, setSelectedHostId] = useState("");
    const [startTime, setStartTime] = useState("16:00");
    const [endTime, setEndTime] = useState("17:00");
    const [registrationFields, setRegistrationFields] = useState<RegistrationField[]>([]);

    useEffect(() => {
        fetch("/api/hosts")
            .then((response) => (response.ok ? response.json() : Promise.reject()))
            .then((result) => {
                const availableHosts = (result.hosts || []) as HostOption[];
                setHosts(availableHosts);
                const personal = availableHosts.find((host) => host.type === "individual");
                setSelectedHostId(personal?.id || availableHosts[0]?.id || "");
            })
            .catch(() => toast.error("Could not load your organizer profiles."));
    }, []);

    const theme = useTheme(themeColor, themeMode, themeStyle, themeFont);

    const updateField = <K extends keyof EventFormData>(
        field: K,
        value: EventFormData[K]
    ) => {
        setFormData((prev) => {
            const updated = { ...prev, [field]: value };
            if (field === "title" && typeof value === "string")
                updated.slug = generateSlug(value);
            return updated;
        });
    };

    const handleCategorySelect = (category: (typeof EVENT_CATEGORIES)[number]) => {
        updateField("event_type", category.id);
        if (coverSource !== "upload" && category.cover) {
            setCoverImage(category.cover);
            setCoverSource("category");
        }
    };

    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setCoverFile(file);
            setCoverImage(URL.createObjectURL(file));
            setCoverSource("upload");
        }
    };

    const removeCover = () => {
        setCoverImage(null);
        setCoverFile(null);
        setCoverSource(null);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.date) {
            toast.error("Please pick a date for your event.");
            return;
        }
        const submitter = (e.nativeEvent as SubmitEvent)
            .submitter as HTMLButtonElement | null;
        const requestedStatus =
            submitter?.value === "published" ? "published" : "draft";
        setIsSubmitting(true);
        const payload = {
            title: formData.title,
            description: formData.description || null,
            event_type: formData.event_type.trim() || "Event",
            date: applyTime(formData.date, startTime).toISOString(),
            end_date: formData.end_date
                ? applyTime(formData.end_date, endTime).toISOString()
                : null,
            location: formData.location || null,
            is_virtual: formData.is_virtual,
            virtual_link: formData.virtual_link || null,
            image_url: coverSource === "category" ? coverImage : null,
            max_attendees: formData.max_attendees
                ? parseInt(formData.max_attendees.toString())
                : null,
            status: requestedStatus,
            slug: formData.slug,
            theme_style: themeStyle,
            theme_color: themeColor,
            theme_font: themeFont,
            theme_mode: themeMode,
            require_approval: formData.require_approval,
            visibility: formData.visibility,
            registration_fields: registrationFields,
            host_id: selectedHostId,
        };
        const submitData = new FormData();
        submitData.append("payload", JSON.stringify(payload));
        if (coverSource === "upload" && coverFile)
            submitData.append("coverFile", coverFile);

        const res = await fetch("/api/events/create", {
            method: "POST",
            body: submitData,
        });
        const result = await res.json();
        setIsSubmitting(false);
        if (!res.ok) {
            if (result.code === "23505")
                toast.error("An event with this slug already exists.");
            else toast.error(`Failed to create event: ${result.error}`);
            return;
        }
        toast.success(
            requestedStatus === "published"
                ? "Event published successfully!"
                : "Draft saved successfully!"
        );
        setSubmitSuccess(true);
        setTimeout(() => {
            setSubmitSuccess(false);
            setFormData(initialFormData);
            setCoverImage(null);
            setCoverFile(null);
            setCoverSource(null);
            setRegistrationFields([]);
            const selectedHost = hosts.find((host) => host.id === selectedHostId);
            router.push(
                selectedHost
                    ? `/hosts/${selectedHost.slug}/events/${result.event.public_slug}`
                    : `/events/${result.event.slug}`
            );
        }, 1200);
    };

    const isFormValid = formData.title.trim() !== "";
    const activeCategory =
        EVENT_CATEGORIES.find((c) => c.id === formData.event_type) ||
        EVENT_CATEGORIES[0];
    const selectedHost = hosts.find((host) => host.id === selectedHostId);
    const eventUrlPreview =
        selectedHost && formData.slug
            ? `/hosts/${selectedHost.slug}/events/${formData.slug}`
            : "";

    return (
        <div
            className={cn(
                "min-h-screen transition-colors duration-300",
                theme.fontClass
            )}
            style={theme.pageBg}
        >
            {/* Top Bar */}
            <header
                className="sticky top-0 z-40 border-b backdrop-blur-md"
                style={{
                    borderColor: theme.palette.cardBorder,
                    backgroundColor: theme.isDark
                        ? "rgba(18,17,16,0.9)"
                        : "rgba(250,249,245,0.9)",
                }}
            >
                <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5 sm:px-6">
                    <button
                        type="button"
                        onClick={() => router.back()}
                        className="inline-flex items-center gap-1.5 text-sm font-semibold transition-opacity hover:opacity-75"
                        style={theme.textMuted}
                    >
                        <ArrowLeft className="h-4 w-4" /> Back
                    </button>
                    <Link
                        href="/"
                        className="inline-flex items-baseline gap-0.5 text-[18px] font-bold tracking-[-0.03em]"
                        style={theme.textPrimary}
                    >
                        <span>Radius</span>
                        <span className="text-[#D95D39]" aria-hidden="true">°</span>
                    </Link>
                    <Link
                        href="/organizer"
                        className="text-xs font-semibold transition-opacity hover:opacity-75"
                        style={theme.textMuted}
                    >
                        My Events
                    </Link>
                </div>
            </header>

            <div className="mx-auto max-w-5xl px-4 py-8 pb-28 sm:px-6 sm:py-10">
                <form onSubmit={handleSubmit}>
                    <div className="grid gap-10 lg:grid-cols-[340px_1fr]">
                        {/* LEFT COLUMN */}
                        <div className="space-y-5">
                            <div
                                className="relative overflow-hidden rounded-[1.75rem] shadow-[0_6px_22px_rgba(20,19,17,0.05)] transition-all"
                                style={{
                                    ...theme.cardStyle,
                                    borderWidth: "1px",
                                    borderStyle: "solid",
                                }}
                            >
                                {coverImage ? (
                                    <div className="group relative aspect-[4/5]">
                                        <Image
                                            src={coverImage}
                                            alt="Event cover"
                                            fill
                                            className="object-cover"
                                            unoptimized={coverSource === "upload"}
                                        />
                                        <div className="absolute inset-0 flex items-end bg-black/35 opacity-0 transition-opacity group-hover:opacity-100">
                                            <div className="flex w-full gap-2 p-4">
                                                <button
                                                    type="button"
                                                    onClick={() => fileInputRef.current?.click()}
                                                    className="flex flex-1 items-center justify-center gap-2 rounded-full bg-white px-4 py-2.5 text-xs font-semibold text-[#141311] transition hover:bg-[#FAF9F5]"
                                                >
                                                    <Upload className="h-3.5 w-3.5" /> Change
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={removeCover}
                                                    className="rounded-full bg-white px-3 py-2.5 text-[#141311] transition hover:bg-[#FDF0EB] hover:text-[#B84423]"
                                                >
                                                    <X className="h-3.5 w-3.5" />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={() => fileInputRef.current?.click()}
                                        className="flex aspect-[4/5] w-full flex-col items-center justify-center gap-3 p-6 transition-opacity hover:opacity-75"
                                        style={theme.textMuted}
                                    >
                                        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-dashed border-current">
                                            <ImageIcon className="h-6 w-6" />
                                        </div>
                                        <div className="text-center">
                                            <p
                                                className="text-sm font-semibold"
                                                style={theme.textPrimary}
                                            >
                                                Upload Cover Image
                                            </p>
                                            <p className="mt-1 text-xs">
                                                Or pick a category below (optional)
                                            </p>
                                        </div>
                                    </button>
                                )}
                            </div>
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                className="hidden"
                                onChange={handleFileUpload}
                            />

                            {/* Theme Picker */}
                            <div
                                className="overflow-hidden rounded-[1.5rem] shadow-[0_2px_10px_rgba(20,19,17,0.03)]"
                                style={{
                                    ...theme.cardStyle,
                                    borderWidth: "1px",
                                    borderStyle: "solid",
                                }}
                            >
                                <button
                                    type="button"
                                    onClick={() => setShowTheme(!showTheme)}
                                    className="flex w-full items-center justify-between px-4 py-3.5 text-sm font-semibold"
                                    style={theme.textPrimary}
                                >
                                    <div className="flex items-center gap-2.5">
                                        <Palette className="h-4 w-4" style={theme.textMuted} />
                                        <span>Event Theme</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span className="text-xs capitalize" style={theme.textMuted}>
                                            {themeColor}
                                        </span>
                                        <div
                                            className="h-4 w-4 rounded-full border"
                                            style={{
                                                backgroundColor:
                                                    THEME_COLORS.find((c) => c.id === themeColor)
                                                        ?.hex || "#141311",
                                                borderColor: theme.palette.cardBorder,
                                            }}
                                        />
                                    </div>
                                </button>
                                {showTheme && (
                                    <div
                                        className="space-y-4 p-4"
                                        style={{
                                            borderTop: `1px solid ${theme.palette.cardBorder}`,
                                        }}
                                    >
                                        <div className="space-y-2">
                                            <p
                                                className="text-[10px] font-bold uppercase tracking-[0.16em]"
                                                style={theme.textMuted}
                                            >
                                                Accent Color
                                            </p>
                                            <div className="flex flex-wrap gap-2">
                                                {THEME_COLORS.map((c) => (
                                                    <button
                                                        key={c.id}
                                                        type="button"
                                                        onClick={() => setThemeColor(c.id)}
                                                        className={cn(
                                                            "flex h-7 w-7 items-center justify-center rounded-full border-2 transition-transform",
                                                            themeColor === c.id
                                                                ? "scale-110"
                                                                : "hover:scale-105"
                                                        )}
                                                        style={{
                                                            backgroundColor: c.hex,
                                                            borderColor:
                                                                themeColor === c.id
                                                                    ? theme.palette.text
                                                                    : "transparent",
                                                        }}
                                                        title={c.id}
                                                    >
                                                        {themeColor === c.id && (
                                                            <Check className="h-3 w-3 text-white" />
                                                        )}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>

                                        <div className="flex gap-3">
                                            <div className="flex-1 space-y-2">
                                                <p
                                                    className="text-[10px] font-bold uppercase tracking-[0.16em]"
                                                    style={theme.textMuted}
                                                >
                                                    Style
                                                </p>
                                                <div className="flex flex-wrap gap-1.5">
                                                    {THEME_STYLES.slice(0, 3).map((s) => (
                                                        <button
                                                            key={s.id}
                                                            type="button"
                                                            onClick={() => setThemeStyle(s.id)}
                                                            className="rounded-full border px-3 py-1 text-[11px] font-semibold transition"
                                                            style={
                                                                themeStyle === s.id
                                                                    ? theme.btnPrimary
                                                                    : theme.btnSecondary
                                                            }
                                                        >
                                                            {s.label}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                            <div className="space-y-2">
                                                <p
                                                    className="text-[10px] font-bold uppercase tracking-[0.16em]"
                                                    style={theme.textMuted}
                                                >
                                                    Mode
                                                </p>
                                                <div className="flex gap-1.5">
                                                    {THEME_MODES.map((m) => (
                                                        <button
                                                            key={m.id}
                                                            type="button"
                                                            onClick={() => setThemeMode(m.id)}
                                                            className="rounded-full border px-3 py-1 text-[11px] font-semibold transition"
                                                            style={
                                                                themeMode === m.id
                                                                    ? theme.btnPrimary
                                                                    : theme.btnSecondary
                                                            }
                                                        >
                                                            {m.label}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="space-y-2">
                                            <p
                                                className="text-[10px] font-bold uppercase tracking-[0.16em]"
                                                style={theme.textMuted}
                                            >
                                                Font
                                            </p>
                                            <div className="flex gap-1.5">
                                                {THEME_FONTS.map((f) => (
                                                    <button
                                                        key={f.id}
                                                        type="button"
                                                        onClick={() => setThemeFont(f.id)}
                                                        className="rounded-full border px-3 py-1 text-[11px] font-semibold transition"
                                                        style={
                                                            themeFont === f.id
                                                                ? theme.btnPrimary
                                                                : theme.btnSecondary
                                                        }
                                                    >
                                                        {f.label}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Categories */}
                            <div className="space-y-2.5">
                                <p
                                    className="px-1 text-[11px] font-semibold uppercase tracking-[0.16em]"
                                    style={theme.textMuted}
                                >
                                    Category
                                </p>
                                <div className="flex flex-wrap gap-2">
                                    {EVENT_CATEGORIES.map((cat) => {
                                        const isSelected = activeCategory.id === cat.id;
                                        return (
                                            <button
                                                key={cat.id}
                                                type="button"
                                                onClick={() => handleCategorySelect(cat)}
                                                className="rounded-full border px-3.5 py-2 text-xs font-semibold transition"
                                                style={
                                                    isSelected
                                                        ? {
                                                              ...theme.btnPrimary,
                                                              borderColor: theme.palette.accent,
                                                          }
                                                        : {
                                                              ...theme.cardStyle,
                                                              color: theme.palette.text,
                                                          }
                                                }
                                            >
                                                {cat.label}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>

                        {/* RIGHT COLUMN */}
                        <div className="space-y-6">
                            {hosts.length > 1 && (
                                <div>
                                    <label
                                        htmlFor="host"
                                        className="text-[11px] font-semibold uppercase tracking-[0.16em]"
                                        style={theme.textMuted}
                                    >
                                        Hosted by
                                    </label>
                                    <select
                                        id="host"
                                        value={selectedHostId}
                                        onChange={(event) =>
                                            setSelectedHostId(event.target.value)
                                        }
                                        required
                                        className="mt-2 w-full rounded-xl border px-4 py-3 text-sm font-medium outline-none"
                                        style={theme.inputStyle}
                                    >
                                        {hosts.map((host) => (
                                            <option key={host.id} value={host.id}>
                                                {host.name} ·{" "}
                                                {host.type === "organization"
                                                    ? "Organization"
                                                    : "Personal account"}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            )}

                            <div>
                                <input
                                    id="title"
                                    type="text"
                                    placeholder="Event Name"
                                    value={formData.title}
                                    onChange={(e) => updateField("title", e.target.value)}
                                    className="w-full border-none bg-transparent text-3xl font-bold tracking-tight outline-none sm:text-4xl"
                                    style={{
                                        color: theme.palette.text,
                                        lineHeight: 1.18,
                                        caretColor: theme.palette.accent,
                                    }}
                                />
                                {eventUrlPreview && (
                                    <div className="mt-2 text-xs" style={theme.textMuted}>
                                        <span>Event link: </span>
                                        <span
                                            className="break-all font-semibold"
                                            style={theme.textPrimary}
                                        >
                                            {eventUrlPreview}
                                        </span>
                                    </div>
                                )}
                            </div>

                            {/* Date & Time Card */}
                            <div
                                className="overflow-hidden rounded-[1.5rem] shadow-[0_2px_10px_rgba(20,19,17,0.03)]"
                                style={{
                                    ...theme.cardStyle,
                                    borderWidth: "1px",
                                    borderStyle: "solid",
                                }}
                            >
                                <div
                                    className="flex items-center gap-4 px-5 py-4"
                                    style={{
                                        borderBottom: `1px solid ${theme.palette.cardBorder}`,
                                    }}
                                >
                                    <div className="flex w-20 items-center gap-2">
                                        <CalendarDays
                                            className="h-4 w-4"
                                            style={theme.textMuted}
                                        />
                                        <span className="text-sm font-medium" style={theme.textMuted}>
                                            Start
                                        </span>
                                    </div>
                                    <Popover>
                                        <PopoverTrigger asChild>
                                            <button
                                                type="button"
                                                className="text-sm font-semibold"
                                                style={theme.textPrimary}
                                            >
                                                {formData.date
                                                    ? format(formData.date, "EEE, MMM d, yyyy")
                                                    : "Pick a date"}
                                            </button>
                                        </PopoverTrigger>
                                        <PopoverContent
                                            className="w-auto rounded-2xl border border-[#141311]/10 p-0 shadow-xl"
                                            align="start"
                                        >
                                            <Calendar
                                                mode="single"
                                                selected={formData.date}
                                                onSelect={(d) => updateField("date", d)}
                                                initialFocus
                                            />
                                        </PopoverContent>
                                    </Popover>
                                    <div className="ml-auto flex items-center gap-1.5">
                                        <Clock className="h-3.5 w-3.5" style={theme.textMuted} />
                                        <input
                                            type="time"
                                            className="h-auto w-20 border-none bg-transparent px-0 text-right text-sm font-semibold tabular-nums focus:outline-none"
                                            style={{ color: theme.palette.text }}
                                            value={startTime}
                                            onChange={(event) => setStartTime(event.target.value)}
                                        />
                                    </div>
                                </div>
                                <div className="flex items-center gap-4 px-5 py-4">
                                    <div className="flex w-20 items-center gap-2">
                                        <div className="flex h-4 w-4 items-center justify-center">
                                            <div
                                                className="h-2 w-2 rounded-full border border-dashed"
                                                style={{
                                                    borderColor: theme.palette.muted,
                                                }}
                                            />
                                        </div>
                                        <span className="text-sm font-medium" style={theme.textMuted}>
                                            End
                                        </span>
                                    </div>
                                    <Popover>
                                        <PopoverTrigger asChild>
                                            <button
                                                type="button"
                                                className="text-sm font-medium"
                                                style={theme.textMuted}
                                            >
                                                {formData.end_date
                                                    ? format(formData.end_date, "EEE, MMM d, yyyy")
                                                    : "Optional end date"}
                                            </button>
                                        </PopoverTrigger>
                                        <PopoverContent
                                            className="w-auto rounded-2xl border border-[#141311]/10 p-0 shadow-xl"
                                            align="start"
                                        >
                                            <Calendar
                                                mode="single"
                                                selected={formData.end_date}
                                                onSelect={(d) => updateField("end_date", d)}
                                                initialFocus
                                            />
                                        </PopoverContent>
                                    </Popover>
                                    <div className="ml-auto flex items-center gap-1.5">
                                        <Clock className="h-3.5 w-3.5" style={theme.textMuted} />
                                        <input
                                            type="time"
                                            className="h-auto w-20 border-none bg-transparent px-0 text-right text-sm font-medium tabular-nums focus:outline-none"
                                            style={{ color: theme.palette.muted }}
                                            value={endTime}
                                            onChange={(event) => setEndTime(event.target.value)}
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Location Card */}
                            <div
                                className="overflow-hidden rounded-[1.5rem] shadow-[0_2px_10px_rgba(20,19,17,0.03)]"
                                style={{
                                    ...theme.cardStyle,
                                    borderWidth: "1px",
                                    borderStyle: "solid",
                                }}
                            >
                                <div className="flex items-center gap-3.5 px-5 py-4">
                                    <MapPin
                                        className="h-4 w-4 flex-shrink-0"
                                        style={theme.textMuted}
                                    />
                                    <input
                                        id="location"
                                        placeholder="Add venue or city (e.g. Freetown, Sierra Leone)"
                                        value={formData.location}
                                        onChange={(e) =>
                                            updateField("location", e.target.value)
                                        }
                                        className="flex-1 border-none bg-transparent text-sm font-medium outline-none"
                                        style={{
                                            color: theme.palette.text,
                                            caretColor: theme.palette.accent,
                                        }}
                                    />
                                </div>
                                <div
                                    className="flex items-center gap-3.5 px-5 py-3.5"
                                    style={{
                                        borderTop: `1px solid ${theme.palette.cardBorder}`,
                                    }}
                                >
                                    <Globe
                                        className="h-4 w-4 flex-shrink-0"
                                        style={theme.textMuted}
                                    />
                                    <button
                                        type="button"
                                        onClick={() =>
                                            updateField("is_virtual", !formData.is_virtual)
                                        }
                                        className="flex items-center gap-2 text-sm font-medium"
                                    >
                                        <div
                                            className="flex h-4 w-4 items-center justify-center rounded border transition-colors"
                                            style={
                                                formData.is_virtual
                                                    ? {
                                                          backgroundColor:
                                                              theme.palette.accent,
                                                          borderColor: theme.palette.accent,
                                                      }
                                                    : {
                                                          borderColor:
                                                              theme.palette.cardBorder,
                                                      }
                                            }
                                        >
                                            {formData.is_virtual && (
                                                <Check className="h-3 w-3 text-white" />
                                            )}
                                        </div>
                                        <span style={theme.textMuted}>
                                            This is an online / virtual event
                                        </span>
                                    </button>
                                </div>
                                {formData.is_virtual && (
                                    <div
                                        className="flex items-center gap-3.5 px-5 py-3.5"
                                        style={{
                                            borderTop: `1px solid ${theme.palette.cardBorder}`,
                                        }}
                                    >
                                        <div className="w-4" />
                                        <input
                                            placeholder="Add meeting link (Zoom, Google Meet, etc.)"
                                            value={formData.virtual_link}
                                            onChange={(e) =>
                                                updateField("virtual_link", e.target.value)
                                            }
                                            className="flex-1 border-none bg-transparent text-sm font-medium outline-none"
                                            style={{
                                                color: theme.palette.text,
                                                caretColor: theme.palette.accent,
                                            }}
                                        />
                                    </div>
                                )}
                            </div>

                            {/* Description */}
                            <div
                                className="rounded-[1.5rem] px-5 py-4 shadow-[0_2px_10px_rgba(20,19,17,0.03)]"
                                style={{
                                    ...theme.cardStyle,
                                    borderWidth: "1px",
                                    borderStyle: "solid",
                                }}
                            >
                                <textarea
                                    id="description"
                                    placeholder="Describe your event — agenda, speakers, or what guests should expect..."
                                    rows={4}
                                    value={formData.description}
                                    onChange={(e) =>
                                        updateField("description", e.target.value)
                                    }
                                    className="w-full resize-none border-none bg-transparent text-sm leading-relaxed outline-none"
                                    style={{
                                        color: theme.palette.text,
                                        caretColor: theme.palette.accent,
                                    }}
                                />
                            </div>

                            <RegistrationFieldBuilder
                                fields={registrationFields}
                                onChange={setRegistrationFields}
                            />

                            {/* Event Options */}
                            <div className="space-y-2.5">
                                <p
                                    className="px-1 text-[11px] font-semibold uppercase tracking-[0.16em]"
                                    style={theme.textMuted}
                                >
                                    Event Options
                                </p>
                                <div
                                    className="overflow-hidden rounded-[1.5rem] shadow-[0_2px_10px_rgba(20,19,17,0.03)]"
                                    style={{
                                        ...theme.cardStyle,
                                        borderWidth: "1px",
                                        borderStyle: "solid",
                                    }}
                                >
                                    <div
                                        className="flex items-center justify-between px-5 py-4"
                                        style={{
                                            borderBottom: `1px solid ${theme.palette.cardBorder}`,
                                        }}
                                    >
                                        <span className="text-sm font-medium" style={theme.textMuted}>
                                            Ticket Price
                                        </span>
                                        <span className="rounded-full bg-[#EAF5EE] px-2.5 py-0.5 text-xs font-semibold text-[#246344]">
                                            Free
                                        </span>
                                    </div>
                                    <div
                                        className="px-5 py-4"
                                        style={{
                                            borderBottom: `1px solid ${theme.palette.cardBorder}`,
                                        }}
                                    >
                                        <label
                                            className="text-sm font-medium"
                                            style={theme.textMuted}
                                        >
                                            Who can find this event?
                                        </label>
                                        <select
                                            value={formData.visibility}
                                            onChange={(event) =>
                                                updateField(
                                                    "visibility",
                                                    event.target
                                                        .value as EventFormData["visibility"]
                                                )
                                            }
                                            className="mt-2 w-full rounded-xl border bg-transparent px-3 py-2.5 text-sm font-semibold outline-none"
                                            style={{
                                                color: theme.palette.text,
                                                borderColor: theme.palette.cardBorder,
                                            }}
                                        >
                                            <option value="public">
                                                Public — listed on Radius
                                            </option>
                                            <option value="unlisted">
                                                Unlisted — anyone with the link
                                            </option>
                                            <option value="invite_only">
                                                Invite only — approved guest list
                                            </option>
                                        </select>
                                    </div>
                                    <div
                                        className="flex items-center justify-between px-5 py-4"
                                        style={{
                                            borderBottom: `1px solid ${theme.palette.cardBorder}`,
                                        }}
                                    >
                                        <span className="text-sm font-medium" style={theme.textMuted}>
                                            Require Approval
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                updateField(
                                                    "require_approval",
                                                    !formData.require_approval
                                                )
                                            }
                                            className="relative inline-flex h-6 w-10 shrink-0 cursor-pointer items-center rounded-full transition-colors"
                                            style={{
                                                backgroundColor: formData.require_approval
                                                    ? theme.palette.accent
                                                    : theme.palette.cardBorder,
                                            }}
                                        >
                                            <span
                                                className={cn(
                                                    "pointer-events-none block h-4 w-4 rounded-full bg-white shadow-sm transition-transform",
                                                    formData.require_approval
                                                        ? "translate-x-[20px]"
                                                        : "translate-x-[4px]"
                                                )}
                                            />
                                        </button>
                                    </div>
                                    <div className="flex items-center justify-between px-5 py-4">
                                        <span className="text-sm font-medium" style={theme.textMuted}>
                                            Capacity
                                        </span>
                                        <div className="flex items-center gap-1.5">
                                            {editingCapacity ? (
                                                <input
                                                    type="number"
                                                    autoFocus
                                                    placeholder="e.g. 100"
                                                    value={formData.max_attendees ?? ""}
                                                    onChange={(e) =>
                                                        updateField(
                                                            "max_attendees",
                                                            e.target.value === ""
                                                                ? null
                                                                : parseInt(e.target.value)
                                                        )
                                                    }
                                                    onBlur={() => setEditingCapacity(false)}
                                                    onKeyDown={(e) =>
                                                        e.key === "Enter" &&
                                                        setEditingCapacity(false)
                                                    }
                                                    className="w-20 border-none bg-transparent p-0 text-right text-sm font-semibold tabular-nums focus:outline-none"
                                                    style={{ color: theme.palette.text }}
                                                />
                                            ) : (
                                                <button
                                                    type="button"
                                                    onClick={() => setEditingCapacity(true)}
                                                    className="flex items-center gap-1.5 text-sm font-semibold transition-opacity hover:opacity-75"
                                                    style={theme.textPrimary}
                                                >
                                                    <span className="tabular-nums">
                                                        {formData.max_attendees
                                                            ? formData.max_attendees.toLocaleString()
                                                            : "Unlimited"}
                                                    </span>
                                                    <Pencil
                                                        className="h-3 w-3"
                                                        style={theme.textMuted}
                                                    />
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Submit Buttons */}
                            <div className="grid gap-3 pt-2 sm:grid-cols-[1fr_1.4fr]">
                                <button
                                    type="submit"
                                    name="status"
                                    value="draft"
                                    disabled={!isFormValid || isSubmitting}
                                    className={cn(
                                        "rounded-full border py-3.5 text-sm font-semibold transition hover:opacity-80",
                                        (!isFormValid || isSubmitting) &&
                                            "cursor-not-allowed opacity-45"
                                    )}
                                    style={{
                                        color: theme.palette.text,
                                        borderColor: theme.palette.cardBorder,
                                        backgroundColor: theme.palette.card,
                                    }}
                                >
                                    Save as draft
                                </button>
                                <button
                                    type="submit"
                                    name="status"
                                    value="published"
                                    disabled={!isFormValid || isSubmitting}
                                    className={cn(
                                        "rounded-full py-3.5 text-sm font-semibold shadow-sm transition hover:opacity-90 active:scale-[0.99]",
                                        (!isFormValid || isSubmitting) &&
                                            "cursor-not-allowed opacity-45"
                                    )}
                                    style={theme.btnPrimary}
                                >
                                    {isSubmitting ? (
                                        <Loader2 className="mr-2 inline h-4 w-4 animate-spin" />
                                    ) : submitSuccess ? (
                                        <span className="flex items-center justify-center gap-2">
                                            <Check className="h-4 w-4" /> Event Created!
                                        </span>
                                    ) : (
                                        "Publish event"
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </form>
            </div>
        </div>
    );
}
