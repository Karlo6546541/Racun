"""5-second hand-inked cartoon test. Python -> SVG -> rsvg-convert -> Pillow/NumPy finish -> ffmpeg.
Original character: 'Dr. Orvel' (fictional chemist). Dramatised, not a real person."""
import numpy as np, math, os, sys, subprocess, shutil
from PIL import Image, ImageFilter, ImageFont, ImageDraw
W,H,FPS,DUR=1080,1920,30,5.0
NF=int(FPS*DUR)
INK='#170B08'; INK2='#4D140A'
COBALT='#3A52B8'; COBALT_D='#243587'; COBALT_DD='#18235E'
SALMON='#F2A27E'; SALMON_D='#D77A5C'
CREAM='#F7EAD0'; CREAM_D='#DDC9A4'; LILAC='#CFC3EE'; LILAC_D='#A99BD6'
GOLD='#E6B33F'; RED='#B7342B'; WOOD='#B3643E'; WOOD_L='#D98B55'; WOOD_D='#7E3F27'

# ---------------- ink engine ----------------
def cr(pts, closed=False, n=10):
    P=np.array(pts,float); m=len(P)
    if m<3:
        return P
    Q=np.vstack([P[-1],P,P[0],P[1]]) if closed else np.vstack([P[0],P,P[-1]])
    segs=m if closed else m-1; out=[]
    for i in range(segs):
        p0,p1,p2,p3=Q[i],Q[i+1],Q[i+2],Q[i+3]
        for t in np.linspace(0,1,n,endpoint=False):
            out.append(0.5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t*t+(-p0+3*p1-3*p2+p3)*t**3))
    if not closed: out.append(P[-1])
    return np.array(out)
def snoise(n,seed,scale=6):
    r=np.random.default_rng(seed); k=max(2,n//scale+2); v=r.standard_normal(k)
    return np.interp(np.linspace(0,k-1,n),np.arange(k),v)
def dpath(c,close=True):
    return 'M'+' L'.join(f'{x:.1f},{y:.1f}' for x,y in c)+('Z' if close else '')
def ink_dense(c,w,seed,closed,taper=(.2,.3),wob=.7):
    n=len(c)
    if n<3: return ''
    d=np.gradient(c,axis=0); L=np.hypot(d[:,0],d[:,1])+1e-9; nr=np.stack([-d[:,1]/L,d[:,0]/L],1)
    u=np.linspace(0,1,n)
    wid=w*0.5*np.clip(1+0.18*snoise(n,seed),.6,1.4)
    if not closed: wid=wid*np.minimum(1,np.minimum(u/taper[0]+.15,(1-u)/taper[1]+.15))
    j=wob*snoise(n,seed+101,4)
    A=c+nr*(wid+j)[:,None]; B=c-nr*(wid-j)[:,None]
    if closed: return dpath(A)+dpath(B[::-1])
    return dpath(np.vstack([A,B[::-1]]))
def ink(pts,w=4,seed=0,closed=False,taper=(.2,.3),col=INK,n=10):
    c=cr(pts,closed,n)
    return f'<path d="{ink_dense(c,w,seed,closed,taper)}" fill="{col}" fill-rule="evenodd"/>'
def fillp(pts,fill,extra='',n=8):
    return f'<path d="{dpath(cr(pts,True,n))}" fill="{fill}" {extra}/>'
def shape(pts,fill,w=4,seed=0,n=8):
    return fillp(pts,fill,n=n)+ink(pts,w,seed,True,n=n)
def limb(pts,w0,w1,fill,seed,w_ink=3.6,ink_edges=True):
    c=cr(pts,False,14); n=len(c); d=np.gradient(c,axis=0); L=np.hypot(d[:,0],d[:,1])+1e-9
    nr=np.stack([-d[:,1]/L,d[:,0]/L],1); u=np.linspace(0,1,n); w=((w0+(w1-w0)*u)/2)[:,None]
    A=c+nr*w; B=c-nr*w
    s=f'<path d="{dpath(np.vstack([A,B[::-1]]))}" fill="{fill}"/>'
    if ink_edges:
        s+=f'<path d="{ink_dense(A,w_ink,seed,False,(.1,.2))}" fill="{INK}"/><path d="{ink_dense(B,w_ink,seed+7,False,(.1,.2))}" fill="{INK}"/>'
    return s
def ticks(cx,cy,n,spread,ln,seed,ang=0.0,w=2.6,col=INK):
    r=np.random.default_rng(seed); s=''
    for i in range(n):
        x=cx+(r.random()-.5)*spread[0]; y=cy+(r.random()-.5)*spread[1]; a=ang+(r.random()-.5)*.8
        s+=ink([(x,y),(x+math.cos(a)*ln,y+math.sin(a)*ln)],w,seed+i,False,(.3,.5),col,n=4)
    return s
def rot(p,ang,sc,ox,oy):
    c,s=math.cos(ang),math.sin(ang); return (ox+sc*(p[0]*c-p[1]*s),oy+sc*(p[0]*s+p[1]*c))
def ease(x): x=min(1,max(0,x)); return x*x*(3-2*x)
def easeout(x): x=min(1,max(0,x)); return 1-(1-x)**3
def spring(tau): return 0.0 if tau<=0 else 1-math.exp(-9*tau)*math.cos(15*tau)
def lerp(a,b,t): return a+(b-a)*t

# ---------------- hands ----------------
def hand(x,y,ang,sc,curl,seed,fill=SALMON,thumb=0.3,flip=1):
    def T(p): return rot((p[0],p[1]*flip),ang,sc,x,y)
    s=''
    bases=[(40,-27),(42,-9),(42,9),(38,26)]; lens=[34,39,37,29]
    for i,(bx,by) in enumerate(bases):
        pts=[];px,py=bx,by;a=(i-1.5)*0.05
        pts.append(T((px,py)))
        for j,k in enumerate((1,1.25,1.4)):
            a+=curl*k*0.6
            L=lens[i]*(0.55 if j==0 else 0.42 if j==1 else 0.35)*1.25
            px+=L*math.cos(a); py+=L*math.sin(a); pts.append(T((px,py)))
        s+=limb(pts,19,14,fill,seed+i*13,3.0)
        tip=pts[-1]; s+=f'<ellipse cx="{tip[0]:.1f}" cy="{tip[1]:.1f}" rx="{6*sc:.1f}" ry="{4.5*sc:.1f}" fill="{CREAM}" transform="rotate({math.degrees(ang+a):.1f} {tip[0]:.1f} {tip[1]:.1f})"/>'
        k1=pts[1]; s+=ink([(k1[0]-3*sc,k1[1]-5*sc),(k1[0]+3*sc,k1[1]+5*sc)],2.4,seed+60+i,False)
    palm=[(-46,0),(-38,-30),(-4,-40),(32,-34),(46,-6),(42,28),(8,40),(-34,30)]
    s+=shape([T(p) for p in palm],fill,4.2,seed+99)
    s+=ink([T((10,-6)),T((28,4)),T((38,2))],2.6,seed+120,False)+ink([T((-6,10)),T((14,18))],2.4,seed+121,False)
    tp=[(-8,-34),(10,-56-10*thumb),(30,-70-30*thumb)];
    s+=limb([T(p) for p in tp],24,16,fill,seed+140,3.2)
    return s

def ik(S,Tg,L1,L2,bend):
    dx,dy=Tg[0]-S[0],Tg[1]-S[1]; d=math.hypot(dx,dy); d=max(abs(L1-L2)+2,min(d,L1+L2-2))
    a=math.atan2(dy,dx); A=math.acos(max(-1,min(1,(L1*L1+d*d-L2*L2)/(2*L1*d))))
    th=a+bend*A; E=(S[0]+L1*math.cos(th),S[1]+L1*math.sin(th)); Wr=(S[0]+d*math.cos(a),S[1]+d*math.sin(a))
    return E,Wr
def arm(S,Tg,bend,seed,sleeve=CREAM,cuff=COBALT):
    E,Wr=ik(S,Tg,250,240,bend)
    s=limb([S,E,Wr],96,74,sleeve,seed,4.2)
    # shadow plane on lower side of sleeve
    s+=limb([(S[0]+8,S[1]+14),(E[0]+6,E[1]+12),(Wr[0],Wr[1]+8)],30,22,LILAC,seed+3,0,False)
    # cuff
    dx,dy=Wr[0]-E[0],Wr[1]-E[1]; a=math.atan2(dy,dx)
    cp=[rot((-4,-40),a,1,*Wr),rot((20,-38),a,1,*Wr),rot((20,38),a,1,*Wr),rot((-4,40),a,1,*Wr)]
    s+=shape(cp,cuff,4,seed+9)
    return s,E,Wr,a

# ---------------- head ----------------
def eyepath(w,ho,s):
    return [(-w,0),(-w*.5,-ho),(0,-ho*1.08),(w*.5,-ho*.92),(w,0),(w*.5,ho*.78),(0,ho*.9),(-w*.5,ho*.78)]
def head(t,E):
    """E: dict of expression params. Local coordinates, centre of face = (0,0)."""
    shock=E['shock']; jaw=E['jaw']; blink=E['blink']; look=E['look']; smug=E['smug']
    jd=70*jaw
    face=[(0,-262),(130,-246),(214,-160),(240,-36),(232,62),(205,150),(150,232),(72,282+jd*.8),(0,300+jd),(-72,282+jd*.8),(-150,232),(-205,150),(-232,62),(-240,-36),(-214,-160),(-130,-246)]
    s=''
    # neck + ears
    s+=shape([(-100,200),(100,200),(112,380),(-112,380)],SALMON_D,4,11)
    for sd in (-1,1):
        s+=shape([(sd*226,-70),(sd*268,-62),(sd*276,10),(sd*250,58),(sd*226,40)],SALMON,4,20+sd)
        s+=ink([(sd*246,-40),(sd*258,-6),(sd*244,20)],2.8,30+sd)
    # face
    s+=fillp(face,SALMON,n=8)
    clip=f'<clipPath id="fc"><path d="{dpath(cr(face,True,8))}"/></clipPath>'
    s+=clip+f'<g clip-path="url(#fc)"><path d="M-300,-300 L-40,-300 L-80,-40 L-130,340 L-300,340Z" fill="{SALMON_D}"/>'
    s+=f'<path d="M150,-280 L300,-280 L300,330 L200,330 L220,40Z" fill="#F7B491" opacity=".7"/></g>'
    s+=ink(face,5.0,1,True,n=8)
    # cheeks, stubble, folds
    s+=ticks(-150,70,9,(60,80),9,200,0.9)+ticks(150,70,9,(60,80),9,210,2.2)
    s+=ticks(0,235+jd*.7,14,(150,40),6,220,0.2,2.2)
    s+=ink([(-170,100),(-150,150),(-100,176)],3,40)+ink([(170,100),(150,150),(100,176)],3,41)
    # forehead wrinkles (stronger when shocked)
    for k in range(3):
        y=-190+k*20-shock*14
        s+=ink([(-70,y),(0,y-6),(70,y)],2.6,50+k,False)
    # hair tufts
    for sd in (-1,1):
        s+=shape([(sd*212,-132),(sd*248,-156),(sd*278,-112),(sd*268,-52),(sd*234,-64)],CREAM_D,3.6,60+sd)
        s+=ticks(sd*252,-104,6,(30,50),12,70+sd,1.2*sd,2.2)
    # nose
    nose=[(-8,-72),(22,-58),(40,6),(66,56),(52,100),(12,112),(-34,96),(-40,66),(-14,24)]
    s+=fillp(nose,SALMON,n=8)+f'<g clip-path="none"><path d="{dpath(cr([(-14,24),(-40,66),(-34,96),(12,112),(30,60),(8,0)],True,8))}" fill="{SALMON_D}"/></g>'
    s+=ink(nose,4.4,3,True,n=8)+ink([(-18,92),(-6,100),(6,94)],2.8,4)+ticks(10,40,3,(24,30),5,5,1.0)
    # eyes
    ho=26+30*shock-12*(1-shock)*smug; ho=max(2.0,ho*(1-blink)); w=46
    for sd in (-1,1):
        cx,cy=sd*92,-46
        ep=[(cx+x,cy+y) for x,y in eyepath(w,ho,sd)]
        cid=f'ec{sd+1}'
        s+=f'<clipPath id="{cid}"><path d="{dpath(cr(ep,True,8))}"/></clipPath>'
        s+=fillp(ep,'#EDE6FA')
        px=cx+look[0]*(14-4*shock); py=cy+look[1]*(9)
        pr=max(5,14-6*shock)
        s+=f'<g clip-path="url(#{cid})"><circle cx="{px:.1f}" cy="{py:.1f}" r="{pr*2.0:.1f}" fill="{LILAC_D}" opacity=".5"/><circle cx="{px:.1f}" cy="{py:.1f}" r="{pr:.1f}" fill="{INK}"/><circle cx="{px-4:.1f}" cy="{py-5:.1f}" r="3.4" fill="{CREAM}"/></g>'
        # hooded lid when smug
        lidh=(1-shock)*smug*16
        top=[(x,y+lidh*(1-abs(x-cx)/w*0.3)-0) for x,y in ep[:5]]
        s+=ink([(cx-w-4,cy-2),(cx-w*.5,cy-ho-lidh*.2),(cx,cy-ho*1.1-lidh*.1),(cx+w*.5,cy-ho*.95),(cx+w+4,cy-2)],6.2,80+sd,False,(.15,.2))
        s+=ink(ep,3.0,90+sd,True,n=6)
        s+=ink([(cx-w*.8,cy-ho-20-8*shock),(cx,cy-ho-26-10*shock),(cx+w*.8,cy-ho-18-8*shock)],2.8,100+sd,False)
        s+=ink([(cx-w*.7,cy+ho+16),(cx,cy+ho+28),(cx+w*.7,cy+ho+14)],2.8,110+sd,False)+ink([(cx-w*.4,cy+ho+34),(cx+w*.3,cy+ho+38)],2.2,115+sd,False)
        # glasses
        ring=[(cx+78*math.cos(a)+2.5*math.sin(a*3+sd),cy+76*math.sin(a)) for a in np.linspace(0,2*math.pi,18,endpoint=False)]
        s+=fillp(ring,'#ffffff',extra='opacity=".14"',n=6)+ink(ring,5.2,120+sd,True,n=6)
        s+=ink([(cx-40,cy-52),(cx-6,cy-66)],2.4,125+sd,False,(.3,.5),'#ffffff')
    s+=ink([(-16,-52),(0,-62),(16,-52)],4,130,False)
    s+=ink([(-170,-60),(-230,-70),(-258,-52)],4,131,False)+ink([(170,-60),(230,-70),(258,-52)],4,132,False)
    # brows
    for sd in (-1,1):
        r=(14+10*(sd<0)*smug+48*shock)
        pts=[(sd*20,-122-r*.55),(sd*84,-148-r),(sd*152,-132-r*.7+ (0 if sd>0 else 0))]
        s+=ink(pts,24,140+sd,False,(.15,.45),INK2)+ticks(sd*88,-146-r,8,(110,12),10,150+sd,0.0,2.4,INK2)
    # mouth
    my=132; opn=jaw*108
    if opn>6:
        mp=[(-84,my),(-40,my+4),(0,my+6),(40,my+4),(84,my),(76,my+opn*.7),(30,my+opn),(-30,my+opn),(-76,my+opn*.7)]
        s+=fillp(mp,INK2,n=8)
        s+=f'<clipPath id="mc"><path d="{dpath(cr(mp,True,8))}"/></clipPath><g clip-path="url(#mc)">'
        s+=f'<rect x="-90" y="{my}" width="180" height="{min(40,opn*.5):.0f}" fill="{CREAM}"/>'
        s+=ticks(0,my+min(40,opn*.5),6,(130,4),5,160,1.57,2,INK)
        s+=f'<ellipse cx="0" cy="{my+opn*.9:.0f}" rx="50" ry="{opn*.38:.0f}" fill="{SALMON_D}"/></g>'
        s+=ink(mp,4.2,161,True,n=8)
        s+=ink([(-86,my+6),(-60,my+opn*.9+10),(0,my+opn+16),(60,my+opn*.9+10),(86,my+6)],5,162,False,(.2,.2),SALMON_D)
    else:
        s+=ink([(-88,my-4),(-40,my+16),(0,my+18),(40,my+16),(88,my-4)],5,170,False)
        s+=ink([(-100,my-16),(-90,my-2)],3,171,False)+ink([(100,my-16),(90,my-2)],3,172,False)
    # moustache
    mu=[(-4,82),(70,76),(140,100),(166,150),(110,134),(44,112),(0,118),(-44,112),(-110,134),(-166,150),(-140,100),(-70,76)]
    s+=fillp(mu,'#5A2418',n=8)+ink(mu,5,180,True,n=8)+ticks(0,110,22,(250,36),16,181,0.2,2.4,'#2a0e08')
    # chin dimple
    s+=ink([(-12,262+jd),(8,268+jd)],2.8,190,False)
    return s,jd

# ---------------- set ----------------
def bg_layer(t):
    s=f'<rect x="-500" y="-500" width="2080" height="3000" fill="{COBALT_D}"/>'
    for r in range(-6,36):
        y=r*70; off=(r%2)*55
        for x in range(-500,1580,110):
            s+=f'<path d="M{x+off},{y} l78,0" stroke="{COBALT_DD}" stroke-width="3" opacity=".55" fill="none"/>'
    # warm light patch with firm diagonal edge
    s+=f'<path d="M420,-200 L1300,-200 L1300,1500 L120,1500Z" fill="{GOLD}" opacity=".16"/>'
    s+=f'<path d="M560,-200 L1300,-200 L1300,1500 L330,1500Z" fill="{SALMON}" opacity=".10"/>'
    # window with moon
    win=[(760,640),(760,300),(800,214),(880,170),(960,214),(1000,300),(1000,640)]
    s+=shape(win,COBALT_DD,5,300)
    s+=f'<circle cx="884" cy="330" r="86" fill="{LILAC}" opacity=".35"/><circle cx="884" cy="330" r="56" fill="{CREAM}"/>'
    s+=ticks(872,322,10,(60,60),8,310,0.8,2.2,CREAM_D)
    s+=ink([(880,170),(880,640)],5,301)+ink([(760,420),(1000,420)],5,302)
    # shelf with bottles
    s+=shape([(-40,586),(430,578),(432,616),(-40,624)],WOOD_L,4,320)
    for i,(x,h,c) in enumerate([(30,150,GOLD),(120,190,RED),(220,130,LILAC),(320,170,CREAM)]):
        s+=shape([(x,586),(x,586-h),(x+16,586-h-26),(x+44,586-h-26),(x+60,586-h),(x+60,586)],c,4,330+i)
        s+=shape([(x+14,586-h-26),(x+46,586-h-26),(x+44,586-h-46),(x+16,586-h-46)],WOOD_D,3.4,340+i)
        s+=ticks(x+30,586-h*.45,3,(26,30),8,350+i,1.0,2.0)
    return s
def fg_layer(t):
    f='<defs><filter id="bl" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="16"/></filter></defs>'
    s=f'<g filter="url(#bl)"><path d="M880,1900 L860,1560 L910,1500 L1010,1500 L1060,1560 L1040,1900Z" fill="{COBALT_DD}" opacity=".95"/><path d="M890,1700 L1030,1700 L1040,1900 L880,1900Z" fill="{GOLD}" opacity=".7"/></g>'
    return f+s

def stage_layer(t,P):
    s=''
    # board on wall (left)
    s+=shape([(96,740),(420,730),(430,1060),(90,1070)],WOOD_L,5,400)+shape([(124,766),(396,758),(404,1034),(120,1044)],CREAM_D,3.6,401)
    s+=ticks(260,900,24,(250,240),12,402,1.4,2.2,WOOD_D)
    return s

def draw_scene(t):
    """returns (svg_inner for stage, params)"""
    # ----- expression timeline
    t0=3.0
    sh=min(1.25,spring(t-t0)) if t>=t0 else 0.0
    shock=min(1.0,max(0.0,sh)); over=max(0.0,sh-1.0)
    blink=0.0
    for b in (1.40,4.25):
        d=(t-b)/0.17
        if 0<d<1: blink=math.sin(d*math.pi)
    smug=1.0-ease((t-2.9)/0.2)
    jaw=min(1.2,0.95*sh) if t>=t0 else 0.0
    # gaze: beaker (right), then board (left) before reveal
    if t<1.2: look=(0.9,0.5)
    elif t<2.5: look=(lerp(0.9,-0.9,ease((t-1.2)/0.3)),0.2)
    else: look=(-0.9,0.6) if t<t0 else (0,0)
    E=dict(shock=shock,jaw=jaw,blink=blink,look=look,smug=smug)
    # ----- head motion
    breath=math.sin(t*3.0)*5
    recoil=sh
    hx=540+14*recoil+math.sin(t*1.7)*3; hy=700+breath-16*recoil
    hrot=-4.5*recoil+math.sin(t*1.3)*1.2+(2.5 if t<t0 else 0)
    hs=0.84*(1+0.03*recoil)
    return E,(hx,hy,hrot,hs),breath,sh

def beaker(t,stirt):
    s='<g transform="translate(100,0)">'
    liq=[(738,1040),(862,1040),(846,1186),(754,1186)]
    s+=fillp([(724,960),(876,960),(860,1190),(740,1190)],'#EFE8F8',n=4)
    s+=fillp(liq,GOLD,n=3)+ticks(800,1110,10,(90,100),10,500,0.4,2.2,'#9A6A18')
    for i in range(5):
        by=1170-((t*70+i*47)%130); s+=f'<circle cx="{770+i*17+4*math.sin(t*4+i):.1f}" cy="{by:.1f}" r="{5+i%3*2}" fill="{CREAM}" stroke="{INK}" stroke-width="2.2"/>'
    s+=ink([(724,960),(740,1190),(860,1190),(876,960)],5,501,False)+ink([(716,960),(884,960)],5,502,False)
    s+=ink([(742,1000),(752,1160)],3,503,False,(.3,.3),'#ffffff')
    return s+'</g>'

def paper(t):
    # peel then fall then lie on bench
    top=(262,806)
    s=''
    pw,ph=128,190
    if t<2.55:
        pts=[(top[0]-pw/2,top[1]),(top[0]+pw/2,top[1]),(top[0]+pw/2,top[1]+ph),(top[0]-pw/2,top[1]+ph)]
        s+=shape(pts,'#FFFDF4',4,600)+ticks(262,900,6,(80,100),70,601,0.0,2.0,'#BBAE90')
    elif t<3.0:
        a=ease((t-2.55)/0.45)*52
        ang=math.radians(a); ox,oy=top[0]-pw/2,top[1]
        pts=[rot(p,ang,1,ox,oy) for p in [(0,0),(pw,0),(pw,ph),(0,ph)]]
        s+=shape(pts,'#FFFDF4',4,600)
    else:
        tau=t-3.0; ground=1168
        a0=math.radians(52)
        y=806+ph/2+0.5*2400*tau*tau; x=top[0]-30+34*math.sin(tau*7)
        cy=min(y,ground); land=y>=ground
        ang=math.radians(52+120*min(tau,0.56)) if not land else math.radians(168)
        if land:
            sq=0.28; pts=[(x-70,cy-8),(x+70,cy-14),(x+78,cy+24),(x-62,cy+30)]
            s+=shape(pts,'#FFFDF4',4,600)
        else:
            pts=[rot(p,ang,1,x,cy) for p in [(-pw/2,-ph/2),(pw/2,-ph/2),(pw/2,ph/2),(-pw/2,ph/2)]]
            s+=shape(pts,'#FFFDF4',4,600)
    return s

def frame_svg(t):
    E,(hx,hy,hrot,hs),breath,sh=draw_scene(t)
    # camera
    if t<2.95: z=0.88+0.12*ease(t/2.95)
    else: z=1.0+0.22*easeout((t-2.95)/0.30)+0.04*max(0,(t-3.25))/1.75
    px=-34*ease(t/5.0); py=-14*ease(t/5.0)
    pvx,pvy=540,880
    def cam(zf,pf): return f'translate({pvx},{pvy}) scale({zf:.4f}) translate({-pvx},{-pvy}) translate({px*pf:.2f},{py*pf:.2f})'
    zb=1+(z-1)*0.5; zf=1+(z-1)*1.45
    svg=f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">'
    svg+=f'<g transform="{cam(zb,0.45)}">{bg_layer(t)}</g>'
    st=f'<g transform="{cam(z,1.0)}">'
    st+='<g transform="translate(0,150)">'
    st+=stage_layer(t,None)
    # torso (global)
    ty=breath*0.6
    torso=[(150,1060+ty),(236,960+ty),(410,914+ty),(540,938+ty),(670,914+ty),(844,960+ty),(930,1060+ty),(950,1320),(130,1320)]
    # arms behind/in front
    # left hand (viewer-left) pressing paper then pulled away, then raised in shock
    if t<2.5: Lt=(262,892)
    elif t<3.0: Lt=(lerp(262,330,ease((t-2.5)/0.5)),lerp(892,1010,ease((t-2.5)/0.5)))
    else: Lt=(lerp(330,300,ease((t-3.0)/0.3)),lerp(1010,830,easeout((t-3.0)/0.3))-14*max(0,sh-1))
    # right hand stirring then raised
    if t<3.0:
        wt=t*9.0; Rt=(900+26*math.cos(wt),936+10*math.sin(wt))
    else:
        k=easeout((t-3.0)/0.3); Rt=(lerp(926,880,k),lerp(936,830,k))
    # Draw order: torso, shirt, tie, coat, arms, hands
    st+=shape(torso,CREAM,5,700)
    st+=f'<clipPath id="tc"><path d="{dpath(cr(torso,True,8))}"/></clipPath><g clip-path="url(#tc)"><path d="M120,900 L520,900 L470,1340 L120,1340Z" fill="{LILAC}" opacity=".8"/></g>'
    st+=shape([(470,918+ty),(610,918+ty),(560,1120),(540,1160),(520,1120)],COBALT,4.4,701)
    st+=shape([(500,950+ty),(540,1000+ty),(580,950+ty),(560,1010+ty),(552,1150),(540,1176),(528,1150),(520,1010+ty)],RED,4,702)
    st+=ink([(430,914+ty),(470,1100),(520,1130)],4.6,703)+ink([(650,914+ty),(610,1100),(560,1130)],4.6,704)
    st+=ticks(300,1080,10,(200,140),14,705,1.2,2.4,LILAC_D)
    # head
    hsvg,jd=head(t,E)
    st+=f'<g transform="translate({hx:.1f},{hy:.1f}) rotate({hrot:.2f}) scale({hs:.3f})">{hsvg}</g>'
    # bench & props
    bench=[(-400,1190),(1480,1190),(1480,1260),(-400,1260)]
    # beaker + spoon (spoon in hand until reveal)
    if t<3.0: sp=((Rt[0],Rt[1]+6),(904,1130))
    else: sp=((978,930),(904,1130))
    st+=beaker(t,0)
    st+=ink([sp[0],sp[1]],12,720,False,(.1,.4),WOOD_D)+ink([sp[0],sp[1]],5,721,False,(.1,.4),INK)
    # arms
    a1,E1,W1,ang1=arm((330,975+ty),Lt,-1,730)
    a2,E2,W2,ang2=arm((780,975+ty),Rt,+1,740)
    st+=a1+a2
    # paper behind left hand
    st+=paper(t)
    # hands
    pressing=t<2.5
    st+=hand(W1[0]+6,W1[1]-10,ang1 if not pressing else -1.45,1.2,0.15 if pressing else 0.35+0.4*min(1,sh),760,SALMON,0.5,1)
    st+=hand(W2[0]-2,W2[1],ang2-0.2 if t<3.0 else ang2+0.4,1.2,1.5 if t<3.0 else 0.25,780,SALMON,0.2,-1)
    # bench over everything lower
    st+=shape([(-400,1190),(1480,1190),(1480,1920),(-400,1920)],WOOD,5,800)
    st+=f'<path d="M-400,1190 L1480,1190 L1480,1262 L-400,1262Z" fill="{WOOD_L}"/>'+ink([(-400,1262),(1480,1262)],4.4,801)+ink([(-400,1190),(1480,1190)],5,802)
    for x in range(-300,1500,220): st+=ink([(x,1262),(x+6,1920)],3.6,810+x//220,False)
    st+=ticks(540,1500,40,(1500,420),16,820,0.1,2.2,WOOD_D)
    st+='</g></g>'
    # fix: paper landing is on top of bench surface -> redraw if landed
    if t>=3.0:
        tau=t-3.0
        y=806+95+0.5*2400*tau*tau
        if y>=1168:
            x=262-30+34*math.sin(tau*7)
            st+=f'<g transform="translate(0,150)">{shape([(x-70,1166),(x+70,1160),(x+78,1196),(x-62,1202)],"#FFFDF4",4,600)}</g>'
    svg+=st
    svg+=f'<g transform="{cam(zf,1.5)}">{fg_layer(t)}</g>'
    svg+='</svg>'
    return svg

# ---------------- finishing & captions ----------------
CAPS=[(0.15,0.95,'HE WANTED'),(0.95,1.75,'THE STRONGEST'),(1.75,2.45,'GLUE...'),(2.55,3.25,'BUT IT'),(3.25,4.0,'BARELY'),(4.0,5.0,'STUCK.')]
_rng=np.random.default_rng(7)
def _mottle():
    r=np.random.default_rng(3); g=r.standard_normal((H//48+2,W//48+2)).astype(np.float32)
    im=Image.fromarray(((g-g.min())/(g.max()-g.min())*255).astype(np.uint8)).resize((W,H),Image.BICUBIC).filter(ImageFilter.GaussianBlur(24))
    a=np.asarray(im).astype(np.float32)/255-0.5; return a*2
MOT=_mottle()
yy,xx=np.mgrid[0:H,0:W].astype(np.float32); VIG=1-0.30*(((xx-W/2)/(W*0.62))**2+((yy-H/2)/(H*0.62))**2)
VIG=np.clip(VIG,0.55,1)[...,None]
LIFT=np.array([0.070,0.035,0.024],np.float32)
def finish(img,fi):
    im=img.filter(ImageFilter.GaussianBlur(0.8)).filter(ImageFilter.UnsharpMask(radius=5,percent=60,threshold=2))
    a=np.asarray(im).astype(np.float32)/255
    a*=(1+0.045*MOT[...,None])
    a[...,0]=np.roll(a[...,0],1,axis=1); a[...,2]=np.roll(a[...,2],-1,axis=1)
    lum=a.mean(2); br=np.clip((lum-0.70)/0.30,0,1)[...,None]
    bl=Image.fromarray((br*a*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(24))
    a=a+0.30*np.asarray(bl).astype(np.float32)/255
    a=a*np.array([1.04,1.0,0.94],np.float32)
    a=LIFT+(1-LIFT)*np.clip(a,0,1)
    a=a*VIG
    g=np.random.default_rng(fi+1000).normal(0,0.016,(H,W,1)).astype(np.float32)
    a=np.clip(a+g,0,1)
    return Image.fromarray((a*255).astype(np.uint8))
FONT=ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf',132)
def captions(img,t,fi):
    for a,b,txt in CAPS:
        if a<=t<b:
            k=min(1,(t-a)/(3/FPS))
            layer=Image.new('RGBA',img.size,(0,0,0,0)); d=ImageDraw.Draw(layer)
            fs=118
            while True:
                f=ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf',fs); bb=d.textbbox((0,0),txt,font=f,stroke_width=12); tw=bb[2]-bb[0]
                if tw<=900: break
                fs-=4
            x=(W-tw)//2-bb[0]; y=1480
            d.text((x,y),txt,font=f,fill=(255,226,26,int(255*(0.35+0.65*k))),stroke_width=12,stroke_fill=(23,11,8,int(255*(0.35+0.65*k))))
            img=Image.alpha_composite(img.convert('RGBA'),layer).convert('RGB')
    return img
def render_frame(i,out):
    t=i/FPS
    svg=frame_svg(t)
    p=f'{out}/f{i:04d}'
    open(p+'.svg','w').write(svg)
    subprocess.run(['rsvg-convert','-w',str(W),'-h',str(H),'-o',p+'.png',p+'.svg'],check=True)
    img=Image.open(p+'.png').convert('RGB')
    img=finish(img,i); img=captions(img,t,i)
    img.save(p+'.jpg',quality=95); os.remove(p+'.png')
    if i not in (30,87,138): os.remove(p+'.svg')
if __name__=='__main__':
    out=sys.argv[1]; a,b=int(sys.argv[2]),int(sys.argv[3]); os.makedirs(out,exist_ok=True)
    for i in range(a,b): render_frame(i,out)
