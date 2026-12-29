// All cut coordinates are local to the fruit. Highlights use the same half
// vector as the fig skin, and only break into glints in direct window light.
export const freshCuts=['berrySkin','strawberry','blueberry','kiwi','banana']
export const spreads=['jam','preserve','lemon','chocolate','peanut','sesame','cheese']

export const preserves=`
#ifdef SPREAD
 {
  vec2 q=mat2(.9934,.11475,-.11475,.9934)*p.xy;
  float x=q.x, y=q.y;
  float s=(y-.0021*x*x-4.*sin(.041*x+float(SPREAD)))*.32+float(SPREAD);
  float drag=sin(s)+.34*sin(2.*s);
  float trail=cos(2.*s+.27*dust+sin(.063*x));
  float fold=smoothstep(.61,.91,drag)*(.7+.3*sin(.23*x));
  float body=bloom(vec3(q*.124,2.));
  float fine=bloom(vec3(q*.76,3.));
  float flick=smoothstep(.91,.93,spec+.035*dust);
  float hotspot=smoothstep(.974,.988,spec+.024*dust);
  float stroke=sin(5.*s+body*3.)*.033+drag*.065+trail*.045;
  float ridge=smoothstep(.67,.91,drag+.42*body)*smoothstep(.15,.62,fine);
  float blade=smoothstep(.90,.96,cos(2.8*s-.65*body+.19*dust))*smoothstep(.33,.75,body+.21*sin(x*.33));
  float sun=(.17+.83*light)*(.24+.76*smoothstep(.03,.62,N.y));
  float relief=p.z-.040*x;
  float base=smoothstep(20.,24.,relief);
  edge=.43;
  #if defined(JAM) || defined(PRESERVE)
    // Warm transmitted colour at the thin skirt, suspended pieces of fruit
    // and short, sharp white crescents on the raised wet pulp.
    float fruit=smoothstep(.38,.68,body+.21*dust);
    float band=smoothstep(.70,.86,body+.18*dust);
    float sheen=smoothstep(.76,.81,cos(s*2.+x*.075+body*4.));
    float flesh=smoothstep(.53,.76,cos(x*.32+float(SPREAD))*sin(y*.47+.041*x)+dust*.27);
    #ifdef JAM
     col*=vec3(1.03,.64,.72)*(.61+.61*fruit+.34*flesh);
     col+=vec3(.35,.054,.012)*(.36*body+flesh*.66+band*.23+(1.-base)*.53);
     col=mix(col,vec3(1.,.59,.21),.83*smoothstep(.84,.94,fine)*fruit);
    #else
     col*=vec3(1.15,.8,1.28)*(.50+.68*fruit);
     col+=vec3(.14,.012,.041)*(.4*body+band*.66+(1.-base)*.61);
     col=mix(col,vec3(.043,.013,.054)*sun,.75*flesh);
    #endif
    col+=vec3(1.,.79,.58)*sun*(.14*flick+.59*hotspot+.37*sheen*band+.23*fold*flesh+.24*blade);
  #elif defined(LEMON)
    col=col*vec3(1.1,1.12,.91)*(.96+stroke)+vec3(.14,.066,.005)*base;
    col+=sun*vec3(1.,.9,.52)*(.16*flick+.54*hotspot+.16*fold+.25*blade);
    col+=vec3(.22,.092,.008)*smoothstep(.7,.78,fine);
  #elif defined(CHOCOLATE)
    col*=.84+stroke*2.3+.11*body;
    col+=sun*vec3(.58,.27,.15)*(.22*flick+.38*hotspot+.22*fold+.26*blade+.07*ridge);
    col+=sun*vec3(.24,.18,.11)*smoothstep(.991,.998,spec);
  #elif defined(PEANUT)
    col*=.93+.18*dust+stroke*1.7;
    col=mix(col,col*vec3(1.65,1.8,1.55)+.04,.7*smoothstep(.67,.78,body+.2*dust));
    col+=sun*vec3(.28,.16,.061)*(.55*fold+.38*flick+.23*blade+.63*smoothstep(.81,.94,fine));
  #elif defined(SESAME)
    col*=.80+.46*dust+stroke*1.5+.24*body;
    col+=sun*vec3(.26,.213,.19)*(.11*flick+.17*fold+.69*smoothstep(.69,.87,fine));
    col*=1.-.57*smoothstep(.31,.46,dust);
  #else
    col*=.95+.047*dust+1.12*stroke+.064*ridge;
    col+=vec3(1.,.94,.84)*(.072*fold+.06*flick)*sun;
    col*=1.-.14*smoothstep(.84,.95,fine);
  #endif
  col*=.68+.32*base;
 }
#endif
`

export const fruitFlesh=`
#ifdef CUT_FRUIT
 {
   vec2 uv=cutUv;
   float angle=atan(uv.y,uv.x);
   float r=length(uv);
   float ring=r+.014*sin(7.*angle)+.026*dust;
   float soft=clamp(.48*length(fwidth(uv)),.008,.072);
   float sun=.16+.84*light;
   float gleam=.19*smoothstep(.88,.91,spec)+.46*smoothstep(.966,.98,spec);
   float grain=bloom(.24*p);
   float raylets=sin(47.*angle+2.*sin(angle*6.)+3.*r+.53*dust);
   edge=.64;
   #ifdef STRAWBERRY
     // A tapered, pale pith runs from the stem hollow down the cut.
     // Fibres fan out towards the skin and disappear in the wet outer rim.
     float pulp=bloom(.128*p);
     float axis=abs(uv.x+.044*sin(uv.y*4.3+.56)+.054*dust);
     float width=.051+.271*smoothstep(-.58,.69,uv.y);
     float core=(1.-smoothstep(.24*width,1.21*width,axis+.063*(pulp-.51)))
              *smoothstep(-.55,.1,uv.y)*(1.-smoothstep(.66,.88,r));
     float strand=sin(atan(uv.y-.19,axis+.028)*26.+1.4*grain+2.9*dust+2.*r);
     float veil=1.-smoothstep(.48,.95,r+.046*dust+.04*strand);
     float membrane=smoothstep(.35,.94,strand)*smoothstep(.16,.72,pulp)*veil;
     col=mix(vec3(.64,.01,.021),vec3(1.15,.115,.068),veil)*tint;
     col*=.83+.26*pulp+.085*grain;
     col+=vec3(.17,.108,.066)*membrane;
     col=mix(col,vec3(1.19,.645,.408)*tint,.85*core);
     // Break the window into a short band on the wet lip and a few
     // white accents where juice beads on the edge of the cut.
     float lip=stripe(r-.856+.04*pulp,.044,soft)*smoothstep(.45,.69,grain);
     float drop=smoothstep(.733,.805,grain+.11*dust)*smoothstep(.28,.51,pulp);
     float film=smoothstep(.66,.83,cos(10.*axis+2.4*pulp))*smoothstep(.43,.69,grain);
     sun=.62+.38*light;
     col+=vec3(.16,.02,.008)*(.31+grain);
     gleam=.5*lip+.64*drop+.093*film;
     gleam+=.25*smoothstep(.933,.971,spec)*smoothstep(.53,.63,pulp+.12*dust);
     gleam+=.58*smoothstep(.954,.987,spec)*smoothstep(.59,.78,grain);
   #elif defined(BERRYSKIN)
     // Staggered dimples on a curved skin, with the light catching the
     // lower rim of each seed well. UV distances are in millimetres.
     vec2 field=uv/vec2(4.8,4.18);
     field.x+=.5*mod(floor(field.y),2.);
     vec2 cell=floor(field);
     vec2 jitter=fract(sin(vec2(dot(cell,vec2(7.37,5.73)),dot(cell,vec2(3.43,9.31))))*911.32);
     vec2 local=fract(field)-.5+.23*(jitter-.5);
     local.x+=local.y*(jitter.x-.5)*.52;
     local*=vec2(1.19,.74);
     float pip=length(local);
     float aa=clamp(fwidth(pip)*.5,.026,.094);
     float hollow=1.-smoothstep(.09,.285,pip);
     float flicker=smoothstep(.77,.95,spec+.1*grain);
     col*=.79+.31*grain+.09*dust;
     col+=vec3(.16,.014,.004)*smoothstep(-.36,.73,ndl);
     col*=1.-.51*hollow;
     col+=vec3(.37,.099,.022)*stripe(pip-.211,.039,aa)*smoothstep(.05,.16,-local.y);
     col=mix(col,vec3(1.,.54,.13)*tint,(.74+.25*jitter.y)*(1.-smoothstep(.083-aa,.108+aa,pip)));
     // A broad reflection of the bright window breaks at the seed wells.
     float glazeBand=spec+.044*grain;
     sun=.67+.33*light;
     col+=vec3(.097,.005,.001)*grain;
     gleam=(.069*flicker+.74*smoothstep(.971,.99,glazeBand))*smoothstep(.09,.249,pip);
     gleam+=.5*flicker*stripe(pip-.262,.036,aa)*smoothstep(.05,.21,local.y);
   #elif defined(KIWI)
     float rad=length(uv*vec2(1.15,.92));
     float fibre=.57+.25*raylets+.18*sin(83.*angle+r*4.);
     float pale=1.-smoothstep(.16,.65,rad-.21*fibre);
     col*=.83+.23*fibre+.17*dust;
     col=mix(col,vec3(.91,.94,.43)*tint,.87*pale);
     col=mix(col,vec3(.994,.973,.68)*tint,1.-smoothstep(.23,.29,rad+.045*dust));
     // Offset double row of tear-shaped seeds, with lighter sheaths.
     for(int j=0;j<2;j++){
      float n=float(j);
      float theta=angle*(4.4563+.637*n)+.28*sin(angle*5.)+.47*n;
      float rr=rad-.435-n*.126-.044*sin(floor(theta)*5.39+n);
      float seed=length(vec2((fract(theta)-.5)*(.18+.44*rr),rr*.51));
      col=mix(col,vec3(.909,.925,.36)*tint,.57*(1.-smoothstep(.031,.056+soft,seed)));
      col=mix(col,vec3(.033,.022,.013),1.-smoothstep(.017,.024+.57*soft,seed));
     }
     col=mix(col,vec3(.24,.34,.027)*tint,.57*smoothstep(.87,.99,ring));
     col+=vec3(.19,.18,.06)*smoothstep(.30,.42,dust);
     gleam*=.42;
   #elif defined(BANANA)
     float vein=cos(3.*angle+.53*r+.25*dust);
     float centre=1.-smoothstep(.16,.58,ring-.16*vein);
     col*=vec3(1.03,1.02,.98)*(.98+.076*dust+.045*raylets*(1.-smoothstep(.87,1.,r)));
     col=mix(col,vec3(.88,.51,.143)*tint,.69*centre);
     col*=1.-.25*centre*smoothstep(.69,.98,vein);
     col*=1.-.16*stripe(r-.76,.034,soft)*(.53+.47*sin(7.*angle));
     float ticks=length(vec2(.32*sin(1.5*angle+.1+.24*dust),r-.225-.05*sin(5.*angle)));
     col=mix(col,vec3(.33,.121,.034),.79*(1.-smoothstep(.042,.074+soft,ticks)));
     col*=mix(vec3(1.),vec3(.893,.746,.613),smoothstep(.92,1.12,ring));
     col+=vec3(.08,.06,.025)*smoothstep(.49,.70,grain);
     col+=vec3(.16,.121,.062)*sun*smoothstep(.52,.89,cos(5.*angle-.78*r))*(1.-smoothstep(.5,1.,r));
     gleam*=.17;
   #else
     // Dusty bloom over indigo skin. Colour breaks to near black inside
     // the recessed calyx and to a pale blue half-tone under the window.
     float bloomSide=smoothstep(.12,.39,N.y+grain*.31-.11);
     col=col*vec3(.9,.99,1.31)*(.79+.43*grain)+vec3(.063,.091,.134)*bloomSide*(.59+.64*dust);
     col+=vec3(.065,.075,.102)*(1.-facing);
     float topCalyx=1.-smoothstep(.19,.34,cutUv.x);
     col*=.84+.34*cutUv.y;
     col=mix(col,vec3(.022,.009,.024),topCalyx*.92);
     col*=.69+.31*smoothstep(-.51,.63,N.y);
     col+=vec3(.077,.105,.19)*smoothstep(.89,.936,dot(N,normalize(vec3(.73,.82,-.25))))*sun;
     gleam*=.52;
   #endif
   col+=vec3(1.,.89,.73)*gleam*sun;
 }
#endif
`

// Project the elliptical cross section into this view. Use a tapering
// caramel stroke on the far flank, with a broken window streak opposite.
export const lastTouches=`
#ifdef MAPLE
 {
  vec3 along=normalize(axis);
  vec3 across=normalize(vec3(-along.z,0.,along.x));
  vec3 crest=cross(across,along);
  vec2 widthDir=normalize(vec2(dot(crest,V),-length(axis)*dot(across,V))+vec2(.00001));
  float sideLight=dot(widthDir,vec2(dot(across,ray),length(axis)*dot(crest,ray)));
  float u=dot(widthDir,stream.xy);
  float flank=u*(sideLight<0.?-1.:1.);
  float aa=clamp(.52*fwidth(u),.033,.36);
  float t=stream.z;
  float pool=smoothstep(.66,2.76,stream.w);
  float flick=.58*sin(.287*t)+.28*sin(.64*t+1.8)+.34*sin(.13*t+1.);
  float turn=smoothstep(.18,.57,abs(sideLight));
  float pressure=.78+.17*flick+.12*pool;
  float stroke=1.-smoothstep(-.87-aa,-.87+aa,flank-.18*pressure);
  float line=stroke*(.87+.13*turn)*pressure;
  float warmth=smoothstep(-.37,.25,flank+.09*flick);
  vec3 amber=mix(vec3(.50,.082,.001),vec3(.98,.29,.006),warmth);
  amber=mix(amber,vec3(.42,.074,.002),pool*.52);
  // A slim transmitted line underneath the dark lip.
  float gold=1.-smoothstep(.076-aa,.12+aa,abs(flank+.45-.055*flick));
  amber=mix(amber,vec3(1.05,.48,.024),gold*.87);
  amber=mix(amber,vec3(.164,.027,.002),line);
  float alpha=clamp(.485+.12*pool+.19*abs(u)+.21*line+.14*(1.-warmth),0.,.91);
  float ribbon=.27+.21*turn+.073*sin(.16*t);
  float dash=smoothstep(-.09,.32,flick+.22*spec);
  float secondary=smoothstep(.55,.82,-flick);
  float gleam=1.-smoothstep(.17*dash-aa,.24*dash+aa,abs(flank-ribbon));
  float spark=1.-smoothstep(.16-aa,.25+aa,abs(flank-.16));
  float white=max(gleam*dash,.92*spark*secondary);
  white=max(white,.78*smoothstep(.966,.999,spec)*pool)*(.86+.14*light);
  col=mix(amber,vec3(1.52,1.28,.91),white);
  diffuseColor.a=mix(alpha,.99,white);
 }
#endif
#ifdef ICING
 col=mix(vec3(.765,.639,.54),vec3(1.22,1.15,1.06),smoothstep(-.05,.40,N.y));
 col*=.88+.12*light;
 edge=.004;
#endif
#if defined(DUSTABLE)
 if(powdered>.5 && N.y>.14){
   vec2 xy=mat2(.9934,.11475,-.11475,.9934)*p.xy;
   vec2 st=xy*vec2(.019,.036);
   float reach=max(max(1.-length(st-vec2(-1.,-.29)),1.-length(st-vec2(.56,-.61))),
                   max(.91-length(st-vec2(-.24,.71)),.86-length(st-vec2(1.24,.1))));
   float flour=bloom(p*.167);
   float scatter=bloom(p*1.17);
   float specks=saltGrain(floor(p*2.3));
   float field=reach+.84*flour+.22*dust;
   float drift=smoothstep(.51,1.38,field);
   float clump=smoothstep(1.46,1.63,field+.68*scatter+.32*specks);
   float grains=smoothstep(.72,.92,scatter+.21*specks);
   float cover=drift*(.115+.74*clump+.68*grains);
   vec3 white=mix(vec3(.79,.71,.67),vec3(1.25,1.18,1.07),.37+.63*light);
   col=mix(col,white,clamp(cover*smoothstep(.18,.84,N.y),0.,.98));
 }
#endif
`
