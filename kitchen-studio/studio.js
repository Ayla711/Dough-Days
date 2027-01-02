import {loadStreet} from './neighbourhood.js'
import {daylight} from './daylight.js'
import {riseStudy} from './rising.js'
import {follow} from './trace.js'
import {bakeMenu} from './bakeMenu.js'
import {fillSheet} from './mise.js'
import {crumbPainter} from './cutFill.js'
import {toppings,servingModel} from './toppings.js'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {paint} from './draw.js'
import {makeInk} from './ink.js'
const $=q=>document.querySelector(q),$$=q=>Array.from(document.querySelectorAll(q))
const V=(...v)=>new T.Vector3(...v),world=([x,y,z])=>V(x,z,-y)
const states=['Fresh','Knead','Press','Rolling','Sheet','Fold','Roll','Rise','Round','Oval']
const stageKey=Object.fromEntries(states.map(k=>[k.toLowerCase(),k]))
Object.assign(stageKey,{fill:'Sheet',serve:'Tartine',slice:'Bread'})
const family=key=>['rise','round','oval'].includes(key)?'rise':['fill','slice','serve'].includes(key)?key:'fresh'
const dough=document.querySelector('#dough')
const display=$('#display'),select=$('#objects')
async function start(){
 const renderer=new T.WebGLRenderer({alpha:true,antialias:false,preserveDrawingBuffer:true})
 const classic=new URLSearchParams(location.search).get('shadows')==='classic'
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=classic?T.PCFShadowMap:T.BasicShadowMap
 const canvas=renderer.domElement;display.prepend(canvas)
 const loader=new GLTFLoader()
 const embedded=$('#stages')
 let data=null,entries
 async function unpack(text,codec){
  const packed=Uint8Array.from(atob(text),c=>c.charCodeAt(0))
  if(!codec)return packed.buffer
  const stream=new Blob([packed]).stream().pipeThrough(new DecompressionStream(codec))
  return new Response(stream).arrayBuffer()
 }
 if(embedded){
  entries=JSON.parse($('#exports').textContent)
  data=await unpack(embedded.textContent,embedded.dataset.codec)
  for(const entry of Object.values(entries))entry.header=new Uint8Array(await unpack(entry.header,entry.codec))
 }
 const full=data?URL.createObjectURL(new Blob([data],{type:'model/gltf-binary'})):'stages.glb'
 // The offline kit reuses the full model's unmodified vertex and image
 // buffers. Assemble only the requested single-stage file, once.
 const localModels=new Map()
 function modelLink(name){
  if(!data||name==='stages.glb')return name==='stages.glb'?full:name
  if(!localModels.has(name)){
   const entry=entries[name]
   const bytes=new Uint8Array(entry.size)
   bytes.set(entry.header)
   for(const [src,dst,n] of entry.copies)bytes.set(new Uint8Array(data,src,n),dst)
   localModels.set(name,URL.createObjectURL(new Blob([bytes],{type:'model/gltf-binary'})))
  }
  return localModels.get(name)
 }
 const [street,meta,source]=await Promise.all([loadStreet(),fetch('scene.json?v=1555').then(r=>r.json()),data||fetch('stages.glb?v=1555').then(r=>r.arrayBuffer())])
 const gltf=await loader.parseAsync(source,'')
 const scene=new T.Scene(),{groups,bounds,dress,relight,sunRay,setLight,ddWeather,lightTime,twilight,focus,pixelSize,bran,flavoured,pressShade}=paint(gltf,meta,scene,renderer,street),ink=makeInk(renderer,focus,pixelSize,world(meta.parts.Tea.point),lightTime,ddWeather)
 const O=new T.OrthographicCamera(-1,1,1,-1,.01,40),P=new T.PerspectiveCamera(29,1,.01,40)
 const order=states.map(k=>k.toLowerCase())
 order.splice(order.indexOf('fold'),0,'fill')
 order.forEach((id,i)=>dough.add(new Option(String(i+1).padStart(2,'0')+'  '+(id==='fill'?'铺馅':meta.parts[stageKey[id]].title),id)))
 const fill=fillSheet(groups.Sheet,pressShade,sunRay),crumb=crumbPainter(groups)
 const bake=bakeMenu(redrawBake)
 // Keep the same light-space resolution when the recipe, time or lid changes.
 // C frames a single place setting. Expand its footprint when orbiting out.
 function servingRadius(){
  return Math.min(2.7,Math.max(.76,cam.position.distanceTo(ctrl.target)*1.15))
 }
 let shadowRadius
 function refreshShadows(){
  shadowRadius=part||view==='table'?Math.max(.86,wide*.95):
   view==='C'?servingRadius():['B','A'].includes(view)?1.15:2.7
  relight(ctrl.target,shadowRadius,view==='C')
 }
 function redrawBake(){
  applyBake()
  describe(part||stageKey[step])
  refreshShadows()
  writeRoute();draw()
 }
 function applyBake(layer){
  bake.sync(step,layer)
  const choice=bake.state
  flavoured.value=Number(choice.flavour!=='plain')
  bran.value=choice.flavour==='wheat'?2:choice.flavour==='sesame'?1:0
  fill(choice,step==='fill'?bake.phase:null)
  crumb.apply(choice)
  rising.sync(step,choice)
  const filling=step==='fill'
  meta.parts.Sheet.title=filling?'铺馅 · '+(bake.phase==='spread'?'抹酱':'撒料'):'擀薄铺开'
  const label=select.querySelector('option[value="Sheet"]')
  if(label)label.textContent=meta.parts.Sheet.title
 }
 const detail={Fresh:[19,27,.405,.27],Knead:[19,32,.465,.31],Press:[16,42,.49,.325],Rolling:[16,39,.535,.355],Sheet:[14,48,.606,.404],Fold:[22,28,.447,.298],Roll:[60,24,.419,.279],Rise:[20,23,.438,.294],Round:[18,27,.44,.293],Oval:[17,29,.49,.326],Towel:[10,6,1.075,.58],Sink:[5,9,1.54,1.74],Worktop:[19,6,2.12,1.1],Side:[21,8,1.20,1.07],Oven:[12,10,1.32,1.26],Hob:[19,40,1.37,1.03],Rim:[21,48,.17,.113],Pot:[20,31,.61,.405],Butter:[6,52,.355,.236],Spreader:[-25,55,.403,.28],Sugar:[-9,17,.377,.251],Salt:[23,31,.391,.26],Camomile:[26,53,.66,.49],Tea:[-7,31,.302,.229],Window:[5,5,1.46,1.30],Pin:[15,48,.61,.42],PinServe:[-12,54,.61,.42],table:[-11,44,1.885,.97],Bread:[24,38,.488,.32],Tartine:[68,56,.383,.271],Bowl:[20,23,.428,.30],Board:[18,46,.87,.59],Remainder:[-9,35,.668,.463]}
 let step,view,part,cam,ctrl,w,h,wide,tall,queued=false,open=false
 const berries=new Map([
  ['Berry',{layer:'garnish:strawberry',title:'带蒂草莓 · 特写',camera:[52,42,.094,.063]}],
  ['Blueberry',{layer:'garnish:blueberry',title:'盘边蓝莓 · 特写',camera:[61,49,.083,.055]}],
  ['Blueberries',{layer:'fruit:blueberry',title:'面包上的蓝莓 · 特写',camera:[69,45,.181,.121]}]
 ])
 const hasFruit=id=>menu.selection.has(berries.get(id).layer)
 const menu=toppings(groups.Tartine,()=>{
  if(berries.has(part)&&!hasFruit(part))return go('serve','C')
  updatePlate()
  describe(berries.has(part)?part:'Tartine')
  refreshShadows()
  writeRoute();draw()
 })
 const rising=riseStudy(scene,groups,renderer,lightTime,twilight,()=>showTrace.selected(),()=>go('rise','B'),(save=true)=>{
  refreshShadows()
  if(save)writeRoute()
  draw()
 })
 const showTrace=follow(canvas,groups,bake,fill,()=>cam,()=>step,redrawBake,rising)
 const arrows=new T.Scene()
 for(let x of [-.18,0,.18])arrows.add(new T.ArrowHelper(sunRay.clone().negate(),world([x,-.102,.9]).addScaledVector(sunRay,1.79),1.79,0xf0aa42,.085,.035))
 function draw(){
  if(queued||!cam)return
  queued=true
  requestAnimationFrame(()=>{
   queued=false;ink(scene,cam,ctrl.target,sunRay,view==='C'?2.45:1)
   if(arrows.visible){renderer.autoClear=false;renderer.clearDepth();renderer.render(arrows,cam);renderer.autoClear=true}
   const a=cam.position.clone().sub(ctrl.target).normalize()
   $('#angle').textContent='俯角 '+Math.round(180/Math.PI*Math.asin(a.y))+'°'
   canvas.dataset.batch=JSON.stringify(bake.state)
   canvas.dataset.layer=step==='fill'?bake.phase:''
   canvas.dataset.recipe=menu.id
   canvas.dataset.finishes=menu.decorations.map(m=>m.userData.finishId).join(',')
   canvas.dataset.part=part||'';canvas.dataset.ready=view+'-'+step
   $('#status').hidden=true;$('#tags').replaceChildren();showTrace()
   if($('#labels').checked)for(const id of ['Camomile','Butter','Salt','Pot','Tea',step==='serve'?'PinServe':'Pin',stageKey[step]]){
    const pt=bounds[id].getCenter(V()).project(cam)
    if(Math.abs(pt.x)>.92||Math.abs(pt.y)>.9)continue
    let tag=document.createElement('button');tag.textContent=meta.parts[id].title;tag.style.left=(pt.x+1)*50+'%';tag.style.top=(1-pt.y)*50+'%'
    tag.onclick=()=>go(step,'all',id);$('#tags').append(tag)
   }
  })
 }
 function resize(){
  if(!cam)return
  w=display.clientWidth;h=display.clientHeight
  renderer.setPixelRatio(Math.min(2,devicePixelRatio,Math.sqrt(2560000/(w*h))))
  renderer.setSize(w,h)
  let ar=w/h,H=Math.max(tall,wide/ar)
  // This cutaway ends at the right jamb. Let wider shots include the
  // shelves on the left while keeping the open edge outside the frame.
  const right=part==='Window'?Math.min(H*ar*.5,.606):H*ar*.5
  Object.assign(O,{top:H*.5,bottom:-H*.5,left:right-H*ar,right})
  P.aspect=ar;P.fov=2*Math.atan(Math.tan(14.9*Math.PI/180)*Math.max(1,(view==='C'?1.5:1.28)/ar))*180/Math.PI
  cam.updateProjectionMatrix();draw()
 }
 const dish=world(meta.parts.Plate.point),cup=world(meta.parts.Tea.point)
 const targetOverrides={Window:[.603,1.565,-.329],Bread:[0,.954,.102],Tea:[cup.x,cup.y+.073,cup.z],Tartine:[dish.x,dish.y+.03,dish.z],Towel:[-.64,1.283,-.32],Sink:[-.939,.807,.064],Worktop:[.319,.477,.105],Side:[.94,.475,.1],Oven:[-1.652,.555,.056],Hob:[-1.652,.935,0],Rim:[.695,1.046,-.176],Camomile:[-.377945,.968465,-.14488],Butter:[1.041,.945,-.175],Sugar:[.757,.977,-.153],Salt:[.763,.978,-.151],table:[.31,.95,.063]}
 // Keep the model and the inspection shots on the same transforms.
 for(const [id,{layer,camera}] of berries){
  const box=new T.Box3()
  for(const child of groups.Tartine.children){
   if(child.userData.topping===layer)box.expandByObject(child)
  }
  targetOverrides[id]=box.getCenter(V())
  detail[id]=camera
 }
 detail.BreadReverse=[-32,24,.423,.28]
 targetOverrides.BreadReverse=[0,.97,.102]
 const owner=k=>k==='BreadReverse'?'Bread':k==='Rim'?'Sugar':berries.has(k)?'Tartine':k
 function describe(k){
  const obj=meta.parts[owner(k)]
  select.value=k
  $('#detail').replaceChildren()
  const strong=document.createElement('strong');strong.textContent=obj.title
  if(step==='fill'&&k==='Sheet'){
   $('#detail').append(strong,bake.phase==='spread'?'选一种酱料，留出边缘。点击「② 撒料」添加果仁或果干。':bake.label+'。点选一颗配料追踪切口，拖动后松手调整位置。')
   return
  }
  if(berries.has(k)){
   strong.textContent=berries.get(k).title
   $('#detail').append(strong,k==='Berry'?'拖动旋转，查看果肩、籽窝和翻卷的萼片。':'拖动旋转，查看果粉、露出的果皮和星形果脐。')
   return
  }
  if(k==='Rim'){
   strong.textContent='肉桂粉罐 · 瓶口特写'
   $('#detail').append(strong,'拖动旋转，查看瓶口顶面与下方透明卷边。')
   return
  }
  const dims=bounds[owner(k)].getSize(V())
  $('#detail').append(strong,[dims.x,dims.z,dims.y].map(v=>(v*100).toFixed(1)).join(' × ')+' cm',document.createElement('br'),['Bread','Remainder','Tartine'].includes(owner(k))?bake.label+'。':'',obj.info)
 }
 function updatePlate(){
  dress(menu.finishes)
  for(const opt of select.options){
   if(berries.has(opt.value))opt.hidden=opt.disabled=!hasFruit(opt.value)
  }
  const obj=meta.parts.Tartine
  obj.title=menu.label;obj.info=menu.info
  const label=select.querySelector('option[value="Tartine"]')
  if(label)label.textContent=obj.title
  const dims=bounds.Tartine.makeEmpty()
  for(const child of groups.Tartine.children)if(child.visible)dims.expandByObject(child)
 }
 $('#glb').addEventListener('click',async event=>{
  if(step==='rise'&&bake.state.flavour==='plain')return
  event.preventDefault()
  const link=document.createElement('a')
  const serving=step==='serve'
  const tints=new Map()
  for(const id of ['Sheet','Bread'])for(const {material:m,userData} of groups[id].children)
   if(m.defines.RAW||m.defines.BAKED)tints.set(userData.surface,m.color.toArray())
  const batch={state:bake.state,maps:crumb.maps,tints}
  const extras=serving?menu.decorations:groups.Sheet.children.filter(m=>m.visible&&!m.material.defines.RAW)
  const model=step==='rise'?await (await fetch(modelLink('Dough-Days.glb'))).arrayBuffer():source
  link.href=URL.createObjectURL(servingModel(model,serving?menu.selection:null,extras,batch))
  link.download='Dough-Days-'+(serving?menu.id:step)+'-'+bake.state.flavour+'.glb';link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),30000)
 })
 function writeRoute(){
  if(location.protocol!=='file:')history.replaceState(null,'','#stage='+step+'&'+(part?'part='+part:'view='+view)+(step==='serve'?menu.hash:'')+bake.hash(step)+rising.hash())
 }
 function go(stage='rise',v='B',id=null,layer=null){
  if(!stageKey[stage])stage='rise'
  if(!meta.views[v]&&v!=='table')v='B'
  if(id&&!Object.hasOwn(groups,owner(id)))id=null
  if(berries.has(id)&&!hasFruit(id))id='Tartine'
  if(stage==='serve'&&id==='Pin')id='PinServe'
  if(id&&!(id==='Sheet'&&stage==='fill')&&!['fixed','prep'].includes(meta.parts[owner(id)].stage)&&
    !(['RestKnead','KnifeKnead'].includes(id)&&!['slice','serve','rise'].includes(stage)))stage=meta.parts[owner(id)].stage
  if(!id&&['table','C'].includes(v))stage='serve'
  if(id==='Window')$('#clock').open=true
  step=stage;view=id?'all':v;part=id
  applyBake(layer)
  $('#breakfast').hidden=step!=='serve'
  if(step==='serve')updatePlate()
  display.dataset.shot=view
  select.replaceChildren()
  for(const [k,obj] of Object.entries(meta.parts)){
   const spare=k==='RestKnead'||k==='KnifeKnead'
   const show=obj.stage==='prep'?step!=='serve':spare ? !['slice','serve','rise'].includes(step) : ['fixed',step==='fill'?'sheet':step].includes(obj.stage)
   groups[k].visible=show&&!(k==='PotLid'&&open)
   if(show&&!['PotLid','Vista'].includes(k))select.add(new Option(obj.title,k))
   if(show&&k==='Tartine'){
    for(const [key,{title}] of berries){
     const opt=new Option(title,key)
     opt.hidden=opt.disabled=!hasFruit(key)
     select.add(opt)
    }
   }
   if(show&&k==='Bread')select.add(new Option('面包片 · 反向特写','BreadReverse'))
   if(k==='Sugar')select.add(new Option('肉桂粉罐 · 瓶口特写','Rim'))
  }
  arrows.visible=view==='sun'
  ctrl?.dispose()
  cam=['B','C'].includes(view)?P:O;cam.zoom=meta.views[view]?.zoom??1;cam.up.set(0,1,0)
  const close=id||view==='table'&&'table'
  let aim
  if(close){
   aim=targetOverrides[close]?V(...targetOverrides[close]):bounds[owner(close)].getCenter(V())
   const sz=close==='table'?1:bounds[owner(close)].getSize(V()).length()
   const spec=detail[close]||[19,42,sz*1.3,sz*.9]
   let az=spec[0]*Math.PI/180,el=spec[1]*Math.PI/180
   wide=spec[2];tall=spec[3]
   cam.position.set(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)).multiplyScalar(5).add(aim)
  }else{
   const q=meta.views[view];cam.position.copy(world(q.position));aim=world(q.target)
   if(q.el===90)cam.position.z+=.00001
   wide=q.ortho*(view==='A'?.84:1);tall=q.ortho/1.5
   if(view==='A'&&step==='fill'){aim.z=.102;cam.position.z=.10201;tall=.391;wide=.574}
   if(view==='B'&&step==='rise'&&rising.inside){
    aim.set(0,.975,.102);cam.position.copy(aim).add(V(.079,.102,.461))
   }
   if(view==='B'&&step==='fill'){cam.position.sub(aim).setLength(.84);aim.y=.922;cam.position.add(aim)}
   if(view==='A'&&step==='slice'){aim.z=cam.position.z=.121;cam.position.z+=.00001;tall=.56;wide=.8}
   if(view==='A'&&step==='serve'){
    // Turn the overhead frame just enough to clear the knife handle.
    aim.copy(dish).add(V(.017,0,-.087))
    cam.position.set(0,1.36,.00001).applyAxisAngle(cam.up,-4*Math.PI/180).add(aim)
    tall=.526;wide=.675
   }
   if(view==='B'&&step==='serve'){
    // Keep B's low sightline but move past the cabinet and sugar jar.
    cam.position.sub(aim).setLength(.736).applyAxisAngle(cam.up,3*Math.PI/180)
    aim.copy(dish).add(V(-.032,.046,-.078));cam.position.add(aim)
   }
   if(view==='all'){aim.y+=.04;cam.position.y+=.04;wide=4.66;tall=3.14}
  }
  cam.lookAt(aim);ctrl=new OrbitControls(cam,canvas);ctrl.target.copy(aim)
  ctrl.minZoom=.38;ctrl.maxZoom=15;ctrl.minDistance=.18;ctrl.maxDistance=9;ctrl.update()
  ctrl.addEventListener('change',draw)
  ctrl.addEventListener('end',()=>{
   if(view==='C'&&(servingRadius()!==shadowRadius||!aim.equals(ctrl.target))){
    aim.copy(ctrl.target)
    refreshShadows();draw()
   }
  })
  refreshShadows()
  for(const q of $$('[data-view]'))q.setAttribute('aria-pressed',!part&&q.dataset.view===view)
  for(const q of $$('[data-step]'))q.setAttribute('aria-pressed',q.dataset.step===family(step))
  const index=order.indexOf(step)
  $('#states').hidden=index<0
  dough.selectedIndex=index
  $('#earlier').disabled=index<=0
  $('#later').disabled=index===order.length-1
  const file=step==='serve'?'Dough-Days-Serve.glb':step==='rise'?'Dough-Days.glb':'stages.glb'
  $('#glb').href=modelLink(file)
  $('#glb').download=file
  $('#glb').textContent=!['serve','rise'].includes(step)?'全部阶段 GLB ↓':'GLB ↓'
  describe(id||stageKey[step]);resize()
  writeRoute()
 }
 const read=()=>{const q=new URLSearchParams(location.hash.slice(1));menu.read(q);bake.read(q);rising.read(q);go(q.get('stage')||'rise',q.get('view')||(q.get('stage')==='serve'?'C':'B'),q.get('part'))}
 window.addEventListener('hashchange',read)
 for(const q of $$('[data-view]'))q.onclick=()=>go(step,q.dataset.view)
 for(const q of $$('[data-part]'))q.onclick=()=>go(step,'all',q.dataset.part)
 for(const q of $$('[data-step]'))q.onclick=()=>{
  const next=q.dataset.step
  const workingView=part||['table','C'].includes(view)?'B':view
  go(next,next==='serve'?'C':next==='fill'?'A':workingView,null,next==='fill'?'spread':null)
 }
 function changeDough(value){
  // Keep the selected camera. For a macro, focus on the new mesh instead.
  const layer=value==='fill'&&step==='sheet'?'spread':null
  if(part&&states.includes(part))go(value,'all',stageKey[value],layer)
  else go(value,part||['C','table'].includes(view)?'B':view,null,layer)
 }
 dough.onchange=()=>changeDough(dough.value)
 $('#earlier').onclick=()=>step==='fill'&&bake.phase==='sprinkle'?go(step,view,part,'spread'):changeDough(dough.options[dough.selectedIndex-1].value)
 $('#later').onclick=()=>step==='fill'&&bake.phase==='spread'?go(step,view,part,'sprinkle'):changeDough(dough.options[dough.selectedIndex+1].value)
 $('#inspect').onclick=()=>go(step,'all',select.value)
 $('#reset').onclick=canvas.ondblclick=()=>go(step,view,part)
 $('#together').onclick=()=>go('serve','table')
 $('#lid').onclick=()=>{open=!open;groups.PotLid.visible=!open;$('#lid').textContent=open?'盖上锅盖':'揭开锅盖';refreshShadows();draw()}
 select.onchange=()=>describe(select.value)
 $('#labels').onchange=draw
 const ray=new T.Raycaster()
 let down=[0,0]
 canvas.addEventListener('pointerdown',e=>down=[e.clientX,e.clientY])
 canvas.addEventListener('pointerup',e=>{
  if(Math.hypot(e.clientX-down[0],e.clientY-down[1])>4)return
  const r=canvas.getBoundingClientRect()
  ray.setFromCamera(new T.Vector2((e.clientX-r.x)/w*2-1,1-2*(e.clientY-r.y)/h),cam)
  const hit=ray.intersectObjects(Object.values(groups).filter(o=>o.visible),true).find(hit=>hit.object.visible)
  for(const [id,{layer}] of berries){
   if(hit?.object.userData.topping===layer)return describe(id)
  }
  if(hit){const k=hit.object.userData.key;if(k!=='Vista')describe(k==='PotLid'?'Pot':k)}
 })
 meta.parts.Window.info='从树冠下望向街口。可切换季节和天气，入夜后街边的店铺会亮灯。'
 daylight((q,season,weather)=>{
  setLight(q,season,weather)
  canvas.dataset.weather=weather
  canvas.dataset.season=season
  arrows.children.forEach((arrow,i)=>{
   arrow.position.copy(V((i-1)*.18,.9,.102)).addScaledVector(sunRay,1.79)
   arrow.setDirection(sunRay.clone().negate())
   arrow.setColor(new T.Color(!q||q.direct>.5?0xf0aa42:q.lamp>.5?0xffdca9:0x84aedb))
  })
  if(cam)redrawBake()
 })
 read();new ResizeObserver(resize).observe(display)
}
start().catch(e=>{$('#status').textContent='模型加载失败 · '+e.message;console.error(e)})
