import {solar} from './solar.cjs'
const $=id=>document.getElementById(id)
const fmt=n=>String(n).padStart(2,'0')
const clock=m=>fmt(Math.floor(m/60))+':'+fmt(m%60)
export function daylight(change){
 const input=$('clockTime'),auto=$('clockAuto'),label=$('clockLabel'),note=$('clockNote')
 const params=new URLSearchParams(location.search)
 const season=$('season'),months={spring:2,summer:5,autumn:8,winter:11}
 const requested=params.get('season')
 season.value=Object.hasOwn(months,requested)?requested:''
 const weather=$('weather')
 const mode=params.get('weather')
 weather.value=['rain','cloudy','snow'].includes(mode)?mode:'clear'
 if(weather.value==='snow')season.value='winter'
 const manual=params.get('time')
 let fixed=params.get('light')==='studio'&&weather.value==='clear',minute=null,last=''
 if(/^([01]\d|2[0-3]):[0-5]\d$/.test(manual||''))minute=Number(manual.slice(0,2))*60+Number(manual.slice(3))
 function sync(){
  const now=new Date()
  const zone=Intl.DateTimeFormat().resolvedOptions().timeZone
  if(season.value)now.setMonth(months[season.value],21)
  if(minute!==null)now.setHours(Math.floor(minute/60),minute%60,0,0)
  const key=zone+Math.floor(now.getTime()/60000)+':'+fixed+':'+minute+':'+season.value+':'+weather.value
  if(key===last)return
  last=key
  const q=solar(now,zone)
  const phase=q.altitude< -6?'夜晚':q.altitude<6?q.morning?'晨曦':'暮色':q.altitude<18?q.morning?'清晨':'傍晚':'日间'
  label.textContent=fixed?'图集光线':phase+'  '+clock(q.minutes)
  input.value=q.minutes
  input.setAttribute('aria-valuetext',clock(q.minutes))
  auto.setAttribute('aria-pressed',String(!fixed&&!season.value&&minute===null))
  note.textContent=fixed?'固定参考光 · 高度 50°':q.city+'估算 · 高度 '+Math.round(q.altitude)+'° · 方位 '+Math.round(q.azimuth)%360+'°'
  const byMonth=['winter','spring','summer','autumn'][Math.floor((now.getMonth()+1)%12/3)]
  change(fixed?null:q,season.value||(fixed?'spring':byMonth),weather.value)
 }
 function save(){
  if(location.protocol==='file:')return
  const u=new URL(location.href)
  u.searchParams.delete('light')
  if(season.value)u.searchParams.set('season',season.value)
  else u.searchParams.delete('season')
  if(weather.value==='clear')u.searchParams.delete('weather')
  else u.searchParams.set('weather',weather.value)
  if(minute===null)u.searchParams.delete('time')
  else u.searchParams.set('time',clock(minute))
  history.replaceState(null,'',u)
 }
 let pending
 input.oninput=()=>{
  fixed=false;minute=input.valueAsNumber
  label.textContent=clock(minute)
  if(!pending)pending=requestAnimationFrame(()=>{pending=0;sync()})
 }
 function apply(){cancelAnimationFrame(pending);pending=0;fixed=false;sync();save()}
 input.onchange=apply
 weather.onchange=()=>{
  if(weather.value==='snow')season.value='winter'
  apply()
 }
 season.onchange=()=>{
  if(weather.value==='snow'&&season.value!=='winter')weather.value='cloudy'
  apply()
 }
 auto.onclick=()=>{season.value='';minute=null;season.onchange()}
 const refresh=()=>{if(!document.hidden&&minute===null&&!fixed)sync()}
 setInterval(refresh,15000)
 document.addEventListener('visibilitychange',refresh)
 window.addEventListener('pageshow',refresh)
 sync()
}

// Restore a share of the original pigment under neutral light at the
// same luminance. The two twilight lobes overlap, so do this only once.
export const softenTwilight=`
 // Add sky bounce before the pen pass. Roll off each channel near white
 // so flour, glazed ceramics and the dough keep their painted highlights.
 vec3 skyBounce(vec3 lit,float amount){
   vec3 gain=amount*vec3(1.05,1.18,1.24);
   return lit*(1.+gain)/(1.+gain*clamp(lit,0.,1.));
 }
 vec3 softenTwilight(vec3 lit,vec3 base,float weight){
   const vec3 luma=vec3(.2126,.7152,.0722);
   float value=dot(lit,luma);
   vec3 neutral=base*(value/max(.00001,dot(base,luma)));
   return mix(lit,mix(neutral,vec3(value),.32),.26*weight);
 }
`

// The direct sun, indirect skylight and indoor light have separate colour
// responses. Work on linear pigment, before the common contour pass.
export const atmosphere=`
 if(ddTime.x>=0.){
   float day=ddTime.x,gold=ddTime.y,beam=ddTime.z,lamp=ddTime.w;
   float violet=twilight.x, west=twilight.y;
   vec3 apricot=mix(vec3(1.64,1.03,.42),vec3(1.92,.74,.185),west);
   vec3 lilac=mix(vec3(.33,.36,1.06),vec3(.42,.24,1.17),west);
    // Two gradients in the kitchen's coordinates. Low sun rakes across
    // the sill from east to west, and faces turned away catch the sky.
    vec2 delta=pos.xz-vec2(mix(-.16,.66,west),-.38);
    float reach=exp(-1.48*delta.y*delta.y-.76*delta.x*delta.x);
    float facingGlass=clamp(.51+.42*N.y-.46*N.z+.28*N.x*(2.*west-1.),0.,1.);
    // Broad oblique falloff from the open sky above the sill. Keep this
    // diffuse even when the solar disc itself is hidden behind the wall.
    float sweep=pos.z+(.5-west)*pos.x*1.58-.72*(pos.y-.9);
    float wash=1.-smoothstep(-.26,.28,sweep);
    float bounce=sqrt(reach)*facingGlass*(.28+.72*wash);
    float key=ddLight*smoothstep(-.035,.39,ndl);
    float cool=(1.-key)*(.37+.63*smoothstep(-.28,.39,pos.z+.15*delta.x));
    vec2 localLamp=pos.xz-vec2(.13,.12);
    float pool=exp(-3.35*dot(localLamp,localLamp));
    vec3 pigment=max(outgoingLight,vec3(0.));
    float lum=dot(pigment,vec3(.24,.66,.10));
    // Scatter a little sky colour into the grain. Multiplication alone
    // cannot bring violet into orange wood with almost no blue channel.
    vec3 skyInk=lum*vec3(.13,.09,.47);
    vec3 daylightTint=mix(vec3(.77,.84,1.16),vec3(1.13,1.04,.94),key);
    vec3 lit=pigment*daylightTint+skyInk*cool*.49;
    vec3 night=pigment*vec3(.055,.074,.18)+skyInk*(.15+.55*bounce);
    night+=pool*lamp*(.14+.86*key)*pigment*vec3(.69,.46,.095);
    vec3 colour=mix(night,lit,day);
    vec3 blueHour=pigment*(lilac*.35)+lum*lilac*(.17+.24*cool);
    blueHour+=pigment*apricot*(.18*bounce+.36*lamp*pool*key);
    colour=mix(colour,blueHour,violet*.88);
    float warmth=smoothstep(.06,.68,bounce+.53*beam*key-.06*cool);
    vec3 violetShade=pigment*vec3(.265,.31,.59)+lum*lilac*.63;
    vec3 sunset=mix(violetShade,pigment*apricot,warmth);
    // Peach light between the two hues avoids a muddy midpoint.
    sunset+=lum*vec3(.57,.122,.02)*(4.*warmth*(1.-warmth));
    colour=mix(colour,sunset,gold*(.83+.17*day));
    // Keep the material's value breaks and reserve cream for bright glints.
    colour+=smoothstep(.67,1.,lum)*gold*vec3(.12,.095,.064);
    outgoingLight=softenTwilight(colour,pigment,max(gold,violet));
    float diffuseFill=twilight.z*(.89+.46*bounce-.33*key);
    outgoingLight=skyBounce(outgoingLight,diffuseFill);
    // A rain sky cools the fill and softens highlights, while snow reflects
    // more diffuse light through the same opening. Leave the lamp warm.
    vec3 indirect=mix(vec3(.90,.97,1.06),vec3(.64,.82,.89),ddWeather.y);
    indirect+=ddWeather.z*vec3(.22,.22,.20);
    outgoingLight*=mix(vec3(1.),indirect,ddWeather.x*day);
 }
`
