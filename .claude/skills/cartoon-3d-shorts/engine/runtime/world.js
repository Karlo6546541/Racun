import * as THREE from 'three';
import { fbm, rng } from './util.js';

// Lighting/sky presets measured from the reference shorts (see reference/analiza-stila.md)
export const WORLD_PRESETS = {
  golden_hour: { sunDir: [-0.6, 0.22, -0.75], sunColor: '#ffd29a', sunIntensity: 3.2, skyLight: '#bcd4ff', groundLight: '#7a5a3a', hemiIntensity: 1.1,
    zenith: '#3f6fd8', horizon: '#ffe0b8', sunGlow: '#fff1c8', cloudLit: '#fff6ea', cloudShade: '#8f9ec4', clouds: 0.5,
    fog: 0.006, fogColor: '#e9d6bd', ground: 'mud', exposure: 1.0 },
  sunny_day: { sunDir: [0.45, 0.8, 0.35], sunColor: '#fff4e0', sunIntensity: 3.4, skyLight: '#cfe3ff', groundLight: '#6b7a3a', hemiIntensity: 1.25,
    zenith: '#1f63e0', horizon: '#bcdcff', sunGlow: '#ffffff', cloudLit: '#ffffff', cloudShade: '#9fb2d4', clouds: 0.5,
    fog: 0.0045, fogColor: '#cfe2f5', ground: 'grass', grass: true, exposure: 1.0 },
  overcast_night: { sunDir: [0.3, 0.5, -0.8], sunColor: '#b9c9ff', sunIntensity: 1.1, skyLight: '#5b6f9c', groundLight: '#222833', hemiIntensity: 0.9,
    zenith: '#141c33', horizon: '#56688f', sunGlow: '#e6eeff', cloudLit: '#7d8db3', cloudShade: '#2a3350', clouds: 0.62,
    fog: 0.012, fogColor: '#3e4a66', ground: 'mud', moon: true, exposure: 1.1 },
  dusk: { sunDir: [0.8, 0.08, -0.5], sunColor: '#ff9a5c', sunIntensity: 2.6, skyLight: '#9aa8e0', groundLight: '#5a3a2a', hemiIntensity: 1.0,
    zenith: '#2c3d8f', horizon: '#ffb07a', sunGlow: '#ffd0a0', cloudLit: '#ffc9a6', cloudShade: '#6c5f9a', clouds: 0.45,
    fog: 0.007, fogColor: '#d9a88a', ground: 'asphalt', exposure: 1.0 },
  space: { sunDir: [0.7, 0.3, 0.6], sunColor: '#ffffff', sunIntensity: 3.0, skyLight: '#7088c0', groundLight: '#101018', hemiIntensity: 0.7,
    zenith: '#020208', horizon: '#060814', sunGlow: '#ffffff', cloudLit: '#000000', cloudShade: '#000000', clouds: 0,
    fog: 0.0, fogColor: '#000000', ground: 'none', stars: true, exposure: 1.05 },
  interior: { sunDir: [0.3, 0.9, 0.2], sunColor: '#ffe2b0', sunIntensity: 1.6, skyLight: '#ffe9c9', groundLight: '#5a4030', hemiIntensity: 1.4,
    zenith: '#1a1410', horizon: '#2a2018', sunGlow: '#000000', cloudLit: '#000000', cloudShade: '#000000', clouds: 0,
    fog: 0.0, fogColor: '#000000', ground: 'wood', exposure: 1.0 },
};

const GROUNDS = {
  grass:   ['#5f9a2c', '#8cc23e', '#4a7a26'],
  mud:     ['#6b4a32', '#9a6f4c', '#4e3424'],
  desert:  ['#d8b47a', '#e9cc96', '#b88f5a'],
  asphalt: ['#55575c', '#6a6c70', '#43454a'],
  snow:    ['#e8eef5', '#ffffff', '#c9d4e2'],
  dirt:    ['#8a6a48', '#a88560', '#6e5236'],
  wood:    ['#7a5534', '#946a43', '#5e3f25'],
};

const NOISE_GLSL = `
float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),u.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x), u.y); }
float fbm(vec2 p){ float s=0.0, a=0.5; for(int i=0;i<6;i++){ s+=a*vnoise(p); p=p*2.03+vec2(1.7,9.2); a*=0.5; } return s; }
`;

export function buildSky(wp, sunDir) {
  const c = k => new THREE.Color(wp[k]);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uZen: { value: c('zenith') }, uHor: { value: c('horizon') }, uGlow: { value: c('sunGlow') },
      uLit: { value: c('cloudLit') }, uShade: { value: c('cloudShade') }, uSun: { value: sunDir.clone() },
      uCov: { value: wp.clouds }, uStars: { value: wp.stars ? 1 : 0 }, uMoon: { value: wp.moon ? 1 : 0 }, uTime: { value: 0 },
      uCloudScale: { value: wp.cloudScale || 1.0 } },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); gl_Position.z = gl_Position.w; }`,
    fragmentShader: NOISE_GLSL + `
      uniform vec3 uZen,uHor,uGlow,uLit,uShade,uSun; uniform float uCov,uStars,uMoon,uTime,uCloudScale; varying vec3 vDir;
      void main(){
        vec3 d = normalize(vDir);
        float h = max(d.y, 0.0);
        vec3 col = mix(uHor, uZen, pow(h, 0.45));
        if (d.y < 0.0) col = mix(uHor, uHor*0.6, min(1.0, -d.y*4.0));
        float sd = max(dot(d, normalize(uSun)), 0.0);
        col += uGlow * (pow(sd, 6.0)*0.35 + pow(sd, 60.0)*0.6 + pow(sd, 900.0)*6.0) * (1.0-uStars*0.7);
        if (uStars > 0.5) { vec2 sp = d.xz/(abs(d.y)+0.6)*220.0 + d.y*91.0; float s = step(0.9965, hash(floor(sp))); col += vec3(s)*(0.6+0.4*hash(floor(sp)+3.1)); }
        if (uMoon > 0.5) { float md = max(dot(d, normalize(uSun)), 0.0); col += vec3(0.95,0.97,1.0)*smoothstep(0.9993,0.9996,md)*2.5; }
        if (uCov > 0.0 && d.y > -0.02) {
          vec2 p = d.xz/(d.y+0.18)*0.28*uCloudScale + vec2(uTime*0.006, 0.0);
          float n = fbm(p*1.6);
          float cov = smoothstep(1.0-uCov-0.05, 1.0-uCov+0.08, n);
          float lit = clamp(0.5 + (fbm(p*1.6 + normalize(uSun.xz)*0.12) - n)*-6.0, 0.0, 1.0);
          vec3 cc = mix(uShade, uLit, lit*0.8+0.2);
          cc += uGlow * pow(sd, 8.0) * 0.6 * (1.0-cov*0.5);
          float fade = smoothstep(-0.02, 0.18, d.y);
          col = mix(col, cc, cov*fade);
        }
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(1000, 64, 32), mat);
  m.frustumCulled = false; m.renderOrder = -1;
  return m;
}

export function groundHeight(wp, x, z) {
  const r = Math.hypot(x - (wp.flatCenter || [0, 0])[0], z - (wp.flatCenter || [0, 0])[1]);
  const flat = wp.flatRadius != null ? wp.flatRadius : 35;
  const k = Math.min(1, Math.max(0, (r - flat) / flat));
  return (fbm(x * 0.02, z * 0.02, 4, 3) - 0.5) * (wp.hills != null ? wp.hills : 14) * k * k + (fbm(x * 0.4, z * 0.4, 2, 9) - 0.5) * (wp.bumps != null ? wp.bumps : 0.12);
}

export function buildGround(wp) {
  const size = 700, seg = 260;
  const g = new THREE.PlaneGeometry(size, size, seg, seg);
  g.rotateX(-Math.PI / 2);
  const pal = (wp.groundColors || GROUNDS[wp.ground] || GROUNDS.grass).map(h => new THREE.Color(h));
  const pos = g.attributes.position, cols = new Float32Array(pos.count * 3);
  const tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    pos.setY(i, groundHeight(wp, x, z));
    const n = fbm(x * 0.05, z * 0.05, 4, 1), n2 = fbm(x * 0.6, z * 0.6, 2, 5);
    tmp.copy(pal[0]).lerp(pal[1], Math.min(1, Math.max(0, (n - 0.35) * 2.2))).lerp(pal[2], Math.max(0, (0.5 - n2)) * 0.9);
    cols.set([tmp.r, tmp.g, tmp.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  g.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: wp.ground === 'asphalt' ? 0.85 : 0.95, metalness: 0 });
  const m = new THREE.Mesh(g, mat);
  m.receiveShadow = true;
  m.userData.isGround = true;
  return m;
}

export function buildGrass(wp) {
  const areas = wp.grassAreas || [[0, 0, 30]];
  const per = wp.grassDensity || 60000;
  const blade = new THREE.ConeGeometry(0.018, 0.3, 3, 1, true);
  blade.translate(0, 0.15, 0);
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.8, side: THREE.DoubleSide });
  const total = per * areas.length;
  const mesh = new THREE.InstancedMesh(blade, mat, total);
  const r = rng(42), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  const base = [new THREE.Color('#6fae2e'), new THREE.Color('#a6d64a'), new THREE.Color('#4f8a24')];
  let n = 0;
  for (const [cx, cz, rad] of areas) {
    for (let i = 0; i < per; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * rad;
      const x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
      if (wp.grassExclude && wp.grassExclude.some(([ex, ez, ew, ed]) => Math.abs(x - ex) < ew / 2 && Math.abs(z - ez) < ed / 2)) continue;
      e.set((r() - 0.5) * 0.5, r() * Math.PI, (r() - 0.5) * 0.5); q.setFromEuler(e);
      const s = 0.6 + r() * 0.9;
      M.compose(new THREE.Vector3(x, groundHeight(wp, x, z), z), q, new THREE.Vector3(s, s * (0.7 + r() * 0.8), s));
      mesh.setMatrixAt(n, M);
      c.copy(base[0]).lerp(base[1], r()).lerp(base[2], r() * 0.5);
      mesh.setColorAt(n, c); n++;
    }
  }
  mesh.count = n;
  mesh.receiveShadow = true;
  return mesh;
}
