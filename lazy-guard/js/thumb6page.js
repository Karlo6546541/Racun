// thumbnail, sixth generation: the guard sleeps, the hackers fly. layers: 0 = bank hall, 10 / 11 = the flying hackers and their things (on black / on white), 20 / 21 = guard and stick (on black / on white). P = settings (env JS='window.P={..}')
import { THREE, V, W, H, render, hideAll, GU, POST } from './engine.js'; import { light, useSet, SETS } from './sets.js'; import * as K from './kit2.js';
const { F, C, M4, mul, put, act, pos, lamp, hash, thief } = K, PI = Math.PI, LG = [.42, .42, .42, .42];
const D0 = { cam: [0, 1.60, 1.70], at: [0, 1.47, -1.2], f: 38, by: .10, bz: -.55, sy: .90, sz: .46, ss: 4.4, sr: .20, hd: [.05, .13, .24], lean: .10, sleep: { op: .62, w: .52, bot: .32, sm: .25 },
  hall: { dir: [-.40, .72, .57], sun: ['#fff2e0', .85], sky: ['#6f9cff', .74], gnd: ['#3f5fb0', .60], rim: ['#ffd98a', 1.2], fog: ['#2f4fb0', 9, .03] },
  crew: { dir: [.05, .62, .78], sun: ['#ffe0c2', .80], sky: ['#8fa8ff', .66], gnd: ['#a0508a', .52], rim: ['#ffc23a', .30], fog: ['#2f4fb0', 40, .001] },
  lead: { dir: [-.40, .72, .57], sun: ['#ffeacc', .74], sky: ['#8fb4ff', .74], gnd: ['#6a5fb0', .56], rim: ['#ffd98a', .5], fog: ['#2f4fb0', 40, .001] },
  // flying hackers: model, middle of the head in the picture (1280x720), distance from the camera, turn (+ = head to the left), turn to the side, tilt, face, arms
  fly: [['tA', 182, 330, 2.55, 58, .20, .75, 0, 0, 3], ['tC', 1102, 334, 2.55, -56, -.20, .75, 1, 1, 8], ['tC', 252, 602, 3.2, 116, .15, .70, 2, 1, 13], ['tC', 1034, 606, 3.3, -118, -.15, .70, 0, 0, 22], ['tA', 78, 118, 5.2, 56, 0, .55, 2, 1, 33], ['tA', 1206, 122, 5.2, -54, 0, .55, 1, 0, 39]],
  // money: middle in the picture, distance, three turns
  wads: [[52, 470, 2.4, .5, .9, .3], [1222, 520, 2.4, -.6, .8, -.4], [402, 214, 3.6, 1, .6, .2], [872, 236, 3.6, -.8, 1.1, .6], [120, 684, 2.4, .2, 1.0, .25], [404, 452, 4.0, 2, .5, 1], [880, 462, 4.0, 1.2, 1.4, .4], [312, 160, 5.0, .9, .9, -.3], [968, 176, 5.0, .4, 1.1, .7], [30, 250, 4.6, 1.4, .8, .2], [1252, 262, 4.6, -.4, .9, .5]],
  ws: 1.5, back: .80,
  tint: [{ a: '#2f8fc4', b: '#34304a' }, { a: '#5a66d8', b: '#34304a' }, { a: '#a258d6', b: '#34304a', c: '#d9622a' }, { a: '#2fa58a', b: '#34304a' }, { a: '#d04a6c', b: '#34304a' }, { a: '#d04a6c', b: '#34304a' }] };
const usb = M => { put('usb', M, 1); K.screen('btc6', .078, .046, 1600, (x, w, h) => { x.fillStyle = '#fff'; x.beginPath(); x.roundRect(0, 0, w, h, 90); x.fill(); const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ffb02e'); g.addColorStop(1, '#ff8a00'); x.fillStyle = g; x.beginPath(); x.roundRect(34, 34, w - 68, h - 68, 64); x.fill(); x.fillStyle = '#fff'; x.strokeStyle = '#5a1e00'; x.lineWidth = 96; x.lineJoin = 'round'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '800px Impact'; x.strokeText('$1B', w / 2, h * .56); x.fillText('$1B', w / 2, h * .56) }, mul(M, M4(-.0205, .0315, 0, 0, 1, -PI / 2)), .92) };
const FACES = [{ top: 1.45, bot: -.2, by: -.22, ba: 0, w: .80, sm: -.35, op: 1.75, te: 1.02, to: 1, ps: .62 }, { top: 1.5, bot: -.25, by: -.22, ba: 0, w: 1.05, op: .95, sm: -.45, te: 2, ps: .60 }, { top: 1.4, bot: -.2, by: -.22, ba: 0, w: .55, sm: -.2, op: 1.5, te: 1, to: 1, ps: .55 }];
window.frame = async n => {
  const T0 = 3.1, P = { ...D0, ...(window.P || {}) }, part = n < 10 ? 'hall' : n < 20 ? 'crew' : 'lead'; hideAll(); K.start(T0, T0); GU.T.value = T0; POST.white.value = POST.black.value = 0; POST.ex.value = 1; F.h = { x: {}, s: {}, at: () => 0, u: .5 };
  F.h.x = useSet('hall', { ...K.NIGHT, ...P[part], vig: .10, glow: .35, sat: 1.18, con: .26 }); if (n >= 10) SETS.hall.m.forEach(q => q.on(false)); K.shoot(C(P.cam, P.at, { f: P.f }), 0, 1);
  const G = V(0, P.by + P.sy, P.bz + P.sz);
  if (part === 'hall') { lamp(0, 0, 3.0, -10.6, 6.5, '#ffab1f', 3.2) }
  if (part === 'lead') {
    lamp(0, 0, 1.25, .75, 2.4, '#ffb83a', .80); lamp(1, -1.6, 1.9, 1.2, 2.2, '#ffd9a8', .52);
    const { a } = K.barry({ x: 0, y: P.by, z: P.bz, ry: 0, legs: LG, zz: false }); a.face('sleep').mod(P.sleep); a.noblink = 1; a.lean = P.lean; a.head(...P.hd);
    usb(M4(G.x, G.y, G.z, .06, P.ss, 1.10, P.sr));
    a.hand('R', V(-.27, G.y - .02, G.z + .05), { world: 1, f: [1, .30, .10], n: [0, .2, -.97], cu: .50, st: 1.6 }).hand('L', V(.23, G.y + .15, G.z + .12), { world: 1, f: [-1, -.05, .10], n: [0, -.25, -.97], cu: .45, st: 1.7 })
  }
  if (part === 'crew') {
    lamp(0, 0, 1.4, -1.0, 2.6, '#ff9a2e', .8); lamp(1, 0, 1.6, 2.2, 5.0, '#ffe2c4', .16);
    const cam = V(...P.cam), fw = V(...P.at).sub(cam).normalize(), rt = fw.clone().cross(V(0, 1, 0)).normalize(), up = rt.clone().cross(fw), tn = Math.tan(P.f * PI / 360), at = (sx, sy, d) => cam.clone().addScaledVector(fw, d).addScaledVector(rt, (sx / 640 - 1) * tn * 16 / 9 * d).addScaledVector(up, (1 - sy / 360) * tn * d);
    P.fly.forEach(([k, sx, sy, d, rz, ry, rx, f, arms, ti], i) => {
      const a = thief(ti, k), q = a.s, h = at(sx, sy, d); a.root = mul(M4(h.x, h.y, h.z, 0, 1, 0, rz * PI / 180), M4(0, 0, 0, ry, 1, rx), M4(0, -q.hdC, 0)); if (P.tint[i]) { a.tint = { ...a.tint, ...P.tint[i] } } a.face(FACES[f]); a.noblink = 1; a.head(.12 * (hash(i) - .5), -rx * P.back, .25 * (hash(i + 3) - .5)); if (f !== 1) a.eyes(.25 * (hash(i + 7) - .5), .1 * (hash(i + 8) - .5));
      const u = q.shY + (q.ua + q.fa) * .52, L = arms ? [q.shX + .30, u, .16] : [q.shX + .33, q.shY + .08, .26], R = arms ? [-q.shX - .33, q.shY + .08, .26] : [-q.shX - .28, u, .16];
      a.hand('L', L, { f: [.7, .6, .3], n: [0, -.3, .95], cu: .05 }).hand('R', R, { f: [-.7, .6, .3], n: [0, -.3, .95], cu: .05 }); a.foot('L', [.26, .10, -.10], .7, .3).foot('R', [-.24, .20, -.26], .9, -.3) });
    P.wads.forEach(([sx, sy, d, ry, rx, rz], i) => { const h = at(sx, sy, d); put('wad', M4(h.x, h.y, h.z, ry, P.ws, rx, rz), i) });
  }
  if (n >= 10) { const g = n % 10 ? '#ffffff' : '#000000'; K.screen('bg6' + g, 60, 60, 16, (x, w, h) => { x.fillStyle = g; x.fillRect(0, 0, w, h) }, M4(0, 1.1, part === 'crew' ? -6.5 : P.bz - 1.1), 1) }
  K.end(); render([[V(0, 1.2, -1.0), 3.0], [V(0, 1.5, -5), 9]]); K.base2(); return K.OUT
}; window.ready = 1;
