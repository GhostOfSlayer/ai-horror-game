# Από τα PNG του bakeprops.js σε game/room/night-N.webp: οι τέσσερις στρώσεις της νύχτας (ζεστή, φωτιά, κρύα, κεριά) 2 x 2.
# python3 packprops.py φάκελος φάκελος-στρώσεων
import sys,pathlib,numpy as np
from PIL import Image
src,base=map(pathlib.Path,sys.argv[1:3]); out=pathlib.Path(__file__).resolve().parents[4]/"game/room"; K=1.5; tot=0
CUT={12:(0,190,470,310),8:(0,90,760,680),11:(0,110,440,640),20:(450,500,160,180)}; SHELF=(30,230,400,270); G={"warm":14,"fire":2.2,"cold":14,"candle":8}; FULL={"warm":"night-warm","fire":"fire","cold":"night-cold","candle":"candle"}
Q={12:(1.1,82),8:(.8,80),11:(.9,80)}
def lin(f,c,g):
    im=Image.open(f).convert("RGB"); assert im.size==(1620,1260),im.size
    x,y,w,h=c; e=np.asarray(im.crop((int(x*K),int(y*K),int((x+w)*K),int((y+h)*K))),np.float32)/255; l=np.minimum(e,.998)**2.2; return l/(1-l)/g
for n in map(int,sys.argv[3].split(",")) if len(sys.argv)>3 else [2,3,4,5,7,8,9,10,11,12,20]:
    c=CUT.get(n,SHELF); tag="_".join(map(str,c)); k,q=Q.get(n,(1.25,84)); W,H=round(c[2]*k),round(c[3]*k); sheet=Image.new("RGB",(W*2,H*2))
    for i,(l,g) in enumerate(G.items()):
        b=lin(base/(FULL[l]+".png"),c,g); d=lin(src/f"{n}-{l}.png",c,g)-lin(src/f"base-{tag}-{l}.png",c,g); h,w=b.shape[:2]
        yy,xx=np.mgrid[0:h,0:w]; e=np.clip(np.minimum.reduce([xx if c[0]>0 else xx*0+999,(w-1-xx)/(7 if n==12 else 1),yy/(2 if n==12 else 1),(h-1-yy)/(2 if n==12 else 1)])/18,0,1)[...,None]; e=e*e*(3-2*e); x=np.maximum(b+d*e,0); v=((g*x/(1+g*x))**(1/2.2)*255+.5).clip(0,255).astype(np.uint8)
        sheet.paste(Image.fromarray(v).resize((W,H),Image.LANCZOS),((i%2)*W,(i//2)*H))
    o=out/f"night-{n}.webp"; sheet.save(o,quality=q,method=6); tot+=o.stat().st_size; print(n,sheet.size,o.stat().st_size)
print("σύνολο",tot)
