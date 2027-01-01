#version 300 es
// Από το ύψος: κλίση (xy), τραχύτητα (z), βαθουλώματα (w).
precision highp float; precision highp sampler2DArray;
uniform sampler2DArray uA; uniform float uSize, uLayerF, uDepth; out vec4 o;
float H(vec2 u,float l){ return textureLod(uA,vec3(u,uLayerF),l).a; }
void main(){
  vec2 u=gl_FragCoord.xy/uSize; float e=1./uSize, k=uDepth/(3.*2.*e);
  vec2 g=vec2(H(u+vec2(e,0),0.)-H(u-vec2(e,0),0.),H(u+vec2(0,e),0.)-H(u-vec2(0,e),0.))*k;
  vec2 g2=vec2(H(u+vec2(e,0)*4.,2.)-H(u-vec2(e,0)*4.,2.),H(u+vec2(0,e)*4.,2.)-H(u-vec2(0,e)*4.,2.))*k*.25;
  g=mix(g,g2,.35);
  float h=H(u,0.), c=h-H(u,4.), c2=h-H(u,6.);
  vec3 a=texture(uA,vec3(u,uLayerF)).rgb; float lum=dot(a,vec3(.3,.6,.1));
  o=vec4(clamp(g*.25+.5,0.,1.),clamp(.62+.5*(.5-h)+.5*(lum-.25),.05,1.),clamp(.72+1.1*c+1.0*c2,0.,1.));
}
