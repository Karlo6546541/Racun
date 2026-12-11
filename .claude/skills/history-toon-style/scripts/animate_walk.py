#!/usr/bin/env python3
"""Make a cut-out character walk through a parallax city.
inputs: --image source.jpg --mask mask.png --layers <dir with sky/far/mid/ground.png>
Walk is faked from a single pose: legs swing in opposite phase with foot lift,
body bob + lean, head/hand motion; layers scroll left at different speeds.
usage: animate_walk.py --image .. --mask .. --layers .. -o walk.mp4 [--seconds 8]"""
import argparse, subprocess, sys, os
import cv2, numpy as np

def load(p):
    im = cv2.imread(p, cv2.IMREAD_UNCHANGED)
    if im.ndim == 2: im = cv2.cvtColor(im, cv2.COLOR_GRAY2BGR)
    if im.shape[2] == 3: im = np.dstack([im, np.full(im.shape[:2], 255, np.uint8)])
    return im

def shifted(layer, off, W, H):
    M = np.float32([[1, 0, -off], [0, 1, 0]])
    return cv2.warpAffine(layer, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)

def over(dst, src):  # src BGRA float 0-255, dst BGR float
    a = src[..., 3:4] / 255.0
    return dst * (1 - a) + src[..., :3] * a

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--image"); ap.add_argument("--mask"); ap.add_argument("--layers")
    ap.add_argument("-o", "--out", default="walk.mp4"); ap.add_argument("--seconds", type=float, default=8)
    ap.add_argument("--fps", type=int, default=24); ap.add_argument("--speed", type=float, default=200, help="ground px/s")
    a = ap.parse_args()
    img = cv2.imread(a.image); H, W = img.shape[:2]; W -= W % 2; H -= H % 2; img = img[:H, :W]
    m = cv2.imread(a.mask, 0)[:H, :W]
    # --- clean up leftovers of the old background in the cut-out ---
    b, g, r = [img[..., i].astype(int) for i in range(3)]
    yy, xx = np.mgrid[0:H, 0:W]
    warm = (r > b + 22) & (yy > 560) & (yy < 1020)           # brown curtain / floor between the legs
    m[warm] = 0
    m[(xx > 488) & (yy > 175) & (yy < 310)] = 0               # cream wall next to the head
    m[(xx > 440) & (yy > 205) & (yy < 300) & (r > 190) & (g > 175) & (b > 130)] = 0   # cream strip behind the neck
    m[(xx > 592) & (yy > 402)] = 0                            # pencil line of the old screen
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(m); m = ((lab == 1 + np.argmax(st[1:, 4])) * 255).astype(np.uint8)
    m = cv2.erode(m, np.ones((3, 3), np.uint8)); alpha = cv2.GaussianBlur(m, (0, 0), 1.1).astype(np.float32) / 255
    fig = np.dstack([img.astype(np.float32), alpha * 255])
    L = {k: load(os.path.join(a.layers, k + ".png")) for k in ("sky", "far", "mid", "ground")}
    L = {k: (cv2.resize(v, (v.shape[1], H)) if v.shape[0] != H else v) for k, v in L.items()}
    ys, xs = np.mgrid[0:H, 0:W].astype(np.float32)
    feet_y = 1110.0; pivot = (455.0, feet_y)
    def sm(x, lo, hi): return np.clip((x - lo) / (hi - lo), 0, 1)
    n_f = int(a.seconds * a.fps)
    enc = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", str(a.fps), "-i", "-",
        "-c:v", "libx264", "-crf", "17", "-preset", "medium", "-pix_fmt", "yuv420p", "-movflags", "+faststart", a.out], stdin=subprocess.PIPE)
    rng = np.random.default_rng(5); T = 1.5  # one step per 1.5 s
    for i in range(n_f):
        t = i / a.fps; ph = 2 * np.pi * t / (2 * T)
        # ---- background ----
        bg = np.zeros((H, W, 3), np.float32)
        for k, sp in (("sky", 6), ("far", a.speed * .12), ("mid", a.speed * .45), ("ground", a.speed)):
            bg = over(bg, shifted(L[k], sp * t, W, H).astype(np.float32))
        # ---- figure displacement ----
        bob = np.abs(np.sin(ph)) * 7
        lean = np.deg2rad(1.1) * np.sin(ph + .6)
        dx = -np.sin(lean) * (ys - pivot[1]) * 1.0
        dy = np.sin(lean) * (xs - pivot[0]) - bob * sm(1150 - ys, 0, 1150) * 0 - bob
        leg = sm(ys, 700, 1090) ** 1.3                                          # more swing toward the feet
        split = 400 - 15 * sm(ys, 900, 1100)
        wl = 1 - sm(xs, split - 25, split + 25)                                  # back leg weight
        swing = 15 * np.sin(ph)
        lift_l = 12 * np.maximum(0, np.cos(ph)); lift_r = 12 * np.maximum(0, -np.cos(ph))
        dx += leg * (swing * wl - swing * (1 - wl))
        dy += -leg * (lift_l * wl + lift_r * (1 - wl)) * sm(ys, 900, 1100)
        head = ((np.abs(xs - 440) < 90) & (ys < 260)).astype(np.float32); head = cv2.GaussianBlur(head, (0, 0), 20)
        dx += 3 * np.sin(2 * np.pi * t / 2.4) * head; dy += 2 * np.sin(ph * 2) * head
        hand = cv2.GaussianBlur(((xs > 520) & (xs < 650) & (ys > 270) & (ys < 480)).astype(np.float32), (0, 0), 18)
        dy += 7 * np.sin(ph + 1.3) * hand; dx += 3 * np.sin(ph + .4) * hand
        mx, my = (xs - dx).astype(np.float32), (ys - dy).astype(np.float32)
        f = cv2.remap(fig, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=(0, 0, 0, 0))
        # shadow on the pavement (long, to the left/back, squashed)
        sh = np.zeros((H, W), np.float32)
        cx = 420 - 25 * np.sin(ph); cv2.ellipse(sh, (int(cx), 1100), (200, 26), 0, 0, 360, 1.0, -1); sh = cv2.GaussianBlur(sh, (0, 0), 14)
        bg *= 1 - 0.38 * sh[..., None] * np.array([1.0, 0.8, 0.6], np.float32)
        out = over(bg, f)
        # warm light + window-light flicker, grain
        out *= 1 + 0.015 * np.sin(2 * np.pi * t / 2.7); out += rng.normal(0, 2.4, (H, W, 1)).astype(np.float32)
        # camera: slow push-in with tiny handheld drift
        u = i / max(1, n_f - 1); z = 1 + 0.06 * (0.5 - 0.5 * np.cos(np.pi * u))
        M = np.float32([[z, 0, (1 - z) * W / 2 + 3 * np.sin(t * 1.3)], [0, z, (1 - z) * H * .55 + 2 * np.sin(t * 1.9)]])
        out = cv2.warpAffine(np.clip(out, 0, 255).astype(np.uint8), M, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
        enc.stdin.write(out.tobytes())
    enc.stdin.close(); sys.exit(enc.wait())

if __name__ == "__main__":
    main()
