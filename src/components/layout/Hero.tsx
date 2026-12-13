"use client";

import { useRouter } from "next/navigation";
import { evolutionStages } from "@/data/evolutionTree";
import { organisms } from "@/data/organisms";
import { Locale } from "@/types";
import { ArrowRight, Dna, Layers, Scale, Timer } from "lucide-react";
import { Button } from "@/components/ui/Button";

interface HeroProps {
  locale: Locale;
  dict: {
    home: {
      eyebrow: string;
      title: string;
      titleAccent: string;
      subtitle: string;
      stats: {
        deepTime: string;
        organisms: string;
        stages: string;
      };
    };
  };
}

const CTAs: Record<Locale, { explore: string; compare: string }> = {
  en: { explore: "Explore the timeline", compare: "Compare organisms" },
  ru: { explore: "Открыть шкалу времени", compare: "Сравнить организмы" },
};

export function Hero({ locale, dict }: HeroProps) {
  const home = dict.home;
  const cta = CTAs[locale];
  const router = useRouter();
  const stats = [
    {
      icon: Timer,
      value: "4,6",
      label: home.stats.deepTime,
      accent: "text-cyan-300",
      ring: "border-cyan-400/20 bg-cyan-400/[0.06]",
    },
    {
      icon: Dna,
      value: String(organisms.length),
      label: home.stats.organisms,
      accent: "text-violet-300",
      ring: "border-violet-400/20 bg-violet-400/[0.06]",
    },
    {
      icon: Layers,
      value: String(evolutionStages.length),
      label: home.stats.stages,
      accent: "text-amber-300",
      ring: "border-amber-400/20 bg-amber-400/[0.06]",
    },
  ];

  return (
    <section className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 hero-grid" />
      <div className="relative mx-auto max-w-[1600px] px-4 pt-10 pb-5 sm:pt-12">
        <p className="eyebrow mb-3">{home.eyebrow}</p>
        <h1 className="max-w-3xl text-3xl font-bold leading-[1.1] tracking-tight sm:text-4xl lg:text-[2.9rem]">
          {home.title}{" "}
          <span className="text-gradient">{home.titleAccent}</span>
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-[15px]">
          {home.subtitle}
        </p>

        <div className="mt-6 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2.5">
            <Button
              variant="primary"
              size="md"
              icon={ArrowRight}
              onClick={() => router.push(`/${locale}/timeline`)}
            >
              {cta.explore}
            </Button>
            <Button
              variant="secondary"
              size="md"
              icon={Scale}
              onClick={() => router.push(`/${locale}/compare`)}
            >
              {cta.compare}
            </Button>
          </div>

          <div className="flex flex-wrap gap-2.5">
            {stats.map((stat) => {
              const Icon = stat.icon;
              return (
                <div
                  key={stat.label}
                  className={`flex items-center gap-3 rounded-xl border px-3.5 py-2.5 ${stat.ring}`}
                >
                  <Icon className={`h-4 w-4 ${stat.accent}`} />
                  <div>
                    <div className={`text-lg font-bold leading-none ${stat.accent}`}>
                      {stat.value}
                    </div>
                    <div className="mt-1 text-[9px] uppercase tracking-[0.12em] text-gray-500">
                      {stat.label}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
