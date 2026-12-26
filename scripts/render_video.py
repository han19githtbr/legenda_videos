"""Reusable video subtitling & branded outro renderer for Francês com 3 Nativos.

Usage:
    python scripts/render_video.py --config config/legenda_natal.json
    python scripts/render_video.py --config config/legenda_natal.json --presets stories_9x16 feed_4x5 feed_1x1
    python scripts/render_video.py --config config/legenda_natal.json --mode bilingual
"""

from __future__ import annotations

import argparse
import json
import subprocess
import sys
from pathlib import Path
from typing import Any

import cv2
import imageio_ffmpeg
import numpy as np
from PIL import Image, ImageDraw, ImageFont

SCRIPT_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = SCRIPT_DIR.parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

import graphics


def resolve_path(p: str | Path) -> Path:
    path = Path(p)
    return path if path.is_absolute() else (PROJECT_ROOT / path).resolve()


def format_srt_time(seconds: float) -> str:
    ms_total = max(0, int(round(seconds * 1000)))
    h = ms_total // 3_600_000
    ms_total %= 3_600_000
    m = ms_total // 60_000
    ms_total %= 60_000
    s = ms_total // 1000
    ms = ms_total % 1000
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def export_srt_files(project_cfg: dict[str, Any], out_dir: Path) -> None:
    """Export standalone FR, PT, and bilingual SRT files for platform captions."""
    name = project_cfg.get("project_name", "video")
    segments = project_cfg.get("segments", [])
    trim_start = float(project_cfg.get("trim_start", 0.0) or 0.0)
    trim_end = project_cfg.get("trim_end")

    variants = {
        "fr": lambda seg: seg.get("fr", "").strip(),
        "pt": lambda seg: seg.get("pt", "").strip(),
        "bilingue": lambda seg: "\n".join(
            [s for s in (seg.get("fr", "").strip(), seg.get("pt", "").strip()) if s]
        ),
    }

    for suffix, formatter in variants.items():
        lines: list[str] = []
        idx = 1
        for seg in segments:
            a = float(seg["start"]) - trim_start
            b = float(seg["end"]) - trim_start
            if trim_end is not None:
                max_t = float(trim_end) - trim_start
                if a >= max_t:
                    continue
                b = min(b, max_t)
            if b <= 0 or b <= a:
                continue
            a = max(0.0, a)
            text = formatter(seg)
            if not text:
                continue
            lines.append(f"{idx}\n{format_srt_time(a)} --> {format_srt_time(b)}\n{text}\n")
            idx += 1
        srt_path = out_dir / f"{name}_{suffix}.srt"
        srt_path.write_text("\n".join(lines), encoding="utf-8")
        print(f"  [SRT] {srt_path.name}")


def fit_frame(
    frame_bgr: np.ndarray,
    target_w: int,
    target_h: int,
    fit_mode: str = "cover",
    crop_y_bias: float = 0.0,
) -> np.ndarray:
    """Fit a video frame into (target_w, target_h) RGB uint8 using the chosen mode."""
    sh, sw = frame_bgr.shape[:2]
    src_ratio = sw / sh
    dst_ratio = target_w / target_h

    if fit_mode == "cover":
        if src_ratio > dst_ratio:
            scale = target_h / sh
            nw, nh = int(round(sw * scale)), target_h
        else:
            scale = target_w / sw
            nw, nh = target_w, int(round(sh * scale))
        resized = cv2.resize(frame_bgr, (nw, nh), interpolation=cv2.INTER_CUBIC)
        x0 = max(0, (nw - target_w) // 2)
        y0 = max(0, (nh - target_h) // 2)
        cropped = resized[y0 : y0 + target_h, x0 : x0 + target_w]
        return cv2.cvtColor(cropped, cv2.COLOR_BGR2RGB)

    if fit_mode == "crop_top":
        scale = max(target_w / sw, target_h / sh)
        nw, nh = int(round(sw * scale)), int(round(sh * scale))
        resized = cv2.resize(frame_bgr, (nw, nh), interpolation=cv2.INTER_CUBIC)
        x0 = max(0, (nw - target_w) // 2)
        y0 = max(0, int(round((nh - target_h) * crop_y_bias)))
        cropped = resized[y0 : y0 + target_h, x0 : x0 + target_w]
        return cv2.cvtColor(cropped, cv2.COLOR_BGR2RGB)

    # Default: "blur_pad" — keeps 100% of speaker head & hands over darkened blurred wings
    # Fast low-res blur (downsample -> blur -> upscale) looks identical and runs ~20x faster on CPU
    bg_scale = max(target_w / sw, target_h / sh)
    bw, bh = int(round(sw * bg_scale)), int(round(sh * bg_scale))
    small_w, small_h = max(1, target_w // 4), max(1, target_h // 4)
    bx0_src = max(0, int((bw - target_w) / 2 / bg_scale))
    by0_src = max(0, int((bh - target_h) / 2 / bg_scale))
    src_crop = frame_bgr[by0_src : sh - by0_src, bx0_src : sw - bx0_src]
    bg_small = cv2.resize(src_crop, (small_w, small_h), interpolation=cv2.INTER_LINEAR)
    bg_small = cv2.GaussianBlur(bg_small, (0, 0), sigmaX=7, sigmaY=7)
    bg = cv2.resize(bg_small, (target_w, target_h), interpolation=cv2.INTER_LINEAR)
    bg = (bg.astype(np.float32) * 0.45).astype(np.uint8)

    # Foreground fit (preserve full frame)
    fg_scale = min(target_w / sw, target_h / sh)
    fw, fh = int(round(sw * fg_scale)), int(round(sh * fg_scale))
    fg = cv2.resize(frame_bgr, (fw, fh), interpolation=cv2.INTER_CUBIC)
    fx0 = (target_w - fw) // 2
    fy0 = (target_h - fh) // 2

    # Crisp subtle dark border around foreground panel
    if fx0 >= 2:
        bg[fy0 : fy0 + fh, fx0 - 2 : fx0] = (18, 22, 30)
        bg[fy0 : fy0 + fh, fx0 + fw : min(target_w, fx0 + fw + 2)] = (18, 22, 30)
    bg[fy0 : fy0 + fh, fx0 : fx0 + fw] = fg
    return cv2.cvtColor(bg, cv2.COLOR_BGR2RGB)


def blend_rgba_region(rgb: np.ndarray, overlay_rgba: np.ndarray, y0: int, y1: int, x0: int, x1: int) -> None:
    """In-place fast numpy alpha compositing only over the non-transparent ROI."""
    roi_ov = overlay_rgba
    alpha = roi_ov[:, :, 3:4].astype(np.float32) * (1.0 / 255.0)
    fg = roi_ov[:, :, :3].astype(np.float32)
    bg = rgb[y0:y1, x0:x1].astype(np.float32)
    rgb[y0:y1, x0:x1] = (fg * alpha + bg * (1.0 - alpha)).astype(np.uint8)


def build_corner_badge(width: int, height: int, brand: dict[str, Any]) -> np.ndarray:
    """Optional subtle @handle badge in top-right corner during the main video."""
    overlay = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    font = ImageFont.truetype(brand["fonts"]["bold"], 26)
    text = f"@{brand['instagram_handle']}"
    tw = draw.textlength(text, font=font)
    pad_x, pad_y = 18, 10
    box_w = int(tw + pad_x * 2)
    box_h = 48
    x1 = width - 38
    x0 = x1 - box_w
    y0 = 180 if height >= 1600 else 36
    y1 = y0 + box_h
    draw.rounded_rectangle((x0, y0, x1, y1), radius=24, fill=(8, 54, 86, 175))
    draw.text((x0 + pad_x, y0 + 7), text, font=font, fill=(255, 255, 255, 235))
    return np.array(overlay, dtype=np.uint8)


def probe_has_audio(ffmpeg_exe: str, video_path: Path) -> bool:
    res = subprocess.run([ffmpeg_exe, "-i", str(video_path)], capture_output=True, text=True)
    return "Audio:" in res.stderr


def render_preset(
    preset_name: str,
    brand: dict[str, Any],
    project_cfg: dict[str, Any],
    clean_logo: Image.Image,
    out_dir: Path,
    mode_override: str | None = None,
) -> Path:
    ffmpeg_exe = imageio_ffmpeg.get_ffmpeg_exe()
    preset = brand["presets"][preset_name]
    width = int(preset["width"])
    height = int(preset["height"])
    fps = int(preset.get("fps", 30))
    fit_mode = preset.get("fit_mode", "cover")
    crop_y_bias = float(preset.get("crop_y_bias", 0.0))
    sub_mode = mode_override or project_cfg.get("subtitle_mode") or brand["subtitles"].get("mode", "bilingual")

    input_video = resolve_path(project_cfg["input_video"])
    if not input_video.exists():
        raise FileNotFoundError(f"Video not found: {input_video}")

    cap = cv2.VideoCapture(str(input_video))
    src_fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    src_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    src_dur = src_frames / src_fps

    trim_start = float(project_cfg.get("trim_start", 0.0) or 0.0)
    trim_end = float(project_cfg["trim_end"]) if project_cfg.get("trim_end") is not None else src_dur
    trim_end = min(trim_end, src_dur)
    main_dur = max(0.1, trim_end - trim_start)

    outro_dur = float(brand["outro"].get("duration_sec", 4.8))
    trans_dur = min(float(brand["outro"].get("transition_sec", 0.45)), outro_dur * 0.4, main_dur * 0.3)

    main_total_frames = int(round(main_dur * fps))
    outro_total_frames = int(round(outro_dur * fps))
    trans_frames = max(1, int(round(trans_dur * fps)))

    # Pre-render each subtitle overlay once, cropped to its tight non-empty ROI for speed!
    rendered_subs: list[tuple[float, float, np.ndarray, int, int, int, int]] = []
    for seg in project_cfg.get("segments", []):
        a = float(seg["start"]) - trim_start
        b = float(seg["end"]) - trim_start
        if b <= 0 or a >= main_dur:
            continue
        ov = graphics.render_subtitle_overlay(
            width, height, preset, brand,
            seg.get("fr", ""), seg.get("pt", ""),
            mode=sub_mode,
        )
        arr = np.array(ov, dtype=np.uint8)
        ys, xs = np.where(arr[:, :, 3] > 0)
        if len(ys) > 0:
            y0, y1 = int(ys.min()), int(ys.max()) + 1
            x0, x1 = int(xs.min()), int(xs.max()) + 1
            rendered_subs.append((max(0.0, a), min(main_dur, b), arr[y0:y1, x0:x1].copy(), y0, y1, x0, x1))

    show_corner = brand.get("subtitles", {}).get("show_corner_handle", False)
    corner_roi: tuple[np.ndarray, int, int, int, int] | None = None
    if show_corner:
        cb = build_corner_badge(width, height, brand)
        ys, xs = np.where(cb[:, :, 3] > 0)
        if len(ys) > 0:
            y0, y1 = int(ys.min()), int(ys.max()) + 1
            x0, x1 = int(xs.min()), int(xs.max()) + 1
            corner_roi = (cb[y0:y1, x0:x1].copy(), y0, y1, x0, x1)

    outro = graphics.OutroRenderer(width, height, preset, brand, clean_logo)

    project_name = project_cfg.get("project_name", input_video.stem)
    out_path = out_dir / f"{project_name}_{preset_name}.mp4"
    out_dir.mkdir(parents=True, exist_ok=True)

    has_audio = probe_has_audio(ffmpeg_exe, input_video)
    audio_cfg = brand.get("audio", {})
    total_dur = main_dur + outro_dur

    # Build ffmpeg command piping raw RGB24 frames to H.264/AAC MP4 (Instagram & Facebook ready)
    cmd = [
        ffmpeg_exe,
        "-y",
        "-f", "rawvideo",
        "-vcodec", "rawvideo",
        "-s", f"{width}x{height}",
        "-pix_fmt", "rgb24",
        "-r", str(fps),
        "-i", "-",  # video stdin
    ]

    if has_audio:
        cmd += ["-ss", f"{trim_start:.3f}", "-t", f"{main_dur:.3f}", "-i", str(input_video)]
        afilters: list[str] = []
        if audio_cfg.get("normalize", True):
            hp = int(audio_cfg.get("highpass_hz", 80))
            lufs = float(audio_cfg.get("target_lufs", -16.0))
            afilters.append(f"highpass=f={hp}")
            afilters.append(f"loudnorm=I={lufs}:TP=-1.5:LRA=11")
        afilters.append(f"afade=t=out:st={max(0.0, main_dur - 0.35):.3f}:d=0.35")
        afilters.append(f"apad=whole_dur={total_dur:.3f}")
        cmd += [
            "-map", "0:v:0",
            "-map", "1:a:0",
            "-af", ",".join(afilters),
            "-c:a", "aac",
            "-b:a", "192k",
            "-ar", "48000",
        ]
    else:
        cmd += ["-map", "0:v:0", "-an"]

    cmd += [
        "-c:v", "libx264",
        "-preset", "medium",
        "-crf", "19",
        "-profile:v", "high",
        "-level", "4.1",
        "-pix_fmt", "yuv420p",
        "-movflags", "+faststart",
        "-shortest",
        str(out_path),
    ]

    print(f"Rendering {preset['label']} -> {out_path.name} ({width}x{height} @ {fps}fps, ~{total_dur:.1f}s)...")
    import tempfile
    stderr_file = tempfile.TemporaryFile()
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stderr=stderr_file)
    assert proc.stdin is not None

    # Read source frames sequentially with target-time resampling
    cap.set(cv2.CAP_PROP_POS_MSEC, trim_start * 1000.0)
    cur_src_idx = 0
    ret, last_bgr = cap.read()
    if not ret:
        cap.release()
        proc.kill()
        stderr_file.close()
        raise RuntimeError(f"Failed to read first frame from {input_video}")

    last_rgb = fit_frame(last_bgr, width, height, fit_mode, crop_y_bias)
    last_src_t = 0.0

    # 1. Main video frames + burned-in subtitles
    for fi in range(main_total_frames):
        t = fi / fps
        # Advance source frame to match t
        while last_src_t + (0.5 / src_fps) < t:
            ok, bgr = cap.read()
            if not ok:
                break
            cur_src_idx += 1
            last_src_t = cur_src_idx / src_fps
            last_bgr = bgr
            last_rgb = fit_frame(last_bgr, width, height, fit_mode, crop_y_bias)

        frame_rgb = last_rgb

        # Find active subtitle(s) at time t
        active = [item for item in rendered_subs if item[0] <= t <= item[1]]
        if active or corner_roi is not None:
            frame_rgb = frame_rgb.copy()
            if corner_roi is not None:
                c_arr, cy0, cy1, cx0, cx1 = corner_roi
                blend_rgba_region(frame_rgb, c_arr, cy0, cy1, cx0, cx1)
            for (_, _, s_arr, sy0, sy1, sx0, sx1) in active:
                blend_rgba_region(frame_rgb, s_arr, sy0, sy1, sx0, sx1)

        proc.stdin.write(frame_rgb.tobytes())

    final_video_rgb = last_rgb
    cap.release()

    # 2. Animated Outro frames (with smooth crossfade from final video frame)
    for oi in range(outro_total_frames):
        ot = oi / fps
        outro_rgb = outro.render_frame(ot)
        if oi < trans_frames:
            alpha = graphics.ease_out_cubic((oi + 1) / trans_frames)
            outro_rgb = (
                outro_rgb.astype(np.float32) * alpha
                + final_video_rgb.astype(np.float32) * (1.0 - alpha)
            ).astype(np.uint8)
        proc.stdin.write(outro_rgb.tobytes())

    proc.stdin.close()
    rc = proc.wait()
    stderr_file.seek(0)
    stderr_bytes = stderr_file.read()
    stderr_file.close()
    if rc != 0:
        err_text = stderr_bytes.decode("utf-8", errors="replace")[-1200:]
        raise RuntimeError(f"ffmpeg failed (code {rc}):\n{err_text}")

    size_mb = out_path.stat().st_size / (1024 * 1024)
    print(f"  [OK] {out_path} ({size_mb:.2f} MB)")
    return out_path


def main() -> None:
    parser = argparse.ArgumentParser(description="Legendar e padronizar vídeo com logo e CTA Instagram.")
    parser.add_argument("--brand", default="config/brand.json", help="Caminho para brand.json")
    parser.add_argument("--config", required=True, help="Caminho para o JSON de legendas do vídeo")
    parser.add_argument("--presets", nargs="*", help="Presets a gerar (ex.: stories_9x16 feed_4x5 feed_1x1)")
    parser.add_argument("--mode", choices=["bilingual", "fr", "pt"], help="Sobrescreve modo de legenda")
    parser.add_argument("--out-dir", default="output", help="Pasta de saída")
    parser.add_argument("--no-srt", action="store_true", help="Não exportar arquivos .srt")
    args = parser.parse_args()

    brand = json.loads(resolve_path(args.brand).read_text(encoding="utf-8"))
    project_cfg = json.loads(resolve_path(args.config).read_text(encoding="utf-8"))
    out_dir = resolve_path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    logo_src = resolve_path(brand["logo_path"])
    clean_logo_path = PROJECT_ROOT / "assets" / "logo_clean.png"
    clean_logo = graphics.prepare_clean_logo(
        logo_src,
        graphics.hex_to_rgb(brand["colors"]["cream_bg"]),
        out_path=clean_logo_path,
    )

    presets = args.presets or project_cfg.get("presets") or ["stories_9x16", "feed_4x5"]

    if not args.no_srt:
        export_srt_files(project_cfg, out_dir)

    for preset_name in presets:
        if preset_name not in brand["presets"]:
            raise ValueError(f"Preset desconhecido: {preset_name}. Disponíveis: {list(brand['presets'].keys())}")
        render_preset(
            preset_name=preset_name,
            brand=brand,
            project_cfg=project_cfg,
            clean_logo=clean_logo,
            out_dir=out_dir,
            mode_override=args.mode,
        )

    print("Concluído com sucesso!")


if __name__ == "__main__":
    main()
