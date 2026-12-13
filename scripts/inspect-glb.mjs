// Prints a quick structural summary of a GLB without external dependencies.
import { readFile } from "node:fs/promises";

const file = process.argv[2];
if (!file) {
  console.error("Usage: node scripts/inspect-glb.mjs public/models/model.glb");
  process.exit(1);
}

const buffer = await readFile(file);
const magic = buffer.readUInt32LE(0);
if (magic !== 0x46546c67) {
  console.error("Not a GLB file");
  process.exit(1);
}
const version = buffer.readUInt32LE(4);
const totalLength = buffer.readUInt32LE(8);
const jsonLength = buffer.readUInt32LE(12);
const jsonType = buffer.readUInt32LE(16);
if (jsonType !== 0x4e4f534a) {
  console.error("First chunk is not JSON");
  process.exit(1);
}
const gltf = JSON.parse(buffer.subarray(20, 20 + jsonLength).toString("utf8"));

let triangles = 0;
let vertices = 0;
const bounds = {
  min: [Infinity, Infinity, Infinity],
  max: [-Infinity, -Infinity, -Infinity],
};

for (const mesh of gltf.meshes ?? []) {
  for (const primitive of mesh.primitives ?? []) {
    const position = gltf.accessors?.[primitive.attributes?.POSITION];
    if (position?.min && position?.max) {
      for (let axis = 0; axis < 3; axis++) {
        bounds.min[axis] = Math.min(bounds.min[axis], position.min[axis]);
        bounds.max[axis] = Math.max(bounds.max[axis], position.max[axis]);
      }
      vertices += position.count ?? 0;
    }
    const indices = gltf.accessors?.[primitive.indices];
    if (indices?.count) triangles += Math.floor(indices.count / 3);
  }
}

const size = bounds.min[0] === Infinity
  ? null
  : bounds.max.map((value, i) => Number((value - bounds.min[i]).toFixed(3)));

console.log(JSON.stringify({
  file,
  version,
  bytes: totalLength,
  meshes: gltf.meshes?.length ?? 0,
  nodes: gltf.nodes?.length ?? 0,
  materials: gltf.materials?.length ?? 0,
  textures: gltf.textures?.length ?? 0,
  images: gltf.images?.length ?? 0,
  animations: gltf.animations?.length ?? 0,
  vertices,
  triangles,
  boundingBox: bounds.min[0] === Infinity ? null : { min: bounds.min, max: bounds.max, size },
  nodeTransforms: (gltf.nodes ?? []).map((node, index) => ({
    index,
    name: node.name,
    mesh: node.mesh,
    translation: node.translation,
    rotation: node.rotation,
    scale: node.scale,
  })),
}, null, 2));
