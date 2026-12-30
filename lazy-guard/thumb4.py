#!/usr/bin/env python3
# thumb4.py [width] [sub-samples] [out.png] [--same | --text] [--v name]: the thumbnail, put together from the layers of js/thumb4page.js
# --x2 = render the layers twice as big and shrink them (clean edges), --same = keep the rendered layers, --text = keep the whole picture and only write other words (VERSIONS below)
import sys,os,json,subprocess,numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
os.chdir(os.path.dirname(os.path.abspath(__file__)));AR=[a for i,a in enumerate(sys.argv[1:]) if not a.startswith('--') and sys.argv[i]!='--v'];FL=set(a for a in sys.argv if a.startswith('--'))
W=int((AR or [1280])[0]);SS=(AR[1:] or ['2'])[0];OUT=(AR[2:] or ['test/th/t4.png'])[0];VN=sys.argv[sys.argv.index('--v')+1] if '--v' in FL else 'job';H=W*9//16;u=W/1280;SC=2 if '--x2' in FL else 1;D=f'test/th/l{W}';os.makedirs(D,exist_ok=True)
WHITE,YEL=['#ffffff','#ffffff'],['#fff04a','#ffc400'];FONT=LG='font/luckiestguy.ttf';TO='font/titanone.ttf'
# words: [text, x, y (middle, for 1280x720), size, turn in degrees, colours top/bottom, outline, font]
VERSIONS={'job':[['1 JOB.',906,140,226,4,WHITE,20,LG]],
'nap':[['100 HACKERS',900,80,116,2.5,WHITE,15,LG],['1 NAP.',890,188,140,2.5,YEL,17,LG]],
'wake':[["don't",734,72,118,3,WHITE,14,TO],['wake him.',886,172,114,3,YEL,14,TO]],
'shhh':[['shhh.',802,114,208,3,WHITE,17,'font/anton.ttf']]}
if os.path.exists('test/th/o.json'): VERSIONS.update(json.load(open('test/th/o.json')))
hx=lambda s:np.array([int(s[i:i+2],16) for i in (1,3,5)])/255.;INKC=(18,10,28,255)
def picture():
    if '--same' not in FL:
        P=[subprocess.Popen(['node','render.mjs','thumb4page',f,str(W*SC),SS,D],env={**os.environ,'PNG':'1','PRE':'l'},stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True) for f in ('100','110,111','120,121')]
        for p in P:
            o=p.communicate()[0]
            if 'ERR' in o or 'NOT READY' in o: print(o)
    def L(n):
        i=Image.open(f'{D}/l_{n:05d}.png').convert('RGB');i=i if i.size==(W,H) else i.resize((W,H),Image.BOX);return np.asarray(i).astype(float)/255
    def cut(b,w): B,Q=L(b),L(w);a=np.clip(1-(Q-B).mean(2),0,1);a[a<.02]=0;a[a>.985]=1;return B/np.maximum(a,1e-3)[...,None],a      # the same picture on black and on white gives colour + coverage
    img=lambda a:Image.fromarray((np.clip(a,0,1)*255+.5).astype('uint8'));blur=lambda a,r:np.asarray(img(a).filter(ImageFilter.GaussianBlur(r*u))).astype(float)/255
    def grow(a,r):                                  # round, soft-edged dilation
        s=img(a);o=np.asarray(s).astype(float);R=r*u
        for R2,n in ((R,32),(R/2,16 if R>4 else 0)):
            for k in range(n): t=k/n*2*np.pi;o=np.maximum(o,np.asarray(s.transform(s.size,Image.AFFINE,(1,0,R2*np.cos(t),0,1,R2*np.sin(t)),Image.BILINEAR)).astype(float))
        return o/255
    over=lambda c,col,a:c*(1-a[...,None])+col*a[...,None];screen=lambda c,g:1-(1-c)*(1-g);Y,X=np.mgrid[0:H,0:W]/u
    # 1 bank hall: soft focus, golden light from behind
    h=blur(L(100),3.2);l=(h*[.3,.59,.11]).sum(2);l=.52+.62*(l-l.mean());st=[(0,'#ff9200'),(.3,'#ffb80e'),(.6,'#ffdc22'),(1,'#fff68c')];gm=np.stack([np.interp(l,[a for a,_ in st],[hx(b)[k] for _,b in st]) for k in range(3)],2);c=.08*h+.92*gm
    r=np.hypot(X-660,(Y-330)*1.05);c=screen(c,np.exp(-(r/430)**2)[...,None]*hx('#ffe44a')*.80);an=np.arctan2(Y-330,X-660);ray=np.clip(np.sin(an*13+.6)*4,0,1)*np.clip((r-120)/300,0,1);c=screen(c,(ray*.16)[...,None]*hx('#fff6c0'))
    # 2 the hackers, a little out of focus
    fc,a=cut(110,111);fc=blur(fc*a[...,None],1.1)/np.maximum(blur(a,1.1),1e-2)[...,None];a=blur(a,.8);fc=np.clip(.86*fc+.14*hx('#ff5a1c'),0,1)
    c=over(c,hx('#e06a00'),blur(np.roll(a,int(5*u),0),7)*.35*(1-a));c=over(c,fc,a);c*=1-(np.clip((Y-360)/360,0,1)*a)[...,None]*np.array([.30,.42,.30])
    # 3 light around the stick, then guard + stick + hacker with a thick outline
    F,A=cut(120,121);c=over(c,hx('#5a0610'),blur(np.roll(A,int(10*u),0),12)*.40);g=np.exp(-(np.hypot((X-600)/1.7,Y-560)/120)**2);c=over(c,hx('#ffd42a'),g*.85)
    c=screen(c,(blur(grow(A,10),16)*.75)[...,None]*hx('#ffe27a'));c=over(c,hx('#120a1c'),grow(A,4.2));c=over(c,F,A);im=img(c).convert('RGB');im.save(f'{D}/picture.png');return im
im=Image.open(f'{D}/picture.png').convert('RGB') if '--text' in FL else picture()
# 4 flat layer, drawn 3x bigger: sweat, sparks, bubble, words
q=3;k=u*q;fl=Image.new('RGBA',(W*q,H*q),(0,0,0,0));d=ImageDraw.Draw(fl)
def poly(p,fill,w=0): p=[(x*k,y*k) for x,y in p];(d.line(p+p[:2],fill=INKC,width=int(w*k),joint='curve') if w else None);d.polygon(p,fill=fill)
def drop(x,y,s,rot):
    t=np.linspace(0,2*np.pi,60);px=s*.62*np.sin(t)*np.sin(t/2)**1.6;py=-s*np.cos(t);co,si=np.cos(rot),np.sin(rot);poly([(x+a*co-b*si,y+a*si+b*co) for a,b in zip(px,py)],(104,206,255,255),8)
    cx,cy=x+(-.14*s)*co-(.42*s)*si,y+(-.14*s)*si+(.42*s)*co;d.ellipse([(cx-.11*s)*k,(cy-.16*s)*k,(cx+.11*s)*k,(cy+.16*s)*k],fill=(255,255,255,255))
def star(x,y,R): poly([(x+np.sin(i*np.pi/4)*(R if i%2==0 else R*.20),y-np.cos(i*np.pi/4)*(R if i%2==0 else R*.20)) for i in range(8)],(255,253,225,255),7)
def bubble(bx,by,br):
    b=Image.new('RGBA',fl.size,(0,0,0,0));e=ImageDraw.Draw(b);E=lambda x0,y0,x1,y1,c:e.ellipse([(bx+x0*br)*k,(by+y0*br)*k,(bx+x1*br)*k,(by+y1*br)*k],fill=c)
    E(-1.08,-1.08,1.08,1.08,INKC);E(-1,-1,1,1,(150,226,255,215));E(-.86,-.86,.93,.93,(196,240,255,205));E(-.62,-.66,-.12,-.22,(255,255,255,255));E(.34,.40,.56,.62,(255,255,255,235));fl.alpha_composite(b)
for a in ([1226,250,30,.7],[1250,334,22,1.0],[796,292,26,-.7]): drop(*a)
for a in ([430,556,28],[742,672,22]): star(*a)
bubble(404,318,50)
def words(L):                                       # every outline first, then every fill: neighbouring lines never cut into each other
    for ps in (0,1):
        for s,x,y,S,rot,fill,lw,*r in L:
            f=ImageFont.truetype(r[0] if r else FONT,int(S*k));t=Image.new('RGBA',fl.size,(0,0,0,0));e=ImageDraw.Draw(t);p=(x*k,y*k)
            if not ps:
                for i in range(int(12*k),-1,-max(1,int(k))): e.text((p[0],p[1]+i),s,font=f,anchor='mm',fill=INKC,stroke_width=int(lw*k),stroke_fill=INKC)
            else:
                m=Image.new('L',fl.size,0);ImageDraw.Draw(m).text(p,s,font=f,anchor='mm',fill=255);b=m.getbbox();yy=np.clip((np.arange(fl.size[1])-b[1])/(b[3]-b[1]),0,1)[:,None,None];col=(hx(fill[0])*(1-yy)+hx(fill[1])*yy)*255;t.paste(Image.fromarray(np.repeat(col,fl.size[0],1).astype('uint8'),'RGB'),(0,0),m)
            fl.alpha_composite(t.rotate(rot,Image.BICUBIC,center=p))
words(VERSIONS[VN]);im=im.convert('RGBA');im.alpha_composite(fl.resize((W,H),Image.LANCZOS));im.convert('RGB').save(OUT);print(OUT,(W,H),VN)
