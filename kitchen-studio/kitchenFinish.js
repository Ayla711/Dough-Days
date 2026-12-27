// Keep cabinet rays in the wood, not in screen space. Rail grain is horizontal.
export const millwork = `
#ifdef CUPBOARD
 {
  vec3 mm=pos*1000.;
  vec2 panel=vec2(mm.x+mm.z,mm.y);
  #ifdef CROSS_GRAIN
  panel=panel.yx;
  #endif
  float u=panel.x+.83*sin(.018*panel.y+.033*panel.x);
  float ribbon=sin(1.13*u+1.16*cos(u*.23))+.5*sin(.33*u+.0075*panel.y);
  float visible=1.-smoothstep(.95,3.,fwidth(u));
  col*=1.032+.021*ribbon*visible+.024*cos(u*.154);
  col+=vec3(.011,.019,.016);
  col*=.84+.16*smoothstep(.115,.27,pos.y);
 }
#endif
#ifdef RANGE_GLASS
 {
  vec2 uv=vec2((pos.x+1.652)/.549,(pos.y-.362)/.358);
  float rim=1.-smoothstep(.38,.50,max(abs(uv.x),abs(uv.y)));
  float rack=1.-smoothstep(.002,.008,abs(abs(uv.y+.078)-.145));
  float slit=smoothstep(.24,.38,uv.x+uv.y*.39+V.x*.19);
  float band=1.-smoothstep(.045,.052,abs(uv.x+uv.y*.39+.28+V.x*.19));
  col=mix(vec3(.019,.012,.014),vec3(.067,.043,.039)+vec3(.043,.027,.017)*rack,rim);
  col+=vec3(.053,.061,.057)*(.64*slit+.45*band)*rim;
 }
#endif
#ifdef HARDWARE
 {
  float angle=dot(normalize(V+vec3(.39,.66,-.6)),N);
  float cut=smoothstep(.76,.79,angle)*.16+.52*smoothstep(.94,.959,angle);
  float reflection=smoothstep(.32,.38,abs(dot(reflect(-V,N),vec3(.74,.66,0.))));
  col*=.84+.18*reflection;
  #ifdef PEWTER
   col+=vec3(.85,.89,.87)*(.086*reflection+cut);
  #else
   col+=vec3(1.,.74,.32)*(.06*reflection+cut);
  #endif
 }
#endif
#ifdef RANGE_TOP
 {
  // Cool shadows and a narrow warm highlight on the enamel roll.
  float soft=smoothstep(.88,.94,dot(normalize(V+vec3(.59,.74,-.3)),N));
  col=col*vec3(1.06,1.083,1.11)+.11*soft*vec3(.98,.94,.82);
 }
#endif
#ifdef GRATE
 col*=vec3(1.03,1.10,1.19)*(.88+.29*top);
 col+=vec3(.044,.033,.023)*smoothstep(.79,.85,spec);
#endif
`
