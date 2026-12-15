import * as THREE from 'three';

export type DoughShape = 'bread' | 'muffin';

export interface DoughSnapshot {
  target: Float32Array;
  cin: Float32Array;
  butter: Float32Array;
  bake: number;
  proof: number;
  restVolume: number;
  rotationY: number;
}

const C_RAW = new THREE.Color('#f4e7cd');
const C_GOLD = new THREE.Color('#e3a44c');
const C_CARAMEL = new THREE.Color('#8a4a1b');
const C_CIN = new THREE.Color('#6b3a1a');
const C_BUTTER = new THREE.Color('#ffd76e');

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smoothstep = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Watertight icosphere with shared vertices (10·N²+2 vertices). */
function buildIcosphere(N: number) {
  const t = (1 + Math.sqrt(5)) / 2;
  const V = [
    [-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t],
    [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1],
  ];
  const F = [
    [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4],
    [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8],
    [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
  ];
  const map = new Map<string, number>();
  const pts: number[] = [];
  const idx: number[] = [];
  const vert = (a: number, b: number, c: number, i: number, j: number, k: number) => {
    const parts: [number, number][] = [];
    if (i) parts.push([a, i]);
    if (j) parts.push([b, j]);
    if (k) parts.push([c, k]);
    parts.sort((p, q) => p[0] - q[0]);
    const key = parts.map((p) => p[0] + ':' + p[1]).join('|');
    let id = map.get(key);
    if (id === undefined) {
      let x = 0, y = 0, z = 0;
      for (const [vi, w] of parts) {
        x += V[vi][0] * w; y += V[vi][1] * w; z += V[vi][2] * w;
      }
      const l = Math.hypot(x, y, z);
      id = pts.length / 3;
      pts.push(x / l, y / l, z / l);
      map.set(key, id);
    }
    return id;
  };
  for (const [a, b, c] of F) {
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N - i; j++) {
        const k = N - i - j;
        const v00 = vert(a, b, c, i, j, k);
        const v10 = vert(a, b, c, i + 1, j, k - 1);
        const v01 = vert(a, b, c, i, j + 1, k - 1);
        idx.push(v00, v10, v01);
        if (j < N - 1 - i) {
          const v11 = vert(a, b, c, i + 1, j + 1, k - 2);
          idx.push(v10, v11, v01);
        }
      }
    }
  }
  return { positions: new Float32Array(pts), index: new Uint32Array(idx) };
}

export class Dough {
  readonly group = new THREE.Group();
  readonly mesh: THREE.Mesh;
  readonly n: number;

  /** sculpted shape (brushes edit this) */
  target: Float32Array;
  /** drawn shape (chases target through a spring) */
  private pos: Float32Array;
  private vel: Float32Array;
  private nor: Float32Array;
  private unit: Float32Array;
  private index: Uint32Array;
  private nbrStart: Uint32Array;
  private nbrs: Uint32Array;
  private tmp: Float32Array;
  private rnd: Float32Array;
  private expo: Float32Array;
  private colors: Float32Array;
  private gloss: Float32Array;

  cin: Float32Array;
  butter: Float32Array;
  bake = 0;
  proof = 0;
  restVolume = 1;

  private geo: THREE.BufferGeometry;
  private colorsDirty = true;
  private awake = true;

  // grab state
  private grabIdx: number[] = [];
  private grabW: number[] = [];
  private grabOrig: number[] = [];
  private grabDelta = new THREE.Vector3();
  grabbing = false;

  constructor(detail = 32) {
    const { positions, index } = buildIcosphere(detail);
    this.unit = positions;
    this.index = index;
    this.n = positions.length / 3;
    const n = this.n;
    this.target = new Float32Array(n * 3);
    this.pos = new Float32Array(n * 3);
    this.vel = new Float32Array(n * 3);
    this.tmp = new Float32Array(n * 3);
    this.cin = new Float32Array(n);
    this.butter = new Float32Array(n);
    this.rnd = new Float32Array(n);
    this.expo = new Float32Array(n).fill(0.5);
    this.colors = new Float32Array(n * 3);
    this.gloss = new Float32Array(n);
    for (let i = 0; i < n; i++) this.rnd[i] = Math.random();

    // adjacency (CSR)
    const sets: Set<number>[] = Array.from({ length: n }, () => new Set<number>());
    for (let f = 0; f < index.length; f += 3) {
      const a = index[f], b = index[f + 1], c = index[f + 2];
      sets[a].add(b); sets[a].add(c);
      sets[b].add(a); sets[b].add(c);
      sets[c].add(a); sets[c].add(b);
    }
    this.nbrStart = new Uint32Array(n + 1);
    let total = 0;
    for (let i = 0; i < n; i++) { this.nbrStart[i] = total; total += sets[i].size; }
    this.nbrStart[n] = total;
    this.nbrs = new Uint32Array(total);
    for (let i = 0, o = 0; i < n; i++) for (const j of sets[i]) this.nbrs[o++] = j;

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('color', new THREE.BufferAttribute(this.colors, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aGloss', new THREE.BufferAttribute(this.gloss, 1).setUsage(THREE.DynamicDrawUsage));
    geo.setIndex(new THREE.BufferAttribute(index, 1));
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 8);
    this.geo = geo;
    this.nor = geo.attributes.normal.array as Float32Array;

    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0 });
    mat.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float aGloss;\nvarying float vGloss;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGloss = aGloss;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vGloss;')
        .replace(
          '#include <roughnessmap_fragment>',
          '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.3, clamp(vGloss, 0.0, 1.0));',
        );
    };
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    this.group.add(this.mesh);

    this.reset('bread');
  }

  // ---------------------------------------------------------------- shapes

  reset(shape: DoughShape) {
    const { n, unit, target } = this;
    for (let i = 0; i < n; i++) {
      let x = unit[i * 3], y = unit[i * 3 + 1], z = unit[i * 3 + 2];
      // a touch of hand-made irregularity
      const wob = 1 + 0.035 * Math.sin(x * 3.1 + 1.3) * Math.cos(z * 2.7 - 0.4) + 0.02 * Math.sin(y * 5 + x * 2);
      if (shape === 'bread') {
        x *= 1.42 * wob; y = y * 0.8 * wob + 0.5; z *= 1.02 * wob;
      } else {
        const s = 0.78 + 0.3 * smoothstep(-0.35, 0.25, y);
        x *= s * wob; z *= s * wob; y = y * 0.98 * wob + 0.74;
      }
      target[i * 3] = x; target[i * 3 + 1] = Math.max(0, y); target[i * 3 + 2] = z;
    }
    this.pos.set(target);
    this.vel.fill(0);
    this.cin.fill(0);
    this.butter.fill(0);
    this.expo.fill(0.5);
    this.bake = 0;
    this.proof = 0;
    this.grabbing = false;
    this.group.rotation.y = 0;
    this.restVolume = this.volume();
    this.colorsDirty = true;
    this.awake = true;
    this.computeNormals();
  }

  snapshot(): DoughSnapshot {
    return {
      target: this.target.slice(), cin: this.cin.slice(), butter: this.butter.slice(),
      bake: this.bake, proof: this.proof, restVolume: this.restVolume, rotationY: this.group.rotation.y,
    };
  }

  restore(s: DoughSnapshot) {
    this.target.set(s.target); this.cin.set(s.cin); this.butter.set(s.butter);
    this.bake = s.bake; this.proof = s.proof; this.restVolume = s.restVolume;
    this.group.rotation.y = s.rotationY;
    this.grabbing = false;
    this.colorsDirty = true;
    this.awake = true;
  }

  // ---------------------------------------------------------------- helpers

  toLocal(world: THREE.Vector3, out = new THREE.Vector3()) {
    return this.group.worldToLocal(out.copy(world));
  }

  dirToLocal(world: THREE.Vector3, out = new THREE.Vector3()) {
    return out.copy(world).applyAxisAngle(THREE.Object3D.DEFAULT_UP, -this.group.rotation.y);
  }

  volume() {
    const { index, target: p } = this;
    let v = 0;
    for (let f = 0; f < index.length; f += 3) {
      const a = index[f] * 3, b = index[f + 1] * 3, c = index[f + 2] * 3;
      v += p[a] * (p[b + 1] * p[c + 2] - p[b + 2] * p[c + 1])
        - p[a + 1] * (p[b] * p[c + 2] - p[b + 2] * p[c])
        + p[a + 2] * (p[b] * p[c + 1] - p[b + 1] * p[c]);
    }
    return Math.abs(v) / 6;
  }

  /** bounding numbers of the sculpted shape: radius in XZ around the origin, and height */
  bounds() {
    const p = this.target;
    let r2 = 0, h = 0;
    for (let i = 0; i < this.n; i++) {
      const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2];
      const d = x * x + z * z;
      if (d > r2) r2 = d;
      if (y > h) h = y;
    }
    return { radius: Math.sqrt(r2), height: h };
  }

  /** nudge the sculpted shape back toward its rest volume, scaling about the base */
  private conserve(maxStep = 0.03) {
    const v = this.volume();
    if (v < 1e-6) return;
    let s = Math.cbrt(this.restVolume / v);
    s = Math.min(1 + maxStep, Math.max(1 - maxStep, s));
    if (Math.abs(s - 1) < 1e-5) return;
    const p = this.target, n = this.n;
    let cx = 0, cz = 0;
    for (let i = 0; i < n; i++) { cx += p[i * 3]; cz += p[i * 3 + 2]; }
    cx /= n; cz /= n;
    for (let i = 0; i < n; i++) {
      p[i * 3] = cx + (p[i * 3] - cx) * s;
      p[i * 3 + 1] *= s;
      p[i * 3 + 2] = cz + (p[i * 3 + 2] - cz) * s;
    }
  }

  private floor() {
    const p = this.target;
    for (let i = 1; i < p.length; i += 3) if (p[i] < 0) p[i] = 0;
  }

  /** call after any brush edit */
  private settle(globalSmooth = 0.012) {
    if (globalSmooth > 0) this.smoothAll(globalSmooth);
    this.conserve();
    this.floor();
    this.awake = true;
  }

  // ---------------------------------------------------------------- brushes

  /**
   * Push the surface in along `dir` (local, unit). A ring around the dent bulges out so the
   * material visibly goes somewhere.
   */
  press(p: THREE.Vector3, dir: THREE.Vector3, radius: number, amount: number) {
    const t = this.target, nor = this.nor, n = this.n;
    const r2 = radius * radius;
    const ro = radius * 2.3, ro2 = ro * ro;
    let moved = 0, sumB = 0;
    const ring: number[] = [], ringW: number[] = [];
    for (let i = 0; i < n; i++) {
      const o = i * 3;
      const dx = t[o] - p.x, dy = t[o + 1] - p.y, dz = t[o + 2] - p.z;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 > ro2) continue;
      const facing = nor[o] * dir.x + nor[o + 1] * dir.y + nor[o + 2] * dir.z;
      const face = smoothstep(0.35, -0.25, facing); // only the side facing the tool
      if (face <= 0) continue;
      if (d2 < r2) {
        const w = 1 - d2 / r2;
        let disp = amount * w * w * face;
        // keep a little thickness above the counter
        if (dir.y < 0) disp = Math.min(disp, Math.max(0, (t[o + 1] - 0.07) / -dir.y));
        t[o] += dir.x * disp; t[o + 1] += dir.y * disp; t[o + 2] += dir.z * disp;
        moved += disp;
      }
      const q = (Math.sqrt(d2) / radius - 1.3) / 0.42;
      const b = Math.exp(-q * q) * face;
      if (b > 0.01) { ring.push(i); ringW.push(b); sumB += b; }
    }
    if (sumB > 0 && moved > 0) {
      const k = (moved * 0.85) / sumB;
      for (let j = 0; j < ring.length; j++) {
        const o = ring[j] * 3, d = k * ringW[j];
        t[o] += nor[o] * d; t[o + 1] += nor[o + 1] * d; t[o + 2] += nor[o + 2] * d;
      }
    }
    this.settle();
    return moved;
  }

  smooth(p: THREE.Vector3, radius: number, strength: number) {
    const t = this.target, n = this.n, tmp = this.tmp, ns = this.nbrStart, nb = this.nbrs;
    const r2 = radius * radius;
    const hit: number[] = [];
    for (let i = 0; i < n; i++) {
      const o = i * 3;
      const dx = t[o] - p.x, dy = t[o + 1] - p.y, dz = t[o + 2] - p.z;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 >= r2) continue;
      let ax = 0, ay = 0, az = 0;
      const s = ns[i], e = ns[i + 1];
      for (let k = s; k < e; k++) { const q = nb[k] * 3; ax += t[q]; ay += t[q + 1]; az += t[q + 2]; }
      const inv = 1 / (e - s);
      const w = 1 - d2 / r2;
      const f = Math.min(1, strength) * w * w;
      tmp[o] = t[o] + (ax * inv - t[o]) * f;
      tmp[o + 1] = t[o + 1] + (ay * inv - t[o + 1]) * f;
      tmp[o + 2] = t[o + 2] + (az * inv - t[o + 2]) * f;
      hit.push(i);
    }
    for (const i of hit) { const o = i * 3; t[o] = tmp[o]; t[o + 1] = tmp[o + 1]; t[o + 2] = tmp[o + 2]; }
    this.settle(0);
  }

  private smoothAll(f: number) {
    const t = this.target, n = this.n, tmp = this.tmp, ns = this.nbrStart, nb = this.nbrs;
    for (let i = 0; i < n; i++) {
      const o = i * 3;
      let ax = 0, ay = 0, az = 0;
      const s = ns[i], e = ns[i + 1];
      for (let k = s; k < e; k++) { const q = nb[k] * 3; ax += t[q]; ay += t[q + 1]; az += t[q + 2]; }
      const inv = 1 / (e - s);
      tmp[o] = t[o] + (ax * inv - t[o]) * f;
      tmp[o + 1] = t[o + 1] + (ay * inv - t[o + 1]) * f;
      tmp[o + 2] = t[o + 2] + (az * inv - t[o + 2]) * f;
    }
    t.set(tmp);
  }

  /** whole-dough relax, used by kneading and proofing */
  relax(f: number) {
    this.smoothAll(Math.min(0.5, f));
    this.settle(0);
  }

  /** squash (factor < 1) or lift (factor > 1) in Y; XZ compensates */
  flatten(factor: number) {
    const b = this.bounds();
    if (factor < 1 && b.height < 0.28) return;
    if (factor < 1 && b.radius > 3.4) return;
    const t = this.target, n = this.n;
    const side = 1 / Math.sqrt(factor);
    let cx = 0, cz = 0;
    for (let i = 0; i < n; i++) { cx += t[i * 3]; cz += t[i * 3 + 2]; }
    cx /= n; cz /= n;
    for (let i = 0; i < n; i++) {
      const o = i * 3;
      t[o] = cx + (t[o] - cx) * side;
      t[o + 1] *= factor;
      t[o + 2] = cz + (t[o + 2] - cz) * side;
    }
    this.settle(0);
  }

  /** scale along a local horizontal axis about the centroid; volume keeping thins the rest */
  stretch(axis: THREE.Vector3, factor: number) {
    const t = this.target, n = this.n;
    const ax = axis.x, az = axis.z;
    const l = Math.hypot(ax, az);
    if (l < 1e-4) return;
    const ux = ax / l, uz = az / l;
    let cx = 0, cz = 0, ext = 0;
    for (let i = 0; i < n; i++) { cx += t[i * 3]; cz += t[i * 3 + 2]; }
    cx /= n; cz /= n;
    for (let i = 0; i < n; i++) {
      const d = Math.abs((t[i * 3] - cx) * ux + (t[i * 3 + 2] - cz) * uz);
      if (d > ext) ext = d;
    }
    if (factor > 1 && ext > 3.2) return;
    if (factor < 1 && ext < 0.6) return;
    const f = Math.min(1.06, Math.max(0.94, factor));
    const side = 1 / Math.sqrt(f);
    for (let i = 0; i < n; i++) {
      const o = i * 3;
      const rx = t[o] - cx, rz = t[o + 2] - cz;
      const along = rx * ux + rz * uz;
      const px = rx - along * ux, pz = rz - along * uz;
      t[o] = cx + along * f * ux + px * side;
      t[o + 2] = cz + along * f * uz + pz * side;
      t[o + 1] *= side;
    }
    this.settle(0.01);
  }

  grabStart(p: THREE.Vector3, radius: number) {
    const t = this.target, n = this.n;
    const r2 = radius * radius;
    this.grabIdx.length = 0; this.grabW.length = 0; this.grabOrig.length = 0;
    for (let i = 0; i < n; i++) {
      const o = i * 3;
      const dx = t[o] - p.x, dy = t[o + 1] - p.y, dz = t[o + 2] - p.z;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 >= r2) continue;
      const w = 1 - d2 / r2;
      this.grabIdx.push(i); this.grabW.push(w * w * (0.4 + 0.6 * w));
      this.grabOrig.push(t[o], t[o + 1], t[o + 2]);
    }
    this.grabDelta.set(0, 0, 0);
    this.grabbing = this.grabIdx.length > 0;
    return this.grabbing;
  }

  grabMove(delta: THREE.Vector3) {
    if (!this.grabbing) return;
    this.grabDelta.copy(delta).clampLength(0, 1.5);
    this.applyGrab(1);
  }

  private applyGrab(k: number) {
    const t = this.target, d = this.grabDelta;
    for (let j = 0; j < this.grabIdx.length; j++) {
      const o = this.grabIdx[j] * 3, w = this.grabW[j] * k;
      t[o] = this.grabOrig[j * 3] + d.x * w;
      t[o + 1] = Math.max(0, this.grabOrig[j * 3 + 1] + d.y * w);
      t[o + 2] = this.grabOrig[j * 3 + 2] + d.z * w;
    }
    this.awake = true;
  }

  grabEnd() {
    if (!this.grabbing) return;
    this.applyGrab(0.82); // the dough gives back a little
    this.grabbing = false;
    this.restVolume = Math.max(this.restVolume, this.volume() * 0.98);
    this.settle(0.03);
  }

  /** toppings: returns how many vertices were touched */
  paint(kind: 'cin' | 'butter', p: THREE.Vector3, radius: number, amount: number) {
    const t = this.pos, n = this.n, nor = this.nor;
    const arr = kind === 'cin' ? this.cin : this.butter;
    const r2 = radius * radius;
    let c = 0;
    for (let i = 0; i < n; i++) {
      const o = i * 3;
      const dx = t[o] - p.x, dy = t[o + 1] - p.y, dz = t[o + 2] - p.z;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 >= r2) continue;
      if (kind === 'cin' && nor[o + 1] < -0.1) continue; // powder falls from above
      const w = 1 - d2 / r2;
      arr[i] = Math.min(1, arr[i] + amount * w);
      c++;
    }
    if (c) this.colorsDirty = true;
    return c;
  }

  // ---------------------------------------------------------------- stages

  setProof(v: number) { this.proof = v; this.colorsDirty = true; }

  /** freeze a per-vertex "how exposed am I" value so ridges brown first */
  prepareBake() {
    const { n, target: t, nor, nbrStart: ns, nbrs: nb, expo, rnd } = this;
    this.computeNormals(t);
    for (let i = 0; i < n; i++) {
      const o = i * 3;
      let ax = 0, ay = 0, az = 0;
      const s = ns[i], e = ns[i + 1];
      for (let k = s; k < e; k++) { const q = nb[k] * 3; ax += t[q]; ay += t[q + 1]; az += t[q + 2]; }
      const inv = 1 / (e - s);
      const conv = nor[o] * (t[o] - ax * inv) + nor[o + 1] * (t[o + 1] - ay * inv) + nor[o + 2] * (t[o + 2] - az * inv);
      let x = 0.42 + conv * 260 + 0.22 * nor[o + 1] + (rnd[i] - 0.5) * 0.16;
      x *= 0.55 + 0.45 * smoothstep(0.0, 0.18, t[o + 1]);
      expo[i] = clamp01(x);
    }
    // soften the exposure field so browning is patchy, not noisy
    const tmp = new Float32Array(n);
    for (let pass = 0; pass < 3; pass++) {
      for (let i = 0; i < n; i++) {
        let a = expo[i];
        const s = ns[i], e = ns[i + 1];
        for (let k = s; k < e; k++) a += expo[nb[k]];
        tmp[i] = a / (e - s + 1);
      }
      expo.set(tmp);
    }
  }

  setBake(v: number) { this.bake = v; this.colorsDirty = true; }

  grow(volumeFactor: number, lift = 1) {
    this.restVolume *= volumeFactor;
    if (lift !== 1) {
      const t = this.target;
      for (let i = 1; i < t.length; i += 3) t[i] *= lift;
    }
    this.conserve(0.02);
    this.awake = true;
  }

  // ---------------------------------------------------------------- frame

  update(dt: number) {
    if (this.awake) {
      const { pos, vel, target } = this;
      const k = 210, c = 13.5;
      let energy = 0;
      for (let i = 0; i < pos.length; i++) {
        const d = target[i] - pos[i];
        const v = vel[i] + (d * k - vel[i] * c) * dt;
        vel[i] = v;
        pos[i] += v * dt;
        energy += d * d + v * v * 0.01;
      }
      for (let i = 1; i < pos.length; i += 3) if (pos[i] < 0) { pos[i] = 0; if (vel[i] < 0) vel[i] = 0; }
      this.geo.attributes.position.needsUpdate = true;
      this.computeNormals();
      if (energy < 1e-7 && !this.grabbing) this.awake = false;
    }
    if (this.colorsDirty) this.refreshColors();
  }

  private computeNormals(src: Float32Array = this.pos) {
    const { index, nor } = this;
    nor.fill(0);
    for (let f = 0; f < index.length; f += 3) {
      const a = index[f] * 3, b = index[f + 1] * 3, c = index[f + 2] * 3;
      const e1x = src[b] - src[a], e1y = src[b + 1] - src[a + 1], e1z = src[b + 2] - src[a + 2];
      const e2x = src[c] - src[a], e2y = src[c + 1] - src[a + 1], e2z = src[c + 2] - src[a + 2];
      const nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x;
      nor[a] += nx; nor[a + 1] += ny; nor[a + 2] += nz;
      nor[b] += nx; nor[b + 1] += ny; nor[b + 2] += nz;
      nor[c] += nx; nor[c + 1] += ny; nor[c + 2] += nz;
    }
    for (let i = 0; i < nor.length; i += 3) {
      const l = Math.hypot(nor[i], nor[i + 1], nor[i + 2]) || 1;
      nor[i] /= l; nor[i + 1] /= l; nor[i + 2] /= l;
    }
    this.geo.attributes.normal.needsUpdate = true;
  }

  private refreshColors() {
    const { n, colors, gloss, cin, butter, rnd, expo, bake, proof } = this;
    for (let i = 0; i < n; i++) {
      const b = clamp01(bake * (0.34 + 0.78 * expo[i]));
      let r: number, g: number, bl: number;
      if (b < 0.55) {
        const k = smoothstep(0, 1, b / 0.55);
        r = C_RAW.r + (C_GOLD.r - C_RAW.r) * k; g = C_RAW.g + (C_GOLD.g - C_RAW.g) * k; bl = C_RAW.b + (C_GOLD.b - C_RAW.b) * k;
      } else {
        const k = (b - 0.55) / 0.45;
        r = C_GOLD.r + (C_CARAMEL.r - C_GOLD.r) * k; g = C_GOLD.g + (C_CARAMEL.g - C_GOLD.g) * k; bl = C_GOLD.b + (C_CARAMEL.b - C_GOLD.b) * k;
      }
      const grain = 0.96 + 0.07 * rnd[i];
      r *= grain; g *= grain; bl *= grain;
      const bu = butter[i];
      if (bu > 0) {
        const k = bu * 0.42 * (1 - 0.55 * bake);
        r += (C_BUTTER.r - r) * k; g += (C_BUTTER.g - g) * k; bl += (C_BUTTER.b - bl) * k;
      }
      const thr = 0.06 + rnd[i] * 0.94;
      if (cin[i] > thr) {
        const k = Math.min(1, (cin[i] - thr) * 7) * 0.9;
        const dark = 1 - 0.3 * bake;
        r += (C_CIN.r * dark - r) * k; g += (C_CIN.g * dark - g) * k; bl += (C_CIN.b * dark - bl) * k;
      }
      colors[i * 3] = r; colors[i * 3 + 1] = g; colors[i * 3 + 2] = bl;
      gloss[i] = clamp01(bu * 0.9 + bake * 0.22 + proof * 0.14);
    }
    this.geo.attributes.color.needsUpdate = true;
    this.geo.attributes.aGloss.needsUpdate = true;
    this.colorsDirty = false;
  }
}
