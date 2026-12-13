"use client";

import {
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { Html, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  Copy,
  Eye,
  Lightbulb,
  Maximize2,
  Minimize2,
  MousePointer2,
  Pause,
  Pencil,
  Play,
  RotateCcw,
  Save,
  Sparkles,
  ZoomIn,
} from "lucide-react";
import { Locale, Organism } from "@/types";

import {
  SceneLights,
  Exposure,
  SpecimenStage,
  StarParallax,
  DustField,
  EmptyChamber,
} from "./SceneAtmosphere";
import { ViewerErrorBoundary } from "./ViewerErrorBoundary";
import { ModelFromUrl } from "./ModelFromUrl";
import { AnatomyLayer } from "./AnatomyLayer";
import { anatomyByOrganism } from "@/data/anatomy";
import {
  getModelVersions,
  modelVersionLabel,
  type ResolvedModelVersion,
} from "@/lib/modelVersions";

import { BacteriaModel } from "./organisms/BacteriaModel";
import { ArchaeaModel } from "./organisms/ArchaeaModel";
import { EukaryoteModel } from "./organisms/EukaryoteModel";
import { FungiModel } from "./organisms/FungiModel";
import { PlantModel } from "./organisms/PlantModel";
import { SpongeModel } from "./organisms/SpongeModel";
import { JellyfishModel } from "./organisms/JellyfishModel";
import { EdiacaranModel } from "./organisms/EdiacaranModel";
import { TrilobiteModel } from "./organisms/TrilobiteModel";
import { InsectModel } from "./organisms/InsectModel";
import { FishModel } from "./organisms/FishModel";
import { AmphibianModel } from "./organisms/AmphibianModel";
import { TetrapodModel } from "./organisms/TetrapodModel";
import { ReptileModel } from "./organisms/ReptileModel";
import { DinosaurModel } from "./organisms/DinosaurModel";
import { BirdModel } from "./organisms/BirdModel";
import { MammalModel } from "./organisms/MammalModel";
import { WhaleModel } from "./organisms/WhaleModel";
import { HumanModel } from "./organisms/HumanModel";
import { FallbackModel } from "./organisms/FallbackModel";

interface Model3DProps {
  organism: Organism | null;
  /** Таксон без готовой модели — показать заглушку «модель скоро». */
  pending?: { ru: string; latin: string } | null;
  /** Optional so existing callers without the store keep working. */
  locale?: Locale;
  /** Height utility for embedded viewers, e.g. "h-full" in compare slots. */
  heightClass?: string;
  /** Hide the decorative "Procedural · WebGL" caption in narrow embeds. */
  showTechLabel?: boolean;
}

const COPY = {
  en: {
    hologram: "Specimen hologram",
    emptyTitle: "Chamber empty",
    emptyBody: "Select an organism on the timeline or tree to grow its hologram.",
    modelSoon: "The 3D model for this taxon is on its way via the AI 3D pipeline.",
    drag: "Drag to rotate",
    scroll: "Scroll to zoom",
    orbit: "Auto-orbit",
    procedural: "Procedural · WebGL",
    loading: "Reconstructing specimen",
    eraser: "Pencil",
    eraserHint: "Hover to glow · click to erase",
    resetModel: "Restore erased parts",
    eraserActive: "Pencil mode · hover to glow, click to erase",
    removed: "erased",
    save: "Save",
    saving: "Saving…",
    saved: "Saved",
    saveError: "Failed",
    saveHint: "Download the edited model as .glb",
    modelSource: "Model source",
    aiModel: "AI 3D",
    proceduralModel: "Anatomy",
    aiEraserHint: "Single AI mesh · Anatomy for parts",
    anatomyHint: "Hover a marker to see the organ",
    modelVersion: "3D model version",
    newModel: "New",
    oldModel: "Old",
    copyName: "Copy name",
    copiedName: "Name copied",
    copyLatinName: "Copy Latin name",
    copiedLatinName: "Latin name copied",
    stopRotation: "Stop rotation",
    startRotation: "Resume rotation",
    stopRotationShort: "Stop",
    startRotationShort: "Spin",
    boostLight: "Improve lighting",
    normalLight: "Normal lighting",
    rotateUp: "Rotate up",
    rotateDown: "Rotate down",
    rotateLeft: "Rotate left",
    rotateRight: "Rotate right",
    resetView: "Reset view",
    expandView: "Expand to fullscreen",
    collapseView: "Exit fullscreen",
  },
  ru: {
    hologram: "Голограмма образца",
    emptyTitle: "Камера пуста",
    emptyBody: "Выберите организм на шкале времени или в дереве, чтобы построить голограмму.",
    modelSoon: "3D-модель этого таксона скоро появится — будет подключена через AI 3D.",
    drag: "Перетащите — вращение",
    scroll: "Прокрутите — масштаб",
    orbit: "Автооблёт",
    procedural: "Процедурно · WebGL",
    loading: "Реконструкция образца",
    eraser: "Карандаш",
    eraserHint: "Наведение — подсветка · клик — удаление",
    resetModel: "Восстановить удалённые детали",
    eraserActive: "Режим карандаша · подсветка и удаление",
    removed: "удалено",
    save: "Сохранить",
    saving: "Сохраняю…",
    saved: "Сохранено",
    saveError: "Ошибка",
    saveHint: "Скачать отредактированную модель в .glb",
    modelSource: "Источник модели",
    aiModel: "AI 3D",
    proceduralModel: "Анатомия",
    aiEraserHint: "AI-меш цельный · «Анатомия» для частей",
    anatomyHint: "Наведите на метку, чтобы увидеть орган",
    modelVersion: "Версия 3D-модели",
    newModel: "Новая",
    oldModel: "Старая",
    copyName: "Скопировать название",
    copiedName: "Название скопировано",
    copyLatinName: "Скопировать латинское название",
    copiedLatinName: "Латинское название скопировано",
    stopRotation: "Остановить вращение",
    startRotation: "Возобновить вращение",
    stopRotationShort: "Стоп",
    startRotationShort: "Вращать",
    boostLight: "Улучшить освещение",
    normalLight: "Обычное освещение",
    rotateUp: "Повернуть вверх",
    rotateDown: "Повернуть вниз",
    rotateLeft: "Повернуть влево",
    rotateRight: "Повернуть вправо",
    resetView: "Сбросить вид",
    expandView: "Развернуть на весь экран",
    collapseView: "Свернуть",
  },
} as const;

type SaveState = "idle" | "saving" | "saved" | "error";
type ModelSource = "ai" | "procedural";

const MODEL_LABELS: Record<string, { en: string; ru: string }> = {
  bacteria: { en: "Bacteria", ru: "Бактерия" },
  archaea: { en: "Archaea", ru: "Архея" },
  eukaryote: { en: "Eukaryote", ru: "Эукариота" },
  fungi: { en: "Fungi", ru: "Гриб" },
  plant: { en: "Plant", ru: "Растение" },
  sponge: { en: "Sponge", ru: "Губка" },
  jellyfish: { en: "Jellyfish", ru: "Медуза" },
  ediacaran: { en: "Ediacaran biota", ru: "Эдиакарская биота" },
  trilobite: { en: "Trilobite", ru: "Трилобит" },
  insect: { en: "Insect", ru: "Насекомое" },
  fish: { en: "Fish", ru: "Рыба" },
  amphibian: { en: "Amphibian", ru: "Амфибия" },
  tetrapod: { en: "Tetrapod", ru: "Тетрапод" },
  reptile: { en: "Reptile", ru: "Рептилия" },
  dinosaur: { en: "Dinosaur", ru: "Динозавр" },
  bird: { en: "Bird", ru: "Птица" },
  mammal: { en: "Mammal", ru: "Млекопитающее" },
  whale: { en: "Whale", ru: "Кит" },
  human: { en: "Human", ru: "Человек" },
  fallback: { en: "Specimen", ru: "Образец" },
};

function periodLabel(organism: Organism, locale: Locale): string | null {
  if (!Number.isFinite(organism.periodStartMa)) return null;
  const start = Math.max(0, Math.round(organism.periodStartMa));
  const end = organism.periodEndMa
    ? Math.max(0, Math.round(organism.periodEndMa))
    : null;
  if (locale === "ru") {
    return end ? `${end}–${start} млн лет назад` : `${start} млн лет назад`;
  }
  return end ? `${end}–${start} Ma` : `${start} Ma`;
}

type TumbleDirection = "up" | "down" | "left" | "right";

interface TumbleCommand {
  id: number;
  axis: "horizontal" | "vertical";
  angle: number;
}

interface HoldCommand {
  id: number;
  direction: TumbleDirection;
}

const HOLD_META: Record<
  TumbleDirection,
  { axis: "horizontal" | "vertical"; sign: number }
> = {
  up: { axis: "horizontal", sign: -1 },
  down: { axis: "horizontal", sign: 1 },
  left: { axis: "vertical", sign: 1 },
  right: { axis: "vertical", sign: -1 },
};

/**
 * Handles both interactions: a tap flips exactly 90° with easing, while
 * holding an arrow turns the specimen continuously and eases to a stop on
 * release.
 */
function Tumbler({
  target,
  command,
  hold,
  resetSignal,
}: {
  target: RefObject<THREE.Group | null>;
  command: RefObject<TumbleCommand | null>;
  hold: RefObject<HoldCommand | null>;
  resetSignal: RefObject<number>;
}) {
  const camera = useThree((state) => state.camera);
  const active = useRef<{
    from: THREE.Quaternion;
    to: THREE.Quaternion;
    elapsed: number;
  } | null>(null);
  const lastId = useRef(0);
  const lastHoldId = useRef(0);
  const lastReset = useRef(0);
  const holdAxis = useRef(new THREE.Vector3());
  const velocity = useRef(0);
  const scratchAxis = useMemo(() => new THREE.Vector3(), []);
  const scratchQuaternion = useMemo(() => new THREE.Quaternion(), []);
  const DURATION = 0.48;
  const HOLD_SPEED = 2.3;

  useFrame((_, delta) => {
    if (!target.current) return;

    // A new specimen / reset stops any residual motion immediately.
    if (resetSignal.current !== lastReset.current) {
      lastReset.current = resetSignal.current;
      active.current = null;
      lastId.current = 0;
      lastHoldId.current = 0;
      velocity.current = 0;
    }

    const next = command.current;
    if (next && next.id !== lastId.current) {
      lastId.current = next.id;
      // Capture the screen axis at click time so a moving camera cannot change
      // the direction of an in-flight flip.
      const axis =
        next.axis === "horizontal"
          ? scratchAxis.setFromMatrixColumn(camera.matrixWorld, 0)
          : scratchAxis.setFromMatrixColumn(camera.matrixWorld, 1);
      const from = target.current.quaternion.clone();
      const rotation = scratchQuaternion
        .setFromAxisAngle(axis.normalize(), next.angle)
        .clone();
      active.current = {
        from,
        // World-axis rotation: qDelta * qStart.
        to: rotation.multiply(from),
        elapsed: 0,
      };
      velocity.current = 0;
    }

    // A held arrow overrides the step animation.
    const held = hold.current;
    if (held && held.id !== lastHoldId.current) {
      lastHoldId.current = held.id;
      const meta = HOLD_META[held.direction];
      const axis =
        meta.axis === "horizontal"
          ? scratchAxis.setFromMatrixColumn(camera.matrixWorld, 0)
          : scratchAxis.setFromMatrixColumn(camera.matrixWorld, 1);
      holdAxis.current.copy(axis).normalize();
      active.current = null;
      velocity.current = 0;
    }

    if (active.current) {
      const current = active.current;
      current.elapsed = Math.min(DURATION, current.elapsed + delta);
      const t = current.elapsed / DURATION;
      // Smooth acceleration and deceleration instead of a linear snap.
      const eased = t * t * (3 - 2 * t);
      target.current.quaternion
        .copy(current.from)
        .slerp(current.to, eased);
      if (t >= 1) active.current = null;
      return;
    }

    const targetSpeed = held ? HOLD_META[held.direction].sign * HOLD_SPEED : 0;
    velocity.current +=
      (targetSpeed - velocity.current) * Math.min(1, delta * 10);

    if (Math.abs(velocity.current) < 0.001) {
      velocity.current = 0;
      return;
    }
    if (holdAxis.current.lengthSq() === 0) return;

    target.current.rotateOnWorldAxis(
      holdAxis.current,
      velocity.current * delta,
    );
  });

  return null;
}

/** Spins the specimen in place; the camera itself stays under trackball control. */
function AutoSpin({
  enabled,
  target,
}: {
  enabled: boolean;
  target: RefObject<THREE.Group | null>;
}) {
  useFrame((_, delta) => {
    if (!enabled || !target.current) return;
    target.current.rotation.y += delta * 0.45;
  });
  return null;
}

function Loader({ label }: { label: string }) {
  return (
    <Html center>
      <div className="flex flex-col items-center gap-3">
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-cyan-400/20 border-t-cyan-300" />
        <div className="whitespace-nowrap font-mono text-[10px] uppercase tracking-[0.22em] text-cyan-200/70">
          {label}
        </div>
      </div>
    </Html>
  );
}

/** One switch, all nineteen model types, each with its own procedural build. */
function OrganismModel({ organism }: { organism: Organism }) {
  switch (organism.modelType) {
    case "bacteria":
      return <BacteriaModel color={organism.color} />;
    case "archaea":
      return <ArchaeaModel color={organism.color} />;
    case "eukaryote":
      return <EukaryoteModel color={organism.color} />;
    case "fungi":
      return <FungiModel color={organism.color} />;
    case "plant":
      return <PlantModel color={organism.color} />;
    case "sponge":
      return <SpongeModel color={organism.color} />;
    case "jellyfish":
      return <JellyfishModel color={organism.color} />;
    case "ediacaran":
      return <EdiacaranModel color={organism.color} />;
    case "trilobite":
      return <TrilobiteModel color={organism.color} />;
    case "insect":
      return <InsectModel color={organism.color} />;
    case "fish":
      return <FishModel color={organism.color} />;
    case "amphibian":
      return <AmphibianModel color={organism.color} />;
    case "tetrapod":
      return <TetrapodModel color={organism.color} />;
    case "reptile":
      return <ReptileModel color={organism.color} />;
    case "dinosaur":
      return <DinosaurModel color={organism.color} />;
    case "bird":
      return <BirdModel color={organism.color} />;
    case "mammal":
      return <MammalModel color={organism.color} />;
    case "whale":
      return <WhaleModel color={organism.color} />;
    case "human":
      return <HumanModel color={organism.color} />;
    default:
      return <FallbackModel color={organism.color} />;
  }
}

function FlipButton({
  direction,
  label,
  className,
  onStart,
  onEnd,
  onStep,
  children,
}: {
  direction: TumbleDirection;
  label: string;
  className: string;
  onStart: (direction: TumbleDirection) => void;
  onEnd: () => void;
  onStep: (direction: TumbleDirection) => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`flex select-none items-center justify-center text-slate-300 transition-colors hover:bg-cyan-500/20 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-400/60 ${className}`}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        onStart(direction);
      }}
      onPointerUp={(event) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
          event.currentTarget.releasePointerCapture(event.pointerId);
        }
        onEnd();
      }}
      onPointerCancel={() => onEnd()}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onStep(direction);
        }
      }}
    >
      {children}
    </button>
  );
}

function ViewerHUD({
  organism,
  pending,
  locale,
  eraserMode,
  removedCount,
  saveState,
  modelSource,
  modelVersions,
  activeModelVersionId,
  autoRotate,
  boostLighting,
  showTechLabel,
  hasModelUrl,
  hasAnatomy,
  onToggleEraser,
  onToggleAutoRotate,
  onToggleLighting,
  onTumble,
  onTumbleStart,
  onTumbleEnd,
  onResetView,
  isFullscreen,
  onToggleFullscreen,
  onResetModel,
  onSaveModel,
  onSetModelSource,
  onSelectModelVersion,
}: {
  organism: Organism | null;
  pending?: { ru: string; latin: string } | null;
  locale: Locale;
  eraserMode: boolean;
  removedCount: number;
  saveState: SaveState;
  modelSource: ModelSource;
  modelVersions: ResolvedModelVersion[];
  activeModelVersionId: string | null;
  autoRotate: boolean;
  boostLighting: boolean;
  showTechLabel: boolean;
  hasModelUrl: boolean;
  hasAnatomy: boolean;
  onToggleEraser: () => void;
  onToggleAutoRotate: () => void;
  onToggleLighting: () => void;
  onTumble: (direction: TumbleDirection) => void;
  onTumbleStart: (direction: TumbleDirection) => void;
  onTumbleEnd: () => void;
  onResetView: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onResetModel: () => void;
  onSaveModel: () => void;
  onSetModelSource: (source: ModelSource) => void;
  onSelectModelVersion: (id: string) => void;
}) {
  const copy = COPY[locale];
  const name = organism?.name[locale] ?? organism?.name.en ?? pending?.ru ?? null;
  const latinName = organism?.latinName ?? pending?.latin ?? null;
  const period = organism ? periodLabel(organism, locale) : null;
  const typeLabel = organism
    ? MODEL_LABELS[organism.modelType]?.[locale] ?? organism.modelType
    : null;

  const [copiedField, setCopiedField] = useState<"name" | "latin" | null>(null);
  const copyResetRef = useRef<number | null>(null);
  const clipboardText = [name, latinName ? `(${latinName})` : null]
    .filter(Boolean)
    .join(" ");

  useEffect(() => {
    return () => {
      if (copyResetRef.current) window.clearTimeout(copyResetRef.current);
    };
  }, []);

  const copyText = async (text: string, field: "name" | "latin") => {
    if (!text) return;

    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Clipboard API needs a secure context; fall back to a temporary field.
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      textarea.remove();
    }

    setCopiedField(field);
    if (copyResetRef.current) window.clearTimeout(copyResetRef.current);
    copyResetRef.current = window.setTimeout(() => setCopiedField(null), 1600);
  };

  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between p-4 sm:p-5">
      {/* faint scanlines for the hologram-panel feel */}
      <div
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          backgroundImage:
            "repeating-linear-gradient(0deg, transparent 0px, transparent 3px, rgba(148, 210, 255, 0.022) 3px, rgba(148, 210, 255, 0.022) 4px)",
        }}
      />

      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.3em] text-cyan-300/65">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-300/60" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-cyan-300" />
            </span>
            {copy.hologram}
          </div>

          <div className="mt-1.5 flex items-center gap-1.5">
            <h3 className="min-w-0 truncate text-[17px] font-medium tracking-tight text-slate-100 sm:text-lg">
              {name ?? copy.emptyTitle}
            </h3>
            {clipboardText ? (
              <button
                type="button"
                onClick={() => copyText(clipboardText, "name")}
                aria-label={copiedField === "name" ? copy.copiedName : copy.copyName}
                title={copiedField === "name" ? copy.copiedName : copy.copyName}
                className="pointer-events-auto flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-white/10 hover:text-cyan-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/50"
              >
                {copiedField === "name" ? (
                  <Check className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                ) : (
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
            ) : null}
          </div>
          <span className="sr-only" role="status" aria-live="polite">
            {copiedField === "name"
              ? copy.copiedName
              : copiedField === "latin"
                ? copy.copiedLatinName
                : ""}
          </span>

          <div className="mt-0.5 flex flex-wrap items-baseline gap-x-3 gap-y-0.5 text-[11px]">
            {latinName ? (
              <span className="inline-flex items-center gap-0.5">
                <span className="font-serif italic text-cyan-200/65">
                  {latinName}
                </span>
                <button
                  type="button"
                  onClick={() => copyText(latinName, "latin")}
                  aria-label={
                    copiedField === "latin"
                      ? copy.copiedLatinName
                      : copy.copyLatinName
                  }
                  title={
                    copiedField === "latin"
                      ? copy.copiedLatinName
                      : copy.copyLatinName
                  }
                  className="pointer-events-auto flex h-5 w-5 shrink-0 items-center justify-center rounded text-slate-500 transition-colors hover:bg-white/10 hover:text-cyan-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/50"
                >
                  {copiedField === "latin" ? (
                    <Check className="h-3 w-3 text-emerald-300" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3 w-3" aria-hidden="true" />
                  )}
                </button>
              </span>
            ) : null}
            {period ? (
              <span className="font-mono text-[10px] text-slate-400/80">
                {period}
              </span>
            ) : null}
          </div>
        </div>

        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleFullscreen}
              aria-label={isFullscreen ? copy.collapseView : copy.expandView}
              title={isFullscreen ? copy.collapseView : copy.expandView}
              aria-pressed={isFullscreen}
              className="pointer-events-auto flex h-7 w-7 items-center justify-center rounded-md border border-cyan-300/15 bg-slate-950/35 text-cyan-100/60 backdrop-blur-sm transition-colors hover:border-cyan-300/30 hover:text-white"
            >
              {isFullscreen ? (
                <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
            <div className="rounded-md border border-cyan-300/15 bg-slate-950/35 px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.18em] text-cyan-100/60 backdrop-blur-sm">
              {typeLabel ?? "standby"}
            </div>
          </div>

          {/* Switch between the realistic GLB and the editable procedural mesh. */}
          {organism?.modelUrl ? (
            <div
              role="group"
              aria-label={copy.modelSource}
              className="pointer-events-auto flex items-center gap-0.5 rounded-lg border border-white/10 bg-slate-950/70 p-0.5 backdrop-blur-md"
            >
              <button
                type="button"
                onClick={() => onSetModelSource("ai")}
                aria-pressed={modelSource === "ai"}
                className={`h-6 rounded-md px-1.5 text-[9px] font-semibold uppercase tracking-wide transition-colors ${
                  modelSource === "ai"
                    ? "bg-cyan-500/20 text-cyan-200"
                    : "text-slate-400 hover:bg-white/10 hover:text-white"
                }`}
              >
                {copy.aiModel}
              </button>
              <button
                type="button"
                onClick={() => onSetModelSource("procedural")}
                aria-pressed={modelSource === "procedural"}
                className={`h-6 rounded-md px-1.5 text-[9px] font-semibold uppercase tracking-wide transition-colors ${
                  modelSource === "procedural"
                    ? "bg-cyan-500/20 text-cyan-200"
                    : "text-slate-400 hover:bg-white/10 hover:text-white"
                }`}
              >
                {copy.proceduralModel}
              </button>
            </div>
          ) : null}

          {/* Old/new AI versions. The current GLB is always "New"; older
              files stay in public/models and are never overwritten. */}
          {modelSource === "ai" && modelVersions.length > 1 ? (
            <div
              role="group"
              aria-label={copy.modelVersion}
              className="pointer-events-auto flex items-center gap-0.5 rounded-lg border border-white/10 bg-slate-950/70 p-0.5 backdrop-blur-md"
            >
              {modelVersions.map((version) => {
                const olderCount = modelVersions.filter((item) => !item.isCurrent).length;
                const isActive = version.id === activeModelVersionId;
                return (
                  <button
                    key={version.id}
                    type="button"
                    title={version.label[locale]}
                    aria-pressed={isActive}
                    onClick={() => onSelectModelVersion(version.id)}
                    className={`h-6 rounded-md px-1.5 text-[9px] font-semibold uppercase tracking-wide transition-colors ${
                      isActive
                        ? "bg-cyan-500/20 text-cyan-200"
                        : "text-slate-400 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    {modelVersionLabel(version, locale, olderCount === 1)}
                  </button>
                );
              })}
            </div>
          ) : null}

          {/* Eraser tool: only shown when a specimen is present. */}
          {organism ? (
            <div className="pointer-events-auto flex items-center gap-1 rounded-lg border border-white/10 bg-slate-950/70 p-1 backdrop-blur-md">
              <button
                type="button"
                onClick={onToggleEraser}
                aria-pressed={eraserMode}
                aria-label={copy.eraser}
                title={eraserMode ? copy.eraserActive : copy.eraserHint}
                className={`flex h-7 items-center gap-1.5 rounded-md px-2 text-[10px] font-semibold uppercase tracking-wide transition-all duration-150 ${
                  eraserMode
                    ? "bg-rose-500/20 text-rose-200 shadow-[inset_0_0_0_1px_rgba(244,63,94,0.45)]"
                    : "text-slate-300 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Pencil className="h-3.5 w-3.5" />
                {copy.eraser}
              </button>

              {removedCount > 0 && (
                <button
                  type="button"
                  onClick={onSaveModel}
                  disabled={saveState === "saving"}
                  aria-label={copy.saveHint}
                  title={copy.saveHint}
                  className={`flex h-7 items-center gap-1 rounded-md px-1.5 text-[10px] font-semibold transition-colors disabled:opacity-60 ${
                    saveState === "error"
                      ? "text-rose-300 hover:bg-rose-500/10"
                      : saveState === "saved"
                        ? "text-emerald-300"
                        : "text-cyan-200 hover:bg-cyan-500/10"
                  }`}
                >
                  {saveState === "saving" ? (
                    <span className="h-3 w-3 animate-spin rounded-full border-2 border-current/30 border-t-current" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  <span className="hidden sm:inline">
                    {saveState === "saving"
                      ? copy.saving
                      : saveState === "saved"
                        ? copy.saved
                        : saveState === "error"
                          ? copy.saveError
                          : copy.save}
                  </span>
                </button>
              )}

              {removedCount > 0 && (
                <button
                  type="button"
                  onClick={onResetModel}
                  aria-label={copy.resetModel}
                  title={copy.resetModel}
                  className="flex h-7 items-center gap-1 rounded-md px-1.5 text-[10px] font-semibold text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span className="font-mono text-[9px] text-rose-200/90">
                    {removedCount}
                  </span>
                </button>
              )}
            </div>
          ) : null}
        </div>
      </div>

      {!organism ? (
        <div className="pointer-events-none absolute inset-x-0 top-[63%] flex justify-center px-6">
          <div className="flex max-w-[330px] flex-col items-center gap-1 text-center">
            <Sparkles className="h-4 w-4 text-cyan-300/60" />
            <p className="text-xs leading-relaxed text-slate-400/90">
              {pending ? copy.modelSoon : copy.emptyBody}
            </p>
          </div>
        </div>
      ) : null}

      {/* Four-way flip pad: left column up/down, right column left/right. */}
      {organism ? (
        <div className="pointer-events-auto absolute right-4 bottom-16 z-20 grid h-20 w-20 grid-cols-2 grid-rows-2 overflow-hidden rounded-xl border border-white/15 bg-slate-950/75 shadow-xl shadow-black/40 backdrop-blur-md">
          <FlipButton
            direction="up"
            label={copy.rotateUp}
            className="border-r border-b border-white/10"
            onStart={onTumbleStart}
            onEnd={onTumbleEnd}
            onStep={onTumble}
          >
            <ArrowUp className="h-4 w-4" aria-hidden="true" />
          </FlipButton>
          <FlipButton
            direction="left"
            label={copy.rotateLeft}
            className="border-b border-white/10"
            onStart={onTumbleStart}
            onEnd={onTumbleEnd}
            onStep={onTumble}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </FlipButton>
          <FlipButton
            direction="down"
            label={copy.rotateDown}
            className="border-r border-white/10"
            onStart={onTumbleStart}
            onEnd={onTumbleEnd}
            onStep={onTumble}
          >
            <ArrowDown className="h-4 w-4" aria-hidden="true" />
          </FlipButton>
          <FlipButton
            direction="right"
            label={copy.rotateRight}
            className=""
            onStart={onTumbleStart}
            onEnd={onTumbleEnd}
            onStep={onTumble}
          >
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </FlipButton>
        </div>
      ) : null}

      <div className="relative flex items-end justify-between gap-3">
        <div className="flex items-center gap-2 rounded-full border border-white/10 bg-slate-950/40 px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.14em] text-slate-400/85 backdrop-blur-sm">
          {eraserMode ? (
            <span className="flex items-center gap-1.5 text-rose-200/90">
              <Pencil className="h-3 w-3" />
              {modelSource === "ai" ? copy.aiEraserHint : copy.eraserHint}
            </span>
          ) : modelSource === "procedural" && hasAnatomy ? (
            <span className="flex items-center gap-1.5 text-cyan-200/90">
              <Eye className="h-3 w-3" />
              {copy.anatomyHint}
            </span>
          ) : (
            <>
              <span className="flex items-center gap-1.5">
                <MousePointer2 className="h-3 w-3 text-cyan-300/70" />
                {copy.drag}
              </span>
              <span className="h-3 w-px bg-white/10" />
              <span className="flex items-center gap-1.5">
                <ZoomIn className="h-3 w-3 text-cyan-300/70" />
                {copy.scroll}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          {organism ? (
            <button
              type="button"
              onClick={onToggleLighting}
              aria-pressed={boostLighting}
              aria-label={boostLighting ? copy.normalLight : copy.boostLight}
              title={boostLighting ? copy.normalLight : copy.boostLight}
              className={`pointer-events-auto flex h-7 w-7 items-center justify-center rounded-full border backdrop-blur-sm transition-colors ${
                boostLighting
                  ? "border-amber-300/50 bg-amber-400/15 text-amber-200"
                  : "border-white/10 bg-slate-950/40 text-slate-400/85 hover:border-white/20 hover:text-white"
              }`}
            >
              <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}

          {organism ? (
            <button
              type="button"
              onClick={onResetView}
              aria-label={copy.resetView}
              title={copy.resetView}
              className="pointer-events-auto flex h-7 w-7 items-center justify-center rounded-full border border-white/10 bg-slate-950/40 text-slate-400/85 backdrop-blur-sm transition-colors hover:border-white/20 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}

          {organism && !eraserMode ? (
            <button
              type="button"
              onClick={onToggleAutoRotate}
              aria-pressed={!autoRotate}
              aria-label={autoRotate ? copy.stopRotation : copy.startRotation}
              title={autoRotate ? copy.stopRotation : copy.startRotation}
              className={`pointer-events-auto flex h-7 items-center gap-1.5 rounded-full border px-3 font-mono text-[9px] uppercase tracking-[0.14em] backdrop-blur-sm transition-colors ${
                autoRotate
                  ? "border-white/10 bg-slate-950/40 text-slate-400/85 hover:border-white/20 hover:text-white"
                  : "border-cyan-400/40 bg-cyan-500/15 text-cyan-200"
              }`}
            >
              {autoRotate ? (
                <Pause className="h-3 w-3" aria-hidden="true" />
              ) : (
                <Play className="h-3 w-3" aria-hidden="true" />
              )}
              {autoRotate ? copy.stopRotationShort : copy.startRotationShort}
            </button>
          ) : null}

          {showTechLabel ? (
            <div className="hidden items-center gap-2 font-mono text-[9px] uppercase tracking-[0.18em] text-slate-500/80 sm:flex">
              <span className="h-1 w-1 rounded-full bg-violet-400/70" />
              {copy.procedural}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function Model3D({
  organism,
  pending,
  locale = "en",
  heightClass = "h-[420px]",
  showTechLabel = true,
}: Model3DProps) {
  const copy = COPY[locale];
  const [eraserMode, setEraserMode] = useState(false);
  // Rotation is off by default: the specimen stays still for inspection until
  // the visitor explicitly starts the orbit.
  const [autoRotate, setAutoRotate] = useState(false);
  const [boostLighting, setBoostLighting] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fallbackFullscreen, setFallbackFullscreen] = useState(false);
  const [removedCount, setRemovedCount] = useState(0);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [modelSource, setModelSource] = useState<ModelSource>(
    organism?.modelUrl ? "ai" : "procedural",
  );
  const [modelVersionId, setModelVersionId] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const modelGroupRef = useRef<THREE.Group>(null);
  const spinGroupRef = useRef<THREE.Group>(null);
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const tumbleCommandRef = useRef<TumbleCommand | null>(null);
  const tumbleIdRef = useRef(0);
  const holdCommandRef = useRef<HoldCommand | null>(null);
  const holdIdRef = useRef(0);
  const holdTimerRef = useRef<number | null>(null);
  const pendingDirectionRef = useRef<TumbleDirection | null>(null);
  const holdStartedRef = useRef(false);
  const resetSignalRef = useRef(0);
  const anatomyParts = organism ? anatomyByOrganism[organism.id] ?? [] : [];
  const hasAnatomy = anatomyParts.length > 0;

  // Old/new AI meshes for this specimen. Single-model taxa fall back to the
  // only version and the switch stays hidden.
  const modelVersions = useMemo(() => getModelVersions(organism), [organism]);
  const activeModelVersion =
    modelVersions.find((version) => version.id === modelVersionId) ??
    modelVersions[0] ??
    null;
  const expanded = isFullscreen || fallbackFullscreen;

  useEffect(() => {
    const onChange = () =>
      setIsFullscreen(document.fullscreenElement === containerRef.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  // CSS fallback for browsers without the Fullscreen API.
  useEffect(() => {
    if (!fallbackFullscreen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setFallbackFullscreen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [fallbackFullscreen]);

  const toggleFullscreen = async () => {
    const element = containerRef.current;
    if (!element) return;

    if (fallbackFullscreen) {
      setFallbackFullscreen(false);
      return;
    }
    if (document.fullscreenElement === element) {
      try {
        await document.exitFullscreen();
      } catch {
        // Ignore: the browser already left fullscreen.
      }
      return;
    }
    try {
      await element.requestFullscreen();
    } catch {
      setFallbackFullscreen(true);
    }
  };

  // Original emissive values of the mesh currently under the cursor, so the
  // neon hover highlight can be undone exactly.
  const highlightRef = useRef<{
    material: THREE.MeshStandardMaterial;
    emissive: THREE.Color;
    intensity: number;
  } | null>(null);

  const restoreHighlight = () => {
    const state = highlightRef.current;
    if (!state) return;
    state.material.emissive.copy(state.emissive);
    state.material.emissiveIntensity = state.intensity;
    highlightRef.current = null;
  };

  const highlightMesh = (mesh: THREE.Mesh) => {
    const material = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
    if (!material || !("emissive" in material)) return;

    const standard = material as THREE.MeshStandardMaterial;
    if (highlightRef.current?.material === standard) return;

    restoreHighlight();
    highlightRef.current = {
      material: standard,
      emissive: standard.emissive.clone(),
      intensity: standard.emissiveIntensity,
    };
    standard.emissive.set("#22d3ee");
    standard.emissiveIntensity = 2.6;
  };

  // A new specimen starts intact, unhighlighted and on its best available model.
  useEffect(() => {
    setRemovedCount(0);
    setSaveState("idle");
    setModelSource(organism?.modelUrl ? "ai" : "procedural");
    setModelVersionId(null);
    if (spinGroupRef.current) spinGroupRef.current.rotation.set(0, 0, 0);
    tumbleCommandRef.current = null;
    holdCommandRef.current = null;
    holdStartedRef.current = false;
    pendingDirectionRef.current = null;
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    resetSignalRef.current += 1;
    restoreHighlight();
  }, [organism?.id, organism?.modelUrl]);

  // Switching between AI/procedural or between old/new meshes starts a clean
  // edit session, so erased parts never carry across versions.
  useEffect(() => {
    setRemovedCount(0);
    if (spinGroupRef.current) spinGroupRef.current.rotation.set(0, 0, 0);
    tumbleCommandRef.current = null;
    holdCommandRef.current = null;
    holdStartedRef.current = false;
    pendingDirectionRef.current = null;
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    resetSignalRef.current += 1;
    restoreHighlight();
  }, [modelSource, modelVersionId]);

  // Leaving pencil mode must not leave a glowing part behind.
  useEffect(() => {
    if (!eraserMode) restoreHighlight();
  }, [eraserMode]);

  const clearHoldTimer = () => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };

  const stopTumbling = () => {
    clearHoldTimer();
    holdCommandRef.current = null;
    holdStartedRef.current = false;
    pendingDirectionRef.current = null;
    tumbleCommandRef.current = null;
    resetSignalRef.current += 1;
  };

  const resetView = () => {
    controlsRef.current?.reset();
    if (spinGroupRef.current) spinGroupRef.current.rotation.set(0, 0, 0);
    stopTumbling();
    setAutoRotate(false);
  };

  const handleTumble = (direction: TumbleDirection) => {
    const step =
      direction === "up"
        ? { axis: "horizontal" as const, angle: -Math.PI / 2 }
        : direction === "down"
          ? { axis: "horizontal" as const, angle: Math.PI / 2 }
          : direction === "left"
            ? { axis: "vertical" as const, angle: Math.PI / 2 }
            : { axis: "vertical" as const, angle: -Math.PI / 2 };

    // Manual inspection takes over from the idle spin.
    setAutoRotate(false);
    clearHoldTimer();
    holdCommandRef.current = null;
    holdStartedRef.current = false;
    pendingDirectionRef.current = null;
    tumbleIdRef.current += 1;
    tumbleCommandRef.current = { id: tumbleIdRef.current, ...step };
  };

  const handleTumbleStart = (direction: TumbleDirection) => {
    setAutoRotate(false);
    clearHoldTimer();
    pendingDirectionRef.current = direction;
    holdStartedRef.current = false;
    tumbleCommandRef.current = null;

    // A short press remains a 90° step; after 160 ms it becomes a held spin.
    holdTimerRef.current = window.setTimeout(() => {
      holdStartedRef.current = true;
      holdIdRef.current += 1;
      holdCommandRef.current = { id: holdIdRef.current, direction };
      holdTimerRef.current = null;
    }, 160);
  };

  const handleTumbleEnd = () => {
    clearHoldTimer();
    const direction = pendingDirectionRef.current;

    if (holdStartedRef.current) {
      holdCommandRef.current = null;
      holdStartedRef.current = false;
    } else if (direction) {
      handleTumble(direction);
    }
    pendingDirectionRef.current = null;
  };

  useEffect(() => {
    return () => clearHoldTimer();
  }, []);

  const handlePointerMove = (event: ThreeEvent<PointerEvent>) => {
    if (!eraserMode) return;
    const object = event.object as THREE.Mesh;
    if (!object?.isMesh || !object.visible) return;
    highlightMesh(object);
  };

  const handlePointerOut = () => {
    if (!eraserMode) return;
    restoreHighlight();
  };

  const handlePointerDown = (event: ThreeEvent<PointerEvent>) => {
    if (!eraserMode) return;
    const object = event.object as THREE.Mesh;
    if (!object?.isMesh || !object.visible) return;
    event.stopPropagation();
    restoreHighlight();
    // Hiding the mesh is the cheapest "erase": the part disappears on click
    // and the next click can reach the layer behind it.
    object.visible = false;
    setRemovedCount((count) => count + 1);
  };

  const resetModel = () => {
    restoreHighlight();
    modelGroupRef.current?.traverse((object) => {
      object.visible = true;
    });
    setRemovedCount(0);
    setSaveState("idle");
  };

  /**
   * Download the current edited specimen as a .glb. `onlyVisible` makes the
   * exporter skip every part erased with the pencil.
   */
  const saveModel = async () => {
    const group = modelGroupRef.current;
    if (!group || !organism || saveState === "saving") return;

    setSaveState("saving");
    try {
      const exporter = new GLTFExporter();
      const result = await exporter.parseAsync(group, {
        binary: true,
        onlyVisible: true,
      });

      const isBinary = result instanceof ArrayBuffer;
      const blob = isBinary
        ? new Blob([result], { type: "model/gltf-binary" })
        : new Blob([JSON.stringify(result, null, 2)], {
            type: "model/gltf+json",
          });

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      const versionSuffix = activeModelVersion ? `-${activeModelVersion.id}` : "";
      link.download = `${organism.id}${versionSuffix}-edited.${isBinary ? "glb" : "gltf"}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);

      setSaveState("saved");
      window.setTimeout(() => setSaveState("idle"), 2200);
    } catch (error) {
      console.error("Failed to export the edited model", error);
      setSaveState("error");
      window.setTimeout(() => setSaveState("idle"), 2500);
    }
  };

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden border border-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_20px_60px_-30px_rgba(34,211,238,0.25)] ${
        expanded
          ? "fixed inset-0 z-[100] h-screen w-screen rounded-none border-0 bg-[#030507]"
          : `w-full rounded-2xl ${heightClass}`
      }`}
      style={{ cursor: eraserMode ? "crosshair" : undefined }}
      onPointerLeave={restoreHighlight}
      onPointerDown={(event) => {
        if (event.button === 1) event.preventDefault();
      }}
      onMouseDown={(event) => {
        if (event.button === 1) event.preventDefault();
      }}
      onAuxClick={(event) => {
        if (event.button === 1) event.preventDefault();
      }}
    >
      {/* CSS gradient instead of a scene background keeps the canvas transparent
          and lets the panel gradient show through around the fogged geometry. */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_28%,#0b1620_0%,#060b10_48%,#030507_100%)]" />
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(34,211,238,0.05),transparent_35%,rgba(139,92,246,0.045))]" />

      <ViewerErrorBoundary locale={locale} resetKey={organism?.id ?? "empty"}>
        <Canvas
          className="!absolute inset-0"
          camera={{ position: [0, 1.15, 5.3], fov: 45, near: 0.1, far: 60 }}
          dpr={[1, 2]}
          frameloop="always"
          gl={{
            antialias: true,
            alpha: true,
            powerPreference: "high-performance",
          }}
          onCreated={({ gl }) => {
            gl.toneMapping = THREE.ACESFilmicToneMapping;
            gl.toneMappingExposure = 1.12;
          }}
        >
          <fog attach="fog" args={["#05070a", 9, 22]} />
          <SceneLights boost={boostLighting} />
          <Exposure value={boostLighting ? 1.3 : 1.12} />
          <StarParallax />
          <DustField count={150} />
          <SpecimenStage />
          <AutoSpin enabled={autoRotate && !eraserMode} target={spinGroupRef} />
          <Tumbler
            target={spinGroupRef}
            command={tumbleCommandRef}
            hold={holdCommandRef}
            resetSignal={resetSignalRef}
          />

          <Suspense fallback={<Loader label={copy.loading} />}>
            {organism ? (
              <group ref={spinGroupRef}>
                <group
                  ref={modelGroupRef}
                  onPointerMove={handlePointerMove}
                  onPointerOut={handlePointerOut}
                  onPointerDown={handlePointerDown}
                >
                  {activeModelVersion && modelSource === "ai" ? (
                    <ModelFromUrl
                      key={activeModelVersion.url}
                      url={activeModelVersion.url}
                      rotation={activeModelVersion.rotation}
                    />
                  ) : (
                    <OrganismModel key={organism.id} organism={organism} />
                  )}
                </group>

                {modelSource === "procedural" && hasAnatomy && !eraserMode ? (
                  <AnatomyLayer parts={anatomyParts} locale={locale} />
                ) : null}
              </group>
            ) : (
              <EmptyChamber />
            )}
          </Suspense>

          <OrbitControls
            ref={controlsRef}
            makeDefault
            enablePan
            enableZoom
            enableRotate={!eraserMode}
            enableDamping
            dampingFactor={0.08}
            panSpeed={0.9}
            screenSpacePanning
            minDistance={1.6}
            maxDistance={14}
            minPolarAngle={0.05}
            maxPolarAngle={Math.PI / 2 - 0.08}
            target={[0, 0, 0]}
            mouseButtons={{
              LEFT: THREE.MOUSE.ROTATE,
              MIDDLE: THREE.MOUSE.PAN,
              RIGHT: THREE.MOUSE.PAN,
            }}
          />
        </Canvas>

        <ViewerHUD
          organism={organism}
          pending={pending}
          locale={locale}
          eraserMode={eraserMode}
          removedCount={removedCount}
          saveState={saveState}
          modelSource={modelSource}
          modelVersions={modelVersions}
          activeModelVersionId={activeModelVersion?.id ?? null}
          autoRotate={autoRotate}
          boostLighting={boostLighting}
          showTechLabel={showTechLabel}
          hasModelUrl={!!organism?.modelUrl}
          hasAnatomy={hasAnatomy}
          onToggleEraser={() => setEraserMode((value) => !value)}
          onToggleAutoRotate={() => setAutoRotate((value) => !value)}
          onToggleLighting={() => setBoostLighting((value) => !value)}
          onTumble={handleTumble}
          onTumbleStart={handleTumbleStart}
          onTumbleEnd={handleTumbleEnd}
          onResetView={resetView}
          isFullscreen={expanded}
          onToggleFullscreen={toggleFullscreen}
          onResetModel={resetModel}
          onSaveModel={saveModel}
          onSetModelSource={setModelSource}
          onSelectModelVersion={setModelVersionId}
        />

        {/* Sci-fi corner brackets stay outside the WebGL tree. */}
        <div className="pointer-events-none absolute inset-3 z-10">
          <span className="absolute left-0 top-0 h-4 w-4 border-l border-t border-cyan-300/25" />
          <span className="absolute right-0 top-0 h-4 w-4 border-r border-t border-cyan-300/25" />
          <span className="absolute bottom-0 left-0 h-4 w-4 border-b border-l border-violet-300/20" />
          <span className="absolute bottom-0 right-0 h-4 w-4 border-b border-r border-violet-300/20" />
        </div>
      </ViewerErrorBoundary>

      {/* Vignette above the canvas, below the HUD text. */}
      <div className="pointer-events-none absolute inset-0 z-[5] bg-[radial-gradient(ellipse_at_center,transparent_42%,rgba(2,4,7,0.55)_100%)]" />
    </div>
  );
}
