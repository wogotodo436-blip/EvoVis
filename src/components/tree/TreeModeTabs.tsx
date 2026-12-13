"use client";

import { useAppStore } from "@/stores/appStore";
import type { Locale } from "@/types";
import { cn } from "@/lib/cn";

/** Compact Schema / Taxonomy switch shown in the Tree page header. */
export function TreeModeTabs({ locale }: { locale: Locale }) {
  const mode = useAppStore((s) => s.treeMode);
  const setMode = useAppStore((s) => s.setTreeMode);

  const labels =
    locale === "ru"
      ? { schema: "Схема", taxonomy: "Таксономия" }
      : { schema: "Diagram", taxonomy: "Taxonomy" };

  return (
    <div
      role="group"
      aria-label={labels.schema + " / " + labels.taxonomy}
      className="flex shrink-0 items-center gap-0.5 rounded-lg border border-white/10 bg-white/[0.03] p-0.5"
    >
      {(["schema", "taxonomy"] as const).map((value) => (
        <button
          key={value}
          type="button"
          onClick={() => setMode(value)}
          aria-pressed={mode === value}
          className={cn(
            "h-6 rounded-md px-2.5 text-[10px] font-semibold uppercase tracking-wide transition-colors",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60",
            mode === value
              ? "bg-cyan-500/20 text-cyan-200"
              : "text-gray-400 hover:bg-white/10 hover:text-white",
          )}
        >
          {labels[value]}
        </button>
      ))}
    </div>
  );
}
