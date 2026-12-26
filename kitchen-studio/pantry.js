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
 float size=clamp(sheetScale,.78,1.57);
 float width=size*(.87+.16*dry+.16*smoothstep(-.1,.8,-dot(rel,ray.xz)));
 vec3 umber=vec3(.046,.016,.008);
 float small=smoothstep(16.,132.,1./max(.001,fwidth(rel.x)+fwidth(rel.y)));
 #ifdef CRYSTALS
   float plane=smoothstep(.23,.82,N.y);
   float grains=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
   vec3 powder=mix(vec3(.78,.348,.105),vec3(.995,.753,.478),salt);
   vec3 shade=mix(vec3(.93,.77,.63),vec3(1.115,1.27,1.44)-salt*.17,plane);
   float shadow=1.-smoothstep(.66,.73,length(rel-vec2(-.06,-.75)));
   col=powder*(shade+.56*(diffuseColor.rgb-mix(vec3(.784,.413,.114),vec3(1.,.847,.604),salt)));
   col*=.964+.036*facing+.093*grains;
   col*=1.-plane*shadow*vec3(.110,.145,.153);
   col*=1.-.14*(1.-smoothstep(.036,.092,h));
   edge=.06;
 #endif
 #ifdef CORK
   float plane=smoothstep(.34,.86,N.y);
   col=diffuseColor.rgb*mix(vec3(.622,.56,.502),vec3(1.115,1.134,1.),plane);
   // Only the portion in the mouth receives the amber tint from the neck.
   col=mix(col,vec3(.41,.205,.095),.45*(1.-smoothstep(.912,.942,h)));
   col*=.977+.075*k+.048*facing;
   float bevel=nib(h-.996-.35*(radius-.692),width*.53);
   float lower=nib(h-.932-.21*(radius-.697),width*.81);
   float sideHatch=nib(h-.949-.001*dry,width*.37)*(1.-smoothstep(.18,.61,abs(sx+.18)));
   col=etch(col,umber,small*max(.48*bevel,max(.96*lower,.35*sideHatch)));
   edge=.56;
 #endif
 #ifdef TAG
   col=mix(col,diffuseColor.rgb*vec3(1.,.937,.85),.90);edge=.4;
   vec2 paper=min(vMapUv,1.-vMapUv);
   float side=nib(paper.x-.001,.95*width);
   float topEdge=nib(paper.y-.004,width*(.95+.45*step(vMapUv.y,.5)));
   col=etch(col,umber,small*max(.82*side,topEdge*(.6+.22*step(vMapUv.y,.5))));
 #endif
#endif
`
