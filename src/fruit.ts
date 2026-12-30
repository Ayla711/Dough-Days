import { sunGL } from './room.ts'
import * as T from 'three'
import { fruits, type Fruit } from './topping.ts'
import { inside, type Section } from './section.ts'
import type { Daub } from './daub.ts'

// Follow the cut-out's edge for the actual slice of fruit. The atlas
// supplies the flesh, seeds and bloom; the sides turn under the fruit.
const atlases = new Map<Fruit, T.Texture>()
const shapes = new Map<string, T.BufferGeometry>()
export function fruitShape(kind: Fruit, cell: number, pixels: Uint8ClampedArray) {
  const n = 64,
    berry = kind === 'blueberry'
  const { size, pieces } = fruits[kind]
  const pos: number[] = [],
    uv: number[] = [],
    indices: number[] = []
  const outline: number[] = []
  for (let j = 0; j < n; j++) {
    const a = (2 * Math.PI * j) / n
    let r = 0
    for (let k = 1; k <= 63; k++) {
      const x = Math.floor(64 + k * Math.cos(a)),
        y = Math.floor(64 - k * Math.sin(a))
      if (pixels[4 * (128 * y + x) + 3] > 150) r = k / 128
    }
    outline.push(Math.max(0.21, r - 0.008))
  }
  // Radius and height as fractions of diameter, from bottom to crown.
  const rings = berry
    ? Array.from({ length: 33 }, (_, i) => {
        const a = (Math.PI * i) / 32
        // A squat berry with a recessed blossom end.
        return [Math.sin(a), 0.403 * (1 - Math.cos(a)) - 0.085 * Math.exp(-((32 - i) ** 2) / 8)]
      })
    : [
        [0, 0],
        [0.84, 0],
        [0.95, 0.015],
        [0.993, 0.043],
        [1, 0.103],
        [0.994, 0.139],
        [0.972, 0.158],
        ...Array.from({ length: 16 }, (_, i) => [0.947 * (1 - i / 15), 0.167 + 0.009 * Math.sin(i * 0.15)]),
      ]
  rings.forEach(([r, h], k) => {
    for (let j = 0; j < n; j++) {
      const a = (2 * Math.PI * j) / n
      const radius =
        0.38 * outline[j] +
        0.24 * (outline[(j + 1) % n] + outline[(j + n - 1) % n]) +
        0.07 * (outline[(j + 2) % n] + outline[(j + n - 2) % n])
      const d = r * radius
      const x = d * Math.cos(a),
        y = d * Math.sin(a)
      // Uneven knife cut across the flesh; the skin curls just at the rim.
      const edge = 0.009 * r * Math.sin(5 * a + cell)
      let depth = h
      if (berry) depth += edge * (1 + 2 * Math.exp(-((k - 29) ** 2) / 2))
      else {
        const cut = x * Math.cos(cell * 2.2) + y * Math.sin(cell * 2.2)
        const pulp = pixels[(Math.floor(64 - y * 128) * 128 + Math.floor(64 + x * 128)) * 4 + 1] / 255
        depth += Math.min(1, h / 0.12) * (0.049 * cut + edge + 0.009 * (pulp - 0.5))
      }
      pos.push(size * x, size * y, size * depth)
      const skin = berry ? 0.964 : 0.982 - 0.058 * Math.max(0, 1 - h / 0.16)
      uv.push((cell + 0.5 + skin * x) / pieces, 0.5 + skin * y)
      if (!k) continue
      const l = k * n + j,
        b = k * n + ((j + 1) % n)
      indices.push(l - n, b - n, l, b - n, b, l)
    }
  })
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

function model(kind: Fruit, photo: HTMLImageElement, cell: number) {
  if (!atlases.has(kind)) {
    const t = new T.Texture(photo)
    t.anisotropy = 8
    t.needsUpdate = true
    atlases.set(kind, t)
  }
  const key = kind + cell
  if (!shapes.has(key)) {
    const c = document.createElement('canvas')
    c.width = c.height = 128
    const ctx = c.getContext('2d')!
    const w = photo.naturalHeight
    ctx.drawImage(photo, cell * w, 0, w, w, 0, 0, 128, 128)
    shapes.set(key, fruitShape(kind, cell, ctx.getImageData(0, 0, 128, 128).data))
  }
  return shapes.get(key)!
}

// Shared silhouettes, relief and window highlights for fruit on bread or porcelain.
export function fruitMesh(kind: Fruit, photo: HTMLImageElement, cell: number,
  materials: Map<Fruit, T.ShaderMaterial>, shade: T.IUniform<number>,
  plateLight?: { breadShadow: T.IUniform<T.Texture>; diameter: T.IUniform<number> }) {
    const geo = model(kind, photo, cell)
    if (!materials.has(kind)) {
      materials.set(
        kind,
        new T.ShaderMaterial({
          uniforms: {
            map: { value: atlases.get(kind) },
            shade,
            ...plateLight,
            berry: { value: kind === 'blueberry' },
            rind: { value: {
              kiwi: [.62, .67, .16], banana: [.94, .74, .39], fig: [.25, .07, .18],
              strawberry: [.91, .16, .07], blueberry: [.15, .19, .34],
            }[kind] },
          },
          vertexShader: `
          varying vec3 N,P,local;
          varying vec2 coord;
          varying float up;
          void main(){
            coord=uv;
            local=position;
            up=normal.z;
            N=normalize(mat3(modelMatrix)*normal);
            P=(modelMatrix*vec4(position,1.)).xyz;
            gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
          }`,
          fragmentShader: `
          varying vec3 N,P,local;
          varying vec2 coord;
          varying float up;
          uniform sampler2D map;
          uniform float shade;
          ${plateLight ? 'uniform sampler2D breadShadow; uniform float diameter;' : ''}
          uniform bool berry;
          uniform vec3 rind;
          float hash(vec3 p){
            p=fract(p*.1031);
            p+=dot(p,p.yzx+33.33);
            return fract((p.x+p.y)*p.z);
          }
          void main(){
            vec3 sun=${sunGL};
            vec3 eye=normalize(cameraPosition-P);
            vec3 c=texture2D(map,coord,-.72).rgb;
            float grain=hash(floor(local*330.))-.5;
            // The atlas supplies real pulp and seeds. Use the local variations
            // in luminance as surface relief, keeping the light in room space.
            float bump=dot(c,vec3(.24,.6,.16))+.07*grain;
            vec3 n=normalize(N);
            vec3 dx=dFdx(P),dy=dFdy(P);
            vec3 a=cross(dy,n),b=cross(n,dx);
            float det=dot(dx,a);
            vec3 grad=sign(det)*(dFdx(bump)*a+dFdy(bump)*b);
            n=normalize(n-grad*(berry?.002:.008)/max(.000001,abs(det)));
            float light=max(0.,dot(n,sun));
            float facing=max(0.,dot(n,eye));
            float reflection=max(0.,dot(n,normalize(eye+sun)));
            float cut=smoothstep(.3,.92,up);
            if(berry){
              // Powdery wax scatters the window light over the berry.
              float bloom=smoothstep(.16,.58,c.b);
              c*=.76+.23*light+.12*n.y;
              c+=vec3(.09,.112,.14)*bloom*(.35+.6*light+.42*grain);
              c+=vec3(.15,.16,.19)*pow(1.-facing,3.)*bloom;
              c+=.085*pow(reflection,12.);
            }else{
              // Thin slices let warm light through their sides. The cut
              // surface stays moist, with broken glints rather than a glaze.
              float translucency=max(0.,dot(-n,sun));
              c=mix(c,rind,(1.-cut)*(.21+.11*grain));
              c*=.71+.33*light+.09*n.y;
              c+=rind*(.12+.13*translucency)*(1.-cut);
              c+=vec3(1.,.96,.88)*(.11*pow(reflection,14.)+.45*pow(reflection,67.))*(.65+.35*cut);
              c+=.045*grain;
            }
            c*=.61+.39*smoothstep(-.76,.13,up);
            ${plateLight ? `
            float occlusion=texture2D(breadShadow,.5+vec2(P.x,-P.z)/diameter).a;
            c*=1.-.48*occlusion;
            if(berry) c*=mix(vec3(.49,.41,.36),vec3(1.),smoothstep(.01,.102,local.z));
            else c*=mix(vec3(.73,.65,.58),vec3(1.),smoothstep(.0,.04,local.z));
            ` : ''}
            gl_FragColor=vec4(c*(1.-shade),1.);
          }`,
        }),
      )
    }
    return new T.Mesh(geo, materials.get(kind))
}

export function fruitLayer(parent: T.Mesh, section: Section, shade: T.IUniform<number>) {
  const placed: { mesh: T.Mesh; u: number; v: number; r: number; height: number }[] = []
  const materials = new Map<Fruit, T.ShaderMaterial>()
  let clearance = 0
  const previous = new Map<Fruit, number>()
  const wide = section.width,
    high = section.high - section.low
  function settle(on: Daub) {
    for (const item of placed) {
      const { mesh, u, v, r, height } = item
      const base = Math.max(
        on.height(u, v),
        ...[-1, 1].flatMap((k) => [
          on.height(u + (k * r * 0.55) / wide, v),
          on.height(u, v + (k * r * 0.55) / high),
        ]),
      )
      const tilt = mesh.quaternion.x ** 2 + mesh.quaternion.y ** 2
      mesh.position.z = base * 0.85 + 0.002 + height * tilt
      clearance = Math.max(clearance, mesh.position.z + height)
    }
  }
  function add(
    on: Daub,
    kind: Fruit,
    u: number,
    v: number,
    photo: HTMLImageElement,
    cell: number,
    turn: number,
  ) {
    if (!photo.complete || !photo.naturalWidth) return false
    // Keep the silhouette, clearance and contact shadow at the same scale.
    let scale = 0.76 + Math.random() * 0.46
    // Avoid a string of identical berries even on a single drag.
    if (Math.abs(scale - (previous.get(kind) ?? 0)) < 0.1) scale += scale < 0.99 ? 0.21 : -0.21
    const diameter = fruits[kind].size * scale
    const r = diameter * 0.47
    if (!inside(section, section.from + u * wide, section.low + v * high, r * 0.85)) return false
    if (placed.some((p) => Math.hypot((u - p.u) * wide, (v - p.v) * high) < (p.r + r) * 0.97)) return false
    const mesh = fruitMesh(kind, photo, cell, materials, shade)
    mesh.position.set(u * wide, v * high, 0)
    mesh.scale.setScalar(scale)
    mesh.rotation.z = turn
    if (kind === 'blueberry') {
      // Roll the crown towards the viewer a little. Rotate around the
      // centre of the berry so its bottom stays on the jam.
      mesh.rotateX(0.38 + 0.23 * Math.sin(cell + turn))
      const axis = new T.Vector3(0, 0, 1).applyQuaternion(mesh.quaternion)
      mesh.position.x -= axis.x * diameter * 0.4
      mesh.position.y -= axis.y * diameter * 0.4
    }
    mesh.layers.enable(1)
    parent.add(mesh)
    const height = diameter * (kind === 'blueberry' ? 0.85 : 0.203)
    previous.set(kind, scale)
    placed.push({ mesh, u, v, r, height })
    on.contact(u, v, r)
    settle(on)
    return true
  }
  return {
    add,
    settle,
    clear() {
      for (const item of placed) item.mesh.removeFromParent()
      placed.length = 0
      previous.clear()
      clearance = 0
    },
    reveal(on: Daub, visible: (x: number, y: number, r: number) => boolean) {
      on.resetContacts()
      for (const {mesh,u,v,r} of placed) {
        mesh.visible = visible(section.from+u*wide, section.low+v*high, r)
        if (mesh.visible) on.contact(u,v,r)
      }
    },
    get height() {
      return clearance
    },
    dispose() {
      for (const material of materials.values()) material.dispose()
    },
  }
}
