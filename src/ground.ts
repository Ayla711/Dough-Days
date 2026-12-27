import { sun as sunAt } from './room.ts'
import * as T from 'three'
import { floor } from './loaf'
import { torn } from './sheet'

// The shadow of dough of any shape on the table, worked out from the dough
// itself: a flattened or pulled-out sheet has no round shadow to fake. It is
// lit like the painted kitchen and like the props (see props.ts): a wide
// patch of window behind and to the right, and the room overhead, so the
// shadow is darkest where the dough meets the table and gone within a few
// centimetres.

/** Towards the window: behind the table and to the right. */
const sun = new T.Vector3(...sunAt)
/** Lit table colour, and how much of it a full contact shadow leaves. */
const table = [0.894, 0.58, 0.306],
  contact = [0.58, 0.45, 0.24]
/** The patch of table the shadow can fall on: half its width and depth. */
const halfX = 4.4,
  halfZ = 3.3
/** 255 / 17 is a whole step, so the sum reaches full strength. */
const samples = 17

function light(i: number, out: T.Vector3) {
  const r = Math.sqrt((i + 0.5) / samples),
    a = i * 2.39996
  // Every third sample is the room overhead, the rest the window.
  if (i % 3 === 2) return out.set(Math.cos(a) * 0.7 * r, 1, Math.sin(a) * 0.7 * r)
  const side = out.crossVectors(sun, T.Object3D.DEFAULT_UP).normalize(),
    up = new T.Vector3().crossVectors(sun, side)
  return out
    .multiplyScalar(0.3 * r * Math.cos(a))
    .addScaledVector(up, 0.3 * r * Math.sin(a))
    .add(sun)
}

export function ground(renderer: T.WebGLRenderer, scene: T.Scene, loaf: T.Mesh) {
  const w = 640,
    h = Math.round((w * halfZ) / halfX)
  const one = new T.WebGLRenderTarget(w, h, { depthBuffer: false }),
    sum = new T.WebGLRenderTarget(w, h, { depthBuffer: false })
  const above = new T.OrthographicCamera(-halfX, halfX, halfZ, -halfZ, 0, 50)
  above.up.set(0, 0, -1)
  above.position.set(0, 20, 0)
  above.lookAt(0, 0, 0)
  // The dough seen as a flat white shape; where it is torn through, light
  // gets past.
  const white = new T.ShaderMaterial({
    side: T.DoubleSide,
    depthTest: false,
    vertexShader:
      'varying float up;void main(){up=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying float up;void main(){if(up<${(floor + torn).toFixed(4)})discard;gl_FragColor=vec4(1.);}`,
  })
  const cast = new T.Mesh(loaf.geometry, white)
  cast.frustumCulled = false
  const squash = new T.Group()
  squash.matrixAutoUpdate = false
  squash.add(cast)
  const flat = new T.Scene()
  flat.add(squash)
  const add = new T.Scene(),
    lens = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  add.add(
    new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.MeshBasicMaterial({
        map: one.texture,
        blending: T.AdditiveBlending,
        transparent: true,
        opacity: 1 / samples,
        depthTest: false,
      }),
    ),
  )
  // A patch on the table that darkens it by the shadow. The canvas lies
  // over the painting, so the warm tint is mixed in rather than multiplied.
  const patch = new T.Mesh(
    new T.PlaneGeometry(halfX * 2, halfZ * 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { map: { value: sum.texture }, strength: { value: 1 } },
      vertexShader:
        'varying vec2 at;void main(){at=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform sampler2D map; uniform float strength; varying vec2 at; void main(){
        float lost = texture2D(map, at).r * 1.2 * strength;
        vec3 left = pow(vec3(${contact.join(',')}), vec3(lost));
        float a = 1. - left.b;
        gl_FragColor = vec4(vec3(${table.join(',')}) * (left - left.b) / max(a, 1e-4), a);}`,
    }),
  )
  patch.rotation.x = -Math.PI / 2
  patch.position.y = 0.003
  patch.renderOrder = -1
  patch.visible = false
  scene.add(patch)
  const from = new T.Vector3(),
    clear = new T.Color()
  /** Works the shadow out again for the dough as it is now. */
  function bake() {
    cast.geometry = loaf.geometry
    cast.position.copy(loaf.position)
    cast.quaternion.copy(loaf.quaternion)
    cast.scale.copy(loaf.scale)
    const was = renderer.getRenderTarget(),
      alpha = renderer.getClearAlpha(),
      auto = renderer.autoClear
    renderer.getClearColor(clear)
    renderer.setClearColor(0, 1)
    renderer.setRenderTarget(sum)
    renderer.clear()
    for (let i = 0; i < samples; i++) {
      light(i, from)
      // Slide every point along the light until it lands on the table.
      squash.matrix.set(1, -from.x / from.y, 0, 0, 0, 0, 0, 0, 0, -from.z / from.y, 1, 0, 0, 0, 0, 1)
      renderer.autoClear = true
      renderer.setRenderTarget(one)
      renderer.render(flat, above)
      renderer.autoClear = false
      renderer.setRenderTarget(sum)
      renderer.render(add, lens)
    }
    renderer.setRenderTarget(was)
    renderer.setClearColor(clear, alpha)
    renderer.autoClear = auto
  }
  return {
    patch,
    bake,
    set strength(v: number) {
      patch.material.uniforms.strength.value = v
    },
  }
}
