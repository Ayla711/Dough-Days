// World-space millimetres relative to the sheet centre. Sample the actual
// top skin, including the trough left by the pin, before laying anything on it.
import * as T from 'three'
import {sculpt} from './morsels.js'
import {pastes} from './batch.cjs'
import {scatter as placements,smear} from './lamination.cjs'
const {sin,cos,abs,max,min,sqrt,PI}=Math, tau=2*PI
function sampleSheet(g){
 const a=g.attributes.position,idx=g.index.array
 const stride=441,H=new Float32Array(stride*321)
 const point=i=>[220+a.getX(i)*1000,262-a.getZ(i)*1000,a.getY(i)*1000-900]
 for(let k=0;k<idx.length;k+=3){
  const [x,y,z]=point(idx[k]),[u,v,w]=point(idx[k+1]),[s,t,h]=point(idx[k+2])
  const det=(u-x)*(t-y)-(v-y)*(s-x)
  if(Math.abs(det)<1e-8)continue
  for(let j=Math.ceil(min(y,v,t));j<=max(y,v,t);j++)
   for(let i=Math.ceil(min(x,u,s));i<=max(x,u,s);i++){
    const b=((i-x)*(t-y)-(j-y)*(s-x))/det,d=((u-x)*(j-y)-(v-y)*(i-x))/det
    if(b>=-1e-6&&d>=-1e-6&&b+d<=1.000001){
     const l=j*stride+i
     H[l]=max(H[l],z+b*(w-z)+d*(h-z))
    }
   }
 }
 return (x,y)=>{
  const i=Math.floor(x),j=Math.floor(y),p=(j+160)*stride+220+i,dx=x-i,dy=y-j
  return (1-dy)*(H[p]*(1-dx)+H[p+1]*dx)+dy*(H[p+stride]*(1-dx)+H[p+stride+1]*dx)
 }
}

function builder(){
 const pos=[],colors=[],idx=[]
 function vertex(x,y,z,c){
  pos.push(x*.001,.9+z*.001,.102-y*.001)
  if(c)colors.push(c.r,c.g,c.b)
 }
 function quad(a,b,c,d){idx.push(a,b,c,b,d,c)}
 function ring(n,rows,emit){
  const start=pos.length/3
  for(let j=0;j<=rows;j++)for(let i=0;i<n;i++){
   emit(tau*i/n,j/rows)
   if(j>0){
    const k=start+(j-1)*n+i,l=start+(j-1)*n+(i+1)%n
    quad(k,l,k+n,l+n)
   }
  }
 }
 function finish(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  if(colors.length)g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(idx);g.computeVertexNormals()
  return g
 }
 function lift(begin,mm){
  for(let i=3*begin+1;i<pos.length;i+=3)pos[i]+=.001*mm
 }
 return {ring,vertex,quad,lift,finish,count:()=>idx.length/3}
}

// Put the tomato pigments into vertex colours as well as the shader so
// exported GLBs keep the orange flesh, the basil and the seed fragments.
const sauce=new T.Color('#b62f11'),skin=new T.Color('#8f2414'),flesh=new T.Color('#f3551b')
const basil=new T.Color('#394921'),seed=new T.Color('#ffbc51'),oil=new T.Color('#f59026')
function tomatoColor(h,[pulp,groove,fleck]){
 const paint=sauce.clone().lerp(skin,Math.min(1,Math.max(0,.12*(h-4)-.4*groove)))
 paint.lerp(flesh,Math.min(1,pulp*.84))
 paint.lerp(oil,Math.max(0,.8-.28*h))
 return paint.lerp(fleck<0?basil:seed,Math.min(1,Math.abs(fleck)*2.35)*Math.min(1,h*.53))
}
function coat(top,kind){
 const m=builder(),width=467,rows=310
 const cover=new Uint8Array(width*(rows+1)),profile=new Float32Array(3*cover.length),detail=[0,0,0]
 // The perimeter dips just below the top. Only the rounded wet edge
 // shows, never the rectangular support grid.
 for(let j=0;j<=rows;j++)for(let i=0;i<width;i++){
  const x=.8*(i-233),y=(j-rows/2)*.8
  detail.fill(0)
  const h=smear(x,y,kind,detail)
  const p=j*width+i
  profile.set([h,detail[0],detail[1]],3*p)
  cover[p]=h>.09
  // Discard the grid completely outside the brush. On a rounded corner
  // the top sampler would otherwise drop to the table and draw a curtain.
  m.vertex(x,y,top(x,y)+h-.42,kind==='tomato'?tomatoColor(h,detail):null)
  if(i&&j&&(cover[p]||cover[p-1]||cover[p-width]||cover[p-width-1])){
   m.quad(p-width-1,p-width,p-1,p)
  }
 }
 const g=m.finish()
 g.setAttribute('pasteForm',new T.BufferAttribute(profile,3))
 return g
}

function scatter(top,state){
 const m=builder(),ranges=[],surface=[],clearance=[]
 const baseAt=(x,y)=>top(x,y)+max(0,smear(x,y,state.paste)-.42)
 for(const site of placements(state)){
  const {x,y,id,r,angle,kind}=site
  ranges.push({id,start:m.count()})
  // Fit the contact plane along the anisotropic footprint. A firm kernel
  // bridges a groove in the spread, whereas a petal drapes into it.
  const c=cos(angle),s=sin(angle),span=.66*r
  let dx=0,dy=0
  for(let j=0;j<12;j++){
   const t=tau*j/12,a=cos(t),b=sin(t)*site.b
   const z=baseAt(x+span*(c*a-s*b),y+span*(s*a+c*b))
   dx+=a*z/(6*span);dy+=b*z/(6*span*site.b**2)
  }
  const damp=max(1,Math.hypot(dx,dy)/.42)
  const normal=new T.Vector3((s*dy-c*dx)/damp,(-s*dx-c*dy)/damp,1).normalize()
  const along=new T.Vector3(c,s,0).projectOnPlane(normal).normalize()
  const across=new T.Vector3().crossVectors(normal,along)
  const begin=clearance.length
  let low=Infinity
  sculpt(site,m.ring,(a,b,h,color,gloss,grain,crease)=>{
   a*=r;b*=r*site.b;h*=r*site.h
   let u,v,z,dist
   if(kind==='petals'){
    u=x+a*c-b*s;v=y+a*s+b*c
    z=baseAt(u,v)+h;dist=h
   }else{
    u=x+a*along.x+b*across.x+h*normal.x
    v=y+a*along.y+b*across.y+h*normal.y
    z=a*along.z+b*across.z+h*normal.z
    dist=z-baseAt(u,v)
   }
   m.vertex(u,v,z,color)
   low=min(low,dist)
   clearance.push(dist)
   surface.push(gloss,grain,crease)
  })
  // Seat the actual underside, even for a tilted chip or a hollow ring.
  const sink=kind==='petals'?.035:min(r*site.h*.24,state.paste==='none'?.32:.73)
  const lift=-low-sink
  m.lift(begin,lift)
  for(let i=begin;i<clearance.length;i++)clearance[i]+=lift
 }
 const g=m.finish()
 g.setAttribute('morsel',new T.Float32BufferAttribute(surface,3))
 g.userData.ranges=ranges
 g.userData.clearance=new Float32Array(clearance)
 return g
}

// Project the underside and the short cast shadow of each actual kernel
// onto the spread. The main shadow map covers the kitchen, so cannot
// resolve contacts that are only a few tenths of a millimetre across.
function stampContact(sampler,sun){
 if(!sampler)return ()=>{}
 const mask=document.createElement('canvas'),layer=document.createElement('canvas')
 layer.width=mask.width=800;layer.height=mask.height=560
 const a=layer.getContext('2d'),c=mask.getContext('2d')
 const tex=sampler.value=new T.CanvasTexture(mask)
 tex.flipY=false
 return pieces=>{
  c.clearRect(0,0,800,560)
  if(pieces.visible){
   const {attributes:{position:p},userData:{clearance}}=pieces.geometry
   for(const cast of [true,false]){
    a.clearRect(0,0,800,560);a.fillStyle='#fff'
    for(let i=0;i<p.count;i+=2){
     const x=p.getX(i)*1000,y=102-p.getZ(i)*1000
     const h=Math.max(0,clearance[i])
     if(!cast&&h>2.5)continue
     const d=cast?h/sun.y:0
     a.fillRect(2*(200+x-d*sun.x)-2,2*(140+y+d*sun.z)-2,4,4)
    }
    c.globalAlpha=cast?.52:.88;c.filter=cast?'blur(2px)':'blur(3.5px)'
    c.drawImage(layer,0,0)
   }
  }
  tex.needsUpdate=true
 }
}

export function fillSheet(group,pressShade,sun){
 const select=k=>group.children.find(m=>m.userData.surface===k)
 const top=sampleSheet(select('tex_dough').geometry)
 const coatMesh=select('smear'),pieces=select('scatter')
 const seat=stampContact(pressShade,sun)
 let last,combo,contact
 function replace(mesh,geometry){
  mesh.geometry.dispose();mesh.geometry=geometry
 }
 const lay=(state,phase)=>{
  const {paste,bits:chosen}=state
  coatMesh.visible=!!phase&&paste!=='none'
  pieces.visible=phase==='sprinkle'&&chosen.length>0
  if(coatMesh.visible&&last!==paste){
   replace(coatMesh,coat(top,paste))
   coatMesh.material.vertexColors=paste==='tomato'
   coatMesh.material.color.set(paste==='tomato'?0xffffff:pastes[paste][1])
   const key=paste==='pistachioCream'?'PISTACHIO':paste.toUpperCase()
   coatMesh.material.defines={FILL_COAT:1,[key]:1}
   coatMesh.material.needsUpdate=true
   last=paste
  }
  const signature=paste+':'+chosen.join()+":"+(state.toss||0)+JSON.stringify(state.moves)
  if(pieces.visible&&combo!==signature){
   replace(pieces,scatter(top,state));combo=signature
  }
  const footprint=pieces.visible?combo+sun.toArray().join():''
  if(contact!==footprint){seat(pieces);contact=footprint}
 }
 lay.top=top
 return lay
}

export const miseShader=`
#ifdef FILL_COAT
 {
  vec3 mm=1000.*pos;
  float grain=bloom(mm*.78)-.5;
  float poolTone=bloom(mm*.056+vec3(.4,.8,.2));
  float pulp=bloom(mm*vec3(.15,.16,.22));
  float brush=bloom(mm*vec3(.022,.16,.39));
  float amount=deposit.x,fruit=deposit.y,crest=deposit.z;
  float lit=(.23+.77*light)*(.31+.69*smoothstep(.13,.91,N.y));
  float facingWindow=dot(N.xz,normalize(ray.xz));
  float arc=spec+.011*grain+.021*(brush-.5);
  float glint=smoothstep(.953,.969,arc);
  float dotLight=smoothstep(.988,.997,arc);
  float lip=smoothstep(.26,.72,crest)*smoothstep(.04,.18,facingWindow);
  float deep=smoothstep(2.6,8.2,amount);
  float edgeInk=1.-smoothstep(.68,1.49,amount);
  float shade=1.-smoothstep(-.29,.04,facingWindow);
  float valley=smoothstep(.19,.61,-crest);
  edge=.49;
  formN.xy*=.66;
  col*=1.-shade*.24-.14*valley;
  #if defined(JAM) || defined(PRESERVE)
   // Light travels farthest through the piled-up jelly. The thin film
   // transmits the gold of the dough. Reflect the window only on crests.
   float sliver=smoothstep(.068,.24,fruit+.11*grain+.15*(pulp-.51));
   float skin=smoothstep(.25,.52,fruit+.12*grain);
   float thin=1.-smoothstep(.4,3.9,amount);
   #ifdef JAM
    vec3 juice=mix(vec3(.703,.036,.079),vec3(.236,.004,.026),deep);
    juice=mix(juice,vec3(.9,.202,.07),thin*.68);
    juice=mix(juice,vec3(.149,.001,.021),.74*sliver);
    juice=mix(juice,vec3(.49,.008,.053),.58*skin);
    col=mix(col,juice*tint,.84);
    col+=vec3(.12,.029,.009)*smoothstep(.44,.72,fruit)*(.47+.53*poolTone);
   #else
    vec3 juice=mix(vec3(.34,.026,.101),vec3(.108,.009,.047),deep);
    juice=mix(juice,vec3(.54,.128,.119),thin*.66);
    juice=mix(juice,vec3(.039,.003,.043),.99*sliver);
    juice=mix(juice,vec3(.18,.034,.135),.81*skin);
    col=mix(col,juice*tint,.87);
   #endif
   float flecks=smoothstep(.625,.74,pulp+.082*grain);
   col*=.77+.34*poolTone+.123*brush+.061*grain-.31*shade-.17*valley-.29*flecks;
   col+=vec3(.076,.008,.019)*smoothstep(.48,.64,brush)*poolTone;
   float gleam=smoothstep(.16,.68,crest+fruit+.46*poolTone);
   col+=vec3(.135,.022,.023)*lit*gleam;
   col+=vec3(1.,.62,.49)*lit*(.083*glint+.25*lip+.83*dotLight)*(.21+.79*gleam);
   col+=vec3(1.,.92,.78)*lit*smoothstep(.992,.998,arc)*smoothstep(.27,.52,gleam);
   col+=vec3(.2,.065,.019)*lit*smoothstep(.09,.14,facingWindow)*(1.-smoothstep(.16,.24,facingWindow))*sliver;
  #elif defined(TOMATO)
   // Opaque passata with lighter bits of flesh. A film of olive oil
   // settles at the feet of the ridges and catches short window glints.
   float body=smoothstep(.13,.4,fruit+.11*(pulp-.5));
   float torn=smoothstep(.16,.43,fruit)*(1.-smoothstep(.43,.68,fruit));
   float concentrate=smoothstep(.48,.66,pulp+.13*grain+.11*(poolTone-.5));
   float film=1.-smoothstep(.85,2.68,amount);
   float oilPool=smoothstep(.49,.69,poolTone+.3*valley-.16*body+.085*grain);
   float oilEdge=smoothstep(.1,.21,facingWindow)*(1.-smoothstep(.21,.32,facingWindow));
   col*=.86+.31*poolTone+.15*brush+.14*grain-.2*shade-.14*concentrate;
   col*=1.-vec3(.22,.4,.28)*torn*shade;
   col+=vec3(.22,.066,.004)*lit*(film+.63*oilPool+.52*oilEdge*body);
   col+=vec3(1.,.66,.29)*lit*(.12*lip+.11*glint+.28*dotLight)*(.48+.62*body+oilPool);
   col+=vec3(1.,.91,.66)*lit*smoothstep(.991,.999,arc+.009*grain)*(.38+.51*oilPool);
  #elif defined(CHOCOLATE)
   col*=.76+.27*poolTone+.18*brush-.27*deep;
   col+=vec3(.39,.18,.113)*lit*(.21*glint+.58*dotLight+.52*lip+.2*smoothstep(.82,.915,arc));
  #elif defined(LEMON)
   col*=1.-vec3(.02,.26,.39)*deep;
   col+=lit*vec3(.96,.8,.31)*(.14*glint+.41*dotLight+.17*lip+.19*pulp);
  #elif defined(CHEESE)
   col*=.866+.074*brush+.18*poolTone+.045*grain;
   col+=lit*vec3(.151,.14,.092)*(glint+.93*lip);
  #else
   float fleck=smoothstep(.28,.42,grain+.12*poolTone);
   col*=.79+.24*poolTone+.154*brush+.17*grain;
   #ifdef SESAME
    col+=lit*vec3(.23,.193,.161)*(.16*glint+.62*fleck+.21*lip);
    col*=1.-.51*smoothstep(.2,.4,-grain);
   #elif defined(PEANUT)
    col+=lit*vec3(.38,.21,.082)*(.26*glint+.31*lip+.57*fleck);
   #else
    col*=vec3(.98,1.01,.75)*(1.-.46*fleck);
    col+=vec3(.28,.19,.041)*lit*(.36*glint+.21*lip+.36*dotLight);
   #endif
  #endif
  // The brown hairline catches only at the base and the tucked-in edges.
  col*=1.-vec3(.61,.74,.78)*edgeInk*(.9-.23*facingWindow);
  float seam=smoothstep(.36,.6,valley)*smoothstep(.46,.6,poolTone-.14*grain);
  col*=1.-vec3(.29,.38,.45)*seam*shade;
  col*=1.-vec3(.23,.29,.35)*smoothstep(.1,.47,-facingWindow)*smoothstep(.31,.67,crest);
 }
#endif
#if defined(FILL_COAT) || defined(SHEET_SKIN)
 {
  float seat=texture2D(pressShade,vec2((pos.x+.20)/.4,(.242-pos.z)/.28)).a;
  col*=1.-vec3(.47,.53,.61)*seat;
 }
#endif
#ifdef SCATTER
 {
  // Glints follow the sculpted ridges. The second cel only survives on
  // smooth, wet skins. Fractured nuts keep a dry, broken ochre edge.
  float wet=patina.x, dry=patina.y, valley=clamp(patina.z,0.,1.);
  float grain=bloom(pos*2180.)-.5;
  float lit=smoothstep(.16,.24,ndl+.07*grain);
  float sheen=spec+.026*grain-.06*valley;
  float shoulder=smoothstep(.909,.933,sheen);
  float spark=smoothstep(.978,.989,sheen);
  col*=.83+.17*lit+.25*dry*grain-.14*valley;
  col+=light*vec3(1.,.82,.61)*wet*(.23*shoulder+.88*spark);
  col+=light*diffuseColor.rgb*.28*wet*(1.-smoothstep(.12,.43,facing));
  formN.xy*=.63;
  edge=.29;
 }
#endif
`
