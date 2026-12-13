"use client";

import Link from "next/link";
import { ArrowRight, Boxes } from "lucide-react";
import { useAppStore } from "@/stores/appStore";
import type { Locale } from "@/types";

/**
 * A quiet confirmation that a click on the timeline/tree only selects the
 * specimen for the 3D tab. The tab is opened manually from here.
 */
export function ViewerSelectionBar({ locale }: { locale: Locale }) {
  const organism = useAppStore((s) => s.selectedOrganism);
  if (!organism) return null;

  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-cyan-400/20 bg-cyan-500/[0.06] px-3.5 py-2.5 text-xs">
      <span className="flex min-w-0 items-center gap-2 text-gray-300">
        <span
          className="h-2 w-2 shrink-0 rounded-full"
          style={{ backgroundColor: organism.color }}
        />
        <span className="truncate">
          {locale === "ru" ? "Выбрано для 3D:" : "Selected for 3D:"}{" "}
          <strong className="font-semibold text-cyan-100">
            {organism.name[locale]}
          </strong>
        </span>
      </span>
      <Link
        href={`/${locale}/viewer`}
        className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/30 bg-cyan-500/10 px-2.5 py-1.5 font-medium text-cyan-200 transition-colors hover:border-cyan-300/50 hover:bg-cyan-500/15 hover:text-white"
      >
        <Boxes className="h-3.5 w-3.5" aria-hidden="true" />
        {locale === "ru" ? "Открыть 3D" : "Open 3D"}
        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
      </Link>
    </div>
  );
}
