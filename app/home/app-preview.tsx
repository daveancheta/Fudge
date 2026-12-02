"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  AlarmClock, ArrowDownLeft, ArrowUp, ArrowUpRight, AudioLines, BatteryMedium, BookOpen, CalendarDays,
  Calculator, Check, Clock3, Dumbbell, ListChecks, MessageSquareText, Pause, Play,
  Globe2, Plus, RotateCcw, SkipBack, SkipForward, Sun, SunDim, Timer, Video, Volume1, Volume2, Watch,
} from "lucide-react";
import { playCollapse, playExpand } from "@/lib/uiSound";
import { WorkoutBodyMap } from "@/components/gym-buddy/WorkoutBodyMap";
import { PrayerIslandTool } from "@/components/prayer-island-tool";
import { useIslandTheme } from "@/components/island-theme-provider";
import { getIslandTheme, ISLAND_THEMES } from "@/lib/themes";
import { getThemeMatchedTrackWaveColor } from "@/lib/music-wave-color";
import islandThemeStyles from "../island-theme.module.css";

export type ToolId = "chat" | "calendar" | "todo" | "meeting" | "clock" | "pomodoro" | "finance" | "calculator" | "gym" | "prayer";
export type ModeId = "plan" | "focus" | "spend" | "train";

export const modes: { id: ModeId; label: string; tools: ToolId[] }[] = [
  { id: "plan", label: "Plan", tools: ["calendar", "todo", "meeting", "clock", "prayer"] },
  { id: "focus", label: "Focus", tools: ["pomodoro"] },
  { id: "spend", label: "Spend", tools: ["finance", "calculator"] },
  { id: "train", label: "Train", tools: ["gym"] },
];
const toolPages: ToolId[] = ["calendar", "pomodoro", "clock", "meeting", "calculator", "todo", "finance", "gym", "prayer"];

const toolInfo: Record<ToolId, { label: string; icon: typeof CalendarDays }> = {
  chat: { label: "Chat", icon: MessageSquareText },
  calendar: { label: "Calendar", icon: CalendarDays },
  todo: { label: "To-do", icon: ListChecks },
  meeting: { label: "Meeting", icon: Video },
  clock: { label: "Clock", icon: Clock3 },
  pomodoro: { label: "Pomodoro", icon: Timer },
  finance: { label: "Finance", icon: ArrowUpRight },
  calculator: { label: "Calculator", icon: Calculator },
  gym: { label: "Gym Buddy", icon: Dumbbell },
  prayer: { label: "Prayer", icon: BookOpen },
};

type PreviewProps = {
  activeTool: ToolId;
  setActiveTool: (tool: ToolId) => void;
  expanded: boolean;
  setExpanded: (expanded: boolean) => void;
  islandStyle: "classic" | "floating";
  setIslandStyle: (style: "classic" | "floating") => void;
};

const timerText = (totalSeconds: number) =>
  Math.floor(totalSeconds / 60).toString().padStart(2, "0") + ":" + (totalSeconds % 60).toString().padStart(2, "0");

export default function AppPreview({
  activeTool, setActiveTool, expanded, setExpanded, islandStyle, setIslandStyle,
}: PreviewProps) {
  const [clockNow, setClockNow] = useState<Date | null>(null);
  const [mediaPlaying, setMediaPlaying] = useState(false);
  const { themeId, setTheme } = useIslandTheme();
  const islandTheme = getIslandTheme(themeId);
  const previewWaveColor = getThemeMatchedTrackWaveColor(islandTheme.accent, islandTheme.bg, "What If I Call|Alex Crichton|home-preview");
  const audioRef = useRef<HTMLAudioElement>(null);
  const balance = 12450.8;

  useEffect(() => {
    setClockNow(new Date());
    const interval = window.setInterval(() => setClockNow(new Date()), 1000);
    return () => window.clearInterval(interval);
  }, []);

  const clockLabel = clockNow?.toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit" }) ?? "9:41 AM";
  const dateLabel = clockNow?.toLocaleDateString("en-PH", { month: "numeric", day: "numeric", year: "numeric" }) ?? "Today";
  const longDate = clockNow?.toLocaleDateString("en-PH", { weekday: "short", month: "short", day: "numeric" }) ?? "Today";
  const money = (value: number) => "₱" + value.toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const toggleMediaPlayback = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      try {
        await audio.play();
        setMediaPlaying(true);
      } catch {
        setMediaPlaying(false);
      }
    } else {
      audio.pause();
      setMediaPlaying(false);
    }
  };
  const expandPreviewIsland = () => { playExpand(); setExpanded(true); };
  const collapsePreviewIsland = () => { playCollapse(); setExpanded(false); };
  const seekMedia = (seconds: number) => {
    const audio = audioRef.current;
    if (audio) audio.currentTime = Math.max(0, Math.min(audio.duration || 247, audio.currentTime + seconds));
  };

  return (
    <section id="demo" aria-labelledby="demo-title" className="scroll-mt-8">
      <audio className="hidden" aria-hidden="true" ref={audioRef} src="/What%20If%20I%20Call%20(Merry%20Christmas,%20i%20miss%20you)%20-%20Alex%20Crichton.mp3" preload="none" onEnded={() => setMediaPlaying(false)} />
      <div className="mb-5 flex flex-col justify-between gap-4 sm:mb-7 sm:flex-row sm:items-end">
        <div>
          <h2 id="demo-title" className="font-display text-2xl tracking-[-.035em] sm:text-[30px]">Right where your day starts.</h2>
          <p className="mt-2 text-sm text-[#626d7c]">Choose a shape, open the Island, and try a tool.</p>
        </div>
        <div className="flex w-fit items-center gap-1 rounded-xl border border-[#d9e0eb] bg-white p-1 shadow-[0_2px_8px_rgba(25,39,62,.04)]" role="group" aria-label="Island position">
          {(["classic", "floating"] as const).map((style) => (
            <button
              key={style}
              type="button"
              aria-pressed={islandStyle === style}
              onClick={() => setIslandStyle(style)}
              className={"rounded-lg px-4 py-2 text-xs font-semibold capitalize outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#315deb] focus-visible:ring-offset-2 " + (islandStyle === style ? "bg-[#17202e] text-white" : "text-[#606b7b] hover:bg-[#edf1f7]")}
            >
              {style}
            </button>
          ))}
        </div>
      </div>

      <div className="home-stage-arrive mx-auto max-w-[980px]">
        <div className="relative rounded-t-[22px] border-[6px] border-b-0 border-[#202020] bg-[#202020] px-[6px] pt-[18px] shadow-[0_18px_44px_rgba(20,20,20,.16)] sm:rounded-t-[28px] sm:border-[8px] sm:border-b-0 sm:px-[8px] sm:pt-[22px]">
          <span aria-hidden="true" className="absolute left-1/2 top-[7px] h-[5px] w-[29px] -translate-x-1/2 rounded-full bg-[#080808] ring-1 ring-white/15 sm:top-[8px] sm:h-[6px] sm:w-[34px]" />
          <div className={"relative overflow-hidden rounded-t-[12px] bg-[#e8edf6] transition-[min-height] duration-500 motion-reduce:transition-none sm:rounded-t-[17px] " + (expanded ? activeTool === "calendar" ? "min-h-[500px] sm:min-h-[680px]" : activeTool === "prayer" ? "min-h-[560px] sm:min-h-[760px]" : "min-h-[410px] sm:min-h-[580px]" : "min-h-[330px] sm:min-h-[580px]")}>
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <div className="absolute -right-16 top-16 h-[230px] w-[330px] rotate-[-9deg] border border-white/55 bg-[#dbe5f3]/75 sm:right-[9%] sm:top-20" />
            <div className="absolute -right-10 top-24 h-[220px] w-[300px] rotate-[8deg] border border-white/60 bg-[#eff3f9]/80 sm:right-[8%] sm:top-24" />
            <div className="absolute bottom-12 left-[9%] h-24 w-28 rotate-[-8deg] border border-white/45 bg-[#dce5f1]/55" />
          </div>
          <div className={"relative mx-auto max-w-[1040px] px-3 pb-14 pt-0 transition-[min-height] duration-500 motion-reduce:transition-none sm:px-8 sm:pb-16 " + (expanded ? activeTool === "calendar" ? "min-h-[460px] sm:min-h-[600px]" : activeTool === "prayer" ? "min-h-[520px] sm:min-h-[680px]" : "min-h-[410px] sm:min-h-[500px]" : "min-h-[190px] sm:min-h-[220px]")}>
            <div className="pointer-events-none absolute left-5 top-20 hidden text-[10px] text-[#718096]/75 sm:block">
              <span className="block">{longDate}</span><span className="mt-1 block text-sm font-medium text-[#55647a]">{clockLabel}</span>
            </div>
            <div
              aria-label={expanded ? "Expanded Fudge Dynamic Island" : "Collapsed Fudge Dynamic Island"}
              data-island-style={islandStyle}
              data-theme={themeId}
              data-tool={activeTool}
              className={"island-demo-shape " + islandThemeStyles.island + " absolute left-1/2 z-10 flex -translate-x-1/2 flex-col shadow-none " + (islandStyle === "classic" ? "preview-classic-flare rounded-t-none rounded-b-[26px]" : "overflow-hidden rounded-[30px]")}
              style={{
                "--bg": islandTheme.bg, "--fg": islandTheme.fg, "--ac": islandTheme.accent,
                backgroundColor: islandTheme.bg, color: islandTheme.fg,
                boxShadow: themeId === "white" ? "0 0 0 1px rgba(0,0,0,.12)" : undefined,
                top: islandStyle === "classic" ? 0 : 16,
                width: expanded ? activeTool === "gym" ? "min(720px, calc(100% - 22px))" : activeTool === "finance" ? "min(680px, calc(100% - 22px))" : "min(560px, calc(100% - 22px))" : "min(190px, calc(100% - 22px))",
                height: expanded ? activeTool === "prayer" ? "min(640px, calc(100vw + 260px))" : activeTool === "calendar" ? "min(560px, calc(100vw + 180px))" : activeTool === "gym" ? "min(500px, calc(100vw - 48px))" : activeTool === "finance" ? "min(460px, calc(100vw - 48px))" : "min(360px, calc(100vw - 48px))" : activeTool === "chat" ? 48 : 36,
                scale: "0.82",
                transformOrigin: "top center",
                borderRadius: islandStyle === "classic" ? expanded ? "0 0 28px 28px" : "0 0 24px 24px" : expanded ? 30 : 9999,
              } as CSSProperties}
            >
              {!expanded ? (
                activeTool === "chat" ? (
                  <div role="group" aria-label="What If I Call media controls" className="flex h-full w-full items-center gap-2 px-3">
                    <button type="button" aria-label="Open Fudge Island media controls" aria-expanded="false" onClick={expandPreviewIsland} className="flex min-w-0 flex-1 cursor-pointer items-center justify-center gap-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white">
                      <Waveform playing={mediaPlaying} color={previewWaveColor} /><span className="min-w-0 flex-1"><span className="block truncate text-[10px] font-semibold text-white/90">What If I Call (Merry...)</span><span className="block truncate text-[9px] text-white/50">Alex Crichton</span></span><img src="/what-if-i-call-cover.jpg" alt="" className="size-8 shrink-0 rounded-full object-cover" />
                    </button>
              </div>
                ) : (
                  <button type="button" aria-expanded="false" aria-label={"Open Fudge Island. Current tool: " + toolInfo[activeTool].label} onClick={expandPreviewIsland} className="flex h-full w-full cursor-pointer items-center justify-center gap-3 px-4 text-left outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white sm:px-6">
                    {activeTool === "finance" ? (
                      <span className="font-mono text-[13px] font-medium tabular-nums">{money(balance)}</span>
                    ) : activeTool === "calendar" ? (
                      <span className="flex items-center gap-2 text-[11px] text-[color:var(--fg)]"><CalendarDays aria-hidden="true" className="size-3.5 text-[color:var(--ac)]" /><span className="font-mono text-[12px] font-medium tabular-nums">{now?.toLocaleDateString("en-PH", { month: "short", day: "numeric" }) ?? "Today"}</span><span className="text-[9px] opacity-60">Calendar</span></span>
                    ) : activeTool === "todo" ? (
                      <span className="flex items-center gap-2 text-[11px] text-[color:var(--fg)]"><ListChecks aria-hidden="true" className="size-3.5 text-[color:var(--ac)]" /><span className="font-mono text-[13px] font-medium tabular-nums">2</span><span className="text-[9px] opacity-60">remaining</span></span>
                    ) : activeTool === "prayer" ? (
                      <span className="flex items-center gap-2 text-[11px] text-[color:var(--fg)]"><BookOpen aria-hidden="true" className="size-3.5 text-[color:var(--ac)]" /><span className="text-[10px]">Prayer</span><span className="text-[9px] opacity-55">Verse of the day</span></span>
                    ) : (
                      <><IslandFace /><time className="font-mono text-[10px] font-medium tabular-nums text-white/70">{clockLabel}</time><span className="flex items-center gap-1 text-[10px] text-white/65"><BatteryMedium aria-hidden="true" className="size-3.5" />84%</span>{mediaPlaying && <Waveform playing color={previewWaveColor} />}</>
                    )}
                  </button>
                )
              ) : (
                <div className="flex h-full flex-col">
                  <header className="flex h-[52px] shrink-0 items-center justify-between border-b border-white/[.08] px-5 py-3">
                    <div className="flex items-center gap-2.5"><img src="/fudge-app-icon.png" alt="" width="36" height="36" className="size-9 rounded-[10px]" /><span className="text-[12px] font-medium tracking-[-.02em] text-white/90">Fudge</span></div>
                    <button type="button" aria-label="Collapse Dynamic Island" onClick={collapsePreviewIsland} className="grid size-6 place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--fg)]"><span aria-hidden="true" className="size-2 rounded-full" style={{ backgroundColor: islandTheme.fg }} /></button>
                  </header>
                  <nav aria-label="Expanded sections" className="flex h-10 shrink-0 items-center justify-between border-b border-white/[.08] px-5">
                    <button type="button" aria-pressed={activeTool === "chat"} onClick={() => setActiveTool("chat")} className={"rounded-md px-2.5 py-1.5 text-[11px] outline-none focus-visible:ring-1 focus-visible:ring-white/70 " + (activeTool === "chat" ? "bg-white text-black" : "text-white/55 hover:bg-white/[.06] hover:text-white")}>Chat</button>
                    {activeTool !== "chat" && <span className="flex items-center gap-2 text-[11px] text-white/70"><span className="text-white/45"><ToolGlyph tool={activeTool} /></span>{toolInfo[activeTool].label}</span>}
                  </nav>
                  <div key={activeTool} role="tabpanel" aria-label={toolInfo[activeTool].label + " preview"} className={"tool-state-enter min-h-0 flex-1 overflow-auto " + (activeTool === "finance" || activeTool === "gym" ? "px-4 py-2" : "px-5 py-3")}>
                    <ToolSurface activeTool={activeTool} now={clockNow} mediaPlaying={mediaPlaying} waveColor={previewWaveColor} onToggleMedia={toggleMediaPlayback} onSeekMedia={seekMedia} />
                  </div>
                  <nav aria-label="Choose a tool page" className="flex h-9 shrink-0 items-center justify-center gap-[7px] border-t border-white/[.08]">
                    {toolPages.map((tool) => <button key={tool} type="button" aria-label={toolInfo[tool].label} aria-current={activeTool === tool ? "page" : undefined} title={toolInfo[tool].label} onClick={() => setActiveTool(tool)} className="group grid h-8 w-5 place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--fg)]"><span aria-hidden="true" className={"h-[7px] rounded-full transition-[width,background-color] duration-200 " + (activeTool === tool ? "w-[18px]" : "w-1.5")} style={{ backgroundColor: activeTool === tool ? islandTheme.fg : `color-mix(in srgb, ${islandTheme.fg} 52%, transparent)` }} /></button>)}
                  </nav>
                </div>
              )}
            </div>
          </div>

          {expanded && activeTool === "chat" && <div aria-hidden="true" className="pointer-events-none absolute left-0 z-20 hidden h-40 w-9 -translate-y-1/2 flex-col items-center justify-between rounded-full border py-3 shadow-lg md:flex" style={{ left: "calc(50% - min(230px, 41vw) - 44px)", top: `calc(${islandStyle === "classic" ? 0 : 16}px + min(148px, calc(41vw - 20px)))`, backgroundColor: `color-mix(in srgb, ${islandTheme.bg} 92%, ${islandTheme.fg})`, color: islandTheme.fg, borderColor: `color-mix(in srgb, ${islandTheme.fg} 18%, transparent)` }}><Sun className="size-4" style={{ color: islandTheme.accent }} /><span className="relative h-24 w-1.5 rounded-full" style={{ backgroundColor: `color-mix(in srgb, ${islandTheme.fg} 28%, transparent)` }}><span className="absolute bottom-[35%] left-1/2 size-4 -translate-x-1/2 rounded-full border shadow" style={{ backgroundColor: islandTheme.accent, borderColor: islandTheme.bg }} /></span><SunDim className="size-3.5" style={{ opacity: .62 }} /></div>}
          {expanded && activeTool === "chat" && <div aria-hidden="true" className="pointer-events-none absolute right-0 z-20 hidden h-40 w-9 -translate-y-1/2 flex-col items-center justify-between rounded-full border py-3 shadow-lg md:flex" style={{ right: "calc(50% - min(230px, 41vw) - 44px)", top: `calc(${islandStyle === "classic" ? 0 : 16}px + min(148px, calc(41vw - 20px)))`, backgroundColor: `color-mix(in srgb, ${islandTheme.bg} 92%, ${islandTheme.fg})`, color: islandTheme.fg, borderColor: `color-mix(in srgb, ${islandTheme.fg} 18%, transparent)` }}><Volume2 className="size-4" style={{ color: islandTheme.accent }} /><span className="relative h-24 w-1.5 rounded-full" style={{ backgroundColor: `color-mix(in srgb, ${islandTheme.fg} 28%, transparent)` }}><span className="absolute bottom-[62%] left-1/2 size-4 -translate-x-1/2 rounded-full border shadow" style={{ backgroundColor: islandTheme.accent, borderColor: islandTheme.bg }} /></span><Volume1 className="size-3.5" style={{ opacity: .62 }} /></div>}
          <div className="absolute inset-x-0 bottom-0 z-20 flex h-11 items-center justify-between border-t border-white/65 bg-[#f5f7fb]/90 px-3 text-[#455166] shadow-[0_-5px_22px_rgba(40,57,82,.08)] backdrop-blur-xl sm:h-12 sm:px-5">
            <div className="flex items-center gap-2.5 sm:gap-4">
              <span aria-label="Windows" className="grid size-7 place-items-center text-[#315deb]"><WindowsLogo /></span>
              <span className="hidden h-7 w-32 items-center gap-2 rounded-full border border-[#dce2ec] bg-white/75 px-3 text-[10px] text-[#738096] sm:flex"><span className="text-sm">⌕</span>Search</span>
              <span className="grid size-7 place-items-center rounded-[8px] bg-white/80 text-[#315deb]"><AudioLines className="size-4" /></span>
              <span className="hidden size-7 place-items-center rounded-[8px] text-[#7a8799] sm:grid"><CalendarDays className="size-4" /></span>
              <span className="hidden size-7 place-items-center rounded-[8px] text-[#7a8799] sm:grid"><FolderGlyph /></span>
            </div>
            <div className="flex items-center gap-2 text-[9px] text-[#4e5b70] sm:gap-3">
              <Volume2 className="size-3.5" /><BatteryMedium className="size-3.5" />
              <span className="hidden text-right leading-[1.2] sm:block">{clockLabel}<br />{dateLabel}</span>
            </div>
          </div>
          </div>
        <div aria-hidden="true" className="h-[7px] bg-[#090909] sm:h-[10px]" />
        </div>
        <div aria-hidden="true" className="relative mx-auto h-[14px] w-[108%] -translate-x-[3.7%] rounded-b-[8px] border-x border-b border-[#a8a8a8] bg-gradient-to-b from-[#dedede] via-[#c6c7c8] to-[#a8a9aa] shadow-[0_10px_16px_rgba(0,0,0,.12)] sm:h-[18px] sm:rounded-b-[11px]">
          <span className="absolute left-1/2 top-0 h-[4px] w-[18%] -translate-x-1/2 rounded-b-md bg-gradient-to-b from-[#a5a6a7] to-[#c7c8c9] sm:h-[5px]" />
          <span className="absolute inset-x-[1.5%] bottom-[2px] h-px bg-white/55" />
        </div>
      </div>
      <div className="mx-auto mt-5 max-w-[980px]">
        <div className="mb-2 flex items-baseline justify-between gap-3"><h3 className="text-[12px] font-semibold text-[#263143]">Island color</h3><span className="text-[10px] text-[#788396]">Preview it live</span></div>
        <div role="radiogroup" aria-label="Choose an Island theme" className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {ISLAND_THEMES.map((theme) => {
            const selected = theme.id === themeId;
            return <button key={theme.id} type="button" role="radio" aria-checked={selected} aria-label={theme.name} onClick={() => setTheme(theme.id)} className={"group flex min-w-0 flex-col items-center gap-2 rounded-xl border px-2 py-2.5 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 " + (selected ? "border-[#263143] bg-white shadow-[0_2px_10px_rgba(23,40,68,.08)]" : "border-[#e0e5ed] bg-white/65 hover:border-[#aeb8c8]")} style={{ outlineColor: theme.accent } as CSSProperties}>
              <span aria-hidden="true" className="flex h-[22px] w-[68px] items-center justify-center gap-2 rounded-full shadow-sm" style={{ backgroundColor: theme.bg, color: theme.fg, boxShadow: theme.id === "white" ? "0 0 0 1px rgba(0,0,0,.14)" : undefined }}><span className="size-1.5 rounded-full" style={{ backgroundColor: theme.accent }} /><span className="h-1 w-5 rounded-full" style={{ backgroundColor: theme.fg, opacity: .82 }} /><span className="flex h-2 items-center gap-[2px]">{[3, 6, 4, 7, 3].map((height, index) => <span key={index} className="w-[2px] rounded-full" style={{ height, backgroundColor: theme.fg }} />)}</span></span>
              <span className="truncate text-[10px] font-medium text-[#465268]">{theme.name}</span>
              {selected && <span className="sr-only">Selected</span>}
            </button>;
          })}
        </div>
      </div>
      <p className="mt-3 text-right text-[10px] text-[#7b8798]">This interactive preview uses sample data.</p>
    </section>
  );
}

function ToolSurface({
  activeTool, now, mediaPlaying, waveColor, onToggleMedia, onSeekMedia,
}: {
  activeTool: ToolId;
  now: Date | null;
  mediaPlaying: boolean;
  waveColor: string;
  onToggleMedia: () => Promise<void>;
  onSeekMedia: (seconds: number) => void;
}) {
  const [command, setCommand] = useState("");
  const [lastCommand, setLastCommand] = useState("");
  const currentTime = now?.toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit" }) ?? "9:41 AM";
  const previewMonth = now ?? new Date();
  const previewMonthOffset = new Date(previewMonth.getFullYear(), previewMonth.getMonth(), 1).getDay();
  const previewMonthLength = new Date(previewMonth.getFullYear(), previewMonth.getMonth() + 1, 0).getDate();
  const previewCalendarCellCount = Math.ceil((previewMonthOffset + previewMonthLength) / 7) * 7;

  if (activeTool === "prayer") return <PrayerIslandTool />;

  if (activeTool === "chat") return (
    <div className="flex h-full min-h-0 flex-col gap-2.5">
      <div className="flex shrink-0 items-center gap-2.5 border-b border-white/[.08] pb-3">
        <img src="/what-if-i-call-cover.jpg" alt="" className="size-9 shrink-0 rounded-md object-cover" />
        <span className="min-w-0 flex-1"><span className="block truncate text-[11px] font-medium text-white/90">What If I Call (Merry Christmas, i miss you)</span><span className="block truncate text-[10px] text-white/50">Alex Crichton · Local file</span></span>
        <div className="flex shrink-0 items-center gap-0.5">
          <button type="button" aria-label="Go back 10 seconds" onClick={() => onSeekMedia(-10)} className="grid size-7 place-items-center rounded-md text-white/65 outline-none hover:bg-white/10 hover:text-white focus-visible:ring-1 focus-visible:ring-white"><SkipBack className="size-3" /></button>
          <button type="button" aria-label={mediaPlaying ? "Pause playback" : "Play preview"} onClick={onToggleMedia} className="grid size-7 place-items-center rounded-md text-white/75 outline-none hover:bg-white/10 hover:text-white focus-visible:ring-1 focus-visible:ring-white">{mediaPlaying ? <Pause className="size-3" /> : <Play className="size-3" />}</button>
          <button type="button" aria-label="Skip ahead 10 seconds" onClick={() => onSeekMedia(10)} className="grid size-7 place-items-center rounded-md text-white/65 outline-none hover:bg-white/10 hover:text-white focus-visible:ring-1 focus-visible:ring-white"><SkipForward className="size-3" /></button>
        </div>
        <Waveform playing={mediaPlaying} color={waveColor} />
      </div>
      <ol aria-live="polite" className="scrollable-div flex min-h-0 flex-1 list-none flex-col gap-2 overflow-y-auto py-1 text-xs">
        <li className="flex max-w-[92%] self-start"><div className="rounded-2xl rounded-bl-md border border-white/[.08] bg-[#151515] px-3.5 py-2.5 text-[11px] leading-[1.6] text-white/80">Opening Fudge settings.</div></li>
        {lastCommand && <><li className="max-w-[82%] self-end rounded-2xl rounded-br-md bg-white px-3 py-2 text-[10px] text-black">{lastCommand}</li><li className="max-w-[86%] self-start rounded-2xl rounded-bl-md border border-white/[.08] bg-[#151515] px-3 py-2 text-[10px] text-white/70">Try commands in the full Fudge app preview.</li></>}
      </ol>
      <form onSubmit={(event) => { event.preventDefault(); if (!command.trim()) return; setLastCommand(command.trim()); setCommand(""); }} className="shrink-0 border-t border-white/[.08] pt-2">
        <div className="flex items-center gap-2 rounded-xl border border-white/[.12] bg-black p-1 pl-3 focus-within:border-white/40">
          <input aria-label="Local command preview" value={command} onChange={(event) => setCommand(event.target.value)} placeholder="Enter a local command" className="h-7 min-w-0 flex-1 bg-transparent text-[10px] text-white outline-none placeholder:text-white/30" />
          <button type="submit" disabled={!command.trim()} aria-label="Run command preview" className="grid size-7 place-items-center rounded-lg bg-white text-black disabled:bg-white/[.07] disabled:text-white/25"><ArrowUp aria-hidden="true" className="size-3.5" /></button>
        </div>
        <p className="mt-2 text-center text-[9px] text-white/25">“open [app name]” · “list apps”</p>
      </form>
    </div>
  );

  if (activeTool === "calendar") return (
    <div className="mx-auto flex h-full w-full max-w-[410px] flex-col px-2 py-1">
      <header className="flex shrink-0 items-center justify-between pb-2.5">
        <div><p className="text-[9px] font-medium tracking-[0.12em] text-[color:var(--ac)]">CALENDAR</p><h2 className="mt-1 text-[17px] font-light tracking-[-0.035em] text-[color:var(--fg)]">{now?.toLocaleDateString("en-PH", { month: "long", year: "numeric" }) ?? "This month"}</h2></div>
        <span className="rounded-lg border border-white/10 px-2.5 py-1.5 text-[9px] text-[color:var(--fg)]/70">Today</span>
      </header>
      <div className="grid grid-cols-7 gap-1 text-center">
        {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((day) => <span key={day} className="grid h-5 place-items-center text-[8px] text-[color:var(--fg)]/40">{day}</span>)}
        {Array.from({ length: previewCalendarCellCount }, (_, index) => { const day = index - previewMonthOffset + 1; if (day < 1 || day > previewMonthLength) return <span key={`blank-${index}`} aria-hidden="true" className="h-6" />; const selected = day === previewMonth.getDate(); return <span key={day} className={`relative grid h-6 place-items-center rounded-md pb-1 text-[9px] tabular-nums ${selected ? "bg-[color:var(--ac)] text-[color:var(--bg)]" : "text-[color:var(--fg)]/70"}`}>{day}{selected && <span aria-hidden="true" className="absolute bottom-0.5 size-1 rounded-full bg-[color:var(--bg)]/75" />}</span>; })}
      </div>
      <div className="mt-2.5 min-h-0 flex-1 border-t border-white/[0.08] pt-2">
        <p className="mb-1.5 text-[10px] font-medium text-[color:var(--fg)]/75">Today’s schedule</p>
        <div className="flex min-h-8 items-center gap-2 rounded-lg border border-white/[0.06] bg-white/[0.025] px-2.5"><span className="font-mono text-[9px] text-[color:var(--ac)]">10:30</span><span className="h-4 w-px bg-[color:var(--ac)]/65" /><span className="truncate text-[9px] text-[color:var(--fg)]/80">Plan your day</span></div>
        <div className="mt-1.5 flex h-7 items-center gap-1.5 rounded-lg border border-dashed border-white/10 px-2.5 text-[9px] text-[color:var(--fg)]/40"><Plus aria-hidden="true" className="size-3 text-[color:var(--ac)]" />Add an event</div>
      </div>
    </div>
  );

  if (activeTool === "todo") return (
    <div className="mx-auto flex h-full w-full max-w-[410px] flex-col px-2 py-1">
      <header className="flex shrink-0 items-end justify-between pb-3">
        <div><p className="text-[9px] font-medium tracking-[0.12em] text-[color:var(--ac)]">TASKS</p><h2 className="mt-1 text-[19px] font-light tracking-[-0.035em] text-[color:var(--fg)]">Your task list</h2></div>
        <span className="mb-0.5 rounded-full border border-white/10 px-2.5 py-1 text-[9px] text-[color:var(--fg)] opacity-65">2 remaining</span>
      </header>
      <div className="mb-3 flex h-9 shrink-0 items-center gap-2 rounded-lg border border-white/10 bg-white/[0.035] px-3 text-[10px] text-[color:var(--fg)]/40"><Plus aria-hidden="true" className="size-3.5 text-[color:var(--ac)]" />Add a task</div>
      <div className="space-y-1.5">
        {[{ text: "Send the weekly note", done: true }, { text: "Pick up groceries", done: false }, { text: "Take a proper break", done: false }].map((task) => <div key={task.text} className="flex min-h-10 items-center gap-3 rounded-lg border border-white/[0.06] bg-white/[0.025] px-3">
          <span className={`grid size-[17px] shrink-0 place-items-center rounded-full border ${task.done ? "border-[color:var(--ac)] bg-[color:var(--ac)] text-[color:var(--bg)]" : "border-[color:var(--fg)]/30"}`}>{task.done && <Check aria-hidden="true" className="size-3" strokeWidth={2.5} />}</span>
          <span className={`text-[10px] ${task.done ? "text-[color:var(--fg)]/40 line-through" : "text-[color:var(--fg)]/80"}`}>{task.text}</span>
        </div>)}
      </div>
    </div>
  );

  if (activeTool === "meeting") return (
    <div className="flex h-full w-full items-center justify-between gap-4 px-3">
      <div><p className="text-[15px] font-light">Meeting view</p><p className="mt-1 text-[10px] text-white/40">Connect a calendar to see what’s next.</p></div>
      <span className="text-[10px] text-white/35">Draft</span>
    </div>
  );

  if (activeTool === "clock") return <ClockToolStatic now={currentTime} />;

  if (activeTool === "pomodoro") return (
    <div className="mx-auto flex h-full w-full max-w-[390px] flex-col justify-center px-2">
      <div className="flex items-center justify-between gap-4">
        <div><p className="text-[9px] tracking-[0.16em] text-white/45">FOCUS SESSION</p><p className="mt-1 font-mono text-[34px] font-light leading-none tabular-nums">25:00</p></div>
        <div className="flex shrink-0 items-center gap-1.5"><span className="flex h-8 min-w-[88px] items-center justify-center gap-1.5 rounded-lg bg-white px-3 text-[10px] text-black"><Play className="size-3" />Start</span><span className="grid size-8 place-items-center rounded-lg text-white/65"><RotateCcw className="size-3.5" /></span></div>
      </div>
      <div className="mt-4 h-1 overflow-hidden rounded-full bg-white/10"><div className="h-full w-0 bg-white/75" /></div>
      <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[9px]"><span className="rounded-lg bg-white/15 px-2.5 py-1.5 text-white">Focus · 25 min</span><span className="rounded-lg px-2.5 py-1.5 text-white/55">Short break · 5 min</span><span className="rounded-lg px-2.5 py-1.5 text-white/55">Long break · 15 min</span></div>
      <div className="mt-3 flex items-center justify-between gap-3 text-[9px] text-white/40"><span>Focus on one task</span><span className="shrink-0 font-mono tabular-nums">0/4 sessions</span></div>
    </div>
  );

  if (activeTool === "finance") return <FinanceToolStatic />;

  if (activeTool === "calculator") return (
    <div className="flex h-full w-full items-center justify-between px-3">
      <p className="text-[11px] text-white/40">Calculator preview</p><p className="font-mono text-[26px] font-light tabular-nums">1,248<span className="text-white/35">.00</span></p>
    </div>
  );

  if (activeTool === "gym") return (
    <div className="mx-auto grid h-full min-h-0 w-full max-w-[660px] grid-cols-2 gap-4">
      <div className="flex min-w-0 flex-col justify-between py-1"><div><p className="text-[10px] text-white/45">Gym Buddy</p><h2 className="mt-1 text-[28px] font-medium tracking-[-0.05em] text-white/95">Plan a session</h2><p className="mt-1 text-[11px] text-white/45">Set a goal, then we’ll build your workout.</p></div><div className="mt-3 grid grid-cols-2 gap-2.5">{[["Goal", "Build muscle"], ["Focus", "Full body"], ["Equipment", "Gym"], ["Time", "30 minutes"]].map(([label, value]) => <div key={label} className="min-w-0"><span className="text-[9px] font-medium text-white/55">{label}</span><span className="mt-1.5 flex h-9 items-center justify-between rounded-lg border border-white/[.11] bg-white/[.035] px-2 text-[10px] text-white/80">{value}<span className="text-white/35">⌄</span></span></div>)}</div><div className="mt-3 border-t border-white/[.08] pt-2.5"><span className="flex h-9 items-center justify-center rounded-lg bg-white text-[10px] font-medium text-[#17191d]">Build workout</span><p className="mt-1.5 text-center text-[8px] leading-3 text-white/35">Stop if you feel pain. This is not medical advice.</p></div></div>
      <div className="min-h-0 min-w-0"><WorkoutBodyMap focus="Full body" /></div>
    </div>
  );

  return (
    <div className="mx-auto flex h-full max-w-[480px] flex-col justify-center">
      <p className="text-[10px] text-white/45">TODAY AT A GLANCE</p><h3 className="mt-1 text-[20px] font-semibold tracking-[-.035em]">Your calendar is clear.</h3><p className="mt-2 text-[11px] text-white/55">Add an event to see it here.</p>
    </div>
  );
}

function ClockToolStatic({ now }: { now: string }) {
  const tabs = [
    { label: "Alarms", icon: AlarmClock, selected: true },
    { label: "World clock", icon: Globe2, selected: false },
    { label: "Timer", icon: RotateCcw, selected: false },
    { label: "Stopwatch", icon: Watch, selected: false },
  ];
  return <div className="flex h-full w-full flex-col px-5 py-3 text-white">
    <div aria-label="Clock tools" className="flex shrink-0 items-center gap-1 border-b border-white/[.08] pb-2">
      {tabs.map(({ label, icon: Icon, selected }) => <span key={label} className={"flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[10px] " + (selected ? "bg-white text-black" : "text-white/48")}><Icon aria-hidden="true" className="size-3.5" />{label}</span>)}
      <time className="ml-auto font-mono text-[11px] tabular-nums text-white/48">{now}</time>
    </div>
    <div className="flex min-h-0 flex-1 flex-col pt-3">
      <div className="flex items-center justify-between gap-3">
        <span className="font-mono text-[20px] font-light tabular-nums">07:00 <span className="font-sans text-[10px] text-white/45">AM</span></span>
        <span className="flex h-8 items-center gap-1 rounded-md border border-white/[.12] px-2.5 text-[9px] text-white/30"><Plus className="size-3" />Add</span>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-4">
        {["Hour", "Minute"].map((label) => <div key={label}><div className="flex justify-between text-[8px] text-white/35"><span>{label}</span><span className="font-mono text-white/70">{label === "Hour" ? "07" : "00"}</span></div><div className="relative mt-2 h-1 rounded-full bg-white/15"><span className="absolute left-[22%] top-1/2 size-3 -translate-y-1/2 rounded-full bg-white" /></div></div>)}
      </div>
      <div className="mt-3 flex items-center gap-1.5"><span className="mr-1 text-[9px] text-white/35">Repeat</span>{["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((day) => <span key={day} className="grid size-6 place-items-center rounded-full bg-white/[.06] text-[7px] text-white/45">{day}</span>)}</div>
      <div className="mt-3 flex min-h-0 flex-1 items-center justify-center border-t border-white/[.07] text-center text-[10px] text-white/35">No alarms yet. Add one above.</div>
    </div>
  </div>;
}

function FinanceToolStatic() {
  const tabs = ["Overview", "Activity", "Budgets", "Accounts", "Plans"];
  return <div className="flex h-full min-h-0 w-full flex-col overflow-hidden px-5 py-3 text-white">
    <div className="flex shrink-0 items-center justify-between gap-2 border-b border-white/[.08] pb-2.5">
      <div role="tablist" aria-label="Finance views" className="flex items-center gap-1">{tabs.map((tab, index) => <span key={tab} role="tab" aria-selected={index === 0} className={"rounded-md px-2.5 py-1.5 text-[9px] " + (index === 0 ? "bg-white text-black" : "text-white/48")}>{tab}</span>)}</div>
      <span className="text-[8px] text-white/34">PHP</span>
    </div>
    <div className="my-auto flex min-h-[180px] flex-1 flex-col justify-between px-6 py-5 text-white">
      <div className="flex items-center justify-between"><p className="text-[9px] font-medium tracking-[0.04em] text-white/45">AVAILABLE BALANCE</p><span className="rounded-full border border-white/[0.08] bg-white/[0.06] px-3 py-1.5 text-[9px] text-white/65">This month</span></div>
      <p className="my-3 font-display text-[clamp(2rem,5vw,2.75rem)] font-medium leading-none tracking-[-0.055em] tabular-nums">₱12,450.80</p>
      <div className="grid grid-cols-2 border-t border-white/[0.08] pt-4"><div className="pr-5"><p className="text-[9px] text-white/45">Spent</p><p className="mt-2 font-display text-[15px] font-medium tabular-nums">₱8,240.00</p></div><div className="border-l border-white/[0.08] pl-5"><p className="text-[9px] text-white/45">Recent</p><p className="mt-2 truncate text-[12px] font-medium">Groceries, ₱840</p></div></div>
    </div>
  </div>;
}

function Waveform({ playing, color = "#ffffff" }: { playing: boolean; color?: string }) {
  return <span aria-label={playing ? "Audio is playing" : "Audio is paused"} className="ml-2 flex h-6 items-end gap-[2px]">
    {[8, 16, 11, 20, 13, 17].map((height, i) => <span key={i} className={"w-[3px] rounded-full " + (playing ? "media-wave" : "")} style={{ height, backgroundColor: color, animationDelay: (i * 90) + "ms" }} />)}
  </span>;
}

function IslandFace() {
  return <span aria-label="Fudge compact indicator" className="flex shrink-0 flex-col items-center justify-center gap-[3px]">
    <span aria-hidden="true" className="flex items-center gap-[9px]"><span className="size-[3px] rounded-full bg-white/90" /><span className="size-[3px] rounded-full bg-white/90" /></span>
    <span aria-hidden="true" className="flex h-[9px] items-center gap-[2px]">{[3,5,8,6,4].map((height, index) => <span key={index} className="music-bar-still w-[2px] rounded-full bg-white/85" style={{ height }} />)}</span>
  </span>;
}

function ToolGlyph({ tool }: { tool: ToolId }) {
  const Icon = toolInfo[tool].icon;
  return <Icon aria-hidden="true" className="size-3.5" />;
}

function WindowsLogo() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[18px]" fill="currentColor"><path d="M2 4.9 10 3.8v7.3H2V4.9Zm9.2-1.3L22 2v9.1H11.2V3.6ZM2 12.3h8v7.4L2 18.6v-6.3Zm9.2 0H22v9.1l-10.8-1.5v-7.6Z" /></svg>;
}

function FolderGlyph() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="none"><path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-10Z" stroke="currentColor" strokeWidth="1.7" /><path d="M3.8 10h16" stroke="currentColor" strokeWidth="1.5" /></svg>;
}
