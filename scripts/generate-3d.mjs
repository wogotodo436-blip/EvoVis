// Generates one Tripo 3.2 text-to-3D model through 3D AI Studio and saves the
// GLB into public/models/. Usage: node scripts/generate-3d.mjs tyrannosaurus
import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { uniqueModelPath } from "./unique-model-path.mjs";

const PRESETS = {
  cyanobacteria: {
    file: "cyanobacteria.glb",
    prompt:
      "Realistic cyanobacteria filament colony, microscopic view, chain of blue-green photosynthetic cells, detailed cell membranes, tiny pili, mucilage sheath, scientific 3D illustration, isolated, no base, no ground plane, high detail",
    negative:
      "cartoon, toy, low poly, single sphere, base, ground, text, watermark",
  },
  methanogen: {
    file: "methanogen.glb",
    prompt:
      "Realistic methanogenic archaea, microscopic single-celled extremophile, irregular spherical cell with S-layer, pili and archaella, scientific 3D illustration, isolated, no base, no ground plane, high detail",
    negative:
      "cartoon, toy, low poly, plant, base, ground, text, watermark",
  },
  eukaryote: {
    file: "eukaryote.glb",
    prompt:
      "Realistic eukaryotic cell cutaway, detailed nucleus with nucleolus, mitochondria, endoplasmic reticulum, Golgi apparatus, vacuoles, cilia on the membrane, scientific 3D illustration, isolated, no base, no ground plane, high detail",
    negative:
      "cartoon, toy, low poly, plant cell, base, ground, text, watermark",
  },
  tyrannosaurus: {
    file: "tyrannosaurus.glb",
    prompt:
      "Realistic Tyrannosaurus rex, full body, standing on two powerful hind legs in a neutral museum pose, massive skull with open mouth and teeth, tiny two-fingered forearms, long heavy tail, detailed scaly skin, scientifically accurate theropod anatomy, isolated, no base, no pedestal, no ground plane, high detail",
    negative:
      "cartoon, toy, low poly, extra legs, extra arms, multiple heads, distorted anatomy, base, pedestal, ground, text, watermark, blurry",
  },
  trilobite: {
    file: "trilobite.glb",
    prompt:
      "Realistic trilobite, full body dorsal view, segmented calcite exoskeleton, central glabella, compound eyes, pleural spines, many walking legs, antennae, scientifically accurate arthropod, isolated, no base, no ground plane, high detail",
    negative:
      "cartoon, toy, lobster, crab, scorpion, extra heads, base, ground, text, watermark",
  },
  human: {
    file: "homo-sapiens.glb",
    prompt:
      "Realistic anatomically correct human male, full body, standing neutral A-pose, detailed skin, short hair, plain modern clothing, scientific museum reconstruction, isolated, no base, no ground plane, high detail",
    negative:
      "cartoon, anime, extra limbs, deformed hands, base, pedestal, ground, text, watermark",
  },
  mammoth: {
    file: "mammoth.glb",
    prompt:
      "Realistic woolly mammoth, full body, side three-quarter view, long curved tusks, thick shaggy brown fur, domed head, trunk, column-like legs, scientifically accurate Ice Age proboscidean, isolated, no base, no ground plane, high detail",
    negative:
      "cartoon, toy, elephant without fur, extra trunks, multiple heads, base, ground, text, watermark",
  },
  dunkleosteus: {
    file: "dunkleosteus.glb",
    prompt:
      "Realistic Dunkleosteus, full body, side view, armored placoderm fish, bony head plates, sharp jaw plates, powerful tail, Devonian marine predator, detailed armor, isolated, no base, no ground plane, high detail",
    negative:
      "cartoon, toy, shark, whale, extra fins, base, ground, text, watermark",
  },
  archaeopteryx: {
    file: "archaeopteryx.glb",
    prompt:
      "Realistic Archaeopteryx, full body, side view, feathered dinosaur-bird, toothed beak, layered wing feathers, long feathered tail, clawed feet, scientifically accurate transitional fossil, isolated, no base, no ground plane, high detail",
    negative:
      "cartoon, toy, modern bird, extra wings, base, ground, text, watermark",
  },
  ichthyostega: {
    file: "ichthyostega.glb",
    quality: "standard",
    prompt:
      "Realistic Ichthyostega, early Devonian tetrapod, full body, four muscular limbs with toes, fish-like tail fin, robust ribcage, flat head, wet swamp, scientifically accurate transitional fossil, isolated, no base, no ground plane, high detail",
    negative:
      "cartoon, toy, fish without legs, extra limbs, multiple heads, base, ground, text, watermark",
  },
  "homo-erectus": {
    file: "homo-erectus.glb",
    quality: "standard",
    prompt:
      "Realistic Homo erectus male, full body, standing upright in a neutral A-pose, muscular build, early human face with brow ridge, simple loincloth, scientific museum reconstruction, isolated, no base, no ground plane, high detail",
    negative:
      "cartoon, anime, modern clothing, extra limbs, deformed hands, base, pedestal, ground, text, watermark",
  },
};

const id = process.argv[2];
const preset = PRESETS[id];
if (!preset) {
  console.error(`Unknown preset "${id}". Use one of: ${Object.keys(PRESETS).join(", ")}`);
  process.exit(1);
}

const envPath = path.join(process.cwd(), ".env.local");
const env = Object.fromEntries(
  (await readFile(envPath, "utf8"))
    .split(/\r?\n/)
    .filter((line) => line && !line.startsWith("#") && line.includes("="))
    .map((line) => {
      const i = line.indexOf("=");
      return [line.slice(0, i), line.slice(i + 1)];
    }),
);

const key = env.THREEDAI_API_KEY;
const base = env.THREEDAI_BASE_URL || "https://api.3daistudio.com";
if (!key) {
  console.error("THREEDAI_API_KEY is missing in .env.local");
  process.exit(1);
}

const headers = {
  Authorization: `Bearer ${key}`,
  "Content-Type": "application/json",
};

const quality = preset.quality ?? "detailed";
const faceLimit = quality === "detailed" ? 200000 : 120000;
console.log(`Submitting ${id} (Tripo 3.2, ${quality} geometry + texture)...`);
const submit = await fetch(`${base}/v1/3d-models/tripo/text-to-3d/3.2/`, {
  method: "POST",
  headers,
  body: JSON.stringify({
    prompt: preset.prompt,
    negative_prompt: preset.negative,
    texture: true,
    pbr: true,
    texture_quality: quality,
    geometry_quality: quality,
    face_limit: faceLimit,
    export_orientation: "-y",
  }),
});

if (!submit.ok) {
  console.error(`Submit failed: HTTP ${submit.status}`);
  console.error(await submit.text());
  process.exit(1);
}

const created = await submit.json();
const taskId = created.task_id;
console.log(`Task: ${taskId}`);

let status = null;
// 20 s between polls keeps us inside the 3 requests/minute account limit.
for (let attempt = 0; attempt < 40; attempt++) {
  await new Promise((resolve) => setTimeout(resolve, 20000));
  const res = await fetch(`${base}/v1/generation-request/${taskId}/status/`, {
    headers: { Authorization: `Bearer ${key}` },
  });
  if (!res.ok) {
    console.log(`Status HTTP ${res.status}`);
    continue;
  }
  status = await res.json();
  console.log(`${status.status}${typeof status.progress === "number" ? ` ${status.progress}%` : ""}`);
  if (status.status === "FINISHED" || status.status === "FAILED") break;
}

if (!status || status.status !== "FINISHED") {
  console.error("Generation did not finish:");
  console.error(JSON.stringify(status, null, 2));
  process.exit(1);
}

const model = (status.results || []).find((r) => r.asset_type === "3D_MODEL");
if (!model?.asset) {
  console.error("No 3D_MODEL asset in results:");
  console.error(JSON.stringify(status, null, 2));
  process.exit(1);
}

console.log(`Downloading ${model.asset}`);
const download = await fetch(model.asset);
if (!download.ok) {
  console.error(`Download failed: HTTP ${download.status}`);
  process.exit(1);
}
const buffer = Buffer.from(await download.arrayBuffer());
const outDir = path.join(process.cwd(), "public", "models");
await mkdir(outDir, { recursive: true });
const outFile = await uniqueModelPath(outDir, preset.file);
await writeFile(outFile, buffer);
console.log(`Saved ${outFile} (${(buffer.length / 1024 / 1024).toFixed(2)} MB)`);
