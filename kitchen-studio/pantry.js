// Screen-space line width on the turned surfaces. Distances live on the
// actual vessel, so a stroke follows its ellipse even with the camera tilted.
export const pen = `
#ifdef CLEAR_WALL
float glassHash(vec2 i){
 vec3 s=fract(i.xyx*vec3(.1031,.1030,.0973));
 s+=dot(s,s.yzx+33.33);
 return fract((s.x+s.y)*s.z);
}
// Filter the smallest etched pits when the camera retreats. Sampling the
// horizontal face in millimetres keeps the pattern fixed during an orbit.
float groundNoise(vec2 mm,float pitch,float footprint){
 vec2 samplePos=mm/pitch;
 vec2 i=floor(samplePos),f=fract(samplePos);
 vec2 w=f*f*(3.-2.*f);
 float u=mix(glassHash(i),glassHash(i+vec2(1.,0.)),w.x);
 float v=mix(glassHash(i+vec2(0.,1.)),glassHash(i+vec2(1.,1.)),w.x);
 return (mix(u,v,w.y)-.5)*(1.-smoothstep(.65,2.05,footprint/pitch));
}
#endif
float nib(float path,float halfWidth){
 vec2 gradient=vec2(dFdx(path),dFdy(path));
 float radius=abs(path)/max(length(gradient),.00001);
 return 1.-smoothstep(halfWidth-.58,halfWidth+.58,radius);
}
vec3 etch(vec3 under,vec3 pigment,float amount){
 vec3 toned=mix(sqrt(max(under,vec3(0.))),sqrt(pigment),clamp(amount,0.,1.));
 return toned*toned;
}
`
export const pantryMaterial = `
#ifdef PANTRY
 vec2 rel=(pos.xz-foot.xy)/foot.z;
 float radius=length(rel),salt=step(foot.z,.06);
 float h=(pos.y-.9)/mix(.165,.1175,salt);
 vec2 eye=V.xz/max(.001,length(V.xz));
 float sx=dot(rel,vec2(eye.y,-eye.x)),along=dot(rel,eye);
 float front=smoothstep(-.06,.28,along);
 // Vary ink with the turn of the wrist. All variation is object-anchored.
 float dry=.52*sin(rel.x*27.+rel.y*31.+h*51.)+.27*sin(67.*rel.x-31.*rel.y+h*97.)
          +.21*cos(h*266.+rel.x*94.+rel.y*113.);
 float size=clamp(sheetScale,.74,1.57);
 float proximity=1./max(.001,min(fwidth(rel.x),fwidth(rel.y))+.18*fwidth(h));
 float atScale=smoothstep(37.,105.,proximity);
 float width=size*(.65+.35*atScale)*(.91+.171*dry+.16*smoothstep(-.1,.8,-dot(rel,ray.xz)));
 vec3 umber=vec3(.046,.016,.008);
 float small=smoothstep(11.,59.,proximity);
 #ifdef CRYSTALS
   float plane=smoothstep(.23,.82,N.y);
   // Coarse sugar catches distinct light and dark points. A finer,
   // quieter grit is retained for the salt. Anchor them in the fill.
   vec3 lattice=vec3(rel,h*2.44)*mix(123.,165.,salt);
   lattice+=.31*sin(lattice.zxy*1.68+.72*cos(lattice.yzx));
   vec3 cell=floor(lattice);
   vec3 v=fract(cell*vec3(.1031,.1030,.0973));
   v+=dot(v,v.yzx+33.33);
   float seed=fract((v.x+v.y)*v.z);
   float crystal=dot(fract(lattice)-.5,fract(lattice)-.5);
   float fleck=(1.-smoothstep(.10,.42,crystal))*mix(.435,.165,salt)
               *smoothstep(52.,138.,proximity);
   float grains=(seed-.5)*fleck;
   float gleam=smoothstep(.89,.975,seed)*fleck;
   float dark=(1.-smoothstep(.04,.20,seed))*fleck;
   vec3 powder=mix(vec3(.711,.315,.09),vec3(1.,.845,.601),salt);
   vec3 shade=mix(vec3(.858,.783,.72),vec3(1.286,1.459,1.583)-salt*vec3(.25,.298,.365),plane);
   float shadow=1.-smoothstep(.64,.685,length(rel-vec2(-.12,-.87)));
   col=powder*(shade+1.025*(diffuseColor.rgb-mix(vec3(.784,.413,.114),vec3(1.,.847,.604),salt)));
   col*=.918+.082*facing+.30*grains;
   col+=mix(1.,.47,salt)*(vec3(.31,.237,.153)*gleam-vec3(.172,.096,.067)*dark);
   col*=1.-plane*shadow*vec3(.087,.123,.155);
   col*=1.-vec3(.098,.097,.082)*smoothstep(.61,.95,radius)*plane;
   col*=1.-.14*(1.-smoothstep(.036,.092,h));
   edge=.06;
 #endif
 #ifdef CORK
   float plane=smoothstep(.34,.86,N.y);
   col=diffuseColor.rgb*mix(vec3(.622,.56,.502),vec3(1.115,1.134,1.),plane);
   // Only the portion in the mouth receives the amber tint from the neck.
   col=mix(col,vec3(.47,.172,.042),.52*(1.-smoothstep(.912,.942,h)));
   col*=.977+.075*k+.048*facing;
   float bevel=nib(h-.996-.35*(radius-.692),width*.53);
   float lower=nib(h-.922-.21*(radius-.697),width*1.03);
   float sideHatch=nib(h-.938-.001*dry,width*.49)*(1.-smoothstep(.12,.43,abs(sx+.18)));
   sideHatch=max(sideHatch,.69*nib(h-.952-.001*dry,width*.41)*smoothstep(.34,.64,abs(sx)));
   col*=1.-.31*(1.-smoothstep(.916,.946,h));
   col=etch(col,umber,small*max(.48*bevel,max(.96*lower,.57*sideHatch)));
   edge=.56;
 #endif
 #ifdef TAG
   col=mix(col,diffuseColor.rgb*vec3(1.,.937,.85),.90);edge=.4;
   vec2 paper=min(vMapUv,1.-vMapUv);
   float side=nib(paper.x-.003,1.18*width);
   float topEdge=nib(paper.y-.004,width*(1.08+.71*step(vMapUv.y,.5)));
   float ticket=max(.83*side,topEdge*(.63+.23*step(vMapUv.y,.5)));
   float oval=nib(length(vMapUv-.5)-.497,width*(1.02+.52*step(vMapUv.y,.5)));
   col=etch(col,umber,small*mix(ticket,oval*.74,salt));
 #endif
#endif
`

// Painted edge of the rolled lip. The nib follows the turned profile, while the
// reflected window is view-relative. No projected ellipses or fixed screen marks.
export const mouth = `
 float theta=atan(rel.y,rel.x);
 float grainA=.51*sin(17.*theta+2.8*salt)+.31*cos(57.*theta-1.7*salt)+.18*sin(129.*theta);
 float grainB=.5*cos(13.*theta-4.*salt)+.31*sin(45.*theta)+.19*cos(96.*theta);
 float q=sx/.785;
 float sweep=.5+.5*cos(6.*theta-1.7*salt+1.2);
 float wet=.5+.5*sin(3.*theta+1.6*salt-.4);
 float profile=smoothstep(.706,.749,radius)*smoothstep(.802,.827,h);
 float pass=profile*mix(smoothstep(-.22,.066,along),1.,smoothstep(.34,.86,N.y));
 float p=size*(.44+.56*atScale);
 float grazing=1.-smoothstep(.28,.71,N.y);
 float drawOut=.5+.5*cos(7.*theta-1.3*salt);
 float catchLight=smoothstep(.21,.27,abs(q+.21))*(1.-smoothstep(.51,.55,abs(q+.21)));
 // Dark pooled ink just under the cork; then a lighter, intermittent trace
 // around the outer turn. Offsetting the two gestures avoids a uniform double rim.
 float seat=h-.905+.135*(radius-.775)+.00082*grainA;
 float trail=h-.894+.118*(radius-.779)-.0011*grainB;
 float fold=h-.833+.194*(radius-.755)+.00085*grainA;
 float tip=h-.854-.115*(radius-.773)+.00083*grainB;
 float weightA=p*(.76+.66*wet+.58*sweep+.32*grainB);
 float weightB=p*(.53+.68*sweep+.29*grainA);
 float bed=nib(seat,weightA);
 float turn=nib(trail,weightB)*smoothstep(.18,.70,sweep)*smoothstep(.11,.64,abs(q));
 float bottomTurn=nib(fold,weightB+.25*p)*(.73+.24*wet);
 float flare=nib(tip,weightA*.89)*(.47+.45*wet);
 float turnLoad=.71+.20*wet+.11*grainA-.17*catchLight;
 float nick=smoothstep(.19,.33,drawOut)*smoothstep(.13,.61,abs(q));
 turnLoad+=.16*nick;
 float nibInk=max(max(bed*turnLoad,turn*.66),max(bottomTurn,flare));
 float shading=max(.39*nib(seat-.002,weightA+1.45*p),
                   .44*nib(fold+.006,weightB+1.65*p));
 float dash=smoothstep(-.86,-.73,q)*(1.-smoothstep(-.59,-.483,q));
 float slip=nib(fold+.014-.01*q,p*(.54+1.56*dash));
 ink=max(ink,max(max(nibInk,shading),dash*slip*.81)*pass*small);
 // The upward-facing glass catches diffuse light in a broad straw-coloured
 // plane. Below the turn the brown of the stopper refracts through a narrow band.
 float crown=smoothstep(.899,.913,h);
 float cut=smoothstep(.872,.878,h)*(1.-smoothstep(.885,.892,h));
 float profileTop=smoothstep(.846,.873,h)*(1.-smoothstep(.897,.913,h));
 float refraction=(.4+.6*smoothstep(.52,.85,abs(q)))*profileTop;
 float turnLight=.23+.062*grainA+.19*sweep;
 float glintSide=smoothstep(.52,.695,abs(q))*(1.-smoothstep(.87,.94,abs(q)));
 float edgeGlaze=(.09+.16*glintSide+.075*grainA)*profileTop;
 float facet=abs(q+.786+.28*(h-.896)+.016*grainB);
 float rimFacetR=abs(q-.876-.58*(h-.88)-.009*grainA);
 float honey=1.-smoothstep(.023,.041,facet);
 float flute=1.-smoothstep(.022,.047,rimFacetR);
 float little=smoothstep(-.46,-.39,q)*(1.-smoothstep(-.315,-.31,q));
 // The high light tapers and skips over the cylindrical front instead of
 // closing into a uniform white ring. A second small lift turns up at the left.
 float lift=smoothstep(-1.,-.84,q)*(1.-smoothstep(-.52,-.26,q));
 float skim=smoothstep(.17,.72,q)*(1.-smoothstep(.84,.994,q));
 float sparkPath=h-.850-.04*(radius-.761)-.0009*grainA;
 float lightLine=nib(sparkPath,p*(.75+2.48*lift+1.55*skim+.47*grainB));
 float fleckPath=trail-.0015+.006*q;
 float rimGlint=nib(fleckPath,p*(1.26+.84*lift+.37*grainA));
 float gleam=lightLine*clamp(.092+1.12*lift+.98*skim+.07*grainB,0.,1.);
 gleam=max(gleam,rimGlint*(.51*lift+.21*little+.19*skim));
 gleam=max(gleam,(honey*.53+flute*.31)*smoothstep(.846,.859,h)*(1.-smoothstep(.887,.911,h)));
 // Polished glass gives intermittent flat facets, strongest at the bends.
 float wedge=abs(q+.57+4.3*(h-.91)+.012*grainB);
 float paleFacet=1.-smoothstep(.054,.065,wedge);
 float glancing=step(.27,drawOut)*smoothstep(.62,.85,abs(q));
 gleam=max(gleam,crown*(.046+.28*paleFacet+.081*glancing));
 white=max(white,gleam*pass);
`

export const rimColour = `
 vec3 amber=mix(vec3(.328,.114,.033),vec3(.577,.277,.103),refraction+.09*grainA);
 amber=mix(amber,vec3(.827,.514,.245),.49*cut+edgeGlaze);
 vec3 cream=mix(vec3(.443,.222,.086),vec3(.907,.612,.270),turnLight+.13*glintSide);
 float thickness=pass*smoothstep(.834,.866,h);
 // At the tangent the lower edge sees a dark sliver of reflected wood.
 float internal=smoothstep(.802,.82,h)*(1.-smoothstep(.837,.856,h));
 float pooled=internal*(.61+.19*sin(theta*4.))*(1.-.61*abs(q))*front;
 tintGlass=mix(tintGlass,vec3(.216,.071,.022),pooled);
 wash+=pooled*.42;
 tintGlass=mix(tintGlass,mix(amber,cream,crown),thickness);
 wash+=thickness*(.19+.20*crown+.05*wet-.06*grazing);
`

// The flat ground seat scatters the window light and picks up a soft brown
// bounce from the cork. The rounded glass below retains its polished flashes.
export const groundSeat = `
 vec2 mm=1000.*(pos.xz-foot.xy);
 float footprint=max(length(dFdx(mm)),length(dFdy(mm)));
 float topMask=smoothstep(.911,.9197,h)*smoothstep(.64,.91,N.y);
 float ground=topMask*smoothstep(.682,.696,radius)*(1.-smoothstep(.752,.772,radius));
 float pore=groundNoise(mm,.273,footprint);
 float mist=groundNoise(mm,.748,footprint);
 float cloud=groundNoise(mm,2.37,footprint);
 // Broad cloudy patches break up into fine pits. Fixed glass coordinates
 // keep the same dense patches under a moving camera, including at ±pi.
 vec2 field=mm+vec2(31.7,-12.6)*salt;
 float wear=groundNoise(field+4.7,16.2,footprint)+.52*groundNoise(field,6.7,footprint);
 float patchiness=smoothstep(-.26,.29,wear+.13*cloud+.055*mist+.038);
 float frostTexture=mix(.28,.485,patchiness)*pore+(.103+.071*patchiness)*mist+.081*cloud;
 float outer=smoothstep(.7,.754,radius);
 float lit=dot(normalize(rel),normalize(ray.xz));
 float broad=.5+.5*lit;
 float scattering=clamp(.44+.33*broad+.195*outer+frostTexture,.065,1.);
 vec3 matte=mix(vec3(.38,.206,.102),vec3(.967,.821,.58),scattering);
 matte*=1.-vec3(.22,.28,.31)*(1.-smoothstep(.695,.718,radius));
 // Very small bright grains, with no coherent specular band on the flat.
 matte+=vec3(.088,.087,.08)*patchiness*smoothstep(.23,.41,pore);
 // Let the clear lip underneath show through the fine satin finish.
 // Keep a little more haze along the outer edge facing the light.
 float haze=ground*(.394+.063*outer+.036*broad+.486*patchiness);
 outgoingLight=mix(outgoingLight,matte,haze);
 diffuseColor.a=mix(diffuseColor.a,.81+.035*mist+.105*patchiness,haze);
`
