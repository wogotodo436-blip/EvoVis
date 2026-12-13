"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Eye, Fin, Limb, shade } from "./shared";

interface ReptileModelProps {
  color: string;
}

/**
 * Dimetrodon-style synapsid: quadrupedal body with a large dorsal sail
 * supported by elongated neural spines, deep jaw and a long tail.
 */
export function ReptileModel({ color }: ReptileModelProps) {
  const rootRef = useRef<THREE.Group>(null);

  const sailShape = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(0.08, 1.4);
    shape.quadraticCurveTo(0.75, 1.85, 1.5, 1.7);
    shape.quadraticCurveTo(2.1, 1.5, 2.35, 1.05);
    shape.lineTo(2.5, 0);
    shape.closePath();
    return shape;
  }, []);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (rootRef.current) {
      rootRef.current.position.y = Math.sin(t * 0.5) * 0.03;
      rootRef.current.rotation.y = Math.sin(t * 0.35) * 0.07;
    }
  });

  return (
    <group ref={rootRef}>
      {/* Body */}
      <mesh rotation={[0, 0, Math.PI / 2]} scale={[1.1, 0.6, 0.6]}>
        <capsuleGeometry args={[0.55, 1.6, 4, 16]} />
        <meshStandardMaterial color={color} roughness={0.6} />
      </mesh>

      {/* Head with deep jaw */}
      <mesh position={[1.35, 0.25, 0]} scale={[0.5, 0.32, 0.38]}>
        <sphereGeometry args={[1, 16, 14]} />
        <meshStandardMaterial color={color} roughness={0.6} />
      </mesh>
      <mesh position={[1.62, 0.3, 0]} scale={[0.35, 0.24, 0.28]}>
        <sphereGeometry args={[1, 16, 12]} />
        <meshStandardMaterial color={shade(color, -0.08)} roughness={0.6} />
      </mesh>
      {/* Lower jaw hint */}
      <mesh position={[1.55, 0.14, 0]} scale={[0.3, 0.1, 0.22]}>
        <sphereGeometry args={[1, 12, 10]} />
        <meshStandardMaterial color={shade(color, -0.16)} roughness={0.7} />
      </mesh>

      {/* Eyes */}
      <Eye position={[1.35, 0.42, 0.18]} scale={0.055} />
      <Eye position={[1.35, 0.42, -0.18]} scale={0.055} />

      {/* Dorsal sail */}
      <group position={[0.3, 0.1, 0]} rotation={[0, 0, Math.PI / 2]}>
        <Fin shape={sailShape} depth={0.05} color={shade(color, 0.14)} opacity={0.92} />
        {/* Spine supports */}
        {[0.2, 0.8, 1.4, 2.0].map((x, i) => (
          <Limb
            key={i}
            from={[x, 0, 0]}
            to={[x, 1.35 + Math.sin(x * 0.8) * 0.2, 0]}
            radius={0.018}
            tipRadius={0.008}
            color={shade(color, -0.2)}
            roughness={0.6}
          />
        ))}
      </group>

      {/* Tail */}
      <mesh position={[-1.5, 0.05, 0]} rotation={[0, 0, Math.PI / 2]} scale={[0.5, 0.14, 0.14]}>
        <coneGeometry args={[0.6, 2, 12]} />
        <meshStandardMaterial color={shade(color, -0.1)} roughness={0.7} />
      </mesh>

      {/* Legs */}
      {(
        [
          { from: [0.55, -0.45, 0.32] as [number, number, number], to: [0.85, -1.0, 0.4] as [number, number, number] },
          { from: [0.55, -0.45, -0.32] as [number, number, number], to: [0.85, -1.0, -0.4] as [number, number, number] },
          { from: [-0.55, -0.45, 0.32] as [number, number, number], to: [-0.85, -1.0, 0.4] as [number, number, number] },
          { from: [-0.55, -0.45, -0.32] as [number, number, number], to: [-0.85, -1.0, -0.4] as [number, number, number] },
        ]
      ).map((leg, i) => (
        <Limb
          key={`leg-${i}`}
          from={leg.from}
          to={leg.to}
          radius={0.1}
          tipRadius={0.07}
          color={shade(color, -0.12)}
          roughness={0.7}
        />
      ))}
    </group>
  );
}
