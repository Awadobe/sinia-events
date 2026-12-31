"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import { ArrowRight, Mail, CheckCircle2, ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function UserLoginPage() {
    const [email, setEmail] = useState("");
    const [sent, setSent] = useState(false);
    const [loading, setLoading] = useState(false);
    const [googleLoading, setGoogleLoading] = useState(false);
    const [invitationSignIn, setInvitationSignIn] = useState(false);
    const supabase = createClient();
    const router = useRouter();

    const getNextPath = () => {
        const requestedNext = new URLSearchParams(window.location.search).get("next");
        return requestedNext?.startsWith("/") && !requestedNext.startsWith("//")
            ? requestedNext
            : "/profile";
    };

    useEffect(() => {
        setInvitationSignIn(
            new URLSearchParams(window.location.search).get("reason") === "link"
        );
        const {
            data: { subscription },
        } = supabase.auth.onAuthStateChange((event, session) => {
            if (event === "SIGNED_IN" && session) {
                router.replace(getNextPath());
            }
        });

        supabase.auth.getSession().then(({ data: { session } }) => {
            if (session) {
                router.replace(getNextPath());
            }
        });

        return () => subscription.unsubscribe();
    }, [supabase, router]);

    const handleSendMagicLink = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            const { error } = await supabase.auth.signInWithOtp({
                email,
                options: {
                    shouldCreateUser: true,
                    emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(getNextPath())}`,
                },
            });

            if (error) {
                toast.error(error.message);
            } else {
                toast.success("Sign-in link sent! Check your inbox.");
                setSent(true);
            }
        } catch {
            toast.error("Failed to send sign-in link. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    const handleGoogleSignIn = async () => {
        setGoogleLoading(true);
        const { error } = await supabase.auth.signInWithOAuth({
            provider: "google",
            options: {
                redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(getNextPath())}`,
                queryParams: {
                    access_type: "offline",
                    prompt: "select_account",
                },
            },
        });
        if (error) {
            toast.error(error.message || "Google sign-in is not available yet.");
            setGoogleLoading(false);
        }
    };

    return (
        <div className="grid min-h-screen bg-[#FAF9F5] text-[#141311] lg:grid-cols-2">
            {/* Left Side — Full-Height Flush Editorial Panel (top-to-bottom fit, sharp edges) */}
            <div className="relative hidden min-h-screen flex-col justify-between overflow-hidden bg-[#1C1B19] lg:flex">
                <Image
                    src="/images/login-workshop.jpg"
                    alt="Community speaker and guests at a sunlit Radius workshop"
                    fill
                    priority
                    className="object-cover object-center"
                />
                {/* Natural photographic legibility scrim */}
                <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                        background:
                            "linear-gradient(180deg, rgba(20,19,17,0.24) 0%, rgba(20,19,17,0.04) 45%, rgba(20,19,17,0.8) 100%)",
                    }}
                />

                {/* Top Left Wordmark */}
                <div className="relative z-10 p-8">
                    <Link
                        href="/"
                        className="inline-flex items-baseline gap-0.5 rounded-xl bg-[#FAF9F5]/95 px-4 py-2 text-[17px] font-bold tracking-[-0.03em] text-[#141311] shadow-sm backdrop-blur-sm transition hover:bg-white"
                    >
                        <span>Radius</span>
                        <span className="text-[#D95D39]" aria-hidden="true">°</span>
                    </Link>
                </div>

                {/* Bottom Editorial Copy */}
                <div className="relative z-10 max-w-xl p-10 xl:p-12">
                    <p className="font-serif-editorial text-4xl leading-[1.08] text-[#FAF9F5] xl:text-5xl">
                        Every great room starts with{" "}
                        <em className="italic">the right people.</em>
                    </p>
                    <p className="mt-3 max-w-md text-sm leading-relaxed text-[#FAF9F5]/85">
                        Manage your events, check guests in with instant QR tickets, and
                        keep your community connected in one calm workspace.
                    </p>
                    <div className="mt-6 flex flex-wrap gap-2">
                        <span className="rounded-lg border border-[#FAF9F5]/20 bg-[#141311]/55 px-3 py-1.5 text-xs font-medium text-[#FAF9F5] backdrop-blur-sm">
                            Instant QR Passes
                        </span>
                        <span className="rounded-lg border border-[#FAF9F5]/20 bg-[#141311]/55 px-3 py-1.5 text-xs font-medium text-[#FAF9F5] backdrop-blur-sm">
                            Co-Host Teams
                        </span>
                        <span className="rounded-lg border border-[#FAF9F5]/20 bg-[#141311]/55 px-3 py-1.5 text-xs font-medium text-[#FAF9F5] backdrop-blur-sm">
                            Free to Host
                        </span>
                    </div>
                </div>
            </div>

            {/* Right Side — Wider, Crisper Warm Ivory Sign-In Panel */}
            <div className="flex flex-col justify-between px-5 py-6 sm:px-10 lg:px-14 lg:py-8">
                {/* Top Navigation Row */}
                <header className="flex items-center justify-between">
                    <Link
                        href="/"
                        className="inline-flex items-baseline gap-0.5 text-[19px] font-bold tracking-[-0.03em] text-[#141311] lg:invisible"
                    >
                        <span>Radius</span>
                        <span className="text-[#D95D39]" aria-hidden="true">°</span>
                    </Link>
                    <Link
                        href="/"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#141311]/12 bg-white px-3.5 py-2 text-xs font-semibold text-[#524E47] transition hover:border-[#141311]/25 hover:text-[#141311]"
                    >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        Back to Explore
                    </Link>
                </header>

                {/* Wider Account Card with Crisper Corners */}
                <main className="mx-auto my-8 w-full max-w-[500px]">
                    {/* Mobile Banner */}
                    <div className="relative mb-6 h-40 w-full overflow-hidden rounded-xl border border-[#141311]/10 lg:hidden">
                        <Image
                            src="/images/login-workshop.jpg"
                            alt="Radius workshop"
                            fill
                            priority
                            className="object-cover object-center"
                        />
                    </div>

                    <div className="radius-card-float rounded-2xl p-8 sm:p-10">
                        {!sent ? (
                            <div className="space-y-6">
                                <div>
                                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#B84423]">
                                        Radius Account
                                    </p>
                                    <h1 className="font-serif-editorial mt-1.5 text-4xl leading-tight text-[#141311] sm:text-[2.75rem]">
                                        Welcome back.
                                    </h1>
                                    <p className="mt-2 text-sm leading-relaxed text-[#524E47]">
                                        {invitationSignIn
                                            ? "Sign in with the invited email and we’ll take you straight to your assigned event."
                                            : "Sign in to access your QR tickets, host events, or collaborate with your event team."}
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    onClick={handleGoogleSignIn}
                                    disabled={googleLoading || loading}
                                    className="flex h-12 w-full items-center justify-center gap-2.5 rounded-xl border border-[#141311]/15 bg-white text-sm font-semibold text-[#141311] shadow-[0_1px_3px_rgba(20,19,17,0.04)] transition hover:border-[#141311]/30 hover:bg-[#FAF9F5] disabled:opacity-60"
                                >
                                    {googleLoading ? (
                                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#141311]/20 border-t-[#141311]" />
                                    ) : (
                                        <svg
                                            viewBox="0 0 24 24"
                                            aria-hidden="true"
                                            className="h-4 w-4"
                                        >
                                            <path
                                                fill="#4285F4"
                                                d="M21.6 12.23c0-.71-.06-1.4-.18-2.07H12v3.91h5.38a4.6 4.6 0 0 1-2 3.02v2.54h3.24c1.9-1.75 2.98-4.33 2.98-7.4Z"
                                            />
                                            <path
                                                fill="#34A853"
                                                d="M12 22c2.7 0 4.97-.9 6.63-2.37l-3.24-2.54c-.9.6-2.05.96-3.39.96-2.61 0-4.82-1.76-5.61-4.13H3.04v2.62A10 10 0 0 0 12 22Z"
                                            />
                                            <path
                                                fill="#FBBC05"
                                                d="M6.39 13.92A6.02 6.02 0 0 1 6.07 12c0-.67.11-1.32.32-1.92V7.46H3.04A10 10 0 0 0 2 12c0 1.63.39 3.17 1.04 4.54l3.35-2.62Z"
                                            />
                                            <path
                                                fill="#EA4335"
                                                d="M12 5.95c1.47 0 2.79.5 3.82 1.5l2.88-2.88A9.65 9.65 0 0 0 12 2a10 10 0 0 0-8.96 5.46l3.35 2.62C7.18 7.71 9.39 5.95 12 5.95Z"
                                            />
                                        </svg>
                                    )}
                                    {googleLoading
                                        ? "Connecting to Google..."
                                        : "Continue with Google"}
                                </button>

                                <div className="flex items-center gap-3">
                                    <div className="h-px flex-1 bg-[#141311]/10" />
                                    <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#78736A]">
                                        or with email
                                    </span>
                                    <div className="h-px flex-1 bg-[#141311]/10" />
                                </div>

                                <form onSubmit={handleSendMagicLink} className="space-y-4">
                                    <div className="space-y-1.5">
                                        <label
                                            htmlFor="email"
                                            className="block text-sm font-medium text-[#141311]"
                                        >
                                            Email address
                                        </label>
                                        <div className="relative">
                                            <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78736A]" />
                                            <input
                                                id="email"
                                                type="email"
                                                placeholder="you@example.com"
                                                className="h-12 w-full rounded-xl border border-[#141311]/15 bg-[#FAF9F5] pl-11 pr-4 text-sm text-[#141311] placeholder:text-[#78736A] transition focus:border-[#141311] focus:bg-white focus:outline-none"
                                                value={email}
                                                onChange={(e) => setEmail(e.target.value)}
                                                required
                                            />
                                        </div>
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={loading}
                                        className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#141311] text-sm font-semibold text-[#FAF9F5] shadow-sm transition hover:bg-[#2A2825] disabled:opacity-55"
                                    >
                                        {loading ? (
                                            "Sending link..."
                                        ) : (
                                            <>
                                                Email me a sign-in link
                                                <ArrowRight className="h-4 w-4" />
                                            </>
                                        )}
                                    </button>
                                </form>
                            </div>
                        ) : (
                            <div className="space-y-5 py-2 text-center">
                                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-[#EAF5EE] text-[#2F7D57]">
                                    <CheckCircle2 className="h-7 w-7" />
                                </div>
                                <h1 className="font-serif-editorial text-3xl text-[#141311]">
                                    Check your inbox.
                                </h1>
                                <p className="text-sm leading-relaxed text-[#524E47]">
                                    We sent a one-click sign-in link to{" "}
                                    <span className="font-semibold text-[#141311]">
                                        {email}
                                    </span>
                                    . Open it to continue — no password needed.
                                </p>
                                <button
                                    type="button"
                                    onClick={() => setSent(false)}
                                    className="text-xs font-semibold text-[#B84423] underline-offset-4 hover:underline"
                                >
                                    Use a different email
                                </button>
                            </div>
                        )}
                    </div>
                </main>

                {/* Quiet Footer */}
                <p className="text-center text-xs text-[#78736A]">
                    No password required — sign in once to manage events and tickets.
                </p>
            </div>
        </div>
    );
}
