/* What you see during a race: light, camera, cars, container trucks, arrival film, pit crews and effects.
   It reads the state of the game and draws it. It never changes the race itself. */
const View=(()=>{
const TAU=Math.PI*2,HW=World.HW,PIT=World.PIT,TOP=62; // TOP = m/s shown as 300 km/h
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,ss=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;

let gl,S,cam,W,sun,sunDir,sky; // renderer, scene, camera, venue, light of the sun, its direction, light of the sky
let dark=0,rain=null,gleam=null,mist=[1,1,1],gloss=[]; // how dark it is (0 to 1), falling rain, shine of the tail lamps on a wet road, colour of spray, materials of the cars
let hour=null,head=null,flood=null,beam=null; // only in the 24 hours: light of this moment, lamp of the player's car, floodlight, patch of light on the road
let cars=[],me=null,trucks=[],ways=[],paint=null;
let smoke,glow,marks,rush=null,beamM=null,crew=null;
let roof=false; // the camera is inside the container: no rain there
let clock=0,shake=0,camX=0,turn=0,width=1,height=1,base=1,pv=0;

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
const toss=o=>{o.removeFromParent();o.geometry.dispose();o.material.map?.dispose();o.userData.own?.dispose();o.material.dispose();o.dispose?.()};
const same=(ti,long)=>W&&World.cur===W&&W.ti===ti&&!W.hours===!long;
async function venue(ti,small,step,long){
 if(same(ti,long))return;
 if(S){leave();for(const o of[smoke.o,glow.o,marks.o,rush,beam,rain])if(o)toss(o);sun.dispose();head?.dispose();flood?.dispose()}
 W=await World.build(ti,gl,{small,step,long});dark=W.T.night?1:0;hour=head=flood=beam=rain=null;beamM?.color.setScalar(1);S=new THREE.Scene();S.add(W.group,W.sky.dome);S.environment=W.sky.env;S.fog=new THREE.FogExp2(W.T.fog[0],W.T.fog[1]);
 const h=W.T.hemi;sky=new THREE.HemisphereLight(h[0],h[1],h[2]);S.add(sky);
 sun=new THREE.DirectionalLight(W.T.sunC,W.T.sunI);sunDir=new THREE.Vector3(...W.T.sun).normalize();
 if(!W.T.night){sun.castShadow=q.shadow;const n=small?1024:2048,c=sun.shadow.camera;sun.shadow.mapSize.set(n,n);c.left=c.bottom=-60;c.right=c.top=60;c.near=1;c.far=420;sun.shadow.bias=-.0004;sun.shadow.normalBias=.04}
 S.add(sun,sun.target);
 cam??=new THREE.PerspectiveCamera(60,1,.35,7000);S.add(cam);
 smoke=new Cloud(520,false);glow=new Cloud(160,true);marks=new Marks(360);S.add(smoke.o,glow.o,marks.o);
 rush=rushLines();cam.add(rush);
 rain=rainfall(small?900:1700);S.add(rain);
 if(W.hours){head=new THREE.SpotLight('#fff6e6',0,210,.52,1,1);flood=new THREE.PointLight('#e9efff',0,300,1.1);beam=patch();S.add(head,head.target,flood,beam)}
}
/* everything takes the light of this moment: in the 24 hours that of the hour h, everywhere else that of the weather. The lamps of the cars come on as it gets dark */
function shineAs(h,s={}){
 const l=W.hours?hour=W.hours(h,s):W.weather(s);if(!l)return;{const c=l.haze,q=l.far;X.set(c.r+q.r,c.g+q.g,c.b+q.b).multiplyScalar(.5);mist=[X.x,X.y,X.z].map(v=>Math.min(1,1.12*Math.pow(Math.max(v,0),.4545)+.05+.1*dark))}dark=l.lamps;if(l.dir)sunDir.copy(l.dir);else S.fog.color.copy(l.haze);sun.color.copy(l.col);sun.intensity=l.int;sky.color.copy(l.sky);sky.groundColor.copy(l.ground);sky.intensity=l.hint;S.fog.density=l.dens;
 if(Math.abs(l.car-(gloss.by??-9))>.006){gloss.by=l.car;for(const m of gloss)m.envMapIntensity=l.car}
 const wet=s.wet||0;if(beamM)beamM.color.setScalar(dark*(1-.45*wet));if(beam){beam.visible=dark>.01;beam.material.uniforms.w.value=wet}if(gleam)gleam.uniforms.k.value=wet*(.34+.66*dark);
 rain.visible=(s.rain||0)>.01;rain.material.uniforms.k.value=s.rain||0;rain.material.uniforms.c.value.set(...mist.map(v=>Math.min(1,v*1.22+.1)));rain.material.uniforms.dark.value=dark;
}
/* rain: drops in a box that travels with the camera. Each is drawn as long as the way it goes past the camera in a moment, so at full speed the drops become streaks. In the light of the headlamps they shine */
const BOX=[30,16,30];
function rainfall(n){
 const g=new THREE.BufferGeometry(),p=[],e=[],ix=[];for(let i=0;i<n;i++){const a=[Math.random(),Math.random(),Math.random()];for(const[x,y]of[[0,-1],[0,1],[1,-1],[1,1]]){p.push(...a);e.push(x,y)}const k=i*4;ix.push(k,k+1,k+2,k+1,k+3,k+2)}
 g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('e',new THREE.Float32BufferAttribute(e,2));g.setIndex(ix);const v=()=>({value:new THREE.Vector3()});
 const o=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:2,uniforms:{at:v(),run:v(),go:v(),car:v(),nose:v(),c:v(),k:{value:0},dark:{value:0}},
  vertexShader:`attribute vec2 e;uniform vec3 at,run,go,car,nose;uniform float k,dark;varying float a,s,l;void main(){vec3 B=vec3(${BOX.map(v=>v.toFixed(1))}),q=mod(position*B+run-at,B)-B*.5,d=go*.028;float far=length(q),len=length(d);
   vec4 m=viewMatrix*vec4(at+q,1.),n=viewMatrix*vec4(at+q-d,1.);vec3 side=normalize(cross(n.xyz-m.xyz,m.xyz)+vec3(1e-5));m=mix(m,n,e.x);m.xyz+=side*e.y*max(.008,far*.0013);s=e.y;
   vec3 r=at+q-car;float f=dot(r,nose),w=length(r-nose*f);l=dark*smoothstep(1.+f*.3,.3+f*.06,w)*smoothstep(-.5,3.,f)*smoothstep(40.,6.,f);
   a=step(fract(position.x*71.3),.25+.75*k)*smoothstep(.5,2.2,far)*smoothstep(15.,8.,far)*clamp(.8/len,.5,1.)*(1.-.7*e.x);gl_Position=projectionMatrix*m;}`,
  fragmentShader:'uniform vec3 c;varying float a,s,l;void main(){gl_FragColor=vec4(mix(c,vec3(1.,.97,.88),min(1.,l*1.4)),a*(1.-s*s)*(.72+l*1.1));}'}));
 o.frustumCulled=false;o.visible=false;o.renderOrder=6;o.userData={at:null,run:new THREE.Vector3()};return o}
function fall(dt,d,x,yaw){ // where the drops are now, and how they pass the camera
 if(!rain?.visible)return;const u=rain.material.uniforms,q=rain.userData,f=q.run,t=World.dir(d),c=Math.cos(yaw),n=Math.sin(yaw),a=World.at(d,x,.7);if(q.at&&dt>0){F.copy(cam.position).sub(q.at).divideScalar(dt);if(F.length()<260)u.go.value.lerp(F.set(2.2-F.x,-9.5-F.y,1.2-F.z),Math.min(1,dt*9))}
 q.at=(q.at||new THREE.Vector3()).copy(cam.position);f.x=(f.x+2.2*dt)%BOX[0];f.y=(f.y-9.5*dt)%BOX[1];f.z=(f.z+1.2*dt)%BOX[2];u.at.value.copy(cam.position);u.run.value.copy(f);
 u.nose.value.set(t.x*c-t.z*n,0,t.z*c+t.x*n);u.car.value.set(...a)}
/* water thrown up behind a car */
function spray(s,d,x,v,dt,rate){
 if(s.wet<.12||v<11||dt<=0)return;let n=dt*rate*s.wet*Math.min(1,v/42);n=Math.floor(n)+(Math.random()<n%1?1:0);const t=World.dir(d);
 while(n-->0){const k=Math.random()<.5?-1:1,f=v*(.3+Math.random()*.3),o=(Math.random()-.5)*3+k*1.2;smoke.put(World.at(d-2-Math.random()*1.6,x+k*(.55+Math.random()*.4),.2+Math.random()*.25),[t.x*f-t.z*o,1.3+Math.random()*2.2,t.z*f+t.x*o],.42+Math.random()*.4,.6,2.6+Math.random()*1.8,mist,.25*Math.min(1,.3+s.wet))}}
/* the floodlight stands where the next lit stretch of the circuit is. Between two of them it is out, so nobody sees it move */
function floodlight(d){
 if(!hour)return;const L=World.path(W.ti).L;let q=null,g=1e9;for(const z of W.zones){let a=Math.abs(((z.d-d)%L+L)%L);a=Math.min(a,L-a)-z.r;if(a<g){g=a;q=z}}
 const k=ss(190,10,g);flood.position.set(...q.p);flood.intensity=dark*52*k;head.intensity=dark*(95-45*k);beam.material.uniforms.k.value=dark*(1-.5*k)}
/* the player's headlights on the road: a strip that lies on it and reaches straight ahead of the car. It carries the picture of the road itself, so what it shows is asphalt and white lines, and grass beside them */
const REACH=i=>2+118*(i/22)**1.7,SIDE=12;
function patch(){
 const g=new THREE.BufferGeometry(),u=[],ix=[],n=23,m=5;for(let i=0;i<n;i++)for(let j=0;j<m;j++){u.push(i/(n-1),j/(m-1));if(i<n-1&&j<m-1){const a=i*m+j;ix.push(a,a+1,a+m,a+1,a+m+1,a+m)}}
 g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*m*3),3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setAttribute('road',new THREE.BufferAttribute(new Float32Array(n*m*2),2));g.setIndex(ix);
 const t=pic(256,256,c=>{const q=c.createImageData(256,256);for(let y=0;y<256;y++)for(let x=0;x<256;x++){const d=REACH(x/255*22),e=(y/255-.5)*2*SIDE;let v=0;for(const s of[-.72,.72]){const w=.5+d*.125,a=(e-s-s*d*.025)/w;v+=Math.exp(-a*a*1.4)}const far=1/(1+(d/62)**2),end=ss(2,10,d)*ss(119,76,d),k=Math.min(1,(v*.5*far+.13*Math.exp(-((e/(3+d*.26))**2))*far*ss(6,36,d))*end),i=(y*256+x)*4;q.data[i]=q.data[i+1]=q.data[i+2]=255*k;q.data[i+3]=255}c.putImageData(q,0,0)});t.colorSpace=THREE.NoColorSpace;
 const o=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:2,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,uniforms:{t:{value:t},r:{value:World.mats.road.map},k:{value:0},w:{value:0}},
  vertexShader:'attribute vec2 road;varying vec2 a,b;void main(){a=uv;b=road;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 a,b;uniform sampler2D t,r;uniform float k,w;void main(){float v=texture2D(t,a).r*k*(1.-.42*w);vec3 c=texture2D(r,vec2(b.x/14.+.5,b.y)).rgb*1.5;c=mix(c,vec3(.10,.15,.045)*(.5+c.g*3.),smoothstep(6.93,7.07,abs(b.x)));gl_FragColor=vec4(pow(c*v*vec3(1.,.95,.84)*2.1,vec3(.4545)),1.);}'}));
 o.userData.own=t;o.frustumCulled=false;o.renderOrder=2;return o}
const inYard=d=>{const L=World.path(W.ti).L,s=((d%L)+L)%L;return s>L-200||s<166}; // beside the pits there is asphalt instead of grass
function headlights(d,x,yaw){
 if(!hour||dark<.01)return;const L=World.path(W.ti).L,rep=L/Math.round(L/16),t=World.dir(d),c=Math.cos(yaw),n=Math.sin(yaw),fx=t.x*c-t.z*n,fz=t.z*c+t.x*n,o=World.at(d,x),p=beam.geometry.attributes.position,l=beam.geometry.attributes.road,a=p.array,b=l.array;let k=0,m=0,far;
 for(let i=0;i<23;i++){const u=REACH(i),X=o[0]+fx*u,Z=o[2]+fz*u;let e=d+u,q,r;for(let j=0;j<2;j++){q=World.at(e,0);r=World.dir(e);e+=(X-q[0])*r.x+(Z-q[2])*r.z}q=World.at(e,0);r=World.dir(e);const off=(X-q[0])*-r.z+(Z-q[2])*r.x,co=fx*r.x+fz*r.z,si=fz*r.x-fx*r.z; // the point of the road beside this one, and how the strip lies across it there
  for(let j=0;j<5;j++){const w=(j/4-.5)*2*SIDE,y=off+w*co,z=e-w*si;a[k++]=X-fz*w;a[k++]=World.at(z,clamp(y,-9,9))[1]+.05;a[k++]=Z+fx*w;b[m++]=y<-5.5&&inYard(z)?-5.5:y;b[m++]=(z%(rep*64))/rep}if(i===15)far=q[1]}
 p.needsUpdate=l.needsUpdate=true;head.position.set(o[0]-fx*1.5,o[1]+2.2,o[2]-fz*1.5);head.target.position.set(o[0]+fx*60,far+.8,o[2]+fz*60)}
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
function rushLines(){ // streaks past the camera while the nitro burns
 const n=44,p=new Float32Array(n*6),g=new THREE.BufferGeometry(),l=[];for(let i=0;i<n;i++){const a=Math.random()*TAU,r=2.3+Math.random()*3;l.push({x:Math.cos(a)*r*1.5,y:Math.sin(a)*r,z:-Math.random()*40,s:.8+Math.random()*.6})}
 g.setAttribute('position',new THREE.BufferAttribute(p,3));const o=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:'#dff4ff',transparent:true,opacity:.34,blending:THREE.AdditiveBlending,depthWrite:false,depthTest:false,fog:false}));o.frustumCulled=false;o.visible=false;o.renderOrder=7;
 o.userData.run=(dt,v)=>{l.forEach((q,i)=>{q.z+=v*dt*q.s;if(q.z>-1.5)q.z=-40;p.set([q.x,q.y,q.z,q.x,q.y,q.z-3.4],i*6)});g.attributes.position.needsUpdate=true};return o}

/* ---------- who is on the track ---------- */
const pic=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'));const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t};
function unit(look){ // look = a car with its parts
 const u=Cars.race(look);Object.assign(u,{turned:0,steer:0,lean:0,px:null,side:0,dim:1});
 const night=W.T.night||W.hours;for(const o of[...u.body.children,...u.wheels.map(w=>w.m)])if(o.material.envMapIntensity!==undefined&&o.material!==u.tail){o.material.envMapIntensity=W.T.night?1.55:.4;if(!gloss.includes(o.material))gloss.push(o.material)}
 if(night){ // headlights on the road: two soft cones
  beamM??=new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,fog:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,map:pic(256,128,g=>{const m=g.createImageData(256,128);for(let y=0;y<128;y++)for(let x=0;x<256;x++){const a=x/255,wide=5+a*26,v=[46,82].reduce((s,c)=>{const e=(y-64-(c-64)*(1+a*.5))/wide;return s+Math.exp(-e*e*2.2)},0)*ss(0,.1,a)*Math.pow(1-a,1.5)*.62,i=(y*256+x)*4;m.data[i]=255*v;m.data[i+1]=238*v;m.data[i+2]=200*v;m.data[i+3]=255}g.putImageData(m,0,0)})});
  const b=new THREE.Mesh(new THREE.PlaneGeometry(22,9),beamM);b.rotation.x=-Math.PI/2;b.position.set(12.6,.03,0);b.renderOrder=2;u.g.add(b);u.beam=b}
 { // on a wet road the tail lamps shine back
  gleam??=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,uniforms:{k:{value:0}},vertexShader:'varying vec2 a;void main(){a=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec2 a;uniform float k;void main(){float y=(a.y-.5)*2.,l=exp(-pow((abs(y)-.56)*4.2,2.))+.35*exp(-y*y*3.),x=1.-a.x,v=l*smoothstep(0.,.1,x)*pow(1.-x,1.7)*(.8+.2*sin(x*46.+y*9.));gl_FragColor=vec4(vec3(1.,.10,.05)*v*k*.85,1.);}'});
  const e=Cars.LIST[u.id].spec.ends[1],g=new THREE.PlaneGeometry(1,2.2),b=new THREE.Mesh(g,gleam);g.translate(-.5,0,0);b.rotation.x=-Math.PI/2;b.position.set(e+.25,.035,0);b.scale.x=6;b.renderOrder=2;b.visible=false;u.g.add(b);u.wash=b}
 S.add(u.g);return u}
function leave(){
 for(const u of[...cars,me])if(u){S.remove(u.g);u.tail.dispose();u.glow?.material.dispose();u.beam?.geometry.dispose();u.wash?.geometry.dispose();u.flame?.geometry.dispose()}
 for(const t of trucks){S.remove(t.g);for(const m of t.mats){m.map.dispose();m.dispose()}t.tail.dispose()}
 if(paint){W.group.remove(paint);paint.geometry.dispose()}crew?.free();crew=null;
 cars=[];me=null;trucks=[];paint=null;gloss=[];smoke&&(smoke.p=[]);glow&&(glow.p=[]);if(marks){marks.pos.fill(0);marks.last={};marks.o.geometry.attributes.position.needsUpdate=true}
}
const HEAT=[[[.75,.9,1],[.06,.3,1]],[[1,.86,.5],[1,.26,.04]],[[.95,.8,1],[.5,.12,1]]]; // from the nozzle to the tip: blue, rocket, ion
function fire(u){ // nitro: a row of glowing points behind every exhaust
 const n=18,p=[],z=[],c=[];for(const[e,y,big=1,hot=0,out=0]of u.ex)for(let i=0;i<n;i++){const t=i/(n-1),[a,b]=HEAT[hot];p.push(-.05-out-(1.3+.6*big)*t,y+.02*t,e);z.push(lerp(.34,.1,t)*(.55+.45*big)*(1+.35*Math.sin(t*11)*(1-t)));c.push(...a.map((v,k)=>lerp(v,b[k],ss(0,k===1?.8:.4,t))),.62*(1-t)**.8+.05)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('size',new THREE.Float32BufferAttribute(z,1));g.setAttribute('tint',new THREE.Float32BufferAttribute(c,4));
 const o=new THREE.Points(g,glow.m);o.position.x=Cars.LIST[u.id].spec.ends[1];o.frustumCulled=false;o.renderOrder=6;o.visible=false;u.body.add(o);u.flame=o}

const rest=()=>new Promise(r=>setTimeout(r));
/* builds everything one race needs. s = race state, g = choices of the player */
async function enter(s,g,step=()=>{}){
 const long=s.hour!==undefined,fresh=!same(g.track,long);await venue(g.track,g.small,v=>step(v*.5),long);if(!fresh)leave();step(.5);await rest();
 const ids=[...new Set([...s.cars.map(o=>o.look),g.look])];for(let i=0;i<ids.length;i++){Cars.race(ids[i]);step(.5+.22*(i+1)/ids.length);await rest()}
 cars=s.cars.map(o=>unit(o.look));me=unit(g.look);s.cars.forEach((o,i)=>{if(o.net)fire(cars[i])});fire(me);
 const foes=s.cars,load=[...foes.map(o=>o.look),g.look];
 for(let i=0;i<load.length;i++){const t=Cars.haul(i<load.length-1?foes[i].rig??i%2:g.rig,Cars.LIST[Cars.read(load[i]).id].name,Cars.hue(load[i]),g.small?.6:.9);trucks.push(t);S.add(t.g);step(.72+.2*(i+1)/load.length);await rest()}
 const slots=[...foes.map(o=>({d:o.slot,x:o.sx*HW})),{d:s.slot,x:s.sx*HW}];ways=slots.map((o,i)=>World.way(i,o));ways.by=0;while(ways.by<ways[0].len&&ways[0].at(ways.by).d<-79)ways.by+=.5; // as far as this the camera follows the first car
 paint=W.gridPaint(slots,slots.length-1);crew=s.pits?pitCrew():null;const boards=[];for(const o of[...foes,s])boards[o.box]=[o.board||Cars.LIST[Cars.read(o.look).id].name,Cars.hue(o.look)];W.teams(boards);
 camX=s.x*HW;turn=pv=0;W.gate.visible=false;W.lights(0);
 // draw the busiest views once behind the loading screen, so that nothing stutters later
 parkTrucks(1);for(const u of[...cars,me])u.g.visible=true;
 look([-60,4,12],[-120,-18,0],70);me.flame.visible=true;gloss.by=-9;if(W.hours||s.wx?.length){shineAs(23.5,{dim:.4,wet:1,rain:1});headlights(s.d,s.x*HW,0);floodlight(0);gl.compile(S,cam);draw();await rest()}shineAs(s.hour,s);gl.compile(S,cam);draw();me.flame.visible=false;step(1);await rest();
}

/* ---------- placing things ---------- */
const mean=(d,r)=>{const a=World.at(d+r,0),b=World.at(d-r,0);return Math.atan2(a[1]-b[1],2*r)};
function put(o,d,x,h,yaw,pitch=0,roll=0,road=true){
 const p=World.at(d,x,h),t=World.dir(d);o.position.set(p[0],p[1],p[2]);o.rotation.set(roll+(road?t.b:0),Math.atan2(-t.z,t.x)-yaw,pitch+(road?mean(d,1.4):0))}
/* wheels, brake light with its glow, body movement. a = {v, steer, brake, roll, dive, bump} */
function animate(u,dt,a){
 u.turned+=Math.sign(a.v)*Math.min(Math.abs(a.v)*dt/.34,.27);u.steer+=(a.steer-u.steer)*Math.min(1,dt*10);
 for(const w of u.wheels){w.m.rotation.z=-w.q*u.turned;if(w.front)w.st.rotation.y=-u.steer}
 {const on=!!a.brake;if(on!==u.lit){u.lit=on;u.tail.emissive.set(on?'#ff4a34':'#ff120a')}if(on!==u.was||u.dusk!==dark){u.was=on;u.dusk=dark;u.tail.emissiveIntensity=on?2.4:lerp(.85,1,dark);if(u.glow)u.glow.material.uniforms.k.value=on?.72:lerp(.26,.5,dark)}}u.body.rotation.set(a.roll||0,0,a.dive||0);u.body.position.y=a.bump||0}
function look(a,b,fovH,up=0,least=30){
 cam.position.set(...World.at(...a));cam.up.set(0,1,0);cam.lookAt(...World.at(...b));if(up)cam.rotateZ(up);lens(fovH,least)}
/* horizontal angle of view; the vertical one follows from the shape of the screen */
function lens(h,least=30){const asp=width/height,v=clamp(2*Math.atan(Math.tan(h*Math.PI/360)/asp)*180/Math.PI,least,84);cam.aspect=asp;cam.fov=v;cam.updateProjectionMatrix()}

/* ---------- pit crews: six people for every car. They wait in the garage, walk out when their car comes in, kneel at the wheels while it stands ---------- */
const HALT=3.2; // seconds a stop takes
function pitCrew(){
 const poses=[0,3,1,2].map(p=>World.figure(p)),mt=new THREE.MeshLambertMaterial({vertexColors:true}),N=48,men=poses.map(g=>{const h=new THREE.InstancedMesh(g,mt,N);h.frustumCulled=false;h.castShadow=true;h.count=0;S.add(h);return h});
 // spare wheels: four new ones and four old ones, only at the player's box
 const merge=(a,b)=>{const g=new THREE.BufferGeometry();for(const k of['position','normal'])g.setAttribute(k,new THREE.Float32BufferAttribute([...a.attributes[k].array,...b.attributes[k].array],3));const n=a.attributes.position.count,c=[];for(let i=0;i<n+b.attributes.position.count;i++)c.push(...(i<n?[.012,.013,.015]:[.42,.44,.47]));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex([...a.index.array,...[...b.index.array].map(i=>i+n)]);a.dispose();b.dispose();return g};
 const R=.34,spokes=new THREE.BufferGeometry(),sp=[];for(const s of[-1,1]){for(let i=0;i<10;i++){const a=i/10*TAU,w=.14,z=s*.158,q=(r,t)=>[Math.cos(t)*r,Math.sin(t)*r,z],A=q(.045,a-.8),B=q(.045,a+.8),c=q(R*.66,a+w),e=q(R*.66,a-w);sp.push(...(s>0?[A,e,c,A,c,B]:[A,c,e,A,B,c]))}}
 spokes.setAttribute('position',new THREE.Float32BufferAttribute(sp.flat(),3));spokes.computeVertexNormals();spokes.setIndex(sp.map((_,i)=>i));
 const tyre=merge(new THREE.CylinderGeometry(R,R,.3,24).rotateX(Math.PI/2),spokes),wheels=new THREE.InstancedMesh(tyre,mt,8);wheels.frustumCulled=false;wheels.castShadow=true;wheels.count=0;S.add(wheels);
 // rain tyres carry a blue ring, on the spare wheels and on the player's car
 const blue=new THREE.MeshLambertMaterial({color:'#2f8fff'}),band=(r0,r1,zs)=>{const g=new THREE.RingGeometry(r0,r1,40,1),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,zs[Math.hypot(p.getX(i),p.getY(i))<(r0+r1)/2?0:1]);return g};
 const r1=band(R*.8,R*.9,[.158,.158]),r2=r1.clone().rotateY(Math.PI),both=new THREE.BufferGeometry();for(const k of['position','normal'])both.setAttribute(k,new THREE.Float32BufferAttribute([...r1.attributes[k].array,...r2.attributes[k].array],3));both.setIndex([...r1.index.array,...[...r2.index.array].map(i=>i+r1.attributes.position.count)]);
 const hoops=new THREE.InstancedMesh(both,blue,8);hoops.frustumCulled=false;hoops.count=0;S.add(hoops);
 const ring=me.wheels.map(w=>{const p=w.m.geometry.attributes.position,z=[0,0];for(let i=0;i<p.count;i++){const r=Math.hypot(p.getX(i),p.getY(i))/w.R;if(r>.76&&r<.84)z[0]=Math.max(z[0],p.getZ(i));if(r>.86&&r<.94)z[1]=Math.max(z[1],p.getZ(i))}
  const o=new THREE.Mesh(band(w.R*.8,w.R*.9,z.map(v=>v+.004)),blue);o.visible=false;w.m.parent.add(o);return o});
 const jg=merge(new THREE.BoxGeometry(.9,.09,.34).translate(.1,.09,0),new THREE.BoxGeometry(.05,.05,.05)),jackM=new THREE.Mesh(jg,new THREE.MeshLambertMaterial({color:'#d8232b'}));jackM.visible=false;S.add(jackM);
 const at=new Float32Array(8),m=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),A=new THREE.Vector3(),B=new THREE.Vector3(),C=new THREE.Color();
 const AX=[1.5,1.5,-1.56,-1.56],SD=[-1,1,-1,1],own=AX.map((a,k)=>me.wheels.find(w=>w.st.position.x*a>0&&w.st.position.z*SD[k]>0)); // wheels: along the car, and across (- = garage side)
 const jack=o=>o.pit===2?.085*ss(.1,.35,HALT-o.wait)*(1-ss(.35,.12,o.wait)):0;
 const set=(h,i,d,x,y,yaw,c,s=1)=>{const t=World.dir(d);Q.setFromEuler(E.set(0,Math.atan2(-t.z,t.x)-yaw,0));h.setMatrixAt(i,m.compose(A.set(...World.at(d,x,y)),Q,B.set(s,s,s)));if(c)h.setColorAt(i,c)};
 return{jack,run(dt,s,list,z0){
  const done=s.pit===2&&HALT-s.wait>=1.7;for(const o of ring)o.visible=!!(done?s.fit:s.rt);
  const here=Math.abs(z0)<330;for(const h of men)h.visible=here;wheels.visible=hoops.visible=here;if(!here){jackM.visible=false;return}
  const n=[0,0,0,0];let spare=0,wet=0;jackM.visible=false;const lay=(rain,...a)=>{set(wheels,spare++,...a);if(rain)set(hoops,wet++,...a)};
  for(const o of[...list,s]){const id=o.box,b=World.boxAt(id),T=o.pit===2?HALT-o.wait:-1; // T = seconds since the car stopped
   const want=o.pit===2?(o.wait<.3?1:2):o.pit===1&&o.go<150?1:0,p=at[id];at[id]=p<want?Math.min(want,p+dt*(p<1?.62:3.4)):Math.max(want,p-dt*(p>1?3.4:.55));
   C.set(Cars.hue(o.look));
   for(let k=0;k<6;k++){const wheel=k<4,g=[b-2.6+k*1.04,-PIT.front-1.3-(k%2)*.9],
     r=wheel?[b+AX[k]+(AX[k]>0?.05:-.05),-PIT.box+SD[k]*2.3]:k===4?[b+3.1,-PIT.box-2.1]:[b-3.2,-PIT.box-2.2], // ready
     w=wheel?[r[0],-PIT.box+SD[k]*1.62]:k===4?[b+3.15,-PIT.box-.1]:[b-3.2,-PIT.box-2.2], // at work
     q=at[id],u=ss(0,1,Math.min(1,q)),v=ss(0,1,Math.max(0,q-1));
    let d=lerp(lerp(g[0],r[0],u),w[0],v),x=lerp(lerp(g[1],r[1],u),w[1],v);
    if(wheel&&SD[k]>0&&q<1){const f=AX[k]>0?1:-1,e=Math.sin(u*Math.PI);d+=e*f*2.2} // round the ends of the car
    const going=q>.02&&q<.98,face=going?(want>=1?Math.atan2(r[1]-g[1],r[0]-g[0]+.01):Math.atan2(g[1]-r[1],g[0]-r[0]+.01)):q>.98?(wheel?-SD[k]*Math.PI/2:k===4?Math.PI-(q<1.5?.9:0):Math.PI/2*.6):Math.PI/2,pose=going?1:wheel&&q>1.45?2:k===5&&q>.98?3:0;
    set(men[pose],n[pose]++,d,x,going?Math.abs(Math.sin(clock*9+k))*.03:0,face,C)}
   W.signal(id,o.pit===2?(o.wait<.3?2:1):o.pit===1&&o.go<150?1:0);
   if(o!==s||at[id]<.9)continue;
   // the player's wheels: old one off and aside, new one on
   for(let k=0;k<4;k++){const hub=b+AX[k],side=SD[k],off=ss(.35,.75,T),aside=ss(.75,1.1,T),on=ss(1.15,1.7,T),front=AX[k]>0?1:-1;
    own[k].st.visible=!(T>.35&&T<1.7);
    if(T<1.7)lay(s.pit===3?s.took:s.fit,lerp(hub+front*.8,hub,on),-PIT.box+side*lerp(2,.84,on),R+.02,0,null);
    if(T>.35)lay(s.took,hub-front*.95*aside,-PIT.box+side*lerp(.84,1.95,off),R+.02,0,null)}
   if(at[id]>1.2){jackM.visible=true;const a=World.at(b+2.55,-PIT.box,.02),t=World.dir(b);jackM.position.set(...a);jackM.rotation.y=Math.atan2(-t.z,t.x)}
  }
  men.forEach((h,i)=>{h.count=n[i];h.instanceMatrix.needsUpdate=true;if(h.instanceColor)h.instanceColor.needsUpdate=true});wheels.count=spare;wheels.instanceMatrix.needsUpdate=true;hoops.count=wet;hoops.instanceMatrix.needsUpdate=true},
  free(){for(const h of[...men,wheels,hoops,jackM]){S.remove(h);h.geometry.dispose();h.dispose?.()}for(const o of ring)o.geometry.dispose();r1.dispose();r2.dispose();mt.dispose();blue.dispose();jackM.material.dispose()}}}

/* ---------- arrival film: one truck, one car ---------- */
const FILM={park:4.4,doors:8.8,out:11.6,mine:16.6,end:19.4,door:(i,n=8)=>i<n-1?9.1+i*.3:16.9,go:i=>11.1+i*.42}; // the last truck of the row is the player's
const phase=t=>t<FILM.doors?0:t<FILM.out?1:t<FILM.mine?2:3;
function truckBay(t,i,away){const b=World.bay(i),k=away-t.off; // metres still to go to its place
 put(t.g,b.d+b.nd*k,b.x+b.nx*k,0,Math.atan2(b.nx,b.nd),0,0,false)}
function roll(t,s){for(const w of t.wheels)w.m.rotation.z=-w.q*s/w.R}
const parkTrucks=open=>trucks.forEach((t,i)=>{truckBay(t,i,0);t.ramp(open);t.tail.emissiveIntensity=.5}); // the tail door folds up before the race, it would reach into the pit lane
const drop=u=>{u=clamp(u,0,1);return u<.8?(u/.8)**2:1-.05*Math.sin((u-.8)/.2*Math.PI)}; // falls, lands, one small bounce
function film(t,s){
 const few=trucks.length<4; // a duel brings two trucks: the camera comes closer and follows the rival's car
 trucks.forEach((k,i)=>{
  if(t<FILM.park){const d=-318-17.5*i+15.5*t;put(k.g,d,-3.3,0,0);roll(k,d);k.tail.emissiveIntensity=.5}
  else{const a=FILM.park+.1*i,u=clamp((t-a)/3.1,0,1),o=15*(1-u*u*(3-2*u));truckBay(k,i,o);roll(k,o);k.tail.emissiveIntensity=u<1?1.8:.4}
  const o=FILM.door(i,trucks.length);k.ramp(t<o?0:drop((t-o)/1.25))});
 if(t<FILM.park){const u=t/FILM.park;look([-250+u*6,5.3,1.25+u*.9],[-318+15.5*t-9,-2.6,2.1],58-u*6)}
 else if(t<FILM.doors){const u=ss(0,1,(t-FILM.park)/(FILM.doors-FILM.park));const d=-88-u*21;if(few)look([-82-u*6,-5-u*5,1.9+u*.4],[-106+u*4,-25+u*2,2.1],54);else look([d,-.6,2.2+u*.5],[d-6,-18,2.1],72)}
 else if(t<FILM.out){const u=(t-FILM.doors)/(FILM.out-FILM.doors),d=-65-u*44;if(few)look([-83.5-u*2.5,-11-u*2,1.6-u*.2],[-98,-20.8,1.6],60);else look([d,-9.4,1.9-u*.25],[d-10,-17.2,1.7],70)}
 else if(t<FILM.mine){const u=(t-FILM.out)/(FILM.mine-FILM.out);if(few){const a=ways[0].at(Math.min(s.cars[0].s,ways.by));look([-67+u*3,5.4,1.1+u*.3],[a.d+.6,a.x,a.h*.5+.9],lerp(30,50,ss(-100,-79,a.d)),0,24)}else look([-67+u*4,5.9,1+u*.5],[lerp(-97,-84,ss(.05,.95,u)),-lerp(15,4,ss(.05,.95,u)),1.1],lerp(36,54,ss(.25,.75,u)))}
 else inside(0,0)}
/* the camera leaves the container right behind the car, along the same line */
function inside(s,off){
 const w=ways.at(-1),back=lerp(4.9,6.3,ss(0,12,s))*(height>width?lerp(1,1.3,ss(6,16,s)):1),a=w.at(s-back);roof=s-back<World.BAY.inside;const b=w.at(s+lerp(7,11,ss(0,12,s))),o=off*ss(6,14,s);
 look([a.d,a.x+o,a.h+lerp(1.78,height>width?2.9:2.15,ss(4,16,s))],[b.d,b.x+o,b.h*.6+.95],lerp(82,viewH(0),ss(0,18,s)),0,height<520?54:30)}

/* ---------- camera while driving ---------- */
const viewH=p=>height>width?clamp(50+p*6,46,60):78+p*9;
function chase(dt,s,st){
 const p=s.v/TOP,tall=height>width,x=s.x*HW,back=(tall?8.2:6.3)+p*.5+(s.on?.5:0),up=tall?2.9:2.15;
 camX+=(x*.9-camX)*(1-Math.exp(-dt*6.5));turn+=(s.st*.02+s.dr*.035-turn)*Math.min(1,dt*5);
 const j=calm?0:shake*.16+(p>1.02?Math.min(.035,(p-1)*.06):0),r=()=>(Math.random()-.5)*j;
 let a=World.at(s.d-back,camX+r(),up+r()),b=World.at(s.d+11,lerp(camX,x,.55)+r(),.95+r()),f=viewH(Math.max(0,p-.25))+(s.on?4:0);
 pv=clamp(pv+(s.pit===2||s.pit===1&&s.go<9?1:-1)*dt/(s.pit===3?1.1:.9),0,1);
 if(pv>0){const k=ss(0,1,pv),c=World.at(s.d+(tall?6.6:4.9),-PIT.box+(tall?4.4:5.1),tall?2.1:1.55),e=World.at(s.d-(tall?.2:.5),-PIT.box-(tall?0:.5),.72);a=a.map((v,i)=>lerp(v,c[i],k));b=b.map((v,i)=>lerp(v,e[i],k));f=lerp(f,tall?50:64,k)}
 cam.position.set(...a);cam.up.set(0,1,0);cam.lookAt(...b);cam.rotateZ((-turn-World.dir(s.d).b*.6)*(1-pv));lens(f,height<520?54:30)}
function orbit(s){ // after the finish: slowly around the car
 const a=clock*.22+2.5,p=World.at(s.d,s.x*HW),t=World.dir(s.d),r=7.6,x=Math.cos(a)*r,z=Math.sin(a)*r;
 cam.position.set(p[0]+t.x*x-t.z*z,p[1]+1.9,p[2]+t.z*x+t.x*z);cam.up.set(0,1,0);cam.lookAt(p[0],p[1]+.7,p[2]);if(width>900)cam.rotateY(-.34);lens(70)}

/* ---------- one frame ---------- */
const dustC={cat:[.74,.64,.47],rbr:[.55,.5,.36],nr:[.55,.5,.38],bay:[.42,.46,.54],lm:[.62,.55,.4],nos:[.46,.41,.3]}; // what flies up beside the road
/* mode of the game, race state, keys held down */
function frame(dt,raw,mode,s,keys){
 clock+=dt;roof=false;pace(raw*1000);const list=s.cars,n=list.length,shown=mode==='race'||mode==='count'||mode==='done';
 shineAs(s.hour,calm?{...s,flash:0}:s);floodlight(s.d);W.tick(clock);if(W.gate.visible!==shown&&shown)parkTrucks(0);W.gate.visible=shown;
 const near=(d)=>{const L=World.path(W.ti).L;let z=(d-s.d)%L;if(z>L/2)z-=L;if(z<-L/2)z+=L;return z};
 if(mode==='film'||mode==='form'){ // everybody follows the line out of the container
  list.forEach((o,i)=>{const u=cars[i];
   const w=ways[i],a=w.at(o.s);u.g.visible=mode!=='film'||s.ft>FILM.doors-.2;put(u.g,a.d,a.x,a.h,a.yaw,a.pitch,0);u.wash.visible=s.wet>.05&&a.h<.02;if(u.beam)u.beam.visible=a.h<.02;const b=w.at(Math.min(w.len,o.s+3));animate(u,dt,{v:o.v,steer:clamp((b.yaw-a.yaw)*.9,-.5,.5),brake:o.v<.3||w.len-o.s<14})});
  const w=ways.at(-1),a=w.at(s.s),b=w.at(Math.min(w.len,s.s+3)),k=mode==='form'?s.off:0;
  if(beam)beam.visible=false;me.g.visible=mode!=='film'||s.ft>FILM.doors-.2;put(me.g,a.d,a.x+k,a.h,a.yaw+(mode==='form'?s.st*.06*Math.min(1,s.v/6):0),a.pitch);me.wash.visible=s.wet>.05&&a.h<.02;if(me.beam)me.beam.visible=a.h<.02;animate(me,dt,{v:s.v,steer:clamp((b.yaw-a.yaw)*.9+(s.st||0)*.22,-.5,.5),brake:mode==='film'||keys.d||s.v<.2});
  me.flame.visible=false;if(mode==='film')film(s.ft,s);else{parkTrucks(1);inside(s.s,s.off);camX=(a.x+k)*.9;turn=0}
 }else{
  for(let i=0;i<n;i++){const o=list[i],u=cars[i],z=near(o.d);u.g.visible=z>-60&&z<420;if(!u.g.visible){u.px=null;continue}
   const close=z<130;u.shadow.visible=z<170;for(const w of u.wheels)w.st.visible=close;if(u.beam)u.beam.visible=z<200&&dark>.01;u.wash.visible=s.wet>.05;u.wash.scale.x=clamp(z*.17,4.5,26);if(z>-20&&z<150)spray(s,o.d,o.x*HW,o.v,dt,z<60?60:34);
   const x=o.x*HW,vx=u.px===null||dt<=0?0:(x-u.px)/dt;u.px=x;u.side+=(clamp(vx,-9,9)-u.side)*Math.min(1,dt*6);
   const k=World.dir(o.d+6),t=World.dir(o.d),bend=Math.asin(clamp(t.x*k.z-t.z*k.x,-1,1));
   if(u.flame){u.flame.visible=!!o.on&&close;u.flame.scale.x=.75+Math.random()*.6}
   put(u.g,o.d,x,o.pit&&crew?crew.jack(o):0,o.pit?o.py:Math.atan2(u.side,Math.max(9,o.v))*.9+(o.dr||0)*.42);animate(u,dt,{v:o.v,steer:clamp(bend*.8+(o.pit?o.py*1.4:u.side*.03),-.4,.4),brake:mode==='count'||o.braking,roll:-bend*.12*Math.min(1,o.v/40)})}
  // the player's car
  me.g.visible=true;
  const x=s.x*HW,p=s.v/TOP,off=Math.abs(s.x)>1.04,vx=me.px===null||dt<=0?0:(x-me.px)/dt,brake=mode==='count'||(mode==='race'&&keys.d),k=World.dir(s.d+6),t=World.dir(s.d),bend=Math.asin(clamp(t.x*k.z-t.z*k.x,-1,1));
  me.px=x;me.side+=(clamp(vx,-12,12)-me.side)*Math.min(1,dt*7);const yaw=s.pit?s.py:Math.atan2(me.side,Math.max(12,s.v))*.7+s.dr*.42+s.st*.03;
  if(me.beam&&hour)me.beam.visible=false;headlights(s.d,x,yaw);put(me.g,s.d,x,s.pit?crew.jack(s):0,yaw);animate(me,dt,{v:s.v,steer:clamp(s.pit?s.py*1.4:s.st*.3+bend*.5-s.dr*.5,-.5,.5),brake:brake||s.pit&&s.braking,roll:-(s.st*.022+s.dr*.03+bend*.1)*Math.min(1,p*1.5),dive:brake&&s.v>3?-.012:0,bump:calm?0:(off?Math.sin(clock*61)*.022+Math.sin(clock*37)*.018:Math.sin(clock*53)*.003)*Math.min(1,p*2)});
  me.wash.visible=s.wet>.05;spray(s,s.d,x,s.v,dt,62);effects(dt,s,mode,x,yaw,off&&!s.pit,p);crew?.run(dt,s,list,near(0));
  if(mode==='done'&&s.fin)orbit(s);else chase(dt,s);
  for(let i=0;i<n;i++){const u=cars[i];if(!u.g.visible)continue;F.copy(cam.position);u.g.updateMatrixWorld();u.g.worldToLocal(F);if(Math.abs(F.x)<list[i].len/2+.35&&Math.abs(F.z)<1.35&&F.y<1.75)u.g.visible=false} // never look out of another car
 }
 if(mode==='count')W.lights(s.cnt>3.6?0:clamp(Math.floor((3.6-s.cnt)/.72)+1,0,5));else W.lights(0,mode==='race'&&s.t<4);
 rush.visible=!calm&&mode==='race'&&(!!s.on||s.v>TOP*1.5);if(rush.visible)rush.userData.run(dt,s.v*1.3);
 smoke.step(dt);glow.step(dt);shake=Math.max(0,shake-dt*2.4);rain.visible=!roof&&rain.material.uniforms.k.value>.01;fall(raw>0?Math.max(raw,1e-3):0,s.d,s.x*HW,0);draw()}
function effects(dt,s,mode,x,yaw,off,p){
 const T=W.T,dr=Math.abs(s.dr),slide=dr>.35&&s.v>12,c=Math.cos(yaw),n=Math.sin(yaw),side=me.wheels[0].st.position.z,rear=-1.32,burn=s.launch>0;
 for(const k of[-1,1]){const w=Math.abs(side)*k,d=s.d+rear*c-w*n,wx=x+rear*n+w*c;marks.lay(k,d,wx,(slide||burn)&&!off&&dt>0);
  if(dt>0&&!calm||dt>0&&slide){const t=World.dir(s.d),v=[t.x*s.v*.45,0,t.z*s.v*.45];
   if((slide||burn)&&!off&&Math.random()<dt*52){const q=[lerp(.9,.5,dark),lerp(.91,.54,dark),lerp(.93,.62,dark)];smoke.put(World.at(d,wx,.18),[v[0]+(Math.random()-.5)*2,.5+Math.random()*.8,v[2]+(Math.random()-.5)*2],.75+Math.random()*.5,.5,2.6+Math.random(),q,.34)}
   if(off&&p>.12&&Math.random()<dt*46)smoke.put(World.at(d,wx,.15),[v[0]+(Math.random()-.5)*3,1+Math.random()*1.4,v[2]+(Math.random()-.5)*3],.6+Math.random()*.5,.4,2.4,hour?dustC[T.id].map(c=>c*lerp(1,.4,dark)):dustC[T.id],.5)}}
 // flames
 me.flame.visible=!!s.on;if(s.on)me.flame.scale.x=.75+Math.random()*.6;
 if(s.on&&dt>0){const e=me.ex[0],l=Cars.LIST[me.id].spec.ends[1]-.5,a=World.at(s.d+l,x,e[1]);glow.put(a,[0,0,0],.05,2.1,1.6,HEAT[e[3]||0][1].map(v=>.15+v*.7),.2)}
}
/* scraping along the barrier (side = -1 or 1), or bumping into a car (side = 0) */
function spark(s,side,hard=.5){if(!me||!W)return;const t=World.dir(s.d);for(let i=0;i<7;i++){const a=World.at(s.d+(side?1.6-Math.random()*3.4:2.3),s.x*HW+(side||(Math.random()-.5)*1.4)*1,.3+Math.random()*.45);glow.put(a,[t.x*s.v*(.5+Math.random()*.4)+(Math.random()-.5)*6,1+Math.random()*3.4,t.z*s.v*(.5+Math.random()*.4)+(Math.random()-.5)*6],.3+Math.random()*.3,.11,.03,[1,.72,.3],1,11)}shake=Math.max(shake,hard)}

function draw(){
 const r=base*q.ratio;gl.setPixelRatio(r);if(gl.domElement.width!==Math.floor(width*r)||gl.domElement.height!==Math.floor(height*r))gl.setSize(width,height,false);
 const k=height*r/(2*Math.tan(cam.fov*Math.PI/360));for(const c of[smoke,glow]){c.m.uniforms.k.value=k;c.m.uniforms.most.value=height*r*.42}
 cam.updateMatrixWorld();W.sky.dome.position.copy(cam.position);W.cull(cam.position);
 if(hour){cam.getWorldDirection(F);const s=hour.sun,g=(F.x*s.x+F.z*s.z)/(Math.hypot(F.x,F.z)*Math.hypot(s.x,s.z)||1);S.fog.color.copy(hour.far).lerp(hour.haze,ss(-.4,.95,g))} // the haze takes the colour of the sky behind it
 aimSun();gl.render(S,cam)}

return{init(){gl=Cars.gl;if(!gl)return false;gl.shadowMap.enabled=true;gl.shadowMap.type=THREE.PCFSoftShadowMap;return true},
 size(w,h,r){width=w;height=h;base=r},enter,frame,spark,FILM,HALT,phase,quality:q,
 get info(){return{...gl.info.render,ratio:q.ratio}},get scene(){return S},get camera(){return cam}};
})();
