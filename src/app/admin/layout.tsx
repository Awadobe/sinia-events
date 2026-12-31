import Link from "next/link";
import {
    Calendar,
    LogOut,
    BarChart3,
    ShieldCheck,
    Sparkles,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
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
    const { data: { user } } = await supabase.auth.getUser();
    const admin = createAdminClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co",
        process.env.SUPABASE_SERVICE_ROLE_KEY || "placeholder"
    );
    const { data: platformStaff } = user?.email
        ? await admin.from("platform_admins").select("id").ilike("email", user.email).maybeSingle()
        : { data: null };

    return (
        <div className="min-h-screen bg-secondary/40">
            {/* Top navigation bar */}
            <header className="sticky top-0 z-50 border-b bg-background/80 backdrop-blur-sm">
                <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6">
                    {/* Logo */}
                    <Link
                        href="/"
                        className="flex items-center gap-2 font-semibold tracking-tight text-foreground"
                    >
                        <span className="flex h-7 w-7 items-center justify-center rounded-md bg-zinc-900 text-xs font-bold text-white">
                            R
                        </span>
                        <span className="hidden sm:inline">Radius</span>
                    </Link>

                    {/* Nav links — only for logged-in users */}
                    {user && (
                        <div className="flex items-center gap-2">
                            <nav className="flex items-center gap-1 mr-2">
                                {platformStaff ? navItems.map((item) => (
                                    <Link
                                        key={item.href}
                                        href={item.href}
                                        className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                                    >
                                        <item.icon className="h-4 w-4" />
                                        <span className="hidden md:inline">{item.label}</span>
                                    </Link>
                                )) : (
                                    <>
                                        <Link href="/organizer" className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground">
                                            My Events
                                        </Link>
                                        <Link href="/profile" className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground">
                                            My Tickets
                                        </Link>
                                    </>
                                )}
                            </nav>
                            <div className="h-4 w-[1px] bg-border mr-2 hidden sm:block"></div>
                            <form action="/auth/signout" method="post">
                                <Button variant="ghost" size="sm" type="submit" className="text-muted-foreground hover:text-foreground">
                                    <LogOut className="h-4 w-4 sm:mr-1.5" />
                                    <span className="hidden sm:inline">Log out</span>
                                </Button>
                            </form>
                        </div>
                    )}
                </div>
            </header>

            {/* Main content */}
            <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">{children}</main>
        </div>
    );
}
