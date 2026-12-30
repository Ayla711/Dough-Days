// Millimetres in material space. The origin is the middle of the open
// sheet, +y is away from the baker. The roll is turned a quarter turn on
// the breadboard so its long axis becomes depth along the knife passes.
const {sin,cos,sqrt,PI,abs,max,min,exp,hypot}=Math
const clamp=(x,l=0,h=1)=>min(h,max(l,x))
const ease=x=>clamp(x)**2*(3-2*clamp(x))
const noise=x=>{const y=sin(x*123.7+14)*1762.41;return y-Math.floor(y)}
const cuts=[[-1,0,0],[-21,.035,-.024],[-38.8,-.017,.026],[-62,.024,.008],[-81,-.027,-.033]]
const third=66
const butterKnife=[
 // start, end, centre, half width, speed, sideways drift
 [-123,137, 74,21,.079, 7],
 [ 155,-150,43,29,.036,-6],
 [-165,149,  7,28,-.043,6],
 [ 165,-151,-25,30,-.088,8],
 [-132,147,-63,26,-.034,-6],
 [ 112,-109,-87,14,-.041,-4]
]
// Each pull has a deep start, a soft core and a raised, feathered lip.
function smear(x,y,kind){
 if(kind==='none')return 0
 const gel=kind==='jam'||kind==='preserve'
 const thick=kind==='cheese'||kind==='peanut'
 const ruffle=.63*sin(.23*x+.08*y)+.37*cos(.056*x-.41*y)+.28*cos(.63*y+.39*x)
 let height=0
 for(let i=0;i<butterKnife.length;i++){
  const [left,right,mid,w,slope,arch]=butterKnife[i],u=(x-left)/(right-left)
  if(u<-.03||u>1.065)continue
  const shift=arch*sin(PI*u)+.016*x*sin(.034*x+i)+slope*x+ruffle*.88
  const across=(y-mid-shift)/w
  const taper=(max(.073-u,0)*10.1)**2+(max(0,u-.76)*3.62)**2
  const edge=1-across**2-taper
  if(edge<=0)continue
  const pressure=ease(edge*2.48)*(.96-.42*u+.14*sin(7*u+i))
  const rim=exp(-(((edge-.34)*6)**2))
  const groove=.35*sin(13*across+i+u*3)+.21*cos(23*across+sin(4*u))+.13*cos(38*across)
  const stroke=pressure*((thick?5.5:4.7)+(thick?1.3:.78)*groove+1.4*rim)
  height=max(height,stroke)+min(height,stroke)*.108
 }
 if(!height)return 0
 const pulp=max(0,.63*cos(.29*x+.19*y)+.54*sin(.17*y-.12*x)+.41*cos(.53*y))
 const pressure=1-.23*max(0,cos(.053*x+.042*y)+.81*sin(.064*y-.04*x)+.44*sin(.15*x))
 return height*pressure+ease(height/2)*((gel?1.28:.22)*pulp+.26*ruffle)
}

// Generate the actual sprinkle coordinates only once. Size, fall angle
// and location survive a camera change or a change of dough flavour.
function scatterSites(seed=0){
 const out=[]
 for(let i=0;i<42;i++){
  const r=5.7+6.35*noise(i+seed*752+.7)**1.3
  for(let attempt=0;attempt<650;attempt++){
   const k=i*823+attempt+seed*53191
   const x=147*(2*noise(k)-1)+4,y=85*(2*noise(k+31111)-1)-.04*x
   if(smear(x,y,'jam')<1.8||out.some(p=>hypot(x-p.x,y-p.y)<1.15*(r+p.r)+.35))continue
   out.push({id:i,x,y,r,angle:2*PI*noise(k+148),lane:i%2})
   break
  }
 }
 return out
}
const sites=scatterSites()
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
const dimensions={
 petals:[1.08,.70,.13],walnuts:[1.02,.81,.39],pistachios:[.97,.55,.34],
 cranberries:[.86,.61,.33],raisins:[.86,.57,.34],olives:[.98,.85,.24],chips:[.63,.59,.48]
}
function scatter(state){
 if(!state.bits.length)return []
 return sites.map(p=>{
  const [x,y]=state.moves?.[p.id]||[p.x,p.y]
  return {...p,x,y,kind:state.bits[p.lane%state.bits.length]}
 })
}
// Construct a local ellipsoid for each piece. Its long axis follows the
// transformed tangent of the original piece, its short axis the sheet normal.
const vec=({x,z,d})=>[x,z,d]
const sub=(a,b)=>a.map((v,j)=>v-b[j])
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0)
const norm=v=>v.map(x=>x/max(1e-8,hypot(...v)))
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x]
function bind(site,paste){
 const {kind,x,y,r,angle}=site
 const extent=dimensions[kind].map(k=>k*r)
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
function hit(piece,pass){
 const [depth,slope,tilt]=cuts[pass],n=[-slope,-tilt,1]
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
function seams(pass,paste){
 if(paste==='none')return []
 const [depth,slope,tilt]=cuts[pass],lines=[]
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
   line.push({x:p.x,z:p.z,w:amount*.209,source:[x,y],error:abs(p.distance)})
  }
  finish()
 }
 return lines
}
const trails=new Map()
function section(slot,state){
 const pass={crumbLoaf:0,crumbBack:0,crumbFront:1}[slot]??Number(slot.slice(-1))
 const pieces=scatter(state).map(site=>hit(bind(site,state.paste),pass)).filter(Boolean)
 const key=pass+':'+state.paste
 if(!trails.has(key))trails.set(key,seams(pass,state.paste))
 return {pass,pieces,lines:trails.get(key)}
}
module.exports={cuts,sites,scatter,smear,bind,hit,section,carry,noise}
