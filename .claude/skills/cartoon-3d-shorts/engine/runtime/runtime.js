// Deterministic Three.js runtime for vertical 3D cartoon shorts.
// The page exposes window.setup(spec) and window.renderFrame(i) -> JPEG data URL.
// Nothing here depends on wall-clock time: frame i always renders identically.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { buildProp } from './props.js';
import { Character } from './character.js';
import { FX } from './fx.js';
import { WORLD_PRESETS, buildSky, buildGround, buildGrass } from './world.js';
import { ease, lerp, lerp3, catmull3, sampleTrack } from './util.js';

const S = {};               // runtime state
window.__ready = false;

window.setup = async function setup(spec) {
  S.spec = spec;
  const W = spec.width || 720, H = spec.height || 1280;
  S.W = W; S.H = H; S.fps = spec.fps || 30;

  // WebGL renderer (offscreen size = output size)
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = (spec.world && spec.world.exposure) || 1.0;
  document.body.appendChild(renderer.domElement);
  S.renderer = renderer;

  const scene = new THREE.Scene();
  S.scene = scene;
  const wp = Object.assign({}, WORLD_PRESETS[(spec.world && spec.world.preset) || 'golden_hour'], spec.world || {});
  S.world = wp;
  scene.fog = new THREE.FogExp2(new THREE.Color(wp.fogColor), wp.fog);

  // Lights: warm low sun with soft shadows + sky/ground hemisphere fill
  const sunDir = new THREE.Vector3(...wp.sunDir).normalize();
  const sun = new THREE.DirectionalLight(new THREE.Color(wp.sunColor), wp.sunIntensity);
  sun.position.copy(sunDir.clone().multiplyScalar(80));
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera; sc.left = -45; sc.right = 45; sc.top = 45; sc.bottom = -45; sc.near = 1; sc.far = 220;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  scene.add(sun); scene.add(sun.target);
  S.sun = sun; S.sunDir = sunDir;
  scene.add(new THREE.HemisphereLight(new THREE.Color(wp.skyLight), new THREE.Color(wp.groundLight), wp.hemiIntensity));

  S.sky = buildSky(wp, sunDir); scene.add(S.sky);
  if (wp.ground !== 'none') {
    S.ground = buildGround(wp); scene.add(S.ground);
    if (wp.grass) { S.grass = buildGrass(wp); scene.add(S.grass); }
  }

  // Props and characters
  S.objects = {};
  S.animated = [];
  for (const p of spec.props || []) {
    const obj = buildProp(p, wp);
    obj.userData.spec = p;
    scene.add(obj);
    if (p.id) S.objects[p.id] = obj;
    S.animated.push(obj);
  }
  S.chars = [];
  for (const c of spec.characters || []) {
    const ch = new Character(c);
    scene.add(ch.root);
    if (c.id) S.objects[c.id] = ch.root;
    S.chars.push(ch);
  }
  S.fx = new FX(scene, spec.fx || []);

  // Camera
  S.camera = new THREE.PerspectiveCamera(40, W / H, 0.1, 2000);
  S.keys = (spec.camera || []).slice().sort((a, b) => a.t - b.t);
  if (!S.keys.length) S.keys = [{ t: 0, pos: [0, 2, 10], look: [0, 1.5, 0], fov: 40 }];

  // Post-processing: bloom + depth of field + colour grade
  const post = Object.assign({ bloom: 0.4, bloomRadius: 0.6, bloomThreshold: 1.75, dof: true, aperture: 0.00035, maxblur: 0.006,
    saturation: 1.18, contrast: 1.08, vignette: 0.32, warmth: 0.04 }, spec.post || {});
  S.post = post;
  const composer = new EffectComposer(renderer);
  composer.setPixelRatio(1); composer.setSize(W, H);
  composer.addPass(new RenderPass(scene, S.camera));
  if (post.dof) {
    S.bokeh = new BokehPass(scene, S.camera, { focus: 10, aperture: post.aperture, maxblur: post.maxblur });
    composer.addPass(S.bokeh);
  }
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), post.bloom, post.bloomRadius, post.bloomThreshold));
  composer.addPass(new OutputPass());
  composer.addPass(new ShaderPass(gradeShader(post)));
  S.composer = composer;

  // 2D compositor: motion-blur accumulation, dissolves, captions
  S.out = document.createElement('canvas'); S.out.width = W; S.out.height = H;
  S.ctx = S.out.getContext('2d');
  S.tmp = document.createElement('canvas'); S.tmp.width = W; S.tmp.height = H;
  S.tctx = S.tmp.getContext('2d');
  S.captions = buildCaptions(spec);
  await document.fonts.load('900 40px Caption');
  await document.fonts.load('800 40px Caption');

  S.duration = spec.duration || Math.max(...S.keys.map(k => k.t), ...(S.captions.map(c => c.e)), 1);
  S.events = collectAudioEvents(spec);
  window.__ready = true;
  return { duration: S.duration, frames: Math.ceil(S.duration * S.fps), events: S.events, captions: S.captions };
};

// ---------------------------------------------------------------- camera
function camAt(t) {
  // Keyframe = the pose the camera ARRIVES at, at time t.
  //   dur    : length of the move into this key (default: the whole gap). Before the
  //            move starts, the camera holds the previous key and keeps drifting.
  //   ease   : easing of the move ; via: [x,y,z] bends the path (arcs, fly-overs)
  //   cut    : hard cut to this pose ; dissolve: seconds of cross-fade from the previous shot
  const K = S.keys;
  if (t <= K[0].t) return poseOf(K[0], 0);
  let i = K.length - 1;
  for (let j = 0; j < K.length - 1; j++) if (t < K[j + 1].t) { i = j; break; }
  const a = K[i];
  if (i === K.length - 1) return poseOf(a, t - a.t);
  const b = K[i + 1];
  if (b.cut) return poseOf(a, t - a.t);
  const dur = Math.min(b.dur || (b.t - a.t), b.t - a.t);
  const t0 = b.t - dur;
  if (t < t0) return poseOf(a, t - a.t);
  const pa = poseOf(a, t0 - a.t), pb = endPose(b);
  const u = ease(b.ease || 'inOutCubic', (t - t0) / dur);
  let pos, look;
  if (b.via) { const v = b.via, q = (x, y, z) => (1 - u) * (1 - u) * x + 2 * (1 - u) * u * y + u * u * z;
    pos = [0, 1, 2].map(k => q(pa.pos[k], v[k], pb.pos[k])); }
  else pos = lerp3(pa.pos, pb.pos, u);
  look = b.lookVia ? [0, 1, 2].map(k => (1 - u) * (1 - u) * pa.look[k] + 2 * (1 - u) * u * b.lookVia[k] + u * u * pb.look[k]) : lerp3(pa.look, pb.look, u);
  // instantaneous speed (for motion blur): derivative of the eased curve
  const du = (ease(b.ease || 'inOutCubic', Math.min(1, (t - t0) / dur + 0.01)) - ease(b.ease || 'inOutCubic', Math.max(0, (t - t0) / dur - 0.01))) / (0.02 * dur);
  const len = dist(pa.pos, pb.pos) + (b.via ? 0.3 * (dist(pa.pos, b.via) + dist(b.via, pb.pos) - dist(pa.pos, pb.pos)) : 0);
  const turn = Math.acos(Math.max(-1, Math.min(1, dirDot(pa, pb))));
  return { pos, look, fov: lerp(pa.fov, pb.fov, u), roll: lerp(pa.roll, pb.roll, u), speed: (len + turn * 12) * du, moveDur: dur };
}
function dirDot(a, b) {
  const d1 = [a.look[0] - a.pos[0], a.look[1] - a.pos[1], a.look[2] - a.pos[2]], d2 = [b.look[0] - b.pos[0], b.look[1] - b.pos[1], b.look[2] - b.pos[2]];
  const n1 = Math.hypot(...d1) || 1, n2 = Math.hypot(...d2) || 1;
  return (d1[0] * d2[0] + d1[1] * d2[1] + d1[2] * d2[2]) / n1 / n2;
}
function endPose(k) { return { pos: k.pos, look: k.look || [0, 1, 0], fov: k.fov || 40, roll: k.roll || 0 }; }
function poseOf(k, dt) {
  const d = k.drift || [0, 0, 0];
  const dl = k.driftLook || d;
  return { pos: [k.pos[0] + d[0] * dt, k.pos[1] + d[1] * dt, k.pos[2] + d[2] * dt],
           look: [(k.look || [0, 1, 0])[0] + dl[0] * dt, (k.look || [0, 1, 0])[1] + dl[1] * dt, (k.look || [0, 1, 0])[2] + dl[2] * dt],
           fov: (k.fov || 40) + (k.driftFov || 0) * dt, roll: k.roll || 0, speed: Math.hypot(...d) };
}
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

function shakeAt(t) {
  let x = 0, y = 0, r = 0;
  for (const s of S.spec.shake || []) {
    const dt = t - s.t; const dur = s.dur || 0.35;
    if (dt < 0 || dt > dur) continue;
    const k = (1 - dt / dur) ** 2 * (s.amp || 0.15);
    x += Math.sin(dt * 71.0 + s.t) * k; y += Math.sin(dt * 53.0 + 1.3) * k; r += Math.sin(dt * 37.0) * k * 0.15;
  }
  const hh = S.spec.handheld || 0;               // gentle constant float, like a stabilised drone
  x += (Math.sin(t * 1.3) + Math.sin(t * 2.9) * 0.5) * hh; y += (Math.sin(t * 1.7 + 2) + Math.sin(t * 3.7) * 0.4) * hh;
  return { x, y, r };
}

function applyCamera(t) {
  const p = camAt(t), sh = shakeAt(t), cam = S.camera;
  cam.position.set(...p.pos);
  cam.fov = p.fov; cam.updateProjectionMatrix();
  cam.up.set(0, 1, 0);
  cam.lookAt(...p.look);
  cam.translateX(sh.x); cam.translateY(sh.y);
  cam.rotateZ(THREE.MathUtils.degToRad(p.roll) + sh.r);
  if (S.bokeh) {
    const focus = S.spec.focus != null ? S.spec.focus : dist(p.pos, p.look);
    S.bokeh.uniforms.focus.value = focus;
  }
  // keep the shadow frustum centred on what the camera looks at
  const L = new THREE.Vector3(...p.look);
  S.sun.target.position.copy(L); S.sun.position.copy(L).add(S.sunDir.clone().multiplyScalar(80));
  return p;
}

// ---------------------------------------------------------------- objects
function animateObjects(t) {
  for (const obj of S.animated) {
    const p = obj.userData.spec;
    const base = obj.userData.base;
    let pos = base.pos.slice(), rot = base.rot.slice(), scl = base.scale;
    let vis = true;
    if (p.anim && p.anim.length) {
      const st = sampleTrack(p.anim, t, { pos: base.pos, rot: base.rot, scale: base.scale });
      pos = st.pos; rot = st.rot; scl = st.scale;
    }
    if (p.spin) rot[1] += p.spin * t;
    if (p.show != null && t < p.show) vis = false;
    if (p.hide != null && t >= p.hide) vis = false;
    obj.visible = vis && scl > 0.0001;
    obj.position.set(...pos);
    obj.rotation.set(THREE.MathUtils.degToRad(rot[0]), THREE.MathUtils.degToRad(rot[1]), THREE.MathUtils.degToRad(rot[2]));
    obj.scale.setScalar(Math.max(scl, 0.0001));
    if (obj.userData.tick) obj.userData.tick(t);
  }
  for (const ch of S.chars) ch.update(t, S.camera);
}
// ---------------------------------------------------------------- captions
function buildCaptions(spec) {
  const c = spec.captions || {};
  if (c.words) return c.words.map(w => ({ w: w.w, s: w.s, e: w.e }));
  if (!c.text) return [];
  // No timings given: chunk 1-2 words, ~195 wpm (measured on the reference shorts)
  const words = c.text.split(/\s+/).filter(Boolean);
  const wpm = c.wpm || 195; const per = 60 / wpm; let t = c.start || 0.1;
  const out = [];
  for (let i = 0; i < words.length;) {
    const w = words[i];
    const pair = (w.length <= 3 && words[i + 1] && !/[.,!?]$/.test(w)) ? 2 : 1;   // short words pair up ("a tree", "the city")
    const chunk = words.slice(i, i + pair).join(' ');
    const dur = per * pair * (/[.!?]$/.test(chunk) ? 1.6 : /,$/.test(chunk) ? 1.25 : 1);
    out.push({ w: chunk, s: t, e: t + dur }); t += dur; i += pair;
  }
  return out;
}
function drawCaption(ctx, t) {
  const st = Object.assign({ y: 0.705, size: 0.056, weight: 900, stroke: 0.2, uppercase: false, pop: false }, (S.spec.captions || {}).style || {});
  const cap = S.captions.find(c => t >= c.s && t < c.e);
  if (!cap) return;
  const txt = st.uppercase ? cap.w.toUpperCase() : cap.w;
  let size = S.W * st.size;
  if (st.pop) { const k = Math.min(1, (t - cap.s) / 0.08); size *= 0.85 + 0.15 * ease('outBack', k); }
  ctx.save();
  ctx.font = `${st.weight} ${size}px Caption`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const x = S.W / 2, y = S.H * st.y;
  ctx.lineJoin = 'round'; ctx.miterLimit = 2;
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = size * 0.12; ctx.shadowOffsetY = size * 0.05;
  ctx.strokeStyle = '#000'; ctx.lineWidth = size * st.stroke; ctx.strokeText(txt, x, y);
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = st.color || '#fff'; ctx.fillText(txt, x, y);
  ctx.restore();
}

// ---------------------------------------------------------------- audio cue list
function collectAudioEvents(spec) {
  const ev = [];
  const auto = (spec.audio || {}).autoSfx !== false;
  if (auto) {
    const K = S.keys;
    for (let i = 0; i < K.length - 1; i++) {
      const a = K[i], b = K[i + 1];
      if (b.cut) { if (b.sfx !== false) ev.push({ t: b.t, type: b.sfx || 'cut_hit', gain: -12 }); continue; }
      if (b.whoosh === false) continue;
      const dur = Math.min(b.dur || (b.t - a.t), b.t - a.t);
      const turn = Math.acos(Math.max(-1, Math.min(1, dirDot(endPose(a), endPose(b)))));
      const sp = (dist(a.pos, b.pos) + turn * 12) / dur;
      if (b.whoosh || sp > 8) ev.push({ t: Math.max(0, b.t - dur - 0.08), type: dur < 0.55 ? 'whoosh_fast' : dur > 1.4 ? 'whoosh_long' : 'whoosh', gain: sp > 25 ? -5 : -8 });
    }
    for (const s of spec.shake || []) if ((s.amp || 0.15) >= 0.12 && s.sfx !== false) ev.push({ t: s.t, type: s.sfx || 'impact', gain: -3 });
    for (const f of spec.fx || []) if (f.sfx) ev.push({ t: f.t, type: f.sfx, gain: f.gain || -5 });
    for (const p of [...(spec.props || []), ...(spec.characters || [])])
      for (const k of p.anim || []) if (k.sfx) ev.push({ t: k.from != null ? k.from : k.t, type: k.sfx, gain: k.gain || -6 });
  }
  for (const e of (spec.audio || {}).sfx || []) ev.push(e);
  return ev.sort((a, b) => a.t - b.t);
}

// ---------------------------------------------------------------- frame
function renderScene(t) {
  animateObjects(t);
  S.fx.update(t, S.camera);
  S.sky.position.copy(S.camera.position);
  if (S.sky.material.uniforms) S.sky.material.uniforms.uTime.value = t;
  S.composer.render();
}

window.renderFrame = function renderFrame(i) {
  const t = i / S.fps;
  const ctx = S.ctx;
  // motion blur: average sub-frames when the camera moves fast (180° shutter)
  const p = camAt(t);
  const mb = S.spec.motionBlur === false ? 1 : (p.speed > 12 ? (S.spec.motionBlurSamples || 5) : p.speed > 6 ? 3 : 1);
  ctx.globalAlpha = 1;
  for (let s = 0; s < mb; s++) {
    const ts = t + (mb > 1 ? (s / (mb - 1) - 0.5) * (0.5 / S.fps) : 0);
    applyCamera(ts); renderScene(ts);
    ctx.globalAlpha = 1 / (s + 1);
    ctx.drawImage(S.renderer.domElement, 0, 0);
  }
  ctx.globalAlpha = 1;
  // dissolve transitions: blend in the previous camera pose
  const K = S.keys;
  for (let j = 1; j < K.length; j++) {
    const k = K[j];
    if (!k.dissolve) continue;
    const d = k.dissolve, dt = t - k.t;
    if (dt >= 0 && dt < d) {
      const save = S.keys; S.keys = [K[j - 1]];          // previous shot keeps drifting while it fades out
      applyCamera(t); renderScene(t);
      S.keys = save;
      ctx.globalAlpha = 1 - ease('inOutSine', dt / d);
      ctx.drawImage(S.renderer.domElement, 0, 0);
      ctx.globalAlpha = 1;
    }
  }
  drawCaption(ctx, t);
  return S.out.toDataURL('image/jpeg', S.spec.jpegQuality || 0.92);
};

function gradeShader(post) {
  return {
    uniforms: { tDiffuse: { value: null }, uSat: { value: post.saturation }, uCon: { value: post.contrast },
      uVig: { value: post.vignette }, uWarm: { value: post.warmth }, uAspect: { value: S.W / S.H } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uSat,uCon,uVig,uWarm,uAspect; varying vec2 vUv;
      void main(){
        vec4 c = texture2D(tDiffuse, vUv);
        float l = dot(c.rgb, vec3(0.299,0.587,0.114));
        c.rgb = mix(vec3(l), c.rgb, uSat);
        c.rgb = (c.rgb-0.5)*uCon+0.5;
        c.rgb += vec3(uWarm, uWarm*0.4, -uWarm);
        vec2 d = (vUv-0.5)*vec2(1.0, 1.0/uAspect*0.6);
        c.rgb *= 1.0 - uVig*smoothstep(0.15, 0.75, length((vUv-0.5)*vec2(1.0,1.0)));
        gl_FragColor = vec4(clamp(c.rgb,0.0,1.0), 1.0);
      }`
  };
}

window.__loaded = true;
