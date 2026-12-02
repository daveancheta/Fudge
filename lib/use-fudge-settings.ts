"use client";

import { useCallback, useEffect, useState } from "react";
import { DEFAULT_FUDGE_SETTINGS, normalizeFudgeSettings, type FudgeSettings } from "@/lib/fudge-settings";

const STORAGE_KEY = "fudge-settings";
const LEGACY_THEME_KEY = "island-theme";

type ReadSettingsResult = { settings: FudgeSettings; error: string | null };

function readSettings(): ReadSettingsResult {
  let raw: string | null;
  let legacyTheme: string | null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
    legacyTheme = localStorage.getItem(LEGACY_THEME_KEY);
  } catch {
    return { settings: DEFAULT_FUDGE_SETTINGS, error: "Fudge could not read saved settings. Changes may not persist in this session." };
  }

  let stored: unknown = null;
  if (raw) {
    try { stored = JSON.parse(raw) as unknown; }
    catch { return { settings: DEFAULT_FUDGE_SETTINGS, error: "Saved settings were invalid. Fudge loaded the defaults; your other local data was not changed." }; }
  }
  const settings = normalizeFudgeSettings(stored, legacyTheme);
  const storedVersion = stored && typeof stored === "object" && "featureSettingsVersion" in stored
    ? Number((stored as { featureSettingsVersion?: unknown }).featureSettingsVersion)
    : 0;
  if ((raw && (!Number.isFinite(storedVersion) || storedVersion < 6)) || legacyTheme) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
      localStorage.removeItem(LEGACY_THEME_KEY);
    } catch {
      return { settings, error: "Settings loaded, but the updated preferences could not be saved." };
    }
  }
  return { settings, error: null };
}

export function useFudgeSettings() {
  const [settings, setSettings] = useState<FudgeSettings>(DEFAULT_FUDGE_SETTINGS);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const loaded = readSettings();
    setSettings(loaded.settings);
    setStorageError(loaded.error);
    setIsLoaded(true);
    const handleStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY || event.key === LEGACY_THEME_KEY) {
        const next = readSettings();
        setSettings(next.settings);
        setStorageError(next.error);
        setIsLoaded(true);
      }
    };
    const handleSettingsUpdate = () => {
      const next = readSettings();
      setSettings(next.settings);
      setStorageError(next.error);
      setIsLoaded(true);
    };
    window.addEventListener("storage", handleStorage);
    window.addEventListener("fudge-settings-updated", handleSettingsUpdate);
    return () => {
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener("fudge-settings-updated", handleSettingsUpdate);
    };
  }, []);

  const saveSettings = useCallback((next: FudgeSettings): boolean => {
    try {
      const normalized = normalizeFudgeSettings(next);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
      localStorage.removeItem(LEGACY_THEME_KEY);
      setSettings(normalized);
      setStorageError(null);
      window.dispatchEvent(new Event("fudge-settings-updated"));
      return true;
    } catch {
      setStorageError("Fudge could not save this change. Check that local storage is available and try again.");
      return false;
    }
  }, []);

  return { settings, saveSettings, storageError, isLoaded };
}
