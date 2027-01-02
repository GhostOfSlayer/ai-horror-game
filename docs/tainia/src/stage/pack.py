# Από τα PNG του bake.js στα webp του παιχνιδιού: python3 pack.py φάκελος
import sys,pathlib
from PIL import Image
src=pathlib.Path(sys.argv[1]); out=pathlib.Path(__file__).resolve().parents[4]/"game/room"; out.mkdir(exist_ok=True); tot=0
for n,(size,q) in {"night-cold":((1620,1260),91),"night-warm":((1620,1260),88),"fire":((1620,1260),92),"ember":((1080,840),88),"candle":((1080,840),90),"maps":((1080,840),92),"out":((1080,840),80),"dawn":((1080,840),80),"flames":(None,82),"frost":(None,94)}.items():
    f=src/(n+".png")
    if not f.exists(): print("λείπει",n); continue
    im=Image.open(f).convert("RGB"); im=Image.merge("RGB",[im.split()[0]]*3) if n=="frost" else im; im=im if not size or im.size==size else im.resize(size,Image.LANCZOS)
    o=out/(n+".webp"); im.save(o,quality=q,method=6); k=o.stat().st_size; tot+=k; print(n,im.size,k)
print("σύνολο",tot)
