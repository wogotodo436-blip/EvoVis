"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Eye, Fin, Limb, shade } from "./shared";

interface InsectModelProps {
  color: string;
}

/**
 * Dragonfly-like insect (Meganeura style): segmented abdomen, thorax,
 * huge faceted eyes and four membranous wings that beat gently.
 */
export function InsectModel({ color }: InsectModelProps) {
  const rootRef = useRef<THREE.Group>(null);
  const wingRefs = useRef<Array<THREE.Group | null>>([]);

  const wingShape = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.quadraticCurveTo(0.15, 0.55, 0.55, 0.62);
    shape.quadraticCurveTo(0.95, 0.58, 1.25, 0.2);
    shape.quadraticCurveTo(0.85, 0.3, 0.4, 0.24);
    shape.quadraticCurveTo(0.15, 0.2, 0, 0);
    return shape;
  }, []);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (rootRef.current) {
      rootRef.current.position.y = Math.sin(t * 0.8) * 0.06;
      rootRef.current.rotation.y = t * 0.14;
    }
    wingRefs.current.forEach((g, i) => {
      if (!g) return;
      const beat = Math.sin(t * 9 + i * 1.1) * 0.38;
      // Wings on the right side rotate the other way.
      g.rotation.z = i < 2 ? beat : -beat;
    });
  });

  return (
    <group ref={rootRef}>
      {/* Abdomen: segmented tapered tail */}
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <mesh
          key={`seg-${i}`}
          position={[-0.55 - i * 0.2, 0, 0]}
          scale={[0.16 - i * 0.015, 0.18 - i * 0.016, 0.14 - i * 0.012]}
        >
          <sphereGeometry args={[1, 12, 10]} />
          <meshStandardMaterial color={shade(color, -0.08)} roughness={0.45} />
        </mesh>
      ))}

      {/* Thorax */}
      <mesh position={[-0.05, 0.02, 0]} scale={[0.3, 0.3, 0.26]}>
        <sphereGeometry args={[1, 16, 12]} />
        <meshStandardMaterial color={color} roughness={0.4} />
      </mesh>

      {/* Head */}
      <mesh position={[0.38, 0.05, 0]} scale={[0.26, 0.24, 0.26]}>
        <sphereGeometry args={[1, 16, 12]} />
        <meshStandardMaterial color={shade(color, 0.08)} roughness={0.4} />
      </mesh>

      {/* Compound eyes */}
      <Eye position={[0.48, 0.16, 0.14]} scale={0.085} faceted />
      <Eye position={[0.48, 0.16, -0.14]} scale={0.085} faceted />

      {/* Wings: groups pivot at the thorax */}
      {(
        [
          { pos: [0.08, 0.22, 0.14] as [number, number, number], phase: 0 },
          { pos: [-0.12, 0.22, 0.14] as [number, number, number], phase: 0.8 },
          { pos: [0.08, 0.22, -0.14] as [number, number, number], phase: 0 },
          { pos: [-0.12, 0.22, -0.14] as [number, number, number], phase: 0.8 },
        ]
      ).map((w, i) => (
        <group
          key={`wing-${i}`}
          position={w.pos}
          rotation={[0, 0, i < 2 ? -0.25 : 0.25]}
          ref={(el) => {
            wingRefs.current[i] = el;
          }}
        >
          <Fin
            shape={wingShape}
            depth={0.008}
            color={shade(color, 0.3)}
            opacity={0.75}
            position={[0.55, 0, 0]}
            rotation={[0, 0, i < 2 ? -0.35 : 0.35]}
          />
        </group>
      ))}

      {/* Legs */}
      {[
        [0.05, -0.18, 0.16, 0.5, 0.8],
        [-0.12, -0.18, 0.16, 0.45, 0.7],
        [-0.28, -0.18, 0.14, 0.4, 0.6],
        [0.05, -0.18, -0.16, -0.5, -0.8],
        [-0.12, -0.18, -0.16, -0.45, -0.7],
        [-0.28, -0.18, -0.14, -0.4, -0.6],
      ].map(([x, y, z, dx, dz], i) => (
        <Limb
          key={`leg-${i}`}
          from={[x, y, z]}
          to={[x + dx, y - 0.16, z + dz]}
          radius={0.012}
          tipRadius={0.004}
          color="#0b0f19"
          roughness={0.6}
        />
      ))}
    </group>
  );
}
