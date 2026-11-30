"use client";

import { Dumbbell } from "lucide-react";
import type { WorkoutSettings } from "@/lib/workout/engine";
import { Button } from "@/components/ui/button";

const MUSCLES = ["Chest", "Back", "Upper Back", "Lower Back", "Lats", "Shoulders", "Rear Delts", "Biceps", "Triceps", "Forearms", "Core", "Quads", "Glutes", "Hamstrings", "Calves", "Adductors"];

export function SetupForm({ settings, onChange, onPreview }: {
  settings: WorkoutSettings;
  onChange: (settings: Partial<WorkoutSettings>) => void;
  onPreview: () => void;
}) {
  const fieldClass = "mt-1.5 h-11 w-full rounded-xl border border-white/[0.12] bg-[#101010] px-3 text-[12px] text-white outline-none focus-visible:ring-1 focus-visible:ring-white/55";
  return <form onSubmit={(event) => { event.preventDefault(); onPreview(); }} className="mx-auto w-full max-w-[520px] pb-4">
    <div className="flex items-start justify-between gap-3">
      <div><p className="text-[9px] font-medium uppercase tracking-[0.16em] text-white/40">Gym Buddy</p><h2 className="mt-1 text-[24px] font-light tracking-[-0.045em]">Build today’s workout</h2></div>
      <Dumbbell aria-hidden="true" className="mt-3 size-4 text-white/45" />
    </div>
    <div className="mt-4 grid grid-cols-2 gap-3">
      <label className="text-[10px] text-white/55">Goal<select className={fieldClass} value={settings.goal} onChange={(event) => onChange({ goal: event.target.value as WorkoutSettings["goal"] })}><option value="strength">Strength</option><option value="muscle">Build muscle</option><option value="fatloss">Fat loss</option></select></label>
      <label className="text-[10px] text-white/55">Focus<select className={fieldClass} value={settings.focus} onChange={(event) => onChange({ focus: event.target.value })}><option>Full body</option><option>Push</option><option>Pull</option><option>Legs</option><optgroup label="Single muscle">{MUSCLES.map((muscle) => <option key={muscle}>{muscle}</option>)}</optgroup></select></label>
      <label className="text-[10px] text-white/55">Equipment<select className={fieldClass} value={settings.equipment} onChange={(event) => onChange({ equipment: event.target.value as WorkoutSettings["equipment"] })}><option value="bodyweight">Bodyweight</option><option value="dumbbells">Dumbbells</option><option value="gym">Gym</option></select></label>
      <label className="text-[10px] text-white/55">Time<select className={fieldClass} value={settings.minutes} onChange={(event) => onChange({ minutes: Number(event.target.value) as WorkoutSettings["minutes"] })}><option value={15}>15 minutes</option><option value={30}>30 minutes</option><option value={45}>45 minutes</option></select></label>
    </div>
    <div className="mt-4 flex items-start justify-between gap-3 border-t border-white/[0.08] pt-3">
      <p className="max-w-[280px] text-[10px] leading-4 text-white/40">Stop if you feel pain. This is not medical advice.</p>
      <Button type="submit" className="h-11 shrink-0 rounded-xl bg-white px-5 text-[11px] font-medium text-black shadow-none hover:bg-white/85">Build workout</Button>
    </div>
  </form>;
}
