// South-facing window (-Z), west to the right (+X), Y up.
// No location data. Use civil time as approximate local solar time.
// Declination: https://gml.noaa.gov/grad/solcalc/solareqns.PDF
const {sin,cos,PI}=Math, rad=PI/180, latitude=35*rad
function smooth(a,b,value){
 const t=Math.max(0,Math.min(1,(value-a)/(b-a)))
 return t*t*(3-2*t)
}
export function solarPosition(date,minutes=date.getHours()*60+date.getMinutes()){
 // UTC arithmetic on local calendar fields avoids 23/25-hour DST days.
 const year=date.getFullYear(),start=Date.UTC(year,0,1)
 const day=Date.UTC(year,date.getMonth(),date.getDate())
 const g=2*PI*(day-start+(minutes-720)*60000)/(Date.UTC(year+1,0,1)-start)
 const dec=.006918-.399912*cos(g)+.070257*sin(g)-.006758*cos(2*g)
           +.000907*sin(2*g)-.002697*cos(3*g)+.00148*sin(3*g)
 const hour=(minutes-720)*rad/4
 const x=cos(dec)*sin(hour)
 const y=sin(latitude)*sin(dec)+cos(latitude)*cos(dec)*cos(hour)
 const z=cos(latitude)*sin(dec)-sin(latitude)*cos(dec)*cos(hour)
 const elevation=Math.asin(y)/rad
 const azimuth=(Math.atan2(-x,z)/rad+360)%360
 // No direct beam through the south wall from behind or below the horizon.
 const beam=smooth(0,12,elevation)*smooth(0,.12,-z)
 const dayLight=smooth(-6,12,elevation)
 const amber=smooth(-6,2,elevation)*(1-smooth(4,28,elevation))
 return {direction:[x,y,z],elevation,azimuth,beam,dayLight,amber}
}
