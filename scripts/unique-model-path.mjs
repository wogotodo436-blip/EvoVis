import { access } from "node:fs/promises";
import path from "node:path";

/**
 * Never overwrite an existing model: if `name.glb` exists, return
 * `name-v2.glb`, then `name-v3.glb`, and so on. Every generation is kept so
 * the viewer can expose an Old/New switch instead of losing the previous mesh.
 */
export async function uniqueModelPath(outDir, fileName) {
  const extension = path.extname(fileName);
  const base = path.basename(fileName, extension);
  let candidate = path.join(outDir, fileName);
  let version = 2;

  for (;;) {
    try {
      await access(candidate);
    } catch {
      return candidate;
    }
    candidate = path.join(outDir, `${base}-v${version}${extension}`);
    version += 1;
  }
}
