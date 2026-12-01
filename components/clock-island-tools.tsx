"use client";

import { useCallback, useEffect, useRef, useState, type Dispatch, type FormEvent, type MutableRefObject, type SetStateAction } from "react";
import { AlarmClock, BellRing, Globe2, Pause, Pencil, Play, Plus, RotateCcw, Trash2, Watch } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { POMODORO_ALARM_SOUNDS, type PomodoroAlarmSound } from "@/lib/fudge-settings";
import { playSlider } from "@/lib/uiSound";

type ClockTab = "alarms" | "world" | "timer" | "stopwatch";
type ClockAlarm = { id: string; time: string; enabled: boolean; days: number[] };
type UpcomingAlarm = { id: string; time: string; minutes: number };
const ALARMS_KEY = "fudge-clock-alarms";
const ZONES_KEY = "fudge-clock-zones";
const ZONES = [
  ["Asia/Manila", "Manila"], ["America/New_York", "New York"], ["Europe/London", "London"],
  ["Asia/Tokyo", "Tokyo"], ["Australia/Sydney", "Sydney"], ["Asia/Singapore", "Singapore"], ["Europe/Paris", "Paris"],
] as const;
const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

export function ClockIslandTools({ now, alarmSound, alarmVolume, uiSoundVolume, alarmSounding, onAlarmSounding, onUpcomingAlarm, stopAlarmRef }: { now: Date; alarmSound: PomodoroAlarmSound; alarmVolume: number; uiSoundVolume: number; alarmSounding: boolean; onAlarmSounding: Dispatch<SetStateAction<boolean>>; onUpcomingAlarm: (alarm: UpcomingAlarm | null) => void; stopAlarmRef: MutableRefObject<(() => void) | null> }) {
  const [tab, setTab] = useState<ClockTab>("alarms");
  const [alarms, setAlarms] = useState<ClockAlarm[]>([]);
  const [timeZones, setTimeZones] = useState<string[]>(["Asia/Manila", "America/New_York", "Europe/London", "Asia/Tokyo"]);
  const [loaded, setLoaded] = useState(false);
  const [alarmHour, setAlarmHour] = useState(7);
  const [alarmMinute, setAlarmMinute] = useState(0);
  const [alarmPeriod, setAlarmPeriod] = useState<"AM" | "PM">("AM");
  const [alarmDays, setAlarmDays] = useState<number[]>([]);
  const [editingAlarmId, setEditingAlarmId] = useState<string | null>(null);
  const [newZone, setNewZone] = useState("");
  const [timerHours, setTimerHours] = useState(0);
  const [timerMinutes, setTimerMinutes] = useState(5);
  const [timerSecondsInput, setTimerSecondsInput] = useState(0);
  const [timerRemaining, setTimerRemaining] = useState(300);
  const [timerRunning, setTimerRunning] = useState(false);
  const [stopwatchElapsed, setStopwatchElapsed] = useState(0);
  const [stopwatchRunning, setStopwatchRunning] = useState(false);
  const [laps, setLaps] = useState<number[]>([]);
  const alarmRef = useRef<HTMLAudioElement | null>(null);
  const alarmTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastAlarmRef = useRef("");
  const stopAlarm = useCallback(() => {
    if (alarmTimeoutRef.current) clearTimeout(alarmTimeoutRef.current);
    alarmTimeoutRef.current = null;
    if (alarmRef.current) {
      alarmRef.current.pause();
      alarmRef.current.loop = false;
      alarmRef.current.currentTime = 0;
    }
    onAlarmSounding(false);
  }, [onAlarmSounding]);

  useEffect(() => {
    try {
      const storedAlarms: unknown = JSON.parse(localStorage.getItem(ALARMS_KEY) || "[]");
      if (Array.isArray(storedAlarms)) {
        const validAlarms = storedAlarms.filter((item): item is Omit<ClockAlarm, "days"> & { days?: unknown } => item && typeof item.id === "string" && typeof item.time === "string" && typeof item.enabled === "boolean");
        setAlarms(validAlarms.map((item) => ({ ...item, days: Array.isArray(item.days) ? [...new Set(item.days.filter((day): day is number => Number.isInteger(day) && day >= 0 && day <= 6))] : [0, 1, 2, 3, 4, 5, 6] })));
      }
      const storedZones: unknown = JSON.parse(localStorage.getItem(ZONES_KEY) || "null");
      if (Array.isArray(storedZones)) setTimeZones([...new Set(storedZones.filter((zone): zone is string => typeof zone === "string" && isValidZone(zone)))]);
    } catch { /* Keep the built-in clocks when storage is unavailable. */ }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(ALARMS_KEY, JSON.stringify(alarms));
      localStorage.setItem(ZONES_KEY, JSON.stringify(timeZones));
    } catch { /* Keep the clock usable for this session. */ }
  }, [alarms, loaded, timeZones]);

  useEffect(() => {
    if (now.getSeconds() !== 0) return;
    const currentTime = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    const due = alarms.filter((alarm) => alarm.enabled && alarm.days.includes(now.getDay()) && alarm.time === currentTime && lastAlarmRef.current !== `${now.toDateString()}-${alarm.id}`);
    if (!due.length) return;
    lastAlarmRef.current = `${now.toDateString()}-${due[due.length - 1].id}`;
    playAlarm(alarmRef, alarmTimeoutRef, alarmSound, alarmVolume, stopAlarm, onAlarmSounding);
  }, [alarmSound, alarmVolume, alarms, now, stopAlarm]);

  useEffect(() => {
    let upcoming: { alarm: ClockAlarm; at: Date } | null = null;
    for (const alarm of alarms) {
      if (!alarm.enabled) continue;
      const [hour, minute] = alarm.time.split(":").map(Number);
      for (let offset = 0; offset <= 7; offset += 1) {
        const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, hour, minute, 0, 0);
        if (!alarm.days.includes(at.getDay()) || at <= now) continue;
        if (!upcoming || at < upcoming.at) upcoming = { alarm, at };
      }
    }
    const milliseconds = upcoming ? upcoming.at.getTime() - now.getTime() : Infinity;
    onUpcomingAlarm(milliseconds <= 15 * 60 * 1000 && upcoming
      ? { id: upcoming.alarm.id, time: formatAlarm(upcoming.alarm.time), minutes: Math.ceil(milliseconds / 60000) }
      : null);
  }, [alarms, now, onUpcomingAlarm]);

  useEffect(() => {
    if (!timerRunning) return;
    const interval = window.setInterval(() => setTimerRemaining((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearInterval(interval);
  }, [timerRunning]);

  useEffect(() => {
    if (!timerRunning || timerRemaining !== 0) return;
    setTimerRunning(false);
    playAlarm(alarmRef, alarmTimeoutRef, alarmSound, alarmVolume, stopAlarm, onAlarmSounding);
  }, [alarmSound, alarmVolume, stopAlarm, timerRemaining, timerRunning]);

  useEffect(() => {
    if (!stopwatchRunning) return;
    const interval = window.setInterval(() => setStopwatchElapsed((value) => value + 1), 1000);
    return () => window.clearInterval(interval);
  }, [stopwatchRunning]);

  useEffect(() => () => {
    if (alarmTimeoutRef.current) clearTimeout(alarmTimeoutRef.current);
    alarmRef.current?.pause();
  }, []);

  useEffect(() => {
    stopAlarmRef.current = stopAlarm;
    return () => { if (stopAlarmRef.current === stopAlarm) stopAlarmRef.current = null; };
  }, [stopAlarm, stopAlarmRef]);

  const tabs = [
    { id: "alarms" as const, label: "Alarms", icon: AlarmClock }, { id: "world" as const, label: "World clock", icon: Globe2 },
    { id: "timer" as const, label: "Timer", icon: RotateCcw }, { id: "stopwatch" as const, label: "Stopwatch", icon: Watch },
  ];
  const addAlarm = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const hour24 = (alarmHour % 12) + (alarmPeriod === "PM" ? 12 : 0);
    const time = `${String(hour24).padStart(2, "0")}:${String(alarmMinute).padStart(2, "0")}`;
    if (editingAlarmId) {
      setAlarms((value) => value.map((alarm) => alarm.id === editingAlarmId ? { ...alarm, time, days: [...alarmDays] } : alarm).sort((a, b) => a.time.localeCompare(b.time)));
      setEditingAlarmId(null);
    } else {
      setAlarms((value) => [...value, { id: crypto.randomUUID(), time, enabled: true, days: [...alarmDays] }].sort((a, b) => a.time.localeCompare(b.time)));
    }
    setAlarmDays([]);
  };
  const editAlarm = (alarm: ClockAlarm) => {
    const [hour24, minute] = alarm.time.split(":").map(Number);
    setAlarmHour(hour24 % 12 || 12);
    setAlarmMinute(minute);
    setAlarmPeriod(hour24 >= 12 ? "PM" : "AM");
    setAlarmDays([...alarm.days]);
    setEditingAlarmId(alarm.id);
  };
  const cancelEdit = () => { setEditingAlarmId(null); setAlarmDays([]); };
  const setTimerInput = (hours: number, minutes: number, seconds: number) => {
    const nextHours = Math.min(59, Math.max(0, hours));
    const nextMinutes = Math.min(59, Math.max(0, minutes));
    const nextSeconds = Math.min(50, Math.max(0, seconds));
    setTimerHours(nextHours);
    setTimerMinutes(nextMinutes);
    setTimerSecondsInput(nextSeconds);
    setTimerRemaining(nextHours * 3600 + nextMinutes * 60 + nextSeconds);
  };
  const timerTotal = timerHours * 3600 + timerMinutes * 60 + timerSecondsInput;

  return <div className="clock-tools flex h-full w-full flex-col px-5 py-3 text-white">
    <nav aria-label="Clock tools" className="flex shrink-0 items-center gap-1 border-b border-white/[0.08] pb-2">
      {tabs.map(({ id, label, icon: Icon }) => <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)} className={cn("flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[10px] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/60", tab === id ? "bg-white text-black" : "text-white/48 hover:bg-white/[0.07] hover:text-white")}><Icon aria-hidden="true" className="size-3.5" />{label}</button>)}
      <time className="ml-auto font-mono text-[11px] tabular-nums text-white/48">{now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</time>
    </nav>
    {alarmSounding && <div role="alert" className="mt-2 flex shrink-0 items-center justify-between rounded-md border border-white/[0.12] bg-white/[0.045] px-3 py-1.5"><span className="flex items-center gap-2 text-[9px] text-white/75"><BellRing aria-hidden="true" className="alarm-ring size-3.5 text-white/55" />Alarm is sounding</span><Button type="button" size="xs" onClick={stopAlarm} className="h-6 rounded-md bg-white px-2.5 text-[9px] font-medium text-black shadow-none hover:bg-white/85">Stop alarm</Button></div>}

    {tab === "alarms" && <div className="flex min-h-0 flex-1 flex-col pt-3">
      <form onSubmit={addAlarm} className="shrink-0">
        <div className="flex items-center justify-between gap-3">
          <span aria-live="polite" className="font-mono text-[20px] font-light tabular-nums text-white">{String(alarmHour).padStart(2, "0")}:{String(alarmMinute).padStart(2, "0")} <span className="font-sans text-[10px] text-white/45">{alarmPeriod}</span></span>
          <div role="group" aria-label="AM or PM" className="flex rounded-md border border-white/[0.12] p-0.5">{(["AM", "PM"] as const).map((period) => <button key={period} type="button" aria-pressed={alarmPeriod === period} onClick={() => setAlarmPeriod(period)} className={cn("h-6 rounded px-2 text-[9px] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/60", alarmPeriod === period ? "bg-white text-black" : "text-white/45 hover:text-white")}>{period}</button>)}</div>
          {editingAlarmId && <Button type="button" size="sm" variant="ghost" onClick={cancelEdit} className="h-8 px-2 text-[9px] text-white/50">Cancel</Button>}
          <Button type="submit" size="sm" aria-label={editingAlarmId ? "Save alarm" : "Add alarm"} disabled={!alarmDays.length} className="h-8 gap-1.5 bg-white px-2.5 text-[10px] text-black shadow-none hover:bg-white/85">{editingAlarmId ? "Save" : <><Plus className="size-3" />Add</>}</Button>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-4">
          <label className="min-w-0"><span className="flex justify-between text-[8px] text-white/35"><span>Hour</span><output className="font-mono tabular-nums text-white/70">{String(alarmHour).padStart(2, "0")}</output></span><input aria-label="Alarm hour" type="range" min={1} max={12} step={1} value={alarmHour} onChange={(event) => { const value = Number(event.currentTarget.value); playSlider(value, uiSoundVolume); setAlarmHour(value); }} className="mt-1 h-1 w-full cursor-pointer appearance-none rounded-full bg-white/15 accent-white" /></label>
          <label className="min-w-0"><span className="flex justify-between text-[8px] text-white/35"><span>Minute</span><output className="font-mono tabular-nums text-white/70">{String(alarmMinute).padStart(2, "0")}</output></span><input aria-label="Alarm minute" type="range" min={0} max={59} step={1} value={alarmMinute} onChange={(event) => { const value = Number(event.currentTarget.value); playSlider(value, uiSoundVolume); setAlarmMinute(value); }} className="mt-1 h-1 w-full cursor-pointer appearance-none rounded-full bg-white/15 accent-white" /></label>
        </div>
        <div className="mt-2 flex items-center gap-1.5"><span className="mr-1 text-[9px] text-white/35">Repeat</span>{WEEKDAYS.map((day, index) => <button key={day} type="button" aria-label={`Repeat on ${["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][index]}`} aria-pressed={alarmDays.includes(index)} onClick={() => setAlarmDays((value) => value.includes(index) ? value.filter((item) => item !== index) : [...value, index].sort())} className={cn("grid size-6 place-items-center rounded-full text-[7px] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/60", alarmDays.includes(index) ? "bg-white text-black" : "bg-white/[0.06] text-white/45 hover:bg-white/[0.12] hover:text-white")}>{day}</button>)}<span className="ml-1 text-[8px] text-white/30">Choose days</span></div>
      </form>
      <ul className="mt-2 min-h-0 flex-1 divide-y divide-white/[0.07] overflow-y-auto">
        {alarms.map((alarm) => <li key={alarm.id} className="flex items-center gap-3 py-2">
          <time className={cn("w-[76px] font-mono text-[17px] font-light tabular-nums", alarm.enabled ? "text-white" : "text-white/30")}>{formatAlarm(alarm.time)}</time>
          <span className={cn("min-w-0 flex-1 truncate text-[8px]", alarm.enabled ? "text-white/35" : "text-white/25")}>{formatAlarmDays(alarm.days)}</span>
          <button type="button" aria-label={`Edit alarm at ${formatAlarm(alarm.time)}`} onClick={() => editAlarm(alarm)} className="grid size-7 place-items-center text-white/30 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/60"><Pencil className="size-3" /></button>
          <button type="button" role="switch" aria-checked={alarm.enabled} aria-label={`${alarm.enabled ? "Disable" : "Enable"} alarm at ${formatAlarm(alarm.time)}`} onClick={() => setAlarms((value) => value.map((item) => item.id === alarm.id ? { ...item, enabled: !item.enabled } : item))} className={cn("relative h-[18px] w-8 rounded-full transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/70", alarm.enabled ? "bg-white" : "bg-white/20")}><span className={cn("absolute top-[2px] size-[14px] rounded-full transition-[left,background-color]", alarm.enabled ? "left-[16px] bg-black" : "left-[2px] bg-white/70")} /></button>
          <button type="button" aria-label={`Delete alarm at ${formatAlarm(alarm.time)}`} onClick={() => setAlarms((value) => value.filter((item) => item.id !== alarm.id))} className="grid size-7 place-items-center text-white/30 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/60"><Trash2 className="size-3" /></button>
        </li>)}
        {alarms.length === 0 && <li className="py-7 text-center text-[10px] text-white/35">No alarms yet. Add one above.</li>}
      </ul>
    </div>}

    {tab === "world" && <div className="flex min-h-0 flex-1 flex-col pt-3">
      <div className="mb-2 flex items-center justify-between"><p className="text-[10px] text-white/38">Time across your cities</p><div className="flex items-center gap-1.5"><select aria-label="Choose a city" value={newZone} onChange={(event) => setNewZone(event.target.value)} className="h-7 max-w-[135px] rounded-md border border-white/15 bg-[#101010] px-2 text-[9px] text-white/75 outline-none focus:border-white/45"><option value="">Add city…</option>{ZONES.filter(([zone]) => !timeZones.includes(zone)).map(([zone, city]) => <option key={zone} value={zone}>{city}</option>)}</select><Button type="button" size="icon-xs" variant="ghost" aria-label="Add city" disabled={!newZone} onClick={() => { if (newZone) setTimeZones((value) => [...value, newZone]); setNewZone(""); }} className="size-7 text-white/55"><Plus /></Button></div></div>
      <ul className="min-h-0 flex-1 divide-y divide-white/[0.07] overflow-y-auto">{timeZones.map((zone) => <li key={zone} className="flex items-center gap-3 py-2"><span className="min-w-0 flex-1"><span className="block truncate text-[10px] text-white/70">{cityName(zone)}</span><span className="block text-[8px] text-white/32">{utcOffset(zone, now)}</span></span><time className="font-mono text-[19px] font-light tabular-nums">{now.toLocaleTimeString([], { timeZone: zone, hour: "2-digit", minute: "2-digit", hour12: false })}</time>{timeZones.length > 1 && <Button type="button" size="icon-xs" variant="ghost" aria-label={`Remove ${cityName(zone)}`} onClick={() => setTimeZones((value) => value.filter((item) => item !== zone))} className="size-6 text-white/30 hover:text-white"><Trash2 /></Button>}</li>)}</ul>
    </div>}

    {tab === "timer" && <div className="flex min-h-0 flex-1 flex-col justify-center pt-2">
      <div className="flex items-center justify-between gap-4"><div><p className="text-[9px] text-white/38">{timerRunning ? "Counting down" : "Timer"}</p><p className="mt-1 font-mono text-[36px] font-light leading-none tabular-nums">{formatDuration(timerRemaining)}</p></div>
        <div className="flex shrink-0 gap-1.5"><Button type="button" size="sm" onClick={() => { if (timerRunning) setTimerRunning(false); else { if (timerRemaining === 0) setTimerRemaining(timerTotal); setTimerRunning(true); } }} disabled={!timerRunning && timerRemaining <= 0 && timerTotal <= 0} className="h-8 min-w-[88px] gap-1.5 bg-white text-[10px] text-black shadow-none hover:bg-white/85">{timerRunning ? <><Pause className="size-3" />Pause</> : <><Play className="size-3" />{timerRemaining > 0 && timerRemaining !== timerTotal ? "Resume" : "Start"}</>}</Button><Button type="button" size="icon-sm" variant="ghost" aria-label="Reset timer" onClick={() => { setTimerRunning(false); setTimerRemaining(timerTotal); }} className="size-8 text-white/50 hover:text-white"><RotateCcw /></Button></div>
      </div>
      <div className="mt-5 grid grid-cols-3 gap-5">
        {([["Hours", timerHours, 59, (value: number) => setTimerInput(value, timerMinutes, timerSecondsInput)], ["Minutes", timerMinutes, 59, (value: number) => setTimerInput(timerHours, value, timerSecondsInput)], ["Seconds", timerSecondsInput, 50, (value: number) => setTimerInput(timerHours, timerMinutes, value)]] as const).map(([label, value, max, onChange]) => <label key={label} className="min-w-0"><span className="flex items-baseline justify-between text-[9px] text-white/42"><span>{label}</span><output className="font-mono text-[12px] tabular-nums text-white/80">{String(value).padStart(2, "0")}</output></span><input aria-label={`Timer ${label.toLowerCase()}`} type="range" min={0} max={max} step={1} value={value} disabled={timerRunning} onChange={(event) => { const next = Number(event.currentTarget.value); playSlider(next, uiSoundVolume); onChange(next); }} className="mt-2 h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/15 accent-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/60 disabled:cursor-not-allowed disabled:opacity-35" /><span className="mt-1 flex justify-between font-mono text-[8px] tabular-nums text-white/25"><span>00</span><span>{String(max).padStart(2, "0")}</span></span></label>)}
      </div>
    </div>}

    {tab === "stopwatch" && <div className="flex min-h-0 flex-1 flex-col pt-2">
      <div className="flex shrink-0 items-center justify-between gap-4">
        <div><p className="text-[9px] text-white/38">{stopwatchRunning ? "Stopwatch running" : "Stopwatch"}</p><p className="mt-1 font-mono text-[38px] font-light leading-none tabular-nums">{formatDuration(stopwatchElapsed)}</p></div>
        <div className="flex shrink-0 flex-col gap-1.5"><Button type="button" size="sm" onClick={() => setStopwatchRunning((value) => !value)} className="h-8 min-w-[88px] gap-1.5 bg-white text-[10px] text-black shadow-none hover:bg-white/85">{stopwatchRunning ? <><Pause className="size-3" />Pause</> : <><Play className="size-3" />Start</>}</Button><div className="flex gap-1"><Button type="button" size="xs" variant="ghost" disabled={!stopwatchElapsed} onClick={() => setLaps((value) => [stopwatchElapsed, ...value])} className="h-7 flex-1 text-[9px] text-white/45">Lap</Button><Button type="button" size="icon-xs" variant="ghost" aria-label="Reset stopwatch" onClick={() => { setStopwatchRunning(false); setStopwatchElapsed(0); setLaps([]); }} className="size-7 text-white/45"><RotateCcw /></Button></div></div>
      </div>
      <div className="mt-3 flex min-h-0 flex-1 flex-col border-t border-white/[0.08] pt-2">
        <div className="mb-1 flex justify-between text-[8px] text-white/30"><span>{laps.length ? `${laps.length} lap${laps.length === 1 ? "" : "s"}` : "Lap times"}</span><span>Split <span className="ml-5">Total</span></span></div>
        <ol aria-label="Stopwatch laps" className="scrollable-div min-h-0 flex-1 divide-y divide-white/[0.06] overflow-y-auto">
          {laps.map((total, index) => {
            const previousTotal = laps[index + 1] ?? 0;
            return <li key={`${total}-${index}`} className="flex items-center justify-between py-1.5 text-[9px] text-white/60"><span className="text-white/40">Lap {laps.length - index}</span><span className="flex gap-5 font-mono tabular-nums"><span>{formatDuration(total - previousTotal)}</span><span className="w-[58px] text-right text-white/80">{formatDuration(total)}</span></span></li>;
          })}
          {laps.length === 0 && <li className="py-3 text-center text-[9px] text-white/30">Start the stopwatch and tap Lap to record a split.</li>}
        </ol>
      </div>
    </div>}
  </div>;
}

function playAlarm(ref: MutableRefObject<HTMLAudioElement | null>, timeoutRef: MutableRefObject<ReturnType<typeof setTimeout> | null>, sound: PomodoroAlarmSound, volume: number, stopAlarm: () => void, onSounding: Dispatch<SetStateAction<boolean>>) {
  if (timeoutRef.current) clearTimeout(timeoutRef.current);
  const audio = ref.current ?? new Audio();
  ref.current = audio;
  audio.src = POMODORO_ALARM_SOUNDS[sound].src;
  audio.volume = volume / 100;
  audio.currentTime = 0;
  audio.loop = true;
  onSounding(true);
  void audio.play().then(() => { timeoutRef.current = setTimeout(stopAlarm, 5 * 60 * 1000); }).catch(() => onSounding(false));
}

function isValidZone(zone: string) { try { new Intl.DateTimeFormat("en", { timeZone: zone }); return true; } catch { return false; } }
function cityName(zone: string) { return ZONES.find(([name]) => name === zone)?.[1] ?? zone.split("/").at(-1)?.replaceAll("_", " ") ?? zone; }
function utcOffset(zone: string, now: Date) { return new Intl.DateTimeFormat("en", { timeZone: zone, timeZoneName: "shortOffset" }).formatToParts(now).find((part) => part.type === "timeZoneName")?.value.replace("GMT", "UTC") ?? "UTC"; }
function formatAlarm(value: string) { const [hour, minute] = value.split(":").map(Number); return new Date(2000, 0, 1, hour, minute).toLocaleTimeString([], { hour: "numeric", minute: "2-digit", hour12: true }); }
function formatAlarmDays(days: number[]) { if (days.length === 7) return "Every day"; if ([1, 2, 3, 4, 5].every((day) => days.includes(day)) && days.length === 5) return "Weekdays"; if (days.length === 2 && days.includes(0) && days.includes(6)) return "Weekends"; return days.map((day) => WEEKDAYS[day]).join(" · "); }
function formatDuration(total: number) { const hour = Math.floor(total / 3600).toString().padStart(2, "0"); const minute = Math.floor((total % 3600) / 60).toString().padStart(2, "0"); const second = (total % 60).toString().padStart(2, "0"); return `${hour}:${minute}:${second}`; }
