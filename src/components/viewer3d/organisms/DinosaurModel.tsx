"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Eye, Limb, shade } from "./shared";

interface DinosaurModelProps {
  color: string;
}

/**
 * Tyrannosaurus-style theropod: heavy skull with an articulated lower jaw and
 * teeth, S-curved neck, deep chest, powerful digitigrade hind legs with claws,
 * tiny two-fingered arms, and a long tapering tail.
 */
export function DinosaurModel({ color }: DinosaurModelProps) {
  const rootRef = useRef<THREE.Group>(null);
  const tailRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const jawRef = useRef<THREE.Group>(null);

  const neckCurve = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.72, 0.2, 0),
        new THREE.Vector3(1.0, 0.48, 0),
        new THREE.Vector3(1.22, 0.74, 0),
        new THREE.Vector3(1.42, 0.94, 0),
      ]),
    [],
  );

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (rootRef.current) {
      rootRef.current.rotation.y = Math.sin(t * 0.2) * 0.16;
      rootRef.current.position.y = 0.1 + Math.sin(t * 0.8) * 0.02;
    }
    if (tailRef.current) {
      tailRef.current.rotation.y = Math.sin(t * 0.9) * 0.16;
      tailRef.current.rotation.z = Math.sin(t * 0.7) * 0.03;
    }
    if (headRef.current) {
      headRef.current.rotation.y = Math.sin(t * 0.42) * 0.12;
      headRef.current.rotation.x = Math.sin(t * 0.55) * 0.05;
    }
    if (jawRef.current) {
      jawRef.current.rotation.z = 0.02 + Math.sin(t * 0.9) * 0.02;
    }
  });

  const tailSegments = [
    { from: [0, 0, 0] as [number, number, number], to: [-0.42, -0.04, 0] as [number, number, number], r: 0.3 },
    { from: [-0.42, -0.04, 0] as [number, number, number], to: [-0.82, -0.1, 0] as [number, number, number], r: 0.23 },
    { from: [-0.82, -0.1, 0] as [number, number, number], to: [-1.18, -0.16, 0] as [number, number, number], r: 0.17 },
    { from: [-1.18, -0.16, 0] as [number, number, number], to: [-1.48, -0.22, 0] as [number, number, number], r: 0.11 },
    { from: [-1.48, -0.22, 0] as [number, number, number], to: [-1.7, -0.27, 0] as [number, number, number], r: 0.06 },
  ];

  return (
    <group ref={rootRef} position={[0, 0.1, 0]}>
      {/* Body */}
      <mesh rotation={[0, 0, Math.PI / 2]} scale={[1, 0.86, 0.78]}>
        <capsuleGeometry args={[0.62, 1.5, 8, 24]} />
        <meshStandardMaterial color={color} roughness={0.55} metalness={0.05} />
      </mesh>
      {/* Belly */}
      <mesh position={[0.05, -0.1, 0]} rotation={[0, 0, Math.PI / 2]} scale={[0.92, 0.4, 0.62]}>
        <capsuleGeometry args={[0.5, 1.4, 6, 20]} />
        <meshStandardMaterial color={shade(color, 0.18)} roughness={0.6} />
      </mesh>
      {/* Shoulder hump */}
      <mesh position={[0.5, 0.32, 0]} scale={[0.34, 0.3, 0.32]}>
        <sphereGeometry args={[1, 20, 16]} />
        <meshStandardMaterial color={color} roughness={0.55} />
      </mesh>

      {/* Neck */}
      <mesh>
        <tubeGeometry args={[neckCurve, 24, 0.22, 10, false]} />
        <meshStandardMaterial color={color} roughness={0.55} />
      </mesh>

      {/* Head */}
      <group ref={headRef} position={[1.5, 0.98, 0]}>
        {/* Cranium */}
        <mesh scale={[0.36, 0.28, 0.26]}>
          <sphereGeometry args={[1, 28, 20]} />
          <meshStandardMaterial color={color} roughness={0.5} />
        </mesh>
        {/* Snout */}
        <mesh position={[0.3, -0.03, 0]} scale={[0.3, 0.18, 0.22]}>
          <sphereGeometry args={[1, 24, 16]} />
          <meshStandardMaterial color={shade(color, 0.05)} roughness={0.5} />
        </mesh>
        {/* Upper jaw */}
        <mesh position={[0.28, -0.13, 0]} scale={[0.32, 0.07, 0.2]}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color={shade(color, -0.08)} roughness={0.6} />
        </mesh>

        {/* Lower jaw */}
        <group ref={jawRef} position={[0.08, -0.2, 0]}>
          <mesh position={[0.23, -0.02, 0]} scale={[0.3, 0.06, 0.18]}>
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial color={shade(color, -0.04)} roughness={0.6} />
          </mesh>
          {[0.04, 0.14, 0.24, 0.34].map((x, i) => (
            <mesh key={`lower-${i}`} position={[x, 0.03, 0.09]} scale={[0.02, 0.055, 0.02]}>
              <coneGeometry args={[1, 1, 6]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.3} />
            </mesh>
          ))}
        </group>

        {/* Upper teeth */}
        {[0.08, 0.18, 0.28, 0.38].map((x, i) => (
          <mesh key={`upper-${i}`} position={[x, -0.18, 0.085]} scale={[0.022, 0.07, 0.022]}>
            <coneGeometry args={[1, 1, 6]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.3} />
          </mesh>
        ))}

        {/* Eyes and brow ridges */}
        <Eye position={[0.1, 0.08, 0.21]} scale={0.055} />
        <Eye position={[0.1, 0.08, -0.21]} scale={0.055} />
        <mesh position={[0.12, 0.17, 0.15]} rotation={[0.2, 0, 0]} scale={[0.16, 0.04, 0.06]}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color={shade(color, -0.15)} roughness={0.6} />
        </mesh>
        <mesh position={[0.12, 0.17, -0.15]} rotation={[-0.2, 0, 0]} scale={[0.16, 0.04, 0.06]}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color={shade(color, -0.15)} roughness={0.6} />
        </mesh>

        {/* Nostrils */}
        <mesh position={[0.55, 0.02, 0.08]} scale={0.018}>
          <sphereGeometry args={[1, 8, 8]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
        <mesh position={[0.55, 0.02, -0.08]} scale={0.018}>
          <sphereGeometry args={[1, 8, 8]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
      </group>

      {/* Tail */}
      <group ref={tailRef} position={[-0.95, 0.18, 0]}>
        {tailSegments.map((s, i) => (
          <Limb
            key={`tail-${i}`}
            from={s.from}
            to={s.to}
            radius={s.r}
            tipRadius={s.r * 0.62}
            color={i % 2 === 0 ? color : shade(color, -0.06)}
            roughness={0.6}
          />
        ))}
      </group>

      {/* Hind legs */}
      {[-1, 1].map((side) => (
        <group key={`hind-${side}`}>
          {/* Thigh */}
          <Limb
            from={[0.32, -0.18, side * 0.3]}
            to={[0.44, -0.66, side * 0.35]}
            radius={0.2}
            tipRadius={0.16}
            color={color}
            roughness={0.55}
          />
          {/* Knee */}
          <mesh position={[0.44, -0.68, side * 0.35]} scale={[0.13, 0.13, 0.13]}>
            <sphereGeometry args={[1, 16, 12]} />
            <meshStandardMaterial color={shade(color, -0.06)} roughness={0.6} />
          </mesh>
          {/* Shin */}
          <Limb
            from={[0.44, -0.7, side * 0.35]}
            to={[0.3, -1.08, side * 0.34]}
            radius={0.12}
            tipRadius={0.09}
            color={shade(color, -0.03)}
            roughness={0.6}
          />
          {/* Ankle / metatarsus */}
          <Limb
            from={[0.3, -1.1, side * 0.34]}
            to={[0.34, -1.38, side * 0.32]}
            radius={0.08}
            tipRadius={0.06}
            color={shade(color, -0.06)}
            roughness={0.6}
          />
          {/* Foot */}
          <Limb
            from={[0.34, -1.4, side * 0.32]}
            to={[0.58, -1.43, side * 0.3]}
            radius={0.07}
            tipRadius={0.05}
            color={shade(color, -0.08)}
            roughness={0.6}
          />
          {/* Toes + claws */}
          {[-1, 0, 1].map((toe) => (
            <group key={toe}>
              <Limb
                from={[0.58, -1.43, side * 0.3]}
                to={[0.72, -1.44, side * 0.3 + toe * 0.09]}
                radius={0.035}
                tipRadius={0.022}
                color={shade(color, -0.08)}
                roughness={0.65}
              />
              <mesh
                position={[0.76, -1.46, side * 0.3 + toe * 0.09]}
                rotation={[0, 0, -Math.PI / 3]}
                scale={[0.025, 0.08, 0.025]}
              >
                <coneGeometry args={[1, 1, 6]} />
                <meshStandardMaterial color="#f8fafc" roughness={0.4} />
              </mesh>
            </group>
          ))}
        </group>
      ))}

      {/* Tiny forearms with two claws */}
      {[-1, 1].map((side) => (
        <group key={`arm-${side}`}>
          <Limb
            from={[0.82, 0.02, side * 0.24]}
            to={[0.98, -0.2, side * 0.28]}
            radius={0.055}
            tipRadius={0.04}
            color={shade(color, -0.03)}
            roughness={0.6}
          />
          {[-1, 1].map((finger) => (
            <Limb
              key={finger}
              from={[0.98, -0.22, side * 0.28]}
              to={[1.08, -0.32, side * 0.28 + finger * 0.04]}
              radius={0.018}
              tipRadius={0.008}
              color={shade(color, -0.08)}
              roughness={0.7}
            />
          ))}
        </group>
      ))}

      {/* Dorsal ridge spikes */}
      {[0.55, 0.35, 0.15, -0.05, -0.25, -0.45, -0.65, -0.85].map((x, i) => (
        <mesh key={`spike-${i}`} position={[x, 0.62 - Math.abs(x) * 0.12, 0]} scale={[0.05, 0.12, 0.05]}>
          <coneGeometry args={[1, 1, 6]} />
          <meshStandardMaterial color={shade(color, -0.18)} roughness={0.6} />
        </mesh>
      ))}
    </group>
  );
}
