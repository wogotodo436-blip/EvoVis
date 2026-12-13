"use client";

import { useAppStore } from "@/stores/appStore";
import { Model3D } from "./Model3D";
import { OrganismCard } from "@/components/cards/OrganismCard";
import { Locale } from "@/types";

export function Model3DClient({ heightClass }: { heightClass?: string }) {
  const organism = useAppStore((s) => s.selectedOrganism);
  const taxonPending = useAppStore((s) => s.taxonPending);
  const locale = useAppStore((s) => s.locale);
  return (
    <Model3D
      organism={organism}
      pending={taxonPending}
      locale={locale}
      heightClass={heightClass}
      showTechLabel={false}
    />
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
