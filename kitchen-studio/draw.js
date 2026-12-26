import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {bouquetOcclusion} from './occlusion.js'
const V=(...v)=>new T.Vector3(...v)
const groupIds={Butter:.93,Board:.44,Pin:.91,Bread:.91,Tartine:.84,Remainder:.91,Window:.52,Tea:.64,Sugar:.7,Salt:.7}
export function paint(gltf,meta,scene,renderer){
 const sunRay=V(meta.sun[0],meta.sun[2],-meta.sun[1]),groups={},bounds={}
 const u={ray:{value:sunRay},flowerShade:{value:null},area:{value:null}}
 gltf.scene.updateMatrixWorld(true)
 for(const key of Object.keys(meta.parts)){
  const by=new Map(),group=new T.Group()
  gltf.scene.getObjectByName(key).traverse(o=>{
   if(!o.isMesh)return
   const mat=o.material,name=mat.name
   let g=o.geometry.clone().applyMatrix4(o.matrixWorld)
   for(let k of Object.keys(g.attributes))if(!['position','normal','uv'].includes(k))g.deleteAttribute(k)
   if(!mat.map)g.deleteAttribute('uv')
   if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i))
   if(key==='Butter'){
    g.setAttribute('blockPos',o.geometry.attributes.position)
    o.geometry.computeBoundingBox();mat.userData.half=o.geometry.boundingBox.getSize(V()).multiplyScalar(.5)
   }
   if(!by.has(mat))by.set(mat,[])
   by.get(mat).push(g)
  })
  for(const [src,items] of by){
   const geo=mergeGeometries(items),name=src.name,glass=name==='glass'
   const mat=new T.MeshLambertMaterial({color:src.color,map:src.map,side:glass?T.FrontSide:T.DoubleSide,transparent:glass,depthWrite:!glass})
   if(mat.map)mat.map.anisotropy=4
   mat.shadowSide=key==='Camomile'||key==='Room'?T.DoubleSide:T.BackSide
   let weight=groupIds[key]||.56
   if(/Worktop|Side|Room|Sink/.test(key))weight=.41
   if(key==='Camomile')weight=.49
   if(/wheat|efd49b|dabe82/.test(name))weight=.13
   const defs=mat.defines={...mat.defines}
   if(key==='Camomile')defs.BLOOMS=1
   if(key==='Butter')defs.BUTTER=1
   if(key==='Linen'||name==='tex_kneading')defs.GROUND=1
   if(name==='tex_maple')defs.SIDE=1
   if(key==='Vista')defs.SKY=1
   if(glass)defs.CLEAR_WALL=1
   if(/^tex_tag/.test(name))defs.TAG=1
   if(key==='Pin')defs.TURNED=1
   if(/tex_dough|tex_crumb/.test(name))defs.SOFT_CRUMB=1
   if(name==='tex_sugar'||name==='tex_salt')defs.CRYSTALS=1
   if(name==='tex_cork')defs.CORK=1
   if(name==='tex_towel')defs.TOWEL=1
   mat.customProgramCacheKey=()=>'ink-kitchen-14'
   mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,u,{weight:{value:weight},kind:{value:name==='dish'?0:name==='pat'?1:2},halfBlock:{value:src.userData.half||V()},foot:{value:key==='Salt'?new T.Vector3(.835,-.132,.0516):new T.Vector3(.695,-.176,.066)},glaze:{value:/^(milk|enamel|dish|clay|brass|steel|948241)$/.test(name)?1:0}})
    s.vertexShader=`varying vec3 pos;
    #ifdef BLOOMS
    attribute float canopy;varying float covered;
    #endif
    #ifdef BUTTER
    attribute vec3 blockPos;varying vec3 localBlock;
    #endif
    `+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    pos=position;
    #ifdef BLOOMS
    covered=canopy;
    #endif
    #ifdef BUTTER
    localBlock=blockPos;
    #endif`)
    s.fragmentShader=`layout(location=1) out highp vec4 geom;
      varying vec3 pos;
      uniform vec3 ray,halfBlock,foot;
      uniform float weight,glaze,kind;
      uniform vec4 area;uniform sampler2D flowerShade;
      #ifdef BUTTER
      varying vec3 localBlock;
      #endif
      #ifdef BLOOMS
      varying float covered;
      #endif
      `+s.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 N=inverseTransformDirection(normal,viewMatrix);
     vec3 V=inverseTransformDirection(isOrthographic?vec3(0.,0.,1.):normalize(vViewPosition),viewMatrix);
     float ndl=dot(N,ray),facing=max(0.,dot(N,V));
     float k=clamp(reflectedLight.directDiffuse.r/max(.001,diffuseColor.r)*1.13826,0.,1.);
     float top=smoothstep(-.09,.92,N.y),light=smoothstep(.045,.13,k);
     float soft=.036+min(.06,fwidth(ndl))*.44;
     float mid=smoothstep(.36-soft,.36+soft,k),high=smoothstep(.78-soft,.78+soft,k);
     vec3 tint=mix(vec3(.545,.416,.365),vec3(.676,.578,.524),top);
     tint=mix(tint,vec3(.893,.728,.579),light);
     tint=mix(tint,vec3(1.13,.953,.736),mid);
     tint=mix(tint,vec3(1.243,1.105,.91),high);
     vec3 col=diffuseColor.rgb*mix(tint,vec3(.55,.48,.43)+vec3(.819,.705,.61)*k,.21);
     col*=1.-.084*(1.-smoothstep(.07,.52,facing))-.035*(1.-top);
     vec3 hv=normalize(V+ray);float spec=dot(hv,N);
     col+=vec3(1.,.94,.78)*glaze*(.093*smoothstep(.91,.917,spec)+.24*smoothstep(.98,.99,spec))*light;
     vec3 formN=normal;float edge=weight;
     #ifdef BUTTER
       // One colour decision and one crease per change of face. A grazing or hidden
       // face on the far side of a bevel must not create an extra interior line.
       vec3 delta=halfBlock-abs(localBlock);
       float a=kind>.5&&kind<1.5?-.07:-.21;
       mat2 rot=mat2(cos(a),-sin(a),sin(a),cos(a));
       vec3 eye=V;eye.xz=transpose(rot)*eye.xz;
       vec3 span=delta-delta.yzx;
       vec3 px=max(vec3(.000001),sqrt(dFdx(span)*dFdx(span)+dFdy(span)*dFdy(span)));
       delta+=.011*(1.-smoothstep(.03,.17,eye*sign(localBlock)));
       float up=step(delta.y,min(delta.x,delta.z));
       float flank=(1.-up)*step(delta.x,delta.z);
       vec3 localN=vec3(flank,up,1.-flank-up)*sign(localBlock);
       localN.xz=rot*localN.xz;
       // Antialias the single bisector in screen pixels, independent of bevel width.
       vec3 gap=delta.xyz-delta.yzx;
       vec3 stroke=1.-smoothstep(vec3(.19),vec3(1.23),abs(gap)/px);
       vec3 nearEdge=step(max(delta,delta.yzx),delta.zxy+px*.54);
       vec3 visible=smoothstep(.058,.21,eye*sign(localBlock));
       stroke*=nearEdge*visible*visible.yzx;
       float seam=max(stroke.x,max(stroke.y,stroke.z));
       formN=mat3(viewMatrix)*localN;
       // Blend in the flat face colour instead of outlining a specular bevel.
       float sunAmount=clamp(k/max(.16,ndl),0.,1.)*max(0.,dot(localN,ray));
       vec3 cream=mix(vec3(.59,.48,.39),vec3(.78,.685,.565),up);
       cream*=1.-.127*flank;
       col=diffuseColor.rgb*(cream+smoothstep(.06,.49,sunAmount)*vec3(.47,.44,.31));
       col*=.963+.037*max(0.,dot(N,V));
       if(kind>.5){
         col*=1.-.135*(1.-smoothstep(0.,.0023,localBlock.y+halfBlock.y));
       }
       col=mix(col,vec3(.117,.046,.018),seam*(kind>.5?.69:.45));
       edge=1.;
     #endif
     #ifdef BLOOMS
       col*=vec3(1.065,1.047,1.02)-vec3(.46,.52,.54)*(.6*smoothstep(.19,.89,covered)+.4*covered);
     #endif
     #ifdef GROUND
       col*=1.-vec3(.82,.92,.98)*texture2D(flowerShade,(pos.xz-area.xy)/area.zw).r*smoothstep(.38,.96,N.y);
     #endif
     #ifdef TURNED
       vec3 rel=pos-vec3(.244,.93,-.052);
       float x=dot(rel,vec3(.663,0.,.749)),y=atan(rel.y,dot(rel,vec3(.749,0.,-.663)));
       float grain=sin(y*44.+.98*sin(x*21.)+.4*cos(y*48.+x*13.));
       col*=1.+.027*grain+.021*sin(y*17.-x*20.);
       if(abs(x)>.121)edge=.57;
     #endif
     #ifdef SIDE
       if(N.y>.9){
        for(int i=0;i<2;i++){
          vec3 b=i==0?vec3(.695,-.176,.066):vec3(.835,-.132,.0516);
          vec2 rel=(pos.xz-b.xy)/b.z;
          float r=length(rel);
          col*=1.-vec3(.85,.94,.98)*(.54*(1.-smoothstep(.911,1.093,r))+.385*(1.-smoothstep(.67,1.55,length(rel+.085*ray.xz))));
        }
       }
     #endif
     #ifdef CRYSTALS
       float plane=smoothstep(.23,.82,N.y);
       float grains=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
       float salt=step(foot.z,.06);
       vec3 base=mix(diffuseColor.rgb, mix(vec3(.764,.416,.153),vec3(.982,.828,.579),salt),.51);
       vec2 dr=(pos.xz-foot.xy)/foot.z;
       float shade=(1.-smoothstep(.64,.99,length(dr-vec2(.08,-.53))))*plane;
       col=base*(mix(vec3(.934,.873,.775),vec3(1.08,1.092,1.19)-salt*.138,plane)+.058*grains);
       col*=(.962+.038*facing)*(1.-shade*vec3(.073,.093,.107));edge=.16;
     #endif
     #ifdef CORK
       col=diffuseColor.rgb*mix(vec3(.63,.58,.56),vec3(1.16,1.14,1.),smoothstep(.28,.87,N.y));
       col*=.934+.215*k+.052*facing;edge=.63;
     #endif
     #ifdef TOWEL
       float softSky=dot(N,normalize(vec3(.57,1.,-.38)));
       col*=.845+.235*smoothstep(.28,.91,softSky);
       col*=1.-.09*(1.-smoothstep(.35,.69,softSky));
       edge=.45;
     #endif
     #ifdef SOFT_CRUMB
       col*=1.045;edge=.65;
     #endif
     #ifdef TAG
       col=mix(col,diffuseColor.rgb*vec3(1.,.937,.85),.87);edge=.4;
     #endif
     #ifdef SKY
       col=vec3(1.1,.96,.78);
     #endif
     geom=vec4(formN.xy*.5+.5,k,edge);
     #ifdef BUTTER
       geom.z=.17+.31*kind;
     #endif
     outgoingLight=col;
     #ifdef CLEAR_WALL
       // Cylindrical, view-relative window reflections. Back glass stays transparent.
       vec2 rel=(pos.xz-foot.xy)/foot.z;
       float h=(pos.y-.9)/(foot.z>.06?.165:.1175);
       vec2 eye=V.xz/max(.001,length(V.xz));
       float sx=dot(rel,vec2(eye.y,-eye.x)),along=dot(rel,eye);
       float front=smoothstep(-.06,.28,along),ra=length(rel);
       float side=smoothstep(.69,.986,abs(sx));
       float aa=clamp(fwidth(h)*.73,.001,.018);
       float blurX=clamp(fwidth(sx)*.58,.002,.036);
       float body=smoothstep(.028,.071,h)*(1.-smoothstep(.698,.795,h));
       float arch=1.-smoothstep(.697,.789,h);
       float curve=smoothstep(.638,.803,h);
       float drift=.005*sin(11.*h+sx*3.)+.002*sin(42.*h);
       float x=sx+drift;
       float seam=1.-smoothstep(.001,.004+aa,abs(h-.806));
       float neck=smoothstep(.77,.859,h)*(1.-smoothstep(.893,.925,h));

       float footrim=1.-smoothstep(.001,.005+aa,abs(h-.011));
       float heel=smoothstep(.028,.055,h)*(1.-smoothstep(.052,.107,h));
       float line=1.-smoothstep(.002,.006+aa,abs(h-.864));
       float lip=1.-smoothstep(.001,.005+aa,abs(h-.922));
       float ink=max(max(.72*lip,.58*seam),max(.56*line,footrim))*front;
       ink=max(ink,.87*(1.-smoothstep(.01,.12,facing)));
       // Thin warm outline at the shoulder and outer wall, including the unfilled part.
       ink=max(ink,body*(1.-smoothstep(.001,.008+blurX,abs(abs(sx)-ra+.006)))*.89);
       float shade=smoothstep(.65,.81,h)*(1.-smoothstep(.81,.854,h));
       float border=(1.-smoothstep(.001,.005+blurX,abs(abs(sx)-ra+.004)))*smoothstep(.012,.052,h);
       ink=max(ink,border);
       ink=max(ink,smoothstep(.82,.995,abs(sx))*.21);
       // Keep the inner wall lighter than the outer silhouette.
       ink*=mix(.45,1.,smoothstep(.51,.68,along));
       ink=max(ink,.82*border*(1.-.43*shade));
       ink=max(ink,.87*footrim*front);
       float white;
       float edgeL=abs(x+.952-.143*curve);
       float edgeR=abs(x-.907+.123*curve);
       float beamL=(1.-smoothstep(.012,.019+blurX,edgeL))*smoothstep(.40,.597,h)*arch;
       float beamR=(1.-smoothstep(.014,.026+blurX,edgeR))*smoothstep(.31,.54,h)*arch;
       white=max(beamL,beamR);
       float leftFoot=1.-smoothstep(.012,.027+blurX,abs(x+.933));
       float rightFoot=1.-smoothstep(.015,.029+blurX,abs(x-.912));
       white=max(white,max(.53*leftFoot,rightFoot)*smoothstep(.038,.08,h)*(1.-smoothstep(.234,.294,h)));
       white=max(white,.82*leftFoot*smoothstep(.083,.104,h)*(1.-smoothstep(.13,.15,h)));
       white=max(white,(1.-smoothstep(.004,.015+blurX,abs(x-.924)))*smoothstep(.304,.314,h)*(1.-smoothstep(.337,.351,h)));
       float shoulder=1.-smoothstep(.77,1.04,length(vec2((x+.758+curve*.038)/.034,(h-.72)/.020)));
       float fleck=1.-smoothstep(.67,1.16,length(vec2((x+.694)/.014,(h-.686)/.011)));
       float spark=1.-smoothstep(.73,1.05,length(vec2((x-.810+curve*.068)/.041,(h-.718)/.024)));
       white=max(white,max(max(shoulder,fleck),spark));
       float accent=(1.-smoothstep(.003,.008+blurX,abs(x-.817+.021*curve)))*smoothstep(.56,.595,h)*(1.-smoothstep(.649,.688,h));
       ink=max(ink,accent*front*.9);
       float breakL=smoothstep(-.98,-.8,sx)*(1.-smoothstep(-.42,-.28,sx));
       float breakR=smoothstep(.18,.89,sx);
       float strips=.31+.93*breakL+.75*breakR;
       float zone=step(.06,foot.z);
       white=max(white,(.7+.3*zone)*smoothstep(.941,.96,abs(x))*(1.-smoothstep(.982,.996,abs(x)))*smoothstep(.071,.11,h)*(1.-smoothstep(.217,.266,h)));
       white=max(white,(.22+.41*breakL+.49*breakR)*(1.-smoothstep(.003,.007+aa,abs(h-.891))));
       white=max(white,strips*(1.-smoothstep(.003,.008+aa,abs(h-.841))));
       white=max(white,(.07+breakL+breakR)*(1.-smoothstep(.003,.009+aa,abs(h-.025))));
       float wash=.045+.14*side+.30*heel+.21*neck+.095*max(0.,N.y)+.16*shade;
       wash+=.19*smoothstep(.4,.57,h)*(1.-smoothstep(.705,.80,h));
       wash+=.15*curve*(1.-smoothstep(.81,.90,h));
       wash+=.158*(1.-smoothstep(.022,.042+blurX,abs(x+.73+.03*curve)))*body;
       // Permit a faint second wall behind the stopper, never an opaque white stripe.
       white*=front*min(1.,length(V.xz)*1.45);
       outgoingLight=mix(mix(vec3(.872,.564,.272)*(1.-.42*shade-.39*neck-.32*heel),vec3(.058,.021,.008),min(1.,1.15*ink)),vec3(1.06,.96,.68),min(1.,white));
       diffuseColor.a=clamp(wash*(.32+.68*front)+.9*ink+.96*white,0.,.985);
       geom=vec4(0.);
     #endif
     #include <opaque_fragment>`)
   }
   const mesh=new T.Mesh(geo,mat)
   mesh.castShadow=key!=='Vista'&&!glass&&!name.startsWith('tex_tag_')
   mesh.receiveShadow=true;mesh.userData.key=key;group.add(mesh)
  }
  scene.add(group);groups[key]=group;bounds[key]=new T.Box3().setFromObject(group)
 }
 const ao=bouquetOcclusion(groups,bounds,sunRay)
 u.area.value=ao.area;u.flowerShade.value=ao.tex
 const sun=new T.DirectionalLight(0xffe5b8,2.76)
 scene.add(sun,sun.target,new T.AmbientLight(0xfff5ee,2))
 sun.castShadow=true
 const shadow=sun.shadow;shadow.mapSize.set(2048,2048);shadow.bias=-.000035;shadow.normalBias=.00072;shadow.radius=1.52;shadow.autoUpdate=false
 function relight(p,r){
  sun.position.copy(p).addScaledVector(sunRay,6);sun.target.position.copy(p)
  Object.assign(shadow.camera,{left:-r,right:r,top:r,bottom:-r,near:1,far:11})
  shadow.camera.updateProjectionMatrix();shadow.needsUpdate=true
 }
 return {groups,bounds,relight,sunRay}
}
