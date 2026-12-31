// A material grid follows each of the three folded sheets. Lengths in mm.
// Moving a parcel here changes its thickness at the knife as well as in
// the bowl. Time is a normalised proof, not a real-world baking clock.
const {min,max,sqrt,abs,hypot,sin,cos}=Math
const steps=48, pitch=6, cols=66,rows=40,count=cols*rows
const clamp=(x,a,b)=>min(b,max(a,x))
const mobility={jam:.64,preserve:.53,lemon:.95,tomato:.42,chocolate:.26,cheese:.19,pistachioCream:.27,peanut:.14,sesame:.32}
const ease=t=>t*t*(3-2*t)
function growth(t){
 const v=ease(t)
 return [.845+.155*v,.69+.31*v,.87+.13*v]
}
const cell=(x,y)=>clamp(Math.floor(x/pitch+33),0,cols-1)+cols*clamp(Math.floor(y/pitch+20),0,rows-1)
function sample(a,x,y){
 const u=clamp(x/pitch+32.5,0,cols-1.001),v=clamp(y/pitch+19.5,0,rows-1.001)
 const i=Math.floor(u),j=Math.floor(v),k=i+j*cols,f=u-i,g=v-j
 return (1-g)*((1-f)*a[k]+f*a[k+1])+g*((1-f)*a[k+cols]+f*a[k+cols+1])
}
const field=()=>new Float64Array(count)
function film(paste,smear,carry){
 const mass=field(),height=field(),head=field(),next=field(),vx=field(),vy=field()
 // Transport two passive coordinates along with the sauce so the
 // highlights and bits of fruit move with their local parcel.
 const x0=field(),y0=field(),sumX=field(),sumY=field()
 const free=mobility[paste]||0
 const active=[]
 if(free)for(let k=0;k<count;k++){
  const x=(k%cols-32.5)*pitch,y=(Math.floor(k/cols)-19.5)*pitch
  mass[k]=smear(x,y,paste)
  if(mass[k]>.04){
   x0[k]=x;y0[k]=y
   height[k]=carry(x,y,mass[k]/2).baked.z
   active.push(k)
  }
 }
 const initial=mass.slice()
 // Each shared face is visited exactly once. Limit the outgoing volume
 // to 19% per face so four neighbours can never overdraw a cell.
 function transfer(i,j,velocity){
  const drop=head[i]-head[j]
  const q=clamp(drop*free*.091,-.19*mass[j],.19*mass[i])
  const src=q>0?i:j
  const dx=q*x0[src],dy=q*y0[src]
  sumX[i]-=dx;sumX[j]+=dx;sumY[i]-=dy;sumY[j]+=dy
  next[i]-=q;next[j]+=q
  velocity[i]+=q;velocity[j]+=q
 }
 function step(pieces,s){
  if(!free)return
  vx.fill(0);vy.fill(0)
  const area=s[0]*s[2]
  for(const i of active)head[i]=mass[i]/area+.135*height[i]*s[1]
  // A piece squeezes the film around its current footprint. The local
  // sheet tangents are also used to drag it with the resulting flux.
  for(const p of pieces){
   const k=cell(p.u,p.v)
   for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){
    const i=k+a+b*cols
    if(i<0||i>=count||Math.floor(i%cols/22)!==p.lane)continue
    const dx=(i%cols-32.5)*pitch-p.u,dy=(Math.floor(i/cols)-19.5)*pitch-p.v
    head[i]+=max(0,1-(dx*dx+dy*dy)/(p.r+6)**2)*p.r*p.h*1.45
   }
  }
  next.set(mass)
  for(const i of active){sumX[i]=mass[i]*x0[i];sumY[i]=mass[i]*y0[i]}
  for(const k of active){
   // No flux through the dry border or directly across a folded edge.
   if(k%22!==21&&initial[k+1]>.04)transfer(k,k+1,vx)
   if(initial[k+cols]>.04)transfer(k,k+cols,vy)
  }
  for(const p of pieces){
   const h=sample(mass,p.u,p.v)
   if(h<.1)continue
   const factor=.5*pitch/(h+.8)
   p.du=sample(vx,p.u,p.v)*factor
   p.dv=sample(vy,p.u,p.v)*factor
  }
  for(const i of active)if(next[i]>1e-6){
   x0[i]=sumX[i]/next[i];y0[i]=sumY[i]/next[i]
  }
  mass.set(next)
 }
 function drift(){
  const u=new Float32Array(count),v=new Float32Array(count)
  for(const i of active){
   u[i]=x0[i]-(i%cols-32.5)*pitch
   v[i]=y0[i]-(Math.floor(i/cols)-19.5)*pitch
  }
  return {u,v}
 }
 return {mass,initial,step,drift}
}
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const vec=p=>[p.x,p.z,p.d]
const diff=(a,b)=>a.map((v,i)=>v-b[i])
const support=(p,n)=>sqrt(p.axes.reduce((s,a)=>s+dot(a,n)**2,0))
// A separating direction from the inverse summed ellipsoid covariance.
// The support distances along this direction give a conservative contact,
// so oblong kernels can pass side by side without a sphere-sized gap.
function contact(a,b){
 const x=b.pos[0]-a.pos[0],y=b.pos[1]-a.pos[1],z=b.pos[2]-a.pos[2]
 if(x*x+y*y+z*z>(a.r+b.r+.2)**2)return null
 const [A,B,C,D,E,F]=a.cov.map((n,i)=>n+b.cov[i])
 const n=[(D*F-E*E)*x+(C*E-B*F)*y+(B*E-C*D)*z,
          (C*E-B*F)*x+(A*F-C*C)*y+(B*C-A*E)*z,
          (B*E-C*D)*x+(B*C-A*E)*y+(A*D-B*B)*z]
 const norm=hypot(...n)
 if(norm<1e-8)n[0]=1
 else for(let i=0;i<3;i++)n[i]/=norm
 const depth=support(a,n)+support(b,n)+.14-(n[0]*x+n[1]*y+n[2]*z)
 return depth>1e-5?{n,depth}:null
}
function kernel(site,paste,bind,carry){
 const p=bind(site,paste),origin=vec(p.baked),s=growth(0)
 const tangent=(x,y)=>diff(vec(carry(x,y).baked),vec(carry(p.x,p.y).baked))
 const axis=(x,y)=>{
  const d=tangent(x,y),l=max(.05,hypot(...d))
  return d.map(v=>v/l)
 }
 const cov=[[0,0],[0,1],[0,2],[1,1],[1,2],[2,2]].map(([i,j])=>p.axes.reduce((sum,a)=>sum+a[i]*a[j],0))
 return {...p,cov,origin,pos:origin.map((v,j)=>v*s[j]),inv:1/(p.r**3*p.h*p.b),
         u:p.x,v:p.y,du:0,dv:0,dx:axis(p.x+.03,p.y),dy:axis(p.x,p.y+.03)}
}
function confine(p,s){
 const v=p.pos,r=p.cov
 // Preserve a layer of dough between inclusions and the loaf skin.
 const depth=clamp(v[2]/s[2],-103+sqrt(r[5]),103-sqrt(r[5]))
 const taper=sqrt(max(.04,1-(abs(depth)/110)**2.7))
 const width=max(8,98*taper*s[0]-sqrt(r[0])-1)
 v[2]=depth*s[2]
 v[0]=clamp(v[0],-width,width)
 const h=97*taper*s[1]*sqrt(max(.1,1-(v[0]/(100*taper*s[0]))**2))
 const base=1+sqrt(r[3])
 v[1]=clamp(v[1],base,max(base,h-base))
}
function settle(pieces,s,events){
 for(let pass=0;pass<32;pass++){
  let residual=0
  for(const a of pieces)confine(a,s)
  for(let i=0;i<pieces.length;i++)for(let j=i+1;j<pieces.length;j++){
   const a=pieces[i],b=pieces[j],push=contact(a,b)
   if(!push)continue
   const {n,depth}=push,f=a.inv/(a.inv+b.inv)
   if(depth>.005)events.add(i*256+j)
   residual=max(residual,depth)
   for(let l=0;l<3;l++){
    a.pos[l]-=n[l]*depth*f;b.pos[l]+=n[l]*depth*(1-f)
   }
  }
  if(residual<.001)break
 }
}
function simulate(state,sites,model){
 const pieces=sites.map(p=>kernel(p,state.paste,model.bind,model.carry))
 const sauce=film(state.paste,model.smear,model.carry)
 const frames=[],contacts=new Set()
 for(let i=0;i<=steps;i++){
  const t=i/steps,s=growth(t),prev=growth((i-1)/steps),now=new Set()
  if(i){
   sauce.step(pieces,s)
   for(const p of pieces){
    // Nonuniform expansion of trapped gas shears neighbouring layers.
    // Overdamped motion in the crumb, advected by local sauce velocity.
    const [x,z,d]=p.origin
    const gas=[sin(.083*z+.043*d),cos(.063*x-.07*d),sin(.056*x+.08*z)]
    // The three tucks release at different times. Gas expands first in
    // the warmer pockets, then the surrounding dough catches up.
    const wave=.5*(cos(2*Math.PI*ease((i-1)/steps))-cos(2*Math.PI*ease(t)))
    const slip=[sin(.076*p.y+.039*p.x),.84*cos(.064*p.x-.031*p.y),sin(.068*p.x+.042*p.y)]
    for(let j=0;j<3;j++){
     const current=p.pos[j]/prev[j]
     const strain=5.6*wave*slip[j]+3.6*gas[j]*(ease(t)-ease((i-1)/steps))
     const drag=.57*(p.du*p.dx[j]+p.dv*p.dy[j])
     p.pos[j]=s[j]*(current+strain+drag+.017*(p.origin[j]-current))
    }
    p.du=p.dv=0
   }
  }
  settle(pieces,s,now)
  for(const k of now)contacts.add(k)
  const centres=pieces.map(p=>{
   const shift=p.pos.map((v,j)=>v/s[j]-p.origin[j])
   p.u=clamp(p.x+dot(shift,p.dx)*.62,p.lane*132-197,p.lane*132-67)
   p.v=clamp(p.y+dot(shift,p.dy)*.46,-115,115)
   return p.pos.slice()
  })
  frames.push({centres,...sauce.drift(),mass:new Float32Array(sauce.mass),pairs:[...now],contacts:contacts.size})
 }
 function at(t){
  const u=clamp(t,0,1)*steps,lo=Math.floor(u),f=u-lo,a=frames[lo],b=frames[min(steps,lo+1)]
  const mix=(x,y)=>x+f*(y-x)
  const kernels=pieces.map((p,i)=>{
   const [x,z,d]=a.centres[i].map((v,j)=>mix(v,b.centres[i][j]))
   return {...sites[i],folded:p.folded,rolled:p.rolled,baked:{x,z,d},axes:p.axes}
  })
  function thickness(x,y,h){
   const initial=sample(sauce.initial,x,y)
   if(initial<.04)return h
   const mass=mix(sample(a.mass,x,y),sample(b.mass,x,y))
   return h*(mass+.24)/(initial+.24)
  }
  function origin(x,y){
   return [x+mix(sample(a.u,x,y),sample(b.u,x,y)),y+mix(sample(a.v,x,y),sample(b.v,x,y))]
  }
  return {kernels,thickness,origin,scale:growth(t),contacts:a.contacts}
 }
 return {frames,at,final:at(1)}
}
module.exports={simulate,growth,contact}
