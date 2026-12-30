// The millimetre coordinates here are shared with bread.py. Intersect the
// inclusions with the actual knife planes, including the underside of the slice.
const {createCanvas} = require('@napi-rs/canvas')
const fs = require('node:fs')
const {PI, sin, cos, sqrt, abs, max, min, exp} = Math, TAU=2*PI
let seed, ctx, sheet
function rnd(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
const pick=(a,b)=>a+(b-a)*rnd()
const oven={faces:{},scores:[]}
function paper(w,h,col,n){
  seed=n
  sheet=createCanvas(w,h);ctx=sheet.getContext('2d')
  ctx.fillStyle=col;ctx.fillRect(0,0,w,h)
}
function finish(name,grain){
  const {width:w,height:h}=sheet
  const px=ctx.getImageData(0,0,w,h),a=px.data
  for(let i=0;i<a.length;i+=4){
    const v=grain*(rnd()+rnd()-1)
    for(let j=i;j<i+3;j++)a[j]+=v
  }
  ctx.putImageData(px,0,0)
  fs.writeFileSync('textures/'+name+'.jpg',sheet.toBuffer('image/jpeg',name==='country'?95:93))
}
function oval(x,y,w,h,a,c){
  ctx.beginPath();ctx.ellipse(x,y,w,h,a,0,TAU);ctx.fillStyle=c;ctx.fill()
}
function line(points,c,w){
  ctx.beginPath()
  for(const [x,y] of points)ctx.lineTo(x,y)
  ctx.lineWidth=w;ctx.strokeStyle=c;ctx.lineJoin='round';ctx.lineCap='round';ctx.stroke()
}
// kind, x, height, position along loaf, three radii, tilt. The same recipe
// persists when the unserved loaf moves to the right hand board.
const recipe=[
 ['berry',-82,22,1,4.5,2.5,5,.52],['berry',-65,35,-3,5.9,2.9,7,.66],
 ['berry',-58,37,1,2.8,2.1,5,.34],['berry',-33,64,-1,5.1,4.4,6,.35],
 ['nut',12,78,2,9.4,4.9,8,-.37],['nut',20,82,-1,3,1.9,4,.26],
 ['berry',40,39,1,3.8,5.9,6,.1], ['nut',74,19,-4,7.2,3.4,7,.48],
 ['nut',-6,28,4.7,3.7,2,5,.17],['berry',-23,57,-5.7,2.3,1.4,6,.36],
 ['berry',-83,20,-19,3.6,2.9,5,.42],['berry',-58,36,-22,5.4,4.2,5,.61],
 ['berry',-50,40,-25,2.9,2.2,6,.08],['nut',-32,69,-24,6.5,3.6,5,.29],
 ['berry',-7,82,-23,4.4,3.9,6,-.45],['nut',39,67,-20,9,5.2,7,-.24],
 ['nut',48,69,-23,2.6,1.9,6,.23],['berry',25,32,-25,4.9,3.8,6,-.54],
 ['nut',68,18,-22,6.1,2.9,6,.52],['berry',-11,28,-17.4,3.5,2,5,.1]
]
// Each knife pass is a depth at the centre plus slopes along the
// horizontal and vertical axes. Adjacent slices share a cut surface.
oven.cuts=[[-1,0,0],[-21,.035,-.024],[-38.8,-.017,.026],[-62,.024,.008],[-81,-.027,-.033]]
recipe.push(
 ['berry',-79,21,-40,4.8,3.9,6.5,.27],['nut',-49,53,-36,7.3,4.7,6.2,.34],
 ['berry',-22,22,-38,4.1,5.3,7,-.48],['berry',-15,26,-43,2.7,2.1,5,-.31],
 ['nut',24,57,-41,7.9,4.3,7,.8],['berry',56,29,-37,5.7,3.2,7,-.3],
 ['berry',65,32,-34,2.4,2.2,5,.23],['berry',-6,85,-37,3.8,3.1,5,.43],
 ['nut',-74,25,-65,6.9,3.9,8,.18],['berry',-32,63,-65,3.7,5.4,6.1,.95],
 ['berry',-29,52,-66,3.2,2.7,5,.43],['nut',-8,39,-59,7.8,4.8,7.7,-.52],
 ['berry',36,23,-60,4,3.7,7.6,.68],['berry',41,21,-56,2.2,2.6,6.1,1],
 ['nut',58,50,-60,6.5,4.2,6,-.68],['berry',14,77,-65,4.8,3.3,5.9,-.31],
 ['berry',-58,18,-79,4.9,4.1,6,.48],['nut',-27,48,-81,8.8,4,9,-.58],
 ['nut',-17,51,-82,3.9,2.6,7,.76],['berry',-7,23,-80,3.2,3.8,6,-.69],
 ['berry',4,63,-84,4.3,3.9,6.2,.4],['nut',37,25,-82,5.4,4.2,7.3,.46],
 ['berry',53,37,-83,4.7,2.8,6,-.48],['berry',57,32,-84,2,2.8,6,-.13]
)
function inclusion(kind,x,z,a,b,angle,variant){
  const nut=kind==='nut'
  ctx.save()
  ctx.translate(x,z);ctx.rotate(angle);ctx.scale(a,b)
  // A torn berry has a folded skin. Kernels have a cleft with two or
  // three lobes and a pale centre under the toasted brown pellicle.
  const phase=variant*2.891
  function path(s,dx=0,dy=0){
    ctx.beginPath()
    for(let j=0;j<54;j++){
      const t=j*TAU/54
      const r=s*(1+.113*sin(3*t+phase)+.085*cos(5*t+phase)+.052*sin(9*t-phase)+.043*cos(13*t+phase))
      ctx.lineTo(dx+r*cos(t),dy+r*sin(t)*(nut?.86-.129*cos(4*t+.53)+.098*sin(7*t):.88+.09*cos(3*t)))
    }
    ctx.closePath()
  }
  const fill=c=>{ctx.fillStyle=c;ctx.fill()}
  path(1.28,.02,.02);fill(nut?'#a961252f':'#b2402730')
  path(1.09,0,.045);fill('#6a331b77')
  path(1);fill(nut?'#78371f':'#6f2022')
  path(.925,0,.03);fill(nut?'#b5602c':variant%2?'#a62732':'#af3035')
  ctx.clip()
  if(nut){
    for(const q of [-.54,.14,.66]){
      path(.41,q,.04);fill('#c77a3c')
      path(.27,q,-.07);fill('#e6ac62')
      line([[q-.16,.18],[q-.07,.02],[q+.08,-.23]],'#ffd38a',.085)
      line([[q-.45,-.87],[q-.26,-.41],[q-.34,.07],[q-.29,.21]],'#80341fa3',.072)
    }
    line([[-1,.35],[-.63,.5],[-.17,.28],[.5,.55],[1,.06]],'#69311692',.08)
  }else{
    path(.65,.21,-.16);fill('#d94a406c')
    line([[-.83,-.37],[-.49,-.08],[-.38,.28],[.11,.55],[.56,.29]],'#631829b2',.105)
    line([[-.16,-.83],[-.32,-.55],[.04,-.4],[.6,-.41]],'#72162f94',.083)
    line([[-.61,-.48],[-.43,-.59],[-.23,-.47]],'#ff977380',.105)
    oval(.33,-.28,.22,.11,-.46,'#ffb28897')
  }
  for(let i=0;i<17;i++)oval(pick(-1,1),pick(-1,1),pick(.012,.069),.042,pick(-1,1),i%2?'#5c182652':'#ffdea45e')
  ctx.restore()
}
// A cell has a few stretched walls and a pale, open side. Draw the
// neighbours in the same frame so groups follow a strand of gluten.
function openCrumb(pockets){
  function cell(x,z,a,b,angle,deep){
    if(a>1.65)pockets.push([x,z,a,b,deep?.68:.36,angle])
    ctx.save();ctx.translate(x,z);ctx.rotate(angle);ctx.scale(a,b)
    // Fillet the corners; the web stretches into narrow points where
    // three cells meet. Each wall can flex inward or bow out.
    const count=3+Math.floor(3*rnd()),start=pick(0,TAU)
    const pts=Array.from({length:count},(_,i)=>{
      const t=start+TAU*(i+pick(-.105,.105))/count
      const r=pick(.85,1.34)
      return [r*cos(t),r*sin(t)]
    })
    const lerp=([x,y],[u,v],t)=>[x+t*(u-x),y+t*(v-y)]
    ctx.beginPath()
    for(let i=0;i<count;i++){
      const u=pts[i],v=pts[(i+1)%count]
      const bend=lerp(lerp(u,v,.5),[0,0],pick(-.52,.24))
      const from=lerp(u,bend,.29)
      if(i===0)ctx.moveTo(...from)
      else ctx.quadraticCurveTo(...u,...from)
      ctx.quadraticCurveTo(...bend,...lerp(v,bend,.28))
    }
    ctx.quadraticCurveTo(...pts[0],...lerp(pts[0],pts[1],.12))
    ctx.closePath()
    // A short bank of shadow under one lip melts into the pale crumb.
    // The opposite wall takes reflected light, never a dark centre.
    const dx=.5*sin(angle),dy=cos(angle)
    const wash=ctx.createLinearGradient(dx,dy,-dx,-dy)
    wash.addColorStop(0,deep?'#bd8853':'#d9ad75')
    wash.addColorStop(.25,deep?'#d7ab74':'#e8c997')
    wash.addColorStop(.74,deep?'#ead1a0':'#f2dbb0')
    wash.addColorStop(1,'#fff0cf')
    ctx.lineWidth=.18;ctx.strokeStyle='#fff7dc';ctx.stroke()
    ctx.fillStyle=wash;ctx.fill()
    if(a>2.4 && rnd()<.35){
      const u=pts[0],v=pts[2]
      ctx.beginPath();ctx.moveTo(...u)
      ctx.quadraticCurveTo(...lerp(pts[1],[0,0],.54),...v)
      ctx.strokeStyle='#fff9dfc7';ctx.lineWidth=.09;ctx.stroke()
    }
    ctx.restore()
  }
  const sites=[]
  for(let i=0;i<236;i++){
    const x=pick(-115,115),z=pick(4,108),a=pick(1.4,3.1)+3*rnd()**3
    if(sites.some(([u,v,r])=>(x-u)**2+(z-v)**2<(.93*(r+a))**2))continue
    sites.push([x,z,a])
    const flow=-.008*x+.50*sin(.067*x+.041*z)+.24*cos(.14*z)
    const angle=flow+pick(-.46,.46),b=a*pick(.34,.89)
    cell(x,z,a,b,angle,a>3.5 && rnd()<.74)
    const sign=rnd()<.5?-1:1
    const count=1+Math.floor(5*rnd())
    for(let j=0;j<count;j++){
      const s=pick(.59,1.88)
      const u=(j-.5*count)*1.6+.85,v=sign*(b+pick(.65,1.78))+.13*u*u
      cell(x+u*cos(angle)-v*sin(angle),z+v*cos(angle)+u*sin(angle),
           s,s*pick(.43,.92),angle+pick(-.7,.7),false)
    }
  }
}
function cut(name,depth,n,slope=0,tiltZ=0){
  const w=1000,h=500
  paper(w,h,'#f9e7c5',n)
  const pockets=oven.faces[name]=[]
  // Canvas units are millimetres, looking at the exposed cut.
  ctx.setTransform(4,0,0,-4,500,500)
  for(let i=0;i<990;i++){
    const r=pick(1,14)
    oval(pick(-126,126),pick(0,125),r,r*pick(.35,1),pick(0,PI),i%3?'#fffbd319':'#d49b5c0a')
  }
  for(let i=0;i<26300;i++){
    const r=.065+.35*rnd()**4
    oval(pick(-125,125),pick(0,125),r,r*pick(.4,1.1),pick(-1,1),i%3?'#b67b3d29':'#fff8dfa2')
  }
  // Tiny pores sit in wispy bands rather than peppering the whole face.
  for(let i=0;i<740;i++){
    const x=pick(-121,121),z=pick(.5,113),a=pick(.36,1.15)
    const tilt=pick(-.92,.92)-.006*x
    oval(x,z,a*1.23,a*.95,tilt,'#fff8e4')
    oval(x,z+.12,a,a*pick(.44,.87),tilt,i%4?'#dbad72ac':'#ce9d66b0')
  }
  openCrumb(pockets)
  recipe.forEach(([kind,x,z,y,rx,rz,ry,tilt],id)=>{
    const d=(depth+slope*x+tiltZ*(z-43)-y)/ry
    if(abs(d)>=1)return
    const size=sqrt(1-d*d)
    const u=x+.28*d*rx,v=z-.17*d*rz
    pockets.push([u,v,rx*size,rz*size,kind==='berry'?.94:.73])
    inclusion(kind,u,v,rx*size*1.09,rz*size*1.12,tilt+.33*d,id)
  })
  finish(name,9)
}
cut('crumbLoaf',0,72527)
cut('crumbFront',-21,12163)
cut('crumbBack',-1,43893)
for(let i=1;i<oven.cuts.length;i++){
  const [depth,slope,tiltZ]=oven.cuts[i]
  cut('crumbPass'+i,depth,31733+457*i,slope,tiltZ)
}

// Unroll the skin. The two scores have moving centres and asymmetric
// tapered ends. Sample the same profile for the mesh and its baked colour.
paper(1584,768,'#d4762d',731)
const split=(i,k)=>{
  const t=i/120,phase=k*1.9
  const left=k?.257:.162,right=k?.754:.805
  const span=max(0,min(1,(t-left)/(right-left)))
  const taper=sin(PI*span)**.68
  const drift=1.8*sin(17*t+phase)+1.12*cos(47*t+phase)+.46*sin(131*t+phase)+.32*sin(232*t)
  const center=(k?54:21)+drift+(k?13:-7)*(t-.49)
  const width=taper*((k?5.76:7.24)+.75*sin(t*40+phase)+.91*cos(t*53)+.53*sin(t*136+phase)+.33*sin(t*217))
  return [center,width]
}
for(let i=0;i<=196;i++)oven.scores.push([split(i,0),split(i,1)])
for(let y=0;y<768;y++){
  const v=y<64?0:y>602?.4:(y-64)/538
  const shade=exp(-(((v-.25)/.29)**2))
  ctx.fillStyle='rgb('+[174+48*shade,75+43*shade,26+13*shade].map(Math.round).join(',')+')'
  ctx.fillRect(0,y,1584,1)
}
for(let i=0;i<8300;i++){
  const r=pick(1,47)
  oval(rnd()*1584,rnd()*768,r,r*pick(.12,.7),pick(-.4,.4),i%3?'#ffca6812':'#69321c17')
}
// The exposed edge is darker at the heel and lightly browned at the crown.
for(let x=0;x<1584;x++){
  const bottom=min(1,max(0,(x-953)/34))
  const q=3*sin(x*.036)+1.5*cos(x*.19)
  ctx.fillStyle='#f7943140';ctx.fillRect(x,0,1,56+q)
  ctx.fillStyle='#562710ae';ctx.fillRect(x,0,1,13+.58*q)
  ctx.fillStyle='#6f2d1459';ctx.fillRect(x,12+.58*q,1,6)
  ctx.fillStyle='#ffbd6c5a';ctx.fillRect(x,42+q,1,3.5)
  ctx.fillStyle='rgba(95,33,10,'+bottom*.22+')';ctx.fillRect(x,0,1,598)
}
for(let i=0;i<6400;i++){
  const x=rnd()*1584,y=rnd()*768,s=.28+2.57*rnd()**4
  oval(x,y,s*1.28,s*.82,pick(-1,1),i%3?'#77351a76':'#ffedb280')
  if(s>2.3)oval(x,y-1.9,s,.75,0,'#ffcb7394')
}
// Shell atlas in loaf.py. Cut lips use rows 7–57, the domed crust
// rows 64–488, the freed slice 615–750. Keep the colours continuous
// across the change in texel density at the rounded edge.
function crackle(){
  // Deep caramel gives way to the honey-coloured torn edge.
  const wash=ctx.createLinearGradient(0,600,0,760)
  for(const [v,c] of [[0,'#9a3915cc'],[.15,'#ff992eaa'],[.32,'#fd9c3677'],[.58,'#d8591524'],[.88,'#802211a0'],[1,'#5c1f13cf']])
    wash.addColorStop(v,c)
  ctx.fillStyle=wash;ctx.fillRect(0,600,1584,168)
  function patch(points,fill){
    ctx.beginPath()
    for(const [x,y] of points)ctx.lineTo(x,y)
    ctx.closePath();ctx.fillStyle=fill;ctx.fill()
  }
  // A blister is a translucent cap over a toasted base. The broken
  // crescent of light and the browned lip share its irregular contour.
  function blister(x,y,r,stretch){
    ctx.save()
    ctx.translate(x,y);ctx.rotate(pick(-.56,.56));ctx.scale(r,r*stretch)
    const f=pick(0,TAU)
    const rim=Array.from({length:23},(_,i)=>{
      const a=i*TAU/23,s=1+.123*sin(3*a+f)+.064*sin(7*a)+pick(-.06,.06)
      return [cos(a)*s,sin(a)*s]
    })
    const layer=(s,dy)=>rim.map(([x,y])=>[x*s,y*s+dy])
    const dark=rnd()<.28
    patch(layer(1.27,.12),'#7b290f38')
    patch(layer(1,.08),dark?'#76220edc':'#993412b8')
    patch(layer(.96,-.12),dark?'#b34211':'#e2711a')
    patch(layer(.80,-.24),dark?'#d46519':'#f39829')
    patch([...layer(.86,-.22).slice(12,21),...layer(.73,.07).slice(12,21).reverse()],dark?'#ffb449bb':'#ffdb75')
    if(r>5)line(layer(.82,-.22).slice(14,17),'#fff2b6',.23)
    ctx.restore()
  }
  // Each fracture starts underneath a thin raised flake. Avoid drawing
  // a continuous lattice across the loaf.
  function scale(x,y,w,h,angle){
    ctx.save();ctx.translate(x,y);ctx.rotate(angle)
    const edge=[[0,0]]
    for(let i=1;i<9;i++)edge.push([i*w*.125,h*(pick(-.45,.31)-.32*sin(i*.72))])
    const back=edge.map(([u,v],i)=>[u+pick(-2,2),v-h*pick(.35,1.55)*sin(i*PI/8)]).reverse()
    patch([...edge,...back],'#ffaf385c')
    line(edge,'#852a135c',3.9)
    line(edge.slice(1,7),'#762710da',1.85)
    const glint=edge.slice(2,8).map(([u,v])=>[u,v-2.4])
    patch([...glint,...back.slice(1,7)],rnd()<.5?'#ed7919af':'#b94416a6')
    line(glint,'#ffce68de',2.6)
    line(glint.slice(1,3),'#ffe79a',1.8)
    if(w>38){
      const [u,v]=edge[5]
      line([[u,v],[u+.13*w,v+.32*h],[u+.09*w,v+.86*h],[u+.15*w,v+1.77*h]],'#73270ec2',1.65)
    }
    ctx.restore()
  }
  for(const [y0,y1,count] of [[10,54,50],[65,521,198],[611,744,99]]){
    for(let j=0;j<count;j++){
      const x=pick(3,1580),y=pick(y0,y1)
      const w=pick(13,52)
      for(let k=0;k<7;k++){
        const s=w*pick(.16,1.18)
        oval(x+pick(-w,w)*.6,y+pick(-12,12),s,s*pick(.12,.61),pick(-.72,.72),j%3?'#89250c23':'#ffbd4738')
      }
    }
    for(let j=0;j<count*.33;j++){
      scale(pick(-8,1570),pick(y0,y1),pick(16,58),pick(5,13),pick(-1.08,.98))
    }
    for(let j=0;j<count*1.4;j++){
      const x=pick(2,1582),y=pick(y0,y1),r=pick(2.3,9)
      blister(x,y,r,pick(.57,.96))
      for(let k=0;k<5;k++)blister(x+pick(-2.75,2.75)*r,y+pick(-2.5,2.5)*r,pick(1.1,3.6),pick(.48,.98))
    }
  }
  // Gild the small snapped shards right along the lip of the front slice.
  for(let i=0;i<78;i++){
    const x=pick(5,1577),y=pick(616,635),s=pick(4,19)
    patch([[x,y],[x+s*.43,y-pick(1,6)],[x+s,y-2],[x+.3*s,y+3]],i%5?'#ffca54d4':'#ffef9c')
  }
}
crackle()
for(let k=0;k<2;k++){
  const band=[]
  for(let j=0;j<=960;j++){
    const [center,width]=split(j/8,k)
    if(width>.02)band.push([8+j,64+4*center,4*width])
  }
  function ribbon(lo,hi,col){
    ctx.beginPath()
    for(const [x,y,w] of band)ctx.lineTo(x,y+w*lo+pick(-1.6,1.6))
    for(let i=band.length-1;i>=0;i--){
      const [x,y,w]=band[i]
      ctx.lineTo(x,y+w*hi+pick(-1.6,1.6))
    }
    ctx.closePath();ctx.fillStyle=col;ctx.fill()
  }
  ribbon(-1.42,1.28,'#b6561e')
  ribbon(-1.24,-.91,'#f6a74d')
  ribbon(-.99,1,'#78361a')
  ribbon(-.87,.85,'#f2ac52')
  ribbon(-.65,.31,'#ffcf79')
  ribbon(.51,.69,'#cd7432')
  for(let i=0;i<640;i++){
    const [x,y,w]=band[Math.floor(rnd()*band.length)]
    const t=pick(-.9,.9)
    oval(x,y+t*w,pick(.5,1.85),pick(1,5),pick(-.7,.7),i%3?'#9b4a1c84':'#fff3b598')
  }
  for(let i=0;i<31;i++){
    const [x,y,w]=band[Math.floor(rnd()*band.length)],sign=i%2?-1:1
    line([[x,y+.79*w*sign],[x+2,y+1.15*w*sign],[x+pick(-4,6),y+1.31*w*sign],[x+pick(-5,4),y+1.65*w*sign]],'#78331588',pick(.5,1.85))
  }
}
const shellSeed=seed
// The cross-section of the crust is unexposed at bake time. Only edit
// its narrow atlas strip. Rows 64+ are the original exterior.
const honey=ctx.createLinearGradient(0,0,0,59)
for(const [stop,c] of [[0,'#ffedbe'],[.20,'#ffdfa0'],[.46,'#f6be6a'],[.73,'#e99a48'],[.88,'#ce7130'],[1,'#9d401b']])
  honey.addColorStop(stop,c)
ctx.fillStyle=honey;ctx.fillRect(0,0,1584,60)
ctx.save()
ctx.beginPath();ctx.rect(0,0,1584,59);ctx.clip()
for(let i=0;i<2550;i++){
  const x=pick(0,1584),y=pick(0,59)
  const r=pick(.6,4.5),a=pick(-1.45,1.45)
  oval(x,y,r,r*pick(.28,.81),a,i%3?'#fff1b34f':'#9f471932')
  if(i%5===0)line([[x,y],[x+pick(-2,2),y+6],[x+pick(-3,3),y+pick(8,14)]],i%4?'#fff7cd50':'#b45f273d',pick(.8,2.5))
}
ctx.restore()
seed=shellSeed
finish('country',15)
fs.writeFileSync('textures/oven.json',JSON.stringify(oven))
