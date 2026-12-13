"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Eye, Fin, Limb, shade } from "./shared";

interface BirdModelProps {
  color: string;
}

/**
 * Archaeopteryx-like feathered dinosaur: toothed jaws, layered wing feathers,
 * a fan of tail feathers, clawed feet and a lightweight body. Feather planes
 * are slightly overlapped to read as plumage instead of flat boards.
 */
export function BirdModel({ color }: BirdModelProps) {
  const rootRef = useRef<THREE.Group>(null);
  const wingRefs = useRef<Array<THREE.Group | null>>([]);
  const tailRef = useRef<THREE.Group>(null);

  const featherShape = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.quadraticCurveTo(0.12, 0.08, 0.32, 0.06);
    shape.quadraticCurveTo(0.55, 0.03, 0.72, 0);
    shape.quadraticCurveTo(0.52, -0.03, 0.3, -0.06);
    shape.quadraticCurveTo(0.12, -0.07, 0, 0);
    return shape;
  }, []);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (rootRef.current) {
      rootRef.current.rotation.y = Math.sin(t * 0.35) * 0.22;
      rootRef.current.position.y = Math.sin(t * 0.9) * 0.06;
    }
    wingRefs.current.forEach((g, i) => {
      if (!g) return;
      g.rotation.z = Math.sin(t * 5 + i * 0.7) * 0.28;
    });
    if (tailRef.current) {
      tailRef.current.rotation.y = Math.sin(t * 1.6) * 0.12;
    }
  });

  return (
    <group ref={rootRef} position={[0, 0.1, 0]}>
      {/* Body */}
      <mesh rotation={[0, 0, Math.PI / 2]} scale={[1, 0.55, 0.5]}>
        <capsuleGeometry args={[0.38, 1.35, 8, 20]} />
        <meshStandardMaterial color={color} roughness={0.55} />
      </mesh>
      {/* Breast */}
      <mesh position={[0.35, -0.06, 0]} scale={[0.28, 0.34, 0.28]}>
        <sphereGeometry args={[1, 20, 16]} />
        <meshStandardMaterial color={shade(color, 0.16)} roughness={0.6} />
      </mesh>

      {/* Neck */}
      <Limb
        from={[0.62, 0.14, 0]}
        to={[0.92, 0.34, 0]}
        radius={0.11}
        tipRadius={0.09}
        color={color}
        roughness={0.55}
      />

      {/* Head with toothed jaws */}
      <group position={[1.02, 0.4, 0]}>
        <mesh scale={[0.24, 0.2, 0.2]}>
          <sphereGeometry args={[1, 24, 18]} />
          <meshStandardMaterial color={color} roughness={0.5} />
        </mesh>
        {/* Upper jaw */}
        <mesh position={[0.2, 0.0, 0]} scale={[0.2, 0.06, 0.13]}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color={shade(color, -0.05)} roughness={0.55} />
        </mesh>
        {/* Lower jaw */}
        <mesh position={[0.17, -0.08, 0]} scale={[0.17, 0.04, 0.11]}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color={shade(color, -0.1)} roughness={0.6} />
        </mesh>
        {/* Teeth */}
        {[0.1, 0.18, 0.26].map((x, i) => (
          <mesh key={`tooth-${i}`} position={[x, -0.03, 0.08]} scale={[0.012, 0.035, 0.012]}>
            <coneGeometry args={[1, 1, 5]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.35} />
          </mesh>
        ))}
        {/* Eyes */}
        <Eye position={[0.08, 0.08, 0.16]} scale={0.055} />
        <Eye position={[0.08, 0.08, -0.16]} scale={0.055} />
      </group>

      {/* Wings: grouped feathers that flap */}
      {[-1, 1].map((side) => (
        <group
          key={`wing-${side}`}
          position={[0.1, 0.08, side * 0.16]}
          rotation={[side * 0.2, 0, side * 0.15]}
          ref={(el) => {
            wingRefs.current[side === -1 ? 0 : 1] = el;
          }}
        >
          {[0, 1, 2, 3].map((layer) => (
            <Fin
              key={`feather-${layer}`}
              shape={featherShape}
              depth={0.012}
              color={shade(color, 0.18 + layer * 0.03)}
              opacity={0.94}
              position={[0.12 + layer * 0.03, 0, side * (layer * 0.035)]}
              rotation={[0, side * layer * 0.08, -0.08 + layer * 0.05]}
            />
          ))}
        </group>
      ))}

      {/* Tail fan */}
      <group ref={tailRef} position={[-0.72, 0.02, 0]}>
        <Limb
          from={[0, 0, 0]}
          to={[-0.55, -0.02, 0]}
          radius={0.05}
          tipRadius={0.02}
          color={shade(color, -0.08)}
          roughness={0.6}
        />
        {[-2, -1, 0, 1, 2].map((f) => (
          <Fin
            key={`tail-feather-${f}`}
            shape={featherShape}
            depth={0.01}
            color={shade(color, 0.1)}
            opacity={0.9}
            position={[-0.52, 0, f * 0.05]}
            rotation={[0, f * 0.12, 0.02 * f]}
          />
        ))}
      </group>

      {/* Legs with claws */}
      {[-1, 1].map((side) => (
        <group key={`leg-${side}`}>
          <Limb
            from={[-0.05, -0.2, side * 0.18]}
            to={[0.02, -0.5, side * 0.2]}
            radius={0.035}
            tipRadius={0.022}
            color={shade(color, -0.1)}
            roughness={0.65}
          />
          <Limb
            from={[0.02, -0.5, side * 0.2]}
            to={[0.18, -0.52, side * 0.2]}
            radius={0.02}
            tipRadius={0.01}
            color={shade(color, -0.12)}
            roughness={0.7}
          />
          {[-1, 0, 1].map((claw) => (
            <mesh
              key={claw}
              position={[0.2, -0.53, side * 0.2 + claw * 0.03]}
              rotation={[0, 0, -0.9]}
              scale={[0.012, 0.045, 0.012]}
            >
              <coneGeometry args={[1, 1, 5]} />
              <meshStandardMaterial color="#1f2937" roughness={0.5} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}
