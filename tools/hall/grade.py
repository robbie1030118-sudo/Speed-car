# from the plain pictures to the finished one: shade in the corners, a little depth of field, glow of the lamps, colour. python3 grade.py <folder with the parts> <track id> [quality]
import os,sys,numpy as np;from PIL import Image;from scipy.ndimage import gaussian_filter as G,median_filter as M,zoom
B,name=sys.argv[1:3];Q=int(sys.argv[3]) if len(sys.argv)>3 else 82;B=B.rstrip('/')+'/';night=name=='bay'
parts=[[Image.open(f'{B}{j}{i}.png').convert('RGB') for i in(0,1)] for j in(0,1)];W,H=parts[0][0].size;c=Image.new('RGB',(2*W,2*H))
for j in(0,1):
    for i in(0,1):c.paste(parts[j][i],(i*W,j*H))
c=np.asarray(c.resize((W,H),Image.LANCZOS)).astype(np.float32)/255
e=np.asarray(Image.open(B+'z.png').convert('RGB')).astype(np.float64)/255;z=(2**((e[...,0]+e[...,1]/255+e[...,2]/65025)*13)-1).astype(np.float32)
TX,TT,TB=.72,.46,.16;S=W/(2*TX)
lin=np.where(c<.04045,c/12.92,((c+.055)/1.055)**2.4)
# ---- shade in corners and under things, from the depth, at half the size
d=z[::2,::2];h,w=d.shape;s=S/2;qx=((np.arange(w)+.5)/w*2*TX-TX)[None,:];qy=(TT-(np.arange(h)+.5)/h*(TT+TB))[:,None]
P=np.stack([qx*d,qy*d,-d],-1)
def diff(a,ax):
    f=np.roll(a,-1,ax)-a;b=a-np.roll(a,1,ax);return np.where((np.abs(f[...,2:])<np.abs(b[...,2:])),f,b)
N=np.cross(diff(P,0),diff(P,1));N/=np.linalg.norm(N,axis=-1,keepdims=True)+1e-9;N*=np.sign((N*-P).sum(-1,keepdims=True))
iy,ix=np.mgrid[0:h,0:w];rng=np.random.default_rng(4);rot=rng.random((h,w)).astype(np.float32)*6.283
def shade(R,k,many=36,most=150):
    px=np.minimum(R/d*s,most);o=np.zeros((h,w),np.float32)
    for i in range(many):
        r=np.sqrt((i+.5)/many);a=i*2.39996+rot;y=np.clip((iy+np.sin(a)*r*px).astype(np.int32),0,h-1);x=np.clip((ix+np.cos(a)*r*px).astype(np.int32),0,w-1)
        v=P[y,x]-P;vv=(v*v).sum(-1);o+=np.maximum(0,(v*N).sum(-1)-.0012*d-.01)/(vv+.02*R*R)*(vv<4*R*R)
    return np.clip(1-k*R*o/many,0,1)
a=np.minimum(shade(1.3,1.1),1)*(.35+.65*shade(5,.9));a[d>900]=1;a=M(a,5);a=G(a,.8)
ao=zoom(a,2,order=1)[:H,:W];ao=np.pad(ao,((0,H-ao.shape[0]),(0,W-ao.shape[1])),'edge')
Y=(lin*[.2126,.7152,.0722]).sum(-1);lamp=np.clip((Y-.62)/.25,0,1)*(1 if night else 0)
tint=np.array([.10,.13,.20] if night else [.06,.09,.16]);f=(ao*(1-lamp)+lamp)[...,None];lin=lin*(f+(1-f)*tint*.6)
# ---- depth of field: sharp at the car, softer further away
far=np.clip(1-9/z,0,1)[...,None];m=1.05 if night else .85;b1=np.stack([G(lin[...,i],m*.45) for i in range(3)],-1);b2=np.stack([G(lin[...,i],m) for i in range(3)],-1)
t=far*2;lin=np.where(t<1,lin*(1-t)+b1*t,b1*(2-t)+b2*(t-1))
# ---- glow
Y=(lin*[.2126,.7152,.0722]).sum(-1,keepdims=True);br=lin*np.clip((Y-(.5 if night else .8))/.4,0,1)
g=sum(k*np.stack([G(br[...,i],q) for i in range(3)],-1) for q,k in((5,.30),(18,.30),(60,.34),(150,.25)));lin=lin+g*(.95 if night else .26)
# ---- colour
lin=np.maximum(lin,0);o=np.where(lin<.0031308,lin*12.92,1.055*lin**(1/2.4)-.055)
o=np.where(o>.8,.8+.2*np.tanh((o-.8)/.2),o) # lamps run out softly
L=(o*[.299,.587,.114]).sum(-1,keepdims=True);o=L+(o-L)*(1.12 if night else 1.06);x=np.clip(o,0,1);o=x+(x*x*(3-2*x)-x)*(.35 if night else .22)
o=np.clip(o+(rng.random(o.shape)-.5)/255*1.2,0,1)
Image.fromarray((o*255+.5).astype(np.uint8)).save(os.path.dirname(os.path.abspath(__file__))+f'/../../img/hall-{name}.webp',quality=Q,method=6)
# the road in front of the car, as the picture has it at the distance where the live road takes over
r=o[int((TT+.10)*S):int((TT+.14)*S),W//2-200:W//2+200].reshape(-1,3);print(name,'road','#%02x%02x%02x'%tuple(int(v*255) for v in np.median(r,0)))
