"use client";

import { useEffect, useState } from "react";
import { getPrescription } from "@/lib/workout/engine";
import { getWorkoutElapsedSeconds, type WorkoutState } from "@/lib/workout/store";

function clock(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export function IslandCollapsed({ workout }: { workout: WorkoutState }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const totalSets = workout.exercises.length * getPrescription(workout.settings.goal).sets;
  const ratio = totalSets ? Math.min(1, workout.completedSets / totalSets) : 0;
  const radius = 11;
  const circumference = 2 * Math.PI * radius;
  const elapsed = getWorkoutElapsedSeconds(workout, now);
  const inRest = workout.screen === "rest";
  return <div aria-label={`Gym Buddy ${inRest ? "rest" : "work"}, ${workout.completedSets} of ${totalSets} sets completed, ${clock(elapsed)} elapsed`} className="island-compact-content flex h-full w-full items-center justify-center gap-2.5 px-3">
    <svg viewBox="0 0 28 28" className="size-6 shrink-0 -rotate-90" aria-hidden="true"><circle cx="14" cy="14" r={radius} fill="none" stroke="#343840" strokeWidth="3"/><circle cx="14" cy="14" r={radius} fill="none" stroke="#c6cad0" strokeWidth="3" strokeDasharray={circumference} strokeDashoffset={circumference * (1 - ratio)} strokeLinecap="round"/></svg>
    <span className="min-w-0 truncate text-[10px] font-medium text-white/85">{inRest ? "Rest" : workout.exercises[workout.currentExerciseIndex]?.name ?? "Gym Buddy"}</span>
    <span className="font-mono text-[10px] tabular-nums text-white/55">{clock(elapsed)}</span>
    <span className={`size-1.5 shrink-0 rounded-full ${inRest ? "bg-white/40" : "bg-white/85"}`} aria-hidden="true" />
  </div>;
}
