// Hyper3D Rodin Gen-2.5, cheapest 0.5-credit path. Usage:
// node scripts/generate-3d-rodin.mjs human
import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { uniqueModelPath } from "./unique-model-path.mjs";

const PRESETS = {
  human: {
    file: "homo-sapiens-rodin.glb",
    prompt:
      "Realistic anatomically correct human male, full body, neutral A-pose, detailed skin, short dark hair, plain modern clothing, scientific museum reconstruction, isolated, no base, no ground plane, high detail",
    taPose: true,
  },
  anomalocaris: {
    file: "anomalocaris-rodin.glb",
    prompt:
      "Realistic Anomalocaris canadensis, Cambrian radiodont, segmented body with lateral swimming flaps, stalked compound eyes, grasping frontal appendages, detailed exoskeleton, scientific museum reconstruction, isolated, no base, no ground plane",
  },
  dickinsonia: {
    file: "dickinsonia-rodin.glb",
    prompt:
      "Realistic Dickinsonia costata, flat oval Ediacaran organism, segmented ribbed body, soft tissue, resting on seafloor, scientific reconstruction, isolated, no base, no ground plane",
  },
  pikaia: {
    file: "pikaia-rodin.glb",
    prompt:
      "Realistic Pikaia gracilens, small Cambrian chordate, elongated eel-like body, notochord and segmented muscles, swimming, scientific reconstruction, isolated, no base, no ground plane",
  },
  tiktaalik: {
    file: "tiktaalik-rodin.glb",
    prompt:
      "Realistic Tiktaalik roseae, fishapod transitional fossil, flat crocodile-like head, scales, muscular fin-limbs, shallow water, scientific museum reconstruction, isolated, no base, no ground plane",
  },
  dimetrodon: {
    file: "dimetrodon-rodin.glb",
    prompt:
      "Realistic Dimetrodon grandis, sail-backed synapsid, quadrupedal, large dorsal sail, detailed scaly skin, sharp teeth, scientific museum reconstruction, isolated, no base, no ground plane",
  },
  stegosaurus: {
    file: "stegosaurus-rodin.glb",
    prompt:
      "Realistic Stegosaurus stenops, quadrupedal dinosaur with two rows of bony plates and a spiked tail, detailed skin, scientific museum reconstruction, isolated, no base, no ground plane",
  },
  triceratops: {
    file: "triceratops-rodin.glb",
    prompt:
      "Realistic Triceratops horridus, quadrupedal ceratopsian with three horns and a large bony frill, detailed skin, scientific museum reconstruction, isolated, no base, no ground plane",
  },
  basilosaurus: {
    file: "basilosaurus-rodin.glb",
    prompt:
      "Realistic Basilosaurus cetoides, elongated early whale, serpentine body, tiny hind limbs, aquatic, detailed skin, scientific museum reconstruction, isolated, no base, no ground plane",
  },
  megalodon: {
    file: "megalodon-rodin.glb",
    prompt:
      "Realistic Otodus megalodon shark, massive great white-like body, serrated teeth, gill slits, detailed skin, swimming, scientific museum reconstruction, isolated, no base, no ground plane",
  },
  australopithecus: {
    file: "australopithecus-rodin.glb",
    prompt:
      "Realistic Australopithecus afarensis male, bipedal hominin, ape-like face, prognathic jaw, hairy body, standing upright, scientific museum reconstruction, isolated, no base, no ground plane",
    taPose: true,
  },
  lystrosaurus: {
    file: "lystrosaurus-rodin.glb",
    prompt:
      "Realistic Lystrosaurus, barrel-shaped dicynodont synapsid, beak and tusks, quadrupedal, Permian-Triassic survivor, detailed leathery skin, scientific museum reconstruction, isolated, no base, no ground plane",
  },
  coelophysis: {
    file: "coelophysis-rodin.glb",
    prompt:
      "Realistic Coelophysis bauri, slender early theropod dinosaur, bipedal, long tail, small head, Late Triassic, detailed scales, scientific museum reconstruction, isolated, no base, no ground plane",
  },
  smilodon: {
    file: "smilodon-rodin.glb",
    prompt:
      "Realistic Smilodon fatalis, saber-toothed cat, long upper canine teeth, robust forelimbs, muscular body, tawny fur, Pleistocene predator, scientific museum reconstruction, isolated, no base, no ground plane",
  },
  uintatherium: {
    file: "uintatherium-rodin.glb",
    prompt:
      "Realistic Uintatherium anceps, large Eocene herbivore, three pairs of bony knobs on the skull, saber-like upper canines, massive barrel body, detailed skin, scientific museum reconstruction, isolated, no base, no ground plane",
  },
  paraceratherium: {
    file: "paraceratherium-rodin.glb",
    prompt:
      "Realistic Paraceratherium transouralicum, giant hornless rhinoceros, full body, clear side view, standing on flat ground, four sturdy column-like legs fully visible and clearly separated, long neck, small head, massive barrel body, short tail, detailed wrinkled skin, scientific museum reconstruction, isolated, no base, no ground plane",
  },
  plesiadapis: {
    file: "plesiadapis-rodin.glb",
    prompt:
      "Realistic Plesiadapis, small early primate, squirrel-like body, long bushy tail, grasping hands, Paleocene forests, detailed fur, scientific museum reconstruction, isolated, no base, no ground plane",
  },
  neanderthal: {
    file: "neanderthal-rodin.glb",
    prompt:
      "Realistic Neanderthal male, robust build, large nose, heavy brow ridge, muscular body, simple fur clothing, standing upright, scientific museum reconstruction, isolated, no base, no ground plane",
    taPose: true,
  },
  arthropleura: {
    file: "arthropleura-rodin.glb",
    prompt:
      "Realistic Arthropleura, giant millipede-like arthropod, long segmented armored body, dozens of legs, Carboniferous coal forest, detailed exoskeleton, scientific museum reconstruction, isolated, no base, no ground plane",
  },
  meganeura: {
    file: "meganeura-rodin.glb",
    prompt:
      "Realistic Meganeura monyi, giant Carboniferous dragonfly, four membranous wings with detailed venation, long segmented abdomen, large compound eyes, scientific museum reconstruction, isolated, no base, no ground plane",
  },
  "jawless-fish": {
    file: "jawless-fish-rodin.glb",
    prompt:
      "Realistic jawless ostracoderm fish, armored head shield, no jaws, elongated body, small fins, Devonian marine animal, detailed bony plates, scientific museum reconstruction, isolated, no base, no ground plane",
  },
  sponge: {
    file: "sponge-rodin.glb",
    prompt:
      "Realistic marine sponge, Porifera, tubular body with pores and osculum, textured surface, filter feeder, scientific museum reconstruction, isolated, no base, no ground plane",
  },
  jellyfish: {
    file: "jellyfish-rodin.glb",
    prompt:
      "Realistic jellyfish, cnidarian medusa, translucent bell, trailing tentacles and oral arms, detailed texture, scientific museum reconstruction, isolated, no base, no ground plane",
  },
  choanoflagellate: {
    file: "choanoflagellate-rodin.glb",
    prompt:
      "Realistic choanoflagellate, single-celled protist, spherical cell body with collar of microvilli and single flagellum, microscopic scientific reconstruction, isolated, no base, no ground plane",
  },
  prototaxites: {
    file: "prototaxites-rodin.glb",
    prompt:
      "Realistic Prototaxites, giant Devonian fungus, tall trunk-like fruiting body with fibrous texture, early land landscape, scientific museum reconstruction, isolated, no base, no ground plane",
  },
  cooksonia: {
    file: "cooksonia-rodin.glb",
    prompt:
      "Realistic Cooksonia, early vascular land plant, thin branching green stems ending in round sporangia, small primitive plant, scientific museum reconstruction, isolated, no base, no ground plane",
  },
  ginkgo: {
    file: "ginkgo-rodin.glb",
    prompt:
      "Realistic Ginkgo biloba tree, full tree with trunk, branches and fan-shaped green leaves, living fossil, scientific museum reconstruction, isolated, no base, no ground plane",
  },
  stromatolite: {
    file: "stromatolite-rodin.glb",
    prompt:
      "Realistic stromatolite, layered domed microbial carbonate structure, concentric sediment layers, ancient shallow seafloor, scientific museum reconstruction, isolated, no base, no ground plane",
  },
  luca: {
    file: "luca-rodin.glb",
    prompt:
      "Realistic LUCA, last universal common ancestor, simple prokaryotic cell with irregular membrane, ribosomes and RNA strands visible in a cutaway, hydrothermal vent environment, microscopic scientific reconstruction, isolated, no base, no ground plane",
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
const key = env.RODIN_API_KEY;
if (!key) {
  console.error("RODIN_API_KEY is missing in .env.local");
  process.exit(1);
}

const auth = { Authorization: `Bearer ${key}` };
const base = "https://api.hyper3d.com/api/v2";

async function submit(tier) {
  const form = new FormData();
  form.append("prompt", preset.prompt);
  form.append("tier", tier);
  form.append("mesh_mode", "Raw");
  form.append("quality_override", "200000");
  form.append("material", "PBR");
  form.append("geometry_file_format", "glb");
  if (preset.taPose) form.append("TAPose", "true");

  console.log(`Submitting Rodin ${tier} (0.5 credits)...`);
  const res = await fetch(`${base}/rodin`, {
    method: "POST",
    headers: auth,
    body: form,
  });
  const data = await res.json();
  console.log(JSON.stringify(data).slice(0, 1000));
  return { res, data };
}

let { res, data } = await submit("Gen-2.5-Low");
if (
  data.error === "API_SUBSCRIPTION_PLAN_TOO_LOW" ||
  data.error === "API_NO_ACTIVE_SUBSCRIPTION"
) {
  console.log("Low tier unavailable, falling back to Gen-2.5-Extreme-Low...");
  ({ res, data } = await submit("Gen-2.5-Extreme-Low"));
}
if (!res.ok || data.error || !data.uuid) {
  console.error("Rodin submission failed");
  process.exit(1);
}

const taskUuid = data.uuid;
const subscriptionKey = data.jobs?.subscription_key;
if (!subscriptionKey) {
  console.error("No subscription_key in response");
  process.exit(1);
}
console.log(`Task ${taskUuid}, consumed ${data.consumed ?? "?"} credits`);

let jobs = [];
for (let attempt = 0; attempt < 80; attempt++) {
  const delay = Math.min(5000 + attempt * 1000, 15000);
  await new Promise((resolve) => setTimeout(resolve, delay));
  const statusRes = await fetch(`${base}/status`, {
    method: "POST",
    headers: { ...auth, "Content-Type": "application/json" },
    body: JSON.stringify({ subscription_key: subscriptionKey }),
  });
  const status = await statusRes.json();
  jobs = status.jobs ?? [];
  console.log(jobs.map((job) => job.status).join(", ") || status.error || "?");
  if (jobs.some((job) => job.status === "Failed")) {
    console.error(JSON.stringify(status, null, 2));
    process.exit(1);
  }
  if (jobs.length > 0 && jobs.every((job) => job.status === "Done")) break;
}

if (!jobs.length || !jobs.every((job) => job.status === "Done")) {
  console.error("Generation did not finish in time");
  process.exit(1);
}

const downloadRes = await fetch(`${base}/download`, {
  method: "POST",
  headers: { ...auth, "Content-Type": "application/json" },
  body: JSON.stringify({ task_uuid: taskUuid }),
});
const downloadData = await downloadRes.json();
console.log(JSON.stringify(downloadData).slice(0, 1500));

function findGlb(value, out = []) {
  if (typeof value === "string") {
    if (/^https?:\/\/.+\.glb(?:\?.*)?$/i.test(value)) out.push(value);
  } else if (Array.isArray(value)) {
    value.forEach((item) => findGlb(item, out));
  } else if (value && typeof value === "object") {
    Object.values(value).forEach((item) => findGlb(item, out));
  }
  return out;
}

const glbs = findGlb(downloadData);
if (glbs.length === 0) {
  console.error("No GLB in download response");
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
const outFile = await uniqueModelPath(outDir, preset.file);
await writeFile(outFile, buffer);
console.log(`Saved ${outFile} (${(buffer.length / 1024 / 1024).toFixed(2)} MB)`);
