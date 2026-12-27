import { sunGL } from './room.ts'
import { biteGLSL, noBite } from './bites.ts'
import * as T from 'three'
import type { buildLoaf } from './loaf.ts'
import type { Daub } from './daub.ts'
import { well } from './plate.ts'
import { fruitLayer } from './fruit.ts'
import type { Section } from './section.ts'

export function cutSurface(
  grid: T.BufferGeometry,
  face: Section,
  low: number,
  [nx, nz]: [number, number],
  side: number,
  dough: ReturnType<typeof buildLoaf>,
  filling: T.Texture | null,
) {
  const { crumb, crust, dark, glow, speck, specks, soft, softened } = dough.material.uniforms
  const material = new T.ShaderMaterial({
    uniforms: {
      crumb,
      crust,
      dark,
      glow,
      speck,
      specks,
      soft,
      softened,
      bite: { value: noBite },
      pinch: { value: 0 },
      filling: { value: filling },
      filled: { value: !!filling },
      contact: { value: null as T.Texture | null },
      overhead: { value: null as T.CanvasTexture | null },
      diameter: { value: 0 },
      paint: { value: null as T.Texture | null },
      relief: { value: null as T.Texture | null },
      painted: { value: false },
      offset: { value: new T.Vector2(face.from, low) },
      extent: { value: new T.Vector2(face.width, Math.max(0.001, face.high - low)) },
      shade: { value: 0 },
    },
    vertexShader: `
      ${biteGLSL}
      uniform vec2 offset;
      uniform float pinch;
      attribute float edge;
      uniform bool painted, filled;
      uniform sampler2D filling;
      uniform sampler2D relief;
      varying vec2 coord;
      varying vec3 world, outward, across, rise;
      varying float rim, depth;
      void main(){
        coord=uv;
        rim=edge;
        // Raised toasted lip tapering to zero at the outer shell.
        float lip=smoothstep(0.,.032,edge)*(1.-smoothstep(.04,.108,edge));
        depth=painted ? texture2D(relief,uv).r*smoothstep(.006,.065,edge) : 0.;
        vec3 p=position;
        // Keep the perimeter pinned. The torn crumb and crust swell
        // independently just inside the edge.
        vec2 mm=position.xy;
        float torn=sin(16.*mm.x+sin(mm.y*11.))*cos(17.*mm.y)+.48*sin(41.*mm.y+mm.x*27.);
        p.z+=smoothstep(0.,.042,edge)*(.004*torn+.005*sin(mm.x*5.+mm.y*4.));
        p.z+=.026*lip*(1.-depth)+.115*depth;
        if(filled) p.z-=.009*texture2D(filling,coord).a*smoothstep(.08,.15,edge)*(1.-depth);
        float gap=biteDistance(position.xy+offset);
        p.z*=smoothstep(.0,.068,gap);
        p.z-=pinch*smoothstep(.0,.135,position.y)*(1.-smoothstep(.0,.15,gap));
        world=(modelMatrix*vec4(p,1.)).xyz;
        outward=normalize(modelMatrix[2].xyz);
        across=normalize(modelMatrix[0].xyz);
        rise=normalize(modelMatrix[1].xyz);
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader: `
      ${biteGLSL}
      uniform vec3 crumb, crust, dark, glow, speck;
      uniform float specks, softened, shade;
      uniform bool painted, filled;
      uniform sampler2D filling;
      uniform vec2 offset, extent;
      uniform sampler2D overhead;
      uniform float diameter;
      uniform sampler2D soft, paint, relief, contact;
      varying vec2 coord;
      varying vec3 world, outward, across, rise;
      varying float rim, depth;
      float grain(vec2 p){
        vec2 i=floor(p), f=fract(p);
        f=f*f*(3.-2.*f);
        vec4 h=fract(sin(dot(i,vec2(7.13,53.91))+vec4(0.,7.13,53.91,61.04))*15731.1);
        return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);
      }
      void main(){
        vec2 p=offset+coord*extent;
        float gap=biteDistance(p);
        if(gap<0.)discard;
        float fleck=grain(p*81.);
        float d=rim+.021*(grain(p*22.)-.5)+.013*(fleck-.5);
        vec3 pores=mix(vec3(1.),texture2D(soft,p*.46).rgb/vec3(.855,.8185,.7263),softened);
        pores=mix(pores,vec3(dot(pores,vec3(.333))),.5*clamp((crumb.g-crumb.r*.9)*4.,0.,1.));
        vec3 c=crumb*vec3(1.,.964,.917)*pores;
        c=mix(c,speck,.8*specks*smoothstep(.79,.86,fleck));
        c*=mix(vec3(.84,.68,.47),vec3(1.),smoothstep(.035,.23,d));
        vec3 rind=mix(dark,crust,smoothstep(.008,.058,d))*(.75+.28*fleck+.15*grain(p*23.));
        c=mix(rind,c,smoothstep(.041,.078,d));
        if(filled){
          vec4 bit=texture2D(filling,coord+.004*vec2(fleck-.5,grain(31.*p)-.5));
          float alpha=bit.a*smoothstep(.07,.14,rim);
          c=mix(c,bit.rgb*(.83+.26*fleck+.11*grain(p*35.)),alpha);
        }
        vec3 sun=${sunGL};
        vec3 eye=isOrthographic ? vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z) : normalize(cameraPosition-world);
        // The geometric normal follows the raised lip and knife tracks.
        vec3 normal=normalize(cross(dFdx(world),dFdy(world)));
        // A broad window produces soft highlights on the curved paste.
        // Blend a filtered slope into the actual triangle normal so the
        // glint follows a stroke without outlining individual triangles.
        vec2 dx=vec2(.018,0.)/extent, dy=vec2(0.,.018)/extent;
        float wet=0., gloss=0., shadow=0.;
        if(painted){
          vec4 jam=texture2D(paint,coord);
          wet=smoothstep(.09,.55,jam.a)*smoothstep(.002,.024,rim)
            *smoothstep(.0,.032,gap+.019*(fleck-.5));
          vec2 field=texture2D(relief,coord).rg;
          gloss=field.g;
          vec2 slope=vec2(texture2D(relief,coord+dx).r-texture2D(relief,coord-dx).r,
                          texture2D(relief,coord+dy).r-texture2D(relief,coord-dy).r)*3.15;
          vec2 ripple=vec2(grain(p*32.),grain(p*28.+4.))-.5;
          slope+=mix(.15,.37,gloss)*ripple;
          vec2 textureSlope=vec2(texture2D(paint,coord+dx*.45).g-texture2D(paint,coord-dx*.45).g,
                                  texture2D(paint,coord+dy*.45).g-texture2D(paint,coord-dy*.45).g);
          slope+=textureSlope*.42*wet;
          vec3 knife=normalize(outward-across*slope.x-rise*slope.y);
          normal=normalize(mix(normal,knife,.76*wet));
          vec2 delta=vec2(dot(across,sun),dot(rise,sun))*.078/extent;
          shadow=max(0.,texture2D(relief,coord+delta).r-depth);
          shadow+=.24*max(0.,texture2D(relief,coord+delta*2.).r-depth);
          c=mix(c,jam.rgb*(1.02+.10*depth),wet);
        }
        float h=world.y-${well};
        float ao=(1.-.42*exp(-max(h,0.)*10.))*(1.-shade*(1.-smoothstep(.65,1.8,h)));
        float key=max(0.,dot(normal,sun));
        float light=.735+.077*normal.y+.24*key;
        c*=light*(1.-.42*shadow);
        float shine=max(0.,dot(normal,normalize(sun+eye)));
        c+=vec3(1.,.95,.86)*wet*(.055+.54*gloss)*(.32*pow(shine,12.)+.68*pow(shine,54.));
        if(painted) c*=1.-.66*texture2D(contact,coord).a;
        if(diameter>0.) c*=1.-.32*texture2D(overhead,.5+world.xz/diameter).a;
        gl_FragColor=vec4(c*glow*ao,1.);
      }`,
  })
  const mesh = new T.Mesh(grid, material)
  mesh.layers.enable(1)
  mesh.matrixAutoUpdate = false
  mesh.matrix.makeBasis(
    new T.Vector3(-nz, 0, nx),
    new T.Vector3(0, 1, 0),
    new T.Vector3(side * nx, 0, side * nz),
  )
  mesh.matrix.setPosition(nx * face.d - nz * face.from, low, nz * face.d + nx * face.from)
  function coat(on: Daub | null) {
    material.uniforms.contact.value = on?.shadows ?? null
    material.uniforms.paint.value = on?.texture ?? null
    material.uniforms.relief.value = on?.relief ?? null
    material.uniforms.painted.value = !!on
  }
  // Soft contact shadow of slices arranged above this particular face.
  function cover(outlines: [number, number][][], diameter: number) {
    const uniforms = material.uniforms
    uniforms.diameter.value = outlines.length ? diameter : 0
    if (!outlines.length) return
    const map = (uniforms.overhead.value ??= new T.CanvasTexture(document.createElement('canvas')))
    const paper = map.image as HTMLCanvasElement
    const n = 256
    if (paper.width !== n) {
      paper.width = paper.height = n
      map.flipY = false
      map.generateMipmaps = false
      map.minFilter = T.LinearFilter
    }
    const ink = paper.getContext('2d')!
    ink.clearRect(0, 0, n, n)
    ink.shadowBlur = 5
    ink.shadowOffsetX = 3
    ink.shadowOffsetY = 2
    ink.shadowColor = 'rgba(0,0,0,.92)'
    for (const poly of outlines) {
      ink.beginPath()
      for (const [x, z] of poly) ink.lineTo((0.5 + x / diameter) * n, (0.5 + z / diameter) * n)
      ink.closePath()
      ink.fill()
    }
    map.needsUpdate = true
  }
  return { mesh, coat, cover, fruit: fruitLayer(mesh, face, material.uniforms.shade) }
}
