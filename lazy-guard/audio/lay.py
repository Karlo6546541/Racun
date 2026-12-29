# lay.py <lines dir>: shortens inner silences, aligns every word (pocketsphinx), lays all lines with their pauses -> data/words.json + audio/vo.wav
import sys,os,re,json,numpy as np,soundfile as sf
from scipy.signal import resample_poly
from pocketsphinx import Decoder
H=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));sys.path.insert(0,H);from script import S
D=sys.argv[1];MAXG=.27;LEAD=.35;d=Decoder(lm=None,samprate=16000,loglevel='FATAL');OUT=[];buf=[];t=LEAD;sr=24000;buf.append(np.zeros(int(LEAD*sr)));bad=[]
EX={'bonecrusher':'B OW N K R AH SH ER','phishing':'F IH SH IH NG','bitcoin':'B IH T K OY N','gerald':'JH EH R AH L D','hackers':'HH AE K ER Z','hacker':'HH AE K ER','unread':'AH N R EH D','lasers':'L EY Z ER Z','online':'AO N L AY N','wobbles':'W AA B AH L Z','wobble':'W AA B AH L','emails':'IY M EY L Z','email':'IY M EY L','guessers':'G EH S ER Z','payments':'P EY M AH N T S','undo':'AH N D UW','sandwich':'S AE N W IH CH'}
for w,p in EX.items():
    if d.lookup_word(w) is None: d.add_word(w,p,True)
for i,txt,pa in S:
    x,r=sf.read(f'{D}/{i}.wav');x=x.astype(float);n=int(.020*r);e=np.sqrt(np.convolve(x**2,np.ones(n*2)/(n*2),'same'));z=np.where(e>.0125)[0];a,b=max(z[0]-int(.04*r),0),min(z[-1]+int(.09*r),len(x));x=x[a:b];e=e[a:b];f=int(.07*r);x[-f:]*=np.linspace(1,0,f)**1.5;x[:200]*=np.linspace(0,1,200);q=e<.0115;out=[];k=0
    while k<len(x):                                   # cap silences
        j=k
        while j<len(x) and q[j]==q[k]: j+=1
        seg=x[k:j]
        if q[k] and (j-k)/r>MAXG and k>0 and j<len(x): m=int(MAXG*r/2);seg=np.concatenate([seg[:m],seg[-m:]])
        out.append(seg);k=j
    x=np.concatenate(out);W=txt.split();C=[re.sub(r"[^a-z']","",w.lower().replace('-',' ').replace(' ','')) for w in W];P=[]
    for w in W: P+= [re.sub(r"[^a-z']","",a) for a in w.lower().split('-')]
    y=resample_poly(np.concatenate([np.zeros(int(.12*r)),x,np.zeros(int(.12*r))]),2,3);y=(y/max(abs(y).max(),.01)*20000).astype('int16').tobytes();T=None
    try:
        for a in P:
            if d.lookup_word(a) is None: raise KeyError(a)
        d.set_align_text(' '.join(P));d.start_utt();d.process_raw(y,full_utt=True);d.end_utt();g=[(s.word,s.start_frame/100-.12,s.end_frame/100-.11) for s in d.seg() if s.word[0] not in '<[']
        assert len(g)==len(P);T=[];k=0
        for w in W: c=len(w.split('-'));T.append((g[k][1],g[k+c-1][2]));k+=c
    except Exception as ex: bad.append((i,repr(ex)[:60]))
    L=len(x)/r
    if T is None:                                       # fallback: spread by letters
        c=np.cumsum([0]+[len(w)+2 for w in W])/sum(len(w)+2 for w in W)*L;T=[(c[a],c[a+1]) for a in range(len(W))]
    OUT.append(dict(id=i,t=round(t,3),e=round(t+L,3),p=pa,w=[[w,round(t+max(a,0),3),round(t+min(b,L),3)] for w,(a,b) in zip(W,T)]));buf+=[x,np.zeros(int(pa*r))];t+=(len(x)+int(pa*r))/r
END=10.0;buf.append(np.zeros(int(END*sr)));v=np.concatenate(buf);os.makedirs(H+'/data',exist_ok=True);json.dump(dict(T=round(len(v)/sr,3),end=END,L=OUT),open(H+'/data/words.json','w'));sf.write(H+'/audio/vo.wav',v/abs(v).max()*.89,sr)
print('film',f'{len(v)/sr//60:.0f}:{len(v)/sr%60:04.1f}','fallback:',bad);ends=[abs(o['w'][-1][2]-o['e']) for o in OUT];print('last word vs end of sound: median',np.median(ends),'max',max(ends))
