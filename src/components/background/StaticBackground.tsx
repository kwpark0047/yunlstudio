/**
 * Decorative fallback background used when WebGL is unavailable.
 * Pure CSS gradients — no canvas, no runtime cost.
 */
const StaticBackground = () => (
  <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
    <div
      className="absolute inset-0"
      style={{
        background:
          "radial-gradient(1200px 800px at 15% 20%, hsl(15 65% 78% / 0.28), transparent 60%), radial-gradient(900px 700px at 85% 15%, hsl(35 70% 80% / 0.24), transparent 62%), radial-gradient(1000px 900px at 70% 85%, hsl(340 45% 82% / 0.22), transparent 65%), radial-gradient(800px 600px at 25% 90%, hsl(45 40% 78% / 0.2), transparent 60%)",
      }}
    />
    <div
      className="absolute inset-0 opacity-[0.35]"
      style={{
        backgroundImage:
          "radial-gradient(hsl(25 50% 75% / 0.35) 1px, transparent 1px), radial-gradient(hsl(10 55% 84% / 0.3) 1px, transparent 1px)",
        backgroundSize: "48px 48px, 72px 72px",
        backgroundPosition: "0 0, 24px 36px",
      }}
    />
  </div>
);

export default StaticBackground;
