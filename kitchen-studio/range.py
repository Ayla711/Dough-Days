"""Cream freestanding gas range. The four grate seats all finish at Z = 945 mm."""
pal.update(trivet='504848',burner='393338',ovenTrim='6d4a33',smoke='463534',ovenFace='eedabd')
group('Hob','珐琅燃气灶',(-1652,-6,900),desc='冲压集液盘、分火器、点火针与四爪铸铁支架。')
box('Stove',(-1652,-6,875),(722,770,58),'enamel',14)
box('Reveal',(-1652,-6,851),(715,761,9),'ovenTrim',4)
tube('Hob lip',[(x-1652,y-6,904)for x,y in rounded(686,736,27)],3.75,'milk',True)
box('Vent strip',(-1652,340,917),(660,38,28),'ovenFace',8)
for i in range(22):
    box('Flue',(-1945+i*28,339,931),(14,23,1.2),'ovenTrim',.53)
for x,y,r in [(-1824,147,125),(-1472,147,105),(-1824,-172,112),(-1472,-172,128)]:
    def centre(name,pr,ma):
        return lathe(name,(x,y,904),pr,ma,56)
    centre('Spill pan',[(26,0),(r+13,0),(r+15,2),(r+14,4),(r+10,5),(r+3,4),(r-6,2),(44,2),(38,4)],'ovenFace')
    centre('Burner base',[(23,1),(59,2),(63,4),(62,6),(51,8),(43,9),(41,16)],'steel')
    centre('Jet collar',[(35,14),(44,14),(44,22),(35,23)],'oldbrass')
    for i in range(28):
        a=i*pi/14
        box('Gas port',(x+44*cos(a),y+44*sin(a),923.5),(1.8,4,6),'burner',.5,a)
    centre('Burner cover',[(30,22),(46,22),(48,24),(47,27),(44,28),(34,28),(33,27),(8,27)],'burner')
    disc('Igniter',(x+37,y+38,917),5,19,'milk',1,n=14)
    disc('Electrode',(x+37,y+38,928),2,6,'iron',.3,n=10)
    lathe('Grate hoop',(x,y,904),[(r-7,10),(r-5,8),(r+4,8),(r+6,10),(r+6,19),
                (r+4,21),(r-5,21),(r-7,19)],'trivet',64,loop=True)
    for i in range(4):
        a=i*pi/2+pi/4
        # Only the feet meet the drip pan. The fingers are cantilevered.
        section=[(51,38),(53,32),(r-20,20),(r-14,5.3),(r-10,3.4),(r+5,3.4),
                 (r+9,7),(r+9,31),(r+5,41),(54,41)]
        path=[(d*cos(a)-k*sin(a),d*sin(a)+k*cos(a),z) for k in (8,-8) for d,z in section]
        m=skin('Grate finger',[path[:10],path[10:]],'trivet',(x,y,904),smooth=False)
        soft(m,1.32)

group('Oven','珐琅烤箱',(-1652,-151,435),desc='黄铜刻度旋钮、嵌套的玻璃炉门、侧铰链与底部通风口。')
box('Foot',(-1652,0,39),(688,662,78),'burner',9)
box('Iron range',(-1652,0,456),(722,744,782),'enamel',14)
box('Control panel',(-1652,-382,769),(703,46,141),'ovenFace',12)
box('Control rail',(-1652,-403,707),(682,10,8),'oldbrass',3)
for i in range(5):
    x=-1915+131.5*i
    for j in range(11):
        a=-2.28+.456*j
        marker=box('Index mark',(x+47*sin(a),-406,769+47*cos(a)),(2.2,2,9 if j%5==0 else 5),'ovenTrim',.6)
        marker.rotation_euler.y=a
    lathe('Bezel',(x,-404,769),[(39,0),(41,2),(41,6),(38,8),(32,8),(30,6),(27,5)],'brass',44,front)
    lathe('Dial',(x,-408,769),[(24,0),(29,6),(30,19),(27,25),(23,26)],'milk',40,front)
    box('Dial grip',(x,-439,769),(15,18,51),'polished',4)
    box('Pointer',(x,-448,789),(3,1,8),'ovenTrim',.45)
    if i!=2:
        for side in [-1,1]:
            for col in [-1,1]:
                disc('Hob legend',(x+6*col,-406,719+side*5),3.6,2,
                     'ovenTrim' if (i<2)==(col<0) and (i%2)==(side<0) else 'c2a47d',.4,front,10)
box('Door seal',(-1652,-371,385),(696,14,606),'ovenTrim',6)
box('Oven door',(-1652,-385,385),(690,42,597),'enamel',14)
box('Oven surround',(-1652,-405,362),(600,15,410),'brass',7)
box('Oven gasket',(-1652,-411,362),(583,12,393),'iron',5)
box('Oven glass',(-1652,-412,362),(549,15,358),'smoke',7)
for x in (-1897,-1407):
    disc('Rail foot',(x,-438,612),17,68,'brass',3,front)
    disc('Rail escutcheon',(x,-408,612),29,10,'oldbrass',2,front)
    disc('Rail boss',(x,-470,612),22,19,'polished',3,(0,pi/2,0))
    box('Oven hinge',(x,-407,97),(70,18,20),'ovenTrim',5)
disc('Bar',(-1652,-470,612),17,573,'brass',4,(0,pi/2,0))
disc('Grip sleeve',(-1652,-470,612),18,431,'tex_beech',4,(0,pi/2,0))
for i in range(19):box('Intake',(-1904+28*i,-406,127),(18,2,8),'ovenTrim',.95)
