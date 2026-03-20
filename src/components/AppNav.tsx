"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type NavItem = { href: string; label: string };

const navItems: NavItem[] = [
  { href: "/chat", label: "Chat Tutor" },
  { href: "/quiz", label: "Quizzes" },
  { href: "/dashboard", label: "Dashboard" },
];

export default function AppNav() {
  const pathname = usePathname();

  return (
    <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-3">
      <Link
        href="/dashboard"
        className="flex items-center gap-2 rounded-lg px-2 py-1 transition-colors hover:bg-black/5"
      >
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-black/90 text-white">
          AI
        </div>
        <div className="leading-tight">
          <div className="text-sm font-semibold">Study Companion</div>
          <div className="text-xs text-zinc-600">Groq + Hindsight</div>
        </div>
      </Link>

      <nav className="flex items-center gap-2">
        {navItems.map((item) => {
          const active =
            pathname === item.href ||
            (item.href !== "/dashboard" && pathname?.startsWith(item.href));

          return (
            <Link
              key={item.href}
              href={item.href}
              className={[
                "rounded-full px-4 py-2 text-sm transition-colors",
                active
                  ? "bg-black text-white"
                  : "text-zinc-700 hover:bg-black/5 hover:text-zinc-900",
              ].join(" ")}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

