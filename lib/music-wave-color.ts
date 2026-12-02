export function getThemeMatchedTrackWaveColor(accent: string, background: string, trackIdentity: string) {
  const toRgb = (hex: string): [number, number, number] => {
    const match = hex.match(/^#([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i);
    return match
      ? [Number.parseInt(match[1], 16) / 255, Number.parseInt(match[2], 16) / 255, Number.parseInt(match[3], 16) / 255]
      : [0, 0, 0];
  };
  const [r, g, b] = toRgb(accent);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  let hue = 0;
  if (delta !== 0) {
    if (max === r) hue = 60 * (((g - b) / delta) % 6);
    else if (max === g) hue = 60 * ((b - r) / delta + 2);
    else hue = 60 * ((r - g) / delta + 4);
  }

  const [bgR, bgG, bgB] = toRgb(background);
  const backgroundLightness = 0.2126 * bgR + 0.7152 * bgG + 0.0722 * bgB;
  let hash = 2166136261;
  for (const char of trackIdentity) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  const trackHue = (Math.round(hue) + ((hash >>> 0) % 85) - 42 + 360) % 360;
  return `hsl(${trackHue} 78% ${backgroundLightness > 0.5 ? 42 : 68}%)`;
}
