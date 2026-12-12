#!/usr/bin/env python3
"""Mix voice-over + music bed + SFX cues and master to the reference loudness.

Reference measurements (6 shorts): integrated -14.0 LUFS (one at -15.5),
loudness range only 1.5-2.5 LU (heavily compressed), no gap below -35 dB anywhere:
the music bed never stops, and narration sits on top of it.

usage: mix.py --events events.json --duration 30 --out mix.wav [--voice vo.mp3] [--music bed.mp3|auto|none] [--mood curious]
"""
import argparse, json, os, subprocess, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import audiolib as A

ap = argparse.ArgumentParser()
ap.add_argument("--events", required=True)
ap.add_argument("--duration", type=float, required=True)
ap.add_argument("--offset", type=float, default=0.0)
ap.add_argument("--voice")
ap.add_argument("--music", default="auto")
ap.add_argument("--mood", default="curious")
ap.add_argument("--bpm", type=float)
ap.add_argument("--out", required=True)
ap.add_argument("--lufs", type=float, default=-14.0)
a = ap.parse_args()

SR = A.SR
N = int(a.duration * SR)
cache = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "engine", "sfx_cache")
db = lambda g: 10 ** (g / 20)

# voice
voice = np.zeros((N, 2), np.float32)
if a.voice:
    v = A.read_audio(a.voice)
    s = int(a.offset * SR)
    v = v[s: s + N]
    voice[: len(v)] = v
    pk = np.max(np.abs(voice)) or 1
    voice = voice / pk * 0.9

# music bed
if a.music == "none":
    music = np.zeros((N, 2), np.float32)
elif a.music == "auto":
    music = A.music_bed(a.duration + a.offset, a.mood, a.bpm)[int(a.offset * SR):][:N]
else:
    m = A.read_audio(a.music)
    reps = int(np.ceil((N + a.offset * SR) / len(m)))
    music = np.tile(m, (reps, 1))[int(a.offset * SR):][:N]
if len(music) < N:
    music = np.pad(music, ((0, N - len(music)), (0, 0)))

# sidechain duck the music under the voice (fast attack, ~250 ms release)
if a.voice:
    e = np.abs(voice).mean(1)
    k = int(0.05 * SR); e = np.convolve(e, np.ones(k) / k, mode="same")
    rel = np.empty_like(e); s = 0.0; att, dec = 1 - np.exp(-1 / (0.01 * SR)), 1 - np.exp(-1 / (0.25 * SR))
    for i in range(0, len(e)):
        c = e[i]; s += (att if c > s else dec) * (c - s); rel[i] = s
    duck = 1 - 0.55 * np.clip(rel / (np.percentile(rel, 90) + 1e-6), 0, 1)
    music = music * duck[:, None] * db(-15)
else:
    music = music * db(-6)

# SFX cues
sfx = np.zeros((N, 2), np.float32)
events = json.load(open(a.events))
for ev in events:
    t = ev["t"] - a.offset
    if t < -2 or t > a.duration:
        continue
    try:
        x = A.read_audio(ev["file"]) if ev.get("file") else A.get_sfx(ev["type"], cache)
    except KeyError as err:
        print("skip:", err); continue
    start = int(t * SR)
    if start < 0:
        x = x[-start:]; start = 0
    end = min(N, start + len(x))
    sfx[start:end] += x[: end - start] * db(ev.get("gain", -6)) * (0.75 if a.voice else 1.0)

mix = voice + music + sfx
tmp = a.out + ".pre.wav"
A.write_wav(tmp, mix / max(1.0, np.max(np.abs(mix))))
# glue compression + loudness normalisation to -14 LUFS / -1 dBTP / small LRA
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", tmp, "-af",
                f"acompressor=threshold=-20dB:ratio=3:attack=5:release=120:makeup=2,loudnorm=I={a.lufs}:TP=-1:LRA=3",
                "-ar", str(SR), a.out], check=True)
os.remove(tmp)
print(f"mixed {len(events)} cues -> {a.out}")
