/* Materials, workshop, showroom and race version of the cars, and the container trucks. Metres; +x is the nose, y is up, z is across.
   Every design and name here is original: no badges, no real teams, no sponsors. */
const Cars=(()=>{
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,ss=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};

/* ---------- materials ---------- */
const M={};
function mats(){
 if(M.carbon)return;
 const P=(c,r,m,o)=>new THREE.MeshPhysicalMaterial({color:c,roughness:r,metalness:m,...o});
 M.carbon=P('#14181c',.6,0,{envMapIntensity:.5,specularIntensity:.5,specularColor:new THREE.Color('#c6d7f8')});M.black=P('#07080a',.85,0);M.hole=new THREE.MeshBasicMaterial({color:'#030405'});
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
let Q=1; // geometry detail: 1 in the showroom, less on the track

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
   const m=new THREE.Mesh(Shape.soft(new THREE.ExtrudeGeometry(q,{depth:span,bevelEnabled:false})),mat);m.rotation.z=-ang;m.position.set(x,y,-span/2);return A.add(m)}
 };
 return A}
/* tools for one end of a car. map(across, up, how far out) puts a place on it into space */
function face(A,map,o){const{dir,red:tail,full}=o;
 const T={...o,map,
   add:(g,m)=>A.add(new THREE.Mesh(g,m)),
   // plate in the plane of the face, from c0 to c1 outwards
   one:(p,c0,c1,m,o={})=>T.add(Shape.plate(Shape.round(p,o.r??.008,full?3:1),c0,c1,{map,L:full?o.L??.1:o.R||T.Lr||.17,bevel:full?o.b??.003:0,holes:(o.holes||[]).map(h=>Shape.round(h,o.r??.008,full?3:1))}),m),
   put:(p,c0,c1,m,o={})=>{T.one(p,c0,c1,m,o);T.one(Shape.flip(p),c0,c1,m,{...o,holes:o.holes?.map(Shape.flip)})},
   // wire mesh inside an opening
   mesh:(p,c=-.02,o={})=>{for(const q of o.one?[p]:[p,Shape.flip(p)])T.add(Shape.sheet(Shape.round(q,o.r??.02,full?3:1),{map:(a,b)=>map(a,b,c),L:full?.14:.25,uv:(a,b)=>[a/(o.s||.021),b/(o.s||.021)/1.734]}),full?o.m||M.mesh:M.carbon)},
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

/* ---------- a whole car. kit = parts from the garage (parts.js) ---------- */
const makeBody=(s,pal,kit={})=>{mats();return Coach.make(s,pal,kit,{M,Q,helpers,face,shade})};

/* ---------- all cars. The place in the list is the number that saves keep: never move one, only add at the end ---------- */
const LIST=[...Classic,...Super];

/* wheel of a truck */
function wheel(G,x,q,zo,R,w,pal){
 const o=new THREE.Group(),g=new THREE.Group(),r=R*.72,pr=[[r,-w/2],[R*.93,-w/2],[R*.985,-w/2+.025],[R,-w/2+.055],[R,w/2-.055],[R*.985,w/2-.025],[R*.93,w/2],[r,w/2]].map(p=>new THREE.Vector2(...p));
 const seg=Math.round(lerp(14,56,(Q-.2)/.8)),L=(p,m)=>{const a=new THREE.Mesh(new THREE.LatheGeometry(p,seg),m);a.rotation.x=Math.PI/2;g.add(a);return a};
 L(pr,M.rubber);
 const rim=pal.rim?new THREE.MeshPhysicalMaterial({color:pal.rim,roughness:.3,metalness:.7}):M.rim,D2=Object.assign(rim.clone(),{side:2});
 L([[r,w/2],[r*.97,w/2-.02],[r*.9,w/2-.07],[r*.88,-w/2]].map(p=>new THREE.Vector2(...p)),D2);
 const d=new THREE.Mesh(new THREE.CylinderGeometry(r*.74,r*.74,.03,seg),M.disc);d.rotation.x=Math.PI/2;d.position.z=w/2-.14;g.add(d);
 const back=new THREE.Mesh(new THREE.CircleGeometry(r*.9,seg),M.hole);back.position.z=w/2-.17;g.add(back);
 const cal=new THREE.Mesh(new THREE.BoxGeometry(.07,.17,.06),new THREE.MeshStandardMaterial({color:pal.caliper||'#c8201a',roughness:.4}));cal.position.set(-r*.62,.03,w/2-.115);g.add(cal);
 const sp=new THREE.Shape();sp.moveTo(.03,-.016);sp.lineTo(r*.93,-.017);sp.lineTo(r*.93,.017);sp.lineTo(.03,.016);const sg=new THREE.ExtrudeGeometry(sp,{depth:.018,bevelEnabled:Q===1,bevelSize:.004,bevelThickness:.006,bevelSegments:1});
 for(let i=0;i<10;i++){const m=new THREE.Mesh(sg,rim);m.rotation.z=i/5*Math.PI;m.rotation.order='ZYX';m.rotation.y=.07;m.position.z=w/2-.045;g.add(m)}
 const nut=new THREE.Mesh(new THREE.CylinderGeometry(.03,.042,.05,6),M.steel);nut.rotation.x=Math.PI/2;nut.position.z=w/2-.02;g.add(nut);
 o.position.set(x,R,q*(zo-w/2));if(q<0)o.rotation.y=Math.PI;g.rotation.z=.3;g.userData={q,R};o.add(g);G.add(o);(G.userData.wheels??=[]).push(g);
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
 const wp={rim:k?'#c9ced2':'#3a3f44',caliper:'#222'};for(const q of[-1,1]){for(const x of[1.6,2.9])wheel(G,x,q,1.24,.47,.34,wp);wheel(cab,12.0,q,1.24,.49,.5,wp);wheel(cab,15.5,q,1.27,.5,.34,wp)}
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
const body=w=>{const{id,kit}=read(w),b=makeBody(LIST[id].spec,coat(id,kit.c),kit);return Q===1?gather(b):b};
/* a car for the showroom is made of hundreds of pieces: all that share a material become one mesh */
function gather(G){
 G.updateMatrixWorld(true);const sets=new Map(),u=G.userData,N3=new THREE.Matrix3(),P=new THREE.Vector3();
 G.traverse(o=>{if(!o.isMesh||o===u.shadow)return;const g=o.geometry,p=g.attributes.position,n=g.attributes.normal,t=g.attributes.uv,ix=g.index,M4=o.matrixWorld,turn=M4.determinant()<0,c=ix?ix.count:p.count;let s=sets.get(o.material);if(!s)sets.set(o.material,s={p:[],n:[],u:[],i:[]});const k=s.p.length/3;N3.getNormalMatrix(M4);
  for(let i=0;i<p.count;i++){P.fromBufferAttribute(p,i).applyMatrix4(M4);s.p.push(P.x,P.y,P.z);P.fromBufferAttribute(n,i).applyMatrix3(N3).normalize();s.n.push(P.x,P.y,P.z);s.u.push(t?t.getX(i):0,t?t.getY(i):0)}
  for(let i=0;i<c;i+=3){const a=k+(ix?ix.getX(i):i),b=k+(ix?ix.getX(i+1):i+1),d=k+(ix?ix.getX(i+2):i+2);turn?s.i.push(a,d,b):s.i.push(a,b,d)}g.dispose()});
 const O=new THREE.Group();for(const[m,s]of sets){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(s.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(s.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(s.u,2));g.setIndex(s.i);O.add(new THREE.Mesh(g,m))}
 const lamps=O.children.find(o=>o.material===u.tail);if(lamps){const h=halo(lamps.geometry);h.material.uniforms.k.value=.3;O.add(h)}
 O.add(u.shadow);O.userData={tail:u.tail,shadow:u.shadow,ex:u.ex};return O}
const scrap=g=>{const own=new Set([...Object.values(M),...Parts.shared()]);g.traverse(o=>{if(!o.isMesh)return;o.geometry.dispose();for(const m of[].concat(o.material))if(!own.has(m)){m.map?.dispose();m.uniforms?.t?.value.dispose();m.dispose()}})};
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
 for(let i=0;i<P.count;i++)x0=Math.min(x0,P.getX(i));const far=i=>P.getX(i)>x0+.6; // lamps that stand further forward (the edge of a fin) would float in the wrong place
 for(let i=0;i<P.count;i++){if(far(i))continue;const y=P.getY(i);z1=Math.max(z1,Math.abs(P.getZ(i)));y0=Math.min(y0,y);y1=Math.max(y1,y)}
 const a=z1+m,h=y1-y0+2*m,w=176,k=w/2/a,H=Math.round(h*k),c=document.createElement('canvas');c.width=w;c.height=H;const q=c.getContext('2d',{willReadFrequently:true});q.fillStyle=q.strokeStyle='#fff';q.lineWidth=.6;
 for(let i=0;i<n;i+=3){if(far(I?I.getX(i):i))continue;q.beginPath();for(let j=0;j<3;j++){const e=I?I.getX(i+j):i+j;q.lineTo((P.getZ(e)+a)*k,(y1+m-P.getY(e))*k)}q.closePath();q.fill();q.stroke()}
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
 const b=keep(tuned,w,3,b=>{for(const q of[...b.parts,...b.wheels])q.g.dispose();b.tail?.dispose();if(b.halo){b.halo.geometry.dispose();b.halo.material.uniforms.t.value.dispose();b.halo.material.dispose()}b.sh.geometry.dispose();b.sh.material.map.dispose();b.sh.material.dispose();for(const{m}of b.parts)if(!trims.includes(m)){m.map?.dispose();m.dispose()}});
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
