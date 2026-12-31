import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export type SiteNavActive = "explore" | "past" | "organizer" | "profile" | "none";

export function SiteHeader({
  isAuthenticated,
  isPlatformAdmin = false,
  active = "none",
}: {
  isAuthenticated: boolean;
  isPlatformAdmin?: boolean;
  active?: SiteNavActive;
}) {
  const navItems: { key: SiteNavActive; label: string; href: string }[] = isAuthenticated
    ? [
        { key: "explore", label: "Explore", href: "/" },
        { key: "organizer", label: "My Events", href: "/organizer" },
        { key: "profile", label: "My Tickets", href: "/profile" },
        { key: "past", label: "Past", href: "/events/past" },
      ]
    : [
        { key: "explore", label: "Explore", href: "/" },
        { key: "past", label: "Past Events", href: "/events/past" },
      ];

  return (
    <header className="sticky top-0 z-50 border-b border-[#141311]/[0.07] bg-[#FAF9F5]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        {/* Wordmark */}
        <Link
          href="/"
          className="inline-flex items-baseline gap-0.5 text-[19px] font-bold tracking-[-0.03em] text-[#141311] transition-opacity hover:opacity-80"
        >
          <span>Radius</span>
          <span className="text-[#D95D39]" aria-hidden="true">°</span>
        </Link>

        {/* Centered floating pill navigation */}
        <nav
          aria-label="Primary"
          className="hidden items-center gap-1 rounded-full border border-[#141311]/10 bg-white p-1 shadow-[0_2px_10px_rgba(20,19,17,0.04)] md:flex"
        >
          {navItems.map((item) => {
            const isActive = active === item.key;
            return (
              <Link
                key={item.key}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={`rounded-full px-4 py-1.5 text-[13px] transition-colors ${
                  isActive
                    ? "bg-[#FAF9F5] font-semibold text-[#141311] shadow-[inset_0_0_0_1px_rgba(20,19,17,0.08)]"
                    : "font-medium text-[#524E47] hover:text-[#141311]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right actions */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          {isAuthenticated ? (
            <>
              <Link
                href="/events/new"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#141311] px-4 py-2 text-[13px] font-semibold text-[#FAF9F5] shadow-sm transition-colors hover:bg-[#2A2825]"
              >
                <span>Create event</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>

              <details className="group relative">
                <summary className="cursor-pointer list-none rounded-full border border-[#141311]/12 bg-white px-4 py-2 text-[13px] font-semibold text-[#141311] shadow-[0_1px_3px_rgba(20,19,17,0.04)] transition hover:border-[#141311]/25">
                  Account
                </summary>
                <div className="absolute right-0 top-full z-50 mt-2 w-56 overflow-hidden rounded-2xl border border-[#141311]/10 bg-white p-1.5 shadow-[0_14px_36px_rgba(20,19,17,0.1)]">
                  <Link
                    href="/organizer"
                    className="block rounded-xl px-3 py-2.5 text-sm font-medium text-[#141311] transition hover:bg-[#FAF9F5]"
                  >
                    My events
                  </Link>
                  <Link
                    href="/profile"
                    className="block rounded-xl px-3 py-2.5 text-sm font-medium text-[#141311] transition hover:bg-[#FAF9F5]"
                  >
                    My profile &amp; tickets
                  </Link>
                  <Link
                    href="/events/past"
                    className="block rounded-xl px-3 py-2.5 text-sm font-medium text-[#524E47] transition hover:bg-[#FAF9F5] hover:text-[#141311] md:hidden"
                  >
                    Past events
                  </Link>
                  {isPlatformAdmin && (
                    <Link
                      href="/platform-admin"
                      className="block rounded-xl px-3 py-2.5 text-sm font-medium text-[#141311] transition hover:bg-[#FAF9F5]"
                    >
                      Platform administration
                    </Link>
                  )}
                  <div className="my-1 border-t border-[#141311]/[0.07]" />
                  <form action="/auth/signout" method="post">
                    <button
                      type="submit"
                      className="w-full rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[#524E47] transition hover:bg-[#FDF0EB] hover:text-[#B84423]"
                    >
                      Log out
                    </button>
                  </form>
                </div>
              </details>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-full px-3.5 py-2 text-[13px] font-medium text-[#524E47] transition-colors hover:text-[#141311]"
              >
                Sign in
              </Link>
              <Link
                href="/events/new"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#141311] px-4 py-2 text-[13px] font-semibold text-[#FAF9F5] shadow-sm transition-colors hover:bg-[#2A2825]"
              >
                <span>Create event</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
