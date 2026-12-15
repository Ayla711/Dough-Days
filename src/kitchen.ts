import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { buildLoaf } from './loaf'
import {
  tiles,
  weave,
  woodGrain,
  garden,
  sprig,
  ovenGlow,
  bark,
  seeded,
} from './paint'

// A real 3D kitchen around the dough, laid out like the old painted backdrop:
// the dough sits at the origin on a honey-oak counter, the window and a basil
// plant are at the back left, a utensil crock and the oven at the back right,
// cinnamon and butter to the right, a proofing bowl to the left, a rolling pin
// and a striped towel in the front corners. Sunlight comes in through the
// window, so the mullions throw long soft streaks across the counter.
export const wall = -4.6 // back wall, z
export const sun = new T.Vector3(-0.5, 0.55, -0.67).normalize()

const lambert = (o: T.MeshStandardMaterialParameters) =>
  new T.MeshStandardMaterial({ roughness: 0.8, ...o })

export function kitchen(scene: T.Scene, renderer: T.WebGLRenderer) {
  // The kitchen never changes while the dough is being shaped, so it is drawn
  // into a backdrop texture only when the view moves (see `backdrop`). The
  // live scene then draws that texture, with its depth, plus the dough.
  const room = new T.Group(),
    lights = new T.Group()
  room.visible = false
  scene.add(room, lights)
  const rand = seeded(42)

  renderer.toneMapping = T.NeutralToneMapping
  renderer.toneMappingExposure = 0.92
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.VSMShadowMap
  // Nothing in the kitchen moves, so its shadows are drawn once.
  renderer.shadowMap.autoUpdate = false
  let shadowed = false
  const pmrem = new T.PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  scene.environmentIntensity = 0.25

  // Light: a warm sun through the window, a soft sky fill and warm bounce.
  const light = new T.DirectionalLight(0xffcf8f, 3.1)
  light.position.copy(sun).multiplyScalar(20)
  light.castShadow = true
  light.shadow.mapSize.set(2048, 2048)
  light.shadow.radius = 5
  light.shadow.blurSamples = 16
  light.shadow.bias = -0.0004
  const sc = light.shadow.camera
  sc.left = -14
  sc.right = 14
  sc.top = 14
  sc.bottom = -14
  sc.near = 1
  sc.far = 50
  lights.add(light, light.target)
  lights.add(new T.HemisphereLight(0xffe7c4, 0x9a5a2a, 0.75))
  // soft warm bounce from the room behind the viewer, so the tiled wall and
  // the fronts of things aren't grey
  const bounce = new T.DirectionalLight(0xffdcae, 0.55)
  bounce.position.set(3, 6, 9)
  lights.add(bounce)

  // Props are modelled at their own origin, then placed and sized here to
  // match the old painting's layout.
  const put = (o: T.Object3D, x: number, z: number, s = 1, turn = 0) => {
    const g = new T.Group()
    g.add(o)
    g.position.set(x, 0, z)
    g.scale.setScalar(s)
    g.rotation.y = turn
    room.add(g)
    return g
  }

  // Counter: one long oak slab with procedural grain, a flour ring and a
  // sprinkle of cinnamon near the spoon.
  const counterMat = lambert({ roughness: 0.62, color: 0xffffff })
  counterMat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vW;')
      .replace(
        '#include <worldpos_vertex>',
        '#include <worldpos_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;',
      )
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vW;\n' + noise)
      .replace(
        '#include <map_fragment>',
        `vec2 p=vW.xz;
        vec2 g=vec2(p.x*.98+p.y*.2,p.y*.98-p.x*.2);
        float warp=fbm(g*vec2(.12,.9))*1.6+fbm(g*vec2(.03,.25))*3.;
        float ring=sin((g.y+warp)*9.);
        float fine=fbm(vec2(g.x*.35,g.y*38.));
        float lines=fbm(vec2(g.x*.6,(g.y+warp*.3)*70.));
        float fleck=smoothstep(.62,.9,fbm(vec2(g.x*1.2,g.y*90.)));
        float plank=smoothstep(.0,.04,abs(fract(g.y*.16+.3)-.5)-.497);
        vec3 light=vec3(.80,.47,.21),dark=vec3(.55,.26,.095);
        vec3 wood=mix(dark,light,.55+.25*ring*(.5+.5*fine)+.2*(fine-.5));
        wood*=1.-.12*fleck;
        wood*=.86+.24*smoothstep(.25,.75,lines);
        wood*=1.-.25*plank;
        wood*=.94+.12*fbm(p*.18);
        // flour: a scuffed ring where the dough was kneaded, and loose dust
        vec2 f=p-vec2(.15,.35);
        float r=length(f*vec2(1.,1.18));
        float band=exp(-pow((r-3.95-.35*fbm(f*.7))/.55,2.));
        float dust=fbm(p*7.)*.6+fbm(p*31.)*.4;
        float speck=smoothstep(.55,.8,hash(floor(p*220.)))*smoothstep(.3,.7,fbm(p*2.3));
        float flour=band*smoothstep(.6,.85,dust)*.8+band*speck*1.5+(1.-smoothstep(3.5,4.2,r))*.1*smoothstep(.68,.9,dust);
        flour+=smoothstep(.9,.97,hash(floor(p*90.)))*band;
        vec2 cp=p-vec2(2.85,-2.05);
        float cin=exp(-dot(cp*vec2(1.3,2.),cp*vec2(1.3,2.)))*smoothstep(.45,.85,hash(floor(p*140.))+.3*fbm(p*9.));
        vec3 base=mix(wood,vec3(.98,.95,.9),clamp(flour,0.,.92));
        base=mix(base,vec3(.26,.06,.015),clamp(cin,0.,.85));
        diffuseColor.rgb*=base;
        float flourMask=clamp(flour,0.,1.);`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nroughnessFactor=mix(.5+.2*fine,.95,flourMask);',
      )
  }
  const counter = new T.Mesh(new T.BoxGeometry(26, 1, 20), counterMat)
  counter.position.set(0, -0.5, wall + 10)
  counter.receiveShadow = true
  room.add(counter)

  // Walls: cream subway tiles, a big window on the left of the back wall.
  const tileMap = tiles(),
    tileBump = tiles(true)
  const tileMat = (w: number, h: number) => {
    const map = tileMap.clone(),
      bump = tileBump.clone()
    for (const t of [map, bump]) t.repeat.set(w / 2.2, h / 1.1)
    return lambert({ map, bumpMap: bump, bumpScale: 1.2, roughness: 0.35 })
  }
  const win = { x0: -6.6, x1: -0.6, y0: 0.5, y1: 5.2 }
  function wallPiece(x0: number, x1: number, y0: number, y1: number) {
    const m = new T.Mesh(
      new T.PlaneGeometry(x1 - x0, y1 - y0),
      tileMat(x1 - x0, y1 - y0),
    )
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, wall)
    m.receiveShadow = true
    room.add(m)
  }
  wallPiece(-13, win.x0, 0, 9)
  wallPiece(win.x1, 13, 0, 9)
  wallPiece(win.x0, win.x1, 0, win.y0)
  wallPiece(win.x0, win.x1, win.y1, 9)
  for (const side of [-1, 1]) {
    const m = new T.Mesh(new T.PlaneGeometry(20, 9), tileMat(20, 9))
    m.rotation.y = (-side * Math.PI) / 2
    m.position.set(side * 13, 4.5, wall + 10)
    m.receiveShadow = true
    room.add(m)
  }
  // a wooden lip where counter meets the wall
  const lip = new T.Mesh(
    new T.BoxGeometry(26, 0.12, 0.12),
    lambert({ color: 0xc58a52, roughness: 0.6 }),
  )
  lip.position.set(0, 0.06, wall + 0.06)
  room.add(lip)

  // Window: painted frame and mullions (these cast the light streaks), a sill,
  // and a sunny garden beyond.
  const frameMat = new T.MeshPhysicalMaterial({
    color: 0xf6eedb,
    roughness: 0.45,
    clearcoat: 0.3,
  })
  const bar = (w: number, h: number, x: number, y: number, d = 0.22) => {
    const m = new T.Mesh(new RoundedBoxGeometry(w, h, d, 2, 0.03), frameMat)
    m.position.set(x, y, wall - 0.05)
    m.castShadow = true
    m.receiveShadow = true
    room.add(m)
  }
  const wx = (win.x0 + win.x1) / 2,
    ww = win.x1 - win.x0,
    wh = win.y1 - win.y0
  bar(ww + 0.3, 0.28, wx, win.y1)
  bar(ww + 0.3, 0.22, wx, win.y0 + 0.08)
  for (const t of [0, 1 / 3, 2 / 3, 1])
    bar(t % 1 ? 0.13 : 0.26, wh, win.x0 + ww * t, (win.y0 + win.y1) / 2)
  bar(ww, 0.13, wx, win.y0 + wh * 0.58)
  const sill = new T.Mesh(
    new RoundedBoxGeometry(ww + 0.8, 0.14, 0.55, 2, 0.04),
    frameMat,
  )
  sill.position.set(wx, win.y0 - 0.05, wall + 0.12)
  sill.castShadow = sill.receiveShadow = true
  room.add(sill)
  const view = new T.Mesh(
    new T.PlaneGeometry(ww * 2.6, 18),
    new T.MeshBasicMaterial({ map: garden(), toneMapped: false }),
  )
  // tall enough that a steep look through the window still lands on garden
  view.position.set(wx - 0.6, 0.5, wall - 2.5)
  room.add(view)

  // Basil in a cream pot on the counter, against the window.
  const ceramic = (color: number) =>
    new T.MeshPhysicalMaterial({ color, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.25 })
  const pot = new T.Mesh(
    lathe([
      [0, 0],
      [0.48, 0],
      [0.55, 0.06],
      [0.62, 0.82],
      [0.68, 0.86],
      [0.69, 0.96],
      [0.6, 0.98],
      [0.56, 0.9],
      [0, 0.9],
    ]),
    ceramic(0xefe3c8),
  )
  pot.castShadow = pot.receiveShadow = true
  const soil = new T.Mesh(
    new T.CircleGeometry(0.57, 32),
    lambert({ color: 0x3b2418 }),
  )
  soil.rotation.x = -Math.PI / 2
  soil.position.y = 0.86
  const plant = new T.Group()
  plant.add(pot, soil, basil(0, 0.86, 0, rand))
  put(plant, -1.5, wall + 0.6, 0.78)

  // Crock of wooden spoons and a whisk, and a lidded canister beside it.
  const crockX = 0,
    crockZ = 0,
    utensils = new T.Group()
  const crock = new T.Mesh(
    lathe(
      [
        [0, 0],
        [0.52, 0],
        [0.6, 0.1],
        [0.62, 0.9],
        [0.56, 1.1],
        [0.58, 1.18],
        [0.52, 1.2],
        [0.48, 1.1],
        [0, 1.0],
      ],
      48,
    ),
    new T.MeshPhysicalMaterial({
      map: sprig(),
      roughness: 0.4,
      clearcoat: 0.6,
      clearcoatRoughness: 0.2,
    }),
  )
  crock.rotation.y = 0.8
  crock.castShadow = crock.receiveShadow = true
  utensils.add(crock)
  const pale = woodGrain(0, 31)
  const spoonWood = lambert({ map: pale, roughness: 0.55 })
  for (const [tilt, turn, len] of [
    [0.22, 0.4, 2.3],
    [-0.16, -0.5, 2.1],
    [0.05, 2.2, 2.45],
    [-0.28, 1.2, 2.0],
  ]) {
    const spoon = new T.Group()
    const handle = new T.Mesh(
      new T.CylinderGeometry(0.05, 0.07, len, 12),
      spoonWood,
    )
    handle.position.y = len / 2
    const bowl = new T.Mesh(new T.SphereGeometry(0.24, 20, 12), spoonWood)
    bowl.scale.set(0.8, 1.25, 0.32)
    bowl.position.y = len + 0.2
    spoon.add(handle, bowl)
    spoon.rotation.set(tilt, turn, tilt * 0.6)
    spoon.position.set(crockX, 0.2, crockZ)
    spoon.traverse((m) => (m.castShadow = true))
    utensils.add(spoon)
  }
  const steel = new T.MeshStandardMaterial({
    color: 0xd8d4cc,
    metalness: 1,
    roughness: 0.25,
  })
  const whisk = new T.Group()
  const grip = new T.Mesh(new T.CylinderGeometry(0.07, 0.06, 1.2, 12), steel)
  grip.position.y = 0.6
  whisk.add(grip)
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI
    const loop = new T.Mesh(
      new T.TorusGeometry(0.28, 0.012, 6, 40),
      steel,
    )
    loop.scale.set(1, 2.1, 1)
    loop.rotation.y = a
    loop.position.y = 1.7
    whisk.add(loop)
  }
  whisk.rotation.set(-0.1, 0, -0.18)
  whisk.position.set(crockX + 0.1, 0.4, crockZ + 0.05)
  whisk.traverse((m) => (m.castShadow = true))
  utensils.add(whisk)
  put(utensils, 1.45, wall + 0.6, 0.72)
  const canister = new T.Mesh(
    lathe([
      [0, 0],
      [0.42, 0],
      [0.46, 0.08],
      [0.46, 1.0],
      [0.38, 1.06],
      [0.38, 1.12],
      [0.2, 1.18],
      [0.14, 1.3],
      [0, 1.32],
    ]),
    ceramic(0xeee0c2),
  )
  canister.castShadow = canister.receiveShadow = true
  put(canister, 0.4, wall + 0.55, 0.72)

  // Oven at the back right: cream enamel, brass rail, glowing window.
  const oven = new T.Group()
  const enamel = new T.MeshPhysicalMaterial({
    color: 0xf0e2c4,
    roughness: 0.3,
    clearcoat: 0.8,
    clearcoatRoughness: 0.15,
  })
  const body = new T.Mesh(new RoundedBoxGeometry(3.6, 2.9, 2.4, 4, 0.22), enamel)
  body.position.y = 1.45
  const door = new T.Mesh(
    new RoundedBoxGeometry(2.9, 1.7, 0.12, 3, 0.05),
    lambert({ color: 0x3a2618, roughness: 0.4 }),
  )
  door.position.set(0, 1.25, 1.2)
  const glass = new T.Mesh(
    new T.PlaneGeometry(2.45, 1.25),
    new T.MeshBasicMaterial({ map: ovenGlow(), toneMapped: false }),
  )
  glass.position.set(0, 1.25, 1.265)
  const brass = new T.MeshStandardMaterial({
    color: 0xd6a85c,
    metalness: 1,
    roughness: 0.28,
  })
  const rail = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 2.6, 16), brass)
  rail.rotation.z = Math.PI / 2
  rail.position.set(0, 2.35, 1.45)
  oven.add(body, door, glass, rail)
  for (const x of [-1.2, 1.2]) {
    const post = new T.Mesh(new T.CylinderGeometry(0.04, 0.04, 0.26, 10), brass)
    post.rotation.x = Math.PI / 2
    post.position.set(x, 2.35, 1.32)
    oven.add(post)
  }
  for (const x of [-1.1, -0.4, 0.4, 1.1]) {
    const knob = new T.Mesh(new T.CylinderGeometry(0.13, 0.15, 0.12, 20), brass)
    knob.rotation.x = Math.PI / 2
    knob.position.set(x, 2.7, 1.2)
    oven.add(knob)
  }
  oven.traverse((m) => {
    m.castShadow = true
    m.receiveShadow = true
  })
  put(oven, 5.7, wall + 1.0, 0.82, -0.14)

  // Cinnamon: a corked jar of powder, a bundle of sticks and a measuring spoon.
  const jar = new T.Group()
  const glassMat = new T.MeshPhysicalMaterial({
    color: 0xfff6ea,
    roughness: 0.05,
    transparent: true,
    opacity: 0.28,
    clearcoat: 1,
    depthWrite: false,
  })
  const jarShape = [
    [0, 0],
    [0.5, 0],
    [0.56, 0.06],
    [0.56, 0.95],
    [0.48, 1.08],
    [0.34, 1.14],
    [0.34, 1.22],
  ]
  jar.add(new T.Mesh(lathe(jarShape), glassMat))
  const powder = new T.Mesh(
    lathe([
      [0, 0.03],
      [0.52, 0.03],
      [0.52, 0.78],
      [0.3, 0.82],
      [0, 0.83],
    ]),
    lambert({ color: 0x9a4a22, roughness: 1 }),
  )
  const cork = new T.Mesh(
    new T.CylinderGeometry(0.38, 0.33, 0.34, 28),
    lambert({ color: 0xc99a62, roughness: 0.95 }),
  )
  cork.position.y = 1.3
  jar.add(powder, cork)
  jar.traverse((m) => {
    m.castShadow = m !== jar.children[0]
    m.receiveShadow = true
  })
  put(jar, 3.15, -2.95, 0.88)
  const barkMap = bark()
  const barkMat = lambert({ map: barkMap, roughness: 0.9 })
  for (const [x, z, a, y] of [
    [2.05, -2.75, 0.5, 0.1],
    [2.25, -2.5, 0.62, 0.1],
    [2.15, -2.65, 0.38, 0.29],
  ]) {
    const stick = new T.Mesh(stickGeo(), barkMat)
    stick.scale.set(0.85, 0.9, 0.85)
    stick.rotation.set(0, a, Math.PI / 2)
    stick.position.set(x, y, z)
    stick.castShadow = stick.receiveShadow = true
    room.add(stick)
  }
  const scoop = new T.Group()
  const sw = lambert({ map: woodGrain(0, 13), roughness: 0.55 })
  const cup = new T.Mesh(
    new T.SphereGeometry(0.22, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
    sw,
  )
  cup.material.side = T.DoubleSide
  cup.position.y = 0.2
  const heap = new T.Mesh(
    new T.SphereGeometry(0.2, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    lambert({ color: 0x9a4a22, roughness: 1 }),
  )
  heap.scale.y = 0.4
  heap.position.y = 0.17
  const stem = new T.Mesh(new T.CylinderGeometry(0.045, 0.06, 1.3, 10), sw)
  stem.rotation.z = Math.PI / 2 - 0.12
  stem.position.set(0.85, 0.24, 0)
  scoop.add(cup, heap, stem)
  scoop.rotation.y = 0.35
  scoop.traverse((m) => (m.castShadow = m.receiveShadow = true))
  put(scoop, 2.75, -2.2, 0.8)

  // Butter on a little cream dish.
  const dish = new T.Mesh(
    new RoundedBoxGeometry(2.0, 0.18, 1.25, 4, 0.08),
    ceramic(0xf7f0e2),
  )
  dish.position.set(0, 0.09, 0)
  dish.rotation.y = 0.32
  const butterMat = new T.MeshPhysicalMaterial({
    color: 0xffe9a0,
    roughness: 0.38,
    sheen: 0.4,
    clearcoat: 0.2,
  })
  const block = new T.Mesh(new RoundedBoxGeometry(1.2, 0.62, 0.72, 4, 0.06), butterMat)
  block.position.set(0.3, 0.49, -0.15)
  block.rotation.y = 0.32
  const pat = new T.Mesh(new RoundedBoxGeometry(0.6, 0.3, 0.45, 3, 0.04), butterMat)
  pat.position.set(-0.45, 0.33, 0.3)
  pat.rotation.y = 0.25
  for (const m of [dish, block, pat]) m.castShadow = m.receiveShadow = true
  const butter = new T.Group()
  butter.add(dish, block, pat)
  put(butter, 4.55, -2.3, 0.82)

  // The back-left proofing bowl: fluted sage glaze with a breathing dough cap.
  const sage = new T.Group()
  const fluted = lathe(
    [
      [0, 0],
      [0.72, 0],
      [0.82, 0.05],
      [1.25, 0.55],
      [1.5, 1.05],
      [1.56, 1.2],
      [1.5, 1.24],
      [1.44, 1.12],
      [1.2, 0.68],
      [0.7, 0.2],
      [0, 0.18],
    ],
    96,
  )
  const fp = fluted.getAttribute('position')
  for (let i = 0; i < fp.count; i++) {
    const x = fp.getX(i),
      z = fp.getZ(i),
      y = fp.getY(i),
      r = Math.hypot(x, z),
      a = Math.atan2(z, x)
    // Only the outside wall carries the flutes.
    const outer = r > 0.8 && y < 1.16 && r > 0.75 + y * 0.6
    const k = outer ? 1 + 0.022 * Math.cos(a * 22) * Math.min(1, y * 2) : 1
    fp.setXYZ(i, x * k, y, z * k)
  }
  fluted.computeVertexNormals()
  const sageBowl = new T.Mesh(
    fluted,
    new T.MeshPhysicalMaterial({
      color: 0xa9b98d,
      roughness: 0.3,
      clearcoat: 0.7,
      clearcoatRoughness: 0.2,
      side: T.DoubleSide,
    }),
  )
  sageBowl.castShadow = sageBowl.receiveShadow = true
  sage.add(sageBowl)
  const cap = buildLoaf()
  cap.shape(true)
  cap.loaf.scale.set(0.95, 0.55, 0.95)
  cap.loaf.position.y = 0.6
  const sagePlace = put(sage, -3.75, -2.85, 0.76)
  // The dough cap breathes, so it is drawn live, not in the backdrop.
  const capHolder = new T.Group()
  capHolder.add(cap.loaf)
  capHolder.position.copy(sagePlace.position)
  capHolder.scale.copy(sagePlace.scale)
  scene.add(capHolder)

  // Green gingham towel tucked under the bowl, running off to the left.
  const gingham = weave('#f3ecdb', '#7f9b78', true, 8)
  gingham.repeat.set(3, 3)
  const towel = cloth(4.2, 3.4, (x, z) => {
    const fold = 0.06 * Math.sin(x * 2.4 + z * 0.7) + 0.05 * Math.sin(z * 3.1)
    const under = Math.max(0, 1 - Math.hypot(x - 0.9, z + 0.2) / 1.6)
    return 0.04 + Math.max(0, fold) + 0.16 * under * under
  })
  const towelMesh = new T.Mesh(
    towel,
    lambert({ map: gingham, roughness: 0.95, side: T.DoubleSide }),
  )
  towelMesh.position.set(-5.2, 0, -2.0)
  towelMesh.rotation.y = 0.5
  towelMesh.castShadow = towelMesh.receiveShadow = true
  room.add(towelMesh)

  // Rolling pin in the front left, dusted with flour.
  const pinGeo = lathe(
    [
      [0, -2.75],
      [0.12, -2.73],
      [0.17, -2.6],
      [0.14, -2.3],
      [0.15, -2.05],
      [0.22, -1.95],
      [0.4, -1.88],
      [0.42, -1.75],
      [0.42, 1.75],
      [0.4, 1.88],
      [0.22, 1.95],
      [0.15, 2.05],
      [0.14, 2.3],
      [0.17, 2.6],
      [0.12, 2.73],
      [0, 2.75],
    ],
    48,
  )
  const pin = new T.Mesh(pinGeo, lambert({ map: woodGrain(0.25, 17), roughness: 0.55 }))
  pin.scale.set(0.85, 1, 0.85)
  pin.rotation.set(Math.PI / 2, 0, 0.62)
  pin.position.set(-4.9, 0.36, 1.9)
  pin.castShadow = pin.receiveShadow = true
  room.add(pin)

  // Striped tea towel heaped in the front right corner.
  const stripes = weave('#f4ead8', '#d98564', false, 9)
  stripes.repeat.set(2, 1.4)
  const heapCloth = cloth(5.5, 4.5, (x, z) => {
    const ridge =
      0.28 * Math.max(0, Math.sin(x * 1.3 + z * 0.9)) +
      0.18 * Math.sin(z * 2.2 - x * 0.4) +
      0.1 * Math.sin(x * 3.7)
    const mound = 0.65 * Math.exp(-((x - 0.6) ** 2 + (z - 0.6) ** 2) / 3.5)
    return 0.05 + Math.max(0, ridge + mound)
  })
  const front = new T.Mesh(
    heapCloth,
    lambert({ map: stripes, roughness: 0.95, side: T.DoubleSide }),
  )
  front.position.set(5.6, 0, 4.1)
  front.rotation.y = -0.55
  front.castShadow = front.receiveShadow = true
  room.add(front)

  // A few loose flour clumps along the kneading ring.
  const clumps = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 1),
    lambert({ color: 0xfbf7ef, roughness: 1 }),
    90,
  )
  const m4 = new T.Matrix4(),
    q = new T.Quaternion()
  for (let i = 0; i < clumps.count; i++) {
    const a = rand() * Math.PI * 2,
      r = 3.95 + (rand() - 0.5) * 0.9
    const s = 0.012 + rand() ** 3 * 0.035
    m4.compose(
      new T.Vector3(0.15 + Math.cos(a) * r, s * 0.25, 0.35 + (Math.sin(a) * r) / 1.18),
      q.setFromEuler(new T.Euler(0, rand() * 6, 0)),
      new T.Vector3(s * 1.4, s * 0.3, s),
    )
    clumps.setMatrixAt(i, m4)
  }
  clumps.receiveShadow = true
  room.add(clumps)

  // Upper shelf on the back wall to the right of the window (seen when the
  // view drops low or on tall phone screens).
  const shelfWood = lambert({ map: woodGrain(0, 41), roughness: 0.6 })
  const shelf = new T.Mesh(new T.BoxGeometry(5.2, 0.14, 0.7), shelfWood)
  shelf.position.set(2.3, 4.3, wall + 0.35)
  shelf.castShadow = shelf.receiveShadow = true
  room.add(shelf)
  const jarColors = [0xeee0c2, 0xa9b98d, 0xe9d2b0, 0xd98564]
  for (let i = 0; i < 4; i++) {
    const h = 0.6 + rand() * 0.5
    const j = new T.Mesh(
      lathe([
        [0, 0],
        [0.3, 0],
        [0.32, 0.05],
        [0.32, h],
        [0.2, h + 0.08],
        [0, h + 0.1],
      ]),
      ceramic(jarColors[i]),
    )
    j.position.set(0.5 + i * 1.15, 4.37, wall + 0.35)
    j.castShadow = j.receiveShadow = true
    room.add(j)
  }

  // Breathing dough cap: scissored re-renders keep this cheap.
  const box = new T.Box3(),
    corners = Array.from({ length: 8 }, () => new T.Vector3())
  function breathe(t: number, reduce: boolean) {
    const lift = reduce ? 1 : 1 + 0.035 * Math.sin(t * 0.00125)
    cap.loaf.scale.set(0.95, 0.55 * lift, 0.95)
  }
  // Screen rectangle (GL pixels, origin bottom left) around the bowl dough.
  function capRect(camera: T.Camera, w: number, h: number) {
    box.setFromObject(cap.loaf).expandByScalar(0.08)
    let x0 = Infinity,
      y0 = Infinity,
      x1 = -Infinity,
      y1 = -Infinity
    corners.forEach((c, i) => {
      c.set(
        i & 1 ? box.max.x : box.min.x,
        i & 2 ? box.max.y : box.min.y,
        i & 4 ? box.max.z : box.min.z,
      ).project(camera)
      x0 = Math.min(x0, c.x)
      x1 = Math.max(x1, c.x)
      y0 = Math.min(y0, c.y)
      y1 = Math.max(y1, c.y)
    })
    const sx = (v: number) => ((v + 1) / 2) * w,
      sy = (v: number) => ((v + 1) / 2) * h
    return [sx(x0), sy(y0), sx(x1) - sx(x0), sy(y1) - sy(y0)]
  }
  // Backdrop: the kitchen's colour and depth, drawn by a full-screen quad that
  // writes the stored depth so the dough still tucks behind things.
  const target = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    samples: 4,
    depthTexture: new T.DepthTexture(1, 1),
  })
  const quad = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: {
        tColor: { value: target.texture },
        tDepth: { value: target.depthTexture },
      },
      vertexShader:
        'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `uniform sampler2D tColor,tDepth;varying vec2 vUv;
      void main(){
        gl_FragColor=vec4(texture2D(tColor,vUv).rgb,1.);
        gl_FragDepth=texture2D(tDepth,vUv).r;
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
      depthTest: false,
    }),
  )
  quad.frustumCulled = false
  quad.renderOrder = -10
  scene.add(quad)
  let stale = true,
    shown = true
  const size = new T.Vector2()
  function show(on: boolean) {
    shown = on
    quad.visible = capHolder.visible = on
    stale = true
  }
  // Redraw the backdrop if the view or the window changed; call before each
  // full render.
  function backdrop(camera: T.Camera) {
    if (!shown || !stale) return
    renderer.getDrawingBufferSize(size)
    if (target.width !== size.x || target.height !== size.y)
      target.setSize(size.x, size.y)
    const live: T.Object3D[] = []
    for (const o of scene.children)
      if (o !== room && o !== lights && o.visible) {
        live.push(o)
        o.visible = false
      }
    room.visible = true
    renderer.shadowMap.needsUpdate = !shadowed
    shadowed = true
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
    renderer.setRenderTarget(null)
    room.visible = false
    for (const o of live) o.visible = true
    stale = false
  }
  return {
    breathe,
    capRect,
    backdrop,
    show,
    invalidate: () => (stale = true),
  }
}

// Lathe from [radius, height] pairs.
function lathe(path: number[][], segments = 64) {
  return new T.LatheGeometry(
    path.map(([r, y]) => new T.Vector2(r, y)),
    segments,
  )
}

// A cinnamon quill: a curled sheet of bark, open along one side.
function stickGeo() {
  // Two tight curls of bark rolled toward each other, like a real quill.
  const curl = (cx: number) => {
    const pts: T.Vector2[] = []
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * Math.PI * 1.7,
        r = 0.085 - 0.03 * (i / 40)
      pts.push(new T.Vector2(cx + Math.cos(a) * r * Math.sign(cx || 1), Math.sin(a) * r))
    }
    const shape = new T.Shape(pts)
    const g = new T.ExtrudeGeometry(shape, { depth: 1.4, bevelEnabled: false, curveSegments: 4 })
    g.translate(0, 0, -0.7)
    return g
  }
  const g = mergeGeometries([curl(0.05), curl(-0.05)])!
  // run along y like a cylinder so callers can lay it down the same way
  g.rotateX(Math.PI / 2)
  return g
}

// A cloth lying on the counter: a dense plane raised by a height function.
function cloth(w: number, d: number, height: (x: number, z: number) => number) {
  const g = new T.PlaneGeometry(w, d, 120, 100)
  g.rotateX(-Math.PI / 2)
  const p = g.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i)
    // soften the edges down onto the counter
    const ex = Math.min(1, (w / 2 - Math.abs(x)) / 0.25),
      ez = Math.min(1, (d / 2 - Math.abs(z)) / 0.25)
    p.setY(i, 0.015 + (height(x, z) - 0.015) * Math.max(0.2, Math.min(ex, ez)))
  }
  g.computeVertexNormals()
  return g
}

// Basil: rounded, cupped leaves on short stems, as one instanced mesh.
function basil(x: number, y: number, z: number, rand: () => number) {
  const shape = new T.Shape()
  shape.moveTo(0, 0)
  shape.bezierCurveTo(0.22, 0.08, 0.26, 0.42, 0, 0.62)
  shape.bezierCurveTo(-0.26, 0.42, -0.22, 0.08, 0, 0)
  const leaf = new T.ShapeGeometry(shape, 10)
  const p = leaf.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    const lx = p.getX(i),
      ly = p.getY(i)
    // cup across the leaf and arch along it
    p.setZ(i, lx * lx * 1.6 - ly * ly * 0.35)
  }
  leaf.computeVertexNormals()
  const n = 90
  const mesh = new T.InstancedMesh(
    leaf,
    new T.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.55,
      side: T.DoubleSide,
    }),
    n,
  )
  const m = new T.Matrix4(),
    e = new T.Euler(),
    q = new T.Quaternion(),
    c = new T.Color()
  for (let i = 0; i < n; i++) {
    // points over a domed bush, leaves facing outward and up
    const a = rand() * Math.PI * 2,
      h = Math.sqrt(rand()),
      r = 0.85 * Math.sin(Math.acos(h * 0.92)) * (0.75 + rand() * 0.3)
    const pos = new T.Vector3(
      x + Math.cos(a) * r,
      y + 0.15 + h * 1.25,
      z + Math.sin(a) * r,
    )
    e.set(-0.5 - rand() * 0.7 - (1 - h) * 0.5, -a + Math.PI / 2, (rand() - 0.5) * 0.8, 'YXZ')
    const s = 0.62 + rand() * 0.4
    m.compose(pos, q.setFromEuler(e), new T.Vector3(s, s, s))
    mesh.setMatrixAt(i, m)
    mesh.setColorAt(i, c.setHSL(0.27 + rand() * 0.04, 0.45 + rand() * 0.2, 0.3 + rand() * 0.14))
  }
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}

const noise = `
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*vnoise(p);p=p*2.03+17.1;a*=.5;}return v/.9375;}
`
