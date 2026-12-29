// shortpage.js: the looping upright Short (1080 x 1920, 30 fps). scenes of the film, new cameras; the last picture runs into the first one. frame(n)
import { THREE, V, cv, W, H, render, hideAll, GU, POST, lerp, clamp, ss, s5 } from './engine.js'; import { useSet } from './sets.js';
import * as K from './kit2.js'; import bj, { barryS, EVE } from './b_j.js'; import bk from './b_k.js';
const { F, C, M4, start, end, shoot, base2, ctx2: X, OUT, NIGHT, CHX, CHY, CHZ, put, rope, plate, hall, lamp } = K, PI = Math.PI;
const Q = new URLSearchParams(location.search), D = await (await fetch('data/short/words.json')).json(), FPS = 30, END = D.T, LN = Object.fromEntries(D.L.map(l => [l.id, l]));
export const at = s => { if (typeof s === 'number') return s; const m = /^([a-z]\d+)(?:@(\d+)|(>))?([+-]?[\d.]+)?$/.exec(s); if (!m || !LN[m[1]]) throw Error('time? ' + s); const l = LN[m[1]]; if (m[2] && !l.w[+m[2]]) throw Error('word? ' + s); return (m[2] !== undefined ? l.w[+m[2]][1] - .05 : m[3] ? l.e : l.t - .10) + (m[4] ? +m[4] : 0) };
const FS = {}, take = (a, set, cam, fn, o = {}) => FS[a] = { set, cam, fn, ...o }; bj(take, at); bk(take, at);
const N6 = FS.k1.set[1], LATE = FS.j9.set[1];
// the chair on the billion: first and last scene are one scene, seen on both sides of the cut
const bed = (t, T, o = {}) => { hall({ ch: false, ropes: false, stick: 'fishstick' }); const { a } = barryS({ zs: .9, stick: false }); a.mod({ sm: .9 }); put('usb', M4(CHX + .232, .236, CHZ + .232, .42, 1.5)); const P = V(1.475, .247, -3.255); rope(V(1.372, .262, -3.375), P.clone().add(V(-.055, .006, 0)), '#fff6e0', .28); plate('tag9', .176, .058, '$1,000,000,000', '#fff6e0', '#e2261c', { px: 512, bd: '#e2261c' }).put(M4(P.x - .02, .278, P.z + .055, .22, 1.0, -.30)); lamp(3, 1.5, .8, -2.7, 1.5, '#ffe2a8', 1.1) };
const P0 = [[1.62, 1.13, -2.10], [1.378, .235, -3.25], 25.5], P1 = [[1.36, 1.42, -.98], [1.06, 1.12, -3.42], 46], P2 = [[.96, 1.50, -1.55], [1.02, 1.52, -3.45], 40];
const mixC = (a, b, k) => ({ p: a[0].map((x, i) => lerp(x, b[0][i], k)), a: a[1].map((x, i) => lerp(x, b[1][i], k)), f: lerp(a[2], b[2], k), e: 'lin', r: 0 });
// [start, film shot or function, options: cam = upright camera, o = seconds into the film shot, sc/sR = shadow box]
const L = [
  [0, bed, { set: ['hall', LATE], cam: (t, d) => mixC(P0, P1, s5(.55, at('s2@5'), t)) }],
  ['s3', bed, { set: ['hall', LATE], cam: C(P2[0], P2[1], { q: [.97, 1.51, -1.75], f: 40 }) }],
  ['j1', 'j1'], ['j1@5', 'j1@5'], ['j3', 'j3'], ['j3@7', 'j3@7', { o: .35 }], ['j4', 'j4'], ['j4>-.12', 'j4>-.12'],
  ['j5', 'j5'], ['j5@6', 'j5@6'], ['j5@11', 'j5@11'], ['j6', 'j6', { o: .15 }], ['j6@4', 'j6>-.1', { o: .2 }], ['j7', 'j7'], ['j7>-.06', 'j7>-.06'], ['j8', 'j8'],
  ['k1', 'k1'], ['k1@6', 'k1@4'], ['k2', 'k2'], ['k2@3', 'k2@5'], ['k2@6', 'k2@8'], ['k3', 'k3'], ['k3@2', 'k3@2'],
  ['k5', 'k5', { o: .75 }], ['k5@2', 'k5@6'], ['k6', 'k6'], ['k6>-.05', 'k6>-.1'], ['k7', 'k7'], ['k7>-.05', 'k7>-.05'], ['k8', 'k8'], ['k8@4', 'k8@4'], ['k9', 'k9@10'], ['k9>-.05', 'k9>-.05'],
  ['z1', bed, { set: ['hall', LATE], loop: 1, cam: C([.90, 1.50, -1.62], [1.02, 1.50, -3.45], { q: [.93, 1.51, -1.85], f: 40 }) }],
  ['z2', bed, { set: ['hall', LATE], loop: 1, cam: (t, d) => mixC(P1, P0, s5(0, d, t)) }]
];
const CAM = {
  'j1@5': C([1.62, .40, -2.62], [1.245, .225, -3.32], { q: [1.55, .39, -2.72], f: 40 }),
  j3: C([-1.10, 1.92, -2.00], [.36, 1.27, -3.86], { q: [-.92, 1.84, -2.22], f: 64 }),
  j4: C([1.74, .52, -2.60], [1.255, .235, -3.26], { q: [1.68, .48, -2.70], f: 38 }),
  j5: C([-.22, 1.72, -.85], [.41, 1.33, -3.9], { q: [-.16, 1.70, -1.10], f: 60 }),
  j7: C([1.10, 1.38, -.75], [1.43, 1.17, -3.3], { q: [1.11, 1.38, -.95], f: 60 }),
  'j7>-.06': C([-.92, 1.84, -2.42], [.04, 1.43, -4.0], { q: [-.86, 1.80, -2.56], f: 54 }), j8: C([-.86, 1.80, -2.56], [.04, 1.43, -4.0], { q: [-.80, 1.77, -2.68], f: 54 }),
  k1: C([.42, .95, 7.5], [.02, 1.02, 11.6], { q: [.30, .95, 8.2], f: 42 }),
  'k1@4': C([-.30, 1.35, 4.3], [.0, 1.12, 0], { q: [-.16, 1.33, 4.0], f: 56 }),
  k2: C([5.1, 2.40, 3.7], [2.75, 1.42, -.9], { q: [4.8, 2.35, 3.4], f: 60 }), 'k2@5': C([-5.0, 1.30, -4.5], [-7.95, 1.32, -1.60], { q: [-5.10, 1.30, -4.40], f: 74 }),
  k5: C([-2.9, 1.7, 15.8], [1.55, .75, 9.3], { q: [-2.6, 1.65, 15.4], b: [1.0, .75, 9.3], f: 50 }),
  k6: C([-.12, 1.86, 4.5], [.02, 1.16, 0], { q: [-.08, 1.82, 4.0], f: 46 }),
  k7: C([.14, 1.92, .92], [.0, 1.37, .06], { q: [.08, 1.80, .74], f: 48 }),
  'k9@10': C([-1.75, 1.78, 2.35], [.06, 1.18, -.7], { q: [-1.55, 1.74, 2.0], f: 56 }),
  'k9>-.05': C([-.04, 1.96, -.02], [-.105, 1.15, -.48], { q: [-.07, 1.92, -.06], f: 64 })
};   // upright cameras of the film shots; without one the film camera is opened up
const wide = c => { const k = x => 2 * Math.atan(Math.tan(x * PI / 360) * 1.62) * 180 / PI; return { ...c, f: Math.min(k(c.f), 74), g: c.g && Math.min(k(c.g), 74) } };
const SH = L.map(([a, f, o = {}]) => { const s = typeof f === 'string' ? FS[f] : { fn: f }; if (!s) throw Error('no shot ' + f); return { ...s, ...o, key: typeof f === 'string' ? f : '', a, t0: Math.max(0, at(a)), cam: o.cam || CAM[f] || wide(s.cam) } });
SH.forEach((s, i) => { s.t1 = i < SH.length - 1 ? SH[i + 1].t0 : END; s.d = s.t1 - s.t0; if (s.d < .3) console.error('SHORT SHOT ' + s.a + ' ' + s.d.toFixed(2)) });
const find = T => { let i = SH.length - 1; while (i > 0 && SH[i].t0 > T + 1e-6) i--; return SH[i] };
const SC = { hall: [[0, 1, -1], 17], police: [[0, 1, 4], 26], island: [[0, 1, 0], 34], idea: [[0, 1, 0], 16], desk: [[0, 1, 0], 7] };
function pic(s, T) {
  const t = T - s.t0 + (s.o || 0), TT = 100 + (s.loop ? T - END : T), d = s.d + (s.o || 0); hideAll(); start(TT, t); GU.T.value = TT; POST.white.value = POST.black.value = 0; POST.ex.value = 1; const st = Array.isArray(s.set) ? s.set : [s.set], x = useSet(st[0], typeof st[1] === 'function' ? st[1](t, d) : st[1]), h = { x, s, at: q => { const m = /^(j5|j1|k6|k9)/.exec(q); return at(q) - s.t0 }, u: clamp(t / d) }; F.h = h;
  const cam = () => shoot(typeof s.cam === 'function' ? s.cam(t, d) : s.cam, t, d); cam(); s.fn(t, d, h); cam(); end(); const e = F.cp, a = F.ca, r = clamp(e.distanceTo(a) * .75, 1.2, 12); render([[a.clone().lerp(e, .15), r], [V(...(s.sc || SC[st[0]]?.[0] || [0, 1, -2])), s.sR || SC[st[0]]?.[1] || 14]])
}
// ---- captions: one to three words, above the buttons of the app
const YL = '#ffd23f', RD = /^(steal|stolen|robbed|furious|wobbles|beeping|police)$/, GR = /^(perfectly|quiet|asleep)$/, PH = [['one billion dollars', '$1 BILLION'], ['four seconds', '4 SECONDS'], ['fish sticks', 'FISH STICKS'], ['fish stick', 'FISH STICK'], ['the ghost', 'THE GHOST'], ['the same size', 'SAME SIZE'], ['the same weight', 'SAME WEIGHT'], ['the best thief', 'THE BEST THIEF'], ['the richest crook', 'THE RICHEST CROOK'], ['in the world', 'IN THE WORLD', 1], ['to guard it', 'TO GUARD IT', 1], ['his grandmother', 'HIS GRANDMOTHER', 1], ['and flat', 'AND FLAT'], ['small', 'SMALL']].map(([a, b, c]) => [a.split(' '), b, c]), norm = w => w.toLowerCase().replace(/[.,?!:;]/g, '');
const CP = []; for (const l of D.L) { const w = l.w; let i = 0; const hit = i => PH.find(([a]) => a.every((x, k) => w[i + k] && norm(w[i + k][0]) === x)), add = (s, a, b, c) => CP.push({ s, t0: w[a][1] - .04, t1: w[b][2], c }); while (i < w.length) { const p = hit(i); if (p) { add(p[1], i, i + p[0].length - 1, p[2] ? '#ffffff' : YL); i += p[0].length; continue } let j = i, s = w[i][0]; if (!/[.,?!]$/.test(s) && i + 1 < w.length && !hit(i + 1) && (s + ' ' + w[i + 1][0]).length <= 13) { j++; s += ' ' + w[j][0] } const q = s.split(' ').map(norm); add(s.replace(/[.,]+$/, '').toUpperCase(), i, j, q.some(x => RD.test(x)) ? '#ff5a3c' : q.some(x => GR.test(x)) ? '#59e36b' : '#ffffff'); i = j + 1 } }
CP.forEach((c, i) => { const n = CP[i + 1]; c.t1 = n && n.t0 - c.t1 < .30 ? n.t0 : c.t1 + .18; c.t0 = Math.max(0, c.t0) });
const U = W / 1080;
function caption(c, T) { const u = T - c.t0, k = c.t0 < .02 ? 1 : u < .07 ? lerp(.80, 1.10, u / .07) : u < .15 ? lerp(1.10, 1, (u - .07) / .08) : 1, f = 146 * U; X.save(); X.translate(W / 2, H * .705); X.scale(k, k); X.font = `${f}px Impact`; const m = X.measureText(c.s).width; if (m > W * .84) X.scale(W * .84 / m, W * .84 / m); X.textAlign = 'center'; X.textBaseline = 'middle'; X.lineJoin = 'round'; X.strokeStyle = '#0b0814'; X.lineWidth = f * .24; X.strokeText(c.s, 0, f * .035 + 5 * U); X.lineWidth = f * .20; X.strokeText(c.s, 0, f * .035); X.fillStyle = c.c; X.fillText(c.s, 0, f * .035); X.restore() }
export function frame(n) { const T = (n % Math.round(END * FPS)) / FPS; pic(find(T), T); base2(); const c = CP.find(c => T >= c.t0 && T < c.t1); if (c && !Q.get('nocap')) caption(c, T); return OUT }
window.frame = async n => frame(n); window.N = Math.round(END * FPS); window.LIST = () => JSON.stringify(SH.map(s => [s.a, s.key, +s.t0.toFixed(3), +s.d.toFixed(3), s.o || 0, Array.isArray(s.set) ? s.set[0] : s.set])); window.ready = 1;
