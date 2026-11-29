export type CollapsedContent = "face" | "time" | "battery";
export type MusicContent = "face" | "time" | "battery" | "track" | "artwork" | "visualizer";
export const REQUIRED_MUSIC_CONTENT: MusicContent[] = ["visualizer", "track", "artwork"];
export const POMODORO_ALARM_SOUNDS = {
  digital: { label: "Digital alarm", src: "/alarms/universfield-digital-alarm-clock-151920.mp3" },
  ringing: { label: "Classic ringing", src: "/alarms/universfield-alarm-clock-ringing-229175.mp3" },
  gentle: { label: "Gentle alarm", src: "/alarms/soundsgoodmusic-alarm-2-375697.mp3" },
  soft: { label: "Soft chime", src: "/alarms/u_inx5oo5fv3-alarm-327234.mp3" },
} as const;
export type PomodoroAlarmSound = keyof typeof POMODORO_ALARM_SOUNDS;

export type FudgeSettings = {
  islandStyle: "classic" | "floating";
  collapsedContent: CollapsedContent[];
  musicContent: MusicContent[];
  waveColor: string;
  randomWaveColor: boolean;
  animateWave: boolean;
  pomodoroSessionsUntilLongBreak: number;
  pomodoroAlarmSound: PomodoroAlarmSound;
};

export const DEFAULT_FUDGE_SETTINGS: FudgeSettings = {
  islandStyle: "classic",
  collapsedContent: ["face", "time"],
  musicContent: [...REQUIRED_MUSIC_CONTENT],
  waveColor: "#ff637d",
  randomWaveColor: true,
  animateWave: true,
  pomodoroSessionsUntilLongBreak: 4,
  pomodoroAlarmSound: "digital",
};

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
