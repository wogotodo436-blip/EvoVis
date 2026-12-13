"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
} from "react";
import { evolutionStages } from "@/data/evolutionTree";
import { evolutionEvents } from "@/data/events";
import { organisms } from "@/data/organisms";
import { useAppStore } from "@/stores/appStore";
import { Locale, Organism } from "@/types";
import { Badge } from "@/components/ui/Badge";
import { Chip } from "@/components/ui/Chip";
import { cn } from "@/lib/cn";
import { Calendar, ChevronDown, ChevronUp, Info } from "lucide-react";

interface TimelineProps {
  locale: Locale;
}

const COPY: Record<
  Locale,
  {
    geologicalTime: string;
    event: string;
    containsSelected: string;
    eraLegend: string;
    eventsInCards: string;
    hint: string;
    old: string;
    now: string;
    activeEra: string;
    page: string;
    rank: Record<"eon" | "era" | "period" | "epoch", string>;
  }
> = {
  en: {
    geologicalTime: "Geological Time (Ma)",
    event: "Event",
    containsSelected: "Selected organism is here",
    eraLegend: "Bands — geological stages (height ∝ duration)",
    eventsInCards: "Events are inside stage cards",
    hint: "Hover a stage to highlight it in the tree. Click a band to jump to its page. Wheel or swipe flips whole pages. Click an organism to select it for the 3D viewer — the tab stays open.",
    old: "4,600 Ma",
    now: "now",
    activeEra: "Hover a stage",
    page: "Page",
    rank: { eon: "Eon", era: "Era", period: "Period", epoch: "Epoch" },
  },
  ru: {
    geologicalTime: "Геологическое время (млн лет)",
    event: "Событие",
    containsSelected: "Здесь выбранный организм",
    eraLegend: "Полосы — геологические этапы (высота ∝ длительности)",
    eventsInCards: "События — внутри карточек этапов",
    hint: "Наведите на этап, чтобы подсветить его в дереве. Кликните по полосе, чтобы перейти к странице этапа. Колесо или свайп перелистывают страницы целиком. Кликните по организму, чтобы выбрать его для 3D-визуализатора — вкладка останется открытой.",
    old: "4 600 млн лет",
    now: "сейчас",
    activeEra: "Наведите на этап",
    page: "Страница",
    rank: { eon: "Эон", era: "Эра", period: "Период", epoch: "Эпоха" },
  },
};

function organismById(id: string): Organism | undefined {
  return organisms.find((o) => o.id === id);
}

export function Timeline({ locale }: TimelineProps) {
  const copy = COPY[locale];
  const { selectedOrganismId, highlightedStageId, setHighlightedStage, selectOrganism } =
    useAppStore();

  // Clicking a band pins that era, so it stays highlighted after the pointer
  // leaves. Hover is a separate, temporary state.
  const [pinnedStageId, setPinnedStageId] = useState<string | null>(null);

  const selectedStage = useMemo(() => {
    if (!selectedOrganismId) return null;
    const org = organismById(selectedOrganismId);
    if (!org) return null;
    return (
      evolutionStages.find(
        (s) => org.periodStartMa <= s.startMa && org.periodStartMa >= s.endMa,
      ) ?? null
    );
  }, [selectedOrganismId]);

  const activeStageId =
    highlightedStageId ?? pinnedStageId ?? selectedStage?.id ?? null;
  const activeStage = activeStageId
    ? evolutionStages.find((s) => s.id === activeStageId) ?? null
    : null;

  const cardsViewportRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const pagesRef = useRef<number[][]>([]);
  const pageIndexRef = useRef(0);
  const wheelLockRef = useRef(0);
  const touchStartYRef = useRef<number | null>(null);

  const initialPages = useMemo(() => {
    const chunks: number[][] = [];
    for (let index = 0; index < evolutionStages.length; index += 3) {
      chunks.push(
        evolutionStages
          .slice(index, index + 3)
          .map((_, offset) => index + offset),
      );
    }
    return chunks;
  }, []);
  const [pages, setPages] = useState<number[][]>(initialPages);
  const [pageIndex, setPageIndex] = useState(0);

  useEffect(() => {
    pagesRef.current = pages;
  }, [pages]);

  useEffect(() => {
    pageIndexRef.current = pageIndex;
  }, [pageIndex]);

  // Group whole stage cards into pages that fit the current viewport. This
  // re-runs when the panel is resized or its height changes.
  const measurePages = useCallback(() => {
    const viewport = cardsViewportRef.current;
    const measure = measureRef.current;
    if (!viewport || !measure) return;

    const available = viewport.clientHeight;
    if (available < 80) return;

    const heights = Array.from(measure.children).map(
      (element) => (element as HTMLElement).getBoundingClientRect().height,
    );
    if (heights.length === 0) return;

    const gap = parseFloat(getComputedStyle(measure).rowGap) || 10;
    const next: number[][] = [];
    let current: number[] = [];
    let used = 0;

    for (let index = 0; index < heights.length; index += 1) {
      const height = heights[index];
      const prospective = current.length === 0 ? height : used + gap + height;

      if (
        current.length >= 4 ||
        (current.length >= 2 && prospective > available)
      ) {
        next.push(current);
        current = [index];
        used = height;
      } else {
        current.push(index);
        used = prospective;
      }
    }
    if (current.length > 0) next.push(current);

    const anchor = pagesRef.current[pageIndexRef.current]?.[0] ?? 0;
    const target = next.findIndex((page) => page.includes(anchor));

    setPages((previous) =>
      JSON.stringify(previous) === JSON.stringify(next) ? previous : next,
    );
    setPageIndex((current) => {
      const nextIndex =
        target >= 0 ? target : Math.min(current, Math.max(0, next.length - 1));
      return nextIndex === current ? current : nextIndex;
    });
  }, []);

  useEffect(() => {
    const viewport = cardsViewportRef.current;
    if (!viewport) return;

    const observer = new ResizeObserver(() => {
      requestAnimationFrame(measurePages);
    });
    observer.observe(viewport);

    requestAnimationFrame(measurePages);
    document.fonts?.ready.then(() => measurePages()).catch(() => undefined);

    return () => observer.disconnect();
  }, [measurePages, locale]);

  // Wheel flips exactly one page per gesture.
  useEffect(() => {
    const viewport = cardsViewportRef.current;
    if (!viewport) return;

    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaY) < 4) return;
      event.preventDefault();

      const now = performance.now();
      if (now - wheelLockRef.current < 420) return;
      wheelLockRef.current = now;

      setPageIndex((current) =>
        Math.max(
          0,
          Math.min(
            pagesRef.current.length - 1,
            current + (event.deltaY > 0 ? 1 : -1),
          ),
        ),
      );
    };

    viewport.addEventListener("wheel", onWheel, { passive: false });
    return () => viewport.removeEventListener("wheel", onWheel);
  }, []);

  const goToPage = (delta: number) => {
    setPageIndex((current) =>
      Math.max(
        0,
        Math.min(pagesRef.current.length - 1, current + delta),
      ),
    );
  };

  const goToStage = (id: string) => {
    setPinnedStageId(id);
    setHighlightedStage(id);

    const index = evolutionStages.findIndex((stage) => stage.id === id);
    const target = pagesRef.current.findIndex((page) => page.includes(index));
    if (target >= 0) setPageIndex(target);
  };

  // Delegated hover: works whether the pointer lands on the coloured band,
  // the card, its title, description or an event chip.
  const handleStageHover = (event: MouseEvent<HTMLDivElement>) => {
    const target = (event.target as HTMLElement).closest<HTMLElement>(
      "[data-stage-id]",
    );
    const id = target?.dataset.stageId;
    if (id) setHighlightedStage(id);
  };

  // Selecting an organism anywhere (tree, chips) reveals its era and lets the
  // organism's own era take over the highlight.
  const selectedStageId = selectedStage?.id;
  useEffect(() => {
    setPinnedStageId(null);
    setHighlightedStage(null);
    if (!selectedStageId) return;

    const index = evolutionStages.findIndex(
      (stage) => stage.id === selectedStageId,
    );
    const target = pagesRef.current.findIndex((page) => page.includes(index));
    if (target >= 0) setPageIndex(target);
  }, [selectedOrganismId, selectedStageId, setHighlightedStage]);

  // CSS Grid distributes the available height: every era gets at least 14px,
  // the rest is shared proportionally to its duration. Nothing overflows and
  // the last, very short eras stay clickable.
  const gridTemplateRows = evolutionStages
    .map((stage) => `minmax(14px, ${stage.startMa - stage.endMa}fr)`)
    .join(" ");

  const renderStageCard = (
    stage: (typeof evolutionStages)[number],
    measurement = false,
  ) => {
    const isActive = activeStageId === stage.id;
    const isSelectedStage = selectedStage?.id === stage.id;
    const stageEvents = evolutionEvents.filter(
      (event) => event.timeMa < stage.startMa && event.timeMa >= stage.endMa,
    );

    return (
      <div
        {...(!measurement ? { "data-stage-id": stage.id } : {})}
        className={cn(
          "relative rounded-lg border p-3 transition-colors duration-150",
          isActive
            ? "bg-cyan-500/[0.1]"
            : "border-white/[0.06] bg-white/[0.02] hover:border-white/15 hover:bg-white/[0.04]",
        )}
        style={{
          borderColor: isActive ? `${stage.color}99` : undefined,
          boxShadow: isActive
            ? `0 0 0 1px ${stage.color}55, 0 0 22px ${stage.color}22`
            : undefined,
        }}
      >
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <span
            className="inline-flex items-center gap-1.5 text-[13px] font-bold"
            style={{ color: stage.color }}
          >
            <span
              className="h-2 w-2 rounded-sm"
              style={{ backgroundColor: stage.color }}
            />
            {stage.title[locale]}
          </span>
          {isSelectedStage && (
            <Badge tone="cyan">{copy.containsSelected}</Badge>
          )}
        </div>

        <p className="mb-1.5 font-mono text-[9px] tracking-wide text-gray-500">
          {stage.rank ? `${copy.rank[stage.rank]} · ` : ""}
          {stage.startMa} → {stage.endMa} Ma
        </p>
        <p className="mb-2.5 text-[11px] leading-relaxed text-gray-400">
          {stage.description[locale]}
        </p>

        {stageEvents.length > 0 && (
          <div className="mb-2.5 flex flex-wrap gap-1">
            {stageEvents.map((event) => (
              <span
                key={event.id}
                title={event.description[locale]}
                className="inline-flex items-center gap-1 rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[9px] leading-4 text-gray-400"
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: event.color }}
                />
                {event.title[locale]}
              </span>
            ))}
          </div>
        )}

        <div className="flex flex-wrap gap-1.5">
          {stage.organismIds.map((id) => {
            const org = organismById(id);
            return (
              <Chip
                key={id}
                active={selectedOrganismId === id}
                dotColor={org?.color}
                onClick={() => selectOrganism(id)}
                title={org?.latinName ?? id}
              >
                {org?.name[locale] ?? id}
              </Chip>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="relative flex h-full flex-col">
      {/* Header row */}
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[11px] font-medium text-gray-500">
          <Calendar className="h-3.5 w-3.5 text-cyan-400/80" />
          {copy.geologicalTime}
        </div>
        <Badge tone="neutral">
          {evolutionEvents.length} {copy.event}
        </Badge>
      </div>

      {/* Legend */}
      <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-white/[0.06] bg-white/[0.02] px-2.5 py-1.5 text-[10px] text-gray-500">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-[3px] bg-gradient-to-b from-cyan-500 to-violet-600" />
          {copy.eraLegend}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full border border-[#05070a] bg-amber-400" />
          {copy.eventsInCards}
        </span>
      </div>

      {/* Active era read-out keeps the hover/click state obvious. */}
      <div className="mb-2 flex h-4 items-center justify-center">
        <span
          className="truncate text-[10px] font-semibold"
          style={{ color: activeStage?.color ?? undefined }}
        >
          {activeStage ? activeStage.title[locale] : copy.activeEra}
        </span>
      </div>

      {/* One leave handler for the whole timeline area: moving between the
          colour column and the cards must not clear the hover highlight. */}
      <div
        className="flex min-h-0 flex-1 gap-3"
        onMouseOver={handleStageHover}
        onMouseLeave={() => setHighlightedStage(pinnedStageId ?? null)}
      >
        {/* Era column */}
        <div className="flex w-12 flex-shrink-0 flex-col">
          <span className="mb-1 text-center font-mono text-[8px] leading-none text-gray-600">
            {copy.old}
          </span>

          <div
            className="grid min-h-0 flex-1 gap-[3px]"
            style={{ gridTemplateRows }}
            onBlur={(event) => {
              if (
                !event.currentTarget.contains(event.relatedTarget as Node | null)
              ) {
                setHighlightedStage(pinnedStageId ?? null);
              }
            }}
          >
            {evolutionStages.map((stage) => {
              const isActive = activeStageId === stage.id;
              const isPinned = pinnedStageId === stage.id;
              return (
                <button
                  key={stage.id}
                  type="button"
                  data-stage-id={stage.id}
                  aria-label={`${stage.title[locale]} (${stage.startMa}–${stage.endMa} Ma)`}
                  aria-pressed={isActive}
                  title={`${stage.title[locale]} (${stage.startMa}–${stage.endMa} Ma)`}
                  onClick={() => goToStage(stage.id)}
                  onFocus={() => setHighlightedStage(stage.id)}
                  className={cn(
                    "relative w-full rounded-[3px] outline-none transition-all duration-200",
                    "hover:brightness-125 focus-visible:ring-2 focus-visible:ring-cyan-300/70 focus-visible:ring-offset-1 focus-visible:ring-offset-[#05070a]",
                    isActive ? "z-10" : "",
                  )}
                  style={{
                    // Keep every era visible; dark colours at 40% opacity were
                    // easy to miss on the near-black panel.
                    backgroundColor: isActive ? stage.color : `${stage.color}99`,
                    boxShadow: isActive
                      ? `0 0 0 1.5px rgba(226,232,240,0.95), 0 0 14px ${stage.color}`
                      : isPinned
                        ? `0 0 0 1px ${stage.color}`
                        : undefined,
                    filter: isActive ? "brightness(1.12)" : undefined,
                  }}
                />
              );
            })}
          </div>

          <span className="mt-1 text-center font-mono text-[8px] leading-none text-gray-600">
            {copy.now}
          </span>
        </div>

        {/* Paged stage cards */}
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="mb-1.5 flex shrink-0 items-center justify-between gap-2">
            <span className="font-mono text-[9px] uppercase tracking-wider text-gray-600">
              {copy.page} {pageIndex + 1} / {Math.max(1, pages.length)}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label={locale === "ru" ? "Предыдущая страница" : "Previous page"}
                onClick={() => goToPage(-1)}
                disabled={pageIndex === 0}
                className="flex h-6 w-6 items-center justify-center rounded-md border border-white/10 text-gray-400 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-30"
              >
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label={locale === "ru" ? "Следующая страница" : "Next page"}
                onClick={() => goToPage(1)}
                disabled={pageIndex >= pages.length - 1}
                className="flex h-6 w-6 items-center justify-center rounded-md border border-white/10 text-gray-400 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-30"
              >
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div
            ref={cardsViewportRef}
            data-timeline-cards
            className="relative min-h-0 flex-1 touch-none overflow-hidden"
            onTouchStart={(event) => {
              touchStartYRef.current = event.touches[0]?.clientY ?? null;
            }}
            onTouchEnd={(event) => {
              const start = touchStartYRef.current;
              touchStartYRef.current = null;
              if (start === null) return;
              const end = event.changedTouches[0]?.clientY;
              if (end === undefined) return;
              const delta = end - start;
              if (Math.abs(delta) > 40) goToPage(delta < 0 ? 1 : -1);
            }}
          >
            {/* Hidden copy used only to measure natural card heights at the
                current panel width. */}
            <div
              ref={measureRef}
              aria-hidden="true"
              className="pointer-events-none invisible absolute inset-x-0 top-0 flex flex-col gap-2.5"
            >
              {evolutionStages.map((stage) => (
                <div key={stage.id}>{renderStageCard(stage, true)}</div>
              ))}
            </div>

            <div key={pageIndex} className="flex flex-col gap-2.5">
              {(pages[pageIndex] ?? []).map((index) => {
                const stage = evolutionStages[index];
                return stage ? (
                  <div key={stage.id}>{renderStageCard(stage)}</div>
                ) : null;
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-2 flex items-start gap-1.5 rounded-lg border border-white/[0.06] bg-white/[0.02] px-2.5 py-2">
        <Info className="mt-0.5 h-3 w-3 flex-shrink-0 text-gray-600" />
        <p className="text-[10px] leading-relaxed text-gray-500">{copy.hint}</p>
      </div>
    </div>
  );
}
