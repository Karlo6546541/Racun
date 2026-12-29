# music.py: the score. every theme is written here as notes and played by the free SoundFonts (sf.py). th(name, seconds) -> stereo
import re,numpy as np,sf as F
from syn import SR,N,add,st,verb,fade,lp,hp,nl,loud,speed
NN={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def m(s): a=re.match(r'([A-G])([#b]*)(-?\d)',s);return NN[a[1]]+a[2].count('#')-a[2].count('b')+12*(int(a[3])+1)
Q={'':(0,4,7),'m':(0,3,7),'7':(0,4,7,10),'m7':(0,3,7,10),'M7':(0,4,7,11),'dim':(0,3,6),'o7':(0,3,6,9),'m6':(0,3,7,9),'6':(0,4,7,9),'9':(0,4,10,14),'m9':(0,3,10,14),'sus':(0,5,7),'+':(0,4,8),'5':(0,7),'m7b5':(0,3,6,10)}
def ch(s): a=re.match(r'([A-G][#b]*)(.*)',s);return m(a[1]+'2')%12,Q[a[2]]
def mel(s,t0=0.0,v=.75,tr=0):                      # "C5:1 r:.5 Eb5:.5!" -> beats
    o=[];t=t0
    for w in s.replace('|',' ').split():
        a,d=w.split(':');acc=d.endswith('!');d=float(d.rstrip('!~'))
        if a!='r':
            for k in a.split('+'): o.append((t,d*(.95 if w.endswith('~') else .82),m(k)+tr,min(1,v*(1.25 if acc else 1))))
        t+=d
    return o,t-t0
def near(pc,c): k=c+((pc-c)%12);return k if k-c<=6 else k-12
def bass(C,pat,oc=36,v=.8,bpb=4):                  # pat: (beat, degree 0 root 1 third 2 fifth 8 octave, length)
    o=[]
    for b,c in enumerate(C):
        r,q=ch(c);R0=near(r,oc)
        for t,d,l in pat: k=R0+(12 if d==8 else -12 if d==-8 else -5 if d==-5 else q[min(d,len(q)-1)]);o.append((b*bpb+t,l,k,v))
    return o
def comp(C,rh,c=60,v=.6,l=.3,n=3,bpb=4):           # chords on the beats of rh
    o=[];P=None
    for b,cc in enumerate(C):
        r,q=ch(cc);ks=sorted(near((r+i)%12,c+ (j%2)*3) for j,i in enumerate(q[-n:] if len(q)>n else q))
        for t in rh:
            for k in ks:o.append((b*bpb+t,l,k,v*(1 if t%1==0 else .85)))
    return o
def arp(C,step=.5,c=67,v=.55,order=(0,1,2,1),bpb=4,l=.4,skip=()):
    o=[]
    for b,cc in enumerate(C):
        r,q=ch(cc);ks=sorted(near((r+i)%12,c) for i in q);ks=ks+[k+12 for k in ks];n=int(bpb/step)
        for i in range(n):
            if i in skip: continue
            o.append((b*bpb+i*step,l,ks[order[i%len(order)]%len(ks)],v*(1.12 if i%2==0 else .9)))
    return o
def drum(pat,bars,v=.6,bpb=4):                     # pat: {key:[beats]}
    return [(b*bpb+t,.1,k,v*(g if isinstance(g,float) else 1)) for b in range(bars) for k,ts in pat.items() for t,g in [(x if isinstance(x,tuple) else (x,1.0)) for x in ts]]
def rep(notes,n,length): return [(t+i*length,l,k,v) for i in range(n) for t,l,k,v in notes]
rg=np.random.default_rng(2)
def band(parts,bpm,sec,swing=.5,accel=None,wet=.16,room='room',tr=0):
    """parts = [(font, bank, prog, drum?, notes in beats, gain, pan)]; cut to sec seconds"""
    out=np.zeros((N(sec)+N(1.2),2));spb=60/bpm
    def bt(b):
        w=np.floor(b);f=b-w
        if swing!=.5: f=f/.5*swing if f<.5 else swing+(f-.5)/.5*(1-swing)
        x=w+f
        return x*spb if accel is None else accel(x)
    for fo,bk,pr,dr,nt,g,pan in parts:
        e=[]
        for t,l,k,v in nt:
            a=bt(t)
            if a>=sec-.02: continue
            e.append((max(0,a+float(rg.normal(0,.0035))),max(.04,bt(t+l)-a),k+(0 if dr else tr),float(np.clip(v*rg.uniform(.9,1.06),.05,1))))
        if not e: continue
        x=F.play(e,fo,pr,bk,1.0,.5,drum=dr);x=x[:len(out)]
        L=loud(x,.4);x=x*10**((g-L)/20);a=(pan+1)*np.pi/4;x=np.stack([x[:,0]*np.cos(a)*1.414,x[:,1]*np.sin(a)*1.414],1);out[:len(x)]+=x
    return verb(out,room,wet)[:N(sec)+N(1.0)]
G,M,S=F.GM,F.MS,None
PZ=lambda n,g=-20,p=0:(M,0,45,False,n,g,p)
BS=lambda n,g=-20,p=0:(M,0,32,False,n,g,p)
I=lambda pr,n,g=-22,p=0,bk=0,fo=None:(fo or M,bk,pr,False,n,g,p)
DR=lambda n,g=-26,p=0,kit=40:(M if False else G,kit,0,True,n,g,p)
def loops(sec,bpm,bars,bpb=4): return int(np.ceil(sec/(bars*bpb*60/bpm)))+1
# the main theme: tiptoe. question - answer - slide
SN1="C5:.5 r:.5 Eb5:.5 r:.5 D5:.5 C5:.5 r:.5 G4:.5 | r:1 F#4:.5 G4:.5! r:2 | Ab4:.5 r:.5 C5:.5 r:.5 Bb4:.5 Ab4:.5 r:.5 F4:.5 | r:1 D4:.5 Eb4:.5! r:2"
SN2="C5:.5 r:.5 Eb5:.5 r:.5 D5:.5 C5:.5 r:.5 G5:.5 | r:1 F#5:.5 G5:.5! r:1 Eb5:.5 C5:.5 | F5:.5 r:.5 D5:.5 r:.5 B4:.5 Ab4:.5 r:.5 G4:.5 | C5:.5 r:.5 G4:.5 r:.5 C4:.5! r:1.5"
CS=['Cm','Cm','Fm','G7','Cm','Cm','G7','Cm']
def sneak(sec,bpm=112,tr=0,lead=71,full=0,light=0,dr=1):
    a,_=mel(SN1);b,_=mel(SN2,16);A=a+b;L=32;n=loops(sec,bpm,8);P=[]
    P.append(PZ(rep(A,n,L),-19.5,-.1))
    P.append(BS(rep(bass(CS,[(0,0,.45),(1.5,2,.3),(2,-5,.45),(3.5,0,.3)],36),n,L),-20,.05))
    if not light:
        P.append(PZ(rep(comp(CS,[1,3],55,.45,.2),n,L),-25,.35))
        c,_=mel("r:32 | G4:1.5~ Ab4:.5 G4:1 Eb4:1 | D4:3~ r:1 | C5:1.5~ B4:.5 C5:1 Ab4:1 | G4:3~ r:1 | G4:1.5~ Ab4:.5 G4:1 C5:1 | Eb5:3~ r:1 | D5:1~ B4:1 G4:1 F4:1 | Eb4:3~ r:1",0,.6);P.append(I(lead,rep(c,max(1,n//2+1),64),-23,.3))
    if dr: P.append(DR(rep(drum({37:[1,3],42:[(0,.5),(.5,.35),(1,.5),(1.5,.35),(2,.5),(2.5,.35),(3,.5),(3.5,.35)]},8),n,L),-31,.15))
    if full: P.append(I(47,rep(bass(CS,[(0,0,.5),(2,-5,.5),(3.5,-5,.2)],43),n,L),-25));P.append(I(57,rep(comp(CS,[0,1.5],50,.55,.25,2),n,L),-25,-.35));P.append(I(48,rep(comp(CS,[0,.5,1,1.5,2,2.5,3,3.5],63,.4,.2,2),n,L),-28,.4))
    return band(P,bpm,sec,.60,tr=tr)
CE=['C','Am7','FM7','G','C','Em7','F','G']
def explain(sec,bpm=116,tr=0,lead=1,dr=1):
    n=loops(sec,bpm,8);L=32;P=[I(12,rep(arp(CE,.5,67,.5,(0,2,1,3,2,4,3,1)),n,L),-22,-.25),BS(rep(bass(CE,[(0,0,.8),(2,2,.4),(3,0,.4)],36,.7),n,L),-22),PZ(rep(comp(CE,[1,2.5],62,.45,.2),n,L),-26,.3)]
    if lead: a,_=mel("r:32 | E5:.5 G5:.5 r:1 C6:.5 B5:.5 G5:1 | A5:1 E5:1 r:2 | F5:.5 A5:.5 r:1 E5:.5 D5:.5 C5:1 | D5:2 r:2 | E5:.5 G5:.5 r:1 C6:.5 D6:.5 E6:1 | B5:1 G5:1 r:2 | A5:.5 G5:.5 F5:.5 E5:.5 D5:.5 C5:.5 r:1 | D5:1 B4:1 C5:2",0,.6);P.append(I(9,rep(a,max(1,n//2+1),64),-27,.35))
    if dr: P.append(DR(rep(drum({70:[(0,.4),.5,(1,.7),1.5,(2,.4),2.5,(3,.7),3.5]},8),n,L),-33,.3,0))
    return band(P,bpm,sec,.5,tr=tr)
CB=['Bb','F7','Bb','Eb','Bb','Gm','C7','F7']
def bank(sec,bpm=118,tr=0,lead=70):
    n=loops(sec,bpm,8);L=32;a,_=mel("D4:.5 F4:.5 Bb4:1 A4:.5 Bb4:.5 F4:1 | Eb4:.5 G4:.5 C5:1 A4:2 | D5:.5 C5:.5 Bb4:1 F4:.5 G4:.5 Bb4:1 | G4:3 r:1 | D4:.5 F4:.5 Bb4:1 A4:.5 Bb4:.5 D5:1 | Bb4:1 G4:1 D4:2 | E4:.5 G4:.5 C5:1 Bb4:.5 A4:.5 G4:1 | F4:2 A4:1 C5:1",0,.7)
    return band([I(58,rep(bass(CB,[(0,0,.5),(2,-5,.5)],36,.75),n,L),-21),PZ(rep(comp(CB,[1,3],58,.5,.2),n,L),-24,.3),I(lead,rep(a,n,L),-22.5,-.2),DR(rep(drum({37:[(1,.7),(3,.7)],42:[0,(1.5,.5),2,(3.5,.5)]},8),n,L),-33,.2)],bpm,sec,.58,tr=tr)
CW=['G','Em','Am','D7','G','Em','A7','D7']
def ballet(sec,bpm=168,tr=0):
    n=loops(sec,bpm,8,3);L=24;a,_=mel("B5:2 D6:1 | G5:2 B5:1 | C6:1 B5:1 A5:1 | F#5:3 | B5:2 D6:1 | G6:2 E6:1 | C#6:1 E6:1 G6:1 | F#6:2 D6:1",0,.7)
    return band([I(8,rep(a,n,L),-18,.15),PZ(rep(bass(CW,[(0,0,.6)],43,.7,3),n,L),-21),PZ(rep(comp(CW,[1,2],62,.5,.2,3,3),n,L),-24,-.3),I(46,rep(arp(CW,.5,72,.4,(0,1,2,3,4,3),3),n,L),-26,.35),I(48,rep(comp(CW,[0],67,.35,2.7,3,3),n,L),-28,-.1)],bpm,sec,.5,wet=.3,room='hall',tr=tr)
CV=['Dm','Dm','Gm','A7','Dm','Bb','Em7b5','A7']
def villain(sec,bpm=120,tr=0,soft=0):
    n=loops(sec,bpm,8);L=32;a,_=mel("D4:1.5 E4:.5 F4:1 A4:1 | G#4:1.5 A4:.5 D4:2 | Bb4:1.5 A4:.5 G4:1 D4:1 | C#4:1 E4:1 A4:2 | D5:1.5 C#5:.5 D5:1 A4:1 | F4:1 D4:1 Bb3:2 | E4:.5 F4:.5 G4:1 Bb4:1 G4:1 | A4:1! G4:.5 F4:.5 E4:1 C#4:1",0,.7)
    P=[PZ(rep(bass(CV,[(0,0,.4),(1.5,0,.3),(2,-5,.4),(3,0,.3)],38,.8),n,L),-20),I(48,rep(comp(CV,[1,1.5,3],57,.55,.18),n,L),-24,.3),I(70 if not soft else 6,rep(a,n,L),-22,-.2),DR(rep(drum({37:[(1.5,.8),(3,.8)]},8),n,L),-34,.2)]
    if not soft: P.append(I(6,rep(arp(CV,.5,62,.35,(0,1,2,1)),n,L),-29,.4))
    return band(P,bpm,sec,.5,tr=tr)
def bikers(sec,bpm=104,tr=0):
    n=loops(sec,bpm,4);L=16;C=['E5','E5','G5','A5'];r=[(0,0,.2),(.5,0,.2),(1,0,.2),(1.5,8,.2),(2,0,.2),(2.5,0,.2),(3,2,.2),(3.5,8,.2)]
    return band([I(28,rep(bass(C,r,40,.85),n,L),-21,-.3),I(33,rep(bass(C,[(0,0,.9),(1.5,0,.4),(2,0,.9),(3.5,0,.4)],28,.8),n,L),-21),I(29,rep([(t,l,k,v) for t,l,k,v in comp(C,[0,1.5],52,.7,1.2,2)],n,L),-26,.35),DR(rep(drum({36:[0,2,2.5],38:[1,3],42:[0,.5,1,1.5,2,2.5,3,3.5]},4),n,L),-26,0,16)],bpm,sec,.54,tr=tr)
CT=['Am','Am','F','G','Am','Am','F','E7']
def tech(sec,bpm=124,tr=0):
    n=loops(sec,bpm,8);L=32
    return band([I(38,rep(bass(CT,[(0,0,.3),(.75,0,.2),(1.5,0,.3),(2.5,8,.2),(3,0,.3)],33,.8),n,L),-21),I(80,rep(arp(CT,.25,69,.35,(0,2,1,3,2,4,1,3),l=.2),n,L),-29,-.35,8),I(88,rep(comp(CT,[0],60,.45,3.8),n,L),-28,.3),DR(rep(drum({36:[0,2.5],39:[(1,.5),(3,.5)],42:[.5,1.5,2.5,3.5]},8),n,L),-31,0,25)],bpm,sec,.5,tr=tr)
CO=['Am','F','C','G']
def space(sec,bpm=72,tr=0):
    n=loops(sec,bpm,4);L=16
    return band([I(89,rep(comp(CO,[0],57,.6,4.2),n,L),-20,-.2),I(52,rep(comp(CO,[0],67,.5,4.2),n,L),-24,.2),I(46,rep(arp(CO,.5,72,.5,(0,1,2,3,4,5,4,2),l=1),n,L),-24,.3),I(43,rep(bass(CO,[(0,0,3.8)],33,.7),n,L),-23)],bpm,sec,.5,wet=.55,room='space',tr=tr)
def jazz(sec,bpm=132,tr=0):
    C=['Gm6','Gm6','Cm7','D7','Gm6','Eb7','Am7b5','D7'];n=loops(sec,bpm,8);L=32;w=[(0,0,.8),(1,1,.8),(2,2,.8),(3,-5,.8)];a,_=mel("r:.5 D5:.5! r:.5 Bb4:.5 G4:1 r:1 | r:.5 C5:.5 C#5:.5 D5:.5! r:2 | r:.5 Eb5:.5! r:.5 C5:.5 G4:1 r:1 | r:.5 A4:.5 C5:.5 F#4:.5! r:2 | r:.5 D5:.5! r:.5 Bb4:.5 G4:.5 A4:.5 Bb4:1 | Db5:1 Bb4:1 G4:1 r:1 | r:.5 C5:.5 A4:.5 Eb4:.5 D4:1 r:1 | F#4:.5 A4:.5 C5:.5 Eb5:.5! D5:1 r:1",0,.7)
    return band([BS(rep(bass(C,w,36,.75),n,L),-20),I(59,rep(a,n,L),-23,-.2),I(26,rep(comp(C,[1.5,3.5],58,.45,.25),n,L),-26,.35),DR(rep(drum({51:[0,1,(1.5,.6),2,3,(3.5,.6)],44:[1,3],38:[(1.5,.25)]},8),n,L),-30,.1,40)],bpm,sec,.64,tr=tr)
def island(sec,bpm=108,tr=0):
    C=['C','F','G7','C'];n=loops(sec,bpm,4);L=16;a,_=mel("E5:.5 G5:.5 r:.5 A5:.5 G5:1 E5:1 | F5:.5 A5:.5 r:.5 C6:.5 A5:2 | B5:.5 D6:.5 r:.5 B5:.5 G5:1 F5:1 | E5:1 G5:.5 E5:.5 C5:2",0,.65)
    return band([I(24,rep(comp(C,[0,1,1.5,2.5,3,3.5],67,.55,.3),n,L),-20,-.25,8,G),I(114,rep(a,n,L),-23,.25),BS(rep(bass(C,[(0,0,.9),(2,2,.9)],36,.7),n,L),-22),DR(rep(drum({70:[(x*.5,.6 if x%2 else .9) for x in range(8)],75:[(0,.6),(1.5,.6),(3,.6)]},4),n,L),-31,.3,0)],bpm,sec,.55,tr=tr)
def ghost(sec,bpm=92,tr=0):
    C=['F#m','D','Bm','C#7'];n=loops(sec,bpm,4);L=16;a,_=mel("C#5:3~ D5:1~ | C#5:2~ A4:2~ | F#5:3~ E5:1~ | F5:2~ C#5:2~",0,.55)
    return band([PZ(rep(bass(C,[(0,0,.4),(2,2,.4),(3,-5,.4)],42,.75),n,L),-20),I(44,rep(comp(C,[0],58,.4,3.9),n,L),-27,-.3),I(91,rep(a,n,L),-23,.1),I(46,rep(arp(C,.5,73,.4,(0,2,4,5,4,2,1,0)),n,L),-27,.35)],bpm,sec,.5,wet=.42,room='hall',tr=tr)
def home(sec,bpm=88,tr=0,lead=71,end=0):
    C=['G','Em7','CM7','D7','G','Bm7','CM7','D7'];n=loops(sec,bpm,8);L=32;a,_=mel("B4:1.5~ C5:.5 D5:2~ | B4:1~ G4:1~ E4:2~ | E4:1~ G4:1~ C5:1.5~ B4:.5 | A4:3~ r:1 | B4:1.5~ C5:.5 D5:1~ G5:1~ | F#5:2~ D5:2~ | E5:1~ D5:1~ C5:1~ B4:1~ | A4:2~ F#4:1~ A4:1~",0,.6)
    return band([I(24,rep(arp(C,.5,62,.5,(0,2,3,4,3,2,4,2),l=.9),n,L),-20,-.25),I(lead,rep(a,n,L),-21,.15),I(49,rep(comp(C,[0],60,.35,3.9),n,L),-26,.1),BS(rep(bass(C,[(0,0,1.8),(2,2,1.6)],36,.6),n,L),-24)],bpm,sec,.5,wet=.22,tr=tr)
def spy(sec,bpm=112,tr=0):
    C=['Em9','Em9','C7','B7'];n=loops(sec,bpm,4);L=16;a,_=mel("r:.5 E5:.5 G5:1 F#5:.5 E5:.5 D#5:1 | D5:1.5~ B4:.5 G4:2~ | r:.5 C5:.5 E5:1 Bb4:.5 C5:.5 E5:1 | D#5:2~ F#5:1~ A5:1~",0,.6)
    return band([I(33,rep(bass(C,[(0,0,.4),(.75,0,.2),(1.5,2,.3),(2.5,8,.3),(3,2,.4)],33,.8),n,L),-20),I(7,rep(comp(C,[.5,1.75,2.5],60,.55,.12),n,L),-26,.35),I(11,rep(a,n,L),-22,-.2),I(48,rep(comp(C,[0],69,.35,1.2),n,L),-29,.2),DR(rep(drum({60:[0,(.75,.7),1.5,(2.75,.7),3],61:[(.5,.6),2,(3.5,.8)],42:[(x*.5,.5) for x in range(8)]},4),n,L),-30,0,0)],bpm,sec,.5,tr=tr)
def victory(sec,bpm=126,tr=0):
    C=['Eb','Bb','Cm','Ab','Eb','Bb7','Ab','Bb7'];n=loops(sec,bpm,8);L=32;a,_=mel("Bb4:.75 Bb4:.25 Eb5:1! G5:1 F5:.5 Eb5:.5 | F5:1.5 D5:.5 Bb4:2 | Eb5:.75 Eb5:.25 G5:1! Bb5:1 Ab5:.5 G5:.5 | Ab5:3 r:1 | G5:.75 G5:.25 Bb5:1! G5:1 Eb5:1 | F5:1 D5:1 Bb4:2 | C5:.5 D5:.5 Eb5:1 F5:1 G5:1 | F5:3 r:1",0,.75)
    return band([I(56,rep(a,n,L),-21,-.15),I(60,rep(comp(C,[0,2],58,.55,1.6),n,L),-25,.3),I(58,rep(bass(C,[(0,0,.6),(2,-5,.6)],38,.75),n,L),-22),I(48,rep(comp(C,[.5,1,1.5,2.5,3,3.5],67,.45,.2),n,L),-27,.2),DR(rep(drum({38:[(0,.7),(1,.9),(1.5,.5),(1.75,.5),2,(3,.9),(3.5,.6)],36:[0,2],49:[]},8),n,L),-28,0,48)],bpm,sec,.5,wet=.28,room='hall',tr=tr)
def lullaby(sec,bpm=74,tr=0):
    C=['C','Am','F','G','C','Am','Dm7','G'];n=loops(sec,bpm,8);L=32;a,_=mel("E6:1.5 D6:.5 C6:1 G5:1 | A5:1.5 B5:.5 C6:2 | A5:1.5 C6:.5 F6:1 E6:1 | D6:3 r:1 | E6:1.5 D6:.5 C6:1 G5:1 | A5:1 C6:1 E6:2 | D6:1 C6:1 B5:1 D6:1 | C6:3 r:1",0,.55)
    return band([I(10,rep(a,n,L),-20,.1),I(10,rep(arp(C,.5,67,.35,(0,2,1,2,0,2,1,2),l=.9),n,L),-25,-.2),I(49,rep(comp(C,[0],60,.3,3.9),n,L),-28)],bpm,sec,.5,wet=.35,room='hall',tr=tr)
def tense(sec,bpm=100,tr=0):
    C=['Cm','Cm','Ab','G7'];n=loops(sec,bpm,4);L=16;a,_=mel("r:2 Eb5:.5 r:.5 D5:.5 r:.5 | r:2 C5:.5 r:.5 B4:.5 r:.5 | r:2 Eb5:.5 r:.5 C5:.5 r:.5 | r:1 B4:.5 r:.5 D5:.5 r:.5 F5:.5 r:.5",0,.7)
    return band([I(44,rep(comp(C,[0],50,.45,4.0),n,L),-23,-.2),PZ(rep(bass(C,[(0,0,.3),(1,0,.3),(2,0,.3),(3,0,.3)],36,.8),n,L),-20),PZ(rep(a,n,L),-21,.25),I(43,rep(bass(C,[(0,0,3.9)],24+12,.5),n,L),-26)],bpm,sec,.5,wet=.3,room='hall',tr=tr)
def bubble(sec,b0=112,b1=176):
    k=(b1/b0);beats=sec*(b1-b0)/60/np.log(k);ac=lambda x:sec*np.log(1+(k-1)*np.asarray(x)/beats)/np.log(k);bars=int(np.ceil(beats/4))+1;C=[];a=[];b=[];s=[];c=[];d=[]
    for i in range(bars):
        t=i//2;r=36+t;q=[0,3,7,12,7,3] if i%2==0 else [0,4,7,12,7,4]
        for j in range(8): a.append((i*4+j*.5,.2,r+24+q[j%6],.55+.3*i/bars));
        b+=[(i*4,.4,r,.8),(i*4+2,.4,r+7,.7),(i*4+3,.4,r+(7 if i%2==0 else 11),.7)];s+=[(i*4+j,.2,r+24+(12 if i>bars/2 else 0)+x,.45+.3*i/bars) for j in (1,3) for x in ((0,3,7) if i%2==0 else (0,4,7))];c.append((i*4,3.9,r+36+(3 if i%2==0 else 4),.3+.4*i/bars));d+=[(i*4+j*.5,.1,38,(.25+.45*i/bars)*(1 if j%2==0 else .6)) for j in range(8)]
    return band([I(48,a,-20,-.25),PZ(b,-20),I(56,s,-24,.3),I(44,c,-25,.1),DR(d,-29,0,48)],100,sec,.5,accel=ac,wet=.22,room='hall')
def fight(sec,bpm=150,tr=0): return sneak(sec,bpm,tr,57,1,0,1)
def country(sec,bpm=120,tr=0):
    C=['G','G','C','D7','G','Em','C','G'];n=loops(sec,bpm,8);L=32;a,_=mel("B4:.5 D5:.5 G5:1 E5:.5 D5:.5 B4:1 | D5:.5 B4:.5 A4:.5 G4:.5 A4:2 | C5:.5 E5:.5 G5:1 E5:.5 C5:.5 E5:1 | D5:2 A4:2 | B4:.5 D5:.5 G5:1 E5:.5 D5:.5 B4:1 | G4:.5 B4:.5 E5:1 D5:.5 B4:.5 G4:1 | C5:.5 B4:.5 A4:1 F#4:.5 A4:.5 D5:1 | G4:3 r:1",0,.65)
    return band([I(105,rep(arp(C,.5,62,.5,(0,2,1,3,2,1,3,2)),n,L),-22,-.3),BS(rep(bass(C,[(0,0,.6),(2,-5,.6)],43,.75),n,L),-21),I(110,rep(a,n,L),-23,.25),I(25,rep(comp(C,[1,3],60,.5,.25),n,L),-25,.3)],bpm,sec,.56,tr=tr)
def mystery(sec,bpm=96,tr=0):
    C=['Cm','Cm','Ab','G7'];n=loops(sec,bpm,4);L=16;a,_=mel("C4:.5 r:1 Eb4:.5 r:1 F#4:.5 r:.5 | G4:1 r:3 | C5:.5 r:1 Ab4:.5 r:1 F4:.5 r:.5 | D4:1 r:3",0,.75)
    return band([PZ(rep(a,n,L),-20),I(70,rep(bass(C,[(0,0,3.6)],36,.5),n,L),-25,.2),I(44,rep(comp(C,[0],62,.35,3.8),n,L),-28,-.2),DR(rep(drum({37:[(3.5,.7)]},4),n,L),-33,.3)],bpm,sec,.6,wet=.3,room='hall',tr=tr)
def morning(sec,bpm=84,tr=0):
    C=['D','G','D','A7'];n=loops(sec,bpm,4);L=16;a,_=mel("F#5:1.5~ E5:.5 D5:1~ A4:1~ | B4:1~ D5:1~ G5:2~ | F#5:1~ A5:1~ F#5:1~ D5:1~ | E5:3~ r:1",0,.6)
    return band([I(73,rep(a,n,L),-20,.15),I(46,rep(arp(C,.5,66,.45,(0,1,2,3,4,3,2,1),l=.8),n,L),-23,-.25),I(49,rep(comp(C,[0],58,.35,3.9),n,L),-25)],bpm,sec,.5,wet=.35,room='hall',tr=tr)
TH=dict(sneak=sneak,explain=explain,bank=bank,ballet=ballet,villain=villain,bikers=bikers,tech=tech,space=space,jazz=jazz,island=island,ghost=ghost,home=home,spy=spy,victory=victory,lullaby=lullaby,tense=tense,bubble=bubble,fight=fight,country=country,mystery=mystery,morning=morning)
def tapestop(x,at,d=.45):                             # the record slows down and stops at second `at`
    a=N(at);u=np.arange(N(d))/N(d);p=a+N(d)*(u-u*u/2);p=p[p<len(x)-1];y=np.stack([np.interp(p,np.arange(len(x)),x[:,c]) for c in (0,1)],1)*np.minimum(1,(1-u[:len(p)])*4)[:,None];return np.concatenate([x[:a],y])
if __name__=='__main__':
    import sys,time,soundfile as sf,os
    k,nn=int(sys.argv[1]),int(sys.argv[2])
    for i,(n,f) in enumerate(TH.items()):
        if i%nn!=k: continue
        t=time.time()
        try: x=f(16.0);sf.write(f'{sys.argv[3]}/mu_{n}.wav',x*10**((-20-loud(x,3))/20),SR);print(n,round(time.time()-t,1),'s peak',round(float(abs(x).max()),2),'L',round(loud(x,3),1),flush=True)
        except Exception as e: import traceback;print('ERR',n,traceback.format_exc()[-400:],flush=True)
