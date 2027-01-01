#version 300 es
precision highp float; precision highp int; precision highp sampler2DArray; precision highp sampler3D;
uniform sampler2DArray uA, uB; uniform sampler3D uN; uniform sampler2D uFrost;
uniform vec3 uCam, uRight, uUp, uFwd; uniform vec2 uRes, uJit; uniform float uTan, uSeed;
uniform float uT, uFire, uFlame, uEmber, uFront, uReach, uJolt, uEyes, uLid, uBreath, uHorn, uFrostS, uCandle, uMoon;
uniform vec3 uVis; uniform vec3 uTurn; uniform vec4 uFist, uElbow;
uniform float uS[8];   // 0 τραπέζι, 1 ψωμί, 2 κεριά, 3 καρέκλα, 4 βότανα, 5 εικόνισμα, 6 κόσκινο, 7 ράφι τζακιού
out vec4 o;
const vec3 FIRE=vec3(-2.18,.56,2.02);
const vec3 MOON=normalize(vec3(.07,.56,-1.));
const float TILE=3.;
const float GZ=.012;
#define TEX(p,l,m) textureLod(uA,vec3((p)/TILE,l),m)
float n3(vec3 p){ return textureLod(uN,p/32.,0.).x; }
float fb(vec3 p){ return n3(p)*.5+n3(p*2.03+7.)*.25+n3(p*4.1+3.)*.125+.06; }
float box(vec3 p, vec3 b, float r){ vec3 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }
float rect(vec2 p, vec2 b){ vec2 q=abs(p)-b; return length(max(q,0.))+min(max(q.x,q.y),0.); }
float cap(vec3 p, vec3 a, vec3 b, float r1, float r2){ vec3 pa=p-a, ba=b-a; float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.); return length(pa-ba*h)-mix(r1,r2,h); }
float ell(vec3 p, vec3 r){ float k=length(p/r); return k*(k-1.)/length(p/(r*r)); }
float cyl(vec3 p, float r, float h, float e){ vec2 d=vec2(length(p.xz)-r+e,abs(p.y)-h+e); return min(max(d.x,d.y),0.)+length(max(d,0.))-e; }
float smin(float a, float b, float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
float smax(float a, float b, float k){ return -smin(-a,-b,k); }
vec2 U(vec2 a, vec2 b){ return a.x<b.x?a:b; }
mat2 rot(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }

// ---- Τα τζάμια ----
const vec4 P1=vec4(-.2185,1.34,.3355,.65), P2=vec4(.444,1.34,.101,.65), PW=vec4(1.72,1.69,.49,.50);
float pane(vec2 p){ return min(rect(p-P1.xy,P1.zw),rect(p-P2.xy,P2.zw)); }
float winBars(vec2 p){ vec2 q=abs(p-PW.xy); float y=abs(p.y-PW.y-.0); return min(q.x-.02, abs(abs(p.y-PW.y)-.17)-.016); }

// ---- Μέσα στο σπίτι ----
vec3 gDoor(vec3 p){ return p-vec3(0.,0.,uJolt*.010*(1.+p.y)); }
float gSh=0.; vec2 gO=vec2(-9.);
vec2 mapIn(vec3 p){
  float s=smoothstep(0.,.5,uFront-distance(p,FIRE));
  vec2 r=vec2(p.y-.010*TEX(p.xz,1.,2.).a,1.);
  // χιόνι που πέρασε κάτω από την πόρτα
  if(p.z<.95&&p.y<.3){ float a=p.x-.06; float dr=.085*exp(-a*a*2.4-p.z*3.6)*(.55+.9*n3(vec3(p.xz*9.,3.)))+.03*exp(-pow(p.x-1.0,2.)*5.-p.z*4.); r=U(r,vec2((p.y-dr*(1.-s)+.006)*.8,24.)); }
  // πίσω τοίχος
  float w=p.z-.06; if(w<.10) w=p.z-.065*TEX(p.xy,0.,1.).a-.006;
  w=max(w,-max(abs(p.x)-.74,p.y-2.21)); w=max(w,-max(abs(p.x-1.72)-.545,abs(p.y-1.69)-.555));
  r=U(r,vec2(w,2.));
  w=p.x+2.84; if(w<.10) w=p.x+2.9-.065*TEX(p.zy+.7,0.,1.).a-.006;
  r=U(r,vec2(w,3.));
  r=U(r,vec2(3.3-p.x,3.));
  r=U(r,vec2(2.80-p.y,6.));
  // δοκάρια
  if(p.y<=2.3) r=U(r,vec2(2.50-p.y,6.)); else { float i=clamp(round((p.z-.50)/1.30),0.,3.); vec3 q=vec3(p.x,p.y-2.66,p.z-.50-1.30*i); q.y+=.012*sin(p.x*1.3+i*2.); r=U(r,vec2(box(q,vec3(3.4,.105,.085),.02)-.008*TEX(vec2(q.y+q.z+i*.4,p.x),2.,2.).a,6.)); }
  // ---- πόρτα
  if(p.z>=.42) r=U(r,vec2(p.z-.27,7.)); else {
    vec3 q=gDoor(p);
    float wd=.0022*TEX(q.xy,2.,1.).a;
    float outer=rect(p.xy-vec2(0.,1.14),vec2(.815,1.14)), inner=rect(p.xy-vec2(0.,1.07),vec2(.695,1.085));
    float ar=max(max(outer,-inner),abs(p.z-.035)-.062);
    ar-=.006; ar=min(ar,max(abs(outer+.018)-.010,abs(p.z-.10)-.008));
    r=U(r,vec2(ar-wd,7.));
    float pn=pane(q.xy);
    float lf=max(max(rect(q.xy-vec2(0.,1.07),vec2(.69,1.065)),abs(q.z-.0)-.024),-pn);
    lf=max(lf,-max(abs(q.x-.262)-.003,-(q.z-.012)));
    // ταμπλάδες κάτω
    float t1=rect(q.xy-vec2(-.2185,.37),vec2(.30,.20)), t2=rect(q.xy-vec2(.444,.37),vec2(.095,.20)), tt=min(t1,t2);
    lf=max(lf,-max(tt,-(q.z-.010)));
    lf=min(lf,max(tt+.045,abs(q.z-.006)-.013)-.004);
    lf=min(lf,max(abs(tt+.004)-.007,abs(q.z-.022)-.007)-.002);
    // πηχάκια γύρω από τα τζάμια και αρμοκάλυπτρο
    lf=min(lf,max(abs(pn-.012)-.011,abs(q.z-.024)-.010)-.003);
    lf=min(lf,box(q-vec3(.262,1.07,.032),vec3(.024,1.06,.012),.006));
    r=U(r,vec2(lf-wd,7.));
    float hd=box(q-vec3(.165,.90,.030),vec3(.016,.085,.006),.004);
    hd=min(hd,cap(q,vec3(.165,.93,.03),vec3(.165,.93,.075),.008,.008)); hd=min(hd,cap(q,vec3(.165,.93,.075),vec3(.055,.915,.082),.009,.006));
    if(gSh<.5) r=U(r,vec2(hd,8.));
    // ---- παράθυρο
    vec2 wq=p.xy-PW.xy; float fr=max(rect(wq,vec2(.575,.585)),-rect(wq,vec2(.49,.50))); fr=max(fr,abs(p.z-.03)-.055)-.005;
    float mu=max(max(winBars(p.xy),rect(wq,vec2(.495,.505))),abs(p.z-.0)-.018)-.003; fr=min(fr,mu);
    fr=min(fr,box(p-vec3(1.72,1.085,.10),vec3(.66,.022,.115),.008));
    r=U(r,vec2(fr-wd,27.));
    for(int i=0;i<2;i++){ float h=i==0?.13:.085; r=U(r,vec2(cyl(p-vec3(i==0?1.60:1.67,1.107+h*.5,i==0?.13:.15),.018,h*.5,.003),14.)); }
    // κόσκινο στον τοίχο
    vec3 k=p-vec3(.985,1.62,.115); k.yz*=rot(-.06); float kl=length(k.xy), sh=max(abs(kl-.125)-.005,abs(k.z)-.035)-.002; r=U(r,vec2(sh,28.)); r=U(r,vec2(max(kl-.124,abs(k.z+.02)-.0015),29.));
    // εικόνισμα και καντήλι
    if(gO.x<-.86){ vec3 e=p-vec3(-1.20,1.80,.095); e.yz*=rot(-.10); float ic=box(e,vec3(.115,.15,.016),.005); ic=max(ic,-box(e-vec3(0,0,.02),vec3(.092,.127,.012),.002)); r=U(r,vec2(ic,21.));
    vec3 l=p-vec3(-1.20,1.50,.21); float gl=max(length(l*vec3(1.,.82,1.))-.038,l.y-.030); r=U(r,vec2(gl,22.));
    float ch=min(cap(p,vec3(-1.20,1.535,.245),vec3(-1.20,1.70,.10),.0018,.0018),min(cap(p,vec3(-1.235,1.535,.20),vec3(-1.20,1.70,.10),.0018,.0018),cap(p,vec3(-1.165,1.535,.20),vec3(-1.20,1.70,.10),.0018,.0018)));
    r=U(r,vec2(min(ch,abs(l.y-.032)+length(l.xz)>0.?max(abs(length(l.xz)-.036)-.003,abs(l.y-.032)-.004):9.),23.)); }
  }
  // ---- τζάκι
  if(p.x>=-1.35) r=U(r,vec2(p.x+1.45,4.)); else {
    vec3 q=p-vec3(-2.475,.65,2.0); float bd=box(q,vec3(.425,.65,.97),.03);
    vec2 oq=q.zy-vec2(0.,.03); float op=rect(oq,vec2(.42,.17))-.27; 
    float op3=max(op,-(q.x+.30)); float cv=max(bd,-op3);
    if(cv<.10){ vec2 uv=vec2(p.z-p.x,p.y)+.35; cv-=.055*TEX(uv,0.,1.).a-.02; }
    r=U(r,vec2(cv*.9,4.));
    r=U(r,vec2(box(p-vec3(-1.98,.11,2.0),vec3(.47,.115,1.02),.025)-.012*TEX(p.zx*1.3+.4,0.,2.).a,30.));
    vec3 mq=p-vec3(-2.02,1.37,2.0); mq.y+=.008*sin(mq.z*3.); r=U(r,vec2(box(mq,vec3(.19,.065,1.10),.014)-.010*TEX(vec2(mq.y+mq.x,mq.z),2.,1.).a,6.));
    float k=clamp((p.y-1.42)/1.38,0.,1.), hx=mix(.38,.20,k), hz=mix(.90,.50,k); vec2 hq=abs(vec2(p.x+2.9-.0,p.z-2.0))-vec2(hx*1.9,hz); float hd=(length(max(hq,0.))+min(max(hq.x,hq.y),0.)-.03)*.93; hd=max(hd,1.42-p.y);
    if(hd<.05) hd-=.016*TEX(abs(p.z-2.)<hz-.0?p.zy:p.xy,3.,1.).a; r=U(r,vec2(hd,5.));
    // κούτσουρα
    vec3 f=p-vec3(-2.30,.24,2.02); float bf=length(f*vec3(1.,1.,.7))-.42;
    if(bf<.1){ float nz=.016*n3(p*26.)+.010*n3(p*70.);
      float lg=cap(f,vec3(-.16,.10,-.36),vec3(.05,.07,.34),.062,.055); lg=min(lg,cap(f,vec3(.13,.07,-.32),vec3(.10,.08,.28),.058,.064)); lg=min(lg,cap(f,vec3(.16,.17,-.14),vec3(-.16,.20,.22),.050,.044)); lg=min(lg,cap(f,vec3(-.10,.20,-.24),vec3(.10,.27,.10),.040,.030));
      r=U(r,vec2(lg-nz+.014,16.)); r=U(r,vec2(ell(f+vec3(0,.01,0),vec3(.28,.060,.48))-.016*n3(p*45.),17.)); } else r=U(r,vec2(bf,16.));
    // στο ράφι
    if(p.y<=1.40||p.y>=1.9) r=U(r,vec2(abs(p.y-1.65)-.20,13.)); else { vec3 j=p-vec3(-1.99,1.435,2.72); float a=j.y; float R=.052+.030*sin(clamp(a/.17,0.,1.)*3.0)-.018*smoothstep(.12,.17,a)+.012*smoothstep(.18,.21,a); float ju=max(length(j.xz)-R,abs(a-.105)-.105)*.8; ju=min(ju,length(vec2(length(j.yz-vec2(.13,.075))-.035,j.x))-.007); r=U(r,vec2(ju,13.));
      for(int i=0;i<2;i++){ vec3 c=p-vec3(-1.95,1.435,i==0?1.22:1.36); float h=i==0?.13:.085; r=U(r,vec2(cyl(c-vec3(0,h*.5,0),.017,h*.5,.003),14.)); r=U(r,vec2(cyl(c-vec3(0,.005,0),.036,.006,.003),8.)); } }
  }
  // ---- καρέκλα της γιαγιάς
  if(gO.x<-.84||gO.y<.5){ vec3 c=p-vec3(-1.02,0.,1.02); float bs=length(c-vec3(0,.48,0))-.66; if(bs<.1){ c.xz*=rot(.72); 
      vec3 a=vec3(abs(c.x),c.y,c.z); float ch=cap(a,vec3(.185,0,.17),vec3(.175,.46,.16),.017,.019); ch=min(ch,cap(a,vec3(.19,0,-.19),vec3(.175,.46,-.17),.017,.019)); ch=min(ch,cap(a,vec3(.175,.46,-.17),vec3(.165,.98,-.235),.019,.014));
      ch=min(ch,min(cap(a,vec3(0.,.17,.165),vec3(.18,.17,.165),.010,.010),cap(a,vec3(.182,.24,-.18),vec3(.182,.24,.165),.010,.010)));
      for(int i=0;i<3;i++){ float y=.60+.14*float(i); vec3 b=c-vec3(0,y,-.19-.018*float(i)+.20*c.x*c.x); ch=min(ch,box(b,vec3(.168,.032,.007),.005)); }
      r=U(r,vec2(ch*.9,19.));
      float wv=.004*sin(c.x*150.)*sin(c.z*40.); r=U(r,vec2((box(c-vec3(0,.455,-.005),vec3(.185,.018,.175),.014)-wv)*.8,18.));
      if(uS[3]>.01){ float fo=(.011*sin(c.x*31.+c.y*6.+1.)+.005*sin(c.x*67.-c.y*9.))*smoothstep(1.02,.80,c.y)+.003*n3(p*60.); vec3 b=c; b.z+=.215+.03*(c.y-.75)/.25*.9; float dr=.31+.020*sin(c.x*11.+.6)+.006*sin(c.x*260.);
        float sh=length(vec2(max(abs(b.x)-.19,0.),0.)); float dy=c.y-.995; float ring=length(vec2(max(dy,0.),b.z))-.030; float fall=dy>0.?length(vec2(dy,b.z))-.040:abs(b.z)-.040; fall=max(fall,-dy-dr); fall=max(fall,abs(b.x)-.20); r=U(r,vec2((fall-fo*.5+(1.-uS[3])*.05)*.6,26.)); } } else r=U(r,vec2(bs,19.)); }
  // ---- τραπέζι
  { vec3 t=p-vec3(1.72,0.,2.86); float bt=max(length(t.xz)-.92,p.y-1.28); if(bt<.1){
      float top=cyl(t-vec3(0,.735,0),.74,.022,.010)-.004*TEX(p.zx,2.,1.).a; top=min(top,cyl(t-vec3(0,.36,0),.07,.36,.01)); top=min(top,cyl(t-vec3(0,.03,0),.34,.03,.02)); r=U(r,vec2(top,9.));
      float an=atan(t.z,t.x), lr=length(t.xz);
      if(uS[0]>.01){ float drop=clamp((.765-p.y)/.30,0.,1.); float R=.752+.030*drop+drop*(.026*sin(an*13.+1.)+.014*sin(an*29.)); float hem=.44+.02*sin(an*13.+1.); float cl=max(lr-R,p.y-.7655-.0015*n3(p*40.)); cl=max(cl,hem-p.y); float lay=t.x-(-.92+1.95*uS[0]+.05*sin(t.z*9.+2.)+.025*sin(t.z*23.)); float roll=length(vec2(lay,p.y-.785))-.020*step(uS[0],.97); cl=max(cl,lay); roll=max(roll,lr-R+.01); r=U(r,vec2(min(cl,roll)*.72,10.)); }
      float y0=mix(.757,.766,uS[0]);
      // χριστόψωμο
      vec3 b=p-vec3(1.47,y0+.018,2.70);  if(uS[1]>.01){ float bp=length(b)-.24; if(bp<.06){ float g=(1.-uS[1])*.10; float lo=ell(b-vec3(0,.018,0),vec3(.168,.082,.168)); vec2 bx=b.xz*rot(.5); float cr=min(abs(bx.x),abs(bx.y)); float up=ell(b-vec3(0,.018,0),vec3(.166,.108,.166)); lo=smax(lo,-max(abs(cr-.036)-.004,-(lo+.012)),.008); lo=smin(lo,max(up,cr-.019+.005*sin((bx.x+bx.y)*110.)),.008); lo=smin(lo,length(b-vec3(0,.112,0))-.022,.012); lo=max(lo,-b.y-.018); r=U(r,vec2(lo+g+.003*n3(p*60.),11.)); } else r=U(r,vec2(bp,11.)); }
      // ρόδια
      if(uS[1]>.01){ for(int i=0;i<2;i++){ vec3 c=p-(i==0?vec3(1.19,y0+.046,2.66):vec3(1.275,y0+.040,2.57)); float R=i==0?.048:.042; c.xy*=rot(i==0?.5:-.9); float a=atan(c.z,c.x); float po=length(c)-R*(1.+.025*cos(a*6.)); po=smin(po,max(length(c.xz)-.012-.10*max(c.y-R,0.)*(1.+.5*cos(a*6.)),abs(c.y-R-.008)-.012),.010); r=U(r,vec2(po+(1.-uS[1])*.05,12.)); } }
      // τρία κύπελλα. Στο σκοτάδι μένει ένα, πεσμένο.
      for(int i=0;i<3;i++){ vec3 c=p-(i==0?vec3(1.33,y0,3.08):i==1?vec3(1.22,y0,2.40):vec3(1.86,y0,2.86)); float g=0.; if(i==0){ float a=(1.-uS[0]); c.y-=a*.040; c.xy*=rot(1.5*a); c.y+=a*.02; } else g=(1.-uS[1])*.05; if(g<.049){ float R=.030+.010*smoothstep(0.,.05,c.y); float cu=max(abs(length(c.xz)-R)-.0035,abs(c.y-.040)-.040); cu=min(cu,max(length(c.xz)-R,abs(c.y-.004)-.004)); cu=min(cu,length(vec2(length(c.xy-vec2(.050,.042))-.018,c.z))-.0045); r=U(r,vec2(cu*.9+g,13.)); } }
      // κηροπήγιο και κερί
      vec3 c=p-vec3(1.12,y0,2.94); float ho=cyl(c-vec3(0,.006,0),.060,.007,.004); ho=min(ho,cyl(c-vec3(0,.030,0),.016,.030,.004)); ho=min(ho,length(vec2(length(c.xy-vec2(.072,.014))-.016,c.z))-.004); r=U(r,vec2(ho,23.));
      float mel=.003*sin(atan(c.z,c.x)*5.)*smoothstep(.16,.08,c.y); r=U(r,vec2(cyl(c-vec3(0,.10,0),.0125+mel,.060,.003)*.8,14.)); r=U(r,vec2(cap(c,vec3(0,.16,0),vec3(.002,.174,0),.0016,.0012),8.));
      // το τετράδιο
      vec3 n=p-vec3(1.68,y0+.010,3.14); n.xz*=rot(-.5); float pg=.010+.006*cos(clamp(n.x/.13,-1.,1.)*3.14)*-1.; float nb=box(n-vec3(0,pg*.5,0),vec3(.135,.006+pg*.3,.095),.003); r=U(r,vec2(nb*.8,25.));
    } else r=U(r,vec2(bt,9.)); }
  // ---- βότανα και σκόρδα στα δοκάρια
  float hb=max(max(1.85-p.y,abs(p.z-1.8)-.40),abs(p.x+.55)-.75); if(uS[4]>.01&&gO.x<-.86) if(hb>.12) r=U(r,vec2(hb,20.)); else{ for(int i=0;i<4;i++){ vec3 h=p-vec3(-.98+.27*float(i)+(i==3?.06:0.),2.56,1.80+.03*float(i)); float L=i==1?.44:.34+.05*float(i); float y=-h.y; float R=i==1?.0:(.010+.070*smoothstep(.07,L*.72,y)*(1.-.55*smoothstep(L*.70,L,y))); float a=atan(h.z,h.x); float d;
      if(i==1){ d=length(h.xz)-.006; for(int k=0;k<5;k++){ vec3 g=h-vec3(.030*(k%2==0?1.:-1.),-.12-.065*float(k),.02); d=smin(d,length(g*vec3(1.,.9,1.))-.032,.012); } d=max(d,y-L-.05); }
      else { float st=.014*n3(vec3(a*6.,y*9.,float(i)*9.))+.010*n3(h*80.); d=(length(h.xz)-R-st)*.55; d=max(d,y-L+.05*n3(vec3(h.xz*50.,2.))); d=max(d,-y); d=max(d,-y-.06); }
      r=U(r,vec2(d+(1.-uS[4])*.10,i==1?31.:20.)); } }
  return r;
}

// ---- Αυτός που στέκεται έξω ----
vec2 horns(vec3 h){ // σε συντεταγμένες κεφαλιού
  vec3 a=vec3(abs(h.x),h.y,h.z); float k=uHorn; if(k<.02) return vec2(9.);
  vec3 p0=vec3(.062,.110,.0), p1=p0+vec3(.046,.070,-.020)*k, p2=p0+vec3(.096,.126,-.016)*k, p3=p0+vec3(.112,.192,.020)*k;
  float d=cap(a,p0,p1,.031*k,.026*k); d=smin(d,cap(a,p1,p2,.026*k,.017*k),.014); d=smin(d,cap(a,p2,p3,.017*k,.003),.010);
  d+=.0016*sin(length(a-p0)*300.); return vec2(d,42.);
}
vec3 headSpace(vec3 p){ vec3 h=p-uVis; h-=vec3(0,-.12,0); h.xy*=rot(uTurn.z); h.yz*=rot(uTurn.x); h.xz*=rot(uTurn.y); return h+vec3(0,-.12,0); }
const float VS=1.16;
vec2 mapMan(vec3 p){
  vec3 b=p-uVis; vec2 r=vec2(9.,43.);
  vec3 h=headSpace(p);
  float shag=n3(p*vec3(60.,16.,60.))*.010+n3(p*vec3(120.,34.,120.))*.006+n3(p*11.)*.014;
  // κάπα από κατσικόμαλλο: γέρνει από τον λαιμό, πέφτει βαριά
  float y=-b.y, an=atan(b.x,b.z+.05); float R=mix(.085,.268,smoothstep(.045,.25,y)); R+=.075*smoothstep(.34,1.2,y); 
  float fold=(.013*sin(an*9.+1.2+y*1.5)+.010*sin(an*17.-y*2.))*smoothstep(.20,.70,y);
  float el=length(vec2(b.x,(b.z+.055)*1.42)); float co=(el-R+fold)*.62; co=smax(co,-(y-.085),.05); 
  // το άνοιγμα μπροστά
  float gap=abs(b.x-.012-.02*sin(y*5.))-.006-.050*smoothstep(.62,.20,y)-.012*smoothstep(.7,1.3,y); co=smax(co,-max(gap,-(b.z-.02)),.022);
  r=U(r,vec2((co-shag+.012)*.8,43.));
  // μέσα από το άνοιγμα: μάλλινη φανέλα και κασκόλ
  float ins=ell(b-vec3(0,-.52,-.04),vec3(.17,.34,.120)); r=U(r,vec2(ins,41.));
  vec3 sq=b-vec3(.004,-.158,-.002); sq.yz*=rot(.30); sq.xy*=rot(.10); float sc=length(vec2(length(sq.xz*vec2(1.,1.06))-.074,sq.y*.80))-.040; sq.xy*=rot(-.24); sc=smin(sc,length(vec2(length(sq.xz*vec2(1.,1.06))-.084,(sq.y+.046)*.85))-.036,.008); sc+=.0005*sin(atan(sq.z,sq.x)*60.+sq.y*190.)+.008*n3(b*30.)+.004*n3(b*95.); r=U(r,vec2(sc*.8,49.));
  // κουκούλα με μύτη, δεμένη με την κάπα
  float ho=ell(h-vec3(0,.030,-.040),vec3(.136,.172,.150)); ho=smin(ho,cap(h,vec3(0,.13,-.05),vec3(0,.222,-.095),.070,.020),.10); ho=smin(ho,ell(b-vec3(0,-.17,-.055),vec3(.155,.11,.125)),.075);
  float op=ell(h-vec3(0,-.018,.128),vec3(.096,.146,.160)); ho=abs(ho+.007)-.010; ho=smax(ho,-op,.018); ho+=.007*sin(h.y*46.+h.x*14.+2.*sin(h.x*20.))*smoothstep(.0,.10,abs(h.x))*smoothstep(.10,-.05,h.y)-shag*.9+.008;
  r=U(r,vec2(ho*.72,44.));
  // πρόσωπο
  float fd=length(h-vec3(0,-.03,0))-.19; if(fd<.04){
    vec3 a=vec3(abs(h.x),h.y,h.z);
    float f=ell(h-vec3(0,.040,-.020),vec3(.077,.108,.094)); f=smin(f,ell(h-vec3(0,-.052,-.004),vec3(.058,.068,.070)),.045);
    f=smin(f,ell(a-vec3(.043,-.008,.045),vec3(.021,.014,.020)),.026);
    f=smin(f,cap(a,vec3(.010,.037,.074),vec3(.050,.034,.054),.0105,.008),.016);
    f=smax(f,-ell(a-vec3(.031,.014,.084),vec3(.021,.0135,.022)),.014);
    f=smax(f,-ell(a-vec3(.046,-.034,.066),vec3(.018,.024,.016)),.030); f=smax(f,-ell(a-vec3(.033,-.006,.078),vec3(.017,.0030,.010)),.008); f=smax(f,-cap(a,vec3(.017,-.014,.088),vec3(.040,-.040,.076),.0016,.0022),.010);
    f=smin(f,cap(h,vec3(0,.034,.072),vec3(.0015,-.016,.098),.0072,.0115),.012); f=smin(f,length(a-vec3(.0115,-.0175,.084))-.0075,.008);
    
    f+=.0003*sin(h.y*330.+5.*n3(h*24.))*smoothstep(.050,.070,h.y)+.0008*sin((a.x*.9-a.y*.5)*300.+3.*n3(h*30.))*smoothstep(.040,.055,a.x)*smoothstep(.040,.0,abs(h.y-.006));
    f+=.0026*(n3(h*85.)-.5)+.0012*(n3(h*230.)-.5)+.00045*sin(h.y*300.+4.*n3(h*20.)+a.x*40.)*smoothstep(.052,.066,h.y);
    r=U(r,vec2(f*.85,45.));
    vec3 e=a-vec3(.0312,.0130,.0565); float ba=length(e)-.0142; float lU=max(length(e)-.0166,-(e.y-mix(.0046,-.010,uLid)+e.x*.16)), lD=max(length(e)-.0158,(e.y+.0058+.0012*cos(e.x*120.))); r=U(r,vec2(min(lU,lD)*.9,45.)); r=U(r,vec2(ba,46.));
    // μουστάκι, φρύδια, γένια
    float st=.55*n3(vec3(h.x*420.+18.*n3(h*22.),h.y*60.,h.z*200.))+.45*n3(vec3(h.x*170.+12.*n3(h*16.),h.y*34.,h.z*90.)); 
    vec3 m=a-vec3(.0215,-.0425,.0840); m.xy*=rot(.34); m.xz*=rot(.42); float mu=ell(m,vec3(.032,.0115,.0135))-.0040*(st-.4); r=U(r,vec2(mu*.55,47.));
    vec3 br=a-vec3(.0315,.0425,.0790); br.xy*=rot(.16); br.xz*=rot(.42); float bw=ell(br,vec3(.0215,.0056,.0075))-.0042*(n3(vec3(h.x*260.,h.y*90.,2.))-.4); r=U(r,vec2(bw*.55,47.));
    float hb=.0022*sin(h.x*620.+14.*n3(h*30.)+6.*n3(h*70.)); mu-=hb*.5; float be=ell(h-vec3(0,-.100,.022),vec3(.058,.078,.056)); be=smin(be,ell(a-vec3(.052,-.055,.008),vec3(.020,.050,.040)),.03); be=smax(be,h.y+.037-.95*max(a.x-.030,0.),.010); be-=.0085*(st-.45)+hb*.55+.005*(n3(h*vec3(90.,24.,90.))-.5); r=U(r,vec2(be*.5,47.));
  } else r=U(r,vec2(fd,45.));
  vec2 hn=horns(h); if(uHorn>.03){ vec3 a=vec3(abs(h.x),h.yz); vec3 e0=vec3(.100,.020,-.03); hn.x=min(hn.x,max(cap(a,e0,e0+vec3(.100,.045,-.02)*uHorn,.026*uHorn,.002),-h.z-.3)); } r=U(r,vec2(hn.x*.9,42.));
  return r;
}
vec2 mapOut(vec3 p){
  vec2 r=vec2(p.y+.02-.10*fb(vec3(p.xz*1.3,1.)),40.); vec3 b=p-uVis; float bd=max(length(b.xz*vec2(1.,1.25))-.46,b.y-.56);
  if(bd>.10) r=U(r,vec2(bd,43.)); else { vec2 m=mapMan(uVis+b/VS); r=U(r,vec2(m.x*VS,m.y)); }
  // το χέρι που χτυπάει
  if(uFist.w>.01){ vec3 q=p-uFist.xyz; float nz=n3(p*40.)*.006; float ar=cap(p,uElbow.xyz,uFist.xyz+vec3(.012,-.065,-.035),.066,.040)-nz; float fi=box(q,vec3(.038,.034,.030),.022); for(int i=0;i<4;i++) fi=smin(fi,length(q-vec3(-.028+.0185*float(i),.016-.003*abs(float(i)-1.5),.024))-.0125,.007); fi=smin(fi,cap(q,vec3(.040,-.014,.008),vec3(.018,.006,.038),.012,.0105),.007); r=U(r,vec2(ar*.9,43.)); r=U(r,vec2((fi-nz*.3)*.9,48.)); }
  return r;
}
vec3 nIn(vec3 p, float e){ vec3 n=vec3(0.); for(int i=0;i<4;i++){ vec3 k=.5773*(2.*vec3((((i+3)>>1)&1),((i>>1)&1),(i&1))-1.); n+=k*mapIn(p+k*e).x; } return normalize(n); }
vec3 nOut(vec3 p, float e){ vec3 n=vec3(0.); for(int i=0;i<4;i++){ vec3 k=.5773*(2.*vec3((((i+3)>>1)&1),((i>>1)&1),(i&1))-1.); n+=k*mapOut(p+k*e).x; } return normalize(n); }
float shIn(vec3 p, vec3 l, float mx, float k, float j){ float t=.02+.02*j, r=1.; gSh=1.; gO=vec2(p.x,p.z<.2?1.:0.); for(int i=0;i<34;i++){ float d=mapIn(p+l*t).x; r=min(r,.5+.5*k*d/t); if(r<0.||t>mx) break; t+=clamp(d,.014,.28); } gSh=0.; gO=vec2(-9.); r=clamp(r,0.,1.); return r*r*(3.-2.*r); }
float shOut(vec3 p, vec3 l, float mx, float k){ float t=.012, r=1.; for(int i=0;i<18;i++){ float d=mapOut(p+l*t).x; r=min(r,.5+.5*k*d/t); if(r<0.||t>mx) break; t+=clamp(d,.008,.12); } r=clamp(r,0.,1.); return r*r*(3.-2.*r); }

// ---- Ο ίσκιος του στο πάτωμα: το περίγραμμά του, στο επίπεδο όπου στέκεται
float silh(vec2 q){ vec2 q0=q; q=(q-uVis.xy)/VS; vec2 h=q-vec2(0,-.12); h*=rot(uTurn.z); h+=vec2(0,-.12);
  float d=(length((h-vec2(0,.04))/vec2(.140,.18))-1.)*.14; d=min(d,(length((q-vec2(0,-.42))/vec2(.27,.23))-1.)*.2); d=min(d,rect(q-vec2(0,-1.),vec2(.28,.60)));
  if(uHorn>.02){ vec3 a=vec3(h,0.); d=min(d,horns(a).x-.004); vec2 e=vec2(abs(h.x),h.y); d=min(d,cap(vec3(e,0),vec3(.10,.045,0),vec3(.10,.045,0)+vec3(.10,.04,0)*uHorn,.022*uHorn,.002)); }
  if(uFist.w>.01){ vec2 f=q0; d=min(d,length(f-uFist.xy)-.045); d=min(d,cap(vec3(f,0.),vec3(uElbow.xy,0.),vec3(uFist.xy,0.),.06,.04)); }
  return d; }
float gobo(vec3 p){
  float t=p.z/-MOON.z; vec2 q=p.xy+MOON.xy*t; float b=.010+.022*t;
  float m=1.-smoothstep(-b,b,pane(q)); float w=(1.-smoothstep(-b,b,rect(q-PW.xy,PW.zw)))*smoothstep(-b,b,winBars(q));
  if(m>.001){ vec2 v=p.xy+MOON.xy*((p.z-uVis.z)/-MOON.z); m*=smoothstep(-b*.8,b*1.1,silh(v)); }
  return (m+w*.8)*mix(1.,.72,uFrostS);
}

// ---- Υλικά ----
struct M{ vec3 a; float r; float spec; vec3 e; float cav; float sss; };
vec2 gP1, gP2;
void tri(vec2 uv, float l, float lod, inout vec3 n, vec3 tx, vec3 ty, float amt, out vec4 a, out vec4 b){
  a=textureLod(uA,vec3(uv/TILE,l),lod); b=textureLod(uB,vec3(uv/TILE,l),max(0.,lod-.3)); vec2 g=(b.xy-.5)*4.; n=normalize(n-(tx*g.x+ty*g.y)*amt);
}
M mat(float id, vec3 p, inout vec3 n, float lod, float s){
  M m; m.a=vec3(.3); m.r=.8; m.spec=.04; m.e=vec3(0); m.cav=1.; m.sss=0.; vec4 a,b; vec3 X=vec3(1,0,0),Y=vec3(0,1,0),Z=vec3(0,0,1);
  if(id<1.5){ tri(p.xz,1.,lod,n,X,Z,.8,a,b); m.a=a.rgb*1.05; m.r=mix(.72,.34,smoothstep(.35,.8,a.a)*(.4+.6*s)); m.spec=.045; m.cav=b.w;
    float q=rect(p.xz-vec2(-.10,1.72),vec2(.50,.86)+.010*sin(p.zx*23.)); float fringe=step(.45,fract(p.x*55.));
    float rg=smoothstep(.0,.004,-q)+ (abs(p.z-1.72)>.86&&abs(p.z-1.72)<.93&&abs(p.x+.10)<.50?fringe:0.); rg*=smoothstep(.15,.6,s);
    if(rg>.01){ vec3 nr=Y; vec4 a2,b2; tri(p.xz,5.,lod,nr,X,Z,.9,a2,b2); m.a=mix(m.a,a2.rgb,rg); n=normalize(mix(n,nr,rg)); m.r=mix(m.r,.95,rg); m.cav=mix(m.cav,b2.w,rg); }
    else m.a*=mix(1.,.55,smoothstep(.06,.0,q)*s*.0+.0);
  }
  else if(id<2.5){ tri(p.xy,0.,lod,n,X,Y,1.15,a,b); m.a=a.rgb; m.r=b.z; m.cav=b.w; }
  else if(id<3.5){ tri(p.zy+.7,0.,lod,n,Z,Y,1.15,a,b); m.a=a.rgb; m.r=b.z; m.cav=b.w; }
  else if(id<4.5){ vec2 uv=vec2(p.z-p.x,p.y)+.35; tri(uv,0.,lod,n,Z-X,Y,1.1,a,b); m.a=a.rgb*1.1; m.r=b.z; m.cav=b.w; float so=smoothstep(-2.05,-2.20,p.x)*(.80+.20*smoothstep(.3,1.0,p.y)); so=max(so,smoothstep(.28,.0,abs(p.y-1.18)+.3*abs(p.z-2.))*.7); m.a*=mix(vec3(1),vec3(.085,.068,.060),so); }
  else if(id<5.5){ vec2 uv=abs(n.z)>.7?p.xy:p.zy; tri(uv,3.,lod,n,abs(n.z)>.7?X:Z,Y,.8,a,b); m.a=a.rgb*.92; m.r=.92; m.cav=b.w; float so=smoothstep(.75,.0,p.y-1.42+.25*fb(p*5.)+.5*abs(p.z-2.)); m.a*=mix(vec3(1),vec3(.30,.235,.19),so*.85); }
  else if(id<6.5){ vec2 uv=p.y>2.77?p.xz*vec2(1.,1.):vec2(p.y+p.z,p.x); bool mn=p.y<2.; if(mn) uv=vec2(p.y+p.x,p.z); tri(uv,2.,lod,n,mn?Y:(Y+Z)*.7,mn?Z:X,1.,a,b); m.a=a.rgb*(mn?1.0:.72); m.r=.78; m.cav=b.w; }
  else if(id<7.5){ float rail=step(abs(p.y-.625),.035)*step(abs(p.x),.69)+step(2.155,p.y); vec2 uv=rail>.5?p.yx+.33:p.xy+vec2(floor(p.x*3.1)*.37,0.); tri(uv,2.,lod,n,rail>.5?Y:X,rail>.5?X:Y,.9,a,b); m.a=a.rgb*vec3(1.16,.98,.86); m.r=.50+.3*(1.-a.a); m.spec=.05; m.cav=b.w; float gr=smoothstep(.22,.0,length((p.xy-vec2(.13,.93))*vec2(1.,.7))); m.a*=1.-.45*gr; m.r-=.12*gr; }
  else if(id<8.5){ m.a=vec3(.055,.05,.048)*(0.7+.6*n3(p*80.)); m.r=.42; m.spec=.35; }
  else if(id<9.5){ tri(p.zx*vec2(1.,1.),2.,lod,n,Z,X,.7,a,b); m.a=a.rgb*.95; float du=(1.-s)*smoothstep(.5,1.,n.y); m.r=mix(.38,.9,du); m.a=mix(m.a,vec3(.27,.26,.25)*(.6+.6*fb(p*14.)),du*.55); m.cav=b.w; }
  else if(id<10.5){ vec3 t=p-vec3(1.72,0,2.86); vec2 uv=n.y>.6?t.xz:vec2(atan(t.z,t.x)*.75,p.y); tri(uv,4.,lod,n,n.y>.6?X:normalize(vec3(-t.z,0,t.x)),n.y>.6?Z:Y,.5,a,b); m.a=a.rgb; m.r=.95; m.cav=b.w; m.sss=.15; if(p.y<.475) m.a=vec3(.50,.42,.29)*(.6+.5*step(.5,fract(atan(t.z,t.x)*60.))); }
  else if(id<11.5){ vec3 q=p-vec3(1.47,.784,2.70); float h=smoothstep(.02,.115,q.y); float nz=fb(p*30.); m.a=mix(vec3(.50,.30,.13),vec3(.30,.125,.040),h*.8+.3*(nz-.5)); vec2 g=fract(p.xz*85.)-.5; float se=smoothstep(.22,.1,length(g*vec2(1.,.6)))*step(.55,n3(floor(vec3(p.xz*85.,1.))*7.3+.5))*step(.5,n.y); m.a=mix(m.a,vec3(.62,.50,.30),se*.8); m.r=.45+.3*nz; m.a=mix(m.a,vec3(.20,.10,.05),smoothstep(.030,.018,length(q-vec3(0,.112,0)))); m.sss=.1; }
  else if(id<12.5){ m.a=mix(vec3(.36,.035,.030),vec3(.42,.16,.06),smoothstep(.45,.7,fb(p*26.))*.6)*(.8+.4*n3(p*120.)); m.r=.36; m.sss=.1; }
  else if(id<13.5){ float y=p.y<1.3?(p.y-.76)/.08:(p.y-1.435)/.21; float gz=smoothstep(.45,.60,y+.08*n3(p*40.)); m.a=mix(vec3(.37,.19,.105),vec3(.20,.115,.06),gz)*(.75+.5*n3(p*60.)); m.r=mix(.85,.22,gz); m.spec=.05; }
  else if(id<14.5){ m.a=vec3(.68,.57,.40); m.r=.45; m.sss=.8; }
  else if(id<16.5){ vec3 q=p-vec3(-2.30,.24,2.02); float c=fb(p*vec3(34.,34.,12.)); m.a=vec3(.085,.055,.040)*(.4+1.2*c); m.r=.9; float glow=smoothstep(.50,.72,fb(p*24.+vec3(0,uT*.05,0))+.22*(1.-smoothstep(.0,.20,q.y))); float un=smoothstep(.3,-.5,n.y); glow=max(glow,un*.55*c*2.); m.e=vec3(1.,.15,.016)*glow*glow*uEmber*3.4; m.e+=vec3(1.,.38,.07)*pow(glow,6.)*uEmber*3.4; m.a=mix(m.a,vec3(.35,.33,.31),smoothstep(.55,.9,n.y)*smoothstep(.4,.6,n3(p*40.))*.5); }
  else if(id<17.5){ float c=n3(p*50.); m.a=vec3(.22,.205,.19)*(.5+c); m.r=1.; float g=smoothstep(.62,.9,n3(p*22.+uT*.04))*smoothstep(.34,.05,length((p.xz-vec2(-2.30,2.02))*vec2(1.3,.8))); m.e=vec3(1.,.17,.02)*g*uEmber*6.; }
  else if(id<18.5){ vec3 c=p-vec3(-1.02,0,1.02); c.xz*=rot(.72); float w=sin(max(abs(c.x),abs(c.z))*420.); m.a=vec3(.42,.30,.14)*(.55+.35*w+.3*n3(p*70.)); m.r=.7; }
  else if(id<19.5){ float g=n3(vec3(p.x*60.,p.y*8.,p.z*60.)); m.a=vec3(.20,.105,.055)*(.55+.8*g); m.r=.55; }
  else if(id<20.5){ float g=n3(p*vec3(70.,14.,70.)); m.a=mix(vec3(.13,.135,.060),vec3(.29,.24,.12),g); m.r=.95; m.sss=.25; }
  else if(id<21.5){ vec3 e=p-vec3(-1.20,1.80,.095); vec2 q=e.xy; bool fr=max(abs(q.x)-.092,abs(q.y)-.127)>0.; if(fr){ m.a=vec3(.17,.09,.045)*(.7+.5*n3(p*60.)); m.r=.5; }
      else { float gl=.75+.4*n3(p*55.); m.a=vec3(.60,.38,.11)*gl; m.r=.34; m.spec=.55; vec2 c=q-vec2(.008,.040); c*=rot(-.22);
        float ha=length(c)-.052; m.a=mix(m.a,vec3(.22,.10,.03),smoothstep(.0022,.0008,abs(ha))); m.a=mix(m.a,m.a*1.25,step(ha,0.));
        float veil=min(length(c*vec2(1.12,1.))-.040, max(abs(q.x)-.050-.42*max(-.012-q.y,0.)*(1.-smoothstep(-.03,-.10,q.y)*.25),q.y-.022)); veil=max(veil,-q.y-.127); float fold=.75+.35*sin(q.x*150.+q.y*60.+3.*sin(q.y*40.));
        if(veil<0.){ m.a=mix(vec3(.13,.022,.020),vec3(.20,.040,.030),fold)*gl; m.spec=.04; m.r=.6; if(veil>-.0035) m.a=vec3(.50,.32,.10); }
        float fa=length((c-vec2(-.002,-.004))*vec2(1.35,1.))-.026; if(fa<0.){ m.a=mix(vec3(.17,.085,.045),vec3(.42,.25,.14),smoothstep(0.,-.014,fa))*gl; m.a*=1.-.7*smoothstep(.0035,.0015,abs(c.y-.004))*step(abs(abs(c.x+.002)-.0085),.0045); m.a*=1.-.5*smoothstep(.0022,.0012,abs(c.y+.017))*step(abs(c.x+.002),.005); m.spec=.04; m.r=.6; }
        vec2 k=q-vec2(-.036,-.030); float kh=length(k)-.026; if(abs(kh)<.0016) m.a=vec3(.24,.11,.04); else if(kh<0.) m.a=vec3(.60,.38,.11)*gl; float kr=rect(q-vec2(-.030,-.078),vec2(.018,.030))-.010; if(kr<0.){ m.a=vec3(.42,.20,.05)*(.6+.6*sin(q.x*210.-q.y*170.)*.5+.3); m.spec=.1; } if(length(k*vec2(1.25,1.))<.0135) m.a=vec3(.34,.19,.10);
        m.a=mix(m.a,m.a*.35,smoothstep(.55,.75,fb(p*24.))*.7); m.a*=mix(.55,1.,s); } }
  else if(id<22.5){ m.a=vec3(.30,.012,.010); m.r=.10; m.spec=.08; m.e=vec3(1.,.045,.018)*uS[5]*(.18+1.5*smoothstep(1.462,1.535,p.y)*(.35+.65*max(n.z,0.))); }
  else if(id<23.5){ m.a=vec3(.62,.38,.16)*(.6+.5*n3(p*60.)); m.r=.36; m.spec=.6; }
  else if(id<24.5){ m.a=vec3(.72,.76,.82); m.r=.75; n=normalize(n+.25*(vec3(n3(p*70.),n3(p*70.+9.),n3(p*70.+19.))-.5)); m.sss=.3; }
  else if(id<25.5){ vec3 q=p-vec3(1.68,.776,3.14); q.xz*=rot(-.5); float l=smoothstep(.0014,.0006,abs(fract(q.z/.011)-.5)*.011)*step(abs(q.x),.125)*step(.012,abs(q.x)); float ink=step(.42,n3(vec3(q.x*260.,floor(q.z/.011)*3.7,2.)))*step(.30,n3(vec3(q.x*34.,floor(q.z/.011)*5.1,8.))); m.a=vec3(.60,.50,.34)*(.8+.3*fb(p*20.)); m.a=mix(m.a,vec3(.10,.07,.08),l*ink*.85*step(.02,n.y)); m.a*=smoothstep(.0,.012,abs(q.x))*.5+.5; m.r=.9; }
  else if(id<26.5){ vec3 c=p-vec3(-1.02,0,1.02); c.xz*=rot(.72); float k=.5+.5*sin(c.x*300.+2.*n3(p*30.))*sin(c.y*420.); float st=c.y*9.+.3*n3(p*vec3(9.,40.,9.)); m.a=mix(vec3(.20,.165,.135),vec3(.085,.060,.055),smoothstep(.42,.50,abs(fract(st*.5)-.5)+.18))*(.45+.65*k)*(.7+.6*n3(p*16.)); m.r=1.; }
  else if(id<27.5){ tri(p.xy,2.,lod,n,X,Y,.8,a,b); m.a=a.rgb*vec3(1.1,.97,.86); m.r=.6; m.cav=b.w; }
  else if(id<28.5){ m.a=vec3(.36,.22,.11)*(.6+.6*n3(p*vec3(9.,9.,90.))); m.r=.6; }
  else if(id<29.5){ vec2 g=abs(fract(p.xy*110.)-.5); float w=mix(step(.33,max(g.x,g.y)),.50,smoothstep(.9,1.9,lod)); m.a=mix(vec3(.02),vec3(.34,.29,.20),w); m.r=.8; }
  else if(id<30.5){ vec2 uv=n.y>.5?p.zx*1.3+.4:p.zy+.1; tri(uv,0.,lod,n,Z,n.y>.5?X:Y,.9,a,b); m.a=a.rgb*.95; m.r=b.z; m.cav=b.w; }
  else { m.a=mix(vec3(.60,.54,.45),vec3(.42,.25,.27),n3(p*vec3(60.,12.,60.)))*.9; m.r=.6; m.sss=.3; }
  return m;
}
float ggx(vec3 n, vec3 v, vec3 l, float r){ vec3 h=normalize(v+l); float a=r*r, a2=a*a, nh=max(dot(n,h),0.), nl=max(dot(n,l),0.), nv=max(dot(n,v),1e-3); float d=nh*nh*(a2-1.)+1.; float D=a2/(3.1416*d*d), k=(r+1.)*(r+1.)/8.; float G=1./((nl*(1.-k)+k)*(nv*(1.-k)+k)); return D*G*.25*nl; }
const vec3 WARM=vec3(1.,.455,.145), GOLD=vec3(1.,.60,.24), COLD=vec3(.36,.55,.80);

vec3 shadeIn(vec3 p, vec3 v, float id, float t, float j){
  float s=smoothstep(0.,.5,uFront-distance(p,FIRE)); float e=max(.0012,t*.0007);
  vec3 n=nIn(p,e), g=n; float lod=clamp(log2(t*uTan*2./uRes.y/(TILE/2048.))+.2*float(textureSize(uA,0).x<2048)-1.*float(textureSize(uA,0).x<2048),0.,6.);
  M m=mat(id,p,n,lod,s);
  // η εγκατάλειψη: ό,τι δεν το πιάνει το φως είναι σκονισμένο και ξέθωρο
  if(id<30.9&&id!=24.){ float l=dot(m.a,vec3(.3,.6,.1)); m.a=mix(mix(vec3(l),m.a,.50)*vec3(.92,.97,1.04),m.a,s); float du=(1.-s)*smoothstep(.55,.95,g.y)*smoothstep(.35,.7,fb(p*9.)+.1); m.a=mix(m.a,vec3(.30,.30,.30),du*.35); m.r=mix(m.r,max(m.r,.75),(1.-s)*.6); }
  float ao=0., sc=1.; for(int i=0;i<5;i++){ float h=.012+.085*float(i)*(1.+.3*j); ao+=(h-mapIn(p+g*h).x)*sc; sc*=.80; } ao=clamp(1.-1.5*ao,0.,1.); ao*=mix(.55,1.,m.cav);
  vec3 c=vec3(0.), F0=mix(vec3(m.spec),m.a,step(.3,m.spec));
  // φωτιά
  { vec3 L=FIRE+vec3(.10,.10*uFlame,0.)-p; float d2=dot(L,L), d=sqrt(d2); L/=d; float nl=max(dot(n,L),0.); nl=mix(nl,.5+.5*dot(n,L),m.sss*.35); float re=smoothstep(0.,.7,uReach-d);
    float I=uFire*re*1.12/(d2+.95)*mix(.17,1.,smoothstep(-2.16,-1.78,p.x+.25*smoothstep(1.3,1.5,p.y)))*(1.+.18*(n3(vec3(uT*5.,p.xy*.6))-.5)); if(I>.0008&&nl>.0){ vec3 o2=p+g*.012; vec3 T=FIRE+vec3(.12,.10*uFlame+.14*(j-.5),.16*(j-.5))-o2; float td=length(T); float sh=shIn(o2,T/td,td-min(.80,td*.30),9.,j); c+=WARM*I*sh*(m.a*nl*6.0+F0*ggx(n,v,L,m.r)*12.); }
    // η φωτιά γυρίζει από το πάτωμα και τους τοίχους
    vec3 B=vec3(-1.25,.05,2.0)-p; float b2=dot(B,B); B/=sqrt(b2); c+=m.a*vec3(1.,.36,.10)*uFire*re*(.5+.5*dot(n,B))*.55/(b2+.9)*ao;
    c+=m.a*vec3(1.,.40,.15)*uFire*re*.026*ao*(.6+.4*n.y); }
  // κεριά και καντήλι
  { vec3 L=vec3(1.12,.985,2.94)-p; float d2=dot(L,L); L/=sqrt(d2); float nl=max(dot(n,L),0.); nl=mix(nl,.6+.4*dot(n,L),m.sss*.5); c+=GOLD*uCandle*(.30/(d2+.012))*(m.a*nl+F0*ggx(n,v,L,m.r)*2.5)*(.5+.5*ao);
    L=vec3(1.62,1.30,.17)-p; d2=dot(L,L); L/=sqrt(d2); nl=max(dot(n,L),0.); c+=GOLD*uCandle*(.10/(d2+.014))*m.a*nl*(.4+.6*ao);
    L=vec3(-1.20,1.54,.24)-p; d2=dot(L,L); L/=sqrt(d2); nl=max(dot(n,L),0.); c+=vec3(1.,.13,.055)*uS[5]*(.050/(d2+.010))*m.a*nl*(.5+.5*ao);
    L=vec3(-1.95,1.60,1.28)-p; d2=dot(L,L); L/=sqrt(d2); nl=max(dot(n,L),0.); c+=GOLD*uS[7]*uCandle*(.10/(d2+.016))*m.a*nl*(.5+.5*ao); }
  // κρύο φως: το χιόνι έξω, από τα τζάμια
  { vec3 L=vec3(clamp(p.x,-.5,.5),1.25,.0)-p; float d2=dot(L,L); L/=sqrt(d2); float em=max(-L.z,0.); float nl=max(.25+.75*dot(n,L),0.); c+=COLD*uMoon*m.a*nl*em*.34/(d2+.55)*ao;
    L=vec3(1.72,1.69,.0)-p; d2=dot(L,L); L/=sqrt(d2); em=max(-L.z,0.); nl=max(.25+.75*dot(n,L),0.); c+=COLD*uMoon*m.a*nl*em*.26/(d2+.5)*ao;
    c+=COLD*uMoon*m.a*ao*(.050+.022*n.z+.014*n.y+.016*n.x);
    float go=gobo(p); if(go>.004){ float nl2=max(dot(n,MOON),0.); if(nl2>0.){ float sh=shIn(p+g*.012,MOON,p.z/-MOON.z-.06,26.,j); c+=vec3(.50,.68,.92)*uMoon*go*sh*(m.a*nl2*1.25+F0*ggx(n,v,MOON,m.r)*3.); } }
    // το τζάμι καθρεφτίζεται στο πάτωμα
    if(g.y>.5){ vec3 R=reflect(-v,n); if(R.z<-.05){ float k=p.z/-R.z; vec2 q=p.xy+R.xy*k; float b=.04+.20*m.r*k; float f=F0.x+(1.-F0.x)*pow(1.-max(dot(n,v),0.),5.); c+=COLD*uMoon*(1.-smoothstep(-b,b,pane(q)))*f*ao*.55*(1.-m.r); } } }
  return c+m.e;
}
// ---- Έξω ----
vec3 sky(vec3 ro, vec3 rd){
  float y=rd.y; vec3 c=mix(vec3(.040,.066,.105),vec3(.008,.016,.034),smoothstep(-.02,.42,y));
  c+=vec3(.17,.25,.34)*exp(-5.2*length((rd-normalize(vec3(-.07,.10,-1.)))*vec3(1.,.8,1.)))*.88; 
  float cl=fb(vec3(rd.xy*6.,uT*.05)); c*=.75+.5*cl; c*=uMoon;
  // έλατα και πλαγιά, σβήνουν στο χιόνι που πέφτει
  for(int i=0;i<3;i++){ float fi=float(i); float sc=6.+5.*(2.-fi); float x=rd.x*sc+fi*3.7+4.; float id=floor(x); float f=fract(x)-.5; float h=(.05+.20*n3(vec3(id*3.7,fi*5.,1.5)))*(.6+.35*fi)+.02; h*=mix(.42,1.,smoothstep(.04,.30,abs(rd.x+.06))); float yy=(y+.03)/h; float nn=n3(vec3(rd.x*190.+fi*9.,y*260.,fi))-.5; float lv=fract(yy*(9.+2.*fi)+.25*nn+fi*.3); float w=.36*pow(max(1.-yy,0.),.85)*(.72+.34*(1.-lv))+.085*nn; float bl=.030+.045*(2.-fi); float tr=smoothstep(bl,-bl*.6,abs(f)-w)*smoothstep(1.02,.94,yy); c=mix(c,uMoon*mix(vec3(.036,.056,.084),vec3(.005,.009,.016),fi/2.),tr*(.55+.2*fi)); }
  return c;
}
float snowfall(vec3 ro, vec3 rd, float tv){ float a=0.; for(int i=0;i<7;i++){ float fi=float(i); float z=-.10-.16*fi*(1.+.35*fi); float t=(z-ro.z)/rd.z; if(t>tv) break; vec2 q=(ro+rd*t).xy; float sz=.085+.035*fi; q.y+=uT*(.34+.05*fi); q.x+=uT*(.09+.03*sin(fi))+.03*sin(uT*.9+q.y*4.+fi); q+=fi*3.71; vec2 id=floor(q/sz), f=fract(q/sz)-.5; vec3 r=vec3(n3(vec3(id*1.7,fi*3.+.5)),n3(vec3(id*2.3+11.,fi+.5)),n3(vec3(id*1.3+5.,fi*2.+.5))); vec2 c=(r.xy-.5)*1.3; float R=.020+.055*r.z*r.z; float b=i==0?.075:.022+.022*abs(fi-2.)*.5; a+=(1.-smoothstep(R-b,R+b,length((f-clamp(c,-.36,.36))*vec2(1.,.72)+vec2(0.,0.))))*step(.42,r.x+r.y*.25)*(i==0?.5:.9); } return a; }
vec3 shadeOut(vec3 ro, vec3 rd, float j){
  float t=0.; vec2 h; bool hit=false; float mn=9.; for(int i=0;i<70;i++){ vec3 p=ro+rd*t; h=mapOut(p); if(h.y>40.5) mn=min(mn,h.x/max(t,.05)); if(h.x<.0006*(1.+t)){ hit=true; break; } t+=h.x*.85; if(t>9.) break; }
  vec3 c=sky(ro,rd); float tv=hit?t:99.;
  if(hit){ vec3 p=ro+rd*t, n=nOut(p,h.y>44.5&&h.y<48.5?.0007:.0016), v=-rd; 
    if(h.y<40.5){ float d=length(p.xz-uVis.xz); vec3 gc=uMoon*vec3(.085,.125,.185)*(.6+.55*max(dot(n,MOON),0.))*(.55+.45*smoothstep(.15,.9,d)); c=mix(c,gc,exp(-max(t-1.,0.)*.22)); }
    else { vec3 a=vec3(.06); float r=.9, sp=.03, ss=0.; p=uVis+(p-uVis)/(h.y>47.5&&h.y<48.5?1.:VS); vec3 hq=headSpace(p); float id=h.y; vec3 em=vec3(0);
      if(id<41.5){ float w=.5+.5*sin(p.y*700.); a=vec3(.150,.120,.085)*(.45+.4*w+.3*n3(p*50.)); } else if(id<42.5){ a=vec3(.060,.048,.040)*(.5+n3(p*90.)); r=.5; }
      else if(id<43.5){ float w=n3(p*vec3(150.,30.,150.)); a=mix(vec3(.050,.040,.033),vec3(.150,.120,.092),w)*(.6+.7*n3(p*9.)); ss=.12; }
      else if(id<44.5){ float w=n3(hq*vec3(150.,40.,150.)); a=mix(vec3(.052,.042,.034),vec3(.155,.125,.096),w)*(.6+.7*n3(p*9.)); ss=.12; }
      else if(id<45.5){ vec3 q=vec3(abs(hq.x),hq.yz); a=vec3(.40,.262,.195); a=mix(a,vec3(.47,.185,.130),smoothstep(.045,.0,length(q-vec3(.0,-.016,.098)))*.55+smoothstep(.040,.0,length(q-vec3(.045,-.015,.055)))*.35); a*=.62+.42*n3(hq*90.)+.30*n3(hq*260.); a=mix(a,a*vec3(1.05,.80,.74),smoothstep(.45,.7,n3(hq*46.))*.5); a*=1.-.35*smoothstep(.040,.085,hq.y); a=mix(a,a*vec3(.46,.36,.34),smoothstep(.030,.008,length((q-vec3(.031,.016,.07))*vec3(1.,1.15,1.)))*.55); r=.48; sp=.04; ss=.35; }
      else if(id<46.5){ vec3 e=vec3(hq.x-sign(hq.x)*.0312,hq.y-.0130,hq.z-.0565); float q=length(e.xy-vec2(-.0006,-.0008)); a=mix(vec3(.36,.30,.255),vec3(.075,.038,.018),smoothstep(.0074,.0064,q)); a=mix(a,vec3(.004),smoothstep(.0036,.0030,q)); a*=smoothstep(.0175,.010,abs(e.x))*.6+.4; r=.08; sp=.05; }
      else if(id<47.5){ a=mix(vec3(.115,.105,.100),vec3(.37,.355,.345),smoothstep(.20,.80,.6*n3(vec3(hq.x*420.+18.*n3(hq*22.),hq.y*60.,hq.z*200.))+.4*n3(vec3(hq.x*170.+12.*n3(hq*16.),hq.y*34.,hq.z*90.)))); r=.7; ss=.2; }
      else if(id<48.5){ a=vec3(.13,.095,.065)*(.6+.6*n3(p*90.)); } else { a=vec3(.125,.058,.040)*(.45+.8*n3(p*70.)); ss=.1; }
      // χιόνι σε ώμους και κουκούλα
      if(id>42.5&&id<44.5){ float sn=smoothstep(.16,.52,n.y-.10+.50*(n3(p*9.)-.5)+.16*(n3(p*60.)-.5)); sn*=id<43.5?smoothstep(-.44,-.22,(p-uVis).y+.10*(n3(p*16.)-.5)):smoothstep(.02,.14,hq.y+.06*(n3(p*18.)-.5)); a=mix(a,vec3(.70,.74,.80),sn); ss=max(ss,sn*.4); }
      if(id>46.5&&id<47.5) a=mix(a,vec3(.72,.76,.82),smoothstep(.66,.80,n3(hq*95.))*.35);
      float ao=0.,sc=1.; for(int i=0;i<4;i++){ float q=.006+.030*float(i); ao+=(q-mapOut(p+n*q).x)*sc; sc*=.75; } ao=clamp(1.-4.5*ao,0.,1.);
      vec3 q=vec3(0.);
      // η φωτιά μέσα από το τζάμι: χαμηλά, από αριστερά
      vec3 K=vec3(-1.05,1.22,1.72)-p; float d2=dot(K,K); K/=sqrt(d2); float nl=mix(max(dot(n,K),0.),.5+.5*dot(n,K),ss*.6); float re=smoothstep(0.,.8,uReach-3.1); float sh=re*uFire>.002?shOut(p+n*.004,K,.5,11.):0.;
      q+=WARM*vec3(.95,1.22,1.75)*uFire*re*sh*(a*nl*1.55+vec3(sp)*ggx(n,v,K,r)*3.)/(d2*.30+.25);
      q+=a*vec3(1.,.47,.20)*uFire*re*.20*ao*(.65+.35*dot(n,normalize(vec3(-.3,-.2,1.))));
      // φεγγάρι από πίσω
      vec3 ML=normalize(vec3(-.42,.62,-.66)); float rim=pow(1.-max(dot(n,v),0.),2.6); q+=vec3(.42,.62,.90)*uMoon*(a*max(dot(n,ML),0.)*1.9+.10*rim*smoothstep(-.35,.5,dot(n,ML)))*ao;
      q+=a*vec3(.11,.17,.26)*uMoon*(.45+.55*n.y)*ao*1.1+a*vec3(.006,.009,.015)*ao;
      if(id>45.5&&id<46.5){ vec3 H=normalize(K+v); q+=vec3(1.,.78,.5)*uFire*re*pow(max(dot(n,H),0.),420.)*5.; }
      c=q; }
  }
  float sf=snowfall(ro,rd,tv); c=mix(c,(vec3(.20,.28,.38)*uMoon+WARM*uFire*smoothstep(0.,.8,uReach-2.9)*.22),min(sf,1.)*.52);
  return c;
}
vec3 eyes(vec3 ro, vec3 rd, vec3 c, float see){
  // τα δύο μάτια
  if(uEyes>.001){ for(int k=0;k<2;k++){ vec3 e=vec3(k==0?-.032:.032,.0135,.078); // από χώρο κεφαλιού σε κόσμο
      vec3 w=e-vec3(0,-.12,0); w.xz*=rot(-uTurn.y); w.yz*=rot(-uTurn.x); w.xy*=rot(-uTurn.z); w=(w+vec3(0,-.12,0))*VS+uVis;
      vec3 d=w-ro; float tt=dot(d,rd); vec3 x=ro+rd*tt-w; x.xy*=rot(uTurn.z+(k==0?.24:-.24)); float op=.0064*(1.-uLid); vec2 q=vec2(x.x/.0142,(x.y+.0012*(1.-pow(x.x/.0142,2.)))/max(op,.0003)); float r=length(q); float al=smoothstep(1.10,.70,r)*step(.02,1.-uLid); float pu=smoothstep(.0019,.0009,abs(x.y))*smoothstep(.0070,.0045,abs(x.x));
      float em=.55+.75*n3(vec3(x.xy*260.,uT*1.3+float(k)*9.)); vec3 col=mix(vec3(1.,.16,.012)*1.9,vec3(1.,.50,.10)*6.,pow(clamp(1.-r,0.,1.),.8))*em*(k==0?1.:.80); c=mix(c,col*mix(1.,.05,pu),al*uEyes*see); c+=vec3(1.,.30,.05)*uEyes*see*(1.-uLid)*(.000055/(dot(x,x)+.00022)); } }
  return c; }
// ---- Φλόγες ----
vec4 flames(vec3 ro, vec3 rd, float tmax, float j){
  if(uFlame<.02) return vec4(0,0,0,1);
  vec3 bc=vec3(-2.30,.86,2.02), bh=vec3(.34,.64,.56); vec3 i1=(bc-bh-ro)/rd, i2=(bc+bh-ro)/rd; vec3 a=min(i1,i2), b=max(i1,i2); float t0=max(max(a.x,a.y),max(a.z,0.)), t1=min(min(b.x,min(b.y,b.z)),tmax); if(t1<=t0) return vec4(0,0,0,1);
  const int N=26; float dt=(t1-t0)/float(N); vec3 c=vec3(0); float T=1.; float H=.14+.86*uFlame*(1.-.12*uFlame);
  for(int i=0;i<N;i++){ vec3 p=ro+rd*(t0+(float(i)+j)*dt); vec3 q=p-vec3(-2.30,.30,2.02); float y=q.y/H; if(y<0.||y>1.35) continue;
    vec3 w=vec3(q.x,q.y*.55-uT*1.05,q.z); float nL=n3(w*5.5)-.5, nM=n3(w*vec3(13.,11.,13.)-vec3(0,uT*1.5,0))-.5, nS=n3(w*vec3(30.,22.,30.)-vec3(0,uT*3.,0))-.5;
    q.x+=(nL*.34+nM*.16)*y; q.z+=(n3(w*5.5+40.)-.5)*.52*y+nM*.20*y;
    float d=9.; for(int k=0;k<5;k++){ float fk=float(k); vec2 ce=vec2(.05*sin(fk*2.4),(-.26+.13*fk)); float hh=.34+.62*n3(vec3(fk*3.7,uT*(1.5+.2*fk),fk))+.22*(1.-abs(fk-2.)/2.); float yy=y/hh; float R=.098*(1.-smoothstep(.0,1.,yy))*(.55+.9*smoothstep(0.,.25,yy)); d=min(d,(length(q.xz-ce*(1.-.35*min(yy,1.)))-R)); }
    float f=smoothstep(.022,-.040,d+(nM*.085+nS*.060)*(.4+1.3*y)); if(f<.003) continue; float core=smoothstep(.0,-.075,d+nS*.05);
    vec3 e=mix(vec3(1.,.11,.008),vec3(1.,.30,.035),f); e=mix(e,vec3(1.,.56,.13),core*(1.-.5*y)); float den=f*(.55+2.3*core)*(1.1-.6*min(y,1.)); c+=T*e*den*dt*9.0; T*=exp(-f*dt*3.2); }
  return vec4(c*min(1.,uFlame*1.6),T);
}
float ins(vec3 ro, vec3 rd, vec3 l, float tm){ vec3 q=ro-l; float b=dot(rd,q), c=dot(q,q), s=1./sqrt(max(c-b*b,0.)+.03); return s*(atan((tm+b)*s)-atan(b*s)); }
vec3 wick(vec3 ro, vec3 rd, vec3 w, float tm, float k, float ph){ vec3 d=w-ro; float t=dot(d,rd); if(t>tm+.03||k<.01) return vec3(0); vec3 x=ro+rd*t-w; x.x+=.004*sin(uT*7.+ph)*max(x.y+.01,0.)*30.*.3; float y=x.y/.030; float r=length(vec2(x.x,x.z)); float R=.0075*sqrt(max(0.,1.-pow(abs(y-.05),1.6)))*(1.-.35*y); float f=smoothstep(.003,-.003,r-R)*step(-1.,y)*step(y,1.1); vec3 c=mix(vec3(1.,.42,.08),vec3(1.,.80,.42),smoothstep(.9,-.5,y))*f*9.; c+=GOLD*.00042/(dot(x,x)+.0009); return c*k; }
void main(){
  vec2 px=(gl_FragCoord.xy+uJit-.5*uRes)/uRes.y*2.; vec3 rd=normalize(uFwd+(uRight*px.x+uUp*px.y)*uTan), ro=uCam;
  float j=fract(52.9829189*fract(dot(gl_FragCoord.xy+uSeed*5.588238,vec2(.06711056,.00583715))));
  float tg=(GZ-ro.z)/rd.z; if(tg<0.) tg=1e9; vec2 gq=(ro+rd*tg).xy; bool inP=pane(gq)<0., inW=rect(gq-PW.xy,PW.zw)<0.&&winBars(gq)>0.; float lim=(inP||inW)?tg:12.;
  float t=.25; vec2 h=vec2(0.); bool hit=false; for(int i=0;i<130;i++){ h=mapIn(ro+rd*t); if(h.x<.0007*t+.0002){ hit=true; break; } t+=h.x*.82; if(t>lim) break; }
  vec3 c=vec3(0.); float T=t;
  if(hit&&t<lim){ c=shadeIn(ro+rd*t,-rd,h.y,t,j); }
  else if(inP||inW){ T=tg; vec3 p=ro+rd*tg; vec2 uv; float edge; if(inP){ uv=(gq-vec2(-.22,1.34))/vec2(1.40,1.40)+.5; edge=-pane(gq);} else { uv=(gq-PW.xy)/vec2(1.40,1.40)+.5; uv.x=fract(uv.x+.31); edge=-max(rect(gq-PW.xy,PW.zw),-winBars(gq)); }
    vec4 fr=texture(uFrost,uv);
    // πάγος: μένει στις άκρες, και πυκνώνει όταν φεύγει η ζέστη
    vec2 cc=inP?(gq-vec2(uVis.x,1.45))/vec2(.36,.46):(gq-PW.xy)/vec2(.42,.36); float far=length(cc); float need=mix(far*far*.72-.22,far*far*.40+.60,uFrostS)+.34*(n3(vec3(gq*5.,4.))-.5); need+=.34*exp(-edge*26.); if(inW) need+=.14;
    need-=1.1*uBreath*exp(-dot((gq-vec2(uVis.x+.01,uVis.y-.07))/vec2(.15,.10),(gq-vec2(uVis.x+.01,uVis.y-.07))/vec2(.15,.10)))*-.55;
    float ice=smoothstep(.0,.42,fr.x*.78+need-.78), veil=smoothstep(.2,1.1,need)*.78; float fz=clamp(max(ice*(.45+.55*fr.x),veil*.72),0.,1.);
    vec2 bl=(fr.yz-.5); vec3 rd2=normalize(rd+uRight*bl.x*.16*fz+uUp*bl.y*.16*fz+(vec3(n3(vec3(gl_FragCoord.xy*1.7,uSeed*3.)),n3(vec3(gl_FragCoord.yx*1.3,uSeed*5.)),.5)-.5)*.034*fz);
    vec3 bg=shadeOut(p,rd2,j);
    vec3 fc=vec3(.135,.200,.290)*uMoon*(.22+1.25*fr.x)*(.55+.45*smoothstep(.6,2.1,gq.y)); if(inP){ float dz=clamp(-uVis.z,0.,2.); fc*=1.-.66*exp(-dz*.55)*smoothstep(.10+.10*dz,-.04-.06*dz,silh(gq)+.03*(fr.x-.4)); if(uFist.w>.01){ float cz=smoothstep(-.24,-.075,uFist.z); float fd=min(length(gq-uFist.xy)-.052,cap(vec3(gq,0.),vec3(uFist.xy-vec2(0,.05),0.),vec3(uElbow.xy,0.),.040,.055)+.03*(1.-cz)); float bl2=mix(.10,.012,cz); fc*=1.-mix(.25,.80,cz)*uFist.w*smoothstep(bl2,-bl2,fd); } }
    float re=smoothstep(0.,.8,uReach-distance(p,FIRE)); vec3 fl=normalize(FIRE-p); fc+=WARM*uFire*re*(.10+.20*fr.x+.5*max(0.,dot(normalize(vec3(bl*2.4,1.)),fl)))*.42/(.5+.16*dot(FIRE-p,FIRE-p));
    c=mix(bg,bg*.20+fc*.80,fz*.88); c=eyes(ro,rd,c,1.-.55*fz);
    // νερό που κυλάει όπου λιώνει
    c+=fc*fr.w*(1.-fz)*.55*smoothstep(.1,.6,1.-uFrostS);
    float F=.04+.5*pow(1.-abs(rd.z),5.); vec3 R=vec3(rd.xy,-rd.z); vec3 d=FIRE-p; float al=max(dot(normalize(d),R),0.); c+=WARM*uFire*re*(pow(al,90.)*2.2+pow(al,9.)*.10)*F*2.; }
  // δέσμη του φεγγαριού στη σκόνη
  { float a=0.; float tm=min(T,7.); const int N=18; float dt=tm/float(N); for(int i=0;i<N;i++){ vec3 p=ro+rd*(float(i)+j)*dt; if(p.z<.05||p.y<0.) continue; float g=gobo(p); if(g>0.) a+=g*(.45+1.1*n3(p*3.2+vec3(uT*.10,-uT*.06,uT*.05))*n3(p*9.-vec3(0,uT*.1,0))*2.)*dt; } c+=vec3(.34,.53,.80)*uMoon*a*.050; }
  // η ζέστη στον αέρα
  float sm=.65+.7*fb((ro+rd*min(T,3.))*1.6+vec3(uT*.12,-uT*.1,0.)); c+=WARM*uFire*ins(ro,rd,FIRE+vec3(.15,.05,0.),min(T,uReach+3.))*.038*sm*smoothstep(0.,2.,uReach);
  c+=GOLD*uCandle*ins(ro,rd,vec3(1.12,.96,2.94),T)*.0055; c+=vec3(1.,.14,.06)*uS[5]*ins(ro,rd,vec3(-1.20,1.52,.24),T)*.0020;
  if(hit||true){ vec4 f=flames(ro,rd,T,j); c=c*f.w+f.rgb; }
  c+=wick(ro,rd,vec3(1.122,mix(.757,.766,uS[0])+.196,2.94),T,uCandle,0.); c+=wick(ro,rd,vec3(1.60,1.260,.13),T,uCandle,1.); c+=wick(ro,rd,vec3(1.67,1.215,.15),T,uCandle,3.); c+=wick(ro,rd,vec3(-1.95,1.588,1.22),T,uCandle*uS[7],2.); c+=wick(ro,rd,vec3(-1.95,1.543,1.36),T,uCandle*uS[7],4.); c+=wick(ro,rd,vec3(-1.20,1.548,.21),T,uS[5]*.8,5.);
  o=vec4(max(c,0.),T);
}
