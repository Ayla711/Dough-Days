import * as T from 'three'

// A sparse field of ink strokes immediately beyond the sash. Particles are
// world-space quads, so the camera foreshortens them and the depth of the
// kitchen hides them behind the frame, sill and utensils.
export function precipitation(depth,ddWeather,lightTime,time){
 const geometry=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,2))
 const seeds=[]
 let seed=173
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 for(let i=0;i<108;i++)seeds.push(random(),random(),random(),random())
 geometry.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(seeds),4))
 geometry.instanceCount=seeds.length/4
 const material=new T.ShaderMaterial({
  uniforms:{depth:{value:depth},ddWeather,lightTime,time},
  transparent:true,depthTest:false,depthWrite:false,
  vertexShader:`
   attribute vec4 seed;
   uniform float time;
   uniform vec3 ddWeather;
   varying vec2 mark;
   varying vec2 local;
   varying float strength;
   void main(){
    float snow=ddWeather.z;
    float nearLayer=seed.z*seed.z;
    float speed=mix(.95+nearLayer*.92,.066+nearLayer*.105,snow)*(.78+.28*seed.w);
    float age=seed.y+speed*time;
    float y=.5-fract(age);
    float x=fract(seed.x+floor(age)*.618034)-.5;
    x+=snow*.042*sin(time*.96+seed.x*22.)+.028*y;
    float radius=.00128+.00198*nearLayer;
    float lengthY=.019+nearLayer*.095+.034*seed.w;
    // Short beads alternate with long, thin, brush-tapered rain.
    if(seed.w<.29){lengthY*=.17;radius*=1.44;}
    vec2 size=mix(vec2(radius,lengthY),vec2(radius*2.47),snow);
    local=vec2(x*1.27,y*1.5)+position.xy*size;
    local.x+=position.y*size.y*.024*(1.-snow);
    mark=position.xy;
    strength=(.44+.54*nearLayer)*(.76+.24*seed.w);
    vec3 world=vec3(.6045+local.x,1.691+local.y,-.401+nearLayer*.018);
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
   }`,
  fragmentShader:`
   uniform highp sampler2D depth;
   uniform vec3 ddWeather;
   uniform vec4 lightTime;
   varying vec2 mark;
   varying vec2 local;
   varying float strength;
   void main(){
    if(abs(local.x)>.599||abs(local.y)>.585)discard;
    if(gl_FragCoord.z>=texelFetch(depth,ivec2(gl_FragCoord.xy),0).r)discard;
    float t=mark.y*.5+.5;
    float nib=mix(.82,.24,t)*sqrt(smoothstep(0.,.14,t));
    float stroke=abs(mark.x)-nib;
    float aa=clamp(fwidth(stroke)*.66,.35,.84);
    float rain=(1.-smoothstep(-aa,aa,stroke))*smoothstep(.0,.055,t)*(1.-smoothstep(.49,1.,t));
    float snow=1.-smoothstep(.10,1.,length(mark));
    float alpha=.78*strength*mix(rain,snow,ddWeather.z);
    vec3 glint=mix(vec3(.87,.96,.85),vec3(.995,.99,1.),ddWeather.z);
    gl_FragColor=vec4(glint,alpha*(.72+.28*lightTime.x));
   }`
 })
 const drops=new T.Mesh(geometry,material)
 drops.frustumCulled=false
 drops.renderOrder=-1
 return drops
}
