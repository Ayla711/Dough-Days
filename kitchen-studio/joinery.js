// The room uses bevelled solids from kitchen.py. Store each piece's axes
// before batching the materials, so two neighbouring drawers stay distinct.
// Values are the bevel radius (mm) and the relative weight of the pen.
const profiles = {
 'Butcher block':[6,1.1], Carcase:[6,.8], 'Drawer front':[6,.97],
 'Inset panel':[3,.77], Pull:[3,1.05], 'Window seat':[6,1],
 'Sill bead':[6,.89], Frame:[3,.88], Mullion:[4,.98], Sash:[5,.95],
 Return:[3,.75], Glaze:[3,.55], 'Oak shelf':[4,.99], Brace:[5,.85],
 Plinth:[3,.75], Stile:[2.5,.84], 'Rail end':[2.5,.84], 'Door field':[3,.67],
 'Apron support':[4,.95], 'Side stile':[1.8,.78], 'Side rail':[1.8,.78], Stove:[14,.96], 'Iron range':[14,.87],
 'Oven door':[14,.97], 'Oven glass':[7,.92], 'Oven surround':[7,.93], 'Control panel':[12,.89], Rail:[11,.95]
}

export function prepareEdges(T,geo,node){
 const name=(node.userData.name||node.name).replace(/\.\d+$/,'').replaceAll('_',' ')
 const profile=profiles[name]
 if(!profile)return false
 geo.computeBoundingBox()
 const half=geo.boundingBox.getSize(new T.Vector3()).multiplyScalar(500)
 const center=geo.boundingBox.getCenter(new T.Vector3())
 const p=geo.getAttribute('position')
 const local=new Float32Array(p.count*4),size=new Float32Array(p.count*4)
 for(let i=0;i<p.count;i++){
  const j=4*i
  local[j]=(p.getX(i)-center.x)*1000
  local[j+1]=(p.getY(i)-center.y)*1000
  local[j+2]=(p.getZ(i)-center.z)*1000
  local[j+3]=profile[0]
  size[j]=half.x;size[j+1]=half.y;size[j+2]=half.z;size[j+3]=profile[1]
 }
 geo.setAttribute('localEdge',new T.BufferAttribute(local,4))
 geo.setAttribute('edgeSize',new T.BufferAttribute(size,4))
 return true
}

export const focusFalloff=`
 float defocus(float behind){return smoothstep(.13,.61,behind);}
`

// A long rail needs independent pressure on its two sides. Sample irregular
// strokes along the board, never across its thickness or in screen space.
export const timberMotion=`
 #ifdef JOINERY
 vec3 timberWeight(vec3 stations){
   vec3 i=floor(stations),t=fract(stations);
   vec3 a=fract(sin(i)*893.43);
   vec3 b=fract(sin(i+1.)*893.43);
   return 2.*mix(a,b,t*t*(3.-2.*t))-1.;
 }
 #endif
`

export const joinery=`
#ifdef JOINERY
 {
  vec3 side=sign(corner.xyz);
  vec3 delta=extent.xyz-abs(corner.xyz);
  float radius=corner.w;
  float level=extent.w;
  vec3 view=V*side;
  vec3 illumination=ray*side;
  // XY, YZ, ZX. At a visible turn, project the midpoint of the bevel.
  // At the outside silhouette, project the tangent of its rounded profile.
  // This puts a single stroke on the edge, regardless of tessellation.
  vec3 a=view, b=view.yzx;
  vec3 norm=max(vec3(.0001),sqrt(a*a+b*b));
  vec3 mid=(delta-radius*.292893)*b-(delta.yzx-radius*.292893)*a;
  vec3 outer=(delta-radius)*abs(b)+(delta.yzx-radius)*abs(a)+radius*norm;
  vec3 seen=min(a,b);
  // As the eye passes a grazing angle the two paths coincide gradually.
  vec3 tangent=mix(vec3(-1.),vec3(1.),step(a,b))*outer;
  vec3 path=mix(tangent,mid,smoothstep(vec3(0.),vec3(.18),seen))/norm;
  // The path is already a view-plane distance. Its derivative is undefined
  // where the nearest side changes at the middle of a panel. Use the camera
  // footprint at this depth so those changes can never leave a false seam.
  float footprint=pixelSize*1000.*(isOrthographic?1.:vViewPosition.z/focus);
  float slope=max(.0001,footprint);
  vec3 limit=max(delta,delta.yzx);
  vec3 live=step(limit,delta.zxy+1.25*slope)*smoothstep(vec3(.03),vec3(.22),max(a,b));
  live*=1.-smoothstep(vec3(radius+2.*slope),vec3(radius+5.*slope),limit);
  // The two maple slabs already share one registered join at x = 600 mm.
  #ifdef COUNTER
    live.xz*=smoothstep(.002,.008,abs(pos.x-.600));
  #endif
  #ifdef GLAZE_TILE
    // One mark per joint, on the right and lower sides of each tile.
    live.x=0.;
    live.y*=step(.0,-side.y);
    live.z*=step(.0,side.x);
  #endif
  float detail=1.-smoothstep(1.18,4.1,footprint);
  float clear=1.-(isOrthographic?0.:defocus(vViewPosition.z-focus));
  // For each pair of faces, the third axis is the length of the stroke.
  // Press at a structural stop and ease out along the timber, shorter
  // on the return stroke. Do not paint three rims across a rounded end.
  vec2 motion=penMotion(pos,pixelSize);
  float drag=motion.x;
  vec3 run=delta.zxy;
  vec3 reach=min(extent.zxy*.82,vec3(radius+12.)+5.*side.zxy);
  vec3 pinch=1.-smoothstep(vec3(0.),max(vec3(.1),reach),max(vec3(0.),run-.64*radius));
  #ifdef WINDOW_WOOD
    // The seat intersects the feet 12.5 mm ABOVE the mesh endpoints.
    // Use that plane when tapering the uprights, not their hidden ends.
    float upright=step(500.,extent.y);
    float rise=(pos.y-1.0775)*1000.;
    float seatStop=upright*(1.-smoothstep(.0,23.+side.x*8.,abs(rise)));
    pinch.z=max(pinch.z,seatStop);
  #endif
  #ifdef COUNTER
    // The back of the worktop lies under the row of tiles. Keep this
    // contact clear even where the rolled edge is hidden by the wall.
    float joint=1.-smoothstep(.0,.024,abs(pos.x-.600));
    pinch.y=max(pinch.y,joint);
  #endif
  // Use the pair of surface normals for the broad pressure, and actual
  // incident light to lift the pen within a shaft of window light.
  vec3 shade=clamp(.54-.32*(illumination+illumination.yzx),.03,1.);
  float sun=smoothstep(.025,.48,k);
  shade=.77*shade+.23*(1.-sun);
  // Vary the stroke length with the size of the timber. Opposite
  // arrises have different starting pressures but meet at the corner.
  vec3 sweep=smoothstep(vec3(135.),vec3(350.),extent.zxy);
  vec3 start=side*17.+side.yzx*39.+floor(extent.zxy+.5);
  vec3 along=corner.zxy;
  vec3 slow=timberWeight(start+along*.014);
  vec3 fast=timberWeight(start*.43+along*.052);
  vec3 pull=mix(vec3(drag),.60*slow+.21*fast+.19*drag,sweep);
  vec3 lift=(1.-smoothstep(vec3(.14),vec3(.66),shade))*
            (1.-smoothstep(vec3(-.72),vec3(-.02),pull))*(1.-pinch);
  vec3 halfWidth=max(vec3(.39),.46+.85*shade+(.35+.33*sweep)*pull-.2*lift);
  vec3 w=clamp(sheetScale,.74,1.75)*level*(halfWidth+(.69+.21*drag)*pinch)*(.71+.29*detail);
  // The silhouette has coverage on the inside only.
  w*=1.+.45*(1.-smoothstep(vec3(-.16),vec3(.07),seen));
  #ifdef COUNTER
    w.y*=1.+.18*step(.0,side.z)*step(side.y,-.5);
  #endif
  vec3 strokeDist=abs(path/slope-(.15+.09*sweep)*motion.y);
  vec3 pen=(1.-smoothstep(w-.64,w+.64,strokeDist))*live;
  pen*=clamp(.58+.38*shade+.22*pull-.29*lift+.31*pinch,.15,.99);
  float mark=max(pen.x,max(pen.y,pen.z));
  #ifdef COUNTER
    float backDist=abs(pos.z+.3916)*1000.*max(.16,V.y)/slope;
    float back=1.-smoothstep(.34+.31*drag,2.18+.76*drag+.7*joint,backDist);
    mark=max(mark,back*(.84+.19*drag+.15*joint)*smoothstep(.892,.899,pos.y));
  #endif
  #ifdef WINDOW_WOOD
    float cornerWeight=1.-smoothstep(.0,14.,min(delta.x,delta.z));
    float heel=1.-smoothstep(.0,1.86+cornerWeight+.42*drag,rise*max(.2,V.z)/slope);
    mark=max(mark,.94*heel*upright*step(.0,rise));
    // Descent of the pen at the post, with a shorter second stroke.
    float slip=delta.x-.058*rise;
    float flick=trailingNib(rise,slip-radius-1.9,24.+9.*side.x,.94);
    float second=trailingNib(rise,slip-radius-5.3,13.+3.*side.x,.56);
    mark=max(mark,max(.85*flick,.62*second)*upright*smoothstep(.62,.9,N.z));
  #endif
  // Ease the pressure on small profiles, especially distant tile joints.
  float opacity=(.59+.41*detail)*(.15+.85*clear)*min(1.,level+.14);
  vec3 pigment=min(col*vec3(.235,.19,.16),vec3(.042,.012,.004));
  col=etch(col,pigment,mark*opacity);
  edge=1./255.;
 }
#endif
`
