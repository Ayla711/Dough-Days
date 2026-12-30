"""Four slices resting on the cutting board, in mm. X runs along the board."""
def cutting(served=False):
    anchor=V((0,-102,922))
    angle=.07
    place=at(anchor,angle)
    if served:
        group('Remainder','木板上的余面包',anchor,'serve','取出第一片和第四片后，中间两片靠在一起，旁边留着余下的欧包。')
    else:
        group('Bread','手切蔓越莓核桃欧包',anchor,'slice',
              '四片欧包依次切向圆尾，切口的斜度、厚薄、气孔与馅料各有不同。')
    heel=bread_piece(place(-90,7,0),angle+rad(67),False)
    # Build in the board frame. A slice turns about the bottom edge of
    # the rear cut. Let the crown come down until it touches its neighbour.
    def board_coords(obj):
        turn=Matrix.Rotation(-angle,3,'Z')
        return [turn@(obj.matrix_world@v.co*1000-anchor) for v in obj.data.vertices]
    def tris(obj):
        return [tuple(t.vertices) for t in obj.data.loop_triangles]
    def tree(v,f):
        return BVHTree.FromPolygons(v,f,all_triangles=True)
    b.context.view_layer.update()
    heel_pts=board_coords(heel)
    heel_tree=tree(heel_pts,tris(heel))
    assert all(abs(q.x)<190 and abs(q.y)<127.1 for q in heel_pts)
    slices=[]
    # Knife passes count from the exposed heel towards the smaller end.
    # Lifting the broad first piece removes support for the next one.
    # Settle the same linked meshes again, retaining their individual cuts.
    layout=[(1,46,2,72),(2,91,-21,65)] if served else [
        (0,24,-7,60),(1,78,2,72),(2,111,-21,65),(3,156,-4,79)]
    # The upright loaf shares a silhouette with the first visible cut
    # from the oblique camera, even when their bases do not touch.
    heel['sliceBand']=1-layout[0][0]%2
    for index,x,y,yaw in layout:
        if served:
            obj=b.data.objects['Hand cut '+str(index+1)].copy()
            obj.name='Left slice '+str(index+1)
            obj.parent=root
            coll.objects.link(obj)
        else:
            obj=bread_piece(anchor,0,True,index)
        points=[v.co*1000 for v in obj.data.vertices]
        faces=tris(obj)
        def pose(degrees):
            rotation=Matrix.Rotation(rad(yaw),3,'Z')@Matrix.Rotation(rad(degrees-90),3,'X')
            vs=[rotation@v for v in points]
            offset=V((x,y,-min(v.z for v in vs)))
            vs=[v+offset for v in vs]
            return tree(vs,faces),vs,offset,rotation
        def clashes(test):
            return any(test.overlap(t) for t in slices)
        lower=0
        upper=0
        if slices and clashes(pose(0)[0]):
            upper=87
            assert not clashes(pose(upper)[0]),obj.name
            for _ in range(13):
                mid=.5*(lower+upper)
                if clashes(pose(mid)[0]):lower=mid
                else:upper=mid
        hit,vs,offset,rotation=pose(upper)
        assert not clashes(hit) and not heel_tree.overlap(hit),obj.name
        assert all(abs(q.x)<190 and abs(q.y)<127.1 for q in vs),obj.name
        if slices:
            assert lower>0 and clashes(pose(lower)[0]) and upper-lower<.012
        print('Cut',index+1,'pitch',round(upper,2))
        obj['sliceBand']=index%2
        obj['pitch_degrees']=round(upper,3)
        obj.location=(place(*offset)-anchor)*.001
        obj.rotation_euler=(Matrix.Rotation(angle,3,'Z')@rotation).to_euler()
        slices.append(hit)
    # Keep crumbs independent of the recipe's random sequence. Split
    # the crumbs into russet flakes and soft, pale morsels.
    rng=random.Random(82913)
    rv=rng.uniform
    chips=[]
    debris={key:([],[]) for key in ('efbc71','f5d599','c4702f','e39a4e','9e4d24')}
    def flake(x,y,r,heading):
        if abs(x)>184-r or abs(y)>121-r:return
        if math.hypot(max(0,abs(x)-162),max(0,abs(y)-99))>23-r:return
        if any((x-u)**2+(y-v)**2<(r+d)**2 for u,v,d in chips):return
        for t in [heel_tree]+slices:
            if t.ray_cast(V((x,y,145)),V((0,0,-1)))[0] is not None:return
            if t.find_nearest(V((x,y,r*.45)),r*1.37)[0] is not None:return
        chips.append((x,y,r))
        crust=rng.random()<.40
        aspect=rv(.25,.55) if crust else rv(.55,.94)
        height=r*rv(.42,.78) if crust else r*rv(.64,1.12)
        color=rng.choice(['c4702f','e39a4e','9e4d24']) if crust else rng.choice(['efbc71','f5d599'])
        pts,polys=debris[color]
        start=len(pts)
        n=rng.randrange(5,8)
        offset=at(place(x,y,0),angle+heading)
        ring=[]
        for j in range(n):
            t=2*pi*(j+rv(-.21,.21))/n
            ring.append((cos(t)*rv(.7,1.)*r,sin(t)*rv(.65,1)*r*aspect))
        for h,size in [(0,.76),(.38,1),(.82,.62)]:
            for u,v in ring:
                pts.append(offset(u*size-h*.12*r,v*size,h*height*rv(.8,1.18)))
        polys.append(tuple(start+j for j in reversed(range(n))))
        for k in range(2):
            for j in range(n):
                a=start+k*n+j
                c=start+k*n+(j+1)%n
                polys.append((a,c,c+n,a+n))
        pts.append(offset(rv(-.21,.2)*r,0,height))
        for j in range(n):
            polys.append((start+2*n+j,start+2*n+(j+1)%n,start+3*n))
    # A broken trail along the cut, then smaller groups at the feet
    # of the slices. Leave most of the walnut bare.
    for x,y,n,major,minor,direction in [
        (-74,-14,43,39,6.1,1.17),(-100,-75,22,13,6,.9),
        (-79,-83,19,18,7,-.66),(-26,-96,17,19,9,-.44),
        (29,-107,24,22,4,-.09),(98,-111,9,13,4,.15),
        (161,-93,12,12,5,1.21),(82,95,17,23,7,.27),
        (-32,87,11,15,6,.83)]:
        for j in range(n):
            run,side=rng.gauss(0,major),rng.gauss(0,minor)
            r=rv(2.05,3.9) if j<2 else .38+2.18*rng.random()**2.4
            flake(x+run*cos(direction)-side*sin(direction),
                  y+run*sin(direction)+side*cos(direction),r,rv(0,pi))
    for _ in range(42):
        flake(rv(-170,175),rv(-119,119),rv(.26,.86),rv(0,pi))
    print('Crumbs',len(chips))
    assert len(chips)>45
    root['crumb_count']=len(chips)
    for color,(vs,fs) in debris.items():
        if vs:mesh('Scattered crumbs',vs,fs,color)
cutting()
cutting(served=True)
