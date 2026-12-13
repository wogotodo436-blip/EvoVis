"use client";

import Link from "next/link";
import { useAppStore } from "@/stores/appStore";
import { ArrowUp, GraduationCap } from "lucide-react";
import { Button } from "@/components/ui/Button";

interface FooterProps {
  dict: {
    brand: { tagline: string };
    footer: {
      tagline: string;
      sections: string;
      about: string;
      aboutText: string;
      educational: string;
      builtWith: string;
      rights: string;
      backToTop: string;
    };
    nav: {
      intro: string;
      timeline: string;
      tree: string;
      viewer: string;
      compare: string;
    };
  };
}

export function Footer({ dict }: FooterProps) {
  const locale = useAppStore((s) => s.locale);
  const footer = dict.footer;

  const sections = [
    { href: `/${locale}`, label: dict.nav.intro },
    { href: `/${locale}/timeline`, label: dict.nav.timeline },
    { href: `/${locale}/tree`, label: dict.nav.tree },
    { href: `/${locale}/viewer`, label: dict.nav.viewer },
    { href: `/${locale}/compare`, label: dict.nav.compare },
  ];

  return (
    <footer className="mt-10 border-t border-white/[0.08]">
      <div className="mx-auto max-w-[1600px] px-4 py-10">
        <div className="grid gap-8 md:grid-cols-3">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-500 to-violet-600 text-sm font-bold text-white shadow-md shadow-cyan-500/20">
                E
              </span>
              <span className="text-lg font-bold tracking-tight">EvoVis</span>
            </div>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-gray-400">
              {footer.tagline}
            </p>
          </div>

          <div>
            <h3 className="mb-3 text-[10px] font-bold uppercase tracking-[0.16em] text-gray-500">
              {footer.sections}
            </h3>
            <ul className="space-y-2">
              {sections.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="inline-flex items-center gap-2 rounded text-sm text-gray-400 transition-colors hover:text-cyan-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60"
                  >
                    <span className="h-1 w-1 rounded-full bg-gray-600" />
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="mb-3 text-[10px] font-bold uppercase tracking-[0.16em] text-gray-500">
              {footer.about}
            </h3>
            <p className="text-sm leading-relaxed text-gray-400">
              {footer.aboutText}
            </p>
            <span className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-cyan-400/20 bg-cyan-400/[0.06] px-3 py-1 text-[11px] text-cyan-200/90">
              <GraduationCap className="h-3.5 w-3.5" />
              {footer.educational}
            </span>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-white/[0.08] pt-6 sm:flex-row sm:items-center">
          <p className="text-[11px] text-gray-600">
            {footer.builtWith} · {footer.rights}
          </p>
          <Button
            variant="ghost"
            size="sm"
            icon={ArrowUp}
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          >
            {footer.backToTop}
          </Button>
        </div>
      </div>
    </footer>
  );
}
