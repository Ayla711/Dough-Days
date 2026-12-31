import * as T from 'three'
import {bits,fits} from './batch.cjs'
import {scatter,proof,cuts,hit,smear} from './lamination.cjs'

const $=id=>document.getElementById(id)
const mm=({x,y,z})=>new T.Vector3(x*.001,.9+z*.001,.102-y*.001)

// The cut planes have been turned, lifted and fanned out on the board.
// Recover a point in this new pose using its material coordinates.
function anchor(mesh,cut){
 const {position,uv}=mesh.geometry.attributes,index=mesh.geometry.index
 const target=new T.Vector3(.5+cut.x/250,1-cut.z/125,0)
 const triangle=new T.Triangle(),weights=new T.Vector3()
 const ids=[0,0,0],corners=[triangle.a,triangle.b,triangle.c]
 for(let i=0;i<(index?.count??position.count);i+=3){
  for(let j=0;j<3;j++){
   const k=ids[j]=index?index.getX(i+j):i+j
   corners[j].set(uv.getX(k),uv.getY(k),0)
  }
  if(!triangle.getBarycoord(target,weights)||Math.min(weights.x,weights.y,weights.z)<-1e-5)continue
  const pt=new T.Vector3()
  for(let j=0;j<3;j++)pt.addScaledVector(corners[j].fromBufferAttribute(position,ids[j]),weights.getComponent(j))
  return mesh.localToWorld(pt)
 }
}

function onBoard(group,intersections){
 const points=[]
 for(const mesh of group.children){
  const slot=mesh.userData.surface.slice(4)
  if(!mesh.material.defines.CUT_BREAD)continue
  const pass=slot==='crumbLoaf'||slot==='crumbBack'?0:Number(slot.at(-1))
  const cut=intersections.find(p=>p.pass===pass)
  if(!cut)continue
  const at=anchor(mesh,cut)
  if(at)points.push(at)
 }
 return points
}

export function follow(canvas,groups,bake,sheet,camera,stage,refresh,rising){
 const mesh=groups.Sheet.children.find(o=>o.userData.surface==='scatter')
 const marker=$('track'),note=$('trackNote'),label=$('trackLabel')
 const ray=new T.Raycaster(),xy=new T.Vector2()
 const locate=e=>{
  const box=canvas.getBoundingClientRect()
  xy.set(2*(e.clientX-box.left)/box.width-1,1-2*(e.clientY-box.top)/box.height)
  ray.setFromCamera(xy,camera())
 }
 let selected,drag,cache,recipe
 const active=()=>stage()==='fill'&&mesh.visible&&groups.Sheet.visible
 function place(point,hidden=false){
  const ndc=point.clone().project(camera())
  marker.hidden=Math.max(Math.abs(ndc.x),Math.abs(ndc.y),Math.abs(ndc.z))>1
  marker.style.left=(ndc.x+1)*50+'%'
  marker.style.top=(1-ndc.y)*50+'%'
  marker.classList.toggle('buried',hidden)
 }
 function show(){
  marker.hidden=note.hidden=true
  $('undoMoves').hidden=!bake.state.moves
  const signature=bake.state.bits.join()+'#'+(bake.state.toss||0)
  if(signature!==recipe){selected=null;cache=null;drag=null;recipe=signature}
  const step=stage()
  if(selected==null||!(active()||['fold','roll','rise','slice'].includes(step)))return
  const site=scatter(bake.state)[selected]
  const key=[site.id,site.kind,site.x,site.y,bake.state.paste].join()
  if(cache?.key!==key){
   const kernel=proof(bake.state).final.kernels[selected]
   const intersections=cuts.map((_,i)=>hit(kernel,i)).filter(Boolean)
   const {x,z,d}=kernel.baked
   const index=cuts.filter(([depth,slope,tilt])=>d<depth+slope*x+tilt*(z-43)).length
   const result=intersections.length?'第 '+intersections.map(p=>p.pass+1).join('、')+' 刀切到':
    !index?'留在余包里':index>=cuts.length?'在末刀外侧':'藏在第 '+index+' 片里'
   cache={key,kernel,intersections,result}
  }
  const {kernel,intersections,result}=cache
  label.textContent=bits[site.kind][0]+' '+String(site.id+1).padStart(2,'0')+' · '+result
  note.hidden=false
  if(active()){
   const z=sheet.top(site.x,site.y)+smear(site.x,site.y,bake.state.paste)+site.h*site.r
   place(mm({...site,z}))
  }else if(step==='fold'||step==='roll'){
   place(mm(step==='fold'?kernel.folded:kernel.rolled),true)
  }else if(step==='rise'){
   const p=rising.position(selected)
   place(mm(p),!p.exposed)
  }else if(intersections.length){
   cache.points??=onBoard(groups.Bread,intersections)
   for(const pt of cache.points){
    const screen=pt.clone().project(camera())
    ray.setFromCamera(xy.set(screen.x,screen.y),camera())
    const first=ray.intersectObject(groups.Bread,true)[0]
    if(first&&first.point.distanceTo(pt)<.0015){place(pt);return}
   }
   label.textContent+=' · 转动查看背面'
  }
 }
 $('closeTrack').onclick=()=>{selected=null;show()}
 $('undoMoves').onclick=()=>{delete bake.state.moves;refresh()}
 canvas.addEventListener('pointerdown',e=>{
  if(!active()||e.button!==0||drag)return
  locate(e)
  const pick=ray.intersectObject(groups.Sheet,true).find(h=>h.object.visible)
  if(!pick)return
  const range=pick.object===mesh?mesh.geometry.userData.ranges.findLast(r=>r.start<=pick.faceIndex):null
  // A split walnut or a pitted olive can have a gap under the pointer.
  // Use the little footprint around the centre only on the exposed sheet.
  const pieces=scatter(bake.state)
  const site=range?pieces[range.id]:pieces.find(p=>Math.hypot(p.x-pick.point.x*1000,p.y-102+pick.point.z*1000)<p.r*.72)
  if(!site)return
  e.stopImmediatePropagation()
  selected=site.id
  drag={id:e.pointerId,site,point:pick.point,plane:new T.Plane(new T.Vector3(0,1,0),-pick.point.y)}
  canvas.setPointerCapture(e.pointerId)
  show()
 },true)
 canvas.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return
  e.stopImmediatePropagation()
  locate(e)
  const v=ray.ray.intersectPlane(drag.plane,new T.Vector3())
  if(!v)return
  v.sub(drag.point)
  const {site}=drag,x=Math.round(site.x+v.x*1000),y=Math.round(site.y-v.z*1000)
  if(!fits(bake.state,site.id,x,y))return
  drag.next=[x,y]
  const z=sheet.top(x,y)+smear(x,y,bake.state.paste)+site.r*site.h
  place(mm({x,y,z}))
 },true)
 function release(e){
  if(!drag||e.pointerId!==drag.id)return
  e.stopImmediatePropagation()
  const {next,site}=drag;drag=null
  if(e.type==='pointerup'&&active()&&next&&Math.hypot(next[0]-site.x,next[1]-site.y)>1){
   bake.state.moves??={}
   bake.state.moves[site.id]=next
   refresh()
  }else show()
 }
 for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,release,true)
 show.selected=()=>selected
 return show
}
