#!/usr/bin/env python3
"""
1:1 Nano Banana -> Articulated Animated SVG Mascot Tool (Mini-Miguel)

Usage:
  uv run --with vtracer --with pillow --with numpy python scripts/vectorize-mascot.py <input-image> <output-astro> [--debug-dir <dir>]

Pipeline:
  1. Flood-fill uniform dark background removal with crisp edge preservation.
  2. Clean anatomical layer segmentation (body, forearm sleeve, waving hand, head)
     with behind-joint collar/shoulder overlap so rotations never expose gaps.
  3. Clean iris interior replacement on the head layer so live SVG pupils track
     smoothly inside the exact Nano Banana eye sockets without double-iris ghosting.
  4. High-fidelity 1:1 cubic-spline vectorization via vtracer per layer.
  5. Assembly into an Astro SVG component with live articulated pupils, eyelids,
     happy eyes, natural lip-sync mouths, lens glint sweep, and mood FX.
"""

from __future__ import annotations

import argparse
import re
import tempfile
from collections import deque
from pathlib import Path

import numpy as np
import vtracer
from PIL import Image, ImageDraw, ImageFilter


def remove_background(img_rgb: Image.Image, tol: int = 24) -> Image.Image:
    """BFS flood-fill from image border matching corner background color."""
    arr = np.array(img_rgb, dtype=np.int16)
    h, w, _ = arr.shape
    bg = np.median(
        np.vstack([arr[0, :20], arr[0, -20:], arr[-1, :20], arr[-1, -20:]]),
        axis=0,
    )
    dist = np.sqrt(np.sum((arr - bg) ** 2, axis=2))

    visited = np.zeros((h, w), dtype=bool)
    bg_mask = np.zeros((h, w), dtype=bool)
    q: deque[tuple[int, int]] = deque()

    for x in range(w):
        for y in (0, h - 1):
            if dist[y, x] <= tol and not visited[y, x]:
                visited[y, x] = True
                q.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if dist[y, x] <= tol and not visited[y, x]:
                visited[y, x] = True
                q.append((y, x))

    while q:
        cy, cx = q.popleft()
        bg_mask[cy, cx] = True
        for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
            if 0 <= ny < h and 0 <= nx < w and not visited[ny, nx]:
                if dist[ny, nx] <= tol:
                    visited[ny, nx] = True
                    q.append((ny, nx))

    alpha = np.where(bg_mask, 0, 255).astype(np.uint8)
    # Remove tiny 1px dark anti-alias fringe right next to transparent pixels
    # only where pixel is very close to bg color
    alpha_img = Image.fromarray(alpha, mode="L")
    eroded = np.array(alpha_img.filter(ImageFilter.MinFilter(3)))
    fringe = (alpha == 255) & (eroded == 0) & (dist < tol * 1.9)
    alpha[fringe] = 0

    rgba = np.dstack([arr.astype(np.uint8), alpha])
    return Image.fromarray(rgba, mode="RGBA")


def poly_mask(size: tuple[int, int], pts: list[tuple[int, int]]) -> np.ndarray:
    m = Image.new("L", size, 0)
    ImageDraw.Draw(m).polygon(pts, fill=255)
    return np.array(m) > 0


def apply_mask(rgba: np.ndarray, keep: np.ndarray) -> Image.Image:
    out = rgba.copy()
    out[~keep, 3] = 0
    return Image.fromarray(out, mode="RGBA")


def clean_iris_interiors(head_rgba: np.ndarray) -> np.ndarray:
    """
    Replace ONLY the static brown irises inside the two sclera sockets with the
    exact sclera shading so live SVG pupils glide smoothly with zero ghosting.
    Coordinates are in 512x512 space matched to mini_miguel_master.
    """
    out = head_rgba.copy()
    h, w, _ = out.shape
    yy, xx = np.mgrid[0:h, 0:w]

    # Left iris ellipse centered at (200, 258), rx=20.5, ry=20.5
    # Right iris ellipse centered at (312, 249), rx=22.5, ry=22.5
    eyes = [
        (200.0, 258.0, 20.5, 20.5, 242.0),
        (312.0, 249.0, 22.5, 22.5, 232.0),
    ]

    for cx, cy, rx, ry, shadow_y in eyes:
        in_iris = ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2 <= 1.0
        # Never overwrite the thick dark upper lash above the sclera opening
        # Sample sclera white (#fdf8f5) and soft upper eyelid shadow (#d7c9cf)
        r = out[:, :, 0].astype(np.int16)
        g = out[:, :, 1].astype(np.int16)
        b = out[:, :, 2].astype(np.int16)
        # Keep very dark upper eyelash boundary at top edge
        is_lash = (yy < shadow_y - 4) & (r < 65) & (g < 50) & (b < 55)
        target = in_iris & (~is_lash) & (out[:, :, 3] > 128)

        # Soft vertical sclera gradient (upper lash shadow -> pure warm sclera white)
        t = np.clip((yy - (shadow_y - 6)) / 14.0, 0.0, 1.0)
        sr = (212 * (1 - t) + 253 * t).astype(np.uint8)
        sg = (198 * (1 - t) + 248 * t).astype(np.uint8)
        sb = (206 * (1 - t) + 245 * t).astype(np.uint8)
        out[target, 0] = sr[target]
        out[target, 1] = sg[target]
        out[target, 2] = sb[target]

    return out


def vectorize_layer(img: Image.Image, *, color_precision: int = 6, layer_diff: int = 24, speckle: int = 9, max_colors: int = 38) -> list[str]:
    cfg = vtracer.Config(
        clustering="color-cluster",
        hierarchical="stacked",
        mode="spline",
        filter_speckle=speckle,
        color_precision=color_precision,
        layer_difference=layer_diff,
        max_colors=max_colors,
        corner_threshold=55,
        length_threshold=3.5,
        max_iterations=10,
        splice_threshold=45,
        path_precision=1,
        optimize=1,
    )
    svg_text = cfg.convert_pixels(img.tobytes(), img.width, img.height)
    paths = re.findall(r"<path\b[^>]*/>", svg_text)
    return paths


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("input_image", type=Path)
    parser.add_argument("output_astro", type=Path)
    parser.add_argument("--debug-dir", type=Path, default=None)
    args = parser.parse_args()

    src = Image.open(args.input_image).convert("RGB").resize((512, 512), Image.Resampling.LANCZOS)
    cutout = remove_background(src, tol=25)
    rgba = np.array(cutout)
    size = (512, 512)

    # Exact segmentation masks verified on 512x512 master-grid-512.png:
    # 1. Waving hand (cleanly cut along wrist cuff crease, avoiding left ear!)
    hand_poly = [
        (30, 298), (130, 298), (146, 326), (144, 366), (130, 384), (104, 398), (82, 396), (30, 376)
    ]
    hand_mask = poly_mask(size, hand_poly)

    # 2. Raised forearm sleeve (from wrist cuff down to elbow/torso seam)
    sleeve_poly = [
        (82, 388), (136, 366), (168, 394), (174, 444), (168, 472), (82, 472)
    ]
    sleeve_mask = poly_mask(size, sleeve_poly) & (~hand_mask)

    # 3. Head (cap + MQ + curly hair + ears + face + full beard + glasses)
    # Follows the exact lower chin/beard contour & left ear cleanly without stray collar corners!
    head_poly = [
        (88, 36), (446, 36), (446, 314), (398, 342), (358, 342),
        (324, 349), (294, 364), (262, 370), (226, 365), (192, 351),
        (164, 330), (148, 304), (134, 292), (102, 232), (88, 176)
    ]
    head_mask = poly_mask(size, head_poly) & (~hand_mask)

    # 4. Hoodie body (everything remaining + subtle hidden overlap tucked under chin & elbow!)
    body_mask = (~head_mask) & (~hand_mask) & (~sleeve_mask)
    body_rgba = rgba.copy()
    body_rgba[~body_mask, 3] = 0
    body_img = Image.fromarray(body_rgba, mode="RGBA")
    bd = ImageDraw.Draw(body_img)
    # Subtle neck/collar tuck hidden behind chin so head tilt (±6°) never reveals a seam
    bd.ellipse((234, 355, 294, 384), fill=(194, 130, 100, 255))
    bd.ellipse((208, 358, 318, 384), fill=(36, 35, 45, 255))
    # Subtle sleeve tuck strictly inside elbow fold
    bd.polygon([(160, 412), (178, 412), (178, 466), (160, 466)], fill=(38, 37, 46, 255))
    body_img = Image.alpha_composite(body_img, apply_mask(rgba, body_mask))

    # Wrist cuff slight tuck behind hand so wrist wave never opens a gap
    sleeve_img = apply_mask(rgba, sleeve_mask)
    sd = ImageDraw.Draw(sleeve_img)
    sd.ellipse((98, 376, 136, 400), fill=(38, 37, 48, 255))
    sleeve_img = Image.alpha_composite(sleeve_img, apply_mask(rgba, sleeve_mask))

    hand_img = apply_mask(rgba, hand_mask)

    head_rgba = rgba.copy()
    head_rgba[~head_mask, 3] = 0
    head_clean_eyes = clean_iris_interiors(head_rgba)
    head_img = Image.fromarray(head_clean_eyes, mode="RGBA")

    if args.debug_dir:
        args.debug_dir.mkdir(parents=True, exist_ok=True)
        cutout.save(args.debug_dir / "0-cutout.png")
        body_img.save(args.debug_dir / "1-body.png")
        sleeve_img.save(args.debug_dir / "2-sleeve.png")
        hand_img.save(args.debug_dir / "3-hand.png")
        head_img.save(args.debug_dir / "4-head-clean-eyes.png")

    body_paths = vectorize_layer(body_img, color_precision=6, layer_diff=16, speckle=3, max_colors=28)
    sleeve_paths = vectorize_layer(sleeve_img, color_precision=6, layer_diff=24, speckle=9, max_colors=14)
    hand_paths = vectorize_layer(hand_img, color_precision=6, layer_diff=20, speckle=7, max_colors=18)
    head_paths = vectorize_layer(head_img, color_precision=6, layer_diff=18, speckle=7, max_colors=44)

    total_paths = len(body_paths) + len(sleeve_paths) + len(hand_paths) + len(head_paths)
    print(
        f"Vectorized 1:1 layers -> body:{len(body_paths)}, sleeve:{len(sleeve_paths)}, "
        f"hand:{len(hand_paths)}, head:{len(head_paths)} (total {total_paths} paths)"
    )

    body_svg = "\n      ".join(body_paths)
    sleeve_svg = "\n      ".join(sleeve_paths)
    hand_svg = "\n      ".join(hand_paths)
    head_svg = "\n      ".join(head_paths)

    defs_path = args.output_astro.with_name("MiniMiguelDefs.astro")
    defs_content = f"""---
// Auto-generated 1:1 Nano Banana spline-fitted vector layers (shared once per page via <use>)
---
<svg
  class="mm-shared-defs"
  width="0"
  height="0"
  aria-hidden="true"
  focusable="false"
  style="position:absolute;width:0;height:0;overflow:hidden;pointer-events:none"
>
  <defs>
    <g id="mm-art-torso">
      {body_svg}
    </g>
    <g id="mm-art-sleeve">
      {sleeve_svg}
    </g>
    <g id="mm-art-hand">
      {hand_svg}
    </g>
    <g id="mm-art-head">
      {head_svg}
    </g>
  </defs>
</svg>
"""
    defs_path.write_text(defs_content, encoding="utf-8")
    print(f"Wrote shared 1:1 vector defs ({len(defs_content):,} bytes) -> {defs_path}")

    astro_content = f"""---
interface Props {{
  idPrefix?: string;
  variant?: 'fab' | 'header';
  class?: string;
}}

const {{ idPrefix = 'mm', variant = 'fab', class: className = '' }} = Astro.props;
// Tight bottom-right corner bust for the launcher; crisp face close-up for the chat header
const viewBox = variant === 'header' ? '88 32 356 356' : '44 36 392 426';
const g = (name: string) => `${{idPrefix}}-${{name}}`;
---

<svg
  class:list={{['mm-svg', `mm-svg--${{variant}}`, className]}}
  viewBox={{viewBox}}
  preserveAspectRatio={{variant === 'fab' ? 'xMaxYMax meet' : 'xMidYMid meet'}}
  fill="none"
  xmlns="http://www.w3.org/2000/svg"
  aria-hidden="true"
  focusable="false"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <defs>
    <!-- Soft twilight ambient glow behind mascot -->
    <radialGradient id={{g('ambient')}} cx="52%" cy="50%" r="48%">
      <stop offset="0%" stop-color="#bfafff" stop-opacity="0.28" />
      <stop offset="56%" stop-color="#89dbd5" stop-opacity="0.09" />
      <stop offset="100%" stop-color="#080912" stop-opacity="0" />
    </radialGradient>

    <!-- Exact Nano Banana iris & skin palette for seamless live facial overlays -->
    <radialGradient id={{g('iris')}} cx="46%" cy="38%" r="58%">
      <stop offset="0%" stop-color="#76422c" />
      <stop offset="56%" stop-color="#4f271a" />
      <stop offset="100%" stop-color="#271212" />
    </radialGradient>

    <linearGradient id={{g('iris-glow')}} x1="0.5" y1="0" x2="0.5" y2="1">
      <stop offset="0%" stop-color="#bd7a4a" stop-opacity="0" />
      <stop offset="52%" stop-color="#df9d63" stop-opacity="0.88" />
      <stop offset="100%" stop-color="#f7c88d" stop-opacity="0.96" />
    </linearGradient>

    <radialGradient id={{g('lid-skin')}} cx="50%" cy="40%" r="65%">
      <stop offset="0%" stop-color="#f2c49e" />
      <stop offset="68%" stop-color="#e5ae87" />
      <stop offset="100%" stop-color="#d49674" />
    </radialGradient>

    <radialGradient id={{g('mouth-cover')}} cx="50%" cy="45%" r="55%">
      <stop offset="0%" stop-color="#e8b48e" stop-opacity="1" />
      <stop offset="72%" stop-color="#e4ad86" stop-opacity="0.98" />
      <stop offset="100%" stop-color="#df9f7b" stop-opacity="0" />
    </radialGradient>

    <linearGradient id={{g('lens-glint')}} x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0" />
      <stop offset="30%" stop-color="#d8cbff" stop-opacity="0.72" />
      <stop offset="52%" stop-color="#9cf4ec" stop-opacity="0.92" />
      <stop offset="72%" stop-color="#ffffff" stop-opacity="0.85" />
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0" />
    </linearGradient>

    <linearGradient id={{g('q-grad')}} x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#89dbd5" />
      <stop offset="100%" stop-color="#bfafff" />
    </linearGradient>

    <!-- Soft bottom edge feather on floating hoodie hem -->
    <linearGradient id={{g('bust-fade')}} x1="0" y1="0.88" x2="0" y2="1">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="1" />
      <stop offset="72%" stop-color="#ffffff" stop-opacity="0.96" />
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0" />
    </linearGradient>
    <mask id={{g('bust-mask')}}>
      <rect x="0" y="0" width="512" height="466" fill={{`url(#${{g('bust-fade')}})`}} />
    </mask>

    <!-- Exact sclera eye socket clips matched to 512x512 Nano Banana master -->
    <clipPath id={{g('clip-eye-l')}}>
      <path d="M167 262 C170 233 215 230 227 255 C226 286 181 290 167 262 Z" />
    </clipPath>
    <clipPath id={{g('clip-eye-r')}}>
      <path d="M279 253 C283 221 335 218 349 245 C346 280 293 285 279 253 Z" />
    </clipPath>

    <!-- Exact navigator glasses lens clips matched to 512x512 Nano Banana master -->
    <clipPath id={{g('clip-lens-l')}}>
      <path d="M148 247 C147 229 161 222 187 221 C215 220 232 225 233 245 C235 272 228 296 198 299 C165 302 150 288 148 247 Z" />
    </clipPath>
    <clipPath id={{g('clip-lens-r')}}>
      <path d="M264 242 C263 222 281 215 314 214 C342 213 356 221 356 242 C356 276 344 291 309 292 C276 293 265 275 264 242 Z" />
    </clipPath>
  </defs>

  {{variant === 'fab' && (
    <circle class="mm-halo" cx="256" cy="260" r="190" fill={{`url(#${{g('ambient')}})`}} />
  )}}

  <g class="mm-rig">
    <!-- LAYER 1: 1:1 VECTORIZED HOODIE TORSO & TWO-JOINT WAVING ARM -->
    <g class="mm-body">
      {{variant === 'fab' && (
        <g class="mm-wave-arm">
          <use href="#mm-art-sleeve" />
          <g class="mm-hand">
            <use href="#mm-art-hand" />
          </g>
        </g>
      )}}
      <g class="mm-torso">
        <use href="#mm-art-torso" />
      </g>
    </g>

    <!-- LAYER 2: 1:1 VECTORIZED HEAD (CAP, MQ, CURLS, FULL BEARD, GLASSES) + LIVE RIGGED FACE -->
    <g class="mm-head">
      <use href="#mm-art-head" />

      <!-- LIVE TRACKED IRISES & PUPILS (clipped cleanly inside Nano Banana eye sockets!) -->
      <g class="mm-eyes-open">
        <g clip-path={{`url(#${{g('clip-eye-l')}})`}}>
          <g class="mm-pupil mm-pupil-l">
            <ellipse cx="200" cy="259" rx="19.5" ry="21.5" fill={{`url(#${{g('iris')}})`}} stroke="#241114" stroke-width="2.2" />
            <path d="M183 264 C190 277 211 277 217 264 C214 280 187 280 183 264 Z" fill={{`url(#${{g('iris-glow')}})`}} />
            <ellipse cx="200.5" cy="258.5" rx="10.2" ry="11.4" fill="#1c0d11" />
            <ellipse cx="191.5" cy="249" rx="6.2" ry="7.2" fill="#ffffff" transform="rotate(-12 191.5 249)" />
            <circle cx="209.5" cy="268" r="2.5" fill="#ffebd4" />
          </g>
        </g>

        <g clip-path={{`url(#${{g('clip-eye-r')}})`}}>
          <g class="mm-pupil mm-pupil-r">
            <ellipse cx="312" cy="250" rx="21.5" ry="23.5" fill={{`url(#${{g('iris')}})`}} stroke="#241114" stroke-width="2.2" />
            <path d="M294 256 C302 270 323 270 330 256 C327 273 298 273 294 256 Z" fill={{`url(#${{g('iris-glow')}})`}} />
            <ellipse cx="312" cy="249.5" rx="11" ry="12.2" fill="#1c0d11" />
            <ellipse cx="302" cy="239.5" rx="6.8" ry="7.8" fill="#ffffff" transform="rotate(-12 302 239.5)" />
            <circle cx="322.5" cy="259.5" r="2.7" fill="#ffebd4" />
          </g>
        </g>

        <!-- Natural blinking / sleepy upper eyelids (inside lens margin so glasses frame stays crisp!) -->
        <g clip-path={{`url(#${{g('clip-eye-l')}})`}}>
          <g class="mm-blink-lids mm-lid-l">
            <rect x="162" y="224" width="70" height="70" fill={{`url(#${{g('lid-skin')}})`}} />
            <path d="M168 286 Q197 294 225 284" stroke="#26141e" stroke-width="5.2" fill="none" />
          </g>
        </g>
        <g clip-path={{`url(#${{g('clip-eye-r')}})`}}>
          <g class="mm-blink-lids mm-lid-r">
            <rect x="274" y="212" width="80" height="78" fill={{`url(#${{g('lid-skin')}})`}} />
            <path d="M281 280 Q314 289 346 278" stroke="#26141e" stroke-width="5.2" fill="none" />
          </g>
        </g>
      </g>

      <!-- HAPPY CRESCENT EYES (^ ^) clipped strictly inside lenses so frames stay razor-sharp -->
      <g class="mm-eyes-happy">
        <g clip-path={{`url(#${{g('clip-lens-l')}})`}}>
          <ellipse cx="197" cy="259" rx="34" ry="29" fill={{`url(#${{g('lid-skin')}})`}} />
          <path d="M174 261 Q198 238 222 259" stroke="#25131e" stroke-width="7" fill="none" />
        </g>
        <g clip-path={{`url(#${{g('clip-lens-r')}})`}}>
          <ellipse cx="314" cy="251" rx="38" ry="31" fill={{`url(#${{g('lid-skin')}})`}} />
          <path d="M287 253 Q315 229 342 251" stroke="#25131e" stroke-width="7" fill="none" />
        </g>
      </g>

      <!-- ARTICULATED LIVE MOUTH OVERLAYS (rest state uses 100% original 1:1 Nano Banana smile!) -->
      <g class="mm-mouth-overlay">
        <ellipse class="mm-mouth-mask" cx="261" cy="319" rx="48" ry="15" fill={{`url(#${{g('mouth-cover')}})`}} />

        <!-- Joyful open chibi grin (happy mood) -->
        <g class="mm-mouth-open">
          <path
            d="M227 314 Q259 319 290 310 C288 333 273 343 257 343 C241 343 228 333 227 314 Z"
            fill="#9b3a4a"
            stroke="#321722"
            stroke-width="4"
          />
          <path d="M236 333 Q258 325 280 332 C273 341 264 343 257 343 C248 343 240 339 236 333 Z" fill="#f38f96" />
          <path d="M232 316 Q258 320 284 313" stroke="#fff8f5" stroke-width="3.2" fill="none" />
        </g>

        <!-- Natural variable-aperture talking mouth (driven by organic syllable cadence) -->
        <g class="mm-mouth-talk">
          <ellipse class="mm-talk-shape" cx="258" cy="322" rx="14" ry="9.5" fill="#9b3a4a" stroke="#321722" stroke-width="4" />
          <ellipse cx="258" cy="327" rx="7.5" ry="3.5" fill="#f38f96" />
        </g>

        <!-- Curious / thinking mouth -->
        <g class="mm-mouth-think">
          <path d="M244 323 Q258 316 271 321" stroke="#351923" stroke-width="4.4" fill="none" />
        </g>
      </g>

      <!-- HOLOGRAPHIC GLASSES GLINT SWEEP (clipped pixel-exact to Nano Banana lenses!) -->
      <g clip-path={{`url(#${{g('clip-lens-l')}})`}}>
        <g class="mm-lens-glint">
          <path d="M112 310 L176 206 L204 206 L140 310 Z" fill={{`url(#${{g('lens-glint')}})`}} />
          <path d="M150 310 L214 206 L226 206 L162 310 Z" fill="#ffffff" opacity="0.65" />
        </g>
      </g>
      <g clip-path={{`url(#${{g('clip-lens-r')}})`}}>
        <g class="mm-lens-glint">
          <path d="M230 306 L294 200 L322 200 L258 306 Z" fill={{`url(#${{g('lens-glint')}})`}} />
          <path d="M268 306 L332 200 L344 200 L280 306 Z" fill="#ffffff" opacity="0.65" />
        </g>
      </g>
    </g>

    <!-- LAYER 3: NATURAL REACTIVE MOOD FX -->
    <g class="mm-fx-sparkles">
      <path class="mm-spark-1" d="M418 70 Q423 92 444 97 Q423 102 418 124 Q413 102 392 97 Q413 92 418 70 Z" fill="#bfafff" stroke="#22193c" stroke-width="2.6" />
      <path class="mm-spark-2" d="M434 138 Q437 150 449 153 Q437 156 434 168 Q431 156 419 153 Q431 150 434 138 Z" fill="#89dbd5" stroke="#1b2a38" stroke-width="2.2" />
      <path class="mm-spark-3" d="M84 126 Q88 142 104 146 Q88 150 84 166 Q80 150 64 146 Q80 142 84 126 Z" fill="#89dbd5" stroke="#1b2a38" stroke-width="2.4" />
      <circle class="mm-spark-2" cx="106" cy="96" r="6" fill="#ffd29d" />
    </g>

    <g class="mm-fx-question" transform="translate(64 58)">
      <path d="M18 22 C18 7 32 2 45 6 C57 11 58 25 47 33 C40 38 38 43 38 50" stroke="#1b152a" stroke-width="15" fill="none" />
      <path d="M18 22 C18 7 32 2 45 6 C57 11 58 25 47 33 C40 38 38 43 38 50" stroke={{`url(#${{g('q-grad')}})`}} stroke-width="9" fill="none" />
      <circle cx="38" cy="67" r="7" fill="#bfafff" stroke="#1b152a" stroke-width="3" />
      <path d="M2 19 L-6 14 M19 -2 L15 -12 M62 7 L71 2" stroke="#89dbd5" stroke-width="4" />
    </g>

    <g class="mm-fx-code" transform="translate(368 62)">
      <rect x="0" y="0" width="68" height="44" rx="14" fill="#17192d" stroke="#bfafff" stroke-width="3.4" />
      <path d="M15 14 L28 22 L15 30" stroke="#bfafff" stroke-width="4.4" fill="none" />
      <path d="M34 30 H52" stroke="#89dbd5" stroke-width="4.4" fill="none" />
    </g>

    <g class="mm-fx-heart" transform="translate(396 106)">
      <path d="M0 16 C-28 -4 -11 -21 0 -9 C11 -21 28 -4 0 16 Z" fill="#ff7c9b" stroke="#ffe1d1" stroke-width="2.6" />
      <path d="M-9 -6 L-6 -9" stroke="#ffffff" stroke-width="3.2" />
    </g>

    <g class="mm-fx-zzz" transform="translate(376 72)">
      <path class="mm-z-1" d="M0 24 H18 L0 42 H18" stroke="#bfafff" stroke-width="4.2" fill="none" />
      <path class="mm-z-2" d="M24 2 H48 L24 26 H48" stroke="#89dbd5" stroke-width="4.6" fill="none" />
    </g>
  </g>
</svg>
"""

    args.output_astro.write_text(astro_content, encoding="utf-8")
    print(f"Wrote articulated 1:1 Astro SVG component ({len(astro_content):,} bytes) -> {args.output_astro}")


if __name__ == "__main__":
    main()
