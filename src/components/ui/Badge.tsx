import { ReactNode } from "react";
import { cn } from "@/lib/cn";

type BadgeTone = "neutral" | "cyan" | "violet" | "amber" | "emerald" | "rose";

const TONES: Record<BadgeTone, string> = {
  neutral: "border-white/10 bg-white/[0.04] text-gray-300",
  cyan: "border-cyan-500/25 bg-cyan-500/10 text-cyan-200",
  violet: "border-violet-500/25 bg-violet-500/10 text-violet-200",
  amber: "border-amber-500/25 bg-amber-500/10 text-amber-200",
  emerald: "border-emerald-500/25 bg-emerald-500/10 text-emerald-200",
  rose: "border-rose-500/25 bg-rose-500/10 text-rose-200",
};

interface BadgeProps {
  children: ReactNode;
  tone?: BadgeTone;
  className?: string;
  /** Optional leading dot color. */
  dot?: string;
}

export function Badge({ children, tone = "neutral", className, dot }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-medium leading-5",
        TONES[tone],
        className,
      )}
    >
      {dot && (
        <span
          className="h-1.5 w-1.5 rounded-full"
          style={{ backgroundColor: dot }}
          aria-hidden="true"
        />
      )}
      {children}
    </span>
  );
}
