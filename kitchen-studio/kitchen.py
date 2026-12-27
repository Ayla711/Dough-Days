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
include("cabinetry.py")
for key,label,x,w,material in [('Worktop','主操作台',0,1200,'tex_kneading'),('Side','窗边备料台',940,680,'tex_maple')]:
    group(key,label,(x,-6,900))
    box('Butcher block',(x,-6,875),(w,800,50),material,6)
    box('Front endgrain',(x,-405,874),(w-2,4,24),'bd793b',2)
    cabinet(x,w,850)
group('Sink','陶瓷水槽',(-941,0,900))
cabinet(-939,667,736,True)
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
include('range.py')
include('casserole.py')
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
include('rail.py')
