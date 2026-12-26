group('Room','厨房墙面',(-430,429,1100))
box('Rear wall',(-432,445,515),(3456,70,1030),'tex_paper')
box('Tile backing',(-1097,435,1693),(2114,60,1332),'tex_paper')
box('Beam',(603,435,2330),(1400,60,120),'tex_paper')
box('Left wall',(-2125,-430,1140),(70,1770,2390),'tex_paper')
box('Floor',(-440,-420,-42),(3400,1700,81),'floor')
for i in range(15):
    for j in range(5):
        box('Glaze',(-2017+138*i,398,953+134*j),(136.8,11,132.6),['98a98f','a4b298','9daa93','8d9f89'][(i+j*2)%4],3)
group('Window','采光窗',(600,329,1070),desc='单一窗光从右后方照进来，台面投影随真实机位变化。')
box('Window seat',(603,343,1050),(1262,184,55),'9a572e',6)
box('Sill bead',(603,257,1065),(1262,27,20),'8f4e29',6)
for x,w in [(0,74),(271,36),(939,36),(1209,74)]:
    box('Mullion',(x,365,1680),(w,88,1230),'8f4a21',4)
    box('Frame',(x,317,1680),(w*.68,22,1230),'b36735',3)
for z in [1102,2280]:
    box('Sash',(603,369,z),(1210,90,62),'a65c2e',5)
    box('Return',(603,328,z),(1210,17,19),'794120',3)
group('Vista','窗外',(600,885,1670))
sky=box('Morning',(600,1980,1920),(6400,25,3800),'fff9e0');sky.visible_shadow=False
for key,label,x,w,material in [('Worktop','主操作台',0,1200,'tex_kneading'),('Side','窗边备料台',940,680,'tex_maple')]:
    group(key,label,(x,-6,900))
    box('Butcher block',(x,-6,875),(w,800,50),material,6)
    box('Front endgrain',(x,-405,874),(w-2,4,24),'bd793b',2)
    box('Carcase',(x,0,427),(w-10,756,846),'475b37',6)
    count=3 if key=='Worktop' else 2
    for i in range(count):
        u0=w/count;mx=x-w/2+u0*(i+.5)
        for h,sz in [(754,159),(396,530)]:
            box('Drawer front',(mx,-384,h),(u0-6,26,sz),'5a6b3f',6)
            box('Inset panel',(mx,-398,h),(u0-47,6,sz-41),'4e6036',3)
            z=h if h==754 else 575
            for dx in (-53,53):disc('Mount',(mx+dx,-407,z),6,25,'brass',2,(pi/2,0,0))
            box('Pull',(mx,-420,z),(120,11,11),'cf9851',3)
group('Sink','陶瓷水槽',(-941,0,900))
box('Case',(-939,0,366),(657,727,732),'496043',6)
# A continuous rolled lip drops into a real recessed basin.
section=[(650,736,34,0,717),(673,763,43,0,750),(673,763,43,0,893),
         (669,759,40,0,904),(658,748,38,0,909),(598,578,47,-47,909),
         (574,561,58,-47,905),(567,554,57,-47,893),(543,532,58,-47,791),
         (525,511,62,-47,773),(490,476,65,-47,768)]
skin('Basin',[[(x,y+off,z) for x,y in rounded(w,d,r)]for w,d,r,off,z in section],'milk',(-939,0,0))
disc('Drain',(-939,19,769),37,2,'steel',.9)
ring('Drain rim',(-939,19,771),35,2,'brass')
for j in range(7):
    disc('Strainer',(-939+17*cos(2*pi*j/7),19+17*sin(2*pi*j/7),770.3),4,1,'iron')
for x in [-1086,-940,-794]:
    lathe('Tap base',(x,267,907),[(30,0),(30,6),(21,12),(13,35),(18,44)],'8c532a')
    if x!=-940:
        egg('Tap grip',(x,267,957),(43,12,13),'brass');egg('Knob',(x,267,957),(17,17,19),'milk')
        for h in [-31,31]:egg('Porcelain',(x+h,267,957),(17,17,15),'milk')
tube('Curved tap',[(-940,267,944),(-940,267,1120)]+[(-940,167+100*cos(q),1120+100*sin(q))for q in [j*pi/24 for j in range(1,25)]]+[(-940,67,1089)],12,'brass',n=18)
group('Hob','燃气灶',(-1652,-6,900))
box('Stove',(-1652,-6,875),(722,770,58),'enamel',14)
for x in [-1824,-1472]:
    for y in [147,-172]:
        disc('Trivet',(x,y,917),118,19,'iron',5)
        ring('Iron rim',(x,y,932),108,6,'iron')
        for a in range(4):box('Support',(x+92*cos(a*pi/2),y+92*sin(a*pi/2),934),(89,14,22),'iron',4,a*pi/2)
group('Oven','烤箱',(-1652,-151,435))
box('Iron range',(-1652,0,424),(722,744,848),'enamel',14)
box('Oven door',(-1652,-378,387),(684,38,599),'e8d6ad',14)
box('Oven glass',(-1652,-397,364),(531,22,379),'40322b',10)
for j in range(5):disc('Dial',(-1920+j*134,-404,770),34,66,'brass',6,(pi/2,0,0))
box('Rail',(-1652,-444,621),(572,43,42),'brass',11)
for x in [-1890,-1414]:disc('Rail foot',(x,-422,621),16,52,'brass',2,(pi/2,0,0))
pot=(-1824,147,945)
group('Pot','白珐琅铸铁锅',pot)
lathe('Dutch oven',pot,[(91,0),(112,1),(122,7),(133,27),(138,99),(141,106),(140,110),(130,110),(125,37),(120,23),(100,12),(54,12)],'enamel',80)
ring('Cast iron lip',(-1824,147,1054),136,4,'iron')
for sign in [-1,1]:tube('Cast loop ear',[(-1824+sign*(134+47*sin(t)),147+46*cos(t),1027+14*sin(t))for t in [pi*j/18 for j in range(19)]],8,'enamel',n=12)
group('PotLid','铸铁锅盖',(-1824,147,1055))
lathe('Domed lid',pot,[(129,110),(143,113),(143,118),(134,122),(100,135),(68,143),(25,147)],'enamel',80)
for r,z in [(128,1071),(113,1076),(96,1082)]:ring('Raised bead',(-1824,147,z),r,2.4,'milk')
lathe('Brass knob',pot,[(20,147),(14,158),(22,166),(24,175),(16,178)],'brass')
group('Shelf','原木层架',(-636,290,1510))
box('Oak shelf',(-624,282,1531),(1090,210,38),'tex_beech',4)
for x in (-1080,-190):
    box('Brace',(x,366,1412),(38,40,221),'8f4e2a',5)
    tube('Bracket',[(x,354,1340),(x,329,1421),(x,280,1482),(x,206,1513)],19,'8f4e2a')
group('Jars','架上陶罐',(-820,277,1570))
for j in range(4):
    x=-1025+207*j;h=163+(j%3)*32
    lathe('Vessel',(x,276,1550),[(64,0),(76,8),(82,h-40),(81,h-22),(63,h-5),(62,h)],['b27548','e4cb99','799580','f3e3bf'][j])
    disc('Wood lid',(x,276,1557+h),65,15,'8f5532',4)
    egg('Wood knob',(x,276,1570+h),(13,13,16),'8a4923')
group('Towel','格纹挂巾',(-865,333,1260))
sheet('Drying towel',[[(-865+141*a,320+18*cos(14*a+v),1420-358*v+7*sin(a*6)) for a in [i/20-.5 for i in range(21)]]for v in [j/20 for j in range(21)]],'tex_linen',1)
group('Herbs','窗边迷迭香',(997,310,1078))
lathe('Terracotta',(997,310,1078),[(48,0),(52,4),(66,91),(73,92),(73,111),(60,111),(58,90)],'clay')
disc('Soil',(997,310,1176),60,10,'dark')
for j in range(12):
    a=2.4*j;d=u(47,91);h=u(130,255)
    branch=[(997+(18+d*t*t)*cos(a),310+(18+d*t*t)*sin(a),1175+h*t) for t in [i/9 for i in range(10)]]
    tube('Herb stalk',branch,1.6,'stalk')
    for i,p in enumerate(branch[2:]):
        ang=a+i*2.4;egg('Herb',V(p)+V((15*cos(ang),15*sin(ang),8)),(21,6,2),['74823d','576c39','496240'][i%3],(.12,-.48,ang),n=10)
