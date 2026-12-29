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

def strawberry_half(i,x,y,turn,width,length,h,ax,ay,notch,lean,skin_up=False):
    # Follow a longitudinal cut from the stem hollow around the shoulders
    # to the rounded tip. Keep the shoulder heights and tip offset independent.
    outline=[(0,1-notch),(-.45,.98),(-.80,.84),(-.998,.44),(-.94,.02),
             (-.72,-.37),(-.39,-.77),(-.075,-.989),(.12,-.967),(.40,-.73),
             (.72,-.36),(.94,.09),(.99,.49),(.81,.84),(.50,.993)]
    knots=[V((u+lean*max(0,-v)**2,v+u*.063*cos(i*2.4))) for u,v in outline]
    rim=[]
    for j,b0 in enumerate(knots):
        a,c,d=(knots[k%len(knots)] for k in (j-1,j+1,j+2))
        for k in range(5):
            t=k/5
            u,v=bez(b0,b0+(c-a)/6,c-(d-b0)/6,c,t)
            u*=1+.022*sin(7*v+1.9*i)
            rim.append((width*.5*u,length*.5*v))
    arc=[0.]
    for k,point in enumerate(rim):
        arc.append(arc[-1]+math.dist(point,rim[(k+1)%len(rim)]))
    # Rounded underside, narrow skin and an almost planar cut. One half
    # rests cut side down so the seeds and red skin are in full view.
    profile=[(.26,0),(.50,.075),(.75,.24),(.91,.48),(.985,.73),
             (1,.91),(.974,.988),(.89,1),(.71,1),(.50,1),(.28,1),(.05,1)]
    if skin_up:
        profile=[(.63,0),(.943,.04),(1,.16),(.96,.39),(.83,.62),
                 (.66,.81),(.46,.919),(.26,.98),(.04,1)]
    rows=[]
    for j,(r,rise) in enumerate(profile):
        row=[]
        for k,(u,v) in enumerate(rim):
            dx,dy=u*r,v*r
            xx=x+cos(turn)*dx-sin(turn)*dy
            yy=y+sin(turn)*dx+cos(turn)*dy
            z=23.03+slice_slope(xx,yy)+rise*(h+ax*dx+ay*dy)
            # Radial coordinates keep the red rim and pale pith registered
            # to the actual outline, even at the stem notch and curved tip.
            phi=2*pi*k/len(rim)
            coord=(-r*sin(phi),r*cos(phi))
            uv=(arc[k],rise*h+3*i) if not skin_up else (34+dx,6+dy+2.5*i)
            row.append((plated(xx,yy,z),coord,uv,skin_up or j<6))
        rows.append(row)
    strawberry_mesh('Fresh strawberry '+str(i+1),rows,'fruit',0 if skin_up else arc[-1])

def whole_strawberry():
    # Rest on one flank with the pointed end low and the crown turned up.
    yaw=-.64;pitch=.43
    axis=V((cos(yaw)*cos(pitch),sin(yaw)*cos(pitch),sin(pitch)))
    across=V((-sin(yaw),cos(yaw),0))
    up=axis.cross(across)
    def place(a,r,z):
        t=r*(1+.035*cos(3*a+.24)+.018*sin(5*a-.8)+.016*sin(a+z*.2))
        return axis*z+across*(t*cos(a)+.006*z*z-.73)+up*(.95*t*sin(a)+.7*sin(.14*z))
    profile=[(.45,-21),(3.3,-20.5),(6,-18.9),(8.1,-16.4),(11,-11.4),
             (13.7,-6.3),(15.7,-1),(16.4,3.6),(16.3,7.3),(15.4,10.5),
             (13.9,13.2),(11.4,15.3),(8.6,16.4),(5.4,16.5),(2.3,15.5),(.46,15.1)]
    n=64
    rings=[[place(2*pi*i/n,r,z) for i in range(n)] for r,z in profile]
    foot=min(p.z for row in rings for p in row)
    def plate_point(p):return plated(15+p.x,-95+p.y,p.z-foot)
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
        bend=.14*sin(3.4*i+.5)
        for j,(r,z,w) in enumerate([(1,14.7,1),(4,16.7,2.4),(7,17.3,3.5),
                                  (11,16.9,2.7),(14,15.4,1.6),(16.5,14.2,.1)]):
            t=j/5
            direction=a+bend*t*t
            side=-across*sin(direction)+up*cos(direction)
            lines.append([plate_point(place(direction,r+t*t*1.55*cos(1.9*i),
                            z+t*t*2.3*sin(2.4*i)+.7*(1-abs(v)))+side*w*v)
                          for v in [-1,-.36,0,.38,1]])
        option(sheet('Strawberry calyx',lines,'calyxTip' if i%3==1 else 'calyx',.32),key)
    option(tube('Strawberry calyx stem',[plate_point(axis*z+up*u+across*v)
           for z,u,v in [(14,0,0),(17,.2,0),(20,1,.5),(22,2.1,1.4),(23,3.8,2.3)]],
           [1.85,1.72,1.35,1.13,.92],'calyx',n=10),key)

alternative('fruit:strawberry')
# Centre and heading, width, length, depth, knife tilt, stem notch, tip lean.
for i,args in enumerate([
    (-66,-12,-.58,28,37,11,-.14,.19,.18, .15),
    (-33, 10, .39,34,43,16, .12,.25,.24,-.12),
    ( -9,-19,1.04,23,31,10,-.10,.02,.10, .20,True),
    ( 20,-10,-.11,29,40,13,-.18,.08,.14,-.13),
    ( 57, -2, .96,32,39,15, .25,.19,.21, .09)
]):strawberry_half(i,*args)
alternative('garnish:strawberry')
whole_strawberry()
