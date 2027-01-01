// Shallow stage behind the sash. The painting is registered to the inspection
// camera (5° right, 5° above). Depth is in metres, layout in art pixels.
// The four seasons use one mesh so changing the date cannot move the street.
import * as T from 'three'

const seasons=['spring','summer','autumn','winter']
const smooth=T.MathUtils.smoothstep
function depth(x,y){
 // The building turns into the lane. Its plinth, awning and sidewalk share
 // vanishing lines, with the curb standing proud of the road.
 const endWall=198-.031*(490-y)
 const base=477+.09*x, roof=169-.12*x, kerb=555+.044*x
 const wall=.044-.000032*(x-195)
 const walk=T.MathUtils.lerp(wall,.014,smooth(y,base,kerb))
 const curb=.014-.005*smooth(y,kerb,kerb+21)
 let z=y>=kerb?curb:walk
 if(y<base){
  const lane=.068-.023*smooth(y,423,base)
  z=T.MathUtils.lerp(lane,wall,smooth(x,endWall-53,endWall))
  z=T.MathUtils.lerp(.075,z,smooth(y,roof-22,roof+2))
  // Window recess, the projecting sill and the two glazed lights.
  for(const [left,right] of [[359,464],[591,704]]){
   const inside=smooth(x,left,left+13)*(1-smooth(x,right-6,right+1))
   z+=.009*inside*smooth(y,251-.094*x,264-.094*x)*(1-smooth(y,361,369))
   z-=.0045*smooth(x,left-9,left)*smooth(right-x,-6,1)*smooth(y,364,370)*(1-smooth(y,371,378))
  }
 }
 // A tapered round trunk, branching scaffold and overhanging canopy.
 const axis=61+Math.max(0,398-y)*.167
 const radius=21+.2*Math.max(0,y-498)
 const d=Math.abs(x-axis)/radius
 const trunk=(1-smooth(d,.68,2.28))*(1-smooth(y,524,550))
 const crown=1-smooth(y,181+56*Math.sin(x*.01),274+46*Math.sin(x*.01))
 z=T.MathUtils.lerp(z,.022+.000015*x,crown*(1-smooth(x,330,557)))
 z=T.MathUtils.lerp(z,.019-.005*Math.sqrt(Math.max(0,1-d*d)),trunk)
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
 uniform vec3 twilight;
 uniform vec3 ray;
 varying vec2 paper;
 varying vec3 relief;
 varying vec3 eye;

 // Filter within a single season even at the smallest overview zoom.
 vec3 pigment(vec2 p,float level){
  float pad=2.+exp2(level);
  return textureLod(art,(tile+clamp(p,vec2(pad),vec2(627.-pad)))/1254.,level).rgb;
 }
 float lightness(vec3 c){return dot(c,vec3(.26,.63,.11));}
 float glass(vec2 p,float x){
  float u=p.x-x;
  vec2 m=min(vec2(u, p.y-219.+.092*u),vec2(88.-u,357.-p.y));
  float pane=smoothstep(-.6,1.4,min(m.x,m.y));
  float rail=smoothstep(1.3,3.4,abs(u-39.));
  return pane*rail;
 }
 void main(){
  vec2 p=paper;
  float level=clamp(log2(max(1.,max(length(dFdx(p)),length(dFdy(p))))),0.,5.);
  vec3 a=pigment(p,level);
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
  a=mix(a,ink,edge*.31*(1.-sky));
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
  vec3 col=mix(midnight,lit,daylight);
  col=mix(col,sunset,gold*.91);
  col=mix(col,blueHour,violet*.65);
  // Curtains catch warm light at dusk. Painted mullions, branch tips and
  // reflected foliage stay in front of it. No glow on the wall in daylight.
  vec2 windowDelta=(p-vec2(414.,290.))/vec2(82.,111.);
  float spill=exp(-dot(windowDelta,windowDelta));
  float opening=glass(p,373.)+glass(p+vec2(0.,21.),603.)*.47;
  float curtain=opening*smoothstep(.17,.55,lum)*(1.-smoothstep(.024,.135,a.g-a.r));
  vec3 interior=vec3(1.,.67,.32)*(.46+lum*.74);
  col=mix(col,interior,night*curtain);
  col+=night*spill*vec3(.09,.048,.021);
  // A small grazing reflection connects the glass to the warm kitchen.
  float fresnel=pow(1.-max(0.,normalize(eye).z),3.);
  col+=vec3(.041,.032,.023)*fresnel;
  geom=vec4(.5,.5,.9,0.);vessel=vec4(0.,0.,0.,1.);shape=vec4(0.);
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
  uniforms:{art:{value:art},tile:{value:tile},ddTime:light.ddTime,twilight:light.twilight,ray:light.ray},
  vertexShader:`
   varying vec2 paper;
   varying vec3 eye;
   varying vec3 relief;
   void main(){
    paper=vec2(uv.x,1.-uv.y)*627.;
    relief=normal;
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
