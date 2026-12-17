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
    ? Array.from({ length: 23 }, (_, i) => {
        const a = (Math.PI * i) / 22
        return [Math.sin(a), 0.418 * (1 - Math.cos(a)) - 0.042 * Math.exp(-((22 - i) ** 2) / 2)]
      })
    : [
        [0, 0],
        [0.83, 0],
        [0.965, 0.035],
        [1, 0.08],
        [1, 0.15],
        [0.98, 0.197],
        [0.92, 0.219],
        [0.78, 0.225],
        [0.47, 0.232],
        [0, 0.235],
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
      const ripple = 0.009 * r * Math.sin(5 * a + cell)
      pos.push(size * x, size * y, size * (h + ripple))
      const skin = berry ? 0.96 : 0.925 + 0.055 * Math.min(1, h / 0.22)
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

export function fruitLayer(parent: T.Mesh, section: Section, shade: T.IUniform<number>) {
  const placed: { mesh: T.Mesh; u: number; v: number; r: number; height: number }[] = []
  const materials = new Map<Fruit, T.ShaderMaterial>()
  let clearance = 0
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
      mesh.position.z = base * 0.82 + 0.003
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
    const r = fruits[kind].size * 0.47
    if (!inside(section, section.from + u * wide, section.low + v * high, r * 0.85)) return false
    if (placed.some((p) => Math.hypot((u - p.u) * wide, (v - p.v) * high) < (p.r + r) * 0.97)) return false
    const geo = model(kind, photo, cell)
    if (!materials.has(kind)) {
      materials.set(
        kind,
        new T.ShaderMaterial({
          uniforms: { map: { value: atlases.get(kind) }, shade, berry: { value: kind === 'blueberry' } },
          vertexShader: `
          varying vec3 N,P;
          varying vec2 coord;
          varying float up;
          void main(){
            coord=uv;
            up=normal.z;
            N=normalize(mat3(modelMatrix)*normal);
            P=(modelMatrix*vec4(position,1.)).xyz;
            gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
          }`,
          fragmentShader: `
          varying vec3 N,P;
          varying vec2 coord;
          varying float up;
          uniform sampler2D map;
          uniform float shade;
          uniform bool berry;
          void main(){
            vec3 n=normalize(N);
            vec3 sun=normalize(vec3(-.88,.93,-.48));
            vec3 eye=normalize(cameraPosition-P);
            vec3 c=texture2D(map,coord,-.55).rgb;
            float spec=pow(max(0.,dot(n,normalize(eye+sun))),berry?15.:36.);
            c*=.61+.20*n.y+.39*max(0.,dot(n,sun));
            c*=.63+.37*smoothstep(-.8,.1,up);
            if(!berry) c+=.13*c*smoothstep(.25,.92,up);
            c+=vec3(1.,.96,.9)*spec*(berry?.13:.29);
            gl_FragColor=vec4(c*(1.-shade),1.);
          }`,
        }),
      )
    }
    const mesh = new T.Mesh(geo, materials.get(kind))
    mesh.position.set(u * wide, v * high, 0)
    mesh.rotation.z = turn
    mesh.layers.enable(1)
    parent.add(mesh)
    const height = fruits[kind].size * (kind === 'blueberry' ? 0.85 : 0.25)
    placed.push({ mesh, u, v, r, height })
    on.contact(u, v, r)
    settle(on)
    return true
  }
  return {
    add,
    settle,
    get height() {
      return clearance
    },
    dispose() {
      for (const material of materials.values()) material.dispose()
    },
  }
}
