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
        ...BODY_REGIONS.filter((region) => region.id.startsWith("calf-front-") && region.id !== "calf-front-right-lower"),
        ...BODY_REGIONS.filter((region) => region.id.startsWith("calf-back-") && (region.id.endsWith("-inner") || region.id.endsWith("-lower"))),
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
  const calfCoverage = isCalfFocus ? [
    { id: "calf-front-left-coverage", d: "M198 932 L226 929 L241 942 L251 970 L258 1003 L255 1037 L246 1073 L239 1111 L239 1155 L237 1185 L231 1199 L220 1202 L208 1199 L203 1176 L199 1141 L191 1100 L181 1061 L176 1028 L180 993 L187 959Z" },
    { id: "calf-front-right-coverage", d: "M297 930 L321 934 L337 953 L344 984 L343 1018 L337 1052 L328 1091 L324 1130 L322 1171 L317 1195 L308 1202 L298 1202 L292 1180 L291 1146 L287 1107 L278 1067 L270 1030 L271 997 L279 965Z" },
    { id: "calf-back-left-coverage", d: "M796 940 L824 940 L838 954 L846 985 L848 1020 L842 1056 L833 1090 L827 1120 L826 1153 L832 1176 L827 1193 L820 1200 L808 1200 L799 1190 L800 1175 L802 1150 L797 1119 L785 1082 L777 1045 L778 1007 L785 971Z" },
    { id: "calf-back-right-coverage", d: "M916 940 L933 942 L942 968 L947 1006 L945 1042 L936 1080 L927 1118 L925 1150 L928 1176 L923 1193 L915 1200 L900 1200 L892 1190 L893 1175 L896 1150 L891 1118 L882 1080 L875 1044 L875 1005 L883 970 L895 950Z" },
  ] : [];

  return <figure aria-label={`${focus} focus body map`} className="flex h-full min-h-[280px] min-w-0 flex-col items-center justify-between overflow-hidden rounded-xl border border-white/[0.08] bg-[#17191d] px-2 pb-2 pt-1">
    <svg viewBox="0 0 1126 1397" preserveAspectRatio="xMidYMid meet" role="img" aria-label={`Front and back anatomy with ${focus} highlighted`} className="min-h-0 w-full flex-1">
      <image href="/body.png" x="0" y="0" width="1126" height="1397" preserveAspectRatio="xMidYMid meet" className="opacity-55 mix-blend-screen" />
      <defs>
        <filter id="focus-glow" x="-35%" y="-20%" width="170%" height="140%" colorInterpolationFilters="sRGB"><feGaussianBlur stdDeviation="7" result="blur" /><feFlood floodColor="#ff302b" floodOpacity="0.78" /><feComposite in2="blur" operator="in" /><feMerge><feMergeNode /><feMergeNode in="SourceGraphic" /></feMerge></filter>
        {isCalfFocus && <clipPath id="front-calf-clip"><path d="M200 932 L225 932 L245 955 L254 990 L258 1025 L251 1060 L242 1100 L237 1140 L237 1175 L231 1194 L212 1194 L206 1175 L201 1140 L192 1100 L182 1060 L176 1025 L180 990 L188 955Z M298 932 L320 932 L339 955 L346 990 L347 1025 L339 1060 L331 1100 L324 1140 L323 1175 L316 1194 L297 1194 L291 1175 L290 1140 L285 1100 L276 1060 L269 1025 L270 990 L279 955Z" /></clipPath>}
      </defs>
      {calfCoverage.map((region) => <path key={region.id} id={region.id} data-muscle="calves" d={region.d} fill="#ff302b" fillOpacity="0.82" stroke="#ff8d77" strokeOpacity="0.9" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" filter="url(#focus-glow)" clipPath={region.id.startsWith("calf-front-") ? "url(#front-calf-clip)" : undefined} />)}
      {regions.map((region) => <path key={region.id} id={region.id} data-muscle={region.muscle} d={region.d} fill="#ff302b" fillOpacity="0.82" fillRule="evenodd" stroke="#ff8d77" strokeOpacity="0.9" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" filter="url(#focus-glow)" clipPath={isCalfFocus && region.id.startsWith("calf-front-") ? "url(#front-calf-clip)" : undefined} />)}
    </svg>
    <figcaption className="w-full truncate text-center text-[9px] font-medium capitalize text-white/65">{focus === "Full body" ? "Full body focus" : `${focus} focus`}</figcaption>
  </figure>;
}
