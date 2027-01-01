import * as T from 'three'
import {projector} from './occlusion.js'

// Match the slice frame in serving.py. Project only the visible meal, never
// the plate garnish or a hidden alternative, onto a submillimetre grid.
const yaw=82*Math.PI/180-.115,c=Math.cos(yaw),s=Math.sin(yaw)
const vec=(...p)=>new T.Vector3(...p)
function surface(receivers,plate){
 const n=640, pitch=.00046, half=n*pitch*.5, centre=plate.getCenter(vec())
 const left=centre.x-half, back=centre.z-half, base=plate.min.y+.010
 const point=(x,y,h)=>vec(centre.x+.001*(c*x-s*y),base+.001*h,centre.z-.001*(s*x+c*y))
 const high=new Float32Array(n*n),low=new Float32Array(n*n).fill(1)
 const stamp=meshes=>projector(meshes,left,back,base,n,pitch,true)(1,0,0,low,high)
 stamp(receivers)
 function height(x,y){
  const i=(half+.001*(c*x-s*y))/pitch,j=(half-.001*(s*x+c*y))/pitch
  const ij=Math.floor(i)+n*Math.floor(j),u=i%1,v=j%1
  return 1000*((1-v)*((1-u)*high[ij]+u*high[ij+1])+v*((1-u)*high[ij+n]+u*high[ij+n+1]))
 }
 return {point,height,stamp}
}

function solid(){
 const vertices=[],faces=[]
 return {
  add(p){vertices.push(p.x,p.y,p.z);return vertices.length/3-1},
  tri(a,b,c){faces.push(a,b,c)},
  mesh(){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
   g.setIndex(faces)
   g.computeVertexNormals()
   return g
  }
 }
}

// Cross sections are elliptical on a horizontal cut and rounder where
// the thread drops over an edge. Sample along the path in mm, not pixels.
function drizzle({height,point},slice){
 const g=solid(),section=[],axes=[]
 let phase=0
 function pour(knots,drop=false){
  const curve=new T.CatmullRomCurve3(knots.map(p=>vec(...p)))
  const count=Math.ceil(curve.getLength()/.38)
  const samples=curve.getSpacedPoints(count)
  const bed=samples.map(({x,y})=>height(x,y))
  const centre=samples.map(({x,y,z},i)=>{
   // Surface tension draws a short, fine bridge over the lip of a fruit.
   // Support both shoulders, but let the centre of longer spans settle.
   let h=bed[i]
   if(!drop)for(let j=Math.max(0,i-15);j<=Math.min(count,i+15);j++){
    const reach=Math.abs(i-j)*.38
    h=Math.max(h,bed[j]-.39*reach*reach-.22*reach)
   }
   return point(x,y,h+z*.14)
  })
  for(let pass=0;pass<7;pass++){
   const ys=centre.map(p=>p.y)
   for(let i=1;i<count;i++)centre[i].y=.25*(ys[i-1]+ys[i+1])+.5*ys[i]
  }
  const steps=16
  let last
  for(let i=0;i<=count;i++){
   const prev=Math.max(0,i-1),next=Math.min(count,i+1)
   const tangent=centre[next].clone().sub(centre[prev]).normalize()
   const side=vec(-tangent.z,0,tangent.x).normalize()
   const up=side.clone().cross(tangent).normalize()
   // Let the stream thin on the sides of the fruit and pool on the
   // spread. The slice rises 0.04 mm/mm from left to right (loaf.py).
   const {x,z}=samples[i]
   const slope=Math.abs(tangent.y)
   const pool=1-T.MathUtils.smoothstep(bed[i]-.04*x,26,31)
   const flow=drop?1:1+.076*Math.sin(i*.103)+.036*Math.sin(i*.27+.3)
   const width=drop?1.46:(1.28+.24*pool)*(1-.39*slope)
   const radius=.001*z*flow*width
   const flat=.69-.23*pool+.29*slope
   if(i)phase+=1000*centre[i].distanceTo(centre[i-1])
   const row=[]
   for(let j=0;j<steps;j++){
    const t=2*Math.PI*j/steps
    const p=centre[i].clone().addScaledVector(side,radius*Math.cos(t))
                              .addScaledVector(up,flat*radius*Math.sin(t))
    // The pigment follows the pour in millimetres, not screen pixels.
    section.push(Math.cos(t),Math.sin(t),phase,radius*1000)
    axes.push(tangent.x*flat,tangent.y*flat,tangent.z*flat)
    row.push(g.add(p))
   }
   if(last)for(let j=0;j<steps;j++){
    const k=(j+1)%steps
    g.tri(last[j],row[j],last[k]);g.tri(row[j],row[k],last[k])
   }
   if(i===0||i===count)for(let j=1;j<steps-1;j++)
    if(i===0)g.tri(row[0],row[j],row[j+1])
    else g.tri(row[0],row[j+1],row[j])
   last=row
  }
 }
 if(slice===2){
  // A separate, shorter pour over the more tapered end slice.
  pour([[-82,-17,.08],[-75,-20,.74],[-64,-6,1.1],[-51,18,1.64],
        [-45,22,2.13],[-42,11,1.35],[-40,-19,1.02],[-36,-32,2.24],
        [-30,-29,1.63],[-12,3,1.06],[4,26,1.78],[8,26,1.04],[10,16,.12]])
  pour([[11,11,.11],[12,4,.81],[19,-26,1.62],[25,-33,2.16],
        [32,-23,1.41],[48,9,1.12],[57,16,1.99],[61,10,1.34],
        [67,-14,.95],[75,-22,1.5],[84,-10,.12]])
  for(const [x,y,r] of [[-86,-22,.85],[-80,-26,1.26],[9,12,.8],[85,-6,1.6]]){
   pour([[x-.93*r,y-.64*r,.06],[x,y,r],[x+.93*r,y+.64*r,.05]],true)
  }
 }else{
  // Unequal turns and a short interruption in the pour. Avoid the mint
  // crown at the back of the slice. Small drops mark the start and finish.
  pour([[-88,-4,.1],[-82,-9,.63],[-67,-31,1.29],[-60,-35,2.55],
        [-57,-26,1.64],[-60,4,1.17],[-54,25,1.88],[-48,25,1.61],
        [-33,-1,1.14],[-18,-25,1.84],[-13,-23,2.38],[-12,5,1.14],[-8,23,.12]])
  pour([[-5,29,.09],[1,22,.66],[12,-3,1.08],[29,-33,1.92],
        [36,-36,2.49],[37,-22,1.56],[34,9,1.1],[39,23,2.16],
        [47,17,1.43],[63,-10,1.06],[73,-19,2.06],[77,-8,.65],[76,3,.1]])
  for(const [x,y,r] of [[-88,-10,1.48],[-91,-8,.81],[-6,26,.96],[76,5,1.73],[74,10,.75],[27,-38,1.54]]){
   pour([[x-1.24*r,y-.36*r,.05],[x,y,r],[x+1.24*r,y+.36*r,.05]],true)
  }
 }
 const mesh=g.mesh()
 mesh.setAttribute('section',new T.Float32BufferAttribute(section,4))
 mesh.setAttribute('pourAxis',new T.Float32BufferAttribute(axes,3))
 return mesh
}

// Broken sugar clumps at several sizes sit over a much finer shader dust.
// Seed positions stay fixed when switching fruit, turning the plate or
// pouring syrup. Reject steep slopes that would shed the loose icing.
function sift({height,point},lift,slice){
 const g=solid()
 let seed=slice===2?527981:874321
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 for(const [cx,cy,rx,ry,count] of [[-52,-9,50,28,710],[-14,18,35,24,395],
     [22,-17,57,21,635],[62,3,41,24,455]]){
  for(let i=0;i<count;i++){
   const a=random()*2*Math.PI,d=Math.sqrt(random())*(.52+random()*.59)
   const x=cx+rx*d*Math.cos(a),y=cy+ry*d*Math.sin(a)
   const z=height(x,y),size=.16+.61*random()**3,turn=random()*Math.PI
   if(z<10)continue
   const dx=height(x+.39,y)-height(x-.39,y),dy=height(x,y+.39)-height(x,y-.39)
   if(Math.hypot(dx,dy)>1.08)continue
   // Only dust the selected slice. The opposite dish edge now holds
   // the second serving instead of an empty patch of porcelain.
   const place=(x,y,h)=>point(x,y,h).applyMatrix4(lift)
   const top=g.add(place(x,y,z+size*.84)),bottom=g.add(place(x,y,z-size*.66))
   const rim=[]
   for(let j=0;j<5;j++){
    const t=turn+2*Math.PI*j/5,u=Math.cos(t)*size,v=.78*Math.sin(t)*size
    rim.push(g.add(place(x+u,y+v,z+.16*size+(dx*u+dy*v)/.78)))
   }
   for(let j=0;j<5;j++){
    const k=(j+1)%5
    g.tri(top,rim[j],rim[k]);g.tri(bottom,rim[k],rim[j])
   }
  }
 }
 return g.mesh()
}

export function finishing(group,plate,{lift,slice,powdered}){
 // Each cut has its own pose and recipe. Never project the other cut,
 // the loose garnish, or a previously generated finish into its height map.
 const meshes=group.children.filter(m=>m.userData.slice===slice)
 const find=id=>meshes.find(m=>m.userData.finish===id)
 const syrup=find('maple'),snow=find('powder')
 const food=meshes.filter(m=>m.userData.flatPosition&&!m.userData.topping?.startsWith('herb:'))
 let previous
 function replace(mesh,geometry){
  mesh.geometry.dispose()
  mesh.geometry=geometry
 }
 return function update(enabled){
  syrup.visible=enabled[syrup.userData.finishId]
  snow.visible=enabled[snow.userData.finishId]
  powdered.value=Number(snow.visible)
  if(!syrup.visible&&!snow.visible)return
  const receivers=food.filter(m=>m.visible)
  const key=receivers.map(m=>m.id).join('|')+':'+syrup.visible+':'+snow.visible
  if(key===previous)return
  const table=surface(receivers,plate)
  if(syrup.visible){
   replace(syrup,drizzle(table,slice))
   if(snow.visible)table.stamp([syrup])
   syrup.geometry.applyMatrix4(lift)
   syrup.geometry.attributes.pourAxis.applyMatrix3(new T.Matrix3().setFromMatrix4(lift))
  }
  if(snow.visible)replace(snow,sift(table,lift,slice))
  previous=key
 }
}
