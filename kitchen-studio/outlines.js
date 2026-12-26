// Four independent areas, resolved with the same MSAA as the glass. A mark
// changes only at a deliberate boundary. Decals, wood grain and air cells
// inherit the parent area so a texture cannot sprout a second outline.
export function areas(key, name) {
 const base=[0,1,0,0], body=[1,0,0,0], seam=[1,0,1,0], detail=[1,0,1,1]
 switch(key){
  case 'Board': case 'RestKnead': case 'RestRise': case 'RestServe':
   return name==='63311e' ? [0,1,1,0] : base
  case 'Plate': case 'Bowl': case 'Pot': return base
  case 'Knead': case 'Rise': return body
  case 'PotLid': return name==='brass' ? seam : body
  case 'Bread': case 'Remainder':
   return name==='tex_country' ? body : seam
  case 'Butter':
   return name==='dish' ? base : name==='block' ? body : seam
  case 'Tea':
   return name==='milk' ? base : name==='clay' ? body : seam
  case 'Pin': return name==='a95d2c' ? seam : body
  case 'Tartine':
   if(name==='tex_crust'||name==='tex_crumb')return body
   return name==='tex_pistachio' ? seam : detail
  case 'Spreader': case 'KnifeSlice': case 'KnifeKnead': case 'BreadKnife': case 'KnifeServe':
   if(name==='brass')return detail
   if(name==='b6ad92')return [1,0,0,1]
   if(name==='743823'||name==='b36b35')return seam
   return body
  default:return [0,0,0,0]
 }
}

// Measure where the coverage crosses the stroke normal at subpixel precision.
// All silhouettes, glass included, use this same fit. The three transects keep
// shallow slopes stable without softening the colour image or the inner detail.
export const penFit = `
 uniform sampler2D shapes;
 float traceEdge(sampler2D field,vec4 channel,vec2 inward,out vec2 normal){
   vec2 axis=abs(inward.x)>=abs(inward.y)?vec2(1.,0.):vec2(0.,1.);
   vec2 side=axis.yx;
   vec3 area=vec3(-4.5);
   for(int j=-4;j<=4;j++){
     vec2 at=p+float(j)*axis*d;
     vec2 t=1.375*side*d;
     area+=vec3(dot(texture2D(field,at-t),channel),dot(texture2D(field,at),channel),dot(texture2D(field,at+t),channel));
   }
   float slope=clamp((area.z-area.x)/2.75,-1.,1.);
   normal=normalize(axis*sign(dot(inward,axis))+side*slope);
   return dot(area,vec3(.29,.42,.29))*abs(dot(normal,axis));
 }
`

export const objectStroke = `
 // R and G describe the object and the dish or board underneath it. B and
 // A divide the visible surface into broad structures and small details.
 vec4 dx=texture2D(shapes,p+3.*x)-texture2D(shapes,p-3.*x);
 vec4 dy=texture2D(shapes,p+3.*y)-texture2D(shapes,p-3.*y);
 vec4 strength=(dx*dx+dy*dy)*vec4(1.12,1.,.81,.705);
 float peak=max(max(strength.r,strength.g),max(strength.b,strength.a));
 if(peak>.012){
   vec4 channel=peak==strength.r?vec4(1,0,0,0):
                peak==strength.g?vec4(0,1,0,0):
                peak==strength.b?vec4(0,0,1,0):vec4(0,0,0,1);
   vec2 inward=vec2(dot(dx,channel),dot(dy,channel));
   vec2 normal;
   float sd=traceEdge(shapes,channel,inward,normal);
   // Anchor pressure and focus on the solid side, never on the distant
   // background or the table glimpsed through a handle.
   vec2 point=p+normal*d*clamp(1.7-sd,0.,4.6);
   float zz=dep(point);
   float mm=pixel*mix(1.,zz/focus,persp);
   vec3 strokePoint=(inv*vec4((point-.5)/d*mm,-zz,1.)).xyz;
   float wrist=.62*sin(dot(strokePoint,vec3(68.,51.,54.)))+
               .26*sin(dot(strokePoint,vec3(183.,-83.,117.)))+
               .12*cos(dot(strokePoint,vec3(-273.,369.,-436.)));
   float shade=clamp(.54+.49*dot(normal,normalize(ray.xy)),0.,1.);
   float close=1.-smoothstep(.00065,.0028,mm);
   float size=dot(channel,vec4(1.,1.,.80,.64));
   float breadth=scale*size*(.696+.413*shade+.105*wrist)*(.72+.28*close);
   float band=1.-smoothstep(breadth-.765,breadth+.765,abs(sd));
   float pressure=clamp(.804+.141*shade+.052*wrist-.073*channel.b-.145*channel.a,0.,.98);
   float sharp=1.-persp*smoothstep(.13,.61,zz-focus);
   float amount=band*pressure*sharp*(.68+.32*close)*smoothstep(.025,.52,peak);
   vec3 inkColour=mix(vec3(.305,.158,.092),vec3(.221,.109,.068),shade);
   vec3 tone=mix(sqrt(max(col,vec3(0.))),inkColour,amount);
   col=tone*tone;
 }
`
