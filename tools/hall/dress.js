/* ---------- only for the pictures of the lobby: people with faces, arms and hair, beams under the roof, cloth on the railings, grid and rubber on the road ---------- */
let people=[],flown=[];
const SKIN=['#e6b592','#d8a27c','#c98d66','#a8704a','#7a4e34','#efc7a6'],HAIR=['#17130f','#2a1d14','#4a3220','#7a5a34','#b08a4e','#101418','#8a8f94'],SHIRT=['#c8232c','#f0f0ec','#2456b4','#f0bd24','#23272c','#e06a22','#7c8a98','#2b8f52','#8fc0e6','#f3f3ef','#d8dde2','#5a2f86','#14181c','#e9e4d4'],TROUSER=['#1c232c','#2b3a52','#3b4048','#54432f','#8a8272','#20242a','#35455e'];
const limb=(r0,r1,a,b,n)=>{const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...d),q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(d[0]/l,d[1]/l,d[2]/l));return[new THREE.CylinderGeometry(r1,r0,l,n,1).applyQuaternion(q).translate((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2),'#ffffff']},ball=(r,x,y,z,n,sy=1)=>[new THREE.SphereGeometry(r,n,Math.max(4,n*.7|0)).scale(1,sy,1).translate(x,y,z),'#ffffff'];
/* looks along +x. pose: 0 sits, 1 sits and claps, 2 both arms up, 3 one arm up with a small flag, 4 takes a photo, 5 stands. look: 0 hair, 1 cap, 2 long hair, 3 cap and headset */
function fan(pose,look,n){
 const sit=pose<2,y=sit?.46:.9,lean=sit?.07:0,hz=[lean,y+.5,0],o={shirt:[],skin:[],hair:[],legs:[],prop:[]};
 o.shirt.push([new THREE.CylinderGeometry(.175,.15,.5,n,2).scale(.7,1,1.12).translate(lean*.5,y+.26,0),'#ffffff'],[new THREE.SphereGeometry(.17,n,6,0,TAU,0,1.57).scale(.72,.4,1.14).translate(lean*.8,y+.5,0),'#ffffff']);
 for(const z of[-1,1]){
  const a=[hz[0],hz[1]-.03,z*.2];let el,ha;
  if(pose===0)el=[a[0]+.1,a[1]-.27,z*.25],ha=[a[0]+.33,a[1]-.36,z*.14];else if(pose===1)el=[a[0]+.13,a[1]-.24,z*.27],ha=[a[0]+.34,a[1]-.06,z*.05];else if(pose===2)el=[a[0]+.06,a[1]+.24,z*.3],ha=[a[0]+.1,a[1]+.52,z*.24];
  else if(pose===3)z>0?(el=[a[0]+.05,a[1]+.24,z*.3],ha=[a[0]+.12,a[1]+.52,z*.28]):(el=[a[0]+.02,a[1]-.28,z*.26],ha=[a[0]+.16,a[1]-.48,z*.2]);else if(pose===4)el=[a[0]+.16,a[1]-.16,z*.26],ha=[a[0]+.28,a[1]+.16,z*.07];else el=[a[0]-.01,a[1]-.28,z*.25],ha=[a[0]+.1,a[1]-.52,z*.22];
  o.shirt.push(ball(.07,...a,n),limb(.062,.052,a,[lerp(a[0],el[0],.75),lerp(a[1],el[1],.75),lerp(a[2],el[2],.75)],n));o.skin.push(limb(.046,.042,[lerp(a[0],el[0],.7),lerp(a[1],el[1],.7),lerp(a[2],el[2],.7)],el,n),limb(.042,.032,el,ha,n),ball(.046,...ha,n));
  if(sit){const k=[.42,y+.02,z*.11];o.legs.push(limb(.085,.065,[0,y+.03,z*.09],k,n),limb(.06,.045,k,[.44,.06,z*.11],n),[Box(.24,.08,.09).translate(.49,.04,z*.11),'#ffffff'])}else o.legs.push(limb(.085,.05,[0,y+.03,z*.085],[0,.07,z*.1],n),[Box(.25,.08,.09).translate(.05,.04,z*.1),'#ffffff'])}
 o.legs.push([new THREE.CylinderGeometry(.152,.15,.14,n,1).scale(.74,1,1.1).translate(0,y+.03,0),'#ffffff']);
 const hx=hz[0]+.02,hy=hz[1]+.2;o.skin.push(limb(.05,.05,[hz[0],hz[1]-.02,0],[hx,hy-.05,0],n),ball(.102,hx,hy+.01,0,n,1.2),ball(.018,hx+.1,hy,0,5));
 const cap=(r,th,t)=>[new THREE.SphereGeometry(r,n,8,0,TAU,0,th).rotateZ(t).scale(1,1.16,1).translate(hx-.006,hy+.018,0),'#ffffff'];
 if(look===1||look===3)o.hair.push(cap(.112,1.35,0),[Box(.12,.014,.15).translate(hx+.13,hy+.05,0),'#ffffff']);else o.hair.push(cap(.113,1.75,.55));
 if(look===2)o.hair.push([new THREE.CylinderGeometry(.085,.1,.26,n,1).scale(.6,1,1).translate(hx-.07,hy-.08,0),'#ffffff']);
 if(look===3)for(const z of[-1,1])o.prop.push([new THREE.CylinderGeometry(.045,.045,.04,8).rotateX(1.57).translate(hx,hy,z*.11),'#14181c']);
 if(pose===4)o.prop.push([Box(.07,.1,.15).translate(hz[0]+.3,hz[1]+.19,0),'#14181c']);
 const out={};for(const k in o)if(o[k].length)out[k]=geo(...o[k]);if(pose===3)out.flag=geo([Tube(.008,.008,.62,5).translate(hz[0]+.12,hz[1]+.72,.29),'#e8e8e8'],[new THREE.PlaneGeometry(.4,.26,5,1).translate(.2,0,0).rotateY(-.5).translate(hz[0]+.13,hz[1]+.86,.29),'#ffffff']);return out}
function gather(){
 const by={};for(const q of people){const n=q.far?5:9;(by[[q.pose,q.look,n]]??=[]).push(q)}const m=new THREE.MeshLambertMaterial({vertexColors:true,side:2});
 for(const k in by){const[a,b,n]=k.split(',').map(Number),g=fan(a,b,n);for(const part in g){const h=pose(new THREE.InstancedMesh(g[part],m,by[k].length),by[k].map(q=>({...q,c:mul(C(part==='shirt'?q.shirt:part==='skin'?q.skin:part==='hair'?q.hair:part==='legs'?q.legs:part==='flag'?q.flag:'#ffffff'),q.lit||1)})));h.castShadow=!by[k][0].far;h.receiveShadow=true;h.frustumCulled=false;G.add(h)}}
 people=[]}
const pick=(a,v)=>a[Math.min(a.length-1,v*a.length|0)],body=(d,x,h,toward,o={})=>{const p=at(d,x,h),t=dir(d),r=rnd;people.push({p,r:Math.atan2(-t.z,t.x)-toward,s:rr(.93,1.06),pose:o.pose??5,look:o.look??(r()<.34?1:r()<.35?2:0),shirt:o.shirt||pick(SHIRT,r()),legs:o.legs||pick(TROUSER,r()),skin:pick(SKIN,r()),hair:o.hair||pick(r()<.3?SHIRT:HAIR,r()),flag:pick(['#d3141c','#f4f2ea','#ffd21f','#14181c','#2456b4'],r()),far:d>95||d<-45,lit:o.lit})};
/* the big stand: every seat somebody of their own */
function fans(d0,d1,side,x0,rows){const a0=Math.max(d0,-46),a1=Math.min(d1,300),lit=T.night?1.9:1;
 for(let r=0;r<rows;r++)for(let d=a0+(r%2)*.3;d<a1;d+=.58){if(Math.floor((d-d0)/DS)%5===0||rnd()<.07)continue;const g=vn(d/7,r/3+40),team=g<.34?'#c8232c':g>.66?'#f0bd24':g>.47&&g<.53?'#2456b4':null,u=rnd(),pose=u<.4?0:u<.56?1:u<.78?2:u<.83?3:u<.92?4:5;
  body(d+rr(-.05,.05),side*(x0+.3+r*.86+(pose<2?.5:.34)),1.3+r*.42,side*-1.57+rr(-.22,.22),{pose,shirt:team&&rnd()<.6?team:undefined,lit})}}
/* beams, lamps and loudspeakers under the roof, signs of the blocks on its edge, cloth on the railing */
const CLOTH=[['極速狂飆','#c4121c','#ffffff'],['加油！','#f4f2ea','#c4121c'],['全速前進','#ffd21f','#14181c'],['衝！衝！衝！','#14181c','#ffffff'],['飆起來','#f4f2ea','#14181c'],['冠軍是我們的','#1f4f96','#ffffff']];
const sheet1=(w,h,draw,o={})=>{const t=tex(Math.round(w*128),Math.round(h*128),draw,{rep:0});return new THREE.Mesh(new THREE.PlaneGeometry(w,h,o.n||1,1),new THREE[T.night?'MeshBasicMaterial':'MeshLambertMaterial']({map:t,side:2,color:T.night?'#b9b9c4':'#ffffff'}))};
function trim(d0,d1,side,x0,rows){
 const m=bag('metal'),f=bag('flat'),l=bag('lit'),xb=x0+rows*.86,hb=1.3+rows*.42,hr=hb+3.6,a=x0-1.2,b=xb+1,hf=hr+.9,un=v=>mul(T.night?[.42,.43,.5]:[.36,.38,.4],v*2.2),e0=-60,e1=Math.min(d1,260),U=(u,k=0)=>[side*lerp(a,b,u),lerp(hf,hr,u)-k];
 for(let d=e0;d<e1;d+=DS){const e=d+DS;for(let k=0;k<=13;k++){const[x,h]=U(k/13,.13);bar(m,at(d,x,h),at(e,x,h),.12,un(.42))}
  {const[x,h]=U(0,.34),[y,g]=U(1,.34);bar(m,at(d+.3,x,h),at(d+.3,y,g),.2,un(.27));bar(m,at(d+.3,x,h-.14),at(d+.3,y,g-.14),.07,un(.5))}
  for(const u of[.22,.62]){const[x,h]=U(u,.62),F=spot(d+2,x);f.box(F,-1.25,1.25,h-.06,h+.05,-.14,.14,C('#cfd5d9'),{skip:''});l.quad(F(-1.2,h-.07,.11),F(1.2,h-.07,.11),F(1.2,h-.07,-.11),F(-1.2,h-.07,-.11),C(T.night?'#fff3d8':'#f2f5f6'))}
  {const[x,h]=U(.42,.5);bar(m,at(d,x,h),at(e,x,h),.09,un(.2));bar(m,at(d,x+side*.16,h),at(e,x+side*.16,h),.05,un(.34))}
  if(((d-e0)/DS|0)%4===1){const[x,h]=U(.1,1.15),F=spot(d,x);f.box(F,-.28,.28,h-.5,h+.3,-.34,.34,C('#1b1f24'),{skip:''});m.box(F,-.03,.03,h+.3,h+1,-.03,.03,C('#59636b'))}
  const R=side*(x0+.06);bar(m,at(d,R,2.34),at(e,R,2.34),.06,C('#dfe3e6'));bar(m,at(d,R,1.86),at(e,R,1.86),.035,C('#dfe3e6'));for(const q of[0,2])bar(m,at(d+q,R,1.25),at(d+q,R,2.36),.05,C('#dfe3e6'))}
 // letters of the blocks hang from the edge of the roof
 for(let i=0,d=-22;d<220;d+=30,i++){const q=sheet1(3.2,1.25,(g,w,h)=>{g.fillStyle='#14181c';g.fillRect(0,0,w,h);g.fillStyle='#ffd21f';g.fillRect(0,0,h,h);g.fillStyle='#14181c';g.textAlign='center';g.textBaseline='middle';g.font='900 '+h*.86+'px '+FONT;g.fillText('ABCDEFGHIJ'[i],h/2,h*.54);g.fillStyle='#fff';g.font='900 '+h*.5+'px '+FONT;g.fillText('看台',h+(w-h)/2,h*.54)}),r=dir(d);q.position.set(...at(d,side*(a+.05),hf-1.15));q.rotation.y=Math.atan2(-side*-r.z,-side*r.x);q.castShadow=true;G.add(q)}
 let k=0;for(let d=-27;d<170;){const[t,bg,ink]=CLOTH[k%6],w=Math.max(3.4,t.length*1.25),q=sheet1(w,1.05,(g,W,h)=>{g.fillStyle=bg;g.fillRect(0,0,W,h);g.fillStyle=ink;g.textAlign='center';g.textBaseline='middle';g.font=Math.round(h*.98)+'px Ink';g.fillText(t,W/2,h*.5,W*.94);for(let i=0;i<9;i++){const x=rnd()*W,z=g.createLinearGradient(x-34,0,x+34,0);z.addColorStop(0,'rgba(0,0,0,0)');z.addColorStop(.5,i%2?'rgba(255,255,255,.14)':'rgba(0,0,0,.13)');z.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=z;g.fillRect(x-34,0,68,h)}}),e=d+w/2,r=dir(e);
  q.position.set(...at(e,side*(x0-.03),1.84));q.rotation.y=Math.atan2(-side*-r.z,-side*r.x);G.add(q);d+=w+rr(1.2,5);k++}
}
/* rooms behind the long windows, guests on the balcony */
function rooms(){
 const F=PF,X0=PIT.front,H=4.3,a0=-(boxAt(7)+PIT.gap/2),a1=-(boxAt(0)-PIT.gap/2),N=T.night,W=512,V=440,mk=i=>tex(W,V,g=>{
  let l=g.createLinearGradient(0,0,0,V);if(N){l.addColorStop(0,'#fff0c8');l.addColorStop(.25,'#f6d492');l.addColorStop(.75,'#c98f52');l.addColorStop(1,'#7a5030')}else{l.addColorStop(0,'#8fb9d6');l.addColorStop(.42,'#b9d3e2');l.addColorStop(.55,'#5f7f92');l.addColorStop(1,'#33454f')}g.fillStyle=l;g.fillRect(0,0,W,V);
  const S=hash.bind(null,i*13+5);for(let k=0;k<3;k++){const x=90+k*170+S(k)*20;g.fillStyle=N?'rgba(255,255,246,.95)':'rgba(255,255,240,.5)';g.fillRect(x-46,30,92,12);if(N){const c=g.createRadialGradient(x,40,4,x,40,120);c.addColorStop(0,'rgba(255,252,230,.55)');c.addColorStop(1,'rgba(255,240,200,0)');g.fillStyle=c;g.fillRect(x-130,20,260,170)}}
  g.fillStyle=N?'rgba(96,58,34,.8)':'rgba(24,36,44,.65)';if(S(20)>.4)g.fillRect(30+S(21)*200,V-118,170,10),g.fillRect(70+S(21)*200,V-110,10,110),g.fillRect(150+S(21)*200,V-110,10,110);
  for(let k=0;k<3;k++)if(S(k+30)>.4){const x=80+k*160+S(k+40)*60,h=226+S(k+50)*36,y=V-h;g.fillStyle=N?`rgba(${44+S(k+60)*26|0},${30+S(k+61)*16|0},${26+S(k+62)*22|0},.72)`:'rgba(20,30,38,.5)';g.beginPath();g.ellipse(x,y+22,25,26,0,0,7);g.fill();g.beginPath();g.roundRect(x-52,y+50,104,h,[36,36,0,0]);g.fill()}
  if(!N){g.fillStyle='rgba(255,255,255,.2)';g.beginPath();g.moveTo(W*.55,0);g.lineTo(W*.8,0);g.lineTo(W*.35,V);g.lineTo(W*.1,V);g.fill()}
  g.fillStyle=N?'#3b2c22':'#e4e8ea';g.fillRect(0,0,W,9);g.fillRect(0,V-10,W,10);g.fillRect(W/2-5,0,10,V);g.fillRect(0,112,W,6)},{rep:0}),M=[0,1,2,3].map(i=>new THREE.MeshBasicMaterial({map:mk(i),color:N?'#ffffff':'#d9e0e4'})),b=[0,1,2,3].map(()=>new Bag());
 let j=0;for(let s=a0;s<a1-.1;s+=3.4,j++){const e=s+3.4,q=b[hash(j,77)*4|0];q.quad(F(e-.07,H+.5,X0+1.57),F(s+.07,H+.5,X0+1.57),F(s+.07,H+3.5,X0+1.57),F(e-.07,H+3.5,X0+1.57),[1,1,1],[0,0,1,1])}
 {const t=-86,T1=-72,Y=X0-.4,YB=X0+11.6;for(let y=0;y<4;y++){const h=H+.6+y*4.5;for(let k=0;k<5;k++)b[hash(y*5+k,3)*4|0].quad(F(t+k*2.8+2.73,h,Y-.13),F(t+k*2.8+.07,h,Y-.13),F(t+k*2.8+.07,h+2.9,Y-.13),F(t+k*2.8+2.73,h+2.9,Y-.13),[1,1,1],[0,0,1,1])}}
 b.forEach((q,i)=>{q.g=new Map([[0,[...q.g.values()].flat()]]);if(q.g.get(0).length)G.add(q.mesh(M[i]))});
 for(let d=boxAt(0)-6;d<boxAt(7)+6;d+=rr(.7,1.5)){if(vn(d/5,9)<.42)continue;const u=rnd();body(d,-(X0-.95),H+.42,1.57+rr(-.5,.5),{pose:u<.5?5:u<.68?4:u<.85?3:2,lit:N?1.15:1})}
 for(let d=boxAt(0)-4;d<boxAt(7)+4;d+=rr(.8,2))if(vn(d/6,29)>.45)body(d,-(X0+.3),H+4.15,1.57+rr(-.5,.5),{pose:rnd()<.5?5:3,lit:N?.9:1});
 // the man with the flag at the line, people with cameras behind the barrier
 {const f=bag('flat'),K=spot(4,-(PIT.wall+1.3));f.box(K,-.7,.7,0,1.25,-.6,.6,C('#c4121c'),{skip:''});body(4,-(PIT.wall+1.3),1.25,2.4,{pose:3,shirt:'#f4f2ea',legs:'#14181c',look:1,hair:'#c4121c'})}
 for(const[d,c]of[[-19,'#e0762a'],[-17.8,'#e0762a'],[-8,'#14181c'],[9,'#e0762a'],[11,'#2456b4']])body(d,P.br[samp(d)]+.9,.1,-1.9,{pose:4,shirt:c,look:1})}
function walls(){
 const F=PF,X0=PIT.front,Z=X0+9.4,p=.55;for(let i=0;i<8;i++){const a=-boxAt(i)-PIT.gap/2+p+.015,col=tint(i),t=tex(1504,560,(g,W,H)=>{const S=hash.bind(null,i*7+3),y=m=>H-m*160;
  g.fillStyle=T.night?'#aeb6c6':'#d3d8db';g.fillRect(0,0,W,H);for(let x=0;x<W;x+=188){g.fillStyle='rgba(0,0,0,.08)';g.fillRect(x,0,3,H)}g.fillStyle=col;g.fillRect(0,y(3.3),W,y(3)-y(3.3));g.fillRect(0,y(1.32),W,10);g.fillStyle='#14181c';g.fillRect(0,y(3),W,5);
  g.fillStyle='#39424a';g.fillRect(70,y(2.75),520,y(1.5)-y(2.75));g.fillStyle='rgba(255,255,255,.12)';for(let x=82;x<580;x+=16)for(let v=y(2.75)+10;v<y(1.5);v+=16)g.fillRect(x,v,3,3);
  for(let k=0;k<22;k++){const x=92+(k%11)*45,v=y(2.68)+(k/11|0)*96,h=44+S(k)*38;g.save();g.translate(x+10,v);g.fillStyle=['#c9d0d5','#e4e8ea','#d3141c','#ffc21a','#9aa4ab'][S(k+30)*5|0];if(k%3===0){g.fillRect(-3,0,6,h);g.beginPath();g.arc(0,0,9,0,7);g.arc(0,h,8,0,7);g.fill()}else if(k%3===1){g.fillRect(-2.5,h*.4,5,h*.6);g.fillStyle='#14181c';g.fillRect(-6,0,12,h*.42)}else{g.fillRect(-3,8,6,h);g.fillRect(-14,0,28,14)}g.restore()}
  for(let q=0;q<2;q++){const v=y(1.62+q*.78);g.fillStyle='#59636b';g.fillRect(640,v,430,8);for(let k=0;k<6;k++){const x=676+k*70;g.fillStyle='#14171a';g.beginPath();g.ellipse(x,v-50,33,50,0,0,7);g.fill();g.strokeStyle=['#ffcf1a','#d3141c','#f0f0ec'][(k+q)%3];g.lineWidth=3;g.beginPath();g.ellipse(x,v-50,25,39,0,0,7);g.stroke();g.fillStyle='#8f989e';g.beginPath();g.ellipse(x,v-50,14,23,0,0,7);g.fill()}}
  for(let k=0;k<2;k++){const x=1120+k*178,v=y(2.72);g.fillStyle='#0c1014';g.fillRect(x,v,164,102);g.fillStyle='#123a52';g.fillRect(x+6,v+6,152,90);g.lineWidth=3;for(let c=0;c<3;c++){g.strokeStyle=['#58e0a8','#ffcf1a','#ff5a4a'][c];g.beginPath();for(let e=0;e<=20;e++)g.lineTo(x+10+e*7.2,v+80-c*22-S(c*40+e+k*99)*24);g.stroke()}}
  g.fillStyle='#b3141c';g.fillRect(1110,y(1.5),360,y(0)-y(1.5));g.fillStyle='rgba(0,0,0,.3)';for(let k=0;k<5;k++)g.fillRect(1110,y(1.5)+k*46,360,4);g.fillStyle='#e9ecee';for(let k=0;k<5;k++)for(let c=0;c<3;c++)g.fillRect(1150+c*116,y(1.5)+20+k*46,52,7)},{rep:0});
  const q=new Bag();q.quad(F(a,0,Z),F(a,0,X0+.75),F(a,3.48,X0+.75),F(a,3.48,Z),T.night?[.62,.66,.82]:[1,1,1],[0,0,1,1]);q.g=new Map([[0,[...q.g.values()].flat()]]);const m=q.mesh(T.night?new THREE.MeshBasicMaterial({map:t,vertexColors:true}):new THREE.MeshLambertMaterial({map:t,vertexColors:true,emissive:'#ffffff',emissiveMap:t,emissiveIntensity:.18}));m.receiveShadow=true;G.add(m);
  // lamps on rails and hoses from the ceiling
  const l=bag('lit'),k=bag('metal'),d=boxAt(i);for(const x of[2.6,5.2])for(const e of[-3.6,0,3.6]){l.box(F,-d+e-1,-d+e+1,3.14,3.2,X0+x-.07,X0+x+.07,C('#f6faff'),{skip:''});k.box(F,-d+e-.02,-d+e+.02,3.2,3.5,X0+x-.02,X0+x+.02,C('#59636b'))}
  for(const e of[-2,2])k.box(F,-d+e-.05,-d+e+.05,2.2,3.5,X0+3.9,X0+4,C(e<0?'#d3141c':'#2456b4'))}}
/* rubber where the cars have started, and the grid */
function start(){
 const sl=[0,1,2,3,4,5].map(k=>({d:-7.4-k*8,x:k%2?2.95:-2.95}));G.add(gridPaint(sl,-1));
 const t=tex(64,512,g=>{const m=g.createImageData(64,512);for(let y=0;y<512;y++)for(let x=0;x<64;x++){const u=x/63,v=y/511,e=ss(0,.16,u)*ss(1,.84,u),n=.55+.45*vn(x*.45,y*.02)*1.5,i=(y*64+x)*4;m.data[i]=m.data[i+1]=m.data[i+2]=10;m.data[i+3]=255*clamp(e*n*ss(0,.06,v)*Math.pow(1-v,.8)*.42,0,1)}g.putImageData(m,0,0)},{rep:0}),b=new Bag(),
 q=(x,d0,d1,w=.16,c=1)=>{for(let i=0;i<6;i++){const a=lerp(d0,d1,i/6),e=lerp(d0,d1,(i+1)/6);b.quad(at(a,x-w,.011),at(a,x+w,.011),at(e,x+w,.011),at(e,x-w,.011),[c,c,c],[0,1-i/6,1,1-(i+1)/6])}};
 for(const s of sl)for(const z of[-1,1]){q(s.x+z*.8,s.d-2,s.d+rr(13,20));q(s.x+z*.8+rr(-.2,.2),s.d-5,s.d+rr(3,8),.13)}
 b.g=new Map([[0,[...b.g.values()].flat()]]);const m=b.mesh(new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:0,polygonOffsetUnits:-8}));m.renderOrder=2;G.add(m)}
