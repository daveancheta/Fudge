"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Popover } from "@base-ui/react/popover";
import { Clock3, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { useIslandTheme } from "@/components/island-theme-provider";
import { getIslandTheme } from "@/lib/themes";

type TimePickerProps = {
  value: string;
  onChange: (value: string) => void;
  label: string;
  className?: string;
};

function parseTime(value: string) {
  const match = value.match(/^(\d{2}):(\d{2})$/);
  const hour24 = match ? Math.min(23, Number(match[1])) : 9;
  const minute = match ? Math.min(59, Number(match[2])) : 0;
  return {
    hour12: hour24 % 12 || 12,
    minute,
    period: hour24 >= 12 ? "PM" : "AM",
  };
}

export function TimePicker({ value, onChange, label, className }: TimePickerProps) {
  const { themeId } = useIslandTheme();
  const theme = getIslandTheme(themeId);
  const themeStyle = { "--bg": theme.bg, "--fg": theme.fg, "--ac": theme.accent } as CSSProperties;
  const [open, setOpen] = useState(false);
  const hourRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const minuteRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const periodRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const { hour12, minute, period } = parseTime(value);

  useEffect(() => {
    if (!open) return;
    hourRefs.current[hour12 - 1]?.scrollIntoView({ block: "nearest" });
    minuteRefs.current[minute]?.scrollIntoView({ block: "nearest" });
    periodRefs.current[period === "AM" ? 0 : 1]?.scrollIntoView({ block: "nearest" });
  }, [hour12, minute, open, period]);

  const updateTime = (nextHour: number, nextMinute: number, nextPeriod: string) => {
    const hour24 = (nextHour % 12) + (nextPeriod === "PM" ? 12 : 0);
    onChange(`${String(hour24).padStart(2, "0")}:${String(nextMinute).padStart(2, "0")}`);
  };
  const displayValue = new Date(2000, 0, 1, Number(value.slice(0, 2)) || 0, Number(value.slice(3, 5)) || 0)
    .toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger aria-label={`${label}: ${displayValue}`} className={cn("flex h-9 min-w-0 items-center justify-between gap-1.5 rounded-md border border-white/[0.12] bg-[#141414] px-2.5 text-left text-[10px] text-white transition-colors hover:border-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/10", className)}>
        <span className="flex min-w-0 items-center gap-1.5"><Clock3 aria-hidden="true" className="size-3.5 shrink-0 text-white/45" /><span className="truncate">{displayValue}</span></span>
        <ChevronDown aria-hidden="true" className="size-3 shrink-0 text-white/45" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner className="z-[100] outline-none" sideOffset={5} align="start">
          <Popover.Popup data-island-themed-popup="true" style={themeStyle} role="dialog" aria-label={label} className="w-[220px] rounded-lg border border-white/[0.12] bg-[#191919] p-3 text-white shadow-[0_14px_36px_rgba(0,0,0,0.48)] outline-none">
            <div className="mb-2 grid grid-cols-[1fr_1fr_.9fr] gap-2 text-center text-[9px] font-medium text-white/40">
              <span>Hour</span><span>Minute</span><span>Period</span>
            </div>
            <div className="grid grid-cols-[1fr_1fr_.9fr] gap-2">
              <div role="group" aria-label="Hour" className="scrollable-div h-40 overflow-y-auto rounded-md bg-white/[0.035] p-1">
                {Array.from({ length: 12 }, (_, index) => index + 1).map((hour) => <button key={hour} ref={(element) => { hourRefs.current[hour - 1] = element; }} type="button" aria-pressed={hour === hour12} onClick={() => updateTime(hour, minute, period)} className={`mb-1 grid h-7 w-full place-items-center rounded text-[11px] tabular-nums transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-white/70 ${hour === hour12 ? "bg-white text-black" : "text-white/65 hover:bg-white/[0.08] hover:text-white"}`}>{hour}</button>)}
              </div>
              <div role="group" aria-label="Minute" className="scrollable-div h-40 overflow-y-auto rounded-md bg-white/[0.035] p-1">
                {Array.from({ length: 60 }, (_, value) => value).map((value) => <button key={value} ref={(element) => { minuteRefs.current[value] = element; }} type="button" aria-pressed={value === minute} onClick={() => updateTime(hour12, value, period)} className={`mb-1 grid h-7 w-full place-items-center rounded font-mono text-[10px] tabular-nums transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-white/70 ${value === minute ? "bg-white text-black" : "text-white/65 hover:bg-white/[0.08] hover:text-white"}`}>{String(value).padStart(2, "0")}</button>)}
              </div>
              <div role="group" aria-label="AM or PM" className="flex h-40 flex-col gap-1 rounded-md bg-white/[0.035] p-1">
                {["AM", "PM"].map((value, index) => <button key={value} ref={(element) => { periodRefs.current[index] = element; }} type="button" aria-pressed={value === period} onClick={() => updateTime(hour12, minute, value)} className={`grid h-7 w-full place-items-center rounded text-[10px] font-medium transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-white/70 ${value === period ? "bg-white text-black" : "text-white/65 hover:bg-white/[0.08] hover:text-white"}`}>{value}</button>)}
              </div>
            </div>
            <p className="mt-2 text-center text-[9px] text-white/35">Select an hour, minute, and period</p>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
