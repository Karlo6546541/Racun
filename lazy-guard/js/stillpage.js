// stills: small pictures that are painted into screens (img/*.jpg) and the thumbnail. frame(n) = STILLS[n]
import { THREE, V, cv, W, H, render, hideAll, GU, POST, clamp } from './engine.js'; import { useSet } from './sets.js'; import * as K from './kit2.js';
const { F, C, M4, mul, put, hall, barry, NIGHT } = K, L = [.40, .42, .42, .42];
const ST = [
  { set: ['hall', { ...NIGHT, vig: .1 }], cam: C([-1.55, 1.95, -.6], [.55, 1.22, -3.75], { f: 44 }), fn: t => { hall({ ch: false, ropes: false }); barry({ legs: L, roll: .03 }) } }
];
window.frame = async n => { const s = ST[n], T = 3.1; hideAll(); K.start(T, T); GU.T.value = T; POST.white.value = POST.black.value = 0; POST.ex.value = 1; const x = useSet(s.set[0], s.set[1]); F.h = { x, s, at: () => 0, u: .5 }; K.shoot(s.cam, 0, 1); s.fn(T); K.end(); const e = F.cp, a = F.ca; render([[a.clone().lerp(e, .15), clamp(e.distanceTo(a) * .75, 1.2, 12)], [V(0, 1, -1), 17]]); K.base2(); s.over && s.over(K.ctx2); return K.OUT }; window.ready = 1;
