import * as T from 'three'
// The sun map only sees the closest blocker. The bouquet sits in the
// shadow of the sill, where it also masks light scattered by the window.
// Rasterize that local layer once, in the same direction as the sun.
export function bouquetOcclusion(groups,bounds,sun){
 const {min,max}=bounds.Camomile,y0=bounds.Worktop.max.y,pitch=.00135
 const sx=sun.x/sun.y,sz=sun.z/sun.y
 const pad=.055+(max.y-y0)*Math.max(Math.abs(sx),Math.abs(sz))
 const left=min.x-pad,back=min.z-pad
 const w=Math.ceil((max.x-min.x+2*pad)/pitch),h=Math.ceil((max.z-min.z+2*pad)/pitch)
 // A vertical height range for contact and self-occlusion, then a finer
 // oblique footprint to keep thin stems and separated petals legible.
 const raster=projector(groups.Camomile.children,left,back,y0,w,pitch)
 const low=new Float32Array(w*h).fill(1),high=new Float32Array(w*h)
 raster(1,0,0,low,high)
 for(const {geometry:g} of groups.Camomile.children){
  if(g.hasAttribute('canopy'))continue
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
 const mask=new Float32Array(w*h),tmp=new Float32Array(w*h)
 for(const [fall,r,wt] of [[.014,2,.40],[.044,6,.37],[.107,13,.36]]){
  const band=low.map(z=>Math.exp(-z/fall))
  for(let j=0;j<2;j++){blur(band,tmp,w,h,r);blur(tmp,band,h,w,r)}
  const shift=Math.round(r*.55*sun.x)+w*Math.round(r*.55*sun.z)
  for(let i=Math.max(0,-shift);i<Math.min(mask.length,mask.length-shift);i++)mask[i]+=band[i+shift]*wt
 }
 // A variable-width penumbra, blended continuously by height. Downsample
 // to the contact grid only after softening the projected geometry.
 const depth=new Float32Array(w*h*4).fill(1),work=new Float32Array(depth.length)
 raster(2,sx,sz,depth)
 const pixels=new Uint8Array(w*h*2)
 for(let i=0;i<mask.length;i++)pixels[2*i]=Math.round(255*Math.min(.86,mask[i]))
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
 const tex=new T.DataTexture(pixels,w,h,T.RGFormat)
 tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true
 return {tex,area:new T.Vector4(left-pitch*.5,back-pitch*.5,w*pitch,h*pitch),y0}
}

// Reuse the exact triangle projection for small contact shadows at breakfast.
export function projector(meshes,left,back,y0,w,pitch,recipeFrame=false){
 return function raster(scale,dx,dz,low,high){
  const density=scale/pitch
  for(const {geometry:g,userData} of meshes){
   const p=((recipeFrame&&userData.flatPosition)||g.attributes.position).array,index=g.index.array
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
    if(Math.abs(det)<1e-7)continue
    for(let y=Math.ceil(Math.min(ay,by,cy));y<=Math.max(ay,by,cy);y++)for(let x=Math.ceil(Math.min(ax,bx,cx));x<=Math.max(ax,bx,cx);x++){
     const u=((x-ax)*(cy-ay)-(y-ay)*(cx-ax))/det,v=((y-ay)*(bx-ax)-(x-ax)*(by-ay))/det
     if(u<0||v<0||u+v>1)continue
     const height=grid[a+1]*(1-u-v)+grid[b+1]*u+grid[c+1]*v,i=x+y*w*scale
     low[i]=Math.min(low[i],height)
     if(high)high[i]=Math.max(high[i],height)
    }
   }
  }
 }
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

export function servingOcclusion(toast,plate,sun){
 const w=384,pitch=.00075,span=pitch*w
 const center=plate.getCenter(new T.Vector3())
 const left=center.x-span/2,back=center.z-span/2
 const pixels=new Uint8Array(w*w*4)
 const tex=new T.DataTexture(pixels,w,w)
 tex.magFilter=tex.minFilter=T.LinearFilter
 const rect=new T.Vector4(left-pitch*.5,back-pitch*.5,span,span)
 let previous=''
 function update(){
  const visible=toast.children.filter(m=>m.visible&&m.userData.topping)
  const key=visible.map(m=>m.userData.topping).join('|')+sun.toArray().join()
  if(previous===key)return
  previous=key
  pixels.fill(0)
  const tmp=new Float32Array(w*w),depth=new Float32Array(w*w)
  // Each receiver has its own height. A garnish projects onto porcelain,
  // fruit onto the spread, and the spread onto the open crumb.
  for(const [channel,above,pattern] of [[0,.010,/^garnish:/],[1,.035,/^(fruit|herb):/],[2,.031,/^spread:/]]){
   const meshes=visible.filter(m=>m.userData.flake ? channel===0 : pattern.test(m.userData.contact))
   if(!meshes.length)continue
   const cast=projector(meshes,left,back,plate.min.y+above,w,pitch)
   for(const [oblique,radius,weight] of [[0,2,.64],[1,1,.36]]){
    depth.fill(1)
    cast(1,oblique*sun.x/sun.y,oblique*sun.z/sun.y,depth)
    for(let i=0;i<depth.length;i++){
     depth[i]=oblique?Number(depth[i]<.04):Math.exp(-Math.max(0,depth[i])/.006)
    }
    for(let pass=0;pass<2;pass++){blur(depth,tmp,w,w,radius);blur(tmp,depth,w,w,radius)}
    for(let i=0;i<depth.length;i++)pixels[4*i+channel]+=Math.floor(255*weight*depth[i])
   }
  }
  tex.needsUpdate=true
 }
 return {tex,rect,update}
}
