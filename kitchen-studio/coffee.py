"""Warm iron-red glaze over ivory stoneware, with a pulled loop and rolled lip."""
tea=(482,109,900)
pal.update(coffee='462115',oxblood='b34624')
group('Tea','热咖啡与托碟',tea,desc='铁红釉、奶白瓷胎与浅金色收口。杯内的咖啡映着窗光。')
lathe('Tea saucer',tea,[(31,0),(40,0),(43,.7),(44,2.5),(60,4.3),(76,8.5),(79,10),(80,12),(79,13),(76,13),(63,9),(48,6.4),(43,6),(28,6)],'milk',96)
profile=[(20,6),(25,6),(27,7),(27,10),(29,11),(35,16),(41,26),(45,39),(46,47),
         (46.6,54),(47.9,60),(48,61.5),(47.5,62.6),(46,63.2),(44.8,62.9),
         (44,61.5),(43,56),(42,46),(40,36),(36,26),(32,20),(26,16),(21,15)]
cup=lathe('Teacup',tea,profile,'oxblood',112)
cup.data.materials.append(mat('milk'))
for face in cup.data.polygons[13*112:-2]:face.material_index=1
f=at(tea,rad(-19))
ts=[i/42 for i in range(43)]
tube('Teacup handle',[bez(f(45.6,0,51),f(81,0,75),f(81,0,18),f(36.9,0,21),t)for t in ts],
     [4.04+2.4*(2*t-1)**6+.6*sin(2*pi*t) for t in ts],'oxblood',n=16)
lathe('Coffee',tea,[(41,44),(42.94,54),(42.2,53.72),(41,53.05),(39,52.8),(36,52.78),(12,52.78)],'coffee',112)
