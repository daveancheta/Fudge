import { describe, expect, it } from "vitest";
import { getExercise, searchExercises } from "@bryllim/workout-guide";
import { exerciseCountForMinutes, getPrescription, orderExercises, suggestNextLoad, swapExercise } from "./engine";

describe("workout engine", () => {
  it("orders multi-muscle movements before single-muscle movements and alternates primary muscles", () => {
    const bench = getExercise("bench-press");
    const row = getExercise("barbell-row");
    const extension = getExercise("leg-extension");
    expect(bench).not.toBeNull();
    expect(row).not.toBeNull();
    expect(extension).not.toBeNull();
    const ordered = orderExercises([extension!, bench!, row!]);
    expect(ordered.slice(0, 2).every((exercise) => exercise.secondaryMuscles.length > 0)).toBe(true);
    expect(ordered[0].primaryMuscle).not.toBe(ordered[1].primaryMuscle);
    expect(ordered.at(-1)?.id).toBe(extension!.id);
  });

  it("returns the requested goal prescriptions", () => {
    expect(getPrescription("strength")).toEqual({ sets: 4, repRange: [3, 6], restSeconds: 150 });
    expect(getPrescription("muscle")).toEqual({ sets: 3, repRange: [8, 12], restSeconds: 75 });
    expect(getPrescription("fatloss")).toEqual({ sets: 3, repRange: [12, 15], restSeconds: 40 });
  });

  it("maps the supported session lengths to exercise counts", () => {
    expect(exerciseCountForMinutes(15)).toBe(4);
    expect(exerciseCountForMinutes(30)).toBe(6);
    expect(exerciseCountForMinutes(45)).toBe(8);
  });

  it("increases load only after every set reaches the top of the range", () => {
    expect(suggestNextLoad([{ repRange: [8, 12], sets: [{ reps: 12, load: 30 }, { reps: 12, load: 30 }, { reps: 12, load: 30 }] }])).toBe(32.5);
    expect(suggestNextLoad([{ repRange: [8, 12], sets: [{ reps: 12, load: 30 }, { reps: 11, load: 30 }, { reps: 12, load: 30 }] }])).toBe(30);
    expect(suggestNextLoad([])).toBe(0);
  });

  it("swaps for a different exercise with the same primary muscle and compatible equipment", () => {
    const bench = getExercise("bench-press");
    expect(bench).not.toBeNull();
    const pool = searchExercises("chest", { equipment: "Barbell" });
    const swapped = swapExercise(bench!, pool);
    expect(swapped).not.toBeNull();
    expect(swapped?.id).not.toBe(bench!.id);
    expect(swapped?.primaryMuscle).toBe(bench!.primaryMuscle);
    expect(swapped?.equipment).toBe(bench!.equipment);
  });
});
