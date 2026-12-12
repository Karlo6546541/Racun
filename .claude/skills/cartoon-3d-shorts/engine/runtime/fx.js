// Deterministic particle effects. Each effect is a burst at time t, position pos.
// types: dust, smoke, debris, leaves, sparks, money, splash, explosion, muzzle
import * as THREE from 'three';
import { rng } from './util.js';

const PRESETS = {
  dust:      { puffs: 12, color: '#c8a77a', life: 1.3, speed: 2.0, size: 0.3, grow: 1.8, rise: 0.4, opacity: 0.55 },
  smoke:     { puffs: 18, color: '#6d6d70', life: 3.2, speed: 0.8, size: 0.6, grow: 3.2, rise: 1.6 },
  explosion: { puffs: 22, color: '#ffb347', life: 1.4, speed: 5, size: 0.9, grow: 3.0, rise: 1.0, hot: true, chunks: 30, chunkColor: '#3a2a1e' },
  debris:    { chunks: 40, chunkColor: '#5a4030', life: 1.8, speed: 6 },
  leaves:    { chunks: 50, chunkColor: '#6fae2e', life: 3.0, speed: 2.5, flutter: true, flat: true },
  money:     { chunks: 40, chunkColor: '#5fbf5a', life: 3.0, speed: 2.5, flutter: true, flat: true, big: true },
  sparks:    { chunks: 40, chunkColor: '#ffd36a', life: 0.6, speed: 9, glow: true },
  splash:    { chunks: 50, chunkColor: '#9fc3e0', life: 1.0, speed: 4, glow: false },
  muzzle:    { puffs: 4, color: '#fff2b0', life: 0.12, speed: 0.5, size: 0.35, grow: 1.5, rise: 0, hot: true },
};

export class FX {
  constructor(scene, list) {
    this.items = list.map((f, i) => this.build(scene, f, i));
  }
  build(scene, f, i) {
    const P = Object.assign({}, PRESETS[f.type] || PRESETS.dust, f);
    const r = rng(1000 + i * 77), g = new THREE.Group(); g.position.set(...(f.pos || [0, 0, 0])); scene.add(g);
    const item = { f, P, g, puffs: [], chunks: null, dirs: [] };
    const sc = f.scale || 1;
    for (let k = 0; k < (P.puffs || 0); k++) {
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(P.size * sc, 2), new THREE.MeshStandardMaterial({ color: P.color, roughness: 1, transparent: true, depthWrite: false,
        emissive: P.hot ? new THREE.Color(P.color) : new THREE.Color(0), emissiveIntensity: P.hot ? 2.5 : 0 }));
      const a = r() * Math.PI * 2, e = r() * 0.8;
      item.puffs.push({ m, v: new THREE.Vector3(Math.cos(a) * Math.cos(e), Math.sin(e) * 0.6 + 0.2, Math.sin(a) * Math.cos(e)).multiplyScalar(P.speed * sc * (0.5 + r())), d: r() * 0.15 });
      g.add(m);
    }
    const n = P.chunks || 0;
    if (n) {
      const geo = P.flat ? new THREE.PlaneGeometry(P.big ? 0.32 : 0.16, P.big ? 0.16 : 0.12) : new THREE.BoxGeometry(0.12, 0.08, 0.1);
      const mat = new THREE.MeshStandardMaterial({ color: P.chunkColor, side: THREE.DoubleSide, roughness: 0.8,
        emissive: P.glow ? new THREE.Color(P.chunkColor) : new THREE.Color(0), emissiveIntensity: P.glow ? 4 : 0 });
      const im = new THREE.InstancedMesh(geo, mat, n); im.castShadow = !P.glow; im.frustumCulled = false;
      for (let k = 0; k < n; k++) {
        const a = r() * Math.PI * 2, up = 0.4 + r();
        item.dirs.push({ v: new THREE.Vector3(Math.cos(a), up, Math.sin(a)).normalize().multiplyScalar(P.speed * sc * (0.4 + r())), spin: new THREE.Vector3(r() * 9, r() * 9, r() * 9), s: 0.6 + r() * 0.9, ph: r() * 6 });
      }
      item.chunks = im; g.add(im);
    }
    if (P.hot) { item.light = new THREE.PointLight(new THREE.Color(P.color), 0, 20 * sc, 2); g.add(item.light); }
    g.visible = false;
    return item;
  }
  update(t) {
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
    for (const it of this.items) {
      const dt = t - it.f.t, P = it.P;
      if (dt < 0 || dt > P.life * 1.2) { it.g.visible = false; continue; }
      it.g.visible = true;
      const k = dt / P.life;
      for (const pf of it.puffs) {
        const d = Math.max(0, dt - pf.d), drag = (1 - Math.exp(-d * 2.5)) / 2.5;
        pf.m.position.set(pf.v.x * drag, pf.v.y * drag + P.rise * d, pf.v.z * drag);
        pf.m.scale.setScalar(0.3 + P.grow * Math.sqrt(Math.min(1, d / P.life)));
        pf.m.material.opacity = Math.max(0, 1 - d / P.life) * (P.opacity ?? 0.85);
        if (P.hot) pf.m.material.emissiveIntensity = 2.5 * Math.max(0, 1 - d / (P.life * 0.4));
      }
      if (it.chunks) {
        it.dirs.forEach((c, i) => {
          if (P.flutter) {
            const fall = Math.min(dt, 0.5);
            p.set(c.v.x * dt * 0.6 + Math.sin(dt * 3 + c.ph) * 0.4, c.v.y * fall - Math.max(0, dt - 0.5) * 0.9 + 0.5, c.v.z * dt * 0.6 + Math.cos(dt * 2.6 + c.ph) * 0.4);
          } else p.set(c.v.x * dt, c.v.y * dt - 4.9 * dt * dt, c.v.z * dt);
          if (!P.flutter && p.y < -(it.f.pos || [0, 0, 0])[1]) p.y = -(it.f.pos || [0, 0, 0])[1];
          e.set(c.spin.x * dt, c.spin.y * dt, c.spin.z * dt); q.setFromEuler(e);
          const fade = P.glow ? Math.max(0, 1 - k) : 1;
          s.setScalar(c.s * fade);
          M.compose(p, q, s); it.chunks.setMatrixAt(i, M);
        });
        it.chunks.instanceMatrix.needsUpdate = true;
      }
      if (it.light) it.light.intensity = 60 * Math.max(0, 1 - dt / (P.life * 0.5));
    }
  }
}
