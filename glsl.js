export const NOISE=/*glsl*/`
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.1;a*=.5;}return s;}
`;
export const SKY=/*glsl*/`
uniform vec3 uSun;
vec3 sky(vec3 d,float drift,float sharp){
  float h=max(d.y,0.),mu=max(dot(d,uSun),0.);
  float az=max(dot(normalize(d.xz+1e-5),normalize(uSun.xz)),-1.)*.5+.5;
  vec3 c=mix(vec3(1.02,.108,.026),vec3(.60,.040,.030),smoothstep(0.,.13,h));
  c=mix(c,vec3(.215,.022,.04),smoothstep(.07,.34,h));
  c=mix(c,vec3(.075,.018,.042),smoothstep(.28,.85,h));
  c*=mix(.42,1.12,az*az);
  c+=vec3(1.4,.15,.025)*pow(mu,26.)*.34+vec3(2.2,.55,.12)*pow(mu,300.)*.6;
  // two decks of cloud, lit from underneath by the low sun
  vec2 q=d.xz/(h+.10);
  float n=fbm(q*vec2(.42,1.15)+vec2(drift,3.)),n2=fbm(q*vec2(.9,3.4)+vec2(drift*1.7,11.)+n*1.3);
  float m=smoothstep(.46,.80,n*.72+n2*.36)*smoothstep(.015,.09,h);
  float edge=smoothstep(.40,.60,n*.72+n2*.36)-smoothstep(.56,.86,n*.72+n2*.36);
  vec3 lit=mix(vec3(1.25,.12,.045),vec3(.42,.035,.05),smoothstep(.05,.5,h))*mix(.35,1.35,az);
  c=mix(c,vec3(.085,.014,.026)+lit*.17,m*.86);
  c+=lit*edge*.72*smoothstep(.01,.07,h)*(.35+pow(mu,3.));
  // thin bars across the sun
  float bar=smoothstep(.58,.72,fbm(vec2(atan(d.x,-d.z)*5.,d.y*85.)))*smoothstep(.16,.03,h)*smoothstep(.0,.02,h);
  c=mix(c,c*vec3(.42,.26,.34),bar*.7);
  float disc=smoothstep(cos(.0262),cos(.0240),dot(d,uSun))*sharp;
  c+=vec3(11.,2.5,.45)*disc*(1.-bar*.6);
  // headlands
  float a=atan(d.x,-d.z);
  float r1=.052*smoothstep(-.22,-.75,a)*(0.6+.7*vn(vec2(a*7.,1.))+.10*vn(vec2(a*40.,2.)));
  float r2=.030*smoothstep(.30,.95,a)*(.55+.8*vn(vec2(a*6.,5.))+.12*vn(vec2(a*46.,3.)));
  float land=smoothstep(.0014,-.0014,d.y-max(r1,r2));
  c=mix(c,vec3(.17,.024,.026)+vec3(.35,.06,.02)*pow(mu,10.),land);
  return d.y<0.?mix(c,vec3(.11,.03,.028),smoothstep(0.,-.16,d.y)):c;
}`;
export const FULL=/*glsl*/`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
export const LAYERS=NOISE+/*glsl*/`
varying vec2 vUv;uniform sampler2D uInk;uniform vec2 uOrg,uSize;
// sand relief in metres
float sand(vec2 w){
  vec2 uv=(w-uOrg)/uSize;vec4 k=texture2D(uInk,uv);
  float dry=smoothstep(-2.5,-1.2,w.y+vn(w*.6)*.6);
  float g=k.r+(vn(w*17.)-.5)*.055*step(.02,k.r);
  float groove=smoothstep(.40,.90,g),ridge=smoothstep(.05,.36,g)*(1.-smoothstep(.36,.62,g));
  float foot=smoothstep(.35,.85,k.g),fr=smoothstep(.05,.3,k.g)*(1.-smoothstep(.3,.55,k.g));
  float quiet=1.-smoothstep(.0,.4,k.r);
  float h=(vn(w*.55)-.5)*.085+(vn(w*1.9+3.)-.5)*.034*dry;
  float lumps=(vn(w*5.2+9.)-.5)*.026+(vn(w*11.+1.)-.5)*.014;
  float rq=(w.y+w.x*.22+fbm(w*.8)*1.5)*44.;float rip=(sin(rq+.55*sin(rq))*.0062+sin(rq*2.3+vn(w*3.)*4.)*.0010)*smoothstep(.30,.58,vn(w*.4+20.));
  h+=(lumps*mix(.35,1.,smoothstep(.35,.7,vn(w*.7+5.)))+rip)*dry*mix(.4,1.,quiet);
  h+=((vn(w*31.)-.5)*.0052+(vn(w*70.)-.5)*.0024)*mix(.12,1.,dry);
  h+=-groove*.105+ridge*(.036+.030*(vn(w*13.+4.)-.4));
  h+=(-foot*.026+fr*.009)*mix(.6,1.,dry);
  return h;
}`;
export const WAVE=NOISE+/*glsl*/`
uniform float uT;
float phase(vec2 p){return p.y*1.02-uT*.78+vn(vec2(p.x*.11,2.))*3.4+vn(vec2(p.x*.4,8.))*.7;}
float crest(float ph){float s=sin(ph+.75*cos(ph));return pow(.5+.5*s,3.2);}
float env(float z){float a=(z+6.6)/3.4;return .30*exp(-a*a)+.035*smoothstep(-60.,-9.,z);}
float front(float x){return -2.35+.62*sin(uT*.78-2.2-vn(vec2(x*.11,2.))*3.4)+(vn(vec2(x*.55,uT*.05))-.5)*.75+(vn(vec2(x*2.1,4.))-.5)*.2;}
float bed(float z){return (z+3.)*.045;}
float wave(vec2 p){
  float h=env(p.y)*crest(phase(p));
  h+=.055*sin(p.y*.33-uT*.62+p.x*.05)+.030*sin(p.y*.71-uT*.95-p.x*.19)+.020*sin(p.x*.53+p.y*.44-uT*1.15)+.012*sin(p.x*1.3-p.y*1.1+uT*1.7);
  float s=smoothstep(-5.2,-3.3,p.y);
  float film=bed(p.y)+.012+.035*clamp(front(p.x)-p.y,0.,1.5);
  return mix(h,film,s);
}`;
