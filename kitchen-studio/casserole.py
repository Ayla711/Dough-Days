"""Cast shoulders, rolled enamel rim and fitted lid. Sections in millimetres."""
pot=(-1824,147,945)
group('Pot','白珐琅铸铁锅',pot,desc='锅耳在两端加宽，与锅壁相接。揭盖可见深色生铁口沿和浅色珐琅内胆。')
# The uncoated seating ring is part of the wall, not a strip drawn over it.
shell=[(88,0),(108,0),(114,.45),(118,1.7),(122,4),(125,7),
       (128.4,12),(130.8,18),(132.3,26),(133,35),(137,87),(137.7,93),
       (139,96.4),(140.7,98),(141.7,100),(142,104),(141.8,108),
       (141.2,109.6),(140.4,110),(130.6,110),(129.8,109.6),(129.5,108.7),
       (129.5,103.8),(129.4,96),(125.2,34),(124,26),(122,20),(119,15),
       (115,11.8),(110,9.6),(102,8.5),(89,8.15),(46,8.15)]
body=lathe('Dutch oven',pot,shell,'enamel',128)
for name,lo,hi in [('iron',15,22),('milk',22,len(shell)-1)]:
    body.data.materials.append(mat(name))
    for face in body.data.polygons[lo*128:hi*128]:
        face.material_index=len(body.data.materials)-1
body.data.polygons[-1].material_index=2

# A cast handle spreads into two low lugs. Both roots lie inside the
# thickness of the wall. Keep the surface broad on top and eased below.
def cast_ear(side):
    path=[]
    for i in range(49):
        angle=i*pi/48
        path.append(V((122+63*sin(angle),48*cos(angle)*(1+.26*sin(angle)**2),84+14*sin(angle))))
    def round_square(v):
        return math.copysign(abs(v)**.66,v)
    rows=[]
    for i,point in enumerate(path):
        d=(path[min(48,i+1)]-path[max(i-1,0)]).normalized()
        out=V((-d.y,d.x,0)).normalized()
        up=d.cross(out)
        root=math.exp(-((point.x-122)/17)**2)
        w=10.7+5.4*root
        h=6.2+3.5*root
        row=[]
        for j in range(24):
            t=j*pi/12
            p=point+w*round_square(cos(t))*out+h*round_square(sin(t))*up
            # Follow the round body rather than piercing the inner enamel.
            seat=sqrt(132.6**2-p.y**2)
            x=p.x+root*(seat-122.-(p.x-point.x))
            row.append((side*x,side*p.y,p.z))
        rows.append(row)
    skin('Cast loop ear',rows,'enamel',pot)
for hand in [-1,1]:cast_ear(hand)

group('PotLid','铸铁锅盖',(-1824,147,1055))
# Relief follows the crown in a single section. The inner skirt locates
# the lid and the broad flat seat lands on the exposed iron at 110 mm.
cap=[(34,138),(65,134),(92,128),(119,115),(122,112),(122,105.5),
     (123,104.5),(126,104.5),(127,106),(127.6,110),(140.5,110),(142,110.5),
     (143.1,112),(143.6,114),(143.1,116.5),(142,118.4),(139.6,120),(136,121.1)]
for radius in [130,114,98]:
    for offset,step in [(5,0),(3,.48),(1.8,1.87),(.6,2.66),(-.7,2.71),(-2,2),(-3,.66),(-4.5,0)]:
        r=radius+offset
        cap.append((r,148.6-.00148*r*r+step))
cap.extend([(86,137.7),(75,140.3),(56,144),(38,146.5),(27,147.4),(14,147.4)])
lathe('Domed lid',pot,cap,'enamel',144)
lathe('Brass knob',pot,[(16,147.4),(20,147.4),(21.4,148.3),(21.4,150.4),
    (20.7,151.2),(16,152),(13,153.5),(12,155),(11.8,158),(12.8,161),
    (15.6,163.4),(21,165.4),(24,166.8),(25,168.7),(25,172.6),
    (24,174.6),(22.4,175.8),(18.5,176.5),(12,177)],'brass',96)
