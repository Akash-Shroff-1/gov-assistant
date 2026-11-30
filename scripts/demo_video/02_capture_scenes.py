#!/usr/bin/env python3
"""Render static 1920x1080 HTML cards and capture live interactive Playwright scenes."""

import json
import subprocess
import time
from pathlib import Path

import static_ffmpeg
from playwright.sync_api import sync_playwright

static_ffmpeg.add_paths()

BASE_DIR = Path(__file__).resolve().parent
CARDS_DIR = BASE_DIR / "cards"
CLIPS_DIR = BASE_DIR / "clips"
AUDIO_DIR = BASE_DIR / "audio"
CLIPS_DIR.mkdir(parents=True, exist_ok=True)

CHROME_PATH = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
APP_URL = "http://localhost:5173"

CURSOR_INIT_JS = """
(() => {
  if (window.__demoCursorInstalled) return;
  window.__demoCursorInstalled = true;

  const style = document.createElement('style');
  style.textContent = `
    #demo-cursor {
      position: fixed;
      top: 0;
      left: 0;
      width: 26px;
      height: 26px;
      margin-left: -4px;
      margin-top: -4px;
      pointer-events: none;
      z-index: 2147483647;
      transform: translate3d(960px, 540px, 0);
      transition: transform 0.42s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.2s ease;
      filter: drop-shadow(0 3px 8px rgba(0, 0, 0, 0.45));
    }
    #demo-cursor-ring {
      position: fixed;
      top: 0;
      left: 0;
      width: 44px;
      height: 44px;
      margin-left: -22px;
      margin-top: -22px;
      border-radius: 9999px;
      border: 3px solid #10b981;
      background: rgba(16, 185, 129, 0.18);
      pointer-events: none;
      z-index: 2147483646;
      opacity: 0;
      transform: translate3d(960px, 540px, 0) scale(0.4);
    }
    @keyframes demo-ripple {
      0% { opacity: 0.95; transform: translate3d(var(--rx), var(--ry), 0) scale(0.35); }
      100% { opacity: 0; transform: translate3d(var(--rx), var(--ry), 0) scale(1.65); }
    }
    .demo-ripple-active {
      animation: demo-ripple 0.55s cubic-bezier(0.16, 1, 0.3, 1) forwards;
    }
  `;
  document.documentElement.appendChild(style);

  const ensureCursor = () => {
    if (!document.body || document.getElementById('demo-cursor')) return;
    const ring = document.createElement('div');
    ring.id = 'demo-cursor-ring';
    document.body.appendChild(ring);

    const cursor = document.createElement('div');
    cursor.id = 'demo-cursor';
    cursor.innerHTML = `
      <svg width="28" height="28" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M4 3L22 13L13.5 15.8L10.5 24L4 3Z" fill="#0B1F3A" stroke="#FFFFFF" stroke-width="2" stroke-linejoin="round"/>
      </svg>
    `;
    document.body.appendChild(cursor);
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', ensureCursor);
  } else {
    ensureCursor();
  }

  window.__moveDemoCursor = (x, y) => {
    ensureCursor();
    const el = document.getElementById('demo-cursor');
    if (el) el.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`;
  };

  window.__clickDemoCursor = (x, y) => {
    ensureCursor();
    window.__moveDemoCursor(x, y);
    const ring = document.getElementById('demo-cursor-ring');
    if (ring) {
      ring.style.setProperty('--rx', `${Math.round(x)}px`);
      ring.style.setProperty('--ry', `${Math.round(y)}px`);
      ring.classList.remove('demo-ripple-active');
      void ring.offsetWidth;
      ring.classList.add('demo-ripple-active');
    }
  };

  window.__smoothScrollTo = (targetY, durationMs) => {
    return new Promise((resolve) => {
      const startY = window.scrollY || window.pageYOffset || 0;
      const diff = targetY - startY;
      const startTime = performance.now();
      const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
      const step = (now) => {
        const p = Math.min(1, (now - startTime) / Math.max(1, durationMs));
        window.scrollTo(0, startY + diff * easeInOut(p));
        if (p < 1) {
          requestAnimationFrame(step);
        } else {
          resolve();
        }
      };
      requestAnimationFrame(step);
    });
  };
})();
"""


def move_cursor_to(page, x: float, y: float, wait_s: float = 0.45) -> None:
    page.evaluate("([x, y]) => window.__moveDemoCursor?.(x, y)", [x, y])
    if wait_s > 0:
        time.sleep(wait_s)


def move_and_hover(page, locator, wait_s: float = 0.45) -> None:
    box = locator.bounding_box()
    if not box:
        return
    x = box["x"] + box["width"] / 2
    y = box["y"] + box["height"] / 2
    move_cursor_to(page, x, y, wait_s=wait_s)


def move_and_click(page, locator, pre_wait: float = 0.38, post_wait: float = 0.35) -> None:
    locator.scroll_into_view_if_needed()
    time.sleep(0.15)
    box = locator.bounding_box()
    if box:
        x = box["x"] + box["width"] / 2
        y = box["y"] + box["height"] / 2
        move_cursor_to(page, x, y, wait_s=pre_wait)
        page.evaluate("([x, y]) => window.__clickDemoCursor?.(x, y)", [x, y])
        time.sleep(0.12)
    locator.click()
    if post_wait > 0:
        time.sleep(post_wait)


def smooth_scroll(page, target_y: float, duration_ms: int = 1200) -> None:
    page.evaluate("([y, d]) => window.__smoothScrollTo(y, d)", [target_y, duration_ms])


def smooth_scroll_to_el(page, locator, offset: int = -120, duration_ms: int = 1100) -> None:
    y = locator.evaluate(
        "(el, off) => Math.max(0, el.getBoundingClientRect().top + window.scrollY + off)",
        offset,
    )
    smooth_scroll(page, y, duration_ms=duration_ms)


def open_ready_page(browser, record_video: bool = True, inject_cursor: bool = True):
    ctx_kwargs = {"viewport": {"width": 1920, "height": 1080}, "device_scale_factor": 1}
    if record_video:
        ctx_kwargs["record_video_dir"] = str(CLIPS_DIR)
        ctx_kwargs["record_video_size"] = {"width": 1920, "height": 1080}
    context = browser.new_context(**ctx_kwargs)
    rec_start = time.monotonic()
    page = context.new_page()
    page.route("**/generativelanguage.googleapis.com/**", lambda route: route.abort())

    page.goto(APP_URL, wait_until="networkidle")
    time.sleep(0.35)
    if page.locator("text=Tap anywhere").is_visible():
        page.keyboard.press("Space")
        time.sleep(0.45)
    # Wait for images to settle
    page.evaluate("() => Promise.all(Array.from(document.images).map(i => i.complete ? null : new Promise(r => { i.onload = r; i.onerror = r; })))")
    if inject_cursor:
        page.evaluate(CURSOR_INIT_JS)
    time.sleep(0.25)
    ready_offset = time.monotonic() - rec_start
    return context, page, ready_offset


def save_video(context, page, target_name: str) -> Path:
    vid = page.video
    page.close()
    raw_path = Path(vid.path())
    context.close()
    dest = CLIPS_DIR / target_name
    dest.unlink(missing_ok=True)
    raw_path.rename(dest)
    return dest


def render_html_cards(browser) -> None:
    context = browser.new_context(viewport={"width": 1920, "height": 1080}, device_scale_factor=1)
    page = context.new_page()
    for name in ("cover", "architecture", "closing"):
        html_path = CARDS_DIR / f"{name}.html"
        out_png = CARDS_DIR / f"{name}.png"
        page.goto(html_path.as_uri(), wait_until="load")
        time.sleep(0.2)
        page.screenshot(path=str(out_png), type="png")
        print(f"Rendered card -> {out_png}")
    context.close()


def capture_scene_01_live(browser) -> tuple[Path, float]:
    """Capture live Home Portal hero part (~12.5s) for Scene 1."""
    context, page, ready_offset = open_ready_page(browser, record_video=True)
    t0 = time.monotonic()

    move_cursor_to(page, 960, 260, wait_s=1.2)
    # Highlight Hero headline & chips
    move_and_hover(page, page.get_by_role("heading", name="Apply for Government Schemes Just by Speaking"), wait_s=1.4)
    move_and_hover(page, page.locator("text=Live Voice Translation"), wait_s=2.0)
    move_and_hover(page, page.locator("text=Annual Family Income"), wait_s=2.0)
    # Gentle scroll down slightly to show top of schemes + Voice Pill Dock
    smooth_scroll(page, 260, duration_ms=1800)
    move_and_hover(page, page.locator('aside[aria-label="Gov Assistant"]'), wait_s=1.5)
    elapsed = time.monotonic() - t0
    if elapsed < 12.6:
        time.sleep(12.6 - elapsed)

    return save_video(context, page, "raw_scene_01_live.webm"), ready_offset


def capture_scene_02(browser) -> tuple[Path, float]:
    """Portal walkthrough: tricolor header, Ashoka crest, Hero card, 6 schemes, bottom Voice Pill Dock (~27s)."""
    context, page, ready_offset = open_ready_page(browser, record_video=True)
    t0 = time.monotonic()

    # Showcase tricolor masthead & Ashoka crest
    move_and_hover(page, page.locator("header h1"), wait_s=2.0)
    move_cursor_to(page, 420, 46, wait_s=1.2)
    # Showcase Hero Live Voice Translation card
    move_and_hover(page, page.locator("text=Live Voice Translation"), wait_s=2.8)
    # Smooth scroll to 6 Schemes grid
    smooth_scroll_to_el(page, page.locator("#schemes-heading"), offset=-95, duration_ms=1400)
    time.sleep(0.6)

    scheme_titles = [
        "PM Vidyalaxmi Yojana",
        "PM-KISAN Samman Nidhi",
        "PM Ujjwala Yojana",
        "PM Jan Dhan Yojana",
        "Ayushman Bharat — PM-JAY",
        "PM Awas Yojana (PMAY)",
    ]
    for idx, title in enumerate(scheme_titles):
        if idx == 3:
            smooth_scroll(page, 690, duration_ms=950)
            time.sleep(0.3)
        card_heading = page.locator("article h4", has_text=title).first
        move_and_hover(page, card_heading, wait_s=1.4)
        time.sleep(0.55)

    # Highlight bottom floating Voice Pill Dock & centered Mic Orb
    mic_orb = page.locator('aside[aria-label="Gov Assistant"] button').first
    move_and_hover(page, mic_orb, wait_s=1.8)
    # Hover language pill on the Voice Dock
    lang_btn = page.locator('aside[aria-label="Gov Assistant"] button[title*="Switch voice language"]')
    move_and_hover(page, lang_btn, wait_s=1.4)

    elapsed = time.monotonic() - t0
    if elapsed < 27.1:
        time.sleep(27.1 - elapsed)

    return save_video(context, page, "raw_scene_02.webm"), ready_offset


def capture_scene_03(browser) -> tuple[Path, float]:
    """How Gov Assistant Works 3-step guide + Built for Bharat regional language switch (~20.3s)."""
    context, page, ready_offset = open_ready_page(browser, record_video=True)
    t0 = time.monotonic()

    smooth_scroll_to_el(page, page.locator("#how-it-works-heading"), offset=-100, duration_ms=1400)
    time.sleep(0.6)
    move_and_hover(page, page.locator("text=Speak Naturally").first, wait_s=1.1)
    move_and_hover(page, page.locator("text=Auto-Fill & Verify").first, wait_s=1.1)
    move_and_hover(page, page.locator("text=Instant QR Receipt").first, wait_s=1.1)

    # Scroll to Built for Bharat
    smooth_scroll_to_el(page, page.locator("#built-for-bharat-heading"), offset=-110, duration_ms=1200)
    time.sleep(0.7)

    # Click Hindi card (auto-scrolls to #schemes-heading showing Hindi localized names!)
    hindi_btn = page.locator("button", has_text="हिंदी (Hindi)").first
    move_and_click(page, hindi_btn, pre_wait=0.5, post_wait=2.4)

    # Scroll back down to Built for Bharat, switch to Marathi briefly, then English
    smooth_scroll_to_el(page, page.locator("#built-for-bharat-heading"), offset=-110, duration_ms=1100)
    time.sleep(0.4)
    marathi_btn = page.locator("button", has_text="मराठी (Marathi)").first
    move_and_click(page, marathi_btn, pre_wait=0.45, post_wait=1.8)

    smooth_scroll_to_el(page, page.locator("#built-for-bharat-heading"), offset=-110, duration_ms=900)
    english_btn = page.locator("button", has_text="English (India)").first
    move_and_click(page, english_btn, pre_wait=0.4, post_wait=1.2)

    elapsed = time.monotonic() - t0
    if elapsed < 20.3:
        time.sleep(20.3 - elapsed)

    return save_video(context, page, "raw_scene_03.webm"), ready_offset


def capture_scene_04_and_05(browser) -> tuple[Path, float, float, float]:
    """Continuous Demo Mode walkthrough (Scene 4) + QR Receipt & Check Status (Scene 5)."""
    context, page, ready_offset = open_ready_page(browser, record_video=True)
    t0 = time.monotonic()

    # Open Demo Mode from top header
    demo_btn = page.get_by_role("button", name="Demo Mode")
    move_and_click(page, demo_btn, pre_wait=0.5, post_wait=0.8)

    inp = page.get_by_placeholder("Simulate spoken phrase...")
    send_btn = page.get_by_role("button", name="Send")

    def speak_phrase(text: str, wait_after: float = 2.2) -> None:
        move_and_hover(page, inp, wait_s=0.25)
        inp.fill(text)
        time.sleep(0.25)
        move_and_click(page, send_btn, pre_wait=0.2, post_wait=wait_after)

    # 1. Open PM Vidyalaxmi
    speak_phrase("Apply for PM Vidyalaxmi education loan", wait_after=2.6)

    # 2. Mid-sentence self-correction (Riya -> Priya Deshmukh)
    speak_phrase("Mera naam Riya... nahi Priya Deshmukh hai", wait_after=3.4)

    # 3. Parent name
    speak_phrase("Prakash Deshmukh", wait_after=2.2)

    # 4. Multi-field extraction (Age + City + State -> advances to Step 2)
    speak_phrase("Age 20 from Pune Maharashtra", wait_after=3.3)

    # 5. Step 2: College & Course
    speak_phrase("COEP Pune", wait_after=2.1)
    speak_phrase("Engineering", wait_after=2.2)

    # 6. Indian numeral normalization ("dhai lakh" -> 250000) + green Real-Time Eligibility Badge!
    speak_phrase("Meri aay dhai lakh rupaye hai", wait_after=4.2)

    # 7. Loan amount -> advances to Step 3
    speak_phrase("5 lakh", wait_after=2.8)

    # 8. Step 3: Bank details -> advances to Step 4 Review
    speak_phrase("State Bank of India", wait_after=2.1)
    speak_phrase("30124567890", wait_after=2.1)
    speak_phrase("SBIN0001234", wait_after=3.4)

    # Smooth scroll down Step 4 Review so judges see all filled details + submit button
    smooth_scroll(page, 460, duration_ms=1400)
    time.sleep(1.8)

    # Mark exact split timestamp between Scene 4 and Scene 5
    t_split = time.monotonic() - t0
    print(f"Scene 4 -> Scene 5 split timestamp: {t_split:.3f}s")

    # === SCENE 5: Confirm by voice -> Printable QR Receipt -> Check Status ===
    smooth_scroll(page, 0, duration_ms=700)
    speak_phrase("Haan jama karo", wait_after=2.8)

    # Read generated Tracking ID & show QR Receipt + Checklist
    tid = page.locator("p.font-mono.text-xl").inner_text().strip()
    print(f"Generated Receipt Tracking ID: {tid}")
    move_and_hover(page, page.locator("text=Scan to verify Tracking ID"), wait_s=2.0)
    smooth_scroll(page, 420, duration_ms=1200)
    time.sleep(2.0)
    smooth_scroll(page, 0, duration_ms=800)

    # Click Check Status in header
    status_nav = page.locator("header").get_by_role("button", name="Check Status")
    move_and_click(page, status_nav, pre_wait=0.45, post_wait=0.9)

    # Enter saved Tracking ID & look up live status
    tid_input = page.get_by_placeholder("Enter Tracking ID")
    move_and_hover(page, tid_input, wait_s=0.35)
    tid_input.fill(tid)
    time.sleep(0.35)
    lookup_btn = page.locator('form button:has-text("Check Status")')
    move_and_click(page, lookup_btn, pre_wait=0.35, post_wait=2.5)
    move_and_hover(page, page.get_by_text("Submitted & Under Verification").first, wait_s=2.2)

    t_end = time.monotonic() - t0
    print(f"Scene 4+5 total capture duration: {t_end:.3f}s (Scene 5: {t_end - t_split:.3f}s)")

    path = save_video(context, page, "raw_scene_04_05.webm")
    return path, ready_offset, t_split, t_end


def main() -> None:
    manifest = json.loads((AUDIO_DIR / "manifest.json").read_text())
    print("Loaded audio manifest:", [(m["id"], m["duration"]) for m in manifest])

    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=CHROME_PATH, headless=True)
        render_html_cards(browser)
        p1, off1 = capture_scene_01_live(browser)
        print("Captured:", p1, f"offset={off1:.2f}s")
        p2, off2 = capture_scene_02(browser)
        print("Captured:", p2, f"offset={off2:.2f}s")
        p3, off3 = capture_scene_03(browser)
        print("Captured:", p3, f"offset={off3:.2f}s")
        p45, off45, t_split, t_end = capture_scene_04_and_05(browser)
        print("Captured:", p45, f"offset={off45:.2f}s")
        browser.close()

    meta = {
        "scene_01_live_offset_s": round(off1, 3),
        "scene_02_offset_s": round(off2, 3),
        "scene_03_offset_s": round(off3, 3),
        "scene_04_05_offset_s": round(off45, 3),
        "scene_04_05_split_s": round(t_split, 3),
        "scene_04_05_total_s": round(t_end, 3),
    }
    (CLIPS_DIR / "capture_meta.json").write_text(json.dumps(meta, indent=2))
    print("Capture complete:", meta)


if __name__ == "__main__":
    main()
