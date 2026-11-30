import type { Exercise } from "@bryllim/workout-guide";

const FRONT_GROUPS: Record<string, string[]> = {
  chest: ["Chest"], shoulders: ["Shoulders"], arms: ["Biceps", "Triceps", "Forearms"],
  core: ["Core", "Abs"], legs: ["Legs", "Quads", "Adductors", "Hips"], calves: ["Calves"],
};
const BACK_GROUPS: Record<string, string[]> = {
  shoulders: ["Shoulders", "Rear Delts"], arms: ["Biceps", "Triceps", "Forearms"],
  back: ["Back", "Upper Back", "Lower Back", "Lats", "Posterior Chain"],
  glutes: ["Glutes", "Hips"], legs: ["Legs", "Hamstrings", "Quads", "Adductors"], calves: ["Calves"], core: ["Core"],
};

export function WorkoutBodyMap({ exercises }: { exercises: readonly Exercise[] }) {
  const worked = new Set(exercises.flatMap((exercise) => [exercise.primaryMuscle, ...exercise.secondaryMuscles]).map((muscle) => muscle.toLowerCase()));
  const active = (groups: Record<string, string[]>, key: string) => groups[key].some((muscle) => worked.has(muscle.toLowerCase()));
  const body = "#303641";
  const edge = "#596170";
  const rest = "#353b46";
  const hit = "#687180";
  const view = (back: boolean, index: number) => {
    const groups = back ? BACK_GROUPS : FRONT_GROUPS;
    const x = index === 0 ? 47 : 153;
    const muscleFill = (key: string) => active(groups, key) ? hit : rest;
    return <g key={index} transform={`translate(${x} 0)`} stroke={edge} strokeWidth="1.2" strokeLinejoin="round">
      <path fill={body} d="M43 17c-7 0-11 6-11 14v8l-6 9 4 11 8 6 1 10-12 5c-6 3-9 8-11 16l-7 36-4 28c-1 5 1 8 4 8 3 0 5-3 7-8l9-29-3 34 4 23-1 48c0 5 2 8 5 8s5-3 5-7l4-46 5-25 2-16 2 16 5 25 4 46c0 4 2 7 5 7s5-3 5-8l-1-48 4-23-3-34 9 29c2 5 4 8 7 8 3 0 5-3 4-8l-4-28-7-36c-2-8-5-13-11-16l-12-5 1-10 8-6 4-11-6-9v-8c0-8-4-14-11-14H43Z"/>
      <ellipse cx="54" cy="31" rx="8" ry="13" fill={body} />
      <path d="M49 43h10l2 13-7 6-7-6 2-13Z" fill={body}/>
      <path d="M36 75c6 1 12-1 17-5l-1 37-10 14-7-18 1-28Zm36 0c-6 1-12-1-17-5l1 37 10 14 7-18-1-28Z" fill={muscleFill("arms")}/>
      {back ? <>
        <path d="M47 59c4-4 10-5 14-4l7 13-14 15-9-12 2-12Zm14-4c4-1 10 0 14 4l2 12-9 12-14-15 7-13Z" fill={muscleFill("shoulders")}/>
        <path d="m47 68 14 7v33l-14 12-8-17 2-22 6-13Zm14 7 14-7 6 13 2 22-8 17-14-12V75Z" fill={muscleFill("back")}/>
        <path d="M46 119c5-4 10-5 15-3v22c-6 3-13 2-18-4l3-15Zm30 0c-5-4-10-5-15-3v22c6 3 13 2 18-4l-3-15Z" fill={muscleFill("glutes")}/>
        <path d="m44 140 17-2-3 36-7 21-8-25 1-30Zm34 0-17-2 3 36 7 21 8-25-1-30Z" fill={muscleFill("legs")}/>
      </> : <>
        <path d="M47 62c4-3 9-4 14-3l3 15-10 7c-6-2-10-6-12-11l5-8Zm14-3c5-1 10 0 14 3l5 8c-2 5-6 9-12 11l-10-7 3-15Z" fill={muscleFill("shoulders")}/>
        <path d="M54 78h7v15l-12 5-6-13 11-7Zm7 0h7l11 7-6 13-12-5V78Z" fill={muscleFill("chest")}/>
        <path d="m49 97 12 1v14l-12 5-4-11 4-9Zm24 0-12 1v14l12 5 4-11-4-9Z" fill={muscleFill("core")}/>
        <path d="m47 120 14-4 2 31-7 25-9-21v-31Zm28 0-14-4-2 31 7 25 9-21v-31Z" fill={muscleFill("legs")}/>
      </>}
      <path d="m44 173 10 1-3 25-6 28-5 2 1-31 3-25Zm30 0-10 1 3 25 6 28 5 2-1-31-3-25Z" fill={muscleFill(back ? "calves" : "calves")}/>
    </g>;
  };
  return <svg viewBox="0 0 300 280" preserveAspectRatio="xMidYMid meet" role="img" aria-label={`Front and back muscle map. Worked muscles: ${[...worked].join(", ") || "none yet"}`} className="block h-[120px] w-full" xmlns="http://www.w3.org/2000/svg">
    <rect width="300" height="280" fill="#17191d"/>
    {view(false, 0)}{view(true, 1)}
  </svg>;
}
