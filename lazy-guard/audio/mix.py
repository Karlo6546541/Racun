# mix.py make k n        : calculate piece k, k+n ... of all effects, tunes and room tones (cached in audio/cache)
# mix.py mix out.wav [t0 t1] : put everything together. stems with STEMS=1
import sys,os,re,json,hashlib,time,ast,numpy as np,soundfile as sf
from scipy.signal import resample_poly,butter,sosfilt
from scipy.ndimage import minimum_filter1d,uniform_filter1d
H=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));sys.path.insert(0,H+'/audio')
import syn,fx,music,score
from syn import SR,N,st,nl,loud,kw,verb,fade
C=H+'/audio/cache/';os.makedirs(C,exist_ok=True);SH=json.load(open(H+'/data/shots.json'));W=json.load(open(H+'/data/words.json'));L={l['id']:l for l in W['L']};END=W['T'];SN={n:(a,d,s) for n,a,d,s in SH}
def tm(q):                                            # anchor -> seconds (same rules as film.js)
    p=q.split();a=p[0];o=float(p[1]) if len(p)>1 else 0
    if a=='END': return END+o
    if a[0]=='#': return SN[a[1:]][0]+o
    m=re.match(r'([a-n]\d+)(?:@(\d+)|(>))$',a);l=L[m[1]];return (l['w'][int(m[2])][1]-.05 if m[2] else l['e'])+o
def shot(t):
    b=SH[0]
    for s in SH:
        if s[1]<=t+.001: b=s
    return b
def h(s): return hashlib.md5(s.encode()).hexdigest()[:16]
NS={k:getattr(syn,k) for k in dir(syn)};NS.update({k:getattr(fx,k) for k in dir(fx)})
def seed(k): r=np.random.default_rng(int(k[:8],16));syn.R=r;fx.R=r;NS['R']=r;music.rg=np.random.default_rng(int(k[:8],16))
EV=[]
for l in score.EV.splitlines():
    if l.strip() and not l.startswith('# --'):
        p=[x.strip() for x in l.split('|')];t=tm(p[0]);EV.append(dict(t=t,e=p[1],g=float(p[2]),pan=float(p[3]) if len(p)>3 and p[3] else 0.0,room=p[4] if len(p)>4 else '',a=p[0]))
MU=[]
for a,b,th,o,g,stop in score.MU:
    t0=max(0,tm(a));t1=tm(b)
    if t1-t0>.3: MU.append(dict(t=t0,d=round(t1-t0,2),th=th,o=o,g=g,stop=stop))
    else: print('short cue',a,b,round(t1-t0,2))
GF=H+'/data/gain.json';GC=json.load(open(GF)) if os.path.exists(GF) else {}
for q in EV: q['g0']=q['g'];q['k']=q['a']+'|'+q['e'];q['g']+=min(GC.get(q['k'],0),6 if q['g']<-4 else 4 if q['g']<0 else 2)          # corrections of aud.py
AMB=sorted({a for a,_ in score.AM.values()}|{'crickets','birds'}-{'street','dayair'});AMB=[a for a in AMB if a not in ('street','dayair')]
def job():
    J=[('e',x) for x in dict.fromkeys(e['e'] for e in EV)]+[('m',json.dumps([m['th'],m['d'],m['o']])) for m in MU]+[('a',a) for a in AMB];return J
def path(k,x): return C+k+h(x)+'.npy'
def make(k,x):
    seed(h(x))
    if k=='e': return eval(x,NS)
    if k=='a': return getattr(fx,x)()
    th,d,o=json.loads(x);return music.TH[th](d,**o)
if __name__=='__main__' and sys.argv[1]=='make':
    k,n=int(sys.argv[2]),int(sys.argv[3]);t0=time.time();lim=float(sys.argv[4]) if len(sys.argv)>4 else 1e9;c=0
    for i,(q,x) in enumerate(job()):
        if i%n!=k or os.path.exists(path(q,x)): continue
        if time.time()-t0>lim: print('time',k);break
        t1=time.time()
        try: y=np.asarray(make(q,x),dtype='float32');assert np.isfinite(y).all() and abs(y).max()>1e-6,'silent';np.save(path(q,x)[:-4]+f'.{k}.tmp.npy',y);os.replace(path(q,x)[:-4]+f'.{k}.tmp.npy',path(q,x));c+=1;(time.time()-t1>4) and print('slow',q,x[:60],round(time.time()-t1,1),flush=True)
        except Exception as e: print('ERR',q,x[:110],repr(e)[:140],flush=True)
    print(k,'made',c,'in',round(time.time()-t0),'s');sys.exit()
ROOM=dict(hall=('hall',.10),front=('out',.12),police=('out',.12),island=('out',.10),van=('room',.16),kitchen=('room',.16),y73=('room',.16),cell=('room',.2),tower=('tower',.13),desk=('tower',.12),vault=('hall',.16),idea=('room',.07),space=('space',.2))
WET=dict(hall=.26,big=.34,room=.25,out=.30,space=.45,tower=.28)
def integ(x):                                         # integrated loudness (BS.1770)
    y=kw(x)**2;y=y.sum(1) if y.ndim>1 else y;c=np.concatenate([[0],np.cumsum(y,dtype='float64')]);b=N(.4);s=N(.1);i=np.arange(0,len(y)-b,s);e=(c[i+b]-c[i])/b;l=-.691+10*np.log10(e+1e-12);q=l>-70;r=-.691+10*np.log10(e[q].mean()+1e-12)-10;q=l>r;return -.691+10*np.log10(e[q].mean()+1e-12)
def pk(f,g,q,x): A=10**(g/40);w=2*np.pi*f/SR;al=np.sin(w)/(2*q);b=[1+al*A,-2*np.cos(w),1-al*A];a=[1+al/A,-2*np.cos(w),1-al/A];from scipy.signal import lfilter;return lfilter(np.array(b)/a[0],np.array(a)/a[0],x,axis=0)
def env(x,at,re,hop=48):                              # rms follower with attack and release, 1 ms steps
    n=len(x)//hop;r=np.sqrt((x[:n*hop].reshape(n,hop)**2).mean(1)+1e-14);r=np.sqrt(uniform_filter1d(r**2,9));o=np.empty(n);v=0.;ka=1-np.exp(-1/at);kr=1-np.exp(-1/re)
    for i in range(n): v+=(r[i]-v)*(ka if r[i]>v else kr);o[i]=v
    return o
def up(e,n,hop=48): return np.interp(np.arange(n),np.arange(len(e))*hop+hop/2,e)
def comp(x,thr=-22,ratio=2.6,at=4,re=90):
    m=x if x.ndim==1 else x.mean(1);e=20*np.log10(env(m,at,re)+1e-9);g=-np.maximum(0,e-thr)*(1-1/ratio);G=10**(up(g,len(m))/20);return x*(G if x.ndim==1 else G[:,None])
def tpk(x,c=1<<20,o=64):                                # true peak: 4x oversampled maximum for every sample
    p=np.zeros(len(x))
    for a in range(0,len(x),c):
        b=min(len(x),a+c);i=max(0,a-o);j=min(len(x),b+o);y=abs(resample_poly(x[i:j],4,1,axis=0)).max(1)[:(j-i)*4].reshape(-1,4).max(1);p[a:b]=y[a-i:a-i+b-a]
    return np.maximum(p,np.r_[p[1:],0])
def limit(x,thr):                                     # look-ahead limiter, slow part + fast part
    p=np.maximum(abs(x).max(1),tpk(x));w=N(.004);g=np.minimum(1,thr/np.maximum(p,1e-9));g=minimum_filter1d(g,2*w+1);hop=48;n=len(g)//hop+1;gg=np.pad(g,(0,n*hop-len(g)),constant_values=1).reshape(n,hop).min(1);o=np.empty(n);v=1.;k=1-np.exp(-1/70)
    for i in range(n): v=gg[i] if gg[i]<v else v+(gg[i]-v)*k;o[i]=v
    s=np.interp(np.arange(len(g)),np.arange(n)*hop+hop/2,np.minimum.reduce([o,np.roll(o,-1),np.roll(o,1)]));g=np.minimum(g,s);g=uniform_filter1d(g,w);return x*g[:,None]
def main():
    out=sys.argv[2];T0=float(sys.argv[3]) if len(sys.argv)>3 else 0.;T1=float(sys.argv[4]) if len(sys.argv)>4 else END;n=N(T1-T0);t00=time.time()
    vo,r=sf.read(H+'/audio/vo.wav');vo=vo[int(max(0,T0)*r):int(T1*r)];v=resample_poly(vo,2,1)[:n];v=np.pad(v,(0,n-len(v)))
    v=sosfilt(butter(2,75,'high',fs=SR,output='sos'),v);v=pk(260,-2.0,.9,v);v=pk(3300,2.2,.8,v);v=pk(9000,1.5,.7,v);v=comp(v);vl=integ(v);v*=10**((-14.6-vl)/20)
    e=env(v,12,60);act=np.convolve(e>10**(-38/20),np.ones(260),'full')[:len(e)]>0;d=np.empty(len(act));a=0.
    for i in range(len(act)): a+=((1. if act[i] else 0.)-a)*(1/45 if act[i] else 1/170);d[i]=a
    d=up(d,n).astype('float32');B={k:np.zeros((n,2),'float32') for k in ('fx','hero','mu','am')}
    def put(b,x,t,g=1.):
        i=N(t-T0);a=max(0,-i);j=min(len(x),n-i)
        if j>a: B[b][i+a:i+j]+=(x[a:j]*g).astype('float32')
    miss=0
    for q in EV:
        if q['t']>T1 or q['t']<T0-12: continue
        p=path('e',q['e'])
        if not os.path.exists(p): miss+=1;continue
        x=st(np.load(p).astype('float64'),q['pan']) ;x=nl(x,-20+q['g'],.98 if q['g']<8 else 1.6 if q['g']<15 else 2.6);sh=shot(max(0,q['t']+.02));k,w=(q['room'],WET[q['room']]) if q['room'] else ROOM.get(sh[3],('room',.08));x=verb(x,k,w,1.0);put('hero' if q['g']>=4 else 'fx',x,q['t'])
    for m in MU:
        if m['t']>T1 or m['t']+m['d']+2<T0: continue
        p=path('m',json.dumps([m['th'],m['d'],m['o']]))
        if not os.path.exists(p): miss+=1;continue
        x=np.load(p).astype('float64');D=N(m['d']);x=x*10**((-28+m['g']-loud(x[:D],min(3,m['d'])))/20);s=m['stop']
        if s=='cut': x=fade(x[:D],.004,.025)
        elif s=='tape': x=music.tapestop(x,max(.05,m['d']-.42),.42)
        elif s=='fade': x=fade(x[:D],.01,min(1.4,m['d']*.4))
        else: x=fade(x,.004,.6)
        put('mu',x,m['t'])
    lo={}
    for i,(nm,a,dd,s) in enumerate(SH):
        if a>T1 or a+dd<T0 or s not in score.AM: continue
        f,g=score.AM[s];f='crickets' if s=='front' and '#'+nm in score.NIGHTSET else 'birds' if f in ('street','dayair') else f;p=path('a',f)
        if not os.path.exists(p): miss+=1;continue
        if f not in lo: x=np.load(p).astype('float64');lo[f]=x*10**((-loud(x,3))/20)
        x=lo[f];k=N(a)%len(x);y=np.take(x,np.arange(k,k+N(dd+.05)),axis=0,mode='wrap')*10**(g/20);put('am',fade(y,.05,.05),a)
    if miss: print('missing pieces:',miss)
    B['mu']*=(10**(-5*d/20))[:,None];B['fx']*=(10**(-2.5*d/20))[:,None];B['am']*=(10**(-2*d/20))[:,None]
    V=np.stack([v,v],1).astype('float32');Y=V+B['fx']+B['hero']+B['mu']+B['am']
    g=10**((-14-integ(Y))/20);Z=Y*g
    for _ in range(3): Z=limit(Y*g,10**(-1.3/20));q=integ(Z);g*=10**((-14-q)/20)
    Z=limit(Y*g,10**(-1.3/20));f=N(.02);Z[:N(.004)]*=np.linspace(0,1,N(.004))[:,None]
    if T0==0 and T1==END: pass
    sf.write(out,Z,SR,subtype='PCM_16')
    if os.environ.get('STEMS'):
        for k,b in dict(B,vo=V).items(): sf.write(out[:-4]+f'_{k}.wav',b*g,SR,subtype='PCM_16')
    print('mixed',round(T1-T0,1),'s in',round(time.time()-t00),'s | loudness',round(integ(Z),2),'peak',round(20*np.log10(abs(Z).max()),2),'| alone: voice',round(integ(V*g),1),*[f'{k} {integ(b*g):.1f}' for k,b in B.items()])
if __name__=='__main__' and sys.argv[1]=='mix': main()
