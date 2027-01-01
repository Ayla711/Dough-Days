import {solar} from './solar.cjs'
const $=id=>document.getElementById(id)
const fmt=n=>String(n).padStart(2,'0')
const clock=m=>fmt(Math.floor(m/60))+':'+fmt(m%60)
export function daylight(change){
 const input=$('clockTime'),auto=$('clockAuto'),label=$('clockLabel'),note=$('clockNote')
 const params=new URLSearchParams(location.search)
 const manual=params.get('time')
 let fixed=params.get('light')==='studio',minute=null,last=''
 if(/^([01]\d|2[0-3]):[0-5]\d$/.test(manual||''))minute=Number(manual.slice(0,2))*60+Number(manual.slice(3))
 function sync(){
  const now=new Date()
  const zone=Intl.DateTimeFormat().resolvedOptions().timeZone
  if(minute!==null)now.setHours(Math.floor(minute/60),minute%60,0,0)
  const key=zone+Math.floor(now.getTime()/60000)+':'+fixed+':'+minute
  if(key===last)return
  last=key
  const q=solar(now,zone)
  const phase=q.altitude< -6?'夜晚':q.altitude<6?q.morning?'晨曦':'暮色':q.altitude<18?q.morning?'清晨':'傍晚':'日间'
  label.textContent=fixed?'图集光线':phase+'  '+clock(q.minutes)
  input.value=q.minutes
  input.setAttribute('aria-valuetext',clock(q.minutes))
  auto.setAttribute('aria-pressed',String(!fixed&&minute===null))
  note.textContent=fixed?'固定参考光 · 高度 50°':q.city+'估算 · 高度 '+Math.round(q.altitude)+'° · 方位 '+Math.round(q.azimuth)%360+'°'
  change(fixed?null:q)
 }
 function save(){
  if(location.protocol==='file:')return
  const u=new URL(location.href)
  u.searchParams.delete('light')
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
 input.onchange=()=>{cancelAnimationFrame(pending);pending=0;sync();save()}
 auto.onclick=()=>{cancelAnimationFrame(pending);pending=0;fixed=false;minute=null;sync();save()}
 const refresh=()=>{if(!document.hidden&&minute===null&&!fixed)sync()}
 setInterval(refresh,15000)
 document.addEventListener('visibilitychange',refresh)
 window.addEventListener('pageshow',refresh)
 sync()
}

// The direct sun, indirect skylight and indoor light have separate colour
// responses. Work on linear pigment, before the common contour pass.
export const atmosphere=`
 if(ddTime.x>=0.){
   float day=ddTime.x,gold=ddTime.y,beam=ddTime.z,lamp=ddTime.w;
   float violet=twilight.x, west=twilight.y;
   vec3 apricot=mix(vec3(1.52,.82,.36),vec3(1.63,.48,.18),west);
   vec3 lilac=mix(vec3(.33,.36,1.06),vec3(.51,.19,.91),west);
   #ifdef SKY
    float skyH=smoothstep(.95,3.28,pos.y);
    vec3 night=mix(vec3(.084,.102,.36),vec3(.012,.016,.096),skyH);
    vec3 noon=mix(vec3(1.18,1.08,.89),vec3(.33,.69,1.18),skyH);
    vec3 dusk=mix(apricot,vec3(.89,.29,.49),smoothstep(.03,.45,skyH));
    dusk=mix(dusk,lilac,smoothstep(.32,1.,skyH));
    outgoingLight=mix(mix(night,noon,day),dusk,gold);
    outgoingLight=mix(outgoingLight,mix(vec3(.8,.19,.31),lilac*.43,skyH),violet*.74);
   #else
    // Two gradients in the kitchen's coordinates. Low sun rakes across
    // the sill from east to west, and faces turned away catch the sky.
    vec2 delta=pos.xz-vec2(mix(-.16,.66,west),-.38);
    float reach=exp(-1.48*delta.y*delta.y-.76*delta.x*delta.x);
    float facingGlass=clamp(.51+.42*N.y-.46*N.z+.28*N.x*(2.*west-1.),0.,1.);
    float bounce=reach*facingGlass;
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
    vec3 night=pigment*vec3(.064,.081,.27)+skyInk*(.19+.42*bounce);
    night+=pool*lamp*(.14+.86*key)*pigment*vec3(.73,.39,.092);
    vec3 colour=mix(night,lit,day);
    vec3 blueHour=pigment*(lilac*.52)+lum*lilac*(.22+.23*cool);
    blueHour+=pigment*apricot*(.11*bounce+.29*lamp*pool*key);
    colour=mix(colour,blueHour,violet*.88);
    float warmth=clamp(.12+.7*bounce+.51*beam*key-.27*cool,0.,1.);
    vec3 violetShade=pigment*vec3(.44,.32,.71)+lum*lilac*.55;
    vec3 sunset=mix(violetShade,pigment*apricot,warmth);
    sunset+=lum*vec3(.32,.075,.045)*bounce*(1.-warmth);
    colour=mix(colour,sunset,gold*(.83+.17*day));
    // Keep the material's value breaks and reserve cream for bright glints.
    colour+=smoothstep(.67,1.,lum)*gold*vec3(.12,.095,.064);
    outgoingLight=colour;
   #endif
 }
`
