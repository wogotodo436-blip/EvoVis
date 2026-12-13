// FlyMy.AI Tripo H3.1 text→3D. Usage: node scripts/generate-3d-flymy.mjs human
import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";

const PRESETS = {
  human: {
    file: "homo-sapiens-flymy.glb",
    prompt:
      "Realistic anatomically correct human male, full body, standing in a neutral A-pose, detailed skin, short dark hair, plain modern clothing, scientific museum reconstruction, isolated, no base, no ground plane, high detail",
  },
};

const id = process.argv[2] ?? "human";
const preset = PRESETS[id];
if (!preset) {
  console.error(`Unknown preset "${id}". Use: ${Object.keys(PRESETS).join(", ")}`);
  process.exit(1);
}

const env = Object.fromEntries(
  (await readFile(path.join(process.cwd(), ".env.local"), "utf8"))
    .split(/\r?\n/)
    .filter((line) => line && !line.startsWith("#") && line.includes("="))
    .map((line) => {
      const i = line.indexOf("=");
      return [line.slice(0, i), line.slice(i + 1)];
    }),
);
const key = env.FLYMY_API_KEY;
if (!key) {
  console.error("FLYMY_API_KEY is missing in .env.local");
  process.exit(1);
}

const endpoint =
  "https://api.flymy.ai/api/v1/flymyai/tripo-h3_1-text-to-3d/predict/async/";
const headers = { "X-API-KEY": key };

const form = new FormData();
form.append("prompt", preset.prompt);
form.append("texture", "true");
form.append("pbr", "true");
form.append("texture_quality", "detailed");
form.append("geometry_quality", "detailed");
form.append("face_limit", "200000");

console.log(`Submitting FlyMy Tripo H3.1 for ${id}...`);
const submit = await fetch(endpoint, { method: "POST", headers, body: form });
const created = await submit.json();
if (!submit.ok) {
  console.error(`Submit failed: HTTP ${submit.status}`);
  console.error(JSON.stringify(created, null, 2));
  process.exit(1);
}
console.log(JSON.stringify(created));

const predictionId =
  created.prediction_id ?? created.request_id ?? created.id ?? created.data?.prediction_id;
if (!predictionId) {
  console.error("No prediction_id in response");
  process.exit(1);
}

const resultUrl =
  "https://api.flymy.ai/api/v1/flymyai/tripo-h3_1-text-to-3d/predict/async/result/?request_id=" +
  encodeURIComponent(predictionId);

function findGlb(value, out = []) {
  if (typeof value === "string") {
    if (/^https?:\/\/.+\.glb(?:\?.*)?$/i.test(value)) out.push(value);
  } else if (Array.isArray(value)) {
    for (const item of value) findGlb(item, out);
  } else if (value && typeof value === "object") {
    for (const item of Object.values(value)) findGlb(item, out);
  }
  return out;
}

let result = null;
for (let attempt = 0; attempt < 80; attempt++) {
  await new Promise((resolve) => setTimeout(resolve, 5000));
  const res = await fetch(resultUrl, { headers });
  result = await res.json();
  const glbs = findGlb(result);
  console.log(`status: ${result.status ?? result.output_data?.status ?? "?"} · glb: ${glbs.length}`);
  if (glbs.length > 0) break;
  if (result.status === "failed" || result.status === "error") break;
}

const glbs = findGlb(result);
if (glbs.length === 0) {
  console.error("No GLB found in result:");
  console.error(JSON.stringify(result, null, 2).slice(0, 4000));
  process.exit(1);
}

const download = await fetch(glbs[0]);
if (!download.ok) {
  console.error(`Download failed: HTTP ${download.status}`);
  process.exit(1);
}
const buffer = Buffer.from(await download.arrayBuffer());
const outDir = path.join(process.cwd(), "public", "models");
await mkdir(outDir, { recursive: true });
const outFile = path.join(outDir, preset.file);
await writeFile(outFile, buffer);
console.log(`Saved ${outFile} (${(buffer.length / 1024 / 1024).toFixed(2)} MB)`);
