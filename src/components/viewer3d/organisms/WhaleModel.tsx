"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Eye, Fin, Limb, shade } from "./shared";

interface WhaleModelProps {
  color: string;
}

/**
 * Basilosaurus-style early whale: long snake-like body, narrow skull with
 * fangs, small hind limbs and horizontal tail flukes.
 */
export function WhaleModel({ color }: WhaleModelProps) {
  const rootRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);

  const flukeShape = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.quadraticCurveTo(-0.3, 0.5, -0.75, 0.55);
    shape.quadraticCurveTo(-0.4, 0.2, 0, 0);
    shape.quadraticCurveTo(-0.4, -0.2, -0.75, -0.55);
    shape.quadraticCurveTo(-0.3, -0.5, 0, 0);
    return shape;
  }, []);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (rootRef.current) {
      rootRef.current.position.y = Math.sin(t * 0.6) * 0.06;
      rootRef.current.rotation.z = Math.sin(t * 0.5) * 0.05;
    }
    if (bodyRef.current) {
      // Gentle snake-like lateral undulation
      bodyRef.current.rotation.y = Math.sin(t * 0.8) * 0.07;
    }
  });

  return (
    <group ref={rootRef} rotation={[0, 0, 0]}>
      <group ref={bodyRef}>
        {/* Main body: long tapered capsule */}
        <mesh rotation={[0, 0, Math.PI / 2]} scale={[1.5, 0.5, 0.55]}>
          <capsuleGeometry args={[0.45, 2.4, 8, 20]} />
          <meshStandardMaterial color={color} roughness={0.45} metalness={0.1} />
        </mesh>

        {/* Belly */}
        <mesh rotation={[0, 0, Math.PI / 2]} position={[0.1, -0.18, 0]} scale={[1.3, 0.34, 0.36]}>
          <capsuleGeometry args={[0.4, 2.2, 6, 16]} />
          <meshStandardMaterial color={shade(color, 0.22)} roughness={0.5} />
        </mesh>

        {/* Head / rostrum */}
        <mesh position={[1.6, 0.08, 0]} scale={[0.45, 0.3, 0.32]}>
          <sphereGeometry args={[1, 18, 14]} />
          <meshStandardMaterial color={shade(color, 0.05)} roughness={0.45} />
        </mesh>
        <mesh position={[1.95, 0.1, 0]} scale={[0.3, 0.18, 0.2]}>
          <sphereGeometry args={[1, 14, 12]} />
          <meshStandardMaterial color={shade(color, 0.02)} roughness={0.5} />
        </mesh>

        {/* Eye */}
        <Eye position={[1.55, 0.22, 0.16]} scale={0.045} />

        {/* Small dorsal hump */}
        <mesh position={[-0.4, 0.42, 0]} scale={[0.25, 0.16, 0.2]}>
          <sphereGeometry args={[1, 12, 10]} />
          <meshStandardMaterial color={shade(color, -0.05)} roughness={0.5} />
        </mesh>

        {/* Tail region with flukes */}
        <group position={[-1.95, 0.08, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]} scale={[0.3, 0.12, 0.12]}>
            <coneGeometry args={[0.5, 1.4, 12]} />
            <meshStandardMaterial color={shade(color, -0.08)} roughness={0.5} />
          </mesh>
          <Fin
            shape={flukeShape}
            depth={0.025}
            color={shade(color, -0.02)}
            position={[0, 0, 0]}
            rotation={[0, 0, Math.PI / 2]}
          />
        </group>

        {/* Vestigial hind limbs */}
        <Limb
          from={[1.05, -0.3, 0.22]}
          to={[1.35, -0.62, 0.3]}
          radius={0.05}
          tipRadius={0.02}
          color={shade(color, -0.15)}
          roughness={0.7}
        />
        <Limb
          from={[1.05, -0.3, -0.22]}
          to={[1.35, -0.62, -0.3]}
          radius={0.05}
          tipRadius={0.02}
          color={shade(color, -0.15)}
          roughness={0.7}
        />
      </group>
    </group>
  );
}
