import * as T from 'three'
import {projector} from './occlusion.js'

// Match the slice frame in serving.py. Project only the visible meal, never
// the plate garnish or a hidden alternative, onto a submillimetre grid.
const yaw=82*Math.PI/180-.115,c=Math.cos(yaw),s=Math.sin(yaw)
const vec=(...p)=>new T.Vector3(...p)
function surface(group,plate){
 const n=640, pitch=.00046, half=n*pitch*.5, centre=plate.getCenter(vec())
 const left=centre.x-half, back=centre.z-half, base=plate.min.y+.010
 const point=(x,y,h)=>vec(centre.x+.001*(c*x-s*y),base+.001*h,centre.z-.001*(s*x+c*y))
 const high=new Float32Array(n*n),low=new Float32Array(n*n).fill(1)
 const receivers=group.children.filter(m=>m.visible&&!m.userData.finish&&!m.userData.flake&&
    !/^(herb|garnish):/.test(m.userData.topping))
 const stamp=meshes=>projector(meshes,left,back,base,n,pitch)(1,0,0,low,high)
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
function drizzle({height,point}){
 const g=solid()
 function pour(knots){
  const curve=new T.CatmullRomCurve3(knots.map(p=>vec(...p)))
  const count=Math.ceil(curve.getLength()/.38)
  const samples=curve.getSpacedPoints(count)
  const centre=samples.map(({x,y,z})=>point(x,y,height(x,y)+z*.16))
  // The stream rounds off over pores and bridges the step at a fruit edge.
  for(let pass=0;pass<5;pass++){
   const ys=centre.map(p=>p.y)
   for(let i=1;i<count;i++)centre[i].y=.25*(ys[i-1]+ys[i+1])+.5*ys[i]
  }
  const steps=12
  let last
  for(let i=0;i<=count;i++){
   const prev=Math.max(0,i-1),next=Math.min(count,i+1)
   const tangent=centre[next].clone().sub(centre[prev]).normalize()
   const side=vec(-tangent.z,0,tangent.x).normalize()
   const up=side.clone().cross(tangent).normalize()
   const weight=1+.055*Math.sin(i*.18)+.03*Math.sin(i*.41+.3)
   const radius=samples[i].z*.001*weight
   const flat=.61+.34*Math.abs(tangent.y)
   const row=[]
   for(let j=0;j<steps;j++){
    const t=2*Math.PI*j/steps
    const p=centre[i].clone().addScaledVector(side,radius*Math.cos(t))
                              .addScaledVector(up,flat*radius*Math.sin(t))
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
 // Unequal turns and a short interruption in the pour. Avoid the mint
 // crown at the back of the slice. Small drops mark the start and finish.
 pour([[-87,-1,.18],[-85,-5,1.05],[-69,-29,1.55],[-63,-34,2.14],
       [-58,-13,1.32],[-52,21,1.16],[-48,27,1.83],[-41,12,1.58],
       [-26,-28,1.68],[-21,-33,2.11],[-14,5,1.53],[-10,21,.24]])
 pour([[-7,29,.16],[-4,24,1.16],[6,-7,1.38],[17,-34,1.86],
       [23,-37,2.54],[31,-11,1.64],[39,10,1.2],[44,14,1.81],
       [52,-5,1.32],[62,-26,1.78],[66,-26,1.51],[76,4,.33]])
 for(const [x,y,r] of [[-86,-9,1.36],[-89,-6,.86],[-9,26,1.13],[78,9,2.04],[81,13,.76],[67,-30,1.24]]){
  pour([[x-r,y,.07],[x,y,r],[x+r,y+.18,.08]])
 }
 return g.mesh()
}

// Broken sugar clumps at several sizes sit over a much finer shader dust.
// Seed positions stay fixed when switching fruit, turning the plate or
// pouring syrup. Reject steep slopes that would shed the loose icing.
function sift({height,point}){
 const g=solid()
 let seed=874321
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 for(const [cx,cy,rx,ry,count] of [[-52,-9,50,28,710],[-14,18,35,24,395],
     [22,-17,57,21,635],[62,3,41,24,455],[-75,-57,19,9,64],[58,-55,15,7,33]]){
  for(let i=0;i<count;i++){
   const a=random()*2*Math.PI,d=Math.sqrt(random())*(.52+random()*.59)
   const x=cx+rx*d*Math.cos(a),y=cy+ry*d*Math.sin(a)
   const z=height(x,y),size=.16+.61*random()**3,turn=random()*Math.PI
   if(z<10&&cy>-50)continue
   const dx=height(x+.39,y)-height(x-.39,y),dy=height(x,y+.39)-height(x,y-.39)
   if(Math.hypot(dx,dy)>1.08)continue
   const top=g.add(point(x,y,z+size*.84)),bottom=g.add(point(x,y,z-size*.66))
   const rim=[]
   for(let j=0;j<5;j++){
    const t=turn+2*Math.PI*j/5,u=Math.cos(t)*size,v=.78*Math.sin(t)*size
    rim.push(g.add(point(x+u,y+v,z+.16*size+(dx*u+dy*v)/.78)))
   }
   for(let j=0;j<5;j++){
    const k=(j+1)%5
    g.tri(top,rim[j],rim[k]);g.tri(bottom,rim[k],rim[j])
   }
  }
 }
 return g.mesh()
}

export function finishing(group,plate){
 const find=id=>group.children.find(m=>m.userData.finish===id)
 const syrup=find('maple'),snow=find('powder')
 let previous
 function replace(mesh,geometry){
  mesh.geometry.dispose()
  mesh.geometry=geometry
 }
 return function update(enabled){
  const key=group.children.filter(m=>m.visible&&m.userData.topping)
      .map(m=>m.userData.topping).join('|')+':'+enabled.maple+':'+enabled.powder
  if(key===previous)return
  previous=key
  syrup.visible=enabled.maple
  snow.visible=enabled.powder
  if(!syrup.visible&&!snow.visible)return
  const table=surface(group,plate)
  if(syrup.visible)replace(syrup,drizzle(table))
  if(snow.visible){
   if(syrup.visible)table.stamp([syrup])
   replace(snow,sift(table))
  }
 }
}
