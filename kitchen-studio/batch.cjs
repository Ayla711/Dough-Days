// The prep menu uses the game's flavour.ts, spreads.ts and fill.ts ids.
// Plating has its own menu. In particular, jam here means rose preserve.
const {cuts,section,sites}=require('./lamination.cjs')
const flours={
 plain:['原味白面包','#ffffff','#ffffff','#ffffff'],
 rose:['玫瑰','#eec3b8','#ffcec7','#ffedf1'],
 cocoa:['可可','#ae7256','#b47959','#bb927d'],
 matcha:['抹茶','#a6b95b','#b8db7e','#d2edaf'],
 sesame:['黑芝麻','#aaa29a','#c1b9bc','#dfdbe2'],
 wheat:['全麦','#d9a26d','#e1b580','#e8d4bc']
}
// Body, cooked rim and the light trapped inside a folded ribbon.
const pastes={
 none:['不抹酱'],jam:['玫瑰果酱','#bc2544','#882036','#f69076'],
 chocolate:['巧克力酱','#602e21','#47201b','#b4653c'],
 sesame:['黑芝麻酱','#433841','#352731','#aa8982'],
 cheese:['奶油奶酪','#ffedcf','#bd884c','#fffbe9'],
 lemon:['柠檬凝乳','#f4ad27','#c06917','#ffe994'],
 peanut:['花生酱','#c27a40','#86421e','#ffc176'],
 pistachioCream:['开心果酱','#96a13e','#65702a','#e2df75'],
 preserve:['蓝莓果酱','#691e4c','#471631','#cd608c']
}
const bits={
 petals:['玫瑰花瓣','#c93c60','#842246','#ff9a99'],
 walnuts:['核桃','#bb6d2f','#75351e','#ffcf85'],
 cranberries:['蔓越莓干','#ab293b','#681f2f','#fc8970'],
 chips:['巧克力豆','#582921','#391b21','#bd7753'],
 olives:['橄榄','#41403a','#29222a','#a89b71'],
 pistachios:['开心果仁','#94a536','#74432a','#e7dd71'],
 raisins:['金葡萄干','#dc8930','#8c421a','#ffdc73']
}
const initial={flavour:'plain',paste:'jam',bits:['walnuts']}
const pick=(dict,value,otherwise)=>Object.hasOwn(dict,value)?value:otherwise
function readBake(q){
 const ids=q.has('bits')?q.get('bits').split(','):initial.bits
 const batch={flavour:pick(flours,q.get('flavour'),'plain'),paste:pick(pastes,q.get('paste'),initial.paste),
  bits:[...new Set(ids.filter(id=>Object.hasOwn(bits,id)))].slice(0,2)}
 const moves={}
 for(const entry of (q.get('move')||'').split('_')){
  if(!/^\d+,-?\d+,-?\d+$/.test(entry))continue
  const [id,x,y]=entry.split(',').map(Number)
  if(sites[id])moves[id]=[x,y]
 }
 const idsMoved=Object.keys(moves)
 if(idsMoved.length&&idsMoved.every(id=>fits({moves},+id,...moves[id])))batch.moves=moves
 return batch
}
function fits(state,id,x,y){
 const site=sites[id]
 if((Math.abs(x)/174)**3.3+(Math.abs(y)/111)**3.3>1)return false
 return sites.every(p=>{
  const [u,v]=state.moves?.[p.id]||[p.x,p.y]
  return p.id===id||Math.hypot(x-u,y-v)>1.09*(site.r+p.r)
 })
}
function encodeBake({flavour,paste,bits,moves}){
 return (flavour==='plain'?'':'&flavour='+flavour)+(paste===initial.paste?'':'&paste='+paste)
  +(bits.join()===initial.bits.join()?'':'&bits='+(bits.join()||'none'))
  +(moves?'&move='+Object.entries(moves).map(([id,p])=>[id,...p].join()).join('_'):'')
}
module.exports={flours,pastes,bits,initial,readBake,encodeBake,cuts,section,fits}
