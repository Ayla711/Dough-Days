// Screen-space line width on the turned surfaces. Distances live on the
// actual vessel, so a stroke follows its ellipse even with the camera tilted.
export const pen = `
float nib(float path,float halfWidth){
 vec2 gradient=vec2(dFdx(path),dFdy(path));
 float radius=abs(path)/max(length(gradient),.00001);
 return 1.-smoothstep(halfWidth-.58,halfWidth+.58,radius);
}
vec3 etch(vec3 under,vec3 pigment,float amount){
 vec3 toned=mix(sqrt(max(under,vec3(0.))),sqrt(pigment),clamp(amount,0.,1.));
 return toned*toned;
}
`
export const pantryMaterial = `
#ifdef PANTRY
 vec2 rel=(pos.xz-foot.xy)/foot.z;
 float radius=length(rel),salt=step(foot.z,.06);
 float h=(pos.y-.9)/mix(.165,.1175,salt);
 vec2 eye=V.xz/max(.001,length(V.xz));
 float sx=dot(rel,vec2(eye.y,-eye.x)),along=dot(rel,eye);
 float front=smoothstep(-.06,.28,along);
 // Vary ink with the turn of the wrist. All variation is object-anchored.
 float dry=.52*sin(rel.x*27.+rel.y*31.+h*51.)+.27*sin(67.*rel.x-31.*rel.y+h*97.)
          +.21*cos(h*266.+rel.x*94.+rel.y*113.);
 float size=clamp(sheetScale,.74,1.57);
 float proximity=1./max(.001,min(fwidth(rel.x),fwidth(rel.y))+.18*fwidth(h));
 float atScale=smoothstep(37.,105.,proximity);
 float width=size*(.65+.35*atScale)*(.91+.171*dry+.16*smoothstep(-.1,.8,-dot(rel,ray.xz)));
 vec3 umber=vec3(.046,.016,.008);
 float small=smoothstep(11.,59.,proximity);
 #ifdef CRYSTALS
   float plane=smoothstep(.23,.82,N.y);
   // Coarse sugar catches distinct light and dark points. A finer,
   // quieter grit is retained for the salt. Anchor them in the fill.
   vec3 lattice=vec3(rel,h*2.44)*mix(123.,165.,salt);
   lattice+=.31*sin(lattice.zxy*1.68+.72*cos(lattice.yzx));
   vec3 cell=floor(lattice);
   vec3 v=fract(cell*vec3(.1031,.1030,.0973));
   v+=dot(v,v.yzx+33.33);
   float seed=fract((v.x+v.y)*v.z);
   float crystal=dot(fract(lattice)-.5,fract(lattice)-.5);
   float fleck=(1.-smoothstep(.10,.42,crystal))*mix(.435,.165,salt)
               *smoothstep(52.,138.,proximity);
   float grains=(seed-.5)*fleck;
   float gleam=smoothstep(.89,.975,seed)*fleck;
   float dark=(1.-smoothstep(.04,.20,seed))*fleck;
   vec3 powder=mix(vec3(.711,.315,.09),vec3(1.,.845,.601),salt);
   vec3 shade=mix(vec3(.858,.783,.72),vec3(1.286,1.459,1.583)-salt*vec3(.25,.298,.365),plane);
   float shadow=1.-smoothstep(.64,.685,length(rel-vec2(-.12,-.87)));
   col=powder*(shade+1.025*(diffuseColor.rgb-mix(vec3(.784,.413,.114),vec3(1.,.847,.604),salt)));
   col*=.918+.082*facing+.30*grains;
   col+=mix(1.,.47,salt)*(vec3(.31,.237,.153)*gleam-vec3(.172,.096,.067)*dark);
   col*=1.-plane*shadow*vec3(.087,.123,.155);
   col*=1.-vec3(.098,.097,.082)*smoothstep(.61,.95,radius)*plane;
   col*=1.-.14*(1.-smoothstep(.036,.092,h));
   edge=.06;
 #endif
 #ifdef CORK
   float plane=smoothstep(.34,.86,N.y);
   col=diffuseColor.rgb*mix(vec3(.622,.56,.502),vec3(1.115,1.134,1.),plane);
   // Only the portion in the mouth receives the amber tint from the neck.
   col=mix(col,vec3(.47,.172,.042),.52*(1.-smoothstep(.912,.942,h)));
   col*=.977+.075*k+.048*facing;
   float bevel=nib(h-.996-.35*(radius-.692),width*.53);
   float lower=nib(h-.922-.21*(radius-.697),width*1.03);
   float sideHatch=nib(h-.938-.001*dry,width*.49)*(1.-smoothstep(.12,.43,abs(sx+.18)));
   sideHatch=max(sideHatch,.69*nib(h-.952-.001*dry,width*.41)*smoothstep(.34,.64,abs(sx)));
   col*=1.-.31*(1.-smoothstep(.916,.946,h));
   col=etch(col,umber,small*max(.48*bevel,max(.96*lower,.57*sideHatch)));
   edge=.56;
 #endif
 #ifdef TAG
   col=mix(col,diffuseColor.rgb*vec3(1.,.937,.85),.90);edge=.4;
   vec2 paper=min(vMapUv,1.-vMapUv);
   float side=nib(paper.x-.003,1.18*width);
   float topEdge=nib(paper.y-.004,width*(1.08+.71*step(vMapUv.y,.5)));
   col=etch(col,umber,small*max(.83*side,topEdge*(.63+.23*step(vMapUv.y,.5))));
 #endif
#endif
`
