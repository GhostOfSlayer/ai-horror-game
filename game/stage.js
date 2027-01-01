// The room, the glass and the night outside, in the light of the film (docs/tainia). Nothing moves the camera, so the
// room was rendered once from the code of the film, in layers: each holds what one light alone gives. Here they are added
// together as strongly as each burns now, and only what lives is drawn: the flames, the snow, the ice, whoever stands
// outside and the door as it opens. Where the device has no WebGL2 the flat pictures of scene.js stand in.
const Stage = (() => {
  const S = { ready: false };
  const LAYERS = ["night-cold", "night-warm", "fire", "ember", "candle", "maps", "out", "dawn", "flames", "frost"];
  // The picture: 1080 x 840, the camera that took it, and the part of it that whoever stands outside is painted on.
  const DOORX = 575.7, GLASSY = 388.5, M = 211.5, CAM = [-.3, 1.36, 5], FIRE = [-1.59, .47, 1.072];
  S.WHO = { x: 400, y: 190, w: 360, h: 510 };
  const VS = `#version 300 es
void main(){ gl_Position=vec4(vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.,0.,1.); }`;
  const FS = `#version 300 es
precision highp float; precision highp int;
uniform sampler2D uCold,uWarm,uHot,uEmb,uCan,uMap,uOut,uDaw,uFla,uFro,uWho,uPatA,uPatB;
uniform vec4 uView; uniform vec2 uRes;      // a place on the canvas = uView.xy + picture * uView.z
uniform float uT,uFire,uFlame,uEmber,uFront,uReach,uCandle,uMoon,uDawn,uFrost,uIce,uAjar,uJolt,uWide,uExp,uGrain,uSnow,uHas,uBase; uniform vec4 uBreath, uFace, uAtA, uAtB;
// What this night has of its own: the air (fog, wind, fall, soot), the sky (colour, stars), the moon (place, size, strength), and lanterns, wires, rime, a pale horizon.
uniform vec4 uAir, uSky, uDisc, uOwn; uniform vec2 uCell;
out vec4 o;
const vec2 PIC=vec2(1080.,840.); const float M=${M.toFixed(1)}; const vec2 O=vec2(${DOORX},${GLASSY}); const vec3 CAM=vec3(${CAM.map(x => x.toFixed(3))}), FIRE=vec3(${FIRE.map(x => x.toFixed(3))});
const vec3 WARM=vec3(1.,.455,.145), GOLD=vec3(1.,.60,.24);
const vec4 P1=vec4(-.2185,1.34,.3355,.65), P2=vec4(.444,1.34,.101,.65), PW=vec4(1.72,1.69,.49,.50);
vec3 un(vec3 e,float g){ vec3 y=pow(min(e,.995),vec3(2.2)); return y/(1.-y)/g; }
float h1(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec3 h3(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yxz+33.33); return fract((q.xxy+q.yzz)*q.zyx); }
float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float rect(vec2 p,vec2 b){ vec2 q=abs(p)-b; return length(max(q,0.))+min(max(q.x,q.y),0.); }
float pane(vec2 p){ float d=min(rect(p-P1.xy,P1.zw),rect(p-P2.xy,P2.zw)); return uWide>.5?min(d,rect(p-vec2(-.0045,1.34),vec2(.5495,.65))):d; }
float bars(vec2 p){ vec2 q=abs(p-PW.xy); return min(q.x-.02,abs(q.y-.17)-.016); }
vec2 world(vec2 px){ return vec2((px.x-O.x)/M,1.34-(px.y-O.y)/M); }
// A thing that stands in the room on one night only: the four lights of its part of the picture, two by two.
float part(vec4 at,vec2 px,out vec2 q){ vec2 a=(px-at.xy)/at.zw, e=min(a,1.-a)*at.zw; q=clamp(a,.003,.997)*.5; return at.x<1.?smoothstep(0.,6.,min(at.z-px.x,min(e.y,99.))):smoothstep(0.,6.,min(e.x,e.y)); }
void own(sampler2D t,vec2 q,float k,inout vec3 cold,inout vec3 warm,inout vec3 hot,inout vec3 can){ warm=mix(warm,texture(t,q).rgb,k); hot=mix(hot,texture(t,q+vec2(.5,0.)).rgb,k); cold=mix(cold,texture(t,q+vec2(0.,.5)).rgb,k); can=mix(can,texture(t,q+.5).rgb,k); }
// The light of the room at a place of the picture.
vec3 room(vec2 px,float lift){
  vec2 uv=clamp(px/PIC,.0006,.9994); float d=texture(uMap,uv).g*8.;
  float s=smoothstep(0.,.6,uFront-d+.25*(n2(px*.05)-.5)); vec3 sun=mix(vec3(1.),vec3(22.,13.,9.),uDawn)*uMoon; vec3 c=vec3(0.);
  vec3 eC=texture(uCold,uv).rgb, eW=texture(uWarm,uv).rgb, eH=texture(uHot,uv).rgb, eL=texture(uCan,uv).rgb; vec2 q; float k;
  if(uAtA.z>0.&&(k=part(uAtA,px,q))>0.) own(uPatA,q,k,eC,eW,eH,eL); if(uAtB.z>0.&&(k=part(uAtB,px,q))>0.) own(uPatB,q,k,eC,eW,eH,eL);
  if(s<.999) c+=(1.-s)*(un(eC,14.)*sun+un(texture(uEmb,uv).rgb,10.)*uEmber);
  if(s>.001) c+=s*(un(eW,14.)*sun+un(eH,2.2)*uFire*(1.-.45*uDawn)*lift*mix(.78,1.,smoothstep(.25,1.5,d))*smoothstep(0.,.7,uReach-d)+un(eL,8.)*uCandle*(1.-.5*uDawn));
  vec2 ic=(px-vec2(323.,246.))/vec2(26.,32.); c*=1.+s*.9*exp(-dot(ic*ic,ic*ic));   // the lamp before the icon
  return c; }
// Snow, at seven distances from the glass.
float snow(vec2 w,int a,int b){ float s=0.; for(int i=a;i<b;i++){ float f=float(i), z=-.10-.16*f*(1.+.35*f); vec2 q=CAM.xy+(w-CAM.xy)*((CAM.z-z)/CAM.z); float sz=.085+.035*f; q.y+=uT*uAir.z*(.34+.05*f); q.x+=uT*uAir.y*(.09+.03*sin(f))+.03*min(uAir.z,1.)*sin(uT*.9+q.y*4.+f); q+=f*3.71;
  vec2 id=floor(q/sz), g=fract(q/sz)-.5; vec3 r=h3(id+f*17.3); vec2 c=(r.xy-.5)*.9; float R=.020+.055*r.z*r.z, e=i==0?.075:.022+.022*abs(f-2.)*.5; s+=(1.-smoothstep(R-e,R+e,length((g-clamp(c,-.36,.36))*vec2(1.,.72))))*step(.42,r.x+r.y*.25)*(i==0?.5:.9); } return s; }
vec3 tone(vec3 x){ const mat3 A=mat3(.60,.076,.0284,.354,.908,.134,.048,.0160,.838); x=mix(x,A*x,.72); vec3 a=x*(x+.0245786)-.000090537, b=x*(.983729*x+.4329510)+.238081; x=a/b;
  const mat3 B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); return clamp(mix(x,B*x,.72),0.,1.); }
// The portraits are pictures, not light: this finds the light that the film would turn into the same picture.
vec3 untone(vec3 y){ y=min(pow(y,vec3(2.2)),.97); vec3 A=1.-.983729*y, B=.0245786-.432951*y, C=.000090537+.238081*y; return (-B+sqrt(B*B+4.*A*C))/(2.*A)/1.55/uExp; }
vec4 who(vec2 px){ vec2 uv=(px-uFace.xy)/uFace.zw; if(uHas<.5||uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.) return vec4(0.); vec4 c=texture(uWho,uv); return vec4(c.a>.004?untone(c.rgb/c.a):vec3(0.),c.a); }
// What the sky of this night is: its colour, the stars, the moon, a pale light low down, the wires, the lanterns far off.
vec3 sky(vec3 c,vec2 px,float e){
  float d=uDawn, open=smoothstep(.50,.57,e)*(1.-d), high=smoothstep(470.,300.,px.y); c*=mix(uSky.rgb,mix(vec3(1.),uSky.rgb,.35),d);
  if(uSky.a>0.){ vec2 g=px/9., i=floor(g); vec3 r=h3(i+7.); vec2 a=fract(g)-.5-(r.xy-.5)*.7; c+=vec3(.75,.85,1.)*uSky.a*open*high*step(.80,r.z)*exp(-dot(a,a)*90.)*(.55+.45*sin(uT*(1.+r.x*2.)+r.y*40.))*1.6; }
  if(uDisc.w>0.){ float l=length(px-uDisc.xy); vec3 m=vec3(.80,.88,1.)*(1.-.35*n2(px*.16+3.)*n2(px*.3)); c=mix(c,m*1.25*uDisc.w,smoothstep(uDisc.z+1.,uDisc.z-1.,l)*(1.-d)*(.25+.75*open)); c+=vec3(.20,.27,.38)*uDisc.w*(exp(-l/uDisc.z*.55)*.9+exp(-l*.014)*.28)*(1.-d); }
  if(uOwn.w>0.) c+=(c*vec3(5.2,2.9,1.3)+vec3(.05,.032,.016))*uOwn.w*exp(-pow((px.y-450.)/42.,2.));
  if(uOwn.y>0.){ float w=9.; for(int i=0;i<3;i++){ float f=float(i), x=(px.x-684.)/250.; w=min(w,abs(px.y-(312.+f*9.-58.*x*(x+1.)*-1.*step(x,0.)-20.*max(x,0.)+1.6*sin(uT*3.1+f*2.)*x))); } float pole=min(rect(px-vec2(684.,385.),vec2(2.6,112.)),min(rect(px-vec2(684.,286.),vec2(15.,1.6)),rect(px-vec2(684.,296.),vec2(12.,1.5)))); c=mix(c,vec3(.020,.026,.036),uOwn.y*(1.-.5*d)*max(smoothstep(1.5,.5,w)*.8,smoothstep(1.,-.6,pole))); }
  for(int i=0;i<4;i++){ if(float(i)>=uOwn.x) break; float f=float(i), go=uOwn.x>1.5?uT*3.2:0.; vec2 at=vec2(uOwn.x>1.5?440.+mod(f*74.+go,300.):671.,447.+f*3.-3.*abs(sin(uT*1.9+f*2.1)))+vec2(1.5*sin(uT*1.1+f),0.); vec2 a=px-at; float l=length(a); c+=WARM*(1.-d)*(smoothstep(4.6,2.,length(a*vec2(1.25,1.)))*5.+exp(-l*.13)*.9+exp(-l*.035)*.16+.35*exp(-pow((px.y-503.)/9.,2.)-pow(a.x/26.,2.))); c=mix(c,vec3(.01),max(smoothstep(1.,-.5,length((a-vec2(-8.,-4.)))-3.6),smoothstep(1.,-.5,max(abs(a.x+8.)-3.-.16*(a.y+2.),max(-1.-a.y,a.y-34.))))*.86*(1.-d)); }
  return c; }
// Everything beyond the door.
vec3 beyond(vec2 px,vec2 bend){
  vec2 uv=clamp((px+bend)/PIC,.001,.999); vec3 c=mix(un(texture(uOut,uv).rgb,5.)*mix(1.5,1.,uMoon)*uMoon,un(texture(uDaw,uv).rgb,1.6),uDawn); vec2 w=world(px); c=sky(c,px+bend,texture(uOut,uv).g);
  vec3 fl=mix(vec3(.20,.28,.38)*uMoon,vec3(.9,.75,.7),uDawn)+WARM*uFire*smoothstep(0.,.8,uReach-2.9)*.22;
  vec3 mist=mix(vec3(.19,.24,.31)*uMoon,vec3(.85,.72,.66),uDawn); if(uAir.x>0.) c=mix(c,mist,uAir.x*(.62+.38*n2(px*vec2(.012,.02)+vec2(uT*.11,uT*.02))));
  fl=mix(fl,vec3(.012,.011,.013),uAir.w);
  if(uSnow>0.) c=mix(c,fl,min(min(snow(w,2,7),1.)*.52*uSnow,.9));
  vec4 v=who(px+bend*.35); c=mix(c,v.rgb,v.a);
  if(uAir.x>0.) c=mix(c,mist,uAir.x*.55*smoothstep(400.,560.,px.y+40.*n2(px*.02+uT*.15)));
  if(uSnow>0.){ float n=min(snow(w,0,2),1.); c=mix(c,fl*1.1,min(n*.45*uSnow,.7)); if(uAir.w>0.) c+=WARM*n*uAir.w*step(.90,h1(floor(px/26.)+floor(uT*.4)))*.8; }
  return c; }
// The same, through the glass: ice on its edges, the breath, the fire mirrored in it.
vec3 glass(vec2 px){
  vec2 g=world(px), uv; float edge; bool inP=px.x<770.;
  if(inP){ uv=(g-vec2(-.22,1.34))/1.40+.5; edge=-pane(g); } else { uv=(g-PW.xy)/1.40+.5; uv.x+=.31; edge=-max(rect(g-PW.xy,PW.zw),-bars(g)); }
  vec3 fr=vec3(texture(uFro,uv).r); fr.y=.5+(texture(uFro,uv-vec2(.006,0.)).r-texture(uFro,uv+vec2(.006,0.)).r)*.4; fr.z=.5+(texture(uFro,uv+vec2(0.,.006)).r-texture(uFro,uv-vec2(0.,.006)).r)*.4;
  // The middle of the pane, where a face is, never freezes over by itself.
  vec2 cc=inP?(px.x<625.||uWide>.5?(g-vec2(uWide>.5?-.0045:-.2185,1.40))/vec2(uWide>.5?.62:.37,.52):(g-vec2(.444,1.38))/vec2(.16,.52)):(g-PW.xy)/vec2(.42,.36);
  float far=length(cc), need=mix(far*far*.72-.30,far*far*.40+.60,uFrost)+.34*(n2(g*26.)-.5); need+=.30*exp(-edge*26.); if(!inP) need+=.14;
  vec2 m=(px-uBreath.xy)/uBreath.z; float br=uBreath.w*exp(-dot(m,m)*1.6)*(.75+.5*n2(g*14.)); 
  float ice=smoothstep(0.,.42,fr.x*.78+need-.78), veil=smoothstep(.2,1.1,need)*.78, fz=clamp(max(ice*(.45+.55*fr.x),veil*.72),0.,1.); fz=max(fz,br*.62); if(inP) fz=max(fz,uIce*(.93+.07*fr.x));
  vec2 bl=fr.yz-.5; vec3 bg=beyond(px,(bl*vec2(1.,-1.)*30.+(h3(gl_FragCoord.xy).xy-.5)*7.)*fz*fz);
  vec3 cold=mix(vec3(.135,.200,.290)*uMoon,vec3(.62,.47,.42),uDawn), fc=cold*(.22+1.25*fr.x)*(.55+.45*smoothstep(.6,2.1,g.y)); fc=mix(fc,cold*.75,clamp(br,0.,1.)*(1.-fr.x)*.8);
  vec3 p=vec3(g,0.), L=FIRE-p; float re=uFire*smoothstep(0.,.8,uReach-length(L)); fc+=WARM*re*(.10+.20*fr.x+.5*max(0.,dot(normalize(vec3(bl*2.4,1.)),normalize(L))))*.42/(.5+.16*dot(L,L));
  vec3 c=mix(bg,bg*.20+fc*.80,fz*.88);
  vec3 rd=normalize(vec3(g-CAM.xy,-CAM.z)), R=vec3(rd.xy,-rd.z); float F=.04+.5*pow(1.-abs(rd.z),5.), al=max(dot(normalize(L),R),0.); c+=WARM*re*(pow(al,90.)*2.2+pow(al,9.)*.10)*F*2.;
  return mix(c,fc*1.05,uIce*.92*(1.-.35*fr.x)); }
float mask(vec2 px){ float m=smoothstep(.06,.94,texture(uMap,px/PIC).r); return uWide>.5?max(m,smoothstep(1.,-1.,rect(px-vec2(575.,388.5),vec2(117.,137.5)))):m; }
vec3 flame(vec2 px){ // 64 moments of the film's flames; a low fire burns lower
  vec2 a=(px-vec2(20.,470.))/vec2(216.,276.); float tall=.30+.70*uFlame, base=.80; a.y=base+(a.y-base)/(a.y<base?tall:1.); a.x=.49+(a.x-.49)/mix(.72,1.,uFlame);
  if(a.x<.004||a.x>.996||a.y<.004||a.y>.996) return vec3(0.); vec2 c0=vec2(mod(uCell.x,8.),floor(uCell.x/8.)); float nx=mod(uCell.x+1.,64.); vec2 c1=vec2(mod(nx,8.),floor(nx/8.));
  return mix(un(texture(uFla,(c0+a)/8.).rgb,.45),un(texture(uFla,(c1+a)/8.).rgb,.45),uCell.y); }
void main(){
  vec2 f=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y), px=(f-uView.xy)/uView.z; vec3 c=vec3(0.);
  if(px.x>-1.&&px.y>-1.&&px.x<1081.&&px.y<841.){
    vec2 dp=px; float rime=0.;
    if(uOwn.z>0.){ float n=texture(uFro,px/vec2(290.)).r, d=rect(px-vec2(575.,400.),vec2(118.,150.)); d=min(d,rect(px-vec2(940.,315.),vec2(104.,106.))); rime=uOwn.z*smoothstep(.50,1.05,n*.72+.62*exp(-max(d,0.)/11.)-.0045*max(d,0.))*(.15+.75*n);} bool leaf=px.x>428.5&&px.x<723.&&px.y>216.&&px.y<674.; if(leaf) dp.x-=uJolt;
    if(uAjar>.001){ // the door swings on its left hinge, into the room
      vec2 w=world(px), d=w-CAM.xy; float sn=sin(uAjar), cs=cos(uAjar), t=(CAM.z*cs-(CAM.x+.695)*sn)/(d.x*sn+CAM.z*cs); vec2 q=CAM.xy+d*t; float u=(q.x+.695)*cs+CAM.z*(1.-t)*sn;
      c=leaf?beyond(px,vec2(0.)):room(px,1.);
      // the dark that gathers in the opening, and the light of the snow on the floor
      if(t>0.&&u>0.&&u<1.392&&q.y>0.&&q.y<2.155){ vec2 s=vec2(O.x+(u-.695)*M,O.y+(1.34-q.y)*M); float m=mask(s), h=smoothstep(560.,592.,s.x)*smoothstep(535.,560.,s.y); vec3 r=room(s,1.+.5*sn); if(h>0.) r=mix(r,room(s-vec2(118.,0.),1.+.5*sn),h); c=mix(r*(1.-.25*sn),glass(s)*.25+c*.75,m); }
      else if(!leaf&&px.y>670.){ float k=exp(-pow((px.x-575.-(px.y-670.)*.1)/(110.+(px.y-670.)*.7),2.)*2.)*exp(-(px.y-670.)*.012)*smoothstep(0.,1.,uAjar); c+=room(px,1.)*0.+mix(vec3(.10,.15,.22)*uMoon,vec3(.5,.36,.3),uDawn)*k*.35; }
      float fg=texture(uMap,px/PIC).b; if(fg>.01) c=mix(c,room(px,1.),fg);   // the table stands before all of it
    } else { float m=mask(dp); c=room(dp,1.)*mix(1.,uWide>.5?0.:.45*texture(uMap,dp/PIC).r,m); if(m>.01) c+=glass(px)*m; }   // what the room holds on a pane is only the air before it
    if(rime>0.) c=mix(c,vec3(.10,.15,.22)*(.35+.65*uMoon)+vec3(1.05,1.0,.95)*dot(c,vec3(.34))*1.5,rime*(uAjar>.001&&leaf?1.-min(uAjar*3.,1.):1.)*.72*(1.-mask(px)));
    if(uFlame>.01) c+=flame(px)*min(1.,uFlame*1.6)*.62;
  }
  vec2 v=f/uRes-.5; v.x*=uRes.x/uRes.y; if(uRes.x<uRes.y) v*=uRes.y/uRes.x; c*=uExp*mix(1.,.42,smoothstep(.12,1.05,dot(v,v))); c=tone(c*1.55); c=pow(c,vec3(1./2.2)); float l=dot(c,vec3(.3,.59,.11));
  c+=mix(vec3(.004,.010,.020),vec3(.014,.006,-.006),smoothstep(.05,.7,l))*(1.-l); c=mix(c,c*c*(3.-2.*c),.20); c=mix(vec3(l),c,1.04);
  c+=(h1(gl_FragCoord.xy+uGrain*311.)+h1(gl_FragCoord.xy*1.3+uGrain*97.)-1.)*.020*(1.-.6*l); o=vec4(c,1.);
}`;
  let gl, prog, loc = {}, tex = {}, cv;
  const images = {};
  const u = n => n in loc ? loc[n] : loc[n] = gl.getUniformLocation(prog, n);
  const make = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
  function build() {
    prog = gl.createProgram(); loc = {}; tex = {};
    const parts = [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].map(([kind, text]) => { const h = gl.createShader(kind); gl.shaderSource(h, text); gl.compileShader(h); gl.attachShader(prog, h); return h; });
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { if (!gl.isContextLost()) console.warn("stage", parts.map(h => gl.getShaderInfoLog(h)).join("")); return false; }
    gl.useProgram(prog); gl.bindVertexArray(gl.createVertexArray());
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    const names = { "night-cold": "uCold", "night-warm": "uWarm", fire: "uHot", ember: "uEmb", candle: "uCan", maps: "uMap", out: "uOut", dawn: "uDaw", flames: "uFla", frost: "uFro" };
    LAYERS.forEach((n, i) => {
      gl.activeTexture(gl.TEXTURE0 + i); tex[n] = make(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, images[n]); gl.uniform1i(u(names[n]), i);
      if (n === "frost") { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT); }
    });
    gl.activeTexture(gl.TEXTURE0 + LAYERS.length); tex.who = make(); gl.uniform1i(u("uWho"), LAYERS.length);
    gl.uniform1i(u("uPatA"), LAYERS.length + 1); gl.uniform1i(u("uPatB"), LAYERS.length + 2); held.A = held.B = null;
    return true;
  }
  const load = n => new Promise((yes, no) => { const i = images[n] = new Image(); i.onload = yes; i.onerror = no; i.src = `room/${n}.webp`; });
  (async () => {
    cv = document.createElement("canvas");
    try { gl = cv.getContext("webgl2", { alpha: false, antialias: false, depth: false, stencil: false }); } catch { }
    if (!gl || gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS) < 13) { S.flat = true; return; }
    cv.addEventListener("webglcontextlost", e => { e.preventDefault(); S.ready = false; S.flat = true; });
    cv.addEventListener("webglcontextrestored", () => { S.ready = build(); S.flat = !S.ready; });
    try { await Promise.all(LAYERS.map(load)); S.ready = build(); } catch { }
    S.flat = !S.ready;
  })();

  S.fire = () => images.flames;
  // What stands in the room on one night only: where it is in the picture, and its file room/night-<n>.webp, which is asked
  // for when that night comes. Two can be there at once, A on the shelf and B on the door.
  const SHELF = [30, 230, 400, 270], PLACE = { 2: SHELF, 3: SHELF, 4: SHELF, 5: SHELF, 7: SHELF, 8: [0, 90, 760, 680], 9: SHELF, 10: SHELF, 11: [0, 110, 440, 640], 12: [0, 190, 470, 310], 20: [450, 500, 160, 180] };
  const held = { A: null, B: null };
  function thing(slot, n) {
    const at = PLACE[n], name = `night-${n}`;
    if (!at) { gl.uniform4f(u("uAt" + slot), 0, 0, 0, 0); return; }
    if (!images[name]) load(name).catch(() => { });
    const i = images[name], here = i.complete && i.naturalWidth;
    if (here && held[slot] !== n) {
      gl.activeTexture(gl.TEXTURE0 + LAYERS.length + (slot === "A" ? 1 : 2)); tex[slot] ||= make(); gl.bindTexture(gl.TEXTURE_2D, tex[slot]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i); held[slot] = n;
    }
    gl.uniform4f(u("uAt" + slot), ...(here ? at : [0, 0, 0, 0]));
  }
  S.soon = n => { if (PLACE[n] && !images[`night-${n}`]) load(`night-${n}`).catch(() => { }); };
  // Draws the picture so that its place x, y falls on view.x + x * view.k of a canvas w x h, and returns that canvas.
  S.draw = (w, h, view, p, who, things = []) => {
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    gl.viewport(0, 0, w, h); thing("A", things[0]); thing("B", things[1]);
    for (const [k, v] of Object.entries(p)) Array.isArray(v) ? gl[`uniform${v.length}f`](u(k), ...v) : gl.uniform1f(u(k), v);
    gl.uniform2f(u("uRes"), w, h); gl.uniform4f(u("uView"), view.x, view.y, view.k, 0);
    gl.uniform1f(u("uHas"), who ? 1 : 0); gl.uniform4f(u("uFace"), S.WHO.x, S.WHO.y, S.WHO.w, S.WHO.h);
    if (who) { gl.activeTexture(gl.TEXTURE0 + LAYERS.length); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, who); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return cv;
  };
  return S;
})();
