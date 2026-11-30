"use client";

import { BODY_REGIONS } from "./WorkoutBodyRegions";
import { FOCUS_BODY_REGIONS } from "./WorkoutFocusRegions";

const FOCUS_MUSCLES: Record<string, readonly string[]> = {
  push: ["chest", "shoulders", "rear-delts", "triceps"],
  pull: ["upper-back", "lower-back", "lats", "rear-delts", "biceps", "forearms"],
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
const FOCUS_ALIASES: Record<string, string> = {
  body: "full body",
  "full-body": "full body",
  quad: "quads",
  calf: "calves",
  shoulder: "shoulders",
  "pull body": "pull",
  "push body": "push",
};

export function getBodyRegionsForFocus(focus: string) {
  const rawKey = focus.trim().toLowerCase().replace(/\s*\(muscle\)$/, "");
  const key = FOCUS_ALIASES[rawKey] ?? rawKey;
  if (key === "full body") return FOCUS_BODY_REGIONS.filter((region) => region.id === "focus-full-body");

  if (key === "quads" || key === "calves" || key === "shoulders") {
    const tracedRegions = FOCUS_BODY_REGIONS.filter((region) => region.muscle === key);
    if (key === "calves") {
      return [
        ...tracedRegions,
        ...BODY_REGIONS.filter((region) => region.id.startsWith("calf-front-")),
      ];
    }
    return tracedRegions;
  }

  if (key === "legs") {
    return [
      ...FOCUS_BODY_REGIONS.filter((region) => region.muscle === "quads" || region.muscle === "calves"),
      ...BODY_REGIONS.filter((region) => region.muscle === "glutes" || region.muscle === "hamstrings"),
      ...BODY_REGIONS.filter((region) => REGION_ALIASES.adductors.includes(region.id)),
    ];
  }

  if (key === "push") {
    return [
      ...FOCUS_BODY_REGIONS.filter((region) => region.muscle === "shoulders"),
      ...BODY_REGIONS.filter((region) => region.muscle === "chest" || region.muscle === "triceps"),
    ];
  }

  const muscles = new Set(FOCUS_MUSCLES[key] ?? [key.replaceAll(" ", "-")]);
  const regionAliases = new Set(REGION_ALIASES[key] ?? []);
  return BODY_REGIONS.filter((region) => muscles.has(region.muscle) || regionAliases.has(region.id));
}

export function WorkoutBodyMap({ focus }: { focus: string }) {
  const regions = getBodyRegionsForFocus(focus);
  const normalizedFocus = focus.trim().toLowerCase().replace(/\s*\(muscle\)$/, "");
  const isCalfFocus = (FOCUS_ALIASES[normalizedFocus] ?? normalizedFocus) === "calves";
  const frontCalfCoverage = isCalfFocus ? [
    { id: "calf-front-left-coverage", d: "M202 936 L224 934 L239 944 L247 971 L251 1006 L247 1043 L239 1082 L234 1122 L236 1164 L231 1190 L223 1197 L214 1190 L208 1161 L205 1122 L197 1082 L189 1044 L187 1010 L191 977Z" },
    { id: "calf-front-right-coverage", d: "M299 934 L319 936 L331 951 L336 981 L334 1015 L328 1053 L321 1094 L318 1135 L318 1170 L311 1193 L303 1198 L296 1186 L292 1155 L293 1117 L289 1077 L285 1038 L284 1003 L288 971Z" },
  ] : [];

  return <figure aria-label={`${focus} focus body map`} className="flex h-full min-h-[280px] min-w-0 flex-col items-center justify-between overflow-hidden rounded-xl border border-white/[0.08] bg-[#17191d] px-2 pb-2 pt-1">
    <svg viewBox="0 0 1126 1397" preserveAspectRatio="xMidYMid meet" role="img" aria-label={`Front and back anatomy with ${focus} highlighted`} className="min-h-0 w-full flex-1">
      <image href="/body.png" x="0" y="0" width="1126" height="1397" preserveAspectRatio="xMidYMid meet" className="opacity-55 mix-blend-screen" />
      <defs><filter id="focus-glow" x="-35%" y="-20%" width="170%" height="140%" colorInterpolationFilters="sRGB"><feGaussianBlur stdDeviation="7" result="blur" /><feFlood floodColor="#ff302b" floodOpacity="0.78" /><feComposite in2="blur" operator="in" /><feMerge><feMergeNode /><feMergeNode in="SourceGraphic" /></feMerge></filter></defs>
      {frontCalfCoverage.map((region) => <path key={region.id} id={region.id} data-muscle="calves" d={region.d} fill="#ff302b" fillOpacity="0.82" stroke="#ff8d77" strokeOpacity="0.9" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" filter="url(#focus-glow)" />)}
      {regions.map((region) => <path key={region.id} id={region.id} data-muscle={region.muscle} d={region.d} fill="#ff302b" fillOpacity="0.82" fillRule="evenodd" stroke="#ff8d77" strokeOpacity="0.9" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" filter="url(#focus-glow)" />)}
    </svg>
    <figcaption className="w-full truncate text-center text-[9px] font-medium capitalize text-white/65">{focus === "Full body" ? "Full body focus" : `${focus} focus`}</figcaption>
  </figure>;
}
