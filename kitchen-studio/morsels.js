// Local frame of an individual piece. x and y are radii of the landing
// ellipse. z is in half-heights above its seat on the dough. Paint travels
// with each vertex so the same ridges catch the light in both cameras.
import {Color} from 'three'
const {sin,cos,PI,abs,min,max,pow}=Math
const tau=2*PI
const unit=x=>min(1,max(0,x))
const soft=x=>{x=unit(x);return x*x*(3-2*x)}
const signed=(x,n)=>Math.sign(x)*pow(abs(x),n)
const peak=(x,n)=>pow(max(0,x),n)
const dye=(a,b,c)=>{
 const dark=new Color(a),mid=new Color(b),light=new Color(c)
 return t=>mid.clone().lerp(t<0?dark:light,unit(abs(t)))
}
const heel=new Color('#ffc692'),kernel=new Color('#ffe1a1')
const amber=dye('#621c0d','#b3590d','#ffbd27')
const ruby=dye('#471326','#aa142f','#ff5742')
const rose=dye('#7d173d','#d53658','#ffa6a3')
const nut=dye('#653017','#ba642a','#ffcf80')
const lime=dye('#48531e','#90aa32','#f5e775')
const skin=dye('#472032','#925045','#dc9e62')
const cocoa=dye('#24101a','#552729','#a86748')
const brine=dye('#130f14','#282032','#584853')
const flesh=dye('#211921','#544337','#a79054')

// Circumferential samples run around the long axis of kernels and raisins.
// Suppressing the angular displacement at the poles keeps their tips closed.
function lengthwise(ring,n,rows,emit){
 ring(n,rows,(t,v)=>{
  const a=PI*(v-.5)
  emit(sin(a),cos(a),t)
 })
}
function raisin({seed:s,stain,variant:f},ring,dot){
 // A grape shrinks unevenly from both ends. Short cross folds interrupt
 // the larger folds where the skin has collapsed against the flesh.
 const flutes=4+Math.floor(3*f)
 lengthwise(ring,44,28,(x,q,t)=>{
  const y=cos(t),z=sin(t),bend=sin(3*x+s)
  const phi=flutes*t+s+1.25*sin(4*x+s)+.8*sin(2*t+x*6+s)
  const crease=peak(cos(phi),4)*(.36+.64*peak(cos(3*x+2*t+s),2))
  const crinkle=peak(sin(13*x+2*sin(phi+x)+2.1*cos(t+s)+s),4)
  const pit=peak(z,4)*peak(cos(4*x+s),2)
  const pinch=.88*crease+.54*crinkle+.58*pit
  const w=pow(q,.81)*(.94-.28*pinch+.08*sin(3*t+3*x+s)-.095*x)
  const stem=soft((x-.83)*6)
  const u=.95*x+.086*q*sin(t*3+s)-.115*stem
  const v=w*y+.23*(x*x-.36)*sin(s)+.07*q*sin(6*x+s)
  const h=.82+w*z+.11*bend-.19*stem-.22*q*pit
  const tone=-.15+.61*stain+.12*z-.71*pinch-.28*x*x-.51*stem+.15*sin(phi+1)
  dot(u,v,h,amber(tone),.76,.36,pinch)
 })
}
function cranberry({seed:s,variant:f,stain,small},ring,dot){
 // A cut or torn berry dries to a folded cup, with a darker, curled rim
 // and a softer sticky patch inside. The fold crosses the fruit off axis.
 ring(46,24,(t,v)=>{
  const a=PI*(v-.5),q=cos(a),z=sin(a)
  const rim=soft((q-.54)*3.1)
  const dent=peak(cos(t+s),7)*(.08+.24*f)
  const w=q*(.935+.075*cos(t*3+s)-dent+.049*sin(t*5-s))
  const x=w*cos(t),y=w*sin(t)
  const fold=y+.24*sin(4*x+s)+.42*x*(f-.5)+.27*sin(s)
  const seam=peak(cos(4*fold),5)*soft(z+.1)
  const wrinkle=peak(cos(10*x+sin(6*y)+4*y+s),3)*(.42+.51*rim)
  const pulp=peak(z,3)*(.71+.29*cos(4*y+s))
  const h=.77+.89*z-.62*pulp+.21*rim-.35*seam-.24*wrinkle
          +.22*x*sin(s)+.3*fold*fold+.24*rim*sin(t*3+s)
  const tint=.26*stain+.46*pulp-.53*rim-.61*seam-.53*wrinkle-.27
  const b=small?min(y,.37-.15*x)*1.34+.28:y*(.98-.37*f)
  dot(x*(1-.087*wrinkle),b+.135*x*x,h,ruby(tint),.56,.42,seam+.6*wrinkle)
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
   const paint=nut(shade).lerp(kernel,pale*.89)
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
  const w=.661+.297*radial+.034*cos(a*3+s)+.027*sin(2*a)
  const x=w*cos(a)+.052*(1-radial)*sin(s)
  const y=w*sin(a)
  const h=.8+up*(.78+.18*sin(a+s))+.19*cos(a*2-s)
  const peel=soft((radial-.52)*3.3)
  const color=flesh(.23*cos(4*a+s)+.11*sin(13*a)-.45+.5*radial+.23*stain)
  color.lerp(brine(.09+.32*sin(3*a)),peel)
  dot(x,y,h,color,.48+.46*peel,.28,peak(-radial,12))
 })
}
function petal({seed:s,variant:f,stain,small},ring,dot){
 // A single thin two-sided lamina. A fluted, sometimes torn edge curls
 // up from one side of the heel. Pigment darkens where it folds over.
 const curl=soft((f-.34)*1.7),side=sin(s)>0?1:-1
 ring(48,15,(t,v)=>{
  const q=1-v,u=cos(t),b=sin(t)
  const notch=(.052+.23*stain)*peak(cos(t+f-.46),28)
  const rip=(small?.29:.13)*peak(sin(5*t+s),6)
  const w=q*(.92+.11*sin(3*t+s)+.056*sin(7*t+s)-notch-rip)
  const x=u*w,y=w*b*(.89+.24*x)
  const lip=soft((side*y+.12)*1.24)
  const axis=Math.atan2(y,x+1.25)
  const pleat=sin(13*axis+s+1.2*x)
  const vein=peak(cos(37*axis+s+1.9*x),5)
  const edge=q**3*(.51+.37*sin(4*t+s)+.21*sin(t*7)+.29*f)
  const h=.32+.29*y*y+.18*pleat+.24*x+edge-.076*vein+2.1*curl*lip
  const paint=rose(-.31+.75*stain-.36*x+.24*pleat-.17*vein-.39*q**4-.26*curl*lip)
  paint.lerp(heel,.72*soft((-x-.38)*2.4))
  dot(x,y+.19*x*x*sin(s)-side*curl*.47*lip,h,paint,.085,.4,vein*.21)
 })
}
const forms={raisins:raisin,cranberries:cranberry,pistachios:pistachio,walnuts:walnut,chips:chip,olives:olive,petals:petal}
export function sculpt(site,ring,dot){
 forms[site.kind](site,ring,dot)
}
