// The coats of those who stand in the open door: one for the men, one for the women. Each in two lights, the blue of the
// night and the fire, so the game can mix them. node coat.js out-dir [spp] ; then pack with: python3 pack.py out-dir
// Units: the width of a portrait. The chin is at 0, the ground at -1.62.
const { chromium } = require("playwright"), fs = require("fs");
const [out, spp = "16"] = process.argv.slice(2);
const FS = `#version 300 es
precision highp float; out vec4 O; uniform vec2 R, J; uniform int who, lamp;
float h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n3(p);p=p*2.03+7.1;a*=.5;}return s;}
float sm(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float cap(vec3 p,vec3 a,vec3 b,float r,float q){vec3 o=p-a,d=b-a;float h=clamp(dot(o,d)/dot(d,d),0.,1.);return length(o-d*h)-mix(r,q,h);}
float ell(vec3 p,vec3 r){float k=length(p/r);return (k-1.)*min(r.x,min(r.y,r.z));}
// material: 1 cloth, 2 hands, 3 boots, 4 shawl
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
vec2 map(vec3 p){
  float s=p.x<0.?-1.:1.; vec3 q=vec3(abs(p.x),p.yz);
  float y=p.y, down=clamp(-y/1.4,0.,1.), ang=atan(p.x,p.z);
  float wob=n3(vec3(p.x*3.,y*1.3,p.z*3.+float(who)*9.));
  vec2 m;
  if(who==0){
    float w=mix(.215,.20,smoothstep(.1,.55,-y))+.075*smoothstep(.6,1.35,-y), d=w*.66;
    float fold=(sin(ang*8.+wob*6.+1.)*.6+sin(ang*19.+wob*9.)*.3)*.024*smoothstep(.45,1.2,-y);
    vec2 e=vec2(p.x/w,p.z/d); float k=(length(e)-1.)*d-fold;
    float body=max(k,max(y+.1,-1.34-y+.014*sin(ang*6.+2.)))-.012;
    body=sm(body,cap(q,vec3(.0,-.06,0),vec3(.175,-.14,0),.10,.088),.09);
    float pull=(n3(vec3(p.x*9.+y*7.,y*15.-p.x*9.,p.z*9.))-.5)*.030+(abs(n3(vec3(p.x*7.-y*4.,y*9.+p.x*6.,p.z*7.)+4.)-.5)-.2)*.022;              // creases
    float arm=sm(cap(q,vec3(.215,-.17,0),vec3(.275,-.53,-.01),.075,.066),cap(q,vec3(.275,-.53,-.01),vec3(.262,-.86,.07),.066,.058),.03);
    arm+=sin(-y*46.+p.x*14.+wob*9.)*.004*smoothstep(.34,.5,-y)*smoothstep(.72,.56,-y)+sin(-y*70.+wob*8.)*.003*smoothstep(.76,.82,-y);
    float cloth=sm(body,arm,.022)+pull*.6;
    cloth=max(cloth,-(length(vec2(abs(p.x-.012-.01*sin(y*9.)),p.z-d-.01))-.006));
    float lap=max(abs(p.x-.05)-.055,abs(y+.72)-.66); 
    m=vec2(cloth*.72,1.);
    // pocket flaps and buttons
    float pz=p.z-sqrt(max(0.,1.-e.x*e.x))*d;
    float flap=max(max(abs(q.x-.115)-.05,abs(y+.80)-.017),abs(pz)-.016)-.004; m=U(m,vec2(flap*.7,1.));
    for(int i=0;i<4;i++){vec3 b=p-vec3(.045,-.32-float(i)*.17,d*.99);m=U(m,vec2(ell(b,vec3(.014,.014,.01)),5.));}
    m=U(m,vec2(sm(ell(q-vec3(.262,-.925,.085),vec3(.043,.062,.043)),ell(q-vec3(.235,-.915,.115),vec3(.017,.042,.02)),.02),2.));
    float boot=sm(cap(q,vec3(.095,-1.2,0),vec3(.098,-1.54,0),.066,.06),ell(q-vec3(.112,-1.575,.06),vec3(.062,.045,.12)),.05);
    boot=max(boot,-1.615-y)+sin(-y*60.+wob*6.)*.0025; m=U(m,vec2(boot,3.));
  } else {
    float w=mix(.19,.165,smoothstep(.15,.55,-y))+.155*pow(smoothstep(.5,1.5,-y),.8), d=w*.72;
    float fold=(sin(ang*11.+wob*4.)*.5+sin(ang*23.+wob*6.)*.3)*.02*smoothstep(.55,1.3,-y);
    vec2 e=vec2(p.x/w,p.z/d); float k=(length(e)-1.)*d-fold;
    float body=max(k,max(y+.1,-1.54-y+.012*sin(ang*7.)))-.012;
    body=sm(body,cap(q,vec3(.0,-.06,0),vec3(.155,-.14,0),.09,.08),.09);
    float arm=sm(cap(q,vec3(.19,-.17,0),vec3(.235,-.50,.05),.072,.066),cap(q,vec3(.235,-.50,.05),vec3(.07,-.60,.21),.062,.05),.03);
    arm+=sin(-y*40.+p.x*20.+wob*8.)*.004;
    m=vec2(sm(body,arm,.02)*.7+(n3(p*vec3(8,14,8))-.5)*.006,1.);
    // the shawl, crossed on the chest and down to a point
    float edge=.62-abs(p.x)*1.25+.02*sin(p.x*60.);
    float sh=sm(cap(q,vec3(0,-.05,0),vec3(.18,-.17,0),.115,.105),cap(q,vec3(.18,-.17,0),vec3(.235,-.44,.03),.105,.09),.06);
    vec2 e2=vec2(p.x/.235,p.z/.165); sh=sm(sh,max((length(e2)-1.)*.165,max(y+.1,-.5-y)),.05);
    float dr=sin((p.y*1.2+abs(p.x)*.8)*38.+wob*6.)*.006;
    sh=max(sh+dr,-edge*.0-.52-y+.25*abs(abs(p.x)-.12)-.0);
    m=U(m,vec2(sh*.7,4.));
    float fr=max(sh-.004,max(-.56-y+.25*abs(abs(p.x)-.12),0.)); 
    m=U(m,vec2(sm(ell(q-vec3(.03,-.615,.235),vec3(.05,.034,.034)),ell(p-vec3(.0,-.605,.262),vec3(.045,.028,.02)),.02),2.));
    m=U(m,vec2(max(ell(q-vec3(.09,-1.585,.11),vec3(.055,.04,.1)),-1.615-y),3.));
  }
  return m;
}
vec3 nor(vec3 p){vec2 e=vec2(.0012,0);return normalize(vec3(map(p+e.xyy).x-map(p-e.xyy).x,map(p+e.yxy).x-map(p-e.yxy).x,map(p+e.yyx).x-map(p-e.yyx).x));}
float sha(vec3 p,vec3 l,float k){float r=1.,t=.015;for(int i=0;i<40;i++){float d=map(p+l*t).x;r=min(r,k*d/t);t+=clamp(d,.008,.06);if(r<.005||t>1.2)break;}return clamp(r,0.,1.);}
float ao(vec3 p,vec3 n){float a=0.,s=1.;for(int i=1;i<6;i++){float h=.022*float(i);a+=(h-map(p+n*h).x)*s;s*=.75;}return clamp(1.-4.*a,0.,1.);}
vec3 tone(vec3 x){return pow(clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.),vec3(1./2.2));}
void main(){
  vec2 u=(gl_FragCoord.xy+J)/R; vec3 o=vec3((u.x-.5)*.84,u.y*1.68-1.65,2.), d=vec3(0,0,-1); float t=0.; bool hit=false; vec2 m;
  for(int i=0;i<140;i++){m=map(o+d*t);if(m.x<.0006){hit=true;break;}t+=m.x*.8;if(t>3.2)break;}
  if(!hit){O=vec4(0);return;}
  vec3 p=o+d*t,n=nor(p); float y=m.y;
  // the weave and the wear
  float we=fb(p*vec3(160.,60.,160.)),wr=fb(p*9.); vec3 g=vec3(fb(p*70.+3.),fb(p*70.+19.),fb(p*70.+41.))-.47; if(y<5.)n=normalize(n+g*(y==2.?.1:.42));
  vec3 al=who==0?mix(vec3(.034,.031,.028),vec3(.082,.072,.060),wr):mix(vec3(.022,.021,.024),vec3(.058,.052,.055),wr);
  if(y==4.)al=mix(vec3(.030,.027,.030),vec3(.080,.070,.070),wr);
  if(y==2.)al=who==0?vec3(.11,.07,.045)*(.6+.8*wr):vec3(.34,.20,.14);
  if(y==3.)al=vec3(.032,.022,.016)*(.5+wr);
  if(y==5.)al=vec3(.10,.07,.04);
  al*=.65+.7*we;
  float snow=smoothstep(.69,.86,fb(p*42.)+.24*max(n.y,-.2)+.13*smoothstep(-1.2,-1.62,p.y))*(.3+.7*fb(p*120.));
  al=mix(al,vec3(.42,.45,.5),snow);
  float a=ao(p,n), rim=pow(1.-max(n.z,0.),2.6); vec3 c;
  if(lamp==0){ // the night behind and around them
    vec3 L=normalize(vec3(.75,.55,-.35));
    c=al*(vec3(.18,.28,.44)*(.32+.5*n.y+.2)*a+vec3(.5,.72,1.)*1.5*max(dot(n,L),0.)*sha(p+n*.004,L,14.));
    c+=rim*vec3(.10,.16,.24)*(.35+.65*smoothstep(-.3,.6,n.x))*a;
  } else {    // the fire, low on their left, and the room it fills
    vec3 L=normalize(vec3(-1.5,-.55,1.5)-p*.6); float l=max(dot(n,L)*.85+.15,0.);
    c=al*(vec3(1.,.44,.13)*2.7*l*l*sha(p+n*.004,L,9.)+vec3(1.,.5,.22)*.3*(.5+.5*n.z)*a);
    c+=al*vec3(1.,.45,.15)*1.6*rim*max(-n.x,0.)*a;
  }
  O=vec4(tone(c*1.15),1.);
}`;
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ["--ignore-gpu-blocklist", "--enable-unsafe-swiftshader"] }), p = await b.newPage();
  p.on("console", m => console.log(m.text().slice(0, 600)));
  for (const [who, name] of [[0, "coat"], [1, "shawl"]]) for (const [lamp, light] of [[0, "cold"], [1, "warm"]]) {
    const url = await p.evaluate(([FS, who, lamp, spp]) => {
      const W = 360, H = 720, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
      const g = cv.getContext("webgl2", { preserveDrawingBuffer: true, premultipliedAlpha: false }), P = g.createProgram();
      for (const [k, s] of [[g.VERTEX_SHADER, "#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID%2,gl_VertexID/2)*4.-1.;gl_Position=vec4(p,0,1);}"], [g.FRAGMENT_SHADER, FS]]) { const o = g.createShader(k); g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) console.log(g.getShaderInfoLog(o)); g.attachShader(P, o); }
      g.linkProgram(P); g.useProgram(P); g.viewport(0, 0, W, H);
      const sum = new Float32Array(W * H * 4), px = new Uint8Array(W * H * 4), side = Math.ceil(Math.sqrt(spp)), N = side * side;
      g.uniform2f(g.getUniformLocation(P, "R"), W, H); g.uniform1i(g.getUniformLocation(P, "who"), who); g.uniform1i(g.getUniformLocation(P, "lamp"), lamp);
      for (let i = 0; i < N; i++) { g.uniform2f(g.getUniformLocation(P, "J"), (i % side + .5) / side - .5, (Math.floor(i / side) + .5) / side - .5); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); g.readPixels(0, 0, W, H, g.RGBA, g.UNSIGNED_BYTE, px); for (let k = 0; k < px.length; k++) sum[k] += px[k]; }
      const o = document.createElement("canvas"); o.width = W; o.height = H; const c = o.getContext("2d"), im = c.createImageData(W, H);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const s = ((H - 1 - y) * W + x) * 4, d = (y * W + x) * 4, a = sum[s + 3]; if (a) for (let k = 0; k < 3; k++) im.data[d + k] = sum[s + k] / a * 255; im.data[d + 3] = a / N; }
      c.putImageData(im, 0, 0); return o.toDataURL();
    }, [FS, who, lamp, +spp]);
    fs.writeFileSync(`${out}/${name}-${light}.png`, Buffer.from(url.split(",")[1], "base64"));
  }
  await b.close();
})();
