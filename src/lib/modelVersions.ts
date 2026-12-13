import type { Locale, Organism, OrganismModelVersion } from "@/types";

export interface ResolvedModelVersion extends OrganismModelVersion {
  /** The model currently attached as the organism's primary `modelUrl`. */
  isCurrent: boolean;
}

/**
 * Build the version list shown by the viewer. The current model is always
 * first (labelled "New"), followed by older GLBs kept in `modelVersions`.
 * Organisms with a single AI mesh get a one-item list and no switch.
 */
export function getModelVersions(
  organism: Organism | null | undefined,
): ResolvedModelVersion[] {
  if (!organism?.modelUrl) return [];

  const versions: ResolvedModelVersion[] = [
    {
      id: "current",
      url: organism.modelUrl,
      label: { en: "New model", ru: "Новая модель" },
      rotation: organism.modelRotation,
      isCurrent: true,
    },
  ];

  for (const version of organism.modelVersions ?? []) {
    if (version.url === organism.modelUrl) continue;
    versions.push({ ...version, isCurrent: false });
  }

  return versions;
}

/** Human-readable label for a version, falling back to New/Old. */
export function modelVersionLabel(
  version: ResolvedModelVersion,
  locale: Locale,
  isOnlyOld: boolean,
): string {
  if (version.isCurrent) return locale === "ru" ? "Новая" : "New";
  if (isOnlyOld) return locale === "ru" ? "Старая" : "Old";
  return version.label[locale];
}
