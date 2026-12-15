import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const PAL = {
  cream: '#f4ead8',
  wheat: '#dcc195',
  caramel: '#a8672f',
  butter: '#f6d67a',
  fire: '#ff8a3c',
  cocoa: '#4a2e1c',
};

function canvasTex(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void, srgb = true) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const std = (color: string, roughness = 0.75, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, ...extra });

function shadowed<T extends THREE.Object3D>(o: T, cast = true, receive = true): T {
  o.traverse((m) => {
    if ((m as THREE.Mesh).isMesh) { m.castShadow = cast; m.receiveShadow = receive; }
  });
  return o;
}

/** cheap 1D value noise for flicker */
function noise(t: number) {
  const i = Math.floor(t), f = t - i;
  const h = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
  const u = f * f * (3 - 2 * f);
  return h(i) * (1 - u) + h(i + 1) * u;
}

export interface CameraPose { pos: THREE.Vector3; target: THREE.Vector3 }

export class World {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(32, 1, 0.1, 80);

  // camera rig
  readonly poses = {
    counter: { pos: new THREE.Vector3(0, 5.2, 10.4), target: new THREE.Vector3(0, 1.0, 0) } as CameraPose,
    oven: { pos: new THREE.Vector3(2.7, 2.5, 5.0), target: new THREE.Vector3(3.4, 1.35, -2.9) } as CameraPose,
  };
  private camPos = new THREE.Vector3();
  private camTarget = new THREE.Vector3();
  private goal: CameraPose = this.poses.counter;
  orbitYaw = 0;
  orbitPitch = 0;
  private aspectPush = 1;

  // things the flow animates
  readonly oven = new THREE.Group();
  readonly ovenDoor = new THREE.Group();
  readonly rackWorld = new THREE.Vector3();
  readonly proofBowl = new THREE.Group();
  readonly cloth: THREE.Mesh;
  readonly sideDough: THREE.Mesh;
  fireLevel = 0.35;
  doorOpen = 0;

  private fireLight!: THREE.PointLight;
  private spillLight!: THREE.PointLight;
  private flames: THREE.Mesh[] = [];
  private glowMat!: THREE.MeshBasicMaterial;
  private innerMat!: THREE.MeshStandardMaterial;

  constructor(canvas: HTMLCanvasElement) {
    const r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.08;
    this.renderer = r;

    this.scene.background = new THREE.Color('#ead7b8');
    this.scene.fog = new THREE.Fog('#ead7b8', 22, 46);

    this.buildLights();
    this.buildRoom();
    this.buildProps();
    this.buildOven();

    // proofing bowl + cloth (hidden until the proof stage)
    const bowlProfile = [
      [0.0, 0.0], [0.92, 0.0], [1.02, 0.05], [1.2, 0.5], [1.3, 0.92], [1.36, 0.95], [1.38, 0.9],
      [1.27, 0.45], [1.08, -0.02], [0.9, -0.06], [0, -0.06],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    const bowl = new THREE.Mesh(new THREE.LatheGeometry(bowlProfile, 56), std(PAL.cream, 0.35, { side: THREE.DoubleSide }));
    bowl.position.y = 0.06;
    this.proofBowl.add(shadowed(bowl));
    this.proofBowl.visible = false;
    this.scene.add(this.proofBowl);

    const clothTex = canvasTex(256, 256, (c) => {
      c.fillStyle = '#efe2c8'; c.fillRect(0, 0, 256, 256);
      c.fillStyle = 'rgba(196,128,72,0.5)';
      for (let i = 0; i < 256; i += 64) { c.fillRect(i, 0, 14, 256); c.fillRect(0, i, 256, 14); }
      c.fillStyle = 'rgba(196,128,72,0.3)';
      for (let i = 32; i < 256; i += 64) { c.fillRect(i, 0, 3, 256); c.fillRect(0, i, 256, 3); }
    });
    clothTex.wrapS = clothTex.wrapT = THREE.RepeatWrapping;
    clothTex.repeat.set(4, 2);
    const clothProfile = [
      [0.001, 1.0], [0.3, 0.97], [0.6, 0.86], [0.85, 0.66], [1.0, 0.42], [1.07, 0.2], [1.1, 0.0], [1.13, -0.22], [1.17, -0.4],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    this.cloth = new THREE.Mesh(
      new THREE.LatheGeometry(clothProfile, 48),
      std('#ffffff', 0.95, { map: clothTex, side: THREE.DoubleSide, transparent: true }),
    );
    this.cloth.castShadow = true;
    this.cloth.visible = false;
    this.scene.add(this.cloth);

    // the other dough, quietly proofing in its bowl at the back
    const sb = new THREE.Group();
    const sbowl = new THREE.Mesh(new THREE.LatheGeometry(bowlProfile, 40), std('#e9d3ae', 0.4, { side: THREE.DoubleSide }));
    sbowl.position.y = 0.06;
    this.sideDough = new THREE.Mesh(new THREE.SphereGeometry(1.02, 32, 20), std('#f4e7cd', 0.8));
    this.sideDough.scale.set(1, 0.72, 1);
    this.sideDough.position.y = 0.45;
    sb.add(sbowl, this.sideDough);
    sb.position.set(-4.5, 0, -2.3);
    sb.scale.setScalar(0.95);
    this.scene.add(shadowed(sb));

    this.camPos.copy(this.poses.counter.pos);
    this.camTarget.copy(this.poses.counter.target);
    this.resize();
  }

  // ------------------------------------------------------------------ build

  private buildLights() {
    const hemi = new THREE.HemisphereLight('#fff1d6', '#c79a6a', 1.15);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight('#ffe2b8', 3.1);
    sun.position.set(-7, 9, 3.5);
    sun.target.position.set(0.8, 0, -0.5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const sc = sun.shadow.camera;
    sc.left = -9; sc.right = 9; sc.top = 7; sc.bottom = -7; sc.near = 1; sc.far = 30;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.03;
    sun.shadow.radius = 5;
    this.scene.add(sun, sun.target);

    const fill = new THREE.DirectionalLight('#ffd9b0', 0.55);
    fill.position.set(6, 4, 8);
    this.scene.add(fill);
  }

  private buildRoom() {
    // counter: pale wood
    const wood = canvasTex(1024, 1024, (c) => {
      c.fillStyle = '#dcbf92'; c.fillRect(0, 0, 1024, 1024);
      const planks = 6, ph = 1024 / planks;
      for (let p = 0; p < planks; p++) {
        const tone = (Math.random() - 0.5) * 14;
        c.fillStyle = `rgba(${150 + tone},${100 + tone},${55 + tone},0.10)`;
        c.fillRect(0, p * ph, 1024, ph);
        for (let i = 0; i < 90; i++) {
          const y = p * ph + Math.random() * ph;
          c.strokeStyle = `rgba(${120 + Math.random() * 50},${78 + Math.random() * 30},${40},${0.04 + Math.random() * 0.09})`;
          c.lineWidth = 0.6 + Math.random() * 1.6;
          c.beginPath();
          c.moveTo(0, y);
          const wob = (Math.random() - 0.5) * 10;
          c.bezierCurveTo(340, y + wob, 680, y - wob, 1024, y);
          c.stroke();
        }
        c.fillStyle = 'rgba(110,70,35,0.28)';
        c.fillRect(0, p * ph, 1024, 2);
      }
    });
    wood.wrapS = wood.wrapT = THREE.RepeatWrapping;
    wood.repeat.set(2.4, 1.2);
    wood.anisotropy = 8;
    const counter = new THREE.Mesh(new THREE.BoxGeometry(34, 1.2, 13), std('#ffffff', 0.62, { map: wood }));
    counter.position.set(0, -0.6, -0.5);
    counter.receiveShadow = true;
    this.scene.add(counter);

    // wall: painted at low resolution on purpose, so the bilinear upscale reads as soft focus
    const WW = 40, WH = 6.5, CW = 384, CH = 64;
    const wall = canvasTex(CW, CH, (c) => {
      // helpers: world metres on the wall → canvas pixels
      const X = (x: number) => ((x + WW / 2) / WW) * CW, Y = (y: number) => ((WH - 0.25 - y) / WH) * CH;
      const box = (x0: number, y0: number, x1: number, y1: number) => c.fillRect(X(x0), Y(y1), X(x1) - X(x0), Y(y0) - Y(y1));
      const g = c.createLinearGradient(0, 0, 0, CH);
      g.addColorStop(0, '#e9d3b0'); g.addColorStop(1, '#f0dfc2');
      c.fillStyle = g; c.fillRect(0, 0, CW, CH);
      // morning window (we only ever see its lower half)
      const halo = c.createRadialGradient(X(-5.6), Y(3.6), 4, X(-5.6), Y(3.6), 90);
      halo.addColorStop(0, 'rgba(255,247,224,0.85)'); halo.addColorStop(1, 'rgba(255,247,224,0)');
      c.fillStyle = halo; c.fillRect(0, 0, CW, CH);
      c.fillStyle = '#dcbf94'; box(-7.9, 1.25, -3.3, 6.3);
      const sky = c.createLinearGradient(0, Y(6), 0, Y(1.5));
      sky.addColorStop(0, '#fffdf6'); sky.addColorStop(1, '#ffefcb');
      c.fillStyle = sky; box(-7.6, 1.55, -3.6, 6.3);
      c.fillStyle = '#e4cba2'; box(-5.7, 1.55, -5.5, 6.3); box(-7.6, 3.9, -3.6, 4.1);
      c.fillStyle = '#d2b185'; box(-8.2, 1.1, -3.0, 1.3);
      // a little plant on the sill
      c.fillStyle = 'rgba(150,160,96,0.75)'; c.beginPath(); c.arc(X(-4.3), Y(2.25), 7, 0, 7); c.fill();
      c.fillStyle = '#c98f55'; box(-4.6, 1.3, -4.0, 1.85);
      // shelf with jars, far out of focus
      c.fillStyle = 'rgba(160,110,64,0.6)'; box(-1.6, 2.35, 2.2, 2.5);
      const jars = [['#c98f55', -1.3, 0.6, 0.8], ['#f6ead2', -0.5, 0.5, 0.55], ['#b9793f', 0.2, 0.65, 1.0], ['#e9c77b', 1.1, 0.5, 0.65]] as const;
      c.globalAlpha = 0.8;
      for (const [col, x, w, h] of jars) { c.fillStyle = col; box(x, 2.5, x + w, 2.5 + h); }
      c.globalAlpha = 1;
    });
    wall.magFilter = THREE.LinearFilter;
    const wallMesh = new THREE.Mesh(new THREE.PlaneGeometry(WW, WH), new THREE.MeshBasicMaterial({ map: wall, fog: false }));
    wallMesh.position.set(0, WH / 2 - 0.25, -7.2);
    this.scene.add(wallMesh);

    // dusting of flour around the work area
    const flour = canvasTex(512, 512, (c) => {
      const g = c.createRadialGradient(256, 256, 20, 256, 256, 250);
      g.addColorStop(0, 'rgba(255,252,244,0.5)'); g.addColorStop(0.55, 'rgba(255,252,244,0.2)'); g.addColorStop(1, 'rgba(255,252,244,0)');
      c.fillStyle = g; c.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 2600; i++) {
        const a = Math.random() * Math.PI * 2, r = Math.pow(Math.random(), 0.7) * 246;
        c.fillStyle = `rgba(255,253,247,${0.15 + Math.random() * 0.55})`;
        c.beginPath();
        c.arc(256 + Math.cos(a) * r, 256 + Math.sin(a) * r, 0.5 + Math.random() * 1.8, 0, 7);
        c.fill();
      }
    });
    const flourMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(8.4, 6.6),
      new THREE.MeshStandardMaterial({ map: flour, transparent: true, depthWrite: false, roughness: 1 }),
    );
    flourMesh.rotation.x = -Math.PI / 2;
    flourMesh.position.set(0.1, 0.006, 0.3);
    flourMesh.receiveShadow = true;
    this.scene.add(flourMesh);
  }

  private buildProps() {
    const woodMat = std('#c99a63', 0.6);

    // cinnamon jar
    const jar = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.78, 28), std('#8a4f28', 0.3));
    body.position.y = 0.39;
    const label = new THREE.Mesh(new THREE.CylinderGeometry(0.345, 0.345, 0.3, 28, 1, true), std(PAL.cream, 0.8));
    label.position.y = 0.38;
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.27, 0.16, 28), std('#cfa66e', 0.85));
    lid.position.y = 0.86;
    jar.add(body, label, lid);
    jar.position.set(-3.25, 0, 1.15);
    this.scene.add(shadowed(jar));

    // butter on a little plate
    const butter = new THREE.Group();
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.62, 0.07, 36), std(PAL.cream, 0.35));
    plate.position.y = 0.035;
    const block = new THREE.Mesh(new RoundedBoxGeometry(0.86, 0.34, 0.46, 4, 0.07), std(PAL.butter, 0.38));
    block.position.set(0, 0.24, 0);
    block.rotation.y = 0.35;
    butter.add(plate, block);
    butter.position.set(3.05, 0, 1.75);
    this.scene.add(shadowed(butter));

    // rolling pin
    const pin = new THREE.Group();
    const roll = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 1.9, 6, 20), woodMat);
    roll.rotation.z = Math.PI / 2;
    const h1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.42, 4, 12), std('#b07f48', 0.55));
    h1.rotation.z = Math.PI / 2; h1.position.x = 1.42;
    const h2 = h1.clone(); h2.position.x = -1.42;
    pin.add(roll, h1, h2);
    pin.position.set(-2.7, 0.2, 2.95);
    pin.rotation.y = 0.32;
    this.scene.add(shadowed(pin));

    // wooden spoon
    const spoon = new THREE.Group();
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 12), woodMat);
    head.scale.set(1, 0.3, 0.72);
    const handle = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 1.25, 4, 10), woodMat);
    handle.rotation.z = Math.PI / 2; handle.position.x = 0.8;
    spoon.add(head, handle);
    spoon.position.set(1.7, 0.06, 3.05);
    spoon.rotation.y = -0.5;
    this.scene.add(shadowed(spoon));
  }

  private buildOven() {
    const o = this.oven;
    const enamel = std('#eadcc0', 0.42);
    const trim = std(PAL.caramel, 0.5);
    const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = o) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      parent.add(m);
      return m;
    };
    add(new THREE.BoxGeometry(3.6, 2.6, 0.2), enamel, 0, 1.45, -1.2);
    add(new THREE.BoxGeometry(0.2, 2.6, 2.6), enamel, -1.7, 1.45, 0);
    add(new THREE.BoxGeometry(0.8, 2.6, 2.6), enamel, 1.4, 1.45, 0);
    add(new THREE.BoxGeometry(3.6, 0.25, 2.6), enamel, 0, 2.625, 0);
    add(new THREE.BoxGeometry(3.6, 0.25, 2.6), enamel, 0, 0.275, 0);
    add(new THREE.BoxGeometry(3.7, 0.08, 2.7), trim, 0, 2.79, 0);
    for (const [x, z] of [[-1.55, 1.05], [1.55, 1.05], [-1.55, -1.05], [1.55, -1.05]]) {
      add(new THREE.CylinderGeometry(0.1, 0.08, 0.16, 12), trim, x, 0.08, z);
    }

    // cavity lining, lit from within
    this.innerMat = new THREE.MeshStandardMaterial({
      color: '#3a2014', roughness: 0.95, side: THREE.BackSide, emissive: new THREE.Color(PAL.fire), emissiveIntensity: 0.12,
    });
    const inner = add(new THREE.BoxGeometry(2.58, 2.08, 2.3), this.innerMat, -0.3, 1.45, 0.02);
    inner.castShadow = false; inner.receiveShadow = false;

    this.glowMat = new THREE.MeshBasicMaterial({ color: PAL.fire, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false });
    const glowTex = canvasTex(128, 128, (c) => {
      const g = c.createRadialGradient(64, 110, 4, 64, 110, 100);
      g.addColorStop(0, 'rgba(255,170,70,1)'); g.addColorStop(0.45, 'rgba(240,110,40,0.6)'); g.addColorStop(1, 'rgba(220,90,30,0)');
      c.fillStyle = g; c.fillRect(0, 0, 128, 128);
    });
    this.glowMat.map = glowTex;
    add(new THREE.PlaneGeometry(2.5, 2.0), this.glowMat, -0.3, 1.42, -1.0);

    // rack
    const steel = std('#8f7f6c', 0.4, { metalness: 0.6 });
    add(new THREE.BoxGeometry(2.5, 0.035, 2.0), steel, -0.3, 0.76, 0.05);

    // flames under the rack
    for (let i = 0; i < 7; i++) {
      const m = new THREE.Mesh(
        new THREE.ConeGeometry(0.11, 0.26, 8),
        new THREE.MeshBasicMaterial({ color: i % 2 ? '#ff9a2e' : '#f2601a', transparent: true, opacity: 0.95, toneMapped: false }),
      );
      m.position.set(-1.35 + i * 0.35, 0.56, -0.25 + (i % 2) * 0.5);
      o.add(m);
      this.flames.push(m);
    }

    // door, hinged at the bottom
    const d = this.ovenDoor;
    d.position.set(-0.3, 0.4, 1.32);
    const fw = 2.6, fh = 2.1, ft = 0.16;
    add(new THREE.BoxGeometry(fw, ft, 0.1), enamel, 0, ft / 2, 0, d);
    add(new THREE.BoxGeometry(fw, ft, 0.1), enamel, 0, fh - ft / 2, 0, d);
    add(new THREE.BoxGeometry(ft, fh, 0.1), enamel, -fw / 2 + ft / 2, fh / 2, 0, d);
    add(new THREE.BoxGeometry(ft, fh, 0.1), enamel, fw / 2 - ft / 2, fh / 2, 0, d);
    const glass = add(
      new THREE.PlaneGeometry(fw - ft * 2, fh - ft * 2),
      new THREE.MeshStandardMaterial({ color: '#ffe9cf', transparent: true, opacity: 0.14, roughness: 0.08, depthWrite: false }),
      0, fh / 2, 0, d,
    );
    glass.renderOrder = 3;
    const bar = add(new THREE.CapsuleGeometry(0.045, 1.7, 4, 10), trim, 0, fh - 0.12, 0.16, d);
    bar.rotation.z = Math.PI / 2;
    o.add(d);

    // control panel
    for (let i = 0; i < 3; i++) {
      const k = add(new THREE.CylinderGeometry(0.13, 0.15, 0.1, 20), trim, 1.4, 2.15 - i * 0.48, 1.34);
      k.rotation.x = Math.PI / 2;
    }
    add(new THREE.SphereGeometry(0.05, 12, 8), new THREE.MeshBasicMaterial({ color: PAL.fire }), 1.4, 0.72, 1.31);

    shadowed(o);
    inner.castShadow = false;
    glass.castShadow = false;
    for (const f of this.flames) { f.castShadow = false; f.receiveShadow = false; }

    this.fireLight = new THREE.PointLight(PAL.fire, 10, 9, 1.6);
    this.fireLight.position.set(-0.3, 1.25, 0.2);
    this.spillLight = new THREE.PointLight(PAL.fire, 8, 11, 1.7);
    this.spillLight.position.set(-0.6, 1.1, 2.3);
    o.add(this.fireLight, this.spillLight);

    o.position.set(3.7, 0, -3.0);
    this.scene.add(o);
    this.rackWorld.set(3.7 - 0.3, 0.78, -3.0 + 0.05);
  }

  // ------------------------------------------------------------------ frame

  lookAt(pose: CameraPose) { this.goal = pose; }

  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.aspectPush = Math.max(1, 1.45 / this.camera.aspect);
    this.camera.updateProjectionMatrix();
  }

  private _off = new THREE.Vector3();
  private _sph = new THREE.Spherical();

  update(time: number, dt: number) {
    // camera: ease toward the goal pose, then apply the user's orbit
    const k = 1 - Math.exp(-dt * 2.6);
    this.camPos.lerp(this.goal.pos, k);
    this.camTarget.lerp(this.goal.target, k);
    this._off.copy(this.camPos).sub(this.camTarget).multiplyScalar(this.aspectPush);
    this._sph.setFromVector3(this._off);
    this._sph.theta += this.orbitYaw;
    this._sph.phi = THREE.MathUtils.clamp(this._sph.phi - this.orbitPitch, 0.35, 1.45);
    this._off.setFromSpherical(this._sph);
    this.camera.position.copy(this.camTarget).add(this._off);
    this.camera.lookAt(this.camTarget);

    // fire: noise-driven flicker
    const f = this.fireLevel;
    const n1 = noise(time * 9.0), n2 = noise(time * 23.0 + 40), n3 = noise(time * 3.1 + 7);
    const flick = 0.62 + 0.26 * n1 + 0.12 * n2;
    this.fireLight.intensity = (0.8 + 5.5 * f) * flick;
    this.spillLight.intensity = (3 + 20 * f) * (0.7 + 0.3 * n3) * flick * (0.75 + 0.25 * this.doorOpen);
    this.glowMat.opacity = (0.1 + 0.42 * f) * flick;
    this.innerMat.emissiveIntensity = (0.05 + 0.22 * f) * flick;
    for (let i = 0; i < this.flames.length; i++) {
      const s = 0.45 + f * 0.35 + 0.5 * noise(time * 12 + i * 17.3);
      this.flames[i].scale.set(0.8 + 0.3 * f, s, 0.8 + 0.3 * f);
      this.flames[i].position.y = 0.41 + 0.13 * s;
    }
    this.ovenDoor.rotation.x = this.doorOpen * 1.42;

    // the side dough breathes
    const b = 1 + 0.035 * Math.sin(time * 1.1);
    this.sideDough.scale.set(b, 0.72 * (1 + 0.06 * Math.sin(time * 1.1)), b);
  }

  render() { this.renderer.render(this.scene, this.camera); }
}
