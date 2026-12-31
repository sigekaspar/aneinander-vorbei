# Zusatzdaten für Linien, Orte und Regeln holen, nach holen.py: python3 -I tools/atlas/echtholen.py <Ordner> xmin ymin xmax ymax
import sys, pyarrow.fs as fs, pyarrow.dataset as ds, pyarrow.compute as pc, pyarrow.parquet as pq
from concurrent.futures import ThreadPoolExecutor
O, a, b, c, d = sys.argv[1], *map(float, sys.argv[2:6]); R = 'overturemaps-us-west-2/release/2026-12-16.0/'; S3 = fs.S3FileSystem(anonymous=True, region='us-west-2')
F = pc.field; HALT = ['bus_stop', 'platform', 'stop_position', 'railway_station', 'railway_halt', 'bus_station']
W = dict(halt=('base', 'infrastructure', ['names', 'class', 'geometry', 'source_tags', 'sources'], F('class').isin(HALT), 0), tempo=('transportation', 'segment', ['id', 'subtype', 'class', 'speed_limits', 'geometry'], F('subtype') == 'road', 0),
         hausname=('buildings', 'building', ['id', 'names', 'class', 'subtype', 'geometry'], F('names').is_valid(), 0), platz=('places', 'place', ['id', 'names', 'basic_category', 'confidence', 'geometry', 'sources', 'operating_status'], None, 0),
         gipfel=('base', 'land', ['names', 'class', 'elevation', 'geometry', 'source_tags'], F('class').isin(['peak', 'volcano']), .33))
def h(k):
    t, y, s, f, r = W[k]; g = (F('bbox', 'xmax') > a - r) & (F('bbox', 'xmin') < c + r) & (F('bbox', 'ymax') > b - r) & (F('bbox', 'ymin') < d + r)
    x = ds.dataset(f'{R}theme={t}/type={y}/', filesystem=S3, format='parquet').to_table(columns=s, filter=g if f is None else g & f); pq.write_table(x, f'{O}/{k}.parquet'); print(k, x.num_rows)
with ThreadPoolExecutor(3) as e: list(e.map(h, W))
