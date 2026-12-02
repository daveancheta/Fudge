export type CollapsedContent = "face" | "time" | "battery";
export type MusicContent = "face" | "time" | "battery" | "track" | "artwork" | "visualizer";
export type ExpandedIslandFeature = "calendar" | "pomodoro" | "clock" | "apps" | "battery" | "volume" | "brightness" | "calculator" | "todo" | "finance" | "gym" | "prayer";
export const REQUIRED_MUSIC_CONTENT: MusicContent[] = ["visualizer", "track", "artwork"];
export const POMODORO_ALARM_SOUNDS = {
  digital: { label: "Digital alarm", src: "/alarms/universfield-digital-alarm-clock-151920.mp3" },
  ringing: { label: "Classic ringing", src: "/alarms/universfield-alarm-clock-ringing-229175.mp3" },
  gentle: { label: "Gentle alarm", src: "/alarms/soundsgoodmusic-alarm-2-375697.mp3" },
  soft: { label: "Soft chime", src: "/alarms/u_inx5oo5fv3-alarm-327234.mp3" },
} as const;
export type PomodoroAlarmSound = keyof typeof POMODORO_ALARM_SOUNDS;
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
  islandStyle: "classic" | "floating";
  expandedIslandFeatures: ExpandedIslandFeature[];
  collapsedContent: CollapsedContent[];
  musicContent: MusicContent[];
  waveColor: string;
  randomWaveColor: boolean;
  animateWave: boolean;
  pomodoroSessionsUntilLongBreak: number;
  pomodoroAlarmSound: PomodoroAlarmSound;
  clockAlarmSound: PomodoroAlarmSound;
  pomodoroAlarmVolume: number;
  pomodoroStartSoundVolume: number;
  clockAlarmVolume: number;
  uiSoundVolume: number;
  financeCountry: FinanceCountry;
  financeAmountsHidden: boolean;
  allowThirdPartyFaviconFallback: boolean;
};

export const DEFAULT_FUDGE_SETTINGS: FudgeSettings = {
  featureSettingsVersion: 3,
  islandStyle: "classic",
  expandedIslandFeatures: ["calendar", "pomodoro", "clock", "apps", "battery", "volume", "brightness", "calculator", "todo", "finance", "gym", "prayer"],
  collapsedContent: ["face", "time"],
  musicContent: [...REQUIRED_MUSIC_CONTENT],
  waveColor: "#ff637d",
  randomWaveColor: true,
  animateWave: true,
  pomodoroSessionsUntilLongBreak: 4,
  pomodoroAlarmSound: "digital",
  clockAlarmSound: "digital",
  pomodoroAlarmVolume: 100,
  pomodoroStartSoundVolume: 100,
  clockAlarmVolume: 100,
  uiSoundVolume: 90,
  financeCountry: "PH",
  financeAmountsHidden: false,
  allowThirdPartyFaviconFallback: true,
};

export function normalizeExpandedIslandFeatures(value: unknown): ExpandedIslandFeature[] {
  const allowed: ExpandedIslandFeature[] = ["calendar", "pomodoro", "clock", "apps", "battery", "volume", "brightness", "calculator", "todo", "finance", "gym", "prayer"];
  if (!Array.isArray(value)) return [...DEFAULT_FUDGE_SETTINGS.expandedIslandFeatures];
  return [...new Set(value.filter((item): item is ExpandedIslandFeature => allowed.includes(item as ExpandedIslandFeature)))];
}

export function normalizePomodoroSessions(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.min(8, Math.max(2, Math.round(value)))
    : DEFAULT_FUDGE_SETTINGS.pomodoroSessionsUntilLongBreak;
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

export function normalizeCollapsedContent(value: unknown): CollapsedContent[] {
  const valid: CollapsedContent[] = Array.isArray(value)
    ? [...new Set(value.filter((item): item is CollapsedContent => item === "face" || item === "time" || item === "battery"))]
    : value === "face" || value === "time" || value === "battery" ? [value] : [];
  if (valid.length === 0) return [...DEFAULT_FUDGE_SETTINGS.collapsedContent];
  return valid;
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
