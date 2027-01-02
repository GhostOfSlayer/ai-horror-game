# Από τα PNG του people.js στα webp του παιχνιδιού: python3 packpeople.py φάκελος [0,1,...]
# Κάθε πρόσωπο είναι ένα φύλλο με δύο μισά: αριστερά με το φως της νύχτας, δεξιά ό,τι προσθέτει η φωτιά.
import sys,pathlib,numpy as np
from PIL import Image
src=pathlib.Path(sys.argv[1]); out=pathlib.Path(__file__).resolve().parents[4]/"game/people"; out.mkdir(exist_ok=True); tot=0
NAMES="stathis lenio vaso giorgis antonis marina fotis elpida grandma self kallikantzaros chair".split()
A=lambda f: np.asarray(Image.open(src/f).convert("RGBA"),np.float32)
def fill(a): # το χρώμα απλώνεται έξω από το περίγραμμα, για να μη μαυρίζει η άκρη
    rgb=a[...,:3]*(a[...,3:]>0); w=(a[...,3:]>0).astype(np.float32); o=rgb.copy(); k=w.copy()
    for _ in range(10):
        n=sum(np.roll(o*k,s,ax) for s in (1,-1) for ax in (0,1)); m=sum(np.roll(k,s,ax) for s in (1,-1) for ax in (0,1)); z=(k==0)&(m>0); o=np.where(z,n/np.maximum(m,1),o); k=np.where(z,1,k)
    return np.concatenate([o,a[...,3:]],2)
def two(c,f): # τι προσθέτει η φωτιά
    w=c.copy(); w[...,:3]=np.maximum(f[...,:3]-c[...,:3],0); return fill(c),fill(w)
def feather(h,w,l,r,t,b):
    y,x=np.mgrid[0:h,0:w]+.5; e=lambda d,n: np.clip(d/n,0,1) if n else 1.; m=e(x,l)*e(w-x,r)*e(y,t)*e(h-y,b); return (m*m*(3-2*m))[...,None]
def save(name,im,q):
    global tot; o=out/(name+".webp"); Image.fromarray(im.round().clip(0,255).astype(np.uint8)).save(o,quality=q,alpha_quality=80,method=6); tot+=o.stat().st_size; print(name,im.shape[1::-1],o.stat().st_size)
def face(n,tag,side): # τα πολύ κοντινά, που σβήνουν στην άκρη
    # χλωμά και απότομα φωτισμένα, σαν με φλας στο σκοτάδι: μένουν τα μάτια, το δέρμα και τα δόντια
    a=A(f"{n}-{tag}.png"); h,w=a.shape[:2]; c=a[...,:3]/255*a[...,3:]/255; y,x=np.mgrid[0:h,0:w]
    d=np.hypot((x/w-.5)/(.44 if n==10 else .36),(y/h-(.42 if n==10 else .44))/(.52 if n==10 else .46)); m=np.clip(1.32-d,0,1)**1.7
    L=(c*[.3,.55,.15]).sum(2,keepdims=True); s=(L+(c-L)*.40)*[.93,1.,1.01]*m[...,None]*1.75; s=s**1.85; s=s/(s+.42)*1.42
    glow=(np.clip((c[...,0]-c[...,2]-.45)*4,0,1)*(abs(x/w-.5)<.17)*(abs(y/h-(.36 if n==10 else .22))<.07))[...,None]; s=s*(1-glow)+np.clip(c*[1.15,.95,.5]*1.25,0,1)*glow   # η φωτιά των ματιών κρατάει το χρώμα της
    save(f"{NAMES[n]}-{tag}",np.concatenate([np.clip(s,0,1)*255,np.full((h,w,1),255.)],2)[...,:3],82)
def behind(n): # καθισμένοι στη φωτιά, από πίσω
    l=two(A(f"{n}-3-back.png"),A(f"{n}-4-back.png")); m=feather(432,264,0,0,0,110); save(NAMES[n]+"-back",np.concatenate([np.concatenate([x[...,:3],x[...,3:]*m],2) for x in l],1),80)
for n in map(int,sys.argv[2].split(",")) if len(sys.argv)>2 else range(12):
    if n==10: face(n,"gape",80)
    if n>9: save(NAMES[n],np.concatenate(two(A(f"{n}-0.png"),A(f"{n}-1.png")),1),80); continue
    S=np.zeros((714,1360,4),np.float32); moods=(1,2,3) if n!=9 else (1,)
    def put(tag,x,y,m=None,cut=None,half=680):
        for i,l in enumerate(two(A(f"{n}-0-{tag}.png"),A(f"{n}-1-{tag}.png"))):
            l=l.copy(); h,w=l.shape[:2]
            if m is not None: l[...,3:]*=m
            if cut is not None and i: l[cut[1]:cut[1]+cut[3],cut[0]:cut[0]+cut[2],3:]*=1-cut[4]
            S[y:y+h,x+half*i:x+half*i+w]=l
    bust=feather(432,360,0,0,0,40); X=np.asarray(Image.fromarray((bust[...,0]*255).astype(np.uint8)).resize((200,240),Image.BILINEAR),np.float32)[...,None]/255
    def inside():
        global S
        if not (src/f"{n}-1-inbust.png").exists(): return
        S=np.zeros((692,1216,4),np.float32); put("inbody",0,0,cut=(24,6,200,240,X),half=608); put("inbust",248,0,bust,half=608); save(NAMES[n]+"-in",S,82)
    put("body",0,0,cut=(24,6,200,240,X)); put("bust",248,0,bust)
    for m in moods: put(f"mood{m}",248+144*(m-1),434,feather(194,144,9,9,9,9))
    for m in (0,1):
        for i,k in enumerate(("half","shut","left","right")): put(f"eyes{m}{k}",248+108*i,630+42*m,feather(40,108,6,6,5,5))
    save(NAMES[n],S,82); inside()
    if n<9: face(n,"close",50); face(n,"gape",50)
    if n<8: behind(n)
print("σύνολο",tot)
