"""30 s hand-inked cartoon: dramatised iPhone keynote. Reuses the ink engine from toon5.py."""
import sys,os,math,subprocess
import numpy as np
from PIL import Image,ImageFilter,ImageFont,ImageDraw
import toon5
from toon5 import *
FPS=30; DUR=30.0; NF=int(FPS*DUR)
TURTLE='#241C3F'; TURTLE_L='#3A2F63'; DARK='#0B1030'; SKY='#111A4A'
HAIR_G='#B9B1CC'; HAIR_B='#5A2418'

def lt(c,f=.2):
    c=c.lstrip('#'); return '#%02X%02X%02X'%tuple(int(int(c[i:i+2],16)*(1-f)+255*f) for i in (0,2,4))
def dk(c,f=.8):
    c=c.lstrip('#'); return '#%02X%02X%02X'%tuple(int(int(c[i:i+2],16)*f) for i in (0,2,4))
def rrect(x0,y0,x1,y1,r=26):
    xm,ym=(x0+x1)/2,(y0+y1)/2
    return [(x0+r,y0),(xm,y0),(x1-r,y0),(x1,y0+r),(x1,ym),(x1,y1-r),(x1-r,y1),(xm,y1),(x0+r,y1),(x0,y1-r),(x0,ym),(x0,y0+r)]
def arm30(S,Tg,bend,seed,sleeve,shadow):
    E,Wr=ik(S,Tg,250,240,bend)
    sl=sleeve
    s=limb([S,E,Wr],92,72,sl,seed,6.0)+ticks(E[0],E[1],5,(40,20),14,seed+5,1.0,2.4,shadow)
    a=math.atan2(Wr[1]-E[1],Wr[0]-E[0])
    cp=[rot((-6,-44),a,1,*Wr),rot((24,-42),a,1,*Wr),rot((24,42),a,1,*Wr),rot((-6,44),a,1,*Wr)]
    cap=[(S[0]+56*math.cos(t_),S[1]+56*math.sin(t_)) for t_ in np.linspace(0,2*math.pi,12,endpoint=False)]
    sd=1 if S[0]>0 else -1
    s=s+fillp(cap,sleeve,n=8)+ink([(S[0]+sd*52,S[1]+60),(S[0]+sd*56,S[1]-10),(S[0]+sd*28,S[1]-48)],5.5,seed+11,False)
    return s+shape(cp,lt(sleeve,.22),5,seed+9),E,Wr,a
def hand2(x,y,ang,sc,curls,seed,fill=SALMON,thumb=0.3,flip=1):
    def T(p): return rot((p[0],p[1]*flip),ang,sc,x,y)
    s=''; bases=[(40,-27),(42,-9),(42,9),(38,26)]; lens=[30,35,33,26]
    for i,(bx,by) in enumerate(bases):
        pts=[];px,py=bx,by;a=(i-1.5)*0.05; pts.append(T((px,py)))
        for j,k in enumerate((1,1.25,1.4)):
            a+=curls[i]*k*0.6; L=lens[i]*(0.55 if j==0 else 0.42 if j==1 else 0.35)*1.25
            px+=L*math.cos(a); py+=L*math.sin(a); pts.append(T((px,py)))
        s+=limb(pts,29,22,fill,seed+i*13,3.4)
        tip=pts[-1]; s+=f'<ellipse cx="{tip[0]:.1f}" cy="{tip[1]:.1f}" rx="{6*sc:.1f}" ry="{4.5*sc:.1f}" fill="{CREAM}" transform="rotate({math.degrees(ang+a):.1f} {tip[0]:.1f} {tip[1]:.1f})"/>'
        k1=pts[1]; s+=ink([(k1[0]-3*sc,k1[1]-5*sc),(k1[0]+3*sc,k1[1]+5*sc)],2.4,seed+60+i,False)
    palm=[(-50,0),(-44,-34),(-6,-46),(34,-40),(52,-8),(48,32),(8,46),(-40,34)]
    s+=shape([T(p) for p in palm],fill,4.2,seed+99)
    s+=ink([T((10,-6)),T((28,4)),T((38,2))],2.6,seed+120,False)+ink([T((-6,10)),T((14,18))],2.4,seed+121,False)
    tp=[(-8,-34),(10,-56-10*thumb),(30,-70-30*thumb)]
    s+=limb([T(p) for p in tp],34,24,fill,seed+140,3.4)
    return s

def head2(E,who):
    shock=E.get('shock',0); jaw=E.get('jaw',0); blink=E.get('blink',0); look=E.get('look',(0,0)); smug=E.get('smug',0)
    sk=who.get('skin',SALMON); skd=who.get('skin_d',SALMON_D); jd=70*jaw; uid=who.get('id','a')
    face=[(0,-262),(130,-246),(214,-160),(240,-36),(232,62),(205,150),(150,232),(72,282+jd*.8),(0,300+jd),(-72,282+jd*.8),(-150,232),(-205,150),(-232,62),(-240,-36),(-214,-160),(-130,-246)]
    s=''
    if who.get('neck',True): s+=shape([(-100,200),(100,200),(112,380),(-112,380)],skd,4,11)
    for sd in (-1,1):
        s+=shape([(sd*226,-70),(sd*268,-62),(sd*276,10),(sd*250,58),(sd*226,40)],sk,4,20+sd)+ink([(sd*246,-40),(sd*258,-6),(sd*244,20)],2.8,30+sd)
        if who.get('earring') and sd==1: s+=shape([(250,40),(262,70),(246,96),(236,70)],GOLD,3.4,35)
    hh=who.get('hair'); hcc=who.get('hair_c',HAIR_G)
    if hh=='bob':
        s+=shape([(-250,-120),(-262,40),(-250,200),(-200,300),(-120,300),(-170,100),(0,-300),(170,100),(120,300),(200,300),(250,200),(262,40),(250,-120),(180,-250),(0,-310),(-180,-250)],hcc,4.4,340)
    s+=fillp(face,sk,n=8)
    s+=f'<clipPath id="fc{uid}"><path d="{dpath(cr(face,True,8))}"/></clipPath><g clip-path="url(#fc{uid})"><path d="M-300,-300 L-40,-300 L-80,-40 L-130,340 L-300,340Z" fill="{skd}"/><path d="M150,-280 L300,-280 L300,330 L200,330 L220,40Z" fill="#F7B491" opacity=".6"/>'
    if who.get('beard'): s+=f'<path d="M-260,60 Q-120,120 0,128 Q120,120 260,60 L260,400 L-260,400Z" fill="#7C4A44" opacity=".42"/>'
    s+='<ellipse cx="-142" cy="78" rx="52" ry="34" fill="#F0604F" opacity=".30"/><ellipse cx="142" cy="78" rx="52" ry="34" fill="#F0604F" opacity=".30"/>'
    if who.get('stubble'):
        rg=np.random.RandomState(7)
        for _ in range(520):
            px_=rg.uniform(-190,190); py_=rg.uniform(110,300)
            if abs(px_)<70 and py_<190: continue
            s+=f'<circle cx="{px_:.0f}" cy="{py_+jd*.6:.0f}" r="{rg.uniform(1.6,3.2):.1f}" fill="#3A1C1C" opacity=".55"/>'
    s+='</g>'+ink(face,5.0,1,True,n=8)
    s+=ticks(-150,70,9,(60,80),9,200,0.9)+ticks(150,70,9,(60,80),9,210,2.2)
    if who.get('beard'): s+=ticks(0,200+jd*.5,46,(300,150),7,221,0.3,2.2)+ticks(-130,150,18,(80,120),7,222,0.6,2.2)+ticks(130,150,18,(80,120),7,223,2.5,2.2)
    else: s+=ticks(0,235+jd*.7,6,(150,40),6,220,0.2,2.0)
    s+=ink([(-170,100),(-150,150),(-100,176)],3,40)+ink([(170,100),(150,150),(100,176)],3,41)
    for k in range(3):
        y=-190+k*20-shock*14; s+=ink([(-70,y),(0,y-6),(70,y)],2.6,50+k,False)
    # hair
    h=who.get('hair'); hc=who.get('hair_c',HAIR_G)
    if h=='short':
        hp=[(-214,-120),(-196,-210),(-120,-262),(0,-300),(120,-262),(196,-210),(214,-120),(180,-150),(140,-205),(70,-222),(10,-196),(-60,-222),(-130,-196),(-176,-150)]
        s+=shape(hp,hc,4.2,300)+ticks(0,-250,14,(300,40),22,310,0.1,2.4)
    if h=='curly':
        for i,a in enumerate(np.linspace(math.radians(150),math.radians(390),11)):
            cx,cy=268*math.cos(a)*1.02,-170+262*math.sin(a)*0.92-30
            ring=[(cx+96*math.cos(b),cy+96*math.sin(b)) for b in np.linspace(0,2*math.pi,10,endpoint=False)]
            s+=shape(ring,hc,4,320+i)
        s+=shape([(-232,-120),(-200,-250),(0,-290),(200,-250),(232,-120),(190,-170),(100,-220),(0,-210),(-100,-220),(-190,-170)],hc,4,330)+ticks(0,-230,16,(320,60),16,331,0.2,2.4,INK2)
    if h=='bob':
        fr=[(-236,-110),(-210,-236),(-110,-296),(30,-310),(150,-270),(222,-190),(236,-110),(214,-40),(150,-120),(60,-176),(-30,-186),(-110,-150),(-180,-60),(-216,-20)]
        s+=shape(fr,hc,4.4,350)+ticks(-20,-290,12,(260,40),20,351,0.1,2.4,INK2)
        s+=ink([(-190,-230),(-80,-282),(60,-290),(150,-262)],7,352,False,(.2,.3),'#B5502F')
        s+=shape([(120,-296),(176,-330),(226,-300),(190,-262)],'#E6B33F',3.6,353)
    if h=='pomp':
        pp=[(-224,-110),(-210,-230),(-130,-330),(10,-400),(170,-370),(250,-280),(222,-150),(214,-110),(170,-170),(90,-230),(-10,-240),(-100,-216),(-176,-160)]
        s+=shape(pp,hc,4.4,360)+ticks(20,-360,16,(300,60),24,361,0.1,2.6,'#0E0604')
        s+=ink([(-150,-290),(-20,-370),(120,-350)],7,362,False,(.2,.3),'#6B4A3E')
    # nose
    nose=[(-8,-72),(22,-58),(40,6),(66,56),(52,100),(12,112),(-34,96),(-40,66),(-14,24)]
    if who.get('nose_small'): nose=[(-6,-60),(16,-48),(30,0),(46,40),(34,74),(8,84),(-26,72),(-30,50),(-10,18)]
    s+=fillp(nose,sk,n=8)+f'<path d="{dpath(cr([(-14,24),(-40,66),(-34,90),(12,106),(30,60),(8,0)],True,8))}" fill="{skd}"/>'+ink(nose,4.4,3,True,n=8)+ink([(-18,88),(-6,96),(6,90)],2.8,4)
    # eyes
    ho=26+30*shock-12*(1-shock)*smug; ho=max(2.0,ho*(1-blink)); w=46
    for sd in (-1,1):
        cx,cy=sd*92,-46; ep=[(cx+x,cy+y) for x,y in eyepath(w,ho,sd)]; cid=f'e{uid}{sd+1}'
        s+=f'<clipPath id="{cid}"><path d="{dpath(cr(ep,True,8))}"/></clipPath>'+fillp(ep,'#EDE6FA')
        px=cx+look[0]*(14-4*shock); py=cy+look[1]*9; pr=max(5,14-6*shock)
        s+=f'<g clip-path="url(#{cid})"><circle cx="{px:.1f}" cy="{py:.1f}" r="{pr*2:.1f}" fill="{LILAC_D}" opacity=".5"/><circle cx="{px:.1f}" cy="{py:.1f}" r="{pr:.1f}" fill="{INK}"/><circle cx="{px-4:.1f}" cy="{py-5:.1f}" r="3.4" fill="{CREAM}"/></g>'
        lidh=(1-shock)*smug*16
        s+=ink([(cx-w-4,cy-2),(cx-w*.5,cy-ho-lidh*.2),(cx,cy-ho*1.1-lidh*.1),(cx+w*.5,cy-ho*.95),(cx+w+4,cy-2)],6.2,80+sd,False,(.15,.2))+ink(ep,3.0,90+sd,True,n=6)
        if who.get('lashes'): s+=ink([(cx-w*.9,cy-ho*.6),(cx-w-14,cy-ho-8)],3.4,95+sd,False)+ink([(cx+w*.9,cy-ho*.6),(cx+w+14,cy-ho-8)],3.4,96+sd,False)
        s+=ink([(cx-w*.8,cy-ho-20-8*shock),(cx,cy-ho-26-10*shock),(cx+w*.8,cy-ho-18-8*shock)],2.8,100+sd,False)+ink([(cx-w*.7,cy+ho+16),(cx,cy+ho+28),(cx+w*.7,cy+ho+14)],2.8,110+sd,False)
        if who.get('glasses'):
            gw=who.get('glass_w',4.0); ring=[(cx+78*math.cos(a)+2.2*math.sin(a*3+sd),cy+76*math.sin(a)) for a in np.linspace(0,2*math.pi,18,endpoint=False)]
            s+=fillp(ring,'#ffffff',extra='opacity=".12"',n=6)+ink(ring,gw,120+sd,True,n=6)+ink([(cx-40,cy-52),(cx-6,cy-66)],2.4,125+sd,False,(.3,.5),'#ffffff')
    if who.get('glasses'): s+=ink([(-16,-52),(0,-62),(16,-52)],3.6,130,False)+ink([(-170,-60),(-230,-70),(-258,-52)],3.6,131,False)+ink([(170,-60),(230,-70),(258,-52)],3.6,132,False)
    # brows
    bl,br=E.get('brow',(0,0)); bc=who.get('brow_c',INK2)
    for sd,bb in ((-1,bl),(1,br)):
        r=14+bb+48*shock+10*(sd<0)*smug
        pts=[(sd*20,-122-r*.55),(sd*84,-148-r),(sd*152,-132-r*.7)]
        s+=ink(pts,24,140+sd,False,(.15,.45),bc)+ticks(sd*88,-146-r,8,(110,12),10,150+sd,0.0,2.4,bc)
    # mouth
    my=132; opn=jaw*108; mouche=who.get('mouche',False)
    if opn>6:
        mp=[(-84,my),(-40,my+4),(0,my+6),(40,my+4),(84,my),(76,my+opn*.7),(30,my+opn),(-30,my+opn),(-76,my+opn*.7)]
        s+=fillp(mp,INK2,n=8)+f'<clipPath id="mc{uid}"><path d="{dpath(cr(mp,True,8))}"/></clipPath><g clip-path="url(#mc{uid})"><rect x="-90" y="{my}" width="180" height="{min(40,opn*.5):.0f}" fill="{CREAM}"/>{ticks(0,my+min(40,opn*.5),6,(130,4),5,160,1.57,2,INK)}<ellipse cx="0" cy="{my+opn*.9:.0f}" rx="50" ry="{opn*.38:.0f}" fill="{skd}"/></g>'
        s+=ink(mp,4.2,161,True,n=8)+ink([(-86,my+6),(-60,my+opn*.9+10),(0,my+opn+16),(60,my+opn*.9+10),(86,my+6)],5,162,False,(.2,.2),skd)
    else:
        cur=E.get('smile',1.0)
        s+=ink([(-88,my-4*cur),(-40,my+(14 if cur>0 else 0)),(0,my+16*max(cur,.2)),(40,my+(14 if cur>0 else 0)),(88,my-4*cur)],5,170,False)
        if cur>0: s+=ink([(-100,my-16),(-90,my-2)],3,171,False)+ink([(100,my-16),(90,my-2)],3,172,False)
    if mouche:
        mu=[(-4,82),(70,76),(140,100),(166,150),(110,134),(44,112),(0,118),(-44,112),(-110,134),(-166,150),(-140,100),(-70,76)]
        s+=fillp(mu,'#5A2418',n=8)+ink(mu,5,180,True,n=8)+ticks(0,110,22,(250,36),16,181,0.2,2.4,'#2a0e08')
    else: s+=ink([(-50,my-8),(0,my-14),(50,my-8)],3.2,185,False)
    return s,jd

def torso_svg(who,sleeve_col=TURTLE):
    s=shape([(-330,480),(-290,390),(-150,350),(0,380),(150,350),(290,390),(330,480),(340,1200),(-340,1200)],who.get('outfit',TURTLE),5,700)
    s+=f'<clipPath id="tq{who.get("id","a")}"><path d="{dpath(cr([(-330,480),(-290,390),(-150,350),(0,380),(150,350),(290,390),(330,480),(340,1200),(-340,1200)],True,8))}"/></clipPath><g clip-path="url(#tq{who.get("id","a")})"><path d="M-480,300 L-60,300 L-120,1200 L-480,1200Z" fill="{who.get("outfit_l",TURTLE_L)}" opacity=".85"/></g>'
    if who.get('turtle',True): s+=shape([(-122,230),(122,230),(150,430),(-150,430)],who.get('outfit',TURTLE),4.4,701)+ink([(-110,300),(0,320),(110,300)],3,702)
    else: s+=ink([(-150,380),(0,470),(150,380)],4,703)+shape([(-100,380),(100,380),(0,470)],CREAM,3,704)
    return s

def person(x,y,sc,who,E,armsT,rotd=0.0,t=0.0,handpose=None,sleeve=None):
    """bust: head centre at local (0,0). armsT: ((lx,ly),(rx,ry)) hand targets in local units."""
    sleeve=sleeve or who.get('outfit',TURTLE)
    armsT=tuple((p[0],p[1]+300) if p[1]>=980 else p for p in armsT)
    s=torso_svg(who)
    hs,jd=head2(E,who)
    sh_=who.get('outfit_l',TURTLE_L); sh_=dk(sleeve,.78); a1,E1,W1,ang1=arm30((-345,440),armsT[0],-1,810,sleeve,sh_)
    a2,E2,W2,ang2=arm30((345,440),armsT[1],+1,820,sleeve,sh_)
    s+=hs+a1+a2
    hp=handpose or {}
    s+=hand2(W1[0]+4,W1[1]-6,hp.get('la',ang1),1.15,hp.get('lc',[1.7]*4),830,who.get('skin',SALMON),0.4,1)
    s+=hand2(W2[0]-2,W2[1],hp.get('ra',ang2),1.15,hp.get('rc',[1.7]*4),840,who.get('skin',SALMON),0.4,-1)
    return f'<g transform="translate({x:.1f},{y:.1f}) rotate({rotd:.2f}) scale({sc:.3f})">{s}</g>'

PRES=dict(id='p',stubble=True,skin=SALMON,skin_d=SALMON_D,hair='short',hair_c=HAIR_G,beard=True,glasses=True,glass_w=3.4,turtle=True,neck=False,outfit=TURTLE,outfit_l=TURTLE_L)
WOMAN=dict(id='w',skin='#EDA17F',skin_d='#CF7557',hair='bob',hair_c='#A8301F',lashes=True,earring=True,nose_small=True,turtle=False,outfit=COBALT,outfit_l=COBALT_D,brow_c='#3A1810')
MAN=dict(id='m',skin='#E3946E',skin_d='#C46A4B',hair='pomp',hair_c='#2A1812',mouche=True,glasses=True,glass_w=5.0,turtle=False,outfit=RED,outfit_l='#8F2A22',brow_c='#2D1A14')

# ---------- shared set pieces ----------
def defs():
    return '<defs><filter id="bgb" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="9"/></filter><filter id="fgb" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="14"/></filter></defs>'
def keynote_bg(lt,screen=None,spot=True):
    s=f'<rect x="-700" y="-700" width="2480" height="3600" fill="{SKY}"/>'
    for r in range(-6,40):
        for x in range(-700,1800,130): s+=f'<path d="M{x+(r%2)*60},{r*70} l82,0" stroke="{COBALT_DD}" stroke-width="3" opacity=".6" fill="none"/>'
    if spot: s+=f'<path d="M430,-300 L650,-300 L1250,2100 L-170,2100Z" fill="{GOLD}" opacity=".12"/><path d="M500,-300 L600,-300 L900,2100 L180,2100Z" fill="{SALMON}" opacity=".08"/>'
    if screen is not None:
        s+=shape(rrect(150,250,930,860,40),COBALT_DD,6,901)+shape(rrect(180,282,900,830,28),CREAM,4,902)
        s+=f'<path d="M180,290 L320,288 L180,500Z" fill="#fff" opacity=".35"/><path d="M700,830 L900,820 L906,640Z" fill="{LILAC}" opacity=".6"/>'
    s+=f'<rect x="-700" y="1480" width="2480" height="900" fill="#0A0F33"/><ellipse cx="540" cy="1560" rx="620" ry="70" fill="{GOLD}" opacity=".22"/>'
    s+=ink([(-700,1480),(1780,1480)],5,903)
    return s
def panel_svg():
    return shape(rrect(150,250,930,860,40),COBALT_DD,6,901)+shape(rrect(180,282,900,830,28),CREAM,4,902)+f'<path d="M180,290 L320,288 L180,500Z" fill="#fff" opacity=".35"/><path d="M700,830 L900,820 L906,640Z" fill="{LILAC}" opacity=".6"/>'
def crowd(t,y,n,sc,wave,seed,dark=DARK,x0=-60,span=1200):
    s=''; r=np.random.default_rng(seed)
    for i in range(n):
        x=x0+span*(i+.5)/n+r.uniform(-20,20); yy=y+r.uniform(-24,24); k=sc*r.uniform(.85,1.15)
        up=wave*math.sin(t*7+i*1.7)*0.5+wave*0.5
        g=f'<ellipse cx="0" cy="190" rx="170" ry="210" fill="{dark}"/><ellipse cx="0" cy="-10" rx="95" ry="110" fill="{dark}"/>'
        if wave>0:
            g+=f'<path d="M-130,150 Q-190,{-40-up*120} -150,{-160-up*150}" fill="none" stroke="{dark}" stroke-width="64" stroke-linecap="round"/><path d="M130,150 Q190,{-40-up*110} 150,{-170-up*140}" fill="none" stroke="{dark}" stroke-width="64" stroke-linecap="round"/>'
        g+=f'<path d="M70,-70 Q112,-10 78,70" fill="none" stroke="{GOLD}" stroke-width="7" opacity=".6" stroke-linecap="round"/>'
        s+=f'<g transform="translate({x:.0f},{yy:.0f}) scale({k:.2f})">{g}</g>'
    return s
def icon(kind,x,y,k,rotd=0):
    if k<=0: return ''
    g=''
    if kind=='pod': g=shape(rrect(-90,-90,90,90,30),RED,5,950)+f'<circle cx="0" cy="20" r="46" fill="{CREAM}" stroke="{INK}" stroke-width="5"/><path d="M-20,-16 L-20,-62 L40,-76 L40,-30" fill="none" stroke="{CREAM}" stroke-width="12" stroke-linecap="round"/><circle cx="-34" cy="-14" r="14" fill="{CREAM}"/>'
    if kind=='phone': g=shape(rrect(-90,-90,90,90,30),COBALT,5,960)+f'<path d="M-44,-44 Q-60,50 46,60" fill="none" stroke="{CREAM}" stroke-width="30" stroke-linecap="round"/>'
    if kind=='net': g=shape(rrect(-90,-90,90,90,30),GOLD,5,970)+f'<circle cx="0" cy="0" r="56" fill="none" stroke="{INK}" stroke-width="7"/><ellipse cx="0" cy="0" rx="24" ry="56" fill="none" stroke="{INK}" stroke-width="6"/><line x1="-56" y1="0" x2="56" y2="0" stroke="{INK}" stroke-width="6"/><path d="M-48,-28 Q0,-14 48,-28 M-48,28 Q0,14 48,28" fill="none" stroke="{INK}" stroke-width="5"/>'
    return f'<g transform="translate({x:.0f},{y:.0f}) rotate({rotd:.1f}) scale({k:.3f})">{g}</g>'
def phone_body(x,y,k,screen_inner='',rotd=0.0):
    body=shape(rrect(-190,-330,190,330,44),'#231A3E',6,980)
    scr=f'<clipPath id="pscr"><rect x="-150" y="-290" width="300" height="540" rx="14"/></clipPath>'
    body+=scr+f'<rect x="-150" y="-290" width="300" height="540" rx="14" fill="#BFD4FF"/><g clip-path="url(#pscr)">{screen_inner}</g>'+ink([(-150,-290),(150,-290),(150,250),(-150,250),(-150,-290)],3.6,981,False)+f'<circle cx="0" cy="288" r="22" fill="none" stroke="{LILAC_D}" stroke-width="5"/>'+f'<path d="M-130,-270 L-30,-270 L-130,-120Z" fill="#fff" opacity=".3" clip-path="url(#pscr)"/>'
    return f'<g transform="translate({x:.0f},{y:.0f}) rotate({rotd:.1f}) scale({k:.3f})">{body}</g>'

# ---------- shots ----------
def blinkv(t,times=(1.4,5.2,9.3,14.1,19.2,24.0,28.1)):
    b=0
    for tt in times:
        d=(t-tt)/0.17
        if 0<d<1: b=math.sin(d*math.pi)
    return b
def figure(t,x,y,sc,walk):
    """full-body presenter. head centre at (x,y)."""
    E=dict(blink=blinkv(t),look=(0.6,0.2),smug=0.5,smile=1.0,jaw=0.0)
    ph=t*7.0; sw=math.sin(ph)*(1 if walk else 0)
    s=''
    # legs (local units, hips at y~1000)
    for sd,ph2 in ((-1,0),(1,math.pi)):
        a=math.sin(ph+ph2)*(1 if walk else 0)*110
        fx=sd*120+a; fy=1760-abs(math.sin(ph+ph2))*40*(1 if walk else 0)
        s+=limb([(sd*120,1000),(sd*120+a*.4,1380),(fx,fy)],190,140,COBALT,860+sd,5.0)
        s+=shape([(fx-90,fy-20),(fx+120,fy-24),(fx+150,fy+36),(fx-90,fy+40)],CREAM,4.4,870+sd)+ink([(fx-90,fy+36),(fx+150,fy+36)],5,875+sd,False)
    s+=person(0,0,1.0,dict(PRES),E,((-420,1000+sw*40),(420,1000-sw*40)),0,t,handpose=dict(lc=[.5]*4,rc=[.5]*4))
    return f'<g transform="translate({x:.1f},{y:.1f}) scale({sc})">{s}</g>'

def talk(t,a=0.30,f=12): return a*max(0.0,math.sin(t*f))**2
def S1(lt,t):
    x=lerp(120,540,ease(lt/2.5)); bob=abs(math.sin(lt*7))*10*(1 if lt<2.5 else 0)
    bg=keynote_bg(lt,screen='')
    st=figure(lt,x,1000-bob,0.50,lt<2.5)
    fg=crowd(t,1790,6,0.62,1.0,3)
    return bg,st,fg
def S2(lt,t):
    E=dict(blink=blinkv(t),look=(0.2,0.1),smug=0.4,jaw=talk(t,0.55,10),brow=(8,14))
    bg=keynote_bg(lt,screen='')
    st=person(540,820,0.95,dict(PRES),E,((-460,1020),(420,900-30*math.sin(t*3))),0,t,handpose=dict(lc=[.5]*4,rc=[0.2,0.2,0.2,0.2]))
    fg=crowd(t,1900,5,0.9,0.0,5)
    return bg,st,fg
def S3(lt,t):
    k=[popS((lt-0.3-i*1.15)/0.45) for i in range(3)]
    scr=icon('pod',320,560,k[0]*1.1)+icon('phone',540,560,k[1]*1.1)+icon('net',760,560,k[2]*1.1)
    for i,(x,txt) in enumerate(((320,'iPod'),(540,'Phone'),(760,'Internet'))):
        if k[i]>0.8: scr+=f'<text x="{x}" y="705" font-size="46" text-anchor="middle" font-family="Inter,Arial" font-weight="800" fill="{INK}">{txt}</text>'
    E=dict(blink=blinkv(t),look=(-0.8,-0.3),smug=0.3,jaw=talk(t,0.5,10),brow=(10,10))
    bg=keynote_bg(lt,screen=None)
    st=panel_svg()+scr+person(250,1420,0.62,dict(PRES),E,((-430,1010),(430,760+20*math.sin(t*4))),0,t,handpose=dict(rc=[0.0,0.0,0.0,0.0],ra=-2.2))
    return bg,st,crowd(t,1920,5,.7,0,7)
def S4(lt,t):
    p=ease((lt-0.8)/0.9)
    E=dict(blink=blinkv(t),look=(lerp(-0.8,0.6,p),0.1),smug=0.0,smile=0.0,jaw=0.0 if lt<1.4 else 0.18*p,brow=(lerp(40,0,p),lerp(0,34,p)),shock=0.15*p)
    bg=keynote_bg(lt,screen=None,spot=False)+crowd(t,1500,9,.9,0,11,'#070A22')
    st=person(540,860,0.98,dict(WOMAN),E,((-400,1000),(380,900)),lerp(3,-2,p),t,handpose=dict(lc=[.6]*4,rc=[.6]*4))
    return bg,st,''
def S5(lt,t):
    E=dict(blink=blinkv(t),look=(0,0),smug=0.0,jaw=talk(t,0.5,11),brow=(26,26))
    one=lt>1.5
    bg=keynote_bg(lt,screen=None)
    st=person(540,850,1.0,dict(PRES),E,((-420,1010),(300,380-20*math.sin(t*5)) if one else (420,900)),0,t,handpose=dict(rc=[0.0,1.4,1.5,1.5],ra=-1.6) if one else dict(rc=[0.2]*4))
    if lt<1.5: st+=f'<g transform="translate(0,0)"></g>'
    return bg,st,''
def S6(lt,t):
    k=ease((lt-0.8)/1.6)
    inner=''
    ics=[('pod',-330,-760,-100,-110),('phone',0,-900,0,0),('net',330,-760,100,110)]
    s=''
    for kind,x0,y0,tx,ty in ics:
        x=lerp(540+x0,540,k); y=lerp(960+y0+700*0,960,k)
        s+=icon(kind,x,lerp(300,960,k),(1.7-0.9*k) if k<1 else 0.0,k*40)
    # phone grows in
    pk=popS((lt-1.9)/0.6)
    ph=phone_body(540,980,1.5*pk,f'<rect x="-150" y="-290" width="300" height="540" fill="{CREAM}"/>'+''.join(shape([(-120+j*80,-250),(-60+j*80,-250),(-60+j*80,-190),(-120+j*80,-190)],[RED,COBALT,GOLD][j%3],3.4,990+j) for j in range(3))+''.join(shape([(-130,-150+i*90),(130,-150+i*90),(130,-80+i*90),(-130,-80+i*90)],[LILAC,CREAM_D,'#F6D2BF'][i%3],3.4,1000+i) for i in range(4)))
    bg=keynote_bg(lt,screen=None)
    spark=''.join(f'<path d="M{540+math.cos(a)*(420+30*math.sin(lt*6))},{980+math.sin(a)*(420+30*math.sin(lt*6))} l12,0 m-12,-12 l0,24" stroke="{GOLD}" stroke-width="6" fill="none"/>' for a in np.linspace(0,6.28,10,endpoint=False)) if pk>.8 else ''
    return bg,s+ph+spark,''
def S7(lt,t):
    scroll=(lt*190)%130
    rows=''.join(shape([(-130,-250+i*130-scroll),(130,-250+i*130-scroll),(130,-150+i*130-scroll),(-130,-150+i*130-scroll)],[CREAM,LILAC,'#F6D2BF',GOLD][i%4],3.4,1010+i) for i in range(-1,6))
    bg=keynote_bg(lt,screen=None,spot=True)
    ph=phone_body(560,1000,1.5,f'<rect x="-150" y="-290" width="300" height="540" fill="{CREAM}"/>{rows}',-6)
    # hands: holding hand left, finger swiping
    hold=hand2(250,1180,0.5,2.0,[1.2,1.3,1.3,1.2],1100,SALMON,0.6,1)
    ty=1060-90*math.sin(lt*3.4)
    fin=hand2(760,ty+80,-2.1,2.0,[0.0,1.35,1.45,1.45],1110,SALMON,0.3,-1)
    xk=popS((lt-1.7)/0.5)
    stylus=f'<g transform="translate(240,420) scale({xk})"><g transform="rotate(-38)">{shape([(-16,-150),(16,-150),(16,130),(0,170),(-16,130)],LILAC_D,4.4,1120)}</g><circle r="150" fill="none" stroke="{RED}" stroke-width="22"/><line x1="-106" y1="106" x2="106" y2="-106" stroke="{RED}" stroke-width="22" stroke-linecap="round"/></g>' if xk>0 else ''
    return bg,ph+hold+fin+stylus,''
def S8(lt,t):
    bg=keynote_bg(lt,screen=None,spot=False)+crowd(t,1380,8,.8,1.0,21,'#070A22')
    E1=dict(blink=blinkv(t),look=(0.3,-0.2),shock=0.35,jaw=0.55+0.1*math.sin(t*9),brow=(40,40))
    E2=dict(blink=blinkv(t,(3.0,)),look=(-0.3,-0.2),shock=0.2,jaw=0.5+0.1*math.sin(t*8+1),brow=(30,30))
    st=person(300,1110,0.58,dict(WOMAN),E1,((-460,300+80*math.sin(t*8)),(460,240+90*math.sin(t*8+1))),math.sin(t*6)*2,t)
    st+=person(790,1130,0.58,dict(MAN),E2,((-460,260+90*math.sin(t*8+2)),(460,300+80*math.sin(t*8+3))),math.sin(t*6+2)*2,t)
    return bg,st,crowd(t,1900,5,.8,1.0,23)
def S9(lt,t):
    flip=ease((lt-0.6)/0.7)
    bg=keynote_bg(lt,screen=None,spot=False)
    cal=shape(rrect(-300,-380,300,420,34),CREAM,6,1200)+shape(rrect(-300,-380,300,-200,34),RED,6,1201)
    cal+=''.join(f'<circle cx="{x}" cy="-380" r="20" fill="{CREAM_D}" stroke="{INK}" stroke-width="5"/>' for x in (-180,0,180))
    month='JUNE' if flip>.5 else 'MAY'
    cal+=f'<text x="0" y="-270" font-size="120" text-anchor="middle" font-family="Inter,Arial" font-weight="900" fill="{CREAM}" stroke="{INK}" stroke-width="3">{month}</text><text x="0" y="250" font-size="190" text-anchor="middle" font-family="Inter,Arial" font-weight="900" fill="{INK}">2007</text>'
    cal+=''.join(f'<circle cx="{-210+(i%6)*84}" cy="{-130+(i//6)*70}" r="7" fill="{INK}" opacity=".5"/>' for i in range(24))
    sy=max(0.03,abs(math.cos(flip*math.pi)))
    cal=f'<g transform="translate(540,900) scale(1,{sy:.3f}) ">{cal}</g>'
    phs=''.join(phone_body(190+i*175,1520,0.38*popS((lt-1.4-i*0.12)/0.4),f'<rect x="-150" y="-290" width="300" height="540" fill="{[CREAM,LILAC,GOLD][i%3]}"/>') for i in range(5))
    return bg,cal+phs,''
def S10(lt,t):
    E=dict(blink=blinkv(t),look=(0,0),smug=0.5,jaw=0.0,smile=1.0,brow=(12,18))
    ph=lt/2.0
    bg=keynote_bg(lt,screen=None)
    glow=f'<circle cx="540" cy="1010" r="{380+30*math.sin(t*4):.0f}" fill="{GOLD}" opacity=".22"/>'
    pre=glow+phone_body(780,1050,1.05,f'<rect x="-150" y="-290" width="300" height="540" fill="{CREAM}"/>'+shape([(-130,-250),(130,-250),(130,-100),(-130,-100)],COBALT,3.4,1300)+shape([(-130,-60),(130,-60),(130,100),(-130,100)],GOLD,3.4,1301),-6)
    st=person(400,860,0.92,dict(PRES),E,((-430,1050),(330,760)),-2,t,handpose=dict(rc=[0.7]*4,ra=-1.2))
    return bg,pre+st,crowd(t,1920,5,.8,0.5,31)

SHOTS=[(0,3.0,S1,(0.95,1.06,0,0)),(3.0,6.5,S2,(1.0,1.12,0,0)),(6.5,10.0,S3,(1.0,1.08,0,-20)),(10.0,12.5,S4,(1.0,1.1,0,0)),(12.5,16.0,S5,(1.0,1.14,0,0)),
 (16.0,19.5,S6,(1.0,1.12,0,0)),(19.5,23.0,S7,(1.0,1.1,-20,0)),(23.0,25.5,S8,(1.0,1.08,0,0)),(25.5,28.0,S9,(1.05,1.0,0,0)),(28.0,30.0,S10,(1.0,1.12,-20,0))]
CAPS30=[(0.1,1.2,'HE WALKED'),(1.2,2.9,'ON STAGE'),(3.1,4.2,'JANUARY 9,'),(4.2,5.2,'2007.'),(5.2,6.4,'SAN FRANCISCO.'),
 (6.7,7.8,'AN IPOD.'),(7.8,8.9,'A PHONE.'),(8.9,9.5,'AN INTERNET'),(9.5,9.95,'DEVICE.'),(10.1,12.4,'THREE DEVICES?'),(12.6,14.0,'NOT THREE.'),(14.0,15.9,'ONE DEVICE.'),
 (16.2,17.8,'ALL IN ONE'),(17.8,19.4,'POCKET.'),(19.7,21.3,'NO STYLUS.'),(21.3,22.9,'JUST A FINGER.'),(23.1,24.4,'THE CROWD'),(24.4,25.4,'ROARED.'),
 (25.6,26.9,'IT SHIPPED'),(26.9,27.9,'THAT JUNE.'),(28.1,29.1,'PHONES WERE'),(29.1,30.0,'NEVER THE SAME.')]

def popS(x):
    return 0.0 if x<=0 else 1.0 if x>=1 else (1-(1-x)**3)*(1+0.18*math.sin(x*math.pi))
def frame_svg(t):
    for a,b,fn,cm in SHOTS:
        if a<=t<b or (b==30.0 and t>=a): break
    lt=t-a; p=lt/(b-a)
    bg,st,fg=fn(lt,t)
    z0,z1,px0,py0=cm; z=lerp(z0,z1,ease(p)); px=px0*ease(p); py=py0*ease(p)
    def camg(zz,pf): return f'translate(540,960) scale({zz:.4f}) translate(-540,-960) translate({px*pf:.1f},{py*pf:.1f})'
    zb=1+(z-1)*0.5; zf=1+(z-1)*1.5
    svg=f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">{defs()}'
    svg+=f'<g transform="{camg(zb,0.45)}"><g filter="url(#bgb)">{bg}</g></g><g transform="{camg(z,1.0)}">{st}</g><g transform="{camg(zf,1.4)}"><g filter="url(#fgb)">{fg}</g></g></svg>'
    return svg
def whip(t):
    """0..1 zoom/blur whip near shot boundaries (~5 frames)"""
    k=0.0
    for a,b,_,_ in SHOTS:
        for bt in (a,b):
            if bt in (0.0,30.0): continue
            d=abs(t-bt)*FPS
            if d<3: k=max(k,1-d/3)
    return k
def captions30(img,t):
    for a,b,txt in CAPS30:
        if a<=t<b:
            k=min(1,(t-a)/(3/FPS))
            layer=Image.new('RGBA',img.size,(0,0,0,0)); d=ImageDraw.Draw(layer); fs=118
            while True:
                f=ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf',fs); bb=d.textbbox((0,0),txt,font=f,stroke_width=12)
                if bb[2]-bb[0]<=900: break
                fs-=4
            al=int(255*(0.35+0.65*k)); x=(W-(bb[2]-bb[0]))//2-bb[0]; y=1480
            d.text((x,y),txt,font=f,fill=(255,226,26,al),stroke_width=12,stroke_fill=(23,11,8,al))
            img=Image.alpha_composite(img.convert('RGBA'),layer).convert('RGB')
    return img
def render_frame(i,out):
    t=i/FPS; svg=frame_svg(t); p=f'{out}/f{i:04d}'
    open(p+'.svg','w').write(svg)
    subprocess.run(['rsvg-convert','-w',str(W),'-h',str(H),'-o',p+'.png',p+'.svg'],check=True)
    img=Image.open(p+'.png').convert('RGB')
    k=whip(t)
    if k>0:
        z=1+0.10*k; im2=img.resize((int(W*z),int(H*z)),Image.BICUBIC); l=(im2.width-W)//2; tp=(im2.height-H)//2
        img=im2.crop((l,tp,l+W,tp+H)).filter(ImageFilter.GaussianBlur(14*k))
    img=toon5.finish(img,i); img=captions30(img,t)
    img.save(p+'.jpg',quality=95); os.remove(p+'.png')
    if i%90!=15: os.remove(p+'.svg')
if __name__=='__main__':
    out=sys.argv[1]; a,b=int(sys.argv[2]),int(sys.argv[3]); os.makedirs(out,exist_ok=True)
    for i in range(a,b): render_frame(i,out)
