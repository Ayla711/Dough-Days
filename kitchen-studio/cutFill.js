import * as T from 'three'
import {bits,pastes,flours,section} from './batch.cjs'

const {sin,cos,PI}=Math
const tau=2*PI

// Paint the actual curves cut through the three compressed layers.
// Work along local normals so a trail thins correctly at the turns.
function ribbon(c,lines,kind){
 const [,body,rim,shine]=pastes[kind]
 for(const line of lines){
  const pts=line.map(({x,z,w},i)=>{
   const lo=line[Math.max(0,i-2)],hi=line[Math.min(line.length-1,i+2)]
   const dx=hi.x-lo.x,dz=hi.z-lo.z,r=Math.hypot(dx,dz)||1
   const lift=Math.min(1,i/4,(line.length-i-1)/5)
   return {x,z,w:w*lift,dx:-dz/r,dz:dx/r}
  })
  function band(scale,col,bias=0){
   c.beginPath()
   for(const side of [1,-1])for(let j=0;j<pts.length;j++){
    const {x,z,w,dx,dz}=pts[side===1?j:pts.length-1-j]
    const s=(bias+scale*side)*w
    c.lineTo(x+s*dx,z+s*dz)
   }
   c.closePath();c.fillStyle=col;c.fill()
  }
  band(1.61,rim+'35')
  band(1.08,rim+'f0')
  band(.73,body,.06)
  band(.19,shine+'a2',.29)
 }
}

// Draw at the true physical scale of a cut, in mm. A kernel breaks in
// lobes, the berry shows a skin, and a transverse olive can be hollow.
function piece(c,{x,z,angle,a,b,id,kind}){
 const [,body,rim,shine]=bits[kind],p=id*2.891
 const nut=kind==='walnuts',petal=kind==='petals',chip=kind==='chips'
 const olive=kind==='olives',seed=kind==='pistachios'
 const fruit=kind==='cranberries'||kind==='raisins'
 c.save();c.translate(x,z);c.rotate(angle)
 c.scale(a,b)
 function shape(s,col,dx=0,dy=0){
  c.beginPath()
  for(let j=0;j<56;j++){
   const t=j*tau/56
   let r=1+.11*sin(3*t+p)+.066*cos(5*t+p)+.042*sin(9*t-p)+.04*cos(13*t+p)
   if(chip)r=.88+.115*cos(4*t+.2*p)+.08*sin(3*t+p)
   if(olive||seed)r=1+.057*sin(3*t+p)+.026*cos(7*t)
   let u=r*cos(t),v=r*sin(t)
   if(nut)v*=.85-.16*cos(4*t+.53)+.101*sin(7*t)
   if(petal)v+=.42*sin(4*u+p)
   if(seed)v*=.82+.27*u
   c.lineTo(dx+u*s,dy+v*s)
  }
  c.closePath();c.fillStyle=col;c.fill()
 }
 function stroke(color,w,...points){
  c.beginPath()
  for(const [xx,zz] of points)c.lineTo(xx,zz)
  c.lineCap='round';c.lineJoin='round';c.lineWidth=w;c.strokeStyle=color;c.stroke()
 }
 shape(1.24,rim+'31');shape(1.06,rim);shape(.90,body,.03,-.04)
 c.clip()
 if(nut){
  for(const q of id%3===0?[-.41,.34]:[-.62,.04,.66]){
   shape(.47,'#d38646',q,.02);shape(.31,shine,q,-.09)
   stroke('#ffe4a5',.095,[q-.16,.18],[q-.07,.02],[q+.08,-.23])
   stroke(rim+'c4',.089,[q-.45,-.87],[q-.26,-.41],[q-.34,.12])
  }
  stroke(rim+'a6',.1,[-1,.35],[-.63,.5],[-.17,.28],[.5,.55],[1,.06])
 }else if(fruit){
  shape(.65,shine+'56',.21,-.16)
  stroke(rim+'cc',.13,[-.83,-.37],[-.49,-.08],[-.38,.28],[.11,.55],[.56,.29])
  stroke(rim+'cd',.09,[-.16,-.83],[-.29,-.42],[.56,-.41])
  shape(.145,shine,.35,.24)
 }else if(seed){
  shape(.71,shine,.07,-.08);shape(.53,body+'b0',-.13,.29)
  stroke('#89723c',.09,[-.78,.02],[.16,-.15],[.57,.02])
 }else if(olive){
  if(id%3){shape(.49,rim,.06,.02);shape(.34,'#d9ab78',.02,-.03)}
  stroke(shine,.11,[-.77,.09],[-.61,.49],[-.39,.69])
 }else if(petal){
  shape(.56,shine+'9a',.1,-.18)
 }else{
  shape(.73,'#40201b',-.14,-.15)
  stroke(shine,.095,[-.55,.51],[.23,.73],[.58,.39])
 }
 c.restore()
}

// Work on copies of the unflavoured maps. The same plane can occur in
// Bread, Remainder and Tartine; never bake over an earlier selection.
export function crumbPainter(groups){
 const maps=new Map(),materials=new Set()
 for(const group of Object.values(groups))for(const mesh of group.children){
  const mat=mesh.material,d=mat.defines
  if(d.RAW||d.BAKED)materials.add(mat)
  if(!d.CUT_BREAD)continue
  const name=mesh.userData.surface.slice(4)
  if(!maps.has(name)){
   const original=mat.map
   const canvas=document.createElement('canvas')
   canvas.width=original.image.width;canvas.height=original.image.height
   const texture=new T.CanvasTexture(canvas)
   texture.colorSpace=T.SRGBColorSpace;texture.flipY=false;texture.anisotropy=4
   maps.set(name,{canvas,texture,original})
  }
  mat.map=maps.get(name).texture
 }
 let previous
 return {maps,apply(state){
  const key=JSON.stringify(state)
  if(previous===key)return
  const [,raw,inside,baked]=flours[state.flavour]
  for(const mat of materials)mat.color.set(mat.defines.RAW?raw:baked)
  for(const [name,{canvas,original,texture}] of maps){
   const {pass,pieces,lines}=section(name,state)
   const c=canvas.getContext('2d')
   c.save()
   c.drawImage(original.image,0,0)
   c.globalCompositeOperation='multiply';c.fillStyle=inside;c.fillRect(0,0,canvas.width,canvas.height)
   c.globalCompositeOperation='source-over'
   c.setTransform(canvas.width/250,0,0,-canvas.height/125,canvas.width/2,canvas.height)
   if(state.flavour==='sesame'||state.flavour==='wheat'){
    let seed=pass+751
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
    const grain=state.flavour==='wheat'
    for(let i=0;i<(grain?1550:1100);i++){
     c.beginPath()
     c.ellipse(rand()*250-125,rand()*125,.18+rand()**3*(grain?1.23:.72),.12+rand()*.24,rand()*PI,0,tau)
     c.fillStyle=i%4?(grain?'#7d40188c':'#331f22ad'):'#ffefca9f';c.fill()
    }
   }
   if(state.paste!=='none')ribbon(c,lines,state.paste)
   for(const item of pieces)piece(c,item)
   c.restore()
   texture.needsUpdate=true
  }
  previous=key
 }}
}
