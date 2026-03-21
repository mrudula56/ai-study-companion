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
        className="group flex items-center gap-3 rounded-xl px-2 py-1 transition-colors hover:bg-white/5"
      >
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 text-white shadow-[0_0_25px_rgba(124,58,237,0.45)] ring-1 ring-white/10">
          <span className="font-black">AI</span>
        </div>
        <div className="leading-tight">
          <div className="text-sm font-semibold text-white">Study Companion</div>
          <div className="text-xs text-zinc-300">Groq + Hindsight</div>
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
                  ? "bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 text-white shadow-[0_0_25px_rgba(124,58,237,0.35)]"
                  : "text-zinc-300 hover:bg-white/5 hover:text-white ring-1 ring-transparent hover:ring-white/10",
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

