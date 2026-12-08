"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { invoke, isTauri } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { currentMonitor, cursorPosition, getCurrentWindow } from "@tauri-apps/api/window";
import { disable, enable, isEnabled } from "@tauri-apps/plugin-autostart";
import { AppWindow, ArrowUp, AudioLines, BatteryMedium, BellRing, BookOpen, Calculator, CalendarDays, ChartNoAxesCombined, Clock3, Dumbbell, KeyRound, ListChecks, MessageSquareText, Pause, Play, RotateCcw, SkipBack, SkipForward, Sun, SunDim, Timer, Volume1, Volume2, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ClockIslandTools } from "@/components/clock-island-tools";
import { CalendarIslandTool } from "@/components/calendar-island-tool";
import { CalculatorIslandTool } from "@/components/calculator-island-tool";
import { FinanceIslandCompact, FinanceIslandTool } from "@/components/finance-island-tool";
import { IslandCollapsed as GymBuddyCollapsed } from "@/components/gym-buddy/IslandCollapsed";
import { IslandExpanded as GymBuddyExpanded } from "@/components/gym-buddy/IslandExpanded";
import { TodoCollapsed, TodoIslandTool } from "@/components/todo-island-tool";
import { PrayerIslandTool } from "@/components/prayer-island-tool";
import { AppShortcutsIslandTool } from "@/components/app-shortcuts-island-tool";
import { useWorkoutStore, type WorkoutState } from "@/lib/workout/store";
import { useIslandTheme } from "@/components/island-theme-provider";
import islandThemeStyles from "./island-theme.module.css";
import { getIslandTheme } from "@/lib/themes";
import { getThemeMatchedTrackWaveColor } from "@/lib/music-wave-color";
import { useFudgeSettings } from "@/lib/use-fudge-settings";
import { useChatHistory } from "@/lib/use-chat-history";
import { useBatteryPercentage } from "@/lib/use-battery-percentage";
import { getCollapsedContentWidth, normalizeCollapsedContent, normalizeMusicContent, POMODORO_ALARM_SOUNDS } from "@/lib/fudge-settings";
import { hotkeyMatchesEvent } from "@/lib/hotkeys";
import { playBrightness, playButton, playCollapse, playExpand, playNavigate, playRestComplete, playSwitch, playVolume } from "@/lib/uiSound";
import { MusicPill } from "@/components/music-pill";
import { Equalizer } from "@/components/equalizer";
import { BatteryIndicator } from "@/components/battery-indicator";

const COLLAPSED = { h: 34 };
const PLAYING_HEIGHT = 40;
const CLASSIC_WINDOW = { w: 206, h: 36 };
const EXPANDED = { w: 560, h: 360 };
const EXPANDED_WINDOW = { w: 648, h: 360 };
const MUSIC_EXPANDED = { w: 560, h: 420 };
const MUSIC_EXPANDED_WINDOW = { w: 648, h: 420 };
const CLOCK_EXPANDED = { w: 560, h: 400 };
const CLOCK_EXPANDED_WINDOW = { w: 648, h: 400 };
const APPS_EXPANDED = { w: 560, h: 520 };
const APPS_EXPANDED_WINDOW = { w: 648, h: 520 };
const CALENDAR_EXPANDED = { w: 560, h: 560 };
const CALENDAR_EXPANDED_WINDOW = { w: 648, h: 560 };
const PRAYER_EXPANDED = { w: 560, h: 640 };
const PRAYER_EXPANDED_WINDOW = { w: 648, h: 640 };
const GYM_EXPANDED = { w: 720, h: 500 };
const GYM_EXPANDED_WINDOW = { w: 808, h: 500 };
const FINANCE_EXPANDED = { w: 680, h: 460 };
const FINANCE_EXPANDED_WINDOW = { w: 768, h: 460 };
const CALCULATOR_EXPANDED = { w: 560, h: 460 };
const CALCULATOR_EXPANDED_WINDOW = { w: 648, h: 460 };
const FLOATING_TOP_GAP = 5;
const SCREEN_GAP = 8;
let islandPlacementQueue = Promise.resolve();
let lastAppliedIslandPlacement: string | null = null;
const TRANSITION_MS = 500;
const CONTENT_FADE_MS = 160;
const ACCESSORY_MS = 300;
let lastWindowSize = { w: 0, h: 0 };
type IslandToolId = "chat" | "calendar" | "pomodoro" | "clock" | "apps" | "battery" | "volume" | "brightness" | "calculator" | "todo" | "finance" | "gym" | "prayer" | "music";
function getExpandedSizes(tool: IslandToolId) {
  if (tool === "music") return { island: MUSIC_EXPANDED, window: MUSIC_EXPANDED_WINDOW };
  if (tool === "clock") return { island: CLOCK_EXPANDED, window: CLOCK_EXPANDED_WINDOW };
  if (tool === "apps") return { island: APPS_EXPANDED, window: APPS_EXPANDED_WINDOW };
  if (tool === "calendar") return { island: CALENDAR_EXPANDED, window: CALENDAR_EXPANDED_WINDOW };
  if (tool === "prayer") return { island: PRAYER_EXPANDED, window: PRAYER_EXPANDED_WINDOW };
  if (tool === "gym") return { island: GYM_EXPANDED, window: GYM_EXPANDED_WINDOW };
  if (tool === "finance") return { island: FINANCE_EXPANDED, window: FINANCE_EXPANDED_WINDOW };
  if (tool === "calculator") return { island: CALCULATOR_EXPANDED, window: CALCULATOR_EXPANDED_WINDOW };
  return { island: EXPANDED, window: EXPANDED_WINDOW };
}
const nextFrames = () => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
const ISLAND_TOOLS: { id: IslandToolId; label: string; icon: LucideIcon }[] = [
  { id: "chat", label: "Chat", icon: MessageSquareText },
  { id: "calendar", label: "Calendar", icon: CalendarDays },
  { id: "pomodoro", label: "Pomodoro", icon: Timer },
  { id: "clock", label: "Clock", icon: Clock3 },
  { id: "apps", label: "Apps & sites", icon: AppWindow },
  { id: "battery", label: "Battery", icon: BatteryMedium },
  { id: "volume", label: "Volume", icon: Volume2 },
  { id: "brightness", label: "Brightness", icon: Sun },
  { id: "calculator", label: "Calculator", icon: Calculator },
  { id: "todo", label: "To-do list", icon: ListChecks },
  { id: "finance", label: "Finance", icon: ChartNoAxesCombined },
  { id: "gym", label: "Gym Buddy", icon: Dumbbell },
  { id: "prayer", label: "Prayer", icon: BookOpen },
  { id: "music", label: "Music", icon: AudioLines },
];
const ALL_TOOL_PAGES = ISLAND_TOOLS.filter((tool) => tool.id !== "chat");
type InstalledApp = { id: string; name: string };
type MediaPlayback = {
  title: string; artist: string; artwork: string | null; sourceId: string; appName: string;
  isPlaying: boolean; canPlay: boolean; canPause: boolean; canSkipPrevious: boolean; canSkipNext: boolean;
};
async function placeWindow(w: number, h: number, style: "classic" | "floating") {
  if (!isTauri()) return;
  const placementKey = `${w}:${h}:${style}`;
  const placement = islandPlacementQueue.then(async () => {
    if (lastAppliedIslandPlacement === placementKey) return;

    const monitor = await currentMonitor();
    if (!monitor) return;
    const scale = monitor.scaleFactor;
    const screenW = monitor.size.width / scale;
    const screenH = monitor.size.height / scale;
    const screenLeft = monitor.position.x / scale;
    const screenTop = monitor.position.y / scale;
    const maxX = screenLeft + screenW - w - SCREEN_GAP;
    const minY = screenTop + (style === "floating" ? FLOATING_TOP_GAP : 0);
    const maxY = screenTop + screenH - h - SCREEN_GAP;
    const desiredX = screenLeft + (screenW - w) / 2;
    const desiredY = minY;
    await invoke("set_island_bounds", {
      x: Math.max(screenLeft + SCREEN_GAP, Math.min(maxX, desiredX)),
      y: Math.max(minY, Math.min(maxY, desiredY)),
      width: w,
      height: h,
      scaleFactor: scale,
    });
    lastAppliedIslandPlacement = placementKey;
    lastWindowSize = { w, h };
  });
  islandPlacementQueue = placement.catch(() => undefined);
  await placement;
}

export default function Island() {
  useEffect(() => {
    if (!isTauri()) return;
    let active = true;
    let unlisten: (() => void) | null = null;
    void listen("fudge-reset-local-data", () => window.location.reload()).then((stopListening) => {
      if (active) unlisten = stopListening;
      else stopListening();
    }).catch((error) => console.error("Could not listen for local data reset:", error));
    return () => { active = false; unlisten?.(); };
  }, []);

  useEffect(() => {
    if (!isTauri()) return;
    const blockContextMenu = (event: MouseEvent) => event.preventDefault();
    document.addEventListener("contextmenu", blockContextMenu);
    return () => document.removeEventListener("contextmenu", blockContextMenu);
  }, []);

  const { settings, isLoaded } = useFudgeSettings();
  const { themeId } = useIslandTheme();
  const islandTheme = getIslandTheme(themeId);
  const toolPages = settings.expandedIslandFeatures.flatMap((id) => {
    const tool = ALL_TOOL_PAGES.find((item) => item.id === id);
    return tool ? [tool] : [];
  });
  const [expanded, setExpanded] = useState(false);
  const [renderExpanded, setRenderExpanded] = useState(false);
  const [compactVisible, setCompactVisible] = useState(true);
  const [autoHidePhase, setAutoHidePhase] = useState<"idle" | "hiding" | "revealing">("idle");
  const [accessoriesMounted, setAccessoriesMounted] = useState(false);
  const [accessoriesVisible, setAccessoriesVisible] = useState(false);
  const [message, setMessage] = useState("");
  const [installedApps, setInstalledApps] = useState<InstalledApp[]>([]);
  const [mediaPlayback, setMediaPlayback] = useState<MediaPlayback | null>(null);
  const pendingPlayPauseRef = useRef<{ sourceId: string; isPlaying: boolean; expiresAt: number } | null>(null);
  const [volume, setVolume] = useState(50);
  const [brightness, setBrightness] = useState(50);
  const [brightnessAvailable, setBrightnessAvailable] = useState(false);
  const batteryPercentage = useBatteryPercentage();
  const [activeTool, setActiveTool] = useState<IslandToolId>("chat");
  const { state: workout, dispatch: dispatchWorkout } = useWorkoutStore();
  const [gymRestPulse, setGymRestPulse] = useState(false);
  const gymRestPulseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [currentTime, setCurrentTime] = useState(() => new Date());
  const pomodoroTimer = useIslandPomodoroTimer(
    settings.pomodoroSessionsUntilLongBreak,
    settings.pomodoroFocusMinutes,
    settings.pomodoroShortBreakMinutes,
    settings.pomodoroLongBreakMinutes,
    settings.pomodoroAlarmSound,
    settings.pomodoroAlarmVolume,
    settings.pomodoroStartSoundVolume,
  );
  const [clockAlarmSounding, setClockAlarmSounding] = useState(false);
  const [upcomingAlarm, setUpcomingAlarm] = useState<{ id: string; time: string; minutes: number } | null>(null);
  const upcomingAlarmTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const upcomingAlarmKeyRef = useRef<string | null>(null);
  const handleUpcomingAlarm = useCallback((alarm: { id: string; time: string; minutes: number } | null) => {
    if (!alarm) {
      upcomingAlarmKeyRef.current = null;
      if (upcomingAlarmTimerRef.current) clearTimeout(upcomingAlarmTimerRef.current);
      upcomingAlarmTimerRef.current = null;
      setUpcomingAlarm(null);
      return;
    }
    if (upcomingAlarmKeyRef.current === alarm.id) {
      if (upcomingAlarmTimerRef.current) setUpcomingAlarm(alarm);
      return;
    }
    upcomingAlarmKeyRef.current = alarm.id;
    setUpcomingAlarm(alarm);
    upcomingAlarmTimerRef.current = setTimeout(() => {
      setUpcomingAlarm(null);
      upcomingAlarmTimerRef.current = null;
    }, 10_000);
  }, []);
  const stopClockAlarmRef = useRef<(() => void) | null>(null);
  const [thinking, setThinking] = useState(false);
  const brightnessTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const brightnessInteractionRef = useRef(false);
  const brightnessWritePendingRef = useRef(0);
  const brightnessWriteQueueRef = useRef(Promise.resolve());
  const expandingRef = useRef(false);
  const collapsingRef = useRef(false);
  const compactWindowSizeRef = useRef({ w: 0, h: 0 });
  const autoHiddenRef = useRef(false);
  const revealInProgressRef = useRef(false);
  const autoHideEnabledRef = useRef(false);
  const expandedRef = useRef(expanded);
  expandedRef.current = expanded;
  const previousAutoHideSettingRef = useRef<boolean | null>(null);
  const windowInitializedRef = useRef(false);
  const revealMonitorRef = useRef<{ x: number; y: number; width: number; height: number; scaleFactor: number } | null>(null);
  const transitionTimersRef = useRef<number[]>([]);
  const clearTransitionTimers = () => {
    transitionTimersRef.current.forEach((timer) => window.clearTimeout(timer));
    transitionTimersRef.current = [];
  };
  const later = (fn: () => void, ms: number) => {
    transitionTimersRef.current.push(window.setTimeout(fn, ms));
  };
  const styleTransitionTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toolTouchStartXRef = useRef<number | null>(null);
  const previousIslandStyle = useRef(settings.islandStyle);
  const [styleTransitioning, setStyleTransitioning] = useState(false);
  const chatListRef = useRef<HTMLOListElement>(null);
  const { messages, addMessage } = useChatHistory();
  const supportedMediaPlayback = mediaPlayback && isSupportedMusicApp(mediaPlayback) ? mediaPlayback : null;
  const floating = settings.islandStyle === "floating";
  const collapsedContents = normalizeCollapsedContent(settings.collapsedContent);
  const musicContents = normalizeMusicContent(settings.musicContent);
  const extraMusicContent = musicContents.find((content): content is "face" | "time" | "battery" => content === "face" || content === "time" || content === "battery");
  const musicWaveColor = supportedMediaPlayback
    ? settings.randomWaveColor
      ? getThemeMatchedTrackWaveColor(islandTheme.accent, islandTheme.bg, `${supportedMediaPlayback.title}|${supportedMediaPlayback.artist}|${supportedMediaPlayback.sourceId}`)
      : settings.waveColor
    : islandTheme.accent;
  const expandedSize = getExpandedSizes(activeTool).island;
  const expandedWindowSize = getExpandedSizes(activeTool).window;
  const compactDisplayWidth = getCollapsedContentWidth(collapsedContents);
  const musicDisplayWidth = musicContents.reduce((width, content) => width + ({ face: 32, time: 44, battery: 44, visualizer: 28, artwork: 32, track: 92 })[content], 24 + Math.max(0, musicContents.length - 1) * 8);
  const classicCompactDisplayWidth = Math.max(CLASSIC_WINDOW.w, compactDisplayWidth);
  const classicMusicDisplayWidth = Math.max(CLASSIC_WINDOW.w, musicDisplayWidth);
  const musicPillWidth = 240 + (extraMusicContent === "face" ? 24 : extraMusicContent ? 44 : 0);
  const showActiveFeatureInCollapsed = activeTool !== "chat" && activeTool !== "music";
  const compactIsland = clockAlarmSounding
    ? { w: floating ? Math.max(classicMusicDisplayWidth, 154) : classicMusicDisplayWidth, h: PLAYING_HEIGHT }
    : upcomingAlarm
      ? { w: floating ? 190 : 246, h: PLAYING_HEIGHT }
      : showActiveFeatureInCollapsed
        ? { w: activeTool === "finance" ? 260 : Math.max(classicCompactDisplayWidth, floating ? 150 : CLASSIC_WINDOW.w), h: PLAYING_HEIGHT }
        : supportedMediaPlayback
          ? { w: Math.max(classicMusicDisplayWidth, musicPillWidth), h: 48 }
          : { w: classicCompactDisplayWidth, h: floating ? COLLAPSED.h : CLASSIC_WINDOW.h };
  const compactWindowSize = { w: compactIsland.w + (floating ? 0 : 56), h: compactIsland.h };
  useEffect(() => {
    compactWindowSizeRef.current = { w: compactWindowSize.w, h: compactWindowSize.h };
  }, [compactWindowSize.w, compactWindowSize.h]);

  useEffect(() => {
    const interval = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);
  useEffect(() => {
    if (!isLoaded || !isTauri()) return;
    let active = true;
    void (async () => {
      try {
        const enabled = await isEnabled();
        if (!active || enabled === settings.launchAtStartup) return;
        if (settings.launchAtStartup) await enable();
        else await disable();
      } catch (error) {
        console.error("Could not apply the launch-at-startup setting:", error);
      }
    })();
    return () => { active = false; };
  }, [isLoaded, settings.launchAtStartup]);
  useEffect(() => {
    if (!isLoaded || !isTauri()) return;
    void invoke("set_island_always_on_top", { enabled: settings.alwaysOnTop })
      .catch((error) => console.error("Could not apply the always-on-top setting:", error));
  }, [isLoaded, settings.alwaysOnTop]);
  useEffect(() => {
    if (!isLoaded || !isTauri() || !settings.hideWhenCollapsed) return;
    let active = true;
    const pollPointer = async () => {
      if (!active || !autoHiddenRef.current || revealInProgressRef.current) return;
      const bounds = revealMonitorRef.current;
      if (!bounds) return;
      try {
        const cursor = await cursorPosition();
        const activationHalfWidth = (compactWindowSizeRef.current.w / 2 + 12) * bounds.scaleFactor;
        const monitorCenterX = bounds.x + bounds.width / 2;
        if (!active || Math.abs(cursor.x - monitorCenterX) > activationHalfWidth || cursor.y < bounds.y || cursor.y > bounds.y + 4 * bounds.scaleFactor) return;
        revealInProgressRef.current = true;
        const win = getCurrentWindow();
        const size = compactWindowSizeRef.current;
        await placeWindow(size.w, size.h, settings.islandStyle);
        await win.show();
        autoHiddenRef.current = false;
        setAutoHidePhase("revealing");
        window.setTimeout(() => setAutoHidePhase("idle"), 420);
      } catch (error) {
        console.error("Could not reveal the collapsed Island:", error);
      } finally {
        revealInProgressRef.current = false;
      }
    };
    const timer = window.setInterval(() => void pollPointer(), 120);
    return () => { active = false; window.clearInterval(timer); };
  }, [isLoaded, settings.hideWhenCollapsed, settings.islandStyle]);
  useEffect(() => {
    if (!isLoaded || !isTauri()) return;
    const previousValue = previousAutoHideSettingRef.current;
    previousAutoHideSettingRef.current = settings.hideWhenCollapsed;
    if (previousValue === null) return;
    if (!settings.hideWhenCollapsed && autoHiddenRef.current) {
      void getCurrentWindow().show().then(() => { autoHiddenRef.current = false; setAutoHidePhase("idle"); })
        .catch((error) => console.error("Could not show the Island after disabling auto-hide:", error));
      return;
    }
    if (settings.hideWhenCollapsed && !expanded && !collapsingRef.current && !autoHiddenRef.current) {
      void (async () => {
        try {
          const monitor = await currentMonitor();
          if (monitor) revealMonitorRef.current = { x: monitor.position.x, y: monitor.position.y, width: monitor.size.width, height: monitor.size.height, scaleFactor: monitor.scaleFactor };
          setAutoHidePhase("hiding");
          const delay = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 280;
          await new Promise<void>((resolve) => window.setTimeout(resolve, delay));
          if (expanded || !previousAutoHideSettingRef.current) {
            setAutoHidePhase("idle");
            return;
          }
          autoHiddenRef.current = true;
          await getCurrentWindow().hide();
          setAutoHidePhase("idle");
        } catch (error) {
          autoHiddenRef.current = false;
          setAutoHidePhase("idle");
          console.error("Could not hide the idle Island:", error);
        }
      })();
    }
  }, [isLoaded, settings.hideWhenCollapsed, expanded]);
  useEffect(() => {
    if (isLoaded) autoHideEnabledRef.current = settings.hideWhenCollapsed;
  }, [isLoaded, settings.hideWhenCollapsed]);
  useEffect(() => {
    if (!isTauri()) return;
    let active = true;
    let unlisten: (() => void) | null = null;
    void listen<{ enabled: boolean }>("fudge-auto-hide-updated", ({ payload }) => {
      autoHideEnabledRef.current = payload.enabled;
      if (!payload.enabled) {
        if (autoHiddenRef.current) {
          void getCurrentWindow().show().then(() => {
            autoHiddenRef.current = false;
            setAutoHidePhase("revealing");
            window.setTimeout(() => setAutoHidePhase("idle"), 420);
          }).catch((error) => console.error("Could not show the Island after disabling auto-hide:", error));
        }
        return;
      }
      if (expandedRef.current || autoHiddenRef.current) return;
      void (async () => {
        try {
          const monitor = await currentMonitor();
          if (monitor) revealMonitorRef.current = { x: monitor.position.x, y: monitor.position.y, width: monitor.size.width, height: monitor.size.height, scaleFactor: monitor.scaleFactor };
          setAutoHidePhase("hiding");
          const delay = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 280;
          await new Promise<void>((resolve) => window.setTimeout(resolve, delay));
          if (!autoHideEnabledRef.current || expandedRef.current) { setAutoHidePhase("idle"); return; }
          autoHiddenRef.current = true;
          await getCurrentWindow().hide();
          setAutoHidePhase("idle");
        } catch (error) {
          autoHiddenRef.current = false;
          setAutoHidePhase("idle");
          console.error("Could not apply Island auto-hide:", error);
        }
      })();
    }).then((stopListening) => {
      if (active) unlisten = stopListening;
      else stopListening();
    }).catch((error) => console.error("Could not listen for Island auto-hide changes:", error));
    return () => { active = false; unlisten?.(); };
  }, []);
  useEffect(() => () => {
    if (upcomingAlarmTimerRef.current) clearTimeout(upcomingAlarmTimerRef.current);
  }, []);
  useEffect(() => () => {
    transitionTimersRef.current.forEach(window.clearTimeout);
  }, []);

  const reply = useCallback((text: string) => {
    addMessage(text, "assistant");
  }, [addMessage]);

  useEffect(() => {
    if (!isLoaded || !isTauri() || windowInitializedRef.current) return;
    windowInitializedRef.current = true;
    const win = getCurrentWindow();
    void (async () => {
      try {
        await placeWindow(compactWindowSize.w, compactWindowSize.h, settings.islandStyle);
        const monitor = await currentMonitor();
        if (monitor) revealMonitorRef.current = { x: monitor.position.x, y: monitor.position.y, width: monitor.size.width, height: monitor.size.height, scaleFactor: monitor.scaleFactor };
        if (settings.hideWhenCollapsed) {
          autoHiddenRef.current = true;
          await win.hide();
        } else {
          await win.show();
        }
      } catch (error) {
        windowInitializedRef.current = false;
        console.error("Could not initialize the Island window:", error);
      }
    })();
    void invoke<InstalledApp[]>("list_installed_apps").then(setInstalledApps).catch(() => setInstalledApps([]));
  }, [isLoaded]);

  useEffect(() => {
    if (previousIslandStyle.current === settings.islandStyle) return;
    previousIslandStyle.current = settings.islandStyle;
    setStyleTransitioning(true);
    if (styleTransitionTimer.current) clearTimeout(styleTransitionTimer.current);
    styleTransitionTimer.current = setTimeout(() => setStyleTransitioning(false), 420);
    return () => { if (styleTransitionTimer.current) clearTimeout(styleTransitionTimer.current); };
  }, [settings.islandStyle]);

  useEffect(() => {
    let active = true;
    const refresh = async () => {
      try {
        const next = await invoke<MediaPlayback | null>("get_media_playback");
        const supportedPlayback = next && isSupportedMusicApp(next) ? next : null;
        if (!active) return;
        const pending = pendingPlayPauseRef.current;
        if (pending && Date.now() < pending.expiresAt && supportedPlayback?.sourceId === pending.sourceId && supportedPlayback.isPlaying !== pending.isPlaying) {
          setMediaPlayback((current) => current?.sourceId === pending.sourceId ? { ...supportedPlayback, isPlaying: pending.isPlaying } : supportedPlayback);
          return;
        }
        if (pending && (Date.now() >= pending.expiresAt || supportedPlayback?.isPlaying === pending.isPlaying || supportedPlayback?.sourceId !== pending.sourceId)) {
          pendingPlayPauseRef.current = null;
        }
        setMediaPlayback((current) => JSON.stringify(current) === JSON.stringify(supportedPlayback) ? current : supportedPlayback);
      } catch { if (active) setMediaPlayback(null); }
    };
    void refresh();
    const interval = setInterval(refresh, 2500);
    return () => { active = false; clearInterval(interval); };
  }, []);

  useEffect(() => {
    if (!accessoriesVisible) return;
    let active = true;
    const refreshVolume = async () => {
      try {
        const current = await invoke<number>("get_system_volume");
        if (active) setVolume(Math.max(0, Math.min(100, Math.round(current / 2) * 2)));
      } catch (error) { console.error("Could not read system volume:", error); }
    };
    const refreshBrightness = async () => {
      if (!active || brightnessInteractionRef.current || brightnessTimer.current || brightnessWritePendingRef.current) return;
      try {
        const current = await invoke<number>("get_system_brightness");
        if (active && !brightnessInteractionRef.current && !brightnessTimer.current && !brightnessWritePendingRef.current) {
          setBrightness(Math.max(0, Math.min(100, current)));
          setBrightnessAvailable(true);
        }
      } catch (error) { if (active) setBrightnessAvailable(false); console.error("Could not read display brightness:", error); }
    };
    void refreshBrightness();
    void refreshVolume();
    const volumeInterval = setInterval(refreshVolume, 2000);
    const brightnessInterval = setInterval(refreshBrightness, 5000);
    return () => {
      active = false;
      clearInterval(volumeInterval);
      clearInterval(brightnessInterval);
    };
  }, [accessoriesVisible]);

  useEffect(() => () => {
    if (brightnessTimer.current) clearTimeout(brightnessTimer.current);
  }, []);

  useEffect(() => {
    if (expanded && activeTool === "chat" && chatListRef.current) chatListRef.current.scrollTo({ top: chatListRef.current.scrollHeight, behavior: "smooth" });
  }, [expanded, activeTool, messages, thinking]);

  useEffect(() => {
    if (workout.screen !== "rest" || workout.pausedAt !== null || workout.restEndsAt === null) return;
    const timer = window.setTimeout(() => {
      const now = Date.now();
      dispatchWorkout({ type: "rest-done", now });
      playRestComplete(settings.uiSoundVolume);
      if (!expanded) {
        setGymRestPulse(true);
        if (gymRestPulseTimerRef.current) clearTimeout(gymRestPulseTimerRef.current);
        gymRestPulseTimerRef.current = setTimeout(() => setGymRestPulse(false), 600);
      }
    }, Math.max(0, workout.restEndsAt - Date.now()));
    return () => clearTimeout(timer);
  }, [workout.screen, workout.pausedAt, workout.restEndsAt, expanded, dispatchWorkout, settings.uiSoundVolume]);

  useEffect(() => {
    if (collapsingRef.current) return;
    const size = expanded ? expandedWindowSize : compactWindowSize;
    const prev = lastWindowSize;
    const shrinking = size.w < prev.w || size.h < prev.h;
    if (!shrinking) {
      void placeWindow(size.w, size.h, settings.islandStyle);
      return;
    }
    if (size.w > prev.w || size.h > prev.h) {
      void placeWindow(Math.max(size.w, prev.w), Math.max(size.h, prev.h), settings.islandStyle);
    }
    const timer = window.setTimeout(() => void placeWindow(size.w, size.h, settings.islandStyle), TRANSITION_MS + 60);
    return () => window.clearTimeout(timer);
  }, [expanded, compactWindowSize.w, compactWindowSize.h, expandedWindowSize.w, expandedWindowSize.h, settings.islandStyle]);

  const expand = async (tool: IslandToolId = activeTool) => {
    if (expanded || expandingRef.current) return;
    expandingRef.current = true;
    clearTransitionTimers();
    playExpand(settings.uiSoundVolume);
    const target = getExpandedSizes(tool).window;
    try {
      await placeWindow(target.w, target.h, settings.islandStyle);
      await nextFrames();
    } catch (error) {
      console.error("Could not expand the island window:", error);
      return;
    } finally {
      expandingRef.current = false;
    }
    collapsingRef.current = false;
    setCompactVisible(false);
    setRenderExpanded(true);
    setAccessoriesMounted(true);
    setAccessoriesVisible(false);
    setExpanded(true);
    later(() => setAccessoriesVisible(true), TRANSITION_MS);
  };
  const collapse = () => {
    if (!expanded || collapsingRef.current) return;
    collapsingRef.current = true;
    clearTransitionTimers();
    playCollapse(settings.uiSoundVolume);
    const hadAccessories = accessoriesVisible;
    setAccessoriesVisible(false);
    later(() => {
      setCompactVisible(false);
      setExpanded(false); // CSS pill shrinks, compact content stays hidden
      later(() => setRenderExpanded(false), CONTENT_FADE_MS);
      later(() => setAccessoriesMounted(false), TRANSITION_MS);
      later(() => {
        void (async () => {
          const size = compactWindowSizeRef.current;
          try { await placeWindow(size.w, size.h, settings.islandStyle); } catch (error) { console.error(error); }
          await nextFrames();
          setCompactVisible(true); // fade compact content in after the native resize
          collapsingRef.current = false;
          if (settings.hideWhenCollapsed && isTauri()) {
            try {
              const monitor = await currentMonitor();
              if (monitor) {
                revealMonitorRef.current = {
                  x: monitor.position.x,
                  y: monitor.position.y,
                  width: monitor.size.width,
                  height: monitor.size.height,
                  scaleFactor: monitor.scaleFactor,
                };
              }
              setAutoHidePhase("hiding");
              const hideDelay = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 280;
              await new Promise<void>((resolve) => window.setTimeout(resolve, hideDelay));
              if (!autoHideEnabledRef.current) { setAutoHidePhase("idle"); return; }
              autoHiddenRef.current = true;
              await getCurrentWindow().hide();
              setAutoHidePhase("idle");
            } catch (error) {
              autoHiddenRef.current = false;
              console.error("Could not hide the collapsed Island:", error);
            }
          }
        })();
      }, TRANSITION_MS + 40);
    }, hadAccessories ? ACCESSORY_MS : 0);
  };
  const navigateToTool = useCallback((tool: IslandToolId) => {
    if (activeTool === tool) return;
    playNavigate(settings.uiSoundVolume);
    setActiveTool(tool);
  }, [activeTool, settings.uiSoundVolume]);
  useEffect(() => {
    if (activeTool !== "chat" && !settings.expandedIslandFeatures.includes(activeTool)) {
      const timeout = window.setTimeout(() => navigateToTool("chat"), 0);
      return () => window.clearTimeout(timeout);
    }
  }, [activeTool, navigateToTool, settings.expandedIslandFeatures]);
  useEffect(() => {
    const handleFinanceQuickAdd = (event: KeyboardEvent) => {
      if (!hotkeyMatchesEvent(settings.financeQuickAddShortcut, event)) return;
      event.preventDefault();
      navigateToTool("finance");
      void expand("finance");
      window.setTimeout(() => window.dispatchEvent(new Event("fudge-finance-quick-add")), 280);
    };
    window.addEventListener("keydown", handleFinanceQuickAdd);
    return () => window.removeEventListener("keydown", handleFinanceQuickAdd);
  }, [activeTool, expanded, navigateToTool, settings.financeQuickAddShortcut]);
  const controlMedia = async (action: "previous" | "playPause" | "next") => {
    if (!mediaPlayback) return;
    const previous = mediaPlayback;
    const targetIsPlaying = action === "playPause" ? !previous.isPlaying : null;
    if (targetIsPlaying !== null) {
      pendingPlayPauseRef.current = { sourceId: previous.sourceId, isPlaying: targetIsPlaying, expiresAt: Date.now() + 5000 };
      setMediaPlayback({ ...previous, isPlaying: targetIsPlaying });
    }
    try {
      await invoke("control_media_session", { sourceId: mediaPlayback.sourceId, action });
      if (targetIsPlaying === null) setMediaPlayback(await invoke<MediaPlayback | null>("get_media_playback"));
    } catch (error) {
      if (targetIsPlaying !== null) {
        pendingPlayPauseRef.current = null;
        setMediaPlayback((current) => current?.sourceId === previous.sourceId ? previous : current);
      }
      console.error("Could not control media playback:", error);
    }
  };

  const controlVolume = async (nextVolume: number) => {
    const next = Math.max(0, Math.min(100, Math.round(nextVolume / 2) * 2));
    if (next !== volume) playVolume(next, settings.uiSoundVolume);
    const steps = Math.round((next - volume) / 2);
    setVolume(next);
    for (let step = 0; step < Math.abs(steps); step += 1) {
      try { await invoke("adjust_system_volume", { direction: steps > 0 ? "up" : "down" }); }
      catch (error) { console.error("Could not adjust system volume:", error); break; }
    }
  };

  const controlBrightness = (nextBrightness: number) => {
    const next = Math.max(0, Math.min(100, Math.round(nextBrightness)));
    if (next !== brightness) playBrightness(next, settings.uiSoundVolume);
    setBrightness(next);
    if (brightnessTimer.current) clearTimeout(brightnessTimer.current);
    brightnessTimer.current = setTimeout(() => {
      brightnessTimer.current = null;
      brightnessWritePendingRef.current += 1;
      brightnessWriteQueueRef.current = brightnessWriteQueueRef.current.then(async () => {
        try {
          await invoke("set_system_brightness", { brightness: next });
        } catch (error) {
          setBrightnessAvailable(false);
          console.error("Could not set display brightness:", error);
        } finally {
          brightnessWritePendingRef.current -= 1;
        }
      });
    }, 120);
  };

  const executeCommand = async (text: string) => {
    const value = text.trim();
    if (/^(?:please\s+)?(?:open|show|launch)\s+fudge\s+settings[.!?]*$/i.test(value)) {
      try { await invoke("open_settings"); reply("Opening Fudge settings."); }
      catch (error) { reply(String(error)); }
      return;
    }
    if (/^(?:what|which|list)\s+(?:apps|applications)(?:\s+can\s+you\s+open)?[?!.]*$/i.test(value)) {
      reply(installedApps.length ? `Installed apps: ${installedApps.slice(0, 20).map((app) => app.name).join(", ")}.` : "I couldn’t load the installed app list.");
      return;
    }
    const close = value.match(/^(?:please\s+)?(?:close|quit|exit|stop)\s+(?:the\s+)?(.+?)[.!?]*$/i);
    const open = value.match(/^(?:please\s+)?(?:open|launch|start)\s+(?:the\s+)?(.+?)[.!?]*$/i);
    const action = close ? "close" : open ? "open" : null;
    const name = (close ?? open)?.[1];
    if (action && name) {
      const normalize = (input: string) => input.toLocaleLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
      const matches = installedApps.filter((app) => normalize(app.name).includes(normalize(name)));
      if (matches.length !== 1) {
        reply(matches.length ? `Several apps match: ${matches.slice(0, 5).map((app) => app.name).join(", ")}.` : `I couldn’t find an installed app named “${name}”.`);
      } else if (action === "open") {
        reply(`Opening ${matches[0].name}…`);
        try { await invoke("launch_installed_app", { appId: matches[0].id }); }
        catch (error) { reply(String(error)); }
      } else {
        try {
          const result = await invoke<string>("close_installed_app", { appId: matches[0].id });
          reply(result);
        } catch (error) { reply(String(error)); }
      }
      return;
    }
    reply("I work offline. I can list installed apps, open or close an app, open settings, and control the music shown above.");
  };

  const openActivationWindow = () => {
    if (isTauri()) {
      void invoke("open_activation_window").catch((error) => {
        console.error("Could not open the activation window:", error);
      });
      return;
    }

    window.open("/activate", "_blank", "popup,width=460,height=620");
  };

  const sendMessage = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = message.trim();
    if (!value) return;
    addMessage(value, "user");
    setMessage("");
    setThinking(true);
    try { await executeCommand(value); }
    finally { setThinking(false); }
  };

  const stepTool = (amount: number) => {
    if (!toolPages.length) return;
    const currentIndex = toolPages.findIndex((tool) => tool.id === activeTool);
    const nextIndex = Math.max(0, Math.min(toolPages.length - 1, currentIndex + amount));
    if (toolPages[nextIndex]) navigateToTool(toolPages[nextIndex].id);
  };

  const activeToolDetails = ALL_TOOL_PAGES.find((tool) => tool.id === activeTool);
  const ActiveToolIcon = activeToolDetails?.icon;
  return (
    <main onClickCapture={(event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const button = target.closest("button");
      if (!button || button.dataset.sound === "skip") return;
      if (button.getAttribute("role") === "switch") playSwitch(button.getAttribute("aria-checked") !== "true", settings.uiSoundVolume);
      else if (button.hasAttribute("aria-pressed")) playSwitch(button.getAttribute("aria-pressed") !== "true", settings.uiSoundVolume);
      else playButton(settings.uiSoundVolume);
    }} className="flex h-screen w-screen justify-center bg-transparent">
      <section aria-label={expanded ? "Dynamic Island" : "Expand Dynamic Island"} role={expanded ? "region" : "button"} tabIndex={expanded ? undefined : 0} onClick={!expanded ? () => void expand() : undefined} onKeyDown={!expanded ? (event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); void expand(); } } : undefined}
        data-theme={themeId} data-style={settings.islandStyle} data-tool={activeTool} className={`${islandThemeStyles.island} relative top-0 flex shrink-0 flex-col select-none overflow-visible border-0 ${expanded ? "" : "cursor-pointer"} ${styleTransitioning ? "island-style-transition" : ""} ${autoHidePhase === "hiding" ? "island-auto-hide" : autoHidePhase === "revealing" ? "island-auto-reveal" : ""}`}
        style={{
          "--bg": islandTheme.bg, "--fg": islandTheme.fg, "--ac": islandTheme.accent, "--f": "24px",
          marginTop: floating ? FLOATING_TOP_GAP : 0,
          width: expanded ? expandedSize.w : compactIsland.w, height: expanded ? expandedSize.h : compactIsland.h, borderRadius: expanded ? (floating ? 28 : "0 0 28px 28px") : floating ? 9999 : "0 0 16px 16px",
          backdropFilter: "none",
          WebkitBackdropFilter: "none",
          opacity: !expanded && gymRestPulse ? 0.82 : 1,
          transition: "width 500ms cubic-bezier(0.22,1,0.36,1), height 500ms cubic-bezier(0.22,1,0.36,1), border-radius 500ms cubic-bezier(0.22,1,0.36,1), opacity 180ms ease, background-color 200ms ease, color 200ms ease"
        } as CSSProperties}>
        {renderExpanded ? <div className="absolute inset-0 flex justify-center overflow-hidden" style={{ borderRadius: "inherit" }}>
          <div data-closing={!expanded} className="island-expanded-content relative flex shrink-0 flex-col" style={{ width: expandedSize.w, height: expandedSize.h }}>
            <header className={`flex shrink-0 items-center justify-between px-6 py-3 ${activeTool === "music" ? "" : "border-b border-white/[0.08]"}`}>
              <div className="flex items-center gap-2.5"><img src="/fudge-app-icon.png" alt="" width="36" height="36" className="size-9 rounded-[10px]" /><span className="text-[12px] font-medium tracking-[-0.02em] text-white/90">Fudge</span>
              </div>
              <button data-sound="skip" type="button" aria-label="Collapse Dynamic Island" title="Collapse" onClick={collapse} onContextMenu={(event) => event.preventDefault()} className="grid size-8 place-items-center rounded-full text-[color:color-mix(in_srgb,var(--fg)_65%,transparent)] outline-none hover:bg-[color:color-mix(in_srgb,var(--fg)_8%,transparent)] hover:text-[color:var(--fg)] focus-visible:ring-2 focus-visible:ring-[color:var(--fg)]"><span aria-hidden="true" className="size-2 rounded-full bg-[color:var(--fg)]" /></button>
            </header>
            <nav aria-label="Expanded sections" className={`flex h-10 shrink-0 items-center justify-between px-5 ${activeTool === "music" ? "border-y border-[color:color-mix(in_srgb,var(--fg)_12%,transparent)]" : "border-b border-white/[0.08]"}`}>
              <button data-sound="skip" type="button" aria-pressed={activeTool === "chat"} onClick={() => navigateToTool("chat")} className={`rounded-md px-2.5 py-1.5 text-[11px] transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-[color:var(--fg)]/70 ${activeTool === "chat" ? themeId === "white" ? "bg-[color:var(--fg)] text-[color:var(--bg)]" : "bg-white text-black" : "text-white/55 hover:bg-white/[0.06] hover:text-white"}`}>Chat</button>
              {activeToolDetails && ActiveToolIcon && <span className="flex items-center gap-2 text-[11px] leading-none text-white/70">{activeTool === "music" ? <><span className="flex items-end gap-[2px]" aria-hidden="true">{[4, 8, 6, 10, 5].map((height, index) => <span key={index} className={`${supportedMediaPlayback?.isPlaying && settings.animateWave ? "music-bar" : "music-bar-still"} w-[2px] rounded-full`} style={{ height, backgroundColor: musicWaveColor, animationDelay: `${index * 70}ms` }} />)}</span><span>Music</span></> : <><ActiveToolIcon aria-hidden="true" className="size-3.5 text-white/45" />{activeToolDetails.label}</>}</span>}
            </nav>
            {activeTool === "chat" ? <>
              <ol ref={chatListRef} aria-live="polite" className="scrollable-div flex min-h-0 flex-1 list-none flex-col gap-3 overflow-y-auto px-5 py-4 text-xs">
                <li className="flex max-w-[92%] items-end self-start"><div className="rounded-2xl rounded-bl-md border border-white/[0.08] bg-[#151515] px-3.5 py-3 text-[11px] leading-[1.65] text-white/70"><p className="mb-1.5 text-[15px] font-medium text-white/90">Your offline companion</p>Use local shortcuts such as <span className="text-white/90">“open Notepad”</span>. No account, AI service, or cloud connection is used.</div></li>
                {messages.map((item, index) => <li key={`${index}-${item.text}`} className={`max-w-[86%] rounded-2xl px-3.5 py-2.5 text-[11px] leading-[1.6] ${item.from === "user" ? `self-end rounded-br-md ${themeId === "white" ? "bg-[color:var(--fg)] text-[color:var(--bg)]" : "bg-white text-black"}` : "self-start rounded-bl-md border border-white/[0.08] bg-[#151515] text-white/85"}`}>{item.text}</li>)}
                {thinking && <li role="status" className="max-w-[86%] self-start rounded-2xl rounded-bl-md border border-white/[0.08] bg-[#151515] px-3.5 py-2.5 text-[11px] text-white/50">Working…</li>}
              </ol>
              <form onSubmit={sendMessage} className="shrink-0 border-t border-white/[0.08] px-4 pb-3.5 pt-3"><div className="flex items-center gap-2 rounded-xl border border-white/[0.12] bg-black p-1.5 pl-3.5 focus-within:border-white/40">
                <Input aria-label="Local command" value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Enter a local command" className="h-8 min-w-0 flex-1 cursor-text select-text border-0 bg-transparent px-0 text-[11px] text-white placeholder:text-white/30 shadow-none focus-visible:ring-0" />
                <Button type="submit" disabled={!message.trim()} size="icon-sm" aria-label="Run command" className={`size-8 rounded-lg shadow-none disabled:bg-white/[0.07] disabled:text-white/25 ${themeId === "white" ? "bg-[color:var(--fg)] text-[color:var(--bg)] hover:opacity-85" : "bg-white text-black hover:bg-white/85"}`}><ArrowUp className="size-4" /></Button>
              </div><p className="mt-2 text-center text-[9px] text-white/25">“open [app name]” · “list apps”</p></form>
            </> : <div key={activeTool} aria-live="polite" className={`island-tool-page flex min-h-0 flex-1 ${activeTool === "finance" ? "touch-pan-y overflow-hidden px-4 py-2" : activeTool === "gym" ? "scrollable-div touch-pan-y overflow-y-auto px-4 py-2" : activeTool === "todo" || activeTool === "calendar" ? "touch-pan-y overflow-hidden px-4 py-3" : activeTool === "prayer" ? "touch-pan-y overflow-hidden px-4 py-3" : activeTool === "calculator" ? "h-full items-stretch justify-stretch overflow-hidden px-4 py-2" : activeTool === "music" ? "items-center justify-center px-4 py-3 sm:px-8" : "items-center justify-center px-8 py-5"}`} onTouchStart={(event) => { toolTouchStartXRef.current = event.touches[0]?.clientX ?? null; }} onTouchEnd={(event) => {
              const startX = toolTouchStartXRef.current;
              const endX = event.changedTouches[0]?.clientX;
              toolTouchStartXRef.current = null;
              if (activeTool === "finance") return;
              if (startX === null || endX === undefined || Math.abs(startX - endX) < 40) return;
              stepTool(startX > endX ? 1 : -1);
            }}>
              {activeTool === "gym" ? <GymBuddyExpanded workout={workout} dispatch={dispatchWorkout} onCollapse={collapse} onDone={() => dispatchWorkout({ type: "done" })} /> : activeTool === "music" ? <MusicIslandPage playback={supportedMediaPlayback} waveColor={musicWaveColor} animateWave={settings.animateWave} onControl={controlMedia} /> : <IslandToolPreview id={activeTool} currentTime={currentTime} volume={volume} brightness={brightness} batteryPercentage={batteryPercentage} pomodoroSessionsUntilLongBreak={settings.pomodoroSessionsUntilLongBreak} pomodoroTimer={pomodoroTimer} installedApps={installedApps} allowThirdPartyFaviconFallback={settings.allowThirdPartyFaviconFallback} />}
            </div>}
            <nav aria-label="Choose a tool page" className={`flex h-12 shrink-0 items-center justify-center border-t ${activeTool === "music" ? "border-[color:color-mix(in_srgb,var(--fg)_12%,transparent)] py-3" : "border-white/[0.08]"}`}>
              {toolPages.map(({ id, label }) => <button data-sound="skip" key={id} type="button" aria-label={label} aria-current={activeTool === id ? "page" : undefined} title={label} onClick={() => navigateToTool(id)} className="group grid h-8 w-5 place-items-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-[color:var(--ac)]"><span aria-hidden="true" data-current={activeTool === id} className={`${islandThemeStyles.toolNavDot} h-[7px] rounded-full ${activeTool === id ? "w-[18px]" : "w-1.5"}`} /></button>)}
            </nav>
          </div>
        </div> : !compactVisible ? null : clockAlarmSounding ? <div role="alert" className="island-compact-content flex h-full w-full items-center justify-center gap-2 px-3"><BellRing aria-hidden="true" className="alarm-ring size-3.5 text-white/70" /><span className="text-[10px] font-medium text-white/85">Alarm</span><button type="button" aria-label="Stop alarm" onClick={(event) => { event.stopPropagation(); stopClockAlarmRef.current?.(); }} onKeyDown={(event) => event.stopPropagation()} className="ml-1 rounded-md bg-white px-2.5 py-1 text-[9px] font-medium text-black transition-colors hover:bg-white/85 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/60">Stop</button></div> : upcomingAlarm ? <div role="status" aria-label={`Alarm at ${upcomingAlarm.time}, in ${upcomingAlarm.minutes} minutes`} className="island-compact-content flex h-full w-full items-center justify-center gap-2 px-3"><BellRing aria-hidden="true" className="alarm-ring size-3.5 text-white/70" /><span className="text-[10px] font-medium text-white/85">Alarm</span><span className="font-mono text-[11px] tabular-nums text-[color:var(--fg)]">{upcomingAlarm.time}</span><span className="text-[9px] text-white/40">in {upcomingAlarm.minutes} min</span></div> : showActiveFeatureInCollapsed ? <ActiveFeatureCollapsed tool={activeTool as Exclude<IslandToolId, "chat">} workout={workout} currentTime={currentTime} volume={volume} brightness={brightness} batteryPercentage={batteryPercentage} hideAmounts={settings.financeAmountsHidden} pomodoroTimer={pomodoroTimer} /> : supportedMediaPlayback ? <MusicPill title={supportedMediaPlayback.title} artist={supportedMediaPlayback.artist} albumArt={supportedMediaPlayback.artwork} isPlaying={supportedMediaPlayback.isPlaying && settings.animateWave} waveColor={musicWaveColor} extraContent={extraMusicContent} timeLabel={formatClockTime(currentTime)} batteryPercentage={batteryPercentage} /> : <div className={`island-compact-content flex h-full w-full items-center justify-center px-2.5 ${collapsedContents.length > 1 ? "gap-[50px]" : ""}`}>
          {collapsedContents.map((content) => content === "face" ? <IslandFace key={content} /> : content === "time" ? <time key={content} className="w-[66px] shrink-0 text-center font-mono text-[10px] font-medium tabular-nums text-[color:var(--fg)]">{formatClockTime(currentTime)}</time> : <span key={content} className="flex items-center gap-1.5 text-white/80"><BatteryIndicator percentage={batteryPercentage} /><span className="font-mono text-[10px] font-medium tabular-nums">{batteryPercentage === null ? "--" : `${batteryPercentage}%`}</span></span>)}
        </div>}
        <div className="pointer-events-none absolute inset-0 z-20 flex justify-center overflow-hidden" style={{ borderRadius: "inherit" }}><div data-closing={!expanded} className={`island-expanded-content relative shrink-0 ${renderExpanded && activeTool === "clock" ? "block" : "hidden"}`} style={{ width: expandedSize.w, height: expandedSize.h }}><div className="pointer-events-auto absolute inset-x-0" style={{ top: 100, bottom: 36 }}><ClockIslandTools now={currentTime} alarmSound={settings.clockAlarmSound} alarmVolume={settings.clockAlarmVolume} uiSoundVolume={settings.uiSoundVolume} alarmSounding={clockAlarmSounding} onAlarmSounding={setClockAlarmSounding} onUpcomingAlarm={handleUpcomingAlarm} stopAlarmRef={stopClockAlarmRef} /></div></div></div>
        {accessoriesMounted && <aside data-theme={themeId} aria-label="Screen brightness" aria-hidden={!accessoriesVisible} className={`${islandThemeStyles.islandAccessory} absolute left-[-44px] top-1/2 z-30 flex h-40 w-9 flex-col items-center justify-between rounded-full border py-3`} style={{ "--bg": islandTheme.bg, "--fg": islandTheme.fg, "--ac": islandTheme.accent, transform: `translate(${accessoriesVisible ? "0" : "24px"}, -50%)`, opacity: accessoriesVisible ? 1 : 0, pointerEvents: accessoriesVisible ? "auto" : "none", transition: "transform 300ms cubic-bezier(0.4,0,0.2,1), opacity 220ms ease, background-color 200ms ease, color 200ms ease" } as CSSProperties}>
          <Sun aria-hidden="true" className="size-4 text-[color:var(--ac)]" />
          <input aria-label={`Screen brightness ${brightness}%`} type="range" min="0" max="100" step="1" value={brightness} disabled={!brightnessAvailable} onPointerDown={() => { brightnessInteractionRef.current = true; }} onPointerUp={() => { brightnessInteractionRef.current = false; }} onPointerCancel={() => { brightnessInteractionRef.current = false; }} onKeyDown={() => { brightnessInteractionRef.current = true; }} onKeyUp={() => { brightnessInteractionRef.current = false; }} onBlur={() => { brightnessInteractionRef.current = false; }} onChange={(event) => controlBrightness(Number(event.currentTarget.value))} style={{ accentColor: "var(--ac)" }} className="island-volume-slider h-24 w-5 cursor-pointer disabled:cursor-not-allowed disabled:opacity-30" />
          <SunDim aria-hidden="true" className="size-3.5 text-[color:var(--fg)] opacity-65" />
        </aside>}
        {accessoriesMounted && <aside data-theme={themeId} aria-label="System volume" aria-hidden={!accessoriesVisible} className={`${islandThemeStyles.islandAccessory} absolute top-1/2 z-30 flex h-40 w-9 flex-col items-center justify-between rounded-full border py-3`} style={{ "--bg": islandTheme.bg, "--fg": islandTheme.fg, "--ac": islandTheme.accent, left: "100%", marginLeft: 8, transform: `translate(${accessoriesVisible ? "0" : "-24px"}, -50%)`, opacity: accessoriesVisible ? 1 : 0, pointerEvents: accessoriesVisible ? "auto" : "none", transition: "transform 300ms cubic-bezier(0.4,0,0.2,1), opacity 220ms ease, background-color 200ms ease, color 200ms ease" } as CSSProperties}>
          <Volume2 aria-hidden="true" className="size-4 text-[color:var(--ac)]" />
          <input aria-label={`System volume ${volume}%`} type="range" min="0" max="100" step="2" value={volume} onChange={(event) => void controlVolume(Number(event.currentTarget.value))} style={{ accentColor: "var(--ac)" }} className="island-volume-slider h-24 w-5 cursor-pointer" />
          <Volume1 aria-hidden="true" className="size-3.5 text-[color:var(--fg)] opacity-65" />
        </aside>}
      </section>
    </main>
  );
}

function ActiveFeatureCollapsed({ tool, workout, currentTime, volume, brightness, batteryPercentage, hideAmounts, pomodoroTimer }: { tool: Exclude<IslandToolId, "chat">; workout: WorkoutState; currentTime: Date; volume: number; brightness: number; batteryPercentage: number | null; hideAmounts: boolean; pomodoroTimer: ReturnType<typeof useIslandPomodoroTimer> }) {
  if (tool === "finance") return <div className="island-compact-content h-full w-full"><FinanceIslandCompact hideAmounts={hideAmounts} /></div>;
  if (tool === "todo") return <TodoCollapsed />;
  if (tool === "prayer") return <div aria-label="Prayer" className="island-compact-content flex h-full w-full items-center justify-center gap-2 px-3"><BookOpen aria-hidden="true" className="size-3.5 text-[color:var(--ac)]" /><span className="text-[10px] text-[color:var(--fg)]">Prayer</span></div>;
  if (tool === "battery") return <div aria-label={`Battery ${batteryPercentage === null ? "unavailable" : `${batteryPercentage}%`}`} className="island-compact-content flex h-full w-full items-center justify-center gap-2 px-3"><BatteryIndicator percentage={batteryPercentage} /><span className="font-mono text-[13px] font-medium tabular-nums text-[color:var(--fg)]">{batteryPercentage === null ? "--" : `${batteryPercentage}%`}</span></div>;
  if (tool === "gym" && (workout.screen === "exercise" || workout.screen === "rest")) return <GymBuddyCollapsed workout={workout} />;
  const details = ISLAND_TOOLS.find((item) => item.id === tool)!;
  const Icon = details.icon;
  let value = details.label;
  let status = "";
  if (tool === "pomodoro") {
    value = pomodoroTimer.countdown !== null ? `0:0${pomodoroTimer.countdown}` : formatPomodoroTime(pomodoroTimer.remaining);
    status = pomodoroTimer.countdown !== null ? "Starting" : pomodoroTimer.hasStarted ? (pomodoroTimer.running ? ISLAND_POMODORO_LABELS[pomodoroTimer.phase] : "Paused") : "Pomodoro";
  } else if (tool === "calendar") {
    value = currentTime.toLocaleDateString([], { month: "short", day: "numeric" });
    status = "Calendar";
  } else if (tool === "clock") {
    value = formatClockTime(currentTime);
    status = "Clock";
  } else if (tool === "volume") {
    value = `${volume}%`;
    status = "Volume";
  } else if (tool === "brightness") {
    value = `${brightness}%`;
    status = "Brightness";
  } else if (tool === "calculator") status = "Ready";
  else if (tool === "gym") status = "Workout ready";
  return <div aria-label={`${details.label}${value !== details.label ? ` ${value}` : ""}${status ? `, ${status}` : ""}`} className="island-compact-content flex h-full w-full items-center justify-center gap-2 px-3">
    <Icon aria-hidden="true" className="size-3.5 shrink-0 text-[color:var(--ac)]" />
    <span className="font-mono text-[13px] font-medium tabular-nums text-[color:var(--fg)]">{value}</span>
    {status && <span className="max-w-[100px] truncate text-[9px] text-[color:var(--fg)] opacity-55">{status}</span>}
  </div>;
}

function MusicIslandPage({ playback, waveColor, animateWave, onControl }: { playback: MediaPlayback | null; waveColor: string; animateWave: boolean; onControl: (action: "previous" | "playPause" | "next") => void }) {
  if (!playback) return <div className="flex w-full flex-col items-center justify-center text-center"><AudioLines aria-hidden="true" className="size-8 text-[color:color-mix(in_srgb,var(--fg)_40%,transparent)]" /><p className="mt-3 text-[13px] font-medium text-[color:var(--fg)]">Nothing playing</p><p className="mt-1 text-[10px] text-[color:color-mix(in_srgb,var(--fg)_55%,transparent)]">Start music in a supported Windows app to see it here.</p></div>;
  return <div className="mt-8 flex w-full max-w-[560px] flex-col items-center gap-6 py-2">
    <div className="flex w-full flex-col items-center gap-5 min-[400px]:flex-row min-[400px]:gap-6">
      <div className="relative size-[140px] shrink-0 overflow-hidden rounded-[20px] border border-[color:color-mix(in_srgb,var(--fg)_14%,transparent)] bg-[color:color-mix(in_srgb,var(--fg)_5%,var(--bg))]" style={playback.artwork ? { backgroundImage: `url(${playback.artwork})`, backgroundSize: "cover", backgroundPosition: "center" } : undefined}>
        {!playback.artwork && <AudioLines aria-hidden="true" className="absolute inset-0 m-auto size-9 text-[color:color-mix(in_srgb,var(--fg)_40%,transparent)]" />}
      </div>
      <div className="flex min-w-0 flex-1 flex-col items-center gap-2 text-center min-[400px]:items-start min-[400px]:text-left">
        <p className="max-w-full truncate text-[11px] font-medium uppercase tracking-[.15em] text-[color:color-mix(in_srgb,var(--fg)_60%,transparent)]">Now playing · {playback.appName}</p>
        <h2 title={playback.title} className="max-w-full truncate text-[24px] font-semibold leading-tight tracking-[-.035em] text-[color:var(--fg)] sm:text-[26px]">{playback.title}</h2>
        <p className="max-w-full truncate text-[15px] text-[color:color-mix(in_srgb,var(--fg)_74%,transparent)]">{playback.artist}</p>
        <div className="mt-3 self-center min-[400px]:self-start">
          <Equalizer isPlaying={playback.isPlaying && animateWave} bars={12} color={waveColor} />
        </div>
      </div>
    </div>
    <div className="flex items-center justify-center gap-4 pt-5 pb-5">
      <MediaControlButton label="Previous track" disabled={!playback.canSkipPrevious} onClick={() => onControl("previous")}><SkipBack className="size-4" /></MediaControlButton>
      <MediaControlButton primary label={playback.isPlaying ? "Pause playback" : "Resume playback"} disabled={playback.isPlaying ? !playback.canPause : !playback.canPlay} onClick={() => onControl("playPause")}>{playback.isPlaying ? <Pause className="size-5 fill-current" /> : <Play className="size-5 fill-current" />}</MediaControlButton>
      <MediaControlButton label="Next track" disabled={!playback.canSkipNext} onClick={() => onControl("next")}><SkipForward className="size-4" /></MediaControlButton>
    </div>
  </div>;
}

function IslandToolPreview({ id, currentTime, volume, brightness, batteryPercentage, pomodoroSessionsUntilLongBreak, pomodoroTimer, installedApps, allowThirdPartyFaviconFallback }: { id: IslandToolId; currentTime: Date; volume: number; brightness: number; batteryPercentage: number | null; pomodoroSessionsUntilLongBreak: number; pomodoroTimer: ReturnType<typeof useIslandPomodoroTimer>; installedApps: InstalledApp[]; allowThirdPartyFaviconFallback: boolean }) {
  if (id === "apps") return <AppShortcutsIslandTool installedApps={installedApps} allowThirdPartyFaviconFallback={allowThirdPartyFaviconFallback} />;
  if (id === "calendar") return <CalendarIslandTool />;
  if (id === "todo") return <TodoIslandTool />;
  if (id === "prayer") return <PrayerIslandTool />;
  if (id === "pomodoro") return <PomodoroIslandTool sessionsUntilLongBreak={pomodoroSessionsUntilLongBreak} timer={pomodoroTimer} />;
  if (id === "clock") return null;
  if (id === "battery") return <div className="flex w-full items-center justify-center gap-5 px-3"><BatteryIndicator percentage={batteryPercentage} size="large" /><div><p className="font-mono text-[28px] font-light tabular-nums">{batteryPercentage === null ? "--" : `${batteryPercentage}%`}</p><p className="text-[10px] text-white/55">{batteryPercentage === null ? "Battery unavailable" : "Device battery"}</p></div></div>;
  if (id === "volume" || id === "brightness") {
    const value = id === "volume" ? volume : brightness;
    return <div className="w-full px-3"><div className="flex items-end justify-between"><p className="text-[13px]">{id === "volume" ? "System volume" : "Screen brightness"}</p><p className="font-mono text-[12px] text-white/70">{value}%</p></div><div className="mt-3 h-1 bg-white/10"><div className="h-full bg-white/65" style={{ width: `${value}%` }} /></div></div>;
  }
  if (id === "calculator") return <CalculatorIslandTool />;
  if (id === "finance") return <FinanceIslandTool />;
  return null;
}

type IslandPomodoroPhase = "focus" | "short-break" | "long-break";
const ISLAND_POMODORO_LABELS: Record<IslandPomodoroPhase, string> = { focus: "Focus session", "short-break": "Short break", "long-break": "Long break" };
const POMODORO_COUNTDOWN_SOUND = "/u_lfmkadc0ha-timer_countdown-345137.mp3";

function useIslandPomodoroTimer(sessionsUntilLongBreak: number, focusMinutes: number, shortBreakMinutes: number, longBreakMinutes: number, alarmSound: ReturnType<typeof useFudgeSettings>["settings"]["pomodoroAlarmSound"], alarmVolume: number, startSoundVolume: number) {
  const durations: Record<IslandPomodoroPhase, number> = {
    focus: focusMinutes * 60,
    "short-break": shortBreakMinutes * 60,
    "long-break": longBreakMinutes * 60,
  };
  const previousDurations = useRef(durations);
  const [phase, setPhase] = useState<IslandPomodoroPhase>("focus");
  const [remaining, setRemaining] = useState(durations.focus);
  const [completedFocus, setCompletedFocus] = useState(0);
  const [running, setRunning] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const alarmRef = useRef<HTMLAudioElement | null>(null);
  const countdownAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const previous = previousDurations.current;
    const changed = previous.focus !== durations.focus
      || previous["short-break"] !== durations["short-break"]
      || previous["long-break"] !== durations["long-break"];
    if (!changed) return;
    previousDurations.current = durations;
    setRemaining((current) => {
      const previousPhaseDuration = previous[phase];
      const nextPhaseDuration = durations[phase];
      if (!running && current === previousPhaseDuration) return nextPhaseDuration;
      return Math.min(current, nextPhaseDuration);
    });
  }, [focusMinutes, shortBreakMinutes, longBreakMinutes, phase, running]);

  useEffect(() => {
    if (countdown === null) return;
    const timeout = window.setTimeout(() => {
      if (countdown === 1) {
        setCountdown(null);
        setRunning(true);
        countdownAudioRef.current?.pause();
        if (countdownAudioRef.current) countdownAudioRef.current.currentTime = 0;
      } else {
        setCountdown(countdown - 1);
      }
    }, 1000);
    return () => window.clearTimeout(timeout);
  }, [countdown]);

  useEffect(() => {
    if (!running) return;
    const interval = window.setInterval(() => setRemaining((seconds) => Math.max(0, seconds - 1)), 1000);
    return () => window.clearInterval(interval);
  }, [running]);

  useEffect(() => {
    if (!running || remaining !== 0) return;
    const alarm = alarmRef.current ?? new Audio();
    alarmRef.current = alarm;
    alarm.src = POMODORO_ALARM_SOUNDS[alarmSound].src;
    alarm.volume = alarmVolume / 100;
    alarm.currentTime = 0;
    void alarm.play().catch(() => { });
    const transition = window.setTimeout(() => {
      if (phase === "focus") {
        const nextCount = completedFocus + 1;
        const nextPhase: IslandPomodoroPhase = nextCount % sessionsUntilLongBreak === 0 ? "long-break" : "short-break";
        setCompletedFocus(nextCount);
        setPhase(nextPhase);
        setRemaining(durations[nextPhase]);
      } else {
        setPhase("focus");
        setRemaining(durations.focus);
      }
    }, 0);
    return () => window.clearTimeout(transition);
  }, [alarmSound, alarmVolume, completedFocus, focusMinutes, longBreakMinutes, phase, remaining, running, sessionsUntilLongBreak, shortBreakMinutes]);

  const startPause = () => {
    if (running) { setRunning(false); return; }
    if (countdown !== null) {
      setCountdown(null);
      setHasStarted(false);
      countdownAudioRef.current?.pause();
      if (countdownAudioRef.current) countdownAudioRef.current.currentTime = 0;
      return;
    }
    setHasStarted(true);
    setCountdown(3);
    const audio = new Audio(POMODORO_COUNTDOWN_SOUND);
    audio.volume = startSoundVolume / 100;
    audio.currentTime = 0;
    countdownAudioRef.current = audio;
    void audio.play().catch(() => { });
  };
  const reset = () => {
    setRunning(false); setCountdown(null); setHasStarted(false); setPhase("focus"); setRemaining(durations.focus); setCompletedFocus(0);
    countdownAudioRef.current?.pause();
    if (countdownAudioRef.current) countdownAudioRef.current.currentTime = 0;
  };
  const selectPhase = (nextPhase: IslandPomodoroPhase) => {
    setRunning(false);
    setCountdown(null);
    setHasStarted(true);
    setPhase(nextPhase);
    setRemaining(durations[nextPhase]);
    countdownAudioRef.current?.pause();
    if (countdownAudioRef.current) countdownAudioRef.current.currentTime = 0;
  };
  return { phase, remaining, duration: durations[phase], completedFocus, running, hasStarted, countdown, startPause, reset, selectPhase };
}

function formatPomodoroTime(remaining: number) {
  return `${Math.floor(remaining / 60).toString().padStart(2, "0")}:${(remaining % 60).toString().padStart(2, "0")}`;
}

function PomodoroIslandTool({ sessionsUntilLongBreak, timer }: { sessionsUntilLongBreak: number; timer: ReturnType<typeof useIslandPomodoroTimer> }) {
  const { phase, remaining, duration, completedFocus, running, countdown, startPause, reset, selectPhase } = timer;
  const progress = ((duration - remaining) / duration) * 100;
  const cycleProgress = phase === "long-break" ? sessionsUntilLongBreak : completedFocus % sessionsUntilLongBreak;
  const minutes = Math.floor(remaining / 60).toString().padStart(2, "0");
  const seconds = (remaining % 60).toString().padStart(2, "0");

  return <div className="w-full max-w-[390px] px-2">
    <div className="flex items-center justify-between gap-4">
      <div className="min-w-0">
        <p className="text-[9px] tracking-[0.16em] text-white/45">{countdown !== null ? "GET READY" : ISLAND_POMODORO_LABELS[phase].toUpperCase()}</p>
        <p className="mt-1 font-mono text-[34px] font-light leading-none tabular-nums">{countdown !== null ? `0:0${countdown}` : `${minutes}:${seconds}`}</p>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <Button type="button" size="sm" onClick={startPause} className="h-8 min-w-[88px] gap-1.5 rounded-lg bg-white px-3 text-[10px] text-black shadow-none hover:bg-white/85">
          {countdown !== null ? "Cancel" : running ? <><Pause aria-hidden="true" className="size-3" />Pause</> : <><Play aria-hidden="true" className="size-3" />{remaining === duration ? "Start" : "Resume"}</>}
        </Button>
        <Button type="button" variant="ghost" size="icon-sm" aria-label="Reset Pomodoro timer" title="Reset" onClick={reset} className="size-8 rounded-lg text-white/65 hover:bg-white/10 hover:text-white"><RotateCcw aria-hidden="true" className="size-3.5" /></Button>
      </div>
    </div>
    <div className="mt-4 h-1 overflow-hidden rounded-full bg-white/10"><div className="h-full bg-white/75 transition-[width] duration-500" style={{ width: `${progress}%` }} /></div>
    <div className="mt-3 flex items-center gap-2">
      <Button type="button" variant="ghost" size="sm" aria-pressed={phase === "focus"} onClick={() => selectPhase("focus")} className={`h-7 rounded-lg px-2.5 text-[9px] ${phase === "focus" ? "bg-white/15 text-white" : "text-white/55 hover:bg-white/10 hover:text-white"}`}>Focus · 25 min</Button>
      <Button type="button" variant="ghost" size="sm" aria-pressed={phase === "short-break"} onClick={() => selectPhase("short-break")} className={`h-7 rounded-lg px-2.5 text-[9px] ${phase === "short-break" ? "bg-white/15 text-white" : "text-white/55 hover:bg-white/10 hover:text-white"}`}>Short break · 5 min</Button>
      <Button type="button" variant="ghost" size="sm" aria-pressed={phase === "long-break"} onClick={() => selectPhase("long-break")} className={`h-7 rounded-lg px-2.5 text-[9px] ${phase === "long-break" ? "bg-white/15 text-white" : "text-white/55 hover:bg-white/10 hover:text-white"}`}>Long break · 15 min</Button>
    </div>
    <div className="mt-3 flex items-center justify-between gap-3 text-[9px] text-white/40">
      <span>{phase === "focus" ? "Focus on one task" : "Step away and recharge"}</span>
      <span className="shrink-0 font-mono tabular-nums">{cycleProgress}/{sessionsUntilLongBreak} sessions</span>
    </div>
  </div>;
}

function MediaControlButton({ label, disabled, onClick, children, primary = false }: { label: string; disabled: boolean; onClick: () => void; children: React.ReactNode; primary?: boolean }) {
  return <Button type="button" variant="ghost" size="icon-xs" aria-label={label} title={label} disabled={disabled} onClick={onClick} className={primary ? "size-[52px] rounded-full bg-[color:var(--fg)] text-[color:var(--bg)] transition-transform hover:scale-[1.03] hover:opacity-85 active:scale-95 disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--fg)]" : "size-10 rounded-full text-[color:color-mix(in_srgb,var(--fg)_68%,transparent)] transition-transform hover:scale-105 hover:bg-[color:color-mix(in_srgb,var(--fg)_8%,transparent)] hover:text-[color:var(--fg)] active:scale-95 disabled:opacity-30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--fg)]"}>{children}</Button>;
}
function isSupportedMusicApp(playback: MediaPlayback) {
  const app = playback.appName.toLowerCase().replace(/[^a-z0-9]/g, "");
  const source = playback.sourceId.toLowerCase().replace(/[^a-z0-9]/g, "");
  const knownAppNames = new Set(["spotify", "spotifymusic", "applemusic", "itunes", "youtubemusic", "tidal", "tidalmusic", "amazonmusic", "deezer"]);
  if (knownAppNames.has(app)) return true;
  return ["spotifyabspotifymusic", "appleincapplemusic", "comappleitunes", "youtubemusic", "tidalmusic", "amazonmusic", "deezer"]
    .some((identifier) => source.includes(identifier));
}
function IslandFace() {
  return <span aria-hidden="true" className="flex size-5 shrink-0 flex-col items-center justify-center gap-[2px]">
    <span className="flex items-center gap-[6px]"><span className="size-[2px] rounded-full bg-[color:var(--ac)]" /><span className="size-[2px] rounded-full bg-[color:var(--ac)]" /></span>
    <span className="flex h-[6px] items-center gap-px">{[2, 4, 6, 4, 2].map((height, index) => <span key={index} className="w-[1.5px] rounded-full bg-[color:var(--fg)]" style={{ height }} />)}</span>
  </span>;
}
function formatClockTime(date: Date) { return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit", hour12: true }); }
