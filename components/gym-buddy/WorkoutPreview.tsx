"use client";

import type { Exercise } from "@bryllim/workout-guide";
import { ArrowLeft, RefreshCw, Shuffle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getPrescription, getWorkoutExercises, swapExercise, type WorkoutSettings } from "@/lib/workout/engine";

export function WorkoutPreview({ settings, exercises, onStart, onRegenerate, onSwap, onBack }: {
  settings: WorkoutSettings;
  exercises: readonly Exercise[];
  onStart: () => void;
  onRegenerate: () => void;
  onSwap: (index: number, exercise: Exercise) => void;
  onBack: () => void;
}) {
  const prescription = getPrescription(settings.goal);
  const pool = getWorkoutExercises(settings);
  return <section className="mx-auto flex h-full w-full min-w-0 flex-col gap-3.5 pb-3">
    <header className="flex items-center justify-between gap-4">
      <div className="min-w-0">
        <p className="text-[10px] text-white/45">Your workout</p>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <h2 className="text-[26px] font-medium leading-none tracking-[-0.05em] text-white/95">{settings.focus}</h2>
          <span className="rounded-full border border-white/[0.12] bg-white/[0.035] px-2.5 py-1 text-[10px] capitalize text-white/60">{settings.minutes} min <span aria-hidden="true" className="px-1 text-white/25">/</span> {settings.goal === "fatloss" ? "fat loss" : settings.goal}</span>
        </div>
        <p className="mt-2 text-[10px] text-white/40">{exercises.length} exercises <span aria-hidden="true" className="px-1 text-white/25">·</span> {prescription.sets} sets each <span aria-hidden="true" className="px-1 text-white/25">·</span> {prescription.repRange[0]}–{prescription.repRange[1]} reps</p>
      </div>
      <Button type="button" variant="ghost" onClick={onBack} className="h-11 shrink-0 rounded-xl px-3 text-[10px] text-white/65 hover:bg-white/[0.08] hover:text-white"><ArrowLeft className="mr-1.5 size-3.5" />Edit plan</Button>
    </header>

    <ol aria-label="Exercises in this workout" className="scrollable-div grid min-h-0 min-w-0 flex-1 content-start grid-cols-1 gap-2 overflow-y-auto sm:grid-cols-2">
        {exercises.map((exercise, index) => {
        const replacement = swapExercise(exercise, pool);
        return <li key={exercise.id} className="group flex h-[58px] min-w-0 items-center gap-2.5 rounded-xl border border-white/[0.09] bg-white/[0.025] px-2.5 transition-colors hover:border-white/[0.16] hover:bg-white/[0.045]">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white/[0.06] font-mono text-[9px] tabular-nums text-white/45">{String(index + 1).padStart(2, "0")}</span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[11px] font-medium text-white/90">{exercise.name}</span>
            <span className="mt-0.5 block truncate text-[9px] text-white/45">{exercise.primaryMuscle} <span aria-hidden="true" className="px-0.5 text-white/25">/</span> {exercise.equipment} <span aria-hidden="true" className="px-0.5 text-white/25">/</span> {prescription.sets} × {prescription.repRange[0]}–{prescription.repRange[1]}</span>
          </span>
          <Button type="button" variant="ghost" disabled={!replacement} onClick={() => replacement && onSwap(index, replacement)} aria-label={`Swap ${exercise.name}`} title="Swap exercise" className="size-11 shrink-0 rounded-lg p-0 text-white/45 transition-colors hover:bg-white/[0.08] hover:text-white disabled:opacity-25"><Shuffle className="size-3.5" /></Button>
        </li>;
        })}
        {!exercises.length && <li className="col-span-full flex min-h-28 flex-col items-center justify-center rounded-xl border border-dashed border-white/[0.14] px-4 text-center"><p className="text-[12px] text-white/75">No exercises match this plan.</p><p className="mt-1 text-[10px] text-white/40">Try another focus or equipment option.</p></li>}
    </ol>

    <footer className="mt-auto flex items-center gap-3 border-t border-white/[0.09] pt-3">
      <Button type="button" onClick={onRegenerate} className="h-11 shrink-0 rounded-xl border border-white/[0.14] bg-transparent px-3 text-[10px] text-white/70 shadow-none hover:bg-white/[0.07] hover:text-white"><RefreshCw className="mr-1.5 size-3.5" />Regenerate</Button>
      <p className="hidden flex-1 text-center text-[9px] text-white/35 sm:block">Stop if you feel pain. Not medical advice.</p>
      <Button type="button" disabled={!exercises.length} onClick={onStart} className="h-11 flex-1 rounded-xl bg-white px-5 text-[11px] font-medium text-[#17191d] shadow-none hover:bg-white/85 disabled:opacity-40 sm:flex-none sm:min-w-44">Start workout</Button>
    </footer>
    <p className="text-center text-[9px] text-white/35 sm:hidden">Stop if you feel pain. Not medical advice.</p>
  </section>;
}
