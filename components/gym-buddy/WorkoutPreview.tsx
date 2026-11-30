"use client";

import type { Exercise } from "@bryllim/workout-guide";
import { ArrowLeft, RefreshCw, Shuffle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getPrescription, getWorkoutExercises, swapExercise, type WorkoutSettings } from "@/lib/workout/engine";
import { WorkoutBodyMap } from "./WorkoutBodyMap";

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
  return <section className="mx-auto flex w-full max-w-[520px] min-w-0 flex-col gap-3 pb-4">
    <header className="flex items-start justify-between gap-3">
      <div><p className="text-[9px] font-medium uppercase tracking-[0.16em] text-white/40">Workout preview</p><h2 className="mt-1 text-[22px] font-light tracking-[-0.045em]">{settings.focus}<span className="ml-2 text-[12px] text-white/40">{settings.minutes} min · {settings.goal === "fatloss" ? "fat loss" : settings.goal}</span></h2></div>
      <Button type="button" variant="ghost" onClick={onBack} className="h-11 rounded-xl px-3 text-[10px] text-white/65 hover:bg-white/[0.08] hover:text-white"><ArrowLeft className="mr-1.5 size-3.5" />Edit</Button>
    </header>
    <div className="grid min-h-0 grid-cols-[minmax(0,1fr)_128px] gap-3">
      <ol className="scrollable-div min-h-0 max-h-[154px] space-y-1.5 overflow-y-auto pr-1">
        {exercises.map((exercise, index) => {
          const replacement = swapExercise(exercise, pool);
          return <li key={exercise.id} className="flex min-w-0 items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.025] p-2">
            <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-white/[0.06] font-mono text-[9px] tabular-nums text-white/45">{String(index + 1).padStart(2, "0")}</span>
            <span className="min-w-0 flex-1"><span className="block truncate text-[10px] font-medium text-white/90">{exercise.name}</span><span className="mt-0.5 block truncate text-[8px] text-white/45">{exercise.primaryMuscle} · {exercise.equipment} · {prescription.sets} × {prescription.repRange[0]}–{prescription.repRange[1]}</span></span>
            <Button type="button" variant="ghost" disabled={!replacement} onClick={() => replacement && onSwap(index, replacement)} aria-label={`Swap ${exercise.name}`} title="Swap exercise" className="size-11 shrink-0 rounded-lg p-0 text-white/50 hover:bg-white/[0.08] hover:text-white"><Shuffle className="size-3.5" /></Button>
          </li>;
        })}
        {!exercises.length && <li className="py-6 text-center text-[11px] text-white/45">No matching exercises. Try a different equipment or focus choice.</li>}
      </ol>
      <aside className="flex min-w-0 flex-col justify-center rounded-xl border border-white/[0.08] bg-[#17191d] px-2 py-2">
        <p className="text-center text-[8px] font-medium uppercase tracking-[0.14em] text-white/40">Muscles worked</p>
        <WorkoutBodyMap exercises={exercises} />
        <p className="text-center text-[8px] leading-3 text-white/40">{[...new Set(exercises.map((exercise) => exercise.primaryMuscle))].slice(0, 4).join(" · ")}</p>
      </aside>
    </div>
    <div className="flex gap-2 border-t border-white/[0.08] pt-3">
      <Button type="button" onClick={onRegenerate} className="h-11 rounded-xl border border-white/[0.12] bg-transparent px-3 text-[10px] text-white/75 shadow-none hover:bg-white/[0.07]"><RefreshCw className="mr-1.5 size-3.5" />Regenerate</Button>
      <Button type="button" disabled={!exercises.length} onClick={onStart} className="h-11 flex-1 rounded-xl bg-white text-[11px] font-medium text-black shadow-none hover:bg-white/85">Start workout</Button>
    </div>
    <p className="text-[9px] leading-4 text-white/35">Stop if you feel pain. This is not medical advice.</p>
  </section>;
}
