"""Continuous baked shell, recessed scores and cut crumb. Units are mm."""
bake = json.loads((P/'textures'/'oven.json').read_text())
N = len(bake['scores'])-1
assert N == 196

def sole(v, depth):
    # Several load-bearing patches separated by shallow pockets of steam.
    # Curl is stronger at the left heel and relaxes into the middle.
    d = depth*.036
    lift = (4.9*math.exp(-((v+.025)/.151)**2) + 3.35*math.exp(-((v-1.035)/.145)**2)
            + 1.82*math.exp(-((v-.405-.035*sin(d))/.105)**2)
            + .58*sin(17*v+.52*d) + .42*cos(32*v-d) + .19*sin(67*v+1.2*d)
            + .32*cos(9*v+1.7*d) - .18)
    return max(0.,lift)

def heel(side, depth):
    phase=.032*depth
    return ((17.3+1.3*sin(phase),11.1+1.6*cos(phase)) if side < 0
            else (13.8+1.6*cos(phase+.4),9.6+.9*sin(phase)))

def contour(i, depth):
    # The crown drifts to the left as it rises. The two shoulders and the
    # bottom corners have different radii. Neighbouring slices stay related.
    if i <= 120:
        t = pi*i/120
        w = max(0, sin(t))
        a = .026*depth
        uneven = (1.74*sin(5*t+.72+a)+1.04*cos(9*t-.67*a)
                  +.51*sin(17*t+.5*a)+.33*cos(27*t-a)+.19*sin(49*t+a))
        x = (113.5+uneven)*cos(t)-7.9*w**1.4+1.56*sin(3*t)*w
        z = 5.8+(104.6+uneven+.85*cos(4*t+.21)+2.45*cos(3*t-.57))*w**.873
        side=-1 if i>60 else 1
        height=heel(side,depth)[1]+sole(0 if side<0 else 1,depth)
        z+=(height-5.8)*(1-w)**2.6
        return x,z
    if i<126 or i>190:
        side,idx=(-1,i-120) if i<126 else (1,196-i)
        a=idx*pi/12
        dx=contour(120 if side<0 else 0,depth)[0]
        rx,rz=heel(side,depth)
        return dx-side*rx*(1-cos(a)),sole(0 if side<0 else 1,depth)+rz*(1-sin(a))
    v=(i-126)/64
    l=contour(120,depth)[0]+heel(-1,depth)[0]
    r=contour(0,depth)[0]-heel(1,depth)[0]
    return l+(r-l)*v, sole(v,depth)

def slice_slope(x,y):
    # The first cut rests on the plate. One straight pass of the blade
    # leaves the right shoulder 8 mm thicker across a 200 mm span.
    return .040*x

def bread_piece(origin, yaw, sliced, piece=None):
    # Shell and both cut surfaces share the same perimeter vertices. The
    # loaf has a rounded heel. A freed slice lies with its first cut up.
    verts=[];faces=[];slots=[];coords=[]
    on_board=piece is not None
    if on_board:
        rear,front=bake['cuts'][piece:piece+2]
    turn=Matrix.Rotation(yaw,3,'Z')@Matrix.Rotation(-pi/2 if sliced and not on_board else 0,3,'X')
    def vertex(x,y,z):
        # The baked heel rounds off inside the board's juice groove.
        # Preserve the cut plane (and the thickness of the loose slice).
        if not sliced and y>0:
            y*=1-.185*min(y/106,1)
        if on_board:
            # The rear cut is the local bearing plane. The second cut
            # reaches the toe and crown at different depths. Warp every
            # vertex, including the crumb relief, not just the crust.
            width=rear[0]-front[0]+(rear[1]-front[1])*x+(rear[2]-front[2])*(z-43)
            y=(y/20-1)*width
        elif sliced:
            y-=(1-y/20)*slice_slope(x,z-48)
        verts.append(turn @ V((x,y,z)))
        return len(verts)-1
    def face(ids,uv,slot=0,flip=False):
        faces.append(ids[::-1] if flip else ids)
        coords.extend(uv[::-1] if flip else uv)
        slots.append(slot)
    def strip(a,c,flip=False):
        first,uv=a
        second,vv=c
        for i in range(N):
            j=(i+1)%N
            face((first[i],second[i],second[j],first[j]),
                 [uv[i],vv[i],vv[i+1],uv[i+1]],flip=flip)
    def band(ids,ys):
        return ids,[((8+8*i)/1584,1-ys[i%N]/768) for i in range(N+1)]

    # Longitudinal samples follow each gash. A rolled lip falls rapidly on
    # one side, then rises more slowly through the lighter torn interior.
    if sliced:
        stations=[0,1,2.7,5,9,13,16,18,19,20]
    else:
        stations=[0,1,2.8,5,7]
        for k in range(2):
            stations.extend((k,q) for q in [-1.37,-1.12,-.94,-.77,-.53,-.3,.02,.32,.61,.81,.99,1.18,1.43])
            if k==0:stations.extend([37,40])
        stations.extend([74,76,78,81,84,87,90,93,96,98,100,102,103.5,104.5,105.3,105.8,106])
    rings=[]
    cut_profiles=[]
    for station in stations:
        ids=[];ys=[];profile=[]
        for i in range(N):
            relief=0
            if isinstance(station,tuple):
                k,q=station
                center,width=bake['scores'][i][k]
                y=center+q*max(2.5,width)
                # The floor drops up to ~5 mm below the neighbouring crust.
                relief=width*(.19*math.exp(-((q+.99)/.22)**2)
                              -.79*math.exp(-((q-.16)/.64)**2)
                              +.115*math.exp(-((q-1.12)/.19)**2))
            else:y=station
            depth=front[0]+(rear[0]-front[0])*y/20 if on_board else y-21 if sliced else y
            x,z=contour(i,depth)
            t=i*pi/120
            if sliced:
                edge=min(y,20-y)
                scale=1-.018*(1-edge/20)**2-.009*math.exp(-edge*.96)
                if on_board:
                    # Successive cuts progress towards the round end.
                    scale*=sqrt(1-(abs(depth)/110)**2.7)
                    x=scale*x+2.2*sin(.085*depth)
                    z=scale*z*.955+1.7*(1-scale)
                    py=y+(.34*sin(x*.045+z*.031)+.17*cos(z*.121-x*.015))*(1-.72*y/20)
                    py-=.76*(1-y/20)*sin(.050*x+.017*z+.4)
                else:
                    if 126<=i<=190:
                        # Ease only into the two heels of the crust.
                        v=(i-126)/64
                        z=sole(0,depth)*(1-v)**8+sole(1,depth)*v**8
                    x*=scale
                    z*=scale*.955
                    py=y
                row=615+y*6.77+3.81*sin(t*9+y*.28)+1.1*cos(t*27+y*.34)
                if on_board:row=603+depth*3.88+2.1*sin(t*5+depth*.14)
            else:
                # A plump middle and a continuous curved return at the rear.
                a=y/106.1
                scale=sqrt(max(.0001,1-a**2.65))*(1+.018*sin(.067*y)-.014*math.exp(-y))
                x=x*scale+1.8*sin(y*.078)
                z=z*scale*(1-.045*math.exp(-y/10))+32*(1-scale)**2
                x+=relief*cos(t)
                z+=relief*sin(t)
                py=y+(.35*sin(x*.066+z*.052)+.2*sin(z*.139))*(1-a)
                row=64+4*y
            profile.append((x,py,z))
            ids.append(vertex(x,py,z));ys.append(row)
        if station in (0,20):cut_profiles.append(profile)
        rings.append(band(ids,ys))
        if len(rings)>1:strip(rings[-2],rings[-1])
    if not sliced:
        ids,uv=rings[-1]
        end=vertex(1.6,106.1,32)
        for i in range(N):
            face((ids[i],end,ids[(i+1)%N]),[uv[i],(.4,.255),uv[i+1]])

    def cross_section(which,texture):
        reverse=which==1
        inward=-1 if reverse else 1
        profile=cut_profiles[which]
        last=band(rings[-1 if reverse else 0][0],[57]*N)
        rim=[]
        for i,(x,y,z) in enumerate(profile):
            a=i*2*pi/N
            thickness=.069+.008*sin(7*a)+.004*sin(17*a+.4)+.0029*cos(43*a+.21)
            base=1-ramp(6,20,z)
            thickness+=base*(.025+.012*sin(.098*x+.8)+.005*sin(.215*x))
            if sliced and not on_board:
                thickness=thickness*(1-base)+.088*base
            rim.append((x*(1-thickness),y,(z-43)*(1-thickness)+43))
        for step,lift,v in [(.23,-.65,46),(.67,-.76,24),(1,-.18,7)]:
            if sliced and not on_board:
                lift=0 if reverse else lift*.46
            ids=[]
            for (x,y,z),(cx,_,cz) in zip(profile,rim):
                ids.append(vertex(x+(cx-x)*step,y+lift*inward,z+(cz-z)*step))
            current=band(ids,[v]*N)
            strip(last,current,not reverse)
            last=current
        # Map pore relief and cut inclusions back into the mesh. Bucket by
        # x coordinate to avoid scanning every pore for every vertex.
        pockets={}
        for u,v,rx,rz,amount,*rotation in bake['faces'][texture]:
            theta=rotation[0] if rotation else 0.
            for j in range(math.floor((u-rx*2)/8),math.floor((u+rx*2)/8)+1):
                pockets.setdefault(j,[]).append((u,v,rx,rz,amount,cos(theta),sin(theta)))
        def depth(x,z):
            dip=0
            for u,v,rx,rz,amount,c,s in pockets.get(math.floor(x/8),()):
                dx,dz=x-u,z-v
                d=((c*dx+s*dz)/rx)**2+((c*dz-s*dx)/rz)**2
                if d<4:dip+=amount*math.exp(-1.35*d)
            if sliced and not on_board:return dip
            wave=.19*sin(.123*x+.062*z)+.11*cos(.202*z-.137*x)+.23*sin(.067*x-.083*z)
            return dip+wave
        def crumb_uv(x,z):return (.5+x/250,z/125)
        slot=which+1
        old=last[0];uv=[crumb_uv(x,z) for x,y,z in rim]
        steps=23 if on_board else 36
        for m in range(steps,0,-1):
            r=m/(steps+1)
            ids=[];vv=[]
            for i,(x,y,z) in enumerate(rim):
                x*=r;z=43+r*(z-43)
                y=(20 if reverse else 0)*(1-r)+r*y
                if not (sliced and not on_board and reverse):
                    y+=inward*(.04+depth(x,z)*min(1,(1-r)*11))
                ids.append(vertex(x,y,z));vv.append(crumb_uv(x,z))
            for i in range(N):
                j=(i+1)%N
                face((old[i],old[j],ids[j],ids[i]),[uv[i],uv[j],vv[j],vv[i]],slot,reverse)
            old,uv=ids,vv
        center=20 if reverse else 0
        if not (sliced and not on_board and reverse):center+=inward*(.04+depth(0,43))
        c=vertex(0,center,43)
        for i in range(N):
            j=(i+1)%N
            face((old[i],old[j],c),[uv[i],uv[j],crumb_uv(0,43)],slot,reverse)
    cuts=['crumbFront','crumbBack'] if sliced else ['crumbLoaf']
    if on_board:
        cuts=['crumbPass'+str(piece+1),'crumbPass'+str(piece) if piece else 'crumbBack']
    for i,name in enumerate(cuts):cross_section(i,name)
    if sliced and not on_board:
        # Check in the rotated mesh, before moving the slice onto the plate.
        for ring in (rings[0],rings[-1]):
            for index in ring[0]:
                p=verts[index]
                x=p.x*cos(yaw)+p.y*sin(yaw)
                expected=20+.040*x if ring is rings[0] else 0
                assert abs(p.z+20-expected)<.001,(x,p.z)
        assert abs(min(p.z for p in verts)+20)<.001
    # The lowest point always rests on the board, even when turned flat.
    px,py,pz=origin
    pos=origin if on_board else (px,py,pz-min(v.z for v in verts))
    label='Hand cut '+str(piece+1) if on_board else 'Bread slice' if sliced else 'Half loaf'
    obj=mesh(label,verts,faces,'tex_country',pos,smooth=True,
             corner_uv=coords)
    for name in cuts:obj.data.materials.append(mat('tex_'+name))
    obj.data.polygons.foreach_set('material_index',slots)
    assert len(coords)==len(obj.data.loops)
    return obj

include('cutting.py')
