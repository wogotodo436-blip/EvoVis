"use client";

import { Component, ReactNode } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

type Locale = "en" | "ru";

interface ViewerErrorBoundaryProps {
  children: ReactNode;
  locale: Locale;
  /** Changing this (usually the organism id) automatically clears an error. */
  resetKey?: string;
}

interface ViewerErrorBoundaryState {
  error: Error | null;
}

/**
 * Class error boundary because React still has no hook equivalent. It wraps the
 * whole Canvas so a bad geometry/material cannot take down the rest of the app.
 * Resetting on `resetKey` means picking a new organism recovers automatically.
 */
export class ViewerErrorBoundary extends Component<
  ViewerErrorBoundaryProps,
  ViewerErrorBoundaryState
> {
  state: ViewerErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ViewerErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.error("[Model3D] render failed", error);
  }

  componentDidUpdate(prevProps: ViewerErrorBoundaryProps) {
    if (this.state.error && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ error: null });
    }
  }

  private retry = () => this.setState({ error: null });

  render() {
    const { error } = this.state;
    const ru = this.props.locale === "ru";

    if (!error) return this.props.children;

    return (
      <div className="absolute inset-0 z-20 flex items-center justify-center bg-[radial-gradient(ellipse_at_center,#0b1220_0%,#05070a_70%)] p-6">
        <div className="flex max-w-[320px] flex-col items-center gap-3 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full border border-amber-300/25 bg-amber-400/10">
            <AlertTriangle className="h-6 w-6 text-amber-300/80" />
          </div>
          <div className="font-mono text-[10px] uppercase tracking-[0.28em] text-amber-300/70">
            {ru ? "Сбой визуализации" : "Renderer fault"}
          </div>
          <p className="text-sm leading-relaxed text-slate-300">
            {ru
              ? "Не удалось собрать 3D-модель этого организма. Попробуйте ещё раз."
              : "This specimen's 3D model could not be assembled. Try rendering it again."}
          </p>
          <button
            type="button"
            onClick={this.retry}
            className="pointer-events-auto mt-1 inline-flex items-center gap-2 rounded-full border border-cyan-300/25 bg-cyan-400/10 px-4 py-1.5 font-mono text-[11px] uppercase tracking-wider text-cyan-200 transition hover:border-cyan-300/50 hover:bg-cyan-400/20"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {ru ? "Повторить" : "Retry"}
          </button>
          <p className="max-w-full truncate font-mono text-[10px] text-slate-500">
            {error.message}
          </p>
        </div>
      </div>
    );
  }
}
