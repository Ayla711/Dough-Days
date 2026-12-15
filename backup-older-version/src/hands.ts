import * as THREE from 'three';
import { FilesetResolver, HandLandmarker, type HandLandmarkerResult } from '@mediapipe/tasks-vision';

export type Gesture = 'none' | 'point' | 'pinch' | 'open' | 'palm' | 'fist';
export type TrackerError = 'insecure' | 'denied' | 'nocamera' | 'model';

const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

export const BONES: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [0, 17],
];

/** One Euro filter (Casiez et al.) — heavy smoothing when still, light when moving fast. */
class OneEuro {
  private x = 0; private dx = 0; private has = false;
  constructor(private minCutoff: number, private beta: number, private dCutoff = 1) {}
  reset() { this.has = false; }
  private static alpha(cutoff: number, dt: number) { const tau = 1 / (2 * Math.PI * cutoff); return 1 / (1 + tau / dt); }
  filter(v: number, dt: number) {
    if (!this.has) { this.has = true; this.x = v; this.dx = 0; return v; }
    const d = (v - this.x) / dt;
    this.dx += OneEuro.alpha(this.dCutoff, dt) * (d - this.dx);
    const cutoff = this.minCutoff + this.beta * Math.abs(this.dx);
    this.x += OneEuro.alpha(cutoff, dt) * (v - this.x);
    return this.x;
  }
}

export class HandState {
  present = false;
  /** 21 × (x, y, z): mirrored, normalised image coordinates, filtered */
  lm = new Float32Array(63);
  world = new Float32Array(63);
  gesture: Gesture = 'none';
  /** control point on screen, 0..1 (already mirrored, edges of the camera frame are cropped) */
  screen = { x: 0.5, y: 0.5 };
  size = 0;
  /** 0..1, how hard an open palm is pushing toward the camera */
  press = 0;

  private f = Array.from({ length: 63 }, () => new OneEuro(1.4, 9));
  private fw = Array.from({ length: 63 }, () => new OneEuro(2.2, 60));
  private ext = [false, false, false, false];
  private pinching = false;
  private pressing = false;
  private baseline = 0;
  private cand: Gesture = 'none';
  private candCount = 0;

  drop() {
    this.present = false;
    this.gesture = 'none';
    this.press = 0;
    this.pinching = this.pressing = false;
    this.cand = 'none'; this.candCount = 0;
    for (const f of this.f) f.reset();
    for (const f of this.fw) f.reset();
  }

  ingest(lm: { x: number; y: number; z: number }[], world: { x: number; y: number; z: number }[], dt: number, aspect: number) {
    const fresh = !this.present;
    this.present = true;
    for (let i = 0; i < 21; i++) {
      this.lm[i * 3] = this.f[i * 3].filter(1 - lm[i].x, dt);
      this.lm[i * 3 + 1] = this.f[i * 3 + 1].filter(lm[i].y, dt);
      this.lm[i * 3 + 2] = this.f[i * 3 + 2].filter(lm[i].z, dt);
      this.world[i * 3] = this.fw[i * 3].filter(-world[i].x, dt);
      this.world[i * 3 + 1] = this.fw[i * 3 + 1].filter(world[i].y, dt);
      this.world[i * 3 + 2] = this.fw[i * 3 + 2].filter(world[i].z, dt);
    }
    const L = this.lm, W = this.world;
    const d2 = (a: number, b: number) => Math.hypot((L[a * 3] - L[b * 3]) * aspect, L[a * 3 + 1] - L[b * 3 + 1]);

    // apparent size (image-height units), robust to the hand tilting
    this.size = Math.max(d2(0, 9), d2(5, 17) * 1.35);

    // finger curl from metric landmarks: cosine between proximal bone and (tip − pip)
    const curl = [0, 0, 0, 0];
    for (let k = 0; k < 4; k++) {
      const m = (5 + k * 4) * 3, p = m + 3, t = m + 9;
      const ax = W[p] - W[m], ay = W[p + 1] - W[m + 1], az = W[p + 2] - W[m + 2];
      const bx = W[t] - W[p], by = W[t + 1] - W[p + 1], bz = W[t + 2] - W[p + 2];
      const c = (ax * bx + ay * by + az * bz) / ((Math.hypot(ax, ay, az) * Math.hypot(bx, by, bz)) || 1);
      curl[k] = c;
      this.ext[k] = this.ext[k] ? c > 0.3 : c > 0.6; // hysteresis
    }

    // pinch: thumb tip to index tip, relative to hand size
    const pr = d2(4, 8) / (this.size || 1);
    this.pinching = this.pinching ? pr < 0.52 : pr < 0.3;

    // palm push: compare size with a baseline that follows quickly down, slowly up
    if (fresh || this.baseline === 0) this.baseline = this.size;
    const rate = this.size < this.baseline ? 6 : 0.22;
    this.baseline += (this.size - this.baseline) * Math.min(1, dt * rate);
    const ratio = this.size / this.baseline;
    this.pressing = this.pressing ? ratio > 1.05 : ratio > 1.13;
    this.press = this.pressing ? Math.min(1, Math.max(0.15, (ratio - 1.05) / 0.22)) : 0;

    const [i, m, r, p] = this.ext;
    const fist = !i && !m && !r && !p && curl[0] < 0.05 && (curl[1] + curl[2] + curl[3]) / 3 < 0.1;
    let g: Gesture = 'none';
    if (fist) g = 'fist';
    else if (this.pinching) g = 'pinch';
    else if (i && !m && !r && !p) g = 'point';
    else if (i && m && r && p) g = this.pressing ? 'palm' : 'open';

    // debounce: a new gesture has to hold for 3 frames (open ↔ palm is immediate)
    const soft = (a: Gesture) => (a === 'palm' ? 'open' : a);
    if (g === this.gesture) { this.cand = g; this.candCount = 0; }
    else if (soft(g) === soft(this.gesture)) { this.gesture = g; }
    else if (g === this.cand) { if (++this.candCount >= 3 || fresh) this.gesture = g; }
    else { this.cand = g; this.candCount = 1; if (fresh) this.gesture = g; }

    // control point
    let cx: number, cy: number;
    if (this.gesture === 'point') { cx = L[24]; cy = L[25]; }
    else if (this.gesture === 'pinch') { cx = (L[12] + L[24]) / 2; cy = (L[13] + L[25]) / 2; }
    else {
      cx = (L[0] + L[15] + L[27] + L[39] + L[51]) / 5;
      cy = (L[1] + L[16] + L[28] + L[40] + L[52]) / 5;
    }
    const k = 1.35;
    this.screen.x = Math.min(1, Math.max(0, (cx - 0.5) * k + 0.5));
    this.screen.y = Math.min(1, Math.max(0, (cy - 0.5) * k + 0.5));
  }
}

export class HandTracker {
  readonly hands = [new HandState(), new HandState()];
  running = false;
  aspect = 4 / 3;
  private landmarker: HandLandmarker | null = null;
  private stream: MediaStream | null = null;
  private lastVideoTime = -1;
  private lastStamp = 0;

  constructor(private video: HTMLVideoElement, private overlay: HTMLCanvasElement) {}

  /** resolves once the camera is live and the model is ready; rejects with a TrackerError */
  async start(): Promise<void> {
    if (this.running) return;
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) throw 'insecure' satisfies TrackerError;
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' }, audio: false,
      });
    } catch (e) {
      const name = (e as DOMException)?.name;
      throw (name === 'NotAllowedError' || name === 'SecurityError' ? 'denied' : 'nocamera') satisfies TrackerError;
    }
    try {
      if (!this.landmarker) {
        const vision = await FilesetResolver.forVisionTasks(new URL('./mediapipe/wasm', document.baseURI).href);
        const make = (delegate: 'GPU' | 'CPU') =>
          HandLandmarker.createFromOptions(vision, {
            baseOptions: { modelAssetPath: MODEL_URL, delegate },
            runningMode: 'VIDEO',
            numHands: 2,
            minHandDetectionConfidence: 0.55,
            minHandPresenceConfidence: 0.55,
            minTrackingConfidence: 0.5,
          });
        try { this.landmarker = await make('GPU'); } catch { this.landmarker = await make('CPU'); }
      }
      this.video.srcObject = this.stream;
      await this.video.play();
    } catch (e) {
      console.warn('[hands] model failed to load', e);
      this.stopStream();
      throw 'model' satisfies TrackerError;
    }
    this.aspect = (this.video.videoWidth || 640) / (this.video.videoHeight || 480);
    this.overlay.width = 320; this.overlay.height = Math.round(320 / this.aspect);
    this.running = true;
    this.lastStamp = performance.now();
    this.loop();
  }

  stop() {
    this.running = false;
    this.stopStream();
    for (const h of this.hands) h.drop();
    this.overlay.getContext('2d')?.clearRect(0, 0, this.overlay.width, this.overlay.height);
  }

  private stopStream() {
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    this.video.srcObject = null;
  }

  private loop = () => {
    if (!this.running || !this.landmarker) return;
    const v = this.video;
    if (v.readyState >= 2 && v.currentTime !== this.lastVideoTime) {
      this.lastVideoTime = v.currentTime;
      const now = performance.now();
      try {
        this.consume(this.landmarker.detectForVideo(v, now), now);
      } catch (e) {
        console.warn('[hands] detect failed', e);
      }
    }
    if ('requestVideoFrameCallback' in v) v.requestVideoFrameCallback(this.loop);
    else setTimeout(this.loop, 33);
  };

  /** public so a recorded/synthetic result can be fed in while developing */
  consume(res: Pick<HandLandmarkerResult, 'landmarks' | 'worldLandmarks' | 'handedness'>, now = performance.now()) {
    const dt = Math.min(0.1, Math.max(0.008, (now - this.lastStamp) / 1000));
    this.lastStamp = now;
    const seen = [false, false];
    const count = Math.min(2, res.landmarks.length);
    for (let i = 0; i < count; i++) {
      let slot = res.handedness[i]?.[0]?.categoryName === 'Left' ? 0 : 1;
      if (seen[slot]) slot = 1 - slot;
      seen[slot] = true;
      this.hands[slot].ingest(res.landmarks[i], res.worldLandmarks[i], dt, this.aspect);
    }
    for (let s = 0; s < 2; s++) if (!seen[s] && this.hands[s].present) this.hands[s].drop();
    this.draw();
  }

  private draw() {
    const c = this.overlay, ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, c.width, c.height);
    for (const h of this.hands) {
      if (!h.present) continue;
      const active = h.gesture !== 'none' && h.gesture !== 'open';
      ctx.strokeStyle = active ? 'rgba(255,150,70,0.95)' : 'rgba(255,246,225,0.9)';
      ctx.fillStyle = ctx.strokeStyle;
      ctx.lineWidth = 2; ctx.lineCap = 'round';
      ctx.beginPath();
      for (const [a, b] of BONES) {
        ctx.moveTo(h.lm[a * 3] * c.width, h.lm[a * 3 + 1] * c.height);
        ctx.lineTo(h.lm[b * 3] * c.width, h.lm[b * 3 + 1] * c.height);
      }
      ctx.stroke();
      for (let i = 0; i < 21; i++) {
        ctx.beginPath();
        ctx.arc(h.lm[i * 3] * c.width, h.lm[i * 3 + 1] * c.height, 2.4, 0, 7);
        ctx.fill();
      }
    }
  }
}

/** Translucent hand drawn in the 3D scene, anchored where the hand "touches". */
export class HandCursor {
  readonly group = new THREE.Group();
  private joints: THREE.InstancedMesh;
  private bones: THREE.LineSegments;
  private bonePos: Float32Array;
  private mat: THREE.MeshBasicMaterial;
  private lineMat: THREE.LineBasicMaterial;
  private tip: THREE.Mesh;
  private pts = Array.from({ length: 21 }, () => new THREE.Vector3());
  private idle = new THREE.Color('#fff4de');
  private hot = new THREE.Color('#ff9a4d');

  constructor() {
    this.mat = new THREE.MeshBasicMaterial({ color: this.idle, transparent: true, opacity: 0.6, depthTest: false });
    this.joints = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 10, 8), this.mat, 21);
    this.joints.frustumCulled = false;
    this.joints.renderOrder = 20;
    this.bonePos = new Float32Array(BONES.length * 6);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.bonePos, 3).setUsage(THREE.DynamicDrawUsage));
    this.lineMat = new THREE.LineBasicMaterial({ color: this.idle, transparent: true, opacity: 0.5, depthTest: false });
    this.bones = new THREE.LineSegments(g, this.lineMat);
    this.bones.frustumCulled = false;
    this.bones.renderOrder = 19;
    this.tip = new THREE.Mesh(
      new THREE.RingGeometry(0.1, 0.13, 32),
      new THREE.MeshBasicMaterial({ color: this.hot, transparent: true, opacity: 0.9, depthTest: false, side: THREE.DoubleSide }),
    );
    this.tip.renderOrder = 21;
    this.group.add(this.bones, this.joints, this.tip);
    this.group.visible = false;
  }

  private _r = new THREE.Vector3(); private _u = new THREE.Vector3(); private _f = new THREE.Vector3();
  private _m = new THREE.Matrix4();

  update(h: HandState, anchor: THREE.Vector3, camera: THREE.Camera, aspect: number, touching: boolean) {
    this.group.visible = h.present;
    if (!h.present) return;
    const L = h.lm;
    camera.matrixWorld.extractBasis(this._r, this._u, this._f); // _f points from scene toward the camera
    // which landmark is the control point?
    let cx: number, cy: number;
    if (h.gesture === 'point') { cx = L[24]; cy = L[25]; }
    else if (h.gesture === 'pinch') { cx = (L[12] + L[24]) / 2; cy = (L[13] + L[25]) / 2; }
    else { cx = (L[0] + L[15] + L[27] + L[39] + L[51]) / 5; cy = (L[1] + L[16] + L[28] + L[40] + L[52]) / 5; }
    const S = 5.2;
    for (let i = 0; i < 21; i++) {
      const ox = (L[i * 3] - cx) * aspect * S, oy = -(L[i * 3 + 1] - cy) * S, oz = -L[i * 3 + 2] * aspect * S * 0.6;
      const p = this.pts[i];
      p.copy(anchor).addScaledVector(this._r, ox).addScaledVector(this._u, oy).addScaledVector(this._f, 0.12 + oz);
      this._m.makeTranslation(p.x, p.y, p.z);
      this.joints.setMatrixAt(i, this._m);
    }
    this.joints.instanceMatrix.needsUpdate = true;
    for (let b = 0; b < BONES.length; b++) {
      const a = this.pts[BONES[b][0]], c = this.pts[BONES[b][1]];
      this.bonePos.set([a.x, a.y, a.z, c.x, c.y, c.z], b * 6);
    }
    this.bones.geometry.attributes.position.needsUpdate = true;

    const active = h.gesture !== 'none' && h.gesture !== 'open';
    this.mat.color.lerp(active ? this.hot : this.idle, 0.25);
    this.lineMat.color.copy(this.mat.color);
    this.mat.opacity = active ? 0.8 : 0.55;
    this.tip.position.copy(anchor).addScaledVector(this._f, 0.1);
    this.tip.quaternion.copy(camera.quaternion);
    const s = touching ? (active ? 0.75 : 1.15) : 1.6;
    this.tip.scale.setScalar(this.tip.scale.x + (s - this.tip.scale.x) * 0.3);
    (this.tip.material as THREE.MeshBasicMaterial).opacity = touching ? 0.95 : 0.35;
  }
}
