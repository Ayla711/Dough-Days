group('Butter','黄油碟',(1029,197,900),desc='黄油块、切片和瓷碟仅在可见面相交的位置勾一条线。')
f=at((1029,197,900),-.21)
box('Porcelain dish',f(0,0,6.5),(169,109,13),'dish',3.4,-.21)
box('Butter block',f(15,5,33),(90,60,40),'block',2.25,-.21)
box('Pat',f(-49,-4,20),(21,58,14),'pat',1.12,-.07)
# One continuous surface of revolution. Only the top seat is ground.
# The tangent through each Bézier join is shared with the next span.
def glass_wall(key,base,R,H):
    profile=[(.001,0),(.863,0)]
    def arc(c1,c2,end,steps):
        start=profile[-1]
        profile.extend(tuple(bez(V(start),V(c1),V(c2),V(end),i/steps)) for i in range(1,steps+1))
    arc((.963,0),(1,.018),(1,.061),10)
    profile.append((1,.617))
    arc((1,.695),(.984,.732),(.899,.765),14)
    arc((.814,.798),(.748,.818),(.748,.84),10)
    arc((.748,.852),(.785,.849),(.785,.883),8)
    arc((.785,.903),(.777,.920),(.750,.920),8)
    seat=len(profile)-1
    profile.append((.695,.920))
    arc((.681,.920),(.677,.915),(.677,.902),4)
    profile.extend([(.682,.845),(.70,.807),(.772,.775),(.885,.73),
                    (.928,.694),(.945,.645),(.945,.061),(.921,.046),(.866,.036),(.001,.036)])
    n=224
    wall=lathe('Glass '+key,base,[(r*R,z*H) for r,z in profile],'glass',n,loop=True)
    mesh=wall.data
    mesh.materials.append(mat('frostedRim'))
    for j in range(n*seat,n*(seat+1)):
        face=mesh.polygons[j]
        assert face.normal.z>.9999
        face.material_index=1

for key,title,x,y,R,H,angle in [('Sugar','肉桂粉罐',695,176,66,165,.274),('Salt','白砂糖罐',835,132,51.6,117.5,-.071)]:
    group(key,title,(x,y,900))
    base=(x,y,900);k=key.lower()
    def jar(label,pr,ma,loop=False):
        return lathe(label,base,[(a*R,t*H) for a,t in pr],ma,112,loop=loop)
    glass_wall(key,base,R,H)
    h=.423 if key=='Sugar' else .466
    # A shallow meniscus keeps the grain visible through the transparent shoulder.
    jar('Pantry fill '+key,[(.79,.037),(.854,.038),(.916,.052),(.942,.068),(.942,h-.009),
        (.938,h),(.904,h+.006),(.724,h+.017),(.516,h+.024),(.28,h+.021),(.10,h+.016)],'tex_'+k)
    jar('Cork '+key,[(.616,.805),(.653,.814),(.661,.891),(.673,.915),(.698,.921),
        (.699,.99),(.688,.998),(.662,1)],'tex_cork')
    ring('Stopper lip',(x,y,900+H*.917),.68*R,.56,'80451f')
    # Stable jar keys keep saved views and the original fill materials intact.
    # Clip only the paper, keeping the artwork undistorted across its curved UVs.
    cinnamon=key=='Sugar'
    width=1.59 if cinnamon else 1.48
    height=R*width*(.6 if cinnamon else .71)
    mid=H*(.383 if cinnamon else .353)
    tilt=rad(1.2 if cinnamon else -3.7)
    uv=[];rows=[]
    for j in range(6):
        t=j/5;row=[]
        for i in range(101):
            if cinnamon:
                u0=i/100
                inset=sqrt(max(0,46**2-(min(i,100-i)*6)**2))/360
                v=inset+t*(1-2*inset)
            else:
                # Sample by arc angle, leaving a hair of width at the poles
                # so the end quads still have well-defined normals.
                phi=(i/100-.5)*(pi-.012)
                u0=.5+.5*sin(phi)
                v=.5+(t-.5)*cos(phi)
            # Rotate the flat sheet in millimetres, then roll it onto the glass.
            dx,dz=(u0-.5)*width*R,(v-.5)*height
            a=angle+(dx*cos(tilt)-dz*sin(tilt))/R
            z=mid+dx*sin(tilt)+dz*cos(tilt)+.51*sin(a*5+2*v)+.28*cos(a*8)+.10*sin(a*37+v)
            row.append((x+(R+.39)*sin(a),y-(R+.39)*cos(a),900+z))
            uv.append((u0,v))
        rows.append(row)
    sheet('Paper tag '+key,rows,'tex_tag_'+k,0,uv)
include('coffee.py')
pin=(244,52,930)
group('Pin','擀面杖',pin,'prep')
roll=(0,pi/2,-.846)
lathe('Maple roller',pin,[(24,-125),(28,-124),(30,-120),(30,-115),(30,115),(30,120),(28,124),(24,125)],'cf8042',72,roll)
for k in [-1,1]:
    p=[(10,112),(10,134),(13,148),(14,173),(13,197),(10,204),(6,205)]
    lathe('Turned handle',pin,[(r,h*k)for r,h in (p if k>0 else p[::-1])],'a95d2c',48,roll)
    for j in [113,118]:
        ring('Turning',at(pin,roll[2])(j*k,0,0),30,.46,'965225',roll)
# Same wood and turned handles, parked along the sink edge after baking.
# The raised turning rings bear on the worktop.
group('PinServe','擀面杖',(-507,-143,930.46),'serve')
root.rotation_euler.z=rad(-78)-roll[2]
for original in groups['Pin'].children:
    copy=original.copy()
    copy.parent=root
    coll.objects.link(copy)
def caught_crumbs(f):
    # Bits catch along the cutting bevel. Reuse the same fragments for
    # serving, when neither the blade nor its crumbs have moved.
    if root==groups.get('KnifeServe'):
        for piece in groups['KnifeSlice'].children:
            if piece.get('edgeCrumb'):
                chip=piece.copy()
                coll.objects.link(chip)
                chip.parent=root
        return
    rng=random.Random(47905)
    rv=rng.uniform
    batches={c:([],[]) for c in ('ffe6ad','efbd72','ac5424')}
    for x,y,reach,count in [(-183,-11,6,6),(-153,-8,3,3),(-128,-10,10,12),
                             (-92,-6,13,9),(-76,-11,4,4),(-39,-11,7,5)]:
        marks=[]
        for i in range(count):
            r=rv(1.35,2.2) if i==0 else rv(.25,1.1)
            a=x+rv(-reach,reach)
            d=max(-11.4+r,y+rv(-2.9,5.7))
            if any(math.hypot(a-u,d-v)<r+w for u,v,w in marks):continue
            marks.append((a,d,r))
            pts,polys=batches['ac5424' if i==0 and x in (-183,-92,-76) else rng.choice(['ffe6ad','efbd72','ac5424'])]
            start=len(pts)
            n=6
            h=r*rv(.51,.98)
            ring=[(r*cos(t)*rv(.68,1.41),r*sin(t)*rv(.32,.92)) for t in [j*pi/3+rv(-.23,.23) for j in range(n)]]
            for scale,rise in [(1,0),(.72,.64),(.33,1)]:
                pts.extend(f(a+u*scale,d+v*scale,8.54+rise*h*rv(.82,1.08)) for u,v in ring)
            polys.append(tuple(start+j for j in reversed(range(n))))
            for k in range(2):
                for j in range(n):
                    u=start+k*n+j;v=start+k*n+(j+1)%n
                    polys.append((u,v,v+n,u+n))
            polys.append(tuple(start+2*n+j for j in range(n)))
    for color,(pts,faces) in batches.items():
        if pts:mesh('Saw crumbs',pts,faces,color)['edgeCrumb']=True

def knife(key,o,a,stage,long=True):
    group(key,'锯齿面包刀' if long else '圆头抹刀',o,stage)
    f=at(o,a)
    L=229 if long else 93;h=143 if long else 86
    w=15.35 if long else 11
    def shift(x,y,z):return (x,y,z+6)
    blade=[(-L+10,-w*.56),(-L*.86,-w*.92)]
    if long:
        for i in range(23):
            for j in range(6):
                t=(i+j/6)/23;blade.append((-L*.854+L*.80*t,-w+2.45*sin(pi*j/6)))
    blade+=[(-10,-w),(6,-9),(7,9),(-14,w*.87),(-L*.85,w*.9),(-L+8,w*.64),(-L+2,w*.42),(-L,0),(-L+2,-w*.33)]
    flat('Blade',f(0,0,6),blade,2.55,'steel',.58,a)
    tube('Honed edge',[f(x,y+1.33,8.68) for x,y in blade[:-6]],.74,'fff5d6',n=5)
    if long and stage in ('slice','serve'):caught_crumbs(f)
    flat('Tang',f(h*.5,0,6.5),rounded(h,22,8),2.2,'929692',.54,a)
    for z in [0,8.7]:flat('Scale',f(h*.5,0,z),rounded(h,21.6,8),6.5,'743823' if long else 'b36b35',1.9,a)
    box('Bolster',f(2,0,7.8),(13,23,14),'b6ad92',3,a)
    for x in [.19,.55,.87]:disc('Rivet',f(x*h,0,15.5),2.35,.93,'brass',.32,n=14)
knife('Spreader',(1166,83,900),-1.22,'fixed',False)
group('Flour','面粉',(-152,-169,900))
for i in range(77):
    x=(-1 if i%2 else 1)*u(126,207);y=u(-193,-137)
    egg('Dust',(x,y,900.15),(u(.6,2.5),u(.6,1.58),u(.3,1.3)),'fff2cd',n=8)
def board(key,o,a,stage):
    group(key,'胡桃木面包板',o,stage)
    f=at(o,a)
    path=rounded(412,284,27)
    flat('Walnut plank',o,path,22,'tex_walnut',4.7,a)
    tube('Juice groove',[f(.932*x,.903*y,22)for x,y in path],1.1,'73331f',True)
    path=[(-180,63),(-231,35),(-317,31),(-337,20),(-342,0),(-337,-20),(-320,-32),(-234,-37),(-170,-65)]
    flat('Board grip',o,path,21.9,'974928',5,a)
    disc('Grip well',f(-310,0,22),12,.3,'63311e')
    ring('Grip lip',f(-310,0,22.1),12,1.2,'803721')
for key,stage in [('RestKnead','knead'),('RestRise','rise')]:
    board(key,(944,-195,900),.053,stage)
    knife('KnifeKnead' if stage=='knead' else 'BreadKnife',(989,-166,922.2),-.116,stage)
# The board and bread knife stay where the last slice was cut.
for key,blade,stage in [('Board','KnifeSlice','slice'),('RestServe','KnifeServe','serve')]:
    board(key,(0,-102,900),.07,stage)
    knife(blade,(51,-317,900),-.14,stage)
