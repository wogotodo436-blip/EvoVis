"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Limb, shade } from "./shared";

interface ArchaeaModelProps {
  color: string;
}

/**
 * Extremophile archaeon: lumpy displaced sphere with a thick S-layer, radial
 * pili and two archaella (the archaeal analogue of flagella). The irregular
 * silhouette distinguishes it from the smooth bacterial rod.
 */
export function ArchaeaModel({ color }: ArchaeaModelProps) {
  const rootRef = useRef<THREE.Group>(null);
  const archaellaRefs = useRef<Array<THREE.Group | null>>([]);

  const bodyGeometry = useMemo(() => {
    const geo = new THREE.IcosahedronGeometry(0.92, 3);
    const pos = geo.getAttribute("position") as THREE.BufferAttribute;
    const v = new THREE.Vector3();

    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      // Low-frequency sinusoidal displacement = organic, slightly collapsed
      // membrane without needing a noise texture or extra dependency.
      const lump =
        1 +
        0.075 * Math.sin(v.x * 4.1 + v.y * 2.3) +
        0.045 * Math.cos(v.z * 5.2 - v.x * 3.4);
      v.multiplyScalar(lump);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    geo.computeVertexNormals();
    return geo;
  }, []);

  const pili = useMemo(() => {
    const result: Array<{ from: [number, number, number]; to: [number, number, number] }> = [];
    const count = 18;
    for (let i = 0; i < count; i++) {
      // Fibonacci sphere gives even coverage of the membrane.
      const y = 1 - (2 * (i + 0.5)) / count;
      const radius = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const dx = Math.cos(theta) * radius;
      const dz = Math.sin(theta) * radius;
      result.push({
        from: [dx * 0.96, y * 0.96, dz * 0.96],
        to: [dx * 1.18, y * 1.18, dz * 1.18],
      });
    }
    return result;
  }, []);

  const archaellaCurves = useMemo(() => {
    return [0, 1].map((index) => {
      const points: THREE.Vector3[] = [];
      for (let s = 0; s <= 16; s++) {
        const u = s / 16;
        points.push(
          new THREE.Vector3(
            Math.sin(u * Math.PI * 2.4 + index * 1.7) * 0.16 + u * 0.22,
            u * 1.15,
            Math.cos(u * Math.PI * 2.4 + index * 1.7) * 0.16,
          ),
        );
      }
      return new THREE.CatmullRomCurve3(points);
    });
  }, []);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (rootRef.current) {
      rootRef.current.rotation.y = t * 0.16;
      rootRef.current.rotation.x = Math.sin(t * 0.35) * 0.07;
      rootRef.current.position.y = Math.sin(t * 0.55) * 0.055;
    }
    archaellaRefs.current.forEach((g, i) => {
      if (!g) return;
      g.rotation.z = Math.sin(t * 2.6 + i * 2) * 0.22;
      g.rotation.x = Math.cos(t * 2.1 + i) * 0.16;
    });
  });

  return (
    <group ref={rootRef}>
      <mesh geometry={bodyGeometry}>
        <meshStandardMaterial
          color={color}
          roughness={0.42}
          metalness={0.12}
          emissive={shade(color, -0.2)}
          emissiveIntensity={0.18}
        />
      </mesh>

      {/* Outer S-layer: a faint faceted shell, not a second solid body. */}
      <mesh geometry={bodyGeometry} scale={1.055}>
        <meshStandardMaterial
          color={shade(color, 0.18)}
          transparent
          opacity={0.15}
          roughness={0.3}
          depthWrite={false}
          wireframe
        />
      </mesh>

      {/* Membrane blebs at the poles add asymmetry. */}
      <mesh position={[0.62, 0.55, -0.35]} scale={[0.28, 0.22, 0.24]}>
        <sphereGeometry args={[1, 14, 10]} />
        <meshStandardMaterial
          color={shade(color, 0.1)}
          roughness={0.45}
          transparent
          opacity={0.8}
        />
      </mesh>
      <mesh position={[-0.68, -0.38, 0.4]} scale={[0.2, 0.3, 0.2]}>
        <sphereGeometry args={[1, 12, 10]} />
        <meshStandardMaterial color={shade(color, -0.08)} roughness={0.55} />
      </mesh>

      {/* Warm extremophile accent: small emissive surface plaques. */}
      {[
        [0.45, -0.55, 0.62],
        [-0.35, 0.68, 0.55],
        [0.15, -0.2, 0.9],
      ].map((p, i) => (
        <mesh
          key={i}
          position={p as [number, number, number]}
          scale={0.05}
        >
          <sphereGeometry args={[1, 8, 8]} />
          <meshStandardMaterial
            color="#fb923c"
            emissive="#f97316"
            emissiveIntensity={1.4}
            roughness={0.3}
          />
        </mesh>
      ))}

      {pili.map((p, i) => (
        <Limb
          key={i}
          from={p.from}
          to={p.to}
          radius={0.013}
          tipRadius={0.004}
          color={shade(color, 0.24)}
          roughness={0.5}
          radialSegments={4}
        />
      ))}

      {archaellaCurves.map((curve, i) => (
        <group
          key={i}
          position={[0.28 + i * 0.1, 0.62, -0.12]}
          ref={(el) => {
            archaellaRefs.current[i] = el;
          }}
        >
          <mesh>
            <tubeGeometry args={[curve, 30, 0.014, 5, false]} />
            <meshStandardMaterial
              color="#67e8f9"
              emissive="#22d3ee"
              emissiveIntensity={0.55}
              roughness={0.35}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}
