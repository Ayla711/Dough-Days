"""The knife cut served on a shallow scalloped dish. Coordinates in the toast frame, mm."""
pal.update(porcelain='ffefce',figSkin='673449',pith='ffddb0',paste='a9b44e',crumbGold='c8803e',
           shell='80492d',nut='bdd15c',kernel='e3dd80',fresh='599045',tip='8aa545',rib='bcc960')
# Dry stretch of maple between the cutting board and the coffee saucer.
setting=(425,-103,900)
turn=rad(82)
group('Plate','花口陶盘',setting,'serve',desc='奶白釉下的青绿叶纹，口沿随十二道浅花瓣起伏。')
root.rotation_euler.z=turn
def plate():
    profile=[(52,2),(74,2),(77,.5),(78,0),(82,0),(85,1),(87,3),(114,4),(121,5),
             (127,7),(139,12),(148,16),(151,18),(151.6,19.6),(151,21),(149.5,22),
             (147,22.3),(144,22),(140,21),(136,19.3),(128,14),(124,11.8),
             (123,10.55),(121,10),(109,10),(80,10),(40,10)]
    def petal(r,z,a):
        t=max(0,min(1,(r-119)/31))**1.5
        w=cos(12*a+.39)
        radius=r+t*(1.93*w-.24*cos(24*a+.78)+.24*sin(3*a))
        return (radius*cos(a),radius*sin(a),z+t*(.84*w+.21*cos(5*a)))
    skin('Petal dish',[[petal(r,z,i*pi/144)for i in range(288)]for r,z in profile],'porcelain',setting)
plate()

group('Tartine','手切欧包',setting,'serve',desc='前片配酱和水果，后片露出蔓越莓与核桃。')
root.rotation_euler.z=turn
angle=-.115
plated=at((*setting[:2],910),angle)
bread_piece(plated(0,-48,0),angle,True).name='Served slice'
rng=random.Random(51286)
rv=rng.uniform

def spread(x,y):
    wave=y-6*sin(x*.031)-.026*x
    return (slice_slope(x,y)+24.85+.54*sin(x*.133+y*.12)+.27*cos(y*.72+x*.052)+
            .92*sin(wave*.39)+.42*sin(.13*wave+.045*x)+.36*cos(.085*x-.055*y))
def dollop(a,r,rise,flavour='paste'):
    def curve(v,k):return math.copysign(abs(v)**k,v)
    wav=1+.033*sin(5*a)+.018*cos(13*a)+.023*sin(19*a+.7)+.012*cos(31*a)
    x=curve(cos(a),.75)*90
    y=-5+curve(sin(a),.74)*(44 if sin(a)>0 else 34)*(1-.39*(x/90)**2 if sin(a)>0 else 1)
    x-=.08*(y+4)
    x*=wav*r;y=-4+(y+4)*wav*r
    # The blade drags viscous pastes in long arcs. Jam settles flatter,
    # with irregular lobes of fruit pulp and a small rounded meniscus.
    if flavour=='paste':
        height=spread(x,y)+.55*sin(a*4)*r
    else:
        seed,depth,width,rough=recipes[flavour]
        x+=r*(2.7*sin(6*a+seed)+1.3*cos(13*a-seed))
        y+=r*(1.52*cos(9*a+seed)+1.45*sin(5*a-seed))
        s=(y-.0021*x*x-4*sin(.041*x+seed))*.32+seed
        curl=sin(s)+.34*sin(2*s)+.24*cos(.167*x-.27*y)
        pulp=max(0,cos(x*.32+seed)*sin(y*.47+.041*x))**2
        height=24.9+slice_slope(x,y)+depth+width*curl+rough*pulp
        height+=.3*sin(11*a+seed)*r+.56*cos(a*5)*r**4
    return plated(x,y,(1-rise)*(18.4+slice_slope(x,y))+rise*height)
def option(obj,layer):
    obj['topping']=layer
    return obj

spread_profile=[(.986,0),(1,.33),(.998,.69),(.984,.91)]+[(i/40,1)for i in range(39,0,-1)]
swirl=skin('Pistachio swirls',[[dollop(i*pi/72,r,h)for i in range(144)]for r,h in spread_profile],'paste')

option(swirl,'spread:pistachioCream')

# Find the contact height on the final irregular mesh, in the local
# coordinates of the plated slice. Garnish must follow even small swipes.
paste_bvh=BVHTree.FromPolygons([v.co*1000 for v in swirl.data.vertices],
                              [tuple(f.vertices) for f in swirl.data.polygons])
def surface(x,y):
    p=paste_bvh.ray_cast(plated(x,y,70),V((0,0,-1)),60)[0]
    return None if p is None else p.z-910

def fresh_fig(index,x,y,turn,w,d,depth,tilt,on_plate=False):
    # Each longitudinal cut has a blunt base, a narrow neck and its own
    # slope. The lower, curved skin settles into the soft spread.
    base=0 if on_plate else surface(x,y)-1.76
    def local(u,v,z):
        return plated(x+u*cos(turn)-v*sin(turn),y+u*sin(turn)+v*cos(turn),base+z)
    def cut(a,r):
        sx,sy=cos(a),sin(a)
        lobe=1+.021*sin(a*5+index)+.015*sin(a*8+2*index)
        return (w*sx*(1-(.27+.065*cos(index*4))*sy-.08*sy*sy)*r*lobe+2.5*max(0,sy)**3*r,
                d*r*sy*(1+(.118+.073*sin(index*3.7))*sy+.023*sin(a*4+index)))
    n=64;pts=[];faces=[];uv=[];slots=[]
    rings=[(.21,0),(.48,.102),(.78,.34),(.93,.62),(.988,.86),(1,.97),
           (.97,1.),(.88,1.016),(.79,1.018),(.72,1.01),(.59,1.02),(.47,1.028),(.32,1.014),(.19,.997),(.066,.983)]
    for j,(r,h) in enumerate(rings):
        for i in range(n):
            a=2*pi*i/n
            rad=r
            if j==8:rad+=.032*sin(a*5+index)+.024*sin(11*a)
            u,v=cut(a,rad)
            z=h*(depth+tilt*u+.036*v)+.22*sin(a*11+index)*r
            pts.append(local(u,v,z))
            uv.append((.5+.475*r*cos(a+.72*index),.5+.475*r*sin(a+.72*index)))
            if j:
                k=(i+1)%n
                faces.append(((j-1)*n+i,(j-1)*n+k,j*n+k,j*n+i))
                slots.append(1 if j<7 else 2 if j<=8 else 0)
    faces.extend((tuple(reversed(range(n))),tuple(range(len(pts)-n,len(pts)))))
    slots.extend([1,0])
    fruit=mesh('Fresh fig',pts,faces,'tex_honeyfig',uv=uv,smooth=True)
    fruit.data.materials.append(mat('figSkin'))
    fruit.data.materials.append(mat('pith'))
    fruit.data.polygons.foreach_set('material_index',slots)
    return option(fruit,'garnish:fig' if on_plate else 'fruit:fig')

figs=[(-60,-11,.93,16.2,24.1,13.6,.19),(-23,12,.35,19,27,16.6,-.27),
      (14,-11,-.42,16.4,25,12.5,.23),(57,-7,-.91,18,24,17.8,-.21)]
for i,args in enumerate(figs):fresh_fig(i,*args)

def leaf(x,y,heading,L,w,ma,lift,on_plate=False):
    start=.21 if on_plate else surface(x,y)-.32
    def blade(t,a):
        r=L*t
        d=w*a*(sin(t*pi)**.76)*(1+.065*sin(22*t*pi))+1.4*sin(t*pi)
        return plated(x+r*cos(heading)-d*sin(heading),y+r*sin(heading)+d*cos(heading),
                      start+lift*t+(4.6-2.8*abs(a))*sin(t*pi)+a*1.4*sin(t*2*pi))
    blades=[sheet('Spearmint',[[blade(i/34,j/3)for j in range(-3,4)]for i in range(35)],ma,.32),
            tube('Midrib',[blade(t/18,0)+V((0,0,.24))for t in range(18)],.26,'rib',n=5)]
    for k in [-1,1]:
        for i in range(4):
            blades.append(tube('Lateral vein',[blade(.18+.155*i+.19*t/5,k*t/6)+V((0,0,.19))for t in range(6)],.115,'rib',n=4))
    for ob in blades:
        option(ob,'garnish:mint' if on_plate else 'herb:mint')
for a,L,w,ma,h in [(1.42,29,8,'fresh',9),(.27,23,6.3,'tip',4),(2.61,18,6,'tip',6)]:
    leaf(22,16,a,L,w,ma,h)

def morsel(loc,d,a,ma):
    pts=[(cos(i*2*pi/6)*rv(.53,1.1),sin(i*2*pi/6)*rv(.64,1.12))for i in range(6)]
    rows=[[(x*d*s,y*d*s*.68,d*(z+.11*y*z))for x,y in pts]for z,s in [(0,.76),(.48,1.0),(.9,.53)]]
    chip=option(skin('Crushed nut',rows,ma,loc,(0,0,a),smooth=False),'spread:pistachioCream')
    if loc.z<911:chip['onPlate']=True
for cx,cy,n in [(-77,8,7),(-25,-25,6),(48,14,5),(68,-27,6),(-76,-59,4),(75,-64,4),(82,-55,3)]:
    for i in range(n):
        x=cx+rv(-11,11);y=cy+rv(-7,7)
        if cy>-40 and any(math.hypot(x-fx,y-fy)<w+2 for fx,fy,_,w,*_ in figs):continue
        d=rv(.86,3.7)
        z=surface(x,y) if cy>-40 else 0
        if z is None:continue
        if cy>-40:z-=min(.35,d*.16)
        morsel(plated(x,y,z),d,rv(0,pi),rng.choice(['nut','kernel','nut','shell'] if cy>-40 else ['crumbGold','kernel','nut']))

include('ingredients.py')
