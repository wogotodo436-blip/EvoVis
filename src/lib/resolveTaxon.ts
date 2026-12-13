import { organisms } from "@/data/organisms";
import type { Organism } from "@/types";

/**
 * Resolves a taxon selected in the embedded «Таксономия» (which has hundreds of
 * nodes) to one of the ~30 organisms that have a 3D model (procedural now,
 * AI-generated GLB via `modelUrl` later). Returns null when nothing maps yet.
 */
export interface TaxonSelection {
  id: string;
  ru: string;
  latin: string;
  emoji?: string;
  epoch?: number | null;
}

// Ключевые слова (RU/EN) → id организма в organisms.ts. Перебираются по порядку,
// поэтому более узкие термины стоят раньше широких.
const ALIASES: Array<[string, string]> = [
  ["homo sapiens", "homo-sapiens"],
  ["неандертал", "neanderthal"],
  ["neanderthal", "neanderthal"],
  ["австралопитек", "australopithecus"],
  ["australopithecus", "australopithecus"],
  ["homo ", "homo-sapiens"],
  ["человек", "homo-sapiens"],
  ["mammuthus", "mammoth"],
  ["мамонт", "mammoth"],
  ["basilosaurus", "basilosaurus"],
  ["базилозавр", "basilosaurus"],
  ["archaeopteryx", "archaeopteryx"],
  ["археоптерикс", "archaeopteryx"],
  ["tyrannosaurus", "tyrannosaurus"],
  ["тираннозавр", "tyrannosaurus"],
  ["triceratops", "tyrannosaurus"],
  ["трицератопс", "tyrannosaurus"],
  ["dimetrodon", "dimetrodon"],
  ["диметродон", "dimetrodon"],
  ["dunkleosteus", "dunkleosteus"],
  ["дунклеост", "dunkleosteus"],
  ["tiktaalik", "tiktaalik"],
  ["тиктаалик", "tiktaalik"],
  ["ichthyostega", "ichthyostega"],
  ["ихтиостег", "ichthyostega"],
  ["trilobita", "trilobite"],
  ["trilobite", "trilobite"],
  ["трилобит", "trilobite"],
  ["anomalocaris", "anomalocaris"],
  ["аномалокарис", "anomalocaris"],
  ["meganeura", "meganeura"],
  ["меганевр", "meganeura"],
  ["ginkgo", "ginkgo"],
  ["гинкго", "ginkgo"],
  ["cooksonia", "cooksonia"],
  ["куксони", "cooksonia"],
  ["prototaxites", "prototaxites"],
  ["прототаксит", "prototaxites"],
  ["choanoflagell", "choanoflagellate"],
  ["жгутиконосец", "choanoflagellate"],
  ["porifera", "sponge"],
  ["губк", "sponge"],
  ["sponge", "sponge"],
  ["cnidaria", "jellyfish"],
  ["медуз", "jellyfish"],
  ["стрекающ", "jellyfish"],
  ["jellyfish", "jellyfish"],
  ["cyanobacter", "cyanobacteria"],
  ["цианобактер", "cyanobacteria"],
  ["stromatolit", "stromatolite"],
  ["строматолит", "stromatolite"],
  ["methanogen", "methanogen"],
  ["метаноген", "methanogen"],
  ["архея", "methanogen"],
  ["архей", "methanogen"],
  ["archaea", "methanogen"],
  ["euryarchaeota", "methanogen"],
  ["eukaryot", "eukaryote"],
  ["эукариот", "eukaryote"],
  ["амёбоид", "eukaryote"],
  ["последний универсальный", "luca"],
  ["last universal", "luca"],
  ["лука", "luca"],
  ["китообразн", "basilosaurus"],
  ["whale", "basilosaurus"],
  ["динозавр", "tyrannosaurus"],
  ["dinosaur", "tyrannosaurus"],
  ["птиц", "archaeopteryx"],
  ["aves", "archaeopteryx"],
  ["bird", "archaeopteryx"],
  ["примат", "homo-sapiens"],
  ["гоминид", "homo-sapiens"],
  ["млекопитающ", "mammoth"],
  ["mammal", "mammoth"],
  ["синапсид", "dimetrodon"],
  ["завропсид", "tyrannosaurus"],
  ["рептили", "tyrannosaurus"],
  ["амфиби", "ichthyostega"],
  ["земноводн", "ichthyostega"],
  ["четвероног", "tiktaalik"],
  ["тетрапод", "tiktaalik"],
  ["рыб", "dunkleosteus"],
  ["fish", "dunkleosteus"],
  ["растени", "cooksonia"],
  ["plant", "cooksonia"],
  ["гриб", "prototaxites"],
  ["fungi", "prototaxites"],
  ["бактери", "cyanobacteria"],
  ["bacteria", "cyanobacteria"],
];

// Первые три пункта под LUCA — домены. Маппим их явно, чтобы клик по
// «Бактерии / Археи / Эукариоты» всегда открывал нужную 3D-модель.
const DOMAIN_MAP: Record<string, string> = {
  bacteria: "cyanobacteria",
  "бактерии": "cyanobacteria",
  archaea: "methanogen",
  "археи": "methanogen",
  eukaryota: "eukaryote",
  "эукариоты": "eukaryote",
  "эукариот": "eukaryote",
};

function normalize(value: string | undefined | null): string {
  return (value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9а-яё ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function resolveTaxonToOrganism(taxon: TaxonSelection): Organism | null {
  const latin = normalize(taxon.latin);
  const ru = normalize(taxon.ru);
  const byId = new Map<string, Organism>(organisms.map((o) => [o.id, o]));

  // 0) Домены из корня таксономии: Bacteria / Archaea / Eukaryota.
  const directDomain = DOMAIN_MAP[latin] ?? DOMAIN_MAP[ru];
  if (directDomain) {
    const organism = byId.get(directDomain);
    if (organism) return organism;
  }

  // 1) Точное совпадение по латинскому имени.
  if (latin) {
    const exactLatin = organisms.find((o) => normalize(o.latinName) === latin);
    if (exactLatin) return exactLatin;
  }
  // 2) Точное совпадение по русскому/английскому имени.
  if (ru || latin) {
    const exactName = organisms.find(
      (o) => normalize(o.name.ru) === ru || normalize(o.name.en) === latin,
    );
    if (exactName) return exactName;
  }

  // 3) Подбор по ключевым словам (сначала узкие, потом широкие).
  const haystack = `${latin} ${ru}`;
  for (const [keyword, id] of ALIASES) {
    if (haystack.includes(keyword)) {
      const organism = byId.get(id);
      if (organism) return organism;
    }
  }

  return null;
}