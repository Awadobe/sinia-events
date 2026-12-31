"use client";

import React from "react";

const FALLBACK_SCHEMES = [
    { bg: "#1C1B19", ring: "rgba(250,249,245,0.16)", accent: "#D95D39", ink: "#FAF9F5", sub: "#C6BFB2" },
    { bg: "#E9E1D2", ring: "rgba(20,19,17,0.14)", accent: "#D95D39", ink: "#141311", sub: "#524E47" },
    { bg: "#1E2A24", ring: "rgba(235,244,238,0.16)", accent: "#C58225", ink: "#F7F5EF", sub: "#B8C7BE" },
    { bg: "#2C231F", ring: "rgba(250,244,238,0.16)", accent: "#D95D39", ink: "#FAF7F2", sub: "#CDBFB4" },
];

function hashString(input: string): number {
    let hash = 0;
    for (let i = 0; i < input.length; i++) {
        hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
    }
    return hash;
}

export function EventCoverFallback({
    title,
    category,
    className = "",
}: {
    title: string;
    category?: string | null;
    className?: string;
}) {
    const scheme = FALLBACK_SCHEMES[hashString(title || "radius") % FALLBACK_SCHEMES.length];

    return (
        <div
            className={`relative flex h-full w-full flex-col justify-between overflow-hidden p-5 ${className}`}
            style={{ backgroundColor: scheme.bg, color: scheme.ink }}
        >
            {/* Architectural concentric Radius rings — flat, zero gradients */}
            <svg
                aria-hidden="true"
                viewBox="0 0 320 220"
                className="pointer-events-none absolute -right-10 -top-10 h-56 w-56"
                fill="none"
            >
                <circle cx="170" cy="100" r="110" stroke={scheme.ring} strokeWidth="1.2" />
                <circle cx="170" cy="100" r="76" stroke={scheme.ring} strokeWidth="1.2" />
                <circle cx="170" cy="100" r="42" stroke={scheme.ring} strokeWidth="1.2" />
                <circle cx="170" cy="100" r="14" fill={scheme.accent} />
            </svg>

            <div className="relative z-10">
                <span
                    className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.2em]"
                    style={{ color: scheme.sub }}
                >
                    <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: scheme.accent }} />
                    {category || "Radius Event"}
                </span>
            </div>

            <div className="relative z-10 max-w-[85%]">
                <p className="font-serif-editorial line-clamp-2 text-2xl leading-tight sm:text-3xl">
                    {title}
                </p>
            </div>
        </div>
    );
}
