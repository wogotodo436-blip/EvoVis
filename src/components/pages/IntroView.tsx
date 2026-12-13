import Link from "next/link";
import {
  ArrowRight,
  Boxes,
  CalendarRange,
  Compass,
  Dna,
  GitBranch,
  Layers,
  Scale,
  Timer,
} from "lucide-react";
import { getDictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/config";
import { organisms } from "@/data/organisms";
import { evolutionStages } from "@/data/evolutionTree";

export async function IntroView({ locale }: { locale: Locale }) {
  const dict = await getDictionary(locale);
  const home = dict.home;
  const tour = home.tour;

  const stats = [
    {
      icon: Timer,
      value: "4,6",
      label: home.stats.deepTime,
      accent: "text-cyan-300",
    },
    {
      icon: Dna,
      value: String(organisms.length),
      label: home.stats.organisms,
      accent: "text-violet-300",
    },
    {
      icon: Layers,
      value: String(evolutionStages.length),
      label: home.stats.stages,
      accent: "text-amber-300",
    },
  ];

  const steps = [
    { key: "timeline", icon: CalendarRange, href: `/${locale}/timeline` },
    { key: "tree", icon: GitBranch, href: `/${locale}/tree` },
    { key: "viewer", icon: Boxes, href: `/${locale}/viewer` },
    { key: "compare", icon: Scale, href: `/${locale}/compare` },
  ] as const;

  return (
    <div className="mx-auto max-w-6xl px-4 pt-4 pb-8">
      <section className="relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.02] p-5 shadow-[0_30px_90px_-55px_rgba(34,211,238,0.4)] sm:p-6">
        <div className="pointer-events-none absolute -top-28 -right-24 h-72 w-72 rounded-full bg-cyan-500/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-28 left-1/3 h-64 w-64 rounded-full bg-violet-500/10 blur-3xl" />

        <div className="relative grid gap-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-8">
          {/* Compact hero */}
          <div className="flex min-w-0 flex-col">
            <p className="eyebrow">{home.eyebrow}</p>
            <h1 className="mt-2 text-3xl font-bold leading-[1.08] tracking-tight sm:text-4xl">
              {home.title}{" "}
              <span className="text-gradient">{home.titleAccent}</span>
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-400">
              {home.subtitle}
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              <Link
                href={`/${locale}/timeline`}
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-gradient-to-r from-cyan-500 to-violet-600 px-4 text-sm font-medium text-white shadow-lg shadow-cyan-500/20 transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60"
              >
                {tour.start}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href={`/${locale}/compare`}
                className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/10 bg-white/[0.04] px-3.5 text-sm font-medium text-gray-200 transition-colors hover:border-white/20 hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60"
              >
                <Scale className="h-4 w-4 text-cyan-300/80" aria-hidden="true" />
                {dict.nav.compare}
              </Link>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-2">
              {stats.map((stat) => {
                const Icon = stat.icon;
                return (
                  <div
                    key={stat.label}
                    className="rounded-lg border border-white/5 bg-white/[0.025] px-2.5 py-2"
                  >
                    <Icon className={`h-3.5 w-3.5 ${stat.accent}`} aria-hidden="true" />
                    <div className={`mt-1 text-base font-bold leading-none ${stat.accent}`}>
                      {stat.value}
                    </div>
                    <div className="mt-1 text-[8px] leading-tight uppercase tracking-[0.1em] text-gray-500">
                      {stat.label}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Mini tour */}
          <div className="min-w-0 rounded-xl border border-white/10 bg-slate-950/35 p-4">
            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2">
                <Compass className="h-4 w-4 text-cyan-300/80" aria-hidden="true" />
                <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-cyan-300/70">
                  {tour.eyebrow}
                </span>
              </span>
              <span className="font-mono text-[9px] text-gray-600">04</span>
            </div>

            <h2 className="mt-2 text-lg font-semibold tracking-tight text-gray-100">
              {tour.title}
            </h2>
            <p className="mt-1 text-[11px] leading-relaxed text-gray-500">
              {tour.subtitle}
            </p>

            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {steps.map((step, index) => {
                const Icon = step.icon;
                const content = tour.steps[step.key];

                return (
                  <Link
                    key={step.key}
                    href={step.href}
                    className="group flex gap-2 rounded-lg border border-white/5 bg-white/[0.02] p-2.5 transition-colors hover:border-cyan-400/25 hover:bg-white/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-white/10 bg-white/[0.04] text-cyan-300/80 transition-colors group-hover:border-cyan-400/30 group-hover:text-cyan-200">
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <span className="min-w-0">
                      <span className="flex items-center gap-1.5">
                        <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-cyan-300/45">
                          0{index + 1}
                        </span>
                        <span className="truncate text-xs font-semibold text-gray-100">
                          {content.title}
                        </span>
                      </span>
                      <span className="mt-0.5 line-clamp-2 block text-[10px] leading-snug text-gray-500">
                        {content.text}
                      </span>
                    </span>
                  </Link>
                );
              })}
            </div>

            <p className="mt-3 border-t border-white/5 pt-2.5 text-[10px] leading-relaxed text-gray-600">
              {tour.note}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
