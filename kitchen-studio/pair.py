"""Set the dressed slice down on the smaller end cut, in the plate frame."""
def arrange_pair():
    main=b.data.objects['Served slice']
    rear=b.data.objects['Hand cut 4'].copy()
    rear.name='End slice'
    root.users_collection[0].objects.link(rear)
    rear.parent=root
    rear['sliceBand']=1
    rear['pitch_degrees']=0.
    # The rear cut (local y=0) is the flat support. Keep the narrower
    # shoulder towards the far rim, with the broad cut facing the diner.
    rear.rotation_euler=(Matrix.Rotation(angle+rad(12),3,'Z')@
                         Matrix.Rotation(-pi/2,3,'X')).to_euler()
    rear.location=plated(6,24,0)*.001-root.location
    b.context.view_layer.update()
    def vertices(obj):
        return [obj.matrix_basis@v.co*1000 for v in obj.data.vertices]
    def tree(obj,pts):
        return BVHTree.FromPolygons(pts,[tuple(t.vertices) for t in obj.data.loop_triangles],all_triangles=True)
    points=vertices(main)
    # A hand-cut base has small undulations. Its lowest point sits
    # on the flat well, not the nominal knife plane.
    rear.location.z+=(10-min(v.z for v in vertices(rear)))*.001
    b.context.view_layer.update()
    back=vertices(rear)
    # Slide by the shortest distance that clears the upturned rim.
    samples=[v for v in back if v.z<11]
    shifts=sorted(((dx,dy) for dx in range(-18,19) for dy in range(-20,6)),
                  key=lambda d:d[0]**2+1.4*d[1]**2)
    dx,dy=next((dx,dy) for dx,dy in shifts if
               all((v.x+dx)**2+(v.y+dy)**2<120.6**2 for v in samples))
    rear.location+=V((dx,dy,0))*.001
    b.context.view_layer.update()
    back=vertices(rear)
    support=tree(rear,back)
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
    basis=Matrix.Rotation(-pi/2,4,'X')@root.matrix_world
    world=basis@lift@basis.inverted()
    parts['Tartine']['lift']=[list(row) for row in world]
    main['pitch_degrees']=round(math.degrees(high),3)
    print('Paired slices, contact pitch',main['pitch_degrees'])
    b.context.view_layer.update()
    assert not support.overlap(tree(main,vertices(main)))
arrange_pair()
