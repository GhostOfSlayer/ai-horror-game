#version 300 es
// Υλικά: κάθε layer είναι ένα πλακάκι 3x3 μέτρων. rgb = χρώμα, a = ύψος.
precision highp float;
uniform int uLayer; uniform float uSize;
out vec4 o;
float h1(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
vec3 h3(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yxz+33.33); return fract((q.xxy+q.yzz)*q.zyx); }
// Θόρυβος που επαναλαμβάνεται κάθε n κελιά, για να μη φαίνεται ραφή.
float vn(vec2 p, vec2 n){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(h1(mod(i,n)),h1(mod(i+vec2(1,0),n)),f.x),mix(h1(mod(i+vec2(0,1),n)),h1(mod(i+1.,n)),f.x),f.y); }
float fbm(vec2 u, vec2 n, int oct){ float a=.5,s=0.; for(int i=0;i<oct;i++){ s+=a*vn(u*n+float(i)*17.,n); n*=2.; a*=.5; } return s; }
float ridge(vec2 u, vec2 n, int oct){ float a=.5,s=0.; for(int i=0;i<oct;i++){ s+=a*(1.-abs(2.*vn(u*n+float(i)*7.,n)-1.)); n*=2.; a*=.5; } return s; }

vec4 stone(vec2 u){
  vec2 N=vec2(7.,13.);
  vec2 g=u*N + .55*(vec2(fbm(u,vec2(8.,10.),3),fbm(u+.37,vec2(8.,10.),3))-.47);
  vec2 ig=floor(g), fg=fract(g), mr, mg; float md=9.;
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 b=vec2(i,j), c=mod(ig+b,N); vec2 r=b+.5+.86*(h2(c+3.1)-.5)-fg; r.y*=.92; float d=dot(r,r); if(d<md){ md=d; mr=r; mg=b; } }
  float e=9.;
  for(int j=-2;j<=2;j++) for(int i=-2;i<=2;i++){ vec2 b=mg+vec2(i,j), c=mod(ig+b,N); vec2 r=b+.5+.86*(h2(c+3.1)-.5)-fg; r.y*=.92; if(dot(mr-r,mr-r)>1e-4) e=min(e,dot(.5*(mr+r),normalize(r-mr))); }
  vec2 id=mod(ig+mg,N); vec3 rn=h3(id+11.); float r2=h1(id+71.);
  float rough=fbm(u,vec2(26.),5), fine=fbm(u+.2,vec2(90.),4), chip=ridge(u+.6,vec2(18.,26.),4);
  e+=(rough-.5)*.10+(fine-.5)*.05;
  float body=smoothstep(.015,.17,e), dome=smoothstep(.0,.5,e);
  float tilt=dot(-mr,(rn.xy-.5))*.55;
  float face=.56+.13*dome+tilt+.34*(rough-.5)+.17*(fine-.5)+.30*(chip-.55)+.18*(r2-.5);
  float mort=.27+.20*(rough-.5)+.16*(fine-.5);
  float h=mix(mort,face,body);
  vec3 a=mix(vec3(.25,.215,.18),vec3(.44,.385,.31),rn.z); a=mix(a,vec3(.20,.205,.215),step(.66,r2)*.85); a=mix(a,vec3(.44,.28,.18),step(r2,.17)*.7); a=mix(a,vec3(.50,.47,.41),step(.40,r2)*step(r2,.50)*.7); a*=mix(.78,1.18,h1(id+33.));
  a*=.55+.85*rough; a*=.80+.36*chip; a*=.82+.36*fine; a=mix(a,a*vec3(1.16,1.02,.8),smoothstep(.5,.75,fbm(u+.7,vec2(6.),3))*.6);
  a=mix(a,vec3(.47,.46,.38),smoothstep(.60,.74,fbm(u+.13,vec2(22.),4))*.35*body);
  vec3 mo=vec3(.40,.35,.285)*(.72+.5*fine);
  return vec4(mix(mo,a,body),clamp(h,0.,1.));
}
// Παλιό ξύλο. Τα νερά τρέχουν κατά το v.
vec4 wood(vec2 u, float seed, float knots){
  vec2 w=u+seed*.37; float warp=fbm(w,vec2(6.,2.),4)-.5;
  float x=w.x+warp*.05;
  float ring=.55*vn(vec2(x*170.,w.y*3.+seed*9.),vec2(170.,3.))+.45*vn(vec2(x*60.,w.y*2.),vec2(60.,2.)), grain=fbm(vec2(x,w.y),vec2(150.,5.),4), pore=fbm(vec2(x,w.y)+.31,vec2(480.,16.),2);
  float kn=0.; if(knots>0.){ vec2 k=u*vec2(7.,3.), i=floor(k); vec2 c=h2(mod(i,vec2(7.,3.))+seed*13.+5.); vec2 q=(fract(k)-.2-.6*c)*vec2(1.,2.2)/.17; float d=length(q); kn=exp(-d*d*2.2)*step(.66,h1(mod(i,vec2(7.,3.))+seed*7.)); ring=mix(ring,.5+.5*sin(d*16.),kn); }
  float crack=smoothstep(.70,.80,vn(vec2(x*90.,w.y*3.),vec2(90.,3.)))*smoothstep(.45,.7,vn(w*vec2(9.,6.),vec2(9.,6.)));
  float t=.16*ring+.60*grain+.26*pore-.20*kn;
  vec3 a=mix(vec3(.125,.074,.046),vec3(.325,.200,.118),smoothstep(.12,.86,t));
  float worn=smoothstep(.46,.74,fbm(u+.77+seed*.1,vec2(7.,5.),5)+.16*(grain-.5)); a=mix(a,vec3(.34,.27,.20)*(.55+.8*grain),worn*.62); a*=mix(.62,1.12,fbm(u+.19,vec2(4.,3.),4)*1.4);
  a*=1.-.42*crack; a*=.86+.28*pore;
  return vec4(a,clamp(.55+.34*(grain-.5)+.22*(ring-.5)+.16*(pore-.5)-.30*crack-.15*kn,0.,1.));
}
vec4 floorw(vec2 u){
  float N=16.; float i=floor(u.x*N), fx=fract(u.x*N); float off=h1(vec2(i,4.)); float v=u.y*2.+off; float j=floor(v), fy=fract(v); float id=h1(vec2(i,mod(j,2.)+9.));
  vec4 w=wood(vec2(u.x,u.y)+vec2(floor(id*9.)/9.,floor(id*31.)/31.),0.,1.);
  float gx=min(fx,1.-fx)/N*3., gy=min(fy,1.-fy)/2.*3.; float ed=min(gx,gy);
  float gap=smoothstep(.0015,.006,ed+(fbm(u,vec2(40.),3)-.5)*.004);
  vec3 a=w.rgb*mix(.62,1.25,id)*mix(vec3(1.),vec3(.9,.93,1.),h1(vec2(i,j)+2.)*.5);
  float worn=smoothstep(.35,.7,fbm(u+.5,vec2(4.,3.),4)); a=mix(a,a*1.35+vec3(.03,.026,.02),worn*.5);
  vec2 nail=vec2(abs(fx-.5)-.32,min(fy,1.-fy)/2.*3.*5.33-.13); float nd=length(nail*vec2(1.,1.)); a*=mix(.25,1.,smoothstep(.018,.03,nd));
  float cup=1.-pow(abs(fx*2.-1.),3.)*.5;
  return vec4(a*mix(.12,1.,gap),clamp((w.a*.40+.36*cup+.16*id)*gap,0.,1.));
}
vec4 plaster(vec2 u){
  float b=fbm(u,vec2(5.),5), f=fbm(u+.3,vec2(60.),4), tr=fbm(vec2(u.x+u.y*.0,u.y),vec2(9.,30.),4);
  float cr=smoothstep(.965,.995,ridge(u+.1,vec2(4.),5)*1.28);
  float peel=smoothstep(.60,.635,fbm(u+.61,vec2(7.),5));
  vec3 a=mix(vec3(.66,.615,.53),vec3(.50,.45,.37),smoothstep(.35,.7,b)); a*=.86+.25*f; a=mix(a,vec3(.36,.29,.22)*(.7+.6*f),peel*.85); a*=1.-.6*cr;
  return vec4(a,clamp(.62+.34*(b-.5)+.24*(tr-.5)+.10*(f-.5)-.22*peel-.35*cr,0.,1.));
}
// Υφάντο: κόκκινο τραπεζομάντιλο με κεντημένη μπορντούρα.  u σε μέτρα/3.
vec4 cloth(vec2 u){
  vec2 m=u*3.; float th=sin(m.x*2600.)*.25+sin(m.y*2600.)*.25;
  vec2 c=abs(fract(m/.13)-.5); float di=c.x+c.y, dia=abs(di-.34), cross=min(c.x,c.y);
  vec3 a=vec3(.235,.022,.018); float n=fbm(u,vec2(40.),4);
  a=mix(a,vec3(.46,.37,.24),smoothstep(.035,.02,dia)*.85); a=mix(a,vec3(.46,.37,.24),step(di,.10)*.8); a=mix(a,vec3(.06,.03,.035),step(abs(di-.20),.022)*.8);
  a*=.72+.5*n;
  float w=.5+.5*sin(m.x*900.)*sin(m.y*900.); return vec4(a*(.82+.25*w),clamp(.5+.2*w+.25*(n-.5),0.,1.));
}
// Κουρελού: ρίγες από παλιά ρούχα.
vec4 rug(vec2 u){
  float y=u.y*3./.052; float i=floor(y), f=fract(y); vec3 r=h3(vec2(mod(i,57.),3.)); float n=fbm(u,vec2(50.,90.),4), wv=.5+.5*sin(u.x*3.*230.+mod(i,2.)*3.14);
  vec3 a=r.x<.34?vec3(.50,.43,.32):r.x<.58?vec3(.10,.085,.08):r.x<.78?vec3(.36,.23,.10):vec3(.17,.20,.23); a*=.7+.5*r.y;
  float k=fract(y*3.); float t=.5+.5*sin(k*6.283);
  float bulge=sqrt(max(0.,1.-pow(f*2.-1.,2.)));
  a*=(.62+.6*n)*(.72+.28*wv)*(.6+.4*bulge);
  return vec4(a,clamp(.25+.5*bulge*(.75+.25*wv)+.2*(n-.5)+.05*t,0.,1.));
}
void main(){
  vec2 u=gl_FragCoord.xy/uSize;
  o = uLayer==0?stone(u):uLayer==1?floorw(u):uLayer==2?wood(u,1.,1.):uLayer==3?plaster(u):uLayer==4?cloth(u):rug(u);
}
