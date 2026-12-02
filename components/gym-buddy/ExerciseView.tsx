"use client";

import { useEffect, useState, type FormEvent, type KeyboardEvent } from "react";
import { ArrowLeft, Check, Pause, Play, SkipForward } from "lucide-react";
import type { Exercise } from "@bryllim/workout-guide";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getPrescription, suggestNextLoad, type ProgressionHistory, type WorkoutSettings } from "@/lib/workout/engine";
import type { CompletedSet, WorkoutHistoryEntry } from "@/lib/workout/store";
import { ExerciseFrames } from "./ExerciseFrames";

export function ExerciseView({ exercise, nextExercise, goal, setNumber, exerciseIndex, exerciseCount, paused, history, currentSets, onDoneSet, onSkip, onBack, onTogglePause }: {
  exercise: Exercise;
  nextExercise?: Exercise;
  goal: WorkoutSettings["goal"];
  setNumber: number;
  exerciseIndex: number;
  exerciseCount: number;
  paused: boolean;
  history: readonly WorkoutHistoryEntry[];
  currentSets: readonly CompletedSet[];
  onDoneSet: (reps: number, load: number) => void;
  onSkip: () => void;
  onBack: () => void;
  onTogglePause: () => void;
}) {
  const prescription = getPrescription(goal);
  const pastProgression: ProgressionHistory[] = history.filter((entry) => entry.exerciseResults[exercise.id]?.length).map((entry) => ({
    repRange: getPrescription(entry.goal).repRange,
    sets: entry.exerciseResults[exercise.id].map(({ reps, load }) => ({ reps, load })),
  }));
  const nextSuggestedLoad = currentSets.at(-1)?.load ?? suggestNextLoad(pastProgression);
  const [reps, setReps] = useState(prescription.repRange[1]);
  const [load, setLoad] = useState(nextSuggestedLoad);
  useEffect(() => { setReps(prescription.repRange[1]); setLoad(nextSuggestedLoad); }, [exercise.id, setNumber, nextSuggestedLoad, prescription.repRange[0], prescription.repRange[1]]);

  const complete = (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault();
    onDoneSet(Math.max(prescription.repRange[0], Math.min(prescription.repRange[1], reps)), Math.max(0, load));
  };
  const handleKeyboard = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === " " && event.target === event.currentTarget) {
      event.preventDefault();
      complete();
    }
  };

  return <section tabIndex={0} onKeyDown={handleKeyboard} aria-label="Current exercise" className="mx-auto flex h-full w-full min-w-0 flex-col justify-between gap-3 pb-3 outline-none">
    <header className="flex items-center justify-between gap-2">
      <span className="text-[10px] text-white/45">Exercise {exerciseIndex + 1} of {exerciseCount}</span>
      <span aria-live="polite" className="rounded-full border border-white/[0.12] bg-white/[0.035] px-3 py-1.5 text-[10px] text-white/75">Set {setNumber} of {prescription.sets}</span>
    </header>
    <div className="flex min-w-0 items-center gap-3">
      <div className="gym-exercise-stage grid size-[148px] shrink-0 place-items-center overflow-hidden rounded-2xl border border-white/[0.09] bg-white/[0.035] p-1 sm:size-[164px]"><ExerciseFrames exercise={exercise} nextExercise={nextExercise} /></div>
      <div className="min-w-0 flex-1">
        <h2 className="text-[22px] font-medium leading-tight tracking-[-0.04em] text-white/95">{exercise.name}</h2>
        <p className="mt-1 text-[9px] text-white/45">{exercise.primaryMuscle}{exercise.secondaryMuscles.length ? ` · ${exercise.secondaryMuscles.join(" · ")}` : ""}</p>
        <p className="mt-2 text-[12px] text-white/80">Target {prescription.repRange[0]}–{prescription.repRange[1]} reps</p>
        <p className="mt-1 text-[9px] text-white/40">Rest {prescription.restSeconds}s · {exercise.equipment}</p>
      </div>
    </div>
    <form onSubmit={complete} className="grid grid-cols-[1fr_1fr_auto] items-end gap-2">
      <label className="min-w-0 text-[9px] text-white/45">Reps<Input aria-label="Reps completed" type="number" min={prescription.repRange[0]} max={prescription.repRange[1]} step="1" value={reps} onChange={(event) => setReps(Number(event.target.value))} className="mt-1 h-11 rounded-lg border-white/[0.12] bg-[#101010] px-3 text-[12px] text-white shadow-none focus-visible:border-white/40 focus-visible:ring-1 focus-visible:ring-white/25 md:text-[12px]" /></label>
      <label className="min-w-0 text-[9px] text-white/45">Load (kg)<Input aria-label="Load in kilograms" type="number" min="0" step="0.5" value={load} onChange={(event) => setLoad(Number(event.target.value))} className="mt-1 h-11 rounded-lg border-white/[0.12] bg-[#101010] px-3 text-[12px] text-white shadow-none focus-visible:border-white/40 focus-visible:ring-1 focus-visible:ring-white/25 md:text-[12px]" /></label>
      <Button type="submit" disabled={paused} className="h-11 rounded-xl bg-white px-3 text-[10px] font-medium text-black shadow-none hover:bg-white/85 disabled:opacity-40"><Check className="mr-1 size-3.5" />Done set</Button>
    </form>
    <div className="flex items-center gap-1.5">
      <Button type="button" variant="ghost" onClick={onBack} className="h-11 rounded-lg px-3 text-[9px] text-white/55 hover:bg-white/[0.07] hover:text-white"><ArrowLeft className="mr-1 size-3.5" />Back</Button>
      <Button type="button" variant="ghost" onClick={onSkip} className="h-11 rounded-lg px-3 text-[9px] text-white/55 hover:bg-white/[0.07] hover:text-white"><SkipForward className="mr-1 size-3.5" />Skip</Button>
      <Button type="button" variant="ghost" onClick={onTogglePause} className="ml-auto h-11 rounded-lg px-3 text-[9px] text-white/65 hover:bg-white/[0.07] hover:text-white">{paused ? <Play className="mr-1 size-3.5" /> : <Pause className="mr-1 size-3.5" />}{paused ? "Resume" : "Pause"}</Button>
    </div>
    <p className="min-h-4 text-[9px] leading-4 text-white/35">Form instructions aren’t included for this exercise in the package data.</p>
  </section>;
}
