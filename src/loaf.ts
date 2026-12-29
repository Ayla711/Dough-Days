import { slide, sunGL } from './room.ts'
import { biteGLSL, noBite } from './bites.ts'
import * as T from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { ImprovedNoise } from 'three/examples/jsm/math/ImprovedNoise.js'
import type { Colours } from './flavour.ts'
import { powders, maxCuts, cutPoints } from './topping.ts'
import { well } from './plate.ts'
const noise = new ImprovedNoise()
export const floor = 0.015
// Shared by both shaders: noise, and where the scored cuts are.
const field = `
      uniform float bake,sprung;
      uniform vec4 cuts[${maxCuts * cutPoints}];
      uniform float cutOn[${maxCuts}];
      uniform float cutBig[${maxCuts}];
      float hash(vec3 p){
        p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);
      }
      float n(vec3 p){
        vec3 i=floor(p), f=fract(p);f=f*f*(3.-2.*f);
        vec2 a=vec2(0.,1.);
        return mix(mix(mix(hash(i),hash(i+a.yxx),f.x),mix(hash(i+a.xyx),hash(i+a.yyx),f.x),f.y),
          mix(mix(hash(i+a.xxy),hash(i+a.yxy),f.x),mix(hash(i+a.xyy),hash(i+a.yyy),f.x),f.y),f.z);
      }
      // How far point p (surface normal up) is from the nearest scored cut,
      // in half-widths of the cut there: under 1 is inside it. A cut is
      // widest in the middle and tapers to its ends, bursts wide open as the
      // loaf bakes, and its edges wander a little. side says which bank of
      // the cut the point is on, along how far down the cut it is in dough
      // units, taper how wide the cut is there, 0 to 1, and big how
      // strongly this cut springs open.
      float score(vec3 p,vec3 up,out float side,out float along,out float taper,out float big){
        float q=9.;side=1.;along=0.;taper=0.;big=1.;
        float wide=smoothstep(.1,.95,sprung);
        for(int c=0;c<${maxCuts};c++){
          float len=cutOn[c];
          if(len<=0.)continue;
          // No two cuts tear alike: where this one opens widest, how
          // sharply its ends close, how far it gapes and how its edges and
          // its line wander are its own, fixed by where it starts.
          vec3 seed=cuts[c*${cutPoints}].xyz*7.3+float(c);
          float r1=hash(seed),r2=hash(seed+11.3),r3=hash(seed+23.7),r4=hash(seed+37.1);
          // The nearest stretch of the cut gives the distance; how far
          // along it we are is blended over the stretches around, so the
          // outline and the crumb don't step where the cut bends.
          float best=9.,bs=1.,sum=0.,tsum=0.;
          for(int i=0;i<${cutPoints - 1};i++){
            vec4 a=cuts[c*${cutPoints}+i],b=cuts[c*${cutPoints}+i+1];
            vec3 pa=p-a.xyz,ba=b.xyz-a.xyz;
            float h=clamp(dot(pa,ba)/max(dot(ba,ba),1e-6),0.,1.);
            vec3 d=pa-ba*h;
            float dd=dot(d,d),e=1./(dd*dd+2e-5);
            sum+=e;tsum+=e*mix(a.w,b.w,h);
            if(dd<best){best=dd;bs=dot(cross(ba,up),d)<0.?1.:-1.;}
          }
          float t=tsum/sum;
          float u=t*len+float(c)*3.7;
          float tp=pow(max(0.,sin(3.1416*pow(t,mix(.72,1.4,r1)))),mix(.6,1.05,r2));
          // One bank bulges where the other holds, so the opening strays
          // from the line the blade drew.
          float stray=bs*.42*(n(vec3(u*1.3,r3*20.,7.))-.5);
          float wob=1.+wide*(stray+.42*(n(vec3(u*1.9,bs*3.+5.,r3*9.))-.5)+.3*(n(vec3(u*4.,2.+bs,1.))-.5)+.16*(n(vec3(u*13.,2.,4.+bs))-.5));
          float w=mix(.026,.185*cutBig[c]*mix(.8,1.22,r4),wide)*(.2+.8*tp)*wob*mix(.4,1.,smoothstep(0.,.1,min(t,1.-t)));
          float qq=sqrt(best)/w;
          if(qq<q){q=qq;side=bs;along=u;taper=tp;big=cutBig[c];}
        }
        return q;
      }
      // Oven spring: how far the surface lifts around an opened cut. The
      // dough on both banks swells, the ear bank most; between them the
      // fresh crumb domes up from under the ear.
      float spring(float q,float cv,float taper){
        float open=smoothstep(.1,.95,sprung);
        float o=max(q-1.,0.);
        float banks=.075*exp(-o*o/1.1)+.04*smoothstep(0.,.6,cv)*exp(-o*o/.2);
        float crumb=mix(.075,.06,cv*.5+.5)+.07*(1.-cv*cv);
        return open*taper*mix(crumb,banks,smoothstep(.9,1.,q));
      }`
export function buildLoaf() {
  const raw = new T.IcosahedronGeometry(1, 37)
  raw.deleteAttribute('uv')
  raw.deleteAttribute('normal')
  const geo = mergeVertices(raw)
  const pos = geo.getAttribute('position') as T.BufferAttribute
  const unit = pos.array.slice() as Float32Array
  const seasoning = new T.BufferAttribute(new Float32Array(pos.count * 2), 2)
  geo.setAttribute('seasoning', seasoning)
  // seasoning.x is how much powder lies on each point and seasoning.y how
  // much glaze; `tone` is the colour of that powder.
  const tone = new T.BufferAttribute(new Float32Array(pos.count * 3), 3)
  geo.setAttribute('tone', tone)
  // Where each point was when the dough began to be stretched into a sheet,
  // so its flour and marbling stretch with it instead of sliding over it.
  const home = new T.BufferAttribute(new Float32Array(pos.count * 3), 3)
  geo.setAttribute('home', home)
  // How much of the sheet's thickness each point has: 1 across it, falling
  // to 0 round its rim, where the dough rolls over to the table.
  const lip = new T.BufferAttribute(new Float32Array(pos.count).fill(1), 1)
  geo.setAttribute('lip', lip)
  // Where each point lay on the flat sheet when folding began (x, z), and
  // whether it is on the sheet's top face: the paste spread there goes
  // with the dough as it is folded.
  // (`flat` is a reserved word in the shader language.)
  const laid = new T.BufferAttribute(new Float32Array(pos.count * 3), 3)
  geo.setAttribute('laid', laid)
  const material = new T.ShaderMaterial({
    uniforms: {
      bake: { value: 0 },
      bite: { value: noBite },
      biteBounds: { value: new T.Vector2() },
      onPlate: { value: false },
      // How far the oven has sprung the scored cuts open. Under a lid
      // that happens before the crust takes colour, so it is apart from
      // bake.
      sprung: { value: 0 },
      // How deep the dough stands in a pot: the height of the pot's rim
      // above the dough's base, in the dough's own units. 0 is no pot.
      sunk: { value: 0 },
      // The way to the camera from the dough: main.ts keeps it.
      gaze: { value: new T.Vector3(0, 0.515, 0.857) },
      // How dark that shade is at its deepest, 0 to 1.
      shade: { value: 1 },
      // Set while the dough lies in a proofing basket: half the width and
      // half the depth of the basket's opening, the height of its rim and
      // how square its ends are (2 is an ellipse). The wall toward the
      // window keeps the light off the dough below it, and it is dim down
      // between dough and wall.
      nook: { value: new T.Vector4() },
      // A rolling pin lying on the dough: its shadow seen from above, the
      // table point under its middle, how high its underside is, how dark.
      pinShade: { value: null },
      pinAt: { value: new T.Vector4() },
      pinAxis: { value: new T.Vector2(1, 0) },
      // Set once the dough has been turned out of its basket: half the
      // loaf's width and depth, its height, and how much flour (0 to 1)
      // the basket's coiled cane left on it, in rings from its crown.
      coil: { value: new T.Vector4() },
      // The light where the dough is shown, as a tint over everything: a
      // close-up in the dark oven is dimmer and warmer than the kitchen.
      glow: { value: new T.Vector3(1, 1, 1) },
      fire: { value: 0 },
      // Dough colours, set from flavour.ts by tint()
      raw: { value: new T.Vector3(1.076, 0.9, 0.706) },
      crust: { value: new T.Vector3(1.01, 0.61, 0.21) },
      dark: { value: new T.Vector3(0.66, 0.241, 0.059) },
      inside: { value: new T.Vector3(1.037, 0.788, 0.492) },
      crumb: { value: new T.Vector3(1, 0.93, 0.8) },
      speck: { value: new T.Vector3() },
      specks: { value: 0 },
      // A photo of real crust, wrapped round the baked loaf; main.ts loads it.
      skin: { value: null as T.Texture | null },
      skinned: { value: 0 },
      // A photo of a real opened cut, ear at the top; main.ts loads it.
      bloom: { value: null as T.Texture | null },
      bloomed: { value: 0 },
      // A cut bake (slice.ts). Every piece is one drawing of the same
      // dough, kept between two upright planes that share the normal in
      // slab.xyz; main.ts sets these just before each piece is drawn.
      // The shell keeps the slab between the lower and upper cut.
      // The two cut surfaces are separate displaced meshes.
      slab: { value: new T.Vector4(1, 0, 0, 0) },
      keep: { value: 0 },
      bounds: { value: new T.Vector2(-1000, 1000) },
      eye: { value: new T.Vector3(0, -1, 0) },
      foot: { value: new T.Vector3(0, -1, 0) },
      localEye: { value: new T.Vector3() },
      // A photo of real crumb for the cut face; main.ts loads it.
      soft: { value: null as T.Texture | null },
      softened: { value: 0 },
      // Nothing of the dough shows below this height (in its own space):
      // on the plate, the bake's rounded underside is hidden in the well.
      under: { value: -9 },
      // How far the seated bake overhangs its own foot, beyond what a
      // plain loaf does: 0 to .5.
      overhang: { value: 0 },
      // How high up its side the dough is shaded by the table it stands on:
      // less for a flat sheet than for a ball.
      band: { value: 0.58 },
      // Set while the dough is a sheet being stretched: thinner than y the
      // table shows through it, thinner than x it is torn. 0 otherwise.
      wear: { value: new T.Vector2() },
      // A paste spread on the sheet (filling.ts): `smear` is where it lies,
      // drawn from above over the whole table, `smearArt` a photo of the
      // paste, `fenceMap` how far inside the sheet's edge each spot is (.5 at
      // the margin the paste keeps clear). `smearLook` is on (0 or 1), gloss,
      // how much dough shows through thin paste, and how dark its rim is;
      // `fenceShow` draws the margin as a dashed line.
      smear: { value: null as T.Texture | null },
      smearArt: { value: null as T.Texture | null },
      fenceMap: { value: null as T.Texture | null },
      smearLook: { value: new T.Vector4() },
      // How many times finer the paste's photo is laid, and how much light
      // a clear paste holds within.
      smearTone: { value: new T.Vector2(1, 0) },
      fenceShow: { value: 0 },
      // `inked`: the dough itself is drawn by the kitchen, in the scene's
      // own dough and ink line, on a picture under this one. This shader
      // then draws only what lies on the dough (paste, powder, glaze, a
      // scored slit, the shade things throw on it) and leaves the rest
      // clear. `wash` is how strongly a flavour's colour is laid over it.
      inked: { value: 0 },
      wash: { value: 0 },
      // While the sheet is folded and rolled (folding.ts) the paste stays
      // where it was put: with `smearFlat` on, it is looked up by the `laid`
      // attribute (where each point lay on the flat sheet, and whether it is
      // on the sheet's top face) rather than by where the point is now.
      smearFlat: { value: 0 },
      // The two thirds as they fold over: the lines they fold on (x), and
      // how far each has turned, in radians; `flapReach` is how long they
      // are. What lies under a flap is in its shade.
      flaps: { value: new T.Vector4() },
      flapReach: { value: 0 },
      // How much of each third's length its bend takes up, per radian turned.
      flapBend: { value: new T.Vector2() },
      // The glaze brushed on (one kind per loaf), from topping.ts
      glazeTint: { value: new T.Vector3(1.1, 0.76, 0.28) },
      glazeDeepen: { value: 0 },
      glazeGloss: { value: 0.3 },
      // Scored cuts: each is cutPoints points in the dough's own space, with
      // how far along the cut the point is in w. cutOn holds each cut's length, 0 for none.
      cuts: { value: Array.from({ length: maxCuts * cutPoints }, () => new T.Vector4()) },
      cutOn: { value: new Array<number>(maxCuts).fill(0) },
      // How strongly each cut springs open: most on the crown of the loaf.
      cutBig: { value: new Array<number>(maxCuts).fill(1) },
    },
    vertexShader: `
    uniform sampler2D smear,fenceMap;
    uniform vec4 smearLook;
    uniform float smearFlat;
    uniform vec2 bounds;
    uniform vec4 slab;
    uniform float keep;
    attribute vec2 seasoning;
    attribute vec3 tone;
    attribute vec3 home;
    attribute float lip;
    varying float inner;
    varying vec2 coat;
    varying vec3 powder;
    attribute vec3 laid;
    varying vec3 N,P,O,M,W,F,surface;
    ${field}
    void main(){
      N=normalize(mat3(modelMatrix)*normal);
      O=normal;
      P=position;
      M=home;
      W=(modelMatrix*vec4(position,1.)).xyz;
      F=laid;
      inner=lip;
      coat=seasoning;
      powder=tone;
      // The dough really swells round an opened cut; the colours are still
      // worked out from where each point was (P).
      float side,along,taper,big;
      float q=score(position,normalize(normal),side,along,taper,big);
      vec3 lifted=position+normalize(normal)*spring(q,side*min(q,3.),taper)*big;
      // Clip the scored crust where it actually renders. Its material
      // coordinates P predate the oven spring and can cross the next slice.
      // Keep the knife edge registered with the CPU intersection contour.
      if(keep>.5){
        float d=dot(position,slab.xyz);
        lifted=mix(position,lifted,smoothstep(.12,.25,min(d-bounds.x,bounds.y-d)));
      }
      // Use the rest coordinates for sampling so the filling stays attached
      // as the sheet lifts. Only its upper face carries paste.
      if(smearLook.x>.5){
        vec2 at=(mix(W.xz,laid.xy,smearFlat)+vec2(3.4,2.6))/vec2(6.8,5.2);
        float up=mix(smoothstep(.25,.65,N.y),laid.z,smearFlat);
        float depth=.115*texture2D(smear,at).r*smoothstep(.45,.6,texture2D(fenceMap,at).r);
        lifted+=normalize(normal)*depth*up;
      }
      surface=lifted;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(lifted,1.);
    }`,
    fragmentShader: `
      uniform mat4 modelMatrix;
      uniform float fire,specks;
      uniform bool onPlate;
      ${biteGLSL}
      uniform vec2 biteBounds;
      ${field}
      uniform vec3 raw,crust,dark,inside,speck;
      uniform sampler2D skin;
      uniform float skinned;
      uniform sampler2D bloom;
      uniform float bloomed;
      uniform float under,overhang,sunk,shade,band;
      uniform vec3 gaze;
      uniform vec4 nook;
      uniform sampler2D pinShade;
      uniform vec4 pinAt;
      uniform vec2 pinAxis;
      uniform vec4 coil;
      uniform vec3 glow;
      uniform vec2 wear;
      uniform vec4 slab;
      uniform float keep;
      uniform mat4 projectionMatrix;
      uniform vec3 localEye;
      uniform vec3 eye,foot;
      uniform vec2 bounds;
      varying vec3 N,P,O,M,W,F,surface;
      uniform float smearFlat,flapReach;
      uniform vec2 flapBend;
      uniform vec4 flaps;
      uniform sampler2D smear,smearArt,fenceMap;
      uniform vec4 smearLook;
      uniform vec2 smearTone;
      uniform float fenceShow;
      uniform float inked,wash;
      varying float inner;
      // The crust photo seen from three sides and blended by which way the
      // surface faces, so it wraps any shape without stretching.
      vec3 wrap(vec3 p){
        vec3 w=pow(abs(normalize(O)),vec3(4.));w/=w.x+w.y+w.z;
        return texture2D(skin,p.zy).rgb*w.x+texture2D(skin,p.xz).rgb*w.y+texture2D(skin,p.xy).rgb*w.z;
      }
      varying vec2 coat;
      varying vec3 powder;
      uniform vec3 glazeTint;
      uniform float glazeDeepen,glazeGloss;
      // How surely the flat sheet reached the table point p: its outline,
      // from the fence map, softened over a few taps.
      float sheetAt(vec2 p){
        vec2 at=(p+vec2(3.4,2.6))/vec2(6.8,5.2),o=vec2(.09/6.8,.09/5.2);
        float r=texture2D(fenceMap,at).r*2.+texture2D(fenceMap,at+o).r+texture2D(fenceMap,at-o).r+texture2D(fenceMap,at+o*vec2(1.,-1.)).r+texture2D(fenceMap,at+o*vec2(-1.,1.)).r;
        return smoothstep(.03,.42,r/6.);
      }
      float bench(vec3 p, float low){
        float u=dot(p.xz,vec2(-slab.z,slab.x));
        float d=dot(p,slab.xyz);
        float edge=min(d-bounds.x,bounds.y-d);
        return low+.008+.009*sin(6.*u)+.004*sin(19.*u+1.)+.024*(1.-smoothstep(0.,.065,edge));
      }
      void main(){
        gl_FragDepth=gl_FragCoord.z;
        float low=max(under,0.);
        if(keep==0.){if(P.y<under)discard;}
        else{
          // A piece of a cut bake: what lies beyond its two planes is gone.
          float along=dot(slab.xyz,surface);
          // Cover the subpixel seam between the shell and the grid.
          vec2 ends=bounds+vec2(-.005,.005);
          if(surface.y<bench(surface,low)){
            // Seen from below (a slice leaning back shows its foot):
            // Follow the ray to the gently curved bench crust.
            vec3 ray=isOrthographic ? eye : normalize(surface-localEye);
            if(ray.y<1e-4)discard;
            vec3 Y=surface;
            for(int i=0;i<5;i++) Y+=ray*((bench(Y,low)-Y.y)/ray.y);
            float by=dot(slab.xyz,Y);
            float gap=biteDistance(vec2(dot(Y.xz,vec2(-slab.z,slab.x)),Y.y));
            if(bite[0].x!=0.) gap+=crustOffset((by-biteBounds.x)/(biteBounds.y-biteBounds.x));
            if(gap<0.)discard;
            if(by<ends.x||by>ends.y)discard;
            vec4 hit=projectionMatrix*viewMatrix*modelMatrix*vec4(Y,1.);
            gl_FragDepth=.5+.5*hit.z/hit.w;
            // The toasted foot becomes the front wall when laid flat.
            vec3 grain=texture2D(skin,Y.xz*.62).rgb/vec3(.682,.43,.212);
            float fleck=n(Y*104.);
            float bakeMark=.75+.23*n(Y*8.)+.14*fleck;
            vec3 c=mix(crust,dark,.56)*bakeMark*mix(vec3(1.),grain,skinned*.73);
            c=mix(c,vec3(.93,.84,.69),.17*smoothstep(.57,.84,n(Y*5.+3.)*.7+fleck*.3));
            float h=(modelMatrix*vec4(Y,1.)).y-${well};
            vec3 lamp=${sunGL};
            float relief=dot(grain,vec3(.003))+.001*fleck;
            vec3 realNormal=normalize(cross(dFdx((modelMatrix*vec4(Y,1.)).xyz),dFdy((modelMatrix*vec4(Y,1.)).xyz)));
            vec3 bump=normalize(mix(foot,realNormal,.76)-vec3(dFdx(relief),dFdy(relief)*.86,-dFdy(relief)*.5)/
              max(.001,length(dFdx(Y))));
            float rim=min(by-bounds.x,bounds.y-by);
            float light=.8+.32*dot(bump,lamp);
            light*=.86+.14*smoothstep(.0,.084,rim);
            // Small flakes expose the lighter inside along the broken crust.
            c=mix(c,vec3(.94,.716,.43),.8*(1.-smoothstep(.0,.022,gap+.023*(fleck-.5))));
            c*=light;
            if(onPlate) c*=vec3(1.06,1.035,1.)*(1.-.26*exp(-max(h,0.)*14.));
            else c*=1.-.57*exp(-max(h,0.)*10.);
            gl_FragColor=vec4(c*glow,1.);
            return;
          }
          if(biteDistance(vec2(dot(surface.xz,vec2(-slab.z,slab.x)),surface.y))<0.)discard;
          if(along<ends.x||along>ends.y)discard;
        }
        // A sheet pulled too thin: sheer first, then a ragged hole.
        float thick=P.y-${floor};
        float facing=smoothstep(.35,.8,normalize(O).y);
        float sheet=step(1e-4,wear.y);
        // The look of a sheet's surface belongs to the dough, not the table.
        vec3 Q=mix(P,M,sheet);
        // The rim is thin because it is the rim, not because it was pulled.
        float within=smoothstep(.55,.97,inner);
        float sheerness=sheet*facing*within*(1.-smoothstep(wear.x,max(wear.y,1e-3),thick));
        // A hole opens only where the dough is torn right through, which is
        // where the survey counts one. Its edge is ragged and thins away
        // rather than ending sharp. The hole is still drawn (clear, see the
        // end) and not discarded: the table's shadow patch lies under the
        // dough, and left to show it would fill the hole with the dark shade
        // the sheet throws instead of the lit table.
        float rip=wear.x*(.5+.5*n(Q*11.));
        float gap=sheet*step(.5,facing*within)*(1.-smoothstep(rip*.72,rip,thick));
        float grain=n(Q*115.);
        float crumbs=n(Q*58.);
        float pores=n(Q*24.);
        float coarse=n(Q*6.);
        float pattern=n(Q*2.7)*.5+coarse*.3+pores*.2;
        float textureH=(crumbs-.5)*.001+(pores-.5)*.002+max(0.,pores-.65)*-.010+(coarse-.5)*.012;
        // A sheet shows the soft marks of the hands that pressed it.
        float marks=sheet*((n(Q*2.3+9.)-.5)*.045+(n(Q*5.1+31.)-.5)*.014);
        // Crust detail relative to the photo's average colour: blisters,
        // crackle and flour, in whatever colour the flavour bakes to.
        float baked=skinned*smoothstep(.25,.9,bake);
        vec3 detail=mix(vec3(1.),wrap(P*.56)/vec3(.682,.43,.212),baked);
        // Mottling on a green crust reads as mould, so greener doughs get a
        // calmer, cleaner skin.
        detail=mix(detail,vec3(1.),.55*clamp((crust.g-crust.r*.7)*4.,0.,1.));
        float relief=dot(detail,vec3(.33));
        textureH=mix(textureH,(coarse-.5)*.012+(relief-1.)*.005,baked);
        // A raw cut is a plain groove. In the oven it tears open: one
        // bank lifts into a crisp ear that overhangs the cut, the other
        // slopes down gently, and the dough between stretches into fine
        // strands running from bank to bank.
        float bank,along,taper,big;
        float q=score(P,normalize(O),bank,along,taper,big);
        float cv=bank*min(q,3.);
        float open=smoothstep(.1,.95,sprung);
        // Where the photo of a real opened cut shows: from just past the
        // ear on one bank to the foot of the slope on the other.
        float torn=open*smoothstep(-1.08,-.82,cv)*(1.-smoothstep(1.1,1.28,cv));
        textureH+=-.014*(1.-open)*(1.-smoothstep(0.,1.05,q));
        vec3 normal=normalize(N);
        vec3 u=dFdx(P),v=dFdy(P);
        vec3 grad=vec3(dFdx(textureH)/max(.0001,length(u)),dFdy(textureH)/max(.0001,length(v)),0.);
        normal=normalize(normal-vec3(grad.x,grad.y*.86,-grad.y*.5));
        vec3 sun=${sunGL};
        float key=dot(normal,sun);
        float hemi=normal.y*.5+.5;
        float side=dot(normal,normalize(vec3(1.,.42,.38)));
        float lit=.535+.29*hemi+.105*side+.196*smoothstep(-.18,.78,key);
        // A flat sheet lies square to the room, so it takes the window's
        // low light across it: every rise and dip in it shows, and it is
        // not as bright as the crown of a ball.
        // Only its broad shape is lit this way; its fine grain would glitter.
        vec3 broad=normalize(normalize(N)-vec3(dFdx(marks)/max(.0001,length(u)),dFdy(marks)/max(.0001,length(v))*.86,-dFdy(marks)/max(.0001,length(v))*.5));
        lit+=sheet*(.62*clamp(dot(broad,vec3(.45,0.,-.8)),-.2,.3)-.11*smoothstep(.6,1.,broad.y));
        // The exposed curve picks up both the window light and the sheet
        // light. Roll off their sum before it clips to a white stripe.
        float highlight=max(0.,lit-.79);
        lit-=sheet*highlight*highlight/(.22+highlight);
        // Darker toward whatever the dough stands on. On the counter that
        // is deep; seated in its pale plate, which throws light back up, the
        // shade is slight and the side away from the window is lifted too.
        // A cap that overhangs, like a muffin's, keeps its stem in deep shade.
        float seated=step(-1.,under),capped=clamp(overhang*3.6,0.,1.);
        lit+=seated*.09*(1.-smoothstep(-.18,.78,key));
        float ao=smoothstep(-.045,mix(band,mix(.34,.58,capped),seated),P.y-max(under,0.));
        if(keep>.5){
          ao=1.-exp(-max(0.,W.y-${well})*8.);
          lit-=.09*(1.-smoothstep(-.18,.78,key));
          lit*=onPlate ? .9+.14*ao : .78+.22*ao;
        }
        // The crown, nearest the heat, toasts deepest; the colour pales
        // gently down the sides.
        // How far up the bake a point is, 0 at the foot to 1 on top, judged
        // from which way it faces: on a loaf wider than tall the surface
        // turns upward quickly, so the facing is unwound into a height
        // that climbs evenly, and the colour changes all the way up.
        float up=clamp(normalize(keep>.5?O:N).y,0.,1.);
        float crown=up/sqrt(2.4*(1.-up*up)+up*up);
        float toast=bake*(.69+.29*(pattern-.5)+.33*crown+.07*grain);
        // Glazes brown the crust further; the crumb showing in an opened cut
        // stays paler than the crust and its lip catches more heat.
        toast+=bake*coat.y*glazeDeepen;
        vec3 base=mix(raw,crust,smoothstep(.03,.82,toast));
        base=mix(base,dark,smoothstep(.75,1.24,toast));
        // A green crust deepens without turning warm, or it would go olive.
        vec3 deep=mix(vec3(.88,.8,.72),vec3(.87,.87,.8),clamp((crust.g-crust.r*.7)*4.,0.,1.));
        base*=mix(vec3(1.),mix(vec3(1.07,1.08,1.1),deep,crown),smoothstep(.3,1.,bake));
        // Darker crust detail deepens the colour. Lighter detail is flour
        // and blister tops: on greenish doughs those would turn minty, so
        // there they lean to a warm cream instead of a brighter green.
        float green=clamp((base.g-base.r*.7)*4.,0.,1.);
        vec3 lift=max(detail-1.,0.);
        base*=mix(vec3(1.),min(detail,vec3(1.)),.85);
        base+=mix(.85,.6,green)*lift*mix(base,vec3(.86,.74,.52)*dot(lift,vec3(.33))/max(lift,vec3(.001)),green);
        float seed=n(Q*vec3(64.,71.,66.)+17.);
        base=mix(base,speck,specks*smoothstep(.79,.86,seed));
        // Raw dough: uneven mixing shows as soft lighter and deeper patches,
        // and bench flour clings in a thin haze on the upward faces.
        float raw01=1.-smoothstep(0.,.35,bake);
        float marble=n(Q*vec3(3.3,5.1,3.7)+41.)*.6+n(Q*9.+7.)*.4;
        base*=1.+raw01*(marble-.5)*.09;
        float haze=smoothstep(.42,.78,n(Q*4.3+23.)*.55+n(Q*15.+3.)*.45);
        base=mix(base,vec3(1.09,1.04,.95),raw01*haze*(.04+.1*max(0.,normal.y)));
        // What lay on the floured table comes up dusted with it when a third
        // is folded over: patchy flour, and the fine pocks of the table side.
        float belly=smearFlat*(1.-F.z)*raw01;
        float dusted=smoothstep(.28,.72,n(Q*3.1+9.)*.5+n(Q*11.+2.)*.3+n(Q*37.)*.2);
        base=mix(base,vec3(1.1,1.06,.98),belly*(.1+.42*dusted));
        base*=1.-belly*.07*smoothstep(.62,.8,n(Q*52.+5.))*(1.-dusted);
        base=mix(base,glazeTint,coat.y*.55*(1.-bake));
        // A raw cut is a thin moist slit.
        base*=1.-.42*(1.-smoothstep(0.,.95,q))*raw01;
        // Opened in the oven, the cut is a photo of a real one laid along
        // it: dark ear, torn strands, slope back up to the crust. The photo
        // is taken relative to its own average, so it takes the colour this
        // dough shows inside a cut.
        vec3 tear=mix(vec3(1.),min(pow(texture2D(bloom,vec2(along*.55/big,(1.3-cv)/2.5)).rgb/vec3(.825,.625,.345),vec3(1.4)),vec3(1.14,1.2,1.35)),bloomed);
        // The shade under the ear stays soft: a warm dip, never a dark gash.
        tear=max(tear,vec3(.62,.56,.5));
        base=mix(base,inside*tear,torn);
        // The lifted ear: a crisp dark edge, the cut in its shade just
        // beneath, and light on the crown of the crumb.
        float lee=smoothstep(.45,.97,cv)*(1.-smoothstep(1.02,1.12,cv));
        base*=1.-open*(.27*lee-.1*exp(-(cv+.15)*(cv+.15)/.2)*step(q,1.));
        base=mix(base,dark*.95,.6*open*exp(-(cv-1.1)*(cv-1.1)/.008));
        // Powder: dark ones lie in specks and bake a shade darker, flour and
        // sugar lie in a soft even coat and stay white. A cut that opened in
        // the oven shows fresh dough, so no powder is left inside it.
        float speck=smoothstep(.43,.7,grain*.68+crumbs*.32);
        // A proofing basket leaves its flour on the loaf: one band for each
        // turn of its cane, winding out from the crown, broken where the
        // dough didn't touch, and thinning out down the sides.
        float floured=coat.x;
        vec3 powdered=powder;
        if(coil.w>0.){
          float around=atan(P.z/coil.y,P.x/coil.x)/6.2832;
          float down=atan(length(P.xz/coil.xy),max(P.y,0.)/coil.z)/1.5708;
          float turn=fract(down*10.5+around+.11*(n(P*7.)-.5));
          float band_=smoothstep(.1,.3,turn)*(1.-smoothstep(.62,.86,turn));
          float left=coil.w*mix(1.,.8,bake)*smoothstep(.12,.42,P.y/coil.z)*(.16+.54*band_*(.4+.6*smoothstep(.15,.7,.6*n(P*4.5+3.)+.4*n(P*13.))));
          powdered=mix(powder,vec3(1.07,1.03,.96),left/(left+coat.x+1e-4));
          floured=max(coat.x,left);
        }
        float dust=smoothstep(.06,.75,floured);
        float pale=smoothstep(.6,.95,dot(powdered,vec3(.333)));
        float veil=.74+.26*smoothstep(.3,.7,crumbs*.6+pores*.4);
        // A floured crust crackles as it bakes: the flour thins where the
        // crust photo is darkest.
        veil*=mix(1.,.68+.32*smoothstep(.72,1.02,relief),baked);
        float cover=dust*mix(.25+.72*speck,veil,pale);
        cover*=1.-torn;
        vec3 dustc=powdered*mix(vec3(1.-.22*bake),mix(vec3(1.),vec3(1.,.965,.9),bake),pale);
        base=mix(base,dustc*(.95+.1*crumbs),cover);
        vec3 c=base*vec3(lit,lit*.99,lit*.96);
        c+=vec3(.032,.026,.012)*(pattern-.5)*3.;
        c+=vec3(.055,.063,.064)*(grain-.5)+.032*(crumbs-.5);
        c-=smoothstep(.745,.94,pores)*mix(.045,.095,bake)*(1.-baked);
        c+=vec3(.014,.068,.105)*smoothstep(.18,.88,key);
        c+=vec3(.9,.69,.42)*(.04+coat.y*glazeGloss*(1.-.7*cover)+.08*bake*(1.-cover))*(1.-.9*torn)*pow(max(0.,dot(normal,normalize(vec3(.51,1.,.21)))),18.);
        c+=vec3(.06,.055,.045)*raw01*pow(max(0.,dot(normal,normalize(vec3(.51,1.,.21)))),5.);
        // The low edge of a sheet catches light thrown back up by the table.
        c*=mix(mix(mix(vec3(.48,.32,.20),vec3(.66,.5,.36),sheet),vec3(.8,.7,.6),seated*(1.-capped)),vec3(1.),ao);
        // A paste spread on the sheet. It is a photo of the real thing, as
        // thick as the spoon left it: its edge wanders, the side of it that
        // faces the window catches light and the far side is in its own
        // shade, with a little shadow on the dough beside it.
        // What lies on the dough, and how much light is kept off it.
        float mark=max(max(cover,coat.y*(1.-bake)),(1.-smoothstep(0.,.95,q))*raw01),dim=1.;
        if(smearLook.x+fenceShow>0.){
          vec2 spot=mix(W.xz,F.xy,smearFlat);
          vec2 at=(spot+vec2(3.4,2.6))/vec2(6.8,5.2);
          float room=texture2D(fenceMap,at).r,up=mix(step(.3,normal.y),F.z,smearFlat);
          if(smearLook.x>0.){
            vec2 px=1./vec2(textureSize(smear,0));
            float t=texture2D(smear,at).r;
            vec2 rise=vec2(texture2D(smear,at+vec2(px.x,0.)).r-texture2D(smear,at-vec2(px.x,0.)).r,
                           texture2D(smear,at+vec2(0.,px.y)).r-texture2D(smear,at-vec2(0.,px.y)).r);
            float ragged=n(vec3(spot*18.,0.))-.5;
            float on=smoothstep(.055,.15,t+.095*ragged)*smoothstep(.44,.56,room)*up;
            float thick=smoothstep(.12,.55,t);
            vec3 photo=texture2D(smearArt,spot*.19*smearTone.x+.5).rgb*vec3(1.05,1.,.93);
            float pulp=dot(photo,vec3(.5,.35,.15))+.18*ragged;
            // Broad, wet reflections on spoon ridges, fine glints on the pulp.
            vec2 grain=vec2(dFdx(pulp),-dFdy(pulp));
            vec2 slope=rise*(.115/.04)+clamp(grain*1.25,vec2(-.27),vec2(.27));
            vec3 wet=normalize(normal-vec3(slope.x,0.,slope.y));
            vec3 eye=gaze;
            float gleam=max(0.,dot(wet,normalize(eye+sun)));
            float gloss=smearLook.y*(.3+.7*thick);
            photo=mix(photo,pow(photo,vec3(.86))*1.06,smearTone.y);
            // Paste darkens where the spoon has pushed a bead up.
            float bank=smoothstep(.38,.69,t);
            vec3 paste=photo*(.58+.57*max(dot(wet,sun),0.)+.20*smearTone.y*(1.-thick));
            paste*=1.-.18*bank*smearTone.y;
            paste=mix(paste,c*photo*1.55,smearLook.z*(1.-thick));
            paste+=vec3(1.,.94,.84)*gloss*(.19*pow(gleam,16.)+.66*pow(gleam,80.));
            paste*=1.-smearLook.w*(1.-thick)*smoothstep(.0,.7,-dot(wet,sun));
            // The lip casts a short, soft shadow towards the viewer.
            vec2 offset=vec2(1.7,1.15)*px;
            float near=texture2D(smear,at-offset).r;
            float far=texture2D(smear,at-2.*offset).r;
            float contact=.32*smoothstep(.02,.48,near)+.16*smoothstep(.08,.54,far);
            c*=1.-contact*up*smoothstep(.38,.54,room);
            paste*=1.-.23*smoothstep(.05,.29,near-t);
            c=mix(c,paste,on);
            mark=max(mark,on);
            dim*=1.-contact*up*smoothstep(.38,.54,room)*(1.-on);
          }
          // (Folded, the paste keeps the light it had lying flat.)
          // The margin to keep clear, as faint dashes.
          float dash=step(.5,fract(atan(spot.y,spot.x*.8)*9.));
          c*=1.-.1*fenceShow*up*dash*(1.-smoothstep(.03,.06,abs(room-.5)));
        }
        // A third of the sheet folding over shades what it comes down on:
        // deep where the two are about to touch, slight while it is high.
        if(flapReach>0.){
          float over=0.;
          // The window is behind and to the left, so shade falls to the
          // right and forward of whatever throws it. For a point of the
          // sheet, the point of the folding third that stands between it
          // and the window is found, and whether the sheet reaches that far
          // (the fence map knows the sheet's outline).
          float den=.4*sin(flaps.z)-cos(flaps.z);
          if(den>.05&&F.x>=flaps.x-.001&&F.x<=flaps.y+.001){
            float e=F.x-flaps.x,d=e/den,h=d*sin(flaps.z);
            // Only the sheet's top face lies under it.
            over=max(over,sheetAt(vec2(flaps.x-d-flapBend.x*flaps.z+.13,F.y-.8*h))*F.z*(.12+.42*exp(-2.4*h)));
          }
          den=-.4*sin(flaps.w)-cos(flaps.w);
          if(den>.05&&F.x<=flaps.y+.001){
            // Under it are the back of the left third, which lies folded
            // over the middle, and what is left of the middle's top.
            float e=flaps.y-(F.x<flaps.x?2.*flaps.x-F.x-flapBend.x*flaps.z:F.x),d=e/den,h=d*sin(flaps.w);
            over=max(over,sheetAt(vec2(flaps.y+d+flapBend.y*flaps.w-.13,F.y-.8*h))*step(0.,e)*(F.x<flaps.x?1.-F.z:F.z)*(.12+.42*exp(-2.4*h)));
          }
          // The inside of a fold is closed in as its third comes down.
          over=max(over,F.z*.54*(step(F.x,flaps.x)*smoothstep(1.7,3.,flaps.z)+step(flaps.y,F.x)*smoothstep(1.7,3.,flaps.w)));
          c*=1.-over*smoothstep(-.2,.3,normal.y)*vec3(.8,.9,1.);
          dim*=1.-.9*over*smoothstep(-.2,.3,normal.y);
        }
        // Down in a pot its walls keep the light off the dough's sides.
        c*=mix(vec3(1.),mix(mix(vec3(1.),vec3(.44,.34,.27),shade),vec3(1.),smoothstep(-.25*sunk,1.05*sunk,P.y)),step(.001,sunk));
        // In a basket the wall toward the window shades the dough: a point
        // is lit if the light, coming down from behind and to the left,
        // clears the rim on its way to it.
        if(nook.z>0.){
          float below=max(0.,nook.z-W.y);
          vec2 through=abs((W.xz+vec2(-.55,-1.1)*below)/nook.xy),here=abs(W.xz/nook.xy);
          float lost=smoothstep(.62,1.12,pow(pow(through.x,nook.w)+pow(through.y,nook.w),1./nook.w));
          float close=smoothstep(.6,1.,pow(pow(here.x,nook.w)+pow(here.y,nook.w),1./nook.w))*smoothstep(0.,.35,below);
          c*=mix(vec3(1.),vec3(.6,.49,.4),.7*lost)*mix(vec3(1.),vec3(.7,.58,.47),.75*close);
          dim*=(1.-.35*lost)*(1.-.31*close);
        }
        // A rolling pin on the dough keeps the window's light off it: the
        // shadow worked out for the pin on the table, slid along the light
        // for dough lower than the pin's underside.
        if(pinAt.w>0.){
          float below=max(0.,pinAt.z-W.y);
          vec2 offset=W.xz-pinAt.xy-vec2(${slide.join(',')})*below;
          vec2 q=vec2(dot(offset,pinAxis),dot(offset,vec2(-pinAxis.y,pinAxis.x)))/vec2(9.6,4.8);
          vec2 from=vec2(.5+q.x,.5-q.y),edge=smoothstep(0.,.06,from)*smoothstep(0.,.06,1.-from);
          // Dough is pale: only the deep of the shadow, close to the pin,
          // shows on it, or the whole sheet in front would turn grey.
          float lost=pow(texture2D(pinShade,from,log2(1.+9.*below)).r,1.8)*edge.x*edge.y*pinAt.w/(1.+5.*below);
          c*=pow(vec3(.5,.41,.33),vec3(lost));
          dim*=pow(.41,lost);
        }
        c*=glow;
        c+=fire*vec3(.13,.022,-.064);
        // Sheer dough glows a little with the light coming through it, and
        // lets the table behind it show.
        c=mix(c,c*vec3(1.07,1.02,.92)+vec3(.03,.018,0.),sheerness);
        if(inked>.5){
          // Clear where the bare dough is, so the kitchen's picture of it
          // shows; a warm dark where something shades it.
          float a=max(mark,wash*raw01);
          gl_FragColor=vec4(c*a+vec3(.2,.11,.05)*(1.-a)*(1.-dim),a+(1.-a)*(1.-dim));
          return;
        }
        float solid=(1.-.42*sheerness)*(1.-gap);
        // In a hole the table is seen, a little shaded by the dough round it.
        float pit=.07*gap;
        gl_FragColor=vec4(c*solid+vec3(.4,.21,.08)*pit,solid+pit);
      }`,
  })
  const loaf = new T.Mesh(geo, material)
  function tint(c: Colours) {
    const u = material.uniforms
    u.raw.value.fromArray(c.raw)
    // The oven colours are taken a step paler than flavour.ts has them: a
    // golden bake, not a deep brown one, in the dough's own hue.
    u.crust.value.fromArray(c.crust).lerp(u.raw.value, 0.2)
    u.dark.value.fromArray(c.dark).lerp(u.crust.value, 0.45)
    u.inside.value.fromArray(c.cut)
    u.crumb.value.fromArray(c.crumb)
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
      tone.setXYZ(i, ...powders.flour.colour)
    }
    pos.needsUpdate = seasoning.needsUpdate = tone.needsUpdate = true
    geo.computeVertexNormals()
    geo.computeBoundingSphere()
  }
  shape()
  return { loaf, shape, tint, pos, seasoning, tone, home, lip, laid, unit, geo, material }
}
