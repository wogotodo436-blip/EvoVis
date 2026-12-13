import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { getDictionary } from "@/i18n/dictionaries";
import { Locale, isLocale } from "@/i18n/config";
import { notFound } from "next/navigation";
import { ComparePanel } from "@/components/cards/ComparePanel";

export default async function ComparePage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const locale = lang as Locale;
  const dict = await getDictionary(locale);

  return (
    <div className="mx-auto max-w-7xl px-4 pt-3 pb-6">
      {/* Breadcrumb */}
      <nav aria-label={dict.comparePage.breadcrumb} className="mb-2 flex items-center gap-1.5 text-[11px] text-gray-500">
        <Link href={`/${locale}`} className="transition hover:text-cyan-300">
          {dict.comparePage.home}
        </Link>
        <ChevronRight className="h-3 w-3" />
        <span className="text-gray-400">{dict.comparePage.compare}</span>
      </nav>

      <div className="mb-2">
        <p className="eyebrow mb-0.5">{dict.comparePage.eyebrow}</p>
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
          {dict.comparePage.title}
        </h1>
        <p className="mt-0.5 max-w-2xl text-[11px] text-gray-400">
          {dict.comparePage.subtitle}
        </p>
      </div>

      <ComparePanel locale={locale} dict={dict} />
    </div>
  );
}
