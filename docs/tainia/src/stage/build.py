# Το σκηνικό του παιχνιδιού από τον κώδικα της ταινίας: ίδια υλικά και φώτα, με το τζάκι στη γωνία και μια ακίνητη κάμερα.
# Αλλάζει το scene.glsl όσο χρειάζεται και γράφει το stage.html, που το ψήνει σε εικόνες το bake.js.
import re,pathlib
here=pathlib.Path(__file__).parent; d=here.parent; r=lambda n:(d/n).read_text()
g=r("scene.glsl")
def sub(a,b,n=1):
    global g
    assert g.count(a)>=1 and (n==0 or g.count(a)==n),(g.count(a),a[:90]); g=g.replace(a,b)
# ---- θέσεις
sub("const vec3 FIRE=vec3(-2.18,.56,2.02);","""uniform vec2 uShift, uTab, uChair, uIcon, uRug; uniform vec4 uHe; uniform float uWall, uDoor, uGlassOnly, uNoVis, uDay, uAir;
vec3 HR(vec3 v){ float c=cos(uHe.z),s=sin(uHe.z); return vec3(c*v.x-s*v.z,v.y,s*v.x+c*v.z); }
vec3 HI(vec3 v){ float c=cos(uHe.z),s=sin(uHe.z); return vec3(c*v.x+s*v.z,v.y,-s*v.x+c*v.z); }
vec3 HP(vec3 p){ return HR(p-vec3(uHe.x,0.,uHe.y))/uHe.w+vec3(-2.30,0.,2.02); }
vec3 HW(vec3 p){ return HI(p-vec3(-2.30,0.,2.02))*uHe.w+vec3(uHe.x,0.,uHe.y); }
#define FIRE HW(vec3(-2.18,.56,2.02))""")
sub("w=p.x+2.84; if(w<.10) w=p.x+2.9-","w=p.x+2.84-uWall; if(w<.10) w=p.x+2.9-uWall-")
sub("if(p.z>=.42) r=U(r,vec2(p.z-.27,7.)); else {","if(p.z>=.42) r=U(r,vec2(p.z-.27,7.)); else { vec3 pw=p;")
sub("    float lf=max(max(rect(q.xy-vec2(0.,1.07),vec2(.69,1.065)),abs(q.z-.0)-.024),-pn);","    if(uDoor>.5){ float lf=max(max(rect(q.xy-vec2(0.,1.07),vec2(.69,1.065)),abs(q.z-.0)-.024),-pn);")
sub("    if(gSh<.5) r=U(r,vec2(hd,8.));","    if(gSh<.5) r=U(r,vec2(hd,8.)); }")
sub("if(gO.x<-.86){ vec3 e=p-vec3(-1.20,1.80,.095);","{ p.xy-=uIcon; vec3 e=p-vec3(-1.20,1.80,.095);")
sub("abs(l.y-.032)-.004):9.),23.)); }\n  }","abs(l.y-.032)-.004):9.),23.)); p=pw; }\n  }")
# ---- τζάκι
sub("if(p.x>=-1.35) r=U(r,vec2(p.x+1.45,4.)); else {","vec3 P0=p; vec2 R0=r; r=vec2(99.,4.); p=HP(p); float hb0=rect(vec2(p.x+2.25,p.z-2.0),vec2(.85,1.16)); if(hb0>.10) r=U(r,vec2(hb0,4.)); else {")
sub("  // ---- καρέκλα της γιαγιάς\n  if(gO.x<-.84||gO.y<.5){ vec3 c=p-vec3(-1.02,0.,1.02);","  // ---- καρέκλα της γιαγιάς\n  p=P0; r=U(R0,vec2(r.x*uHe.w,r.y)); { vec3 c=p-vec3(-1.02+uChair.x,0.,1.02+uChair.y);")
sub("  { vec3 t=p-vec3(1.72,0.,2.86);","  { p.xz-=uTab; vec3 t=p-vec3(1.72,0.,2.86);")
sub("    } else r=U(r,vec2(bt,9.)); }","    } else r=U(r,vec2(bt,9.)); p=P0; }")
sub("if(uS[4]>.01&&gO.x<-.86)","if(uS[4]>.01)")
# ---- υλικά
sub("M mat(float id, vec3 p, inout vec3 n, float lod, float s){","M mat0(float id, vec3 p, inout vec3 n, float lod, float s){")
sub("float ggx(vec3 n,","""M mat(float id, vec3 p, inout vec3 n, float lod, float s){
  bool he=(id>3.5&&id<5.5)||(id>15.5&&id<17.5)||(id>29.5&&id<30.5)||(id>5.5&&id<6.5&&p.y<2.)||(id>12.5&&id<13.5&&p.y>1.3);
  if(he){ vec3 m=HR(n); M r=mat0(id,HP(p),m,lod,s); n=HI(m); return r; }
  if(id>8.5&&id<13.5||id>24.5&&id<25.5) p.xz-=uTab; if(id>20.5&&id<21.5) p.xy-=uIcon; if(id>17.5&&id<19.5||id>25.5&&id<26.5) p.xz-=uChair; if(id<1.5&&uRug.x>90.) s*=.0;
  return mat0(id,p,n,lod,s); }
float ggx(vec3 n,""")
sub("rect(p.xz-vec2(-.10,1.72),vec2(.50,.86)","rect(p.xz-uRug-vec2(-.10,1.72),vec2(.50,.86)")
sub("abs(p.z-1.72)>.86&&abs(p.z-1.72)<.93&&abs(p.x+.10)<.50","abs(p.z-uRug.y-1.72)>.86&&abs(p.z-uRug.y-1.72)<.93&&abs(p.x-uRug.x+.10)<.50")
# ---- φώτα
sub("vec3 L=FIRE+vec3(.10,.10*uFlame,0.)-p;","vec3 L=FIRE+HI(vec3(.42,.16,0.))-p;")
sub("smoothstep(-2.16,-1.78,p.x+.25*smoothstep(1.3,1.5,p.y))","smoothstep(-2.16,-1.78,HP(p).x+.25*smoothstep(1.3,1.5,p.y))")
sub("vec3 T=FIRE+vec3(.12,.10*uFlame+.14*(j-.5),.16*(j-.5))-o2;","vec3 T=FIRE+HI(vec3(.44,.16+.14*(j-.5),.30*(fract(j*7.3)-.5)))-o2;")
sub("vec3 B=vec3(-1.25,.05,2.0)-p;","vec3 B=HW(vec3(-1.25,.05,2.0))-p;")
sub("vec3 L=vec3(1.12,.985,2.94)-p;","vec3 L=vec3(1.12+uTab.x,.985,2.94+uTab.y)-p;")
sub("L=vec3(-1.20,1.54,.24)-p;","L=vec3(-1.20+uIcon.x,1.54+uIcon.y,.24)-p;")
sub("L=vec3(-1.95,1.60,1.28)-p;","L=HW(vec3(-1.95,1.60,1.28))-p;")
sub("float n3(vec3 p){","float n3(vec3 p){")
# ---- φλόγες και κεριά
sub("vec4 flames(vec3 ro, vec3 rd, float tmax, float j){","vec4 flames(vec3 ro, vec3 rd, float tmax, float j){ ro=HP(ro); rd=HR(rd)/uHe.w;")
sub("ins(ro,rd,FIRE+vec3(.15,.05,0.),min(T,uReach+3.))","ins(ro,rd,FIRE+HI(vec3(.15,.05,0.)),min(T,uReach+3.))")
sub("*.038*sm*","*.022*sm*")
sub("ins(ro,rd,vec3(1.12,.96,2.94),T)","ins(ro,rd,vec3(1.12+uTab.x,.96,2.94+uTab.y),T)")
sub("ins(ro,rd,vec3(-1.20,1.52,.24),T)","ins(ro,rd,vec3(-1.20+uIcon.x,1.52+uIcon.y,.24),T)")
sub("vec3(1.122,mix(.757,.766,uS[0])+.196,2.94)","vec3(1.122+uTab.x,mix(.757,.766,uS[0])+.196,2.94+uTab.y)")
sub("vec3(-1.95,1.588,1.22),T","HW(vec3(-1.95,1.588,1.22)),T"); sub("vec3(-1.95,1.543,1.36),T","HW(vec3(-1.95,1.543,1.36)),T")
sub("vec3(-1.20,1.548,.21),T","vec3(-1.20+uIcon.x,1.548+uIcon.y,.21),T")
# ---- ο επισκέπτης δεν ψήνεται, και ο φακός είναι μετατοπισμένος για να μένει η πόρτα ίσια
sub("if(bd>.10) r=U(r,vec2(bd,43.)); else {","if(uNoVis>.5){} else if(bd>.10) r=U(r,vec2(bd,43.)); else {")
sub("float silh(vec2 q){","float silh(vec2 q){ if(uNoVis>.5) return 9.;")
sub("vec2 px=(gl_FragCoord.xy+uJit-.5*uRes)/uRes.y*2.;","vec2 px=(gl_FragCoord.xy+uJit-.5*uRes)/uRes.y*2.+uShift;")
# ---- τι γράφεται: όλα, ή μόνο το έξω
sub("  float tg=(GZ-ro.z)/rd.z;","  if(uGlassOnly>.5){ float q=-ro.z/rd.z; o=vec4(shadeOut(ro+rd*q,rd,j),1.); return; }\n  float tg=(GZ-ro.z)/rd.z;")
sub("uniform vec2 uShift,","uniform float uGlass; uniform vec2 uShift,")
sub("  else if(inP||inW){ T=tg;","  else if(uGlass<.5&&(inP||inW||uDoor<.5)) T=min(t,12.);\n  else if(inP||inW){ T=tg;")
sub("bool inP=pane(gq)<0.","bool inP=uDoor>.5&&pane(gq)<0.")
sub("uniform float uGlass;","uniform float uGlass, uMode;")
sub("  // δέσμη του φεγγαριού στη σκόνη","  if(uMode>.5&&uMode<1.5){ vec3 q=ro+rd*T; o=vec4((inP||inW)&&!(hit&&t<lim)?1.:0.,clamp(distance(q,FIRE)/8.,0.,1.),q.z>1.7&&q.x>.0&&q.y<1.1&&q.y>.02?1.:0.,T); return; }\n  if(uMode>1.5){ vec4 f=flames(ro,rd,T,j); o=vec4(f.rgb,T); return; }\n  // δέσμη του φεγγαριού στη σκόνη")
sub("smoothstep(1.02,.94,yy);","smoothstep(1.02,.94,yy)*mix(1.,smoothstep(.055,.085,abs(rd.x-.016)),fi/2.);")
sub("float d=length(p.xz-uVis.xz); vec3 gc","float d=uNoVis>.5?9.:length(p.xz-uVis.xz); vec3 gc")
sub("  float sf=snowfall(ro,rd,tv);","  float sf=uNoVis>.5?0.:snowfall(ro,rd,tv);")
sub("float cl=fb(vec3(rd.xy*6.,uT*.05));","vec3 dawn=mix(vec3(.60,.34,.235),vec3(.17,.20,.31),smoothstep(-.02,.34,y))+vec3(.75,.36,.16)*exp(-7.*length((rd-normalize(vec3(.13,.04,-1.)))*vec3(1.,1.5,1.))); c=mix(c,dawn,uDay); float cl=fb(vec3(rd.xy*6.,uT*.05));")
sub("mix(vec3(.036,.056,.084),vec3(.005,.009,.016),fi/2.)","mix(mix(vec3(.036,.056,.084),vec3(.34,.21,.19),uDay),mix(vec3(.005,.009,.016),vec3(.030,.030,.045),uDay),fi/2.)")
sub("vec3 gc=uMoon*vec3(.085,.125,.185)","vec3 gc=uMoon*mix(vec3(.085,.125,.185),vec3(.44,.34,.36),uDay)")
sh={"bake":r("bake.glsl"),"bake2":r("bake2.glsl"),"scene":g}
for name,body in re.findall(r"//@(\w+)\n(.*?)(?=//@|\Z)",r("post.glsl"),re.S): sh[name]=body
tags="\n".join(f'<script type="x-shader" id="{k}">{v.strip()}\n</script>' for k,v in sh.items())
h=f'<!DOCTYPE html><meta charset="utf-8"><canvas id="f"></canvas>\n{tags}\n<script>{r("film.js")}\n{(here/"stage.js").read_text()}</script>'
out=pathlib.Path("/tmp/stage.html"); out.write_text(h); print(out,len(h))
