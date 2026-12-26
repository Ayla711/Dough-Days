const {createCanvas}=require('@napi-rs/canvas'),fs=require('fs')
fs.mkdirSync('textures',{recursive:true})
let canvas,c,W,H,state=72193
const r=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296),U=(a,b)=>a+r()*(b-a)
function begin(w,h,col){W=w;H=h;canvas=createCanvas(w,h);c=canvas.getContext('2d');c.fillStyle=col;c.fillRect(0,0,w,h)}
function save(k,grain=4){
 const px=c.getImageData(0,0,W,H)
 for(let i=0;i<px.data.length;i+=4){let q=grain*(r()-.5);for(let j=0;j<3;j++)px.data[i+j]+=q}
 c.putImageData(px,0,0)
 fs.writeFileSync('textures/'+k+'.jpg',canvas.toBuffer('image/jpeg',95))
}
function dot(x,y,a,b,col){c.beginPath();c.ellipse(x,y,a,b,U(0,3),0,Math.PI*2);c.fillStyle=col;c.fill()}
function fleck(count,cols,a,b){for(let i=0;i<count;i++){let s=U(a,b);dot(r()*W,r()*H,s,s*U(.3,1),cols[i%cols.length])}}
begin(780,600,'#ffe5be')
for(const axis of [0,1]){
 c.save();if(axis){c.translate(W,0);c.rotate(Math.PI/2)}
 const s=axis?H:W
 for(let [x,w] of [[.08,16],[.92,16],[.11,3],[.89,3],[.13,2],[.87,2],[.27,5],[.5,6],[.73,5]]){
  c.fillStyle=x<.2||x>.8?'#ae4925d0':'#bb79467a';c.fillRect(x*s-w/2,0,w,900)}
 for(let i=0;i<s;i+=3){c.fillStyle='#a0794829';c.fillRect(i,0,1,900)}c.restore()
}
save('linen',21)
const {sin,cos,exp,PI}=Math
function stroke(start,end,path,size,alpha,col='#65341d'){
 const n=Math.max(10,Math.ceil((end-start)/1.45)),a=U(.16,.65),phi=r()*6.28,top=[],bottom=[]
 for(let j=0;j<=n;j++){
  const t=j/n,x=start+(end-start)*t
  const y=path(x,t)+size*(.065*sin(x*.38+phi)+.1*sin(x*.095+phi)+.07*(r()-.5))
  const lift=sin(PI*.5*(t<a?t/a:(1-t)/(1-a)))**.54
  const half=size*.5*lift*(.93+.21*sin(x*.078+phi)+.1*sin(x*.32+phi))
  top.push([x,y-half]);bottom.push([x,y+half])
 }
 c.beginPath();c.moveTo(...top[0]);for(let p of top.concat(bottom.reverse()))c.lineTo(...p)
 c.globalAlpha=alpha;c.fillStyle=col;c.fill();c.globalAlpha=1
}
// Fine clustered strokes with broad unmarked intervals, bending around a walnut eye.
function veins(w,l,pitch,knot,path){
 const [kx,ky,R]=knot||[-1e3,0,5]
 for(let band=0;band<5;band++){
  let y=l+pitch*([.026,.207,.49,.63,.868][band]+U(-.035,.035))
  if(knot&&Math.abs(y-ky)<1.4*R)continue
  const p=path(y)
  for(let x=U(-145,-20);x<w;){
   const reach=U(103,332),to=x+reach,bold=band===0||band===2
   const value=U(.62,.90)*(bold?.95:.87)
   const line=U(.77,1.28)*(bold?1.29:1.02)
   const split=U(2.9,7.2)*(r()<.52?-1:1)
   stroke(x,to,(z,t)=>p(z)+.42*sin(.048*z+t),line,value,'#532912')
   if(r()<.86)stroke(x+5,to-12,(z,t)=>p(z)+split*(.19+.81*sin(PI*t)),.77*line,value*.87,'#642e14')
   if(r()<.78)stroke(x+23,to+11,(z,t)=>p(z)-split*(1.24-1.19*t),.67*line,value*.91)
   if(bold){
    stroke(x-25,to-47,(z,t)=>p(z)-split*1.66-.23*sin(.09*z),line*.72,value*.51)
    stroke(x+6,to-19,z=>p(z)+1.39,.86,.58,'#f6bf74')
   }
   if(r()<.6)for(let i=0;i<3;i++){
    const d=U(-2,1.4);stroke(x+7*i,x+7*i+U(12,41),z=>p(z)+d,.85,value)
   }
   x+=reach+U(-37,108)
  }
 }
 if(knot){
  const heart=x=>ky+.18*R*sin(.085*(x-kx))+.55*cos(.14*x)
  stroke(kx-R*1.56,kx+R*1.31,heart,.38*R,.87,'#48200e')
  for(let s of [-1,1])for(let j=1;j<=5;j++){
   const left=kx-R*(1.75+j*U(.83,2.45)),right=kx+R*(1.85+j*U(.68,1.84))
   const o=s*R*(.09+.41*j)
   stroke(left,right,(x,t)=>heart(x)+o*(1-Math.pow(2*t-1,2))**.79,U(.74,1.31),U(.58,.91),'#562510')
  }
 }
}
function wood(name,w,h,boards,col,knots){
 const res=2.6
 begin(Math.round(w*res),Math.round(h*res),col)
 c.save();c.scale(res,res)
 for(let k=0;k<boards;k++){
  const pitch=h/boards,l=k*pitch
  c.save();c.beginPath();c.rect(0,l,w,pitch);c.clip()
  c.fillStyle=k%3==1?'#a24a1a12':'#ffdd990d';c.fillRect(0,l,w,pitch)
  const [kx,ky,R]=knots[k]||[-500,0,5],phase=U(0,6.28)
  const path=y=>x=>{
   const m=y+2.5*sin(x*.011+phase+y*.012)+.72*sin(x*.032+phase)+1.25*cos(x*.006+y*.039)+.18*sin(x*.102+phase)
   let dx=(x-kx)/R,dy=(m-ky)/R
   return m+1.9*R*Math.tanh(dy*.86)*exp(-dx*dx/128-dy*dy/13)}
  for(let i=0;i<w*.084;i++){
   let y=l+r()*pitch,x=U(-200,w);stroke(x,x+U(80,550),path(y),U(.6,9),U(.025,.14),r()<.5?'#7b3813':'#ffdda6')
  }
  const tabletop=boards>1, startAlpha=tabletop?.37:1
  for(let y=l+U(8,16);y<l+pitch-5;y+=U(14,31)){
   const p=path(y)
   for(let x=U(-220,42);x<w;x+=U(120,312)){
    let end=x+U(86,240),size=U(.72,1.46),alpha=U(.4,.81)*(boards===1?.61:startAlpha)
    stroke(x,end,p,size,alpha)
    let off=U(2.5,6.8)*(r()<.5?1:-1)
    if(r()<.75)stroke(x+28,end+18,(z,t)=>p(z)+off*(.61+.46*sin(PI*t)),size*.8,alpha*.88,'#794221')
    if(r()<.66)stroke(x+11,end-25,(z,t)=>p(z)-off*(1-t)*1.9,size*.87,alpha*.9)
    if(r()<.55)stroke(x+35,end-35,z=>p(z)+1.28,.78,alpha*.86,'#ffe1a0')
    if(r()<.49)for(let j=0;j<3;j++){let a=U(-3,3);stroke(x+8*j,x+8*j+U(8,24),z=>p(z)+a,size*.9,alpha)}
   }
  }
  if(tabletop){
   const restore=state
   veins(w,l,pitch,knots[k],path)
   // Dry pen starts, and long, tapering split ends. Do not repeat a
   // fixed hatch at every seam or fill the quiet middle of every plank.
   for(let j=0;j<4;j++){
    const x=U(-24,w), len=U(29,147), y=l+U(6,pitch-3), curve=path(y)
    const lean=U(-6,5),start=U(.1,.75),pressure=U(.94,1.9)
    const run=(z,t)=>curve(z)+lean*t*t+.29*cos(.05*z)
    stroke(x,x+len,run,pressure,.72,'#482316')
    stroke(x+len*start,x+len+9,(z,t)=>run(z,(z-x)/len)+3.6*(1-t),pressure*.65,.71)
    if(j===2)stroke(x+7,x+len-5,(z,t)=>run(z,t)-1.32,.96,.36,'#ffdea3')
   }
   // Very short spur lines on the unoccupied portions of the grain.
   for(let n=0;n<5;n++){
    const x=U(-20,w),y=l+U(6,pitch-8),run=path(y)
    stroke(x,x+U(17,79),run,U(.64,1.15),.57)
    stroke(x+12,x+U(30,96),(z,t)=>run(z)+2.5*t+.33,.7,.53)
   }
   state=restore
  }
  if(knots[k]&&!tabletop){
   const heart=x=>ky+.31*R*sin((x-kx)/R*.39)+.38*sin(x*.085)
   stroke(kx-R,kx+R*1.6,heart,.51*R,.69)
   for(let s of [1,-1])for(let j=1;j<5;j++){
    stroke(kx-U(1.6,3.4)*R*j,kx+U(2.5,3.8)*R*j,(x,t)=>heart(x)+s*R*(.15+j*.31)*sin(PI*t)**.7,U(.84,1.24),U(.49,.84))
   }}
  if(k){
   c.fillStyle='#572914b0';c.fillRect(0,l,w,1.11)
   c.fillStyle='#ffd69463';c.fillRect(0,l+1.11,w,.87)
   const backup=state
   for(let x=-52;x<w;x+=U(120,268)){
    const turn=U(1,3.8)
    stroke(x,x+U(90,303),(z,t)=>l+turn*(1-t)+.82*sin(z*.032),U(.9,1.45),.79,'#512413')
   }
   state=backup
  }
  c.restore()
 }
 if(name==='kneading'){
  for(let j=0;j<2100;j++){
   const side=j%2?1:-1,q=r()+r()+r()-1.5
   const x=600+side*(153+q*68)+U(-10,10),y=550+U(-78,67)*r()**2+q*(side===1?24:-41)+10*sin(x*.037)
   dot(x,y,U(.21,1.75),U(.24,1.2),'#fff6d7'+(j%3?'8c':'ce'))
   if(j%30===0)dot(x,y,U(3,22),U(2,11),'#fff6d72a')
  }
 }
 c.restore();save(name,6)
}
wood('kneading',1200,800,6,'#da9958',{1:[504,167,8],2:[122,326,6.6],4:[566,609,7.9]})
wood('maple',680,800,6,'#da9958',{1:[269,167,6.4],2:[191,357,5],4:[331,609,9]})
wood('walnut',548,284,1,'#a35432',{0:[401,192,6]})
wood('beech',312,158,1,'#d48745',{})
for(const [name,color,gr] of [['dough','#ffdfa1',7],['crust','#dc772a',17],['crumb','#ffdf9e',12],['fig','#b23431',20],['pistachio','#99a740',10],['salt','#ffedcc',5],['sugar','#e6ac5d',16],['cork','#b87138',22],['paper','#f1dbb5',9]]){
 begin(848,576,color)
 fleck(2600,['#77362132','#fffbd62e'],.2,2)
 if(name==='cork'){
  for(let i=0;i<298;i++){
   const x=r()*W,y=r()*H
   stroke(x,x+U(4,36),(_,t)=>y+5*t,U(1.2,5),U(.31,.89),i%7?'#713511':'#ffc778')
  }
 }
 if(name==='sugar'||name==='salt')fleck(20200,['#6e351e48','#fffbd687','#fffbed5e'],.54,2.5)
 if(name==='cork'||name==='paper'){
   for(let j=0;j<1300;j++){
     const x=r()*W,y=r()*H
     stroke(x,x+U(2,21),(_,t)=>y+7*t,U(1.4,4.7),U(.08,.38),j%3?'#743516':'#ffe0ad')
   }
 }
 if(name==='dough'){
  fleck(90,['#86522397','#fffbeeaa'],.8,3);fleck(130,['#fff9d028','#e7872313'],2,22)
 }
 if(name==='crumb'||name==='crust'){
  fleck(1900,['#81370a5a','#a2542f50','#ffebd254'],.5,4);fleck(146,['#702f1488','#a9493483'],2,8)
  if(name==='crust')fleck(110,['#fffbd536','#ffe7af65'],2,18)
 }
 if(name==='fig'){
  for(let i=0;i<2400;i++){
   let a=r()*PI*2,t=U(.06,.94)
   dot(W/2+t*W*.5*cos(a),H/2+t*H*.5*sin(a),r()*7,r()*5,'#ffe27796')
  }}
 save(name,gr)
}
// Hand-lettered capitals on a warm, thin paper band. The jar UVs bend the letters.
const cap={
 S:'M79 13 C54 -8 12 1 13 25 C12 49 80 48 77 77 C73 103 37 107 8 88',
 U:'M9 3 Q5 45 11 79 C17 107 75 111 77 72 L78 0',
 G:'M78 14 C45 -17 8 11 8 54 C8 93 45 112 78 88 L77 53 L52 53',
 A:'M3 98 Q24 43 42 1 Q48 0 84 100 M21 62 L67 61',
 R:'M11 100 L10 3 C95 -5 98 48 13 49 M34 50 L80 97',
 L:'M13 1 L11 98 Q55 101 78 96',
 T:'M2 4 L83 1 M44 4 Q42 50 46 100'
}
const {Path2D}=require('@napi-rs/canvas')
for(let text of ['SUGAR','SALT']){
 begin(840,272,'#f8e9c5')
 c.strokeStyle='#7f5a40';c.lineWidth=3;c.strokeRect(.5,.5,W-1,H-1)
 c.strokeStyle='#402d23';c.lineJoin='round';c.lineCap='round'
 const n=text.length,fw=text==='SALT'?1.78:1.48
 for(let j=0;j<n;j++){
  c.save()
  c.translate(31+(W-62)/n*(j+.5),139+[3,-4,2,-2,1][j])
  c.rotate([-.058,.026,.022,-.057,.054][j]);c.scale(fw,1.60)
  c.translate(-43,-50)
  c.lineWidth=14.4+(j%3)*.64
  c.stroke(new Path2D(cap[text[j]]))
  c.restore()
 }
 save('tag_'+text.toLowerCase(),7)
}
// Plain flour-sack twill, with a faded double stripe near the two selvages.
begin(1110,768,'#f4e5cb')
for(const flip of [false,true]){
 c.save()
 if(flip){c.translate(W,0);c.scale(-1,1)}
 for(const [x,w,col] of [[9,2,'#b28565a0'],[16,3,'#fffdf191'],[72,6,'#b65941'],[84,24,'#ac4432'],[115,4,'#b65941']]){
   c.fillStyle=col;c.fillRect(x,0,w,H)
 }
 for(let y=0;y<H;y+=13){
  c.fillStyle='#a4785592';c.fillRect(25,y,2,9)
  c.fillStyle='#fffbedb8';c.fillRect(27,y,3,8)
 }
 c.restore()
}
for(let i=0;i<W;i+=3){
 c.fillStyle=i%9?'#72492111':'#fff7dc30';c.fillRect(i,0,1,H)
}
for(let y=0;y<H;y+=3){
 c.fillStyle=y%12?'#89522d0d':'#fff8de24';c.fillRect(0,y,W,1)
}
for(let j=0;j<2400;j++){
 c.fillStyle=j%2?'#99663e23':'#fffee939';c.fillRect(r()*W,r()*H,U(2,11),U(.6,1.8))
}
save('towel',15)
