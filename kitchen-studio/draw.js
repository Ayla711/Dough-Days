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
   if(name==='tex_sugar'||name==='tex_salt'||name==='tex_cork')defs.CRYSTALS=1
   mat.customProgramCacheKey=()=>'ink-kitchen-14'
   mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,u,{weight:{value:weight},kind:{value:name==='dish'?0:name==='pat'?1:2},halfBlock:{value:src.userData.half||V()},foot:{value:key==='Salt'?new T.Vector3(.835,-.132,.051):new T.Vector3(.695,-.176,.066)},glaze:{value:/^(milk|enamel|dish|clay|brass|steel|948241)$/.test(name)?1:0}})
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
       vec3 delta=halfBlock-abs(localBlock);
       float up=step(delta.y,min(delta.x,delta.z));
       float flank=(1.-up)*step(delta.x,delta.z);
       // Only the bisector of a rounded corner gets one line.
       vec3 localN=vec3(flank,up,1.-flank-up)*sign(localBlock);
       float a=kind>.5&&kind<1.5?-.07:-.21;
       localN.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*localN.xz;
       formN=mat3(viewMatrix)*localN;
       if(kind>.5){
        float lid=smoothstep(.54,.92,N.y);
        col*=1.+lid*.097-(1.-lid)*.066-.14*(1.-smoothstep(.0,.004,localBlock.y+halfBlock.y));
        float sideDist=min(delta.x,delta.z),bevel=kind>1.5?.008:.003;
        float lip=1.-smoothstep(.00015,.00034+clamp(fwidth(sideDist),.00006,.00145)*.64,abs(sideDist-.7*bevel));
        col+=vec3(.135,.089,.034)*lid*lip*smoothstep(-.37,.43,sin(dot(localBlock.xz,vec2(117.,95.)))+.54*cos(dot(localBlock.xz,vec2(46.,135.))));
       }else edge=.62;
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
          vec3 b=i==0?vec3(.695,-.176,.066):vec3(.835,-.132,.051);
          vec2 rel=(pos.xz-b.xy)/b.z;
          float r=length(rel);
          col*=1.-vec3(.82,.91,.98)*(.48*(1.-smoothstep(.84,1.035,r))+.31*(1.-smoothstep(.68,1.50,length(rel+.085*ray.xz))));
        }
       }
     #endif
     #ifdef CRYSTALS
       col=mix(col,diffuseColor.rgb*vec3(.96,.92,.82),.58);
       col*=mix(vec3(.84,.76,.68),vec3(1.09,1.04,1.),smoothstep(.44,.94,N.y));edge=.17;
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
     outgoingLight=col;
     #ifdef CLEAR_WALL
       vec2 rel=(pos.xz-foot.xy)/foot.z;
       float h=(pos.y-.90)/(foot.z*2.47);
       float sx=dot(rel,normalize(vec2(-V.z,V.x)));
       float side=1.-smoothstep(.06,.45,facing);
       float stroke=(1.-smoothstep(.013,.029,abs(sx+.853)))*smoothstep(.05,.15,h)*(1.-smoothstep(.59,.78,h));
       float dash=(1.-smoothstep(.028,.069,abs(sx-.795)))*smoothstep(.39,.53,h)*(1.-smoothstep(.62,.72,h));
       float shine=stroke+dash+.76*smoothstep(.23,.71,abs(N.y))+.47*side;
       float rim=1.-smoothstep(.01,.1,facing);
       outgoingLight=mix(vec3(1.,.88,.61),vec3(.14,.057,.025),rim);
       diffuseColor.a=clamp(.028+.84*shine+.65*rim,.0,.95);
       geom=vec4(normal.xy*.5+.5,k,.065+.6*rim);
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
