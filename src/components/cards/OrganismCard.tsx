"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { evolutionStages } from "@/data/evolutionTree";
import { organisms } from "@/data/organisms";
import { useAppStore } from "@/stores/appStore";
import { Locale, Organism } from "@/types";
import { Badge } from "@/components/ui/Badge";
import { Button, IconButton } from "@/components/ui/Button";
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Ruler,
  Scale,
  Utensils,
  X,
} from "lucide-react";

interface OrganismCardProps {
  organism: Organism;
  locale: Locale;
  dict: {
    card: {
      period: string;
      habitat: string;
      diet: string;
      size: string;
      features: string;
    };
  };
}

const COPY: Record<
  Locale,
  {
    compare: string;
    next: string;
    prev: string;
    close: string;
    domain: string;
    kingdom: string;
    facts: string;
    aiModel: string;
  }
> = {
  en: {
    compare: "Compare",
    next: "Next in this era",
    prev: "Previous in this era",
    close: "Close",
    domain: "Domain",
    kingdom: "Kingdom",
    facts: "Did you know?",
    aiModel: "AI 3D model",
  },
  ru: {
    compare: "Сравнить",
    next: "Следующий в этой эре",
    prev: "Предыдущий в этой эре",
    close: "Закрыть",
    domain: "Домен",
    kingdom: "Царство",
    facts: "Интересный факт",
    aiModel: "AI 3D-модель",
  },
};

const DOMAIN_LABELS: Record<string, Record<Locale, string>> = {
  bacteria: { en: "Bacteria", ru: "Бактерии" },
  archaea: { en: "Archaea", ru: "Археи" },
  eukaryota: { en: "Eukaryota", ru: "Эукариоты" },
};

const KINGDOM_LABELS: Record<string, Record<Locale, string>> = {
  animalia: { en: "Animals", ru: "Животные" },
  plantae: { en: "Plants", ru: "Растения" },
  fungi: { en: "Fungi", ru: "Грибы" },
  protista: { en: "Protists", ru: "Простейшие" },
};

export function OrganismCard({ organism, locale, dict }: OrganismCardProps) {
  const copy = COPY[locale];
  const selectOrganism = useAppStore((s) => s.selectOrganism);
  const setCompareId = useAppStore((s) => s.setCompareId);
  const compareIds = useAppStore((s) => s.compareIds);
  const router = useRouter();

  const periodText =
    organism.periodEndMa !== undefined
      ? `${organism.periodStartMa} – ${organism.periodEndMa} Ma`
      : `from ${organism.periodStartMa} Ma`;

  const { prevOrganism, nextOrganism } = useMemo(() => {
    const stage = evolutionStages.find(
      (s) =>
        organism.periodStartMa <= s.startMa && organism.periodStartMa >= s.endMa,
    );
    if (!stage) return { prevOrganism: null, nextOrganism: null };
    const others = stage.organismIds
      .map((id) => organisms.find((o) => o.id === id))
      .filter((o): o is Organism => o != null && o.id !== organism.id);

    let prev: Organism | null = null;
    let next: Organism | null = null;
    for (const o of others) {
      if (o.periodStartMa > organism.periodStartMa) {
        if (!prev || o.periodStartMa < prev.periodStartMa) prev = o;
      } else if (o.periodStartMa < organism.periodStartMa) {
        if (!next || o.periodStartMa > next.periodStartMa) next = o;
      }
    }
    return { prevOrganism: prev, nextOrganism: next };
  }, [organism]);

  const handleCompare = () => {
    const slot = compareIds[0] === null ? 0 : compareIds[1] === null ? 1 : 0;
    setCompareId(slot as 0 | 1, organism.id);
    router.push(`/${locale}/compare`);
  };

  const domainLabel = DOMAIN_LABELS[organism.domain]?.[locale] ?? organism.domain;
  const kingdomLabel = organism.kingdom
    ? KINGDOM_LABELS[organism.kingdom]?.[locale] ?? organism.kingdom
    : null;

  const facts = [
    { icon: Clock, label: dict.card.period, value: periodText },
    { icon: MapPin, label: dict.card.habitat, value: organism.habitat[locale] },
    ...(organism.diet
      ? [{ icon: Utensils, label: dict.card.diet, value: organism.diet[locale] }]
      : []),
    ...(organism.sizeCm
      ? [{ icon: Ruler, label: dict.card.size, value: `${organism.sizeCm} cm` }]
      : []),
  ];

  return (
    <div
      className="panel relative overflow-hidden rounded-2xl p-5"
      style={{ borderLeft: `3px solid ${organism.color}` }}
    >
      {/* Soft accent wash behind the title */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-24 opacity-30"
        style={{
          background: `radial-gradient(120% 100% at 0% 0%, ${organism.color}33, transparent 70%)`,
        }}
      />

      <div className="relative mb-3 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3
            className="truncate text-xl font-bold tracking-tight"
            style={{ color: organism.color }}
          >
            {organism.name[locale]}
          </h3>
          {organism.latinName && (
            <p className="truncate text-xs italic text-gray-400">
              {organism.latinName}
            </p>
          )}
        </div>
        <IconButton
          size="sm"
          icon={X}
          label={copy.close}
          onClick={() => selectOrganism(null)}
          className="-mr-1 -mt-1 shrink-0"
        />
      </div>

      <div className="relative mb-3 flex flex-wrap gap-1.5">
        <Badge tone="neutral" dot={organism.color}>
          {copy.domain}: {domainLabel}
        </Badge>
        {kingdomLabel && (
          <Badge tone="neutral">{copy.kingdom}: {kingdomLabel}</Badge>
        )}
        {organism.modelUrl && <Badge tone="violet">{copy.aiModel}</Badge>}
      </div>

      <p className="relative mb-4 text-sm leading-relaxed text-gray-300">
        {organism.description[locale]}
      </p>

      <div className="relative mb-4 grid grid-cols-2 gap-2">
        {facts.map((fact) => {
          const Icon = fact.icon;
          return (
            <div
              key={fact.label}
              className="rounded-lg border border-white/[0.06] bg-white/[0.03] p-2.5"
            >
              <div className="mb-1 flex items-center gap-1.5 text-[10px] uppercase tracking-wide text-gray-500">
                <Icon className="h-3 w-3" />
                {fact.label}
              </div>
              <div className="text-[13px] font-medium leading-snug text-gray-200">
                {fact.value}
              </div>
            </div>
          );
        })}
      </div>

      <div className="relative">
        <h4 className="mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-gray-500">
          {dict.card.features}
        </h4>
        <ul className="space-y-1.5">
          {organism.features[locale].map((f, i) => (
            <li key={i} className="flex items-start gap-2 text-[13px] text-gray-300">
              <span
                className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full"
                style={{ backgroundColor: organism.color }}
              />
              {f}
            </li>
          ))}
        </ul>
      </div>

      {organism.funFact && (
        <div className="relative mt-4 rounded-lg border border-amber-400/15 bg-amber-400/[0.06] p-3">
          <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-amber-300/80">
            {copy.facts}
          </p>
          <p className="text-[12px] leading-relaxed text-amber-100/80">
            {organism.funFact[locale]}
          </p>
        </div>
      )}

      <div className="relative mt-5 flex items-center justify-between gap-2 border-t border-white/[0.07] pt-4">
        <div className="flex items-center gap-1">
          <IconButton
            size="sm"
            variant="secondary"
            icon={ChevronLeft}
            label={copy.prev}
            disabled={!prevOrganism}
            onClick={() => prevOrganism && selectOrganism(prevOrganism.id)}
          />
          <IconButton
            size="sm"
            variant="secondary"
            icon={ChevronRight}
            label={copy.next}
            disabled={!nextOrganism}
            onClick={() => nextOrganism && selectOrganism(nextOrganism.id)}
          />
        </div>

        <Button size="sm" variant="primary" icon={Scale} onClick={handleCompare}>
          {copy.compare}
        </Button>
      </div>
    </div>
  );
}
