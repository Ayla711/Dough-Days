import {freshCuts,spreads} from './food.js'
// Four independent areas, resolved with the same MSAA as the glass. A mark
// changes only at a deliberate boundary. Decals, wood grain and air cells
// inherit the parent area so a texture cannot sprout a second outline.
export function areas(key, name) {
 const base=[0,1,0,0], body=[1,0,0,0], seam=[1,0,1,0], detail=[1,0,1,1]
 // Crumb and pale inner crust have a soft join. Keep the dark nib at
 // the actual outer shell where the knife plane turns away.
 if(name.startsWith('tex_crumb'))return [1,0,.46,0]
 if(name==='smear')return [1,0,.56,0]
 if(name==='scatter')return detail
 if(name==='tex_dough')return body
 switch(key){
  case 'Board': case 'RestKnead': case 'RestRise': case 'RestServe':
   return name==='63311e' ? [0,1,1,0] : base
  case 'Worktop': case 'Side':
   return name==='brass'||name==='cf9851-joinery'?body:[0,0,0,0]
  case 'Sink':
   if(name==='basin')return base
   if(name==='brass'||name==='8c532a'||name==='steel')return body
   return name==='milk'?seam:[0,0,0,0]
  case 'Plate': case 'Bowl': return base
  case 'Pot':return name==='loop'?[0,1,1,0]:name==='iron'?[0,1,0,1]:base
  case 'PotLid': return name==='brass' ? seam : body
  case 'Bread': case 'Remainder':
   if(!name.startsWith('tex_'))return base // crumbs sit on the board
   return body
  case 'Butter':
   return name==='dish' ? base : name==='block' ? body : seam
  case 'Tea':
   return name==='milk' ? base : name==='inner'||name==='oxblood' ? body : name==='loop' ? [1,0,0,1] : seam
  case 'Pin': return name==='a95d2c' ? seam : body
  case 'Tartine':
   // The toast (R) and plate (G) are exclusive. Both bits together
   // identify mint, including the raised veins, without another target.
   if(['fresh','tip','rib','calyx','calyxTip'].includes(name))return [1,1,0,0]
   if(name==='powder')return [1,0,.48,.32]
   if(name==='tex_country'||name==='paste'||spreads.includes(name))return body
   if(freshCuts.includes(name))return detail
   if(name==='figSkin')return detail
   if(name==='tex_honeyfig'||name==='pith')return [1,0,0,1]
   if(['nut','kernel','crumbGold','shell'].includes(name))return body
   return [0,0,0,0]
  case 'Spreader': case 'KnifeSlice': case 'KnifeKnead': case 'BreadKnife': case 'KnifeServe':
   if(name==='brass')return detail
   if(name==='b6ad92')return [1,0,0,1]
   if(name==='743823'||name==='b36b35')return seam
   return body
  default:return [0,0,0,0]
 }
}

// Measure where the coverage crosses the stroke normal at subpixel precision.
// All silhouettes, glass included, use this same fit. The three transects keep
// shallow slopes stable without softening the colour image or the inner detail.
export const penFit = `
 uniform sampler2D shapes;
 // Over bread or plate, R+G is one plus the visible mint coverage.
 // Summing before the fit keeps one continuous edge over the crust.
 float mintCoverage(vec4 mask){return max(0.,mask.r+mask.g-1.);}
 float traceEdge(sampler2D field,vec4 channel,vec2 inward,out vec2 normal){
   vec2 axis=abs(inward.x)>=abs(inward.y)?vec2(1.,0.):vec2(0.,1.);
   vec2 side=axis.yx;
   float floorValue=max(0.,channel.r+channel.g-1.);
   vec3 area=vec3(-4.5);
   for(int j=-4;j<=4;j++){
     vec2 at=p+float(j)*axis*d;
     vec2 t=1.375*side*d;
     vec3 taps=vec3(dot(texture2D(field,at-t),channel),dot(texture2D(field,at),channel),dot(texture2D(field,at+t),channel));
     area+=max(taps-floorValue,0.);
   }
   float slope=clamp((area.z-area.x)/2.75,-1.,1.);
   normal=normalize(axis*sign(dot(inward,axis))+side*slope);
   return dot(area,vec3(.29,.42,.29))*abs(dot(normal,axis));
 }
`

export const sliceStrokes = `
// The fourth vessel component is free on opaque objects. It holds a constant
// label for every primitive of one cut. Estimate coverage between the two
// *visible* cuts only, so changing the camera cannot merge two far neighbours.
float cutAt(vec2 uv){return texture2D(vessels,uv).a;}
float cutStep(vec2 dir, out vec2 pair){
  pair=vec2(cutAt(p-dir),cutAt(p+dir));
  if(min(pair.x,pair.y)<.06 || max(pair.x,pair.y)>.80)return 0.;
  return abs(pair.x-pair.y);
}
vec3 contactLine(vec3 base,float scale,float blur){
  float id=cutAt(p);
  if(id<.06||id>.80)return base;
  vec2 x=vec2(d.x,0.),y=vec2(0.,d.y),lr,bt;
  float a=cutStep(2.65*x,lr),b=cutStep(2.65*y,bt);
  if(max(a,b)<.078)return base;
  // Across steep lines use the scan with the larger projected transition.
  // Unlike the general object stroke, the lit side is determined by depth,
  // never by which number a slice happened to be given.
  float gx=abs(cutAt(p+x)-cutAt(p-x)),gy=abs(cutAt(p+y)-cutAt(p-y));
  bool alongX=a>=.078 && (b<.078 || gx+.12*a>=gy+.12*b);
  vec2 axis=alongX?x:y, tangent=alongX?y:x;
  vec2 labels=alongX?lr:bt;
  float jump=labels.y-labels.x;
  // Reject mixed background samples at the outer silhouette.
  vec2 discrete=round((labels-.1)*7.);
  if(any(greaterThan(abs(labels-(.1+discrete/7.)),vec2(.011))) ||
     min(discrete.x,discrete.y)<0.||max(discrete.x,discrete.y)>4.)return base;
  vec3 area=vec3(-2.5);
  for(int k=-2;k<=2;k++){
    vec2 uv=p+float(k)*axis;
    vec3 c=vec3(cutAt(uv-tangent),cutAt(uv),cutAt(uv+tangent));
    area+=clamp((c-labels.x)/jump,0.,1.);
  }
  float slope=clamp((area.z-area.x)*.5,-1.,1.);
  vec2 normal=normalize(axis/d+slope*tangent/d);
  float sd=dot(area,vec3(.21,.58,.21))*inversesqrt(1.+slope*slope);
  vec2 path=p-normal*d*sd;
  vec2 off=normal*d*1.8;
  float left=dep(path-off),right=dep(path+off);
  if(left<right)normal=-normal;
  float zz=min(left,right),mm=pixel*mix(1.,zz/focus,persp);
  vec3 pt=(inv*vec4((path-.5)/d*mm,-zz,1.)).xyz;
  vec2 motion=penMotion(pt,mm);
  float lit=texture2D(form,path+normal*d*1.75).z;
  float shade=.56*clamp(.5+.55*dot(normal,normalize(ray.xy)),0.,1.)
              +.44*(1.-smoothstep(.05,.48,lit));
  float touch=1.-smoothstep(.002,.016,abs(left-right));
  float nib=scale*clamp(.74+.45*shade+.18*motion.x+.14*touch,.63,1.41);
  float coverage=1.-smoothstep(nib-.70,nib+.70,abs(sd)+.08*motion.y);
  vec3 colour=mix(vec3(.32,.138,.057),vec3(.158,.066,.033),shade);
  float strength=coverage*(.81+.15*shade+.04*motion.x)*(1.-blur);
  vec3 tone=mix(sqrt(max(base,vec3(0.))),colour,strength);
  return tone*tone;
}
`

export const objectStroke = `
 // R and G describe the object and the dish or board underneath it. B and
 // A divide the visible surface into broad structures and small details.
 vec4 dx=texture2D(shapes,p+3.*x)-texture2D(shapes,p-3.*x);
 vec4 dy=texture2D(shapes,p+3.*y)-texture2D(shapes,p-3.*y);
 // Prefer the nearest crossing when, for example, crumb and crust both
 // meet the plate within the width of the sampling window.
 vec4 east=texture2D(shapes,p+1.35*x),west=texture2D(shapes,p-1.35*x);
 vec4 north=texture2D(shapes,p+1.35*y),south=texture2D(shapes,p-1.35*y);
 vec4 mx=east-west,my=north-south;
 vec4 strength=(.3*(dx*dx+dy*dy)+.7*(mx*mx+my*my))*vec4(1.12,1.,.81,.705);
 float peak=max(max(strength.r,strength.g),max(strength.b,strength.a));
 if(peak>.012){
   vec4 channel=peak==strength.r?vec4(1,0,0,0):
                peak==strength.g?vec4(0,1,0,0):
                peak==strength.b?vec4(0,0,1,0):vec4(0,0,0,1);
   vec2 inward=vec2(dot(dx+.65*mx,channel),dot(dy+.65*my,channel));
   vec2 leafEdge=vec2(mintCoverage(east)-mintCoverage(west),mintCoverage(north)-mintCoverage(south));
   // The fig in front keeps its own contour where it hides a leaf.
   bool mint=dot(leafEdge,leafEdge)>.025 && mx.a*mx.a+my.a*my.a<.25;
   if(mint){
     channel=vec4(1.,1.,0.,0.);
     inward=leafEdge;
   }
   vec2 normal;
   float sd=traceEdge(shapes,channel,inward,normal);
   // Anchor pressure and focus on the solid side, never on the distant
   // background or the table glimpsed through a handle.
   vec2 point=p+normal*d*clamp(1.7-sd,0.,4.6);
   float zz=dep(point);
   float mm=pixel*mix(1.,zz/focus,persp);
   vec3 strokePoint=(inv*vec4((point-.5)/d*mm,-zz,1.)).xyz;
   vec2 path=p-normal*d*sd;
   vec2 across=normal*d;
   vec2 tangent=vec2(-normal.y,normal.x)*d;
   // Look both ways along this contour. A straight segment keeps the
   // same two materials on its flanks. A turn crosses its own coverage,
   // a T joint changes the supporting material on just one side.
   float reach=min(1.46,scale);
   vec2 run=tangent*reach*6.5, flank=across*reach*1.95;
   vec4 il=texture2D(shapes,path+flank-run),ir=texture2D(shapes,path+flank+run);
   vec4 ol=texture2D(shapes,path-flank-run),orr=texture2D(shapes,path-flank+run);
   float bend=max(2.-dot(il+ir,channel),dot(ol+orr,channel));
   vec4 crossChange=max(abs(il-ir),abs(ol-orr))*(1.-channel);
   float junction=max(max(crossChange.r,crossChange.g),max(crossChange.b,crossChange.a));
   // Pull the extra weight into a point, rather than drawing a round
   // dot of constant radius on every corner.
   vec2 shortRun=.52*run;
   vec4 left=texture2D(shapes,path+flank*.55-shortRun)-texture2D(shapes,path-flank*.55-shortRun);
   vec4 right=texture2D(shapes,path+flank*.55+shortRun)-texture2D(shapes,path-flank*.55+shortRun);
   float stop=.42*smoothstep(.18,1.57,bend)+.58*(1.-smoothstep(.24,1.64,dot(left+right,channel)));
   stop=max(stop,junction*(.31+.69*clamp(length(left-right),0.,1.)));
   // Read the real shadow mask just inside the shape as well as the sun
   // direction in this camera. A table shadow is not itself a contour.
   vec2 inside=path+2.6*reach*across;
   float sun=.5*texture2D(form,inside).z+.25*(texture2D(form,inside-shortRun).z+texture2D(form,inside+shortRun).z);
   float away=clamp(.5+.52*dot(normal,normalize(ray.xy)),0.,1.);
   float shade=.63*away+.37*(1.-smoothstep(.04,.52,sun));
   float depthGap=abs(dep(path-2.5*reach*across)-zz);
   float contact=(1.-smoothstep(.002+3.*mm,.018+6.*mm,depthGap))*smoothstep(.23,.91,away);
   float close=1.-smoothstep(.00065,.0028,mm);
   vec2 motion=penMotion(strokePoint,mm);
   float lift=liftNib(motion.x,1.-shade)*(1.-stop);
   float size=dot(channel,vec4(1.,1.,.81,.7))*(.72+.28*close);
   float pressure=clamp(.68+.26*shade+.21*motion.x-.24*lift+.28*stop+.08*contact, .37,.99);
   float halfWidth=clamp(.585+.63*shade+.51*motion.x-.22*lift+.15*contact,.38,1.58);
   float accent=stop*(.62+.19*motion.x);
   if(mint){
     // Tiny teeth in the blade aren't structural corners. Follow the
     // window light and brush flex, with no extra stop at the toast seam.
     size=.93+.07*close;
     halfWidth=.87+.31*shade+.11*motion.x;
     pressure=.86+.11*shade+.035*motion.x;
     accent=0.;
   }
   float breadth=scale*size*(halfWidth+accent);
   // Bias the point of the nib toward the solid. Never thicken both
   // sides equally into the negative space around a handle.
   float tip=sd-scale*size*(.31*motion.y+.57*accent);
   float band=1.-smoothstep(breadth-.735,breadth+.735,abs(tip));
   float sharp=1.-persp*defocus(zz-focus);
   float amount=band*pressure*sharp*(.68+.32*close)*smoothstep(.025,.52,peak);
   vec3 inkColour=mix(vec3(.362,.183,.107),vec3(.174,.083,.051),min(1.,shade+.52*stop));
   if(mint){
     // Warm olive ink stays distinct against both pistachio and crumb.
     // Ease the distance fade so the lit edge survives at table scale.
     inkColour=mix(vec3(.237,.166,.075),vec3(.15,.088,.037),shade);
     amount=band*pressure*sharp*(.88+.12*close)*smoothstep(.025,.40,peak);
   }
   vec3 tone=mix(sqrt(max(col,vec3(0.))),inkColour,amount);
   col=tone*tone;
 }
`

// Internal contours follow the model in millimetres. Keep one path through
// the centre of a rounded transition, with the far side fading into the
// silhouette. This avoids drawing the two edges of every bevel.
const accents = {
 basin: `
   // Inner roll, outer apron and floor of the ceramic basin (kitchen.py).
   vec2 uv=mm.xy+vec2(939.,47.);
   vec2 c=abs(uv)-vec2(252.,242.);
   float inner=length(max(c,0.))+min(max(c.x,c.y),0.)-43.;
   line=.88*nib(inner,width)*smoothstep(-4.,6.,mm.z);
   line=max(line,.77*nib(mm.z-2.7,width)*nearSide*step(12.,inner));
   line=max(line,.46*nib(mm.z+125.,width*.82)*nearSide*step(inner,-4.));
 `,
 board: `
   // Signed distance to the rounded plank in props.py. The grip joins the
   // left side, so lift the pen across that junction.
   bool stored=pos.x>.6;
   float angle=stored?.053:.07;
   vec2 q=mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*
          (mm.xy-(stored?vec2(944.,-195.):vec2(0.,-102.)));
   vec2 corner=abs(q)-vec2(179.,115.);
   float border=length(max(corner,0.))+min(max(corner.x,corner.y),0.)-27.;
   float gap=q.x<0.?smoothstep(45.,61.,abs(q.y)):1.;
   float turn=smoothstep(-13.,8.,min(corner.x,corner.y));
   float grip=q.x<0.?1.-smoothstep(3.,21.,abs(abs(q.y)-59.)):0.;
   float hook=max(turn,grip);
   line=(.82+.23*hook)*nib(border+22.-mm.z,width*(1.+.65*hook))*gap*nearSide;
 `,
 roller: `
   vec3 axis=vec3(cos(.846),0.,sin(.846));
   float along=dot(pos-vec3(.244,.93,-.052),axis)*1000.;
   float cap=dot(axis,V)*sign(along);
   line=.94*nib(abs(along)-123.5,width)*smoothstep(.025,.28,cap);
   // Maple fibres lift off each turned shoulder, following the cylinder.
   vec3 rel=pos-vec3(.244,.93,-.052);
   float flank=dot(rel,vec3(axis.z,0.,-axis.x));
   float arc=30.*atan(rel.y,-flank);
   float end=113.-abs(along);
   float mark=trailingNib(end,arc-20.+.047*end,along<0.?43.:28.,.84);
   float split=trailingNib(end,arc-18.+.062*end,along<0.?17.:11.,.65);
   float highCut=trailingNib(end,arc-52.-.044*end,along<0.?16.:37.,.65);
   line=max(line,max(mark,max(split,highCut))*.71);
 `,
 grip: `
   // Knives rest either on the maple counter or on the 22 mm board.
   float height=mm.z-(mm.z>22.?22.2:0.);
   line=.95*nib(height-14.46,width)*nearSide;
 `,
 cup: `
   float r=1000.*length((toObject*vec4(pos,1.)).xz);
   line=.93*nib(r-44.83,width)*smoothstep(60.,62.,mm.z);
   line=max(line,.72*nib(mm.z-10.2,width)*nearSide);
 `,
 saucer: `
   float r=1000.*length((toObject*vec4(pos,1.)).xz);
   line=max(.74*nib(r-76.8,width),.54*nib(r-44.5,width*.82))*smoothstep(.12,.75,N.y);
 `,
 crock: `
   float r=length(mm.xy-vec2(0.,-102.));
   // Outer roll of the glaze and its foot, clear of the wheat transfer.
   line=.91*nib(mm.z-94.2,width)*smoothstep(132.,137.,r)*nearSide;
   line=max(line,.73*nib(mm.z-7.45,width)*nearSide);
   // The painted bands pass slightly below the mesh between facets.
   // Carry the colour across those gaps, without outlining the bands.
   float trim=nearSide*smoothstep(130.,133.,r)*focusInk;
   float gilt=max(nib(mm.z-77.,width*.85),nib(mm.z-86.,width*1.22));
   col=etch(col,vec3(.63,.39,.145),gilt*trim*.69);
   line=max(line,.54*nib(mm.z-81.,width*.78)*trim);
 `,
 bowlLip: `
   float r=length(mm.xy-vec2(0.,-102.));
   line=.85*nib(r-130.55,width)*smoothstep(97.,99.,mm.z);
 `,
 loaf: `
   // A broken, softer line at the turn from the knife plane to the crust.
   // The atlas has a break here so no derivatives cross onto the heel.
   float row=vMapUv.y*768.;
   float dry=smoothstep(-.69,.57,drift+.42-.85*light);
   line=.52*nib(row-49.,width*.81)*smoothstep(.1,.66,facing)*dry;
 `,

}
export function structure(key,name){
 switch(name){
  case 'basin':return 'basin'
  case 'tex_walnut':return 'board'
  case 'cf8042':return 'roller'
  case '743823':case 'b36b35':return 'grip'
  case 'oxblood':return 'cup'
  case 'milk':return key==='Tea'?'saucer':null
  case '948241':return 'crock'
  case 'fff2cc':return key==='Bowl'?'bowlLip':null
  case 'tex_country':return 'loaf'
 }
}
export function crease(profile){
 if(!profile)return ''
 return `{
   vec3 mm=vec3(pos.x,-pos.z,pos.y-.9)*1000.;
   float px=min(length(dFdx(pos)),length(dFdy(pos)));
   float focusInk=1.-smoothstep(.0011,.00275,px);
   vec2 motion=penMotion(pos,px);
   float drift=motion.x;
   float sun=smoothstep(.015,.57,k);
   float lift=liftNib(drift,sun);
   float width=clamp(sheetScale,.74,1.75)*max(.22,.82-.36*sun+.32*drift-.25*lift);
   float nearSide=smoothstep(.028,.31,dot(V.xz,N.xz));
   float line=0.;
   ${accents[profile]}
   col=etch(col,vec3(.048,.012,.0045),line*(.948-.265*sun+.195*drift-.31*lift)*focusInk);
 }`
}
