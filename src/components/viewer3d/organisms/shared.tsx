"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

export type Vec3 = [number, number, number];

/**
 * Nudge a hex color in HSL space. Using it for bellies, membranes and
 * secondary body parts keeps every organism readable from a single data color.
 */
export function shade(color: string, lightness = 0, saturation = 0): string {
  const c = new THREE.Color(color);
  c.offsetHSL(0, saturation, lightness);
  return `#${c.getHexString()}`;
}

interface FloatOptions {
  /** Vertical bob height in world units. */
  amplitude?: number;
  /** Bob cycles per second-ish (radians per second). */
  speed?: number;
  /** How far the model may turn left/right around its base pose. */
  yaw?: number;
  /** Roll sway, useful for plants and jellyfish. */
  roll?: number;
  baseY?: number;
  phase?: number;
}

/**
 * Shared gentle idle motion. Writes absolute position/rotation, so the group
 * using this ref should not also receive animated transform props.
 */
export function useFloat({
  amplitude = 0.045,
  speed = 0.7,
  yaw = 0.06,
  roll = 0,
  baseY = 0,
  phase = 0,
}: FloatOptions = {}) {
  const ref = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const g = ref.current;
    if (!g) return;
    g.position.y = baseY + Math.sin(t * speed + phase) * amplitude;
    g.rotation.y = Math.sin(t * speed * 0.55 + phase) * yaw;
    g.rotation.z = Math.sin(t * speed * 0.42 + phase) * roll;
  });

  return ref;
}

interface EyeProps {
  position?: Vec3;
  scale?: number;
  color?: string;
  glow?: string;
  glowIntensity?: number;
  /** Compound eyes get a faceted, more insect-like highlight. */
  faceted?: boolean;
}

export function Eye({
  position = [0, 0, 0],
  scale = 0.085,
  color = "#071018",
  glow = "#67e8f9",
  glowIntensity = 0.45,
  faceted = false,
}: EyeProps) {
  return (
    <group position={position}>
      <mesh scale={scale}>
        {faceted ? (
          <icosahedronGeometry args={[1, 1]} />
        ) : (
          <sphereGeometry args={[1, 18, 14]} />
        )}
        <meshStandardMaterial
          color={color}
          roughness={0.16}
          metalness={0.45}
          emissive={glow}
          emissiveIntensity={glowIntensity}
        />
      </mesh>
      {/* Caught-light highlight sells the eye at this small scale. */}
      <mesh
        position={[scale * 0.36, scale * 0.4, scale * 0.82]}
        scale={scale * 0.17}
      >
        <sphereGeometry args={[1, 8, 6]} />
        <meshBasicMaterial color="#e0f2fe" />
      </mesh>
    </group>
  );
}

interface LimbProps {
  from: Vec3;
  to: Vec3;
  /** Radius at the `from` end. */
  radius?: number;
  /** Radius at the `to` end. Defaults to 70% of `radius`. */
  tipRadius?: number;
  color: string;
  roughness?: number;
  metalness?: number;
  emissive?: string;
  emissiveIntensity?: number;
  radialSegments?: number;
}

/**
 * A tapered cylinder stretched between two points. Local +Y is aligned to the
 * from -> to direction with a quaternion, which keeps limb joints simple.
 */
export function Limb({
  from,
  to,
  radius = 0.06,
  tipRadius,
  color,
  roughness = 0.6,
  metalness = 0.05,
  emissive,
  emissiveIntensity = 0,
  radialSegments = 8,
}: LimbProps) {
  const start = new THREE.Vector3(from[0], from[1], from[2]);
  const end = new THREE.Vector3(to[0], to[1], to[2]);
  const dir = new THREE.Vector3().subVectors(end, start);
  const length = Math.max(dir.length(), 0.0001);
  const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
  const quat = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    dir.normalize(),
  );

  return (
    <mesh position={mid} quaternion={quat} castShadow>
      <cylinderGeometry
        args={[tipRadius ?? radius * 0.7, radius, length, radialSegments]}
      />
      <meshStandardMaterial
        color={color}
        roughness={roughness}
        metalness={metalness}
        emissive={emissive}
        emissiveIntensity={emissiveIntensity}
      />
    </mesh>
  );
}

interface FinProps {
  /** Local coordinates for the fin outline, extruded along Z. */
  shape: THREE.Shape;
  depth?: number;
  color: string;
  opacity?: number;
  emissive?: string;
  emissiveIntensity?: number;
  position?: Vec3;
  rotation?: Vec3;
  side?: THREE.Side;
}

/** Thin extruded membrane used for fins, sails and wing outlines. */
export function Fin({
  shape,
  depth = 0.035,
  color,
  opacity = 0.92,
  emissive,
  emissiveIntensity = 0,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  side = THREE.DoubleSide,
}: FinProps) {
  return (
    <mesh position={position} rotation={rotation} scale={[1, 1, 1]}>
      <extrudeGeometry
        args={[
          shape,
          {
            depth,
            steps: 1,
            bevelEnabled: true,
            bevelSize: 0.012,
            bevelThickness: 0.012,
            bevelSegments: 1,
          },
        ]}
      />
      <meshStandardMaterial
        color={color}
        roughness={0.55}
        metalness={0.05}
        transparent={opacity < 1}
        opacity={opacity}
        emissive={emissive}
        emissiveIntensity={emissiveIntensity}
        side={side}
      />
    </mesh>
  );
}
