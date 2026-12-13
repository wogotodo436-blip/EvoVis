import { create } from "zustand";
import { organisms } from "@/data/organisms";
import { Organism, Locale } from "@/types";

export type TreeMode = "schema" | "taxonomy";

interface AppState {
  locale: Locale;
  setLocale: (locale: Locale) => void;

  /** Remembers the last Tree tab during client-side navigation only. */
  treeMode: TreeMode;
  setTreeMode: (mode: TreeMode) => void;

  selectedOrganismId: string | null;
  selectOrganism: (id: string | null) => void;

  compareIds: [string | null, string | null];
  setCompareId: (slot: 0 | 1, id: string | null) => void;

  highlightedStageId: string | null;
  setHighlightedStage: (id: string | null) => void;

  selectedOrganism: Organism | null;

  // Таксон, выбранный из встроенной «Таксономии», которому пока нет 3D-модели.
  taxonPending: { ru: string; latin: string } | null;
  setTaxonPending: (taxon: { ru: string; latin: string } | null) => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  locale: "ru",
  setLocale: (locale) => set({ locale }),

  // A fresh page load starts on Schema; switching tabs inside the SPA keeps
  // the last choice until the page is reloaded.
  treeMode: "schema",
  setTreeMode: (treeMode) => set({ treeMode }),

  selectedOrganismId: null,
  selectOrganism: (id) =>
    set({
      selectedOrganismId: id,
      selectedOrganism: id ? organisms.find((o) => o.id === id) ?? null : null,
    }),

  compareIds: [null, null],
  setCompareId: (slot, id) => {
    const next = [...get().compareIds] as [string | null, string | null];
    next[slot] = id;
    set({ compareIds: next });
  },

  highlightedStageId: null,
  setHighlightedStage: (id) => set({ highlightedStageId: id }),

  selectedOrganism: null,

  taxonPending: null,
  setTaxonPending: (taxon) => set({ taxonPending: taxon }),
}));
