// The prep menu uses the game's flavour.ts, spreads.ts and fill.ts ids.
// Plating has its own menu. In particular, jam here means rose preserve.
const {cuts,section}=require('./lamination.cjs')
const {scatter,fits}=require('./handful.cjs')
// Raw dough, cut crumb, then crust ramp from baked heel to unbrowned lip.
const flours={
 plain:['原味白面包','#ffffff','#ffffff',null],
 rose:['玫瑰','#eec3b8','#ffcec7',['#461c20','#883237','#c35551','#e48b7a','#ffbba3','#ffe6d2']],
 cocoa:['可可','#ae7256','#b47959',['#211018','#482326','#713931','#874431','#a36245','#bc835e']],
 matcha:['抹茶','#a6b95b','#bfd88c',['#332015','#6b4022','#956a32','#b99748','#d1c676','#f0ebb5']],
 sesame:['黑芝麻','#aaa29a','#c1b9bc',['#201924','#41323b','#675253','#917871','#bba59a','#e8dbcf']],
 wheat:['全麦','#d9a26d','#e1b580',['#30150d','#632913','#994a1c','#be722e','#e2a45a','#f8d798']]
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
 preserve:['蓝莓果酱','#691e4c','#471631','#cd608c'],
 tomato:['番茄罗勒酱','#c6431b','#792719','#ffac49']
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
 const toss=Number(q.get('toss'))
 if(Number.isInteger(toss)&&toss>0&&toss<1000000)batch.toss=toss
 const moves={},sites=scatter(batch)
 for(const entry of (q.get('move')||'').split('_')){
  if(!/^\d+,-?\d+,-?\d+$/.test(entry))continue
  const [id,x,y]=entry.split(',').map(Number)
  if(sites[id])moves[id]=[x,y]
 }
 const idsMoved=Object.keys(moves)
 if(idsMoved.length&&idsMoved.every(id=>fits({...batch,moves},+id,...moves[id])))batch.moves=moves
 return batch
}
function encodeBake({flavour,paste,bits,moves,toss}){
 return (flavour==='plain'?'':'&flavour='+flavour)+(paste===initial.paste?'':'&paste='+paste)
  +(bits.join()===initial.bits.join()?'':'&bits='+(bits.join()||'none'))
  +(toss?'&toss='+toss:'')
  +(moves?'&move='+Object.entries(moves).map(([id,p])=>[id,...p].join()).join('_'):'')
}
module.exports={flours,pastes,bits,initial,readBake,encodeBake,cuts,section,fits}
