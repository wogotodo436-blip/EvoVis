"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import * as d3 from "d3";
import {
  Move,
  MousePointer2,
  Network,
  Orbit,
  RotateCcw,
  Search,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { evolutionStages, evolutionTree } from "@/data/evolutionTree";
import { organisms } from "@/data/organisms";
import { useAppStore } from "@/stores/appStore";
import { IconButton } from "@/components/ui/Button";
import type { EvolutionStage, Locale, Organism, TreeNode } from "@/types";

interface PhyloTreeProps {
  locale: Locale;
  width?: number;
  height?: number;
}

type LayoutMode = "radial" | "rectangular";

interface TreeCopy {
  searchPlaceholder: string;
  clearSearch: string;
  radial: string;
  rectangular: string;
  resetView: string;
  zoomIn: string;
  zoomOut: string;
  dragHint: string;
  branchPoint: string;
  terminalTaxon: string;
  match: string;
  selected: string;
  stageFocus: string;
  loading: string;
  noMatches: string;
  taxa: (count: number) => string;
  matches: (count: number) => string;
  ma: string;
  from: string;
  unknownPeriod: string;
  selectHint: string;
}

const COPY: Record<Locale, TreeCopy> = {
  en: {
    searchPlaceholder: "Search species or taxon…",
    clearSearch: "Clear search",
    radial: "Radial",
    rectangular: "Cladogram",
    resetView: "Reset view",
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",
    dragHint: "Drag to pan · Scroll to zoom",
    branchPoint: "Branch point",
    terminalTaxon: "Terminal taxon",
    match: "Search match",
    selected: "Selected",
    stageFocus: "Stage",
    loading: "Loading tree…",
    noMatches: "No matching taxa",
    taxa: (count) => `${count} terminal taxa`,
    matches: (count) => `${count} ${count === 1 ? "match" : "matches"}`,
    ma: "Ma",
    from: "from",
    unknownPeriod: "Period unknown",
    selectHint: "Click to select for the 3D viewer",
  },
  ru: {
    searchPlaceholder: "Найти вид или таксон…",
    clearSearch: "Очистить поиск",
    radial: "Радиальное",
    rectangular: "Кладограмма",
    resetView: "Сбросить вид",
    zoomIn: "Приблизить",
    zoomOut: "Отдалить",
    dragHint: "Перетаскивайте · Колесо — масштаб",
    branchPoint: "Узел ветвления",
    terminalTaxon: "Конечный таксон",
    match: "Совпадение",
    selected: "Выбрано",
    stageFocus: "Эра",
    loading: "Загрузка дерева…",
    noMatches: "Нет совпадений",
    taxa: (count) => `${count} конечных таксонов`,
    matches: (count) => `${count} совпадений`,
    ma: "млн лет назад",
    from: "от",
    unknownPeriod: "Период неизвестен",
    selectHint: "Нажмите, чтобы выбрать для 3D-визуализатора",
  },
};

const NUMBER_FORMAT: Record<Locale, Intl.NumberFormat> = {
  en: new Intl.NumberFormat("en-US", { maximumFractionDigits: 3 }),
  ru: new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 3 }),
};

function formatMa(value: number, locale: Locale): string {
  return NUMBER_FORMAT[locale].format(value);
}

function formatPeriod(organism: Organism | undefined, locale: Locale): string {
  if (!organism) return COPY[locale].unknownPeriod;
  const copy = COPY[locale];
  if (organism.periodEndMa !== undefined) {
    return `${formatMa(organism.periodStartMa, locale)} – ${formatMa(
      organism.periodEndMa,
      locale,
    )} ${copy.ma}`;
  }
  return `${copy.from} ${formatMa(organism.periodStartMa, locale)} ${copy.ma}`;
}

function findStageForOrganism(organism: Organism): EvolutionStage | undefined {
  return (
    evolutionStages.find(
      (stage) =>
        organism.periodStartMa <= stage.startMa &&
        organism.periodStartMa >= stage.endMa,
    ) ?? evolutionStages.find((stage) => stage.organismIds.includes(organism.id))
  );
}

function truncateLabel(value: string, maxLength = 32): string {
  return value.length > maxLength ? `${value.slice(0, maxLength - 1)}…` : value;
}

interface TreeGeometry {
  mode: LayoutMode;
  root: d3.HierarchyPointNode<TreeNode>;
  nodes: d3.HierarchyPointNode<TreeNode>[];
  links: d3.HierarchyPointLink<TreeNode>[];
  width: number;
  height: number;
  centerX: number;
  centerY: number;
  radius: number;
  marginLeft: number;
  marginTop: number;
  /** Font size that fits one terminal label per row without collisions. */
  labelFont: number;
}

interface TooltipState {
  nodeId: string;
  left: number;
  top: number;
}

/**
 * Radial / rectangular tree of life.
 *
 * D3 owns the hierarchy layout and the pan-zoom transform; React owns the SVG
 * marks so nodes can expose real focus, aria and tooltip behaviour.
 */
export function PhyloTree({
  locale,
  width = 600,
  height = 600,
}: PhyloTreeProps) {
  const copy = COPY[locale];
  const svgRef = useRef<SVGSVGElement>(null);
  const viewportRef = useRef<SVGGElement>(null);
  const treeAreaRef = useRef<HTMLDivElement>(null);
  const zoomRef = useRef<d3.ZoomBehavior<SVGSVGElement, unknown> | null>(null);
  const glowId = `phylo-glow-${useId().replace(/:/g, "")}`;

  const selectedOrganismId = useAppStore((s) => s.selectedOrganismId);
  const selectOrganism = useAppStore((s) => s.selectOrganism);
  const highlightedStageId = useAppStore((s) => s.highlightedStageId);

  const [mounted, setMounted] = useState(false);
  // Cladogram is the default: with 20+ taxa it keeps every label on its own
  // row instead of crowding the circumference of a radial tree.
  const [layoutMode, setLayoutMode] = useState<LayoutMode>("rectangular");
  const [query, setQuery] = useState("");
  const [measured, setMeasured] = useState({ width, height });
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [focusedNodeId, setFocusedNodeId] = useState<string | null>(null);
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Keep the drawing in sync with the space the layout actually gives us.
  useEffect(() => {
    if (!mounted) return;
    const element = treeAreaRef.current;
    if (!element) return;

    const updateSize = () => {
      const rect = element.getBoundingClientRect();
      if (rect.width < 40 || rect.height < 40) return;
      setMeasured((previous) =>
        Math.abs(previous.width - rect.width) < 1 &&
        Math.abs(previous.height - rect.height) < 1
          ? previous
          : { width: rect.width, height: rect.height },
      );
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(element);
    return () => observer.disconnect();
  }, [mounted]);

  const organismMap = useMemo(
    () => new Map<string, Organism>(organisms.map((organism) => [organism.id, organism])),
    [],
  );
  const stageMap = useMemo(
    () => new Map<string, EvolutionStage>(evolutionStages.map((stage) => [stage.id, stage])),
    [],
  );
  const highlightedStage = highlightedStageId
    ? stageMap.get(highlightedStageId) ?? null
    : null;

  const normalizedQuery = query.trim().toLocaleLowerCase(locale);
  const queryActive = normalizedQuery.length > 0;

  const geometry = useMemo<TreeGeometry>(() => {
    const layoutWidth = Math.max(280, measured.width);
    const layoutHeight = Math.max(280, measured.height);
    const root = d3
      .hierarchy<TreeNode>(evolutionTree, (node) => node.children)
      .sort((a, b) =>
        a.data.name[locale].localeCompare(b.data.name[locale], locale),
      );

    if (layoutMode === "radial") {
      // Leave a tighter outer margin so the circumference (and therefore the
      // angular gap between labels) is as large as possible.
      const radius = Math.max(72, Math.min(layoutWidth, layoutHeight) / 2 - 42);
      d3.tree<TreeNode>()
        .size([2 * Math.PI, radius])
        .separation((a, b) => (a.parent === b.parent ? 1.5 : 2.6) / a.depth)(
        root,
      );
      const pointRoot = root as unknown as d3.HierarchyPointNode<TreeNode>;
      return {
        mode: "radial",
        root: pointRoot,
        nodes: pointRoot.descendants(),
        links: pointRoot.links(),
        width: layoutWidth,
        height: layoutHeight,
        centerX: layoutWidth / 2,
        centerY: layoutHeight / 2 + 2,
        radius,
        marginLeft: 0,
        marginTop: 0,
        labelFont: 9,
      };
    }

    // More room on both sides: internal labels sit above their nodes and
    // terminal labels need a wide right margin so long species names fit.
    const marginLeft = Math.max(64, layoutWidth * 0.1);
    const marginTop = 24;
    const marginRight = Math.min(210, Math.max(140, layoutWidth * 0.34));
    // Reserve room for the pinned legend so the last rows are never hidden
    // underneath it.
    const marginBottom = 48;
    const innerWidth = Math.max(120, layoutWidth - marginLeft - marginRight);
    const innerHeight = Math.max(160, layoutHeight - marginTop - marginBottom);

    d3.tree<TreeNode>()
      .size([innerHeight, innerWidth])
      // Wider gaps between clades keep 20+ terminal labels from touching.
      .separation((a, b) => (a.parent === b.parent ? 1.6 : 2.2))(root);

    const pointRoot = root as unknown as d3.HierarchyPointNode<TreeNode>;

    // d3 only separates nodes at the same depth, so leaves from different
    // clades can share a row and their labels collide. Give every terminal
    // taxon its own evenly spaced row, then re-centre each ancestor over its
    // children. The order of leaves stays alphabetical.
    const leaves = pointRoot.leaves();
    const rowGap = leaves.length > 1 ? innerHeight / (leaves.length - 1) : innerHeight;
    leaves.forEach((leaf, index) => {
      leaf.x = index * rowGap;
    });

    const internalNodes = pointRoot
      .descendants()
      .filter((node) => node.children && node.children.length > 0)
      .sort((a, b) => b.depth - a.depth);
    for (const node of internalNodes) {
      const children = node.children;
      if (!children || children.length === 0) continue;
      const first = children[0];
      const last = children[children.length - 1];
      node.x = (first.x + last.x) / 2;
    }

    // Keep the label height below the row pitch, even in a short panel.
    const labelFont = Math.max(7, Math.min(10.5, rowGap * 0.7));

    return {
      mode: "rectangular",
      root: pointRoot,
      nodes: pointRoot.descendants(),
      links: pointRoot.links(),
      width: layoutWidth,
      height: layoutHeight,
      centerX: marginLeft,
      centerY: marginTop,
      radius: 0,
      marginLeft,
      marginTop,
      labelFont,
    };
  }, [layoutMode, locale, measured.height, measured.width]);

  const highlightedOrganismIds = useMemo(
    () => new Set(highlightedStage?.organismIds ?? []),
    [highlightedStage],
  );

  // Search matches use the visible tree name plus the linked organism name and
  // Latin name, which makes scientific names findable too.
  const searchInfo = useMemo(() => {
    const matchIds = new Set<string>();
    if (!queryActive) return { matchIds, visibleIds: matchIds, count: 0 };

    for (const node of geometry.nodes) {
      const organism = organismMap.get(node.data.organismId);
      const haystacks = [
        node.data.name[locale],
        organism?.name[locale],
        organism?.latinName,
      ];
      if (
        haystacks.some((value) =>
          value?.toLocaleLowerCase(locale).includes(normalizedQuery),
        )
      ) {
        matchIds.add(node.data.id);
      }
    }

    const visibleIds = new Set<string>();
    for (const node of geometry.nodes) {
      if (!matchIds.has(node.data.id)) continue;
      let current: d3.HierarchyPointNode<TreeNode> | null = node;
      while (current) {
        visibleIds.add(current.data.id);
        current = current.parent;
      }
    }

    return { matchIds, visibleIds, count: matchIds.size };
  }, [geometry.nodes, locale, normalizedQuery, organismMap, queryActive]);

  const selectionInfo = useMemo(() => {
    const selectedNodeIds = new Set<string>();
    const visibleIds = new Set<string>();
    if (!selectedOrganismId) {
      return { active: false, selectedNodeIds, visibleIds };
    }

    for (const node of geometry.nodes) {
      if (node.data.organismId !== selectedOrganismId) continue;
      selectedNodeIds.add(node.data.id);

      let current: d3.HierarchyPointNode<TreeNode> | null = node;
      while (current) {
        visibleIds.add(current.data.id);
        current = current.parent;
      }

      // Keep the selected organism's descendants legible as well. The
      // unrelated branches are the ones that should recede.
      const descendants = [...(node.children ?? [])];
      while (descendants.length > 0) {
        const child = descendants.pop();
        if (!child) continue;
        visibleIds.add(child.data.id);
        if (child.children) descendants.push(...child.children);
      }
    }

    return {
      active: selectedNodeIds.size > 0,
      selectedNodeIds,
      visibleIds,
    };
  }, [geometry.nodes, selectedOrganismId]);

  const stageFocusInfo = useMemo(() => {
    const visibleIds = new Set<string>();
    if (!highlightedStage || highlightedOrganismIds.size === 0) {
      return { active: false, visibleIds };
    }

    for (const node of geometry.nodes) {
      if (!highlightedOrganismIds.has(node.data.organismId)) continue;
      let current: d3.HierarchyPointNode<TreeNode> | null = node;
      while (current) {
        visibleIds.add(current.data.id);
        current = current.parent;
      }
    }

    return { active: visibleIds.size > 0, visibleIds };
  }, [geometry.nodes, highlightedOrganismIds, highlightedStage]);

  const focusKind: "search" | "selection" | "stage" | null = queryActive
    ? "search"
    : selectionInfo.active
      ? "selection"
      : stageFocusInfo.active
        ? "stage"
        : null;

  const focusVisibleIds =
    focusKind === "search"
      ? searchInfo.visibleIds
      : focusKind === "selection"
        ? selectionInfo.visibleIds
        : focusKind === "stage"
          ? stageFocusInfo.visibleIds
          : null;

  const activeLinkColor =
    focusKind === "search"
      ? "#34d399"
      : focusKind === "selection"
        ? "#22d3ee"
        : focusKind === "stage" && highlightedStage
          ? highlightedStage.color
          : "#64748b";

  const terminalCount = useMemo(
    () => geometry.nodes.filter((node) => !node.children).length,
    [geometry.nodes],
  );

  // Internal clade labels sit above their nodes. When one would run into a
  // terminal label, keep it for hover/focus but remove it from the static
  // view. Their names remain in the tooltip.
  const hiddenInternalLabels = useMemo(() => {
    const hidden = new Set<string>();
    if (geometry.mode !== "rectangular") return hidden;

    const font = geometry.labelFont;
    const maxLength = terminalCount > 28 ? 22 : 24;
    const widthOf = (value: string) =>
      truncateLabel(value, maxLength).length * font * 0.6;

    const leafBoxes = geometry.nodes
      .filter((node) => !node.children)
      .map((node) => {
        const width = widthOf(node.data.name[locale]);
        const x0 = node.y + 10;
        const baseline = node.x + font * 0.31;
        return { x0, x1: x0 + width, y0: baseline - font, y1: baseline + 2 };
      });

    // A clade label should not sit on a node dot either.
    const nodeBoxes = geometry.nodes.map((node) => ({
      x0: node.y - 5.5,
      x1: node.y + 5.5,
      y0: node.x - 5.5,
      y1: node.x + 5.5,
    }));

    // Domain labels are placed to the left of their nodes and stay visible.
    const domainBoxes = geometry.nodes
      .filter((node) => node.children && node.depth === 1)
      .map((node) => {
        const width = widthOf(node.data.name[locale]);
        const baseline = node.x + font * 0.31;
        return {
          x0: node.y - 10 - width,
          x1: node.y - 10,
          y0: baseline - font,
          y1: baseline + 2,
        };
      });

    const intersects = (
      box: { x0: number; x1: number; y0: number; y1: number },
      other: { x0: number; x1: number; y0: number; y1: number },
    ) =>
      box.x0 < other.x1 &&
      box.x1 > other.x0 &&
      box.y0 < other.y1 &&
      box.y1 > other.y0;

    for (const node of geometry.nodes) {
      // Depth 1 is the domain rail and is always visible; the root sits above.
      if (!node.children || node.depth > 2 || node.depth === 1) continue;
      const half = widthOf(node.data.name[locale]) / 2;
      const baseline = node.x - font * (node.depth === 0 ? 1.2 : 0.8);
      const box = {
        x0: node.y - half - 1,
        x1: node.y + half + 1,
        y0: baseline - font - 1,
        y1: baseline + 2,
      };
      const collides =
        leafBoxes.some((leaf) => intersects(box, leaf)) ||
        nodeBoxes.some((dot) => intersects(box, dot)) ||
        domainBoxes.some((domain) => intersects(box, domain));
      if (collides) hidden.add(node.data.id);
    }

    return hidden;
  }, [geometry.labelFont, geometry.mode, geometry.nodes, locale, terminalCount]);

  const radialLink = useMemo(
    () =>
      d3
        .linkRadial<
          d3.HierarchyPointLink<TreeNode>,
          d3.HierarchyPointNode<TreeNode>
        >()
        .angle((node) => node.x)
        .radius((node) => node.y),
    [],
  );

  // D3 handles gesture recognition and writes the transform straight to the
  // viewport group, so pointer movement never re-renders the whole tree.
  useEffect(() => {
    if (!mounted || !svgRef.current || !viewportRef.current) return;

    const svg = d3.select(svgRef.current);
    const viewport = d3.select(viewportRef.current);
    const zoom = d3
      .zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.4, 4])
      .extent([
        [0, 0],
        [geometry.width, geometry.height],
      ])
      .translateExtent([
        [-geometry.width * 0.2, -geometry.height * 0.2],
        [geometry.width * 1.2, geometry.height * 1.2],
      ])
      .on("zoom", (event: d3.D3ZoomEvent<SVGSVGElement, unknown>) => {
        viewport.attr("transform", event.transform.toString());
      });

    svg.call(zoom);
    svg.call(zoom.transform, d3.zoomIdentity);
    // Double-click zoom is easy to trigger accidentally; the reset button is
    // the explicit way back.
    svg.on("dblclick.zoom", null);
    zoomRef.current = zoom;

    return () => {
      svg.on(".zoom", null);
      zoomRef.current = null;
    };
  }, [geometry.height, geometry.width, mounted]);

  const animateZoom = useCallback(
    (action: "in" | "out" | "reset") => {
      const element = svgRef.current;
      const zoom = zoomRef.current;
      if (!element || !zoom) return;

      setTooltip(null);
      const selection = d3.select(element).transition().duration(320).ease(d3.easeCubicOut);
      if (action === "reset") {
        selection.call(zoom.transform, d3.zoomIdentity);
      } else {
        selection.call(zoom.scaleBy, action === "in" ? 1.35 : 0.74);
      }
    },
    [],
  );

  const positionTooltip = useCallback(
    (nodeId: string, clientX: number, clientY: number) => {
      const area = treeAreaRef.current;
      if (!area) return;
      const rect = area.getBoundingClientRect();
      const tooltipWidth = Math.max(190, Math.min(260, rect.width - 24));
      const estimatedHeight = 152;
      const margin = 8;

      let left = clientX - rect.left + 16;
      if (left + tooltipWidth > rect.width - margin) {
        left = clientX - rect.left - tooltipWidth - 16;
      }
      left = Math.max(margin, Math.min(left, rect.width - tooltipWidth - margin));

      let top = clientY - rect.top + 16;
      if (top + estimatedHeight > rect.height - margin) {
        top = clientY - rect.top - estimatedHeight - 14;
      }
      top = Math.max(margin, top);

      setTooltip({ nodeId, left, top });
    },
    [],
  );

  const handleNodeSelect = useCallback(
    (node: d3.HierarchyPointNode<TreeNode>) => {
      const organismId = node.data.organismId;
      selectOrganism(selectedOrganismId === organismId ? null : organismId);
    },
    [selectOrganism, selectedOrganismId],
  );

  const handleNodeFocus = useCallback(
    (
      node: d3.HierarchyPointNode<TreeNode>,
      event: React.FocusEvent<SVGGElement>,
    ) => {
      setFocusedNodeId(node.data.id);
      const circle = event.currentTarget.querySelector("circle");
      const rect = (circle ?? event.currentTarget).getBoundingClientRect();
      positionTooltip(
        node.data.id,
        rect.left + rect.width / 2,
        rect.top + rect.height / 2,
      );
    },
    [positionTooltip],
  );

  const tooltipNode = tooltip
    ? geometry.nodes.find((node) => node.data.id === tooltip.nodeId) ?? null
    : null;
  const tooltipOrganism = tooltipNode
    ? organismMap.get(tooltipNode.data.organismId)
    : undefined;
  const tooltipStage = tooltipOrganism
    ? findStageForOrganism(tooltipOrganism)
    : undefined;

  if (!mounted) {
    return (
      <div className="flex h-full min-h-[320px] w-full animate-pulse items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03]">
        <span className="text-sm text-gray-600">{copy.loading}</span>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-[340px] w-full flex-col">
      {/* Toolbar: search + layout + zoom controls */}
      <div className="mb-2 flex items-center gap-1.5">
        <div className="relative min-w-[120px] flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-gray-500"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={copy.searchPlaceholder}
            aria-label={copy.searchPlaceholder}
            spellCheck={false}
            className="h-8 w-full rounded-lg border border-white/10 bg-white/[0.04] pr-8 pl-8 text-xs text-gray-200 outline-none transition-colors duration-150 placeholder:text-gray-600 hover:border-white/20 hover:bg-white/[0.06] focus:border-cyan-500/50 focus:bg-white/[0.07] focus:ring-2 focus:ring-cyan-400/30"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label={copy.clearSearch}
              title={copy.clearSearch}
              className="absolute top-1/2 right-1.5 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-md text-gray-500 transition hover:bg-white/10 hover:text-gray-200"
            >
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          )}
        </div>

        <div
          role="group"
          aria-label={copy.radial + " / " + copy.rectangular}
          className="flex shrink-0 items-center gap-0.5 rounded-lg border border-white/10 bg-white/[0.03] p-0.5"
        >
          <IconButton
            size="sm"
            variant={layoutMode === "radial" ? "outline" : "ghost"}
            icon={Orbit}
            label={copy.radial}
            aria-pressed={layoutMode === "radial"}
            onClick={() => {
              setLayoutMode("radial");
              setTooltip(null);
            }}
          />
          <IconButton
            size="sm"
            variant={layoutMode === "rectangular" ? "outline" : "ghost"}
            icon={Network}
            label={copy.rectangular}
            aria-pressed={layoutMode === "rectangular"}
            onClick={() => {
              setLayoutMode("rectangular");
              setTooltip(null);
            }}
          />
        </div>

        <div className="flex shrink-0 items-center gap-0.5 rounded-lg border border-white/10 bg-white/[0.03] p-0.5">
          <IconButton
            size="sm"
            icon={ZoomOut}
            label={copy.zoomOut}
            onClick={() => animateZoom("out")}
          />
          <IconButton
            size="sm"
            icon={RotateCcw}
            label={copy.resetView}
            onClick={() => animateZoom("reset")}
          />
          <IconButton
            size="sm"
            icon={ZoomIn}
            label={copy.zoomIn}
            onClick={() => animateZoom("in")}
          />
        </div>
      </div>

      <div className="mb-1 flex items-center justify-between gap-2 text-[10px] leading-tight text-gray-500">
        <span aria-live="polite" className={queryActive && searchInfo.count === 0 ? "text-rose-300" : ""}>
          {queryActive
            ? searchInfo.count === 0
              ? copy.noMatches
              : copy.matches(searchInfo.count)
            : `${copy[layoutMode]} · ${copy.taxa(terminalCount)}`}
        </span>
        <span className="hidden shrink-0 items-center gap-3 sm:flex">
          <span className="inline-flex items-center gap-1">
            <Move className="h-3 w-3" aria-hidden="true" />
            {copy.dragHint}
          </span>
          <span className="inline-flex items-center gap-1 text-cyan-300/70">
            <MousePointer2 className="h-3 w-3" aria-hidden="true" />
            {copy.selectHint}
          </span>
        </span>
      </div>

      <div
        ref={treeAreaRef}
        className="relative min-h-0 flex-1 overflow-hidden rounded-2xl border border-white/10 bg-white/[0.02]"
      >
        <svg
          ref={svgRef}
          width="100%"
          height="100%"
          viewBox={`0 0 ${geometry.width} ${geometry.height}`}
          preserveAspectRatio="xMidYMid meet"
          role="group"
          aria-label={copy[layoutMode]}
          onPointerDown={() => {
            if (tooltip) setTooltip(null);
          }}
          onWheel={() => {
            if (tooltip) setTooltip(null);
          }}
          className="h-full w-full touch-none select-none"
        >
          <defs>
            <filter
              id={glowId}
              x="-80%"
              y="-80%"
              width="260%"
              height="260%"
            >
              <feGaussianBlur stdDeviation="3.2" result="coloredBlur" />
              <feMerge>
                <feMergeNode in="coloredBlur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <g ref={viewportRef}>
            <g
              transform={
                geometry.mode === "radial"
                  ? `translate(${geometry.centerX}, ${geometry.centerY})`
                  : undefined
              }
            >
              {/* Branches */}
              <g fill="none" strokeLinecap="round">
                {geometry.links.map((link) => {
                  const isActive = focusVisibleIds
                    ? focusVisibleIds.has(link.source.data.id) &&
                      focusVisibleIds.has(link.target.data.id)
                    : true;
                  const path =
                    geometry.mode === "radial"
                      ? radialLink(link) ?? ""
                      : (() => {
                          const sx = geometry.centerX + link.source.y;
                          const sy = geometry.centerY + link.source.x;
                          const tx = geometry.centerX + link.target.y;
                          const ty = geometry.centerY + link.target.x;
                          const midX = (sx + tx) / 2;
                          return `M${sx},${sy}C${midX},${sy} ${midX},${ty} ${tx},${ty}`;
                        })();

                  return (
                    <path
                      key={`${link.source.data.id}-${link.target.data.id}`}
                      d={path}
                      stroke={focusVisibleIds && isActive ? activeLinkColor : "#64748b"}
                      strokeOpacity={
                        focusVisibleIds
                          ? isActive
                            ? 0.62
                            : 0.06
                          : 0.26
                      }
                      strokeWidth={focusVisibleIds && isActive ? 1.6 : 1.1}
                      vectorEffect="non-scaling-stroke"
                      style={{
                        transition:
                          "stroke 200ms ease, stroke-opacity 200ms ease, stroke-width 200ms ease",
                      }}
                    />
                  );
                })}
              </g>

              {/* Nodes */}
              {geometry.nodes.map((node) => {
                const isSelected =
                  selectedOrganismId !== null &&
                  node.data.organismId === selectedOrganismId;
                const isMatch = searchInfo.matchIds.has(node.data.id);
                const isHovered = hoveredNodeId === node.data.id;
                const isFocused = focusedNodeId === node.data.id;
                const isStageHighlighted = highlightedOrganismIds.has(
                  node.data.organismId,
                );
                const dimmed = focusVisibleIds
                  ? !focusVisibleIds.has(node.data.id)
                  : false;

                const baseRadius = node.depth === 0 ? 6 : node.children ? 4.4 : 3.2;
                const radius = isSelected
                  ? baseRadius + 3.2
                  : isHovered || isFocused
                    ? baseRadius + 1.8
                    : baseRadius;
                const fill = isSelected
                  ? "#a5f3fc"
                  : isMatch
                    ? "#34d399"
                    : node.children
                      ? "#22d3ee"
                      : "#fbbf24";

                const organism = organismMap.get(node.data.organismId);
                const nodeName = node.data.name[locale];
                const organismName = organism?.name[locale] ?? nodeName;
                const period = formatPeriod(organism, locale);
                const stage = organism ? findStageForOrganism(organism) : undefined;
                const accessibleLabel = [
                  organismName,
                  nodeName !== organismName ? nodeName : null,
                  period,
                  stage?.title[locale] ?? null,
                  isSelected ? copy.selected : null,
                ]
                  .filter(Boolean)
                  .join(", ");

                const radialTransform =
                  geometry.mode === "radial"
                    ? `rotate(${(node.x * 180) / Math.PI - 90}) translate(${node.y}, 0)`
                    : `translate(${geometry.centerX + node.y}, ${geometry.centerY + node.x})`;
                const isLeftHalf =
                  geometry.mode === "radial" && node.x >= Math.PI;
                const isInternal = !!node.children;
                // Domain labels sit on the branch to the left of their node,
                // where no terminal label can reach them.
                const isDomain =
                  geometry.mode === "rectangular" &&
                  isInternal &&
                  node.depth === 1;
                const textX =
                  geometry.mode === "radial"
                    ? node.x < Math.PI === !node.children
                      ? 9
                      : -9
                    : isDomain
                      ? -10
                      : isInternal
                        ? 0
                        : 10;
                const textAnchor =
                  geometry.mode === "radial"
                    ? node.x < Math.PI === !node.children
                      ? "start"
                      : "end"
                    : isDomain
                      ? "end"
                      : isInternal
                        ? "middle"
                        : "start";
                // Clade labels sit above their node; the root gets extra
                // clearance from its larger circle.
                const textDy =
                  geometry.mode === "rectangular" && isInternal
                    ? isDomain
                      ? "0.31em"
                      : node.depth === 0
                        ? "-1.2em"
                        : "-0.8em"
                    : "0.31em";
                const showPermanentLabel =
                  geometry.mode === "radial"
                    ? !node.children || node.depth === 0
                    : !node.children ||
                      (node.depth <= 2 &&
                        !hiddenInternalLabels.has(node.data.id));

                return (
                  <g
                    key={node.data.id}
                    transform={radialTransform}
                    role="button"
                    tabIndex={0}
                    aria-label={accessibleLabel}
                    aria-pressed={isSelected}
                    opacity={dimmed ? 0.16 : 1}
                    style={{
                      cursor: "pointer",
                      transition: "opacity 200ms ease",
                    }}
                    onPointerEnter={(event) => {
                      setHoveredNodeId(node.data.id);
                      positionTooltip(
                        node.data.id,
                        event.clientX,
                        event.clientY,
                      );
                    }}
                    onPointerLeave={() => {
                      setHoveredNodeId(null);
                      setTooltip(null);
                    }}
                    onFocus={(event) => handleNodeFocus(node, event)}
                    onBlur={() => {
                      setFocusedNodeId(null);
                      setTooltip(null);
                    }}
                    onClick={() => handleNodeSelect(node)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        handleNodeSelect(node);
                      }
                    }}
                    className="outline-none"
                  >
                    {/* Generous invisible hit target, especially useful for leaves. */}
                    <circle r={13} fill="transparent" />

                    {isStageHighlighted && highlightedStage && (
                      <circle
                        r={radius + 4.5}
                        fill="none"
                        stroke={highlightedStage.color}
                        strokeOpacity={0.95}
                        strokeWidth={1.5}
                        strokeDasharray="2.5 2"
                        vectorEffect="non-scaling-stroke"
                      />
                    )}

                    {isMatch && (
                      <circle
                        r={radius + 3.5}
                        fill="none"
                        stroke="#34d399"
                        strokeOpacity={0.9}
                        strokeWidth={1.3}
                        vectorEffect="non-scaling-stroke"
                      />
                    )}

                    {(isHovered || isFocused) && (
                      <circle
                        r={radius + 3}
                        fill="none"
                        stroke={isFocused ? "#f8fafc" : "rgba(248,250,252,0.45)"}
                        strokeWidth={isFocused ? 1.4 : 1}
                        vectorEffect="non-scaling-stroke"
                      />
                    )}

                    {isSelected && (
                      <circle
                        r={radius + 7}
                        fill="none"
                        stroke="#22d3ee"
                        strokeOpacity={0.42}
                        strokeWidth={1.5}
                        vectorEffect="non-scaling-stroke"
                      />
                    )}

                    <circle
                      r={radius}
                      fill={fill}
                      stroke={isSelected ? "#ecfeff" : "#05070a"}
                      strokeWidth={isSelected ? 2 : 1.4}
                      style={{
                        filter: isSelected ? `url(#${glowId})` : undefined,
                        transition:
                          "r 160ms ease, fill 200ms ease, stroke 200ms ease",
                      }}
                    />

                    {/*
                      Only terminal taxa (and the first two clade levels) carry
                      permanent labels. Deep internal nodes would collide with
                      their children; their names stay available in the tooltip
                      and on hover/focus instead.
                    */}
                    {(showPermanentLabel ||
                      isSelected ||
                      isMatch ||
                      isHovered ||
                      isFocused) && (
                      <text
                        x={textX}
                        dy={textDy}
                        textAnchor={textAnchor}
                        transform={isLeftHalf ? "rotate(180)" : undefined}
                        fill={
                          isSelected
                            ? "#e0f2fe"
                            : isMatch
                              ? "#a7f3d0"
                              : node.children
                                ? "#94a3b8"
                                : "#cbd5e1"
                        }
                        fontSize={
                          geometry.mode === "rectangular"
                            ? geometry.labelFont
                            : terminalCount > 28
                              ? 8.5
                              : 9
                        }
                        fontWeight={isSelected || isMatch ? 600 : 500}
                        stroke="#05070a"
                        strokeWidth={
                          geometry.mode === "rectangular" &&
                          geometry.labelFont < 9
                            ? 2.2
                            : 2.8
                        }
                        strokeLinejoin="round"
                        paintOrder="stroke"
                        style={{ pointerEvents: "none" }}
                      >
                        {truncateLabel(
                          nodeName,
                          geometry.mode === "rectangular"
                            ? terminalCount > 28
                              ? 22
                              : 24
                            : 14,
                        )}
                      </text>
                    )}
                  </g>
                );
              })}
            </g>
          </g>
        </svg>

        {/* Legend pinned inside the drawing area. */}
        <div className="pointer-events-none absolute right-2 bottom-2 left-2 z-10 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-white/5 bg-[#05070a]/75 px-2.5 py-1.5 text-[9px] text-gray-400 backdrop-blur-sm">
          <span className="inline-flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-cyan-400/80" />
            {copy.branchPoint}
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-400/90" />
            {copy.terminalTaxon}
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full border border-emerald-400/90" />
            {copy.match}
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full border border-cyan-300/80 bg-cyan-400/20 shadow-[0_0_6px_rgba(34,211,238,0.8)]" />
            {copy.selected}
          </span>
          {highlightedStage && (
            <span
              className="inline-flex max-w-[150px] items-center gap-1"
              title={highlightedStage.title[locale]}
            >
              <span
                className="h-2 w-2 shrink-0 rounded-full border"
                style={{
                  borderColor: highlightedStage.color,
                  backgroundColor: `${highlightedStage.color}55`,
                }}
              />
              <span className="truncate">
                {copy.stageFocus}: {highlightedStage.title[locale]}
              </span>
            </span>
          )}
        </div>

        {/* Custom tooltip, clamped to the drawing area. */}
        {tooltip && tooltipNode && (
          <div
            role="tooltip"
            className="pointer-events-none absolute z-30 rounded-xl border border-white/10 bg-[#0b0f19]/95 p-3 shadow-2xl shadow-black/50 backdrop-blur-md"
            style={{
              left: tooltip.left,
              top: tooltip.top,
              width: Math.max(
                190,
                Math.min(
                  260,
                  (treeAreaRef.current?.getBoundingClientRect().width ?? 280) - 24,
                ),
              ),
            }}
          >
            <div className="flex items-start gap-2">
              {tooltipOrganism && (
                <span
                  className="mt-1 h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: tooltipOrganism.color }}
                />
              )}
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-gray-100">
                  {tooltipOrganism?.name[locale] ?? tooltipNode.data.name[locale]}
                </p>
                {tooltipOrganism &&
                  tooltipOrganism.name[locale] !== tooltipNode.data.name[locale] && (
                    <p className="truncate text-[10px] text-gray-500">
                      {tooltipNode.data.name[locale]}
                    </p>
                  )}
                {tooltipOrganism?.latinName && (
                  <p className="truncate text-[10px] italic text-gray-500">
                    {tooltipOrganism.latinName}
                  </p>
                )}
              </div>
            </div>

            <p className="mt-2 font-mono text-[10px] text-cyan-200/90">
              {formatPeriod(tooltipOrganism, locale)}
            </p>
            {tooltipStage && (
              <p className="mt-0.5 text-[10px]" style={{ color: tooltipStage.color }}>
                {tooltipStage.title[locale]}
              </p>
            )}
            <p className="mt-1.5 border-t border-white/5 pt-1.5 text-[9px] text-gray-600">
              {copy.selectHint}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}


