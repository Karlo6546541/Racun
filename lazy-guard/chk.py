# chk.py <frames 1,2,3> [cols=2] [cell=960] [render width=960] [sub-samples=2] [out=test/chk.jpg] : single pictures of the film side by side, always rendered fresh, 4 processes
import subprocess as sp,sys,os,glob
from PIL import Image,ImageDraw
A=sys.argv[1:]+['']*6;g=lambda i,d:A[i] or d
L=[int(f) for f in A[0].split(',')];cols=int(g(1,'2'));cw=int(g(2,'960'));rw=g(3,'960');ss=g(4,'2');out=g(5,'test/chk.jpg')
for f in glob.glob('test/ck/*'):os.remove(f)
u=sorted(set(L));n=min(4,len(u));k=[u[i*len(u)//n:(i+1)*len(u)//n] for i in range(n)];env=dict(os.environ,Q=os.environ.get('Q','&sm=1024'),PRE='ck')
P=[sp.Popen(['node','render.mjs','film',','.join(map(str,q))+(',' if 0 else ''),rw,ss,'test/ck'],env=env,stdout=sp.PIPE,stderr=sp.STDOUT,text=True) for q in k]
for p in P:
    o=p.communicate(timeout=300)[0]
    if 'rror' in o:print('\n'.join(l[:240] for l in o.splitlines() if 'GL Driver' not in l and l.strip())[:900])
h=cw*9//16;I=Image.new('RGB',(cols*cw,-(-len(L)//cols)*h),'#222');D=ImageDraw.Draw(I)
for i,f in enumerate(L):
    q=glob.glob(f'test/ck/ck_{f:05d}.*')
    if q:I.paste(Image.open(q[0]).convert('RGB').resize((cw,h),1),(i%cols*cw,i//cols*h));D.text((i%cols*cw+cw-60,i//cols*h+4),str(f),fill='#fff')
I.save(out,quality=88);print(out,len(L))
