"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAppStore } from "@/stores/appStore";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { cn } from "@/lib/cn";
import { Boxes, Clock, Compass, GitBranch, Menu, Scale, X } from "lucide-react";

interface HeaderProps {
  dict: {
    nav: {
      intro: string;
      timeline: string;
      tree: string;
      viewer: string;
      compare: string;
      openMenu: string;
      closeMenu: string;
      primary: string;
    };
  };
}

export function Header({ dict }: HeaderProps) {
  const locale = useAppStore((s) => s.locale);
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  const links = [
    { href: `/${locale}`, label: dict.nav.intro, icon: Compass, match: `/${locale}` },
    { href: `/${locale}/timeline`, label: dict.nav.timeline, icon: Clock, match: `/${locale}/timeline` },
    { href: `/${locale}/tree`, label: dict.nav.tree, icon: GitBranch, match: `/${locale}/tree` },
    { href: `/${locale}/viewer`, label: dict.nav.viewer, icon: Boxes, match: `/${locale}/viewer` },
    { href: `/${locale}/compare`, label: dict.nav.compare, icon: Scale, match: `/${locale}/compare` },
  ];

  const isActive = (match: string) => pathname === match;

  return (
    <header className="sticky top-0 z-50 border-b border-white/[0.08] glass">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4">
        {/* Brand */}
        <Link
          href={`/${locale}`}
          className="group flex items-center gap-2.5 rounded-lg py-1 pr-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60"
          onClick={() => setMenuOpen(false)}
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-500 to-violet-600 text-sm font-bold text-white shadow-md shadow-cyan-500/25 transition-transform group-hover:scale-105">
            E
          </span>
          <span className="text-lg font-bold tracking-tight">
            <span className="bg-gradient-to-r from-cyan-300 to-violet-300 bg-clip-text text-transparent">
              EvoVis
            </span>
          </span>
        </Link>

        {/* Desktop nav */}
        <nav
          aria-label={dict.nav.primary}
          className="hidden items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] p-1 lg:flex"
        >
          {links.map((link) => {
            const active = isActive(link.match);
            const Icon = link.icon;
            return (
              <Link
                key={link.label}
                href={link.href}
                className={cn(
                  "flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-all duration-150",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60",
                  active
                    ? "bg-cyan-500/15 text-cyan-200 shadow-[inset_0_0_0_1px_rgba(34,211,238,0.25)]"
                    : "text-gray-400 hover:bg-white/[0.06] hover:text-gray-100",
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <LanguageSwitcher />
          <button
            type="button"
            aria-label={menuOpen ? dict.nav.closeMenu : dict.nav.openMenu}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
            className={cn(
              "flex h-9 w-9 items-center justify-center rounded-lg border text-gray-300 transition-all duration-150 lg:hidden",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60",
              "active:scale-[0.95]",
              menuOpen
                ? "border-cyan-500/40 bg-cyan-500/15 text-cyan-200"
                : "border-white/10 bg-white/[0.04] hover:bg-white/[0.08]",
            )}
          >
            {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      <div
        className={cn(
          "overflow-hidden border-t border-white/[0.08] transition-[max-height,opacity] duration-200 lg:hidden",
          menuOpen ? "max-h-64 opacity-100" : "max-h-0 opacity-0",
        )}
      >
        <nav aria-label={dict.nav.primary} className="flex flex-col gap-1 px-4 py-3">
          {links.map((link) => {
            const active = isActive(link.match);
            const Icon = link.icon;
            return (
              <Link
                key={link.label}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-cyan-500/15 text-cyan-200"
                    : "text-gray-400 hover:bg-white/[0.06] hover:text-gray-100",
                )}
              >
                <Icon className="h-4 w-4" />
                {link.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}

