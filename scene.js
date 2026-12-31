import * as T from 'three';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {NOISE,SKY,FULL,LAYERS,WAVE} from './glsl.js';
import {tick,orb} from './page.js';
const pour={set(v){const b=document.getElementById('bar');if(b)b.style.transform=`scaleX(${Math.min(1,v)})`},done(){pour.set(1);const l=document.getElementById('load');if(l){l.classList.add('off');setTimeout(()=>l.remove(),900)}}};
import {creases,finer,fitSunbather,beachPillow,restHand,layHair,looseHair,skin,hair} from './people.js';
import {buildRadio,radioSound} from './radio.js';
import {fonts,pageOne,pageTwo} from './dossier.js';

// ---- camera path: the textbook orb. theta falls from the z axis (up), phi turns from x toward y ----
const FROM={theta:38,phi:63,r:20.5,fov:39,look:[-.4,.1,1.3]};     // P, high on the sphere
const TO  ={theta:82.4,phi:87,r:15.6,fov:51,look:[.25,.94,-2.6]};    // almost on the y axis, looking out to sea
if(innerWidth/innerHeight<.85)Object.assign(TO,{theta:75,r:14.5,fov:50,look:[.25,1.9,-2.6]});   // phones stop higher so the message stays readable
const BLOOD={cover:3.0,drain:2.2};                               // screens of scroll for the blood to run down, and to drain away
const SAND_TEXT=['FORWARD','DEPLOYED','DEVELOPER'];

const $=i=>document.getElementById(i),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const narrow=innerWidth/innerHeight<.85;
const V=(x,y,z)=>new T.Vector3(x,y,z),lerp=(a,b,k)=>a+(b-a)*k,sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
const rnd=(s=>()=>(s=(s*16807)%2147483647)/2147483647)(77);

async function assets(){
  const r=await fetch('assets.json'),total=4969944,rd=r.body.getReader(),parts=[];let got=0;
  for(;;){const{done,value}=await rd.read();if(done)break;parts.push(value);got+=value.length;pour.set(Math.min(1,got/total))}
  return JSON.parse(await new Blob(parts).text());
}

async function main(){
let R;try{R=new T.WebGLRenderer({canvas:$('gl'),antialias:false,powerPreference:'high-performance'})}catch(e){$('fail').style.display='block';$('load').remove();return}
const A=await assets();
R.toneMapping=T.NoToneMapping;R.outputColorSpace=T.LinearSRGBColorSpace;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
const small=Math.min(innerWidth,innerHeight)<600||R.capabilities.maxTextureSize<8192;
const S=new T.Scene(),cam=new T.PerspectiveCamera(38,1,.06,3000);
const sunSee=V(.13,.062,-1).normalize(),sunLight=V(.13,.175,-1).normalize();
const quad=new T.Mesh(new T.PlaneGeometry(2,2)),qs=new T.Scene(),qc=new T.Camera();quad.frustumCulled=false;qs.add(quad);
const pass=(mat,rt)=>{quad.material=mat;R.setRenderTarget(rt);R.render(qs,qc);R.setRenderTarget(null)};
const shader=(fragmentShader,uniforms={},o={})=>new T.ShaderMaterial({vertexShader:FULL,fragmentShader,uniforms,depthTest:false,depthWrite:false,...o});
const uT={value:0};
const HF={type:T.HalfFloatType,depthBuffer:false};

// ---------- sky, and the light it throws on everything ----------
const sunU={value:sunSee};
const envRT=new T.WebGLRenderTarget(1024,512,{...HF,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,wrapS:T.RepeatWrapping});
envRT.texture.mapping=T.EquirectangularReflectionMapping;
pass(shader(NOISE+SKY+`varying vec2 vUv;void main(){float a=(vUv.x-.5)*6.2831853,e=(vUv.y-.5)*3.1415927;vec3 d=vec3(cos(a)*cos(e),sin(e),sin(a)*cos(e));gl_FragColor=vec4(sky(d,0.,.0),1.);}`,{uSun:sunU}),envRT);
const pm=new T.PMREMGenerator(R);S.environment=pm.fromEquirectangular(envRT.texture).texture;S.environmentIntensity=1.55;
const skyMat=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{uSun:sunU,uT:{value:0}},vertexShader:`varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`,fragmentShader:NOISE+SKY+`varying vec3 d;uniform float uT;void main(){gl_FragColor=vec4(sky(normalize(d),uT*.004,1.),1.);}`});
const dome=new T.Mesh(new T.SphereGeometry(100,48,32),skyMat);dome.frustumCulled=false;dome.renderOrder=-1;S.add(dome);
const sun=new T.DirectionalLight(new T.Color(1,.30,.115),7.4);sun.position.copy(sunLight).multiplyScalar(40);sun.castShadow=true;
sun.shadow.mapSize.set(small?2048:4096,small?2048:4096);Object.assign(sun.shadow.camera,{left:-15,right:15,top:9,bottom:-5,near:5,far:75});sun.shadow.bias=-.0006;sun.shadow.normalBias=.012;sun.shadow.radius=3;S.add(sun);
const fill=new T.HemisphereLight(new T.Color(.50,.30,.34),new T.Color(.30,.12,.09),.85);S.add(fill);

// ---------- things on land share one gently sloping group ----------
const land=new T.Group();land.rotation.x=-Math.atan(.045);land.position.set(0,.135,0);S.add(land);
const spotA=narrow?{x:1.44,z:8.96,r:1.62}:{x:-.43,z:9.03,r:1.66};
const spotB=narrow?{x:-1.38,z:10.27,r:-.94}:{x:2.22,z:8.62,r:-.95};

// ---------- sand: message and footprints are drawn as strokes, then baked to relief + light ----------
const ORG=[-15,-8],SIZE=[30,20];
const ink=document.createElement('canvas');ink.width=3072;ink.height=2048;
{ const g=ink.getContext('2d'),k=ink.width/SIZE[0];
  g.fillStyle='#000';g.fillRect(0,0,ink.width,ink.height);g.lineCap=g.lineJoin='round';g.globalCompositeOperation='lighten';
  g.setTransform(k,0,0,k,-ORG[0]*k,-ORG[1]*k);
  // single-stroke alphabet, the way a finger or a heel would draw it; box is 1 wide, 1 tall
  const O=(x,y,rx,ry)=>Array.from({length:23},(_,i)=>{const a=-1.9+i/21*6.35;return[x+Math.cos(a)*rx,y+Math.sin(a)*ry]});
  const bow=(y0,y1,w)=>Array.from({length:11},(_,i)=>{const a=-Math.PI/2+i/10*Math.PI;return[.08+Math.max(0,Math.cos(a))**.8*w,(y0+y1)/2+Math.sin(a)*(y1-y0)/2]});
  const L={F:[[[.08,1],[.08,0],[.8,0]],[[.08,.48],[.66,.46]]],O:[O(.5,.5,.44,.5)],R:[[[.08,1],[.08,0]],bow(0,.52,.7),[[.3,.52],[.84,1]]],W:[[[0,0],[.27,1],[.5,.3],[.74,1],[1,0]]],A:[[[.02,1],[.48,0],[.94,1]],[[.2,.66],[.77,.64]]],D:[[[.08,1],[.08,0]],bow(0,1,.8)],E:[[[.82,0],[.08,0],[.08,1],[.84,1]],[[.08,.49],[.68,.47]]],P:[[[.08,1],[.08,0]],bow(0,.55,.72)],L:[[[.08,0],[.08,1],[.8,1]]],Y:[[[.03,0],[.48,.5],[.95,0]],[[.48,.5],[.47,1]]],V:[[[.02,0],[.48,1],[.95,0]]]};
  const strokes=[];
  SAND_TEXT.forEach((w,row)=>{const cw=.86,gap=.27,adv=[...w].map(c=>c=='W'?1.2:cw),tot=adv.reduce((a,b)=>a+b+gap,-gap);let x=-tot/2;
    [...w].forEach((c,i)=>{const s=adv[i],rot=(rnd()-.5)*.09,y=-.55+row*1.95+(rnd()-.5)*.10,ch=1.42*(1+(rnd()-.5)*.06);
      for(const st of L[c]||[])strokes.push(st.map(([u,v])=>{const a=(u-.5)*s,b=(v-.5)*ch;return[x+s/2+a*Math.cos(rot)-b*Math.sin(rot)+(rnd()-.5)*.018,y+ch/2+a*Math.sin(rot)+b*Math.cos(rot)+(rnd()-.5)*.018]}));
      x+=s+gap})});
  const N=30;for(let i=0;i<N;i++){const q=(i+1)/N,v=Math.round(q*255);g.strokeStyle=`rgb(${v},0,0)`;g.lineWidth=.62*(1-q)+.012;for(const s of strokes){g.beginPath();s.forEach(([x,y],j)=>j?g.lineTo(x,y):g.moveTo(x,y));g.stroke()}}
  // footprints
  const foot=(x,y,a,side)=>{const c=Math.cos(a),s=Math.sin(a),P=(u,v)=>[x+u*c-v*s,y+u*s+v*c];
    for(let i=0;i<10;i++){const q=(i+1)/10;g.strokeStyle=g.fillStyle=`rgb(0,${Math.round(q*255)},0)`;const w=1-q;
      const seg=(p,r,b)=>{g.lineWidth=(b+w*.07)*2;g.beginPath();g.moveTo(...P(...p));g.lineTo(...P(...r));g.stroke()};
      seg([0,.07],[side*.012,.075],.022);seg([side*.012,.05],[side*.01,-.03],.012);seg([-.015,-.06],[.018,-.055],.030);
      for(let t=0;t<5;t++)seg([(t-2)*.018,-.115+Math.abs(t-2+side)*.006],[(t-2)*.018,-.116+Math.abs(t-2+side)*.006],.006)}};
  const trail=(x0,y0,x1,y1,b)=>{const n=Math.floor(Math.hypot(x1-x0,y1-y0)/.36);for(let i=0;i<n;i++){const t=i/n,m=Math.sin(t*Math.PI)*b,dx=x1-x0,dy=y1-y0,l=Math.hypot(dx,dy),nx=-dy/l,ny=dx/l,s=i%2?1:-1;
    const bend=Math.cos(t*Math.PI)*b*Math.PI/l;foot(x0+dx*t+nx*(m+s*.085)+(rnd()-.5)*.04,y0+dy*t+ny*(m+s*.085)+(rnd()-.5)*.04,Math.atan2(dy,dx)+Math.PI/2+bend+s*.08,s)}};
  // people wander: each path is a loose curve with uneven steps, and nobody walks a border around the words
  const walk=(pts,step=.37)=>{const c=new T.CatmullRomCurve3(pts.map(([x,y])=>V(x,0,y))),L=c.getLength(),n=Math.floor(L/step),o=rnd()*6;let u=0;for(let i=0;i<n;i++){u+=step*(.86+rnd()*.28)/L;if(u>1)break;const p=c.getPointAt(u),d=c.getTangentAt(u),s=i%2?1:-1,w=.10*Math.sin(u*L*.9+o),e=s*(.075+rnd()*.03)+w;foot(p.x-d.z*e+(rnd()-.5)*.05,p.z+d.x*e+(rnd()-.5)*.05,Math.atan2(d.z,d.x)+Math.PI/2+s*(.08+rnd()*.12),s)}};
  const mill=(x,y,r,n)=>{for(let i=0;i<n;i++){const a=rnd()*6.283,k=r*(.55+rnd()*.6),b=rnd()*6.283;for(const s of[-1,1])foot(x+Math.cos(a)*k+Math.cos(b)*s*.10,y+Math.sin(a)*k*.75+Math.sin(b)*s*.10,b+s*.12+(rnd()-.5)*.3,s)}};
  walk([[-8.0,-1.5],[-7.6,.6],[-6.0,2.9],[-6.6,4.6],[-4.7,6.1]]);walk([[-1.0,6.9],[-1.3,8.2],[-3.6,9.3],[-5.2,10.6],[-9.0,11.8]]);                       // stairs, grave, gone
  walk([[-14.5,.6],[-10.4,-1.3],[-6.4,-.5],[-2.2,-1.75],[1.2,-1.35],[4.6,-2.3],[9.2,-1.2],[14.6,-2.0]],.42);walk([[14.6,-.4],[10.8,-1.9],[7.2,-.9],[4.0,-1.6],[1.0,-2.6]]);   // along the water
  walk([[14.8,4.4],[12.4,2.6],[10.2,4.1],[8.9,2.3],[9.7,-.3],[8.3,-2.6]]);walk([[14.7,8.8],[11.8,7.0],[9.6,8.4],[8.6,11.8]]);walk([[-14.6,7.4],[-11.6,4.6],[-9.2,6.0],[-8.4,9.0],[-10.6,11.8]]);walk([[-14.8,3.0],[-11.9,1.2],[-9.6,2.4],[-7.9,4.4],[-7.4,7.8],[-5.6,9.4]]);
  if(narrow){walk([[.4,6.3],[2.8,5.6],[5.9,4.0],[6.4,1.0],[7.6,-2.0]]);walk([[-1.0,9.4],[1.2,9.8],[3.4,8.6],[6.2,9.9]]);mill(0,7.3,.8,5)}
  else{walk([[4.7,5.9],[6.4,4.3],[6.0,2.2],[7.3,.6],[6.6,-2.5]]);walk([[3.2,-2.4],[5.9,-.9],[7.7,1.5],[6.9,3.7],[5.6,5.6]]);walk([[5.7,5.5],[6.6,6.7],[5.6,7.9],[3.8,7.7],[2.2,7.7],[.4,8.1],[-1.0,7.4]]);walk([[11.6,6.0],[9.0,5.4],[7.2,6.8],[7.0,9.0],[4.4,10.4]]);mill(4.6,6.4,.8,6);mill(2.1,8.5,.5,3)}
  mill(-2.6,6.3,1.45,11);
}
const inkT=new T.CanvasTexture(ink);inkT.flipY=false;inkT.colorSpace=T.NoColorSpace;inkT.minFilter=T.LinearFilter;inkT.generateMipmaps=false;
const bw=small?2048:4096,bh=Math.round(bw*SIZE[1]/SIZE[0]);
const bake={uInk:{value:inkT},uOrg:{value:new T.Vector2(...ORG)},uSize:{value:new T.Vector2(...SIZE)}};
const hRT=new T.WebGLRenderTarget(bw,bh,HF),sRT=new T.WebGLRenderTarget(bw,bh,{depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,anisotropy:8});
pass(shader(LAYERS+`void main(){gl_FragColor=vec4(sand(uOrg+vUv*uSize),0.,0.,1.);}`,bake),hRT);
pass(shader(`varying vec2 vUv;uniform sampler2D uH;uniform vec2 uSize,uPx;uniform vec3 uL;
float H(vec2 u){return texture2D(uH,u).r;}
void main(){float h=H(vUv);vec2 m=uPx*uSize*2.;
 vec2 g=vec2(H(vUv+vec2(uPx.x,0.))-H(vUv-vec2(uPx.x,0.)),H(vUv+vec2(0.,uPx.y))-H(vUv-vec2(0.,uPx.y)))/m;
 vec2 dir=normalize(uL.xz);float slope=uL.y/length(uL.xz)*1.25,sh=1.;
 for(int i=1;i<56;i++){float d=.009*float(i)*(1.+float(i)*.014);float o=H(vUv+dir*d/uSize)-h-slope*d;sh=min(sh,1.-smoothstep(-.0005,.0035+d*.018,o));}
 float ao=0.;for(int i=0;i<20;i++){float a=float(i)*2.4,r=.018+.011*float(i);ao+=clamp((H(vUv+vec2(cos(a),sin(a))*r/uSize)-h)/r,0.,1.);}
 gl_FragColor=vec4(clamp(g*.5+.5,0.,1.),sh,clamp(1.-ao/20.*2.1,.0,1.));}`,{uH:{value:hRT.texture},uSize:bake.uSize,uPx:{value:new T.Vector2(1/bw,1/bh)},uL:{value:sunLight}}),sRT);
hRT.dispose();
const sandMat=new T.MeshStandardMaterial({color:0xffffff,roughness:.95});
sandMat.onBeforeCompile=s=>{Object.assign(s.uniforms,{uB:{value:sRT.texture},uOrg:bake.uOrg,uSize:bake.uSize,uT});
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 dn;varying vec2 vW;varying vec3 vD;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=position.xz;vD=dn;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+NOISE+`varying vec2 vW;varying vec3 vD;uniform sampler2D uB;uniform vec2 uOrg,uSize;vec4 bk;float wet;`)
 .replace('#include <map_fragment>',`vec2 bu=(vW-uOrg)/uSize;vec2 ed=smoothstep(vec2(0.),vec2(.05),bu)*smoothstep(vec2(1.),vec2(.95),bu);float inb=ed.x*ed.y;
  bk=mix(vec4(.5+(vn(vW*4.)-.5)*.14+(vn(vW*15.)-.5)*.16,.5+(vn(vW*4.+7.)-.5)*.14+(vn(vW*15.+3.)-.5)*.16,.92,.94),texture2D(uB,bu),inb);
  wet=smoothstep(-.95,-1.75,vW.y+(vn(vec2(vW.x*.5,1.))-.5)*.9+(vn(vW*3.)-.5)*.12);
  float gr=vn(vW*420.)*.5+vn(vW*190.)*.5;float gf=exp(-length(vViewPosition)*.07);
  vec3 dry=mix(vec3(.47,.345,.27),vec3(.60,.455,.355),vn(vW*.8))*(1.+(gr-.5)*.55*gf);dry*=1.-.35*step(.86,vn(vW*150.))*gf;
  diffuseColor.rgb=mix(dry,vec3(.150,.088,.064),wet);`)
 .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.96,.20+.12*vn(vW*2.),wet);')
 .replace('#include <normal_fragment_maps>','vec2 gg=(bk.xy-.5)*2.*mix(1.,.22,wet);{float rw=(vW.x*.9+vW.y*.35+fbm(vW*.9)*1.3)*40.;float a=smoothstep(.04,.22,vD.z)*(.35+.65*vn(vW*.9+3.))*exp(-length(vViewPosition)*.03);gg+=vD.xy+vec2(.9,.35)*cos(rw+.6*sin(rw))*.20*a;}normal=normalize((viewMatrix*vec4(normalize(vec3(-gg.x,1.,-gg.y-.045)),0.)).xyz);')
 .replace('#include <aomap_fragment>','reflectedLight.directDiffuse*=bk.b;reflectedLight.directSpecular=min(reflectedLight.directSpecular*bk.b*mix(.10,.34,wet),vec3(1.7,.55,.2));reflectedLight.indirectDiffuse*=bk.a;reflectedLight.indirectSpecular*=bk.a*mix(.35,1.,wet);')};
const sandMesh=new T.Mesh(new T.PlaneGeometry(160,70,1,1).rotateX(-Math.PI/2).translate(0,0,17),sandMat);sandMesh.geometry.setAttribute('dn',new T.BufferAttribute(new Float32Array(12),3));sandMesh.receiveShadow=true;land.add(sandMesh);
// dunes: a long windward slope up to a winding crest, then a steep slip face, tapering to nothing at both ends
const DUNES=narrow?[[4.7,5.4,.55,1.9,.34],[-5.2,4.6,-.5,2.0,.34]]:[[7.7,2.7,.55,2.7,.66],[11.4,.9,.35,3.2,.78],[9.0,6.2,.5,2.6,.55],[-7.4,3.1,-.6,2.2,.52],[-11.4,3.6,-.35,3.4,.7]];
const duneY=(x,z)=>{let y=0;for(const[cx,cz,r,l,h]of DUNES){const c=Math.cos(r),s=Math.sin(r),dx=x-cx,dz=z-cz,u=dx*c-dz*s,v=dx*s+dz*c,e=Math.max(0,1-(v/l)**2),q=(u*Math.sign(cx)-.28*Math.sin(v*1.25+cx)-.10*Math.sin(v*2.9))/(.35+.65*e);
   const f=q<0?sm(-2.3,0,q)**1.25:1-sm(0,.85,q);y=Math.max(y,h*Math.pow(e,.8)*f*(1+.10*Math.sin(v*2.1+cx*3)))}return y};
for(const[cx,cz,,l]of DUNES){const n=small?70:120,w=2*l+3.4,G=new T.PlaneGeometry(w,w,n,n).rotateX(-Math.PI/2).translate(cx,0,cz),a=G.attributes.position,D=new Float32Array(a.count*3),e=.03;
  for(let i=0;i<a.count;i++){const x=a.getX(i),z=a.getZ(i),y=duneY(x,z);a.setY(i,y>.004?y+.002:-.03);D.set([(duneY(x+e,z)-duneY(x-e,z))/(2*e),(duneY(x,z+e)-duneY(x,z-e))/(2*e),y],i*3)}
  G.setAttribute('dn',new T.BufferAttribute(D,3));const m=new T.Mesh(G,sandMat);m.castShadow=m.receiveShadow=true;land.add(m)}

// ---------- sea ----------
const tile=new T.WebGLRenderTarget(512,512,{...HF,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping,anisotropy:8});
pass(shader(`varying vec2 vUv;float h(vec2 p){p=mod(p,vec2(14.));return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
float hn(vec2 p,float m){p=mod(p,vec2(m));return fract(sin(dot(p,vec2(41.3,289.1)))*41758.5);}
float n(vec2 p,float m){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hn(i,m),hn(i+vec2(1,0),m),f.x),mix(hn(i+vec2(0,1),m),hn(i+vec2(1,1),m),f.x),f.y);}
void main(){vec2 s=vec2(0.);for(int i=0;i<46;i++){float a=float(i)*2.399,m=3.+float(i)*.62;vec2 k=floor(vec2(cos(a),sin(a))*m+.5);float l=max(length(k),1.);s+=k/l*cos(6.28318*dot(k,vUv)+float(i)*4.1)*pow(l,-.35);}
 vec2 w=vUv+.060*vec2(n(vUv*9.,9.),n(vUv*9.+4.,9.))+.022*vec2(n(vUv*34.,34.),n(vUv*34.+5.,34.));vec2 p=w*14.,i=floor(p),f=fract(p);float a=9.,b=9.;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y);vec2 o=vec2(h(i+g),h(i+g+7.));float d=length(g+o-f);if(d<a){b=a;a=d;}else b=min(b,d);}
 gl_FragColor=vec4(s*.16,(1.-smoothstep(.0,.16,b-a)),n(vUv*8.,8.)*.5+n(vUv*18.,18.)*.3+n(vUv*40.,40.)*.2);}`),tile);
const teenAt=[V(-1.7,0,-10.6),V(2.9,0,-12.2),V(5.6,0,-9.7),V(.7,0,-14.2)];
const seaU={uT,uSun:sunU,uEnv:{value:envRT.texture},uTile:{value:tile.texture},uP:{value:teenAt}};
{ const nx=220,nz=300,pos=new Float32Array((nx+1)*(nz+1)*3),ix=[];
  for(let j=0,o=0;j<=nz;j++){const t=j/nz,z=-1.2-(t*14+ (Math.exp(7.2*Math.max(0,t-.35))-1)*17);for(let i=0;i<=nx;i++){const u=i/nx*2-1;pos[o++]=(u*.45+u*u*u*.55)*(34+Math.abs(z)*1.5);pos[o++]=0;pos[o++]=z}}
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i;ix.push(a,a+1,a+nx+1,a+1,a+nx+2,a+nx+1)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setIndex(ix);
  const sea=new T.Mesh(g,new T.ShaderMaterial({transparent:true,uniforms:seaU,
  vertexShader:WAVE+`varying vec3 vP;varying vec3 vN;varying vec3 vF;void main(){vec3 p=position;float h=wave(p.xz),e=.12+abs(p.z)*.004;
   vN=normalize(vec3(h-wave(p.xz+vec2(e,0.)),e,h-wave(p.xz+vec2(0.,e))));p.y=h;vP=p;float ph=phase(p.xz);vF=vec3(crest(ph),env(p.z),crest(ph+.75));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  fragmentShader:WAVE+`varying vec3 vP;varying vec3 vN;varying vec3 vF;uniform sampler2D uEnv,uTile;uniform vec3 uSun,uP[4];
  vec3 envm(vec3 d,float l){d.y=abs(d.y);return textureLod(uEnv,vec2(atan(d.z,d.x)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5),l).rgb;}
  void main(){vec2 p=vP.xz;float dist=length(vP-cameraPosition);vec3 v=(vP-cameraPosition)/dist;
   float zf=front(p.x),in_=zf-p.y;if(in_<0.)discard;
   vec2 s=texture2D(uTile,p*.105+uT*vec2(.006,.014)).xy*.62+texture2D(uTile,p.yx*.31+uT*vec2(-.022,.012)).xy*.42+texture2D(uTile,p*.023+uT*vec2(.002,.004)).xy*.45;
   float shal=smoothstep(-5.5,-2.6,p.y);s*=mix(.34,.07,shal)/(1.+dist*.010);
   vec3 n=normalize(vN+vec3(-s.x,0.,-s.y));
   float fr=.02+.98*pow(1.-clamp(dot(-v,n),0.,1.),5.);fr=min(fr,.92);
   vec3 r=reflect(v,n);vec3 col=envm(r,1.5+clamp(dist*.02,0.,1.5))*.95;
   // people mirrored in the water
   float mir=0.;vec2 rd=normalize(r.xz);float up=abs(r.y)/length(r.xz);
   for(int i=0;i<4;i++){vec2 d=uP[i].xz-p;float al=dot(d,rd),pe=abs(d.x*rd.y-d.y*rd.x);mir=max(mir,step(0.,al)*smoothstep(.30,.12,pe)*smoothstep(.95,.7,up*al));}
   col*=1.-mir*.88;
   float sp=max(dot(r,uSun),0.);float tight=mix(900.,260.,smoothstep(5.,120.,dist));
   col+=vec3(1.,.27,.07)*(pow(sp,tight)*13.+pow(sp,60.)*.42)*(1.-mir);
   vec3 body=mix(vec3(.030,.007,.010),vec3(.105,.026,.022),smoothstep(-16.,-4.,p.y));
   body+=vec3(.75,.11,.04)*vF.x*vF.y*1.5*pow(max(dot(v.xz,uSun.xz),0.),2.);     // light coming through the wave
   vec3 c=mix(body,col,fr);
   // foam: breaking crests, lace left behind, and the swash edge
   vec4 a=texture2D(uTile,p*.47+uT*vec2(.0,.018)),a2=texture2D(uTile,p.yx*.23+uT*vec2(.012,.003));a.b=max(a.b*smoothstep(.35,.6,a2.a),a2.b*.8*smoothstep(.42,.62,a.a));vec4 b=texture2D(uTile,p*.11+vec2(.3)+uT*vec2(.004,.01));
   float br=smoothstep(.45,.95,vF.x)*smoothstep(.12,.27,vF.y)*smoothstep(.34,.60,b.a+a.a*.25);
   float tr=smoothstep(.10,.26,vF.y)*smoothstep(.36,.62,b.a)*(.25+.75*vF.z);
   float edge=smoothstep(.30,.0,in_)*(.55+.6*a.a)+smoothstep(1.7,.1,in_)*smoothstep(.40,.60,b.a)*a.b*.95;
   float f=clamp(br*(.45+.75*a.a)+tr*a.b*.8+edge*smoothstep(0.,.03,in_),0.,1.);
   float ring=0.;for(int i=0;i<4;i++){float d=length(p-uP[i].xz);ring=max(ring,smoothstep(.85,.22,d+(a.a-.5)*.5)*.75);}
   f=max(f,ring*a.a*1.3);f*=1./(1.+dist*.004);
   vec3 foam=vec3(.60,.235,.175)+vec3(.85,.28,.12)*max(dot(n,uSun),0.)*1.3;
   c=mix(c,foam,f*.92);
   float al=mix(1.,mix(.30,.80,clamp(fr*1.4,0.,1.)),smoothstep(-4.8,-2.9,p.y));al=max(al,f);al*=smoothstep(0.,.035,in_);
   c=mix(c,envm(normalize(vec3(v.x,.012,v.z)),1.),smoothstep(120.,1500.,dist)*.8);
   gl_FragColor=vec4(c,al);}`}));
  sea.frustumCulled=false;S.add(sea);
}

// ---------- people ----------
const dec=(s,C)=>new C(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer);
const geo=m=>{const g=new T.BufferGeometry(),p=dec(m.p,Int16Array),f=new Float32Array(p.length);for(let i=0;i<p.length;i++)f[i]=p[i]/5000;
  g.setAttribute('position',new T.BufferAttribute(f,3));g.setAttribute('normal',new T.BufferAttribute(dec(m.n,Int8Array),3,true));g.setAttribute('uv',new T.BufferAttribute(dec(m.u,Uint16Array),2,true));g.setIndex(new T.BufferAttribute(dec(m.i,Uint16Array),1));return g};
const im=s=>new Promise((ok,no)=>{const i=new Image;i.onload=()=>ok(i);i.onerror=no;i.src=s});
const tex={};await Promise.all(Object.entries(A.tex).map(async([k,s])=>{const t=new T.Texture(await im(s));t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;t.needsUpdate=true;tex[k]=t}));
const std=(o)=>new T.MeshStandardMaterial(o),phys=o=>new T.MeshPhysicalMaterial(o);
const add=(p,g,m,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o};
const black=phys({color:0x0b0708,roughness:.08,clearcoat:1});
const LOOK={A:{chest:[.02,.16,-.38],sand:1,redTop:true},B:{chest:[0,.25,.36],sand:1,kick:1},guard:{chest:[0,.46,.06],loose:1}};for(const t of['t1','t2','t3','t4'])LOOK[t]={chest:[0,.45,.06],loose:1,tag:'swim'};
{const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,512,512);g.fillStyle='#fff';g.textAlign='center';g.font='900 150px "Big Shoulders Display",Impact,sans-serif';g.fillText('GUARD',256,190);g.font='800 54px "Big Shoulders Display",Impact,sans-serif';g.fillText('TOWER 17',256,262);g.fillRect(196,300,120,34);g.fillRect(239,257+20,34,80);
 g.globalCompositeOperation='multiply';for(let i=0;i<2600;i++){g.fillStyle=`rgba(0,0,0,${rnd()*.5})`;g.fillRect(rnd()*512,rnd()*512,1+rnd()*5,1+rnd()*2)}LOOK.guard.print=new T.CanvasTexture(c)}
const armW=new T.BufferAttribute(new Int8Array(Uint8Array.from(atob(A.arms.w),c=>c.charCodeAt(0)).buffer),2,true);
const person=(n,sheen)=>{const f=A.figs[n],G=new T.Group(),o=LOOK[n];
  if(o){
    let b=geo(f.body);
    if(n==='A')restHand(b,armW);
    if(!small&&!o.tag)b=finer(b);
    if(n==='A'||n==='B')fitSunbather(b,n==='B');
    creases(b);
    add(G,b,skin({...o,map:tex[f.skin],uT}));
    if(f.hair){
      const h=geo(f.hair);
      if(n==='A')layHair(h);
      add(G,h,hair(tex[f.hairTex]));
    }
    return G
  }
  add(G,geo(f.body),phys({map:tex[f.skin],roughness:sheen?.40:.34,sheen:.35,sheenColor:new T.Color(.6,.2,.12),sheenRoughness:.5}));
  if(f.hair)add(G,geo(f.hair),std({map:tex[f.hairTex],side:T.DoubleSide,alphaTest:.42,roughness:.5}));return G};
const shades=(G,f)=>{const g=new T.Group();g.position.set(...f.eye);g.quaternion.set(...f.headQ);
  const rim=phys({color:0x2a0f08,roughness:.22,clearcoat:1,clearcoatRoughness:.05}),gold=std({color:0xd9a45a,metalness:1,roughness:.25}),mir=phys({color:0xe8955a,metalness:1,roughness:.045,envMapIntensity:1.6,clearcoat:1,clearcoatRoughness:.02,side:T.DoubleSide});
  // lens outline: flat along the brow, round at the cheek
  const out=k=>Array.from({length:44},(_,i)=>{const a=i/44*Math.PI*2,c=Math.cos(a),n=Math.sin(a);return[c*.0275*k,(n>0?.0185*n**.72:.0235*n)*k]});
  for(const s of[1,-1]){const q=new T.Group();q.position.set(s*.0335,-.004,.030);q.rotation.y=s*.17;g.add(q);const dome=(x,y)=>.0065*(1-(x*x+y*y)/.00076);
    const o=out(1),P=[0,0,.0065],I=[];const R=8;for(let r=1;r<=R;r++)for(const[x,y]of o){const u=x*r/R,v=y*r/R;P.push(u,v,dome(u,v))}const N=o.length;for(let i=0;i<N;i++){const n=(i+1)%N;I.push(0,1+i,1+n);for(let r=0;r<R-1;r++){const a=1+r*N;I.push(a+i,a+N+i,a+N+n,a+i,a+N+n,a+n)}}
    const l=new T.BufferGeometry();l.setAttribute('position',new T.Float32BufferAttribute(P,3));l.setIndex(I);l.computeVertexNormals();add(q,l,mir);
    add(q,new T.TubeGeometry(new T.CatmullRomCurve3(out(1.03).map(([x,y])=>V(x,y,dome(x,y)+.0002)),true),88,.0021,8,true),rim);
    add(q,new T.BoxGeometry(.0055,.0045,.004),gold,s*.0295,.010,-.001);
    const t=add(g,new T.TubeGeometry(new T.CatmullRomCurve3([V(s*.0640,.006,.024),V(s*.0715,.006,.004),V(s*.0735,.005,-.050),V(s*.0725,.001,-.082),V(s*.0700,-.012,-.100)]),30,.0021,8),rim);t.castShadow=true}
  add(g,new T.TubeGeometry(new T.CatmullRomCurve3([V(-.0075,.004,.0345),V(0,.0075,.0375),V(.0075,.004,.0345)]),14,.0019,8),rim);G.add(g)};
// beach towels: looped terry pile, flat woven bands and stitched hems at the ends, a twisted fringe, a little sand
async function towel(spot,cols,fig){
  const w=small?512:1024,h=w*2,k=w/512,c=document.createElement('canvas'),b=document.createElement('canvas');c.width=b.width=w;c.height=b.height=h;const g=c.getContext('2d'),bg=b.getContext('2d');
  g.fillStyle=cols[0];g.fillRect(0,0,w,h);
  cols.slice(1).forEach(([col,t,ys])=>{g.fillStyle=col;ys.forEach(y=>g.fillRect(0,y*h-t*w,w,t*h))});
  {const m=g.getImageData(0,0,w,h),n=bg.createImageData(w,h),D=m.data,B=n.data,big=Array.from({length:4096},rnd),sf=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,q=(a,b)=>big[(a*61+b*127)&4095];return lerp(lerp(q(i,j),q(i+1,j),u),lerp(q(i,j+1),q(i+1,j+1),u),v)};
   for(let y=0;y<h;y++){const v=y/h,e=Math.min(v,1-v),flat=(e>.034&&e<.062)?1:0,hem=e<.013?1:0;
    for(let x=0;x<w;x++){const p=(y*w+x)*4,side=Math.min(x,w-x)/w;let z;
     if(flat)z=.42+.12*((x+y)%4<2?1:-1);else if(hem||side<.012)z=.50+.16*Math.sin(x*1.1/k+y*1.1/k);
     else z=.35+.65*rnd()*(.6+.4*Math.abs(Math.sin(x*.95/k+(y>>1)*.6)));                     // each loop catches light on its own
     if(Math.abs(e-.013)<.0011&&(x/k|0)%7<5)z=.05;if(Math.abs(e-.034)<.0012||Math.abs(e-.062)<.0012)z=.12;
     const l=(.80+.30*z)*(.90+.18*sf(x/70/k,y/70/k))*(flat?1.05:1);D[p]*=l;D[p+1]*=l;D[p+2]*=l;B[p]=B[p+1]=B[p+2]=z*255;B[p+3]=255}}
   g.putImageData(m,0,0);bg.putImageData(n,0,0);
   for(let i=0;i<900;i++){const t=rnd()*6.283,a=.40+.60*Math.sqrt(rnd());g.fillStyle=rnd()>.5?'#e0b07c88':'#8a573688';g.fillRect((.5+Math.cos(t)*a*.62)*w,(.5+Math.sin(t)*a*.62)*h,1+rnd()*k,1+rnd()*k)}}
  const W=1.12,H=2.14,ao=await im(fig.ao),t=document.createElement('canvas');t.width=t.height=160;const q=t.getContext('2d');q.drawImage(ao,0,0);
  const d=q.getImageData(0,0,160,160);for(let i=0;i<d.data.length;i+=4){d.data[i+3]=d.data[i]*.82;d.data[i]=26;d.data[i+1]=6;d.data[i+2]=8}q.putImageData(d,0,0);
  g.drawImage(t,w/2-1.25/W*w,h/2-1.25/H*h,2.5/W*w,2.5/H*h);
  if(spot===spotA){
    // Soft contact shadow for the cushion, baked into the towel with the figure.
    g.save();g.translate((.5+.018/W)*w,(.5-.71/H)*h);
    g.filter='blur('+w*.017+'px)';g.fillStyle='rgba(39,11,7,.46)';
    g.beginPath();g.roundRect(-.2*w/W,-.139*h/H,.40*w/W,.278*h/H,.046*w/W);g.fill();g.restore();
  }
  const map=new T.CanvasTexture(c),bump=new T.CanvasTexture(b);map.colorSpace=T.SRGBColorSpace;map.anisotropy=bump.anisotropy=8;
  const o=spot.x*3.1,at=(x,z)=>{const e=Math.max(Math.abs(x)/(W/2),Math.abs(z)/(H/2)),lie=1-sm(.25,.75,Math.abs(x)/(W/2));   // pressed flat under the body, rumpled toward the edges
    const f=(1-.7*lie)*(.007*Math.sin(x*9+z*4+Math.sin(z*7+o)*1.2)*Math.sin(z*5.3+x*3)+.009*Math.max(0,Math.sin(x*15+z*6.5+o+1.6*Math.sin(z*3.1)))**3+.006*Math.max(0,Math.sin(z*17-x*8+o*2))**4);
    return[x+.014*Math.sin(z*6+1)+.006*Math.sin(z*17+o),.024+f+.012*sm(.88,1,e)*Math.sin(x*19+z*15+o)-.014*sm(.95,1,e),z+.018*Math.sin(x*7+o)]};
  const P=new T.PlaneGeometry(W,H,small?80:130,small?150:240).rotateX(-Math.PI/2),a=P.attributes.position;for(let i=0;i<a.count;i++)a.setXYZ(i,...at(a.getX(i),a.getZ(i)));
  P.computeVertexNormals();const G=new T.Group();G.position.set(spot.x,0,spot.z);G.rotation.y=spot.r;
  add(G,P,phys({map,bumpMap:bump,bumpScale:1.6,roughness:1,sheen:.45,sheenRoughness:.7,sheenColor:new T.Color(cols[0]),side:T.DoubleSide}));
  const N=small?56:104,F=new T.InstancedMesh(new T.CylinderGeometry(.0030,.0018,.055,5).translate(0,-.0275,0),std({color:cols[0],roughness:1}),N*2),M=new T.Object3D();F.castShadow=F.receiveShadow=true;
  for(let i=0;i<N*2;i++){const e=i<N?-1:1,p=at(((i%N)+.5)/N*W-W/2,e*H/2);M.position.set(p[0],Math.max(.008,p[1]),p[2]);M.rotation.set(-e*(1.42+rnd()*.12),0,(rnd()-.5)*.55);M.scale.set(1,.8+rnd()*.4,1);M.updateMatrix();F.setMatrixAt(i,M.matrix)}G.add(F);
  land.add(G);return G}
const gA=await towel(spotA,['#e9dcc8',['#a3202a',.05,[.10,.18,.82,.90]],['#2b2a36',.012,[.14,.86]]],A.figs.A);
const gB=await towel(spotB,['#a8351f',['#efe0c6',.035,[.08,.16,.24,.76,.84,.92]],['#d99a3c',.10,[.5]]],A.figs.B);
const pA=person('A'),pB=person('B');
pA.add(beachPillow(small),looseHair(small));
// long box braids: every braid was settled as a rope over her shoulders, then plaited here from three turning strands
{const B=A.figs.B.braids,q=new Int16Array(Uint8Array.from(atob(B.p),c=>c.charCodeAt(0)).buffer),S0=small?66:132,E=small?5:7,nv=S0*E,P=new Float32Array(B.n*nv*3),Nn=new Float32Array(B.n*nv*3),I=[],u=V(0,0,0),w=V(0,0,0);
 for(let b=0;b<B.n;b++){const c=new T.CatmullRomCurve3(Array.from({length:B.k},(_,k)=>{const o=(b*B.k+k)*3;return V(q[o]/5000,q[o+1]/5000,q[o+2]/5000)})),r0=.0050+rnd()*.0012,f=rnd()*6,L=c.getLength(),tw=L/.0125*Math.PI;let up=V(1,.2,.1);
  for(let i=0;i<S0;i++){const t=i/(S0-1),p=c.getPoint(t),d=c.getTangent(t);u.copy(up).addScaledVector(d,-up.dot(d)).normalize();up.copy(u);w.crossVectors(d,u);
   for(let e=0;e<E;e++){const a=e/E*6.2832,ph=t*tw+f,r=r0*(1-.42*sm(.55,1,t))*(i==S0-1?.2:1)*(.80+.30*Math.abs(Math.sin(ph+(Math.cos(a)>0?0:1.57)+Math.sin(a)*.9))),x=Math.cos(a),y=Math.sin(a)*.8,k=((b*nv)+i*E+e)*3,sl=.38*Math.cos(2*(ph+(x>0?0:1.57)+Math.sin(a)*.9));
    P[k]=p.x+(u.x*x+w.x*y)*r;P[k+1]=p.y+(u.y*x+w.y*y)*r;P[k+2]=p.z+(u.z*x+w.z*y)*r;Nn[k]=u.x*x+w.x*y-d.x*sl;Nn[k+1]=u.y*x+w.y*y-d.y*sl;Nn[k+2]=u.z*x+w.z*y-d.z*sl;
    if(i<S0-1){const g=b*nv+i*E,h=(e+1)%E;I.push(g+e,g+h,g+E+e,g+h,g+E+h,g+E+e)}}}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(Nn,3));g.setIndex(I);add(pB,g,std({color:0x0d0807,roughness:.72}))}
pA.position.y=pB.position.y=.012;gA.add(pA);gB.add(pB);shades(pA,A.figs.A);shades(pB,A.figs.B);
{ // the book she is reading
  const w=A.figs.B,l=w['wrist.L'],r=w['wrist.R'],b=new T.Group();b.position.set((l[0]+r[0])/2,.10,(l[2]+r[2])/2+.12);b.rotation.set(-.62,0,0);
  const pg=std({color:0xf1e6d2,roughness:.9,side:T.DoubleSide}),cv=std({color:0x5a0c14,roughness:.6});
  for(const s of[1,-1]){const g=new T.PlaneGeometry(.14,.21,12,1).rotateX(-Math.PI/2),a=g.attributes.position;for(let i=0;i<a.count;i++){const u=a.getX(i)/.14+.5;a.setY(i,.018*Math.sin(u*2.6)*(1-u*.4)+.012)}g.computeVertexNormals();
    const p=add(b,g,pg,s*.07);if(s<0)p.scale.x=-1;add(b,new T.BoxGeometry(.146,.004,.22),cv,s*.073,.004)}gB.add(b)}
// swimmers have working shoulders and elbows: every arm turns about its own joints in the vertex shader
const teens=['t1','t2','t3','t4'].map((n,i)=>{const G=person(n,1),J=A.arms[n].map(p=>V(...p)),ax=o=>J[o+1].clone().sub(J[o]).cross(J[o+2].clone().sub(J[o+1])).normalize();
  const u={uK:{value:new T.Vector3()},uL:{value:new T.Vector3()},uR3:{value:new T.Vector3()},uJ:{value:[J[0],J[1],ax(0),J[3],J[4],ax(3)]}};
  G.position.copy(teenAt[i]);G.rotation.order='YXZ';G.userData={yaw:[1.5,-1.25,-1.9,.35][i],home:teenAt[i].clone(),u,px:teenAt[i].x};
  G.traverse(o=>{o.castShadow=false;if(o.material){if(o.geometry.attributes.position.count===A.arms.n)o.geometry.setAttribute('aw',armW);const was=o.material.onBeforeCompile;o.material.onBeforeCompile=q=>{was(q);Object.assign(q.uniforms,u);
   q.vertexShader=q.vertexShader.replace('#include <common>',`#include <common>
   attribute vec2 aw;uniform vec3 uK,uL,uR3,uJ[6];
   vec3 tn(vec3 p,vec3 c,vec3 x,float a){vec3 q=p-c;float s=sin(a),k=cos(a);return c+q*k+cross(x,q)*s+x*dot(x,q)*(1.-k);}
   vec3 limb(vec3 p,vec2 w,vec3 S,vec3 E,vec3 ax,vec3 a,float sd){p=tn(p,E,ax,a.z*w.y);p=tn(p,S,vec3(1.,0.,0.),a.y*w.x);return tn(p,S,vec3(0.,0.,1.),a.x*sd*w.x);}`).replace('#include <begin_vertex>','vec3 transformed=position;/*bend*/').replace('/*bend*/',`
   transformed=limb(transformed,max(aw,0.),uJ[0],uJ[1],uJ[2],uL,1.);transformed=limb(transformed,max(-aw,0.),uJ[3],uJ[4],uJ[5],uR3,-1.);
   float up=smoothstep(-.15,.55,position.y),tw=uK.y*up,cs=cos(tw),sn=sin(tw);transformed.xz=mat2(cs,-sn,sn,cs)*transformed.xz;
   float ly=max(position.y+.1,0.);transformed.x+=uK.x*ly;transformed.z+=uK.z*ly;transformed.y-=(uK.x*uK.x+uK.z*uK.z)*ly*.5;`)};const key=o.material.customProgramCacheKey();o.material.customProgramCacheKey=()=>'swim2'+key}});S.add(G);return G});
// Contact poses and the ball center tangent to the posed hand mesh, in
// player space. The first player taps with the right hand, the second sets.
const ballRadius=.17,passSeconds=1/.38,contactTime=.05;
const volley=[
  {right:V(.86,1.38,-.30),center:V(-.10,1.1588,.35)},
  {left:V(.715,.47,0),right:V(.85,.47,0),center:V(-.00626,.9098,.318)}
];
const upAxis=V(0,1,0),startHit=V(),endHit=V();
function swimmerPosition(out,i,t){
  const home=teens[i].userData.home;
  return out.set(home.x+.34*Math.sin(.41*t+i*2.1)+.12*Math.sin(1.07*t+i),
    [-.14,-.05,-.12,-.05][i]+.045*Math.sin(1.1*t+i*1.9),
    home.z+.26*Math.sin(.33*t+i*1.3)+.08*Math.sin(.9*t+i*2));
}
function contactPose(out,i,t){
  swimmerPosition(out,i,t);
  out.x+=i?-.20:.20;
  out.y+=.055;
  return out;
}
function contact(out,i,t){
  const pose=volley[i],yaw=teens[i].userData.yaw;
  return contactPose(out,i,t).add(pose.center.clone().applyAxisAngle(upAxis,yaw));
}
let lastPass=-1;
function rally(t){
  const pass=Math.floor(t/passSeconds),from=pass%2;
  if(pass!==lastPass){
    contact(startHit,from,pass*passSeconds);
    contact(endHit,1-from,(pass+1)*passSeconds);
    lastPass=pass;
  }
  // Fixed endpoints keep the flight smooth as the players bob in the waves.
  const f=T.MathUtils.clamp((t-pass*passSeconds-contactTime)/(passSeconds-2*contactTime),0,1);
  ball.position.lerpVectors(startHit,endHit,f);
  ball.position.y+=3.9*f*(1-f);
  ball.rotation.set(t*2,t*1.3,0);
}
// uL,uR3 = [raise out to the side, swing forward, bend the elbow]; uK = [lean sideways, twist, lean forward]
function play(t,dt=.016){
  rally(t);
  const bell=(x,c,w)=>Math.exp(-(((x-c)/w)**2)),osc=(f,p)=>Math.sin(t*f+p);
  teens.forEach((g,i)=>{
    const o=g.userData,{uK,uL,uR3}=o.u,K=uK.value,L=uL.value,R=uR3.value;
    swimmerPosition(g.position,i,t);
    let {x,y,z}=g.position,yaw=o.yaw+.14*osc(.6,i*1.7),reach=0;
    if(i<2){
      const hitAt=(2*Math.round((t/passSeconds-i)/2)+i)*passSeconds,s=t-hitAt;
      const wind=bell(s,-.55,.38),fol=bell(s,.50,.40),on=bell(s,-.1,1.05),q=1-on,dir=i?-1:1;
      reach=1-sm(contactTime,.50,Math.abs(s));
      x+=dir*(-.16*wind+.12*fol);z+=.10*fol;y-=.05*wind;
      yaw+=dir*.10*q*osc(1.3,i);
      if(i===0){
        R.set(-.10*wind+q*(-.75+.18*osc(1.9,1)),-.40*wind+1.55*fol+q*.55,.30*wind-.2*q);
        L.set(q*(.10+.12*osc(1.7,2)),-.45*wind+.75*fol+q*(.35+.2*osc(1.7,0)),.15*q);
      }else{
        L.set(q*(-.85+.16*osc(1.8,0)),-.50*wind+fol+q*.35,.70*wind);
        R.set(q*(-.95+.16*osc(1.6,2)),-.50*wind+1.15*fol+q*.45,.75*wind);
      }
      K.set(.05*osc(.9,i)+.05*q*osc(1.9,i),-.34*wind*(i?-.5:1)+.16*osc(1.0,i)*q,-.12*wind+.14*fol);
      if(reach){
        const at=contactPose(g.position,i,hitAt),pose=volley[i];
        x=lerp(x,at.x,reach);y=lerp(y,at.y,reach);z=lerp(z,at.z,reach);
        yaw=lerp(yaw,o.yaw,reach);
        R.lerp(pose.right,reach);
        if(pose.left)L.lerp(pose.left,reach);
        K.multiplyScalar(1-reach);
      }
    }
    else if(i==2){const p=t*3.96,e=.62+.38*osc(.47,1),a=Math.sin(p),b=Math.sin(p+Math.PI);                      // scoops water with one hand, then the other
      L.set(.16*a,(.18-.75*Math.max(0,a)+.30*Math.max(0,-a))*e,.25*Math.max(0,-a));R.set(.16*b,(.18-.75*Math.max(0,b)+.30*Math.max(0,-b))*e,.25*Math.max(0,-b));K.set(.05*osc(1.98,0),.26*a*e,.10+.07*osc(7.9,0)*e);x+=-.10*e+.05*osc(1.98,1)}
    else{const e=sm(-.2,.6,osc(.47,1)),d=.5+.5*osc(5.1,0);                                                    // ducks behind both arms, then drops them to splash back
      L.set(-.15*e-.45*(1-e),-.28*e*d+(1-e)*(.55+.55*osc(3.2,0)),.22*e*d);R.set(-.12*e-.35*(1-e),-.22*e*d+(1-e)*(.45+.55*osc(3.2,2.4)),.20*e*d);K.set(-.10*e+.05*osc(1.4,0),.30*e+.24*(1-e)*osc(3.2,0),-.10*e+.12*(1-e));z+=-.18*e;yaw+=.25*e}
    const v=T.MathUtils.clamp((x-o.px)/Math.max(dt,.008),-1,1);o.px=x;o.v=lerp(o.v||0,v,Math.min(1,dt*4));
    teenAt[i].set(x,0,z);g.position.set(x,y,z);
    g.rotation.set((1-reach)*.04*osc(1.0,i),yaw,(1-reach)*(-.16*o.v*Math.cos(yaw)+.03*osc(.8,i*2.3)));
  });
}
const ball=new T.Mesh(new T.SphereGeometry(ballRadius,32,20),(()=>{const c=document.createElement('canvas');c.width=384;c.height=8;const g=c.getContext('2d');['#f4e9da','#c4201c','#f4e9da','#e8a13a','#f4e9da','#28304a'].forEach((k,i)=>{g.fillStyle=k;g.fillRect(i*64,0,64,8)});const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return phys({map:t,roughness:.3,clearcoat:.6})})());S.add(ball);
const nd=small?260:520,dA=new Float32Array(nd*4);for(let i=0;i<dA.length;i++)dA[i]=rnd();
const dg=new T.BufferGeometry();dg.setAttribute('position',new T.BufferAttribute(new Float32Array(nd*3),3));dg.setAttribute('a',new T.BufferAttribute(dA,4));
const drops=new T.Points(dg,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT,uO:{value:teenAt[2]},uH:{value:1}},vertexShader:`attribute vec4 a;uniform float uT,uH;uniform vec3 uO;varying float k;void main(){float c=uT*.42+floor(a.w*3.)/3.,t=fract(c)*1.5-a.x*.14;float s=.6+a.y;vec3 v=vec3(-1.5-1.5*a.z,2.1*s,(a.w*3.-floor(a.w*3.)-.5)*1.7-.2)*vec3(s,1.,s);vec3 p=uO+vec3(-.55,.05,.1)+v*t+vec3(0.,-4.9*t*t,0.);k=step(0.,t)*step(0.,p.y+.05);vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=k*uH*(.010+.026*a.y*a.y)/-m.z;}`,fragmentShader:`varying float k;void main(){vec2 p=gl_PointCoord-.5;float d=length(p);if(d>.5||k<.5)discard;gl_FragColor=vec4(mix(vec3(.55,.13,.08),vec3(2.4,.85,.35),smoothstep(.3,.05,length(p-vec2(-.1,-.15)))),smoothstep(.5,.3,d)*.85);}`}));drops.frustumCulled=false;S.add(drops);

// ---------- lifeguard tower ----------
let room,roomY,radio,guardFig,deskLamp;const DZ=-.93;
const flagU={uT};
{ const board=(base,dirt,n)=>{const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');for(let i=0;i<n;i++){const y=i*512/n,h=512/n,l=(rnd()-.5)*16;g.fillStyle=`rgb(${base.map(v=>v+l).join()})`;g.fillRect(0,y,512,h);
    for(let k=0;k<70;k++){g.fillStyle=`rgba(${dirt},${rnd()*.13})`;g.fillRect(rnd()*512-60,y+rnd()*h,60+rnd()*300,1+rnd()*1.6)}
    g.fillStyle='rgba(20,8,6,.75)';g.fillRect(0,y,512,2.5);g.fillStyle='rgba(255,255,255,.12)';g.fillRect(0,y+3,512,1.5);for(const x of[14,498]){g.fillStyle='rgba(40,16,10,.7)';g.fillRect(x,y+h*.5,3,3)}}
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t};
  const paint=std({map:board([168,196,200],'70,40,30',11),roughness:.72}),wood=std({map:board([128,98,76],'30,14,8',5),roughness:.88}),trim=std({color:0xe6dccd,roughness:.6}),red=std({color:0xa81a16,roughness:.5}),roof=std({map:board([112,34,28],'20,6,6',9),roughness:.8});
  const G=new T.Group();G.position.set(narrow?-4.7:-6.1,0,narrow?-3.2:-2.4);G.rotation.y=.40;land.add(G);
  const box=(m,w,h,d,x,y,z,rx=0,ry=0,rz=0)=>{const g=new T.BoxGeometry(w,h,d),o=add(G,g,m,x,y,z);o.rotation.set(rx,ry,rz);const u=g.attributes.uv,n=g.attributes.normal;for(let i=0;i<u.count;i++){const a=Math.abs(n.getX(i))>.5?d:w,b=Math.abs(n.getY(i))>.5?d:h;u.setXY(i,u.getX(i)*a/1.6,u.getY(i)*b/1.6)}return o};
  const D=2.25;                                                                 // deck height
  for(const x of[-1.45,0,1.45])for(const z of[-1.35,1.35])box(wood,.15,D+.5,.15,x,D/2-.25,z);
  for(const z of[-1.35,1.35])for(const s of[1,-1]){box(wood,.07,2.55,.05,s*.72,D*.48,z+.1*Math.sign(z),0,0,s*.62)}
  for(const x of[-1.45,1.45]){box(wood,.05,3.2,.07,x,D*.48,0,.96);box(wood,.05,3.2,.07,x,D*.48,0,-.96)}
  for(let i=0;i<14;i++)box(wood,.262,.05,3.5,-1.82+i*.28,D+.02,0);
  box(wood,3.9,.18,.07,0,D-.1,1.7);box(wood,3.9,.18,.07,0,D-.1,-1.7);
  const cy=D+.05;                                                               // cabin
  box(paint,2.5,.95,.07,0,cy+.475,.55);box(paint,2.5,.77,.07,0,cy+.385,-1.35);box(paint,2.5,.38,.07,0,cy+1.96,-1.35);for(const x of[-1.05,1.05])box(paint,.4,1.0,.07,x,cy+1.27,-1.35);box(paint,.07,.95,1.9,-1.25,cy+.475,-.4);box(paint,.07,2.1,.55,1.25,cy+1.05,-1.07);box(paint,.07,2.1,.45,1.25,cy+1.05,.33);
  for(const x of[-1.25,1.25])for(const z of[.55,-1.35])box(trim,.11,2.2,.11,x,cy+1.1,z);
  for(const x of[-.42,.42])box(trim,.06,1.0,.06,x,cy+1.45,.55);
  box(trim,2.6,.09,.13,0,cy+.98,.57);box(trim,2.6,.26,.09,0,cy+2.05,.56);box(trim,.13,.09,2,-1.27,cy+.98,-.4);
  const glass=phys({color:0x1a0c0c,roughness:.06,metalness:.2,transparent:true,opacity:.55});for(const x of[-.83,0,.83])box(glass,.76,.96,.02,x,cy+1.45,.55).castShadow=false;box(glass,.02,.96,1.7,-1.25,cy+1.45,-.4).castShadow=false;
  {const q=new T.Group();q.position.set(.2,cy+1.93,-.5);G.add(q);const en=phys({color:0x3a0d0b,roughness:.28,clearcoat:1,side:T.BackSide}),wh=phys({color:0xf2e4cf,roughness:.4,side:T.FrontSide,}),br=std({color:0xb58546,metalness:1,roughness:.32}),bk=std({color:0x120c0c,roughness:.6}),pr=[[.128,-.030],[.124,-.022],[.100,.012],[.066,.045],[.036,.066],[.030,.085]].map(a=>new T.Vector2(...a));
   const sA=add(q,new T.LatheGeometry(pr,48),en),sB=add(q,new T.LatheGeometry(pr.map(v=>new T.Vector2(v.x*.985,v.y-.001)),48),wh);sA.material.side=sB.material.side=T.DoubleSide;sB.castShadow=sA.castShadow=false;add(q,new T.TorusGeometry(.128,.0028,8,56).rotateX(Math.PI/2),bk,0,-.030,0);
   add(q,new T.CylinderGeometry(.024,.028,.040,20),br,0,.095,0);add(q,new T.CylinderGeometry(.0045,.0045,.42,8),bk,0,.32,0);add(q,new T.CylinderGeometry(.016,.017,.030,18),br,0,.030,0);
   const bulb=new T.LatheGeometry([[.001,-.074],[.016,-.071],[.029,-.058],[.034,-.040],[.030,-.020],[.020,-.002],[.0155,.018]].map(a=>new T.Vector2(...a)),32);const gb=add(q,bulb,phys({color:0xffd9a8,roughness:.03,transparent:true,opacity:.30,clearcoat:1,side:T.DoubleSide,depthWrite:false}));gb.castShadow=false;
   const fil=new T.CatmullRomCurve3(Array.from({length:15},(_,i)=>{const a=i/14*Math.PI*2.6;return V(Math.cos(a)*.013,i%2?-.018:-.052,Math.sin(a)*.013)}));const fl=add(q,new T.TubeGeometry(fil,120,.0011,6),std({color:0x6a5a50,metalness:1,roughness:.4}));fl.castShadow=false;add(q,new T.CylinderGeometry(.0022,.004,.040,8),wh,0,-.004,0).castShadow=false}
  
  // sea window frame
  for(const x of[-.84,-.28,.28,.84])box(trim,Math.abs(x)>.5?.06:.028,1.02,.10,x,cy+1.27,-1.35);box(trim,1.74,.06,.12,0,cy+1.77,-1.35);box(trim,1.74,.022,.13,0,cy+.772,-1.36);
  // storm shutters propped open over the front windows
  for(const x of[-.83,0,.83]){box(red,.74,.035,.62,x,cy+2.02,.86,.42);for(let i=0;i<6;i++)box(trim,.70,.012,.03,x,cy+2.13-i*.043,.64+i*.095,.42);for(const e of[-.33,.33])box(trim,.018,.62,.018,x+e,cy+1.74,.86,.72)}
  // walls carried up to the sloping roof, with a header over the doorway
  {const under=z=>2.335-(z+.15)*.1307,wall=(x,z0,z1,y)=>{const h=new T.Shape([[z0,y],[z1,y],[z1,under(z1)],[z0,under(z0)]].map(a=>new T.Vector2(...a))),g=new T.ExtrudeGeometry(h,{depth:.07,bevelEnabled:false}),u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)/1.6,u.getY(i)/1.6);g.rotateY(-Math.PI/2);add(G,g,paint,x+.035,cy,0)};
   wall(1.25,-1.35,-.79,2.08);wall(1.25,.10,.55,2.08);wall(1.25,-.80,.12,2.0);wall(-1.25,-1.35,.55,1.92);
   box(paint,2.5,.36,.07,0,cy+2.31,-1.35);box(paint,2.5,.10,.05,0,cy+2.20,.55);
   for(const z of[-.80,.11])box(trim,.10,2.02,.05,1.25,cy+1.01,z);box(trim,.10,.06,.96,1.25,cy+2.02,-.345);for(const x of[-1.21,1.21])box(trim,.05,.05,1.9,x,cy+2.33,-.4,.13)}
  // rafters, roof battens, gutter
  for(let i=0;i<8;i++)box(wood,.05,.09,3.32,-1.62+i*.463,cy+2.28,-.15,.13);for(let i=0;i<13;i++)box(roof,3.5,.022,.05,0,cy+2.418+(1.5-i*.27)*-.131+.0,1.35-i*.27,.13);
  box(red,2.52,.10,.02,0,cy+.80,.592);box(red,.02,.10,1.9,-1.292,cy+.80,-.4);
  // posts get steel shoes, bolts and tide stains
  const steel=std({color:0x8c7f78,roughness:.42,metalness:.8}),dark=std({color:0x1a1113,roughness:.55}),rope=std({color:0xc9ab7c,roughness:1});
  for(const x of[-1.45,0,1.45])for(const z of[-1.35,1.35]){box(steel,.17,.16,.17,x,D-.09,z);box(dark,.156,.34,.156,x,.16,z);for(const e of[-.04,.04])add(G,new T.SphereGeometry(.012,8,6),steel,x+e,D-.08,z+Math.sign(z)*.088)}
  for(let i=0;i<15;i++)box(dark,.012,.012,3.5,-1.96+i*.28,D+.02,0);
  // life ring on the rail, with rope
  const ring=(x,y,z,ry=0)=>{const q=new T.Group();q.position.set(x,y,z);q.rotation.y=ry;G.add(q);for(let i=0;i<8;i++){const a=add(q,new T.TorusGeometry(.27,.062,12,10,Math.PI/4),i%2?trim:red);a.rotation.z=i*Math.PI/4}const o=add(q,new T.TorusGeometry(.345,.009,6,32),rope);return q};
  ring(1.56,D+.58,1.80);
  // rescue board leaning on the cabin
  {const sh=new T.Shape();sh.moveTo(0,-1.25);sh.bezierCurveTo(.30,-1.15,.30,.7,0,1.35);sh.bezierCurveTo(-.30,.7,-.30,-1.15,0,-1.25);const g=new T.ExtrudeGeometry(sh,{depth:.05,bevelEnabled:true,bevelSize:.03,bevelThickness:.025,bevelSegments:4,curveSegments:24});
   const c=document.createElement('canvas');c.width=64;c.height=256;const q=c.getContext('2d');q.fillStyle='#efe2cf';q.fillRect(0,0,64,256);q.fillStyle='#b3160f';q.fillRect(0,70,64,34);q.fillRect(29,0,6,256);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(1.6,.385);t.offset.set(.5,.48);
   const o=add(G,g,phys({map:t,roughness:.25,clearcoat:.7}),-1.62,cy+1.16,.62);o.rotation.set(-.10,.5,.05)}
  // loudspeaker, antenna, floodlight, solar panel, flag halyard
  {const h=add(G,new T.CylinderGeometry(.16,.045,.26,24,1,true),std({color:0xd9cfc0,roughness:.5,side:T.DoubleSide}),-1.35,cy+2.62,1.30);h.rotation.set(1.45,0,.25);box(steel,.03,.32,.03,-1.35,cy+2.46,1.16)}
  box(steel,.014,1.5,.014,-1.4,cy+3.2,-1.55);for(let i=0;i<4;i++)box(steel,.34-i*.06,.010,.010,-1.4,cy+3.86-i*.14,-1.55);
  box(phys({color:0x0d1024,roughness:.12,clearcoat:1}),.95,.03,.6,.55,cy+2.68,-1.0,.30);for(let i=1;i<6;i++)box(steel,.006,.034,.6,.075+i*.158,cy+2.682,-1.0,.30);
  box(dark,.24,.15,.10,1.30,cy+2.02,.70,.35);box(new T.MeshBasicMaterial({color:new T.Color(3.4,1.7,.8)}),.20,.11,.012,1.30,cy+2.00,.752,.35).castShadow=false;
  // notice board under the sign, coiled rope, first-aid box
  {const c=document.createElement('canvas');c.width=1024;c.height=512;const g=c.getContext('2d');await Promise.all(['64px Nosifer','64px Creepster'].map(f=>document.fonts.load(f))).catch(()=>{});
   g.fillStyle='#f1e6d4';g.fillRect(0,0,1024,512);for(let i=0;i<500;i++){g.fillStyle=`rgba(90,50,30,${rnd()*.10})`;g.fillRect(rnd()*1024,rnd()*512,2+rnd()*40,1+rnd()*2)}
   g.textAlign='center';const fit=(t,f,y,w,m)=>{let z=m;do{g.font=z+'px '+f;z-=2}while(g.measureText(t).width>w);g.fillText(t,512,y)};
   g.fillStyle='#8e0508';fit('Red flag today','Nosifer,Creepster,Impact',150,940,120);fit('Strong currents of ambition','Creepster,Impact',318,930,104);fit('Swim between the sprints','Creepster,Impact',440,930,104);
   for(let i=0;i<26;i++){const x=70+rnd()*884,y=[120,300,425][i%3],l=22+rnd()*rnd()*95,w=2+rnd()*3.5,p=g.getImageData(x|0,y,1,1).data;if(p[1]>90)continue;g.beginPath();g.moveTo(x-w*1.5,y);g.quadraticCurveTo(x-w*.6,y+l*.4,x-w*.7,y+l);g.arc(x,y+l,w*1.15,Math.PI,0,true);g.quadraticCurveTo(x+w*.6,y+l*.4,x+w*1.5,y);g.fill()}
   const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;box(wood,.09,1.75,.09,.35,.85,2.75);const m=std({color:0xe6dccd});add(G,new T.BoxGeometry(1.0,.5,.03),[m,m,m,m,std({map:t,roughness:.7}),m],.35,1.50,2.81)}
  for(let i=0;i<4;i++){const o=add(G,new T.TorusGeometry(.15-i*.012,.017,8,28),rope,-.55,D+.065+i*.03,1.32);o.rotation.x=Math.PI/2}
  {const f=person('guard',1);f.traverse(o=>{if(o.geometry)o.geometry.computeBoundingBox()});const lo=f.children[0].geometry.boundingBox.min.y;f.position.set(1.58,D+.05-lo*1.03,1.02);f.scale.setScalar(1.03);f.rotation.y=2.35;G.add(f);guardFig=f;
   {const e=A.figs.guard.eye,b=new T.Group();b.position.set(e[0],e[1],e[2]+.022);f.add(b);const k=std({color:0x141012,roughness:.5}),tube=(r1,r2,l,x,z,m=k)=>{const o=add(b,new T.CylinderGeometry(r2,r1,l,28),m,x,0,z);o.rotation.x=Math.PI/2;return o};     // big marine binoculars
    for(const x of[-1,1]){tube(.017,.017,.024,x*.032,.012);tube(.020,.027,.055,x*.036,.050);tube(.030,.036,.075,x*.043,.112);tube(.0385,.0385,.012,x*.043,.146,red);const l=add(b,new T.CircleGeometry(.032,28),phys({color:0x1c0612,roughness:.04,clearcoat:1}),x*.043,0,.1535);l.castShadow=false}
    add(b,new T.BoxGeometry(.046,.022,.050),k,0,.004,.070);const w=add(b,new T.CylinderGeometry(.010,.010,.020,18),steel,0,.020,.062);w.rotation.x=Math.PI/2}
   const P=f.children[0].geometry.attributes.position,at=(x,y,s)=>{let b=0;for(let i=0;i<P.count;i++)if(Math.abs(P.getX(i)-x)<.022&&Math.abs(P.getY(i)-y)<.022)b=Math.max(b,P.getZ(i)*s);return b*s};     // skin depth at a point, front or back
   const L=[[0,.43,1],[.035,.52,1],[.062,.61,1],[.050,.665,-1],[0,.675,-1],[-.050,.665,-1],[-.062,.61,1],[-.035,.52,1]].map(([x,y,s])=>V(x,y,at(x,y,s)+s*.008));
   add(f,new T.TubeGeometry(new T.CatmullRomCurve3(L,true),80,.0032,6,true),red);const w=add(f,new T.CylinderGeometry(.013,.013,.016,18),phys({color:0xd9a441,metalness:.9,roughness:.25}),0,.405,at(0,.41,1)+.016);w.rotation.z=Math.PI/2;add(f,new T.BoxGeometry(.012,.011,.030),w.material,0,.413,at(0,.41,1)+.030);
   const wr=add(f,new T.TorusGeometry(.031,.0065,10,28),black,...A.figs.guard['wrist.L']);wr.quaternion.setFromUnitVectors(V(0,0,1),V(-.35,.75,.55).normalize())}
  // ---------- inside: desk, radio, binoculars and the case file ----------
  const top=cy+.765;room=G;roomY=top;
  box(wood,1.75,.035,.80,0,top-.0175,-.90);box(wood,1.68,.10,.03,0,top-.085,-.53);for(const x of[-.8,.8])for(const z of[-1.24,-.56])box(wood,.06,.75,.06,x,cy+.36,z);
  await fonts();
  const ct=c=>{const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=R.capabilities.getMaxAnisotropy();return t};
  const paper=(m,e=.24)=>std({map:m,roughness:.92,side:T.DoubleSide,emissive:new T.Color(1,.80,.62).multiplyScalar(e),emissiveMap:m});
  const leaf=(m,w,h,x,z,y,ry=0,curl=.004,e)=>{const g=new T.PlaneGeometry(w,h,20,20).rotateX(-Math.PI/2),a=g.attributes.position;for(let i=0;i<a.count;i++){const u=Math.abs(a.getX(i))/(w/2),v=Math.abs(a.getZ(i))/(h/2);a.setY(i,curl*(u*u*u*u*v*v*1.6+.25*Math.sin(a.getX(i)*30+a.getZ(i)*17+x*9)))}g.computeVertexNormals();const o=add(G,g,m.isMaterial?m:paper(m,e),x,top+y,z);o.rotation.y=ry;return o};
  const man=std({color:0xb98a52,roughness:.9}),man2=std({color:0xa87a45,roughness:.9});
  box(man,.252,.0022,.325,-.129,top+.0035,DZ,0,0,.006);box(man2,.252,.0022,.325,.129,top+.0035,DZ,0,0,-.006);
  {const c=document.createElement('canvas');c.width=512;c.height=96;const g=c.getContext('2d');g.fillStyle='#b98a52';g.fillRect(0,0,512,96);g.fillStyle='#231a18';g.font='700 54px "Courier Prime",monospace';g.textAlign='center';g.fillText('Case 26-0017-B',256,66);leaf(paper(ct(c),.2),.10,.019,.18,DZ-.170,.0045,0,0)}
  const blank=document.createElement('canvas');blank.width=blank.height=64;{const g=blank.getContext('2d');g.fillStyle='#e2d3b6';g.fillRect(0,0,64,64);g.fillStyle='#4a383055';for(let i=8;i<56;i+=4)g.fillRect(8,i,30+rnd()*18,1)}const bl=ct(blank);
  leaf(bl,.216,.28,-.122,DZ+.004,.0065,.035,.003,.2);leaf(bl,.216,.28,.133,DZ-.005,.0065,-.05,.003,.2);
  leaf(ct(pageOne(rnd)),.216,.28,-.125,DZ,.0105);leaf(ct(pageTwo(rnd)),.216,.28,.125,DZ,.0105);
  {const t=new T.Texture(await im('photo.jpg'));t.colorSpace=T.SRGBColorSpace;t.anisotropy=R.capabilities.getMaxAnisotropy();t.needsUpdate=true;                   // your photo, printed and clipped on
   const w=.090,h=w*4/3,o=leaf(std({color:0xf6eee0,roughness:.6}),w+.008,h+.008,-.1785,DZ-.040,.0145,.045,.002);const q=new T.Mesh(o.geometry,phys({map:t,roughness:.28,clearcoat:.35,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.30}));q.receiveShadow=true;q.scale.set(w/(w+.008),1,h/(h+.008));q.position.y=.0012;o.add(q);
   const clip=(x,z,r)=>{const P=[[0,.012],[0,-.014],[.004,-.018],[.008,-.014],[.008,.014],[.0045,.018],[.001,.014],[.001,-.008],[.004,-.011],[.0065,-.008],[.0065,.010]].map(([a,b])=>V(a,0,b));const m=add(G,new T.TubeGeometry(new T.CatmullRomCurve3(P,false,'catmullrom',.3),70,.00065,6),steel,x,top+.0175,z);m.rotation.y=r};clip(-.200,DZ-.104,.10);clip(.04,DZ-.134,-.05)}
  // lamp
  {const L=new T.Group();L.position.set(-.62,top,-1.06);G.add(L);const en=phys({color:0x7a1210,roughness:.22,clearcoat:1,clearcoatRoughness:.08,side:T.DoubleSide}),br=std({color:0xb9a08a,metalness:1,roughness:.28}),bk=std({color:0x15100f,roughness:.55}),lathe=(p,m)=>add(L,new T.LatheGeometry(p.map(a=>new T.Vector2(...a)),56),m);
   lathe([[.001,.030],[.020,.029],[.026,.024],[.060,.020],[.078,.014],[.084,.006],[.084,0]],en);add(L,new T.TorusGeometry(.0835,.0022,8,56).rotateX(Math.PI/2),bk,0,.003,0);add(L,new T.CylinderGeometry(.009,.011,.030,16),br,0,.038,0);add(L,new T.CylinderGeometry(.006,.006,.007,14),bk,.045,.025,.022);
   const rod=(a,b,m=br,r0=.0034)=>{const d=b.clone().sub(a),m2=add(L,new T.CylinderGeometry(r0,r0,d.length(),10),m);m2.position.copy(a).addScaledVector(d,.5);m2.quaternion.setFromUnitVectors(V(0,1,0),d.clone().normalize())};
   const A0=V(0,.050,0),A1=V(-.06,.27,-.02),A2=V(.13,.41,.05),off=V(0,0,.0085),knob=(p,q=.0105)=>{const k=add(L,new T.CylinderGeometry(q,q,.030,22).rotateX(Math.PI/2),bk);k.position.copy(p);const n=add(L,new T.SphereGeometry(.0055,12,8),br);n.position.copy(p).add(V(0,0,.016))};
   for(const e of[-1,1]){rod(A0.clone().addScaledVector(off,e),A1.clone().addScaledVector(off,e));rod(A1.clone().addScaledVector(off,e),A2.clone().addScaledVector(off,e))}knob(A0);knob(A1);knob(A2,.009);
   const spring=(a,b,f0,f1)=>{const d=b.clone().sub(a),n=d.clone().normalize(),u=V(0,0,1).cross(n).normalize(),v=n.clone().cross(u),P=[];for(let i=0;i<=190;i++){const t=i/190,g=t*Math.PI*2*19;P.push(a.clone().addScaledVector(d,lerp(f0,f1,t)).addScaledVector(u,Math.cos(g)*.0056).addScaledVector(v,Math.sin(g)*.0056))}add(L,new T.TubeGeometry(new T.CatmullRomCurve3(P),small?380:760,.0009,5),br)};spring(A0,A1,.10,.46);spring(A1,A2,.10,.46);
   const H=new T.Group();H.position.set(.155,.38,.06);H.rotation.z=.45;L.add(H);const bell=[[.086,-.058],[.084,-.054],[.078,-.030],[.064,-.004],[.044,.018],[.030,.030],[.028,.058],[.022,.064],[.001,.065]].map(a=>new T.Vector2(...a));add(H,new T.LatheGeometry(bell,56),en);
   const inn=add(H,new T.LatheGeometry(bell.slice(0,6).map(v=>new T.Vector2(v.x*.975,v.y-.001)),56),phys({color:0xf6ead6,roughness:.4,side:T.DoubleSide,emissive:new T.Color(1,.62,.32),emissiveIntensity:0}));inn.castShadow=false;add(H,new T.TorusGeometry(.0862,.0016,8,56).rotateX(Math.PI/2),br,0,-.058,0);for(let i=0;i<8;i++){const a=i*Math.PI/4;add(H,new T.BoxGeometry(.0016,.014,.006),bk,Math.sin(a)*.0285,.045,Math.cos(a)*.0285).rotation.y=a}
   const bu=add(H,new T.SphereGeometry(.024,24,16),new T.MeshBasicMaterial({color:new T.Color(5,2.9,1.4)}),0,-.024,0);bu.castShadow=false;
   const cord=add(L,new T.TubeGeometry(new T.CatmullRomCurve3([V(-.08,.006,0),V(-.13,.004,.03),V(-.17,.004,-.03),V(-.24,.004,-.05),V(-.30,.003,-.12)]),50,.0028,8),bk);cord.castShadow=true;
   const sp=new T.SpotLight(new T.Color(1,.62,.36),0,2.6,1.05,.8,1.6),gl=new T.PointLight(new T.Color(1,.50,.24),0,3.2,1.8);gl.position.set(-.40,top+.42,-.86);G.add(gl);deskLamp=L;let k=0;L.userData.on=false;L.userData.update=dt=>{k+=((L.userData.on?1:0)-k)*Math.min(1,dt*14);sp.intensity=1.5*k;gl.intensity=.55*k;inn.material.emissiveIntensity=1.1*k;bu.material.color.setRGB(.30+5*k,.24+2.9*k,.20+1.3*k)};
   sp.position.set(-.45,top+.35,-1.0);sp.target.position.set(-.02,top,DZ);G.add(sp,sp.target)}
  // coffee mug: thick stoneware with a rolled lip, a dark glaze line, a real handle, and coffee that has left a ring
  {const m=new T.Group();m.position.set(.40,top,-1.06);m.rotation.y=-.55;G.add(m);const c=document.createElement('canvas');c.width=512;c.height=256;const g=c.getContext('2d');g.fillStyle='#d9cbb6';g.fillRect(0,0,512,256);for(let i=0;i<1500;i++){g.fillStyle=rnd()>.35?'#6a4a3355':'#fff6e655';const z=.6+rnd()*rnd()*2.6;g.fillRect(rnd()*512,rnd()*256,z,z)}
   g.fillStyle='#7a1a14';g.fillRect(0,0,512,20);g.fillRect(0,26,512,4);
   const mg=phys({map:ct(c),roughness:.34,clearcoat:.7,clearcoatRoughness:.18}),pr=[[.001,.003],[.030,.003],[.032,0],[.035,.001],[.0385,.008],[.0405,.022],[.0412,.060],[.0416,.090],[.0412,.0945],[.0396,.0958],[.0380,.0945],[.0374,.090],[.0368,.040],[.034,.012],[.026,.008],[.001,.007]].map(a=>new T.Vector2(...a));
   add(m,new T.LatheGeometry(pr,64),mg);const hc=new T.CatmullRomCurve3([[.0385,.080],[.052,.083],[.066,.075],[.0705,.057],[.066,.038],[.053,.026],[.0385,.024]].map(a=>V(a[0],a[1],0))),hg=new T.TubeGeometry(hc,48,.0062,14);{const a=hg.attributes.position;for(let i=0;i<a.count;i++)a.setZ(i,a.getZ(i)*1.35)}add(m,hg,mg);
   const k=document.createElement('canvas');k.width=k.height=256;const q=k.getContext('2d'),gr=q.createRadialGradient(128,128,20,128,128,128);gr.addColorStop(0,'#1d0b05');gr.addColorStop(.84,'#2a1007');gr.addColorStop(.94,'#6b3416');gr.addColorStop(1,'#3a1a0c');q.fillStyle=gr;q.fillRect(0,0,256,256);for(let i=0;i<26;i++){const a=rnd()*6.28,r=100+rnd()*18;q.strokeStyle='#a8683a88';q.lineWidth=1.2;q.beginPath();q.arc(128+Math.cos(a)*r,128+Math.sin(a)*r,1.5+rnd()*3.5,0,7);q.stroke()}
   add(m,new T.CircleGeometry(.0373,48).rotateX(-Math.PI/2),phys({map:ct(k),roughness:.06,clearcoat:1}),0,.078,0).castShadow=false;
   const w=document.createElement('canvas');w.width=w.height=256;const y=w.getContext('2d');for(let i=0;i<150;i++){const a=i/150*6.28;if(Math.sin(a*1.5+1)>-.75){y.fillStyle=`rgba(40,14,5,${.10+rnd()*.22})`;y.beginPath();y.arc(128+Math.cos(a)*96,128+Math.sin(a)*96,3+rnd()*3.5,0,7);y.fill()}}
   const st=add(G,new T.PlaneGeometry(.105,.105).rotateX(-Math.PI/2),std({map:ct(w),transparent:true,depthWrite:false,roughness:.5}),.300,top+.0012,-1.10);st.castShadow=false}
  // two-way radio
  radio=buildRadio(rnd,R.capabilities.getMaxAnisotropy());radio.position.set(-.385,top+.0182,-.70);radio.rotation.y=-.42;G.add(radio);
  // life ring on the side wall by the door, hung on a peg; wall clock over the sea window, set to the visitor's own time
  {const q=ring(1.168,cy+1.36,-1.075,-Math.PI/2);q.scale.setScalar(.60);const pg=add(G,new T.CylinderGeometry(.011,.011,.09,12).rotateZ(Math.PI/2),steel,1.175,cy+1.36+.142,-1.075);pg.castShadow=true}
  {const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');g.fillStyle='#efe6d3';g.fillRect(0,0,512,512);g.translate(256,256);g.fillStyle=g.strokeStyle='#1d1513';g.lineCap='round';
   for(let i=0;i<60;i++){g.save();g.rotate(i*Math.PI/30);g.fillRect(i%5?-2:-5,-236,i%5?4:10,i%5?14:28);g.restore()}
   g.font='800 62px "Big Shoulders Display",Impact,sans-serif';g.textAlign='center';g.textBaseline='middle';for(let i=1;i<=12;i++){const a=i*Math.PI/6;g.fillText(i,Math.sin(a)*172,-Math.cos(a)*172+4)}
   const d=new Date(),m=d.getMinutes(),h=d.getHours()%12+m/60,hand=(a,l,w,k)=>{g.save();g.rotate(a);g.strokeStyle=k;g.lineWidth=w;g.beginPath();g.moveTo(0,34);g.lineTo(0,-l);g.stroke();g.restore()};hand(h*Math.PI/6,112,17,'#1d1513');hand(m*Math.PI/30,176,11,'#1d1513');hand(d.getSeconds()*Math.PI/30,196,4,'#b3160f');g.beginPath();g.arc(0,0,13,0,7);g.fillStyle='#b3160f';g.fill();
   const q=new T.Group();q.position.set(0,cy+(narrow?1.91:2.02),-1.312);if(narrow)q.scale.setScalar(.62);G.add(q);add(q,new T.CircleGeometry(.135,48),paper(ct(c),.10),0,0,.020);add(q,new T.TorusGeometry(.140,.013,14,56),dark,0,0,.020);add(q,new T.CylinderGeometry(.140,.140,.030,48).rotateX(Math.PI/2),dark,0,0,.002);
   const gl=add(q,new T.CircleGeometry(.132,48),phys({color:0xffffff,transparent:true,opacity:.10,roughness:.03}),0,0,.030);gl.castShadow=false}
  box(roof,3.5,.08,3.4,0,cy+2.36,-.15,.13);box(trim,3.56,.16,.05,0,cy+2.13,1.55,.13);box(trim,3.56,.16,.05,0,cy+2.57,-1.84,.13);
  for(const[x,z,w,d]of[[0,1.7,3.8,.05],[1.9,0,.05,3.4],[-1.9,.60,.05,2.2],[-1.9,-1.55,.05,.30],[0,-1.7,3.8,.05]])for(const y of[.52,.98])box(trim,w,.07,d,x,D+y,z);
  for(const x of[-1.9,-.95,0,.95,1.9])for(const z of[1.7,-1.7])box(trim,.08,1.02,.08,x,D+.5,z);for(const z of[-.50,-1.40])box(trim,.08,1.02,.08,-1.9,D+.5,z);box(trim,.08,1.02,.08,1.9,D+.5,0);
  // zigzag stairs: down to a landing, turn, and back down to the sand
  { const put=box,bx=(m,w,h,d,x,y,z,rx=0,ry=0,rz=0)=>put(m,w,h,d,-x,y,z,rx,-ry,-rz);
    const flight=(xa,ya,xb,yb,z)=>{const dx=xb-xa,dy=yb-ya,l=Math.hypot(dx,dy),a=Math.atan2(dy,dx),mx=(xa+xb)/2,my=(ya+yb)/2,n=7;
      for(const e of[-.40,.40]){bx(wood,l+.10,.20,.045,mx,my-.07,z+e,0,0,a);bx(trim,l+.06,.065,.055,mx,my+.95,z+e,0,0,a);bx(trim,l+.02,.045,.035,mx,my+.52,z+e,0,0,a);for(const t of[.04,.5,.96])bx(trim,.06,1.0,.06,xa+dx*t,ya+dy*t+.47,z+e)}
      for(let i=1;i<n;i++){const t=i/n;bx(wood,.25,.038,.80,xa+dx*t,ya+dy*t+.02,z);bx(dark,.012,.012,.78,xa+dx*t+.115*Math.sign(dx||1),ya+dy*t+.036,z)}};
    const x0=1.97,x1=3.35,x2=4.25,m=D*.5,zu=-.95,zl=-.03;flight(x0,D,x1,m,zu);flight(x1,m,x0+.08,-.02,zl);
    for(let i=0;i<4;i++)bx(wood,.21,.045,1.86,x1+.12+i*.222,m+.005,-.49);bx(wood,.94,.14,.05,(x1+x2)/2,m-.09,-1.40);bx(wood,.94,.14,.05,(x1+x2)/2,m-.09,.42);bx(wood,.05,.14,1.82,x2-.02,m-.09,-.49);
    for(const x of[x1+.06,x2-.05])for(const z of[-1.36,.38]){bx(wood,.12,m+.35,.12,x,m/2-.20,z);bx(dark,.126,.30,.126,x,.10,z)}
    for(const z of[-1.36,.38])bx(wood,.05,1.30,.04,(x1+x2)/2,m*.48,z,0,0,.72);
    for(const y of[.52,.98]){bx(trim,.055,.065,1.84,x2,m+y,-.49);for(const z of[-1.40,.42])bx(trim,.92,.065,.055,(x1+x2)/2,m+y,z)}for(const x of[x1+.02,x2])for(const z of[-1.40,.42])bx(trim,.07,1.02,.07,x,m+.5,z)}
  { const c=document.createElement('canvas');c.width=1024;c.height=128;const g=c.getContext('2d');g.fillStyle='#a81a16';g.fillRect(0,0,1024,128);g.fillStyle='#f4e9da';await document.fonts.load('900 100px "Big Shoulders Display"').catch(()=>{});
    g.font='900 100px "Big Shoulders Display",Impact,sans-serif';g.textAlign='center';g.textBaseline='middle';if('letterSpacing'in g)g.letterSpacing='16px';g.fillText('LIFEGUARD',512,70);
    for(let i=0;i<500;i++){g.fillStyle=`rgba(60,20,14,${rnd()*.35})`;g.fillRect(rnd()*1024,rnd()*128,1+rnd()*9,1+rnd()*2)}
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;add(G,new T.BoxGeometry(2.5,.32,.04),[red,red,red,red,std({map:t,roughness:.55}),red],0,D+.75,1.75)}
  { const c=add(G,new T.CapsuleGeometry(.09,.5,8,16),red,-1.45,D+.45,1.83);c.rotation.z=.12 }
  // flag: a slim pole standing in a wider steel tube bolted to the roof
  { const q=new T.Group();q.position.set(1.6,cy+2.50,-1.5);G.add(q);
    const tube=new T.LatheGeometry([[.040,.02],[.062,.02],[.062,.60],[.072,.61],[.072,.66],[.042,.66],[.040,.02]].map(a=>new T.Vector2(...a)),28);add(q,tube,std({color:0xb9aca2,roughness:.36,metalness:.8,side:T.DoubleSide}),0,0,0);
    add(q,new T.BoxGeometry(.24,.03,.24),steel,0,.06,0).rotation.x=.13;add(q,new T.CylinderGeometry(.013,.013,.05,10).rotateZ(Math.PI/2),dark,.075,.46,0);
    add(q,new T.CylinderGeometry(.020,.024,1.74,16),trim,0,.93,0);add(q,new T.SphereGeometry(.038,18,12),steel,0,1.82,0);
    const fm=std({color:0xb5120f,side:T.DoubleSide,roughness:.8});fm.onBeforeCompile=s=>{s.uniforms.uT=uT;s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
uniform float uT;vec3 fl(vec2 p){float k=p.x/1.1;return vec3(p.x,p.y-k*k*.10,k*.13*sin(p.x*6.-uT*5.)+k*.035*sin(p.x*13.-uT*8.+p.y*4.));}`)
.replace('#include <beginnormal_vertex>','vec3 fa=fl(position.xy),objectNormal=normalize(cross(fl(position.xy+vec2(.01,0.))-fa,fl(position.xy+vec2(0.,.01))-fa));').replace('#include <begin_vertex>','vec3 transformed=fa;')};
    const f=add(q,new T.PlaneGeometry(1.1,.66,40,14).translate(.55,0,0),fm,.012,1.43,0);f.castShadow=false;f.frustumCulled=false;
    add(q,new T.CylinderGeometry(.029,.029,.66,16),std({color:0xb5120f,roughness:.8}),0,1.43,0)}
}
// ---------- beach clutter ----------
{ const red2=std({color:0xc02a20,roughness:.6}),G=new T.Group();G.position.set(narrow?-.05:3.54,0,narrow?8.67:7.38);G.rotation.y=-.5;land.add(G);
  const shell=phys({color:0xa61a18,roughness:.38,clearcoat:.4}),lid=phys({color:0xefe4d4,roughness:.45}),stl=std({color:0xb9aca2,roughness:.3,metalness:.85});
  // cooler, lid propped open, full of ice and cold ones
  add(G,new RoundedBoxGeometry(.58,.05,.36,3,.02),shell,0,.03,0);for(const z of[-.165,.165])add(G,new RoundedBoxGeometry(.58,.33,.034,3,.014),shell,0,.175,z);for(const x of[-.273,.273])add(G,new RoundedBoxGeometry(.034,.33,.36,3,.014),shell,x,.175,0);
  for(const z of[-.165,.165])add(G,new RoundedBoxGeometry(.60,.03,.045,3,.012),lid,0,.345,z);for(const x of[-.275,.275])add(G,new RoundedBoxGeometry(.045,.03,.37,3,.012),lid,x,.345,0);
  const L=add(G,new RoundedBoxGeometry(.61,.075,.39,4,.03),lid,0,.50,-.235);L.rotation.x=-1.18;add(G,new T.BoxGeometry(.10,.05,.012),stl,0,.29,.187);
  for(const x of[-.302,.302]){const h=add(G,new T.TorusGeometry(.055,.010,8,20,Math.PI),stl,x,.22,0);h.rotation.set(0,Math.PI/2,Math.PI)}
  const ice=phys({color:0xdfe6ea,roughness:.08,clearcoat:1,transparent:true,opacity:.78}),ig=new RoundedBoxGeometry(.045,.045,.045,2,.008);for(let i=0;i<70;i++){const o=add(G,ig,ice,(rnd()-.5)*.49,.275+rnd()*.045,(rnd()-.5)*.27);o.rotation.set(rnd()*6,rnd()*6,rnd()*6);o.castShadow=false}
  const lab=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'));const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};
  const lt=lab(512,160,g=>{g.fillStyle='#f0e2c8';g.fillRect(0,0,512,160);g.fillStyle='#a3120f';g.fillRect(0,0,512,18);g.fillRect(0,142,512,18);g.font='900 78px "Big Shoulders Display",Impact,sans-serif';g.textAlign='center';for(const x of[128,384]){g.fillStyle='#a3120f';g.fillText('RED TIDE',x,98);g.font='800 24px "Big Shoulders Display",Impact,sans-serif';g.fillStyle='#2a1416';g.fillText('DUSK LAGER',x,130);g.font='900 78px "Big Shoulders Display",Impact,sans-serif'}});
  const bg=new T.LatheGeometry([[0,0],[.030,0],[.034,.008],[.034,.128],[.030,.150],[.015,.186],[.013,.228],[.0155,.231],[.0155,.243],[.010,.243]].map(a=>new T.Vector2(...a)),32),bt=phys({color:0x4a1a07,roughness:.07,clearcoat:1,emissive:0x2a0b02}),lg=new T.CylinderGeometry(.0346,.0346,.062,32,1,true),lm=std({map:lt,roughness:.6}),cap=new T.CylinderGeometry(.0165,.0172,.007,21),dg=new T.SphereGeometry(1,8,6),dm=phys({color:0xffe6d8,roughness:.05,transparent:true,opacity:.55});
  const beer=(p,x,y,z,o={})=>{const b=new T.Group();b.position.set(x,y,z);b.rotation.set(o.rx||0,o.ry||0,o.rz||0);p.add(b);add(b,bg,bt);add(b,lg,lm,0,.075,0);if(!o.open)add(b,cap,stl,0,.246,0);const I=new T.InstancedMesh(dg,dm,46),M=new T.Matrix4();for(let i=0;i<46;i++){const a=rnd()*6.28,h=.012+rnd()*.125,k=.0008+rnd()*.0017;M.makeScale(k,k*1.3,k).setPosition(Math.cos(a)*.0349,h,Math.sin(a)*.0349);I.setMatrixAt(i,M)}b.add(I);return b};
  [[-.19,-.06,.10,.12],[-.08,.05,-.14,.05],[.04,-.07,.12,-.10],[.15,.05,-.08,.14],[.22,-.07,.16,-.16]].forEach(([x,z,a,b])=>beer(G,x,.175,z,{rx:a,rz:b,ry:rnd()*6}));
  beer(G,.43,0,.16,{open:1,rz:.03});beer(G,.52,.034,.34,{open:1,rz:Math.PI/2,ry:.5});
  // empties and full ones in the sand between the two towels
  {const Q=new T.Group();Q.position.set(narrow?.09:.88,0,narrow?9.9:8.98);land.add(Q);beer(Q,-.05,-.02,-.12,{open:1,ry:1});beer(Q,.09,-.035,-.02,{open:1,ry:2.6,rz:-.10});beer(Q,-.07,-.05,.14,{ry:4,rx:.09,rz:.07});beer(Q,.07,-.03,.27,{ry:.6,rx:-.07});beer(Q,-.03,.030,.47,{open:1,rz:Math.PI/2,ry:.9});for(const[x,z]of[[.17,.12],[-.17,.30],[.14,.40]])add(Q,cap,stl,x,.008,z).rotation.set(.15,0,.2)}
  for(const[x,z]of[[.36,.31],[.30,.38]])add(G,cap,stl,x,.008,z).rotation.set(.2,0,.15);{const o=add(G,new T.BoxGeometry(.016,.004,.10),stl,.24,.008,.33);o.rotation.y=.7;const h=add(o,new T.TorusGeometry(.013,.004,8,20),stl,0,0,-.058);h.rotation.x=Math.PI/2}
  const so=std({color:0x2a1416,roughness:.8});const shape=new T.Shape();shape.absellipse(0,0,.048,.125,0,6.283);const sg=new T.ExtrudeGeometry(shape,{depth:.016,bevelEnabled:true,bevelSize:.004,bevelThickness:.004,bevelSegments:2}).rotateX(-Math.PI/2);
  [[-.62,.42,.3],[-.44,.52,-.35]].forEach(([x,z,r])=>{const f=add(G,sg,so,x,.02,z);f.rotation.y=r;const s=add(f,new T.TorusGeometry(.036,.006,6,16,Math.PI),red2,0,.016,-.045);s.rotation.x=-.5})}

// ---------- a grave-sized mound under the message, with the shovel still in it ----------
// a small fishing boat far out by the headland, riding the swell
const boat=new T.Group();{ boat.position.set(narrow?21:88,0,-160);boat.userData.y=2.55;boat.rotation.order='YXZ';S.add(boat);const hull=std({color:0x3a1512,roughness:.6}),wht=std({color:0xd9c3ac,roughness:.7}),wd=std({color:0x5a3322,roughness:.85}),bk=std({color:0x160c0c,roughness:.7});
  const n=26,m=8,P=[],I=[],Lh=3.4;for(let i=0;i<=n;i++){const u=i/n*2-1,b=1.05*(u>0?Math.pow(1-u**2.6,.8):.80+.20*(1+u)),sh=.62+.55*Math.max(0,u)**2+.10*u*u;for(let k=0;k<=m;k++){const a=k/m*Math.PI,cx=-Math.cos(a),dn=Math.sin(a)**.6;P.push(u*Lh+(u>.9?.35*(1-dn)*(u-.9)*10:0),lerp(sh,-.45,dn),cx*b*(1-.25*dn))}}
  for(let i=0;i<n;i++)for(let k=0;k<m;k++){const a=i*(m+1)+k;I.push(a,a+1,a+m+1,a+1,a+m+2,a+m+1)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();hull.side=T.DoubleSide;add(boat,g,hull);
  add(boat,new T.BoxGeometry(5.4,.06,1.7),wd,-.55,.42,0);add(boat,new T.BoxGeometry(.10,1.0,1.75),hull,-3.38,.18,0);
  add(boat,new T.BoxGeometry(1.35,1.35,1.25),wht,.55,1.10,0);add(boat,new T.BoxGeometry(1.75,.10,1.55),hull,.50,1.83,0);for(const z of[-.635,.635])add(boat,new T.BoxGeometry(.85,.46,.02),bk,.60,1.38,z);add(boat,new T.BoxGeometry(.02,.46,.95),bk,1.235,1.38,0);
  const pole=(a,b,q=.035)=>{const d=b.clone().sub(a),o=add(boat,new T.CylinderGeometry(q,q,d.length(),7),bk);o.position.copy(a).addScaledVector(d,.5);o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize())};
  pole(V(.1,1.85,0),V(.1,4.3,0),.05);pole(V(.1,2.3,0),V(-2.6,3.5,0),.04);pole(V(.1,4.2,0),V(-2.6,3.5,0),.014);pole(V(.1,4.2,0),V(3.3,1.2,0),.014);pole(V(-2.2,.6,.8),V(-4.9,2.6,1.9),.022);pole(V(-2.2,.6,-.8),V(-4.9,2.6,-1.9),.022);
  add(boat,new T.CapsuleGeometry(.19,.62,6,12),bk,-1.9,.98,.1);add(boat,new T.SphereGeometry(.15,14,10),wd,-1.9,1.62,.1);add(boat,new T.CylinderGeometry(.24,.24,.03,16),wht,-1.9,1.70,.1);       // one patient fisherman
  add(boat,new T.SphereGeometry(.09,12,8),new T.MeshBasicMaterial({color:new T.Color(6,3,1)}),.1,4.4,0);boat.traverse(o=>{o.castShadow=false})}
// broken glasses, dropped in the sand on the far side of the mound
{ const G=new T.Group();G.position.set(narrow?-2.0:-3.22,.012,narrow?5.3:7.38);G.rotation.set(-.16,.35,.05);G.scale.setScalar(2.5);land.add(G);
  const fr=phys({color:0x120c0d,roughness:.25,clearcoat:1}),gl=phys({color:0xffe9d6,roughness:.04,transparent:true,opacity:.34,side:T.DoubleSide}),ck=new T.MeshBasicMaterial({color:0xfff0e0});
  for(const x of[-.036,.036]){const r=add(G,new T.TorusGeometry(.029,.0042,10,36),fr,x,.012,0);r.scale.y=.88;const l=add(G,new T.CircleGeometry(.028,30),gl,x,.012,0);l.scale.y=.88;l.castShadow=false}
  add(G,new T.TorusGeometry(.009,.0036,8,14,Math.PI),fr,0,.014,0);
  const arm=(x,ry,l)=>{const q=new T.Group();q.position.set(x,.020,0);q.rotation.y=ry;G.add(q);add(q,new RoundedBoxGeometry(.005,.008,l,2,.002),fr,0,0,-l/2);const e=add(q,new RoundedBoxGeometry(.005,.008,.034,2,.002),fr,0,-.011,-l-.010);e.rotation.x=-.75};arm(-.066,.12,.100);arm(.066,-.95,.100);
  for(let i=0;i<7;i++){const a=i*.9+.3,l=.012+rnd()*.012,m=add(G,new T.BoxGeometry(l,.0009,.0006),ck,.040+Math.cos(a)*l/2,.015+Math.sin(a)*l/2,.0012);m.rotation.z=a;m.castShadow=false}}
{ const G=new T.Group();G.position.set(-2.65,0,6.3);if(narrow){G.position.set(-2.9,0,6.35);G.scale.setScalar(.85)}G.rotation.y=.12;land.add(G);
  const st=std({color:0x9a8c84,roughness:.38,metalness:.85,side:T.DoubleSide}),wd=std({color:0x9c6a3c,roughness:.7}),gr=phys({color:0xb3160f,roughness:.35,clearcoat:.5}),P=new T.Group();P.position.set(.18,.24,.02);P.rotation.set(.10,.5,-.30);P.scale.setScalar(1.12);G.add(P);
  const sh=new T.Shape();sh.moveTo(-.105,.27);sh.lineTo(.105,.27);sh.bezierCurveTo(.12,.10,.09,-.02,0,-.10);sh.bezierCurveTo(-.09,-.02,-.12,.10,-.105,.27);const b=new T.ExtrudeGeometry(sh,{depth:.004,bevelEnabled:false,curveSegments:20,steps:1}),q=b.attributes.position;for(let i=0;i<q.count;i++)q.setZ(i,q.getZ(i)+q.getX(i)**2*2.6);b.computeVertexNormals();add(P,b,st);
  for(const x of[-.075,.075])add(P,new T.BoxGeometry(.062,.010,.030),st,x,.272,.022);
  add(P,new T.CylinderGeometry(.019,.023,.20,18),st,0,.33,.008);add(P,new T.CylinderGeometry(.0155,.0175,.72,18),wd,0,.76,.008);
  for(const x of[-1,1]){const r=add(P,new T.CylinderGeometry(.010,.012,.13,12),gr,x*.030,1.165,.008);r.rotation.z=-x*.42}add(P,new T.SphereGeometry(.021,16,12),gr,0,1.11,.008);const h=add(P,new T.CapsuleGeometry(.0145,.115,6,14),gr,0,1.225,.008);h.rotation.z=Math.PI/2;
  // the mound: heaped, clumped and patted down with the back of the blade
  const m=new T.PlaneGeometry(2.7,1.75,small?120:200,small?80:130).rotateX(-Math.PI/2),a=m.attributes.position,h2=(x,z)=>{const q=Math.sin(x*127.1+z*311.7)*43758.5453;return q-Math.floor(q)},vn=(x,z)=>{const i=Math.floor(x),k=Math.floor(z),f=x-i,g=z-k,u=f*f*(3-2*f),v=g*g*(3-2*g);return lerp(lerp(h2(i,k),h2(i+1,k),u),lerp(h2(i,k+1),h2(i+1,k+1),u),v)};
  for(let i=0;i<a.count;i++){const x=a.getX(i),z=a.getZ(i),r=Math.hypot(x/1.12,z/.66)+.20*(vn(x*2.6+4,z*2.6)-.5)+.07*(vn(x*8,z*8+3)-.5),k=Math.max(0,1-r),t=Math.min(1,k*2.6),b=t*t*(3-2*t);
    a.setY(i,-.035+.36*b*(.82+.30*vn(x*1.9+9,z*2.4))+Math.min(1,k*6)*(.050*(vn(x*9,z*9)-.4)+.028*(vn(x*21,z*21)-.5)+.010*(vn(x*52,z*52)-.5))+.04*Math.min(1,k*5))}
  m.computeVertexNormals();
  const gc=document.createElement('canvas');gc.width=gc.height=512;{const g=gc.getContext('2d'),d=g.createImageData(512,512);for(let i=0;i<d.data.length;i+=4){const v=196+rnd()*46-(rnd()>.94?70:0)+26*(vn((i/4%512)/64%8,(i/2048|0)/64%8)-.5);d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}g.putImageData(d,0,0)}
  const gt=new T.CanvasTexture(gc);gt.wrapS=gt.wrapT=T.RepeatWrapping;gt.repeat.set(5,3.2);gt.anisotropy=8;const sandy=std({color:new T.Color(.60,.43,.33),roughness:.97,map:gt,bumpMap:gt,bumpScale:7,emissive:new T.Color(.022,.008,.007),emissiveMap:gt});add(G,m,sandy);
  for(let i=0;i<60;i++){const t=rnd()*6.28,k=1+rnd()*.35,c=.012+rnd()*rnd()*.045,o=add(G,new T.IcosahedronGeometry(c,1),sandy,Math.cos(t)*1.05*k,c*.35,Math.sin(t)*.62*k);o.scale.set(1,.7,1.1);o.rotation.set(rnd()*6,rnd()*6,0)}}

// ---------- dune grass close to the lens, for depth ----------
{ const n=small?700:1500,b=new T.PlaneGeometry(1,1,1,6).translate(0,.5,0),I=new T.InstancedBufferGeometry();I.index=b.index;I.attributes.position=b.attributes.position;
  const a=new Float32Array(n*4),c=new Float32Array(n*4);const cl=narrow?[[-1.9,12.45],[2,12.3],[4.7,5.2],[-5.1,4.5]]:[[-6.9,6.7],[-5.0,8.6],[-7.3,5.6],[7.0,8.6],[7.6,2.9],[8.5,1.6],[6.9,4.0],[-7.2,3.0],[11.4,1.2],[-7.9,2.0]];
  for(let i=0;i<n;i++){const k=cl[i%cl.length],r=Math.pow(rnd(),.8)*.62,t=rnd()*6.283;a.set([k[0]+Math.cos(t)*r*1.4,k[1]+Math.sin(t)*r,.5+rnd()*.85*(1-r*.6),rnd()*6.283],i*4);c.set([.25+rnd()*.75,rnd(),rnd()*6.283,.0045+rnd()*.005],i*4)}
  const gy=new Float32Array(n);for(let i=0;i<n;i++)gy[i]=duneY(a[i*4],a[i*4+1])-.01;I.setAttribute('gy',new T.InstancedBufferAttribute(gy,1));I.setAttribute('a',new T.InstancedBufferAttribute(a,4));I.setAttribute('c',new T.InstancedBufferAttribute(c,4));
  const m=new T.Mesh(I,new T.ShaderMaterial({side:T.DoubleSide,uniforms:{uT},vertexShader:`attribute vec4 a,c;attribute float gy;uniform float uT;varying vec2 k;void main(){float t=position.y,h=a.z;float w=c.x*.7+.14*sin(uT*1.7+a.x*1.3+c.z)+.05*sin(uT*4.+c.z*3.);vec2 d=vec2(cos(a.w),sin(a.w))*.6+vec2(.7,.25);vec3 p=vec3(a.x,gy,a.y)+vec3(d.x*w*t*t*h*.75,h*t*(1.-.28*w*t),d.y*w*t*t*h*.75);p+=vec3(sin(a.w),0.,-cos(a.w)*.3)*position.x*c.w*2.*(1.-t*.94);k=vec2(t,c.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,fragmentShader:`varying vec2 k;void main(){vec3 c=mix(vec3(.030,.012,.010),mix(vec3(.26,.085,.035),vec3(.44,.13,.05),k.y),k.x*k.x);gl_FragColor=vec4(c,1.);}`}));m.frustumCulled=false;land.add(m)}

// ---------- lens, grade and blood ----------
const rt=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:4}),bloom=new UnrealBloomPass(new T.Vector2(4,4),.30,.62,1.9);
const fin=shader(NOISE+`varying vec2 vUv;uniform sampler2D uS;uniform float uT,uB,uD,uAsp,uE;uniform vec2 uPx;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
// distance to the edge of the blood, negative inside
float blood(vec2 p){float t=1.-p.y,f=uB*1.42-.16;float d=t-f+.05*(vn(vec2(p.x*3.1,1.))-.5)+.02*(vn(vec2(p.x*9.,3.))-.5);
 for(int s=0;s<3;s++){float n=4.5+float(s)*4.7;float id=floor(p.x*n);for(int j=-1;j<=1;j++){float c=id+float(j),r=h21(vec2(c,float(s)+3.)),r2=h21(vec2(c+9.,float(s)));
  float cx=(c+.25+.5*r2)/n,w=(.010+.017*r)*(1.-.22*float(s)),len=f+(.05+.42*r*r)*smoothstep(.0,.5,uB+.1)*(.55+uB*.75);
  float x=abs(p.x-cx+.004*sin(t*9.+r*9.));float body=x-w*(.62+.38*smoothstep(len-.12,len,t));float cap=length(vec2(x,max(t-len,0.)*.8))-w;d=smin(d,t<len?body:cap,.030);}}
 if(uD>.0001){float e=uD*1.75-.30+.26*(vn(vec2(p.x*7.,5.))-.5)+.20*(vn(vec2(p.x*23.,9.))-.5)*smoothstep(0.,.3,uD);d=max(d,(e-t)*.55);}
 return d;}
float thick(vec2 p){float d=blood(p);float e=clamp(-d/.026,0.,1.);float dome=sqrt(e*(2.-e));vec2 q=vec2(p.x*2.2,p.y*1.1+uT*.035);float flow=vn(q*vec2(1.5,.9)+1.6*vn(q*vec2(1.1,.7)+uT*.03))+.12*vn(q*vec2(4.6,1.3)+3.);return dome*.030+flow*.105*smoothstep(0.,.30,-d);}
void main(){vec2 u=vUv,p=vec2(u.x*uAsp,u.y);vec2 c=u-.5;
 float d=uB>.001&&uD<.9999?blood(p):1.;vec3 col,sc=vec3(0.);float aa=1.2*uPx.y,k=smoothstep(aa,-aa,d);
 if(k<1.){vec2 o=c*dot(c,c)*.006;col=vec3(texture2D(uS,u+o).r,texture2D(uS,u).g,texture2D(uS,u-o).b);
  col*=1.-smoothstep(.05,0.,d)*.35*step(.001,uB);col*=1.-dot(c,c)*.62;col=aces(col*uE);col=mix(vec3(dot(col,vec3(.3,.6,.1))),col,1.06);sc=col;}
 if(k>0.){float e=.0022;float h=thick(p);vec3 n=normalize(vec3(h-thick(p+vec2(e,0.)),h-thick(p+vec2(0.,e)),e*1.0));
  vec3 l=normalize(vec3(-.80,.17,.55)),v=vec3(0.,0.,1.);vec3 r=reflect(-v,n);
  float rim=smoothstep(.0,.02,-d);vec3 deep=mix(vec3(.62,.012,.010),vec3(.27,.003,.008),rim);
  col=deep*(.42+.62*max(dot(n,l),0.));
  float win=smoothstep(-.1,.9,r.y);col+=vec3(.80,.045,.03)*win*win*.34;col*=.62+.55*smoothstep(-.5,.5,n.y+n.x*.5);
  col+=vec3(1.,.62,.50)*(pow(max(dot(r,l),0.),40.)*.35+smoothstep(.955,.985,dot(r,l))*.85)*mix(1.,.10,smoothstep(.025,.07,-d))+vec3(1.,.16,.10)*pow(1.-n.z,3.)*.12;
  col*=1.-dot(c,c)*.7;col=mix(sc,aces(col*1.15),k);}
 col=mix(col*12.92,1.055*pow(max(col,0.),vec3(1./2.4))-.055,step(.0031308,col));
 col+=(fract(52.9829189*fract(dot(gl_FragCoord.xy+floor(uT*24.)*5.588,vec2(.06711056,.00583715))))+fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233))+floor(uT*24.))*43758.5453)-1.)*.022*(1.-.4*col.g);gl_FragColor=vec4(col,1.);}`,{uS:{value:rt.texture},uT,uB:{value:0},uD:{value:0},uAsp:{value:1},uE:{value:1},uPx:{value:new T.Vector2()}});

let q=Math.min(devicePixelRatio||1,small?1.5:1.6),W=0,H=0;
const size=()=>{W=innerWidth;H=innerHeight;R.setPixelRatio(q);R.setSize(W,H,false);const w=Math.round(W*q),h=Math.round(H*q);rt.setSize(w,h);bloom.setSize(w>>1,h>>1);fin.uniforms.uAsp.value=W/H;fin.uniforms.uPx.value.set(1/w,1/h);cam.aspect=W/H;drops.material.uniforms.uH.value=h*1.4};
size();addEventListener('resize',size);
let mx=0,my=0,ax=0,ay=0;if(!calm)addEventListener('pointermove',e=>{if(e.pointerType!='touch'){mx=e.clientX/W*2-1;my=e.clientY/H*2-1}});

// ---------- frame ----------
const hero=$('hero'),orbEl=$('orb');let cur=null,curB=0,last=performance.now(),slow=0,frames=0,first=true;
const look=V(0,0,0),deg=Math.PI/180;
const nearEdge=V(),nearSpot=narrow?spotB:spotA;
function place(p){
  const e=p*p*(3-2*p),pull=Math.min(2.05,Math.max(1,1.42/(W/H)))**(narrow?.92:1);
  const th=(lerp(FROM.theta,TO.theta,e)+ay*1.6*(1-.72*e))*deg,ph=(lerp(FROM.phi,TO.phi,sm(0,.92,p))+ax*4*(1-.72*e))*deg,r=lerp(FROM.r,TO.r,e)*lerp(pull,1+(pull-1)*(narrow?.72:.45),e);
  look.set(...FROM.look).lerp(V(...TO.look),e);
  // orb axes -> world: z is up, y points from the sea to the viewer, x points left along the shore
  cam.position.set(look.x-r*Math.sin(th)*Math.cos(ph),look.y+r*Math.cos(th),look.z+r*Math.sin(th)*Math.sin(ph));cam.up.set(0,1,0);
  cam.fov=lerp(FROM.fov,TO.fov,e);cam.updateProjectionMatrix();
  look.x+=narrow?lerp(1.68,.23,e):.45*e;
  cam.lookAt(look);
  // As the orbit descends, keep the nearer sunbather above the bottom edge.
  cam.updateMatrixWorld();
  nearEdge.set(nearSpot.x,.6,nearSpot.z+(narrow?.68:.36)).applyMatrix4(cam.matrixWorldInverse);
  const pitch=Math.atan2(-nearEdge.y,-nearEdge.z)-Math.atan(.83*Math.tan(cam.fov*deg/2));
  cam.rotateX(-Math.max(narrow?.032*e:0,pitch));
  orb(th,ph,r);fin.uniforms.uE.value=lerp(1.12,.70,sm(.3,1,p));
}
// camera stops inside the cabin: [x, height above desk, z] -> looks at [x, height, z]; w is the paper width that must fit on narrow screens
const STOPS=[narrow?{p:[-.12,.80,.44],l:[.10,.28,-1.5],f:68}:{p:[-.42,.70,.42],l:[.30,.47,-1.5],f:62},{p:[0,.66,-.30],l:[0,.0,-1.02],f:50,w:.50},narrow?{p:[-.375,.215,-.590],l:[-.380,.016,-.735],f:42,w:.185}:{p:[-.392,.225,-.560],l:[-.398,.016,-.695],f:42,w:.17},{p:[-.1785,.20,-.90],l:[-.1785,.012,DZ-.040],f:40,w:.115},{p:[-.125,.385,-.875],l:[-.125,.01,DZ],f:42,w:.226},{p:[.125,.385,-.875],l:[.125,.01,DZ],f:42,w:.226},{p:[0,.60,-.50],l:[0,.06,-1.02],f:46,w:.50}];
const va=V(0,0,0),vb=V(0,0,0),vc=V(0,0,0),vd=V(0,0,0);
const stop=(s,p,l)=>{l.set(s.l[0],roomY+s.l[1],s.l[2]);p.set(s.p[0],roomY+s.p[1],s.p[2]);if(s.w){const need=s.w/2/Math.tan(s.f/2*deg)/(W/H),d=p.distanceTo(l);if(need>d)p.sub(l).multiplyScalar(need/d).add(l)}};
function inside(p){
  const n=STOPS.length-1,u=Math.min(n-1e-4,p*n),i=Math.floor(u),e=sm(.14,.86,u-i),a=STOPS[i],b=STOPS[i+1];stop(a,va,vb);stop(b,vc,vd);
  va.lerp(vc,e);vb.lerp(vd,e);const d=va.distanceTo(vb);va.x+=ax*.05*d;va.z+=ay*.03*d;
  cam.fov=lerp(a.f,b.f,e);cam.updateProjectionMatrix();cam.position.copy(room.localToWorld(va));cam.up.set(0,1,0).transformDirection(room.matrixWorld);cam.lookAt(room.localToWorld(vb));fin.uniforms.uE.value=.80;
}
// ---------- radio: click it, or use the button ----------
const lb=$('lamp'),click2=()=>{const u=deskLamp.userData;u.on=!u.on;lb.setAttribute('aria-pressed',u.on);lb.textContent=u.on?'Turn lamp off':'Turn lamp on'};lb.addEventListener('click',click2);
let snd=null,lv=0;const rb=$('radio'),ray=new T.Raycaster(),RSTOP=2;
const flip=()=>{try{snd=snd||radioSound()}catch(e){rb.textContent='Sound is not available';return}const on=snd.toggle();rb.setAttribute('aria-pressed',on);rb.textContent=on?'Turn radio off':'Turn radio on'};
rb.addEventListener('click',flip);
$('file').addEventListener('click',e=>{if(e.target.closest('button')||curD<.6)return;ray.setFromCamera(new T.Vector2(e.clientX/W*2-1,1-e.clientY/H*2),cam);if(ray.intersectObject(radio,true).length)flip();else if(ray.intersectObject(deskLamp,true).length)click2()});
function crackle(now){
  const on=!!snd&&snd.on,near=Math.max(0,1-Math.abs(curF*(STOPS.length-1)-RSTOP)/3.2),out=foot.getBoundingClientRect().top/H;     // loudest when the camera is right over it
  if(snd)snd.volume(document.hidden?0:curD*(.30+.70*near)*Math.min(1,Math.max(0,out)));
  lv=on?snd.level():0;radio.userData.update(now/1000,lv,on);
  if(!calm){radio.rotation.z=lv>.5?(Math.random()-.5)*.010*lv:0;radio.position.x=-.385+(lv>.5?(Math.random()-.5)*.0009*lv:0)}
}
document.addEventListener('visibilitychange',()=>{if(snd&&document.hidden)snd.volume(0)});
let curF=0,curD=0;const fileEl=$('file'),foot=document.querySelector('footer');
function frame(now){
  requestAnimationFrame(frame);const dt=Math.min(.1,(now-last)/1000);last=now;tick(now);
  if(!calm||first)uT.value+=calm?6:dt;skyMat.uniforms.uT.value=uT.value;
  const end=hero.offsetHeight/H-BLOOD.cover+.35,sy=scrollY/H,tp=Math.min(1,Math.max(0,sy/(end-.1))),tb=Math.min(1,Math.max(0,(sy-end)/BLOOD.cover));
  const k=calm||cur===null?1:1-Math.exp(-dt*4.2);cur=cur===null?tp:cur+(tp-cur)*k;curB+=(tb-curB)*(calm||first?1:1-Math.exp(-dt*7));
  ax+=(mx-ax)*Math.min(1,dt*2.6);ay+=(my-ay)*Math.min(1,dt*2.6);
  const ft=fileEl.offsetTop,hold=(BLOOD.drain-.9)*H,fs=fileEl.offsetHeight-H-hold,tf=Math.min(1,Math.max(0,(scrollY-ft-hold*.8)/fs)),td=Math.min(1,Math.max(0,(scrollY-ft+H*.9)/(H*BLOOD.drain)));
  curF+=(tf-curF)*(calm||first?1:1-Math.exp(-dt*4.2));curD+=(td-curD)*(calm||first?1:1-Math.exp(-dt*7));if(td==1&&curD>.995)curD=1;if(td==0&&curD<.005)curD=0;
  orbEl.style.opacity=1-sm(.0,.2,curB);
  if((curB<.985||curD>0)&&foot.getBoundingClientRect().top>0){
    if(guardFig&&!calm){guardFig.rotation.z=.008*Math.sin(uT.value*.55);guardFig.rotation.y=2.35+.16*Math.sin(uT.value*.21)}
  if(curD>0){deskLamp.userData.update(dt);inside(curF);crackle(now)}else place(cur);const t=uT.value;boat.position.y=.10+.13*Math.sin(t*.9)+.06*Math.sin(t*1.7+1);boat.rotation.set(.045*Math.sin(t*.8+.6),boat.userData.y+.05*Math.sin(t*.13),.035*Math.sin(t*1.05));
    play(t,dt);
    if(first){sun.shadow.autoUpdate=false;sun.shadow.needsUpdate=true}
    R.setRenderTarget(rt);R.render(S,cam);bloom.render(R,null,rt,dt,false);
  }
  if(snd&&(curD<=0||foot.getBoundingClientRect().top<=0))snd.volume(0);
  fin.uniforms.uB.value=curB;fin.uniforms.uD.value=curD;pass(fin,null);
  if(first){first=false;pour.done()}
  // ease the resolution down on slower graphics chips
  if(++frames>40&&!window.__still){slow=slow*.95+dt*.05;if(slow>.030&&q>.7&&frames%45==0){q=Math.max(.7,q*.85);size()}}
  window.__f=(window.__f||0)+1;
}
requestAnimationFrame(frame);
}
main().catch(e=>{console.error(e);$('fail').style.display='block';$('fail').textContent='The beach could not load. Refresh to try again.';$('load').remove()});
