C=(0,-102,900)
group('Bowl','橄榄釉陶碗',C,'rise')
lathe('Olive stoneware bowl',C,[(46,0),(61,0),(63,1),(64,5),(65,8),(78,10),(93,19),(107,32),(124,55),(132,72),(137,88),(137,93),(139,95),(136,99),(132,100),(127,98),(125,95),(122,81),(113,60),(98,40),(72,23),(58,17),(27,17)],'948241',112)
for radius,z,d,col in [(136,90,1.6,'563728'),(133,97,4,'fff2cc'),(136,86,.9,'c49a56'),(133,77,.6,'d9af73'),(134.4,81,.43,'5d4322'),(63,5,1.2,'67452b')]:
    ring('Bowl rim',(0,-102,900+z),radius,d,col,n=100)
for i in range(11):
    a=i*pi*2/11
    def knot(x,h):
        r=124+(h-55)*.45+1.6
        return (r*cos(a+x/r),r*sin(a+x/r)-102,900+h)
    tube('Wheat line',[knot(t,56+.085*t)for t in range(-17,19,2)],.58,'dabe82')
    for j in range(6):
        for k in (-1,1):
            s=-11+j*5;t=56+s*.085
            sheet('Grain ear',[[knot(s+5*v+k*w*sin(v*pi)*1.3,t+k*5*v)for w in (-1,1)]for v in [j/8 for j in range(9)]],'efd49b',.19)
def dough(o,profile):
    rows=[]
    for r,z in profile:
        row=[]
        for j in range(112):
            a=j*pi/56;q=r*(1+.008*sin(5*a+z*.011)+.006*cos(7*a))
            row.append((q*cos(a),q*sin(a)*.998,z+min(1,r/48)*(.72*sin(3*a)+.63*cos(a*4))))
        rows.append(row)
    skin('Soft dough',rows,'tex_dough',o)
group('Rise','发酵面团',C,'rise')
dough(C,[(55,18),(78,36),(109,71),(119,86),(120,91),(116,99),(103,116),(84,132),(63,144),(33,152),(9,155),(1,155.1)])
group('Knead','揉面',C,'knead')
dough(C,[(78,.8),(104,1),(119,9),(126,22),(123,38),(108,54),(87,64),(67,70),(33,72),(1,73)])
def loaf(k,o,a,stage,withSlice):
    group(k,'切开的欧包' if withSlice else '剩余的欧包',o,stage)
    def wedge(origin,angle,lean,thick):
        def place(q):return V(origin)+Matrix.Rotation(angle,3,'Z')@Matrix.Rotation(lean,3,'X')@V(q)
        def lip(r):
            return [(r*115*cos(t),r*(117*sin(t)**.83+2)) for t in [i*pi/56 for i in range(57)]]+[(r*-109,0),(r*109,0)]
        base=lip(1)
        rows=[]
        for y,scale in ([(0,.985),(3,1),(26,1.012),(48,.99),(70,.87),(94,.68),(110,.42),(116,.15)] if thick>50 else [(0,.986),(1,1),(thick-1,1),(thick,.985)]):
            rows.append([place((x*scale,y,z*scale)) for x,z in base])
        skin('Half loaf' if thick>50 else 'Bread slice',rows,'tex_crust',smooth=False)
        path=lip(.932)
        cut=[place((x,-.54,z+3.3)) for x,z in path]
        uv=[(x/230+.5,z/121) for x,z in path]
        mesh('Cut face',cut,[tuple(range(len(path)))],'tex_crumb',uv=uv)
        tube('Cut seam',cut,1.0,'ab5d2b',True)
        for x,z,sz in [(-68,35,4),(-54,57,2.7),(-14,75,4),(13,43,2.8),(72,26,3.6),(21,95,3)]:
            egg('Currant',place((x,-1,z+3)),(sz,.99,sz*.64),'873e27',(lean,.22,angle),n=12)
        if thick>50:
            for depth in (19,51):
                curve=[]
                for j in range(23):
                    x=-78+7*j;t=math.acos(x/115)
                    curve.append(place((x,depth+sin(j/6)*3,119*sin(t)**.83+1.65-(3 if depth>30 else 0))))
                tube('Scoring',curve,[.4+5.4*sin(pi*j/22) for j in range(23)],'f2c678',n=10)
    wedge(o,a,0,116)
    if withSlice:wedge(at(o,a)(19,-125,944-o[2]),a+.1,-pi/2,22)
loaf('Bread',(-6,-64,922.3),.14,'slice',True)
loaf('Remainder',(932,-185,922.3),.14,'serve',False)
group('Plate','餐盘',C,'serve')
lathe('Plate',C,[(65,0),(77,0),(81,2),(87,5),(110,8),(137,19),(145,25),(145,28),(142,30),(135,29),(114,21),(96,14),(84,12),(22,12)],'milk',100)
for r,z,w in [(140,929.3,1.8),(134,928.5,.85),(114,921,.6)]:ring('Blue trim',(0,-102,z),r,w,'43646b',n=100)
group('Tartine','无花果吐司',C,'serve')
f=at((0,-102,912.5),-.19)
for lab,w,d,h,z,ma in [('Crust',173,117,23,0,'tex_crust'),('Open face',166,110,1,23,'tex_crumb'),('Pistachio',158,104,4,24,'tex_pistachio')]:
    flat(lab,f(0,0,z),rounded(w,d,23),h,ma,min(h*.49,4),-.19)
for x,y,r in [(-53,20,16),(-18,28,16),(24,23,19),(54,0,14),(14,-18,17),(-30,-17,18),(-59,-17,11)]:
    disc('Fig skin',f(x,y,33),r,10,'74314a',2)
    disc('Pith',f(x,y,38),r*.96,1.3,'f7d09a',.6)
    disc('Fruit',f(x,y,39),r*.84,1.5,'tex_fig',.5)
# Each blade touches the curved porcelain, sweeping away from the toast.
for a,length,w,colour in [(-.14,34,7,'617f35'),(-1.24,26,6,'87a541'),(-2.74,30,7,'658a39')]:
    def mint(t,b):
        r=length*t;side=w*b*sin(pi*t)**.76*(1+.072*sin(14*pi*t))
        x=22+r*cos(a)-side*sin(a)
        y=-73+r*sin(a)+side*cos(a)
        h=math.hypot(x,y)
        z=.85+.16*max(0,h-84)+.223*max(0,h-96)
        return f(x,y,z+(2.25-1.4*abs(b))*sin(t*pi))
    sheet('Mint blade',[[mint(i/24,j/2)for j in range(-2,3)]for i in range(25)],colour,.36)
    tube('Leaf vein',[mint(i/24,0)+V((0,0,.24))for i in range(21)],.33,'b7c668')
