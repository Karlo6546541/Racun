#!/usr/bin/env python3
"""Bring ONE illustration to life: slow camera push-in plus in-frame motion.

Walk/sway of the figure (rotation about the feet + step bob), breathing, a
waving hand, curtain blowing in the wind, pulsing window light, film grain.
Needs numpy, opencv-python-headless and ffmpeg.
usage: animate_still.py image.jpg -o out.mp4 [--seconds 8] [--fps 24]
Pixel coordinates below are for the 864x1152 reference image; they are scaled
by the image size, so adjust the REGION constants for other pictures.
"""
import argparse, subprocess, sys
import cv2, numpy as np

REG = dict(  # fractions of width/height
    figure=(0.29, 0.07, 0.75, 0.98),   # x0,y0,x1,y1 of the walking figure
    feet=(0.52, 0.945),                # pivot for the sway
    head=(0.38, 0.07, 0.62, 0.23),
    hand=(0.60, 0.22, 0.76, 0.40),     # raised hand with the phone
    curtain=(0.24, 0.10, 0.43, 0.72),
    window=(0.0, 0.12, 0.26, 0.70),
)

def soft_box(X, Y, box, f=0.04):
    x0, y0, x1, y1 = box
    sx = np.clip((X - x0) / f, 0, 1) * np.clip((x1 - X) / f, 0, 1)
    sy = np.clip((Y - y0) / f, 0, 1) * np.clip((y1 - Y) / f, 0, 1)
    m = sx * sy
    return m * m * (3 - 2 * m)

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("image"); ap.add_argument("-o", "--out", default="animated.mp4")
    ap.add_argument("--seconds", type=float, default=8); ap.add_argument("--fps", type=int, default=24)
    ap.add_argument("--zoom", type=float, default=0.10)
    a = ap.parse_args()
    img = cv2.imread(a.image)
    h, w = img.shape[:2]; w -= w % 2; h -= h % 2; img = img[:h, :w]
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    X, Y = xx / w, yy / h
    m_fig = soft_box(X, Y, REG["figure"]); m_head = soft_box(X, Y, REG["head"], 0.03)
    m_hand = soft_box(X, Y, REG["hand"], 0.03); m_cur = soft_box(X, Y, REG["curtain"], 0.03)
    m_win = soft_box(X, Y, REG["window"], 0.05)
    fx, fy = REG["feet"][0] * w, REG["feet"][1] * h
    n = int(a.seconds * a.fps)
    enc = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{w}x{h}",
        "-r", str(a.fps), "-i", "-", "-c:v", "libx264", "-crf", "17", "-preset", "medium",
        "-pix_fmt", "yuv420p", "-movflags", "+faststart", a.out], stdin=subprocess.PIPE)
    rng = np.random.default_rng(3)
    for i in range(n):
        t = i / a.fps; u = i / max(1, n - 1)
        e = 0.5 - 0.5 * np.cos(np.pi * u)
        z = 1 + a.zoom * e
        pan = (-0.012 * e * w, 0.004 * e * h)
        # camera: output pixel -> source pixel
        ux = w / 2 + (xx - w / 2) / z - pan[0]
        uy = h / 2 + (yy - h / 2) / z - pan[1]
        UX, UY = ux / w, uy / h
        mf, mh = np.interp(UX, [0, 1], [0, 1]) * 0 + soft_box(UX, UY, REG["figure"]), soft_box(UX, UY, REG["head"], 0.03)
        mhd, mc = soft_box(UX, UY, REG["hand"], 0.03), soft_box(UX, UY, REG["curtain"], 0.03)
        ang = np.deg2rad(0.9) * np.sin(2 * np.pi * t / 3.0)           # sway about the feet
        step = 4.0 * np.sin(2 * np.pi * t / 1.5)                       # step bob
        dx = -(np.sin(ang) * (uy - fy)) * mf + 1.5 * np.sin(2 * np.pi * t / 3.0 + 1) * mf
        dy = (np.sin(ang) * (ux - fx)) * mf - np.abs(step) * 0.6 * mf
        breath = 2.2 * np.sin(2 * np.pi * t / 3.6)
        dy += breath * (1 - np.clip(UY, 0, 1)) * mf * 0.8
        dx += 3.0 * np.sin(2 * np.pi * t / 2.4) * mh                    # head tilts
        dy += 1.8 * np.sin(2 * np.pi * t / 2.4 + 0.8) * mh
        dy += 6.0 * np.sin(2 * np.pi * t / 2.0) * mhd                   # hand with phone bobs
        dx += 2.5 * np.sin(2 * np.pi * t / 2.0 + 1.2) * mhd
        grow = np.clip((UY - 0.10) / 0.6, 0, 1) ** 1.4
        dx += 9.0 * grow * np.sin(2 * np.pi * t / 4.0 + UY * 5.0) * mc  # curtain in the wind
        mapx, mapy = (ux - dx).astype(np.float32), (uy - dy).astype(np.float32)
        fr = cv2.remap(img, mapx, mapy, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT).astype(np.float32)
        win = soft_box(UX, UY, REG["window"], 0.05)[..., None]
        fr *= 1 + 0.05 * np.sin(2 * np.pi * t / 5.0) * win + 0.012 * np.sin(2 * np.pi * t / 2.7)
        fr *= 1 + 0.0 * win
        fr += rng.normal(0, 2.6, (h, w, 1)).astype(np.float32)
        enc.stdin.write(np.clip(fr, 0, 255).astype(np.uint8).tobytes())
    enc.stdin.close(); sys.exit(enc.wait())

if __name__ == "__main__":
    main()
