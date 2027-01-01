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
  clearTimeout(pending);pending=setTimeout(sync,100)
 }
 input.onchange=()=>{clearTimeout(pending);sync();save()}
 auto.onclick=()=>{clearTimeout(pending);fixed=false;minute=null;sync();save()}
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
   #ifdef SKY
    float skyH=smoothstep(.94,3.65,pos.y);
    vec3 night=mix(vec3(.065,.104,.23),vec3(.009,.019,.066),skyH);
    vec3 noon=mix(vec3(1.18,1.08,.89),vec3(.46,.78,1.12),skyH);
    vec3 dusk=mix(vec3(1.48,.48,.16),vec3(.29,.19,.46),skyH);
    outgoingLight=mix(mix(night,noon,day),dusk,gold);
   #else
    float pool=exp(-1.34*dot(pos.xz-vec2(.16,.07),pos.xz-vec2(.16,.07)));
    float windowSide=smoothstep(-.15,.42,-pos.z);
    float key=ddLight*max(0.,ndl);
    vec3 skylight=mix(vec3(.75,.84,1.05),vec3(1.,1.,1.),.54+.46*beam);
    vec3 sunset=vec3(1.09,.735,.52)+vec3(.29,.07,-.06)*key*beam;
    vec3 cool=vec3(.093,.142,.31)+windowSide*vec3(.04,.09,.22);
    vec3 warm=vec3(.57,.332,.152)*pool*(.48+.52*key);
    vec3 indoor=cool+lamp*warm;
    vec3 ambient=mix(indoor,skylight,day);
    outgoingLight*=mix(ambient,sunset,gold*(.45+.55*day));
   #endif
 }
`
