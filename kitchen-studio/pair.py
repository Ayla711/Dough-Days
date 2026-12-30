"""Set the dressed slice down on the smaller end cut, in the plate frame."""
def arrange_pair():
    main=b.data.objects['Served slice']
    rear=b.data.objects['Hand cut 4'].copy()
    rear.name='End slice'
    root.users_collection[0].objects.link(rear)
    rear.parent=root
    rear['sliceBand']=1
    def vertices(obj):
        return [obj.matrix_basis@v.co*1000 for v in obj.data.vertices]
    def tree(obj,pts):
        return BVHTree.FromPolygons(pts,[tuple(t.vertices) for t in obj.data.loop_triangles],all_triangles=True)
    points=vertices(main)
    # The far crust rides on the scalloped rim. Find a second point
    # of support on that real surface while the near edge sits in the well.
    dish=b.data.objects['Petal dish']
    ceramic=tree(dish,vertices(dish))
    rear.location=plated(-17,46,0)*.001-root.location
    def seat(pitch):
        rear.rotation_euler=(Matrix.Rotation(angle+rad(15),3,'Z')@
                             Matrix.Rotation(pitch-pi/2,3,'X')).to_euler()
        rear.location.z+=(10.002-min(v.z for v in vertices(rear)))*.001
        return tree(rear,vertices(rear))
    low,high=0.,rad(24)
    assert ceramic.overlap(seat(low)) and not ceramic.overlap(seat(high))
    for _ in range(15):
        mid=.5*(low+high)
        if ceramic.overlap(seat(mid)):low=mid
        else:high=mid
    support=seat(high)
    back=vertices(rear)
    rear['pitch_degrees']=round(math.degrees(high),3)
    print('End slice pitch',rear['pitch_degrees'])
    # Pivot about the actual straight section of the near crust. Solve
    # for the first surface contact, rather than guessing a stack height.
    axis=V((cos(angle),sin(angle),0))
    pivot=plated(0,-48,0)-V(setting)
    def transform(pitch):
        q=Matrix.Rotation(pitch,3,axis)
        return lambda p:q@(p-pivot)+pivot
    def touches(pitch):
        return bool(support.overlap(tree(main,list(map(transform(pitch),points)))))
    low,high=0.,rad(38)
    assert touches(low) and not touches(high)
    for _ in range(15):
        mid=.5*(low+high)
        if touches(mid):low=mid
        else:high=mid
    front=list(map(transform(high),points))
    for name,vs in [('end',back),('dressed',front)]:
        radius=max(math.hypot(v.x,v.y) for v in vs if v.z<11)
        print('Plate seat',name,round(radius,2),min(v.z for v in vs))
        assert radius<121 and abs(min(v.z for v in vs)-10)<.01
    lift=Matrix.Rotation(high,4,axis)
    lift.translation=transform(high)(V((0,0,0)))*.001
    for obj in root.children:
        if obj==rear or obj.get('plateCrumb') or obj.get('onPlate'):continue
        if obj.get('topping','').startswith('garnish:'):continue
        obj.matrix_basis=lift@obj.matrix_basis
        obj['onToast']=True
    # Supply the identical rigid transform in glTF's Y-up coordinates
    # to the renderer for the syrup, dusting, and contact maps.
    # Evaluate the plate's world rotation before reading it. A stale
    # identity here would turn the syrup around the global origin.
    b.context.view_layer.update()
    y_up=Matrix.Rotation(-pi/2,4,'X')
    basis=y_up@root.matrix_world
    world=basis@lift@basis.inverted()
    # Compare the flat cut transformed by the export matrix with the
    # evaluated, propped vertices in the renderer's world coordinates.
    for flat,v in zip(points,main.data.vertices):
        exported=world@(basis@(flat*.001))
        assert (exported-y_up@(main.matrix_world@v.co)).length<1e-6
    parts['Tartine']['lift']=[list(row) for row in world]
    main['pitch_degrees']=round(math.degrees(high),3)
    print('Paired slices, contact pitch',main['pitch_degrees'])
    face=tree(main,vertices(main))
    assert not support.overlap(face) and not ceramic.overlap(face) and not ceramic.overlap(support)
arrange_pair()
