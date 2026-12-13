"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Eye, Fin, Limb, shade } from "./shared";

interface TetrapodModelProps {
  color: string;
}

/**
 * Tiktaalik-like fishapod: flat crocodile skull with eyes on top, a short
 * neck, a scaly body, lobe fins with bony rays that can push against the
 * bottom, a dorsal fin and a finned tail.
 */
export function TetrapodModel({ color }: TetrapodModelProps) {
  const rootRef = useRef<THREE.Group>(null);
  const tailRef = useRef<THREE.Group>(null);
  const finRefs = useRef<Array<THREE.Group | null>>([]);

  const finShape = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.quadraticCurveTo(0.1, 0.2, 0.34, 0.24);
    shape.quadraticCurveTo(0.3, 0.08, 0.42, 0);
    shape.quadraticCurveTo(0.28, -0.06, 0.3, -0.2);
    shape.quadraticCurveTo(0.12, -0.16, 0, 0);
    return shape;
  }, []);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (rootRef.current) {
      rootRef.current.rotation.y = Math.sin(t * 0.28) * 0.22;
      rootRef.current.position.y = Math.sin(t * 0.7) * 0.03;
    }
    if (tailRef.current) {
      tailRef.current.rotation.y = Math.sin(t * 1.8) * 0.22;
    }
    finRefs.current.forEach((g, i) => {
      if (!g) return;
      g.rotation.z = Math.sin(t * 1.1 + i * 1.7) * 0.12;
    });
  });

  return (
    <group ref={rootRef} position={[0, 0.05, 0]}>
      {/* Body */}
      <mesh rotation={[0, 0, Math.PI / 2]} scale={[1, 0.48, 0.56]}>
        <capsuleGeometry args={[0.46, 1.35, 8, 22]} />
        <meshStandardMaterial color={color} roughness={0.5} metalness={0.08} />
      </mesh>
      {/* Belly */}
      <mesh position={[0, -0.12, 0]} rotation={[0, 0, Math.PI / 2]} scale={[0.9, 0.3, 0.46]}>
        <capsuleGeometry args={[0.4, 1.25, 6, 18]} />
        <meshStandardMaterial color={shade(color, 0.2)} roughness={0.6} />
      </mesh>

      {/* Flat skull */}
      <group position={[1.05, 0.1, 0]}>
        <mesh scale={[0.42, 0.17, 0.46]}>
          <sphereGeometry args={[1, 28, 18]} />
          <meshStandardMaterial color={color} roughness={0.5} />
        </mesh>
        {/* Snout */}
        <mesh position={[0.32, -0.02, 0]} scale={[0.26, 0.11, 0.34]}>
          <sphereGeometry args={[1, 22, 16]} />
          <meshStandardMaterial color={shade(color, 0.04)} roughness={0.5} />
        </mesh>
        {/* Mouth line */}
        <mesh position={[0.3, -0.1, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.27, 0.012, 5, 20, Math.PI * 0.9]} />
          <meshStandardMaterial color={shade(color, -0.2)} roughness={0.6} />
        </mesh>
        {/* Eyes on top of the skull */}
        <Eye position={[0.05, 0.16, 0.2]} scale={0.055} />
        <Eye position={[0.05, 0.16, -0.2]} scale={0.055} />
        {/* Nostrils */}
        <mesh position={[0.5, 0.02, 0.07]} scale={0.016}>
          <sphereGeometry args={[1, 8, 8]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
        <mesh position={[0.5, 0.02, -0.07]} scale={0.016}>
          <sphereGeometry args={[1, 8, 8]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
        {/* Skull ridges */}
        <mesh position={[0.08, 0.14, 0.26]} scale={[0.2, 0.03, 0.03]}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color={shade(color, -0.12)} roughness={0.55} />
        </mesh>
        <mesh position={[0.08, 0.14, -0.26]} scale={[0.2, 0.03, 0.03]}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color={shade(color, -0.12)} roughness={0.55} />
        </mesh>
      </group>

      {/* Dorsal fin */}
      <Fin
        shape={finShape}
        depth={0.02}
        color={shade(color, -0.05)}
        opacity={0.9}
        position={[-0.05, 0.36, 0]}
        rotation={[0, 0, Math.PI / 2]}
      />

      {/* Pectoral lobe fins with rays */}
      {[-1, 1].map((side) => (
        <group
          key={`pect-${side}`}
          position={[0.45, -0.12, side * 0.3]}
          ref={(el) => {
            finRefs.current[side === -1 ? 0 : 1] = el;
          }}
        >
          <Limb
            from={[0, 0, 0]}
            to={[0.16, -0.32, side * 0.22]}
            radius={0.07}
            tipRadius={0.05}
            color={shade(color, -0.03)}
            roughness={0.6}
          />
          <Fin
            shape={finShape}
            depth={0.018}
            color={shade(color, 0.06)}
            opacity={0.9}
            position={[0.12, -0.32, side * 0.2]}
            rotation={[0, side * 0.5, 0.4]}
          />
          {/* Bony fin rays */}
          {[0, 1, 2, 3].map((ray) => (
            <Limb
              key={ray}
              from={[0.16, -0.32, side * 0.22]}
              to={[
                0.2 + ray * 0.06,
                -0.5 - ray * 0.02,
                side * 0.3 + ray * 0.05,
              ]}
              radius={0.008}
              tipRadius={0.003}
              color={shade(color, -0.14)}
              roughness={0.7}
              radialSegments={4}
            />
          ))}
        </group>
      ))}

      {/* Pelvic fins */}
      {[-1, 1].map((side) => (
        <group key={`pelvic-${side}`} position={[-0.35, -0.18, side * 0.24]}>
          <Limb
            from={[0, 0, 0]}
            to={[-0.08, -0.2, side * 0.16]}
            radius={0.045}
            tipRadius={0.03}
            color={shade(color, -0.05)}
            roughness={0.65}
          />
          <Fin
            shape={finShape}
            depth={0.014}
            color={shade(color, 0.02)}
            opacity={0.85}
            position={[-0.08, -0.2, side * 0.14]}
            rotation={[0, side * 0.4, 0.3]}
          />
        </group>
      ))}

      {/* Tail with fin */}
      <group ref={tailRef} position={[-0.85, 0.02, 0]}>
        <Limb
          from={[0, 0, 0]}
          to={[-0.55, -0.05, 0]}
          radius={0.22}
          tipRadius={0.06}
          color={color}
          roughness={0.55}
        />
        <Fin
          shape={finShape}
          depth={0.016}
          color={shade(color, -0.04)}
          opacity={0.9}
          position={[-0.5, 0.02, 0]}
          rotation={[0, 0, Math.PI / 2]}
        />
      </group>

      {/* Scale shimmer along the flank */}
      {[-1, 1].map((side) =>
        [0, 1, 2, 3, 4].map((i) => (
          <mesh
            key={`scale-${side}-${i}`}
            position={[-0.45 + i * 0.22, 0.04 - i * 0.01, side * 0.2]}
            rotation={[0, side * 0.4, 0]}
            scale={[0.05, 0.05, 0.008]}
          >
            <sphereGeometry args={[1, 8, 8]} />
            <meshStandardMaterial
              color={shade(color, 0.28)}
              transparent
              opacity={0.2}
              roughness={0.2}
              metalness={0.25}
            />
          </mesh>
        )),
      )}
    </group>
  );
}
