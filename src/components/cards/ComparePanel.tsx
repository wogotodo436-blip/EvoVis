"use client";

import { useMemo } from "react";
import { organisms } from "@/data/organisms";
import { useAppStore } from "@/stores/appStore";
import { Locale, Organism } from "@/types";
import { Model3D } from "@/components/viewer3d/Model3D";
import { Badge } from "@/components/ui/Badge";
import { Button, IconButton } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import {
  ArrowLeftRight,
  Clock,
  Dices,
  Scale,
} from "lucide-react";

interface ComparePanelProps {
  locale: Locale;
  dict: { compare: { title: string; slot1: string; slot2: string }; card: any };
}

const MAX_MA = 4600;

interface Row {
  key: string;
  label: string;
  left: string;
  right: string;
}

const ROW_LABELS: Record<Locale, Record<string, string>> = {
  en: {
    domain: "Domain",
    kingdom: "Kingdom",
    period: "Period",
    habitat: "Habitat",
    diet: "Diet",
    size: "Size",
    features: "Key adaptations",
    parameter: "Parameter",
  },
  ru: {
    domain: "Домен",
    kingdom: "Царство",
    period: "Период",
    habitat: "Среда обитания",
    diet: "Питание",
    size: "Размер",
    features: "Ключевые адаптации",
    parameter: "Характеристика",
  },
};

const STEPS: Record<Locale, Array<{ n: number; label: string }>> = {
  en: [
    { n: 1, label: "Pick organism A" },
    { n: 2, label: "Pick organism B" },
    { n: 3, label: "Study the comparison" },
  ],
  ru: [
    { n: 1, label: "Выберите организм A" },
    { n: 2, label: "Выберите организм B" },
    { n: 3, label: "Изучите сравнение" },
  ],
};

const EMPTY: Record<Locale, Record<string, string>> = {
  en: {
    choose: "Choose an organism",
    pickLeft: "Pick organism A from the list to begin.",
    pickRight: "Pick organism B to compare.",
    noOverlap: "No data for overlap.",
    domains: "Domains",
    overlap: "Temporal overlap",
    sameDomain: "Same domain",
    differentDomains: "Different domains",
    sameKingdom: "Same kingdom",
    sameEra: "These organisms existed at the same time",
    random: "Random organism",
    randomPair: "Pick a random pair",
    swap: "Swap",
    features: "Key adaptations",
    fact: "Fun fact",
    none: "—",
    now: "now",
  },
  ru: {
    choose: "Выберите организм",
    pickLeft: "Выберите организм A из списка, чтобы начать.",
    pickRight: "Выберите организм B для сравнения.",
    noOverlap: "Нет данных для пересечения.",
    domains: "Домены",
    overlap: "Пересечение периодов",
    sameDomain: "Один домен",
    differentDomains: "Разные домены",
    sameKingdom: "Одно царство",
    sameEra: "Эти организмы жили одновременно",
    random: "Случайный организм",
    randomPair: "Случайная пара",
    swap: "Поменять",
    features: "Ключевые адаптации",
    fact: "Интересный факт",
    none: "—",
    now: "сегодня",
  },
};

function periodRange(org: Organism, locale: Locale): string {
  const end = org.periodEndMa !== undefined ? org.periodEndMa : 0;
  return locale === "ru"
    ? `${end}–${org.periodStartMa} млн лет назад`
    : `${end}–${org.periodStartMa} Ma`;
}

function overlapPercent(a: Organism, b: Organism): number | null {
  const aEnd = a.periodEndMa ?? 0;
  const bEnd = b.periodEndMa ?? 0;
  const start = Math.max(a.periodStartMa, b.periodStartMa);
  const end = Math.min(aEnd, bEnd);
  if (start < end) return 100;
  const aSpan = a.periodStartMa - aEnd;
  const bSpan = b.periodStartMa - bEnd;
  if (aSpan <= 0 || bSpan <= 0) return null;
  const gap = start - end;
  return Math.max(0, Math.min(100, 100 - (gap / Math.min(aSpan, bSpan)) * 100));
}

export function ComparePanel({ locale, dict }: ComparePanelProps) {
  const copy = EMPTY[locale];
  const rowLabels = ROW_LABELS[locale];
  const { compareIds, setCompareId } = useAppStore();

  const items: [Organism | null, Organism | null] = [
    compareIds[0] ? organisms.find((o) => o.id === compareIds[0]) ?? null : null,
    compareIds[1] ? organisms.find((o) => o.id === compareIds[1]) ?? null : null,
  ];
  const [a, b] = items;

  const rows: Row[] = useMemo(() => {
    if (!a || !b) return [];
    const period = (org: Organism) => periodRange(org, locale);
    const size = (org: Organism) => (org.sizeCm ? `${org.sizeCm} cm` : copy.none);
    const diet = (org: Organism) => org.diet?.[locale] ?? copy.none;
    return [
      { key: "domain", label: rowLabels.domain, left: a.domain, right: b.domain },
      {
        key: "kingdom",
        label: rowLabels.kingdom,
        left: a.kingdom ?? copy.none,
        right: b.kingdom ?? copy.none,
      },
      { key: "period", label: rowLabels.period, left: period(a), right: period(b) },
      {
        key: "habitat",
        label: rowLabels.habitat,
        left: a.habitat[locale],
        right: b.habitat[locale],
      },
      { key: "diet", label: rowLabels.diet, left: diet(a), right: diet(b) },
      { key: "size", label: rowLabels.size, left: size(a), right: size(b) },
    ];
  }, [a, b, locale, copy, rowLabels]);

  const badges: string[] = useMemo(() => {
    if (!a || !b) return [];
    const badgesList: string[] = [];
    badgesList.push(a.domain === b.domain ? copy.sameDomain : copy.differentDomains);
    if (a.kingdom && a.kingdom === b.kingdom) badgesList.push(copy.sameKingdom);
    const overlap = overlapPercent(a, b);
    if (overlap !== null && overlap > 0) badgesList.push(copy.sameEra);
    return badgesList;
  }, [a, b, copy]);

  // Deep time is extremely compressed near the present on a linear axis
  // (0.3 Ma is a sliver of 4600 Ma). A log axis keeps recent clades visible.
  const logScale = (ma: number) => Math.log10(1 + ma) / Math.log10(1 + MAX_MA);
  const barLeft = (org: Organism) => logScale(org.periodEndMa ?? 0) * 100;
  const barWidth = (org: Organism) => {
    const end = org.periodEndMa ?? 0;
    return Math.max((logScale(org.periodStartMa) - logScale(end)) * 100, 0.8);
  };
  const axisTicks = [0, 1, 10, 100, 1000, 4600];

  const randomize = (slot: 0 | 1) => {
    const other = slot === 0 ? items[1] : items[0];
    const pool = organisms.filter((o) => o.id !== other?.id);
    const pick = pool[Math.floor(Math.random() * pool.length)];
    setCompareId(slot, pick.id);
  };

  const swap = () => {
    if (!a && !b) return;
    setCompareId(0, b?.id ?? null);
    setCompareId(1, a?.id ?? null);
  };

  const randomPair = () => {
    const shuffled = [...organisms].sort(() => Math.random() - 0.5);
    setCompareId(0, shuffled[0].id);
    setCompareId(1, shuffled[1].id);
  };

  const renderSelector = (slot: 0 | 1) => {
    const org = items[slot];
    const label = slot === 0 ? dict.compare.slot1 : dict.compare.slot2;
    const slotLetter = slot === 0 ? "A" : "B";
    return (
      <div
        className="panel rounded-2xl p-4"
        style={{ borderLeft: `2px solid ${org?.color ?? "rgba(148,163,184,0.25)"}` }}
      >
        <div className="mb-2 flex items-center justify-between">
          <label className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gray-500">
            <span
              className="flex h-5 w-5 items-center justify-center rounded-md text-[10px] font-bold text-white"
              style={{ backgroundColor: org?.color ?? "#334155" }}
            >
              {slotLetter}
            </span>
            {label}
          </label>
          <IconButton
            size="sm"
            icon={Dices}
            label={copy.random}
            onClick={() => randomize(slot)}
          />
        </div>

        <Select
          value={org?.id ?? ""}
          onChange={(e) => setCompareId(slot, e.target.value || null)}
          label={copy.choose}
        >
          <option value="" className="bg-gray-900">—</option>
          {organisms.map((o) => (
            <option key={o.id} value={o.id} className="bg-gray-900">
              {o.name[locale]}
            </option>
          ))}
        </Select>

        <div className="mt-3 h-[300px]">
          <Model3D
            organism={org}
            locale={locale}
            heightClass="h-full"
            showTechLabel={false}
          />
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-3">
      {/* Steps + swap in one compact row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {STEPS[locale].map((step) => {
            const done =
              (step.n === 1 && !!a) ||
              (step.n === 2 && !!b) ||
              (step.n === 3 && !!a && !!b);
            return (
              <span
                key={step.n}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] transition ${
                  done
                    ? "border-cyan-500/30 bg-cyan-500/10 text-cyan-200"
                    : "border-white/10 bg-white/[0.03] text-gray-400"
                }`}
              >
                <span
                  className={`flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-bold ${
                    done ? "bg-cyan-500 text-white" : "bg-white/10 text-gray-300"
                  }`}
                >
                  {step.n}
                </span>
                {step.label}
              </span>
            );
          })}
        </div>

        <Button
          variant="secondary"
          size="sm"
          icon={ArrowLeftRight}
          onClick={swap}
          disabled={!a && !b}
          className="shrink-0"
        >
          {copy.swap}
        </Button>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {renderSelector(0)}
        {renderSelector(1)}
      </div>

      {a && b ? (
        <>
          {/* Similarity badges */}
          {badges.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {badges.map((badge, i) => (
                <Badge key={i} tone={i === 0 ? "cyan" : i === 1 ? "violet" : "emerald"}>
                  {badge}
                </Badge>
              ))}
            </div>
          )}

          {/* Temporal overlap chart */}
          <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4">
            <div className="mb-3 flex items-center justify-between gap-2 text-xs font-semibold text-gray-400">
              <span className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-cyan-400/80" />
                {copy.overlap}
              </span>
              <span className="font-mono text-[9px] uppercase tracking-wider text-gray-600">
                log scale · Ma
              </span>
            </div>
            <div className="space-y-2.5">
              {items.map((org, slot) =>
                org ? (
                  <div key={slot} className="flex items-center gap-3">
                    <span className="w-2 flex-shrink-0 rounded-full" style={{ height: 10, backgroundColor: org.color }} />
                    <div className="relative h-2.5 flex-1 overflow-hidden rounded-full bg-white/5">
                      <div
                        className="absolute top-0 bottom-0 rounded-full opacity-80"
                        style={{
                          left: `${barLeft(org)}%`,
                          width: `${barWidth(org)}%`,
                          backgroundColor: org.color,
                        }}
                      />
                    </div>
                    <span className="w-32 flex-shrink-0 truncate text-right text-[11px] text-gray-400">
                      {org.name[locale]} · {periodRange(org, locale)}
                    </span>
                  </div>
                ) : null,
              )}
              <div className="flex items-center gap-3">
                <span className="w-2 flex-shrink-0" />
                <div className="relative h-5 flex-1">
                  {axisTicks.map((tick) => (
                    <span
                      key={tick}
                      className="absolute top-0 flex h-full flex-col justify-between"
                      style={{ left: `${logScale(tick) * 100}%` }}
                    >
                      <span className="h-full w-px bg-white/10" />
                      <span className="-translate-x-1/2 font-mono text-[8px] text-gray-600">
                        {tick}
                      </span>
                    </span>
                  ))}
                </div>
                <span className="w-32 flex-shrink-0 text-right font-mono text-[9px] text-gray-600">
                  {locale === "ru" ? "млн лет назад" : "million years ago"}
                </span>
              </div>
            </div>
          </div>

          {/* Comparison table */}
          <div className="overflow-x-auto rounded-2xl border border-white/10 bg-white/[0.02]">
            <table className="w-full min-w-[520px] text-sm">
              <thead>
                <tr className="border-b border-white/10 text-left">
                  <th className="w-1/3 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-gray-500">
                    {rowLabels.parameter}
                  </th>
                  <th className="px-4 py-2.5 text-left">
                    <span className="text-base font-bold" style={{ color: a.color }}>
                      {a.name[locale]}
                    </span>
                  </th>
                  <th className="px-4 py-2.5 text-left">
                    <span className="text-base font-bold" style={{ color: b.color }}>
                      {b.name[locale]}
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const same = row.left === row.right;
                  return (
                    <tr key={row.key} className="border-b border-white/5 last:border-0">
                      <td className="px-4 py-2.5 text-xs text-gray-500">{row.label}</td>
                      <td className={`px-4 py-2.5 ${same ? "text-gray-200" : "text-gray-300"}`}>
                        {row.left}
                      </td>
                      <td className={`px-4 py-2.5 ${same ? "text-gray-200" : "text-gray-300"}`}>
                        {row.right}
                      </td>
                    </tr>
                  );
                })}
                <tr>
                  <td className="px-4 py-2.5 text-xs text-gray-500 align-top">
                    {rowLabels.features}
                  </td>
                  <td className="px-4 py-2.5 align-top">
                    <ul className="space-y-1">
                      {a.features[locale].map((f, i) => (
                        <li key={i} className="text-sm text-gray-300">
                          <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full" style={{ backgroundColor: a.color }} />
                          {f}
                        </li>
                      ))}
                    </ul>
                  </td>
                  <td className="px-4 py-2.5 align-top">
                    <ul className="space-y-1">
                      {b.features[locale].map((f, i) => (
                        <li key={i} className="text-sm text-gray-300">
                          <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full" style={{ backgroundColor: b.color }} />
                          {f}
                        </li>
                      ))}
                    </ul>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Fun facts */}
          <div className="grid gap-4 md:grid-cols-2">
            {items.map((org, slot) =>
              org?.funFact ? (
                <div key={slot} className="rounded-2xl border border-white/10 bg-white/[0.02] p-3.5">
                  <p className="mb-1 text-xs font-bold uppercase tracking-wider text-gray-500">
                    {copy.fact} · {org.name[locale]}
                  </p>
                  <p className="text-sm leading-relaxed text-gray-300">
                    {org.funFact[locale]}
                  </p>
                </div>
              ) : null,
            )}
          </div>
        </>
      ) : (
        <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.015] py-10 text-center">
          <Scale className="mx-auto mb-3 h-8 w-8 text-gray-600" />
          <p className="mb-4 text-sm text-gray-500">
            {!a ? copy.pickLeft : copy.pickRight}
          </p>
          <Button variant="outline" size="sm" icon={Dices} onClick={randomPair}>
            {copy.randomPair}
          </Button>
        </div>
      )}

    </div>
  );
}
