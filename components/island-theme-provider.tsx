"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { isIslandThemeId, type IslandThemeId } from "@/lib/themes";

const STORAGE_KEY = "island-theme";
type IslandThemeContextValue = { themeId: IslandThemeId; setTheme: (themeId: IslandThemeId) => void };
const IslandThemeContext = createContext<IslandThemeContextValue | null>(null);

export function IslandThemeProvider({ children }: { children: ReactNode }) {
  const [themeId, setThemeId] = useState<IslandThemeId>("classic");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      setThemeId(isIslandThemeId(saved) ? saved : "classic");
    } catch {
      setThemeId("classic");
    }

    const handleStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY) return;
      setThemeId(isIslandThemeId(event.newValue) ? event.newValue : "classic");
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const setTheme = useCallback((next: IslandThemeId) => {
    setThemeId(next);
    try { localStorage.setItem(STORAGE_KEY, next); } catch { /* Keep the in-memory choice active. */ }
  }, []);

  return <IslandThemeContext.Provider value={{ themeId, setTheme }}>{children}</IslandThemeContext.Provider>;
}

export function useIslandTheme() {
  const value = useContext(IslandThemeContext);
  if (!value) throw new Error("useIslandTheme must be used inside IslandThemeProvider");
  return value;
}
