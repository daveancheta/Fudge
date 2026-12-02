"use client";

import { useEffect, useState, type FormEvent } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Plus, Trash2 } from "lucide-react";
import { DatePicker } from "@/components/ui/date-picker";
import { TimePicker } from "@/components/ui/time-picker";

type CalendarEvent = { id: string; date: string; time: string; title: string };
const STORAGE_KEY = "fudge-calendar-v1";
const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function dateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function readEvents(): CalendarEvent[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (!Array.isArray(value)) return [];
    return value.filter((event): event is CalendarEvent =>
      event && typeof event.id === "string" && typeof event.date === "string" && typeof event.time === "string" && typeof event.title === "string",
    );
  } catch {
    return [];
  }
}

export function CalendarIslandTool() {
  const today = new Date();
  const todayKey = dateKey(today);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [selectedDate, setSelectedDate] = useState(todayKey);
  const [draftTitle, setDraftTitle] = useState("");
  const [draftTime, setDraftTime] = useState("09:00");

  useEffect(() => {
    setEvents(readEvents());
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(events));
    } catch { /* Keep the calendar usable for this session if storage is unavailable. */ }
  }, [events, loaded]);

  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const firstWeekday = new Date(month.getFullYear(), month.getMonth(), 1).getDay();
  const cellCount = Math.ceil((firstWeekday + daysInMonth) / 7) * 7;
  const monthCells = Array.from({ length: cellCount }, (_, index) => {
    const day = index - firstWeekday + 1;
    return day > 0 && day <= daysInMonth ? new Date(month.getFullYear(), month.getMonth(), day) : null;
  });
  const selectedEvents = events.filter((event) => event.date === selectedDate).sort((a, b) => a.time.localeCompare(b.time));
  const selectedDateLabel = new Date(`${selectedDate}T12:00:00`).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
  const monthLabel = month.toLocaleDateString(undefined, { month: "long", year: "numeric" });

  const moveMonth = (offset: number) => {
    const nextMonth = new Date(month.getFullYear(), month.getMonth() + offset, 1);
    const selectedDay = Number(selectedDate.slice(-2));
    const lastDay = new Date(nextMonth.getFullYear(), nextMonth.getMonth() + 1, 0).getDate();
    setMonth(nextMonth);
    setSelectedDate(dateKey(new Date(nextMonth.getFullYear(), nextMonth.getMonth(), Math.min(selectedDay, lastDay))));
  };

  const addEvent = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const title = draftTitle.trim();
    if (!title) return;
    const id = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    setEvents((current) => [...current, { id, date: selectedDate, time: draftTime, title }]);
    setDraftTitle("");
  };

  const chooseEventDate = (value: string) => {
    const date = new Date(`${value}T12:00:00`);
    if (Number.isNaN(date.getTime())) return;
    setSelectedDate(value);
    setMonth(new Date(date.getFullYear(), date.getMonth(), 1));
  };

  const removeEvent = (id: string) => setEvents((current) => current.filter((event) => event.id !== id));

  return (
    <section aria-label="Calendar" className="mx-auto flex h-full min-h-0 w-full max-w-[470px] flex-col overflow-hidden px-2">
      <header className="flex shrink-0 items-center justify-between gap-3 pb-3">
        <div>
          <h2 className="mt-1 text-[18px] font-light tracking-[-0.035em] text-[color:var(--fg)]">{monthLabel}</h2>
        </div>
        <div className="flex items-center gap-1">
          <button type="button" aria-label="Previous month" onClick={() => moveMonth(-1)} className="grid size-8 place-items-center rounded-lg text-[color:var(--fg)]/65 transition-colors hover:bg-white/[0.07] hover:text-[color:var(--fg)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[color:var(--ac)]"><ChevronLeft aria-hidden="true" className="size-4" /></button>
          <button type="button" onClick={() => { setMonth(new Date(today.getFullYear(), today.getMonth(), 1)); setSelectedDate(todayKey); }} className="rounded-lg border border-white/10 px-2.5 py-1.5 text-[10px] text-[color:var(--fg)]/70 transition-colors hover:border-[color:var(--ac)]/50 hover:text-[color:var(--fg)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[color:var(--ac)]">Today</button>
          <button type="button" aria-label="Next month" onClick={() => moveMonth(1)} className="grid size-8 place-items-center rounded-lg text-[color:var(--fg)]/65 transition-colors hover:bg-white/[0.07] hover:text-[color:var(--fg)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[color:var(--ac)]"><ChevronRight aria-hidden="true" className="size-4" /></button>
        </div>
      </header>

      <div role="group" aria-label={monthLabel} className="grid shrink-0 grid-cols-7 gap-x-1 gap-y-0.5">
        {WEEKDAYS.map((weekday) => <span key={weekday} className="grid h-5 place-items-center text-[9px] font-medium text-[color:var(--fg)]/40">{weekday}</span>)}
        {monthCells.map((date, index) => {
          if (!date) return <span key={`blank-${index}`} aria-hidden="true" className="h-7" />;
          const key = dateKey(date);
          const isSelected = key === selectedDate;
          const eventCount = events.filter((event) => event.date === key).length;
          return <button key={key} type="button" aria-pressed={isSelected} aria-label={`${date.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}${eventCount ? `, ${eventCount} ${eventCount === 1 ? "event" : "events"}` : ""}`} onClick={() => setSelectedDate(key)} className={`relative grid h-7 place-items-center rounded-lg pb-1 text-[11px] tabular-nums transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[color:var(--ac)] ${isSelected ? "bg-[color:var(--ac)] text-[color:var(--bg)]" : "text-[color:var(--fg)]/75 hover:bg-white/[0.07]"} ${key === todayKey && !isSelected ? "ring-1 ring-inset ring-[color:var(--ac)]/45" : ""}`}>
            {date.getDate()}
            {eventCount > 0 && <span aria-hidden="true" className="absolute bottom-[3px] flex items-center gap-[2px]">{Array.from({ length: Math.min(eventCount, 3) }, (_, dot) => <span key={dot} className={`size-1 rounded-full ${isSelected ? "bg-[color:var(--bg)]/75" : "bg-[color:var(--ac)]"}`} />)}</span>}
          </button>;
        })}
      </div>

      <div className="mt-3 flex min-h-0 flex-1 flex-col border-t border-white/[0.08] pt-2.5">
        <div className="mb-2 flex shrink-0 items-center justify-between gap-2">
          <h3 className="truncate text-[11px] font-medium text-[color:var(--fg)]/85">{selectedDateLabel}</h3>
          {selectedEvents.length > 0 && <span className="shrink-0 text-[9px] text-[color:var(--fg)]/45">{selectedEvents.length} {selectedEvents.length === 1 ? "event" : "events"}</span>}
        </div>

        <div className="scrollable-div min-h-0 flex-1 touch-pan-y overflow-y-auto overscroll-y-contain pr-1">
          {selectedEvents.length === 0 ? (
            <div className="flex min-h-12 items-center gap-2 rounded-lg px-2 text-[10px] text-[color:var(--fg)]/45">
              <CalendarDays aria-hidden="true" className="size-3.5 text-[color:var(--ac)]/75" />
              No events scheduled.
            </div>
          ) : (
            <ul className="space-y-1">
              {selectedEvents.map((event) => <li key={event.id} className="group flex min-h-9 items-center gap-2 rounded-lg border border-white/[0.06] bg-white/[0.025] px-2.5">
                <time dateTime={`${event.date}T${event.time}`} className="w-[62px] shrink-0 font-mono text-[10px] tabular-nums text-[color:var(--ac)]">{new Date(`${event.date}T${event.time}`).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</time>
                <span className="min-w-0 flex-1 truncate text-[10px] text-[color:var(--fg)]/85">{event.title}</span>
                <button type="button" aria-label={`Remove ${event.title}`} onClick={() => removeEvent(event.id)} className="grid size-6 shrink-0 place-items-center rounded-md text-[color:var(--fg)]/35 opacity-60 transition-colors hover:bg-white/[0.07] hover:text-[color:var(--fg)] focus-visible:opacity-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[color:var(--ac)] sm:opacity-0 sm:group-hover:opacity-100"><Trash2 aria-hidden="true" className="size-3" /></button>
              </li>)}
            </ul>
          )}
        </div>

        <form onSubmit={addEvent} className="mt-2 flex shrink-0 items-center gap-1.5 border-t border-white/[0.08] pt-2">
          <input aria-label="Event title" maxLength={100} value={draftTitle} onChange={(event) => setDraftTitle(event.target.value)} placeholder="Event title" className="h-8 min-w-0 flex-1 rounded-lg border border-white/10 bg-white/[0.025] px-2.5 text-[10px] text-[color:var(--fg)] outline-none placeholder:text-[color:var(--fg)]/35 focus:border-[color:var(--ac)]/55" />
          <DatePicker label="Event date" value={selectedDate} onChange={chooseEventDate} className="h-8 w-[124px] shrink-0 px-2 text-[9px]" />
          <TimePicker label="Event time" value={draftTime} onChange={setDraftTime} className="h-8 w-[96px] shrink-0 px-2" />
          <button type="submit" disabled={!draftTitle.trim()} aria-label="Add event" className="grid size-8 shrink-0 place-items-center rounded-lg bg-[color:var(--ac)] text-[color:var(--bg)] transition-opacity hover:opacity-85 disabled:cursor-default disabled:opacity-30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--ac)]"><Plus aria-hidden="true" className="size-4" /></button>
        </form>
      </div>
    </section>
  );
}
