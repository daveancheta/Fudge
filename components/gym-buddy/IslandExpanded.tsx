"use client";

import { useEffect, useState } from "react";
import { generateWorkout, getPrescription } from "@/lib/workout/engine";
import { getRestSecondsRemaining, type WorkoutAction, type WorkoutState } from "@/lib/workout/store";
import { SetupForm } from "./SetupForm";
import { WorkoutPreview } from "./WorkoutPreview";
import { ExerciseView } from "./ExerciseView";
import { RestView } from "./RestView";
import { SummaryView } from "./SummaryView";

export function IslandExpanded({ workout, dispatch, onCollapse, onDone }: {
  workout: WorkoutState;
  dispatch: (action: WorkoutAction) => void;
  onCollapse: () => void;
  onDone: () => void;
}) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.preventDefault(); onCollapse(); }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onCollapse]);

  const build = () => {
    const recentExerciseIds = workout.history.slice(-4).flatMap((entry) => entry.exerciseIds);
    const generated = generateWorkout({ ...workout.settings, recentExerciseIds });
    dispatch({ type: "preview", exercises: generated });
  };

  if (workout.screen === "setup") return <SetupForm settings={workout.settings} onChange={(settings) => dispatch({ type: "settings", settings })} onPreview={build} />;
  if (workout.screen === "preview") return <WorkoutPreview
    settings={workout.settings}
    exercises={workout.exercises}
    onStart={() => dispatch({ type: "start", now: Date.now() })}
    onRegenerate={build}
    onBack={() => dispatch({ type: "done" })}
    onSwap={(index, exercise) => dispatch({ type: "swap", index, exercise })}
  />;
  if (workout.screen === "exercise") {
    const exercise = workout.exercises[workout.currentExerciseIndex];
    if (!exercise) return <SetupForm settings={workout.settings} onChange={(settings) => dispatch({ type: "settings", settings })} onPreview={build} />;
    return <ExerciseView
      exercise={exercise}
      nextExercise={workout.exercises[workout.currentExerciseIndex + 1]}
      goal={workout.settings.goal}
      setNumber={workout.setNumber}
      exerciseIndex={workout.currentExerciseIndex}
      exerciseCount={workout.exercises.length}
      paused={workout.pausedAt !== null}
      history={workout.history}
      currentSets={workout.exerciseResults[exercise.id] ?? []}
      onDoneSet={(reps, load) => dispatch({ type: "complete-set", reps, load, now: Date.now() })}
      onSkip={() => dispatch({ type: "skip-exercise", now: Date.now() })}
      onBack={() => dispatch({ type: "back-to-preview" })}
      onTogglePause={() => dispatch({ type: "toggle-pause", now: Date.now() })}
    />;
  }
  if (workout.screen === "rest") {
    const next = workout.restTarget === "next-exercise"
      ? workout.exercises[workout.currentExerciseIndex + 1] ?? workout.exercises[workout.currentExerciseIndex]
      : workout.exercises[workout.currentExerciseIndex];
    if (!next) return null;
    return <RestView
      secondsRemaining={getRestSecondsRemaining(workout, now)}
      duration={getPrescription(workout.settings.goal).restSeconds}
      nextExercise={next}
      paused={workout.pausedAt !== null}
      onAdd={() => dispatch({ type: "rest-add", seconds: 15, now: Date.now() })}
      onSkip={() => dispatch({ type: "rest-skip", now: Date.now() })}
      onTogglePause={() => dispatch({ type: "toggle-pause", now: Date.now() })}
    />;
  }
  if (workout.screen === "summary" && workout.summary) return <SummaryView summary={workout.summary} onDone={onDone} />;
  return <SetupForm settings={workout.settings} onChange={(settings) => dispatch({ type: "settings", settings })} onPreview={build} />;
}
