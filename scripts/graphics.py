"""High-resolution reusable graphics engine for Francês com 3 Nativos videos."""

from __future__ import annotations

import math
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont


def hex_to_rgb(hex_color: str) -> tuple[int, int, int]:
    h = hex_color.lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))


def ease_out_cubic(t: float) -> float:
    t = max(0.0, min(1.0, t))
    return 1.0 - (1.0 - t) ** 3


def ease_out_back(t: float) -> float:
    t = max(0.0, min(1.0, t))
    c1 = 1.70158
    c3 = c1 + 1.0
    return 1.0 + c3 * ((t - 1.0) ** 3) + c1 * ((t - 1.0) ** 2)


def prepare_clean_logo(
    logo_path: Path,
    target_bg_rgb: tuple[int, int, int],
    out_path: Path | None = None,
) -> Image.Image:
    """Remove rounded outer white corners and match background seamlessly."""
    src = Image.open(logo_path).convert("RGBA")
    arr = np.array(src, dtype=np.float32)

    # Identify cream/white background pixels close to neutral bright tones.
    r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]
    sat = np.maximum(np.maximum(r, g), b) - np.minimum(np.minimum(r, g), b)
    lum = 0.299 * r + 0.587 * g + 0.114 * b

    # Soft alpha ramp so text/edges stay anti-aliased without white halos.
    bg_score = np.clip((lum - 208.0) / 36.0, 0.0, 1.0) * np.clip(
        (24.0 - sat) / 16.0, 0.0, 1.0
    )
    alpha = (1.0 - bg_score) * 255.0

    # Slight RGB decontamination for partially transparent edge pixels.
    # Replace near-background pixels smoothly with target cream tint.
    out = arr.copy()
    out[:, :, 3] = np.clip(alpha, 0, 255)

    # Also clear tiny rounded-border corner specks from compressed source logos.
    h_img, w_img = out.shape[:2]
    margin = max(2, min(w_img, h_img) // 22)
    yy, xx = np.mgrid[0:h_img, 0:w_img]
    corner_mask = (
        ((xx < margin) & (yy < margin))
        | ((xx >= w_img - margin) & (yy < margin))
        | ((xx < margin) & (yy >= h_img - margin))
        | ((xx >= w_img - margin) & (yy >= h_img - margin))
    )
    out[corner_mask, 3] = 0

    # Also build a transparent RGBA version for flexible reuse.
    transparent_img = Image.fromarray(out.astype(np.uint8), mode="RGBA")
    if out_path is not None:
        out_path.parent.mkdir(parents=True, exist_ok=True)
        transparent_img.save(out_path)
    return transparent_img


def upscale_logo(logo_rgba: Image.Image, max_w: int, max_h: int) -> Image.Image:
    """Resize logo cleanly while preserving aspect ratio and crisp edges."""
    w, h = logo_rgba.size
    scale = min(max_w / w, max_h / h)
    nw, nh = max(1, int(round(w * scale))), max(1, int(round(h * scale)))
    resized = logo_rgba.resize((nw, nh), Image.Resampling.LANCZOS)
    # Apply subtle sharpening on RGB channels only to keep alpha clean.
    r, g, b, a = resized.split()
    rgb = Image.merge("RGB", (r, g, b)).filter(
        ImageFilter.UnsharpMask(radius=1.1, percent=95, threshold=4)
    )
    r2, g2, b2 = rgb.split()
    return Image.merge("RGBA", (r2, g2, b2, a))


def draw_instagram_icon(size: int) -> Image.Image:
    """Render a crisp, vector-quality Instagram gradient icon (RGBA)."""
    ss = 4
    s = size * ss

    # Build authentic smooth Instagram diagonal gradient.
    yy, xx = np.mgrid[0:s, 0:s].astype(np.float32) / max(1, s - 1)

    # Key stops inspired by the Instagram brand gradient:
    # bottom-left yellow/orange -> middle magenta -> top-right purple/blue.
    d_yellow = np.sqrt((xx - 0.16) ** 2 + (yy - 0.94) ** 2)
    d_orange = np.sqrt((xx - 0.25) ** 2 + (yy - 0.72) ** 2)
    d_pink = np.sqrt((xx - 0.62) ** 2 + (yy - 0.45) ** 2)
    d_purple = np.sqrt((xx - 0.88) ** 2 + (yy - 0.08) ** 2)

    w_y = np.exp(-(d_yellow**2) / 0.16)
    w_o = np.exp(-(d_orange**2) / 0.20)
    w_p = np.exp(-(d_pink**2) / 0.28)
    w_v = np.exp(-(d_purple**2) / 0.26)
    w_sum = w_y + w_o + w_p + w_v + 1e-6

    r = (w_y * 255 + w_o * 247 + w_p * 225 + w_v * 88) / w_sum
    g = (w_y * 214 + w_o * 119 + w_p * 48 + w_v * 81) / w_sum
    b = (w_y * 85 + w_o * 55 + w_p * 108 + w_v * 216) / w_sum

    grad_rgb = np.stack([np.clip(r, 0, 255), np.clip(g, 0, 255), np.clip(b, 0, 255)], axis=-1).astype(np.uint8)
    grad = Image.fromarray(grad_rgb, mode="RGB").convert("RGBA")

    # Rounded square mask.
    mask = Image.new("L", (s, s), 0)
    md = ImageDraw.Draw(mask)
    outer_r = int(s * 0.24)
    md.rounded_rectangle((0, 0, s - 1, s - 1), radius=outer_r, fill=255)
    grad.putalpha(mask)

    draw = ImageDraw.Draw(grad)
    stroke = max(2, int(s * 0.072))

    # Inner rounded camera frame.
    pad = int(s * 0.19)
    inner_r = int(s * 0.17)
    draw.rounded_rectangle(
        (pad, pad, s - 1 - pad, s - 1 - pad),
        radius=inner_r,
        outline=(255, 255, 255, 255),
        width=stroke,
    )

    # Center camera lens ring.
    cx, cy = s / 2.0, s / 2.0
    lens_r = s * 0.165
    draw.ellipse(
        (cx - lens_r, cy - lens_r, cx + lens_r, cy + lens_r),
        outline=(255, 255, 255, 255),
        width=stroke,
    )

    # Top-right flash dot.
    dot_r = s * 0.046
    dx, dy = s * 0.695, s * 0.305
    draw.ellipse((dx - dot_r, dy - dot_r, dx + dot_r, dy + dot_r), fill=(255, 255, 255, 255))

    return grad.resize((size, size), Image.Resampling.LANCZOS)


def _draw_rounded_capsule(
    draw: ImageDraw.ImageDraw,
    x0: float,
    y0: float,
    x1: float,
    y1: float,
    radius: float,
    fill: tuple[int, int, int, int],
    outline: tuple[int, int, int, int] | None = None,
    width: int = 0,
) -> None:
    draw.rounded_rectangle(
        (x0, y0, x1, y1), radius=radius, fill=fill, outline=outline, width=width
    )


def draw_pointing_hand(size: int, angle_deg: float = 0.0) -> tuple[Image.Image, tuple[float, float]]:
    """Render a crisp illustrated hand pointing straight UP (index tip at top).

    Returns (rgba_image, (tip_x, tip_y)) where (tip_x, tip_y) is the exact pixel
    coordinate of the index fingertip in the returned image.
    """
    ss = 4
    w = int(size * 0.90) * ss
    h = int(size * 1.15) * ss
    canvas = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(canvas)

    # Warm friendly skin palette + crisp French-navy contour for brand cohesion.
    skin = (247, 198, 158, 255)
    skin_shade = (229, 169, 127, 255)
    skin_hi = (255, 224, 194, 255)
    nail = (255, 240, 232, 255)
    cuff = (8, 54, 86, 255)       # French navy sleeve cuff
    cuff_stripe = (212, 23, 34, 255)  # Subtle French red trim
    outline = (8, 54, 86, 255)
    ow = max(4, int(size * 0.042 * ss))

    # Coordinates normalized inside canvas width (cx = 0.48)
    cx = w * 0.44
    # 1. Sleeve cuff at bottom
    cuff_top = h * 0.80
    cuff_bot = h * 0.96
    cuff_l = w * 0.25
    cuff_r = w * 0.77
    d.rounded_rectangle(
        (cuff_l, cuff_top, cuff_r, cuff_bot),
        radius=int(w * 0.07),
        fill=cuff,
        outline=outline,
        width=ow,
    )
    # Red accent band across cuff
    d.rectangle(
        (cuff_l + ow, cuff_top + int(h * 0.032), cuff_r - ow, cuff_top + int(h * 0.056)),
        fill=cuff_stripe,
    )
    # Small white button on cuff
    btn_r = w * 0.025
    d.ellipse(
        (cuff_r - w * 0.10 - btn_r, cuff_top + h * 0.095 - btn_r,
         cuff_r - w * 0.10 + btn_r, cuff_top + h * 0.095 + btn_r),
        fill=(250, 248, 244, 255),
    )

    # 2. Palm base (main hand shape connecting wrist to knuckles)
    palm_l, palm_t, palm_r, palm_b = w * 0.26, h * 0.41, w * 0.76, h * 0.83
    d.rounded_rectangle(
        (palm_l, palm_t, palm_r, palm_b),
        radius=int(w * 0.18),
        fill=skin,
        outline=outline,
        width=ow,
    )

    # 3. Extended index finger pointing straight UP
    idx_w = w * 0.205
    idx_l = cx - idx_w * 0.56
    idx_r = idx_l + idx_w
    idx_t = h * 0.045
    idx_b = h * 0.52
    d.rounded_rectangle(
        (idx_l, idx_t, idx_r, idx_b),
        radius=int(idx_w * 0.5),
        fill=skin,
        outline=outline,
        width=ow,
    )
    # Blend seam between index finger base and palm (soft fill over inner outline)
    d.rectangle(
        (idx_l + ow * 0.85, palm_t + ow * 0.2, idx_r - ow * 0.85, h * 0.56),
        fill=skin,
    )
    # Fingernail highlight near tip
    nail_pad_x = idx_w * 0.22
    nail_t = idx_t + idx_w * 0.16
    nail_b = nail_t + idx_w * 0.42
    d.rounded_rectangle(
        (idx_l + nail_pad_x, nail_t, idx_r - nail_pad_x, nail_b),
        radius=int(idx_w * 0.24),
        fill=nail,
        outline=(210, 148, 114, 255),
        width=max(2, ow // 3),
    )
    # Subtle highlight streak along left side of finger
    d.rounded_rectangle(
        (idx_l + ow * 1.15, nail_b + idx_w * 0.18, idx_l + ow * 1.7, palm_t + h * 0.04),
        radius=max(2, ow // 3),
        fill=skin_hi,
    )

    # 4. Three curled fingers (middle, ring, pinky) on the right side
    curled_specs = [
        (w * 0.445, h * 0.365, w * 0.150, h * 0.205, skin),
        (w * 0.565, h * 0.405, w * 0.145, h * 0.195, skin_shade),
        (w * 0.675, h * 0.455, w * 0.132, h * 0.180, skin_shade),
    ]
    for fx, fy, fw, fh, fcol in curled_specs:
        d.rounded_rectangle(
            (fx, fy, fx + fw, fy + fh),
            radius=int(fw * 0.48),
            fill=fcol,
            outline=outline,
            width=ow,
        )
        # Small knuckle crease line
        kx0, kx1 = fx + fw * 0.24, fx + fw * 0.76
        ky = fy + fh * 0.42
        d.line((kx0, ky, kx1, ky), fill=(195, 130, 92, 220), width=max(2, ow // 3))

    # 5. Soft shadow curve inside palm under curled fingers
    d.arc(
        (w * 0.32, h * 0.56, w * 0.66, h * 0.76),
        start=20,
        end=150,
        fill=skin_shade,
        width=max(3, int(ow * 0.9)),
    )

    # 6. Thumb tucked naturally from the left side across the palm base
    thumb_pts = [
        (w * 0.27, h * 0.66),
        (w * 0.20, h * 0.56),
        (w * 0.24, h * 0.46),
        (w * 0.35, h * 0.46),
        (w * 0.44, h * 0.54),
        (w * 0.41, h * 0.66),
    ]
    d.polygon(thumb_pts, fill=skin)
    d.rounded_rectangle(
        (w * 0.19, h * 0.48, w * 0.45, h * 0.66),
        radius=int(w * 0.09),
        fill=skin,
        outline=outline,
        width=ow,
    )
    # Soft crease inside thumb
    d.arc(
        (w * 0.27, h * 0.51, w * 0.48, h * 0.69),
        start=100,
        end=200,
        fill=skin_shade,
        width=max(2, ow // 2),
    )

    # Downsample to crisp RGBA
    dw, dh = int(size * 0.90), int(size * 1.15)
    hand = canvas.resize((dw, dh), Image.Resampling.LANCZOS)

    # Fingertip position before rotation
    tip_x = (idx_l + idx_r) / 2.0 / ss
    tip_y = idx_t / ss

    if abs(angle_deg) > 0.01:
        # Rotate around center and track exact fingertip location
        orig_w, orig_h = hand.size
        cx0, cy0 = orig_w / 2.0, orig_h / 2.0
        rotated = hand.rotate(angle_deg, resample=Image.Resampling.BICUBIC, expand=True)
        new_w, new_h = rotated.size
        rad = math.radians(-angle_deg)
        dx, dy = tip_x - cx0, tip_y - cy0
        rx = dx * math.cos(rad) - dy * math.sin(rad) + new_w / 2.0
        ry = dx * math.sin(rad) + dy * math.cos(rad) + new_h / 2.0
        return rotated, (rx, ry)

    return hand, (tip_x, tip_y)


def wrap_text(
    text: str,
    font: ImageFont.FreeTypeFont,
    max_width: int,
    draw: ImageDraw.ImageDraw,
) -> list[str]:
    """Wrap text cleanly to fit max_width pixels, balancing two-line wraps."""
    text = text.strip()
    if not text:
        return []
    words = text.split()
    lines: list[str] = []
    cur = ""
    for word in words:
        trial = word if not cur else f"{cur} {word}"
        bbox = draw.textbbox((0, 0), trial, font=font)
        if (bbox[2] - bbox[0]) <= max_width or not cur:
            cur = trial
        else:
            lines.append(cur)
            cur = word
    if cur:
        lines.append(cur)

    # Rebalance 2-line wrap so line 2 isn't a tiny orphan word
    if len(lines) == 2 and len(words) >= 4:
        best_pair = lines
        best_diff = abs(
            draw.textlength(lines[0], font=font) - draw.textlength(lines[1], font=font)
        )
        for i in range(1, len(words)):
            l1 = " ".join(words[:i])
            l2 = " ".join(words[i:])
            if (
                draw.textlength(l1, font=font) <= max_width
                and draw.textlength(l2, font=font) <= max_width
            ):
                diff = abs(draw.textlength(l1, font=font) - draw.textlength(l2, font=font))
                if diff < best_diff:
                    best_diff = diff
                    best_pair = [l1, l2]
        lines = best_pair
    return lines


def render_subtitle_overlay(
    width: int,
    height: int,
    preset: dict[str, Any],
    brand: dict[str, Any],
    fr_text: str,
    pt_text: str,
    mode: str = "bilingual",
) -> Image.Image:
    """Render a transparent RGBA overlay containing the styled subtitle card."""
    overlay = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)

    colors = brand["colors"]
    fonts_cfg = brand["fonts"]

    font_fr = ImageFont.truetype(fonts_cfg["bold"], preset["subtitle_font_fr"])
    font_pt = ImageFont.truetype(fonts_cfg["italic"], preset["subtitle_font_pt"])

    max_inner_w = preset["subtitle_max_width"] - 64

    lines_fr: list[str] = []
    lines_pt: list[str] = []
    if mode in ("bilingual", "fr") and fr_text:
        lines_fr = wrap_text(fr_text, font_fr, max_inner_w, draw)
    if mode in ("bilingual", "pt") and pt_text:
        pt_font_use = font_pt if mode == "bilingual" else font_fr
        lines_pt = wrap_text(pt_text, pt_font_use, max_inner_w, draw)
    else:
        pt_font_use = font_pt

    if not lines_fr and not lines_pt:
        return overlay

    line_h_fr = int(preset["subtitle_font_fr"] * 1.24)
    line_h_pt = int((preset["subtitle_font_pt"] if mode == "bilingual" else preset["subtitle_font_fr"]) * 1.24)
    gap_between_langs = 10 if (lines_fr and lines_pt) else 0

    block_h = len(lines_fr) * line_h_fr + gap_between_langs + len(lines_pt) * line_h_pt

    max_line_w = 0.0
    for ln in lines_fr:
        max_line_w = max(max_line_w, draw.textlength(ln, font=font_fr))
    for ln in lines_pt:
        max_line_w = max(max_line_w, draw.textlength(ln, font=pt_font_use))

    pad_x = 34
    pad_y = 22
    box_w = min(preset["subtitle_max_width"], int(max_line_w + pad_x * 2))
    box_h = block_h + pad_y * 2

    box_x0 = (width - box_w) // 2
    box_y1 = height - preset["subtitle_bottom_margin"]
    box_y0 = box_y1 - box_h
    box_x1 = box_x0 + box_w

    radius = 24

    # Soft shadow behind subtitle card
    shadow = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow)
    sd.rounded_rectangle(
        (box_x0, box_y0 + 6, box_x1, box_y1 + 6),
        radius=radius,
        fill=(0, 0, 0, 95),
    )
    shadow = shadow.filter(ImageFilter.GaussianBlur(10))
    overlay = Image.alpha_composite(overlay, shadow)
    draw = ImageDraw.Draw(overlay)

    # Rounded dark French-navy card
    bg_rgba = tuple(colors["subtitle_bg"])
    draw.rounded_rectangle(
        (box_x0, box_y0, box_x1, box_y1),
        radius=radius,
        fill=bg_rgba,
        outline=(255, 255, 255, 50),
        width=2,
    )

    # Subtle French tricolor top accent bar inside card (bright French royal blue, white, red)
    if brand.get("subtitles", {}).get("show_accent_bar", True):
        bar_w = min(144, box_w - 60)
        bar_h = 6
        bx0 = (width - bar_w) // 2
        by0 = box_y0 + 2
        third = bar_w // 3
        blue_flag = (29, 104, 196, 255)
        red_flag = (224, 32, 46, 255)
        draw.rectangle((bx0, by0, bx0 + third, by0 + bar_h), fill=blue_flag)
        draw.rectangle((bx0 + third, by0, bx0 + 2 * third, by0 + bar_h), fill=(255, 255, 255, 255))
        draw.rectangle((bx0 + 2 * third, by0, bx0 + bar_w, by0 + bar_h), fill=red_flag)

    # Draw text lines centered with subtle dark drop-shadow for sharpness
    cur_y = box_y0 + pad_y
    fr_rgb = hex_to_rgb(colors["subtitle_fr"])
    pt_rgb = hex_to_rgb(colors["subtitle_pt"] if mode == "bilingual" else colors["subtitle_fr"])

    for ln in lines_fr:
        tw = draw.textlength(ln, font=font_fr)
        tx = (width - tw) / 2.0
        draw.text((tx + 1, cur_y + 2), ln, font=font_fr, fill=(0, 0, 0, 120))
        draw.text((tx, cur_y), ln, font=font_fr, fill=(*fr_rgb, 255))
        cur_y += line_h_fr

    cur_y += gap_between_langs

    for ln in lines_pt:
        tw = draw.textlength(ln, font=pt_font_use)
        tx = (width - tw) / 2.0
        draw.text((tx + 1, cur_y + 2), ln, font=pt_font_use, fill=(0, 0, 0, 110))
        draw.text((tx, cur_y), ln, font=pt_font_use, fill=(*pt_rgb, 255))
        cur_y += line_h_pt

    return overlay


class OutroRenderer:
    """Precomputes static elements once and renders smooth animated outro frames."""

    def __init__(self, width: int, height: int, preset: dict[str, Any], brand: dict[str, Any], clean_logo: Image.Image):
        self.width = width
        self.height = height
        self.preset = preset
        self.brand = brand
        self.colors = brand["colors"]
        self.navy = hex_to_rgb(self.colors["navy"])
        self.red = hex_to_rgb(self.colors["red"])
        self.cream = hex_to_rgb(self.colors["cream_bg"])
        self.muted = hex_to_rgb(self.colors["muted_text"])

        self.safe_top = preset.get("outro_safe_top", 100)
        self.safe_bottom = preset.get("outro_safe_bottom", 100)
        self.usable_h = height - self.safe_top - self.safe_bottom
        self.cx = width // 2

        # Background canvas with subtle decorative tricolor frame & soft glow
        self.bg = self._build_background()

        # Upscaled logo
        self.logo = upscale_logo(
            clean_logo,
            max_w=preset.get("outro_logo_max_w", 380),
            max_h=preset.get("outro_logo_max_h", 400),
        )

        # Fonts scaled proportionally to canvas
        is_tall = height >= 1600
        is_square = height <= 1120
        cta_size = 50 if is_tall else (40 if is_square else 46)
        sub_size = 30 if is_tall else (25 if is_square else 28)
        handle_size = 40 if is_tall else (34 if is_square else 38)

        fonts_cfg = brand["fonts"]
        self.font_cta = ImageFont.truetype(fonts_cfg["serif_bold"], cta_size)
        self.font_sub = ImageFont.truetype(fonts_cfg["italic"], sub_size)
        self.font_handle = ImageFont.truetype(fonts_cfg["bold"], handle_size)

        self.cta_pt = brand["outro"]["cta_pt"]
        self.cta_fr = brand["outro"]["cta_fr"]
        self.handle_text = f"@{brand['instagram_handle']}"

        # Compute vertical layout centered within safe zone
        dummy = ImageDraw.Draw(self.bg)
        icon_size = 86 if is_tall else (72 if is_square else 80)
        self.icon_size = icon_size
        self.ig_icon = draw_instagram_icon(icon_size)

        handle_w = dummy.textlength(self.handle_text, font=self.font_handle)
        pill_pad_l = 24
        pill_pad_r = 38
        pill_gap = 22
        pill_h = icon_size + 36
        pill_w = min(width - 96, int(pill_pad_l + icon_size + pill_gap + handle_w + pill_pad_r))

        # Fit handle font gently if very wide
        while (pill_pad_l + icon_size + pill_gap + handle_w + pill_pad_r) > width - 96 and handle_size > 24:
            handle_size -= 2
            self.font_handle = ImageFont.truetype(fonts_cfg["bold"], handle_size)
            handle_w = dummy.textlength(self.handle_text, font=self.font_handle)
        pill_w = int(pill_pad_l + icon_size + pill_gap + handle_w + pill_pad_r)

        # Heights of components
        logo_h = self.logo.height
        div_h = 6
        cta_bbox = dummy.textbbox((0, 0), self.cta_pt, font=self.font_cta)
        cta_h = cta_bbox[3] - cta_bbox[1]
        sub_bbox = dummy.textbbox((0, 0), self.cta_fr, font=self.font_sub)
        sub_h = sub_bbox[3] - sub_bbox[1]

        hand_size = 155 if is_tall else (128 if is_square else 142)
        self.hand_img, self.hand_tip = draw_pointing_hand(hand_size, angle_deg=-22.0)

        gap_logo_div = 36 if is_tall else (22 if is_square else 30)
        gap_div_cta = 34 if is_tall else (20 if is_square else 28)
        gap_cta_sub = 12
        gap_sub_pill = 42 if is_tall else (24 if is_square else 34)
        hand_reserve_below = int(self.hand_img.height * 0.78)

        total_h = (
            logo_h + gap_logo_div + div_h + gap_div_cta + cta_h
            + gap_cta_sub + sub_h + gap_sub_pill + pill_h + hand_reserve_below
        )

        # If square or tight, tighten gaps smoothly
        scale_gaps = 1.0
        if total_h > self.usable_h:
            scale_gaps = max(0.45, (self.usable_h - logo_h - cta_h - sub_h - pill_h - hand_reserve_below) / max(1, (gap_logo_div + div_h + gap_div_cta + gap_cta_sub + gap_sub_pill)))
            gap_logo_div = int(gap_logo_div * scale_gaps)
            gap_div_cta = int(gap_div_cta * scale_gaps)
            gap_sub_pill = int(gap_sub_pill * scale_gaps)
            total_h = (
                logo_h + gap_logo_div + div_h + gap_div_cta + cta_h
                + gap_cta_sub + sub_h + gap_sub_pill + pill_h + hand_reserve_below
            )

        y = self.safe_top + max(0, (self.usable_h - total_h) // 2)
        self.logo_pos = (self.cx - self.logo.width // 2, y)
        y += logo_h + gap_logo_div

        self.div_y = y
        y += div_h + gap_div_cta

        self.cta_y = y
        y += cta_h + gap_cta_sub

        self.sub_y = y
        y += sub_h + gap_sub_pill

        self.pill_box = (
            self.cx - pill_w // 2,
            y,
            self.cx + pill_w // 2,
            y + pill_h,
        )
        self.icon_cx = self.pill_box[0] + pill_pad_l + icon_size // 2
        self.icon_cy = y + pill_h // 2
        self.icon_pos = (self.icon_cx - icon_size // 2, self.icon_cy - icon_size // 2)
        self.handle_x = self.pill_box[0] + pill_pad_l + icon_size + pill_gap
        self.handle_y = self.icon_cy - dummy.textbbox((0, 0), self.handle_text, font=self.font_handle)[3] // 2 - 4

        # Anchor point for the fingertip: directly below-left of the Instagram icon,
        # tilted -22 deg (pointing up-right) straight toward the icon center!
        self.target_tip_x = self.icon_cx - int(icon_size * 0.14)
        self.target_tip_y = self.pill_box[3] - int(pill_h * 0.06)

        # Pre-render static shadow for the pill card
        self.pill_layer = self._build_pill_layer()

    def _build_background(self) -> Image.Image:
        # Smooth halo-free radial gradient in RGB (pure soft warm white behind logo -> cream edges)
        yy, xx = np.mgrid[0:self.height, 0:self.width].astype(np.float32)
        gy = self.safe_top + self.usable_h * 0.30
        sigma_x = self.width * 0.48
        sigma_y = self.height * 0.30
        dist2 = ((xx - self.cx) / sigma_x) ** 2 + ((yy - gy) / sigma_y) ** 2
        glow_factor = np.exp(-dist2 * 1.15)[..., None]

        base_rgb = np.array(self.cream, dtype=np.float32).reshape(1, 1, 3)
        center_rgb = np.array([255.0, 255.0, 255.0], dtype=np.float32).reshape(1, 1, 3)
        rgb = np.clip(base_rgb * (1.0 - glow_factor * 0.72) + center_rgb * (glow_factor * 0.72), 0, 255).astype(np.uint8)
        bg = Image.fromarray(rgb, mode="RGB").convert("RGBA")
        draw = ImageDraw.Draw(bg)

        # Top & bottom crisp French tricolor ribbons (full bleed)
        stripe_h = 16 if self.height >= 1600 else 12
        third = self.width // 3
        for y0 in (0, self.height - stripe_h):
            draw.rectangle((0, y0, third, y0 + stripe_h), fill=(*self.navy, 255))
            draw.rectangle((third, y0, 2 * third, y0 + stripe_h), fill=(255, 255, 255, 255))
            draw.rectangle((2 * third, y0, self.width, y0 + stripe_h), fill=(*self.red, 255))

        # Subtle thin decorative border inset
        inset = 26
        draw.rounded_rectangle(
            (inset, inset + stripe_h, self.width - inset, self.height - inset - stripe_h),
            radius=28,
            outline=(*self.navy, 30),
            width=2,
        )
        return bg

    def _build_pill_layer(self) -> Image.Image:
        layer = Image.new("RGBA", (self.width, self.height), (0, 0, 0, 0))
        x0, y0, x1, y1 = self.pill_box
        radius = (y1 - y0) // 2

        # Soft floating shadow
        shadow = Image.new("RGBA", (self.width, self.height), (0, 0, 0, 0))
        sd = ImageDraw.Draw(shadow)
        sd.rounded_rectangle((x0, y0 + 10, x1, y1 + 10), radius=radius, fill=(8, 54, 86, 42))
        shadow = shadow.filter(ImageFilter.GaussianBlur(14))
        layer = Image.alpha_composite(layer, shadow)

        draw = ImageDraw.Draw(layer)
        pill_bg = hex_to_rgb(self.colors["pill_bg"])
        pill_border = hex_to_rgb(self.colors["pill_border"])
        draw.rounded_rectangle(
            (x0, y0, x1, y1),
            radius=radius,
            fill=(*pill_bg, 255),
            outline=(*pill_border, 255),
            width=3,
        )

        # Instagram gradient icon inside pill
        layer.alpha_composite(self.ig_icon, dest=self.icon_pos)

        # Page handle next to the icon
        draw = ImageDraw.Draw(layer)
        draw.text((self.handle_x, self.handle_y), self.handle_text, font=self.font_handle, fill=(*self.navy, 255))
        return layer

    def _composite_with_alpha(self, base: Image.Image, overlay: Image.Image, alpha: float, dest: tuple[int, int] = (0, 0)) -> None:
        if alpha <= 0.005:
            return
        if alpha >= 0.995:
            base.alpha_composite(overlay, dest=dest)
            return
        tmp = overlay.copy()
        a = tmp.getchannel("A").point(lambda v: int(v * alpha))
        tmp.putalpha(a)
        base.alpha_composite(tmp, dest=dest)

    def render_frame(self, t: float) -> np.ndarray:
        """Render one RGB uint8 numpy frame of the animated outro at local time t (sec)."""
        frame = self.bg.copy()
        draw = ImageDraw.Draw(frame)

        # 1. Animated Logo entrance (gentle pop-in 0.0s -> 0.55s)
        p_logo = ease_out_back(t / 0.55)
        a_logo = ease_out_cubic(t / 0.40)
        scale = 0.88 + 0.12 * p_logo
        lw = max(1, int(round(self.logo.width * scale)))
        lh = max(1, int(round(self.logo.height * scale)))
        logo_scaled = self.logo if (lw == self.logo.width and lh == self.logo.height) else self.logo.resize((lw, lh), Image.Resampling.BILINEAR)
        lx = self.cx - lw // 2
        ly = self.logo_pos[1] + (self.logo.height - lh) // 2
        self._composite_with_alpha(frame, logo_scaled, a_logo, dest=(lx, ly))

        # 2. Divider + CTA text fade/slide in (0.25s -> 0.75s)
        p_cta = ease_out_cubic((t - 0.22) / 0.48)
        if p_cta > 0.01:
            div_w = int(200 * p_cta)
            if div_w > 4:
                dx0 = self.cx - div_w // 2
                draw.rounded_rectangle((dx0, self.div_y, dx0 + div_w // 2, self.div_y + 5), radius=2, fill=(*self.navy, int(255 * p_cta)))
                draw.rounded_rectangle((dx0 + div_w // 2, self.div_y, dx0 + div_w, self.div_y + 5), radius=2, fill=(*self.red, int(255 * p_cta)))

            slide = int((1.0 - p_cta) * 20)
            cta_w = draw.textlength(self.cta_pt, font=self.font_cta)
            draw.text((self.cx - cta_w / 2, self.cta_y + slide), self.cta_pt, font=self.font_cta, fill=(*self.navy, int(255 * p_cta)))

            sub_w = draw.textlength(self.cta_fr, font=self.font_sub)
            draw.text((self.cx - sub_w / 2, self.sub_y + slide), self.cta_fr, font=self.font_sub, fill=(*self.muted, int(255 * p_cta)))

        # 3. Instagram pill button entrance (0.45s -> 0.90s)
        p_pill = ease_out_cubic((t - 0.42) / 0.45)
        if p_pill > 0.01:
            slide_p = int((1.0 - p_pill) * 26)
            self._composite_with_alpha(frame, self.pill_layer, p_pill, dest=(0, slide_p))

            # Animated pulse ripple ring right around the Instagram icon!
            pulse_t = max(0.0, t - 0.85)
            if pulse_t > 0.0:
                cycle = (pulse_t * 1.15) % 1.0
                ring_r = self.icon_size * (0.50 + 0.34 * cycle)
                ring_a = int(195 * (1.0 - cycle) * p_pill)
                if ring_a > 4:
                    rx0 = self.icon_cx - ring_r
                    ry0 = self.icon_cy - ring_r + slide_p
                    rx1 = self.icon_cx + ring_r
                    ry1 = self.icon_cy + ring_r + slide_p
                    ring_layer = Image.new("RGBA", (self.width, self.height), (0, 0, 0, 0))
                    rd = ImageDraw.Draw(ring_layer)
                    rd.ellipse((rx0, ry0, rx1, ry1), outline=(225, 48, 108, ring_a), width=6)
                    frame.alpha_composite(ring_layer)

        # 4. Animated pointing finger tapping toward the Instagram icon (0.72s onward)
        p_hand = ease_out_cubic((t - 0.68) / 0.42)
        if p_hand > 0.01:
            # Lively bounce synchronized with pulse ring (moves diagonally toward icon)
            bounce = math.sin(max(0.0, t - 0.85) * 1.15 * 2.0 * math.pi)
            tap = (1.0 - bounce) * 0.5  # 0..1 smooth periodic tap
            travel = 36.0 * (1.0 - tap) + 65.0 * (1.0 - p_hand)

            # Move along the exact finger axis (tilted -22 deg = pointing up-right):
            # retreat vector away from the Instagram icon is (-sin(22), +cos(22)).
            rad = math.radians(-22.0)
            offset_x = math.sin(rad) * travel
            offset_y = math.cos(rad) * travel

            tip_dest_x = self.target_tip_x + offset_x
            tip_dest_y = self.target_tip_y + offset_y
            hand_x = int(round(tip_dest_x - self.hand_tip[0]))
            hand_y = int(round(tip_dest_y - self.hand_tip[1]))

            # Subtle grounded drop-shadow beneath the pointing hand
            sh = self.hand_img.getchannel("A").point(lambda v: int(v * 0.22 * p_hand))
            sh_img = Image.new("RGBA", self.hand_img.size, (8, 54, 86, 0))
            sh_img.putalpha(sh)
            sh_img = sh_img.filter(ImageFilter.GaussianBlur(8))
            frame.alpha_composite(sh_img, dest=(hand_x + 8, hand_y + 12))

            self._composite_with_alpha(frame, self.hand_img, p_hand, dest=(hand_x, hand_y))

        return np.array(frame.convert("RGB"), dtype=np.uint8)
