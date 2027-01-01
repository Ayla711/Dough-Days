// One orthographic sun. Read its depth map in light space so penumbrae
// stay attached to the counter when the viewer moves or refocuses.
// In classic mode Three binds a comparison sampler and handles PCF itself.
export const windowFilter = `
#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0 && defined(SHADOWMAP_TYPE_BASIC) && !defined(SKY) && !defined(CLEAR_WALL)
 #define DD_WINDOW_LIGHT
 uniform vec2 shadowSpan; // width and depth of the sun frustum in metres

 // Evaluate the receiving plane at each texel centre. A wide lookup on
 // an inclined surface would otherwise see the receiver as its own blocker.
 float ddGapAt(sampler2D depths, vec2 cell, vec3 q, vec2 slope, float size){
   vec2 uv=(cell+.5)/size;
   float z=texelFetch(depths,ivec2(clamp(cell,vec2(0.),vec2(size-1.))),0).r;
   return (q.z+dot(slope,uv-q.xy)-z)*shadowSpan.y;
 }

 // Bilinear interpolation of four comparisons, never of the depths.
 // Return coverage and its first depth moment for the blocker search.
 vec2 ddFootprint(sampler2D depths,vec2 p,vec3 q,vec2 slope,float size){
   vec2 cell=floor(p), f=fract(p);
   vec4 gaps=vec4(ddGapAt(depths,cell,q,slope,size),
                  ddGapAt(depths,cell+vec2(1.,0.),q,slope,size),
                  ddGapAt(depths,cell+vec2(0.,1.),q,slope,size),
                  ddGapAt(depths,cell+vec2(1.),q,slope,size));
   vec4 weights=vec4(1.-f.x,f.x,1.-f.x,f.x)*vec4(1.-f.y,1.-f.y,f.y,f.y);
   weights*=step(vec4(.00001),gaps);
   return vec2(dot(weights,vec4(1.)),dot(weights,gaps));
 }

 // Compact quadratic falloff across four texels per axis. The outer
 // samples enter at zero weight and zero slope as the footprint moves.
 vec4 ddWeights(float f){
   vec4 d=(vec4(-1.,0.,1.,2.)-f)*.5;
   vec4 w=1.-d*d;
   w*=w;
   return w/dot(w,vec4(1.));
 }
 vec2 ddContact(sampler2D depths,vec2 p,vec3 q,vec2 slope,float size){
   vec2 base=floor(p)-1.;
   vec4 wx=ddWeights(fract(p.x)),wy=ddWeights(fract(p.y));
   vec2 sum=vec2(0.);
   for(int y=0;y<4;y++)for(int x=0;x<4;x++){
     float gap=ddGapAt(depths,base+vec2(x,y),q,slope,size);
     sum+=wx[x]*wy[y]*step(.00001,gap)*vec2(1.,gap);
   }
   return sum;
 }

 vec2 ddWindow(sampler2D depths,vec3 q){
   vec3 dx=dFdx(q),dy=dFdy(q);
   float det=dx.x*dy.y-dy.x*dx.y;
   vec2 slope=vec2(dx.z*dy.y-dy.z*dx.y,dx.x*dy.z-dy.x*dx.z)
             /(abs(det)>1.e-14?det:1.);
   slope*=min(1.,3.*shadowSpan.x/(shadowSpan.y*max(.00001,length(slope))));
   if(any(lessThan(q,vec3(0.)))||any(greaterThan(q,vec3(1.))))return vec2(1.,0.);

   float size=float(textureSize(depths,0).x);
   float density=size/shadowSpan.x;
   vec2 p=q.xy*size-.5;
   vec2 centre=ddContact(depths,p,q,slope,size);
   vec2 blockers=centre*4.;
   // A fixed spiral in the light's plane avoids camera-relative noise.
   const mat2 turn=mat2(-.737369,.675490,-.675490,-.737369);
   vec2 axis=vec2(1.,0.);
   for(int i=0;i<12;i++){
     // Four local probes for cutlery and feet, eight around the maximum
     // penumbra. A shorter search clips the last few percent of long shadows.
     float reach=i<4 ? .0009+.0018*float(i) : .018;
     vec2 cell=floor(p+.5+axis*(density*reach));
     float gap=ddGapAt(depths,cell,q,slope,size);
     blockers+=step(.00001,gap)*vec2(1.,gap);
     axis=turn*axis;
   }
   if(blockers.x<.0001)return vec2(1.,0.);
   float gap=blockers.y/blockers.x;
   // Retain the nearest layer at the foot of a prop even when the outer
   // search also touches a tall caster, such as the window mullion.
   float contact=centre.y/max(.0001,centre.x);
   gap=mix(gap,min(gap,contact),centre.x*(1.-smoothstep(.005,.045,contact)));
   float radius=density*(.00028+.036*gap/(1.+2.*gap));
   // At high magnification, give the local filter a physical footprint
   // so an edge nearly parallel to the texel grid stays continuous.
   float detail=smoothstep(1350.,1950.,density);
   radius=mix(radius,sqrt(radius*radius+pow(.00132*density,2.)),detail);
   float coverage=centre.x;
   if(radius>1.5 && blockers.x<15.999){
     float total=0.;
     for(int i=0;i<16;i++){
       float t=(float(i)+.5)/16.;
       vec2 offset=axis*(radius*sqrt(t));
       total+=ddFootprint(depths,p+offset,q,slope,size).x;
       axis=turn*axis;
     }
     coverage=mix(coverage,total/16.,smoothstep(1.5,2.6,radius));
   }
   // Keep a graphic core and a narrow, softer transition at its far end.
   float farEdge=smoothstep(.018,.68,gap);
   coverage=mix(coverage,smoothstep(.025,.975,coverage),.52-.34*farEdge);
   return vec2(1.-coverage*(1.-.035*farEdge),gap);
 }
#endif
`

// Separate the orientation of a cel from its access to the window. Cutting
// the filtered shadow into the same bands as the form loses the soft edge.
export const windowExposure = `
 float ddPlane=k, ddLight=1.;
 #ifdef DD_WINDOW_LIGHT
   vec4 ddCoord=vDirectionalShadowCoord[0];
   vec3 ddUv=ddCoord.xyz/ddCoord.w;
   ddUv.z+=directionalLightShadows[0].shadowBias;
   vec2 ddCast=ddWindow(directionalShadowMap[0],ddUv);
   ddLight=mix(1.,ddCast.x,directionalLightShadows[0].shadowIntensity);
   ddPlane=max(0.,ndl);
   k=ddPlane*ddLight;
 #endif
`

// Work in linear colour, after the local pigments but before the pen pass.
// Derive warmth from the window in world space. Use a little reflected
// skylight in the umbra and protect ink, dark wood and ceramic highlights.
export const windowTint = `
 #if defined(DD_WINDOW_LIGHT) && !defined(PANTRY)
 {
   // The gradient follows the window ray on the counter, not the screen.
   // Near the sill warm interreflection dominates, farther out more of the
   // diffuse blue skylight is visible. Warm light grazes the penumbra.
   vec3 toWindow=vec3(.59,1.54,-.36)-pos;
   float path=dot(toWindow.xz,normalize(ray.xz));
   float across=smoothstep(.105,1.055,path);
   float frontLight=smoothstep(.015,.44,ndl);
   float shadeWeight=(1.-ddLight)*frontLight;
   float gapSky=smoothstep(.015,.19,ddCast.y);
   float longCast=smoothstep(.19,.55,ddCast.y);
   float sky=mix(.12+.72*gapSky,.08+.92*across,longCast);
   float amber=ddLight*frontLight*(.69-.38*across)
              +shadeWeight*(1.36*(1.-sky)+1.75*ddLight);
   float blue=.24*(1.-frontLight)+shadeWeight*sky*(1.-.94*ddLight);
   // Leave some of the porcelain and flour white: a maple-strength
   // correction turns these nearly neutral pigments cyan.
   float warmBase=smoothstep(.095,.455,diffuseColor.r-diffuseColor.b);
   blue*=mix(.39,.64,warmBase);
   float value=clamp(dot(col,vec3(.213,.715,.072)),0.,1.);
   float pigment=value*(1.-value);
   vec3 driftTone=amber*(col*vec3(.091,.004,-.118)+pigment*vec3(.062,.017,.0))
                 +blue*(col*vec3(-.355,-.109,.094)+pigment*vec3(.006,.049,.458));
   #if defined(COUNTER)
     // The original amber term also includes direct sun. Isolate its
     // reflected component on the warm, occluded side of the gradient.
     float orangeShadow=shadeWeight*warmBase*(1.-smoothstep(.18,.70,sky));
     orangeShadow*=1.-smoothstep(.20,.60,ddLight);
     driftTone+=orangeShadow*col*vec3(.119,-.018,-.173);
     // Reserve a small cool tail for the longest window shadows. Keep
     // the reflected maple colour through the body of the shadow.
     float coolEnd=blue*smoothstep(.53,1.,across)*longCast*warmBase;
     driftTone+=coolEnd*(col*vec3(-.08,-.008,.012)+pigment*vec3(0.,.01,.096));
   #endif
   // Keep the white of the glaze and roll off a saturated channel before clipping.
   driftTone*=1.-smoothstep(.67,1.,value);
   col+=min(driftTone,max(vec3(0.),1.-col));
 }
 #endif
`
