"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Limb, shade } from "./shared";

interface FungiModelProps {
  color: string;
}

/**
 * Mushroom built from a lathed cap profile (rather than a scaled sphere) so the
 * rim curls under and the silhouette reads as fungal, plus radial gills, a
 * flared stem and a smaller companion fruiting body.
 */
export function FungiModel({ color }: FungiModelProps) {
  const rootRef = useRef<THREE.Group>(null);
  const capRef = useRef<THREE.Group>(null);
  const smallCapRef = useRef<THREE.Group>(null);

  const capGeometry = useMemo(() => {
    // Profile runs from the apex to the curled rim, revolved around Y.
    const profile = [
      new THREE.Vector2(0.0, 0.52),
      new THREE.Vector2(0.28, 0.5),
      new THREE.Vector2(0.62, 0.44),
      new THREE.Vector2(0.88, 0.3),
      new THREE.Vector2(1.02, 0.1),
      new THREE.Vector2(1.0, -0.015),
      new THREE.Vector2(0.92, -0.075),
    ];
    return new THREE.LatheGeometry(profile, 40);
  }, []);

  const gills = useMemo(
    () =>
      Array.from({ length: 22 }, (_, i) => {
        const angle = (i / 22) * Math.PI * 2;
        return {
          x: Math.cos(angle) * 0.47,
          z: Math.sin(angle) * 0.47,
          angle,
        };
      }),
    [],
  );

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (rootRef.current) {
      rootRef.current.rotation.z = Math.sin(t * 0.5) * 0.012;
      rootRef.current.position.y = Math.sin(t * 0.65) * 0.025;
    }
    if (capRef.current) {
      capRef.current.rotation.y = t * 0.045;
      capRef.current.position.y = 0.56 + Math.sin(t * 0.8) * 0.012;
    }
    if (smallCapRef.current) {
      smallCapRef.current.rotation.y = -t * 0.03 + 0.4;
    }
  });

  return (
    <group ref={rootRef}>
      {/* Forest floor */}
      <mesh position={[0, -1.38, 0]} scale={[0.95, 0.08, 0.95]}>
        <sphereGeometry args={[1, 24, 12]} />
        <meshStandardMaterial color="#14261b" roughness={0.95} />
      </mesh>
      <mesh position={[0, -1.34, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.72, 32]} />
        <meshStandardMaterial color="#0d1a13" roughness={1} />
      </mesh>

      {/* Stem: two tapered segments with a slight bend. */}
      <Limb
        from={[0.02, -1.33, 0]}
        to={[0, -0.35, 0.02]}
        radius={0.19}
        tipRadius={0.15}
        color={shade(color, 0.18, -0.1)}
        roughness={0.72}
      />
      <Limb
        from={[0, -0.35, 0.02]}
        to={[-0.04, 0.53, 0]}
        radius={0.15}
        tipRadius={0.11}
        color={shade(color, 0.22, -0.1)}
        roughness={0.7}
      />
      {/* Volva / bulb at the base */}
      <mesh position={[0.02, -1.3, 0]} scale={[0.32, 0.18, 0.32]}>
        <sphereGeometry args={[1, 18, 12]} />
        <meshStandardMaterial color={shade(color, 0.04)} roughness={0.8} />
      </mesh>

      {/* Annular skirt under the cap */}
      <mesh position={[-0.01, 0.14, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.34, 0.16, 24, 1, true]} />
        <meshStandardMaterial
          color={shade(color, 0.3)}
          roughness={0.65}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Main cap */}
      <group ref={capRef} position={[0, 0.56, 0]}>
        <mesh geometry={capGeometry}>
          <meshStandardMaterial
            color={color}
            roughness={0.38}
            metalness={0.08}
            emissive={shade(color, -0.2)}
            emissiveIntensity={0.15}
          />
        </mesh>

        {/* Gills: thin radial fins just inside the rim. */}
        {gills.map((g, i) => (
          <mesh
            key={i}
            position={[g.x, -0.035, g.z]}
            rotation={[0, -g.angle, 0]}
          >
            <boxGeometry args={[0.62, 0.018, 0.042]} />
            <meshStandardMaterial color="#e7e5e4" roughness={0.7} />
          </mesh>
        ))}

        {/* Bioluminescent rim accent, matching the cyan viewer lighting. */}
        <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.93, 0.012, 6, 64]} />
          <meshStandardMaterial
            color="#67e8f9"
            emissive="#22d3ee"
            emissiveIntensity={0.85}
            roughness={0.3}
          />
        </mesh>
        <pointLight
          position={[0, -0.16, 0]}
          intensity={2.6}
          distance={2.6}
          decay={2}
          color="#22d3ee"
        />
      </group>

      {/* Small companion mushroom */}
      <group position={[-0.82, -0.98, 0.32]}>
        <Limb
          from={[0, -0.35, 0]}
          to={[0, 0.05, 0]}
          radius={0.08}
          tipRadius={0.055}
          color={shade(color, 0.18)}
          roughness={0.72}
        />
        <group ref={smallCapRef} position={[0, 0.08, 0]} scale={0.45} rotation={[0, 0.4, 0]}>
          <mesh geometry={capGeometry}>
            <meshStandardMaterial
              color={shade(color, -0.06)}
              roughness={0.42}
              metalness={0.06}
            />
          </mesh>
          <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.93, 0.015, 6, 48]} />
            <meshStandardMaterial
              color="#a5f3fc"
              emissive="#22d3ee"
              emissiveIntensity={0.55}
            />
          </mesh>
        </group>
      </group>

      {/* Pebbles / moss clumps */}
      {[
        [0.55, -1.35, 0.3, 0.14],
        [-0.45, -1.36, 0.45, 0.1],
        [0.35, -1.36, -0.42, 0.11],
      ].map(([x, y, z, s], i) => (
        <mesh
          key={i}
          position={[x, y, z]}
          scale={[s, s * 0.6, s]}
          rotation={[0.2 * i, 0.7 * i, 0]}
        >
          <dodecahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color="#1f3a2a" roughness={0.95} />
        </mesh>
      ))}
    </group>
  );
}
