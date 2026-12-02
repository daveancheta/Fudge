const MODIFIER_ORDER = ["Ctrl", "Alt", "Shift", "Meta"] as const;
const RESERVED_HOTKEYS = ["Escape", "Space", "F9"] as const;

export function normalizeHotkey(value: string): string | null {
  const parts = value.split("+").map((part) => part.trim()).filter(Boolean);
  if (parts.length === 0) return null;

  const modifiers = new Set<string>();
  let key = "";
  for (const part of parts) {
    const modifier = MODIFIER_ORDER.find((item) => item.toLowerCase() === part.toLowerCase());
    if (modifier) {
      modifiers.add(modifier);
      continue;
    }
    if (key) return null;
    key = part.length === 1 ? part.toUpperCase() : part;
  }
  if (!key || /^(Control|Alt|Shift|Meta)$/i.test(key)) return null;
  return [...MODIFIER_ORDER.filter((modifier) => modifiers.has(modifier)), key].join("+");
}

export function hotkeyFromEvent(event: KeyboardEvent): string | null {
  if (["Control", "Alt", "Shift", "Meta"].includes(event.key)) return null;
  const key = event.key === " " ? "Space" : event.key.length === 1 ? event.key.toUpperCase() : event.key;
  const modifiers = [
    event.ctrlKey ? "Ctrl" : "",
    event.altKey ? "Alt" : "",
    event.shiftKey ? "Shift" : "",
    event.metaKey ? "Meta" : "",
  ].filter(Boolean);
  return normalizeHotkey([...modifiers, key].join("+"));
}

export function findHotkeyConflict(value: string, existing: readonly string[] = RESERVED_HOTKEYS): string | null {
  const candidate = normalizeHotkey(value);
  if (!candidate) return "Enter a valid key combination.";
  const conflict = existing.find((item) => normalizeHotkey(item) === candidate);
  return conflict ? `${conflict} is already used by an Island control.` : null;
}

export function hotkeyMatchesEvent(shortcut: string, event: KeyboardEvent): boolean {
  const target = event.target;
  if (typeof HTMLElement !== "undefined" && target instanceof HTMLElement
    && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))) return false;
  return normalizeHotkey(shortcut) === hotkeyFromEvent(event);
}
