// Keep the pen tied to the kitchen, in metres, across zooms and camera moves.
// A slow change of pressure with a shorter release, then a small lateral flex.
// The fine drag dies away before it can alias in the wide view.
export const brush = `
 vec2 penMotion(vec3 at,float footprint){
   float pace=dot(at,vec3(48.,-63.,39.));
   float swing=sin(pace+1.82*sin(dot(at,vec3(17.,24.,-27.))));
   float flex=sin(dot(at,vec3(114.,149.,-96.))+1.51*swing);
   float catchUp=cos(dot(at,vec3(284.,-197.,317.))+.94*flex);
   float tip=sin(dot(at,vec3(-766.,647.,531.))+1.5*catchUp)*
             (1.-smoothstep(.00086,.00235,footprint));
   float weight=.53*swing+.31*flex+.16*catchUp;
   return vec2(weight+.10*tip,.56*flex+.32*catchUp+.12*tip);
 }
 // Stroke width and pigment fall together on a light-facing stretch.
 // Leave a hairline even at maximum lift.
 float liftNib(float weight,float sun){
   return smoothstep(.25,.94,sun)*(1.-smoothstep(-.65,-.08,weight));
 }
`
