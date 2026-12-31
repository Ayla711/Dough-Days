// Millimetres in material space. The origin is the middle of the open
// sheet, +y is away from the baker. The roll is turned a quarter turn on
// the breadboard so its long axis becomes depth along the knife passes.
const {reduction}=require('./tomato.cjs')
const {sin,cos,sqrt,PI,abs,max,min,exp,hypot}=Math
const clamp=(x,l=0,h=1)=>min(h,max(l,x))
const ease=x=>clamp(x)**2*(3-2*clamp(x))
const noise=x=>{const y=sin(x*123.7+14)*1762.41;return y-Math.floor(y)}
const cuts=[[-1,0,0],[-21,.035,-.024],[-38.8,-.017,.026],[-62,.024,.008],[-81,-.027,-.033]]
const third=66
// Build the pool left by the back of a spoon. Each turn pushes up a bank,
// then pulls it into a long taper. The lower, earlier paths can still show
// through a thin return stroke. Coordinates and thickness are in millimetres.
const swipes=[
 // start, end, y at midspan, bow, tilt, width, weight, ridge side
 [-136,   92,  56, 29, .155, 28, .76,  1],
 [ 129, -135,  34, 26, .023, 29, .94,  1],
 [-142,   83,  13, 24,-.077, 31, .84, -1],
 [ 141, -134,  -5, 27, .107, 35,1.04,  1],
 [-119,  131, -31, 15, .031, 31, .91, -1],
 [ 104,  -97, -60, 12,-.067, 23, .72, -1],
 [ -51,   89, -38,-13, .055, 21, .96,  1]
]
const paint=swipes.map(([x0,x1,y,bow,tilt,w,h,sign])=>{
 const cx=(x0+x1)/2,rx=(x1-x0)/2
 return {cx,rx,y,bow,tilt,w,h,sign}
})
// Pieces of fruit caught under a translucent film. A sparse grid lets
// the mesh and the five knife-plane solvers sample the same fragments.
const pulpGrid=new Map()
for(let i=0;i<177;i++){
 const x=noise(i+.31)*330-165,y=noise(i+.45)*214-107
 const rx=1.6+noise(i+.63)**2*11,ry=(.137+.35*noise(i+.19))*rx
 const a=noise(i+.73)*1.65-.82
 const piece={x,y,rx,ry,c:cos(a),s:sin(a),h:.4+noise(i+.32)*.8}
 for(let u=Math.floor((x-rx)/16);u<=Math.floor((x+rx)/16);u++)
  for(let v=Math.floor((y-rx)/16);v<=Math.floor((y+rx)/16);v++){
   const key=32*v+u
   if(!pulpGrid.has(key))pulpGrid.set(key,[])
   pulpGrid.get(key).push(piece)
  }
}
function preserves(x,y){
 const group=pulpGrid.get(32*Math.floor(y/16)+Math.floor(x/16))
 let pulp=0
 if(group)for(const p of group){
  const a=x-p.x,b=y-p.y
  const u=(a*p.c+b*p.s)/p.rx,v=(b*p.c-a*p.s)/p.ry
  const kink=.45*u*u+.18*sin(4*u+p.c)+.13*cos(8*u+p.x)
  const d=1-u*u-(v-kink)**2*(1+.37*sin(7*u+p.c))
  if(d>0)pulp=max(pulp,ease(d*1.12)*(.58+.42*d)*p.h)
 }
 return pulp
}
const bell=t=>t>2.8||t< -2.8?0:exp(-t*t)
// Viscous spreads keep the returning knife mark. Preserves relax and
// pool, while the thinner curd spreads out to a broad, low edge.
const flows={
 jam:[1.03,1.046,.64,.02,-.82],preserve:[1.04,1,.69,-.046,.8],
 cheese:[.97,.98,1.03,.043,.52],peanut:[1,.95,.94,-.05,.77],
 sesame:[1,.97,.81,.066,-.24],pistachioCream:[.98,1,.85,-.046,-.54],
 chocolate:[1,1.01,1.01,.024,-.61],lemon:[1.05,1.04,.63,-.044,.39],
 tomato:[.997,.989,.83,-.035,.58]
}
function smear(x,y,kind,detail){
 if(kind==='none')return 0
 const gel=kind==='jam'||kind==='preserve'
 const thick=kind==='cheese'||kind==='peanut'
 const [sx,sy,hold,slant,turn]=flows[kind]
 const tomato=kind==='tomato'
 const fruit=tomato?reduction(x,y,detail):gel?preserves(x,y):0
 const u=x
 x=x/sx-10*turn*sin(.046*y+.5)
 y=y/sy+slant*u+7.7*turn*cos(.038*u+.017*y)
 const s=.027*x+.043*y, drift=sin(.037*y-.015*x)+.55*cos(s*1.9)
 const ripple=sin(.141*x+.192*y)+.65*cos(.293*y-.112*x)+.34*cos(.42*y+.39*x)
 // An irregular cushion, with thin translucent tails at the perimeter.
 const px=(x+3.6*drift+1.46*ripple+5*sin(.076*y)-3)/153
 const py=(y-3.4*drift-1.42*ripple-5*sin(.041*x)-.052*x)/92
 const cushion=ease((1-abs(px)**2.7-abs(py)**2.5)*3.4)
 const load=4.3+.57*sin(s)+.39*drift
 let height=load*cushion,groove=0
 for(const q of paint){
  const t=(x-q.cx+turn*q.y*.13)/q.rx
  if(t< -1.05||t>1.14)continue
  const v=(y-q.y-q.tilt*x+(q.bow+turn*9*sin(.12*q.y))*t*t+.71*drift+.36*ripple)/q.w
  const width=1-.24*t-.17*t*t
  const side=q.sign*v/width
  const d=1-side*side-(max(0,-.61-t)*2.52)**2-(max(0,t-.43)*1.5)**2
  if(d<=0)continue
  const edge=ease(d*2.06)
  const pull=(1-.32*t)*q.h
  const ridge=bell((side-.54+.067*sin(5*t))/.205)+.32*bell((side+.78)/.135)
  const knife=bell((side-.26)/.108)+.31*bell((side+.59)/.096)
  const stripe=.25*sin(17*side+.88*t)+.145*sin(37*side-2.1*t)
  const lift=(4.67+hold*(3.15*ridge-1.08*knife+stripe))*pull
  height+=edge*(lift-height*.84)
  groove+=edge*(ridge-knife*.77-groove)
 }
 if(height<.001)return 0
 const velvet=thick?1.13:gel?.93:kind==='lemon'?.87:1.01
 const feather=ease(height/2.6)
 const h=tomato ? .83*height+feather*(2.24*fruit+.29*ripple+.26*drift)
               :velvet*height+feather*(1.39*fruit+.16*ripple+.32*drift)
 if(detail){detail[0]=fruit;detail[1]=groove}
 return max(0,h)
}
const {scatter}=require('./handful.cjs')
const folds=[[-202,-third],[-third,third],[third,202]]
const falloff=y=>exp(-y*y)
function fold(x,y,lift=0){
 const lane=x < -third ? 0 : x>third ? 2 : 1
 // Material on the two outer thirds turns face down. The left face
 // meets the centre; the right comes to rest on its back.
 const u=lane===0?-2*third-x:lane===2?2*third-x:x
 const layer=lane===1?0:lane===0?1:2
 const side=layer===0?1:-1
 const h=(layer-1)*25.2+side*(11.3+min(1.25,lift*.25))
 const w=clamp(u/third,-1,1)
 return {lane,layer,side,w,h,y}
}

// Match the Archimedean centreline of the Roll mesh in shaping.py.
// Invert arc length, not angle: the short inner turn consumes less sheet.
const spin=4.12*PI,k=67/spin
const arc=r=>(r*hypot(r,k)+k*k*Math.asinh(r/k))/(2*k)
const start=arc(12.6),length=arc(79.6)-start
function roll(y){
 const v=clamp((140-y)/280),s=start+v*length
 let r=sqrt(12.6**2+v*(79.6**2-12.6**2))
 for(let j=0;j<3;j++)r-=(arc(r)-s)*k/hypot(r,k)
 return {r,a:-.92-(79.6-r)/k}
}
function carry(x,y,lift=0){
 const {w,h,lane,layer,side}=fold(x,y,lift)
 const {r,a}=roll(y)
 // Offset along the normal of the rolled strip rather than radial stacking.
 const an=a-Math.atan(k/r)
 const u=r*cos(a)-h*.403*cos(an),v=r*sin(a)-h*.403*sin(an)
 const pinch=1-.53*falloff(hypot(u,v)/20)
 const twist=.16*sin(-.021*w*112+.36)-.09*w
 const along=w*112
 const across=pinch*(u*cos(twist)-v*sin(twist))*(1-.061*w**4)+4.2*sin(.035*along)+.038*along
 const up=pinch*(v*cos(twist)+u*sin(twist))*(1-.078*w**4)+2.3*sin(.051*along-.46)+1.48*sin(.07*across+.024*along)
 const rolled={x:along,y:across,z:clamp(67+.89*up,7,123)}
 const folded={x:56*w+5.8*sin(.028*y+.041*(h+25.2))-.073*y,y:y+.146*(h+25.2),z:clamp((h+37)*1.41,2,101)}
 // Shape the risen roll into the same tapered loaf as loaf.py. In these
 // coordinates z is height and d is the length of loaf normal to a cut.
 const d=102*w+2.25*sin(.039*y+.74*lane)+1.25*sin(.06*u)
 const scale=sqrt(max(.04,1-(abs(d)/110)**2.7))
 const bx=clamp(across/84,-.94,.94)
 const ceiling=95*sqrt(max(.06,1-bx*bx)) + 5
 const z=clamp(45+up*(up<0?.528:.65)+1.9*sin(.04*across+.031*d),8,ceiling-3)
 // Local crumpling at a tuck is shared by the filling and the kernel.
 const crease=.83*sin(.166*across+.084*up+.039*d)+.55*sin(.293*up-.095*d)+.27*cos(.51*up+.19*across)
 const baked={x:(bx*99-4+crease)*scale+2.2*sin(.085*d),
  z:(z+crease*.67+1.3*cos(.098*across-.107*up+.044*d))*scale+2*(1-scale),d}
 return {folded,rolled,baked,lane,layer,side}
}
// Construct a local ellipsoid for each piece. Its long axis follows the
// transformed tangent of the original piece, its short axis the sheet normal.
const vec=({x,z,d})=>[x,z,d]
const sub=(a,b)=>a.map((v,j)=>v-b[j])
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0)
const norm=v=>v.map(x=>x/max(1e-8,hypot(...v)))
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x]
function bind(site,paste){
 const {x,y,r,angle}=site
 const extent=[r,r*site.b,r*site.h]
 const depth=smear(x,y,paste)+extent[2]
 const path=carry(x,y,depth)
 const origin=vec(path.baked)
 const dx=sub(vec(carry(x+.03,y,depth).baked),origin)
 const dy=sub(vec(carry(x,y+.03,depth).baked),origin)
 const e=norm(dx.map((u,i)=>cos(angle)*u+sin(angle)*dy[i]))
 const g=norm(cross(dx,dy)),f=norm(cross(g,e))
 const axes=[e,f,g].map((v,i)=>v.map(u=>u*extent[i]))
 return {...site,...path,axes}
}
function hit(piece,pass,plane=cuts[pass]){
 const [depth,slope,tilt]=plane,n=[-slope,-tilt,1]
 const {x,z,d}=piece.baked
 const delta=depth+slope*x+tilt*(z-43)-d
 const m=piece.axes.map(a=>dot(n,a)),m2=dot(m,m)
 if(m2<.0001||delta*delta>=m2)return null
 const center=vec(piece.baked).map((v,j)=>v+delta*dot(m,piece.axes.map(a=>a[j]))/m2)
 // Orthogonal projection onto the intersection plane in unit-sphere
 // space, followed by the physical covariance in the cut's UV frame.
 const [ex,ez]=[0,1].map(j=>piece.axes.map(a=>a[j]))
 const cov=(u,v)=>(1-delta*delta/m2)*(dot(u,v)-dot(u,m)*dot(v,m)/m2)
 const xx=cov(ex,ex),xz=cov(ex,ez),zz=cov(ez,ez)
 const mid=(xx+zz)/2,diff=hypot((xx-zz)/2,xz)
 return {id:piece.id,kind:piece.kind,x:center[0],z:center[1],a:sqrt(max(0,mid+diff)),
  b:sqrt(max(0,mid-diff)),angle:.5*Math.atan2(2*xz,xx-zz),pass}
}

// Intersect the three deformed smear surfaces with each actual sloping
// knife plane. Only the coated parts of each stroke leave a ribbon.
function seams(pass,paste,plane=cuts[pass]){
 if(paste==='none')return []
 const [depth,slope,tilt]=plane,lines=[]
 for(const [left,right] of folds){
  let line=[]
  const finish=()=>{if(line.length>2)lines.push(line);line=[]}
  for(let y=110;y>=-112;y--){
   const sample=x=>{
    const p=carry(x,y,smear(x,y,paste)*.5).baked
    return {...p,distance:p.d-depth-slope*p.x-tilt*(p.z-43)}
   }
   let lo=left+.001,hi=right-.001
   const first=sample(lo).distance,second=sample(hi).distance
   if(first*second>0){finish();continue}
   for(let n=0;n<13;n++){
    const x=(lo+hi)*.5
    if(sample(x).distance*first>0)lo=x
    else hi=x
   }
   const x=(lo+hi)*.5,amount=smear(x,y,paste)
   if(amount<.36){finish();continue}
   const p=sample(x)
   line.push({x:p.x,z:p.z,w:amount*.153,source:[x,y],error:abs(p.distance)})
  }
  finish()
 }
 return lines
}
const {simulate}=require('./ferment.cjs')
const trails=new Map(),proofs=new Map()
function proof(state){
 const key=JSON.stringify([state.paste,state.bits,state.toss,state.moves])
 if(!proofs.has(key)){
  if(proofs.size>=5)proofs.delete(proofs.keys().next().value)
  proofs.set(key,simulate(state,scatter(state),{bind,smear,carry}))
 }
 return proofs.get(key)
}
function streams(paste,frame,plane){
 const key=plane.join()+':'+paste
 if(!trails.has(key)){
  if(trails.size>=72)trails.delete(trails.keys().next().value)
  trails.set(key,seams(null,paste,plane))
 }
 const [sx,sz]=frame.scale
 return trails.get(key).map(line=>line.map(p=>({
  ...p,x:p.x*sx,z:p.z*sz,w:frame.thickness(...p.source,p.w)
 })))
}
function crossSection(state,t,depth){
 const frame=proof(state).at(t)
 const pieces=frame.kernels.map(p=>hit(p,-1,[depth*frame.scale[2],0,0])).filter(Boolean)
 return {...frame,pieces,lines:streams(state.paste,frame,[depth,0,0])}
}
function section(slot,state){
 const pass={crumbLoaf:0,crumbBack:0,crumbFront:1}[slot]??Number(slot.slice(-1))
 const frame=proof(state).final
 const pieces=frame.kernels.map(p=>hit(p,pass)).filter(Boolean)
 return {pass,pieces,lines:streams(state.paste,frame,cuts[pass])}
}
module.exports={cuts,scatter,smear,bind,hit,section,carry,noise,proof,crossSection}
