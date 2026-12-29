# look.py <first shot> <last shot> [frames per shot=2] [cols=4] [cell width=480] [render width=640] [out=test/look.jpg] : labelled contact sheet of a run of shots, 4 processes
# shots by index or by name ('b1' = first shot with that start; 'b' = whole block)
import subprocess as sp,sys,os,re,glob
from concurrent.futures import ThreadPoolExecutor
from PIL import Image,ImageDraw,ImageFont
A=sys.argv[1:]+['']*7;env=dict(os.environ,Q=os.environ.get('Q','&sm=1024'))
g=lambda i,d:A[i] or d
def run(fr,w,jid,js=None):
    e=dict(env,PRE='lk');
    if js:e['JS']=js
    return sp.run(['node','render.mjs','film',fr,str(w),g(7,'2') if len(A)>7 else '2','test/lk'],env=e,capture_output=True,text=True,timeout=560).stdout
o=run('0:0',320,0,'LIST()');S=[l.split() for l in o.splitlines() if re.match(r'^\d+ [a-z]\d',l)];bad=[l for l in o.splitlines() if not re.match(r'^\d+ [a-z]\d',l)]
if len(bad)>1:print('\n'.join(bad[:12])[:2500])
def idx(q,last):
    if q.isdigit():return int(q)
    m=[int(s[0]) for s in S if (s[1]==q or (len(q)==1 and s[1][0]==q) or (len(q)>1 and re.match(re.escape(q)+r'(?!\d)',s[1])))];return (m[-1] if last else m[0])
a=idx(A[0],0);b=idx(g(1,A[0]),1);k=int(g(2,'2'));cols=int(g(3,'4'));cw=int(g(4,'480'));rw=int(g(5,'640'));out=g(6,'test/look.jpg')
J=[]
for s in S[a:b+1]:
    t,d=float(s[2]),float(s[3]);
    if int(s[0])==len(S)-1:d=min(d,3)
    for i in range(k):
        u=(i+.5)/k if k<3 else (.06+.88*i/(k-1));J.append((int((t+u*d)*24),s))
for f in glob.glob('test/lk/lk_*'):os.remove(f)
fr=sorted(set(j[0] for j in J));n=min(4,len(fr));P=[fr[i*len(fr)//n:(i+1)*len(fr)//n] for i in range(n)]
with ThreadPoolExecutor(4) as ex:R=list(ex.map(lambda p:run(','.join(map(str,p)),rw,0),P))
for r in R:
    r=[l for l in r.splitlines() if 'ReadPixels' not in l];print(' | '.join(r)[:1500])
h=cw*9//16;I=Image.new('RGB',(cols*cw,-(-len(J)//cols)*(h+18)),'#222');D=ImageDraw.Draw(I);F=ImageFont.load_default(14)
for i,(n,s) in enumerate(J):
    x,y=i%cols*cw,i//cols*(h+18);p=f'test/lk/lk_{n:05d}.jpg'
    if os.path.exists(p):I.paste(Image.open(p).convert('RGB').resize((cw,h),1),(x,y+18))
    D.text((x+4,y+1),f'{s[0]} {s[1]}  f{n}  d{s[3]}',fill='#fff',font=F)
I.save(out,quality=88);print(out,len(J),'pictures')
