"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Limb, shade } from "./shared";

interface EukaryoteModelProps {
  color: string;
}

const ORGANELLES = [
  { base: [0.46, 0.28, 0.22] as const, color: "#f472b6", size: [0.16, 0.09, 0.09] as const, phase: 0 },
  { base: [-0.45, 0.38, -0.18] as const, color: "#34d399", size: [0.13, 0.08, 0.08] as const, phase: 1.4 },
  { base: [0.2, -0.52, 0.24] as const, color: "#fbbf24", size: [0.11, 0.11, 0.11] as const, phase: 2.6 },
  { base: [-0.3, -0.25, -0.55] as const, color: "#60a5fa", size: [0.14, 0.1, 0.1] as const, phase: 3.8 },
];

/** Eukaryotic cell: translucent plasma membrane, nucleus, motile organelles,
 *  folded ER, Golgi stack and a fringe of cilia. */
export function EukaryoteModel({ color }: EukaryoteModelProps) {
  const rootRef = useRef<THREE.Group>(null);
  const organelleRefs = useRef<Array<THREE.Group | null>>([]);
  const nucleusRef = useRef<THREE.Group>(null);

  const cilia = useMemo(() => {
    const result: Array<{ from: [number, number, number]; to: [number, number, number] }> = [];
    const count = 26;
    for (let i = 0; i < count; i++) {
      const y = 1 - (2 * (i + 0.5)) / count;
      const radius = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const dx = Math.cos(theta) * radius;
      const dz = Math.sin(theta) * radius;
      result.push({
        from: [dx * 1.0, y * 1.0, dz * 1.0],
        to: [dx * 1.17, y * 1.17, dz * 1.17],
      });
    }
    return result;
  }, []);

  const erCurve = useMemo(() => {
    const points: THREE.Vector3[] = [];
    for (let s = 0; s <= 36; s++) {
      const a = (s / 36) * Math.PI * 2;
      const r = 0.58 + Math.sin(a * 4) * 0.055;
      points.push(
        new THREE.Vector3(
          Math.cos(a) * r - 0.12,
          Math.sin(a) * r * 0.8 + 0.02,
          Math.sin(a * 3) * 0.14,
        ),
      );
    }
    return new THREE.CatmullRomCurve3(points, true);
  }, []);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (rootRef.current) {
      rootRef.current.rotation.y = t * 0.1;
      rootRef.current.rotation.z = Math.sin(t * 0.3) * 0.05;
      rootRef.current.position.y = Math.sin(t * 0.6) * 0.05;
    }
    if (nucleusRef.current) {
      nucleusRef.current.rotation.y = t * 0.24;
      nucleusRef.current.position.y = Math.sin(t * 0.8) * 0.025;
    }
    organelleRefs.current.forEach((g, i) => {
      if (!g) return;
      const phase = ORGANELLES[i]?.phase ?? 0;
      g.position.x = (ORGANELLES[i]?.base[0] ?? 0) + Math.sin(t * 0.55 + phase) * 0.05;
      g.position.y = (ORGANELLES[i]?.base[1] ?? 0) + Math.cos(t * 0.65 + phase) * 0.05;
      g.rotation.x = Math.sin(t * 0.4 + phase) * 0.35;
    });
  });

  return (
    <group ref={rootRef}>
      {/* Cytoplasm haze */}
      <mesh scale={0.995}>
        <sphereGeometry args={[1, 32, 24]} />
        <meshStandardMaterial
          color={color}
          transparent
          opacity={0.16}
          roughness={0.2}
          depthWrite={false}
        />
      </mesh>

      {/* Plasma membrane */}
      <mesh>
        <sphereGeometry args={[1.02, 40, 30]} />
        <meshStandardMaterial
          color={color}
          transparent
          opacity={0.28}
          roughness={0.12}
          metalness={0.08}
          depthWrite={false}
        />
      </mesh>
      <mesh scale={1.03}>
        <sphereGeometry args={[1, 28, 20]} />
        <meshBasicMaterial
          color={shade(color, 0.22)}
          wireframe
          transparent
          opacity={0.1}
        />
      </mesh>

      {/* Nucleus + nucleolus */}
      <group ref={nucleusRef} position={[-0.16, 0.12, 0.04]}>
        <mesh>
          <sphereGeometry args={[0.38, 32, 24]} />
          <meshStandardMaterial
            color="#7c3aed"
            roughness={0.3}
            transparent
            opacity={0.78}
            emissive="#6d28d9"
            emissiveIntensity={0.2}
          />
        </mesh>
        <mesh scale={0.98}>
          <sphereGeometry args={[0.38, 20, 14]} />
          <meshBasicMaterial color="#c4b5fd" wireframe transparent opacity={0.16} />
        </mesh>
        <mesh position={[0.1, 0.08, 0.1]} scale={0.13}>
          <sphereGeometry args={[1, 16, 12]} />
          <meshStandardMaterial
            color="#f0abfc"
            emissive="#d946ef"
            emissiveIntensity={0.7}
            roughness={0.3}
          />
        </mesh>
      </group>

      {/* Endoplasmic reticulum: one folded tube surrounding the nucleus. */}
      <mesh rotation={[0.35, 0, 0.2]}>
        <tubeGeometry args={[erCurve, 56, 0.032, 6, true]} />
        <meshStandardMaterial
          color="#2dd4bf"
          roughness={0.45}
          emissive="#0d9488"
          emissiveIntensity={0.22}
        />
      </mesh>

      {ORGANELLES.map((o, i) => (
        <group
          key={i}
          position={o.base as unknown as [number, number, number]}
          ref={(el) => {
            organelleRefs.current[i] = el;
          }}
        >
          <mesh scale={o.size as unknown as [number, number, number]}>
            <capsuleGeometry args={[0.55, 0.7, 4, 12]} />
            <meshStandardMaterial
              color={o.color}
              roughness={0.38}
              emissive={o.color}
              emissiveIntensity={0.22}
            />
          </mesh>
          {/* Cristae ridges */}
          <mesh scale={[o.size[0] * 0.55, o.size[1] * 0.55, o.size[2] * 0.55]}>
            <torusGeometry args={[1, 0.16, 6, 12]} />
            <meshStandardMaterial color={shade(o.color, -0.18)} roughness={0.5} />
          </mesh>
        </group>
      ))}

      {/* Golgi: nested partial tori read as a stack of cisternae. */}
      <group position={[0.24, -0.34, 0.4]} rotation={[0.35, 0.4, -0.2]}>
        {[0, 1, 2, 3].map((i) => (
          <mesh
            key={i}
            position={[0, i * 0.055, 0]}
            rotation={[Math.PI / 2, 0, 0]}
          >
            <torusGeometry args={[0.2 - i * 0.022, 0.024, 6, 24, Math.PI * 1.15]} />
            <meshStandardMaterial
              color="#fda4af"
              roughness={0.4}
              emissive="#fb7185"
              emissiveIntensity={0.18}
            />
          </mesh>
        ))}
      </group>

      {/* Vacuoles */}
      {[
        [-0.55, -0.3, 0.42, 0.16],
        [0.58, 0.05, -0.4, 0.2],
        [0.02, 0.6, -0.3, 0.12],
      ].map(([x, y, z, s], i) => (
        <mesh key={`v-${i}`} position={[x, y, z]} scale={s}>
          <sphereGeometry args={[1, 18, 14]} />
          <meshStandardMaterial
            color="#7dd3fc"
            transparent
            opacity={0.18}
            roughness={0.1}
            depthWrite={false}
          />
        </mesh>
      ))}

      {cilia.map((c, i) => (
        <Limb
          key={i}
          from={c.from}
          to={c.to}
          radius={0.008}
          tipRadius={0.003}
          color={shade(color, 0.3)}
          roughness={0.5}
          radialSegments={4}
        />
      ))}
    </group>
  );
}
