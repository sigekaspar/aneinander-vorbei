# Geodaten einer Region aus Overture Maps holen: python3 -I tools/atlas/holen.py <Ordner> xmin ymin xmax ymax (braucht pyarrow)
import sys,pyarrow.fs as fs,pyarrow.dataset as ds,pyarrow.compute as pc,pyarrow.parquet as pq,os,time
from concurrent.futures import ThreadPoolExecutor
O,a,b,c,d=sys.argv[1],*map(float,sys.argv[2:6]);os.makedirs(O,exist_ok=True)
S3=fs.S3FileSystem(anonymous=True,region='us-west-2');R='overturemaps-us-west-2/release/2026-12-16.0/'
W=dict(seg=('transportation','segment',['id','names','subtype','class','subclass','connectors','road_flags','rail_flags','access_restrictions','bbox','geometry']),
 water=('base','water',['names','subtype','class','bbox','geometry']),land=('base','land',['subtype','class','bbox','geometry']),nutz=('base','land_use',['subtype','class','names','bbox','geometry']),
 haus=('buildings','building',['id','bbox','geometry']),infra=('base','infrastructure',['names','subtype','class','bbox','geometry','source_tags']),orte=('divisions','division',['names','subtype','class','bbox','geometry']))
def h(k):
    t0=time.time();th,ty,cols=W[k];D=ds.dataset(R+f'theme={th}/type={ty}/',filesystem=S3,format='parquet')
    f=(pc.field('bbox','xmax')>a)&(pc.field('bbox','xmin')<c)&(pc.field('bbox','ymax')>b)&(pc.field('bbox','ymin')<d)
    t=D.to_table(columns=cols,filter=f);pq.write_table(t,f'{O}/{k}.parquet');print(k,t.num_rows,round(time.time()-t0),'s',flush=True)
with ThreadPoolExecutor(3) as e:list(e.map(h,W))
