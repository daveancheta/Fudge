"use client";

import { Pause, Play, Plus } from "lucide-react";
import type { Exercise } from "@bryllim/workout-guide";
import { Button } from "@/components/ui/button";
import { getPrescription } from "@/lib/workout/engine";
import { ExerciseFrames } from "./ExerciseFrames";

export function RestView({ secondsRemaining, duration, nextExercise, paused, onAdd, onSkip, onTogglePause }: {
  secondsRemaining: number;
  duration: number;
  nextExercise: Exercise;
  paused: boolean;
  onAdd: () => void;
  onSkip: () => void;
  onTogglePause: () => void;
}) {
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.max(0, Math.min(1, secondsRemaining / Math.max(1, duration)));
  return <section className="mx-auto flex h-full w-full min-w-0 items-center gap-6 py-3">
    <div className="relative grid size-[116px] shrink-0 place-items-center" aria-live="polite" aria-label={`Rest timer: ${secondsRemaining} seconds${paused ? ", paused" : ""}`}>
      <svg viewBox="0 0 84 84" className="absolute inset-0 size-full -rotate-90" aria-hidden="true"><circle cx="42" cy="42" r={radius} fill="none" stroke="#30343b" strokeWidth="5"/><circle cx="42" cy="42" r={radius} fill="none" stroke="#c4c8ce" strokeWidth="5" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={circumference * (1 - progress)} className="transition-[stroke-dashoffset] duration-300"/></svg>
      <span className="font-mono text-[22px] font-light tabular-nums text-white">{paused ? "Ⅱ" : secondsRemaining}</span>
    </div>
    <div className="min-w-0 flex-1">
      <p className="text-[9px] font-medium uppercase tracking-[0.16em] text-white/40">Recovery</p>
      <h2 className="mt-1 text-[20px] font-medium tracking-[-0.03em] text-white/90">Rest between sets</h2>
      <div className="mt-2 flex min-w-0 items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.025] px-2 py-1.5">
        <div className="gym-exercise-stage grid size-[48px] shrink-0 place-items-center overflow-hidden rounded-lg bg-[#141619]"><ExerciseFrames exercise={nextExercise} animate={false} size="small" /></div>
        <span className="min-w-0"><span className="block truncate text-[10px] font-medium text-white/80">Next: {nextExercise.name}</span><span className="mt-0.5 block truncate text-[8px] text-white/40">{nextExercise.primaryMuscle} · {nextExercise.equipment}</span></span>
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        <Button type="button" onClick={onAdd} className="h-11 rounded-lg border border-white/[0.12] bg-transparent px-3 text-[9px] text-white/80 shadow-none hover:bg-white/[0.07]"><Plus className="mr-1 size-3.5" />15s</Button>
        <Button type="button" onClick={onSkip} className="h-11 rounded-lg bg-white px-3 text-[9px] font-medium text-black shadow-none hover:bg-white/85">Skip rest</Button>
        <Button type="button" variant="ghost" onClick={onTogglePause} aria-label={paused ? "Resume rest timer" : "Pause rest timer"} className="h-11 rounded-lg px-2.5 text-white/60 hover:bg-white/[0.07] hover:text-white">{paused ? <Play className="size-3.5" /> : <Pause className="size-3.5" />}</Button>
      </div>
    </div>
  </section>;
}

export function getRestDuration(goal: Parameters<typeof getPrescription>[0]) {
  return getPrescription(goal).restSeconds;
}
