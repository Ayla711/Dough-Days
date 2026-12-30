"""Strawberries in the plate frame. The flesh uses the coordinates of the
uncut fruit. Only the curved outer wall carries seeds, in rows around the skin.
"""
pal.update(berrySkin='c63222',calyx='6a703b',calyxTip='899052')

def strawberry_mesh(label,rows,layer,perimeter):
    # Use a separate UV on either side of a knife edge. Each vertex stores
    # a position, a flesh coordinate and a skin coordinate in mm.
    n=len(rows[0])
    coords=[]; faces=[]; slots=[]
    def add(indices,skin):
        faces.append(indices)
        slots.append(int(skin))
        for k in indices:
            j,i=divmod(k,n)
            u,v=rows[j][i][2 if skin else 1]
            if skin and not i and indices[0]%n==n-1:u+=perimeter
            coords.append((u,v))
    for j in range(len(rows)-1):
        for i in range(n):
            a=j*n+i
            c=j*n+(i+1)%n
            add((a,c,c+n,a+n),rows[j][i][3])
    k=(len(rows)-1)*n
    add(tuple(reversed(range(n))),rows[0][0][3])
    add(tuple(range(k,k+n)),rows[-1][0][3])
    obj=mesh(label,[v[0] for row in rows for v in row],faces,'strawberry',
             smooth=True,uv=[],corner_uv=coords)
    obj.data.materials.append(mat('berrySkin'))
    obj.data.polygons.foreach_set('material_index',slots)
    return option(obj,layer+':strawberry')

def half_outline(i,notch,lean):
    # Follow a longitudinal cut from the stem hollow around the shoulders
    # to the rounded tip. Keep the shoulder heights and tip offset independent.
    outline=[(0,1-notch),(-.45,.98),(-.80,.84),(-.998,.44),(-.94,.02),
             (-.72,-.37),(-.39,-.77),(-.075,-.989),(.12,-.967),(.40,-.73),
             (.72,-.36),(.94,.09),(.99,.49),(.81,.84),(.50,.993)]
    knots=[V((u+lean*max(0,-v)**2,v+u*.063*cos(i*2.4))) for u,v in outline]
    edges=[]
    for j,b0 in enumerate(knots):
        a,c,d=(knots[k%len(knots)] for k in (j-1,j+1,j+2))
        for k in range(5):
            t=k/5
            u,v=bez(b0,b0+(c-a)/6,c-(d-b0)/6,c,t)
            u*=1+.022*sin(7*v+1.9*i)
            phi=2*pi*(j+k/5)/len(knots)
            edges.append((u,v,-sin(phi),cos(phi),True))
    return edges


def wedge_outline(i,trim,across):
    # Start inside a small berry. Cast rays at the flesh boundary and the
    # two planes left by the knife. The tip, shoulder and quarter retain
    # different parts of the original core.
    cx=(trim+1)*.5 if trim>-.95 else 0
    cy=(across+1)*.39 if across>-.95 else 0
    if across>-.95:cx*=.77
    def shape(u,v):
        return (u*(1+.28*v-.105*v*v)+.067*v*v*sin(2*i),v+.045*u*cos(i)-.083*max(0,v)**10)
    edges=[]
    n=64
    for k in range(n):
        a=2*pi*k/n
        u,v=cos(a),sin(a)
        dot=cx*u+cy*v
        radius=sqrt(1-cx*cx-cy*cy+dot*dot)-dot
        reach=min(radius,(trim-cx)/u if u<0 else 3,(across-cy)/v if v<0 else 3)
        is_skin=reach>=radius-.001
        if is_skin:reach*=1+.023*sin(3*a+1.4*i)+.014*cos(5*a+i)
        s,t=cx+u*reach,cy+v*reach
        edges.append((*shape(s,t),s,t,is_skin))
    return edges,(cx,cy),shape(cx,cy)

def fresh_strawberry(i,x,y,turn,width,length,h,ax,ay,*,half=None,cuts=None,skin_up=False):
    assert (half is None)!=(cuts is None)
    if half:
        edges=half_outline(i,*half)
        cx=cy=ox=oy=0
    else:
        edges,(cx,cy),(ox,oy)=wedge_outline(i,*cuts)
    # Rescale to the actual size of this piece. Measure arc length along
    # the outside so small fragments have just a handful of achenes.
    def span(axis):
        values=[p[axis] for p in edges]
        return max(values)-min(values)
    sx,sy=width/span(0),length/span(1)
    rim=[((p[0]-ox)*sx,(p[1]-oy)*sy) for p in edges]
    arc=[0.]
    for k in range(len(rim)):arc.append(arc[-1]+math.dist(rim[k],rim[(k+1)%len(rim)]))
    # Rounded underside, narrow skin and an almost planar cut. Short knife
    # facets on the wedges alternate with unbroken skin on the halves.
    profile=[(.26,0),(.50,.075),(.75,.24),(.91,.48),(.985,.73),
             (1,.91),(.974,.988),(.89,1),(.71,1),(.50,1),(.28,1),(.05,1)]
    if cuts:
        profile=[(.46,0),(.75,.055),(.93,.24),(1,.61),(.992,.88),(.95,.981),
                 (.81,1),(.54,1),(.28,1),(.044,1)]
    if skin_up:
        profile=[(.63,0),(.943,.04),(1,.16),(.96,.39),(.83,.62),
                 (.66,.81),(.46,.919),(.26,.98),(.04,1)]
    rows=[]
    for j,(radius,rise) in enumerate(profile):
        row=[]
        for k,(_,_,s,t,curved) in enumerate(edges):
            # Flat facets on the knife side, plumper under the skin.
            r=radius if curved or skin_up else min(1,radius+.18*(1-radius))
            dx,dy=rim[k][0]*r,rim[k][1]*r
            xx=x+cos(turn)*dx-sin(turn)*dy
            yy=y+sin(turn)*dx+cos(turn)*dy
            z=23.03+slice_slope(xx,yy)+rise*(h+ax*dx+ay*dy)
            coord=(cx+(s-cx)*r,cy+(t-cy)*r-.28*(1-rise))
            skin=(curved and j<(5 if cuts else 6)) or skin_up
            uv=(arc[k],rise*h+3*i)
            if skin_up:uv=(34+dx,6+dy+2.5*i)
            row.append((plated(xx,yy,z),coord,uv,skin))
        rows.append(row)
    label='Strawberry wedge ' if cuts else 'Strawberry half '
    strawberry_mesh(label+str(i+1),rows,'fruit',0 if skin_up else arc[-1])

def whole_strawberry():
    # Radial profile from the off-centre nose to the recessed calyx.
    # The third coordinate pins the painted rows to each anatomical
    # landmark, independently of the width or height of either cheek.
    # Nest against the left third of the crust. Keep the lit shoulder
    # visible from C and let the tip turn back towards the open plate.
    yaw=2.64;pitch=.605
    axis=V((cos(yaw)*cos(pitch),sin(yaw)*cos(pitch),sin(pitch)))
    across=V((-sin(yaw),cos(yaw),0))
    up=axis.cross(across)
    guides=[(.28,-21.85,0),(2.59,-21.52,1.34),(5.26,-20.02,4.71),(8.22,-16.92,9.39),
            (10.95,-13.06,14.67),(13.17,-9.4,18.96),(14.67,-5.6,23.07),
            (15.9,-1.12,27.81),(16.37,3.46,32.71),(16.05,7.85,36.89),
            (14.93,11.52,40.41),(12.7,14.16,43.57),(9.91,15.75,46.73),
            (6.6,16.21,49.93),(3.44,14.85,53.01),(.24,12.77,56.18)]
    profile=[]
    for i in range(len(guides)-1):
        a,b=guides[max(0,i-1)],guides[i]
        c,d=guides[i+1],guides[min(i+2,len(guides)-1)]
        profile.extend([b,tuple((9*(v+w)-u-x)/16 for u,v,w,x in zip(a,b,c,d))])
    profile.append(guides[-1])
    def place(a,r,z):
        w=max(0.,min(1.,(z+24.6)/40.))
        t=r*(1+.029*sin(3*a+.35)+.024*cos(4*a-1.2)+.022*sin(a+.12*z))
        lobe=(.085*cos(2*a-.3)+.046*cos(3*a-.53)+.106*cos(a-.85))*w*w
        return (axis*(z+r*lobe)+across*(t*cos(a)-1.16*(1-w)**3+.85*sin(5*w))
                +up*(.951*t*sin(a)+.7*sin(6*w)))
    n=48
    rings=[[place(2*pi*i/n,r,z) for i in range(n)] for r,z,_ in profile]
    foot=min(p.z for row in rings for p in row)
    cx,cy,scale=-48,-75,.847
    def plate_point(p):return plated(cx+p.x*scale,cy+p.y*scale,(p.z-foot)*scale)
    # Check the outside of the berry against the rise from the flat well
    # to the first two rings of the china relief (serving.py).
    for row in rings:
        for v in row:
            radius=math.hypot(cx+v.x*scale,cy+v.y*scale)
            assert radius<124 and (v.z-foot)*scale>=max(0.,(radius-116)*.125,(radius-120)*.325+.5),radius
    rows=[]
    for row,(_,_,v) in zip(rings,profile):
        rows.append([(plate_point(p),(0,0),(96*i/n,v),True) for i,p in enumerate(row)])
    strawberry_mesh('Ripe strawberry',rows,'garnish',96)
    # Only the stem enters the fruit. Each blade grows from a separate
    # sector of the collar and bends around the actual crown below it.
    key='garnish:strawberry'
    def neck(a,r,z):
        return axis*z+(across*cos(a)+up*sin(a))*r
    length=len(rings)
    surface=BVHTree.FromPolygons([v for row in rings for v in row],
        [(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i)
         for j in range(length-1) for i in range(n)])
    # Angle, length, terminal height, curl, width, twist and lift.
    blades=[(.19,20.6,11.5,.02,3.98,-.63,2.7),
            (.98,16.6,10.7,.14,3.33,.38,1.78),
            (1.82,17.7,21.6,-.16,3.41,.62,1.15),
            (2.73,17.9,16.8,-.09,3.79,-.46,1.12),
            (3.69,14.1,12.4,.1,3.12,.17,1.34),
            (4.64,13.6,14.8,-.09,3.41,-.49,1.6),
            (5.58,15.8,23.2,-.08,3.74,.56,.67)]
    for i,(angle,reach,tip,curl,width,twist,lift) in enumerate(blades):
        rows=[]
        for j in range(17):
            t=j/16
            a=angle+curl*t*t+.045*sin(pi*t*2+i)*t
            r=1.64+(reach-1.64)*t
            w=min(.281*r,.41*(1-t)+width*(sin(pi*t)**1.25)*(1.25-.72*t))+.024
            mid=17.25+lift*sin(pi*t)+1.3*sin(pi*t*2)*t+(tip-17.25)*t**3
            row=[]
            for q in (-1,-.13,1):
                v=neck(a+q*w/r,r,0)
                floor=surface.ray_cast(v+axis*28,-axis,30)[0]
                height=mid+w*(twist*q*(t+.23)-.157*abs(q))
                if floor is not None:height=max(height,axis.dot(floor)+.53+.18*w*(1-abs(q)))
                row.append(plate_point(v+axis*height))
            rows.append(row)
        option(sheet('Strawberry calyx',rows,'calyxTip' if i%2 else 'calyx',.17*scale),key)
    option(tube('Strawberry calyx stem',[plate_point(axis*z+up*v) for z,v in
        [(12,0),(16,0),(17.4,0),(18.35,0),(20.4,.55),(21.4,1.3)]],
        [scale*r for r in (1.24,1.87,2.17,1.21,.87,.71)],'calyx',n=12),key)

alternative('fruit:strawberry')
# The two long cuts sit at different depths and face different directions.
# Smaller heel and tip pieces fall into the gaps, clear of the mint sprig.
fresh_strawberry(0,-67,-10, -.65,24,29,10, .12,.18,cuts=(-.30,-.43))
fresh_strawberry(1,-34, 10, .41,33,42,16, .13,.24,half=(.21,-.12))
fresh_strawberry(2,-47,-22,1.18,17,22,11,-.16,.10,cuts=(-.06,-.20),skin_up=True)
fresh_strawberry(3, -4, -3, .31,18,25, 9,-.17,.08,cuts=( .05,-.06))
fresh_strawberry(4, 22,-14,-.68,27,36,13,-.14,.15,half=(.14,.17))
fresh_strawberry(5, 52,  5,-.84,22,30,12, .24,.19,cuts=(-.39,-.57))
fresh_strawberry(6, 66,-15, .28,16,21,11,-.29,.12,cuts=(-.21,-.08),skin_up=True)
alternative('garnish:strawberry')
whole_strawberry()
