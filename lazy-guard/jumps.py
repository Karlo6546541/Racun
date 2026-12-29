# jumps.py <dir> <prefix>: finds frames that jump inside a shot (pops, teleports, blank pictures) by comparing neighbours
import sys,os,numpy as np
from PIL import Image
from concurrent.futures import ProcessPoolExecutor as P
D,p=sys.argv[1],sys.argv[2];S=[l.split() for l in open('test/shots.txt') if l.strip()];FR=24;N=14170
def ld(i):
    f=f'{D}/{p}_{i:05d}.jpg'
    return np.asarray(Image.open(f).convert('RGB').resize((160,90),1),np.float32) if os.path.exists(f) else None
def seg(k):
    a,b=k;o=[];q=ld(a-1) if a else None
    for i in range(a,b):
        x=ld(i)
        if x is None: o.append((i,-1,0));q=None;continue
        d=0 if q is None else np.abs(x-q);m=0 if q is None else float(d.mean());big=0 if q is None else float((d.max(2)>60).mean());o.append((i,m,big));q=x
    return o
if __name__=='__main__':
    K=[(a,min(N,a+500)) for a in range(0,N,500)]
    with P(4) as e: R=[r for s in e.map(seg,K) for r in s]
    M={i:(m,b) for i,m,b in R};miss=[i for i in M if M[i][0]<0];print('missing',len(miss),miss[:5]);out=[]
    for s in S:
        n,t,d=s[1],float(s[2]),float(s[3]);a,b=int(np.ceil(t*FR-1e-6))+1,min(N,int(np.ceil((t+d)*FR-1e-6)));v=np.array([M[i][0] for i in range(a,b) if i in M])
        if len(v)<5: continue
        for j in range(1,len(v)-1):
            nb=np.concatenate([v[max(0,j-4):j],v[j+1:j+5]]);md=np.median(nb)
            if v[j]>4.0*md+1.6: out.append((round(v[j]/(md+.3),1),n,a+j,round((a+j)/FR-t,2),round(float(v[j]),1),round(float(md),1)))
    out.sort(reverse=True);print(len(out),'jumps');[print(*o) for o in out[:70]]
