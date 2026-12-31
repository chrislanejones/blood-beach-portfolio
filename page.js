// Tickers and the camera orb. The 3D scene lives in scene.js.
import {FILE} from './dossier.js';
const $=i=>document.getElementById(i),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;

// ---- edit your skills here ----
const BANDS={
  b1:['UX','UI','Prototyping','Design systems','Motion','User research','Accessibility'],
  b2:['React','TypeScript','WebGL','Node','APIs','AI agents','On-site shipping']
};
const marks={b1:'<circle cx="10" cy="10" r="8" fill="#d3261a"/>',b2:'<path d="M1 12q4.500-8 9 0t9 0" fill="none" stroke="#ffeee2" stroke-width="3" stroke-linecap="round"/>'};
const bands=Object.keys(BANDS).map((id,i)=>{
  const row=BANDS[id].map(s=>`<li>${s}<svg viewBox="0 0 20 20" aria-hidden="true">${marks[id]}</svg></li>`).join('');
  $(id).innerHTML=`<ul>${row}</ul>`+`<ul aria-hidden="true">${row}</ul>`.repeat(2);
  return{lists:[...$(id).children],dir:i?1:-1,x:0};
});
let lastY=scrollY,vel=0,prev=performance.now();
export function tick(now,visible){
  const dt=Math.min(.05,(now-prev)/1000);prev=now;
  if(!visible){lastY=scrollY;vel=0;return}
  const dy=scrollY-lastY;lastY=scrollY;vel+=(dy-vel)*.12;
  for(const b of bands){
    const w=b.lists[0].offsetWidth||1;
    b.x+=b.dir*((calm?0:70*dt)+Math.abs(vel)*.55)*(vel<-.5?-1:1);   // scrolling speeds them up, scrolling back reverses them
    b.x=((b.x%w)+w)%w;
    for(const l of b.lists)l.style.transform=`translate3d(${b.x-w}px,0,0)`;
  }
}

// ---- the case file as text, for screen readers ----
{const add=(t,s)=>{const e=document.createElement(t);e.textContent=s;$('brief').append(e)};
 add('p',`${FILE.dept}. Incident report, case ${FILE.caseNo}. Offense: ${FILE.offense}. Victim: ${FILE.victim}. Person of interest, also known as ${FILE.alias}. ${FILE.facts.map(f=>f.join(': ')).join('. ')}.`);add('p',`${FILE.narrative} Subject is a very good developer.`);for(const[i,o]of FILE.evidence.entries())add('p',`Evidence ${i+1}: ${o.join('. ')}.`);add('p',`Finding: ${FILE.finding} Recommended action: hire at once. Case open.`)}

// ---- camera orb: same axes as a textbook spherical-coordinate figure ----
const C=[88,92],S=66,pr=(x,y,z)=>[C[0]+S*(y-.5*x),C[1]+S*(.24*x*1.5-z)].map(v=>v.toFixed(1)).join(' ');
const sph=(r,t,p)=>pr(r*Math.sin(t)*Math.cos(p),r*Math.sin(t)*Math.sin(p),r*Math.cos(t));
const arc=(n,f)=>'M'+Array.from({length:n+1},(_,i)=>f(i/n)).join('L');
$('orb').innerHTML=`<defs><radialGradient id="g" cx=".38" cy=".3"><stop stop-color="#ffb08a" stop-opacity=".5"/><stop offset="1" stop-color="#7a0d12" stop-opacity=".55"/></radialGradient></defs>
<circle cx="${C[0]}" cy="${C[1]}" r="${S}" fill="url(#g)" stroke="#ffeee2" stroke-opacity=".7"/>
<g fill="none" stroke="#ffeee2" stroke-opacity=".55"><ellipse cx="${C[0]}" cy="${C[1]}" rx="${S}" ry="${S*.27}" stroke-dasharray="4 3"/><path d="M${pr(0,0,0)}L${pr(0,0,1.2)}M${pr(0,0,0)}L${pr(0,1.2,0)}M${pr(0,0,0)}L${pr(1.35,0,0)}"/></g>
<text x="${C[0]+6}" y="14">z</text><text x="${C[0]+S*1.2+2}" y="${C[1]+15}">y</text><text x="${C[0]-S*.82}" y="${C[1]+S*.68}">x</text>
<path id="oa" fill="none" stroke="#ffd9a0" stroke-width="2"/><path id="op" fill="none" stroke="#ffd9a0" stroke-width="2" stroke-opacity=".75"/>
<path id="od" fill="none" stroke="#ffeee2" stroke-dasharray="3 3" stroke-opacity=".7"/><path id="ol" stroke="#ff4a22" stroke-width="2.500"/><circle id="oc" r="5" fill="#ff4a22" stroke="#ffeee2" stroke-width="1.500"/>
<path id="rp" fill="none" d="M88 187A95 95 0 0 1 88 -3A95 95 0 0 1 88 187"/><text id="ring"><textPath href="#rp" startOffset="50%" text-anchor="middle" textLength="528">SCROLL\u2002OR PRESS\u2002PGDN</textPath></text><circle cx="88" cy="197" r="4.500" fill="#ff4a22"/>
<text class="v" id="ot" x="88" y="230" text-anchor="middle"></text><text class="v" id="of" x="88" y="249" text-anchor="middle"></text>`;
export function orb(theta,phi,r){
  const s=(i,v)=>$(i).setAttribute('d',v),R=.98,p=sph(R,theta,phi),f=sph(R*Math.sin(theta),Math.PI/2,phi);
  s('ol',`M${pr(0,0,0)}L${p}`);s('od',`M${p}L${f}L${pr(0,0,0)}`);
  s('oa',arc(16,k=>sph(.42,theta*k,phi)));s('op',arc(16,k=>sph(.36,Math.PI/2,phi*k)));
  const[x,y]=p.split(' ');$('oc').setAttribute('cx',x);$('oc').setAttribute('cy',y);
  const d=a=>(a*180/Math.PI).toFixed(0)+'°';
  $('ot').textContent=`θ ${d(theta)}   φ ${d(phi)}`;$('of').textContent=`r ${r.toFixed(1)} m`;
}
