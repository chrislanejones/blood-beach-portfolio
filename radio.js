// The two-way radio on the desk: the model, its worn textures, and a small synthesiser for the static.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

export function buildRadio(rnd,aniso){
  const G=new T.Group(),W=.066,H=.036,L=.158,px=7000,cw=Math.round(W*px),ch=Math.round(L*px);
  const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')]};
  const tx=(c,srgb=true)=>{const t=new T.CanvasTexture(c);if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=aniso;return t};
  // colour, height and gloss are drawn together so dents, print and scratches line up
  const [c,g]=mk(cw,ch),[b,h]=mk(cw,ch),[r,q]=mk(cw,ch);
  g.fillStyle='#1d1b1c';g.fillRect(0,0,cw,ch);h.fillStyle='#808080';h.fillRect(0,0,cw,ch);q.fillStyle='#a8a8a8';q.fillRect(0,0,cw,ch);
  for(let i=0;i<26000;i++){const x=rnd()*cw,y=rnd()*ch,v=rnd()>.5;g.fillStyle=v?'#ffffff09':'#00000022';g.fillRect(x,y,2,2);h.fillStyle=v?'#ffffff16':'#00000016';h.fillRect(x,y,2,2)}   // moulded grain
  const rr=(k,x,y,w,e,o)=>{k.beginPath();k.roundRect(x,y,w,e,o);k.fill()};
  // face panel
  g.fillStyle='#131213';rr(g,34,40,cw-68,ch-80,34);h.fillStyle='#6a6a6a';rr(h,34,40,cw-68,ch-80,34);
  // speaker grille
  for(let y=0;y<13;y++)for(let x=0;x<13;x++){const X=74+x*26.2,Y=555+y*26.2,d=Math.hypot(x-6,y-6);if(d>6.6)continue;g.fillStyle='#020202';h.fillStyle='#000';for(const k of[g,h]){k.beginPath();k.arc(X,Y,8.2,0,7);k.fill()}g.strokeStyle='#4a4543';g.lineWidth=1.6;g.beginPath();g.arc(X,Y,8.6,.4,2.4);g.stroke()}
  // print
  g.fillStyle='#d9d0c3';g.textAlign='center';g.font='900 38px "Big Shoulders Display",Impact,sans-serif';g.fillText('COASTAL 2',cw/2,528);
  g.fillStyle='#a3170f';g.fillRect(74,934,cw-148,34);g.fillStyle='#f1e2cd';g.font='800 25px "Big Shoulders Display",Impact,sans-serif';g.fillText('LIFEGUARD TOWER 17',cw/2,960);
  // scratches: bright hairlines, a few deep gouges, and rubbed corners
  const scr=(n,len,w,a)=>{for(let i=0;i<n;i++){const x=rnd()*cw,y=rnd()*ch,an=rnd()<.7?-.9+rnd()*.5:rnd()*6.3,l=len*(.3+rnd()),dx=Math.cos(an)*l,dy=Math.sin(an)*l,bx=(rnd()-.5)*l*.25;
    for(const[k,s]of[[g,`rgba(196,184,172,${a*(.4+rnd()*.6)})`],[h,`rgba(0,0,0,${a})`],[q,`rgba(70,70,70,${a})`]]){k.strokeStyle=s;k.lineWidth=w*(.5+rnd()*.7);k.lineCap='round';k.beginPath();k.moveTo(x,y);k.quadraticCurveTo(x+dx/2+bx,y+dy/2-bx,x+dx,y+dy);k.stroke()}}};
  scr(260,80,1.3,.42);scr(70,160,2,.60);scr(14,220,4,.95);
  for(const[X,Y]of[[0,0],[cw,0],[0,ch],[cw,ch]])for(let i=0;i<330;i++){const a=rnd()*6.3,d=Math.pow(rnd(),1.8)*74;g.fillStyle=`rgba(${rnd()>.35?'150,140,132':'92,84,80'},${.5*(1-d/80)})`;g.fillRect(X+Math.cos(a)*d,Y+Math.sin(a)*d,2+rnd()*6,1+rnd()*4)}
  for(let i=0;i<8;i++){const X=rnd()*cw,Y=rnd()*ch,R=30+rnd()*50,e=q.createRadialGradient(X,Y,0,X,Y,R);e.addColorStop(0,'#50505066');e.addColorStop(1,'#50505000');q.fillStyle=e;q.fillRect(X-R,Y-R,R*2,R*2)}   // thumb grease
  for(let i=0;i<700;i++){g.fillStyle=`rgba(214,164,112,${rnd()*.5})`;g.fillRect(rnd()*cw,ch-Math.pow(rnd(),2)*ch*.6,1+rnd()*2,1+rnd()*2)}                                                         // sand
  const std=o=>new T.MeshStandardMaterial(o),phys=o=>new T.MeshPhysicalMaterial(o);
  const add=(m,mat,x,y,z,p=G)=>{const o=new T.Mesh(m,mat);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o};
  const shell=std({color:0x1c1a1b,roughness:.62}),rubber=std({color:0x0d0c0d,roughness:.85}),worn=std({color:0x6d6560,roughness:.42,metalness:.75});
  add(new RoundedBoxGeometry(W,H,L,6,.0075),shell,0,0,0);
  const face=new T.PlaneGeometry(W-.009,L-.009).rotateX(-Math.PI/2);
  add(face,std({map:tx(c),bumpMap:tx(b,false),bumpScale:2.2,roughnessMap:tx(r,false),roughness:.95}),0,H/2+.0002,0);
  for(const s of[1,-1]){for(let i=0;i<7;i++)add(new RoundedBoxGeometry(.0022,.018,.0045,2,.0009),rubber,s*(W/2+.0004),0,.016+i*.0085)}              // side grips
  add(new RoundedBoxGeometry(.004,.017,.034,3,.0018),rubber,-W/2-.0012,.001,-.030);add(new RoundedBoxGeometry(.0035,.012,.012,3,.0015),std({color:0xb0200f,roughness:.5}),-W/2-.001,.001,-.056);   // talk button, alarm button
  // screen under a scratched window
  const [lc,lg]=mk(384,176),lt=tx(lc);add(new RoundedBoxGeometry(.049,.003,.026,3,.0014),rubber,0,H/2+.0008,-.046);
  const lcd=new T.Mesh(new T.PlaneGeometry(.044,.0202).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:lt}));lcd.position.set(0,H/2+.00245,-.046);G.add(lcd);
  const gl=add(new T.PlaneGeometry(.044,.0202).rotateX(-Math.PI/2),phys({color:0x000000,transparent:true,opacity:.16,roughness:.12,clearcoat:1}),0,H/2+.0027,-.046);gl.castShadow=false;
  // keys
  const kg=new RoundedBoxGeometry(.0105,.0032,.0062,3,.0013),kl=['MENU','UP','SCAN','SQL','DOWN','LOCK'];
  kl.forEach((l,i)=>{const X=(i%3-1)*.0152,Z=-.0245+Math.floor(i/3)*.0088;add(kg,rubber,X,H/2+.0014,Z);const[k,e]=mk(96,56);e.fillStyle='#0d0c0d';e.fillRect(0,0,96,56);e.fillStyle=i==2?'#ff7a3a':'#d8cec0';e.font='800 32px "Big Shoulders Display",Impact,sans-serif';e.textAlign='center';e.fillText(l,48,40);const p=add(new T.PlaneGeometry(.0085,.0046).rotateX(-Math.PI/2),std({map:tx(k),roughness:.8}),X,H/2+.00305,Z);p.castShadow=false});
  // top: ribbed knobs, light, stubby antenna with a coil, battery latch
  const knob=(x,rad,len)=>{const k=add(new T.CylinderGeometry(rad,rad*1.05,len,28),rubber,x,.001,-L/2-len/2+.001);k.rotation.x=Math.PI/2;for(let i=0;i<18;i++){const a=i/18*6.2832;add(new T.BoxGeometry(.0011,len*.86,.0011),rubber,Math.cos(a)*rad*1.03,0,Math.sin(a)*rad*1.03,k)}add(new T.CylinderGeometry(rad*.8,rad*.8,.0008,24),worn,0,-len/2-.0003,0,k);return k};
  const volume=knob(-.018,.0068,.013);knob(.0005,.0056,.010);
  const mast=add(new T.CylinderGeometry(.0056,.0072,.016,24),rubber,.021,.001,-L/2-.007);mast.rotation.x=Math.PI/2;
  const rod=add(new T.CylinderGeometry(.0036,.0050,.118,20),rubber,.021,.001,-L/2-.073);rod.rotation.x=-Math.PI/2;for(let i=0;i<30;i++){const o=add(new T.TorusGeometry(.00485-i*.000042,.00052,6,20),rubber,.021,.001,-L/2-.018-i*.0034);o.castShadow=false}add(new T.SphereGeometry(.0039,16,12),worn,.021,.001,-L/2-.132);
  const led=new T.Mesh(new T.SphereGeometry(.0021,14,10),new T.MeshBasicMaterial());led.position.set(.0245,H/2+.0008,-.066);G.add(led);
  for(const s of[1,-1])for(const z of[-.071,.071]){const k=add(new T.CylinderGeometry(.0019,.0019,.0009,16),worn,s*.0265,H/2+.0004,z);add(new T.BoxGeometry(.0028,.0004,.0005),rubber,0,.0005,0,k)}
  // wrist cord
  add(new T.TubeGeometry(new T.CatmullRomCurve3([[-.031,-.004,.070],[-.046,-.012,.088],[-.052,-.0165,.118],[-.030,-.0165,.142],[-.008,-.0165,.128],[-.016,-.0165,.100],[-.030,-.010,.080],[-.030,-.004,.071]].map(p=>new T.Vector3(...p))),90,.0014,8),std({color:0xa3170f,roughness:.95}),0,0,0);
  let last=-1;const base=G.position;
  G.userData.update=(t,lv,on)=>{                                                             // lv: 0..1, how loud the static is right now
    led.material.color.setRGB(on?.5+lv*3:.35,on?.03+lv*.18:.05,.03);volume.rotation.y=on?-1.9:0;
    const f=Math.floor(t*11);if(f===last)return;last=f;
    lg.fillStyle=on?`rgb(${172+lv*34|0},${78+lv*26|0},20)`:'#5b2a10';lg.fillRect(0,0,384,176);lg.fillStyle='#1b0903';const j=lv>.45?(Math.random()-.5)*16*lv:0;
    lg.font='700 76px "Courier Prime",monospace';lg.textAlign='left';lg.fillText(on?(lv>.62?(156+Math.random()*7).toFixed(3):'156.007'):'  OFF',18+j,104);lg.font='700 30px "Courier Prime",monospace';lg.fillText(on?'CH 07':'',18+j,36);
    for(let i=0;i<9;i++){lg.globalAlpha=on&&i/9<lv?1:.16;lg.fillRect(20+i*39,128,30,28)}lg.globalAlpha=1;
    if(on)for(let i=0;i<lv*9;i++){lg.fillStyle=Math.random()>.5?'#1b0903aa':'#ffd9a066';lg.fillRect(0,Math.random()*176,384,1+Math.random()*7*lv)}
    lt.needsUpdate=true};
  return G}

// ---- sound: nothing is recorded, it is all generated ----
export function radioSound(){
  const A=new (self.AudioContext||self.webkitAudioContext)(),now=()=>A.currentTime,sr=A.sampleRate;
  const buf=(s,f)=>{const b=A.createBuffer(1,sr*s,sr),d=b.getChannelData(0);f(d);return b};
  const loop=b=>{const s=A.createBufferSource();s.buffer=b;s.loop=true;s.start(0,Math.random()*b.duration);return s};
  const fil=(t,f,q=1)=>{const n=A.createBiquadFilter();n.type=t;n.frequency.value=f;n.Q.value=q;return n},gain=v=>{const n=A.createGain();n.gain.value=v;return n};
  const chain=(...n)=>{n.reduce((a,b)=>(a.connect(b),b));return n[n.length-1]};
  const white=buf(5,d=>{for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1});
  const crack=buf(7,d=>{for(let i=0;i<d.length;){i+=Math.floor(-Math.log(1-Math.random())*sr*.05);const a=Math.pow(Math.random(),3)*1.6,l=20+Math.random()*160;for(let k=0;k<l&&i+k<d.length;k++)d[i+k]+=(Math.random()*2-1)*a*Math.exp(-k/l*5)}});
  const click=buf(.012,d=>{for(let i=0;i<d.length;i++)d[i]=Math.sin(i/sr*6.283*900)*Math.exp(-i/d.length*7)});
  // everything goes through a small, overdriven speaker
  const speaker=gain(1),drive=A.createWaveShaper();drive.curve=Float32Array.from({length:1024},(_,i)=>Math.tanh((i/512-1)*2.6));
  const master=gain(0),meter=A.createAnalyser();meter.fftSize=512;chain(speaker,fil('highpass',380,.8),fil('peaking',1700,.9),drive,fil('lowpass',3600,.8),master,A.destination);drive.connect(meter);
  const hiss=gain(.05);chain(loop(white),hiss,speaker);chain(loop(crack),gain(.55),speaker);
  const sweep=fil('bandpass',1500,7),scr=gain(0);chain(loop(white),sweep,scr,speaker);
  // chatter: a buzzing throat through moving vowels, too broken up to make out
  const throat=A.createOscillator();throat.type='sawtooth';throat.frequency.value=118;throat.start();const talk=gain(0),f1=fil('bandpass',520,6),f2=fil('bandpass',1500,8);throat.connect(f1).connect(talk);throat.connect(f2).connect(talk);talk.connect(speaker);
  const beep=(f,t,l,v=.09)=>{const o=A.createOscillator(),g=gain(0);o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.006);g.gain.setValueAtTime(v,t+l-.01);g.gain.linearRampToValueAtTime(0,t+l);chain(o,g,speaker);o.start(t);o.stop(t+l+.02)};
  const R=(a,b)=>a+Math.random()*(b-a),set=(p,v,t,c=.012)=>p.setTargetAtTime(v,t,c);
  // squelch: a contact click, then a burst of open-channel noise that snaps shut
  const live=new Set(),squelch=(t,l,v=1)=>{const n=A.createBufferSource(),p=fil('bandpass',2600,.9),g=gain(0),k=A.createBufferSource(),kg=gain(.9*v);n.buffer=white;k.buffer=click;
    p.frequency.setValueAtTime(3300,t);p.frequency.exponentialRampToValueAtTime(1500,t+l);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(1.9*v,t+.003);g.gain.setTargetAtTime(1.05*v,t+.012,.03);g.gain.setValueAtTime(1.05*v,t+l);g.gain.linearRampToValueAtTime(0,t+l+.004);
    chain(n,p,g,speaker);chain(k,kg,speaker);n.start(t,Math.random()*4);n.stop(t+l+.02);k.start(t);for(const x of[n,k]){live.add(x);x.onended=()=>live.delete(x)}
    const c=A.createBufferSource();c.buffer=click;chain(c,gain(.6*v),speaker);c.start(t+l);live.add(c);c.onended=()=>live.delete(c)};
  let on=false,timer=0;
  const scratch=(t,l)=>{const e=t+l;while(t<e){const s=R(.03,.13);set(sweep.frequency,R(500,3400),t,.02);set(sweep.Q,R(3,14),t);set(scr.gain,Math.random()<.25?0:R(.5,2.2),t,.005);t+=s}set(scr.gain,0,e,.02)};
  const speak=(t,l)=>{const e=t+l;while(t<e){const s=R(.07,.2);set(throat.frequency,R(96,150),t,.03);set(f1.frequency,R(320,820),t,.025);set(f2.frequency,R(950,2300),t,.025);set(talk.gain,Math.random()<.2?0:R(.5,1.5),t,.012);t+=s}set(talk.gain,0,e,.02)};
  const next=()=>{if(!on)return;const t=now()+.03,k=Math.random();let l;
    if(k<.42){l=R(1.3,3);set(hiss.gain,R(.26,.4),t,.004);scratch(t+R(.05,.2),R(.2,.6));speak(t+.35,l-.6);if(Math.random()<.5)scratch(t+l*.55,R(.15,.4));squelch(t,R(.09,.17));beep(1250,t+l-.12,.07);squelch(t+l,R(.16,.34));set(hiss.gain,.05,t+l,.004);l+=.35}
    else if(k<.75){l=R(.4,1.3);set(hiss.gain,R(.18,.34),t,.006);scratch(t,l);set(hiss.gain,.05,t+l,.03)}
    else{l=0;for(let i=0,n=1+Math.floor(Math.random()*3);i<n;i++){const d=R(.05,.2);squelch(t+l,d,R(.6,1));l+=d+R(.06,.16)}}
    timer=setTimeout(next,(l+R(.3,2.2))*1000)};
  const wave=new Float32Array(512);let lv=0;
  return{get on(){return on},
    toggle(){on=!on;clearTimeout(timer);if(on){A.resume();beep(880,now()+.05,.06);beep(1320,now()+.13,.06);squelch(now()+.24,.3);timer=setTimeout(next,800)}else{for(const p of[scr.gain,talk.gain]){p.cancelScheduledValues(now());set(p,0,now())}for(const x of live)try{x.stop()}catch(e){}set(master.gain,0,now(),.02)}return on},
    volume(v){set(master.gain,on?v*.42:0,now(),.08)},
    level(){if(!on)return 0;meter.getFloatTimeDomainData(wave);let s=0;for(const x of wave)s+=x*x;const e=Math.min(1,Math.sqrt(s/512)*1.5);lv=e>lv?e:lv*.88+e*.12;return lv}}}
