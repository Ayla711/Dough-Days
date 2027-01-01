// The window is a portal. Paint the ridge, the neighbours and the garden on
// separate cels. Their registration is in millimetres from the upper left sash.
import * as T from 'three'

const palettes={
 spring:{sky:'#8bc8e4',hill:'#91b5b1',bush:['#587863','#8ca762','#c4d77b'],leaf:['#b7787f','#e9a7a6','#ffd0c4','#fff4dd']},
 summer:{sky:'#60b9e3',hill:'#73aaad',bush:['#41685b','#70965e','#b0c96d'],leaf:['#355e51','#609050','#93b949','#d6e783']},
 autumn:{sky:'#8fc5da',hill:'#9fa695',bush:['#696f48','#9a9841','#deae52'],leaf:['#9e4432','#d55e26','#f59729','#ffda68']},
 winter:{sky:'#a9c4d9',hill:'#97abbd',bush:['#5b776f','#849e9c','#ecf4f5'],leaf:['#67515a','#8897aa','#b6cbdb','#fffdf4']}
}

function paint([sky,town,garden],season){
 const palette=palettes[season],snow=season==='winter',spring=season==='spring'
 let seed=103
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const jitter=n=>n*(random()*2-1)
 let c
 function start(texture){
  c=texture.image.getContext('2d')
  c.setTransform(1,0,0,1,0,0)
  c.clearRect(0,0,2048,2048)
  c.translate(424,424);c.lineJoin='round';c.lineCap='round'
  texture.needsUpdate=true
 }
 function path(d,fill,line,w=3){
  const p=new Path2D(d)
  if(fill){c.fillStyle=fill;c.fill(p)}
  if(line){c.strokeStyle=line;c.lineWidth=w;c.stroke(p)}
 }
 const pen=(d,line,w)=>path(d,null,line,w)
 function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
 function spot(x,y,a,b,angle,col){
  c.beginPath();c.ellipse(x,y,a,b,angle,0,Math.PI*2);c.fillStyle=col;c.fill()
 }
 function wash(y,h,...tones){
  const g=c.createLinearGradient(0,y,0,h)
  tones.forEach((t,i)=>g.addColorStop(i/(tones.length-1),t))
  return g
 }
 function local(x,y,s,draw){
  c.save();c.translate(x,y);c.scale(s,s);draw();c.restore()
 }
 start(sky)
 rect(-424,-424,2048,2048,wash(-150,680,palette.sky,snow?'#d6e2e9':'#b7deed','#fff1cf'))
 // The top edge of the sunlit cloud is cut out, the underside stays cool.
 function cloud(){
  path('M-59 5 Q-32 -8 12 -6 Q26 -35 87 -32 Q99 -63 137 -53 Q150 -99 201 -85 Q227 -129 264 -112 C289 -167 364 -141 374 -88 Q414 -92 425 -57 Q494 -69 503 -28 Q520 -34 544 -20 L643 -8 Q329 11 -59 5Z','#fffdf0')
  path('M35 3 Q58 -17 111 -14 Q145 -39 194 -22 Q204 -69 257 -57 L302 -95 Q298 -62 326 -58 Q355 -53 357 -34 Q388 -45 427 -17 L515 -6Z','#dae8eb')
  path('M105 -2 L305 -21 L399 -13 L342 -9 L590 -6 L353 1Z','#fff6dc')
  pen('M149 -53 Q156 -88 202 -81 M262 -111 Q278 -139 310 -138 M418 -50 Q454 -52 470 -45','#f4d8b9',2)
  path('M-154 12 L75 5 L126 10 L-38 15Z M486 15 L789 1 L697 12Z','#fffdf0')
 }
 local(515,season==='summer'?346:334,season==='summer'?1.04:.72,cloud)
 local(80,461,.38,cloud)
 path('M384 189 Q511 170 602 172 L574 178 L690 177 Q539 187 384 189 M1110 99 L1442 76 L1230 99Z','#fffcdf99')
 path('M-424 656 Q-30 398 206 592 L332 552 L418 576 Q509 527 561 519 L636 475 L683 488 L721 466 L842 509 Q993 435 1159 527 L1624 360 V1624 H-424Z',wash(434,757,palette.hill,'#dae1ca'),'#667f886e',2.2)
 path('M326 661 L551 539 L638 479 L610 523 L654 513 L591 548Z M707 525 L722 469 L830 507 L800 523 L770 499Z',snow?'#edf4f8':'#dfebd44d')
 path('M-424 622 Q-171 484 143 570 L173 566 Q247 585 311 635 L395 662 Q464 656 529 633 L565 648 L751 585 Q936 532 1104 638 L1624 517 V1624 H-424Z',wash(560,793,palette.hill,'#ccd6bf'))
 // Low contrast, broken roof rhythm through the haze.
 for(let x=-422;x<1610;){
  const y=733+jitter(42),w=76+jitter(35)
  rect(x,y,w,300,random()>.42?'#e2d5bc':'#ece3ce')
  path(`M${x-6} ${y+5} l18 -21 h${w-27} l20 20Z`,snow?'#f4f0df':random()>.7?'#bb8a70':'#84959a','#829297',2)
  rect(x+11,y+13,w*.33,17,'#93a8a9');x+=w+6+jitter(11)
 }
 rect(-424,640,2048,418,wash(640,940,'#f9ebca00','#e9e8cfb0'))
 start(town)
 const ink='#443840',slate='#415265',tile=snow?'#b6c7d5':'#738598'
 function tiledRoof(x,y,w,drop,over){
  c.save();c.translate(x,y)
  const face=`M0 0 H${w} l${-over} ${drop} H${-over}Z`
  path(face,wash(0,drop,snow?'#fffdf1':'#95a9b4',tile),ink,4)
  c.save();c.clip(new Path2D(face))
  for(let i=0;i<w;i+=25){
   pen(`M${i} 0 l${-over} ${drop}`,snow?'#8eacbd44':'#48576991',3)
   pen(`M${i+5} 0 l${-over} ${drop}`,'#f6ead454',2)
  }
  for(let i=1;i<8;i++){
   const t=i/8
   rect(-over,drop*t,w+over,2,snow?'#7b98ab30':'#3c4c6194')
  }
  if(snow)path(`M-12 -8 H${w+8} l${-over} ${drop*.75} q-28 13 -61 4 l-65 14 -129 -10 -56 12 -81 -5 -160 6Z`,'#f8f8f0')
  c.restore()
  rect(-over,drop,w,18,slate)
  pen(`M${-over} ${drop+18} h${w}`,ink,5)
  for(let i=0;i<w-9;i+=25){
   const b=i-over
   path(`M${b} ${drop-1} q11 14 25 0`,tile,ink,2.8)
   pen(`M${b+4} ${drop} l8 3`,'#eee3ce',2)
  }
  rect(-4,-9,w+8,12,slate);rect(-4,-10,w+8,snow?9:3,snow?'#fffdf1':'#c9d8d5')
  c.restore()
 }
 // A single roadside pole, porcelain insulators and long slack cables.
 const pole='#635755'
 path('M398 425 L416 425 L434 1280 L372 1280Z','#998779',pole,3)
 path('M409 426 L416 425 L434 1280 L393 1280Z','#695d59')
 rect(351,449,114,8,pole);rect(381,506,77,8,pole)
 pen('M356 454 L397 495 M454 453 L415 489 M385 511 L405 538',pole,4)
 for(const [x,y] of [[359,449],[414,449],[454,449],[447,506]]){
  rect(x-2,y-19,5,20,pole)
  for(let j=0;j<2;j++)path(`M${x-7} ${y-19+j*6} h14 l-2 5 h-10Z`,'#eeead4',pole,2)
 }
 pen('M-455 221 Q23 419 359 431 Q926 470 1660 123 M-455 268 Q51 433 454 434 Q987 481 1660 186','#504954',3.1)
 pen('M-436 309 Q42 463 447 491 Q947 557 1666 219','#685969',2.1)
 // A small patch of the next roof closes the lane on the left.
 rect(-424,903,798,721,'#e1b685')
 rect(-424,912,798,75,'#a37764')
 for(let i=-328;i<361;i+=144){
  rect(i,1014,110,180,ink);rect(i+6,1020,97,170,'#79969a')
  rect(i+48,1014,7,180,ink)
 }
 tiledRoof(-251,803,742,107,99)
 // Cream stucco, cedar trim, sliding glass and a narrow laundry balcony.
 const wall=snow?'#efe4d4':'#ffe2ac'
 rect(626,743,1050,905,wall)
 path('M628 743 H1650 V849 H1199 L1133 885 H627Z','#cb9980')
 path('M621 741 H1640 V818 H664 L621 806Z','#987365')
 for(const x of [630,1099,1440]){
  rect(x,739,16,885,'#915f47');rect(x+13,745,5,882,ink)
 }
 function windowBay(x,y,w){
  rect(x-9,y-9,w+18,268,'#764b39')
  rect(x-6,y-6,w+10,257,ink)
  for(const left of [x,x+w/2+3]){
   // Leave the glazing clear. Curtains, laundry, rail and shrubs drawn
   // over this aperture will also occlude the neighbour's evening light.
   c.clearRect(left,y,Math.floor(w/2)-4,239)
   path(`M${left} ${y+141} l${w*.5-4} -91 v28 l${4-w*.5} 91Z`,'#fff8d42e')
   rect(left,y+125,w*.5,6,'#4c403c')
   rect(left+2,y,3,236,'#dbc2a0')
  }
  path(`M${x} ${y} h57 q-3 76 -30 150 l20 89 h-47Z M${x+w-2} ${y} h-70 q15 94 40 148 l-21 91 h51Z`,'#faeccfce','#76615c',2.4)
  pen(`M${x+26} ${y+9} q2 68 -11 99 M${x+w-40} ${y} l11 76`,'#af9484',3)
  rect(x-12,y-13,w+24,9,'#563d32')
 }
 windowBay(724,875,282);windowBay(1218,874,217)
 tiledRoof(778,572,1050,177,208)
 // Projecting verge, rain channel and downpipe.
 path('M570 751 L778 564 L788 577 L584 773Z',slate,ink,4)
 pen('M576 747 L778 569',snow?'#fffdf3':'#c1ceca',snow?15:4)
 pen('M584 774 H1590 M662 781 V829 L684 844 V1342',ink,13)
 pen('M584 771 H1590 M660 781 V829 L682 844 V1342','#aa9480',5)
 for(let y=947;y<1330;y+=168)rect(676,y,18,7,ink)
 rect(640,1073,948,118,'#dbbb92')
 rect(640,1186,955,31,'#956954')
 for(let x=651;x<1615;x+=52)rect(x,1008,6,79,ink)
 rect(640,1006,960,8,ink);rect(640,1004,960,3,'#d0ab7d')
 rect(640,1074,960,9,ink)
 if(snow){
  path('M639 1003 Q647 988 712 993 L826 992 Q846 985 872 993 H1624 V1007Z','#fafafa','#81939d',2)
 }else{
  pen('M697 922 L1081 916 M707 922 V853 M1066 916 V855','#574843',6)
  pen('M828 924 q-13 -13 -7 9 l-53 23 h96 l-44 -23',ink,3)
  path('M802 946 Q818 974 838 944 L882 959 L872 993 L849 983 Q844 1034 864 1052 Q813 1063 769 1050 L782 981 L756 994 L747 963Z','#fff9e8','#544954',3)
  path('M787 966 Q789 1036 828 1056 L769 1050Z M836 974 L856 1049 L833 1004Z','#c0d1d3')
  path('M937 919 H1023 Q1011 952 1032 1001 L951 999 Q928 977 937 919Z','#88a4ad','#594950',3)
  pen('M949 982 L1026 984 M952 991 L1028 992','#fff6dc',4)
  for(let x of [941,1016])pen(`M${x} 910 l4 18`,'#855034',6)
 }
 // Sparse, overlapping planes of hedge and blossom. Avoid a repeated scallop.
 function spray(x,y,rx,ry,colours,outline,detail=false){
  const points=[]
  for(let j=0;j<46;j++){
   const a=2*Math.PI*j/46,r=1+jitter(.115)
   points.push([Math.cos(a)*rx*r,Math.sin(a)*ry*r])
  }
  const contour=points.map(([a,b],i)=>{
   const [u,v]=points[(i+1)%points.length]
   return 'Q'+(x+a*1.14)+' '+(y+b*1.15)+' '+(x+u)+' '+(y+v)
  })
  const base='M'+(x+points[0][0])+' '+(y+points[0][1])+contour.join('')+'Z'
  path(base,colours[0],outline,detail?3.6:2.2)
  c.save();c.clip(new Path2D(base))
  for(let i=0;i<30;i++){
   const w=rx*(.16+random()*.23),px=x+jitter(rx),py=y-ry*.57+jitter(ry*.78)
   spot(px,py,w,w*.72,jitter(.48),colours[1])
  }
  for(let i=0;i<49;i++){
   const px=x+jitter(rx),py=y-ry*.68+jitter(ry*.63)
   spot(px,py,rx*.18,ry*.19,jitter(1),colours[2])
  }
  for(let i=0;i<(detail?79:26);i++){
   const px=x+jitter(rx),py=y+jitter(ry),a=jitter(2.3),len=4+random()*10
   spot(px,py,len,len*.42,a,random()>.33?colours[2]:colours[1])
   if(i%4===0)pen(`M${px} ${py} l${len*Math.cos(a)} ${len*Math.sin(a)}`,outline,2)
  }
  c.restore()
 }
 seed=241
 for(const [x,y,w,h] of [[-90,1109,191,141],[280,1140,214,126],[472,1025,156,161],[570,1093,181,86],[789,1220,164,103],[1174,1109,237,172],[1465,997,203,177]]){
  rect(x-w*.86,y,w*1.72,700,palette.bush[0])
  spray(x,y,w,h,palette.bush,'#474f43')
 }
 start(garden)
 seed=971
 // Trunk and scaffold branches have a continuous taper, with short broken
 // slivers of reflected light. In winter their silhouette carries the scene.
 const bark='#70483d',dark='#422f37'
 path('M-161 1624 Q-13 1014 31 729 L109 533 Q237 458 364 317 L526 230 L664 95 L534 210 L380 283 L410 178 L475 85 L392 177 L342 291 L232 373 L238 282 L304 128 L214 269 L189 392 L98 450 L64 345 L103 178 L79 24 L78 171 L30 316 L-33 189 L-99 90 L-35 238 L5 382 L41 503 L-59 672 L-344 1624Z',bark,dark,6)
 path('M-177 1297 L-41 705 L65 489 L184 405 L122 475 L102 460 L87 534 L31 721 L-161 1589Z M193 427 L299 343 L280 373 L224 411Z','#493236')
 pen('M-7 632 L53 503 L50 475 M107 453 L195 398 M273 354 L345 300 L376 207 M373 298 L507 229','#bb8059',6)
 path('M275 387 L439 362 L498 308 L614 302 L505 319 L451 376 L390 388 L359 384 L264 407Z M213 293 L170 201 L183 97 L180 195 L228 271Z',bark,dark,3)
 const twigs=['M396 181 L518 143 L552 81 M503 148 L551 163','M534 215 L659 188 L695 163 M644 189 L676 199','M572 186 L592 118 L561 60 M591 121 L626 63','M181 219 L123 140 L141 8','M403 373 L471 406 L559 398 M511 402 L528 414','M302 132 L321 38 L310 -25 M322 81 L368 53','M614 303 L686 261 M639 287 L678 303']
 for(const d of twigs)pen(d,dark,4)
 if(snow){
  for(const d of ['M22 536 L57 463 L185 383','M238 364 L333 283 L376 201','M381 277 L528 211 L580 162','M306 378 L437 358 L482 319','M124 141 L166 197','M399 176 L498 145']){
   pen(d,'#97aec7',14);pen(d,'#fffcef',9)
  }
  for(let j=0;j<95;j++){
   const x=random()*1420-120,y=random()*1250
   spot(x,y,1.6+random()*2.8,3.5,0,'#fffff7c9')
  }
 }else{
  const colours=palette.leaf
  for(const [x,y,w,h] of [[-41,586,130,101],[98,265,160,115],[84,39,193,177],[292,88,164,148],[388,264,107,85],[516,325,111,58],[516,103,146,116],[659,142,68,56],[682,4,118,76],[209,313,82,66]]){
   const edge=spring?'#895854':season==='autumn'?'#793923':'#334938'
   spray(x,y,w,h,colours,edge,true)
   for(let i=0;i<25;i++){
    const a=jitter(Math.PI),px=x+Math.cos(a)*w*(.83+jitter(.31)),py=y+Math.sin(a)*h*(.89+jitter(.29))
    local(px,py,.6+random()*.72,()=>{
     c.rotate(a)
     if(spring){
      for(let k=0;k<5;k++){
       c.rotate(1.257)
       path('M0 0 Q-10 -9 -4 -15 L0 -12 L3 -16 Q11 -9 0 0',k%3?colours[3]:colours[2],edge,1.15)
      }
      spot(0,0,3,3,0,'#bf6055')
     }else{
      path('M-11 1 Q3 -12 19 1 Q2 14 -11 1Z',colours[i%2+2],edge,1.7)
      pen('M-10 1 L8 0',edge,1.4)
     }
    })
   }
  }
 }
}

// The far plane shifts most relative to the sash, the nearby bough least.
// Project the view ray rather than the screen UV so the composition stays
// registered with the room through perspective and orthographic camera cuts.
const fragmentShader=`
 layout(location=1) out highp vec4 geom;
 layout(location=2) out highp vec4 vessel;
 layout(location=3) out highp vec4 shape;
 uniform sampler2D ridge,street,branches;
 uniform vec4 ddTime;
 uniform vec3 twilight;
 varying vec3 eye;
 varying vec2 paper;
 vec4 cel(sampler2D img,vec2 pos){
  return texture2D(img,(pos+424.)/2048.);
 }
 void main(){
  vec3 v=normalize(eye);
  vec2 shift=vec2(-v.x,v.y);
  vec2 horizon=paper+shift*408.;
  vec2 house=paper+shift*274.;
  vec2 branch=paper+shift*115.;
  vec3 back=cel(ridge,horizon).rgb;
  vec4 home=cel(street,house);
  vec4 leaves=cel(branches,branch);
  float day=ddTime.x<0.?1.:ddTime.x;
  float gold=ddTime.y,lamp=ddTime.w,violet=twilight.x;
  float level=smoothstep(-160.,630.,horizon.y);
  float sky=1.-smoothstep(445.,675.,horizon.y);
  vec3 evening=mix(vec3(.40,.45,.72),vec3(1.,.70,.47),level);
  vec3 cloud=vec3(1.,.88,.68)*smoothstep(.82,1.,back.r);
  vec3 deep=mix(vec3(.10,.16,.32),vec3(.34,.37,.54),level);
  vec3 night=deep*mix(.55,1.,sky)+back*.064;
  back=mix(night,back,day);
  back=mix(back,mix(vec3(.62,.43,.42),evening+cloud*.15,sky),gold*.78);
  back=mix(back,deep+vec3(.20,.105,.19)*level,violet*.59);
  vec3 tone=mix(vec3(.24,.30,.46),vec3(1.),day);
  tone=mix(tone,vec3(.97,.68,.54),gold*.85);
  tone=mix(tone,vec3(.52,.45,.68),violet*.73);
  // Illuminate only the opening in the wall. The street and foliage
  // textures carry premultiplied ink for clean silhouettes at small scales.
  vec2 pane=abs(house-vec2(865.,994.5));
  float inside=1.-step(1.,max(pane.x/165.,pane.y/150.));
  float h=clamp((house.y-875.)/232.,0.,1.);
  vec3 glass=mix(vec3(.27,.34,.39),vec3(.53,.65,.67),min(1.,2.*h));
  glass=mix(glass,vec3(.93,.82,.64),max(0.,2.*h-1.));
  float glow=exp(-dot(pane,pane)*.000048);
  vec3 room=mix(glass*tone,vec3(1.,.72,.40)*(.8+.2*glow),lamp);
  vec3 local=home.rgb*tone;
  local+=vec3(.13,.07,.021)*lamp*glow*home.a;
  vec3 col=local+mix(back,room,inside)*(1.-home.a);
  col=leaves.rgb*tone+col*(1.-leaves.a);
  col+=vec3(.019,.009,.0)*day;
  geom=vec4(.5,.5,.9,0.);vessel=vec4(0.,0.,0.,1.);shape=vec4(0.);
  gl_FragColor=sRGBTransferEOTF(vec4(col,1.));
 }
`
export function neighbourhood(light){
 const layers=Array.from({length:3},()=>{
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=2048
  const t=new T.CanvasTexture(canvas)
  t.flipY=false
  t.premultiplyAlpha=true
  return t
 })
 const mat=new T.ShaderMaterial({
  uniforms:{ridge:{value:layers[0]},street:{value:layers[1]},branches:{value:layers[2]},ddTime:light.ddTime,twilight:light.twilight},
  vertexShader:`
   varying vec3 eye;
   varying vec2 paper;
   void main(){
    vec4 world=modelMatrix*vec4(position,1.);
    eye=isOrthographic?vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]):cameraPosition-world.xyz;
    paper=vec2(uv.x,1.-uv.y)*vec2(1200.,1180.);
    gl_Position=projectionMatrix*viewMatrix*world;
   }`,
  fragmentShader
 })
 // Seal the opening inside the returns. The old full-room sky box protruded
 // beyond the open model on overview shots and had to be hidden.
 const pane=new T.Mesh(new T.PlaneGeometry(1.21,1.178),mat)
 pane.position.set(.6045,1.691,-.404)
 pane.userData.key='Vista'
 let current='',requested='spring'
 pane.onBeforeRender=()=>{
  if(current===requested)return
  paint(layers,requested)
  current=requested
 }
 return {pane,setSeason(s){requested=s}}
}
