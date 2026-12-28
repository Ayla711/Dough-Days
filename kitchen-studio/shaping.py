"""Dough studies, local millimetres. Height and outline are coupled:
the skin flattens behind a pass and builds up just ahead of the pin."""
def mound(key,profile,rx,ry,power,angle,litres):
    rows=[];uv=[];marks=[]
    rings=list(section(profile))
    radius=max(p[0] for p in rings)
    lengths=[0.]
    for a,bp in zip(rings,rings[1:]):
        lengths.append(lengths[-1]+(bp-a).length)
    for k,(r,z) in enumerate(rings):
        row=[]
        rho=r/radius
        for j in range(112):
            a=j*2*pi/112
            # Smooth superellipse. The shoulders spread asymmetrically
            # without the flat segments of a clipped rectangular grid.
            c,s=cos(a),sin(a)
            spread=(abs(c)**power+abs(s)**power)**(-1/power)
            edge=(.026*sin(3*a+.64)+.013*cos(5*a-.9)+.007*sin(8*a)+.004*cos(13*a))
            spread*=1+edge*rho*(.47 if key=='Fresh' else 1.)
            X,Y=rho*c*spread,rho*s*spread
            x,y=rx*X,ry*Y
            pinch=pull=0.
            drift=sin(.03*x+.024*y)+.6*cos(.045*y-.026*x)+.27*sin(.09*x+.061*y)
            height=max(0.,z)
            if key=='Fresh':
                height+=ramp(3,60,z)*(.62*drift+1.1*X-.66*Y)
                tuck=.5+.5*cos(5*a+1.3*cos(2*a)+.032*z)
                pinch=.33*tuck*roll((z-12)/10)*rho
                x=x*(1-.092*pinch)+2.4*sin(.026*z)
                y*=1-.124*pinch
            elif key=='Press':
                # Overlapping palm prints leave a rounded, thicker shoulder.
                for px,py,w,h,d in [(-52,-5,56,58,13),(28,9,55,50,11),(60,-24,29,36,5)]:
                    pinch+=roll((x-px)/w)*roll((y-py)/h)*d
                height+=ramp(12,36,z)*(1.55*drift-pinch)
                pinch*=.017*ramp(12,36,z)
            elif key=='Rolling':
                # A diagonal pass is still in progress. Its trough is
                # tangent to a cylinder, with a ridge of displaced dough.
                t=y+.235*x+6*sin(.023*x)
                reach=ramp(7,32,z)*(.63+.37*roll(x/129))
                pinch=reach*roll((t-28)/26)
                pull=reach*roll((t-63)/31)
                height+=14.8*pull*(1.-.26*X)-8.8*pinch-6*reach*roll((t+37)/50)+ramp(10,30,z)*drift
                x+=5*Y*Y-2*Y
            elif key=='Sheet':
                t=y-.18*x+3.6*cos(.019*x)
                top=ramp(6,18,z)
                pull=top*(.37*roll((t+84)/31)+.52*roll((t-71)/24))
                height+=top*(1.08*drift+2.4*pull-1.9*roll((t+16)/37))
                x+=5.1*Y*Y+2.2*sin(.031*y)
                y+=3.5*sin(.033*x+.55)-3.1*X
            else:
                # After the first rise: a gathered belly and a taut crown.
                near=roll((z-18)/14)
                pucker=.5+.5*cos(7*a+.021*z+1.4*cos(3*a))
                pinch=near*pucker*rho*.53
                x*=1-.092*pinch
                y*=1-.112*pinch
                height+=ramp(2,35,z)*(1.22*drift+1.5*sin(.018*y))
                x+=3*sin(.021*z)
            row.append((x*cos(angle)-y*sin(angle),y*cos(angle)+x*sin(angle),height))
            uv_r=.49*(1.-lengths[k]/lengths[-1])+.001
            uv.append((.5+uv_r*c,.5+uv_r*s))
            marks.append((pinch,pull))
        rows.append(row)
    skin_mesh(C,rows,uv,marks,litres=litres)

def study(key,title,desc,profile,w,d,power,angle=0,risen=False):
    group(key,title,C,key.lower(),desc)
    mound(key,profile,w,d,power,angle,risen_volume if risen else batch_volume)

study('Fresh','光滑生面团','刚收拢，表皮湿润细腻，底部受自重略微摊开。',
      [(54,0),(70,1),(85,7),(94,21),(96,39),(90,64),(75,85),(55,98),(28,106),(.6,108)],104,99,2.04)
study('Press','掌根压开','掌根交叠按压，中间凹下，面团向外鼓起。',
      [(77,0),(111,.3),(130,5),(139,16),(136,29),(115,40),(81,44),(42,45),(.6,45)],146,119,2.2,-.12)
study('Rolling','擀到一半','斜向擀压，靠近手的一侧已薄，前方还留着一脊厚面。',
      [(101,0),(142,.4),(158,4),(166,14),(162,24),(141,32),(108,34),(68,33),(.6,33)],174,132,2.58,.065)
study('Sheet','擀薄铺开','几次换向擀开，薄处有轻微压痕，边缘回弹，准备铺馅。',
      [(139,0),(177,.1),(189,2),(194,7),(193,13),(186,18),(174,20),(143,18),(84,18),(.6,18)],203,141,3.65,-.053)

# Sweep a single sheet around a bent centreline. At each station the
# section wraps over two rounded edges. The two free ends taper separately.
def ribbon(coiled):
    path=[]
    if coiled:
        # The first tuck is tight. Successive turns have room for two
        # layers of skin. Finish with the loose end just under the roll.
        for i in range(161):
            # More samples where the free lip turns underneath.
            t=.5-.5*cos(pi*i/160)
            a=-.92-4.12*pi*(1-t)
            r=12.6+67*t
            path.append((r*cos(a),r*sin(a),15.43-7.5*roll(t/.10)))
    else:
        # Fold one third in, then bring the far flap back across it.
        for i in range(34):path.append((47-104*i/34,0,11.3))
        for i in range(20):
            t=i*pi/20
            path.append((-57-12.6*sin(t),12.6*(1-cos(t)),11.3))
        for i in range(38):path.append((-57+113*i/38,25.2,11.3))
        for i in range(20):
            t=i*pi/20
            path.append((56+12.6*sin(t),25.2+12.6*(1-cos(t)),11.3))
        for i in range(33):path.append((56-99*i/32,50.4,11.3))
    arc=[0.]
    for p,q in zip(path,path[1:]):arc.append(arc[-1]+math.dist(p[:2],q[:2]))
    rows=[];uv=[];marks=[]
    for i,(x,z,h) in enumerate(path):
        before=path[max(0,i-1)]
        after=path[min(len(path)-1,i+1)]
        angle=atan2(after[1]-before[1],after[0]-before[0])
        s=arc[i]; t=s/arc[-1]
        end=min(s,arc[-1]-s)
        cap=sqrt(1-max(0,1-(end+.07)/h)**2)
        width=(112 if coiled else 132)+4.2*cos(.046*s)+1.9*sin(.086*s)
        width-=(6 if coiled else 17)*roll(end/19)
        # The return is a little shorter than the bottom skin.
        if not coiled:width-=16*ramp(.61,.95,t)
        row=[]
        for j in range(80):
            a=2*pi*j/80
            # Denser near the rolled-over sides, wide across the faces.
            side=cos(a)
            cross=math.tanh((2.32 if coiled else 2.65)*sin(a))
            offset=h*cross*cap*(1-.052*side**2)
            along=width*side+3.2*sin(.081*s+.62*side)*side**4
            u,w=x-offset*sin(angle),z+offset*cos(angle)
            if coiled:
                # Tuck the centre snugly, keeping the last turn plump.
                # Compress the inner spiral monotonically so layers cannot cross.
                tight=1-.53*roll(math.hypot(u,w)/20)
                twist=.16*sin(.021*along+.36)+.09*side
                px=-along
                py=tight*(u*cos(twist)-w*sin(twist))*(1-.061*side**4)
                pz=tight*(w*cos(twist)+u*sin(twist))*(1-.078*side**4)
                py+=4.2*sin(.035*px)+.038*px
                pz+=2.3*sin(.051*px-.46)+1.48*sin(.07*py+.024*px)
                px+=3*sin(.053*pz+.01*py)*side
                pz+=1.8*cos(.084*px+.064*py)*ramp(10,60,pz)
            else:
                px,py,pz=u,along,w
                px+=5.8*sin(.028*py+.041*pz)-.073*py
                py+=5.6*cos(.047*px)+.146*pz
                pz+=ramp(0,44,w)*(4.1*sin(.023*py-.47)+2.2*cos(.058*px+.028*py)-5.6*side**4+1.2*sin(.11*py-.054*px))
            row.append((px,py,pz))
            uv.append((.04+.92*t,.5+.467*side))
            # Warm occlusion along the compressed inside of each turn.
            crease=(.41+.52*abs(cross)**4)*abs(side)**9
            marks.append((crease+.18*roll(end/6),.45*roll(end/12)))
        rows.append(row)
    floor=min(z for row in rows for x,y,z in row)
    # Settle onto the board, easing into the contact patch.
    for row in rows:
        for i,(x,y,z) in enumerate(row):
            h=z-floor
            if coiled:
                z=max(0.,h-8)*(.58+.42*ramp(8,49,h))
            else:
                z=h*ramp(.15,4,h)
            row[i]=(x,y,z)
    skin_mesh(C,rows,uv,marks,litres=batch_volume)

group('Fold','三折叠面',C,'fold','左右两边依次搭入中央，前端能看见同一张面皮连续的折返。')
ribbon(False)
group('Roll','卷起收口',C,'roll','从远端卷向自己，松软的外层包住较紧的内芯，收口压在下方。')
ribbon(True)
loaf_profile=[(75,0),(101,.8),(114,7),(124,25),(126,45),(117,68),(99,89),(72,105),(41,113),(.6,116)]
study('Round','整形成圆包','一次发酵后收拢四周的面皮，底部有小褶，顶面饱满。',loaf_profile,119,117,2.05,risen=True)
study('Oval','整形成长包','将两端向内收，拉紧表皮，形成两头略细的长椭圆。',loaf_profile,159,91,2.18,-.104,True)
