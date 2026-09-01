"""Mobile E2E: theme switching (OS-driven + header sheet buttons) applies the
configured fade duration all the way to the on-screen transition on a mobile
viewport."""
import asyncio, json
from pathlib import Path
from playwright.async_api import async_playwright

SHOTS = Path(__file__).parent / "screenshots"; SHOTS.mkdir(exist_ok=True)
URL = "http://localhost:8080"
FAILS = []

def check(name, cond, detail=""):
    print(("PASS " if cond else "FAIL ") + name + (" :: " + detail if detail else ""))
    if not cond: FAILS.append(name)

RECORDER = """() => {
  const root = document.documentElement;
  root.style.removeProperty('--background');
  root.style.removeProperty('--foreground');
  root.style.setProperty('--theme-fade-duration', '50ms'); // stale value
  window.__flips = []; window.__samples = []; window.__t0 = null;
  new MutationObserver(() => {
    window.__flips.push({
      v: root.style.getPropertyValue('--theme-fade-duration'),
      dark: root.classList.contains('dark')});
    if (window.__t0 === null) {
      window.__t0 = performance.now();
      const tick = () => {
        const t = performance.now() - window.__t0;
        window.__samples.push([Math.round(t), getComputedStyle(document.body).backgroundColor]);
        if (t < 2600) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
  }).observe(root, {attributes: true, attributeFilter: ['class']});
}"""

RESULT = """() => ({
  flips: window.__flips,
  samples: window.__samples,
  dark: document.documentElement.classList.contains('dark'),
  cssVar: document.documentElement.style.getPropertyValue('--theme-fade-duration'),
  computed: getComputedStyle(document.body).transitionDuration,
  stored: localStorage.getItem('yeon-theme-mode'),
})"""

async def arm_page(page, duration):
    theme = {"mode": "system",
             "colors": {"primary": "20 90% 48%", "secondary": "0 0% 32%", "accent": "47 100% 96%",
                        "background": "0 0% 96%", "foreground": "0 0% 9%"},
             "fonts": {"heading": "Noto Serif KR", "body": "Noto Sans KR"},
             "transitionDuration": duration}
    await page.route("**/rest/v1/site_settings*",
        lambda route: asyncio.ensure_future(route.fulfill(
            status=200, content_type="application/json",
            body=json.dumps([{"setting_key": "theme", "setting_value": theme}]))))
    await page.emulate_media(color_scheme="light")
    await page.goto(URL, wait_until="domcontentloaded")
    await page.evaluate("localStorage.setItem('yeon-theme-mode','system')")
    await page.reload(wait_until="networkidle")
    await page.wait_for_timeout(500)
    await page.evaluate(RECORDER)

def verify_fade(tag, res, expect_ms, want_dark):
    expect_css = f"{expect_ms}ms"
    secs = f"{expect_ms/1000:g}s"
    check(f"{tag} flipped to {'dark' if want_dark else 'light'}", res["dark"] is want_dark)
    check(f"{tag} fade duration written BEFORE first class flip",
          bool(res["flips"]) and res["flips"][0]["v"] == expect_css, str(res["flips"]))
    check(f"{tag} --theme-fade-duration == {expect_css}", res["cssVar"] == expect_css, res["cssVar"])
    check(f"{tag} body computed transition-duration == {secs}", res["computed"] == secs, res["computed"])
    s = res["samples"]
    first, last = s[0][1], s[-1][1]
    mids = [t for t, c in s if c not in (first, last)]
    settle = next((t for t, c in s if c == last and t > 0), None)
    check(f"{tag} on-screen colors animate (not instant)", len(mids) >= 2, f"{len(mids)} intermediate frames")
    check(f"{tag} visual fade settles at ~{expect_ms}ms",
          settle is not None and abs(settle - expect_ms) <= max(150, expect_ms * 0.25),
          f"settled at {settle}ms")

async def os_case(ctx, duration, expect_ms):
    tag = f"[mobile OS cfg {duration}ms]"
    page = await ctx.new_page()
    await arm_page(page, duration)
    check(f"{tag} starts in light (system=light)",
          await page.evaluate("() => document.documentElement.classList.contains('dark')") is False)
    await page.emulate_media(color_scheme="dark")   # <- OS theme change
    await page.wait_for_timeout(2900)
    verify_fade(tag, await page.evaluate(RESULT), expect_ms, want_dark=True)
    await page.screenshot(path=str(SHOTS / f"mobile_os_{duration}.png"))
    await page.close()

SAMPLER = """() => {
  // The click handler re-applies inline --background/--foreground (saved theme
  // colors) which mask the .dark palette, so drop them again and sample from now.
  const root = document.documentElement;
  root.style.removeProperty('--background');
  root.style.removeProperty('--foreground');
  window.__samples = [];
  window.__t0 = performance.now();
  const tick = () => {
    const t = performance.now() - window.__t0;
    window.__samples.push([Math.round(t), getComputedStyle(document.body).backgroundColor]);
    if (t < 2600) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}"""

async def tap_mode(page, label):
    await page.get_by_role("button", name="메뉴 열기").click()
    await page.wait_for_timeout(300)
    await page.get_by_role("button", name=label, exact=True).click()

async def ui_case(ctx):
    """Manual 라이트/다크/시스템 switching via the mobile sheet on a 1200ms fade."""
    tag = "[mobile UI cfg 1200ms]"
    page = await ctx.new_page()
    await arm_page(page, 1200)

    # Open the mobile menu sheet and tap "다크"
    await page.get_by_role("button", name="메뉴 열기").click()
    await page.wait_for_timeout(300)
    await page.screenshot(path=str(SHOTS / "mobile_sheet_open.png"))
    await page.get_by_role("button", name="다크", exact=True).click()
    await page.evaluate(SAMPLER)
    await page.wait_for_timeout(2000)
    res = await page.evaluate(RESULT)
    verify_fade(tag + " 다크 버튼", res, 1200, want_dark=True)
    check(f"{tag} 다크 선택이 localStorage에 저장", res["stored"] == "dark", str(res["stored"]))
    await page.screenshot(path=str(SHOTS / "mobile_ui_dark.png"))

    # Reload: preference must persist
    await page.reload(wait_until="networkidle")
    await page.wait_for_timeout(400)
    check(f"{tag} 재방문 시 다크 유지",
          await page.evaluate("() => document.documentElement.classList.contains('dark')") is True)

    # 다크 -> 시스템 (OS=light): a real flip back to light must fade over 1200ms
    await page.evaluate(RECORDER)
    await tap_mode(page, "시스템")
    await page.evaluate(SAMPLER)
    await page.wait_for_timeout(2000)
    res = await page.evaluate(RESULT)
    verify_fade(f"{tag} 시스템 버튼", res, 1200, want_dark=False)
    check(f"{tag} 시스템 선택이 localStorage에 저장", res["stored"] == "system", str(res["stored"]))

    # 시스템(OS=light) -> 라이트: same effective mode, so NO class flip expected
    await page.evaluate(RECORDER)
    await tap_mode(page, "라이트")
    await page.wait_for_timeout(600)
    res = await page.evaluate(RESULT)
    check(f"{tag} 라이트 버튼: 동일 모드라 클래스 재전환 없음(중복 전환 방지)",
          res["flips"] == [], str(res["flips"]))
    check(f"{tag} 라이트 선택이 localStorage에 저장", res["stored"] == "light", str(res["stored"]))
    check(f"{tag} 라이트 상태 유지", res["dark"] is False)
    await page.close()

async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(headless=True)
        ctx = await b.new_context(viewport={"width": 390, "height": 844},
                                  is_mobile=True, has_touch=True,
                                  user_agent=("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) "
                                              "AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1"))
        ctx.set_default_timeout(20000)
        for duration, expect in ((1200, 1200), (300, 300), (9999, 2000)):
            await os_case(ctx, duration, expect)
        await ui_case(ctx)
        await b.close()
    print("\nRESULT:", "ALL PASS" if not FAILS else f"{len(FAILS)} FAILED: {FAILS}")

asyncio.run(main())
