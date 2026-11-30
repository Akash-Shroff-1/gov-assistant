#!/usr/bin/env python3
"""Generate per-scene AI narration MP3s with edge-tts (with macOS say fallback) and probe exact durations."""

import asyncio
import json
import subprocess
import sys
from pathlib import Path

import static_ffmpeg

static_ffmpeg.add_paths()

BASE_DIR = Path(__file__).resolve().parent
AUDIO_DIR = BASE_DIR / "audio"
AUDIO_DIR.mkdir(parents=True, exist_ok=True)

VOICE = "en-IN-PrabhatNeural"
RATE = "+5%"

SCENES = [
    {
        "id": "scene_01",
        "title": "01 • Problem & Intro",
        "text": (
            "Across Bharat, welfare schemes exist—yet English-only portals and confusing forms force "
            "millions of citizens and seniors to pay cyber-cafe middlemen. Meet Gov Assistant, built "
            "for the Scaler and Wispr Flow Hackathon: a hands-free multilingual voice layer for "
            "applying just by speaking."
        ),
    },
    {
        "id": "scene_02",
        "title": "02 • Portal & 6 Schemes",
        "text": (
            "Gov Assistant wraps an authentic National Citizen Services Portal—with a frosted tricolor "
            "masthead, Ashoka crest, and live voice translation preview. Citizens can browse six "
            "flagship schemes: PM Vidyalaxmi, PM-KISAN, PM Ujjwala, PM Jan Dhan, Ayushman Bharat, and "
            "PM Awas Yojana—guided by our floating Voice Pill dock and centered state-aware mic orb."
        ),
    },
    {
        "id": "scene_03",
        "title": "03 • Built for Bharat",
        "text": (
            "Built for Bharat, it works in three simple steps: speak naturally, auto-fill and verify, "
            "and get an instant QR receipt. Switch live between Hindi, Marathi, Tamil, and Indian "
            "English—speaking your mother tongue while capturing clean official English portal entries."
        ),
    },
    {
        "id": "scene_04",
        "title": "04 • Live Guided Auto-Fill",
        "text": (
            "Let's open Demo Mode and apply for PM Vidyalaxmi. One spoken phrase launches the four-step "
            "form. Watch mid-sentence self-correction: saying Riya, then correcting to Priya "
            "Deshmukh—auto-filled in English with a voice-filled badge. A single sentence extracts age, "
            "city, and state together and advances to Step Two. Saying family income is dhai lakh "
            "normalizes to two lakh fifty thousand rupees, shows Heard-to-Filled confirmation, and "
            "triggers green eligibility badges for full interest subvention. After filling loan and "
            "bank details across Step Three, she reaches Step Four to review."
        ),
    },
    {
        "id": "scene_05",
        "title": "05 • QR Receipt & Tracking",
        "text": (
            "Confirming by voice submits the application and generates a printable acknowledgement "
            "receipt—with a unique Tracking ID, document checklist, and scannable QR code. Citizens can "
            "also open Check Status anytime, enter or speak their Tracking ID, and verify live progress "
            "without middlemen."
        ),
    },
    {
        "id": "scene_06",
        "title": "06 • Wispr Flow Architecture",
        "text": (
            "Under the hood, 16 kilohertz PCM WAV audio streams over WebSocket to the Wispr Flow Voice "
            "Interface API—injecting scheme dictionary context and active textbox contents for filler "
            "removal and auto-edits—feeding our deterministic Indian-numeral and eligibility engine. "
            "Gov Assistant: inclusive voice access for Bharat. Thank you!"
        ),
    },
]


def probe_duration(path: Path) -> float:
    out = subprocess.check_output(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(path),
        ],
        text=True,
    ).strip()
    return float(out)


async def generate_one(scene: dict) -> dict:
    import edge_tts

    out_path = AUDIO_DIR / f"{scene['id']}.mp3"
    try:
        communicate = edge_tts.Communicate(scene["text"], voice=VOICE, rate=RATE)
        await communicate.save(str(out_path))
        backend = f"edge-tts ({VOICE})"
    except Exception as exc:
        print(f"[WARN] edge-tts failed for {scene['id']} ({exc}); falling back to macOS say (Rishi)", file=sys.stderr)
        aiff_path = AUDIO_DIR / f"{scene['id']}.aiff"
        subprocess.run(["say", "-v", "Rishi", "-r", "190", "-o", str(aiff_path), scene["text"]], check=True)
        subprocess.run(
            ["ffmpeg", "-y", "-i", str(aiff_path), "-ar", "48000", "-ac", "2", "-b:a", "192k", str(out_path)],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        aiff_path.unlink(missing_ok=True)
        backend = "say (Rishi)"

    dur = probe_duration(out_path)
    return {
        "id": scene["id"],
        "title": scene["title"],
        "file": str(out_path),
        "duration": round(dur, 3),
        "backend": backend,
        "text": scene["text"],
    }


async def main() -> None:
    results = []
    for scene in SCENES:
        info = await generate_one(scene)
        results.append(info)
        print(f"{info['id']}: {info['duration']:.2f}s [{info['backend']}]")

    total_speech = sum(r["duration"] for r in results)
    estimated_video = total_speech + len(results) * 0.70 - (len(results) - 1) * 0.35
    print(f"\nTotal raw speech: {total_speech:.2f}s | Estimated final video: {estimated_video:.2f}s")

    manifest_path = AUDIO_DIR / "manifest.json"
    manifest_path.write_text(json.dumps(results, indent=2))
    print(f"Saved manifest -> {manifest_path}")


if __name__ == "__main__":
    asyncio.run(main())
