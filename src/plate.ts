import { sunGL } from './room.ts'
import * as T from 'three'

/** Height the bake rests at: just above the plate's picture. */
export const well = 0.012
/** Surface of the ceramic inside the lip, in world units. */
export const glazeHeight = 0.004

/** Fraction of the radius that is flat well before the rim lifts. */
export const flat = 0.75

// The plate is a photo of a stoneware plate with its own soft shadow
// (public/plate.webp), shot from the game camera's height and lit like the
// painted kitchen. These say where the plate is in that picture: its half
// width and its centre, in pixels of the 1130 x 632 image.
const half = 464.98,
  centre = [555.36, 283.47],
  size = [1130, 632]
// The camera looks down at this slope (rise over distance of its position),
// so a picture lying flat on the table must be this much deeper than tall
// to be seen undistorted.
const slope = 5.15 / Math.hypot(5.15, 8.57)

/** The plate, radius 1, lying on the table at the origin. */
export function plate(scene: T.Scene, ready = () => {}) {
  const geo = new T.PlaneGeometry(size[0] / half, size[1] / half / slope)
  geo.rotateX(-Math.PI / 2)
  geo.translate(
    (size[0] / 2 - centre[0]) / half,
    0.003,
    (size[1] / 2 - centre[1]) / half / slope,
  )
  const map = new T.TextureLoader().load('./plate.webp', ready)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  const mesh = new T.Mesh(
    geo,
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  )
  mesh.renderOrder = -1
  mesh.visible = false
  scene.add(mesh)
  return mesh
}

/**
 * Plate radius that holds dough with these local vertices at scale `s`,
 * turning about its origin: the dough's widest point near the bottom must
 * stay inside the flat well, with a little room to spare. `sink` is how
 * far the dough is seated into the plate (see `seat`).
 */
export function plateSize(xyz: ArrayLike<number>, s: number, min = 1.9, sink = 0) {
  let low = 0
  for (let i = 0; i < xyz.length; i += 3) {
    // Anything below the rim's height has to clear the rim.
    if (s * (xyz[i + 1] - sink) > 0.16) continue
    low = Math.max(low, s * Math.hypot(xyz[i], xyz[i + 2]))
  }
  return Math.max(min, (low + 0.12) / flat)
}

/**
 * How baked dough with these local vertices sits on the plate. Dough is
 * rounded underneath, and seen from above a rounded underside looks like
 * a gap, as if the bake hovered. So it is seated: lowered by `sink` (never
 * more than `most`) until it meets the plate nearly as wide as its widest
 * point. `foot` is its radius where it meets the plate and `wide` its
 * widest radius, for the shadows.
 */
export function seat(xyz: ArrayLike<number>, most = 0.24, step = 0.02) {
  const rings = new Array<number>(Math.round(most / step) + 1).fill(0)
  let wide = 0
  for (let i = 0; i < xyz.length; i += 3) {
    const r = Math.hypot(xyz[i], xyz[i + 2])
    wide = Math.max(wide, r)
    const k = Math.round(xyz[i + 1] / step)
    if (k >= 0 && k < rings.length) rings[k] = Math.max(rings[k], r)
  }
  let k = 0
  while (k < rings.length - 1 && rings[k] < 0.94 * wide) k++
  return { sink: k * step, foot: rings[k] || wide, wide }
}

// The serving camera can look further down into the dish than the whole-loaf
// photo. Revolve the cross-section so the foot, well and rim project together.
export function stoneware(radius: number) {
  const group = new T.Group()
  group.visible = false
  const profile = [
    [0,-.097], [.62,-.097], [.66,-.105], [.68,-.122], [.71,-.122],
    [.73,-.094], [.84,-.073], [.91,-.034], [.964,.038], [.991,.105],
    [1,.148], [.999,.162], [.995,.174], [.988,.181], [.978,.176],
    [.965,.161], [.946,.131], [.916,.075], [.89,.038], [.87,.018],
    [.847,.007], [.817,glazeHeight], [0,glazeHeight],
  ].map(([r,h]) => new T.Vector2(r,h / radius))
  const surface = new T.Mesh(new T.LatheGeometry(profile, 256), new T.ShaderMaterial({
    vertexShader: `
      varying vec3 p,n,world;
      void main(){
        p=position;
        world=(modelMatrix*vec4(position,1.)).xyz;
        n=normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 p,n,world;
      float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
      float line(float r,float at,float w){
        float aa=max(fwidth(r)*.65,.0003);
        return 1.-smoothstep(w-aa,w+aa,abs(r-at));
      }
      void main(){
        float r=length(p.xz);
        float a=atan(p.z,p.x);
        vec3 normal=normalize(n);
        vec3 sun=${sunGL};
        vec3 eye=normalize(cameraPosition-world);
        float light=dot(normal,sun);
        float grain=hash(floor(p.xz*528.));
        float ring=r+.0009*sin(5.*a)+.00045*sin(18.*a);
        float brush=line(ring,.967,.009)+line(ring,.932,.0023);
        vec3 glaze=mix(vec3(.967,.906,.80),vec3(.225,.33,.37),brush*(.92+.07*sin(11.*a)));
        glaze=mix(glaze,vec3(.61,.39,.21),line(ring,.994,.004));
        // Iron specks in the clay and fine throwing rings under the glaze.
        vec2 tile=p.xz*114.;
        float fleck=hash(floor(tile));
        vec2 offset=.24*vec2(sin(465.*fleck),cos(178.*fleck));
        float spot=1.-smoothstep(.025,.23,length(fract(tile)-.5-offset));
        glaze-=vec3(.32,.39,.43)*step(.951,fleck)*spot;
        glaze+=.027*(grain-.5)+.005*sin(360.*r);
        glaze*=.70+.34*light+.073*normal.y;
        float windowLight = smoothstep(-1.1,1.2,-p.x-.57*p.z);
        glaze*=mix(vec3(.94,.895,.85),vec3(1.065,1.055,1.035),windowLight);
        glaze+=vec3(.105,.067,.029)*max(0.,1.-normal.y);
        glaze*=1.-.052*exp(-240.*(r-.832)*(r-.832));
        float sheen=max(0.,dot(normal,normalize(eye+sun)));
        glaze+=vec3(1.,.976,.93)*(.18*pow(sheen,76.)+.32*pow(sheen,330.));
        gl_FragColor=vec4(glaze,1.);
      }`,
  }))
  group.add(surface)
  // A soft offset cast shadow and a much tighter ring at the foot.
  const cast = new T.Mesh(new T.PlaneGeometry(2.48,2.48), new T.ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: `varying vec2 q;
      void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 q;
      void main(){
        float shade=1.-smoothstep(.86,1.135,length(q-vec2(-.085,-.052)));
        float foot=1.-smoothstep(.69,.985,length(q));
        gl_FragColor=vec4(.205,.083,.022,.31*shade+.48*foot);
      }`,
  }))
  cast.rotation.x = -Math.PI / 2
  cast.position.y = -.124 / radius
  cast.renderOrder = -2
  group.add(cast)
  group.scale.setScalar(radius)
  return group
}
