# strip.py <first shot> <last shot> [per shot=3] [shots per row=4] [cell=212] [out]: start / middle / end of every shot from the rough render
import sys,glob
from PIL import Image,ImageDraw,ImageFont
a,b=int(sys.argv[1]),int(sys.argv[2]);k=int((sys.argv[3:] or ['3'])[0]);r=int((sys.argv[4:] or ['4'])[0]);c=int((sys.argv[5:] or ['212'])[0]);out=(sys.argv[6:] or ['test/strip.jpg'])[0]
S=[l.split() for l in open('test/shots.txt') if l.strip()][a:b+1];h=c*9//16;H=h+13;rows=-(-len(S)//r);I=Image.new('RGB',(r*(k*c+6),rows*H),'#181820');D=ImageDraw.Draw(I)
for n,s in enumerate(S):
    x0,y0=n%r*(k*c+6),n//r*H;t,d=float(s[2]),float(s[3]);D.text((x0+2,y0+1),f'{s[0]} {s[1]} {t:.1f}s {d:.2f}',fill='#ffe27a')
    for j in range(k):
        f=min(14169,int((t+d*(.06+.88*j/(k-1)))*24));I.paste(Image.open(f'render/pv/pv_{f:05d}.jpg').convert('RGB').resize((c,h),1),(x0+j*c,y0+13))
I.save(out,quality=85);print(out,I.size)
