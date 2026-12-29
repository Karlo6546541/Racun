# fx.py: finished effects = own synthesis (syn.py) + free samples (sf.py) + shouts (vox.py)
import os,numpy as np,soundfile as sf
from scipy.signal import resample_poly
from syn import *
import syn as s, sf as F
VX=os.path.join(os.path.dirname(os.path.abspath(__file__)),'vox');_V={}
def vox(n,sp=1.0):
    if n not in _V: x,r=sf.read(f'{VX}/{n}.wav');_V[n]=resample_poly(x,2,1)
    x=_V[n]; return speed(x,sp) if sp!=1 else x
def shard(): f=R.uniform(2600,9500);k=10;fr=f*R.uniform(.6,2.0,k);d=.22;return modal(d,fr,R.uniform(.006,.040,k),R.uniform(.2,1,k),.0002)+.8*hp(white(d),4000)*ex(d,.004,.0002)
def smash(d=1.6,n=170,big=1.0):
    y=np.zeros((N(d+.4),2));y=add(y,st(hp(white(.4),1500)*ex(.4,.035,.0004)+.5*bp(white(.4),300,1500)*ex(.4,.05,.0004)),0,3.0*big)
    for i in range(n): a=min(d,.004+R.exponential(d*.20));y=add(y,st(shard(),R.uniform(-.8,.8)),a,R.uniform(.15,1.0)*np.exp(-a/d*1.2))
    return y
def gasp(d=.42,k=0): t=T(d);u=t/d;b=tvf(white(d),(700+80*k,1100+140*k),.35)+.6*tvf(white(d),(1500+100*k,1900+150*k),.25)+.35*tvf(white(d),(2900,3300),.3);v=harm(gl(d,(0,170+22*k),(d,250+45*k)),[1,.6,.4,.3,.2,.1]);return (b/b.std()+.5*tvf(v,(700,1000),.6))*np.sin(np.pi*u**1.6)**1.2
def sneeze():
    d=.75;t=T(d);a=vox('achoo2',.92);c=np.zeros(N(d));fr=(bp(white(d),1800,9000)*1.0+.6*bp(white(d),700,2200))*ev(d,(0,0),(.006,1),(.10,.75),(.20,.12),(d,0))
    f=gl(d,(0,330),(.10,400),(.35,230),(d,150))*(1+.03*lp(white(d),40)*6);g=harm(f,[1,.9,.75,.6,.5,.4,.33,.27,.22,.18,.15,.12]);v=(tvf(g,(520,380,330),.40)+.7*tvf(g,(1300,900,800),.35)+.25*tvf(g,(2500,2300,2200),.3))*ev(d,(0,0),(.05,.3),(.11,1),(.30,.8),(.55,.15),(d,0));return sat(1.3*fr+2.0*v/(v.std()*3+1e-9)*1.2+.5*bp(white(d),400,3000)*ev(d,(0,0),(.05,.5),(.25,.6),(.5,0),(d,0)),1.6)
def crowd(names,spread=.12,sp=(.94,1.10),reps=1):
    y=np.zeros((N(.1),2))
    for r in range(reps):
        for n in names: y=add(y,st(vox(n,float(R.uniform(*sp))),R.uniform(-.8,.8)),float(R.uniform(0,spread)),R.uniform(.6,1))
    return y
def walla(d=4.0,n=14):
    y=np.zeros((N(d),2))
    for i in range(n):
        x=vox(f'talk{i%10}',float(R.uniform(.9,1.16)));x=np.concatenate([x,np.zeros(N(.3)),x]);a=int(R.integers(0,max(1,len(x)-N(d)))) if len(x)>N(d) else 0;x=x[a:a+N(d)];y=add(y,st(fade(x,.05,.05),R.uniform(-.9,.9)),float(R.uniform(0,max(.01,d-len(x)/SR))),R.uniform(.5,1))
    return y[:N(d)]
def creakdoor(k=60): return F.gs(2,124,k,1.6)
def footsteps(n=6,g=.2,k=60): x=F.gs(5,126,k,.3);x=x[:N(.35)];return mix(*[(x,i*g*R.uniform(.94,1.06),R.uniform(.7,1)) for i in range(n)])

# ---------- sounds whose numbers were tuned until a listening model named them (opt.json) ----------
import json
OP=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'opt.json')))
def tract(p,seg):
    tt=np.cumsum([0]+[x[0] for x in seg]);d=float(tt[-1]);t=T(d);I=lambda k:np.interp(t,tt,[seg[0][k]]+[x[k] for x in seg]);an=I(1);av=I(2);A=[I(3),I(4),I(5)];f0=np.interp(t,tt,[p['f0']]+[p['f0']*x[6] for x in seg])
    nz=white(d);g=harm(f0*(1+.03*lp(white(d),50)*6),[1,.8,.62,.5,.4,.33,.27,.22,.18,.15,.12,.1,.08,.07]);e=an*nz*.9+av*g/(g.std()+1e-9);q=lambda c:(lambda x:np.interp(x,t,c))
    return tvf(e,q(A[0]),p['b1'],512)+p['g2']*tvf(e,q(A[1]),p['b2'],512)+p['g3']*tvf(e,q(A[2]),p['b3'],512)+p['air']*hp(an*nz,3500)
def achoo(p=None):                                    # -> (sound, second of the burst)
    p=p or OP['sneeze'];S=[]
    for i in range(p['g']): S+=[(.03,0,0,650,1200,2600,1.0),(p['il'],p['in'],p['iv'],700+60*i,1300+110*i,2700,1.15+.12*i),(.05,p['in']*.3,0,700,1300,2700,1.2+.12*i),(p['ig'],0,0,700,1300,2700,1.0)]
    on=sum(x[0] for x in S)+p['on'];S+=[(p['on'],0,0,p['a1'],p['a2'],p['a3'],1.1),(.006,p['n1'],0,p['a1'],p['a2'],p['a3'],1.2),(p['t1'],p['n1']*.8,p['v0'],p['a1'],p['a2'],p['a3'],1.3),(p['t2'],p['n1']*.35,p['v1'],p['c1'],p['c2'],p['c3'],1.0),(p['t3'],p['n1']*.12,p['v1']*.6,p['c1'],p['c2']*.8,p['c3'],.75),(p['t4'],0,0,p['c1'],p['c2']*.8,p['c3'],.6)]
    return sat(tract(p,S),p['k']),on
def sneezeB(): x,on=achoo();return x[N(max(0,on-.004)):]
def inhale(): x,on=achoo();return x[:N(on)]
def snoreB(k=0,ex=1.0):
    p=OP['snore'];d=p['d']*(1+.05*(k%3))
    u=T(d)/d;r=gl(d,(0,p['r']*.8),(d*.6,p['r']*1.15),(d,p['r']*.9));z=train(r,p['j'])*np.sin(np.pi*u**p['sk'])**1.1;y=res(z,[p['f1'],p['f2'],p['f3'],p['f4'],2600],[p['d1'],p['d1']*.7,p['d1']*.45,p['d1']*.3,p['d1']*.2],[1,p['a2'],p['a3'],p['a4'],.15])[:N(d)];n=tvf(white(d),(p['n']*.7,p['n'],p['n']*.8),.7)*(.35+.65*np.abs(np.sin(np.pi*np.cumsum(r)/SR))**2)*np.sin(np.pi*u**1.2)**1.5;a=y/y.std()+p['nb']*n/n.std();e=exhale(d*.9,p['w']+40*(k%3));return mix((a,0),(e/e.std()*.16*ex,d+.12))
def saws(d=1.4,far=0):
    p=OP['saw'];y=np.zeros(1);a=0;i=0
    while a<d-.08: L=p['s']*(1 if i%2==0 else .85);u=T(L)/L;th=np.sin(np.pi*u);pp=(np.sin(ph(p['t0']+p['t1']*th))+1)/2;z=(bp(white(L),p['l'],p['h'])*(1-p['m']+p['m']*pp**p['q'])+p['w']*bp(white(L),200,900)*pp+p['r']*res(train(p['t0']+p['t1']*th,.2),[p['x'],p['x']*2.3,p['x']*3.9],[.004,.003,.002])[:N(L)])*th**.7;y=add(y,z,a,1 if i%2==0 else .75);a+=p['s'];i+=1
    return lp(y,2600) if far else y
def meowB(k=0,d=None):
    p=dict(OP['meow']);d=d or p['d']*(1-.10*(k%3));t=T(d);q=1+.09*((k%4)-1);f=gl(d,(0,p['f0']*q),(d*p['pk'],p['f0']*p['up']*q),(d*.7,p['f0']*p['up']*.92*q),(d,p['f0']*p['dn']*q))*(1+p['vb']*np.sin(PI2*p['vr']*t));g=harm(f,[1,.9,.85,.75,.65,.55,.45,.4,.35,.3,.25,.2,.17,.14]);y=tvf(g,(p['a0'],p['a1'],p['a1']*.9,p['a0']),p['w1'])+p['g2']*tvf(g,(p['b0'],p['b1'],p['b1']*.85,p['b0']*.7),p['w2'])+p['g3']*tvf(g,(3200,3500,3200),.25);n=tvf(white(d),(p['b0'],p['b1'],p['b1']*.85,p['b0']*.7),.5);return (y/y.std()+p['br']*n/n.std())*ev(d,(0,0),(.06,.8),(d*.5,1),(d*.85,.5),(d,0))

# ---------- small jokes ----------
MN=lambda notes,prog,bank=0,font=None,tail=1.0:F.play(notes,font or F.MS,prog,bank,tail)
def buzz(d=.38,f=146): return lp(harm(np.full(N(d),float(f)),[1,.9,.8,.7,.6,.5,.45,.4,.35,.3])+harm(np.full(N(d),f*1.06),[1,.8,.7,.6,.5,.4]),3200)*ev(d,(0,0),(.006,1),(d-.02,1),(d,0))
def snip(): return mix((bp(white(.05),2500,9000)*ex(.05,.010,.004),0),(metal(3100,.25,6,.12),.03,.35),(click(2300,.03),.05,1.0))
def scribble(d=1.0,n=None):
    n=n or int(d*7);y=np.zeros(N(d))
    for i in range(n): L=d/n*.86;th=np.sin(np.pi*T(L)/L);y=add(y,(bp(white(L),2200,7800)+.5*bp(white(L),600,1500))*th**.6*R.uniform(.6,1),i*d/n)
    return y[:N(d)]
def tada(): return mix((MN([(0,.12,67,.8),(0,.12,72,.8),(0,.12,76,.8)],61),0),(MN([(0,.9,67,.9),(0,.9,72,.9),(0,.9,79,.9)],61),.17))
def royal(): return MN([(0,.10,67,.9),(.13,.10,67,.8),(.26,.42,72,1.0),(.26,.42,76,.8)],56)
def dun(k=36): return mix((MN([(0,.9,k,.95),(0,.9,k+12,.8)],48,0,None,.8),0),(MN([(0,.9,k,.9)],47),0,.8))
def choir(d=2.2,c=(60,64,67,72,76)): return MN([(0,d,k,.75) for k in c],52,0,None,1.4)
def harp(up=1,k0=60,n=16,dt=.035):
    Sx=[0,2,4,5,7,9,11];K=[k0+12*(i//7)+Sx[i%7] for i in range(n)];K=K if up else K[::-1];return MN([(i*dt,.9,k,.45+.4*i/n) for i,k in enumerate(K)],46,0,None,1.6)
def shine(): return mix((MN([(i*.055,.6,k,.7) for i,k in enumerate((84,88,91,96,100))],8),0),(F.gs(5,124,72,.8)[:N(1.3)]*.5,.05,.3))
def horn(f=392,d=.22): return lp(harm(np.full(N(d),float(f)),[1,.8,.7,.6,.45,.3,.2])+harm(np.full(N(d),f*1.26),[1,.8,.6,.5,.3]),3600)*ev(d,(0,0),(.01,1),(d-.03,1),(d,0))
def servo(d=.7): t=T(d);return lp(harm(gl(d,(0,210),(.1,330),(d-.12,330),(d,190)),[1,.5,.6,.3,.4,.2]),4200)*ev(d,(0,0),(.04,1),(d-.06,1),(d,0))+.2*bp(white(d),1800,4200)
def kettle(d=1.4): f=gl(d,(0,900),(.5,2300),(d,2650));return (np.sin(ph(f))+.5*np.sin(ph(f*1.5))+.5*tvf(white(d),lambda q:np.interp(q,T(d),f),.35))*ev(d,(0,0),(.3,.5),(d*.7,1),(d,0))
def flash(): return mix((click(3300,.03),0,1),(click(1900,.03),.045,.9),(hp(white(.18),3000)*ex(.18,.03,.004),.02,.35),(np.sin(ph(gl(.9,(0,5200),(.9,9800))))*ex(.9,.25,.05),.12,.05))
def spindown(d=1.6): 
    y=np.zeros(N(d+.4));a=0;g=.13
    while a<d: y=add(y,metal(840,.35,7,.35),a,.35+.65*(a/d));a+=g;g*=.90 if g>.022 else 1
    return y
def wahwah(): 
    y=np.zeros((1,2))
    for i,(k,l) in enumerate(((58,.30),(57,.30),(56,.30),(55,.95))): x=MN([(0,l,k,.85),(0,l,k-12,.4)],57,0,None,.25);t=np.arange(len(x))/SR;y=add(y,x*(1+.25*np.sin(PI2*5.5*t)*(l>.5))[:,None],i*.36)
    return y
def splat(): return mix((thud(90,.3,1.0),0,1.0),(tvf(white(.22),(1800,700,400),.7)*ex(.22,.05),0,1.2),(bubble(),.05,.5))
def pings(n=16,d=1.4): return mix(*[(st(notif(int(R.integers(4))),R.uniform(-.9,.9)),float(a),R.uniform(.3,1)) for a in np.sort(R.uniform(0,d,n))])
def cuffs(): return mix((ratchet(7,.20),0,1),(click(1500,.04),.23,1.6),(metal(1500,.3,6,.15),.235,.35))
def bang(k=0): return mix((F.gs(3,127,50,1.2)[:N(1.8)],0),(boom(44,1.4)*.5,0,.6))
def pile(n=9,d=.9): return mix(*[(st(mix((body(i),0),(vox(f'oof{i%8}',float(R.uniform(.95,1.25))),.03,.8)),R.uniform(-.7,.7)),float(a),R.uniform(.5,1)) for i,a in enumerate(np.sort(R.uniform(0,d,n)))])
def bigcrash():
    y=np.zeros((N(4.6),2))
    for x,a,g in ((st(boom(36,2.2)),0,1.5),(F.gs(4,125,55,2.5),0,1.1),(F.gs(3,127,45,2.0),0,1.2),(st(slam(1.4)),0,1.2),(smash(2.2,420,1.2),.01,.55),(st(metal(230,2.2,9,1.4)),.0,.5),(st(metal(610,1.6,9,1.0)),.05,.35),(pile(16,.8),.03,.9),(st(chain(26,1.6)),.1,.25)): x=x/max(1e-9,abs(x).max());y=add(y,x,a,g)
    return sat(y/abs(y).max()*1.6,1.7)
def whack(): return F.gs(3,126,60,.6)[:N(.7)]
def dslam(): return mix((F.gs(3,124,55,1.0)[:N(1.4)],0),(st(slam()),0,.35*.2))
def dcreak(d=1.0,k=62): x=F.gs(2,124,k,d);return fade(x[:N(d+.15)],.02,.2)
def motor(d=2.0,k=60): return fade(F.gs(1,125,k,d+.5)[:N(d)],.05,.35)
def carpass(k=60): return F.gs(3,125,k,2.0)
def skid(k=60): return F.gs(2,125,k,1.0)[:N(1.3)]
def police(d=2.0,k=60): return fade(F.gs(5,125,k,d+.3)[:N(d)],.05,.35)
def phonering(d=1.1): return fade(F.play([(0,d+.3,60,.9)],F.GM,124)[:N(d)],.005,.05)
def claphands(d=2.0): return fade(F.play([(0,d+.5,60,.95)],F.GM,126,0,1.0)[:N(d+.6)],.12,.6)
def cheer(d=2.0): return mix((claphands(d),0,1.6),(crowd([f'yay{i}' for i in range(8)],.35,reps=2),.05,.10),(crowd([f'yeah{i}' for i in range(8)],.9,reps=2),.2,.07),(applause(d,int(60*d)),.05,.6))
def gallop(d=1.4): return fade(F.gs(2,123,60,d+.4)[:N(d)],.02,.2)
def gust(d=1.6,k=60): return fade(F.gs(3,122,k,d+.4)[:N(d)],.25,.5)
def surf(d=6.0): return fade(F.play([(0,d,60,.9)],F.GM,122,0,1.0)[:N(d+.6)],.4,.6)
def scare(d=1.0,k=60): return fade(F.gs(2,126,k,d)[:N(d)],.01,.2)
def laugh(d=1.6,k=52): return fade(F.gs(1,126,k,d+.4)[:N(d)],.01,.2)
def heartb(d=1.6): return fade(F.gs(4,126,60,d+.3)[:N(d)],.01,.1)
def scratch(): return F.smp('vinyl_scratch')
def rewind(d=.7,r=1.0): return fade(F.smp('vinyl_rewind',r)[:N(d)],.005,.05)
def cine(): return F.smp('misc_cineboom')
def dwoosh(r=1.0): return F.smp('ambi_dark_woosh',r)
def fwoosh(r=1.0): return F.smp('perc_swash',r)
def fsnap(r=1.0): return F.smp('perc_snap',r)
def drumroll(d=1.5): return fade(F.smp('drum_roll')[:N(d)],.05,.02)
def cymb(): return F.play([(0,1.5,49,.8)],F.GM,0,128,1.5,.5,True)
def churchb(k=60): return F.play([(0,2.0,k,.9)],F.GM,14,8,2.0)
def talkgroup(n=6,d=1.5): return walla(d,n)
_SZ=sf.read(os.path.join(os.path.dirname(os.path.abspath(__file__)),'sneeze.flac'))[0]
def sneezeA(k=0):                                     # 0 = ah, ah ... 1 = CHOO (burst + a real voice)
    i=N(1.829)
    if k==0: return fade(_SZ[:i],.01,.01)
    b=fade(_SZ[i:],.0005,.03);v=vox('choo1',.8);v=v[np.where(abs(v)>.12*abs(v).max())[0][0]:];return sat(mix((b/abs(b).max(),0),(v/abs(v).max(),0,.5)),1.4)
def crowdno(): return crowd([f'no{i}' for i in range(10)],.28)
def clapB(k=0):                                       # one clap of two hands (tuned: heard as "Clapping")
    p=OP['clap'];d=.22;y=np.zeros(N(d));n=int(p['n']);q=1+.05*((k%3)-1)
    for i in range(n): L=.16;l=i==n-1;z=(tvf(white(L),(p['f1']*q,p['f1']*p['dr']*q),p['bw'],256)*p['a1']+tvf(white(L),(p['f2']*q,p['f2']*p['dr']*q),p['bw']*.8,256)*p['a2']+hp(white(L),3500)*p['a3'])*ex(L,p['tl'] if l else p['ts'],.0003);y=add(y,z,i*p['g']*(1+.15*((k+i)%3-1)),1 if l else p['pre'])
    return hp(y,p['hp'])[:N(d+.05)]
def lasers(d=3.0,off=0):
    t=T(d);f=gl(d,(0,220),(d,40)) if off else np.full(N(d),220.);y=lp(harm(f,[1,.55,.5,.35,.3,.22,.2,.15,.12]),3200)*(.72+.28*np.sin(PI2*7*t))+.16*np.sin(ph(f*14+60*np.sin(PI2*3.1*t)))*(.5+.5*np.sin(PI2*11*t));return fade(y,.03,.08)
def vanfan(d=1.4): return fade(bp(pink(d),160,900)+.30*harm(np.full(N(d),118.),[1,.5,.6,.3]),.15,.25)
def crickN(n=4,g=.46): return mix(*[(st(crick(),(-1)**i*.5),i*g*float(R.uniform(.9,1.1)),R.uniform(.6,1)) for i in range(n)])
def clothes(): return mix((rustle(.45,9),0),(whoosh(.3,900,2600,1200),.05,.6),(rustle(.35,6),.35,.8))
def gallopcrowd(d=2.0): return mix((gallop(d),0),(st(patter(int(38*d),d)),0,.5),(st(boom(40,1.2)),0,.4))

# ---------- room tones, 24 s loops ----------
def _loop(x,f=1.5): n=N(f);u=np.linspace(0,1,n)[:,None];y=x[:-n].copy();y[:n]=y[:n]*np.sqrt(u)+x[-n:]*np.sqrt(1-u);return y
def _pk2(d): return np.stack([pink(d),pink(d)],1)
AL=25.5
def _spr(y,f,n,g=(.3,1),pan=.9):                      # strew small sounds over the loop
    for a in np.sort(R.uniform(0,AL-2,n)): y=add(y,st(f(),float(R.uniform(-pan,pan))),float(a),float(R.uniform(*g)))
    return y[:N(AL)]
def hallair(): y=lp(_pk2(AL),420)*.9+.12*bp(_pk2(AL),900,3000);y+=.18*np.sin(PI2*50*T(AL))[:,None]+.10*np.sin(PI2*100*T(AL))[:,None];return _loop(_spr(y,lambda:mix(*[(bubble(),float(a),.8) for a in np.sort(R.uniform(0,.5,int(R.integers(2,6))))])*.55,13))
def crickets():
    y=lp(_pk2(AL),500)*.5+.10*bp(_pk2(AL),1200,5000)
    for p,g,q in ((-.7,.55,.62),(.6,.40,.71),(.1,.22,.55)):
        a=float(R.uniform(0,.5));c=crick()*float(R.uniform(.9,1.1))
        while a<AL-.5: y=add(y,st(c,p),a,g*float(R.uniform(.7,1)));a+=q*float(R.uniform(.92,1.08))*(1 if R.random()>.12 else 2.6)
    return _loop(y[:N(AL)])
def birds(): return _loop(_spr(lp(_pk2(AL),600)*.7+.10*bp(_pk2(AL),1200,4000),lambda:birdy()*.5,17,(.15,.9)))
def officeair(): return _loop(bp(_pk2(AL),120,1500)+.10*np.sin(PI2*100*T(AL))[:,None])
def vanair(): return _loop(_spr(bp(_pk2(AL),150,1100)+.25*harm(np.full(N(AL),119.),[1,.5,.5,.3])[:,None]*.5,lambda:beep(float(R.choice([660,880,1175,1480])),.05)*.25,40,(.2,.7)))
def kitchenair(): t=T(AL);return _loop(lp(_pk2(AL),350)*.5+(.35*np.sin(PI2*50*t)+.30*np.sin(PI2*100*t)+.12*np.sin(PI2*150*t))[:,None])
def beach():
    a=surf(AL+.2)[:N(AL)];a=a/max(1e-9,a.std());return _loop(a+.10*lp(_pk2(AL),800))
def spaceair(): return _loop(lp(_pk2(AL),180)+.12*bp(_pk2(AL),300,900))
def labair(): return _loop(_spr(bp(_pk2(AL),100,900)*.7+.25*harm(np.full(N(AL),60.),[1,.6,.4,.5,.2])[:,None]*.6,lambda:mix(*[(click(2100,.02),i*.05,.6) for i in range(int(R.integers(2,7)))])*.5,20,(.2,.7)))
