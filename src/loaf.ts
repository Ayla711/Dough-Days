import * as T from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { ImprovedNoise } from 'three/examples/jsm/math/ImprovedNoise.js'
import type { Colours } from './flavour.ts'
const noise = new ImprovedNoise()
export const floor = 0.015
export function buildLoaf() {
  const raw = new T.IcosahedronGeometry(1, 37)
  raw.deleteAttribute('uv')
  raw.deleteAttribute('normal')
  const geo = mergeVertices(raw)
  const pos = geo.getAttribute('position') as T.BufferAttribute
  const unit = pos.array.slice() as Float32Array
  const seasoning = new T.BufferAttribute(new Float32Array(pos.count * 2), 2)
  geo.setAttribute('seasoning', seasoning)
  const material = new T.ShaderMaterial({
    uniforms: {
      bake: { value: 0 },
      fire: { value: 0 },
      // Dough colours, set from flavour.ts by tint()
      raw: { value: new T.Vector3(1.076, 0.9, 0.706) },
      crust: { value: new T.Vector3(1.01, 0.61, 0.21) },
      dark: { value: new T.Vector3(0.66, 0.241, 0.059) },
      speck: { value: new T.Vector3() },
      specks: { value: 0 },
      // A photo of real crust, wrapped round the baked loaf; main.ts loads it.
      skin: { value: null as T.Texture | null },
      skinned: { value: 0 },
    },
    vertexShader: `
    attribute vec2 seasoning;
    varying vec2 coat;
    varying vec3 N,P,O;
    void main(){
      N=normalize(mat3(modelMatrix)*normal);
      O=normal;
      P=position;
      coat=seasoning;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader: `
      uniform float bake,fire,specks;
      uniform vec3 raw,crust,dark,speck;
      uniform sampler2D skin;
      uniform float skinned;
      varying vec3 N,P,O;
      // The crust photo seen from three sides and blended by which way the
      // surface faces, so it wraps any shape without stretching.
      vec3 wrap(vec3 p){
        vec3 w=pow(abs(normalize(O)),vec3(4.));w/=w.x+w.y+w.z;
        return texture2D(skin,p.zy).rgb*w.x+texture2D(skin,p.xz).rgb*w.y+texture2D(skin,p.xy).rgb*w.z;
      }
      varying vec2 coat;
      float hash(vec3 p){
        p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);
      }
      float n(vec3 p){
        vec3 i=floor(p), f=fract(p);f=f*f*(3.-2.*f);
        vec2 a=vec2(0.,1.);
        return mix(mix(mix(hash(i),hash(i+a.yxx),f.x),mix(hash(i+a.xyx),hash(i+a.yyx),f.x),f.y),
          mix(mix(hash(i+a.xxy),hash(i+a.yxy),f.x),mix(hash(i+a.xyy),hash(i+a.yyy),f.x),f.y),f.z);
      }
      void main(){
        float grain=n(P*115.);
        float crumbs=n(P*58.);
        float pores=n(P*24.);
        float coarse=n(P*6.);
        float pattern=n(P*2.7)*.5+coarse*.3+pores*.2;
        float textureH=(crumbs-.5)*.001+(pores-.5)*.002+max(0.,pores-.65)*-.010+(coarse-.5)*.012;
        // Crust detail relative to the photo's average colour: blisters,
        // crackle and flour, in whatever colour the flavour bakes to.
        float baked=skinned*smoothstep(.25,.9,bake);
        vec3 detail=mix(vec3(1.),wrap(P*.56)/vec3(.682,.43,.212),baked);
        // Mottling on a green crust reads as mould, so greener doughs get a
        // calmer, cleaner skin.
        detail=mix(detail,vec3(1.),.55*clamp((crust.g-crust.r*.7)*4.,0.,1.));
        float relief=dot(detail,vec3(.33));
        textureH=mix(textureH,(coarse-.5)*.012+(relief-1.)*.005,baked);
        vec3 normal=normalize(N);
        vec3 u=dFdx(P),v=dFdy(P);
        vec3 grad=vec3(dFdx(textureH)/max(.0001,length(u)),dFdy(textureH)/max(.0001,length(v)),0.);
        normal=normalize(normal-vec3(grad.x,grad.y*.86,-grad.y*.5));
        vec3 sun=normalize(vec3(-.88,.93,-.48));
        float key=dot(normal,sun);
        float hemi=normal.y*.5+.5;
        float side=dot(normal,normalize(vec3(-1.,.42,.38)));
        float lit=.535+.29*hemi+.105*side+.196*smoothstep(-.18,.78,key);
        float ao=smoothstep(-.045,.58,P.y);
        float toast=bake*(.87+.29*(pattern-.5)+.17*(1.-normal.y)+.07*grain);
        vec3 base=mix(raw,crust,smoothstep(.03,.82,toast));
        base=mix(base,dark,smoothstep(.75,1.24,toast));
        // Darker crust detail deepens the colour. Lighter detail is flour
        // and blister tops: on greenish doughs those would turn minty, so
        // there they lean to a warm cream instead of a brighter green.
        float green=clamp((base.g-base.r*.7)*4.,0.,1.);
        vec3 lift=max(detail-1.,0.);
        base*=mix(vec3(1.),min(detail,vec3(1.)),.85);
        base+=mix(.85,.6,green)*lift*mix(base,vec3(.86,.74,.52)*dot(lift,vec3(.33))/max(lift,vec3(.001)),green);
        float seed=n(P*vec3(64.,71.,66.)+17.);
        base=mix(base,speck,specks*smoothstep(.79,.86,seed));
        // Raw dough: uneven mixing shows as soft lighter and deeper patches,
        // and bench flour clings in a thin haze on the upward faces.
        float raw01=1.-smoothstep(0.,.35,bake);
        float marble=n(P*vec3(3.3,5.1,3.7)+41.)*.6+n(P*9.+7.)*.4;
        base*=1.+raw01*(marble-.5)*.09;
        float haze=smoothstep(.42,.78,n(P*4.3+23.)*.55+n(P*15.+3.)*.45);
        base=mix(base,vec3(1.09,1.04,.95),raw01*haze*(.04+.1*max(0.,normal.y)));
        base=mix(base,vec3(1.1,.76,.28),coat.y*.55*(1.-bake));
        float speck=smoothstep(.43,.7,grain*.68+crumbs*.32);
        float dust=smoothstep(.06,.75,coat.x);
        base=mix(base,vec3(.345,.117,.029),dust*(.25+.72*speck));
        vec3 c=base*vec3(lit,lit*.99,lit*.96);
        c+=vec3(.032,.026,.012)*(pattern-.5)*3.;
        c+=vec3(.055,.063,.064)*(grain-.5)+.032*(crumbs-.5);
        c-=smoothstep(.745,.94,pores)*mix(.045,.095,bake)*(1.-baked);
        c+=vec3(.014,.068,.105)*smoothstep(.18,.88,key);
        c+=vec3(.9,.69,.42)*(.04+coat.y*.3+.08*bake)*pow(max(0.,dot(normal,normalize(vec3(-.51,1.,.21)))),18.);
        c+=vec3(.06,.055,.045)*raw01*pow(max(0.,dot(normal,normalize(vec3(-.51,1.,.21)))),5.);
        c*=mix(vec3(.48,.32,.20),vec3(1.),ao);
        c+=fire*vec3(.13,.022,-.064);
        gl_FragColor=vec4(c,1.);
      }`,
  })
  const loaf = new T.Mesh(geo, material)
  function tint(c: Colours) {
    const u = material.uniforms
    u.raw.value.fromArray(c.raw)
    u.crust.value.fromArray(c.crust)
    u.dark.value.fromArray(c.dark)
    u.speck.value.fromArray(c.speck)
    u.specks.value = c.specks
  }
  function shape(muffin = false) {
    for (let i = 0; i < pos.count; i++) {
      const x = unit[3 * i],
        y = unit[3 * i + 1],
        z = unit[3 * i + 2]
      let radius = 1
      for (const [f, a] of [
        [1.7, 0.045],
        [4, 0.013],
        [9, 0.005],
        [18, 0.002],
      ])
        radius += noise.noise(x * f + 8, y * f, z * f) * a
      const w = muffin
        ? 1.22 * (1 + 0.15 * Math.tanh((y + 0.18) * 6))
        : 1.62 * (1 - y * 0.092)
      const h = muffin ? 0.86 + 1.15 * y * radius : 0.59 + 1.04 * y * radius
      pos.setXYZ(
        i,
        x * w * radius,
        Math.max(floor, h),
        z * w * radius * (muffin ? 1 : 0.93),
      )
      seasoning.setXY(i, 0, 0)
    }
    pos.needsUpdate = seasoning.needsUpdate = true
    geo.computeVertexNormals()
    geo.computeBoundingSphere()
  }
  shape()
  return { loaf, shape, tint, pos, seasoning, geo, material }
}
