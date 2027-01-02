import {neighbourhood} from './neighbourhood.js'
import {atmosphere,softenTwilight} from './daylight.js'
import {miseShader} from './mise.js'
import {strawberryPaint,sculptSkin} from './berry.js'
import {finishId} from './menu.cjs'
import {finishing} from './finishing.js'
import {freshCuts} from './food.js'
import {breakfast,decorate} from './breakfast.js'
import {millwork} from './kitchenFinish.js'
import {surfaceTools,rawDough,casserole} from './finish.js'
import {windowFilter,windowExposure,windowTint} from './windowLight.js'
import {brush} from './brush.js'
import {prepareEdges,focusFalloff,timberMotion,joinery} from './joinery.js'
import {areas,structure,crease} from './outlines.js'
import {pen,pantryMaterial,mouth,rimColour,groundSeat} from './pantry.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {bouquetOcclusion,servingOcclusion} from './occlusion.js'
const V=(...v)=>new T.Vector3(...v)
const groupIds={Butter:.93,Board:.44,Pin:.91,Bread:.91,Tartine:.84,Remainder:.91,Window:.52,Tea:.64,Sugar:.7,Salt:.7}
export function paint(gltf,meta,scene,renderer,street){
 const sunRay=V(meta.sun[0],meta.sun[2],-meta.sun[1]),groups={},bounds={}
 const u={ddWeather:{value:new T.Vector3()},twilight:{value:new T.Vector3()},ddTime:{value:new T.Vector4(-1,0,1,0)},flavoured:{value:0},bran:{value:0},shadowSpan:{value:new T.Vector2()},coveredPot:{value:1},focus:{value:1},pixelSize:{value:1},sheetScale:{value:1},ray:{value:sunRay},tableHeight:{value:0},flowerShade:{value:null},area:{value:null}}
 const frames=['lift','companion'].map((key,i)=>{
  const lift=new T.Matrix4().set(...meta.parts.Tartine[key].flat())
  return {slice:i+1,lift,flat:lift.clone().invert(),powdered:{value:0}}
 })
 const identity=new T.Matrix4()
 const exterior=neighbourhood(u,street)
 gltf.scene.updateMatrixWorld(true)
 for(const id of Object.keys(meta.parts)){
  if(id==='Vista'){
   groups[id]=exterior.pane
   scene.add(exterior.pane)
   bounds[id]=new T.Box3().setFromObject(exterior.pane)
   continue
  }
  const key=id==='PinServe'?'Pin':id
  const source=gltf.scene.getObjectByName(id)
  // Batches store world-space vertices. Recover the object's local space
  // so the ceramic transfers, knife strokes in the spread and grain turn with it.
  const toObject=source.matrixWorld.clone().invert()
  const by=new Map(),group=new T.Group()
  source.traverse(o=>{
   if(!o.isMesh)return
   // Blender exports the ground seat as a second primitive. Keep both
   // regions in the same transparent draw so they sort as one vessel.
   // A handle is the same ceramic as the vessel, but must retain its
   // outline where the two overlap. glTFLoader sanitizes spaces in names.
   const handle=/^(Cast[ _]loop[ _]ear|Teacup[ _]handle)/.test(o.userData.name||o.name)
   const basin=key==='Sink'&&(o.userData.name||o.name)==='Basin'
   const mat=o.material,slot=key==='Tea'&&mat.name==='milk'&&o.parent.name.startsWith('Teacup')?'inner':basin?'basin':handle?'loop':mat.name==='frostedRim'?'glass':mat.name
   let g=o.geometry.clone().applyMatrix4(o.matrixWorld)
   for(let k of Object.keys(g.attributes))if(!['position','normal','uv'].includes(k))g.deleteAttribute(k)
   if(key==='Tartine'&&freshCuts.includes(slot))g.setAttribute('foodUV',g.attributes.uv)
   if(!mat.map)g.deleteAttribute('uv')
   if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i))
   if(key==='Butter'){
    g.setAttribute('blockPos',o.geometry.attributes.position)
    o.geometry.computeBoundingBox();mat.userData.half=o.geometry.boundingBox.getSize(V()).multiplyScalar(.5)
   }
   // A painted transfer should hug the wall, including at a grazing angle.
   // Project the raised construction mesh onto the two flanks in bread.py.
   if(key==='Bowl'&&/^(efd49b|dabe82)$/.test(slot)){
    const verts=g.getAttribute('position')
    for(let i=0;i<verts.count;i++){
     const x=verts.getX(i),z=verts.getZ(i)-.102,h=verts.getY(i)-.955
     const r=.12418+h*(h<0?17/23:8/17)
     const scale=r/Math.hypot(x,z)
     verts.setX(i,x*scale);verts.setZ(i,z*scale+.102)
    }
   }
   if(slot==='tex_dough'){
    const fold=o.geometry.getAttribute('uv1')
    if(!fold)throw new Error('Missing dough fold coordinates')
    g.setAttribute('fold',fold)
   }
   const joint=prepareEdges(T,g,o)
   const rail=joint&&['sage','recess','stone'].includes(slot)&&g.attributes.edgeSize.getX(0)>g.attributes.edgeSize.getY(0)
   const batchId=rail?slot+'-cross':joint?slot+'-joinery':slot
   const topping=o.userData.topping||o.parent.userData.topping
   if(slot==='berrySkin'&&topping==='garnish:strawberry')g=sculptSkin(g)
   // Blender puts extras on the parent of a multi-material GLB mesh.
   // Keep each side of an overlap separate even for two identical crusts.
   const band=o.userData.cutId||o.parent.userData.cutId||0
   // The second heel is an untagged multi-material mesh. Its fruit
   // carries a recipe id, but the bread itself stays visible in every recipe.
   let frame
   if(key==='Tartine'){
    if(topping?.startsWith('second:')||[o,o.parent].some(n=>/^End[ _]slice$/.test(n.userData.name||n.name)))frame=frames[1]
    else if(o.userData.onToast||o.parent.userData.onToast)frame=frames[0]
   }
   const bucket=[batchId,topping,band,frame?.slice].join('|')
   if(!by.has(bucket))by.set(bucket,{src:mat,items:[],joint,topping,slot:batchId,band,frame})
   const batch=by.get(bucket)
   if(slot===mat.name)batch.src=mat
   batch.items.push(g)
  })
  if(key==='Sheet'){
   for(const slot of ['smear','scatter']){
    by.set(slot,{src:{name:slot,color:new T.Color(0xffffff),map:null,userData:{}},slot,prep:true})
   }
  }
  if(key==='Tartine'){
   for(const frame of frames)for(const [slot,color] of [['maple',0xc46a13],['powder',0xfff9ed]]){
    by.set(finishId(slot,frame.slice),{src:{name:slot,color:new T.Color(color),map:null,userData:{}},slot,finish:slot,frame})
   }
  }
  for(const {src,items,joint,topping,slot,finish,band,frame,prep} of by.values()){
   const geo=finish||prep?new T.BufferGeometry():mergeGeometries(items),name=src.name,glass=name==='glass'
   // Blend only the near wall of the syrup. Double-sided translucency
   // paints the same liquid twice and darkens the thin hanging threads.
   const clear=glass||finish==='maple'
   const mat=new T.MeshLambertMaterial({color:src.color,map:src.map,side:clear?T.FrontSide:T.DoubleSide,transparent:clear,depthWrite:!clear})
   if(mat.map)mat.map.anisotropy=4
   mat.shadowSide=key==='Camomile'||key==='Room'?T.DoubleSide:T.BackSide
   let weight=groupIds[key]||.56
   if(/Worktop|Side|Room|Sink/.test(key))weight=.41
   if(key==='Camomile')weight=.49
   if(/wheat|efd49b|dabe82/.test(name))weight=.13
   const defs=mat.defines={...mat.defines}
   if(slot==='scatter'){defs.SCATTER=1;mat.vertexColors=true}
   if(key==='Sheet'&&slot==='tex_dough')defs.SHEET_SKIN=1
   const original=frame?.flat||identity
   const area=areas(key,slot)
   if(band)defs.CUT_ID=band
   if(name==='steel'&&(key==='KnifeServe'||key==='KnifeSlice'))defs.USED_BLADE=1
   breakfast(key,name,slot,defs)
   const fullBerry=topping==='garnish:strawberry'
   const painted=fullBerry&&name==='berrySkin'?strawberryPaint():null
   if(painted)defs.WHOLE_BERRY=1
   if(fullBerry&&/^calyx/.test(name))defs.SEPAL=1
   const flake=['crumbRusk','crumbFlake','crumbSoft'].includes(name)
   if(frame&&!finish&&!flake&&!topping?.startsWith('herb:'))defs.DUSTABLE=1
   if(joint)defs.JOINERY=1
   if(['sage','recess','stone','bead','baseboard','trim','8d937b'].includes(name)){
    defs.CUPBOARD=1
    if(items[0].attributes.edgeSize?.getX(0)>items[0].attributes.edgeSize?.getY(0))defs.CROSS_GRAIN=1
   }
   if(name==='smoke')defs.RANGE_GLASS=1
   if(['Oven','Hob','Sink','Towel','Worktop','Side'].includes(key)){
    if(['steel','brass','polished','cf9851','oldbrass'].includes(name))defs.HARDWARE=1
    if(name==='steel')defs.PEWTER=1
    if(['enamel','ovenFace','milk'].includes(name))defs.RANGE_TOP=1
    if(name==='trivet'||name==='burner')defs.GRATE=1
   }
   if(joint&&key==='Window')defs.WINDOW_WOOD=1
   if(key==='Bowl'&&/^(efd49b|dabe82)$/.test(name))defs.TRANSFER=1
   if(name==='bd793b')defs.ENDGRAIN=1
   if(joint&&key==='Room')defs.GLAZE_TILE=1
   if(key==='Camomile')defs.BLOOMS=1
   if(key==='Butter')defs.BUTTER=1
   if(key==='Linen'||name==='tex_kneading')defs.GROUND=1
   if(name==='tex_kneading'||name==='tex_maple')defs.COUNTER=1
   if(name==='tex_maple')defs.SIDE=1
   if(glass)defs.CLEAR_WALL=1
   if(key==='Sugar'||key==='Salt')defs.PANTRY=1
   if(/^tex_tag/.test(name))defs.TAG=1
   if(key==='Pin')defs.TURNED=1
   if(name==='tex_dough')defs.RAW=1
   if(key==='Rise')defs.PROOF=1
   if(key==='Fresh')defs.FRESH=1
   if(['Press','Rolling','Sheet'].includes(key))defs.PRESSED=1
   if(['Roll','Fold'].includes(key))defs.LAYERED=1
   if(['Round','Oval'].includes(key))defs.TAUT=1
   if(key==='Pot'||key==='PotLid'){
    defs.CAST=1
    if(slot==='loop')defs.CAST_EAR=1
    else if(name==='brass')defs.CAST_BRASS=1
    else if(name==='iron')defs.CAST_IRON=1
    else if(name==='milk')defs.CAST_INNER=1
    else if(key==='PotLid')defs.CAST_LID=1
   }
   if(/^tex_crumb/.test(name))defs.SOFT_CRUMB=1
   if(/^tex_crumb(Loaf|Back|Front|Pass[1-4])$/.test(name))defs.CUT_BREAD=1
   if(name==='tex_country')defs.BAKED=1
   if(name==='tex_sugar'||name==='tex_salt')defs.CRYSTALS=1
   if(name==='tex_cork')defs.CORK=1
   if(name==='tex_towel')defs.TOWEL=1
   const profile=defs.CAST?null:structure(key,slot)
   mat.customProgramCacheKey=()=>'ink-kitchen-152-window-'+(profile||'plain')
   mat.onBeforeCompile=s=>{
    if(defs.DUSTABLE)s.uniforms.powdered=frame.powdered
    Object.assign(s.uniforms,u,painted,{toObject:{value:toObject.clone().multiply(original)},inkArea:{value:new T.Vector4(...area)},weight:{value:weight},kind:{value:name==='dish'?0:name==='pat'?1:2},halfBlock:{value:src.userData.half||V()},foot:{value:key==='Salt'?new T.Vector3(.835,-.132,.0516):new T.Vector3(.695,-.176,.066)},glaze:{value:/^(milk|enamel|dish|clay|brass|steel|948241)$/.test(name)?1:0}})
    s.vertexShader=`varying vec3 pos;
    #ifdef SCATTER
    attribute vec3 morsel;varying vec3 patina;
    #endif
    #ifdef FILL_COAT
    attribute vec3 pasteForm;varying vec3 deposit;
    #endif
    #ifdef MAPLE
    attribute vec4 section;attribute vec3 pourAxis;
    varying vec4 stream;varying vec3 axis;
    #endif
    #ifdef CUT_FRUIT
    attribute vec2 foodUV;varying vec2 cutUv;
    #ifdef WHOLE_BERRY
    attribute vec3 hullNormal,skinAxis;
    varying vec3 berryHull,berryAxis;
    #endif
    #endif
    #ifdef RAW
    attribute vec2 fold;varying vec2 tuck;
    #endif
    #ifdef JOINERY
    attribute vec4 localEdge,edgeSize;varying vec4 corner,extent;
    #endif
    #ifdef BLOOMS
    attribute float canopy;varying float covered;
    #endif
    #ifdef BUTTER
    attribute vec3 blockPos;varying vec3 localBlock;
    #endif
    `+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    pos=position;
    #ifdef SCATTER
    patina=morsel;
    #endif
    #ifdef FILL_COAT
    deposit=pasteForm;
    #endif
    #ifdef WHOLE_BERRY
    berryHull=hullNormal;berryAxis=skinAxis;
    #endif
    #ifdef MAPLE
    stream=section;axis=pourAxis;
    #endif
    #ifdef CUT_FRUIT
    #ifdef BLUEBERRY
     cutUv=foodUV;
    #elif defined(STRAWBERRY) || defined(BERRYSKIN)
     cutUv=vec2(foodUV.x,1.-foodUV.y);
    #else
     cutUv=vec2(foodUV.x-.5,.5-foodUV.y)/.32;
    #endif
    #endif
    #ifdef RAW
    tuck=vec2(fold.x,1.-fold.y);
    #endif
    #ifdef JOINERY
    corner=localEdge;extent=edgeSize;
    #endif
    #ifdef BLOOMS
    covered=canopy;
    #endif
    #ifdef BUTTER
    localBlock=blockPos;
    #endif`)
    s.fragmentShader=`layout(location=1) out highp vec4 geom;
      layout(location=2) out highp vec4 vessel;
      layout(location=3) out highp vec4 shape;
      #ifdef SCATTER
       varying vec3 patina;
      #endif
      #ifdef FILL_COAT
       varying vec3 deposit;
      #endif
      #if defined(FILL_COAT) || defined(SHEET_SKIN)
       uniform sampler2D pressShade;
      #endif
      uniform vec4 inkArea;
      uniform mat4 toObject;
      #if defined(DINNER) || defined(PLATED)
       uniform float powdered;
       uniform sampler2D tabletop;
       uniform vec4 plateArea;
      #endif
      varying vec3 pos;
      #ifdef MAPLE
      varying vec4 stream;varying vec3 axis;
      #endif
      #ifdef CUT_FRUIT
      varying vec2 cutUv;
      #endif
      #ifdef WHOLE_BERRY
       uniform sampler2D berryColour,berryLight;
       varying vec3 berryHull,berryAxis;
      #endif
      uniform float sheetScale;
      #ifdef JOINERY
      varying vec4 corner,extent;
      uniform float focus,pixelSize;
      ${focusFalloff}
      #endif
      ${windowFilter}
      ${brush}
      ${surfaceTools}
      ${timberMotion}
      ${pen}
      ${softenTwilight}
      uniform vec4 ddTime;uniform vec3 twilight,ddWeather;
      uniform vec3 ray,halfBlock,foot;
      uniform float weight,glaze,kind,bran,flavoured;
      uniform float tableHeight;uniform vec4 area;uniform sampler2D flowerShade;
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
     ${windowExposure}
     if(ddTime.x>=0.){
       float keyStrength=.18+.82*max(ddTime.z,ddTime.w);
       ddLight*=keyStrength;
       k*=keyStrength;
     }
     float top=smoothstep(-.09,.92,N.y),light=smoothstep(.045,.13,ddPlane);
     float soft=.036+min(.06,fwidth(ndl))*.44;
     float mid=smoothstep(.36-soft,.36+soft,ddPlane),high=smoothstep(.78-soft,.78+soft,ddPlane);
     vec3 tint=mix(vec3(.545,.416,.365),vec3(.676,.578,.524),top);
     vec3 ddShade=tint;
     tint=mix(tint,vec3(.893,.728,.579),light);
     tint=mix(tint,vec3(1.13,.953,.736),mid);
     tint=mix(tint,vec3(1.243,1.105,.91),high);
     tint=mix(ddShade,tint,ddLight);
     light*=ddLight;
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
       vec2 motion=penMotion(pos,min(length(dFdx(pos)),length(dFdy(pos))));
       float flex=motion.x;
       float sunlight=smoothstep(.04,.61,k);
       vec3 turn=1.-smoothstep(vec3(.0008),vec3(.007),delta.zxy);
       vec3 width=clamp(sheetScale,.74,1.75)*max(vec3(.28),.895+.28*flex-.37*sunlight+.56*turn);
       vec3 stroke=1.-smoothstep(width-.57,width+.57,abs(gap/px-.15*motion.y));
       vec3 nearEdge=step(max(delta,delta.yzx),delta.zxy+px*.54);
       vec3 visible=smoothstep(.058,.21,eye*sign(localBlock));
       stroke*=nearEdge*visible*visible.yzx;
       float seam=max(stroke.x,max(stroke.y,stroke.z));
       formN=mat3(viewMatrix)*localN;
       // Blend in the flat face colour instead of outlining a specular bevel.
       float sunAmount=clamp(ddPlane/max(.16,ndl),0.,1.)*max(0.,dot(localN,ray));
       vec3 cream=mix(vec3(.59,.48,.39),vec3(.78,.685,.565),up);
       cream*=1.-.127*flank;
       col=diffuseColor.rgb*(cream+ddLight*smoothstep(.06,.49,sunAmount)*vec3(.47,.44,.31));
       col*=.963+.037*max(0.,dot(N,V));
       if(kind>.5){
         col*=1.-.135*(1.-smoothstep(0.,.0023,localBlock.y+halfBlock.y));
       }
       col=etch(col,vec3(.066,.021,.007),seam*(.925+.157*flex-.23*sunlight));
       edge=1.;
     #endif
     #ifdef BLOOMS
       col*=vec3(1.065,1.047,1.02)-vec3(.46,.52,.54)*(.6*smoothstep(.19,.89,covered)+.4*covered);
     #endif
     #ifdef TRANSFER
       // Avoid drawing the back of the motif through the silhouette.
       vec2 slope=normalize(pos.xz-vec2(0.,.102));
       if(dot(slope,V.xz)-.52*V.y<.122)discard;
     #endif
     #ifdef GROUND
       float receiving=smoothstep(.38,.96,N.y);
       float seat=texture2D(flowerShade,(pos.xz-area.xy)/area.zw).r*receiving;
       col*=1.-vec3(.82,.92,.98)*seat;
       #ifdef DD_WINDOW_LIGHT
         // The same ray intersects a raised fold of linen before the tabletop.
         vec2 footUV=(pos.xz-ray.xz*(pos.y-tableHeight)/ray.y-area.xy)/area.zw;
         float petals=texture2D(flowerShade,footUV).g;
         float skylight=(1.-ddLight)*smoothstep(.105,.26,ddCast.y);
         float bouquet=receiving*skylight*smoothstep(.027,.92,petals)*(1.-.67*seat);
         col*=1.-vec3(.545,.50,.39)*bouquet;
       #endif
     #endif
     #ifdef USED_BLADE
       // Work in the serrated edge's own millimetre frame. Residue
       // follows the sawing motion, breaking up a reflected window.
       vec3 rel=(toObject*vec4(pos,1.)).xyz*1000.;
       vec2 steel=mat2(.990216,.139543,-.139543,.990216)*vec2(rel.x,-rel.z);
       float along=steel.x,into=steel.y+15.35;
       float face=smoothstep(.76,.96,N.y);
       float fine=bloom(vec3(steel*vec2(.41,2.2),2.));
       float wipe=bloom(vec3(steel*vec2(.065,.67),3.));
       float patchy=bloom(vec3(steel*vec2(.055,.17),4.));
       float brushed=along+.44*into+27.*dot(V,vec3(.93,.1,.05));
       float pane=smoothstep(-176.,-172.,brushed)*(1.-smoothstep(-146.,-144.,brushed))
                  +.65*stripe(brushed+139.,2.4,.84)+.51*stripe(brushed+67.,7.,2.);
       float film=smoothstep(.39,.73,.41*patchy+.39*wipe+.2*fine);
       float run=smoothstep(-216.,-183.,along)*(1.-smoothstep(-45.,-6.,along));
       float dust=run*(1.-smoothstep(4.,20.,into))*film;
       float grit=smoothstep(.58,.81,fine+.13*patchy);
       col*=1.-.13*(1.-smoothstep(3.,5.,into))*face;
       col+=face*vec3(.22,.21,.17)*pane*(.7+.3*light);
       col=mix(col,mix(vec3(.585,.286,.093),vec3(1.,.816,.455),grit),face*dust*min(1.,.55+grit));
       col+=vec3(.065,.057,.041)*face*dust*wipe;
     #endif
     #ifdef TURNED
       vec3 rel=(toObject*vec4(pos,1.)).xyz;
       float x=dot(rel,vec3(.663,0.,.749)),y=atan(rel.y,dot(rel,vec3(.749,0.,-.663)));
       float grain=sin(y*44.+.98*sin(x*21.)+.4*cos(y*48.+x*13.));
       col*=1.+.027*grain+.021*sin(y*17.-x*20.);
       if(abs(x)>.121)edge=.57;
     #endif
     #ifdef ENDGRAIN
       // Long cuts in the front end grain taper out of the joints.
       // Unequal lengths follow the two sides of each cut.
       float sx=pos.x*1000.;
       float sy=pos.y*1000.-874.;
       float fromJoint=min(min(abs(sx-600.),abs(sx+600.)),abs(sx-1280.));
       float len=sx>600.?54.:88.;
       float a=trailingNib(fromJoint,sy-6.+.048*fromJoint,len,.83);
       float b=trailingNib(fromJoint,sy-3.8+.067*fromJoint,len*.37,.59);
       float c=trailingNib(fromJoint,sy+7.8-.029*fromJoint,len*.72,.71);
       col=etch(col,vec3(.045,.012,.005),max(a,max(b,c))*.64);
     #endif
     #ifdef COUNTER
       // The two worktops meet at X = 600 mm. Follow the eased edges
       // independently from their UVs, including in the grazing view.
       float seam=abs(pos.x-.600);
       vec2 motion=penMotion(pos,pixelSize);
       float joint=1.-smoothstep(.0,.022,min(abs(.406-pos.z),abs(pos.z+.394)));
       float drag=.54+.32*motion.x+.37*joint;
       float legible=1.-smoothstep(.00066,.0025,fwidth(pos.x));
       float pair=nib(seam-.00278+.00017*motion.y,.79+.26*motion.x);
       float join=nib(seam-.00018,.77+.22*motion.x+.67*joint);
       float mark=max(pair*drag,join*(.81+.13*motion.x+.18*joint));
       float over=smoothstep(.899,.900,pos.y);
       col=etch(col,vec3(.058,.016,.006),mark*legible*(.57+.43*over));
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
     ${pantryMaterial}
     #ifdef TOWEL
       float softSky=dot(N,normalize(vec3(.57,1.,-.38)));
       col*=.845+.235*smoothstep(.28,.91,softSky);
       col*=1.-.09*(1.-smoothstep(.35,.69,softSky));
       edge=.45;
     #endif
     #ifdef SOFT_CRUMB
       col*=1.045;edge=.65;
     #endif
     #ifdef CUT_BREAD
       // UV is the physical knife plane, so the toasted edge stays put
       // when the slice is put down or the camera moves around it.
       vec2 cutMm=vec2((vMapUv.x-.5)*250.,(1.-vMapUv.y)*125.);
       float h=cutMm.y;
       float rim=length(vec2((cutMm.x+.063*h)/106.,(h-6.)/95.));
       float blush=max(smoothstep(.87,1.025,rim),1.-smoothstep(2.,12.,h));
       // Honey along the cut, with small islands toasted more deeply.
       float toast=bloom(pos*320.)*.54+.46*bloom(pos*93.);
       float caramel=smoothstep(.25,.79,toast+.37*blush);
       col*=1.-vec3(.086,.181,.32)*blush*(.48+.8*caramel);
       col*=1.-vec3(.021,.045,.085)*caramel;
       col*=.86+.137*smoothstep(.921,.952,pos.y);
     #endif
     #ifdef BAKED
       // Warm bounce from the table gradually falls away into the heel.
       col*=vec3(1.11,1.079,1.027)*(.8+.20*smoothstep(.921,.935,pos.y));
       // The exposed lip scatters more light than the caramelised heel.
       // Pick up only broken flakes facing the window, never a glossy band.
       float amber=smoothstep(.15,.53,diffuseColor.g)*step(60.,vMapUv.y*768.);
       float flake=smoothstep(.44,.64,bloom(pos*360.));
       vec3 glint=mix(vec3(.275,.14,.035),diffuseColor.rgb*.39,flavoured);
       col+=glint*amber*(.22+.78*flake)*(.37+.63*light);
       edge=.79;
     #endif
     ${rawDough}
     ${miseShader}
     ${casserole}
     ${millwork}
     ${decorate}
     #if defined(DINNER) || defined(PLATED)
      vec3 imprint=texture2D(tabletop,(pos.xz-plateArea.xy)/plateArea.zw).rgb;
      #ifdef DINNER
       col*=1.-vec3(.49,.57,.62)*imprint.r;
      #elif defined(CREAM) || defined(SPREAD)
       col*=1.-vec3(.51,.60,.64)*imprint.g;
      #elif defined(CUT_BREAD)
       col*=1.-vec3(.48,.57,.62)*max(imprint.b,imprint.g);
      #endif
     #endif
     ${windowTint}
     ${crease(profile)}
     ${joinery}
     geom=vec4(formN.xy*.5+.5,k,edge);
     // Separate per-jar coverage keeps the transparent shoulder and the
     // overlapping jars independent of the opaque depth behind the glass.
     shape=inkArea;
     #if defined(NUT) || defined(ICING)
       // The fine scatter picks up only a fraction of the pen pressure.
       if(pos.y<.92)shape=vec4(.0,1.,.0,.0);
     #endif
     vessel=vec4(0.,0.,0.,1.);
     #ifdef CUT_ID
       vessel.a=.1+float(CUT_ID-1)/7.;
     #endif
     #ifdef PANTRY
       vessel.rg=vec2(1.-salt,salt);
     #endif
     outgoingLight=col;
     #ifdef MAPLE
       // Normal blending with zero alpha preserves the underlying fruit's
       // shape, normals and ink. The syrup paints its own amber rim.
       geom=vec4(0.);shape=vec4(0.);
       vessel=vec4(0.,0.,1.,diffuseColor.a);
     #endif
     #ifdef CLEAR_WALL
       // Cylindrical, view-relative window reflections. Back glass stays transparent.

       float side=smoothstep(.69,.986,abs(sx));
       float aa=clamp(fwidth(h)*.73,.001,.018);
       float blurX=clamp(fwidth(sx)*.58,.002,.036);
       float body=smoothstep(.028,.071,h)*(1.-smoothstep(.698,.795,h));
       float arch=1.-smoothstep(.735,.797,h);
       float curve=smoothstep(.638,.803,h);
       float drift=.005*sin(11.*h+sx*3.)+.002*sin(42.*h)+.002*dry;
       float x=sx+drift;
       float neck=smoothstep(.77,.859,h)*(1.-smoothstep(.893,.925,h));
       float heel=smoothstep(.026,.045,h)*(1.-smoothstep(.049,.079,h));
       float shade=smoothstep(.65,.81,h)*(1.-smoothstep(.81,.854,h));
       float ink=0.;
       float bottom=h-.056+.22*(radius-.998)+.0009*dry;
       float footLine=nib(bottom,width*1.13);
       float rim=max(.63*footLine,.37*nib(bottom,width*2.16));
       ink=rim*front*small*(.72+.28*atScale);
       ink=max(ink,.64*nib(h-.013+.142*(radius-.957),width*1.18)*front*small);
       ink=max(ink,.35*smoothstep(.924,.999,abs(sx)));
       ink=max(ink,.135*heel);
       float white;
       float edgeL=abs(x+.954-.164*curve);
       float edgeR=abs(x-.891+.109*curve);
       float beamL=(1.-smoothstep(.010,.020+blurX,edgeL))*smoothstep(.41,.54,h)*arch;
       float beamR=(1.-smoothstep(.017,.029+blurX,edgeR))*smoothstep(.353,.491,h)*arch;
       white=max(beamL,beamR);
       float leftFoot=1.-smoothstep(.012,.027+blurX,abs(x+.933));
       float rightFoot=1.-smoothstep(.015,.029+blurX,abs(x-.912));
       white=max(white,max(.73*leftFoot,rightFoot)*smoothstep(.038,.073,h)*(1.-smoothstep(.28,.325,h)));
       white=max(white,.53*(1.-smoothstep(.008,.021,abs(x+.949)))*smoothstep(.152,.204,h)*(1.-smoothstep(.345,.386,h)));
       white=max(white,.82*leftFoot*smoothstep(.083,.104,h)*(1.-smoothstep(.13,.15,h)));
       white=max(white,(1.-smoothstep(.004,.015+blurX,abs(x-.924)))*smoothstep(.304,.314,h)*(1.-smoothstep(.337,.351,h)));
       float shoulder=1.-smoothstep(.77,1.04,length(vec2((x+.758+curve*.038)/.034,(h-.72)/.020)));
       float fleck=1.-smoothstep(.67,1.16,length(vec2((x+.694)/.014,(h-.686)/.011)));
       float spark=1.-smoothstep(.73,1.05,length(vec2((x-.810+curve*.068)/.041,(h-.718)/.024)));
       white=max(white,max(max(shoulder,fleck),spark));
       // Wider facets near both shoulders, interrupted by the turn in the glass.
       float facetL=smoothstep(-.89,-.86,x)*(1.-smoothstep(-.75,-.72,x));
       float facetR=smoothstep(.72,.735,x)*(1.-smoothstep(.85,.89,x));
       float glint=step(.669,h+sx*.037)*(1.-smoothstep(.726,.74,h+sx*.019));
       white=max(white,(.11*facetL+.15*facetR)*glint);
       float breakL=smoothstep(-.98,-.8,sx)*(1.-smoothstep(-.42,-.28,sx));
       float breakR=smoothstep(.18,.89,sx);
       float zone=step(.06,foot.z);
       white=max(white,(.7+.3*zone)*smoothstep(.941,.96,abs(x))*(1.-smoothstep(.982,.996,abs(x)))*smoothstep(.071,.11,h)*(1.-smoothstep(.217,.266,h)));
       ${mouth}
       white=max(white,(.059+1.28*breakL+.67*breakR)*(1.-smoothstep(.003,.009+aa,abs(h-.037))));
       float wash=.046+.22*side+.41*heel+.19*neck+.11*max(0.,N.y)+.17*shade;
       wash+=.08*facetL*smoothstep(.014,.085,h)*(1.-smoothstep(.52,.59,h));
       wash+=.36*smoothstep(.43,.615,h)*(1.-smoothstep(.705,.80,h));
       wash+=.15*curve*(1.-smoothstep(.81,.90,h));
       wash+=.158*(1.-smoothstep(.022,.042+blurX,abs(x+.73+.03*curve)))*body;
       // Slender dark reflected seams sit next to the broken lights.
       float tickL=nib(x+.891+.021*h,width*1.01)*smoothstep(.076,.090,h)*(1.-smoothstep(.21,.258,h));
       float tickR=nib(x-.812+.077*curve,width*1.14)*smoothstep(.57,.592,h)*(1.-smoothstep(.64,.693,h));
       ink=max(ink,max(.86*tickR,.63*tickL)*front*small);
       // Permit a faint second wall behind the stopper, never an opaque white stripe.
       white*=front*min(1.,length(V.xz)*1.45);
       float pool=smoothstep(.785,.814,h)*(1.-smoothstep(.817,.846,h));
       vec3 tintGlass=vec3(.824,.482,.231)*(1.-.39*shade-.14*neck-.074*heel-.19*pool);
       ${rimColour}
       outgoingLight=mix(mix(tintGlass,umber,min(1.,1.38*ink)),vec3(1.06,.96,.68),min(1.,white));
       diffuseColor.a=clamp(wash*(.32+.68*front)+.9*ink+.96*white,0.,.985);
       ${groundSeat}
       geom=vec4(0.);
     #endif
     ${atmosphere}
     #include <opaque_fragment>`)
   }
   const mesh=new T.Mesh(geo,mat)
   mesh.userData.surface=slot
   if(prep){mesh.visible=false;mat.shadowSide=T.DoubleSide}
   if(frame)mesh.userData.slice=frame.slice
   if(frame&&!finish){
    // Use the recipe frame for drizzle and individual sugar grains.
    mesh.userData.flatPosition=geo.attributes.position.clone().applyMatrix4(frame.flat)
   }
   if(topping){
    mesh.userData.topping=topping
    mesh.userData.contact=topping.startsWith('second:')?(defs.SPREAD?'spread:':'fruit:'):topping
   }
   if(flake)mesh.userData.flake=true
   if(finish){mesh.userData.finish=finish;mesh.userData.finishId=finishId(finish,frame.slice);mesh.visible=false}
   if(defs.PANTRY||defs.BUTTER||defs.CAST_LID||profile||joint)mesh.onBeforeRender=()=>{u.sheetScale.value=renderer.domElement.height/800}
   mesh.castShadow=!defs.TRANSFER&&!clear&&!name.startsWith('tex_tag_')
   mesh.receiveShadow=true;mesh.userData.key=id;group.add(mesh)
  }
  scene.add(group);groups[id]=group;bounds[id]=new T.Box3().setFromObject(group)
 }
 const generators=frames.map(frame=>finishing(groups.Tartine,bounds.Plate,frame))
 function dress(options){
  for(const generate of generators)generate(options)
 }
 u.pressShade={value:null}
 const contact=servingOcclusion(groups.Tartine,bounds.Plate,sunRay)
 u.tabletop={value:contact.tex};u.plateArea={value:contact.rect}
 function setLight(q,season,weather){
  const cover={clear:0,cloudy:.62,rain:.97,snow:.82}[weather]
  u.ddWeather.value.set(cover,Number(weather==='rain'),Number(weather==='snow'))
  exterior.setSeason(season)
  const before=sunRay.clone()
  if(q){
   // Below the sill and behind the wall a soft indoor key takes over.
   sunRay.set(.18,.96,.12).lerp(V(-.36,.91,.24),q.lamp).normalize()
   sunRay.lerp(V(...q.sun),Math.min(1,q.direct*3)).normalize()
   u.twilight.value.set(q.violet,q.west,q.skyFill*(1-.57*cover))
   u.ddTime.value.set(q.day,q.gold*(1-.82*cover),q.direct*(1-cover),q.lamp)
  }else{
   sunRay.set(meta.sun[0],meta.sun[2],-meta.sun[1])
   u.ddTime.value.set(-1,0,1,0)
  }
  if(before.distanceToSquared(sunRay)>1e-10){
   const next=bouquetOcclusion(groups,bounds,sunRay)
   u.flowerShade.value.dispose()
   u.flowerShade.value=next.tex;u.area.value=next.area
  }
 }
 const ao=bouquetOcclusion(groups,bounds,sunRay)
 u.tableHeight.value=ao.y0;u.area.value=ao.area;u.flowerShade.value=ao.tex
 const sun=new T.DirectionalLight(0xffe5b8,2.76)
 scene.add(sun,sun.target,new T.AmbientLight(0xfff5ee,2))
 sun.castShadow=true
 const shadow=sun.shadow;shadow.bias=-.000035;shadow.normalBias=.00072;shadow.radius=1.52;shadow.autoUpdate=false
 function relight(p,r,servingClose){
  // Spend the larger depth buffer only on the plated hero shot.
  const resolution=servingClose?3072:2048
  shadow.mapSize.setScalar(Math.min(renderer.capabilities.maxTextureSize,resolution))
  if(groups.Tartine.visible)contact.update()
  u.coveredPot.value=groups.PotLid.visible?1:0
  sun.position.copy(p).addScaledVector(sunRay,6);sun.target.position.copy(p)
  Object.assign(shadow.camera,{left:-r,right:r,top:r,bottom:-r,near:1,far:11})
  u.shadowSpan.value.set(shadow.camera.right-shadow.camera.left,shadow.camera.far-shadow.camera.near)
  shadow.camera.updateProjectionMatrix();shadow.needsUpdate=true
 }
 return {groups,bounds,dress,relight,sunRay,setLight,ddWeather:u.ddWeather,lightTime:u.ddTime,twilight:u.twilight,pressShade:u.pressShade,bran:u.bran,flavoured:u.flavoured,focus:u.focus,pixelSize:u.pixelSize}
}
