"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Grid, Stars } from "@react-three/drei";
import * as THREE from "three";

/**
 * Deterministic PRNG so the dust field is identical between renders/SSR.
 */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface SceneLightsProps {
  /** Studio mode: brighter, softer fill for inspecting surface detail. */
  boost?: boolean;
}

/** Key, rim and coloured fill lights tuned for the dark cyan/violet panel. */
export function SceneLights({ boost = false }: SceneLightsProps) {
  return (
    <>
      <ambientLight intensity={boost ? 0.8 : 0.32} />
      <hemisphereLight args={["#7dd3fc", "#1e1b4b", boost ? 1.05 : 0.5]} />

      <directionalLight
        position={[4.5, 6, 4]}
        intensity={boost ? 3.8 : 2.4}
        color="#e0f2fe"
      />
      <directionalLight
        position={[-4, 2.5, -3]}
        intensity={boost ? 2.5 : 1.5}
        color="#c4b5fd"
      />
      {/* Extra frontal fill only in studio mode, so the face and underside of
          the specimen are not lost in shadow when orbiting. */}
      {boost ? (
        <directionalLight
          position={[0, 2.2, 6]}
          intensity={1.9}
          color="#ffffff"
        />
      ) : null}

      {/* Point lights are physical in recent three.js, hence the high values. */}
      <pointLight
        position={[3.5, -1.5, 3]}
        intensity={boost ? 28 : 18}
        distance={12}
        decay={2}
        color="#22d3ee"
      />
      <pointLight
        position={[-3.5, 1, -2.5]}
        intensity={boost ? 38 : 26}
        distance={12}
        decay={2}
        color="#8b5cf6"
      />
      <pointLight
        position={[0, -3, 1]}
        intensity={boost ? 16 : 10}
        distance={8}
        decay={2}
        color="#0ea5e9"
      />
    </>
  );
}

/** Keep the tone-mapping exposure in sync with the lighting mode. */
export function Exposure({ value }: { value: number }) {
  const gl = useThree((state) => state.gl);
  useEffect(() => {
    gl.toneMappingExposure = value;
  }, [gl, value]);
  return null;
}

/** Two slowly counter-rotating arcs around the specimen pad. */
function StageArcs() {
  const ref = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (ref.current) ref.current.rotation.y = clock.elapsedTime * 0.045;
  });

  return (
    <group ref={ref} position={[0, -1.615, 0]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2.12, 0.007, 6, 80, Math.PI * 1.15]} />
        <meshBasicMaterial color="#22d3ee" transparent opacity={0.34} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, Math.PI * 0.75]}>
        <torusGeometry args={[2.32, 0.005, 6, 80, Math.PI * 0.6]} />
        <meshBasicMaterial color="#a78bfa" transparent opacity={0.28} />
      </mesh>
    </group>
  );
}

/**
 * The specimen pad, faint grid and contact shadow. The floor sits at y=-1.65
 * so every organism (which is authored around a -1.3..-1.5 base) appears to
 * stand on it from the fixed camera.
 */
export function SpecimenStage() {
  return (
    <>
      <Grid
        position={[0, -1.675, 0]}
        args={[18, 18]}
        cellSize={0.4}
        cellThickness={0.35}
        cellColor="#0c3b45"
        sectionSize={1.6}
        sectionThickness={0.6}
        sectionColor="#155e75"
        fadeDistance={13}
        fadeStrength={2.2}
        infiniteGrid
      />

      <mesh position={[0, -1.64, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[2.55, 72]} />
        <meshStandardMaterial
          color="#070d13"
          roughness={0.82}
          metalness={0.3}
          side={THREE.DoubleSide}
        />
      </mesh>

      <StageArcs />

      <ContactShadows
        position={[0, -1.615, 0]}
        opacity={0.5}
        scale={7}
        blur={2.6}
        far={4.2}
        resolution={256}
        color="#000000"
      />
    </>
  );
}

/** Custom particle layer; the drei Stars pass supplies the distant parallax. */
export function DustField({ count = 150 }: { count?: number }) {
  const pointsRef = useRef<THREE.Points>(null);

  const data = useMemo(() => {
    const rand = mulberry32(1337);
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    const palette = ["#67e8f9", "#a78bfa", "#bae6fd", "#c4b5fd"];
    const c = new THREE.Color();

    for (let i = 0; i < count; i++) {
      const angle = rand() * Math.PI * 2;
      const radius = 2.1 + rand() * 4.6;
      positions[i * 3] = Math.cos(angle) * radius;
      positions[i * 3 + 1] = -1.35 + rand() * 4.4;
      positions[i * 3 + 2] = Math.sin(angle) * radius;

      c.set(palette[Math.floor(rand() * palette.length)]);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    return { positions, colors, base: positions.slice() };
  }, [count]);

  useFrame(({ clock }) => {
    const points = pointsRef.current;
    if (!points) return;
    const t = clock.elapsedTime;
    const attr = points.geometry.getAttribute("position") as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;

    // Cheap per-particle drift: 150 points is negligible compared with a shader.
    for (let i = 0; i < count; i++) {
      const ix = i * 3;
      arr[ix] = data.base[ix] + Math.sin(t * 0.12 + i * 0.9) * 0.14;
      arr[ix + 1] = data.base[ix + 1] + Math.sin(t * 0.22 + i * 0.47) * 0.2;
      arr[ix + 2] = data.base[ix + 2] + Math.cos(t * 0.1 + i * 0.7) * 0.12;
    }
    attr.needsUpdate = true;
    points.rotation.y = t * 0.012;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[data.positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[data.colors, 3]} />
      </bufferGeometry>
      <pointsMaterial
        vertexColors
        size={0.032}
        sizeAttenuation
        transparent
        opacity={0.72}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

/** Distant stars slow-rotating as a group for a parallax feel. */
export function StarParallax() {
  const ref = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const g = ref.current;
    if (!g) return;
    const t = clock.elapsedTime;
    g.rotation.y = t * 0.006;
    g.rotation.x = Math.sin(t * 0.012) * 0.02;
  });

  return (
    <group ref={ref}>
      <Stars
        radius={95}
        depth={55}
        count={1400}
        factor={4.2}
        saturation={0}
        fade
        speed={0.45}
      />
    </group>
  );
}

/** Rotating "empty specimen chamber" used before an organism is selected. */
export function EmptyChamber() {
  const coreRef = useRef<THREE.Mesh>(null);
  const ringsRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (coreRef.current) {
      coreRef.current.rotation.y = t * 0.16;
      coreRef.current.rotation.x = Math.sin(t * 0.3) * 0.12;
    }
    if (ringsRef.current) {
      ringsRef.current.rotation.y = t * 0.1;
      ringsRef.current.rotation.z = Math.sin(t * 0.2) * 0.05;
    }
  });

  return (
    <group position={[0, -0.15, 0]}>
      <mesh ref={coreRef} scale={[1, 0.92, 1]}>
        <sphereGeometry args={[0.82, 24, 16]} />
        <meshBasicMaterial color="#67e8f9" wireframe toneMapped={false} />
      </mesh>
      <mesh scale={[0.72, 0.66, 0.72]}>
        <sphereGeometry args={[0.82, 20, 14]} />
        <meshBasicMaterial color="#c4b5fd" wireframe toneMapped={false} />
      </mesh>
      <group ref={ringsRef}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.18, 0.008, 6, 96]} />
          <meshBasicMaterial color="#67e8f9" toneMapped={false} />
        </mesh>
        <mesh rotation={[Math.PI / 2.6, 0.3, 0]}>
          <torusGeometry args={[1.38, 0.007, 6, 96]} />
          <meshBasicMaterial color="#c4b5fd" toneMapped={false} />
        </mesh>
      </group>
      <pointLight
        position={[0, 0, 0]}
        intensity={5}
        distance={4}
        decay={2}
        color="#22d3ee"
      />
    </group>
  );
}
