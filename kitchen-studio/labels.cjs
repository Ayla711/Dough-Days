// Artwork in flat paper coordinates, before the paper is wrapped around the jar.
// Each stroke is drawn here so the offline model needs no font or network access.
const {createCanvas,Path2D}=require('@napi-rs/canvas')
const fs=require('fs')
const ink='#392923', sepia='#603323', sage='#717838', bone='#fffbed'
const letters={
 g:[39,'M31 -34 C20 -57 -6 -14 6 -3 Q19 6 32 -36 C29 -5 38 32 19 35 C2 37 6 19 36 6 L43 1'],
 r:[29,'M4 -39 Q6 -25 5 0 Q9 -46 25 -37'],
 o:[36,'M18 -40 C3 -38 -2 -4 14 0 C31 3 39 -35 20 -40 Q13 -40 14 -34'],
 u:[39,'M5 -38 Q-2 3 10 0 Q21 0 31 -37 Q29 6 39 -3'],
 n:[39,'M4 -39 L5 0 C9 -18 19 -45 27 -38 C33 -34 24 10 40 -3'],
 d:[40,'M30 -33 C20 -55 -7 -9 8 -2 Q24 4 32 -53 L33 -72 Q27 9 40 -4'],
 c:[33,'M27 -33 C21 -57 -6 -13 9 -2 Q18 6 34 -9'],
 i:[16,'M6 -38 Q3 7 15 -3 M7 -56 L7 -58'],
 a:[40,'M32 -34 C14 -53 -6 -6 8 -1 Q21 4 32 -39 Q30 9 41 -3'],
 m:[59,'M4 -38 L5 0 C12 -42 28 -59 25 -4 C30 -28 42 -51 47 -35 Q48 5 57 -2'],
 w:[52,'M3 -37 Q4 39 24 -31 Q30 25 44 -17 Q51 -37 44 -39'],
 h:[38,'M8 -70 Q4 -38 4 0 C12 -33 24 -49 29 -35 Q27 7 38 -4'],
 t:[27,'M14 -61 Q5 18 26 -6 M1 -39 L26 -42'],
 e:[32,'M4 -13 C26 -16 34 -44 18 -39 C-2 -33 -4 19 33 -9'],
 s:[31,'M26 -35 C17 -47 -1 -30 11 -22 C46 -5 13 8 3 -3']
}
function printTag(big){
 const paper=createCanvas(600,360),c=paper.getContext('2d')
 let seed=big?464:883
 const rand=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
 c.lineCap=c.lineJoin='round'
 function mark(d,fill=null,pen=ink,w=3){
  const path=new Path2D(d)
  if(fill){c.fillStyle=fill;c.fill(path)}
  if(pen){c.strokeStyle=pen;c.lineWidth=w;c.stroke(path)}
 }
 function dot(x,y,r,colour=ink){
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=colour;c.fill()
 }
 function at(x,y,a,s,fn){
  c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);fn();c.restore()
 }
 function word(text,x,y,size,angle){
  const total=[...text].reduce((sum,k)=>sum+letters[k][0]+4,-4)
  at(x,y,angle,size,()=>{
   c.translate(-total/2,0)
   for(const k of text){
    let [w,path]=letters[k]
    at(0,rand()*4-2,rand()*.1-.05,.97+.07*rand(),()=>{
     c.transform(1,0,-.058,1,0,0)
     mark(path,null,ink,5.4+rand()*.6)
    })
    c.translate(w+4,0)
   }
  })
 }
 function star(x,y,a,r){
  at(x,y,a,r,()=>mark('M0 -15 Q1 -1 0 15 M-11 0 L12 -1 M-7 -8 L8 7 M-7 7 L7 -8',null,ink,2.9))
 }
 function leaf(x,y,a,s,fill){
  at(x,y,a,s,()=>{
   mark('M0 0 Q-7 -41 38 -49 Q54 -52 64 -61 C50 -36 60 -5 0 0Z',fill,ink,3)
   mark('M-6 7 Q13 -19 51 -48 M9 -10 Q9 -19 14 -30 M17 -18 L35 -20 M27 -28 L30 -40',null,ink,2)
   mark('M5 -21 Q11 -35 25 -40',null,'#eee2a3',2.7)
  })
 }
 const rim=big?'#a14b32':'#58757b'
 c.fillStyle=big?'#ffebcd':'#e7f4f1';c.fillRect(0,0,600,360)
 // Fine, broken fibres and a hand-ruled keyline inside the cut corners.
 for(let i=0;i<960;i++)dot(rand()*600,rand()*360,rand()*1.35,'#93613226')
 mark(big?'M15 61 Q57 56 61 15 Q308 12 540 15 Q544 56 585 60 L584 299 Q545 303 540 345 Q323 347 60 344 Q54 304 15 300 Q11 186 15 61Z':
  'M16 180 C16 87 148 14 299 15 C458 17 584 87 585 180 C585 272 455 345 301 345 C144 346 15 271 16 180Z',null,rim,3.1)
 mark(big?'M26 70 Q65 63 70 25 L159 24 M575 267 L575 291 Q539 295 531 335 L450 335':
 'M37 137 Q59 88 142 54 M564 224 Q533 285 425 318',null,rim,1.8)
 if(big){
  word('ground',300,98,.87,-.046)
  word('cinnamon',296,190,1.10,-.04)
  star(109,96,-.18,1.12);star(484,76,.13,.97);star(109,265,.23,.72)
  function stick(x,y,a,s){
   at(x,y,a,s,()=>{
    mark('M0 0 Q95 -6 202 1 C219 1 222 42 207 45 Q122 42 3 47Z','#c37039',sepia,4)
    mark('M4 32 Q98 20 211 27 L207 43 Q82 41 5 45Z','#954122',null)
    mark('M11 26 Q68 17 169 21 M45 40 L97 36 M148 33 L193 34 M133 10 L173 11',null,sepia,2.2)
    mark('M10 10 L88 6 M104 7 L121 6 M161 15 L196 16',null,'#ffd28a',4)
    mark('M3 0 C-23 -2 -20 48 3 47 C26 47 25 1 3 0Z','#efab5b',sepia,3.6)
    mark('M14 12 C-4 -10 -17 27 1 36 C16 41 14 12 3 15 Q-4 17 2 26',null,sepia,4)
    for(let i=0;i<13;i++)dot(25+rand()*174,3+rand()*32,1.3,sepia)
   })
  }
  leaf(343,272,.9,1.21,sage);leaf(354,271,.27,1.18,'#9ba055')
  stick(178,227,.265,.91);stick(183,280,-.276,1)
 }else{
  // Keep the lettering and spoon clear of the oval's lower sweep.
  c.save();c.translate(27,35);c.scale(.91,.80)
  word('white',290,110,.98,-.055)
  word('sugar',307,185,1.21,-.074)
  star(134,130,-.15,1.17);star(460,83,.14,.94);star(496,201,-.16,.74)
  // A small turned scoop, cane leaves and loose grains.
  at(357,286,-.18,1,()=>{
   mark('M-17 15 Q57 -68 142 -46 Q62 -42 2 26Z','#96a860',ink,3)
   mark('M-13 19 Q54 -20 153 9 Q51 -2 8 31Z',sage,ink,3)
   mark('M-11 13 Q25 -48 71 -68 Q36 -31 17 8Z','#b6b65c',ink,3)
   mark('M-6 20 Q39 -27 94 -40 M6 23 L62 8',null,'#fff3aa',2)
  })
  at(140,278,-.15,1,()=>{
   mark('M129 12 L278 -13 Q302 -15 294 6 Q287 16 267 16 L139 29Z','#cd8c4f',sepia,4)
   mark('M147 23 L266 10 M187 8 L267 -4',null,'#8a4327',2)
   mark('M245 0 L277 -6',null,'#ffdc8c',3)
   mark('M4 9 Q20 -24 96 -16 Q142 -12 162 16 C149 82 7 72 4 9Z','#b87142',sepia,4)
   mark('M5 8 Q82 43 160 15 Q100 57 5 8Z','#8b4120',null)
   mark('M39 39 Q83 62 129 40 M47 35 L72 41',null,'#efae68',3)
   mark('M8 9 L25 -2 L36 -4 L45 -14 Q59 -16 70 -24 Q82 -23 89 -29 Q108 -25 114 -17 L129 -14 L142 -2 L158 15 Q91 41 8 9Z',bone,ink,3.6)
   mark('M13 9 L55 11 L69 5 L75 9 L124 -1 L135 -6 L154 15 Q83 38 13 9Z','#bdd1d1',null)
   for(let j=0;j<60;j++){
    const x=35+rand()*95,y=15-rand()*(40-Math.abs(x-84)*.58)
    dot(x,y,1+rand()*1.6,j%2?'#8d7e72':'#fff')
   }
   mark('M9 11 Q82 41 156 16',null,ink,3)
  })
  for(const [x,y] of [[137,316],[157,323],[128,302],[119,308],[323,301],[341,313],[332,320]]){
   dot(x,y,4,'#705240');dot(x,y-1,2.4,bone)
  }
  star(125,228,.09,.76)
  c.restore()
 }
 for(const [x,y] of [[91,147],[104,155],[129,75],[455,257],[468,248],[478,260],[142,284],[495,105],[510,113],[501,126]]){
  dot(x,y,1.4+rand()*1.7,sepia)
 }
 const px=c.getImageData(0,0,600,360)
 for(let i=0;i<px.data.length;i+=4){
  const fibre=(rand()-.5)*7
  for(let j=0;j<3;j++)px.data[i+j]+=fibre
 }
 c.putImageData(px,0,0)
 fs.writeFileSync('textures/tag_'+(big?'sugar':'salt')+'.jpg',paper.toBuffer('image/jpeg',93))
}
printTag(true)
printTag(false)
