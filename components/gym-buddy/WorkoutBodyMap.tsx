"use client";

import { BODY_REGIONS } from "./WorkoutBodyRegions";

const MUSCLES: Record<string, readonly string[]> = {
  push: ["chest", "shoulders", "triceps"],
  pull: ["upper-back", "lower-back", "lats", "biceps", "forearms"],
  legs: ["quads", "adductors", "glutes", "hamstrings", "calves"],
  back: ["upper-back", "lower-back", "lats"],
  shoulders: ["shoulders", "rear-delts"],
  "rear delts": ["rear-delts"],
  "upper back": ["upper-back", "rear-delts"],
  "lower back": ["lower-back"],
  "full body": [...new Set(BODY_REGIONS.map((region) => region.muscle))],
};
const REGION_ALIASES: Record<string, readonly string[]> = {
  adductors: ["quad-left-upper-inner", "quad-right-upper-inner"],
};

export function WorkoutBodyMap({ focus }: { focus: string }) {
  const key = focus.trim().toLowerCase();
  const muscles = new Set(MUSCLES[key] ?? [key.replaceAll(" ", "-")]);
  const regionAliases = new Set(REGION_ALIASES[key] ?? []);
  const regions = BODY_REGIONS.filter((region) => muscles.has(region.muscle) || regionAliases.has(region.id));

  return <figure aria-label={`${focus} focus body map`} className="flex h-[320px] min-w-0 flex-col items-center justify-between overflow-hidden rounded-xl border border-white/[0.08] bg-[#17191d] px-2 pb-2 pt-1">
    <svg viewBox="0 0 1126 1397" preserveAspectRatio="xMidYMid meet" role="img" aria-label={`Front and back anatomy with ${focus} highlighted`} className="min-h-0 w-full flex-1">
      <image href="/body.png" x="0" y="0" width="1126" height="1397" preserveAspectRatio="xMidYMid meet" className="opacity-55 mix-blend-screen" />
      {regions.map((region) => <path key={region.id} id={region.id} data-muscle={region.muscle} d={region.d} fill="#c94752" fillOpacity="0.56" fillRule="evenodd" stroke="#f27b83" strokeOpacity="0.42" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />)}
    </svg>
    <figcaption className="w-full truncate text-center text-[9px] font-medium capitalize text-white/65">{focus === "Full body" ? "Full body focus" : `${focus} focus`}</figcaption>
  </figure>;
}
