/** Converts a color-picker hex value to the HSL triple used by site themes. */
export function hexToThemeHsl(hex: string): string {
  const channels = /^#[0-9a-f]{6}$/i.test(hex)
    ? [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    : [0, 0, 0];
  const [r, g, b] = channels;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  const light = (max + min) / 2;
  let hue = 0;
  let saturation = 0;
  if (delta) {
    saturation = delta / (1 - Math.abs(2 * light - 1));
    if (max === r) hue = ((g - b) / delta) % 6;
    else if (max === g) hue = (b - r) / delta + 2;
    else hue = (r - g) / delta + 4;
    hue = (hue * 60 + 360) % 360;
  }
  return `${Math.round(hue)} ${Math.round(saturation * 100)}% ${Math.round(light * 100)}%`;
}

export function isThemeHsl(value: string): boolean {
  const match = /^(\d{1,3})\s+(\d{1,3})%\s+(\d{1,3})%$/.exec(value.trim());
  return !!match && Number(match[1]) <= 360 && Number(match[2]) <= 100 && Number(match[3]) <= 100;
}

/** A safe browser-picker color for a stored HSL triple. */
export function themeHslToHex(value: string): string {
  if (!isThemeHsl(value)) return "#808080";
  const [h, sPercent, lPercent] = value.split(/\s+/).map((part) => parseFloat(part));
  const s = sPercent / 100;
  const l = lPercent / 100;
  const a = s * Math.min(l, 1 - l);
  const channel = (n: number) => {
    const k = (n + h / 30) % 12;
    return Math.round(255 * (l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1)))
      .toString(16).padStart(2, "0");
  };
  return `#${channel(0)}${channel(8)}${channel(4)}`;
}