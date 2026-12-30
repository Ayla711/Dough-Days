import { sunGL } from './room.ts'
import * as T from 'three'
import { ImprovedNoise } from 'three/examples/jsm/math/ImprovedNoise.js'

const noise = new ImprovedNoise()

// One packed row profile drives the crust, cut faces, torn interior, ray
// picking and shadows. Header = direction, base, samples/unit, bite centre.
const rows = 191
// An extra profile crosses the thickness of the toasted bottom crust.
// Both lips stay pinned to the cut faces.
const across = 39
const crustStart = rows + 5
export type BiteEdge = Float32Array
export const noBite = new Float32Array(crustStart + across + 1)
export type Bite = { count: number; edge: BiteEdge; gone: boolean }
export type SliceExtent = {
  left: number
  right: number
  low: number
  high: number
  border?: [number, number][]
}

// Intersect the upper cut face with each row so a tap on a rounded heel
// takes a visible bite and the last mouthful is sized by the actual crumb.
function outline(box: SliceExtent, side: number) {
  const { left, right, low, high, border } = box
  const dy = (high - low) / rows
  const outer = new Float32Array(rows + 1).fill(side > 0 ? right : -left)
  const inner = new Float32Array(rows + 1).fill(side > 0 ? left : -right)
  if (border) {
    outer.fill(-Infinity)
    inner.fill(Infinity)
    for (let i = 0; i < border.length; i++) {
      const [a, y] = border[i],
        [b, z] = border[(i + 1) % border.length]
      if (y === z) continue
      const first = Math.max(0, Math.ceil((Math.min(y, z) - low) / dy))
      const end = Math.min(rows, Math.floor((Math.max(y, z) - low) / dy))
      for (let j = first; j <= end; j++) {
        const u = side * (a + ((b - a) * (low + dy * j - y)) / (z - y))
        outer[j] = Math.max(outer[j], u)
        inner[j] = Math.min(inner[j], u)
      }
    }
  }
  return { outer, inner }
}

export function nextBite(box: SliceExtent, u: number, y: number, last?: Bite): Bite {
  const count = (last?.count ?? 0) + 1
  const { left, right, low, high } = box
  const side = last?.edge[0] ?? (u < (left + right) / 2 ? -1 : 1)
  const width = right - left,
    height = high - low
  const { outer, inner } = outline(box, side)
  const edge = last
    ? last.edge.slice()
    : new Float32Array(noBite.length).fill((side > 0 ? right : -left) + 0.15)
  // Aim near the tap, favouring protruding crust over an increasingly
  // deep tunnel when someone keeps tapping in the same place.
  const target = T.MathUtils.clamp((y - low) / height, 0.12, 0.83)
  let best = -Infinity,
    centre = 0,
    start = 0
  for (let j = 0; j <= rows; j++) {
    const rim = Math.min(edge[4 + j], outer[j])
    if (rim <= inner[j]) continue
    const score = rim - width * 0.34 * Math.abs(j / rows - target)
    if (score > best) {
      best = score
      centre = j / rows
      start = rim
    }
  }
  edge.set([side, low, rows / height, low + centre * height])
  const depth = width * (0.15 + 0.015 * Math.sin(2.7 * count))
  const radius = 0.278 + 0.025 * Math.cos(2.4 * count)
  // Uneven incisor widths and overlapping rounded impressions. A softer
  // join at the two corners keeps successive bites from leaving spikes.
  const seed = count * 8.13 + side
  const teeth = [-0.76, -0.44, -0.05, 0.32, 0.69].map((t, i) => ({
    centre: t + 0.08 * noise.noise(i * 0.8, seed, 0.5),
    radius: 0.22 + 0.069 * noise.noise(i * 0.67, 0.5, seed),
    pressure: 0.13 + 0.09 * noise.noise(seed, i * 0.8, 0.8),
  }))
  let area = 0
  for (let j = 0; j <= rows; j++) {
    const t = (j / rows - centre) / radius
    const skew = t * (0.91 + 0.09 * t * Math.cos(seed))
    const curve = 0.92 - 0.78 * skew * skew
    const tooth = Math.max(
      ...teeth.map((k) => k.pressure * Math.max(0, 1 - ((t - k.centre) / k.radius) ** 2) ** 0.7),
    )
    const tear = 0.053 * noise.noise(t * 8.2, seed, 0.1) + 0.024 * noise.noise(t * 24, seed, 0.7)
    const limit = start - depth * (curve + tooth + tear)
    const prior = edge[4 + j]
    const join = Math.max(0, depth * 0.21 - Math.abs(prior - limit))
    edge[4 + j] = Math.min(prior, limit) - (join * join) / (0.84 * depth)
    area += Math.max(0, Math.min(edge[4 + j], outer[j]) - inner[j])
  }
  // Keep the same fracture until a bite actually reaches this part of the crust.
  const grain = edge[4] * 7.5
  const broken = T.MathUtils.smoothstep((side > 0 ? right : -left) - edge[4], 0, 0.055)
  for (let i = 0; i <= across; i++) {
    const f = i / across
    const bend = -0.044 + 0.072 * noise.noise(f * 2.45, grain, 5.9)
    const chips = 0.035 * noise.noise(f * 8, grain, 2.1) + 0.025 * noise.noise(f * 18, grain, 7.7)
    const offset = broken * Math.sin(Math.PI * f) ** 0.62 * (bend + chips)
    edge[crustStart + i] = last
      ? Math.min(last.edge[4] - edge[4] + last.edge[crustStart + i], offset)
      : offset
  }
  return { count, edge, gone: area < width * rows * 0.026 }
}

export function biteEdge(edge: BiteEdge, y: number) {
  const k = T.MathUtils.clamp((y - edge[1]) * edge[2], 0, rows)
  const i = Math.min(rows - 1, Math.floor(k))
  return edge[0] * T.MathUtils.lerp(edge[i + 4], edge[i + 5], k - i)
}

export function crustOffset(edge: BiteEdge, f: number) {
  const t = T.MathUtils.clamp(f, 0, 1) * across
  const i = Math.min(across - 1, Math.floor(t))
  return T.MathUtils.lerp(edge[crustStart + i], edge[crustStart + i + 1], t - i)
}

export function remains(edge: BiteEdge, u: number, y: number, margin = 0) {
  return !edge[0] || edge[0] * (biteEdge(edge, y) - u) >= margin
}

export const biteGLSL = `
  uniform vec4 bite[${noBite.length / 4}];
  float rimAt(int i){return bite[1+i/4][i%4];}
  float crustOffset(float f){
    float t=clamp(f,0.,1.)*${across}.;
    int i=min(int(t),${across - 1});
    return mix(rimAt(${rows + 1}+i),rimAt(${rows + 2}+i),t-float(i));
  }
  float biteDistance(vec2 p){
    if(bite[0].x==0.)return 10.;
    float t=clamp((p.y-bite[0].y)*bite[0].z,0.,${rows}.);
    int i=min(int(t),${rows - 1});
    return mix(rimAt(i),rimAt(i+1),t-float(i))-bite[0].x*p.x;
  }
`

export function bitePressure(thickness: number) {
  return Math.min(0.061, thickness * 0.15)
}

// Intersect horizontal scan lines with the actual loaf triangles at the
// bitten edge. Each row spans only the thickness between the two knife
// planes and the curved crust, including the tapered end pieces.
export function tornEdge(
  xyz: ArrayLike<number>,
  index: ArrayLike<number>,
  [nx, nz]: [number, number],
  from: number,
  to: number,
  box: SliceExtent,
  bite: BiteEdge,
) {
  const dy = (box.high - box.low) / rows
  const low = box.low + 0.006
  const columns = Array.from({ length: rows + 1 }, (_, k) => {
    const y = low + k * dy
    return { y, u: biteEdge(bite, y), a: Infinity, b: -Infinity }
  })
  // Slice each triangle at the sampled heights. Along that horizontal
  // segment interpolate the depth at u, in the local basis of the knife.
  for (let i = 0; i < index.length; i += 3) {
    const a = 3 * index[i],
      b = 3 * index[i + 1],
      c = 3 * index[i + 2]
    const ya = xyz[a + 1],
      yb = xyz[b + 1],
      yc = xyz[c + 1]
    const first = Math.max(0, Math.ceil((Math.min(ya, yb, yc) - low) / dy))
    const last = Math.min(rows, Math.floor((Math.max(ya, yb, yc) - low) / dy))
    if (last < first) continue
    const ua = nx * xyz[a + 2] - nz * xyz[a],
      ub = nx * xyz[b + 2] - nz * xyz[b],
      uc = nx * xyz[c + 2] - nz * xyz[c]
    const det = (ub - ua) * (yc - ya) - (uc - ua) * (yb - ya)
    if (Math.abs(det) < 1e-12) continue
    for (let k = first; k <= last; k++) {
      const row = columns[k]
      const s = ((row.u - ua) * (yc - ya) - (row.y - ya) * (uc - ua)) / det
      const t = ((row.y - ya) * (ub - ua) - (row.u - ua) * (yb - ya)) / det
      if (s < -1e-6 || t < -1e-6 || s + t > 1.000001) continue
      const d =
        nx * (xyz[a] * (1 - s - t) + xyz[b] * s + xyz[c] * t) +
        nz * (xyz[a + 2] * (1 - s - t) + xyz[b + 2] * s + xyz[c + 2] * t)
      row.a = Math.min(row.a, d)
      row.b = Math.max(row.b, d)
    }
  }
  const pos: number[] = [],
    uv: number[] = [],
    faces: number[] = []
  const samples: T.Vector3[] = []
  let previous = -1
  const steps = across
  const pinch = bitePressure(to - from)
  const relief: number[] = []
  for (const { y, u, a, b } of columns) {
    const start = Math.max(from, a),
      end = Math.min(to, b)
    if (end <= start) {
      previous = -1
      continue
    }
    const base = pos.length / 3
    for (let j = 0; j <= steps; j++) {
      const f = j / steps
      // Tooth pressure pulls both lips inward. Between them a porous,
      // stretched ridge breaks away unevenly, not along a ruled cut.
      const press = pinch * T.MathUtils.smoothstep(y - box.low, 0, 0.135)
      const d0 = Math.max(from + press, a)
      const d1 = Math.min(to - press, b)
      const d = d0 - 0.005 + (Math.max(0, d1 - d0) + 0.01) * f
      const core = Math.sin(Math.PI * f)
      const fade =
        T.MathUtils.smoothstep(end - start, 0, 0.18) * T.MathUtils.smoothstep(y - box.low, 0, 0.095)
      const shear = noise.noise(5 * y, 3 * d, 1.3)
      const torn = noise.noise(y * 14 + shear, 8 * d, u * 5)
      const fibres = noise.noise(y * 39, d * 25 + shear, 13 * u)
      const pulled = Math.min(0.075, (end - start) * 0.15) * (1.15 - 1.35 * f + 0.72 * shear)
      const crack =
        crustOffset(bite, f) * (1 - T.MathUtils.smoothstep(y - box.low, 0.04, 0.134))
      const x = u + bite[0] * (crack + fade * core ** 0.7 * (pulled + 0.044 * torn + 0.024 * fibres))
      pos.push(nx * d - nz * x, y, nz * d + nx * x)
      uv.push(d * 0.55 + 0.036 * shear, y * 0.53 + 0.021 * torn)
      relief.push(f, torn, fibres, y - box.low)
      if (j === 0 || j === steps) samples.push(new T.Vector3().fromArray(pos, pos.length - 3))
      if (previous >= 0 && j) {
        const m = previous + j,
          n = base + j
        faces.push(m - 1, m, n, m - 1, n, n - 1)
      }
    }
    previous = base
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setAttribute('relief', new T.Float32BufferAttribute(relief, 4))
  geometry.setIndex(faces)
  geometry.computeVertexNormals()
  return { geometry, samples }
}

export function tornMaterial(soft: T.IUniform, crumb: T.IUniform) {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { soft, crumb },
    vertexShader: `attribute vec4 relief;
      varying vec2 st;
      varying vec3 world, n; varying vec4 detail;
      void main(){
        st=uv;
        detail=relief;
        n=mat3(modelMatrix)*normal;
        world=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader: `uniform sampler2D soft; uniform vec3 crumb;
      varying vec2 st;
      varying vec3 world,n; varying vec4 detail;
      void main(){
        vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.);
        vec3 sun=${sunGL};
        vec3 eye=normalize(cameraPosition-world);
        float lip=smoothstep(.28,.5,abs(detail.x-.5));
        // Tear across the cells in the loaf, exposing darker cavities and
        // pale strands. The compressed lips show fewer open pores.
        vec3 crumbPhoto=texture2D(soft,st,-.45).rgb;
        float fibre=texture2D(soft,st*vec2(1.3,3.6)+.17).r;
        float cavity=1.-smoothstep(.54,.89,crumbPhoto.r+.042*detail.z);
        float slope=.032*crumbPhoto.r + .017*fibre;
        vec3 dx=dFdx(world), dy=dFdy(world);
        vec3 a=cross(dy,N), b=cross(N,dx);
        float det=dot(dx,a);
        N=normalize(N-.53*sign(det)*(dFdx(slope)*a+dFdy(slope)*b)/max(abs(det),.000001));
        float light=.82+.22*max(0.,dot(N,sun))+.086*N.y;
        float scatter=.064*pow(1.-clamp(dot(N,eye),0.,1.),2.);
        vec3 c=crumb*vec3(1.,.958,.884);
        c*=1.+.14*detail.y+.12*detail.z+.27*(fibre-.82);
        c*=1.-(.37-.14*lip)*cavity;
        c*=mix(vec3(1.),vec3(.97,.91,.83),lip);
        float shell = 1.-smoothstep(.018,.061,detail.w+.021*detail.z);
        c*=mix(vec3(1.),vec3(.78,.55,.31),shell);
        c*=1.-.19*exp(-max(0.,world.y)*14.);
        gl_FragColor=vec4(c*(light+scatter),1.);
      }`,
  })
}
