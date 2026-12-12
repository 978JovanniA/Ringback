"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/today", label: "Today" },
  { href: "/queue", label: "Calls" },
  { href: "/clients", label: "Clients" },
  { href: "/settings", label: "Setup" },
] as const;

export function TabBar({ count }: { count: number }) {
  const path = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-card/95 backdrop-blur">
      <div className="mx-auto grid max-w-lg grid-cols-4 pb-[env(safe-area-inset-bottom)]">
        {TABS.map((tab) => {
          const active = tab.href === "/today" ? path === "/today" : path.startsWith(tab.href);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={active ? "page" : undefined}
              className={`relative flex h-16 flex-col items-center justify-center text-sm font-semibold ${active ? "text-ink" : "text-muted"}`}
            >
              {tab.label}
              {tab.href === "/queue" && count > 0 ? (
                <span className="absolute top-2 right-1/4 grid min-w-5 place-items-center rounded-full bg-orange px-1 text-[11px] font-bold text-white">
                  {count > 9 ? "9+" : count}
                </span>
              ) : null}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
