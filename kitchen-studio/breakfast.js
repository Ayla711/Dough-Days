import {freshCuts,spreads,fruitFlesh,preserves,lastTouches} from './food.js'
// Glazes, painted borders and fillings share one window. Form coordinates
// live in millimetres; only edge widths and antialiasing use the viewport.
export function breakfast(key,name,slot,defs){
 if(key==='Tea'||key==='Plate'){
  defs.CERAMICS=1
  if(key==='Plate')defs.DINNER=1
  else if(name==='coffee')defs.COFFEE=1
  else if(name==='oxblood')defs.RED_CUP=1
  else defs.SAUCER=1
  if(slot==='loop')defs.LOOP=1
 }
 if(key==='Tartine'){
  defs.PLATED=1
  if(name==='maple')defs.MAPLE=1
  if(name==='powder')defs.ICING=1
  if(['crumbRusk','crumbFlake','crumbSoft'].includes(name))defs.NUT=1
  if(freshCuts.includes(name))defs.CUT_FRUIT=defs[name.toUpperCase()]=1
  if(spreads.includes(name)){
   defs.SPREAD=spreads.indexOf(name)+1
   defs[name.toUpperCase()]=1
  }
  if(name==='paste')defs.CREAM=1
  if(['nut','kernel','crumbGold','shell'].includes(name))defs.NUT=1
  if(name==='figSkin'||name==='pith'||name==='tex_honeyfig')defs.FRUIT=1
  if(name==='tex_honeyfig')defs.SEEDS=1
  if(name==='figSkin')defs.PEEL=1
 }
}

export const decorate = `
#ifdef CERAMICS
 {
  vec3 localPos=(toObject*vec4(pos,1.)).xyz;
  vec3 m=vec3(localPos.x,-localPos.z,localPos.y)*1000.;
  vec2 q=m.xy;
  float a=atan(q.y,q.x),r=length(q),h=m.z;
  float stroke=smoothstep(.04,.92,N.y);
  float pixelMm=clamp(1000.*min(length(dFdx(pos)),length(dFdy(pos))),.08,1.75);
  vec2 jitter=penMotion(pos,.001*pixelMm);
  vec3 teal=vec3(.037,.144,.139),ironGold=vec3(.52,.202,.058);
  float glimmer=smoothstep(.79,.85,spec)*.16+.58*smoothstep(.966,.972,spec);
  vec3 mirror=reflect(-V,N);
  float pane=dot(mirror,normalize(vec3(.78,.27,-.515)));
  float gleam=smoothstep(.89,.904,pane)*(.28+.72*smoothstep(.974,.981,pane));
  float fleck=smoothstep(.947,.98,bloom(m*1.03))*(1.-smoothstep(.52,1.3,pixelMm));
  col=col*(1.+.029*(bloom(m*.21)-.5)-.32*fleck);
  #ifdef DINNER
    // Glaze pools just under the rim. The painted frieze bends along the
    // twelve lobes, one fine brush stem and two tapering leaves per repeat.
    float phi=12.*a+.39,crest=cos(phi);
    float b=r-(1.93*crest-.24*cos(2.*phi)+.24*sin(3.*a))*pow(clamp((r-119.)/31.,0.,1.),1.5);
    b+=.122*jitter.y;
    float lip=smoothstep(147.7,148.37,b)*smoothstep(15.,20.,h);
    float fine=stripe(b-145.5,.46+.15*jitter.x,pixelMm*.65);
    float hairline=stripe(r-129.5+.14*jitter.y,.48+.16*jitter.x,pixelMm*.68);
    float x=fract(phi/6.2831853+.5)-.5;
    float v=b-136.4;
    float stem=stripe(v+1.83*crest,.29+.115*jitter.x,pixelMm*.66);
    float leaf=0.;
    for(int i=0;i<2;i++){
      float side=float(2*i-1),t=(abs(x)-.056-float(i)*.11)*5.;
      float blade=v+2.35*cos(6.2831853*x)-side*4.35*t;
      leaf=max(leaf,(1.-smoothstep(1.25,1.32+pixelMm,abs(blade)/max(.04,sin(clamp(t,0.,1.)*3.14159))))*step(0.,t)*step(t,1.));
    }
    float berry=1.-smoothstep(1.5,1.66+pixelMm*.5,length(vec2(72.*x,v-.52)));
    float transfer=max(fine,max(hairline,max(leaf,stem*.83)))*stroke*smoothstep(8.,11.,h)*smoothstep(120.,124.,b);
    float pigment=.86+.14*jitter.x+.05*cos(a*91.);
    vec3 glaze=mix(teal,vec3(.011,.077,.081),.5+.5*crest)*(.66+.5*light);
    col=mix(col,glaze,clamp(pigment*max(transfer,lip),0.,.97));
    col=mix(col,ironGold,.82*max(berry*stroke,stripe(b-149.3,.51,pixelMm)*smoothstep(20.,22.,h)));
    vec2 under=mat2(.9934,.11475,-.11475,.9934)*q;
    float contact=max(-48.-under.y,(length((under-vec2(-5.,-42.))*vec2(.89,1.))-99.));
    col*=1.-.14*stripe(r-120.,2.,2.)-.42*(1.-smoothstep(-.35,6.,contact));
    col+=vec3(1.,.89,.65)*(.5*glimmer+.19*gleam)*smoothstep(118.,146.,r);
    col=etch(col,vec3(.08,.035,.02),nib(h-18.,.81)*smoothstep(149.,151.,b)*.76);
  #endif
  #ifdef SAUCER
    // Inner ivory glaze returns over the red clay lip.
    if(r>50.){
      float band=max(stripe(r-75.5+.12*jitter.y,.83,pixelMm),stripe(r-71.8,.26,pixelMm));
      col=mix(col,vec3(.38,.072,.016),.93*band*stroke);
      col=mix(col,ironGold,smoothstep(78.2,79.,r)*.71);
    }else{
      col*=.51+.49*smoothstep(26.,41.,r);
      col+=.52*gleam*step(45.,h);
    }
    col+=vec3(.62,.52,.41)*glimmer;
  #endif
  #ifdef RED_CUP
    float lateral=dot(normalize(q),normalize(vec2(V.z,V.x)+vec2(.00001)));
    float bright=stripe(lateral-.53+.0024*h,.056,.012)*smoothstep(17.,44.,h);
    bright+=stripe(lateral-.633+.0024*h,.016,.009)*smoothstep(34.,40.,h);
    float glint=smoothstep(.84,.92,abs(lateral))*smoothstep(24.,46.,h);
    float gold=max(stripe(h-56.3,.68,pixelMm),stripe(h-54.1,.25,pixelMm));
    col=col*vec3(1.28,1.21,.91)*(.83+.31*smoothstep(19.,56.,h));
    #ifndef LOOP
    col=mix(col,vec3(.975,.574,.201),.92*gold);
    col=mix(col,vec3(.98,.815,.538),smoothstep(61.1,62.2,h));
    col+=vec3(.91,.68,.445)*(.51*bright+.155*glint)*(1.-smoothstep(49.,52.,h));
    col+=vec3(.19,.1,.044)*stripe(h-12.,1.45,.9);
    #endif
    col+=vec3(1.,.775,.51)*(.78*gleam+glimmer);
  #endif
  #ifdef COFFEE
    float noise=bloom(vec3(q*.36,3.))-.5;
    float rim=40.7+.63*sin(4.*a)+.69*cos(a*9.)+.95*noise;
    float crema=smoothstep(rim-2.4,rim+.18,r);
    col=mix(vec3(.067,.017,.008),vec3(.221,.061,.012),smoothstep(17.,41.,r));
    col=mix(col,vec3(.692,.326,.086)*(.96+.49*noise),crema);
    col+=vec3(.4,.185,.064)*smoothstep(.21,.41,noise)*smoothstep(31.,39.,r);
    vec2 w=q+vec2(8.,-21.)+V.xz*8.;
    w.x+=.32*w.y+.48*sin(w.y*.72);
    w.y+=.014*w.x*w.x+.25*sin(.75*w.x);
    float paneShape=max(abs(w.x)/16.,abs(w.y)/8.);
    float reflection=(1.-smoothstep(.80,1.09,paneShape))*smoothstep(.68,1.56,abs(w.x-3.))*smoothstep(-8.,7.,w.y+5.);
    col+=vec3(.468,.353,.213)*reflection+.74*stripe(r-41.9,.51,pixelMm)*smoothstep(.4,.71,sin(a*3.));
    col+=vec3(.9,.71,.38)*(1.-smoothstep(1.,2.,length((w-vec2(18.,5.))*vec2(.65,1.))));
  #endif
 }
#endif
#ifdef PLATED
 {
  vec3 localPos=(toObject*vec4(pos,1.)).xyz;
  vec3 p=vec3(localPos.x,-localPos.z,localPos.y-.010)*1000.;
  float dust=bloom(.49*p)-.5;
  ${fruitFlesh}
  ${preserves}
  #ifdef NUT
   edge=.29;col*=(.71+.49*smoothstep(.18,.54,facing));
  #endif
  #ifdef CREAM
   float x=.9934*p.x-.11475*p.y,y=.11475*p.x+.9934*p.y;
   float swipe=y-6.*sin(x*.031)-.026*x;
   float trail=smoothstep(.73,.94,cos(swipe*.39+.44*dust))*(.6+.4*sin(x*.17));
   col*=vec3(1.02,1.06,.82)*(.93+.22*dust+.085*sin(swipe*1.84));
   col+=vec3(.224,.179,.056)*(trail+.76*smoothstep(.91,.971,spec))*max(.08,light);
   col*=.64+.36*smoothstep(20.,24.,p.z-.040*x);
   col*=1.-.47*smoothstep(.32,.4,dust);
   edge=.44;
  #endif
  #ifdef FRUIT
   float glaze=.23*smoothstep(.86,.88,spec)+.51*smoothstep(.965,.98,spec);
   col*=vec3(1.15,1.058,1.08)*(.77+.23*smoothstep(22.,30.,p.z));
   #ifdef PEEL
    col*=1.+.18*dust+.23*sin(.47*p.x+.12*p.z);
    col+=vec3(.048,.029,.071)*smoothstep(.35,.75,1.-facing);
   #endif
   #if !defined(PEEL) && !defined(SEEDS)
    col*=vec3(.97,.76,.64)*(.98+.1*dust);
    glaze*=.36;
   #endif
   #ifdef SEEDS
    vec2 pulp=(vMapUv-.5)/.475;
    float a=atan(pulp.y,pulp.x);
    float r=length(pulp)+.018*sin(7.*a)+.04*dust;
    float strands=sin(a*47.+1.6*sin(11.*a)+1.45*sin(10.*r+4.*a));
    float core=length(vec2(pulp.x+.054*sin(16.*pulp.y),.41*pulp.y));
    float split=1.-smoothstep(.029,.109,core+.046*dust);
    float veil=smoothstep(.39,.81,r+.065*strands+.036*cos(19.*a));
    col*=vec3(.91,.62,.65)*(.91+.25*dust);
    col=mix(col,vec3(.995,.398,.194),.65*veil);
    col+=vec3(.31,.123,.062)*smoothstep(.61,.97,strands)*smoothstep(.14,.59,r);
    col=mix(col,vec3(.123,.005,.018),.78*split);
    col+=vec3(.36,.15,.044)*smoothstep(.26,.42,dust);
    glaze*=.17;
    glaze+=.31*smoothstep(.29,.43,dust);
   #endif
   col+=vec3(.78,.53,.3)*glaze;
  #endif
  ${lastTouches}
 }
#endif
`
