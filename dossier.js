// The case file. Edit the words here; they are drawn on the paper and also read out by screen readers.
export const FILE={
  dept:'Coastal County Police Department',caseNo:'26-0017-B',
  offense:'Suspicious disappearance',victim:'Legacy Code, age 14',
  alias:'Forward Deployed Developer',
  facts:[['Last seen','On site, "just fixing one small thing"'],['Known tools','UX, UI, code, coffee'],['Flight risk','Ships on Fridays']],
  narrative:'Victim was old, slow and feared by everyone. A fresh mound, a shovel and broken eyeglasses were found on the beach. Three witnesses gave the same statement:',
  verdict:['Subject is a','F_____G GOOD','DEVELOPER.'],
  evidence:[['Shovel, backyard size','Standing in the mound','Bagged'],['Eyeglasses, one lens cracked','In sand, right of the mound','Bagged'],['Beer bottles','Between two towels','Empty'],['Message in the sand','Reads like a job title','Photographed'],['One product, shipped','Running in production','Tests green']],
  finding:'No body found. The users say everything works now.'
};
const T='"Special Elite","Courier New",monospace',M='"Courier Prime","Courier New",monospace',H='"Caveat",cursive',F='Arial,Helvetica,sans-serif';
export const fonts=()=>Promise.allSettled(['40px "Special Elite"','700 40px "Courier Prime"','400 40px "Courier Prime"','700 40px Caveat'].map(f=>document.fonts.load(f)));
function sheet(rnd,seed){
  const c=document.createElement('canvas');c.width=1536;c.height=1991;const g=c.getContext('2d');g.fillStyle='#f1ece0';g.fillRect(0,0,1536,1991);
  for(let i=0;i<9000;i++){g.fillStyle=rnd()>.5?'#ffffff14':'#6a3a1812';g.fillRect(rnd()*1536,rnd()*1991,1+rnd()*5,1+rnd()*2)}
  const e=g.createLinearGradient(0,0,1536,0);e.addColorStop(0,'#8a4a2040');e.addColorStop(.05,'#8a4a2000');e.addColorStop(.95,'#8a4a2000');e.addColorStop(1,'#8a4a2038');g.fillStyle=e;g.fillRect(0,0,1536,1991);
  g.fillStyle='#4a2a1838';g.fillRect(0,663,1536,3);g.fillRect(0,1327,1536,3);                        // folds
  g.fillStyle='#231a18';g.textBaseline='alphabetic';
  const type=(t,x,y,s,f=T)=>{g.font=`${s}px ${f}`;for(const ch of t){g.globalAlpha=.80+rnd()*.2;g.fillText(ch,x,y+(rnd()-.5)*2.2);x+=g.measureText(ch).width}g.globalAlpha=1;return x};
  const wrap=(t,x,y,s,w,lh,f=T)=>{g.font=`${s}px ${f}`;let l='';for(const k of t.split(' ')){if(g.measureText(l+k).width>w){type(l,x,y,s,f);y+=lh;l=''}l+=k+' '}type(l,x,y,s,f);return y+lh};
  const stamp=(t,x,y,s,a,col='#b3120f')=>{g.save();g.translate(x,y);g.rotate(a);g.font=`700 ${s}px ${M}`;const w=g.measureText(t).width;g.globalAlpha=.86;g.globalCompositeOperation='multiply';g.strokeStyle=g.fillStyle=col;g.lineWidth=s*.09;g.strokeRect(-w/2-s*.35,-s*.72,w+s*.7,s*1.2);g.lineWidth=s*.03;g.strokeRect(-w/2-s*.2,-s*.58,w+s*.4,s*.92);g.fillText(t,-w/2,s*.24);g.restore();
    g.fillStyle='#f1ece0';for(let i=0;i<s*2.2;i++){g.globalAlpha=.5;g.fillRect(x+(rnd()-.5)*w*1.2,y+(rnd()-.5)*s*1.5,1+rnd()*5,1+rnd()*3)}g.globalAlpha=1;g.fillStyle='#231a18'};
  const bar=(x,y,w,h)=>{g.save();g.fillStyle='#120d0e';g.beginPath();g.moveTo(x,y+3);g.lineTo(x+w,y-2);g.lineTo(x+w+4,y+h);g.lineTo(x-3,y+h+3);g.fill();g.restore()};
  // printed form: ruled box, small printed label, typed answer
  const print=(t,x,y,s,w=700)=>{g.font=`${w} ${s}px ${F}`;g.fillText(t,x,y);return x+g.measureText(t).width};
  const box=(l,x,y,w,h)=>{g.strokeStyle='#231a18';g.lineWidth=3;g.strokeRect(x,y,w,h);if(l)print(l,x+14,y+34,27,400)};
  const tick=(l,x,y,on)=>{g.lineWidth=4;g.strokeStyle='#231a18';g.strokeRect(x,y-34,38,38);if(on){g.strokeStyle='#1c2a55';g.lineWidth=8;g.lineCap='round';g.beginPath();g.moveTo(x-4,y-38);g.lineTo(x+44,y+8);g.moveTo(x+42,y-40);g.lineTo(x-2,y+6);g.stroke()}return print(l,x+56,y,36,400)+44};
  const badge=(x,y,r)=>{g.save();g.translate(x,y);g.fillStyle='#1d2b52';g.beginPath();for(let i=0;i<14;i++){const q=i%2?r*.74:r,a=i*Math.PI/7-Math.PI/2;g.lineTo(Math.cos(a)*q,Math.sin(a)*q)}g.fill();g.strokeStyle='#f1ece0';g.lineWidth=4;g.beginPath();g.arc(0,0,r*.60,0,7);g.stroke();g.fillStyle='#f1ece0';g.beginPath();for(let i=0;i<10;i++){const q=i%2?r*.18:r*.44,a=i*Math.PI/5-Math.PI/2;g.lineTo(Math.cos(a)*q,Math.sin(a)*q)}g.fill();g.restore()};
  const head=(title,page)=>{badge(118,128,78);print(FILE.dept,222,98,43);print(title,222,184,70);box('Case number',1150,52,316,104);type(FILE.caseNo,1166,136,46,M);print(page,1290,206,28,400);g.fillRect(40,226,1456,8)};
  return{c,g,type,wrap,stamp,bar,print,box,tick,head};
}
export function pageOne(rnd){
  const p=sheet(rnd),{g,type,wrap,bar,print,box,head}=p;head('Incident report','Page 1 of 2');
  const X=770,W=726;let y=262;const row=(l,v,h)=>{box(l,X,y,W,h);if(v)wrap(v,X+16,y+84,45,W-30,48,M);y+=h};
  row('Offense',FILE.offense,112);row('Victim',FILE.victim,112);
  box('Person of interest',X,y,W,120);bar(X+18,y+50,470,52);y+=120;
  row('Also known as',FILE.alias,160);for(const[k,v]of FILE.facts)row(k,v,v.length>26?160:112);
  g.fillStyle='#1d2b52';g.fillRect(40,1206,1456,54);g.fillStyle='#f1ece0';print('Officer narrative',60,1245,36);g.fillStyle='#231a18';g.strokeRect(40,1206,1456,730);
  wrap(FILE.narrative,70,1320,42,1390,54,M);
  type(FILE.verdict[0],70,1555,70);let x=type('F',70,1665,108);bar(x+4,1586,290,84);type('G GOOD',x+308,1665,108);type(FILE.verdict[2],70,1778,108);
  g.save();g.translate(985,1735);g.rotate(-.07);g.fillStyle=g.strokeStyle='#1c2a55';g.font=`700 92px ${H}`;g.fillText('can confirm!!',0,0);g.lineWidth=5;g.beginPath();g.moveTo(4,20);g.quadraticCurveTo(180,4,400,24);g.stroke();g.restore();
  print('Reporting officer: Tower 17',70,1895,32,400);print('Time: dusk',1240,1895,32,400);
  return p.c}
export function pageTwo(rnd){
  const p=sheet(rnd),{g,type,wrap,stamp,print,box,tick,head}=p;head('Evidence record','Page 2 of 2');
  g.fillStyle='#1d2b52';g.fillRect(40,262,1456,58);g.fillStyle='#f1ece0';print('Item',58,303,32);print('Description and where found',170,303,32);print('Status',1130,303,32);g.fillStyle='#231a18';
  let y=320;FILE.evidence.forEach(([a,b,c],i)=>{box('',40,y,1456,146);g.fillRect(148,y,3,146);g.fillRect(1108,y,3,146);type(String(i+1),78,y+92,62,M);type(a,170,y+62,48,M);type(b,170,y+116,38,M);type(c,1128,y+88,44,M);y+=146});
  // fingerprints
  print('Fingerprints, right hand',40,1112,34);['Thumb','Index','Middle','Ring','Little'].forEach((l,i)=>{const x=40+i*291.2;box(l,x,1132,291.2,290);g.save();g.beginPath();g.ellipse(x+146,1296,72+(i?0:14),104,0,0,7);g.clip();g.strokeStyle='#231a18';g.lineWidth=5.5;
    const cx=x+146+(rnd()-.5)*18,cy=1300+(rnd()-.5)*22,sk=(rnd()-.5)*.6,f=rnd()*6;for(let r=6;r<230;r+=11){g.globalAlpha=.55+rnd()*.35;g.beginPath();for(let a=0;a<=6.4;a+=.12){const q=r*(1+.10*Math.sin(a*2+f)+.05*Math.sin(a*5+r*.05)),d=Math.sin(a)>0?1.5:1;g.lineTo(cx+Math.cos(a)*q*.72+sk*Math.sin(a)*q*.4,cy+Math.sin(a)*q*d)}g.stroke()}
    g.fillStyle='#f1ece0';g.globalAlpha=.75;for(let k=0;k<70;k++)g.fillRect(x+60+rnd()*170,1185+rnd()*220,2+rnd()*10,2+rnd()*5);g.restore()});
  print('Finding',40,1484,34);wrap(FILE.finding,40,1546,46,1440,56,M);
  print('Recommended action',40,1692,34);let x=tick('Arrest',40,1752);x=tick('Release',x,1752);tick('Hire at once',x,1752,1);
  g.fillRect(40,1890,640,3);print('Detective signature',40,1926,28,400);g.save();g.strokeStyle='#1c2a55';g.lineWidth=7;g.lineCap=g.lineJoin='round';g.beginPath();g.moveTo(90,1878);g.bezierCurveTo(150,1770,190,1790,165,1880);g.bezierCurveTo(220,1790,250,1810,260,1872);g.bezierCurveTo(300,1815,330,1825,340,1870);g.bezierCurveTo(420,1790,380,1930,580,1838);g.stroke();g.restore();
  stamp('CASE OPEN',1130,1845,100,-.10);
  return p.c}
