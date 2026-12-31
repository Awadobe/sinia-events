"use client";

import { useState } from "react";
import { Bell, Check, Loader2 } from "lucide-react";

export function SubscribeForm({
    hostId,
    hostName,
    enabled,
}: {
    hostId: string;
    hostName: string;
    enabled: boolean;
}) {
    const [email, setEmail] = useState("");
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState("");

    async function subscribe(event: React.FormEvent) {
        event.preventDefault();
        setLoading(true);
        setMessage("");
        const response = await fetch(`/api/hosts/${hostId}/subscribe`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ email }),
        });
        const result = await response.json();
        setLoading(false);
        setMessage(result.message || result.error || "Something went wrong.");
        if (response.ok) setEmail("");
    }

    return (
        <div className="radius-inset rounded-2xl p-5 sm:min-w-[320px]">
            <div className="flex items-center gap-2 text-[#141311]">
                <Bell className="h-4 w-4 text-[#D95D39]" />
                <p className="text-sm font-semibold">
                    {enabled ? `Follow ${hostName}` : "Email updates coming soon"}
                </p>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#524E47]">
                {enabled
                    ? "Get an email when a new event is published. No account required."
                    : `Soon you will be able to follow ${hostName} and receive new-event alerts.`}
            </p>
            {enabled && (
                <>
                    <form onSubmit={subscribe} className="mt-4 flex gap-2">
                        <input
                            aria-label="Email address"
                            type="email"
                            required
                            placeholder="you@example.com"
                            value={email}
                            onChange={(event) => setEmail(event.target.value)}
                            className="min-w-0 flex-1 rounded-full border border-[#141311]/15 bg-white px-4 py-2 text-sm text-[#141311] outline-none placeholder:text-[#78736A] focus:border-[#141311]"
                        />
                        <button
                            disabled={loading}
                            className="rounded-full bg-[#141311] px-4 py-2 text-sm font-semibold text-[#FAF9F5] transition hover:bg-[#2A2825] disabled:opacity-60"
                        >
                            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Follow"}
                        </button>
                    </form>
                    {message && (
                        <p className="mt-3 flex items-start gap-1.5 text-xs font-medium text-[#246344]">
                            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                            {message}
                        </p>
                    )}
                </>
            )}
        </div>
    );
}
