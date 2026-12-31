// All distances are in mm on the unfolded sheet. One recipe and one toss
// yield a stable set of pieces, shared by prep, picking, export and cutting.
const {abs,cos,sin,hypot,PI,sqrt,max,min}=Math
const tau=2*PI
const portions={
 // number, minimum long radius, variation, aspect, variation, half height
 petals:     [24, 7.0,8.7,.55,.27,.12],
 walnuts:    [34, 6.1,7.2,.56,.25,.34],
 cranberries:[31, 5.4,5.3,.63,.31,.34],
 chips:      [49, 4.3,2.9,.88,.10,.58],
 olives:     [23, 6.7,4.3,.72,.22,.29],
 pistachios: [39, 5.9,5.1,.44,.22,.38],
 raisins:    [36, 5.4,5.5,.48,.33,.43]
}
function rng(seed){
 return ()=>{
  seed=(Math.imul(1664525,seed)+1013904223)>>>0
  return seed/4294967296
 }
}
function shape(kind,random){
 const [,lo,span,aspect,wide,height]=portions[kind]
 const variant=random(),seed=random()*tau,stain=random(),chipped=random()<.23
 const small=chipped&&['walnuts','petals','pistachios','cranberries'].includes(kind)
 const r=(lo+span*random()**.86)*(small?.57:1)
 let b=aspect+wide*random(),h=height*(.78+.41*random())
 if(kind==='walnuts'&&variant<.47)b*=.69
 if(kind==='chips'&&variant<.32){b*=.77;h*=1.19}
 return {kind,r,b,h,seed,variant,stain,small}
}
// The support of an ellipse in the direction of a neighbouring centre.
// Slivers can lie side by side without allocating a full disc to each one.
function support(p,dx,dy){
 const u=dx*cos(p.angle)+dy*sin(p.angle)
 return p.r*sqrt(p.b**2+(1-p.b**2)*u*u)
}
function gap(p,q,dx,dy){
 return support(p,dx,dy)+support(q,dx,dy)+.62
}
function separate(p,q){
 const dx=q.x-p.x,dy=q.y-p.y,d=hypot(dx,dy)
 return d>0&&d>=gap(p,q,dx/d,dy/d)
}
function inside(p){
 const {x,y,r}=p
 return (abs(x)/(186-r))**3.3+(abs(y)/(119-r))**3.3<=1
}
function layout(kinds,toss){
 let seed=(kinds.length===1?879579:1159398)+toss*31091
 for(const k of kinds.join('/'))seed=Math.imul(seed^k.charCodeAt(0),16777619)
 const rand=rng(seed),sym=()=>rand()*2-1,normal=()=>sym()+sym()+sym()
 const plan=kinds.flatMap(kind=>{
  const n=Math.round(portions[kind][0]*(.91+.19*rand())/kinds.length)
  return Array.from({length:n},()=>shape(kind,rand))
 })
 for(let i=plan.length-1;i>0;i--){
  const j=Math.floor(rand()*(i+1))
  ;[plan[i],plan[j]]=[plan[j],plan[i]]
 }
 // Several brief releases from a moving hand, followed by stray pieces.
 // Each has its own centre, radius, direction of travel and number of seeds.
 const drops=[]
 const lean=.23*sym()
 for(let j=0;j<5;j++){
  let x,y
  for(let i=0;i<24;i++){
   x=103*sym();y=50*sym()+x*lean
   if(drops.every(d=>hypot(d.x-x,d.y-y)>67))break
  }
  drops.push({x,y,a:lean+.76*sym(),along:15+25*rand(),across:9+14*rand()})
 }
 const out=[]
 for(const p of plan){
  p.id=out.length
  p.angle=tau*rand()
  // A few companions land against the preceding piece. Do not fill
  // every remaining hole as the number of pieces increases.
  const neighbour=out.length&&rand()<(p.small?.62:.31)?out[out.length-1]:null
  const drop=drops[Math.floor(5*rand()**1.54)]
  const loose=rand()<.24
  for(let attempt=0;attempt<250;attempt++){
   if(neighbour&&attempt<10){
    const a=tau*rand(),dx=cos(a),dy=sin(a)
    const distance=gap(p,neighbour,dx,dy)+rand()**2*3.5
    p.x=neighbour.x+distance*dx;p.y=neighbour.y+distance*dy
   }else if(loose||attempt>26){
    p.x=143*sym();p.y=80*sym()+lean*p.x
   }else{
    const u=normal()*drop.along,v=normal()*drop.across
    p.x=drop.x+u*cos(drop.a)-v*sin(drop.a)
    p.y=drop.y+u*sin(drop.a)+v*cos(drop.a)
   }
   if(!inside(p)||(abs(p.x)/155)**2.6+(abs(p.y)/92)**2.6>1)continue
   if(out.every(q=>separate(p,q))){out.push(p);break}
  }
 }
 return out
}
const cache=new Map()
function scatter({bits,moves,toss=0}){
 if(!bits.length)return []
 const key=bits.join('/')+'#'+toss
 if(!cache.has(key)){
  if(cache.size>=36)cache.delete(cache.keys().next().value)
  cache.set(key,layout(bits,toss))
 }
 return cache.get(key).map(p=>{
  const [x,y]=moves?.[p.id]||[p.x,p.y]
  return {...p,x,y}
 })
}
function fits(state,id,x,y){
 const pieces=scatter(state)
 if(!pieces[id])return false
 const target={...pieces[id],x,y}
 return inside(target)&&pieces.every(q=>q.id===id||separate(target,q))
}
module.exports={scatter,fits,separate,inside}
