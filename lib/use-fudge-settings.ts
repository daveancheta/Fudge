"use client";

import { useCallback, useEffect, useState } from "react";
import { DEFAULT_FUDGE_SETTINGS, normalizeAlarmVolume, normalizeCollapsedContent, normalizeExpandedIslandFeatures, normalizeFinanceCountry, normalizeMusicContent, normalizePomodoroAlarmSound, normalizePomodoroSessions, normalizeUiSoundVolume, type FudgeSettings } from "@/lib/fudge-settings";

const STORAGE_KEY = "fudge-settings";
type StoredFudgeSettings = Partial<FudgeSettings> & { alarmVolume?: unknown };

function readSettings(): FudgeSettings {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null") as StoredFudgeSettings | null;
    if (value && typeof value.waveColor === "string" && /^#[\da-f]{6}$/i.test(value.waveColor)
      && typeof value.randomWaveColor === "boolean" && typeof value.animateWave === "boolean") {
      const loaded: FudgeSettings = {
        ...DEFAULT_FUDGE_SETTINGS,
        ...value,
        featureSettingsVersion: typeof value.featureSettingsVersion === "number" ? value.featureSettingsVersion : 0,
        islandStyle: value.islandStyle === "floating" ? "floating" : "classic",
        expandedIslandFeatures: normalizeExpandedIslandFeatures(value.expandedIslandFeatures),
        collapsedContent: normalizeCollapsedContent(value.collapsedContent),
        musicContent: normalizeMusicContent(value.musicContent),
        pomodoroSessionsUntilLongBreak: normalizePomodoroSessions(value.pomodoroSessionsUntilLongBreak),
        pomodoroAlarmSound: normalizePomodoroAlarmSound(value.pomodoroAlarmSound),
        clockAlarmSound: normalizePomodoroAlarmSound(value.clockAlarmSound ?? value.pomodoroAlarmSound),
        pomodoroAlarmVolume: normalizeAlarmVolume(value.pomodoroAlarmVolume ?? value.alarmVolume),
        pomodoroStartSoundVolume: normalizeAlarmVolume(value.pomodoroStartSoundVolume),
        clockAlarmVolume: normalizeAlarmVolume(value.clockAlarmVolume ?? value.alarmVolume),
        uiSoundVolume: normalizeUiSoundVolume(value.uiSoundVolume),
        financeCountry: normalizeFinanceCountry(value.financeCountry),
        financeAmountsHidden: value.financeAmountsHidden === true,
        allowThirdPartyFaviconFallback: typeof value.allowThirdPartyFaviconFallback === "boolean" ? value.allowThirdPartyFaviconFallback : true,
      };
      if (loaded.featureSettingsVersion < 1) {
        if (!loaded.expandedIslandFeatures.includes("prayer")) loaded.expandedIslandFeatures.push("prayer");
      }
      if (loaded.featureSettingsVersion < 2) {
        if (!loaded.expandedIslandFeatures.includes("apps")) loaded.expandedIslandFeatures.push("apps");
      }
      if (loaded.featureSettingsVersion < 3) {
        loaded.allowThirdPartyFaviconFallback = true;
        loaded.featureSettingsVersion = 3;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(loaded));
      }
      return loaded;
    }
  } catch { /* Use defaults when storage is unavailable or invalid. */ }
  return DEFAULT_FUDGE_SETTINGS;
}

export function useFudgeSettings() {
  const [settings, setSettings] = useState<FudgeSettings>(DEFAULT_FUDGE_SETTINGS);

  useEffect(() => {
    setSettings(readSettings());
    const handleStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) setSettings(readSettings());
    };
    const handleSettingsUpdate = () => setSettings(readSettings());
    window.addEventListener("storage", handleStorage);
    window.addEventListener("fudge-settings-updated", handleSettingsUpdate);
    return () => {
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener("fudge-settings-updated", handleSettingsUpdate);
    };
  }, []);

  const saveSettings = useCallback((next: FudgeSettings) => {
    const normalized: FudgeSettings = {
      ...next,
      islandStyle: next.islandStyle === "floating" ? "floating" : "classic",
      expandedIslandFeatures: normalizeExpandedIslandFeatures(next.expandedIslandFeatures),
      collapsedContent: normalizeCollapsedContent(next.collapsedContent),
      musicContent: normalizeMusicContent(next.musicContent),
      pomodoroSessionsUntilLongBreak: normalizePomodoroSessions(next.pomodoroSessionsUntilLongBreak),
      pomodoroAlarmSound: normalizePomodoroAlarmSound(next.pomodoroAlarmSound),
      clockAlarmSound: normalizePomodoroAlarmSound(next.clockAlarmSound),
      pomodoroAlarmVolume: normalizeAlarmVolume(next.pomodoroAlarmVolume),
      pomodoroStartSoundVolume: normalizeAlarmVolume(next.pomodoroStartSoundVolume),
      clockAlarmVolume: normalizeAlarmVolume(next.clockAlarmVolume),
      uiSoundVolume: normalizeUiSoundVolume(next.uiSoundVolume),
      financeCountry: normalizeFinanceCountry(next.financeCountry),
      financeAmountsHidden: next.financeAmountsHidden === true,
      allowThirdPartyFaviconFallback: next.allowThirdPartyFaviconFallback !== false,
    };
    setSettings(normalized);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
      window.dispatchEvent(new Event("fudge-settings-updated"));
    } catch { /* Keep in-memory settings usable. */ }
  }, []);

  return { settings, saveSettings };
}
