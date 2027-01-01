/* 3D car models, built from curves. Metres; +x is the nose, y is up, z is across.
   Every design and name here is original: no badges, no real teams, no sponsors. */
const Cars=(()=>{
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,ss=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};

/* curve through [x,value] points, nose to tail; hard=true keeps creases */
function curve(pts,hard){
 const p=[...pts].sort((a,b)=>a[0]-b[0]),n=p.length,m=p.map((q,i)=>{const a=p[Math.max(0,i-1)],b=p[Math.min(n-1,i+1)];return(b[1]-a[1])/(b[0]-a[0])});
 const at=x=>{if(x<=p[0][0])return p[0][1];if(x>=p[n-1][0])return p[n-1][1];let i=0;while(x>p[i+1][0])i++;
  const h=p[i+1][0]-p[i][0],t=(x-p[i][0])/h;if(hard)return lerp(p[i][1],p[i+1][1],t);
  const t2=t*t,t3=t2*t;return(2*t3-3*t2+1)*p[i][1]+(t3-2*t2+t)*h*m[i]+(3*t2-2*t3)*p[i+1][1]+(t3-t2)*h*m[i+1]};
 return hard?x=>(at(x-.03)+at(x)*2+at(x+.03))/4:at;
}

/* ---------- materials ---------- */
const M={};
function mats(){
 if(M.carbon)return;
 const P=(c,r,m,o)=>new THREE.MeshPhysicalMaterial({color:c,roughness:r,metalness:m,...o});
 M.carbon=P('#16191c',.55,0,{envMapIntensity:.55,specularIntensity:.6});M.black=P('#07080a',.85,0);M.hole=new THREE.MeshBasicMaterial({color:'#030405'});
 M.glass=P('#04070a',.04,.1,{envMapIntensity:.5});M.rubber=P('#17181a',.82,0);M.rim=P('#22252a',.3,.85);M.steel=P('#b4b9be',.28,1);M.disc=P('#6d7176',.4,.9);M.chrome=P('#e4e8ec',.12,1);
 M.head=new THREE.MeshStandardMaterial({color:'#fff',emissive:'#e8f4ff',emissiveIntensity:2.2});
}
const canvas=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'));const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t};
const poly=(g,c,...p)=>{g.fillStyle=c;g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.closePath();g.fill()};
const X0=-2.6,XL=5.2;

/* ---------- body ---------- */
function makeBody(s,pal){
 mats();
 const G=new THREE.Group(),h=s.hard,D=curve(s.deck,h),F=curve(s.fender,h),W=curve(s.width,h),C=curve(s.roof,h),CW=curve(s.cabin,h),Y=curve(s.sill,h);
 const [xf,xr]=s.ends,[xa,xb]=s.axles,R=s.wheel,RA=R+(s.gap||.045);
 const cabin=(x,z)=>{if(x>s.roof[0][0]||x<s.roof.at(-1)[0])return 0;const q=Math.abs(z)/CW(x);return q>=1?0:Math.max(0,C(x)-D(x))*(1-Math.pow(q,s.cn||5))};
 const top=(x,z)=>{const r=Math.abs(z)/W(x),b=lerp(D(x),F(x),ss(s.valley[0],s.valley[1],r)),c=cabin(x,z),t=D(x)+c;
  if(c<=0)return b;const k=.03,d=clamp(.5+(t-b)/(2*k),0,1);return lerp(b,t,d)+k*d*(1-d)*.8};
 const bow=(x,z,p)=>{const r=z/W(x);p.x=x-s.bow[0]*r*r*ss(xf-1.1,xf,x)+s.bow[1]*r*r*ss(xr+.9,xr,x);return p};
 const rad=x=>{const w=W(x),r=s.round;return Math.min(r,.5*(top(x,w-r)-Y(x)))};
 const side=(x,v)=>{const w=W(x),r=rad(x),y1=top(x,w-r)-r,y0=Y(x),sc=(s.sculpt||(()=>0))(x,lerp(y1,y0,v));return[w-(s.tuck||.05)*v*v-sc,lerp(y1,y0,v)]};
 const ring=(x,part,t,sg)=>{const p=V(0,0,0),w=W(x),r=rad(x);
  if(part===0){const e=Math.min(CW(x),(w-r)*.9),a=Math.abs(t),z=(t<0?-1:1)*(a<.7?e*a/.7:lerp(e,w-r,(a-.7)/.3));p.z=z;p.y=top(x,z)}
  else if(part===1){const a=t*Math.PI/2;p.z=sg*(w-r+r*Math.sin(a));p.y=top(x,w-r)-r*(1-Math.cos(a))}
  else{const[z,y]=side(x,t);p.z=sg*z;p.y=y}
  return bow(x,p.z,p)};
 const surf=(fn,nu,nv,uv,out,mat)=>{ // fn(u,v) -> Vector3
  const P=[],U=[],I=[];for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const u=i/nu,v=j/nv,p=fn(u,v);P.push(p.x,p.y,p.z);const q=uv?uv(p,u,v):[u,v];U.push(q[0],q[1])}
  const w=nv+1;for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=i*w+j;I.push(a,a+w,a+1,a+1,a+w,a+w+1)}
  const a=fn(.5,.5),b=fn(.51,.5).sub(a),c=fn(.5,.51).sub(a);if(b.cross(c).dot(out)<0)for(let i=0;i<I.length;i+=3)[I[i],I[i+1]]=[I[i+1],I[i]];
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);
  g.computeVertexNormals();const m=new THREE.Mesh(g,mat);G.add(m);return m};
 // paint, with the wheel arches cut out per pixel
 const key=[xa,xb,R,RA,s.in||.5].join();
 const paint=(map,cut)=>{const m=new THREE.MeshPhysicalMaterial({map,roughness:pal.rough??.34,metalness:pal.metal??.25,clearcoat:pal.coat??1,clearcoatRoughness:.06,envMapIntensity:pal.env??.85,side:THREE.DoubleSide});
  if(cut)m.onBeforeCompile=q=>{q.vertexShader=q.vertexShader.replace('void main() {','varying vec3 vO;\nvoid main() {\nvO=position;');
   q.fragmentShader=q.fragmentShader.replace('void main() {',`varying vec3 vO;\nvoid main() {\nif(abs(vO.z)>${(s.in||.5).toFixed(3)}&&min(distance(vO.xy,vec2(${xa.toFixed(3)},${R.toFixed(3)})),distance(vO.xy,vec2(${xb.toFixed(3)},${R.toFixed(3)})))<${RA.toFixed(3)})discard;`)};
  if(cut)m.customProgramCacheKey=()=>key;return m};
 const K=300,tT=canvas(XL*K,2.1*K,g=>{g.setTransform(K,0,0,K,-X0*K,1.05*K);g.fillStyle=pal.a;g.fillRect(-3,-2,6,4);s.topArt?.(g,pal)}),
  tS=canvas(XL*K,1.3*K,g=>{g.setTransform(K,0,0,-K,-X0*K,1.3*K);g.fillStyle=pal.a;g.fillRect(-3,-1,6,3);s.sideArt?.(g,pal)}),
  tR=canvas(1024,614,g=>{g.setTransform(487,0,0,-487,512,614);g.fillStyle='#08090b';g.fillRect(-2,-1,4,3);s.rearArt?.(g,pal)}),
  tF=canvas(1024,614,g=>{g.setTransform(487,0,0,-487,512,614);g.fillStyle='#08090b';g.fillRect(-2,-1,4,3);s.frontArt?.(g,pal)});
 const mT=paint(tT),mC=paint(tT,1),mS=paint(tS,1),uT=p=>[(p.x-X0)/XL,.5-p.z/2.1],uS=p=>[(p.x-X0)/XL,p.y/1.3],NX=140,lx=u=>lerp(xf,xr,u);
 surf((u,v)=>ring(lx(u),0,v*2-1),NX,150,uT,V(0,1,0),mT);
 for(const q of[-1,1]){surf((u,v)=>ring(lx(u),1,v,q),NX,8,uT,V(0,.5,q),mC);surf((u,v)=>ring(lx(u),2,v,q),NX,14,uS,V(0,0,q),mS)}
 const cap=(x,map,o)=>{const m=new THREE.MeshPhysicalMaterial({map,roughness:.5,metalness:.2,clearcoat:.5});surf((u,v)=>{const z=(u*2-1)*(W(x)-.004),w=W(x),r=rad(x),e=Math.abs(z)-(w-r),yt=e>0?top(x,w-r)-r+Math.sqrt(Math.max(0,r*r-e*e)):top(x,z);return bow(x,z,V(0,lerp(yt,Y(x),v),z))},60,10,p=>[p.z/2.1+.5,p.y/1.26],V(o,0,0),m)};
 cap(xf,tF,1);cap(xr,tR,-1);

 /* helpers that lay things onto the body surface */
 const A={G,top,W,D,F,C,Y,
  add:m=>{G.add(m);return m},
  both:f=>{f(1);f(-1)},
  top4(c,mat,o=.007){const f=(u,v)=>{const x=lerp(lerp(c[0],c[2],u),lerp(c[6],c[4],u),v),z=lerp(lerp(c[1],c[3],u),lerp(c[7],c[5],u),v);return bow(x,z,V(0,top(x,z)+o,z))};return surf(f,26,26,null,V(0,1,0),mat)},
  side4(c,q,mat,o=.007){const f=(u,v)=>{const x=lerp(lerp(c[0],c[2],u),lerp(c[6],c[4],u),v),y=lerp(lerp(c[1],c[3],u),lerp(c[7],c[5],u),v),r=rad(x),y1=top(x,W(x)-r)-r,z=side(x,clamp((y1-y)/(y1-Y(x)),0,1))[0];return bow(x,z,V(0,y,q*(z+o)))};return surf(f,20,12,q>0?null:(p,u,v)=>[1-u,v],V(0,0,q),mat)},
  cab4(c,q,mat,o=.008){const f=(u,v)=>{const x=lerp(lerp(c[0],c[2],u),lerp(c[6],c[4],u),v),k=lerp(lerp(c[1],c[3],u),lerp(c[7],c[5],u),v),z=CW(x)*Math.pow(1-k,1/(s.cn||5));return V(x,D(x)+(C(x)-D(x))*k+o*.6,q*(z+o))};return surf(f,26,16,null,V(0,.4,q),mat)},
  screen(x0,x1,a,b,mat){return surf((u,v)=>{const x=lerp(x0,x1,u),z=(v*2-1)*CW(x)*lerp(a,b,u);return V(x,top(x,z)+.008,z)},26,40,null,V(.5,1,0),mat)},
  box(x,y,z,l,t,w,mat=M.carbon,rz=0,rx=0,ry=0){const m=new THREE.Mesh(new THREE.BoxGeometry(l,t,w),mat);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);return A.add(m)},
  // flat plate drawn in the side view (x,y), given a thickness across z
  plate(p,z,t,mat=M.carbon){const q=new THREE.Shape();for(let i=0;i<p.length;i+=2)i?q.lineTo(p[i],p[i+1]):q.moveTo(p[i],p[i+1]);const g=new THREE.ExtrudeGeometry(q,{depth:t,bevelEnabled:true,bevelThickness:.004,bevelSize:.004,bevelSegments:1});const m=new THREE.Mesh(g,mat);m.position.z=z-t/2;return A.add(m)},
  // flat plate drawn from above (x,z)
  floor(p,y,t,mat=M.carbon){const q=new THREE.Shape();for(let i=0;i<p.length;i+=2)i?q.lineTo(p[i],p[i+1]):q.moveTo(p[i],p[i+1]);const g=new THREE.ExtrudeGeometry(q,{depth:t,bevelEnabled:false});const m=new THREE.Mesh(g,mat);m.rotation.x=Math.PI/2;m.position.y=y+t;return A.add(m)},
  foil(x,y,ch,span,ang,mat=M.carbon){const q=new THREE.Shape(),n=14,pt=(t,u)=>{const th=.075*ch*Math.sqrt(Math.sin(Math.PI*Math.pow(t,.6))),cb=-.07*ch*Math.sin(Math.PI*t);return[ch*(.5-t),cb+u*th]};for(let i=0;i<=n;i++){const a=pt(i/n,1);i?q.lineTo(...a):q.moveTo(...a)}for(let i=n;i>=0;i--)q.lineTo(...pt(i/n,-1));
   const m=new THREE.Mesh(new THREE.ExtrudeGeometry(q,{depth:span,bevelEnabled:false}),mat);m.rotation.z=-ang;m.position.set(x,y,-span/2);return A.add(m)},
  // glowing tail light, drawn from behind in (z,y)
  tail(p,x,mat){const q=new THREE.Shape();for(let i=0;i<p.length;i+=2)i?q.lineTo(p[i],p[i+1]):q.moveTo(p[i],p[i+1]);const m=new THREE.Mesh(new THREE.ExtrudeGeometry(q,{depth:.03,bevelEnabled:false}),mat);m.rotation.y=-Math.PI/2;m.position.x=x;return A.add(m)},
  tube(z,y,r,x,l=.16){const a=new THREE.Mesh(new THREE.CylinderGeometry(r,r,l,24,1,true),M.steelD||(M.steelD=Object.assign(M.steel.clone(),{side:2})));a.rotation.z=Math.PI/2;a.position.set(x,y,z);A.add(a);const b=new THREE.Mesh(new THREE.CircleGeometry(r*.96,24),M.hole);b.rotation.y=-Math.PI/2;b.position.set(x+.02,y,z);A.add(b)},
  mirror(x,y,z,mat){A.both(q=>{A.box(x,y-.03,q*(z-.11),.05,.015,.2,M.carbon);const m=new THREE.Mesh(new THREE.SphereGeometry(.1,18,12),mat);m.scale.set(.75,.55,1.05);m.position.set(x,y,q*z);A.add(m);A.box(x-.066,y,q*z,.008,.07,.15,M.glass)})},
  decal(t,bg,fg,w=256,h=256,round){return new THREE.MeshPhysicalMaterial({transparent:true,roughness:.4,clearcoat:1,map:canvas(w,h,g=>{if(bg){g.fillStyle=bg;g.beginPath();round?g.ellipse(w/2,h/2,w/2-3,h/2-3,0,0,7):g.roundRect(3,3,w-6,h-6,16);g.fill()}g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';g.font='italic 900 '+h*.68+'px "Barlow Condensed","Arial Narrow",sans-serif';g.fillText(t,w*.48,h*.54)})})},
  number(c,mat){A.top4(c,mat,.009)}
 };
 const tail=new THREE.MeshStandardMaterial({color:'#3a0204',emissive:'#ff1608',emissiveIntensity:1.1,roughness:.3});A.red=tail;
 // dark inner structure, so nothing looks hollow
 A.box((xa+xb)/2,.3,0,xa-xb+1,.3,1.0,M.black);
 for(const x of[xa,xb])for(const q of[-1,1]){const l=new THREE.Mesh(new THREE.CylinderGeometry(RA+.012,RA+.012,.28,40,1,true),M.hole.clone());l.material.side=THREE.BackSide;l.rotation.x=Math.PI/2;l.position.set(x,R,q*(W(x)-.16));A.add(l);wheel(G,x,q,W(x)-(s.poke??.015),R,x===xa?s.tyre[0]:s.tyre[1],s,pal)}
 s.parts(A,pal,tail);
 const sh=new THREE.Mesh(new THREE.PlaneGeometry(6.4,3.3),new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,map:canvas(256,128,g=>{g.filter='blur(9px)';g.fillStyle='rgba(0,0,0,.9)';g.beginPath();g.roundRect(34,24,188,80,16);g.fill()})}));
 sh.rotation.x=-Math.PI/2;sh.position.y=.004;G.add(sh);Object.assign(G.userData,{tail,shadow:sh});
 return G;
}
function wheel(G,x,q,zo,R,w,s,pal){
 const o=new THREE.Group(),g=new THREE.Group(),r=R*.72,pr=[[r,-w/2],[R*.93,-w/2],[R*.985,-w/2+.025],[R,-w/2+.055],[R,w/2-.055],[R*.985,w/2-.025],[R*.93,w/2],[r,w/2]].map(p=>new THREE.Vector2(...p));
 const L=(p,m)=>{const a=new THREE.Mesh(new THREE.LatheGeometry(p,56),m);a.rotation.x=Math.PI/2;g.add(a);return a};
 L(pr,M.rubber);
 if(pal.band){const b=new THREE.Mesh(new THREE.RingGeometry(R*.84,R*.875,56),new THREE.MeshStandardMaterial({color:pal.band,roughness:.6}));b.position.z=w/2+.002;g.add(b)}
 const rim=pal.rim?new THREE.MeshPhysicalMaterial({color:pal.rim,roughness:.3,metalness:.7}):M.rim,D2=Object.assign(rim.clone(),{side:2});
 L([[r,w/2],[r*.97,w/2-.02],[r*.9,w/2-.07],[r*.88,-w/2]].map(p=>new THREE.Vector2(...p)),D2);
 const d=new THREE.Mesh(new THREE.CylinderGeometry(r*.74,r*.74,.03,40),M.disc);d.rotation.x=Math.PI/2;d.position.z=w/2-.14;g.add(d);
 const back=new THREE.Mesh(new THREE.CircleGeometry(r*.9,40),M.hole);back.position.z=w/2-.17;g.add(back);
 const cal=new THREE.Mesh(new THREE.BoxGeometry(.07,.17,.06),new THREE.MeshStandardMaterial({color:pal.caliper||'#c8201a',roughness:.4}));cal.position.set(-r*.62,.03,w/2-.115);g.add(cal);
 const n=s.spokes||10,sp=new THREE.Shape();sp.moveTo(.03,-.016);sp.lineTo(r*.93,s.twin?-.011:-.017);sp.lineTo(r*.93,s.twin?.011:.017);sp.lineTo(.03,.016);
 const sg=new THREE.ExtrudeGeometry(sp,{depth:.018,bevelEnabled:true,bevelSize:.004,bevelThickness:.006,bevelSegments:1});
 for(let i=0;i<n;i++)for(const k of s.twin?[-.09,.09]:[0]){const m=new THREE.Mesh(sg,rim);m.rotation.z=i/n*Math.PI*2+k;m.rotation.order='ZYX';m.rotation.y=.07;m.position.z=w/2-.045;g.add(m)}
 const nut=new THREE.Mesh(new THREE.CylinderGeometry(.03,.042,.05,6),M.steel);nut.rotation.x=Math.PI/2;nut.position.z=w/2-.02;g.add(nut);
 o.position.set(x,R,q*(zo-w/2));if(q<0)o.rotation.y=Math.PI;g.rotation.z=.3;g.userData={q,R};o.add(g);G.add(o);(G.userData.wheels??=[]).push(g);
}

/* ---------- shared bits ---------- */
const mesh=(g,x,y,w,h,c='#1b1f24')=>{g.fillStyle=c;for(let i=0;i<w/.028;i++)for(let j=0;j<h/.024;j++){const a=x+i*.028+(j%2)*.014,b=y+j*.024;if(a<x+w-.012)g.fillRect(a,b,.017,.014)}};
function diffuser(A,x,w,n,h=.2){A.box(x+.33,.27,0,.55,.34,w*2,M.black);A.plate([x+.5,.07,x-.06,.07+h,x-.06,.085+h,x+.5,.09],0,w*2);for(let i=0;i<n;i++)A.plate([x+.5,.07,x+.02,.1,x-.04,.09+h,x+.4,.12],lerp(-w,w,i/(n-1)),.012)}
function splitter(A,x,w,d,y=.085){A.floor([x-.7,-w,x-.2,-w,x+d*.4,-w*.82,x+d,-w*.45,x+d,w*.45,x+d*.4,w*.82,x-.2,w,x-.7,w],y,.018)}
const louvres=(A,x,z,l,w,n,skew=0)=>A.both(q=>{for(let i=0;i<n;i++){const a=x-i*l/n;A.top4([a,q*(z-w/2),a-.0,q*(z+w/2),a-l/n*.55+skew,q*(z+w/2),a-l/n*.55+skew,q*(z-w/2)],M.hole,.006)}});

/* ---------- the prototypes share a chassis ---------- */
const proto={ends:[2.48,-2.42],axles:[1.5,-1.56],wheel:.35,tyre:[.3,.34],spokes:10,round:.11,tuck:.03,bow:[.34,.05],valley:[.5,.74],cn:5.5,in:.56,
 deck:[[2.48,.3],[2.15,.42],[1.5,.53],[.95,.6],[.3,.66],[-.6,.72],[-1.5,.66],[-2.42,.56]],
 fender:[[2.48,.38],[2.25,.57],[1.9,.74],[1.5,.815],[1.15,.77],[.75,.6],[.3,.5],[-.4,.56],[-.95,.77],[-1.45,.87],[-1.95,.86],[-2.42,.8]],
 width:[[2.48,.9],[2.2,.97],[1.5,1],[1.12,.985],[.85,.84],[.3,.78],[-.5,.84],[-1.05,.98],[-1.6,1],[-2.42,.98]],
 roof:[[1.06,.6],[.72,.81],[.35,.98],[0,1.05],[-.4,1.06],[-.95,.97],[-1.6,.8],[-2.3,.58]],
 cabin:[[1.06,.5],[.6,.6],[0,.6],[-.5,.54],[-1.2,.36],[-2.3,.16]],
 sill:[[2.48,.13],[2.1,.1],[0,.1],[-1.9,.14],[-2.05,.2],[-2.42,.38]]};
function protoParts(A,p,o){
 splitter(A,2.44,.97,.13);A.floor([1.15,-.99,1.15,.99,-1.15,.99,-1.15,-.99],.075,.022);diffuser(A,-2.4,.66,7,.2);
 A.both(q=>{A.plate([.95,.1,-1.05,.1,-1.05,.16,.95,.12],q*.985,.014);A.cab4([.56,.16,-.42,.16,-.3,.8,.2,.8],q,M.glass);
  A.side4([.72,.2,.2,.2,-.2,.44,.62,.5],q,M.hole);A.plate([2.3,.24,2.02,.29,2.02,.3,2.3,.25],q*.93,.12);A.top4([1.72,q*.66,1.3,q*.66,1.3,q*.86,1.72,q*.86],M.hole,.005);
  for(let i=0;i<5;i++){const x=1.7-i*.09;A.top4([x,q*.66,x-.05,q*.66,x-.05,q*.86,x,q*.86],M.carbon,.016)}});
 A.screen(1.0,.3,.9,.84,M.glass);
 const e=o.endplate;A.both(q=>A.plate(e,q*.93,.018,o.endMat||M.carbon));
 A.foil(-2.3,o.wy,.34,1.85,.16);A.foil(-2.5,o.wy+.1,.17,1.85,.5);
 A.both(q=>A.plate([-1.95,.6,-2.1,.6,-2.34,o.wy+.03,-2.16,o.wy+.06],q*.2,.014));
 A.mirror(.86,.83,.8,o.mirror);
 const rod=new THREE.Mesh(new THREE.CylinderGeometry(.004,.004,.34),M.black);rod.position.set(-.3,1.22,.14);A.add(rod);
}

/* ---------- six cars ---------- */
const LIST=[
{name:'赤焰 R50',pal:{a:'#c8100f',b:'#ffcf1a',band:'#ffcf1a',rim:'#1b1d20',rough:.3,metal:.15},ex:[[0,.5]],spec:{...proto,
 topArt(g,p){poly(g,p.b,1.12,-.6,.9,-.66,.9,.66,1.12,.6);poly(g,'#15181b',1.02,-.46,.3,-.6,.3,.6,1.02,.46);
  for(const q of[-1,1]){poly(g,p.b,2.6,q*.5,1.1,q*.58,1.1,q*.6,2.6,q*.53);poly(g,'#15181b',-.3,q*.2,-2.6,q*.5,-2.6,q*.64,-.3,q*.5);poly(g,p.b,-.3,q*.5,-2.6,q*.64,-2.6,q*.66,-.3,q*.53)}},
 sideArt(g,p){poly(g,'#15181b',1.2,0,1.2,.22,.2,.3,-1.3,.34,-1.3,0);poly(g,p.b,1.2,.22,1.2,.245,.2,.325,-1.3,.365,-1.3,.34,.2,.3)},
 frontArt(g,p){mesh(g,-.55,.14,1.1,.15);for(const q of[-1,1])poly(g,p.a,q*.58,0,q*1,0,q*1,.6,q*.5,.6,q*.62,.28)},
 rearArt(g,p){mesh(g,-.6,.28,1.2,.28);for(const q of[-1,1])poly(g,p.a,q*.99,.3,q*.99,.9,q*.66,.9,q*.72,.52,q*.8,.3);poly(g,'#15181b',-.3,.44,.3,.44,.26,.6,-.26,.6)},
 parts(A,p,t){protoParts(A,p,{wy:1.06,mirror:new THREE.MeshPhysicalMaterial({color:p.b,clearcoat:1,roughness:.4}),endplate:[-1.98,.8,-2.05,1.0,-2.12,1.26,-2.62,1.26,-2.62,.84,-2.4,.7]});
  A.plate([-.35,1.05,-.7,1.14,-2.3,1.2,-2.42,1.14,-2.42,.56,-1.6,.78],0,.014,new THREE.MeshPhysicalMaterial({color:p.a,clearcoat:1,roughness:.35}));
  A.box(-.1,1.09,0,.34,.075,.36);A.both(q=>A.box(.075,1.095,q*.09,.02,.05,.14,M.hole));A.box(-.16,1.17,0,.07,.09,.07,M.black);
  A.tail([-.93,.735,-.7,.735,-.68,.7,.68,.7,.7,.735,.93,.735,.93,.77,.67,.77,.65,.73,-.65,.73,-.67,.77,-.93,.77],-2.46,t);A.both(q=>A.tail([q*.9,.42,q*.93,.42,q*.93,.7,q*.9,.7],-2.44,t));
  A.both(q=>{for(let i=0;i<4;i++)for(let j=0;j<3;j++){const a=2.3-j*.075,b=.66+i*.066;A.top4([a,q*b,a-.045,q*b,a-.045,q*(b+.042),a,q*(b+.042)],M.head,.012)}A.top4([2.4,q*.6,2.02,q*.6,2.02,q*.93,2.36,q*.93],M.black,.006);A.top4([2.3,q*.38,2.14,q*.62,2.12,q*.62,2.28,q*.38],M.head,.012)});
  A.tube(0,.5,.065,-2.44);A.number([1.3,.27,1.3,-.27,1.84,-.27,1.84,.27],A.decal('27','#fff','#c8100f',256,256,1))}}},
{name:'白隼 P9',pal:{a:'#f1f2f2',b:'#d5001c',band:'#e8e8e8',rim:'#16181b',rough:.28,metal:.05},ex:[[-.16,.47],[.16,.47]],spec:{...proto,
 deck:[[2.48,.31],[2.15,.44],[1.5,.56],[.95,.63],[.3,.68],[-.6,.73],[-1.5,.68],[-2.42,.6]],valley:[.46,.8],round:.14,
 topArt(g,p){g.fillStyle=p.b;g.fillRect(-3,-2,3.35,4);poly(g,p.b,2.6,-.2,1.05,-.5,.3,-.62,.3,.62,1.05,.5,2.6,.2);poly(g,'#121417',1.06,-.52,.3,-.62,-.2,-.5,-.2,.5,.3,.62,1.06,.52);
  g.fillStyle=p.a;for(let i=-4;i<=4;i++)poly(g,p.a,2.5,i*.043-.005,1.15,i*.1-.006,1.15,i*.1+.006,2.5,i*.043+.005);
  for(const q of[-1,1]){poly(g,'#121417',-.2,q*.5,-.2,q*.42,-2.6,q*.3,-2.6,q*.36);poly(g,'#121417',-.9,q*.72,-1.2,q*.7,-2.6,q*.8,-2.6,q*.84)}},
 sideArt(g,p){g.fillStyle=p.b;g.fillRect(-3,-1,3.3,3);poly(g,'#121417',1.25,0,.95,.3,.3,.42,-.5,.4,-1.3,.2,-1.3,0);poly(g,p.a,-.5,.43,-1.4,.24,-1.4,.27,-.5,.46)},
 frontArt(g,p){mesh(g,-.6,.14,1.2,.16);for(const q of[-1,1])poly(g,p.b,q*.66,0,q*1,0,q*1,.34,q*.7,.3)},
 rearArt(g,p){mesh(g,-.62,.28,1.24,.3);for(const q of[-1,1])poly(g,p.b,q*.99,.3,q*.99,.9,q*.6,.9,q*.7,.5,q*.82,.3)},
 parts(A,p,t){protoParts(A,p,{wy:1.07,mirror:M.carbon,endplate:[-1.94,.84,-2.02,1.24,-2.6,1.24,-2.62,.9,-2.46,.56,-2.3,.56]});
  A.plate([-.5,1.05,-.85,1.22,-1.55,1.24,-1.7,1.1,-2.42,1.08,-2.42,.56,-1.6,.78],0,.014,M.carbon);A.box(-.2,1.085,0,.4,.05,.24);
  A.both(q=>{A.tail([q*.2,.68,q*.9,.74,q*.9,.765,q*.2,.7],-2.46,t);A.tail([q*.88,.76,q*.915,.76,q*.915,1.2,q*.88,1.2],-2.64,t);
   A.top4([2.4,q*.6,2.06,q*.56,2.06,q*.92,2.34,q*.92],M.black,.006);for(let i=0;i<4;i++){const a=2.32-i*.065;A.top4([a,q*.62,a-.028,q*.62,a-.028,q*.9,a,q*.9],M.head,.012)}});
  A.tube(-.16,.47,.05,-2.44);A.tube(.16,.47,.05,-2.44);A.both(q=>A.side4(q>0?[-1.98,.5,-2.34,.5,-2.34,.74,-1.98,.74]:[-1.98,.5,-2.34,.5,-2.34,.74,-1.98,.74],q,A.decal('8','','#fff'),.009))}}},
{name:'夜刃 X1',pal:{a:'#14181d',b:'#dfeaf0',band:'#dfe4e8',caliper:'#c8c8c8',rough:.42,metal:.3,coat:.5,env:.65},ex:[[-.1,.44],[.1,.44]],spec:{
 ends:[2.36,-2.3],axles:[1.34,-1.38],wheel:.355,tyre:[.3,.37],spokes:9,twin:1,round:.1,tuck:.06,bow:[.42,.02],valley:[.42,.72],cn:5.5,in:.54,
 deck:[[2.36,.34],[2.05,.44],[1.5,.55],[.9,.63],[.2,.67],[-.7,.7],[-1.5,.66],[-2.3,.58]],
 fender:[[2.36,.34],[2.15,.5],[1.75,.74],[1.34,.83],[1,.8],[.6,.66],[.1,.6],[-.45,.66],[-.95,.82],[-1.4,.89],[-1.9,.9],[-2.3,.93]],
 width:[[2.36,.86],[2.1,.95],[1.34,1],[.98,.98],[.72,.88],[.1,.84],[-.5,.9],[-.95,.99],[-1.5,1.01],[-2.3,.95]],
 roof:[[1.02,.62],[.6,.84],[.2,.98],[-.15,1.02],[-.6,.98],[-1.2,.86],[-2.1,.62]],cabin:[[1.02,.5],[.4,.62],[-.2,.58],[-.9,.42],[-2.1,.14]],
 sill:[[2.36,.14],[2,.1],[0,.1],[-1.8,.15],[-1.95,.22],[-2.3,.4]],sculpt:(x,y)=>.1*ss(.95,.4,x)*ss(-.7,-.1,x)*ss(.18,.34,y)*ss(.66,.46,y),
 topArt(g,p){poly(g,'#0c0f12',2.6,-.1,1,-.24,1,.24,2.6,.1)},
 frontArt(g,p){poly(g,'#1a1e22',-.24,.34,-.34,.16,.34,.16,.24,.34);mesh(g,-.2,.15,.4,.17,'#2a3036');for(const q of[-1,1])mesh(g,q>0?.45:-.85,.15,.4,.14)},
 rearArt(g){mesh(g,-.7,.32,1.4,.3)},
 parts(A,p,t){splitter(A,2.34,.96,.12);A.floor([1,-.97,1,.97,-1,.97,-1,-.97],.075,.02);diffuser(A,-2.28,.74,9,.28);A.screen(.98,.18,.9,.84,M.glass);
  A.both(q=>{A.cab4([.5,.16,-.5,.16,-.36,.78,.12,.8],q,M.glass);A.plate([.98,.1,-.98,.1,-.98,.2,.98,.13],q*.965,.014);
   A.side4([-.35,.34,-.86,.3,-.9,.62,-.5,.6],q,M.hole);A.top4([.74,q*.64,.5,q*.62,.42,q*.72,.7,q*.76],M.hole,.006);
   // slash running lights
   A.top4([2.0,q*.5,1.62,q*.78,1.585,q*.765,1.98,q*.47],M.head,.012);A.top4([1.99,q*.6,1.82,q*.55,1.8,q*.575,1.97,q*.625],M.head,.012);
   A.plate([-1.7,.84,-2.05,1.06,-2.5,1.2,-2.62,1.18,-2.4,.86,-2.3,.6],q*.9,.03);
   A.tail([q*.3,.66,q*.86,.8,q*.86,.825,q*.3,.685],-2.34,t);A.tail([q*.48,.59,q*.86,.56,q*.86,.58,q*.5,.61],-2.33,t);A.tail([q*.6,.755,q*.63,.755,q*.72,.57,q*.69,.57],-2.335,t)});
  A.foil(-2.42,1.13,.3,1.8,.18);A.both(q=>A.plate([-1.7,.68,-1.9,.64,-2.46,1.1,-2.3,1.12],q*.16,.016));
  A.plate([-.35,1.0,-.75,1.06,-2.25,1.06,-2.3,.6,-1.2,.84],0,.012);
  const c=new THREE.Mesh(new THREE.SphereGeometry(1,24,14),M.carbon);c.scale.set(.42,.075,.2);c.position.set(-.1,1.055,0);A.add(c);A.box(.2,1.06,0,.12,.05,.26,M.hole);
  A.mirror(.78,.84,.86,M.carbon);for(const z of[-.1,.1])A.tube(z,.44,.055,-2.34)}}},
{name:'黑蜂 GT',pal:{a:'#1b1d20',b:'#ff6a13',c:'#e7ff3a',rim:'#101214',rough:.3,metal:.15,env:.6},ex:[[-.14,.5],[.14,.5]],spec:{
 ends:[2.28,-2.2],axles:[1.3,-1.32],wheel:.345,tyre:[.3,.33],spokes:10,round:.07,tuck:.07,bow:[.36,.1],valley:[.55,.86],cn:5.5,in:.58,hard:true,
 deck:[[2.28,.4],[1.9,.52],[1.05,.77],[.2,.86],[-.6,.93],[-1.3,.97],[-1.9,.95],[-2.2,.9]],
 fender:[[2.28,.42],[2,.58],[1.55,.74],[1.3,.78],[.9,.77],[.3,.78],[-.3,.84],[-.9,.94],[-1.35,.98],[-1.9,.95],[-2.2,.9]],
 width:[[2.28,.88],[2,.95],[1.3,1.0],[.9,.99],[.5,.93],[-.2,.93],[-.75,.99],[-1.35,1.02],[-2.2,.96]],
 roof:[[1.16,.75],[.75,.94],[.3,1.12],[0,1.18],[-.4,1.18],[-.9,1.11],[-1.95,.93]],cabin:[[1.16,.74],[.3,.72],[-.4,.68],[-1,.6],[-1.95,.5]],
 sill:[[2.28,.13],[1.9,.1],[-1.7,.12],[-1.9,.2],[-2.2,.38]],sculpt:(x,y)=>.09*ss(.9,-.1,x)*ss(-.72,-.5,x)*ss(.2,.4,y)*ss(.8,.6,y),
 topArt(g,p){for(const q of[-1,1]){poly(g,p.b,2.6,q*.3,1.1,q*.5,1.1,q*.52,2.6,q*.33);poly(g,p.b,1.9,q*.86,1.5,q*.8,1.1,q*.9,1.45,q*.84);poly(g,p.b,.2,q*.56,-2.6,q*.4,-2.6,q*.43,.2,q*.59);for(const[a,b]of[[1.9,.55],[1.65,.62],[1.72,.2],[1.45,.3],[-1.2,.8],[-1.6,.72]])poly(g,p.b,a,q*b,a-.14,q*(b+.05),a-.12,q*(b+.065))}},
 sideArt(g,p){poly(g,p.b,1,.16,-1,.16,-1,.19,1,.19);poly(g,p.b,.75,.74,.05,.3,-.02,.3,.66,.74);poly(g,p.b,.55,.74,-.15,.3,-.18,.3,.5,.74);poly(g,p.b,-.9,.9,-2.3,.72,-2.3,.7,-.9,.87)},
 frontArt(g,p){for(const q of[-1,1])poly(g,p.a,q*.1,.44,q*.16,.36,q*.44,.3,q*.5,.14,q*.56,.14,q*.5,.34,q*.9,.3,q*1,.5,0,.5);mesh(g,-.42,.14,.84,.17);mesh(g,-.92,.14,.34,.14);mesh(g,.58,.14,.34,.14);poly(g,p.b,-.9,.13,.9,.13,.9,.145,-.9,.145)},
 rearArt(g,p){mesh(g,-.84,.5,1.68,.28);poly(g,p.a,-1,.8,1,.8,1,1,-1,1);for(const q of[-1,1])poly(g,p.a,q*1,.24,q*1,.56,q*.7,.5,q*.56,.3,q*.6,.24)},
 parts(A,p,t){gtParts(A,p,t,{x:-2.2,wy:1.3,end:p.b,num:'63',numC:p.c,numB:''});
  A.both(q=>{A.tail([q*.44,.66,q*.66,.7,q*.84,.8,q*.84,.765,q*.69,.68,q*.84,.6,q*.84,.57,q*.65,.665,q*.44,.63],-2.245,t);A.top4([2.1,q*.56,1.82,q*.86,1.62,q*.85,1.92,q*.5],M.black,.005);A.top4([2.03,q*.58,1.8,q*.83,1.765,q*.825,1.99,q*.56],M.head,.012);A.top4([1.92,q*.64,1.78,q*.68,1.755,q*.665,1.9,q*.62],M.head,.012);
   A.top4([1.55,q*.24,1.28,q*.36,1.28,q*.56,1.5,q*.5],M.hole,.005)});louvres(A,-.95,.0,.8,.72,7)}}},
{name:'銀刺 V',pal:{a:'#a3a8ad',b:'#e01822',rim:'#15171a',rough:.3,metal:.9,caliper:'#e01822',band:'#e01822'},ex:[[-.13,.45],[.13,.45]],spec:{
 ends:[2.42,-2.3],axles:[1.36,-1.36],wheel:.355,tyre:[.28,.35],spokes:5,twin:1,round:.045,tuck:.1,bow:[.5,.14],valley:[.56,.74],cn:5.5,in:.58,hard:true,
 deck:[[2.42,.34],[2.1,.43],[1.1,.69],[.3,.78],[-.5,.84],[-1.3,.84],[-2.3,.78]],
 fender:[[2.42,.34],[2.12,.5],[1.75,.72],[1.36,.81],[1,.79],[.72,.7],[.2,.7],[-.4,.78],[-.95,.95],[-1.36,.98],[-1.9,.93],[-2.3,.86]],
 width:[[2.42,.84],[2.05,.95],[1.36,1.01],[.98,1.0],[.66,.88],[-.1,.88],[-.65,.99],[-1.36,1.04],[-2.3,.96]],
 roof:[[1.24,.67],[.8,.88],[.35,1.06],[0,1.12],[-.4,1.11],[-.9,1.0],[-2,.8]],cabin:[[1.24,.66],[.3,.7],[-.3,.66],[-.9,.5],[-2,.3]],
 sill:[[2.42,.13],[2,.09],[-1.7,.12],[-1.95,.2],[-2.3,.38]],sculpt:(x,y)=>.13*ss(.7,-.2,x)*ss(-.66,-.4,x)*ss(.16,.4,y)*ss(.76,.55,y),
 topArt(g,p){for(const q of[-1,1]){poly(g,'#1a1c1f',2.6,q*.34,1.2,q*.56,1.2,q*.6,2.6,q*.42);poly(g,'#1a1c1f',-.9,q*.34,-2.6,q*.5,-2.6,q*.62,-1,q*.55)}},
 sideArt(g,p){poly(g,'#1a1c1f',2.6,0,2.6,.2,1.9,.17,-1.8,.2,-2.6,.42,-2.6,0);poly(g,p.b,2.6,.195,1.9,.165,-1.8,.195,-2.6,.315,-2.6,.335,-1.8,.215,1.9,.185,2.6,.215)},
 frontArt(g,p){mesh(g,-.9,.12,1.8,.16);for(const q of[-1,1])poly(g,p.a,q*.08,.4,q*.14,.26,q*.3,.14,q*.4,.14,q*.3,.3,q*.7,.28,q*.8,.14,q*.9,.14,q*.9,.44)},
 rearArt(g,p){mesh(g,-.86,.42,1.72,.34);poly(g,p.a,-1,.74,1,.74,1,1,-1,1);poly(g,p.b,-.9,.3,.9,.3,.9,.315,-.9,.315)},
 parts(A,p,t){const red=new THREE.MeshStandardMaterial({color:p.b,roughness:.4});splitter(A,2.4,.97,.1);A.floor([2.5,-.44,2.5,.44,2.35,.5,2.35,-.5],.104,.008,red);A.floor([1.0,-.99,1.0,.99,-1,1.0,-1,-1.0],.07,.02);diffuser(A,-2.26,.78,8,.26);
  A.screen(1.2,.3,.92,.84,M.glass);
  A.both(q=>{A.cab4([.72,.14,-.42,.14,-.3,.82,.2,.84],q,M.glass);A.plate([1,.1,-1,.1,-1,.135,1,.115],q*.995,.012,red);A.side4([-.05,.28,-.58,.24,-.66,.72,-.44,.72],q,M.hole);
   A.top4([2.16,q*.6,1.78,q*.72,1.5,q*.9,1.86,q*.88],M.black,.005);A.top4([2.1,q*.62,1.78,q*.735,1.75,q*.765,2.06,q*.66],M.head,.012);A.top4([1.8,q*.75,1.56,q*.87,1.545,q*.845,1.77,q*.73],M.head,.012);
   A.top4([1.62,q*.3,1.3,q*.34,1.3,q*.54,1.56,q*.46],M.hole,.005);
   A.tail([q*.34,.6,q*.58,.66,q*.86,.79,q*.86,.755,q*.62,.645,q*.8,.52,q*.76,.52,q*.57,.63,q*.34,.57],-2.33,t);
   A.plate([-1.9,.88,-2.06,1.2,-2.66,1.28,-2.6,1.1,-2.36,.86],q*.9,.02)});
  A.foil(-2.4,1.2,.32,1.8,.14);A.both(q=>A.plate([-2.0,.8,-2.2,.78,-2.48,1.18,-2.32,1.19],q*.34,.02));
  A.plate([-.35,1.1,-1,1.2,-2.3,1.26,-2.4,1.2,-2.25,.78,-1,.96],0,.014,new THREE.MeshPhysicalMaterial({color:p.a,metalness:.9,roughness:.3,clearcoat:1}));
  for(let i=0;i<6;i++){const x=-.8-i*.2;A.both(q=>A.top4([x,q*.05,x-.04,q*.34,x-.15,q*.34,x-.11,q*.05],M.hole,.006))}
  A.mirror(.86,.9,.96,M.carbon);for(const z of[-.13,.13])A.tube(z,.45,.06,-2.34)}}},
{name:'旭浪 GT',pal:{a:'#cf1020',b:'#f4f4f1',c:'#1c2f9c',rim:'#15171a',rough:.3,metal:.1},ex:[[-.1,.42],[.1,.42]],spec:{
 ends:[2.28,-2.2],axles:[1.3,-1.32],wheel:.345,tyre:[.3,.33],spokes:12,round:.12,tuck:.06,bow:[.4,.14],valley:[.5,.84],cn:5.5,in:.58,
 deck:[[2.28,.46],[1.95,.62],[1.4,.72],[1,.79],[.2,.86],[-.6,.92],[-1.3,.96],[-1.9,.95],[-2.2,.9]],
 fender:[[2.28,.46],[2.05,.6],[1.7,.75],[1.3,.83],[.9,.81],[.3,.78],[-.3,.83],[-.9,.95],[-1.35,1.0],[-1.85,.96],[-2.2,.9]],
 width:[[2.28,.86],[2,.95],[1.3,1],[.9,.98],[.4,.92],[-.3,.92],[-.8,.98],[-1.35,1.01],[-2.2,.94]],
 roof:[[1.12,.78],[.75,.95],[.3,1.13],[-.05,1.2],[-.45,1.2],[-1,1.12],[-2,.94]],cabin:[[1.12,.72],[.3,.7],[-.4,.67],[-1,.58],[-2,.44]],
 sill:[[2.28,.14],[1.9,.1],[-1.7,.12],[-1.9,.2],[-2.2,.38]],sculpt:(x,y)=>.08*ss(.8,-.1,x)*ss(-.74,-.5,x)*ss(.2,.4,y)*ss(.82,.62,y),
 topArt(g,p){poly(g,p.b,2.6,-.5,1.75,-.56,1.6,-.3,1.6,.3,1.75,.56,2.6,.5);for(let i=-7;i<=7;i++)poly(g,p.b,1.62,i*.05-.012,1.15,i*.066-.004,1.15,i*.066+.004,1.62,i*.05+.012);
  poly(g,p.b,-.5,-2,-.8,0,-.5,2,-3,2,-3,-2);for(const q of[-1,1])for(let i=0;i<7;i++)poly(g,i%2?p.a:p.c,-1.2-i*.15,q*1.1,-1.6-i*.15,q*.66,-1.67-i*.15,q*.66,-1.27-i*.15,q*1.1)},
 sideArt(g,p){poly(g,p.b,-.3,1.3,-.9,.1,-3,.1,-3,1.3);poly(g,p.c,-.55,.78,-.95,0,-2.6,0,-2.6,.66);for(let i=0;i<9;i++)poly(g,p.a,-.7-i*.16,.8,-1.1-i*.16,0,-1.16-i*.16,0,-.76-i*.16,.8);poly(g,'#15181b',1,0,1,.17,-1,.17,-1,0)},
 frontArt(g,p){for(const q of[-1,1]){poly(g,p.b,q*.34,.5,q*.5,.3,q*.34,.12,q*.5,.12,q*.64,.3,q*.95,.34,q*.95,.52);poly(g,p.a,q*.9,0,q*1,0,q*1,.5,q*.9,.5)}mesh(g,-.4,.15,.8,.24);mesh(g,-.88,.15,.26,.14);mesh(g,.62,.15,.26,.14)},
 rearArt(g,p){mesh(g,-.5,.5,1,.18);poly(g,p.b,-1,.72,1,.72,1,1,-1,1);for(const q of[-1,1])poly(g,p.c,q*1,.2,q*1,.64,q*.6,.6,q*.5,.34,q*.62,.2)},
 parts(A,p,t){gtParts(A,p,t,{x:-2.2,wy:1.32,end:p.c,num:'18',numC:'#15181b',numB:'#fff',ty:.42});
  A.both(q=>{A.tail([q*.42,.7,q*.84,.74,q*.88,.8,q*.8,.79,q*.42,.735],-2.235,t);A.tail([q*.6,.66,q*.86,.69,q*.86,.705,q*.6,.675],-2.225,t);A.top4([2.1,q*.54,1.98,q*.84,1.72,q*.89,1.86,q*.58],M.black,.005);for(let i=0;i<4;i++){const a=2.03-i*.05,b=.6+i*.065;A.top4([a,q*b,a-.045,q*b,a-.06,q*(b+.045),a-.01,q*(b+.045)],M.head,.012)}
   A.top4([1.34,q*.3,1.2,q*.34,1.14,q*.56,1.26,q*.54],M.hole,.005)});louvres(A,-1.05,0,.7,.62,6)}}},
{name:'翠影 GT',pal:{a:'#ece2cb',b:'#143a2e',c:'#e48a35',band:'#e9eef2',rim:'#15171a',caliper:'#2a62c9',rough:.32,metal:.05},ex:[[-.3,.4],[.3,.4]],spec:{
 ends:[2.36,-2.2],axles:[1.44,-1.3],wheel:.35,tyre:[.3,.33],spokes:10,twin:1,round:.13,tuck:.06,bow:[.46,.16],valley:[.5,.84],cn:5.5,in:.58,
 deck:[[2.36,.58],[2.15,.72],[1.7,.83],[1,.9],[.5,.93],[-.5,.96],[-1.3,.99],[-1.9,.95],[-2.2,.87]],
 fender:[[2.36,.54],[2.15,.68],[1.8,.82],[1.44,.89],[1.05,.87],[.5,.83],[-.2,.85],[-.85,.97],[-1.3,1.02],[-1.8,.96],[-2.2,.85]],
 width:[[2.36,.84],[2.1,.95],[1.44,1.01],[1,.97],[.5,.91],[-.2,.91],[-.75,.98],[-1.3,1.02],[-2.2,.93]],
 roof:[[.62,.91],[.3,1.06],[-.1,1.21],[-.5,1.265],[-.95,1.23],[-1.5,1.11],[-2.1,.9]],cabin:[[.62,.74],[-.2,.71],[-.9,.66],[-1.5,.56],[-2.1,.42]],
 sill:[[2.36,.14],[2,.1],[-1.8,.2],[-2.2,.38]],sculpt:(x,y)=>.05*ss(.9,.4,x)*ss(-.7,-.2,x)*ss(.2,.36,y)*ss(.78,.6,y),
 topArt(g,p){poly(g,p.b,1.95,-.3,1.5,-.62,.4,-.9,-.9,-1.2,-3,-.5,-3,.5,-.9,1.2,.4,.9,1.5,.62,1.95,.3);poly(g,p.a,1.5,-.16,.66,-.5,.66,.5,1.5,.16);
  g.strokeStyle='#d8a545';g.lineWidth=.008;for(let i=0;i<34;i++){const x=1.7-i*.13,z=Math.sin(i*2.4)*.62;for(let k=1;k<4;k++){g.beginPath();g.ellipse(x,z,.07*k,.05*k*(1+.4*Math.sin(i)),i,0,7);g.stroke()}}
  for(const q of[-1,1]){poly(g,p.a,2.6,q*.74,1.1,q*.72,.2,q*.9,.2,q*1.2,2.6,q*1.2);poly(g,p.a,-.7,q*.94,-1.2,q*.78,-2.6,q*.7,-2.6,q*1.2,-.7,q*1.2)}},
 sideArt(g,p){poly(g,p.b,1.05,0,1.05,.3,.4,.36,-.3,.3,-.7,.46,-1,.3,-2.6,.44,-2.6,0);poly(g,p.c,1.05,.13,-1,.13,-1,.16,1.05,.16);g.strokeStyle='#d8a545';g.lineWidth=.008;for(let i=0;i<7;i++)for(let k=1;k<3;k++){g.beginPath();g.ellipse(.8-i*.26,.22,.07*k,.035*k,i,0,7);g.stroke()}},
 frontArt(g,p){poly(g,p.a,-1,.3,-.62,.3,-.5,.56,.5,.56,.62,.3,1,.3,1,1,-1,1);poly(g,p.c,-.66,.2,-.52,.56,.52,.56,.66,.2,.62,.2,.49,.53,-.49,.53,-.62,.2);for(let i=-7;i<=7;i++){g.fillStyle='#3a3f44';g.fillRect(i*.062-.011,.22,.022,.28)}for(const q of[-1,1])mesh(g,q>0?.7:-.92,.16,.22,.16)},
 rearArt(g,p){poly(g,p.a,-1,.56,1,.56,1,1.1,-1,1.1);poly(g,p.b,-.5,.6,.5,.6,.44,.78,-.44,.78);mesh(g,-.8,.34,1.6,.16);poly(g,p.c,-.95,.52,.95,.52,.95,.54,-.95,.54)},
 parts(A,p,t){const or=new THREE.MeshPhysicalMaterial({color:p.c,clearcoat:1,roughness:.4});gtParts(A,p,t,{x:-2.2,wy:1.36,end:p.c,num:'41',numC:'#fff',numB:'#1e4f9e',sh:-.5,my:1.06,mir:or,ty:.4,tz:2.5});
  A.both(q=>{A.tail([q*.46,.72,q*.82,.74,q*.84,.8,q*.78,.82,q*.46,.765],-2.235,t);
   A.top4([2.2,q*.56,2.06,q*.84,1.72,q*.87,1.84,q*.62],M.black,.006);A.top4([2.14,q*.6,2.03,q*.81,1.99,q*.8,2.1,q*.58],M.head,.012);A.top4([1.98,q*.64,1.94,q*.8,1.84,q*.8,1.88,q*.66],M.head,.012);
   for(let i=0;i<4;i++)A.top4([1.3-i*.09,q*.36,1.26-i*.09,q*.36,1.2-i*.09,q*.58,1.24-i*.09,q*.58],M.hole,.006)})}}},
{name:'白刃 R',pal:{a:'#f0f1f1',b:'#d3121f',c:'#14171a',rim:'#101214',rough:.3,metal:.05},ex:[[-.34,.4],[.34,.4]],spec:{
 ends:[2.32,-2.3],axles:[1.38,-1.38],wheel:.355,tyre:[.31,.33],spokes:6,twin:1,round:.085,tuck:.06,bow:[.3,.1],valley:[.56,.86],cn:6,in:.58,hard:true,
 deck:[[2.32,.66],[2.05,.78],[1.4,.87],[.8,.93],[.2,.96],[-1.3,1.03],[-2,1.03],[-2.3,1.0]],
 fender:[[2.32,.62],[2.05,.78],[1.7,.9],[1.38,.94],[.98,.92],[.4,.88],[-.3,.92],[-.9,1.03],[-1.38,1.07],[-1.9,1.03],[-2.3,.98]],
 width:[[2.32,.88],[2.05,.97],[1.38,1.03],[.95,1.0],[.5,.92],[-.3,.92],[-.8,1.0],[-1.38,1.04],[-2.3,.97]],
 roof:[[.85,.92],[.45,1.11],[.05,1.29],[-.35,1.35],[-.8,1.33],[-1.4,1.19],[-2.05,1.03]],cabin:[[.85,.76],[0,.73],[-.6,.7],[-1.3,.62],[-2.05,.54]],
 sill:[[2.32,.14],[2,.1],[-1.85,.2],[-2.3,.38]],sculpt:(x,y)=>.05*ss(.8,.3,x)*ss(-.74,-.4,x)*ss(.2,.4,y)*ss(.84,.66,y),
 topArt(g,p){poly(g,p.c,1.95,-.42,1.4,-.6,1.5,-.44,1.25,-.5,1.34,-.3,1.34,.3,1.25,.5,1.5,.44,1.4,.6,1.95,.42);poly(g,p.b,.2,-.7,-.5,-.4,-.5,.4,.2,.7,-.3,.72,-1,.5,-1,-.5,-.3,-.72);
  for(const q of[-1,1]){poly(g,p.b,2.6,q*.5,1.2,q*.72,.8,q*.9,1.3,q*.84,2.6,q*.68);poly(g,p.b,-.7,q*1.2,-1,q*.76,-2.6,q*.6,-2.6,q*.78,-1.2,q*.9,-1,q*1.2)}},
 sideArt(g,p){poly(g,p.b,1,.14,.2,.3,-.5,.5,-.9,1.1,-1.15,1.1,-.75,.44,0,.2,.6,.1);poly(g,p.b,-1.9,1.1,-2.1,.3,-2.6,.3,-2.6,1.1);poly(g,p.c,1.1,0,1.1,.16,-1.1,.16,-1.1,0)},
 frontArt(g,p){poly(g,p.a,-1,0,-.66,0,-.6,.5,-.46,.56,.46,.56,.6,.5,.66,0,1,0,1,1,-1,1);poly(g,p.b,-.66,.1,-.6,.5,-.46,.56,.46,.56,.6,.5,.66,.1,.61,.1,.56,.48,.44,.53,-.44,.53,-.56,.48,-.61,.1);mesh(g,-.52,.16,1.04,.34,'#2c3136');g.fillStyle='#4a5056';g.fillRect(-.53,.34,1.06,.025)},
 rearArt(g,p){poly(g,p.a,-1,.54,1,.54,1,1.2,-1,1.2);poly(g,p.c,-.92,.68,.92,.68,.9,.88,-.9,.88);mesh(g,-.8,.34,1.6,.16);for(const q of[-1,1])poly(g,p.b,q*1,.3,q*1,.66,q*.84,.62,q*.76,.5,q*.84,.3)},
 parts(A,p,t){const red=new THREE.MeshPhysicalMaterial({color:p.b,clearcoat:1,roughness:.35});gtParts(A,p,t,{x:-2.28,wy:1.5,end:p.c,num:'32',numC:'#fff',numB:p.c,sh:-.27,my:1.08,mir:red,ty:.4,tz:2.8});
  const hex=(z,y,r,k)=>{const a=[];for(let i=0;i<6;i++)a.push(z+r*Math.cos(i*Math.PI/3)*k,y+r*Math.sin(i*Math.PI/3));return a};
  A.both(q=>{for(const[z,rr]of[[.76,.075],[.55,.065]]){const o=A.tail(hex(z*q,.78,rr,1),-2.335,t);const m=A.tail(hex(z*q,.78,rr*.5,1),-2.342,M.black)}
   A.top4([2.16,q*.66,2.06,q*.9,1.66,q*.9,1.9,q*.68],M.black,.006);for(const[x,z]of[[2.04,.74],[1.9,.8]])A.top4([x,q*(z-.05),x,q*(z+.05),x-.09,q*(z+.05),x-.09,q*(z-.05)],M.head,.012);
   A.top4([1.2,q*.4,1.02,q*.44,1,q*.6,1.14,q*.6],M.hole,.006);A.plate([2.2,.52,1.95,.6,1.95,.615,2.2,.535],q*.96,.12)})}}}
];
function gtParts(A,p,t,o){
 const x=o.x;splitter(A,2.26,.98,.13);A.floor([.95,-1,.95,1,-.98,1,-.98,-1],.075,.022);diffuser(A,x+.02,.72,7,.24);const c=o.sh||0;A.screen(1.1+c,.28+c,.93,.86,M.glass);
 A.both(q=>{A.cab4([.74+c,.14,-.5+c,.14,-.46+c,.84,.14+c,.86],q,M.glass);A.cab4([-.58+c,.2,-1.1+c,.24,-.92+c,.66,-.54+c,.8],q,M.glass);if(o.sh)A.side4([.98,.3,.78,.3,.68,.66,.86,.7],q,M.hole);else A.side4([-.3,.32,-.66,.3,-.74,.78,-.5,.78],q,M.hole);
  A.plate([2.12,.26,1.86,.34,1.86,.355,2.12,.275],q*.93,.14);A.plate([2.1,.4,1.9,.46,1.9,.475,2.1,.415],q*.94,.1);
  // swan-neck wing mounts
  A.plate([x+.5,.9,x+.34,.9,x+.22,1.3,x+.1,o.wy+.11,x-.1,o.wy+.12,x-.12,o.wy+.04,x-.02,o.wy+.05,x+.1,1.24,x+.2,1.0],q*.36,.016,M.steel);
  A.plate([x+.14,o.wy-.13,x+.14,o.wy+.09,x-.26,o.wy+.12,x-.26,o.wy-.09],q*.94,.016,new THREE.MeshPhysicalMaterial({color:o.end,clearcoat:1,roughness:.35}));
  A.side4(q>0?[-.0,.36,.46,.36,.46,.68,0,.68]:[0,.36,.46,.36,.46,.68,0,.68],q,A.decal(o.num,o.numB,o.numC,300,240),.009)});
 A.foil(x-.04,o.wy,.36,1.86,.14);A.mirror(.72+c,o.my||.97,.88,o.mir||M.carbon);
 for(const z of[-.12,.12])A.tube(z*(o.tz||1),o.ty||.5,.055,x-.04);
 const rod=new THREE.Mesh(new THREE.CylinderGeometry(.004,.004,.34),M.black);rod.position.set(-.3,1.34,.1);A.add(rod);
}

/* ---------- traffic ---------- */
const TAXI={name:'taxi',pal:{a:'#f2b600',b:'#f2b600',rim:'#9da2a7',rough:.35,metal:.05},ex:[],spec:{
 ends:[2.25,-2.25],axles:[1.35,-1.35],wheel:.32,tyre:[.2,.2],spokes:8,round:.1,tuck:.06,bow:[.25,.14],valley:[.6,.95],cn:8,in:.62,gap:.04,poke:.03,
 deck:[[2.25,.66],[1.9,.8],[1,.93],[0,.97],[-1.4,1.02],[-2.25,.98]],fender:[[2.25,.64],[1.8,.8],[1.2,.88],[0,.93],[-1.4,.98],[-2.25,.94]],
 width:[[2.25,.8],[1.8,.88],[0,.9],[-1.8,.89],[-2.25,.82]],roof:[[1.15,.9],[.7,1.18],[.25,1.42],[-.3,1.47],[-.9,1.42],[-1.35,1.2],[-1.75,1]],cabin:[[1.15,.78],[0,.78],[-1,.76],[-1.75,.74]],
 sill:[[2.25,.22],[1.8,.18],[-1.8,.18],[-2.25,.26]],
 frontArt(g,p){g.fillStyle=p.a;g.fillRect(-1,0,2,1);g.fillStyle='#111';g.fillRect(-.45,.3,.9,.2)},
 rearArt(g,p){g.fillStyle=p.a;g.fillRect(-1,0,2,1.2);g.fillStyle='#15181b';g.fillRect(-.82,.2,1.64,.16);g.fillStyle='#eef0f0';g.fillRect(-.24,.56,.48,.16);g.fillStyle='#22262a';g.fillRect(-.16,.61,.32,.06)},
 parts(A,p,t){A.screen(1.08,.34,.92,.84,M.glass);A.screen(-1.66,-1.0,.86,.82,M.glass);A.both(q=>{A.cab4([.72,.12,-.16,.12,-.16,.84,.2,.84],q,M.glass);A.cab4([-.24,.12,-1.25,.12,-1,.84,-.24,.84],q,M.glass);A.tail([q*.5,.74,q*.8,.74,q*.8,.88,q*.5,.88],-2.25,t);A.top4([2.15,q*.5,1.9,q*.5,1.84,q*.82,2.06,q*.78],M.head,.01)});
  A.box(-.2,1.53,0,.16,.11,.42,new THREE.MeshStandardMaterial({color:'#fff6c8',emissive:'#ffe9a0',emissiveIntensity:.5}));A.mirror(.7,1.02,.98,M.black)}}};
const VAN={...TAXI,name:'sedan',pal:{a:'#c9d1d6',b:'#c9d1d6',rim:'#9da2a7',rough:.3,metal:.6},spec:{...TAXI.spec,parts(A,p,t){const b=A.box;A.box=(x,y,...r)=>y>1.5?null:b(x,y,...r);TAXI.spec.parts(A,p,t)}}};
function truck(){
 mats();const G=new THREE.Group(),P=(c,r=.45,m=.1)=>new THREE.MeshPhysicalMaterial({color:c,roughness:r,metalness:m,clearcoat:.5}),B=(x,y,z,l,h,w,m)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(l,h,w),m);b.position.set(x,y,z);G.add(b)};
 const t=new THREE.MeshStandardMaterial({color:'#3a0204',emissive:'#ff1608',emissiveIntensity:1.1}),blue=P('#2572ab'),al=P('#c9ced2',.35,.8);
 B(-.7,1.72,0,3.9,2.2,2.1,blue);B(1.95,1.25,0,1.2,1.7,2,P('#eef1f2'));B(0,.5,0,4.8,.16,1.3,M.black);
 for(const q of[-1,1]){B(-2.67,1.74,q*.51,.03,2.04,.98,P('#3283bd'));for(const z of[.25,.75])B(-2.7,1.74,q*z,.03,2,.025,al);B(-2.69,1.4,q*.5,.04,.05,.5,al);B(-2.68,.66,q*.88,.04,.12,.24,t);B(-2.68,1.72,q*1.03,.05,2.14,.05,al)}
 B(-2.68,2.8,0,.05,.05,2.1,al);B(-2.7,.48,0,.06,.1,1.9,al);B(-2.71,.66,0,.03,.14,.42,P('#eef0f0'));B(2.56,1.55,0,.02,.7,1.8,M.glass);
 for(const x of[1.7,-1.6])for(const q of[-1,1])wheel(G,x,q,1.02,.42,.3,{spokes:8},{rim:'#9da2a7'});
 const sh=new THREE.Mesh(new THREE.PlaneGeometry(6.4,3.5),new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,map:canvas(256,128,g=>{g.filter='blur(9px)';g.fillStyle='rgba(0,0,0,.9)';g.fillRect(34,24,188,80)})}));sh.rotation.x=-Math.PI/2;sh.position.y=.004;G.add(sh);Object.assign(G.userData,{tail:t,shadow:sh});return G;
}

/* ---------- race transporters: the tail door is a ramp, the trailer is hollow ---------- */
const RIGS=[{name:'銀翼運輸車',note:'流線車頭，黑色拖車',cab:'#b9bec3',box:'#15181b'},{name:'赤馳運輸車',note:'高頂車頭，全紅拖車',cab:'#b80d1c',box:'#b80d1c'}];
function rig(k){
 mats();const c=RIGS[k],O=new THREE.Group(),G=new THREE.Group();O.add(G);G.position.x=-8.35;
 const P=(col,r=.3,m=.2,o)=>new THREE.MeshPhysicalMaterial({color:col,roughness:r,metalness:m,clearcoat:.9,...o}),B=(x,y,z,l,h,w,m)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(l,h,w),m);b.position.set(x,y,z);G.add(b);return b};
 const paint=P(c.cab,k?.3:.28,k?.15:.55),box=P(c.box,.35,.15),grey=new THREE.MeshStandardMaterial({color:'#8d9398',roughness:.7}),tail=new THREE.MeshStandardMaterial({color:'#3a0204',emissive:'#ff1608',emissiveIntensity:1.1});
 const prof=(pts,w,m,bv=.1)=>{const q=new THREE.Shape();pts.forEach((a,i)=>a==='arch'?q.absarc(15.5,.5,.66,Math.PI,0,true):a.length>2?q.quadraticCurveTo(...a):i?q.lineTo(...a):q.moveTo(...a));const e=new THREE.Mesh(new THREE.ExtrudeGeometry(q,{depth:w-bv*2,bevelEnabled:true,bevelSize:bv,bevelThickness:bv,bevelSegments:5,curveSegments:36}),m);e.position.z=-w/2+bv;G.add(e);return e};
 // trailer
 const art=canvas(1360,295,g=>{g.scale(100,100);g.fillStyle=c.box;g.fillRect(0,0,13.6,2.95);const txt=(t,x,y,h,f)=>{g.font='italic 900 '+h+'px "Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';g.fillStyle=f;g.fillText(t,x,y)};
  if(k){for(const[f,o,w]of[['#fff',0,.11],['#f2c230',.13,.09],['#fff',.24,.03]]){g.strokeStyle=f;g.lineWidth=w;g.beginPath();g.moveTo(0,1.72+o);g.lineTo(9.3-o*.6,1.72+o);g.bezierCurveTo(10.1-o*.6,1.72+o,9.9-o*.6,2.5+o,10.7-o*.5,2.5+o);g.lineTo(13.6,2.5+o);g.stroke()}txt('極速車隊',1.1,1.25,.95,'#fff');g.fillStyle='#f2c230';g.fillRect(1.15,1.42,3.7,.05)}
  else{g.strokeStyle='#6d747a';g.lineWidth=.022;for(let i=1;i<9;i++){g.beginPath();g.ellipse(10.2,1.6,i*.55,i*.42,-.25,0,7);g.stroke()}g.strokeStyle='#e9a13b';g.lineWidth=.07;g.beginPath();g.ellipse(10.2,1.6,2.5,1.15,-.25,3.3,5.6);g.stroke();txt('極速狂飆',5.2,1.75,1.15,'#e8ecef');txt('賽車運輸',5.3,2.45,.5,'#e9a13b')}});
 const am=P('#ffffff',.35,.1,{map:art});
 for(const q of[-1,1]){B(6.8,2.525,q*1.25,13.6,2.95,.05,[grey,grey,box,box,grey,grey]);const a=new THREE.Mesh(new THREE.PlaneGeometry(13.6,2.95),am);a.position.set(6.8,2.525,q*1.28);if(q<0)a.rotation.y=Math.PI;G.add(a);
  B(.03,2.525,q*1.24,.1,2.95,.1,k?box:M.steel);B(.0,1.35,q*1.24,.13,.34,.07,tail);B(0,.8,q*1.05,.1,.12,.34,tail);
  B(7.2,.66,q*1.19,k?7:5.4,.62,.05,k?box:M.carbon);if(k)B(2.9,1.0,q*1.235,4.6,.14,.05,box)}
 B(6.8,4.02,0,13.6,.06,2.56,box);B(13.6,2.5,0,.06,3,2.5,box);B(6.8,1.0,0,13.6,.1,2.5,M.black);B(.03,4.0,0,.1,.1,2.5,k?box:M.steel);B(.05,.72,0,.1,.12,2.4,M.carbon);
 const strip=new THREE.MeshBasicMaterial({color:'#f4f8ff'});for(const q of[-1,1])B(6.8,3.93,q*.9,13,.03,.08,strip);B(6.8,1.06,0,13.5,.02,2.4,grey);
 const door=new THREE.Group(),dm=new THREE.Mesh(new THREE.BoxGeometry(2.9,.07,2.4),[grey,grey,grey,P(c.box,.35,.15),grey,grey]);dm.position.x=-1.45;door.add(dm);for(let i=0;i<9;i++){const b=new THREE.Mesh(new THREE.BoxGeometry(.04,.02,2.2),M.carbon);b.position.set(-.3-i*.3,.045,0);door.add(b)}
 const dz=new THREE.Mesh(new THREE.PlaneGeometry(2.4,2.9),P('#ffffff',.35,.1,{map:canvas(480,580,g=>{g.fillStyle=c.box;g.fillRect(0,0,480,580);g.strokeStyle=k?'#8c0814':'#3a4046';g.lineWidth=5;g.strokeRect(16,16,448,548);g.beginPath();g.moveTo(240,16);g.lineTo(240,564);g.stroke();g.textAlign='center';g.fillStyle=k?'#fff':'#e8ecef';g.font='italic 900 92px "Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';g.fillText(k?'極速車隊':'極速狂飆',240,250);g.fillStyle=k?'#f2c230':'#e9a13b';g.fillRect(70,286,340,10);for(let i=0;i<14;i++){g.fillStyle=i%2?'#fff':'#d3121f';g.fillRect(16+i*32,540,32,24)}})}));
 dz.rotation.set(0,-Math.PI/2,0);const dh=new THREE.Group();dh.add(dz);dh.rotation.z=Math.PI/2;dz.position.set(0,0,0);dh.position.set(-1.45,-.04,0);door.add(dh);door.position.set(0,1.05,0);G.add(door);
 // tractor
 B(13.6,.72,0,5.4,.34,1.1,M.black);B(15.5,.8,0,1.5,.8,1.75,M.black);{const a=k?paint:P('#9aa0a5',.3,.6);B(13.5,.62,0,1.9,.62,2.36,[a,a,M.black,M.black,a,a])}
 if(k)prof([[14.35,.45],[14.84,.45],'arch',[16.2,.4],[16.45,.36],[16.66,.6],[16.68,1.95],[16.5,2.85],[16.3,3.2],[16.05,3.78,15.2,3.86],[14.35,3.92]],2.48,paint,.09);
 else prof([[14.35,.45],[14.84,.45],'arch',[16.2,.38],[16.3,.36],[16.66,.5,16.68,1.0],[16.7,1.9],[16.62,2.9,16.2,3.4],[15.9,3.8,15.1,3.9],[14.35,3.92]],2.48,paint,.13);
 prof(k?[[16.2,2.0],[16.72,2.0],[16.54,2.86],[16.1,2.86]]:[[16.2,1.95],[16.75,1.95],[16.66,2.6,16.44,3.02],[16.0,3.02]],2.42,M.glass,.07);
 for(const q of[-1,1]){const pl=(p,z,m)=>{const h=new THREE.Shape();p.forEach((a,i)=>i?h.lineTo(...a):h.moveTo(...a));const e=new THREE.Mesh(new THREE.ExtrudeGeometry(h,{depth:.012,bevelEnabled:false}),m);e.position.z=q*z-(q<0?.012:0);G.add(e)};
  pl([[15.1,1.98],[16.35,1.98],[16.25,2.72],[15.35,2.76],[15.1,2.6]],1.238,M.glass);pl([[14.95,.9],[16.42,.9],[16.42,.915],[14.95,.915]],1.24,M.black);pl([[14.97,.9],[14.985,.9],[14.985,2.95],[14.97,2.95]],1.24,M.black);B(15.2,1.72,q*1.25,.2,.03,.02,M.carbon);
  B(14.12,2.5,q*1.16,.5,2.6,.05,paint);
  if(k){B(16.5,2.45,q*1.42,.16,.66,.24,paint);B(16.5,2.85,q*1.3,.05,.04,.2,M.black)}else B(16.45,2.95,q*1.36,.34,.07,.1,paint);
  const hl=new THREE.Mesh(new THREE.PlaneGeometry(k?.44:.5,k?.2:.34),k?M.head:new THREE.MeshBasicMaterial({transparent:true,map:canvas(200,136,g=>{g.fillStyle='#8fc4e8';g.beginPath();g.roundRect(4,4,192,128,40);g.fill();g.fillStyle='#fff';for(let i=0;i<12;i++)for(let j=0;j<8;j++){g.beginPath();g.arc(14+i*16+(j%2)*8,14+j*16,5,0,7);g.fill()}})}));hl.rotation.y=Math.PI/2;hl.position.set(k?16.775:16.83,k?.86:.84,q*.86);G.add(hl)}
 const gr=new THREE.Mesh(new THREE.PlaneGeometry(2.02,k?.8:.66),k?new THREE.MeshPhysicalMaterial({roughness:.5,map:canvas(400,160,g=>{g.fillStyle='#0b0c0e';g.fillRect(0,0,400,160);g.fillStyle='#7c0a15';for(let i=0;i<5;i++)g.fillRect(14,12+i*30,372,14)})}):new THREE.MeshBasicMaterial({map:canvas(808,264,g=>{g.fillStyle='#5f9fd0';g.fillRect(0,0,808,264);for(let i=0;i<52;i++)for(let j=0;j<17;j++){g.fillStyle=(i*7+j*3)%5?'#dff1ff':'#fff';g.beginPath();g.arc(8+i*16+(j%2)*8,8+j*16,5.4,0,7);g.fill()}})}));
 gr.rotation.y=Math.PI/2;gr.position.set(k?16.785:16.84,1.46,0);G.add(gr);B(16.74,.5,0,.1,.22,1.3,M.black);
 const bd=new THREE.Mesh(new THREE.PlaneGeometry(1.9,.3),new THREE.MeshPhysicalMaterial({roughness:.4,map:canvas(570,90,g=>{g.fillStyle=k?'#b80d1c':'#1b1f23';g.fillRect(0,0,570,90);g.fillStyle='#fff';g.textAlign='center';g.font='italic 900 66px "Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';g.fillText('極速狂飆',285,69)})}));bd.rotation.set(0,Math.PI/2,0);bd.position.set(k?16.42:16.35,3.22,0);bd.rotation.order='YXZ';bd.rotation.x=-.5;if(k)G.add(bd);
 const wp={rim:k?'#c9ced2':'#3a3f44',caliper:'#222'};for(const q of[-1,1]){for(const x of[1.7,3.0,4.3])wheel(G,x,q,1.24,.47,.34,{spokes:10},wp);wheel(G,12.0,q,1.24,.49,.5,{spokes:10},wp);wheel(G,15.5,q,1.27,.5,.34,{spokes:10},wp)}
 const sh=new THREE.Mesh(new THREE.PlaneGeometry(19,4.4),new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,map:canvas(512,128,g=>{g.filter='blur(8px)';g.fillStyle='rgba(0,0,0,.92)';g.fillRect(28,26,456,76)})}));sh.rotation.x=-Math.PI/2;sh.position.y=.004;O.add(sh);
 const ramp=t=>{const L=lerp(2.9,4.2,t);door.scale.x=L/2.9;door.rotation.z=lerp(-Math.PI/2,Math.asin(1.03/4.2),t)};ramp(0);
 O.userData={tail,shadow:sh,ramp,wheels:G.userData.wheels};return O;
}

/* ---------- studio: one WebGL renderer for the showroom and for the race sprites ---------- */
let R,scene,cam,envs={},key,fill,back,stage,cur,mirror;
const cache={};
const model=(id,pal)=>cache[id+(pal?.a||'')]??=id==='truck'?truck():id==='rig0'?rig(0):id==='rig1'?rig(1):makeBody((id==='taxi'?TAXI:id==='sedan'?VAN:LIST[id]).spec,{...(id==='taxi'?TAXI:id==='sedan'?VAN:LIST[id]).pal,...pal});
function env(mood){
 if(envs[mood])return envs[mood];
 const s=new THREE.Scene(),c={studio:['#2a2d31','#4b4f55','#101113'],gp:['#4379ab','#98b4c2','#3c403d'],coast:['#3579b4','#8fb4c4','#3d443f'],snow:['#5d88b4','#a9b6c2','#8d99a3'],city:['#15264a','#4a658c','#1a2028']}[mood];
 const t=canvas(16,256,g=>{const l=g.createLinearGradient(0,0,0,256);l.addColorStop(0,c[0]);l.addColorStop(.47,c[1]);l.addColorStop(.53,c[2]);l.addColorStop(1,c[2]);g.fillStyle=l;g.fillRect(0,0,16,256)});
 s.add(new THREE.Mesh(new THREE.SphereGeometry(20,24,16),new THREE.MeshBasicMaterial({map:t,side:THREE.BackSide})));
 const L=(x,y,z,w,h,i,col='#ffffff')=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(col).multiplyScalar(i),side:2}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m)};
 if(mood==='studio'){L(0,9,0,12,2,6);L(1,6,10,14,1.6,7);L(1,6,-10,14,1.6,7);L(0,1.9,13,22,1.5,2.4);L(0,1.9,-13,22,1.5,2.4);L(12,4,3,3,5,5);L(-11,5,0,10,1.6,6)}
 else if(mood==='city'){for(let i=0;i<7;i++){L(-12+i*4,5,9,.9,2.4,9,'#ffd48a');L(-12+i*4,5,-9,.9,2.4,7,i%2?'#8fdcff':'#ffd48a')}L(0,11,0,16,1,5,'#ffe2b0');L(-11,3,2,6,1.4,3,'#a9c8ff')}
 else{L(6,12,8,5,5,mood==='snow'?20:26,'#fff3dc');L(-10,6,0,12,3,2.2)}
 const p=new THREE.PMREMGenerator(R),e=p.fromScene(s,.02).texture;p.dispose();return envs[mood]=e;
}
function init(el){
 try{R=new THREE.WebGLRenderer({canvas:el,antialias:true,alpha:true,powerPreference:'high-performance'})}catch{return false}
 R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.05;scene=new THREE.Scene();cam=new THREE.PerspectiveCamera(30,1,.5,60);
 key=new THREE.DirectionalLight('#fff4e2',2.2);key.position.set(-3,6,4);fill=new THREE.DirectionalLight('#dfeaff',.9);fill.position.set(4,3,-5);back=new THREE.DirectionalLight('#ffffff',0);back.position.set(-8,2,1);scene.add(key,fill,back);
 stage=new THREE.Group();const f=new THREE.Mesh(new THREE.CircleGeometry(14,64),new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,map:canvas(512,512,g=>{const l=g.createRadialGradient(256,256,20,256,256,256);l.addColorStop(0,'rgba(74,79,86,.90)');l.addColorStop(.35,'rgba(44,48,53,.93)');l.addColorStop(1,'rgba(22,24,27,0)');g.fillStyle=l;g.fillRect(0,0,512,512)})}));
 f.rotation.x=-Math.PI/2;f.renderOrder=1;stage.add(f);stage.visible=false;scene.add(stage);return true;
}
const clear=()=>{if(cur)scene.remove(cur);if(mirror)scene.remove(mirror);cur=mirror=null};
/* picture of a car for the race: 4.2 m wide, tyres on the line 13% from the bottom */
function sprite(id,pal,yaw,brake,px,mood){
 const m=model(id,pal),w=Math.round(px),big=String(id).startsWith('rig'),h=Math.round(px*(big?5.6:id==='truck'?3.9:2.6)/4.2),H=h/w*4.2;clear();cur=m;scene.add(m);stage.visible=false;
 m.userData.shadow.renderOrder=0;m.userData.tail.emissiveIntensity=brake?5:mood==='city'?1.9:1.1;m.position.set(0,0,0);m.rotation.set(0,-yaw,0);m.userData.ramp?.(0);
 if(yaw){const c=-.7;m.position.set(c-c*Math.cos(yaw),0,-c*Math.sin(yaw))}
 const d=9,p=.25,ax=big?-8.3:-1.5;cam.fov=2*Math.atan(H/2/d)*180/Math.PI;cam.aspect=w/h;cam.position.set(ax-d*Math.cos(p),d*Math.sin(p),0);cam.up.set(0,1,0);cam.lookAt(ax,0,0);cam.near=3;cam.far=big?44:22;cam.updateProjectionMatrix();
 const feet=1-2*.34/H;cam.projectionMatrix.elements[9]+=feet;cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
 scene.environment=env(mood);key.intensity=mood==='city'?.5:mood==='studio'?2:2.6;fill.intensity=mood==='city'?.35:.8;back.intensity=mood==='city'?1.5:1.3;
 R.setPixelRatio(1);R.setSize(w,h,false);R.setClearColor(0,0);R.render(scene,cam);
 const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(R.domElement,0,0);return{c,w:4.2,r:h/w,o:.34/H};
}
function show(id,a,w,h,dpr,ox=0,view={}){
 if(cur!==model(id)||!mirror){clear();cur=model(id);scene.add(cur);mirror=cur.clone();mirror.scale.y=-1;scene.add(mirror);mirror.children.at(-1).visible=false}
 stage.visible=true;stage.scale.setScalar(String(id).startsWith('rig')?3:1);cur.position.set(0,0,0);mirror.position.set(0,-.002,0);cur.rotation.set(0,a,0);mirror.rotation.set(0,a,0);cur.userData.ramp?.(0);cur.userData.shadow.renderOrder=2;cur.userData.tail.emissiveIntensity=1.6;
 scene.environment=env('studio');key.intensity=1.5;fill.intensity=.9;back.intensity=0;
 const asp=w/h;cam.aspect=asp;cam.fov=26;const d=(view.fit||5.6)/2/Math.tan(13*Math.PI/180)/Math.min(asp*(view.use||1),1.7);cam.position.set(0,d*Math.sin(view.pitch||.17),d*Math.cos(view.pitch||.17));cam.near=1;cam.far=200;cam.up.set(0,1,0);cam.lookAt(0,view.y||.42,0);cam.updateProjectionMatrix();cam.projectionMatrix.elements[8]-=ox;cam.projectionMatrix.elements[9]-=view.oy||0;
 R.setPixelRatio(dpr);if(R.domElement.width!==Math.floor(w*dpr)||R.domElement.height!==Math.floor(h*dpr))R.setSize(w,h,false);R.render(scene,cam);
}
const snap=(id,w,h,a=-.72)=>{show(id,a,w,h,1,0,String(id).startsWith('rig')?{fit:17,pitch:.12,y:1.9}:{fit:5.3,use:1,pitch:.16});const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(R.domElement,0,0);return c};

/* ---------- arrival film: the transporter pulls in, drops its ramp, the field rolls out ---------- */
const film=(()=>{
 let F,t,cars,truckM,rigH,T0,sets={},set,skipY;
 const rampY=x=>x>=0?1.07:x<=-4.07?0:1.07*(1+x/4.07);
 const plane=(w,h,m,x,y,z,rx=-Math.PI/2,ry=0)=>{const p=new THREE.Mesh(new THREE.PlaneGeometry(w,h),m);p.position.set(x,y,z);p.rotation.set(rx,ry,0);return p};
 const std=(o)=>new THREE.MeshStandardMaterial({roughness:.9,...o});
 function build(T,bg,props){
  const S=new THREE.Group(),rep=(tx,a,b)=>{tx.wrapS=tx.wrapT=THREE.RepeatWrapping;tx.repeat.set(a,b);return tx};
  const asphalt=rep(canvas(512,512,g=>{g.fillStyle=T.road[0];g.fillRect(0,0,512,512);for(let i=0;i<9000;i++){g.fillStyle=Math.random()<.5?'rgba(255,255,255,.07)':'rgba(0,0,0,.12)';g.fillRect(Math.random()*512,Math.random()*512,2,2)}}),40,3);
  const turf=rep(canvas(256,256,g=>{g.fillStyle=T.ground[0];g.fillRect(0,0,256,256);g.fillStyle=T.ground[1];g.fillRect(0,0,128,256);for(let i=0;i<2600;i++){g.fillStyle=Math.random()<.5?'rgba(255,255,255,.08)':'rgba(0,0,0,.09)';g.fillRect(Math.random()*256,Math.random()*256,2,3)}}),24,24);
  S.add(plane(260,260,std({map:turf}),0,-.03,0),plane(260,11,std({map:asphalt,roughness:.85}),0,-.012,0));
  for(const q of[-1,1]){S.add(plane(260,.14,std({color:'#f2f3f1'}),0,-.006,q*5.2));S.add(plane(260,.55,std({map:rep(canvas(64,8,g=>{g.fillStyle=T.rum[0];g.fillRect(0,0,32,8);g.fillStyle=T.rum[1];g.fillRect(32,0,32,8)}),130,1)}),0,-.004,q*5.78))}
  const rail=(z,c)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(260,.5,.12),std({color:c,roughness:.6}));b.position.set(0,.5,z);S.add(b)};
  rail(-8.4,T.rail[0]);rail(8.4+3,T.rail[0]);
  const sky=canvas(2048,512,g=>{const l=g.createLinearGradient(0,0,0,400);l.addColorStop(0,T.sky[0]);l.addColorStop(1,T.sky[1]);g.fillStyle=l;g.fillRect(0,0,2048,512);for(const b of bg)for(let i=0;i<2;i++)g.drawImage(b,i*1024,190,1025,240);g.fillStyle=T.far;g.fillRect(0,428,2048,90)});
  const cy=new THREE.Mesh(new THREE.CylinderGeometry(125,125,70,48,1,true),new THREE.MeshBasicMaterial({map:sky,side:THREE.BackSide,toneMapped:false}));cy.position.y=23.5;S.add(cy);
  if(T.id==='gp'){
   const crowd=canvas(2048,256,g=>{g.fillStyle='#3b434b';g.fillRect(0,0,2048,256);const C=['#d33','#eee','#2b6cc4','#f2c230','#222','#e07b2d','#7a8a96','#3a9a5a'];for(let r=0;r<12;r++)for(let i=0;i<190;i++){if(Math.random()<.12)continue;const x=i*10.8+(r%2)*5,y=r*21+6;g.fillStyle=C[Math.random()*8|0];g.fillRect(x,y+7,8,11);g.fillStyle=['#e7b98f','#c98f63','#8d5d3d'][Math.random()*3|0];g.beginPath();g.arc(x+4,y+4,3.6,0,7);g.fill()}});
   const st=plane(110,11,std({map:crowd}),0,4.6,-19,-Math.PI/2+.62);S.add(st);const B=(x,y,z,a,b,c,m)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(a,b,c),m);o.position.set(x,y,z);S.add(o)};
   B(0,.75,-14.4,110,1.6,.3,std({map:rep(canvas(1024,64,g=>{['極速狂飆','SPEED','加速','全力衝線'].forEach((s,i)=>{g.fillStyle=['#c9141f','#14242b','#f4f4f2','#0f6fa8'][i];g.fillRect(i*256,0,256,64);g.fillStyle=i===2?'#14242b':'#fff';g.font='italic 900 42px "Noto Sans TC","PingFang TC",sans-serif';g.textAlign='center';g.fillText(s,i*256+128,48)})}),6,1)}));
   B(0,10.6,-19,112,.35,11.5,std({color:'#e9ecee'}));B(0,10.3,-13.3,112,.8,.2,std({color:'#c9141f'}));for(let i=-5;i<=5;i++)B(i*11,5.2,-23.6,.4,10.4,.4,std({color:'#c5cbd0'}));
   const fac=rep(canvas(512,384,g=>{g.fillStyle='#e9ecee';g.fillRect(0,0,512,384);g.fillStyle='#15191d';g.fillRect(40,216,432,168);g.fillStyle='#f4f8ff';g.fillRect(60,226,392,8);g.fillStyle='#c9141f';g.fillRect(0,186,512,18);const l=g.createLinearGradient(0,40,0,170);l.addColorStop(0,'#6fa3c4');l.addColorStop(1,'#2c4c61');g.fillStyle=l;g.fillRect(0,46,512,124);g.fillStyle='#dfe4e7';for(let i=0;i<5;i++)g.fillRect(i*126,46,8,124)}),16,1);
   const e=std({color:'#d5dadd'});B(0,4,21,100,8,9,[e,e,e,e,std({map:fac}),std({map:fac,roughness:.5})]);B(0,8.2,19.6,102,.4,12,e);
   const net=rep(canvas(64,64,g=>{g.strokeStyle='rgba(200,208,214,.55)';g.lineWidth=1.5;for(let i=-64;i<128;i+=16){g.beginPath();g.moveTo(i,0);g.lineTo(i+64,64);g.moveTo(i+64,0);g.lineTo(i,64);g.stroke()}}),170,3);S.add(plane(260,3.4,new THREE.MeshBasicMaterial({map:net,transparent:true,side:2}),0,2.4,-8.5,0));for(let i=-20;i<=20;i++)B(i*5,2,-8.55,.09,4.1,.09,std({color:'#aab2b8'}));
  }else for(let i=0;i<34;i++){const a=props[i%props.length],m=new THREE.Sprite(a.m??=new THREE.SpriteMaterial({map:Object.assign(new THREE.CanvasTexture(a.c),{colorSpace:THREE.SRGBColorSpace}),alphaTest:.3})),w=a.w*(.85+(i*7%5)*.07),h=w*a.c.height/a.c.width,sd=i%2?-1:1;m.scale.set(w,h,1);m.position.set(-52+(i>>1)*6.4+(i*13%4),h/2-.05,sd*(a.z+(i*5%6)));S.add(m)}
  return S;
 }
 return{
  start({rig:k,cars:ids,T,bg,props}){
   clear();stage.visible=false;if(!F){F=new THREE.Scene();const a=key.clone(),b=fill.clone(),c=back.clone();a.intensity=2.4;b.intensity=.8;c.intensity=.5;a.position.set(-6,9,8);F.add(a,b,c);F.userData={a,b,c};rigH=new THREE.Group();F.add(rigH)}
   if(set)F.remove(set);set=sets[T.id]??=build(T,bg,props);F.add(set);F.background=new THREE.Color(T.sky[0]);F.environment=env(T.id);const n=T.id==='city';F.userData.a.intensity=n?.9:1.8;F.userData.b.intensity=n?.5:.8;
   truckM=model('rig'+k);truckM.position.set(8.35,0,0);truckM.rotation.set(0,0,0);truckM.userData.ramp(0);truckM.userData.shadow.renderOrder=0;rigH.clear();rigH.add(truckM);
   cars=ids.map((id,i)=>{const m=model(id),h=new THREE.Group();m.position.set(0,0,0);m.rotation.set(0,0,0);m.userData.shadow.renderOrder=0;m.userData.tail.emissiveIntensity=1.6;h.add(m);h.rotation.order='YXZ';F.add(h);return{h,m,i,lx:99}});t=0;T0=T;
  },
  frame(dt,w,h,dpr){
   t+=dt;const me=cars.at(-1),V=7.4,asp=w/h;
   const e=clamp(t/3,0,1),rx=-40*Math.pow(1-e,2.2);const sp=rx-rigH.position.x;rigH.position.x=rx;for(const g of truckM.userData.wheels)g.rotation.z-=g.userData.q*sp/g.userData.R;truckM.userData.tail.emissiveIntensity=t>1.2?4.5:1.2;
   truckM.userData.ramp(ss(3,4.3,t));
   for(const c of cars){const s=(t-4.2)*V-c.i*6.3,f=Math.max(0,s-15),x=7.5-s-f*f*.035,side=c.i%2?1:-1,z=side*2.1*ss(-5,-15,x);
    c.h.visible=x<8.2&&x>-75&&t>3.2;if(!c.h.visible){c.lx=x;continue}
    const a=rampY(x-1.45),b=rampY(x+1.45),dz=side*2.1*(ss(-5,-15,x-.2)-ss(-5,-15,x))/.2;c.h.position.set(x,(a+b)/2,z);c.h.rotation.set(0,Math.PI+Math.atan(dz),0);c.h.rotation.z=Math.atan((a-b)/2.9);c.m.userData.shadow.visible=x<-4||x>1.4;
    if(c.lx<90)for(const g of c.m.userData.wheels)g.rotation.z-=g.userData.q*(c.lx-x)/g.userData.R;c.lx=x}
   const mx=me.h.position.x,mine=t>5&&me.h.visible&&mx<-8.2;let fov=asp<1?62:36;
   if(t<3.15){cam.position.set(25-t*1.1,1.35,asp<1?11:8.6);cam.lookAt(Math.max(rx+12,-6),2.1,0)}
   else if(!mine){const k=clamp((t-3.15)/9,0,1);cam.position.set(lerp(-11.5,-14.5,k),lerp(1.9,1.15,k),lerp(6.6,7.6,k));cam.lookAt(lerp(-.6,-4.2,k),lerp(1.7,1.0,k),0)}
   else{cam.position.set(mx+6.8,2.5,me.h.position.z*.9);cam.lookAt(mx-5,.7,me.h.position.z)}
   cam.up.set(0,1,0);cam.fov=fov;cam.aspect=asp;cam.near=.3;cam.far=320;cam.updateProjectionMatrix();
   R.setPixelRatio(dpr);if(R.domElement.width!==Math.floor(w*dpr)||R.domElement.height!==Math.floor(h*dpr))R.setSize(w,h,false);R.render(F,cam);
   return{done:mine&&mx<-31,phase:t<3?0:t<4.3?1:mine?3:2};
  },
  stop(){for(const c of cars||[]){F.remove(c.h);c.h.remove(c.m);c.m.userData.shadow.visible=true}cars=null;rigH?.clear()}
 }})();
return{LIST,RIGS,film,init,sprite,show,snap,ready:()=>!!R};
})();
