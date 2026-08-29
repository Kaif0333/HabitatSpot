"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { type Mode, isMode, modeFromPath } from "@/lib/mode";
import { applyTheme, useReducedMotionStore, useThemeStore } from "@/lib/clientStore";

type Theme = "light" | "dark";

type ModeContextValue = {
  mode: Mode;
  setMode: (m: Mode) => void;
  theme: Theme;
  setTheme: (t: Theme) => void;
  reducedMotion: boolean;
};

const ModeContext = createContext<ModeContextValue | null>(null);

function storedMode(): Mode {
  if (typeof document !== "undefined") {
    const attr = document.documentElement.dataset.mode;
    if (isMode(attr)) return attr;
  }
  return "stay";
}

export function ModeProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  // The URL wins (/stay, /buy, /jobs); otherwise the user's pick, seeded from the boot script.
  const pathMode = modeFromPath(pathname);
  const [pickedMode, setPickedMode] = useState<Mode>(storedMode);
  const mode: Mode = pathMode ?? pickedMode;

  const theme = useThemeStore();
  const reducedMotion = useReducedMotionStore();

  // Mirror the effective mode onto <html> and storage (no setState here).
  useEffect(() => {
    document.documentElement.dataset.mode = mode;
    try {
      localStorage.setItem("hs:mode", mode);
    } catch {}
  }, [mode]);

  const setMode = useCallback((m: Mode) => setPickedMode(m), []);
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
