"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Limb, shade } from "./shared";

interface BacteriaModelProps {
  color: string;
}

/**
 * Bacillus-style rod: capsule body, translucent outer membrane, pili around
 * the surface and three trailing flagella that flex from their basal bodies.
 */
export function BacteriaModel({ color }: BacteriaModelProps) {
  const rootRef = useRef<THREE.Group>(null);
  const flagellaRefs = useRef<Array<THREE.Group | null>>([]);

  const flagellaCurves = useMemo(() => {
    return [0, 1, 2].map((index) => {
      const points: THREE.Vector3[] = [];
      for (let s = 0; s <= 14; s++) {
        const u = s / 14;
        points.push(
          new THREE.Vector3(
            -u * 1.3,
            Math.sin(u * Math.PI * 4 + index * 2.1) * 0.09,
            Math.cos(u * Math.PI * 4 + index * 2.1) * 0.09,
          ),
        );
      }
      return new THREE.CatmullRomCurve3(points);
    });
  }, []);

  // Pili distributed on rings around the rod; tiny tapered cylinders read as
  // fuzz without the cost of instancing.
  const pili = useMemo(() => {
    const result: Array<{ from: [number, number, number]; to: [number, number, number] }> = [];
    const count = 22;
    for (let i = 0; i < count; i++) {
      const x = -0.9 + (1.8 * i) / (count - 1);
      const angle = i * 2.42;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      result.push({
        from: [x, cos * 0.37, sin * 0.37],
        to: [x + Math.sin(i) * 0.03, cos * 0.56, sin * 0.56],
      });
    }
    return result;
  }, []);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (rootRef.current) {
      rootRef.current.rotation.y = t * 0.22;
      rootRef.current.rotation.z = Math.sin(t * 0.45) * 0.07;
      rootRef.current.position.y = Math.sin(t * 0.7) * 0.05;
    }
    flagellaRefs.current.forEach((g, i) => {
      if (!g) return;
      g.rotation.z = Math.sin(t * 3.1 + i * 2.4) * 0.24;
      g.rotation.y = Math.cos(t * 2.2 + i * 1.7) * 0.2;
    });
  });

  return (
    <group ref={rootRef}>
      {/* Body: capsule rotated so its long axis lies on X. */}
      <mesh rotation={[0, 0, Math.PI / 2]} scale={[1, 0.94, 0.94]}>
        <capsuleGeometry args={[0.38, 1.55, 8, 24]} />
        <meshStandardMaterial color={color} roughness={0.38} metalness={0.12} />
      </mesh>

      {/* Slightly inflated, very translucent envelope hints at the membrane. */}
      <mesh rotation={[0, 0, Math.PI / 2]} scale={[1, 1.02, 1.02]}>
        <capsuleGeometry args={[0.4, 1.58, 6, 24]} />
        <meshStandardMaterial
          color={shade(color, 0.18)}
          roughness={0.25}
          transparent
          opacity={0.18}
          depthWrite={false}
        />
      </mesh>

      {/* Nucleoid hint, just visible through the rod end. */}
      <mesh position={[0.15, 0, 0]} rotation={[0.4, 0.6, 0.3]} scale={[0.16, 0.6, 0.16]}>
        <torusKnotGeometry args={[0.25, 0.035, 48, 6, 2, 3]} />
        <meshStandardMaterial
          color="#a78bfa"
          emissive="#8b5cf6"
          emissiveIntensity={0.65}
          roughness={0.4}
        />
      </mesh>

      {pili.map((p, i) => (
        <Limb
          key={i}
          from={p.from}
          to={p.to}
          radius={0.014}
          tipRadius={0.005}
          color={shade(color, 0.28)}
          roughness={0.5}
          radialSegments={4}
        />
      ))}

      {flagellaCurves.map((curve, i) => (
        <group
          key={i}
          position={[-1.1, (i - 1) * 0.14, (i - 1) * 0.1]}
          ref={(el) => {
            flagellaRefs.current[i] = el;
          }}
        >
          <mesh>
            <tubeGeometry args={[curve, 28, 0.011, 5, false]} />
            <meshStandardMaterial
              color="#fbbf24"
              emissive="#f59e0b"
              emissiveIntensity={0.45}
              roughness={0.45}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}
