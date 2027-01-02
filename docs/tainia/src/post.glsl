//@dof
#version 300 es
precision highp float; uniform sampler2D uS; uniform vec2 uRes; uniform float uFocus, uAp; in vec2 v; out vec4 o;
float coc(float d){ return clamp(uAp*abs(1./uFocus-1./max(d,.2)),0.,.022)*uRes.y; }
void main(){ vec4 c=texture(uS,v); float cs=coc(c.w); vec3 acc=c.rgb; float tot=1.; float j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.28; float mx=.022*uRes.y; 
  for(int i=1;i<96;i++){ float r=sqrt(float(i)/96.)*mx, a=float(i)*2.39996+j; vec4 s=textureLod(uS,v+vec2(cos(a),sin(a))*r/uRes,0.); float sc=coc(s.w); if(s.w>c.w) sc=min(sc,cs*1.6); float m=smoothstep(r-.6,r+.6,sc); acc+=min(s.rgb,vec3(14.))*m; tot+=m; }
  o=vec4(acc/tot,c.w); }
//@down
#version 300 es
precision highp float; uniform sampler2D uS; uniform vec2 uRes; uniform float uFirst; in vec2 v; out vec4 o;
void main(){ vec2 p=1./vec2(textureSize(uS,0)); vec3 c=texture(uS,v).rgb*4.; c+=texture(uS,v+p*vec2(1,1)).rgb+texture(uS,v+p*vec2(-1,1)).rgb+texture(uS,v+p*vec2(1,-1)).rgb+texture(uS,v+p*vec2(-1,-1)).rgb; c+=texture(uS,v+p*vec2(2,0)).rgb+texture(uS,v+p*vec2(-2,0)).rgb+texture(uS,v+p*vec2(0,2)).rgb+texture(uS,v+p*vec2(0,-2)).rgb; c/=12.; if(uFirst>.5){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(.25,1.6,l); c=min(c,vec3(12.)); } o=vec4(c,1.); }
//@up
#version 300 es
precision highp float; uniform sampler2D uS; uniform vec2 uRes; uniform float uK; in vec2 v; out vec4 o;
void main(){ vec2 p=1./vec2(textureSize(uS,0)); vec3 c=vec3(0); c+=texture(uS,v+p*vec2(-1,-1)).rgb+texture(uS,v+p*vec2(1,-1)).rgb+texture(uS,v+p*vec2(-1,1)).rgb+texture(uS,v+p*vec2(1,1)).rgb; c+=2.*(texture(uS,v+p*vec2(0,-1)).rgb+texture(uS,v+p*vec2(0,1)).rgb+texture(uS,v+p*vec2(1,0)).rgb+texture(uS,v+p*vec2(-1,0)).rgb)+4.*texture(uS,v).rgb; o=vec4(c/16.*uK,1.); }
//@final
#version 300 es
precision highp float; uniform sampler2D uS, uB; uniform vec2 uRes; uniform float uT, uExp, uBloom, uFade; in vec2 v; out vec4 o;
float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec3 tone(vec3 x){ // καμπύλη φιλμ, με λίγη διαρροή ανάμεσα στα κανάλια ώστε το πολύ φως να ασπρίζει
  const mat3 A=mat3(.60,.076,.0284,.354,.908,.134,.048,.0160,.838); vec3 x0=x; x=mix(x,A*x,.72); vec3 a=x*(x+.0245786)-.000090537, b=x*(.983729*x+.4329510)+.238081; x=a/b;
  const mat3 B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); return clamp(mix(x,B*x,.72),0.,1.); }
void main(){ vec2 c=v-.5; float r2=dot(c*vec2(uRes.x/uRes.y,1.),c*vec2(uRes.x/uRes.y,1.)); vec2 ca=c*r2*.0035;
  vec3 x=vec3(texture(uS,v+ca).r,texture(uS,v).g,texture(uS,v-ca).b); vec3 b=texture(uB,v).rgb; x=x+b*uBloom*vec3(1.,.90,.82);
  x*=uExp*mix(1.,.42,smoothstep(.12,1.05,r2)); x=tone(x*1.55);
  x=pow(x,vec3(1./2.2)); float l=dot(x,vec3(.3,.59,.11));
  x+=mix(vec3(.004,.010,.020),vec3(.014,.006,-.006),smoothstep(.05,.7,l))*(1.-l); x=mix(x,x*x*(3.-2.*x),.20); x=mix(vec3(l),x,1.04);
  float g=(h(gl_FragCoord.xy+fract(uT*24.)*311.)+h(gl_FragCoord.xy*1.3+fract(uT*24.)*97.)-1.); x+=g*.022*(1.-.6*l); o=vec4(x*uFade,1.); }
//@ptv
#version 300 es
precision highp float; layout(location=0) in vec4 aS; // σπόρος
uniform vec3 uCam,uRight,uUp,uFwd; uniform float uTan,uAsp,uT,uFire,uFlame,uReach,uMoon,uFocus; uniform vec2 uRes; uniform vec3 uVis; out vec3 vC; out float vD; out float vB;
const vec3 FIRE=vec3(-2.18,.56,2.02); const vec3 MOON=normalize(vec3(.07,.56,-1.));
float rect(vec2 p, vec2 b){ vec2 q=abs(p)-b; return length(max(q,0.))+min(max(q.x,q.y),0.); }
void main(){ vec3 p; float sz; vec3 col; bool fall=aS.w>5., spark=aS.w>2.&&!fall; float k=fract(aS.w);
  if(spark){ float life=1.1+k*1.3, f=fract(uT/life+aS.x), n=floor(uT/life+aS.x); float a=fract(sin(n*12.9+aS.y*78.2)*43758.5); p=vec3(-2.30,.42,2.02)+vec3((a-.5)*.22+.16*sin(f*5.+a*40.)*f+.25*f*f,f*(.7+.7*k)*1.25,(aS.z-.5)*.5+.12*sin(f*7.+a*20.)*f); sz=(.0012+.0022*k*k)*(1.-f*.5); float on=step(.35,a); col=mix(vec3(1.,.13,.012),vec3(1.,.34,.05),(1.-f)*(1.-f))*uFlame*on*pow(1.-f,1.3)*(2.5+6.*k); }
  else if(fall){ float kn=aS.w<7.?1.75:2.32, q0=fract(aS.x*37.7+aS.y*5.3), a=uT-kn-.02-.75*q0*q0; float tau=.10+.34*aS.y*aS.y, vt=9.8*tau; float y=vt*(a-tau*(1.-exp(-a/tau)))*.62; float cl=floor(aS.x*7.)/7.+.07; p=vec3(mix(-.80,.80,mix(aS.x,cl,.65*step(.4,aS.y)))+.06*sin(a*3.+aS.y*40.)*a,2.235-.05*aS.y-y,.085+.10*aS.z+.10*a*aS.z); sz=.0008+.0030*k*k*k; col=vec3(.50,.68,.92)*uMoon*(.14+.50*smoothstep(2.0,1.5,p.y))*smoothstep(0.,.10,a)*(p.y>.02?1.:0.)*(1.-smoothstep(1.0,1.8,a)); }
  else { p=vec3(mix(-2.6,2.4,aS.x),mix(.05,2.5,aS.y),mix(.15,5.0,aS.z)); p+=vec3(sin(uT*.23+k*40.)*.16+uT*.018,sin(uT*.19+k*70.)*.10-uT*.012,sin(uT*.27+k*90.)*.13); sz=.0011+.0015*k*k; vec3 L=FIRE-p; float d=length(L); float w=uFire*smoothstep(0.,.8,uReach-d)/(d*d+.4); vec2 q=p.xy+MOON.xy*(p.z/-MOON.z); float g=1.-smoothstep(-.03,.03,min(rect(q-vec2(-.2185,1.34),vec2(.3355,.65)),rect(q-vec2(.444,1.34),vec2(.101,.65)))); g*=smoothstep(.0,.08,length((q-uVis.xy+vec2(0.,.2))/vec2(1.,1.9))-.20); float cen=pow(max(dot(normalize(p-uCam),normalize(FIRE-p)),0.),2.); col=vec3(1.,.50,.18)*w*(.35+2.2*cen)+vec3(.45,.66,.95)*uMoon*g*.50; }
  vec3 d=p-uCam; float z=dot(d,uFwd); vec2 s=vec2(dot(d,uRight),dot(d,uUp))/(z*uTan); gl_Position=vec4(s.x/uAsp,s.y,0.,1.); if(z<.35) gl_Position=vec4(9.,9.,0.,1.);
  float px=sz/(z*uTan)*uRes.y; float co=clamp(.016*abs(1./uFocus-1./z),0.,.016)*uRes.y*1.; float R=max(px+co,1.1); gl_PointSize=min(R*2.,64.); vC=col*(px*px+.25)/(R*R)*1.0; vD=length(d); vB=0.; }
//@ptf
#version 300 es
precision highp float; uniform sampler2D uS; uniform vec2 uRes; in vec3 vC; in float vD; in float vB; out vec4 o;
void main(){ float r=length(gl_PointCoord-.5)*2.; float d=texelFetch(uS,ivec2(gl_FragCoord.xy),0).w; if(d<vD) discard; o=vec4(vC*smoothstep(1.,.55,r),0.); }
