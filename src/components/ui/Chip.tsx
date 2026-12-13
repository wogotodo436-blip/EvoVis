"use client";

import { ButtonHTMLAttributes, forwardRef } from "react";
import { cn } from "@/lib/cn";

interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
  /** Accent color used for the leading dot. */
  dotColor?: string;
}

/**
 * Small selectable pill used for organism shortcuts. One consistent shape,
 * one active state, one hover state across the whole app.
 */
export const Chip = forwardRef<HTMLButtonElement, ChipProps>(function Chip(
  { active = false, dotColor, className, children, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={props.type ?? "button"}
      aria-pressed={active}
      className={cn(
        "inline-flex select-none items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium leading-5 transition-all duration-150",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#04060b]",
        "active:scale-[0.97]",
        active
          ? "border-cyan-400/60 bg-cyan-500 text-white shadow-md shadow-cyan-500/25"
          : "border-white/10 bg-white/[0.04] text-gray-300 hover:border-white/20 hover:bg-white/[0.08] hover:text-white",
        className,
      )}
      {...props}
    >
      {dotColor && (
        <span
          className="h-1.5 w-1.5 shrink-0 rounded-full"
          style={{ backgroundColor: active ? "#ffffff" : dotColor }}
          aria-hidden="true"
        />
      )}
      {children}
    </button>
  );
});
