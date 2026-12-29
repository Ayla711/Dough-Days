"""A few flakes of the crust left on the flat part of the plate, mm."""
pal.update(crumbRusk='b86530',crumbFlake='e8a54c',crumbSoft='ffda87')

# The first recipe keeps its original pistachios. Give each other plate
# its own broken trail, with space at the front for any side garnish.
trails={
    'jam':       [(-66,-66,6,.37), (-37,-59,2,-.24), (78,-59,3,-.32)],
    'preserve':  [(-80,-57,3,-.74), (-47,-77,6,.46), (67,-71,2,.73)],
    'lemon':     [(-56,-58,5,-.42), (-73,-74,2,.75), (80,-60,5,.5)],
    'chocolate': [(-57,-77,4,.81), (-24,-68,2,-.35), (69,-67,6,-.48)],
    'cheese':    [(-28,-60,3,.13), (-69,-63,6,.55), (78,-72,2,.91)],
    'peanut':    [(-68,-72,5,-.6), (-45,-60,3,-.24), (76,-62,5,-.83)],
    'sesame':    [(-77,-61,5,.51), (-51,-70,4,-.23), (82,-57,3,.6)]}

def crumbs(flavour):
    rand=random.Random('toast-'+flavour)
    pick=rand.uniform
    placed=[]
    for x0,y0,count,yaw in trails[flavour]:
        for i in range(count):
            radius=pick(1.8,2.85) if i==0 else pick(.42,1.64)
            for attempt in range(80):
                dx,dy=rand.gauss(0,7.2),rand.gauss(0,3.9)
                x=x0+dx*cos(yaw)-dy*sin(yaw)
                y=y0+dx*sin(yaw)+dy*cos(yaw)
                if math.hypot(x,y)+radius>115 or y+radius>-50 or -7-radius<x<59+radius:continue
                if all(math.hypot(x-p,y-q)>radius+r+.2 for p,q,r in placed):break
            else:continue
            placed.append((x,y,radius))
            # A torn, off-centre cap over a short broken edge.
            a=pick(-pi,pi)
            ring=[(pick(.73,1)*cos(j*pi/3),pick(.42,.77)*sin(j*pi/3)) for j in range(6)]
            tilt=pick(-.38,.41)
            vs=[]
            for size,z in [(.74,0),(1,.37),(.62,.71)]:
                row=[]
                for u,v in ring:
                    p=radius*(size*u+tilt*z)
                    q=radius*size*v
                    row.append(plated(x+p*cos(a)-q*sin(a),y+q*cos(a)+p*sin(a),
                                      radius*z*pick(.83,1.18)))
                vs.append(row)
            ma=rand.choice(['crumbFlake','crumbRusk','crumbSoft','crumbFlake'])
            flake=option(skin('Plate crumb',vs,ma,smooth=False),'spread:'+flavour)
            flake['plateCrumb']=True
    assert len(placed)>=9,flavour

assert trails.keys()==recipes.keys()
for flavour in trails:
    coll=variants.children['spread:'+flavour]
    crumbs(flavour)
