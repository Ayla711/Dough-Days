"""Frame-and-panel millwork and hardware. The toe space is set back from the doors."""
pal.update(sage='87957a',recess='75866a',stone='b3b79c',bead='a4a98f',trim='c4c4a3',
           baseboard='59634c',shadow='3d4134',oldbrass='926038',polished='dca55d')
front=(pi/2,0,0)

def cabinet(x,w,h,sink=False):
    # Set the doors just ahead of the box, with shadow in the reveals.
    box('Plinth',(x,20,55),(w-28,654,110),'baseboard',3)
    box('Carcase',(x,2,(h+110)/2),(w-5,742,h-110),'recess' if not sink else 'bead',6)
    box('Door reveal',(x,-370,(h+110)/2),(w-8,3,h-112),'shadow',1)
    count=2 if sink or w<700 else 3
    pitch=w/count
    paint='stone' if sink else 'sage'
    # A framed end panel on the exposed right side of the run.
    if x>600:
        for y in [-334,337]:box('Side stile',(x+w/2, y,480),(6,61,725),paint,1.8)
        for z in [149,811]:box('Side rail',(x+w/2,1,z),(6,613,63),paint,1.8)
    for i in range(count):
        mx=x+pitch*(i-(count-1)/2)
        if not sink:
            box('Drawer front',(mx,-384,754),(pitch-6,26,159),paint,6)
            box('Inset panel',(mx,-398,754),(pitch-47,6,118),'recess',3)
            pull(mx,754,False)
        hand=1 if i%2==0 else -1
        z0,z1=121,(695 if sink else 662)
        z=(z0+z1)/2; span=z1-z0; half=pitch/2-3
        box('Door field',(mx,-381,z),(2*half,20,span),'bead' if sink else 'recess',3)
        inside=half-43
        for side in [-1,1]:
            box('Stile',(mx+side*(half-21.5),-395,z),(43,13,span),paint,2.5)
            box('Rail end',(mx,-395,z+side*(span/2-23)),(inside*2,13,46),paint,2.5)
            box('Bevel bead',(mx+side*(inside-3),-392,z),(6,6,span-92),'trim' if sink else 'sage',2)
            box('Bevel bead',(mx,-392,z+side*(span/2-49)),(inside*2-12,6,6),'trim' if sink else 'sage',2)
        for hh in [z0+85,z1-85]:
            disc('Hinge',(mx-hand*half,-399,hh),3.1,41,'oldbrass',.6,n=12)
        if sink:
            for j in [-2,-1,0,1,2]:
                box('Reed',(mx+j*(inside-6)/3,-391,z),(2.6,3,span-104),'8d937b',.85)
            lathe('Cabinet button',(mx+hand*(half-23),-401,z1-78),
                  [(16,0),(16,2),(13,4),(6,6),(6,16),(14,20),(16,25),(14,30),(9,32),(3,33)],'polished',28,front)
        else:
            pull(mx+hand*(half-22),z1-115,True)
    if sink:
        box('Apron support',(x,-385,716),(w,34,40),'stone',4)
        box('Apron bead',(x,-402,706),(w-5,7,8),'trim',3)
    else:box('Shadow rail',(x,-381,842),(w,24,16),'baseboard',3)

def pull(x,z,upright):
    def p(d,y):return (x if upright else x+d,y,z+d if upright else z)
    for sign in (-1,1):
        disc('Escutcheon',p(53*sign,-402),11,4,'oldbrass',1,front,20)
        disc('Mount',p(53*sign,-410),6,21,'brass',2,front,16)
    box('Pull',p(0,-420),(11,11,120) if upright else (120,11,11),'cf9851',3)
