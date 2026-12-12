"""Procedural sound design for the shorts: SFX library + background music bed.
Pure numpy (no scipy). 44.1 kHz stereo float32.

Sound palette measured on the reference shorts: a continuous light music bed
under the narration, plus a dense layer of short SFX on almost every camera move
(whooshes), every impact (thump + debris), every pop-in (pop/boing) and
gag beat (ding, cash register, crash).
"""
import numpy as np
import wave, os, subprocess

SR = 44100
_rng = np.random.default_rng(7)


def t_(dur):
    return np.arange(int(dur * SR)) / SR


def env(n, a=0.005, d=0.3, curve=4.0):
    """attack/exp-decay envelope over n samples"""
    t = np.arange(n) / SR
    e = np.minimum(1.0, t / max(a, 1e-4)) * np.exp(-np.maximum(0, t - a) * curve / max(d, 1e-3))
    return e


def svf(x, cutoff, q=0.7, mode="bp"):
    """state-variable filter with per-sample cutoff (array or scalar)"""
    cutoff = np.broadcast_to(np.asarray(cutoff, dtype=np.float64), x.shape)
    f = 2 * np.sin(np.pi * np.clip(cutoff, 20, SR / 6) / SR)
    low = band = 0.0
    out = np.empty_like(x)
    damp = 1.0 / q
    for i in range(len(x)):
        high = x[i] - low - damp * band
        band += f[i] * high
        low += f[i] * band
        out[i] = band if mode == "bp" else low if mode == "lp" else high
    return out


def onepole_lp(x, a):
    y = np.empty_like(x); s = 0.0
    for i in range(len(x)):
        s += a * (x[i] - s); y[i] = s
    return y


def noise(n):
    return _rng.standard_normal(n)


def norm(x, peak=0.9):
    m = np.max(np.abs(x)) or 1.0
    return x / m * peak


def stereo(x, width=0.0):
    if width <= 0:
        return np.stack([x, x], 1)
    d = int(width * 0.012 * SR)
    r = np.concatenate([np.zeros(d), x[:-d] if d else x])
    return np.stack([x, r], 1)


# ------------------------------------------------------------------ SFX
def whoosh(dur=0.9, lo=300, hi=3200, width=0.6):
    n = int(dur * SR); u = np.linspace(0, 1, n)
    bell = np.sin(np.pi * u) ** 1.6
    cut = lo + (hi - lo) * np.sin(np.pi * u) ** 1.2
    x = svf(noise(n), cut, q=1.4, mode="bp") * bell
    air = svf(noise(n), cut * 2.2, q=0.8, mode="bp") * bell * 0.35
    return stereo(norm(x + air), width)


def impact(dur=1.0, f0=70, f1=35, debris=True):
    n = int(dur * SR); t = t_(dur)
    ph = 2 * np.pi * np.cumsum(f1 + (f0 - f1) * np.exp(-t * 18)) / SR
    body = np.sin(ph) * env(n, 0.002, 0.35, 5)
    crack = svf(noise(n), 1800, 0.6, "bp") * env(n, 0.001, 0.05, 6) * 0.9
    out = body * 1.0 + crack
    if debris:
        rub = svf(noise(n), 900, 0.5, "bp") * env(n, 0.01, 0.6, 5) * 0.35
        for k in range(8):
            o = int((0.05 + _rng.random() * 0.4) * SR); L = int(0.03 * SR)
            if o + L < n:
                rub[o:o + L] += svf(noise(L), 2500 + _rng.random() * 3000, 2, "bp") * env(L, 0.001, 0.02, 4) * 0.4
        out += rub
    return stereo(norm(np.tanh(out * 1.6)), 0.3)


def thud():
    return impact(0.5, 110, 50, debris=False) * 0.8


def cut_hit():
    n = int(0.7 * SR); t = t_(0.7)
    x = np.sin(2 * np.pi * (45 + 30 * np.exp(-t * 10)) * t) * env(n, 0.003, 0.4, 4)
    x += svf(noise(n), 400, 0.7, "lp") * env(n, 0.001, 0.15, 5) * 0.5
    return stereo(norm(x, 0.8))


def pop():
    n = int(0.12 * SR); t = t_(0.12)
    f = 350 + 900 * (t / 0.12)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.001, 0.06, 4)
    return stereo(norm(x, 0.8))


def boing():
    n = int(0.6 * SR); t = t_(0.6)
    f = 180 + 120 * np.sin(2 * np.pi * 9 * t) * np.exp(-t * 4) + 140 * t
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.003, 0.4, 3)
    return stereo(norm(x, 0.8))


def ding(f=1320):
    n = int(1.4 * SR); t = t_(1.4)
    x = sum(a * np.sin(2 * np.pi * f * m * t) * np.exp(-t * dcy) for m, a, dcy in [(1, 1, 3), (2.76, 0.5, 5), (5.4, 0.25, 8), (8.9, 0.1, 12)])
    return stereo(norm(x * env(n, 0.001, 1.2, 1), 0.7), 0.4)


def cash():
    a = ding(2100)[: int(0.9 * SR)] * 0.8
    n = len(a); clang = svf(noise(n), 4000, 3, "bp") * env(n, 0.001, 0.08, 5)
    a[:, 0] += clang * 0.6; a[:, 1] += clang * 0.6
    b = ding(1580)[: n] * 0.6
    out = np.zeros((int(1.1 * SR), 2)); out[:n] += a; o = int(0.12 * SR); out[o:o + n] += b
    return out / np.max(np.abs(out)) * 0.8


def crash():
    n = int(1.6 * SR); t = t_(1.6)
    metal = sum(np.sin(2 * np.pi * f * t + _rng.random() * 6) * np.exp(-t * d) for f, d in [(431, 3), (797, 4), (1253, 5), (1871, 6), (2633, 7), (3307, 8)])
    glass = svf(noise(n), 5500, 1.5, "bp") * env(n, 0.001, 0.5, 4)
    body = impact(1.6, 80, 40)[:, 0]
    x = metal * 0.25 * env(n, 0.001, 1.0, 3) + glass * 0.6 + body * 0.8
    return stereo(norm(np.tanh(x * 1.4)), 0.5)


def explosion():
    n = int(2.4 * SR)
    rumble = onepole_lp(noise(n), 0.02) * env(n, 0.005, 1.6, 3) * 6
    crack = svf(noise(n), 1200, 0.5, "bp") * env(n, 0.001, 0.25, 5)
    x = np.tanh((rumble + crack) * 2.0)
    return stereo(norm(x), 0.5)


def gunshot():
    n = int(0.6 * SR)
    x = svf(noise(n), 2500, 0.5, "bp") * env(n, 0.0005, 0.06, 5) * 1.4 + impact(0.6, 140, 60, False)[:, 0] * 0.7
    tail = svf(noise(n), 700, 0.6, "bp") * env(n, 0.02, 0.5, 4) * 0.25
    return stereo(norm(np.tanh((x + tail) * 2)), 0.4)


def riser(dur=1.6):
    n = int(dur * SR); u = np.linspace(0, 1, n)
    x = svf(noise(n), 300 + 5000 * u ** 2, 2.0, "bp") * u ** 2
    x += np.sin(2 * np.pi * np.cumsum(200 + 800 * u ** 2) / SR) * u ** 3 * 0.3
    return stereo(norm(x, 0.8), 0.5)


def click():
    n = int(0.03 * SR)
    return stereo(norm(svf(noise(n), 3000, 1.5, "bp") * env(n, 0.0005, 0.01, 5), 0.7))


def splash():
    n = int(1.0 * SR)
    x = svf(noise(n), 1400, 0.8, "bp") * env(n, 0.005, 0.5, 4)
    return stereo(norm(x), 0.5)


def tire_screech():
    n = int(1.0 * SR); t = t_(1.0)
    x = svf(noise(n), 2200 + 300 * np.sin(2 * np.pi * 7 * t), 8, "bp") * env(n, 0.05, 0.9, 1.5)
    return stereo(norm(x, 0.8), 0.3)


LIB = {
    "whoosh": lambda: whoosh(0.9), "whoosh_fast": lambda: whoosh(0.4, 500, 4500), "whoosh_long": lambda: whoosh(1.6, 200, 2500),
    "impact": impact, "thud": thud, "cut_hit": cut_hit, "pop": pop, "boing": boing, "ding": ding, "cash": cash, "crash": crash,
    "explosion": explosion, "gunshot": gunshot, "riser": riser, "click": click, "splash": splash, "screech": tire_screech,
}


# ------------------------------------------------------------------ music bed
NOTES = {"C": 0, "C#": 1, "D": 2, "D#": 3, "E": 4, "F": 5, "F#": 6, "G": 7, "G#": 8, "A": 9, "A#": 10, "B": 11}


def midi(n):
    return 440 * 2 ** ((n - 69) / 12)


def pluck(f, dur, bright=1.0):
    n = int(dur * SR); t = t_(dur)
    x = np.zeros(n)
    for h in range(1, 9):
        if f * h > SR / 2.5:
            break
        x += np.sin(2 * np.pi * f * h * t + h) * (1 / h ** 1.2) * np.exp(-t * (4 + h * 2.5 / bright))
    return x * env(n, 0.002, dur, 3.5)


def pad(f, dur):
    n = int(dur * SR); t = t_(dur)
    x = sum(np.sin(2 * np.pi * f * m * (1 + dt) * t) / m for m in (1, 2, 3) for dt in (-0.003, 0.003))
    a = np.minimum(1, t / 0.4) * np.minimum(1, (dur - t) / 0.4)
    return x * a * 0.15


MOODS = {
    # chord roots (semitones from A2) + minor/major flags; quirky storytelling defaults
    "curious": dict(bpm=108, prog=[(0, "m"), (-4, "M"), (3, "M"), (-2, "M")], key=57),
    "tense": dict(bpm=96, prog=[(0, "m"), (0, "m"), (1, "M"), (-1, "M")], key=52),
    "upbeat": dict(bpm=118, prog=[(0, "M"), (7, "M"), (9, "m"), (5, "M")], key=60),
    "mystery": dict(bpm=100, prog=[(0, "m"), (5, "m"), (-2, "M"), (-5, "M")], key=55),
}


def _add(buf, s, p, g=1.0):
    if s >= len(buf):
        return
    n = min(len(p), len(buf) - s)
    buf[s:s + n] += p[:n] * g


def music_bed(duration, mood="curious", bpm=None, seed=3):
    m = MOODS.get(mood, MOODS["curious"])
    bpm = bpm or m["bpm"]
    beat = 60 / bpm
    total = int((duration + 2) * SR)
    L = np.zeros(total); R = np.zeros(total)
    r = np.random.default_rng(seed)
    bar = 4 * beat
    nbars = int(duration / bar) + 2
    for b in range(nbars):
        root, q = m["prog"][b % len(m["prog"])]
        base = m["key"] + root
        chord = [0, 3 if q == "m" else 4, 7]
        t0 = b * bar
        # pad
        for iv in chord:
            p = pad(midi(base + iv), bar)
            s = int(t0 * SR); _add(L, s, p); _add(R, s, p)
        # bass on 1 and 3
        for k in (0, 2):
            p = pluck(midi(base - 12), beat * 1.5, 0.6) * 0.55
            s = int((t0 + k * beat) * SR); _add(L, s, p); _add(R, s, p)
        # pizzicato arpeggio in 8ths, slightly random
        pattern = [0, 2, 1, 2, 0, 2, 1, 3]
        for k in range(8):
            if r.random() < 0.15:
                continue
            iv = chord[pattern[k] % 3] + (12 if pattern[k] == 3 else 0)
            p = pluck(midi(base + 12 + iv), beat * 0.7, 1.4) * (0.32 if k % 2 == 0 else 0.22)
            s = int((t0 + k * beat / 2) * SR)
            pan = 0.35 if k % 2 else -0.35
            _add(L, s, p, 1 - pan); _add(R, s, p, 1 + pan)
        # soft tick percussion on off-beats
        for k in range(8):
            n = int(0.04 * SR); tick = svf(noise(n), 7000, 1.2, "bp") * env(n, 0.0005, 0.02, 5) * (0.12 if k % 2 else 0.05)
            s = int((t0 + k * beat / 2) * SR)
            if s + n < total:
                L[s:s + n] += tick; R[s:s + n] += tick
    out = np.stack([L, R], 1)[: int(duration * SR)]
    fade = int(1.0 * SR)
    out[-fade:] *= np.linspace(1, 0, fade)[:, None]
    return norm(out, 0.8)


# ------------------------------------------------------------------ io
def write_wav(path, x):
    x = np.clip(x, -1, 1)
    with wave.open(path, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((x * 32767).astype("<i2").tobytes())


def read_audio(path):
    """decode anything ffmpeg understands to float32 stereo 44.1k"""
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-f", "s16le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype="<i2").reshape(-1, 2).astype(np.float32) / 32768


def get_sfx(name, cache_dir):
    os.makedirs(cache_dir, exist_ok=True)
    p = os.path.join(cache_dir, name + ".wav")
    if os.path.exists(p):
        return read_audio(p)
    if name not in LIB:
        raise KeyError(f"unknown sfx '{name}', known: {', '.join(LIB)}")
    x = LIB[name]()
    write_wav(p, x)
    return x
