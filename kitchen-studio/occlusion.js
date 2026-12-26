import * as T from 'three'
// Evaluate a small area of the table from the actual lower and upper
// surfaces of the flower cluster. Distances are in metres.
export function bouquetOcclusion(groups,bounds,sun){
 const {min,max}=bounds.Camomile,y0=bounds.Worktop.max.y,pitch=.00135,pad=.055
 const left=min.x-pad,back=min.z-pad
 const w=Math.ceil((max.x-min.x+2*pad)/pitch),h=Math.ceil((max.z-min.z+2*pad)/pitch)
 const low=new Float32Array(w*h).fill(1),high=new Float32Array(w*h)
 for(const {geometry:g} of groups.Camomile.children){
  const p=g.attributes.position.array,index=g.index.array
  for(let t=0;t<index.length;t+=3){
   const a=index[t]*3,b=index[t+1]*3,c=index[t+2]*3
   const ax=(p[a]-left)/pitch,ay=(p[a+2]-back)/pitch,bx=(p[b]-left)/pitch,by=(p[b+2]-back)/pitch,cx=(p[c]-left)/pitch,cy=(p[c+2]-back)/pitch
   const det=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay)
   if(Math.abs(det)<1e-7)continue
   for(let y=Math.ceil(Math.min(ay,by,cy));y<=Math.max(ay,by,cy);y++)for(let x=Math.ceil(Math.min(ax,bx,cx));x<=Math.max(ax,bx,cx);x++){
    const u=((x-ax)*(cy-ay)-(y-ay)*(cx-ax))/det,v=((y-ay)*(bx-ax)-(x-ax)*(by-ay))/det
    if(u<0||v<0||u+v>1)continue
    const height=p[a+1]*(1-u-v)+p[b+1]*u+p[c+1]*v-y0,i=x+y*w
    low[i]=Math.min(low[i],height);high[i]=Math.max(high[i],height)
   }
  }
 }
 for(const {geometry:g} of groups.Camomile.children){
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
 const tex=new T.DataTexture(Uint8Array.from(mask,v=>Math.round(255*Math.min(.86,v))),w,h,T.RedFormat)
 tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true
 return {tex,area:new T.Vector4(left-pitch*.5,back-pitch*.5,w*pitch,h*pitch)}
}
