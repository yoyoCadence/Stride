"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  { href: "/", label: "首頁" },
  { href: "/tasks", label: "任務清單" },
  { href: "/review", label: "週回顧" },
];

export function TopNav() {
  const pathname = usePathname();

  return (
    <nav className="flex flex-wrap gap-3">
      {navItems.map((item) => {
        const active = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
              active
                ? "bg-[var(--ink)] text-[var(--paper)]"
                : "bg-white/70 text-[var(--ink)] hover:bg-white"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
