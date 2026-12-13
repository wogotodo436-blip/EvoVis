"use client";

import { useEffect, useRef, useState } from "react";
import { CalendarRange } from "lucide-react";
import { Section } from "@/components/ui/Section";
import { Timeline } from "@/components/timeline/Timeline";
import { ViewerSelectionBar } from "@/components/viewer3d/ViewerSelectionBar";
import type { Locale } from "@/types";

const DEFAULT_WIDTH = 896;
const MIN_WIDTH = 560;
const MAX_WIDTH = 1180;

interface TimelineResizableProps {
  locale: Locale;
  title: string;
  hint: string;
}

/** A centered timeline panel with draggable left/right edges. */
export function TimelineResizable({
  locale,
  title,
  hint,
}: TimelineResizableProps) {
  const [width, setWidth] = useState(DEFAULT_WIDTH);
  const dragRef = useRef<{
    side: "left" | "right";
    startX: number;
    startWidth: number;
  } | null>(null);

  const clamp = (value: number) => {
    const viewportMax = Math.max(MIN_WIDTH, window.innerWidth - 32);
    return Math.min(MAX_WIDTH, viewportMax, Math.max(MIN_WIDTH, value));
  };

  useEffect(() => {
    const onResize = () => {
      setWidth((current) => Math.min(current, Math.max(MIN_WIDTH, window.innerWidth - 32)));
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const startDrag = (side: "left" | "right") => (event: React.PointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { side, startX: event.clientX, startWidth: width };
  };

  const onDrag = (event: React.PointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const delta = event.clientX - drag.startX;
    // The panel stays centred: dragging one edge moves both by half the delta.
    const next =
      drag.side === "left" ? drag.startWidth - delta * 2 : drag.startWidth + delta * 2;
    setWidth(clamp(next));
  };

  const endDrag = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    dragRef.current = null;
  };

  const nudge = (side: "left" | "right", amount: number) => {
    setWidth((current) => clamp(current + (side === "left" ? -amount : amount) * 2));
  };

  const handle = (side: "left" | "right") => (
    <button
      type="button"
      aria-label={side === "left" ? "Изменить ширину слева" : "Изменить ширину справа"}
      title={`Ширина: ${width} px`}
      onPointerDown={startDrag(side)}
      onPointerMove={onDrag}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          nudge(side, -16);
        } else if (event.key === "ArrowRight") {
          event.preventDefault();
          nudge(side, 16);
        }
      }}
      className={`absolute top-1/2 z-20 hidden h-16 w-2.5 -translate-y-1/2 cursor-ew-resize touch-none items-center justify-center rounded-full border border-white/10 bg-slate-950/70 backdrop-blur-sm transition-colors hover:border-cyan-400/40 hover:bg-cyan-500/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60 lg:flex ${
        side === "left" ? "-left-1.5" : "-right-1.5"
      }`}
    >
      <span className="h-6 w-px rounded-full bg-white/30" />
    </button>
  );

  return (
    <div
      className="relative mx-auto"
      style={{ width, maxWidth: "calc(100vw - 2rem)" }}
    >
      {handle("left")}
      <Section
        id="timeline"
        icon={CalendarRange}
        title={title}
        hint={hint}
        className="h-[calc(100vh-120px)] min-h-[640px]"
        compact
      >
        <Timeline locale={locale} />
      </Section>
      {handle("right")}
      <ViewerSelectionBar locale={locale} />
    </div>
  );
}
