import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, act } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider, useTheme, type ThemeSettings } from "@/hooks/useTheme";

// The provider reads site settings on mount; keep it inert for these tests.
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => ({
      select: async () => ({ data: [], error: null }),
      update: () => ({ eq: async () => ({ error: null }) }),
    }),
  },
}));

/** Controllable prefers-color-scheme mock. */
let systemDark = false;
const listeners = new Set<() => void>();

function installMatchMedia() {
  systemDark = false;
  listeners.clear();
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: (query: string) => ({
      get matches() {
        return query.includes("dark") ? systemDark : false;
      },
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: (_: string, cb: () => void) => listeners.add(cb),
      removeEventListener: (_: string, cb: () => void) => listeners.delete(cb),
      dispatchEvent: () => true,
    }),
  });
}

function setSystemDark(value: boolean) {
  systemDark = value;
  listeners.forEach((cb) => cb());
}

let setThemeRef: (t: ThemeSettings) => void;

const Probe = () => {
  const { setTheme } = useTheme();
  setThemeRef = setTheme;
  return null;
};

function renderProvider() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <ThemeProvider>
        <Probe />
      </ThemeProvider>
    </QueryClientProvider>,
  );
}

const systemTheme = (transitionDuration: number): ThemeSettings => ({
  mode: "system",
  colors: {
    primary: "20 90% 48%",
    secondary: "0 0% 32%",
    accent: "47 100% 96%",
    background: "0 0% 96%",
    foreground: "0 0% 9%",
  },
  fonts: { heading: "Noto Serif KR", body: "Noto Sans KR" },
  transitionDuration,
});

describe("useTheme — OS theme change fade duration", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.className = "";
    document.documentElement.style.removeProperty("--theme-fade-duration");
    installMatchMedia();
  });

  it("applies the configured fade duration when the OS switches to dark", () => {
    renderProvider();
    act(() => setThemeRef(systemTheme(1200)));

    act(() => setSystemDark(true));

    expect(document.documentElement.style.getPropertyValue("--theme-fade-duration")).toBe("1200ms");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });

  it("sets the fade duration before flipping the theme class", () => {
    renderProvider();
    act(() => setThemeRef(systemTheme(900)));
    // Simulate a stale duration left over from an earlier setting.
    document.documentElement.style.setProperty("--theme-fade-duration", "100ms");

    let durationAtFlip: string | null = null;
    const observer = new MutationObserver(() => {
      if (durationAtFlip === null) {
        durationAtFlip = document.documentElement.style.getPropertyValue("--theme-fade-duration");
      }
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    act(() => setSystemDark(true));
    observer.takeRecords().forEach(() => {
      if (durationAtFlip === null) {
        durationAtFlip = document.documentElement.style.getPropertyValue("--theme-fade-duration");
      }
    });
    observer.disconnect();

    expect(durationAtFlip).toBe("900ms");
  });

  it("clamps the duration to the 0–2000ms range", () => {
    renderProvider();
    act(() => setThemeRef(systemTheme(9999)));
    act(() => setSystemDark(true));
    expect(document.documentElement.style.getPropertyValue("--theme-fade-duration")).toBe("2000ms");
  });

  it("does not toggle the class again when the OS reports the same value twice", () => {
    renderProvider();
    act(() => setThemeRef(systemTheme(700)));

    let classMutations = 0;
    const observer = new MutationObserver((records) => {
      classMutations += records.length;
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    act(() => setSystemDark(true));
    act(() => setSystemDark(true));
    classMutations += observer.takeRecords().length;
    observer.disconnect();

    expect(classMutations).toBe(1);
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });

  it("ignores OS changes when the mode is not system", () => {
    renderProvider();
    act(() => setThemeRef({ ...systemTheme(700), mode: "light" }));

    act(() => setSystemDark(true));

    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });
});
