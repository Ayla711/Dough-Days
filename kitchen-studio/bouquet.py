# Run from build.py. XYZ here follow the bouquet's long, cross and up axes.
def bouquet():
    rng=random.Random(1237);rr=rng.uniform
    # A doubled linen towel. Keep UVs in cloth space, including across the turned corner.
    group('Linen','亚麻茶巾',(-353,228,900),desc='包边沿折角翻回，条纹和针脚随褶皱连续转折。')
    pos=at((-353,228,900),.174)
    def cloth(u,v,upper):
        x=272*(u-.5)+6*sin(4*v+5*u)+3*sin(12*v+u)+8*v*(u-.5)
        y=184*(v-.5)+9.5*sin(5*u+1.2*v)+4*sin(11*u+1.5*v)+6*(u-.5)
        if not upper:
            # Offset folded-under layer stays visible at the hem.
            x=x*.965+8*v-5
            y=y*.94+10-22*u
        # Large folds die away under the weight of the bouquet.
        free=max(0,min(1,(abs(x)-48)/52))
        free=free*free*(3-2*free)
        def ridge(d,w):return math.exp(-(d/w)**2)
        folds=(11*ridge(x-86-19*v+5*sin(6*v),12)*(.23+.77*v)+
               7*ridge(x-59-36*v,7)*(1-v)+
               8*ridge(x+96+19*v+4*sin(7*v),10)*(.93-.7*v)+
               12*ridge(y-44-.38*(x-121),13)*ridge(x-144,49)+
               4*ridge(y+63+sin(6*u)*9,9)+
               2*(1+sin(v*8+u*7))*ridge(x+120,24))
        z=.52+.17*sin(x*.17+y*.086)+free*folds*(1 if upper else .27)
        if upper:
            z+=.83+.13*sin(.2*y+.023*x)
            # Roll the near tip through 166 degrees, then lay it on the top layer.
            d=.76*(x-135)-.65*(y+92)+37
            if d>0:
                a=min(2.90,d/5.6)
                move=d-5.6*sin(a)-max(0,d-5.6*a)*cos(a)
                x-=.76*move;y+=.65*move
                z+=5.6*(1-cos(a))+.055*max(0,d-16)
        return pos(x,y,z)
    for upper in (False,True):
        nx,ny=(102,74) if upper else (44,34)
        grid=[[(i/nx,j/ny) for i in range(nx+1)] for j in range(ny+1)]
        sheet('Linen face' if upper else 'Underfold',[[cloth(u,v,upper) for u,v in row]for row in grid],
              'tex_towel',.48,[uv for row in grid for uv in row])
    group('Camomile','纸包洋甘菊',(-380,35,955),desc='牛皮纸在格纹布上收拢，前端展开。低处的花瓣和叶尖贴近木台。')
    place=at((-357,254,900),rad(-96));f=lambda q:place(*q);xyz=lambda x,y,z:V((x,y,z))
    def cord(label,path,r,ma,loop=False):return tube(label,[f(q) for q in path],r,ma,loop)
    def leafMesh(label,grid,ma,depth,smooth=True):
        return sheet(label,[[f(q) for q in row] for row in grid],ma,depth,smooth=smooth)
    def paper(x,a,off=0):
        s=max(0,x);handle=max(0,-x)
        spread=16+.423*s+.115*handle;lift=15+.158*s+.072*handle
        fold=.045*sin(9*a+x*.005)+.021*sin(17*a-.006*x)+.046*cos(5*a-.004*x)
        base=.64+7.12*max(0,min(1,(183-x)/36))
        return xyz(x,(spread*(1+fold)+off)*cos(a),base+max(0,.88*lift+(lift*(1+fold)+off)*sin(a)))
    def panel(name,left,right,start,end,offset,ma):
        grid=[]
        for i in range(81):
            a=left+(right-left)*i/80
            grid.append([paper(start(a)*(1-t)+end(a)*t,a+.074*t+.031*sin(3*a),offset+.48*sin(6*a+3*t)) for t in (j/22 for j in range(23))])
        leafMesh(name,grid,ma,.57,False)
    def rim(a):return 143-47*sin(a)+12*cos(3*a+.8)-6*sin(5*a)+4*cos(7*a+.2)
    panel('Ivory tissue',-.31,6.12,lambda a:26,lambda a:rim(a)+17+13*sin(a*5+1.9),-2.7,'fff0cd')
    panel('Kraft sleeve',1.12,7.55,lambda a:-65+7*cos(a*3),rim,0,'dfa259')
    panel('Folded lapel',.23,2.78,lambda a:-64+6*sin(3*a),lambda a:134-34*sin(a)+23*cos(2.1*a-.6),1.8,'efbd76')
    panel('Paper overlap',.54,2.76,lambda a:14,lambda a:102-18*sin(a)+25*cos(2.4*a),3,'ce874a')
    for x in (-3,.4,3.4):cord('Twine',[paper(x+1.5*cos(a),a,4) for a in [2*pi*j/52 for j in range(52)]],1.35,'7e4a2c',True)
    knot=paper(1,pi*.46,4.2)
    for side in (-1,1):
        cord('Bow loop',[knot+xyz(13*side*sin(a)+11*side*(1-cos(a)),12*side*(1-cos(a)),3*sin(a)+3*(1-cos(a))) for a in [j*pi/16 for j in range(33)]],1.32,'97572f')
        cord('Tail of tie',[bez(knot,xyz(5,29*side,43),xyz(23,34*side,6),xyz(57,51*side,8),j/18) for j in range(19)],1.14,'845033')
    egg('Knot',f(knot),(6,5,4),'80502c')
    def bloom(c,n,R,phase,closed=False):
        u0=xyz(0,1,0).cross(n).normalized();v0=n.cross(u0)
        def orient(a,b,h):return c+R*(a*u0+b*v0+h*n)
        rot=(f(n)-f((0,0,0))).normalized().to_track_quat('Z','Y').to_euler()
        def ball(label,pt,rx,ry,rz,ma,k=16):egg(label,f(pt),tuple(R*q for q in (rx,ry,rz)),ma,rot,k)
        ball('Calyx',orient(0,0,-.149),.255,.26,.184,'566135')
        ball('Ochre centre',orient(0,0,.032),.309,.295,.214,rr(0,1)>.45 and 'e79b20' or 'f2ae2b',20)
        for j in range(11 if not closed else 4):
            a=phase+j*2.39996;q=.244*sqrt((j+.4)/11)
            ball('Pollen',orient(q*cos(a),q*sin(a),.035+.207*sqrt(1-(q/.308)**2)),.041,.04,.034,['ffce58','fbc44c','cb721c'][j%3],8)
        count=rng.choice([12,13,14,15]) if not closed else 8;sweep=rr(-.19,.22)
        for j in range(count):
            a=phase+(j+rr(-.125,.125))*2*pi/count;radial=u0*cos(a)+v0*sin(a);tangent=n.cross(radial)
            L=rr(.72,.91) if not closed else rr(.36,.58);width=rr(.126,.189) if not closed else .15
            kink=rr(-.09,.09);twist=rr(-.085,.085)
            droop=rr(-.32,.08)+sweep+.075*sin(2*a) if not closed else rr(.18,.54)
            curl=rr(.07,.198);grid=[]
            for t,wid in [(0,.21),(.19,.43),(.38,.68),(.6,.93),(.76,1),(.91,.94),(.975,.66),(1,.26)]:
                row=[]
                for s in (-1,-.5,0,.5,1):
                    d=.177+L*t+(.027*abs(s)-.02*(1-abs(s)))*t**8
                    z=-.059+curl*sin(pi*t)+droop*t*t+twist*t*s+.046*s*s*wid
                    row.append(c+R*(radial*d+tangent*(width*wid*s+kink*t*t)+n*z))
                grid.append(row)
            leafMesh('Ray floret',grid,rng.choice(['fffae6','fff7db','fff9e9','ffefcd']),.34)
    def leaf(base,dir,L,w,fall,ma):
        along=xyz(cos(dir),sin(dir),0);across=xyz(-sin(dir),cos(dir),0)
        curl=rr(4,11);twist=rr(-.65,.65);curve=rr(-.21,.21);grid=[]
        for i in range(16):
            t=i/15
            mid=base+L*t*(along+across*curve*t)+xyz(0,0,fall*t+curl*sin(pi*t))
            span=w*(.028+sin(pi*t)**.84*(.81+.19*sin(t*26)));row=[]
            for k in (-1,-.25,0,.25,1):
                point=mid+across*span*k+xyz(0,0,span*(twist*k*t-.37*abs(k)))
                point.z=.36+math.log1p(math.exp(point.z-.36));row.append(point)
            grid.append(row)
        leafMesh('Leaf',grid,ma,.39)
    heads=[
      (266,-52,20,20,.68,-.55,.91,-1),(286,9,23,21,.96,.28,.25,-1),(242,65,21,18,.79,.83,.12,-1),(228,-80,32,18,.28,-.72,.97,-1),
      (242,-24,53,24,.17,.43,.92,-1),(262,37,55,23,.94,.42,.68,-1),(209,35,75,25,.19,.82,.51,-1),(196,-56,67,19,.3,-.63,1,-1),
      (166,-6,90,20,-.4,.53,1,-1),(209,-3,99,24,.44,.30,.91,-1),(166,58,57,15,.24,.98,.17,-1),(233,-48,87,17,.62,.07,.48,-1),
      (291,-24,17,12,.6,.15,.92,0),(246,-76,47,13,.46,-.57,.26,3),(201,76,42,12,.6,.87,.36,10),(263,2,76,14,.96,.47,.16,4),
      (239,59,81,15,.25,.82,.85,6),(184,-39,86,14,-.38,-.17,.96,7),(212,-79,62,10,-.12,-.88,.63,3),(264,60,17,11,.31,.72,.61,2)]
    stems=[]
    for i,(x,y,z,R,nx,ny,nz,parent) in enumerate(heads):
        c=xyz(x,y,z);n=xyz(nx,ny,nz).normalized()
        start=len(coll.objects);bloom(c,n,R,rr(0,2*pi),R<=12)
        if z<=32:
            new=list(coll.objects)[start:]
            floor=min(v.co.z for obj in new if obj.name.startswith('Ray floret') for v in obj.data.vertices)
            desired=[.62,1.1,.56,5.8][i] if i<4 else .52
            adjustment=max(.9+desired*.001-floor,.01-z*.001)
            for obj in new:obj.location.z+=adjustment
            c.z+=adjustment*1000
        neck=c-n*(R*.177)
        if parent<0:
            start=xyz(0,8*sin(i*2.4),21+6*cos(i*2.4))
            stem=[start+xyz(rr(-91,-72),rr(-3,3),rr(-3,3)),start]
            exit=xyz(131,.45*y,35+(z-33)*.24);tangent=xyz(32,.135*y,(z-37)*.21)
            stem+=[bez(start,start+xyz(50,.016*y,3),exit-tangent,exit,j/12) for j in range(1,13)]
        else:
            path=stems[parent];idx=17+(i%3)
            exit=path[idx];tangent=10*(exit-path[idx-1]);stem=[exit]
        sideBow=xyz(-5,(-1 if i%2 else 1)*(9 if parent<0 else 6),-5)
        stem+=[bez(exit,exit+tangent*.78+sideBow,neck-n*min(24,R*.83),neck,j/15) for j in range(1,16)]
        stems.append(stem)
        cord('Daisy stem',stem,[.98+(.87 if parent<0 else .32)*(1-j/(len(stem)-1)) for j in range(len(stem))],['596334','5a6b3c','3f502d','758044'][i%4])
        if parent<0:
            sign=1 if y>0 else -1
            for k,idx in enumerate([18,21,24]):
                base=stem[idx];direction=atan2(y,x-96)+sign*(.86 if k%2==0 else -.66)+rr(-.5,.5)
                drop=rr(-19,11)
                if i==10:direction=-.39 if k==2 else .29+.17*k;drop=-7 if k==2 else 12+3*k
                if i<4 and k==2:drop=-base.z-6;direction=.28*sign
                leaf(base,direction,rr(36,58),rr(5.8,10.9),drop,rng.choice(['3e532e','617434','445d37','7f8c47','536534']))
    for i,stem in enumerate(stems):
        if i<12:
            if i in (0,1,2,3,7,9,5,6):leaf(stem[-6],(-1 if i%2 and i!=3 else 1)*.67,rr(34,51),rr(5,8),rr(-20,6),'66793b')
        else:
            for j in (4,9):
                a=(1 if j==9 else -1)*rr(.55,1.28)
                leaf(stem[j],a if i!=13 else .18,rr(20,35),rr(3,6),rr(-10,5),rng.choice(['718043','49603a','40633c']))
    settle_flowers()

def settle_flowers():
    import itertools
    b.context.view_layer.update();dep=b.context.evaluated_depsgraph_get()
    def part(o):
        obj=o.evaluated_get(dep)
        return [obj.matrix_world@p.co for p in obj.data.vertices],[tuple(p.vertices) for p in obj.data.polygons]
    def trees(prefix,key='Camomile'):
        vs,fs=[],[]
        for raw in groups[key].children:
            if not raw.name.startswith(prefix):continue
            v,f=part(raw)
            fs += [tuple(i+len(vs) for i in face) for face in f]
            vs += v
        return BVHTree.FromPolygons(vs,fs,epsilon=.00006)
    wrap=('Kraft sleeve','Ivory tissue','Folded lapel','Paper overlap')
    for kind in ('Ray floret','Leaf','Leaf'):
        leaf=kind=='Leaf';env=trees(wrap+(('Ray floret','Calyx','Ochre centre') if leaf else ('Daisy stem',)))
        for o in groups['Camomile'].children:
            if not o.name.startswith(kind):continue
            v,f=part(o)
            def good(v):return min(pt.z for pt in v)>=.90008 and not env.overlap(BVHTree.FromPolygons(v,f))
            if good(v):continue
            start=o.matrix_world@o.data.vertices[2].co
            choices=itertools.product([1,.96,.9,.8,.7,.55,.39],[0,-6,7,-16,12,19,-25,29,-41,50,-67,83] if leaf else [0,3,-4,-9,9],[0,-3,4,-8,8,13,-15] if leaf else [0,-1.5,1.5,-3,4,-6])
            count=len(o.data.vertices);offset=[p-start for p in v]
            for scale,a,z in sorted(choices,key=lambda t:(1-t[0])*35+abs(t[1])*.27+abs(t[2])*.9):
                M=Matrix.Rotation(rad(a),3,'Z')*scale
                def changed(i,q):return start+M@q+V((0,0,z*.001*((i%count)//5)/((count//5)-1)))
                if good([changed(i,q) for i,q in enumerate(offset)]):
                    m=o.matrix_world.inverted()
                    for i,p in enumerate(o.data.vertices):p.co=m@changed(i,o.matrix_world@p.co-start)
                    o.data.update();break
            else:raise ValueError(o.name)
        b.context.view_layer.update()
    for layer in ['Underfold','Linen face']:
        cloth=trees(layer,'Linen')
        assert not cloth.overlap(trees('')), 'Wrapper intersects linen'
        assert not cloth.overlap(trees('Butcher block','Worktop')), 'Linen under the counter'
    assert not trees('Underfold','Linen').overlap(trees('Linen face','Linen'))
    print('Checked towel layers, bouquet and wood clearance')
    for x,y in [(wrap,'Daisy stem'),(wrap,'Leaf'),(wrap,'Ray floret'),('Daisy stem','Ray floret'),('Leaf','Ray floret'),('Leaf','Ochre centre')]:
        hits=trees(x).overlap(trees(y));print('Fit',x,y,len(hits))
    for name in ('Leaf','Ray floret','Kraft sleeve'):
        h=min(pt.z for o in root.children if o.name.startswith(name) for pt in part(o)[0])
        print('Support',name,round(h*1000-900,3),'mm');assert .9<=h<.901
    for stem in [o for o in root.children if o.name.startswith('Daisy stem')]:
        cup=b.data.objects[stem.name.replace('Daisy stem','Calyx')]
        assert BVHTree.FromPolygons(*part(stem)).overlap(BVHTree.FromPolygons(*part(cup)))
    print('Checked all calyx connections')
bouquet()
