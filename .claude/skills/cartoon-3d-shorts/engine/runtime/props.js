// Procedural prop library: stylised, chunky, slightly irregular shapes (the
// "toy diorama" look of the reference shorts). Every prop is built from primitives
// so a scene needs no external assets.
import * as THREE from 'three';
import { rng, fbm } from './util.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color: new THREE.Color(color), roughness: o.roughness ?? 0.8, metalness: o.metalness ?? 0,
  emissive: o.emissive ? new THREE.Color(o.emissive) : new THREE.Color(0), emissiveIntensity: o.emissiveIntensity ?? 1, flatShading: !!o.flat,
  transparent: o.opacity != null && o.opacity < 1, opacity: o.opacity ?? 1, map: o.map || null });

function mesh(geo, mat, cast = true) { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; return m; }

// wobble vertices so primitives look hand-sculpted
function lumpy(geo, amt, seed, freq = 1.3) {
  geo.deleteAttribute('normal'); geo = mergeVertices(geo);
  const p = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = fbm(v.x * freq + seed, v.z * freq + v.y * freq, 3, seed) - 0.5;
    v.addScaledVector(v.clone().normalize(), n * amt);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}

function barkTexture(color) {
  return canvasTex(256, 512, (g, w, h) => {
    g.fillStyle = color; g.fillRect(0, 0, w, h);
    const r = rng(7);
    for (let i = 0; i < 70; i++) {
      const x = r() * w; g.strokeStyle = `rgba(0,0,0,${0.15 + r() * 0.25})`; g.lineWidth = 2 + r() * 6;
      g.beginPath(); g.moveTo(x, 0);
      for (let y = 0; y <= h; y += 32) g.lineTo(x + Math.sin(y * 0.03 + i) * 6, y);
      g.stroke();
      g.strokeStyle = `rgba(255,240,210,${0.06 + r() * 0.1})`; g.lineWidth = 1 + r() * 2; g.beginPath(); g.moveTo(x + 4, 0); g.lineTo(x + 6, h); g.stroke();
    }
  }, [2, 1]);
}

const BUILDERS = {
  box: p => mesh(new THREE.BoxGeometry(...(p.size || [1, 1, 1])), std(p.color || '#cccccc', p)),
  sphere: p => mesh(new THREE.SphereGeometry(p.radius || 0.5, 32, 16), std(p.color || '#cccccc', p)),
  cylinder: p => mesh(new THREE.CylinderGeometry(p.radiusTop ?? p.radius ?? 0.5, p.radiusBottom ?? p.radius ?? 0.5, p.height || 1, 24), std(p.color || '#cccccc', p)),
  cone: p => mesh(new THREE.ConeGeometry(p.radius || 0.5, p.height || 1, p.sides || 24), std(p.color || '#cccccc', p)),

  tree(p) {
    const g = new THREE.Group(), r = rng(p.seed || 1);
    const h = p.height || 6, tr = p.trunk || 0.45;
    const trunk = mesh(lumpy(new THREE.CylinderGeometry(tr * 0.65, tr, h * 0.62, 14, 8), 0.12, 2), std('#ffffff', { map: barkTexture(p.trunkColor || '#7a5536') }));
    trunk.position.y = h * 0.31; g.add(trunk);
    // a few branches
    for (let i = 0; i < 4; i++) {
      const b = mesh(new THREE.CylinderGeometry(tr * 0.12, tr * 0.28, h * 0.35, 8), std(p.trunkColor || '#6b4a2f'));
      const a = r() * Math.PI * 2; b.position.set(Math.cos(a) * tr * 0.6, h * (0.5 + r() * 0.15), Math.sin(a) * tr * 0.6);
      b.rotation.set(Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9); g.add(b);
    }
    const leaf = std(p.color || '#5f9e2f', { roughness: 0.9 });
    const leaf2 = std(p.color2 || '#86c23d', { roughness: 0.9 });
    const n = p.clusters || 24;
    for (let i = 0; i < n; i++) {
      const s = h * (0.11 + r() * 0.08);
      const c = mesh(lumpy(new THREE.IcosahedronGeometry(s, 3), s * 0.5, i * 3.1, 2.2 / s), i % 3 ? leaf : leaf2);
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * h * 0.36, y = h * (0.62 + r() * 0.36);
      c.position.set(Math.cos(a) * d, y, Math.sin(a) * d);
      g.add(c);
    }
    return g;
  },

  deadtree(p) { // shattered trunk (war landscapes)
    const g = new THREE.Group(), h = p.height || 6, tr = p.trunk || 0.7;
    const geo = lumpy(new THREE.CylinderGeometry(tr * 0.7, tr * 1.15, h, 18, 12, true), 0.18, 4, 2.5);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) if (pos.getY(i) > h / 2 - 0.01) pos.setY(i, h / 2 + Math.sin(i * 2.3) * 0.35 + Math.cos(i * 5.1) * 0.25);
    geo.computeVertexNormals();
    const t = mesh(geo, std('#ffffff', { map: barkTexture(p.color || '#b08a5a') }));
    t.material.side = THREE.DoubleSide; t.position.y = h / 2; g.add(t);
    return g;
  },

  pine(p) {
    const g = new THREE.Group(), h = p.height || 7;
    const t = mesh(new THREE.CylinderGeometry(0.15, 0.3, h * 0.4, 8), std('#5a3c25')); t.position.y = h * 0.2; g.add(t);
    for (let i = 0; i < 4; i++) { const c = mesh(lumpy(new THREE.ConeGeometry(h * (0.32 - i * 0.06), h * 0.35, 10, 3), 0.15, i), std(p.color || '#2f6b35')); c.position.y = h * (0.35 + i * 0.16); g.add(c); }
    return g;
  },

  bush: p => mesh(lumpy(new THREE.IcosahedronGeometry(p.radius || 0.8, 3), (p.radius || 0.8) * 0.4, p.seed || 2, 2), std(p.color || '#4f8f2a')),
  rock: p => mesh(lumpy(new THREE.IcosahedronGeometry(p.radius || 0.6, 2), (p.radius || 0.6) * 0.6, p.seed || 5, 1.5), std(p.color || '#8a8580', { flat: true })),

  road(p) {
    const L = p.length || 200, W = p.width || 7;
    const tex = canvasTex(256, 1024, (g, w, h) => {
      g.fillStyle = p.color || '#4a4c50'; g.fillRect(0, 0, w, h);
      const r = rng(3); for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(${r() > 0.5 ? 255 : 0},${r() > 0.5 ? 255 : 0},${r() > 0.5 ? 255 : 0},0.05)`; g.fillRect(r() * w, r() * h, 2, 2); }
      g.fillStyle = '#f2f2f2'; g.fillRect(8, 0, 8, h); g.fillRect(w - 16, 0, 8, h);
      g.fillStyle = p.lineColor || '#f5c023'; if (p.double !== false) { g.fillRect(w / 2 - 10, 0, 6, h); g.fillRect(w / 2 + 4, 0, 6, h); } else for (let y = 0; y < h; y += 128) g.fillRect(w / 2 - 4, y, 8, 64);
    }, [1, L / 14]);
    const m = mesh(new THREE.PlaneGeometry(W, L), std('#ffffff', { map: tex, roughness: 0.85 }), false);
    m.rotation.x = -Math.PI / 2; m.position.y = 0.02;
    const g = new THREE.Group(); g.add(m); return g;
  },

  building(p) {
    const [w, h, d] = p.size || [8, 12, 8];
    const col = p.color || '#b5523b';
    const tex = canvasTex(256, 512, (g, W, H) => {
      g.fillStyle = col; g.fillRect(0, 0, W, H);
      g.fillStyle = 'rgba(0,0,0,0.08)'; for (let y = 0; y < H; y += 8) g.fillRect(0, y, W, 1);
      const cols = 4, rows = 8;
      for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
        const x = W * (i + 0.2) / cols, y = H * (j + 0.2) / rows;
        g.fillStyle = '#efe6d2'; g.fillRect(x - 4, y - 4, W / cols * 0.6 + 8, H / rows * 0.55 + 8);
        g.fillStyle = (i * 7 + j * 3) % 5 === 0 ? (p.lit ? '#ffd27a' : '#9cc4e4') : '#3d5a78'; g.fillRect(x, y, W / cols * 0.6, H / rows * 0.55);
      }
    }, [Math.max(1, Math.round(w / 6)), Math.max(1, Math.round(h / 12))]);
    const g = new THREE.Group();
    const b = mesh(new THREE.BoxGeometry(w, h, d), std('#ffffff', { map: tex })); b.position.y = h / 2; g.add(b);
    const roof = mesh(new THREE.BoxGeometry(w + 0.4, 0.5, d + 0.4), std(p.trim || '#e8e1d0')); roof.position.y = h + 0.25; g.add(roof);
    if (p.lit) { b.material.emissive = new THREE.Color('#ffffff'); b.material.emissiveMap = tex; b.material.emissiveIntensity = 0.35; }
    return g;
  },

  house(p) {
    const [w, h, d] = p.size || [5, 3, 5];
    const g = new THREE.Group();
    const b = mesh(new THREE.BoxGeometry(w, h, d), std(p.color || '#e9dcc3')); b.position.y = h / 2; g.add(b);
    const roof = mesh(new THREE.CylinderGeometry(0.01, w * 0.75, h * 0.8, 4, 1), std(p.roof || '#a33a2c')); roof.rotation.y = Math.PI / 4; roof.position.y = h + h * 0.4; roof.scale.z = d / w; g.add(roof);
    const door = mesh(new THREE.BoxGeometry(0.9, 1.8, 0.1), std('#6b4428')); door.position.set(0, 0.9, d / 2 + 0.05); g.add(door);
    return g;
  },

  car(p) {
    const g = new THREE.Group(), c = p.color || '#c0283a';
    const paint = std(c, { roughness: 0.25, metalness: 0.4 });
    const body = mesh(new THREE.BoxGeometry(1.9, 0.6, 4.2), paint); body.position.y = 0.6; g.add(body);
    const cab = mesh(new THREE.BoxGeometry(1.7, 0.55, 2.2), paint); cab.position.set(0, 1.15, -0.2); g.add(cab);
    const glass = std('#22303d', { roughness: 0.05, metalness: 0.9 });
    const w1 = mesh(new THREE.BoxGeometry(1.72, 0.45, 2.0), glass); w1.position.set(0, 1.17, -0.2); g.add(w1);
    const tyre = std('#1b1b1b', { roughness: 0.9 }), hub = std('#cfcfcf', { metalness: 0.8, roughness: 0.3 });
    for (const [x, z] of [[-0.95, 1.35], [0.95, 1.35], [-0.95, -1.35], [0.95, -1.35]]) {
      const w = mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.28, 20), tyre); w.rotation.z = Math.PI / 2; w.position.set(x, 0.38, z); g.add(w);
      const hb = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.3, 12), hub); hb.rotation.z = Math.PI / 2; hb.position.set(x, 0.38, z); g.add(hb);
    }
    const light = std('#fff6d0', { emissive: '#fff2c0', emissiveIntensity: 2 });
    for (const x of [-0.65, 0.65]) { const l = mesh(new THREE.BoxGeometry(0.4, 0.15, 0.05), light, false); l.position.set(x, 0.7, 2.11); g.add(l); }
    return g;
  },

  sandbags(p) { // wall of rounded sacks
    const g = new THREE.Group(), L = p.length || 6, rows = p.rows || 3, r = rng(p.seed || 11);
    const mat = std(p.color || '#c9b07a', { roughness: 0.95 });
    const sack = lumpy(new THREE.SphereGeometry(0.5, 16, 10), 0.08, 3); sack.scale(1, 0.42, 0.62);
    for (let j = 0; j < rows; j++) for (let x = -L / 2 + (j % 2) * 0.45; x < L / 2; x += 0.9) {
      const m = mesh(sack, mat); m.position.set(x, 0.2 + j * 0.38, (r() - 0.5) * 0.06); m.rotation.y = (r() - 0.5) * 0.25; g.add(m);
    }
    return g;
  },

  fence(p) {
    const g = new THREE.Group(), L = p.length || 10, step = p.step || 2, mat = std(p.color || '#6b5236');
    for (let x = -L / 2; x <= L / 2; x += step) { const post = mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.4, 6), mat); post.position.set(x, 0.7, 0); post.rotation.z = Math.sin(x * 3) * 0.08; g.add(post); }
    for (const y of [0.5, 0.95, 1.3]) { const wire = mesh(new THREE.BoxGeometry(L, 0.02, 0.02), std('#444'), false); wire.position.y = y; g.add(wire); }
    return g;
  },

  crate: p => mesh(new THREE.BoxGeometry(...(p.size || [1, 1, 1])), std(p.color || '#9a7444', { map: canvasTex(128, 128, (g, w, h) => { g.fillStyle = p.color || '#9a7444'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 6; g.strokeRect(4, 4, w - 8, h - 8); g.beginPath(); g.moveTo(4, 4); g.lineTo(w - 4, h - 4); g.stroke(); }) })),
  barrel: p => mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.2, 20), std(p.color || '#3d6b8f', { roughness: 0.5, metalness: 0.3 })),

  tent(p) {
    const s = p.size || 3; const m = mesh(new THREE.ConeGeometry(s, s * 1.1, p.sides || 8, 1), std(p.color || '#d8c49a', { roughness: 0.95 }));
    m.position.y = s * 0.55; const g = new THREE.Group(); g.add(m); return g;
  },

  lamp(p) {
    const g = new THREE.Group(), h = p.height || 4;
    const pole = mesh(new THREE.CylinderGeometry(0.07, 0.1, h, 8), std('#2b2b2b', { metalness: 0.6, roughness: 0.4 })); pole.position.y = h / 2; g.add(pole);
    const bulb = mesh(new THREE.SphereGeometry(0.22, 16, 8), std('#fff3c4', { emissive: p.lightColor || '#ffcf7a', emissiveIntensity: 4 }), false); bulb.position.y = h + 0.1; g.add(bulb);
    const L = new THREE.PointLight(new THREE.Color(p.lightColor || '#ffcf7a'), p.intensity || 25, 14, 2); L.position.y = h; g.add(L);
    return g;
  },

  sign(p) { // post + board with text, e.g. "DAYS SINCE LAST CRASH"
    const g = new THREE.Group(), [w, h] = p.size || [2, 1.2];
    const tex = canvasTex(512, Math.round(512 * h / w), (c, W, H) => {
      c.fillStyle = p.bg || '#f4efe2'; c.fillRect(0, 0, W, H);
      c.strokeStyle = p.border || '#1d1d1d'; c.lineWidth = W * 0.03; c.strokeRect(c.lineWidth / 2, c.lineWidth / 2, W - c.lineWidth, H - c.lineWidth);
      c.fillStyle = p.fg || '#1d1d1d'; c.textAlign = 'center'; c.textBaseline = 'middle';
      const lines = String(p.text || 'SIGN').split('\n'); const fs = Math.min(H / (lines.length + 0.6), W / Math.max(...lines.map(l => l.length)) * 1.6);
      c.font = `900 ${fs}px Caption, sans-serif`;
      lines.forEach((l, i) => c.fillText(l, W / 2, H / 2 + (i - (lines.length - 1) / 2) * fs * 1.05));
    });
    const board = mesh(new THREE.BoxGeometry(w, h, 0.08), [std('#ddd'), std('#ddd'), std('#ddd'), std('#ddd'), std('#fff', { map: tex, emissive: p.glow ? '#ffffff' : null, emissiveIntensity: p.glow ? 0.6 : 1 }), std('#ccc')]);
    if (p.glow) board.material[4].emissiveMap = tex;
    const ph = p.postHeight ?? 1.6;
    board.position.y = ph + h / 2; g.add(board);
    if (ph > 0) { const post = mesh(new THREE.CylinderGeometry(0.05, 0.05, ph + h / 2, 8), std('#777', { metalness: 0.6 })); post.position.y = (ph + h / 2) / 2; g.add(post); }
    return g;
  },

  stopsign(p) {
    const g = new THREE.Group();
    const tex = canvasTex(256, 256, (c, W, H) => { c.fillStyle = '#c8202a'; c.fillRect(0, 0, W, H); c.fillStyle = '#fff'; c.font = '900 78px Caption, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(p.text || 'STOP', W / 2, H / 2 + 4); });
    const plate = mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.04, 8), [std('#ddd'), std('#fff', { map: tex }), std('#c8202a')]);
    plate.rotation.x = Math.PI / 2; plate.rotation.y = Math.PI / 8; plate.position.y = 2.3; g.add(plate);
    const post = mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.3, 8), std('#9a9a9a', { metalness: 0.7 })); post.position.y = 1.15; g.add(post);
    return g;
  },

  planet(p) {
    const tex = canvasTex(1024, 512, (c, W, H) => {
      c.fillStyle = p.ocean || '#2a6fd0'; c.fillRect(0, 0, W, H);
      const img = c.getImageData(0, 0, W, H);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const n = fbm(x / 90, y / 90, 5, 4), cl = fbm(x / 40 + 9, y / 60, 4, 8); const i = (y * W + x) * 4;
        if (n > 0.55) { img.data[i] = 80 + n * 60; img.data[i + 1] = 150 + n * 40; img.data[i + 2] = 70; }
        if (cl > 0.6) { const k = Math.min(1, (cl - 0.6) * 5); img.data[i] += (255 - img.data[i]) * k; img.data[i + 1] += (255 - img.data[i + 1]) * k; img.data[i + 2] += (255 - img.data[i + 2]) * k; }
      }
      c.putImageData(img, 0, 0);
    });
    return mesh(new THREE.SphereGeometry(p.radius || 50, 96, 48), std('#fff', { map: tex, roughness: 0.7 }), false);
  },

  water: p => { const m = mesh(new THREE.CircleGeometry(p.radius || 2, 32), std(p.color || '#7f93a8', { roughness: 0.05, metalness: 0.9 }), false); m.rotation.x = -Math.PI / 2; m.position.y = 0.03; const g = new THREE.Group(); g.add(m); return g; },

  group: p => { const g = new THREE.Group(); for (const c of p.children || []) g.add(buildProp(c)); return g; },
};

export function buildProp(p, wp) {
  const b = BUILDERS[p.type];
  if (!b) throw new Error('Unknown prop type: ' + p.type + '. Known: ' + Object.keys(BUILDERS).join(', '));
  let obj = b(p);
  if (!(obj instanceof THREE.Group)) { const g = new THREE.Group(); g.add(obj); obj = g; }
  obj.traverse(o => { if (o.isMesh && p.castShadow === false) o.castShadow = false; });
  const pos = p.pos || [0, 0, 0], rot = p.rot ? (Array.isArray(p.rot) ? p.rot : [0, p.rot, 0]) : [0, 0, 0];
  obj.userData.base = { pos, rot, scale: p.scale ?? 1 };
  obj.position.set(...pos); obj.rotation.set(...rot.map(THREE.MathUtils.degToRad)); obj.scale.setScalar(p.scale ?? 1);
  return obj;
}
export const PROP_TYPES = Object.keys(BUILDERS);
