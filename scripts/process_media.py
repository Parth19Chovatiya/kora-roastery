"""
Process bespoke Kora Roastery & Bakehouse imagery into optimized WebPs:
- Resizes atmospheric 16:9 plates to 1920w WebP (hero to 2400w WebP).
- Chroma-keys solid royal-blue (#0028FF) studio backgrounds to transparency for products
  with gentle edge despill and tight alpha bounding-box cropping (+12px margin).
- Generates a translucent dry-brush espresso-ink smear texture (900x1050 RGBA WebP)
  with authentic bristle streaks and flying-white gaps for slide transitions.
"""

from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

ARTIFACT_DIR = Path(r"C:\Users\lenovo\.gemini\antigravity\brain\7c045783-d943-4dd3-96b2-15e6da8562a7")
MEDIA_DIR = Path(__file__).resolve().parent.parent / "public" / "media"


def find_source(prefix: str) -> Path | None:
    direct = MEDIA_DIR / prefix
    if direct.exists():
        return direct
    matches = sorted(ARTIFACT_DIR.glob(f"{prefix}*"))
    return matches[-1] if matches else None


def convert_plate(src_prefix: str, dst_name: str, max_width: int = 1920, quality: int = 86) -> None:
    src = find_source(src_prefix)
    if not src:
        print(f"SKIP missing plate: {src_prefix}")
        return
    im = Image.open(src).convert("RGB")
    if im.width > max_width:
        ratio = max_width / im.width
        im = im.resize((max_width, int(round(im.height * ratio))), Image.Resampling.LANCZOS)
    out = MEDIA_DIR / dst_name
    im.save(out, "WEBP", quality=quality, method=6)
    print(f"PLATE {dst_name}: {im.size} ({out.stat().st_size // 1024} KB) <- {src.name}")


def chroma_key_blue(src_prefix: str, dst_name: str, max_size: int = 960, quality: int = 88) -> None:
    src = find_source(src_prefix)
    if not src:
        print(f"SKIP missing cutout: {src_prefix}")
        return
    im = Image.open(src).convert("RGBA")
    arr = np.array(im, dtype=np.float32)

    r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]

    # Sample border corners to get exact generated chroma-blue RGB
    h, w = r.shape
    border = np.concatenate([
        arr[:8, :8, :3].reshape(-1, 3),
        arr[:8, w - 8:, :3].reshape(-1, 3),
        arr[h - 8:, :8, :3].reshape(-1, 3),
        arr[h - 8:, w - 8:, :3].reshape(-1, 3),
    ], axis=0)
    bg_rgb = np.median(border, axis=0)
    br, bg, bb = bg_rgb[0], bg_rgb[1], bg_rgb[2]

    # Euclidean distance + blueness excess metric
    dist = np.sqrt((r - br) ** 2 + (g - bg) ** 2 + (b - bb) ** 2)
    blue_excess = b - np.maximum(r, g)

    # Combine distance and blue dominance cleanly
    alpha = np.clip((dist - 58.0) / 56.0, 0.0, 1.0)
    strong_bg = (blue_excess > 85.0) & (dist < 145.0)
    alpha = np.where(strong_bg, 0.0, alpha)

    # Slight feathering on alpha edge only
    alpha_img = Image.fromarray((alpha * 255).astype(np.uint8), mode="L")
    alpha_img = alpha_img.filter(ImageFilter.GaussianBlur(radius=0.8))
    alpha_smooth = np.array(alpha_img, dtype=np.float32) / 255.0

    # Gentle blue despill on semi-transparent fringe pixels
    fringe = (alpha_smooth > 0.01) & (alpha_smooth < 0.96)
    max_rg = np.maximum(r, g)
    arr[:, :, 2] = np.where(fringe & (b > max_rg + 12.0), max_rg + 12.0, b)
    arr[:, :, 3] = np.clip(alpha_smooth * 255.0, 0, 255)

    out_im = Image.fromarray(arr.astype(np.uint8), mode="RGBA")
    bbox = out_im.getbbox()
    if bbox:
        pad = 14
        x0 = max(0, bbox[0] - pad)
        y0 = max(0, bbox[1] - pad)
        x1 = min(out_im.width, bbox[2] + pad)
        y1 = min(out_im.height, bbox[3] + pad)
        out_im = out_im.crop((x0, y0, x1, y1))

    if max(out_im.size) > max_size:
        ratio = max_size / max(out_im.size)
        out_im = out_im.resize(
            (int(round(out_im.width * ratio)), int(round(out_im.height * ratio))),
            Image.Resampling.LANCZOS,
        )

    out = MEDIA_DIR / dst_name
    out_im.save(out, "WEBP", quality=quality, method=6)
    print(f"CUTOUT {dst_name}: {out_im.size} ({out.stat().st_size // 1024} KB)")


def generate_ink_smear(dst_name: str = "smear.webp", width: int = 900, height: int = 1050) -> None:
    """
    Build a streaky translucent sumi/espresso-ink dry-brush smear texture (rgb 18, 12, 10)
    matching the Chaverse sweep aesthetic: dense ragged core near u=0.45,
    flying-white horizontal bristle streaks, transparent edges on both sides.
    """
    rng = np.random.default_rng(42)
    y_idx = np.linspace(0.0, 1.0, height)[:, None]
    x_idx = np.linspace(0.0, 1.0, width)[None, :]

    # Multi-scale horizontal bristle profile
    bristle = np.zeros((height, 1), dtype=np.float32)
    for freq, amp in [(9, 0.35), (27, 0.30), (71, 0.25), (163, 0.18)]:
        phase = rng.uniform(0, 2 * np.pi)
        wave = np.sin(y_idx * freq * np.pi + phase)
        bristle += amp * (0.5 + 0.5 * wave)
    # Normalize and add sharp dry-brush gaps
    bristle = (bristle - bristle.min()) / (bristle.max() - bristle.min() + 1e-6)
    fine_noise = rng.normal(0.0, 0.16, (height, 1))
    bristle = np.clip(bristle + fine_noise, 0.0, 1.0)
    # Punch crisp horizontal flying-white channels
    gaps = rng.random((height, 1)) > 0.14
    bristle = np.where(gaps, bristle, bristle * 0.12)

    # Organic ragged horizontal shift per row
    shift = (
        0.09 * np.sin(y_idx * 7.3 + 0.4)
        + 0.05 * np.cos(y_idx * 19.1 + 1.2)
        + 0.04 * (rng.random((height, 1)) - 0.5)
    )
    u = x_idx + shift

    # Dense core centered around u=0.45, tapering cleanly to transparent edges
    core = np.exp(-((u - 0.45) ** 2) / (2.0 * (0.20 ** 2)))
    edge_left = np.clip((u - 0.04) / 0.22, 0.0, 1.0)
    edge_right = np.clip((0.94 - u) / 0.24, 0.0, 1.0)
    envelope = core * edge_left * edge_right

    # Subtle x-modulated ink break-up (especially towards right tail)
    streak_mod = 0.65 + 0.35 * np.sin(x_idx * 24.0 + y_idx * 42.0)
    alpha = np.clip(envelope * (0.28 + 1.15 * bristle) * streak_mod, 0.0, 1.0)
    # Slightly soften vertical top/bottom? No, full bleed vertically so screen edge stays covered!
    alpha_2d = (alpha * 240.0).astype(np.uint8)
    alpha_im = Image.fromarray(alpha_2d, mode="L").filter(ImageFilter.GaussianBlur(radius=1.1))

    rgba = np.zeros((height, width, 4), dtype=np.uint8)
    rgba[:, :, 0] = 18
    rgba[:, :, 1] = 12
    rgba[:, :, 2] = 10
    rgba[:, :, 3] = np.array(alpha_im, dtype=np.uint8)

    out = MEDIA_DIR / dst_name
    Image.fromarray(rgba, mode="RGBA").save(out, "WEBP", quality=88, method=6)
    print(f"SMEAR {dst_name}: {width}x{height} ({out.stat().st_size // 1024} KB)")


def main() -> None:
    MEDIA_DIR.mkdir(parents=True, exist_ok=True)
    convert_plate("hero_", "hero.webp", max_width=2400, quality=84)
    convert_plate("intro_lane_", "intro-lane.webp", max_width=1920, quality=84)
    convert_plate("plate_pourover_", "plate-pourover.webp", max_width=1920, quality=84)
    convert_plate("plate_espresso_", "plate-espresso.webp", max_width=1920, quality=84)
    convert_plate("plate_coldbrew_", "plate-coldbrew.webp", max_width=1920, quality=84)
    convert_plate("plate_tart_", "plate-tart.webp", max_width=1920, quality=84)
    convert_plate("plate_sourdough_", "plate-sourdough.webp", max_width=1920, quality=84)
    convert_plate("plate_basque_", "plate-basque.webp", max_width=1920, quality=84)

    chroma_key_blue("item_pourover_", "item-pourover.webp", max_size=900)
    chroma_key_blue("item_espresso_", "item-espresso.webp", max_size=900)
    chroma_key_blue("item_coldbrew_", "item-coldbrew.webp", max_size=900)
    chroma_key_blue("item_tart_", "item-tart.webp", max_size=900)
    chroma_key_blue("item_sourdough_", "item-sourdough.webp", max_size=900)
    chroma_key_blue("item_basque_", "item-basque.webp", max_size=900)

    generate_ink_smear("smear.webp")


if __name__ == "__main__":
    main()
