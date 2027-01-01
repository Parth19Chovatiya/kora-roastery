"""
Build Kora Roastery & Bakehouse shareable sales pitch video pack:
  1. promo-videos/kora-pitch-16x9.mp4 (1920x1080 @ 30fps, H.264 yuv420p, bt709, -14 LUFS) + .srt
  2. promo-videos/kora-reel-9x16.mp4  (1080x1920 @ 30fps, H.264 yuv420p, bt709, -14 LUFS, safe-zone .ass)

Rules applied:
  - Cached edge-tts narration with retries; commas instead of em-dashes.
  - Warm ambient chord bed ducked under narration, 30ms fades at segment boundaries.
  - Two-pass EBU R128 loudnorm targeting I=-14 LUFS, TP=-1.5 dBTP, LRA=9.
  - Explicit PlayResX/PlayResY .ass subtitles applied LAST (never raw SRT force_style MarginV).
  - Clean -map_metadata -1, -movflags +faststart, constant 30fps bt709.
"""

from __future__ import annotations

import asyncio
import json
import math
import subprocess
import wave
from pathlib import Path

import edge_tts
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "promo-videos"
SCENE_DIR = OUT_DIR / "scenes"
CACHE_DIR = OUT_DIR / ".cache"
TMP_DIR = OUT_DIR / ".tmp"

for d in (OUT_DIR, CACHE_DIR, TMP_DIR):
    d.mkdir(parents=True, exist_ok=True)

VOICE_PRIMARY = "en-IN-NeerjaNeural"
VOICE_FALLBACK = "en-US-AndrewMultilingualNeural"
FPS = 30
SR = 48000


def run(cmd: list[str]) -> subprocess.CompletedProcess[str]:
    proc = subprocess.run(cmd, text=True, capture_output=True)
    if proc.returncode != 0:
        raise RuntimeError(f"Command failed ({proc.returncode}): {' '.join(cmd)}\n{proc.stderr[-1800:]}")
    return proc


def probe_duration(path: Path) -> float:
    out = run([
        "ffprobe", "-v", "error",
        "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1",
        str(path),
    ]).stdout.strip()
    return float(out)


def load_font(size: int, serif: bool = True) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    candidates = (
        ["C:/Windows/Fonts/georgia.ttf", "C:/Windows/Fonts/times.ttf"]
        if serif
        else ["C:/Windows/Fonts/segoeui.ttf", "C:/Windows/Fonts/arial.ttf"]
    )
    for c in candidates:
        if Path(c).exists():
            return ImageFont.truetype(c, size)
    return ImageFont.load_default()


def build_cta_card(dst: Path, width: int, height: int) -> None:
    """Create a rich lacquer-red & antique-gold closing CTA card."""
    hero = Image.open(ROOT / "public" / "media" / "hero.webp").convert("RGBA")
    hw, hh = hero.size
    target = width / height
    if hw / hh > target:
        nw = int(hh * target)
        x0 = (hw - nw) // 2
        hero = hero.crop((x0, 0, x0 + nw, hh))
    else:
        nh = int(hw / target)
        y0 = int((hh - nh) * 0.5)
        hero = hero.crop((0, y0, hw, y0 + nh))
    bg = hero.resize((width, height), Image.Resampling.LANCZOS)
    scrim = Image.new("RGBA", (width, height), (20, 10, 8, 128))
    img = Image.alpha_composite(bg, scrim)
    draw = ImageDraw.Draw(img)

    pad = int(min(width, height) * 0.05)
    draw.rectangle((pad, pad, width - pad, height - pad), outline=(224, 184, 96, 170), width=3)

    is_vert = height > width
    f_kicker = load_font(30 if is_vert else 26, serif=False)
    f_title = load_font(86 if is_vert else 92, serif=True)
    f_sub = load_font(38 if is_vert else 36, serif=False)
    f_list = load_font(32 if is_vert else 28, serif=False)
    f_url = load_font(34 if is_vert else 30, serif=False)

    def center(y: int, txt: str, fnt: ImageFont.FreeTypeFont | ImageFont.ImageFont, fill: tuple[int, int, int, int]) -> None:
        bbox = draw.textbbox((0, 0), txt, font=fnt)
        tw = bbox[2] - bbox[0]
        draw.text(((width - tw) / 2, y), txt, font=fnt, fill=fill)

    cream = (247, 242, 233, 255)
    gold = (224, 184, 96, 255)
    muted = (247, 242, 233, 220)

    if is_vert:
        center(440, "BUILT FOR INDIAN CAFÉS & ROASTERS", f_kicker, gold)
        center(540, "YOUR CAFÉ,", f_title, cream)
        center(650, "THIS GOOD.", f_title, gold)
        center(810, "Live in 10 to 14 days", f_sub, cream)
        bullets = [
            "• Your real photos & brand palette",
            "• UPI, Razorpay & GST receipts",
            "• WhatsApp & email booking alerts",
            "• Owner CMS for live sold-out control",
            "• SEO, PWA & A+ security headers",
        ]
        yy = 940
        for b in bullets:
            center(yy, b, f_list, muted)
            yy += 62
        center(1380, "EXPLORE THE LIVE DEMO", f_kicker, gold)
        center(1435, "kora-roastery.buildd.workers.dev", f_url, cream)
    else:
        center(185, "BUILT FOR INDIAN CAFÉS & SPECIALTY ROASTERS", f_kicker, gold)
        center(260, "YOUR CAFÉ, LIVE IN 14 DAYS.", f_title, cream)
        center(405, "Custom design · Your real photos · Zero aggregator commission", f_sub, gold)
        center(520, "UPI & Razorpay Checkout   ·   WhatsApp & Email Alerts   ·   Owner CMS   ·   SEO & PWA", f_list, muted)
        # Button pill
        bw, bh = 580, 74
        bx, by = (width - bw) // 2, 650
        draw.rounded_rectangle((bx, by, bx + bw, by + bh), radius=37, fill=(224, 184, 96, 255))
        bbox = draw.textbbox((0, 0), "kora-roastery.buildd.workers.dev", font=f_url)
        draw.text(((width - (bbox[2] - bbox[0])) / 2, by + 18), "kora-roastery.buildd.workers.dev", font=f_url, fill=(42, 18, 16, 255))
        center(790, "Reply to customize this flagship for your roastery or bakehouse.", f_list, cream)

    img.convert("RGB").save(dst, "PNG")


async def synth_tts(cache_key: str, spoken_text: str, rate: str = "+4%") -> Path:
    mp3_path = CACHE_DIR / f"{cache_key}.mp3"
    if mp3_path.exists() and mp3_path.stat().st_size > 1000:
        return mp3_path

    for attempt in range(4):
        voice = VOICE_PRIMARY if attempt < 2 else VOICE_FALLBACK
        try:
            comm = edge_tts.Communicate(spoken_text, voice=voice, rate=rate)
            await comm.save(str(mp3_path))
            if mp3_path.exists() and mp3_path.stat().st_size > 1000:
                return mp3_path
        except Exception as exc:
            print(f"TTS retry {attempt + 1} ({voice}) for {cache_key}: {exc}")
            await asyncio.sleep(1.2 * (attempt + 1))
    raise RuntimeError(f"TTS failed after retries for {cache_key}")


def synth_ambient_bed(dst: Path, duration_s: float) -> None:
    """Warm subtle café lounge Rhodes-like chord progression synthesized in pure NumPy."""
    n = int(SR * (duration_s + 1.0))
    t = np.linspace(0, n / SR, n, endpoint=False, dtype=np.float32)

    # Warm Fmaj7 -> Dm7 -> Bbmaj7 -> C6 slow cycle (4.0s per chord)
    chords = [
        (174.61, 220.00, 261.63, 329.63),  # Fmaj7
        (146.83, 220.00, 261.63, 349.23),  # Dm7
        (116.54, 174.61, 220.00, 293.66),  # Bbmaj7
        (130.81, 196.00, 220.00, 261.63),  # C6
    ]
    bar_s = 4.0
    audio = np.zeros(n, dtype=np.float32)

    for i, chord in enumerate(chords):
        start_idx = 0
        while start_idx < n:
            t0 = (start_idx / SR) + i * bar_s
            s = int(t0 * SR)
            e = min(n, s + int(bar_s * SR))
            if s < n and e > s:
                seg_t = t[s:e] - t0
                env = np.sin(np.pi * np.clip(seg_t / bar_s, 0.0, 1.0)) ** 0.75
                tone = np.zeros_like(seg_t)
                for freq in chord:
                    tone += 0.25 * np.sin(2 * np.pi * freq * seg_t)
                    tone += 0.06 * np.sin(2 * np.pi * freq * 2.0 * seg_t)
                audio[s:e] += tone * env
            start_idx += int(len(chords) * bar_s * SR)

    # Soft global fade in/out & low warm amplitude (will be ducked under voice)
    fade_in = int(0.8 * SR)
    fade_out = int(1.6 * SR)
    audio[:fade_in] *= np.linspace(0, 1, fade_in, dtype=np.float32)
    audio[-fade_out:] *= np.linspace(1, 0, fade_out, dtype=np.float32)
    peak = float(np.max(np.abs(audio)) + 1e-6)
    audio = (audio / peak) * 0.14  # gentle background level (-17 dBFS peak)
    pcm = np.clip(audio * 32767.0, -32768, 32767).astype(np.int16)

    with wave.open(str(dst), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


def render_motion_segment(
    image_path: Path,
    dst: Path,
    width: int,
    height: int,
    duration_s: float,
    mode: str = "zoom-in",
) -> None:
    """
    Create a buttery-smooth constant-30fps motion clip from a high-res PNG using FFmpeg zoompan
    with SINGLE-FRAME input (never -loop 1 + zoompan!).
    """
    frames = max(15, int(round(duration_s * FPS)))
    oversample_w = int(round(width * 1.16))
    oversample_h = int(round(height * 1.16))

    if mode == "zoom-in":
        z_expr = f"1+0.08*(on/{frames})"
        x_expr = "iw/2-(iw/zoom/2)"
        y_expr = "ih/2-(ih/zoom/2)"
    elif mode == "zoom-out":
        z_expr = f"1.08-0.08*(on/{frames})"
        x_expr = "iw/2-(iw/zoom/2)"
        y_expr = "ih/2-(ih/zoom/2)"
    elif mode == "pan-down":
        z_expr = "1.06"
        x_expr = "iw/2-(iw/zoom/2)"
        y_expr = f"(ih-ih/zoom)*(on/{frames})"
    else:  # gentle drift
        z_expr = "1.05"
        x_expr = f"(iw-iw/zoom)*(0.2+0.6*(on/{frames}))"
        y_expr = "ih/2-(ih/zoom/2)"

    vf = (
        f"scale={oversample_w}:{oversample_h}:force_original_aspect_ratio=increase,"
        f"crop={oversample_w}:{oversample_h},"
        f"zoompan=z='{z_expr}':x='{x_expr}':y='{y_expr}':d={frames}:s={width}x{height}:fps={FPS},"
        f"setsar=1,format=yuv420p"
    )
    run([
        "ffmpeg", "-y",
        "-i", str(image_path),
        "-vf", vf,
        "-t", f"{duration_s:.3f}",
        "-r", str(FPS),
        "-c:v", "libx264", "-preset", "fast", "-crf", "17",
        "-pix_fmt", "yuv420p",
        "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
        "-an",
        str(dst),
    ])


def fmt_ass_time(sec: float) -> str:
    sec = max(0.0, sec)
    h = int(sec // 3600)
    m = int((sec % 3600) // 60)
    s = int(sec % 60)
    cs = int(round((sec - math.floor(sec)) * 100))
    if cs == 100:
        s += 1
        cs = 0
    return f"{h}:{m:02d}:{s:02d}.{cs:02d}"


def fmt_srt_time(sec: float) -> str:
    sec = max(0.0, sec)
    h = int(sec // 3600)
    m = int((sec % 3600) // 60)
    s = int(sec % 60)
    ms = int(round((sec - math.floor(sec)) * 1000))
    if ms == 1000:
        s += 1
        ms = 0
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def write_ass_and_srt(
    cues: list[tuple[float, float, str, bool]],
    ass_path: Path,
    srt_path: Path | None,
    width: int,
    height: int,
    vertical_safezone: bool,
) -> None:
    if vertical_safezone:
        # Locked strictly outside Shorts/Reels/TikTok UI danger zones (MarginL=48, MarginR=190, MarginV=480)
        font_size = 54
        margin_l, margin_r, margin_v = 48, 190, 480
        outline = 16
    else:
        font_size = 44
        margin_l, margin_r, margin_v = 96, 96, 52
        outline = 14

    ass_lines = [
        "[Script Info]",
        "ScriptType: v4.00+",
        f"PlayResX: {width}",
        f"PlayResY: {height}",
        "ScaledBorderAndShadow: yes",
        "",
        "[V4+ Styles]",
        "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
        f"Style: KoraCap,Arial,{font_size},&H00E9F2F7,&H0060B8E0,&H3814100E,&H3814100E,-1,0,0,0,100,100,0.4,0,3,{outline},0,2,{margin_l},{margin_r},{margin_v},1",
        "",
        "[Events]",
        "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
    ]

    for start, end, text, burn_on_video in cues:
        if not burn_on_video:
            continue
        clean = text.replace("\n", "\\N")
        ass_lines.append(
            f"Dialogue: 0,{fmt_ass_time(start)},{fmt_ass_time(end)},KoraCap,,0,0,0,,{clean}"
        )

    ass_path.write_text("\n".join(ass_lines) + "\n", encoding="utf-8")

    if srt_path:
        srt_blocks = []
        for idx, (start, end, text, _burn) in enumerate(cues, start=1):
            srt_blocks.append(f"{idx}\n{fmt_srt_time(start)} --> {fmt_srt_time(end)}\n{text}\n")
        srt_path.write_text("\n".join(srt_blocks), encoding="utf-8")


def assemble_video(
    name: str,
    scenes: list[dict],
    width: int,
    height: int,
    vertical_safezone: bool,
    out_mp4: Path,
    out_srt: Path | None = None,
    rate: str = "+4%",
) -> None:
    print(f"\n=== Building {name} ({width}x{height}) ===")
    seg_videos: list[Path] = []
    seg_audios: list[Path] = []
    cues: list[tuple[float, float, str, bool]] = []
    cursor = 0.0

    for idx, sc in enumerate(scenes):
        tts_mp3 = asyncio.run(synth_tts(f"{name}_{idx:02d}", sc["spoken"], rate=rate))
        voice_dur = probe_duration(tts_mp3)
        pad = float(sc.get("pad", 0.35))
        seg_dur = max(float(sc.get("min_dur", 2.8)), voice_dur + pad)

        v_seg = TMP_DIR / f"{name}_v_{idx:02d}.mp4"
        a_seg = TMP_DIR / f"{name}_a_{idx:02d}.wav"

        render_motion_segment(sc["image"], v_seg, width, height, seg_dur, mode=sc.get("motion", "zoom-in"))

        # Pad speech cleanly to exact seg_dur with 30ms fade-in/fade-out (Hard Rule 3)
        fade_out_st = max(0.05, seg_dur - 0.03)
        run([
            "ffmpeg", "-y",
            "-i", str(tts_mp3),
            "-af", f"aresample={SR},apad,atrim=0:{seg_dur:.3f},afade=t=in:st=0:d=0.03,afade=t=out:st={fade_out_st:.3f}:d=0.03",
            "-ac", "1", "-ar", str(SR),
            str(a_seg),
        ])

        seg_videos.append(v_seg)
        seg_audios.append(a_seg)
        # Split caption neatly if long for vertical safe readability
        cap = sc["caption"]
        burn = bool(sc.get("burn_caption", True))
        cues.append((cursor + 0.04, cursor + min(seg_dur - 0.08, voice_dur + 0.22), cap, burn))
        cursor += seg_dur

    total_dur = cursor
    v_list = TMP_DIR / f"{name}_vlist.txt"
    a_list = TMP_DIR / f"{name}_alist.txt"
    v_list.write_text("\n".join(f"file '{p.as_posix()}'" for p in seg_videos), encoding="utf-8")
    a_list.write_text("\n".join(f"file '{p.as_posix()}'" for p in seg_audios), encoding="utf-8")

    concat_v = TMP_DIR / f"{name}_concat_v.mp4"
    concat_voice = TMP_DIR / f"{name}_voice.wav"
    run(["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(v_list), "-c", "copy", str(concat_v)])
    run(["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(a_list), "-c", "copy", str(concat_voice)])

    # Ambient bed ducked gently under speech
    bed_wav = TMP_DIR / f"{name}_bed.wav"
    synth_ambient_bed(bed_wav, total_dur)
    mixed_raw = TMP_DIR / f"{name}_mixed_raw.wav"
    run([
        "ffmpeg", "-y",
        "-i", str(concat_voice),
        "-i", str(bed_wav),
        "-filter_complex",
        "[1:a][0:a]sidechaincompress=threshold=0.04:ratio=5:attack=40:release=350[duck];"
        "[0:a][duck]amix=inputs=2:duration=first:weights=1.0 0.55[m]",
        "-map", "[m]",
        "-ac", "2", "-ar", str(SR),
        str(mixed_raw),
    ])

    # Two-pass loudnorm to -14 LUFS, true peak <= -1.5 dBTP
    pass1 = subprocess.run([
        "ffmpeg", "-y", "-i", str(mixed_raw),
        "-af", "loudnorm=I=-14:TP=-1.5:LRA=9:print_format=json",
        "-f", "null", "-",
    ], text=True, capture_output=True)
    stderr = pass1.stderr
    j_start = stderr.rfind("{")
    j_end = stderr.rfind("}") + 1
    stats = json.loads(stderr[j_start:j_end])
    master_wav = TMP_DIR / f"{name}_master.wav"
    ln_filter = (
        f"loudnorm=I=-14:TP=-1.5:LRA=9:"
        f"measured_I={stats['input_i']}:measured_TP={stats['input_tp']}:"
        f"measured_LRA={stats['input_lra']}:measured_thresh={stats['input_thresh']}:"
        f"offset={stats['target_offset']}:linear=true"
    )
    run([
        "ffmpeg", "-y", "-i", str(mixed_raw),
        "-af", f"{ln_filter},alimiter=limit=-2.4dB",
        "-ac", "2", "-ar", str(SR),
        str(master_wav),
    ])

    ass_path = TMP_DIR / f"{name}.ass"
    write_ass_and_srt(cues, ass_path, out_srt, width, height, vertical_safezone=vertical_safezone)
    # Escape Windows path for FFmpeg libass filter
    ass_escaped = ass_path.as_posix().replace(":", r"\:")

    # Apply subtitles LAST, encode final H.264 yuv420p bt709 +faststart, strip metadata
    run([
        "ffmpeg", "-y",
        "-i", str(concat_v),
        "-i", str(master_wav),
        "-vf", f"ass='{ass_escaped}'",
        "-map", "0:v:0", "-map", "1:a:0",
        "-map_metadata", "-1",
        "-r", str(FPS),
        "-c:v", "libx264", "-profile:v", "high", "-preset", "medium", "-crf", "19",
        "-x264-params", "colorprim=bt709:transfer=bt709:colormatrix=bt709",
        "-pix_fmt", "yuv420p",
        "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
        "-c:a", "aac", "-b:a", "192k", "-ar", str(SR),
        "-movflags", "+faststart",
        "-shortest",
        str(out_mp4),
    ])
    print(f"DONE {out_mp4} ({probe_duration(out_mp4):.2f}s, {out_mp4.stat().st_size // 1024} KB)")


def main() -> None:
    cta_16x9 = TMP_DIR / "cta_16x9.png"
    cta_9x16 = TMP_DIR / "cta_9x16.png"
    build_cta_card(cta_16x9, 1920, 1080)
    build_cta_card(cta_9x16, 1080, 1920)

    pitch_scenes = [
        {
            "image": SCENE_DIR / "d_01_hero.png",
            "spoken": "Most Indian cafes lose thirty percent of every repeat order to delivery apps. Here is a better way.",
            "caption": "Most Indian cafés lose 30% to delivery apps.\nMeet a direct flagship built to own every order.",
            "motion": "zoom-in",
            "pad": 0.35,
        },
        {
            "image": SCENE_DIR / "d_02_pourover.png",
            "spoken": "This is Kora Roastery and Bakehouse, an editorial experience built for specialty coffee, cakes, and sourdough.",
            "caption": "Kora Roastery & Bakehouse\nEditorial hero, drifting motes & smooth sweep slider.",
            "motion": "drift",
            "pad": 0.30,
        },
        {
            "image": SCENE_DIR / "d_03_espresso.png",
            "spoken": "Every signature pour gets its own dark or light stage, tasting notes, and instant counter add to bag.",
            "caption": "Signature coffees & bakes with tasting notes,\nlive pricing, and 1-tap Counter Bag ordering.",
            "motion": "zoom-in",
            "pad": 0.30,
        },
        {
            "image": SCENE_DIR / "d_04_basque.png",
            "spoken": "From espresso and cold brew to eggless burnt Basque cheesecake and country loaves.",
            "caption": "From double espresso to eggless Burnt Basque\nand 36-hour stone-deck sourdough loaves.",
            "motion": "zoom-out",
            "pad": 0.30,
        },
        {
            "image": SCENE_DIR / "d_05_lab.png",
            "spoken": "Guests match their mood with a flavor quiz and inspect real roast temperature curves and Q scores.",
            "caption": "Flavor Matchmaker, 5-axis sensory radar\n& Find My Roast curve with Q-score.",
            "motion": "drift",
            "pad": 0.30,
        },
        {
            "image": SCENE_DIR / "d_06_crowd.png",
            "spoken": "Live floor occupancy, next roast and oven countdowns, and an hourly crowd curve guide every visit.",
            "caption": "Live seating status, roast & oven countdowns,\nand an 8 AM to 9 PM crowd curve.",
            "motion": "zoom-in",
            "pad": 0.30,
        },
        {
            "image": SCENE_DIR / "d_07_origins.png",
            "spoken": "Highlight Indian estates from Chikmagalur to Araku Valley, plus weekend workshop RSVPs.",
            "caption": "Indian Single-Estate Trail & Weekend\nFilter Kaapi Workshop RSVPs.",
            "motion": "pan-down",
            "pad": 0.30,
        },
        {
            "image": SCENE_DIR / "d_08_menu.png",
            "spoken": "Clear vegan, eggless, and Jain friendly badges make every menu card effortless for Indian guests.",
            "caption": "Clear Vegan, Eggless & Jain-friendly badges\non every coffee and bakehouse card.",
            "motion": "zoom-in",
            "pad": 0.30,
        },
        {
            "image": SCENE_DIR / "d_09_bag_upi.png",
            "spoken": "Orders run through UPI QR and Razorpay ready checkout with automatic GST calculation and printable receipts.",
            "caption": "UPI QR & Razorpay-ready checkout,\n5% GST split & printable tax receipt.",
            "motion": "drift",
            "pad": 0.30,
        },
        {
            "image": SCENE_DIR / "d_10_owner_cms.png",
            "spoken": "Staff manage sold out items, live prices, announcements, and WhatsApp or email alerts from one owner CMS.",
            "caption": "Owner CMS: live prices, sold-out toggles,\norder history & WhatsApp/email alert log.",
            "motion": "zoom-in",
            "pad": 0.35,
        },
        {
            "image": cta_16x9,
            "spoken": "Add your real photos and business details, and launch your own flagship in ten to fourteen days.",
            "caption": "Ready for your café in 10 to 14 days.\nkora-roastery.buildd.workers.dev",
            "motion": "zoom-in",
            "pad": 0.9,
            "burn_caption": False,
        },
    ]

    reel_scenes = [
        {
            "image": SCENE_DIR / "m_01_hero.png",
            "spoken": "What if your cafe website actually brought customers straight to your counter?",
            "caption": "Bring guests straight\nto your counter.",
            "motion": "zoom-in",
            "pad": 0.25,
        },
        {
            "image": SCENE_DIR / "m_02_pourover.png",
            "spoken": "Swipeable specialty menus built for Indian roasters and bakeries.",
            "caption": "Swipeable signature menus\nbuilt for Indian cafés.",
            "motion": "drift",
            "pad": 0.25,
        },
        {
            "image": SCENE_DIR / "m_04_basque.png",
            "spoken": "Espresso, cold brew, sourdough, and eggless Basque cakes.",
            "caption": "Coffee, sourdough &\neggless patisserie.",
            "motion": "zoom-out",
            "pad": 0.25,
        },
        {
            "image": SCENE_DIR / "m_05_lab.png",
            "spoken": "A live flavor matchmaker, roast curve, and crowd guide.",
            "caption": "Flavor quiz, roast curve\n& live crowd guide.",
            "motion": "zoom-in",
            "pad": 0.25,
        },
        {
            "image": SCENE_DIR / "m_06_origins.png",
            "spoken": "Indian single estates plus weekend workshop RSVPs.",
            "caption": "Indian estates &\nworkshop RSVPs.",
            "motion": "pan-down",
            "pad": 0.25,
        },
        {
            "image": SCENE_DIR / "m_07_menu.png",
            "spoken": "Direct UPI checkout, GST receipts, WhatsApp alerts, and a live owner CMS.",
            "caption": "UPI checkout, GST receipts\n& live Owner CMS.",
            "motion": "zoom-in",
            "pad": 0.25,
        },
        {
            "image": cta_9x16,
            "spoken": "Add your real photos and launch your cafe site in fourteen days. Message us to start.",
            "caption": "Live in 14 days.\nMessage to customize.",
            "motion": "zoom-in",
            "pad": 0.85,
            "burn_caption": False,
        },
    ]

    assemble_video(
        "kora_pitch",
        pitch_scenes,
        1920,
        1080,
        vertical_safezone=False,
        out_mp4=OUT_DIR / "kora-pitch-16x9.mp4",
        out_srt=OUT_DIR / "kora-pitch-16x9.srt",
        rate="+3%",
    )
    assemble_video(
        "kora_reel",
        reel_scenes,
        1080,
        1920,
        vertical_safezone=True,
        out_mp4=OUT_DIR / "kora-reel-9x16.mp4",
        out_srt=None,
        rate="+6%",
    )


if __name__ == "__main__":
    main()
