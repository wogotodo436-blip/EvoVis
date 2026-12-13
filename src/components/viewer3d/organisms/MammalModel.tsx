"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Eye, Limb, shade } from "./shared";

interface MammalModelProps {
  color: string;
}

/**
 * Woolly mammoth: heavy domed body, large head with a curling trunk, long
 * curved tusks, broad ears, column-like legs and a tufted tail. A skirt of
 * fur tufts suggests the shaggy coat without expensive hair simulation.
 */
export function MammalModel({ color }: MammalModelProps) {
  const rootRef = useRef<THREE.Group>(null);
  const trunkRef = useRef<THREE.Group>(null);
  const tailRef = useRef<THREE.Group>(null);
  const earRefs = useRef<Array<THREE.Group | null>>([]);

  const trunkCurve = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.22, -0.28, 0.02),
        new THREE.Vector3(0.34, -0.62, 0.06),
        new THREE.Vector3(0.24, -0.96, 0.1),
        new THREE.Vector3(0.02, -1.12, 0.12),
      ]),
    [],
  );

  const tuskCurves = useMemo(
    () =>
      [-1, 1].map(
        (side) =>
          new THREE.CatmullRomCurve3([
            new THREE.Vector3(0, 0, 0),
            new THREE.Vector3(0.28, -0.1, side * 0.04),
            new THREE.Vector3(0.52, -0.3, side * 0.1),
            new THREE.Vector3(0.62, -0.58, side * 0.18),
          ]),
      ),
    [],
  );

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (rootRef.current) {
      rootRef.current.rotation.y = Math.sin(t * 0.22) * 0.18;
      rootRef.current.position.y = 0.02 + Math.sin(t * 0.7) * 0.015;
    }
    if (trunkRef.current) {
      trunkRef.current.rotation.z = Math.sin(t * 0.8) * 0.08;
      trunkRef.current.rotation.x = Math.cos(t * 0.6) * 0.05;
    }
    if (tailRef.current) {
      tailRef.current.rotation.y = Math.sin(t * 1.2) * 0.25;
    }
    earRefs.current.forEach((g, i) => {
      if (!g) return;
      g.rotation.x = Math.sin(t * 1.4 + i * Math.PI) * 0.1;
    });
  });

  const furTufts = useMemo(() => {
    const tufts: Array<{ pos: [number, number, number]; rot: [number, number, number]; s: number }> = [];
    for (let i = 0; i < 26; i++) {
      const angle = (i / 26) * Math.PI * 2;
      const x = Math.cos(angle) * 0.95;
      const z = Math.sin(angle) * 0.62;
      tufts.push({
        pos: [x, -0.55 + Math.sin(angle * 3) * 0.05, z],
        rot: [Math.sin(angle) * 0.5, 0, Math.cos(angle) * 0.5],
        s: 0.09 + (i % 3) * 0.015,
      });
    }
    return tufts;
  }, []);

  return (
    <group ref={rootRef}>
      {/* Body */}
      <mesh position={[0, 0.18, 0]} scale={[1.2, 0.85, 0.72]}>
        <sphereGeometry args={[1, 36, 26]} />
        <meshStandardMaterial color={color} roughness={0.85} metalness={0.02} />
      </mesh>
      {/* Shoulder / head hump */}
      <mesh position={[0.55, 0.62, 0]} scale={[0.62, 0.52, 0.55]}>
        <sphereGeometry args={[1, 28, 20]} />
        <meshStandardMaterial color={shade(color, 0.05)} roughness={0.85} />
      </mesh>
      {/* Belly */}
      <mesh position={[0.05, -0.12, 0]} scale={[1.0, 0.55, 0.6]}>
        <sphereGeometry args={[1, 28, 20]} />
        <meshStandardMaterial color={shade(color, -0.08)} roughness={0.9} />
      </mesh>

      {/* Head */}
      <mesh position={[1.12, 0.58, 0]} scale={[0.44, 0.42, 0.4]}>
        <sphereGeometry args={[1, 28, 20]} />
        <meshStandardMaterial color={color} roughness={0.85} />
      </mesh>
      {/* Forehead dome */}
      <mesh position={[1.08, 0.78, 0]} scale={[0.3, 0.22, 0.28]}>
        <sphereGeometry args={[1, 20, 16]} />
        <meshStandardMaterial color={shade(color, 0.08)} roughness={0.85} />
      </mesh>

      {/* Eyes */}
      <Eye position={[1.36, 0.66, 0.24]} scale={0.045} color="#120c08" glow="#fbbf24" glowIntensity={0.35} />
      <Eye position={[1.36, 0.66, -0.24]} scale={0.045} color="#120c08" glow="#fbbf24" glowIntensity={0.35} />

      {/* Ears */}
      {[-1, 1].map((side) => (
        <group
          key={`ear-${side}`}
          position={[1.02, 0.68, side * 0.34]}
          rotation={[0, side * 0.5, side * 0.15]}
          ref={(el) => {
            earRefs.current[side === -1 ? 0 : 1] = el;
          }}
        >
          <mesh scale={[0.05, 0.28, 0.22]}>
            <sphereGeometry args={[1, 20, 16]} />
            <meshStandardMaterial color={shade(color, -0.05)} roughness={0.9} />
          </mesh>
          <mesh position={[side * 0.012, 0, 0]} scale={[0.02, 0.22, 0.16]}>
            <sphereGeometry args={[1, 16, 12]} />
            <meshStandardMaterial color={shade(color, -0.2)} roughness={0.95} />
          </mesh>
        </group>
      ))}

      {/* Trunk */}
      <group ref={trunkRef} position={[1.46, 0.42, 0]}>
        <mesh>
          <tubeGeometry args={[trunkCurve, 32, 0.095, 10, false]} />
          <meshStandardMaterial color={shade(color, -0.04)} roughness={0.9} />
        </mesh>
        {/* Trunk rings */}
        {[0.15, 0.3, 0.45, 0.6, 0.75].map((u, i) => {
          const point = trunkCurve.getPoint(u);
          return (
            <mesh key={`ring-${i}`} position={[point.x, point.y, point.z]} rotation={[0.4, 0, 0]}>
              <torusGeometry args={[0.1, 0.012, 6, 16]} />
              <meshStandardMaterial color={shade(color, -0.14)} roughness={0.9} />
            </mesh>
          );
        })}
      </group>

      {/* Tusks */}
      {[-1, 1].map((side) => (
        <mesh key={`tusk-${side}`} position={[1.38, 0.3, side * 0.17]} rotation={[0, side * 0.25, 0]}>
          <tubeGeometry args={[tuskCurves[side === -1 ? 0 : 1], 26, 0.045, 8, false]} />
          <meshStandardMaterial color="#f5efe0" roughness={0.35} metalness={0.05} />
        </mesh>
      ))}
      {/* Tusk tips */}
      {[-1, 1].map((side) => (
        <mesh
          key={`tusk-tip-${side}`}
          position={[1.98, -0.3, side * 0.26]}
          rotation={[0, 0, Math.PI * 0.9]}
          scale={[0.045, 0.12, 0.045]}
        >
          <coneGeometry args={[1, 1, 8]} />
          <meshStandardMaterial color="#f8f3e7" roughness={0.3} />
        </mesh>
      ))}

      {/* Legs with feet and toes */}
      {[
        { x: 0.55, z: 0.42 },
        { x: 0.55, z: -0.42 },
        { x: -0.5, z: 0.42 },
        { x: -0.5, z: -0.42 },
      ].map((leg, i) => (
        <group key={`leg-${i}`}>
          <Limb
            from={[leg.x, -0.15, leg.z]}
            to={[leg.x + 0.03, -1.05, leg.z]}
            radius={0.17}
            tipRadius={0.15}
            color={shade(color, -0.04)}
            roughness={0.9}
          />
          {/* Foot */}
          <mesh position={[leg.x + 0.04, -1.1, leg.z]} scale={[0.17, 0.07, 0.2]}>
            <sphereGeometry args={[1, 18, 12]} />
            <meshStandardMaterial color={shade(color, -0.14)} roughness={0.95} />
          </mesh>
          {/* Toenails */}
          {[-1, 0, 1].map((t) => (
            <mesh
              key={t}
              position={[leg.x + 0.16, -1.12, leg.z + t * 0.07]}
              scale={[0.035, 0.025, 0.045]}
            >
              <sphereGeometry args={[1, 8, 8]} />
              <meshStandardMaterial color="#e7dcc8" roughness={0.6} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Tail with tuft */}
      <group ref={tailRef} position={[-1.12, 0.2, 0]}>
        <Limb
          from={[0, 0, 0]}
          to={[-0.3, -0.28, 0]}
          radius={0.06}
          tipRadius={0.03}
          color={shade(color, -0.06)}
          roughness={0.9}
        />
        <mesh position={[-0.34, -0.32, 0]} scale={[0.1, 0.12, 0.1]}>
          <sphereGeometry args={[1, 14, 12]} />
          <meshStandardMaterial color={shade(color, -0.16)} roughness={1} />
        </mesh>
        {[-1, 0, 1].map((t) => (
          <mesh
            key={`tuft-${t}`}
            position={[-0.4, -0.38 + t * 0.03, t * 0.04]}
            rotation={[0, 0, -0.6 + t * 0.2]}
            scale={[0.02, 0.12, 0.02]}
          >
            <coneGeometry args={[1, 1, 6]} />
            <meshStandardMaterial color={shade(color, -0.22)} roughness={1} />
          </mesh>
        ))}
      </group>

      {/* Shaggy coat: tufts around the belly line */}
      {furTufts.map((tuft, i) => (
        <mesh
          key={`fur-${i}`}
          position={tuft.pos}
          rotation={tuft.rot}
          scale={[tuft.s, tuft.s * 1.6, tuft.s]}
        >
          <coneGeometry args={[1, 1, 6]} />
          <meshStandardMaterial color={shade(color, -0.18)} roughness={1} />
        </mesh>
      ))}
      {/* Back fur spikes */}
      {[0.5, 0.25, 0, -0.25, -0.5, -0.75].map((x, i) => (
        <mesh
          key={`back-fur-${i}`}
          position={[x, 0.95 - Math.abs(x) * 0.1, 0]}
          rotation={[0, 0, -0.25]}
          scale={[0.05, 0.16, 0.05]}
        >
          <coneGeometry args={[1, 1, 6]} />
          <meshStandardMaterial color={shade(color, -0.2)} roughness={1} />
        </mesh>
      ))}
    </group>
  );
}
