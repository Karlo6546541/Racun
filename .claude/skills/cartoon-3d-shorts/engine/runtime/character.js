// Flat 2D cartoon characters living in the 3D world (billboards).
// Look: oversized white round head with a thick black outline, tiny coloured
// bean-shaped torso, black stick limbs, very expressive minimal face.
import * as THREE from 'three';
import { sampleTrack } from './util.js';

const CW = 768, CH = 1024;          // texture size; plane is 0.75*h wide, h tall
const INK = '#141414';

export const EXPRESSIONS = {
  neutral: { eyes: 'dot', brows: 0, mouth: 'flat' },
  smile: { eyes: 'dot', brows: -0.1, mouth: 'smile' },
  grin: { eyes: 'dot', brows: -0.15, mouth: 'grin' },
  smirk: { eyes: 'half', brows: 0.25, browTilt: 1, mouth: 'smirk' },
  smug: { eyes: 'half', brows: -0.2, mouth: 'smirk' },
  shock: { eyes: 'wide', brows: -0.6, mouth: 'o' },
  scared: { eyes: 'wide', brows: -0.5, mouth: 'wavy', sweat: true },
  worried: { eyes: 'dot', brows: -0.45, mouth: 'wavy', sweat: true },
  sad: { eyes: 'dot', brows: -0.5, mouth: 'frown' },
  angry: { eyes: 'dot', brows: 0.6, mouth: 'frown', red: true },
  furious: { eyes: 'angry', brows: 0.8, mouth: 'shout', red: true },
  laugh: { eyes: 'closed', brows: -0.2, mouth: 'laugh' },
  happy: { eyes: 'closed', brows: -0.2, mouth: 'smile' },
  confused: { eyes: 'dot', brows: 0.3, browTilt: 1, mouth: 'wavy' },
  determined: { eyes: 'half', brows: 0.45, mouth: 'flat' },
  sleepy: { eyes: 'closed', brows: 0, mouth: 'flat' },
  talk: { eyes: 'dot', brows: -0.05, mouth: 'open' },
};

function drawCharacter(g, o) {
  g.clearRect(0, 0, CW, CH);
  g.lineCap = 'round'; g.lineJoin = 'round';
  const cx = CW / 2, headR = 175, headY = 250;
  const torsoTop = 440, torsoBot = 690, torsoW = 205;
  const e = EXPRESSIONS[o.expr] || EXPRESSIONS.neutral;
  const mouth = o.mouthOpen && e.mouth !== 'o' && e.mouth !== 'laugh' && e.mouth !== 'shout' ? 'open' : e.mouth;

  // legs (behind torso)
  g.strokeStyle = INK; g.lineWidth = 15;
  const legs = legPose(o.legs, o.walkPhase);
  for (const L of legs) { g.beginPath(); g.moveTo(cx + L[0], torsoBot - 20); g.quadraticCurveTo(cx + L[2], (torsoBot + 1000) / 2, cx + L[1], L[3]); g.stroke();
    g.beginPath(); g.ellipse(cx + L[1] + (L[1] > 0 ? 10 : -10) * (o.legs === 'sit' ? 0 : 1), L[3], 20, 10, 0, 0, Math.PI * 2); g.fillStyle = INK; g.fill(); }

  // arms
  const arms = armPose(o.arms, o.armPhase);
  g.lineWidth = 14;
  for (const A of arms) {
    g.beginPath(); g.moveTo(cx + A[0], torsoTop + 50); g.quadraticCurveTo(cx + A[2], A[3], cx + A[4], A[5]); g.stroke();
    g.beginPath(); g.arc(cx + A[4], A[5], 15, 0, Math.PI * 2); g.fillStyle = INK; g.fill();
  }

  // torso: bean with outline
  g.beginPath();
  g.moveTo(cx - torsoW * 0.36, torsoTop);
  g.bezierCurveTo(cx - torsoW * 0.62, torsoTop + 40, cx - torsoW * 0.58, torsoBot - 10, cx - torsoW * 0.3, torsoBot);
  g.lineTo(cx + torsoW * 0.3, torsoBot);
  g.bezierCurveTo(cx + torsoW * 0.58, torsoBot - 10, cx + torsoW * 0.62, torsoTop + 40, cx + torsoW * 0.36, torsoTop);
  g.closePath();
  g.fillStyle = o.body; g.fill();
  g.save(); g.clip();
  if (o.outfit === 'uniform') {  // pockets, buttons, belt (soldier)
    g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 5;
    g.strokeRect(cx - 70, torsoTop + 45, 50, 38); g.strokeRect(cx + 20, torsoTop + 45, 50, 38);
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(cx - torsoW, torsoTop + 140, torsoW * 2, 26);
    for (let i = 0; i < 6; i++) { g.strokeRect(cx - 85 + i * 29, torsoTop + 132, 22, 40); }
    for (let y = torsoTop + 30; y < torsoBot; y += 50) { g.beginPath(); g.arc(cx, y, 6, 0, 7); g.fill(); }
  } else if (o.outfit === 'vest') {   // hi-vis vest
    g.fillStyle = '#e8ff3a'; g.fillRect(cx - torsoW, torsoTop, torsoW * 2, torsoBot - torsoTop);
    g.fillStyle = '#c9cfd6'; g.fillRect(cx - torsoW, torsoTop + 115, torsoW * 2, 22); g.fillRect(cx - torsoW, torsoTop + 170, torsoW * 2, 22);
    g.fillStyle = o.body; g.fillRect(cx - 18, torsoTop, 36, torsoBot - torsoTop);
  } else if (o.outfit === 'suit') {
    g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(cx - 40, torsoTop); g.lineTo(cx, torsoTop + 110); g.lineTo(cx + 40, torsoTop); g.fill();
    g.fillStyle = o.tie || '#c0283a'; g.beginPath(); g.moveTo(cx - 10, torsoTop + 10); g.lineTo(cx + 10, torsoTop + 10); g.lineTo(cx + 14, torsoTop + 120); g.lineTo(cx, torsoTop + 140); g.lineTo(cx - 14, torsoTop + 120); g.fill();
  } else if (o.outfit === 'tag') {      // name tag patch
    g.fillStyle = '#ffffff'; g.fillRect(cx + 25, torsoTop + 50, 55, 30);
  }
  g.restore();
  g.strokeStyle = INK; g.lineWidth = 11; g.stroke();

  // head
  g.beginPath(); g.arc(cx, headY, headR, 0, Math.PI * 2);
  g.fillStyle = o.skin; g.fill();
  if (e.red) { const gr = g.createLinearGradient(0, headY - headR, 0, headY + headR); gr.addColorStop(0, 'rgba(230,40,30,0.55)'); gr.addColorStop(0.6, 'rgba(230,40,30,0)'); g.fillStyle = gr; g.fill(); }
  g.lineWidth = 13; g.strokeStyle = INK; g.stroke();

  drawFace(g, cx + (o.look || 0) * 22, headY + 20, e, mouth, o);
  drawHat(g, o, cx, headY, headR);
}

function drawFace(g, x, y, e, mouth, o) {
  g.strokeStyle = INK; g.fillStyle = INK; g.lineWidth = 9;
  const ex = 52, ey = y - 18;
  // brows
  const b = e.brows || 0;
  for (const s of [-1, 1]) {
    const tilt = e.browTilt && s === 1 ? -0.5 : 0;
    g.beginPath(); g.moveTo(x + s * (ex + 28), ey - 52 - (b < 0 ? -b * 10 : 0) + (tilt * 20));
    g.lineTo(x + s * (ex - 26), ey - 52 + b * 26 + tilt * 30); g.stroke();
  }
  // eyes
  for (const s of [-1, 1]) {
    const px = x + s * ex;
    switch (e.eyes) {
      case 'wide': g.lineWidth = 7; g.beginPath(); g.arc(px, ey, 26, 0, 7); g.fillStyle = '#fff'; g.fill(); g.stroke(); g.fillStyle = INK; g.beginPath(); g.arc(px + (o.look || 0) * 6, ey + 2, 8, 0, 7); g.fill(); break;
      case 'closed': g.lineWidth = 9; g.beginPath(); g.arc(px, ey + 8, 18, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); break;
      case 'half': g.beginPath(); g.ellipse(px, ey + 4, 13, 9, 0, 0, 7); g.fill(); g.lineWidth = 7; g.beginPath(); g.moveTo(px - 22, ey - 4); g.lineTo(px + 22, ey - 4); g.stroke(); break;
      case 'angry': g.beginPath(); g.ellipse(px, ey + 4, 12, 11, 0, 0, 7); g.fill(); break;
      default: g.beginPath(); g.ellipse(px, ey, 11, 15, 0, 0, 7); g.fill();
    }
  }
  // mouth
  const my = y + 70; g.lineWidth = 9; g.strokeStyle = INK;
  switch (mouth) {
    case 'smile': g.beginPath(); g.arc(x, my - 30, 45, Math.PI * 0.2, Math.PI * 0.8); g.stroke(); break;
    case 'grin': case 'laugh': g.beginPath(); g.moveTo(x - 60, my - 12); g.quadraticCurveTo(x, my + (mouth === 'laugh' ? 75 : 55), x + 60, my - 12); g.closePath();
      g.fillStyle = mouth === 'laugh' ? '#5a1a1a' : '#fff'; g.fill(); g.stroke();
      if (mouth === 'grin') { g.lineWidth = 4; g.beginPath(); g.moveTo(x - 55, my + 4); g.quadraticCurveTo(x, my + 20, x + 55, my + 4); g.stroke(); } break;
    case 'smirk': g.beginPath(); g.moveTo(x - 35, my + 4); g.quadraticCurveTo(x + 10, my + 14, x + 42, my - 12); g.stroke(); break;
    case 'frown': g.beginPath(); g.arc(x, my + 38, 38, Math.PI * 1.2, Math.PI * 1.8); g.stroke(); break;
    case 'o': g.beginPath(); g.ellipse(x, my + 6, 20, 28, 0, 0, 7); g.fillStyle = '#3a1010'; g.fill(); g.stroke(); break;
    case 'shout': g.beginPath(); g.ellipse(x, my + 8, 40, 30, 0, 0, 7); g.fillStyle = '#3a1010'; g.fill(); g.stroke(); g.fillStyle = '#fff'; g.fillRect(x - 30, my - 18, 60, 10); break;
    case 'open': g.beginPath(); g.ellipse(x, my + 4, 26, 18, 0, 0, 7); g.fillStyle = '#3a1010'; g.fill(); g.stroke(); break;
    case 'wavy': g.beginPath(); g.moveTo(x - 40, my); for (let i = 1; i <= 4; i++) g.lineTo(x - 40 + i * 20, my + (i % 2 ? -8 : 8)); g.stroke(); break;
    default: g.beginPath(); g.moveTo(x - 30, my); g.lineTo(x + 30, my); g.stroke();
  }
  if (o.mustache) { g.fillStyle = INK; g.beginPath(); g.ellipse(x - 22, my - 22, 22, 9, 0.25, 0, 7); g.ellipse(x + 22, my - 22, 22, 9, -0.25, 0, 7); g.fill(); }
  if (e.sweat || o.sweat) { g.fillStyle = '#6ec6ff'; g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.moveTo(x + 130, y - 120); g.quadraticCurveTo(x + 152, y - 80, x + 130, y - 70); g.quadraticCurveTo(x + 108, y - 80, x + 130, y - 120); g.fill(); g.stroke(); }
  if (o.glasses) { g.lineWidth = 6; g.strokeStyle = INK; for (const s of [-1, 1]) { g.beginPath(); g.arc(x + s * ex, ey, 30, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(x - 22, ey); g.lineTo(x + 22, ey); g.stroke(); }
}

function drawHat(g, o, cx, hy, r) {
  const c = o.hatColor;
  g.strokeStyle = INK; g.lineWidth = 11;
  switch (o.hat) {
    case 'helmet': { // wide-brim steel helmet
      g.fillStyle = c || '#5d6b3a';
      g.beginPath(); g.ellipse(cx, hy - r * 0.62, r * 1.28, r * 0.24, 0, 0, Math.PI * 2); g.fill(); g.stroke();
      g.beginPath(); g.ellipse(cx, hy - r * 0.68, r * 0.82, r * 0.62, 0, Math.PI, 0); g.closePath(); g.fill(); g.stroke(); break;
    }
    case 'stahlhelm': {
      g.fillStyle = c || '#7a8590';
      g.beginPath(); g.moveTo(cx - r * 1.08, hy - r * 0.2); g.quadraticCurveTo(cx - r * 1.1, hy - r * 1.25, cx, hy - r * 1.22); g.quadraticCurveTo(cx + r * 1.1, hy - r * 1.25, cx + r * 1.08, hy - r * 0.2);
      g.lineTo(cx + r * 0.95, hy - r * 0.38); g.lineTo(cx - r * 0.95, hy - r * 0.38); g.closePath(); g.fill(); g.stroke(); break;
    }
    case 'cap': {
      g.fillStyle = c || '#d23a3a';
      g.beginPath(); g.ellipse(cx, hy - r * 0.6, r * 0.88, r * 0.55, 0, Math.PI, 0); g.closePath(); g.fill(); g.stroke();
      g.beginPath(); g.ellipse(cx + r * 0.55, hy - r * 0.6, r * 0.6, r * 0.13, 0.08, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = '#fff'; g.fillRect(cx - r * 0.5, hy - r * 0.95, r * 0.6, r * 0.22); break;
    }
    case 'police': {
      g.fillStyle = c || '#f2f2f2';
      g.beginPath(); g.moveTo(cx - r * 0.95, hy - r * 0.62); g.quadraticCurveTo(cx, hy - r * 1.35, cx + r * 0.95, hy - r * 0.62); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = INK; g.fillRect(cx - r * 0.82, hy - r * 0.72, r * 1.64, r * 0.16);
      g.beginPath(); g.ellipse(cx, hy - r * 0.55, r * 0.75, r * 0.12, 0, 0, Math.PI); g.fill();
      g.fillStyle = '#e5b830'; g.beginPath(); g.arc(cx, hy - r * 0.9, r * 0.1, 0, 7); g.fill(); break;
    }
    case 'cowboy': {
      g.fillStyle = c || '#7a4f2a';
      g.beginPath(); g.ellipse(cx, hy - r * 0.62, r * 1.35, r * 0.22, 0, 0, 7); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(cx - r * 0.65, hy - r * 0.62); g.lineTo(cx - r * 0.55, hy - r * 1.3); g.quadraticCurveTo(cx, hy - r * 1.1, cx + r * 0.55, hy - r * 1.3); g.lineTo(cx + r * 0.65, hy - r * 0.62); g.closePath(); g.fill(); g.stroke(); break;
    }
    case 'hair': {
      g.fillStyle = c || '#7a4a22';
      g.beginPath(); g.moveTo(cx - r * 0.9, hy - r * 0.35);
      for (let i = 0; i <= 8; i++) { const a = Math.PI + (i / 8) * Math.PI; g.lineTo(cx + Math.cos(a) * r * (1.02 + (i % 2) * 0.12), hy - r * 0.15 + Math.sin(a) * r * (1.0 + (i % 2) * 0.1)); }
      g.quadraticCurveTo(cx, hy - r * 0.55, cx - r * 0.9, hy - r * 0.35); g.fill(); g.stroke(); break;
    }
    case 'bun': {
      g.fillStyle = c || '#6a3e1f';
      g.beginPath(); g.ellipse(cx, hy - r * 0.55, r * 0.98, r * 0.5, 0, Math.PI, 0); g.fill(); g.stroke();
      g.beginPath(); g.arc(cx, hy - r * 1.12, r * 0.28, 0, 7); g.fill(); g.stroke(); break;
    }
    case 'pickelhaube': {
      g.fillStyle = c || '#1d1d22';
      g.beginPath(); g.ellipse(cx, hy - r * 0.55, r * 0.95, r * 0.62, 0, Math.PI, 0); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#d9b24a'; g.beginPath(); g.moveTo(cx - r * 0.12, hy - r * 1.12); g.lineTo(cx, hy - r * 1.6); g.lineTo(cx + r * 0.12, hy - r * 1.12); g.closePath(); g.fill(); g.stroke(); break;
    }
    case 'headset': {
      g.lineWidth = 12; g.beginPath(); g.arc(cx, hy, r * 1.04, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
      g.fillStyle = '#333'; g.fillRect(cx - r * 1.12, hy - 30, 34, 70); g.fillRect(cx + r * 1.12 - 34, hy - 30, 34, 70);
      g.beginPath(); g.moveTo(cx - r * 1.0, hy + 30); g.quadraticCurveTo(cx - r * 0.8, hy + r * 0.7, cx - r * 0.35, hy + r * 0.62); g.stroke(); break;
    }
    default: break;
  }
}

// returns [[hipX, footX, kneeCtrlX, footY], ...]
function legPose(kind, ph = 0) {
  if (kind === 'sit') return [[-40, -120, -120, 720], [40, 120, 120, 720]];
  if (kind === 'walk') { const s = Math.sin(ph * Math.PI * 2) * 70; return [[-38, -38 + s, -38 + s * 0.3, 1000 - Math.max(0, -Math.cos(ph * Math.PI * 2)) * 22], [38, 38 - s, 38 - s * 0.3, 1000 - Math.max(0, Math.cos(ph * Math.PI * 2)) * 22]]; }
  if (kind === 'run') { const s = Math.sin(ph * Math.PI * 2) * 120; return [[-38, -38 + s, -38 + s * 0.6 + 40, 985], [38, 38 - s, 38 - s * 0.6 + 40, 985]]; }
  return [[-38, -55, -40, 1000], [38, 55, 40, 1000]];
}
// returns [[shoulderX, _, ctrlX, ctrlY, handX, handY], ...]
function armPose(kind, ph = 0) {
  const T = 490;
  switch (kind) {
    case 'up': return [[-95, 0, -200, 330, -190, 200], [95, 0, 200, 330, 190, 200]];
    case 'hips': return [[-95, 0, -200, 560, -110, 640], [95, 0, 200, 560, 110, 640]];
    case 'wave': { const w = Math.sin(ph * Math.PI * 2) * 50; return [[-95, 0, -150, 620, -140, 700], [95, 0, 230, 380, 210 + w, 230]]; }
    case 'point': return [[-95, 0, -150, 620, -140, 700], [95, 0, 250, T, 360, T - 30]];
    case 'pointLeft': return [[-95, 0, -250, T, -360, T - 30], [95, 0, 150, 620, 140, 700]];
    case 'hold': return [[-95, 0, -150, 600, -60, 590], [95, 0, 150, 600, 60, 590]];
    case 'shrug': return [[-95, 0, -220, 520, -230, 420], [95, 0, 220, 520, 230, 420]];
    case 'think': return [[-95, 0, -150, 620, -140, 700], [95, 0, 200, 560, 70, 420]];
    case 'binoculars': return [[-95, 0, -170, 470, -60, 260], [95, 0, 170, 470, 60, 260]];
    case 'run': { const s = Math.sin(ph * Math.PI * 2) * 80; return [[-95, 0, -170, 560, -150 + s, 650], [95, 0, 170, 560, 150 + s, 650]]; }
    default: return [[-95, 0, -150, 620, -140, 700], [95, 0, 150, 620, 140, 700]];
  }
}

export class Character {
  constructor(c) {
    this.c = c;
    this.h = c.height || 1.8;
    this.canvas = document.createElement('canvas'); this.canvas.width = CW; this.canvas.height = CH;
    this.g = this.canvas.getContext('2d');
    this.cache = new Map();
    this.mat = new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, toneMapped: false });
    this.mat.color.setScalar(c.brightness ?? 1.55);  // ACES maps 1.55 to ~white; bloom threshold sits above it
    const geo = new THREE.PlaneGeometry(this.h * CW / CH, this.h); geo.translate(0, this.h / 2, 0);
    this.plane = new THREE.Mesh(geo, this.mat);
    this.plane.renderOrder = 2;
    // the sprite casts a real shadow through its alpha
    this.plane.castShadow = true;
    this.plane.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaTest: 0.3 });
    this.root = new THREE.Group(); this.root.add(this.plane);
    const blob = new THREE.Mesh(new THREE.CircleGeometry(this.h * 0.22, 24), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false }));
    blob.rotation.x = -Math.PI / 2; blob.position.y = 0.02; blob.scale.y = 0.5; this.root.add(blob);
    this.base = { pos: c.pos || [0, 0, 0], rot: [0, 0, 0], scale: c.scale ?? 1 };
  }
  stateAt(t) {
    const c = this.c;
    const pick = (track, key, def) => { let v = def; for (const k of track || []) if (t >= k.t) v = k[key]; return v; };
    const inRange = r => (r || []).some(([a, b]) => t >= a && t < b);
    const walking = inRange(c.walk), running = inRange(c.run), talking = inRange(c.talk);
    const ph = Math.floor(t * (running ? 10 : 6)) % 4 / 4;
    return {
      expr: pick(c.expr, 'e', c.face || 'neutral'),
      arms: running ? 'run' : pick(c.pose, 'arms', c.arms || 'down'),
      legs: running ? 'run' : walking ? 'walk' : pick(c.pose, 'legs', c.legs || 'stand'),
      walkPhase: ph, armPhase: Math.floor(t * 8) % 4 / 4,
      mouthOpen: talking && Math.floor(t * 9) % 2 === 0,
      look: pick(c.lookTrack, 'v', c.look || 0),
      body: c.body || '#3b8f6a', skin: c.skin || '#ffffff', outfit: c.outfit, hat: c.hat, hatColor: c.hatColor,
      mustache: c.mustache, glasses: c.glasses, sweat: c.sweat, tie: c.tie,
      bob: walking ? Math.abs(Math.sin(t * 6 * Math.PI)) * 0.05 : running ? Math.abs(Math.sin(t * 10 * Math.PI)) * 0.09 : Math.sin(t * 2.1 + (c.seed || 0)) * 0.012,
    };
  }
  update(t, camera) {
    const c = this.c, s = this.stateAt(t);
    const key = [s.expr, s.arms, s.legs, s.walkPhase, s.armPhase, s.mouthOpen, s.look].join('|');
    let tex = this.cache.get(key);
    if (!tex) {
      drawCharacter(this.g, s);
      const cv = document.createElement('canvas'); cv.width = CW; cv.height = CH; cv.getContext('2d').drawImage(this.canvas, 0, 0);
      tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
      this.cache.set(key, tex);
    }
    if (this.mat.map !== tex) { this.mat.map = tex; this.mat.needsUpdate = true; }
    let st = { pos: this.base.pos, rot: [0, 0, 0], scale: this.base.scale };
    if (c.anim) st = sampleTrack(c.anim, t, st);
    this.root.position.set(st.pos[0], st.pos[1], st.pos[2]);
    this.plane.position.y = s.bob;
    // squash & stretch around feet when scale animates
    this.root.scale.setScalar(Math.max(0.0001, st.scale));
    this.root.visible = st.scale > 0.001 && !(c.show != null && t < c.show) && !(c.hide != null && t >= c.hide);
    // billboard around Y so the flat character always faces the camera
    const dx = camera.position.x - st.pos[0], dz = camera.position.z - st.pos[2];
    this.plane.rotation.y = Math.atan2(dx, dz);
    this.plane.rotation.z = THREE.MathUtils.degToRad(st.rot[2] || 0);
    const facing = (() => { let f = c.facing || 1; for (const k of c.faceTrack || []) if (t >= k.t) f = k.v; return f; })();
    this.plane.scale.x = facing;
  }
}
