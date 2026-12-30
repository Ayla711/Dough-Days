// Fruit surface coordinates in mm, measured from the tip of the mesh.
// Unroll the shoulder to draw points and knife-thin shapes between its
// seed beds. The two maps wrap at the same meridian.
import {BufferAttribute,BufferGeometry,Vector3,CanvasTexture,RepeatWrapping,SRGBColorSpace} from 'three'

const glints=[
  'M21 46 Q24.5 45.8 25.21 44.65 L24.81 45.48 Q23.8 46.3 21 46 Z',
  'M27.42 46.6 Q27.6 42.85 24.68 38.84 L24.13 41.31 Q25.26 40.48 27.42 46.6 Z',
  'M29.43 43.19 Q30.97 40.42 29.89 38.71 L27.88 40.61 Z',
  'M31.65 37.95 Q32.39 36.96 31.24 35.02 L30.92 35.95 Z',
  'M16 46 Q15.35 44.31 19.37 40.45 L16.3 42.98 Z',
  'M20.2 41.31 C20.67 38.94 22.87 37.36 24.14 37.21 L25.4 39.28 Q25.58 37.79 24.78 34.2 L23.64 35.71 L22.04 36.81 Q22.06 37.79 21.37 38.15 L20.42 38.11 Z',
  'M26.73 38.06 Q26.31 36.3 28.15 35.21 L28.67 36.5 Q29.96 35.75 28.09 30.07 L27.18 31.97 L27.63 34.15 Q26.09 35.38 26.73 38.06 Z',
  'M29.52 31.3 L30.17 28.5 L29.2 29.82 Z',
  'M26.54 30.57 Q27.11 28.76 29.6 28.02 L30.09 25.3 Q29.36 27.41 27.06 28.47 Z',
  'M36.5 33.4 Q36.8 31 35.2 29 L34.8 30 Z',
  'M36.8 27.3 Q37.7 25.2 36.35 23.47 L34.9 24.1 Z',
  'M18.43 37.75 L19.11 36.74 L18.52 36.76 Z',
  'M19.38 36.04 Q20.71 35.38 20.66 34.25 L19.7 35.14 Z',
  'M20.98 33.0 Q21.26 32.03 22.29 31.83 L22.15 30.88 Z',
  'M22.81 28.36 L23.3 27.48 L24.0 27.11 L24.0 26.53 Z',
  'M29.05 25.14 L29.52 23.79 L28.81 24.35 Z',
  'M29.87 22.98 Q30.64 21.05 28.9 20.09 Z',
  'M31.86 19.1 Q32.86 17.28 32.06 16.42 L30.66 15.75 Z',
  'M27.06 14.79 Q28.16 13.15 27.13 12.46 Z',
]

// Azimuth, distance up skin, size, rotation, reflected light below seed.
// Some pits sit in deep red with only a hint of the golden centre.
const pits=[
 [18.5,44.7,.86,-.19,.12],[23.45,40.55,1.1,-.03,.72],[28.21,37.56,.93,-.28,.71],
 [31.91,32.95,1,.01,.14],[12.1,42.51,.69,.21,.01],[16.04,36.08,1.16,-.12,.95],
 [21.29,34.23,1.09,.12,.12],[24.53,29.27,1.23,-.21,.84],[31.78,28.98,.87,-.35,.54],
 [7.22,37.46,.78,.33,0],[15.06,30.49,.92,.13,.55],[19.75,29.03,.94,-.16,.94],
 [25.97,23.26,.91,-.09,.78],[8.9,30,.62,.11,0],[14.92,25.52,.9,.1,.02],
 [21.13,22.6,1.03,.03,.86],[25.42,16.89,.98,-.32,.41],[16.5,19.24,.84,-.24,0],
 [20.09,12.97,.97,.13,.38],[16.44,8.56,.89,.04,.28],[8.5,20.2,.71,.26,0],
 [3.99,27.14,.8,.37,0],[.38,33.63,.68,.12,0],[8.08,14.61,.87,-.34,0]
]
function paint(){
 const canvas=document.createElement('canvas')
 canvas.width=1536;canvas.height=960
 const c=canvas.getContext('2d')
 c.scale(16,16)
 return c
}
function texture(c){
 const map=new CanvasTexture(c.canvas)
 map.flipY=false
 map.wrapS=RepeatWrapping
 map.anisotropy=4
 return map
}
function fill(c,color,d){
 c.fillStyle=color
 c.fill(new Path2D(d))
}
const seedAngle=(x,y,tilt)=>tilt-.25+.24*Math.cos(x*.8+y)
function kernels(){
 const result=pits.slice()
 // Smaller kernels beyond the turning edge and around the underside.
 for(let row=0;row<6;row++){
  const count=row<1?5:8
  for(let j=0;j<count;j++){
   const v=Math.sin(2.87*j+row*5)
   result.push([38+(j+.6+.24*v)*56/count,9+6.9*row+1.73*v,.86+.16*v,.34*v,.085])
  }
 }
 return result
}
function seed(c,light,[x,y,k,tilt,gold]){
 for(const layer of [c,light]){
  layer.save()
  layer.translate(x,y)
  layer.rotate(seedAngle(x,y,tilt))
  layer.scale(.88*k,(.7+.13*Math.sin(y+2*x))*k)
 }
 // A bevel of translucent pulp, a tapered dark upper lip and a warm pip.
 c.globalAlpha=.48+.41*gold+.09*Math.sin(x)
 fill(c,'#e7643a99','M-.76 -.18 Q-.85 1.25 .18 1.39 Q1.32 .42 .41 -1.41 L-.64 -1.35Z')
 fill(c,'#952017','M-.21 -1.38 Q-1.36 -.04 -.25 1.12 Q.26 1.55 .73 .54 Q1.03 -.61 -.21 -1.38Z')
 fill(c,'#601718','M-.11 1.11 Q-.92 .35 -.46 -.44 L.42 .18 L.46 .92Z')
 c.globalAlpha=.27+.64*gold+.09*Math.cos(y*1.85)
 fill(c,'#efa64c','M-.22 -.64 Q-.78 -.18 -.13 .64 Q.06 .87 .39 .36 Q.51 -.3 -.22 -.64Z')
 fill(c,'#ffd689','M-.28 -.31 Q-.47 .26 .04 .62 Q.55 .32 .12 -.17Z')
 // Red carries the travelling window, green the tiny stationary
 // wet lip, blue the well that interrupts the window. Pack as data.
 light.globalCompositeOperation='lighter'
 light.globalAlpha=1
 fill(light,'#00f','M-.21 -1.46 Q-1.52 -.05 -.25 1.29 Q.34 1.68 .82 .57 Q1.2 -.61 -.21 -1.46Z')
 if(gold>0){
  light.globalAlpha=gold*.89
  const crescent=(x+y)%3
  fill(light,'#0f0',crescent<1?
   'M-1.12 -.24 Q-.91 -1.86 .11 -1.45 L1.48 -.93 Q.2 -2.24 -.6 -1.97Z':
   crescent<2?'M-.85 -.97 L-.92 -1.92 L.88 -1.42 Q-.33 -1.42 -.85 -.97Z':
   'M-1.39 -.69 Q-.97 -1.68 .02 -1.49 L1.06 -1.21 Q.13 -1.93 -.68 -1.79Z')
  light.globalAlpha=gold*.29
  fill(light,'#0f0','M-.2 -.26 Q-.46 .38 .04 .59 Q.31 .38 .12 .04Z')
 }
 c.restore();light.restore()
}
export function strawberryPaint(){
 const c=paint(),light=paint()
 c.fillStyle='#bb2b1c'
 c.fillRect(0,0,96,60)
 light.fillStyle='black'
 light.fillRect(0,0,96,60)
 // Short washes run down the flatter, darker cheek. A few angular
 // scarlet shapes carry colour through the reflected window.
 fill(c,'#d83120','M4 8 L11 10 Q20 8 22 1 L38 9 L41 35 L27 51 Q16 47 12 47 C6 36 12 37 8 31 Q4 29 4 23Z')
 fill(c,'#dc3421','M13 25 Q20 23 18 19 L27 16 L27 20 L35 27 Q43 37 29 47 L17 46Z')
 fill(c,'#ee533581','M29 40 Q34 30 28 19 L34 25 L38 36 L32 44Z')
 fill(c,'#a31d1946','M3 31 Q6 36 10 34 Q8 31 11 27 C9 25 7 25 7 20 L3 18 Q4 24 3 31Z')
 fill(c,'#9b191b45','M3 14 C8 13 9 18 14 17 Q8 21 4 18 L1 19Z')
 fill(c,'#f4795a39','M1 24 L4 29 Q7 25 4 27 Q2 27 1 24Z')
 for(const stroke of glints)fill(light,'#f00',stroke)
 // Fine flecks between the larger broken reflections.
 for(const [u,v,r] of [[18.8,39.2,.28],[22.2,36,.23],[26.3,30,.31],
     [29.3,34,.21],[26.1,25,.17],[10.1,35.1,.22],[29,27,.3],[28.7,18,.23]]){
  light.beginPath();light.ellipse(u,v,r,r*1.4,.38,0,2*Math.PI);light.fill()
 }
 for(const pit of kernels())seed(c,light,pit)
 // The well crossing the wrapping meridian continues into the other side.
 seed(c,light,[96.38,33.63,.68,.12,0])
 const skin=texture(c)
 skin.colorSpace=SRGBColorSpace
 return {berryColour:{value:skin},berryLight:{value:texture(light)}}
}

// Densify only the whole berry. Each kernel has a shallow socket, a
// displaced lip and a raised centre in the same coordinates as the paint.
// Keep the smooth hull normal for the curvature of the window reflection.
export function sculptSkin(base){
 const {position,normal,foodUV}=base.attributes
 const rows=new Map()
 for(let i=0;i<position.count;i++){
  const u=foodUV.getX(i),v=1-foodUV.getY(i)
  if(!rows.has(v))rows.set(v,[])
  rows.get(v)[u/2]=i
 }
 const levels=[...rows.keys()].sort((a,b)=>a-b)
 const source=levels.map(v=>rows.get(v))
 // strawberry.py exports a closed ring, including the duplicate UV seam.
 const n=source[1].length-1,sub=6,w=n*sub,h=(levels.length-1)*sub
 if(n!==48||source.some(row=>row.length!==n+1||row.includes(undefined)))
  throw new Error('Expected complete strawberry meridians')
 const p=new Float32Array(3*(w+1)*(h+1)),uv=new Float32Array(2*(w+1)*(h+1))
 const normals=new Float32Array(p.length),indices=[]
 const a=new Vector3(),b=new Vector3(),d=new Vector3(),e=new Vector3(),dir=new Vector3(),vtx=new Vector3()
 for(let j=0;j<=h;j++){
  const y=Math.min(levels.length-2,Math.floor(j/sub)),s=j/sub-y
  const v=levels[y]*(1-s)+levels[y+1]*s
  for(let i=0;i<=w;i++){
   const x=Math.min(n-1,Math.floor(i/sub)),t=i/sub-x,k=j*(w+1)+i
   const interp=(data,result)=>{
    a.fromBufferAttribute(data,source[y][x]);b.fromBufferAttribute(data,source[y][x+1])
    d.fromBufferAttribute(data,source[y+1][x]);e.fromBufferAttribute(data,source[y+1][x+1])
    result.copy(a).lerp(b,t).lerp(d.lerp(e,t),s)
   }
   interp(position,vtx)
   interp(normal,dir);dir.normalize()
   vtx.toArray(p,k*3);dir.toArray(normals,k*3)
   uv[2*k]=96*i/w;uv[2*k+1]=1-v
   if(i<w&&j<h)indices.push(k,k+1,k+w+2,k,k+w+2,k+w+1)
  }
 }
 for(let i=1;i<w-1;i++){
  indices.push(0,i+1,i,h*(w+1),h*(w+1)+i,h*(w+1)+i+1)
 }
 const g=new BufferGeometry()
 g.setIndex(indices)
 g.setAttribute('position',new BufferAttribute(p,3))
 g.setAttribute('foodUV',new BufferAttribute(uv,2))
 g.setAttribute('hullNormal',new BufferAttribute(normals,3))
 // Smooth azimuth axis for moving highlights. Use the neighbouring
 // meridians of the undeformed shell even at a grazing view.
 const tangents=new Float32Array(p.length)
 for(let j=0;j<=h;j++){
  const row=j*(w+1)
  for(let i=0;i<=w;i++){
   a.fromArray(p,3*(row+(i+1)%w))
   b.fromArray(p,3*(row+(i+w-1)%w))
   a.sub(b).normalize().toArray(tangents,3*(row+i))
  }
 }
 g.setAttribute('skinAxis',new BufferAttribute(tangents,3))
 g.computeVertexNormals()
 const facets=g.attributes.normal.array.slice()
 const wells=kernels().map(([x,y,k,tilt])=>{
  const angle=seedAngle(x,y,tilt)
  return {x,y,k,cs:Math.cos(angle),sn:Math.sin(angle)}
 })
 for(let i=0;i<uv.length/2;i++){
  const u=uv[2*i],v=1-uv[2*i+1]
  let lift=0
  for(const {x,y,k,cs,sn} of wells){
   const dy=v-y
   if(Math.abs(dy)>6)continue
   const dx=u-x-96*Math.round((u-x)/96)
   if(Math.abs(dx)>6)continue
   const r=((cs*dx+sn*dy)**2*1.33+(.78*(cs*dy-sn*dx))**2)/(k*k)
   // Compress the soft flesh around the hard seed. The broad hollow
   // turns the reflected pane well before it reaches the sharper lip.
   lift+=k*(-.159*Math.exp(-.19*r)+.096*Math.exp(-.73*r)
            -.293*Math.exp(-1.8*r)+.156*Math.exp(-6.5*r))
  }
  // Keep the contact patch still. A very slight swell breaks up the
  // surface between seeds without moving the tip or the collar.
  const fade=Math.max(0,Math.min(1,(p[3*i+1]-.9102)*320,v*.26,(49-v)*.18))
  lift+=.086*Math.sin(.91*u+.26*v)*Math.sin(v*.76-.19*u)*Math.sin(Math.PI*u/96)
  for(let l=0;l<3;l++)p[3*i+l]+=normals[3*i+l]*lift*fade*.001
 }
 g.computeVertexNormals()
 const raised=g.attributes.normal
 for(let i=0;i<raised.count;i++){
  const k=3*i
  dir.fromArray(normals,k).add(a.fromBufferAttribute(raised,i).sub(b.fromArray(facets,k))).normalize()
  raised.setXYZ(i,dir.x,dir.y,dir.z)
 }
 // Average both sides of the UV seam, which have only one-sided slopes.
 for(let j=0;j<=h;j++){
  const i=j*(w+1)
  dir.fromBufferAttribute(raised,i).add(a.fromBufferAttribute(raised,i+w)).normalize()
  raised.setXYZ(i,dir.x,dir.y,dir.z)
  raised.setXYZ(i+w,dir.x,dir.y,dir.z)
 }
 return g
}
