import Link from "next/link";
import {
    Calendar,
    LogOut,
    BarChart3,
    ShieldCheck,
    Sparkles,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";

const navItems = [
    { label: "Platform Admin", href: "/platform-admin", icon: ShieldCheck },
    { label: "My Events", href: "/organizer", icon: Sparkles },
    { label: "All Events", href: "/admin/events", icon: Calendar },
    { label: "Analytics", href: "/admin/analytics", icon: BarChart3 },
];

export default async function AdminLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const supabase = createClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    const admin = createAdminClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co",
        process.env.SUPABASE_SERVICE_ROLE_KEY || "placeholder"
    );
    const { data: platformStaff } = user?.email
        ? await admin
              .from("platform_admins")
              .select("id")
              .ilike("email", user.email)
              .maybeSingle()
        : { data: null };

    return (
        <div className="min-h-screen bg-[#FAF9F5] text-[#141311]">
            {/* Top navigation bar */}
            <header className="sticky top-0 z-50 border-b border-[#141311]/[0.07] bg-[#FAF9F5]/90 backdrop-blur-md">
                <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
                    <Link
                        href="/"
                        className="inline-flex items-baseline gap-0.5 text-[18px] font-bold tracking-[-0.03em] text-[#141311]"
                    >
                        <span>Radius</span>
                        <span className="text-[#D95D39]" aria-hidden="true">°</span>
                    </Link>

                    {user && (
                        <div className="flex items-center gap-2">
                            <nav className="mr-1 flex items-center gap-1">
                                {platformStaff ? (
                                    navItems.map((item) => (
                                        <Link
                                            key={item.href}
                                            href={item.href}
                                            className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-medium text-[#524E47] transition-colors hover:bg-white hover:text-[#141311]"
                                        >
                                            <item.icon className="h-3.5 w-3.5" />
                                            <span className="hidden md:inline">
                                                {item.label}
                                            </span>
                                        </Link>
                                    ))
                                ) : (
                                    <>
                                        <Link
                                            href="/organizer"
                                            className="rounded-full px-3 py-1.5 text-[13px] font-medium text-[#524E47] transition-colors hover:bg-white hover:text-[#141311]"
                                        >
                                            My Events
                                        </Link>
                                        <Link
                                            href="/profile"
                                            className="rounded-full px-3 py-1.5 text-[13px] font-medium text-[#524E47] transition-colors hover:bg-white hover:text-[#141311]"
                                        >
                                            My Tickets
                                        </Link>
                                    </>
                                )}
                            </nav>
                            <div className="hidden h-4 w-px bg-[#141311]/12 sm:block" />
                            <form action="/auth/signout" method="post">
                                <button
                                    type="submit"
                                    className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-medium text-[#524E47] transition-colors hover:bg-[#FDF0EB] hover:text-[#B84423]"
                                >
                                    <LogOut className="h-3.5 w-3.5" />
                                    <span className="hidden sm:inline">Log out</span>
                                </button>
                            </form>
                        </div>
                    )}
                </div>
            </header>

            <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">{children}</main>
        </div>
    );
}
