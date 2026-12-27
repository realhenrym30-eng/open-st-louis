"""Writes viewer/landmarks/garden-data.js: shrubs, reeds and shore rocks of the Japanese Garden, kept off mapped paths, water and buildings. Needs shapely."""
import json,glob,math,random
from pathlib import Path
from shapely.geometry import Polygon,LineString,Point
from shapely.ops import unary_union
KX,KY=111320*math.cos(math.radians(38.627)),110950; random.seed(7)
B=(-6225,-1945,-6015,-1655); O=(-6130,-1810)
paths=[];blds=[];seen=set()
for f in glob.glob('data/tiles/77*_-1410[3-6].json'):
    for e in json.load(open(f,encoding='utf8'))['elements']:
        t=e.get('tags') or {}; g=e.get('geometry')
        if not g or e['id'] in seen: continue
        p=[(((q[1] if isinstance(q,list) else q['lon'])+90.191)*KX,((q[0] if isinstance(q,list) else q['lat'])-38.627)*KY) for q in g]
        if not any(B[0]-30<x<B[2]+30 and B[1]-30<y<B[3]+30 for x,y in p): continue
        seen.add(e['id'])
        if t.get('highway') and len(p)>1: paths.append(LineString(p).buffer(1.9))
        elif t.get('building') and len(p)>3: blds.append(Polygon(p).buffer(.8))
W=json.load(open('data/city/water.json'))['water']; lake=[]
for w in W:
    if any(B[0]<p[0]<B[2] and B[1]<p[1]<B[3] for p in w['outer']): lake.append(Polygon(w['outer'],w.get('holes') or []).buffer(0))
water=unary_union(lake); no=unary_union(paths+blds+[water.buffer(.7)])
GRAVEL=[(-6171.5,-1748.5,5),(-6173.5,-1731.5,4.2),(-6143.5,-1880.5,3.6),(-6161.5,-1935,5),(-6177,-1938.5,4.5)]
busy=unary_union(paths+blds+[water]); GRAVEL=[(x+a,y+b,round(min(r,d),1)) for x,y,r in GRAVEL for d,a,b in [max((busy.distance(Point(x+a/2,y+b/2))-.3-math.hypot(a,b)*.02,a/2,b/2) for a in range(-10,11) for b in range(-10,11))]]; GRAVEL=[g for g in GRAVEL if g[2]>1.2]; no=no.union(unary_union([Point(x,y).buffer(r+.3) for x,y,r in GRAVEL]))
shr=[];pts=[]
def put(x,y,r,h,m):
    if not(B[0]<x<B[2] and B[1]<y<B[3]) or no.intersects(Point(x,y).buffer(r*.85)) or any(math.hypot(x-a,y-b)<(r+c)*.72 for a,b,c in pts): return
    pts.append((x,y,r)); shr.append([round(x-O[0],1),round(y-O[1],1),round(r,2),round(h,2),m])
def kind(x,y):
    k=random.random()
    if math.hypot(x+6106,y+1826)<18: return 2 if k<.5 else 0 if k<.85 else 3   # the pink and red bank on the south-east path
    return 0 if k<.62 else 1 if k<.88 else 3 if k<.95 else 2
shore=water.buffer(3.4).boundary; L=shore.length; d=0
while d<L:       # clumps of clipped mounds behind the shore
    if random.random()<.5:
        for _ in range(random.randint(2,5)):
            q=shore.interpolate(d+random.uniform(-3,3)); r=random.uniform(.55,1.7); put(q.x+random.uniform(-2.2,2.2),q.y+random.uniform(-2.2,2.2),r,r*random.uniform(.6,.85),kind(q.x,q.y))
    d+=6
for q in [p for a in paths for p in [a]]:   # and along the paths
    b=q.buffer(1.6).boundary; d=random.uniform(0,8)
    while d<b.length:
        if random.random()<.34:
            p=b.interpolate(d); r=random.uniform(.6,1.5); put(p.x+random.uniform(-1.5,1.5),p.y+random.uniform(-1.5,1.5),r,r*random.uniform(.6,.85),kind(p.x,p.y))
        d+=5.5
reeds=[]
Z=[(-6192.6,-1858.8),(-6191,-1861.2),(-6189.4,-1864.9),(-6192.6,-1867.2),(-6190.2,-1870.4),(-6193.4,-1872.7),(-6191.1,-1876),(-6194.4,-1878.2),(-6192,-1881.6),(-6194.8,-1883.5),(-6197.8,-1886.7)]; zz=LineString(Z).buffer(.75)
for _ in range(900):
    x=random.uniform(-6200,-6184); y=random.uniform(-1890,-1855)
    if LineString(Z).distance(Point(x,y))<5 and not zz.intersects(Point(x,y)): reeds.append([round(x-O[0],1),round(y-O[1],1)])
reeds=reeds[:300]
rocks=[]; b=water.boundary; d=0
while d<b.length:
    if random.random()<.24:
        p=b.interpolate(d); rocks.append([round(p.x-O[0],1),round(p.y-O[1],1),round(random.uniform(.25,.75),2)])
    d+=3
j=lambda a: json.dumps(a,separators=(',',':'))
Path('viewer/landmarks/garden-data.js').write_bytes(('''// Japanese Garden (Seiwa-en), Missouri Botanical Garden. Written by hand and by scripts/garden.py; the lake, islands and paths are OpenStreetMap,
// tree places and heights are 2017 USGS lidar. Which tree is a willow, maple or pine, the shrubs, reeds and rocks are drawn while looking at Street View (October
// colours, 2015): what stands where is by eye, and between the spots seen it is a guess (needs checking). Shrubs: [u, v, radius, height, kind].
export const SHRUBS = %s;
export const REEDS = %s;
export const ROCKS = %s;
export const GRAVEL = %s;
// Trees seen in Street View that the lidar list lacks: [x, y, size].
export const PLANTS = [[-6141.5, -1884.5, 1.1], [-6146.5, -1880.5, .6], [-6034.5, -1788.5, .85], [-6060.5, -1715.5, .8], [-6200.5, -1795.5, .55]];
const SEEN = [[-6141.5, -1884.5, 'willow', 'lime'], [-6146.5, -1880.5, 'pine', 'pine'], [-6167.5, -1933.5, 'willow', 'gold'], [-6162.5, -1932.5, 'willow', 'gold'], [-6030.5, -1774.5, 'willow', 'gold'], [-6034.5, -1788.5, 'pine', 'pine'], [-6034.5, -1802.5, 'pine', 'pine'], [-6030.5, -1797.5, 'pine', 'pine'], [-6028.5, -1733.5, 'pine', 'pine'], [-6039.5, -1735.5, 'pine', 'pine'], [-6117.5, -1719.5, 'pine', 'pine'], [-6116.5, -1730.5, 'pine', 'pine'], [-6106.5, -1733.5, 'pine', 'pine'],
  [-6115.5, -1901.5, 'maple', 'red'], [-6112.5, -1913.5, 'maple', 'orange'], [-6123.5, -1884.5, 'maple', 'gold'], [-6176.5, -1748.5, 'maple', 'orange'], [-6181.5, -1758.5, 'maple', 'red'], [-6160.5, -1762.5, 'maple', 'red'], [-6138.5, -1750.5, 'maple', 'orange'], [-6126.5, -1748.5, 'maple', 'gold'], [-6205.5, -1851.5, 'maple', 'red'], [-6212.5, -1864.5, 'maple', 'red'], [-6212.5, -1842.5, 'maple', 'orange'], [-6210.5, -1837.5, 'maple', 'gold'], [-6059.5, -1712.5, 'maple', 'orange'], [-6054.5, -1718.5, 'pine', 'pine'], [-6060.5, -1715.5, 'pine', 'pine'], [-6200.5, -1795.5, 'pine', 'pine']];
// [kind, colour] for a tree inside the garden, or null.
export function gardenTree(x, y, s) {
  if (x < -6226 || x > -6012 || y < -1948 || y > -1652) return null;
  for (const [a, b, k, t] of SEEN) if (Math.abs(a - x) < .6 && Math.abs(b - y) < .6) return [k, t];
  const h = Math.abs(Math.sin(x * 7.13 + y * 31.7) * 9631.7) %% 1;
  if (s < 1.15) return h < .3 ? ['maple', 'red'] : h < .48 ? ['maple', 'orange'] : h < .72 ? ['pine', 'pine'] : h < .88 ? ['maple', 'gold'] : ['willow', 'lime'];
  if (s < 2) return h < .28 ? ['pine', 'pine'] : h < .42 ? ['cone', 'pine'] : h < .62 ? ['maple', 'orange'] : h < .85 ? ['oak', 'gold'] : ['round', 'lime'];
  return h < .45 ? ['oak', 'gold'] : h < .75 ? ['oak', 'lime'] : h < .88 ? ['sycamore', 'green'] : ['pine', 'pine'];
}
''' % (j(shr),j(reeds),j(rocks),j([[round(x-O[0],1),round(y-O[1],1),r] for x,y,r in GRAVEL]))).encode('utf8'))
print(len(shr),'shrubs',len(reeds),'reeds',len(rocks),'rocks', 'paths',len(paths))
