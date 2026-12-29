# aud.py [t0 t1]: is every effect audible, and does none cover the narrator? compares each effect with everything else in third-octave bands
import sys,os;A=sys.argv[1:];sys.argv=['x'];sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np,soundfile as sf,mix
from mix import *
T0,T1=(float(A[0]),float(A[1])) if len(A)>1 else (0,END)
B=[100*2**(i/3) for i in range(0,23)]                 # 100 Hz .. 16 kHz
def bands(x):                                         # power in third octaves
    X=abs(np.fft.rfft(x*np.hanning(len(x))))**2/len(x);f=np.fft.rfftfreq(len(x),1/SR);return np.array([X[(f>=b/2**(1/6))&(f<b*2**(1/6))].sum() for b in B])+1e-9
D=os.environ['ST'];st_={k:sf.read(f'{D}_{k}.wav',dtype='float32')[0].mean(1) for k in ('fx','hero','mu','am','vo')};G=float(os.environ.get('GAIN','0'));r=[];QQ=[]
for q in EV:
    if not (T0<=q['t']<=T1): continue
    x=nl(st(np.load(path('e',q['e'])).astype('float64'),q['pan']),-20+q['g'],.98 if q['g']<8 else 1.6 if q['g']<15 else 2.6).mean(1);e=np.convolve(kw(x)**2,np.ones(N(.12))/N(.12),'same');c=int(e[:N(4)].argmax());a=max(0,c-N(.09));b=min(len(x),c+N(.09))
    if b-a<N(.06): b=min(len(x),a+N(.06))
    i=N(q['t']-T0)+a;n=b-a
    if i<0 or i+n>len(st_['vo']): continue
    bus='hero' if q['g']>=4 else 'fx';ev_=x[a:b]*10**(G/20);tot=sum(v[i:i+n] for v in st_.values());mine=st_[bus][i:i+n];k=(mine*ev_).sum()/((ev_**2).sum()+1e-12);k=np.clip(k,.2,2.5);y=ev_*k;rest=tot-y;E=bands(y);O=bands(rest);vw=[bands(st_['vo'][max(0,i+o):max(0,i+o)+n]) for o in (-N(.14),-N(.07),0,N(.07),N(.14)) if max(0,i+o)+n<=len(st_['vo'])];V=max(vw,key=lambda z:z[7:17].sum());s=10*np.log10(E/O);w=E>E.max()*.02;aud=s[w].max();sp=slice(7,17);cov=10*np.log10(E[sp].sum()/V[sp].sum());talk=10*np.log10((st_['vo'][i:i+n]**2).mean()+1e-9);r.append((q['a'],q['t'],q['e'][:52],q['g'],aud,cov if talk>-32 else -99,10*np.log10((y**2).mean()+1e-12)));QQ.append(q)

FIX=os.environ.get('FIX')
if FIX:                                               # write corrections: quiet ones up, those over the narrator down
    ch=0
    for (a,t,e,g,au,co,l),q in zip(r,QQ):
        g0=q['g0'];tgt=4.0 if g0>=-9 else 1.0 if g0>=-13 else -3.0;d=0.
        if au<tgt: d=min(tgt-au,7.0)
        lim=3.0 if g0>=4 else 0.0 if g0>=0 else -2.0
        if co>-90: d=min(d,lim-co) if co+d>lim else d
        c=GC.get(q['k'],0)+.9*d;c=float(np.clip(c,-12,12))
        if abs(c-GC.get(q['k'],0))>.3: GC[q['k']]=round(c,1);ch+=1
    json.dump(GC,open(GF,'w'),indent=0);print('corrected',ch)
print('--- hard to hear');[print(f"{a:16s}{t:7.2f} {e:52s} g{g:+.0f} audible {au:+.1f} level {l:.0f}") for a,t,e,g,au,co,l in r if au<1]
print('--- over the narrator');[print(f"{a:16s}{t:7.2f} {e:52s} g{g:+.0f} covers {co:+.1f} level {l:.0f}") for a,t,e,g,au,co,l in r if co>-1.5]
print(len(r),'effects; median audibility',round(float(np.median([x[4] for x in r])),1))
