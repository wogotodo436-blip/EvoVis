"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Eye, Fin, Limb, shade } from "./shared";

interface FishModelProps {
  color: string;
}

/**
 * Fusiform fish built from a lathed body profile. Adds a forked caudal fin,
 * dorsal/anal/pelvic/pectoral fins, gill arcs, eyes and a lateral line so the
 * silhouette reads as a fish rather than a stretched capsule.
 */
export function FishModel({ color }: FishModelProps) {
  const rootRef = useRef<THREE.Group>(null);
  const tailRef = useRef<THREE.Group>(null);
  const pectoralRefs = useRef<Array<THREE.Group | null>>([]);

  const bodyGeometry = useMemo(() => {
    const profile = [
      new THREE.Vector2(0.016, -1.16),
      new THREE.Vector2(0.06, -0.98),
      new THREE.Vector2(0.12, -0.66),
      new THREE.Vector2(0.2, -0.28),
      new THREE.Vector2(0.25, 0.16),
      new THREE.Vector2(0.235, 0.56),
      new THREE.Vector2(0.16, 0.86),
      new THREE.Vector2(0.075, 1.02),
      new THREE.Vector2(0.006, 1.12),
    ];
    return new THREE.LatheGeometry(profile, 36);
  }, []);

  const tailShape = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.quadraticCurveTo(-0.24, 0.32, -0.6, 0.56);
    shape.quadraticCurveTo(-0.4, 0.18, 0, 0);
    shape.quadraticCurveTo(-0.4, -0.18, -0.6, -0.56);
    shape.quadraticCurveTo(-0.24, -0.32, 0, 0);
    return shape;
  }, []);

  const dorsalShape = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.quadraticCurveTo(0.12, 0.34, 0.42, 0.4);
    shape.quadraticCurveTo(0.3, 0.08, 0.62, 0);
    shape.closePath();
    return shape;
  }, []);

  const analShape = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.quadraticCurveTo(-0.1, -0.24, -0.36, -0.3);
    shape.quadraticCurveTo(-0.24, -0.06, -0.5, 0);
    shape.closePath();
    return shape;
  }, []);

  const pectoralShape = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.quadraticCurveTo(0.12, 0.2, 0.34, 0.16);
    shape.quadraticCurveTo(0.2, 0.02, 0.22, -0.14);
    shape.quadraticCurveTo(0.1, -0.08, 0, 0);
    return shape;
  }, []);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (rootRef.current) {
      rootRef.current.rotation.y = Math.sin(t * 0.7) * 0.28;
      rootRef.current.position.y = Math.sin(t * 1.1) * 0.06;
      rootRef.current.rotation.z = Math.sin(t * 0.5) * 0.04;
    }
    if (tailRef.current) {
      tailRef.current.rotation.y = Math.sin(t * 3.2) * 0.28;
    }
    pectoralRefs.current.forEach((g, i) => {
      if (!g) return;
      g.rotation.z = Math.sin(t * 2.2 + i * Math.PI) * 0.22;
    });
  });

  return (
    <group ref={rootRef}>
      {/* Body */}
      <mesh geometry={bodyGeometry} rotation={[0, 0, -Math.PI / 2]} scale={[1, 1, 0.56]}>
        <meshStandardMaterial
          color={color}
          roughness={0.35}
          metalness={0.18}
          emissive={shade(color, -0.15)}
          emissiveIntensity={0.08}
        />
      </mesh>
      {/* Belly */}
      <mesh
        geometry={bodyGeometry}
        rotation={[0, 0, -Math.PI / 2]}
        scale={[0.98, 0.92, 0.5]}
        position={[0, -0.03, 0]}
      >
        <meshStandardMaterial color={shade(color, 0.24)} roughness={0.45} />
      </mesh>

      {/* Eyes */}
      <Eye position={[0.86, 0.09, 0.14]} scale={0.042} />
      <Eye position={[0.86, 0.09, -0.14]} scale={0.042} />

      {/* Mouth */}
      <mesh position={[1.09, -0.03, 0]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[0.065, 0.012, 6, 18, Math.PI]} />
        <meshStandardMaterial color="#0f172a" roughness={0.5} />
      </mesh>

      {/* Gill arcs */}
      {[-1, 1].map((side) =>
        [0, 1, 2].map((i) => (
          <mesh
            key={`gill-${side}-${i}`}
            position={[0.62 - i * 0.06, 0.02, side * 0.16]}
            rotation={[0, Math.PI / 2, 0]}
            scale={[1, 1.4, 1]}
          >
            <torusGeometry args={[0.11, 0.008, 5, 16, Math.PI * 0.75]} />
            <meshStandardMaterial color={shade(color, -0.2)} roughness={0.5} />
          </mesh>
        )),
      )}

      {/* Lateral line */}
      {[-1, 1].map((side) => (
        <Limb
          key={`line-${side}`}
          from={[-0.8, 0.03, side * 0.12]}
          to={[0.78, 0.03, side * 0.09]}
          radius={0.006}
          tipRadius={0.004}
          color={shade(color, 0.2)}
          roughness={0.4}
          radialSegments={4}
        />
      ))}

      {/* Dorsal fin */}
      <Fin
        shape={dorsalShape}
        depth={0.028}
        color={shade(color, -0.06)}
        opacity={0.9}
        position={[0.05, 0.22, 0]}
      />
      {/* Anal fin */}
      <Fin
        shape={analShape}
        depth={0.024}
        color={shade(color, -0.06)}
        opacity={0.9}
        position={[-0.05, -0.2, 0]}
      />

      {/* Pectoral fins */}
      {[-1, 1].map((side) => (
        <group
          key={`pect-${side}`}
          position={[0.28, -0.06, side * 0.15]}
          rotation={[0, side * Math.PI * 0.45, side * 0.2]}
          ref={(el) => {
            pectoralRefs.current[side === -1 ? 0 : 1] = el;
          }}
        >
          <Fin
            shape={pectoralShape}
            depth={0.018}
            color={shade(color, 0.04)}
            opacity={0.85}
            position={[0, 0, 0]}
          />
        </group>
      ))}

      {/* Pelvic fins */}
      {[-1, 1].map((side) => (
        <Fin
          key={`pelvic-${side}`}
          shape={pectoralShape}
          depth={0.016}
          color={shade(color, 0.02)}
          opacity={0.8}
          position={[0.05, -0.2, side * 0.08]}
          rotation={[0, 0, side * 0.2]}
        />
      ))}

      {/* Caudal fin */}
      <group ref={tailRef} position={[-1.12, 0, 0]}>
        <Fin shape={tailShape} depth={0.02} color={shade(color, -0.04)} opacity={0.92} />
      </group>

      {/* Subtle scale shimmer: a few flattened translucent discs along the flank */}
      {[-1, 1].map((side) =>
        [0, 1, 2, 3, 4, 5].map((i) => (
          <mesh
            key={`scale-${side}-${i}`}
            position={[-0.45 + i * 0.2, 0.08 - i * 0.012, side * 0.13]}
            rotation={[0, side * 0.35, 0]}
            scale={[0.055, 0.055, 0.008]}
          >
            <sphereGeometry args={[1, 10, 8]} />
            <meshStandardMaterial
              color={shade(color, 0.3)}
              transparent
              opacity={0.22}
              roughness={0.2}
              metalness={0.3}
            />
          </mesh>
        )),
      )}
    </group>
  );
}
