"""Wall-mounted utensil bar with weighted linen folds. All hang points share the hook saddle."""
group('Towel','挂杆与厨具',(-643,342,1370),desc='左侧在龙头上方留空。两条布巾、汤勺、木铲与手动打蛋器分别穿过铜钩。')
for x in (-1024,-247):
    disc('Rosette',(x,389,1440),22,8,'oldbrass',2,front)
    disc('Bracket neck',(x,365,1440),9,46,'brass',2,front)
    disc('Socket',(x,342,1440),12,23,'polished',2,(0,pi/2,0))
    for sign in [-1,1]:disc('Screw',(x,384,1440+sign*15),2.8,2,'iron',.5,front,12)
disc('Utensil rail',(-635,342,1440),7,837,'brass',1,(0,pi/2,0))
for x in (-1055,-215):egg('Terminal',(x,342,1440),(11,11,11),'oldbrass')

def hook(x):
    # Curl over the bar then turn forward in a second, lower arc.
    pts=[(x,342+9.43*cos(t),1440+9.43*sin(t))for t in [-1.1+i*4.24/16 for i in range(17)]]
    pts+=[(x,331,1412)]
    pts+=[(x,318+13*cos(t),1404-13*sin(t)) for t in [i*3.54/18 for i in range(19)]]
    tube('S hook',pts,2.5,'polished',n=9)
    egg('Hook stop',pts[-1],(3.4,3.4,3.4),'polished')
for x in [-979,-843,-733,-617,-501,-353]:hook(x)

def linen(x,length,width,phase,ma):
    # The folded hem fans out from a tiny tab. UVs run down the cloth.
    tube('Woven loop',[(x+6*cos(a),318,1382.5+13.15*sin(a))for a in [i*pi/18 for i in range(19)]],2.4,'cream')
    def cloth(t,a):
        fold=3.12*pi*a+phase+.61*sin(t*4+a*2)
        drop=t*(length+11*sin(a*4+phase)+16*abs(a)+7*cos(fold)+a*(26 if phase<1 else -14))
        return (x+a*width*(.094+.91*(1-(1-t)**(2.15 if phase<1 else 1.42)))+t*(7*sin(t*4+phase)+8*sin(fold)+9*a*cos(phase*4.)),
                318-15*t+(1+17*t**.45)*cos(fold)+t*(4*sin(t*6+a)+5*a),
                1383-drop+3*t*sin(6*t+fold))
    rows=[[cloth(i/24,j/17-1)for j in range(35)] for i in range(25)]
    sheet('Hanging linen',rows,ma,1.25,[(j/34,1-i/24)for i in range(25)for j in range(35)])
    for a in [-1,1]:tube('Selvedge',[cloth(i/24,a)for i in range(25)],.87,'cream',n=5)
    tube('Turned hem',rows[-1],1.28,'cream',n=5)
linen(-843,292,71,.37,'tex_towel')
linen(-353,229,79,1.77,'tex_linen')

def hanger(x,tilt):
    ring('Eyelet',(x,318,1387.3),8,2,'oldbrass',front,n=24)
    return lambda z,dx=0,dy=0: V((x+tilt*z+dx,318-.043*z+dy,1379-z))
lad=hanger(-733,.058)
tube('Ladle handle',[lad(d,0,q) for d,q in [(0,0),(5,0),(115,1),(193,-7),(206,-10),(208,-9)]],[3,7,6,5,6,7],'steel',n=12)
tube('Ladle grip',[lad(d)for d in [2,6,103,108]],[6,9,9,7.5],'tex_beech',n=14)
lathe('Soup ladle',lad(246,0,-25),[(4,-26),(17,-23),(29,-16),(38,-7),(42,0),(41,2),(39,1),(35,-7),(26,-15),(16,-20),(4,-22)],'steel',42,(1.22,0,-.14))
sp=hanger(-617,-.048)
tube('Olive wood handle',[sp(d) for d in (0,8,150,176)],[4,9,7,10],'tex_beech',n=14)
skin('Paddle',[[(sp(d,cos(t)*w,sin(t)*h))for t in [j*pi/16 for j in range(32)]]for d,w,h in [(260,24,2),(258,32,3),(250,34,3),(202,28,5),(187,21,6),(174,10,6),(167,6,6)]],'tex_beech')
wh=hanger(-501,.03)
tube('Whisk grip',[wh(d)for d in (0,7,104,112)],[4,11,11,8],'a05b33',n=16)
disc('Ferrule',wh(111),11,14,'brass',1,n=20)
for j in range(5):
    a=j*pi/5
    tube('Whisk wire',[wh(112+107*sin(t),34*sin(2*t)*sin(t)*cos(a),34*sin(2*t)*sin(t)*sin(a))
         for t in [i*pi/32 for i in range(33)]],1.35,'steel',n=6)
