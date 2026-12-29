# sheet.py out cols width files... : contact sheet
import sys;from PIL import Image
o,c,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);L=sys.argv[4:];h=w*9//16;S=Image.new('RGB',(c*w,-(-len(L)//c)*h))
for i,f in enumerate(L):S.paste(Image.open(f).convert('RGB').resize((w,h),1),((i%c)*w,i//c*h))
S.save(o,quality=90)
