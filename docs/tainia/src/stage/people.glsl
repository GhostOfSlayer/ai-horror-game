#version 300 es
precision highp float; precision highp int; precision highp sampler3D; out vec4 O;
uniform sampler3D uN; uniform vec2 R, J; uniform vec4 V;          // V: x0, y0 (κάτω), πλάτος, ύψος, σε πλάτη πορτρέτου με το πιγούνι στο 0
uniform int who, mood, horns_; uniform float lid, gaze, seed, glow;
// who: 0 Στάθης 1 Λενιώ 2 Βάσω 3 Γιώργης 4 Αντώνης 5 Μαρίνα 6 Φώτης 7 Ελπίδα 8 γιαγιά 9 εσύ 10 καλικάντζαρος
// mood: 0 ήρεμος 1 φοβισμένος 2 χαμόγελο 3 δόντια 4 το σαγόνι πεσμένο, ορθάνοιχτο στόμα
uniform int layer;   // 0 νύχτα, 1 όλα μαζί με τη φωτιά, 2 από πολύ κοντά, με το φως από κάτω, 3 και 4 καθισμένοι μπροστά στο τζάκι, από πίσω: χωρίς και με τη φωτιά
float n3(vec3 p){ if(layer==2){ vec3 i=floor(p-.5), f=p-.5-i; p=i+f*f*(3.-2.*f)+.5; } return textureLod(uN,p/32.,0.).x; }
float fb(vec3 p){ return n3(p)*.5+n3(p*2.03+7.)*.25+n3(p*4.1+3.)*.125+.06; }
mat2 rot(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }
float ell(vec3 p, vec3 r){ float k=length(p/r); return k*(k-1.)/max(length(p/(r*r)),1e-5); }
float cap(vec3 p, vec3 a, vec3 b, float r1, float r2){ vec3 pa=p-a, ba=b-a; float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.); return length(pa-ba*h)-mix(r1,r2,h); }
float cyl(vec3 p, float r, float h, float e){ vec2 d=vec2(length(p.xz)-r+e,abs(p.y)-h+e); return min(max(d.x,d.y),0.)+length(max(d,0.))-e; }
float box(vec3 p, vec3 b, float r){ vec3 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }
float smin(float a, float b, float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
float smax(float a, float b, float k){ return -smin(-a,-b,k); }
vec2 U(vec2 a, vec2 b){ return a.x<b.x?a:b; }
// Ανά πρόσωπο: πλάτος προσώπου, σαγόνι, μάτι, μύτη, ηλικία, στροφή
struct F{ float w, jaw, eye, nose, age, yaw, brow, lip; };
F face(){ 
  if(who==0) return F(1.,1.,1.,1.15,.9,-.16,1.25,.9);
  if(who==1) return F(1.03,1.,1.42,.42,0.,.10,.50,.80);
  if(who==2) return F(1.02,.98,.94,1.05,1.,-.12,.7,.75);
  if(who==3) return F(.98,1.,.95,1.20,.95,.12,1.35,.9);
  if(who==4) return F(1.02,1.10,1.02,1.08,.45,-.14,1.25,1.);
  if(who==5) return F(.95,.90,1.14,.84,.08,.14,.75,1.15);
  if(who==6) return F(.98,1.05,1.05,1.,.25,.13,1.2,1.);
  if(who==7) return F(.97,.95,1.02,.94,.6,-.10,.8,.95);
  if(who==8) return F(1.0,.96,1.02,1.,1.,.08,.65,.8);
  if(who==9) return F(.98,1.05,1.06,1.,.2,-.06,1.2,1.);
  return F(1.10,1.02,1.05,1.9,1.,-.05,1.7,1.); }
vec3 H0(vec3 p){ F f=face(); vec3 h=p-vec3(0,.0,-.02); h.xz*=rot(f.yaw); return h+vec3(0,0,.02)-vec3(0,.115,0); }
vec3 HS(vec3 p){ vec3 h=H0(p); if(mood==4) h.y+=(who==10?.040:.034)*smoothstep(-.056,-.118,h.y)*smoothstep(-.05,.02,h.z)*smoothstep(.120,.070,abs(h.x)); return h; }
float rn(float a,float b){ return fract(sin(a*127.1+b*311.7+float(who)*17.3)*43758.5453); }
const float EX=.0325, EY=.0130;
// Το στόμα σε δικό του χώρο, καμπυλωμένο όσο χαμογελάει.
vec3 MO(vec3 h, out float w, out float op){ float k=.6, y=-.0600; w=.0250; op=.0; if(mood==1){ k=-5.5; op=.0085; w=.0195; y=-.0630; } if(mood==2){ k=7.5; w=.0345; y=-.0630; } if(mood==3){ k=8.5; w=.0590; op=.0195; y=-.0700; } if(mood==4){ k=3.0; w=.0440; op=.0330; y=-.0800; }
  F f=face(); w*=mix(1.,f.lip,.5); if(who==1){ y+=.011; w*=.86; } return vec3(h.x,h.y-y-k*h.x*h.x,h.z-.0685+5.0*h.x*h.x+(mood>2?-.0:0.)); }
float strands(vec3 h,float a){ return .55*n3(vec3(h.x*420.+18.*n3(h*22.),h.y*60.,h.z*200.))+.45*n3(vec3(h.x*170.+12.*n3(h*16.),h.y*34.,h.z*90.)); }
vec2 head(vec3 p){
  F c=face(); vec3 h=HS(p); vec2 r=vec2(length(h-vec3(0,-.02,0))-.30,1.); if(r.x>.06) return r; r=vec2(9.,1.);
  vec3 a=vec3(abs(h.x),h.yz); bool kid=who==1, beast=who==10; r=U(r,vec2(cap(p,vec3(0,.01,-.020),vec3(0,mood==4?-.19:-.14,-.030),who==5||who==1||who==7||who==2?.036:.043,.050),1.));
  if(who==4||who==5){ float y=p.y+.058, R0=.078+.34*max(y,-.01), l=length((p.xz-vec2(0,-.022))*vec2(1.,1.05)); float fo=.030+.006*cos(atan(p.x,p.z)*2.); float co=max(abs(l-R0)-.0045,abs(y-.024)-fo); co=min(co,max(abs(l-R0-.012-.10*max(.050-y,0.))-.0040,max(y-.050,.012-y-.030*smoothstep(.06,.0,abs(p.x))*step(0.,p.z)))); co=max(co,p.z>0.?.010+.62*max(y+.030,0.)-abs(p.x):-1.); r=U(r,vec2(co*.6,who==5?18.:10.5)); }
  // κρανίο, σαγόνι, ζυγωματικά, μύτη
  float f=ell(h-vec3(0,.040,-.020),vec3(.078*c.w,.108,.094)); f=smin(f,ell(h-vec3(0,kid?-.038:-.052,-.002),vec3(.058*c.jaw,kid?.056:.066,.070)),.045);
  f=smin(f,ell(a-vec3(.043*c.w,-.012,.042),vec3(kid?.027:.021,kid?.024:.016,.022)),.028);
  f=smin(f,cap(a,vec3(.010,.037,.074),vec3(.050,.034,.054),kid?.006:.0105,kid?.005:.008),.016);
  f=smax(f,-ell(a-vec3(.0315,.014,.085),vec3(.022*c.eye,.0140*c.eye,.022)),.014);
  f=smax(f,-ell(a-vec3(.048,-.036,.066),vec3(.016,.022,.014*(.3+.7*c.age))),.030);
  float ag=c.age; f=smax(f,-cap(a,vec3(.016,-.016,.090),vec3(.037+(mood>1?.006:0.),-.046,.076),.0012+.0016*ag,.0008+.0016*ag),.008);
  f=smax(f,-ell(a-vec3(.033,-.007,.078),vec3(.017,.0030,.010))-(1.-ag)*.004,.008);
  f=smin(f,cap(h,vec3(0,.034,.072),vec3(.001,-.016*mix(1.,c.nose,.4),.082+.016*c.nose),.0058+.0014*c.nose,.0105*mix(.72,1.,c.nose)),.012); f=smin(f,length(a-vec3(.0112*mix(.8,1.,c.nose),-.0175,.083))-.0070*mix(.75,1.,c.nose),.008);
  f=smin(f,ell(h-vec3(0,kid?-.080:-.098,kid?.050:.046),vec3((kid?.016:.024)*c.jaw,kid?.013:.018,kid?.015:.018)),.02);
  if(beast){ f=smin(f,cap(h,vec3(0,-.010,.100),vec3(.002,-.040,.118),.013,.006),.012); f=smin(f,ell(h-vec3(0,-.112,.050),vec3(.020,.030,.022)),.02); f=smin(f,cap(a,vec3(.014,.050,.078),vec3(.060,.040,.050),.014,.010),.012); }
  // ρυτίδες και δέρμα σαν σκαλισμένο ξύλο
  f+=ag*(.00042*sin(h.y*300.+4.*n3(h*20.)+a.x*40.)*smoothstep(.046,.060,h.y)+.0010*sin((a.x*.9-a.y*.5)*300.+3.*n3(h*30.))*smoothstep(.040,.055,a.x)*smoothstep(.045,.0,abs(h.y-.006)));
  f+=ag*.0006*sin(a.x*330.+h.y*60.)*smoothstep(.035,.0,abs(h.y+.066))*smoothstep(.012,.03,a.x);
  f+=(.25+.75*c.age)*(.0026*(n3(h*85.)-.5)+.0012*(n3(h*230.)-.5));
  float f0=f;
  // στόμα
  float mw,op; vec3 m=MO(h,mw,op); bool sc=who==9;
  float cut=9.; if(!sc){ float e=1.-pow(min(abs(m.x)/mw,1.),2.);
    float lu=ell(m-vec3(0,op*e+.0030-.0010*smoothstep(.005,.0,abs(m.x)),.002),vec3(mw*1.04,.0040*c.lip,.0058)), ld=ell(m-vec3(0,-op*e-.0042,.0015),vec3(mw*.78,.0052*c.lip,.0066)); if(mood>2){ lu-=.0006; }
    f=smin(f,min(lu,ld),.011); cut=op>.0?smax(ell(m-vec3(0,0,.004),vec3(mw,op,mood==4?.060:.040)),abs(m.x)-mw+.85*max(-m.z-.008,0.),.004):max(abs(m.y)-.0011*e,max(abs(m.x)-mw*.96,abs(m.z-.006)-.012)); f=smax(f,-cut,.003); }
  r=U(r,vec2(f*.82,1.));
  // δόντια: βελόνες με άνισο μήκος και κλίση, σε δύο σειρές, με ούλα, γλώσσα και σάλιο
  float fm=length(h-vec3(0,-.075,.050))-.085; if(!sc&&mood>2&&fm>.02) r=U(r,vec2(fm,7.)); else if(!sc&&mood>2){ for(int k=0;k<2;k++) for(int j=0;j<2;j++){ float s=k==0?1.:-1., fj=float(j); float tw=(beast?.0098:.0080)*(1.-.18*fj); float i0=floor(m.x/tw);
      for(int n=-1;n<2;n++){ float i=i0+float(n), q=i+float(k)*31.+fj*77.; float cx=(i+.5+.55*(rn(q,1.)-.5))*tw; if(abs(cx)>mw*.93) continue; float e=sqrt(1.-cx*cx/(mw*mw));
        float len=.0035+op*e*(mood==4?mix(.42,.98,rn(q,2.)):mix(.75,1.75,rn(q,2.)))*(rn(q,3.)>.80?1.35:1.)*(1.-.35*fj)*(k==1?.85:1.);
        vec3 b0=vec3(cx,s*(op*e+.0028),-.0015-.011*(1.-e)-fj*.0085), tp=b0+vec3((rn(q,4.)-.5)*.0085,-s*len,.0035*(rn(q,5.)-.2)); vec3 md=mix(b0,tp,.5)+vec3(0,0,.0016);
        float r0=tw*(.40+.14*rn(q,6.)); float d=min(cap(m,b0,md,r0,r0*.66),cap(m,md,tp,r0*.66,.00035)); r=U(r,vec2(d*.6,7.)); } 
      if(j==0&&abs(m.x)<mw*.97){ float e=sqrt(max(1.-m.x*m.x/(mw*mw),0.)); float gu=length(vec2(m.y-s*(op*e+.0040),(m.z+.0035+.011*(1.-e))*.8))-.0052-.0011*sin(m.x/tw*6.283)-.0012*n3(m*400.); gu=max(gu,max(cut+.0006,f0-.001)); r=U(r,vec2(gu*.6,8.)); } }
    float to=mood==4?ell(m-vec3(.003,-op*.72,-.030),vec3(.020,.0085,.026))-.0012*n3(m*500.)+.0016*smoothstep(.003,.0,abs(m.x-.003)):ell(m-vec3(0,-.004,-.020),vec3(mw*.7,op*.5,.010)); r=U(r,vec2(to*.8,8.));
    for(int i=0;i<3;i++){ float fi=float(i); float x=(rn(fi,9.)-.5)*mw*1.3, e=sqrt(1.-x*x/(mw*mw)), yy=clamp(m.y/(op*e),-1.,1.); float l=length(vec2(m.x-x-.0035*(rn(fi,8.)-.5)*(1.+yy),m.z+.002+.011*(1.-e)+.006*(1.-yy*yy)))-.00020-.0008*pow(abs(yy),6.); l=max(l,abs(m.y)-op*e); r=U(r,vec2(l*.6,32.)); } }
  // μάτια
  float es=c.eye, wide=mood==1?.0024:0.; vec3 e=a-vec3(EX,EY,.0560); float ba=length(e)-.0142*es; float up=mix(.0054+(kid?.0016:who==5||who==7?.0008:0.)+wide+(mood>2?(beast?-.0005:.0030):0.),-.0095,lid); float lU=max(length(e)-.0165*es,-(e.y-up*es+e.x*(kid?.02:.16)*(1.-lid*.7))), lD=max(length(e)-.0157*es,(e.y+(.0062+(kid?.0012:0.)+wide*.3)*es+.0012*cos(e.x*120.))); r=U(r,vec2(min(lU,lD)*.9,1.)); r=U(r,vec2(ba,2.));
  if(who==5||kid||who==7) { float l=max(abs(length(e-vec3(0,0,0))-.0172*es)-.0012,abs(e.y-up*es+e.x*(kid?.02:.16)*(1.-lid*.7)-.0006)-.0011); r=U(r,vec2(max(l,-e.z+.002)*.7,9.)); }
  // φρύδια: τα έσω άκρα ψηλά στον φόβο, χαμηλά στην κακία
  { float st=n3(vec3(h.x*260.,h.y*90.,2.)); vec3 b=a-vec3(.0315,.0420*mix(1.,1.06,es-1.)+(mood==1?.0050:mood>2?(beast?-.0020:.0040):0.)+(kid?.003:0.),.0785-(kid?.004:0.)); b.xy*=rot(mood==1?.40:mood>2?(beast?-.46:.16):mood==2?.10:.03); b.xz*=rot(.42); r=U(r,vec2((ell(b,vec3(.0210,.0050*c.brow,.0068*c.brow))-.0042*c.brow*(st-.4))*.55,3.)); }
  float st=strands(h,0.);
  // γένια και μουστάκια
  float rip=.0022*sin(h.x*620.+14.*n3(h*30.)+6.*n3(h*70.));
  if(who==0||who==3||who==4){ vec3 q=a-vec3(.0215,(mood>1?-.0410:-.0430),.0845); q.xy*=rot(mood>1?.02:.34); q.xz*=rot(.42); float mu=ell(q,who==4?vec3(.0270,.0078,.0110):vec3(.032,.0115,.0135))-.0040*(st-.4)-rip*.3; r=U(r,vec2(mu*.55,4.)); }
  if(who==0||who==3){ float be=ell(h-vec3(0,-.100,.022),vec3(.058,.078,.056)); if(who==3) be=smin(be,ell(h-vec3(0,-.215,.070),vec3(.060,.150,.046)),.06); be=smin(be,ell(a-vec3(.052,-.055,.008),vec3(.020,.050,.040)),.03); be=smax(be,h.y+(mood==4?.117:mood>2?.094:mood==1?.074:.040)-.95*max(a.x-(mood>2?.046:.030),0.),.010); be-=.0085*(st-.45)+rip*.8+.005*(n3(h*vec3(90.,24.,90.))-.5)+(who==3?.010*sin(h.x*70.+6.*n3(h*vec3(12.,7.,12.)))*smoothstep(-.10,-.24,h.y):0.); r=U(r,vec2(be*.5,4.)); }
  if(who==6||who==9){ float be=f-.0035-.0035*(st-.4)-rip*.25; be=max(be,h.y+.030-.9*max(a.x-.038,0.)); be=max(be,-(ell(m,vec3(mw+.004,op+.009,.05)))); be=max(be,-h.z-.01); r=U(r,vec2(be*.6,4.)); }
  if(beast){ float be=ell(h-vec3(0,-.160,.018),vec3(.040,.085,.040)); be=max(be,h.y+.108)-.010*(st-.3)-rip; r=U(r,vec2(be*.5,4.)); }
  // αυτιά
  if(who==3||who==4||who==5||beast){ vec3 q=a-vec3(.084*c.w,.004,-.018); float ea=beast?cap(a,vec3(.082,.010,-.02),vec3(.205,.075,-.045),.027,.003):ell(q,vec3(.011,.027,.018)); ea=smax(ea,-ell(a-(beast?vec3(.125,.040,-.010):vec3(.091,.006,-.008)),beast?vec3(.050,.018,.014):vec3(.008,.017,.010)),.008); r=U(r,vec2(ea*.8,1.)); }
  // --- μαλλιά, καπέλα, μαντίλια
  float nz=n3(p*11.)*.014, fu=n3(p*vec3(60.,16.,60.))*.010+n3(p*vec3(120.,34.,120.))*.006+nz;
  if(who==0||who==6||who==9){ // κουκούλες
    float ho=ell(h-vec3(0,.030,-.040),vec3(.136,.172,.150)); ho=smin(ho,cap(h,vec3(0,.13,-.05),vec3(0,who==0?.222:.180,-.095),.070,.020),.10); ho=smin(ho,ell(p-vec3(0,-.055,-.055),vec3(.155,.11,.125)),.075);
    float oy=who==0?-.018:-.010; float o=ell(h-vec3(0,oy,.128),vec3(.096,.146,.160)); ho=abs(ho+.007)-.010; ho=smax(ho,-o,.018); ho+=.007*sin(h.y*46.+h.x*14.+2.*sin(h.x*20.))*smoothstep(.0,.10,abs(h.x))*smoothstep(.10,-.05,h.y)-(who==0?fu*.9:nz*.6)+.008; r=U(r,vec2(ho*.72,10.));
    if(who!=0){ float fr=abs(o)-.004; float rim=length(vec2(ell(h-vec3(0,oy,.128),vec3(.098,.148,.162)),ell(h-vec3(0,.030,-.040),vec3(.139,.175,.153))))-(who==6?.017:.006); if(who==6) rim-=.013*(n3(h*vec3(170.,170.,90.)+6.*n3(h*40.))-.35)+.012*(n3(h*75.)-.4)+.008*(n3(h*34.)-.5); r=U(r,vec2(rim*(who==6?.45:.8),who==6?12.:10.)); }
    if(who!=0){ float ha=ell(h-vec3(.008,.085,.020),vec3(.070,.050,.066))-.012*(strands(h.yxz,0.)-.3); ha=max(ha,-(h.y-.058-.010*sin(h.x*60.+1.))); r=U(r,vec2(ha*.5,6.)); } }
  if(who==1||who==2||who==8){ // μαντίλια δεμένα
    vec3 q=h; float sc2=ell(h-vec3(0,.034,-.034),vec3(.112,.140,.132)); sc2=smin(sc2,ell(p-vec3(0,-.020,-.045),vec3(.088,.085,.090)),.05); float o=ell(h-vec3(0,who==1?-.012:-.020,.125),vec3(.083,who==1?.118:.112,.140)); 
    float fo=.0045*sin(atan(h.x,h.y+.13)*26.+4.*n3(h*9.))*smoothstep(.02,.09,length(h.xy-vec2(0,-.13)))+.003*sin(h.y*70.+a.x*50.); float sh=abs(sc2+.004)-.006+fo*.7; sh=smax(sh,-o,.012); float rim=length(vec2(o,sc2))-.0075; sh=smin(sh,rim,.008); r=U(r,vec2(sh*.7,10.));
    float ha=ell(h-vec3(0,.048,-.012),vec3(.082,.104,.096))-.006*(strands(h.yxz,0.)-.4); ha=max(ha,-(h.y-(who==1?.062:.072)+2.2*a.x*a.x*(who==1?-3.:3.))); r=U(r,vec2(ha*.5,6.));
    if(who!=8){ vec3 k=p-vec3(.0,mood==4?-.085:-.040,.072); float kn=ell(k,vec3(.024,.020,.018)); kn=smin(kn,ell((k-vec3(.030,-.032,.004)),vec3(.016,.040,.008)),.012); vec3 k2=k-vec3(-.028,-.030,.004); k2.xy*=rot(.5); kn=smin(kn,ell(k2,vec3(.014,.042,.008)),.012); kn+=.002*sin(k.x*260.+k.y*90.); float nk=cap(vec3(abs(p.x),p.yz),vec3(.0,mood==4?-.085:-.040,.066),vec3(mood==4?.084:.070,mood==4?.0:.040,.010),.012,.020); r=U(r,vec2(min(kn,nk)*.75,10.)); }
    else { vec3 s=p-vec3(0,mood==4?-.135:-.055,-.01); s.yz*=rot(.25); float w1=length(vec2(length(s.xz*vec2(1.,1.05))-.088,s.y*.72))-.040; s.xy*=rot(.22); w1=smin(w1,length(vec2(length(s.xz*vec2(1.,1.05))-.102,(s.y+.050)*.8))-.036,.012); w1+=.006*sin(atan(s.x,s.z)*11.+s.y*60.)-.006*n3(p*40.); r=U(r,vec2(w1*.75,10.));
      vec3 o2=h-vec3(.103,.070,.052); vec3 ax=normalize(vec3(.55,.18,.8)); float u=dot(o2,ax); vec3 s2=o2-ax*u; float rr=length(s2); vec3 e1=normalize(cross(ax,vec3(0,1,0))), e2=cross(ax,e1); float an=atan(dot(s2,e2),dot(s2,e1)); float R2=.027; float d=length(o2)-R2; if(d<.03){ float w=rr/R2; float pet=abs(fract(w*2.6-an/6.2832+.2*sin(an*2.5))-.5); d=length(o2)-R2*(.94+.10*cos(an*2.5))-.004*smoothstep(0.,.3,pet)+.006; d=max(d,u-R2*(.45+.35*w)+.013*smoothstep(.22,.0,pet)*(1.-.4*w)); } r=U(r,vec2(d*.6,13.)); vec3 lf=o2-vec3(-.008,-.030,.004); lf.xy*=rot(.7); r=U(r,vec2(ell(lf,vec3(.022,.009,.004))*.7,14.)); } }
  if(who==3){ // καλυμμαύχι και μαλλιά
    vec3 q=h-vec3(0,.128,-.030); q.yz*=rot(-.06); float rr=.097+.09*max(q.y,0.); float ka=max(length(q.xz*vec2(1.,.92))-rr,abs(q.y)-.066)-.003; ka=min(ka,length(vec2(length(q.xz*vec2(1.,.92))-rr-.004,q.y-.066))-.0055); r=U(r,vec2(ka*.9,10.));
    float ha=ell(a-vec3(.072,-.040,-.030),vec3(.024,.120,.050)); ha=smin(ha,ell(h-vec3(0,.02,-.055),vec3(.086,.100,.072)),.03)-.012*(st-.4)-rip; r=U(r,vec2(ha*.5,6.)); }
  if(who==4){ // πηλήκιο του ταχυδρόμου
    vec3 q=h-vec3(0,.100,-.026); q.yz*=rot(-.10); float ba2=max(length(q.xz*vec2(1.,.90))-.0905,abs(q.y)-.021)-.003; float to=ell(q-vec3(0,.046,.004),vec3(.122,.033,.126)); to=smin(to,cyl(q-vec3(0,.026,0),.098,.014,.006),.02); float vi=max(max(ell(q-vec3(0,-.016-.0,.082),vec3(.082,.030,.062)),-(ell(q-vec3(0,-.024,.080),vec3(.084,.031,.064)))),-q.z+.050); r=U(r,vec2(min(ba2,to)*.85,10.)); r=U(r,vec2(vi*.7,15.)); r=U(r,vec2(length(vec2(length(q.xz*vec2(1.,.90))-.0945,q.y+.012))-.0035,16.)); vec3 b=q-vec3(0,.030,.108); b.yz*=rot(-.25); float em=max(length(b.xy)-.0145,abs(b.z)-.004); em=min(em,length(vec2(length(b.xy)-.0145,b.z-.003))-.002); em=min(em,cap(b,vec3(-.006,0,.004),vec3(.007,.002,.004),.004,.0025)); r=U(r,vec2(em,16.));
    float ha=ell(h-vec3(0,.042,-.030),vec3(.085,.098,.092))-.006*(st-.4); ha=max(ha,h.z-.030+.8*max(.02-h.y,0.)); ha=max(ha,-h.y-.045); r=U(r,vec2(ha*.5,6.)); }
  if(who==5){ // πλεξούδα γύρω από το κεφάλι
    float ss=strands(vec3(h.x*.8,h.z,h.y),0.); float ha=ell(h-vec3(0,.050,-.026),vec3(.090,.110,.104)); float pa=.0016*sin(atan(h.y-.05,a.x+.004)*44.+2.*n3(h*20.)); ha=ha-.006*(ss-.4)+pa; float fl=ell(h-vec3(0,-.014,.118),vec3(.078,.098,.110)); ha=smax(ha,-fl,.012); ha=smin(ha,ell(h-vec3(0,-.005,-.100),vec3(.052,.050,.036)),.03); r=U(r,vec2(ha*.6,6.));
    vec3 q=h-vec3(0,.094,-.020); q.yz*=rot(.42); float an=atan(q.x,q.z), l=length(q.xz*vec2(1.,.92)); float br=9.; for(int k=0;k<3;k++){ float ph=an*13.+float(k)*2.094; vec2 cc=vec2(l-.086-.0095*sin(ph),q.y-.0075*sin(ph*2.)); br=smin(br,length(cc)-.0125,.004); } br-=.0009*sin(an*110.+q.y*260.+3.*n3(h*30.))+.003*(n3(vec3(an*40.,q.y*300.,l*300.))-.5); r=U(r,vec2(br*.55,6.)); 
    vec3 w=a-vec3(.076,-.012,.026); r=U(r,vec2(min(cap(a,vec3(.073,.03,.040),vec3(.079,-.030,.032),.0028,.0010),cap(a,vec3(.073,.03,.040),vec3(.070,-.010,.046),.0022,.0008)),6.)); }
  if(who==7){ // πλεκτός σκούφος
    vec3 q=h-vec3(0,.072,-.030); float an=atan(q.x,q.z); float be=ell(q-vec3(0,.012,0),vec3(.103,.108,.112)); be=max(be,-q.y-.002); float rib=.0032*sin(an*52.)+.0012*sin(q.y*330.); be+=rib*.8; be=min(be,(length(vec2(length(q.xz*vec2(1.,.93))-.099,(q.y-.008)*.55))-.0135+rib)); be=min(be,length(h-vec3(0,.205,-.035))-.022-.010*n3(h*150.)); r=U(r,vec2(be*.7,10.));
    float ha=ell(a-vec3(.074,-.006,-.006),vec3(.021,.066,.050))-.010*(st-.4)-rip*.8; ha=min(ha,(ell(h-vec3(.022,.058,.062),vec3(.052,.018,.022))-.008*(strands(h.yxz,0.)-.3))); r=U(r,vec2(ha*.5,6.)); }
  if(beast){ float ha=ell(h-vec3(0,.060,-.040),vec3(.118,.128,.110)); ha=smin(ha,ell(a-vec3(.100,-.070,-.030),vec3(.045,.130,.050)),.05); ha=smax(ha,-ell(h-vec3(0,-.02,.120),vec3(.090,.125,.120)),.02)-.030*(n3(h*vec3(50.,13.,50.))-.35)-.016*(st-.4)-rip*1.5; r=U(r,vec2(ha*.42,6.)); }
  if(beast){ vec3 c0=vec3(.150,-.235,.150); vec3 b=H0(p); b.x=abs(b.x); b-=c0; b.xy*=rot(-.16); float ha=cap(b,vec3(.03,-.16,-.10),vec3(.005,-.03,-.01),.030,.022); ha=smin(ha,ell(b,vec3(.036,.040,.018)),.02); for(int i=0;i<5;i++){ float g=float(i)-1.5; vec3 k0=i==4?vec3(-.030,-.010,.006):vec3(g*.0185,.026,.002), k1=i==4?vec3(-.066,.026,.026):vec3(g*.033,.088-abs(g)*.008,.020), k2=i==4?vec3(-.078,.060,.046):vec3(g*.040,.128-abs(g)*.012,.048); ha=smin(ha,cap(b,k0,k1,.0100,.0082),.010); ha=smin(ha,length(b-k1)-.0098,.006); ha=smin(ha,cap(b,k1,k2,.0078,.0062),.006); vec3 k3=k2+vec3(g*.002,.020,.030); float cl=cap(b,k2,k3+vec3(0,.014,.004),.0062,.0006); r=U(r,vec2(cl*.8,15.)); } r=U(r,vec2((ha-.0025*(n3(h*130.)-.5))*.8,1.)); }
  if(beast||horns_>0){ vec3 p0=vec3(.062,.120,.0), p1=p0+vec3(.060,.060,-.010), p2=p0+vec3(.120,.085,.004), p3=p0+vec3(.150,.165,.030); float d=cap(a,p0,p1,.034,.029); d=smin(d,cap(a,p1,p2,.029,.020),.018); d=smin(d,cap(a,p2,p3,.020,.003),.014); d+=.0028*sin(length(a-p0)*210.+2.*n3(h*20.)); r=U(r,vec2(d*.8,17.)); }
  return r; }
vec2 seat(vec3 p){ // η καρέκλα της ταινίας: τρεις πήχες, ψάθα. Τα πόδια της πατάνε στο -1.30
  vec2 r=vec2(99.,30.); p.y+=1.30; p.xz*=rot(.10); vec3 q=vec3(abs(p.x),p.yz); float wb=.004*(n3(p*9.)-.5);
  float w=cap(q,vec3(.150,.0,-.140),vec3(.150,.36,-.125),.0135,.0165); w=smin(w,cap(q,vec3(.150,.36,-.125),vec3(.158,.80,-.180),.0165,.0120),.01); w=min(w,length(q-vec3(.158,.812,-.181))-.0165); w=min(w,cap(q,vec3(.176,0.,.150),vec3(.172,.375,.140),.0135,.0175));
  for(int i=0;i<3;i++){ float y=.48+.125*float(i), z=-.142-.040*(y-.36)*2.2; vec3 b=p-vec3(0,y+.012*cos(p.x*9.),z-.20*p.x*p.x+.004); w=min(w,box(b,vec3(.150,.027-.002*float(i),.0065),.005)); }
  w=min(w,min(cap(q,vec3(0,.15,.147),vec3(.174,.15,.147),.0085,.0085),min(cap(q,vec3(0,.21,-.133),vec3(.150,.21,-.133),.0085,.0085),min(cap(q,vec3(.160,.12,-.135),vec3(.174,.12,.147),.0085,.0085),cap(q,vec3(.160,.22,-.132),vec3(.174,.22,.145),.0085,.0085))))); r=U(r,vec2((w+wb)*.9,30.));
  float k=.5*(p.z+.14)/.28; vec3 b=p-vec3(0,.372-.010*exp(-dot(p.xz,p.xz)*60.),.004); float se=box(vec3(b.x/(1.+.10*k),b.yz),vec3(.166,.017,.150),.015); bool sd=abs(p.x)*.92>abs(p.z-.004); se-=.0022*sin((sd?p.x:p.z)*620.+1.5*n3(p*30.)); r=U(r,vec2(se*.7,31.)); return r; }
vec2 body(vec3 p){ // από το πιγούνι ως το χώμα, στο -1.62
  vec2 r=vec2(99.,20.); vec3 q=vec3(abs(p.x),p.yz); float y=p.y, ang=atan(p.x,p.z+.02), wob=n3(vec3(p.x*3.+float(who)*9.,y*1.3,p.z*3.)); bool beast=who==10;
  float sz=who==1?.80:1.; // η Λενιώ έχει στενότερους ώμους
  if(who==0||beast){ // κάπα από κατσικόμαλλο
    float d=-y, Y=d+.005; float R1=mix(.085,.268,smoothstep(.045,.25,Y+.115)); R1+=.075*smoothstep(.34,1.2,Y); float fo=(.013*sin(ang*9.+1.2+Y*1.5)+.010*sin(ang*17.-Y*2.))*smoothstep(.20,.70,Y); float co=(length(vec2(p.x,(p.z+.055)*1.42))-R1+fo)*.62; co=smax(co,-(Y-.0-.02),.05); co=max(co,y<-1.36-.03*sin(ang*13.)?-(y+1.36+.03*sin(ang*13.)):co);
    float shag=n3(p*vec3(60.,16.,60.))*.010+n3(p*vec3(120.,34.,120.))*.006+n3(p*11.)*.014+(beast?.022*(n3(p*vec3(34.,9.,34.))-.3):0.); float gap=abs(p.x-.012-.02*sin(Y*5.))-.006-.050*smoothstep(.62,.20,Y)-.012*smoothstep(.7,1.3,Y); co=smax(co,-max(gap,-(p.z-.02)),.022); r=U(r,vec2((co-shag+.012)*(beast?.6:.8),20.));
    r=U(r,vec2(ell(p-vec3(0,-.40,-.04),vec3(.17,.34,.120)),21.)); r=U(r,vec2(max(cap(q,vec3(.06,-.6,-.02),vec3(.075,-1.5,-.01),.085,.055),-1.0),22.)); }
  else {
    bool skirt=who==2||who==8||who==3||who==5||who==7||who==1; float robe=who==3?1.:0.;
    float w=mix(.205,who==5?.148:.185,smoothstep(.1,.52,-y))+(skirt?.145:.075)*pow(smoothstep(.5,1.5,-y),skirt?.85:1.1); float d=w*.68; float hem=who==3?1.58:who==5?1.20:who==7?1.02:who==1?1.10:skirt?1.54:1.30;
    float fold=(sin(ang*8.+wob*6.+1.)*.6+sin(ang*19.+wob*9.)*.3)*(skirt?.026:.020)*smoothstep(.45,1.2,-y); float k=(length(vec2(p.x/w,p.z/d))-1.)*d-fold; float bo=max(k,-hem-y+.014*sin(ang*6.+2.)); bo=smax(bo,(y+.030+.62*length(vec2(max(abs(p.x)-.04,0.),p.z*.9)))*.84,.07)-.012; bo=smin(bo,cap(q,vec3(.0,-.045,-.01),vec3(.175,-.125,-.01),.085,.085),.09);
    bool clasp=who==2||who==8||who==1; float pull=(n3(vec3(p.x*9.+y*7.,y*15.-p.x*9.,p.z*9.))-.5)*.030;
    float arm=clasp?smin(cap(q,vec3(.19,-.16,0),vec3(.235,-.50,.05),.072,.066),cap(q,vec3(.235,-.50,.05),vec3(.07,-.60,.21),.062,.050),.03):smin(cap(q,vec3(.215,-.16,0),vec3(.270,-.53,-.01),.075,.066),cap(q,vec3(.270,-.53,-.01),vec3(.258,-.86,.07),robe>.5?.075:.066,robe>.5?.090:.058),.03); arm+=sin(-y*46.+p.x*14.+wob*9.)*.004*smoothstep(.34,.5,-y)*smoothstep(.72,.56,-y);
    float cl=smin(bo,arm,.022)+pull*.5; bool open=who==4||who==6||who==9||who==5||who==7||who==1; if(open) cl=max(cl,-(length(vec2(abs(p.x-.012-.01*sin(y*9.)),p.z-d-.012))-.006)); r=U(r,vec2(cl*.72,20.));
    if(who==5||who==7||who==1||who==2||who==8){ float w2=(who==5||who==1||who==7?.135:.19)+(who==5||who==1||who==7?.150:.120)*pow(smoothstep(.6,1.55,-y),.9); float fo2=(sin(ang*11.+wob*4.)*.5+sin(ang*23.+wob*6.)*.3)*.02; float sk=max((length(vec2(p.x/w2,p.z/(w2*.70)))-1.)*w2*.70-fo2,max(y+.8,-1.50-y+.012*sin(ang*7.))); r=U(r,vec2(sk*.7,24.)); }
    if(who==4||who==5||who==1||who==9||who==6||who==7){ // γιακάς
      vec3 c=p-vec3(0,-.040,-.012); float cr=length(c.xz*vec2(1.,1.1)); float co=max(abs(cr-.098-.45*max(-c.y,0.))-.006,abs(c.y+.014)-.040-(.016)*cos(ang*1.)); co=max(co,-(c.z-.03)*.0+(abs(p.x)<.016+.5*max(-c.y+.03,0.)&&p.z>0.?.02-abs(p.x):-1.)); if(who==1||who==7) r=U(r,vec2(co*.6,20.)); for(int i=0;i<5;i++){ vec3 b=p-vec3(.045,-.24-float(i)*.15,d*1.0+.003); if(who!=6&&who!=9) r=U(r,vec2(ell(b,vec3(.014,.014,.010)),who==4?16.:26.)); } }
    if(who==4){ float st=max(abs(dot(p.xy-vec2(.0,-.45),normalize(vec2(.86,.55))))-.017,abs(k-.016)-.005); st=max(st,max(y+.10,-.80-y)); r=U(r,vec2(st*.6,27.)); vec3 b=p-vec3(-.245,-.90,.10); r=U(r,vec2(box(b,vec3(.085,.105,.045),.02),27.)); r=U(r,vec2(box(b-vec3(0,.03,.045),vec3(.088,.075,.008),.01),27.)); r=U(r,vec2(box(b-vec3(0,-.035,.055),vec3(.014,.018,.006),.003),16.)); }
    if(who==3){ float ch=abs(length(vec2(p.x,(y+.06)*.62))-.118)-.0035; ch=max(ch,y+.10); r=U(r,vec2(max(ch,abs(k-.012)-.004)*.6,16.)); vec3 b=p-vec3(0,-.330,d+.022); float cx=min(box(b,vec3(.0085,.050,.005),.002),box(b-vec3(0,.014,0),vec3(.032,.0085,.005),.002)); r=U(r,vec2(cx,16.)); }
    if(who==2||who==8){ float ed=.62-abs(p.x)*1.25; float sh=smin(cap(q,vec3(0,who==2?-.085:-.045,0),vec3(.18,-.160,0),who==2?.094:.112,.105),cap(q,vec3(.18,-.155,0),vec3(.235,-.44,.03),.105,.09),.06); sh=smin(sh,max((length(vec2(p.x/.235,p.z/.165))-1.)*.165,max(y+.1,-.5-y)),.05); sh+=.007*sin((p.y*1.2+abs(p.x)*.8)*38.+wob*6.); sh=max(sh,-.52-y+.25*abs(abs(p.x)-.12)); r=U(r,vec2(sh*.7,23.)); float x=p.x*70.; float fr=max(max(abs(sh)-.006,abs(-.545-y+.25*abs(abs(p.x)-.12))-.028),.30-abs(fract(x)-.5)); r=U(r,vec2(max(fr,0.)*.5+.0015,23.)); }
    if(who==7||who==9){ vec3 s=p-vec3(0,who==9?.005:-.050,-.004); s.yz*=rot(.22); float R0=who==9?.094:.088; float w1=length(vec2(length(s.xz*vec2(1.,1.02))-R0,s.y*(who==9?.55:.74)))-(who==9?.034:.040); s.xy*=rot(-.20); w1=smin(w1,length(vec2(length(s.xz*vec2(1.,1.04))-.102,(s.y+.060)*.8))-.038,.010); w1+=.0016*sin(atan(s.x,s.z)*70.+s.y*220.)+.007*sin(s.y*55.+2.*sin(s.x*16.))-.006*n3(p*30.); vec3 t=p-vec3(.060,-.225,.120+.10*min(-p.y,.2)); t.xy*=rot(.06); float ta=box(t,vec3(.040,.165,.010),.010)+.0016*sin(t.x*230.)+.003*sin(t.y*40.); r=U(r,vec2(min(w1*.75,ta*.8),28.)); }
    if(clasp) r=U(r,vec2(smin(ell(q-vec3(.03,-.615,.235),vec3(.05,.034,.034)),ell(p-vec3(.0,-.605,.262),vec3(.045,.028,.02)),.02),29.)); else r=U(r,vec2(smin(ell(q-vec3(.258,-.930,.085),vec3(.043,.062,.043)),ell(q-vec3(.232,-.918,.115),vec3(.017,.042,.02)),.02),who==3?1.:29.)); }
  float fx=who==2||who==8||who==3?.085:.095; float bt=smin(cap(q,vec3(fx,-1.0,0),vec3(fx+.003,-1.54,0),.064,.058),ell(q-vec3(fx+.014,-1.575,.06),vec3(.060,.045,.115)),.05); bt=max(bt,-1.615-y)+sin(-y*60.+wob*6.)*.0025; r=U(r,vec2(bt*.9,22.)); return r; }
const float BK=.80;
vec3 BS(vec3 p){ if(mood==4) p.y+=who==10?.03:.055; p.y+=who==0?.012:who==2?.040:who==8?.020:.028; p/=BK; if(who==1) p.x/=.80; return p; }
vec2 map(vec3 p){ if(who==11) return seat(p); vec2 b=body(BS(p)); b.x*=BK*(who==1?.80:1.); vec2 h=head(p); return U(h,b); }
vec3 nor(vec3 p,float e){ vec3 n=vec3(0.); for(int i=0;i<4;i++){ vec3 k=.5773*(2.*vec3((((i+3)>>1)&1),((i>>1)&1),(i&1))-1.); n+=k*map(p+k*e).x; } return normalize(n); }
float sh(vec3 p, vec3 l, float mx, float k){ float t=.006, r=1.; for(int i=0;i<34;i++){ float d=map(p+l*t).x; r=min(r,.5+.5*k*d/t); if(r<0.||t>mx) break; t+=clamp(d,.005,.06); } r=clamp(r,0.,1.); return r*r*(3.-2.*r); }
float ggx(vec3 n, vec3 v, vec3 l, float r){ vec3 h=normalize(v+l); float a=r*r,a2=a*a,nh=max(dot(n,h),0.),nl=max(dot(n,l),0.),nv=max(dot(n,v),1e-3); float d=nh*nh*(a2-1.)+1.; float D=a2/(3.1416*d*d),k=(r+1.)*(r+1.)/8.; return D*.25*nl/((nl*(1.-k)+k)*(nv*(1.-k)+k)); }
vec3 cloth(){ return who==0?vec3(.105,.084,.064):who==1?vec3(.050,.082,.125):who==2?vec3(.030,.026,.030):who==3?vec3(.026,.025,.030):who==4?vec3(.040,.058,.100):who==5?vec3(.048,.088,.066):who==6?vec3(.098,.092,.052):who==7?vec3(.120,.078,.048):who==8?vec3(.040,.030,.036):who==9?vec3(.072,.080,.092):vec3(.050,.042,.036); }
vec3 hat(){ return who==1?vec3(.30,.115,.070):who==2?vec3(.032,.028,.034):who==8?vec3(.050,.028,.036):who==7?vec3(.290,.175,.045):who==0?vec3(.105,.084,.064):cloth(); }
vec3 hairc(){ return who==2||who==8?vec3(.34,.33,.33):who==1?vec3(.115,.060,.030):who==3?vec3(.33,.32,.31):who==7?vec3(.200,.165,.135):who==4?vec3(.075,.060,.052):who==5?vec3(.034,.022,.018):who==10?vec3(.040,.034,.032):vec3(.040,.027,.020); }
vec3 tone(vec3 x){ const mat3 A=mat3(.60,.076,.0284,.354,.908,.134,.048,.0160,.838); x=mix(x,A*x,.72); vec3 a=x*(x+.0245786)-.000090537,b=x*(.983729*x+.4329510)+.238081; x=a/b; const mat3 B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); return pow(clamp(mix(x,B*x,.72),0.,1.),vec3(1./2.2)); }
uniform float turn; vec3 TU(vec3 v){ v.xz*=rot(turn); return v; }   // στροφή όλου του σώματος
uniform int dry;   // μέσα στο σπίτι, με το χιόνι λιωμένο
void main(){
  vec2 u=(gl_FragCoord.xy+J)/R; vec2 s=V.xy+u*V.zw; vec3 ro=vec3(0,-.10,3.1); vec3 rd=normalize(vec3(s,0.)-ro); ro=TU(ro); rd=TU(rd); float t=2.2; vec2 m; bool hit=false;
  for(int i=0;i<150;i++){ m=map(ro+rd*t); if(m.x<.0004){ hit=true; break; } t+=m.x*.85; if(t>4.2) break; }
  if(!hit){ O=vec4(0); return; }
  vec3 p=ro+rd*t; float id=m.y; bool hd=id<19.5; vec3 n=nor(p,hd?.0008:.0018), v=-rd, h=HS(p), q=vec3(abs(h.x),h.yz); F c=face(); vec3 a=vec3(.1); float r=.9,sp=.03,ss=0.; vec3 em=vec3(0.); bool kid=who==1, beast=who==10;
  float mw,op; vec3 mo=MO(h,mw,op);
  if(id<1.5){ a=beast?vec3(.120,.115,.110):kid?vec3(.50,.340,.270):who==5?vec3(.46,.310,.240):vec3(.40,.262,.195); vec3 red=beast?vec3(.17,.10,.085):vec3(.47,.185,.130); a=mix(a,red,smoothstep(.045,.0,length(q-vec3(.0,-.016,.098)))*(kid?.45:.55)+smoothstep(kid?.030:.040,.0,length(q-vec3(.045,-.018,.055)))*(kid?.65:.35)); float ro_=mix(.45,1.,c.age); a*=mix(1.,.62+.42*n3(h*90.)+.30*n3(h*260.),ro_); a=mix(a,a*vec3(1.05,.80,.74),smoothstep(.45,.7,n3(h*46.))*.5*ro_); a*=1.-.30*smoothstep(.045,.095,h.y);
    a=mix(a,a*vec3(.46,.36,.34),smoothstep(.030*c.eye,.008,length((q-vec3(EX,.016,.07))*vec3(1.,1.15,1.)))*(mood>2?.95:mix(.30,.55,c.age)));
    if(who==4||who==0) a*=mix(vec3(1.),vec3(.58,.56,.58),smoothstep(-.022,-.045,h.y-.5*max(q.x-.03,0.))*.7*(.5+n3(h*300.)));
    float lp=max(abs(mo.y)-op*(1.-pow(min(abs(mo.x)/mw,1.),2.))-.0070*c.lip*(1.-.75*pow(min(abs(mo.x)/mw,1.),2.)),(abs(mo.x)-mw)*.8); vec3 lc=beast?vec3(.10,.05,.045):who==5?vec3(.40,.075,.065):kid?vec3(.44,.170,.145):vec3(.30,.130,.105); a=mix(a,lc*(.8+.4*n3(h*vec3(300.,90.,90.))),smoothstep(.0022,-.0008,lp)*.85);
    if(mood>2){ float in_=smoothstep(.0030,-.0015,ell(mo-vec3(0,0,.004),vec3(mw,op,.060)))*smoothstep(.002,-.008,mo.z); a=mix(a,vec3(.075,.012,.010)*smoothstep(-.045,-.006,mo.z),in_); }
    if(op>0.?ell(mo-vec3(0,0,.004),vec3(mw,op,.034))<.0018&&h.z<.095&&abs(mo.y)<op*1.02:abs(mo.y)<.0014&&abs(mo.x)<mw*.95) a=op>0.?vec3(.035,.006,.005):a*.25;
    if(mood>2){ float fr=smoothstep(.115,.055,length(h.xy-vec2(0,-.02))); float pale=dot(a,vec3(.35,.5,.15)); a=mix(a,vec3(1.02,.96,.86)*pale,.55*fr*(beast?.0:1.));   // χλωμό, με φλέβες γύρω από το στόμα και τα μάτια
      float vn=abs(n3(vec3(q.xy*70.,5.)+1.6*n3(vec3(q.xy*130.,1.)))-.5)+.10*n3(h*380.); float near=max(smoothstep(.95,.0,abs(length(vec2(mo.x/mw,mo.y/(op*1.9)))-1.)),smoothstep(.034,.018,length(q.xy-vec2(EX,.008)))); a=mix(a,a*vec3(.50,.36,.46),smoothstep(.090,.030,vn)*near*.6*fr); a*=mix(1.,.62,smoothstep(.030,.016,length((q.xy-vec2(EX,.010))*vec2(.8,1.)))*fr);
      float tear=max(abs(mo.y-.0015-1.6*max(abs(mo.x)-mw,0.))-.0016*smoothstep(mw+.020,mw,abs(mo.x))-.0006*n3(h*500.),mw-.004-abs(mo.x)); tear=max(tear,abs(mo.x)-mw-.020); a=mix(a,vec3(.050,.006,.005),smoothstep(.0012,-.0002,tear)*fr);
      a*=mix(1.,.45,smoothstep(.016,.002,abs(ell(mo-vec3(0,0,.004),vec3(mw,op,.034))))*.7*fr); }
    r=mood>2?.38:.48; sp=.04; ss=.35; }
  else if(id<2.5){ vec3 e=vec3(h.x-sign(h.x)*EX,h.y-EY,h.z-.056); float g=length(e.xy-vec2(gaze*.0046*c.eye,-.0006)); if(mood>2||beast){ float ve=smoothstep(.62,.50,abs(n3(vec3(e.xy*420.,3.))-.5)*2.+.35*n3(vec3(e.yx*900.,1.))); a=mix(vec3(.115,.090,.070),vec3(.090,.010,.008),ve*smoothstep(.006,.014,g)*.8); a*=smoothstep(.0175*c.eye,.007*c.eye,g)*.8+.2; float R0=beast?.0078:.0047; a=mix(a,vec3(.010,.004,.002),smoothstep(R0*1.25,R0*.95,g)); em=vec3(1.,.42,.07)*glow*smoothstep(R0,R0*.72,g)*(beast?1.-.98*smoothstep(.0021,.0012,abs(e.x-gaze*.004)):1.-.98*smoothstep(R0*.50,R0*.34,g))*(beast?1.5:.85)*(.55+.6*n3(vec3(atan(e.y,e.x)*9.,g*300.,2.))); } else { vec3 ir=who==1?vec3(.075,.105,.120):who==5?vec3(.060,.090,.050):who==2||who==8||who==3?vec3(.110,.120,.130):vec3(.075,.038,.018); float R0=.0074*mix(1.,c.eye,.8); a=mix(vec3(.40,.345,.305),ir*(.7+.8*smoothstep(R0*.4,R0*.9,g)),smoothstep(R0,R0*.86,g)); a=mix(a,vec3(.004),smoothstep(R0*.50,R0*.42,g)); a*=smoothstep(.0175*c.eye,.010*c.eye,abs(e.x))*.6+.4; } r=.08; sp=.05; }
  else if(id<4.5||id>5.5&&id<6.5){ vec3 b=id<3.5?(who==2||who==8||who==3||who==0?vec3(.21,.20,.195):hairc()*.8):id<4.5?(who==0||who==3?vec3(.0):hairc()):hairc(); float w=strands(id>5.5&&who!=3&&who!=7&&!beast?h.yxz:h,0.); if(who==0&&id<4.5||who==3&&id>3.5&&id<4.5) a=mix(vec3(.115,.105,.100),vec3(.37,.355,.345),smoothstep(.20,.80,w)); else a=b*(.45+1.1*w); r=.62; sp=.045; ss=.2; }
  else if(id<7.5){ float e=sqrt(max(1.-mo.x*mo.x/(mw*mw),.02)), ro2=smoothstep(.15,1.02,abs(mo.y)/(op*e)); a=mix(vec3(.50,.43,.29),vec3(.16,.070,.028),ro2*(.55+.7*n3(h*vec3(420.,60.,200.)))); a*=.55+.7*n3(h*vec3(700.,120.,300.)); a*=smoothstep(-.034,-.004,mo.z+.011*(1.-e)); r=.16; sp=.06; }
  else if(id<8.5){ a=vec3(.085,.016,.015)*(.5+.9*n3(h*260.))*(mood==4?smoothstep(-op*1.25,-op*.55,mo.y)*.8+.2:1.); a*=smoothstep(-.050,-.004,mo.z)*.9+.1; r=.18; sp=.06; }
  else if(id<9.5){ a=vec3(.014,.010,.009); }
  else if(id>17.6&&id<18.5){ a=vec3(.34,.29,.22)*(.7+.5*n3(p*160.)); ss=.2; }
  else if(id<10.8){ float w=n3(h*vec3(150.,40.,150.)); a=hat()*(who==0?(.5+1.1*w):(.65+.6*n3(h*120.)))*(.7+.6*n3(p*9.)); if(kid){ vec2 g=vec2(atan(h.x,h.z+.03)*.13,h.y)*46.; vec2 i=floor(g), fr=fract(g)-.5; float fl=length(fr)-.24-.06*cos(atan(fr.y,fr.x)*5.); a=mix(a,vec3(.55,.42,.24),smoothstep(.04,-.02,fl)*.85); a=mix(a,vec3(.12,.16,.10),smoothstep(.10,.06,length(fr))); } if(who==7){ float an=atan(h.x,h.z+.03); a*=.55+.75*smoothstep(-.6,.8,sin(an*52.)); a=mix(a,vec3(.40,.34,.25)*(.6+.5*n3(h*90.)),step(.172,h.y)+smoothstep(.006,.0,abs(h.y-.108))*.8*step(.3,fract(an*8.+.1))); } if(who==4) a*=1.15; ss=.12; }
  else if(id<12.5){ a=vec3(.24,.19,.14)*(.35+1.1*n3(h*vec3(150.,150.,60.))); ss=.3; }
  else if(id<13.5){ a=mix(vec3(.50,.012,.022),vec3(.26,.004,.014),n3(h*60.)); r=.6; ss=.5; }
  else if(id<14.5){ a=vec3(.05,.09,.03); r=.6; }
  else if(id<15.5){ a=vec3(.014,.013,.014); r=.20; sp=.05; }
  else if(id<16.5){ a=vec3(.50,.33,.13)*(.6+.5*n3(p*70.)); r=.32; sp=.5; if(who==3) a=vec3(.42,.40,.36); }
  else if(id<17.5){ float g=n3(h*vec3(70.,70.,70.)); a=mix(vec3(.11,.085,.065),vec3(.030,.024,.020),smoothstep(.05,.18,length(q-vec3(.062,.120,0.))))*(.5+g); r=.45; sp=.045; }
  else if(id<20.5){ vec3 p=BS(p); float w=who==0||beast?n3(p*vec3(150.,30.,150.)):fb(p*vec3(160.,60.,160.)); a=cloth()*(who==0||beast?.45+1.2*w:.55+.9*w)*(.65+.65*fb(p*9.)); ss=.12; if(who==6||who==9) { r=.7; } }
  else if(id<21.5){ vec3 p=BS(p); float w=.5+.5*sin(p.y*700.); a=vec3(.150,.120,.085)*(.45+.4*w+.3*n3(p*50.)); }
  else if(id<22.5){ a=vec3(.045,.030,.022)*(.5+fb(p*9.)); r=.5; sp=.04; }
  else if(id<23.5){ vec3 p=BS(p); float w=fb(p*vec3(120.)); a=(who==8?vec3(.085,.020,.028):vec3(.060,.050,.062))*(.5+.9*w); vec2 g=abs(fract(p.xy*vec2(1.,1.)*36.)-.5); a*=.75+.5*step(.30,max(g.x,g.y)); ss=.15; }
  else if(id<24.5){ a=(who==1?vec3(.090,.050,.040):who==7?vec3(.060,.055,.060):who==5?vec3(.045,.038,.042):vec3(.030,.026,.030))*(.55+.9*fb(p*40.)); }
  else if(id<25.5){ a=vec3(.30,.26,.20)*(.6+.6*n3(p*90.)); ss=.2; }
  else if(id<26.5){ a=vec3(.05,.035,.025); r=.3; sp=.05; }
  else if(id<27.5){ a=vec3(.155,.075,.035)*(.5+.9*fb(p*16.)); r=.42; sp=.045; }
  else if(id<28.5){ float k=.5+.5*sin(atan(p.x,p.z)*70.+p.y*220.); a=(who==9?vec3(.27,.022,.018):vec3(.055,.135,.130))*(.45+.65*k)*(.7+.6*n3(p*18.)); if(who==7) a=mix(a,vec3(.34,.28,.18)*(.5+.6*k),step(.62,fract(p.y*9.+.3*p.x))); ss=.15; }
  else { a=(who==2||who==8?vec3(.36,.235,.175):vec3(.085,.060,.045))*(.6+.6*n3(p*70.)); ss=.2; if(kid) a=vec3(.30,.115,.070)*(.5+.8*n3(p*120.)); }
  if(id>31.5){ a=vec3(.10,.085,.07); r=.10; sp=.07; }
  else if(id>29.5){ ss=0.; if(id<30.5){ float g=n3(vec3(p.x*40.,p.y*8.,p.z*40.)+3.*n3(p*9.)); a=mix(vec3(.085,.042,.020),vec3(.23,.120,.058),g)*(.7+.5*n3(p*70.)); r=.42; sp=.045; } else { a=mix(vec3(.24,.155,.070),vec3(.46,.34,.18),n3(p*vec3(160.,40.,160.)))*(.6+.6*n3(p*22.)); r=.8; if(layer==0) a*=vec3(.62,.46,.44); } }
  // χιόνι σε ώμους, κουκούλες και καπέλα, όπως στην ταινία
  bool top=id>9.5&&id<10.4||id>5.5&&id<6.5&&who==5||id>16.5&&id<17.5||id>5.5&&beast&&id<6.5; bool low=id>19.5&&id<20.5||id>22.5&&id<23.5||id>27.5&&id<29.5;
  if(dry==0&&(top||low)){ float am=who==2||who==8||who==3||who==5?.80:1.; float sn=smoothstep(.20,.42,n.y-(top?.16:.40)+.55*(n3(p*11.)-.5)+.50*(n3(p*42.)-.5)+.30*(n3(p*130.)-.5)-(1.-am)*.5-(beast?.16:0.)); sn*=top?smoothstep(.02,.14,h.y+.06*(n3(p*18.)-.5)-(who==5?.08:0.)-(who==4?.02:0.)):smoothstep(-.34,-.14,p.y+.10*(n3(p*16.)-.5)); sn=max(sn,smoothstep(.79,.87,n3(p*165.))*.8*smoothstep(-.9,.1,p.y+.1)); a=mix(a,vec3(.70,.74,.80),sn); ss=max(ss,sn*.4); sp=mix(sp,.03,sn); r=mix(r,.9,sn); }
  if(dry==0&&(id>3.5&&id<4.5||id<3.5&&id>2.5)) a=mix(a,vec3(.72,.76,.82),smoothstep(.74,.84,n3(h*130.))*.5);
  float ao=0.,sc=1.; for(int i=0;i<4;i++){ float w=.006+.030*float(i); ao+=(w-map(p+n*w).x)*sc; sc*=.75; } ao=clamp(1.-4.5*ao,0.,1.);
  if(layer>2){ vec3 F=TU(vec3(-1.05,-.30,-.45))-p; float l2=dot(F,F); F/=sqrt(l2); float w=mix(max(dot(n,F),0.),.5+.5*dot(n,F),ss*.5+.10), edge=pow(1.-max(dot(n,v),0.),2.5), sd=mix(.25,1.,sh(p+n*.004,F,.6,9.));
    vec3 dim=a*(vec3(.10,.085,.085)*(.5+.5*n.y)+vec3(.055,.040,.032))*ao*1.3; vec3 wa=vec3(1.,.50,.20)*((a*w*6.5+1.1*edge*smoothstep(-.45,.4,dot(n,F))+vec3(sp)*ggx(n,v,F,r)*2.)*sd/(l2*.55+.35)+a*.10*ao); vec3 x=layer==3?dim:dim+wa; O=vec4(tone(x*1.5),1.); return; }
  vec3 K=(layer==2?vec3(-.42,-.62,.95):vec3(-.84,-.14,2.05))-p; float d2=dot(K,K); K/=sqrt(d2); float nl=mix(max(dot(n,K),0.),.5+.5*dot(n,K),ss*.6), s1=sh(p+n*.003,K,.5,11.);
  vec3 fi=vec3(.95,.555,.254)*1.06*s1*(a*nl*1.55+vec3(sp)*ggx(n,v,K,r)*3.)/(d2*.30+.25)*1.25; fi+=a*vec3(1.,.47,.20)*(layer==2?.05:.15)*ao*(.65+.35*dot(n,normalize(vec3(-.3,-.2,1.))));
  if(sp>.3) fi+=a*.5*ao*vec3(1.,.6,.3)*pow(.5+.5*dot(reflect(-v,n),normalize(vec3(-.5,.2,1.))),4.);
  vec3 ML=normalize(vec3(-.42,.62,-.66)), M2=normalize(vec3(.75,.40,-.45)); float rim=pow(1.-max(dot(n,v),0.),2.6);
  vec3 co=vec3(.42,.62,.90)*(a*max(dot(n,ML),0.)*1.9+.10*rim*smoothstep(-.35,.5,dot(n,ML))+a*max(dot(n,M2),0.)*.8+.055*rim*smoothstep(-.2,.6,dot(n,M2)))*ao;
  co+=a*vec3(.11,.17,.26)*(.45+.55*n.y)*ao*1.1+a*vec3(.16,.23,.33)*.62*(.35+.65*max(n.z,0.))*mix(.4,1.,ao);
  vec3 H=normalize(K+v); if(id>1.5&&id<2.5){ fi+=vec3(1.,.78,.5)*pow(max(dot(n,H),0.),420.)*5.; co+=vec3(.5,.7,1.)*pow(max(dot(n,normalize(vec3(-.25,.45,1.)+v)),0.),500.)*1.3; }
  vec3 x=layer==0?co*1.45+em:layer==2?co*.30*smoothstep(.30,.10,length(s-vec2(.0,.06)))+fi*.72*smoothstep(.235,.05,length((s-vec2(-.01,.040))*vec2(1.,.92)))*(who==10?1.55:1.)+em:co*.62+fi+em; O=vec4(tone(x*1.5),1.); }
