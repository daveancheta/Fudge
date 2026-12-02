"use client";

import { createContext, useCallback, useContext, useEffect, type ReactNode } from "react";
import { useFudgeSettings } from "@/lib/use-fudge-settings";
import type { IslandThemeId } from "@/lib/themes";

type IslandThemeContextValue = { themeId: IslandThemeId; setTheme: (themeId: IslandThemeId) => void };
const IslandThemeContext = createContext<IslandThemeContextValue | null>(null);

export function IslandThemeProvider({ children }: { children: ReactNode }) {
  const { settings, saveSettings } = useFudgeSettings();
  const themeId = settings.islandTheme;

  useEffect(() => {
    document.documentElement.dataset.reduceMotion = settings.reduceMotion ? "true" : "false";
  }, [settings.reduceMotion]);

  const setTheme = useCallback((next: IslandThemeId) => {
    saveSettings({ ...settings, islandTheme: next });
  }, [saveSettings, settings]);

  return <IslandThemeContext.Provider value={{ themeId, setTheme }}>{children}</IslandThemeContext.Provider>;
}

export function useIslandTheme() {
  const value = useContext(IslandThemeContext);
  if (!value) throw new Error("useIslandTheme must be used inside IslandThemeProvider");
  return value;
}
