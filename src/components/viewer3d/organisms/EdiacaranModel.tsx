"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { shade } from "./shared";

interface EdiacaranModelProps {
  color: string;
}

/**
 * Dickinsonia-like Ediacaran organism: a flat oval body with a central axis
 * and paired chevron ribs. It rests on the specimen pad and breathes slowly,
 * matching the soft-bodied, almost alien look of the Ediacaran biota.
 */
export function EdiacaranModel({ color }: EdiacaranModelProps) {
  const rootRef = useRef<THREE.Group>(null);

  const segments = useMemo(() => {
    const count = 11;
    return Array.from({ length: count }, (_, index) => {
      const t = index / (count - 1);
      const normalized = (t - 0.5) * 2;
      // Elliptical outline: widest in the middle, tapering at both ends.
      const halfWidth = Math.sqrt(Math.max(0.06, 1 - normalized * normalized)) * 0.62;
      return {
        z: (t - 0.5) * 1.72,
        halfWidth,
        angle: 0.62 - Math.abs(normalized) * 0.22,
      };
    });
  }, []);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (!rootRef.current) return;
    // A gentle breathing ripple travels along the body.
    rootRef.current.scale.y = 1 + Math.sin(t * 1.1) * 0.035;
    rootRef.current.position.y = Math.sin(t * 0.6) * 0.025;
  });

  const bodyColor = shade(color, -0.06);
  const ribColor = shade(color, 0.08);

  return (
    <group ref={rootRef} rotation={[0, 0, 0]}>
      {/* Flattened oval body lying on the seafloor. */}
      <mesh scale={[0.66, 0.1, 1.02]} castShadow receiveShadow>
        <sphereGeometry args={[1, 40, 24]} />
        <meshStandardMaterial color={bodyColor} roughness={0.62} metalness={0.04} />
      </mesh>

      {/* Central axis. */}
      <mesh position={[0, 0.07, 0]} castShadow>
        <boxGeometry args={[0.13, 0.06, 1.86]} />
        <meshStandardMaterial color={shade(color, -0.18)} roughness={0.55} />
      </mesh>

      {/* Paired chevron ribs. */}
      {segments.map((segment, index) =>
        [-1, 1].map((side) => (
          <mesh
            key={`${index}-${side}`}
            position={[side * segment.halfWidth * 0.52, 0.06, segment.z]}
            rotation={[0, side * segment.angle, 0]}
            scale={[segment.halfWidth * 1.02, 1, 1]}
            castShadow
          >
            <boxGeometry args={[1, 0.055, 0.105]} />
            <meshStandardMaterial
              color={ribColor}
              roughness={0.6}
              metalness={0.03}
              emissive={color}
              emissiveIntensity={0.06}
            />
          </mesh>
        )),
      )}
    </group>
  );
}
