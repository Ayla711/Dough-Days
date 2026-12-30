// World-space millimetres relative to the sheet centre. Sample the actual
// top skin, including the trough left by the pin, before laying anything on it.
import * as T from 'three'
import {recipe,bits,pastes} from './batch.cjs'
import {preserves,spreads} from './food.js'
const {sin,cos,abs,max,min,sqrt,PI}=Math, tau=2*PI
const clip=x=>min(1,max(0,x))
const smooth=x=>clip(x)**2*(3-2*clip(x))
const noise=x=>{const y=sin(x*123.7+14)*1762.41;return y-Math.floor(y)}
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

// A continuous skirt with a dragged lip. Work in a slightly skewed frame
// so the spoon tracks don't form uniform rows or line up with the table.
function smear(x,y,kind){
 if(kind==='none')return 0
 const s=y-.00065*x*x+.096*x+4.1*sin(.034*x+.4)+1.2*sin(.08*x+.045*y)
 const v=(y+.055*x-3*sin(.031*x)+3)/101
 const u=(x-5-6*sin(.072*y+.012*x)-2*sin(.18*y+.45))/165
 const sprig=.014*sin(.41*y+.13*x)+.024*sin(.18*x-.13*y)
 const body=1-abs(u)**3.85-abs(v)**4.15+sprig
 if(body<=0)return 0
 const jelly=kind==='jam'||kind==='preserve'
 const thick=kind==='cheese'||kind==='peanut'
 const blade=cos(.242*s+.5*sin(s*.09)+.14*sin(.11*y))
 const pulp=max(0,.43*cos(.38*x+.37*y)+.63*sin(.31*y-.12*x)+.45*cos(.63*y))
 const relief=1.07*blade+.48*cos(.59*s-.03*x)+.25*sin(1.23*s)
 return smooth(body/.19)*((thick?5.7:4.4)+(thick?1.23:.86)*relief+
    (jelly?1.05:.37)*pulp+.83*cos(.046*x+.18*y)+.45*sin(.09*x))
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
 return {ring,vertex,quad,finish}
}

function coat(top,kind){
 const m=builder(),width=241,rows=158
 const cover=new Uint8Array(width*(rows+1))
 // The perimeter dips just below the top. Only the rounded wet edge
 // shows, never the rectangular support grid.
 for(let j=0;j<=rows;j++)for(let i=0;i<width;i++){
  const x=1.55*(i-120),y=(j-rows/2)*1.55
  const h=smear(x,y,kind)
  const p=j*width+i
  cover[p]=h>.09
  // Discard the grid completely outside the brush. On a rounded corner
  // the top sampler would otherwise drop to the table and draw a curtain.
  m.vertex(x,y,top(x,y)+h-.42)
  if(i&&j&&(cover[p]||cover[p-1]||cover[p-width]||cover[p-width-1])){
   m.quad(p-width-1,p-width,p-1,p)
  }
 }
 return m.finish()
}

// Stable sites for each inclusion. A change of ingredient must not shuffle
// the rest of the batch. Reserve room for the widest petal at every site.
function sites(){
 const points=[]
 recipe.forEach(([lane,,,,rx],id)=>{
  const r=6.9+.41*rx+1.9*noise(id+66)
  for(let j=0;j<800;j++){
   const k=id*823+j
   const x=151*(2*noise(k)-1)+3,y=89*(2*noise(k+31111)-1)-.066*x
   if(abs(x/154)**4+abs((y+.066*x)/93)**4>1||smear(x,y,'jam')<1)continue
   if(points.some(t=>Math.hypot(t.x-x,t.y-y)<1.15*(r+t.r)+2))continue
   points.push({id,lane,x,y,r})
   return
  }
  throw Error('No room for inclusion '+id)
 })
 return points
}
const positions=sites()
function scatter(top,paste,chosen){
 const m=builder()
 for(const {x,y,id,lane,r:radius} of positions){
  const r=radius*(.59+.47*noise(913+id))
  const kind=chosen[lane%chosen.length],angle=tau*noise(id*5+.9)
  const [,base,dark,light]=bits[kind].map((q,i)=>i?new T.Color(q):q)
  function dot(a,b,h,shade){
   const px=x+a*cos(angle)-b*sin(angle),py=y+a*sin(angle)+b*cos(angle)
   const surface=top(px,py)+max(0,smear(px,py,paste)-.42)
   m.vertex(px,py,surface+h,base.clone().lerp(shade>0?light:dark,clip(abs(shade))))
  }
  const variant=noise(581+id)
  if(kind==='olives'){
   m.ring(42,18,(t,v)=>{
    const a=(v*2-.5)*PI
    const u=.66+.31*cos(a)+.035*cos(3*t+id)
    dot(r*u*cos(t),.81*r*u*sin(t),r*(.216+.254*sin(a)+.041*cos(t)),.23*sin(a)-.56*max(0,-cos(a))+.13*sin(7*t+id))
   })
  }else if(kind==='petals'){
   m.ring(38,10,(t,v)=>{
    const q=1-v,u=q*cos(t),b=q*sin(t)
    const edge=1+.054*sin(6*t+id)-.22*max(0,cos(t*2))**24
    const fold=.22*b*b+.14*u+.11*abs(b)*sin(3*t+id)+.11*sin(3*u+id)
    dot(r*1.23*u*edge,r*.77*b*(.85+.25*u),r*(.16+fold+.12*q**4),.18+.39*u+.2*cos(7*t)*q)
   })
  }else if(kind==='walnuts'){
   // Two deeply cleft lobes, with amber pellicle caught in each valley.
   const broken=variant<.4
   for(const side of broken?[1]:[-1,1]){
    m.ring(40,15,(t,v)=>{
     const a=v*2.06-.49,q=cos(a),u=q*cos(t),b=q*sin(t)
     const groove=(7.8+3.2*variant)*u+side*(.4+.6*variant)+id+2.4*b+1.4*sin(3*u+side+id)
     const furrow=(.5+.5*cos(groove))**3
     const cleft=sin(6*t+id)*q*.065
     const w=(.49-.146*furrow+cleft)*b
     dot(r*(u*(1+.14*side)+.08*side),r*((broken?0:side*(.397+.084*cos(4*u)))+w+.11*u*u),
       r*(.16+(.42+.23*variant)*sin(a)+.086*cos(u*4+id)-.189*furrow),
       .45+.29*sin(a)-1.49*furrow+.18*cos(22*u+b*4))
    })
   }
  }else{
   const chip=kind==='chips',seed=kind==='pistachios'
   m.ring(chip?22:32,14,(t,v)=>{
    const a=v*2.07-.5,q=cos(a),u=q*cos(t),b=q*sin(t)
    if(chip){
     const w=.6*(1-v*.56)
     dot(r*(u*w+.18*v**4),r*b*w,r*(-.045+.97*v**1.25),-.36+.24*cos(t*3)+.37*v)
    }else if(seed){
     const nick=max(0,1-abs(b+.1*sin(4*u))*8)
     dot(.98*r*u,.58*r*b*(1+.31*u),r*(.207+.412*sin(a)-.09*nick),
         .38+.31*cos(u*6)+.22*sin(a)-.79*nick-.76*max(0,-b))
    }else{
     const pleat=.53*sin(13*u+id+b*5)+.34*cos(15*b+u*6)+.23*sin(t*6+id)
     const fold=max(0,pleat)*.17
     dot(r*(.74+.18*variant)*u*(1+.08*pleat),r*(.51+.13*variant)*b*(1-.12*pleat),
          r*(.149+.349*sin(a)-fold-.117*max(0,.93-2*q)),.03+.19*cos(3*t)-fold*4+.15*sin(a))
    }
   })
  }
 }
 return m.finish()
}

export function fillSheet(group){
 const select=k=>group.children.find(m=>m.userData.surface===k)
 const top=sampleSheet(select('tex_dough').geometry)
 const coatMesh=select('smear'),pieces=select('scatter')
 let last,combo
 function replace(mesh,geometry){
  mesh.geometry.dispose();mesh.geometry=geometry
 }
 return (state,phase)=>{
  const {paste,bits:chosen}=state
  coatMesh.visible=!!phase&&paste!=='none'
  pieces.visible=phase==='sprinkle'&&chosen.length>0
  if(coatMesh.visible&&last!==paste){
   replace(coatMesh,coat(top,paste))
   coatMesh.material.color.set(pastes[paste][1])
   const key=paste==='pistachioCream'?'PISTACHIO':paste.toUpperCase()
   coatMesh.material.defines={FILL_COAT:1,SPREAD:spreads.indexOf(paste)+1||8,[key]:1}
   coatMesh.material.needsUpdate=true
   last=paste
  }
  const signature=paste+':'+chosen.join()
  if(pieces.visible&&combo!==signature){
   replace(pieces,scatter(top,paste,chosen));combo=signature
  }
 }
}

// Use the same pigments, window and glint vocabulary as the plated toast.
export const miseShader=`
#ifdef FILL_COAT
 {
  vec3 p=vec3(1000.*pos.x,102.-1000.*pos.z,25.+40.*pos.x);
  float dust=bloom(.49*p)-.5;
  ${preserves}
  #ifdef PISTACHIO
    col*=vec3(1.03,1.08,.78);
    col+=vec3(.16,.12,.015)*light*smoothstep(.91,.96,spec);
    col*=1.-.38*smoothstep(.26,.42,dust);
  #endif
  #if defined(JAM) || defined(PRESERVE)
    col=mix(col,diffuseColor.rgb*(.62+.39*light+.25*dust),.26);
  #endif
  edge=.37;
  formN.xy*=.55;
 }
#endif
#ifdef SCATTER
 {
  float grain=bloom(pos*1360.);
  float fold=smoothstep(.14,.20,ndl);
  float gloss=smoothstep(.925,.94,spec+.054*grain);
  col*=.83+.16*fold+.065*grain;
  col+=light*vec3(.48,.32,.17)*(.12*gloss+.51*smoothstep(.979,.995,spec));
  edge=.46;
 }
#endif
`
