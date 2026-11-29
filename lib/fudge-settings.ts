export type FudgeSettings = {
  islandStyle: "classic" | "floating";
  waveColor: string;
  randomWaveColor: boolean;
  animateWave: boolean;
};

export const DEFAULT_FUDGE_SETTINGS: FudgeSettings = {
  islandStyle: "classic",
  waveColor: "#ff637d",
  randomWaveColor: true,
  animateWave: true,
};
