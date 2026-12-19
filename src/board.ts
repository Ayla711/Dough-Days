import * as T from 'three'
import { boardThickness } from './worktop.ts'
import { mostCuts, type Cut } from './slice.ts'
import type { Section } from './section.ts'

// X and Z span -1..1 in the board's local space. Y uses a nominal half
// width of 3 so a long loaf cannot stretch the edge thickness.
export const boardHeightScale = 3
const corner = 0.131
const bottom = -boardThickness / boardHeightScale

// A routed profile swept around the plank. Each pair measures the inset
// from the outside and the height below the flat cutting surface.
export function boardGeometry() {
  const profile = [
    [.090, 0], [.080, 0], [.076, -.0006], [.071, -.004],
    [.066, -.007], [.061, -.008], [.056, -.007], [.051, -.004],
    [.046, -.0006], [.042, 0], [.022, 0],
    [.015, -.001], [.008, -.004], [.003, -.009], [0, -.016],
    [0, bottom + .024], [.002, bottom + .017], [.010, bottom + .008],
    [.023, bottom + .002], [.032, bottom],
  ]
  const xyz: number[] = [], indices: number[] = []
  const steps = 16, count = 4 * (steps + 1)
  for (const [inset, y] of profile) {
    for (let j = 0; j < 4; j++) {
      const cx = (j === 0 || j === 3 ? 1 : -1) * (1 - corner)
      const cz = (j < 2 ? 1 : -1) * (1 - corner)
      for (let k = 0; k <= steps; k++) {
        const a = (j + k / steps) * Math.PI / 2
        xyz.push(cx + (corner - inset) * Math.cos(a), y, cz + (corner - inset) * Math.sin(a))
      }
    }
  }
  const base = (profile.length - 1) * count
  const center = xyz.length / 3
  xyz.push(0, 0, 0, 0, bottom, 0)
  for (let i = 0; i < count; i++) {
    const j = (i + 1) % count
    indices.push(center, j, i, center + 1, base + i, base + j)
    for (let row = 0; row < base; row += count) {
      const a = row + i, b = row + j
      indices.push(a, b, a + count, b, b + count, a + count)
    }
  }
  const mesh = new T.BufferGeometry()
  mesh.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  mesh.setIndex(indices)
  mesh.computeVertexNormals()
  return mesh
}

export function board(scene: T.Scene, ready = () => {}) {
  const map = new T.TextureLoader().load('./props/walnut.webp', ready)
  map.anisotropy = 8
  const plank = new T.Mesh(
    boardGeometry(),
    new T.ShaderMaterial({
      uniforms: { wood: { value: map }, thickness: { value: -bottom } },
      vertexShader: `
      varying vec3 p,n,eye;
      void main(){
        p=position;
        n=normalize((vec4(normalMatrix*normal,0.)*viewMatrix).xyz);
        vec4 world=modelMatrix*vec4(position,1.);
        eye=cameraPosition-world.xyz;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
      fragmentShader: `
      varying vec3 p,n,eye;
      uniform sampler2D wood;
      uniform float thickness;
      void main(){
        vec3 N=normalize(n);
        // Wrap the grain around the roundover. A side face samples its
        // own strip of fibres rather than smearing the last texel.
        vec2 uv=vec2(.5+.49*p.x,.5-.43*p.z);
        uv.y+=sign(p.z)*p.y*.91*smoothstep(.82,.98,abs(p.z));
        uv.x+=sign(p.x)*p.y*.68*smoothstep(.82,.98,abs(p.x));
        vec3 base=texture2D(wood,uv).rgb;
        vec3 key=normalize(vec3(-.72,1.,-.65));
        float direct=max(0.,dot(N,key));
        vec3 reflection=normalize(vec3(-.32,.6,-1.)+normalize(eye));
        float shine=pow(max(0.,dot(N,reflection)),17.);
        float top=smoothstep(-.019,0.,p.y);
        float groove=top*(1.-smoothstep(-.008,0.,p.y));
        float light=.57+.46*direct+.065*N.y-.115*groove-.095*p.x-.048*p.z;
        light*=.66+.34*smoothstep(-thickness,-.022,p.y);
        vec3 tint=vec3(.99,.95,.91)*base*light;
        gl_FragColor=vec4(tint+vec3(1.,.81,.58)*shine*(.078+.07*base.r),1.);
      }`,
    }),
  )
  const shadow = new T.Mesh(
    new T.PlaneGeometry(2.7, 2.7),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { radius: { value: corner } },
      vertexShader: `varying vec2 at;
      void main(){at=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 at;
      uniform float radius;
      float edge(vec2 xy){
        vec2 q=abs(xy)-vec2(1.-radius);
        return min(max(q.x,q.y),0.)+length(max(q,0.))-radius;
      }
      void main(){
        float contact=1.-smoothstep(-.042,.014,edge(at));
        float thrown=1.-smoothstep(-.075,.085,edge(at-vec2(.040,-.031)));
        float ambient=1.-smoothstep(-.13,.16,edge(at));
        gl_FragColor=vec4(.18,.064,.018,.45*contact+.30*thrown+.16*ambient);
      }`,
    }),
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.position.y = bottom - .0005
  shadow.renderOrder = -2
  plank.layers.enable(1)
  shadow.layers.enable(1)
  const root = new T.Group()
  root.position.y = .007
  root.scale.y = boardHeightScale
  const flakes = crumbs(root)
  root.add(plank, shadow, flakes.mesh)
  root.visible = false
  scene.add(root)
  return Object.assign(root, { scatter: flakes.scatter })
}

// A few crust flakes at the ends of each knife stroke. They stay in
// board coordinates as slices are lifted and the camera changes.
function crumbs(root: T.Group) {
  const perCut = 17
  const geometry = new T.IcosahedronGeometry(1)
  const points = geometry.getAttribute('position')
  const colors = []
  for (let i = 0; i < points.count; i++) {
    const light = .16 + .84 * Math.max(0, points.getY(i) - .3 * points.getX(i))
    colors.push(light, light, light)
  }
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const mesh = new T.InstancedMesh(geometry, new T.MeshBasicMaterial({ vertexColors: true }), mostCuts * perCut)
  mesh.layers.enable(1)
  mesh.count = 0
  const flake = new T.Object3D()
  function scatter(cut: Cut, face: Section, size: number, turn: number, first: boolean) {
    if (first) mesh.count = 0
    const [nx, nz] = cut.n
    let seed = Math.round(1e5 * cut.d) + 371
    const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
    for (let i = 0; i < perCut; i++) {
      const edge = random() < .6 ? face.from - .1 : face.from + face.width + .1
      const u = edge + (random() - .5) * .9
      const d = cut.d + (random() - .5) * (i % 3 ? .42 : 1.45)
      const x = (nx * d - nz * u) * size, z = (nz * d + nx * u) * size
      const bx = (x * Math.cos(turn) + z * Math.sin(turn)) / root.scale.x
      const bz = (z * Math.cos(turn) - x * Math.sin(turn) - root.position.z) / root.scale.z
      if (Math.max(Math.abs(bx), Math.abs(bz)) > .89) continue
      const r = .002 + .006 * random() ** 2
      flake.position.set(bx, r * .38, bz)
      flake.scale.set(r, .63 * r, r * (.55 + random()))
      flake.rotation.y = random() * Math.PI
      flake.updateMatrix()
      mesh.setMatrixAt(mesh.count, flake.matrix)
      mesh.setColorAt(mesh.count++, new T.Color(random() < .45 ? 0xe49342 : 0xffdda1))
    }
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    mesh.computeBoundingSphere()
  }
  return { mesh, scatter }
}
