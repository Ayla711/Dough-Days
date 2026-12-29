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

for key,title,x,y,R,H,angle in [('Sugar','玻璃糖罐',695,176,66,165,-.134),('Salt','玻璃盐罐',835,132,51.6,117.5,.158)]:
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
    bottom,top=(.218,.416) if key=='Sugar' else (.21,.465)
    uv=[];rows=[]
    for j in range(6):
        t=j/5;row=[]
        for i in range(65):
            a=(i/64-.5)*(1.486 if key=='Sugar' else 1.454)+angle
            row.append((x+(R+.39)*sin(a),y-(R+.39)*cos(a),900+H*(bottom+(top-bottom)*t)+.58*sin(a*5+2*t)+.32*cos(a*8)+.13*sin(a*37+t)))
            uv.append((i/64,t))
        rows.append(row)
    sheet('Paper tag '+key,rows,'tex_tag_'+k,0,uv)
include('coffee.py')
# Show only the loose, folded hem at the edge of the breakfast frame.
group('Napkin','条纹餐巾',(770,-42,900),'serve',desc='折起一角的亚麻餐巾，和花束下的茶巾是同一套。')
root.rotation_euler.z=rad(201)
root.scale=(.96,.96,1)
for original in groups['Linen'].children:
    piece=original.copy()
    piece.parent=root
    coll.objects.link(piece)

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
