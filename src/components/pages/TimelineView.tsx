import { getDictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/config";
import { TimelineResizable } from "@/components/timeline/TimelineResizable";

/** The timeline tab, rendered at /[lang]/timeline. */
export async function TimelineView({ locale }: { locale: Locale }) {
  const dict = await getDictionary(locale);

  return (
    <div className="mx-auto max-w-[1280px] px-4 pt-3 pb-6">
      <TimelineResizable
        locale={locale}
        title={dict.nav.timeline}
        hint={dict.home.hintTimeline}
      />
    </div>
  );
}
