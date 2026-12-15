import * as THREE from 'three';
import type { Dough } from './dough';
import type { World } from './scene';
import type { Particles } from './particles';
import { HandCursor, type HandState } from './hands';

export type Stage = 'knead' | 'proof' | 'season' | 'bake' | 'done';

export interface Pick { hit: boolean; point: THREE.Vector3; normal: THREE.Vector3 }

/** Screen position → where on the dough (or on a camera-facing plane through it). */
export class Picker {
  readonly ray = new THREE.Raycaster();
  private ndc = new THREE.Vector2();
  private plane = new THREE.Plane();
  private fwd = new THREE.Vector3();
  constructor(private world: World, private dough: Dough) {}

  pick(nx: number, ny: number, out: Pick): Pick {
    this.ray.setFromCamera(this.ndc.set(nx, ny), this.world.camera);
    const hits = this.ray.intersectObject(this.dough.mesh, false);
    if (hits.length) {
      out.hit = true;
      out.point.copy(hits[0].point);
      out.normal.copy(hits[0].face!.normal).transformDirection(this.dough.mesh.matrixWorld);
    } else {
      out.hit = false;
      this.onPlane(this.dough.group.position.clone().setY(this.dough.group.position.y + 0.6), out.point);
      out.normal.set(0, 1, 0);
    }
    return out;
  }

  /** intersect the current ray with a camera-facing plane through `through` */
  onPlane(through: THREE.Vector3, out: THREE.Vector3) {
    this.world.camera.getWorldDirection(this.fwd);
    this.plane.setFromNormalAndCoplanarPoint(this.fwd, through);
    if (!this.ray.ray.intersectPlane(this.plane, out)) out.copy(through);
    return out;
  }

  aim(nx: number, ny: number) { this.ray.setFromCamera(this.ndc.set(nx, ny), this.world.camera); }
}

export const makePick = (): Pick => ({ hit: false, point: new THREE.Vector3(), normal: new THREE.Vector3(0, 1, 0) });

export interface Fx {
  stage(): Stage;
  /** called whenever a hand actually changed the dough */
  worked(kind: 'sculpt' | 'season', at: THREE.Vector3, strength: number): void;
}

const DOWN = new THREE.Vector3(0, -1, 0);

interface PerHand {
  pick: Pick; anchor: THREE.Vector3; seen: boolean;
  grab: boolean; grabOrigin: THREE.Vector3; pinchSpent: boolean; last: THREE.Vector3;
}

/** Turns two tracked hands into brush strokes. */
export class HandController {
  readonly cursors = [new HandCursor(), new HandCursor()];
  private st: PerHand[] = [0, 1].map(() => ({
    pick: makePick(), anchor: new THREE.Vector3(), seen: false,
    grab: false, grabOrigin: new THREE.Vector3(), pinchSpent: false, last: new THREE.Vector3(),
  }));
  private stretchPrev = 0;
  private rotPrev: number | null = null;
  private v = new THREE.Vector3(); private v2 = new THREE.Vector3(); private v3 = new THREE.Vector3();

  constructor(private world: World, private dough: Dough, private picker: Picker, private particles: Particles, private fx: Fx) {
    for (const c of this.cursors) world.scene.add(c.group);
  }

  hide() { for (const c of this.cursors) c.group.visible = false; this.releaseAll(); }

  private releaseAll() {
    for (const s of this.st) if (s.grab) { this.dough.grabEnd(); s.grab = false; }
    this.stretchPrev = 0; this.rotPrev = null;
  }

  update(dt: number, hands: HandState[], camAspect: number) {
    const stage = this.fx.stage();
    const interactive = stage === 'knead' || stage === 'season' || stage === 'done';
    const { dough, picker } = this;

    for (let i = 0; i < 2; i++) {
      const h = hands[i], s = this.st[i];
      if (!h.present) {
        if (s.grab) { dough.grabEnd(); s.grab = false; }
        s.seen = false; s.pinchSpent = false;
        this.cursors[i].group.visible = false;
        continue;
      }
      picker.pick(h.screen.x * 2 - 1, -(h.screen.y * 2 - 1), s.pick);
      s.last.copy(s.anchor);
      if (!s.seen) { s.anchor.copy(s.pick.point); s.last.copy(s.anchor); s.seen = true; }
      else s.anchor.lerp(s.pick.point, 1 - Math.exp(-dt * 22));
      this.cursors[i].update(h, s.anchor, this.world.camera, camAspect, s.pick.hit && interactive);
      if (h.gesture !== 'pinch') s.pinchSpent = false;
    }
    if (!interactive) { this.releaseAll(); return; }

    const [a, b] = hands;
    const both = a.present && b.present;
    const open = (h: HandState) => h.gesture === 'open' || h.gesture === 'palm';

    // ---- two hands pinching: stretch along the line between them
    if (both && stage === 'knead' && a.gesture === 'pinch' && b.gesture === 'pinch') {
      for (const s of this.st) if (s.grab) { dough.grabEnd(); s.grab = false; }
      this.st[0].pinchSpent = this.st[1].pinchSpent = true;
      const centre = this.v3.copy(dough.group.position).setY(0.6);
      picker.aim(a.screen.x * 2 - 1, -(a.screen.y * 2 - 1)); picker.onPlane(centre, this.v);
      picker.aim(b.screen.x * 2 - 1, -(b.screen.y * 2 - 1)); picker.onPlane(centre, this.v2);
      const dist = this.v.distanceTo(this.v2);
      if (this.stretchPrev > 0 && dist > 0.2) {
        const f = 1 + (dist / this.stretchPrev - 1) * 0.6;
        if (Math.abs(f - 1) > 0.002) {
          dough.stretch(dough.dirToLocal(this.v.sub(this.v2).setY(0)), f);
          this.fx.worked('sculpt', centre, Math.abs(f - 1) * 20);
        }
      }
      this.stretchPrev = dist;
      this.rotPrev = null;
      return;
    }
    this.stretchPrev = 0;

    // ---- two open hands: turn the dough like a plate
    if (both && open(a) && open(b) && a.gesture !== 'palm' && b.gesture !== 'palm') {
      const [l, r] = a.screen.x < b.screen.x ? [a, b] : [b, a];
      const ang = Math.atan2(r.screen.y - l.screen.y, (r.screen.x - l.screen.x) * camAspect);
      if (this.rotPrev !== null) {
        let d = ang - this.rotPrev;
        if (d > Math.PI) d -= Math.PI * 2; else if (d < -Math.PI) d += Math.PI * 2;
        if (Math.abs(d) < 0.5) dough.group.rotation.y -= d * 1.8;
      }
      this.rotPrev = ang;
      return;
    }
    this.rotPrev = null;
    if (stage === 'done') return;

    // ---- one hand at a time
    for (let i = 0; i < 2; i++) {
      const h = hands[i], s = this.st[i];
      if (!h.present) continue;
      const hit = s.pick.hit;
      const local = dough.toLocal(s.pick.point, this.v);
      if (s.grab && h.gesture !== 'pinch') { dough.grabEnd(); s.grab = false; }

      if (stage === 'season') {
        if (!hit) continue;
        if (h.gesture === 'pinch') {
          dough.paint('cin', local, 0.5, 1.3 * dt);
          this.particles.cinnamon(s.pick.point, 3);
          this.fx.worked('season', s.pick.point, 0.4);
        } else if (h.gesture === 'point' || h.gesture === 'fist' || h.gesture === 'palm') {
          dough.paint('butter', local, 0.45, 1.6 * dt);
          this.fx.worked('season', s.pick.point, 0.4);
        }
        continue;
      }

      switch (h.gesture) {
        case 'point': {
          if (!hit) break;
          const dir = dough.dirToLocal(this.v2.copy(s.pick.normal).multiplyScalar(-0.7).addScaledVector(DOWN, 0.3).normalize());
          dough.press(local, dir, 0.22, 0.6 * dt);
          this.fx.worked('sculpt', s.pick.point, 0.6);
          break;
        }
        case 'pinch': {
          if (!s.grab) {
            if (hit && !s.pinchSpent && !dough.grabbing && dough.grabStart(local, 0.55)) {
              s.grab = true; s.pinchSpent = true;
              s.grabOrigin.copy(s.pick.point);
            }
          } else {
            picker.aim(h.screen.x * 2 - 1, -(h.screen.y * 2 - 1));
            picker.onPlane(s.grabOrigin, this.v2);
            dough.grabMove(dough.dirToLocal(this.v2.sub(s.grabOrigin)));
            this.fx.worked('sculpt', s.grabOrigin, 0.3);
          }
          break;
        }
        case 'palm': {
          // a palm is wide: it counts as "on the dough" when it is over or right next to it
          const reach = dough.bounds().radius + 0.9;
          if (!hit && Math.hypot(local.x, local.z) > reach) break;
          if (hit) dough.press(local, dough.dirToLocal(this.v2.copy(DOWN)), 0.85, 0.75 * dt * (0.4 + h.press));
          dough.flatten(1 - 0.45 * dt * h.press);
          this.fx.worked('sculpt', s.pick.point, 1);
          break;
        }
        case 'fist': {
          if (!hit) break;
          const speed = Math.min(1.6, s.anchor.distanceTo(s.last) / Math.max(dt, 1e-3) * 0.5);
          const dir = dough.dirToLocal(this.v2.copy(s.pick.normal).multiplyScalar(-0.5).addScaledVector(DOWN, 0.5).normalize());
          dough.press(local, dir, 0.55, 0.32 * dt * (0.25 + speed));
          dough.smooth(local, 0.8, 8 * dt);
          dough.relax(0.6 * dt);
          this.fx.worked('sculpt', s.pick.point, 0.3 + speed * 0.5);
          break;
        }
      }
    }
  }
}
