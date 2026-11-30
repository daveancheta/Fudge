"use client";

import { useEffect, useReducer } from "react";
import type { Exercise } from "@bryllim/workout-guide";
import { DEFAULT_WORKOUT_SETTINGS, getPrescription, type WorkoutSettings } from "./engine";

const STORAGE_KEY = "fudge-gym-buddy-v1";

export type WorkoutScreen = "setup" | "preview" | "exercise" | "rest" | "summary";
export type CompletedSet = { reps: number; load: number; completedAt: number };
export type WorkoutHistoryEntry = {
  id: string;
  goal: WorkoutSettings["goal"];
  exerciseIds: string[];
  exerciseNames: Record<string, string>;
  exerciseResults: Record<string, CompletedSet[]>;
  setsCompleted: number;
  startedAt: number;
  endedAt: number;
  durationSeconds: number;
  muscles: string[];
  newBests: Array<{ exerciseId: string; name: string; load: number }>;
};
export type WorkoutState = {
  screen: WorkoutScreen;
  settings: WorkoutSettings;
  exercises: Exercise[];
  currentExerciseIndex: number;
  setNumber: number;
  completedSets: number;
  startedAt: number | null;
  endedAt: number | null;
  pausedAt: number | null;
  pausedDurationMs: number;
  restEndsAt: number | null;
  restPausedRemainingMs: number;
  restTarget: "same-exercise" | "next-exercise";
  exerciseResults: Record<string, CompletedSet[]>;
  history: WorkoutHistoryEntry[];
  summary: WorkoutHistoryEntry | null;
};

export type WorkoutAction =
  | { type: "restore"; state: WorkoutState }
  | { type: "settings"; settings: Partial<WorkoutSettings> }
  | { type: "preview"; exercises: Exercise[] }
  | { type: "regenerate"; exercises: Exercise[] }
  | { type: "swap"; index: number; exercise: Exercise }
  | { type: "start"; now: number }
  | { type: "complete-set"; reps: number; load: number; now: number }
  | { type: "skip-exercise"; now: number }
  | { type: "back-to-preview" }
  | { type: "rest-done"; now: number }
  | { type: "rest-skip"; now: number }
  | { type: "rest-add"; seconds: number; now: number }
  | { type: "toggle-pause"; now: number }
  | { type: "done" };

function emptyState(settings = DEFAULT_WORKOUT_SETTINGS, history: WorkoutHistoryEntry[] = []): WorkoutState {
  return {
    screen: "setup", settings, exercises: [], currentExerciseIndex: 0, setNumber: 1, completedSets: 0,
    startedAt: null, endedAt: null, pausedAt: null, pausedDurationMs: 0, restEndsAt: null,
    restPausedRemainingMs: 0, restTarget: "same-exercise", exerciseResults: {}, history, summary: null,
  };
}

function readSavedState() {
  if (typeof window === "undefined") return emptyState();
  try {
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "null") as { settings?: Partial<WorkoutSettings>; history?: WorkoutHistoryEntry[] } | null;
    return emptyState({ ...DEFAULT_WORKOUT_SETTINGS, ...saved?.settings }, Array.isArray(saved?.history) ? saved.history : []);
  } catch {
    return emptyState();
  }
}

function elapsedSeconds(state: WorkoutState, now: number) {
  if (!state.startedAt) return 0;
  const activePause = state.pausedAt === null ? 0 : now - state.pausedAt;
  return Math.max(0, Math.floor((now - state.startedAt - state.pausedDurationMs - activePause) / 1000));
}

function finishWorkout(state: WorkoutState, now: number): WorkoutState {
  const startedAt = state.startedAt ?? now;
  const completedExerciseIds = Object.keys(state.exerciseResults).filter((exerciseId) => state.exerciseResults[exerciseId].length > 0);
  const completedExercises = state.exercises.filter((exercise) => completedExerciseIds.includes(exercise.id));
  const exerciseNames = Object.fromEntries(completedExercises.map((exercise) => [exercise.id, exercise.name]));
  const muscles = [...new Set(completedExercises.flatMap((exercise) => [exercise.primaryMuscle, ...exercise.secondaryMuscles]))];
  const newBests: WorkoutHistoryEntry["newBests"] = [];
  for (const [exerciseId, sets] of Object.entries(state.exerciseResults)) {
    const bestLoad = Math.max(0, ...sets.map((set) => set.load));
    const previousBest = Math.max(0, ...state.history.flatMap((entry) => entry.exerciseResults[exerciseId] ?? []).map((set) => set.load));
    if (bestLoad > previousBest && bestLoad > 0) newBests.push({ exerciseId, name: exerciseNames[exerciseId] ?? exerciseId, load: bestLoad });
  }
  const entry: WorkoutHistoryEntry = {
    id: `${startedAt}-${now}`,
    goal: state.settings.goal,
    exerciseIds: completedExerciseIds,
    exerciseNames,
    exerciseResults: state.exerciseResults,
    setsCompleted: state.completedSets,
    startedAt,
    endedAt: now,
    durationSeconds: elapsedSeconds(state, now),
    muscles,
    newBests,
  };
  return { ...state, screen: "summary", endedAt: now, pausedAt: null, restEndsAt: null, summary: entry, history: [...state.history, entry] };
}

function advanceFromRest(state: WorkoutState): WorkoutState {
  if (state.restTarget === "next-exercise") {
    const nextIndex = state.currentExerciseIndex + 1;
    if (nextIndex >= state.exercises.length) return { ...state, screen: "summary", restEndsAt: null, restPausedRemainingMs: 0 };
    return { ...state, screen: "exercise", currentExerciseIndex: nextIndex, setNumber: 1, restEndsAt: null, restPausedRemainingMs: 0 };
  }
  return { ...state, screen: "exercise", setNumber: state.setNumber + 1, restEndsAt: null, restPausedRemainingMs: 0 };
}

export function workoutReducer(state: WorkoutState, action: WorkoutAction): WorkoutState {
  switch (action.type) {
    case "restore": return { ...state, settings: action.state.settings, history: action.state.history };
    case "settings": return { ...state, settings: { ...state.settings, ...action.settings } };
    case "preview": return { ...state, screen: "preview", exercises: action.exercises, currentExerciseIndex: 0, setNumber: 1, completedSets: 0, exerciseResults: {}, summary: null };
    case "regenerate": return { ...state, screen: "preview", exercises: action.exercises, currentExerciseIndex: 0, setNumber: 1, completedSets: 0, exerciseResults: {}, summary: null };
    case "swap": return { ...state, exercises: state.exercises.map((exercise, index) => index === action.index ? action.exercise : exercise) };
    case "start": return { ...state, screen: "exercise", currentExerciseIndex: 0, setNumber: 1, completedSets: 0, startedAt: action.now, endedAt: null, pausedAt: null, pausedDurationMs: 0, restEndsAt: null, restPausedRemainingMs: 0, exerciseResults: {}, summary: null };
    case "complete-set": {
      const exercise = state.exercises[state.currentExerciseIndex];
      if (!exercise) return state;
      const previousSets = state.exerciseResults[exercise.id] ?? [];
      const exerciseResults = { ...state.exerciseResults, [exercise.id]: [...previousSets, { reps: action.reps, load: action.load, completedAt: action.now }] };
      const completedSets = state.completedSets + 1;
      const prescription = getPrescription(state.settings.goal);
      const isLastSet = state.setNumber >= prescription.sets;
      const isLastExercise = state.currentExerciseIndex >= state.exercises.length - 1;
      const next = { ...state, exerciseResults, completedSets };
      if (isLastSet && isLastExercise) return finishWorkout(next, action.now);
      return {
        ...next,
        screen: "rest",
        restEndsAt: action.now + prescription.restSeconds * 1000,
        restPausedRemainingMs: 0,
        restTarget: isLastSet ? "next-exercise" : "same-exercise",
      };
    }
    case "skip-exercise": {
      const nextIndex = state.currentExerciseIndex + 1;
      if (nextIndex >= state.exercises.length) return finishWorkout(state, action.now);
      return { ...state, screen: "exercise", currentExerciseIndex: nextIndex, setNumber: 1, restEndsAt: null, restPausedRemainingMs: 0 };
    }
    case "back-to-preview": return { ...emptyState(state.settings, state.history), screen: "preview", exercises: state.exercises };
    case "rest-done":
      if (state.screen !== "rest" || state.pausedAt !== null || state.restEndsAt === null || action.now < state.restEndsAt) return state;
      return advanceFromRest(state);
    case "rest-skip": return state.screen === "rest" ? advanceFromRest(state) : state;
    case "rest-add":
      if (state.screen !== "rest") return state;
      return state.pausedAt === null
        ? { ...state, restEndsAt: (state.restEndsAt ?? action.now) + action.seconds * 1000 }
        : { ...state, restPausedRemainingMs: state.restPausedRemainingMs + action.seconds * 1000 };
    case "toggle-pause":
      if (state.pausedAt !== null) {
        const elapsedPause = Math.max(0, action.now - state.pausedAt);
        return { ...state, pausedAt: null, pausedDurationMs: state.pausedDurationMs + elapsedPause, restEndsAt: state.screen === "rest" ? action.now + state.restPausedRemainingMs : state.restEndsAt, restPausedRemainingMs: 0 };
      }
      if (state.screen !== "exercise" && state.screen !== "rest") return state;
      return { ...state, pausedAt: action.now, restPausedRemainingMs: state.screen === "rest" ? Math.max(0, (state.restEndsAt ?? action.now) - action.now) : 0, restEndsAt: state.screen === "rest" ? null : state.restEndsAt };
    case "done": return emptyState(state.settings, state.history);
  }
}

export function useWorkoutStore() {
  const [state, dispatch] = useReducer(workoutReducer, emptyState());
  useEffect(() => { dispatch({ type: "restore", state: readSavedState() }); }, []);
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ settings: state.settings, history: state.history }));
    } catch { /* The current workout remains usable if storage is unavailable. */ }
  }, [state.settings, state.history]);
  return { state, dispatch };
}

export function getWorkoutElapsedSeconds(state: WorkoutState, now: number) {
  return elapsedSeconds(state, now);
}

export function getRestSecondsRemaining(state: WorkoutState, now: number) {
  if (state.pausedAt !== null) return Math.ceil(state.restPausedRemainingMs / 1000);
  if (state.restEndsAt === null) return 0;
  return Math.max(0, Math.ceil((state.restEndsAt - now) / 1000));
}
