#!/usr/bin/env python3
"""Animate still images into a 9:16 "history toon" short.

Applies the camera grammar of the reference video (push-in, pull-out, crane
reveal, zoom-blur cut, truck, tilt, rack focus, drift), film grain, a vignette
and yellow outlined captions, then encodes with ffmpeg.

usage: animate.py shotlist.json -o out.mp4 [--preview]
"""
import argparse
import json
import math
import os
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
FONT = os.path.join(HERE, "..", "assets", "Rubik.ttf")
YELLOW = (246, 210, 30)
OVERSAMPLE = 2


def ease_io(t):
    return 0.5 - 0.5 * math.cos(math.pi * min(max(t, 0.0), 1.0))


def ease_out(t, p=3):
    t = min(max(t, 0.0), 1.0)
    return 1 - (1 - t) ** p


def cover(img, w, h):
    s = max(w / img.width, h / img.height)
    img = img.resize((max(w, round(img.width * s)), max(h, round(img.height * s))), Image.LANCZOS)
    x, y = (img.width - w) // 2, (img.height - h) // 2
    return img.crop((x, y, x + w, y + h))


def camera(move, t, dur, strength, focus):
    """Return (zoom, cx, cy) with cx, cy in 0-1 coordinates of the base image."""
    u = t / dur if dur else 0
    fx, fy = focus
    s = strength
    wob_x = 0.002 * s * math.sin(t * 2.1) + 0.001 * math.sin(t * 5.3)
    wob_y = 0.002 * s * math.cos(t * 1.7)
    if move == "push_in":
        z = 1.02 + 0.14 * s * ease_io(u)
    elif move == "pull_out":
        z = 1.18 * s + (1 - s) - (0.16 * s) * ease_io(u)
        z = max(z, 1.02)
    elif move == "crane_reveal":
        k = ease_out(t / min(1.1, dur), 3)
        z = 1.0 + 0.75 * s * (1 - k) + 0.03 * ease_io(u)
        fy = fy + (0.5 - fy) * k
        fx = fx + (0.5 - fx) * k
    elif move == "zoom_blur_out":
        z = 1.03 + 0.06 * s * ease_io(u)
    elif move in ("truck_left", "truck_right"):
        z = 1.12
        d = (-1 if move == "truck_left" else 1) * 0.05 * s
        fx = 0.5 - d / 2 + d * ease_io(u)
    elif move in ("tilt_down", "tilt_up"):
        z = 1.18
        a, b = (0.38, 0.62) if move == "tilt_down" else (0.62, 0.38)
        fy = a + (b - a) * ease_io(u)
    elif move == "rack_focus":
        z = 1.04 + 0.05 * s * ease_io(u)
    else:  # drift / static
        z = 1.05 + 0.03 * s * ease_io(u)
    return z, fx + wob_x, fy + wob_y


def render_view(base, W, H, z, fx, fy):
    bw, bh = base.size
    cw, ch = bw / z, bh / z
    cx = min(max(fx * bw, cw / 2), bw - cw / 2)
    cy = min(max(fy * bh, ch / 2), bh - ch / 2)
    box = (cx - cw / 2, cy - ch / 2, cx + cw / 2, cy + ch / 2)
    return base.resize((W, H), Image.BICUBIC, box=box)


def radial_blur(img, amount):
    acc = np.asarray(img, dtype=np.float32)
    n = 6
    W, H = img.size
    for i in range(1, n):
        z = 1 + amount * i / n
        w, h = W / z, H / z
        layer = img.resize((W, H), Image.BILINEAR, box=((W - w) / 2, (H - h) / 2, (W + w) / 2, (H + h) / 2))
        acc += np.asarray(layer, dtype=np.float32)
    return Image.fromarray((acc / n).clip(0, 255).astype(np.uint8))


def make_vignette(W, H):
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    d = np.sqrt(((x - W / 2) / (W / 2)) ** 2 + ((y - H / 2) / (H / 2)) ** 2)
    return (1 - 0.28 * np.clip(d - 0.55, 0, 1) ** 1.6)[..., None]


def draw_caption(img, text, font, W, H):
    if not text:
        return img
    d = ImageDraw.Draw(img)
    stroke = max(2, round(W * 0.006))
    bbox = d.textbbox((0, 0), text, font=font, stroke_width=stroke)
    tw = bbox[2] - bbox[0]
    x = (W - tw) / 2 - bbox[0]
    y = H * 0.79 - (bbox[3] - bbox[1])
    shadow = Image.new("RGBA", img.size, (0, 0, 0, 0))
    ImageDraw.Draw(shadow).text((x + 2, y + 4), text, font=font, fill=(0, 0, 0, 170),
                                stroke_width=stroke + 1, stroke_fill=(0, 0, 0, 170))
    shadow = shadow.filter(ImageFilter.GaussianBlur(W * 0.005))
    img = Image.alpha_composite(img.convert("RGBA"), shadow)
    ImageDraw.Draw(img).text((x, y), text, font=font, fill=YELLOW, stroke_width=stroke, stroke_fill=(10, 8, 12))
    return img.convert("RGB")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("shotlist")
    ap.add_argument("-o", "--out", default="video.mp4")
    ap.add_argument("--preview", action="store_true", help="half resolution, fast")
    a = ap.parse_args()

    spec = json.load(open(a.shotlist))
    root = os.path.dirname(os.path.abspath(a.shotlist))
    fps = spec.get("fps", 24)
    W, H = spec.get("width", 720), spec.get("height", 1280)
    if a.preview:
        W, H = W // 2, H // 2
    grain = spec.get("grain", 0.06)
    font = ImageFont.truetype(FONT, round(W * 0.075))
    try:
        font.set_variation_by_name("Bold")
    except Exception:
        pass
    vig = make_vignette(W, H)
    rng = np.random.default_rng(7)

    cmd = ["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
           "-r", str(fps), "-i", "-"]
    audio = spec.get("audio")
    if audio:
        cmd += ["-i", os.path.join(root, audio), "-shortest", "-c:a", "aac", "-b:a", "160k"]
    cmd += ["-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p",
            "-movflags", "+faststart", a.out]
    enc = subprocess.Popen(cmd, stdin=subprocess.PIPE)

    for si, shot in enumerate(spec["shots"]):
        src = Image.open(os.path.join(root, shot["image"])).convert("RGB")
        base = cover(src, W * OVERSAMPLE, H * OVERSAMPLE)
        blurred = base.filter(ImageFilter.GaussianBlur(W * 0.012)) if shot.get("move") == "rack_focus" else None
        dur = float(shot.get("duration", 2.0))
        move = shot.get("move", "drift")
        s = float(shot.get("strength", 1.0))
        focus = shot.get("focus", [0.5, 0.42])
        caps = sorted(shot.get("captions", []), key=lambda c: c[1])
        n = max(1, round(dur * fps))
        for f in range(n):
            t = f / fps
            z, fx, fy = camera(move, t, dur, s, focus)
            frame = render_view(base, W, H, z, fx, fy)
            if blurred is not None:
                # rack focus: the upper part (background) goes from sharp to soft,
                # the lower part (foreground) goes from soft to sharp
                bv = render_view(blurred, W, H, z, fx, fy)
                k = ease_io(t / dur)
                grad = np.linspace(0, 1, H, dtype=np.float32)[:, None, None]
                m = np.clip((1 - grad) * k + grad * (1 - k), 0, 1)
                frame = Image.fromarray((np.asarray(frame) * (1 - m) + np.asarray(bv) * m).astype(np.uint8))
            if move == "zoom_blur_out":
                left = n - f
                if left <= 6:
                    amt = (7 - left) / 6
                    frame = render_view(base, W, H, z * (1 + 0.6 * amt ** 2), fx, fy)
                    frame = radial_blur(frame, 0.25 * amt)
            text = ""
            for c in caps:
                if t + 1e-6 >= c[1]:
                    text = c[0]
            arr = np.asarray(frame, dtype=np.float32) * vig
            if grain:
                arr += rng.normal(0, 255 * grain * 0.5, (H, W, 1)).astype(np.float32)
            frame = Image.fromarray(arr.clip(0, 255).astype(np.uint8))
            frame = draw_caption(frame, text, font, W, H)
            enc.stdin.write(frame.tobytes())
        print(f"shot {si + 1}/{len(spec['shots'])} ({move}, {dur}s)", file=sys.stderr)
    enc.stdin.close()
    sys.exit(enc.wait())


if __name__ == "__main__":
    main()
