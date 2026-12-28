/* Mutation looks. Instead of hanging toys on a creature, each mutation repaints its surface with a living
   shader (molten plasma, lava fissures, nebula, marble and gold...), lights its edges, and lets energy rise
   off it. Geometry added on top is kept to a few thin, clean shapes. */
import * as THREE from './vendor/three.module.min.js';

export const SKIN = { 1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 6: 6, 11: 7, 7: 8, 8: 9, 9: 10, 10: 11, 12: 12, 13: 13 };

const HEAD = `
uniform float uFxM, uFxT, uFxK, uFxS; uniform vec3 uFxA; varying vec3 vFxP;
float fxH(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float fxN(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(fxH(i), fxH(i + vec3(1,0,0)), f.x), mix(fxH(i + vec3(0,1,0)), fxH(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(fxH(i + vec3(0,0,1)), fxH(i + vec3(1,0,1)), f.x), mix(fxH(i + vec3(0,1,1)), fxH(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fxF(vec3 p){ return fxN(p) * .55 + fxN(p * 2.1 + 7.3) * .3 + fxN(p * 4.3 + 3.1) * .15; }
float fxCell(vec3 p){ vec3 i = floor(p), f = fract(p); float a = 8., b = 8.;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
    vec3 g = vec3(float(x), float(y), float(z)), c = i + g;
    float d = length(g + vec3(fxH(c), fxH(c + 17.1), fxH(c + 43.7)) - f);
    if (d < a) { b = a; a = d; } else if (d < b) b = d; }
  return b - a; }
vec3 fxHue(float h){ return clamp(abs(mod(h * 6. + vec3(0., 4., 2.), 6.) - 3.) - 1., 0., 1.); }
`;

const BODY = `
if (uFxM > 0.5) {
  vec3 p = vFxP * uFxS; float t = uFxT; int m = int(uFxM + 0.5);
  float rim = pow(1.0 - clamp(abs(dot(normalize(vViewPosition), normal)), 0.0, 1.0), 2.2);
  vec3 e = vec3(0.0);
  if (m == 1) {          /* planetary: oceans, continents and drifting cloud */
    float land = smoothstep(.49, .53, fxF(p * 2.4)), cl = smoothstep(.56, .74, fxF(p * 2.8 + vec3(t * .16, 0., t * .09)));
    vec3 g = mix(vec3(.01, .09, .32), vec3(.06, .25, .06), land);
    g = mix(g, vec3(.45, .34, .16), smoothstep(.62, .7, fxF(p * 2.4)));
    diffuseColor.rgb = mix(diffuseColor.rgb, mix(g, vec3(.78, .82, .88), cl * .85), .9);
    e = vec3(.12, .4, 1.) * rim * 1.5;
  } else if (m == 2) {   /* star: boiling plasma */
    float w = fxF(p * 2.2 + vec3(0., -t * .22, 0.)), a = fxF(p * 4.2 + vec3(w * 2.2, -t * .5, w));
    diffuseColor.rgb *= .12;
    e = mix(vec3(.42, .025, 0.), vec3(1., .34, .01), smoothstep(.34, .56, a)) + vec3(1., .85, .35) * smoothstep(.62, .78, a) * 1.3;
    e += vec3(1., .5, .08) * rim * 1.6;
  } else if (m == 3) {   /* impact: broken rock with molten fissures */
    float c = fxCell(p * 3.4), crack = 1. - smoothstep(.015, .11, c), pulse = .7 + .3 * sin(t * 2.6 - p.y * 5.);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.035, .026, .022) * (.6 + fxF(p * 9.)), .9);
    e = mix(vec3(1., .12, 0.), vec3(1., .66, .08), crack * crack) * crack * 2.1 * pulse + vec3(1., .2, 0.) * rim * .55;
  } else if (m == 4) {   /* solar system: brushed gold with orbit lines sweeping over it */
    float band = abs(fract((length(p.xz) * 2.2 + p.y * 3.1) - t * .28) - .5), line = 1. - smoothstep(.0, .05, band);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62, .38, .07) * (.75 + .5 * fxN(p * vec3(3., 40., 3.))), .72);
    e = vec3(1., .72, .2) * line * 1.15 + vec3(1., .62, .15) * rim * .8;
  } else if (m == 5) {   /* black hole: light bending off a dark body, dragged in a spiral */
    float an = atan(p.z, p.x), s = fxN(vec3(an * 3. + length(p.xz) * 7. - t * 1.5, p.y * 5. + t * .9, 0.));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.012, .006, .03), .9);
    e = vec3(.35, .12, .95) * smoothstep(.62, .84, s) * .9 + mix(vec3(.45, .18, 1.), vec3(1., .72, .45), rim) * pow(rim, 1.4) * 2.4;
  } else if (m == 6) {   /* rift: the surface splits and two colours leak through */
    float c = fxCell(p * 2.7 + vec3(0., sin(t * .7) * .2, 0.)), crack = 1. - smoothstep(.02, .12, c);
    float side = smoothstep(.45, .55, fxF(p * 1.7 + t * .12));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.015, .05, .08), .82);
    e = mix(vec3(0., .9, .85), vec3(1., .08, .75), side) * (crack * 1.8 + rim * 1.3);
  } else if (m == 7) {   /* universe: deep nebula clouds, no points of light */
    float a = fxF(p * 1.9 + vec3(t * .05, 0., 0.)), b = fxF(p * 3.3 - vec3(0., t * .07, 0.) + a * 2.);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.006, .01, .05), .9);
    e = vec3(.02, .09, .55) * smoothstep(.3, .7, a) + vec3(.55, .07, .62) * smoothstep(.55, .8, b) + vec3(.1, .75, .9) * smoothstep(.66, .84, a * b * 2.) * .9;
    e += vec3(.25, .55, 1.) * rim * 1.2;
  } else if (m == 8) {   /* multiverse: two realities sliding through each other */
    float sl = smoothstep(.46, .54, fxN(vec3(p.y * 6. - t * 1.1, p.x * 1.5, t * .3)));
    vec3 c = mix(fxHue(.74 + .06 * sin(t)), fxHue(.5 + .06 * cos(t * .8)), sl);
    diffuseColor.rgb = mix(diffuseColor.rgb, c * .22, .65);
    e = c * (rim * 1.7 + (1. - smoothstep(.0, .06, abs(sl - .5))) * .9 + .06);
  } else if (m == 9) {   /* omniverse: cut prism, every colour at once */
    float h = fract(dot(normal, vec3(.45, .35, .2)) + p.y * .45 - t * .12);
    vec3 c = mix(fxHue(h), vec3(1.), .12);
    diffuseColor.rgb = mix(diffuseColor.rgb, c * .5, .72);
    e = c * (rim * 1.5 + .14);
  } else if (m == 10) {  /* absolute: white marble, gold veins */
    float v = abs(fxF(p * 2.3 + fxF(p * 4.) * 1.6) - .5), vein = 1. - smoothstep(.006, .034, v);
    diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.82, .8, .75), vec3(.55, .36, .07), vein), .93);
    e = vec3(1., .72, .24) * vein * (.55 + .25 * sin(t * 2. + p.y * 4.)) + vec3(1., .86, .55) * rim * .75;
  } else if (m == 11) {  /* the one: a body made of first light */
    float a = fxF(p * 2.6 - vec3(0., t * .45, 0.));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.55, .5, .4), .85);
    e = vec3(1., .86, .55) * (rim * 1.7 + smoothstep(.55, .8, a) * .7 + .05);
  } else if (m == 12) {  /* determination: a heartbeat travelling out from the chest */
    float beat = fract(length(p - vec3(0., .55, .1)) * 1.5 - t * .9), wave = smoothstep(.8, .96, beat) * (1. - smoothstep(.96, 1., beat));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.09, .003, .006), .86);
    e = vec3(1., .015, .015) * (wave * 2.1 + rim * 1.45);
  } else {               /* ???: the picture tears */
    float row = floor(p.y * 16.), k = floor(t * 9.), tear = step(.86, fxH(vec3(row, k, 1.)));
    float g = fxH(floor(p * 34.) + k);
    diffuseColor.rgb = vec3(.002) + vec3(g * g * .06);
    e = vec3(rim) * .65 + tear * mix(vec3(1., .02, .2), vec3(0., .85, .9), step(.5, fxH(vec3(row, k, 2.)))) * 1.4;
  }
  totalEmissiveRadiance = totalEmissiveRadiance * .25 + e * uFxK;
}
`;

function patch(mt) {
  if (mt.userData.fx) return mt.userData.fx;
  const u = mt.userData.fx = { uFxM: { value: 0 }, uFxT: { value: 0 }, uFxK: { value: 1 }, uFxS: { value: 1 }, uFxA: { value: new THREE.Color('#ffffff') } };
  if (!mt.isMeshStandardMaterial) return u;
  mt.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = 'varying vec3 vFxP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFxP = position;');
    sh.fragmentShader = HEAD + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + BODY);
  };
  mt.customProgramCacheKey = () => 'mutfx';
  mt.needsUpdate = true;
  return u;
}

/* paint (or clear, with mode 0) every material of the creature. Eyes and glowing parts keep their own light. */
export function paint(B, mode, color, power) {
  if (!B.matBase) return [];
  const list = [], keep = new Set();
  B.root.traverse(o => { if (o.isMesh && (o.userData.role === 'eye' || o.userData.role === 'glow')) keep.add(o.material); });
  for (const mt of B.matBase.keys()) {
    if (!mode && !mt.userData.fx) continue;
    const u = patch(mt);
    u.uFxM.value = keep.has(mt) ? 0 : mode; u.uFxK.value = power || 1; u.uFxS.value = B.scale || 1; u.uFxA.value.set(color || '#ffffff'); list.push(u);
  }
  return list;
}

/* ---------- energy that rises off the body, drawn as thin streaks (never dots) ---------- */
const WV = `
attribute vec4 seed; uniform float uT, uR, uH, uPx, uSwirl; varying float vA;
void main(){
  float k = fract(seed.x + uT * (.16 + seed.w * .22));
  float a = seed.y * 6.2831 + uT * uSwirl * (.5 + seed.w) + k * uSwirl * 2.;
  float r = uR * (.55 + .5 * seed.z) * (1. - k * .35);
  vec3 p = vec3(cos(a) * r, k * uH, sin(a) * r);
  vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv;
  gl_PointSize = uPx * (.5 + seed.w) / -mv.z;
  vA = sin(k * 3.14159);
}`;
const WF = `
uniform vec3 uC; uniform float uO; varying float vA;
void main(){
  vec2 q = gl_PointCoord - .5;
  float s = (1. - smoothstep(.0, .07, abs(q.x))) * (1. - smoothstep(.1, .5, abs(q.y)));
  if (s < .02) discard;
  gl_FragColor = vec4(uC, s * vA * uO);
}`;
export function wisps(color, n, R, H, swirl = 0.6, op = 0.85) {
  const g = new THREE.BufferGeometry(), seed = new Float32Array(n * 4); for (let i = 0; i < seed.length; i++) seed[i] = Math.random();
  g.setAttribute('seed', new THREE.BufferAttribute(seed, 4)); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const m = new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uR: { value: R }, uH: { value: H }, uPx: { value: 170 }, uSwirl: { value: swirl }, uC: { value: new THREE.Color(color) }, uO: { value: op } },
    vertexShader: WV, fragmentShader: WF, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; return pts;
}

/* ---------- a soft turning aura on the ground ---------- */
export function aura(color, R, op = 0.8) {
  const m = new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uC: { value: new THREE.Color(color) }, uO: { value: op } },
    vertexShader: 'varying vec2 vU; void main(){ vU = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float uT, uO; uniform vec3 uC; varying vec2 vU;
      void main(){ float r = length(vU), a = atan(vU.y, vU.x);
        float ring = smoothstep(.62, .84, r) * (1. - smoothstep(.86, 1., r));
        float flow = .55 + .45 * sin(a * 5. + r * 14. - uT * 2.4) * sin(a * 3. - uT * 1.1);
        float edge = (1. - smoothstep(.0, .018, abs(r - .86)));
        float core = (1. - smoothstep(.0, .75, r)) * .22;
        gl_FragColor = vec4(uC, (ring * flow * .75 + edge * .9 + core) * uO); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const a = new THREE.Mesh(new THREE.PlaneGeometry(R * 2, R * 2), m); a.rotation.x = -Math.PI / 2; a.position.y = 0.04; return a;
}

/* a thin polished ring: halos and orbits */
export function band(color, R, th = 0.012, op = 0.95) {
  return new THREE.Mesh(new THREE.TorusGeometry(R, th, 6, 96), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending }));
}
