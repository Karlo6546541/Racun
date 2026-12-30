// thumbnail, fourth generation, in layers (put together by thumb4.py). 100 = bank hall, 110/111 = the hackers on black/white, 120/121 = guard, stick, thief on black/white, 200.. = faces of the thief
import { THREE, V, W, H, render, hideAll, GU, POST } from './engine.js'; import { light, useSet } from './sets.js'; import * as K from './kit2.js';
const { F, C, M4, mul, put, hall, barry, DAY, act, pos, lamp, hash, thief } = K, PI = Math.PI, LG = [.40, .42, .42, .42];
const BASE = { ...DAY, dir: [-.42, .60, .62], sun: ['#fff2dc', .98], sky: ['#d9d4f4', .70], gnd: ['#e0a070', .55], rim: ['#ffffff', 1.15], fog: ['#ffffff', 60, .0], vig: 0, glow: 0, sat: 1.18, con: .26 };
const CAM = C([0, 1.40, 4.2], [0, 1.27, 0], { f: 15.8 });
const usb = M => { put('usb', M, 1); K.paper('btc4', .078, .046, 1600, (x, w, h) => { x.fillStyle = '#fff'; x.beginPath(); x.roundRect(0, 0, w, h, 90); x.fill(); const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ffb02e'); g.addColorStop(1, '#ff8a00'); x.fillStyle = g; x.beginPath(); x.roundRect(34, 34, w - 68, h - 68, 64); x.fill(); x.fillStyle = '#fff'; x.strokeStyle = '#8a3b00'; x.lineWidth = 44; x.lineJoin = 'round'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `${h * .80}px Impact`; x.strokeText('$1B', w / 2, h * .535); x.fillText('$1B', w / 2, h * .535) }, mul(M, M4(-.026, .0283, 0, 0, 1, -PI / 2))) };
const FC = [ // faces of the hacker
  { top: 1.60, bot: -.3, tl: -.12, by: .20, ba: .42, w: .85, op: .60, sm: -.45, te: 1.02, ps: .62, bl: .9 },
  { top: 1.60, bot: -.3, tl: 0, by: .30, ba: .55, w: 1.0, op: .55, sm: -.75, te: 1.02, ps: .50, bl: .9 },
  { top: 1.60, bot: -.3, tl: 0, by: .26, ba: .45, w: .95, op: .62, sm: .25, te: 1.02, ps: .75, bl: .9 },
  { top: 1.60, bot: -.3, tl: 0, by: .30, ba: .40, w: .36, op: .34, sm: 0, te: 0, ps: .60, bl: .9 },
  { top: 1.30, bot: -.2, tl: -.25, by: .16, ba: .50, w: 1.05, op: .62, sm: -.6, te: 1.02, ps: .85, bl: .9 },
  { top: 1.60, bot: -.3, tl: 0, by: .02, ba: .55, w: 1.15, op: .70, sm: -.3, te: 1.02, ps: .68, bl: .9 }
];
function leads(o = {}) {
  const { a } = barry({ x: -.52, y: 0, z: 0, ry: .22, legs: LG, roll: .03, zz: false }); a.face('sleep').mod({ op: .95, w: .72, bot: .32, sm: .5 }); a.noblink = 1; a.head(.06, .10, .16);
  const M = M4(.00, .915, .68, .14, 4.0, .95, .14); usb(M);
  a.hand('R', V(-.36, .80, .74), { world: 1, f: [1, .10, .05], n: [0, .9, -.4], cu: .45, st: 1.6 }).hand('L', V(.112, 1.140, .725), { world: 1, f: [-.10, -.66, .74], n: [0, -.74, -.66], cu: .26, st: 1.8 });
  const t = act('hack', 0, { skin: '#f7c9a2', a: '#7a3fd0', b: '#2a2450', c: '#1b1733' }); t.root = M4(.62, -.17, .14, -.24, 1.16); t.noblink = 1; t.face('fear').mod(FC[o.f ?? 5]); t.head(o.yaw ?? .10, o.pitch ?? -.06, o.roll ?? .12); t.eyes(...(o.e || [0, 0])); K.shh(t, 'L');
  t.hand('R', V(.43, 1.06, .78), { world: 1, f: [-1, -.10, .05], n: [.05, -.58, -.81], cu: .28, st: 1.5 }); return { a, t }
}
const TN = [{ skin: '#ee5a34', a: '#d0282a', b: '#7c1220', c: '#8e1a22' }, { skin: '#e24c30', a: '#bb2028', b: '#6c0f1c', c: '#7c1220' }, { skin: '#f46a3c', a: '#dc3430', b: '#8a1624', c: '#a02228' }];
function crowd() {
  let i = 0; const R = [[-.80, 5, .62, .13], [-1.80, 6, .62, .26], [-3.0, 8, .62, .42], [-4.4, 10, .62, .58]];
  R.forEach(([z, n, dx, y], r) => { for (let c = 0; c < n; c++) { const x = (c - (n - 1) / 2) * dx + (r % 2 ? .1 : 0) + .10 * (hash(i + 3) - .5), q = thief(300 + i * 7); { const m = TN[Math.floor(hash(i * 3.3) * 3)], L = (a, k) => '#' + new THREE.Color(a).lerp(new THREE.Color('#ffa21f'), k).getHexString(), k = [0, .22, .45, .66][r]; q.tint = { skin: L(m.skin, k), a: L(m.a, k), b: L(m.b, k * .75), c: L(m.c, k) } } q.at(x, z + .2 * (hash(i + 7) - .5), -x * .22, y + .05 * (hash(i + 5) - .5)); q.noblink = 1; q.face(['shock', 'grin', 'fear', 'grin', 'oh', 'happy'][Math.floor(hash(i * 1.7 + .4) * 6)]).mod({ by: -.10, top: 1.45, bot: -.15, tl: -.1, bl: 0 }); q.look(V(0, .95, .7), .8); i++ } })
}
window.frame = async n => {
  const T0 = 3.1; hideAll(); K.start(T0, T0); GU.T.value = T0; POST.white.value = POST.black.value = 0; POST.ex.value = 1; F.h = { x: {}, s: {}, at: () => 0, u: .5 };
  if (n === 100) { const x = useSet('hall', { ...K.NIGHT, dir: [-.4, .7, .6], sun: ['#fff0d0', 1.0], sky: ['#ffe0b0', .9], gnd: ['#ffb060', .8], rim: ['#ffffff', .4], fog: ['#ffd070', 60, 0], vig: 0, glow: .3, sat: 1.1, con: .2 }); F.h.x = x; hall({ ch: false, stick: null, pillow: false, ropes: false }); K.shoot(C([.40, 2.25, -2.3], [.40, 2.10, -7], { f: 38 }), 0, 1); K.end(); render([[V(1, .9, -4), 5], [V(0, 1, -2), 14]]); K.base2(); return K.OUT }
  light(n % 10 === 2 && n < 120 ? { ...BASE, fog: ['#ffc428', 5.2, .13] } : BASE); for (let i = 0; i < 4; i++) lamp(i, 0, -50, 0, 1, '#000000', 0);
  const g = n >= 200 ? '#ffc414' : n % 10 === 2 ? '#ffc428' : n % 10 ? '#ffffff' : '#000000'; K.screen('bg4' + g, 60, 60, 16, (x, w, h) => { x.fillStyle = g; x.fillRect(0, 0, w, h) }, M4(0, 1.1, -12), 1);
  K.shoot(CAM, 0, 1); if (n >= 200) leads({ f: n - 200 }); else if (n >= 120) leads(); else crowd(); K.end(); render([[V(0, .9, 0), 2.6], [V(0, 1, -2), 8]]); K.base2(); return K.OUT
}; window.ready = 1;
