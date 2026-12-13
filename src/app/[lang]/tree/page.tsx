import { notFound } from "next/navigation";
import { GitBranch } from "lucide-react";
import { getDictionary } from "@/i18n/dictionaries";
import { Locale, isLocale } from "@/i18n/config";
import { LifeTreePanel } from "@/components/tree/LifeTreePanel";
import { Section } from "@/components/ui/Section";
import { ViewerSelectionBar } from "@/components/viewer3d/ViewerSelectionBar";
import { TreeModeTabs } from "@/components/tree/TreeModeTabs";

export default async function TreePage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const locale = lang as Locale;
  const dict = await getDictionary(locale);

  return (
    <div className="mx-auto max-w-6xl px-4 pt-3 pb-6">
      <Section
        id="tree"
        icon={GitBranch}
        title={dict.nav.tree}
        hint={dict.home.hintTree}
        className="h-[calc(100vh-120px)] min-h-[680px]"
        compact
        action={<TreeModeTabs locale={locale} />}
      >
        <LifeTreePanel locale={locale} />
      </Section>
      <ViewerSelectionBar locale={locale} />
    </div>
  );
}
