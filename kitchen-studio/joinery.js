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
  local.set([(p.getX(i)-center.x)*1000,(p.getY(i)-center.y)*1000,(p.getZ(i)-center.z)*1000,profile[0]],i*4)
  size.set([half.x,half.y,half.z,profile[1]],i*4)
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
  vec3 path=mix(outer,mid,step(vec3(.0),seen))/norm;
  vec3 slope=max(vec3(.0001),sqrt(dFdx(path)*dFdx(path)+dFdy(path)*dFdy(path)));
  vec3 px=abs(path)/slope;
  vec3 limit=max(delta,delta.yzx);
  vec3 live=step(limit,delta.zxy+1.25*slope)*smoothstep(vec3(.03),vec3(.22),max(a,b));
  live*=1.-smoothstep(radius+2.*slope,radius+5.*slope,limit);
  // The two maple slabs already share one registered join at x = 600 mm.
  #ifdef COUNTER
    live.xz*=smoothstep(.002,.008,abs(pos.x-.600));
  #endif
  float footprint=pixelSize*1000.*(isOrthographic?1.:vViewPosition.z/focus);
  float detail=1.-smoothstep(1.18,4.1,footprint);
  float clear=1.-(isOrthographic?0.:defocus(vViewPosition.z-focus));
  float drag=.54*sin(dot(pos,vec3(43.,69.,56.)))+.3*sin(dot(pos,vec3(137.,-58.,105.)))+
             .16*cos(dot(pos,vec3(-273.,257.,304.)));
  vec3 shadow=clamp(.63-.33*(illumination+illumination.yzx),.0,1.);
  vec3 w=clamp(sheetScale,.74,1.75)*level*(.686+.489*shadow+.157*drag)*(.71+.29*detail);
  // The silhouette has coverage on the inside only.
  w*=1.+.39*(1.-smoothstep(vec3(-.16),vec3(.07),seen));
  vec3 pen=(1.-smoothstep(w-.64,w+.64,px))*live;
  pen*=clamp(.77+.185*shadow+.087*drag-.06*light,.0,.98);
  float mark=max(pen.x,max(pen.y,pen.z));
  // Ease the pressure on small profiles, especially distant tile joints.
  float opacity=(.59+.41*detail)*(.15+.85*clear)*min(1.,level+.14);
  vec3 pigment=min(col*.20,vec3(.053,.015,.006));
  col=etch(col,pigment,mark*opacity);
  edge=1./255.;
 }
#endif
`
