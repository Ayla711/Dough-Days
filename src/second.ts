import { bowlScale, bowlX, bowlY } from './bowl.ts'
import type { Step } from './flow'
import * as T from 'three'
import { ImprovedNoise } from 'three/examples/jsm/math/ImprovedNoise.js'
// Measurements in the 1672 × 941 photographs. The Christmas bowl is
// wider and its near lip sits higher than the green spring bowl.
const spring = { x: 265, y: 303, width: 163, height: 129, rim: [264, 222, 190, 79] }
const december = { x: 276, y: 286, width: 182, height: 125, rim: [275, 215, 197, 68] }

// A second, gently proofing dough cap. The bowl lip masks its front edge.
export function secondDough(scene: T.Scene, camera: T.OrthographicCamera) {
  const geo = new T.SphereGeometry(1, 96, 56)
  const noise = new ImprovedNoise(),
    v = new T.Vector3(),
    p = geo.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    const { x, y, z } = v
    const dr =
      0.028 * noise.noise(6 * x, 6 * y, 6 * z) +
      0.024 * noise.noise(15 * x, 15 * y, 15 * z) +
      0.018 * noise.noise(27 * x, 27 * y, 27 * z)
    v.multiplyScalar(1 + dr)
    p.setXYZ(i, v.x, v.y, v.z)
  }
  geo.computeVertexNormals()
  const material = new T.ShaderMaterial({
    uniforms: { cap: { value: new T.Vector4() }, lip: { value: new T.Vector4() } },
    vertexShader: `varying vec3 n,q;
   void main(){n=normal;q=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 n,q;uniform vec4 cap,lip;
   void main(){
     vec2 pixel=cap.xy+vec2(q.x,-q.y)*cap.zw;
     float dx=(pixel.x-lip.x)/lip.z;
     float rim=lip.y+lip.w*sqrt(max(0.,1.-dx*dx));
     float gap=rim-pixel.y;
     if(gap<0.) discard;
     float key=dot(normalize(n),normalize(vec3(-.8,.9,.2)));
     float light=.8+.245*key+.07*q.y;
     float grain=fract(sin(dot(floor(q*290.),vec3(32.,13.,7.)))*4123.);
     vec3 c=vec3(1.16,.913,.63)*light+.036*(grain-.5);
     c+=vec3(0.,.018,.074)*smoothstep(.51,.94,key);
     c*=.77+.23*smoothstep(0.,48.,gap);
     gl_FragColor=vec4(c,1.);
   }`,
  })
  const ball = new T.Mesh(geo, material)
  ball.quaternion.copy(camera.quaternion)
  ball.layers.set(3)
  camera.layers.enable(3)
  scene.add(ball)
  let last = -1000
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  return function breathe(
    t: number,
    stage: Step,
    force: boolean,
    room: string,
    w = innerWidth,
    h = innerHeight,
  ) {
    const k = Math.max(w / 1672, h / 941)
    const bowl = room === 'spring' ? spring : room === 'december' ? december : null
    const visible =
      bowl && stage !== 'bake' && (w > 680 || h <= 540) && w / h > 1.12 && w / h < 2.4
    if (!visible) {
      ball.visible = false
      return false
    }
    if (!force && (t - last < 1000 / 24 || reduce.matches)) return false
    last = t
    const s = (bowlScale * k * (camera.right - camera.left)) / w
    const lift = reduce.matches ? 1 : 1.043 + 0.035 * Math.sin(t * 0.00125)
    const { x, y, width, height, rim } = bowl
    material.uniforms.cap.value.set(x, y, width, height * lift)
    material.uniforms.lip.value.fromArray(rim)
    ball.visible = true
    ball.position
      .set(((bowlX(x) - 836) * k * 2) / w, ((470.5 - bowlY(y)) * k * 2) / h, -0.57)
      .unproject(camera)
    ball.scale.set(width * s, height * s * lift, 130 * s)
    return true
  }
}
