import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from "react";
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

export interface ThemeSettings {
  mode: "light" | "dark";
  colors: ThemeColors;
  fonts: ThemeFonts;
  /** Light/dark fade animation duration in milliseconds. */
  transitionDuration?: number;
}

export interface HomepageLayout {
  sections: string[];
  hero_style: string;
}

const defaultTheme: ThemeSettings = {
  mode: "light",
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
  toggleMode: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const MODE_STORAGE_KEY = "yeon-theme-mode";

/** Reads the visitor's saved light/dark preference, if any. */
export function getStoredMode(): "light" | "dark" | null {
  try {
    const v = localStorage.getItem(MODE_STORAGE_KEY);
    return v === "light" || v === "dark" ? v : null;
  } catch {
    return null;
  }
}

function storeMode(mode: "light" | "dark") {
  try {
    localStorage.setItem(MODE_STORAGE_KEY, mode);
  } catch {
    // storage unavailable (private mode) — ignore
  }
}

function applyThemeToDOM(theme: ThemeSettings) {
  const root = document.documentElement;

  // Theme fade animation duration
  const ms = Math.min(2000, Math.max(0, theme.transitionDuration ?? 500));
  root.style.setProperty("--theme-fade-duration", `${ms}ms`);

  // Apply dark/light mode
  if (theme.mode === "dark") {
    root.classList.add("dark");
  } else {
    root.classList.remove("dark");
  }

  // Apply custom colors as CSS variables (only override if different from defaults)
  root.style.setProperty("--primary", theme.colors.primary);
  root.style.setProperty("--secondary", theme.colors.secondary);
  root.style.setProperty("--accent", theme.colors.accent);
  root.style.setProperty("--background", theme.colors.background);
  root.style.setProperty("--foreground", theme.colors.foreground);

  // Apply text colors
  if (theme.colors.headingColor) {
    root.style.setProperty("--heading-color", theme.colors.headingColor);
  }
  if (theme.colors.bodyColor) {
    root.style.setProperty("--body-color", theme.colors.bodyColor);
  }
  if (theme.colors.mutedColor) {
    root.style.setProperty("--muted-foreground", theme.colors.mutedColor);
  }
  if (theme.colors.linkColor) {
    root.style.setProperty("--link-color", theme.colors.linkColor);
  }

  // Apply fonts
  root.style.setProperty("--font-heading", `'${theme.fonts.heading}', serif`);
  root.style.setProperty("--font-body", `'${theme.fonts.body}', sans-serif`);

  // Update heading font-family + text colors
  const style = document.getElementById("dynamic-theme-fonts");
  if (style) {
    const headingColor = theme.colors.headingColor ? `color: hsl(${theme.colors.headingColor}) !important;` : "";
    const bodyColor = theme.colors.bodyColor ? `color: hsl(${theme.colors.bodyColor}) !important;` : "";
    const linkColor = theme.colors.linkColor ? `a:not([class]) { color: hsl(${theme.colors.linkColor}) !important; }` : "";
    style.textContent = `
      h1, h2, h3, h4, h5, h6 { font-family: '${theme.fonts.heading}', serif !important; ${headingColor} }
      body { font-family: '${theme.fonts.body}', sans-serif !important; ${bodyColor} }
      ${linkColor}
    `;
  }
}

export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  const queryClient = useQueryClient();
  const [theme, setThemeState] = useState<ThemeSettings>(() => {
    const stored = getStoredMode();
    const initial = stored ? { ...defaultTheme, mode: stored } : defaultTheme;
    if (typeof document !== "undefined") {
      document.documentElement.classList.toggle("dark", initial.mode === "dark");
    }
    return initial;
  });
  const [layout, setLayoutState] = useState<HomepageLayout>(defaultLayout);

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

  const toggleMode = useCallback(() => {
    setTheme({ ...theme, mode: theme.mode === "light" ? "dark" : "light" });
  }, [theme, setTheme]);

  return (
    <ThemeContext.Provider
      value={{
        theme,
        layout,
        setTheme,
        setLayout: setLayoutState,
        saveTheme,
        saveLayout,
        isDark: theme.mode === "dark",
        toggleMode,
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
