export const ISLAND_THEMES = [
  { id: "classic", name: "Classic Black", bg: "#0b0b0c", fg: "#ffffff", accent: "#2ecc71" },
  { id: "white", name: "Clean White", bg: "#ffffff", fg: "#0b0b0c", accent: "#16a34a" },
  { id: "midnight", name: "Midnight Blue", bg: "#0f1b3d", fg: "#e6edff", accent: "#4da3ff" },
  { id: "sunset", name: "Sunset", bg: "#2a1210", fg: "#fff1e6", accent: "#ff7a45" },
  { id: "violet", name: "Violet", bg: "#1a1033", fg: "#f1e9ff", accent: "#b388ff" },
  { id: "emerald", name: "Emerald", bg: "#06231c", fg: "#e8fff6", accent: "#34d399" },
] as const;

export type IslandThemeId = (typeof ISLAND_THEMES)[number]["id"];
export type IslandTheme = (typeof ISLAND_THEMES)[number];

export function isIslandThemeId(value: unknown): value is IslandThemeId {
  return typeof value === "string" && ISLAND_THEMES.some((theme) => theme.id === value);
}

export function getIslandTheme(id: IslandThemeId): IslandTheme {
  return ISLAND_THEMES.find((theme) => theme.id === id) ?? ISLAND_THEMES[0];
}
