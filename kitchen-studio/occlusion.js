import * as T from 'three'
// The sun map only sees the closest blocker. The bouquet sits in the
// shadow of the sill, where it also masks light scattered by the window.
// The secondary layer only covers the lowest 14 cm. At grazing angles
// fade it out and let the directional shadow map handle the long cast.
export function bouquetOcclusion(groups,bounds,sun,direct=true){
 const {min,max}=bounds.Camomile,y0=bounds.Worktop.max.y,pitch=.00135
 const project=direct && sun.y>.42
 const sx=project?sun.x/sun.y:0,sz=project?sun.z/sun.y:0
 const pad=.055+Math.min(.14,max.y-y0)*Math.max(Math.abs(sx),Math.abs(sz))
 const left=min.x-pad,back=min.z-pad
 const w=Math.ceil((max.x-min.x+2*pad)/pitch),h=Math.ceil((max.z-min.z+2*pad)/pitch)
 // A vertical height range for contact and self-occlusion, then a finer
 // oblique footprint to keep thin stems and separated petals legible.
 function raster(scale,dx,dz,low,high){
  const density=scale/pitch
  for(const {geometry:g} of groups.Camomile.children){
   const p=g.attributes.position.array,index=g.index.array
   const grid=new Float32Array(p.length)
   for(let i=0;i<p.length;i+=3){
    const above=p[i+1]-y0
    grid[i]=(p[i]-left-dx*above)*density+(scale-1)*.5
    grid[i+1]=above
    grid[i+2]=(p[i+2]-back-dz*above)*density+(scale-1)*.5
   }
   for(let t=0;t<index.length;t+=3){
    const a=index[t]*3,b=index[t+1]*3,c=index[t+2]*3
    const ax=grid[a],ay=grid[a+2],bx=grid[b],by=grid[b+2],cx=grid[c],cy=grid[c+2]
    const det=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay)
    if(Math.abs(det)<1e-7 || (scale===2 && Math.min(grid[a+1],grid[b+1],grid[c+1])>=.14))continue
    for(let y=Math.ceil(Math.min(ay,by,cy));y<=Math.max(ay,by,cy);y++)for(let x=Math.ceil(Math.min(ax,bx,cx));x<=Math.max(ax,bx,cx);x++){
     const u=((x-ax)*(cy-ay)-(y-ay)*(cx-ax))/det,v=((y-ay)*(bx-ax)-(x-ax)*(by-ay))/det
     if(u<0||v<0||u+v>1)continue
     const height=grid[a+1]*(1-u-v)+grid[b+1]*u+grid[c+1]*v,i=x+y*w*scale
     if(scale===2 && height>=.14)continue
     low[i]=Math.min(low[i],height)
     if(high)high[i]=Math.max(high[i],height)
    }
   }
  }
 }
 const low=new Float32Array(w*h).fill(1),high=new Float32Array(w*h)
 raster(1,0,0,low,high)
 for(const {geometry:g} of groups.Camomile.children){
  if(g.attributes.canopy)continue // Vertical self-occlusion never changes.
  const p=g.attributes.position,ao=new Uint8Array(p.count)
  for(let i=0;i<p.count;i++){
   const x=Math.round((p.getX(i)-left)/pitch),y=Math.round((p.getZ(i)-back)/pitch),z=p.getY(i)-y0
   let occ=0
   for(let j=0;j<16;j++){
    const r=2+j*1.3,a=j*2.4,k=x+Math.round(Math.cos(a)*r)+w*(y+Math.round(Math.sin(a)*r))
    occ+=T.MathUtils.smoothstep(high[k]-z,.002+r*.00045,.007+r*.00115)
   }
   ao[i]=Math.round(255*occ/16)
  }
  g.setAttribute('canopy',new T.Uint8BufferAttribute(ao,1,true))
 }
 function blur(src,dst,cols,rows,r){
  for(let j=0;j<rows;j++){
   const start=j*cols;let sum=0
   for(let i=0;i<r;i++)sum+=src[start+i]
   for(let i=0;i<cols;i++){
    if(i+r<cols)sum+=src[start+i+r]
    if(i>r)sum-=src[start+i-r-1]
    dst[i*rows+j]=sum/(2*r+1)
   }
  }
 }
 const mask=new Float32Array(w*h),tmp=new Float32Array(w*h)
 for(const [fall,r,wt] of [[.014,2,.40],[.044,6,.37],[.107,13,.36]]){
  const band=low.map(z=>Math.exp(-z/fall))
  for(let j=0;j<2;j++){blur(band,tmp,w,h,r);blur(tmp,band,h,w,r)}
  const shift=Math.round(r*.55*sun.x)+w*Math.round(r*.55*sun.z)
  for(let i=Math.max(0,-shift);i<Math.min(mask.length,mask.length-shift);i++)mask[i]+=band[i+shift]*wt
 }
 // A variable-width penumbra, blended continuously by height. Downsample
 // to the contact grid only after softening the projected geometry.
 const pixels=new Uint8Array(w*h*2)
 for(let i=0;i<mask.length;i++)pixels[2*i]=Math.round(255*Math.min(.86,mask[i]))
 if(project){
  const depth=new Float32Array(w*h*4).fill(1),work=new Float32Array(depth.length)
  raster(2,sx,sz,depth)
  for(const [onset,near,far,r] of [[0,0,.038,1],[0,.038,.084,2],[.038,.084,.14,3]]){
   const band=depth.map(z=>{
    if(z>=1)return 0
    const rise=near===0?1:T.MathUtils.smoothstep(z,onset,near)
    const fade=T.MathUtils.smoothstep(z,near,far)
    return rise*(1-fade)
   })
   for(let j=0;j<2;j++){blur(band,work,2*w,2*h,r);blur(work,band,2*h,2*w,r)}
   for(let i=0;i<w*h;i++){
    const j=2*(i%w)+Math.floor(i/w)*4*w
    const area=(band[j]+band[j+1]+band[j+2*w]+band[j+2*w+1])*.25
    pixels[2*i+1]=Math.min(255,pixels[2*i+1]+Math.round(area*255))
   }
  }
 }
 const tex=new T.DataTexture(pixels,w,h,T.RGFormat)
 tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true
 return {tex,area:new T.Vector4(left-pitch*.5,back-pitch*.5,w*pitch,h*pitch),y0}
}
