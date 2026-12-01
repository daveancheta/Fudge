"use client";

import { useEffect, useState } from "react";
import {
  AlarmClock, ArrowDownLeft, ArrowUpRight, AudioLines, BatteryMedium, CalendarDays,
  Calculator, Check, ChevronDown, Clock3, Dumbbell, ListChecks, Minus, Pause, Play,
  Plus, RotateCcw, SkipBack, SkipForward, Timer, Video, Volume2, X,
} from "lucide-react";
import type { Dispatch, SetStateAction } from "react";

export type ToolId = "calendar" | "todo" | "meeting" | "clock" | "pomodoro" | "media" | "finance" | "calculator" | "gym";
export type ModeId = "plan" | "focus" | "spend" | "train";

export const modes: { id: ModeId; label: string; tools: ToolId[] }[] = [
  { id: "plan", label: "Plan", tools: ["calendar", "todo", "meeting", "clock"] },
  { id: "focus", label: "Focus", tools: ["pomodoro", "media"] },
  { id: "spend", label: "Spend", tools: ["finance", "calculator"] },
  { id: "train", label: "Train", tools: ["gym"] },
];

const toolInfo: Record<ToolId, { label: string; icon: typeof CalendarDays }> = {
  calendar: { label: "Calendar", icon: CalendarDays },
  todo: { label: "To-do", icon: ListChecks },
  meeting: { label: "Meeting", icon: Video },
  clock: { label: "Clock", icon: Clock3 },
  pomodoro: { label: "Pomodoro", icon: Timer },
  media: { label: "Media", icon: AudioLines },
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
  const [mediaPlaying, setMediaPlaying] = useState(true);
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

  const mode = modes.find((item) => item.tools.includes(activeTool)) ?? modes[0];
  const ActiveIcon = toolInfo[activeTool].icon;
  const clockLabel = clockNow?.toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit" }) ?? "9:41 AM";
  const dateLabel = clockNow?.toLocaleDateString("en-PH", { month: "numeric", day: "numeric", year: "numeric" }) ?? "Today";
  const longDate = clockNow?.toLocaleDateString("en-PH", { weekday: "short", month: "short", day: "numeric" }) ?? "Today";
  const money = (value: number) => "₱" + value.toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <section id="demo" aria-labelledby="demo-title" className="scroll-mt-8">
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

      <div className="home-stage-arrive overflow-hidden rounded-[22px] border border-[#bac6d9] bg-[#f5f7fb] shadow-[0_24px_70px_rgba(24,43,76,.14)] sm:rounded-[28px]">
        <div className="flex h-10 items-center justify-between border-b border-[#dce2ec] bg-[#f8f9fc] px-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span aria-hidden="true" className="grid size-[19px] place-items-center rounded-[6px] bg-[#315deb] text-white">
              <AudioLines className="size-3" />
            </span>
            <span className="truncate text-[11px] font-medium text-[#344052]">Fudge on Windows</span>
          </div>
          <div aria-hidden="true" className="flex h-full items-center">
            <span className="grid h-full w-10 place-items-center text-[#526075]"><Minus className="size-3" /></span>
            <span className="grid h-full w-10 place-items-center text-[#526075]"><span className="size-[9px] border border-current" /></span>
            <span className="grid h-full w-10 place-items-center text-[#526075]"><X className="size-3" /></span>
          </div>
        </div>

        <div className={"relative overflow-hidden bg-[#e8edf6] transition-[min-height] duration-500 motion-reduce:transition-none " + (expanded ? "min-h-[410px] sm:min-h-[500px]" : "min-h-[190px] sm:min-h-[220px]")}>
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
              className={"island-demo-shape absolute left-1/2 z-10 flex -translate-x-1/2 flex-col overflow-hidden bg-[#151922] text-white shadow-[0_14px_42px_rgba(14,20,31,.26)] " + (islandStyle === "classic" ? "rounded-t-none rounded-b-[26px]" : "rounded-[30px]")}
              style={{
                top: islandStyle === "classic" ? 0 : 16,
                width: expanded ? "min(670px, calc(100% - 22px))" : "min(450px, calc(100% - 22px))",
                height: expanded ? "min(390px, calc(100vw - 48px))" : 74,
                borderRadius: islandStyle === "classic" ? expanded ? "0 0 28px 28px" : "0 0 24px 24px" : 9999,
              }}
            >
              {!expanded ? (
                <button
                  type="button"
                  aria-expanded="false"
                  aria-label={"Open Fudge Island. Current tool: " + toolInfo[activeTool].label}
                  onClick={() => setExpanded(true)}
                  className="flex h-full w-full items-center justify-between gap-4 px-4 text-left outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#c8f36a] sm:px-6"
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-[12px] bg-[#c8f36a] text-[#17202b]"><ActiveIcon className="size-[17px]" /></span>
                    <span className="min-w-0"><span className="block truncate text-[12px] font-semibold">{toolInfo[activeTool].label}</span><span className="mt-1 block truncate text-[10px] text-white/55">{collapsedSummary(activeTool, timerText(pomodoroSeconds), money(balance), clockLabel)}</span></span>
                  </span>
                  <span className="flex shrink-0 items-center gap-3">
                    {activeTool === "media" && <Waveform playing={mediaPlaying} />}
                    <span aria-hidden="true" className="grid size-8 place-items-center rounded-full bg-white/[.08] text-white/75"><ChevronDown className="size-4" /></span>
                  </span>
                </button>
              ) : (
                <div className="flex h-full flex-col">
                  <header className="flex h-12 shrink-0 items-center justify-between border-b border-white/[.09] px-4 sm:px-5">
                    <div className="flex items-center gap-2">
                      <span className="grid size-6 place-items-center rounded-[7px] bg-[#c8f36a] text-[#17202b]"><AudioLines className="size-3.5" /></span>
                      <span className="text-[11px] font-semibold tracking-[-.01em]">Fudge</span>
                    </div>
                    <div className="flex items-center gap-1 rounded-[10px] bg-white/[.055] p-1" role="tablist" aria-label="Choose a mode">
                      {modes.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          role="tab"
                          aria-selected={mode.id === item.id}
                          onClick={() => setActiveTool(item.tools[0])}
                          className={"rounded-[7px] px-2.5 py-1.5 text-[10px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#c8f36a] " + (mode.id === item.id ? "bg-[#c8f36a] text-[#17202b]" : "text-white/60 hover:text-white")}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                    <button type="button" aria-label="Collapse Island" onClick={() => setExpanded(false)} className="grid size-7 place-items-center rounded-full text-white/60 outline-none hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-[#c8f36a]"><X className="size-3.5" /></button>
                  </header>
                  <nav className="flex h-[42px] shrink-0 items-center gap-1 overflow-x-auto border-b border-white/[.07] px-3 sm:px-4" role="tablist" aria-label="Choose a tool">
                    {mode.tools.map((tool) => {
                      const Icon = toolInfo[tool].icon;
                      return (
                        <button
                          key={tool}
                          type="button"
                          role="tab"
                          aria-selected={activeTool === tool}
                          onClick={() => setActiveTool(tool)}
                          className={"flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[10px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#c8f36a] " + (activeTool === tool ? "bg-white/[.12] text-white" : "text-white/48 hover:bg-white/[.06] hover:text-white/85")}
                        >
                          <Icon aria-hidden="true" className="size-3.5" />{toolInfo[tool].label}
                        </button>
                      );
                    })}
                  </nav>
                  <div key={activeTool} role="tabpanel" aria-label={toolInfo[activeTool].label + " preview"} className="tool-state-enter min-h-0 flex-1 overflow-auto p-4 sm:p-5">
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
                      joinedMeeting={joinedMeeting}
                      setJoinedMeeting={setJoinedMeeting}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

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
      </div>
      <p className="mt-3 text-right text-[10px] text-[#7b8798]">This interactive preview uses sample data.</p>
    </section>
  );
}

function collapsedSummary(tool: ToolId, timer: string, balance: string, time: string) {
  switch (tool) {
    case "calendar": return "Next: Product review at 10:30";
    case "todo": return "2 tasks left for today";
    case "meeting": return "Product sync in 12 minutes";
    case "clock": return "7:00 AM alarm; now " + time;
    case "pomodoro": return timer + " focus session";
    case "media": return "Midnight City by M83";
    case "finance": return balance + " available";
    case "calculator": return "Quick calculations";
    case "gym": return "Upper body, set 3 of 4";
  }
}

function ToolSurface({
  activeTool, now, stopwatchMs, stopwatchRunning, setStopwatchMs, setStopwatchRunning,
  pomodoroSeconds, timerRunning, setTimerRunning, setPomodoroSeconds,
  completedTasks, setCompletedTasks, balance, setBalance, calculatorValue, setCalculatorValue,
  completedSets, setCompletedSets, mediaPlaying, setMediaPlaying, joinedMeeting, setJoinedMeeting,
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
  joinedMeeting: boolean;
  setJoinedMeeting: (joined: boolean) => void;
}) {
  const currentTime = now?.toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit" }) ?? "9:41 AM";
  const monthTitle = now?.toLocaleDateString("en-PH", { month: "long", year: "numeric" }) ?? "This month";
  const daysInMonth = now ? new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() : 31;
  const monthOffset = now ? (new Date(now.getFullYear(), now.getMonth(), 1).getDay() + 6) % 7 : 0;
  const calendarCells = Array.from({ length: 42 }, (_, index) => {
    const day = index - monthOffset + 1;
    return day > 0 && day <= daysInMonth ? day : null;
  });
  const stopwatchText = Math.floor(stopwatchMs / 60_000).toString().padStart(2, "0") + ":" + Math.floor((stopwatchMs % 60_000) / 1000).toString().padStart(2, "0") + "." + Math.floor((stopwatchMs % 1000) / 10).toString().padStart(2, "0");
  const money = (value: number) => "₱" + value.toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const actionClass = "inline-flex items-center justify-center gap-1.5 rounded-[9px] bg-[#c8f36a] px-3 py-2 text-[10px] font-semibold text-[#17202b] outline-none transition hover:bg-[#d5fb81] focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#151922]";

  if (activeTool === "calendar") return (
    <div className="grid h-full gap-4 md:grid-cols-[.82fr_1fr]">
      <div className="rounded-[15px] border border-white/[.08] bg-white/[.035] p-4">
        <p className="text-[10px] text-white/45">{now?.toLocaleDateString("en-PH", { weekday: "long", month: "long", day: "numeric" }) ?? "Today"}</p><p className="mt-1 text-[21px] font-semibold tracking-[-.04em]">Today</p>
        <div className="mt-4 flex items-center justify-between text-[9px] text-white/45"><span>{monthTitle}</span><span>‹ &nbsp; ›</span></div>
        <div className="mt-2 grid grid-cols-7 gap-1 text-center text-[9px] text-white/45">{["M","T","W","T","F","S","S"].map((day, i) => <span key={i}>{day}</span>)}</div>
        <div className="mt-1 grid grid-cols-7 gap-1 text-center text-[9px]">{calendarCells.map((day, i) => <span key={i} className={"grid aspect-square place-items-center rounded-full " + (day === (now?.getDate() ?? 1) ? "bg-[#c8f36a] font-semibold text-[#17202b]" : day ? "text-white/75" : "text-transparent")}>{day ?? ""}</span>)}</div>
      </div>
      <div className="flex flex-col justify-center gap-2.5">
        <p className="mb-1 text-[10px] font-medium text-white/45">UP NEXT</p>
        <div className="calendar-event-enter rounded-[13px] border border-white/[.09] bg-white/[.045] p-3.5">
          <div className="flex items-start gap-3"><span className="mt-1 h-8 w-[3px] rounded-full bg-[#315deb]" /><div><p className="text-[12px] font-semibold">Product review</p><p className="mt-1 text-[10px] text-white/50">10:30 – 11:15, Design room</p><p className="mt-2 text-[10px] text-white/70">Mia, Daniel, and 3 others</p></div></div>
        </div>
        <div className="flex items-center gap-2 text-[10px] text-white/55"><Check className="size-3.5 text-[#c8f36a]" /> 2 tasks planned after lunch</div>
      </div>
    </div>
  );

  if (activeTool === "todo") return (
    <div className="mx-auto max-w-[520px]">
      <p className="text-[10px] text-white/45">MONDAY, MAY 18</p><div className="mt-1 flex items-end justify-between"><h3 className="text-[21px] font-semibold tracking-[-.04em]">Today’s list</h3><span className="text-[10px] text-white/45">{completedTasks.filter(Boolean).length} of 3 done</span></div>
      <div className="mt-4 divide-y divide-white/[.08] rounded-[14px] border border-white/[.08] bg-white/[.025] px-3">
        {["Review the product brief", "Send notes to Mia", "Plan tomorrow’s session"].map((task, i) => <label key={task} className="flex cursor-pointer items-center gap-3 py-3.5 text-[11px]">
          <input type="checkbox" checked={completedTasks[i]} onChange={() => setCompletedTasks(completedTasks.map((value, index) => index === i ? !value : value))} className="size-4 accent-[#c8f36a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c8f36a]" />
          <span className={completedTasks[i] ? "text-white/45 line-through" : "text-white/90"}>{task}</span>
        </label>)}
      </div>
      <p className="mt-3 text-[10px] text-white/45">Your tasks stay on this device.</p>
    </div>
  );

  if (activeTool === "meeting") return (
    <div className="mx-auto flex h-full max-w-[520px] flex-col justify-center">
      <p className="text-[10px] text-white/45">COMING UP AT 10:30 AM</p><div className="mt-2 rounded-[16px] border border-white/[.08] bg-white/[.035] p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="text-[17px] font-semibold tracking-[-.025em]">Product sync</h3><p className="mt-1 text-[10px] text-white/50">Design room, 30 minutes</p></div><div className="flex -space-x-2" aria-label="Four attendees"><span className="grid size-7 place-items-center rounded-full border-2 border-[#20242c] bg-[#5573bd] text-[9px]">ML</span><span className="grid size-7 place-items-center rounded-full border-2 border-[#20242c] bg-[#b06d4d] text-[9px]">DK</span><span className="grid size-7 place-items-center rounded-full border-2 border-[#20242c] bg-[#718951] text-[9px]">+2</span></div></div>
        <div className="mt-5 flex items-center justify-between gap-3 border-t border-white/[.08] pt-4"><span className="text-[10px] text-white/55">Agenda and notes are ready</span><button type="button" onClick={() => setJoinedMeeting(!joinedMeeting)} className={actionClass}>{joinedMeeting ? "Joined" : "Join meeting"}{joinedMeeting && <Check className="size-3" />}</button></div>
      </div>
    </div>
  );

  if (activeTool === "clock") return (
    <div className="grid h-full gap-4 md:grid-cols-[1fr_1fr]">
      <div className="flex flex-col justify-center rounded-[15px] border border-white/[.08] bg-white/[.035] p-4 sm:p-5"><p className="text-[10px] text-white/45">LOCAL TIME</p><p className="mt-2 text-[clamp(2rem,6vw,3.5rem)] font-light leading-none tracking-[-.06em]">{currentTime}</p><p className="mt-3 text-[10px] text-white/50">{now?.toLocaleDateString("en-PH", { weekday: "long", month: "long", day: "numeric" }) ?? "Today"}</p></div>
      <div className="flex flex-col justify-center gap-2.5"><div className="rounded-[13px] border border-white/[.08] bg-white/[.035] p-3.5"><div className="flex items-center gap-2 text-[10px] text-white/50"><AlarmClock className="size-3.5 text-[#c8f36a]" /> NEXT ALARM</div><p className="mt-2 text-[17px] font-semibold">7:00 AM <span className="text-[10px] font-normal text-white/50">Weekdays</span></p></div><div className="flex items-center justify-between rounded-[13px] border border-white/[.08] bg-white/[.035] p-3.5"><div><p className="text-[10px] text-white/45">STOPWATCH</p><p aria-live="off" className="mt-1 text-[15px] font-medium tabular-nums">{stopwatchText}</p></div><div className="flex gap-1"><button type="button" aria-label={stopwatchRunning ? "Pause stopwatch" : "Start stopwatch"} onClick={() => setStopwatchRunning(!stopwatchRunning)} className="grid size-8 place-items-center rounded-full bg-white/[.08] text-white/70 outline-none hover:bg-white/[.14] focus-visible:ring-2 focus-visible:ring-[#c8f36a]">{stopwatchRunning ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}</button><button type="button" aria-label="Reset stopwatch" onClick={() => { setStopwatchMs(0); setStopwatchRunning(false); }} className="grid size-8 place-items-center rounded-full bg-white/[.08] text-white/70 outline-none hover:bg-white/[.14] focus-visible:ring-2 focus-visible:ring-[#c8f36a]"><RotateCcw className="size-3.5" /></button></div></div></div>
    </div>
  );

  if (activeTool === "pomodoro") return (
    <div className="flex h-full flex-col items-center justify-center text-center">
      <p className="text-[10px] font-medium text-white/45">FOCUS SESSION</p>
      <p aria-live="off" className="mt-2 text-[clamp(3rem,8vw,4.8rem)] font-light leading-none tracking-[-.07em] tabular-nums">{timerText(pomodoroSeconds)}</p>
      <div className="mt-4 flex items-center gap-2"><button type="button" onClick={() => setTimerRunning(!timerRunning)} className={actionClass}>{timerRunning ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}{timerRunning ? "Pause" : pomodoroSeconds === 0 ? "Finished" : "Start focus"}</button><button type="button" aria-label="Reset focus timer" onClick={() => { setPomodoroSeconds(25 * 60); setTimerRunning(false); }} className="grid size-9 place-items-center rounded-[9px] bg-white/[.09] text-white/75 outline-none hover:bg-white/[.15] focus-visible:ring-2 focus-visible:ring-[#c8f36a]"><RotateCcw className="size-3.5" /></button></div>
      <p className="mt-3 text-[10px] text-white/45">25 minutes focus, 5 minute break</p>
    </div>
  );

  if (activeTool === "media") return (
    <div className="mx-auto flex h-full max-w-[510px] items-center gap-4 sm:gap-6">
      <div className="grid size-20 shrink-0 place-items-center rounded-[16px] bg-[#315deb] text-white sm:size-24"><AudioLines className="size-8" /></div>
      <div className="min-w-0 flex-1"><p className="text-[10px] text-white/45">NOW PLAYING</p><h3 className="mt-1 truncate text-[16px] font-semibold">Midnight City</h3><p className="mt-1 text-[11px] text-white/55">M83, Hurry Up, We’re Dreaming</p><div className="mt-4 flex items-center gap-3"><button type="button" aria-label="Previous track" disabled className="text-white/30 disabled:cursor-not-allowed"><SkipBack className="size-4" /></button><button type="button" aria-label={mediaPlaying ? "Pause track" : "Play track"} onClick={() => setMediaPlaying(!mediaPlaying)} className="grid size-8 place-items-center rounded-full bg-[#c8f36a] text-[#17202b] outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#151922]"><span>{mediaPlaying ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}</span></button><button type="button" aria-label="Next track" disabled className="text-white/30 disabled:cursor-not-allowed"><SkipForward className="size-4" /></button><Waveform playing={mediaPlaying} /></div></div>
    </div>
  );

  if (activeTool === "finance") return (
    <div className="grid h-full gap-4 md:grid-cols-[1fr_1.05fr]">
      <div className="flex flex-col justify-center"><p className="text-[10px] text-white/45">Sample balance</p><p aria-live="polite" key={balance.toFixed(2)} className="finance-number-enter mt-2 text-[clamp(2rem,6vw,3rem)] font-medium leading-none tracking-[-.055em]">{money(balance)}</p><p className="mt-3 flex items-center gap-1 text-[10px] text-[#c8f36a]"><ArrowDownLeft className="size-3" /> 8.4% this month</p><button type="button" onClick={() => setBalance((amount) => amount - 120)} className={"mt-4 w-fit " + actionClass}><Plus className="size-3.5" />Add ₱120 expense</button></div>
      <div className="flex flex-col justify-center rounded-[14px] border border-white/[.08] bg-white/[.035] p-3.5"><div className="flex items-center justify-between"><p className="text-[10px] text-white/50">RECENT ACTIVITY</p><span className="text-[9px] text-white/40">Today</span></div>{[["Groceries", "−₱840"], ["Coffee", "−₱185"], ["Transport", "−₱96"]].map(([label, amount]) => <div key={label} className="flex items-center justify-between border-b border-white/[.07] py-2.5 last:border-0"><span className="text-[10px] text-white/80">{label}</span><span className="text-[10px] tabular-nums text-white/60">{amount}</span></div>)}</div>
    </div>
  );

  if (activeTool === "calculator") return (
    <div className="mx-auto grid h-full max-w-[420px] grid-cols-[1fr_1.2fr] items-center gap-4 sm:gap-8">
      <div className="text-right"><p className="text-[10px] text-white/45">QUICK CALCULATION</p><p aria-live="polite" className="mt-2 truncate text-[clamp(2rem,6vw,3.2rem)] font-light tabular-nums">{calculatorValue}</p><p className="mt-1 text-[10px] text-white/40">1,248 × 2</p></div>
      <div className="grid grid-cols-3 gap-1.5">{["7","8","9","4","5","6","1","2","3","C","0","× 2"].map((key) => <button key={key} type="button" onClick={() => setCalculatorValue(key === "C" ? "0" : key === "× 2" ? (parseInt(calculatorValue.replaceAll(",", ""), 10) * 2).toLocaleString("en-PH") : (calculatorValue === "1,248" || calculatorValue === "0" ? key : calculatorValue + key))} className="grid h-8 place-items-center rounded-[8px] bg-white/[.07] text-[10px] text-white/85 outline-none hover:bg-white/[.14] focus-visible:ring-2 focus-visible:ring-[#c8f36a]">{key}</button>)}</div>
    </div>
  );

  if (activeTool === "gym") return (
    <div className="mx-auto grid h-full max-w-[510px] items-center gap-4 sm:grid-cols-[1fr_.8fr]">
      <div><p className="text-[10px] text-white/45">TODAY’S SESSION</p><h3 className="mt-1 text-[20px] font-semibold tracking-[-.035em]">Upper body</h3><p className="mt-1 text-[10px] text-white/50">Strength, 35 min</p><button type="button" onClick={() => setCompletedSets(completedSets >= 4 ? 0 : completedSets + 1)} className={"mt-4 " + actionClass}>{completedSets >= 4 ? "Start over" : "Complete set " + (completedSets + 1)}</button></div>
      <div className="rounded-[14px] border border-white/[.08] bg-white/[.035] p-4"><div className="flex items-center justify-between"><p className="text-[10px] text-white/50">Dumbbell press</p><span className="text-[10px] text-[#c8f36a]">{completedSets}/4 sets</span></div><div className="mt-4 flex gap-2">{[0,1,2,3].map((set) => <span key={set} className={"h-2 flex-1 rounded-full " + (set < completedSets ? "bg-[#c8f36a]" : "bg-white/[.12]")} />)}</div><p className="mt-3 text-[10px] text-white/65">10 reps , 18 kg</p></div>
    </div>
  );

  return (
    <div className="mx-auto flex h-full max-w-[480px] flex-col justify-center">
      <p className="text-[10px] text-white/45">TODAY AT A GLANCE</p><h3 className="mt-1 text-[20px] font-semibold tracking-[-.035em]">Your calendar is clear.</h3><p className="mt-2 text-[11px] text-white/55">Add an event to see it here.</p>
    </div>
  );
}

function Waveform({ playing }: { playing: boolean }) {
  return <span aria-label={playing ? "Audio is playing" : "Audio is paused"} className="ml-2 flex h-6 items-center gap-[3px]">
    {[7, 13, 19, 11, 16, 8, 15, 10, 18, 6].map((height, i) => <span key={i} className={"w-[2px] rounded-full bg-[#c8f36a] " + (playing ? "media-wave" : "")} style={{ height, animationDelay: (i * 65) + "ms" }} />)}
  </span>;
}

function WindowsLogo() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[18px]" fill="currentColor"><path d="M2 4.9 10 3.8v7.3H2V4.9Zm9.2-1.3L22 2v9.1H11.2V3.6ZM2 12.3h8v7.4L2 18.6v-6.3Zm9.2 0H22v9.1l-10.8-1.5v-7.6Z" /></svg>;
}

function FolderGlyph() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="none"><path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-10Z" stroke="currentColor" strokeWidth="1.7" /><path d="M3.8 10h16" stroke="currentColor" strokeWidth="1.5" /></svg>;
}
