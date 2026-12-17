import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as K from './kin.js';

/* ───────────────────────── Renderer / scena ───────────────────────── */
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.92;
document.getElementById('app').appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(32, innerWidth / innerHeight, 0.1, 400);
camera.position.set(13.5, 5.2, 12.5);

// gradijent neba
{
  const c = document.createElement('canvas'); c.width = 4; c.height = 512;
  const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, '#5f8fbf'); gr.addColorStop(0.45, '#a9c7de'); gr.addColorStop(0.62, '#e4e9ec'); gr.addColorStop(1, '#e4e9ec');
  g.fillStyle = gr; g.fillRect(0, 0, 4, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scene.background = t;
}
scene.fog = new THREE.Fog(0xdde4e8, 45, 130);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
scene.environmentIntensity = 0.5;

const sun = new THREE.DirectionalLight(0xfff1dc, 2.6);
sun.position.set(14, 20, 9);
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
const sc = sun.shadow.camera; sc.left = -16; sc.right = 16; sc.top = 14; sc.bottom = -14; sc.near = 1; sc.far = 70;
sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);
scene.add(new THREE.HemisphereLight(0xbcd4ee, 0x7a6a55, 0.35));

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(2.6, 1.6, 0.6);
controls.enableDamping = true; controls.dampingFactor = 0.06;
controls.maxPolarAngle = Math.PI / 2 - 0.02; controls.minDistance = 3; controls.maxDistance = 45;

/* ───────────────────────── Teksture (proceduralno) ───────────────────────── */
const mk = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function fbm(size, octaves = 6, start = 4) {
  const out = new Float32Array(size * size);
  const tmp = mk(size), tg = tmp.getContext('2d', { willReadFrequently: true });
  let total = 0;
  for (let o = 0; o < octaves; o++) {
    const r = start << o, s = mk(r), sg = s.getContext('2d');
    const id = sg.createImageData(r, r);
    for (let i = 0; i < r * r; i++) { const v = Math.random() * 255; id.data[i * 4] = id.data[i * 4 + 1] = id.data[i * 4 + 2] = v; id.data[i * 4 + 3] = 255; }
    sg.putImageData(id, 0, 0);
    tg.imageSmoothingEnabled = true; tg.imageSmoothingQuality = 'high';
    tg.drawImage(s, 0, 0, size, size);
    const d = tg.getImageData(0, 0, size, size).data, w = Math.pow(0.55, o);
    for (let i = 0; i < size * size; i++) out[i] += (d[i * 4] / 255) * w;
    total += w;
  }
  let lo = 1e9, hi = -1e9;
  for (let i = 0; i < out.length; i++) { out[i] /= total; lo = Math.min(lo, out[i]); hi = Math.max(hi, out[i]); }
  for (let i = 0; i < out.length; i++) out[i] = (out[i] - lo) / (hi - lo);
  return out;
}
function tex(canvas, { repeat = 1, srgb = false, mirror = false } = {}) {
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = mirror ? THREE.MirroredRepeatWrapping : THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat); t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function rampCanvas(size, arr, fn) {
  const c = mk(size), g = c.getContext('2d'), id = g.createImageData(size, size);
  for (let i = 0; i < size * size; i++) { const [r, gg, b] = fn(arr[i], i); id.data[i * 4] = r; id.data[i * 4 + 1] = gg; id.data[i * 4 + 2] = b; id.data[i * 4 + 3] = 255; }
  g.putImageData(id, 0, 0); return c;
}
const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

const nBig = fbm(512, 6, 4), nFine = fbm(512, 5, 32);
const groundMap = tex(rampCanvas(512, nBig, (v, i) => {
  const f = nFine[i]; const c = lerp3([88, 68, 46], [168, 140, 100], Math.min(1, v * 0.8 + f * 0.35));
  return c.map((x) => x * (0.86 + f * 0.28));
}), { repeat: 26, srgb: true, mirror: true });
const groundBump = tex(rampCanvas(512, nFine, (v) => [v * 255, v * 255, v * 255]), { repeat: 26, mirror: true });
const roughMap = tex(rampCanvas(512, nBig, (v) => { const x = 175 + v * 80; return [x, x, x]; }), { repeat: 1 });
const dirtMap = tex(rampCanvas(512, nBig, (v, i) => { const k = 0.88 + 0.12 * nFine[i] - 0.1 * Math.max(0, v - 0.7); return [255 * k, 250 * k, 238 * k]; }), { srgb: true });
const plateBump = (() => {
  const c = mk(128), g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#fff';
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    g.save(); g.translate(x * 32 + 16, y * 32 + 16); g.rotate(((x + y) % 2 ? 1 : -1) * Math.PI / 4);
    g.beginPath(); g.ellipse(0, 0, 11, 3.2, 0, 0, 7); g.fill(); g.restore();
  }
  return tex(c, { repeat: 5 });
})();
function hazardTex() {
  const c = mk(256, 64), g = c.getContext('2d'); g.fillStyle = '#16161a'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#f6c000';
  for (let i = -2; i < 12; i++) { g.beginPath(); g.moveTo(i * 32, 64); g.lineTo(i * 32 + 16, 64); g.lineTo(i * 32 + 48, 0); g.lineTo(i * 32 + 32, 0); g.fill(); }
  return tex(c, { srgb: true });
}
function decalTex(lines, w = 1024, h = 256, color = '#17181b') {
  const c = mk(w, h), g = c.getContext('2d'); g.clearRect(0, 0, w, h);
  g.fillStyle = color; g.textBaseline = 'middle';
  lines.forEach((l) => { g.font = l.font; g.textAlign = l.align || 'center'; g.fillText(l.t, l.x ?? w / 2, l.y); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

/* ───────────────────────── Materijali ───────────────────────── */
const M = {
  paint: new THREE.MeshPhysicalMaterial({ color: 0xf0a800, metalness: 0.1, roughness: 0.5, roughnessMap: roughMap, map: dirtMap, clearcoat: 0.8, clearcoatRoughness: 0.22 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x24272a, metalness: 0.55, roughness: 0.55, roughnessMap: roughMap }),
  steel: new THREE.MeshStandardMaterial({ color: 0x9aa1a7, metalness: 1, roughness: 0.38, roughnessMap: roughMap }),
  castIron: new THREE.MeshStandardMaterial({ color: 0x3a3d40, metalness: 0.8, roughness: 0.62, roughnessMap: roughMap }),
  chrome: new THREE.MeshStandardMaterial({ color: 0xe6eaee, metalness: 1, roughness: 0.1 }),
  rubber: new THREE.MeshStandardMaterial({ color: 0x101112, roughness: 0.85 }),
  plastic: new THREE.MeshStandardMaterial({ color: 0x17181a, roughness: 0.5, metalness: 0.1 }),
  shoe: new THREE.MeshStandardMaterial({ color: 0x35373a, metalness: 0.85, roughness: 0.6, roughnessMap: roughMap, bumpMap: groundBump, bumpScale: 1.5 }),
  deckPlate: new THREE.MeshStandardMaterial({ color: 0x2d3033, metalness: 0.7, roughness: 0.5, bumpMap: plateBump, bumpScale: 2.5 }),
  fabric: new THREE.MeshStandardMaterial({ color: 0x20242a, roughness: 0.95 }),
  glass: new THREE.MeshPhysicalMaterial({ color: 0xa5cfe0, metalness: 0, roughness: 0.02, transparent: true, opacity: 0.2, clearcoat: 1, clearcoatRoughness: 0, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 2.2 }),
  lamp: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff0c8, emissiveIntensity: 0.4, roughness: 0.2 }),
  beacon: new THREE.MeshStandardMaterial({ color: 0xff9a00, emissive: 0xff6a00, emissiveIntensity: 0.3, roughness: 0.25, transparent: true, opacity: 0.92 }),
  tail: new THREE.MeshStandardMaterial({ color: 0xaa0b0b, emissive: 0xff1010, emissiveIntensity: 0.2, roughness: 0.3 }),
  hazard: new THREE.MeshStandardMaterial({ map: hazardTex(), roughness: 0.6 }),
  soil: new THREE.MeshStandardMaterial({ color: 0x6d5236, roughness: 1, map: groundMap, bumpMap: groundBump, bumpScale: 3 }),
  ground: new THREE.MeshStandardMaterial({ map: groundMap, bumpMap: groundBump, bumpScale: 4, roughness: 1, metalness: 0 }),
  rock: new THREE.MeshStandardMaterial({ color: 0x6f6a60, roughness: 0.95, bumpMap: groundBump, bumpScale: 3 }),
};

/* ───────────────────────── Pomoćne funkcije ───────────────────────── */
const V2 = (x, y) => new THREE.Vector2(x, y);
function shadowify(o, cast = true) { o.traverse((m) => { if (m.isMesh && !m.userData.noShadow) { m.castShadow = cast; m.receiveShadow = true; } }); return o; }
function mesh(geo, mat, parent, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent && parent.add(m); return m; }
function rbox(w, h, d, mat, parent, x = 0, y = 0, z = 0, r = 0.03) {
  r = Math.min(r, Math.min(w, h, d) / 2 - 0.001);
  return mesh(new RoundedBoxGeometry(w, h, d, 3, Math.max(r, 0.002)), mat, parent, x, y, z);
}
function cylZ(r, l, mat, parent, x = 0, y = 0, z = 0, seg = 28, r2 = r) {
  const g = new THREE.CylinderGeometry(r2, r, l, seg); g.rotateX(Math.PI / 2); return mesh(g, mat, parent, x, y, z);
}
function cylY(r, l, mat, parent, x = 0, y = 0, z = 0, seg = 28, r2 = r) { return mesh(new THREE.CylinderGeometry(r2, r, l, seg), mat, parent, x, y, z); }
function extrude(pts, depth, bevel, mat, parent, x = 0, y = 0, z = 0, bevelSegs = 3) {
  const shape = new THREE.Shape(pts);
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: bevelSegs, curveSegments: 16 });
  g.translate(0, 0, -depth / 2);
  return mesh(g, mat, parent, x, y, z);
}
function spline(points, n = 40) { return new THREE.CatmullRomCurve3(points.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal').getPoints(n).map((p) => V2(p.x, p.y)); }
function tube(pts3, r, mat, parent) {
  const curve = new THREE.CatmullRomCurve3(pts3, false, 'centripetal');
  return mesh(new THREE.TubeGeometry(curve, 80, r, 12, false), mat, parent);
}
function bolts(parent, n, radius, y, r = 0.022, h = 0.03, mat = M.steel) {
  const g = new THREE.CylinderGeometry(r, r, h, 6); const im = new THREE.InstancedMesh(g, mat, n); const o = new THREE.Object3D();
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; o.position.set(Math.cos(a) * radius, y, Math.sin(a) * radius); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }
  parent.add(im); return im;
}

/* ───────────────────────── Podloga i hrpe zemlje ───────────────────────── */
const ground = mesh(new THREE.CircleGeometry(160, 64).rotateX(-Math.PI / 2), M.ground, scene);
ground.receiveShadow = true;
const soilMap = groundMap.clone(); soilMap.repeat.set(5, 5); soilMap.needsUpdate = true;
const soilBump = groundBump.clone(); soilBump.repeat.set(9, 9); soilBump.needsUpdate = true;
M.soil.map = soilMap; M.soil.bumpMap = soilBump; M.soil.bumpScale = 1.2; M.soil.color.set(0xb9a58c);
function mound(cx, cz, radius, height, rocks = 16) {
  const ph = Math.random() * 10;
  const hAt = (x, z) => { const d = Math.hypot(x, z * 1.05) / radius; if (d >= 1) return -0.25; const base = Math.max(0, 1 - d * d); const bump = 0.75 + 0.25 * Math.sin(x * 2.3 + ph) * Math.cos(z * 2.9 - ph) + 0.12 * Math.sin(x * 7 + z * 5); return Math.pow(base, 0.8) * height * bump; };
  const geo = new THREE.PlaneGeometry(radius * 2.6, radius * 2.6, 130, 130); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, hAt(p.getX(i), p.getZ(i)));
  geo.computeVertexNormals();
  const m = mesh(geo, M.soil, scene, cx, 0.0, cz); m.receiveShadow = true; m.castShadow = true;
  for (let i = 0; i < rocks; i++) {
    const a = Math.random() * 6.28, rr = Math.sqrt(Math.random()) * radius * 0.8, x = Math.cos(a) * rr, z = Math.sin(a) * rr;
    const sz = 0.03 + Math.random() * 0.07; const rk = new THREE.Mesh(new THREE.DodecahedronGeometry(sz, 1), M.rock);
    rk.position.set(cx + x, hAt(x, z) + sz * 0.1, cz + z); rk.scale.set(1, 0.65, 1.15); rk.rotation.set(Math.random(), Math.random(), Math.random());
    rk.castShadow = rk.receiveShadow = true; m.userData.rocks = (m.userData.rocks || 0) + 1; scene.add(rk);
  }
  return m;
}
const digMound = mound(8.4, 0, 2.7, 1.05);
const dumpPile = mound(1.6, 6.6, 1.9, 1.0, 0);
dumpPile.scale.y = 0.35; dumpPile.userData.baseScale = 0.35;

/* ───────────────────────── Stroj ───────────────────────── */
const machine = new THREE.Group(); scene.add(machine);
const under = new THREE.Group(); machine.add(under);
const upper = new THREE.Group(); machine.add(upper);

/* ---- podvozje: gusjenice ---- */
const TR = { S: 3.1, R: 0.5, N: 54, W: 0.62, Z: 1.06 };
TR.P = 2 * TR.S + 2 * Math.PI * TR.R; TR.pitch = TR.P / TR.N;
function trackPoint(u) {
  const { S, R, P } = TR; u = ((u % P) + P) % P; const arc = Math.PI * R;
  if (u < S) return { x: -S / 2 + u, y: 0, a: 0 };
  u -= S; if (u < arc) { const t = u / R, an = -Math.PI / 2 + t; return { x: S / 2 + R * Math.cos(an), y: R + R * Math.sin(an), a: t }; }
  u -= arc; if (u < S) return { x: S / 2 - u, y: 2 * R, a: Math.PI };
  u -= S; const t = u / R, an = Math.PI / 2 + t; return { x: -S / 2 + R * Math.cos(an), y: R + R * Math.sin(an), a: Math.PI + t };
}
const shoeGeo = (() => {
  const p = TR.pitch, parts = [];
  parts.push(new RoundedBoxGeometry(p * 0.97, 0.045, TR.W, 2, 0.012));
  parts.push(new RoundedBoxGeometry(p * 0.2, 0.055, TR.W - 0.02, 2, 0.01).translate(0.012, -0.045, 0)); // grouser
  parts.push(new RoundedBoxGeometry(p * 0.5, 0.05, 0.34, 2, 0.01).translate(0, 0.045, 0));
  return mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)));
})();
const chainGeo = (() => {
  const p = TR.pitch, parts = [];
  for (const s of [-1, 1]) {
    parts.push(new RoundedBoxGeometry(p * 0.98, 0.045, 0.065, 2, 0.01).translate(0, 0.105, s * 0.2));
    for (const q of [-1, 1]) parts.push(new THREE.CylinderGeometry(0.034, 0.034, 0.1, 10).rotateX(Math.PI / 2).translate(q * p * 0.42, 0.105, s * 0.2));
  }
  return mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)));
})();
const tracks = [];
const wheelSpin = []; // { obj, r }
function buildTrack(side) {
  const g = new THREE.Group(); g.position.z = side * TR.Z; under.add(g);
  const shoes = new THREE.InstancedMesh(shoeGeo, M.shoe, TR.N);
  const chain = new THREE.InstancedMesh(chainGeo, M.castIron, TR.N);
  shoes.castShadow = shoes.receiveShadow = true; chain.castShadow = chain.receiveShadow = true;
  shoes.frustumCulled = chain.frustumCulled = false; g.add(shoes, chain);
  // okvir
  const fp = [V2(-1.62, 0.5), V2(-1.3, 0.84), V2(1.3, 0.84), V2(1.62, 0.5), V2(1.3, 0.34), V2(-1.3, 0.34)];
  for (const s of [-1, 1]) { const f = extrude(fp, 0.05, 0.015, M.dark, g, 0, 0, s * 0.145); }
  rbox(3.0, 0.07, 0.34, M.castIron, g, 0, 0.84, 0, 0.02); // gornja ploča okvira
  rbox(2.6, 0.06, 0.34, M.castIron, g, 0, 0.36, 0, 0.02);
  // donji valjci
  for (let i = 0; i < 7; i++) {
    const x = -1.2 + i * 0.4, rl = new THREE.Group(); rl.position.set(x, 0.275, 0); g.add(rl);
    cylZ(0.13, 0.15, M.castIron, rl, 0, 0, 0, 28); for (const s of [-1, 1]) cylZ(0.155, 0.035, M.castIron, rl, 0, 0, s * 0.09, 28);
    cylZ(0.05, 0.4, M.steel, rl, 0, 0, 0, 14);
    const arm = rbox(0.1, 0.22, 0.34, M.dark, g, x, 0.43, 0, 0.015); wheelSpin.push({ obj: rl, r: 0.13 });
  }
  // gornji valjci
  for (const x of [-0.6, 0.6]) {
    const rl = new THREE.Group(); rl.position.set(x, 0.86, 0); g.add(rl);
    cylZ(0.085, 0.2, M.castIron, rl, 0, 0, 0, 22); for (const s of [-1, 1]) cylZ(0.105, 0.03, M.castIron, rl, 0, 0, s * 0.1, 22);
    wheelSpin.push({ obj: rl, r: 0.085 });
  }
  // pogonski kotač (stražnji)
  const sp = new THREE.Group(); sp.position.set(-TR.S / 2, TR.R, 0); g.add(sp);
  cylZ(0.4, 0.2, M.castIron, sp, 0, 0, 0, 40);
  for (const s of [-1, 1]) cylZ(0.43, 0.035, M.castIron, sp, 0, 0, s * 0.11, 40);
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2, t = rbox(0.09, 0.1, 0.12, M.castIron, sp, Math.cos(a) * 0.43, Math.sin(a) * 0.43, 0, 0.012); t.rotation.z = a;
  }
  for (const s of [-1, 1]) { cylZ(0.24, 0.04, M.dark, sp, 0, 0, s * 0.145, 30); cylZ(0.07, 0.05, M.steel, sp, 0, 0, s * 0.17, 8); }
  wheelSpin.push({ obj: sp, r: 0.43 });
  // zatezni kotač (prednji)
  const id = new THREE.Group(); id.position.set(TR.S / 2, TR.R, 0); g.add(id);
  cylZ(0.4, 0.2, M.castIron, id, 0, 0, 0, 40); cylZ(0.5, 0.05, M.castIron, id, 0, 0, 0, 40);
  for (const s of [-1, 1]) { cylZ(0.46, 0.03, M.castIron, id, 0, 0, s * 0.105, 40); cylZ(0.22, 0.04, M.dark, id, 0, 0, s * 0.14, 30); cylZ(0.06, 0.05, M.steel, id, 0, 0, s * 0.165, 8); }
  wheelSpin.push({ obj: id, r: 0.47 });
  shadowify(g);
  tracks.push({ shoes, chain, g });
}
buildTrack(-1); buildTrack(1);
let trackOffset = 0;
function updateTracks() {
  const o = new THREE.Object3D();
  for (const t of tracks) {
    for (let i = 0; i < TR.N; i++) {
      const p = trackPoint(i * TR.pitch + trackOffset), nx = -Math.sin(p.a), ny = Math.cos(p.a);
      o.position.set(p.x + nx * 0.0225, p.y + ny * 0.0225, 0); o.rotation.set(0, 0, p.a); o.updateMatrix();
      t.shoes.setMatrixAt(i, o.matrix); t.chain.setMatrixAt(i, o.matrix);
    }
    t.shoes.instanceMatrix.needsUpdate = t.chain.instanceMatrix.needsUpdate = true;
  }
}

// središnje tijelo podvozja + okretni vijenac
rbox(2.9, 0.5, 1.5, M.dark, under, 0, 0.62, 0, 0.08);
rbox(1.5, 0.12, 1.9, M.castIron, under, 0, 0.45, 0, 0.04);
for (const s of [-1, 1]) { const b = rbox(0.55, 0.33, 0.95, M.dark, under, 0, 0.62, s * 0.5, 0.05); b.rotation.y = s * 0.0; }
{ // X-nosači
  for (const s of [-1, 1]) for (const e of [-1, 1]) {
    const b = rbox(1.45, 0.3, 0.2, M.dark, under, e * 1.45 * 0.5 * 0 + e * 0.65, 0.62, s * 0.55 * 1.0, 0.04); b.rotation.y = -s * e * 0.0;
  }
}
const ring = new THREE.Group(); under.add(ring);
cylY(1.02, 0.16, M.castIron, ring, 0, 0.94, 0, 64);
cylY(0.93, 0.05, M.steel, ring, 0, 1.03, 0, 64);
bolts(ring, 36, 0.98, 1.035);
mesh(new THREE.TorusGeometry(1.02, 0.03, 10, 64).rotateX(Math.PI / 2), M.steel, ring, 0, 1.015, 0);
// centralni zglob (rotator)
cylY(0.35, 0.35, M.dark, ring, 0, 0.78, 0, 28);
// zaštitne ploče / stepenice podvozja
for (const s of [-1, 1]) { rbox(0.9, 0.04, 0.34, M.deckPlate, under, 0.1, 0.52, s * 1.5, 0.01); }
shadowify(under);

/* ---- gornji dio ---- */
const SWING_Y = 1.1;
// paluba
const deck = rbox(3.95, 0.1, 2.5, M.deckPlate, upper, -0.45, 1.19, 0, 0.03);
rbox(3.5, 0.2, 2.2, M.dark, upper, -0.5, 1.07, 0, 0.05);
// protuuteg
{
  const sh = new THREE.Shape();
  sh.moveTo(-1.45, 1.22); sh.lineTo(-1.95, 1.22); sh.quadraticCurveTo(-2.58, 1.22, -2.58, 0.55); sh.lineTo(-2.58, -0.55);
  sh.quadraticCurveTo(-2.58, -1.22, -1.95, -1.22); sh.lineTo(-1.45, -1.22); sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.82, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.07, bevelSegments: 5, curveSegments: 24 });
  g.rotateX(-Math.PI / 2); g.translate(0, 1.24, 0);
  const cw = mesh(g, M.paint, upper);
  // opasne pruge straga
  const hz = mesh(new THREE.PlaneGeometry(1.1, 0.14), M.hazard, upper, -2.655, 1.42, 0); hz.rotation.y = -Math.PI / 2; hz.userData.noShadow = true;
  hz.material = M.hazard.clone(); hz.material.map = hazardTex(); hz.material.map.repeat.set(2, 1);
  // stražnja svjetla
  for (const s of [-1, 1]) { const l = rbox(0.05, 0.18, 0.28, M.tail, upper, -2.64, 1.92, s * 0.85, 0.02); l.userData.tail = true; }
  // naljepnica
  const dec = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.375), new THREE.MeshStandardMaterial({ map: decalTex([{ t: 'BAGER 220', y: 120, font: '900 150px "Arial Black", Impact, sans-serif' }, { t: 'HIDRAULIČNI · 22 t', y: 215, font: '600 52px Arial, sans-serif' }]), transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 }));
  dec.position.set(-2.665, 1.68, 0); dec.rotation.y = -Math.PI / 2; dec.userData.noShadow = true; upper.add(dec);
  // otvor za ispuh protuutega / vuču
  rbox(0.06, 0.2, 0.5, M.dark, upper, -2.65, 1.52, 0, 0.02);
}
// poklopac motora
const hood = rbox(1.2, 0.8, 2.34, M.paint, upper, -0.88, 1.64, 0, 0.14);
rbox(1.0, 0.04, 1.9, M.dark, upper, -0.86, 2.05, 0, 0.015); // rešetka na vrhu
for (let i = 0; i < 9; i++) rbox(0.9, 0.012, 0.05, M.dark, upper, -0.86, 2.075, -0.85 + i * 0.2125, 0.005);
for (const s of [-1, 1]) { // bočne ventilacijske rešetke
  rbox(0.02, 0.38, 0.8, M.dark, upper, -0.88 + 0.0, 1.78, s * 1.17, 0.005);
  for (let i = 0; i < 9; i++) { const sl = rbox(0.025, 0.012, 0.74, M.plastic, upper, -0.88, 1.62 + i * 0.043, s * 1.185, 0.004); sl.rotation.x = s * 0.0; sl.rotation.z = 0; sl.scale.x = 1; sl.position.x = -0.88; sl.rotation.y = Math.PI / 2; }
}
// ispuh i predfilter zraka
{
  const ex = cylY(0.075, 0.9, M.dark, upper, -1.15, 2.45, -0.62, 20);
  cylY(0.095, 0.05, M.steel, upper, -1.15, 2.0, -0.62, 20);
  const cap = cylY(0.095, 0.02, M.dark, upper, -1.15, 2.92, -0.62, 20); cap.rotation.z = 0.5; cap.position.set(-1.12, 2.93, -0.62);
  cylY(0.12, 0.55, M.dark, upper, -1.15, 2.3, 0.68, 22);
  cylY(0.14, 0.05, M.steel, upper, -1.15, 2.6, 0.68, 22); cylY(0.1, 0.12, M.plastic, upper, -1.15, 2.68, 0.68, 22);
}
// ograda na krovu poklopca
{
  const rail = (a, b) => { const d = new THREE.Vector3().subVectors(b, a), l = d.length(); const m = mesh(new THREE.CylinderGeometry(0.022, 0.022, l, 10), M.dark, upper); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); };
  const pts = [[-1.38, 1.0], [-0.35, 1.0]]; // z=+1.0 ograda
  for (const zz of [-1.02, 1.02]) {
    for (const x of [-1.38, -0.38]) rail(new THREE.Vector3(x, 2.05, zz), new THREE.Vector3(x, 2.4, zz));
    rail(new THREE.Vector3(-1.38, 2.4, zz), new THREE.Vector3(-0.38, 2.4, zz));
    rail(new THREE.Vector3(-0.88, 2.05, zz), new THREE.Vector3(-0.88, 2.4, zz));
  }
  for (const x of [-1.38, -0.38]) rail(new THREE.Vector3(x, 2.4, -1.02), new THREE.Vector3(x, 2.4, 1.02));
}
// desni spremnik / hidraulika
rbox(1.3, 0.72, 0.48, M.paint, upper, 0.38, 1.6, 0.97, 0.07);
for (let i = 0; i < 6; i++) rbox(0.02, 0.016, 0.34, M.dark, upper, 0.38, 1.40 + i * 0.1, 1.225, 0.004).position.z = 1.225;
rbox(0.12, 0.34, 0.03, M.dark, upper, 0.95, 1.6, 1.225, 0.01); // brava
const cap = cylY(0.07, 0.04, M.dark, upper, 0.0, 1.97, 0.97, 20); // čep spremnika
// kabina (lijevo)
const cab = new THREE.Group(); cab.position.set(0.32, 1.24, -0.68); upper.add(cab);
{
  const W = 1.1, D = 1.32, Hh = 1.5;
  rbox(D, 0.08, W, M.deckPlate, cab, 0, 0.04, 0, 0.02);
  // stupovi
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) rbox(0.075, Hh, 0.075, M.dark, cab, sx * D / 2, Hh / 2, sz * W / 2, 0.02);
  rbox(0.06, Hh - 0.5, 0.06, M.dark, cab, 0.05, 0.5 + (Hh - 0.5) / 2, -W / 2, 0.015); // B stup (vrata)
  rbox(0.06, Hh - 0.5, 0.06, M.dark, cab, 0.05, 0.5 + (Hh - 0.5) / 2, W / 2, 0.015);
  // donji paneli
  rbox(D, 0.52, 0.045, M.paint, cab, 0, 0.3, -W / 2 + 0.0, 0.015);
  rbox(D, 0.52, 0.045, M.paint, cab, 0, 0.3, W / 2, 0.015);
  rbox(0.045, 0.52, W, M.paint, cab, D / 2, 0.3, 0, 0.015);
  rbox(0.05, 1.3, W, M.paint, cab, -D / 2 + 0.0, 0.7, 0, 0.02); // stražnja stijenka
  // stakla
  const glass = (w, h, x, y, z, ry) => { const g = mesh(new THREE.PlaneGeometry(w, h), M.glass, cab, x, y, z); g.rotation.y = ry; g.userData.noShadow = true; g.renderOrder = 5; return g; };
  glass(W - 0.1, 0.86, D / 2, 0.97, 0, Math.PI / 2);
  glass(D - 0.1, 0.86, 0, 0.97, -W / 2, 0); glass(D - 0.1, 0.86, 0, 0.97, W / 2, 0);
  // vrata: ručka + brtva
  rbox(0.14, 0.03, 0.03, M.dark, cab, 0.38, 0.62, -W / 2 - 0.035, 0.01);
  rbox(0.5, 0.035, 0.012, M.rubber, cab, 0.05 + 0.3, 1.4, -W / 2 - 0.0, 0.005);
  // krov
  rbox(D + 0.28, 0.1, W + 0.16, M.paint, cab, 0.06, Hh + 0.02, 0, 0.04);
  rbox(D + 0.1, 0.03, W + 0.0, M.dark, cab, 0.0, Hh - 0.04, 0, 0.01);
  rbox(0.4, 0.09, 0.62, M.dark, cab, -0.35, Hh + 0.12, 0, 0.03); // klima
  // sjedalo
  const seat = new THREE.Group(); seat.position.set(-0.22, 0.1, 0.0); cab.add(seat);
  rbox(0.14, 0.3, 0.14, M.dark, seat, 0, 0.15, 0, 0.02);
  rbox(0.52, 0.12, 0.5, M.fabric, seat, 0, 0.36, 0, 0.04);
  const back = rbox(0.12, 0.62, 0.48, M.fabric, seat, -0.26, 0.7, 0, 0.05); back.rotation.z = -0.15;
  rbox(0.1, 0.18, 0.26, M.fabric, seat, -0.31, 1.1, 0, 0.04).rotation.z = -0.15;
  for (const s of [-1, 1]) { rbox(0.34, 0.06, 0.1, M.fabric, seat, 0, 0.52, s * 0.28, 0.02); }
  // konzole + joystick
  for (const s of [-1, 1]) {
    rbox(0.5, 0.36, 0.16, M.plastic, cab, 0.0, 0.3 + 0.04, s * 0.42, 0.04);
    cylY(0.012, 0.22, M.dark, cab, 0.1, 0.62, s * 0.42, 8); mesh(new THREE.SphereGeometry(0.035, 16, 12), M.rubber, cab, 0.1, 0.74, s * 0.42);
  }
  // upravljačke poluge za vožnju + pedale
  for (const s of [-1, 1]) { cylY(0.014, 0.4, M.dark, cab, 0.45, 0.3, s * 0.12, 8); rbox(0.06, 0.04, 0.05, M.rubber, cab, 0.45, 0.5, s * 0.12, 0.01); rbox(0.1, 0.02, 0.07, M.rubber, cab, 0.4, 0.1, s * 0.14, 0.008); }
  // zaslon
  rbox(0.05, 0.22, 0.3, M.plastic, cab, 0.25, 0.95, W / 2 - 0.1, 0.01).rotation.y = 0.4;
  mesh(new THREE.PlaneGeometry(0.26, 0.16), new THREE.MeshBasicMaterial({ color: 0x3aa0ff }), cab, 0.275, 0.95, W / 2 - 0.085).rotation.y = 0.4 - Math.PI / 2 + Math.PI;
  // brisač
  const w = rbox(0.015, 0.012, 0.5, M.dark, cab, D / 2 + 0.03, 0.62, 0.0, 0.003); w.rotation.x = 0.0;
  // retrovizor
  const mir = new THREE.Group(); mir.position.set(D / 2 + 0.02, 1.15, -W / 2 - 0.02); cab.add(mir);
  cylY(0.012, 0.25, M.dark, mir, 0, 0, -0.12, 8).rotation.x = Math.PI / 2;
  rbox(0.03, 0.2, 0.12, M.plastic, mir, 0, 0, -0.27, 0.01);
  // svjetla
  for (const s of [-1, 0, 1]) { const l = rbox(0.06, 0.07, 0.17, M.lamp, cab, D / 2 + 0.12, Hh + 0.0, s * 0.4, 0.02); l.userData.lamp = true; }
  // rotacijsko svjetlo
  cylY(0.06, 0.04, M.dark, cab, -0.5, Hh + 0.2, 0.3, 20);
  const bc = mesh(new THREE.SphereGeometry(0.065, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), M.beacon, cab, -0.5, Hh + 0.22, 0.3); bc.userData.beacon = true;
  // ručka za penjanje
  const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.5, 8), M.dark); hd.position.set(D / 2 + 0.06, 0.8, -W / 2 - 0.05); cab.add(hd);
}
// penjačke stepenice
rbox(0.3, 0.05, 0.4, M.deckPlate, upper, 0.65, 1.0, -1.45, 0.01);
rbox(0.3, 0.05, 0.4, M.deckPlate, upper, 0.65, 0.78, -1.5, 0.01);
// svjetlo na paluba
mesh(new THREE.BoxGeometry(0.18, 0.1, 0.12), M.lamp, upper, 1.12, 1.35, -1.17).userData.lamp = true;

/* ---- poluga stroja (rig) ---- */
const RIG_Z = 0.36;
const rig = new THREE.Group(); rig.position.set(0, 0, RIG_Z); upper.add(rig);
// postolje dizalice
for (const s of [-1, 1]) {
  const f = [V2(0.7, 1.22), V2(1.0, 1.7), V2(1.58, 1.62), V2(1.62, 1.22)];
  extrude(f, 0.05, 0.015, M.paint, rig, 0, 0, s * 0.3);
}
cylZ(0.14, 0.78, M.dark, rig, K.P0.x, K.P0.y, 0, 28);
rbox(0.6, 0.1, 0.78, M.dark, rig, 1.2, 1.25, 0, 0.02);
// ležaj cilindara dizalice
for (const s of [-1, 1]) { rbox(0.18, 0.34, 0.08, M.paint, rig, K.BOOM_CYL_BASE.x, K.BOOM_CYL_BASE.y - 0.1, s * 0.4, 0.02); cylZ(0.065, 0.1, M.steel, rig, K.BOOM_CYL_BASE.x, K.BOOM_CYL_BASE.y, s * 0.4, 16); }

const boomG = new THREE.Group(); boomG.position.set(K.P0.x, K.P0.y, 0); rig.add(boomG);
const armG = new THREE.Group(); armG.position.set(K.BTIP.x, K.BTIP.y, 0); boomG.add(armG);
const bucketG = new THREE.Group(); bucketG.position.set(K.KP.x, K.KP.y, 0); armG.add(bucketG);

// DIZALICA (boom)
const boomTop = [[-0.3, 0.3], [0.55, 0.98], [1.8, 1.48], [3.2, 1.47], [4.6, 0.98], [5.3, 0.58]];
const boomBot = [[5.3, 0.0], [4.6, 0.42], [3.2, 0.82], [1.8, 0.82], [0.6, 0.36], [0.15, -0.3]];
{
  const top = spline(boomTop, 36), bot = spline(boomBot, 36);
  const pts = [...top, ...bot];
  // glavno tijelo: dvije bočne ploče + gornji/donji pojas
  extrude(pts, 0.34, 0.06, M.paint, boomG, 0, 0, 0, 4);
  // gornja ojačanja
  const tt = spline(boomTop.map(([x, y]) => [x, y + 0.012]), 36).filter((p) => p.x > 0.4 && p.x < 5.1);
  const strip = [...tt, ...tt.slice().reverse().map((p) => V2(p.x, p.y - 0.12))];
  extrude(strip, 0.5, 0.02, M.paint, boomG, 0, 0, 0, 2);
  const bt = spline(boomBot, 36).filter((p) => p.x > 0.4 && p.x < 5.1);
  extrude([...bt.map((p) => V2(p.x, p.y)), ...bt.slice().reverse().map((p) => V2(p.x, p.y + 0.1))], 0.5, 0.02, M.paint, boomG, 0, 0, 0, 2);
  // rebra
  for (const x of [1.2, 2.1, 2.9, 3.7, 4.4]) {
    const t = top.reduce((a, p) => (Math.abs(p.x - x) < Math.abs(a.x - x) ? p : a)), b = bot.reduce((a, p) => (Math.abs(p.x - x) < Math.abs(a.x - x) ? p : a));
    for (const s of [-1, 1]) rbox(0.035, t.y - b.y, 0.014, M.paint, boomG, x, (t.y + b.y) / 2, s * 0.245, 0.005);
  }
  // osovine / nosači
  cylZ(0.17, 0.5, M.dark, boomG, 0, 0, 0, 28); cylZ(0.18, 0.5, M.dark, boomG, K.BTIP.x, K.BTIP.y, 0, 28);
  for (const s of [-1, 1]) { cylZ(0.1, 0.03, M.steel, boomG, 0, 0, s * 0.27, 20); cylZ(0.1, 0.03, M.steel, boomG, K.BTIP.x, K.BTIP.y, s * 0.27, 20); }
  // ležaj cilindra dizalice (donje uške)
  for (const s of [-1, 1]) { rbox(0.2, 0.2, 0.07, M.paint, boomG, 1.55, 0.62, s * 0.4, 0.02); cylZ(0.07, 0.1, M.steel, boomG, K.BOOM_CYL_UP.x, K.BOOM_CYL_UP.y, s * 0.4, 16); }
  for (const s of [-1, 1]) rbox(0.5, 0.06, 0.07, M.paint, boomG, 1.55, 0.62, s * 0.35, 0.02).rotation.z = 0.0;
  // ležaj cilindra ruke (gore)
  for (const s of [-1, 1]) { const f = [V2(2.6, 1.42), V2(2.78, 1.9), V2(3.2, 1.9), V2(3.3, 1.42)]; extrude(f, 0.04, 0.012, M.paint, boomG, 0, 0, s * 0.1); }
  cylZ(0.065, 0.3, M.steel, boomG, K.ARM_CYL_BASE.x, K.ARM_CYL_BASE.y, 0, 16);
  // cijevi i crijeva
  const curve = new THREE.CatmullRomCurve3(boomTop.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal');
  const pts3 = curve.getPoints(60).filter((p) => p.x > 0.7 && p.x < 5.1);
  for (const [zz, mm, rr] of [[-0.1, M.steel, 0.024], [0.0, M.steel, 0.024], [0.1, M.rubber, 0.03]]) {
    const pp = pts3.map((p) => new THREE.Vector3(p.x, p.y + 0.07, zz)); tube(pp, rr, mm, boomG);
  }
  for (const x of [1.3, 2.2, 3.0, 3.9, 4.5]) { const p = pts3.reduce((a, q) => (Math.abs(q.x - x) < Math.abs(a.x - x) ? q : a)); rbox(0.06, 0.1, 0.34, M.dark, boomG, p.x, p.y + 0.045, 0, 0.012); }
  // naljepnice
  for (const s of [-1, 1]) {
    const d = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.34), new THREE.MeshStandardMaterial({ map: decalTex([{ t: 'BAGER 220', y: 128, font: '900 170px "Arial Black", Impact, sans-serif' }]), transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 }));
    d.position.set(2.5, 1.13, s * 0.2); if (s < 0) d.rotation.y = Math.PI; d.userData.noShadow = true; boomG.add(d);
    // radno svjetlo
    const l = rbox(0.12, 0.08, 0.1, M.lamp, boomG, 2.0, 1.52, s * 0.26, 0.02); l.userData.lamp = true;
  }
}
// RUKA (arm)
const armTop = [[-0.4, 0.22], [0.15, 0.46], [1.2, 0.44], [2.3, 0.2], [2.88, 0.1]];
const armBot = [[2.88, -0.12], [2.3, -0.2], [1.2, -0.25], [0.2, -0.2], [-0.4, -0.15]];
{
  const pts = [...spline(armTop, 30), ...spline(armBot, 30)];
  extrude(pts, 0.28, 0.05, M.paint, armG, 0, 0, 0, 4);
  const at = spline(armTop, 30).filter((p) => p.x > 0.1 && p.x < 2.5);
  extrude([...at, ...at.slice().reverse().map((p) => V2(p.x, p.y - 0.1))], 0.38, 0.02, M.paint, armG, 0, 0, 0, 2);
  cylZ(0.15, 0.44, M.dark, armG, 0, 0, 0, 28);
  cylZ(0.14, 0.44, M.dark, armG, K.KP.x, K.KP.y, 0, 28);
  for (const s of [-1, 1]) { cylZ(0.085, 0.03, M.steel, armG, 0, 0, s * 0.23, 18); cylZ(0.085, 0.03, M.steel, armG, K.KP.x, K.KP.y, s * 0.3, 18); }
  // uške cilindra ruke i žlice
  for (const s of [-1, 1]) {
    extrude([V2(-0.08, 0.38), V2(0.0, 0.6), V2(0.2, 0.6), V2(0.3, 0.4)], 0.04, 0.012, M.paint, armG, 0, 0, s * 0.1);
    extrude([V2(0.45, 0.4), V2(0.52, 0.72), V2(0.74, 0.72), V2(0.8, 0.4)], 0.04, 0.012, M.paint, armG, 0, 0, s * 0.1);
    extrude([V2(1.85, 0.3), V2(1.92, 0.76), V2(2.12, 0.76), V2(2.22, 0.3)], 0.04, 0.012, M.paint, armG, 0, 0, s * 0.2);
  }
  cylZ(0.06, 0.3, M.steel, armG, K.ARM_CYL_UP.x, K.ARM_CYL_UP.y, 0, 16);
  cylZ(0.06, 0.3, M.steel, armG, K.BUCKET_CYL_BASE.x, K.BUCKET_CYL_BASE.y, 0, 16);
  cylZ(0.07, 0.5, M.steel, armG, K.LEVER_PIVOT.x, K.LEVER_PIVOT.y, 0, 16);
  // crijeva uz ruku
  const curve = new THREE.CatmullRomCurve3(armTop.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal');
  const pts3 = curve.getPoints(40).filter((p) => p.x > 0.3 && p.x < 2.2);
  for (const zz of [-0.07, 0.07]) tube(pts3.map((p) => new THREE.Vector3(p.x, p.y + 0.08, zz)), 0.022, zz > 0 ? M.rubber : M.steel, armG);
}
// POLUGA (lever) i spojka
const leverG = new THREE.Group(); leverG.position.set(K.LEVER_PIVOT.x, K.LEVER_PIVOT.y, 0); armG.add(leverG);
for (const s of [-1, 1]) {
  const tri = [V2(-0.06, -0.08), V2(K.LEVER_Q0.x + 0.05, K.LEVER_Q0.y - 0.06), V2(K.LEVER_Q0.x + 0.03, K.LEVER_Q0.y + 0.07), V2(K.LEVER_R0.x - 0.04, K.LEVER_R0.y + 0.04), V2(K.LEVER_R0.x - 0.05, K.LEVER_R0.y - 0.02)];
  extrude(tri, 0.04, 0.025, M.paint, leverG, 0, 0, s * 0.215, 4);
}
cylZ(0.06, 0.56, M.steel, leverG, K.LEVER_Q0.x, K.LEVER_Q0.y, 0, 16);
cylZ(0.055, 0.5, M.steel, leverG, K.LEVER_R0.x, K.LEVER_R0.y, 0, 16);
const linkG = new THREE.Group(); armG.add(linkG);
const linkBars = [-1, 1].map((s) => { const b = rbox(K.LINK_LEN + 0.14, 0.075, 0.04, M.dark, linkG, 0, 0, s * 0.255, 0.015); return b; });
shadowify(rig);

// ŽLICA
const bucketLoad = new THREE.Group(); bucketG.add(bucketLoad);
{
  const C = V2(-0.4, -0.45), R = 0.62, A0 = (-60 * Math.PI) / 180, A1 = (85 * Math.PI) / 180, W = 1.02;
  const arc = (r, n = 40, a0 = A0, a1 = A1) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return V2(C.x + r * Math.cos(a), C.y + r * Math.sin(a)); });
  const outer = arc(R + 0.035), inner = arc(R);
  // ljuska
  extrude([...outer, ...inner.slice().reverse()], W - 0.1, 0.01, M.paint, bucketG, 0, 0, 0, 2);
  // bočne stijenke
  const side = [...arc(R + 0.035)];
  for (const s of [-1, 1]) extrude(side, 0.045, 0.012, M.paint, bucketG, 0, 0, s * (W / 2 - 0.02), 3);
  // ojačanja leđa
  for (const z of [-0.33, 0, 0.33]) { const o2 = arc(R + 0.095, 22, -0.4, 1.35), i2 = arc(R + 0.03, 22, -0.4, 1.35); extrude([...o2, ...i2.slice().reverse()], 0.09, 0.012, M.dark, bucketG, 0, 0, z, 2); }
  // rub (lip) + zubi
  const la = A0, P = V2(C.x + R * Math.cos(la), C.y + R * Math.sin(la)), dir = V2(Math.sin(la), -Math.cos(la)), ang = Math.atan2(dir.y, dir.x);
  const lip = rbox(0.22, 0.04, W, M.steel, bucketG, P.x + dir.x * 0.05, P.y + dir.y * 0.05, 0, 0.01); lip.rotation.z = ang;
  for (const z of [-0.4, -0.2, 0, 0.2, 0.4]) {
    const tooth = extrude([V2(0, -0.05), V2(0.2, -0.02), V2(0.23, 0), V2(0.2, 0.02), V2(0, 0.05)], 0.075, 0.01, M.castIron, bucketG, 0, 0, z, 2);
    tooth.position.set(P.x + dir.x * 0.05, P.y + dir.y * 0.05, z); tooth.rotation.z = ang;
    const ad = rbox(0.1, 0.1, 0.1, M.castIron, bucketG, P.x + dir.x * 0.1, P.y + dir.y * 0.1, z, 0.02); ad.rotation.z = ang;
  }
  // uške prema osovini i spojci
  for (const s of [-1, 1]) extrude([V2(-0.14, -0.02), V2(0.2, -0.3), V2(0.32, 0.22), V2(0.2, 0.45), V2(-0.08, 0.2)], 0.04, 0.03, M.paint, bucketG, 0, 0, s * 0.3, 4);
  cylZ(0.065, 0.74, M.steel, bucketG, K.BUCKET_EAR.x, K.BUCKET_EAR.y, 0, 16);
  cylZ(0.07, 0.74, M.steel, bucketG, 0, 0, 0, 16);
  // zemlja u žlici
  const sg = new THREE.IcosahedronGeometry(0.36, 4), p = sg.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 1 + 0.18 * Math.sin(x * 14 + z * 9) * Math.cos(y * 11 + x * 5) + 0.08 * Math.sin(z * 25 + y * 17); p.setXYZ(i, x * n, y * n, z * n); }
  sg.computeVertexNormals();
  const soil = mesh(sg, M.soil, bucketLoad, -0.28, -0.4, 0); soil.scale.set(0.95, 1.05, 1.25);
  for (let i = 0; i < 7; i++) { const r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.04 + Math.random() * 0.04, 1), M.rock); r.position.set(-0.28 + (Math.random() - 0.5) * 0.4, -0.4 + Math.random() * 0.3, (Math.random() - 0.5) * 0.7); bucketLoad.add(r); }
}
shadowify(bucketG);

// HIDRAULIČKI CILINDRI
function makeHydraulic(Lb, rB = 0.085, rR = 0.05) {
  const g = new THREE.Group();
  const bg = new THREE.CylinderGeometry(rB, rB, Lb, 32); bg.rotateZ(-Math.PI / 2); bg.translate(Lb / 2, 0, 0);
  const barrel = mesh(bg, M.dark, g);
  for (const x of [0.06, Lb - 0.05]) { const r = new THREE.CylinderGeometry(rB * 1.18, rB * 1.18, 0.09, 32); r.rotateZ(-Math.PI / 2); mesh(r, M.castIron, g, x, 0, 0); }
  const rg = new THREE.CylinderGeometry(rR, rR, 1, 24); rg.translate(0, 0.5, 0); rg.rotateZ(-Math.PI / 2);
  const rod = mesh(rg, M.chrome, g);
  cylZ(0.07, 0.3, M.castIron, g, 0, 0, 0, 20);
  const tipEye = new THREE.Group(); g.add(tipEye); cylZ(0.065, 0.3, M.castIron, tipEye, 0, 0, 0, 20); rbox(0.12, 0.1, 0.12, M.castIron, tipEye, -0.08, 0, 0, 0.02);
  const o = { g, rod, tipEye, Lb, update(base, tip, z) {
    const dx = tip.x - base.x, dy = tip.y - base.y, L = Math.hypot(dx, dy);
    g.position.set(base.x, base.y, z); g.rotation.z = Math.atan2(dy, dx);
    rod.position.x = Lb - 0.3; rod.scale.x = Math.max(L - (Lb - 0.3), 0.02); tipEye.position.x = L;
  } };
  return o;
}
const RANGE = { b: [-0.3, 1.05], a: [-2.45, -0.4], k: [-1.5, 2.5] };
const dist = (c) => Math.hypot(c.base.x - c.tip.x, c.base.y - c.tip.y);
const minOf = (key, rng, cylKey) => { let m = 1e9; for (let i = 0; i <= 20; i++) { const v = rng[0] + ((rng[1] - rng[0]) * i) / 20; const p = key === 'b' ? K.pose(v, -1.3, 0.3) : key === 'a' ? K.pose(0.3, v, 0.3) : K.pose(0.3, -1.3, v); if (p[cylKey]) m = Math.min(m, dist(p[cylKey])); } return m; };
const hyd = {
  boomL: makeHydraulic(minOf('b', RANGE.b, 'boomCyl') * 0.62), boomR: makeHydraulic(minOf('b', RANGE.b, 'boomCyl') * 0.62),
  arm: makeHydraulic(minOf('a', RANGE.a, 'armCyl') * 0.6, 0.1, 0.058), bucket: makeHydraulic(minOf('k', RANGE.k, 'bucketCyl') * 0.58, 0.075, 0.045),
};
for (const k of Object.values(hyd)) { rig.add(k.g); shadowify(k.g); }

/* ───────────────────────── Poza ───────────────────────── */
const state = { sw: 0, tb: 0.35, ta: -1.5, tk: 0.9, load: 0, trackSpeed: 0 };
function applyPose() {
  const { sw, tb, ta, tk } = state;
  upper.rotation.y = sw;
  boomG.rotation.z = tb; armG.rotation.z = ta; bucketG.rotation.z = tk;
  const p = K.pose(tb, ta, tk);
  hyd.boomL.update(p.boomCyl.base, p.boomCyl.tip, -0.4); hyd.boomR.update(p.boomCyl.base, p.boomCyl.tip, 0.4);
  hyd.arm.update(p.armCyl.base, p.armCyl.tip, 0);
  if (p.lever) {
    leverG.rotation.z = p.lever.psi;
    hyd.bucket.update(p.bucketCyl.base, p.bucketCyl.tip, 0);
    const a = p.link.a, b = p.link.b;
    // spojka je dijete rukе -> računaj u lokalnim koordinatama ruke
    const qa = K.add(K.LEVER_PIVOT, K.rot(K.LEVER_Q0, p.lever.psi)), eb = p.lever.E;
    linkG.position.set((qa.x + eb.x) / 2, (qa.y + eb.y) / 2, 0); linkG.rotation.z = Math.atan2(eb.y - qa.y, eb.x - qa.x);
  }
  bucketLoad.scale.setScalar(Math.max(state.load, 0.0001)); bucketLoad.visible = state.load > 0.02;
  return p;
}

/* ───────────────────────── Automatski ciklus kopanja ───────────────────────── */
const kf = (x, y, fk, sw, load, t, dumpGrow = 0) => ({ ...K.ikLip(x, y, fk), sw, load, t, dumpGrow });
const SEQ = [
  kf(7.7, 0.55, 0.35, 0, 0, 2.2),      // dosegni
  kf(7.5, -0.05, 0.1, 0, 0, 1.2),      // zabij
  kf(6.6, -0.12, -0.6, 0, 0.7, 1.9),   // povuci
  kf(5.0, 0.1, -1.4, 0, 1, 1.7),       // zakrivi
  kf(4.3, 1.9, -1.5, 0, 1, 1.5),       // podigni
  kf(4.6, 2.0, -1.5, -1.45, 1, 3.0),   // zakreni
  kf(6.0, 1.7, 0.0, -1.45, 1, 1.2),    // izdužuj
  kf(6.4, 1.3, 1.6, -1.45, 0, 1.3, 1), // istresi
  kf(5.6, 2.2, 0.4, -0.7, 0, 1.6),     // vrati se
  kf(7.7, 0.9, 0.35, 0, 0, 2.6),
];
const ease = (t) => t * t * (3 - 2 * t);
let seqIdx = 0, seqT = 0, auto = true;
function stepAuto(dt) {
  const a = SEQ[seqIdx], b = SEQ[(seqIdx + 1) % SEQ.length];
  seqT += dt; let u = seqT / b.t; if (u >= 1) { seqIdx = (seqIdx + 1) % SEQ.length; seqT = 0; u = 0; if (b.dumpGrow) dumpPile.scale.y = Math.min(1, dumpPile.scale.y + 0.06); return stepAuto(0); }
  const e = ease(u);
  for (const k of ['sw', 'tb', 'ta', 'tk', 'load']) state[k] = a[k] + (b[k] - a[k]) * e;
}

/* ───────────────────────── UI ───────────────────────── */
const $ = (id) => document.getElementById(id);
const sliders = { sw: $('sw'), tb: $('tb'), ta: $('ta'), tk: $('tk') };
const rng = { sw: [-3.14, 3.14], tb: RANGE.b, ta: RANGE.a, tk: RANGE.k };
for (const [k, el] of Object.entries(sliders)) { el.min = rng[k][0]; el.max = rng[k][1]; el.step = 0.005; el.addEventListener('input', () => { setAuto(false); state[k] = +el.value; }); }
function syncSliders() { for (const k of Object.keys(sliders)) sliders[k].value = state[k]; }
function setAuto(v) { auto = v; $('btnAuto').classList.toggle('on', v); }
$('btnAuto').onclick = () => { setAuto(!auto); };
let driving = false, driveDir = 1;
$('btnDrive').onclick = () => { driving = !driving; $('btnDrive').classList.toggle('on', driving); if (driving) setAuto(false); };
let lights = false;
$('btnLight').onclick = () => { lights = !lights; $('btnLight').classList.toggle('on', lights); };
const views = { iso: [[13.5, 5.2, 12.5], [2.6, 1.6, 0.6]], side: [[2.4, 2.2, 17], [2.6, 1.8, 0]], front: [[17, 2.6, 1.5], [0, 1.6, 0]], cab: [[-3.4, 3.6, -3.4], [0.4, 1.9, -0.7]], top: [[3, 24, 0.1], [3, 0, 0]] };
document.querySelectorAll('[data-view]').forEach((b) => (b.onclick = () => { const v = views[b.dataset.view]; flyTo(v[0], v[1]); }));
let fly = null;
function flyTo(pos, tgt) { fly = { p0: camera.position.clone(), t0: controls.target.clone(), p1: new THREE.Vector3(...pos).add(machine.position), t1: new THREE.Vector3(...tgt).add(machine.position), u: 0 }; }
addEventListener('keydown', (e) => { if (e.key === 'h' || e.key === 'H') document.body.classList.toggle('hideui'); if (e.key === ' ') { setAuto(!auto); e.preventDefault(); } });
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

/* ───────────────────────── Petlja ───────────────────────── */
const clock = new THREE.Timer(); let lastX = 0;
const lamps = [], tails = []; let beacon = null;
scene.traverse((o) => { if (o.userData.lamp) lamps.push(o); if (o.userData.tail) tails.push(o); if (o.userData.beacon) beacon = o; });
for (const l of lamps) l.material = M.lamp.clone();
for (const l of tails) l.material = M.tail.clone();
shadowify(machine);
// ne bacaj sjenu prozirnim / decal elementima
scene.traverse((o) => { if (o.userData.noShadow) { o.castShadow = false; o.receiveShadow = false; } });
// staklo ne baca sjenu
M.glass.alphaTest = 0;
updateTracks(); applyPose(); syncSliders();
if (location.hash.includes('static')) setAuto(false);
function frame() {
  clock.update(); const dt = Math.min(clock.getDelta(), 0.05), t = clock.getElapsed();
  if (auto) stepAuto(dt);
  const p = applyPose();
  // vožnja
  let v = 0;
  if (driving) {
    v = 1.3 * driveDir; machine.position.x += v * dt;
    if (machine.position.x > 4) driveDir = -1; if (machine.position.x < -9) driveDir = 1;
  }
  if (v !== 0) {
    trackOffset -= v * dt; updateTracks();
    for (const w of wheelSpin) w.obj.rotation.z -= (v * dt) / w.r;
  }
  const dx = machine.position.x - lastX; lastX = machine.position.x;
  if (dx) { camera.position.x += dx; controls.target.x += dx; }
  sun.position.set(machine.position.x + 14, 20, 9); sun.target.position.set(machine.position.x + 2, 0, 0);
  // svjetla
  for (const l of lamps) l.material.emissiveIntensity = lights ? 6 : 0.35;
  for (const l of tails) l.material.emissiveIntensity = lights ? 3 : 0.2;
  if (beacon) M.beacon.emissiveIntensity = lights ? 1.5 + Math.sin(t * 9) * 1.4 : 0.25;
  // sliders prate stanje
  if (auto) for (const k of Object.keys(sliders)) sliders[k].value = state[k];
  if (fly) { fly.u = Math.min(1, fly.u + dt / 1.4); const e = ease(fly.u); camera.position.lerpVectors(fly.p0, fly.p1, e); controls.target.lerpVectors(fly.t0, fly.t1, e); if (fly.u >= 1) fly = null; }
  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
window.__ex = { stepAuto, state, syncSliders, setAuto, camera, controls, renderer, scene, applyPose, K, flyTo };
frame();
