import type { Step } from './flow'
import * as T from 'three'
import { ImprovedNoise } from 'three/examples/jsm/math/ImprovedNoise.js'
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
    uniforms: { rise: { value: 1 } },
    vertexShader: `varying vec3 n,q;
   void main(){n=normal;q=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 n,q;uniform float rise;
   void main(){
     float rim=174.+76.*sqrt(max(0.,1.-pow(abs((q.x*161.+4.)/182.),2.)));
     float gap=rim-(247.-q.y*rise*124.);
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
  return function breathe(t: number, stage: Step, force: boolean, originalKitchen: boolean) {
    const w = innerWidth,
      h = innerHeight,
      k = Math.max(w / 1672, h / 941)
    const visible =
      originalKitchen && stage !== 'bake' && (w > 680 || h <= 540) && w / h > 1.12 && w / h < 2.4
    if (!visible) {
      ball.visible = false
      return false
    }
    if (!force && (t - last < 100 || reduce.matches)) return false
    last = t
    const s = (k * (camera.right - camera.left)) / w
    const lift = reduce.matches ? 1 : 1.035 + 0.027 * Math.sin(t * 0.00125)
    material.uniforms.rise.value = lift
    ball.visible = true
    ball.position
      .set(((282 - 836) * k * 2) / w, ((470.5 - 247) * k * 2) / h, -0.57)
      .unproject(camera)
    ball.scale.set(161 * s, 124 * s * lift, 130 * s)
    return true
  }
}
