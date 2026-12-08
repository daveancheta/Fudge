"use client";

import styles from "./equalizer.module.css";
import type { CSSProperties } from "react";

type EqualizerProps = {
  isPlaying: boolean;
  bars?: number;
  color?: string;
};

/** Theme-aware, responsive now-playing equalizer. */
export function Equalizer({ isPlaying, bars = 20, color }: EqualizerProps) {
  return (
    <div
      aria-hidden="true"
      className={`${styles.equalizer} ${isPlaying ? styles.playing : styles.paused}`}
      style={color ? { "--eq-color": color } as CSSProperties : undefined}
    >
      {Array.from({ length: Math.max(1, bars) }, (_, index) => {
        const seed = (index * 37 + 17) % 100;
        const duration = 0.8 + ((index * 7) % 7) * 0.1;
        const delay = -((index * 11) % 14) / 10;
        const low = 0.18 + (seed % 18) / 100;
        const high = 0.58 + (seed % 40) / 100;
        const staticScale = 0.22 + (seed % 62) / 100;

        return (
          <span
            key={index}
            className={styles.bar}
            style={{
              "--eq-duration": `${duration}s`,
              "--eq-delay": `${delay}s`,
              "--eq-low": low,
              "--eq-high": Math.min(high, 1),
              "--eq-static": staticScale,
            } as CSSProperties}
          />
        );
      })}
    </div>
  );
}
