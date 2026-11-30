"use client";

import { Dumbbell } from "lucide-react";
import type { WorkoutSettings } from "@/lib/workout/engine";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { WorkoutBodyMap } from "./WorkoutBodyMap";

const MUSCLES = ["Chest", "Back", "Upper Back", "Lower Back", "Lats", "Shoulders", "Rear Delts", "Biceps", "Triceps", "Forearms", "Core", "Quads", "Glutes", "Hamstrings", "Calves", "Adductors"];
const GOALS = [{ label: "Strength", value: "strength" }, { label: "Build muscle", value: "muscle" }, { label: "Fat loss", value: "fatloss" }];
const FOCUSES = ["Full body", "Push", "Pull", "Legs", ...MUSCLES].map((focus, index) => ({ label: index >= 4 ? `${focus} (muscle)` : focus, value: focus }));
const EQUIPMENT = [{ label: "Bodyweight", value: "bodyweight" }, { label: "Dumbbells", value: "dumbbells" }, { label: "Gym", value: "gym" }];
const DURATIONS = [{ label: "15 minutes", value: "15" }, { label: "30 minutes", value: "30" }, { label: "45 minutes", value: "45" }];

export function SetupForm({ settings, onChange, onPreview }: {
  settings: WorkoutSettings;
  onChange: (settings: Partial<WorkoutSettings>) => void;
  onPreview: () => void;
}) {
  const fieldClass = "mt-2 h-12 w-full rounded-xl border border-white/[0.11] bg-white/[0.035] px-3 text-[12px] text-white outline-none transition-colors hover:border-white/20 focus-visible:border-white/35 focus-visible:bg-white/[0.055] focus-visible:ring-1 focus-visible:ring-white/30";
  return <form onSubmit={(event) => { event.preventDefault(); onPreview(); }} className="mx-auto w-full max-w-[680px] pb-4">
    <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-[minmax(0,1fr)_220px]">
      <div className="min-w-0">
        <div className="flex items-start justify-between gap-3">
          <div><p className="text-[10px] text-white/45">Gym Buddy</p><h2 className="mt-1 text-[28px] font-medium tracking-[-0.05em] text-white/95">Plan a session</h2><p className="mt-1 text-[11px] text-white/45">Set a goal, then we’ll build your workout.</p></div>
          <span className="grid size-11 place-items-center rounded-xl border border-white/[0.1] bg-white/[0.035]"><Dumbbell aria-hidden="true" className="size-4 text-white/60" /></span>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3">
          <label className="text-[10px] font-medium text-white/55">Goal<Select value={settings.goal} onValueChange={(value) => { if (typeof value === "string") onChange({ goal: value as WorkoutSettings["goal"] }); }} items={GOALS}><SelectTrigger aria-label="Goal" className={fieldClass}><SelectValue /></SelectTrigger><SelectContent>{GOALS.map((item) => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}</SelectContent></Select></label>
          <label className="text-[10px] font-medium text-white/55">Focus<Select value={settings.focus} onValueChange={(value) => { if (typeof value === "string") onChange({ focus: value }); }} items={FOCUSES}><SelectTrigger aria-label="Focus" className={fieldClass}><SelectValue /></SelectTrigger><SelectContent>{FOCUSES.map((item) => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}</SelectContent></Select></label>
          <label className="text-[10px] font-medium text-white/55">Equipment<Select value={settings.equipment} onValueChange={(value) => { if (typeof value === "string") onChange({ equipment: value as WorkoutSettings["equipment"] }); }} items={EQUIPMENT}><SelectTrigger aria-label="Equipment" className={fieldClass}><SelectValue /></SelectTrigger><SelectContent>{EQUIPMENT.map((item) => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}</SelectContent></Select></label>
          <label className="text-[10px] font-medium text-white/55">Time<Select value={String(settings.minutes)} onValueChange={(value) => { if (typeof value === "string") onChange({ minutes: Number(value) as WorkoutSettings["minutes"] }); }} items={DURATIONS}><SelectTrigger aria-label="Time" className={fieldClass}><SelectValue /></SelectTrigger><SelectContent>{DURATIONS.map((item) => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}</SelectContent></Select></label>
        </div>
        <div className="mt-4 flex items-start justify-between gap-3 border-t border-white/[0.08] pt-3">
          <p className="max-w-[280px] text-[10px] leading-4 text-white/40">Stop if you feel pain. This is not medical advice.</p>
          <Button type="submit" className="h-11 shrink-0 rounded-xl bg-white px-5 text-[11px] font-medium text-[#17191d] shadow-none hover:bg-white/85">Build workout</Button>
        </div>
      </div>
      <div className="mx-auto w-full max-w-[220px] sm:mx-0 sm:max-w-none"><WorkoutBodyMap focus={settings.focus} /></div>
    </div>
  </form>;
}
