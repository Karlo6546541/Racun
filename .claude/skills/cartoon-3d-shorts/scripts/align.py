#!/usr/bin/env python3
"""Estimate word-chunk caption timings from a voice-over file and its script.

No speech-recognition model needed: speech regions come from ffmpeg silencedetect,
then caption chunks (1-2 words, like the reference shorts) are spread over the
speech time in proportion to their spoken length. Punctuation adds a small pause.
If your TTS returns word timestamps (e.g. ElevenLabs "with timestamps"), pass those
as captions.words in the scene instead - they are exact.

usage: align.py voice.mp3 --text "the script ..."  ->  JSON [{w, s, e}, ...] on stdout
"""
import argparse, json, re, subprocess

ap = argparse.ArgumentParser()
ap.add_argument("voice")
ap.add_argument("--text", required=True)
ap.add_argument("--noise", default="-32dB")
ap.add_argument("--min-silence", type=float, default=0.12)
a = ap.parse_args()


def chunks(text):
    words = text.split()
    out, i = [], 0
    while i < len(words):
        w = words[i]
        pair = 2 if (len(w) <= 3 and i + 1 < len(words) and not re.search(r"[.,!?]$", w)) else 1
        out.append(" ".join(words[i:i + pair])); i += pair
    return out


dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", a.voice], capture_output=True, text=True).stdout)
log = subprocess.run(["ffmpeg", "-i", a.voice, "-af", f"silencedetect=n={a.noise}:d={a.min_silence}", "-f", "null", "-"], capture_output=True, text=True).stderr
sil, cur = [], None
for line in log.splitlines():
    m = re.search(r"silence_start: ([\d.]+)", line)
    if m: cur = float(m.group(1))
    m = re.search(r"silence_end: ([\d.]+)", line)
    if m and cur is not None: sil.append((cur, float(m.group(1)))); cur = None
if cur is not None: sil.append((cur, dur))

speech, t = [], 0.0
for s, e in sil:
    if s > t: speech.append((t, s))
    t = e
if t < dur: speech.append((t, dur))
speech = [(s, e) for s, e in speech if e - s > 0.05] or [(0, dur)]
total = sum(e - s for s, e in speech)

cs = chunks(a.text)
weight = lambda c: len(re.sub(r"[^\w]", "", c)) + 1.5 + (2.5 if re.search(r"[.!?]$", c) else 1.2 if c.endswith(",") else 0)
W = sum(weight(c) for c in cs)


def speech_to_real(x):
    acc = 0.0
    for s, e in speech:
        if x <= acc + (e - s): return s + (x - acc)
        acc += e - s
    return speech[-1][1]


# Sentence ends usually coincide with the longest pauses: snap each sentence
# boundary to the nearest pause, then spread that sentence's chunks over its span.
ends = [i for i, c in enumerate(cs) if re.search(r"[.!?]$", c)]
if not ends or ends[-1] != len(cs) - 1:
    ends.append(len(cs) - 1)
pauses = sorted([(s, e) for s, e in sil if e - s >= 0.2 and 0.3 < s < dur - 0.3], key=lambda p: p[0])
bounds, acc = [], 0.0
for k, ei in enumerate(ends[:-1]):
    est = speech_to_real(sum(weight(c) for c in cs[: ei + 1]) / W * total)
    cand = [p for p in pauses if abs(p[0] - est) < 1.2 and (not bounds or p[0] > bounds[-1][1])]
    bounds.append(min(cand, key=lambda p: abs(p[0] - est)) if cand else (est, est))
spans, start = [], speech[0][0]
for b in bounds:
    spans.append((start, b[0])); start = b[1]
spans.append((start, speech[-1][1]))
out, first = [], 0
for (s0, s1), ei in zip(spans, ends):
    group = cs[first: ei + 1]; first = ei + 1
    gw = sum(weight(c) for c in group); t = s0
    for c in group:
        d = weight(c) / gw * (s1 - s0)
        out.append({"w": c, "s": round(t, 3), "e": round(t + d, 3)}); t += d
# hold each caption until the next one starts (no flicker in short gaps)
for i in range(len(out) - 1):
    if out[i + 1]["s"] - out[i]["e"] < 0.6: out[i]["e"] = out[i + 1]["s"]
print(json.dumps(out))
