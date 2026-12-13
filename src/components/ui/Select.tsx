"use client";

import { SelectHTMLAttributes, forwardRef } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
}

/**
 * Native select with a custom chevron so it matches the rest of the controls.
 * Native keeps keyboard and mobile behaviour free.
 */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { className, children, label, ...props },
  ref,
) {
  return (
    <div className="relative">
      <select
        ref={ref}
        aria-label={label ?? props["aria-label"]}
        className={cn(
          "h-10 w-full appearance-none rounded-lg border border-white/10 bg-white/[0.04]",
          "pl-3 pr-9 text-sm text-gray-200 outline-none transition-colors duration-150",
          "hover:border-white/20 hover:bg-white/[0.06]",
          "focus:border-cyan-500/50 focus:bg-white/[0.07] focus:ring-2 focus:ring-cyan-400/30",
          className,
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500"
        aria-hidden="true"
      />
    </div>
  );
});
