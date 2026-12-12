export const lerp = (a, b, u) => a + (b - a) * u;
export const lerp3 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
export const clamp01 = x => Math.min(1, Math.max(0, x));

function cr(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}
export const catmull3 = (a, b, c, d, t) => [cr(a[0], b[0], c[0], d[0], t), cr(a[1], b[1], c[1], d[1], t), cr(a[2], b[2], c[2], d[2], t)];

// Easing curves. Reference shorts mostly use: inOutCubic for push-ins,
// inOutExpo / inOutQuint for fast "fly-through" transitions, outBack for objects popping in.
export function ease(name, x) {
  x = clamp01(x);
  switch (name) {
    case 'linear': return x;
    case 'inSine': return 1 - Math.cos(x * Math.PI / 2);
    case 'outSine': return Math.sin(x * Math.PI / 2);
    case 'inOutSine': return -(Math.cos(Math.PI * x) - 1) / 2;
    case 'inQuad': return x * x;
    case 'outQuad': return 1 - (1 - x) * (1 - x);
    case 'inOutQuad': return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
    case 'inCubic': return x * x * x;
    case 'outCubic': return 1 - Math.pow(1 - x, 3);
    case 'inOutCubic': return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    case 'inQuint': return x ** 5;
    case 'outQuint': return 1 - Math.pow(1 - x, 5);
    case 'inOutQuint': return x < 0.5 ? 16 * x ** 5 : 1 - Math.pow(-2 * x + 2, 5) / 2;
    case 'inExpo': return x === 0 ? 0 : Math.pow(2, 10 * x - 10);
    case 'outExpo': return x === 1 ? 1 : 1 - Math.pow(2, -10 * x);
    case 'inOutExpo': return x === 0 ? 0 : x === 1 ? 1 : x < 0.5 ? Math.pow(2, 20 * x - 10) / 2 : (2 - Math.pow(2, -20 * x + 10)) / 2;
    case 'outBack': { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); }
    case 'inBack': { const c1 = 1.70158; return (c1 + 1) * x ** 3 - c1 * x * x; }
    case 'outElastic': return x === 0 ? 0 : x === 1 ? 1 : Math.pow(2, -10 * x) * Math.sin((x * 10 - 0.75) * (2 * Math.PI) / 3) + 1;
    case 'outBounce': {
      const n1 = 7.5625, d1 = 2.75;
      if (x < 1 / d1) return n1 * x * x;
      if (x < 2 / d1) return n1 * (x -= 1.5 / d1) * x + 0.75;
      if (x < 2.5 / d1) return n1 * (x -= 2.25 / d1) * x + 0.9375;
      return n1 * (x -= 2.625 / d1) * x + 0.984375;
    }
    case 'step': return x < 1 ? 0 : 1;
    default: return -(Math.cos(Math.PI * x) - 1) / 2;
  }
}

// Small deterministic PRNG (mulberry32)
export function rng(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

// Value noise for terrain/colour variation
export function noise2(x, y, seed = 0) {
  const h = (i, j) => { let n = i * 374761393 + j * 668265263 + seed * 1442695041; n = (n ^ (n >>> 13)) * 1274126177; return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return lerp(lerp(h(xi, yi), h(xi + 1, yi), u), lerp(h(xi, yi + 1), h(xi + 1, yi + 1), u), v);
}
export function fbm(x, y, oct = 4, seed = 0) {
  let s = 0, a = 0.5, f = 1;
  for (let i = 0; i < oct; i++) { s += a * noise2(x * f, y * f, seed + i * 17); f *= 2; a *= 0.5; }
  return s;
}

export function sampleTrack(track, t, base) {
  // track: [{t, pos?, rot?, scale?, ease?}] ; values hold from the last key
  let cur = { pos: base.pos, rot: base.rot, scale: base.scale, t: -1e9 };
  for (const k of track) {
    const next = { pos: k.pos || cur.pos, rot: k.rot || cur.rot, scale: k.scale != null ? k.scale : cur.scale };
    if (t >= k.t) { cur = { ...next, t: k.t }; continue; }
    const from = k.from != null ? k.from : cur.t;       // animation start time
    if (from < -1e8 || t < from) return cur;
    const u = ease(k.ease || 'inOutCubic', (t - from) / Math.max(1e-6, k.t - from));
    return { pos: lerp3(cur.pos, next.pos, u), rot: lerp3(cur.rot, next.rot, u), scale: lerp(cur.scale, next.scale, u) };
  }
  return cur;
}

