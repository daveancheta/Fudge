import { describe, expect, it } from "vitest";
import { findHotkeyConflict, hotkeyFromEvent, hotkeyMatchesEvent, normalizeHotkey } from "./hotkeys";

describe("hotkey normalization and conflicts", () => {
  it("normalizes modifier order and letter case", () => {
    expect(normalizeHotkey("shift+alt+e")).toBe("Alt+Shift+E");
    expect(normalizeHotkey("Ctrl++")).toBeNull();
  });

  it("detects reserved Island shortcuts", () => {
    expect(findHotkeyConflict("F9")).toContain("already used");
    expect(findHotkeyConflict("Alt+Shift+E")).toBeNull();
  });

  it("matches the complete key chord and ignores typing fields", () => {
    const event = {
      key: "e",
      altKey: true,
      shiftKey: true,
      ctrlKey: false,
      metaKey: false,
      target: null,
    } as KeyboardEvent;
    expect(hotkeyFromEvent(event)).toBe("Alt+Shift+E");
    expect(hotkeyMatchesEvent("Alt+Shift+E", event)).toBe(true);
  });
});
