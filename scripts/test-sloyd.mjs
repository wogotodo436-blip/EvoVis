// One cheap Sloyd geometry-only text→3D job, to verify the key pair and credits.
import { readFile, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

const env = Object.fromEntries(
  (await readFile(path.join(process.cwd(), ".env.local"), "utf8"))
    .split(/\r?\n/)
    .filter((line) => line && !line.startsWith("#") && line.includes("="))
    .map((line) => {
      const i = line.indexOf("=");
      return [line.slice(0, i), line.slice(i + 1)];
    }),
);

const headers = {
  "Content-Type": "application/json",
  "x-client-id": env.SLOYD_CLIENT_ID,
  "x-client-secret": env.SLOYD_CLIENT_SECRET,
};

const submit = await fetch("https://api.sloyd.ai/api/jobs/text-to-3d", {
  method: "POST",
  headers,
  body: JSON.stringify({
    prompt: "a small ceramic robot figurine",
    targetFaceCount: 5000,
    textureResolution: "none",
    topology: "triangles",
  }),
});

const createdText = await submit.text();
console.log(`submit HTTP ${submit.status}`);
console.log(createdText.slice(0, 1000));

if (!submit.ok) process.exit(1);
const created = JSON.parse(createdText);
const jobId = created.jobId ?? created.job_id ?? created.id;
if (!jobId) {
  console.error("No job id in response");
  process.exit(1);
}

let job = null;
for (let attempt = 0; attempt < 80; attempt++) {
  await new Promise((resolve) => setTimeout(resolve, 5000));
  const res = await fetch(`https://api.sloyd.ai/api/jobs/${jobId}`, { headers });
  const text = await res.text();
  try {
    job = JSON.parse(text);
  } catch {
    console.log(`poll HTTP ${res.status}: ${text.slice(0, 200)}`);
    continue;
  }
  console.log(`status: ${job.status ?? job.state ?? "?"}`);
  if (["success", "error", "failed", "cancelled"].includes(job.status ?? job.state)) break;
}

if (!job || !["success"].includes(job.status ?? job.state)) {
  console.error(JSON.stringify(job, null, 2).slice(0, 2000));
  process.exit(1);
}

const glbUrl =
  job.result?.glb ??
  job.result?.url ??
  job.glbUrl ??
  `https://storage.googleapis.com/ai-services-quality/jobs/${jobId}.glb`;
console.log(`download ${glbUrl}`);
const download = await fetch(glbUrl);
if (!download.ok) {
  console.error(`download HTTP ${download.status}`);
  process.exit(1);
}
const buffer = Buffer.from(await download.arrayBuffer());
const outFile = path.join(os.tmpdir(), "sloyd-test.glb");
await writeFile(outFile, buffer);
console.log(`saved ${outFile} (${(buffer.length / 1024 / 1024).toFixed(2)} MB)`);
