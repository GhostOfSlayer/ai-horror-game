M matProp(float id, vec3 p, vec3 h, inout vec3 n){
  M m; m.a=vec3(.3); m.r=.8; m.spec=.04; m.e=vec3(0); m.cav=1.; m.sss=0.;
  if(id<50.5){ m.a=vec3(.016,.014,.013); m.r=.17+.10*fb(h*30.); m.spec=.055; m.a=mix(m.a,vec3(.16,.14,.12),smoothstep(.5,.95,n.y)*smoothstep(.42,.62,fb(h*22.))*.45); }
  else if(id<51.5){ m.a=vec3(.50,.43,.31)*(.75+.4*n3(h*70.)); m.r=.35; }
  else if(id<52.5){ vec3 v=shelf(h,2.00,-.04); vec3 e=v-vec3(0,.178,0); e.yz*=rot(-.16); vec2 q=e.xy/vec2(.122,.142); if(max(abs(q.x),abs(q.y))>.985||e.z<-.008){ m.a=vec3(.19,.095,.045)*(.6+.7*n3(vec3(h.xy*vec2(90.,14.),h.z*90.))); m.r=.42; if(max(abs(q.x),abs(q.y))<1.09){ m.a=vec3(.55,.36,.14); m.r=.35; m.spec=.5; } }
    else { // παλιά φωτογραφία: όλο το χωριό, και ένας που έσβησε
      vec3 pa=vec3(.66,.52,.33); float g=.55+.5*fb(vec3(q*3.,1.)); float fig=0., hd=0.; for(int i=0;i<7;i++){ bool ba=i<4; float f=float(i); vec2 c=ba?vec2(-.66+.44*f,.16+.05*sin(f*3.)):vec2(-.46+.46*(f-4.),-.30+.04*sin(f*2.)); float w=ba?.17:.19; vec2 k=q-c; float b=min(length((k-vec2(0,-.04))*vec2(1.,.8))-.095,max((length((k-vec2(0,-.66))/vec2(w,.50))-1.)*.2,-k.y-1.2)); float he=length((k-vec2(0.,-.035))*vec2(1.15,.85))-.060; float in_=smoothstep(.02,-.01,b); if(i==2){ g=mix(g,1.25,smoothstep(.07,-.06,b)*.85); continue; } fig=max(fig*(1.-in_),in_*(.78+.2*sin(f*7.))); hd=max(hd*(1.-in_),smoothstep(.012,-.01,he)); }
      m.a=pa*g*mix(1.,.16,fig); m.a=mix(m.a,pa*.85,hd*.9); m.a*=.9+.2*n3(vec3(q*60.,3.)); m.a*=mix(.45,1.,smoothstep(1.0,.72,max(abs(q.x),abs(q.y))+.1*fb(vec3(q*6.,4.)))); m.r=.16; m.spec=.05; } }
  else if(id<53.5){ m.a=vec3(.6,.4,.2); m.r=.3; m.e=GOLD*vec3(1.,.9,.7)*uCandle*3.2; }
  else if(id<54.5){ vec3 v=shelf(h,2.,0.); float u=v.x/.27, y=v.y-.052-.045*u*u; float pl=.85+.15*smoothstep(.0,.15,abs(fract(y*58.)-.5)); m.a=y<.030?vec3(.33,.030,.022):y<.040?vec3(.72,.62,.44):y<.083?vec3(.045,.10,.20):vec3(.66,.56,.40); m.a*=pl*(.7+.5*n3(h*50.)); m.r=.45; }
  else if(id<55.5){ m.a=vec3(.70,.60,.45)*(.75+.35*n3(h*vec3(90.,90.,90.))); m.r=.9; m.sss=.7; }
  else if(id<56.5){ vec3 v=shelf(h,2.00,-.01); v.xz*=rot(-.12); vec2 q=v.xy-vec2(0,.235); float l=length(q), a=atan(q.x,q.y); m.a=vec3(.62,.54,.40)*(.72+.4*fb(h*30.)); float tk=abs(fract(a/6.2832*12.+.5)-.5)/12.*6.2832*l; float ink=smoothstep(.0028,.0014,tk)*step(.052,l)*step(l,.071); ink=max(ink,smoothstep(.0016,.0006,abs(l-.074))); vec2 b1=vec2(sin(-.52),cos(-.52)), b2=vec2(sin(-.06),cos(-.06)); ink=max(ink,smoothstep(.0026,.0012,length(q-b1*clamp(dot(q,b1),-.01,.058)))); ink=max(ink,smoothstep(.0036,.0020,length(q-b2*clamp(dot(q,b2),-.01,.036)))); ink=max(ink,smoothstep(.006,.004,l)); m.a=mix(m.a,vec3(.02,.016,.014),ink); m.r=.25; m.spec=.05; }
  else if(id<57.5){ m.a=mix(vec3(.58,.56,.50),vec3(.07,.10,.19),smoothstep(.155,.160,h.y-1.437))*(.8+.3*n3(h*40.)); float ch=smoothstep(.70,.74,fb(h*19.)+.05); m.a=mix(m.a,vec3(.03,.025,.025),ch); m.r=.2; m.spec=.05; }
  else if(id<59.5){ m.a=vec3(.75,.68,.55); m.r=.3; float y=p.y-LAMP.y; m.e=vec3(1.,.62,.27)*uCandle*(.55+.9*smoothstep(.15,.0,y))*(.8+.2*max(-n.y,0.)); m.sss=.9; }
  else if(id<60.5){ m.a=vec3(.05,.045,.04); m.r=.06; m.spec=.10; if(uProp==8) m.e=vec3(1.,.66,.30)*uCandle*2.2; }
  else if(id<61.5){ m.a=vec3(.74,.70,.62)*(.85+.2*n3(h*80.)); m.r=1.; m.sss=.4; }
  else if(id<62.5){ float g=n3(vec3(h.x*50.,h.y*9.+h.z*3.,h.z*50.)); m.a=mix(vec3(.10,.040,.020),vec3(.25,.115,.050),g); m.r=.28; m.spec=.05; }
  else if(id<63.5){ float g=n3(h*40.); m.a=mix(vec3(.50,.012,.022),vec3(.26,.004,.014),g); m.r=.62; m.sss=.55; }
  else if(id<64.5){ m.a=mix(vec3(.045,.085,.028),vec3(.095,.14,.045),n3(h*50.)); m.r=.55; m.sss=.35; }
  else { m.a=vec3(.62,.58,.52)*(.8+.3*fb(h*26.)); m.r=.24; m.spec=.6; }
  return m; }
