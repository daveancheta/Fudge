"use client";

import { useEffect, useState } from "react";
import { getAssetUrl, type Exercise } from "@bryllim/workout-guide";

const FRAME_LOOP = [1, 2, 3, 2] as const;

export function ExerciseFrames({ exercise, nextExercise, animate = true, size = "large" }: {
  exercise: Exercise;
  nextExercise?: Exercise;
  animate?: boolean;
  size?: "large" | "small";
}) {
  const [loopIndex, setLoopIndex] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);
  const frame = animate ? FRAME_LOOP[loopIndex] : 1;
  const src = getAssetUrl(exercise.slug, frame);
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    setLoopIndex(0);
    if (!animate || reducedMotion) return;
    const timer = window.setInterval(() => setLoopIndex((index) => (index + 1) % FRAME_LOOP.length), 600);
    return () => window.clearInterval(timer);
  }, [exercise.slug, animate, reducedMotion]);
  useEffect(() => {
    if (!nextExercise) return;
    for (const nextFrame of [1, 2, 3] as const) {
      const url = getAssetUrl(nextExercise.slug, nextFrame);
      if (!url) continue;
      const image = new Image();
      image.src = url;
    }
  }, [nextExercise]);
  return <img src={src ?? ""} alt={`${exercise.name} exercise demonstration, frame ${frame} of 3`} width={size === "large" ? 256 : 88} height={size === "large" ? 256 : 88} loading="eager" decoding="async" className={`${size === "large" ? "size-full" : "size-[72px]"} shrink-0 object-contain`} />;
}
