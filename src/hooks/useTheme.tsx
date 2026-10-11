import { createContext, useContext, useEffect, useState, ReactNode, useCallback, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface ThemeColors {
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  foreground: string;
  headingColor?: string;
  bodyColor?: string;
  mutedColor?: string;
  linkColor?: string;
}

export interface ThemeFonts {
  heading: string;
  body: string;
}

export type ThemeMode = "light" | "dark" | "system";

/** Background / text override for a single homepage section. */
export interface SectionColor {
  background?: string;
  foreground?: string;
}

/** Per-section overrides, split by light and dark theme. */
export type SectionColorMap = Record<string, { light?: SectionColor; dark?: SectionColor }>;

/** Button shape/fill treatment applied site-wide. */
export type ButtonStyle = "solid" | "outline" | "soft" | "pill";

/** Shared shape, sizing and gradient tokens for a whole design. */
export interface ThemeStyle {
  /** Corner radius, e.g. "0.75rem". */
  radius?: string;
  buttonStyle?: ButtonStyle;
  /** Base font size multiplier (0.85–1.2). */
  fontScale?: number;
  /** Section vertical spacing multiplier (0.7–1.5). */
  spacingScale?: number;
  /** Shared gradient stops (HSL triples) used for the hero band. */
  gradient?: { light?: [string, string]; dark?: [string, string] };
}

export interface ThemeSettings {
  mode: ThemeMode;
  /** Palette used while light mode is active. */
  colors: ThemeColors;
  /** Optional palette used while dark mode is active (falls back to stylesheet defaults). */
  darkColors?: Partial<ThemeColors>;
  fonts: ThemeFonts;
  /** Light/dark fade animation duration in milliseconds. */
  transitionDuration?: number;
  /** Section-level background/text colors keyed by homepage section id. */
  sectionColors?: SectionColorMap;
  /** Buttons, radius, spacing, font scale and gradient tokens. */
  style?: ThemeStyle;
}



export interface HomepageLayout {
  sections: string[];
  hero_style: string;
}

const defaultTheme: ThemeSettings = {
  mode: "system",
  colors: {
    primary: "20 90% 48%",
    secondary: "0 0% 32%",
    accent: "47 100% 96%",
    background: "0 0% 96%",
    foreground: "0 0% 9%",
  },
  fonts: {
    heading: "Noto Serif KR",
    body: "Noto Sans KR",
  },
  transitionDuration: 500,
};

const defaultLayout: HomepageLayout = {
  sections: ["hero", "gallery_preview", "studio_preview", "recent_posts"],
  hero_style: "full",
};

interface ThemeContextType {
  theme: ThemeSettings;
  layout: HomepageLayout;
  setTheme: (theme: ThemeSettings) => void;
  setLayout: (layout: HomepageLayout) => void;
  saveTheme: (theme: ThemeSettings) => Promise<void>;
  saveLayout: (layout: HomepageLayout) => Promise<void>;
  isDark: boolean;
  setMode: (mode: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const MODE_STORAGE_KEY = "yeon-theme-mode";

/** Reads the visitor's saved theme mode preference, if any. */
export function getStoredMode(): ThemeMode | null {
  try {
    const v = localStorage.getItem(MODE_STORAGE_KEY);
    return v === "light" || v === "dark" || v === "system" ? v : null;
  } catch {
    return null;
  }
}

function storeMode(mode: ThemeMode) {
  try {
    localStorage.setItem(MODE_STORAGE_KEY, mode);
  } catch {
    // storage unavailable (private mode) — ignore
  }
}

/** Returns true when the OS/browser is set to dark mode. */
export function getSystemPrefersDark(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

/** Resolves the effective light/dark value from a stored mode. */
export function resolveEffectiveMode(mode: ThemeMode): "light" | "dark" {
  if (mode === "system") return getSystemPrefersDark() ? "dark" : "light";
  return mode;
}

function applyThemeToDOM(theme: ThemeSettings) {
  const root = document.documentElement;

  // Theme fade animation duration
  const ms = Math.min(2000, Math.max(0, theme.transitionDuration ?? 500));
  root.style.setProperty("--theme-fade-duration", `${ms}ms`);

  // Apply dark/light mode. In "system" mode we follow the OS preference.
  // Toggle only when it actually changes so we never trigger a duplicate fade.
  const effective = resolveEffectiveMode(theme.mode);
  const isDarkNow = root.classList.contains("dark");
  if (isDarkNow !== (effective === "dark")) {
    root.classList.toggle("dark", effective === "dark");
  }

  // Apply fonts
  root.style.setProperty("--font-heading", `'${theme.fonts.heading}', serif`);
  root.style.setProperty("--font-body", `'${theme.fonts.body}', sans-serif`);

  // Light and dark palettes are scoped separately so a light custom color can
  // never bleed into dark mode (and vice versa).
  const style = document.getElementById("dynamic-theme-fonts");
  if (style) {
    style.textContent = `
      ${buildPaletteCss(":root:not(.dark)", theme.colors)}
      ${buildPaletteCss(".dark", theme.darkColors)}
      h1, h2, h3, h4, h5, h6 { font-family: '${theme.fonts.heading}', serif !important; }
      body { font-family: '${theme.fonts.body}', sans-serif !important; }
      ${buildSectionColorCss(theme.sectionColors)}
      ${buildStyleCss(theme.style)}
    `;
  }
}

/**
 * Builds CSS for the shared design tokens: corner radius, button treatment,
 * base font scale, section spacing and the hero gradient.
 */
export function buildStyleCss(style?: ThemeStyle): string {
  if (!style) return "";
  const rules: string[] = [];

  if (style.radius) rules.push(`:root { --radius: ${style.radius}; }`);

  if (style.fontScale && style.fontScale !== 1) {
    const s = Math.min(1.2, Math.max(0.85, style.fontScale));
    rules.push(`:root { --font-scale: ${s}; font-size: calc(16px * ${s}); }`);
  }

  if (style.spacingScale && style.spacingScale !== 1) {
    const s = Math.min(1.5, Math.max(0.7, style.spacingScale));
    rules.push(
      `:root { --space-scale: ${s}; }`,
      `[data-section] section:not([data-section]) { padding-top: calc(4rem * ${s}); padding-bottom: calc(4rem * ${s}); }`,
    );
  }

  const grad = style.gradient;
  if (grad?.light) {
    rules.push(
      `:root:not(.dark) [data-section="hero"] { background-image: linear-gradient(135deg, hsl(${grad.light[0]}), hsl(${grad.light[1]})); }`,
    );
  }
  if (grad?.dark) {
    rules.push(
      `.dark [data-section="hero"] { background-image: linear-gradient(135deg, hsl(${grad.dark[0]}), hsl(${grad.dark[1]})); }`,
    );
  }

  if (grad?.light || grad?.dark) rules.push(`[data-section="hero"] [data-theme-overlay] { opacity: 0; }`);

  // Button treatment. Primary-filled buttons are matched by their utility class.
  const btnSel = `button, [role="button"], a[class*="bg-primary"]`;
  const primarySel = `button[class*="bg-primary"], a[class*="bg-primary"]`;
  switch (style.buttonStyle) {
    case "pill":
      rules.push(`${btnSel} { border-radius: 9999px !important; }`);
      break;
    case "outline":
      rules.push(
        `${primarySel} { background-color: transparent !important; color: hsl(var(--primary)) !important; border: 1px solid hsl(var(--primary)) !important; }`,
        `${primarySel}:hover { background-color: hsl(var(--primary) / 0.1) !important; }`,
      );
      break;
    case "soft":
      rules.push(
        `${primarySel} { background-color: hsl(var(--primary) / 0.14) !important; color: hsl(var(--primary)) !important; border: none !important; }`,
        `${primarySel}:hover { background-color: hsl(var(--primary) / 0.22) !important; }`,
      );
      break;
    default:
      break;
  }

  return rules.join("\n");
}

/** Builds the CSS variables + text color rules for one palette scope. */
export function buildPaletteCss(scope: string, colors?: Partial<ThemeColors>): string {
  if (!colors) return "";
  const vars: string[] = [];
  const push = (name: string, value?: string) => {
    if (value) vars.push(`--${name}: ${value};`);
  };
  push("primary", colors.primary);
  push("secondary", colors.secondary);
  push("accent", colors.accent);
  push("background", colors.background);
  push("foreground", colors.foreground);
  push("heading-color", colors.headingColor);
  push("body-color", colors.bodyColor);
  push("muted-foreground", colors.mutedColor);
  push("link-color", colors.linkColor);

  const rules: string[] = [];
  if (vars.length) rules.push(`${scope} { ${vars.join(" ")} }`);
  if (colors.headingColor) {
    rules.push(`${scope} :is(h1,h2,h3,h4,h5,h6) { color: hsl(${colors.headingColor}) !important; }`);
  }
  if (colors.bodyColor) rules.push(`${scope} body { color: hsl(${colors.bodyColor}) !important; }`);
  if (colors.linkColor) {
    rules.push(`${scope} a:not([class]) { color: hsl(${colors.linkColor}) !important; }`);
  }
  return rules.join("\n");
}


/**
 * Builds scoped CSS for per-section background/text colors.
 * Light overrides apply under `:root:not(.dark)`, dark overrides under `.dark`,
 * so the section colors always follow the active theme.
 */
export function buildSectionColorCss(map?: SectionColorMap): string {
  if (!map) return "";
  const rules: string[] = [];
  for (const [key, modes] of Object.entries(map)) {
    if (!/^[a-z0-9_-]+$/i.test(key)) continue;
    (["light", "dark"] as const).forEach((m) => {
      const c = modes?.[m];
      if (!c || (!c.background && !c.foreground)) return;
      const scope = m === "dark" ? ".dark" : ":root:not(.dark)";
      const sel = `${scope} [data-section="${key}"]`;
      const decl: string[] = [];
      if (c.background) decl.push(`--background: ${c.background}; background-color: hsl(${c.background}) !important;`);
      if (c.foreground) decl.push(`--foreground: ${c.foreground}; --heading-color: ${c.foreground}; --body-color: ${c.foreground}; --muted-foreground: ${c.foreground}; color: hsl(${c.foreground}) !important;`);
      rules.push(`${sel} { ${decl.join(" ")} }`);
      if (c.background) {
        rules.push(`${sel} > section:not([data-section]) { background-color: transparent !important; }`);
        // Decorative gradient overlays would hide the configured section color.
        rules.push(`${sel} [data-theme-overlay] { opacity: 0; }`);
      }

      if (c.foreground) {
        rules.push(
          `${sel} :is(h1,h2,h3,h4,h5,h6,p,li) { color: hsl(var(--foreground)) !important; }`,
          `${sel} a:not([class*="bg-primary"]):not([role="button"]) { color: hsl(var(--foreground)); }`,
          `${sel} :is(.text-muted-foreground,[class*="text-muted-foreground"]) { color: inherit !important; opacity: 0.75; }`,
        );
      }
    });
  }
  return rules.join("\n");
}


export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  const queryClient = useQueryClient();
  const [theme, setThemeState] = useState<ThemeSettings>(() => {
    const stored = getStoredMode();
    const initial = stored ? { ...defaultTheme, mode: stored } : defaultTheme;
    if (typeof document !== "undefined") {
      const effective = resolveEffectiveMode(initial.mode);
      document.documentElement.classList.toggle("dark", effective === "dark");
    }
    return initial;
  });
  const [layout, setLayoutState] = useState<HomepageLayout>(defaultLayout);

  // Always-current theme for event listeners (avoids re-subscribing on each change).
  const themeRef = useRef(theme);
  themeRef.current = theme;

  // Fetch theme from DB
  const { data: dbSettings } = useQuery({
    queryKey: ["site-settings"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("site_settings")
        .select("setting_key, setting_value");
      if (error) throw error;
      return data;
    },
    staleTime: 1000 * 60 * 5,
  });

  useEffect(() => {
    if (dbSettings) {
      const themeRow = dbSettings.find((s) => s.setting_key === "theme");
      const layoutRow = dbSettings.find((s) => s.setting_key === "homepage_layout");
      if (themeRow?.setting_value) {
        const dbTheme = themeRow.setting_value as unknown as ThemeSettings;
        // A visitor's saved mode preference wins over the site default.
        const stored = getStoredMode();
        const t = stored ? { ...dbTheme, mode: stored } : dbTheme;
        setThemeState(t);
        applyThemeToDOM(t);
      }
      if (layoutRow?.setting_value) {
        setLayoutState(layoutRow.setting_value as unknown as HomepageLayout);
      }
    }
  }, [dbSettings]);

  // React to OS-level theme changes when in system mode.
  // Subscribed once: the handler reads the latest theme from the ref, so the
  // configured fade duration is applied before the class flips, and the
  // listener is never torn down/re-added mid-transition.
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = () => {
      const current = themeRef.current;
      if (current.mode !== "system") return;
      const root = document.documentElement;
      const ms = Math.min(2000, Math.max(0, current.transitionDuration ?? 500));
      // Set the duration first so the very next class flip fades correctly.
      root.style.setProperty("--theme-fade-duration", `${ms}ms`);
      const wantDark = getSystemPrefersDark();
      if (root.classList.contains("dark") !== wantDark) {
        root.classList.toggle("dark", wantDark);
      }
    };
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  // Inject dynamic style element on mount
  useEffect(() => {
    if (!document.getElementById("dynamic-theme-fonts")) {
      const style = document.createElement("style");
      style.id = "dynamic-theme-fonts";
      document.head.appendChild(style);
    }
  }, []);

  const setTheme = useCallback((t: ThemeSettings) => {
    setThemeState(t);
    storeMode(t.mode);
    applyThemeToDOM(t);
  }, []);

  const setMode = useCallback((mode: ThemeMode) => {
    const t = { ...theme, mode };
    setTheme(t);
  }, [theme, setTheme]);

  const saveTheme = useCallback(async (t: ThemeSettings) => {
    const { error } = await supabase
      .from("site_settings")
      .update({ setting_value: t as unknown as Record<string, never> })
      .eq("setting_key", "theme");
    if (error) throw error;
    queryClient.invalidateQueries({ queryKey: ["site-settings"] });
  }, [queryClient]);

  const saveLayout = useCallback(async (l: HomepageLayout) => {
    const { error } = await supabase
      .from("site_settings")
      .update({ setting_value: l as unknown as Record<string, never> })
      .eq("setting_key", "homepage_layout");
    if (error) throw error;
    queryClient.invalidateQueries({ queryKey: ["site-settings"] });
  }, [queryClient]);

  return (
    <ThemeContext.Provider
      value={{
        theme,
        layout,
        setTheme,
        setLayout: setLayoutState,
        saveTheme,
        saveLayout,
        isDark: resolveEffectiveMode(theme.mode) === "dark",
        setMode,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used within ThemeProvider");
  return context;
};
