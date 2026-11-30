#!/usr/bin/env python3
"""Normalize, badge, sync, crossfade, loudnorm, and export Gov_Assistant_Demo_Video.mp4."""

import json
import subprocess
from pathlib import Path

import static_ffmpeg
from PIL import Image, ImageDraw, ImageFont

static_ffmpeg.add_paths()

BASE_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = BASE_DIR.parent.parent
AUDIO_DIR = BASE_DIR / "audio"
CARDS_DIR = BASE_DIR / "cards"
CLIPS_DIR = BASE_DIR / "clips"
CHECK_DIR = BASE_DIR / "check_frames"
CHECK_DIR.mkdir(parents=True, exist_ok=True)

FINAL_OUTPUT = PROJECT_ROOT / "Gov_Assistant_Demo_Video.mp4"
XFADE_DUR = 0.35
LEAD_SILENCE = 0.20
TAIL_SILENCE = 0.50


def run_ffmpeg(args: list[str]) -> None:
    cmd = ["ffmpeg", "-y", "-hide_banner", "-loglevel", "warning", *args]
    subprocess.run(cmd, check=True)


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


def load_font(size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    candidates = [
        "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
        "/System/Library/Fonts/Helvetica.ttc",
        "/System/Library/Fonts/SFNS.ttf",
    ]
    for path in candidates:
        if Path(path).exists():
            try:
                return ImageFont.truetype(path, size=size)
            except Exception:
                continue
    return ImageFont.load_default()


def create_chapter_badge(text: str, out_path: Path) -> Path:
    """Create a crisp 2x supersampled transparent PNG pill badge."""
    scale = 2
    font = load_font(17 * scale)
    dummy = Image.new("RGBA", (10, 10))
    d = ImageDraw.Draw(dummy)
    bbox = d.textbbox((0, 0), text, font=font)
    tw = bbox[2] - bbox[0]
    th = bbox[3] - bbox[1]

    pad_x = 18 * scale
    pad_y = 10 * scale
    dot_r = 5 * scale
    dot_gap = 10 * scale

    w = pad_x * 2 + dot_r * 2 + dot_gap + tw
    h = max(36 * scale, th + pad_y * 2)

    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    radius = h // 2
    draw.rounded_rectangle(
        [(0, 0), (w - 1, h - 1)],
        radius=radius,
        fill=(9, 24, 46, 228),
        outline=(255, 255, 255, 55),
        width=1 * scale,
    )
    dot_cx = pad_x + dot_r
    dot_cy = h // 2
    draw.ellipse(
        [(dot_cx - dot_r, dot_cy - dot_r), (dot_cx + dot_r, dot_cy + dot_r)],
        fill=(52, 211, 153, 255),
    )
    text_x = pad_x + dot_r * 2 + dot_gap
    text_y = (h - th) // 2 - bbox[1]
    draw.text((text_x, text_y), text, font=font, fill=(248, 250, 252, 255))

    final = img.resize((w // scale, h // scale), Image.Resampling.LANCZOS)
    final.save(out_path, "PNG")
    return out_path


def fit_video_segment(
    src: Path,
    out_path: Path,
    target_dur: float,
    badge_png: Path,
    start_s: float = 0.0,
    end_s: float | None = None,
) -> None:
    """Trim source clip, adjust speed/pad smoothly to target_dur at 1920x1080 30fps, and overlay badge."""
    raw_total = probe_duration(src)
    actual_end = min(raw_total, end_s) if end_s is not None else raw_total
    actual_start = min(start_s, max(0.0, actual_end - 0.5))
    clip_len = max(0.5, actual_end - actual_start)

    ratio = target_dur / clip_len
    if 0.85 <= ratio <= 1.18:
        pts_factor = ratio
        pad_dur = 0.0
    elif ratio < 0.85:
        # Clip is much longer than needed: gently speed up max 1.15x and trim cleanly
        pts_factor = 1.0 / 1.15
        pad_dur = 0.0
    else:
        # Clip is slightly shorter: keep 1.0x and hold last frame cleanly
        pts_factor = 1.0
        pad_dur = max(0.0, target_dur - clip_len + 0.1)

    v_chain = (
        f"[0:v]trim=start={actual_start:.3f}:end={actual_end:.3f},setpts=PTS-STARTPTS,"
        f"fps=30,scale=1920:1080:flags=lanczos,"
        f"setpts={pts_factor:.6f}*PTS"
    )
    if pad_dur > 0:
        v_chain += f",tpad=stop_mode=clone:stop_duration={pad_dur:.3f}"
    v_chain += f",trim=duration={target_dur:.3f},setpts=PTS-STARTPTS,fps=30[base];"
    v_chain += "[base][1:v]overlay=x=W-w-28:y=18:format=auto,format=yuv420p,settb=AVTB,fps=30[out]"

    run_ffmpeg([
        "-i", str(src),
        "-i", str(badge_png),
        "-filter_complex", v_chain,
        "-map", "[out]",
        "-c:v", "libx264", "-preset", "fast", "-crf", "16", "-pix_fmt", "yuv420p", "-r", "30",
        str(out_path),
    ])


def build_scene_01(target_dur: float, offset_s: float, badge_png: Path, out_path: Path) -> None:
    cover_png = CARDS_DIR / "cover.png"
    live_webm = CLIPS_DIR / "raw_scene_01_live.webm"
    cover_dur = 9.0
    xfade_d = 0.40
    live_dur = target_dur - cover_dur + xfade_d

    raw_total = probe_duration(live_webm)
    actual_start = min(offset_s, max(0.0, raw_total - 2.0))
    clip_len = max(1.0, raw_total - actual_start)
    ratio = live_dur / clip_len
    pts_factor = ratio if 0.85 <= ratio <= 1.18 else 1.0
    pad_dur = max(0.0, live_dur - clip_len * pts_factor + 0.1)

    fc = (
        f"[0:v]scale=1920:1080,format=yuv420p,trim=duration={cover_dur:.3f},setpts=PTS-STARTPTS,settb=AVTB,fps=30[c];"
        f"[1:v]trim=start={actual_start:.3f},setpts=PTS-STARTPTS,fps=30,scale=1920:1080,"
        f"setpts={pts_factor:.6f}*PTS"
    )
    if pad_dur > 0:
        fc += f",tpad=stop_mode=clone:stop_duration={pad_dur:.3f}"
    fc += f",format=yuv420p,trim=duration={live_dur:.3f},setpts=PTS-STARTPTS,settb=AVTB,fps=30[l];"
    fc += f"[c][l]xfade=transition=fade:duration={xfade_d:.3f}:offset={cover_dur - xfade_d:.3f}[merged];"
    fc += f"[merged]trim=duration={target_dur:.3f},setpts=PTS-STARTPTS,fps=30[base];"
    fc += "[base][2:v]overlay=x=W-w-28:y=18:format=auto,format=yuv420p,settb=AVTB,fps=30[out]"

    run_ffmpeg([
        "-loop", "1", "-t", f"{cover_dur:.3f}", "-i", str(cover_png),
        "-i", str(live_webm),
        "-i", str(badge_png),
        "-filter_complex", fc,
        "-map", "[out]",
        "-c:v", "libx264", "-preset", "fast", "-crf", "16", "-pix_fmt", "yuv420p", "-r", "30",
        str(out_path),
    ])


def build_scene_06(target_dur: float, badge_png: Path, out_path: Path) -> None:
    arch_png = CARDS_DIR / "architecture.png"
    close_png = CARDS_DIR / "closing.png"
    xfade_d = 0.45
    arch_dur = max(12.0, target_dur - 7.0)
    close_dur = target_dur - arch_dur + xfade_d

    fc = (
        f"[0:v]scale=1920:1080,format=yuv420p,trim=duration={arch_dur:.3f},setpts=PTS-STARTPTS,settb=AVTB,fps=30[a];"
        f"[1:v]scale=1920:1080,format=yuv420p,trim=duration={close_dur:.3f},setpts=PTS-STARTPTS,settb=AVTB,fps=30[c];"
        f"[a][c]xfade=transition=fade:duration={xfade_d:.3f}:offset={arch_dur - xfade_d:.3f}[merged];"
        f"[merged]trim=duration={target_dur:.3f},setpts=PTS-STARTPTS,fps=30[base];"
        f"[base][2:v]overlay=x=W-w-28:y=18:enable='lt(t,{arch_dur - 0.3:.3f})':format=auto,format=yuv420p,settb=AVTB,fps=30[out]"
    )

    run_ffmpeg([
        "-loop", "1", "-t", f"{arch_dur:.3f}", "-i", str(arch_png),
        "-loop", "1", "-t", f"{close_dur:.3f}", "-i", str(close_png),
        "-i", str(badge_png),
        "-filter_complex", fc,
        "-map", "[out]",
        "-c:v", "libx264", "-preset", "fast", "-crf", "16", "-pix_fmt", "yuv420p", "-r", "30",
        str(out_path),
    ])


def build_padded_audio(mp3_path: Path, target_dur: float, out_wav: Path) -> None:
    delay_ms = int(round(LEAD_SILENCE * 1000))
    fc = (
        f"[0:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,"
        f"adelay={delay_ms}|{delay_ms},apad,atrim=0:{target_dur:.3f}[out]"
    )
    run_ffmpeg(["-i", str(mp3_path), "-filter_complex", fc, "-map", "[out]", str(out_wav)])


def main() -> None:
    manifest = json.loads((AUDIO_DIR / "manifest.json").read_text())
    meta = json.loads((CLIPS_DIR / "capture_meta.json").read_text())

    scene_durations: list[float] = []
    scene_videos: list[Path] = []
    scene_audios: list[Path] = []

    for idx, item in enumerate(manifest, start=1):
        sid = item["id"]
        target_dur = round(item["duration"] + LEAD_SILENCE + TAIL_SILENCE, 3)
        scene_durations.append(target_dur)

        badge_path = CARDS_DIR / f"badge_0{idx}.png"
        create_chapter_badge(item["title"], badge_path)

        vid_out = CLIPS_DIR / f"{sid}_vid.mp4"
        aud_out = CLIPS_DIR / f"{sid}_aud.wav"

        if idx == 1:
            build_scene_01(target_dur, meta["scene_01_live_offset_s"], badge_path, vid_out)
        elif idx == 2:
            fit_video_segment(
                CLIPS_DIR / "raw_scene_02.webm",
                vid_out,
                target_dur,
                badge_path,
                start_s=meta["scene_02_offset_s"],
            )
        elif idx == 3:
            fit_video_segment(
                CLIPS_DIR / "raw_scene_03.webm",
                vid_out,
                target_dur,
                badge_path,
                start_s=meta["scene_03_offset_s"],
            )
        elif idx == 4:
            s4_start = meta["scene_04_05_offset_s"]
            s4_end = s4_start + meta["scene_04_05_split_s"]
            fit_video_segment(
                CLIPS_DIR / "raw_scene_04_05.webm",
                vid_out,
                target_dur,
                badge_path,
                start_s=s4_start,
                end_s=s4_end,
            )
        elif idx == 5:
            s5_start = meta["scene_04_05_offset_s"] + meta["scene_04_05_split_s"]
            fit_video_segment(
                CLIPS_DIR / "raw_scene_04_05.webm",
                vid_out,
                target_dur,
                badge_path,
                start_s=s5_start,
            )
        elif idx == 6:
            build_scene_06(target_dur, badge_path, vid_out)

        build_padded_audio(Path(item["file"]), target_dur, aud_out)
        scene_videos.append(vid_out)
        scene_audios.append(aud_out)
        print(f"Built {sid}: target={target_dur:.2f}s actual_vid={probe_duration(vid_out):.2f}s actual_aud={probe_duration(aud_out):.2f}s")

    # Build stitched video + audio filter_complex with 0.35s crossfades
    inputs: list[str] = []
    for vp in scene_videos:
        inputs.extend(["-i", str(vp)])
    for ap in scene_audios:
        inputs.extend(["-i", str(ap)])

    n = len(scene_videos)
    v_filters = [f"[{i}:v]settb=AVTB,fps=30[vs{i}]" for i in range(n)]
    a_filters = []

    cumulative = scene_durations[0]
    prev_v = "[vs0]"
    prev_a = f"[{n}:a]"
    for i in range(1, n):
        offset = cumulative - XFADE_DUR
        out_v = "[vout]" if i == n - 1 else f"[vx{i}]"
        out_a = "[acat]" if i == n - 1 else f"[ax{i}]"
        v_filters.append(f"{prev_v}[vs{i}]xfade=transition=fade:duration={XFADE_DUR:.3f}:offset={offset:.3f}{out_v}")
        a_filters.append(f"{prev_a}[{n + i}:a]acrossfade=d={XFADE_DUR:.3f}:c1=tri:c2=tri{out_a}")
        prev_v = out_v
        prev_a = out_a
        cumulative = offset + scene_durations[i]

    a_filters.append("[acat]loudnorm=I=-16:TP=-1.5:LRA=11[aout]")
    full_fc = ";".join(v_filters + a_filters)

    run_ffmpeg([
        *inputs,
        "-filter_complex", full_fc,
        "-map", "[vout]",
        "-map", "[aout]",
        "-c:v", "libx264",
        "-preset", "medium",
        "-crf", "20",
        "-pix_fmt", "yuv420p",
        "-r", "30",
        "-c:a", "aac",
        "-b:a", "192k",
        "-ar", "48000",
        "-movflags", "+faststart",
        str(FINAL_OUTPUT),
    ])

    final_dur = probe_duration(FINAL_OUTPUT)
    print(f"\nExported {FINAL_OUTPUT} -> duration: {final_dur:.2f}s ({FINAL_OUTPUT.stat().st_size / (1024*1024):.2f} MB)")

    # Extract 6 verification keyframes (middle of each scene)
    t_cursor = 0.0
    for idx, dur in enumerate(scene_durations, start=1):
        sample_t = min(final_dur - 0.5, t_cursor + dur * 0.52)
        frame_out = CHECK_DIR / f"scene_0{idx}_check.png"
        run_ffmpeg([
            "-ss", f"{sample_t:.2f}",
            "-i", str(FINAL_OUTPUT),
            "-frames:v", "1",
            str(frame_out),
        ])
        print(f"Extracted verification frame -> {frame_out} (at t={sample_t:.2f}s)")
        t_cursor += dur - XFADE_DUR


if __name__ == "__main__":
    main()
