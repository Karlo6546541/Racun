# helpers shared by the thumbnail scripts: layers on black / white, soft shapes, light, words. sizes are for a 1280x720 picture, u = real size / 1280
import os,subprocess,numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
hx=lambda s:np.array([int(s[i:i+2],16) for i in (1,3,5)])/255.
img=lambda a:Image.fromarray((np.clip(a,0,1)*255+.5).astype('uint8'));arr=lambda i:np.asarray(i).astype(float)/255
over=lambda c,col,a:c*(1-a[...,None])+col*a[...,None];screen=lambda c,g:1-(1-np.clip(c,0,1))*(1-np.clip(g,0,1));INKC=(18,10,28,255)
WHITE,YEL,LG=['#ffffff','#ffffff'],['#fff04a','#ffc400'],'font/luckiestguy.ttf'
class Kit:
    def __init__(s,W,D): s.W,s.H,s.u,s.D=W,W*9//16,W/1280,D;s.Y,s.X=np.mgrid[0:s.H,0:s.W]/s.u;os.makedirs(D,exist_ok=True)
    def render(s,page,groups,sub,scale=1,env={},pre='l'):   # one process per group of frames
        P=[subprocess.Popen(['node','render.mjs',page,g,str(s.W*scale),str(sub),s.D],env={**os.environ,'PNG':'1','PRE':pre,'Q':'&ink=1.7&lid=.085',**env},stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True) for g in groups]
        for p in P:
            o=p.communicate()[0]
            if 'ERR' in o or 'NOT READY' in o: print(o)
    def layer(s,n,pre='l'): i=Image.open(f'{s.D}/{pre}_{n:05d}.png').convert('RGB');return arr(i if i.size==(s.W,s.H) else i.resize((s.W,s.H),Image.BOX))
    def cut(s,b,w): d=(w-b).mean(2);return np.clip((1-d/max(d.max(),.5)-.25)/.5,0,1)      # the same picture on black and on white: where they agree there is somebody
    def blur(s,a,r): return arr(img(a).filter(ImageFilter.GaussianBlur(r*s.u)))
    def grow(s,a,r):                                # round, soft-edged dilation
        i=img(a);o=np.asarray(i).astype(float);R=r*s.u
        for R2,n in ((R,32),(R/2,16 if R>4 else 0)):
            for j in range(n): t=j/n*2*np.pi;o=np.maximum(o,np.asarray(i.transform(i.size,Image.AFFINE,(1,0,R2*np.cos(t),0,1,R2*np.sin(t)),Image.BILINEAR)).astype(float))
        return o/255
    def zoom(s,a,cx,cy,k0,k1,n=14):                 # radial motion blur: copies shrunk towards the middle
        o=0;i=img(a);cx,cy=cx*s.u,cy*s.u
        for j in range(n): k=1/(k0+(k1-k0)*j/(n-1));o=o+np.asarray(i.transform(i.size,Image.AFFINE,(k,0,cx*(1-k),0,k,cy*(1-k)),Image.BILINEAR)).astype(float)*(1-.6*j/n)
        return o/255/sum(1-.6*j/n for j in range(n))
    def clean(s,c,A):                               # tiny light specks on black cloth (masks) -> black, eyes and edges stay
        l=c.mean(2);i=img(c);m=arr(i.filter(ImageFilter.MedianFilter(int(5*s.u)|1)));b=s.grow(np.clip((l>.30)*A,0,1).astype(float),2.2);k=((m.mean(2)<.13)&(l>m.mean(2)+.015)&(b<.05)&(A>.9)).astype(float);return over(c,m,s.blur(s.grow(k,.7),.4))
    # flat layer, drawn 3x bigger
    def flat(s): s.q=3;s.k=s.u*3;s.fl=Image.new('RGBA',(s.W*3,s.H*3),(0,0,0,0));s.d=ImageDraw.Draw(s.fl);return s
    def poly(s,p,fill,w=0): p=[(x*s.k,y*s.k) for x,y in p];(s.d.line(p+p[:2],fill=INKC,width=int(w*s.k),joint='curve') if w else None);s.d.polygon(p,fill=fill)
    def drop(s,x,y,r,rot):
        t=np.linspace(0,2*np.pi,60);px=r*.62*np.sin(t)*np.sin(t/2)**1.6;py=-r*np.cos(t);co,si=np.cos(rot),np.sin(rot);s.poly([(x+a*co-b*si,y+a*si+b*co) for a,b in zip(px,py)],(104,206,255,255),8)
        cx,cy=x+(-.14*r)*co-(.42*r)*si,y+(-.14*r)*si+(.42*r)*co;k=s.k;s.d.ellipse([(cx-.11*r)*k,(cy-.16*r)*k,(cx+.11*r)*k,(cy+.16*r)*k],fill=(255,255,255,255))
    def star(s,x,y,R): s.poly([(x+np.sin(i*np.pi/4)*(R if i%2==0 else R*.20),y-np.cos(i*np.pi/4)*(R if i%2==0 else R*.20)) for i in range(8)],(255,253,225,255),7)
    def bubble(s,bx,by,br):
        b=Image.new('RGBA',s.fl.size,(0,0,0,0));e=ImageDraw.Draw(b);k=s.k;E=lambda x0,y0,x1,y1,c:e.ellipse([(bx+x0*br)*k,(by+y0*br)*k,(bx+x1*br)*k,(by+y1*br)*k],fill=c)
        E(-1.09,-1.09,1.09,1.09,INKC);E(-1,-1,1,1,(150,226,255,215));E(-.86,-.86,.93,.93,(196,240,255,205));E(-.62,-.66,-.12,-.22,(255,255,255,255));E(.34,.40,.56,.62,(255,255,255,235));s.fl.alpha_composite(b)
    def row(s,parts,x,y,S,rot,lw,font=LG,gap=0):    # one line made of parts [text, colours], middle at x,y -> list for words()
        f=ImageFont.truetype(font,1000);w=[f.getlength(t)*S/1000 for t,_ in parts];sp=S*(.30+gap);T=sum(w)+sp*(len(w)-1);L=[];a=x-T/2
        for (t,c),wi in zip(parts,w): m=a+wi/2;L.append([t,m,y-(m-x)*np.tan(rot*np.pi/180),S,rot,c,lw,font]);a+=wi+sp
        return L
    def words(s,L):                                 # every outline first, then every fill: neighbouring lines never cut into each other
        q,k=3,s.u*3;fl=Image.new('RGBA',(s.W*q,s.H*q),(0,0,0,0))
        for ps in (0,1):
            for t_,x,y,S,rot,fill,lw,font in L:
                f=ImageFont.truetype(font,int(S*k));t=Image.new('RGBA',fl.size,(0,0,0,0));e=ImageDraw.Draw(t);p=(x*k,y*k)
                if not ps:
                    for i in range(int(12*k),-1,-max(1,int(k))): e.text((p[0],p[1]+i),t_,font=f,anchor='mm',fill=INKC,stroke_width=int(lw*k),stroke_fill=INKC)
                else:
                    m=Image.new('L',fl.size,0);ImageDraw.Draw(m).text(p,t_,font=f,anchor='mm',fill=255);b=m.getbbox();yy=np.clip((np.arange(fl.size[1])-b[1])/(b[3]-b[1]),0,1)[:,None,None];col=(hx(fill[0])*(1-yy)+hx(fill[1])*yy)*255;t.paste(Image.fromarray(np.broadcast_to(col,(fl.size[1],fl.size[0],3)).astype('uint8')),(0,0),m)
                fl.alpha_composite(t.rotate(rot,Image.BICUBIC,center=p))
        return fl.resize((s.W,s.H),Image.LANCZOS)
