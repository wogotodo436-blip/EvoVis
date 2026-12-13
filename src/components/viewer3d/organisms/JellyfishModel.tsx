"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { shade } from "./shared";

interface JellyfishModelProps {
  color: string;
}

/**
 * Translucent bell with pulsing margin and four trailing tentacles that
 * each curl along a Catmull-Rom curve whose phase animates.
 */
export function JellyfishModel({ color }: JellyfishModelProps) {
  const rootRef = useRef<THREE.Group>(null);
  const bellRef = useRef<THREE.Mesh>(null);
  const tentacleRefs = useRef<Array<THREE.Group | null>>([]);

  const tentacleCurves = useMemo(() => {
    return [0, 1, 2, 3].map((index) => {
      const points: THREE.Vector3[] = [];
      for (let s = 0; s <= 16; s++) {
        const u = s / 16;
        const spiral = u * Math.PI * 2.6;
        points.push(
          new THREE.Vector3(
            Math.sin(spiral + index * 1.6) * 0.22 * u,
            -u * 1.6,
            Math.cos(spiral + index * 1.6) * 0.22 * u,
          ),
        );
      }
      return new THREE.CatmullRomCurve3(points);
    });
  }, []);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (rootRef.current) {
      rootRef.current.position.y = Math.sin(t * 0.55) * 0.08;
      rootRef.current.rotation.y = t * 0.08;
    }
    if (bellRef.current) {
      const pulse = 1 + Math.sin(t * 1.8) * 0.05;
      bellRef.current.scale.set(pulse, 1 + Math.sin(t * 1.8 + 0.6) * 0.04, pulse);
    }
    tentacleRefs.current.forEach((g, i) => {
      if (!g) return;
      g.rotation.x = Math.sin(t * 1.5 + i * 1.9) * 0.12;
      g.rotation.z = Math.cos(t * 1.2 + i * 1.3) * 0.12;
    });
  });

  return (
    <group ref={rootRef}>
      {/* Bell */}
      <group position={[0, 0.8, 0]}>
        <mesh ref={bellRef}>
          <sphereGeometry args={[0.85, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
          <meshStandardMaterial
            color={shade(color, 0.15)}
            roughness={0.15}
            transparent
            opacity={0.55}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>

        {/* Inner pulsing lights */}
        <mesh position={[0, -0.28, 0]} scale={[0.4, 0.4, 0.4]}>
          <sphereGeometry args={[0.5, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
          <meshStandardMaterial
            color="#a5f3fc"
            emissive="#22d3ee"
            emissiveIntensity={1.4}
            transparent
            opacity={0.6}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>

        {/* Frilled oral arms under the bell */}
        {[0, 1, 2, 3].map((i) => (
          <mesh
            key={`arm-${i}`}
            position={[
              Math.cos((i / 4) * Math.PI * 2) * 0.34,
              -0.62,
              Math.sin((i / 4) * Math.PI * 2) * 0.34,
            ]}
            rotation={[0, 0, (i / 4) * Math.PI * 2]}
            scale={[0.5, 1.5, 0.5]}
          >
            <sphereGeometry args={[0.16, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
            <meshStandardMaterial
              color={shade(color, 0.05)}
              transparent
              opacity={0.7}
              side={THREE.DoubleSide}
              roughness={0.4}
            />
          </mesh>
        ))}
      </group>

      {/* Tentacles */}
      {tentacleCurves.map((curve, i) => (
        <group
          key={i}
          position={[
            Math.cos((i / 4) * Math.PI * 2) * 0.42,
            0.15,
            Math.sin((i / 4) * Math.PI * 2) * 0.42,
          ]}
          ref={(el) => {
            tentacleRefs.current[i] = el;
          }}
        >
          <mesh>
            <tubeGeometry args={[curve, 24, 0.02, 5, false]} />
            <meshStandardMaterial
              color={shade(color, 0.1)}
              transparent
              opacity={0.75}
              roughness={0.3}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}
