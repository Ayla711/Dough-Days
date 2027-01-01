import {recipes,choices,title,finishes,finishId,defaults} from './menu.cjs'

// Export the visible serving. Keep the original GLB buffers byte-for-byte,
// selecting only the requested children of the toast and the active stage.
export function servingModel(buffer,chosen,decorations=[],batch=null){
 const view=new DataView(buffer)
 const end=20+view.getUint32(12,true)
 const json=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,end-20)))
 const nodes=json.nodes
 const scene=json.scenes[json.scene||0]
 if(chosen){
  const toast=nodes.find(n=>n.name==='Tartine')
  toast.children=toast.children.filter(i=>!nodes[i].extras?.topping||chosen.has(nodes[i].extras.topping))
  scene.nodes=scene.nodes.filter(i=>[undefined,'fixed','serve'].includes(nodes[i].extras?.stage))
 }
 const index=new Map()
 function retain(id){
  if(index.has(id))return
  index.set(id,index.size)
  nodes[id].children?.forEach(retain)
 }
 scene.nodes.forEach(retain)
 json.nodes=Array.from(index.keys(),id=>nodes[id])
 for(const node of json.nodes)if(node.children)node.children=node.children.map(i=>index.get(i))
 scene.nodes=scene.nodes.map(i=>index.get(i))
 // The two finishes are generated against the selected surface in world
 // coordinates. Append them as roots and leave the source BIN unmodified.
 const binary=[new Uint8Array(buffer,end+8)]
 let length=binary[0].byteLength
 function accessor(array,itemSize,limits={}){
  const floats=itemSize===3
  const bufferView=json.bufferViews.push({buffer:0,byteOffset:length,byteLength:array.byteLength,
    target:floats?34962:34963})-1
  binary.push(array)
  length+=array.byteLength
  return json.accessors.push({bufferView,componentType:floats?5126:5125,
    count:array.length/itemSize,type:floats?'VEC3':'SCALAR',...limits})-1
 }
 // Reuse the source geometry. The maps are shared between facing cuts,
 // so swap the image once rather than baking a flat copy of every slice.
 if(batch){
  scene.extras={...scene.extras,bake:batch.state}
  for(const material of json.materials){
   const pbr=material.pbrMetallicRoughness
   if(batch.tints.has(material.name))pbr.baseColorFactor=[...batch.tints.get(material.name),1]
   const face=batch.maps.get(material.name.slice(4))
   if(!face||!material.name.startsWith('tex_'))continue
   const image=json.images[json.textures[pbr.baseColorTexture.index].source]
   const uri=face.canvas.toDataURL('image/png')
   const pixels=Uint8Array.from(atob(uri.slice(uri.indexOf(',')+1)),c=>c.charCodeAt(0))
   image.mimeType='image/png'
   image.bufferView=json.bufferViews.push({buffer:0,byteOffset:length,byteLength:pixels.length})-1
   const pad=(-pixels.length)&3
   binary.push(pixels,new Uint8Array(pad));length+=pixels.length+pad
  }
 }
 for(const {geometry:g,userData,material:mat} of decorations){
  const name=userData.finish||userData.surface
  g.computeBoundingBox()
  const attributes={POSITION:accessor(g.attributes.position.array,3,{
    min:g.boundingBox.min.toArray(),max:g.boundingBox.max.toArray()}),
    NORMAL:accessor(g.attributes.normal.array,3)}
  if(g.attributes.color)attributes.COLOR_0=accessor(g.attributes.color.array,3)
  const indices=accessor(new Uint32Array(g.index.array),1)
  const liquid=name==='maple'
  const material=json.materials.push({name,alphaMode:liquid?'BLEND':'OPAQUE',pbrMetallicRoughness:{
    baseColorFactor:[...mat.color.toArray(),liquid?.48:1],metallicFactor:0,roughnessFactor:liquid?.12:.88}})-1
  const mesh=json.meshes.push({name,primitives:[{attributes,material,indices}]})-1
  if(userData.finish)scene.nodes.push(json.nodes.push({mesh,name:userData.finishId,
    extras:{finish:name,slice:userData.slice}})-1)
  else{
   const sheet=json.nodes.find(n=>n.name==='Sheet')
   sheet.children.push(json.nodes.push({mesh,name,translation:sheet.translation.map(v=>-v),extras:{filling:name}})-1)
  }
 }
 json.buffers[0].byteLength=length
 const text=new TextEncoder().encode(JSON.stringify(json))
 const padded=(text.length+3)&~3
 const header=new Uint8Array(20+padded).fill(32)
 header.set(new Uint8Array(buffer,0,20))
 header.set(text,20)
 const fields=new DataView(header.buffer)
 fields.setUint32(8,header.length+8+length,true)
 fields.setUint32(12,padded,true)
 return new Blob([header,new Uint32Array([length,0x004e4942]),...binary],{type:'model/gltf-binary'})
}

export function toppings(group,redraw){
 const $=id=>document.getElementById(id)
 const layers=Object.keys(choices)
 const recipe=$('recipe')
 for(const [id,plate] of Object.entries(recipes))recipe.add(new Option(title(plate),id))
 const custom=new Option('自选搭配','custom')
 custom.disabled=true;recipe.add(custom)
 let selected,active
 const ids=[1,2].flatMap(slice=>Object.keys(finishes).map(name=>finishId(name,slice)))
 const enabled=()=>Object.fromEntries(ids.map(id=>[id,$(id).checked]))
 const presetHas=(key,id)=>defaults[key]?.includes(id)??false
 function resetFinishes(key,params){
  for(const id of ids)$(id).checked=params?.has(id)?params.get(id)==='1':presetHas(key,id)
 }
 for(const id of ids)$(id).onchange=redraw
 for(const layer of layers){
  const field=$(layer)
  if(layer!=='herb')for(const [id,label] of Object.entries(choices[layer]))field.add(new Option(label,id))
  field.onchange=()=>{
   select({...selected,[layer]:layer==='herb'?(field.checked?'mint':'none'):field.value})
   redraw()
  }
 }
 recipe.onchange=()=>{resetFinishes(recipe.value);select(recipes[recipe.value]);redraw()}
 function select(state){
  selected=state
  active=new Set(layers.map(k=>k+':'+state[k]))
  for(const k of layers){
   if(k==='herb')$('herb').checked=state.herb==='mint'
   else $(k).value=state[k]
  }
  recipe.value=Object.keys(recipes).find(k=>layers.every(l=>recipes[k][l]===state[l]))||'custom'
  for(const mesh of group.children){
   if(mesh.userData.finish)continue
   const id=mesh.userData.topping
   mesh.visible=!id||active.has(id)
  }
 }
 return {
  read(params){
   const preset=params.get('recipe')
   const state={...(Object.hasOwn(recipes,preset)?recipes[preset]:recipes.C)}
   for(const key of layers)if(Object.hasOwn(choices[key],params.get(key)))state[key]=params.get(key)
   select(state)
   resetFinishes(recipe.value,params)
  },
  get id(){return recipe.value},
  get selection(){return active},
  get finishes(){return enabled()},
  get decorations(){return group.children.filter(m=>m.userData.finish&&m.visible)},
  get label(){return title(selected)},
  get info(){
   const garnish=selected.garnish==='none'?'':'，盘边配'+choices.garnish[selected.garnish]
   const extra=slice=>($(finishId('maple',slice)).checked?'，淋枫糖浆':'')+($(finishId('powder',slice)).checked?'，撒糖粉':'')
   return '两片手切欧包，第一片配'+title(selected)+extra(1)+(selected.herb==='mint'?'，点缀薄荷':'')+'，第二片配'+choices.second[selected.second]+extra(2)+garnish+'。'
  },
  get hash(){
   const query=new URLSearchParams()
   if(recipe.value==='custom')for(const key of layers)query.set(key,selected[key])
   else if(recipe.value!=='C')query.set('recipe',recipe.value)
   for(const [id,on] of Object.entries(enabled()))
    if(on!==presetHas(recipe.value,id))query.set(id,on?'1':'0')
   return query.size?'&'+query:''
  }
 }
}
