import { describe, expect, it } from "vitest";
import { hexToThemeHsl, isThemeHsl, themeHslToHex } from "./palette";

describe("palette colors", () => {
  it("converts picked colors into the stored site-theme format", () => {
    expect(hexToThemeHsl("#ff0000")).toBe("0 100% 50%");
    expect(themeHslToHex("0 100% 50%")).toBe("#ff0000");
  });
  it("rejects values that cannot be safely used as theme colors", () => {
    expect(isThemeHsl("20 90% 48%" )).toBe(true);
    expect(isThemeHsl("20 90% 48%; } body { display:none")).toBe(false);
    expect(isThemeHsl("400 90% 48%")).toBe(false);
  });
});