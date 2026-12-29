import {recipes,choices,captions,title} from './menu.cjs'

// Export the visible serving. Keep the original GLB buffers byte-for-byte,
// selecting only the requested children of the toast and the active stage.
export function servingModel(buffer,chosen){
 const view=new DataView(buffer)
 const end=20+view.getUint32(12,true)
 const json=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,end-20)))
 const nodes=json.nodes
 const scene=json.scenes[json.scene||0]
 const toast=nodes.find(n=>n.name==='Tartine')
 toast.children=toast.children.filter(i=>!nodes[i].extras?.topping||chosen.has(nodes[i].extras.topping))
 scene.nodes=scene.nodes.filter(i=>[undefined,'fixed','serve'].includes(nodes[i].extras?.stage))
 const index=new Map()
 function retain(id){
  index.set(id,index.size)
  nodes[id].children?.forEach(retain)
 }
 scene.nodes.forEach(retain)
 json.nodes=Array.from(index.keys(),id=>nodes[id])
 for(const node of json.nodes)if(node.children)node.children=node.children.map(i=>index.get(i))
 scene.nodes=scene.nodes.map(i=>index.get(i))
 const text=new TextEncoder().encode(JSON.stringify(json))
 const padded=(text.length+3)&~3
 const header=new Uint8Array(20+padded).fill(32)
 header.set(new Uint8Array(buffer,0,20))
 header.set(text,20)
 const fields=new DataView(header.buffer)
 fields.setUint32(8,header.length+buffer.byteLength-end,true)
 fields.setUint32(12,padded,true)
 return new Blob([header,new Uint8Array(buffer,end)],{type:'model/gltf-binary'})
}

export function toppings(group,redraw){
 const $=id=>document.getElementById(id)
 const layers=Object.keys(choices)
 const recipe=$('recipe')
 for(const [id,label] of Object.entries(captions))recipe.add(new Option(label,id))
 const custom=new Option('自选搭配','custom')
 custom.disabled=true;recipe.add(custom)
 let selected,active
 for(const layer of layers){
  const field=$(layer)
  if(layer!=='herb')for(const [id,label] of Object.entries(choices[layer]))field.add(new Option(label,id))
  field.onchange=()=>{
   select({...selected,[layer]:layer==='herb'?(field.checked?'mint':'none'):field.value})
   redraw()
  }
 }
 recipe.onchange=()=>{select(recipes[recipe.value]);redraw()}
 function select(state){
  selected=state
  active=new Set(layers.map(k=>k+':'+state[k]))
  for(const k of layers){
   if(k==='herb')$('herb').checked=state.herb==='mint'
   else $(k).value=state[k]
  }
  recipe.value=Object.keys(recipes).find(k=>layers.every(l=>recipes[k][l]===state[l]))||'custom'
  for(const mesh of group.children){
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
  },
  get id(){return recipe.value},
  get selection(){return active},
  get label(){return title(selected)},
  get info(){
   const garnish=selected.garnish==='none'?'':'，盘边配'+choices.garnish[selected.garnish]
   return '蔓越莓核桃欧包'+(selected.herb==='mint'?'，点缀薄荷':'')+garnish+'。'
  },
  get hash(){
   if(recipe.value==='C')return ''
   return '&'+(recipe.value==='custom'?new URLSearchParams(selected):'recipe='+recipe.value)
  }
 }
}
