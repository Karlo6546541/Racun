#!/usr/bin/env python3
# thumb5.py [width] [sub-samples] [out.png] [--x2] [--same | --text] [--v name]: the thumbnail, put together from the layers of js/thumb5page.js (0 whole picture, 10 / 11 the three in front on black / white, 20 / 21 everybody on black / white)
# --x2 = render the layers twice as big and shrink them (clean edges), --same = keep the rendered layers, --text = keep the whole picture and only write other words (VERSIONS below)
import sys,os,json,subprocess,numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
os.chdir(os.path.dirname(os.path.abspath(__file__)));AR=[a for i,a in enumerate(sys.argv[1:]) if not a.startswith('--') and sys.argv[i] not in('--v','--base','--lead')];FL=set(a for a in sys.argv if a.startswith('--'))
W=int((AR or [1280])[0]);SS=(AR[1:] or ['2'])[0];OUT=(AR[2:] or ['test/th/t5.png'])[0];VN=sys.argv[sys.argv.index('--v')+1] if '--v' in FL else 'nap';H=W*9//16;u=W/1280;SC=2 if '--x2' in FL else 1;D=f'test/th/m{W}';os.makedirs(D,exist_ok=True)
WHITE,YEL=['#ffffff','#ffffff'],['#fff04a','#ffc400'];LG,TO='font/luckiestguy.ttf','font/titanone.ttf'
# words: [text, x, y (middle, for 1280x720), size, turn in degrees, colours top/bottom, outline, font, behind the guard's cap?]
VERSIONS={'nap':[['100 HACKERS',640,94,160,0,WHITE,16,LG,1],['1 NAP.',214,636,145,3,YEL,17,LG,0]],
'job':[['1 JOB.',640,76,190,0,WHITE,18,LG,1]]}
if os.path.exists('test/th/o5.json'): VERSIONS.update(json.load(open('test/th/o5.json')))
LIFT=json.loads(os.environ.get('LIFT','[0.11,0.36,"#3f74ff"]'))
hx=lambda s:np.array([int(s[i:i+2],16) for i in (1,3,5)])/255.;INKC=(18,10,28,255)
img=lambda a:Image.fromarray((np.clip(a,0,1)*255+.5).astype('uint8'));arr=lambda i:np.asarray(i).astype(float)/255;blur=lambda a,r:arr(img(a).filter(ImageFilter.GaussianBlur(r*u)))
over=lambda c,col,a:c*(1-a[...,None])+col*a[...,None];screen=lambda c,g:1-(1-np.clip(c,0,1))*(1-np.clip(g,0,1))
q=3;k=u*q
def words(L):                                       # drawn 3x bigger; every outline first, then every fill: neighbouring lines never cut into each other
    fl=Image.new('RGBA',(W*q,H*q),(0,0,0,0))
    for ps in (0,1):
        for s,x,y,S,rot,fill,lw,font,_ in L:
            f=ImageFont.truetype(font,int(S*k));t=Image.new('RGBA',fl.size,(0,0,0,0));e=ImageDraw.Draw(t);p=(x*k,y*k)
            if not ps:
                for i in range(int(12*k),-1,-max(1,int(k))): e.text((p[0],p[1]+i),s,font=f,anchor='mm',fill=INKC,stroke_width=int(lw*k),stroke_fill=INKC)
            else:
                m=Image.new('L',fl.size,0);ImageDraw.Draw(m).text(p,s,font=f,anchor='mm',fill=255);b=m.getbbox();yy=np.clip((np.arange(fl.size[1])-b[1])/(b[3]-b[1]),0,1)[:,None,None];col=(hx(fill[0])*(1-yy)+hx(fill[1])*yy)*255;t.paste(Image.fromarray(np.broadcast_to(col,(fl.size[1],fl.size[0],3)).astype('uint8')),(0,0),m)
            fl.alpha_composite(t.rotate(rot,Image.BICUBIC,center=p))
    return fl.resize((W,H),Image.LANCZOS)
def picture(back):
    if '--same' not in FL:
        P=[subprocess.Popen(['node','render.mjs','thumb5page',f,str(W*SC),SS,D],env={**os.environ,'PNG':'1','PRE':'l','Q':'&ink=1.7&lid=.085'},stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True) for f in ('0','10,11','20,21')]
        for p in P:
            o=p.communicate()[0]
            if 'ERR' in o or 'NOT READY' in o: print(o)
    def L(n):
        i=Image.open(f'{D}/l_{n:05d}.png').convert('RGB');return arr(i if i.size==(W,H) else i.resize((W,H),Image.BOX))
    def cut(b,w): d=(L(w)-L(b)).mean(2);return np.clip((1-d/max(d.max(),.5)-.25)/.5,0,1)      # the same picture on black and on white: where they agree there is somebody
    def grow(a,r):                                  # round, soft-edged dilation
        s=img(a);o=np.asarray(s).astype(float);R=r*u
        for R2,n in ((R,32),(R/2,16 if R>4 else 0)):
            for j in range(n): t=j/n*2*np.pi;o=np.maximum(o,np.asarray(s.transform(s.size,Image.AFFINE,(1,0,R2*np.cos(t),0,1,R2*np.sin(t)),Image.BILINEAR)).astype(float))
        return o/255
    Y,X=np.mgrid[0:H,0:W]/u;full=L(0) if '--base' not in FL else arr(Image.open(sys.argv[sys.argv.index('--base')+1]).convert('RGB').resize((W,H),Image.BOX));c=full.copy();A=cut(10,11);N=1-A;E=cut(20,21);Z=1-.86*E      # Z: where the hall itself is seen
    # 1 behind the three: deeper colours, golden light out of the vault
    g=(c*[.3,.59,.11]).sum(2)[...,None];c=np.clip(g+(c-g)*1.18,0,1)*(1-.16*np.clip(np.hypot((X-640)/760,(Y-300)/520)-.35,0,1))[...,None]
    r=np.hypot(X-640,(Y-215)*1.1);c=screen(c,(np.exp(-(r/255)**2)*Z)[...,None]*hx('#ffb21f')*.70);an=np.arctan2(Y-215,X-640);ray=np.clip(np.sin(an*15+.4)*3,0,1)*np.exp(-(r/330)**2)*np.clip((r-90)/120,0,1);c=screen(c,(ray*Z*.34)[...,None]*hx('#ffe08a'))
    dp=np.clip((430-Y)/230,0,1);c=screen(c,(E*N*(LIFT[0]+LIFT[1]*dp))[...,None]*hx(LIFT[2]))                          # the crowd: darks turn blue with the distance, the white of the eyes stays
    # 2 words behind the cap
    if back: w=arr(words(back));c=over(c,w[...,:3],w[...,3])
    # 3 the three in front: soft shadow, light edge, thick outline
    c=over(c,hx('#0a0820'),blur(np.roll(A,int(8*u),0),13)*.55);c=screen(c,(blur(grow(A,7),8)*.46)[...,None]*hx('#ffd98a')*N[...,None]);c=over(c,hx('#120a1c'),grow(A,3.6));c=over(c,L(10) if '--lead' not in FL else arr(Image.open(sys.argv[sys.argv.index('--lead')+1]).convert('RGB').resize((W,H),Image.BOX)),A)
    # 4 treasure light + crisper shapes
    gl=np.exp(-(np.hypot((X-606)/1.9,(Y-652)/1.0)/78)**2);c=screen(c,(gl*.10)[...,None]*hx('#ffc62e'))
    c=np.clip(c+.22*(c-blur(c,26)),0,1);c=np.clip(c+.45*(c-blur(c,1.1)),0,1);im=img(c).convert('RGB');im.save(f'{D}/picture.png');return im
V=VERSIONS[VN];im=(Image.open(f'{D}/picture.png').convert('RGB') if '--text' in FL else picture([w for w in V if w[8]])).convert('RGBA')
# 5 flat layer: sweat, sparks, bubble, words in front
fl=Image.new('RGBA',(W*q,H*q),(0,0,0,0));d=ImageDraw.Draw(fl)
def poly(p,fill,w=0): p=[(x*k,y*k) for x,y in p];(d.line(p+p[:2],fill=INKC,width=int(w*k),joint='curve') if w else None);d.polygon(p,fill=fill)
def drop(x,y,s,rot):
    t=np.linspace(0,2*np.pi,60);px=s*.62*np.sin(t)*np.sin(t/2)**1.6;py=-s*np.cos(t);co,si=np.cos(rot),np.sin(rot);poly([(x+a*co-b*si,y+a*si+b*co) for a,b in zip(px,py)],(104,206,255,255),8)
    cx,cy=x+(-.14*s)*co-(.42*s)*si,y+(-.14*s)*si+(.42*s)*co;d.ellipse([(cx-.11*s)*k,(cy-.16*s)*k,(cx+.11*s)*k,(cy+.16*s)*k],fill=(255,255,255,255))
def star(x,y,R): poly([(x+np.sin(i*np.pi/4)*(R if i%2==0 else R*.20),y-np.cos(i*np.pi/4)*(R if i%2==0 else R*.20)) for i in range(8)],(255,253,225,255),7)
def bubble(bx,by,br):
    b=Image.new('RGBA',fl.size,(0,0,0,0));e=ImageDraw.Draw(b);E=lambda x0,y0,x1,y1,c:e.ellipse([(bx+x0*br)*k,(by+y0*br)*k,(bx+x1*br)*k,(by+y1*br)*k],fill=c)
    E(-1.09,-1.09,1.09,1.09,INKC);E(-1,-1,1,1,(150,226,255,215));E(-.86,-.86,.93,.93,(196,240,255,205));E(-.62,-.66,-.12,-.22,(255,255,255,255));E(.34,.40,.56,.62,(255,255,255,235));fl.alpha_composite(b)
for a in ([1202,238,27,.75],[1222,308,20,1.05]): drop(*a)
for a in ([486,582,24],[694,704,18]): star(*a)
bubble(714,380,35)
im.alpha_composite(fl.resize((W,H),Image.LANCZOS));im.alpha_composite(words([w for w in V if not w[8]]));im.convert('RGB').save(OUT);print(OUT,(W,H),VN)
