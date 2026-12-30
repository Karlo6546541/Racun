// engine.js: renderer, G-buffer, ink lines, 2 shadow levels, sky, bloom + grade. y is up, metres, everything in three.js
import * as THREE from 'three'; import { PRE, NOISE, VS, FSH, FACE, SKINPAT, SETPAT, LIGHT } from './glsl.js';
export { THREE }; const Q = new URLSearchParams(location.search);
export const W = +(Q.get('w') || 1920), H = +(Q.get('h') || Math.round(W * 9 / 16)), NS = +(Q.get('s') || 6), SMS = +(Q.get('sm') || 4096), KW = Math.max(W, H) / 1920 * +(Q.get('ink') || 1);   // h: other picture formats (upright Short), ink: thicker lines (thumbnail)
export const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
export const R = new THREE.WebGLRenderer({ canvas: cv, antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
R.setPixelRatio(1); R.setSize(W, H, false); R.autoClear = false; R.outputColorSpace = THREE.LinearSRGBColorSpace; R.sortObjects = false; R.info.autoReset = false;
const HF = THREE.HalfFloatType, FL = THREE.FloatType;
// ---- small maths
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
export const ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x) }, s5 = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * x * (x * (6 * x - 15) + 10) };
export const back = (a, b, x) => { x = clamp((x - a) / (b - a)); const c = 1.7; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2 }, out = (a, b, x) => 1 - (1 - clamp((x - a) / (b - a))) ** 3, inn = (a, b, x) => clamp((x - a) / (b - a)) ** 2.4;
export const hash = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x) }, rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
export const n1 = (x, k = 0) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(hash(i + k * 57.3), hash(i + 1 + k * 57.3), u) * 2 - 1 };   // soft noise -1..1
const HC = {}; export const hex = h => HC[h] || (HC[h] = [1, 3, 5].map(i => { const q = parseInt(h.slice(i, i + 2), 16) / 255; return q <= .04045 ? q / 12.92 : ((q + .055) / 1.055) ** 2.4 }));
export const M4 = (x = 0, y = 0, z = 0, ry = 0, s = 1, rx = 0, rz = 0) => { const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')); if (Array.isArray(s)) m.scale(V(...s)); else if (s !== 1) m.scale(V(s, s, s)); return m.setPosition(x, y, z) };
// ---- shared uniforms
export const ROWS = 320, BW = 208, bones = new Float32Array(BW * ROWS * 4); const bTex = new THREE.DataTexture(bones, BW, ROWS, THREE.RGBAFormat, FL); bTex.minFilter = bTex.magFilter = THREE.NearestFilter; bTex.needsUpdate = true;
const white = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); white.needsUpdate = true;
const U = v => ({ value: v }), v3 = h => V(...hex(h));
export const GU = { T: U(0), uK: U(1), uDust: U(0), L: U(V(.5, .8, .4).normalize()), uSun: U(v3('#ffffff')), uSky: U(v3('#8899bb')), uGnd: U(v3('#776655')), uRim: U(v3('#445566')), uFog: U(v3('#cfe3f0')), uFogS: U(v3('#fff0cc')), uFg: U(new THREE.Vector4(60, .004, 0, 1)), uPL: U([0, 1, 2, 3].map(() => new THREE.Vector4())), uPC: U([0, 1, 2, 3].map(() => V())), uS0: U(null), uS1: U(null), uSM: U([new THREE.Matrix4(), new THREE.Matrix4()]), uSt: U(new THREE.Vector2()), uSd: U(new THREE.Vector2()), uB: U(bTex), uFace: U(white) };
// atlas: row 0 = digits, rows 1.. = sponsor stickers (own invented brands)
export const BRANDS = [['SUBSCRIBE', '#e2261c', '#ffffff'], ['BANG!', '#ffc531', '#7a37c4'], ['TURBO TEA', '#1f9d7a', '#ffffff'], ['OOPS OIL', '#22202e', '#ffc531'], ['NO BRAKES', '#ffffff', '#e2261c'], ['WIDOWMAKER', '#22202e', '#ff5a3c'], ['GRAVY FUEL', '#8a4a24', '#ffe9c0'], ['LAST WILL', '#2a66e0', '#ffffff'], ['HOLD ON', '#ff5f9e', '#ffffff'], ['BOOM CO', '#ff8a2b', '#22202e'], ['FAST FISH', '#18a7b5', '#ffffff'], ['MUM', '#ffffff', '#e2453d']];
{ const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '118px Impact'; for (let i = 0; i < 10; i++) { x.fillStyle = '#000'; x.fillText(String(i), 32 + i * 64, 68) } BRANDS.forEach(([t, a, b], i) => { const X = (i % 4) * 256, Y = 128 + Math.floor(i / 4) * 128; x.fillStyle = a; x.beginPath(); x.roundRect(X + 6, Y + 14, 244, 100, 16); x.fill(); x.fillStyle = b; let f = 84; x.font = f + 'px Impact'; while (x.measureText(t).width > 216) { f -= 2; x.font = f + 'px Impact' } x.fillText(t, X + 128, Y + 67) }); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.premultiplyAlpha = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 16; GU.uFace.value = t }
// ---- materials
const matC = {};
function mat(defs, vmod = '', map = null, fmod = '') {
  const key = defs.join() + vmod + fmod; let q = !map && matC[key]; if (q) return q; const d = defs.map(x => `#define ${x}\n`).join(''), u = { ...GU }; if (map) u.uMap = U(map);
  const vs = PRE + d + NOISE + VS.replace('//VMOD', vmod), sk = defs.includes('SKIN');
  const fs = PRE + d + FSH.replace('uniform sampler2DShadow', 'uniform sampler2DShadow') + NOISE + 'float Q_;' + (sk ? FACE : '') + `layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2;void main(){D=distance(cameraPosition,vP);V=(cameraPosition-vP)/D;vec3 G=normalize(vN);if(!gl_FrontFacing)G=-G;
 float pa=vC.a;int fl=int(floor(pa/100.+.001)),pt=int(pa-100.*float(fl)+.5);vec3 b=vC.rgb;${sk ? 'if(fl>0)b*=ext(10+fl).rgb;' : 'if(fl>0)b*=vT.rgb;'}
 Sf s;s.b=b;s.N=G;s.e=vec3(0.);s.id=vI.x;s.w=1.25;s.cr=1.;s.gl=.2;s.sp=0.;s.flat_=0.;s.ink=0.;s.sh=1.;
 ${map ? 'if(pt==50||pt==51){vec4 q=texture(uMap,vU);b=mix(b,q.rgb/max(q.a,.001),q.a);s.b=b;s.cr=0.;if(pt==51){s.e=b*vI.y;s.flat_=1.;}if(q.a<.02&&vI.y<0.)discard;}else' : ''}${sk ? SKINPAT + ' else if(pt>=20){' + SETPAT + '}' : SETPAT}
 ${fmod}
 ${LIGHT}}`;
  const M = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vs, fragmentShader: fs, uniforms: u, side: THREE.DoubleSide });
  const S = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vs, fragmentShader: PRE + 'layout(location=0) out vec4 o0;void main(){o0=vec4(1.);}', uniforms: u, side: THREE.DoubleSide }); q = { M, S }; if (!map) matC[key] = q; return q
}
export const scene = new THREE.Scene(), shSc = new THREE.Scene(); scene.matrixWorldAutoUpdate = shSc.matrixWorldAutoUpdate = false; const ALL = [];
export function mesh(geo, defs, o = {}) {
  const m = mat(defs, o.vmod, o.map, o.fmod), a = new THREE.Mesh(geo, m.M), b = o.shadow === false ? null : new THREE.Mesh(geo, m.S);
  for (const q of [a, b]) if (q) { q.frustumCulled = false; q.matrixAutoUpdate = q.matrixWorldAutoUpdate = false } a.sh = b; scene.add(a); if (b) shSc.add(b);
  a.on = v => { a.visible = v; if (b) b.visible = v }; a.put = M => { a.matrixWorld.copy(M); if (b) b.matrixWorld.copy(M); return a }; a.on(false); ALL.push(a); return a
}
export const hideAll = () => { for (const a of ALL) a.on(false) };
// ---- canvas texture for signs, screens, papers
export function paint(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); f(x, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.redo = g => { x.clearRect(0, 0, w, h); g(x, w, h); t.needsUpdate = true }; return t }
// ---- camera
export const cam = new THREE.PerspectiveCamera(); cam.matrixAutoUpdate = cam.matrixWorldAutoUpdate = false;
export function look(p, c, fov = 35, roll = 0, near = .05, far = 6000) { const f = c.clone().sub(p).normalize(), x = new THREE.Vector3().crossVectors(f, V(0, 1, 0)).normalize(), y = new THREE.Vector3().crossVectors(x, f), a = Math.cos(roll), b = Math.sin(roll), X = x.clone().multiplyScalar(a).addScaledVector(y, b), Y = y.clone().multiplyScalar(a).addScaledVector(x, -b); cam.matrixWorld.makeBasis(X, Y, f.negate()).setPosition(p); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); cam.aspect = W / H; cam.fov = fov; cam.near = near; cam.far = far; cam.eye = p.clone(); cam.at = c.clone() }
// ---- shadows
const RT = (w, h, n = {}) => new THREE.WebGLRenderTarget(w, h, { type: HF, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false, ...n });
const BIAS = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1), SK = [0, 1].map(i => { const d = new THREE.DepthTexture(SMS, SMS, FL); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; const r = new THREE.WebGLRenderTarget(SMS, SMS, { format: THREE.RedFormat, type: THREE.UnsignedByteType, depthTexture: d, generateMipmaps: false }); GU['uS' + i].value = d; const c = new THREE.OrthographicCamera(); c.matrixAutoUpdate = c.matrixWorldAutoUpdate = false; return { r, c } });
function shadows(list) { const L = GU.L.value, x = new THREE.Vector3().crossVectors(V(0, 1, 0), L).normalize(), y = new THREE.Vector3().crossVectors(L, x); list.forEach(([p, r, up = 80], i) => { const tk = 2 * r / SMS, u = Math.round(p.dot(x) / tk) * tk, v = Math.round(p.dot(y) / tk) * tk, w = p.dot(L), C = SK[i].c; C.left = C.bottom = -r; C.right = C.top = r; C.near = 0; C.far = 2 * r + up; C.updateProjectionMatrix(); C.matrixWorld.makeBasis(x, y, L).setPosition(V().addScaledVector(x, u).addScaledVector(y, v).addScaledVector(L, w + r + up)); C.matrixWorldInverse.copy(C.matrixWorld).invert(); GU.uSM.value[i].copy(BIAS).multiply(C.projectionMatrix).multiply(C.matrixWorldInverse); GU.uSt.value.setComponent(i, tk); R.setRenderTarget(SK[i].r); R.setClearColor(0, 0); R.clear(); R.render(shSc, C) }) }
// ---- passes
const GB = RT(W, H, { count: 3, type: FL, depthBuffer: true, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), AC = RT(W, H, { type: FL }), B1 = [RT(W >> 2, H >> 2), RT(W >> 2, H >> 2)];
const VP = 'in vec3 position;void main(){gl_Position=vec4(position.xy,1.,1.);}', pk = new THREE.OrthographicCamera(), ps = new THREE.Scene(), pm = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))); pm.frustumCulled = false; ps.add(pm);
const pass = (f, u, d = {}) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: PRE + VP, fragmentShader: PRE + (d.mrt ? '' : 'layout(location=0) out vec4 o0;') + f, uniforms: Object.fromEntries(Object.entries(u).map(([k, v]) => [k, v && v.value !== undefined && !v.isTexture ? v : { value: v }])), depthTest: false, depthWrite: false, ...Object.fromEntries(Object.entries(d).filter(([k]) => k !== 'mrt')) }), run = (m, r, u = {}) => { for (const k in u) m.uniforms[k].value = u[k]; pm.material = m; R.setRenderTarget(r); R.render(ps, pk) };
// painted sky: gradient, sun disc, two kinds of cartoon clouds
export const SKY = { top: U(v3('#2f7fd6')), mid: U(v3('#8cc8ee')), low: U(v3('#f6e3c0')), cl: U(v3('#ffffff')), cs: U(v3('#b9cfe6')), sd: U(v3('#fff2c8')), cp: U(new THREE.Vector4(.5, 1, .012, 1)), stars: U(0), iv: U(new THREE.Matrix4()) };   // cp: cover, scale, drift, sun size
const mSky = pass(NOISE + /*glsl*/`layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2;uniform mat4 iv;uniform vec3 top,mid,low,cl,cs,sd,L;uniform vec4 cp;uniform float T,stars;uniform vec2 sz;
void main(){vec4 a=iv*vec4((gl_FragCoord.xy/sz)*2.-1.,1.,1.);vec3 d=normalize(a.xyz/a.w);float h=d.y;vec3 c=mix(low,mid,smoothstep(-.02,.20,h));c=mix(c,top,smoothstep(.12,.72,h));
 float sa=acos(clamp(dot(d,L),-1.,1.));c+=sd*.55*exp(-sa*4.5)*step(.01,cp.w);c=mix(c,sd*1.9,(1.-smoothstep(.048*cp.w,.052*cp.w+.001,sa)));
 if(stars>0.&&h>0.){vec3 q=d*120.;vec3 r=v3(ivec3(floor(q)));float l=length(fract(q)-.5-(r-.5)*.5);c+=stars*step(.93,r.x)*smoothstep(.16,.05,l)*(.4+.6*r.y);}
 if(h>.015&&cp.x>0.){vec2 p=d.xz/(h+.16)*cp.y;p.x+=T*cp.z;float n=fbm(vec3(p*1.15,1.7)),n2=fbm(vec3(p*3.6+3.,4.)),e=n+.16*(n2-.5),th=1.-cp.x*.62;vec2 ls=normalize(L.xz+1e-4)*.13;float m=fbm(vec3((p+ls)*1.15,1.7))+.16*(fbm(vec3((p+ls)*3.6+3.,4.))-.5);float k=smoothstep(th,th+.018,e)*smoothstep(.015,.11,h);c=mix(c,mix(cl,cs,smoothstep(-.012,.03,m-e+.012)),k);}
 o0=vec4(c,0.);o1=vec4(0.,0.,1.,0.);o2=vec4(5e3,-50.,0.,1.);}`, { ...SKY, L: GU.L, T: GU.T, sz: U(new THREE.Vector2(W, H)) }, { mrt: true, depthTest: true, depthFunc: THREE.LessEqualDepth });   // drawn after the scene, only where nothing stands in front
export const INKC = U(V(.012, .007, .014)), INKW = U(1);
// which 4x4 tiles can hold a line at all (exact bound: second difference of 1/depth, id step, crease); the rest skips the 36 samples
const TS = Math.max(4, Math.ceil(3 * KW)), TA = RT(Math.ceil(W / TS), Math.ceil(H / TS), { count: 4, type: FL, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), TB = RT(Math.ceil(W / TS), Math.ceil(H / TS), { type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
const mTa = pass(`layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2;layout(location=3) out vec4 o3;uniform sampler2D t1,t2;
void main(){ivec2 b=ivec2(gl_FragCoord.xy)*${TS},mx=textureSize(t2,0)-1;vec4 A=vec4(1e9,-1e9,1e9,-1e9);vec3 N0=vec3(9.),N1=vec3(-9.);float z=0.,m=1e9;vec2 I=vec2(1e9,-1e9);
 for(int y=0;y<${TS};y++)for(int x=0;x<${TS};x++){ivec2 p=min(b+ivec2(x,y),mx);vec4 a=texelFetch(t2,p,0);vec3 n=texelFetch(t1,p,0).xyz;float iz=1./a.x,dx=1./texelFetch(t2,min(p+ivec2(1,0),mx),0).x-iz,dy=1./texelFetch(t2,min(p+ivec2(0,1),mx),0).x-iz;
  A=vec4(min(A.x,dx),max(A.y,dx),min(A.z,dy),max(A.w,dy));m=min(m,iz);I=vec2(min(I.x,a.y),max(I.y,a.y));z=max(z,a.z);N0=min(N0,n);N1=max(N1,n);}
 o0=A;o1=vec4(I,m,z);o2=vec4(N0,0.);o3=vec4(N1,0.);}`, { t1: null, t2: null }, { mrt: true });
const mTb = pass(`uniform sampler2D t0,t1,t2,t3;void main(){ivec2 p=ivec2(gl_FragCoord.xy),mx=textureSize(t0,0)-1;if(p.x==0||p.y==0||p.x>=mx.x-1||p.y>=mx.y-1){o0=vec4(1.);return;}
 vec4 A=vec4(1e9,-1e9,1e9,-1e9);vec3 N0=vec3(9.),N1=vec3(-9.);vec4 I=vec4(1e9,-1e9,1e9,0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ivec2 q=p+ivec2(x,y);vec4 a=texelFetch(t0,q,0),i=texelFetch(t1,q,0);A=vec4(min(A.x,a.x),max(A.y,a.y),min(A.z,a.z),max(A.w,a.w));I=vec4(min(I.x,i.x),max(I.y,i.y),min(I.z,i.z),max(I.w,i.w));N0=min(N0,texelFetch(t2,q,0).xyz);N1=max(N1,texelFetch(t3,q,0).xyz);}
 vec3 d=N1-N0;bool e=${Math.ceil(3 * KW).toFixed(1)}*(A.y-A.x+A.w-A.z)>.0115*I.z||I.y-I.x>.039||(I.w>0.&&dot(d,d)*.5>.19);o0=vec4(e?1.:0.);}`, { t0: null, t1: null, t2: null, t3: null });
const mInk = pass(/*glsl*/`uniform sampler2D t0,t1,t2,tm;uniform float w,kw;uniform vec3 ink;
void main(){ivec2 p=ivec2(gl_FragCoord.xy),mx=textureSize(t0,0)-1;vec4 c=texelFetch(t0,p,0);if(texelFetch(tm,p/${TS},0).x<.5){o0=vec4(c.rgb*w,w);return;}vec4 n=texelFetch(t1,p,0),a=texelFetch(t2,p,0);float iz=1./a.x,E=0.;
 for(int i=0;i<12;i++){float an=float(i)*.52359878+.19;vec2 d=vec2(cos(an),sin(an));for(int j=1;j<=3;j++){float r=float(j)*kw;ivec2 o=ivec2(round(d*r));if(o==ivec2(0))continue;ivec2 q=clamp(p+o,ivec2(0),mx),q2=clamp(p-o,ivec2(0),mx);vec4 b=texelFetch(t2,q,0),m=texelFetch(t1,q,0);float iq=1./b.x,i2=1./texelFetch(t2,q2,0).x;
  float s=(iq+i2-2.*iz)/iz,R=m.w*1.9*kw;float si=smoothstep(.012,.026,s)*step(0.,iq-iz)*clamp(R-r+.5,0.,1.);E=max(E,si);
  float id=step(.04,abs(a.y-b.y))*clamp(min(n.w,m.w)*.95*kw-r+.5,0.,1.);E=max(E,id*step(abs(s),.03));
  float cr=min(a.z,b.z);if(cr>0.){float k=1.-dot(n.xyz,m.xyz);E=max(E,smoothstep(.2,.4,k)*clamp(min(n.w,m.w)*.85*cr*kw-r+.5,0.,1.)*step(abs(s),.03));}}}
 E*=1.-c.a;vec3 I=mix(ink,c.rgb*.55,clamp(a.w*1.5,0.,1.));o0=vec4(mix(c.rgb,I,E)*w,w);}`, { t0: null, t1: null, t2: null, tm: null, w: 1, kw: KW, ink: INKC }, { transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor });
const mBr = pass('uniform sampler2D t0;void main(){vec2 u=gl_FragCoord.xy/vec2(textureSize(t0,0))*4.;vec3 c=texture(t0,u).rgb;o0=vec4(min(max(c-1.15,0.),6.),1.);}', { t0: null }), mBl = pass('uniform sampler2D t0;uniform vec2 d;void main(){vec2 u=gl_FragCoord.xy/vec2(textureSize(t0,0));vec3 c=vec3(0.);float w=0.;for(int i=-12;i<=12;i++){float k=exp(-.5*float(i*i)/36.);c+=texture(t0,u+d*float(i)).rgb*k;w+=k;}o0=vec4(c/w,1.);}', { t0: null, d: new THREE.Vector2() });
export const POST = { vig: U(.22), glow: U(.6), sat: U(1.12), con: U(.20), tint: U(V(1, 1, 1)), white: U(0), black: U(0), ex: U(1) };
const mFin = pass(/*glsl*/`uniform sampler2D t0,b1;uniform float vig,glow,sat,con,white,black,ex,sd;uniform vec3 tint;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec2 u=gl_FragCoord.xy/vec2(textureSize(t0,0));vec3 c=(texelFetch(t0,ivec2(gl_FragCoord.xy),0).rgb+texture(b1,u).rgb*glow)*tint*ex;c=max(c,0.);c=mix(c,.78+.22*(1.-exp(-(c-.78)/.22)),step(.78,c));c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));
 float y=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(y),c,sat);c=clamp(c,0.,1.);c=mix(c,c*c*(3.-2.*c),con);vec2 q=(u-.5)*vec2(1.2,1.05);c*=1.-vig*smoothstep(.40,.95,length(q));c=mix(c,vec3(1.,.985,.95),white);c*=1.-black;c+=(h(gl_FragCoord.xy+sd)-.5)/255.;o0=vec4(clamp(c,0.,1.),1.);}`, { ...POST, t0: null, b1: null, sd: 0 });
const hal = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b) } return r };
export function render(sh) {      // sh = [[centre, radius, up], [centre, radius, up]]
  bTex.needsUpdate = true; cam.clearViewOffset(); cam.updateProjectionMatrix(); GU.uSd.value.set(0, 0); shadows(sh); R.setRenderTarget(AC); R.setClearColor(0, 0); R.clear();
  for (let k = 0; k < NS; k++) {
    cam.setViewOffset(W, H, hal(k + 1, 2) - .5, hal(k + 1, 3) - .5, W, H); cam.updateProjectionMatrix(); GU.uSd.value.set((hal(k + 1, 5) - .5) * 2.4 / SMS, (hal(k + 1, 7) - .5) * 2.4 / SMS); SKY.iv.value.copy(cam.projectionMatrix).multiply(new THREE.Matrix4().extractRotation(cam.matrixWorldInverse)).invert();
    R.setRenderTarget(GB); R.setClearColor(0, 0); R.clear(); R.render(scene, cam); run(mSky, GB); run(mTa, TA, { t1: GB.textures[1], t2: GB.textures[2] }); run(mTb, TB, { t0: TA.textures[0], t1: TA.textures[1], t2: TA.textures[2], t3: TA.textures[3] }); run(mInk, AC, { t0: GB.textures[0], t1: GB.textures[1], t2: GB.textures[2], tm: TB.texture, w: 1 / NS })
  }
  run(mBr, B1[0], { t0: AC.texture }); for (const s of [1, 2.4]) { run(mBl, B1[1], { t0: B1[0].texture, d: new THREE.Vector2(4 * s / W, 0) }); run(mBl, B1[0], { t0: B1[1].texture, d: new THREE.Vector2(0, 4 * s / W * W / H) }) }
  run(mFin, null, { t0: AC.texture, b1: B1[0].texture, sd: GU.T.value % 7 })
}
