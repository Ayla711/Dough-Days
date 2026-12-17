import * as T from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { ImprovedNoise } from 'three/examples/jsm/math/ImprovedNoise.js'
import type { Colours } from './flavour.ts'
import { powders, maxCuts, cutPoints } from './topping.ts'
import { bins } from './slice.ts'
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
      // How far the oven has sprung the scored cuts open. Under a lid
      // that happens before the crust takes colour, so it is apart from
      // bake.
      sprung: { value: 0 },
      // How deep the dough stands in a pot: the height of the pot's rim
      // above the dough's base, in the dough's own units. 0 is no pot.
      sunk: { value: 0 },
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
      // `keep` is 1 while the bake is cut. `nigh` is the plane whose cut
      // face looks toward the camera and `away` the other: each is
      // (k, d, spare), and the piece keeps k * (n . P - d) + spare > 0, so
      // (0, 0, 1000) is no plane at all. `eye` is which way the camera
      // looks, in the dough's space; `face` and `foot` are the normals of
      // the cut face and of the underside, in the room.
      slab: { value: new T.Vector4(1, 0, 0, 0) },
      keep: { value: 0 },
      nigh: { value: new T.Vector3(0, 0, 1000) },
      away: { value: new T.Vector3(0, 0, 1000) },
      eye: { value: new T.Vector3(0, -1, 0) },
      face: { value: new T.Vector3(0, 0, 1) },
      foot: { value: new T.Vector3(0, -1, 0) },
      // How much nearer in depth one step toward the camera is.
      nearer: { value: 0 },
      // The top of the cut face: its height at `bins` points along the
      // cut, from rimAt.x in steps of rimAt.y. The crust follows it.
      rim: { value: new Array<number>(bins).fill(0) },
      rimAt: { value: new T.Vector2(0, 1) },
      // What has been spread on that face (daub.ts), if anything, and
      // the face's width and height in the room, which the sheet covers.
      spread: { value: null as T.Texture | null },
      spreadOn: { value: 0 },
      sheet: { value: new T.Vector2(1, 1) },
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
    attribute vec2 seasoning;
    attribute vec3 tone;
    attribute vec3 home;
    attribute float lip;
    varying float inner;
    varying vec2 coat;
    varying vec3 powder;
    attribute vec3 laid;
    varying vec3 N,P,O,M,W,F;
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
      gl_Position=projectionMatrix*modelViewMatrix*vec4(lifted,1.);
    }`,
    fragmentShader: `
      uniform float fire,specks;
      ${field}
      uniform vec3 raw,crust,dark,inside,speck;
      uniform sampler2D skin;
      uniform float skinned;
      uniform sampler2D bloom;
      uniform float bloomed;
      uniform float under,overhang,sunk,shade,band;
      uniform vec4 nook;
      uniform sampler2D pinShade;
      uniform vec4 pinAt;
      uniform vec4 coil;
      uniform vec3 glow;
      uniform vec2 wear;
      uniform vec4 slab;
      uniform float keep,softened,nearer,spreadOn;
      uniform vec3 eye,face,foot,crumb,nigh,away;
      uniform float rim[${bins}];
      uniform vec2 rimAt,sheet;
      uniform sampler2D soft,spread;
      // How high the spread stands at a point of the face's sheet.
      float stands(vec2 q){
        float a=texture2D(spread,q).a;
        return smoothstep(.1,.95,a);
      }
      varying vec3 N,P,O,M,W,F;
      uniform float smearFlat,flapReach;
      uniform vec2 flapBend;
      uniform vec4 flaps;
      uniform sampler2D smear,smearArt,fenceMap;
      uniform vec4 smearLook;
      uniform vec2 smearTone;
      uniform float fenceShow;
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
      void main(){
        gl_FragDepth=gl_FragCoord.z;
        float low=max(under,0.);
        if(keep==0.){if(P.y<under)discard;}
        else{
          // A piece of a cut bake: what lies beyond its two planes is gone.
          float along=dot(slab.xyz,P),turned=dot(slab.xyz,eye);
          float g1=nigh.x*(along-nigh.y)+nigh.z,g2=away.x*(along-away.y)+away.z;
          if(gl_FrontFacing){
            if(P.y<low){
              // Seen from below (a slice leaning back shows its foot):
              // the underside is flat where the bake stood, a little
              // further along the line of sight.
              if(eye.y<1e-4)discard;
              float far=(low-P.y)/eye.y;
              vec3 Y=P+eye*far;
              float by=dot(slab.xyz,Y);
              if(nigh.x*(by-nigh.y)+nigh.z<0.||away.x*(by-away.y)+away.z<0.)discard;
              gl_FragDepth=gl_FragCoord.z+far*nearer;
              vec3 c=mix(crust,dark,.3)*(.8+.16*n(Y*9.)+.1*n(Y*37.));
              // Bench flour clings to the underside.
              c=mix(c,vec3(.93,.88,.78),.3*smoothstep(.35,.8,n(Y*5.+3.)));
              c*=.8+.14*dot(foot,normalize(vec3(-1.,.42,.38)));
              gl_FragColor=vec4(c*glow,1.);
              return;
            }
            if(g1<0.||g2<0.)discard;
          }else{
            // The inside of the crust, seen through a cut: step back along
            // the line of sight to where it came in through the cut face
            // that looks at the camera, and show the crumb there. It came
            // in there only if that is nearer the eye than where it would
            // leave the piece again, by the other plane or the underside.
            float out1=nigh.x*turned;
            if(out1<1e-4)discard;
            float tau=g1/out1;
            float least=0.;
            float in2=-away.x*turned;
            if(in2>1e-4)least=max(least,-g2/in2);
            else if(g2<0.)discard;
            float g3=P.y-low;
            if(eye.y>1e-4){if(g3/eye.y<tau)discard;}
            else if(eye.y<-1e-4)least=max(least,g3/eye.y);
            else if(g3<0.)discard;
            if(tau<least)discard;
            vec3 X=P-eye*tau;
            // The face is nearer than the crust it was found through.
            gl_FragDepth=gl_FragCoord.z-tau*nearer;
            vec2 at=vec2(dot(X,vec3(-slab.z,0.,slab.x)),X.y);
            if(at.y<low-.002)discard;
            // Only inside the face's outline: beyond it the line of sight
            // met the plane in thin air, before reaching the crust.
            float fi=(at.x-rimAt.x)/rimAt.y;
            if(fi<0.||fi>${bins - 1}.)discard;
            int i0=int(min(floor(fi),${bins - 2}.));
            if(at.y>mix(rim[i0],rim[i0+1],fi-float(i0))+.004)discard;
            // How far in from the crust: the top outline, and the base.
            float dc=(at.y-low)*1.7;
            for(int i=0;i<${bins - 1};i++){
              vec2 a=vec2(rimAt.x+rimAt.y*float(i),rim[i]),b=vec2(rimAt.x+rimAt.y*float(i+1),rim[i+1]);
              vec2 pa=at-a,ba=b-a;
              dc=min(dc,length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.)));
            }
            vec3 pores=mix(vec3(1.),texture2D(soft,at*.46).rgb/vec3(.855,.8185,.7263),softened);
            // Greener crumbs stay calm, as the crust does.
            pores=mix(pores,vec3(dot(pores,vec3(.333))),.5*clamp((crumb.g-crumb.r*.9)*4.,0.,1.));
            vec3 c=crumb*vec3(1.03,1.,.94)*pores;
            c=mix(c,speck,.8*specks*smoothstep(.79,.86,n(X*vec3(64.,71.,66.)+17.)));
            // The crumb is a little closer and deeper toward the crust,
            // and the crust itself is a thin baked rind.
            c*=mix(vec3(.86,.81,.74),vec3(1.),smoothstep(0.,.34,dc));
            vec3 rind=mix(crust,dark,.6)*(.7+.3*dot(pores,vec3(.333)));
            c=mix(rind,c,smoothstep(.022,.06,dc+.012*(n(X*31.)-.5)));
            vec3 sun=normalize(vec3(-.88,.93,-.48));
            float lit=.86+.07*dot(face,normalize(vec3(-1.,.42,.38)))+.1*smoothstep(-.18,.78,dot(face,sun));
            c*=vec3(lit,lit*.99,lit*.96);
            // A little shade where the face meets what it stands on.
            c*=mix(vec3(.74,.67,.6),vec3(1.),smoothstep(0.,.3,at.y-low));
            // And the light falls off a little down the face.
            c*=.94+.07*smoothstep(0.,1.2,at.y-low);
            if(spreadOn>.5){
              // What was spread here: a photo of the real thing, painted
              // into the face's sheet. It stands a little proud of the
              // crumb, so its edge is lit like a soft relief and catches
              // the window, and it lies thin at its rim.
              vec2 q=vec2(at.x-rimAt.x,at.y-low)/sheet;
              vec4 jam=texture2D(spread,q);
              float on=smoothstep(.16,.5,jam.a),body=smoothstep(.3,1.,jam.a);
              vec3 tone=jam.rgb;
              float shiny=mix(1.,.2,smoothstep(.3,.8,dot(tone,vec3(.333))));
              vec2 d=3./vec2(1024.,512.);
              vec2 slope=vec2(stands(q+vec2(d.x,0.))-stands(q-vec2(d.x,0.)),stands(q+vec2(0.,d.y))-stands(q-vec2(0.,d.y)))/(2.*d*sheet)*.075;
              vec3 lie=normalize(vec3(-slope,1.));
              vec3 lamp=normalize(vec3(-.5,.62,.6));
              float soften=dot(lie,lamp)/lamp.z;
              float shine=pow(max(0.,dot(lie,normalize(lamp+vec3(0.,0.,1.)))),30.);
              // Its rounded edge turns a little to or from the window; no
              // bright ring round it.
              vec3 paste=tone*(.8+.2*clamp(soften,.3,1.25));
              paste+=shiny*.3*shine*body*vec3(1.,.96,.9);
              // A soft shade on the crumb just outside the spread's edge.
              c*=1.-.16*smoothstep(.02,.16,jam.a)*(1.-on);
              c=mix(c,paste*lit,on);
            }
            c*=glow;
            gl_FragColor=vec4(c,1.);
            return;
          }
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
        vec3 sun=normalize(vec3(-.88,.93,-.48));
        float key=dot(normal,sun);
        float hemi=normal.y*.5+.5;
        float side=dot(normal,normalize(vec3(-1.,.42,.38)));
        float lit=.535+.29*hemi+.105*side+.196*smoothstep(-.18,.78,key);
        // A flat sheet lies square to the room, so it takes the window's
        // low light across it: every rise and dip in it shows, and it is
        // not as bright as the crown of a ball.
        // Only its broad shape is lit this way; its fine grain would glitter.
        vec3 broad=normalize(normalize(N)-vec3(dFdx(marks)/max(.0001,length(u)),dFdy(marks)/max(.0001,length(v))*.86,-dFdy(marks)/max(.0001,length(v))*.5));
        lit+=sheet*(.62*clamp(dot(broad,vec3(-.45,0.,-.8)),-.2,.3)-.11*smoothstep(.6,1.,broad.y));
        // Darker toward whatever the dough stands on. On the counter that
        // is deep; seated in its pale plate, which throws light back up, the
        // shade is slight and the side away from the window is lifted too.
        // A cap that overhangs, like a muffin's, keeps its stem in deep shade.
        float seated=step(-1.,under),capped=clamp(overhang*3.6,0.,1.);
        lit+=seated*.09*(1.-smoothstep(-.18,.78,key));
        float ao=smoothstep(-.045,mix(band,mix(.34,.58,capped),seated),P.y-max(under,0.));
        // The crown, nearest the heat, toasts deepest; the colour pales
        // gently down the sides.
        // How far up the bake a point is, 0 at the foot to 1 on top, judged
        // from which way it faces: on a loaf wider than tall the surface
        // turns upward quickly, so the facing is unwound into a height
        // that climbs evenly, and the colour changes all the way up.
        float up=clamp(normalize(N).y,0.,1.);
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
        c+=vec3(.9,.69,.42)*(.04+coat.y*glazeGloss*(1.-.7*cover)+.08*bake*(1.-cover))*(1.-.9*torn)*pow(max(0.,dot(normal,normalize(vec3(-.51,1.,.21)))),18.);
        c+=vec3(.06,.055,.045)*raw01*pow(max(0.,dot(normal,normalize(vec3(-.51,1.,.21)))),5.);
        // The low edge of a sheet catches light thrown back up by the table.
        c*=mix(mix(mix(vec3(.48,.32,.20),vec3(.66,.5,.36),sheet),vec3(.8,.7,.6),seated*(1.-capped)),vec3(1.),ao);
        // A paste spread on the sheet. It is a photo of the real thing, as
        // thick as the spoon left it: its edge wanders, the side of it that
        // faces the window catches light and the far side is in its own
        // shade, with a little shadow on the dough beside it.
        if(smearLook.x+fenceShow>0.){
          vec2 spot=mix(W.xz,F.xy,smearFlat);
          vec2 at=(spot+vec2(3.4,2.6))/vec2(6.8,5.2);
          float room=texture2D(fenceMap,at).r,up=mix(step(.3,normal.y),F.z,smearFlat);
          if(smearLook.x>0.){
            vec2 px=vec2(2.5/680.,2.5/520.);
            float t=texture2D(smear,at).r;
            vec2 rise=vec2(texture2D(smear,at+vec2(px.x,0.)).r-texture2D(smear,at-vec2(px.x,0.)).r,texture2D(smear,at+vec2(0.,px.y)).r-texture2D(smear,at-vec2(0.,px.y)).r);
            float bevel=clamp(dot(rise,vec2(.45,.8))*6.,-1.,1.);
            float ragged=n(vec3(spot,0.).xzy*6.)*.6+n(vec3(spot,0.).xzy*17.)*.4;
            float laid=t+(ragged-.5)*.2;
            float on=smoothstep(.36,.47,laid)*smoothstep(.44,.56,room)*up;
            float thick=smoothstep(.45,.95,t);
            vec3 photo=texture2D(smearArt,spot*.19*smearTone.x+.5).rgb*vec3(1.05,1.,.93);
            // A clear jam holds the light: brighter and richer than its
            // photo, most of all at its thin edge.
            photo=mix(photo,pow(photo,vec3(.86))*1.1,smearTone.y);
            float brink=1.-smoothstep(.47,.7,laid);
            photo*=1.+.22*smearTone.y*brink;
            vec3 paste=photo*(1.+.34*bevel*(1.-.5*thick));
            paste+=(.1+.35*smearLook.y)*smoothstep(.2,.8,bevel)*brink;
            paste=mix(paste,c*photo*1.7,smearLook.z*(1.-thick));
            paste*=1.-smearLook.w*brink*smoothstep(-.1,.6,-bevel);
            c*=1.-.3*smoothstep(.1,.36,laid)*(1.-on)*smoothstep(0.,.5,-bevel)*up;
            c=mix(c,paste,on);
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
        }
        // A rolling pin on the dough keeps the window's light off it: the
        // shadow worked out for the pin on the table, slid along the light
        // for dough lower than the pin's underside.
        if(pinAt.w>0.){
          float below=max(0.,pinAt.z-W.y);
          vec2 q=(W.xz-pinAt.xy-vec2(.4,.8)*below)/vec2(9.6,4.8);
          vec2 from=vec2(.5+q.x,.5-q.y),edge=smoothstep(0.,.06,from)*smoothstep(0.,.06,1.-from);
          // Dough is pale: only the deep of the shadow, close to the pin,
          // shows on it, or the whole sheet in front would turn grey.
          float lost=pow(texture2D(pinShade,from,log2(1.+9.*below)).r,1.8)*edge.x*edge.y*pinAt.w/(1.+5.*below);
          c*=pow(vec3(.5,.41,.33),vec3(lost));
        }
        c*=glow;
        c+=fire*vec3(.13,.022,-.064);
        // Sheer dough glows a little with the light coming through it, and
        // lets the table behind it show.
        c=mix(c,c*vec3(1.07,1.02,.92)+vec3(.03,.018,0.),sheerness);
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
