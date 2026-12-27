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
 // A split nib leaving a corner. The ink loses density before the
 // point runs out. Along and across use the same local units.
 float trailingNib(float along,float across,float span,float width){
   float t=clamp(along/span,0.,1.);
   float edge=across+.012*span*t*(1.-t*1.45);
   vec2 g=vec2(dFdx(edge),dFdy(edge));
   float r=abs(edge)/max(length(g),.0001);
   float nibWidth=width*(1.-.9*t);
   return (1.-smoothstep(nibWidth-.59,nibWidth+.59,r))*
          (1.-smoothstep(.18,1.,t))*smoothstep(-.075,.025,along/span);
 }
 // Stroke width and pigment fall together on a light-facing stretch.
 // Leave a hairline even at maximum lift.
 float liftNib(float weight,float sun){
   return smoothstep(.25,.94,sun)*(1.-smoothstep(-.65,-.08,weight));
 }
`
