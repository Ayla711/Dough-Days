// The prep menu uses the game's flavour.ts, spreads.ts and fill.ts ids.
// Plating has its own menu. In particular, jam here means rose preserve.
const flours={
 plain:['原味白面包','#f6e3c6','#ffffff','#ffffff'],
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
 return {flavour:pick(flours,q.get('flavour'),'plain'),paste:pick(pastes,q.get('paste'),initial.paste),
  bits:[...new Set(ids.filter(id=>Object.hasOwn(bits,id)))].slice(0,2)}
}
function encodeBake({flavour,paste,bits}){
 return (flavour==='plain'?'':'&flavour='+flavour)+(paste===initial.paste?'':'&paste='+paste)
  +(bits.join()===initial.bits.join()?'':'&bits='+(bits.join()||'none'))
}
// kind, x, height, position along loaf, three radii, tilt. The same recipe
// persists when the unserved loaf moves to the right hand board.
const recipe=[
 [0,-82,22,1,4.5,2.5,5,.52],[0,-65,35,-3,5.9,2.9,7,.66],
 [0,-58,37,1,2.8,2.1,5,.34],[0,-33,64,-1,5.1,4.4,6,.35],
 [1,12,78,2,9.4,4.9,8,-.37],[1,20,82,-1,3,1.9,4,.26],
 [0,40,39,1,3.8,5.9,6,.1], [1,74,19,-4,7.2,3.4,7,.48],
 [1,-6,28,4.7,3.7,2,5,.17],[0,-23,57,-5.7,2.3,1.4,6,.36],
 [0,-83,20,-19,3.6,2.9,5,.42],[0,-58,36,-22,5.4,4.2,5,.61],
 [0,-50,40,-25,2.9,2.2,6,.08],[1,-32,69,-24,6.5,3.6,5,.29],
 [0,-7,82,-23,4.4,3.9,6,-.45],[1,39,67,-20,9,5.2,7,-.24],
 [1,48,69,-23,2.6,1.9,6,.23],[0,25,32,-25,4.9,3.8,6,-.54],
 [1,68,18,-22,6.1,2.9,6,.52],[0,-11,28,-17.4,3.5,2,5,.1]
]
// Each knife pass is a depth at the centre plus slopes along the
// horizontal and vertical axes. Adjacent slices share a cut surface.
const cuts=[[-1,0,0],[-21,.035,-.024],[-38.8,-.017,.026],[-62,.024,.008],[-81,-.027,-.033]]
recipe.push(
 [0,-79,21,-40,4.8,3.9,6.5,.27],[1,-49,53,-36,7.3,4.7,6.2,.34],
 [0,-22,22,-38,4.1,5.3,7,-.48],[0,-15,26,-43,2.7,2.1,5,-.31],
 [1,24,57,-41,7.9,4.3,7,.8],[0,56,29,-37,5.7,3.2,7,-.3],
 [0,65,32,-34,2.4,2.2,5,.23],[0,-6,85,-37,3.8,3.1,5,.43],
 [1,-74,25,-65,6.9,3.9,8,.18],[0,-32,63,-65,3.7,5.4,6.1,.95],
 [0,-29,52,-66,3.2,2.7,5,.43],[1,-8,39,-59,7.8,4.8,7.7,-.52],
 [0,36,23,-60,4,3.7,7.6,.68],[0,41,21,-56,2.2,2.6,6.1,1],
 [1,58,50,-60,6.5,4.2,6,-.68],[0,14,77,-65,4.8,3.3,5.9,-.31],
 [0,-58,18,-79,4.9,4.1,6,.48],[1,-27,48,-81,8.8,4,9,-.58],
 [1,-17,51,-82,3.9,2.6,7,.76],[0,-7,23,-80,3.2,3.8,6,-.69],
 [0,4,63,-84,4.3,3.9,6.2,.4],[1,37,25,-82,5.4,4.2,7.3,.46],
 [0,53,37,-83,4.7,2.8,6,-.48],[0,57,32,-84,2,2.8,6,-.13]
)
// A cut sees only the pieces intersected by its plane. Opposite faces
// and both plated pieces reuse the corresponding pass, even after rotation.
function section(slot,selected){
 const pass={crumbLoaf:0,crumbBack:0,crumbFront:1}[slot]??Number(slot.slice(-1))
 const [depth,slope,tiltZ]=cuts[pass],pieces=[]
 if(selected.length)recipe.forEach(([lane,x,z,y,rx,rz,ry,tilt],id)=>{
  const d=(depth+slope*x+tiltZ*(z-43)-y)/ry
  if(Math.abs(d)>=1)return
  const size=Math.sqrt(1-d*d)
  pieces.push({kind:selected[lane%selected.length],id,x:x+.28*d*rx,z:z-.17*d*rz,
   a:rx*size*1.09,b:rz*size*1.12,angle:tilt+.33*d})
 })
 return {pass,pieces}
}
module.exports={flours,pastes,bits,initial,readBake,encodeBake,cuts,recipe,section}
