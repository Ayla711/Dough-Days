// Ink on maple. Coordinates follow each plank in mm. A nib can lift, reload
// on the same grain and leave a much fainter second fibre along its edge.
module.exports=function timber(c,w,k,pitch,knot,path){
 let state=(w*7189+7919*k+56431)>>>0
 const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
 const range=(a,b)=>a+(b-a)*random(),sign=()=>random()<.5?-1:1
 const {sin,cos,exp,PI}=Math
 const l=k*pitch
 const ink='#502615',umber='#67351e',honey='#ffce83'
 // Cubic ramps give the nib a quick, loaded heel and a long taper. Vary the
 // pressure and the ink load separately to leave pale passages in wide strokes.
 function mark(a,b,curve,width,density,tint=ink,heel=range(.07,.81)){
  if(b-a<1)return
  const n=Math.ceil((b-a)*1.75)+4,top=[],bottom=[]
  const phase=random()*6.28,fall=range(.10,.87),dry=range(.08,.37)
  const fade=c.createLinearGradient(a,0,b,0)
  const pigment=(s,alpha)=>fade.addColorStop(s,tint+Math.round(Math.min(1,alpha)*255).toString(16).padStart(2,'0'))
  pigment(0,.38);pigment(.09,.89);pigment(Math.max(.1,fall-.095),.91)
  pigment(fall,dry);pigment(fall+.065,.92);pigment(.97,.65);pigment(1,.11)
  let drift=0
  for(let j=0;j<=n;j++){
   const t=j/n,x=a+(b-a)*t,q=(t<heel?t/heel:(1-t)/(1-heel))
   const lift=Math.pow(Math.max(0,q),.68)
   const load=.32+.69*exp(-((t-heel)**2)/.029)+.24*sin(t*8+phase)**2
   drift=.86*drift+range(-.05,.05)
   const y=curve(x,t)+.092*cos(.23*x+phase)+.064*sin(.57*x+phase)+drift
   const pressure=width*lift**.48*load*(.93+.16*sin(.115*x+phase)+range(-.14,.14))
   top.push([x,y-pressure*.58]);bottom.push([x,y+pressure*.42])
  }
  c.globalAlpha=density*(tint===honey?1:.87);c.fillStyle=fade;c.beginPath()
  c.moveTo(...top[0])
  for(const p of top.concat(bottom.reverse()))c.lineTo(...p)
  c.closePath();c.fill();c.globalAlpha=1
 }
 // A run is a family of lines with a shared bend, not a row of parallel rules.
 function run(x,length,y,weight,spread,count){
  const end=x+length,base=path(y),bend=range(-2.1,2.3)
  const t=z=>(z-x)/length
  const g=z=>base(z)+bend*sin(t(z)*3.8)+.36*sin(t(z)*11)+.009*bend*(z-x)
  const heel=range(.11,.8),dark=weight>1.05
  mark(x,end,g,weight,dark?.92:.79,ink,heel)
  const focus=x+length*heel
  if(dark){
   mark(focus-length*.14,focus+length*.10,z=>g(z)+.68,.84,.63,ink)
   mark(focus-length*.17,focus+length*.26,z=>g(z)+1.12,.83,.56,honey)
  }
  const flip=sign()
  for(let j=0;j<count;j++){
   const side=(j%2?-1:1)*flip,offset=side*spread*(.31+.25*j)*range(.8,1.3)
   const head=x+length*range(-.24,.61),tail=head+length*range(.28,.99)
   const release=range(-.25,.4),mode=random()
   const fork=(z,u)=>g(z)+offset*(mode<.39?.16+.84*sin(PI*u)**.77:mode<.74?.26+u+release:.12+(1-u)**2)
   mark(head,tail,fork,Math.min(weight,1.48)*range(.54,.87),range(.59,.87),j%2?umber:ink)
  }
  // Fine splinters on just one end of the cut. Preserve clean wood between runs.
  if(random()<.77){
   const foot=focus+range(-23,24),side=sign()
   for(let j=0;j<4;j++){
    const dx=range(-9,9)+foot+j*4.2,off=side*range(1.4,6.8),slope=range(-1.65,1.65)
    mark(dx,dx+range(6,35),(z,u)=>g(z)+off+slope*u,range(.5,1.14),range(.52,.87))
   }
  }
 }
 // Stress lines sweep around knots. The core is split, heavy on one lip,
 // and dissolves into a few short hooked arcs at the opposite end.
 function eye([x,y,r]){
  const core=z=>y+.16*r*sin((z-x)/r*.88)+.045*(z-x)
  const arm=(z,u)=>core(z)+.24*r*sin(PI*u)
  mark(x-1.5*r,x+1.48*r,core,.72*r,.89,umber,.35)
  mark(x-1.38*r,x+1.3*r,arm,.38*r,.92,ink,.5)
  mark(x-1.26*r,x+.91*r,(z,u)=>core(z)+.03*r*sin(PI*u),r*.18,.95,ink)
  mark(x-.84*r,x+.98*r,z=>core(z)-r*.35,.88,.73,honey)
  for(let side of [-1,1]){
   for(let i=0;i<6;i++){
    const a=x-r*(1.36+.59*i+range(.15,1.23)),b=x+r*(1.84+1.08*i+range(.25,1.06))
    const gap=(.46+i*.36)*r*side,drift=range(-.16,.18)
    const stream=z=>{
     const u=(z-a)/(b-a)
     return core(z)+gap*(sin(PI*u)**2)**.38*(1+.29*cos(PI*u))+drift*r*u
    }
    const sliced=i===2||i===4
    mark(a,sliced?x+r*.37:b,stream,range(.82,1.66),range(.66,.97),ink,range(.24,.71))
    if(sliced){
     // Stretch the last flick rather than tracing the arc past its tip and
     // folding it back into a spurious V in the butter close-up.
     const from=x+r*range(.57,1.2)
     mark(from,b+1.4*r,(_,t)=>stream(from+(b-from)*t)+side*.59,.78,.78)
    }
    if(i===0||i===3)mark(a+r,b-2*r,z=>stream(z)+.88,.79,.46,honey)
   }
  }
 }
 // A break in the grain near the board joint is visible at the pantry station.
 // Avoid a repeated 'stripe' rhythm down the full length of the counter.
 const layout=[
  [8,26,53,67,104,122],[12,43,68,77,99,112,124],[5,17,42,70,86,114],
  [12,29,64,82,96,122],[7,23,36,56,88,118],[8,28,56,75,101,115,124]
 ][k]
 for(let [j,dy] of layout.entries()){
  const y=l+dy+range(-3.8,3.8)
  for(let x=range(-174,-32);x<w;){
   const span=range(79,272),bold=random()<.44
   const close=knot&&Math.abs(y-knot[1])<2.4*knot[2]&&x<knot[0]+4*knot[2]&&x+span>knot[0]-4*knot[2]
   if(!close)run(x,span,y+range(-1.6,1.6),bold?range(1.24,1.95):range(.78,1.24),range(3.8,9.5),bold?4:1+j%3)
   x+=span+range(-42,91)
  }
 }
 if(w===680){
  if(k===1){
   run(116,342,140,1.76,5,4)
   run(239,184,197,1.59,9,3)
   run(268,80,217,.99,5,1)
  }
  if(k===2){
   run(-51,190,282,1.28,8.1,4)
   run(-18,128,308,1.47,7,4)
   run(9,107,347,1.23,9.2,3)
   run(54,138,382,1.38,6.6,4)
  }
 }
 // Drag a nearly empty nib between selected runs. These long hairlines
 // alternate between catching in the wood and slipping off it.
 for(let i=0;i<w/158;i++){
  const a=range(-197,w-128),b=a+range(164,420),depth=range(-5.2,5.6)
  const y=l+range(10,pitch-9)
  if(knot&&Math.abs(y-knot[1])<2.25*knot[2])continue
  const curve=path(y),slope=range(-5.2,5.2)
  const drift=z=>curve(z)+slope*((z-a)/(b-a)-.5)+depth*sin(3.05*(z-a)/(b-a))
  mark(a,b,drift,range(.79,1.16),.75,umber,range(.18,.56))
  const join=range(.24,.76)
  mark(a-9,a+join*(b-a),(z,t)=>drift(z)+depth*(1-t),range(.79,1.21),.77)
  if(random()<.53)mark(a+join*(b-a)-2,a+join*(b-a)+range(19,72),z=>drift(z)+.82,.85,.62)
 }
 if(knot)eye(knot)
 if(k){
  // A fine join on either side of a warm shallow groove.
  mark(-8,w+20,x=>l+.71+.096*sin(.16*x),1.03,.89,ink)
  for(let x=range(-72,6);x<w;x+=range(118,271)){
   const n=range(104,260),gap=range(2.4,5.5)
   mark(x,x+n,(z,u)=>l+.46+gap*(1-u)**2,range(.86,1.76),.81)
   mark(x+11,x+n-18,z=>l+1.83,.97,.62,honey)
  }
 }
}
