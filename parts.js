/* Parts from the garage as 3D shapes. Each one is measured from the surface of the car it sits on, so it fits every car.
   A = helpers of the body (cars.js), s = shape of the car, p = its colours, M = shared materials.
   w = rear wing, r = wheels, e = engine, a = steel plates, j = thruster, c = paint. 0 is always what the car came with. */
const Parts=(()=>{
const V=(x,y,z)=>new THREE.Vector3(x,y,z),lerp=(a,b,t)=>a+(b-a)*t,two=p=>new THREE.Vector2(...p);
const own={};
const mat=(k,f)=>own[k]??=f();
const steel=()=>mat('steel',()=>new THREE.MeshPhysicalMaterial({color:'#c3cad0',roughness:.38,metalness:.72,side:2})),
 dark=()=>mat('dark',()=>new THREE.MeshPhysicalMaterial({color:'#5b646d',roughness:.42,metalness:.7,side:2})),
 chrome=()=>mat('chrome',()=>new THREE.MeshPhysicalMaterial({color:'#eef2f5',roughness:.1,metalness:1,side:2})),
 gold=()=>mat('gold',()=>new THREE.MeshPhysicalMaterial({color:'#e8b246',roughness:.32,metalness:.8,clearcoat:.8,side:2})),
 weave=()=>mat('weave',()=>new THREE.MeshPhysicalMaterial({color:'#17191c',roughness:.5,metalness:.1,clearcoat:.7,side:2})),
 hole=()=>mat('hole',()=>new THREE.MeshBasicMaterial({color:'#030405',side:2})),
 red=()=>mat('red',()=>new THREE.MeshPhysicalMaterial({color:'#c8201a',roughness:.35,metalness:.2,clearcoat:1})),
 yellow=()=>mat('yellow',()=>new THREE.MeshStandardMaterial({color:'#f0b81c',roughness:.5,side:2})),
 black=()=>mat('black',()=>new THREE.MeshStandardMaterial({color:'#101214',roughness:.7,side:2})),
 glow=c=>mat('glow'+c,()=>new THREE.MeshStandardMaterial({color:'#06090c',emissive:c,emissiveIntensity:2.4,roughness:.4,side:2}));
const tint=c=>mat('tint'+c,()=>new THREE.MeshPhysicalMaterial({color:c,roughness:.34,metalness:.15,clearcoat:1}));
const shared=()=>Object.values(own);
/* body turned around an axis. way: 'y' stands up, 'x' points backwards out of the tail */
const spun=(A,pts,x,y,z,m,way='y',n=20)=>{const g=new THREE.Mesh(new THREE.LatheGeometry(pts.map(two),n),m);if(way==='x')g.rotation.z=Math.PI/2;g.position.set(x,y,z);return A.add(g)};
const disc=(A,r,x,y,z,m,way='x')=>{const g=new THREE.Mesh(new THREE.CircleGeometry(r,20),m);if(way==='x')g.rotation.y=-Math.PI/2;else g.rotation.x=-Math.PI/2;g.position.set(x,y,z);return A.add(g)};
const ring=(A,r,t,x,y,z,m,way='x')=>{const g=new THREE.Mesh(new THREE.TorusGeometry(r,t,6,22),m);if(way==='x')g.rotation.y=Math.PI/2;else g.rotation.x=Math.PI/2;g.position.set(x,y,z);return A.add(g)};
const rod=(A,a,b,r,m)=>{const d=V(...b).sub(V(...a)),g=new THREE.Mesh(new THREE.CylinderGeometry(r,r,d.length(),10),m);g.position.set(...a).addScaledVector(d,.5);g.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return A.add(g)};

/* ---------- rear wings ---------- */
const neck=(A,xr,y,z,m)=>{const d=A.top(xr+.48,z)-.03;A.both(q=>A.plate([xr+.6,d,xr+.38,d,xr+.2,y-.1,xr+.1,y-.005,xr-.1,y-.005,xr-.12,y+.06,xr+.16,y+.07,xr+.29,y-.06],q*z,.02,m))};
const w=[,
 (A,p,s)=>{ // duck tail: the rear edge of the body sweeps up
  const xr=s.ends[1],m=weave(),at=(u,k)=>{const z=(u*2-1)*A.W(xr)*.95;return[z,A.top(xr+.01,z)+.005+.17*k]};
  A.surf((u,v)=>{const x=lerp(xr+.46,xr-.09,v),z=(u*2-1)*A.W(Math.max(x,xr))*.95;return V(x,A.top(Math.max(x,xr+.01),z)+.006+.17*v**1.8,z)},34,9,null,V(0,1,0),m);
  A.surf((u,v)=>{const[z,y]=at(u,1),b=A.top(xr+.01,z);return V(xr-.09+.07*v,lerp(y,b-.05,v),z)},34,3,null,V(-1,0,0),m);
  A.surf((u,v)=>{const[z,y]=at(u,1);return V(xr-.094+.03*v,y+.004+.004*v,z)},34,1,null,V(0,1,0),tint(p.b==='#14171a'?'#d3121f':p.b))},
 (A,p,s)=>{ // tall wing on swan necks
  const xr=s.ends[1],x=xr-.05,y=A.top(xr+.3,.8)+.36;A.foil(x,y,.38,1.92,.13);A.foil(x-.21,y+.12,.14,1.92,.5);neck(A,xr,y,.36,steel());
  A.both(q=>A.plate([x+.21,y-.12,x+.21,y+.04,x+.12,y+.12,x-.33,y+.19,x-.33,y-.04,x-.14,y-.12],q*.965,.016,tint(p.b)))},
 (A,p,s)=>{ // two storeys
  const xr=s.ends[1],x=xr-.06,h=A.top(xr+.3,.8),y=h+.22,c=tint(p.b);A.foil(x+.02,y,.34,1.84,.1);A.foil(x-.06,y+.24,.28,1.84,.18);A.foil(x-.22,y+.33,.11,1.84,.5,c);neck(A,xr,y,.3,dark());
  A.both(q=>{A.plate([x+.24,y-.11,x+.23,y+.06,x+.12,y+.26,x-.04,y+.35,x-.32,y+.39,x-.32,y+.02,x-.16,y-.11],q*.93,.018,c);A.plate([x+.12,y+.02,x+.05,y+.24,x-.06,y+.24,x-.02,y+.02],q*.3,.016,dark());A.plate([x+.18,y-.05,x+.17,y+.02,x-.27,y+.08,x-.27,y+.01],q*.945,.016,black())})},
 (A,p,s)=>{ // bolt of lightning: two blades in a V, zigzag ends that glow
  const xr=s.ends[1],x=xr-.06,y=A.top(xr+.3,.8)+.32,g=gold(),L=glow('#35d6ff');neck(A,xr,y,.26,g);
  A.both(q=>{const m=A.foil(x,y,.4,.97,.15,g);m.position.z=q>0?0:-.97;m.rotation.x=-q*.11;if(q<0)m.position.y+=.11*.97,m.position.z=-.965;const f=A.foil(x-.23,y+.15,.13,.9,.5,weave());f.position.z=q>0?.03:-.93;f.rotation.x=-q*.11;if(q<0)f.position.y+=.1;
   A.plate([x+.24,y-.12,x+.27,y+.09,x+.1,y+.25,x-.36,y+.34,x-.4,y-.0,x-.16,y-.12],q*.985,.018,weave());A.plate([x+.02,y+.24,x-.14,y+.08,x-.03,y+.08,x-.14,y-.09,x+.12,y+.12,x+.0,y+.12,x+.12,y+.24],q*.998,.014,L)})}];

/* ---------- wheels: everything inside the tyre. g looks outwards along +z, r = radius of the rim, w = width ---------- */
const arm=(g,shape,depth,m,n,z,o={})=>{const q=new THREE.Shape();shape.forEach((a,i)=>a.length>2?q.quadraticCurveTo(...a):i?q.lineTo(...a):q.moveTo(...a));const e=new THREE.ExtrudeGeometry(q,{depth,bevelEnabled:!!o.bevel,bevelSize:.005,bevelThickness:.006,bevelSegments:1,curveSegments:5});
 for(let i=0;i<n;i++){const b=new THREE.Mesh(e,m);b.rotation.order='ZYX';b.rotation.z=i/n*Math.PI*2+(o.turn||0);b.rotation.y=o.tilt||0;b.position.z=z;g.add(b)}};
const loop=(g,r,t,z,m)=>{const o=new THREE.Mesh(new THREE.TorusGeometry(r,t,6,40),m);o.position.z=z;g.add(o)};
const r=[,
 (g,r,w,b,p)=>{arm(g,[[.03,-.036],[r*.5,-.05],[r*.94,-.088],[r*.94,-.03],[r*.62,-.012],[r*.62,.012],[r*.94,.03],[r*.94,.088],[r*.5,.05],[.03,.036]],.03,steel(),5,w/2-.05,{bevel:b,tilt:.06});loop(g,r*.93,.009,w/2-.022,steel())},
 (g,r,w,b)=>{for(const k of[-1,1])arm(g,[[.05,-.011],[r*.94,k*.17-.011],[r*.94,k*.17+.011],[.05,.011]],.016,gold(),14,w/2-.05+k*.008,{bevel:b});loop(g,r*.93,.011,w/2-.022,gold());loop(g,r*.26,.012,w/2-.03,gold())},
 (g,r,w,b,p)=>{arm(g,[[.05,-.02],[r*.55,-.11,r*.95,-.02],[r*.95,.05],[r*.5,-.035,.05,.03]],.02,steel(),13,w/2-.055,{bevel:b,tilt:.24});loop(g,r*.93,.012,w/2-.02,tint(p.b==='#14171a'?'#d3121f':p.b));loop(g,r*.22,.02,w/2-.03,dark())},
 (g,r,w)=>{const m=weave(),L=glow('#35d6ff'),a=new THREE.Mesh(new THREE.LatheGeometry([[.04,.035],[r*.55,.03],[r*.8,.012],[r*.82,0]].map(two),40),m);a.rotation.x=Math.PI/2;a.position.z=w/2-.05;g.add(a);loop(g,r*.87,.011,w/2-.02,L);arm(g,[[r*.28,-.012],[r*.74,-.03],[r*.74,.03],[r*.28,.012]],.004,L,5,w/2-.014);loop(g,r*.95,.008,w/2-.018,steel())}];

/* ---------- engines: they stick out of the bonnet or of the engine cover ---------- */
const e=[,
 (A,p,s)=>{ // air scoop
  const x=s.eng,t=d=>A.top(x+d,0),y=t(.3);A.plate([x+.32,y-.05,x+.3,y+.19,x+.06,y+.2,x-.62,t(-.62)+.015,x-.62,t(-.62)-.04,x-.2,t(-.2)-.06],0,.5,weave());A.box(x+.312,y+.1,0,.02,.13,.42,hole());A.box(x+.322,y+.1,0,.012,.012,.42,red());A.both(q=>A.box(x+.322,y+.1,q*.1,.012,.13,.012,red()))},
 (A,p,s)=>{ // eight open intakes
  const x=s.eng,c=chrome();A.plate([x+.44,A.top(x+.44,0)-.05,x+.42,A.top(x+.4,0)+.03,x-.42,A.top(x-.4,0)+.03,x-.44,A.top(x-.44,0)-.05],0,.46,weave());
  A.both(q=>{for(let i=0;i<4;i++){const a=x+.3-i*.2,y=A.top(a,0)+.02;spun(A,[[.034,0],[.034,.1],[.04,.135],[.058,.16],[.066,.163]],a,y,q*.13,c,'y',16);disc(A,.05,a,y+.13,q*.13,hole(),'y');A.box(a,y+.02,q*.13,.11,.05,.11,red())}})},
 (A,p,s)=>{ // supercharger
  const x=s.eng,y=Math.max(A.top(x+.3,0),A.top(x-.3,0))-.02,m=steel();A.box(x,y+.03,0,.74,.12,.42,black());A.box(x-.03,y+.17,0,.6,.17,.3,m);for(let i=0;i<8;i++)A.box(x-.29+i*.075,y+.17,0,.018,.2,.33,m);
  A.plate([x+.18,y+.25,x+.22,y+.38,x+.04,y+.43,x-.26,y+.38,x-.28,y+.25],0,.34,red());A.both(q=>{for(const z of[.055,.145])disc(A,.036,x+.226,y+.33,q*z,hole()).rotation.y=Math.PI/2});
  for(const[h,R]of[[.2,.085],[.02,.06]])spun(A,[[0,0],[R,0],[R,0],[R*.86,.02],[R*.86,.05],[R,.07],[R,.07],[0,.07]],x+.44,y+h,0,dark(),'x',18);A.box(x+.405,y+.1,0,.045,.2,.13,black())},
 (A,p,s)=>{ // energy core: a glowing tube between cooling fins
  const x=s.eng,y=Math.max(A.top(x+.34,0),A.top(x-.34,0)),L=glow('#35d6ff'),m=dark();A.plate([x+.46,A.top(x+.46,0)-.05,x+.4,y+.06,x-.4,y+.06,x-.46,A.top(x-.46,0)-.05],0,.44,weave());
  A.both(q=>{rod(A,[x-.32,y+.14,q*.1],[x+.32,y+.14,q*.1],.055,L);for(let i=0;i<7;i++)ring(A,.066,.012,x-.3+i*.1,y+.14,q*.1,m);A.plate([x+.36,y+.02,x+.3,y+.16,x-.3,y+.2,x-.38,y+.02],q*.2,.014,m)});A.plate([x+.3,y+.05,x+.2,y+.26,x-.34,y+.3,x-.3,y+.05],0,.02,m)}];

/* ---------- steel plates: laid onto the sides and the bonnet, a dark one under a bright one, so that they look thick ---------- */
const grow=(c,k)=>{const x=(c[0]+c[2]+c[4]+c[6])/4,y=(c[1]+c[3]+c[5]+c[7])/4,f=(v,m)=>v+Math.sign(v-m)*k;return c.map((v,i)=>f(v,i%2?y:x))};
const slab=(A,c,q,m,o=.02)=>{A.side4(grow(c,.016),q,black(),o*.45);A.side4(c,q,m,o);for(let i=0;i<8;i+=2){const x=lerp(c[i],(c[0]+c[2]+c[4]+c[6])/4,.14),y=lerp(c[i+1],(c[1]+c[3]+c[5]+c[7])/4,.2),b=new THREE.Mesh(new THREE.SphereGeometry(.014,8,6),chrome());b.position.copy(A.on(x,y,q,o+.002));A.add(b)}};
const lid=(A,c,m,o=.02)=>{const d=c.map((v,i)=>i%2?v*1.02:v);A.top4(d,black(),o*.45);A.top4(c,m,o)};
const skirt=(A,s,m,h=.2)=>{const[xa,xb]=s.axles,R=s.wheel+.1;A.both(q=>A.plate([xa-R,.06,xb+R,.06,xb+R,h-.02,xa-R,h-.05],q*(A.W(0)+.07),.035,m))};
const a=[,
 (A,p,s)=>{const m=steel();skirt(A,s,m);A.both(q=>slab(A,[.66,.26,-.5,.26,-.46,.46,.6,.44],q,m))},
 (A,p,s)=>{ // doors, rear quarters, and bars in front of the nose
  const m=steel(),[xf,xr]=s.ends,[xa,xb]=s.axles,t=x=>A.top(x,A.W(x)*.92);skirt(A,s,dark(),.22);A.both(q=>{slab(A,[.68,.26,-.02,.26,-.02,t(0)-.14,.6,t(.6)-.13],q,m);slab(A,[-.07,.26,-.72,.26,-.8,t(-.7)-.18,-.07,t(0)-.14],q,m);slab(A,[xb-.5,.5,xr+.16,.52,xr+.14,.68,xb-.46,.7],q,m)});
  const y=.3,x=xf+.1;rod(A,[x,y+.14,-.5],[x,y+.14,.5],.028,m);rod(A,[x+.02,y,-.58],[x+.02,y,.58],.028,m);A.both(q=>{rod(A,[x+.02,y,q*.58],[xf-.34,y+.03,q*.8],.028,m);rod(A,[x,y+.14,q*.5],[x+.02,y,q*.58],.028,m);rod(A,[x,y+.14,q*.26],[xf-.2,A.top(xf-.2,q*.26)-.03,q*.26],.022,m);rod(A,[x+.02,y,q*.26],[x,y+.14,q*.26],.022,m)})},
 (A,p,s)=>{ // armour with warning stripes
  const m=dark(),[xa,xb]=s.axles,xr=s.ends[1],t=x=>A.top(x,A.W(x)*.92);skirt(A,s,m,.26);
  A.both(q=>{slab(A,[.72,.3,.16,.3,.06,t(.1)-.13,.66,t(.6)-.12],q,m);slab(A,[.1,.3,-.62,.3,-.78,t(-.7)-.17,.0,t(0)-.13],q,m);slab(A,[xb-.48,.48,xr+.14,.5,xr+.12,.7,xb-.44,.72],q,m);
   for(let i=0;i<9;i++){const x=.66-i*.15;A.side4([x,.17,x-.075,.17,x-.045,.25,x+.03,.25],q,i%2?black():yellow(),.03);A.side4([x-.075,.17,x-.15,.17,x-.12,.25,x-.045,.25],q,i%2?yellow():black(),.03)}
   const z=A.W(xa)*.62;lid(A,[xa+.34,q*z,xa-.3,q*z,xa-.24,q*A.W(xa)*.9,xa+.26,q*A.W(xa)*.9],m);lid(A,[xb+.3,q*z,xb-.36,q*z,xb-.3,q*A.W(xb)*.9,xb+.24,q*A.W(xb)*.9],m)})},
 (A,p,s)=>{ // black blades with glowing seams
  const m=weave(),L=glow('#ff3a1e'),[xf,xr]=s.ends,[xa,xb]=s.axles,t=x=>A.top(x,A.W(x)*.92);skirt(A,s,m,.24);
  A.both(q=>{for(let i=0;i<3;i++){const x=.66-i*.42;slab(A,[x,.28,x-.34,.28,x-.5,t(x-.5)-.15,x-.14,t(x-.14)-.14],q,m,.026);A.side4([x-.355,.29,x-.378,.29,x-.532,t(x-.5)-.16,x-.512,t(x-.5)-.16],q,L,.022)}
   A.box((xa+xb)/2,.225,q*(A.W(0)+.09),xa-xb-2*s.wheel-.3,.012,.01,L);slab(A,[xb-.48,.5,xr+.14,.52,xr+.1,.72,xb-.44,.74],q,m,.026);
   const z=A.W(xa);lid(A,[xa+.42,q*z*.56,xa-.34,q*z*.6,xa-.3,q*z*.9,xa+.2,q*z*.9],m,.026);A.top4([xa+.4,q*z*.5,xa-.34,q*z*.545,xa-.34,q*z*.57,xa+.4,q*z*.53],L,.016);
   A.plate([xf-.5,.34,xf-.12,.3,xf+.1,.34,xf-.1,.37,xf-.46,.42],q*(A.W(xf-.3)+.02),.03,m)})}];

/* ---------- thrusters in the tail. Each tells where its flames leave: [across, up, size, colour, how far behind the tail] ---------- */
const bell=(A,x,y,z,r,l,m,c)=>{spun(A,[[r*.5,-.06],[r*.62,l*.1],[r*.5,l*.24],[r*.72,l*.5],[r*.92,l*.82],[r,l]],x,y,z,m,'x',24);disc(A,r*.6,x-l*.42,y,z,glow(c));ring(A,r,.009,x-l,y,z,m);ring(A,r*.66,.014,x-l*.12,y,z,chrome())};
const jy=s=>s.jet||.5;
const j=[,
 (A,p,s)=>{const x=s.ends[1],y=jy(s);A.both(q=>bell(A,x,y,q*.36,.085,.26,steel(),'#3aa8ff'));return[[-.36,y,1,0,.2],[.36,y,1,0,.2]]},
 (A,p,s)=>{const x=s.ends[1],y=jy(s);A.both(q=>{bell(A,x,y,q*.24,.078,.28,dark(),'#3aa8ff');bell(A,x+.02,y+.02,q*.46,.078,.24,dark(),'#3aa8ff')});return[[-.46,y+.02,.9,0,.2],[-.24,y,1,0,.22],[.24,y,1,0,.22],[.46,y+.02,.9,0,.2]]},
 (A,p,s)=>{const x=s.ends[1],y=jy(s)+.02;bell(A,x,y,0,.17,.46,steel(),'#ff8a2a');A.both(q=>{bell(A,x,y-.01,q*.42,.07,.24,steel(),'#ff8a2a');for(const a of[.6,-.6])rod(A,[x-.04,y+a*.24,q*.2],[x-.2,y+a*.14,q*.12],.014,red())});return[[0,y,1.7,1,.4],[-.42,y-.01,.8,1,.18],[.42,y-.01,.8,1,.18]]},
 (A,p,s)=>{const x=s.ends[1],y=jy(s)+.01,c='#b06bff',L=glow(c),m=weave();A.both(q=>{for(let i=0;i<4;i++){const g=ring(A,.1-i*.006,.013,x-.04-i*.075,y,q*.34,i%2?gold():m);g.scale.x=1.7}const o=disc(A,.088,x-.05,y,q*.34,L);o.scale.x=1.7;spun(A,[[.1,-.05],[.112,.06],[.104,.28],[.092,.33]],x,y,q*.34,m,'x',28).scale.z=1.7;A.box(x-.15,y+.13,q*.34,.3,.012,.08,L)});return[[-.34,y,1.35,2,.28],[.34,y,1.35,2,.28]]}];

/* ---------- paint. a = body, b = stripes. Empty fields stay as the designer chose them ---------- */
const COATS=[null,{a:'#d3201c',b:'#f6f1e4'},{a:'#1261d6',b:'#f4f6f8'},{a:'#12a150',b:'#f2e24a'},{a:'#ff7a12',b:'#1a1d21'},{a:'#6a2bd9',b:'#39e0ff'},{a:'#15171a',b:'#8d949b',rough:.62,metal:.35,coat:.12},{a:'#f08cb4',b:'#ffffff'},{a:'#d8a02c',b:'#1a1712',rough:.2,metal:.95}];
const LOOK={w,e,a,j};
/* puts the chosen parts on; returns the exhausts if the thruster brings its own */
function fit(A,p,s,kit){let ex=null;for(const k of'weaj'){const f=LOOK[k][kit[k]||0];if(f){const o=f(A,p,s);if(k==='j')ex=o}}return ex}
return{fit,rim:r,COATS,shared,count:{w:5,r:5,e:5,a:5,j:5,c:COATS.length}};
})();
