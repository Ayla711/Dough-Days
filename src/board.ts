import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { boardDeep } from './slice.ts'

// Sample just the walnut, without the perspective, bevel or cast shadow
// baked into the source photo. The slab now shares the bread's camera.
export function board(scene: T.Scene, ready = () => {}) {
  const geo = new RoundedBoxGeometry(2, 0.115, 2 * boardDeep, 6, 0.045)
  const map = new T.TextureLoader().load('./props/board.webp', ready)
  map.anisotropy = 8
  const plank = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      uniforms: { wood: { value: map } },
      vertexShader: `
      varying vec3 p,n;
      void main(){
        p=position;
        n=normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
      fragmentShader: `
      varying vec3 p,n;
      uniform sampler2D wood;
      void main(){
        vec3 N=normalize(n);
        vec2 uv=vec2(.5+.374*p.x,.534-.366*p.z+.36*p.y);
        vec3 base=texture2D(wood,uv).rgb;
        float key=dot(N,normalize(vec3(-.82,1.,-.42)));
        float light=.66+.24*N.y+.21*key+.14*min(0.,p.y*14.);
        float gloss=.09*pow(max(0.,dot(N,normalize(vec3(-.46,1.,.49)))),15.);
        gl_FragColor=vec4(base*light+vec3(1.,.76,.56)*gloss,1.);
      }`,
    }),
  )
  plank.position.y = -0.055
  const shadow = new T.Mesh(
    new T.PlaneGeometry(2.6, 2.08),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 at;
      void main(){at=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 at;
      float edge(vec2 at){
        vec2 q=abs(at)-vec2(.946,.696);
        return min(max(q.x,q.y),0.)+length(max(q,0.))-.054;
      }
      void main(){
        float close=1.-smoothstep(-.02,.043,edge(at));
        float far=1.-smoothstep(-.1,.125,edge(at-vec2(.057,-.038)));
        gl_FragColor=vec4(.17,.063,.018,.43*close+.35*far);
      }`,
    }),
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.position.y = -0.113
  shadow.renderOrder = -2
  const root = new T.Group()
  root.add(plank, shadow)
  root.visible = false
  scene.add(root)
  return root
}
