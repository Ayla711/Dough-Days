// Coordinates are millimetres on the unfolded sheet. Reserve, sample and
// cut the same patches of reduced flesh, tomato seeds and bruised basil.
const {sin,cos,abs,max,min,floor}=Math
const clamp=x=>min(1,max(0,x))
const ramp=x=>{x=clamp(x);return x*x*(3-2*x)}
const grid=new Map()
let seed=931742
const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
function add(kind,x,y,r,b,angle){
 const p={kind,x,y,r,b,c:cos(angle),s:sin(angle),tear:random()*6.28,lift:.54+random()*.62}
 const reach=r*1.42
 for(let i=floor((x-reach)/16);i<=floor((x+reach)/16);i++)
  for(let j=floor((y-reach)/16);j<=floor((y+reach)/16);j++){
   const key=32*j+i
   if(!grid.has(key))grid.set(key,[])
   grid.get(key).push(p)
  }
}
for(let i=0;i<312;i++){
 const x=random()*316-158,y=random()*196-98
 const r=3.2+random()**1.7*10.2
 const angle=(random()-.5)*1.74+.26*sin(.053*x)
 add(0,x,y,r,r*(.32+.44*random()),angle)
 if(random()<.18)add(1,x+.52*r,y-1.7,1.25+random()*.62,.74,angle+random())
 if(random()<.14){
  const n=random()<.37?3:1
  for(let k=0;k<n;k++)add(-1,x-6+14*random(),y-8+16*random(),2.2+random()*2.9,1.08+.88*random(),random()*3.14)
 }
}
function reduction(x,y,detail){
 let meat=0,leaf=0
 const group=grid.get(32*floor(y/16)+floor(x/16))
 if(group)for(const p of group){
  const a=x-p.x,b=y-p.y
  const u=(a*p.c+b*p.s)/p.r,v=(b*p.c-a*p.s)/p.b
  if(abs(u)>1.24||abs(v)>1.34)continue
  if(p.kind){
   const d=p.kind>0?1-u*u-v*v*(1+.31*u):1-abs(u)**1.4-abs(v+.27*sin(u*4+p.tear))**1.6
   if(d>0&&d>abs(leaf))leaf=d*p.kind
  }else{
   // Rounded diced corners, one torn side and a soft centre. Larger
   // fragments keep their shape while the spoon flattens their tops.
   const edge=.14*sin(5*u+p.tear)+.11*cos(4*v-p.tear)
   const d=1-abs(u)**2.45-abs(v+.17*sin(3.7*u+p.tear))**2.15+edge
   if(d>0)meat=max(meat,ramp(1.54*d)*(.74+.26*d)*p.lift)
  }
 }
 if(detail)detail[2]=leaf
 return meat
}
module.exports={reduction}
