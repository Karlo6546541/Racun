# short_vo.py <model dir> [speed] [output dir]: narration of the looping Short. the last line runs into the first one: both come from one spoken sentence, cut in the middle
# -> data/short/words.json + audio/short_vo.wav (24 kHz, exactly one loop long)
import sys,os,re,json,numpy as np,soundfile as sf
from scipy.signal import resample_poly
from kokoro_onnx import Kokoro
from pocketsphinx import Decoder
H=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));M=sys.argv[1];SP=float((sys.argv[2:] or ['1.18'])[0]);sr=24000;OUT=(sys.argv[3:] or [H])[0];os.makedirs(OUT+'/data/short',exist_ok=True);os.makedirs(OUT+'/audio',exist_ok=True)
TAKE={'k7':("It's a fish-stick.",1.0)}                       # spoken again, slower and clearer, in the same place (the timing of the pictures stays)
JOIN=('z2',"Because nobody ever told him that",'s1',"this little stick is worth one billion dollars.")
S=[('s1',JOIN[3],.20),
('s2',"And this man is using it to fix his chair.",.30),
('s3',"He's supposed to guard it.",.55),
('j1',"His chair wobbles. So he needs something small, and flat.",.25),
('j3',"There's a little stick on a pillow. Nobody's using it.",1.15),
('j4',"It fits perfectly.",.50),
('j5',"But now the pillow is beeping. It wants its stick back. The same size. The same weight.",.25),
('j6',"Barry looks at his dinner.",.30),
('j7',"His grandmother made fish sticks.",1.35),
('j8',"Quiet.",.45),
('k1',"That night, the Ghost walks in. The best thief in the world.",.20),
('k2',"Past the cameras. Past the shark. Past Barry.",.25),
('k3',"Four seconds. That's all he needs.",.25),
('k5',"By morning, the richest crook in the world is waiting.",.25),
('k6',"He opens the case.",.95),
('k7',"It's a fish stick.",1.35),
('k8',"The Ghost is furious. Somebody robbed him.",.20),
('k9',"So he goes to the police.",2.10),
('z1',"And Barry? He's still asleep.",.30),
('z2',JOIN[1],.10)]
k=Kokoro(M+'/kokoro.onnx',M+'/voices.bin');d=Decoder(lm=None,samprate=16000,loglevel='FATAL')
for w,p in {'wobbles':'W AA B AH L Z',"somebody":'S AH M B AA D IY',"grandmother":'G R AE N M AH DH ER'}.items():
    if d.lookup_word(w) is None: d.add_word(w,p,True)
def say(t,sp=SP): a,r=k.create(t,voice='bm_fable',speed=sp,lang='en-gb');assert r==sr;return np.asarray(a,float)
def env(x): n=int(.020*sr)*2;return np.sqrt(np.convolve(x**2,np.ones(n)/n,'same'))
def align(x,W):
    P=[re.sub(r"[^a-z']","",w.lower()) for w in W];y=resample_poly(np.concatenate([np.zeros(2880),x,np.zeros(2880)]),2,3);y=(y/abs(y).max()*20000).astype('int16').tobytes()
    try: d.set_align_text(' '.join(P));d.start_utt();d.process_raw(y,full_utt=True);d.end_utt();g=[(s.start_frame/100-.12,s.end_frame/100-.11) for s in d.seg() if s.word[0] not in '<['];assert len(g)==len(P);return g
    except Exception as e: print('fallback',W,repr(e)[:80]);L=len(x)/sr;c=np.cumsum([0]+[len(w)+2 for w in W])/sum(len(w)+2 for w in W)*L;return [(c[i],c[i+1]) for i in range(len(W))]
def trim(x): e=env(x);z=np.where(e>.0125)[0];return x[max(z[0]-int(.03*sr),0):min(z[-1]+int(.09*sr),len(x))]
A={};x=trim(say(JOIN[1]+' '+JOIN[3]));W=(JOIN[1]+' '+JOIN[3]).split();g=align(x,W);n=len(JOIN[1].split());c=g[n][0];e=env(x);a,b=int((c-.07)*sr),int((c+.05)*sr);q=a+int(np.argmin(e[a:b]));print('cut at',round(q/sr,3),'word starts',round(c,3),'level',round(float(e[q]),4));A['z2'],A['s1']=x[:q].copy(),x[q:].copy()
out=[];buf=[];t=0.
for i,txt,pa in S:
    x=A.get(i);x=trim(say(txt)) if x is None else x
    e=env(x)<.0115;o=[];j0=0                          # cap silences inside a line
    while j0<len(x):
        j=j0
        while j<len(x) and e[j]==e[j0]: j+=1
        s=x[j0:j];mx=.20
        if e[j0] and (j-j0)/sr>mx and j0>0 and j<len(x): m=int(mx*sr/2);s=np.concatenate([s[:m],s[-m:]])
        o.append(s);j0=j
    x=np.concatenate(o);f=int((.012 if i=='z2' else .05)*sr);x[-f:]*=np.linspace(1,0,f);x[:120]*=np.linspace(0,1,120);W=txt.split();g=align(x,W);L=len(x)/sr
    out.append(dict(id=i,t=round(t,3),e=round(t+L,3),p=pa,w=[[w,round(t+max(a,0),3),round(t+min(b,L),3)] for w,(a,b) in zip(W,g)]));buf+=[x,np.zeros(int(pa*sr))];t+=(len(x)+int(pa*sr))/sr
v=np.concatenate(buf)
for o in out:
    if o['id'] not in TAKE: continue
    x=trim(say(*TAKE[o['id']]));a=int(o['t']*sr);b=int((o['e']+o['p'])*sr);assert len(x)<b-a;x*=np.sqrt((v[a:int(o['e']*sr)]**2).mean()/(x**2).mean());x[-1200:]*=np.linspace(1,0,1200);x[:120]*=np.linspace(0,1,120);v[a:b]=0;v[a:a+len(x)]=x;print('take',o['id'],round(len(x)/sr,2),'s, was',round(o['e']-o['t'],2))
F=int(np.ceil(len(v)/sr*30))/30;v=np.pad(v,(0,int(round(F*sr))-len(v)))                    # a whole number of pictures at 30 fps
json.dump(dict(T=round(F,4),end=0,L=out),open(OUT+'/data/short/words.json','w'));sf.write(OUT+'/audio/short_vo.wav',v/abs(v).max()*.89,sr)
print('loop',round(F,3),'s =',round(F*30),'pictures');[print(o['id'],o['t'],o['e'],' '.join(w[0] for w in o['w'])) for o in out]
