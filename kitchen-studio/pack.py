"""Create a self-contained, checksum-verifiable studio archive."""
import csv, hashlib, json, struct, subprocess, zipfile
from pathlib import Path
from save import embedded_model
from stage_files import exports

src = Path(__file__).resolve().parent
studio = src / 'studio'
output = studio / 'Dough-Days-kit.zip'
temp = src / 'Dough-Days-kit.zip.partial'
sha = lambda data: hashlib.sha256(data).hexdigest()
shots = (src / 'views.txt').read_text().split()
states = {'Fresh','Knead','Press','Rolling','Sheet','Fold','Roll','Rise','Round','Oval'}
assert len(shots) == len(set(shots)) == 57
assert {k+'-'+k.lower() for k in states} <= set(shots)
fixed = {'Camomile', 'Butter', 'Salt', 'Sugar', 'Pot'}
for filename, required in [('stages.glb', states | {'Bowl','Remainder','Bread'}),
                           ('Dough-Days.glb', {'Bowl','Rise'}),
                           ('Dough-Days-Serve.glb', {'Remainder','Tartine'})]:
    data = (studio / filename).read_bytes()
    magic, ver, length, size, kind = struct.unpack_from('<4sIII4s',data)
    assert (magic, ver, length, kind) == (b'glTF', 2, len(data), b'JSON')
    scene = json.loads(data[20:20+size])
    names = {node.get('name') for node in scene['nodes']}
    assert (fixed | required) <= names, filename
    assert len(scene['cameras']) == 6 and 'View C' in names
    assert ('Pin' in names) == (filename!='Dough-Days-Serve.glb')
    assert ('PinServe' in names) == ('Remainder' in required)
    assert 'Napkin' not in names
    assert 'Drying towel' not in names and 'Case' not in names
    for key,count in [('S hook',6),('Hanging linen',2),('Grate finger',16),('Burner cover',4),('Pull',10)]:
        assert sum(n.split('.')[0]==key for n in names)==count, key
    assert {'Coffee','Teacup','Soup ladle','Whisk wire','Paddle'}<=names
    assert all('uri' not in image for image in scene['images'])
    pot = next(m for m in scene['meshes'] if m.get('name') == 'Dutch oven')
    assert {scene['materials'][p['material']]['name'] for p in pot['primitives']} == {'enamel','iron','milk'}
    raw = [m for m in scene['meshes'] if m.get('name','').startswith('Soft dough')]
    assert len(raw) == {'stages.glb':len(states),'Dough-Days.glb':1,'Dough-Days-Serve.glb':0}[filename]
    # Keep the fold field in the exported model, independently of the flour UV.
    for skin in raw:
        attr = skin['primitives'][0]['attributes']
        assert {'TEXCOORD_0','TEXCOORD_1'} <= set(attr)
        assert scene['accessors'][attr['TEXCOORD_1']]['count'] == scene['accessors'][attr['POSITION']]['count']
    for jar in ('Glass Sugar', 'Glass Salt'):
        mesh = next(m for m in scene['meshes'] if m.get('name') == jar)
        roughness = {}
        for prim in mesh['primitives']:
            mat = scene['materials'][prim['material']]
            roughness[mat['name']] = mat['pbrMetallicRoughness'].get('roughnessFactor', 1)
        assert .30 < roughness['frostedRim'] < .34 and roughness['glass'] < .05, (filename, jar)
    if 'Remainder' in required:
        # The displayed heel uses the same cut as the slicing stage. A
        # single repeated crumb texture on all three faces is a regression.
        def surfaces(name):
            m = next(m for m in scene['meshes'] if m.get('name') == name)
            return {scene['materials'][p['material']]['name'] for p in m['primitives']}
        assert surfaces('Bread slice') == {'tex_country','tex_crumbFront','tex_crumbBack'}
        assert 'Petal dish' in names and 'Pistachio swirls' in names
        for i in range(4):
            assert surfaces('Fresh fig'+('.%03d'%i if i else '')) == {'figSkin','pith','tex_honeyfig'}
        assert surfaces('Half loaf.001') == {'tex_country', 'tex_crumbLoaf'}
        toppings={n.get('extras',{}).get('topping') for n in scene['nodes']}-{None}
        classic={'spread:pistachioCream','fruit:fig','herb:mint','second:berry'}
        if filename=='stages.glb':
            assert surfaces('Ripe strawberry')=={'berrySkin'}
            halves=[n for n in names if n and n.startswith('Strawberry half ')]
            wedges=[n for n in names if n and n.startswith('Strawberry wedge ')]
            assert len(halves)==2 and len(wedges)==5
            assert all(surfaces(n)=={'strawberry','berrySkin'} for n in halves)
            assert all('berrySkin' in surfaces(n) for n in wedges)
            assert sum('strawberry' in surfaces(n) for n in wedges)==3
            assert 'Strawberry calyx stem' in names
            for m in scene['meshes']:
                for prim in m['primitives']:
                    if scene['materials'][prim['material']]['name'] in ('strawberry','berrySkin'):
                        assert 'TEXCOORD_0' in prim['attributes'],m['name']
            assert toppings==classic|{'second:citrus','second:cocoa','second:fig'}|{'spread:'+name for name in ('chocolate','jam','lemon','peanut','preserve','sesame','cheese')}|{'fruit:'+name for name in ('banana','kiwi','blueberry','strawberry')}|{'garnish:'+name for name in ('blueberry','strawberry','mint','fig')}
        else:
            assert toppings==classic
        nodes={n['name']:n for n in scene['nodes']}
        assert 'Left slice 4' not in nodes
        for name in ('Served slice','End slice'):
            assert nodes[name]['extras']['pitch_degrees']==0
        for name in ('Companion berry Swirl cheese','Companion berry Strawberry half 2','Companion berry Cut blueberry'):
            assert nodes[name]['extras']['topping']=='second:berry'
        def check_knife(key):
            knife=[scene['nodes'][i] for i in nodes[key]['children']]
            return {n['mesh'] for n in knife if n.get('extras',{}).get('edgeCrumb')}
        assert len(check_knife('KnifeServe'))==3
        def check_strokes(*pieces):
            ids=[n['extras']['cutId'] for n in pieces]
            assert len(set(ids))==len(pieces) and all(1<=i<=5 for i in ids),ids
        rest=[nodes['Left slice '+str(i)] for i in (2,3)]
        check_strokes(nodes['Half loaf.001'],*rest)
        lean=[n['extras']['pitch_degrees'] for n in rest]
        assert 0==lean[0]<lean[1]<80
        assert nodes['Remainder']['extras']['crumb_count']>45
        if 'Bread' in required:
            assert surfaces('Half loaf') == surfaces('Half loaf.001')
            assert nodes['End slice']['mesh']==nodes['Hand cut 4']['mesh']
            for i,n in enumerate(rest,2):
                assert n['mesh']==nodes['Hand cut '+str(i)]['mesh']
            check_strokes(nodes['Half loaf'],*(nodes['Hand cut '+str(i)] for i in range(1,5)))
            assert check_knife('KnifeSlice')==check_knife('KnifeServe')
            assert nodes['PinServe']['children']!=nodes['Pin']['children']
            assert nodes['Bread']['extras']['crumb_count']>45
            assert 'Scattered crumbs' in names
            pitches=[]
            for i in range(1,5):
                key='Hand cut '+str(i)
                behind='tex_crumbPass'+str(i-1) if i>1 else 'tex_crumbBack'
                assert surfaces(key)=={'tex_country','tex_crumbPass'+str(i),behind}
                pitches.append(nodes[key]['extras']['pitch_degrees'])
            assert pitches[0]==0 and len(set(pitches))==4 and max(pitches)<80
    print(filename, len(scene['meshes']), 'meshes,', len(scene['images']), 'embedded images')
with (studio / 'parts.csv').open(encoding='utf-8-sig') as f:
    geometry = {r[2]:r for r in list(csv.reader(f))[1:]}
    assert all(geometry[k][-2]==geometry['Porcelain dish'][-1] for k in ('Pat','Butter block'))
    for i in range(1,len(states)):
        assert geometry['Soft dough.%03d'%i][-2]==geometry['Butcher block'][-1]
    # Clearances in cm, measured from evaluated Blender meshes.
    dish,saucer=geometry['Petal dish'],geometry['Tea saucer']
    from math import hypot
    gap=hypot(*(float(dish[j])-float(saucer[j]) for j in (3,4)))-.5*(float(dish[6])+float(saucer[6]))
    assert 1.5<gap<3 and dish[-2]==saucer[-2]=='90.0'
    def interval(r,j):
        c,d=float(r[j]),.5*float(r[j+3])
        return c-d,c+d
    assert interval(dish,3)[0]>27 and interval(dish,3)[1]<60 and interval(dish,4)[0]>-40
    assert min(float(r[-2]) for r in geometry.values() if r[0]=='serve' and r[1]=='擀面杖')==90
    for r in geometry.values():
        if r[0]=='serve' and r[1]=='擀面杖':
            assert interval(r,3)[1]<-40 and interval(r,3)[0]>-60
        if r[2].startswith('Dust'):
            assert interval(r,3)[1]<interval(dish,3)[0]
    assert geometry['Walnut plank.002'][3:]==geometry['Walnut plank.003'][3:]
    for name in ['Half loaf','Half loaf.001']+[k for k in geometry if k.startswith(('Hand cut ','Left slice ','Scattered crumbs'))]:
        assert geometry[name][-2]=='92.2', name
    assert abs(float(geometry['Soft dough'][-2])-float(geometry['Olive stoneware bowl'][-2])-1.7)<.0001
    # Each piece touches the well within 0.01 mm of the ceramic surface.
    for name in ('Served slice','End slice','Ripe strawberry'):
        assert abs(float(geometry[name][-2])-91)<.001,name
    heights=[float(geometry[name][8]) for name in halves+wedges]
    assert max(heights)-min(heights)>.7
    assert geometry['Butter block'][8]=='4.0'
    assert geometry['Grate finger'][-1]==geometry['Dutch oven'][-2]
    assert geometry['Brass knob'][-2]==geometry['Domed lid'][-1]
files = ['index.html', 'app.js', 'Kitchen.html', 'ink.html', 'Dough-Days.blend','scene.json','parts.csv']
glb=(studio/'stages.glb').read_bytes()
html=(studio/'Kitchen.html').read_bytes()
assert embedded_model(html)==glb
for name, data in exports(html, glb):
    assert (studio/name).read_bytes()==data, name
(studio/'stages.glb.sha256').write_text(sha(glb)+'  stages.glb\n')
entries = {name:studio/name for name in files+['stages.glb.sha256']}
entries['guide.md']=src/'README.md'
entries['licenses/Three.txt']=src/'node_modules/three/LICENSE'
entries['licenses/Newsreader.txt']=src/'node_modules/@fontsource-variable/newsreader/LICENSE'
for shot in shots:
    name='views/'+shot+'.jpg'
    img=studio/name
    assert img.stat().st_size>16384 and img.stat().st_mtime >= (studio/'stages.glb').stat().st_mtime, name
    entries[name]=img
for pattern in ('.gitignore','*.py','*.js','*.cjs','*.css','*.html','package*.json','views.txt','make.sh','README.md','AGENTS.md','reference/*.jpg','art/*.png'):
    for f in src.glob(pattern):
        entries['source/'+f.relative_to(src).as_posix()]=f
# Blender writes many independent zstd frames for fast interactive saves.
# Repack the backup as one stream so we can keep lossless art masters and
# the complete history of comparison views in the same GitHub download.
def compact_blend(data):
    if not data.startswith(bytes.fromhex('28b52ffd')):
        return data
    def zstd(payload, *args):
        return subprocess.check_output(['zstd','-q','-c',*args], input=payload)
    raw = zstd(data, '-d')
    packed = zstd(raw, '-19', '--single-thread')
    if zstd(packed, '-d') != raw:
        raise ValueError('Blender data changed during compression')
    return min(data, packed, key=len)

digest=[]
with zipfile.ZipFile(temp,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=9) as z:
    for name,path in sorted(entries.items()):
        data=path.read_bytes()
        if name == "Dough-Days.blend":
            data = compact_blend(data)
        z.writestr(name,data)
        digest.append(sha(data)+'  '+name+'\n')
    z.writestr('SHA256SUMS',''.join(digest))
with zipfile.ZipFile(temp,'r') as z:
    assert z.testzip() is None
    for row in digest:
        expected,name=row.rstrip().split('  ',1)
        assert sha(z.read(name))==expected,name
temp.replace(output)
print(output.name,output.stat().st_size,sha(output.read_bytes()))
