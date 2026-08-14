"""E2E: OS(prefers-color-scheme) change applies the configured fade duration
all the way to the on-screen transition."""
import asyncio, json
from pathlib import Path
from playwright.async_api import async_playwright

SHOTS = Path(__file__).parent / "screenshots"; SHOTS.mkdir(exist_ok=True)
URL = "http://localhost:8080"
FAILS = []

def check(name, cond, detail=""):
    print(("PASS " if cond else "FAIL ") + name + (" :: " + detail if detail else ""))
    if not cond: FAILS.append(name)

async def run_case(ctx, duration, expect_ms):
    tag = f"[cfg {duration}ms]"
    page = await ctx.new_page()

    async def handler(route):
        theme = {"mode": "system",
                 "colors": {"primary": "20 90% 48%", "secondary": "0 0% 32%", "accent": "47 100% 96%",
                            "background": "0 0% 96%", "foreground": "0 0% 9%"},
                 "fonts": {"heading": "Noto Serif KR", "body": "Noto Sans KR"},
                 "transitionDuration": duration}
        await route.fulfill(status=200, content_type="application/json",
                            body=json.dumps([{"setting_key": "theme", "setting_value": theme}]))
    await page.route("**/rest/v1/site_settings*", handler)

    await page.emulate_media(color_scheme="light")
    await page.goto(URL, wait_until="domcontentloaded")
    await page.evaluate("localStorage.setItem('yeon-theme-mode','system')")
    await page.reload(wait_until="networkidle")
    await page.wait_for_timeout(500)

    start = await page.evaluate("() => document.documentElement.classList.contains('dark')")
    check(f"{tag} starts in light (system=light)", start is False)

    # Arm the recorder: stale duration + observers, then let the OS flip happen.
    await page.evaluate("""() => {
      const root = document.documentElement;
      // The saved theme writes literal --background/--foreground inline, which masks
      // the .dark palette; drop them so real light/dark colors animate on screen.
      root.style.removeProperty('--background');
      root.style.removeProperty('--foreground');
      root.style.setProperty('--theme-fade-duration', '50ms'); // stale value
      window.__atFlip = null; window.__samples = []; window.__t0 = null;
      new MutationObserver(() => {
        if (window.__atFlip !== null) return;
        window.__atFlip = {v: root.style.getPropertyValue('--theme-fade-duration'),
                           dark: root.classList.contains('dark'),
                           computed: getComputedStyle(document.body).transitionDuration};
        window.__t0 = performance.now();
        const tick = () => {
          const t = performance.now() - window.__t0;
          window.__samples.push([Math.round(t), getComputedStyle(document.body).backgroundColor]);
          if (t < 2600) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }).observe(root, {attributes: true, attributeFilter: ['class']});
    }""")

    await page.emulate_media(color_scheme="dark")   # <- the OS theme change
    await page.wait_for_timeout(2900)

    res = await page.evaluate("""() => ({
      atFlip: window.__atFlip,
      samples: window.__samples,
      dark: document.documentElement.classList.contains('dark'),
      cssVar: document.documentElement.style.getPropertyValue('--theme-fade-duration'),
      computed: getComputedStyle(document.body).transitionDuration,
    })""")

    expect_css = f"{expect_ms}ms"
    secs = (f"{expect_ms/1000:g}s")
    check(f"{tag} OS change switched to dark", res["dark"] is True)
    check(f"{tag} fade duration written BEFORE class flip",
          bool(res["atFlip"]) and res["atFlip"]["v"] == expect_css, str(res["atFlip"]))
    check(f"{tag} --theme-fade-duration == {expect_css}", res["cssVar"] == expect_css, res["cssVar"])
    check(f"{tag} body computed transition-duration == {secs}", res["computed"] == secs, res["computed"])

    s = res["samples"]
    first, last = s[0][1], s[-1][1]
    mids = [t for t, c in s if c not in (first, last)]
    settle = next((t for t, c in s if c == last and t > 0), None)
    check(f"{tag} on-screen colors animate (not instant)", len(mids) >= 2, f"{len(mids)} intermediate frames")
    check(f"{tag} visual fade settles at ~{expect_ms}ms",
          settle is not None and abs(settle - expect_ms) <= max(150, expect_ms * 0.25),
          f"settled at {settle}ms (first={first} last={last})")

    await page.screenshot(path=str(SHOTS / f"case_{duration}.png"))
    await page.close()

async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(headless=True)
        ctx = await b.new_context(viewport={"width": 1280, "height": 1800})
        ctx.set_default_timeout(20000)
        for duration, expect in ((1200, 1200), (300, 300), (9999, 2000)):
            await run_case(ctx, duration, expect)
        await b.close()
    print("\nRESULT:", "ALL PASS" if not FAILS else f"{len(FAILS)} FAILED: {FAILS}")

asyncio.run(main())
