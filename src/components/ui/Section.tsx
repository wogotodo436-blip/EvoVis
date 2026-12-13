import { ReactNode } from "react";
import { LucideIcon, Lightbulb } from "lucide-react";

interface SectionProps {
  title: string;
  children: ReactNode;
  className?: string;
  action?: ReactNode;
  /** Short "how to use" hint shown under the title. */
  hint?: string;
  icon?: LucideIcon;
  id?: string;
  /** Tighter header and hint, used by the 3D viewer page. */
  compact?: boolean;
}

export function Section({
  title,
  children,
  className = "",
  action,
  hint,
  icon: Icon,
  id,
  compact = false,
}: SectionProps) {
  return (
    <section
      id={id}
      className={`panel group flex scroll-mt-20 flex-col rounded-2xl transition-colors duration-200 hover:border-white/20 ${
        compact ? "p-4 pt-3" : "p-5"
      } ${className}`}
    >
      <div
        className={`flex items-center justify-between gap-3 ${
          compact ? "mb-1.5" : "mb-3"
        }`}
      >
        <div
          className={`flex min-w-0 items-center ${
            compact ? "gap-1.5" : "gap-2.5"
          }`}
        >
          {Icon && (
            <span
              className={`flex shrink-0 items-center justify-center rounded-lg border border-cyan-400/20 bg-cyan-400/10 text-cyan-300 ${
                compact ? "h-5 w-5" : "h-7 w-7"
              }`}
            >
              <Icon className={compact ? "h-3 w-3" : "h-3.5 w-3.5"} />
            </span>
          )}
          <h2
            className={`truncate font-bold uppercase text-cyan-300/90 ${
              compact
                ? "text-[11px] tracking-[0.12em]"
                : "text-xs tracking-[0.14em]"
            }`}
          >
            {title}
          </h2>
        </div>
        {action}
      </div>

      {hint && (
        <p
          className={`flex items-start rounded-lg border border-white/[0.06] bg-white/[0.03] leading-relaxed text-gray-400 ${
            compact
              ? "mb-2 gap-1.5 px-2 py-1.5 text-[10px]"
              : "mb-3 gap-2 px-2.5 py-2 text-[11px]"
          }`}
        >
          <Lightbulb
            className={`shrink-0 text-amber-300/80 ${
              compact ? "mt-px h-3 w-3" : "mt-px h-3.5 w-3.5"
            }`}
          />
          <span>{hint}</span>
        </p>
      )}

      <div className="min-h-0 flex-1">{children}</div>
    </section>
  );
}
