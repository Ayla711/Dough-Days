import * as T from 'three'
import {softenTwilight} from './daylight.js'
import {proof,crossSection,noise} from './lamination.cjs'
import {flours} from './batch.cjs'
import {ribbon,piece} from './cutFill.js'

const $=id=>document.getElementById(id)
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n))
const tau=Math.PI*2
// The section moves with a fixed material depth. Intersect the actual
// dough skin, including the little shoulders, once per slider position.
function outline(geometry,d){
 const {index,attributes:{position:p}}=geometry,at=i=>index?index.getX(i):i
 const rim=[],plane=.102+d*.001
 for(let i=0,n=index?.count??p.count;i<n;i+=3){
  for(let j=0;j<3;j++){
   const a=at(i+j),b=at(i+(j+1)%3)
   const za=p.getZ(a),zb=p.getZ(b)
   if(za>=plane||zb<plane)continue
   const t=(plane-za)/(zb-za)
   const x=1000*(p.getX(a)*(1-t)+p.getX(b)*t)
   const h=1000*(p.getY(a)*(1-t)+p.getY(b)*t-.9)
   rim.push({x,h,angle:Math.atan2(h-83,x)})
  }
 }
 return rim.sort((a,b)=>a.angle-b.angle)
}
// The bowl stays rigid. Intersect its lathe profile (bread.py) with the
// same moving plane in world space, including the flat base under the foot.
const bowl=[[0,0],[46,0],[61,0],[63,1],[64,5],[65,8],[78,10],[93,19],[107,32],[124,55],[132,72],[137,88],[137,93],[139,95],[136,99],[132,100],[127,98],[125,95],[122,81],[113,60],[98,40],[72,23],[58,17],[27,17],[0,17]]
function stoneware(c,d){
 d=Math.abs(d)
 const path=[]
 for(let i=1;i<bowl.length;i++){
  const [a,h]=bowl[i-1],[b,k]=bowl[i]
  if((a<d)!==(b<d))path.push([0,h+(k-h)*(d-a)/(b-a)])
  for(let j=1;j<=5;j++){
   const r=a+(b-a)*j/5
   if(r>=d)path.push([Math.sqrt(r*r-d*d),h+(k-h)*j/5])
  }
 }
 c.beginPath()
 for(const [x,h] of path)c.lineTo(x,h)
 for(const [x,h] of path.reverse())c.lineTo(-x,h)
 c.closePath()
 const g=c.createLinearGradient(0,0,0,101)
 for(const [t,col] of [[0,'#96734a'],[.08,'#ceb788'],[.52,'#e4cda0'],[.93,'#f5e3be'],[1,'#fff3d7']])g.addColorStop(t,col)
 c.fillStyle=g;c.fill();c.lineJoin='round';c.lineWidth=.74;c.strokeStyle='#5c3828';c.stroke()
 c.save();c.clip();c.lineWidth=2;c.strokeStyle='#826c39';c.stroke();c.restore()
}
function interior(c,skin,frame,state){
 const [sx,sz]=frame.scale
 c.save()
 c.translate(0,17*(1-sz));c.scale(sx,sz)
 c.beginPath()
 for(const p of skin)c.lineTo(p.x,p.h)
 c.closePath()
 const g=c.createRadialGradient(19,99,12,12,91,128)
 for(const [t,col] of [[0,'#fff0c9'],[.68,'#f7d79f'],[.88,'#e5b97d'],[1,'#c38a53']])g.addColorStop(t,col)
 c.fillStyle=g;c.fill()
 c.lineWidth=1.45;c.strokeStyle='#995b35';c.stroke()
 c.clip()
 c.lineWidth=5;c.strokeStyle='#ae682b54';c.stroke()
 c.lineWidth=2.2;c.strokeStyle='#fff4c2b3';c.stroke()
 if(state.flavour!=='plain'){
  c.globalCompositeOperation='multiply';c.fillStyle=flours[state.flavour][1];c.fillRect(-140,0,280,168)
  c.globalCompositeOperation='source-over'
 }
 // Bubbles stay in material coordinates as the dough stretches.
 const bran=['sesame','wheat'].includes(state.flavour)
 for(let i=0;i<1300;i++){
  const x=noise(7*i)*250-125,h=noise(7*i+1)*152+10
  const r=(.16+noise(7*i+2)**6*1.47)*(.78+.22*sz),turn=noise(7*i+3)*1.4-.7
  c.beginPath();c.ellipse(x,h,r*1.22,r*.76,turn,0,tau)
  c.fillStyle=bran&&i%6===1?'#4a281888':i%2?'#ac632b40':'#d092484c';c.fill()
  if(r<.6)continue
  c.beginPath();c.ellipse(x,h-.23*r,r*1.14,r*.7,turn,Math.PI,tau)
  c.strokeStyle='#fff6d9ae';c.lineWidth=.32;c.stroke()
 }
 c.scale(1/sx,1/sz);c.translate(0,40*sz)
 if(state.paste!=='none'){
  const trails=frame.lines.map(line=>line.map(p=>({
   ...p,w:p.w*1.85/(sx*frame.scale[2]),seed:p.x/sx,source:frame.origin(...p.source)
  })))
  ribbon(c,trails,state.paste)
 }
 for(const p of frame.pieces)if(p.b>.05)piece(c,p)
 c.restore()
}
function makeSection(scene,lightTime,twilight){
 const canvas=document.createElement('canvas')
 canvas.width=1152;canvas.height=672
 const tex=new T.CanvasTexture(canvas)
 tex.colorSpace=T.SRGBColorSpace;tex.minFilter=T.LinearFilter;tex.generateMipmaps=false
 const mat=new T.ShaderMaterial({
  uniforms:{cap:{value:tex},ddTime:lightTime,twilight},side:T.DoubleSide,
  vertexShader:`varying vec2 p;
   void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 p;uniform sampler2D cap;uniform vec4 ddTime;uniform vec3 twilight;
   ${softenTwilight}
   layout(location=1) out highp vec4 geom;
   layout(location=2) out highp vec4 vessel;
   layout(location=3) out highp vec4 shape;
   void main(){
    vec4 c=texture2D(cap,p);if(c.a<.42)discard;
    if(ddTime.x>=0.){
     vec3 base=mix(vec3(.07,.09,.32)+ddTime.w*vec3(.44,.21,.045),vec3(.93,.97,1.12),ddTime.x);
     base=mix(base,vec3(.45,.25,.72),.65*twilight.x);
     vec3 lit=c.rgb*mix(base,vec3(1.18,.65,.52),ddTime.y*(.34+.32*p.y));
     c.rgb=skyBounce(softenTwilight(lit,c.rgb,max(ddTime.y,twilight.x)),twilight.z);
    }
    gl_FragColor=vec4(c.rgb,1.);
    geom=vec4(.5,.5,.65,.24);vessel=vec4(0.,0.,0.,1.);shape=vec4(0.);
   }`
 })
 // Use the same alpha silhouette for the shadow of the exposed face.
 mat.map=tex;mat.alphaTest=.42
 const plane=new T.Mesh(new T.PlaneGeometry(.288,.168),mat)
 plane.castShadow=true
 plane.visible=false;scene.add(plane)
 const ctx=canvas.getContext('2d')
 ctx.setTransform(4,0,0,-4,576,672)
 return {plane,paint(skin,d,frame,state){
  ctx.clearRect(-144,0,288,168)
  stoneware(ctx,d);interior(ctx,skin,frame,state)
  plane.position.set(0,.984,.102+d*.001+.00012)
  tex.needsUpdate=true
 }}
}

// Prefer a section through a contacting pair, with enough nearby
// inclusions to see them separate. Never chase a moving nut mid-shot.
function chooseDepth(run,id){
 const mid=run.at(.5)
 if(mid.kernels[id])return clamp(Math.round(mid.kernels[id].baked.d/mid.scale[2]),-80,80)
 const visible=(p,depth)=>Math.max(0,1-((p.baked.d-depth)/Math.hypot(...p.axes.map(a=>a[2])))**2)
 const seen=new Set(),scores=new Float32Array(161)
 for(const [i,f] of run.frames.entries())for(const pair of f.pairs){
  if(seen.has(pair))continue
  seen.add(pair)
  const frame=run.at(i/(run.frames.length-1))
  const a=frame.kernels[pair>>8],b=frame.kernels[pair&255]
  for(let j=0;j<scores.length;j++){
   const depth=(j-80)*frame.scale[2]
   const overlap=Math.sqrt(visible(a,depth)*visible(b,depth))
   scores[j]=Math.max(scores[j],(i>0&&i<run.frames.length-1?6:2)*overlap)
  }
 }
 let best=-Infinity,d=0
 for(let j=-80;j<=80;j++){
  let s=scores[j+80]-Math.abs(j)*.014
  for(const p of mid.kernels)s+=visible(p,j*mid.scale[2])
  if(s>best){best=s;d=j}
 }
 return d
}

export function riseStudy(scene,groups,renderer,lightTime,twilight,selected,refocus,redraw){
 // Clip both the camera and the sun in world coordinates. The dough
 // scales about the bowl floor while the ceramic keeps its dimensions.
 const clip=new T.Plane(new T.Vector3(0,0,-1),2)
 renderer.localClippingEnabled=true
 for(const group of [groups.Rise,groups.Bowl])for(const {material} of group.children){
  material.clippingPlanes=[clip]
  material.clipShadows=true
 }
 const body=groups.Rise,geometry=body.children.find(m=>m.userData.surface==='tex_dough').geometry
 const cap=makeSection(scene,lightTime,twilight)
 const play=$('playProof'),inside=$('inside'),time=$('proof'),depth=$('depth')
 let t=1,d,open=false,active=false,frame,run,state,request,last,skin,planeDepth
 function label(){
  play.textContent=request?'暂停':t>0&&t<1?'继续发酵':'播放发酵'
  play.setAttribute('aria-pressed',String(!!request))
 }
 function stop(){
  cancelAnimationFrame(request);request=last=null;label()
 }
 function update(){
  frame=open?crossSection(state,t,d):run.at(t)
  const [sx,sz,sd]=frame.scale
  body.scale.set(sx,sz,sd);body.position.set(0,.917*(1-sz),.102*(1-sd))
  cap.plane.visible=open
  if(open){
   if(planeDepth!==d){skin=outline(geometry,d);planeDepth=d}
   clip.constant=.102+d*sd*.001
   cap.paint(skin,d*sd,frame,state)
   depth.value=d
   $('inPlane').textContent='剖面内 '+frame.pieces.length+' 粒'
   $('contacts').textContent='累计接触 '+frame.contacts+' 对'
  }else clip.constant=2
  time.value=Math.round(t*100);$('progress').textContent=time.value+'%'
  $('probe').hidden=!open;inside.setAttribute('aria-pressed',String(open))
  inside.textContent=open?'收起剖面':'查看剖面';label()
 }
 function tick(now){
  if(last!=null)t=Math.min(1,t+Math.min(now-last,480)/12000)
  last=now
  request=t<1?requestAnimationFrame(tick):null
  update();redraw(!request)
 }
 play.onclick=()=>{
  if(request){stop();redraw();return}
  if(t>=1)t=0
  last=null;request=requestAnimationFrame(tick);label()
 }
 time.oninput=()=>{stop();t=time.valueAsNumber/100;update();redraw()}
 depth.oninput=()=>{d=depth.valueAsNumber;update();redraw()}
 inside.onclick=()=>{open=!open;refocus()}
 return {
  get inside(){return open},
  sync(step,choice){
   active=step==='rise'
   $('riseControls').hidden=!active
   if(!active){
    stop();cap.plane.visible=false;clip.constant=2
    return
   }
   state=choice
   const next=proof(state)
   if(run!==next){
    stop()
    if(run)d=undefined
    run=next
   }
   d??=chooseDepth(run,selected())
   update()
  },
  position(id){
   const {x,z,d}=frame.kernels[id].baked
   return {x,y:-d,z:z+17+23*frame.scale[1],exposed:open&&frame.pieces.some(p=>p.id===id)}
  },
  read(q){
   stop();run=null;open=q.get('inside')==='1'
   t=q.has('proof')?clamp(Number(q.get('proof'))||0,0,100)/100:1
   d=q.has('depth')?clamp(Math.round(Number(q.get('depth'))||0),-80,80):undefined
  },
  hash(){
   if(!active)return ''
   return (open?'&inside=1&depth='+d:'')+(t===1?'':'&proof='+Math.round(t*100))
  }
 }
}
