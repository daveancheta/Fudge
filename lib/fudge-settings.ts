export type CollapsedContent = "face" | "time" | "battery";
export type MusicContent = "face" | "time" | "battery" | "track" | "artwork" | "visualizer";
export type ExpandedIslandFeature = "calendar" | "pomodoro" | "clock" | "apps" | "battery" | "volume" | "brightness" | "calculator" | "todo" | "finance" | "gym" | "prayer" | "music";
import { isIslandThemeId, type IslandThemeId } from "./themes";
import { findHotkeyConflict, normalizeHotkey } from "./hotkeys";
export const REQUIRED_MUSIC_CONTENT: MusicContent[] = ["visualizer", "track", "artwork"];
export const MAX_COLLAPSED_CONTENT_COUNT = 2;
export const MAX_PRAYER_TITLE_LENGTH = 80;
export const MAX_PRAYER_TEXT_LENGTH = 2000;
export const POMODORO_ALARM_SOUNDS = {
  digital: { label: "Digital alarm", src: "/alarms/universfield-digital-alarm-clock-151920.mp3" },
  ringing: { label: "Classic ringing", src: "/alarms/universfield-alarm-clock-ringing-229175.mp3" },
  gentle: { label: "Gentle alarm", src: "/alarms/soundsgoodmusic-alarm-2-375697.mp3" },
  soft: { label: "Soft chime", src: "/alarms/u_inx5oo5fv3-alarm-327234.mp3" },
} as const;
export type PomodoroAlarmSound = keyof typeof POMODORO_ALARM_SOUNDS;
export type PrayerPeriod = "morning" | "evening";
export type PrayerContent = { title: string; text: string };
export type DailyPrayers = Record<PrayerPeriod, PrayerContent>;
export const DEFAULT_PRAYERS: DailyPrayers = {
  morning: {
    title: "A prayer for the morning",
    text: "God, thank you for the gift of this new day. Give me wisdom for the choices ahead, patience with others, and courage to do what is right. Please watch over my loved ones and help me care for the people I meet. Amen.",
  },
  evening: {
    title: "A prayer before sleep",
    text: "God, thank you for carrying me through this day. Please watch over my loved ones tonight. Help me release what I cannot change, make peace with where I fell short, and rest without fear. Comfort those who need it, and renew my strength for tomorrow. Amen.",
  },
};
export const FINANCE_COUNTRIES = {
  PH: { label: "Philippines", currency: "PHP" }, US: { label: "United States", currency: "USD" },
  CA: { label: "Canada", currency: "CAD" }, GB: { label: "United Kingdom", currency: "GBP" },
  AU: { label: "Australia", currency: "AUD" }, NZ: { label: "New Zealand", currency: "NZD" },
  JP: { label: "Japan", currency: "JPY" }, KR: { label: "South Korea", currency: "KRW" },
  CN: { label: "China", currency: "CNY" }, IN: { label: "India", currency: "INR" },
  SG: { label: "Singapore", currency: "SGD" }, MY: { label: "Malaysia", currency: "MYR" },
  ID: { label: "Indonesia", currency: "IDR" }, TH: { label: "Thailand", currency: "THB" },
  VN: { label: "Vietnam", currency: "VND" }, HK: { label: "Hong Kong", currency: "HKD" },
  TW: { label: "Taiwan", currency: "TWD" }, CH: { label: "Switzerland", currency: "CHF" },
  DE: { label: "Germany", currency: "EUR" }, FR: { label: "France", currency: "EUR" },
  ES: { label: "Spain", currency: "EUR" }, IT: { label: "Italy", currency: "EUR" },
  BR: { label: "Brazil", currency: "BRL" }, MX: { label: "Mexico", currency: "MXN" },
  AE: { label: "United Arab Emirates", currency: "AED" }, SA: { label: "Saudi Arabia", currency: "SAR" },
  ZA: { label: "South Africa", currency: "ZAR" },
} as const;
export type FinanceCountry = keyof typeof FINANCE_COUNTRIES;

export type FudgeSettings = {
  featureSettingsVersion: number;
  islandTheme: IslandThemeId;
  islandStyle: "classic" | "floating";
  launchAtStartup: boolean;
  alwaysOnTop: boolean;
  hideWhenCollapsed: boolean;
  reduceMotion: boolean;
  financeQuickAddShortcut: string;
  expandedIslandFeatures: ExpandedIslandFeature[];
  collapsedContent: CollapsedContent[];
  musicContent: MusicContent[];
  waveColor: string;
  randomWaveColor: boolean;
  animateWave: boolean;
  pomodoroSessionsUntilLongBreak: number;
  pomodoroFocusMinutes: number;
  pomodoroShortBreakMinutes: number;
  pomodoroLongBreakMinutes: number;
  pomodoroAlarmSound: PomodoroAlarmSound;
  clockAlarmSound: PomodoroAlarmSound;
  pomodoroAlarmVolume: number;
  pomodoroStartSoundVolume: number;
  clockAlarmVolume: number;
  uiSoundVolume: number;
  financeCountry: FinanceCountry;
  financeAmountsHidden: boolean;
  allowThirdPartyFaviconFallback: boolean;
  dailyPrayers: DailyPrayers;
};

export const DEFAULT_FUDGE_SETTINGS: FudgeSettings = {
  featureSettingsVersion: 7,
  islandTheme: "classic",
  islandStyle: "classic",
  launchAtStartup: true,
  alwaysOnTop: true,
  hideWhenCollapsed: false,
  reduceMotion: false,
  financeQuickAddShortcut: "Alt+Shift+E",
  expandedIslandFeatures: ["calendar", "pomodoro", "clock", "apps", "battery", "volume", "brightness", "calculator", "todo", "finance", "gym", "prayer", "music"],
  collapsedContent: ["face", "time"],
  musicContent: [...REQUIRED_MUSIC_CONTENT],
  waveColor: "#ff637d",
  randomWaveColor: true,
  animateWave: true,
  pomodoroSessionsUntilLongBreak: 4,
  pomodoroFocusMinutes: 25,
  pomodoroShortBreakMinutes: 5,
  pomodoroLongBreakMinutes: 15,
  pomodoroAlarmSound: "digital",
  clockAlarmSound: "digital",
  pomodoroAlarmVolume: 100,
  pomodoroStartSoundVolume: 100,
  clockAlarmVolume: 100,
  uiSoundVolume: 90,
  financeCountry: "PH",
  financeAmountsHidden: false,
  allowThirdPartyFaviconFallback: true,
  dailyPrayers: {
    morning: { ...DEFAULT_PRAYERS.morning },
    evening: { ...DEFAULT_PRAYERS.evening },
  },
};

export function normalizeExpandedIslandFeatures(value: unknown): ExpandedIslandFeature[] {
  const allowed: ExpandedIslandFeature[] = ["calendar", "pomodoro", "clock", "apps", "battery", "volume", "brightness", "calculator", "todo", "finance", "gym", "prayer", "music"];
  if (!Array.isArray(value)) return [...DEFAULT_FUDGE_SETTINGS.expandedIslandFeatures];
  return [...new Set(value.filter((item): item is ExpandedIslandFeature => allowed.includes(item as ExpandedIslandFeature)))];
}

export function normalizePomodoroSessions(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.min(8, Math.max(2, Math.round(value)))
    : DEFAULT_FUDGE_SETTINGS.pomodoroSessionsUntilLongBreak;
}

export function normalizePomodoroDuration(value: unknown, min: number, max: number, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.min(max, Math.max(min, Math.round(value)))
    : fallback;
}

export function normalizePomodoroAlarmSound(value: unknown): PomodoroAlarmSound {
  return typeof value === "string" && value in POMODORO_ALARM_SOUNDS
    ? value as PomodoroAlarmSound
    : DEFAULT_FUDGE_SETTINGS.pomodoroAlarmSound;
}

export function normalizeUiSoundVolume(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.min(100, Math.max(0, Math.round(value)))
    : DEFAULT_FUDGE_SETTINGS.uiSoundVolume;
}

export function normalizeAlarmVolume(value: unknown, fallback = 100): number {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.min(100, Math.max(0, Math.round(value)))
    : fallback;
}

export function normalizeFinanceCountry(value: unknown): FinanceCountry {
  return typeof value === "string" && Object.hasOwn(FINANCE_COUNTRIES, value)
    ? value as FinanceCountry
    : DEFAULT_FUDGE_SETTINGS.financeCountry;
}

export function normalizeDailyPrayers(value: unknown): DailyPrayers {
  const stored = value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
  const normalizePrayer = (period: PrayerPeriod): PrayerContent => {
    const prayer = stored[period] && typeof stored[period] === "object" && !Array.isArray(stored[period])
      ? stored[period] as Record<string, unknown>
      : {};
    return {
      title: typeof prayer.title === "string" ? prayer.title.slice(0, MAX_PRAYER_TITLE_LENGTH) : DEFAULT_PRAYERS[period].title,
      text: typeof prayer.text === "string" ? prayer.text.slice(0, MAX_PRAYER_TEXT_LENGTH) : DEFAULT_PRAYERS[period].text,
    };
  };
  return { morning: normalizePrayer("morning"), evening: normalizePrayer("evening") };
}

export function normalizeCollapsedContent(value: unknown): CollapsedContent[] {
  const valid: CollapsedContent[] = Array.isArray(value)
    ? [...new Set(value.filter((item): item is CollapsedContent => item === "face" || item === "time" || item === "battery"))]
    : value === "face" || value === "time" || value === "battery" ? [value] : [];
  if (valid.length === 0) return [...DEFAULT_FUDGE_SETTINGS.collapsedContent];
  return valid.slice(0, MAX_COLLAPSED_CONTENT_COUNT);
}

export function normalizeMusicContent(value: unknown): MusicContent[] {
  const allowed: MusicContent[] = ["face", "time", "battery", "track", "artwork", "visualizer"];
  const valid: MusicContent[] = Array.isArray(value)
    ? [...new Set(value.filter((item): item is MusicContent => allowed.includes(item as MusicContent)))]
    : [];
  if (valid.length === 0) return [...DEFAULT_FUDGE_SETTINGS.musicContent];
  const wasPreviousDefault = valid.length === 3
    && ["visualizer", "time", "artwork"].every((item) => valid.includes(item as MusicContent));
  const optional = wasPreviousDefault ? [] : valid.filter((item) => !REQUIRED_MUSIC_CONTENT.includes(item)).slice(0, 1);
  return [...REQUIRED_MUSIC_CONTENT, ...optional];
}

export function getCollapsedContentWidth(value: unknown) {
  const contents = normalizeCollapsedContent(value);
  const widths: Record<CollapsedContent, number> = { face: 32, time: 66, battery: 44 };
  return contents.reduce((total, content) => total + widths[content], 20 + Math.max(0, contents.length - 1) * 50);
}

export type SettingsSectionId = "general" | "island" | "appearance" | "music-settings" | "audio" | "accessibility" | ExpandedIslandFeature | "privacy" | "shortcuts" | "all";

export function normalizeFudgeSettings(value: unknown, legacyIslandTheme?: unknown): FudgeSettings {
  const stored = value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
  const oldVersion = typeof stored.featureSettingsVersion === "number" && Number.isFinite(stored.featureSettingsVersion)
    ? Math.max(0, Math.floor(stored.featureSettingsVersion))
    : 0;
  const expandedIslandFeatures = normalizeExpandedIslandFeatures(stored.expandedIslandFeatures);

  if (oldVersion < 1 && !expandedIslandFeatures.includes("prayer")) expandedIslandFeatures.push("prayer");
  if (oldVersion < 2 && !expandedIslandFeatures.includes("apps")) expandedIslandFeatures.push("apps");
  if (oldVersion < 7 && !expandedIslandFeatures.includes("music")) expandedIslandFeatures.push("music");

  const hotkey = typeof stored.financeQuickAddShortcut === "string" ? normalizeHotkey(stored.financeQuickAddShortcut) : null;
  const loaded: FudgeSettings = {
    ...DEFAULT_FUDGE_SETTINGS,
    featureSettingsVersion: 7,
    islandTheme: isIslandThemeId(stored.islandTheme)
      ? stored.islandTheme
      : isIslandThemeId(legacyIslandTheme) ? legacyIslandTheme : DEFAULT_FUDGE_SETTINGS.islandTheme,
    islandStyle: stored.islandStyle === "floating" ? "floating" : "classic",
    launchAtStartup: typeof stored.launchAtStartup === "boolean" ? stored.launchAtStartup : DEFAULT_FUDGE_SETTINGS.launchAtStartup,
    alwaysOnTop: typeof stored.alwaysOnTop === "boolean" ? stored.alwaysOnTop : DEFAULT_FUDGE_SETTINGS.alwaysOnTop,
    hideWhenCollapsed: typeof stored.hideWhenCollapsed === "boolean" ? stored.hideWhenCollapsed : DEFAULT_FUDGE_SETTINGS.hideWhenCollapsed,
    reduceMotion: typeof stored.reduceMotion === "boolean" ? stored.reduceMotion : DEFAULT_FUDGE_SETTINGS.reduceMotion,
    financeQuickAddShortcut: hotkey && !findHotkeyConflict(hotkey) ? hotkey : DEFAULT_FUDGE_SETTINGS.financeQuickAddShortcut,
    expandedIslandFeatures,
    collapsedContent: normalizeCollapsedContent(stored.collapsedContent),
    musicContent: normalizeMusicContent(stored.musicContent),
    waveColor: typeof stored.waveColor === "string" && /^#[\da-f]{6}$/i.test(stored.waveColor) ? stored.waveColor : DEFAULT_FUDGE_SETTINGS.waveColor,
    randomWaveColor: typeof stored.randomWaveColor === "boolean" ? stored.randomWaveColor : DEFAULT_FUDGE_SETTINGS.randomWaveColor,
    animateWave: typeof stored.animateWave === "boolean" ? stored.animateWave : DEFAULT_FUDGE_SETTINGS.animateWave,
    pomodoroSessionsUntilLongBreak: normalizePomodoroSessions(stored.pomodoroSessionsUntilLongBreak),
    pomodoroFocusMinutes: normalizePomodoroDuration(stored.pomodoroFocusMinutes, 5, 90, DEFAULT_FUDGE_SETTINGS.pomodoroFocusMinutes),
    pomodoroShortBreakMinutes: normalizePomodoroDuration(stored.pomodoroShortBreakMinutes, 1, 30, DEFAULT_FUDGE_SETTINGS.pomodoroShortBreakMinutes),
    pomodoroLongBreakMinutes: normalizePomodoroDuration(stored.pomodoroLongBreakMinutes, 5, 60, DEFAULT_FUDGE_SETTINGS.pomodoroLongBreakMinutes),
    pomodoroAlarmSound: normalizePomodoroAlarmSound(stored.pomodoroAlarmSound),
    clockAlarmSound: normalizePomodoroAlarmSound(stored.clockAlarmSound ?? stored.pomodoroAlarmSound),
    pomodoroAlarmVolume: normalizeAlarmVolume(stored.pomodoroAlarmVolume ?? stored.alarmVolume),
    pomodoroStartSoundVolume: normalizeAlarmVolume(stored.pomodoroStartSoundVolume),
    clockAlarmVolume: normalizeAlarmVolume(stored.clockAlarmVolume ?? stored.alarmVolume),
    uiSoundVolume: normalizeUiSoundVolume(stored.uiSoundVolume),
    financeCountry: normalizeFinanceCountry(stored.financeCountry),
    financeAmountsHidden: stored.financeAmountsHidden === true,
    allowThirdPartyFaviconFallback: oldVersion < 3
      ? true
      : typeof stored.allowThirdPartyFaviconFallback === "boolean" ? stored.allowThirdPartyFaviconFallback : DEFAULT_FUDGE_SETTINGS.allowThirdPartyFaviconFallback,
    dailyPrayers: normalizeDailyPrayers(stored.dailyPrayers),
  };
  return loaded;
}

export function resetFudgeSettingsSection(settings: FudgeSettings, section: SettingsSectionId): FudgeSettings {
  if (section === "all") return {
    ...DEFAULT_FUDGE_SETTINGS,
    expandedIslandFeatures: [...DEFAULT_FUDGE_SETTINGS.expandedIslandFeatures],
    collapsedContent: [...DEFAULT_FUDGE_SETTINGS.collapsedContent],
    musicContent: [...DEFAULT_FUDGE_SETTINGS.musicContent],
    dailyPrayers: {
      morning: { ...DEFAULT_PRAYERS.morning },
      evening: { ...DEFAULT_PRAYERS.evening },
    },
  };
  const reset = { ...settings };
  const featureId = ["calendar", "pomodoro", "clock", "apps", "battery", "volume", "brightness", "calculator", "todo", "finance", "gym", "prayer", "music"]
    .find((id) => id === section) as ExpandedIslandFeature | undefined;
  if (featureId && DEFAULT_FUDGE_SETTINGS.expandedIslandFeatures.includes(featureId) && !settings.expandedIslandFeatures.includes(featureId)) {
    reset.expandedIslandFeatures = [...settings.expandedIslandFeatures, featureId];
  }
  const keys: Record<Exclude<SettingsSectionId, "all">, (keyof FudgeSettings)[]> = {
    general: ["launchAtStartup"],
    island: ["alwaysOnTop", "hideWhenCollapsed", "expandedIslandFeatures"],
    appearance: ["islandTheme", "islandStyle", "collapsedContent"],
    "music-settings": ["musicContent", "waveColor", "randomWaveColor", "animateWave"],
    audio: ["pomodoroAlarmSound", "pomodoroAlarmVolume", "pomodoroStartSoundVolume", "clockAlarmSound", "clockAlarmVolume", "uiSoundVolume"],
    accessibility: ["reduceMotion"],
    pomodoro: ["pomodoroSessionsUntilLongBreak", "pomodoroFocusMinutes", "pomodoroShortBreakMinutes", "pomodoroLongBreakMinutes"],
    clock: [],
    calendar: [],
    apps: ["allowThirdPartyFaviconFallback"],
    battery: [],
    volume: [],
    brightness: [],
    calculator: [],
    todo: [],
    finance: ["financeCountry", "financeAmountsHidden"],
    gym: [],
    prayer: ["dailyPrayers"],
    music: [],
    privacy: [],
    shortcuts: ["financeQuickAddShortcut"],
  };
  for (const key of keys[section]) {
    const value = DEFAULT_FUDGE_SETTINGS[key];
    const copiedValue = key === "dailyPrayers"
      ? { morning: { ...DEFAULT_PRAYERS.morning }, evening: { ...DEFAULT_PRAYERS.evening } }
      : Array.isArray(value) ? [...value] : value;
    Object.assign(reset, { [key]: copiedValue });
  }
  const featureSections: ExpandedIslandFeature[] = ["calendar", "pomodoro", "clock", "apps", "battery", "volume", "brightness", "calculator", "todo", "finance", "gym", "prayer", "music"];
  if (featureSections.includes(section as ExpandedIslandFeature)) {
    const feature = section as ExpandedIslandFeature;
    const features = [...reset.expandedIslandFeatures];
    if (DEFAULT_FUDGE_SETTINGS.expandedIslandFeatures.includes(feature) && !features.includes(feature)) {
      const defaultIndex = DEFAULT_FUDGE_SETTINGS.expandedIslandFeatures.indexOf(feature);
      const nextDefault = DEFAULT_FUDGE_SETTINGS.expandedIslandFeatures.slice(defaultIndex + 1).find((id) => features.includes(id));
      const insertionIndex = nextDefault ? features.indexOf(nextDefault) : features.length;
      features.splice(insertionIndex, 0, feature);
    } else if (!DEFAULT_FUDGE_SETTINGS.expandedIslandFeatures.includes(feature)) {
      reset.expandedIslandFeatures = features.filter((id) => id !== feature);
    }
    reset.expandedIslandFeatures = features;
  }
  return reset;
}
