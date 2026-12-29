# short_mix.py <list.json> <out.wav>: sound of the looping Short. the effects of the film move with their shots; everything runs around the end into the beginning
import sys,os,re,json,time,numpy as np,soundfile as sf
from multiprocessing import Pool
H=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));sys.path.insert(0,H+'/audio')
import mix as M,score,music
from mix import SR,N,st,nl,loud,verb,fade,resample_poly,sosfilt,butter
W=json.load(open(H+'/data/short/words.json'));L={l['id']:l for l in W['L']};END=W['T'];n=int(round(END*SR));SH=json.load(open(sys.argv[1]));T0={s[0]:s for s in SH}
def tm(a,o=0.):
    if a[0]=='#': return T0[a[1:]][2]+o
    m=re.match(r'([a-z]\d+)(?:@(\d+)|(>))?$',a);l=L[m[1]];return (l['w'][int(m[2])][1]-.05 if m[2] else l['e'] if m[3] else l['t'])+o
KEY={}
for s in SH: s[0]=str(s[0]);KEY.setdefault(s[1],[]).append(s)
SKIP={'#j9','#j9@8','#j10','#k1@9','#k9'};EV=[]
def add(t,e,g,pan=0.,room='',set_='hall'): EV.append(dict(t=t,e=e,g=g,pan=pan,room=room,set=set_))
def shot(t): return [s for s in SH if s[2]<=t+.001][-1]
for q in M.EV:
    a=q['a'].split();o=float(a[1]) if len(a)>1 else 0.;a=a[0]
    if a[0]=='#':
        for s in KEY.get(a[1:],[]):
            if a in SKIP: continue
            t=s[2]+o-s[4]
            if t<s[2]-.06 or t>s[2]+s[3]-.05: continue
            add(t,q['e'],q['g'],q['pan'],q['room'],s[5])
    elif re.match(r'(j[1-8]|k[1-9])(@|>|$)',a) and a in ('j4@2','j5@15','k6@3','k7@2','k7>'): t=tm(a,o);add(t,q['e'],q['g'],q['pan'],q['room'],shot(t)[5])
add(tm('s1@5',.10),'kaching()',-4);add(.62,'dwoosh(1.5)',-11);add(tm('s2@4'),'wobble(0)',-6);add(tm('s3',-.1),'swish(.25,2400)',-13);add(tm('s3',.95),'snoreB(1)',-6);add(tm('s2@1',.2),'snoreB(0)',-11)
add(tm('#z1',.0),'swish(.25,2400)',-13);add(tm('z1@1',.25),'snoreB(2)',-6);add(tm('#z2',.25),'dwoosh(1.5)',-11)
MU=[('sneak',END-tm('#z1')+tm('#j4',.5),dict(bpm=114),4,'cut',tm('#z1')),                     # one piece of music across the end of the loop
('mystery',tm('#j7>-.06',.8)-tm('#j5',.15),dict(bpm=120),3,'cut',tm('#j5',.15)),
('ghost',tm('#k5')-tm('#k1',.05),dict(bpm=100),5,'fade',tm('#k1',.05)),
('island',tm('k7@2',-.08)-tm('#k5'),dict(bpm=112),3,'tape',tm('#k5')),
('sneak',tm('#z1',-.03)-tm('#k8@4'),dict(bpm=124,tr=-3),4,'ring',tm('#k8@4'))]
MU=[(a,round(b,2),*c) for a,b,*c in MU]
def job(x):
    k,e=x;p=M.path(k,e)
    if os.path.exists(p): return
    y=np.asarray(M.make(k,e),dtype='float32');assert np.isfinite(y).all() and abs(y).max()>1e-6,e;np.save(p[:-4]+f'.{os.getpid()}.tmp.npy',y);os.replace(p[:-4]+f'.{os.getpid()}.tmp.npy',p)
def main():
    t0=time.time();J=[('e',e) for e in dict.fromkeys(q['e'] for q in EV)]+[('m',json.dumps([a,b,o])) for a,b,o,*_ in MU]+[('a',a) for a in sorted({score.AM[s[5]][0] for s in SH if s[5] in score.AM})]
    with Pool(4) as p: p.map(job,J,1)
    print(len(EV),'effects',len(J),'pieces',round(time.time()-t0),'s')
    vo,r=sf.read(H+'/audio/short_vo.wav');v=resample_poly(vo,2,1);assert abs(len(v)-n)<4,(len(v),n);v=np.pad(v,(0,max(0,n-len(v))))[:n]
    v=np.tile(v,3);v=sosfilt(butter(2,75,'high',fs=SR,output='sos'),v);v=M.pk(260,-2.,.9,v);v=M.pk(3300,2.2,.8,v);v=M.pk(9000,1.5,.7,v);v=M.comp(v);v*=10**((-14.4-M.integ(v[n:2*n]))/20)
    e=M.env(v,12,60);act=np.convolve(e>10**(-38/20),np.ones(260),'full')[:len(e)]>0;d=np.empty(len(act));a=0.
    for i in range(len(act)): a+=((1. if act[i] else 0.)-a)*(1/45 if act[i] else 1/170);d[i]=a
    d=M.up(d,3*n)[n:2*n];v=v[n:2*n];B={k:np.zeros((n,2)) for k in ('fx','hero','mu','am')}
    def put(b,x,t): i=int(round(t*SR));np.add.at(B[b],(np.arange(i,i+len(x))%n),x)           # around the end
    for q in EV:
        x=st(np.load(M.path('e',q['e'])).astype(float),q['pan']);x=nl(x,-20+q['g'],.98 if q['g']<8 else 1.6);k,w=(q['room'],M.WET[q['room']]) if q['room'] else M.ROOM.get(q['set'],('room',.08));put('hero' if q['g']>=4 else 'fx',verb(x,k,w,1.),q['t'])
    for th,D,o,g,s,t in MU:
        x=np.load(M.path('m',json.dumps([th,D,o]))).astype(float);x=x*10**((-28+g-loud(x[:N(D)],min(3,D)))/20)
        x=fade(x[:N(D)],.004,.025) if s=='cut' else music.tapestop(x,max(.05,D-.42),.42) if s=='tape' else fade(x[:N(D)],.01,min(1.,D*.4)) if s=='fade' else fade(x,.004,.6);put('mu',x,t)
    for s in SH:
        if s[5] not in score.AM: continue
        f,g=score.AM[s[5]];x=np.load(M.path('a',f)).astype(float);x*=10**((g-loud(x,3))/20);k=N(s[2])%len(x);put('am',fade(np.take(x,np.arange(k,k+N(s[3]+.05)),axis=0,mode='wrap'),.05,.05),s[2])
    B['mu']*=(10**(-5*d/20))[:,None];B['fx']*=(10**(-2.5*d/20))[:,None];B['am']*=(10**(-2*d/20))[:,None]
    V=np.stack([v,v],1);Y=np.tile(V+sum(B.values()),(3,1));g=10**((-14-M.integ(Y[n:2*n]))/20)
    for _ in range(3): Z=M.limit(Y*g,10**(-1.3/20))[n:2*n];q=M.integ(Z);g*=10**((-14-q)/20)
    Z=M.limit(Y*g,10**(-1.3/20))[n:2*n];sf.write(sys.argv[2],Z,SR,subtype='PCM_16');j=abs(Z[0]-Z[-1]).max();step=np.percentile(abs(np.diff(Z,axis=0)),99.9)
    print('loudness',round(M.integ(Z),2),'peak',round(20*np.log10(abs(Z).max()),2),'| voice',round(M.integ(V*g),1),*[f'{k} {M.integ(b*g):.1f}' for k,b in B.items()],'| jump at the join',round(float(j),4),'normal steps up to',round(float(step),4))
if __name__=='__main__': main()
