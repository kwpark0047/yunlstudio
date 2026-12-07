import { act, render, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeProvider, useTheme, type ThemeSettings } from "@/hooks/useTheme";

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: () => ({ select: async () => ({ data: [], error: null }) }) },
}));

let controls: ReturnType<typeof useTheme> | undefined;
const Probe = () => { controls = useTheme(); return null; };

describe("design-preserving mode switch", () => {
  beforeEach(() => { localStorage.clear(); controls = undefined; });

  it("keeps both palettes, fonts, sections and style when switching dark then light", async () => {
    render(<QueryClientProvider client={new QueryClient()}><ThemeProvider><Probe /></ThemeProvider></QueryClientProvider>);
    await waitFor(() => expect(controls).toBeDefined());
    if (!controls) throw new Error("Missing theme controls");
    const design: ThemeSettings = {
      ...controls.theme, mode: "light",
      colors: { primary: "20 30% 45%", secondary: "0 0% 30%", accent: "30 30% 70%", background: "0 0% 95%", foreground: "0 0% 10%" },
      darkColors: { primary: "30 30% 70%", background: "0 0% 10%" },
      fonts: { heading: "Noto Serif KR", body: "Noto Sans KR" },
      sectionColors: { header: { light: { background: "30 30% 70%" }, dark: { background: "0 0% 20%" } } },
      style: { radius: "0.5rem", fontScale: 1.05, buttonStyle: "outline", gradient: { light: ["0 0% 95%", "30 30% 70%"], dark: ["0 0% 20%", "0 0% 10%"] } },
    };
    act(() => controls?.setTheme(design));
    act(() => controls?.setMode("dark"));
    expect(controls.theme).toEqual({ ...design, mode: "dark" });
    expect(controls.isDark).toBe(true);
    expect(localStorage.getItem("yeon-theme-mode")).toBe("dark");
    act(() => controls?.setMode("light"));
    expect(controls.theme).toEqual(design);
    expect(controls.isDark).toBe(false);
    expect(localStorage.getItem("yeon-theme-mode")).toBe("light");
  });
});