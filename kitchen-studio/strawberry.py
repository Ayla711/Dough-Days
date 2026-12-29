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
    # Broad collar with a slight lobed crown. The taper is fuller on
    # one cheek and breaks into a short, blunt tip on the other.
    yaw=1.91;pitch=.63
    axis=V((cos(yaw)*cos(pitch),sin(yaw)*cos(pitch),sin(pitch)))
    across=V((-sin(yaw),cos(yaw),0))
    up=axis.cross(across)
    profile=[(.24,-22.7),(1.53,-22.35),(4.35,-20.5),(7.9,-17.45),
             (11.62,-13.7),(13.95,-10.1),(15.24,-6.2),(16.15,-1.55),
             (16.22,3.35),(15.66,7.5),(14.2,10.7),(12.12,13.08),
             (9.45,14.77),(6.28,15.18),(3.3,14.4),(.3,13.37)]
    def place(a,r,z):
        w=max(0.,min(1.,(z+22.7)/37.))
        t=r*(1+.018*sin(3*a+.5)+.023*cos(4*a-1.1)+.015*sin(a+.12*z))
        return (axis*(z+.065*r*cos(a-.66)*w+.036*r*cos(3*a)*w)
                + across*(t*cos(a)-1.85*(1-w)**3+.81*sin(5*w))
                + up*(.944*t*sin(a)+.52*sin(6*w)))
    n=64
    rings=[[place(2*pi*i/n,r,z) for i in range(n)] for r,z in profile]
    foot=min(p.z for row in rings for p in row)
    cx,cy=0,-104.8
    def plate_point(p):return plated(cx+p.x,cy+p.y,p.z-foot)
    # Check the outside of the berry against the rise from the flat well
    # to the first two rings of the china relief (serving.py).
    for row in rings:
        for v in row:
            radius=math.hypot(cx+v.x,cy+v.y)
            assert radius<124 and v.z-foot>=max(0.,(radius-116)*.125,(radius-120)*.325+.5),radius
    rows=[]
    along=0
    for j,row in enumerate(rings):
        if j:along+=math.dist(profile[j-1],profile[j])
        rows.append([(plate_point(p),(0,0),(96*i/n,along),True) for i,p in enumerate(row)])
    strawberry_mesh('Ripe strawberry',rows,'garnish',96)
    # Each sepal has its own bent midrib in the frame of the fruit.
    # Offset the sides along the fold so the blades present different
    # planes of olive green, even when viewed edge-on at breakfast.
    key='garnish:strawberry'
    def stalk(x,y,z):
        return axis*z+across*x+up*y
    # Two control points, tip, half-width, twist and colour of each blade.
    blades=[
        ((7,-1,19),(13, 3,15),(20.3, 2,11),3.30,-.28,'calyx'),
        ((4, 1,16),(10, 6,18),(14.6,4,23.5),4.35, .68,'calyxTip'),
        ((2, 6,17),( 2,10,21),( 3,15.4,19.6),3.28, .36,'calyx'),
        ((-5,4,19),(-7,10,16),(-12,10.7,15),3.40,-.38,'calyxTip'),
        ((-5,-3,17),(-10,-8,18),(-14.7,-10,14.6),2.78,-.18,'calyx'),
        ((2,-4,18),( 5,-9,16),( 8,-15.7,14),3.24, .48,'calyxTip')]
    for c,d,tip,width,twist,material in blades:
        lines=[]
        side=(-tip[1]*across+tip[0]*up).normalized()
        for t,w in [(0,.21),(.16,.54),(.37,.93),(.51,1),(.69,.58),(.86,.22),(1,.012)]:
            mid=bez(stalk(0,0,12.9),stalk(*c),stalk(*d),stalk(*tip),t)
            ridge=axis*(.19+.16*sin(pi*t))
            cross=side+axis*(twist*(t+.24))
            lines.append([plate_point(mid+w*width*(cross*q-ridge*abs(q)))
                          for q in (-1,0,.88)])
        option(sheet('Strawberry calyx',lines,material,.165),key)
    option(tube('Strawberry calyx stem',[plate_point(stalk(*p)) for p in
        [(0,0,12),(0,0,15),(-.2,.4,17.1),(-.4,1.2,18.6),(-.4,2.3,19.8)]],
        [1.33,1.23,1.04,.81,.65],'calyx',n=9),key)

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
