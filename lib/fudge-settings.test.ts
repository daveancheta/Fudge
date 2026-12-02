import { describe, expect, it } from "vitest";
import {
  DEFAULT_FUDGE_SETTINGS,
  normalizeFudgeSettings,
  normalizeCollapsedContent,
  resetFudgeSettingsSection,
} from "./fudge-settings";

describe("normalizeFudgeSettings", () => {
  it("uses validated defaults for missing or invalid values", () => {
    const settings = normalizeFudgeSettings({
      islandTheme: "unknown",
      waveColor: "red",
      uiSoundVolume: 200,
      pomodoroFocusMinutes: 120,
      financeQuickAddShortcut: "F9",
    });

    expect(settings.islandTheme).toBe(DEFAULT_FUDGE_SETTINGS.islandTheme);
    expect(settings.waveColor).toBe(DEFAULT_FUDGE_SETTINGS.waveColor);
    expect(settings.uiSoundVolume).toBe(100);
    expect(settings.pomodoroFocusMinutes).toBe(90);
    expect(settings.financeQuickAddShortcut).toBe(DEFAULT_FUDGE_SETTINGS.financeQuickAddShortcut);
    expect(settings.featureSettingsVersion).toBe(5);
  });

  it("migrates prior feature lists and the separate theme key", () => {
    const settings = normalizeFudgeSettings({
      featureSettingsVersion: 0,
      expandedIslandFeatures: ["calendar", "calendar"],
      allowThirdPartyFaviconFallback: false,
    }, "sunset");

    expect(settings.expandedIslandFeatures).toEqual(["calendar", "prayer", "apps"]);
    expect(settings.islandTheme).toBe("sunset");
    expect(settings.allowThirdPartyFaviconFallback).toBe(true);
  });

  it("preserves valid current-version preferences", () => {
    const settings = normalizeFudgeSettings({
      featureSettingsVersion: 5,
      islandTheme: "emerald",
      launchAtStartup: false,
      alwaysOnTop: false,
      reduceMotion: true,
      financeQuickAddShortcut: "shift+alt+x",
      pomodoroShortBreakMinutes: 12,
      allowThirdPartyFaviconFallback: false,
    });

    expect(settings.islandTheme).toBe("emerald");
    expect(settings.launchAtStartup).toBe(false);
    expect(settings.alwaysOnTop).toBe(false);
    expect(settings.reduceMotion).toBe(true);
    expect(settings.financeQuickAddShortcut).toBe("Alt+Shift+X");
    expect(settings.pomodoroShortBreakMinutes).toBe(12);
    expect(settings.allowThirdPartyFaviconFallback).toBe(false);
  });

  it("keeps collapsed content within its two-indicator limit", () => {
    expect(normalizeCollapsedContent(["face", "time", "battery"])).toEqual(["face", "time"]);
  });

  it("migrates v4 collapsed content to the v5 indicator limit", () => {
    const settings = normalizeFudgeSettings({
      featureSettingsVersion: 4,
      collapsedContent: ["face", "time", "battery"],
    });

    expect(settings.featureSettingsVersion).toBe(5);
    expect(settings.collapsedContent).toEqual(["face", "time"]);
  });
});

describe("resetFudgeSettingsSection", () => {
  it("resets only the selected section and preserves other preferences", () => {
    const changed = {
      ...DEFAULT_FUDGE_SETTINGS,
      financeCountry: "US" as const,
      financeAmountsHidden: true,
      uiSoundVolume: 30,
    };

    const reset = resetFudgeSettingsSection(changed, "finance");

    expect(reset.financeCountry).toBe(DEFAULT_FUDGE_SETTINGS.financeCountry);
    expect(reset.financeAmountsHidden).toBe(false);
    expect(reset.uiSoundVolume).toBe(30);
  });

  it("restores a hidden feature page without changing other page settings", () => {
    const changed = {
      ...DEFAULT_FUDGE_SETTINGS,
      expandedIslandFeatures: DEFAULT_FUDGE_SETTINGS.expandedIslandFeatures.filter((id) => id !== "calendar"),
      financeCountry: "US" as const,
    };

    const reset = resetFudgeSettingsSection(changed, "calendar");

    expect(reset.expandedIslandFeatures).toEqual([...changed.expandedIslandFeatures, "calendar"]);
    expect(reset.financeCountry).toBe("US");
  });

  it("resets all preferences without sharing mutable defaults", () => {
    const reset = resetFudgeSettingsSection({ ...DEFAULT_FUDGE_SETTINGS, launchAtStartup: false }, "all");
    reset.expandedIslandFeatures.pop();

    expect(reset.launchAtStartup).toBe(DEFAULT_FUDGE_SETTINGS.launchAtStartup);
    expect(reset.expandedIslandFeatures).not.toEqual(DEFAULT_FUDGE_SETTINGS.expandedIslandFeatures);
    expect(DEFAULT_FUDGE_SETTINGS.expandedIslandFeatures).toHaveLength(12);
  });
});
