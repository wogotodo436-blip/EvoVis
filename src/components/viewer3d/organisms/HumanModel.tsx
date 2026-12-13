"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Eye, Limb, shade } from "./shared";

interface HumanModelProps {
  color: string;
}

const SKIN = "#e7b58c";
const SKIN_SHADOW = "#c98f63";
const HAIR = "#241710";
const CLOTH_DARK = "#1b2430";

/**
 * Anatomically readable human silhouette: articulated limbs with visible
 * joints, a shaped torso, hands with fingers, a head with nose, ears, brows
 * and hair. The clothing colour comes from the organism palette so the
 * specimen still reads as "the blue human" in the UI.
 */
export function HumanModel({ color }: HumanModelProps) {
  const rootRef = useRef<THREE.Group>(null);
  const chestRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (rootRef.current) {
      rootRef.current.rotation.y = Math.sin(t * 0.28) * 0.18;
      rootRef.current.position.y = -0.15 + Math.sin(t * 0.9) * 0.015;
    }
    if (chestRef.current) {
      const breathe = 1 + Math.sin(t * 1.5) * 0.012;
      chestRef.current.scale.set(breathe, 1, breathe);
    }
    if (headRef.current) {
      headRef.current.rotation.y = Math.sin(t * 0.45) * 0.14;
      headRef.current.rotation.z = Math.sin(t * 0.33) * 0.03;
    }
  });

  const shoulderY = 0.36;
  const hipY = -0.5;

  return (
    <group ref={rootRef} position={[0, -0.15, 0]}>
      {/* Pelvis */}
      <mesh position={[0, hipY, 0]} scale={[0.3, 0.22, 0.2]}>
        <sphereGeometry args={[1, 24, 18]} />
        <meshStandardMaterial color={CLOTH_DARK} roughness={0.75} />
      </mesh>

      {/* Torso: chest + waist */}
      <group ref={chestRef} position={[0, 0.05, 0]}>
        <mesh scale={[0.34, 0.42, 0.22]}>
          <capsuleGeometry args={[0.5, 0.65, 8, 24]} />
          <meshStandardMaterial color={color} roughness={0.55} metalness={0.05} />
        </mesh>
        {/* Slight chest plate highlight */}
        <mesh position={[0, 0.12, 0.13]} scale={[0.22, 0.18, 0.06]}>
          <sphereGeometry args={[1, 20, 14]} />
          <meshStandardMaterial color={shade(color, 0.12)} roughness={0.5} />
        </mesh>
        {/* Waist / belt */}
        <mesh position={[0, -0.33, 0]} scale={[0.25, 0.18, 0.18]}>
          <sphereGeometry args={[1, 20, 14]} />
          <meshStandardMaterial color={CLOTH_DARK} roughness={0.7} />
        </mesh>
      </group>

      {/* Neck */}
      <Limb
        from={[0, 0.44, 0]}
        to={[0, 0.7, 0]}
        radius={0.085}
        tipRadius={0.075}
        color={SKIN}
        roughness={0.6}
      />

      {/* Head */}
      <group ref={headRef} position={[0, 0.9, 0]}>
        <mesh scale={[0.185, 0.235, 0.195]}>
          <sphereGeometry args={[1, 32, 24]} />
          <meshStandardMaterial color={SKIN} roughness={0.55} />
        </mesh>
        {/* Jaw / chin */}
        <mesh position={[0, -0.12, 0.03]} scale={[0.13, 0.09, 0.14]}>
          <sphereGeometry args={[1, 20, 16]} />
          <meshStandardMaterial color={SKIN_SHADOW} roughness={0.6} />
        </mesh>
        {/* Nose */}
        <mesh position={[0, -0.01, 0.19]} scale={[0.035, 0.05, 0.04]}>
          <sphereGeometry args={[1, 12, 10]} />
          <meshStandardMaterial color={SKIN_SHADOW} roughness={0.55} />
        </mesh>
        {/* Eyes */}
        <Eye position={[0.075, 0.04, 0.165]} scale={0.026} />
        <Eye position={[-0.075, 0.04, 0.165]} scale={0.026} />
        {/* Brows */}
        <mesh position={[0.075, 0.085, 0.16]} rotation={[0, 0, -0.15]} scale={[0.055, 0.012, 0.02]}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color={HAIR} roughness={0.8} />
        </mesh>
        <mesh position={[-0.075, 0.085, 0.16]} rotation={[0, 0, 0.15]} scale={[0.055, 0.012, 0.02]}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color={HAIR} roughness={0.8} />
        </mesh>
        {/* Ears */}
        <mesh position={[0.18, 0.01, 0]} scale={[0.025, 0.055, 0.04]}>
          <sphereGeometry args={[1, 14, 12]} />
          <meshStandardMaterial color={SKIN} roughness={0.6} />
        </mesh>
        <mesh position={[-0.18, 0.01, 0]} scale={[0.025, 0.055, 0.04]}>
          <sphereGeometry args={[1, 14, 12]} />
          <meshStandardMaterial color={SKIN} roughness={0.6} />
        </mesh>
        {/* Hair cap */}
        <mesh position={[0, 0.07, -0.01]} scale={[0.19, 0.19, 0.2]}>
          <sphereGeometry args={[1, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
          <meshStandardMaterial color={HAIR} roughness={0.85} />
        </mesh>
      </group>

      {/* Arms with shoulder, elbow, wrist and fingers */}
      {[-1, 1].map((side) => (
        <group key={`arm-${side}`}>
          <mesh position={[side * 0.3, shoulderY, 0]} scale={[0.09, 0.09, 0.09]}>
            <sphereGeometry args={[1, 16, 12]} />
            <meshStandardMaterial color={color} roughness={0.55} />
          </mesh>
          <Limb
            from={[side * 0.3, shoulderY, 0]}
            to={[side * 0.47, 0.05, 0.02]}
            radius={0.07}
            tipRadius={0.06}
            color={SKIN}
            roughness={0.6}
          />
          <mesh position={[side * 0.47, 0.02, 0.02]} scale={[0.055, 0.055, 0.055]}>
            <sphereGeometry args={[1, 14, 10]} />
            <meshStandardMaterial color={SKIN} roughness={0.6} />
          </mesh>
          <Limb
            from={[side * 0.47, 0.0, 0.02]}
            to={[side * 0.53, -0.42, 0.06]}
            radius={0.055}
            tipRadius={0.042}
            color={SKIN}
            roughness={0.6}
          />
          <mesh position={[side * 0.54, -0.49, 0.07]} scale={[0.045, 0.07, 0.028]}>
            <sphereGeometry args={[1, 14, 10]} />
            <meshStandardMaterial color={SKIN} roughness={0.6} />
          </mesh>
          {[-1, 0, 1].map((f) => (
            <Limb
              key={f}
              from={[side * 0.54, -0.54, 0.065]}
              to={[side * (0.54 + f * 0.018), -0.63, 0.08]}
              radius={0.011}
              tipRadius={0.005}
              color={SKIN}
              roughness={0.7}
              radialSegments={5}
            />
          ))}
        </group>
      ))}

      {/* Legs with knee, ankle, foot and toes */}
      {[-1, 1].map((side) => (
        <group key={`leg-${side}`}>
          <Limb
            from={[side * 0.14, hipY, 0]}
            to={[side * 0.16, -0.92, 0.02]}
            radius={0.11}
            tipRadius={0.09}
            color={CLOTH_DARK}
            roughness={0.7}
          />
          <mesh position={[side * 0.16, -0.93, 0.02]} scale={[0.075, 0.075, 0.075]}>
            <sphereGeometry args={[1, 14, 10]} />
            <meshStandardMaterial color={CLOTH_DARK} roughness={0.7} />
          </mesh>
          <Limb
            from={[side * 0.16, -0.95, 0.02]}
            to={[side * 0.17, -1.33, 0]}
            radius={0.085}
            tipRadius={0.065}
            color={CLOTH_DARK}
            roughness={0.7}
          />
          <mesh position={[side * 0.17, -1.39, 0.08]} scale={[0.085, 0.05, 0.14]}>
            <sphereGeometry args={[1, 18, 12]} />
            <meshStandardMaterial color={HAIR} roughness={0.8} />
          </mesh>
          {[-1, 0, 1].map((f) => (
            <mesh
              key={f}
              position={[side * 0.17 + f * 0.035, -1.41, 0.19]}
              scale={[0.022, 0.018, 0.03]}
            >
              <sphereGeometry args={[1, 8, 8]} />
              <meshStandardMaterial color={SKIN_SHADOW} roughness={0.8} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}
