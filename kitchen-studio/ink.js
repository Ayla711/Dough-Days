import {coffeeSteam} from './steam.js'
import {brush} from './brush.js'
import {focusFalloff} from './joinery.js'
import {penFit,objectStroke,sliceStrokes} from './outlines.js'
import * as T from 'three'
export function makeInk(renderer,focus,pixel,tea,lightTime,ddWeather){
 const rt=new T.WebGLRenderTarget(1,1,{count:4,samples:4,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),minFilter:T.NearestFilter,magFilter:T.NearestFilter})
 // Two independent coverages survive alpha blending and 4x MSAA. The
 // opaque depth texture alone cannot locate the shoulder of an empty jar.
 const steam=coffeeSteam(renderer,rt.depthTexture,tea,ddWeather,lightTime)
 const vessels=rt.textures[2]
 // R/G are the two jars. B accumulates the actual opacity of the maple
 // at each visible sample, including its near-opaque window glints.
 vessels.format=T.RGBAFormat
 vessels.minFilter=vessels.magFilter=T.LinearFilter
 const shapes=rt.textures[3]
 shapes.minFilter=shapes.magFilter=T.LinearFilter
 const u={shapes:{value:shapes},vessels:{value:vessels},paper:{value:rt.textures[0]},form:{value:rt.textures[1]},zbuf:{value:rt.depthTexture},d:{value:new T.Vector2()},pixel,focus,aperture:{value:1},persp:{value:0},ray:{value:new T.Vector3()},inv:{value:new T.Matrix4()}}
 const vertexShader='varying vec2 p;void main(){p=uv;gl_Position=vec4(position.xy,0.,1.);}'
 // Extract the bright paint before drawing ink. Use a separate half-size
 // pyramid so depth, silhouettes and the fixed reference stay unfiltered.
 const halo=new T.WebGLRenderTarget(1,1,{depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
 u.ddTime=lightTime
 u.halo={value:halo.texture}
 const lights=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  vertexShader,depthTest:false,depthWrite:false,uniforms:{paper:u.paper,d:u.d},
  fragmentShader:`
   varying vec2 p;uniform sampler2D paper;uniform vec2 d;
   vec3 bright(vec2 uv){
    vec4 c=texture2D(paper,uv);
    return c.rgb*smoothstep(.39,.87,dot(c.rgb,vec3(.38,.54,.08)))*c.a;
   }
   void main(){
    vec2 a=d*.5,b=vec2(a.x,-a.y);
    gl_FragColor=vec4(.25*(bright(p+a)+bright(p-a)+bright(p+b)+bright(p-b)),1.);
   }`
 }))
 lights.frustumCulled=false
 const fragmentShader=`
 varying vec2 p;uniform sampler2D paper,form,zbuf,vessels;uniform vec2 d;uniform float focus,persp,pixel,aperture;
 uniform vec3 ray;uniform mat4 inv;uniform sampler2D halo;uniform vec4 ddTime;
 float dep(vec2 v){float s=texture2D(zbuf,v).r;return mix(.01+39.99*s,.4/(40.-39.99*s),persp);}
 float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+33.33);return fract((p.x+p.y)*p.z);}
 vec2 ids(vec2 q){return texture2D(vessels,q).rg;}
 vec2 boundary(vec2 q){
   vec2 a=ids(p+q), b=ids(p-q);
   return a-b;
 }
 ${focusFalloff}
 ${brush}
 ${penFit}
 ${sliceStrokes}
 void main(){
  vec4 src=texture2D(paper,p);if(src.a<.007){gl_FragColor=vec4(0.);return;}
  vec3 col=src.rgb/max(.09,src.a);float z=dep(p);
  float unit=pixel*mix(1.,z/focus,persp),blur=persp*defocus((z-focus)*aperture);
  vec4 c=texture2D(form,p);
  vec2 x=vec2(d.x,0.),y=vec2(0.,d.y);
  vec3 world=(inv*vec4((p-.5)/d*unit,-z,1.)).xyz;
  float high=hash(floor(world*407.));
  float gesture=.48*sin(dot(world,vec3(137.,82.,35.)))+.34*cos(dot(world,vec3(28.,169.,227.)))+.37*(high-.5);
  float ink=0.;float occ=0.;
  for(int j=0;j<4;j++){
    vec2 off=j==0?x:j==1?y:j==2?x+y:x-y;
    vec4 l=texture2D(form,p-off),r=texture2D(form,p+off);
    vec2 dz=vec2(dep(p-off),dep(p+off))-z;
    float stepPx=unit*length(off/d);
    float edge=smoothstep(.85,3.5,(max(dz.x,dz.y)+min(min(dz.x,dz.y),0.)*.93)/stepPx);
    float dir=sign(dz.y-dz.x);
    float away=clamp(.5-.49*dot(normalize(off/d),normalize(ray.xy))*dir,0.,1.);
    vec2 delta=vec2(length(l.xy-c.xy),length(r.xy-c.xy));
    vec2 valid=(1.-smoothstep(vec2(1.85),vec2(5.),abs(dz)/stepPx))*smoothstep(vec2(.07),vec2(.31),vec2(l.w,r.w));
    vec2 crease=max(smoothstep(vec2(.132),vec2(.535),delta),smoothstep(vec2(.18),vec2(.47),abs(vec2(l.w,r.w)-c.w)))*valid;
    float turn=max(crease.x,crease.y);
    float power=clamp(.17+.52*c.w+.29*away+.19*gesture-.13*c.z,.16,.96);
    float line=max(edge*power,turn*(.14+.41*c.w+.09*gesture));
    ink=max(ink,line*(j>=2?.56:1.));
  }
  for(int i=0;i<9;i++){
    float t=float(i);vec2 q=vec2(cos(2.4*t),sin(2.4*t))*d*(2.+t*1.13);
    vec2 delta=z-vec2(dep(p+q),dep(p-q));
    vec2 slope=delta/(length(q/d)*unit+.0001);
    vec2 a=slope*inversesqrt(1.+slope*slope);
    occ+=clamp(a.x+a.y-.04,0.,1.)*(1.-smoothstep(.04,.16,max(abs(delta.x),abs(delta.y))));
  }
  // The street material owns its focus and ink. Its relief is for
  // parallax only: tracing its depth would draw sharp seams through
  // blurred foliage. Keep the usual light bloom and foreground strokes.
  if(c.x>.99 && c.y>.99){ink=0.;occ=0.;blur=0.;}
  col*=1.-vec3(.47,.61,.68)*occ*.102;
  if(blur>.02){
   vec3 sum=col;float count=1.;
   for(int j=1;j<=15;j++){
    float t=float(j);vec2 q=p+vec2(cos(t*2.4),sin(t*2.4))*sqrt(t)*d*blur*1.16;
    vec4 qcol=texture2D(paper,q);float wt=smoothstep(-.35,-.11,dep(q)-z);
    sum+=qcol.rgb*wt;count+=qcol.a*wt;
   }
   col=sum/count;
  }
  if(ddTime.x>=0.){
    float level=max(0.,log2(.006/d.y));
    vec3 glow=.54*textureLod(halo,p,level).rgb+.46*textureLod(halo,p,level+2.).rgb;
    vec3 warmth=mix(vec3(1.,.88,.72),vec3(1.,.56,.36),ddTime.y);
    col+=(1.-clamp(col,0.,1.))*glow*warmth*(.22+.47*ddTime.y+.24*ddTime.w);
  }
  // Do not superimpose the older depth contour on the fitted silhouette.
  float scale=clamp(1./(800.*d.y),.74,1.75);
  vec4 areaMask=texture2D(shapes,p);
  ink*=1.-.94*blur;
  // Chamfered architectural edges have a projected stroke in the colour pass.
  if(abs(c.w-1./255.)<.001)ink*=.12;
  ink*=1.-.91*clamp(areaMask.r+areaMask.g,0.,1.);
  // The sprig shares one silhouette. Trace overlaps only from the front
  // blade to another blade. Skip the much shallower embossed veins.
  if(mintCoverage(areaMask)>.95){
    float overlap=0.;
    for(int j=0;j<4;j++){
      vec2 off=j==0?x:j==1?-x:j==2?y:-y;
      float gap=dep(p+off)-z;
      float other=mintCoverage(texture2D(shapes,p+off));
      float lift=smoothstep(max(.00069,unit*1.65),max(.00145,unit*3.25),gap);
      overlap=max(overlap,smoothstep(.85,1.,other)*lift);
    }
    ink=max(ink,.69*overlap*(1.-blur));
  }
  col=mix(col,min(vec3(.044,.022,.018),col*.21),ink*(1.23-.23*ink));
  // Each vessel is its own multisampled coverage field. Estimate the subpixel
  // position of its contour from integrated area, not just the contrast of
  // two neighbouring texels. Otherwise slanting edges pulse between 1 and 2 px.
  ${objectStroke}
  col=contactLine(col,scale,blur);
  // The food contours belong behind the syrup. Fade their ink through
  // the liquid without disturbing either side of the crossing.
  vec3 coverage=texture2D(vessels,p).rgb;
  col=mix(col,src.rgb,coverage.b*(1.-blur));
  vec2 cov=coverage.rg;
  vec2 H=boundary(3.*x),V=boundary(3.*y);
  vec2 amp=H*H+V*V;
  float filled=max(cov.x,cov.y);
  if(max(amp.x,amp.y)>.001||filled>.001){
   float outline=0.;
   float dark=.5;
   if(max(amp.x,amp.y)>.001){
    // Trace the more complete transition at a crossing. In the shared
    // section both channels can be strong, so prefer the front jar.
    vec2 channel=amp.y>=.94*amp.x?vec2(0.,1.):vec2(1.,0.);
    vec2 inward=vec2(dot(H,channel),dot(V,channel));
    vec2 normal;
    float sd=traceEdge(vessels,vec4(channel,0.,0.),inward,normal);
    dark=clamp(.54+.49*dot(normal,normalize(ray.xy)),0.,1.);
    // Keep the taper tied to the sun. Depth behind clear glass can jump by
    // metres at the counter edge, so it must not drive width or brush noise.
    float halfStroke=scale*(.692+.362*dark);
    outline=1.-smoothstep(halfStroke-.77,halfStroke+.77,abs(sd));
   }
   vec3 base=src.rgb/max(.09,src.a);
   float regular=1.-smoothstep(.00028,.00076,unit);
   col=mix(col,base*(1.-.058*occ),max(outline,filled)*.92);
   float pressure=.778+.166*dark;
   vec3 tone=mix(sqrt(max(col,vec3(0.))),vec3(.241,.124,.077),
                 outline*pressure*(.78+.22*regular)*(1.-blur));
   col=tone*tone;
  }
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
  col+=grain*min(vec3(.017),col*.072);
  gl_FragColor=vec4(col,src.a);
  #include <colorspace_fragment>
  #include <premultiplied_alpha_fragment>
 }`
 const plane=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:u,depthTest:false,depthWrite:false,premultipliedAlpha:true}))
 plane.frustumCulled=false
 const screen=new T.Scene();screen.add(plane)
 const flat=new T.OrthographicCamera(-1,1,1,-1,0,2)
 return (scene,cam,aim,ray,aperture=1)=>{
  // Only the distant side of the focal plane softens. Keep the fruit,
  // scalloped rim and the nearby coffee in the foreground in focus.
  u.aperture.value=aperture
  const {x:w,y:h}=renderer.getDrawingBufferSize(new T.Vector2())
  const f=cam.position.distanceTo(aim)
  u.d.value.set(1/w,1/h);u.focus.value=f;u.persp.value=cam.isPerspectiveCamera?1:0
  u.ray.value.copy(ray).transformDirection(cam.matrixWorldInverse)
  u.inv.value.copy(cam.matrixWorld)
  u.pixel.value=(cam.isPerspectiveCamera?2*f*Math.tan(cam.fov*Math.PI/360):cam.top-cam.bottom)/h/cam.zoom
  rt.setSize(w,h);renderer.setRenderTarget(rt);renderer.render(scene,cam)
  if(lightTime.value.x>=0){
   halo.setSize(Math.ceil(w/2),Math.ceil(h/2))
   renderer.setRenderTarget(halo);renderer.render(lights,flat)
  }
  renderer.setRenderTarget(null);renderer.render(screen,flat)
  steam(cam,u.pixel.value)
 }
}
