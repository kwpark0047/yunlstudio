/**
 * Decorative fallback background used when WebGL is unavailable.
 * Pure CSS gradients — no canvas, no runtime cost.
 * Light mode: warm pastel washes. Dark mode: deep muted embers.
 */
const LIGHT_GLOW =
  "radial-gradient(1200px 800px at 15% 20%, hsl(15 65% 78% / 0.28), transparent 60%), radial-gradient(900px 700px at 85% 15%, hsl(35 70% 80% / 0.24), transparent 62%), radial-gradient(1000px 900px at 70% 85%, hsl(340 45% 82% / 0.22), transparent 65%), radial-gradient(800px 600px at 25% 90%, hsl(45 40% 78% / 0.2), transparent 60%)";

const DARK_GLOW =
  "radial-gradient(1200px 800px at 15% 20%, hsl(15 45% 42% / 0.30), transparent 62%), radial-gradient(900px 700px at 85% 15%, hsl(35 45% 40% / 0.26), transparent 64%), radial-gradient(1000px 900px at 70% 85%, hsl(340 30% 40% / 0.22), transparent 66%), radial-gradient(800px 600px at 25% 90%, hsl(45 30% 34% / 0.2), transparent 62%)";

const LIGHT_DOTS =
  "radial-gradient(hsl(25 50% 75% / 0.35) 1px, transparent 1px), radial-gradient(hsl(10 55% 84% / 0.3) 1px, transparent 1px)";

const DARK_DOTS =
  "radial-gradient(hsl(25 40% 70% / 0.22) 1px, transparent 1px), radial-gradient(hsl(10 35% 78% / 0.18) 1px, transparent 1px)";

const StaticBackground = () => (
  <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
    {/* Light mode layers */}
    <div
      className="absolute inset-0 transition-opacity duration-500 dark:opacity-0"
      style={{ background: LIGHT_GLOW }}
    />
    <div
      className="absolute inset-0 opacity-[0.35] transition-opacity duration-500 dark:opacity-0"
      style={{
        backgroundImage: LIGHT_DOTS,
        backgroundSize: "48px 48px, 72px 72px",
        backgroundPosition: "0 0, 24px 36px",
      }}
    />

    {/* Dark mode layers */}
    <div
      className="absolute inset-0 opacity-0 transition-opacity duration-500 dark:opacity-100"
      style={{ background: DARK_GLOW }}
    />
    <div
      className="absolute inset-0 opacity-0 transition-opacity duration-500 dark:opacity-[0.4]"
      style={{
        backgroundImage: DARK_DOTS,
        backgroundSize: "48px 48px, 72px 72px",
        backgroundPosition: "0 0, 24px 36px",
      }}
    />
  </div>
);

export default StaticBackground;
