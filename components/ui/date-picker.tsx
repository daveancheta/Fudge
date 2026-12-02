"use client";

import { useState, type CSSProperties } from "react";
import { Popover } from "@base-ui/react/popover";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { useIslandTheme } from "@/components/island-theme-provider";
import { getIslandTheme } from "@/lib/themes";

type DatePickerProps = {
  value: string;
  onChange: (value: string) => void;
  label: string;
  className?: string;
  placeholder?: string;
};

const weekDays = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const toDateValue = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

export function DatePicker({ value, onChange, label, className, placeholder = "Choose date" }: DatePickerProps) {
  const { themeId } = useIslandTheme();
  const theme = getIslandTheme(themeId);
  const themeStyle = { "--bg": theme.bg, "--fg": theme.fg, "--ac": theme.accent } as CSSProperties;
  const selected = value ? new Date(`${value}T12:00:00`) : new Date();
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(() => new Date(selected.getFullYear(), selected.getMonth(), 1));
  const firstDay = new Date(month.getFullYear(), month.getMonth(), 1).getDay();
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const today = toDateValue(new Date());
  const selectedValue = value;

  return (
    <Popover.Root open={open} onOpenChange={(nextOpen) => { setOpen(nextOpen); if (nextOpen) setMonth(new Date(selected.getFullYear(), selected.getMonth(), 1)); }}>
      <Popover.Trigger
        aria-label={`${label}: ${value ? selected.toLocaleDateString() : placeholder}`}
        className={cn("flex h-9 min-w-0 items-center gap-2 rounded-md border border-white/[0.12] bg-[#141414] px-2.5 text-left text-[11px] text-white transition-colors hover:border-white/25 focus-visible:outline-none", className)}
      >
        <CalendarDays aria-hidden="true" className="size-3.5 shrink-0 text-white/45" />
        <span className={cn("min-w-0 flex-1 truncate", value ? "text-white" : "text-white/40")}>{value ? selected.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) : placeholder}</span>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner className="z-[100] outline-none" sideOffset={6} align="start">
          <Popover.Popup data-island-themed-popup="true" style={themeStyle} role="dialog" aria-label="Choose a date" className="w-[264px] rounded-lg border border-white/[0.12] bg-[#191919] p-3 text-white shadow-[0_16px_40px_rgba(0,0,0,0.55)] outline-none">
            <div className="mb-3 flex items-center justify-between">
              <button type="button" aria-label="Previous month" onClick={() => setMonth((current) => new Date(current.getFullYear(), current.getMonth() - 1, 1))} className="grid size-7 place-items-center rounded-md text-white/55 transition-colors hover:bg-white/[0.08] hover:text-white focus-visible:outline-none"><ChevronLeft aria-hidden="true" className="size-4" /></button>
              <p className="text-[12px] font-medium text-white/90">{month.toLocaleDateString(undefined, { month: "long", year: "numeric" })}</p>
              <button type="button" aria-label="Next month" onClick={() => setMonth((current) => new Date(current.getFullYear(), current.getMonth() + 1, 1))} className="grid size-7 place-items-center rounded-md text-white/55 transition-colors hover:bg-white/[0.08] hover:text-white focus-visible:outline-none"><ChevronRight aria-hidden="true" className="size-4" /></button>
            </div>
            <div aria-label={month.toLocaleDateString(undefined, { month: "long", year: "numeric" })} className="grid grid-cols-7 gap-1">
              {weekDays.map((day) => <span key={day} className="grid h-7 place-items-center text-[9px] font-medium text-white/35">{day}</span>)}
              {Array.from({ length: firstDay }, (_, index) => <span key={`blank-${index}`} aria-hidden="true" />)}
              {Array.from({ length: daysInMonth }, (_, index) => {
                const day = index + 1;
                const dateValue = toDateValue(new Date(month.getFullYear(), month.getMonth(), day));
                const isSelected = dateValue === selectedValue;
                return <button key={dateValue} type="button" aria-pressed={isSelected} aria-label={new Date(`${dateValue}T12:00:00`).toLocaleDateString()} onClick={() => { onChange(dateValue); setOpen(false); }} className={cn("grid size-8 place-items-center rounded-md text-[11px] tabular-nums transition-colors hover:bg-white/[0.08] focus-visible:outline-none", isSelected ? "bg-white text-black hover:bg-white" : dateValue === today ? "border border-white/20 text-white" : "text-white/75")}>
                  {day}
                </button>;
              })}
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-white/[0.08] pt-2.5">
              <span className="text-[9px] text-white/35">{value ? selected.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }) : "No date selected"}</span>
              <button type="button" onClick={() => { onChange(today); setMonth(new Date()); setOpen(false); }} className="rounded-md px-2 py-1 text-[10px] font-medium text-white/75 transition-colors hover:bg-white/[0.07] hover:text-white focus-visible:outline-none">Today</button>
            </div>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
