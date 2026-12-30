#!/usr/bin/env python3
# thumb6.py [width] [sub-samples] [out.png] [--x2] [--same]: "he sleeps, they fly": the thumbnail, put together from the layers of js/thumb6page.js (0 hall, 10 / 11 flying hackers on black / white, 20 / 21 guard on black / white)
import sys,os,json
os.chdir(os.path.dirname(os.path.abspath(__file__)))
from thumbkit import *
AR=[a for a in sys.argv[1:] if not a.startswith('--')];FL=set(a for a in sys.argv if a.startswith('--'));W=int((AR or [1280])[0]);SS=(AR[1:] or ['2'])[0];OUT=(AR[2:] or ['test/th/t6.png'])[0]
K=Kit(W,f'test/th/f{W}');X,Y,u=K.X,K.Y,K.u;O={'cx':640,'cy':330,'text':[['0%',YEL],['EFFORT.',WHITE]],'ty':99,'ts':170,'dark':.45,'burst':1};O.update(json.loads(os.environ.get('O','{}')))
if '--same' not in FL: K.render('thumb6page',('0,20,21','10','11'),SS,2 if '--x2' in FL else 1)
hall=K.layer(0);cb=K.layer(10);A1=K.cut(cb,K.layer(11));cb=K.clean(cb,A1);gb=K.layer(20);A2=K.cut(gb,K.layer(21));cx,cy=O['cx'],O['cy'];r=np.hypot(X-cx,Y-cy);an=np.arctan2(Y-cy,X-cx)
# 1 the hall, darker and bluer towards the edges
g=(hall*[.3,.59,.11]).sum(2)[...,None];c=np.clip(g+(hall-g)*1.25,0,1)*np.array([.80,.90,1.08])*(1-O['dark']*np.clip((r-240)/620,0,1))[...,None]
# 2 the burst: a golden ball of light with streaks that run outwards
rnd=np.random.RandomState(4)
def streaks(na,sa,sr,seed):                         # noise in angle x distance, stretched along the distance
    n=np.random.RandomState(seed).rand(na,256);fa=np.fft.fftfreq(na)[:,None];fr=np.fft.fftfreq(256)[None];n=np.fft.ifft2(np.fft.fft2(n)*np.exp(-2*(np.pi*fa*sa)**2)*np.exp(-2*(np.pi*fr*sr)**2)).real;n=(n-n.min())/(n.max()-n.min())
    a=(an/(2*np.pi)%1)*na;q=np.clip(r/900*255,0,254.99);a0=a.astype(int)%na;a1=(a0+1)%na;q0=q.astype(int);fa,fq=a-a.astype(int),q-q0;return (n[a0,q0]*(1-fa)+n[a1,q0]*fa)*(1-fq)+(n[a0,q0+1]*(1-fa)+n[a1,q0+1]*fa)*fq
st=.55*streaks(900,3.2,26,1)+.45*streaks(900,9,40,2);st=np.clip((st-.36)/.30,0,1);R=r/(.80+.45*st)
stops=[(0,'#fffbe2'),(110,'#fff1a0'),(230,'#ffd23a'),(360,'#ffa31a'),(500,'#f0640e'),(660,'#a8300f')];gr=np.stack([np.interp(R,[a for a,_ in stops],[hx(b)[k] for _,b in stops]) for k in range(3)],2);al=np.interp(R,[0,300,430,560,720],[1,.97,.86,.50,0])
c=over(c,gr,al*O['burst']);c=screen(c,(np.clip(st-.45,0,1)*np.exp(-(r/520)**2)*np.clip((r-90)/120,0,1)*.55)[...,None]*hx('#fff0a0'))
c=screen(c,(np.exp(-((np.hypot((X-cx)/1.3,Y-cy)-300)/9)**2)*.35)[...,None]*hx('#fff6d0'))
# 3 sparks flying out
sp=Image.new('L',(W*2,K.H*2),0);d=ImageDraw.Draw(sp)
for i in range(150): a0=rnd.uniform(0,2*np.pi);r0=rnd.uniform(200,700);l=rnd.uniform(8,46);w=rnd.uniform(1.2,3.6);d.line([((cx+np.cos(a0)*q)*2*u,(cy+np.sin(a0)*q*.8)*2*u) for q in (r0,r0+l)],fill=int(rnd.uniform(120,255)),width=max(1,int(w*2*u)))
s=arr(sp.resize((W,K.H),Image.LANCZOS));c=screen(c,s[...,None]*hx('#fff3c0'));c=screen(c,(K.blur(s,5)*1.2)[...,None]*hx('#ff9a2e'))
# 4 the hackers: trail towards the middle, then sharp with an outline
pm=np.dstack([cb*A1[...,None],A1]);tr=np.dstack([K.blur(K.zoom(pm[...,:3],cx,cy,.80,.99,44),1.5),K.blur(K.zoom(A1,cx,cy,.80,.99,44),1.5)[...,None]]);c=c*(1-.34*tr[...,3:])+.34*tr[...,:3]
c=over(c,hx('#120a1c'),K.grow(A1,2.6));c=over(c,cb,A1);ix=np.clip((X-(X-cx)/np.maximum(r,1)*7)*u,0,W-1).astype(int);iy=np.clip((Y-(Y-cy)/np.maximum(r,1)*7)*u,0,K.H-1).astype(int);ed=K.blur(A1*(1-A1[iy,ix]),.8)*A1*np.exp(-(r/620)**2);c=over(c,hx('#ffdf7a'),np.clip(ed*1.5,0,1)*.9);c=screen(c,(np.exp(-(r/330)**2)*A1*.14)[...,None]*hx('#ffb02e'))
# 5 words behind the cap, then the guard
L=K.row(O['text'],640,O['ty'],O['ts'],0,16);w=arr(K.words(L));c=over(c,w[...,:3],w[...,3])
N=1-A2;c=over(c,hx('#7a2a00'),K.blur(np.roll(A2,int(8*u),0),13)*.45);c=screen(c,(K.blur(K.grow(A2,8),9)*.75)[...,None]*hx('#ffe9a8')*N[...,None]);c=over(c,hx('#120a1c'),K.grow(A2,4.0));c=over(c,gb,A2)
c=np.clip(c+.20*(c-K.blur(c,26)),0,1);c=np.clip(c+.45*(c-K.blur(c,1.1)),0,1);im=img(c).convert('RGBA')
K.flat();K.star(486,582,24);K.star(694,704,18);K.bubble(714,380,35);im.alpha_composite(K.fl.resize((W,K.H),Image.LANCZOS));im.convert('RGB').save(OUT);print(OUT,(W,K.H))
