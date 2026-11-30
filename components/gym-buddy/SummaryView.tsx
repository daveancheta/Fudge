"use client";

import { Check, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { WorkoutHistoryEntry } from "@/lib/workout/store";

function formatDuration(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes}m ${String(remainingSeconds).padStart(2, "0")}s`;
}

export function SummaryView({ summary, onDone }: { summary: WorkoutHistoryEntry; onDone: () => void }) {
  return <section className="mx-auto flex w-full max-w-[480px] flex-col gap-3 pb-4">
    <header className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-full border border-white/[0.16] text-white/80"><Check className="size-5" /></span><div><p className="text-[9px] font-medium uppercase tracking-[0.16em] text-white/40">Workout complete</p><h2 className="mt-0.5 text-[22px] font-light tracking-[-0.04em]">Good work.</h2></div></header>
    <div className="grid grid-cols-3 gap-2">
      {[{ label: "Time", value: formatDuration(summary.durationSeconds) }, { label: "Sets", value: String(summary.setsCompleted) }, { label: "Exercises", value: String(summary.exerciseIds.length) }].map((stat) => <div key={stat.label} className="rounded-xl border border-white/[0.08] bg-white/[0.025] px-3 py-2.5"><p className="text-[8px] uppercase tracking-[0.14em] text-white/40">{stat.label}</p><p className="mt-1 font-mono text-[16px] tabular-nums text-white/90">{stat.value}</p></div>)}
    </div>
    <div className="flex min-w-0 items-start gap-3 rounded-xl border border-white/[0.08] bg-white/[0.025] p-3">
      <div className="min-w-0 flex-1"><p className="text-[8px] font-medium uppercase tracking-[0.14em] text-white/40">Muscles trained</p><p className="mt-1.5 text-[10px] leading-4 text-white/70">{summary.muscles.join(" · ") || "No muscle groups recorded"}</p></div>
      {summary.newBests.length > 0 && <div className="max-w-[130px] shrink-0"><p className="flex items-center gap-1 text-[8px] font-medium uppercase tracking-[0.12em] text-white/55"><Trophy className="size-3" />New best</p><p className="mt-1.5 truncate text-[9px] text-white/75">{summary.newBests.map((best) => `${best.name} · ${best.load}kg`).join(", ")}</p></div>}
    </div>
    <p className="text-[9px] leading-4 text-white/35">Stop if you feel pain. This is not medical advice.</p>
    <div className="flex items-center justify-between gap-3 border-t border-white/[0.08] pt-3">
      <p className="max-w-[355px] text-[8px] leading-3.5 text-white/35">Exercise illustrations: <a href="https://github.com/everkinetic/data" target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-white/70">Everkinetic</a> and <a href="https://github.com/bryllim/workout-guide" target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-white/70">Bryl Lim</a>, <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-white/70">CC BY-SA 4.0</a>.</p>
      <Button type="button" onClick={onDone} className="h-11 shrink-0 rounded-xl bg-white px-5 text-[10px] font-medium text-black shadow-none hover:bg-white/85">Done</Button>
    </div>
  </section>;
}
