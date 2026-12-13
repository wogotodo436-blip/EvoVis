"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Eye, Limb, shade } from "./shared";

interface TrilobiteModelProps {
  color: string;
}

/**
 * Trilobite lying flat: cephalon with glabella and stalked compound eyes,
 * nine articulated thoracic segments with pleural spines, a segmented
 * pygidium, paired walking legs and antennae.
 */
export function TrilobiteModel({ color }: TrilobiteModelProps) {
  const rootRef = useRef<THREE.Group>(null);
  const legsRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (rootRef.current) {
      rootRef.current.rotation.y = Math.sin(t * 0.24) * 0.3;
      rootRef.current.position.y = Math.sin(t * 0.8) * 0.02;
    }
    if (legsRef.current) {
      legsRef.current.rotation.z = Math.sin(t * 4) * 0.04;
    }
  });

  const segments = Array.from({ length: 9 }, (_, i) => 0.45 - i * 0.145);

  return (
    <group ref={rootRef}>
      {/* Cephalon (head shield) */}
      <mesh position={[0.92, 0.04, 0]} scale={[0.55, 0.2, 0.72]}>
        <sphereGeometry args={[1, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
        <meshStandardMaterial color={color} roughness={0.45} metalness={0.12} />
      </mesh>

      {/* Glabella (central head lobe) */}
      <mesh position={[0.95, 0.17, 0]} scale={[0.3, 0.13, 0.28]}>
        <sphereGeometry args={[1, 24, 16]} />
        <meshStandardMaterial color={shade(color, 0.1)} roughness={0.4} />
      </mesh>

      {/* Facial sutures */}
      {[-1, 1].map((side) => (
        <Limb
          key={`suture-${side}`}
          from={[1.18, 0.13, side * 0.08]}
          to={[0.78, 0.13, side * 0.5]}
          radius={0.008}
          tipRadius={0.005}
          color={shade(color, -0.24)}
          roughness={0.5}
          radialSegments={4}
        />
      ))}

      {/* Compound eyes on short stalks */}
      {[-1, 1].map((side) => (
        <group key={`eye-${side}`}>
          <Limb
            from={[0.82, 0.16, side * 0.16]}
            to={[0.78, 0.24, side * 0.3]}
            radius={0.03}
            tipRadius={0.026}
            color={shade(color, -0.05)}
            roughness={0.5}
          />
          <Eye
            position={[0.78, 0.27, side * 0.32]}
            scale={0.07}
            faceted
            glowIntensity={0.6}
          />
        </group>
      ))}

      {/* Antennae */}
      {[-1, 1].map((side) => (
        <Limb
          key={`antenna-${side}`}
          from={[1.28, 0.04, side * 0.12]}
          to={[1.75, 0.02, side * 0.36]}
          radius={0.008}
          tipRadius={0.003}
          color={shade(color, -0.1)}
          roughness={0.6}
          radialSegments={4}
        />
      ))}

      {/* Thorax: axial rings + pleurae + pleural spines */}
      {segments.map((x, i) => (
        <group key={`seg-${i}`}>
          {/* Axial ring */}
          <mesh position={[x, 0.08, 0]} scale={[0.075, 0.11, 0.18]}>
            <sphereGeometry args={[1, 16, 12]} />
            <meshStandardMaterial
              color={i % 2 === 0 ? color : shade(color, -0.05)}
              roughness={0.45}
              metalness={0.1}
            />
          </mesh>

          {/* Left and right pleurae */}
          {[-1, 1].map((side) => (
            <group key={`pleura-${side}`}>
              <mesh
                position={[x, 0.03, side * 0.34]}
                rotation={[0, 0, side * 0.05]}
                scale={[0.07, 0.06, 0.24]}
              >
                <sphereGeometry args={[1, 14, 10]} />
                <meshStandardMaterial
                  color={shade(color, i * 0.01)}
                  roughness={0.45}
                  metalness={0.1}
                />
              </mesh>
              {/* Pleural spine pointing back and out */}
              <mesh
                position={[x - 0.08, 0.02, side * 0.56]}
                rotation={[0, side * 0.35, Math.PI / 2 + 0.5]}
                scale={[0.025, 0.18, 0.025]}
              >
                <coneGeometry args={[1, 1, 6]} />
                <meshStandardMaterial color={shade(color, -0.12)} roughness={0.5} />
              </mesh>
            </group>
          ))}
        </group>
      ))}

      {/* Pygidium (tail shield) */}
      <mesh position={[-1.08, 0.03, 0]} scale={[0.42, 0.16, 0.58]}>
        <sphereGeometry args={[1, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.6]} />
        <meshStandardMaterial color={color} roughness={0.45} metalness={0.12} />
      </mesh>
      {/* Pygidial ribs */}
      {[-0.15, -0.3, -0.45].map((offset, i) => (
        <mesh
          key={`pyg-${i}`}
          position={[-1.05 + offset, 0.14, 0]}
          scale={[0.02, 0.05, 0.42 - i * 0.05]}
        >
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color={shade(color, -0.14)} roughness={0.5} />
        </mesh>
      ))}

      {/* Paired walking legs under the shell */}
      <group ref={legsRef}>
        {[-1, 1].map((side) =>
          Array.from({ length: 8 }, (_, i) => {
            const x = 0.5 - i * 0.17;
            return (
              <Limb
                key={`leg-${side}-${i}`}
                from={[x, -0.02, side * 0.15]}
                to={[x - 0.08, -0.2, side * 0.42]}
                radius={0.016}
                tipRadius={0.006}
                color={shade(color, -0.0)}
                roughness={0.65}
                radialSegments={5}
              />
            );
          }),
        )}
      </group>

      {/* Cephalic doublure shadow */}
      <mesh position={[0.92, -0.03, 0]} scale={[0.5, 0.04, 0.66]}>
        <sphereGeometry args={[1, 24, 12, 0, Math.PI * 2, Math.PI * 0.55, Math.PI * 0.25]} />
        <meshStandardMaterial color={shade(color, -0.22)} roughness={0.6} />
      </mesh>
    </group>
  );
}
