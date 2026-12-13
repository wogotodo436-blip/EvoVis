"use client";

import { useEffect } from "react";
import { PhyloTree } from "@/components/tree/PhyloTree";
import { useAppStore } from "@/stores/appStore";
import { resolveTaxonToOrganism, type TaxonSelection } from "@/lib/resolveTaxon";
import type { Locale } from "@/types";

interface LifeTreePanelProps {
  locale: Locale;
}

interface TaxonomySelectMessage {
  source?: string;
  type?: string;
  taxon?: TaxonSelection;
}

/**
 * Панель «Древо жизни»: переключатель между нативной схемой (d3)
 * и встроенной «Таксономией жизни» (статический iframe в public/taxonomy).
 *
 * Встроенная «Таксономия» шлёт postMessage о выбранном таксоне — здесь он
 * превращается в выбор организма, который открывает 3D-модель в визуализаторе.
 */
export function LifeTreePanel({ locale }: LifeTreePanelProps) {
  const mode = useAppStore((s) => s.treeMode);
  const selectOrganism = useAppStore((s) => s.selectOrganism);
  const setTaxonPending = useAppStore((s) => s.setTaxonPending);

  // Мост «таксономия → 3D»: ловим выбор узла из iframe.
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const data = event.data as TaxonomySelectMessage | null;
      if (!data || data.source !== "taxonomy" || data.type !== "select") return;
      const taxon = data.taxon;
      if (!taxon) return;

      const organism = resolveTaxonToOrganism(taxon);
      if (organism) {
        setTaxonPending(null);
        selectOrganism(organism.id);
      } else {
        // Модели пока нет — запоминаем таксон, чтобы визуализатор показал
        // заглушку «модель скоро» (сами модели подключатся через 3D API).
        setTaxonPending({ ru: taxon.ru || taxon.latin || "—", latin: taxon.latin });
        selectOrganism(null);
      }
    };

    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [selectOrganism, setTaxonPending]);

  return (
    <div className="h-full w-full">
      {mode === "schema" ? (
        <PhyloTree locale={locale} width={560} height={560} />
      ) : (
        <iframe
          src="/taxonomy/index.html?embed=1"
          title="Таксономия жизни"
          className="h-full w-full rounded-xl border border-white/10 bg-[#0b0b12]"
        />
      )}
    </div>
  );
}