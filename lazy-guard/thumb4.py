#!/usr/bin/env python3
# thumb4.py [width] [sub-samples] [out]: renders the layers of js/thumb4page.js and puts the thumbnail together
import sys,os,subprocess,numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
os.chdir(os.path.dirname(os.path.abspath(__file__)));W=int((sys.argv[1:] or [1280])[0]);SS=(sys.argv[2:] or ['2'])[0];OUT=(sys.argv[3:] or ['test/th/t4.png'])[0];H=W*9//16;u=W/1280;D=f'test/th/l{W}';os.makedirs(D,exist_ok=True)
if '--same' not in sys.argv:
    P=[subprocess.Popen(['node','render.mjs','thumb4page',f,str(W),SS,D],env={**os.environ,'PNG':'1','PRE':'l'},stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True) for f in ('100','110,111','120,121')]
    for p in P:
        o=p.communicate()[0]
        if 'ERR' in o or 'NOT READY' in o: print(o)
L=lambda n:np.asarray(Image.open(f'{D}/l_{n:05d}.png').convert('RGB')).astype(float)/255
def cut(b,w): B,Q=L(b),L(w);a=np.clip(1-(Q-B).mean(2),0,1);a[a<.02]=0;a[a>.985]=1;return B/np.maximum(a,1e-3)[...,None],a
img=lambda a:Image.fromarray((np.clip(a,0,1)*255+.5).astype('uint8'));blur=lambda a,r:np.asarray(img(a).filter(ImageFilter.GaussianBlur(r*u))).astype(float)/255
def grow(a,r): return np.asarray(img(blurmax(a,r))).astype(float)/255
def blurmax(a,r):                                   # round, soft-edged dilation
    from math import ceil
    g=np.clip(a,0,1);R=r*u;s=Image.fromarray((g*255).astype('uint8'));o=np.asarray(s).astype(float)
    for k in range(32): t=k/32*2*np.pi;o=np.maximum(o,np.asarray(s.transform(s.size,Image.AFFINE,(1,0,R*np.cos(t),0,1,R*np.sin(t)),Image.BILINEAR)).astype(float))
    if R>4:
        for k in range(16): t=k/16*2*np.pi;o=np.maximum(o,np.asarray(s.transform(s.size,Image.AFFINE,(1,0,R/2*np.cos(t),0,1,R/2*np.sin(t)),Image.BILINEAR)).astype(float))
    return o/255
hx=lambda s:np.array([int(s[i:i+2],16) for i in (1,3,5)])/255.
def over(c,col,a): a=a[...,None] if a.ndim==2 else a;return c*(1-a)+col*a
screen=lambda c,g:1-(1-c)*(1-g)
Y,X=np.mgrid[0:H,0:W]/u;INK=hx('#120a1c')
# 1 bank hall: soft focus, golden light from behind
h=blur(L(100),3.2);l=(h*[.3,.59,.11]).sum(2);l=.52+.62*(l-l.mean());st=[(0,'#ff9200'),(.3,'#ffb80e'),(.6,'#ffdc22'),(1,'#fff68c')];gm=np.stack([np.interp(l,[a for a,_ in st],[hx(b)[k] for _,b in st]) for k in range(3)],2);c=.08*h+.92*gm
r=np.hypot(X-660,(Y-330)*1.05);c=screen(c,np.exp(-(r/430)**2)[...,None]*hx('#ffe44a')*.80)
an=np.arctan2(Y-330,X-660);ray=np.clip(np.sin(an*13+.6)*4,0,1)*np.clip((r-120)/300,0,1);c=screen(c,(ray*.16)[...,None]*hx('#fff6c0'))
# 2 the hackers
fc,a=cut(110,111);fc=blur(fc*a[...,None],1.1)/np.maximum(blur(a,1.1),1e-2)[...,None];a=blur(a,.8);fc=np.clip(.86*fc+.14*hx('#ff5a1c'),0,1)
c=over(c,hx('#e06a00'),blur(np.roll(a,int(5*u),0),7)*.35*(1-a));c=over(c,fc,a)
c*=1-(np.clip((Y-360)/360,0,1)*a)[...,None]*np.array([.30,.42,.30])
# 3 light around the stick, then guard + stick + hacker with a thick outline
F,A=cut(120,121);c=over(c,hx('#5a0610'),blur(np.roll(A,int(10*u),0),12)*.40)
g=np.exp(-(np.hypot((X-600)/1.7,Y-560)/120)**2);c=over(c,hx('#ffd42a'),g*.85)
c=screen(c,(blur(grow(A,10),16)*.75)[...,None]*hx('#ffe27a'));c=over(c,INK,grow(A,4.2));c=over(c,F,A)
im=img(c).convert('RGB')
# 4 flat layer: 3x supersampled
q=3;k=u*q;fl=Image.new('RGBA',(W*q,H*q),(0,0,0,0));d=ImageDraw.Draw(fl);ink=(18,10,28,255)
def poly(p,fill,w=0): p=[(x*k,y*k) for x,y in p];(d.line(p+p[:2],fill=ink,width=int(w*k),joint='curve') if w else None);d.polygon(p,fill=fill)
def drop(x,y,s,rot):
    t=np.linspace(0,2*np.pi,60);px=s*.62*np.sin(t)*np.sin(t/2)**1.6;py=-s*np.cos(t)*1.0;co,si=np.cos(rot),np.sin(rot)
    P=[(x+a*co-b*si,y+a*si+b*co) for a,b in zip(px,py)];poly(P,(104,206,255,255),8);cx,cy=x+(-.14*s)*co-(.42*s)*si,y+(-.14*s)*si+(.42*s)*co;d.ellipse([(cx-.11*s)*k,(cy-.16*s)*k,(cx+.11*s)*k,(cy+.16*s)*k],fill=(255,255,255,255))
def star(x,y,R):
    P=[(x+np.sin(i*np.pi/4)*(R if i%2==0 else R*.20),y-np.cos(i*np.pi/4)*(R if i%2==0 else R*.20)) for i in range(8)];poly(P,(255,253,225,255),7)
import json
O=json.load(open('test/th/o.json')) if os.path.exists('test/th/o.json') else {}
for a in O.get('sweat',[[1226,250,30,.7],[1250,334,22,1.0],[796,292,26,-.7]]): drop(*a)
for a in O.get('stars',[[430,556,28],[742,672,22]]): star(*a)
bx,by,br=O.get('bubble',[404,318,50])
if br:
    b=Image.new('RGBA',fl.size,(0,0,0,0));e=ImageDraw.Draw(b);e.ellipse([(bx-br-4)*k,(by-br-4)*k,(bx+br+4)*k,(by+br+4)*k],fill=ink);e.ellipse([(bx-br)*k,(by-br)*k,(bx+br)*k,(by+br)*k],fill=(150,226,255,215));e.ellipse([(bx-br*.86)*k,(by-br*.86)*k,(bx+br*.93)*k,(by+br*.93)*k],fill=(196,240,255,205));e.ellipse([(bx-br*.62)*k,(by-br*.66)*k,(bx-br*.12)*k,(by-br*.22)*k],fill=(255,255,255,255));e.ellipse([(bx+br*.34)*k,(by+br*.40)*k,(bx+br*.56)*k,(by+br*.62)*k],fill=(255,255,255,235));fl.alpha_composite(b)
def text(s,x,y,S,rot,fill,lw,ex=12):
    f=ImageFont.truetype(FONT,int(S*k));t=Image.new('RGBA',fl.size,(0,0,0,0));e=ImageDraw.Draw(t);p=(x*k,y*k)
    for i in range(int(ex*k),-1,-max(1,int(k))): e.text((p[0],p[1]+i),s,font=f,anchor='mm',fill=ink,stroke_width=int(lw*k),stroke_fill=ink)
    m=Image.new('L',fl.size,0);ImageDraw.Draw(m).text(p,s,font=f,anchor='mm',fill=255);yy=np.clip((np.mgrid[0:fl.size[1],0:1][0]/k-(y-S*.42))/(S*.84),0,1);A0,B0=[np.array(hxi(z)) for z in fill];col=np.repeat((A0*(1-yy[...,None])+B0*yy[...,None]),fl.size[0],1).astype('uint8');t.paste(Image.fromarray(col,'RGB'),(0,0),m);fl.alpha_composite(t.rotate(rot,Image.BICUBIC,center=p))
hxi=lambda s:tuple(int(s[i:i+2],16) for i in (1,3,5))
FONT='font/anton.ttf'                 # the same letters as in the film (font/anton.woff2)
for a in O.get('text',[['shhh.',802,114,208,3,['#ffffff','#ffffff'],17]]): text(*a)
im=im.convert('RGBA');im.alpha_composite(fl.resize((W,H),Image.LANCZOS));im=im.convert('RGB')
im.save(OUT);print(OUT,im.size,FONT)
