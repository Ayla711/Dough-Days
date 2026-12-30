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

def cut_fruit(kind,index,x,y,yaw,w,d,height,slope):
    bottom=23.25+slice_slope(x,y)
    half=kind=='kiwi' and index!=1
    def point(a,r,h,cap):
        u,v=cos(a),sin(a)
        lobes=1+.012*sin(5*a+index*2)+.014*cos(3*a-index)
        z=height*h
        if kind=='kiwi':
            # Ray from a point inside the half-disc to the curved skin or
            # to the straight knife cut. Re-use the whole slice's seed UVs.
            if half:
                extent=min(sqrt(.84+.16*v*v)-.4*v,-.45/v if v<0 else 2)
                u*=extent
                v*=extent
            xx=w*u*r*lobes
            yy=d*v*r*(1+(.031*cos(4*a+index) if v>0 else 0))
            z+=h*.45*cos(6*a+index)*r
        else:
            xx=w*u*r*lobes*(1+.048*cos(5*a+index))
            yy=d*v*r*(1+.033*sin(5*a+index))+.065*d*r*u*u
            z+=h*(.24*sin(5*a+index)*r-.36*(1-r))
        z+=h*(slope*xx+.068*sin(index*2.35)*yy)
        q=plated(x+xx*cos(yaw)-yy*sin(yaw),y+xx*sin(yaw)+yy*cos(yaw),bottom+z)
        # The side uses the outer annulus of the pigment field.
        t=r if cap else 1.01+.45*(1-h)
        if half:
            t=r
            if not cap:
                norm=math.hypot(u,v+.4)
                return q,(.5+.32*u/norm*1.14,.5+.32*(v+.4)/norm*1.14)
        return q,(.5+.32*u*t,.5+.32*(v*t+(.4 if half else 0)))
    profile=[(.52,0),(.84,.035),(.96,.18),(1,.74),(.995,.91),(.952,.99),
             (.82,1.01),(.59,1.02),(.34,1.01),(.14,1.),(.035,1.)]
    return fruit_mesh(kind,[[point(2*pi*i/48,r,h,j>=4) for i in range(48)]
                            for j,(r,h) in enumerate(profile)],'fruit')

def berry(i,x,y,r,side=False):
    # The blossom end is a puckered, dry five-lobed cup. Turn some away
    # from the viewer, with a different amount of flattening on each fruit.
    poses=[(.57,-2.4),(.98,.51),(.83,-.58),(.46,2.85),(1.2,-1.9),
           (.35,-.77),(.65,.68),(.87,-2.74),(1.24,-.1),(.32,-1.34)]
    turn,az=([(.82,-2.82),(.53,-1.22),(1.07,.47)] if side else poses)[i]
    pitch=Euler((0,turn,az)).to_matrix()
    seed=2.41*(i+(12 if side else 0))
    squash=.882+.051*sin(seed+.93)
    # Radius, height, position along the scar, radial and axial curl.
    # The short curved tips fold inwards around a shallow central pit.
    profile=[(.11,-.98,1,0,0),(.38,-.947,1,0,0),(.63,-.82,1,0,0),
             (.82,-.634,1,0,0),(.945,-.384,1,0,0),(.994,-.13,1,0,0),
             (.998,.095,1,0,0),(.949,.365,.95,0,0),(.847,.591,.84,0,0),
             (.701,.766,.7,0,0),(.54,.881,.54,.018,.008),(.422,.931,.43,.047,.015),
             (.323,.927,.35,.07,.019),(.245,.888,.31,.09,.035),
             (.196,.909,.269,.108,.087),(.176,.944,.235,.123,.152),
             (.154,.953,.19,.111,.143),(.142,.909,.15,.068,.064),
             (.127,.842,.11,.032,.025),(.086,.82,.075,.009,0),(.042,.856,.028,0,0)]
    def point(a,rad,h,scar,curl,rise):
        phase=a+seed+.045*sin(3*a+seed)+.034*cos(2*a-seed)
        petal=(.5+.5*cos(5*phase))**1.65*(.81+.19*sin(a*3+.72*seed))
        ripple=.021*sin(3*a+seed+.61*h)+.016*cos(2*a-seed)+.008*cos(6*a+3*h)
        radius=rad*(1+ripple)+curl*petal
        height=h*squash+rise*petal+.022*rad*sin(4*phase)
        p=pitch @ V((r*(radius*cos(a)+.043*h*h), r*radius*sin(a), r*height))
        return p,(scar,.5+.5*cos(seed+1.06))
    rows=[[point(2*pi*j/45,*ring) for j in range(45)] for ring in profile]
    z=(0 if side else 23.52+slice_slope(x,y))-min(p.z for row in rows for p,uv in row)
    return fruit_mesh('blueberry',[[(plated(x+p.x,y+p.y,z+p.z),uv) for p,uv in row] for row in rows],
                      'garnish' if side else 'fruit')

# Each arrangement leaves a pocket for a sprig around (22,16).
include('strawberry.py')
cuts={
 'kiwi':[(-69,-7,1.32,25,26,10,-.11),(-23,2,-.69,25,27,11,.14),(25,-18,3.28,21,23,9,.17),(66,-5,-1.36,24,25,12,.14)],
 'banana':[(-67,-11,-.61,13,19,9,.18),(-39,12,.52,16,18,11,-.14),
           (-25,-19,-.11,13,14,8,.14),(-6,16,-.12,12,15,9,-.18),
           (15,-15,1.11,12,17,9,.19),(58,-6,-.82,16,22,12,.23)]}
for kind,layout in cuts.items():
    alternative('fruit:'+kind)
    for i,args in enumerate(layout):cut_fruit(kind,i,*args)
alternative('fruit:blueberry')
for i,xyz in enumerate([(-75,-10,8),(-61,8,10.3),(-52,-13,9),(-28,11,11),(-7,16,8),
                        (-16,-15,10.5),(20,-13,8.3),(40,-5,10.4),(56,-21,7.5),(64,5,11)]):
    berry(i,*xyz)
alternative('garnish:mint')
for a,L,w,ma,h in [(-.68,23,7,'fresh',1.1),(.47,22,7,'tip',2.9),(2.93,17,5,'fresh',1)]:
    leaf(28,-76,a,L,w,ma,h,True)
alternative('garnish:blueberry')
for i,xyz in enumerate([(18,-76,8.7),(41,-72,10.2),(35,-91,7.2)]):
    berry(i,*xyz,True)
alternative('garnish:fig')
fresh_fig(5,29,-79,-1.09,15,22,13,.16,True)

include('plate_crumbs.py')

include('pair.py')

def verify_toppings():
    """Test actual cut surfaces, including the non-default pairings."""
    import itertools
    b.context.view_layer.update()
    deps=b.context.evaluated_depsgraph_get()
    solids={}
    crumbs_on_plate=[]
    bread=[]
    for obj in root.children:
        layer=obj.get('topping','')
        if layer.startswith('second:'):continue
        if obj.name not in ('Served slice','End slice') and (not layer or obj.name.startswith(('Lateral vein','Midrib','Crushed nut'))):
            continue
        node=obj.evaluated_get(deps)
        vertices=[node.matrix_world@v.co*1000 for v in node.data.vertices]
        triangles=[tuple(t.vertices) for t in node.data.loop_triangles]
        tree=BVHTree.FromPolygons(vertices,triangles,all_triangles=True)
        if obj.name in ('Served slice','End slice'):
            bread.append(tree)
            continue
        if obj.get('plateCrumb'):
            assert abs(min(p.z for p in vertices)-910)<.01,obj.name
            crumbs_on_plate.append((obj.name,tree))
            continue
        solids.setdefault(layer,[]).append((obj.name,tree))
        if obj.name.startswith('Strawberry calyx'):
            assert min(p.z for p in vertices)>910,obj.name
        elif layer.startswith('garnish:'):
            assert abs(min(p.z for p in vertices)-910)<.3,obj.name
    assert len(bread)==2
    for name,crumb in crumbs_on_plate:
        assert all(not slice.overlap(crumb) for slice in bread),name
    for key,group_items in solids.items():
        if key.startswith('garnish:'):
            for label,fruit in group_items:
                assert all(not slice.overlap(fruit) for slice in bread),('Garnish in toast',label)
                for name,tree in crumbs_on_plate:
                    assert not tree.overlap(fruit),(name,label)
    print('Checked',len(crumbs_on_plate),'plate crumbs against all side garnishes')
    whole=dict(solids['garnish:strawberry'])
    stem=whole['Strawberry calyx stem']
    flesh=whole['Ripe strawberry']
    leaves=[(name,part) for name,part in whole.items() if part not in (stem,flesh)]
    assert stem.overlap(flesh) and len(leaves)==7
    for name,part in leaves:
        assert part.overlap(stem),('Detached sepal',name)
        assert not part.overlap(flesh),('Sepal in fruit',name)
    for (name,part),(other,blade) in itertools.combinations(leaves,2):
        assert not part.overlap(blade),('Crossed sepals',name,other)
    print('Checked 7 sepal roots, skin clearance and 21 leaf pairs')
    spreads=[k for k in solids if k.startswith('spread:')]
    fruits=[k for k in solids if k.startswith('fruit:')]
    assert len(spreads)==8 and len(fruits)==5
    for k in fruits:
        for (a,u),(c,v) in itertools.combinations(solids[k],2):
            assert not u.overlap(v),(a,c)
        for name,fruit in solids[k]:
            for flavour in spreads:
                assert fruit.overlap(solids[flavour][0][1]),(name,flavour)
            for label,blade in solids['herb:mint']:
                assert not fruit.overlap(blade),(name,label)
    print('Checked',len(spreads)*len(fruits),'fruit and spread combinations')

verify_toppings()
