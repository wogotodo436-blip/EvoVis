"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Eye, Limb, shade } from "./shared";

interface AmphibianModelProps {
  color: string;
}

/**
 * Salamander-like early amphibian: stout body, broad flat head, tail,
 * and four splayed legs with distinct toes.
 */
export function AmphibianModel({ color }: AmphibianModelProps) {
  const rootRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (rootRef.current) {
      rootRef.current.position.y = Math.sin(t * 0.6) * 0.03;
      rootRef.current.rotation.y = Math.sin(t * 0.4) * 0.08;
    }
  });

  return (
    <group ref={rootRef}>
      {/* Body */}
      <mesh rotation={[0, 0, Math.PI / 2]} scale={[1.05, 0.6, 0.62]}>
        <capsuleGeometry args={[0.55, 1.5, 4, 16]} />
        <meshStandardMaterial color={color} roughness={0.65} />
      </mesh>

      {/* Belly */}
      <mesh rotation={[0, 0, Math.PI / 2]} position={[0, -0.18, 0]} scale={[0.9, 0.4, 0.4]}>
        <capsuleGeometry args={[0.5, 1.4, 4, 16]} />
        <meshStandardMaterial color={shade(color, 0.28)} roughness={0.7} />
      </mesh>

      {/* Head */}
      <mesh position={[1.15, 0.08, 0]} scale={[0.42, 0.3, 0.42]}>
        <sphereGeometry args={[1, 16, 14]} />
        <meshStandardMaterial color={color} roughness={0.6} />
      </mesh>

      {/* Eyes on top of the head */}
      <Eye position={[1.3, 0.32, 0.16]} scale={0.06} />
      <Eye position={[1.3, 0.32, -0.16]} scale={0.06} />

      {/* Tail */}
      <mesh position={[-1.35, 0.02, 0]} rotation={[0, 0, Math.PI / 2]} scale={[0.42, 0.16, 0.14]}>
        <coneGeometry args={[0.5, 1.6, 12]} />
        <meshStandardMaterial color={shade(color, -0.1)} roughness={0.7} />
      </mesh>

      {/* Legs */}
      {(
        [
          { from: [0.55, -0.35, 0.28] as [number, number, number], to: [0.95, -0.78, 0.42] as [number, number, number] },
          { from: [0.55, -0.35, -0.28] as [number, number, number], to: [0.95, -0.78, -0.42] as [number, number, number] },
          { from: [-0.5, -0.35, 0.28] as [number, number, number], to: [-0.9, -0.78, 0.42] as [number, number, number] },
          { from: [-0.5, -0.35, -0.28] as [number, number, number], to: [-0.9, -0.78, -0.42] as [number, number, number] },
        ]
      ).map((leg, i) => (
        <group key={`leg-${i}`}>
          <Limb
            from={leg.from}
            to={leg.to}
            radius={0.07}
            tipRadius={0.045}
            color={shade(color, -0.06)}
            roughness={0.7}
          />
          {/* Toes */}
          {[-1, 0, 1].map((t) => (
            <Limb
              key={t}
              from={leg.from}
              to={[
                leg.to[0] + t * 0.09,
                leg.to[1] - 0.05,
                leg.to[2] + t * 0.07,
              ] as [number, number, number]}
              radius={0.02}
              tipRadius={0.008}
              color={shade(color, -0.12)}
              roughness={0.8}
            />
          ))}
        </group>
      ))}

      {/* Back spots */}
      {[
        [0.2, 0.42, 0, 0.05],
        [-0.2, 0.4, 0.06, 0.04],
        [0.55, 0.38, -0.04, 0.04],
        [-0.55, 0.38, 0.04, 0.045],
      ].map(([x, y, z, s], i) => (
        <mesh key={`spot-${i}`} position={[x, y, z]} scale={[s, s * 0.5, s]}>
          <sphereGeometry args={[1, 10, 8]} />
          <meshStandardMaterial color="#1f2937" roughness={0.8} />
        </mesh>
      ))}
    </group>
  );
}
