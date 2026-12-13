import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { IntroView } from "@/components/pages/IntroView";

export default async function HomePage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return <IntroView locale={lang} />;
}
