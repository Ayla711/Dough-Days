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

// Fruit pigments and window reflections. Keep the sharp white marks
// separate from the larger, paler light planes under them.
export const fruitFlesh=`
#ifdef SEPAL
 {
   float bend=smoothstep(.1,.2,ndl+.06*dust);
   col=mix(vec3(.112,.119,.045),vec3(.269,.263,.114),bend);
   col*=.78+.26*ddLight+.08*dust;
   edge=.36;
 }
#endif
#ifdef CUT_FRUIT
 {
   vec2 uv=cutUv;
   float angle=atan(uv.y,uv.x);
   float r=length(uv);
   float ring=r+.014*sin(7.*angle)+.018*dust;
   float soft=clamp(.48*length(fwidth(uv)),.008,.072);
   float grain=bloom(.24*p);
   float pulp=bloom(.117*p);
   float sun=.46+.54*ddLight;
   float gleam=0.;
   float plane=smoothstep(.11,.22,ndl+.11*(pulp-.5));
   float bounce=1.-smoothstep(.14,.53,facing);
   edge=.64;
   #if defined(BERRYSKIN) || defined(BLUEBERRY)
     // An irregular, curved pair of panes, in half-vector space. The
     // highlight rolls with the camera but stays on the lit shoulder.
     vec3 right=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);
     // The near edge of the wide window is also visible in the
     // strawberry's skin, just below the leaves.
     #ifdef BERRYSKIN
       vec3 reflection=normalize(hv+.16*V+.053*right+.126*vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]));
     #else
       vec3 reflection=hv;
     #endif
     vec3 vertical=normalize(cross(reflection,right));
     vec2 pane=vec2(dot(N,cross(vertical,reflection)),dot(N,vertical));
     float xx=pane.x+.085*(pulp-.5);
     float yy=pane.y+.41*xx*xx-.21*xx+.126*(grain-.5)+.022*dust;
     float aaPane=clamp(.44*fwidth(yy),.011,.062);
     float facet=smoothstep(.748,.83,dot(N,reflection)+.09*(pulp-.5));
     float shoulder=smoothstep(.27,.63,ndl)*bounce;
   #else
     // On knife cuts the window stretches into crescents of juice on
     // the lip. Project the window direction into each cut's own UVs.
     vec2 windowDir=(viewMatrix*vec4(ray,0.)).xy;
     vec2 toward=normalize(dFdx(uv)*windowDir.x+dFdy(uv)*windowDir.y+vec2(.00001));
     float front=dot(uv,toward)/max(.012,r);
     float glisten=spec+.095*(pulp-.5);
     float wet=smoothstep(.44,.62,grain+.14*dust);
     float raylets=sin(47.*angle+2.*sin(angle*6.)+3.*r+.53*dust);
   #endif
   #ifdef STRAWBERRY
     // The cream pith fans out into fine pink fibres. Save paper-white
     // for the edge of the cut and patches of juice on the red flesh.
     float axis=abs(uv.x+.044*sin(uv.y*4.3+.56)+.038*dust);
     float width=.051+.271*smoothstep(-.58,.69,uv.y);
     float core=(1.-smoothstep(.24*width,1.21*width,axis+.063*(pulp-.51)))
              *smoothstep(-.55,.1,uv.y)*(1.-smoothstep(.66,.88,r));
     float strand=sin(atan(uv.y-.19,axis+.028)*26.+1.4*grain+2.9*dust+2.*r);
     float veil=1.-smoothstep(.48,.94,r+.046*dust+.04*strand);
     float membrane=smoothstep(.35,.94,strand)*smoothstep(.16,.72,pulp)*veil;
     col=mix(vec3(.61,.008,.017),vec3(1.07,.093,.052),veil);
     col*=.83+.23*pulp+.045*grain;
     col+=vec3(.18,.092,.052)*membrane;
     col=mix(col,vec3(1.15,.68,.45),.86*core);
     col*=mix(vec3(.66,.44,.55),vec3(1.,.98,.95),plane)*mix(.76,1.,ddLight);
     float lip=stripe(r-.85+.034*pulp,.045,soft)*smoothstep(.25,.69,front+.35*grain);
     float shine=smoothstep(.46,.63,grain+.15*strand)*smoothstep(.26,.59,pulp);
     float film=smoothstep(.84,.93,glisten)*smoothstep(.26,.44,front+.37*grain);
     col+=vec3(.21,.056,.034)*film;
     float slash=stripe(r-.69+.045*strand,.056,soft)*shine;
     float juice=smoothstep(.73,.81,grain+.12*dust)*smoothstep(.29,.56,pulp);
     gleam=.98*lip*(.18+.82*wet)+.74*slash+juice*.83;
     gleam+=.74*smoothstep(.91,.98,glisten)*shine*smoothstep(.39,.8,r);
   #elif defined(WHOLE_BERRY)
     // Small, hand-cut gaps and narrow slivers share the skin's unwrap.
     // Let the window response fade over the turning cheek, keeping
     // golden kernels and their dark wells attached even in shade.
     vec2 st=uv/vec2(96.,60.);
     vec3 paint=texture2D(berryColour,st).rgb;
     // The broken window shapes are authored at the plate camera. Bend
     // them in the skin's tangent frame using the actual relief of each
     // pit, and move the reflection independently of the painted seeds.
     vec3 hull=normalize(berryHull);
     vec3 T=normalize(berryAxis-hull*dot(berryAxis,hull));
     vec3 B=normalize(cross(hull,T));
     vec3 slope=N-hull;
     vec3 rest=normalize(ray+normalize(vec3(.59,.67,.45)));
     vec3 bend=4.9*slope+7.6*(rest-hv);
     vec2 shift=vec2(dot(bend,T),dot(bend,B));
     vec2 daub=st+(shift+vec2(pulp-.5,grain-.5)*vec2(.35,.19))/vec2(96.,60.);
     // Preserve the ink silhouette without tracing the inside of every pit.
     formN=normalize(mat3(viewMatrix)*mix(hull,N,.22));
     vec3 localLight=texture2D(berryLight,st).rgb;
     float ink=texture2D(berryLight,daub).r;
     float tilt=ndl+.23*(pulp-.48)+.115*(grain-.45);
     float shade=1.-smoothstep(.19,.37,tilt);
     float blush=1.-smoothstep(.15,.54,facing);
     col=paint*mix(vec3(1.,1.,.98),vec3(.756,.616,.63),shade);
     col*=mix(.81,1.,ddLight)*(.92+.11*grain+.065*pulp+.079*dust);
     col+=vec3(.24,.058,.056)*blush*shade*smoothstep(.18,.46,pulp);
     col+=vec3(.055,.018,.012)*smoothstep(.63,.8,tilt);
     col*=1.+.62*dot(slope,ray);
     float glass=smoothstep(.36,.86,spec+.05*(grain-.48));
     float white=smoothstep(.008,.965,ink)*mix(.06,1.,glass)*(.39+.61*sun);
     float haze=textureLod(berryLight,daub,3.9).r;
     white=mix(white,textureLod(berryLight,daub,2.25).r*glass,.16);
     float openSkin=1.-smoothstep(.07,.8,localLight.b);
     white*=smoothstep(.32,.73,spec)*openSkin;
     // Only the lit arc of a seed lip flashes. Its reflection moves in
     // intensity, while the contour stays anchored to that exact well.
     float arc=smoothstep(.45,.84,spec+.76*dot(slope,ray));
     white=max(white,localLight.g*arc*sun);
     col+=vec3(.37,.18,.147)*haze*glass*openSkin;
     col=mix(col,vec3(1.12,1.025,.981),white);
     // A thin second reflection follows the turning edge of the fruit.
     gleam=.53*shoulder*smoothstep(.47,.65,grain)*smoothstep(.52,.8,pulp);
     gleam+=.32*smoothstep(.995,.999,spec)*smoothstep(.054,.15,length(slope))*openSkin;
     edge=.35;
   #elif defined(BERRYSKIN)
       vec2 field=uv/vec2(6.86,5.85);
       field.x+=.5*mod(floor(field.y),2.);
       vec3 id=vec3(floor(field),8.);
       float variation=saltGrain(id);
       vec2 local=fract(field)-.5+.3*(vec2(variation,saltGrain(id+14.))-.5);
       local.x+=local.y*(variation-.5)*.65;
       local*=vec2(1.2,.85);
     float pip=length(local);
     float aa=clamp(fwidth(pip)*.39,.018,.082);
     float hollow=1.-smoothstep(.085,.236+aa,pip);
     // Broad vermilion glaze, a soft-edged coral return on the underside,
     // and warmer red half-tones between the two. Keep the seeds quiet
     // on the shadow side, where only a few glints catch the light.
     float tone=.72*ndl+.28*N.y+.21*(pulp-.5)+.067*(grain-.5)-.093*hollow;
     float lightSide=smoothstep(.12,.27,tone);
     float rose=(1.-lightSide)*smoothstep(.22,.86,bounce+.42*(pulp-.5));
     col=mix(vec3(.478,.022,.014),vec3(.709,.032,.02),lightSide);
     col=mix(col,vec3(.856,.049,.028),smoothstep(.57,.68,tone));
     col+=vec3(.25,.06,.06)*rose+vec3(.028,.013,.019)*facet;
     col*=mix(.8,1.,ddLight)*(.9+.152*pulp+.044*grain+.044*dust);
     col*=1.-(.17+.52*lightSide)*hollow;
     float seed=1.-smoothstep(.088-aa,.109+aa,pip);
     float show=mix(.24,.89,lightSide)*(.48+.52*variation);
     vec3 pipColor=mix(vec3(.67,.214,.056),vec3(1.13,.717,.225),smoothstep(-.052,.066,local.y));
     col=mix(col,pipColor,show*seed);
     float hook=stripe(pip-.201,.055,aa)*smoothstep(.03,.17,-local.y-.69*local.x);
     // Rather than a single specular spot, split the window into tapered,
     // slanted strokes. The red cuts back into the white at each pit.
     float notch=length(vec2(local.x+.37*local.y,local.y*.67))+.081*local.y;
     float gap=smoothstep(.158,.297,min(pip,notch)+.026*dust);
     float ridge=yy+.23*xx+.098*(grain-.5)+.145*hollow;
     float paneCut=1.-stripe(xx-.37*yy+.067,.056,.037);
     float flash=stripe(ridge-.026,.026+.061*grain,aaPane)*paneCut
                  *smoothstep(-.56,-.28,xx)*(1.-smoothstep(.21,.46,xx));
     float gliss=stripe(yy+.262+.17*xx,.029+.033*grain,aaPane)
                  *stripe(xx-.023,.29,.083)*smoothstep(.22,.48,grain);
     float slash=stripe(yy-.254+.2*xx,.034,aaPane)*stripe(xx+.18,.27,.11);
     float pin=1.-smoothstep(.049,.097,length(vec2(xx-.325,yy-.11)));
     gleam=facet*gap*(flash+.94*gliss+slash+pin);
     gleam+=.79*shoulder*smoothstep(.47,.71,grain);
     gleam+=hook*(.04+.23*lightSide+.89*facet)*(.44+.64*variation);
     gleam+=seed*facet*.33;
   #elif defined(KIWI)
     float rad=length(uv*vec2(1.15,.92));
     float fibre=.53+.27*raylets+.2*sin(83.*angle+r*4.);
     float pale=1.-smoothstep(.17,.64,rad-.21*fibre);
     float cut=smoothstep(.28,.74,N.y);
     col=mix(vec3(.109,.23,.028),vec3(.386,.607,.041),.34*plane+.66*cut);
     col*=.73+.34*fibre+.22*grain;
     col=mix(col,vec3(.88,.968,.235),.82*pale);
     col=mix(col,vec3(.985,.958,.61),1.-smoothstep(.22,.28,rad+.035*dust));
     col*=mix(vec3(.72,.73,.51),vec3(.995,.98,.93),.57*plane+.43*ddLight);
     // Offset double row of tear-shaped seeds, with lighter sheaths.
     for(int j=0;j<2;j++){
      float n=float(j);
      float theta=angle*(4.4563+.637*n)+.28*sin(angle*5.)+.47*n;
      float rr=rad-.435-n*.126-.044*sin(floor(theta)*5.39+n);
      float seed=length(vec2((fract(theta)-.5)*(.18+.44*rr),rr*.51));
      col=mix(col,vec3(.909,.925,.36)*tint,.57*(1.-smoothstep(.031,.056+soft,seed)));
      col=mix(col,vec3(.036,.022,.013),1.-smoothstep(.017,.024+.57*soft,seed));
     }
     col=mix(col,vec3(.144,.29,.019)*tint,.68*smoothstep(.89,1.07,ring));
     float dew=smoothstep(.55,.81,front+.29*grain);
     float pool=smoothstep(.78,.9,glisten)*smoothstep(.4,.51,grain+.16*fibre);
     col+=vec3(.198,.178,.066)*pool;
     gleam=stripe(ring-.842,.058,soft)*dew*(.15+.85*wet);
     gleam+=.82*stripe(ring-.724,.032,soft)*dew*smoothstep(.48,.79,pulp);
     gleam+=.94*smoothstep(.705,.804,grain+.1*fibre)*pool*smoothstep(.47,.67,r);
     gleam+=.82*stripe(ring-.774,.043,soft)*dew*smoothstep(.62,.86,fibre)*wet;
     gleam+=.86*smoothstep(.935,.973,spec)*wet*smoothstep(.85,.96,r);
   #elif defined(BANANA)
     float vein=cos(3.*angle+.53*r+.25*dust);
     float centre=1.-smoothstep(.16,.58,ring-.16*vein);
     float cut=smoothstep(.18,.84,N.y+.064*dust);
     col=mix(vec3(.776,.485,.185),vec3(.993,.775,.351),cut);
     col=mix(col,vec3(.77,.344,.049),.62*centre);
     col*=1.-.25*centre*smoothstep(.69,.98,vein);
     col*=.914+.13*pulp+.045*cut*raylets+.038*dust;
     col*=1.-.15*stripe(r-.76,.034,soft)*(.53+.47*sin(7.*angle));
     float ticks=length(vec2(.32*sin(1.5*angle+.1+.21*dust),r-.225-.05*sin(5.*angle)));
     col=mix(col,vec3(.27,.097,.013),.82*(1.-smoothstep(.045,.076+soft,ticks)));
     col*=mix(vec3(.82,.73,.61),vec3(1.,.982,.89),.69*plane+.31*ddLight);
     float petal=smoothstep(.23,.66,cos(5.*angle-.78*r)+.45*pulp)*smoothstep(.34,.45,r);
     col+=vec3(.135,.117,.065)*petal*(1.-smoothstep(.59,.8,r));
     float silk=stripe(ring-.835,.061,soft)*smoothstep(.27,.66,front+.16*pulp);
     float shine=smoothstep(.893,.955,glisten)*smoothstep(.39,.63,grain);
     gleam=.89*silk*(.13+.87*wet)+.61*shine*smoothstep(.77,.94,r);
     gleam+=.35*stripe(ring-.61,.042,soft)*petal*wet;
   #elif defined(BLUEBERRY)
     // Powdery wax scatters the window. A rubbed patch shows the much
     // darker indigo skin underneath. All pigment stays in fruit space.
     float variety=cutUv.y;
     float pixelMM=max(length(dFdx(p)),length(dFdy(p)));
     float nearSkin=1.-smoothstep(.29,.67,pixelMM);
     float fine=(bloom(1.61*p)-.5)*nearSkin;
     float pores=(bloom(3.85*p)-.5)*(1.-smoothstep(.13,.36,pixelMM));
     float waxNoise=.62*(pulp-.5)+.38*(grain-.5)+.18*dust+.11*fine;
     float rubbed=smoothstep(.108,.254,waxNoise+.092*(variety-.5));
     float frost=smoothstep(-.14,.12,-waxNoise+.09*(variety-.5));
     float daylight=.67*ndl+.33*N.y+.24*waxNoise+.032*fine;
     float wash=.48*smoothstep(-.37,.8,daylight)+.52*smoothstep(.05,.155,daylight);
     float crest=smoothstep(.54,.71,daylight-.31*waxNoise+.034*dust);
     vec3 skin=mix(vec3(.019,.011,.041),vec3(.019,.034,.095),wash);
     skin+=vec3(.022,.007,.016)*(1.-variety);
     vec3 powder=mix(vec3(.027,.019,.067),vec3(.082,.135,.282),wash);
     powder+=vec3(.113,.144,.175)*crest;
     powder*=.86+.24*frost+.21*dust+.26*fine+.25*pores;
     // Broken, pale clumps of bloom sit on the skin even in cast shade.
     float chalk=smoothstep(.115,.185,-waxNoise+.105*pores-.12*fine);
     powder+=vec3(.043,.056,.078)*chalk*(.21+.79*wash);
     float wax=(.68+.32*frost)*(1.-.88*rubbed);
     col=mix(skin,powder,wax);
     col+=vec3(.031,.008,.012)*(1.-wash)*smoothstep(.12,.41,grain);
     col+=vec3(.036,.03,.045)*bounce*(.52+.48*frost);
     col*=mix(.8,1.,ddLight)*(.91+.18*variety);
     float freckles=smoothstep(.29,.44,pores+.32*fine);
     col*=1.-.43*freckles;
     col+=vec3(.12,.16,.19)*smoothstep(.32,.448,-pores+.39*fine)*wash;
     // Blossom cup: plum-coloured folds, fine dry tips and a dull
     // centre. Follow the irregular lobes instead of drawing a circle.
     float scar=cutUv.x+.022*dust;
     float cup=1.-smoothstep(.30,.346,scar);
     float penWidth=clamp(.58*fwidth(scar),.006,.039);
     float dry=stripe(scar-.209,.023,penWidth)*smoothstep(.15,.58,grain+.32*dust);
     vec3 calyx=mix(vec3(.008,.004,.019),vec3(.055,.029,.056),
                    smoothstep(.135,.284,scar)*(.4+.6*wash));
     calyx+=vec3(.162,.093,.061)*dry*(.59+.41*light);
     calyx*=1.-.68*stripe(scar-.288,.011,penWidth);
     calyx+=vec3(.052,.046,.065)*stripe(scar-.252,.014,penWidth)*smoothstep(.15,.72,ndl);
     calyx+=vec3(.046,.018,.022)*(1.-smoothstep(.026,.063,scar));
     col=mix(col,calyx,cup);
     // A few short, torn glints on exposed skin and a softer sky wash
     // through the wax. Keep the blossom end dry at every viewing angle.
     float scatter=smoothstep(.79,.998,spec+.052*dust)*(.52+.48*frost);
     float arc=yy-.37*xx*xx+.14*xx+.22*(variety-.5)+.064*dust;
     float scuff=stripe(arc-.063,.11,.07)*stripe(xx+.07,.235,.085)
                *smoothstep(.27,.65,grain+.56*dust+.22*fine);
     float flick=stripe(arc,.037+.018*grain,aaPane)
                *(1.-smoothstep(.048,.21,abs(xx+.094-.11*variety)));
     float tip=1.-smoothstep(.022,.074+aaPane,length(vec2(xx-.134,arc-.074)));
     float intact=smoothstep(.37,.63,scar);
     float shine=(flick+.66*tip)*(.28+.47*rubbed+.25*grain)*facet;
     col+=(vec3(.071,.104,.147)*scatter+vec3(.17,.221,.25)*scuff*facet
           +vec3(.66,.795,.93)*shine)*intact*(.4+.6*ddLight)*smoothstep(.04,.35,ndl);
     edge=mix(.51,.32,cup);
   #endif
   col+=vec3(1.11,1.,.93)*gleam*sun;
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
   #ifdef BLUEBERRY
    // Let the icing catch on the shoulders without filling in the scar.
    cover*=smoothstep(.21,.46,cutUv.x)*(.53+.27*scatter);
   #endif
   vec3 white=mix(vec3(.79,.71,.67),vec3(1.25,1.18,1.07),.37+.63*light);
   col=mix(col,white,clamp(cover*smoothstep(.18,.84,N.y),0.,.98));
 }
#endif
`
