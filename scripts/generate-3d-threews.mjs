// Free three.ws draft text→3D. Usage: node scripts/generate-3d-threews.mjs human
import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { uniqueModelPath } from "./unique-model-path.mjs";

const PRESETS = {
  human: {
    file: "homo-sapiens-threews.glb",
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
const key = env.THREEWS_API_KEY;
if (!key) {
  console.error("THREEWS_API_KEY is missing in .env.local");
  process.exit(1);
}

const headers = {
  Authorization: `Bearer ${key}`,
  "Content-Type": "application/json",
};

console.log(`Submitting free three.ws draft for ${id}...`);
const submit = await fetch("https://three.ws/api/3d/generate", {
  method: "POST",
  headers,
  body: JSON.stringify({ prompt: preset.prompt, format: "glb" }),
});
const initial = await submit.json();
if (!submit.ok) {
  console.error(`Submit failed: HTTP ${submit.status}`);
  console.error(JSON.stringify(initial, null, 2));
  process.exit(1);
}

let result = initial;
console.log(`status: ${result.status}`);

if (result.status === "pending" && result.poll) {
  const pollUrl = new URL(result.poll, "https://three.ws").toString();
  for (let attempt = 0; attempt < 60; attempt++) {
    const delay = Math.max(3, Number(result.retryAfter) || 5);
    await new Promise((resolve) => setTimeout(resolve, delay * 1000));
    const poll = await fetch(pollUrl, {
      headers: { Authorization: `Bearer ${key}` },
    });
    result = await poll.json();
    console.log(`status: ${result.status}`);
    if (result.status !== "pending") break;
  }
}

if (result.status !== "done" || !result.glbUrl) {
  console.error("Generation did not finish:");
  console.error(JSON.stringify(result, null, 2));
  process.exit(1);
}

const download = await fetch(result.glbUrl);
if (!download.ok) {
  console.error(`Download failed: HTTP ${download.status}`);
  process.exit(1);
}
const buffer = Buffer.from(await download.arrayBuffer());
const outDir = path.join(process.cwd(), "public", "models");
await mkdir(outDir, { recursive: true });
const outFile = await uniqueModelPath(outDir, preset.file);
await writeFile(outFile, buffer);
console.log(
  `Saved ${outFile} (${(buffer.length / 1024 / 1024).toFixed(2)} MB)`,
);
