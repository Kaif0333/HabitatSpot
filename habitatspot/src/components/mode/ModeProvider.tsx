"use client";

import { createContext, useCallback, useContext, useEffect, useMemo } from "react";
import { usePathname } from "next/navigation";
import { type Mode, isMode, modeFromPath } from "@/lib/mode";
import { applyMode, applyTheme, useModeStore, useReducedMotionStore, useThemeStore } from "@/lib/clientStore";

type Theme = "light" | "dark";

type ModeContextValue = {
  mode: Mode;
  setMode: (m: Mode) => void;
  theme: Theme;
  setTheme: (t: Theme) => void;
  reducedMotion: boolean;
};

const ModeContext = createContext<ModeContextValue | null>(null);

export function ModeProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  // The URL wins (/stay, /buy, /jobs); otherwise the stored pick on <html data-mode>.
  const pathMode = modeFromPath(pathname);
  const stored = useModeStore();
  const mode: Mode = pathMode ?? (isMode(stored) ? stored : "stay");

  const theme = useThemeStore();
  const reducedMotion = useReducedMotionStore();

  // Keep <html data-mode> in step with the URL when it dictates the mode.
  useEffect(() => {
    if (pathMode && document.documentElement.dataset.mode !== pathMode) applyMode(pathMode);
  }, [pathMode]);

  const setMode = useCallback((m: Mode) => applyMode(m), []);
  const setTheme = useCallback((t: Theme) => applyTheme(t), []);

  const value = useMemo(
    () => ({ mode, setMode, theme, setTheme, reducedMotion }),
    [mode, setMode, theme, setTheme, reducedMotion],
  );

  return <ModeContext.Provider value={value}>{children}</ModeContext.Provider>;
}

export function useMode(): ModeContextValue {
  const ctx = useContext(ModeContext);
  if (!ctx) throw new Error("useMode must be used inside <ModeProvider>");
  return ctx;
}
