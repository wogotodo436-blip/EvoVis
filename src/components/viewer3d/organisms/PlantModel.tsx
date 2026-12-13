"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Limb, shade } from "./shared";

interface PlantModelProps {
  color: string;
}

/**
 * Early vascular land plant (Cooksonia-style): a slender stem that
 * branches dichotomously and ends in sporangia capsules. A second,
 * smaller plant and a hummock of ground complete the scene.
 */
export function PlantModel({ color }: PlantModelProps) {
  const rootRef = useRef<THREE.Group>(null);
  const stemRefs = useRef<Array<THREE.Group | null>>([]);

  const branches = useMemo(
    () =>
      [
        { from: [0, -0.9, 0] as [number, number, number], to: [0.05, 0.05, 0] as [number, number, number], r: 0.045 },
        { from: [0.05, 0.05, 0] as [number, number, number], to: [0.28, 0.62, 0.08] as [number, number, number], r: 0.028 },
        { from: [0.05, 0.05, 0] as [number, number, number], to: [-0.24, 0.58, -0.05] as [number, number, number], r: 0.028 },
        { from: [0.28, 0.62, 0.08] as [number, number, number], to: [0.48, 0.98, 0.14] as [number, number, number], r: 0.018 },
        { from: [0.28, 0.62, 0.08] as [number, number, number], to: [0.18, 0.96, 0.26] as [number, number, number], r: 0.018 },
        { from: [-0.24, 0.58, -0.05] as [number, number, number], to: [-0.44, 0.94, -0.12] as [number, number, number], r: 0.018 },
        { from: [-0.24, 0.58, -0.05] as [number, number, number], to: [-0.12, 0.95, -0.24] as [number, number, number], r: 0.018 },
      ],
    [],
  );

  const sporangia = useMemo(
    () =>
      [
        [0.48, 0.98, 0.14, 0.075],
        [0.18, 0.96, 0.26, 0.07],
        [-0.44, 0.94, -0.12, 0.07],
        [-0.12, 0.95, -0.24, 0.075],
      ] as Array<[number, number, number, number]>,
    [],
  );

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (rootRef.current) {
      rootRef.current.position.y = Math.sin(t * 0.6) * 0.02;
      rootRef.current.rotation.y = Math.sin(t * 0.3) * 0.05;
    }
    stemRefs.current.forEach((g, i) => {
      if (!g) return;
      g.rotation.z = Math.sin(t * 0.9 + i * 1.4) * 0.012;
      g.rotation.x = Math.cos(t * 0.7 + i * 0.9) * 0.01;
    });
  });

  return (
    <group ref={rootRef}>
      {/* Ground hummock */}
      <mesh position={[0, -1.06, 0]} scale={[0.8, 0.16, 0.8]}>
        <sphereGeometry args={[1, 24, 12]} />
        <meshStandardMaterial color="#14261b" roughness={0.95} />
      </mesh>

      {/* Main stem + branches */}
      {branches.map((b, i) => (
        <group
          key={i}
          ref={(el) => {
            stemRefs.current[i] = el;
          }}
        >
          <Limb
            from={b.from}
            to={b.to}
            radius={b.r}
            tipRadius={b.r * 0.7}
            color={i === 0 ? shade(color, -0.06) : color}
            roughness={0.55}
          />
        </group>
      ))}

      {/* Sporangia: golden capsules at the branch tips */}
      {sporangia.map(([x, y, z, s], i) => (
        <mesh key={`spore-${i}`} position={[x, y, z]} scale={[s, s * 1.25, s]}>
          <sphereGeometry args={[1, 12, 10]} />
          <meshStandardMaterial
            color="#fbbf24"
            emissive="#f59e0b"
            emissiveIntensity={0.35}
            roughness={0.4}
          />
        </mesh>
      ))}

      {/* Small companion plant */}
      <group position={[-0.62, -1.02, 0.3]} scale={0.55}>
        <Limb
          from={[0, 0, 0]}
          to={[0.15, 0.6, 0.05]}
          radius={0.04}
          tipRadius={0.028}
          color={shade(color, 0.05)}
        />
        <Limb
          from={[0.15, 0.6, 0.05]}
          to={[-0.08, 1.0, -0.08]}
          radius={0.026}
          tipRadius={0.018}
          color={color}
        />
        {[
          [-0.08, 1.0, -0.08, 0.075],
          [0.28, 0.86, 0.1, 0.065],
        ].map(([x, y, z, s], i) => (
          <mesh key={`c-${i}`} position={[x, y, z]} scale={[s, s * 1.2, s]}>
            <sphereGeometry args={[1, 10, 8]} />
            <meshStandardMaterial color="#fbbf24" roughness={0.4} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
