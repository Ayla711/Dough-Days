import * as THREE from 'three';
import './style.css';
import { World } from './scene';
import { Dough, type DoughShape, type DoughSnapshot } from './dough';
import { Particles } from './particles';
import { Sound } from './audio';
import { HandTracker, type TrackerError } from './hands';
import { HandController, Picker, makePick, type Stage } from './gestures';
import { UI, STAGES, type Act, type UIState } from './ui';

const DOWN = new THREE.Vector3(0, -1, 0);
const ease = (t: number) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
const span = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));

const PROOF_T = 8.6;
const BAKE = { inEnd: 1.5, closeEnd: 2.2, cookEnd: 11.2, openEnd: 12.0, outEnd: 13.4 };

class App {
  private canvas = document.getElementById('stage') as HTMLCanvasElement;
  private world = new World(this.canvas);
  private dough = new Dough(32);
  private particles = new Particles();
  private sound = new Sound();
  private picker = new Picker(this.world, this.dough);
  private ui = new UI((a) => this.act(a));
  private tracker = new HandTracker(this.ui.video, this.ui.overlay);
  private hands: HandController;

  private state: UIState = {
    lang: (localStorage.getItem('gbs-lang') as 'en' | 'zh') || 'en',
    stage: 'knead', busy: false, welcome: true,
    mobile: matchMedia('(pointer: coarse)').matches && Math.min(innerWidth, innerHeight) < 820,
    cam: 'off', handSeen: false, sound: false, tool: 'cin', shape: 'bread', guide: null,
  };
  private stageTime = 0;
  private snaps: Partial<Record<Stage, DoughSnapshot>> = {};
  private time = 0;
  private lastFrame = performance.now();
  private guideTimer = 0;
  private workedOnce = false;
  private dustBudget = 0;
  private steamAcc = 0;
  private ovenScale = 1;
  private proofBowlS = 1;
  private dinged = false;

  // mouse
  private ptr = { x: 0, y: 0, inside: false, down: false, mode: 'none' as 'none' | 'press' | 'pull' | 'smooth' | 'orbit' | 'season', shift: false, alt: false, lastX: 0, lastY: 0 };
  private brushR = 0.36;
  private mPick = makePick();
  private grabOrigin = new THREE.Vector3();
  private ring: THREE.Mesh;
  private v = new THREE.Vector3(); private v2 = new THREE.Vector3();

  constructor() {
    this.world.scene.add(this.dough.group, this.particles.points);
    this.hands = new HandController(this.world, this.dough, this.picker, this.particles, {
      stage: () => this.state.stage,
      worked: (kind, at, strength) => this.worked(kind, at, strength, true),
    });
    this.ring = new THREE.Mesh(
      new THREE.RingGeometry(0.94, 1, 48),
      new THREE.MeshBasicMaterial({ color: '#fff6e2', transparent: true, opacity: 0.8, depthTest: false, side: THREE.DoubleSide }),
    );
    this.ring.renderOrder = 15;
    this.ring.visible = false;
    this.world.scene.add(this.ring);

    this.bindPointer();
    addEventListener('resize', () => this.resize());
    this.resize();
    this.ui.render(this.state);
    requestAnimationFrame(this.frame);
  }

  private set(patch: Partial<UIState>) { Object.assign(this.state, patch); this.ui.render(this.state); }

  private resize() {
    this.world.resize();
    this.particles.setViewport(innerHeight);
  }

  // ------------------------------------------------------------- UI actions

  private act(a: Act) {
    const s = this.state;
    if (a === 'hands') { this.set({ welcome: false }); void this.startHands(); }
    else if (a === 'mouse') { this.set({ welcome: false, guide: 'mouse' }); }
    else if (a === 'toggle-cam') { if (s.cam === 'on' || s.cam === 'loading') this.stopHands(); else void this.startHands(); }
    else if (a === 'sound') this.set({ sound: this.sound.toggle() });
    else if (a === 'lang') { const lang = s.lang === 'en' ? 'zh' : 'en'; localStorage.setItem('gbs-lang', lang); this.set({ lang }); }
    else if (a === 'next') this.next();
    else if (a === 'back') this.backTo(STAGES[Math.max(0, STAGES.indexOf(s.stage) - (s.stage === 'done' ? 2 : 1))]);
    else if (a === 'reset') { this.dough.reset(s.shape); this.world.orbitYaw = this.world.orbitPitch = 0; }
    else if (a === 'save') this.screenshot();
    else if (a.startsWith('shape:')) { const shape = a.slice(6) as DoughShape; this.dough.reset(shape); this.set({ shape }); }
    else if (a.startsWith('tool:')) this.set({ tool: a.slice(5) as 'cin' | 'butter' });
    else if (a.startsWith('goto:')) this.backTo(a.slice(5) as Stage);
  }

  private async startHands() {
    this.set({ cam: 'loading' });
    try {
      await this.tracker.start();
      this.set({ cam: 'on', guide: this.workedOnce ? this.state.guide : 'raise' });
    } catch (e) {
      const err = (typeof e === 'string' ? e : 'model') as TrackerError;
      this.set({ cam: err, guide: this.workedOnce ? this.state.guide : 'mouse' });
      setTimeout(() => { if (this.state.cam === err) this.set({ cam: 'off' }); }, 7000);
    }
  }

  private stopHands() {
    this.tracker.stop();
    this.hands.hide();
    this.set({ cam: 'off', handSeen: false, guide: this.state.guide === 'raise' || this.state.guide === 'poke' ? 'mouse' : this.state.guide });
  }

  private flash(guide: UIState['guide'], seconds = 4) {
    this.set({ guide });
    this.guideTimer = seconds;
  }

  // ------------------------------------------------------------- stage flow

  private enter(stage: Stage, busy = false) {
    this.stageTime = 0;
    this.dinged = false;
    this.hands.hide();
    if (this.dough.grabbing) this.dough.grabEnd();
    this.ptr.down = false; this.ptr.mode = 'none';
    this.set({ stage, busy });
  }

  private next() {
    const s = this.state;
    if (s.busy) return;
    if (s.stage === 'knead') {
      this.snaps.knead = this.dough.snapshot();
      this.proofBowlS = Math.max(1.2, this.dough.bounds().radius / 0.84);
      this.world.orbitYaw = this.world.orbitPitch = 0;
      this.enter('proof', true);
      this.flash('proofing', PROOF_T);
    } else if (s.stage === 'proof') {
      this.snaps.proof = this.dough.snapshot();
      this.enter('season');
      this.flash('season', 6);
    } else if (s.stage === 'season') {
      this.snaps.season = this.dough.snapshot();
      const b = this.dough.bounds();
      this.ovenScale = Math.min(1, 1.12 / b.radius, 1.4 / (b.height * 1.15));
      this.dough.prepareBake();
      this.world.orbitYaw = this.world.orbitPitch = 0;
      this.world.lookAt(this.world.poses.oven);
      this.enter('bake', true);
      this.flash('baking', 10);
    } else if (s.stage === 'done') {
      this.snaps = {};
      this.dough.reset(s.shape);
      this.world.orbitYaw = this.world.orbitPitch = 0;
      this.enter('knead');
    }
  }

  /** go back: restores the dough as it was when that stage was left */
  private backTo(stage: Stage) {
    const snap = this.snaps[stage];
    if (!snap || STAGES.indexOf(stage) >= STAGES.indexOf(this.state.stage)) return;
    this.dough.restore(snap);
    this.dough.group.position.set(0, 0, 0);
    this.dough.group.scale.setScalar(1);
    this.world.proofBowl.visible = false;
    this.world.cloth.visible = false;
    this.world.doorOpen = 0;
    this.world.fireLevel = 0.35;
    this.world.lookAt(this.world.poses.counter);
    this.enter(stage);
    this.set({ guide: null });
  }

  private runProof(dt: number) {
    const t = this.stageTime, w = this.world, S = this.proofBowlS;
    const rimY = 0.06 + 0.95 * 0.58 * S;
    if (!this.state.busy) return;
    // bowl pops in around the dough, and leaves at the end
    const bowlIn = ease(span(t, 0, 0.8)) * (1 - ease(span(t, PROOF_T - 0.9, PROOF_T - 0.1)));
    w.proofBowl.visible = bowlIn > 0.001;
    w.proofBowl.scale.set(S * (0.6 + 0.4 * bowlIn), 0.58 * S * bowlIn, S * (0.6 + 0.4 * bowlIn));
    // cloth settles over it, lifts off later
    const on = ease(span(t, 0.9, 1.8)) * (1 - ease(span(t, PROOF_T - 2.0, PROOF_T - 1.1)));
    w.cloth.visible = on > 0.001;
    const h = this.dough.bounds().height;
    w.cloth.scale.set(S * 1.3, Math.max(0.3, h - rimY + 0.14), S * 1.3);
    w.cloth.position.set(0, rimY + (1 - on) * 2.6, 0);
    (w.cloth.material as THREE.MeshStandardMaterial).opacity = Math.min(1, on * 1.6);
    // the rise itself
    const p = span(t, 1.2, PROOF_T - 1.6);
    if (p > 0 && p < 1) {
      this.dough.grow(Math.exp((Math.log(1.42) * dt) / (PROOF_T - 2.8)));
      this.dough.relax(3.2 * dt);
      this.dough.setProof(p);
    }
    if (t >= PROOF_T) {
      w.proofBowl.visible = false; w.cloth.visible = false;
      this.dough.setProof(1);
      this.set({ busy: false });
      this.flash('proofed', 4);
    }
  }

  private path(u: number, out: THREE.Vector3) {
    // counter → in through the oven door → rack
    const r = this.world.rackWorld, k = 1 - u;
    return out.set(
      2 * k * u * r.x + u * u * r.x,
      2 * k * u * 2.1 + u * u * r.y,
      2 * k * u * 1.6 + u * u * r.z,
    );
  }

  private runBake(dt: number) {
    const t = this.stageTime, w = this.world, g = this.dough.group;
    if (t < BAKE.inEnd) {
      w.doorOpen = ease(span(t, 0, 0.7));
      const u = ease(span(t, 0.25, BAKE.inEnd));
      this.path(u, g.position);
      g.scale.setScalar(1 + (this.ovenScale - 1) * u);
      w.fireLevel = 0.35 + 0.3 * u;
    } else if (t < BAKE.closeEnd) {
      this.path(1, g.position); g.scale.setScalar(this.ovenScale);
      w.doorOpen = 1 - ease(span(t, BAKE.inEnd, BAKE.closeEnd));
      w.fireLevel = 0.65 + 0.35 * span(t, BAKE.inEnd, BAKE.closeEnd);
    } else if (t < BAKE.cookEnd) {
      const p = span(t, BAKE.closeEnd, BAKE.cookEnd);
      w.doorOpen = 0; w.fireLevel = 1;
      this.dough.setBake(Math.pow(p, 0.85));
      const len = BAKE.cookEnd - BAKE.closeEnd;
      const rise = p < 0.6 ? 1 : 0; // oven spring happens early
      this.dough.grow(Math.exp((Math.log(1.2) * dt * rise) / (len * 0.6)), 1 + 0.012 * dt * rise);
    } else if (t < BAKE.openEnd) {
      if (!this.dinged) { this.dinged = true; this.sound.ding(); this.dough.setBake(1); w.lookAt(w.poses.counter); }
      w.doorOpen = ease(span(t, BAKE.cookEnd, BAKE.openEnd));
      w.fireLevel = 1 - 0.65 * span(t, BAKE.cookEnd, BAKE.openEnd);
    } else if (t < BAKE.outEnd) {
      const u = 1 - ease(span(t, BAKE.openEnd, BAKE.outEnd));
      this.path(u, g.position);
      g.scale.setScalar(1 + (this.ovenScale - 1) * u);
      w.fireLevel = 0.35;
    } else {
      g.position.set(0, 0, 0); g.scale.setScalar(1);
      this.enter('done');
      this.flash('done', 5);
    }
  }

  private runDone(dt: number) {
    const w = this.world;
    w.doorOpen += (0 - w.doorOpen) * Math.min(1, dt * 2.5);
    const rate = this.stageTime < 14 ? 16 : 5;
    this.steamAcc += dt * rate;
    const b = this.dough.bounds();
    while (this.steamAcc > 1) {
      this.steamAcc -= 1;
      this.particles.steam(this.v.set(0, b.height * 0.8, 0), b.radius * 0.55);
    }
  }

  // ------------------------------------------------------------- feedback

  private worked(kind: 'sculpt' | 'season', at: THREE.Vector3, strength: number, byHand: boolean) {
    if (kind === 'sculpt') {
      this.dustBudget += strength * 0.35;
      while (this.dustBudget > 1) { this.dustBudget -= 1; this.particles.flour(at, 1); }
      this.sound.squish(0.5 + strength);
    }
    if (!this.workedOnce && this.state.stage === 'knead' && (byHand || this.state.guide === 'mouse')) {
      this.workedOnce = true;
      this.flash('nice', 4);
    }
  }

  private screenshot() {
    this.ring.visible = false;
    this.world.render();
    this.canvas.toBlob((blob) => {
      if (!blob) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `my-bake-${new Date().toISOString().slice(0, 10)}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    }, 'image/png');
  }

  // ------------------------------------------------------------- mouse

  private bindPointer() {
    const c = this.canvas, p = this.ptr;
    const at = (e: PointerEvent) => {
      p.x = (e.clientX / innerWidth) * 2 - 1; p.y = -((e.clientY / innerHeight) * 2 - 1);
      p.shift = e.shiftKey; p.alt = e.altKey; p.inside = true;
    };
    c.addEventListener('contextmenu', (e) => e.preventDefault());
    c.addEventListener('pointerdown', (e) => {
      at(e);
      c.setPointerCapture(e.pointerId);
      p.down = true; p.lastX = e.clientX; p.lastY = e.clientY;
      const stage = this.state.stage;
      const pick = this.picker.pick(p.x, p.y, this.mPick);
      if (e.button === 2 || stage === 'done' || stage === 'proof' || stage === 'bake' || !pick.hit) p.mode = stage === 'bake' ? 'none' : 'orbit';
      else if (stage === 'season') p.mode = 'season';
      else if (e.altKey) {
        if (this.dough.grabStart(this.dough.toLocal(pick.point, this.v), this.brushR * 1.5)) { p.mode = 'pull'; this.grabOrigin.copy(pick.point); }
      } else p.mode = e.shiftKey ? 'smooth' : 'press';
    });
    c.addEventListener('pointermove', (e) => {
      at(e);
      if (p.down && p.mode === 'orbit') {
        this.world.orbitYaw = THREE.MathUtils.clamp(this.world.orbitYaw - (e.clientX - p.lastX) * 0.006, -1.1, 1.1);
        this.world.orbitPitch = THREE.MathUtils.clamp(this.world.orbitPitch + (e.clientY - p.lastY) * 0.004, -0.3, 0.45);
      }
      p.lastX = e.clientX; p.lastY = e.clientY;
    });
    const up = () => {
      if (p.mode === 'pull') this.dough.grabEnd();
      p.down = false; p.mode = 'none';
    };
    c.addEventListener('pointerup', up);
    c.addEventListener('pointercancel', up);
    c.addEventListener('pointerleave', () => { p.inside = false; });
    c.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.brushR = THREE.MathUtils.clamp(this.brushR * Math.exp(-e.deltaY * 0.0015), 0.16, 0.75);
    }, { passive: false });
    addEventListener('keydown', (e) => { if (e.key === 'Shift') p.shift = true; if (e.key === 'Alt') p.alt = true; });
    addEventListener('keyup', (e) => { if (e.key === 'Shift') p.shift = false; if (e.key === 'Alt') p.alt = false; });
  }

  private mouse(dt: number) {
    const p = this.ptr, d = this.dough, stage = this.state.stage;
    const editable = stage === 'knead' || stage === 'season';
    let showRing = false;
    if (editable && p.inside && !this.state.welcome) {
      const pick = this.picker.pick(p.x, p.y, this.mPick);
      const local = d.toLocal(pick.point, this.v);
      if (p.down && p.mode === 'pull') {
        this.picker.onPlane(this.grabOrigin, this.v2);
        d.grabMove(d.dirToLocal(this.v2.sub(this.grabOrigin)));
        this.worked('sculpt', this.grabOrigin, 0.3, false);
      } else if (pick.hit) {
        showRing = true;
        if (p.down && p.mode === 'press') {
          if (p.shift) p.mode = 'smooth';
          else {
            const dir = d.dirToLocal(this.v2.copy(pick.normal).multiplyScalar(-0.65).addScaledVector(DOWN, 0.35).normalize());
            d.press(local, dir, this.brushR, 1.0 * dt);
            this.worked('sculpt', pick.point, 0.7, false);
          }
        }
        if (p.down && p.mode === 'smooth') {
          if (!p.shift) p.mode = 'press';
          else { d.smooth(local, this.brushR * 1.7, 10 * dt); d.relax(0.25 * dt); this.worked('sculpt', pick.point, 0.15, false); }
        }
        if (p.down && p.mode === 'season') {
          if (this.state.tool === 'cin') { d.paint('cin', local, this.brushR * 1.3, 1.4 * dt); this.particles.cinnamon(pick.point, 3); }
          else d.paint('butter', local, this.brushR * 1.25, 1.8 * dt);
        }
        // brush ring hugging the surface
        const r = this.ring;
        r.position.copy(pick.point).addScaledVector(pick.normal, 0.03);
        r.quaternion.setFromUnitVectors(this.v2.set(0, 0, 1), pick.normal);
        const k = stage === 'season' ? 1.28 : p.shift ? 1.7 : p.alt ? 1.5 : 1;
        r.scale.setScalar(this.brushR * k * (p.down ? 0.92 : 1));
        (r.material as THREE.MeshBasicMaterial).color.set(p.alt ? '#ffb46b' : p.shift ? '#fff0b8' : '#fff6e2');
      }
    }
    this.ring.visible = showRing && !this.tracker.hands.some((h) => h.present);
    this.canvas.classList.toggle('sculpt', this.ring.visible);
  }

  // ------------------------------------------------------------- frame

  private frame = (now: number) => {
    requestAnimationFrame(this.frame);
    const dt = Math.min(0.05, (now - this.lastFrame) / 1000);
    this.lastFrame = now;
    this.tick(dt);
  };

  /** dev helper: run the simulation forward without waiting for real time */
  advance(seconds: number) { for (let t = 0; t < seconds; t += 1 / 60) this.tick(1 / 60); }

  private tick(dt: number) {
    this.time += dt;
    this.stageTime += dt;
    const s = this.state;

    this.mouse(dt);
    if (this.tracker.running) {
      const seen = this.tracker.hands.some((h) => h.present);
      if (seen !== s.handSeen) this.set({ handSeen: seen, guide: seen && s.guide === 'raise' ? 'poke' : s.guide });
      if (!s.welcome) this.hands.update(dt, this.tracker.hands, this.tracker.aspect);
    }

    if (s.stage === 'proof') this.runProof(dt);
    else if (s.stage === 'bake') this.runBake(dt);
    else if (s.stage === 'done') this.runDone(dt);
    else this.world.fireLevel += (0.35 - this.world.fireLevel) * Math.min(1, dt * 2);

    if (this.guideTimer > 0) {
      this.guideTimer -= dt;
      if (this.guideTimer <= 0) this.set({ guide: null });
    }

    this.dough.update(dt);
    this.particles.update(dt, this.time);
    this.sound.setFire(this.world.fireLevel);
    this.sound.update(dt);
    this.world.update(this.time, dt);
    this.world.render();
  }
}

const app = new App();
if (import.meta.env.DEV) (window as unknown as { __studio: App }).__studio = app;
