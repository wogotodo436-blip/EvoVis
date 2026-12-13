import { notFound } from "next/navigation";
import { Boxes } from "lucide-react";
import { getDictionary } from "@/i18n/dictionaries";
import { Locale, isLocale } from "@/i18n/config";
import { Model3DClient, Model3DCardSlot } from "@/components/viewer3d/Model3DClient";
import { Section } from "@/components/ui/Section";

export default async function ViewerPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const locale = lang as Locale;
  const dict = await getDictionary(locale);

  const intro =
    locale === "ru"
      ? "Выберите организм на шкале времени или в древе — он появится здесь, но вкладка не переключится сама."
      : "Pick an organism on the timeline or in the tree — it will appear here without switching tabs.";

  return (
    <div className="mx-auto max-w-6xl px-4 pt-2 pb-6">
      <p className="mb-3 max-w-2xl text-xs leading-relaxed text-gray-400">
        {intro}
      </p>

      <Section
        id="viewer"
        icon={Boxes}
        title={dict.viewer.title}
        hint={dict.home.hintRotate}
        compact
      >
        <Model3DClient heightClass="h-[min(68vh,640px)] min-h-[420px]" />
      </Section>

      <div className="mt-5">
        <Model3DCardSlot locale={locale} dict={dict} />
      </div>
    </div>
  );
}
