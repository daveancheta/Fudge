import { exercises } from "@bryllim/workout-guide";
import type { Exercise } from "@bryllim/workout-guide";

export type WorkoutGoal = "strength" | "muscle" | "fatloss";
export type WorkoutEquipment = "bodyweight" | "dumbbells" | "gym";
export type WorkoutFocus = "Full body" | "Push" | "Pull" | "Legs" | string;
export type RepRange = [number, number];
export type Prescription = { sets: number; repRange: RepRange; restSeconds: number };

export type WorkoutSettings = {
  goal: WorkoutGoal;
  focus: WorkoutFocus;
  equipment: WorkoutEquipment;
  minutes: 15 | 30 | 45;
};

export type ProgressionHistory = {
  repRange: RepRange;
  sets: Array<{ reps: number; load: number }>;
};

export const DEFAULT_WORKOUT_SETTINGS: WorkoutSettings = {
  goal: "muscle",
  focus: "Full body",
  equipment: "gym",
  minutes: 30,
};

export function getPrescription(goal: WorkoutGoal): Prescription {
  if (goal === "strength") return { sets: 4, repRange: [3, 6], restSeconds: 150 };
  if (goal === "fatloss") return { sets: 3, repRange: [12, 15], restSeconds: 40 };
  return { sets: 3, repRange: [8, 12], restSeconds: 75 };
}

export function exerciseCountForMinutes(minutes: number): number {
  if (minutes <= 15) return 4;
  if (minutes <= 30) return 6;
  return 8;
}

function isCompoundHeuristic(exercise: Exercise) {
  // The package has no compound/isolation field; multi-muscle movements are the closest available proxy.
  return exercise.secondaryMuscles.length > 0;
}

export function orderExercises(items: readonly Exercise[]): Exercise[] {
  const remaining = [...items];
  const ordered: Exercise[] = [];
  let previousMuscle = "";
  while (remaining.length) {
    const compounds = remaining.filter(isCompoundHeuristic);
    const tier = compounds.length ? compounds : remaining;
    const differentMuscle = tier.findIndex((item) => item.primaryMuscle !== previousMuscle);
    const [next] = remaining.splice(remaining.indexOf(tier[differentMuscle >= 0 ? differentMuscle : 0]), 1);
    ordered.push(next);
    previousMuscle = next.primaryMuscle;
  }
  return ordered;
}

const FOCUS_GROUPS: Record<string, string[]> = {
  push: ["Chest", "Shoulders", "Triceps"],
  pull: ["Back", "Upper Back", "Lower Back", "Lats", "Biceps", "Forearms", "Rear Delts"],
  legs: ["Legs", "Quads", "Glutes", "Hamstrings", "Calves", "Adductors", "Hips", "Posterior Chain"],
};

function equipmentMatches(exercise: Exercise, equipment: WorkoutEquipment) {
  if (equipment === "gym") return true;
  if (equipment === "dumbbells") return exercise.equipment === "Dumbbell";
  return exercise.equipment === "Bodyweight";
}

function isRepBased(exercise: Exercise) {
  return exercise.exerciseType !== "duration" && exercise.exerciseType !== "distance_duration";
}

export function generateWorkout({
  goal: _goal,
  focus,
  equipment,
  minutes,
  recentExerciseIds,
}: WorkoutSettings & { recentExerciseIds: readonly string[] }): Exercise[] {
  const focusGroups = FOCUS_GROUPS[focus.toLowerCase()];
  const muscleFilter = focusGroups ?? (focus === "Full body" ? null : [focus]);
  let candidates = exercises.filter((exercise) =>
    !exercise.isStretch &&
    isRepBased(exercise) &&
    equipmentMatches(exercise, equipment) &&
    (!muscleFilter || muscleFilter.some((muscle) => muscle.toLowerCase() === exercise.primaryMuscle.toLowerCase())),
  );
  const fresh = candidates.filter((exercise) => !recentExerciseIds.includes(exercise.id));
  if (fresh.length >= exerciseCountForMinutes(minutes)) candidates = fresh;

  const remaining = orderExercises(candidates);
  const selected: Exercise[] = [];
  const muscleCounts = new Map<string, number>();
  while (remaining.length && selected.length < exerciseCountForMinutes(minutes)) {
    const previous = selected.at(-1)?.primaryMuscle;
    const compounds = remaining.filter(isCompoundHeuristic);
    const tier = compounds.length ? compounds : remaining;
    let best = tier[0];
    let bestScore = Number.POSITIVE_INFINITY;
    tier.forEach((exercise) => {
      const frequency = muscleCounts.get(exercise.primaryMuscle) ?? 0;
      const score = frequency * 10 + (exercise.primaryMuscle === previous ? 1000 : 0);
      if (score < bestScore) { best = exercise; bestScore = score; }
    });
    const [next] = remaining.splice(remaining.indexOf(best), 1);
    selected.push(next);
    muscleCounts.set(next.primaryMuscle, (muscleCounts.get(next.primaryMuscle) ?? 0) + 1);
  }
  return selected;
}

function compatibleEquipment(left: string, right: string) {
  return left === right || (left === "Bodyweight" && right === "Bodyweight");
}

export function swapExercise(exercise: Exercise, pool: readonly Exercise[]): Exercise | null {
  const alternatives = pool.filter((candidate) =>
    candidate.id !== exercise.id &&
    candidate.primaryMuscle === exercise.primaryMuscle &&
    !candidate.isStretch &&
    compatibleEquipment(candidate.equipment, exercise.equipment),
  );
  if (!alternatives.length) return null;
  return orderExercises(alternatives)[0];
}

export function suggestNextLoad(history: readonly ProgressionHistory[]): number {
  const latest = history.at(-1);
  if (!latest?.sets.length) return 0;
  const load = latest.sets.at(-1)?.load ?? 0;
  const hitEveryTopRep = latest.sets.every((set) => set.reps >= latest.repRange[1]);
  if (!hitEveryTopRep || load <= 0) return load;
  return load + (load >= 50 ? 5 : 2.5);
}

export function getWorkoutExercises(settings: WorkoutSettings) {
  return exercises.filter((exercise) => equipmentMatches(exercise, settings.equipment) && !exercise.isStretch && isRepBased(exercise));
}
