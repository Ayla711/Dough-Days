const {chromium}=require('playwright')
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const kit=path.resolve(process.argv[2]||'studio')
const local=name=>'http://127.0.0.1:31415/'+name
const args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']
const executablePath=process.env.CHROME||(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined)
// A raised leaf should shade the table downstream, even when there is a
// larger blocker between it and the sun. Check against a ray-plane hit.
async function checkBouquet(){
 const {bouquetOcclusion}=await import('./occlusion.js')
 const T=await import('three')
 const leaf=new T.Mesh(new T.PlaneGeometry(.018,.012).rotateX(-Math.PI/2).translate(0,.96,0))
 const bounds={Camomile:new T.Box3().setFromObject(leaf),Worktop:{max:{y:.9}}}
 const sun=new T.Vector3(.45,.766,-.45)
 const {area,tex,y0}=bouquetOcclusion({Camomile:{children:[leaf]}},bounds,sun)
 const {data,width,height}=tex.image
 const shade=(x,z)=>{
   const col=Math.floor((x-area.x)*width/area.z),row=Math.floor((z-area.y)*height/area.w)
   return data[2*(row*width+col)+1]
 }
 const distance=(.96-y0)/sun.y
 assert(shade(-distance*sun.x,-distance*sun.z)>215,'Leaf shadow missing at projected position')
 assert(shade(0,0)<5,'Projected shadow collapsed into the contact shadow')
 tex.dispose();leaf.geometry.dispose();leaf.material.dispose()
}
// Test the geometry as seen by the camera. Clearance on the plate alone
// cannot tell whether the berries on the nearer cut hide the farther one.
async function checkServingGap(bytes){
 const T=await import('three')
 const end=20+bytes.readUInt32LE(12)
 const {nodes,meshes,accessors,bufferViews,cameras}=JSON.parse(bytes.subarray(20,end))
 const root=nodes.find(n=>n.name==='Tartine')
 const frame=n=>new T.Matrix4().compose(new T.Vector3(...(n.translation||[0,0,0])),
   new T.Quaternion(...(n.rotation||[0,0,0,1])).normalize(),new T.Vector3(...(n.scale||[1,1,1])))
 for(const view of ['A','C']){
  const cam=nodes.find(n=>n.name==='View '+view)
  const perspective=cameras[cam.camera].type==='perspective'
  const dish=frame(cam).invert().multiply(frame(root))
  const axis=Array.from({length:90},(_,i)=>[Math.cos(i*Math.PI/90),Math.sin(i*Math.PI/90)])
  const bounds=[0,1].map(()=>axis.map(()=>[Infinity,-Infinity]))
  const outlines=[[],[]]
  const v=new T.Vector3()
  for(const i of root.children){
   const n=nodes[i],e=n.extras||{}
   // Include every fruit/spread variant in the envelope of its own slice.
   const side=e.onToast?0:n.name==='End slice'||e.topping?.startsWith('second:')?1:-1
   if(side<0||e.onPlate||e.plateCrumb)continue
   const transform=dish.clone().multiply(frame(n))
   const isBread=n.name==='Served slice'||n.name==='End slice'
   for(const prim of meshes[n.mesh].primitives){
    const a=accessors[prim.attributes.POSITION],b=bufferViews[a.bufferView]
    assert.equal(a.componentType,5126)
    const start=end+8+(b.byteOffset||0)+(a.byteOffset||0)
    for(let j=0;j<a.count;j++){
     const offset=start+j*(b.byteStride||12)
     v.set(bytes.readFloatLE(offset),bytes.readFloatLE(offset+4),bytes.readFloatLE(offset+8)).applyMatrix4(transform)
     if(perspective)v.divideScalar(-v.z)
     if(!perspective&&isBread)outlines[side].push([v.x,v.y])
     for(let k=0;k<axis.length;k++){
      const d=v.x*axis[k][0]+v.y*axis[k][1],range=bounds[side][k]
      range[0]=Math.min(range[0],d)
      range[1]=Math.max(range[1],d)
     }
    }
   }
  }
  // Measure the two cuts in plan. The long flat edge spans almost the
  // entire loaf within a narrow strip. A reversed crown cannot pass.
  if(!perspective){
   const span=a=>Math.max(...a)-Math.min(...a)
   const bearings=[126,116].map(a=>a*Math.PI/180)
   const heelCentres=[]
   const widths=outlines.map((points,i)=>{
    // Check each heel on its own bearing so a parallel pair fails.
    const angle=bearings[i],c=Math.cos(angle),s=Math.sin(angle)
    const u=points.map(([x,y])=>x*c+y*s),h=points.map(([x,y])=>y*c-x*s)
    const sole=Math.min(...h),width=span(u)
    assert(span(u.filter((_,i)=>h[i]<sole+.005))>.76*width,'Heel facing the wrong way')
    const mid=(Math.min(...u)+Math.max(...u))/2
    heelCentres.push(new T.Vector2(mid*c-sole*s,mid*s+sole*c))
    return width
   })
   const along=new T.Vector2(Math.cos(bearings[0]),Math.sin(bearings[0]))
   const offset=heelCentres[1].clone().sub(heelCentres[0]).dot(along)
   assert(offset>.013&&offset<.017,'Check the stagger between the two heels')
   console.log('Heel offset in mm',(offset*1000).toFixed(1))
   assert(Math.min(...widths)>.94*Math.max(...widths),'Plated slices differ in width')
   console.log('Heel widths in mm',widths.map(w=>(w*1000).toFixed(1)))
  }
  const [p,q]=bounds
  const gap=Math.max(...p.map(([lo,hi],k)=>Math.max(lo-q[k][1],q[k][0]-hi)))
  // 3 mm in plan or 0.003 of the focus distance in perspective.
  assert(Number.isFinite(gap)&&gap>.003,'Slices or toppings overlap in view '+view)
  if(!perspective)assert(gap>.009&&gap<.017,'Check spacing between the two servings')
  console.log('Projected clearance',view,gap.toFixed(4))
 }
}
;(async()=>{
 const {flours,pastes,bits,section,readBake,encodeBake,initial}=require('./batch.cjs')
 const {solar}=require('./solar.cjs')
 const at=(month,hour)=>solar(new Date(2026,month,21,hour),'fallback')
 const noon=m=>Math.max(...[11,12,13,14].map(h=>at(m,h).altitude))
 assert(noon(5)>72&&noon(11)<28)
 assert(at(5,0).altitude<0&&at(5,0).lamp===1)
 assert(at(2,9).sun[0]<at(2,14).sun[0])
 assert.equal(at(11,12).skyFill,0)
 for(const month of [2,8]){
  assert(at(month,12).skyFill>.5)
  assert(at(month,12).skyFill<at(5,12).skyFill)
 }
 for(let month=0;month<12;month++)for(let h=0;h<24;h++){
  const q=at(month,h)
  assert(Math.abs(Math.hypot(...q.sun)-1)<1e-8)
  if(q.altitude<=0)assert.equal(q.direct,0)
  if(q.altitude<=-3)assert.equal(q.skyFill,0)
  for(const t of [q.skyFill,q.west,q.violet,q.gold,q.lamp,q.day,q.direct])assert(t>=0&&t<=1)
  if(q.altitude < -16 || q.altitude > 11)assert.equal(q.violet,0)
  if(q.altitude > -6 && q.altitude < -3)assert(q.violet>.95)
 }
 const kinds=Object.keys(bits)
 assert.deepEqual([Object.keys(flours).length,Object.keys(pastes).length,kinds.length],[6,10,7])
 const pairs=[[],...kinds.map(id=>[id]),...kinds.flatMap((a,i)=>kinds.slice(i+1).map(b=>[a,b]))]
 let count=0
 const {smear,scatter,proof,crossSection,hit,cuts}=require('./lamination.cjs')
 const {separate,inside}=require('./handful.cjs')
 const counts=new Set()
 for(const selected of pairs){
  const prep={bits:selected,paste:'jam'}
  const sites=scatter(prep)
  assert.deepEqual(sites,scatter({...prep,paste:'cheese'}))
  if(selected.length===1)counts.add(sites.length)
  if(selected.length)assert.notDeepEqual(sites,scatter({...prep,toss:1}))
  for(const toss of [0,1,2,731,999999]){
   const group=scatter({...prep,toss})
   assert.deepEqual(new Set(group.map(p=>p.kind)),new Set(selected))
   for(const [id,p] of group.entries()){
    assert(inside(p)&&p.id===id&&p.r>0&&p.h>0&&p.b>0)
    assert(group.slice(0,id).every(q=>separate(p,q)))
   }
  }
  const bound=proof(prep).final.kernels
  assert.deepEqual(section('crumbLoaf',prep),section('crumbBack',prep))
  assert.deepEqual(section('crumbFront',prep),section('crumbPass1',prep))
  for(let cut=1;cut<=4;cut++){
   const {pieces}=section('crumbPass'+cut,prep)
   assert.deepEqual(pieces,bound.map(p=>hit(p,cut)).filter(Boolean))
   assert(pieces.every(p=>p.a>0&&p.b>0))
  }
  for(const flavour in flours)for(const paste in pastes){
   const state={flavour,paste,bits:selected}
   assert.deepEqual(readBake(new URLSearchParams(encodeBake(state))),state)
   count++
  }
 }
 assert.deepEqual(readBake(new URLSearchParams('flavour=bad&paste=bad&bits=walnuts,walnuts,unknown,chips,olives')),{...initial,bits:['walnuts','chips']})
 assert(counts.size>=4)
 const replay={...initial,bits:['raisins'],toss:13}
 assert.deepEqual(scatter(readBake(new URLSearchParams(encodeBake(replay)))),scatter(replay))
 const tomato=readBake(new URLSearchParams(require('./menu.cjs').fillings['Tomato-fill'][1].slice(1)))
 assert.deepEqual(tomato,{...initial,paste:'tomato',bits:['olives'],toss:7})
 assert.deepEqual(scatter(tomato),scatter({...tomato,paste:'jam'}))
 const profiles=new Set()
 for(let y=-75;y<75;y++)for(let x=-131;x<131;x++){
  const detail=[]
  const height=smear(x,y,'tomato',detail)
  assert(Number.isFinite(height)&&height>=0&&height<14)
  if(height<1)continue
  if(detail[0]>.5)profiles.add('pulp')
  if(detail[2]>.4)profiles.add('seed')
  if(detail[2]<-.4)profiles.add('basil')
 }
 assert.equal(profiles.size,3)
 for(const pass of cuts.keys()){
  const cut=section('crumbPass'+pass,tomato)
  assert(cut.pieces.some(q=>q.kind==='olives'))
  assert(cut.lines.some(line=>line.some(p=>p.w>.3)))
 }
 // Replay a deformed batch including a contact formed after rolling.
 const batch={...initial,bits:['walnuts','raisins']}
 const run=proof(batch)
 assert(run.final.contacts>run.frames[0].contacts)
 const mass=a=>a.reduce((s,v)=>s+v,0)
 const {contact}=require('./ferment.cjs')
 const particles=run.final.kernels.map(p=>({...p,cov:[[0,0],[0,1],[0,2],[1,1],[1,2],[2,2]].map(([i,j])=>
   p.axes.reduce((sum,a)=>sum+a[i]*a[j],0))}))
 const before=run.frames[0].mass
 for(const f of run.frames){
  assert(f.mass.every(v=>Number.isFinite(v)&&v>=0))
  assert(Math.abs(mass(f.mass)-mass(before))<.001)
  assert(f.centres.flat().every(Number.isFinite))
  particles.forEach((p,i)=>p.pos=f.centres[i])
  for(const [i,p] of particles.entries())for(let j=0;j<i;j++)
   assert((contact(p,particles[j])?.depth||0)<.01,'Unresolved contact during proofing')
 }
 const flow=state=>{const r=proof(state);return r.frames.at(-1).mass.reduce((s,v,i)=>s+Math.abs(v-r.frames[0].mass[i]),0)}
 assert(flow({...batch,paste:'lemon'})>flow({...batch,paste:'peanut'}))
 assert.notDeepEqual(run.frames.at(-1).mass,proof({...batch,bits:[]}).frames.at(-1).mass)
 const mid=crossSection(batch,.51,5)
 assert(mid.lines.length>0)
 assert.deepEqual(run.at(0).origin(10,11),[10,11])
 assert.notDeepEqual(run.final.origin(10,11),[10,11])
 assert.deepEqual(run.at(.51).origin(10,11),mid.origin(10,11))
 assert.deepEqual(mid.pieces,crossSection(batch,.51,5).pieces)
 assert.equal(crossSection({...batch,paste:'none'},.4,4).lines.length,0)
 assert.equal(crossSection({...batch,bits:[]},.32,0).pieces.length,0)
 const moved={...initial,moves:{29:[-15,-15]}}
 assert.deepEqual(readBake(new URLSearchParams(encodeBake(moved))),moved)
 assert(section('crumbBack',initial).pieces.some(p=>p.id===29))
 assert(!section('crumbBack',moved).pieces.some(p=>p.id===29))
 assert(section('crumbPass1',moved).pieces.some(p=>p.id===29))
 assert.equal(section('crumbPass2',initial).pieces.length,0)
 for(const paste in pastes)for(const i of cuts.keys()){
  const {lines}=section('crumbPass'+i,{bits:[],paste})
  assert.equal(lines.length===0,paste==='none')
  for(const line of lines)for(const p of line){
   assert(p.error<.02)
   assert(smear(...p.source,paste)>.35)
  }
 }
 console.log(count,'bake combinations and five shared knife planes checked')
 await checkBouquet()
 const {choices,recipes}=require('./menu.cjs')
 const {servingModel}=await import('./toppings.js')
 const {areas}=await import('./outlines.js')
 // Verify that exported alternatives have no hidden fruit left in the scene.
 const bytes=fs.readFileSync(path.join(kit,'stages.glb'))
 await checkServingGap(bytes)
 const buffer=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)
 for(const state of Object.values(recipes)){
  const selected=new Set(Object.entries(state).filter(([,v])=>v!=='none').map(pair=>pair.join(':')))
  const model=servingModel(buffer,selected)
  const head=Buffer.from(await model.slice(0,20).arrayBuffer())
  assert.equal(head.readUInt32LE(8),model.size)
  const doc=JSON.parse(await model.slice(20,20+head.readUInt32LE(12)).text())
  const root=doc.nodes.find(node=>node.name==='Tartine')
  const slices=root.children.map(i=>doc.nodes[i].name).filter(name=>name.endsWith(' slice'))
  assert.deepEqual(slices.sort(),['End slice','Served slice'])
  const board=doc.nodes.find(node=>node.name==='Remainder')
  const remaining=board.children.map(i=>doc.nodes[i].name).filter(name=>name.startsWith('Left slice '))
  assert.deepEqual(remaining.sort(),['Left slice 2','Left slice 3'])
  const active=root.children.map(index=>doc.nodes[index].extras?.topping).filter(Boolean)
  assert.deepEqual(new Set(active),selected)
  const flakes=doc.nodes.filter(n=>n.extras?.plateCrumb)
  if(state.spread==='pistachioCream')assert.equal(flakes.length,0)
  else assert(flakes.length>=9 && flakes.every(n=>n.extras.topping==='spread:'+state.spread))
  assert(doc.nodes.every(n=>!n.extras?.stage||['fixed','serve'].includes(n.extras.stage)))
  assert(doc.scenes[0].nodes.some(i=>doc.nodes[i].name==='Plate'))
 }
 console.log('Eight serving exports checked')
 for(const name of ['fresh','tip','rib'])assert.deepEqual(areas('Tartine',name),[1,1,0,0])
 for(const name of ['paste','tex_country','tex_crumbFront','figSkin','pith','tex_honeyfig']){
   const [r,g]=areas('Tartine',name)
   assert.equal(r+g,1,'Invalid toast coverage for '+name)
 }
 assert.equal(areas('Plate','porcelain')[1],1)
 const b=await chromium.launch({executablePath,headless:true,args})
 try{
 const context=await b.newContext({viewport:{width:1172,height:823},offline:true})
 const p=await context.newPage(),errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,220))})
 // Simulate a reader loading only the archive contents with the network disabled.
 let gallery=false
 await p.route('**/*',async route=>{
   const url=route.request().url(),file=url.slice(local('').length).split('?')[0]
   if(url.startsWith(local('')) && (file==='Kitchen.html'||(gallery&&/^(ink\.html|source\/reference\/(?:14[2-9]|15[0-9]|151[0-9]|152[08])-[a-zA-Z-]+\.jpg|views\/[a-zA-Z-]+\.jpg)$/.test(file)))){
     return route.fulfill({path:path.join(kit,file)})
   }
   console.error('Unexpected request',url.slice(0,120))
   errors.push(url.slice(0,120));return route.abort()
 })
 p.setDefaultTimeout(120000)
 const frame=async(view,step='rise',part='')=>{
   await p.waitForSelector('canvas[data-ready="'+view+'-'+step+'"][data-part="'+part+'"]')
   console.log('OK',view,step,part)
 }
 await p.goto(local('Kitchen.html')+'?light=studio#stage=rise&view=B')
 await frame('B')
 // Compare the two lighting paths on exactly the same body of geometry.
 // Sample the middle of the bowl shot, away from UI and animated steam.
 const swatch=()=>p.locator('canvas').evaluate(canvas=>{
   const probe=document.createElement('canvas')
   probe.width=96;probe.height=64
   const ctx=probe.getContext('2d')
   ctx.drawImage(canvas,.18*canvas.width,.30*canvas.height,.64*canvas.width,
                 .54*canvas.height,0,0,96,64)
   return Array.from(ctx.getImageData(0,0,96,64).data)
 })
 const daylight=await swatch()
 async function checkDownload(name){
  assert.equal(await p.getAttribute('#glb','download'),name)
  const hash=await p.evaluate(async()=>{
   const data=await (await fetch(document.querySelector('#glb').href)).arrayBuffer()
   return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),n=>n.toString(16).padStart(2,'0')).join('')
  })
  const expected=await p.evaluate(n=>JSON.parse(document.querySelector('#exports').textContent)[n].sha,name)
  assert.equal(hash,expected)
  if(fs.existsSync(path.join(kit,name)))assert.equal(hash,require('node:crypto').createHash('sha256').update(fs.readFileSync(path.join(kit,name))).digest('hex'))
 }
 await checkDownload('Dough-Days.glb')
 const angle=await p.innerText('#angle')
 let box=await p.locator('canvas').boundingBox()
 await p.mouse.move(box.x+box.width*.5,box.y+box.height*.55)
 await p.mouse.down()
 await p.mouse.move(box.x+box.width*.6,box.y+box.height*.48,{steps:2})
 await p.mouse.up()
 await p.waitForFunction(value=>document.getElementById('angle').innerText!==value,angle)
 await p.click('#reset')
 await p.waitForFunction(value=>document.getElementById('angle').innerText===value,angle)
 console.log('Orbit and reset OK')
 for(const part of ['Camomile','Butter']){await p.click('[data-part="'+part+'"]');await frame('all','rise',part)}
 await p.selectOption('#objects','Rim');await p.click('#inspect');await frame('all','rise','Rim')
 await p.click('[data-step=serve]');await frame('C','serve')
 assert.equal(await p.innerText('#angle'),'俯角 35°')
 const shot=await p.locator('#display').boundingBox()
 assert(Math.abs(shot.width/shot.height-1.5)<.005)
 assert.equal(await p.locator('#objects option[value=Napkin]').count(),0)
 assert.equal(await p.locator('#objects option[value=PinServe]').count(),1)
 assert.equal(await p.locator('#objects option[value=Pin]').count(),0)
 await p.click('[data-view=B]');await frame('B','serve')
 await p.click('[data-view=C]');await frame('C','serve')
 assert(await p.isVisible('#breakfast'))
 for(const layer of ['spread','fruit','garnish','second']){
   const values=await p.locator('#'+layer+' option').evaluateAll(items=>items.map(e=>e.value))
   assert.deepEqual(values,Object.keys(choices[layer]))
 }
 // The second serving can change on its own. The URL and exported
 // selection should carry the companion and preserve the first cut.
 assert.equal(await p.inputValue('#second'),'berry')
 await p.selectOption('#second','citrus')
 await p.waitForSelector('canvas[data-recipe="custom"]')
 assert(p.url().includes('second=citrus'))
 assert.equal(await p.inputValue('#spread'),'pistachioCream')
 assert.equal(await p.inputValue('#fruit'),'fig')
 await p.selectOption('#second','berry')
 await p.waitForSelector('canvas[data-recipe="C"]')
 // Exercise independent finishes and check that the downloaded file
 // contains real surfaces, not just the base ingredients.
 const finishes=ids=>p.waitForSelector('canvas[data-ready="C-serve"][data-finishes="'+ids+'"]')
 await finishes('')
 await p.check('#maple');await finishes('maple')
 assert(p.url().endsWith('view=C&maple=1'))
 await p.check('#powder');await finishes('maple,powder')
 assert(p.url().endsWith('view=C&maple=1&powder=1'))
 await p.check('#maple2');await finishes('maple,powder,maple2')
 await p.check('#powder2');await finishes('maple,powder,maple2,powder2')
 assert(p.url().endsWith('view=C&maple=1&powder=1&maple2=1&powder2=1'))
 const [file]=await Promise.all([p.waitForEvent('download'),p.click('#glb')])
 const out=fs.readFileSync(await file.path()),end=20+out.readUInt32LE(12)
 assert.equal(out.readUInt32LE(8),out.length)
 await file.delete()
 const doc=JSON.parse(out.subarray(20,end))
 assert.equal(doc.buffers[0].byteLength+end+8,out.length)
 const extras=doc.scenes[doc.scene||0].nodes.map(i=>doc.nodes[i]).filter(n=>n.extras?.finish)
 assert.deepEqual(extras.map(n=>[n.extras.finish,n.extras.slice]),[['maple',1],['powder',1],['maple',2],['powder',2]])
 const positions=extras.map(n=>doc.accessors[doc.meshes[n.mesh].primitives[0].attributes.POSITION])
 for(const i of [0,1]){
   const a=positions[i],b=positions[i+2]
   const distance=Math.hypot(...[0,2].map(k=>(a.min[k]+a.max[k]-b.min[k]-b.max[k])/2))
   assert(distance>.065&&distance<.14,'Two finishes must land on separate slices')
 }
 for(const n of extras){
   const prim=doc.meshes[n.mesh].primitives[0]
   const pos=doc.accessors[prim.attributes.POSITION]
   assert(pos.count>1000 && pos.min.every((x,i)=>x<pos.max[i]))
   assert.equal(pos.count,doc.accessors[prim.attributes.NORMAL].count)
   const mat=doc.materials[prim.material]
   assert.equal(mat.name,n.extras.finish)
   const alpha=mat.pbrMetallicRoughness.baseColorFactor[3]
   if(mat.name==='maple'){
     assert.equal(mat.alphaMode,'BLEND')
     assert(alpha>0 && alpha<1)
   }else assert.equal(alpha,1)
 }
 await p.uncheck('#maple');await finishes('powder,maple2,powder2')
 await p.uncheck('#powder2');await finishes('powder,maple2')
 await p.selectOption('#second','cocoa')
 await p.waitForFunction(()=>location.hash.includes('second=cocoa'))
 await finishes('powder,maple2')
 await p.uncheck('#powder');await finishes('maple2')
 await p.check('#powder2');await finishes('maple2,powder2')
 await p.uncheck('#maple2');await finishes('powder2')
 await p.selectOption('#recipe','Cheese')
 await finishes('')
 console.log('Finish controls, URL, recipe reset and GLB export checked')
 await p.waitForSelector('canvas[data-recipe="Cheese"]')
 assert.equal(await p.inputValue('#fruit'),'kiwi')
 assert.equal(await p.inputValue('#garnish'),'blueberry')
 assert(await p.isChecked('#herb'))
 assert(p.url().endsWith('view=C&recipe=Cheese'))
 await p.selectOption('#fruit','none')
 await p.waitForSelector('canvas[data-recipe="custom"]')
 assert(p.url().includes('&fruit=none'))
 await p.selectOption('#garnish','strawberry')
 await p.selectOption('#objects','Berry');await p.click('#inspect');await frame('all','serve','Berry')
 assert(p.url().includes('part=Berry'))
 await p.selectOption('#garnish','blueberry');await frame('C','serve')
 assert(await p.locator('#objects option[value=Berry]').isDisabled())
 await p.selectOption('#objects','Blueberry');await p.click('#inspect');await frame('all','serve','Blueberry')
 await p.selectOption('#recipe','Lemon');await frame('C','serve')
 assert(await p.locator('#objects option[value=Blueberry]').isDisabled())
 await p.selectOption('#objects','Blueberries');await p.click('#inspect');await frame('all','serve','Blueberries')
 await p.selectOption('#fruit','none');await frame('C','serve')
 await p.click('[data-view=A]');await frame('A','serve')
 assert.equal(await p.inputValue('#fruit'),'none')
 await p.selectOption('#recipe','C')
 await p.waitForSelector('canvas[data-recipe="C"]')
 await p.click('#together');await frame('table','serve')
 assert(await p.isHidden('#states'))
 await checkDownload('Dough-Days-Serve.glb')
 await p.selectOption('#objects','Pot');await p.click('#inspect');await frame('all','serve','Pot')
 await p.click('#lid');assert.equal(await p.innerText('#lid'),'盖上锅盖')
 await p.click('#lid');assert.equal(await p.innerText('#lid'),'揭开锅盖')
 await p.click('[data-step=slice]');await frame('B','slice')
 assert(await p.isHidden('#breakfast'))
 assert.equal(await p.locator('#objects option[value=Pin]').count(),1)
 assert.equal(await p.locator('#objects option[value=PinServe]').count(),0)
 await p.click('[data-view=A]');await frame('A','slice')
 await p.selectOption('#objects','Bread');await p.click('#inspect');await frame('all','slice','Bread')
 assert((await p.innerText('#detail')).includes('四片'))
 await p.selectOption('#objects','BreadReverse')
 await p.click('#inspect');await frame('all','slice','BreadReverse')
 await p.click('[data-view=A]');await frame('A','slice')
 await p.click('[data-step=fresh]');await frame('A','fresh')
 assert(await p.isDisabled('#earlier'))
 await p.click('#later');await frame('A','knead')
 assert.equal(await p.locator('#glb').getAttribute('download'),'stages.glb')
 const model=await p.evaluate(async()=>Array.from(new Uint8Array(await (await fetch(document.querySelector('#glb').href)).arrayBuffer(),0,4)))
 assert.deepEqual(model,[103,108,84,70])
 await p.setViewportSize({width:390,height:844})
 const fit=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await fit()
 const shapes=['Fresh','Knead','Press','Rolling','Sheet','Fold','Roll','Rise','Round','Oval']
 assert.deepEqual(await p.locator('#dough option').evaluateAll(list=>list.map(o=>o.value)),shapes.flatMap(k=>k==='Sheet'?['sheet','fill']:[k.toLowerCase()]))
 await p.selectOption('#dough','rolling');await frame('A','rolling')
 await p.click('#inspect');await frame('all','rolling','Rolling')
 for(const key of shapes.slice(4)){
  if(key==='Fold'){
   await p.click('#later');await frame('all','fill','Sheet')
   await p.waitForSelector('canvas[data-layer="spread"]')
   await p.click('#later')
   await p.waitForSelector('canvas[data-layer="sprinkle"]')
  }
  await p.click('#later');await frame('all',key.toLowerCase(),key)
  assert.equal(await p.inputValue('#objects'),key)
  await fit()
 }
 assert(await p.isDisabled('#later'))
 await p.click('#earlier');await frame('all','round','Round')
 await p.setViewportSize({width:1172,height:823})
 // Follow one edited loaf through the two prep tools, export and plate.
 await p.click('[data-step=fill]');await frame('A','fill')
 await p.waitForSelector('canvas[data-layer="spread"]')
 assert(await p.isHidden('#bits'))
 assert.equal(await p.locator('#flavour option').count(),6)
 assert.equal(await p.locator('#paste option').count(),10)
 await p.selectOption('#paste','tomato')
 assert.equal(await p.inputValue('#paste'),'tomato')
 const savoury=readBake(new URLSearchParams(new URL(p.url()).hash.slice(1)))
 assert.deepEqual(savoury,{...initial,paste:'tomato'})
 await p.selectOption('#flavour','matcha')
 await p.selectOption('#paste','cheese')
 await p.click('[data-layer=sprinkle]')
 await p.click('#clearBits')
 assert(p.url().includes('bits=none'))
 await p.check('#bits input[value=cranberries]')
 await p.check('#bits input[value=pistachios]')
 assert.equal(await p.locator('#bits input:disabled').count(),5)
 const expectedBake={flavour:'matcha',paste:'cheese',bits:['cranberries','pistachios']}
 const confirmBake=async()=>{
  await p.waitForFunction(expected=>document.querySelector('canvas').dataset.batch===JSON.stringify(expected),expectedBake)
  assert.deepEqual(readBake(new URLSearchParams(new URL(p.url()).hash.slice(1))),expectedBake)
 }
 await confirmBake()
 // Move a real pistachio between two knife planes on the overhead sheet.
 {
 const box=await p.locator('canvas').boundingBox()
 const scale=Math.min(box.height/391,box.width/574)
 const screen=(x,y)=>[box.x+box.width/2+x*scale,box.y+box.height/2-y*scale]
 const seed=scatter(expectedBake)[8]
 await p.mouse.move(...screen(seed.x,seed.y))
 await p.mouse.down()
 await p.waitForSelector('#track')
 assert.match(await p.textContent('#trackLabel'),/开心果仁 09 · 第 1 刀切到/)
 await p.mouse.move(...screen(-12,65))
 await p.mouse.up()
 await p.waitForSelector('#undoMoves')
 await p.waitForFunction(()=>document.getElementById('trackLabel').textContent.includes('第 2 刀切到'))
 const shifted=readBake(new URLSearchParams(new URL(p.url()).hash.slice(1)))
 assert(shifted.moves[8]&&Math.abs(shifted.moves[8][0]+12)<2)
 await p.click('#undoMoves');await confirmBake()
 }
 const [bakeFile]=await Promise.all([p.waitForEvent('download'),p.click('#glb')])
 const baked=fs.readFileSync(await bakeFile.path())
 const bakedDoc=JSON.parse(baked.subarray(20,20+baked.readUInt32LE(12)))
 assert.equal(baked.readUInt32LE(8),baked.length)
 assert.deepEqual(bakedDoc.scenes[0].extras.bake,expectedBake)
 const sheet=bakedDoc.nodes.find(n=>n.name==='Sheet')
 assert.deepEqual(sheet.children.map(i=>bakedDoc.nodes[i].extras?.filling).filter(Boolean),['smear','scatter'])
 for(const name of ['tex_country','tex_crumbLoaf','tex_crumbFront','tex_crumbPass1']){
  const map=bakedDoc.materials.find(m=>m.name===name).pbrMetallicRoughness.baseColorTexture.index
  assert.equal(bakedDoc.images[bakedDoc.textures[map].source].mimeType,'image/png')
 }
 await bakeFile.delete()
 await p.click('#later');await frame('A','fold');await confirmBake()
 await p.waitForSelector('#track.buried')
 await p.click('#later');await frame('A','roll')
 await p.waitForSelector('#track.buried')
 await p.click('[data-step=slice]');await frame('A','slice');await confirmBake()
 await p.waitForSelector('#trackNote')
 await p.click('#closeTrack')
 assert(await p.isHidden('#trackNote'))
 await p.click('#toss')
 expectedBake.toss=1
 await confirmBake()
 await p.click('[data-step=serve]');await frame('C','serve');await confirmBake()
 assert.equal(await p.inputValue('#spread'),'pistachioCream')
 await p.selectOption('#recipe','Chocolate')
 await confirmBake()
 assert.equal(await p.inputValue('#paste'),'cheese')
 await fit()
 await p.click('[data-step=rise]');await frame('B');await confirmBake()
 await p.click('#inside')
 await p.waitForSelector('#probe')
 assert(p.url().includes('inside=1'))
 await p.locator('#proof').fill('40')
 await p.locator('#depth').fill('-21')
 assert.equal(await p.innerText('#progress'),'40%')
 assert(p.url().includes('depth=-21&proof=40'))
 const sample=crossSection(expectedBake,.4,-21)
 assert.equal(await p.innerText('#inPlane'),'剖面内 '+sample.pieces.length+' 粒')
 assert.equal(await p.innerText('#contacts'),'累计接触 '+sample.contacts+' 对')
 await p.click('#playProof')
 await p.waitForFunction(()=>document.getElementById('proof').valueAsNumber>40)
 await p.click('#playProof')
 assert.equal(await p.getAttribute('#playProof','aria-pressed'),'false')
 await p.locator('#proof').fill('100')
 await p.click('#inside')
 assert(await p.isHidden('#probe'))
 await p.click('[data-step=slice]');await frame('B','slice');await confirmBake()
 assert(!p.url().includes('inside=')&&await p.isHidden('#riseControls'))
 console.log('Filling tools, proof playback, section, export and independent serving checked')
 await p.goto(local('Kitchen.html')+'?shadows=classic&light=studio#stage=rise&view=B')
 await frame('B')
 const classic=await swatch()
 for(const image of [classic,daylight]){
   assert(image.filter((v,i)=>i%4===3&&v>200).length>96*64*.75,'Empty kitchen render')
 }
 const delta=daylight.map((v,i)=>Math.abs(v-classic[i])).filter((_,i)=>i%4!==3)
 const mean=delta.reduce((a,b)=>a+b,0)/delta.length
 assert(mean>.25&&mean<32,'Window light comparison out of range: '+mean)
 console.log('Window and classic sun rendered, mean channel difference',mean.toFixed(2))
 await p.click('#clock summary')
 await p.locator('#clockTime').fill('0')
 await p.waitForFunction(()=>document.querySelector('#clockLabel').textContent.includes('00:00'))
 assert(new URL(p.url()).searchParams.get('time')==='00:00')
 await p.locator('#clockTime').fill('720')
 await p.waitForFunction(()=>document.querySelector('#clockLabel').textContent.includes('12:00'))
 await p.selectOption('#season','summer')
 assert.equal(new URL(p.url()).searchParams.get('season'),'summer')
 assert.equal(await p.inputValue('#clockTime'),'720')
 await p.click('#clockAuto')
 assert.equal(await p.inputValue('#season'),'')
 assert(!new URL(p.url()).searchParams.has('season'))
 assert.equal(await p.getAttribute('#clockAuto','aria-pressed'),'true')
 assert(!new URL(p.url()).searchParams.has('time'))
 console.log('Manual time and return to device clock OK')
 await p.click('[data-part="Window"]')
 await frame('all','rise','Window')
 await p.locator('#clockTime').fill('720')
 const viewsBySeason=[]
 for(const season of ['spring','summer','autumn','winter']){
   await p.selectOption('#season',season)
   await p.waitForSelector('canvas[data-season="'+season+'"]')
   await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))))
   const shot=await swatch()
   for(const other of viewsBySeason){
     assert(shot.filter((v,i)=>i%4!==3&&Math.abs(v-other[i])>15).length>400,'Window failed to change for '+season)
   }
   viewsBySeason.push(shot)
 }
 console.log('Four distinct window views rendered')
 const weatherFrame=async mode=>{
  await p.selectOption('#weather',mode)
  await p.waitForSelector('canvas[data-weather="'+mode+'"]')
  await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))))
  return swatch()
 }
 const rain=await weatherFrame('rain')
 assert.equal(new URL(p.url()).searchParams.get('weather'),'rain')
 const differs=(a,b)=>a.filter((v,i)=>i%4!==3&&Math.abs(v-b[i])>10).length
 assert(differs(rain,viewsBySeason[3])>400,'Missing rain light')
 await p.waitForTimeout(320)
 assert(differs(rain,await swatch())>5,'No moving rain')
 await weatherFrame('snow')
 assert.equal(await p.inputValue('#season'),'winter')
 await p.selectOption('#season','summer')
 await p.waitForSelector('canvas[data-weather="cloudy"][data-season="summer"]')
 assert.equal(new URL(p.url()).searchParams.get('weather'),'cloudy')
 await weatherFrame('clear')
 assert(!new URL(p.url()).searchParams.has('weather'))
 console.log('Rain motion, weather light and seasonal snow controls OK')
 await p.setViewportSize({width:390,height:844})
 gallery=true
 await p.goto(local('ink.html')+'#Camomile')
 await p.locator('#hero').evaluate(el=>el.decode())
 await fit()
 assert.equal(await p.locator('#roll a').count(),57)
 await p.selectOption('#jump','Tomato-fill')
 await p.waitForSelector('a#model[href$="paste=tomato&bits=olives&toss=7"]')
 await p.selectOption('#jump','B-fill')
 await p.waitForSelector('a#model[href*="flavour=matcha&paste=cheese"]')
 await p.selectOption('#jump','Camomile')
 await p.waitForSelector('a#model[href$="part=Camomile"]')
 await p.click('#next')
 await p.waitForSelector('a#model[href$="part=Butter"]')
 await p.locator('#hero').evaluate(el=>el.decode())
 await p.click('#next')
 await p.waitForSelector('a#model[href$="part=Salt"]')
 await p.click('#compare')
 await p.locator('#old').evaluate(el=>el.decode())
 await fit()
 assert.equal(await p.locator('#old').evaluate(img=>img.naturalWidth),1200)
 const split=p.locator('#split')
 await split.focus()
 await split.press('ArrowRight')
 assert.equal(await split.inputValue(),'51')
 assert.equal(await p.locator('#jump').inputValue(),'Salt')
 await p.selectOption('#jump','Sugar')
 await p.waitForSelector('#old[src$="146-Sugar.jpg"]')
 await p.locator('#old').evaluate(el=>el.decode())
 await fit()
 const bouquetViews=new Set('B-slice Camomile B-knead RestRise table-serve B'.split(' '))
 const windowViews=new Set('A A-serve B-knead B B-slice B-serve Hob Bowl Tartine-serve table-serve Pin Tea'.split(' '))
 for(const id of ['A-serve','Butter','B-knead','B','A','A-knead','B-slice','Rim','table-serve','Camomile','RestRise','A-slice','Bread-slice','Remainder-serve',
                  'Bowl','Pin','Spreader','Tea','B-serve','KnifeSlice-slice','Tartine-serve','Pot','Towel','Sink','Oven','Hob','Worktop']){
  const version=['Bread-slice','KnifeSlice-slice'].includes(id)?'1528':['A-serve','B-serve','table-serve'].includes(id)?'1511':id.endsWith('-slice')?'1510':id==='Tartine-serve'?'159':id==='Remainder-serve'?'157':bouquetViews.has(id)?'153':windowViews.has(id)?'152':['Butter','Tea','Spreader','Tartine-serve','Pot','B-serve','table-serve',
      'Hob','Oven','Sink','Worktop','Towel'].includes(id)?'151':id==='Rim'?'146':['Pot','B','B-knead','A','A-knead','Bowl'].includes(id)?'150':'149'
  await p.selectOption('#jump',id)
  await p.waitForSelector('#old[src$="'+version+'-'+id+'.jpg"]')
  await p.locator('#old').evaluate(el=>el.decode())
  if(id==='Tartine-serve'){
    // Bound both ink failures using the thick and faint archives.
    const [thick,faint,now]=await p.evaluate(async()=>{
      const earlier=new Image()
      earlier.src='source/reference/158-Tartine-serve.jpg'
      const measure=async (image,index)=>{
        await image.decode()
        const ctx=document.createElement('canvas').getContext('2d')
        // Register the same leaf in the two macro shots. The projected
        // blade axis changes from -39° to +46° and the footprint shrinks
        // by about 21% in area. Keep the archival samples at native size.
        if(index===2){
          ctx.imageSmoothingEnabled=false
          ctx.translate(30.5,27)
          ctx.rotate(-85*Math.PI/180)
          ctx.scale(1/.89,1/.89)
          ctx.drawImage(image,-690,-381)
        }else ctx.drawImage(image,663,299,61,54,0,0,61,54)
        const {data}=ctx.getImageData(0,0,61,54)
        // The window shadow scales both the ink brightness and the green
        // channel differences. Compare both in the same sunlit exposure.
        const leaf=[]
        for(let i=0;i<data.length;i+=4)
          if(data[i+1]>data[i]+10 && data[i+1]>data[i+2]+25)leaf.push(data[i+1])
        leaf.sort((a,b)=>a-b)
        const light=leaf[leaf.length>>1]/139 // 15.9 sunlit leaf
        let dark=0,green=0
        for(let i=0;i<data.length;i+=4){
          if(data[i]<100*light && data[i+1]<72*light)dark++
          if(data[i+1]>data[i]+18*light && data[i+1]>data[i+2]+30*light)green++
        }
        return {dark,green}
      }
      return Promise.all([earlier,document.getElementById('old'),document.getElementById('hero')].map(measure))
    })
    const weight=(now.dark-faint.dark)/(thick.dark-faint.dark)
    assert(now.green>faint.green*.9 && weight>.20 && weight<.60,
      'Check mint visibility and ink weight '+JSON.stringify({thick,faint,now}))
    console.log('Mint detail, dark pixels in 15.8 / 15.9 / current',thick.dark,faint.dark,now.dark)
  }
  await fit()
 }
 await p.click('#compare')
 for(const id of ['Jam','Chocolate','Cheese','Preserve','Peanut','Lemon','C']){
  const shot=id+'-serve',version=id==='C'?'1528':id==='Peanut'?'1519':id==='Lemon'?'1518':id==='Preserve'?'1517':'1520'
  await p.selectOption('#jump',shot)
  await p.waitForSelector('a#model[href$="stage=serve&view=C'+(id==='C'?'':'&recipe='+id)+'"]')
  assert.equal(await p.innerText('#compare'),'对比 15.'+version.slice(2))
  await p.click('#compare')
  await p.locator('#old[src$="'+version+'-'+shot+'.jpg"]').evaluate(img=>img.decode())
  await fit()
  await p.click('#compare')
 }
 for(const k of shapes){
  const stage=k.toLowerCase()
  await p.selectOption('#jump',k+'-'+stage)
  await p.waitForSelector('a#model[href$="stage='+stage+'&part='+k+'"]')
  assert(await p.isHidden('#compare'))
  await fit()
 }
 assert(await p.locator('#overlay').isHidden())
 assert(await p.locator('#full').evaluate(el=>!el.inert))
 console.log('14.6 to 15.28 comparisons with 15.56, keyboard and mobile OK')
 const photos=await p.evaluate(async()=>Promise.all(Array.from(document.querySelectorAll('#roll img'),async img=>{img.loading='eager';await img.decode();return img.naturalWidth+'×'+img.naturalHeight})))
 assert(photos.every(s=>s==='1200×800'))
 await p.click('#overview')
 await p.waitForSelector('#studies:not([hidden])')
 await fit()
 assert.equal(await p.locator('#studyGrid a').count(),13)
 await p.click('#studyGrid a[href="#Fold-fold"]')
 await p.waitForSelector('#single:not([hidden])')
 assert.equal(await p.inputValue('#jump'),'Fold-fold')
 await p.click('#breakfasts')
 await p.waitForSelector('#studyGrid.meals')
 await fit()
 assert.equal(await p.locator('#studyGrid a').count(),8)
 await p.click('#studyGrid a[href="#Chocolate-serve"]')
 await p.waitForSelector('a#model[href$="stage=serve&view=C&recipe=Chocolate"]')
 await p.locator('#hero').evaluate(img=>img.decode())
 await fit()
 await p.click('#next')
 await p.waitForSelector('a#model[href$="stage=serve&view=C&recipe=Cheese"]')
 await fit()
 assert.deepEqual(errors,[])
 console.log('Offline kit OK, only local files used, 57 images decoded, mobile layout fits.')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
