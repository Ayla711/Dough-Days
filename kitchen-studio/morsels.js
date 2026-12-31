// Local frame of an individual piece. x and y are radii of the landing
// ellipse. z is in half-heights above its seat on the dough. Paint travels
// with each vertex so the same ridges catch the light in both cameras.
import {Color} from 'three'
const {sin,cos,PI,abs,min,max,pow}=Math
const tau=2*PI
const unit=x=>min(1,max(0,x))
const soft=x=>(x=unit(x),x*x*(3-2*x))
const signed=(x,n)=>Math.sign(x)*pow(abs(x),n)
const peak=(x,n)=>pow(max(0,x),n)
const dye=(a,b,c)=>{
 const dark=new Color(a),mid=new Color(b),light=new Color(c)
 return t=>mid.clone().lerp(t<0?dark:light,unit(abs(t)))
}
const amber=dye('#581d10','#bd5617','#ffcc43')
const ruby=dye('#471326','#aa142f','#ff5742')
const rose=dye('#7d173d','#d53658','#ffa6a3')
const nut=dye('#653017','#ba642a','#ffcf80')
const lime=dye('#48531e','#90aa32','#f5e775')
const skin=dye('#472032','#925045','#dc9e62')
const cocoa=dye('#24101a','#552729','#a86748')
const brine=dye('#211725','#473038','#865842')
const flesh=dye('#412927','#876440','#cda361')

// Circumferential samples run around the long axis of kernels and raisins.
// Suppressing the angular displacement at the poles keeps their tips closed.
function lengthwise(ring,n,rows,emit){
 ring(n,rows,(t,v)=>{
  const a=PI*(v-.5)
  emit(sin(a),cos(a),t)
 })
}
function raisin({seed:s,stain,variant:f},ring,dot){
 const flutes=4+Math.floor(3*f)
 lengthwise(ring,42,24,(x,q,t)=>{
  const phi=t+.23*sin(4*x+s)+.3*x
  const ridge=flutes*phi+s+.66*sin(2*t+x*6+s)
  const seam=peak(cos(ridge),3)*(.73+.27*sin(5*x+2*t))
  const fork=peak(cos(ridge*2+1.5*sin(5*x+s)),5)*soft(x+.52)
  const pinch=seam+.44*fork
  const w=q*(.91-.27*pinch+.055*cos(ridge-2)+.08*sin(3*t+s+x*2))
  const dent=soft((x-.84)*6)
  const y=w*cos(t)+.14*(x*x-.48)*sin(s)
  const z=.81+w*sin(t)+.11*sin(3*x+s)-.22*dent
  const tint=.12+.44*stain+.14*sin(t)-.92*pinch-.27*abs(x)-.69*dent
  dot(.96*x+.063*q*sin(t*2+s)-.14*dent,y,z,amber(tint),.58,.53,pinch)
 })
}
function cranberry({seed:s,variant:f,stain},ring,dot){
 // Collapsed flesh in a crinkled, slightly rolled skin.
 ring(46,23,(t,v)=>{
  const a=PI*(v-.5),q=cos(a),z=sin(a)
  const rim=soft((q-.52)*3.7)
  const groove=peak(cos(7*t+s+sin(3*t+q*4)+2*q),4)*q
  const dent=peak(cos(t+s),10)*(.1+.23*f)
  const w=q*(.91+.077*cos(t*3+s)-.12*groove-dent+.048*sin(t*5-s))
  const y=w*sin(t),x=w*cos(t)
  const fold=y*(f-.5)+x*.32*sin(s)+rim*.23*sin(t*4+s)
  const h=.74+.91*z+fold-.75*peak(z,5)+.22*rim-.47*groove
  const pigment=.15+stain*.38+.25*z-.65*rim-.95*groove-.42*peak(z,6)
  dot(x,y,h,ruby(pigment),.72,.39,groove)
 })
}
function pistachio({seed:s,variant:f,small},ring,dot){
 lengthwise(ring,36,21,(x,q,t)=>{
  const seam=peak(sin(t+.19*sin(3*x+s)),14)*q
  const w=q*(.95-.25*x+.045*cos(t*4+s)+.04*sin(5*x+s))
  const y=w*cos(t)+.16*x*x-.07
  const h=.76+w*sin(t)-.43*seam+.18*x+.1*sin(4*x+s)
  const crack=.23*sin(5*x+s)+.12*cos(8*t+3*x)+.06*cos(11*x)
  const husk=soft(13*(crack+.27*cos(t+s)+f*.67-.51-.45*x))
  const paint=lime(.26+.24*sin(5*x+s)+.31*sin(t)-.97*seam)
  paint.lerp(skin(.32*sin(t)+.42*x-.25*cos(x*12+s)),husk)
  dot(small?min(.5,x)*1.19+.21:x*.96,y,h,paint,.16,.69,seam)
 })
}
function walnut({seed:s,variant:f,small,stain},ring,dot){
 const broken=f<.47
 for(const side of broken?[1]:[-1,1]){
  lengthwise(ring,32,27,(x,q,t)=>{
   const y=cos(t),z=sin(t),inner=broken?0:peak(-y*side,2)
   // Alternate the lobes around the central cleft. Each secondary crease
   // runs up the flank and stops short of the other side of the kernel.
   const a=10*x+side*1.36+s+1.55*y+.7*sin(6*x+s)
   const fold=peak(cos(a),3)*(.66+.34*cos(2*t+s))
   const vein=peak(cos(5*t+3*x+sin(a)),4)
   const w=q*(.89+.088*cos(3*t+s)-.31*fold-.12*vein)
   const offset=broken?0:side*(.32*q+.078+.06*sin(a))
   const u=x*(broken?.94:.88+.065*side)+.06*cos(t*3+s)*q
   const b=offset+w*y*(broken?1:.58)+.065*x
   const h=.77+w*z*(broken?1:.93)+.12*q*sin(a)-.44*fold*q-.18*inner*q
   const pale=soft((x+.17*sin(2*t+s)-.69)*9)
   const shade=.17+stain*.32+.19*z-.96*fold-.32*vein-.7*inner+.12*sin(a+1)
   const paint=nut(shade).lerp(new Color('#ffe1a1'),pale*.89)
   dot(small?min(.51,u)*1.19+.22:u,b,h,paint,.13,.85,fold+.26*vein)
  })
 }
}
function chip({seed:s,variant:f,stain},ring,dot){
 // Bevel, concave shoulder and the small tail left by the piping nozzle.
 const side=f<.32
 const profile=[[0,-.06],[.72,-.05],[.92,.02],[.97,.15],[.96,.36],
  [.9,.6],[.78,.88],[.59,1.13],[.4,1.31],[.24,1.5],[.16,1.7],[.114,1.87],[.061,1.96],[0,1.99]]
 ring(32,profile.length-1,(t,v)=>{
  const [r,z]=profile[Math.round(v*(profile.length-1))]
  const w=r*(.96+.031*sin(3*t+s)+.022*cos(5*t))
  const x=w*cos(t)+.21*v**4,y=w*sin(t)+.13*sin(s)*v**4
  const tint=.15*stain+.13*sin(2*t+s)+.11*sin(5*t+2*v)-.21+.24*v
  const color=cocoa(tint)
  if(side)dot(z*.84-.75,y,.97-x,color,.52,.28,0)
  else dot(x,y,z,color,.48,.24,0)
 })
}
function olive({seed:s,variant:f,stain},ring,dot){
 const broken=f<.37
 const gap=broken?.83+2.4*f:0
 // The cut face is flat. The pit opening is eccentric, leaving a thin
 // crescent of flesh on one side and a thicker one on the other.
 ring(32,58,(t,v)=>{
  const a=(tau-gap)*v+s
  const cap=broken?soft(min(v,1-v)*58):1
  const radial=signed(cos(t),.45)*cap
  const up=-signed(sin(t),.52)*cap
  const w=.61+.324*radial+.054*cos(a*3+s)+.043*sin(2*a)
  const x=w*cos(a)+.077*(1-radial)*sin(s)
  const y=w*sin(a)
  const h=.8+up*(.78+.18*sin(a+s))+.19*cos(a*2-s)
  const peel=soft((radial-.84)*9)
  const color=flesh(.23*cos(4*a+s)+.11*sin(13*a)-.45+.5*radial+.23*stain)
  color.lerp(brine(.09+.32*sin(3*a)),peel)
  dot(x,y,h,color,.27+.51*peel,.28,peak(-radial,12))
 })
}
function petal({seed:s,variant:f,stain},ring,dot){
 // A pale heel, a notched lip and a bias fold. The very thin underside
 // meets the top at the rim. One edge lifts while the heel sticks.
 ring(44,20,(t,v)=>{
  const q=1-abs(v*2-1),u=cos(t),b=sin(t)
  const notch=.29*peak(cos(t+f*.66-.3),16)
  const w=q*(.92+.085*sin(3*t+s)+.041*sin(7*t+s)-notch)
  const x=u*w,y=w*b*(.88+.37*u)+.13*x*x
  const axis=Math.atan2(y,x+1.2)
  const pleat=sin(13*axis+s+1.2*x)
  const vein=peak(cos(37*axis+s+1.9*x),5)
  const curl=q**3*(.55+.44*sin(4*t+s)+.17*sin(t*7)+.57*f)
  const h=.15+.52*y*y+.17*pleat+.25*x+curl-.13*vein+.088*Math.sign(v-.5)*(1-q)
  const paint=rose(.03+.31*stain-.48*x+.25*pleat-.22*vein-.49*q**4)
  paint.lerp(new Color('#ffc692'),.76*soft((-x-.39)*2.3))
  dot(x,y,max(.045,h),paint,.065,.41,vein*.27)
 })
}
const forms={raisins:raisin,cranberries:cranberry,pistachios:pistachio,walnuts:walnut,chips:chip,olives:olive,petals:petal}
export function sculpt(site,ring,dot){
 forms[site.kind](site,ring,dot)
}
