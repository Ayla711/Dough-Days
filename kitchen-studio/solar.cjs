// Northern reference cities. A time zone identifies a clock, not a GPS fix.
const cities={
 'America/New_York':['纽约',40.71,-74.01],'America/Toronto':['多伦多',43.65,-79.38],
 'America/Detroit':['底特律',42.33,-83.05],'America/Chicago':['芝加哥',41.88,-87.63],
 'America/Denver':['丹佛',39.74,-104.99],'America/Phoenix':['凤凰城',33.45,-112.07],
 'America/Los_Angeles':['洛杉矶',34.05,-118.24],'America/Vancouver':['温哥华',49.28,-123.12],
 'Asia/Shanghai':['上海',31.23,121.47],'Asia/Tokyo':['东京',35.68,139.69],
 'Asia/Seoul':['首尔',37.57,126.98],'Asia/Hong_Kong':['香港',22.32,114.17],
 'Asia/Taipei':['台北',25.04,121.56],'Asia/Singapore':['新加坡',1.29,103.85],
 'Europe/London':['伦敦',51.51,-.13],'Europe/Paris':['巴黎',48.86,2.35],
 'Europe/Berlin':['柏林',52.52,13.4],'Europe/Rome':['罗马',41.9,12.5],
 'Europe/Madrid':['马德里',40.42,-3.7],'Europe/Amsterdam':['阿姆斯特丹',52.37,4.9]
}
const {sin,cos,asin,atan2,PI,min,max}=Math,rad=PI/180
function smooth(lo,hi,v){
 const x=max(0,min(1,(v-lo)/(hi-lo)))
 return x*x*(3-2*x)
}
// Northern seasonal sky fill. Interpolate at local midnights to avoid
// monthly jumps and DST discontinuities. Keep winter at reference exposure.
function seasonalFill(date){
 const y=date.getFullYear(), t=Date.UTC(y,date.getMonth(),date.getDate())
 const ramp=(a,b,c,d)=>smooth(Date.UTC(y,a-1,b),Date.UTC(y,c-1,d),t)
 return .62*ramp(2,21,3,21)+.38*ramp(3,21,6,21)
       -(.42*ramp(7,21,9,21)+.58*ramp(10,21,12,1))
}
// NOAA fractional-year approximation. East longitude and UTC offsets positive.
function solar(date,zone){
 const y=date.getFullYear(),m=date.getMonth(),d=date.getDate()
 const offset=-date.getTimezoneOffset()
 const standard=-max(new Date(y,0,1).getTimezoneOffset(),new Date(y,6,1).getTimezoneOffset())
 const [city,latitude,longitude]=cities[zone]||['北纬 40°',40,standard/4]
 const start=Date.UTC(y,0,1),days=(Date.UTC(y+1,0,1)-start)/86400000
 const minutes=date.getHours()*60+date.getMinutes()
 const a=2*PI/days*((Date.UTC(y,m,d)-start)/86400000+minutes/1440-.5)
 const equation=229.18*(.000075+.001868*cos(a)-.032077*sin(a)-.014615*cos(2*a)-.040849*sin(2*a))
 const dec=.006918-.399912*cos(a)+.070257*sin(a)-.006758*cos(2*a)+.000907*sin(2*a)-.002697*cos(3*a)+.00148*sin(3*a)
 const h=((minutes+equation-offset)/4+longitude-180)*rad,lat=latitude*rad
 const up=sin(lat)*sin(dec)+cos(lat)*cos(dec)*cos(h)
 const east=-cos(dec)*sin(h),south=sin(lat)*cos(dec)*cos(h)-cos(lat)*sin(dec)
 const altitude=asin(max(-1,min(1,up)))/rad,azimuth=(atan2(east,-south)/rad+360)%360
 // The window faces 145 degrees clockwise from geographic north.
 const yaw=35*rad,x=south*sin(yaw)-east*cos(yaw),front=south*cos(yaw)+east*sin(yaw)
 // Overlapping lobes keep the coloured afterglow after direct light ends.
 const day=smooth(-6,16,altitude),gold=smooth(-8,2,altitude)*(1-smooth(3,27,altitude))
 const violet=smooth(-16,-5,altitude)*(1-smooth(-4,11,altitude))
 const west=smooth(-.68,.68,sin(h))
 const direct=smooth(5,14,altitude)*smooth(0,.24,front)
 const lamp=1-smooth(-9,2,altitude)
 const skyFill=seasonalFill(date)*smooth(-3,14,altitude)
 return {skyFill,city,latitude,longitude,altitude,azimuth,minutes,day,gold,direct,lamp,violet,west,
   sun:[x,up,-front],morning:sin(h)<0}
}
module.exports={solar}
