import * as T from 'three'
import { bins } from './slice.ts'

// A slice of the bake: the cut face's outline (slice.ts) as a slab a
// little thick, with crumb on its face and crust round its edge. It is
// built standing up, x along the cut and y up from its base, and laid on
// the board by whoever places it. A spread is painted on its face: a
// canvas the size of the face, drawn into as the knife drags over it.

const paper = [768, 384]

export type Slab = ReturnType<typeof slab>

/**
 * `tops` are the outline's heights above the slab's base at `bins` points
 * `step` apart, in the room's units; the slab is centred on x. `colours`
 * are the flavour's crumb, crust and dark crust and its specks.
 */
export function slab(
  tops: number[],
  step: number,
  thick: number,
  soft: T.Texture | null,
  colours: { crumb: T.Vector3; crust: T.Vector3; dark: T.Vector3; speck: T.Vector3; specks: number },
) {
  const wide = step * (bins - 1),
    high = Math.max(...tops, 0.01)
  const xyz: number[] = [],
    uv: number[] = [],
    normal: number[] = [],
    // 1 on the crust edge, 0 on the two faces.
    edge: number[] = []
  const at = (i: number) => -wide / 2 + i * step
  const put = (x: number, y: number, z: number, nx: number, ny: number, nz: number, e: number) => {
    xyz.push(x, y, z)
    uv.push(x / wide + 0.5, y / high)
    normal.push(nx, ny, nz)
    edge.push(e)
  }
  const quad = (p: number[][], n: number[], e: number) => {
    for (const k of [0, 1, 2, 0, 2, 3]) put(p[k][0], p[k][1], p[k][2], n[0], n[1], n[2], e)
  }
  for (let i = 0; i < bins - 1; i++) {
    const x0 = at(i),
      x1 = at(i + 1),
      y0 = tops[i],
      y1 = tops[i + 1]
    // The face, up when the slab lies down, and the one underneath.
    quad([[x0, 0, thick], [x1, 0, thick], [x1, y1, thick], [x0, y0, thick]], [0, 0, 1], 0)
    quad([[x1, 0, 0], [x0, 0, 0], [x0, y0, 0], [x1, y1, 0]], [0, 0, -1], 0)
    // The crust along the top, and the base.
    const len = Math.hypot(x1 - x0, y1 - y0) || 1
    quad([[x0, y0, thick], [x1, y1, thick], [x1, y1, 0], [x0, y0, 0]], [(y0 - y1) / len, (x1 - x0) / len, 0], 1)
    quad([[x1, 0, thick], [x0, 0, thick], [x0, 0, 0], [x1, 0, 0]], [0, -1, 0], 1)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
  geo.setAttribute('edge', new T.Float32BufferAttribute(edge, 1))
  const canvas = document.createElement('canvas')
  canvas.width = paper[0]
  canvas.height = paper[1]
  const ctx = canvas.getContext('2d')!
  const spread = new T.CanvasTexture(canvas)
  spread.colorSpace = T.NoColorSpace
  const material = new T.ShaderMaterial({
    uniforms: {
      crumb: { value: colours.crumb },
      crust: { value: colours.crust },
      dark: { value: colours.dark },
      speck: { value: colours.speck },
      specks: { value: colours.specks },
      soft: { value: soft },
      softened: { value: soft ? 1 : 0 },
      spread: { value: spread },
      rim: { value: tops },
      size: { value: new T.Vector2(wide, high) },
      step: { value: step },
    },
    vertexShader: `
      attribute float edge;
      varying vec2 at;
      varying float rind;
      varying vec3 N,P;
      void main(){
        at=uv;rind=edge;P=position;
        N=normalize(mat3(modelMatrix)*normal);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      uniform vec3 crumb,crust,dark,speck;
      uniform float specks,softened,step;
      uniform sampler2D soft,spread;
      uniform float rim[${bins}];
      uniform vec2 size;
      varying vec2 at;
      varying float rind;
      varying vec3 N,P;
      float hash(vec3 p){
        p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);
      }
      float n(vec3 p){
        vec3 i=floor(p), f=fract(p);f=f*f*(3.-2.*f);
        vec2 a=vec2(0.,1.);
        return mix(mix(mix(hash(i),hash(i+a.yxx),f.x),mix(hash(i+a.xyx),hash(i+a.yyx),f.x),f.y),
          mix(mix(hash(i+a.xxy),hash(i+a.yxy),f.x),mix(hash(i+a.xyy),hash(i+a.yyy),f.x),f.y),f.z);
      }
      // How high the spread stands at a point of the face: thickest in
      // the middle of a stroke, with soft ridges where the knife dragged.
      float ridge(vec2 q){return n(vec3(q*size*vec2(5.,11.),5.))*.65+n(vec3(q*size*vec2(14.,27.),9.))*.35;}
      float stands(vec2 q){
        float a=texture2D(spread,q).a;
        return smoothstep(.12,.95,a)+.13*(ridge(q)-.5)*smoothstep(.22,.5,a);
      }
      void main(){
        vec3 normal=normalize(N);
        vec3 sun=normalize(vec3(-.88,.93,-.48));
        float lit=.62+.3*(normal.y*.5+.5)+.08*dot(normal,normalize(vec3(-1.,.42,.38)))+.14*smoothstep(-.18,.78,dot(normal,sun));
        // Where on the face, in the room's units from its lower left.
        vec2 p=at*size;
        vec3 pores=mix(vec3(1.),texture2D(soft,p*.4+.37).rgb/vec3(.855,.8185,.7263),softened);
        pores=mix(pores,vec3(dot(pores,vec3(.333))),.5*clamp((crumb.g-crumb.r*.9)*4.,0.,1.));
        vec3 skin=mix(crust,dark,.45)*(.74+.26*dot(pores,vec3(.333)));
        if(rind>.5){
          // The crust round the slice: baked deeper than the rind on the
          // face looks, mottled like the loaf's own crust.
          float mottle=n(P*13.)*.6+n(P*41.)*.4;
          vec3 edge=mix(crust,dark,.85)*(.62+.3*mottle);
          gl_FragColor=vec4(edge*vec3(lit,lit*.99,lit*.96),1.);
          return;
        }
        // How far in from the crust: the outline above, the base below.
        float dc=p.y*1.7;
        for(int i=0;i<${bins - 1};i++){
          vec2 a=vec2(step*float(i),rim[i]),b=vec2(step*float(i+1),rim[i+1]);
          vec2 pa=p-a,ba=b-a;
          dc=min(dc,length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.)));
        }
        vec3 c=crumb*vec3(1.03,1.,.94)*pores;
        c=mix(c,speck,.8*specks*smoothstep(.79,.86,n(vec3(p*22.,17.))));
        c*=mix(vec3(.86,.81,.74),vec3(1.),smoothstep(0.,.34,dc));
        c=mix(skin,c,smoothstep(.022,.06,dc+.012*(n(vec3(p*31.,3.))-.5)));
        // The spread: its colour where the knife has been, a little
        // thicker and deeper in the middle of a stroke, its rim catching
        // the window's light, and a shine that depends on how dark it is
        // (jam and chocolate gleam, cream cheese hardly does).
        vec4 jam=texture2D(spread,at);
        float on=smoothstep(.22,.5,jam.a),body=smoothstep(.3,1.,jam.a);
        vec3 tone=jam.rgb/max(jam.a,.05);
        float gloss=mix(.8,.16,smoothstep(.25,.85,dot(tone,vec3(.333))));
        float streak=ridge(at);
        // The spread stands a little proud of the crumb: its slope, taken
        // a few dots of the canvas apart so it is smooth, lights it like
        // a soft relief.
        vec2 d=3./vec2(${paper[0]}.,${paper[1]}.);
        vec2 slope=vec2(stands(at+vec2(d.x,0.))-stands(at-vec2(d.x,0.)),stands(at+vec2(0.,d.y))-stands(at-vec2(0.,d.y)))/(2.*d*size)*.09;
        vec3 lie=normalize(vec3(-slope,1.));
        vec3 lamp=normalize(vec3(-.5,.62,.6));
        float soften=dot(lie,lamp)/lamp.z;
        float shine=pow(max(0.,dot(lie,normalize(lamp+vec3(0.,0.,1.)))),28.);
        // Thin at its rim a dark spread lets the light through and glows.
        vec3 paste=tone*mix(1.+.22*gloss,1.,body)*(.66+.38*clamp(soften,0.,1.6));
        paste+=gloss*(.55*shine+.16*pow(streak,6.)*body)*vec3(1.,.96,.9);
        // The crumb's pores still show a little through a thin smear.
        c=mix(c,paste*mix(vec3(dot(pores,vec3(.333))),vec3(1.),.75+.25*body),on);
        gl_FragColor=vec4(c*vec3(lit,lit*.99,lit*.96),1.);
      }`,
  })
  const mesh = new T.Mesh(geo, material)
  let used = false
  /**
   * Spreads `colour` (r, g, b, each 0 to 1) round the point of the face
   * with these uv, `r` wide in the room's units.
   */
  function paint(u: number, v: number, r: number, colour: [number, number, number]) {
    const x = u * paper[0],
      y = (1 - v) * paper[1],
      rx = (r / wide) * paper[0],
      ry = (r / high) * paper[1]
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(rx, ry)
    const rgb = colour.map((k) => Math.round(255 * Math.min(1, Math.max(0, k)))).join(',')
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
    g.addColorStop(0, `rgba(${rgb},.5)`)
    g.addColorStop(0.55, `rgba(${rgb},.32)`)
    g.addColorStop(1, `rgba(${rgb},0)`)
    ctx.fillStyle = g
    ctx.fillRect(-1, -1, 2, 2)
    ctx.restore()
    spread.needsUpdate = true
    used = true
  }
  function dispose() {
    geo.dispose()
    material.dispose()
    spread.dispose()
  }
  return { mesh, paint, dispose, wide, high, used: () => used }
}
