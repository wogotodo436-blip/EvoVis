import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { TimelineView } from "@/components/pages/TimelineView";

export default async function TimelinePage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return <TimelineView locale={lang} />;
}
