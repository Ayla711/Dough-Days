C=(0,-102,900)
bowl_floor=17
group('Bowl','橄榄釉陶碗',C,'rise')
lathe('Olive stoneware bowl',C,[(46,0),(61,0),(63,1),(64,5),(65,8),(78,10),(93,19),(107,32),(124,55),(132,72),(137,88),(137,93),(139,95),(136,99),(132,100),(127,98),(125,95),(122,81),(113,60),(98,40),(72,23),(58,bowl_floor),(27,bowl_floor)],'948241',112)
for radius,z,d,col in [(136,90,1.6,'563728'),(133,97,4,'fff2cc'),(136,86,.9,'c49a56'),(133,77,.6,'d9af73'),(134.4,81,.43,'5d4322'),(63,5,1.2,'67452b')]:
    ring('Bowl rim',(0,-102,900+z),radius,d,col,n=100)
for i in range(11):
    a=i*pi*2/11
    def knot(x,h):
        r=124+(h-55)*.45+1.6
        return (r*cos(a+x/r),r*sin(a+x/r)-102,900+h)
    tube('Wheat line',[knot(t,56+.085*t)for t in range(-17,19,2)],.58,'dabe82')
    for j in range(6):
        for k in (-1,1):
            s=-11+j*5;t=56+s*.085
            sheet('Grain ear',[[knot(s+5*v+k*w*sin(v*pi)*1.3,t+k*5*v)for w in (-1,1)]for v in [j/8 for j in range(9)]],'efd49b',.19)
include('dough.py')
include('loaf.py')
include('serving.py')
