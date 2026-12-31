/* Loads models/map.bin (built by tools/mapgen.py). The file is Z-up; here (x, y, z) becomes (x, z, -y). */
import * as THREE from './vendor/three.module.min.js';

const LIN = new Float32Array(256); for (let i = 0; i < 256; i++) { const c = i / 255; LIN[i] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
let cache = null;
export function loadMapData(url = 'models/map.bin?v=70') {
  return cache || (cache = fetch(url).then(r => { if (!r.ok) throw new Error('Could not load the map.'); return r.arrayBuffer(); }).then(buf => {
    const n = new DataView(buf).getUint32(0, true);
    return { head: JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), buf, base: 4 + n };
  }).catch(e => { cache = null; throw e; }));
}

export function buildMap(data) {
  const { head: H, buf, base } = data, group = new THREE.Group(), N = H.n, CELL = H.cell, EXT = H.ext, SEA = H.sea;
  const arr = (T, off, len) => new T(buf.slice(base + off, base + off + len * T.BYTES_PER_ELEMENT));
  const mats = {
    lit: new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }),
    glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
    water: new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, transparent: true, opacity: 0.82, depthWrite: false }),
    ice: new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, transparent: true, opacity: 0.9 }),
  };
  function geom(m) {
    const q = arr(Uint16Array, m.v, m.n * 3), c = arr(Uint8Array, m.c, m.n * 3), pos = new Float32Array(m.n * 3), col = new Float32Array(m.n * 3);
    for (let i = 0; i < m.n; i++) {
      const x = m.o[0] + q[i * 3] * m.s, y = m.o[1] + q[i * 3 + 1] * m.s, z = m.o[2] + q[i * 3 + 2] * m.s;
      pos[i * 3] = x; pos[i * 3 + 1] = z; pos[i * 3 + 2] = -y; col[i * 3] = LIN[c[i * 3]]; col[i * 3 + 1] = LIN[c[i * 3 + 1]]; col[i * 3 + 2] = LIN[c[i * 3 + 2]];
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setIndex(new THREE.BufferAttribute(arr(m.w === 4 ? Uint32Array : Uint16Array, m.i, m.t * 3), 1)); g.computeBoundingSphere(); return g;
  }

  /* terrain, in chunks so only what you can see gets drawn */
  const h16 = arr(Int16Array, H.h, N * N), tc = arr(Uint8Array, H.col, N * N * 3), hgt = Float32Array.from(h16, v => v / 50);
  const CH = 20;
  for (let cj = 0; cj < N - 1; cj += CH) for (let ci = 0; ci < N - 1; ci += CH) {
    const w = Math.min(CH, N - 1 - ci) + 1, d = Math.min(CH, N - 1 - cj) + 1; let top = -99;
    const pos = new Float32Array(w * d * 3), col = new Float32Array(w * d * 3), idx = [];
    for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) {
      const k = (cj + j) * N + ci + i, o = (j * w + i) * 3, x = -EXT + (ci + i) * CELL, y = -EXT + (cj + j) * CELL; top = Math.max(top, hgt[k]);
      pos[o] = x; pos[o + 1] = hgt[k]; pos[o + 2] = -y; col[o] = LIN[tc[k * 3]]; col[o + 1] = LIN[tc[k * 3 + 1]]; col[o + 2] = LIN[tc[k * 3 + 2]];
    }
    if (top < SEA - 6) continue;
    for (let j = 0; j < d - 1; j++) for (let i = 0; i < w - 1; i++) { const a = j * w + i, b = a + 1, c = a + w + 1, e = a + w; idx.push(a, b, c, a, c, e); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx); g.computeBoundingSphere();
    group.add(new THREE.Mesh(g, mats.lit));
  }
  const flat = (col, y, op) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), op < 1 ? new THREE.MeshLambertMaterial({ color: col, transparent: true, opacity: op, depthWrite: false }) : new THREE.MeshLambertMaterial({ color: col })); m.rotation.x = -Math.PI / 2; m.position.y = y; group.add(m); return m; };
  flat('#123a56', -15, 1); const sea = flat('#2a86b0', SEA, 0.8);

  for (const m of H.meshes) group.add(new THREE.Mesh(geom(m), mats[m.k]));

  /* scenery: one prototype drawn many times, bucketed by area */
  const o3 = new THREE.Object3D();
  for (const name in H.inst) {
    const I = H.inst[name], a = arr(Float32Array, I.o, I.n * 5), buckets = {};
    for (let i = 0; i < I.n; i++) { const k = Math.floor(a[i * 5] / 260) + ':' + Math.floor(a[i * 5 + 1] / 260); (buckets[k] || (buckets[k] = [])).push(i); }
    for (const part of H.protos[name]) {
      const g = geom(part);
      for (const k in buckets) {
        const ids = buckets[k], im = new THREE.InstancedMesh(g, mats[part.k], ids.length);
        ids.forEach((i, n) => { o3.position.set(a[i * 5], a[i * 5 + 2], -a[i * 5 + 1]); o3.rotation.set(0, a[i * 5 + 4], 0); o3.scale.setScalar(a[i * 5 + 3]); o3.updateMatrix(); im.setMatrixAt(n, o3.matrix); });
        im.computeBoundingSphere(); group.add(im);
      }
    }
  }

  /* every themed island has its own finer ground: flat tops stay soft coloured, cliffs are cut in layers of rock */
  const patches = (H.patches || []).map(p => ({ ...p, hg: Float32Array.from(arr(Int16Array, p.h, p.n * p.n), v => v / 50), tc: arr(Uint8Array, p.col, p.n * p.n * 3) }));
  for (const p of patches) {
    const n = p.n, rock = new THREE.Color(p.cliff), pos = [], col = [];
    const X = i => p.x0 + i * p.cell, Y = j => p.y0 + j * p.cell;
    const tri = (A, B, C) => {
      const hs = [A, B, C].map(([i, j]) => p.hg[j * n + i]), top = Math.max(...hs), low = Math.min(...hs);
      if (top < SEA - 6) return;
      const ux = (B[0] - A[0]) * p.cell, uy = (B[1] - A[1]) * p.cell, uh = hs[1] - hs[0], vx = (C[0] - A[0]) * p.cell, vy = (C[1] - A[1]) * p.cell, vh = hs[2] - hs[0];
      const nx = uy * vh - uh * vy, ny = uh * vx - ux * vh, nz = ux * vy - uy * vx, steep = Math.abs(nz) / (Math.hypot(nx, ny, nz) || 1) < 0.74 && top > SEA + 1.2 && top - low > 1.1;
      const band = Math.floor((top + low) / 3.2) & 1 ? 1.14 : 0.9;
      [A, B, C].forEach(([i, j], k) => {
        const q = (j * n + i) * 3; pos.push(X(i), hs[k], -Y(j));
        if (steep) col.push(rock.r * band, rock.g * band, rock.b * band); else col.push(LIN[p.tc[q]], LIN[p.tc[q + 1]], LIN[p.tc[q + 2]]);
      });
    };
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { tri([i, j], [i + 1, j], [i + 1, j + 1]); tri([i, j], [i + 1, j + 1], [i, j + 1]); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeBoundingSphere();
    group.add(new THREE.Mesh(g, mats.lit));
  }

  /* cogs that turn */
  const spinners = [];
  for (const [x, y, z, r, teeth, color, upright, face, speed] of H.spins || []) {
    const wheel = new THREE.Group(), m = new THREE.MeshLambertMaterial({ color, flatShading: true }), t = r * 0.17;
    wheel.add(new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.12, 6, 36), m));
    const tooth = new THREE.BoxGeometry(t * 1.5, t, t * 1.2);
    for (let k = 0; k < teeth; k++) { const a = k / teeth * Math.PI * 2, q = new THREE.Mesh(tooth, m); q.position.set(Math.cos(a) * r * 1.16, Math.sin(a) * r * 1.16, 0); q.rotation.z = a; wheel.add(q); }
    for (let k = 0; k < 3; k++) { const s = new THREE.Mesh(new THREE.BoxGeometry(r * 1.95, r * 0.12, r * 0.1), m); s.rotation.z = k * Math.PI / 3; wheel.add(s); }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.22, r * 0.22, r * 0.3, 10), new THREE.MeshLambertMaterial({ color: '#33272a', flatShading: true })); hub.rotation.x = Math.PI / 2; wheel.add(hub);
    const holder = new THREE.Group(); holder.position.set(x, z, -y); if (upright) holder.rotation.y = face + Math.PI / 2; else holder.rotation.x = -Math.PI / 2; holder.add(wheel); group.add(holder);
    spinners.push({ wheel, speed });
  }
  const tick = dt => { for (const s of spinners) s.wheel.rotation.z += s.speed * dt; };

  /* heights, bridges and solid things */
  const decks = H.decks.map(([x0, y0, x1, y1, hw, z]) => { const L = Math.hypot(x1 - x0, y1 - y0); return { x0, y0, ux: (x1 - x0) / L, uy: (y1 - y0) / L, L, hw, z }; });
  function deckAt(x, y) { for (const d of decks) { const dx = x - d.x0, dy = y - d.y0, t = dx * d.ux + dy * d.uy; if (t >= -1 && t <= d.L + 1 && Math.abs(-dx * d.uy + dy * d.ux) <= d.hw) return d; } return null; }
  function patchAt(x, y) {
    for (const p of patches) {
      const fx = (x - p.x0) / p.cell, fy = (y - p.y0) / p.cell, n = p.n;
      if (fx >= 0 && fy >= 0 && fx < n - 1 && fy < n - 1) return { p, i: fx | 0, j: fy | 0, u: fx - (fx | 0), v: fy - (fy | 0) };
    }
    return null;
  }
  function ground(x, y) {
    const q = patchAt(x, y);
    if (q) { const { p, i, j, u, v } = q, g = p.hg, n = p.n, a = g[j * n + i], b = g[j * n + i + 1], c = g[(j + 1) * n + i + 1], d = g[(j + 1) * n + i]; return u >= v ? a + (b - a) * u + (c - b) * v : a + (c - d) * u + (d - a) * v; }
    const fx = Math.min(Math.max((x + EXT) / CELL, 0), N - 1.001), fy = Math.min(Math.max((y + EXT) / CELL, 0), N - 1.001), i = fx | 0, j = fy | 0, u = fx - i, v = fy - j;
    const a = hgt[j * N + i], b = hgt[j * N + i + 1], c = hgt[(j + 1) * N + i + 1], d = hgt[(j + 1) * N + i];
    return u >= v ? a + (b - a) * u + (c - b) * v : a + (c - d) * u + (d - a) * v;
  }
  const heightAt = (x, z) => { const y = -z, h = ground(x, y), d = deckAt(x, y); return d ? Math.max(h, d.z) : h; };
  const walkable = (x, z) => Math.abs(x) < EXT - 20 && Math.abs(z) < EXT - 20 && (ground(x, -z) > SEA + 0.5 || !!deckAt(x, -z));
  const GRID = 20, cells = new Map();
  const add = (x, y, r, it) => { for (let i = Math.floor((x - r) / GRID); i <= Math.floor((x + r) / GRID); i++) for (let j = Math.floor((y - r) / GRID); j <= Math.floor((y + r) / GRID); j++) { const k = i + ':' + j; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(it); } };
  H.circ.forEach(([x, y, r]) => add(x, y, r + 2, { x, y, r }));
  H.rect.forEach(([x, y, hw, hd, a]) => add(x, y, Math.hypot(hw, hd) + 2, { x, y, hw, hd, c: Math.cos(a), s: Math.sin(a) }));
  /* push a body of radius r out of anything solid */
  function collide(p, r) {
    let x = p.x, y = -p.z; const list = cells.get(Math.floor(x / GRID) + ':' + Math.floor(y / GRID)); if (!list) return;
    for (const o of list) {
      if (o.hw === undefined) { const dx = x - o.x, dy = y - o.y, d = Math.hypot(dx, dy), m = o.r + r; if (d < m && d > 1e-4) { x = o.x + dx / d * m; y = o.y + dy / d * m; } }
      else {
        const dx = x - o.x, dy = y - o.y; let lx = dx * o.c + dy * o.s, ly = -dx * o.s + dy * o.c; const px = o.hw + r - Math.abs(lx), py = o.hd + r - Math.abs(ly);
        if (px > 0 && py > 0) { if (px < py) lx += px * Math.sign(lx || 1); else ly += py * Math.sign(ly || 1); x = o.x + lx * o.c - ly * o.s; y = o.y + lx * o.s + ly * o.c; }
      }
    }
    p.x = x; p.z = -y;
  }

  /* a flat picture of the island for the minimap and the big map */
  function picture(size, span) {
    const cv = document.createElement('canvas'); cv.width = cv.height = size; const c = cv.getContext('2d'), img = c.createImageData(size, size);
    for (let py = 0; py < size; py++) for (let px = 0; px < size; px++) {
      const x = (px / size - 0.5) * span * 2, z = (py / size - 0.5) * span * 2, i = Math.round((x + EXT) / CELL), j = Math.round((-z + EXT) / CELL), o = (py * size + px) * 4;
      let r = 29, g = 90, b = 128;
      const q = patchAt(x, -z);
      if (q) {
        const k = q.j * q.p.n + q.i, hh = q.p.hg[k];
        if (deckAt(x, -z)) { r = 190; g = 140; b = 90; } else if (hh > SEA) { const sh = Math.max(0.55, Math.min(1.35, 1 + (hh - (q.i > 0 ? q.p.hg[k - 1] : hh)) * 0.14)); r = q.p.tc[k * 3] * sh; g = q.p.tc[k * 3 + 1] * sh; b = q.p.tc[k * 3 + 2] * sh; } else if (hh > SEA - 4) { r = 70; g = 150; b = 170; }
      } else if (i >= 0 && i < N && j >= 0 && j < N) {
        const k = j * N + i, hh = hgt[k]; if (deckAt(x, -z)) { r = 190; g = 140; b = 90; } else if (hh > SEA) { const sh = Math.max(0.6, Math.min(1.3, 1 + (hh - (i > 0 ? hgt[k - 1] : hh)) * 0.09)); r = tc[k * 3] * sh; g = tc[k * 3 + 1] * sh; b = tc[k * 3 + 2] * sh; } else if (hh > SEA - 4) { r = 70; g = 150; b = 170; }
      }
      img.data[o] = r; img.data[o + 1] = g; img.data[o + 2] = b; img.data[o + 3] = 255;
    }
    c.putImageData(img, 0, 0); return cv;
  }
  const lairs = {}; for (const id in H.lairs) { const [x, y, z] = H.lairs[id]; lairs[id] = { x, z: -y, y: z }; }
  return { group, sea: SEA, tick, heightAt, walkable, collide, picture, lairs, head: H, paths: H.paths.map(p => p.map(([x, y]) => [x, -y])) };
}
