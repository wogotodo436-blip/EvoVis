"use client";

import { useMemo } from "react";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";

interface ModelFromUrlProps {
  url: string;
  rotation?: [number, number, number];
}

/**
 * Loads a real GLB (for example an AI-generated Tripo/Meshy/TRELLIS asset),
 * fits it to the chamber, centres it on X/Z and stands it on the stage floor.
 * The scene is cloned so several viewers can share the cached glTF.
 */
export function ModelFromUrl({ url, rotation }: ModelFromUrlProps) {
  const { scene } = useGLTF(url);

  const model = useMemo(() => {
    const clone = scene.clone(true);

    if (rotation) {
      clone.rotation.set(rotation[0], rotation[1], rotation[2]);
    }
    clone.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    const maxDimension = Math.max(size.x, size.y, size.z) || 1;
    // Fill the chamber: fit the longest axis to roughly 3 world units.
    clone.scale.multiplyScalar(3 / maxDimension);
    clone.updateMatrixWorld(true);

    // Re-measure after scaling, then centre X/Z and put the lowest point on
    // the specimen pad (procedural models stand around y = -1.35).
    const scaledBox = new THREE.Box3().setFromObject(clone);
    const center = scaledBox.getCenter(new THREE.Vector3());
    clone.position.x -= center.x;
    clone.position.z -= center.z;
    clone.position.y -= scaledBox.min.y + 1.35;

    clone.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });

    return clone;
  }, [scene, rotation]);

  return <primitive object={model} />;
}
