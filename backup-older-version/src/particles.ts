import * as THREE from 'three';

interface P { life: number; max: number; kind: number }

/**
 * One pooled point cloud for everything small and soft: flour dust, cinnamon, butter flecks, steam.
 * kind 0 = flour (drifts up, settles), 1 = cinnamon (falls), 2 = steam (rises, swells)
 */
export class Particles {
  readonly points: THREE.Points;
  private n: number;
  private pos: Float32Array;
  private vel: Float32Array;
  private col: Float32Array;
  private size: Float32Array;
  private alpha: Float32Array;
  private meta: P[];
  private cursor = 0;
  private geo: THREE.BufferGeometry;

  constructor(n = 700) {
    this.n = n;
    this.pos = new Float32Array(n * 3);
    this.vel = new Float32Array(n * 3);
    this.col = new Float32Array(n * 3);
    this.size = new Float32Array(n);
    this.alpha = new Float32Array(n);
    this.meta = Array.from({ length: n }, () => ({ life: 0, max: 1, kind: 0 }));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aColor', new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aAlpha', new THREE.BufferAttribute(this.alpha, 1).setUsage(THREE.DynamicDrawUsage));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 50);
    this.geo = g;
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uScale: { value: 600 } },
      vertexShader: /* glsl */ `
        attribute vec3 aColor; attribute float aSize; attribute float aAlpha;
        uniform float uScale;
        varying vec3 vColor; varying float vAlpha;
        void main() {
          vColor = aColor; vAlpha = aAlpha;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = aSize * uScale / -mv.z;
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vColor; varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          float a = smoothstep(1.0, 0.15, d) * vAlpha;
          if (a < 0.004) discard;
          gl_FragColor = vec4(vColor, a);
        }`,
    });
    this.points = new THREE.Points(g, mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = 5;
  }

  setViewport(heightPx: number) {
    (this.points.material as THREE.ShaderMaterial).uniforms.uScale.value = heightPx * 0.9;
  }

  private spawn(kind: number, x: number, y: number, z: number, vx: number, vy: number, vz: number, size: number, life: number, r: number, g: number, b: number) {
    const i = this.cursor;
    this.cursor = (this.cursor + 1) % this.n;
    this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z;
    this.vel[i * 3] = vx; this.vel[i * 3 + 1] = vy; this.vel[i * 3 + 2] = vz;
    this.col[i * 3] = r; this.col[i * 3 + 1] = g; this.col[i * 3 + 2] = b;
    this.size[i] = size;
    const m = this.meta[i];
    m.life = life; m.max = life; m.kind = kind;
  }

  flour(p: THREE.Vector3, count = 2) {
    for (let k = 0; k < count; k++) {
      const a = Math.random() * 6.283, s = 0.25 + Math.random() * 0.55;
      this.spawn(0, p.x + Math.cos(a) * 0.12, p.y + 0.03, p.z + Math.sin(a) * 0.12,
        Math.cos(a) * s, 0.35 + Math.random() * 0.7, Math.sin(a) * s,
        0.035 + Math.random() * 0.05, 0.9 + Math.random() * 0.9, 1, 0.985, 0.95);
    }
  }

  cinnamon(p: THREE.Vector3, count = 3) {
    for (let k = 0; k < count; k++) {
      const a = Math.random() * 6.283, r = Math.random() * 0.3;
      this.spawn(1, p.x + Math.cos(a) * r, p.y + 0.55 + Math.random() * 0.25, p.z + Math.sin(a) * r,
        (Math.random() - 0.5) * 0.2, -0.4, (Math.random() - 0.5) * 0.2,
        0.022 + Math.random() * 0.02, 0.55, 0.36, 0.2, 0.09);
    }
  }

  steam(p: THREE.Vector3, spread: number) {
    const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * spread;
    this.spawn(2, p.x + Math.cos(a) * r, p.y, p.z + Math.sin(a) * r,
      (Math.random() - 0.5) * 0.12, 0.45 + Math.random() * 0.3, (Math.random() - 0.5) * 0.12,
      0.3 + Math.random() * 0.25, 2.4 + Math.random() * 1.4, 1, 0.99, 0.96);
  }

  update(dt: number, time: number) {
    const { pos, vel, alpha, size, meta } = this;
    for (let i = 0; i < this.n; i++) {
      const m = meta[i];
      if (m.life <= 0) { alpha[i] = 0; continue; }
      m.life -= dt;
      const t = 1 - m.life / m.max;
      const o = i * 3;
      if (m.kind === 0) {
        vel[o + 1] -= 0.9 * dt;
        vel[o] *= 1 - 1.8 * dt; vel[o + 2] *= 1 - 1.8 * dt; vel[o + 1] *= 1 - 1.2 * dt;
        alpha[i] = 0.55 * (1 - t) * Math.min(1, t * 8);
      } else if (m.kind === 1) {
        vel[o + 1] -= 3.5 * dt;
        alpha[i] = 0.9 * Math.min(1, m.life * 6);
      } else {
        vel[o] += Math.sin(time * 1.7 + i) * 0.12 * dt;
        size[i] += 0.16 * dt;
        alpha[i] = 0.3 * Math.sin(Math.PI * Math.min(1, t));
      }
      pos[o] += vel[o] * dt; pos[o + 1] += vel[o + 1] * dt; pos[o + 2] += vel[o + 2] * dt;
      if (pos[o + 1] < 0.01) { pos[o + 1] = 0.01; vel[o + 1] = 0; }
    }
    const a = this.geo.attributes;
    a.position.needsUpdate = true; a.aAlpha.needsUpdate = true; a.aSize.needsUpdate = true; a.aColor.needsUpdate = true;
  }
}
