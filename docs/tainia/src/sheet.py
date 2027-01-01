# Φύλλο καρέ: python3 sheet.py φάκελος έξοδος στήλες πλάτος
import sys,glob
from PIL import Image,ImageDraw
d,out,cols,w=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]); fs=sorted(glob.glob(d+'/*.png')); h=w*9//16; rows=-(-len(fs)//cols)
s=Image.new('RGB',(cols*w,rows*h))
for i,f in enumerate(fs): s.paste(Image.open(f).convert('RGB').resize((w,h),Image.LANCZOS),(i%cols*w,i//cols*h)); ImageDraw.Draw(s).text((i%cols*w+6,i//cols*h+4),f.split('/')[-1][:-4],fill=(255,255,255))
s.save(out,quality=92)
