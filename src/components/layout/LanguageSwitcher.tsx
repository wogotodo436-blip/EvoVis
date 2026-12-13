"use client";

import { useAppStore } from "@/stores/appStore";
import { usePathname, useRouter } from "next/navigation";
import { LOCALES, type Locale } from "@/i18n/config";
import { cn } from "@/lib/cn";

const LABELS: Record<Locale, string> = {
  ru: "RU",
  en: "EN",
};

/**
 * Segmented RU/EN control. Two taps, no dropdown, obvious active state.
 */
export function LanguageSwitcher() {
  const locale = useAppStore((s) => s.locale);
  const setLocale = useAppStore((s) => s.setLocale);
  const pathname = usePathname();
  const router = useRouter();

  const switchLocale = (newLocale: Locale) => {
    if (newLocale === locale) return;
    setLocale(newLocale);
    const newPath = pathname.replace(/^\/[a-z]{2}/, `/${newLocale}`);
    router.push(newPath || `/${newLocale}`);
  };

  return (
    <div
      role="group"
      aria-label="Language"
      className="flex items-center gap-0.5 rounded-lg border border-white/10 bg-white/[0.04] p-0.5"
    >
      {LOCALES.map((l) => {
        const active = l === locale;
        return (
          <button
            key={l}
            type="button"
            onClick={() => switchLocale(l)}
            aria-pressed={active}
            className={cn(
              "h-7 min-w-[34px] rounded-md px-2 text-[11px] font-semibold tracking-wide transition-all duration-150",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60 focus-visible:ring-offset-1 focus-visible:ring-offset-[#04060b]",
              "active:scale-[0.96]",
              active
                ? "bg-cyan-500 text-white shadow-sm shadow-cyan-500/30"
                : "text-gray-400 hover:bg-white/[0.06] hover:text-gray-200",
            )}
          >
            {LABELS[l]}
          </button>
        );
      })}
    </div>
  );
}
