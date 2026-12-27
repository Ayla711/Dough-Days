// Pigment is registered in millimetres in the kitchen, including when
// OrbitControls moves the eye. Suppress fine grain before it can shimmer.
export const surfaceTools = `
#if defined(CAST) || defined(RAW)
 float saltGrain(vec3 cell){
   cell=fract(cell*vec3(.1097,.1061,.0973));
   cell+=dot(cell,cell.yzx+27.13);
   return fract((cell.x+cell.y)*cell.z);
 }
 float bloom(vec3 p){
   vec3 i=floor(p),f=fract(p);
   f=f*f*(3.-2.*f);
   vec3 x=vec3(1,0,0),y=x.zxy,z=x.yzx;
   return mix(mix(mix(saltGrain(i),saltGrain(i+x),f.x),
                  mix(saltGrain(i+y),saltGrain(i+x+y),f.x),f.y),
              mix(mix(saltGrain(i+z),saltGrain(i+x+z),f.x),
                  mix(saltGrain(i+y+z),saltGrain(i+x+y+z),f.x),f.y),f.z);
 }
 float stripe(float offset,float span,float feather){
   return 1.-smoothstep(span-feather,span+feather,abs(offset));
 }
#endif
#ifdef CAST
 uniform float coveredPot;
#endif
#ifdef RAW
 varying vec2 tuck;
#endif
`

export const rawDough = `
#ifdef RAW
 {
   vec3 q=1000.*(pos-vec3(0.,.9,.102));
   float stepMM=1000.*min(length(dFdx(pos)),length(dFdy(pos)));
   float dust=bloom(q*.59)-.5;
   float specks=(bloom(q*1.86)-.5)*(1.-smoothstep(.35,1.16,stepMM));
   float cloud=bloom(q*.056)*.59+bloom(q*.14)*.31+.10*bloom(q*.38);
   float pinch=tuck.x,stretch=tuck.y;
   // The outer skin scatters light. Keep a soft roll into the underside,
   // a narrow half tone and one broad, matte surface facing the window.
   float noise=.1*(cloud-.5)+.037*dust+.033*specks;
   float wrap=smoothstep(-.56,.48,ndl+.8*noise);
   float beam=smoothstep(.02,.27,k+noise*.5);
   float flank=smoothstep(-.45,.79,N.y);
   float facingSun=smoothstep(.44,.71,k+noise);
   vec3 milk=mix(vec3(.458,.299,.212),vec3(.74,.624,.506),flank);
   milk+=vec3(.083,.065,.032)*wrap;
   milk=mix(milk,vec3(.93,.813,.677),beam*.87);
   milk=mix(milk,vec3(1.039,.997,.891),facingSun*.9);
   // Warm reflected maple at the foot. The bowl shields the proof line.
   #ifdef PROOF
     float foot=1.-smoothstep(86.,110.,q.y);
     float flour=.47;
   #else
     float foot=1.-smoothstep(1.,20.,q.y);
     float flour=.72;
   #endif
   milk*=1.-vec3(.175,.253,.294)*foot;
   vec3 flourTint=vec3(1.,.966,.87);
   float patches=smoothstep(.57,.805,cloud+.20*dust+.28*specks-.24*pinch+.039*stretch);
   vec3 doughColour=diffuseColor.rgb;
   doughColour=mix(doughColour,flourTint,flour*patches);
   col=doughColour*milk*(1.+noise+.072*stretch);
   col*=1.-vec3(.195,.263,.329)*pinch;
   // Short, high-value crumbs of reflected light across the stretched
   // surface. No continuous polished highlight on bread dough.
   float sheen=smoothstep(.94,1.,spec)*smoothstep(.41,.69,cloud+noise+.22*dust);
   col+=vec3(.065,.078,.082)*sheen*beam;
   col+=vec3(.045,.061,.076)*smoothstep(.74,.93,cloud+.22*dust+.32*specks);
   edge=.46;
 }
#endif
`

// The hob is to the left of the beam. It sees a broad reflection from
// the same window even when the direct sun is occluded by the return.
export const casserole = `
#ifdef CAST
 {
   vec3 p=1000.*(pos-vec3(-1.824,.945,-.147));
   float h=p.y,r=length(p.xz);
   float px=1000.*min(length(dFdx(pos)),length(dFdy(pos)));
   vec3 windowDir=normalize(vec3(.59,1.57,-.355)-pos);
   vec3 sky=normalize(.49*ray+.51*windowDir);
   float sideLight=dot(N,sky);
   float upLight=smoothstep(-.26,.88,N.y);
   vec2 radial=p.xz/max(r,.01);
   vec2 viewer=V.xz/max(length(V.xz),.001);
   float lateral=dot(radial,vec2(viewer.y,-viewer.x));
   vec3 mirror=reflect(-V,N);
   float shine=dot(mirror,sky);
   float grain=(bloom(p*1.16)-.5)*(1.-smoothstep(.55,1.38,px));
   float fleck=bloom(p*.41)-.5;
   float wash=bloom(p*.043)-.5;
   float drag=penMotion(pos,px*.001).x;
   float ripple=.004*drag+.0025*grain;
   float lightBand=smoothstep(-.04,.025,sideLight+wash*.051);
   vec3 glazeTone=mix(vec3(.446,.354,.319),vec3(.744,.635,.515),upLight);
   glazeTone+=vec3(.104,.112,.119)*lightBand+vec3(.111,.111,.085)*smoothstep(.38,.54,sideLight);
   glazeTone+=vec3(.121,.092,.055)*k;
   vec3 chalk=vec3(1.055,.987,.816);
   float glint=0.;
   #ifdef CAST_BRASS
     // Polished knob. Reflected dark kitchen at the waist, pale sky on
     // the crown and small slivers of brass at the two rolled shoulders.
     float horizon=mirror.y+.085*mirror.z+.064*wash;
     vec3 metal=mix(vec3(.174,.06,.013),vec3(.69,.306,.048),upLight);
     metal+=vec3(.175,.116,.042)*smoothstep(-.15,.34,sideLight);
     metal*=1.-.63*stripe(horizon+.27,.24,.06);
     metal=mix(metal,vec3(.96,.566,.131),.65*smoothstep(.11,.23,horizon));
     float flash=stripe(lateral-.53+.052*N.y,.109,.026)+.57*stripe(lateral+.75,.045,.018);
     float topSpot=stripe(dot(p.xz,vec2(.82,-.573))+.5,4.8,.92)*smoothstep(.88,.97,N.y);
     metal=mix(metal,vec3(1.,.82,.39),min(.85,flash*.69+topSpot*.54));
     metal*=.53+.47*smoothstep(149.,163.,h);
     col=metal*(1.+.089*grain+.07*wash);
     glint=max(smoothstep(.81,.9,shine),stripe(h-175.8,.51,.29)*(.43+.49*lightBand));
     col=etch(col,vec3(.09,.021,.007),nib(h-151.2,.83)*.9);
   #elif defined(CAST_IRON)
     // Exposed fine cast iron. Its granular edge stays dark under the lid.
     col=mix(vec3(.026,.017,.015),vec3(.102,.086,.079),upLight*(1.-.83*coveredPot));
     col*=1.+.52*grain+.29*fleck+.33*sideLight;
     glint=.38*stripe(h-109.4,.26,.26)*smoothstep(.25,.71,sideLight)*(1.-coveredPot);
   #elif defined(CAST_INNER)
     float highWall=smoothstep(109.,126.,r);
     float shade=smoothstep(42.,137.,length(p.xz-vec2(42.,-6.)));
     col=mix(vec3(.875,.72,.515),vec3(.52,.37,.243),shade);
     col=mix(col,glazeTone*vec3(.90,.825,.66),highWall);
     col*=1.-.32*stripe(r-119.,7.,6.)*(1.-smoothstep(15.,28.,h));
     col*=1.-.27*smoothstep(93.,105.,h);
     glint=.62*smoothstep(.89,.945,shine);
   #elif defined(CAST_LID)
     // Each relief has its own shadow edge. Break the reflected arc as
     // it turns from the bright wall to the room.
     float bead=r-(r<106.?98.:r<122.?114.:130.);
     float away=dot(radial,sky.xz);
     float face=smoothstep(-.67,.22,away);
     float rolled=stripe(bead,4.15,1.0);
     float band=stripe(bead+2.76-.32*drag,.72,.45)*rolled;
     float arc=stripe(bead-1.31,.82,.46)*smoothstep(.02,.53,away+.15*drag);
     float well=stripe(r-138.2,1.76,.91);
     float broad=smoothstep(-42.,75.,p.x-.27*p.z+wash*4.);
     col=mix(vec3(.655,.525,.416),vec3(.89,.776,.636),broad);
     col=mix(col,glazeTone,.46+.46*rolled);
     col*=1.-(.062+.089*(1.-face))*band-.135*stripe(h-111.7,1.4,1.05);
     float capShade=1.-smoothstep(19.5,28.,length(p.xz+14.*sky.xz));
     col*=1.-vec3(.21,.27,.34)*capShade;
     col*=1.-.32*(1.-smoothstep(18.,24.,r));
     glint=max(arc,.84*well*smoothstep(.62,.85,away+drag*.24));
     glint=max(glint,.87*smoothstep(.865,.943,shine));
     float lip=stripe(h-117.9,.82,.49)*smoothstep(-.12,.38,away-.09*drag);
     glint=max(glint,lip*.88);
     col=etch(col,vec3(.071,.036,.019),nib(bead+3.47,.67-.27*face+.23*drag)*(.72-.34*face));
     col=etch(col,vec3(.05,.022,.009),nib(r-21.7,.84)*.89);
   #elif defined(CAST_EAR)
     float root=1.-smoothstep(135.,149.,r);
     col=glazeTone*(1.-.33*root);
     glint=.76*smoothstep(.62,.71,shine);
     glint=max(glint,.82*stripe(N.y-.91,.048,.04)*lightBand);
   #else
     // A broken, curved window strip down the wall. The view moves the
     // reflection while the cast texture stays locked to the surface.
     float exposed=dot(radial,sky.xz);
     float cool=smoothstep(-.57,.15,exposed);
     float under=1.-smoothstep(5.,29.,h);
     float skirt=1.-smoothstep(3.,19.,h);
     float neck=smoothstep(86.,100.,h)*coveredPot;
     float glazeLobe=smoothstep(-.34,.12,exposed+.052*wash);
     col=mix(vec3(.497,.402,.375),vec3(.785,.701,.563),cool);
     col+=vec3(.066,.063,.052)*glazeLobe;
     col=mix(col,glazeTone,.31);
     col*=1.-.162*under-.32*skirt-.145*neck;
     col*=1.-.18*stripe(h-96.1,1.54,1.31);
     float lean=(h-62.)/55.;
     float x=lateral+.031*lean+.066*under+ripple;
     float tall=smoothstep(22.,42.,h)*(1.-smoothstep(86.,95.,h));
     float pane=stripe(x-.837,.079,.012)*tall;
     float strip=stripe(x-.737,.016,.006)*tall;
     float edgeLight=stripe(x+.959,.014,.009)*stripe(h-60.,31.,5.);
     float bounce=.056*stripe(lateral+.78,.134,.033)*smoothstep(8.,57.,h);
     col+=vec3(.95,.92,.79)*(bounce+.124*pane+.14*strip);
     glint=max(.70*edgeLight,.81*stripe(x-.888,.013,.005)*stripe(h-72.,18.,2.));
     glint=max(glint,stripe(x-.874,.016,.007)*stripe(h-46.,3.,1.));
     glint=max(glint,.64*stripe(h-100.9,.54,.51)*smoothstep(.15,.59,exposed+.19*drag));
     col=etch(col,vec3(.063,.026,.011),nib(h-95.6,.73+.19*drag)*(.70-.25*cool));
   #endif
   // Small fired specks and restrained paper grain under the glaze.
   col*=1.+.069*grain+.037*fleck+.041*wash;
   col*=1.-.27*smoothstep(.346,.482,grain+.2*fleck);
   col=mix(col,chalk,clamp(glint,0.,.98));
   edge=.69;
 }
#endif
`
