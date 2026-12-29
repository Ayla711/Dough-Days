sun=[.45452,.45452,.76604]
lamp=b.data.lights.new('Window sun','SUN');lamp.energy=4.1;lamp.angle=.042
key=b.data.objects.new('Window sun',lamp);S.collection.objects.link(key);key.location=V(sun)*2.2+V((0,-.102,.9));key.rotation_euler=(-V(sun)).to_track_quat('-Z','Y').to_euler()
views={}
def cam(k,p,t,ortho,el,zoom=1):
    c=b.data.cameras.new(k);o=b.data.objects.new('View '+k,c);S.collection.objects.link(o)
    o.location=p;o.rotation_euler=(V(t)-V(p)).to_track_quat('-Z','Y').to_euler()
    if ortho:c.type='ORTHO';c.ortho_scale=ortho
    else:c.lens=45.1*zoom
    views[k]=dict(position=p,target=t,ortho=ortho,el=el,zoom=zoom)
    if k=='B':S.camera=o
cam('all',(1.62,-3.46,2.46),(-.415,.03,1.06),4.14,20)
cam('plan',(-.42,-.01,4),(-.42,-.01,.83),3.82,90)
cam('A',(0,-.077,2.26),(0,-.077,.9),.726,90)
cam('B',(.53342,-.8638,1.38006),(0,-.102,.966),0,24)
# Finished toast. Match the 3:2 web framing and the Blender lens.
aim=groups['Plate'].location+V((-.013,.029,.026))
az,el=rad(55),rad(35)
eye=aim+.654*V((sin(az)*cos(el),-cos(az)*cos(el),sin(el)))
cam('C',tuple(eye),tuple(aim),0,35,zoom=1.005)
cam('sun',(2.84832,-2.70129,2.55528),(.22,.12,1.28),3.72,19)
(out/'scene.json').write_text(json.dumps(dict(sun=sun,origin=[0,-.102,.9],views=views,parts=parts),ensure_ascii=False,indent=2))
b.context.view_layer.update()
graph=b.context.evaluated_depsgraph_get()
with (out/'parts.csv').open('w',encoding='utf-8-sig') as file:
    w=csv.writer(file);w.writerow(['阶段','物件组','网格','X (cm)','Y (cm)','Z (cm)','宽','深','高','最低Z','最高Z'])
    for k,r in groups.items():
        for obj in r.children:
            m=obj.evaluated_get(graph);vs=[m.matrix_world@v.co for v in m.data.vertices]
            lo,hi=[V([func(p[i] for p in vs) for i in range(3)])for func in (min,max)]
            w.writerow([parts[k]['stage'],parts[k]['title'],obj.name]+[round(v*100,4) for v in [*(.5*(lo+hi)),*(hi-lo),lo.z,hi.z]])
def show(stage):
    for k,c in cats.items():
        visible=not stage or k in ('fixed',stage) or (k=='prep' and stage!='serve')
        c.hide_viewport=c.hide_render=not visible
    b.context.view_layer.update()
def export(filename):
    b.ops.export_scene.gltf(filepath=str(out/filename),export_format='GLB',export_image_format='AUTO',export_apply=True,export_cameras=True,export_lights=True,export_extras=True,export_animations=False,export_yup=True,use_visible=True)
export('stages.glb')
show('serve');export('Dough-Days-Serve.glb')
show('rise');export('Dough-Days.glb')
b.context.preferences.filepaths.save_version=0
b.ops.wm.save_as_mainfile(filepath=str(out/'Dough-Days.blend'),compress=True)
print('MODEL READY',len(groups))
