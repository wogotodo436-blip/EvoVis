export type Locale = "en" | "ru";

export type Domain = "bacteria" | "archaea" | "eukaryota";
export type Kingdom = "animalia" | "plantae" | "fungi" | "protista";

export type ModelType =
  | "bacteria"
  | "archaea"
  | "eukaryote"
  | "fungi"
  | "plant"
  | "sponge"
  | "jellyfish"
  | "ediacaran"
  | "trilobite"
  | "insect"
  | "fish"
  | "amphibian"
  | "tetrapod"
  | "reptile"
  | "dinosaur"
  | "bird"
  | "mammal"
  | "whale"
  | "human"
  | "fallback";

/** One historical AI-generated mesh for an organism. The newest model lives in `modelUrl`. */
export interface OrganismModelVersion {
  id: string;
  url: string;
  label: Record<Locale, string>;
  rotation?: [number, number, number];
}

export interface Organism {
  id: string;
  name: Record<Locale, string>;
  latinName?: string;
  periodStartMa: number; // millions of years ago
  periodEndMa?: number;
  domain: Domain;
  kingdom?: Kingdom;
  description: Record<Locale, string>;
  habitat: Record<Locale, string>;
  diet?: Record<Locale, string>;
  sizeCm?: number;
  features: Record<Locale, string[]>;
  funFact?: Record<Locale, string>;
  modelType: ModelType;
  color: string;
  parentId?: string;
  childrenIds?: string[];
  imageUrl?: string;
  /** Optional AI-generated or hand-authored GLB shown instead of the procedural model. */
  modelUrl?: string;
  /** Optional Euler rotation applied to imported GLBs (radians). */
  modelRotation?: [number, number, number];
  /**
   * Older AI models kept for comparison. The viewer exposes a New/Old switch
   * and never discards a previous GLB when a newer one is attached.
   */
  modelVersions?: OrganismModelVersion[];
}

/** Rank of a division in the geological timescale. */
export type StageRank = "eon" | "era" | "period" | "epoch";

export interface EvolutionStage {
  id: string;
  title: Record<Locale, string>;
  startMa: number;
  endMa: number;
  description: Record<Locale, string>;
  organismIds: string[];
  color: string;
  /** Used to label the division honestly: eon, era, period or epoch. */
  rank?: StageRank;
}

export interface AnatomyPart {
  id: string;
  /** Position in the procedural model's world coordinates. */
  position: [number, number, number];
  label: Record<Locale, string>;
  description: Record<Locale, string>;
  color?: string;
}

export interface EvolutionEvent {
  id: string;
  title: Record<Locale, string>;
  timeMa: number;
  description: Record<Locale, string>;
  type: "extinction" | "radiation" | "innovation" | "climate";
  color: string;
}

export interface TreeNode {
  id: string;
  name: Record<Locale, string>;
  children?: TreeNode[];
  organismId: string;
}
