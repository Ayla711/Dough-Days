// Shallow stage behind the sash. The painting is registered to the inspection
// camera (5° right, 5° above). Depth is in metres, layout in art pixels.
// The four seasons use one mesh so changing the date cannot move the street.
import * as T from 'three'

const seasons=['spring','summer','autumn','winter']
const smooth=T.MathUtils.smoothstep
// Registered branch axes, with a radius at each joint. Keep the same
// scaffold under the bare winter crown and the dense summer foliage.
const limbs=[
 [[529,627,44],[509,530,37],[450,404,30],[393,361,23],[344,252,12],[268,227,5],[185,155,2]],
 [[446,409,26],[482,281,17],[562,145,9],[554,30,3]],
 [[513,545,21],[568,441,14],[627,378,9]],
 [[338,264,11],[346,221,9],[315,70,3]],
 [[286,627,10],[250,530,8],[229,436,6],[212,328,3]],
 [[245,528,6],[149,437,4],[98,403,2]]
]
function branch(x,y,joints){
 let distance=4
 for(let i=1;i<joints.length;i++){
  const [a,b,r]=joints[i-1], [u,v,s]=joints[i]
  const dx=u-a,dy=v-b
  const t=T.MathUtils.clamp(((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy),0,1)
  const gap=Math.hypot(x-a-dx*t,y-b-dy*t)
  distance=Math.min(distance,gap/(r+(s-r)*t))
 }
 return distance
}
function depth(x,y){
 // Receding cross street, awning, and cropped roof of the parked car.
 const street=smooth(y,530-x*.11,641)
 let z=.077-.045*street
 const shop=1-smooth(x,184,223)
 z-=shop*(.013+.012*smooth(y,412,454)*(1-smooth(y,463,494)))
 const roof=548+Math.max(0,379-x)*.55+Math.max(0,x-509)*.65
 z=T.MathUtils.lerp(z,.026,smooth(x,219,290)*smooth(y,roof-13,roof+11))
 const edge=402+77*Math.exp(-x*x/9200)-.09*x+19*Math.cos(.037*x)
 const crown=1-smooth(y,edge-61,edge+41)
 z=T.MathUtils.lerp(z,.028+.009*Math.cos(.016*x+.014*y),crown)
 for(let i=0;i<limbs.length;i++){
  const d=branch(x,y,limbs[i])
  const front=i<4?.014:.024
  z=T.MathUtils.lerp(z,front-.005*Math.sqrt(Math.max(0,1-d*d)),1-smooth(d,.7,2.45))
 }
 // Return to the reveal at the four outside edges. Even an extreme lateral
 // orbit cannot expose a gap between the scenery and the wooden frame.
 return Math.max(0,Math.min(z,.0011*Math.min(x,627-x,y,627-y)))
}

function streetMesh(){
 const geo=new T.PlaneGeometry(1.21,1.178,144,144)
 const {position:p,uv}=geo.attributes
 const angle=5*Math.PI/180
 for(let i=0;i<p.count;i++){
  const z=depth(627*uv.getX(i),627*(1-uv.getY(i)))
  p.setXYZ(i,p.getX(i)-z*Math.tan(angle),p.getY(i)-z*Math.tan(angle)/Math.cos(angle),-z)
 }
 geo.computeVertexNormals()
 return geo
}

const fragmentShader=`
 layout(location=1) out highp vec4 geom;
 layout(location=2) out highp vec4 vessel;
 layout(location=3) out highp vec4 shape;
 uniform sampler2D art;
 uniform vec2 tile;
 uniform vec4 ddTime;
 uniform vec3 twilight,ddWeather;
 varying float distanceOut,focusGap;
 uniform vec3 ray;
 varying vec2 paper;
 varying vec3 relief;
 varying vec3 eye;

 // Filter within a single season even at the smallest overview zoom.
 vec3 pigment(vec2 p,float level){
  float pad=2.+exp2(ceil(level));
  return textureLod(art,(tile+clamp(p,vec2(pad),vec2(627.-pad)))/1254.,level).rgb;
 }
 // One continuous footprint in art pixels. The mip covers the gaps
 // between taps. Filter only the exterior, never the frame or kitchen.
 vec3 defocused(vec2 p,float level,float radius){
  vec2 x=vec2(radius,0.), y=vec2(0.,radius);
  vec3 nearRing=pigment(p+x,level)+pigment(p-x,level)
               +pigment(p+y,level)+pigment(p-y,level);
  vec3 corners=pigment(p+x+y,level)+pigment(p-x+y,level)
              +pigment(p+x-y,level)+pigment(p-x-y,level);
  vec3 farRing=pigment(p+2.*x,level)+pigment(p-2.*x,level)
              +pigment(p+2.*y,level)+pigment(p-2.*y,level);
  return .16*pigment(p,level)+.115*nearRing+.07*corners+.025*farRing;
 }
 float lightness(vec3 c){return dot(c,vec3(.26,.63,.11));}
 // Perspective-aligned shop panes. The leadings belong in front of the
 // light, and only the street below the sill can catch a wet reflection.
 float band(float a,float b,float v,float feather){
  return smoothstep(a-feather,a+feather,v)*(1.-smoothstep(b-feather,b+feather,v));
 }
 float cafe(vec2 p,float feather){
  float pane=band(17.,51.,p.x,feather)+band(71.,94.,p.x,feather)+band(107.,138.,p.x,feather)
            +band(154.,169.,p.x,feather)+band(180.,195.,p.x,feather);
  return pane*band(502.-.13*p.x,619.-.29*p.x,p.y,feather);
 }
 void main(){
  vec2 p=paper;
  // Keep a little softness even in the window study. The further
  // sidewalk recedes behind the tree when focus moves to the bread.
  float haze=smoothstep(.022,.071,distanceOut);
  float radius=mix(2.15,5.65,focusGap)*(1.+.46*haze);
  float footprint=max(length(dFdx(p)),length(dFdy(p)));
  float level=min(log2(max(footprint,1.22*radius)),5.);
  vec3 a=defocused(p,level,radius);
  vec3 soft=pigment(p,min(level+1.55,5.));
  float lum=lightness(a);
  // Fine, broken dark strokes on the shadow side of changes in material.
  // Avoid sharpening every leaf into a noisy outline.
  float edge=smoothstep(.035,.22,lightness(soft)-lum);
  float daylight=ddTime.x<0.?1.:ddTime.x;
  float gold=ddTime.y, violet=twilight.x, night=ddTime.w;
  float sky=smoothstep(.05,.23,a.b-a.r)*(1.-smoothstep(72.,160.,p.y));
  float shadow=smoothstep(.29,.91,lum);
  vec3 ink=vec3(.115,.084,.093);
  a=mix(a,ink,edge*.13*(1.-sky));
  vec3 lit=a*mix(vec3(.95,.98,1.04),vec3(1.03,1.,.93),shadow);
  // Use the same direction as the indoor key on the projecting edges.
  float rake=dot(normalize(relief)-vec3(0.,0.,1.),ray);
  lit+=clamp(rake,-.55,.55)*vec3(.08,.065,.04)*shadow;
  float upper=1.-p.y/627.;
  float towards=mix(1.-p.x/627.,p.x/627.,twilight.y);
  float rim=smoothstep(.66,.96,lightness(soft));
  lit+=vec3(.054,.04,.025)*rim*(.38+.62*upper);
  // The blue skylight persists in the shade as the wall turns apricot.
  vec3 evening=mix(vec3(.46,.46,.71),vec3(1.09,.66,.37),shadow);
  vec3 sunset=a*evening+vec3(.21,.105,.06)*rim+vec3(.095,.05,.07)*towards;
  vec3 blueHour=a*vec3(.46,.44,.74)+vec3(.12,.06,.14)*upper;
  vec3 midnight=a*vec3(.135,.198,.335)+vec3(.026,.038,.077);
  midnight+=vec3(.04,.077,.19)*sky;
  // Overcast skies turn off the hard dappled key first. Keep a readable
  // silhouette in front of a muted green field of rain, or blue snow haze.
  vec3 mist=mix(vec3(.61,.68,.75),vec3(.39,.54,.51),ddWeather.y);
  mist=mix(mist,vec3(.79,.83,.89),ddWeather.z);
  vec3 diffuse=mix(a,soft,.20+.23*haze);
  diffuse=mix(diffuse,vec3(lightness(diffuse)),.21+.24*ddWeather.y);
  diffuse*=mix(vec3(.81,.90,1.),vec3(.43,.63,.61),ddWeather.y);
  diffuse+=ddWeather.z*vec3(.065,.064,.056);
  diffuse=mix(diffuse,mist,(.06+.28*haze)*(.64+.36*max(ddWeather.y,ddWeather.z)));
  // Let the warmer pigments of petals and autumn leaves show through rain.
  diffuse+=ddWeather.y*max(0.,a.r-a.g)*vec3(.26,.03,.037);
  lit=mix(lit,diffuse,ddWeather.x);
  midnight=mix(midnight,midnight*.84+mist*(.025+haze*.099),ddWeather.x);
  vec3 col=mix(midnight,lit,daylight);
  col=mix(col,sunset,gold*.91);
  col=mix(col,blueHour,violet*.65);
  float shop=cafe(p,1.6*radius);
  float screenLeaves=smoothstep(.018,.105,a.g-a.r)+smoothstep(.035,.20,a.r-a.g);
  float pane=shop*(1.-clamp(screenLeaves,0.,1.)*(1.-smoothstep(515.,571.,p.y)));
  float warm=max(night,.37*ddWeather.y+.15*ddWeather.z);
  float glassValue=clamp(lum*1.72+.14,.0,1.);
  vec3 lamp=vec3(1.,.70,.36)*glassValue;
  col=mix(col,lamp,warm*pane*.98);
  vec2 delta=(p-vec2(134.,532.))/vec2(97.,73.);
  col+=warm*vec3(.19,.094,.027)*exp(-dot(delta,delta));
  if(ddWeather.y>.5){
   float start=max(522.-.105*p.x,622.-.29*p.x);
   float pavement=smoothstep(start-radius,start+radius,p.y)*smoothstep(.028,.042,distanceOut);
   // Broken streaks of sky and shop light on asphalt. Stop at the tree
   // trunks, awning posts and the roof of the car.
   float puddle=.52+.10*sin(p.y*.29+.05*p.x)*exp(-.042*radius*radius);
   float wobble=4.*sin(p.y*.21)+2.*cos(.13*p.y);
   float reflection=smoothstep(50.,92.,p.x+wobble)*(1.-smoothstep(160.,238.,p.x+wobble));
   reflection*=1.-smoothstep(4.,74.,p.y-start);
   col+=pavement*puddle*(vec3(.132,.18,.171)*(.34+.66*daylight)
                         +reflection*vec3(.46,.285,.094)*warm);
  }
  // A small grazing reflection connects the glass to the warm kitchen.
  float fresnel=pow(1.-max(0.,normalize(eye).z),3.);
  col+=vec3(.041,.032,.023)*fresnel;
  // (1,1) lies outside the packed normal disk. The ink pass uses it to
  // leave the already filtered street alone.
  geom=vec4(1.,1.,.9,0.);vessel=vec4(0.,0.,0.,1.);shape=vec4(0.);
  gl_FragColor=sRGBTransferEOTF(vec4(clamp(col,0.,1.),1.));
 }
`

export async function loadStreet(){
 // Embedded by bundle.cjs in both builds. No extra request on file://.
 const art=await new T.TextureLoader().loadAsync(DD_STREET)
 art.flipY=false
 return art
}

export function neighbourhood(light,art){
 const tile=new T.Vector2()
 const mat=new T.ShaderMaterial({
  uniforms:{focus:light.focus,art:{value:art},tile:{value:tile},ddTime:light.ddTime,twilight:light.twilight,ray:light.ray,ddWeather:light.ddWeather},
  vertexShader:`
   uniform float focus;
   varying vec2 paper;
   varying vec3 eye;
   varying vec3 relief;
   varying float distanceOut,focusGap;
   void main(){
    paper=vec2(uv.x,1.-uv.y)*627.;
    relief=normal;
    distanceOut=-position.z;
    // The high window can be closer to an angled camera than the loaf.
    // Measure from pane centre to the actual orbit target in view space
    // so the focus stays on the subject when circling the counter.
    vec3 target=vec3(0.,0.,-focus);
    focusGap=smoothstep(.20,.95,distance(modelViewMatrix[3].xyz,target));
    vec4 world=modelMatrix*vec4(position,1.);
    eye=isOrthographic?vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]):cameraPosition-world.xyz;
    gl_Position=projectionMatrix*viewMatrix*world;
   }`,
  fragmentShader
 })
 const pane=new T.Mesh(streetMesh(),mat)
 pane.position.set(.6045,1.691,-.404)
 pane.userData.key='Vista'
 return {pane,setSeason(season){
  const i=seasons.indexOf(season)
  tile.set(i%2*627,Math.floor(i/2)*627)
 }}
}
