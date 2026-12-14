"use client";

import { useAppStore } from "@/stores/appStore";
import { organisms } from "@/data/organisms";
import { Model3D } from "./Model3D";
import { OrganismCard } from "@/components/cards/OrganismCard";
import { Select } from "@/components/ui/Select";
import { Locale } from "@/types";

interface Model3DClientProps {
  heightClass?: string;
  locale: Locale;
  selectLabel: string;
}

export function Model3DClient({
  heightClass,
  locale,
  selectLabel,
}: Model3DClientProps) {
  const organism = useAppStore((s) => s.selectedOrganism);
  const selectedOrganismId = useAppStore((s) => s.selectedOrganismId);
  const selectOrganism = useAppStore((s) => s.selectOrganism);
  const setTaxonPending = useAppStore((s) => s.setTaxonPending);
  const taxonPending = useAppStore((s) => s.taxonPending);

  return (
    <>
      <div
        className="mb-3 rounded-xl border border-white/10 bg-white/[0.03] p-3"
        style={{
          borderLeft: `2px solid ${organism?.color ?? "rgba(148,163,184,0.25)"}`,
        }}
      >
        <label
          htmlFor="viewer-organism"
          className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gray-500"
        >
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: organism?.color ?? "#64748b" }}
          />
          {selectLabel}
        </label>
        <Select
          id="viewer-organism"
          value={selectedOrganismId ?? ""}
          onChange={(event) => {
            setTaxonPending(null);
            selectOrganism(event.target.value || null);
          }}
          label={selectLabel}
        >
          <option value="" className="bg-gray-900">—</option>
          {organisms.map((item) => (
            <option key={item.id} value={item.id} className="bg-gray-900">
              {item.name[locale]}
            </option>
          ))}
        </Select>
      </div>

      <Model3D
        organism={organism}
        pending={taxonPending}
        locale={locale}
        heightClass={heightClass}
        showTechLabel={false}
      />
    </>
  );
}

/**
 * The dossier panel appears only after an organism is selected. On the first
 * screen the 3D chamber is enough — no empty placeholder card.
 */
export function Model3DCardSlot({ locale, dict }: { locale: Locale; dict: any }) {
  const organism = useAppStore((s) => s.selectedOrganism);
  if (!organism) return null;
  return <OrganismCard organism={organism} dict={dict} locale={locale} />;
}
