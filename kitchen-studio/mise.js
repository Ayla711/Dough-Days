// World-space millimetres relative to the sheet centre. Sample the actual
// top skin, including the trough left by the pin, before laying anything on it.
import * as T from 'three'
import {bits,pastes} from './batch.cjs'
import {scatter as placements,smear,noise} from './lamination.cjs'
const {sin,cos,abs,max,min,sqrt,PI}=Math, tau=2*PI
const clip=x=>min(1,max(0,x))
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
 return {ring,vertex,quad,finish,count:()=>idx.length/3}
}

function coat(top,kind){
 const m=builder(),width=467,rows=310
 const cover=new Uint8Array(width*(rows+1)),profile=new Float32Array(3*cover.length),detail=[0,0]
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
  m.vertex(x,y,top(x,y)+h-.42)
  if(i&&j&&(cover[p]||cover[p-1]||cover[p-width]||cover[p-width-1])){
   m.quad(p-width-1,p-width,p-1,p)
  }
 }
 const g=m.finish()
 g.setAttribute('pasteForm',new T.BufferAttribute(profile,3))
 return g
}

function scatter(top,state){
 const m=builder(),ranges=[]
 for(const {x,y,id,r,angle,kind} of placements(state)){
  ranges.push({id,start:m.count()})
  const [,base,dark,light]=bits[kind].map((q,i)=>i?new T.Color(q):q)
  // A kernel straddles narrow ridges. Fit a single support plane to its
  // footprint and rotate the whole piece. Only petals follow each ripple.
  const baseAt=(u,v)=>top(u,v)+max(0,smear(u,v,state.paste)-.42)
  const anchor=baseAt(x,y),span=r*(kind==='chips'?.42:.71)
  let rise=0,dx=0,dy=0
  for(let j=0;j<12;j++){
   const t=tau*j/12,a=cos(t),b=sin(t)
   const z=baseAt(x+span*a,y+span*b)
   rise+=z/12;dx+=a*z/(6*span);dy+=b*z/(6*span)
  }
  const damp=max(1,Math.hypot(dx,dy)/.46)
  const normal=new T.Vector3(-dx/damp,-dy/damp,1).normalize()
  const along=new T.Vector3(cos(angle),sin(angle),0).projectOnPlane(normal).normalize()
  const across=new T.Vector3().crossVectors(normal,along)
  const seat=rise*.52+anchor*.48-.17
  function dot(a,b,h,shade){
   let u,v,z
   if(kind==='petals'){
    u=x+a*cos(angle)-b*sin(angle);v=y+a*sin(angle)+b*cos(angle)
    z=baseAt(u,v)+h
   }else{
    u=x+a*along.x+b*across.x+h*normal.x
    v=y+a*along.y+b*across.y+h*normal.y
    z=seat+a*along.z+b*across.z+h*normal.z
   }
   m.vertex(u,v,z,base.clone().lerp(shade>0?light:dark,clip(abs(shade))))
  }
  const variant=noise(581+id)
  if(kind==='olives'){
   m.ring(50,22,(t,v)=>{
    const a=(v*2-.5)*PI
    const u=.61+.34*cos(a)+.049*cos(3*t+id)+.026*cos(7*t+id)
    dot(r*u*cos(t),.81*r*u*sin(t),r*(.21+.277*sin(a)+.071*cos(t)+.029*sin(5*t+id)),.12*sin(a)-.66*max(0,-cos(a))+.17*sin(7*t+id)+.28*max(0,sin(a))**8)
   })
  }else if(kind==='petals'){
   m.ring(38,10,(t,v)=>{
    const q=1-v,u=q*cos(t),b=q*sin(t)
    const edge=1+.089*sin(4*t+id)+.04*cos(11*t+id)-.26*max(0,cos(t+variant-.5))**15
    const fold=.24*b*b+.1*u+.13*abs(b)*sin(3*t+id)+.084*sin(3*u+id)+q**4*(.06+.14*cos(4*t+id))
    dot(r*1.11*u*edge,r*.84*b*(.79+.35*u)+.16*r*u*u,r*(.13+fold+.1*q**4),.09-.49*u+.27*cos(10*t)*q+.23*sin(23*b+id))
   })
  }else if(kind==='walnuts'){
   // Two deeply cleft lobes, with amber pellicle caught in each valley.
   const broken=variant<.47
   for(const side of broken?[1]:[-1,1]){
    m.ring(40,20,(t,v)=>{
     const a=PI*(v-.5),q=cos(a),u=q*cos(t),b=q*sin(t)
     const groove=(7.8+3.2*variant)*u+side*(.4+.6*variant)+id+2.4*b+1.4*sin(3*u+side+id)
     const furrow=(.5+.5*cos(groove))**3
     const cleft=(sin(6*t+id)*.076+.06*sin(t*10+3*id))*q
     const w=(.46-.177*furrow+cleft+.096*sin(4*u+id))*b
     dot(r*(u*(.92+.17*side)+.06*side+.064*sin(6*b+id)),r*((broken?0:side*(.397+.084*cos(4*u)))+w+.11*u*u),
       r*(.16+(.42+.23*variant)*sin(a)+.086*cos(u*4+id)-.189*furrow),
       .23+.35*sin(a)-1.26*furrow+.25*cos(22*u+b*4)+.17*sin(19*b+3*u))
    })
   }
  }else{
   const chip=kind==='chips',seed=kind==='pistachios'
   m.ring(chip?22:32,19,(t,v)=>{
    const a=chip?v*(PI/2+.5)-.5:PI*(v-.5),q=cos(a),u=q*cos(t),b=q*sin(t)
    if(chip){
     const w=(.58+.17*variant)*(1-v*.64+.07*sin(3*t+id))*(v===0?0:1)
     dot(r*(u*w+.32*v**4),r*b*w,r*(-.06+(.78+.31*variant)*v**1.36),-.44+.18*cos(t*3)+.51*v)
    }else if(seed){
     const nick=max(0,1-abs(b+.1*sin(4*u))*8)
     dot(r*(.95*u+.09*b),.6*r*b*(1+.31*u)+.12*r*u*u,r*(.176+.43*sin(a)-.126*nick-.05*u),
         .38+.31*cos(u*6)+.22*sin(a)-.79*nick-.76*max(0,-b))
    }else{
     const pleat=.51*sin(13*u+id+b*5)+.44*cos(15*b+u*6)+.3*sin(t*6+id)
     const fold=max(0,pleat)*.206
     dot(r*(.73+.24*variant)*u*(1+.13*pleat),r*(.5+.16*variant)*b*(1-.16*pleat)+.126*r*u*u,
          r*(.149+.349*sin(a)-fold-.117*max(0,.93-2*q)),.03+.19*cos(3*t)-fold*4+.15*sin(a))
    }
   })
  }
 }
 const g=m.finish()
 g.userData.ranges=ranges
 return g
}

// Project the underside and the short cast shadow of each actual kernel
// onto the spread. The main shadow map covers the kitchen, so cannot
// resolve contacts that are only a few tenths of a millimetre across.
function stampContact(sampler,top,sun){
 if(!sampler)return ()=>{}
 const mask=document.createElement('canvas'),layer=document.createElement('canvas')
 layer.width=mask.width=800;layer.height=mask.height=560
 const a=layer.getContext('2d'),c=mask.getContext('2d')
 const tex=sampler.value=new T.CanvasTexture(mask)
 tex.flipY=false
 return (pieces,paste)=>{
  c.clearRect(0,0,800,560)
  if(pieces.visible){
   const p=pieces.geometry.attributes.position
   for(const cast of [true,false]){
    a.clearRect(0,0,800,560);a.fillStyle='#fff'
    for(let i=0;i<p.count;i+=2){
     const x=p.getX(i)*1000,y=102-p.getZ(i)*1000
     const h=Math.max(0,p.getY(i)*1000-900-top(x,y)-Math.max(0,smear(x,y,paste)-.42))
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
 const seat=stampContact(pressShade,top,sun)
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
   coatMesh.material.color.set(pastes[paste][1])
   const key=paste==='pistachioCream'?'PISTACHIO':paste.toUpperCase()
   coatMesh.material.defines={FILL_COAT:1,[key]:1}
   coatMesh.material.needsUpdate=true
   last=paste
  }
  const signature=paste+':'+chosen.join()+JSON.stringify(state.moves)
  if(pieces.visible&&combo!==signature){
   replace(pieces,scatter(top,state));combo=signature
  }
  const footprint=pieces.visible?combo:''
  if(contact!==footprint){seat(pieces,paste);contact=footprint}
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
  float grain=bloom(pos*1580.);
  float fold=smoothstep(.16,.24,ndl);
  float sheen=spec+.041*grain;
  float berry=step(diffuseColor.g*4.1,diffuseColor.r);
  float gloss=mix(.12,.44,berry);
  col*=.74+.24*fold+.12*grain;
  col+=light*vec3(.93,.74,.51)*gloss*(.27*smoothstep(.935,.95,sheen)+.57*smoothstep(.992,.999,sheen));
  edge=.34;
 }
#endif
`
