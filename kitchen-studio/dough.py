"""Bowl and kneading studies, with a shared flour UV and a separate
strain field for modelling the tension of the skin in the ink shader."""
def ramp(lo,hi,x):
    t=min(1,max(0,(x-lo)/(hi-lo)))
    return t*t*(3-2*t)

def roll(t):
    return math.exp(-t*t) if abs(t)<3.5 else 0.

def fold(distance,span,width,height):
    # An asymmetric lip rolls into the indentation, then relaxes.
    t=distance/width
    dip=roll(t)
    lip=roll((t-1.9)*.54)
    return (span*height*(.82*lip-dip), span*roll(t*1.23), span*lip)

def tuck(x,y,z):
    # The crease sweeps around the pulled-over shoulder. The other
    # tucks are shorter and end at different depths near the base.
    s,t=.982*x+.189*y,-.189*x+.982*y
    d=t-(.0039*(s+7)**2-16+1.75*sin(.074*s+.6))
    reach=ramp(-116,-68,s)*(1-ramp(5,89,s))*ramp(16,55,z)
    a=fold(d,reach,7.4+.024*s,11.8)
    s,t=.70*x-.714*y,.714*x+.70*y
    reach=ramp(12,68,s)*(1-ramp(90,125,s))*ramp(15,39,z)
    b=fold(t+42-.0036*(s-37)**2,reach,5.2,5.4)
    s,t=.63*x+.776*y,-.776*x+.63*y
    reach=ramp(-121,-96,s)*(1-ramp(-94,-46,s))*ramp(18,39,z)
    c=fold(t-19+.004*(s+78)**2,reach,4.1,3.85)
    return a[0]+b[0]+c[0],max(a[1],b[1],c[1]),max(a[2],b[2],c[2])

def section(profile):
    # Smooth tangent interpolation avoids flat rings in the light.
    points=[V(q) for q in profile]
    for i,(p,q) in enumerate(zip(points,points[1:])):
        before=points[i-1] if i>0 else p-V((10,0))
        after=points[i+2] if i+2<len(points) else q-V((10,0))
        start=(q-before).normalized()
        end=(after-p).normalized()
        dist=(p-q).length
        count=max(2,math.ceil(dist/3.25))
        for j in range(count):
            yield bez(p,p+start*dist/3,q-end*dist/3,q,j/count)
    yield points[-1]

def dough(o,profile,risen):
    # Work in the tangent plane of a taut skin. A few tiny blisters
    # break the reflected light, but keep the silhouette plump.
    gas=random.Random(203 if risen else 119)
    pores=[]
    for j in range(43 if risen else 19):
        a=gas.uniform(0,2*pi)
        r=108*sqrt(gas.random())
        w=gas.uniform(2.65,5.8)
        pores.append((r*cos(a),r*sin(a),w,gas.uniform(.5,1.52)*(-1 if j%5==1 else 1)))
    rows=[]; uv=[];marks=[]
    rings=list(section(profile))
    dist=[0.]
    for i in range(1,len(rings)):
        dist.append(dist[-1]+(rings[i]-rings[i-1]).length)
    for i,(r,z) in enumerate(rings):
        z=max(0.,z)
        row=[]
        for j in range(144):
            a=j*pi/72
            tension=ramp(84,124,z) if risen else ramp(0,15,z)
            q=.024*sin(3*a+.011*z)+.016*cos(5*a+.041*z)+.007*sin(9*a-.032*z)
            if risen:
                # The vessel restrains the dough below its rim.
                radius=r*(1+tension*(.56*q+.011*sin(a-.2)))
                x,y=radius*cos(a),radius*sin(a)
            else:
                lobes=.059*cos(2*a-.36)+.026*sin(3*a-1.37)
                radius=r*(1+q+lobes)
                x=radius*cos(a)+3.7*sin(.041*z)
                y=radius*sin(a)+5.*cos(.037*z)
            drift=1.58*sin(.042*x+.014*y)+1.19*cos(.063*y-.021*x)+.49*sin(.106*x+.033*y)
            dimples=sum(h*roll(math.hypot(x-px,y-py)/w) for px,py,w,h in pores if abs(x-px)<w*3.5)
            pinch=pull=0.
            if risen:
                height=z+tension*(drift*.56+dimples)
            else:
                dz,pinch,pull=tuck(x,y,z)
                height=z+tension*(drift+dimples*.66+dz+2.3*sin(.030*y+.93))
            row.append((x,y,height))
            # Develop the cap into a disk so the flour flows round the
            # sides without box projection seams or pole pinching.
            radiusUV=(dist[-1]-dist[i]+.5)/dist[-1]*.49
            uv.append((.5+radiusUV*cos(a),.5+radiusUV*sin(a)))
            marks.append((pinch,pull))
        rows.append(row)
    return skin_mesh(o,rows,uv,marks,bowl_floor if risen else 0)

def skin_mesh(o,rows,uv,marks,floor=0,litres=None):
    n=len(rows[0]); vs=[v for row in rows for v in row]
    faces=[(a+j,a+(j+1)%n,a+n+(j+1)%n,a+n+j) for a in range(0,len(vs)-n,n) for j in range(n)]
    faces.extend([tuple(range(n-1,-1,-1)),tuple(range(len(vs)-n,len(vs)))])
    obj=mesh('Soft dough',vs,faces,'tex_dough',o,smooth=True,uv=uv)
    coords=obj.data.uv_layers.new(name='Fold')
    coords.data.foreach_set('uv',[k for loop in obj.data.loops for k in marks[loop.vertex_index]])
    obj.data.uv_layers.active_index=0
    obj.data.uv_layers[0].active_render=True
    assert abs(min(p[2] for p in vs)-floor)<.001
    import bmesh
    bm=bmesh.new()
    bm.from_mesh(obj.data)
    assert all(e.is_manifold and e.is_contiguous for e in bm.edges)
    volume=bm.calc_volume(signed=True)*1000
    assert volume>0
    bm.free()
    # During pressing and rolling, the displaced dough goes into the
    # uncompressed shoulders. Conserve the measured kneaded volume.
    if litres is not None:
        obj.data.transform(Matrix.Diagonal((1,1,litres/volume,1)))
        obj.data.update()
        volume=litres
    print('Dough',root.name,round(volume,3),'litres, height',
          round(max(v.co.z for v in obj.data.vertices)*1000-floor,1),'mm')
    return volume

group('Rise','发酵面团',C,'rise',desc='碗沿托住面团。表皮绷紧，上方有细小气泡和不均匀的薄粉。')
risen_volume=dough(C,[(49,bowl_floor),(65,22),(89,36),(108,57),(117.7,79),(119.7,89),(116,99),
         (101,118),(79,136),(57,147),(33,153),(12,155.6),(.5,156)],True)
group('Knead','揉面',C,'knead',desc='面团摊在台面上，翻折的边缘带着薄粉，褶缝顺着受力方向收紧。')
batch_volume=dough(C,[(68,0),(96,.15),(112,3.4),(121,10),(125,20),(125,26),(121,37),
         (109,51),(92,62),(63,70),(36,73),(.5,74)],False)

include('shaping.py')
