// Skin, cloth and hair for the figures: creases, pores, fabric, light bleeding through skin, and slow breathing.
import * as T from 'three';
const N3=`float h31(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
// how deep in a crease each vertex sits, from the bend of the surface around it
export function creases(g){
  const p=g.attributes.position,n=g.attributes.normal,ix=g.index.array,c=p.count,id=new Uint32Array(c),m=new Map();
  for(let i=0;i<c;i++){const k=Math.round(p.getX(i)*4e3)+','+Math.round(p.getY(i)*4e3)+','+Math.round(p.getZ(i)*4e3);if(!m.has(k))m.set(k,i);id[i]=m.get(k)}
  let v=new Float32Array(c);const w=new Float32Array(c),E=[];
  for(let i=0;i<ix.length;i+=3)for(let k=0;k<3;k++)E.push(id[ix[i+k]],id[ix[i+(k+1)%3]]);
  for(let e=0;e<E.length;e+=2)for(const[a,b]of[[E[e],E[e+1]],[E[e+1],E[e]]]){const x=p.getX(b)-p.getX(a),y=p.getY(b)-p.getY(a),z=p.getZ(b)-p.getZ(a),l=Math.hypot(x,y,z)||1;v[a]+=(x*n.getX(a)+y*n.getY(a)+z*n.getZ(a))/l;w[a]++}
  for(let i=0;i<c;i++)if(w[i])v[i]/=w[i];
  for(let s=0;s<3;s++){const o=v.map((q,i)=>q*w[i]);for(let e=0;e<E.length;e+=2){o[E[e]]+=v[E[e+1]];o[E[e+1]]+=v[E[e]]}for(let i=0;i<c;i++)if(w[i])o[i]/=2*w[i];v=o}
  const out=new Float32Array(c);for(let i=0;i<c;i++)out[i]=Math.max(0,1-Math.max(0,v[id[i]]-.015)*5.5);
  g.setAttribute('cav',new T.BufferAttribute(out,1))}
// four triangles for every one, pushed out along the normals so outlines stay round
export function finer(g){
  const P=g.attributes.position.array,N=g.attributes.normal.array,U=g.attributes.uv.array,ix=g.index.array,c=P.length/3,mid=new Map(),p=[],n=[],u=[],out=new Uint32Array(ix.length*4);
  const m=(a,b)=>{const k=a<b?a*65536+b:b*65536+a;let r=mid.get(k);if(r!==undefined)return r;r=c+p.length/3;mid.set(k,r);let da=0,db=0;const x=[0,0,0];
    for(let i=0;i<3;i++){x[i]=(P[a*3+i]+P[b*3+i])/2;const d=(P[b*3+i]-P[a*3+i])/2;da+=d*N[a*3+i]/127;db-=d*N[b*3+i]/127}
    for(let i=0;i<3;i++)p.push(x[i]-.375*(da*N[a*3+i]+db*N[b*3+i])/127);const v=[0,1,2].map(i=>N[a*3+i]+N[b*3+i]),l=Math.hypot(...v)||1;n.push(...v.map(i=>Math.round(i/l*127)));u.push((U[a*2]+U[b*2])/2,(U[a*2+1]+U[b*2+1])/2);return r};
  for(let i=0,o=0;i<ix.length;i+=3){const a=ix[i],b=ix[i+1],d=ix[i+2],x=m(a,b),y=m(b,d),z=m(d,a);out.set([a,x,z,x,b,y,z,y,d,x,y,z],o);o+=12}
  const j=(A,e,C)=>{const r=new C(A.length+e.length);r.set(A);r.set(e,A.length);return r},h=new T.BufferGeometry();
  h.setAttribute('position',new T.BufferAttribute(j(P,p,Float32Array),3));h.setAttribute('normal',new T.BufferAttribute(j(N,n,Int8Array),3,true));h.setAttribute('uv',new T.BufferAttribute(j(U,u,Uint16Array),2,true));h.setIndex(new T.BufferAttribute(out,1));return h}
// The suits share the body mesh. Work in each posed torso's local frame
// so the fabric, highlights and silhouette all follow the same contour.
export function fitSunbather(g,reading,figure){
  const p=g.attributes.position,n=g.attributes.normal,changed=[];
  const offset=(x,y,z)=>{
    const along=reading?.76*(y-.18)+.65*(z-.409):z+.344;
    const depth=reading?-.65*(y-.18)+.76*(z-.409):y-.21;
    if(depth<-.085||depth>.065||Math.abs(along)>.12)return 0;
    const axial=along/(reading?.115:.09);
    // The striped top draws inward at the center, with a shallow seam between the cups.
    const center=reading?.057:.062;
    const cup=side=>Math.max(0,1-((x-side*center)/.084)**2-axial**2)**2;
    const seam=reading?.004*Math.max(0,1-(x/.018)**2-axial**2)**2:0;
    return ((reading?.050:.017)*(cup(1)+cup(-1))-seam)*T.MathUtils.smoothstep(depth,-.085,-.034);
  };
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    if(Math.abs(x)>.25||z<-.6||z>.57)continue;
    const d=offset(x,y,z);
    // Pull in the stretched fold between the raised arm and ribs.
    const tuck=reading?0:.032*Math.max(0,1-((x+.17)/.082)**2-((y-.112)/.092)**2-((z+.397)/.079)**2)**2;
    // Let the striped fabric follow the hips, keeping the underside on the towel.
    const hip=reading?Math.max(0,1-((Math.abs(x)-.072)/.125)**2-(z/.155)**2)**2:0;
    const lift=hip*smooth(.035,.156,y);
    if(!d&&!tuck&&!lift)continue;
    changed.push(i);
    p.setXYZ(i,x+tuck+.085*x*lift,y+(reading?-.78:1)*d+.024*lift,z+(reading?.7:0)*d);
  }
  if(reading){
    // Shape the smile in head coordinates so the cheeks follow the mouth.
    const eyes=new T.Vector3(...figure.eye),head=new T.Quaternion(...figure.headQ);
    const inverse=head.clone().invert(),point=new T.Vector3();
    for(let i=0;i<p.count;i++){
      if(p.getZ(i)<.55||p.getY(i)<.29)continue;
      point.fromBufferAttribute(p,i).sub(eyes).applyQuaternion(inverse);
      const {x,y,z}=point,side=Math.abs(x);
      if(z<-.012||y>-.012||y<-.105||side>.065)continue;
      const face=smooth(-.012,.020,z);
      const corner=face*Math.max(0,1-((side-.025)/.025)**2-((y+.061)/.035)**2)**2;
      const cheek=face*Math.max(0,1-((side-.035)/.029)**2-((y+.042)/.03)**2)**2;
      if(!corner&&!cheek)continue;
      point.x+=Math.sign(x)*.0036*corner;
      point.y+=.009*corner+.002*cheek;
      point.z+=.002*cheek-.001*corner;
      point.applyQuaternion(head).add(eyes);
      p.setXYZ(i,point.x,point.y,point.z);changed.push(i);
    }
  }
  // Rebuild just the affected normals, preserving the original UV seam shading elsewhere.
  g.deleteAttribute('normal');
  g.computeVertexNormals();
  const normal=new T.Vector3();
  for(const i of changed){
    normal.fromBufferAttribute(g.attributes.normal,i);
    n.setXYZ(i,normal.x,normal.y,normal.z);
  }
  g.setAttribute('normal',n);
}

// Cut the red top in torso space. This avoids the jagged baked-in outline
// and hard triangular shadow at the UV seam under the raised arm.
const redTop=`
  if(vO.z<-.20 && vO.z>-.545 && abs(vO.x)<.183){
    float x=abs(vO.x), z=vO.z;
    float front=smoothstep(.11,.19,vO.y);
    float strapX=.091+.015*smoothstep(.39,.50,-z);
    float strap=.008-abs(x-strapX);
    float scoop=.355+.066*smoothstep(.0,.098,x);
    float side=.332+.09*(1.-smoothstep(.087,.141,x));
    float neckline=mix(.331,min(scoop,side),front);
    float band=min(z+neckline,-.272-z-.008*front);
    float edge=max(band,min(strap,-.32-z));
    float aa=max(.0005,.55*fwidth(edge));
    float fabric=smoothstep(-aa,aa,edge);
    float trim=1.-smoothstep(.001,.002+aa,abs(edge-.004));
    vec3 base=vec3(.56,.257,.135);
    vec3 red=mix(vec3(.68,.009,.023),vec3(.95,.068,.046),trim);
    a=mix(base,red,fabric);
    clothK=fabric;
  }
`;

// All measurements below are in the reclining figure's local space.
// The top of the towel is about 12 mm above the figure origin.
const cushion={x:.018,z:-.71,w:.216,d:.153};
const smooth=(lo,hi,x)=>T.MathUtils.smoothstep(x,lo,hi);
function pillowSurface(x,z){
  const u=(x-cushion.x)/cushion.w,v=(z-cushion.z)/cushion.d;
  const edge=Math.max(0,1-u*u)*Math.max(0,1-v*v);
  const hollow=Math.exp(-((x/.086)**2+((z+.676)/.097)**2));
  const hand=Math.exp(-(((x+.12)/.066)**2+((z+.762)/.064)**2));
  const crease=.0018*Math.sin(31*u+3*v+Math.sin(u*21))*Math.abs(v)**5+.001*Math.sin(21*v-3*u)*Math.abs(u)**6;
  return .045+.058*Math.sqrt(edge)-.042*hollow-.015*hand+crease;
}

// A small stuffed beach cushion with pinched corners, woven stripes and a welt.
export function beachPillow(small){
  const group=new T.Group(),{x,z,w,d}=cushion;
  const point=(u,v,top)=>{
    const px=x+w*u*(1-.075*v**8),pz=z+d*v*(1-.10*u**8);
    const rim=Math.max(Math.abs(u),Math.abs(v));
    const seam=.045-.009*(u*v)**2+.0016*Math.sin(9*u+6*v);
    const y=top?pillowSurface(px,pz):.009;
    return new T.Vector3(px,T.MathUtils.lerp(y,seam,smooth(top?.87:.70,1,rim)),pz);
  };
  const fabric=new T.MeshPhysicalMaterial({vertexColors:true,roughness:.95,sheen:.4,sheenColor:0xfaebd6});
  const linen=new T.Color(0xfff0d5),stripe=new T.Color(0x326673),color=new T.Color();
  for(const top of [true,false]){
    const g=new T.PlaneGeometry(2,2,small?54:78,small?22:36),p=g.attributes.position;
    const colors=new T.BufferAttribute(new Float32Array(p.count*3),3);
    for(let i=0;i<p.count;i++){
      const u=p.getX(i),v=p.getY(i)*(top?-1:1),q=point(u,v,top);
      p.setXYZ(i,q.x,q.y,q.z);
      const a=Math.abs(u),band=Math.max(1-smooth(.037,.05,Math.abs(a-.74)),1-smooth(.007,.022,Math.abs(a-.835)));
      const shade=top?1-.66*Math.exp(-((q.x/.115)**2+((q.z+.665)/.11)**2))
        -.25*Math.exp(-(((q.x+.128)/.066)**2+((q.z+.758)/.052)**2)):.76;
      color.copy(linen).lerp(stripe,band).multiplyScalar(shade);
      colors.setXYZ(i,color.r,color.g,color.b);
    }
    g.setAttribute('color',colors);g.computeVertexNormals();
    group.add(new T.Mesh(g,fabric));
  }
  const rim=[];
  for(let side=0;side<4;side++)for(let i=0;i<32;i++){
    const t=i/16-1;
    rim.push(point(...[[t,-1],[1,t],[-t,1],[-1,-t]][side],true));
  }
  group.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(rim,true),160,.0023,6,true),
    new T.MeshStandardMaterial({color:0x37616b,roughness:.9})));

  group.children.forEach(m=>{m.castShadow=m.receiveShadow=true});
  return group;
}

// Rest the hand on the compressed edge, blending the lift back to the elbow.
export function restHand(g,weights){
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    if(weights.getX(i)>-.98)continue;
    const k=smooth(.58,.748,-p.getZ(i));
    p.setXYZ(i,p.getX(i)-.018*k,p.getY(i)+.0335*k,p.getZ(i));
  }
}

// Fit the grip in the same frame as the paperback, before subdivision.
export function holdBook(g,weights,{halfWidth,center,tilt}){
  const p=g.attributes.position,n=g.attributes.normal;
  const point=new T.Vector3(),axis=new T.Vector3(1,0,0),pivot=new T.Vector3(0,-.022,.012);
  for(let i=0;i<p.count;i++){
    const arm=weights.getY(i),z=p.getZ(i);
    if(!arm||z<.425)continue;
    // Ease out from the elbows to place the thumb pads just inside each edge.
    point.fromBufferAttribute(p,i).sub(center).applyAxisAngle(axis,-tilt);
    const bend=Math.atan2(Math.max(0,pivot.y-point.y),pivot.z-point.z);
    const curl=.64*bend*(1-smooth(.05,.12,Math.abs(point.x)));
    point.x+=arm*smooth(.425,.65,z)*(halfWidth-.069);
    // Turn the lower fingers under the cover without moving the thumb or index finger.
    point.sub(pivot).applyAxisAngle(axis,curl).add(pivot).applyAxisAngle(axis,tilt).add(center);
    p.setXYZ(i,point.x,point.y,point.z);
    point.fromBufferAttribute(n,i).applyAxisAngle(axis,curl);
    n.setXYZ(i,point.x,point.y,point.z);
  }
}

// Fold the underside into the hollow in the pillow, leaving the hairline fixed.
export function layHair(g){
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const tuck=smooth(-.66,-.485,z)*(1-smooth(.082,.179,y));
    const px=x*(1-.59*tuck),pz=T.MathUtils.lerp(z,-.616,tuck);
    const bed=pillowSurface(px,pz);
    p.setXYZ(i,px,Math.max(y,bed-.003)+tuck*(.006-.40*y),pz);
  }
  g.deleteAttribute('normal');
  g.computeVertexNormals();
  // Blend the normals of overlapping hair cards around the crown.
  const n=g.attributes.normal,normal=new T.Vector3(),radial=new T.Vector3(),center=new T.Vector3(0,.165,-.672);
  for(let i=0;i<p.count;i++){
    radial.fromBufferAttribute(p,i).sub(center);
    radial.z*=.67;
    normal.fromBufferAttribute(n,i);
    radial.normalize().multiplyScalar(Math.sign(normal.dot(radial)));
    normal.lerp(radial,.82*smooth(.085,.18,p.getY(i))).normalize();
    n.setXYZ(i,normal.x,normal.y,normal.z);
  }
}

// A few tapered locks break up the straight edge of the original hair cards.
// Batch the strands together and keep this variation independent of the scenery.
export function looseHair(small){
  const positions=[],colors=[],indices=[],steps=small?16:24,sides=4,count=small?20:42;
  const v=(...a)=>new T.Vector3(...a);
  for(const side of [-1,1])for(let i=0;i<count;i++){
    const jitter=Math.sin(i*57.3),wave=Math.cos(i*1.57+side);
    const t=(i+.4*jitter)/count,spread=.008*jitter,fan=.5+.5*Math.cos(17*t+side);
    const lock=(x,y,z)=>v(side*x,y,z);
    const onCloth=(x,z,h)=>lock(x,pillowSurface(side*x,z)+h,z);
    const path=new T.CatmullRomCurve3([
      lock(.025+.01*t,.245-.017*t,-.711-.042*t),
      lock(.064+.003*jitter,.219-.04*t,-.676-.048*t),
      lock(.085+.003*wave,.187-.04*t,-.63-.072*t),
      lock(.089+.009*t,.145-.02*t+.003*jitter,-.591-.094*t+.003*wave),
      lock(.092+.018*t+spread*.5,.115-.017*t+.004*wave,-.591-.103*t),
      onCloth(.106+.016*t+spread*.5,-.605-.11*t,.012+.006*fan),
      onCloth(.126+.013*t+spread,-.622-.096*t-.006*wave,.005+.003*fan),
      onCloth(.139+.016*fan+spread,-.65-.082*t+.012*jitter-.02*fan,.0015)
    ]);
    const curve=path.getSpacedPoints(steps),frame=path.computeFrenetFrames(steps,false);
    const color=new T.Color(0xc48a4c).lerp(new T.Color(0xf3c57b),.45+.32*Math.sin(i*2.7));
    const start=positions.length/3;
    for(let j=0;j<=steps;j++){
      const r=(i%5===0?.00055:.0021+.00055*jitter)*(1-.97*smooth(.7+.09*wave,1,j/steps));
      for(let k=0;k<sides;k++){
        const a=k*2*Math.PI/sides,b=start+j*sides+k,c=start+j*sides+(k+1)%sides;
        const q=curve[j].clone().addScaledVector(frame.normals[j],r*Math.cos(a)).addScaledVector(frame.binormals[j],r*Math.sin(a));
        positions.push(q.x,q.y,q.z);colors.push(color.r,color.g,color.b);
        if(j<steps)indices.push(b,c,b+sides,c,c+sides,b+sides);
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setIndex(indices);g.computeVertexNormals();
  const strands=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.77}));
  strands.castShadow=strands.receiveShadow=true;
  return strands;
}
// Long straight hair with a center part. The drape data holds combed guide curves
// for each side (u: part to nape, k points root to tip); cards slide between them.
export function longHair(m,small){
  const raw=new Int16Array(Uint8Array.from(atob(m.p),c=>c.charCodeAt(0)).buffer),group=new T.Group();
  const v=()=>new T.Vector3(),a=v(),b=v();
  const point=(sheet,u,k,out)=>{
    const x=Math.min(m.u-1.0001,Math.max(0,u*(m.u-1))),i=Math.floor(x),at=(sheet*m.u+i)*m.k+k;
    return out.fromArray(raw,3*at).lerp(b.fromArray(raw,3*(at+m.k)),x-i).multiplyScalar(1/5000);
  };
  // Strands painted once: streaks of brightness, frayed toward the tip.
  const c=document.createElement('canvas');c.width=256;c.height=512;
  const g=c.getContext('2d');let seed=11;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
  for(let i=0;i<520;i++){
    const x=128+(rnd()+rnd()-1)*126,l=40+rnd()*rnd()*200|0,end=512*(.80+.2*rnd())*(1-.10*Math.abs(x-128)/128);
    g.strokeStyle=`rgb(${l},${l*.96|0},${l*.92|0})`;g.lineWidth=1+rnd()*2.6;
    g.beginPath();g.moveTo(x,0);g.bezierCurveTo(x+(rnd()-.5)*8,170,x+(rnd()-.5)*10,340,x+(128-x)*.12+(rnd()-.5)*12,end);g.stroke();
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const material=new T.MeshPhysicalMaterial({map,color:0x3a2820,roughness:.62,specularIntensity:.22,side:T.DoubleSide,alphaTest:.3});
  // A soft band of sheen across the strands, from a smooth per-vertex strand direction.
  material.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 strand;varying vec3 vStrand;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvStrand=normalMatrix*strand;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vStrand;')
      .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
      #if NUM_DIR_LIGHTS>0
       {vec3 l=directionalLights[0].direction,h=normalize(l+normalize(vViewPosition));float d=dot(normalize(vStrand),h);
        float streak=texture2D(map,vMapUv).r;
        reflectedLight.directSpecular+=directionalLights[0].color*vec3(.011,.0085,.007)*pow(max(1.-d*d,0.),48.)*smoothstep(.02,.35,streak)*smoothstep(-.3,.4,dot(normal,l));}
      #endif`)};
  material.customProgramCacheKey=()=>'longhair';
  const mesh=(positions,normals,uvs,strands,indices,mat)=>{
    const q=new T.BufferGeometry();
    q.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    q.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
    q.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
    q.setAttribute('strand',new T.Float32BufferAttribute(strands,3));q.setIndex(indices);
    const o=new T.Mesh(q,mat);o.castShadow=o.receiveShadow=true;group.add(o);
  };
  const P=[],N=[],U=[],S=[],I=[],cards=small?26:40,across=v(),along=v(),normal=v(),p=v();
  for(let sheet=0;sheet<4;sheet++){
    const side=sheet<2?-1:1,layer=sheet%2;
    for(let n=0;n<cards;n++){
      const h=Math.sin((sheet*97+n)*12.9898)*43758.5453,jit=h-Math.floor(h),u=n===cards-1?1:(n+.15+.7*jit)/cards,half=(small?.046:.032)*(.8+.4*jit);
      const start=P.length/3;
      for(let k=0;k<m.k;k++){
        const t=k/(m.k-1);
        point(sheet,u+.04,k,across);point(sheet,u-.04,k,a);across.sub(a).normalize();
        point(sheet,u,Math.min(m.k-1,k+1),along);point(sheet,u,Math.max(0,k-1),a);along.sub(a).normalize();
        normal.crossVectors(along,across).multiplyScalar(side).normalize();
        for(let e=-1;e<=1;e++){
          point(sheet,u+e*half,k,p).addScaledVector(normal,(jit-.5)*.0035+(e?-.0008:.0008));
          P.push(p.x,p.y,p.z);N.push(normal.x+across.x*e*.35,normal.y+across.y*e*.35,normal.z+across.z*e*.35);
          S.push(along.x,along.y,along.z);U.push(.5+e*.46,1-t*(.93+.07*jit));
          if(k<m.k-1&&e<1){const q=start+k*3+e+1;I.push(q,q+1,q+3,q+1,q+4,q+3)}
        }
      }
    }
  }
  mesh(P,N,U,S,I,material);
  return group;
}
// o: map, uT, chest [x,y,z], reader (feet sway and reflected page light), sand (grains near the towel), print (canvas texture across the back)
export function skin(o){
  const m=new T.MeshPhysicalMaterial({map:o.map,roughness:.5,sheen:.3,sheenColor:new T.Color(.55,.2,.12),sheenRoughness:.55});
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uT:o.uT,uC:{value:new T.Vector3(...o.chest)},uPrint:{value:o.print||null}});
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float cav;uniform float uT;uniform vec3 uC;varying float vCav;varying vec3 vO,vNo;')
     .replace('#include <begin_vertex>',`vec3 transformed=position;vO=position;vNo=normal;vCav=cav;vec3 dc=position-uC;transformed+=normal*(.0042+.0042*sin(uT*1.55+uC.z*9.))*exp(-dot(dc,dc)*34.);
     ${o.reader?'float kk=smoothstep(.16,.52,position.y)*smoothstep(-.12,-.35,position.z);transformed.x+=kk*.045*sin(uT*.9);transformed.z+=kk*.03*sin(uT*.9+1.2);':''}
     ${o.redTop?`// Lying back: ribs then stomach rise with each breath, and the raised knee sways.
     float up=smoothstep(.07,.19,position.y)*smoothstep(.27,.17,abs(position.x)),rib=(position.z+.33)/.15,gut=(position.z+.12)/.14;
     transformed.y+=up*(.013*exp(-rib*rib)*(.5+.5*sin(uT*1.55))+.017*exp(-gut*gut)*(.5+.5*sin(uT*1.55-.6)));
     float knee=smoothstep(.14,.34,position.y)*smoothstep(.10,.28,position.z);transformed.x+=knee*(.020*sin(uT*.62)+.007*sin(uT*1.37+1.));`:''}/*bend*/`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+N3+'varying float vCav;varying vec3 vO,vNo;uniform sampler2D uPrint;float clothK,mot,fine,weft;')
     .replace('#include <map_fragment>',`#include <map_fragment>
      {vec3 a=diffuseColor.rgb;float q=a.g/max(a.r,.004);clothK=max(1.-smoothstep(.05,.13,q),smoothstep(.62,.74,q));
       ${o.redTop?redTop:''}
       mot=n3(vO*26.)*.6+n3(vO*71.)*.4;fine=n3(vO*520.);float px=length(fwidth(vO));float near=1.-smoothstep(.0012,.006,px);
       vec3 sk=a*mix(vec3(.86,.80,.76),vec3(1.10,1.13,1.10),mot);sk*=1.+(fine-.5)*.16*near;sk*=1.-.30*smoothstep(.76,.86,n3(vO*210.))*near*step(.25,a.r);
       float wr=1.-smoothstep(.0003,.0011,px),kn=1.-smoothstep(.0012,.0045,px);vec2 th=vec2(vO.x+vO.z,vO.y+vO.z*.35);vec2 tw=sin(th*4800.);weft=mix(tw.x,tw.y,step(0.,tw.x*tw.y))*wr*.6+sin(th.y*1150.+.8*sin(th.x*1150.))*kn*.4;
       vec3 cl=a*(1.+weft*.16)*(1.+(mot-.5)*.20)*(1.+(n3(vO*vec3(900.,300.,900.))-.5)*.30*near);
       ${o.print?'if(vNo.z<-.15){vec2 u=vec2(.5-vO.x/.34,(vO.y-.30)/.34);if(all(greaterThan(u,vec2(0.)))&&all(lessThan(u,vec2(1.)))){float k=texture2D(uPrint,u).r*clothK;cl=mix(cl,vec3(.42,.012,.010),k*.92);}}':''}
       a=mix(sk,cl,clothK);a*=mix(mix(vec3(.34,.15,.12),vec3(.30),clothK),vec3(1.),clamp(vCav,0.,1.));
       ${o.sand?'float g=smoothstep(.62,.74,n3(vO*430.))*smoothstep(.085,.012,vO.y+.05*n3(vO*19.))*near;a=mix(a,vec3(.62,.38,.24),g*.8*(1.-clothK*.5));':''}
       diffuseColor.rgb=a;}`)
     .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.36+.24*mot+.10*fine,.88,clothK);')
     .replace('#include <normal_fragment_maps>',`{float px=length(fwidth(vO)),nr=1.-smoothstep(.0008,.005,px);
       float fold=n3(vec3(vO.x*9.,vO.y*22.+vO.x*8.,vO.z*9.))*.0050+n3(vec3(vO.x*24.-vO.y*18.,vO.y*30.,vO.z*20.))*.0022;
       float H=mix((n3(vO*340.)*.00028+n3(vO*820.)*.00012)*nr+n3(vO*48.)*.0006,${o.loose?'fold':'fold*.12'}+n3(vO*760.)*.00018*nr+weft*.00016,clothK);
       vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1)*faceDirection;
       vec3 gr=sign(dt)*(dFdx(H)*r1+dFdy(H)*r2);normal=normalize(abs(dt)*normal-gr);}`)
     .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
      #if NUM_DIR_LIGHTS>0
       {float nl=dot(normal,directionalLights[0].direction),sc=smoothstep(-.42,.02,nl)*(1.-smoothstep(.02,.5,nl)),th=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
       reflectedLight.directDiffuse+=directionalLights[0].color*diffuseColor.rgb*vec3(.120,.034,.018)*sc*(.45+th)*(1.-clothK)*clamp(vCav,0.,1.);}
      #endif
      ${o.sand?`// Warm reflected light from the dry sand fills the sun-facing silhouettes.
      reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.26,.145,.092)*mix(.55,1.,vNo.y*.5+.5)*vCav;`:''}
      ${o.reader?`// Bounce off the open book under the reader's face.
      float pageLight=smoothstep(.50,.64,vO.z)*smoothstep(.26,.4,vO.y);
      reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.76,.54,.41)*pageLight*vCav;`:''}
      reflectedLight.indirectDiffuse*=mix(.45,1.,clamp(vCav,0.,1.));reflectedLight.indirectSpecular*=mix(.3,1.,clamp(vCav,0.,1.));`)};
  m.customProgramCacheKey=()=>'skin'+[!!o.reader,!!o.redTop,!!o.sand,!!o.print,!!o.loose,o.tag||''];return m}
export function hair(map){
  const m=new T.MeshStandardMaterial({map,side:T.DoubleSide,alphaTest:.22,alphaToCoverage:true,roughness:.62});
  m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
    #if NUM_DIR_LIGHTS>0
     {vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition);vec2 a=dFdx(vMapUv),b=dFdy(vMapUv);vec3 tg=normalize(q1*a.x-q0*b.x+vec3(1e-6));vec3 ld=directionalLights[0].direction,hv=normalize(ld+normalize(vViewPosition));
      float th=dot(tg,hv),sp=pow(max(1.-th*th,0.),42.),s2=pow(max(1.-pow(dot(tg,normalize(hv+normal*.22)),2.),0.),14.);
      reflectedLight.directSpecular+=directionalLights[0].color*(vec3(.030,.022,.016)*sp+diffuseColor.rgb*.050*s2)*smoothstep(-.5,.4,dot(normal,ld));}
    #endif`)};m.customProgramCacheKey=()=>'hair';return m}
