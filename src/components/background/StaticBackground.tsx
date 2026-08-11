import { useEffect, useState } from "react";

/**
 * Decorative fallback background used when WebGL is unavailable.
 * Pure CSS gradients — no canvas, no runtime cost.
 * Follows the app's `.dark` class and reacts live to system light/dark changes.
 */
const LIGHT_GLOW =
  "radial-gradient(1200px 800px at 15% 20%, hsl(15 65% 78% / 0.28), transparent 60%), radial-gradient(900px 700px at 85% 15%, hsl(35 70% 80% / 0.24), transparent 62%), radial-gradient(1000px 900px at 70% 85%, hsl(340 45% 82% / 0.22), transparent 65%), radial-gradient(800px 600px at 25% 90%, hsl(45 40% 78% / 0.2), transparent 60%)";

const DARK_GLOW =
  "radial-gradient(1200px 800px at 15% 20%, hsl(15 45% 42% / 0.30), transparent 62%), radial-gradient(900px 700px at 85% 15%, hsl(35 45% 40% / 0.26), transparent 64%), radial-gradient(1000px 900px at 70% 85%, hsl(340 30% 40% / 0.22), transparent 66%), radial-gradient(800px 600px at 25% 90%, hsl(45 30% 34% / 0.2), transparent 62%)";

const LIGHT_DOTS =
  "radial-gradient(hsl(25 50% 75% / 0.35) 1px, transparent 1px), radial-gradient(hsl(10 55% 84% / 0.3) 1px, transparent 1px)";

const DARK_DOTS =
  "radial-gradient(hsl(25 40% 70% / 0.22) 1px, transparent 1px), radial-gradient(hsl(10 35% 78% / 0.18) 1px, transparent 1px)";

/** Resolves dark mode from the `.dark` class, falling back to the OS preference. */
function resolveDark() {
  if (typeof document === "undefined") return false;
  const root = document.documentElement;
  if (root.classList.contains("dark")) return true;
  if (root.classList.contains("light")) return false;
  return typeof window !== "undefined"
    ? window.matchMedia("(prefers-color-scheme: dark)").matches
    : false;
}

function useIsDark() {
  const [isDark, setIsDark] = useState(resolveDark);

  useEffect(() => {
    // setState with the same value is a no-op, so overlapping matchMedia +
    // MutationObserver events can never cause a duplicate crossfade.
    const update = () => setIsDark((prev) => {
      const next = resolveDark();
      return prev === next ? prev : next;
    });
    update();

    // React instantly to OS light/dark switches.
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", update);

    // React to in-app theme toggles that change the html class.
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    return () => {
      mq.removeEventListener("change", update);
      observer.disconnect();
    };
  }, []);

  return isDark;
}

/** Transition style driven by the admin-configurable fade duration. */
const FADE = {
  transitionProperty: "opacity",
  transitionTimingFunction: "ease-in-out",
  transitionDuration: "var(--theme-fade-duration, 700ms)",
} as const;

const StaticBackground = () => {
  const isDark = useIsDark();

  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
      {/* Cross-fading glow layers for smooth light/dark transitions */}
      <div
        className="absolute inset-0"
        style={{ ...FADE, opacity: isDark ? 0 : 1, background: LIGHT_GLOW }}
      />
      <div
        className="absolute inset-0"
        style={{ ...FADE, opacity: isDark ? 1 : 0, background: DARK_GLOW }}
      />

      {/* Cross-fading dot texture layers */}
      <div
        className="absolute inset-0"
        style={{
          ...FADE,
          opacity: isDark ? 0 : 0.35,
          backgroundImage: LIGHT_DOTS,
          backgroundSize: "48px 48px, 72px 72px",
          backgroundPosition: "0 0, 24px 36px",
        }}
      />
      <div
        className="absolute inset-0"
        style={{
          ...FADE,
          opacity: isDark ? 0.4 : 0,
          backgroundImage: DARK_DOTS,
          backgroundSize: "48px 48px, 72px 72px",
          backgroundPosition: "0 0, 24px 36px",
        }}
      />
    </div>
  );
};

export default StaticBackground;
