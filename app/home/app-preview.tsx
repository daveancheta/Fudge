"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlarmClock, ArrowDownLeft, ArrowUp, ArrowUpRight, AudioLines, BatteryMedium, CalendarDays,
  Calculator, Check, Clock3, Dumbbell, ListChecks, MessageSquareText, Pause, Play,
  Plus, RotateCcw, SkipBack, SkipForward, Sun, SunDim, Timer, Video, Volume1, Volume2,
} from "lucide-react";
import type { Dispatch, SetStateAction } from "react";
import { playCollapse, playExpand } from "@/lib/uiSound";

export type ToolId = "chat" | "calendar" | "todo" | "meeting" | "clock" | "pomodoro" | "finance" | "calculator" | "gym";
export type ModeId = "plan" | "focus" | "spend" | "train";

export const modes: { id: ModeId; label: string; tools: ToolId[] }[] = [
  { id: "plan", label: "Plan", tools: ["calendar", "todo", "meeting", "clock"] },
  { id: "focus", label: "Focus", tools: ["pomodoro"] },
  { id: "spend", label: "Spend", tools: ["finance", "calculator"] },
  { id: "train", label: "Train", tools: ["gym"] },
];
const toolPages: ToolId[] = ["calendar", "pomodoro", "clock", "meeting", "calculator", "todo", "finance", "gym"];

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
  const [pomodoroSeconds, setPomodoroSeconds] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [clockNow, setClockNow] = useState<Date | null>(null);
  const [stopwatchMs, setStopwatchMs] = useState(42_180);
  const [stopwatchRunning, setStopwatchRunning] = useState(false);
  const [mediaPlaying, setMediaPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [completedTasks, setCompletedTasks] = useState([true, false, false]);
  const [balance, setBalance] = useState(12450.8);
  const [calculatorValue, setCalculatorValue] = useState("1,248");
  const [completedSets, setCompletedSets] = useState(2);
  const [joinedMeeting, setJoinedMeeting] = useState(false);

  useEffect(() => {
    setClockNow(new Date());
    const interval = window.setInterval(() => setClockNow(new Date()), 1000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!timerRunning) return;
    const interval = window.setInterval(() => {
      setPomodoroSeconds((seconds) => {
        if (seconds <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return seconds - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [timerRunning]);

  useEffect(() => {
    if (!stopwatchRunning) return;
    const interval = window.setInterval(() => setStopwatchMs((time) => time + 100), 100);
    return () => window.clearInterval(interval);
  }, [stopwatchRunning]);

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
          <div className={"relative overflow-hidden rounded-t-[12px] bg-[#e8edf6] transition-[min-height] duration-500 motion-reduce:transition-none sm:rounded-t-[17px] " + (expanded ? "min-h-[410px] sm:min-h-[580px]" : "min-h-[330px] sm:min-h-[580px]")}>
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <div className="absolute -right-16 top-16 h-[230px] w-[330px] rotate-[-9deg] border border-white/55 bg-[#dbe5f3]/75 sm:right-[9%] sm:top-20" />
            <div className="absolute -right-10 top-24 h-[220px] w-[300px] rotate-[8deg] border border-white/60 bg-[#eff3f9]/80 sm:right-[8%] sm:top-24" />
            <div className="absolute bottom-12 left-[9%] h-24 w-28 rotate-[-8deg] border border-white/45 bg-[#dce5f1]/55" />
          </div>
          <div className={"relative mx-auto max-w-[1040px] px-3 pb-14 pt-0 transition-[min-height] duration-500 motion-reduce:transition-none sm:px-8 sm:pb-16 " + (expanded ? "min-h-[410px] sm:min-h-[500px]" : "min-h-[190px] sm:min-h-[220px]")}>
            <div className="pointer-events-none absolute left-5 top-20 hidden text-[10px] text-[#718096]/75 sm:block">
              <span className="block">{longDate}</span><span className="mt-1 block text-sm font-medium text-[#55647a]">{clockLabel}</span>
            </div>
            <div
              aria-label={expanded ? "Expanded Fudge Dynamic Island" : "Collapsed Fudge Dynamic Island"}
              data-island-style={islandStyle}
              className={"island-demo-shape absolute left-1/2 z-10 flex -translate-x-1/2 flex-col bg-[#050505] text-white shadow-none " + (islandStyle === "classic" ? "preview-classic-flare rounded-t-none rounded-b-[26px]" : "overflow-hidden rounded-[30px]")}
              style={{
                top: islandStyle === "classic" ? 0 : 16,
                width: expanded ? "min(560px, calc(100% - 22px))" : "min(208px, calc(100% - 22px))",
                height: expanded ? "min(360px, calc(100vw - 48px))" : activeTool === "chat" ? 48 : 36,
                scale: "0.82",
                transformOrigin: "top center",
                borderRadius: islandStyle === "classic" ? expanded ? "0 0 28px 28px" : "0 0 24px 24px" : 9999,
              }}
            >
              {!expanded ? (
                activeTool === "chat" ? (
                  <div role="group" aria-label="What If I Call media controls" className="flex h-full w-full items-center gap-2 px-3">
                    <button type="button" aria-label="Open Fudge Island media controls" aria-expanded="false" onClick={expandPreviewIsland} className="flex min-w-0 flex-1 cursor-pointer items-center justify-center gap-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white">
                      <Waveform playing={mediaPlaying} color="#5968ff" /><span className="min-w-0 flex-1"><span className="block truncate text-[10px] font-semibold text-white/90">What If I Call (Merry...)</span><span className="block truncate text-[9px] text-white/50">Alex Crichton</span></span><img src="/what-if-i-call-cover.jpg" alt="" className="size-8 shrink-0 rounded-full object-cover" />
                    </button>
                  </div>
                ) : (
                  <button type="button" aria-expanded="false" aria-label={"Open Fudge Island. Current tool: " + toolInfo[activeTool].label} onClick={expandPreviewIsland} className="flex h-full w-full cursor-pointer items-center justify-center gap-3 px-4 text-left outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white sm:px-6">
                    {activeTool === "finance" ? (
                      <span className="font-mono text-[13px] font-medium tabular-nums">{money(balance)}</span>
                    ) : activeTool === "pomodoro" && timerRunning ? (
                      <span className="flex items-center gap-2"><Timer aria-hidden="true" className="size-3.5 text-white/45" /><span className="font-mono text-[14px] font-medium tabular-nums">{timerText(pomodoroSeconds)}</span></span>
                    ) : (
                      <><IslandFace /><time className="font-mono text-[10px] font-medium tabular-nums text-white/70">{clockLabel}</time><span className="flex items-center gap-1 text-[10px] text-white/65"><BatteryMedium aria-hidden="true" className="size-3.5" />84%</span>{mediaPlaying && <Waveform playing />}</>
                    )}
                  </button>
                )
              ) : (
                <div className="flex h-full flex-col">
                  <header className="flex h-[52px] shrink-0 items-center justify-between border-b border-white/[.08] px-5 py-3">
                    <div className="flex items-center gap-2.5"><img src="/icon.svg" alt="" className="size-7 rounded-[8px]" /><span className="text-[12px] font-medium tracking-[-.02em] text-white/90">Fudge</span></div>
                    <button type="button" aria-label="Collapse Dynamic Island" onClick={collapsePreviewIsland} className="grid size-6 place-items-center rounded-full outline-none focus-visible:ring-1 focus-visible:ring-white"><span aria-hidden="true" className="size-2 rounded-full bg-white" /></button>
                  </header>
                  <nav aria-label="Expanded sections" className="flex h-10 shrink-0 items-center justify-between border-b border-white/[.08] px-5">
                    <button type="button" aria-pressed={activeTool === "chat"} onClick={() => setActiveTool("chat")} className={"rounded-md px-2.5 py-1.5 text-[11px] outline-none focus-visible:ring-1 focus-visible:ring-white/70 " + (activeTool === "chat" ? "bg-white text-black" : "text-white/55 hover:bg-white/[.06] hover:text-white")}>Chat</button>
                    {activeTool !== "chat" && <span className="flex items-center gap-2 text-[11px] text-white/70"><span className="text-white/45"><ToolGlyph tool={activeTool} /></span>{toolInfo[activeTool].label}</span>}
                  </nav>
                  <div key={activeTool} role="tabpanel" aria-label={toolInfo[activeTool].label + " preview"} className="tool-state-enter min-h-0 flex-1 overflow-auto px-5 py-3">
                    <ToolSurface
                      activeTool={activeTool}
                      now={clockNow}
                      stopwatchMs={stopwatchMs}
                      stopwatchRunning={stopwatchRunning}
                      setStopwatchMs={setStopwatchMs}
                      setStopwatchRunning={setStopwatchRunning}
                      pomodoroSeconds={pomodoroSeconds}
                      timerRunning={timerRunning}
                      setTimerRunning={setTimerRunning}
                      setPomodoroSeconds={setPomodoroSeconds}
                      completedTasks={completedTasks}
                      setCompletedTasks={setCompletedTasks}
                      balance={balance}
                      setBalance={setBalance}
                      calculatorValue={calculatorValue}
                      setCalculatorValue={setCalculatorValue}
                      completedSets={completedSets}
                      setCompletedSets={setCompletedSets}
                      mediaPlaying={mediaPlaying}
                      setMediaPlaying={setMediaPlaying}
                      onToggleMedia={toggleMediaPlayback}
                      onSeekMedia={seekMedia}
                      joinedMeeting={joinedMeeting}
                      setJoinedMeeting={setJoinedMeeting}
                    />
                  </div>
                  <nav aria-label="Choose a tool page" className="flex h-9 shrink-0 items-center justify-center gap-[7px] border-t border-white/[.08]">
                    {toolPages.map((tool) => <button key={tool} type="button" aria-label={toolInfo[tool].label} aria-current={activeTool === tool ? "page" : undefined} title={toolInfo[tool].label} onClick={() => setActiveTool(tool)} className="group grid h-8 w-5 place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-white/75"><span aria-hidden="true" className={"h-[7px] rounded-full transition-[width,background-color] duration-200 " + (activeTool === tool ? "w-[18px] bg-white" : "w-1.5 bg-white/35 group-hover:bg-white/65")} /></button>)}
                  </nav>
                </div>
              )}
            </div>
          </div>

          {expanded && activeTool === "chat" && <div aria-hidden="true" className="pointer-events-none absolute left-0 z-20 hidden h-40 w-9 -translate-y-1/2 flex-col items-center justify-between rounded-full border border-white/[.12] bg-[#111] py-3 text-white/70 shadow-lg md:flex" style={{ left: "calc(50% - min(230px, 41vw) - 44px)", top: `calc(${islandStyle === "classic" ? 0 : 16}px + min(148px, calc(41vw - 20px)))` }}><Sun className="size-4" /><span className="relative h-24 w-1.5 rounded-full bg-white/25"><span className="absolute bottom-[35%] left-1/2 size-4 -translate-x-1/2 rounded-full bg-white shadow" /></span><SunDim className="size-3.5 text-white/50" /></div>}
          {expanded && activeTool === "chat" && <div aria-hidden="true" className="pointer-events-none absolute right-0 z-20 hidden h-40 w-9 -translate-y-1/2 flex-col items-center justify-between rounded-full border border-white/[.12] bg-[#111] py-3 text-white/70 shadow-lg md:flex" style={{ right: "calc(50% - min(230px, 41vw) - 44px)", top: `calc(${islandStyle === "classic" ? 0 : 16}px + min(148px, calc(41vw - 20px)))` }}><Volume2 className="size-4" /><span className="relative h-24 w-1.5 rounded-full bg-white/25"><span className="absolute bottom-[62%] left-1/2 size-4 -translate-x-1/2 rounded-full bg-white shadow" /></span><Volume1 className="size-3.5 text-white/50" /></div>}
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
      <p className="mt-3 text-right text-[10px] text-[#7b8798]">This interactive preview uses sample data.</p>
    </section>
  );
}

function ToolSurface({
  activeTool, now, stopwatchMs, stopwatchRunning, setStopwatchMs, setStopwatchRunning,
  pomodoroSeconds, timerRunning, setTimerRunning, setPomodoroSeconds,
  completedTasks, setCompletedTasks, balance, setBalance, calculatorValue, setCalculatorValue,
  completedSets, setCompletedSets, mediaPlaying, setMediaPlaying, onToggleMedia, onSeekMedia, joinedMeeting, setJoinedMeeting,
}: {
  activeTool: ToolId;
  now: Date | null;
  stopwatchMs: number;
  stopwatchRunning: boolean;
  setStopwatchMs: (time: number) => void;
  setStopwatchRunning: (running: boolean) => void;
  pomodoroSeconds: number;
  timerRunning: boolean;
  setTimerRunning: (running: boolean) => void;
  setPomodoroSeconds: (seconds: number) => void;
  completedTasks: boolean[];
  setCompletedTasks: (tasks: boolean[]) => void;
  balance: number;
  setBalance: Dispatch<SetStateAction<number>>;
  calculatorValue: string;
  setCalculatorValue: (value: string) => void;
  completedSets: number;
  setCompletedSets: (sets: number) => void;
  mediaPlaying: boolean;
  setMediaPlaying: (playing: boolean) => void;
  onToggleMedia: () => Promise<void>;
  onSeekMedia: (seconds: number) => void;
  joinedMeeting: boolean;
  setJoinedMeeting: (joined: boolean) => void;
}) {
  const [command, setCommand] = useState("");
  const [lastCommand, setLastCommand] = useState("");
  const [clockTab, setClockTab] = useState<"alarms" | "world" | "timer" | "stopwatch">("alarms");
  const currentTime = now?.toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit" }) ?? "9:41 AM";
  const stopwatchText = Math.floor(stopwatchMs / 60_000).toString().padStart(2, "0") + ":" + Math.floor((stopwatchMs % 60_000) / 1000).toString().padStart(2, "0") + "." + Math.floor((stopwatchMs % 1000) / 10).toString().padStart(2, "0");
  const money = (value: number) => "₱" + value.toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const actionClass = "inline-flex items-center justify-center gap-1.5 rounded-[9px] bg-[#ffffff] px-3 py-2 text-[10px] font-semibold text-[#050505] outline-none transition hover:bg-[#f3f3f3] focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#050505]";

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
        <Waveform playing={mediaPlaying} color="#bd5bff" />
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
    <div className="flex h-full w-full items-center justify-between gap-4 px-3">
      <div><p className="text-[18px] font-light">Today</p><p className="mt-1 text-[10px] text-white/40">{now?.toLocaleDateString("en-PH", { weekday: "long", month: "long", day: "numeric" }) ?? "Today"}</p></div>
      <div className="border-l border-white/10 pl-5 text-[11px]"><span className="font-mono text-white/45">10:30</span><span className="ml-3 text-white/75">Plan your day</span></div>
      <span className="text-[10px] text-white/30">Draft</span>
    </div>
  );

  if (activeTool === "todo") return (
    <div className="flex h-full w-full items-center justify-between gap-4 px-3">
      <div><p className="mb-2 text-[13px]">A short list</p><div className="flex flex-wrap items-center gap-x-2 text-[10px] text-white/65">
        {["Review the week", "Take a break"].map((task, index) => <button key={task} type="button" aria-pressed={completedTasks[index]} onClick={() => setCompletedTasks(completedTasks.map((done, i) => i === index ? !done : done))} className="inline-flex items-center gap-1.5 rounded px-1 py-1 text-left outline-none hover:bg-white/[.06] focus-visible:ring-1 focus-visible:ring-white"><span aria-hidden="true" className="grid size-3 place-items-center border border-white/50 text-[8px]">{completedTasks[index] ? "?" : ""}</span><span className={completedTasks[index] ? "line-through text-white/40" : ""}>{task}</span></button>)}
      </div></div><span className="text-[10px] text-white/35">Draft</span>
    </div>
  );

  if (activeTool === "meeting") return (
    <div className="flex h-full w-full items-center justify-between gap-4 px-3">
      <div><p className="text-[15px] font-light">Meeting view</p><p className="mt-1 text-[10px] text-white/40">Connect a calendar to see what?s next.</p></div>
      <span className="text-[10px] text-white/35">Draft</span>
    </div>
  );

  if (activeTool === "clock") return (
    <div className="flex h-full w-full flex-col px-1">
      <nav aria-label="Clock tools" className="flex shrink-0 items-center gap-1 border-b border-white/[.08] pb-2">
        {([ ["alarms", "Alarms"], ["world", "World clock"], ["timer", "Timer"], ["stopwatch", "Stopwatch"] ] as const).map(([id, label]) => <button key={id} type="button" aria-pressed={clockTab === id} onClick={() => setClockTab(id)} className={"flex h-8 items-center rounded-md px-2.5 text-[9px] outline-none focus-visible:ring-2 focus-visible:ring-white/60 " + (clockTab === id ? "bg-white text-black" : "text-white/48 hover:bg-white/[.07] hover:text-white")}>{label}</button>)}
        <time className="ml-auto font-mono text-[10px] tabular-nums text-white/48">{currentTime}</time>
      </nav>
      {clockTab === "alarms" && <div className="flex min-h-0 flex-1 items-center justify-between px-2"><div><p className="font-mono text-[23px] font-light tabular-nums">07:00 <span className="font-sans text-[10px] text-white/45">AM</span></p><p className="mt-1 text-[10px] text-white/45">Weekdays</p></div><span className="rounded-md border border-white/[.12] px-2.5 py-1.5 text-[9px] text-white/65">Alarm on</span></div>}
      {clockTab === "world" && <div className="grid flex-1 grid-cols-2 items-center gap-x-8 gap-y-2 px-3 text-[10px]">{[["Manila", "12:45 PM"], ["New York", "11:45 PM"], ["London", "4:45 AM"], ["Tokyo", "1:45 PM"]].map(([city, time]) => <div key={city} className="flex justify-between border-b border-white/[.08] py-2"><span className="text-white/50">{city}</span><span className="font-mono tabular-nums">{time}</span></div>)}</div>}
      {clockTab === "timer" && <div className="flex flex-1 items-center justify-between px-3"><span className="font-mono text-[30px] font-light tabular-nums">05:00</span><button type="button" className="rounded-md bg-white px-4 py-2 text-[10px] font-medium text-black">Start timer</button></div>}
      {clockTab === "stopwatch" && <div className="flex flex-1 items-center justify-between px-3"><span className="font-mono text-[28px] font-light tabular-nums">{stopwatchText}</span><div className="flex gap-1.5"><button type="button" onClick={() => setStopwatchRunning(!stopwatchRunning)} className="rounded-md bg-white px-3 py-2 text-[10px] font-medium text-black">{stopwatchRunning ? "Pause" : "Start"}</button><button type="button" aria-label="Reset stopwatch" onClick={() => { setStopwatchMs(0); setStopwatchRunning(false); }} className="grid size-8 place-items-center rounded-md text-white/65 outline-none hover:bg-white/[.08] focus-visible:ring-1 focus-visible:ring-white"><RotateCcw className="size-3.5" /></button></div></div>}
    </div>
  );

  if (activeTool === "pomodoro") return (
    <div className="flex h-full flex-col items-center justify-center text-center">
      <p className="text-[10px] font-medium text-white/45">FOCUS SESSION</p>
      <p aria-live="off" className="mt-2 text-[clamp(3rem,8vw,4.8rem)] font-light leading-none tracking-[-.07em] tabular-nums">{timerText(pomodoroSeconds)}</p>
      <div className="mt-4 flex items-center gap-2"><button type="button" onClick={() => setTimerRunning(!timerRunning)} className={actionClass}>{timerRunning ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}{timerRunning ? "Pause" : pomodoroSeconds === 0 ? "Finished" : "Start focus"}</button><button type="button" aria-label="Reset focus timer" onClick={() => { setPomodoroSeconds(25 * 60); setTimerRunning(false); }} className="grid size-9 place-items-center rounded-[9px] bg-white/[.09] text-white/75 outline-none hover:bg-white/[.15] focus-visible:ring-2 focus-visible:ring-[#ffffff]"><RotateCcw className="size-3.5" /></button></div>
      <p className="mt-3 text-[10px] text-white/45">25 minutes focus, 5 minute break</p>
    </div>
  );

  if (activeTool === "finance") return (
    <div className="grid h-full gap-4 md:grid-cols-[1fr_1.05fr]">
      <div className="flex flex-col justify-center"><p className="text-[10px] text-white/45">Sample balance</p><p aria-live="polite" key={balance.toFixed(2)} className="finance-number-enter mt-2 text-[clamp(2rem,6vw,3rem)] font-medium leading-none tracking-[-.055em]">{money(balance)}</p><p className="mt-3 flex items-center gap-1 text-[10px] text-[#ffffff]"><ArrowDownLeft className="size-3" /> 8.4% this month</p><button type="button" onClick={() => setBalance((amount) => amount - 120)} className={"mt-4 w-fit " + actionClass}><Plus className="size-3.5" />Add ₱120 expense</button></div>
      <div className="flex flex-col justify-center rounded-[14px] border border-white/[.08] bg-white/[.035] p-3.5"><div className="flex items-center justify-between"><p className="text-[10px] text-white/50">RECENT ACTIVITY</p><span className="text-[9px] text-white/40">Today</span></div>{[["Groceries", "−₱840"], ["Coffee", "−₱185"], ["Transport", "−₱96"]].map(([label, amount]) => <div key={label} className="flex items-center justify-between border-b border-white/[.07] py-2.5 last:border-0"><span className="text-[10px] text-white/80">{label}</span><span className="text-[10px] tabular-nums text-white/60">{amount}</span></div>)}</div>
    </div>
  );

  if (activeTool === "calculator") return (
    <div className="flex h-full w-full items-center justify-between px-3">
      <p className="text-[11px] text-white/40">Calculator preview</p><p className="font-mono text-[26px] font-light tabular-nums">1,248<span className="text-white/35">.00</span></p>
    </div>
  );

  if (activeTool === "gym") return (
    <div className="mx-auto grid h-full max-w-[510px] items-center gap-4 sm:grid-cols-[1fr_.8fr]">
      <div><p className="text-[10px] text-white/45">TODAY’S SESSION</p><h3 className="mt-1 text-[20px] font-semibold tracking-[-.035em]">Upper body</h3><p className="mt-1 text-[10px] text-white/50">Strength, 35 min</p><button type="button" onClick={() => setCompletedSets(completedSets >= 4 ? 0 : completedSets + 1)} className={"mt-4 " + actionClass}>{completedSets >= 4 ? "Start over" : "Complete set " + (completedSets + 1)}</button></div>
      <div className="rounded-[14px] border border-white/[.08] bg-white/[.035] p-4"><div className="flex items-center justify-between"><p className="text-[10px] text-white/50">Dumbbell press</p><span className="text-[10px] text-[#ffffff]">{completedSets}/4 sets</span></div><div className="mt-4 flex gap-2">{[0,1,2,3].map((set) => <span key={set} className={"h-2 flex-1 rounded-full " + (set < completedSets ? "bg-[#ffffff]" : "bg-white/[.12]")} />)}</div><p className="mt-3 text-[10px] text-white/65">10 reps , 18 kg</p></div>
    </div>
  );

  return (
    <div className="mx-auto flex h-full max-w-[480px] flex-col justify-center">
      <p className="text-[10px] text-white/45">TODAY AT A GLANCE</p><h3 className="mt-1 text-[20px] font-semibold tracking-[-.035em]">Your calendar is clear.</h3><p className="mt-2 text-[11px] text-white/55">Add an event to see it here.</p>
    </div>
  );
}

function Waveform({ playing, color = "#ffffff" }: { playing: boolean; color?: string }) {
  return <span aria-label={playing ? "Audio is playing" : "Audio is paused"} className="ml-2 flex h-6 items-center gap-[2px]">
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
