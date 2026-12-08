"use client";

import { BatteryIndicator } from "@/components/battery-indicator";

type MusicPillProps = {
  title: string;
  artist: string;
  albumArt: string | null;
  isPlaying: boolean;
  waveColor: string;
  extraContent?: "face" | "time" | "battery";
  timeLabel?: string;
  batteryPercentage?: number | null;
};

/** Shared compact now-playing display for the Island and chat surfaces. */
export function MusicPill({ title, artist, albumArt, isPlaying, waveColor, extraContent, timeLabel, batteryPercentage }: MusicPillProps) {
  return (
    <div
      aria-label={`Now playing ${title} by ${artist}`}
      className="island-compact-content flex h-12 w-full min-w-0 items-center gap-2.5 rounded-full px-3"
    >
      <span aria-hidden="true" className="flex h-6 w-5 shrink-0 items-center justify-center gap-[2px]">
        {[9, 16, 12, 21, 14].map((height, index) => (
          <span
            key={index}
            className={`${isPlaying ? "music-bar" : "music-bar-still"} w-[2px] rounded-full`}
            style={{ height, backgroundColor: waveColor, animationDelay: `${index * 85}ms` }}
          />
        ))}
      </span>
      <span className="flex min-w-0 flex-1 flex-col justify-center gap-0.5 leading-tight">
        <span className="truncate text-[11px] font-semibold text-[color:var(--fg)]">{title}</span>
        <span className="truncate text-[10px] text-[color:color-mix(in_srgb,var(--fg)_68%,transparent)]">{artist}</span>
      </span>
      <span
        aria-hidden="true"
        className="size-10 shrink-0 rounded-[11px] border border-[color:color-mix(in_srgb,var(--fg)_14%,transparent)] bg-cover bg-center"
        style={albumArt ? { backgroundImage: `url(${albumArt})` } : undefined}
      />
      {extraContent === "face" && <span aria-hidden="true" className="flex size-5 shrink-0 flex-col items-center justify-center gap-[2px]">
        <span className="flex items-center gap-[6px]"><span className="size-[2px] rounded-full bg-[color:var(--ac)]" /><span className="size-[2px] rounded-full bg-[color:var(--ac)]" /></span>
        <span className="flex h-[6px] items-center gap-px">{[2, 4, 6, 4, 2].map((height, index) => <span key={index} className="w-[1.5px] rounded-full bg-[color:var(--fg)]" style={{ height }} />)}</span>
      </span>}
      {extraContent === "time" && <time className="shrink-0 font-mono text-[10px] font-medium tabular-nums text-[color:var(--fg)]">{timeLabel}</time>}
      {extraContent === "battery" && <span className="flex shrink-0 items-center gap-1.5 text-[color:color-mix(in_srgb,var(--fg)_78%,transparent)]"><BatteryIndicator percentage={batteryPercentage ?? null} /><span className="font-mono text-[10px] font-medium tabular-nums">{batteryPercentage === null || batteryPercentage === undefined ? "--" : `${batteryPercentage}%`}</span></span>}
    </div>
  );
}
