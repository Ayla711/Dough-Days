import { sunGL } from './room.ts'
import * as T from 'three'
import { fruitMesh } from './fruit.ts'
import { fruits, type Fruit } from './topping.ts'
import { glazeHeight, well } from './plate.ts'
import { project, shadowPlane } from './boardLight.ts'

export const accents = { mint: 'Mint', blueberry: 'Blueberries', strawberry: 'Strawberry', fig: 'Fig' }
export type Accent = keyof typeof accents
type Outline = [number, number][]

// Keep the herbs and fruit off the raised rim and out from under the bread.
export function fits(x: number, z: number, r: number, radius: number, outlines: Iterable<Outline>) {
  if (Math.hypot(x, z) + r > radius * 0.835) return false
  for (const poly of outlines) {
    let inside = false
    for (let i = 1; i < poly.length; i++) {
      const [a, b] = poly[i - 1],
        [c, d] = poly[i]
      if (b > z !== d > z && x < a + ((z - b) * (c - a)) / (d - b)) inside = !inside
      const dx = c - a,
        dz = d - b
      const t = T.MathUtils.clamp(((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1), 0, 1)
      if (Math.hypot(x - a - t * dx, z - b - t * dz) < r) return false
    }
    if (inside) return false
  }
  return true
}

// A folded midrib, serrated margin and curved side veins catch the window light.
function mintLeaf() {
  const g = new T.PlaneGeometry(1, 1, 14, 64)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2,
      t = p.getY(i) + 0.5
    const width =
      Math.sin(Math.PI * t) ** 0.78 * (0.31 - 0.105 * t) * (1 + 0.055 * Math.cos(30 * Math.PI * t))
    p.setXYZ(
      i,
      u * width,
      0.025 * t + 0.063 * Math.sin(t * Math.PI) + width * (0.29 * Math.abs(u) - 0.2 * u * u),
      -t,
    )
  }
  g.computeVertexNormals()
  return g
}

// A garnish never changes shape. Bake its local contact patch once, so
// moving the bread doesn't require re-projecting thousands of vertices.
export function garnishFootprint(mesh: T.Mesh) {
  mesh.updateMatrix()
  const p = mesh.geometry.attributes.position
  const points = Array.from({ length: p.count }, (_, i) => new T.Vector3().fromBufferAttribute(p, i))
  return project(points, mesh.matrix, 0, 0.22)
}

// Cache the upper surface of stationary garnishes in plate coordinates.
// Sample once per small grid cell, keeping the highest actual vertex.
export function garnishSupports(group: T.Group, food: T.Mesh[]) {
  group.updateWorldMatrix(true, true)
  const surface = new Map<number, T.Vector3>()
  const v = new T.Vector3()
  for (const mesh of food) {
    const p = mesh.geometry.attributes.position
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld)
      v.y -= well
      if (v.y <= 0) continue
      const cell = Math.round(v.x * 40) + 512 * Math.round(v.z * 40)
      if ((surface.get(cell)?.y ?? 0) < v.y) surface.set(cell, v.clone())
    }
  }
  return [...surface.values()]
}

function seat(group: T.Group, food: T.Mesh[]) {
  const { mesh, map, paint } = shadowPlane(160)
  const span = 0.88
  const shade = paint(span, span, 0, true)
  for (const piece of food) {
    const { foot, close, near, cast, top } = garnishFootprint(piece)
    shade(cast, 0.024 + 0.36 * top, 0.25)
    const round = top > 0.13
    shade(near, round ? 0.046 : 0.06, round ? 0.27 : 0.16)
    shade(close, 0.029, round ? 0.41 : 0.24, round ? 0.018 : 0.009)
    shade(foot, 0.014, round ? 0.49 : 0.36, round ? 0.018 : 0.008)
  }
  mesh.scale.set(span, span, 1)
  mesh.position.y = 0.0006
  mesh.visible = true
  group.add(mesh)
  return () => {
    map.dispose()
    mesh.material.dispose()
    mesh.geometry.dispose()
  }
}

export function garnishLayer(
  scene: T.Scene,
  radius: number,
  photos: Record<Fruit, HTMLImageElement>,
  breadShadow: T.Texture,
) {
  const materials = new Map<Fruit, T.ShaderMaterial>()
  const leaf = mintLeaf()
  const light = { breadShadow: { value: breadShadow }, diameter: { value: 2 * radius } }
  const green = new T.ShaderMaterial({
    uniforms: light,
    side: T.DoubleSide,
    vertexShader: `varying vec2 st; varying vec3 n, P;
      void main(){
        P=(modelMatrix*vec4(position,1.)).xyz; st=uv; n=normalize(mat3(modelMatrix)*normal);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `varying vec2 st; varying vec3 n, P;
      uniform sampler2D breadShadow;
      uniform float diameter;
      void main(){
        float x=abs(2.*st.x-1.);
        float vein=abs(fract((st.y-.135*x-.04*x*x)*7.)-.5);
        float fibre=1.-smoothstep(.0,.047,vein);
        float grain=fract(52.982*fract(dot(st*300.,vec2(.06711,.00584))));
        float sun=dot(n,${sunGL});
        vec3 c=mix(vec3(.165,.32,.051),vec3(.47,.65,.17),.38+.35*sun+.23*grain-.21*x);
        c+=vec3(.28,.23,.08)*max(1.-smoothstep(.01,.056,x),.43*fibre*(1.-x));
        float shadow=texture2D(breadShadow,.5+vec2(P.x,-P.z)/diameter).a;
        gl_FragColor=vec4(c*(.72+.32*st.y)*(1.-.54*shadow),1.);
      }`,
  })
  type Item = { group: T.Group; food: T.Mesh[]; top: T.Vector3[]; x: number; z: number; r: number; dispose: () => void }
  const items: Item[] = []
  function remove(i: number) {
    if (i < 0) return
    const item = items.splice(i, 1)[0]
    item.group.removeFromParent()
    item.dispose()
  }
  function toggle(kind: Accent, x: number, z: number, outlines: Map<number, Outline>) {
    const hit = items.findIndex(
      (item) => item.group.visible && Math.hypot(x - item.x, z - item.z) < item.r + 0.04,
    )
    if (hit >= 0) {
      remove(hit)
      return true
    }
    if (items.length >= 24) return false
    const r = kind === 'mint' ? 0.286 : kind === 'blueberry' ? 0.12 : kind === 'fig' ? 0.24 : 0.21
    // A tap close to the rim or the crust may miss by a berry's width.
    // Settle in the nearest gap, never teleport across the plate.
    const open = (a: number, b: number) =>
      fits(a, b, r, radius, outlines.values()) &&
      items.every((item) => Math.hypot(a - item.x, b - item.z) >= r + item.r)
    if (!open(x, z)) {
      let found = false
      for (let step = 1; step <= 6 && !found; step++) {
        for (let i = 0; i < 24; i++) {
          const a = x + 0.05 * step * Math.cos((i * Math.PI) / 12),
            b = z + 0.05 * step * Math.sin((i * Math.PI) / 12)
          if (open(a, b)) {
            x = a
            z = b
            found = true
            break
          }
        }
      }
      if (!found) return false
    }
    const group = new T.Group()
    group.position.set(x, glazeHeight + 0.0001, z)
    const food: T.Mesh<T.BufferGeometry, T.ShaderMaterial>[] = []
    const spin = Math.random() * Math.PI * 2
    if (kind === 'mint') {
      for (let i = 0; i < 3; i++) {
        const mesh = new T.Mesh(leaf, green)
        const a = spin + i * 2.21,
          size = [0.308, 0.265, 0.23][i]
        mesh.scale.setScalar(size)
        mesh.rotation.y = a
        food.push(mesh)
      }
    } else {
      if (!photos[kind].naturalWidth) return false
      const mesh = fruitMesh(
        kind,
        photos[kind],
        Math.floor(Math.random() * fruits[kind].pieces),
        materials,
        {
          value: 0,
        },
        light,
      )
      mesh.rotation.set(-Math.PI / 2, 0, spin)
      mesh.scale.setScalar(kind === 'blueberry' ? 1.13 : 0.91 + 0.12 * Math.random())
      food.push(mesh)
    }
    group.add(...food)
    const dispose = seat(group, food)
    group.traverse((obj) => obj.layers.enable(1))
    const top = garnishSupports(group, food)
    items.push({ group, food, top, x, z, r, dispose })
    scene.add(group)
    return true
  }
  return {
    toggle,
    supports() {
      return items.flatMap(item => item.group.visible ? item.top : [])
    },
    pick(ray: T.Raycaster, distance: number) {
      let index = -1
      for (const [i, { group, food }] of items.entries()) {
        if (!group.visible) continue
        group.updateWorldMatrix(true, true)
        const hit = ray.intersectObjects(food, false)[0]
        if (hit && hit.distance < distance) {
          distance = hit.distance
          index = i
        }
      }
      if (index >= 0 || distance < Infinity) return index
      // The gaps between mint leaves are part of the same sprig. Accept a
      // tap near the stem, but always give an actual fruit/leaf hit priority.
      return items.findIndex(({ group, food, r }) =>
        group.visible && food[0].geometry === leaf && ray.ray.distanceToPoint(group.position) < r * 0.68,
      )
    },
    remove,
    eat(index: number) {
      const item = items[index]
      item.group.visible = false
      return () => {
        item.group.visible = true
      }
    },
    // Depth testing handles partial coverage. Never hide an entire garnish
    // just because one leaf or the edge of a berry touches a crust.
    show(visible: boolean) {
      for (const { group } of items) group.visible = visible
    },
    get left() {
      return items.some((item) => item.group.visible)
    },
    get count() {
      return items.length
    },
    undo() {
      remove(items.length - 1)
    },
    clear() {
      while (items.length) remove(items.length - 1)
    },
  }
}
