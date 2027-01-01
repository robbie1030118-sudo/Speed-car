/* 3D cars and container trucks, built from curves. Metres; +x is the nose, y is up, z is across.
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
 M.glass=P('#04070a',.04,.1,{envMapIntensity:.5});M.rubber=P('#17181a',.82,0);M.tread=P('#303234',.95,0);M.soot=P('#1c1d20',.7,.4,{side:2,envMapIntensity:.5});M.rim=P('#22252a',.3,.85);M.steel=P('#b4b9be',.28,1);M.disc=P('#6d7176',.4,.9);M.chrome=P('#e4e8ec',.12,1);
 M.head=new THREE.MeshStandardMaterial({color:'#fff',emissive:'#e8f4ff',emissiveIntensity:2.2});
 M.gloss=P('#0a0b0d',.16,.1,{clearcoat:1,clearcoatRoughness:.04,envMapIntensity:.8});M.lens=P('#3a0207',.12,.1,{clearcoat:1,envMapIntensity:.9});M.gun=P('#4a4f55',.34,.9,{side:2});M.ti=P('#7f8aa6',.24,1,{side:2});M.gold=P('#b98a3c',.3,.95);M.inner=P('#0d0e10',.7,.2,{side:2});M.dark=P('#050607',.9,0,{side:2,envMapIntensity:.35});
 M.led=new THREE.MeshStandardMaterial({color:'#fff',emissive:'#f2f8ff',emissiveIntensity:2.6,toneMapped:false});M.amber=new THREE.MeshStandardMaterial({color:'#3a1d00',emissive:'#ff8a14',emissiveIntensity:1.3});M.well=Object.assign(new THREE.MeshBasicMaterial({color:'#030405'}),{side:THREE.BackSide});
 M.cover=P('#ffffff',.03,0,{transparent:true,opacity:.13,depthWrite:false,envMapIntensity:1.5,clearcoat:1});M.pane=P('#05090c',.03,.1,{transparent:true,opacity:.66,depthWrite:false,envMapIntensity:1.15,clearcoat:1});M.silver=P('#c9ced3',.24,.9);M.satin=P('#121417',.45,.25);
 // carbon: two by two twill, one picture = eight threads
 M.weave=P('#ffffff',.42,.2,{clearcoat:.55,clearcoatRoughness:.12,envMapIntensity:.5,map:(t=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;return t})(canvas(128,128,g=>{for(let i=0;i<8;i++)for(let j=0;j<8;j++){const a=(i+j)%4<2,x=i*16,y=j*16,l=a?g.createLinearGradient(x,0,x+16,0):g.createLinearGradient(0,y,0,y+16);const k=a?['#15181b','#34393f','#15181b']:['#0a0b0d','#1b1f23','#0a0b0d'];k.forEach((c,n)=>l.addColorStop(n/2,c));g.fillStyle=l;g.fillRect(x,y,16,16)}}))});M.weave.userData.uv=[.036,.036];
 // wire mesh with real holes in it
 M.mesh=new THREE.MeshStandardMaterial({color:'#8c939b',roughness:.45,metalness:.75,side:2,alphaTest:.45,alphaToCoverage:true,map:(t=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;return t})(canvas(128,222,g=>{g.clearRect(0,0,128,222);g.strokeStyle='#33373c';g.lineWidth=17;const h=(x,y)=>{g.beginPath();for(let i=0;i<7;i++){const a=(i+.5)*Math.PI/3;g.lineTo(x+74*Math.cos(a),y+74*Math.sin(a))}g.stroke()};for(const[x,y]of[[0,0],[128,0],[64,111],[0,222],[128,222],[-64,111],[192,111]])h(x,y)}))});
}
const canvas=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'));const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t};
const poly=(g,c,...p)=>{g.fillStyle=c;g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.closePath();g.fill()};
/* openings are cut out of a painted face */
const cut=(g,holes=[])=>{g.globalCompositeOperation='destination-out';g.fillStyle='#000';for(const[p,,o={}]of holes)for(const q of o.one?[p]:[p,Shape.flip(p)]){g.beginPath();for(const[a,b]of Shape.round(q,o.r??.02))g.lineTo(a,b);g.closePath();g.fill()}g.globalCompositeOperation='source-over'};
const X0=-2.6,XL=5.2;
let Q=1; // geometry detail: 1 in the showroom, less on the track
const TX=new Map(); // painted textures, shared by both versions of a car. Key: car and paint

/* ---------- workshop: what every builder of bodies needs. Places are metres on the car ---------- */
/* B = {G, top(x,z), W(x), on(x,y,side,out) a point on its side, over(x,z,up) a point on top of it, kit} */
function helpers({G,top,W,on,over,kit}){
 const surf=(fn,nu,nv,uv,out,mat)=>{ // fn(u,v) -> Vector3
  nu=Math.max(2,Math.round(nu*Q));nv=Math.max(2,Math.round(nv*Q));
  const P=[],U=[],I=[];for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const u=i/nu,v=j/nv,p=fn(u,v);P.push(p.x,p.y,p.z);const q=uv?uv(p,u,v):[u,v];U.push(q[0],q[1])}
  const w=nv+1;for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=i*w+j;I.push(a,a+w,a+1,a+1,a+w,a+w+1)}
  const a=fn(.5,.5),b=fn(.51,.5).sub(a),c=fn(.5,.51).sub(a);if(b.cross(c).dot(out)<0)for(let i=0;i<I.length;i+=3)[I[i],I[i+1]]=[I[i+1],I[i]];
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);
  g.computeVertexNormals();const m=new THREE.Mesh(g,mat);G.add(m);return m};
 const A={G,top,W,on,surf,full:Q===1,
  text:(t,col,w,h)=>canvas(w,h,g=>{g.fillStyle=col;g.textAlign='center';g.textBaseline='middle';g.font='900 '+h*.78+'px "Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';g.fillText(t,w/2,h*.54)}),
  wing:f=>{if(!kit.w)f()}, // the wing the car came with
  add:m=>{G.add(m);return m},
  both:f=>{f(1);f(-1)},
  top4(c,mat,o=.007){return surf((u,v)=>over(lerp(lerp(c[0],c[2],u),lerp(c[6],c[4],u),v),lerp(lerp(c[1],c[3],u),lerp(c[7],c[5],u),v),o),26,26,null,V(0,1,0),mat)},
  side4(c,q,mat,o=.007){return surf((u,v)=>on(lerp(lerp(c[0],c[2],u),lerp(c[6],c[4],u),v),lerp(lerp(c[1],c[3],u),lerp(c[7],c[5],u),v),q,o),20,12,q>0?null:(p,u,v)=>[1-u,v],V(0,0,q),mat)},
  box(x,y,z,l,t,w,mat=M.carbon,rz=0,rx=0,ry=0){const m=new THREE.Mesh(new THREE.BoxGeometry(l,t,w),mat);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);return A.add(m)},
  // flat plate drawn in the side view (x,y), given a thickness across z
  plate(p,z,t,mat=M.carbon){const q=new THREE.Shape();for(let i=0;i<p.length;i+=2)i?q.lineTo(p[i],p[i+1]):q.moveTo(p[i],p[i+1]);const g=new THREE.ExtrudeGeometry(q,{depth:t,bevelEnabled:true,bevelThickness:.004,bevelSize:.004,bevelSegments:1});const m=new THREE.Mesh(g,mat);m.position.z=z-t/2;return A.add(m)},
  // flat plate drawn from above (x,z)
  floor(p,y,t,mat=M.carbon){const q=new THREE.Shape();for(let i=0;i<p.length;i+=2)i?q.lineTo(p[i],p[i+1]):q.moveTo(p[i],p[i+1]);const g=new THREE.ExtrudeGeometry(q,{depth:t,bevelEnabled:false});const m=new THREE.Mesh(g,mat);m.rotation.x=Math.PI/2;m.position.y=y+t;return A.add(m)},
  foil(x,y,ch,span,ang,mat=M.carbon){ // smooth wing section
  const q=new THREE.Shape(),n=14,pt=(t,u)=>{const th=.075*ch*Math.sqrt(Math.sin(Math.PI*Math.pow(t,.6))),cb=-.07*ch*Math.sin(Math.PI*t);return[ch*(.5-t),cb+u*th]};for(let i=0;i<=n;i++){const a=pt(i/n,1);i?q.lineTo(...a):q.moveTo(...a)}for(let i=n;i>=0;i--)q.lineTo(...pt(i/n,-1));
   const m=new THREE.Mesh(Shape.soft(new THREE.ExtrudeGeometry(q,{depth:span,bevelEnabled:false})),mat);m.rotation.z=-ang;m.position.set(x,y,-span/2);return A.add(m)},
  // glowing tail light, drawn from behind in (z,y)
  tail(p,x,mat){const q=new THREE.Shape();for(let i=0;i<p.length;i+=2)i?q.lineTo(p[i],p[i+1]):q.moveTo(p[i],p[i+1]);const m=new THREE.Mesh(new THREE.ExtrudeGeometry(q,{depth:.03,bevelEnabled:false}),mat);m.rotation.y=-Math.PI/2;m.position.x=x;return A.add(m)},
  tube(z,y,r,x,l=.16){const a=new THREE.Mesh(new THREE.CylinderGeometry(r,r,l,24,1,true),M.steelD||(M.steelD=Object.assign(M.steel.clone(),{side:2})));a.rotation.z=Math.PI/2;a.position.set(x,y,z);A.add(a);const b=new THREE.Mesh(new THREE.CircleGeometry(r*.96,24),M.hole);b.rotation.y=-Math.PI/2;b.position.set(x+.02,y,z);A.add(b)},
  mirror(x,y,z,mat){A.both(q=>{A.box(x,y-.03,q*(z-.11),.05,.015,.2,M.carbon);const m=new THREE.Mesh(new THREE.SphereGeometry(.1,18,12),mat);m.scale.set(.75,.55,1.05);m.position.set(x,y,q*z);A.add(m);A.box(x-.066,y,q*z,.008,.07,.15,M.glass)})},
  decal(t,bg,fg,w=256,h=256,round){return new THREE.MeshPhysicalMaterial({transparent:true,roughness:.4,clearcoat:1,map:canvas(w,h,g=>{if(bg){g.fillStyle=bg;g.beginPath();round?g.ellipse(w/2,h/2,w/2-3,h/2-3,0,0,7):g.roundRect(3,3,w-6,h-6,16);g.fill()}g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';g.font='italic 900 '+h*.68+'px "Barlow Condensed","Arial Narrow",sans-serif';g.fillText(t,w*.48,h*.54)})})},
  number(c,mat){A.top4(c,mat,.009)}
 };
 return A}
/* tools for one end of a car. map(across, up, how far out) puts a place on it into space */
function face(A,map,o){const{dir,red:tail,full}=o;
 const T={...o,map,
   add:(g,m)=>A.add(new THREE.Mesh(g,m)),
   // plate in the plane of the face, from c0 to c1 outwards
   one:(p,c0,c1,m,o={})=>T.add(Shape.plate(Shape.round(p,o.r??.008,full?3:1),c0,c1,{map,L:full?o.L??.1:T.Lr||.17,bevel:full?o.b??.003:0,holes:(o.holes||[]).map(h=>Shape.round(h,o.r??.008,full?3:1))}),m),
   put:(p,c0,c1,m,o={})=>{T.one(p,c0,c1,m,o);T.one(Shape.flip(p),c0,c1,m,{...o,holes:o.holes?.map(Shape.flip)})},
   // wire mesh inside an opening
   mesh:(p,c=-.02,o={})=>{for(const q of o.one?[p]:[p,Shape.flip(p)])T.add(Shape.sheet(Shape.round(q,o.r??.02,full?3:1),{map:(a,b)=>map(a,b,c),L:full?.14:.25,uv:(a,b)=>[a/(o.s||.021),b/(o.s||.021)/1.734]}),full?M.mesh:M.carbon)},
   // a line of light on a bed of gloss black. p = the points along it, w = its width, t = how much is left of it at both ends
   line:(p,w,o={})=>{const t=o.t||[1,1],c=o.c??.006,b=o.bed??.011;for(const q of o.one?[p]:[p,Shape.flip(p)]){const e=Shape.strip(q,w,...t);if(b)T.one(Shape.grow(e,b),c-.03,c-.003,o.bm||M.gloss,{r:.006,b:.002,L:o.L??T.L});T.one(e,c-.012,c+.001,o.m||tail,{r:.003,b:.0015,L:o.L??T.L})}},
   // something glowing: a thin bar of light, a little way inside
   lamp:(p,o={})=>{const c=o.c??-.02,m=o.m||tail;for(const q of o.one?[p]:[p,Shape.flip(p)])T.one(q,c-(o.t??.014),c,m,{r:o.r??.004,b:.002,L:o.L})},
   pipe:(z,y,r,o={})=>{const l=o.l??.17,m=o.m||M.ti,n=full?30:12,[px,py]=map(z,y,0),c=o.c??.03,prof=[[r*.9,-l],[r*.94,-.05],[r,-.012],[r+.004,0],[r-.001,.004],[r-.007,0]],soot=[[r-.007,0],[r-.009,-.02],[r*.84,-l*.9]];
    for(const[q,mm]of[[prof,m],[soot,M.soot]]){const g=new THREE.Mesh(new THREE.LatheGeometry(q.map(p=>new THREE.Vector2(p[0],p[1])),n),mm);g.rotation.z=-dir*Math.PI/2;g.position.set(px+dir*c,py,z);if(o.k)g.scale.set(1,1,o.k);A.add(g)}
    const b=new THREE.Mesh(new THREE.CircleGeometry(r*.9,n),M.hole);b.rotation.y=dir*Math.PI/2;b.position.set(px+dir*(c-l*.55),py,z);if(o.k)b.scale.x=o.k;A.add(b)}};
 return T}
/* soft shadow on the ground under a car */
function shade(G){
 const sh=new THREE.Mesh(new THREE.PlaneGeometry(6.4,3.3),new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,map:canvas(256,128,g=>{g.filter='blur(9px)';g.fillStyle='rgba(0,0,0,.9)';g.beginPath();g.roundRect(34,24,188,80,16);g.fill()})}));
 sh.rotation.x=-Math.PI/2;sh.position.y=.004;G.add(sh);return sh}

/* ---------- body. kit = parts from the garage (parts.js), tk = name of its painted textures ---------- */
function makeBody(s,pal,kit={},tk=s){
 mats();if(s.build)return Coach.make(s,pal,kit,{M,Q,helpers,face,shade});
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
 const A=helpers({G,top,W,kit,on(x,y,q,o=0){const r=rad(x),y1=top(x,W(x)-r)-r,z=side(x,clamp((y1-y)/(y1-Y(x)),0,1))[0];return bow(x,z,V(0,y,q*(z+o)))},over:(x,z,o)=>bow(x,z,V(0,top(x,z)+o,z))}),surf=A.surf;
 Object.assign(A,{D,F,C,Y,
  cab4(c,q,mat,o=.008){const f=(u,v)=>{const x=lerp(lerp(c[0],c[2],u),lerp(c[6],c[4],u),v),k=lerp(lerp(c[1],c[3],u),lerp(c[7],c[5],u),v),z=CW(x)*Math.pow(1-k,1/(s.cn||5));return V(x,D(x)+(C(x)-D(x))*k+o*.6,q*(z+o))};return surf(f,26,16,null,V(0,.4,q),mat)},
  screen(x0,x1,a,b,mat){return surf((u,v)=>{const x=lerp(x0,x1,u),z=(v*2-1)*CW(x)*lerp(a,b,u);return V(x,top(x,z)+.008,z)},26,40,null,V(.5,1,0),mat)}});
 // paint, with the wheel arches cut out per pixel
 const key=[xa,xb,R,RA,s.in||.5].join();
 const paint=(map,cut)=>{const m=new THREE.MeshPhysicalMaterial({map,roughness:pal.rough??.34,metalness:pal.metal??.25,clearcoat:pal.coat??1,clearcoatRoughness:.06,envMapIntensity:pal.env??.85,side:THREE.DoubleSide});
  if(cut)m.onBeforeCompile=q=>{q.vertexShader=q.vertexShader.replace('void main() {','varying vec3 vO;\nvoid main() {\nvO=position;');
   q.fragmentShader=q.fragmentShader.replace('void main() {',`varying vec3 vO;\nvoid main() {\nif(abs(vO.z)>${(s.in||.5).toFixed(3)}&&min(distance(vO.xy,vec2(${xa.toFixed(3)},${R.toFixed(3)})),distance(vO.xy,vec2(${xb.toFixed(3)},${R.toFixed(3)})))<${RA.toFixed(3)})discard;`)};
  if(cut)m.customProgramCacheKey=()=>key;return m};
 const K=300;if(!TX.has(tk))TX.set(tk,[canvas(XL*K,2.1*K,g=>{g.setTransform(K,0,0,K,-X0*K,1.05*K);g.fillStyle=pal.a;g.fillRect(-3,-2,6,4);s.topArt?.(g,pal)}),
  canvas(XL*K,1.3*K,g=>{g.setTransform(K,0,0,-K,-X0*K,1.3*K);g.fillStyle=pal.a;g.fillRect(-3,-1,6,3);s.sideArt?.(g,pal)}),
  canvas(1024,614,g=>{g.setTransform(487,0,0,-487,512,614);g.fillStyle=s.tail?pal.a:'#08090b';g.fillRect(-2,-1,4,3);if(s.tail){s.tail.art?.(g,pal,poly);cut(g,s.tail.holes)}else s.rearArt?.(g,pal)}),
  canvas(1024,614,g=>{g.setTransform(487,0,0,-487,512,614);g.fillStyle='#08090b';g.fillRect(-2,-1,4,3);s.frontArt?.(g,pal)})]);
 const[tT,tS,tR,tF]=TX.get(tk);
 const mT=paint(tT),mC=paint(tT,1),mS=paint(tS,1),uT=p=>[(p.x-X0)/XL,.5-p.z/2.1],uS=p=>[(p.x-X0)/XL,p.y/1.3],NX=140,lx=u=>lerp(xf,xr,u);
 surf((u,v)=>ring(lx(u),0,v*2-1),NX,150,uT,V(0,1,0),mT);
 for(const q of[-1,1]){surf((u,v)=>ring(lx(u),1,v,q),NX,8,uT,V(0,.5,q),mC);surf((u,v)=>ring(lx(u),2,v,q),NX,14,uS,V(0,0,q),mS)}
 const cap=(x,map,o)=>{const m=new THREE.MeshPhysicalMaterial({map,roughness:.5,metalness:.2,clearcoat:.5});surf((u,v)=>{const z=(u*2-1)*(W(x)-.004),w=W(x),r=rad(x),e=Math.abs(z)-(w-r),yt=e>0?top(x,w-r)-r+Math.sqrt(Math.max(0,r*r-e*e)):top(x,z);return bow(x,z,V(0,lerp(yt,Y(x),v),z))},60,10,p=>[p.z/2.1+.5,p.y/1.26],V(o,0,0),m)};
 cap(xf,tF,1);if(!s.tail)cap(xr,tR,-1);

 const tail=new THREE.MeshStandardMaterial({color:'#2a0004',emissive:'#ff0c12',emissiveIntensity:1.6,roughness:.3,toneMapped:false});A.red=tail;
 /* one end of the car: a skin with relief and real openings, and the tools that put things in and onto it. Places on it are (across, up, how far out). dir = 1 nose, -1 tail */
 const end=(dir,o,map2)=>{
  const x0=dir>0?xf:xr,w=W(x0),r=rad(x0),y1=top(x0,w-r)-r,yb=Y(x0),bw=dir>0?-s.bow[0]:s.bow[1],PR=curve(o.prof||[[0,0],[2,0]]),PE=o.edge?curve(o.edge):PR,rnd=o.round??.03;
  const wide=y=>y>=y1?w:side(x0,clamp((y1-y)/(y1-yb),0,1))[0],roof=a=>a>w-r?y1+Math.sqrt(Math.max(0,r*r-(a-w+r)**2)):top(x0,a);
  const rel=(z,y)=>{const a=Math.abs(z),t=clamp(Math.min(roof(Math.min(a,w))-y,y-yb,wide(y)-a)/rnd,0,1);return lerp(PR(y),PE(y),(a/w)**2)*Math.sqrt(1-(1-t)**2)};
  const map=(z,y,c=0)=>[x0+bw*(z/w)**2+dir*(rel(z,y)+c),y,z],full=Q===1;
  const skin=new THREE.MeshPhysicalMaterial({map:map2,roughness:pal.rough??.34,metalness:pal.metal??.25,clearcoat:pal.coat??1,clearcoatRoughness:.06,envMapIntensity:pal.env??.85,side:2,alphaTest:.5,alphaToCoverage:true});
  surf((u,v)=>{const k=u*2-1,y=lerp(roof(Math.abs(k)*w),yb,v);return V(...map(k*(v?wide(y):w),y))},84,30,p=>[p.z/2.1+.5,p.y/1.26],V(dir,0,0),skin);
  const T=face(A,map,{dir,red:tail,w,y1,yb,roof,wide,full,x:x0});
  for(const[p,d=.1,o2={}]of o.holes||[])for(const q of o2.one?[p]:[p,Shape.flip(p)]){const e=Shape.round(q,o2.r??.02,full?3:1);
   T.add(Shape.wall(e,-d,0,map),o2.wall||M.inner);if(!o2.open)T.add(Shape.sheet(e,{map:(a,b)=>map(a,b,-d),L:.14}),M.hole);if(full&&o2.rim!==0)T.add(Shape.bead(e.map(([a,b])=>map(a,b,0)),o2.rim||.0045),o2.lip||M.gloss)}
  return T};
 // dark inner structure, so nothing looks hollow
 A.box((xa+xb)/2,.3,0,xa-xb+1,.3,1.0,M.black);
 for(const x of[xa,xb])for(const q of[-1,1]){const l=new THREE.Mesh(new THREE.CylinderGeometry(RA+.012,RA+.012,.28,40,1,true),M.hole.clone());l.material.side=THREE.BackSide;l.rotation.x=Math.PI/2;l.position.set(x,R,q*(W(x)-.16));A.add(l);wheel(G,x,q,W(x)-(s.poke??.015),R,x===xa?s.tyre[0]:s.tyre[1],s,pal,kit.r)}
 if(s.tail)s.tail.parts(end(-1,s.tail,tR),A,pal,M);
 s.parts(A,pal,tail);const ex=Parts.fit(A,pal,s,kit);
 Object.assign(G.userData,{tail,shadow:shade(G),ex});
 return G;
}
function wheel(G,x,q,zo,R,w,s,pal,sty){
 const o=new THREE.Group(),g=new THREE.Group(),r=R*.72,pr=[[r,-w/2],[R*.93,-w/2],[R*.985,-w/2+.025],[R,-w/2+.055],[R,w/2-.055],[R*.985,w/2-.025],[R*.93,w/2],[r,w/2]].map(p=>new THREE.Vector2(...p));
 const seg=Math.round(lerp(14,56,(Q-.2)/.8)),L=(p,m)=>{const a=new THREE.Mesh(new THREE.LatheGeometry(p,seg),m);a.rotation.x=Math.PI/2;g.add(a);return a};
 L(pr,M.rubber);
 if(pal.band){const b=new THREE.Mesh(new THREE.RingGeometry(R*.84,R*.875,seg),new THREE.MeshStandardMaterial({color:pal.band,roughness:.6}));b.position.z=w/2+.002;g.add(b)}
 const rim=pal.rim?new THREE.MeshPhysicalMaterial({color:pal.rim,roughness:.3,metalness:.7}):M.rim,D2=Object.assign(rim.clone(),{side:2});
 L([[r,w/2],[r*.97,w/2-.02],[r*.9,w/2-.07],[r*.88,-w/2]].map(p=>new THREE.Vector2(...p)),D2);
 const d=new THREE.Mesh(new THREE.CylinderGeometry(r*.74,r*.74,.03,seg),M.disc);d.rotation.x=Math.PI/2;d.position.z=w/2-.14;g.add(d);
 const back=new THREE.Mesh(new THREE.CircleGeometry(r*.9,seg),M.hole);back.position.z=w/2-.17;g.add(back);
 const cal=new THREE.Mesh(new THREE.BoxGeometry(.07,.17,.06),new THREE.MeshStandardMaterial({color:pal.caliper||'#c8201a',roughness:.4}));cal.position.set(-r*.62,.03,w/2-.115);g.add(cal);
 if(Parts.rim[sty])Parts.rim[sty](g,r,w,Q===1,pal);else{const n=s.spokes||10,sp=new THREE.Shape();sp.moveTo(.03,-.016);sp.lineTo(r*.93,s.twin?-.011:-.017);sp.lineTo(r*.93,s.twin?.011:.017);sp.lineTo(.03,.016);
 const sg=new THREE.ExtrudeGeometry(sp,{depth:.018,bevelEnabled:Q===1,bevelSize:.004,bevelThickness:.006,bevelSegments:1});
 for(let i=0;i<n;i++)for(const k of s.twin?[-.09,.09]:[0]){const m=new THREE.Mesh(sg,rim);m.rotation.z=i/n*Math.PI*2+k;m.rotation.order='ZYX';m.rotation.y=.07;m.position.z=w/2-.045;g.add(m)}}
 const nut=new THREE.Mesh(new THREE.CylinderGeometry(.03,.042,.05,6),M.steel);nut.rotation.x=Math.PI/2;nut.position.z=w/2-.02;g.add(nut);
 o.position.set(x,R,q*(zo-w/2));if(q<0)o.rotation.y=Math.PI;g.rotation.z=.3;g.userData={q,R};o.add(g);G.add(o);(G.userData.wheels??=[]).push(g);
}

/* ---------- shared bits ---------- */
const mesh=(g,x,y,w,h,c='#1b1f24')=>{g.fillStyle=c;for(let i=0;i<w/.028;i++)for(let j=0;j<h/.024;j++){const a=x+i*.028+(j%2)*.014,b=y+j*.024;if(a<x+w-.012)g.fillRect(a,b,.017,.014)}};
function diffuser(A,x,w,n,h=.2){A.box(x+.33,.27,0,.55,.34,w*2,M.black);A.plate([x+.5,.07,x-.06,.07+h,x-.06,.085+h,x+.5,.09],0,w*2);for(let i=0;i<n;i++)A.plate([x+.5,.07,x+.02,.1,x-.04,.09+h,x+.4,.12],lerp(-w,w,i/(n-1)),.012)}
function splitter(A,x,w,d,y=.085){A.floor([x-.7,-w,x-.2,-w,x+d*.4,-w*.82,x+d,-w*.45,x+d,w*.45,x+d*.4,w*.82,x-.2,w,x-.7,w],y,.018)}
const louvres=(A,x,z,l,w,n,skew=0)=>A.both(q=>{for(let i=0;i<n;i++){const a=x-i*l/n;A.top4([a,q*(z-w/2),a-.0,q*(z+w/2),a-l/n*.55+skew,q*(z+w/2),a-l/n*.55+skew,q*(z-w/2)],M.hole,.006)}});

/* ---------- the prototypes share a chassis ---------- */
const proto={eng:-1.3,jet:.46,ends:[2.48,-2.42],axles:[1.5,-1.56],wheel:.35,tyre:[.3,.34],spokes:10,round:.11,tuck:.03,bow:[.34,.05],valley:[.5,.74],cn:5.5,in:.56,
 deck:[[2.48,.3],[2.15,.42],[1.5,.53],[.95,.6],[.3,.66],[-.6,.72],[-1.5,.66],[-2.42,.56]],
 fender:[[2.48,.38],[2.25,.57],[1.9,.74],[1.5,.815],[1.15,.77],[.75,.6],[.3,.5],[-.4,.56],[-.95,.77],[-1.45,.87],[-1.95,.86],[-2.42,.8]],
 width:[[2.48,.9],[2.2,.97],[1.5,1],[1.12,.985],[.85,.84],[.3,.78],[-.5,.84],[-1.05,.98],[-1.6,1],[-2.42,.98]],
 roof:[[1.06,.6],[.72,.81],[.35,.98],[0,1.05],[-.4,1.06],[-.95,.97],[-1.6,.8],[-2.3,.58]],
 cabin:[[1.06,.5],[.6,.6],[0,.6],[-.5,.54],[-1.2,.36],[-2.3,.16]],
 sill:[[2.48,.13],[2.1,.1],[0,.1],[-1.9,.14],[-2.05,.2],[-2.42,.38]]};
function protoParts(A,p,o){
 splitter(A,2.44,.97,.13);A.floor([1.15,-.99,1.15,.99,-1.15,.99,-1.15,-.99],.075,.022);if(!o.own)diffuser(A,-2.4,.66,7,.2);
 A.both(q=>{A.plate([.95,.1,-1.05,.1,-1.05,.16,.95,.12],q*.985,.014);A.cab4([.56,.16,-.42,.16,-.3,.8,.2,.8],q,M.glass);
  A.side4([.72,.2,.2,.2,-.2,.44,.62,.5],q,M.hole);A.plate([2.3,.24,2.02,.29,2.02,.3,2.3,.25],q*.93,.12);A.top4([1.72,q*.66,1.3,q*.66,1.3,q*.86,1.72,q*.86],M.hole,.005);
  for(let i=0;i<5;i++){const x=1.7-i*.09;A.top4([x,q*.66,x-.05,q*.66,x-.05,q*.86,x,q*.86],M.carbon,.016)}});
 A.screen(1.0,.3,.9,.84,M.glass);
 A.wing(()=>Tails.wing(A,M,{x:-2.28,y:o.wy,ch:.36,ang:.14,flap:[-.01,.075,.17,.5],end:o.endplate,endM:o.endMat,edge:o.edge,tail:o.tail,slots:o.slots,necks:[-1.86,.58,-2.1,.58,-2.4,o.wy+.02,-2.24,o.wy+.055,-2.12,o.wy+.03],nz:.2,neckM:M.carbon}));
 A.mirror(.86,.83,.8,o.mirror);
 const rod=new THREE.Mesh(new THREE.CylinderGeometry(.004,.004,.34),M.black);rod.position.set(-.3,1.22,.14);A.add(rod);
}

/* ---------- nine cars. ex = exhausts [across, up] ---------- */
const LIST=[
{name:'赤焰 R50',pal:{a:'#c8100f',b:'#ffcf1a',band:'#ffcf1a',rim:'#1b1d20',rough:.3,metal:.15},ex:[[0,.465]],spec:{...proto,tail:Tails.flame,
 topArt(g,p){poly(g,p.b,1.12,-.6,.9,-.66,.9,.66,1.12,.6);poly(g,'#15181b',1.02,-.46,.3,-.6,.3,.6,1.02,.46);
  for(const q of[-1,1]){poly(g,p.b,2.6,q*.5,1.1,q*.58,1.1,q*.6,2.6,q*.53);poly(g,'#15181b',-.3,q*.2,-2.6,q*.5,-2.6,q*.64,-.3,q*.5);poly(g,p.b,-.3,q*.5,-2.6,q*.64,-2.6,q*.66,-.3,q*.53)}},
 sideArt(g,p){poly(g,'#15181b',1.2,0,1.2,.22,.2,.3,-1.3,.34,-1.3,0);poly(g,p.b,1.2,.22,1.2,.245,.2,.325,-1.3,.365,-1.3,.34,.2,.3)},
 frontArt(g,p){mesh(g,-.55,.14,1.1,.15);for(const q of[-1,1])poly(g,p.a,q*.58,0,q*1,0,q*1,.6,q*.5,.6,q*.62,.28)},
 rearArt(g,p){mesh(g,-.6,.28,1.2,.28);for(const q of[-1,1])poly(g,p.a,q*.99,.3,q*.99,.9,q*.66,.9,q*.72,.52,q*.8,.3);poly(g,'#15181b',-.3,.44,.3,.44,.26,.6,-.26,.6)},
 parts(A,p,t){const gelb=new THREE.MeshPhysicalMaterial({color:p.b,clearcoat:1,roughness:.4});protoParts(A,p,{own:1,wy:1.06,mirror:gelb,edge:gelb,slots:[-2.12,1.15,.07,.3],endplate:[-1.96,.78,-2.06,1.02,-2.06,1.24,-2.64,1.27,-2.66,.9,-2.5,.74,-2.3,.7]});
  A.plate([-.35,1.05,-.7,1.14,-2.3,1.2,-2.42,1.14,-2.42,.56,-1.6,.78],0,.014,new THREE.MeshPhysicalMaterial({color:p.a,clearcoat:1,roughness:.35}));
  A.box(-.1,1.09,0,.34,.075,.36);A.both(q=>A.box(.075,1.095,q*.09,.02,.05,.14,M.hole));A.box(-.16,1.17,0,.07,.09,.07,M.black);
  A.both(q=>{for(let i=0;i<4;i++)for(let j=0;j<3;j++){const a=2.3-j*.075,b=.66+i*.066;A.top4([a,q*b,a-.045,q*b,a-.045,q*(b+.042),a,q*(b+.042)],M.head,.012)}A.top4([2.4,q*.6,2.02,q*.6,2.02,q*.93,2.36,q*.93],M.black,.006);A.top4([2.3,q*.38,2.14,q*.62,2.12,q*.62,2.28,q*.38],M.head,.012)});
  A.number([1.3,.27,1.3,-.27,1.84,-.27,1.84,.27],A.decal('27','#fff','#c8100f',256,256,1))}}},
{name:'白隼 P9',pal:{a:'#f1f2f2',b:'#d5001c',band:'#e8e8e8',rim:'#16181b',rough:.28,metal:.05},ex:[[-.16,.472],[.16,.472]],spec:{...proto,tail:Tails.falcon,
 deck:[[2.48,.31],[2.15,.44],[1.5,.56],[.95,.63],[.3,.68],[-.6,.73],[-1.5,.68],[-2.42,.6]],valley:[.46,.8],round:.14,
 topArt(g,p){g.fillStyle=p.b;g.fillRect(-3,-2,3.35,4);poly(g,p.b,2.6,-.2,1.05,-.5,.3,-.62,.3,.62,1.05,.5,2.6,.2);poly(g,'#121417',1.06,-.52,.3,-.62,-.2,-.5,-.2,.5,.3,.62,1.06,.52);
  g.fillStyle=p.a;for(let i=-4;i<=4;i++)poly(g,p.a,2.5,i*.043-.005,1.15,i*.1-.006,1.15,i*.1+.006,2.5,i*.043+.005);
  for(const q of[-1,1]){poly(g,'#121417',-.2,q*.5,-.2,q*.42,-2.6,q*.3,-2.6,q*.36);poly(g,'#121417',-.9,q*.72,-1.2,q*.7,-2.6,q*.8,-2.6,q*.84)}},
 sideArt(g,p){g.fillStyle=p.b;g.fillRect(-3,-1,3.3,3);poly(g,'#121417',1.25,0,.95,.3,.3,.42,-.5,.4,-1.3,.2,-1.3,0);poly(g,p.a,-.5,.43,-1.4,.24,-1.4,.27,-.5,.46)},
 frontArt(g,p){mesh(g,-.6,.14,1.2,.16);for(const q of[-1,1])poly(g,p.b,q*.66,0,q*1,0,q*1,.34,q*.7,.3)},
 rearArt(g,p){mesh(g,-.62,.28,1.24,.3);for(const q of[-1,1])poly(g,p.b,q*.99,.3,q*.99,.9,q*.6,.9,q*.7,.5,q*.82,.3)},
 parts(A,p,t){protoParts(A,p,{own:1,wy:1.07,mirror:M.carbon,edge:new THREE.MeshPhysicalMaterial({color:p.b,clearcoat:1,roughness:.35}),slots:[-2.1,1.14,.07,.2],tail:[-2.63,.86,-2.645,.86,-2.645,1.2,-2.63,1.2],endplate:[-1.94,.84,-2.02,1.24,-2.64,1.26,-2.64,.84,-2.46,.6,-2.3,.6]});
  A.plate([-.5,1.05,-.85,1.22,-1.55,1.24,-1.7,1.1,-2.42,1.08,-2.42,.56,-1.6,.78],0,.014,M.carbon);A.box(-.2,1.085,0,.4,.05,.24);
  A.both(q=>{
   A.top4([2.4,q*.6,2.06,q*.56,2.06,q*.92,2.34,q*.92],M.black,.006);for(let i=0;i<4;i++){const a=2.32-i*.065;A.top4([a,q*.62,a-.028,q*.62,a-.028,q*.9,a,q*.9],M.head,.012)}});
  A.both(q=>A.side4(q>0?[-1.98,.5,-2.34,.5,-2.34,.74,-1.98,.74]:[-1.98,.5,-2.34,.5,-2.34,.74,-1.98,.74],q,A.decal('8','','#fff'),.009))}}},
{name:'夜刃 X1',pal:{a:'#14181d',b:'#dfeaf0',band:'#dfe4e8',caliper:'#c8c8c8',rough:.42,metal:.3,coat:.5,env:.65},ex:[[-.1,.475],[.1,.475]],spec:{tail:Tails.blade,
 eng:-1.25,jet:.45,ends:[2.36,-2.3],axles:[1.34,-1.38],wheel:.355,tyre:[.3,.37],spokes:9,twin:1,round:.1,tuck:.06,bow:[.42,.02],valley:[.42,.72],cn:5.5,in:.54,
 deck:[[2.36,.34],[2.05,.44],[1.5,.55],[.9,.63],[.2,.67],[-.7,.7],[-1.5,.66],[-2.3,.58]],
 fender:[[2.36,.34],[2.15,.5],[1.75,.74],[1.34,.83],[1,.8],[.6,.66],[.1,.6],[-.45,.66],[-.95,.82],[-1.4,.89],[-1.9,.9],[-2.3,.93]],
 width:[[2.36,.86],[2.1,.95],[1.34,1],[.98,.98],[.72,.88],[.1,.84],[-.5,.9],[-.95,.99],[-1.5,1.01],[-2.3,.95]],
 roof:[[1.02,.62],[.6,.84],[.2,.98],[-.15,1.02],[-.6,.98],[-1.2,.86],[-2.1,.62]],cabin:[[1.02,.5],[.4,.62],[-.2,.58],[-.9,.42],[-2.1,.14]],
 sill:[[2.36,.14],[2,.1],[0,.1],[-1.8,.15],[-1.95,.22],[-2.3,.4]],sculpt:(x,y)=>.1*ss(.95,.4,x)*ss(-.7,-.1,x)*ss(.18,.34,y)*ss(.66,.46,y),
 topArt(g,p){poly(g,'#0c0f12',2.6,-.1,1,-.24,1,.24,2.6,.1)},
 frontArt(g,p){poly(g,'#1a1e22',-.24,.34,-.34,.16,.34,.16,.24,.34);mesh(g,-.2,.15,.4,.17,'#2a3036');for(const q of[-1,1])mesh(g,q>0?.45:-.85,.15,.4,.14)},
 rearArt(g){mesh(g,-.7,.32,1.4,.3)},
 parts(A,p,t){splitter(A,2.34,.96,.12);A.floor([1,-.97,1,.97,-1,.97,-1,-.97],.075,.02);A.screen(.98,.18,.9,.84,M.glass);
  A.both(q=>{A.cab4([.5,.16,-.5,.16,-.36,.78,.12,.8],q,M.glass);A.plate([.98,.1,-.98,.1,-.98,.2,.98,.13],q*.965,.014);
   A.side4([-.35,.34,-.86,.3,-.9,.62,-.5,.6],q,M.hole);A.top4([.74,q*.64,.5,q*.62,.42,q*.72,.7,q*.76],M.hole,.006);
   // slash running lights
   A.top4([2.0,q*.5,1.62,q*.78,1.585,q*.765,1.98,q*.47],M.head,.012);A.top4([1.99,q*.6,1.82,q*.55,1.8,q*.575,1.97,q*.625],M.head,.012);
});
  A.wing(()=>Tails.wing(A,M,{x:-2.38,y:1.1,ch:.34,span:1.8,ang:.16,flap:[-.01,.07,.14,.5],end:[-1.62,.84,-2.02,1.05,-2.44,1.24,-2.68,1.27,-2.66,1.06,-2.46,.84,-2.3,.66,-2.0,.8],edge:new THREE.MeshPhysicalMaterial({color:p.b,clearcoat:1,roughness:.35}),tail:[-2.645,1.07,-2.66,1.065,-2.682,1.25,-2.667,1.25],necks:[-1.7,.68,-1.98,.62,-2.5,1.07,-2.34,1.11,-2.16,1.06],nz:.17,neckM:M.carbon}));
  A.plate([-.35,1.0,-.75,1.06,-2.25,1.06,-2.3,.6,-1.2,.84],0,.012);
  const c=new THREE.Mesh(new THREE.SphereGeometry(1,24,14),M.carbon);c.scale.set(.42,.075,.2);c.position.set(-.1,1.055,0);A.add(c);A.box(.2,1.06,0,.12,.05,.26,M.hole);
  A.mirror(.78,.84,.86,M.carbon)}}},
{name:'黑蜂 GT',pal:{a:'#1b1d20',b:'#ff6a13',c:'#e7ff3a',rim:'#101214',rough:.3,metal:.15,env:.6},ex:[[-.115,.65],[.115,.65]],spec:{tail:Tails.bee,
 eng:-1.3,jet:.42,ends:[2.28,-2.2],axles:[1.3,-1.32],wheel:.345,tyre:[.3,.33],spokes:10,round:.07,tuck:.07,bow:[.36,.1],valley:[.55,.86],cn:5.5,in:.58,hard:true,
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
  A.both(q=>{A.top4([2.1,q*.56,1.82,q*.86,1.62,q*.85,1.92,q*.5],M.black,.005);A.top4([2.03,q*.58,1.8,q*.83,1.765,q*.825,1.99,q*.56],M.head,.012);A.top4([1.92,q*.64,1.78,q*.68,1.755,q*.665,1.9,q*.62],M.head,.012);
   A.top4([1.55,q*.24,1.28,q*.36,1.28,q*.56,1.5,q*.5],M.hole,.005)});louvres(A,-.95,.0,.8,.72,7)}}},
{name:'銀刺 V',pal:{a:'#a3a8ad',b:'#e01822',rim:'#15171a',rough:.3,metal:.9,caliper:'#e01822',band:'#e01822'},ex:[[-.095,.545],[.095,.545]],spec:{tail:Tails.thorn,
 eng:-1.3,jet:.43,ends:[2.42,-2.3],axles:[1.36,-1.36],wheel:.355,tyre:[.28,.35],spokes:5,twin:1,round:.045,tuck:.1,bow:[.5,.14],valley:[.56,.74],cn:5.5,in:.58,hard:true,
 deck:[[2.42,.34],[2.1,.43],[1.1,.69],[.3,.78],[-.5,.84],[-1.3,.84],[-2.3,.78]],
 fender:[[2.42,.34],[2.12,.5],[1.75,.72],[1.36,.81],[1,.79],[.72,.7],[.2,.7],[-.4,.78],[-.95,.95],[-1.36,.98],[-1.9,.93],[-2.3,.86]],
 width:[[2.42,.84],[2.05,.95],[1.36,1.01],[.98,1.0],[.66,.88],[-.1,.88],[-.65,.99],[-1.36,1.04],[-2.3,.96]],
 roof:[[1.24,.67],[.8,.88],[.35,1.06],[0,1.12],[-.4,1.11],[-.9,1.0],[-2,.8]],cabin:[[1.24,.66],[.3,.7],[-.3,.66],[-.9,.5],[-2,.3]],
 sill:[[2.42,.13],[2,.09],[-1.7,.12],[-1.95,.2],[-2.3,.38]],sculpt:(x,y)=>.13*ss(.7,-.2,x)*ss(-.66,-.4,x)*ss(.16,.4,y)*ss(.76,.55,y),
 topArt(g,p){for(const q of[-1,1]){poly(g,'#1a1c1f',2.6,q*.34,1.2,q*.56,1.2,q*.6,2.6,q*.42);poly(g,'#1a1c1f',-.9,q*.34,-2.6,q*.5,-2.6,q*.62,-1,q*.55)}},
 sideArt(g,p){poly(g,'#1a1c1f',2.6,0,2.6,.2,1.9,.17,-1.8,.2,-2.6,.42,-2.6,0);poly(g,p.b,2.6,.195,1.9,.165,-1.8,.195,-2.6,.315,-2.6,.335,-1.8,.215,1.9,.185,2.6,.215)},
 frontArt(g,p){mesh(g,-.9,.12,1.8,.16);for(const q of[-1,1])poly(g,p.a,q*.08,.4,q*.14,.26,q*.3,.14,q*.4,.14,q*.3,.3,q*.7,.28,q*.8,.14,q*.9,.14,q*.9,.44)},
 rearArt(g,p){mesh(g,-.86,.42,1.72,.34);poly(g,p.a,-1,.74,1,.74,1,1,-1,1);poly(g,p.b,-.9,.3,.9,.3,.9,.315,-.9,.315)},
 parts(A,p,t){const red=new THREE.MeshStandardMaterial({color:p.b,roughness:.4});splitter(A,2.4,.97,.1);A.floor([2.5,-.44,2.5,.44,2.35,.5,2.35,-.5],.104,.008,red);A.floor([1.0,-.99,1.0,.99,-1,1.0,-1,-1.0],.07,.02);
  A.screen(1.2,.3,.92,.84,M.glass);
  A.both(q=>{A.cab4([.72,.14,-.42,.14,-.3,.82,.2,.84],q,M.glass);A.plate([1,.1,-1,.1,-1,.135,1,.115],q*.995,.012,red);A.side4([-.05,.28,-.58,.24,-.66,.72,-.44,.72],q,M.hole);
   A.top4([2.16,q*.6,1.78,q*.72,1.5,q*.9,1.86,q*.88],M.black,.005);A.top4([2.1,q*.62,1.78,q*.735,1.75,q*.765,2.06,q*.66],M.head,.012);A.top4([1.8,q*.75,1.56,q*.87,1.545,q*.845,1.77,q*.73],M.head,.012);
   A.top4([1.62,q*.3,1.3,q*.34,1.3,q*.54,1.56,q*.46],M.hole,.005);
});
  A.wing(()=>Tails.wing(A,M,{x:-2.38,y:1.17,ch:.36,span:1.82,ang:.14,flap:[-.01,.07,.15,.5],end:[-1.84,.9,-2.02,1.16,-2.2,1.27,-2.74,1.36,-2.7,1.14,-2.52,.92,-2.28,.84],slots:[-2.2,1.17,.06,.3],edge:red,necks:[-1.9,.8,-2.2,.78,-2.52,1.14,-2.36,1.18,-2.2,1.14],nz:.34,neckM:M.carbon}));
  A.plate([-.35,1.1,-1,1.2,-2.3,1.26,-2.4,1.2,-2.25,.78,-1,.96],0,.014,new THREE.MeshPhysicalMaterial({color:p.a,metalness:.9,roughness:.3,clearcoat:1}));
  for(let i=0;i<6;i++){const x=-.8-i*.2;A.both(q=>A.top4([x,q*.05,x-.04,q*.34,x-.15,q*.34,x-.11,q*.05],M.hole,.006))}
  A.mirror(.86,.9,.96,M.carbon)}}},
{name:'旭浪 GT',pal:{a:'#cf1020',b:'#f4f4f1',c:'#1c2f9c',rim:'#15171a',rough:.3,metal:.1},ex:[[-.115,.47],[.115,.47]],spec:{tail:Tails.wave,
 eng:1.42,jet:.42,ends:[2.28,-2.2],axles:[1.3,-1.32],wheel:.345,tyre:[.3,.33],spokes:12,round:.12,tuck:.06,bow:[.4,.14],valley:[.5,.84],cn:5.5,in:.58,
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
  A.both(q=>{A.top4([2.1,q*.54,1.98,q*.84,1.72,q*.89,1.86,q*.58],M.black,.005);for(let i=0;i<4;i++){const a=2.03-i*.05,b=.6+i*.065;A.top4([a,q*b,a-.045,q*b,a-.06,q*(b+.045),a-.01,q*(b+.045)],M.head,.012)}
   A.top4([1.34,q*.3,1.2,q*.34,1.14,q*.56,1.26,q*.54],M.hole,.005)});louvres(A,-1.05,0,.7,.62,6)}}},
{name:'翠影 GT',pal:{a:'#ece2cb',b:'#143a2e',c:'#e48a35',band:'#e9eef2',rim:'#15171a',caliper:'#2a62c9',rough:.32,metal:.05},ex:[[-.53,.47],[.53,.47]],spec:{tail:Tails.jade,
 eng:1.34,jet:.42,ends:[2.36,-2.2],axles:[1.44,-1.3],wheel:.35,tyre:[.3,.33],spokes:10,twin:1,round:.13,tuck:.06,bow:[.46,.16],valley:[.5,.84],cn:5.5,in:.58,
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
  A.both(q=>{
   A.top4([2.2,q*.56,2.06,q*.84,1.72,q*.87,1.84,q*.62],M.black,.006);A.top4([2.14,q*.6,2.03,q*.81,1.99,q*.8,2.1,q*.58],M.head,.012);A.top4([1.98,q*.64,1.94,q*.8,1.84,q*.8,1.88,q*.66],M.head,.012);
   for(let i=0;i<4;i++)A.top4([1.3-i*.09,q*.36,1.26-i*.09,q*.36,1.2-i*.09,q*.58,1.24-i*.09,q*.58],M.hole,.006)})}}},
{name:'白刃 R',pal:{a:'#f0f1f1',b:'#d3121f',c:'#14171a',rim:'#101214',rough:.3,metal:.05},ex:[[-.34,.5],[-.19,.5,.8,0],[.19,.5,.8,0],[.34,.5]],spec:{tail:Tails.white,
 eng:1.44,jet:.42,ends:[2.32,-2.3],axles:[1.38,-1.38],wheel:.355,tyre:[.31,.33],spokes:6,twin:1,round:.085,tuck:.06,bow:[.3,.1],valley:[.56,.86],cn:6,in:.58,hard:true,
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
  A.both(q=>{
   A.top4([2.16,q*.66,2.06,q*.9,1.66,q*.9,1.9,q*.68],M.black,.006);for(const[x,z]of[[2.04,.74],[1.9,.8]])A.top4([x,q*(z-.05),x,q*(z+.05),x-.09,q*(z+.05),x-.09,q*(z-.05)],M.head,.012);
   A.top4([1.2,q*.4,1.02,q*.44,1,q*.6,1.14,q*.6],M.hole,.006);A.plate([2.2,.52,1.95,.6,1.95,.615,2.2,.535],q*.96,.12)})}}},
/* the car of the seventh day: scales in gold, horns on the front wings, claws for lights */
{name:'麒麟 VII',pal:{a:'#0b4a47',b:'#e6b13e',c:'#e6b13e',band:'#e6b13e',rim:'#c99a3a',caliper:'#d3201c',rough:.3,metal:.2,env:.66},ex:[[-.12,.502],[.12,.502]],spec:{tail:Tails.dragon,
 eng:-1.35,jet:.47,ends:[2.5,-2.42],axles:[1.47,-1.5],wheel:.36,tyre:[.3,.37],spokes:7,twin:1,round:.09,tuck:.08,bow:[.56,.1],valley:[.42,.72],cn:5.5,in:.55,
 deck:[[2.5,.31],[2.15,.41],[1.5,.55],[.95,.65],[.3,.7],[-.6,.74],[-1.5,.7],[-2.42,.63]],
 fender:[[2.5,.33],[2.22,.54],[1.86,.79],[1.47,.9],[1.08,.85],[.68,.66],[.2,.57],[-.45,.66],[-1,.88],[-1.5,.98],[-2,.97],[-2.42,.95]],
 width:[[2.5,.8],[2.18,.95],[1.47,1.02],[1.06,.99],[.78,.85],[.15,.79],[-.5,.87],[-1,1],[-1.55,1.04],[-2.42,.99]],
 roof:[[1.1,.63],[.68,.86],[.26,1.02],[-.12,1.09],[-.55,1.07],[-1.15,.93],[-2.25,.65]],cabin:[[1.1,.44],[.5,.6],[-.2,.56],[-.8,.43],[-2.25,.14]],
 sill:[[2.5,.13],[2.05,.09],[0,.1],[-1.85,.15],[-2,.22],[-2.42,.4]],sculpt:(x,y)=>.12*ss(.9,.3,x)*ss(-.74,-.2,x)*ss(.16,.36,y)*ss(.68,.48,y),
 topArt(g,p){const l=g.createLinearGradient(0,-1,0,1);for(const[t,c]of[[0,'rgba(5,10,12,0)'],[.3,'rgba(5,10,12,.55)'],[.5,'rgba(5,10,12,.9)'],[.7,'rgba(5,10,12,.55)'],[1,'rgba(5,10,12,0)']])l.addColorStop(t,c);g.fillStyle=l;g.fillRect(-3,-1.05,6,2.1);
  g.strokeStyle=p.b;for(let i=0;i<46;i++)for(let j=-9;j<=9;j++){const x=2.5-i*.11,z=(j+(i%2)*.5)*.115,a=Math.abs(z),v=ss(.34,.8,a)*.95;if(v<.05||a>1.05)continue;g.globalAlpha=v;g.lineWidth=.0045+.009*v;g.beginPath();g.ellipse(x,z,.1,.062,0,Math.PI/2,Math.PI*1.5);g.stroke()}g.globalAlpha=1;
  for(const q of[-1,1]){poly(g,p.b,2.6,q*.16,1.1,q*.4,.2,q*.58,.2,q*.6,1.1,q*.43,2.6,q*.2);poly(g,p.b,-.5,q*.5,-2.6,q*.3,-2.6,q*.325,-.5,q*.535)}},
 sideArt(g,p){poly(g,'#0a0d0f',1.15,0,1.15,.2,.1,.3,-1.2,.34,-1.2,0);poly(g,p.b,1.15,.2,1.15,.222,.1,.322,-1.2,.362,-1.2,.34,.1,.3);g.strokeStyle=p.b;for(let i=0;i<46;i++)for(let j=0;j<9;j++){const x=2.5-i*.11,y=.36+(j+(i%2)*.5)*.066,v=ss(.4,.9,y)*.9;if(v<.05)continue;g.globalAlpha=v;g.lineWidth=.0045+.008*v;g.beginPath();g.ellipse(x,y,.1,.038,0,Math.PI/2,Math.PI*1.5);g.stroke()}g.globalAlpha=1},
 frontArt(g,p){poly(g,p.b,-.2,.34,-.3,.15,-.27,.15,-.17,.31,.17,.31,.27,.15,.3,.15,.2,.34);mesh(g,-.16,.15,.32,.14,'#3a3420');for(const q of[-1,1])mesh(g,q>0?.42:-.82,.15,.4,.15)},
 rearArt(g,p){mesh(g,-.74,.3,1.48,.3);poly(g,p.b,-.3,.62,.3,.62,.27,.645,-.27,.645)},
 parts(A,p,t){const au=new THREE.MeshPhysicalMaterial({color:p.b,roughness:.34,metalness:.8,clearcoat:.8});splitter(A,2.46,.96,.13);A.floor([1.1,-1,1.1,1,-1.1,1,-1.1,-1],.075,.022);A.screen(1.05,.24,.9,.84,M.glass);
  A.both(q=>{A.cab4([.56,.16,-.48,.16,-.34,.78,.16,.8],q,M.glass);A.plate([1.0,.1,-1.0,.1,-1.0,.17,1.0,.12],q*.99,.014,au);A.side4([-.3,.34,-.84,.3,-.9,.64,-.46,.62],q,M.hole);
   // horns on the front wings, and a low one behind the cabin
   A.plate([1.62,.84,1.28,.84,.98,.98,.72,1.17,.98,1.09,1.3,.98],q*.8,.022,au);A.plate([-.8,.8,-1.2,.86,-1.62,1.12,-1.3,1.06,-.98,.94],q*.66,.02,au);
   // three claws of light
   A.top4([2.3,q*.44,2.06,q*.86,1.62,q*.97,1.84,q*.52],M.black,.006);for(let i=0;i<3;i++){const x=2.22-i*.15,z=.5+i*.1;A.top4([x+.02,q*z,x-.2,q*(z+.24-i*.02),x-.27,q*(z+.2-i*.02),x-.05,q*(z-.01)],M.head,.014)}
});
  A.wing(()=>Tails.wing(A,M,{x:-2.42,y:1.22,ch:.38,span:1.92,ang:.13,flap:[-.01,.085,.16,.5],flapM:au,endM:au,edge:M.gloss,end:[-1.98,.94,-2.1,1.18,-2.26,1.36,-2.52,1.4,-2.84,1.52,-2.76,1.24,-2.58,1.02,-2.34,.92],slots:[-2.24,1.22,.07,.35],necks:[-1.92,.64,-2.22,.62,-2.52,1.0,-2.6,1.2,-2.42,1.25,-2.3,1.22,-2.26,1.06],nz:.3,neckM:au}));
  A.plate([-.3,1.07,-.8,1.17,-2.2,1.12,-2.42,1.0,-2.42,.6,-1.3,.84],0,.014);A.plate([-.3,1.085,-.8,1.185,-2.2,1.135,-2.43,1.01,-2.43,.98,-2.2,1.105,-.8,1.155,-.3,1.055],0,.02,au);
  A.box(-.06,1.13,0,.36,.085,.34);A.box(.125,1.135,0,.014,.056,.28,M.hole);A.mirror(.86,.84,.84,au)}}}
];
LIST.push(...Super); // the newer ones are built another way
function gtParts(A,p,t,o){
 const x=o.x;splitter(A,2.26,.98,.13);A.floor([.95,-1,.95,1,-.98,1,-.98,-1],.075,.022);const c=o.sh||0;A.screen(1.1+c,.28+c,.93,.86,M.glass);
 A.both(q=>{A.cab4([.74+c,.14,-.5+c,.14,-.46+c,.84,.14+c,.86],q,M.glass);A.cab4([-.58+c,.2,-1.1+c,.24,-.92+c,.66,-.54+c,.8],q,M.glass);if(o.sh)A.side4([.98,.3,.78,.3,.68,.66,.86,.7],q,M.hole);else A.side4([-.3,.32,-.66,.3,-.74,.78,-.5,.78],q,M.hole);
  A.plate([2.12,.26,1.86,.34,1.86,.355,2.12,.275],q*.93,.14);A.plate([2.1,.4,1.9,.46,1.9,.475,2.1,.415],q*.94,.1);
  A.side4(q>0?[-.0,.36,.46,.36,.46,.68,0,.68]:[0,.36,.46,.36,.46,.68,0,.68],q,A.decal(o.num,o.numB,o.numC,300,240),.009)});
 const em=new THREE.MeshPhysicalMaterial({color:o.end,clearcoat:1,roughness:.35});A.wing(()=>Tails.wing(A,M,{x:x-.06,y:o.wy,ch:.36,ang:.12,flap:[-.01,.075,.13,.5],endM:em,edge:em,er:.035,slots:[x+.1,o.wy+.0,.06,.2],
  end:[x+.2,o.wy-.1,x+.17,o.wy+.06,x+.08,o.wy+.12,x-.38,o.wy+.19,x-.39,o.wy-.0,x-.28,o.wy-.11,x-.02,o.wy-.15],
  necks:[x+.56,.9,x+.34,.9,x+.27,1.16,x+.22,o.wy-.02,x+.14,o.wy+.05,x+.0,o.wy+.055,x-.02,o.wy+.1,x+.16,o.wy+.11,x+.3,o.wy+.02,x+.37,1.2],nz:.34,neckM:M.steel}));A.mirror(.72+c,o.my||.97,.88,o.mir||M.carbon);
 const rod=new THREE.Mesh(new THREE.CylinderGeometry(.004,.004,.34),M.black);rod.position.set(-.3,1.34,.1);A.add(rod);
}

/* ---------- container trucks: one truck, one car. The box is hollow and its tail door is the ramp ---------- */
const TL=9.6,RAMP=5; // length of the box; of the tail door once it is folded out
const RIGS=[{name:'銀翼貨櫃車',note:'流線車頭，黑色貨櫃，一台載一台車',cab:'#b9bec3',box:'#15181b'},{name:'赤馳貨櫃車',note:'高頂車頭，全紅貨櫃，一台載一台車',cab:'#b80d1c',box:'#b80d1c'}];
function rig(k){
 mats();const c=RIGS[k],O=new THREE.Group(),G=new THREE.Group(),cab=new THREE.Group();let D=G;O.add(G);G.add(cab);cab.position.x=TL-13.6;G.position.x=-6.4;
 const P=(col,r=.3,m=.2,o)=>new THREE.MeshPhysicalMaterial({color:col,roughness:r,metalness:m,clearcoat:.9,...o}),B=(x,y,z,l,h,w,m)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(l,h,w),m);b.position.set(x,y,z);D.add(b);return b};
 const paint=P(c.cab,k?.3:.28,k?.15:.55),box=P(c.box,.35,.15),grey=new THREE.MeshStandardMaterial({color:'#8d9398',roughness:.7}),tail=new THREE.MeshStandardMaterial({color:'#3a0204',emissive:'#ff1608',emissiveIntensity:1.1});
 const prof=(pts,w,m,bv=.1)=>{const q=new THREE.Shape();pts.forEach((a,i)=>a==='arch'?q.absarc(15.5,.5,.66,Math.PI,0,true):a.length>2?q.quadraticCurveTo(...a):i?q.lineTo(...a):q.moveTo(...a));const e=new THREE.Mesh(new THREE.ExtrudeGeometry(q,{depth:w-bv*2,bevelEnabled:true,bevelSize:bv,bevelThickness:bv,bevelSegments:5,curveSegments:36}),m);e.position.z=-w/2+bv;D.add(e);return e};
 // trailer
 // lettering: the name of the one car inside, in that car's colour
 const paintArt=(g,name,hue,res)=>{const txt=(t,x,y,h,f)=>{g.font='italic 900 '+h+'px "Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';g.fillStyle=f;g.fillText(t,x,y)};g.setTransform(100*res,0,0,100*res,0,0);g.textAlign='left';g.fillStyle=c.box;g.fillRect(0,0,TL,2.95);
  if(k){for(const[f,o,w]of[['#fff',0,.11],['#f2c230',.13,.09],['#fff',.24,.03]]){g.strokeStyle=f;g.lineWidth=w;g.beginPath();g.moveTo(0,1.72+o);g.lineTo(5.9-o*.6,1.72+o);g.bezierCurveTo(6.7-o*.6,1.72+o,6.5-o*.6,2.5+o,7.3-o*.5,2.5+o);g.lineTo(TL,2.5+o);g.stroke()}txt(name,.7,1.26,1,'#fff');txt('極速車隊',6.5,.92,.56,'#f2c230')}
  else{g.strokeStyle='#5c6268';g.lineWidth=.022;for(let i=1;i<8;i++){g.beginPath();g.ellipse(7.2,1.5,i*.52,i*.4,-.25,0,7);g.stroke()}g.strokeStyle='#e9a13b';g.lineWidth=.07;g.beginPath();g.ellipse(7.2,1.5,2.3,1.08,-.25,3.3,5.6);g.stroke();txt(name,.7,1.6,1.05,'#e8ecef');txt('極速車隊',.76,2.42,.5,'#e9a13b')}
  g.fillStyle=hue;g.fillRect(0,2.78,TL,.17)},
 paintDoor=(g,name,hue,res)=>{g.setTransform(res,0,0,res,0,0);g.fillStyle=c.box;g.fillRect(0,0,480,580);g.strokeStyle=k?'#8c0814':'#3a4046';g.lineWidth=5;g.strokeRect(16,16,448,548);g.textAlign='center';g.fillStyle='#fff';const q=name.split(' ');g.font='italic 900 150px "Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';g.fillText(q[0],240,210);g.font='italic 900 110px "Barlow Condensed","Arial Narrow","Noto Sans TC",sans-serif';g.fillText(q[1]||'',240,340);g.fillStyle=hue;g.fillRect(60,386,360,26);g.fillStyle=k?'#f2c230':'#e9a13b';g.font='900 52px "Noto Sans TC","PingFang TC",sans-serif';g.fillText('極速車隊',240,490);for(let i=0;i<14;i++){g.fillStyle=i%2?'#fff':'#d3121f';g.fillRect(16+i*32,540,32,24)}},
 art=canvas(TL*100,295,g=>paintArt(g,'極速狂飆','#e9a13b',1)),doorT=canvas(480,580,g=>paintDoor(g,'極速 狂飆','#e9a13b',1));
 const am=P('#ffffff',.35,.1,{map:art}),dmT=P('#ffffff',.35,.1,{map:doorT});
 for(const q of[-1,1]){B(TL/2,2.525,q*1.25,TL,2.95,.05,[grey,grey,box,box,grey,grey]);const a=new THREE.Mesh(new THREE.PlaneGeometry(TL,2.95),am);a.position.set(TL/2,2.525,q*1.28);if(q<0)a.rotation.y=Math.PI;G.add(a);
  B(.03,2.525,q*1.24,.1,2.95,.1,k?box:M.steel);B(.0,1.35,q*1.24,.13,.34,.07,tail);B(0,.8,q*1.05,.1,.12,.34,tail);
  B(5.5,.66,q*1.19,3.6,.62,.05,k?box:M.carbon);if(k)B(2.2,1.0,q*1.235,3.6,.14,.05,box)}
 B(TL/2,4.02,0,TL,.06,2.56,box);B(TL,2.5,0,.06,3,2.5,box);B(TL/2,1.0,0,TL,.1,2.5,M.black);B(.03,4.0,0,.1,.1,2.5,k?box:M.steel);B(.05,.72,0,.1,.12,2.4,M.carbon);
 const strip=new THREE.MeshBasicMaterial({color:'#f4f8ff'});for(const q of[-1,1]){B(TL/2,3.93,q*.9,TL-.6,.03,.08,strip);B(TL/2,1.25,q*1.2,TL-.3,.06,.05,M.steel);B(TL-.5,1.75,q*.75,.7,1.35,.85,P('#b3202a',.4,.1));B(TL-.5,2.45,q*.75,.74,.05,.9,M.steel)}B(TL/2,1.06,0,TL-.1,.02,2.4,grey);
 // inside: rails, posts, guides on the floor; dark strips in the corners
 for(const q of[-1,1]){B(TL/2,3.9,q*1.17,TL-.1,.18,.13,M.carbon);B(TL/2,1.12,q*1.17,TL-.1,.12,.12,M.carbon);for(const y of[1.75,2.65])B(TL/2,y,q*1.215,TL-.3,.11,.02,M.steel);for(let x=.9;x<TL-1;x+=1.55)B(x,2.5,q*1.212,.09,2.7,.03,M.carbon);B(4.2,1.085,q*.82,7.6,.03,.1,P('#f2b91d',.5,.1));B(.35,3.2,q*1.19,.16,.5,.06,P('#c3161f',.4,.1))}
 const door=new THREE.Group(),dm=new THREE.Mesh(new THREE.BoxGeometry(2.9,.07,2.4),[grey,grey,grey,P(c.box,.35,.15),grey,grey]);dm.position.x=-1.45;door.add(dm);for(let i=0;i<9;i++){const b=new THREE.Mesh(new THREE.BoxGeometry(.04,.02,2.2),M.carbon);b.position.set(-.3-i*.3,.045,0);door.add(b)}
 const dz=new THREE.Mesh(new THREE.PlaneGeometry(2.4,2.9),dmT);
 dz.rotation.set(0,-Math.PI/2,0);const dh=new THREE.Group();dh.add(dz);dh.rotation.z=Math.PI/2;dz.position.set(0,0,0);dh.position.set(-1.45,-.04,0);door.add(dh);door.position.set(0,1.05,0);G.add(door);
 // tractor
 D=cab;
 B(13.6,.72,0,5.4,.34,1.1,M.black);B(15.5,.8,0,1.5,.8,1.75,M.black);{const a=k?paint:P('#9aa0a5',.3,.6);B(13.5,.62,0,1.9,.62,2.36,[a,a,M.black,M.black,a,a])}
 if(k)prof([[14.35,.45],[14.84,.45],'arch',[16.2,.4],[16.45,.36],[16.66,.6],[16.68,1.95],[16.5,2.85],[16.3,3.2],[16.05,3.78,15.2,3.86],[14.35,3.92]],2.48,paint,.09);
 else prof([[14.35,.45],[14.84,.45],'arch',[16.2,.38],[16.3,.36],[16.66,.5,16.68,1.0],[16.7,1.9],[16.62,2.9,16.2,3.4],[15.9,3.8,15.1,3.9],[14.35,3.92]],2.48,paint,.13);
 prof(k?[[16.2,2.0],[16.72,2.0],[16.54,2.86],[16.1,2.86]]:[[16.2,1.95],[16.75,1.95],[16.66,2.6,16.44,3.02],[16.0,3.02]],2.42,M.glass,.07);
 for(const q of[-1,1]){const pl=(p,z,m)=>{const h=new THREE.Shape();p.forEach((a,i)=>i?h.lineTo(...a):h.moveTo(...a));const e=new THREE.Mesh(new THREE.ExtrudeGeometry(h,{depth:.012,bevelEnabled:false}),m);e.position.z=q*z-(q<0?.012:0);D.add(e)};
  pl([[15.1,1.98],[16.35,1.98],[16.25,2.72],[15.35,2.76],[15.1,2.6]],1.238,M.glass);pl([[14.95,.9],[16.42,.9],[16.42,.915],[14.95,.915]],1.24,M.black);pl([[14.97,.9],[14.985,.9],[14.985,2.95],[14.97,2.95]],1.24,M.black);B(15.2,1.72,q*1.25,.2,.03,.02,M.carbon);
  B(14.12,2.5,q*1.16,.5,2.6,.05,paint);
  if(k){B(16.5,2.45,q*1.42,.16,.66,.24,paint);B(16.5,2.85,q*1.3,.05,.04,.2,M.black)}else B(16.45,2.95,q*1.36,.34,.07,.1,paint);
  const hl=new THREE.Mesh(new THREE.PlaneGeometry(k?.44:.5,k?.2:.34),k?M.head:new THREE.MeshBasicMaterial({transparent:true,map:canvas(200,136,g=>{g.fillStyle='#8fc4e8';g.beginPath();g.roundRect(4,4,192,128,40);g.fill();g.fillStyle='#fff';for(let i=0;i<12;i++)for(let j=0;j<8;j++){g.beginPath();g.arc(14+i*16+(j%2)*8,14+j*16,5,0,7);g.fill()}})}));hl.rotation.y=Math.PI/2;hl.position.set(k?16.775:16.83,k?.86:.84,q*.86);D.add(hl)}
 const gr=new THREE.Mesh(new THREE.PlaneGeometry(2.02,k?.8:.66),k?new THREE.MeshPhysicalMaterial({roughness:.5,map:canvas(400,160,g=>{g.fillStyle='#0b0c0e';g.fillRect(0,0,400,160);g.fillStyle='#7c0a15';for(let i=0;i<5;i++)g.fillRect(14,12+i*30,372,14)})}):new THREE.MeshBasicMaterial({map:canvas(808,264,g=>{g.fillStyle='#5f9fd0';g.fillRect(0,0,808,264);for(let i=0;i<52;i++)for(let j=0;j<17;j++){g.fillStyle=(i*7+j*3)%5?'#dff1ff':'#fff';g.beginPath();g.arc(8+i*16+(j%2)*8,8+j*16,5.4,0,7);g.fill()}})}));
 gr.rotation.y=Math.PI/2;gr.position.set(k?16.785:16.84,1.46,0);D.add(gr);B(16.74,.5,0,.1,.22,1.3,M.black);
 const bd=new THREE.Mesh(new THREE.PlaneGeometry(1.9,.3),new THREE.MeshPhysicalMaterial({roughness:.4,map:canvas(570,90,g=>{g.fillStyle=k?'#b80d1c':'#1b1f23';g.fillRect(0,0,570,90);g.fillStyle='#fff';g.textAlign='center';g.font='italic 900 66px "Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';g.fillText('極速狂飆',285,69)})}));bd.rotation.set(0,Math.PI/2,0);bd.position.set(k?16.42:16.35,3.22,0);bd.rotation.order='YXZ';bd.rotation.x=-.5;if(k)D.add(bd);
 const wp={rim:k?'#c9ced2':'#3a3f44',caliper:'#222'};for(const q of[-1,1]){for(const x of[1.6,2.9])wheel(G,x,q,1.24,.47,.34,{spokes:10},wp);wheel(cab,12.0,q,1.24,.49,.5,{spokes:10},wp);wheel(cab,15.5,q,1.27,.5,.34,{spokes:10},wp)}
 const sh=new THREE.Mesh(new THREE.PlaneGeometry(14.8,4.4),new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,map:canvas(512,128,g=>{g.filter='blur(8px)';g.fillStyle='rgba(0,0,0,.92)';g.fillRect(28,26,456,76)})}));sh.rotation.x=-Math.PI/2;sh.position.y=.004;O.add(sh);
 const ramp=t=>{door.scale.x=lerp(2.9,RAMP,t)/2.9;door.rotation.z=lerp(-Math.PI/2,Math.asin(1.03/RAMP),t)};ramp(0);
 O.userData={tail,shadow:sh,ramp,door,wheels:[...G.userData.wheels,...cab.userData.wheels],label(name,hue){paintArt(art.image.getContext('2d'),name,hue,1);paintDoor(doorT.image.getContext('2d'),name,hue,1);art.needsUpdate=doorT.needsUpdate=true},
  sign:(m,name,hue,res)=>m===am||m===dmT?Object.assign(m.clone(),{map:m===am?canvas(TL*100*res,295*res,g=>paintArt(g,name,hue,res)):canvas(480*res,580*res,g=>paintDoor(g,name,hue,res))}):null};return O;
}

/* ---------- studio: one WebGL renderer for the showroom and for the race ---------- */
let R,scene,cam,envs={},key,fill,back,stage,cur,mirror,frame;
const cache={};
/* a look is a car and the parts on it, written as one word: '3' or '3|w2r1c5'. Looks also arrive from other players, so nothing in them is trusted */
const word=(id,kit)=>{let t='';for(const k in Parts.count)if(kit?.[k])t+=k+kit[k];return t?id+'|'+t:String(id)};
const read=w=>{const m=/^(\d{1,2})(?:\|((?:[wreajc]\d)+))?$/.exec(String(w))||[0,0],kit={};for(const[,k,n]of(m[2]||'').matchAll(/(.)(.)/g))if(+n>0&&+n<Parts.count[k])kit[k]=+n;return{id:Math.min(LIST.length-1,+m[1]),kit}};
const coat=(id,c)=>{const p=LIST[id].pal,k=Parts.COATS[c];return k?{...p,...k,band:p.band&&k.b}:p};
/* textures of looks that nobody uses any more are let go; the cars as delivered stay */
const keep=(map,key,most,drop)=>{const v=map.get(key);if(v===undefined)return;map.delete(key);map.set(key,v);const o=[...map.keys()].filter(k=>String(k).includes('|'));for(const k of o.slice(0,Math.max(0,o.length-most))){const q=map.get(k);map.delete(k);drop(q)}return v};
const body=w=>{const{id,kit}=read(w),tk=kit.c?id+'|'+kit.c:String(id),b=makeBody(LIST[id].spec,coat(id,kit.c),kit,tk);keep(TX,tk,3,q=>q.forEach(t=>t.dispose()));return Q===1?gather(b):b};
/* a car for the showroom is made of hundreds of pieces: all that share a material become one mesh */
function gather(G){
 G.updateMatrixWorld(true);const sets=new Map(),u=G.userData,N3=new THREE.Matrix3(),P=new THREE.Vector3();
 G.traverse(o=>{if(!o.isMesh||o===u.shadow)return;const g=o.geometry,p=g.attributes.position,n=g.attributes.normal,t=g.attributes.uv,ix=g.index,M4=o.matrixWorld,turn=M4.determinant()<0,c=ix?ix.count:p.count;let s=sets.get(o.material);if(!s)sets.set(o.material,s={p:[],n:[],u:[],i:[]});const k=s.p.length/3;N3.getNormalMatrix(M4);
  for(let i=0;i<p.count;i++){P.fromBufferAttribute(p,i).applyMatrix4(M4);s.p.push(P.x,P.y,P.z);P.fromBufferAttribute(n,i).applyMatrix3(N3).normalize();s.n.push(P.x,P.y,P.z);s.u.push(t?t.getX(i):0,t?t.getY(i):0)}
  for(let i=0;i<c;i+=3){const a=k+(ix?ix.getX(i):i),b=k+(ix?ix.getX(i+1):i+1),d=k+(ix?ix.getX(i+2):i+2);turn?s.i.push(a,d,b):s.i.push(a,b,d)}g.dispose()});
 const O=new THREE.Group();for(const[m,s]of sets){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(s.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(s.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(s.u,2));g.setIndex(s.i);O.add(new THREE.Mesh(g,m))}
 const lamps=O.children.find(o=>o.material===u.tail);if(lamps){const h=halo(lamps.geometry);h.material.uniforms.k.value=.3;O.add(h)}
 O.add(u.shadow);O.userData={tail:u.tail,shadow:u.shadow,ex:u.ex};return O}
const scrap=g=>{const own=new Set([...Object.values(M),...Parts.shared()]),maps=new Set([...TX.values()].flat());g.traverse(o=>{if(!o.isMesh)return;o.geometry.dispose();for(const m of[].concat(o.material))if(!own.has(m)){if(m.map&&!maps.has(m.map))m.map.dispose();m.uniforms?.t?.value.dispose();m.dispose()}})};
const shown=new Map();
const model=w=>{const r=/^rig(\d)$/.exec(w);if(r)return cache[w]??=rig(+r[1]);w=String(w);if(!shown.has(w))shown.set(w,body(w));return keep(shown,w,3,g=>{if(g!==cur)scrap(g)})};
function env(mood){
 if(envs[mood])return envs[mood];
 const s=new THREE.Scene(),c=['#2a2d31','#4b4f55','#101113'];
 const t=canvas(16,256,g=>{const l=g.createLinearGradient(0,0,0,256);l.addColorStop(0,c[0]);l.addColorStop(.47,c[1]);l.addColorStop(.53,c[2]);l.addColorStop(1,c[2]);g.fillStyle=l;g.fillRect(0,0,16,256)});
 s.add(new THREE.Mesh(new THREE.SphereGeometry(20,24,16),new THREE.MeshBasicMaterial({map:t,side:THREE.BackSide})));
 const L=(x,y,z,w,h,i,col='#ffffff')=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(col).multiplyScalar(i),side:2}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m)};
 L(0,9,0,12,2,6);L(1,6,10,14,1.6,7);L(1,6,-10,14,1.6,7);L(0,1.9,13,22,1.5,2.4);L(0,1.9,-13,22,1.5,2.4);L(12,4,3,3,5,5);L(-11,5,0,10,1.6,6);
 const p=new THREE.PMREMGenerator(R),e=p.fromScene(s,.02).texture;p.dispose();return envs[mood]=e;
}
function init(el){
 try{R=new THREE.WebGLRenderer({canvas:el,antialias:true,alpha:true,powerPreference:'high-performance'})}catch{return false}
 R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.05;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;scene=new THREE.Scene();cam=new THREE.PerspectiveCamera(30,1,.5,60);
 key=new THREE.DirectionalLight('#fff4e2',2.2);key.position.set(-3,6,4);fill=new THREE.DirectionalLight('#dfeaff',.9);fill.position.set(4,3,-5);back=new THREE.DirectionalLight('#ffffff',0);back.position.set(-8,2,1);scene.add(key,fill,back);
 key.castShadow=true;key.shadow.autoUpdate=false;key.shadow.mapSize.set(1024,1024);key.shadow.bias=-.002;key.shadow.camera.near=1;key.shadow.camera.far=40;
 stage=new THREE.Group();const f=new THREE.Mesh(new THREE.CircleGeometry(14,64),new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,map:canvas(512,512,g=>{const l=g.createRadialGradient(256,256,20,256,256,256);l.addColorStop(0,'rgba(74,79,86,.90)');l.addColorStop(.35,'rgba(44,48,53,.93)');l.addColorStop(1,'rgba(22,24,27,0)');g.fillStyle=l;g.fillRect(0,0,512,512)})}));
 f.rotation.x=-Math.PI/2;f.renderOrder=.5;stage.add(f);stage.visible=false;scene.add(stage);return true;
}
const hue=w=>{const{id:i,kit}=read(w),p=LIST[i].pal,k=Parts.COATS[kit.c];if(k)return kit.c===6?k.b:k.a;return p.hue||p.c&&i!==7?p.c:i===2||i===1||i===7?p.b:p.a}; // the colour people remember a car by
const clear=()=>{if(cur)scene.remove(cur);if(mirror)scene.remove(mirror);cur=mirror=null};
function show(id,a,w,h,dpr,ox=0,view={}){
 if(view.car!=null){const m=model(id);if(m.userData.car!==view.car){m.userData.car=view.car;m.userData.label(LIST[read(view.car).id].name,hue(view.car))}}
 if(cur!==model(id)||!mirror){clear();cur=model(id);scene.add(cur);mirror=cur.clone();mirror.scale.y=-1;scene.add(mirror);mirror.children.at(-1).visible=false;cur.traverse(o=>{if(o.isMesh)o.castShadow=o!==cur.userData.shadow&&!o.material.uniforms});mirror.traverse(o=>{o.castShadow=false})}
 const big=String(id).startsWith('rig');stage.scale.setScalar(big?3:1);{const[fx,,fz]=view.f||[0,0,0],x=-(fx*Math.cos(a)+fz*Math.sin(a)),z=fx*Math.sin(a)-fz*Math.cos(a);cur.position.set(x,0,z);mirror.position.set(x,-.002,z)}cur.rotation.set(0,a,0);mirror.rotation.set(0,a,0);cur.userData.ramp?.(0);cur.userData.shadow.renderOrder=2;cur.userData.tail.emissiveIntensity=1.6;
 const asp=w/h,half=view.hall?17:13;cam.aspect=asp;cam.fov=half*2;const d=(view.fit||5.6)/2/Math.tan(half*Math.PI/180)/Math.min(asp*(view.use||1),1.7);{const y=view.f?Math.max(0,view.f[1]-.42):0;cam.position.set(0,y+d*Math.sin(view.pitch||.17),d*Math.cos(view.pitch||.17))}cam.near=1;cam.far=200;cam.up.set(0,1,0);cam.lookAt(0,view.f?view.f[1]:view.y||.42,0);cam.updateProjectionMatrix();cam.projectionMatrix.elements[8]-=ox;cam.projectionMatrix.elements[9]-=view.oy||0;
 const L=typeof Hall==='undefined'?null:view.hall?Hall.show(view.hall,R,scene,cam,view.quick):Hall.hide();const grey=1-(L?L.al:0);stage.visible=grey>0;stage.children[0].material.opacity=grey;scene.environment=L?L.env:env('studio');
 for(const[l,c,i,p]of L?[[key,...L.key,L.sun],[fill,...L.fill,[-.6,.35,.7]],[back,...L.back,[-.8,.4,-.5]]]:[[key,'#fff4e2',1.5,[-3,6,4]],[fill,'#dfeaff',.9,[4,3,-5]],[back,'#ffffff',0,[-8,2,1]]]){l.color.set(c);l.intensity=i;l.position.set(...p).setLength(20)}
 if(L){const s=big?9:3.6,c=key.shadow.camera;if(c.top!==s){c.left=c.bottom=-s;c.right=c.top=s;c.updateProjectionMatrix()}key.shadow.needsUpdate=(frame=!frame)||big}
 R.setPixelRatio(dpr);if(R.domElement.width!==Math.floor(w*dpr)||R.domElement.height!==Math.floor(h*dpr))R.setSize(w,h,false);R.render(scene,cam);
}
const snap=(id,w,h,a=-.72)=>{show(id,a,w,h,1,0,String(id).startsWith('rig')?{fit:13.4,pitch:.12,y:1.9}:{fit:5.3,use:1,pitch:.16});const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(R.domElement,0,0);return c};

/* ---------- soft light around the tail lamps: their shape as seen from behind, blurred, on one plane behind the car ---------- */
let haloM;
function halo(g){
 const P=g.attributes.position,I=g.index,n=I?I.count:P.count,m=.26;let z1=0,y0=9,y1=-9,x0=9;
 for(let i=0;i<P.count;i++){const y=P.getY(i);z1=Math.max(z1,Math.abs(P.getZ(i)));y0=Math.min(y0,y);y1=Math.max(y1,y);x0=Math.min(x0,P.getX(i))}
 const a=z1+m,h=y1-y0+2*m,w=176,k=w/2/a,H=Math.round(h*k),c=document.createElement('canvas');c.width=w;c.height=H;const q=c.getContext('2d',{willReadFrequently:true});q.fillStyle=q.strokeStyle='#fff';q.lineWidth=.6;
 for(let i=0;i<n;i+=3){q.beginPath();for(let j=0;j<3;j++){const e=I?I.getX(i+j):i+j;q.lineTo((P.getZ(e)+a)*k,(y1+m-P.getY(e))*k)}q.closePath();q.fill();q.stroke()}
 const D=q.getImageData(0,0,w,H),S=Float32Array.from({length:w*H},(_,i)=>D.data[i*4+3]/255);
 const blur=(s,r)=>{for(let t=0;t<3;t++)for(const[d,e,L,N]of[[1,w,w,H],[w,1,H,w]]){const o=new Float32Array(s.length);for(let j=0;j<N;j++){let v=0;const b=j*e;for(let i=-r;i<L;i++){if(i+r<L)v+=s[b+(i+r)*d];if(i-r-1>=0)v-=s[b+(i-r-1)*d];if(i>=0)o[b+i*d]=v/(2*r+1)}}s=o}return s},top=s=>{let v=1e-6;for(const x of s)v=Math.max(v,x);return v};
 const A=blur(S,2),B=blur(S,8),ta=top(A),tb=top(B);for(let i=0;i<S.length;i++){const v=255*Math.min(1,.5*(A[i]/ta)**.7+.62*(B[i]/tb)**.75);D.data[i*4]=D.data[i*4+1]=D.data[i*4+2]=v;D.data[i*4+3]=255}q.putImageData(D,0,0);
 haloM??=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,uniforms:{t:{value:null},k:{value:.5}},
  vertexShader:'varying vec2 a;varying float f;void main(){a=uv;vec4 m=modelViewMatrix*vec4(position,1.);f=smoothstep(.05,.6,dot(normalize(normalMatrix*vec3(-1.,0.,0.)),-normalize(m.xyz)));gl_Position=projectionMatrix*m;m.z+=.34;vec4 q=projectionMatrix*m;gl_Position.z=q.z/q.w*gl_Position.w;}', // drawn a little nearer, so that bumper and fins do not cut it
  fragmentShader:'uniform sampler2D t;uniform float k;varying vec2 a;varying float f;void main(){float v=texture2D(t,a).r*k*f;gl_FragColor=vec4(v,v*v*.34,v*v*.2,1.);}'});
 const M=haloM.clone();M.uniforms.t.value=new THREE.CanvasTexture(c);const e=new THREE.BufferGeometry(),x=x0-.03,b=y0-m,t=y1+m;e.setAttribute('position',new THREE.Float32BufferAttribute([x,b,-a,x,b,a,x,t,a,x,t,-a],3));e.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));e.setIndex([0,1,2,0,2,3]);
 const o=new THREE.Mesh(e,M);o.renderOrder=4;return o}

/* ---------- versions for the track: same shapes with fewer triangles, merged into a handful of meshes ---------- */
const trims=[];
function trim(k=0){ // every plain material of a car in one: colour, roughness, metal and glow travel with the vertices. k = 1: painted, under a clear coat
 if(trims[k])return trims[k];const t=trims[k]=k?new THREE.MeshPhysicalMaterial({vertexColors:true,envMapIntensity:.85,clearcoat:.5,clearcoatRoughness:.1}):new THREE.MeshStandardMaterial({vertexColors:true,envMapIntensity:.75});
 t.onBeforeCompile=q=>{q.vertexShader=q.vertexShader.replace('void main() {','attribute vec3 rme;varying vec3 vR;\nvoid main() {\nvR=rme;');
  q.fragmentShader=q.fragmentShader.replace('void main() {','varying vec3 vR;\nvoid main() {').replace('#include <roughnessmap_fragment>','float roughnessFactor=vR.x;').replace('#include <metalnessmap_fragment>','float metalnessFactor=vR.y;').replace('#include <emissivemap_fragment>','totalEmissiveRadiance=vColor*vR.z;')};
 return t}
function bake(root,skip=()=>false){ // -> [{geometry, material}], in root space
 root.updateMatrixWorld(true);const inv=root.matrixWorld.clone().invert(),sets=new Map(),P=new THREE.Vector3(),N=new THREE.Vector3(),M4=new THREE.Matrix4(),N3=new THREE.Matrix3();
 const walk=o=>{if(skip(o))return;if(o.isMesh)add(o);o.children.forEach(walk)};
 const add=o=>{const g=o.geometry,pos=g.attributes.position,nor=g.attributes.normal,uv=g.attributes.uv,ix=g.index,n=ix?ix.count:pos.count,ms=[].concat(o.material),parts=Array.isArray(o.material)&&g.groups.length?g.groups:[{start:0,count:n,materialIndex:0}];M4.multiplyMatrices(inv,o.matrixWorld);N3.getNormalMatrix(M4);const turn=M4.determinant()<0;
  for(const q of parts){const m=ms[q.materialIndex||0],plain=!m.map&&!m.userData.keep,lac=plain&&m.userData.paint?1:0,key=plain?lac:m;let s=sets.get(key);if(!s)sets.set(key,s={p:[],n:[],c:[],r:[],u:[],i:[],m:plain?trim(lac):m,plain});
   const seen=new Map(),e=m.emissive&&m.emissiveIntensity&&(m.emissive.r+m.emissive.g+m.emissive.b)>0?m.emissiveIntensity:m.isMeshBasicMaterial&&m.color.g>.5?1.4:0,c=e&&m.emissive?m.emissive:m.color;
   const at=(j,f)=>{const id=j*2+f;let k=seen.get(id);if(k===undefined){k=s.p.length/3;seen.set(id,k);P.fromBufferAttribute(pos,j).applyMatrix4(M4);N.fromBufferAttribute(nor,j).applyMatrix3(N3).normalize();if(f)N.negate();s.p.push(P.x,P.y,P.z);s.n.push(N.x,N.y,N.z);if(plain){s.c.push(c.r,c.g,c.b);s.r.push(m.roughness??1,m.metalness??0,e)}else s.u.push(uv?uv.getX(j):0,uv?uv.getY(j):0)}return k};
   for(let t=q.start;t<Math.min(n,q.start+q.count);t+=3){let[a,b,d]=[0,1,2].map(v=>ix?ix.getX(t+v):t+v);if(turn)[b,d]=[d,b];if(!plain||m.side!==THREE.BackSide)s.i.push(at(a,0),at(b,0),at(d,0));if(plain&&m.side)s.i.push(at(a,1),at(d,1),at(b,1))}}};
 walk(root);
 return[...sets.values()].map(s=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(s.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(s.n,3));if(s.plain){g.setAttribute('color',new THREE.Float32BufferAttribute(s.c,3));g.setAttribute('rme',new THREE.Float32BufferAttribute(s.r,3))}else g.setAttribute('uv',new THREE.Float32BufferAttribute(s.u,2));g.setIndex(s.i);return{g,m:s.m}})}
const baked={},tuned=new Map();
/* a car for the track: body, four wheels that turn (the front pair steers), brake light */
function race(w){
 w=String(w);const id=read(w).id;if(!tuned.has(w))tuned.set(w,(()=>{Q=.34;const m=body(w);Q=1;const u=m.userData;u.tail.userData.keep=true;const wheels=u.wheels.map(g=>{const o=g.parent;return{x:o.position.x,y:o.position.y,z:o.position.z,flip:o.rotation.y,R:g.userData.R,g:bake(g)[0].g}});
  // glowing parts have no map: give them their own mesh so that braking can change them
  const parts=bake(m,o=>o===u.shadow||u.wheels.includes(o)||o.material===u.tail),tails=bake(m,o=>o===u.shadow||u.wheels.includes(o)||(o.isMesh&&o.material!==u.tail));m.traverse(o=>{if(o.isMesh&&o!==u.shadow)o.geometry.dispose()});
  return{parts,tail:tails[0]?.g,halo:tails[0]&&halo(tails[0].g),wheels,sh:u.shadow,ex:u.ex||LIST[id].ex.map(([z,y])=>[z,y,1,0])}})());
 const b=keep(tuned,w,3,b=>{for(const q of[...b.parts,...b.wheels])q.g.dispose();b.tail?.dispose();if(b.halo){b.halo.geometry.dispose();b.halo.material.uniforms.t.value.dispose();b.halo.material.dispose()}b.sh.geometry.dispose();b.sh.material.map.dispose();b.sh.material.dispose();const maps=new Set([...TX.values()].flat());for(const{m}of b.parts)if(!trims.includes(m)){if(m.map&&!maps.has(m.map))m.map.dispose();m.dispose()}});
 const G=new THREE.Group(),hull=new THREE.Group(),mk=(g,m,p=hull)=>{const q=new THREE.Mesh(g,m);q.castShadow=q.receiveShadow=true;p.add(q);return q};G.rotation.order='YZX';G.add(hull);
 for(const q of b.parts)mk(q.g,q.m);const tail=new THREE.MeshStandardMaterial({color:'#2a0204',emissive:'#ff120a',roughness:.3,toneMapped:false});let glow;if(b.tail){mk(b.tail,tail).castShadow=false;glow=new THREE.Mesh(b.halo.geometry,b.halo.material.clone());glow.material.uniforms.t.value=b.halo.material.uniforms.t.value;glow.renderOrder=4;hull.add(glow)}
 const wheels=b.wheels.map(w=>{const st=new THREE.Group(),f=new THREE.Group(),q=mk(w.g,trim(),f);st.position.set(w.x,w.y,w.z);f.rotation.y=w.flip;st.add(f);G.add(st);return{st,m:q,R:w.R,q:w.flip?-1:1,front:w.x>0}});
 const sh=new THREE.Mesh(b.sh.geometry,b.sh.material);sh.rotation.copy(b.sh.rotation);sh.position.y=.02;sh.renderOrder=1;G.add(sh);
 return{g:G,id,body:hull,wheels,tail,glow,shadow:sh,ex:b.ex}}
/* a container truck for the track: the shell is baked once per type, only the lettering is its own */
function haul(k,name,hue,res=.8){
 const b=baked['rig'+k]??=(()=>{Q=.4;const r=rig(k),u=r.userData;Q=1;u.tail.userData.keep=true;u.ramp(0);const parts=bake(r,o=>o===u.shadow||o===u.door||u.wheels.includes(o)||o.material===u.tail),tail=bake(r,o=>o===u.shadow||o===u.door||u.wheels.includes(o)||(o.isMesh&&o.material!==u.tail))[0].g;
  u.door.rotation.z=0;u.door.scale.set(1,1,1);const door=bake(u.door),off=r.children[0].position.x;r.updateMatrixWorld(true);
  const wheels=u.wheels.map(g=>{const o=g.parent;return{p:new THREE.Vector3().setFromMatrixPosition(o.matrixWorld),y:o.rotation.y,g:bake(g)[0].g,R:g.userData.R,q:g.userData.q}});r.traverse(o=>{if(o.isMesh&&o!==u.shadow)o.geometry.dispose()});return{u,parts,tail,door,off,wheels}})();
 const O=new THREE.Group(),D=new THREE.Group(),mats=[],mk=(g,m,p=O)=>{const own=b.u.sign(m,name,hue,res);if(own)mats.push(own);const q=new THREE.Mesh(g,own||m);q.castShadow=q.receiveShadow=true;p.add(q);return q};O.rotation.order='YZX';
 for(const q of b.parts)mk(q.g,q.m);for(const q of b.door)mk(q.g,q.m,D);D.position.set(b.off,1.05,0);O.add(D);const tail=new THREE.MeshStandardMaterial({color:'#2a0204',emissive:'#ff120a',roughness:.3,toneMapped:false});mk(b.tail,tail).castShadow=false;
 const wheels=b.wheels.map(w=>{const st=new THREE.Group(),q=mk(w.g,trim(),st);q.castShadow=false;st.position.copy(w.p);st.rotation.y=w.y;O.add(st);return{m:q,R:w.R,q:w.q}});
 const sh=new THREE.Mesh(b.u.shadow.geometry,b.u.shadow.material);sh.rotation.x=-Math.PI/2;sh.position.y=.025;sh.renderOrder=1;O.add(sh);
 const ramp=t=>{D.scale.x=lerp(2.9,RAMP,t)/2.9;D.rotation.z=lerp(-Math.PI/2,Math.asin(1.03/RAMP),t)};ramp(0);return{g:O,wheels,ramp,tail,off:b.off,mats}}
return{LIST,RIGS,TL,hue,word,read,init,show,snap,race,haul,get gl(){return R},clear(){clear();stage.visible=false},ready:()=>!!R};
})();
