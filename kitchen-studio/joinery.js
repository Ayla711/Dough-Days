// The room uses bevelled solids from kitchen.py. Store each piece's axes
// before batching the materials, so two neighbouring drawers stay distinct.
// Values are the bevel radius (mm) and the relative weight of the pen.
const profiles = {
 'Butcher block':[6,1.1], Carcase:[6,.8], 'Drawer front':[6,.97],
 'Inset panel':[3,.77], Pull:[3,1.05], 'Window seat':[6,1],
 'Sill bead':[6,.89], Frame:[3,.88], Mullion:[4,.98], Sash:[5,.95],
 Return:[3,.75], Glaze:[3,.55], 'Oak shelf':[4,.99], Brace:[5,.85],
 Case:[6,.87], Stove:[14,.96], 'Iron range':[14,.87],
 'Oven door':[14,.97], 'Oven glass':[10,.92], Rail:[11,.95]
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
  vec3 px=abs(path)/slope;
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
  float drag=.54*sin(dot(pos,vec3(43.,69.,56.)))+.3*sin(dot(pos,vec3(137.,-58.,105.)))+
             .16*cos(dot(pos,vec3(-273.,257.,304.)));
  vec3 shadow=clamp(.63-.33*(illumination+illumination.yzx),.0,1.);
  vec3 w=clamp(sheetScale,.74,1.75)*level*(.686+.489*shadow+.157*drag)*(.71+.29*detail);
  // The silhouette has coverage on the inside only.
  w*=1.+.39*(1.-smoothstep(vec3(-.16),vec3(.07),seen));
  #ifdef COUNTER
    // A little more weight on the shadowed underside of the overhang.
    w.y*=1.+.25*step(.0,side.z)*step(side.y,-.5);
  #endif
  vec3 pen=(1.-smoothstep(w-.64,w+.64,px))*live;
  pen*=clamp(.77+.185*shadow+.087*drag-.06*light,.0,.98);
  float mark=max(pen.x,max(pen.y,pen.z));
  #ifdef COUNTER
    // At the back the tiles sit over the rounded profile. Let a single
    // contact mark show where the wood enters the backsplash.
    float back=1.-smoothstep(.10,1.92,abs(pos.z+.3916)*1000.*max(.16,V.y)/slope);
    mark=max(mark,back*(.83+.14*drag)*smoothstep(.892,.899,pos.y));
  #endif
  // Ease the pressure on small profiles, especially distant tile joints.
  float opacity=(.59+.41*detail)*(.15+.85*clear)*min(1.,level+.14);
  vec3 pigment=min(col*vec3(.27,.225,.21),vec3(.053,.015,.006));
  col=etch(col,pigment,mark*opacity);
  edge=1./255.;
 }
#endif
`
