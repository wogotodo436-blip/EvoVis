"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface SpongeModelProps {
  color: string;
}

export function SpongeModel({ color }: SpongeModelProps) {
  const ref = useRef<THREE.Group>(null);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (ref.current) {
      ref.current.rotation.y = t * 0.05;
    }
  });

  return (
    <group ref={ref}>
      <mesh scale={[0.9, 0.7, 0.9]}>
        <sphereGeometry args={[1, 24, 18]} />
        <meshStandardMaterial color={color} roughness={0.8} />
      </mesh>
      {/* oscula (openings) */}
      {[0.4, -0.3, 0.2, -0.5].map((x, i) => (
        <mesh key={i} position={[x, 0.5 + (i % 2) * 0.2, (i - 1.5) * 0.4]} scale={[0.15, 0.25, 0.15]}>
          <cylinderGeometry args={[1, 0.6, 1, 12]} />
          <meshStandardMaterial color="#1f2937" />
        </mesh>
      ))}
      {/* surface pores */}
      {[...Array(8)].map((_, i) => (
        <mesh
          key={`pore-${i}`}
          position={[
            Math.cos(i * 0.8) * 0.75,
            Math.sin(i * 1.3) * 0.4,
            Math.sin(i * 0.8) * 0.75,
          ]}
          scale={0.06}
        >
          <sphereGeometry args={[1, 8, 8]} />
          <meshStandardMaterial color="#1f2937" />
        </mesh>
      ))}
    </group>
  );
}
