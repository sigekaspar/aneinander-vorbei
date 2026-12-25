import numpy as np, math, io, json, base64, concurrent.futures as cf, urllib.request
from PIL import Image
Z=11
def wgs(E,N):  # km ab Bern (LV95 2600/1200) -> lat, lon (swisstopo-Naeherung)
    y=E*1e3/1e6; x=N*1e3/1e6
    lon=2.6779094+4.728982*y+0.791484*y*x+0.1306*y*x*x-0.0436*y**3
    lat=16.9023892+3.238272*x-0.270978*y*y-0.002528*x*x-0.0447*y*y*x-0.0140*x**3
    return lat*100/36, lon*100/36
def pix(lat,lon):
    n=2**Z*256; return (lon+180)/360*n, (1-np.arcsinh(np.tan(np.radians(lat)))/math.pi)/2*n
S=.5
E=np.arange(-6,46.01,S); N=np.arange(4,-78.01,-S)
EE,NN=np.meshgrid(E,N); lat,lon=wgs(EE,NN); X,Y=pix(lat,lon)
tx=range(int(X.min()//256),int(X.max()//256)+1); ty=range(int(Y.min()//256),int(Y.max()//256)+1)
def hol(t):
    f=f'dem/{Z}_{t[0]}_{t[1]}.png'
    try: d=open(f,'rb').read()
    except OSError:
        d=urllib.request.urlopen(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{t[0]}/{t[1]}.png',timeout=60).read(); open(f,'wb').write(d)
    a=np.asarray(Image.open(io.BytesIO(d)).convert('RGB')).astype(np.float32); return t,a[...,0]*256+a[...,1]+a[...,2]/256-32768
T=[(a,b) for a in tx for b in ty]
G=np.zeros((len(ty)*256,len(tx)*256),np.float32)
with cf.ThreadPoolExecutor(8) as p:
    for (a,b),h in p.map(hol,T): G[(b-ty[0])*256:(b-ty[0]+1)*256,(a-tx[0])*256:(a-tx[0]+1)*256]=h
# Mittel und Maximum ueber 500 m: Gipfel bleiben erhalten
from numpy.lib.stride_tricks import sliding_window_view
px=X-tx[0]*256; py=Y-ty[0]*256; H=np.zeros(EE.shape); 
for i in range(EE.shape[0]):
    for j in range(EE.shape[1]):
        a=G[max(0,int(py[i,j])-4):int(py[i,j])+5,max(0,int(px[i,j])-4):int(px[i,j])+5]; H[i,j]=a.mean()*.6+a.max()*.4 if a.max()>1500 else a.mean()
print(len(T),H.shape,H.min(),H.max())
for n,e,no in [('Bern',0,0),('Thunersee',20,-27),('Eiger-Nähe',44,-45),('Brig',42,-70),('Blüemlisalp',29,-48),('Niesen',17,-32.8),('Kandersteg',18,-51)]:
    print(n,round(H[int((4-no)/S),int((e+6)/S)]))
q=np.round(H/20).astype(np.uint8); json.dump(dict(E0=-6,N0=4,schritt=S,breite=q.shape[1],hoehe=q.shape[0],meter=20,daten=base64.b64encode(q.tobytes()).decode()),open('./hoehen.json','w'))
Image.fromarray(np.clip(H/4200*255,0,255).astype(np.uint8)).resize((q.shape[1]*5,q.shape[0]*5)).save('/tmp/dem.png')
