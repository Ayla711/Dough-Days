"""Strawberries in the plate frame. The flesh uses the coordinates of the
uncut fruit. Only the curved outer wall carries seeds, in rows around the skin.
"""
pal.update(berrySkin='de1929',calyx='598233',calyxTip='799539')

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
    # Rest on one flank with the pointed end low and the crown turned up.
    # The long axis points away from the diner, opening the window-lit
    # shoulder to the camera. One flank fills out sooner than the other.
    yaw=2.56;pitch=.47
    axis=V((cos(yaw)*cos(pitch),sin(yaw)*cos(pitch),sin(pitch)))
    across=V((-sin(yaw),cos(yaw),0))
    up=axis.cross(across)
    def place(a,r,z):
        t=r*(1+.035*cos(3*a+.24)+.018*sin(5*a-.8)+.016*sin(a+z*.2))
        return axis*z+across*(t*cos(a)+.006*z*z-.73)+up*(.95*t*sin(a)+.7*sin(.14*z))
    profile=[(.4,-24.6),(2.3,-24.3),(5.4,-22.3),(8.5,-18.9),(12.6,-13.2),
             (15.5,-7.6),(17.45,-1.8),(18.1,3.4),(17.8,7.6),(16.6,10.9),
             (14.65,13.7),(11.4,15.9),(8.6,16.7),(5.4,16.45),(2.3,15.5),(.46,15.1)]
    n=64
    rings=[[place(2*pi*i/n,r,z) for i in range(n)] for r,z in profile]
    foot=min(p.z for row in rings for p in row)
    cx,cy=4,-104.5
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
    # A small star that follows the shoulder before the tips peel away.
    key='garnish:strawberry'
    for i,a in enumerate([.16,1.02,1.97,2.84,3.93,4.79,5.78]):
        lines=[]
        bend=.23*sin(3.4*i+.5)
        for j,(r,z,w) in enumerate([(1,14.7,1),(4,16.7,2.7),(7,17.65,4.1),
                                  (11,17.45,4.05),(15,15.5,2.55),(18.4,12.4,.08)]):
            t=j/5
            direction=a+bend*t*t
            side=-across*sin(direction)+up*cos(direction)
            # Curl the upper sepal back over the shoulder. At the
            # serving angle its tip must clear the loaf's lower edge.
            reach=r+t*t*2.7*cos(1.9*i)
            if i==3:reach-=4.6*t**3
            lines.append([plate_point(place(direction,reach,
                            z+t*t*2.7*sin(2.4*i)+.7*(1-abs(v)))+side*w*v)
                          for v in [-1,-.36,0,.38,1]])
        option(sheet('Strawberry calyx',lines,'calyxTip' if i%3==1 else 'calyx',.32),key)
    option(tube('Strawberry calyx stem',[plate_point(axis*z+up*u+across*v)
           for z,u,v in [(14,0,0),(17,.2,0),(20,1,.5),(22,2.1,1.4),(23,3.8,2.3)]],
           [1.85,1.72,1.35,1.13,.92],'calyx',n=10),key)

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
