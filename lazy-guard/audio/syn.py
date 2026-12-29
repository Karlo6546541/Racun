# syn.py: a small synthesiser. every noise and every note of the film is calculated here (numpy + scipy), nothing is sampled
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve, lfilter
SR = 48000; R = np.random.default_rng(5); PI2 = 2 * np.pi
N = lambda d: int(round(d * SR)); T = lambda d: np.arange(N(d)) / SR
def white(d): return R.standard_normal(N(d))
def pink(d): n = max(N(d), 8); X = np.fft.rfft(R.standard_normal(n)); f = np.fft.rfftfreq(n, 1 / SR); X *= 1 / np.sqrt(np.maximum(f, 30)); y = np.fft.irfft(X, n); return y / y.std()
def bp(x, a, b, o=2): return sosfilt(butter(o, [a, min(b, SR * .49)], 'band', fs=SR, output='sos'), x, axis=0)
def lp(x, f, o=2): return sosfilt(butter(o, min(f, SR * .49), 'low', fs=SR, output='sos'), x, axis=0)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x, axis=0)
def ev(d, *p): return np.interp(T(d), [a for a, _ in p], [b for _, b in p])
def ex(d, tau, a=.0015): t = T(d); return np.exp(-t / tau) * np.minimum(1, t / a)
def fade(x, a=.004, b=.02):
    x = x.copy(); n, m = min(N(a), len(x) // 2), min(N(b), len(x) // 2); g = np.linspace(0, 1, n); h = np.linspace(1, 0, m)
    if x.ndim > 1: g, h = g[:, None], h[:, None]
    if n: x[:n] *= g
    if m: x[-m:] *= h
    return x
def ph(f): return PI2 * np.cumsum(f) / SR                                             # phase of a frequency curve
def gl(d, *p): return np.exp(np.interp(T(d), [a for a, _ in p], [np.log(b) for _, b in p]))   # pitch curve (log)
def harm(f, A):
    p = ph(f); y = np.zeros(len(f))
    for k, a in enumerate(A, 1):
        if a: y += a * np.sin(k * p + k) * (k * f < 19000)
    return y
def modal(d, F, D, A=None, a=.0006):
    t = T(d); y = np.zeros(len(t))
    for i, f in enumerate(F):
        if f < 20000: m = min(len(t), N(D[i] * 8)); y[:m] += (A[i] if A is not None else 1) * np.sin(PI2 * f * t[:m] + R.uniform(0, 6.28)) * np.exp(-t[:m] / D[i])
    return y * np.minimum(1, t / a)
def tvf(x, fc, bw=.7, nf=1024):                                                       # noise through a moving band: fc = (list of Hz over the length) or function of seconds
    h = nf // 4; w = np.hanning(nf + 1)[:nf]; L = len(x); X = np.pad(x, (nf, nf + h)); m = (len(X) - nf) // h + 1; ix = np.arange(nf)[None] + h * np.arange(m)[:, None]
    S = np.fft.rfft(X[ix] * w, axis=1); f = np.maximum(np.fft.rfftfreq(nf, 1 / SR), 20); tc = (np.arange(m) * h - nf / 2) / SR
    F = fc(np.clip(tc, 0, L / SR)) if callable(fc) else np.exp(np.interp(np.clip(tc / (L / SR), 0, 1), np.linspace(0, 1, len(fc)), np.log(fc)))
    S *= np.exp(-.5 * ((np.log2(f)[None] - np.log2(F)[:, None]) / bw) ** 2); y = np.fft.irfft(S, nf, axis=1) * w; o = np.zeros(len(X)); 
    for k in range(4): b = y[k::4]; q = (np.arange(len(b)) * 4 + k) * h; o[(q[:, None] + np.arange(nf)[None]).ravel()] += b.ravel()
    return o[nf:nf + L] / 1.5
def add(y, x, at, g=1.0):                                                             # x into y at seconds (y grows)
    i = N(at); e = i + len(x)
    if e > len(y): y = np.concatenate([y, np.zeros((e - len(y),) + y.shape[1:])])
    if y.ndim > 1 and x.ndim == 1: x = np.stack([x, x], 1) * .7071
    y[i:e] += g * x; return y
def mix(*p):
    y = np.zeros(1) if all(q[0].ndim == 1 for q in p) else np.zeros((1, 2))
    for q in p: y = add(y, q[0], q[1] if len(q) > 1 else 0, q[2] if len(q) > 2 else 1)
    return y
def st(x, pan=0.0):
    if x.ndim > 1: return x
    a = (np.clip(pan, -1, 1) + 1) * np.pi / 4; return np.stack([x * np.cos(a), x * np.sin(a)], 1) * 1.0
def speed(x, r): n = int(len(x) / r); q = np.arange(n) * r; return np.interp(q, np.arange(len(x)), x) if x.ndim == 1 else np.stack([np.interp(q, np.arange(len(x)), x[:, c]) for c in (0, 1)], 1)
def sat(x, k=1.5): return np.tanh(x * k) / np.tanh(k)
KW = ([1.53512485958697, -2.69169619938638, 1.19839281085285], [1, -1.69065929318241, .73248077421585]), ([1, -2, 1], [1, -1.99004745483398, .99007225036621])
def kw(x):
    for b, a in KW: x = lfilter(b, a, x, axis=0)
    return x
def loud(x, win=.1):                                                                  # loudest 100 ms, like LUFS
    y = kw(x) ** 2; y = y.sum(1) if y.ndim > 1 else y; w = max(1, min(N(win), len(y))); c = np.cumsum(np.concatenate([[0], y])); m = (c[w:] - c[:-w]).max() / max(w, N(win)) + 1e-12; return -.691 + 10 * np.log10(m)
def nl(x, L=-20.0, pk=.95): g = 10 ** ((L - loud(x)) / 20); return x * min(g, pk / max(abs(x).max(), 1e-9))
def ir(rt, bright=1.0, seed=1, pre=.012, early=6, size=1.0):
    r = np.random.default_rng(seed); n = N(rt * 1.15); t = np.arange(n) / SR; o = np.zeros((n + N(pre), 2))
    for c in (0, 1):
        x = r.standard_normal(n); y = np.zeros(n)
        for a, b, k, g in ((60, 300, 1.05, .9), (300, 1200, 1.0, 1), (1200, 4000, .72, .8 * bright), (4000, 11000, .42, .5 * bright)): y += g * bp(x, a, b, 1) * np.exp(-6.9 * t / (rt * k))
        y *= np.minimum(1, t / (.010 * size)); o[N(pre):, c] += y / np.sqrt((y ** 2).sum()) * .8
        for j in range(early): o[N(pre * .4 + size * (.004 + .037 * r.random())), c] += .30 * r.choice([-1, 1]) * (1 - j / early)
    return o
_IR = {}
def verb(x, kind='hall', wet=.25, dry=1.0):
    P = {'hall': (1.9, .85, 1, .018, 7, 1.7), 'big': (3.2, .8, 2, .03, 7, 2.2), 'room': (.42, 1.0, 3, .004, 6, .5), 'out': (.55, .6, 4, .03, 3, 1.6), 'space': (4.2, .7, 5, .05, 2, 2), 'tower': (.95, .9, 6, .010, 6, 1.0)}
    if kind not in _IR: _IR[kind] = ir(*P[kind])
    h = _IR[kind]; x = st(x); return np.pad(x, ((0, len(h) - 1), (0, 0))) * dry + wet * np.stack([fftconvolve(x[:, c], h[:, c]) for c in (0, 1)], 1)

# ---------- little building blocks ----------
def train(rate, jit=.15):                                                             # impulses with a moving rate (stick and slip)
    y = np.zeros(len(rate)); p = 0.0; nxt = 1.0; c = np.cumsum(rate) / SR
    i = 0
    while True:
        i = np.searchsorted(c, nxt)
        if i >= len(y): break
        y[i] = R.uniform(.6, 1.0); nxt += max(.2, 1 + jit * R.standard_normal())
    return y
def res(x, F, D, A=None): L = max(D) * 7; return fftconvolve(x, modal(L, F, D, A))[:len(x) + N(L)]
WOOD = (310, 545, 860, 1340, 2150, 3100)
def tok(f=520, d=.13, h=.5): return modal(d, [f, f * 1.83, f * 2.77, f * 4.1], [.030, .020, .013, .008], [1, .7, .5, .3]) + h * lp(white(d), 3500) * ex(d, .004)
def click(f=2600, d=.03): return bp(white(d), f * .6, f * 1.7) * ex(d, .0035, .0003) + .3 * modal(d, [f], [.006])
def thud(f=62, d=.45, h=.5): t = T(d); fr = f * (1 + 1.6 * np.exp(-t / .028)); return np.sin(ph(fr)) * ex(d, .11) + h * .55 * lp(white(d), 420) * ex(d, .028) + h * .16 * bp(white(d), 500, 1800) * ex(d, .010)
def body(k=0): return mix((thud(70 + 9 * (k % 4), .4, .8), 0), (bp(white(.16), 700, 2600) * ex(.16, .022), .004, .20), (thud(96 + 7 * (k % 3), .28, .5), .085 + .02 * (k % 3), .45))
def boom(f=40, d=1.8): t = T(d); return sat(np.sin(ph(f * (1 + 1.3 * np.exp(-t / .05)))) * np.exp(-t / .48) + .55 * lp(white(d), 160) * np.exp(-t / .30), 1.6)
def whoosh(d=.45, a=350, b=2300, c=600, bw=.75, sk=1.0): u = T(d) / d; return tvf(.6 * white(d) + .5 * pink(d), (a, b, c), bw) * np.sin(np.pi * u ** sk) ** 1.7
def swish(d=.20, f=3800): return whoosh(d, f * .5, f, f * .8, .6, .8)
def pop(f=420, d=.09): return np.sin(ph(gl(d, (0, f), (.035, f * 2.4), (d, f * 2.7)))) * ex(d, .022, .002) + .12 * click(3000, d)
def glass(n=5, d=.7, lo=2200, hi=8200, s=1.0): F = np.exp(R.uniform(np.log(lo), np.log(hi), n)); return modal(d, F, R.uniform(.03, .20, n) * s, R.uniform(.3, 1, n))
def shatter(d=2.2, n=130, big=1.0):
    y = np.zeros(N(d + .5)); y = add(y, hp(white(.5), 2500) * ex(.5, .06), 0, 1.0 * big)
    for i in range(n): a = min(d, R.exponential(d * .28)); y = add(y, glass(int(R.integers(2, 5)), .32, 2400, 10500, .7) * R.uniform(.1, .55) * np.exp(-a / d * 1.3), a)
    return y
def metal(f=620, d=1.2, k=9, s=1.0): r = np.array([1, 1.51, 2.13, 2.74, 3.62, 4.4, 5.43, 6.8, 8.2])[:k]; return modal(d, f * r * R.uniform(.985, 1.015, k), .45 * s / r ** .55, 1 / r ** .4)
def bell(f=1046, d=1.6, s=1.0): return modal(d, [f, f * 2.0, f * 2.76, f * 5.4, f * 8.93], [.55 * s, .34 * s, .30 * s, .13 * s, .05 * s], [1, .35, .5, .25, .12], .001)
def ding(f=1568): return bell(f, 1.4) + .5 * bell(f * 1.5, 1.4, .8)
def creak(d=.35, r0=38, r1=95, f=1.0, a=1.0): rt = gl(d, (0, r0), (d * .65, r1), (d, r1 * .7)); y = res(train(rt, .10) * np.sin(np.pi * np.clip(T(d) / d, 0, 1)) ** .6, [x * f for x in WOOD], [.020, .016, .012, .009, .006, .004], [.5, 1, .9, .7, .45, .2]); return y * a
def wobble(k=0): return mix((creak(.16, 44 + 6 * (k % 3), 88, 1.05 + .06 * (k % 4), .5), 0), (tok(430 + 35 * (k % 3), .12, .4), .15 + .01 * (k % 2), 1.0))
def squeak(d=.8, f0=760, f1=1500, k=3): t = T(d); f = gl(d, (0, f0), (d * .4, f1), (d * .7, f1 * .8), (d, f0 * .7)) * (1 + .02 * np.sin(PI2 * 23 * t) + .012 * lp(white(d), 60) * 8); am = .55 + .45 * np.sin(ph(np.full(len(t), 17.0)) + 2 * np.sin(PI2 * k * t)); return bp(harm(f, [1, .7, .5, .35, .3, .2]), 500, 6000) * am * ev(d, (0, 0), (.03, 1), (d * .8, .7), (d, 0))
def duck(k=0): d = .15; f = gl(d, (0, 420 + 25 * (k % 4)), (.045, 640 + 40 * (k % 3)), (d, 470)); s = train(f, .01); y = res(s, [1050, 1900, 3050], [.0022, .0018, .0012], [1, .8, .5]); y = np.pad(y, (0, N(.05)))[:N(d + .02)]; return hp(y * ev(d + .02, (0, 0), (.008, 1), (.09, .8), (d, .15), (d + .02, 0)), 400)
def beep(f=980, d=.13): return harm(np.full(N(d), float(f)), [1, 0, .28, 0, .1]) * ev(d, (0, 0), (.004, 1), (d - .012, .9), (d, 0))
def alarm(n=3, f=1040, g=.21): return mix(*[(beep(f, .12), i * g) for i in range(n)])
def blip(up=1): a, b = (988, 1319) if up else (740, 554); q = lambda f, d: lp(harm(np.full(N(d), float(f)), [1, 0, .33, 0, .2, 0, .14]), 7000) * ex(d, d * .45); return mix((q(a, .08), 0, .8), (q(b, .26), .07))
def boing(f=150, d=.9): t = T(d); fr = f * (1.0 + .5 * np.exp(-t * 2.6) * np.sin(PI2 * (13 - 5 * t / d) * t) + .35 * t / d); return harm(fr, [1, .6, .45, .3, .2, .12, .08]) * ex(d, .26, .003) + .3 * tok(300, d)
def slidew(f0=1500, f1=380, d=.9): t = T(d); f = gl(d, (0, f0), (d, f1)) * (1 + .010 * np.sin(PI2 * 6.5 * t)); return (np.sin(ph(f)) + .10 * np.sin(2 * ph(f)) + .10 * tvf(white(d), lambda q: np.interp(q, t, f), .10)) * ev(d, (0, 0), (.03, 1), (d * .85, .8), (d, 0))
def coin(k=0): f = [4186, 4699, 5274, 3951][k % 4] * R.uniform(.97, 1.03); return modal(.5, [f, f * 1.34, f * 1.71, f * 2.3], [.10, .07, .05, .03], [1, .8, .6, .3])
def coins(n=12, d=.9): return mix(*[(coin(i), min(d, R.exponential(d * .35)), R.uniform(.3, 1)) for i in range(n)])
def kaching(): return mix((click(1800, .04), 0, 1.2), (tok(260, .15), .02, 1.2), (whoosh(.12, 900, 2600, 1500), .03, .5), (bell(2093, 1.3, .9), .11, 1.0), (bell(2637, 1.3, .9), .115, .8), (coins(6, .35), .18, .28))
def pwhistle(d=.55): t = T(d); f = 2780 * (1 + .035 * np.sign(np.sin(PI2 * 31 * t)) * 1 + .01 * np.sin(PI2 * 5 * t)); return (np.sin(ph(f)) + .3 * np.sin(ph(f * 1.12)) + .25 * tvf(white(d), (2800, 2800), .15)) * (.65 + .35 * np.sin(PI2 * 31 * t)) * ev(d, (0, 0), (.02, 1), (d - .05, .9), (d, 0))
def siren(d=2.6, per=1.3, lo=620, hi=1350, far=2600): t = T(d); u = (t / per) % 1; f = np.exp(np.interp(u, [0, .5, 1], np.log([lo, hi, lo]))); return lp(harm(f, [1, .5, .5, .25, .25, .12]), far) * ev(d, (0, 0), (.12, 1), (d - .25, 1), (d, 0))
def whoop(d=.42): return lp(harm(gl(d, (0, 520), (d, 1500)), [1, .5, .45, .25, .2]), 3600) * ev(d, (0, 0), (.02, 1), (d - .04, 1), (d, 0))
def engine(d=2.5, rpm=((0, 30), (1, 34)), dirt=1.0): f = gl(d, *[(a * d, b) for a, b in rpm]); s = train(f * 2, .05); y = res(s, [62, 118, 205, 340, 610, 1200], [.030, .020, .012, .007, .004, .002], [1, .9, .7, .5, .35, .2])[:N(d)]; return (y / y.std() + .25 * dirt * lp(pink(d), 900) * (.6 + .4 * np.sin(ph(f)))) * ev(d, (0, 0), (.08, 1), (d - .3, 1), (d, 0))
def key1(k=0): return mix((click(2900 - 240 * (k % 5), .025), 0, 1), (tok(330 + 25 * (k % 4), .06, .2), .003, .5), (click(2100, .02), .055, .35))
def keys(n=9, d=1.1, seed=None):
    q = np.sort(R.uniform(0, 1, n)) * .5 + np.linspace(0, 1, n) * .5; return mix(*[(key1(int(R.integers(9))), float(a * d), R.uniform(.6, 1)) for a in q])
def rustle(d=.5, n=9): y = np.zeros(N(d)); t = T(d); e = sum(R.uniform(.3, 1) * np.exp(-((t - R.uniform(.03, d * .9)) / R.uniform(.010, .035)) ** 2) for _ in range(n)); return bp(white(d), 1700, 9500) * e
def page(): return mix((whoosh(.22, 1800, 5200, 3000, .7), 0, .8), (rustle(.25, 5), .03, .8))
def stamp(): return mix((tok(240, .16, .9), 0, 1), (thud(84, .35, .9), .004, 1.1), (rustle(.12, 3), .01, .3))
def slam(big=1.0): return mix((thud(52, .7, 1.0), 0, 1.2), (tok(190, .22, 1), .003, .9), (tok(330, .18, 1), .03, .35), (metal(410, .35, 5, .25), .012, .12))
def knock(n=3, g=.17): return mix(*[(mix((tok(230, .14, .8), 0), (thud(120, .16, .4), 0, .6)), i * g) for i in range(n)])
def door(d=.8, f=.8): return creak(d, 22, 60, f)
def latch(): return mix((click(1700, .04), 0), (metal(900, .2, 5, .15), .01, .3), (click(1200, .04), .07, .8))
def switch(): return mix((click(1300, .05), 0, 1.0), (tok(210, .16, .8), .006, 1.2), (metal(520, .5, 6, .35), .008, .16))
def bubble(): f = R.uniform(280, 760); d = R.uniform(.05, .12); return np.sin(ph(gl(d, (0, f), (d, f * R.uniform(1.6, 2.4))))) * ev(d, (0, 0), (d * .2, 1), (d, 0))
def bubbles(d=1.5, n=12): return mix(*[(bubble(), float(a), R.uniform(.3, 1)) for a in np.sort(R.uniform(0, d, n))])
def crick(): return mix(*[(np.sin(PI2 * 4350 * T(.018)) * np.hanning(N(.018)), i * .036) for i in range(4)])
def chirp(): f = R.uniform(2600, 4300); d = R.uniform(.05, .13); return np.sin(ph(gl(d, (0, f), (d * .5, f * R.uniform(1.1, 1.5)), (d, f * R.uniform(.75, 1.1))))) * np.hanning(N(d))
def birdy(): c = R.integers(2, 6); q = chirp(); return mix(*[(q if R.random() < .6 else chirp(), i * R.uniform(.11, .15)) for i in range(c)])
def gull(): return mix(*[(bp(harm(gl(.32, (0, 900), (.07, 1650), (.32, 1050)), [1, .8, .6, .5, .3]) * np.hanning(N(.32)), 700, 5000), i * .37, 1 - .22 * i) for i in range(3)])
def wave(d=5.0): u = T(d) / d; return tvf(pink(d), (300, 900, 1500, 500), 1.1) * (np.sin(np.pi * u ** .6) ** 2)
def woo(d=2.4, f=330): t = T(d); fr = gl(d, (0, f), (d * .35, f * 1.55), (d * .7, f * 1.2), (d, f * .8)) * (1 + .018 * np.sin(PI2 * 5.6 * t) * np.minimum(1, t / .5)); return (np.sin(ph(fr)) + .15 * np.sin(2 * ph(fr)) + .10 * tvf(white(d), lambda q: np.interp(q, t, fr * 2), .25)) * ev(d, (0, 0), (.25, 1), (d * .7, .8), (d, 0))
def bones(n=7, d=.6, f=900): return mix(*[(tok(f * 2 ** (R.integers(-5, 8) / 12), .12, .25), float(a), R.uniform(.5, 1)) for a in np.sort(R.uniform(0, d, n))])
def saw(d=1.2, s=.30, k0=0): 
    y = np.zeros(N(.01)); i = 0; a = 0
    while a < d - .05: dn = (i + k0) % 2 == 0; L = s * (.98 if dn else .80); u = T(L) / L; th = np.sin(np.pi * u); z = (bp(white(L), 1400, 7200) * (.35 + .65 * (np.sin(ph(60 + 85 * th)) > 0)) + .8 * bp(white(L), 260, 900) * (.4 + .6 * (np.sin(ph(60 + 85 * th)) > .2))) * th ** .8; y = add(y, z, a, 1.0 if dn else .62); a += s; i += 1
    return y
def snore(d=1.15, k=0): u = T(d) / d; r = gl(d, (0, 21), (d * .6, 30 + 3 * (k % 3)), (d, 24)); s = train(r, .12) * np.sin(np.pi * u ** 1.3) ** 1.2; y = res(s, [170, 330, 760, 1500, 2500], [.020, .014, .008, .005, .003], [1, .9, .6, .35, .18])[:N(d)]; b = tvf(white(d), (420, 1000, 700), .7) * np.sin(np.pi * u ** 1.2) ** 2; return y / (y.std() + 1e-9) + .35 * b / b.std()
def exhale(d=1.1, f=1050): u = T(d) / d; b = tvf(white(d), (1500, 900, 600), .8) * np.sin(np.pi * u ** .6) ** 2; w = np.sin(ph(gl(d, (0, f), (d * .3, f * 1.12), (d, f * .72)) * (1 + .008 * np.sin(PI2 * 7 * T(d))))) * np.sin(np.pi * u ** .7) ** 3; return b / b.std() * .5 + w * .8
def crunch(n=4, d=.35): return mix(*[(bp(white(.05), 1100, 6500) * ex(.05, R.uniform(.004, .012)), float(a), R.uniform(.4, 1)) for a in np.sort(R.uniform(0, d, n * 5))])
def hiss(d=.9): return hp(white(d), 2600) * ev(d, (0, 0), (.02, 1), (.12, .7), (d, 0)) + .4 * bp(white(d), 700, 2600) * ev(d, (0, 0), (.02, 1), (.2, .3), (d, 0))
def ring(n=2, d=.42): t = T(d); one = (modal(d, [1480, 1870, 3010, 4380], [.5, .4, .2, .1], [1, .8, .4, .2]) * 0 + (np.sin(PI2 * 1480 * t) + .8 * np.sin(PI2 * 1865 * t) + .35 * np.sin(PI2 * 3010 * t)) * (.35 + .65 * np.abs(np.sin(PI2 * 11 * t)) ** .5)) * ev(d, (0, 0), (.01, 1), (d - .08, .9), (d, 0)); return mix(*[(one, i * .55) for i in range(n)])
def tone(k=1, d=.14): lo = {1: 697, 2: 697, 3: 697, 4: 770, 5: 770, 6: 770, 7: 852, 8: 852, 9: 852, 0: 941}[k]; hi = {1: 1209, 2: 1336, 3: 1477, 4: 1209, 5: 1336, 6: 1477, 7: 1209, 8: 1336, 9: 1477, 0: 1336}[k]; t = T(d); return (np.sin(PI2 * lo * t) + .8 * np.sin(PI2 * hi * t)) * ev(d, (0, 0), (.005, 1), (d - .015, 1), (d, 0))
def notif(k=0): f = [1318.5, 1174.7, 1568, 1046.5][k % 4]; return mix((bell(f, .5, .35), 0), (bell(f * 1.335, .6, .4), .09, .9))
def hum(d=3.0, f=55): t = T(d); y = sum(harm(np.full(len(t), f * q), [1, .6, .5, .35, .25, .2, .15, .1]) for q in (1, 1.004, 2.006)); return lp(y, 850) * (.8 + .2 * np.sin(PI2 * 7.7 * t)) + .10 * bp(white(d), 5200, 9500) * (.6 + .4 * np.sin(PI2 * 31 * t))
def pdown(d=.8, a=520, b=38): f = gl(d, (0, a), (d, b)); return lp(harm(f, [1, .6, .45, .3, .2, .15]), 2200) * ev(d, (0, 1), (d * .7, .7), (d, 0))
def pup(d=.6, a=60, b=640): return lp(harm(gl(d, (0, a), (d, b)), [1, .5, .4, .25, .2]), 2600) * ev(d, (0, 0), (d * .3, .7), (d * .9, 1), (d, 0))
def zap(d=.35): t = T(d); return (lp(harm(gl(d, (0, 2600), (.05, 900), (d, 130)), [1, .7, .6, .5, .4, .3]), 7000) + .8 * bp(white(d), 2000, 9000) * (R.random(len(t)) < .15)) * ex(d, .09)
def crackle(d=.6, n=26): return mix(*[(bp(white(.012), 2200, 11000) * ex(.012, .002, .0002), float(a), R.uniform(.2, 1)) for a in np.sort(R.uniform(0, d, n))])
def shh(d=.9): u = T(d) / d; return tvf(white(d), (2600, 3400, 3000), .55) * ev(d, (0, 0), (.09, 1), (d * .65, .85), (d, 0)) + .35 * tvf(white(d), (6200, 6600, 6000), .35) * ev(d, (0, 0), (.09, 1), (d * .6, .8), (d, 0))
def meow(k=0, d=.62): t = T(d); f = gl(d, (0, 430), (.12, 690 + 40 * (k % 3)), (d * .55, 640), (d, 400)) * (1 + .010 * np.sin(PI2 * 7 * t)); s = harm(f, [1, .9, .8, .7, .6, .5, .4, .35, .3, .25, .2]); y = .7 * tvf(s, (650, 1150, 1000, 600), .45) + .6 * tvf(s, (2300, 1900, 1700, 1500), .28); return y * ev(d, (0, 0), (.07, .8), (d * .5, 1), (d, 0)) + .02 * hp(white(d), 3000) * ev(d, (0, 0), (.1, 1), (d, 0))
def purr(d=2.0): t = T(d); a = np.clip(np.sin(PI2 * 25.5 * t), 0, 1) ** 2; return lp(pink(d), 420) * a * (.65 + .35 * np.sin(PI2 * .55 * t)) * ev(d, (0, 0), (.2, 1), (d - .3, 1), (d, 0))
def stretch(d=1.2): return creak(d, 9, 30, .72) + .5 * creak(d, 14, 22, 1.2)[:0].sum()
def chain(n=6, d=.6): return mix(*[(metal(R.uniform(1500, 3300), .28, 7, .22), float(a), R.uniform(.3, 1)) for a in np.sort(R.uniform(0, d, n))])
def snap(): return mix((bp(white(.06), 900, 7000) * ex(.06, .007, .0002), 0, 1.4), (tok(700, .12, 1), 0, 1), (metal(1250, 1.0, 9, .8), .004, .45))
def bombf(d=1.2, a=1900, b=520): return slidew(a, b, d)
def step(k=0): return mix((thud(105 + 12 * (k % 3), .12, .6), 0, .8), (bp(white(.05), 900, 3200) * ex(.05, .008), .002, .5))
def steps(n=6, g=.16): return mix(*[(step(i), i * g, R.uniform(.75, 1)) for i in range(n)])
def patter(n=20, d=1.5): return mix(*[(step(int(R.integers(9))), float(a), R.uniform(.4, 1)) for a in np.sort(R.uniform(0, d, n))])
def wheels(d=2.0): t = T(d); y = lp(pink(d), 260) * (.6 + .4 * np.sin(PI2 * 5 * t)) * ev(d, (0, 0), (.15, 1), (d - .2, 1), (d, 0)); y = y / y.std() * .35
def wheels(d=2.0):
    t = T(d); y = lp(pink(d), 300); y = y / y.std() * .30 * (.65 + .35 * np.sin(PI2 * 5.2 * t)) * ev(d, (0, 0), (.15, 1), (d - .2, 1), (d, 0)); a = .1
    while a < d - .25: y = add(y, creak(.22, 60, 110, 1.5), a, .30); y = add(y, tok(180, .15, .8), a + .2, .4); a += .42
    return y
def clap1(k=0): d = .22; y = np.zeros(N(d)); 
def clap1(k=0):
    y = np.zeros(N(.2))
    for a, g in ((0, .7), (.0075 + .002 * (k % 3), .8), (.017, 1.0)): y = add(y, bp(white(.16), 850 + 60 * (k % 4), 2700 + 150 * (k % 3)) * ex(.16, .020 if g == 1.0 else .004, .0004), a, g)
    return y
def applause(d=2.0, n=90, a0=.15): return mix(*[(st(bp(white(.06), R.uniform(700, 1200), R.uniform(2200, 3600)) * ex(.06, R.uniform(.008, .016), .0005), R.uniform(-.8, .8)), float(a), R.uniform(.25, 1)) for a in np.sort(R.uniform(0, d, n))])
def riser(d=1.5, a=180, b=1500): u = T(d) / d; return (tvf(white(d), (a * 2, b * 3), .6) * .8 + lp(harm(gl(d, (0, a), (d, b)), [1, .5, .4, .3]), 3000) * .25) * u ** 2 * ev(d, (0, 1), (d - .015, 1), (d, 0))
def tape(d=.8): t = T(d); f = 1100 * (1 + .55 * np.sin(PI2 * 9 * t + 3 * np.sin(PI2 * 2.3 * t))); return (tvf(white(d), lambda q: np.interp(q, t, f * 1.6), .35) * (.5 + .5 * np.sin(ph(np.full(len(t), 34.0)))) + .30 * np.sin(ph(f)) * (np.sin(PI2 * 21 * t) > -.2)) * ev(d, (0, 0), (.03, 1), (d - .06, 1), (d, 0))
def reel(d=1.5, n=14): S = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568]; return mix(*[(beep(S[int(R.integers(len(S)))], .07), i * d / n, R.uniform(.5, 1)) for i in range(n)])
def tick(f=3400): return click(f, .02)
def ratchet(n=10, d=.6): return mix(*[(click(2400, .02), i * d / n) for i in range(n)])
def squish(d=.16): return tvf(white(d), (500, 1500, 700), .5) * ev(d, (0, 0), (.02, 1), (d, 0)) + .5 * bubble()[:1].sum()
def drip(): return bubble()
def flap(n=6, d=.5): return mix(*[(whoosh(.09, 500, 1500, 700, .7), i * d / n, 1 - .1 * i) for i in range(n)])
def heart(): return mix((thud(52, .3, .3), 0), (thud(46, .3, .3), .21, .8))
def cryk(d=.5): return door(d)
