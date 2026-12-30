"""Two hand cuts resting separately in the same porcelain well, in mm."""
def arrange_pair():
    main=b.data.objects['Served slice']
    rear=b.data.objects['Hand cut 4'].copy()
    rear.name='End slice'
    serving=root.users_collection[0]
    serving.objects.link(rear)
    rear.parent=root
    del rear['cutId']
    rear['pitch_degrees']=main['pitch_degrees']=0.
    def vertices(obj):
        return [obj.matrix_basis@v.co*1000 for v in obj.data.vertices]
    def tree(obj):
        return BVHTree.FromPolygons(vertices(obj),[tuple(t.vertices) for t in obj.data.loop_triangles],all_triangles=True)
    def rz(a):return Matrix.Rotation(a,4,'Z')
    def move(x,y,z):return Matrix.Translation(V((x,y,z))*.001)
    # Tip the second cut towards its neighbour at the far end. Leave
    # the opening by the viewer for the side fruit.
    # The first cut is wider and closer to the camera. Scale its entire
    # serving around the foot, including the spread and the finish frame.
    axis=rz(rad(126)-turn)
    near=axis@move(0,-90,10.003)@Matrix.Scale(.832,4)
    # Slide six millimetres towards the viewer along the second heel.
    # This keeps its inward tilt and the width of the gap at the crown.
    far=axis@rz(rad(-10))@move(13,14.6,10)
    rear.matrix_basis=far@Matrix.Rotation(-pi/2,4,'X')
    seat=10.003-min(v.z for v in vertices(rear))
    rear.location.z+=seat*.001
    original=rz(angle)@move(0,0,10)
    lift=near@move(0,48,0)@original.inverted()
    # The last cut has its own knife slope. Embed the foot
    # of the spread just below that face, leaving the fruit in the spread.
    a,bottom=bake['cuts'][-2:]
    thick,sx,sy=[x-y for x,y in zip(a,bottom)]
    pitch=Matrix.Rotation(math.atan(sy),4,'X')
    roll=Matrix.Rotation(math.atan(.040-sx),4,'Y')
    other=(far@move(-1,39,thick+seat-sx-4*sy-.30)@pitch@roll@
           Matrix.Scale(.805,4)@move(0,0,-20)@original.inverted())
    # Share mesh data with the ingredient library. Choose smaller groups
    # for the end piece, so switching its recipe never clones a whole plate.
    recipes={
        'berry':('Swirl cheese','Strawberry half 2','Strawberry wedge 3',
                 'Strawberry half 5','Strawberry wedge 6','Cut blueberry','Cut blueberry.004','Cut blueberry.005'),
        'cocoa':('Swirl chocolate','Cut banana','Cut banana.001','Cut banana.002',
                 'Cut banana.004','Cut banana.005'),
        'fig':('Swirl preserve','Fresh fig','Fresh fig.002','Fresh fig.003','Cut blueberry.003'),
        'citrus':('Swirl lemon','Cut blueberry','Cut blueberry.001','Cut blueberry.003',
                  'Cut blueberry.005','Cut blueberry.006','Cut blueberry.007','Cut blueberry.009')
    }
    originals=list(root.children)
    mates={}
    for key,names in recipes.items():
        container=serving
        if key!='berry':
            container=b.data.collections.new('second:'+key)
            variants.children.link(container)
        plates=[]
        for name in names:
            food=b.data.objects[name].copy()
            food.name='Companion '+key+' '+name
            container.objects.link(food)
            food.matrix_basis=other@food.matrix_basis
            if name=='Strawberry wedge 6':
                # Draw the tip away from the half berry, following the
                # slope of the knife cut at the shoulder.
                food.location+=far.to_3x3()@V((.006,-.003,.00018))
            food['topping']='second:'+key
            plates.append(food)
        mates[key]=plates
    # Move the side fruit in one rigid group, including every calyx leaf.
    centre={'strawberry':(-48,-75),'mint':(28,-76),'fig':(29,-79),'blueberry':(31,-80)}
    for obj in originals:
        if obj==rear:continue
        layer=obj.get('topping','')
        if obj.get('plateCrumb') or obj.get('onPlate'):
            v=original.inverted()@obj.matrix_basis.translation*1000
            # Keep the loose crumbs in the tapering gap on the porcelain.
            u=.85*v.x+8
            trail=6-.07*u-.0014*u*u
            obj.location=axis@V((u,trail+.26*(v.y+66),v.z+10))*.001
        elif layer.startswith('garnish:'):
            kind=layer.split(':')[1]
            x,y=centre[kind]
            turnFruit={'strawberry':.56,'fig':.96,'mint':-.65,'blueberry':-.38}[kind]
            obj.matrix_basis=axis@move(-104,-9,10)@rz(turnFruit)@move(-x,-y,0)@original.inverted()@obj.matrix_basis
        else:
            obj.matrix_basis=lift@obj.matrix_basis
            obj['onToast']=True
    b.context.view_layer.update()
    y_up=Matrix.Rotation(-pi/2,4,'X')
    basis=y_up@root.matrix_world
    for name,pose in [('lift',lift),('companion',other)]:
        world=basis@pose@basis.inverted()
        parts['Tartine'][name]=[list(row) for row in world]
    ceramic=tree(b.data.objects['Petal dish'])
    for obj in (main,rear):
        vs=vertices(obj)
        radius=max(math.hypot(v.x,v.y) for v in vs if v.z<11)
        print('Plate seat',obj.name,round(radius,2),min(v.z for v in vs))
        assert abs(min(v.z for v in vs)-10)<.01 and not ceramic.overlap(tree(obj)),obj.name
    for obj in originals:
        if obj.get('topping','').startswith('garnish:'):
            foot=[math.hypot(v.x,v.y) for v in vertices(obj) if v.z<11.5]
            assert not foot or max(foot)<128,obj.name
    base=tree(rear)
    assert not base.overlap(tree(main))
    for key,foods in mates.items():
        spread=tree(foods[0])
        assert base.overlap(spread),key
        fruit=[]
        for obj in foods[1:]:
            solid=tree(obj)
            assert spread.overlap(solid) and not solid.overlap(base),obj.name
            for name,other_solid in fruit:
                assert not other_solid.overlap(solid),(name,obj.name)
            fruit.append((obj.name,solid))
    print('Checked four companion spreads and fruit seats')
arrange_pair()
