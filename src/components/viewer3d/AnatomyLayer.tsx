"use client";

import { useState } from "react";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import type { AnatomyPart, Locale } from "@/types";

interface AnatomyLayerProps {
  parts: AnatomyPart[];
  locale: Locale;
}

/**
 * Neon anatomy markers for the procedural models. Each marker renders a small
 * additive glow inside the body and a DOM hotspot on top. Hovering/focusing a
 * hotspot highlights it and shows a bilingual description.
 */
export function AnatomyLayer({ parts, locale }: AnatomyLayerProps) {
  const [hovered, setHovered] = useState<string | null>(null);

  if (parts.length === 0) return null;

  return (
    <group>
      {parts.map((part) => {
        const color = part.color ?? "#22d3ee";
        const isHovered = hovered === part.id;

        return (
          <group key={part.id} position={part.position}>
            {/* Additive point that reads as a glowing organ through the body. */}
            <mesh raycast={() => {}}>
              <sphereGeometry args={[isHovered ? 0.12 : 0.075, 16, 16]} />
              <meshBasicMaterial
                color={color}
                transparent
                opacity={isHovered ? 0.7 : 0.4}
                depthTest={false}
                blending={THREE.AdditiveBlending}
              />
            </mesh>
            <mesh raycast={() => {}} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[isHovered ? 0.18 : 0.13, 0.006, 8, 32]} />
              <meshBasicMaterial
                color={color}
                transparent
                opacity={isHovered ? 0.95 : 0.45}
                depthTest={false}
              />
            </mesh>

            <Html
              center
              zIndexRange={[60, 0]}
              style={{ pointerEvents: "none" }}
            >
              <div className="relative" style={{ pointerEvents: "auto" }}>
                <button
                  type="button"
                  aria-label={part.label[locale]}
                  onPointerEnter={() => setHovered(part.id)}
                  onPointerLeave={() =>
                    setHovered((current) => (current === part.id ? null : current))
                  }
                  onFocus={() => setHovered(part.id)}
                  onBlur={() =>
                    setHovered((current) => (current === part.id ? null : current))
                  }
                  onClick={() =>
                    setHovered((current) => (current === part.id ? null : part.id))
                  }
                  className="relative flex h-5 w-5 items-center justify-center rounded-full outline-none transition-transform duration-150 hover:scale-125 focus-visible:ring-2 focus-visible:ring-cyan-300/80"
                >
                  <span
                    className="absolute inset-0 animate-ping rounded-full opacity-40"
                    style={{ backgroundColor: color }}
                  />
                  <span
                    className="relative h-2.5 w-2.5 rounded-full border border-white/80"
                    style={{
                      backgroundColor: color,
                      boxShadow: `0 0 14px ${color}`,
                    }}
                  />
                </button>

                {isHovered && (
                  <div className="absolute top-1/2 left-6 z-50 w-56 max-w-[70vw] -translate-y-1/2 rounded-xl border border-white/10 bg-[#0b0f19]/95 p-3 shadow-2xl backdrop-blur-md">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: color }}
                      />
                      <p className="text-xs font-semibold text-gray-100">
                        {part.label[locale]}
                      </p>
                    </div>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-gray-300">
                      {part.description[locale]}
                    </p>
                  </div>
                )}
              </div>
            </Html>
          </group>
        );
      })}
    </group>
  );
}
