import {precipitation} from './precipitation.js'
import * as T from 'three'

// Render after the ink pass. The two rising, tapering veils never contribute
// to normals, coverage or cast shadows. Use the original depth for occlusion.
// Share one saved patch and animation loop with the window weather.
export function coffeeSteam(renderer,depth,base,ddWeather,lightTime){
 const origin=base.clone().add(new T.Vector3(0,.0528,0))
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const scene=new T.Scene(),unit=new T.Vector2()
 const u={time:{value:0},strength:{value:1},origin:{value:origin},depth:{value:depth},
          inset:{value:new T.Vector2()},snapshot:{value:null}}
 const paper=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  uniforms:u,depthTest:false,depthWrite:false,
  vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`uniform sampler2D snapshot;uniform vec2 inset;
   void main(){gl_FragColor=texelFetch(snapshot,ivec2(gl_FragCoord.xy-inset),0);}`
 }))
 paper.frustumCulled=false
 scene.add(paper)
 const vapor=new T.ShaderMaterial({
  uniforms:u,transparent:true,depthWrite:false,depthTest:false,side:T.DoubleSide,
  vertexShader:`
   uniform vec3 origin;uniform float time;
   varying vec3 path;
   void main(){
    float s=position.x,t=position.y,j=position.z;
    float phase=time*.78-4.9*t+2.2*j;
    float h=mix(.13,.094,j)*t;
    // Two unequal S curves. The shoulder of each plume turns away
    // from the other, narrowing as it folds and widening as it opens.
    float curve=sin(t*8.65-1.03+j*1.26+.34*sin(phase));
    float drift=t*(.010+.003*cos(phase));
    vec3 p=origin+vec3(-.009+.023*j+drift+(.013-.005*j)*curve+.004*sin(phase),
                      h,.004*cos(phase+2.*t)-.009*j-.006*t);
    vec4 v=viewMatrix*vec4(p,1.);
    float w=(.003+.006*t)*(.84+.31*sin(9.4*t+phase*.52))*(1.-.34*j);
    v.x+=w*s;
    path=position;
    gl_Position=projectionMatrix*v;
   }`,
  fragmentShader:`
   uniform float time,strength;uniform highp sampler2D depth;
   varying vec3 path;
   void main(){
    if(gl_FragCoord.z>=texelFetch(depth,ivec2(gl_FragCoord.xy),0).x)discard;
    float x=path.x,t=path.y,j=path.z;
    float fade=smoothstep(.015,.165,t)*(1.-smoothstep(.53,1.,t));
    float wave=.75+.25*sin(8.2*t-time*1.21+3.*j);
    float waist=.81-.31*cos(12.*t-.83*time+j);
    float s=x/waist;
    float body=1.-smoothstep(.47,1.04,abs(s));
    float silken=1.-smoothstep(.08,.38,abs(s+.27*cos(7.*t)));
    float tip=1.-smoothstep(.69,1.,abs(x));
    gl_FragColor=vec4(1.,.985,.925,strength*tip*fade*wave*(.35*body+.23*silken+.055));
   }`
 })
 vapor.forceSinglePass=true
 const geo=new T.BufferGeometry(),coords=[],idx=[]
 for(let j=0;j<2;j++){
  for(let i=0;i<=72;i++){
   const v=coords.length/3
   coords.push(-1,i/72,j,1,i/72,j)
   if(i)idx.push(v-2,v-1,v,v,v-1,v+1)
  }
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(coords,3))
 geo.setIndex(idx)
 const veils=new T.Mesh(geo,vapor)
 veils.frustumCulled=false;scene.add(veils)
 const drops=precipitation(depth,ddWeather,lightTime,u.time)
 scene.add(drops)
 const windowBox=new T.Box3(new T.Vector3(0,1.102,-.405),new T.Vector3(1.21,2.28,-.38))
 const viewport=new T.Box3(new T.Vector3(-1,-1,-1),new T.Vector3(1,1,1))
 let raf,shot
 return (cam,pixel)=>{
  cancelAnimationFrame(raf)
  const {x:w,y:h}=renderer.getDrawingBufferSize(unit)
  const tilt=1.-Math.abs(cam.getWorldDirection(new T.Vector3()).y)
  const fade=T.MathUtils.smoothstep(tilt,.015,.23)
  const strength=fade*(1-T.MathUtils.smoothstep(pixel,.0012,.0032))
  const project=new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
  const bounds=new T.Box3()
  function include(box){
   const region=box.applyMatrix4(project).intersect(viewport)
   if(region.isEmpty())return false
   bounds.union(region)
   return true
  }
  veils.visible=strength>=.012&&include(new T.Box3(new T.Vector3(-.033,.052,-.029),new T.Vector3(.063,.192,.022)).translate(base))
  drops.visible=(ddWeather.value.y+ddWeather.value.z>0)&&cam.position.z>-.38&&include(windowBox.clone())
  if(bounds.isEmpty())return
  const px=(v,size)=>Math.max(0,Math.min(size,Math.floor((1+v)*.5*size)))
  const x=px(bounds.min.x,w),y=px(bounds.min.y,h)
  const width=px(bounds.max.x,w)-x,height=px(bounds.max.y,h)-y
  if(width<1||height<3||bounds.min.z>1||bounds.max.z< -1)return
  if(!shot||shot.image.width!==width||shot.image.height!==height){
    shot?.dispose()
    shot=new T.FramebufferTexture(width,height)
    u.snapshot.value=shot
  }
  u.strength.value=strength
  renderer.copyFramebufferToTexture(shot,u.inset.value.set(x,y))
  let last=-100
  const frame=now=>{
   if(now-last>(drops.visible?32:49)){
    last=now;u.time.value=reduced.matches?0:now*.001
    const ratio=renderer.getPixelRatio()
    renderer.autoClear=false
    renderer.setScissor(x/ratio,y/ratio,width/ratio,height/ratio)
    renderer.setScissorTest(true)
    renderer.render(scene,cam)
    renderer.setScissorTest(false)
    renderer.autoClear=true
   }
   if(!reduced.matches)raf=requestAnimationFrame(frame)
  }
  frame(performance.now())
 }
}
