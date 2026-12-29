"""Dough Days kitchen. All modelling dimensions below are in millimetres, Z up."""
import bpy as b, random, math, os, csv, json
from math import cos,sin,pi,sqrt,radians as rad,atan2
from mathutils import Vector as V,Matrix,Euler
from mathutils.bvhtree import BVHTree
from pathlib import Path
P=Path(__file__).resolve().parent
out=P/'studio';out.mkdir(exist_ok=True)
b.ops.wm.read_factory_settings(use_empty=True)
S=b.context.scene
S.unit_settings.system='METRIC';S.unit_settings.length_unit='CENTIMETERS'
S.render.engine='CYCLES';S.cycles.samples=16
S.render.resolution_x=1200;S.render.resolution_y=800;S.render.resolution_percentage=100
S.world=b.data.worlds.new('Diffuse skylight');S.world.use_nodes=True
S.world.node_tree.nodes['Background'].inputs[0].default_value=(1,.855,.728,1)
S.world.node_tree.nodes['Background'].inputs[1].default_value=.69
S.view_settings.view_transform='AgX'
random.seed(723)
u=random.uniform
pal={'milk':'fff1d5','brass':'bf813b','edge':'914423','leaf':'536437','stalk':'496037','plank':'d8914a','honey':'e9a54c','dark':'4e2e1d','green':'425332','tile':'92a998','cream':'f5e0b8','iron':'3b3431','steel':'b4afa2','white':'fff7e4','cork':'ba7334','clay':'b45739','skin':'c36c31','floor':'be805e','gingham':'edc591','Dough':'ffe0a3','pat':'fad77b','block':'f6cf6f','dish':'fff2db','sugar':'e8b262','salt':'ffefd1','mist':'d3e2d2','enamel':'fff4df','glass':'faefdb','frostedRim':'fff2d6'}
def rgb(h):
    def lin(c):return c/12.92 if c<.04045 else ((c+.055)/1.055)**2.4
    return [lin(int(h[i:i+2],16)/255) for i in (0,2,4)]+[1]
materials={};images={}
def mat(k):
    if k in materials:return materials[k]
    m=b.data.materials.new(k);m.use_nodes=True
    nodes=m.node_tree.nodes;bs=nodes['Principled BSDF']
    if k.startswith('tex_'):
        img=b.data.images.load(str(P/'textures'/(k[4:]+'.jpg')))
        img.pack();tex=nodes.new('ShaderNodeTexImage');tex.image=img
        m.node_tree.links.new(tex.outputs[0],bs.inputs[0])
    else:
        c=rgb(pal.get(k,k));m.diffuse_color=c;bs.inputs[0].default_value=c
    bs.inputs['Roughness'].default_value=.28 if k in ('enamel','dish','milk','brass') else .81
    if k=='frostedRim':
        bs.inputs['Transmission Weight'].default_value=.90
        bs.inputs['IOR'].default_value=1.47
        bs.inputs['Roughness'].default_value=.32
    if k=='glass':
        bs.inputs['Transmission Weight'].default_value=1;bs.inputs['IOR'].default_value=1.47;bs.inputs['Roughness'].default_value=.035
    if k in ['brass','steel']:bs.inputs['Metallic'].default_value=.43
    materials[k]=m;return m
groups={};parts={};cats={}
def group(k,title,anchor,stage='fixed',desc=''):
    global root,coll
    if stage not in cats:
        cat=b.data.collections.new(stage);S.collection.children.link(cat);cats[stage]=cat
    coll=b.data.collections.new(k+' | '+title);cats[stage].children.link(coll)
    root=b.data.objects.new(k,None);coll.objects.link(root);root.location=V(anchor)*.001
    root.empty_display_type='PLAIN_AXES';root.empty_display_size=.025
    root['stage']=stage;root['label']=title;groups[k]=root
    parts[k]={'title':title,'stage':stage,'point':[round(val*.001,6) for val in anchor],'info':desc}
def at(p,th=0):
    R=Matrix.Rotation(th,3,'Z');return lambda x,y,z:V(p)+R@V((x,y,z))
def mesh(label,vs,fs,ma,o=(0,0,0),rot=(0,0,0),smooth=False,uv=None,corner_uv=None):
    me=b.data.meshes.new(label);me.from_pydata([V(q)*.001 for q in vs],[],fs);me.update()
    obj=b.data.objects.new(label,me);coll.objects.link(obj);obj.parent=root
    obj.location=V(o)*.001-root.location;obj.rotation_euler=rot
    if smooth:me.polygons.foreach_set('use_smooth',[True]*len(fs))
    me.materials.append(mat(ma))
    if ma.startswith('tex_') or uv is not None:
        layer=me.uv_layers.new(name='Paper')
        if corner_uv is not None:
            layer.data.foreach_set('uv',[v for pair in corner_uv for v in pair])
            return obj
        lo=[min(q[j] for q in vs) for j in range(3)];scale=[max(.0001,max(q[j] for q in vs)-lo[j]) for j in range(3)]
        for face in me.polygons:
            a=max(range(3),key=lambda i:abs(face.normal[i]))
            ij=((1,2),(0,2),(0,1))[a]
            for li in face.loop_indices:
                k=me.loops[li].vertex_index
                layer.data[li].uv=uv[k] if uv else tuple((vs[k][j]-lo[j])/scale[j] for j in ij)
    return obj
def soft(obj,w):
    if w:
        mod=obj.modifiers.new('Soft edge','BEVEL');mod.width=w*.001;mod.segments=3;mod.limit_method='ANGLE';mod.harden_normals=True
        obj.modifiers.new('Plane normals','WEIGHTED_NORMAL').keep_sharp=True
    return obj
def box(label,o,d,ma,bv=0,yaw=0):
    x,y,z=V(d)*.5
    vs=[(a*x,c*y,q*z) for q in (-1,1) for a,c in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    return soft(mesh(label,vs,[(3,2,1,0),(4,5,6,7)]+[(i,(i+1)%4,4+(i+1)%4,4+i) for i in range(4)],ma,o,(0,0,yaw)),bv)
def skin(label,rows,ma,o=(0,0,0),rot=(0,0,0),loop=False,smooth=True):
    W=len(rows[0]);H=len(rows);fs=[]
    for j in range(H if loop else H-1):
        a=j*W;c=((j+1)%H)*W
        for i in range(W):
            k=(i+1)%W;fs.append((a+i,a+k,c+k,c+i))
    if not loop:fs+=[tuple(range(W-1,-1,-1)),tuple(range(W*(H-1),W*H))]
    return mesh(label,[q for row in rows for q in row],fs,ma,o,rot,smooth)
def lathe(label,o,prof,ma,n=48,rot=(0,0,0),loop=False):
    return skin(label,[[(r*cos(i*2*pi/n),r*sin(i*2*pi/n),h) for i in range(n)]for r,h in prof],ma,o,rot,loop)
def disc(label,o,a,h,ma,bv=0,rot=(0,0,0),n=40):
    v=min(a*.32,h*.49,bv or .1);z=h/2
    return lathe(label,o,[(a-v,-z),(a-v*.2,-z+v*.38),(a,-z+v),(a,z-v),(a-v*.2,z-v*.38),(a-v,z)],ma,n,rot)
def ring(label,o,r,d,ma,rot=(0,0,0),n=64):
    return lathe(label,o,[(r+d*cos(i*pi/5),d*sin(i*pi/5)) for i in range(10)],ma,n,rot,True)
def egg(label,o,d,ma,rot=(0,0,0),n=16):
    return skin(label,[[(d[0]*cos(t)*cos(2*pi*i/n),d[1]*cos(t)*sin(2*pi*i/n),d[2]*sin(t)) for i in range(n)] for t in [pi*(j/n*2-.5) for j in range(1,n//2)]],ma,o,rot)
def tube(label,pts,r,ma,loop=False,n=7):
    pts=list(map(V,pts));rows=[];N=len(pts);start=pts[0]
    for i,p in enumerate(pts):
        along=(pts[(i+1)%N if loop else min(i+1,N-1)]-pts[(i-1)%N if loop else max(0,i-1)]).normalized()
        a=along.orthogonal().normalized() if i==0 else along.cross(norm).normalized()
        norm=a.cross(along).normalized();c=along.cross(a)
        t=r[i] if isinstance(r,list) else r
        rows.append([p-start+t*(a*cos(2*pi*j/n)+c*sin(2*pi*j/n)) for j in range(n)])
    return skin(label,rows,ma,start,loop=loop)
def sheet(label,rows,ma,th=.4,uv=None,smooth=True):
    w=len(rows[0]);vs=[q for row in rows for q in row]
    fs=[(i,i+w,i+w+1,i+1) for i in range(len(vs)-w) if (i+1)%w]
    obj=mesh(label,vs,fs,ma,smooth=smooth,uv=uv)
    if th:
        mod=obj.modifiers.new('Fold thickness','SOLIDIFY');mod.thickness=th*.001;mod.offset=0
    return obj
def bez(a,b,c,d,t):
    v=1-t;return a*v**3+3*b*v*v*t+3*c*t*t*v+d*t**3
def flat(label,o,path,h,ma,bv=0,yaw=0):
    return soft(skin(label,[[(x,y,z) for x,y in path]for z in [0,h]],ma,o,(0,0,yaw),smooth=False),bv)
def ellipse(o,rx,ry,n=48):
    return [(o[0]+rx*cos(i*pi*2/n),o[1]+ry*sin(i*pi*2/n)) for i in range(n)]
def rounded(w,d,r):
    return [(x*(w/2-r)+r*cos(q),y*(d/2-r)+r*sin(q)) for j,(x,y) in enumerate([(1,1),(-1,1),(-1,-1),(1,-1)]) for q in [(j+t/10)*pi*.5 for t in range(11)]]
def include(name):exec(compile((P/name).read_text(),name,'exec'),globals())
include('kitchen.py')
include('bouquet.py')
include('props.py')
include('bread.py')
include('export.py')
