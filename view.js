/* What you see during a race: light, camera, cars, container trucks, arrival film and effects.
   It reads the state of the game and draws it. It never changes the race itself. */
const View=(()=>{
const TAU=Math.PI*2,HW=World.HW,TOP=62; // TOP = m/s shown as 300 km/h
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,ss=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;

let gl,S,cam,W,sun,sunDir; // renderer, scene, camera, venue, light
let cars=[],me=null,trucks=[],ways=[],cans=null,paint=null;
let smoke,glow,marks,flame=null,flakes=null,rush=null,beamM=null;
let clock=0,shake=0,camX=0,turn=0,width=1,height=1,base=1;

/* ---------- picture quality: lowered step by step when frames take too long ---------- */
const q={ratio:1,shadow:true,lock:false,slow:0,n:0,sum:0};
function pace(ms){
 if(q.lock||ms>250)return;
 q.sum+=ms;if(++q.n<40)return;
 const avg=q.sum/q.n;q.n=q.sum=0;
 if(avg<25){q.slow=0;return}
 if(++q.slow<2)return;q.slow=0;
 if(q.ratio>.62)q.ratio=Math.max(.6,q.ratio*.84);
 else if(q.shadow&&sun){q.shadow=false;sun.castShadow=false}
}

/* ---------- venue, light, fog ---------- */
const toss=o=>{o.removeFromParent();o.geometry.dispose();o.material.map?.dispose();o.material.dispose();o.dispose?.()};
function venue(ti,small){
 if(W&&World.cur===W&&W.ti===ti)return;
 if(S){leave();for(const o of[smoke.o,glow.o,marks.o,rush,flakes])if(o)toss(o);sun.dispose()}
 W=World.build(ti,gl);S=new THREE.Scene();S.add(W.group,W.sky.dome);S.environment=W.sky.env;S.fog=new THREE.FogExp2(W.T.fog[0],W.T.fog[1]);
 const h=W.T.hemi;S.add(new THREE.HemisphereLight(h[0],h[1],h[2]));
 sun=new THREE.DirectionalLight(W.T.sunC,W.T.sunI);sunDir=new THREE.Vector3(...W.T.sun).normalize();
 if(!W.T.night){sun.castShadow=q.shadow;const n=small?1024:2048,c=sun.shadow.camera;sun.shadow.mapSize.set(n,n);c.left=c.bottom=-60;c.right=c.top=60;c.near=1;c.far=420;sun.shadow.bias=-.0004;sun.shadow.normalBias=.04}
 S.add(sun,sun.target);
 cam??=new THREE.PerspectiveCamera(60,1,.35,7000);S.add(cam);
 smoke=new Cloud(260,false);glow=new Cloud(160,true);marks=new Marks(360);S.add(smoke.o,glow.o,marks.o);
 flakes=W.T.id==='snow'?snowfall(small?700:1300):null;if(flakes)S.add(flakes);
 rush=rushLines();cam.add(rush);
}
/* the shadow box follows the view; moving it in whole texels keeps the edges still */
const X=new THREE.Vector3(),Y=new THREE.Vector3(),F=new THREE.Vector3();
function aimSun(){
 cam.getWorldDirection(F);F.y=0;F.normalize().multiplyScalar(36).add(cam.position);F.y-=2;
 if(sun.castShadow){X.set(0,1,0).cross(sunDir).normalize();Y.crossVectors(sunDir,X);const t=120/sun.shadow.mapSize.x,a=F.dot(X),b=F.dot(Y);F.addScaledVector(X,Math.round(a/t)*t-a).addScaledVector(Y,Math.round(b/t)*t-b)}
 sun.target.position.copy(F);sun.position.copy(F).addScaledVector(sunDir,190);
}

/* ---------- particles: soft round points, one draw call for each kind ---------- */
class Cloud{
 constructor(n,add){
  this.n=n;this.next=0;this.p=[];const g=new THREE.BufferGeometry();
  this.pos=new Float32Array(n*3);this.size=new Float32Array(n);this.tint=new Float32Array(n*4);
  g.setAttribute('position',new THREE.BufferAttribute(this.pos,3));g.setAttribute('size',new THREE.BufferAttribute(this.size,1));g.setAttribute('tint',new THREE.BufferAttribute(this.tint,4));
  this.m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending,uniforms:{k:{value:600},most:{value:300}},
   vertexShader:'attribute float size;attribute vec4 tint;varying vec4 c;uniform float k,most;void main(){c=tint;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(size*k/max(.1,-m.z),most);m.z+=min(size*1.3,-m.z*.6);vec4 n=projectionMatrix*m;gl_Position.z=n.z/n.w*gl_Position.w;}', // drawn a little nearer, or the road would cut the points in half
   fragmentShader:'varying vec4 c;void main(){float r=length(gl_PointCoord-.5)*2.,a=smoothstep(1.,0.,r);gl_FragColor=vec4(c.rgb,c.a*a);}'});
  this.o=new THREE.Points(g,this.m);this.o.frustumCulled=false;this.o.renderOrder=5;
 }
 /* at, velocity, seconds, size from-to, colour [r,g,b] 0-1, opacity, gravity */
 put(a,v,life,s0,s1,c,al,gr=0){this.p[this.next]={x:a[0],y:a[1],z:a[2],v,t:0,life,s0,s1,c,al,gr};this.next=(this.next+1)%this.n}
 step(dt){
  for(let i=0;i<this.n;i++){const o=this.p[i];if(!o||o.t>=o.life){this.size[i]=0;continue}
   o.t+=dt;const u=Math.min(1,o.t/o.life),f=Math.exp(-dt*1.6);o.v[1]-=o.gr*dt;if(!o.gr){o.v[0]*=f;o.v[2]*=f}
   o.x+=o.v[0]*dt;o.y+=o.v[1]*dt;o.z+=o.v[2]*dt;this.pos.set([o.x,o.y,o.z],i*3);this.size[i]=lerp(o.s0,o.s1,Math.sqrt(u));this.tint.set([...o.c,o.al*(1-u)*Math.min(1,u*9+.2)],i*4)}
  for(const k of['position','size','tint'])this.o.geometry.attributes[k].needsUpdate=true}
}
/* tyre marks: a ring of short strips on the road */
class Marks{
 constructor(n){this.n=n;this.i=0;this.last={};const g=new THREE.BufferGeometry(),ix=[];this.pos=new Float32Array(n*12);for(let i=0;i<n;i++)ix.push(i*4,i*4+2,i*4+1,i*4+1,i*4+2,i*4+3);
  g.setAttribute('position',new THREE.BufferAttribute(this.pos,3));g.setIndex(ix);
  this.o=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:'#0a0b0c',transparent:true,opacity:.42,depthWrite:false,side:2,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}));this.o.frustumCulled=false;this.o.renderOrder=1}
 /* wheel k is at (d,x metres); on = leaving rubber */
 lay(k,d,x,on,w=.15){const l=this.last[k];if(!on){this.last[k]=null;return}
  const a=World.at(d,x-w,.018),b=World.at(d,x+w,.018);if(l){if(Math.abs(d-l.d)<.55)return;this.pos.set([...l.a,...l.b,...a,...b],this.i*12);this.i=(this.i+1)%this.n;this.o.geometry.attributes.position.needsUpdate=true}
  this.last[k]={a,b,d}}
}
function snowfall(n){
 const p=new Float32Array(n*3),r=new Float32Array(n);for(let i=0;i<n;i++){p.set([Math.random(),Math.random(),Math.random()],i*3);r[i]=Math.random()}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('r',new THREE.BufferAttribute(r,1));
 const o=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{c:{value:new THREE.Vector3()},t:{value:0},k:{value:600}},
  vertexShader:'attribute float r;uniform vec3 c;uniform float t,k;varying float a;void main(){vec3 B=vec3(64.,26.,64.),p=position*B;p.y-=t*(1.5+r*1.4);p.x+=sin(t*.8+r*40.)*.9;p=mod(p-c+B*.5,B)-B*.5+c;vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=clamp((.045+r*.05)*k/max(.5,-m.z),1.2,22.);a=smoothstep(32.,20.,-m.z)*smoothstep(.6,2.5,-m.z);}',
  fragmentShader:'varying float a;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(1.,1.,1.,a*.9*smoothstep(1.,.35,r));}'}));o.frustumCulled=false;o.renderOrder=6;return o}
function rushLines(){ // streaks past the camera while the nitro burns
 const n=44,p=new Float32Array(n*6),g=new THREE.BufferGeometry(),l=[];for(let i=0;i<n;i++){const a=Math.random()*TAU,r=2.3+Math.random()*3;l.push({x:Math.cos(a)*r*1.5,y:Math.sin(a)*r,z:-Math.random()*40,s:.8+Math.random()*.6})}
 g.setAttribute('position',new THREE.BufferAttribute(p,3));const o=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:'#dff4ff',transparent:true,opacity:.34,blending:THREE.AdditiveBlending,depthWrite:false,depthTest:false,fog:false}));o.frustumCulled=false;o.visible=false;o.renderOrder=7;
 o.userData.run=(dt,v)=>{l.forEach((q,i)=>{q.z+=v*dt*q.s;if(q.z>-1.5)q.z=-40;p.set([q.x,q.y,q.z,q.x,q.y,q.z-3.4],i*6)});g.attributes.position.needsUpdate=true};return o}

/* ---------- who is on the track ---------- */
const pic=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'));const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t};
function unit(id){
 const u=Cars.race(id);Object.assign(u,{id,turned:0,steer:0,lean:0,px:null,side:0,dim:1});
 const night=W.T.night;for(const o of[...u.body.children,...u.wheels.map(w=>w.m)])if(o.material.envMapIntensity!==undefined&&o.material!==u.tail)o.material.envMapIntensity=night?1.55:W.T.id==='snow'?.45:.6;
 if(night){ // headlights on the road: two soft cones
  beamM??=new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,fog:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,map:pic(256,128,g=>{const m=g.createImageData(256,128);for(let y=0;y<128;y++)for(let x=0;x<256;x++){const a=x/255,wide=5+a*26,v=[46,82].reduce((s,c)=>{const e=(y-64-(c-64)*(1+a*.5))/wide;return s+Math.exp(-e*e*2.2)},0)*ss(0,.1,a)*Math.pow(1-a,1.5)*.62,i=(y*256+x)*4;m.data[i]=255*v;m.data[i+1]=238*v;m.data[i+2]=200*v;m.data[i+3]=255}g.putImageData(m,0,0)})});
  const b=new THREE.Mesh(new THREE.PlaneGeometry(22,9),beamM);b.rotation.x=-Math.PI/2;b.position.set(12.6,.03,0);b.renderOrder=2;u.g.add(b);u.beam=b}
 S.add(u.g);return u}
function leave(){
 for(const u of[...cars,me])if(u){S.remove(u.g);u.tail.dispose();u.beam?.geometry.dispose()}
 for(const t of trucks){S.remove(t.g);for(const m of t.mats){m.map.dispose();m.dispose()}t.tail.dispose()}
 if(paint){W.group.remove(paint);paint.geometry.dispose()}if(cans){toss(cans.a);toss(cans.b)}
 if(flame){flame.removeFromParent();flame.geometry.dispose()}cars=[];me=null;trucks=[];paint=cans=null;flame=null;smoke&&(smoke.p=[]);glow&&(glow.p=[]);if(marks){marks.pos.fill(0);marks.last={};marks.o.geometry.attributes.position.needsUpdate=true}
}
function fire(u){ // nitro: a row of glowing points behind every exhaust
 const n=18,p=[],z=[],c=[];for(const[e,y]of u.ex)for(let i=0;i<n;i++){const t=i/(n-1);p.push(-.05-1.9*t,y+.02*t,e);z.push(lerp(.34,.1,t)*(1+.35*Math.sin(t*11)*(1-t)));c.push(lerp(.75,.06,ss(0,.4,t)),lerp(.9,.3,ss(0,.8,t)),1,.62*(1-t)**.8+.05)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('size',new THREE.Float32BufferAttribute(z,1));g.setAttribute('tint',new THREE.Float32BufferAttribute(c,4));
 const o=new THREE.Points(g,glow.m);o.position.x=Cars.LIST[u.id].spec.ends[1];o.frustumCulled=false;o.renderOrder=6;o.visible=false;u.body.add(o);flame=o}
function bottles(list){ // nitrogen cans standing on the road
 const a=new THREE.InstancedMesh(new THREE.CylinderGeometry(.27,.27,.86,16),new THREE.MeshStandardMaterial({map:pic(256,128,g=>{g.fillStyle='#1688d8';g.fillRect(0,0,256,128);g.fillStyle='#fff';g.fillRect(0,26,256,62);g.fillStyle='#0f6fb5';g.textAlign='center';g.textBaseline='middle';g.font='900 54px "Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';for(const x of[64,192])g.fillText('氮',x,59)}),emissive:'#0b6fc0',emissiveIntensity:.35,roughness:.25,metalness:.2}),list.length),b=new THREE.InstancedMesh(new THREE.CylinderGeometry(.1,.17,.26,12),new THREE.MeshStandardMaterial({color:'#e9eef2',roughness:.25,metalness:.9}),list.length);
 a.frustumCulled=b.frustumCulled=false;a.castShadow=true;S.add(a,b);return{a,b,list}}

const rest=()=>new Promise(r=>setTimeout(r));
/* builds everything one race needs. s = race state, g = choices of the player */
async function enter(s,g,step=()=>{}){
 const fresh=!(W&&World.cur===W&&W.ti===g.track);venue(g.track,g.small);if(!fresh)leave();step(.25);await rest();
 const ids=[...new Set([...s.cars.map(o=>o.id),g.car])];for(let i=0;i<ids.length;i++){Cars.race(ids[i]);step(.25+.4*(i+1)/ids.length);await rest()}
 cars=s.cars.map(o=>unit(o.id));me=unit(g.car);fire(me);
 const foes=s.cars.filter(o=>o.foe),load=[...foes.map(o=>o.id),g.car];
 for(let i=0;i<load.length;i++){const t=Cars.haul(i<load.length-1?i%2:g.rig,Cars.LIST[load[i]].name,Cars.hue(load[i]),g.small?.6:.9);trucks.push(t);S.add(t.g);step(.65+.25*(i+1)/load.length);await rest()}
 const slots=[...foes.map(o=>({d:o.slot,x:o.sx*HW})),{d:s.slot,x:s.sx*HW}];ways=slots.map((o,i)=>World.way(i,o));
 paint=W.gridPaint(slots,slots.length-1);cans=bottles(s.cans);
 camX=s.x*HW;turn=0;W.gate.visible=false;W.lights(0);
 // draw the busiest views once behind the loading screen, so that nothing stutters later
 parkTrucks();for(const u of[...cars,me])u.g.visible=true;
 look([-60,-4,12],[-120,18,0],70);flame.visible=true;gl.compile(S,cam);draw();flame.visible=false;step(1);await rest();
}

/* ---------- placing things ---------- */
const mean=(d,r)=>{const a=World.at(d+r,0),b=World.at(d-r,0);return Math.atan2(a[1]-b[1],2*r)};
function put(o,d,x,h,yaw,pitch=0,roll=0,road=true){
 const p=World.at(d,x,h),t=World.dir(d);o.position.set(p[0],p[1],p[2]);o.rotation.set(roll+(road?t.b:0),Math.atan2(-t.z,t.x)-yaw,pitch+(road?mean(d,1.4):0))}
/* wheels, brake light, body movement. a = {v, steer, brake, roll, dive, bump} */
function animate(u,dt,a){
 u.turned+=Math.sign(a.v)*Math.min(Math.abs(a.v)*dt/.34,.27);u.steer+=(a.steer-u.steer)*Math.min(1,dt*10);
 for(const w of u.wheels){w.m.rotation.z=-w.q*u.turned;if(w.front)w.st.rotation.y=-u.steer}
 u.tail.emissiveIntensity=a.brake?1.9:W.T.night?.8:.5;u.body.rotation.set(a.roll||0,0,a.dive||0);u.body.position.y=a.bump||0}
function look(a,b,fovH,up=0,least=30){
 cam.position.set(...World.at(...a));cam.up.set(0,1,0);cam.lookAt(...World.at(...b));if(up)cam.rotateZ(up);lens(fovH,least)}
/* horizontal angle of view; the vertical one follows from the shape of the screen */
function lens(h,least=30){const asp=width/height,v=clamp(2*Math.atan(Math.tan(h*Math.PI/360)/asp)*180/Math.PI,least,84);cam.aspect=asp;cam.fov=v;cam.updateProjectionMatrix()}

/* ---------- arrival film: one truck, one car ---------- */
const FILM={park:4.4,doors:8.8,out:11.6,mine:16.6,end:19.4,door:i=>i<7?9.1+i*.3:16.9,go:i=>11.1+i*.42};
const phase=t=>t<FILM.doors?0:t<FILM.out?1:t<FILM.mine?2:3;
function truckBay(t,i,away){const b=World.bay(i),k=away-t.off; // metres still to go to its place
 put(t.g,b.d+b.nd*k,b.x+b.nx*k,0,Math.atan2(b.nx,b.nd),0,0,false)}
function roll(t,s){for(const w of t.wheels)w.m.rotation.z=-w.q*s/w.R}
const parkTrucks=()=>trucks.forEach((t,i)=>{truckBay(t,i,0);t.ramp(1);t.tail.emissiveIntensity=.5});
const drop=u=>{u=clamp(u,0,1);return u<.8?(u/.8)**2:1-.05*Math.sin((u-.8)/.2*Math.PI)}; // falls, lands, one small bounce
function film(t){
 trucks.forEach((k,i)=>{
  if(t<FILM.park){const d=-318-17.5*i+15.5*t;put(k.g,d,3.3,0,0);roll(k,d);k.tail.emissiveIntensity=.5}
  else{const a=FILM.park+.1*i,u=clamp((t-a)/3.1,0,1),o=15*(1-u*u*(3-2*u));truckBay(k,i,o);roll(k,o);k.tail.emissiveIntensity=u<1?1.8:.4}
  k.ramp(t<FILM.door(i)?0:drop((t-FILM.door(i))/1.25))});
 if(t<FILM.park){const u=t/FILM.park;look([-250+u*6,-5.3,1.25+u*.9],[-318+15.5*t-9,2.6,2.1],58-u*6)}
 else if(t<FILM.doors){const u=ss(0,1,(t-FILM.park)/(FILM.doors-FILM.park));const d=-88-u*21;look([d,-3.4,2.3+u*.5],[d-6,16,2.1],72)}
 else if(t<FILM.out){const u=(t-FILM.doors)/(FILM.out-FILM.doors),d=-65-u*44;look([d,5.2,1.9-u*.25],[d-10,12.6,1.7],70)}
 else if(t<FILM.mine){const u=(t-FILM.out)/(FILM.mine-FILM.out);look([-69+u*6,-5.7,1+u*.5],[lerp(-95,-86,ss(.1,1,u)),lerp(10.5,5,ss(.1,1,u)),1],66)}
 else inside(0,0)}
/* the camera leaves the container right behind the car, along the same line */
function inside(s,off){
 const w=ways.at(-1),back=lerp(4.9,6.3,ss(0,12,s))*(height>width?lerp(1,1.3,ss(6,16,s)):1),a=w.at(s-back),b=w.at(s+lerp(7,11,ss(0,12,s))),o=off*ss(6,14,s);
 look([a.d,a.x+o,a.h+lerp(1.78,height>width?2.9:2.15,ss(4,16,s))],[b.d,b.x+o,b.h*.6+.95],lerp(82,viewH(0),ss(0,18,s)),0,height<520?54:30)}

/* ---------- camera while driving ---------- */
const viewH=p=>height>width?clamp(50+p*6,46,60):78+p*9;
function chase(dt,s,st){
 const p=s.v/TOP,tall=height>width,x=s.x*HW,back=(tall?8.2:6.3)+p*.5+(s.on?.5:0),up=tall?2.9:2.15;
 camX+=(x*.9-camX)*(1-Math.exp(-dt*6.5));turn+=(s.st*.02+s.dr*.035-turn)*Math.min(1,dt*5);
 const j=calm?0:shake*.16+(p>1.02?(p-1)*.06:0),r=()=>(Math.random()-.5)*j;
 cam.position.set(...World.at(s.d-back,camX+r(),up+r()));const b=World.at(s.d+11,lerp(camX,x,.55)+r(),.95+r());cam.up.set(0,1,0);cam.lookAt(...b);
 cam.rotateZ(-turn-World.dir(s.d).b*.6);lens(viewH(Math.max(0,p-.25))+(s.on?4:0),height<520?54:30)}
function orbit(s){ // after the finish: slowly around the car
 const a=clock*.22+2.5,p=World.at(s.d,s.x*HW),t=World.dir(s.d),r=7.6,x=Math.cos(a)*r,z=Math.sin(a)*r;
 cam.position.set(p[0]+t.x*x-t.z*z,p[1]+1.9,p[2]+t.z*x+t.x*z);cam.up.set(0,1,0);cam.lookAt(p[0],p[1]+.7,p[2]);if(width>900)cam.rotateY(-.34);lens(70)}

/* ---------- one frame ---------- */
const snowC=[.95,.97,1],dustC={coast:[.74,.66,.5],snow:snowC,city:[.45,.5,.58],gp:[.62,.56,.42]};
const lift=x=>W.T.id==='city'?ss(HW-.3,HW+.5,Math.abs(x)+.8)*.15:0;
/* mode of the game, race state, keys held down */
function frame(dt,raw,mode,s,keys){
 clock+=dt;pace(raw*1000);const list=s.cars,n=list.length,shown=mode==='race'||mode==='count'||mode==='done';
 W.tick(clock);W.gate.visible=shown;
 const near=(d)=>{const L=World.path(W.ti).L;let z=(d-s.d)%L;if(z>L/2)z-=L;if(z<-L/2)z+=L;return z};
 if(mode==='film'||mode==='form'){ // everybody follows the line out of the container
  if(cans)cans.a.visible=cans.b.visible=false;
  list.forEach((o,i)=>{const u=cars[i];if(!o.foe){u.g.visible=false;return}
   const w=ways[i],a=w.at(o.s);u.g.visible=mode!=='film'||s.ft>FILM.doors-.2;put(u.g,a.d,a.x,a.h,a.yaw,a.pitch,0);if(u.beam)u.beam.visible=a.h<.02;const b=w.at(Math.min(w.len,o.s+3));animate(u,dt,{v:o.v,steer:clamp((b.yaw-a.yaw)*.9,-.5,.5),brake:o.v<.3||w.len-o.s<14})});
  const w=ways.at(-1),a=w.at(s.s),b=w.at(Math.min(w.len,s.s+3)),k=mode==='form'?s.off:0;
  me.g.visible=mode!=='film'||s.ft>FILM.doors-.2;put(me.g,a.d,a.x+k,a.h,a.yaw+(mode==='form'?s.st*.06*Math.min(1,s.v/6):0),a.pitch);if(me.beam)me.beam.visible=a.h<.02;animate(me,dt,{v:s.v,steer:clamp((b.yaw-a.yaw)*.9+(s.st||0)*.22,-.5,.5),brake:mode==='film'||keys.d||s.v<.2});
  flame.visible=false;if(mode==='film')film(s.ft);else{parkTrucks();inside(s.s,s.off);camX=(a.x+k)*.9;turn=0}
 }else{
  if(cans)cans.a.visible=cans.b.visible=true;
  for(let i=0;i<n;i++){const o=list[i],u=cars[i],z=near(o.d);u.g.visible=z>-60&&z<420;if(!u.g.visible){u.px=null;continue}
   const close=z<130;u.shadow.visible=z<170;for(const w of u.wheels)w.st.visible=close;if(u.beam)u.beam.visible=z<200;
   const x=o.x*HW,vx=u.px===null||dt<=0?0:(x-u.px)/dt;u.px=x;u.side+=(clamp(vx,-9,9)-u.side)*Math.min(1,dt*6);
   const k=World.dir(o.d+6),t=World.dir(o.d),bend=Math.asin(clamp(t.x*k.z-t.z*k.x,-1,1));
   put(u.g,o.d,x,lift(x),Math.atan2(u.side,Math.max(9,o.v))*.9);animate(u,dt,{v:o.v,steer:clamp(bend*.8+u.side*.03,-.4,.4),brake:mode==='count'||o.braking,roll:-bend*.12*Math.min(1,o.v/40)})}
  // the player's car
  me.g.visible=true;
  const x=s.x*HW,p=s.v/TOP,off=Math.abs(s.x)>1.04,vx=me.px===null||dt<=0?0:(x-me.px)/dt,brake=mode==='count'||(mode==='race'&&keys.d),k=World.dir(s.d+6),t=World.dir(s.d),bend=Math.asin(clamp(t.x*k.z-t.z*k.x,-1,1));
  me.px=x;me.side+=(clamp(vx,-12,12)-me.side)*Math.min(1,dt*7);const yaw=Math.atan2(me.side,Math.max(12,s.v))*.7+s.dr*.42+s.st*.03;
  put(me.g,s.d,x,lift(x),yaw);animate(me,dt,{v:s.v,steer:clamp(s.st*.3+bend*.5-s.dr*.5,-.5,.5),brake,roll:-(s.st*.022+s.dr*.03+bend*.1)*Math.min(1,p*1.5),dive:brake&&s.v>3?-.012:0,bump:calm?0:(off?Math.sin(clock*61)*.022+Math.sin(clock*37)*.018:Math.sin(clock*53)*.003)*Math.min(1,p*2)});
  effects(dt,s,mode,x,yaw,off,p);
  if(mode==='done'&&s.fin)orbit(s);else chase(dt,s);
  for(let i=0;i<n;i++){const u=cars[i];if(!u.g.visible)continue;F.copy(cam.position);u.g.updateMatrixWorld();u.g.worldToLocal(F);if(Math.abs(F.x)<list[i].len/2+.35&&Math.abs(F.z)<1.35&&F.y<(list[i].id==='truck'?3.6:1.75))u.g.visible=false} // never look out of another car
 }
 // nitrogen cans turn and hover
 if(cans){const m=new THREE.Matrix4(),e=new THREE.Euler(),Q=new THREE.Quaternion(),v=new THREE.Vector3(),one=new THREE.Vector3(1,1,1),no=new THREE.Vector3(.001,.001,.001);cans.list.forEach((c,i)=>{const h=.72+Math.sin(clock*2.6+i)*.1,a=World.at(c.d,c.x*HW,h);e.set(.35,clock*2+i,0);Q.setFromEuler(e);v.set(0,.52,0).applyQuaternion(Q);const k=c.t>0?no:one;cans.a.setMatrixAt(i,m.compose(new THREE.Vector3(...a),Q,k));cans.b.setMatrixAt(i,m.compose(v.add(new THREE.Vector3(...a)),Q,k))});cans.a.instanceMatrix.needsUpdate=cans.b.instanceMatrix.needsUpdate=true}
 if(mode==='count')W.lights(clamp(Math.floor((3.6-s.cnt)/.72)+1,0,5));else W.lights(0,mode==='race'&&s.t<4);
 rush.visible=!calm&&mode==='race'&&!!s.on;if(rush.visible)rush.userData.run(dt,s.v*1.3);
 smoke.step(dt);glow.step(dt);shake=Math.max(0,shake-dt*2.4);draw()}
function effects(dt,s,mode,x,yaw,off,p){
 const T=W.T,dr=Math.abs(s.dr),slide=dr>.35&&s.v>12,c=Math.cos(yaw),n=Math.sin(yaw),side=me.wheels[0].st.position.z,rear=-1.32,snow=T.id==='snow',burn=s.launch>0;
 for(const k of[-1,1]){const w=Math.abs(side)*k,d=s.d+rear*c-w*n,wx=x+rear*n+w*c;marks.lay(k,d,wx,(slide||burn)&&!off&&dt>0);
  if(dt>0&&!calm||dt>0&&slide){const t=World.dir(s.d),v=[t.x*s.v*.45,0,t.z*s.v*.45];
   if((slide||burn)&&!off&&Math.random()<dt*52){const q=snow?snowC:T.night?[.5,.54,.62]:[.9,.91,.93];smoke.put(World.at(d,wx,.18),[v[0]+(Math.random()-.5)*2,.5+Math.random()*.8,v[2]+(Math.random()-.5)*2],.75+Math.random()*.5,.5,2.6+Math.random(),q,.34)}
   if(off&&p>.12&&Math.random()<dt*46)smoke.put(World.at(d,wx,.15),[v[0]+(Math.random()-.5)*3,1+Math.random()*1.4,v[2]+(Math.random()-.5)*3],.6+Math.random()*.5,.4,2.4,dustC[T.id],.5);
   if(snow&&!off&&p>.5&&Math.random()<dt*22*p)smoke.put(World.at(d-.6,wx,.12),[v[0],.5,v[2]],.5,.3,1.7,snowC,.16)}}
 // flames
 flame.visible=!!s.on;if(s.on)flame.scale.x=.75+Math.random()*.6;
 if(s.on&&dt>0){const e=me.ex[0],l=Cars.LIST[me.id].spec.ends[1]-.5,a=World.at(s.d+l,x,e[1]);glow.put(a,[0,0,0],.05,2.1,1.6,[.2,.5,1],.2)}
}
/* scraping along the barrier (side = -1 or 1), or bumping into a car (side = 0) */
function spark(s,side,hard=.5){if(!me||!W)return;const t=World.dir(s.d);for(let i=0;i<7;i++){const a=World.at(s.d+(side?1.6-Math.random()*3.4:2.3),s.x*HW+(side||(Math.random()-.5)*1.4)*1,.3+Math.random()*.45);glow.put(a,[t.x*s.v*(.5+Math.random()*.4)+(Math.random()-.5)*6,1+Math.random()*3.4,t.z*s.v*(.5+Math.random()*.4)+(Math.random()-.5)*6],.3+Math.random()*.3,.11,.03,[1,.72,.3],1,11)}shake=Math.max(shake,hard)}

function draw(){
 const r=base*q.ratio;gl.setPixelRatio(r);if(gl.domElement.width!==Math.floor(width*r)||gl.domElement.height!==Math.floor(height*r))gl.setSize(width,height,false);
 const k=height*r/(2*Math.tan(cam.fov*Math.PI/360));for(const c of[smoke,glow]){c.m.uniforms.k.value=k;c.m.uniforms.most.value=height*r*.42}
 cam.updateMatrixWorld();W.sky.dome.position.copy(cam.position);if(flakes){const u=flakes.material.uniforms;u.c.value.copy(cam.position);u.t.value=clock;u.k.value=k}
 aimSun();gl.render(S,cam)}

return{init(){gl=Cars.gl;if(!gl)return false;gl.shadowMap.enabled=true;gl.shadowMap.type=THREE.PCFSoftShadowMap;return true},
 size(w,h,r){width=w;height=h;base=r},enter,frame,spark,FILM,phase,quality:q,
 get info(){return{...gl.info.render,ratio:q.ratio}},get scene(){return S},get camera(){return cam}};
})();
