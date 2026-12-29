"""Alternative toppings in the slice frame. Keep the default serving uncluttered
in Blender and in the single-stage export. The complete model carries every choice.
"""
pal.update(jam='ce2930',preserve='802244',chocolate='69321f',sesame='48404a',
           cheese='fff3da',lemon='f4ae20',peanut='bd682c',
           strawberry='f44735',kiwi='99bc41',banana='ffe7a4',blueberry='38496e')
# Offset of the blade, average depth, groove amplitude and pulp height, mm.
recipes={'jam':(1,-.31,.45,2.18),'chocolate':(2,.12,1.11,.18),
         'sesame':(3,.04,.83,.86),'cheese':(4,.82,1.53,.55),
         'lemon':(5,-.18,.57,.11),'peanut':(6,.24,1.18,.85),
         'preserve':(7,-.23,.51,2.54)}
variants=b.data.collections.new('Toppings')
S.collection.children.link(variants)
cats['options']=variants

def alternative(key):
    global coll
    coll=b.data.collections.new(key)
    variants.children.link(coll)

for flavour in recipes:
    key='spread:'+flavour
    alternative(key)
    rings=[(.974,0),(1,.42),(.993,.79),(.968,.98)]+[(r/27,1) for r in range(26,0,-1)]
    option(skin('Swirl '+flavour,[[dollop(i*pi/48,r,h,flavour) for i in range(96)] for r,h in rings],flavour),key)

# Fruit coordinates travel with each cut, including tilt, so the pigment and
# seed patterns stay registered in plan, in perspective and while orbiting.
def fruit_mesh(kind,rows,layer):
    n=len(rows[0])
    faces=[]
    for j in range(len(rows)-1):
        for i in range(n):
            a=j*n+i
            c=j*n+(i+1)%n
            faces.append((a,c,c+n,a+n))
    k=(len(rows)-1)*n
    faces.extend((tuple(reversed(range(n))),tuple(range(k,k+n))))
    vertices,uv=zip(*(pt for row in rows for pt in row))
    ob=mesh('Cut '+kind,vertices,faces,kind,smooth=True,uv=uv)
    return option(ob,layer+':'+kind)

def cut_fruit(kind,index,x,y,yaw,w,d,height,slope,side=False):
    # Flatten the bottom and ease the rim into the flesh. Shoulders, the
    # hollow by the stem and a bent tip distinguish a strawberry length cut.
    bottom=0 if side else 23.12+slice_slope(x,y)
    def point(a,r,h,cap):
        u,v=cos(a),sin(a)
        lobes=1+.012*sin(5*a+index*2)+.014*cos(3*a-index)
        z=height*h
        if kind=='strawberry':
            xx=u*w*(1+.4*v-.19*v*v)*r*lobes+2*r*r*v
            yy=d*v*r*(1-.23*max(0,v)**18+.051*sin(3*a+index))
            z+=h*(.57*sin(3*a+index)*r-.38*r*cos(7*a))
        elif kind=='kiwi':
            xx=w*u*r*lobes
            yy=d*v*r*(1+.04*u+.037*cos(4*a+index))
            z+=h*.45*cos(6*a+index)*r
        else:
            xx=w*u*r*lobes*(1+.048*cos(5*a+index))
            yy=d*v*r*(1+.033*sin(5*a+index))+.065*d*r*u*u
            z+=h*(.24*sin(5*a+index)*r-.36*(1-r))
        z+=h*(slope*xx+.068*sin(index*2.35)*yy)
        q=plated(x+xx*cos(yaw)-yy*sin(yaw),y+xx*sin(yaw)+yy*cos(yaw),bottom+z)
        # The side uses the outer annulus of the pigment field.
        t=r if cap else 1.01+.45*(1-h)
        return q,(.5+.32*u*t,.5+.32*v*t)
    profile=[(.52,0),(.84,.035),(.96,.18),(1,.74),(.995,.91),(.952,.99),
             (.82,1.01),(.59,1.02),(.34,1.01),(.14,1.),(.035,1.)]
    return fruit_mesh(kind,[[point(2*pi*i/48,r,h,j>=4) for i in range(48)]
                            for j,(r,h) in enumerate(profile)],'garnish' if side else 'fruit')

def berry(i,x,y,r,side=False):
    # A recessed blossom scar in a five-point collar. Turn each scar on
    # a different axis, then settle the lowest point against the support.
    pitch=Euler((.9*sin(i*3.84),.68*cos(i*4.7),i*2.15)).to_matrix()
    def point(a,rad,h):
        t=r*rad*(1+.021*cos(5*a)+.012*sin(3*a+i))
        z=h*r*(.96+.04*sin(i))
        if h>.8:
            tip=max(0,cos(5*a+.3))**2
            t*=1+tip*.25
            z+=tip*.14*r
        p=pitch @ V((t*cos(a),t*sin(a),z))
        return p,(.5+.34*rad*cos(a),.5+.34*rad*sin(a)+(.33 if h<0 else 0))
    profile=[(.19,-.96),(.46,-.9),(.74,-.68),(.93,-.4),(1,-.05),(.97,.31),(.82,.60),(.60,.78),
             (.38,.87),(.26,.94),(.19,.79),(.05,.72)]
    rows=[[point(2*pi*j/30,a,h) for j in range(30)]for a,h in profile]
    z=(0 if side else 23.52+slice_slope(x,y))-min(p.z for row in rows for p,uv in row)
    return fruit_mesh('blueberry',[[(plated(x+p.x,y+p.y,z+p.z),uv) for p,uv in row] for row in rows],
                      'garnish' if side else 'fruit')

# Each arrangement leaves a pocket for a sprig around (22,16).
cuts={
 'strawberry':[(-65,-10,-.91,16,22,9,-.14),(-31,10,-.44,18,25,11,.21),
               (4,-14,.46,17,21,10,-.14),(49,-8,1.06,19,26,11,.22)],
 'kiwi':[(-58,-3,-.64,22,24,10,-.17),(-7,-7,.31,24,27,8,.08),(51,-11,1.32,21,25,11,.13)],
 'banana':[(-67,-10,.04,13,16,10,.14),(-41,11,.52,15,17,11,-.13),
           (-21,-15,-.31,14,14,9,.19),(-5,13,.46,14,15,9,-.13),
           (15,-14,.7,13,16,10,-.08),(48,5,-.12,14,16,13,.21),(68,-19,.6,12,14,9,-.2)]}
for kind,layout in cuts.items():
    alternative('fruit:'+kind)
    for i,args in enumerate(layout):cut_fruit(kind,i,*args)
alternative('fruit:blueberry')
for i,xyz in enumerate([(-69,-10,9),(-58,9,10.3),(-47,-12,8.8),(-28,3,11),(-9,16,9),
                        (1,-14,10.5),(24,-11,9.3),(49,3,10.4),(59,-17,9),(70,6,8)]):
    berry(i,*xyz)
alternative('garnish:mint')
for a,L,w,ma,h in [(-.68,23,7,'fresh',1.1),(.47,22,7,'tip',2.9),(2.93,17,5,'fresh',1)]:
    leaf(28,-76,a,L,w,ma,h,True)
alternative('garnish:blueberry')
for i,xyz in enumerate([(17,-75,8.7),(36,-70,9.5),(31,-89,7.9)]):
    berry(12+i,*xyz,True)
alternative('garnish:strawberry')
cut_fruit('strawberry',4,32,-78,1.04,15,21,10,-.18,True)
alternative('garnish:fig')
fresh_fig(5,29,-79,-1.09,15,22,13,.16,True)
