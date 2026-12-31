/* The martial artist: the body, the Sword Cloak, the five styles with their weapons and their effects.
   Models come from tools/gear.py. Without the cloak a style is fought bare-handed with its aura; with the cloak on,
   the same style turns into its weapon. */
import * as THREE from './vendor/three.module.min.js';
import { preload, buildModel } from './models.mjs';

export const STYLES = [
  { id: 'sunforge', name: 'Sunforge Karate', art: 'Solar eclipse karate', color: '#ff8a1f', hot: '#ffd36a', weapon: 'Sunforge Katana', len: 4.1, fx: 'ember' },
  { id: 'moonveil', name: 'Moonveil Taekwondo', art: 'Lunar eclipse taekwondo', color: '#e8f0ff', hot: '#ffffff', weapon: 'Moonveil Katana', len: 4.3, fx: 'mist' },
  { id: 'starfall', name: 'Starfall Dragon Fist', art: 'Meteor dragon fist', color: '#ff3d7a', hot: '#ffb0c8', weapon: 'Dragonhead Cane', len: 2.5, fx: 'meteor' },
  { id: 'lodestone', name: 'Lodestone Kickboxing', art: 'Magnetic kickboxing', color: '#3dffd2', hot: '#d0fff4', weapon: 'Polarity Tonfas', len: .8, fx: 'volt' },
  { id: 'voidflare', name: 'Voidflare Eclipse', art: 'Total eclipse style', color: '#1f8cff', hot: '#9fe0ff', weapon: 'Voidflare Katana', len: 4.9, fx: 'fire' }
];
export const MOVES = 3;
/* what you can recolour: each choice paints one or two of the body's materials (with a shade factor) */
export const LOOK_MATS = { skin: [['skin', 1], ['skin2', .72]], hair: [['hair', 1], ['hair2', 1.8]], eye: [['iris', 1]], gi: [['gi', 1]], gi2: [['gi2', 1]], trim: [['trim', 1]], belt: [['belt', 1]], wrap: [['wrap', 1], ['wrap2', .68]], cloak: [['cloak', 1]], cloak2: [['cloak2', 1]] };
export function loadFighter() { return Promise.all(['fighter', ...STYLES.map(s => 'wp_' + s.id)].map(preload)).then(() => ({})); }

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), sin = Math.sin, cos = Math.cos, PI = Math.PI;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = x => x * x * (3 - 2 * x);

function plain(key) {
  const B = { root: new THREE.Group(), inner: new THREE.Group() }; B.root.add(B.inner);
  if (!buildModel(B, key)) throw new Error('Not loaded: ' + key);
  B.inner.scale.setScalar(1); B.inner.position.set(0, 0, 0); B.model.holder.scale.setScalar(1); B.model.holder.position.set(0, 0, 0);
  const bones = {}; for (const n in B.model.idx) bones[n] = B.model.objs[B.model.idx[n]];
  return { B, bones, holder: B.model.holder };
}

/* ---------- particles: soft additive points with their own size, colour and life ---------- */
function makeParticles(n) {
  const g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), col = new Float32Array(n * 3), dat = new Float32Array(n * 2);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('dat', new THREE.BufferAttribute(dat, 2));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true, uniforms: { px: { value: 620 } },
    vertexShader: 'attribute vec2 dat; uniform float px; varying vec3 vC; varying float vA; void main(){ vC=color; vA=dat.y; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_PointSize=dat.x*px/-mv.z; gl_Position=projectionMatrix*mv; }',
    fragmentShader: 'varying vec3 vC; varying float vA; void main(){ vec2 p=gl_PointCoord-0.5; float d=length(p)*2.0; if(d>1.0) discard; float a=pow(1.0-d,1.6)*vA; gl_FragColor=vec4(vC*a,a); }'
  });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; const bs = new THREE.Vector2();
  pts.onBeforeRender = (r, sc, cam) => { const t = r.getRenderTarget(); m.uniforms.px.value = (t ? t.height : r.getDrawingBufferSize(bs).y) * cam.projectionMatrix.elements[5] / 2 * pts.matrixWorld.getMaxScaleOnAxis(); };
  const P = Array.from({ length: n }, () => ({ life: 0, max: 1, p: V(), v: V(), s: 0, c: new THREE.Color(), a: 1, g: 0 }));
  let head = 0;
  return {
    obj: pts,
    emit(p, v, size, color, life, alpha = 1, grav = 0) { const q = P[head = (head + 1) % n]; q.p.copy(p); q.v.copy(v); q.s = size; q.c.set(color); q.life = q.max = life; q.a = alpha; q.g = grav; },
    update(dt) {
      for (let i = 0; i < n; i++) {
        const q = P[i]; let a = 0, s = 0;
        if (q.life > 0) { q.life -= dt; q.v.y += q.g * dt; q.p.addScaledVector(q.v, dt); const k = clamp(q.life / q.max); a = q.a * Math.min(1, k * 1.8); s = q.s * (.45 + .55 * k); }
        pos[i * 3] = q.p.x; pos[i * 3 + 1] = q.p.y; pos[i * 3 + 2] = q.p.z; col[i * 3] = q.c.r; col[i * 3 + 1] = q.c.g; col[i * 3 + 2] = q.c.b; dat[i * 2] = s; dat[i * 2 + 1] = Math.max(0, a);
      }
      g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = g.attributes.dat.needsUpdate = true;
    },
    clear() { P.forEach(q => q.life = 0); }
  };
}

/* ---------- swing trail: a ribbon between two points of the blade over the last moments ---------- */
function makeTrail(n = 14, sub = 5) {
  const N = (n - 1) * sub + 1, g = new THREE.BufferGeometry(), pos = new Float32Array(N * 9), col = new Float32Array(N * 9), idx = [];
  for (let i = 0; i < N - 1; i++) for (let j = 0; j < 2; j++) { const a = i * 3 + j; idx.push(a, a + 1, a + 4, a, a + 4, a + 3); }
  g.setIndex(idx); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  mesh.frustumCulled = false;
  const H = [], c = new THREE.Color(), A = V(), Bv = V(), mid = V();
  const cr = (out, p0, p1, p2, p3, t) => { const t2 = t * t, t3 = t2 * t; for (const k of ['x', 'y', 'z']) out[k] = .5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t3); return out; };
  return {
    obj: mesh,
    push(a, b, strength, color) {
      H.unshift({ a: a.clone(), b: b.clone(), k: strength }); if (H.length > n) H.pop(); c.set(color);
      const at = i => H[clamp(i, 0, H.length - 1)];
      for (let v = 0; v < N; v++) {
        const i = Math.floor(v / sub), t = (v % sub) / sub, p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2), age = v / (N - 1);
        cr(A, p0.a, p1.a, p2.a, p3.a, t); cr(Bv, p0.b, p1.b, p2.b, p3.b, t); A.lerp(Bv, age * .55); mid.lerpVectors(A, Bv, .78);
        const f = (p1.k + (p2.k - p1.k) * t) * Math.pow(1 - age, 1.8);
        pos.set([A.x, A.y, A.z, mid.x, mid.y, mid.z, Bv.x, Bv.y, Bv.z], v * 9);
        col.set([0, 0, 0, c.r * f * .5, c.g * f * .5, c.b * f * .5, Math.min(1, c.r * 1.3 + .25) * f, Math.min(1, c.g * 1.3 + .25) * f, Math.min(1, c.b * 1.3 + .25) * f], v * 9);
      }
      g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true;
    },
    clear() { H.length = 0; col.fill(0); g.attributes.color.needsUpdate = true; }
  };
}

/* ---------- living fire (or mist) wrapped around a blade: crossed strips following its curve, shaded with rising noise ---------- */
const NOISE = 'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n(vec2 p){vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);} ';
function makeSheath(len, width, color, hot, strength, speed) {
  const n = 24, pos = [], uv = [], idx = [];
  for (let c = 0; c < 2; c++) {
    const base = pos.length / 3;
    for (let i = 0; i <= n; i++) {
      const t = i / n, y = .45 + (len + .55) * t, bend = -.34 * Math.pow(Math.min(1, (y - .5) / len), 2), w = width * (1 - .45 * t * t);
      for (const s of [-1, 1]) { pos.push(c ? s * w : 0, y, bend + (c ? 0 : s * w)); uv.push(s, t); }
    }
    for (let i = 0; i < n; i++) { const a = base + i * 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { t: { value: 0 }, col: { value: new THREE.Color(color) }, hot: { value: new THREE.Color(hot) }, k: { value: strength }, sp: { value: speed }, len: { value: len } },
    vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: NOISE + 'uniform float t,k,sp,len; uniform vec3 col,hot; varying vec2 vU; void main(){ float y=vU.y*len; float a=n(vec2(vU.x*2.2, y*2.6-t*sp)); float b=n(vec2(vU.x*4.6+7.0, y*5.2-t*sp*1.7)); float f=a*0.65+b*0.35; float d=abs(vU.x); float body=smoothstep(0.0,0.42,f-d*0.85+0.08); float core=smoothstep(0.55,0.0,d)*0.45; float ends=smoothstep(0.0,0.06,vU.y)*smoothstep(1.0,0.82,vU.y); float al=clamp((body*(0.45+f)+core*f)*ends*k,0.0,1.0); vec3 c=mix(col,hot,smoothstep(0.55,0.9,f)*(1.0-d)); gl_FragColor=vec4(c*al,al); }'
  });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; return mesh;
}

/* ---------- poses: rotations per bone [x, y, z]; hips also moves; blade and edge are directions in the fighter's space ---------- */
const P0 = { hips: [0, 0, 0], Hips: [0, 0, 0], Spine: [0, 0, 0], Chest: [0, 0, 0], Head: [0, 0, 0], Arm_L: [0, 0, .08], Fore_L: [-.15, 0, 0], Arm_R: [0, 0, -.08], Fore_R: [-.15, 0, 0],
  Thigh_L: [0, 0, .04], Shin_L: [0, 0, 0], Foot_L: [0, 0, 0], Thigh_R: [0, 0, -.04], Shin_R: [0, 0, 0], Foot_R: [0, 0, 0], blade: [0, -.5, .85], edge: [0, -.85, -.5], two: 0 };
const pose = o => Object.assign({}, P0, o);
const stanceLegs = { hips: [0, -.24, 0], Hips: [0, -.42, 0], Thigh_L: [-.55, .1, .16], Shin_L: [.7, 0, 0], Foot_L: [-.15, .2, -.1], Thigh_R: [.12, -.1, -.2], Shin_R: [.45, 0, 0], Foot_R: [-.55, -.3, .12] };
const GUARD = {
  bare: pose({ ...stanceLegs, Spine: [.08, .08, 0], Chest: [.06, .14, 0], Head: [-.08, .24, 0], Arm_L: [-.95, 0, .14], Fore_L: [-1.5, 0, -.18], Arm_R: [-.45, 0, -.2], Fore_R: [-1.95, 0, .3] }),
  sword: pose({ ...stanceLegs, Spine: [.08, .1, 0], Chest: [.06, .1, 0], Head: [-.08, .24, 0], Arm_R: [-.5, 0, -.12], Fore_R: [-1.15, 0, .28], blade: [.14, .72, .68], edge: [0, -.7, .72], two: 1 }),
  cane: pose({ ...stanceLegs, hips: [0, -.14, 0], Chest: [.02, .2, 0], Head: [-.05, .2, 0], Arm_R: [-.35, 0, -.36], Fore_R: [-.75, 0, 0], Arm_L: [-.8, 0, .2], Fore_L: [-1.35, 0, -.2], blade: [-.08, 1, .12], edge: [0, -.1, 1] }),
  tonfa: pose({ ...stanceLegs, Spine: [.14, .06, 0], Chest: [.08, .12, 0], Head: [-.2, .22, 0], Arm_L: [-.9, 0, .2], Fore_L: [-1.55, 0, -.2], Arm_R: [-.6, 0, -.26], Fore_R: [-1.8, 0, .28] })
};
/* each move: wind-up, strike, follow-through */
const BARE = [
  [pose({ ...stanceLegs, Hips: [0, -.7, 0], Chest: [0, -.3, 0], Head: [0, .9, 0], Arm_R: [.5, 0, -.35], Fore_R: [-2.1, 0, 0], Arm_L: [-1.4, 0, .1], Fore_L: [-.5, 0, 0] }),
   pose({ ...stanceLegs, hips: [0, -.34, .45], Hips: [0, .25, 0], Chest: [.1, .45, 0], Head: [-.05, -.65, 0], Arm_R: [-1.62, 0, .18], Fore_R: [-.06, 0, 0], Arm_L: [.35, 0, .3], Fore_L: [-1.9, 0, 0], Thigh_L: [-.85, .1, .16], Shin_L: [.9, 0, 0], Thigh_R: [.6, -.1, -.2], Shin_R: [.15, 0, 0] })],
  [pose({ ...stanceLegs, hips: [0, -.05, -.15], Spine: [-.1, 0, 0], Arm_L: [-.7, 0, .7], Fore_L: [-1.2, 0, 0], Arm_R: [-.7, 0, -.7], Fore_R: [-1.2, 0, 0], Thigh_R: [-1.5, 0, -.1], Shin_R: [2.1, 0, 0] }),
   pose({ hips: [0, 0, .25], Hips: [-.12, 0, 0], Spine: [-.28, 0, 0], Chest: [-.12, 0, 0], Head: [.3, 0, 0], Arm_L: [.4, 0, .9], Fore_L: [-.6, 0, 0], Arm_R: [.4, 0, -.9], Fore_R: [-.6, 0, 0], Thigh_R: [-2.15, 0, -.05], Shin_R: [.06, 0, 0], Foot_R: [-.35, 0, 0], Thigh_L: [.2, 0, .1], Shin_L: [.15, 0, 0] })],
  [pose({ ...stanceLegs, Hips: [0, .9, 0], Head: [0, -.6, 0], Arm_L: [-.9, 0, .5], Fore_L: [-1.4, 0, 0], Arm_R: [-.9, 0, -.5], Fore_R: [-1.4, 0, 0] }),
   pose({ hips: [0, .1, .2], Hips: [0, -1.35, 0], Spine: [0, 0, .42], Chest: [0, .2, .2], Head: [0, 1.0, -.4], Arm_L: [-.3, 0, 1.2], Fore_L: [-.4, 0, 0], Arm_R: [-.8, 0, -.3], Fore_R: [-1.6, 0, 0], Thigh_R: [-.2, 0, -1.75], Shin_R: [.05, 0, 0], Thigh_L: [0, 0, .12], Shin_L: [.2, 0, 0] })]
];
const SWORD = [
  [pose({ ...stanceLegs, hips: [0, -.1, -.2], Spine: [-.22, 0, 0], Chest: [-.2, 0, 0], Head: [.1, .3, 0], Arm_R: [-2.75, 0, -.18], Fore_R: [-.7, 0, 0], blade: [0, .45, -.9], edge: [0, .9, .45], two: 1 }),
   pose({ ...stanceLegs, hips: [0, -.55, .65], Spine: [.42, 0, 0], Chest: [.22, .25, 0], Head: [-.45, 0, 0], Arm_R: [-.95, 0, .05], Fore_R: [-.2, 0, .1], blade: [0, -.42, .91], edge: [0, -.91, -.42], two: 1, Thigh_L: [-1.0, .1, .16], Shin_L: [1.15, 0, 0], Thigh_R: [.75, -.1, -.2], Shin_R: [.2, 0, 0] })],
  [pose({ ...stanceLegs, Hips: [0, -1.0, 0], Chest: [0, -.5, 0], Head: [0, 1.25, 0], Arm_R: [-1.25, -.6, -1.0], Fore_R: [-.7, 0, 0], Arm_L: [-.9, 0, -.3], Fore_L: [-1.2, 0, 0], blade: [-.75, .12, -.65], edge: [.65, 0, -.75] }),
   pose({ ...stanceLegs, hips: [0, -.4, .4], Hips: [0, .45, 0], Spine: [.1, .2, 0], Chest: [.05, .55, 0], Head: [0, -.9, 0], Arm_R: [-1.45, .5, .55], Fore_R: [-.15, 0, 0], Arm_L: [.5, 0, .8], Fore_L: [-.5, 0, 0], blade: [.93, .02, .36], edge: [.36, 0, -.93] })],
  [pose({ hips: [0, -.75, 0], Hips: [0, -1.2, 0], Spine: [.4, 0, 0], Head: [-.2, .8, 0], Arm_R: [-.3, 0, .6], Fore_R: [-.9, 0, 0], Arm_L: [-.6, 0, -.4], Fore_L: [-1.1, 0, 0], Thigh_L: [-1.25, 0, .25], Shin_L: [1.7, 0, 0], Thigh_R: [-.2, 0, -.3], Shin_R: [1.6, 0, 0], blade: [.6, -.3, -.74], edge: [-.7, .1, -.7] }),
   pose({ hips: [0, .35, .3], Hips: [-.1, .2, 0], Spine: [-.25, 0, 0], Chest: [-.1, .3, 0], Head: [.15, -.4, 0], Arm_R: [-2.5, 0, -.5], Fore_R: [-.1, 0, 0], Arm_L: [.4, 0, 1.1], Fore_L: [-.5, 0, 0], Thigh_L: [-.9, 0, .15], Shin_L: [1.5, 0, 0], Thigh_R: [.35, 0, -.15], Shin_R: [.5, 0, 0], blade: [-.25, .95, .18], edge: [0, -.2, .98] })]
];

const L = o => pose({ ...stanceLegs, ...o });
const MV = {
  jab: [L({ Hips: [0, -.35, 0], Arm_L: [-1.0, 0, .15], Fore_L: [-1.9, 0, 0], Arm_R: [-.5, 0, -.2], Fore_R: [-2.0, 0, .2] }),
    L({ hips: [0, -.3, .35], Hips: [0, -.55, 0], Chest: [.1, -.35, 0], Head: [-.05, .7, 0], Arm_L: [-1.6, 0, -.1], Fore_L: [-.05, 0, 0], Arm_R: [-.5, 0, -.3], Fore_R: [-2.0, 0, .2] })],
  upper: [L({ hips: [0, -.85, 0], Spine: [.45, -.2, 0], Arm_R: [.35, 0, -.3], Fore_R: [-1.7, 0, 0], Arm_L: [-.9, 0, .3], Fore_L: [-1.5, 0, 0] }),
    pose({ hips: [0, .45, .35], Spine: [-.2, .15, 0], Chest: [-.15, .4, 0], Head: [.2, -.3, 0], Arm_R: [-2.85, 0, -.1], Fore_R: [-.35, 0, 0], Arm_L: [.3, 0, .5], Fore_L: [-1.6, 0, 0], Thigh_L: [-1.1, 0, .12], Shin_L: [1.5, 0, 0], Thigh_R: [.25, 0, -.1], Shin_R: [.1, 0, 0], Foot_R: [.5, 0, 0] })],
  palms: [L({ hips: [0, -.5, -.3], Arm_L: [-.3, 0, .2], Fore_L: [-2.0, 0, 0], Arm_R: [-.3, 0, -.2], Fore_R: [-2.0, 0, 0] }),
    L({ hips: [0, -.45, .7], Spine: [.25, 0, 0], Chest: [.12, 0, 0], Head: [-.3, 0, 0], Arm_L: [-1.55, 0, -.16], Fore_L: [-.04, 0, 0], Arm_R: [-1.55, 0, .16], Fore_R: [-.04, 0, 0], Thigh_L: [-1.1, .1, .16], Shin_L: [1.2, 0, 0], Thigh_R: [.75, -.1, -.2], Shin_R: [.2, 0, 0] })],
  knee: [L({ Arm_L: [-2.0, 0, .3], Fore_L: [-.9, 0, 0], Arm_R: [-2.0, 0, -.3], Fore_R: [-.9, 0, 0] }),
    pose({ hips: [0, .3, .55], Hips: [-.15, 0, 0], Spine: [-.2, 0, 0], Head: [.15, 0, 0], Arm_L: [-.5, 0, .35], Fore_L: [-1.8, 0, 0], Arm_R: [-.5, 0, -.35], Fore_R: [-1.8, 0, 0], Thigh_R: [-2.0, 0, -.05], Shin_R: [2.2, 0, 0], Thigh_L: [.25, 0, .08], Shin_L: [.1, 0, 0], Foot_L: [.4, 0, 0] })],
  axe: [pose({ hips: [0, .1, 0], Spine: [-.15, 0, 0], Arm_L: [-.6, 0, 1.0], Fore_L: [-.8, 0, 0], Arm_R: [-.6, 0, -1.0], Fore_R: [-.8, 0, 0], Thigh_R: [-2.95, 0, -.08], Shin_R: [.05, 0, 0], Thigh_L: [.15, 0, .1] }),
    L({ hips: [0, -.45, .5], Spine: [.35, 0, 0], Arm_L: [.3, 0, .9], Fore_L: [-.6, 0, 0], Arm_R: [.3, 0, -.9], Fore_R: [-.6, 0, 0], Thigh_R: [-.9, 0, -.08], Shin_R: [.2, 0, 0] })],
  thrust: [L({ hips: [0, -.35, -.35], Hips: [0, -.85, 0], Chest: [0, -.35, 0], Head: [0, 1.0, 0], Arm_R: [-.2, 0, -.5], Fore_R: [-2.0, 0, 0], blade: [0, .05, 1], edge: [0, -1, 0], two: 1 }),
    L({ hips: [0, -.5, .9], Hips: [0, .1, 0], Spine: [.3, 0, 0], Chest: [.1, .35, 0], Head: [-.3, -.3, 0], Arm_R: [-1.55, 0, .08], Fore_R: [-.02, 0, 0], blade: [0, 0, 1], edge: [0, -1, 0], two: 1, Thigh_L: [-1.2, .1, .14], Shin_L: [1.35, 0, 0], Thigh_R: [.9, -.1, -.18], Shin_R: [.15, 0, 0] })],
  leap: [pose({ hips: [0, .7, -.2], Spine: [-.35, 0, 0], Chest: [-.2, 0, 0], Arm_R: [-3.0, 0, -.1], Fore_R: [-.9, 0, 0], Arm_L: [-2.6, 0, .3], Fore_L: [-.9, 0, 0], Thigh_L: [-1.6, 0, .2], Shin_L: [2.1, 0, 0], Thigh_R: [-.4, 0, -.15], Shin_R: [1.6, 0, 0], blade: [0, .15, -1], edge: [0, 1, .15], two: 1 }),
    L({ hips: [0, -1.0, .7], Spine: [.6, 0, 0], Chest: [.3, 0, 0], Head: [-.6, 0, 0], Arm_R: [-.7, 0, 0], Fore_R: [-.15, 0, 0], blade: [0, -.6, .8], edge: [0, -.8, -.6], two: 1, Thigh_L: [-1.5, .1, .2], Shin_L: [1.8, 0, 0], Thigh_R: [.5, -.1, -.25], Shin_R: [1.4, 0, 0] })],
  /* main abilities */
  roar: [L({ hips: [0, -.7, 0], Spine: [.35, 0, 0], Head: [.2, 0, 0], Arm_L: [-.4, 0, -.3], Fore_L: [-1.9, 0, 0], Arm_R: [-.4, 0, .3], Fore_R: [-1.9, 0, 0] }),
    pose({ hips: [0, .25, 0], Spine: [-.3, 0, 0], Chest: [-.25, 0, 0], Head: [-.25, 0, 0], Arm_L: [-.4, 0, 1.6], Fore_L: [-.5, 0, 0], Arm_R: [-.4, 0, -1.6], Fore_R: [-.5, 0, 0], Thigh_L: [-.2, 0, .4], Shin_L: [.25, 0, 0], Thigh_R: [-.2, 0, -.4], Shin_R: [.25, 0, 0] })],
  sky: [L({ hips: [0, -.6, 0], Arm_R: [.2, 0, -.4], Fore_R: [-1.4, 0, 0], blade: [0, -1, .2], edge: [0, 0, 1] }),
    pose({ hips: [0, .1, 0], Spine: [-.15, 0, 0], Head: [-.35, 0, 0], Arm_R: [-3.05, 0, -.1], Fore_R: [-.05, 0, 0], Arm_L: [-1.3, 0, .5], Fore_L: [-.3, 0, 0], Thigh_L: [-.3, 0, .25], Shin_L: [.35, 0, 0], Thigh_R: [.1, 0, -.25], blade: [0, 1, .05], edge: [0, 0, 1] })]
};
const SW = SWORD, BR = BARE;
/* three moves per style: bare handed, and with the weapon once the Sword Cloak is on */
const SETS = {
  sunforge: { bare: [BR[0], MV.jab, MV.upper], sword: [SW[0], SW[1], SW[2]], ability: MV.roar },
  moonveil: { bare: [BR[1], BR[2], MV.axe], sword: [SW[1], SW[2], MV.leap], ability: MV.sky },
  starfall: { bare: [MV.upper, MV.palms, MV.leap], sword: [MV.thrust, SW[1], MV.leap], ability: MV.sky },
  lodestone: { bare: [MV.jab, BR[0], MV.knee], sword: [MV.jab, BR[0], MV.knee], ability: MV.palms },
  voidflare: { bare: [MV.palms, MV.knee, MV.upper], sword: [SW[0], MV.thrust, MV.leap], ability: MV.roar }
};

export function makeFighter(data, opts = {}) {
  const { B, bones, holder } = plain('fighter');
  const root = new THREE.Group(), spin = new THREE.Group(), body = new THREE.Group();
  root.add(spin); spin.position.y = 3.2; spin.add(body); body.position.y = -3.2; body.add(B.root);
  const cloakMeshes = holder.children.filter(o => /Cloak/.test(o.name || ''));
  const linings = []; holder.traverse(o => { if (o.material && (o.material.name === 'lining' || o.material.name === 'core') && !linings.includes(o.material)) linings.push(o.material); });
  const hand = { R: bones.Hand_R, L: bones.Hand_L };
  const weapons = {}, sheaths = [];
  for (const s of STYLES) {
    const make = () => {
      const w = plain('wp_' + s.id), pivot = new THREE.Group(), rest = w.bones.Root.userData.rest; w.B.root.position.set(-rest.x, -rest.y, -rest.z); pivot.add(w.B.root); pivot.visible = false;
      const f = { sunforge: [.5, '#ff5a00', '#ffd060', .9, 7], moonveil: [.42, '#9db8ff', '#ffffff', .42, 2.2], voidflare: [.85, '#0a4dff', '#8fe6ff', 1.25, 8.5] }[s.id];
      if (f) { const sh = makeSheath(s.len, f[0], f[1], f[2], f[3], f[4]); pivot.add(sh); sheaths.push(sh.material); }
      if (s.id === 'lodestone') pivot.scale.setScalar(.62);
      return pivot;
    };
    weapons[s.id] = s.id === 'lodestone' ? [make(), make()] : [make()];
    weapons[s.id].forEach((p, i) => { (i ? hand.L : hand.R).add(p); p.position.set(0, -.2, .02); });
  }
  const parts = makeParticles(520), trailR = makeTrail(), trailL = makeTrail(); root.add(parts.obj, trailR.obj, trailL.obj);
  const ring = new THREE.Mesh(new THREE.RingGeometry(2.0, 2.18, 48), new THREE.MeshBasicMaterial({ transparent: true, opacity: .55, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
  ring.rotation.x = -PI / 2; ring.position.y = .06; root.add(ring);
  const ring2 = ring.clone(); ring2.geometry = new THREE.RingGeometry(2.45, 2.52, 6); ring2.position.y = .05; root.add(ring2);
  const light = new THREE.PointLight('#ffffff', 0, 14, 1.6); root.add(light);

  const tint = {}; holder.traverse(o => { if (o.material && o.material.name) (tint[o.material.name] || (tint[o.material.name] = new Set())).add(o.material); });
  const stock = {}; for (const n in tint) stock[n] = [...tint[n]][0].color.clone();
  function setLook(look = {}) {
    for (const key in LOOK_MATS) LOOK_MATS[key].forEach(([name, k]) => (tint[name] || []).forEach(m => { if (look[key]) m.color.set(look[key]).multiplyScalar(k); else m.color.copy(stock[name]); }));
    body.scale.set(look.w || 1, look.h || 1, look.w || 1); body.position.y = -3.2; spin.position.y = 3.2;
  }
  let style = STYLES.find(s => s.id === opts.style) || STYLES[0], cloak = !!opts.cloak, acc = 0;
  const armed = () => cloak;
  function refresh() {
    cloakMeshes.forEach(m => m.visible = cloak);
    for (const s of STYLES) weapons[s.id].forEach(p => p.visible = armed() && s.id === style.id);
    for (const m of linings) { m.emissive.set(style.color); m.color.set(style.color).multiplyScalar(.2); }
    ring.material.color.set(style.color); ring2.material.color.set(style.hot); light.color.set(style.color);
    trailR.clear(); trailL.clear(); parts.clear();
  }
  refresh();

  const cur = JSON.parse(JSON.stringify(P0));
  const mix = (a, b, t) => { const o = {}; for (const k in a) o[k] = typeof a[k] === 'number' ? a[k] + (b[k] - a[k]) * t : a[k].map((x, i) => x + (b[k][i] - x) * t); return o; };
  const guardOf = () => !armed() ? GUARD.bare : style.id === 'starfall' ? GUARD.cane : style.id === 'lodestone' ? GUARD.tonfa : GUARD.sword;
  const movesOf = () => SETS[style.id][armed() ? 'sword' : 'bare'];

  /* two-bone reach so the free hand can join the sword grip */
  const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), qa = new THREE.Quaternion(), tmp = V(), tmp2 = V(), tmp3 = V();
  function reach(S, target) {
    const up = bones['Arm_' + S], fore = bones['Fore_' + S], h = bones['Hand_' + S], par = up.parent;
    par.updateWorldMatrix(true, false);
    const t = par.worldToLocal(target.clone()).sub(up.position), a = fore.position.length(), b = h.position.length();
    const d = clamp(t.length(), Math.abs(a - b) + .05, a + b - .01), dir = t.clone().normalize();
    const along = (a * a - b * b + d * d) / (2 * d), out = Math.sqrt(Math.max(0, a * a - along * along));
    const pole = V(S === 'L' ? 1 : -1, -.8, -.45); pole.addScaledVector(dir, -pole.dot(dir)).normalize();
    const elbow = dir.clone().multiplyScalar(along).addScaledVector(pole, out);
    q1.setFromUnitVectors(tmp.copy(fore.position).normalize(), tmp2.copy(elbow).normalize()); up.quaternion.copy(q1);
    const rest = dir.clone().multiplyScalar(d).sub(elbow).applyQuaternion(qa.copy(q1).invert()).normalize();
    fore.quaternion.copy(q2.setFromUnitVectors(tmp.copy(h.position).normalize(), rest));
  }
  function aim(pivot, bladeDir, edgeDir) {
    const y = bladeDir.clone().normalize(), z = edgeDir.clone().addScaledVector(y, -edgeDir.dot(y)).normalize(), x = y.clone().cross(z);
    q1.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
    root.getWorldQuaternion(qa); q2.copy(qa).multiply(q1);
    pivot.parent.getWorldQuaternion(qa); pivot.quaternion.copy(qa.invert().multiply(q2));
  }
  const toRoot = (obj, x, y, z) => root.worldToLocal(obj.localToWorld(V(x, y, z)));
  const rnd = (a, b) => a + Math.random() * (b - a), rv = (s, up = 0) => V(rnd(-s, s), rnd(-s, s) + up, rnd(-s, s));

  function effects(dt, T, power, quiet) {
    if (quiet) { acc = 0; parts.update(dt); return; }
    acc += dt; const step = 1 / 60;
    while (acc > step) {
      acc -= step;
      const c = style.color, h = style.hot;
      if (armed()) {
        const list = weapons[style.id];
        list.forEach((p, wi) => {
          for (let k = 0; k < (style.fx === 'fire' ? 5 : 2); k++) {
            const u = Math.random();
            if (style.fx === 'fire') parts.emit(toRoot(p, rnd(-.14, .14), .5 + u * style.len, -.34 * u * u + rnd(-.2, .3)), V(rnd(-.35, .35), rnd(.9, 2.3), rnd(-.35, .35)), rnd(.24, .6), Math.random() < .25 ? h : c, rnd(.24, .55), .75);
            else if (style.fx === 'ember') parts.emit(toRoot(p, 0, .5 + u * style.len, -.34 * u * u + rnd(0, .22)), V(rnd(-.5, .5), rnd(.5, 1.6), rnd(-.5, .5)), rnd(.12, .3), Math.random() < .4 ? h : c, rnd(.3, .65), 1);
            else if (style.fx === 'mist' && k === 0) parts.emit(toRoot(p, 0, .5 + u * style.len, -.34 * u * u), V(rnd(-.25, .25), rnd(-.35, .15), rnd(-.25, .25)), rnd(.18, .42), c, rnd(.4, .8), .4);
            else if (style.fx === 'meteor') { const a = T * 5 + k * PI + wi; parts.emit(toRoot(p, cos(a) * .55, 2.86 + sin(T * 3 + k) * .3, .86 + sin(a) * .55), rv(.2, .5), rnd(.22, .55), Math.random() < .35 ? h : c, rnd(.25, .6), .9); }
            else if (style.fx === 'volt') { const z = Math.random() < .5 ? 1.45 : -3.15; parts.emit(toRoot(p, rnd(-.2, .2), -.5 + rnd(-.2, .2), z + rnd(-.25, .25)), rv(2.4), rnd(.08, .2), Math.random() < .5 ? h : c, rnd(.06, .16), 1); }
          }
        });
      } else if (!opts.world || power > .05) {
        for (const b of [hand.R, hand.L, bones.Foot_R, bones.Foot_L]) {
          const foot = b === bones.Foot_R || b === bones.Foot_L;
          if (foot && Math.random() > .45) continue;
          parts.emit(toRoot(b, rnd(-.2, .2), foot ? rnd(-.35, 0) : rnd(-.45, -.05), foot ? rnd(-.1, .4) : rnd(-.2, .2)), V(rnd(-.3, .3), rnd(.7, 1.8) * (style.fx === 'mist' ? .5 : 1), rnd(-.3, .3)), rnd(.22, .5) * (1 + power * .8), Math.random() < .3 ? h : c, rnd(.18, .42), style.fx === 'mist' ? .45 : .7);
        }
      }
      if (Math.random() < .22 && (!opts.world || power > .05)) { const a = rnd(0, PI * 2), r = rnd(1.6, 2.5); parts.emit(V(cos(a) * r, .1, sin(a) * r), V(0, rnd(.6, 1.6), 0), rnd(.08, .2), c, rnd(.7, 1.4), .7); }
    }
    parts.update(dt);
    for (const m of sheaths) m.uniforms.t.value = T;
  }

  /* p: walk, run (0..1), wt (stride phase), air (0..1), dodge (0..1 progress), move (1..3), phase (0..1), hit */
  function animate(T, dt, p = {}) {
    let target = guardOf(); const w = p.walk || 0, run = p.run || 0, t = p.wt || 0;
    if (w > .01) {
      const g = guardOf(), s = sin(t), c2 = cos(t), k = .65 + run * .55;
      target = mix(g, pose({ ...g, hips: [0, -.1 - run * .2 + Math.abs(c2) * (.12 + run * .14), 0], Hips: [0, s * .1, 0], Spine: [.08 + run * .3, -s * .1, 0], Chest: [.02 + run * .12, -s * .08, 0], Head: [-run * .25, 0, 0],
        Thigh_L: [-s * k - run * .2, 0, .05], Shin_L: [.15 + Math.max(0, c2) * (1.0 + run * .7), 0, 0], Foot_L: [s * .25, 0, 0], Thigh_R: [s * k - run * .2, 0, -.05], Shin_R: [.15 + Math.max(0, -c2) * (1.0 + run * .7), 0, 0], Foot_R: [-s * .25, 0, 0],
        Arm_L: armed() ? g.Arm_L : [s * k * .9, 0, .16], Fore_L: armed() ? g.Fore_L : [-.5 - run * .9, 0, 0], Arm_R: armed() ? [-.2 + run * .5, 0, -.3] : [-s * k * .9, 0, -.16], Fore_R: armed() ? [-.7, 0, 0] : [-.5 - run * .9, 0, 0],
        blade: armed() && style.id !== 'starfall' ? [-.15, -.5 + .2 * (1 - run), -.85 + (1 - run) * 1.6] : g.blade, edge: g.edge, two: armed() && run < .5 ? g.two : 0 }), ease(w));
    }
    if (p.air) target = mix(target, pose({ ...target, hips: [0, .2, 0], Spine: [.18, 0, 0], Thigh_L: [-1.5, 0, .2], Shin_L: [2.0, 0, 0], Thigh_R: [-.35, 0, -.15], Shin_R: [1.3, 0, 0], Arm_L: [-.6, 0, 1.0], Fore_L: [-.8, 0, 0], two: 0 }), ease(p.air));
    let power = 0, striking = 0, turn = 0;
    if (p.move) {
      const set = movesOf()[(p.move - 1) % MOVES], x = clamp(p.phase || 0), g = guardOf();
      if (x < .32) { target = mix(g, set[0], ease(x / .32)); power = x / .32; }
      else if (x < .46) { const k = ease((x - .32) / .14); target = mix(set[0], set[1], k); power = 1; striking = 1; }
      else if (x < .72) { target = set[1]; power = 1 - (x - .46) / .26; striking = x < .56 ? 1 : 0; }
      else { target = mix(set[1], g, ease((x - .72) / .28)); }
      if (p.move === 3 && x > .28 && x < .62) turn = ease((x - .28) / .34) * PI * 2;
    }
    if (p.cast !== undefined && p.cast !== null) {
      const x = clamp(p.cast), a = SETS[style.id].ability, g = guardOf();
      if (x < .3) { target = mix(g, a[0], ease(x / .3)); power = x / .3; } else if (x < .45) { target = mix(a[0], a[1], ease((x - .3) / .15)); power = 1; }
      else if (x < .8) { target = a[1]; power = 1; } else { target = mix(a[1], g, ease((x - .8) / .2)); power = 1 - (x - .8) / .2; }
    }
    if (p.dodge) { const k = clamp(p.dodge); target = mix(target, pose({ ...target, hips: [0, -1.0, 0], Spine: [.8, 0, 0], Chest: [.5, 0, 0], Head: [.4, 0, 0], Thigh_L: [-2.1, 0, .1], Shin_L: [2.3, 0, 0], Thigh_R: [-1.9, 0, -.1], Shin_R: [2.3, 0, 0], Arm_L: [-1.2, 0, .2], Fore_L: [-1.4, 0, 0], two: 0 }), ease(clamp(sin(k * PI) * 1.6))); spin.rotation.x = ease(k) * PI * 2; } else spin.rotation.x = 0;
    if (p.hit) target = mix(target, pose({ ...target, hips: [0, -.15, -.5], Spine: [-.4, .2, 0], Head: [-.35, 0, .2], Arm_L: [-.3, 0, .9], Arm_R: [-.3, 0, -.9] }), ease(p.hit));
    const follow = Math.min(1, dt * (p.move || p.dodge || p.cast != null ? 30 : 12)), next = mix(cur, target, follow); Object.assign(cur, next);
    spin.rotation.y = turn;

    const br = sin(T * 2.0);
    for (const n in P0) {
      if (n === 'hips' || n === 'blade' || n === 'edge' || n === 'two') continue;
      const b = bones[n]; if (b) b.rotation.set(cur[n][0], cur[n][1], cur[n][2]);
    }
    bones.Chest.rotation.x += br * .025; bones.Arm_L.rotation.z += br * .02; bones.Arm_R.rotation.z -= br * .02;
    const rest = bones.Hips.userData.rest; bones.Hips.position.set(rest.x + cur.hips[0], rest.y + cur.hips[1] + br * .02, rest.z + cur.hips[2]);

    /* cloak, sash and headband flutter with speed */
    const speed = clamp(w * (.55 + run * .6) + (p.air || 0) * .7 + striking * .6 + (p.dodge ? .8 : 0), 0, 1.3);
    for (const [S, side] of [['L', 1], ['M', 0], ['R', -1]]) for (let j = 1; j <= 4; j++) {
      const b = bones['Cloak' + S + j]; if (!b) continue;
      const wave = sin(T * (3 + speed * 6) - j * .9 + side) * (.035 + speed * .09);
      b.rotation.set((j === 1 ? .08 - cur.Spine[0] * .5 - cur.Chest[0] * .5 : 0) + speed * (j === 1 ? .34 : .14) + wave, 0, side * (.02 + speed * .07) + wave * side * .5);
    }
    ['Sash_L', 'Sash_R'].forEach((n, i) => bones[n] && bones[n].rotation.set(speed * .5 + sin(T * 4 + i) * .07 * (1 + speed), 0, sin(T * 2.6 + i * 2) * .05));
    ['Band_L', 'Band_R'].forEach((n, i) => bones[n] && bones[n].rotation.set(-speed * .55 + sin(T * 5 + i * 1.7) * .12, sin(T * 3.3 + i) * .14, 0));

    root.updateWorldMatrix(true, true);
    root.getWorldQuaternion(qa); const rq = qa.clone();
    if (armed()) {
      const list = weapons[style.id];
      if (style.id === 'lodestone') list.forEach((pv, i) => {
        const h = i ? hand.L : hand.R, along = V(0, -1, 0).applyQuaternion(h.getWorldQuaternion(new THREE.Quaternion())).applyQuaternion(rq.clone().invert());
        let upd = V(0, 1, 0); if (Math.abs(along.y) > .9) upd = V(0, 0, 1); upd.addScaledVector(along, -upd.dot(along)).normalize(); aim(pv, upd, along);
      });
      else {
        aim(list[0], tmp.fromArray(cur.blade).clone(), tmp2.fromArray(cur.edge).clone());
        if (cur.two > .5 && style.id !== 'starfall') { list[0].updateWorldMatrix(true, true); reach('L', list[0].localToWorld(V(0, -.72, 0))); bones.Hand_L.rotation.set(0, 0, 0); }
      }
      root.updateWorldMatrix(true, true);
    }

    /* effects */
    if (armed()) {
      const list = weapons[style.id];
      if (style.id === 'lodestone') { trailR.push(toRoot(list[0], 0, -.5, 0), toRoot(list[0], 0, -.5, 1.6), striking * .8, style.color); trailL.push(toRoot(list[1], 0, -.5, 0), toRoot(list[1], 0, -.5, 1.6), striking * .8, style.color); }
      else if (style.id === 'starfall') { trailR.push(toRoot(list[0], 0, .9, 0), toRoot(list[0], 0, 3.2, .5), striking, style.color); trailL.clear(); }
      else { trailR.push(toRoot(list[0], 0, .5 + style.len * .35, -.04), toRoot(list[0], 0, .5 + style.len, -.34), striking, style.color); trailL.clear(); }
    } else {
      const legs = p.move && Math.abs(cur.Thigh_R[0]) + Math.abs(cur.Thigh_R[2]) > 1.2;
      const limb = legs ? bones.Foot_R : hand.R, from = legs ? bones.Shin_R : bones.Fore_R;
      trailR.push(toRoot(from, 0, -.6, 0), toRoot(limb, 0, -.5, .2), striking * .9, style.color); trailL.clear();
    }
    effects(dt, T, power, p.noFx);
    ring.rotation.z = T * .5; ring2.rotation.z = -T * .8; ring.scale.setScalar(1 + br * .03 + power * .18); ring.material.opacity = .35 + power * .45; ring2.material.opacity = .3 + power * .4;
    light.position.set(0, 3.4, 1.6); light.intensity = (5 + power * 20) * (opts.lightK || 1);
    if (opts.world) { ring.material.opacity = power * .7; ring2.material.opacity = power * .6; }
    ring.visible = ring2.visible = !p.noFx && (!opts.world || power > .02); light.visible = !opts.world || opts.lightK > 0;
  }
  setLook(opts.look || {});
  animate(0, 1, {});
  return {
    root, animate, bones, setLook, holder, parts, weaponsOf: () => weapons[style.id],
    get style() { return style; }, get cloak() { return cloak; },
    setStyle(id) { style = STYLES.find(s => s.id === id) || style; refresh(); },
    setCloak(on) { cloak = !!on; refresh(); },
    /* for the equip screen: stat bonus of the Sword Cloak */
    bonus() { return cloak ? { hp: 1.2, dmg: 1.2, speed: 1.2 } : { hp: 1, dmg: 1, speed: 1 }; }
  };
}
