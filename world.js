/* Real 3D venues, built from code while you wait.
   Units are metres. d = distance along the lap (0 = start line), x = metres to the right of the centre line.
   The six layouts are those of the owner's other game 極速跑車旅, see circuits.js. Everything that stands beside the road is made for this game:
   no brand, sponsor or real team. */
const World=(()=>{
const HW=7,DS=4,TAU=Math.PI*2; // half road width, spacing of the samples along the lap
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,ss=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
let seed=1;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647,rr=(a,b)=>a+(b-a)*rnd();

/* ---------- how every venue looks. edge = distance of the barrier from the centre line, run = extra room outside the bends ---------- */
const TRACKS=[
 {id:'cat',name:'加泰隆尼亞',laps:3,edge:11.5,run:9,flat:26,sun:[.4,.56,.73],sunC:'#fff1d8',sunI:3.7,hemi:['#c4dcf2','#8a8a62',1.5],fog:['#d6e3e8',.00036],
  sky:{top:'#2a72bd',mid:'#7fb8e2',hor:'#dde9ec',cov:.56},road:'#5d5c5a',turf:['#6f8a45','#8b9450']},
 {id:'rbr',name:'史匹柏格',laps:3,edge:11.5,run:9,flat:24,sun:[.46,.5,.73],sunC:'#fff3dc',sunI:3.7,hemi:['#c6def4','#7c9060',1.5],fog:['#d5e4ee',.00026],
  sky:{top:'#1f66b8',mid:'#6fb0e4',hor:'#dcebf2',cov:.5},road:'#5e5d5b',turf:['#5f8f3c','#79a04a']},
 {id:'nr',name:'北嶺高原',laps:2,edge:11.5,run:8,flat:26,sun:[.6,.38,.7],sunC:'#ffe6c4',sunI:3.5,hemi:['#bcd6ee','#78886a',1.45],fog:['#d0dee8',.00036],
  sky:{top:'#2b6cb0',mid:'#86b8dc',hor:'#ecebe2',cov:.5},road:'#5b5b5b',turf:['#64853f','#8a9652']},
 {id:'bay',name:'灣岸港灣',laps:2,edge:11,run:5,flat:400,night:1,sun:[.42,.6,.68],sunC:'#a9bcff',sunI:.8,hemi:['#7b93cc','#4b4350',1.75],fog:['#343a58',.00050],
  sky:{top:'#0b1638',mid:'#2b3d78',hor:'#f08a52',away:'#4a4a78',glow:[-1,-.12],cov:.6},road:'#35393f',turf:['#4f7440','#5f8048']},
 {id:'lm',name:'薩爾特',laps:1,edge:11,run:8,flat:24,sun:[.66,.36,.66],sunC:'#ffe2b4',sunI:3.6,hemi:['#c4d6ea','#8a8560',1.45],fog:['#dfe2da',.00042],
  sky:{top:'#2f74b8',mid:'#8fbfe0',hor:'#f2e9d6',cov:.46},road:'#585755',turf:['#648a3e','#88964c']},
 {id:'nos',name:'北環森林',laps:1,edge:9.6,run:4.5,flat:15,sun:[.38,.52,.76],sunC:'#fff4e0',sunI:3,hemi:['#c0d0dc','#70806a',1.65],fog:['#ccd8dc',.00066],
  sky:{top:'#4c82b4',mid:'#9dbfd6',hor:'#dfe6e6',cov:.4},road:'#555553',turf:['#567f3a','#6d8a44']}
].map(t=>Object.assign(t,CIRCUITS[t.id]));

/* ---------- pit area, on the left of the main straight. Distances along the lap from the start line, and metres to the left of the centre line ----------
   in0..in1 entry road, out0..out1 exit road, wall = pit wall, lane = fast lane, box = where a car stops, front = garage doors */
const PIT={in0:-192,in1:-122,out0:94,out1:160,wall:9.7,wall0:-58,wall1:104,lane:13.7,box:18.8,front:22.8,first:-34,gap:13.6,limit:20.7,yard:[-204,110],deep:54};
const lane=s=>s<PIT.in1?lerp(4.6,PIT.lane,ss(PIT.in0-8,PIT.in1,s)):s>PIT.out0?lerp(PIT.lane,4.6,ss(PIT.out0,PIT.out1+8,s)):PIT.lane; // middle of the pit road
const boxAt=id=>PIT.first+PIT.gap*id; // every car has its own garage

/* ---------- centre line, resampled every DS metres ---------- */
const paths=[];
function path(ti){
 if(paths[ti])return paths[ti];
 const T=TRACKS[ti],C=T.ctrl,m=C.length,K=16,q=[];
 for(let i=0;i<m;i++)for(let j=0;j<K;j++){const t=j/K,a=(1-t)**3/6,b=(3*t**3-6*t*t+4)/6,c=(-3*t**3+3*t*t+3*t+1)/6,e=t**3/6,A=C[(i+m-1)%m],B=C[i],D=C[(i+1)%m],E=C[(i+2)%m];
  q.push([0,1,2].map(k=>A[k]*a+B[k]*b+D[k]*c+E[k]*e))}
 const N=q.length,S=[0];for(let i=0;i<N;i++){const a=q[i],b=q[(i+1)%N];S.push(S[i]+Math.hypot(b[0]-a[0],b[1]-a[1]))}
 const L=S[N],n=Math.round(L/DS),ds=L/n,F=()=>new Float32Array(n),P={L,n,ds,HW,X:F(),Y:F(),Z:F(),TX:F(),TZ:F(),NX:F(),NZ:F(),k:F(),c:F(),B:F(),bl:F(),br:F(),cl:F(),cr:F(),T};
 for(let i=0,lo=0;i<n;i++){const s=i*ds;while(S[lo+1]<=s)lo++;const t=(s-S[lo])/(S[lo+1]-S[lo]),a=q[lo],b=q[(lo+1)%N];P.X[i]=lerp(a[0],b[0],t);P.Z[i]=lerp(a[1],b[1],t);P.Y[i]=lerp(a[2],b[2],t)}
 for(let i=0;i<n;i++){const a=(i+n-1)%n,b=(i+1)%n,x=P.X[b]-P.X[a],z=P.Z[b]-P.Z[a],l=Math.hypot(x,z);P.TX[i]=x/l;P.TZ[i]=z/l;P.NX[i]=-z/l;P.NZ[i]=x/l}
 for(let i=0;i<n;i++){const a=(i+n-1)%n,b=(i+1)%n;P.k[i]=Math.asin(clamp(P.TX[a]*P.TZ[b]-P.TZ[a]*P.TX[b],-1,1))/(2*ds)} // + turns right
 const blur=(f,r)=>{const o=F();let s=0;for(let j=-r;j<=r;j++)s+=f[(j+n)%n];for(let i=0;i<n;i++){o[i]=s/(2*r+1);s+=f[(i+r+1)%n]-f[(i-r+n)%n]}return o};
 P.k=blur(P.k,2);P.B=blur(P.k.map(k=>clamp(k*3.4,-.055,.055)),5);P.rl=blur(P.k,16).map(k=>clamp(k*900,-4.4,4.4)); // rl: where the rubber lies
 const far=i=>{const s=i*ds;return s>L/2?s-L:s};
 // room to the next stretch of road on either side
 P.cl.fill(70);P.cr.fill(70);for(let i=0;i<n;i+=2)for(let j=0;j<n;j+=3){const g=Math.abs(i-j)*ds;if(g<160||L-g<160)continue;const x=P.X[j]-P.X[i],z=P.Z[j]-P.Z[i],D=x*x+z*z;if(D>19600)continue;const c=x*P.NX[i]+z*P.NZ[i]>0?P.cr:P.cl,h=Math.sqrt(D)/2;for(const e of[i,(i+1)%n])if(h<c[e])c[e]=h}
 const out=blur(P.k,4);
 for(let i=0;i<n;i++){P.c[i]=390*P.k[i];const w=T.run*ss(1/240,1/95,Math.abs(out[i]));P.bl[i]=Math.min(T.edge+(out[i]>0?w:0),P.cl[i]-2);P.br[i]=Math.min(T.edge+(out[i]<0?w:0),P.cr[i]-2)}
 P.bl=blur(P.bl,7);P.br=blur(P.br,7);for(let i=0;i<n;i++){const s=far(i);if(s>PIT.in1&&s<PIT.wall1)P.bl[i]=PIT.wall}
 // the bends: first and last sample, tightest point m, s = +1 to the right, r = radius there
 P.bends=[];let b=null;for(let i=0;i<n;i++){const k=Math.abs(P.k[i]),s=Math.sign(P.k[i]);if(k<1/240)continue;if(!b||b.s!==s||i-b.b>7){b={a:i,s,r:1e9};P.bends.push(b)}b.b=i;if(1/k<b.r){b.r=1/k;b.m=i}}
 P.bends=P.bends.filter(b=>b.b-b.a>4||b.r<130);
 // squares of 40 m with the samples in them, and a coarse table for everything further away
 const I=P.I={x:1e9,z:1e9,X:-1e9,Z:-1e9};for(let i=0;i<n;i++){I.x=Math.min(I.x,P.X[i]);I.X=Math.max(I.X,P.X[i]);I.z=Math.min(I.z,P.Z[i]);I.Z=Math.max(I.Z,P.Z[i])}
 I.nx=Math.ceil((I.X-I.x)/40)+3;I.nz=Math.ceil((I.Z-I.z)/40)+3;I.c=[];for(let i=0;i<n;i++)(I.c[(Math.floor((P.Z[i]-I.z)/40)+1)*I.nx+Math.floor((P.X[i]-I.x)/40)+1]??=[]).push(i);
 const M=640,G=64;I.fx=I.x-M;I.fz=I.z-M;I.fn=Math.ceil((I.X-I.x+2*M)/G)+1;I.fm=Math.ceil((I.Z-I.z+2*M)/G)+1;I.f=new Int32Array(I.fn*I.fm);I.h=new Float32Array(I.fn*I.fm);
 for(let v=0;v<I.fm;v++)for(let u=0;u<I.fn;u++){const x=I.fx+u*G,z=I.fz+v*G;let best=1e12,s=0,w=0;for(let j=0;j<n;j+=5){const a=P.X[j]-x,c=P.Z[j]-z,D=a*a+c*c,g=1/(D+900)**2;if(D<best){best=D;I.f[v*I.fn+u]=j}s+=g*P.Y[j];w+=g}I.h[v*I.fn+u]=s/w}
 return paths[ti]=P;
}

/* ---------- where things are ---------- */
let P,T,G,RD; // current path, track, group, renderer
const wrap=i=>((i%P.n)+P.n)%P.n,bank=(i,x)=>-P.B[i]*clamp(x,-9,9);
const sd=i=>{const s=wrap(i)*P.ds;return s>P.L/2?s-P.L:s}; // signed distance from the start line
const samp=d=>wrap(Math.round(d/P.ds));
function at(d,x,h=0,p=P){let u=d/p.ds%p.n;if(u<0)u+=p.n;const i=Math.floor(u)%p.n,j=(i+1)%p.n,t=u-Math.floor(u);
 const nx=lerp(p.NX[i],p.NX[j],t),nz=lerp(p.NZ[i],p.NZ[j],t);return[lerp(p.X[i],p.X[j],t)+nx*x,lerp(p.Y[i],p.Y[j],t)-lerp(p.B[i],p.B[j],t)*clamp(x,-9,9)+h,lerp(p.Z[i],p.Z[j],t)+nz*x]}
function dir(d,p=P){let u=d/p.ds%p.n;if(u<0)u+=p.n;const i=Math.floor(u)%p.n,j=(i+1)%p.n,t=u-Math.floor(u),x=lerp(p.TX[i],p.TX[j],t),z=lerp(p.TZ[i],p.TZ[j],t),l=Math.hypot(x,z);return{x:x/l,z:z/l,y:(p.Y[j]-p.Y[i])/p.ds,b:lerp(p.B[i],p.B[j],t)}}
/* rigid local frame at a spot beside the track: (s forward, h up, x right) -> world */
const spot=(d,x,yaw=0)=>{const o=at(d,x),t=dir(d),c=Math.cos(yaw),s=Math.sin(yaw),fx=t.x*c-t.z*s,fz=t.z*c+t.x*s;return(a,h,b)=>[o[0]+fx*a-fz*b,o[1]+h,o[2]+fz*a+fx*b]};
const free=(X,Z,Y=0,yaw=0)=>{const c=Math.cos(yaw),s=Math.sin(yaw);return(a,h,b)=>[X+c*a-s*b,Y+h,Z+s*a+c*b]};
/* nearest point of the road: i = sample, D = distance, side = -1 left / 1 right, y = height of the road there */
function close(x,z){
 const I=P.I,n=P.n,D2=j=>(P.X[j]-x)**2+(P.Z[j]-z)**2;let b=1e12,i=-1;
 if(x>I.x-40&&x<I.X+40&&z>I.z-40&&z<I.Z+40){const u=Math.floor((x-I.x)/40)+1,v=Math.floor((z-I.z)/40)+1;for(let r=-1;r<2;r++)for(let q=-1;q<2;q++){const l=I.c[(v+r)*I.nx+u+q];if(l&&u+q>=0&&u+q<I.nx)for(const j of l){const e=D2(j);if(e<b){b=e;i=j}}}}
 if(i<0||b>1600){const u=clamp((x-I.fx)/64,0,I.fn-1.01)|0,v=clamp((z-I.fz)/64,0,I.fm-1.01)|0;
  for(const c of[0,1,I.fn,I.fn+1]){let j=I.f[v*I.fn+u+c],e=D2(j);for(let st=8;st;st>>=1)for(let go=1;go;){go=0;for(const k of[-st,st]){const q=(j+k+n)%n,f=D2(q);if(f<e){e=f;j=q;go=1}}}if(e<b){b=e;i=j}}}
 let B=1e12,y=0;for(const a of[(i+n-1)%n,i]){const c=(a+1)%n,ux=P.X[c]-P.X[a],uz=P.Z[c]-P.Z[a],t=clamp(((x-P.X[a])*ux+(z-P.Z[a])*uz)/(ux*ux+uz*uz),0,1),e=(P.X[a]+ux*t-x)**2+(P.Z[a]+uz*t-z)**2;if(e<B){B=e;y=lerp(P.Y[a],P.Y[c],t)}}
 return{i,D:Math.sqrt(B),side:(x-P.X[i])*P.NX[i]+(z-P.Z[i])*P.NZ[i]>0?1:-1,y}}

/* ---------- colour, noise ---------- */
const memo={};const C=h=>memo[h]??=(c=>[c.r,c.g,c.b])(new THREE.Color(h));
const mixc=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
const hash=(x,y)=>{let h=Math.imul(x,374761393)+Math.imul(y,668265263)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296};
const vn=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return lerp(lerp(hash(i,j),hash(i+1,j),a),lerp(hash(i,j+1),hash(i+1,j+1),a),b)};
const fbm=(x,y,o=5)=>{let s=0,a=.5,t=0;for(let i=0;i<o;i++){s+=a*vn(x,y);t+=a;x=x*2.03+17.1;y=y*2.03+9.2;a*=.5}return s/t};
const ridge=(x,y,o=5)=>{let s=0,a=.5,t=0;for(let i=0;i<o;i++){const v=1-Math.abs(vn(x,y)*2-1);s+=a*v*v;t+=a;x=x*2.07+11.3;y=y*2.07+5.7;a*=.5}return s/t};

/* ---------- textures ---------- */
const FONT='"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';
function tex(w,h,f,o={}){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=o.an??8;if(o.rep!==0)t.wrapS=t.wrapT=THREE.RepeatWrapping;return t}
let grainC;
function grain(){ // tileable speckle, reused by most surfaces
 if(grainC)return grainC;grainC=document.createElement('canvas');grainC.width=grainC.height=256;const g=grainC.getContext('2d'),m=g.createImageData(256,256);
 for(let i=0;i<m.data.length;i+=4){const v=Math.random()<.5?0:255;m.data[i]=m.data[i+1]=m.data[i+2]=v;m.data[i+3]=Math.random()**2*90}g.putImageData(m,0,0);return grainC}
const speck=(g,w,h,a,k=1)=>{g.save();g.globalAlpha=a;const p=g.createPattern(grain(),'repeat');g.scale(k,k);g.fillStyle=p;g.fillRect(0,0,w/k,h/k);g.restore()};
/* 14 m across, 16 m along */
const asphalt=lines=>tex(1024,1024,(g,w,h)=>{
 const m=w/14;g.fillStyle=T.road;g.fillRect(0,0,w,h);speck(g,w,h,.34);speck(g,w,h,.09,3);speck(g,w,h,.09,24);
 const wear=(x,r,a)=>{const l=g.createLinearGradient((x-r)*m,0,(x+r)*m,0);l.addColorStop(0,'rgba(14,16,18,0)');l.addColorStop(.5,`rgba(14,16,18,${a})`);l.addColorStop(1,'rgba(14,16,18,0)');g.fillStyle=l;g.fillRect((x-r)*m,0,2*r*m,h)};
 if(!lines)return;
 wear(7,4.6,.16);wear(5.4,1,.1);wear(8.6,1,.1);g.fillStyle='rgba(20,22,24,.4)';for(const x of[3.5,10.5])g.fillRect(x*m-1,0,2,h);
 g.fillStyle='#e9ebe8';for(const x of[.42,13.58])g.fillRect((x-.08)*m,0,.16*m,h);
 g.globalCompositeOperation='multiply';speck(g,w,h,.22);g.globalCompositeOperation='source-over'});
const turfT=()=>tex(512,1024,g=>{soil.grass(g);const c=g.getImageData(0,0,512,512);g.putImageData(c,0,512);g.fillStyle='rgba(255,255,240,.12)';g.fillRect(0,0,512,512);g.fillStyle='rgba(20,40,10,.2)';g.fillRect(0,512,512,512)}); // mown in stripes of 8 m
const kerbT=()=>tex(64,256,g=>{g.fillStyle='#c4202a';g.fillRect(0,0,64,128);g.fillStyle='#eff0ee';g.fillRect(0,128,64,128);speck(g,64,256,.16);g.fillStyle='rgba(10,12,14,.16)';g.fillRect(0,0,16,256)},{an:8});
const rubT=()=>tex(32,256,g=>{for(let y=0;y<256;y++){const v=y/255,a=ss(0,.3,v)*ss(1,.72,v);for(let x=0;x<32;x+=2){g.fillStyle=`rgba(8,9,10,${a*(.5+Math.random()*.5)*Math.min(1,Math.min(x+2,32-x)/6)})`;g.fillRect(x,y,2,1)}}},{rep:0,an:8});

const soil={ // ground detail; the colour itself comes from the vertices
 grass:g=>{g.fillStyle='#d2d6c8';g.fillRect(0,0,512,512);for(let i=0;i<15000;i++){const v=150+Math.random()*105|0,x=Math.random()*512,y=Math.random()*512,l=4+Math.random()*9,a=Math.random()*TAU;g.strokeStyle=`rgba(${v-14},${v},${v-50},.5)`;g.lineWidth=1+Math.random();for(const[ox,oy]of[[0,0],[x>500?-512:0,y>500?-512:0]]){g.beginPath();g.moveTo(x+ox,y+oy);g.lineTo(x+ox+Math.cos(a)*l,y+oy+Math.sin(a)*l);g.stroke()}}}, 
 pave:g=>{g.fillStyle='#cfd2d4';g.fillRect(0,0,512,512);speck(g,512,512,.3);speck(g,512,512,.2,8);g.strokeStyle='rgba(40,44,48,.5)';g.lineWidth=2;for(let i=0;i<=512;i+=64){g.strokeRect(-4,i,520,64);g.beginPath();g.moveTo(i,-4);g.lineTo(i,516);g.stroke()}}
};
const canopy={ // seen from far away: crowns and the gaps between them
 green:g=>{g.fillStyle='#3c4a30';g.fillRect(0,0,512,512);for(let i=0;i<1500;i++){const x=Math.random()*512,y=Math.random()*512,r=7+Math.random()*13,v=Math.random();for(const ox of[-512,0,512])for(const oy of[-512,0,512]){if(x+ox<-22||x+ox>534||y+oy<-22||y+oy>534)continue;g.fillStyle='rgba(28,36,24,.55)';g.beginPath();g.arc(x+ox+3,y+oy+4,r,0,7);g.fill();g.fillStyle=`hsl(${74+v*28},${24+v*14}%,${50+v*20}%)`;g.beginPath();g.arc(x+ox,y+oy,r*.9,0,7);g.fill();g.fillStyle='rgba(255,255,220,.22)';g.beginPath();g.arc(x+ox-r*.25,y+oy-r*.3,r*.5,0,7);g.fill()}}}
};
const gravelT=()=>tex(256,256,g=>{g.fillStyle='#b9a885';g.fillRect(0,0,256,256);for(let i=0;i<5200;i++){const v=Math.random();g.fillStyle=v<.33?'#8f8163':v<.66?'#d6c8a6':'#a89878';g.beginPath();g.ellipse(Math.random()*256,Math.random()*256,1+Math.random()*2.4,1+Math.random()*1.8,Math.random()*3,0,7);g.fill()}});
const fenceT=()=>tex(128,128,g=>{g.clearRect(0,0,128,128);g.strokeStyle='rgba(196,204,210,.8)';g.lineWidth=2;for(let i=-128;i<256;i+=16){g.beginPath();g.moveTo(i,0);g.lineTo(i+128,128);g.moveTo(i+128,0);g.lineTo(i,128);g.stroke()}g.fillStyle='rgba(150,160,168,1)';g.fillRect(0,0,128,3);g.fillRect(0,62,128,3)});
const ADS=[['極速狂飆','#c4121c','#fff'],['全力衝線','#10202a','#ffd21f'],['極限甩尾','#f2f2ef','#c4121c'],['氮氣加速','#0c6fae','#fff'],['SPEED','#ffd21f','#10202a'],['安全駕駛','#1d7a4c','#fff'],['衝衝衝','#e8691c','#fff'],['國際賽道','#f2f2ef','#10202a']];
const adsT=()=>tex(1024,1024,g=>{for(let i=0;i<16;i++){const[t,b,f]=ADS[i%8],x=(i%2)*512,y=(i>>1)*128,v=i>7;g.fillStyle=v?f:b;g.fillRect(x,y,512,128);g.fillStyle=v?b:f;g.save();g.beginPath();g.rect(x,y,512,128);g.clip();
  if(i%3===0){g.globalAlpha=.16;for(let k=0;k<9;k++){g.beginPath();g.moveTo(x+k*70-60,y+128);g.lineTo(x+k*70-20,y);g.lineTo(x+k*70+6,y);g.lineTo(x+k*70-34,y+128);g.fill()}g.globalAlpha=1}
  g.textAlign='center';g.textBaseline='middle';g.font='italic 900 '+(t.length>4?92:96)+'px '+FONT;g.fillText(t,x+250,y+68);g.restore();g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=3;g.strokeRect(x+1,y+1,510,126)}},{rep:0});
const ad=i=>{const x=(i%2)/2,y=1-((i>>1)%8+1)/8;return[x+.002,y+.002,x+.498,y+.123]};
const crowdT=()=>tex(2048,256,g=>{g.clearRect(0,0,2048,256);const sh=['#c8323a','#f1f1ee','#2a62b8','#f0c032','#22262b','#e0762a','#7a8a98','#2f9457','#b9c6cf','#8d3f8f','#f1f1ee','#dfe3e6'],sk=['#e9bd94','#d9a173','#b57b4f','#8a5a3c'],hr=['#1b1512','#2b1d14','#4a3322','#15120f'];
 for(let r=0;r<2;r++)for(let i=0;i<50;i++){if(Math.random()<.1)continue;const x=i*41+10+Math.random()*8,y=128*r+12+Math.random()*12,s=sh[Math.random()*12|0],k=sk[Math.random()*4|0],b=y+118;
  g.fillStyle=s;g.beginPath();g.moveTo(x-3,b);g.lineTo(x-2,y+40);g.quadraticCurveTo(x,y+30,x+10,y+28);g.lineTo(x+20,y+28);g.quadraticCurveTo(x+31,y+30,x+33,y+40);g.lineTo(x+34,b);g.fill();
  g.fillStyle='rgba(0,0,0,.18)';g.fillRect(x+22,y+34,11,80);g.fillStyle=k;g.fillRect(x+12,y+20,7,11);g.beginPath();g.ellipse(x+15.5,y+13,8.5,10.5,0,0,7);g.fill();
  g.fillStyle=Math.random()<.25?sh[Math.random()*12|0]:hr[Math.random()*4|0];g.beginPath();g.ellipse(x+15.5,y+8,9.4,8,0,Math.PI,TAU);g.fill();if(Math.random()<.14){g.fillStyle=k;g.save();g.translate(x+2,y+36);g.rotate(-.35);g.fillRect(-4,-34,7,36);g.restore();g.fillStyle=sh[Math.random()*12|0];g.fillRect(x-20,y-6,20,13)}}},{an:4});

/* ---------- batches: everything of one material shares its buffers and is cut into squares of the map, so what is out of sight is skipped ---------- */
const CELLS={fa:1100,fb:1100,roof:1600,lit:640,pane:640,pool:640,flat:480,metal:480,wood:640,ads:640,paint:640,signs:640,chev:640,glass:640,team:640};
function piece(at,ix,m,o={}){
 const g=new THREE.BufferGeometry();for(const k in at)g.setAttribute(k,at[k]);g.setIndex(ix);const p=at.position.array,a=[1e9,1e9,1e9],b=[-1e9,-1e9,-1e9];for(const i of ix)for(let c=0;c<3;c++){const v=p[i*3+c];if(v<a[c])a[c]=v;if(v>b[c])b[c]=v}
 g.boundingSphere=new THREE.Sphere(new THREE.Vector3((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2),Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])/2);
 const q=new THREE.Mesh(g,m);q.castShadow=!!o.cast;q.receiveShadow=o.receive!==false;if(o.order)q.renderOrder=o.order;if(o.far)watch(q,o.far);G.add(q);return q}
let seen; // what is only drawn between two distances from the camera: {o, c = centre, lo, hi = squares of the distances}
const watch=(o,far,near=0,c)=>{const s=(o.isInstancedMesh?o:o.geometry).boundingSphere;seen.push({o,c:c||s.center,lo:near*near,hi:(c?far:far+s.radius)**2})};
const cull=p=>{for(const q of seen){const d=q.c.distanceToSquared(p);q.o.visible=d>=q.lo&&d<q.hi}};
/* long surfaces in two versions: squares near the camera with every point, blocks of several squares with few points further away. parts = {block: {near: [index lists], far: [indices]}} */
function levels(at,parts,m,o){for(const{near,far}of Object.values(parts)){const q=piece(at,far,m,{...o,far:0}),s=q.geometry.boundingSphere,r=s.radius+o.swap;q.visible=false;watch(q,o.far||1e5,r,s.center);for(const ix of Object.values(near))watch(piece(at,ix,m,{...o,far:0}),r,0,s.center)}}
const F3=(v,s)=>new THREE.Float32BufferAttribute(v,s);
class Bag{
 constructor(cell=480){this.w=cell;this.p=[];this.n=[];this.c=[];this.t=[];this.g=new Map()}
 /* a,b,c,d anticlockwise seen from the front; lo = brightness of the a-b side (cheap ambient occlusion) */
 quad(a,b,c,d,col,uv=[0,0,1,1],lo=1){
  const k=this.p.length/3,ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2];let x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;const l=Math.hypot(x,y,z)||1;x/=l;y/=l;z/=l;
  this.p.push(...a,...b,...c,...d);for(let j=0;j<4;j++){this.n.push(x,y,z);const m=j<2?lo:1;this.c.push(col[0]*m,col[1]*m,col[2]*m)}
  this.t.push(uv[0],uv[1],uv[2],uv[1],uv[2],uv[3],uv[0],uv[3]);const s=Math.floor(a[0]/this.w)*9973+Math.floor(a[2]/this.w);let i=this.g.get(s);if(!i)this.g.set(s,i=[]);i.push(k,k+1,k+2,k,k+2,k+3)}
 /* box in a local frame F(s,h,x); faces: r l f b t u(nder) */
 box(F,s0,s1,h0,h1,x0,x1,col,o={}){const k=o.skip??'u',q=(f,a,b,c,d,lo)=>{if(!k.includes(f))this.quad(a,b,c,d,o[f]||col,o.uv,lo)},A=o.ao??.72;
  q('r',F(s0,h0,x1),F(s1,h0,x1),F(s1,h1,x1),F(s0,h1,x1),A);q('l',F(s1,h0,x0),F(s0,h0,x0),F(s0,h1,x0),F(s1,h1,x0),A);
  q('f',F(s1,h0,x1),F(s1,h0,x0),F(s1,h1,x0),F(s1,h1,x1),A);q('b',F(s0,h0,x0),F(s0,h0,x1),F(s0,h1,x1),F(s0,h1,x0),A);
  q('t',F(s0,h1,x0),F(s0,h1,x1),F(s1,h1,x1),F(s1,h1,x0));q('u',F(s1,h0,x0),F(s1,h0,x1),F(s0,h0,x1),F(s0,h0,x0))}
 /* strip along the road between two points of the cross-section; faces the track, or up. xa,xb are distances from the centre line on that side */
 strip(d0,d1,side,xa,ha,xb,hb,col,uv=[0,0,1,1],lo=1){
  const a=at(d0,side*xa,ha),b=at(d0,side*xb,hb),c=at(d1,side*xb,hb),d=at(d1,side*xa,ha),k=this.p.length/3;
  if(side>0)this.quad(a,b,c,d,col,uv);else this.quad(d,c,b,a,col,uv);
  const t=this.t,m=t.length-8,[u0,v0,u1,v1]=uv,z=side>0?[u1,v0,u1,v1,u0,v1,u0,v0]:[u1,v0,u1,v1,u0,v1,u0,v0];for(let j=0;j<8;j++)t[m+j]=z[j];
  if(lo!==1)for(const j of[0,3]){const e=(k+j)*3;this.c[e]*=lo;this.c[e+1]*=lo;this.c[e+2]*=lo}}
 along(d0,d1,...a){for(let d=d0;d<d1-.01;){const e=Math.min(d1,(Math.floor(d/P.ds+1e-4)+1)*P.ds);this.strip(d,e,...a);d=e}}
 mesh(m,o={}){if(!this.g.size)return null;const A={position:F3(this.p,3),normal:F3(this.n,3),color:F3(this.c,3),uv:F3(this.t,2)};let q;for(const ix of this.g.values())q=piece(A,ix,m,o);return q}
}
let bags;const bag=n=>bags[n]??=new Bag(CELLS[n]);
/* smooth surfaces that follow the road: row(i) -> [[x,h,u],...] from left to right, facing up */
class Sheet{
 constructor(){this.p=[];this.c=[];this.t=[];this.ix=[];this.g={}}
 add(i0,i1,row,o={}){let m=0;const base=this.p.length/3;
  for(let i=i0;i<=i1;i++){const r=row(i),j=wrap(i);m=r.length;for(const[x,h,u]of r){const X=P.X[j]+P.NX[j]*x,Z=P.Z[j]+P.NZ[j]*x,Y=P.Y[j]+bank(j,x)+h;this.p.push(X,Y,Z);if(o.world)this.t.push(X/o.world,Z/o.world);else this.t.push(u??x/7,o.v?o.v(i):i*P.ds/(o.rep||1));const k=o.col?o.col(X,Z,Y,x,i):o.tint||[1,1,1];this.c.push(k[0],k[1],k[2])}}
  const quad=(l,i,k)=>{for(let j=0;j<m-1;j++){const a=base+i*m+j,b=base+k*m+j;l.push(a,a+1,b,a+1,b+1,b)}},N=i1-i0;
  for(let i=0;i<N;i++){const s=Math.floor(wrap(i0+i)/80),p=this.g[s>>1]??={near:{},far:[]};quad(p.near[s]??=[],i,i+1);quad(this.ix,i,i+1);if(i%4===0)quad(p.far,i,Math.min(i+4,N))}}
 mesh(m,o={}){if(!this.ix.length)return;const A={position:F3(this.p,3),color:F3(this.c,3),uv:F3(this.t,2)},t=new THREE.BufferGeometry();t.setAttribute('position',A.position);t.setIndex(this.ix);t.computeVertexNormals();A.normal=t.attributes.normal;t.dispose();
  if(o.swap)levels(A,this.g,m,o);else for(const p of Object.values(this.g))piece(A,Object.values(p.near).flat(),m,o)}
}
let sheets;const sheet=n=>sheets[n]??=new Sheet();

/* ---------- ground ---------- */
const inPit=i=>{const s=sd(i);return s>=PIT.yard[0]-.1&&s<=PIT.out1+8.1};
const flat=n=>(n.side<0?P.fl:P.fr)[n.i]; // how far the ground is kept level with the road
/* heights between the points of a coarse table, rounded like the road itself */
const soft=(f,nx,nz,u,v)=>{u=clamp(u,1,nx-2.01);v=clamp(v,1,nz-2.01);const i=Math.floor(u),j=Math.floor(v),w=t=>[(1-t)**3/6,(3*t**3-6*t*t+4)/6,(-3*t**3+3*t*t+3*t+1)/6,t**3/6],a=w(u-i),b=w(v-j);let s=0;for(let q=0;q<4;q++)for(let p=0;p<4;p++)s+=a[p]*b[q]*f((j+q-1)*nx+i+p-1);return s};
let land; // height of the open country around this circuit
function survey(){const D=T.dem,I=P.I;if(!D){land=(x,z)=>soft(k=>I.h[k],I.fn,I.fm,(x-I.fx)/64,(z-I.fz)/64);return}
 const raw=atob(D.b),f=k=>raw.charCodeAt(k)*D.k+D.lo;land=(x,z)=>soft(f,D.nx,D.nz,(x-D.x)/D.s,(z-D.z)/D.s)}
function height(x,z,n=close(x,z)){
 const f=flat(n);if(n.D<=f*.5)return n.y-.4;const g=land(x,z),L=LAND[T.id],b=lerp(n.y,g,ss(f*.5,f+26,n.D))-.4,t=ss(f,f+(L.blend||70),n.D);return t>0?lerp(b,L.h(x,z,n,g),t):b}
const patch=(x,z,s)=>fbm(x/s+3.7,z/s+1.9,3);
/* hedged fields: one colour for every plot */
const plot=(x,z,a)=>{const u=x*.94+z*.34,v=z*.94-x*.34,j=Math.floor(v/118),i=Math.floor(u/(150+hash(j,7)*90)+hash(j,3)*9);return a[Math.floor(hash(i,j)*a.length)]};
const LAND={
 cat:{h:(x,z,n,g)=>g+(patch(x,z,60)-.5)*5+ss(950,2900,n.D)*(ridge(x/1250+3,z/1250)*520+ridge(x/330,z/330,4)*80),
  c(x,z,h,s,n){const v=fbm(x/34,z/34,4),f=patch(x,z,170);let c=mixc(C('#75864a'),C('#a59a62'),v);c=mixc(c,C('#586b3c'),ss(.44,.66,f));if(n.D>170)c=mixc(c,mixc(C(plot(x,z,['#b7a566','#8a9a55','#9c8a5c','#a7ad6a','#7e9350'])),C('#6f7d48'),v*.5),.72*ss(170,210,n.D)*ss(1400,900,n.D));return mixc(mixc(c,C('#77886f'),ss(1100,2600,n.D)*.7),mixc(C('#8d8271'),C('#b5a78c'),v),ss(.5,1,s))},
  wild:(x,z,h,n)=>.25+.75*ss(.46,.6,patch(x,z,150))},
 rbr:{h:(x,z,n,g)=>g+(patch(x,z,70)-.5)*6+ss(900,3100,n.D)*(ridge(x/1050+2.4,z/1050+5.2)*1150+ridge(x/290,z/290,4)*170),
  c(x,z,h,s,n){const v=fbm(x/36,z/36,4),f=patch(x,z,200);let c=mixc(C('#5f9140'),C('#88a850'),v);c=mixc(c,C('#4b7635'),ss(.45,.68,f));if(n.D>150)c=mixc(c,C(plot(x,z,['#6c9c46','#8fb054','#7aa24a','#a3b35e','#5d8c40'])),.6*ss(150,200,n.D)*ss(1300,800,n.D));
   const up=h-T.ctrl[0][2],rk=mixc(C('#6f767c'),C('#949a9c'),v);c=mixc(c,C('#39583a'),ss(900,1300,n.D)*ss(520,330,up));c=mixc(c,rk,ss(.55,1.05,s)*ss(200,420,up)+ss(430,640,up)*.85);return mixc(c,C('#f3f7fb'),ss(560,760,up+(v-.5)*240)*ss(1.5,.75,s))},
  wild:(x,z,h,n)=>ss(620,380,h-T.ctrl[0][2])*(.15+.85*ss(.44,.58,patch(x,z,210)))},
 nr:{h:(x,z,n,g)=>{const lk=LAKE.in(x,z),hill=g+(patch(x,z,90)-.42)*26+ss(330,1500,n.D)*(ridge(x/880+1.3,z/880+4.1)*760+ridge(x/250,z/250,4)*130);return lerp(hill,LAKE.y-5.5,lk)},
  c(x,z,h,s,n){const v=fbm(x/32,z/32,4),f=patch(x,z,180);let c=mixc(C('#6a8842'),C('#9a9a58'),v);c=mixc(c,C('#4f6d38'),ss(.44,.66,f));if(h<LAKE.y+2.2&&LAKE.in(x,z)>.02)c=mixc(C('#b3a684'),C('#6d7560'),ss(LAKE.y+.3,LAKE.y-2,h));const rk=mixc(C('#68717a'),C('#8f979c'),v);c=mixc(c,C('#3e5a3c'),ss(420,760,n.D)*ss(330,190,h));c=mixc(c,rk,ss(.5,1,s)*ss(90,240,h)+ss(230,380,h)*.9);return mixc(c,C('#f2f6fb'),ss(300,450,h+(v-.5)*190)*ss(1.6,.8,s))},
  wild:(x,z,h,n)=>h<LAKE.y+1?0:ss(380,210,h)*(.3+.7*ss(.4,.55,patch(x,z,190)))},
 bay:{h:(x,z,n,g)=>x<BAYX?-9:x>900?-.4+ss(900,2600,x)*ridge(x/800,z/800)*150:-.4,c:(x,z,h,s,n)=>{const v=.82+.3*fbm(x/20,z/20,3);return mul(C(n.D>700?'#1d2740':'#4d5563'),v)}},
 lm:{h:(x,z,n,g)=>g+(patch(x,z,80)-.5)*4+ss(1200,3200,n.D)*ridge(x/1300+2,z/1300)*90,
  c(x,z,h,s,n){const v=fbm(x/34,z/34,4);let c=mixc(C('#6c8c42'),C('#8f9a52'),v);c=mixc(c,C('#55733a'),ss(.44,.66,patch(x,z,170)));if(n.D>75)c=mixc(c,mul(C(plot(x,z,['#cdb469','#7f9c4c','#d6c07a','#8f7a54','#6e9345','#b9a75f'])),.9+.2*v),.85*ss(75,95,n.D));return mixc(c,C('#7f8f78'),ss(1500,3000,n.D)*.6)},
  wild:(x,z,h,n)=>ss(.5,.62,patch(x,z,320))*.95},
 nos:{h:(x,z,n,g)=>g+(patch(x,z,70)-.5)*6+ss(1100,3000,n.D)*ridge(x/1150+4,z/1150+1)*230,blend:46,
  c(x,z,h,s,n){const v=fbm(x/32,z/32,4);let c=mixc(C('#567c3a'),C('#7b8f4c'),v);c=mixc(c,C('#456530'),ss(.42,.64,patch(x,z,160)));c=mixc(c,C('#8b7d66'),ss(.7,1.2,s)*ss(60,24,n.D));return mixc(c,C('#64786a'),ss(1500,3000,n.D)*.6)},
  wild:(x,z,h,n)=>.35+.65*ss(.36,.5,patch(x,z,230))}
};
const LAKE={x:1012,z:770,rx:205,rz:420,y:-11.5,in(x,z){const u=(x-this.x)/this.rx,v=(z-this.z)/this.rz,r=Math.sqrt(u*u+v*v)+(fbm(x/70,z/70,3)-.5)*.3;return ss(1.02,.8,r)}}; // north highland: the lake inside the last group of bends
const BAYX=-742; // harbour: the quay; west of it is the sea
/* squares of 40 m, cut into 5 x 5 near the road; wider and wider ones up to the horizon */
function terrain(){
 const B=40,K=5,TB=12,I=P.I,M=360,p=[],t=[],c=[],fa=[],all=[],parts={},lows=new Map(),L=LAND[T.id],id=new Map(),x0=Math.floor((I.x-M)/B)*B,z0=Math.floor((I.z-M)/B)*B,nx=Math.ceil((I.X+M-x0)/B),nz=Math.ceil((I.Z+M-z0)/B),fine=new Uint8Array(nx*nz),near=[];
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const n=close(x0+(i+.5)*B,z0+(j+.5)*B);fine[j*nx+i]=n.D<(T.night?0:Math.max(T.flat+78,flat(n)*.5+34))?1:0}
 const put=(x,z,h)=>{const n=close(x,z),y=h??height(x,z,n);near.push(n);p.push(x,y,z);t.push(x/7,z/7);return p.length/3-1},is=(i,j)=>i>=0&&j>=0&&i<nx&&j<nz&&fine[j*nx+i];
 const vert=(u,v)=>{const k=v*100003+u;let q=id.get(k);if(q!==undefined)return q;const a=u%K,b=v%K;let h;
  if(a&&!b){const i=(u-a)/K,j=v/K;if(!is(i,j)||!is(i,j-1))h=lerp(p[vert(u-a,v)*3+1],p[vert(u-a+K,v)*3+1],a/K)}else if(b&&!a){const i=u/K,j=(v-b)/K;if(!is(i,j)||!is(i-1,j))h=lerp(p[vert(u,v-b)*3+1],p[vert(u,v-b+K)*3+1],b/K)}
  q=put(x0+u*B/K,z0+v*B/K,h);id.set(k,q);return q};
 const face=(l,a,b,c2,d)=>l.push(a,c2,b,b,c2,d),low=k=>{let q=lows.get(k);if(q===undefined){const n=near[k];q=k;if(n.D<64){near.push(n);p.push(p[k*3],p[k*3+1]-1.4,p[k*3+2]);t.push(t[k*2],t[k*2+1]);q=p.length/3-1}lows.set(k,q)}return q};
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a0=i/TB|0,b0=j/TB|0,q=parts[(a0>>1)*100+(b0>>1)]??={near:{},far:[]},l=q.near[a0*100+b0]??=[],s=fine[j*nx+i]?1:K,V=[[0,0],[K,0],[0,K],[K,K]].map(([a,b])=>vert(i*K+a,j*K+b));face(q.far,...V.map(low));for(let b=0;b<K;b+=s)for(let a=0;a<K;a+=s){const u=i*K+a,v=j*K+b;const f=[vert(u,v),vert(u+s,v),vert(u,v+s),vert(u+s,v+s)];face(l,...f);face(all,...f)}}
 const line=(a,n)=>{const o=[];for(let i=0;i<=n;i++)o.push(a+i*B);let g=B*1.15,A=o[0],Z=o.at(-1);for(let i=0;i<21;i++){A-=g;Z+=g;o.unshift(A);o.push(Z);g*=1.125}return o},xs=line(x0,nx),zs=line(z0,nz),E=21,out=new Map(),wide={};
 const far=(i,j)=>{const u=i-E,v=j-E;if(u>=0&&v>=0&&u<=nx&&v<=nz)return vert(u*K,v*K);const k=j*4001+i;let q=out.get(k);if(q===undefined)out.set(k,q=put(xs[i],zs[j]));return q};
 for(let j=0;j<zs.length-1;j++)for(let i=0;i<xs.length-1;i++){if(i>=E&&j>=E&&i<E+nx&&j<E+nz)continue;const f=[far(i,j),far(i+1,j),far(i,j+1),far(i+1,j+1)];face(wide[Math.floor(i/(xs.length/3))*3+Math.floor(j/(zs.length/3))]??=[],...f);face(all,...f)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',F3(p,3));g.setIndex(all);g.computeVertexNormals();const nn=g.attributes.normal;for(const[k,q]of lows)if(q!==k)nn.setXYZ(q,nn.getX(k),nn.getY(k),nn.getZ(k));
 for(let k=0;k<near.length;k++){const x=p[k*3],y=p[k*3+1],z=p[k*3+2],q=L.c(x,z,y,(1-nn.getY(k))*3,near[k]);c.push(q[0],q[1],q[2]);fa.push(T.night?0:ss(T.flat+44,T.flat+150,near[k].D)*(L.wild?.(x,z,y,near[k])??1))}
 const A={position:g.attributes.position,normal:nn,uv:F3(t,2),color:F3(c,3),far:F3(fa,1)};g.dispose();for(const ix of Object.values(wide))piece(A,ix,mat.ground);levels(A,parts,mat.ground,{swap:780})}

/* ---------- materials ---------- */
let mat;
let day=null; // the 24 hours: {dusk: what changes when it gets dark, homes, zones, ...}. null in every other race
const shine=(m,v)=>{if(!day||!m.map)return m;m.emissive=new THREE.Color('#ffffff');m.emissiveMap=m.map;m.emissiveIntensity=0;day.dusk.push(k=>{m.emissiveIntensity=v*k});return m}; // a board that is lit when it gets dark
/* a road that can get wet: dark, and where the water stands it mirrors the sky. wet = how wet, from 0 to 1, ink = what is left of the colour of the asphalt then, glint = shine of the sun, pud = where the puddles are */
let soak;
const wetten=m=>{m.onBeforeCompile=q=>{Object.assign(q.uniforms,soak);q.vertexShader=q.vertexShader.replace('void main() {','varying vec2 vW;\nvoid main() {').replace('#include <project_vertex>','#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xz;');
 q.fragmentShader=q.fragmentShader.replace('void main() {','varying vec2 vW;uniform float wet,ink,glint;uniform sampler2D pud;\nvoid main() {float water=0.;')
  .replace('#include <color_fragment>','#include <color_fragment>\nif(wet>.001){float n=texture2D(pud,vW*.017).r*.62+texture2D(pud,vW.yx*.067+.3).r*.38;water=smoothstep(1.02-wet*.66,1.14-wet*.46,n);diffuseColor.rgb*=mix(1.,ink,wet)*mix(1.,.55,water);}')
  .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,mix(.34,.05,water),wet);')
  .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.directSpecular*=glint;')}};
const puddleT=()=>{const n=256,v=new Float32Array(n*n);for(let y=0;y<n;y++)for(let x=0;x<n;x++){let s=0,k=.5;for(let o=0,f=4;o<5;o++,f*=2,k*=.5){const X=x/n*f,Y=y/n*f,i=Math.floor(X),j=Math.floor(Y),a=X-i,b=Y-j,h=(p,q)=>{const t=Math.sin(((p%f+f)%f)*127.1+((q%f+f)%f)*311.7+o*74.7)*43758.5453;return t-Math.floor(t)},e=a*a*(3-2*a),g=b*b*(3-2*b);s+=k*lerp(lerp(h(i,j),h(i+1,j),e),lerp(h(i,j+1),h(i+1,j+1),e),g)}v[y*n+x]=s}
 const r=[...v].sort((a,b)=>a-b),lo=r[Math.floor(n*n*.03)],hi=r[Math.floor(n*n*.97)],t=tex(n,n,g=>{const q=g.createImageData(n,n);for(let i=0;i<n*n;i++){const c=255*clamp((v[i]-lo)/(hi-lo),0,1);q.data[i*4]=q.data[i*4+1]=q.data[i*4+2]=c;q.data[i*4+3]=255}g.putImageData(q,0,0)});t.colorSpace=THREE.NoColorSpace;return t};
function materials(){
 const L=o=>new THREE.MeshLambertMaterial(o),S=o=>new THREE.MeshStandardMaterial(o),paint={polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2};
 const wild=tex(512,512,canopy.green),ground=L({map:tex(512,512,soil[T.id==='bay'?'pave':'grass']),vertexColors:true});
 ground.onBeforeCompile=q=>{q.uniforms.wild={value:wild};q.vertexShader=q.vertexShader.replace('void main() {','attribute float far;varying float vF;\nvoid main() {\nvF=far;');
  q.fragmentShader=q.fragmentShader.replace('void main() {','uniform sampler2D wild;varying float vF;\nvoid main() {').replace('#include <color_fragment>','#include <color_fragment>\nif(vF>0.){vec3 w=texture2D(wild,vMapUv*.082).rgb*texture2D(wild,vMapUv*.0231+.37).rgb*2.1;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*w,vF);}')};
 ground.addEventListener('dispose',()=>wild.dispose());
 mat={ground,turf:L({map:turfT(),vertexColors:true}),kerb:L({map:kerbT(),vertexColors:true}),
  road:S({map:asphalt(1),roughness:T.night?.5:.86,metalness:0,envMapIntensity:T.night?.62:.32,vertexColors:true}),
  tar:S({map:asphalt(0),roughness:T.night?.6:.92,envMapIntensity:T.night?.55:.3,vertexColors:true}),
  rub:new THREE.MeshBasicMaterial({map:rubT(),transparent:true,depthWrite:false,opacity:T.night?.34:.4,...paint}),
  flat:L({vertexColors:true}),metal:S({vertexColors:true,roughness:.42,metalness:.75}),glass:S({vertexColors:true,roughness:.08,metalness:.35,envMapIntensity:1.25}),
  lit:new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false}),paint:L({vertexColors:true,...paint}),
  ads:T.night?new THREE.MeshBasicMaterial({map:adsT(),vertexColors:true}):L({map:adsT(),vertexColors:true}),
  crowd:L({map:crowdT(),vertexColors:true,alphaTest:.4,side:2}),fence:new THREE.MeshBasicMaterial({map:fenceT(),transparent:true,depthWrite:false,side:2,alphaTest:.05,opacity:T.night?.3:.55,color:T.night?'#7d8ea8':'#dfe6ea'}),
  signs:new THREE[T.night?'MeshBasicMaterial':'MeshLambertMaterial']({map:signsT(),vertexColors:true}),chev:new THREE[T.night?'MeshBasicMaterial':'MeshLambertMaterial']({map:chevT(),vertexColors:true}),team:new THREE[T.night?'MeshBasicMaterial':'MeshLambertMaterial']({map:teamT(),vertexColors:true}),
  gravel:L({map:gravelT(),vertexColors:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})};
 {const pud=puddleT();soak={wet:{value:0},ink:{value:T.night?.8:.5},glint:{value:1},pud:{value:pud}};wetten(mat.road);wetten(mat.tar);mat.road.addEventListener('dispose',()=>pud.dispose())}
 if(day){
  for(const[k,v]of[['ads',.42],['signs',.7],['chev',.6],['team',.8],['crowd',.09]])shine(mat[k],v);
  mat.pane=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:0,depthWrite:false,toneMapped:false});mat.cat=new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false});
  const a=new THREE.Color('#dfe6ea'),b=new THREE.Color('#2c3442');day.dusk.push(k=>{mat.fence.color.copy(a).lerp(b,k);mat.fence.opacity=lerp(.55,.34,k);mat.pane.opacity=ss(.1,.8,k);mat.cat.color.setScalar(lerp(.3,1,k))})}
}

/* ---------- road, verges, kerbs ---------- */
const runs=(ok,f,i0=0,i1=P.n)=>{let a=null;for(let i=i0;i<=i1;i++){const y=i<i1&&ok(wrap(i));if(y&&a===null)a=i;if(!y&&a!==null){f(a,i);a=null}}};
function road(){
 const n=P.n,rep=P.L/Math.round(P.L/16),tone=i=>.9+.2*fbm(i*.12,3.3,3),xs=[-HW,-4.9,-2.5,0,2.5,4.9,HW];
 sheet('road').add(0,n,()=>xs.map(x=>[x,0,x/14+.5]),{rep,col:(X,Z,Y,x,i)=>{const j=wrap(i),k=ss(1/420,1/150,Math.abs(P.k[j])),v=tone(j)*(Math.abs(x)>6?.95:1)*(1-.3*k*Math.max(0,1-Math.abs(x-P.rl[j]*.8)/3.4)-.05);return[v,v,v]}});
 // mown grass up to the barrier, then down under the open country
 const a=C(T.turf[0]),b=C(T.turf[1]),land=LAND[T.id].c,tint=(X,Z,Y,x,i)=>{const e=Math.abs(x)-HW,v=fbm(X/26,Z/26,3);let c=mixc(a,b,v);if(e<.3)c=mul(mixc(c,C('#8b8474'),.6),.85);const w=wrap(i),B=(x<0?P.bl:P.br)[w];return e>B-HW+4?mixc(c,land(X,Z,Y,0,{i:w,D:Math.abs(x),side:Math.sign(x),y:Y}),.8):c};
 const row=(s,i)=>{const w=wrap(i),B=(s<0?P.bl:P.br)[w],cl=(s<0?P.cl:P.cr)[w],r=[[s*(HW-.03),-.004],[s*(HW+1),-.03],[s*lerp(HW,B,.5),-.06],[s*B,-.1],[s*Math.min(B+5.5,cl-.5),-.16],[s*Math.min(B+10,cl),-2.8]];return s>0?r:r.reverse()};
 const o={rep:16,col:tint};sheet('turf').add(0,n,i=>row(1,i),o);runs(i=>!(inPit(i)&&inPit(i+1)),(p,q)=>sheet('turf').add(p,q,i=>row(-1,i),o));
 kerbs();gravel();rubber();
}
function kerbs(){ // both sides of every bend
 const rows={1:[[HW-.12,.012,0],[HW+.55,.075,.5],[HW+1.15,.03,.9],[HW+1.2,-.12,1]]};rows[-1]=rows[1].map(([x,h,u])=>[-x,h,u]).reverse();
 const on=new Uint8Array(P.n);for(const b of P.bends)if(b.r<(T.id==='nos'?150:210))for(let i=b.a-4;i<=b.b+6;i++)on[wrap(i)]=1;
 for(const s of[-1,1])runs(i=>on[i]&&!(s<0&&inPit(i)),(a,b)=>sheet('kerb').add(a,b,()=>rows[s],{rep:P.ds}))}
function gravel(){for(const s of[-1,1]){const w=i=>(s<0?P.bl:P.br)[wrap(i)]-T.edge;if(T.night)return;
 runs(i=>w(i)>1.2&&!(s<0&&inPit(i)),(a,b)=>sheet('gravel').add(a,b-1,j=>{const t=ss(1.2,4,w(j)),x0=lerp(HW+3.6,HW+2.2,t),x1=lerp(HW+4,T.edge+w(j)-1.1,t),r=[[s*x0,-.045],[s*lerp(x0,x1,.5),-.02],[s*x1,-.05]];return s>0?r:r.reverse()},{world:3,col:(X,Z)=>{const v=.92+.2*fbm(X*.3,Z*.3,3);return[v,v,v]}}))}}
/* dark lines of rubber into the bends, from the outside to the inside */
function rubber(){for(const b of P.bends){if(b.r>115)continue;const q=b.r<60?5:3;for(let k=0;k<q;k++){const a=b.a*P.ds-rr(30,95),e=b.m*P.ds+rr(-4,34),x0=-b.s*rr(1,4.9),x1=b.s*rr(2.4,5.2),i0=Math.round(a/P.ds),i1=Math.round(e/P.ds);if(i1-i0<6)continue;
 for(const w of[-.8,.8])sheet('rub').add(i0,i1,i=>{const u=(i-i0)/(i1-i0),x=lerp(x0,x1,ss(.3,1,u))+w;return[[x-.13,.014,0],[x+.13,.014,1]]},{v:i=>(i-i0)/(i1-i0)})}}}

/* ---------- barriers: one panel as long as a sample, drawn many times ---------- */
let rows;
/* kind of panel along the lap, d0 to d1 metres, at distance x (number, or function of the sample) */
function line(kind,d0,d1,side,x,col){const X=i=>typeof x==='function'?x(wrap(i)):x,i0=Math.round(d0/P.ds),i1=Math.round(d1/P.ds);for(let i=i0;i<i1;i++)row2(kind,Math.floor(wrap(i)/80),at(i*P.ds,side*X(i)),at((i+1)*P.ds,side*X(i+1)),side,col?.(i))}
function row2(kind,key,a,b,side,col){((rows[kind]??={})[key]??=[]).push(side>0?[a,b,col]:[b,a,col])}
const shape=f=>{const b=new Bag();f(b,(a,h,x)=>[a,h,x]);const g=new THREE.BufferGeometry();g.setAttribute('position',F3(b.p,3));g.setAttribute('normal',F3(b.n,3));g.setAttribute('color',F3(b.c,3));g.setAttribute('uv',F3(b.t,2));g.setIndex([...b.g.values()].flat());return g};
/* a = 0..1 along the panel, h up, x away from the track; the front looks at the track */
const PANEL={
 rail:{far:900,g:()=>shape((b,F)=>{const c=C('#c6ccd0'),pr=[[0,0],[-.08,.06],[-.08,.12],[-.01,.16],[-.08,.2],[-.08,.26],[0,.32]];for(const h of[.28,.66])for(let i=0;i<6;i++){const[p,q]=pr[i],[r,s]=pr[i+1];b.quad(F(1,h+q,p),F(0,h+q,p),F(0,h+s,r),F(1,h+s,r),c)}b.quad(F(0,.28,.01),F(1,.28,.01),F(1,.98,.01),F(0,.98,.01),mul(c,.5));b.box(F,0,.028,-.5,1,.02,.14,C('#7d858b'),{skip:'ut'})}),m:()=>mat.metal},
 mesh:{far:700,g:()=>shape((b,F)=>{b.quad(F(1,.9,.12),F(0,.9,.12),F(0,3.4,.12),F(1,3.4,.12),[1,1,1],[0,0,2,1.56]);b.quad(F(1,3.4,.12),F(0,3.4,.12),F(0,4,-.6),F(1,4,-.6),[1,1,1],[0,1.56,2,1.96])}),m:()=>mat.fence},
 tyre:{far:800,cast:1,g:()=>shape((b,F)=>{for(let k=0;k<6;k++){const a=(k+.5)/6,r=1/12,A=[[-r,-.02],[-r*.62,-.27],[r*.62,-.27],[r,-.02]];for(let j=0;j<3;j++){const m=j===1?1:.66,p=F(a+A[j+1][0],0,A[j+1][1]),q=F(a+A[j][0],0,A[j][1]);b.quad(p,q,[q[0],1.1,q[2]],[p[0],1.1,p[2]],[m,m,m],[j/3,0,(j+1)/3,1])}b.quad(F(a+r,1.1,-.02),F(a+r*.62,1.1,-.27),F(a-r*.62,1.1,-.27),F(a-r,1.1,-.02),[.5,.5,.5],[0,.4,1,.6])}b.quad(F(1,1.1,-.02),F(0,1.1,-.02),F(0,1.1,.34),F(1,1.1,.34),[.3,.3,.3],[0,.4,1,.6])}),m:()=>mat.tyre??=new THREE.MeshLambertMaterial({vertexColors:true,map:tex(64,256,g=>{for(let i=0;i<4;i++){const y=i*64,l=g.createLinearGradient(0,y,0,y+64);for(const[k,v]of[[0,20],[.1,96],[.3,190],[.5,215],[.72,186],[.9,88],[1,16]])l.addColorStop(k,`rgb(${v},${v},${v})`);g.fillStyle=l;g.fillRect(0,y,64,64);g.fillStyle='rgba(0,0,0,.3)';for(const k of[.36,.5,.64])g.fillRect(0,y+64*k,64,3);for(let x=0;x<64;x+=8){g.fillRect(x,y+15,2.5,8);g.fillRect(x+4,y+44,2.5,8)}}},{an:4})})},
 wall:{far:1100,cast:1,g:()=>shape((b,F)=>{const c=C('#c3c7c9');b.quad(F(1,-.3,0),F(0,-.3,0),F(0,.96,.07),F(1,.96,.07),c,[0,0,1,1],.7);b.quad(F(1,.96,.07),F(0,.96,.07),F(0,.96,.36),F(1,.96,.36),C('#dfe2e3'));b.quad(F(0,-.3,.42),F(1,-.3,.42),F(1,.96,.36),F(0,.96,.36),mul(c,.9))}),m:()=>mat.flat},
 cat:{far:1100,g:()=>shape((b,F)=>{b.quad(F(.04,1.01,-.06),F(-.03,1.01,-.06),F(-.03,1.14,-.06),F(.04,1.14,-.06),[1,1,1]);b.box(F,-.036,.046,.98,1.16,-.05,.02,[.05,.05,.05],{skip:''})}),m:()=>mat.cat},
 glow:{far:1500,g:()=>shape((b,F)=>{b.quad(F(1,.99,.02),F(0,.99,.02),F(0,1.09,.02),F(1,1.09,.02),[1,1,1]);b.quad(F(1,1.09,.02),F(0,1.09,.02),F(0,1.09,.12),F(1,1.09,.12),[1,1,1])}),m:()=>mat.lit}
};
function panels(){const M=new THREE.Matrix4(),X=new THREE.Vector3(),Y=new THREE.Vector3(0,1,0),Z=new THREE.Vector3(),K=new THREE.Color();
 for(const kind in rows){const d=PANEL[kind],g=d.g();for(const l of Object.values(rows[kind])){const h=new THREE.InstancedMesh(g,d.m(),l.length);l.forEach(([a,b,col],i)=>{X.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);Z.set(-X.z,0,X.x).normalize();h.setMatrixAt(i,M.makeBasis(X,Y,Z).setPosition(a[0],a[1],a[2]));if(col)h.setColorAt(i,K.setRGB(...col))});h.castShadow=!!d.cast;h.receiveShadow=!['glow','cat','mesh'].includes(kind);h.computeBoundingSphere();G.add(h);watch(h,d.far)}}}

/* ---------- planting: full models near the camera, pictures of them further away ---------- */
const plants={},TREES=['oak','birch','spruce','pine','stone','palm'];
/* every plant is one metre tall. Crown: centre, half height, half width, number and half size of the leaf cards. leaf = hue, spread, saturation, lightness */
const GROW={
 oak:{cy:.61,ry:.35,rx:.36,n:27,card:.235,top:.56,r:.034,leaf:[72,24,24,27],bark:'#6b5b4b'},
 birch:{cy:.6,ry:.38,rx:.18,n:24,card:.155,top:.78,r:.015,leaf:[64,22,30,33],bark:'#cdc8bd'},
 pine:{cy:.82,ry:.16,rx:.2,n:24,card:.135,top:.92,r:.018,leaf:[84,34,18,22],bark:'#94623f',needle:1},
 stone:{cy:.87,ry:.08,rx:.4,n:30,card:.16,top:.88,r:.025,leaf:[76,24,22,25],bark:'#7d5a44',needle:1},
 bush:{cy:.3,ry:.3,rx:.55,n:12,card:.31,leaf:[70,26,22,27]}
};
function grow(kind){
 if(plants[kind])return plants[kind];
 const p=[],n=[],u=[],c=[],ix=[],V=(x,y,z,nx,ny,nz,s,t,k)=>{p.push(x,y,z);const l=Math.hypot(nx,ny,nz)||1;n.push(nx/l,ny/l,nz/l);u.push(s,t);c.push(k,k,k);return p.length/3-1};let map;
 const trunk=(pts,r0,r1,sides,u0,u1)=>{let pr;pts.forEach(([x,y,z],i)=>{const r=lerp(r0,r1,i/(pts.length-1)),row=[];for(let a=0;a<=sides;a++){const q=a/sides*TAU;row.push(V(x+Math.cos(q)*r,y,z+Math.sin(q)*r,Math.cos(q),.1,Math.sin(q),lerp(u0,u1,a/sides),i/(pts.length-1),.9))}if(pr)for(let a=0;a<sides;a++)ix.push(pr[a],row[a],pr[a+1],pr[a+1],row[a],row[a+1]);pr=row})};
 const S0=seed;seed=77;const q=GROW[kind];
 if(q){ // a cloud of leaf cards round a trunk
  const[h0,hs,sa,li]=q.leaf;
  // twigs with leaves, in clusters, so that a card has no straight or round edge
  map=tex(512,256,g=>{g.clearRect(0,0,512,256);const N=17,cl=[];for(let i=0;i<N;i++){const a=i*2.4+Math.random(),r=Math.sqrt((i+.4)/N)*92;cl.push([128+Math.cos(a)*r,128+Math.sin(a)*r,13+Math.random()*15])}
   for(let i=0;i<2100;i++){const[u,v,w]=cl[Math.random()*N|0],r=w*Math.sqrt(-Math.log(1-Math.random()*.96))*.78,a=Math.random()*TAU,x=u+Math.cos(a)*r,y=v+Math.sin(a)*r*.86,l=li+i/2100*17+Math.random()*9-(y-v)*.3;if(x<4||x>252||y<4||y>252)continue;g.fillStyle=g.strokeStyle=`hsl(${h0+Math.random()*hs},${sa+Math.random()*14}%,${l}%)`;
    if(q.needle){g.lineWidth=1.4;g.beginPath();for(let k=0;k<4;k++){const b=Math.random()*TAU;g.moveTo(x,y);g.lineTo(x+Math.cos(b)*7,y+Math.sin(b)*6-2)}g.stroke()}else{g.beginPath();g.ellipse(x,y,2.2+Math.random()*3.2,1.3+Math.random()*1.5,Math.random()*3.1,0,7);g.fill()}}
   g.fillStyle=q.bark;g.fillRect(288,0,224,256);for(let i=0;i<260;i++){g.fillStyle=Math.random()<.5?'rgba(30,22,16,.4)':'rgba(190,175,155,.3)';const w=kind==='birch'?14+Math.random()*30:3+Math.random()*5;g.fillRect(288+Math.random()*224,Math.random()*256,w,kind==='birch'?3+Math.random()*5:20+Math.random()*50)}g.fillStyle='rgba(0,0,0,0)'},{rep:0,an:4});
  const low=!q.top;if(!low)trunk([[0,-.03,0],[.01,q.top*.45,.005],[-.005,q.top,0]],q.r,q.r*.45,5,.6,.95);
  for(let i=0;i<q.n;i++){const a=i*2.4+rnd(),h=low?rr(-.5,.8):lerp(-.95,.95,(i+.5)/q.n),r=Math.sqrt(1-h*h*.9)*rr(.5,.85),x=Math.cos(a)*r*q.rx,y=q.cy+h*q.ry*.82,z=Math.sin(a)*r*q.rx,s=q.card*rr(.86,1.14),nx=Math.cos(a)*r,ny=h+.35,nz=Math.sin(a)*r;
   const t=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),new THREE.Vector3(nx+rr(-.7,.7),ny*.6+rr(-.5,.5),nz+rr(-.7,.7)).normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,0,1),rnd()*6)),k=[];
   for(const[e,f]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const v=new THREE.Vector3(e*s,f*s,0).applyQuaternion(t),Y=y+v.y;k.push(V(x+v.x,Y,z+v.z,nx+v.x*2,ny+v.y*2,nz+v.z*2,(e+1)/4,(f+1)/2,lerp(.42,1.08,clamp((Y-(q.cy-q.ry))/(2*q.ry),0,1))*rr(.88,1.08)))}ix.push(k[0],k[1],k[2],k[0],k[2],k[3])}
 }
 if(kind==='spruce'){
  map=tex(512,256,g=>{g.clearRect(0,0,512,256);for(let i=0;i<3000;i++){const y=Math.random()**.8*236,x=Math.random()*384,l=10+Math.random()*16,v=Math.random();g.strokeStyle=`hsl(${112+v*34},${20+v*14}%,${12+v*17+y*.02}%)`;g.lineWidth=1.6+Math.random()*1.6;g.beginPath();g.moveTo(x,y);g.lineTo(x+(Math.random()-.5)*9,Math.min(255,y+l));g.stroke()}
   g.fillStyle='#4f4034';g.fillRect(400,0,112,256);for(let i=0;i<120;i++){g.fillStyle=Math.random()<.5?'rgba(20,14,10,.4)':'rgba(170,150,130,.3)';g.fillRect(400+Math.random()*112,Math.random()*256,3,20+Math.random()*40)}},{rep:0,an:4});
  trunk([[0,-.03,0],[0,.3,0]],.026,.018,5,.8,.98);
  const N=7,sg=8;for(let t=0;t<N;t++){const y1=lerp(.34,1,(t+1)/N),y0=lerp(.09,.86,t/N)-.02,r=lerp(.22,.045,t/(N-.4)),off=t*1.3;let pr;for(let a=0;a<=sg;a++){const q=a/sg*TAU+off,w=a%sg%2?1:.84,cx=Math.cos(q),sz=Math.sin(q),u0=a/sg*.74,k=lerp(.62,1.06,t/N),row=[V(0,y1,0,cx*.5,1,sz*.5,u0,1,k*1.1),V(cx*r*w,y0-(w<1?.02:0),sz*r*w,cx,.55,sz,u0,.02,k*.78)];if(pr)ix.push(pr[0],row[1],pr[1],pr[0],row[0],row[1]);pr=row}}
 }
 if(kind==='palm'){
  map=tex(512,256,g=>{g.clearRect(0,0,512,256);g.strokeStyle='#7d8a45';g.lineWidth=5;g.beginPath();g.moveTo(0,128);g.lineTo(372,128);g.stroke();for(let i=0;i<92;i++){const x=i*4,t=i/92,l=(118*Math.sin(Math.PI*Math.min(1,t*.86+.14))**.6)*(1-t*.25);for(const q of[-1,1]){const v=Math.random();g.strokeStyle=`hsl(${74+v*24},${34+v*14}%,${26+v*20}%)`;g.lineWidth=3.4;g.beginPath();g.moveTo(x,128);g.quadraticCurveTo(x+14,128+q*l*.5,x+30,128+q*l);g.stroke()}}
   g.fillStyle='#8a7459';g.fillRect(400,0,112,256);for(let i=0;i<256;i+=11){g.fillStyle='rgba(50,36,24,.45)';g.fillRect(400,i,112,3)}},{rep:0,an:4});
  trunk([[0,-.03,0],[.012,.2,0],[.035,.42,.005],[.07,.64,.01],[.115,.86,.014]],.03,.017,6,.8,.98);
  for(let i=0;i<13;i++){const a=i*2.4,up=rr(.1,.95),L=rr(.36,.46),ca=Math.cos(a),sa=Math.sin(a);let pr;for(let j=0;j<=4;j++){const t=j/4,x=L*t*(1-.12*t),y=.86+L*(up*t*.75-t*t*(.55+.5*up)),w=.085,tw=.35*t;const P3=(e)=>[.115+ca*x-sa*w*e,y-Math.abs(e)*w*.35-tw*.02,.014+sa*x+ca*w*e];const A=P3(-1),B=P3(1),k=lerp(.7,1.12,t),row=[V(...A,ca*.4,1,sa*.4,t*.72,0,k),V(...B,ca*.4,1,sa*.4,t*.72,1,k)];if(pr)ix.push(pr[0],row[0],pr[1],pr[1],row[0],row[1]);pr=row}}
 }
 seed=S0;const g=new THREE.BufferGeometry();g.setAttribute('position',F3(p,3));g.setAttribute('normal',F3(n,3));g.setAttribute('uv',F3(u,2));g.setAttribute('color',F3(c,3));g.setIndex(ix);
 const m=new THREE.MeshLambertMaterial({map,vertexColors:true,side:2,alphaTest:.42});m.onBeforeCompile=q=>{q.fragmentShader=q.fragmentShader.replace('#include <normal_fragment_begin>',BOTH)};
 return plants[kind]={g,m}}
const BOTH='float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'; // leaves are lit the same from both sides
/* a picture of plants seen from the side. list = [{k, x, z, s, r, v}], v = brightness. Half covered pixels are stored darker; WHOLE undoes that */
const WHOLE='#include <map_fragment>\ndiffuseColor.rgb/=max(.06,sampledDiffuseColor.a);';
function photo(w,h,x0,x1,y0,y1,list){
 const rt=new THREE.WebGLRenderTarget(w,h,{colorSpace:THREE.SRGBColorSpace,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,anisotropy:4,wrapS:THREE.RepeatWrapping}),s=new THREE.Scene(),c=new THREE.OrthographicCamera(x0,x1,y1,y0,1,200),own=[],col=new THREE.Color(),a=RD.getClearAlpha(),old=RD.getRenderTarget();c.position.z=100;RD.getClearColor(col);
 for(const q of list){const{g,m}=grow(q.k),b=new THREE.MeshBasicMaterial({map:m.map,vertexColors:true,side:2,alphaTest:.42,color:new THREE.Color().setScalar(q.v)}),o=new THREE.Mesh(g,b);o.position.set(q.x,0,q.z);o.scale.setScalar(q.s);o.rotation.y=q.r;own.push(b);s.add(o)}
 RD.setClearColor('#000000',0);RD.setRenderTarget(rt);RD.clear();RD.render(s,c);RD.setRenderTarget(old);RD.setClearColor(col,a);own.forEach(m=>m.dispose());return rt}
/* all trees side by side in one picture; a distant tree is two crossed cards with its part of it */
let album;
function pictures(){
 if(album)return album;const n=TREES.length,rt=photo(256*n,256,-.6,n*1.2-.6,-.03,1.07,TREES.map((k,i)=>({k,x:i*1.2,z:0,s:1,r:.5,v:1}))),g=new THREE.BufferGeometry(),p=[],o=[],u=[],ix=[];rt.texture.wrapS=THREE.ClampToEdgeWrapping;
 for(let k=0;k<2;k++){const c=k?0:1,s=k?1:0;for(const[e,f]of[[-1,0],[1,0],[1,1],[-1,1]]){p.push(e*.6*c,lerp(-.03,1.07,f),e*.6*s);const l=Math.hypot(.75,.3+f*.6);o.push(e*c*.75/l,(.3+f*.6)/l,e*s*.75/l);u.push((e+1)/2,f)}ix.push(k*4,k*4+1,k*4+2,k*4,k*4+2,k*4+3)}
 g.setAttribute('position',F3(p,3));g.setAttribute('normal',F3(o,3));g.setAttribute('uv',F3(u,2));g.setIndex(ix);
 const m=new THREE.MeshLambertMaterial({map:rt.texture,side:2,alphaTest:.3});m.onBeforeCompile=q=>{q.uniforms.near={value:NEAR};q.vertexShader=q.vertexShader.replace('void main() {','attribute float kind;attribute vec3 home;uniform float near;\nvoid main() {').replace('#include <fog_vertex>','#include <fog_vertex>\nif(distance(home,cameraPosition)<near)gl_Position=vec4(0.,0.,9.,1.);').replace('#include <uv_vertex>',`#include <uv_vertex>\nvMapUv.x=(uv.x*.98+.01+kind)/${n}.;`);q.fragmentShader=q.fragmentShader.replace('#include <map_fragment>',WHOLE).replace('#include <normal_fragment_begin>',BOTH)};
 return album={g,m,rt}}
/* places for many copies: q = {p:[x,y,z], r = turn, s = size or [x,y,z], c = colour, tx, tz = lean} */
const poseM=new THREE.Matrix4(),poseQ=new THREE.Quaternion(),poseE=new THREE.Euler(),poseA=new THREE.Vector3(),poseB=new THREE.Vector3(),poseK=new THREE.Color();
function pose(h,list){list.forEach((q,i)=>{poseQ.setFromEuler(poseE.set(q.tx||0,q.r||0,q.tz||0));const s=q.s??1;h.setMatrixAt(i,poseM.compose(poseA.set(...q.p),poseQ,Array.isArray(s)?poseB.set(...s):poseB.set(s,s,s)));if(q.c)h.setColorAt(i,poseK.setRGB(...q.c))});return h}
const group=(list,size)=>{const c=new Map();for(const q of list){const k=Math.floor(q.p[0]/size)+','+Math.floor(q.p[2]/size);let l=c.get(k);if(!l)c.set(k,l=[]);l.push(q)}return c.values()};
/* copies of one shape, grouped in squares of the map so what is behind you or far away is skipped */
function many(geo,m,list,o={}){for(const l of group(list,o.cell||200)){const h=pose(new THREE.InstancedMesh(geo,m,l.length),l);h.castShadow=o.cast!==false;h.receiveShadow=!!o.receive;h.computeBoundingSphere();G.add(h);if(o.far)watch(h,o.far)}}
let NEAR=190; // up to here a tree is a full model
function trees(list){
 const A=pictures();for(const l of group(list,150)){
  const c=new THREE.Vector3();let r=0;for(const q of l)c.add(poseA.set(...q.p));c.divideScalar(l.length);for(const q of l)r=Math.max(r,c.distanceTo(poseA.set(...q.p))+q.s);
  const S=new THREE.Sphere(c,r),by={};for(const q of l)(by[q.k]??=[]).push(q);
  for(const k in by){const{g,m}=grow(k),h=pose(new THREE.InstancedMesh(g,m,by[k].length),by[k]);h.castShadow=true;h.boundingSphere=S.clone();G.add(h);watch(h,k==='bush'?NEAR*.8:NEAR,0,c)}
  for(const q of l)q.home=c}
 // further away: pictures, in large groups; each hides itself while its square shows the full models
 for(const f of group(list.filter(q=>q.k!=='bush'),640)){const g=new THREE.BufferGeometry();g.setIndex(A.g.index);for(const k in A.g.attributes)g.setAttribute(k,A.g.attributes[k]);g.setAttribute('kind',new THREE.InstancedBufferAttribute(new Float32Array(f.map(q=>TREES.indexOf(q.k))),1));g.setAttribute('home',new THREE.InstancedBufferAttribute(new Float32Array(f.flatMap(q=>q.home.toArray())),3));
  const h=pose(new THREE.InstancedMesh(g,A.m,f.length),f);h.computeBoundingSphere();h.boundingSphere.radius+=14;G.add(h);watch(h,1500)}}
/* keep clear of every stretch of road, the pits, stands and buildings. blocks = {side, a, b, x}: along the road from a to b, up to x metres; or {X, Z, r} */
let blocks;
function plantable(x,z,gap){const n=close(x,z),b=(n.side<0?P.bl:P.br)[n.i];if(n.D<b+gap)return null;const d=n.i*P.ds;
 for(const q of blocks){if(q.r){if((x-q.X)**2+(z-q.Z)**2<q.r*q.r)return null}else if(q.side===n.side&&n.D<q.x+3&&((d-q.a+9)%P.L+P.L)%P.L<q.b-q.a+18)return null}return n}
/* trees beside the road. mix = [[kind, share, smallest, tallest], ...]; o = {per: trees for every metre and side, gap, deep, pow, thick} */
function wood(mix,o){
 const list=[],W=LAND[T.id].wild||(()=>1),sum=mix.reduce((s,m)=>s+m[1],0);
 for(let i=0;i<P.n;i++)for(const s of[-1,1]){let m=o.per*P.ds;m=Math.floor(m)+(rnd()<m%1?1:0);for(;m>0;m--){
  const D=(s<0?P.bl:P.br)[i]+o.gap+o.deep*Math.pow(rnd(),o.pow||1.2),[x,,z]=at((i+rnd())*P.ds,s*D),n=plantable(x,z,o.gap-.5);if(!n)continue;const y=height(x,z,n);if(rnd()>W(x,z,y,n)*(o.thick||1))continue;if(o.ok&&!o.ok(x,y,z,n))continue;
  let u=clamp(fbm(x/110+9,z/110,3)*1.7-.35+rr(-.28,.28),0,.999)*sum,k=0;while(u>mix[k][1]&&k<mix.length-1)u-=mix[k++][1];const v=rr(.8,1.12);
  list.push({k:mix[k][0],p:[x,y-.1,z],r:rnd()*TAU,s:rr(mix[k][2],mix[k][3]),c:[v*rr(.9,1.1),v,v*rr(.85,1)]})}}
 return list}
/* the edge of the wood: one long picture of trees standing side by side, set up behind the real ones */
function edge(mix,o={}){
 const W=160,H=18,l=[];for(const[n,z,v]of[[74,-30,.34],[56,-10,.62],[40,10,.92]])for(let i=0;i<n;i++){let u=rnd()*mix.reduce((s,m)=>s+m[1],0),k=0;while(u>mix[k][1]&&k<mix.length-1)u-=mix[k++][1];const q={k:mix[k][0],x:(i+rnd())*W/n,z:z+rnd()*9,s:rr(mix[k][2],mix[k][3])*.92,r:rnd()*6,v:v*rr(.85,1.1)};l.push(q);if(q.x<12)l.push({...q,x:q.x+W});if(q.x>W-12)l.push({...q,x:q.x-W})}
 const rt=photo(2048,256,0,W,-.4,H,l),w=bag('wood'),wild=LAND[T.id].wild||(()=>1);keepRT.push(rt);
 mat.wood=new THREE.MeshLambertMaterial({map:rt.texture,vertexColors:true,side:2,alphaTest:.34});mat.wood.onBeforeCompile=q=>{q.fragmentShader=q.fragmentShader.replace('#include <map_fragment>',WHOLE).replace('#include <normal_fragment_begin>',BOTH)};
 for(let r=0;r<(o.rows||1);r++)for(const s of[-1,1]){let a=null;for(let i=0;i<=P.n;i+=3){const j=wrap(i),X=(s<0?P.bl:P.br)[j]+(o.x||34)+r*26+fbm(i*.05,s*7+r*3,3)*(o.vary||22);let b=null;
  if(X<(s<0?P.cl:P.cr)[j]-3&&X*P.k[j]*s<.75){const[x,,z]=at(i*P.ds,s*X),n=plantable(x,z,8);if(n){const y=height(x,z,n);if(wild(x,z,y,n)>(o.least??.5))b=[x,y-.7,z,i*P.ds/W+r*.37,y+rr(.84,1.08)*(H+.4)]}}
  if(a&&b){const[p,q]=s>0?[b,a]:[a,b],k=w.n.length;w.quad([p[0],p[1],p[2]],[q[0],q[1],q[2]],[q[0],q[4],q[2]],[p[0],p[4],p[2]],[1,1,1],[p[3],0,q[3],1],.8);for(let e=k;e<k+12;e+=3){w.n[e]*=.8;w.n[e+1]=.6;w.n[e+2]*=.8}}a=b}}}
let keepRT; // pictures that belong to this venue
/* boulders */
function rocks(list){const g=new THREE.DodecahedronGeometry(1,1),q=g.attributes.position,c=[];for(let i=0;i<q.count;i++){const n=1+.5*(vn(q.getX(i)*2+9,q.getY(i)*2+q.getZ(i)*3)-.5);q.setXYZ(i,q.getX(i)*n,q.getY(i)*n*.72,q.getZ(i)*n)}g.computeVertexNormals();for(let i=0;i<q.count;i++){const v=.8+.35*Math.max(0,g.attributes.normal.getY(i));c.push(v,v,v)}g.setAttribute('color',F3(c,3));many(g,new THREE.MeshLambertMaterial({vertexColors:true}),list,{far:700})}

/* ---------- things beside the road ---------- */
const bent=(s,h,x)=>at(s,x,h); // a frame that follows the road
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unitv=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)};
/* square bar between two points in the world */
function bar(b,p,q,w,col){const d=unitv([q[0]-p[0],q[1]-p[1],q[2]-p[2]]),u=unitv(cross(d,Math.abs(d[1])>.9?[1,0,0]:[0,1,0])),v=cross(u,d),r=(o,[a,e])=>o.map((c,i)=>c+(u[i]*a+v[i]*e)*w/2),K=[[-1,-1],[1,-1],[1,1],[-1,1]];
 for(let k=0;k<4;k++)b.quad(r(p,K[(k+1)%4]),r(p,K[k]),r(q,K[k]),r(q,K[(k+1)%4]),k===0?mul(col,.75):col)}
const geo=(...parts)=>{ // merge small coloured primitives: [geometry, colour, x,y,z, rx,ry,rz]
 const p=[],n=[],c=[],ix=[];for(const[g,col,x=0,y=0,z=0,a=0,b=0,e=0]of parts){const q=g.clone();q.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(a,b,e)).setPosition(x,y,z));const k=p.length/3,A=q.attributes.position,N=q.attributes.normal,K=C(col);for(let i=0;i<A.count;i++){p.push(A.getX(i),A.getY(i),A.getZ(i));n.push(N.getX(i),N.getY(i),N.getZ(i));c.push(...K)}const I=q.index;if(I)for(let i=0;i<I.count;i++)ix.push(k+I.getX(i));else for(let i=0;i<A.count;i++)ix.push(k+i);q.dispose();g.dispose()}
 const o=new THREE.BufferGeometry();o.setAttribute('position',F3(p,3));o.setAttribute('normal',F3(n,3));o.setAttribute('color',F3(c,3));o.setIndex(ix);return o};
const Box=(x,y,z)=>new THREE.BoxGeometry(x,y,z),Tube=(a,b,h,n=12)=>new THREE.CylinderGeometry(a,b,h,n);
/* somebody in overalls and helmet; looks along +x. The colour comes with the copy */
/* people in overalls and helmets, white parts take the colour of the team. pose: 0 standing, 1 kneeling at a wheel, 2 arms raised, 3 walking */
const figure=(pose=0)=>{
 const w='#ffffff',g='#d6d6d6',d='#15181c',s='#3a3f45',limb=(c,r0,r1,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],l=Math.hypot(dx,dy,dz),q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(dx/l,dy/l,dz/l)),t=new THREE.CylinderGeometry(r1,r0,l,7,1).applyQuaternion(q).translate((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);return[t,c]},ball=(c,r,x,y,z,sy=1)=>[new THREE.SphereGeometry(r,10,8).scale(1,sy,1),c,x,y,z];
 const k=pose===1,y=k?.5:.9,lean=k?.3:0,sh=[lean*.62+(k?.05:0),y+.52,0],out=[];
 const torso=new THREE.CylinderGeometry(.2,.155,.56,9,1).scale(.72,1,1.12).rotateZ(-lean*.9).translate(lean*.3,y+.27,0);out.push([torso,w],[new THREE.CylinderGeometry(.158,.158,.07,9,1).scale(.74,1,1.1).translate(0,y+.02,0),d]);
 for(const z of[-1,1]){const h=[0,y+.02,z*.1];
  if(k){const kn=z>0?[.3,.52,.14]:[.16,.1,-.13],ft=z>0?[.26,.07,.14]:[-.24,.09,-.13];out.push(limb(g,.095,.075,h,kn),limb(g,.072,.055,kn,ft),[Box(.27,.1,.11),s,ft[0]+.05,.05,ft[2]])}
  else{const st=pose===3?z*.2:0,ft=[st,.07,z*.12];out.push(limb(g,.1,.06,h,ft),[Box(.28,.1,.11),s,ft[0]+.05,.05,ft[2]])}
  const a=[sh[0],sh[1]-.04,z*.235],el=k?[sh[0]+.26,sh[1]-.2,z*.25]:pose===2?[sh[0]+.1,sh[1]+.24,z*.34]:pose===3?[sh[0]-z*.12,sh[1]-.3,z*.3]:[sh[0]+.03,sh[1]-.31,z*.31],ha=k?[sh[0]+.5,sh[1]-.18,z*.13]:pose===2?[sh[0]+.12,sh[1]+.52,z*.26]:pose===3?[sh[0]-z*.02+.12,sh[1]-.5,z*.28]:[sh[0]+.2,sh[1]-.5,z*.22];
  out.push(ball(w,.085,...a),limb(w,.072,.058,a,el),limb(g,.056,.045,el,ha),ball(d,.056,...ha))}
 const hx=sh[0]+(k?.09:.01),hy=sh[1]+.2;out.push(limb(g,.06,.06,[sh[0],sh[1]-.02,0],[hx,hy-.06,0]),ball(w,.148,hx,hy+.02,0,1.06),[new THREE.SphereGeometry(.152,10,4,Math.PI-.95,1.9,1.15,.55),d,hx,hy+.02,0]);return geo(...out)};
let folk; // everybody standing around: {p, r, c}
const person=(d,x,toward,c,h=0)=>{const p=at(d,x,h),t=dir(d);folk.push({p,r:Math.atan2(-t.z,t.x)-toward,c:C(c),s:rr(.96,1.06)})}; // toward = direction they look in, 0 = along the lap, + = to the right
/* upright board across the road, seen by who drives towards it */
const facing=(b,d,x,h0,h1,w,uv=[0,0,1,1],col=[1,1,1],back)=>{const F=spot(d,x);bag(b).quad(F(0,h0,-w/2),F(0,h0,w/2),F(0,h1,w/2),F(0,h1,-w/2),col,uv);if(back)bag(b).quad(F(.05,h0,w/2),F(.05,h0,-w/2),F(.05,h1,-w/2),F(.05,h1,w/2),back)};
/* small boards: distance to the bend, speed limit, way to the pits */
const SIGN=['50','100','150','200','limit','pit','end','P'];
const signsT=()=>tex(1024,128,g=>{SIGN.forEach((t,i)=>{const x=i*128,bg={limit:'#f4f5f3',pit:'#1f5fb4',end:'#f4f5f3',P:'#1f5fb4'}[t]||'#f4f5f3';g.fillStyle=bg;g.fillRect(x,0,128,128);g.textAlign='center';g.textBaseline='middle';
  if(t==='limit'||t==='end'){g.lineWidth=13;g.strokeStyle=t==='limit'?'#d2202a':'#14181c';g.beginPath();g.arc(x+64,64,52,0,7);g.stroke();g.fillStyle='#14181c';g.font='800 62px "Barlow Condensed","Arial Narrow",sans-serif';g.fillText('100',x+64,68);if(t==='end'){g.beginPath();g.moveTo(x+28,100);g.lineTo(x+100,28);g.stroke()}}
  else if(t==='pit'){g.fillStyle='#fff';g.font='900 46px '+FONT;g.fillText('進站',x+64,40);g.beginPath();g.moveTo(x+22,92);g.lineTo(x+52,70);g.lineTo(x+52,84);g.lineTo(x+106,84);g.lineTo(x+106,100);g.lineTo(x+52,100);g.lineTo(x+52,114);g.fill()}
  else if(t==='P'){g.fillStyle='#fff';g.font='800 108px "Barlow Condensed","Arial Narrow",sans-serif';g.fillText('P',x+64,70)}
  else{g.fillStyle='#14181c';g.fillRect(x,0,128,10);g.fillRect(x,118,128,10);g.font='800 76px "Barlow Condensed","Arial Narrow",sans-serif';g.fillText(t,x+64,69)}})},{rep:0});
function sign(t,d,x,w=1.3,h=1){const i=SIGN.indexOf(t),F=spot(d,x),f=bag('flat'),c=C('#59636b');facing('signs',d,x,h,h+w,w,[i/8+.002,.01,(i+1)/8-.002,.99],[1,1,1]);f.quad(F(.04,h,w/2),F(.04,h,-w/2),F(.04,h+w,-w/2),F(.04,h+w,w/2),C('#3a4249'));for(const z of[-w*.36,w*.36])f.box(F,.05,.13,-1,h+w*.9,z-.04,z+.04,c,{skip:'ut'})}
/* arrow boards on the outside of the tight bends */
function chevrons(){const f=bag('flat'),c=C('#6f777d');for(const b of P.bends){if(b.r>95)continue;for(let i=b.a;i<=b.b;i+=b.r<50?2:3){const j=wrap(i);if(inPit(j))continue;const s=-b.s,x=s*((s<0?P.bl:P.br)[j]+.9),d=j*P.ds;facing('chev',d,x,1.2,2.5,1.3,b.s>0?[0,0,1,1]:[1,0,0,1],[1,1,1],[.12,.13,.14]);const F=spot(d,x);for(const z of[-.5,.42])f.box(F,.02,.1,-.6,1.25,z,z+.08,c,{skip:'ut'})}}}
const chevT=()=>tex(256,256,g=>{g.fillStyle='#14181c';g.fillRect(0,0,256,256);g.fillStyle='#ffd21f';g.fillRect(8,8,240,240);g.fillStyle='#14181c';for(const x of[34,134]){g.beginPath();g.moveTo(x,34);g.lineTo(x+48,34);g.lineTo(x+98,128);g.lineTo(x+48,222);g.lineTo(x,222);g.lineTo(x+50,128);g.fill()}},{rep:0});
/* advertising on the barrier, d0 to d1 */
function adline(d0,d1,side,k=0){const A=bag('ads'),B=side<0?P.bl:P.br;for(let d=d0;d<d1-5.9;d+=6.2,k++){const x=B[samp(d+3)]-.16;A.strip(d,d+6,side,x,.06,x,1.02,[1,1,1],ad((k*5)%16))}}
/* big board on two legs beside the road */
function board(d,s,k){const f=bag('flat'),A=bag('ads'),b=(s<0?P.bl:P.br)[samp(d)]+5.2,F=spot(d,s*b,s*.35);for(const z of[-2.6,2.6])f.box(F,.05,.25,-2,5.4,z-.1,z+.1,C('#59636b'));f.box(F,.02,.2,2.5,5.5,-4.1,4.1,C('#2a3036'),{skip:''});A.quad(F(0,2.6,-4),F(0,2.6,4),F(0,5.4,4),F(0,5.4,-4),[1,1,1],ad(k%16));blocks.push({side:s,a:d-16,b:d+2,x:b+4})}

/* ---------- grandstand: real steps, a crowd on every one of them, roof hanging from masts; follows the bend ---------- */
function stand(d0,d1,side,x0,rows,o={}){ // the underside of the roof is lit from the ground: take the colour of the grass out of it
 const under=v=>C(T.hemi[1]).map(q=>v/Math.max(.06,q)),f=bag('flat'),w=bag('crowd'),m=bag('metal'),con=C('#b9bfc3'),dk=C('#8e969c'),st=.42,dp=.86,h0=1.3,xb=x0+rows*dp,hb=h0+rows*st,hr=hb+3.6,seats=(o.seats||['#c4202a','#dfe3e6','#1f4f96']).map(C),wh=C('#eef1f3');blocks.push({side,a:d0,b:d1,x:xb+5});
 for(let d=d0;d<d1-.1;d+=P.ds){const e=d+P.ds,z=Math.floor((d-d0)/P.ds)%5===0;
  f.strip(d,e,side,x0,-1,x0,h0,con,undefined,.6);f.strip(d,e,side,x0,h0,x0+.3,h0,dk);
  for(let r=0;r<rows;r++){const a=x0+.3+r*dp,h=h0+r*st;f.strip(d,e,side,a,h-.02,a+dp,h-.02,mul(z?con:seats[Math.floor(r/Math.ceil(rows/3))%3],.72),undefined,.8);f.strip(d,e,side,a+dp,h-.02,a+dp,h+st-.02,mul(z?con:dk,.7),undefined,.6);
   if(!z&&hash(Math.floor(d/P.ds)+r*31,side+7)>(o.empty||.06)){const u=hash(r*7+side,d|0)*40|0,v=(hash(r,d|0)>.5?0:.5);w.strip(d,e,side,a+.5,h-.02,a+.62,h+.98,mul([1,1,1],lerp(1.05,.66,o.roof?r/rows:0)),[u/50,v+.004,u/50+P.ds/27.5,v+.496])}}
  f.strip(d,e,side,xb+.3,hb+.9,xb+.3,-4,mul(con,.9));f.strip(d,e,side,xb+.3,hb-.1,xb+.3,hb+.9,dk);
  if(o.roof){const a=x0-1.2,hf=hr+.9;f.strip(d,e,side,a,hf+.3,xb+1,hr+.3,wh);f.strip(d,e,side,xb+1,hr,a,hf,under(z?.3:.42));f.strip(d,e,side,a,hf-.55,a,hf+.45,C(o.roof));bar(m,at(d,side*a,hf+1.5),at(e,side*a,hf+1.5),.14,wh);bar(m,at(d,side*a,hf+.4),at(d+P.ds/2,side*a,hf+1.5),.1,wh);bar(m,at(d+P.ds/2,side*a,hf+1.5),at(e,side*a,hf+.4),.1,wh)}
 }
 if(o.roof){const L=Math.round((d1-d0)/P.ds);for(let k=0;k<=L;k+=5){const d=d0+k*P.ds,T2=at(d,side*(xb+.8),hr+6.2);bar(m,at(d,side*(xb+.8),-1),T2,.42,wh);bar(m,T2,at(d,side*(x0-1.1),hr+1.3),.16,wh);bar(m,T2,at(d,side*((x0+xb)/2),hr+.7),.14,wh);bar(m,T2,at(d,side*(xb+6),-.5),.14,wh);bar(m,at(d,side*(x0-1),hr+.75),at(d,side*(xb+.8),hr+.1),.3,C('#cfd5d9'))}}
 for(const[d,s]of[[d0,-1],[d1,1]])for(let r=0;r<rows;r++){const a=x0+.3+r*dp,h=h0+r*st,p=at(d,side*a,-1),q=at(d,side*(a+dp),-1),t=at(d,side*(a+dp),h),u=at(d,side*a,h);(s*side>0)?f.quad(q,p,u,t,con,undefined,.65):f.quad(p,q,t,u,con,undefined,.65)}
}
/* ---------- structures over the road ---------- */
const banner=(w,h,text,bg,o={})=>{const t=tex(1024,Math.round(1024*h/w/8)*8,(g,a,b)=>{g.fillStyle=bg;g.fillRect(0,0,a,b);g.fillStyle='#fff';if(o.flag){const q=b/4;for(let i=0;i<8;i++)for(let j=0;j<4;j++)if((i+j)%2){g.fillRect(i*q,j*q,q,q);g.fillRect(a-8*q+i*q,j*q,q,q)}}g.fillStyle=o.ink||'#fff';g.textAlign='center';g.textBaseline='middle';g.font='italic 900 '+Math.round(b*.8)+'px '+FONT;g.fillText(text,a/2,b*.54)},{rep:0});return new THREE.Mesh(new THREE.PlaneGeometry(w,h),shine(new THREE[T.night?'MeshBasicMaterial':'MeshLambertMaterial']({map:t}),.55))};
const hang=(q,p,d,s)=>{const r=dir(d);q.position.set(...p);q.rotation.y=Math.atan2(s*r.x,s*r.z);G.add(q);return q}; // s = -1: seen by who drives towards it
function gantry(d,h,text,o={}){
 const x=o.x||HW+4.4,F=spot(d,0),f=bag('flat'),m=bag('metal'),c=C(o.col||'#242a30'),dk=C('#14181c');
 for(const s of[-1,1]){for(const[a,b]of[[-.5,-.42],[.5,-.42],[-.5,.42],[.5,.42]])m.box(F,a-.07,a+.07,0,h+1.6,s*x+b-.07,s*x+b+.07,c);for(let y=.4;y<h+1;y+=1.3)for(const b of[-.42,.42])m.box(F,-.5,.5,y,y+.07,s*x+b-.04,s*x+b+.04,c);f.box(F,-.9,.9,-.3,.35,s*x-.8,s*x+.8,C('#9da4a9'))}
 for(const a of[-.5,.5])for(const y of[h,h+1.5])m.box(F,a-.08,a+.08,y,y+.14,-x,x,c,{skip:''});for(let z=-x;z<x;z+=1.5)for(const a of[-.5,.5])m.box(F,a-.04,a+.04,h,h+1.5,z-.04,z+.04,c);
 const W=Math.min(x-1,7.4),q=hang(banner(W*2,1.62,text,o.bg||'#c4121c',{flag:1}),F(-.62,h+.76,0),d,-1),b=q.clone();hang(b,F(.62,h+.76,0),d,1);f.box(F,-.58,.58,h-.05,h+1.57,-W,W,dk,{skip:''})}
/* start lights on the gantry: five pods, switched by the race */
let pods;
function startLights(d,h){
 const F=spot(d,0),f=bag('flat');pods=[];const r=dir(d),g=new THREE.CircleGeometry(.17,20);f.box(F,-.35,.1,h-.95,h-.05,-2.6,2.6,C('#0e1114'),{skip:''});
 const o=new THREE.Object3D(),h1=pods=new THREE.InstancedMesh(g,new THREE.MeshBasicMaterial({toneMapped:false}),10);for(let i=0;i<10;i++){o.position.set(...F(-.37,h-.3-(i%2)*.42,((i>>1)-2)*.96));o.rotation.y=Math.atan2(-r.x,-r.z);o.updateMatrix();h1.setMatrixAt(i,o.matrix)}h1.computeBoundingSphere();lights(0);G.add(h1);watch(h1,420)}
const podC=new THREE.Color(),lights=(n,go)=>{if(!pods)return;for(let i=0;i<10;i++)pods.setColorAt(i,podC.set(go?'#22ff5a':(i>>1)<n?'#ff1a1a':'#2a0608'));pods.instanceColor.needsUpdate=true};
function bridge(d,h,text){ // footbridge with boards
 const j=samp(d),xl=P.bl[j]+1.2,xr=P.br[j]+1.2,F=spot(d,0),f=bag('flat'),c=C('#e2e6e8');f.box(F,-1.6,1.6,h,h+.35,-xl-1,xr+1,C('#aab1b6'),{skip:''});for(const a of[-1.7,1.6])f.box(F,a,a+.1,h+.3,h+2,-xl-1,xr+1,C('#1f4f96'),{skip:''});
 for(const[s,x]of[[-1,xl],[1,xr]]){f.box(F,-1.4,1.4,-2,h,s*x-.5,s*x+.5,c);for(let i=0;i<10;i++)f.box(F,1.7+i*.75,2.45+i*.75,Math.max(-2,h-.8-i*.82),h-.1-i*.8,s*x-.9,s*x+.9,C('#b6bdc2'),{skip:''});blocks.push({side:s,a:d-3,b:d+12,x:x+3})}
 const q=banner(15,1.66,text+'　極速狂飆','#10202a',{ink:'#ffd21f'});hang(q,F(-1.76,h+1.16,0),d,-1);hang(q.clone(),F(1.76,h+1.16,0),d,1)}
/* white round arch across the road */
function arch(d,text){const F=spot(d,0),m=bag('metal'),f=bag('flat'),j=samp(d),R1=Math.max(P.bl[j],P.br[j])+3.2,wh=C('#f2f4f5'),n=26,p=(u,r,a)=>{const t=Math.PI*u/n;return F(a,Math.sin(t)*r*1.02-.4,-Math.cos(t)*r)};
 for(let i=0;i<n;i++)for(const a of[-1.5,1.5]){bar(m,p(i,R1,a),p(i+1,R1,a),.34,wh);bar(m,p(i,R1+1.9,a),p(i+1,R1+1.9,a),.26,wh);bar(m,p(i,R1,a),p(i+1,R1+1.9,a),.12,wh)}
 for(let i=0;i<=n;i++){bar(m,p(i,R1,-1.5),p(i,R1,1.5),.14,wh);bar(m,p(i,R1+1.9,-1.5),p(i,R1+1.9,1.5),.12,wh)}for(let i=0;i<n;i++){const a=p(i,R1+1,-1.66),b=p(i+1,R1+1,-1.66),c=p(i+1,R1+1.84,-1.66),e=p(i,R1+1.84,-1.66);f.quad(a,b,c,e,C(i%4<2?'#c4121c':'#f2f4f5'))}
 for(const s of[-1,1]){f.box(F,-2.2,2.2,-3,.5,s*(R1+1)-1.7,s*(R1+1)+1.7,C('#a9b0b5'));blocks.push({side:s,a:d-5,b:d+5,x:R1+6})}const q=banner(15,1.9,text,'#c4121c',{flag:1});hang(q,F(-1.75,R1-3.1,0),d,-1);hang(q.clone(),F(-1.6,R1-3.1,0),d,1);for(const z of[-6.8,6.8])for(const a of[-1.7])bar(m,F(a,R1-2.2,z),F(a,Math.sqrt(R1*R1-z*z)-.2,z),.12,wh)}

/* ---------- marshals, boards before the bends, cameras on posts ---------- */
function posts(){
 const f=bag('flat'),L=P.L,long=L>9000;
 for(const b of P.bends){if(b.r>120||(b.b-b.a)*P.ds<14)continue;const d=b.a*P.ds,s=-b.s;for(const m of b.r<60?[50,100,150]:[50,100]){const e=d-m-6,j=samp(e),q=sd(j);if(q>-260&&q<200)continue;if(Math.abs(P.k[j])>1/200)break;sign(String(m),e,s*(HW+2.5))}}
 const gap=long?900:420;for(let d=340;d<L-300;d+=gap){let i=samp(d);while(Math.abs(P.k[i])>1/240)i=wrap(i+2);const s=hash(i,3)>.5?1:-1,x=(s<0?P.bl:P.br)[i]+1.9,e=i*P.ds,F=spot(e,s*x);if((s<0?P.cl:P.cr)[i]<x+3)continue;for(const[a,b]of[[-.9,-.9],[.9,-.9],[-.9,.9],[.9,.9]])f.box(F,a-.06,a+.06,-.8,3.5,b-.06,b+.06,C('#66707a'),{skip:'ut'});f.box(F,-1,1,1,1.12,-1,1,C('#8a949b'),{skip:''});f.box(F,-1,1,1.1,2.1,-1,1,C('#e8791e'),{skip:'ut'});f.box(F,-1.3,1.3,3.5,3.65,-1.3,1.3,C('#eef1f2'),{skip:''});person(e,s*x,s>0?-1.57:1.57,'#ff7a1a',1.12);blocks.push({side:s,a:e-4,b:e+4,x:x+2})}}
function masts(list){const m=bag('metal'),l=bag('lit');for(const[d,s,x]of list){const F=spot(d,s*x),c=C('#3a4148');m.box(F,-.3,.3,-2,27,-.3,.3,c);m.box(F,-2.6,2.6,26,30,-.2,.2,C('#2a3036'),{skip:''});for(let i=0;i<5;i++)for(let j=0;j<4;j++){const a=-2.4+i,h=26.2+j*.95,z=-s*.24;const p=[F(a+.8,h,z),F(a,h,z),F(a,h+.75,z),F(a+.8,h+.75,z)];s>0?l.quad(...p,C('#f3f6f4')):l.quad(p[1],p[0],p[3],p[2],C('#f3f6f4'))}}}
/* black lamp posts along the straight */
function lamps(d0,d1,side,x,gap=32){const m=bag('metal'),f=bag('flat'),c=C('#1f2429');for(let d=d0;d<=d1;d+=gap){const F=spot(d,side*x),n=-side;m.box(F,-.1,.1,-.5,11,-.1,.1,c,{skip:'u'});m.box(F,-.07,.07,10.8,11,Math.min(0,n*2.6),Math.max(0,n*2.6),c,{skip:''});bag('lit').box(F,-.28,.28,10.66,10.8,Math.min(n*1.7,n*2.7),Math.max(n*1.7,n*2.7),C('#f6f7f2'),{skip:'t'})}}

/* ---------- buildings in the country ---------- */
function house(X,Z,w,l,h,wall,roof,o={}){ // gabled house with windows
 const y=height(X,Z)-.2,yaw=o.yaw??rnd()*TAU,K=free(X,Z,y,yaw),f=bag('flat'),W=C(wall),R0=C(roof),hw=w/2,hl=l/2,rf=h+w*(o.pitch||.32),e=o.eave??.5;f.box(K,-hl,hl,-3.5,h,-hw,hw,W,{ao:.8});
 if(o.wood)f.box(K,-hl-.04,hl+.04,h*.52,h,-hw-.04,hw+.04,C(o.wood),{skip:'ut',ao:.9});
 for(const s of[-1,1]){const a=K(s*hl,h,-hw),b=K(s*hl,h,hw),c=K(s*hl,rf,0),q=o.wood?C(o.wood):W;s>0?f.quad(b,a,c,c,q):f.quad(a,b,c,c,q)}
 for(const s of[-1,1]){const a=K(-hl-e,h-.22,s*(hw+e)),b=K(hl+e,h-.22,s*(hw+e)),c=K(hl+e,rf+.12,0),d=K(-hl-e,rf+.12,0);s>0?f.quad(a,b,c,d,R0):f.quad(b,a,d,c,R0);const A=K(-hl-e,h-.4,s*(hw+e)),B=K(hl+e,h-.4,s*(hw+e));s>0?f.quad(A,B,b,a,mul(R0,.6)):f.quad(B,A,a,b,mul(R0,.6))}
 if(!o.blind){const g=bag('glass'),wc=C('#3b5566');for(const u of h>4.4?[1,3.3]:[1])for(const s of[-1,1])for(let q=-hl+1.1;q<hl-1;q+=2.3){const z=s*(hw+.07),a=K(q,u,z),b=K(q+1.1,u,z),c=K(q+1.1,u+1.25,z),d=K(q,u+1.25,z);s>0?g.quad(a,b,c,d,wc):g.quad(b,a,d,c,wc);
  if(day&&hash(q*10|0,X+u*7+s|0)>.42){const v=z+s*.03,l=[K(q,u,v),K(q+1.1,u,v),K(q+1.1,u+1.25,v),K(q,u+1.25,v)],e=C(hash(X|0,q*9|0)>.3?'#ffcf87':'#ffe9c4');s>0?bag('pane').quad(...l,e):bag('pane').quad(l[1],l[0],l[3],l[2],e)}}}
 if(o.chimney)f.box(K,hl*.4,hl*.4+.7,h,rf+1,-hw*.5,-hw*.5+.7,C('#8a6a58'))}
function chapel(X,Z,yaw,roof='#4c5a52'){const y=height(X,Z)-.2,K=free(X,Z,y,yaw),f=bag('flat'),w=C('#f4f2ea');house(X,Z,7,14,5.5,'#f4f2ea','#7a4a3a',{yaw,pitch:.55,eave:.3});f.box(K,7,11,-3,15,-2,2,w);f.box(K,6.7,11.3,15,15.5,-2.3,2.3,mul(w,.9),{skip:''});bag('glass').box(K,6.96,11.04,11,13.4,-.7,.7,C('#2c3b44'),{skip:'ut'});
 const c=new THREE.Mesh(geo([new THREE.ConeGeometry(3.1,9,4,1),roof,0,4.5,0,0,Math.PI/4],[Box(.12,1.6,.12),'#d8b04a',0,9.6,0],[Box(.12,.12,.8),'#d8b04a',0,9.9,0]),mat.flat);c.position.set(...K(9,15.4,0));c.rotation.y=-yaw;c.castShadow=true;G.add(c)}
/* a few houses round a place; style = colours of walls and roofs */
function hamlet(X,Z,n,rad,st,o={}){blocks.push({X,Z,r:rad+12});day?.homes.push([X,Z,rad]);let k=0;const put=[];for(let i=0;i<n*14&&k<n;i++){const a=rnd()*TAU,r=Math.sqrt(rnd())*rad,x=X+Math.cos(a)*r,z=Z+Math.sin(a)*r,c=close(x,z);if(c.D<(c.side<0?P.bl:P.br)[c.i]+14||put.some(q=>Math.hypot(q[0]-x,q[1]-z)<19))continue;if(Math.abs(height(x+6,z)-height(x-6,z))>4||Math.abs(height(x,z+6)-height(x,z-6))>4)continue;put.push([x,z]);
  const big=!o.small&&k%4===3;house(x,z,big?10:rr(7.5,9.5),big?rr(20,28):rr(9,14),big?5:rr(4,6.2),st.walls[k%st.walls.length],st.roofs[k%st.roofs.length],{pitch:st.pitch||.4,wood:big?st.barn:st.wood,eave:st.eave??.7,chimney:!big,blind:big,yaw:Math.round(rnd()*4)*Math.PI/2+rr(-.2,.2)});k++}}
const ALPS={walls:['#f5f1e6','#efe6d2','#f8f6ef'],roofs:['#6a4434','#5a4a42','#7a4a38'],wood:'#7a5336',barn:'#6a4a32',pitch:.34,eave:1},SOUTH={walls:['#e9d3ab','#efe3c8','#dcc096'],roofs:['#b5653f','#a85a38','#bd7049'],barn:'#cdb48a',pitch:.24,eave:.3},WEST={walls:['#efe8da','#e2d9c8','#f4efe4'],roofs:['#4a5158','#7d4a3a','#565d63'],barn:'#8d8272',pitch:.52,eave:.3};
/* long flat hall */
function shed(X,Z,w,l,h,yaw,col,roof='#c9ced2'){const y=height(X,Z),K=free(X,Z,y,yaw),f=bag('flat'),c=C(col);f.box(K,-l/2,l/2,-1,h,-w/2,w/2,c,{t:C(roof)});f.box(K,-l/2-.2,l/2+.2,h,h+.5,-w/2-.2,w/2+.2,mul(c,.7),{skip:'u',t:C(roof)});for(let a=-l/2+5;a<l/2-4;a+=9){f.box(K,a,a+5,0,Math.min(5,h-1.4),-w/2-.06,w/2+.06,C('#59636b'),{skip:'ufb'});bag(T.night?'lit':'glass').box(K,a,a+5,h-1.7,h-.8,-w/2-.05,w/2+.05,C(T.night?'#ffdf9e':'#5a7a8c'),{skip:'ufbt'})}blocks.push({X,Z,r:Math.hypot(w,l)/2+4})}
let ride;
function wheelRide(X,Z,R0=24,yaw=.5){ // big wheel, turning slowly
 const y=height(X,Z),g=new THREE.Group(),m=new THREE.MeshStandardMaterial({color:T.night?'#cfe4ff':'#eef1f2',roughness:.5,metalness:.3,emissive:T.night||day?'#4fa0ff':'#000000',emissiveIntensity:T.night?.9:0}),K=(a,b)=>new THREE.Mesh(a,b||m);blocks.push({X,Z,r:R0});
 const N=24,q=new THREE.Object3D(),H=R0+4.5,w='#ffffff',cars=new THREE.InstancedMesh(Tube(1.15,1,2.2,8),new THREE.MeshStandardMaterial({roughness:.4,emissive:T.night||day?'#ffffff':'#000000',emissiveIntensity:T.night?.25:0}),N),col=['#d8323a','#f0b429','#2f9e5f','#2b6fc2','#e87a24','#8a4fa8'],O=new THREE.Group();
 for(let i=0;i<N;i++)cars.setColorAt(i,new THREE.Color(col[i%6]));day?.dusk.push(k=>{m.emissiveIntensity=.9*k;cars.material.emissiveIntensity=.25*k});day?.big.push([X,y+H,Z,'#7fc4ff',1.6]);
 g.add(K(geo(...[-1.2,1.2].flatMap(z=>[[new THREE.TorusGeometry(R0,.16,5,64),w,0,0,z],[new THREE.TorusGeometry(R0-2.2,.16,5,64),w,0,0,z],...Array.from({length:N},(_,i)=>[Box(.12,R0,.12),w,-Math.sin(i/N*TAU)*R0/2,Math.cos(i/N*TAU)*R0/2,z,0,0,i/N*TAU])]))));g.position.y=H;
 O.add(g,cars,K(geo(...[-2.6,2.6].flatMap(z=>[-1,1].map(s=>[Tube(.28,.42,H*1.1,8),w,s*6,H/2,z,0,0,s*.25])),[Tube(.9,.9,6.4,16),w,0,H,0,Math.PI/2])));
 const S=new THREE.Sphere(new THREE.Vector3(X,y+H,Z),R0+6);O.position.set(X,y,Z);O.rotation.y=yaw;O.traverse(o=>{if(o.isMesh){o.castShadow=true;o.frustumCulled=false}});G.add(O);seen.push({o:O,c:S.center,lo:0,hi:2600**2});
 ride=t=>{if(!O.visible)return;g.rotation.z=t*.05;for(let i=0;i<N;i++){const a=i/N*TAU+t*.05;q.position.set(Math.cos(a)*R0,H+Math.sin(a)*R0-1.5,0);q.rotation.set(0,0,0);q.updateMatrix();cars.setMatrixAt(i,q.matrix)}cars.instanceMatrix.needsUpdate=true};ride(0)}
let ticks;
function turbines(list){for(const[X,Z]of day?list:[])day.red.push(X,height(X,Z)+74,Z);const mg=geo([Tube(.9,1.9,70,12),'#f1f3f4',0,35,0],[Box(5,2.6,2.6),'#e8ebed',.6,71,0]),bl=[];for(let i=0;i<3;i++)bl.push([new THREE.ConeGeometry(1.5,36,4,1).translate(0,18,0).scale(.22,1,1),'#f6f7f8',3.6,0,0,i*TAU/3,0,0]);const bg=geo(...bl),hub=[];
 for(const[X,Z,yaw]of list){const y=height(X,Z)-1,a=new THREE.Mesh(mg,mat.flat),b=new THREE.Mesh(bg,mat.flat),O=new THREE.Group();b.position.y=71;O.add(a,b);O.position.set(X,y,Z);O.rotation.y=yaw;G.add(O);hub.push(b)}ticks.push(t=>hub.forEach((h,i)=>h.rotation.x=t*(.7+i*.06)+i))}
function balloons(list){const g=new THREE.SphereGeometry(9,20,14);{const q=g.attributes.position;for(let i=0;i<q.count;i++){const y=q.getY(i);if(y<0){const k=1-.42*(y/-9)**2;q.setXYZ(i,q.getX(i)*k,y*1.35,q.getZ(i)*k)}}g.computeVertexNormals()}const o=[];
 for(const[X,Z,h,a,b]of list){const t=tex(256,64,c=>{for(let i=0;i<16;i++){c.fillStyle=i%2?a:b;c.fillRect(i*16,0,16,64)}c.fillStyle=a;c.fillRect(0,26,256,8)},{an:4}),m=new THREE.Mesh(g,new THREE.MeshLambertMaterial({map:t})),k=new THREE.Mesh(geo([Box(1.5,1.2,1.5),'#7a5636',0,-16,0],[Box(.05,4,.05),'#3a3026',.6,-13.6,.6],[Box(.05,4,.05),'#3a3026',-.6,-13.6,-.6]),mat.flat),O=new THREE.Group(),y=height(X,Z)+h;O.add(m,k);O.position.set(X,y,Z);G.add(O);o.push([O,y,X]);if(day){const e=m.material;e.emissive=new THREE.Color('#ffb060');e.emissiveMap=t;const i=o.length;ticks.push(t=>{e.emissiveIntensity=day.k*(.34+.5*Math.max(0,Math.sin(t*.9+i*2.1))**6)})}}ticks.push(t=>o.forEach(([q,y,X],i)=>{q.position.y=y+Math.sin(t*.16+i*2)*4;q.position.x=X+Math.sin(t*.05+i)*14}))}
/* water: normal map of small waves, slowly moving */
function water(X,Z,w,l,y,col,o={}){
 const nm=tex(256,256,g=>{const N=256,h=new Float32Array(N*N),W=[];for(let i=0;i<34;i++){const kx=Math.round((Math.random()-.5)*18),ky=Math.round((Math.random()-.5)*18);if(kx||ky)W.push([kx,ky,Math.random()*TAU,1/Math.hypot(kx,ky)])}for(let y=0;y<N;y++)for(let x=0;x<N;x++){let v=0;for(const w of W)v+=w[3]*Math.sin((w[0]*x+w[1]*y)/N*TAU+w[2]);h[y*N+x]=v}
  const m=g.createImageData(N,N);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const dx=h[y*N+(x+1)%N]-h[y*N+(x+N-1)%N],dy=h[((y+1)%N)*N+x]-h[((y+N-1)%N)*N+x],i=(y*N+x)*4,l=Math.hypot(dx,dy,.5);m.data[i]=128-dx/l*127;m.data[i+1]=128-dy/l*127;m.data[i+2]=.5/l*127+128;m.data[i+3]=255}g.putImageData(m,0,0)});nm.colorSpace=THREE.NoColorSpace;nm.repeat.set(w/16,l/16);
 const m=new THREE.Mesh(new THREE.PlaneGeometry(w,l),new THREE.MeshStandardMaterial({color:col,roughness:o.rough??.14,metalness:.05,normalMap:nm,normalScale:new THREE.Vector2(o.wave??.4,o.wave??.4),transparent:!!o.clear,opacity:o.clear||1,envMapIntensity:o.env??1}));m.rotation.x=-Math.PI/2;m.position.set(X,y,Z);G.add(m);ticks.push(c=>nm.offset.set(c*.011,c*.017))}

/* painted start line and grid boxes */
function gridPaint(slots,mine){
 const f=new Bag(),wh=C('#eef0ee'),bl=C('#15181b'),ye=C('#ffcf1a'),q=(d0,d1,x0,x1,c,h=.012)=>f.quad(at(d0,x0,h),at(d0,x1,h),at(d1,x1,h),at(d1,x0,h),c);
 for(let i=0;i<20;i++)for(let j=0;j<2;j++)q(j*.7-.7,j*.7,-HW+i*.7,-HW+(i+1)*.7,(i+j)%2?wh:bl);
 slots.forEach((s,i)=>{const c=i===mine?ye:wh,a=s.d+2.9,w=1.35;q(a,a+.2,s.x-w,s.x+w,c);for(const e of[-1,1])q(a-1.5,a,s.x+e*w-.09,s.x+e*w+.09,c);if(i===mine){q(a-5.9,a-1.5,s.x-w-.09,s.x-w+.09,c);q(a-5.9,a-1.5,s.x+w-.09,s.x+w+.09,c);q(a-6.1,a-5.9,s.x-w,s.x+w,c)}});
 f.g=new Map([[0,[...f.g.values()].flat()]]);const m=f.mesh(mat.paint);m.receiveShadow=true;return m} // one piece, also where the grid crosses a square of the map, so that all of it can be taken away again

/* ---------- sky: painted once by the graphics card, then used as backdrop and as reflections ---------- */
const DOME=`float el=-.06+1.63*pow(vUv.y,1.5),az=vUv.x*6.2831853;vec3 D=vec3(cos(el)*cos(az),sin(el),cos(el)*sin(az));`;
const NOISE=`float H(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float N(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(H(i),H(i+vec2(1,0)),f.x),mix(H(i+vec2(0,1)),H(i+vec2(1,1)),f.x),f.y);}
  float B(vec2 p){float v=0.,k=.5;for(int i=0;i<7;i++){v+=k*N(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;k*=.5;}return v;}`;
function domeGeo(){const g=new THREE.BufferGeometry(),p=[],t=[],ix=[],nu=48,nv=20;for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const v=j/nv,el=-.06+1.63*v**1.5,az=i/nu*TAU;p.push(Math.cos(el)*Math.cos(az),Math.sin(el),Math.cos(el)*Math.sin(az));t.push(i/nu,v)}for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const k=j*(nu+1)+i;ix.push(k,k+1,k+nu+1,k+1,k+nu+2,k+nu+1)}
 g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(t,2));g.setIndex(ix);return g}
/* full = a material that fills a whole picture, paint = fills it, blend = an empty picture to mix reflections in */
function painter(R){
 const sc=new THREE.Scene(),cm=new THREE.Camera(),q=new THREE.Mesh(new THREE.PlaneGeometry(2,2));q.frustumCulled=false;sc.add(q);
 return{g:q.geometry,full:(uniforms,fragmentShader)=>new THREE.ShaderMaterial({depthTest:false,depthWrite:false,blending:THREE.NoBlending,uniforms,vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader}),
  paint(m,rt){q.material=m;const old=R.getRenderTarget();R.setRenderTarget(rt);R.render(sc,cm);R.setRenderTarget(old)},
  blend(e){const t=new THREE.WebGLRenderTarget(e.width,e.height,{type:THREE.HalfFloatType,depthBuffer:false,generateMipmaps:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});t.texture.mapping=THREE.CubeUVReflectionMapping;return t}}}
/* what clouds make of a colour: k = how bright its grey is, c = how much of it */
const lum=v=>v[0]*.3+v[1]*.59+v[2]*.11,greyed=(v,k,c)=>{const g=lum(v)*k;return[lerp(v[0],g*.93,c),lerp(v[1],g*.985,c),lerp(v[2],g*1.07,c)]};
const hexRGB=s=>{const n=parseInt(s.slice(1),16);return[(n>>16)/255,(n>>8&255)/255,(n&255)/255]};
function sky(R){
 const c=h=>{const k=new THREE.Color().setStyle(h,THREE.LinearSRGBColorSpace);return new THREE.Vector3(k.r,k.g,k.b)},s=new THREE.Vector3(...T.sun).normalize(),K=T.sky,rt=new THREE.WebGLRenderTarget(2048,640,{depthBuffer:false});rt.texture.wrapS=THREE.RepeatWrapping;
 const m=new THREE.ShaderMaterial({depthTest:false,uniforms:{a:{value:c(K.top)},b:{value:c(K.mid)},h:{value:c(K.hor)},s:{value:s},cov:{value:K.cov},nt:{value:T.night?1:0},o:{value:TRACKS.indexOf(T)*7.3+2},aw:{value:c(K.away||K.hor)},gw:{value:new THREE.Vector2(...(K.glow||[1,0])).normalize()}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`precision highp float;varying vec2 vUv;uniform vec3 a,b,h,s,aw;uniform vec2 gw;uniform float cov,nt,o;
  ${NOISE}
  void main(){${DOME}float y=max(D.y,0.);float gg=smoothstep(-.3,.95,dot(normalize(D.xz),gw));vec3 hh=mix(aw,h,gg),k=mix(hh,b,smoothstep(0.,mix(.2,.3,gg),y));k=mix(k,a,smoothstep(.16,.85,y));float q=max(dot(D,s),0.);
   if(nt<.5){k+=vec3(1.,.9,.7)*(pow(q,6.)*.10+pow(q,60.)*.22+pow(q,900.)*.9);}
   vec2 p=D.xz/(y+.13)*1.25+o;float f=B(p),e=B(p+s.xz*.16),w=smoothstep(cov,cov+.26,f)*smoothstep(.015,.14,y),l=clamp(.72+(f-e)*3.2,0.,1.);
   vec3 cl=nt>.5?mix(vec3(.06,.09,.17),vec3(.20,.24,.36),l*.6):mix(vec3(.66,.72,.79),vec3(1.),l)+vec3(.25,.18,.08)*pow(q,8.);if(nt>.5)cl=mix(cl,vec3(.62,.30,.22)*(.5+l),gg*smoothstep(.5,.05,y)*.8);k=mix(k,cl,w*(nt>.5?.75:.92));
   float ci=smoothstep(.5,.9,B(p*vec2(.35,1.3)+9.))*smoothstep(.05,.3,y);if(nt<.5)k=mix(k,vec3(1.),ci*.28);
   if(nt>.5){vec2 g=floor(vUv*vec2(1500.,460.));float st=step(.9975,H(g))*smoothstep(.06,.3,y)*(1.-w);k+=st*(.35+.65*H(g+3.));float mo=smoothstep(.99935,.9996,q);k=mix(k,vec3(.96,.94,.86),mo*(1.-w*.6));k+=vec3(.3,.34,.45)*pow(q,160.)*.5;k+=vec3(.5,.22,.08)*exp(-y*7.)*.5*gg;cl=vec3(0.);}
   k+=(H(vUv*931.)-.5)/255.;gl_FragColor=vec4(k,f);}`}); // the noise of the clouds goes along: where they are thick, the rain clouds grow first
 const{full,paint,blend,g:sheetG}=painter(R);paint(m,rt);
 // the same sky under rain clouds
 const N=!!T.night,X=v=>({value:new THREE.Vector3(...v)}),H=hexRGB,rc=new THREE.WebGLRenderTarget(1024,320,{depthBuffer:false});rc.texture.wrapS=THREE.RepeatWrapping;
 const mc=full({o:m.uniforms.o,s:m.uniforms.s,gw:m.uniforms.gw,...(N?{a:X([.055,.06,.085]),b:X([.105,.105,.14]),h:X([.34,.25,.22]),aw:X([.16,.16,.205]),cl:X([.2,.185,.215]),cd:X([.085,.085,.115])}:{a:X(greyed(H(K.top),.98,1)),b:X(greyed(H(K.mid),.72,1)),h:X(greyed(H(K.hor),.66,1)),aw:X(greyed(H(K.hor),.64,1)),cl:X(greyed([1,1,1],.6,1)),cd:X(greyed(H('#a8b6c8'),.56,1))})},`precision highp float;varying vec2 vUv;uniform vec3 a,b,h,aw,cl,cd,s;uniform vec2 gw;uniform float o;${NOISE}
  void main(){${DOME}float y=max(D.y,0.),gg=smoothstep(-.3,.95,dot(normalize(D.xz),gw));vec3 k=mix(mix(aw,h,gg),b,smoothstep(0.,mix(.2,.3,gg),y));k=mix(k,a,smoothstep(.16,.85,y));vec2 p=D.xz/(y+.13)*1.25+o;float f=B(p),l=clamp(.72+(f-B(p+s.xz*.16))*3.2,0.,1.);
   k=mix(k,mix(cd,cl,l)*(1.-.42*smoothstep(.36,.7,f)),smoothstep(.08,.34,f)*smoothstep(.015,.14,y));gl_FragColor=vec4(k+(H(vUv*931.)-.5)/255.,1.);}`);paint(mc,rc);m.dispose();mc.dispose();
 const u={t:{value:rt.texture},g:{value:rc.texture},c:{value:0},fl:{value:0}},VS='varying vec2 vUv;varying vec3 D;void main(){vUv=uv;D=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  g=domeGeo(),mk=(t,f)=>new THREE.ShaderMaterial({side:THREE.DoubleSide,depthWrite:false,depthTest:false,fog:false,uniforms:{t:{value:t},s:{value:s}},vertexShader:VS,fragmentShader:`varying vec2 vUv;varying vec3 D;uniform sampler2D t;uniform vec3 s;void main(){vec3 k=texture2D(t,vUv).rgb;${f}gl_FragColor=vec4(k,1.);}`});
 const dome=new THREE.Mesh(g,new THREE.ShaderMaterial({side:THREE.DoubleSide,depthWrite:false,depthTest:false,fog:false,uniforms:u,vertexShader:VS,fragmentShader:`varying vec2 vUv;varying vec3 D;uniform sampler2D t,g;uniform float c,fl;void main(){vec4 n=texture2D(t,vUv);vec3 k=n.rgb;
  if(c>0.){float y=max(normalize(D).y,0.),w=mix(c,smoothstep(1.02-1.2*c,1.3-1.2*c,n.a),smoothstep(0.,.16,y));k=mix(mix(k,vec3(dot(k,vec3(.3,.59,.11))*.86),c*.6),texture2D(g,vUv).rgb,w);k+=fl*vec3(.5,.55,.7)*(.25+w*n.a)*smoothstep(-.1,.3,y);}gl_FragColor=vec4(k,1.);}`}));dome.scale.setScalar(900);dome.frustumCulled=false;dome.renderOrder=-100;
 // reflections: sky in linear light, a bright sun, ground below
 const es=new THREE.Scene(),fair=mk(rt.texture,`k=pow(k,vec3(2.2))*${T.night?'1.6':'1.25'};float q=dot(normalize(D),s);k+=vec3(1.,.93,.8)*smoothstep(.992,.999,q)*${T.night?'1.5':'26.'};`),ed=new THREE.Mesh(g,fair);ed.scale.setScalar(60);es.add(ed);
 const gr=new THREE.Mesh(new THREE.CircleGeometry(60,32),new THREE.MeshBasicMaterial({color:T.night?'#14181f':'#4d5a40'}));gr.rotation.x=-Math.PI/2;gr.position.y=-3;es.add(gr);
 if(T.night)for(let i=0;i<26;i++){const a=i/26*TAU,b=new THREE.Mesh(new THREE.PlaneGeometry(i%3?2:5,i%3?5:2),new THREE.MeshBasicMaterial({color:new THREE.Color(['#ffd08a','#8fd6ff','#ff6aa8','#ffe6c0'][i%4]).multiplyScalar(i%3?3:6),side:2}));b.position.set(Math.cos(a)*24,2+(i*7%5)*2,Math.sin(a)*24);b.lookAt(0,2,0);es.add(b)}
 // three pictures: fair, covered, and covered without the lamps. The last one is for the road, which mirrors the sky alone as soon as it is wet
 const pm=new THREE.PMREMGenerator(R),shot=()=>pm.fromScene(es,.015,.1,200),env=shot(),bulbs=es.children.slice(2);ed.material=mk(rc.texture,`k=pow(k,vec3(2.2))*${N?'1.6':'1.25'};`);gr.material.color.set(N?'#0c0f14':'#3c4043');const dull=shot();for(const b of bulbs)b.visible=false;const bare=N?shot():dull;pm.dispose();fair.dispose();for(const o of es.children){if(o!==ed)o.geometry.dispose();o.material.dispose()}
 const out=blend(env),low=blend(env),mix=full({A:{value:env.texture},C:{value:null},c:{value:0}},'varying vec2 vUv;uniform sampler2D A,C;uniform float c;void main(){gl_FragColor=mix(texture2D(A,vUv),texture2D(C,vUv),c);}'),
  melt=(C,c,to)=>{mix.uniforms.C.value=C.texture;mix.uniforms.c.value=c;paint(mix,to)};melt(dull,0,out);melt(bare,0,low);mat.road.envMap=mat.tar.envMap=low.texture;
 // the light under these clouds. Answers nothing as long as it stays the same
 const col=()=>new THREE.Color(),RGB=(c,v)=>c.setRGB(v[0],v[1],v[2],THREE.SRGBColorSpace),f=N?.62:1,rub=mat.rub.opacity,L={col:new THREE.Color(T.sunC),int:0,sky:col(),ground:col(),hint:0,haze:col(),dens:0,lamps:0,car:.4,flash:0};L.far=L.haze;let c0=0,m0=0,was='';
 return{dome,env:out.texture,own:[rt,rc,env,dull,...(N?[bare]:[]),out,low,mix,sheetG],weather(s){const c=s.dim||0,w=s.wet||0,r=s.rain||0,now=[c,w,r,s.flash||0].map(v=>v.toFixed(3)).join();if(now===was)return null;was=now;
  u.c.value=c;u.fl.value=L.flash=s.flash||0;L.int=T.sunI*(1-.88*c);RGB(L.sky,greyed(H(T.hemi[0]),.94,c*f));RGB(L.ground,greyed(H(T.hemi[1]),.8,c*f*.55));L.hint=T.hemi[2]*(1-.1*c);RGB(L.haze,greyed(H(T.fog[0]),N?.9:.68,c*f));L.dens=lerp(T.fog[1],Math.max(T.fog[1],76e-5),c)+r*78e-5;L.lamps=N?1:.3*c+.16*r;L.car=N?1.55:lerp(.4,.5,c);
  soak.wet.value=w;mat.road.envMapIntensity=N?lerp(.62,1,w):lerp(.32,.74,w);mat.tar.envMapIntensity=N?lerp(.55,.95,w):lerp(.3,.7,w);mat.rub.opacity=rub*(1-.5*w);
  const m=Math.max(c,N?ss(0,.15,w):0);if(Math.abs(c-c0)>.004||c===0&&c0){c0=c;melt(dull,c*.94,out)}if(Math.abs(m-m0)>.004||m===0&&m0){m0=m;melt(bare,N?m:m*.94,low)}return L}}}

/* ---------- the 24 hours: the same venue from the afternoon through the night to the next afternoon ----------
   Everything that changes is a colour or a number on the graphics card. Nothing is built while the race is on, so the hours pass without a stutter.
   A row holds at its hour and melts into the next one: hours since 16:00 / light of the sun or the moon, strength / light from the sky, from the ground, strength / haze towards the sun, away from it, density /
   sky at the top, half way up, at the horizon towards the sun, away from it / clouds in the light, in the shade / glow round the sun, strength / clearness of the sky, stars, lamps, reflections on the cars */
const HOURS=[
 [0,   '#ffeccb',3.6,'#c4d6ea','#8a8560',1.45,'#dfe2da','#dbe2e2',42,'#2a6cb4','#88bae0','#ece8da','#e4e8e4','#ffffff','#a8b6c8','#ffe6b2',1,  .47,0,0,.4],
 [3.3, '#ffdca8',3.4,'#c2d2e6','#8e8058',1.35,'#e8dcc2','#d6dada',44,'#2c68ae','#90b6d8','#f4e2be','#dcdcd8','#fff6e6','#a4adc0','#ffd896',1.1,.48,0,0,.42],
 [4.7, '#ffbd6e',3.1,'#b6bedc','#8a7048',1.15,'#eec592','#c0b8bc',50,'#2b5c9e','#98aac6','#ffcf88','#c8bcc0','#ffe6c0','#988fa8','#ffb860',1.5,.5, 0,.1,.46],
 [5.35,'#ff9a48',2.2,'#a09fca','#70563e',1,   '#e29a62','#9a8ca6',52,'#28497f','#8d86a8','#ff9c4a','#a08fa8','#ffb888','#7a6c8c','#ff8a3a',1.9,.5, 0,.35,.55],
 [5.8, '#ff6a34',.5, '#8180b4','#4c4048',.88, '#b86a58','#6a648c',54,'#1e3466','#6c6292','#fb7038','#6a6490','#f08a70','#4c4a6c','#ff5a24',1.7,.52,0,.7,.8],
 [6.3, '#a9bcff',0,  '#5c68a4','#34323e',.74, '#6a4c5c','#3c4066',54,'#101f47','#37407a','#b8563c','#3c4470','#6a5a7c','#2a3050','#c0452a',1,  .53,.35,.95,1.1],
 [7,   '#a9bcff',.55,'#4c62a6','#282a38',.64, '#1e2444','#1a2244',50,'#070e28','#141f4a','#2c3460','#1c2750','#4a5680','#141b34','#30406c',.3, .55,1,1,1.35],
 [9.5, '#b4c4ff',.8, '#4a62ac','#262836',.62, '#141b36','#141b36',46,'#040919','#0d1638','#1a2548','#172042','#46527c','#10172e','#30406c',0,  .57,1,1,1.45],
 [12.3,'#b4c4ff',.6, '#4c62aa','#282a38',.64, '#181f3c','#161e3a',50,'#050b1f','#101a40','#222c54','#19234a','#465280','#121932','#30406c',.1, .56,1,1,1.4],
 [13.1,'#b4c4ff',.25,'#6274ae','#363844',.74, '#5a4e68','#39456a',62,'#122450','#3e5590','#c8806c','#48547e','#8a7a98','#333c5e','#d86a4a',.9, .54,.35,.85,1.1],
 [13.7,'#ff8a4c',0,  '#8a94c4','#545058',.9,  '#c08a78','#7e86a8',78,'#223f7c','#7686b4','#ff9a68','#8c90b4','#ffb8a0','#6a7094','#ff7a40',1.6,.52,0,.6,.8],
 [14.35,'#ffa45c',1.6,'#a8b4d8','#70685a',1.08,'#eab88e','#b0b4c0',92,'#2a5598','#90a6c8','#ffc488','#b8b8c4','#ffdcb8','#8c92ac','#ffa050',1.8,.5,0,.25,.55],
 [15.3,'#ffcb8e',2.8,'#bccae2','#807c5e',1.25,'#ecd4b4','#ccd2d4',80,'#2d65aa','#92b6d8','#ffe2ba','#d4dadc','#fff0d8','#a0aabe','#ffd090',1.3,.48,0,0,.42],
 [17.5,'#fff0d2',3.5,'#c6dcf0','#86865e',1.45,'#dde4e0','#d6e0e4',50,'#2468b2','#7cb4e0','#e8eae2','#dfe8ea','#ffffff','#aab8c8','#ffeac0',1,  .46,0,0,.4],
 [21,  '#fff6e4',3.7,'#c8dff4','#8a8a62',1.5, '#d9e4e8','#d9e4e8',38,'#1f62b2','#74aee2','#dee9ee','#dee9ee','#ffffff','#b0bccb','#fff2d6',.9, .5, 0,0,.4]];
HOURS.push([24,...HOURS[0].slice(1)]);
const MOON=[6.3,13.7]; // from here to here the light comes from the moon. At both ends its strength is nothing, so nobody sees the change
/* the way of the sun over a June day at 48 degrees north, a little flatter so that the shadows stay long. It sets over the end of the long straight. h = hour of the day. Answers {e: height, a: direction on the map} */
function sunAt(h){const H=(h-13.9)*Math.PI/12,L=.8378,D=.4014,e=Math.asin(Math.sin(L)*Math.sin(D)+Math.cos(L)*Math.cos(D)*Math.cos(H));return{e:e>0?e*.72:e,a:Math.atan2(Math.sin(H),Math.cos(H)*Math.sin(L)-Math.tan(D)*Math.cos(L))-1.11}}
const moonAt=r=>{const t=clamp((r-5)/9.6,0,1);return{e:.07+.58*Math.sin(Math.PI*t),a:-1.11+(t-.5)*2.3}};
const MIRROR=[0,4.7,5.8,6.9,9.5,13.3,14.5,18.5]; // hours whose reflections are painted beforehand
/* paints the clouds once, and the reflections of eight hours. set(h) then gives the venue the look of any hour and answers with the light that belongs to it */
function wholeDay(R,small){
 const v3=()=>({value:new THREE.Vector3()}),clouds=new THREE.WebGLRenderTarget(small?1024:2048,small?320:640,{depthBuffer:false,type:THREE.HalfFloatType});clouds.texture.wrapS=THREE.RepeatWrapping;
 const{full,paint,blend,g:sheetG}=painter(R);
 {const m=full({o:{value:TRACKS.indexOf(T)*7.3+2}},`precision highp float;varying vec2 vUv;uniform float o;${NOISE}
  void main(){${DOME}float y=max(D.y,0.);vec2 p=D.xz/(y+.13)*1.25+o;float f=B(p);gl_FragColor=vec4(f,B(p+vec2(.16,0.))-f,B(p+vec2(0.,.16))-f,smoothstep(.5,.9,B(p*vec2(.35,1.3)+9.))*smoothstep(.05,.3,y));}`);paint(m,clouds);m.dispose()}
 // the dome. Its colours are worked out anew in every picture, only the shape of the clouds comes from the painting: thickness, its slope in two directions, high haze
 const u={t:{value:clouds.texture},a:v3(),b:v3(),h:v3(),aw:v3(),cl:v3(),cd:v3(),gc:v3(),s:v3(),e:v3(),mv:v3(),ec:v3(),gs:{value:1},gl:{value:0},fl:{value:0},cov:{value:.5},st:{value:0},mo:{value:0},ro:{value:0},ek:{value:1},sp:{value:0}},g=domeGeo();
 const mk=f=>new THREE.ShaderMaterial({side:THREE.DoubleSide,depthWrite:false,depthTest:false,fog:false,uniforms:u,vertexShader:'varying vec2 vUv;varying vec3 P;void main(){vUv=uv;P=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`precision highp float;varying vec2 vUv;varying vec3 P;uniform sampler2D t;uniform vec3 a,b,h,aw,cl,cd,gc,s,e,mv,ec;uniform float gs,gl,fl,cov,st,mo,ro,ek,sp;${NOISE}
  void main(){vec3 D=normalize(P);float y=max(D.y,0.),gg=smoothstep(-.4,.95,dot(normalize(D.xz),normalize(s.xz))),q=max(dot(D,s),0.),m=max(dot(D,mv),0.);vec3 k=mix(mix(aw,h,gg),b,smoothstep(0.,mix(.2,.3,gg),y));k=mix(k,a,smoothstep(.16,.85,y));
   vec4 n=texture2D(t,vec2(vUv.x+ro,vUv.y));float w=smoothstep(cov,cov+.26,n.x)*smoothstep(.015,.14,y),c=cos(ro*6.2831853),i=sin(ro*6.2831853),l=clamp(.72-dot(n.yz,vec2(e.x*c-e.z*i,e.x*i+e.z*c))*3.2,0.,1.);
   if(st>.001){float el=asin(clamp(D.y,-1.,1.)),band=exp(-pow(dot(D,vec3(.52,.5,-.69))*3.4,2.))*(.25+.9*n.x);vec2 r=vUv*vec2(900.,276.),id=floor(r),f=fract(r)-.5-(vec2(H(id+7.),H(id+11.))-.5)*.6;f*=vec2(.4*cos(el),140.*sqrt(max(vUv.y,.01))/276.);
    float on=step(1.-.02-band*.03,H(id)),z=.05+.07*pow(H(id+5.),3.);k+=mix(vec3(.75,.85,1.),vec3(1.,.9,.72),H(id+9.))*on*smoothstep(z,z*.35,length(f))*(.35+.65*H(id+3.))*smoothstep(.02,.2,y)*st;k+=vec3(.075,.08,.12)*band*st*smoothstep(.02,.3,y);}
   k+=gc*gs*(pow(q,6.)*.10+pow(q,60.)*.22+pow(q,900.)*.7);k=mix(k,min(vec3(1.),gc*.35+.72),smoothstep(.99968,.9999,q)*min(1.,gs));
   if(mo>.001){k+=vec3(.3,.34,.45)*(pow(m,160.)*.34+pow(m,2400.)*.5)*mo;k=mix(k,vec3(.97,.95,.88)*(.8+.2*N((D.xz-mv.xz)*190.+4.)),smoothstep(.99982,.99989,m)*mo);}
   vec3 o=mix(cd,cl,l)+gc*gs*(pow(q,8.)*.24+gg*smoothstep(.55,.04,y)*.16*l)+vec3(.2,.24,.34)*pow(m,24.)*.5*mo;o*=1.-gl*.42*smoothstep(.36,.7,n.x);k=mix(k,o,w*mix(.92,1.,gl));k=mix(k,mix(cl,o,.4),n.w*.26*(1.-st*.8)*(1.-gl));k+=fl*vec3(.5,.55,.7)*(.25+w*n.x)*smoothstep(-.1,.3,y);
   ${f}gl_FragColor=vec4(k+(H(gl_FragCoord.xy*.37)-.5)/255.,1.);}`});
 const dome=new THREE.Mesh(g,mk(''));dome.scale.setScalar(900);dome.frustumCulled=false;dome.renderOrder=-100;
 // the light of an hour
 const rows=HOURS.map(r=>r.map(v=>typeof v==='string'?hexRGB(v):v)),now=[],col=()=>new THREE.Color(),RGB=(c,v)=>c.setRGB(v[0],v[1],v[2],THREE.SRGBColorSpace),
  GLOOM=[[3,.94],[4,.8],[6,.68],[7,.66],[9,.98],[10,.72],[11,.66],[12,.64],[13,.6],[14,.56]], // what clouds make of a colour: how bright its grey is
  L={dir:new THREE.Vector3(),col:col(),int:0,sky:col(),ground:col(),hint:0,haze:col(),far:col(),dens:0,lamps:0,car:.4,sun:u.s.value};
 const light=(r,c=0,rain=0)=>{let i=0;while(i<rows.length-2&&r>=rows[i+1][0])i++;const a=rows[i],b=rows[i+1],t=clamp((r-a[0])/(b[0]-a[0]),0,1);for(let k=1;k<a.length;k++)now[k]=Array.isArray(a[k])?mixc(a[k],b[k],t):lerp(a[k],b[k],t);
  if(c>0){const n=now[19];for(const[k,g]of GLOOM)now[k]=greyed(now[k],g*(1+.35*n),c*(1-.38*n));now[2]*=1-.88*c;now[5]*=1-.1*c;now[8]=lerp(now[8],76,c)+rain*78;now[16]*=1-.96*c;now[17]=lerp(now[17],.08,c);now[18]*=1-c;now[19]=Math.max(now[19],.3*c+.16*rain);now[20]=lerp(now[20],Math.max(.5,now[20]),c)}u.gl.value=c;
  const s=sunAt((r+16)%24),m=moonAt(r),moon=r>MOON[0]&&r<MOON[1],to=(v,e,z)=>v.set(Math.cos(e)*Math.cos(z),Math.sin(e),Math.cos(e)*Math.sin(z));to(u.s.value,s.e,s.a);to(u.mv.value,m.e,m.a);moon?L.dir.copy(u.mv.value):to(L.dir,Math.max(.02,s.e),s.a);u.e.value.copy(L.dir);
  soak.glint.value=moon?1:lerp(.16,1,ss(.04,.4,s.e)); // a sun just above the ground, cut by the trees, would look like small fires on the road
  RGB(L.col,now[1]);L.int=now[2];RGB(L.sky,now[3]);RGB(L.ground,now[4]);L.hint=now[5];RGB(L.haze,now[6]);RGB(L.far,now[7]);L.dens=now[8]*1e-5;L.lamps=now[19];L.car=now[20];
  for(const[k,j]of[['a',9],['b',10],['h',11],['aw',12],['cl',13],['cd',14],['gc',15]])u[k].value.set(...now[j]);u.gs.value=now[16];u.cov.value=now[17];u.st.value=now[18];u.mo.value=ss(5.6,7,r)*ss(14.2,13,r)*(1-.97*c);u.ro.value=r*.006;
  u.ec.value.set(L.col.r,L.col.g,L.col.b);u.ek.value=lerp(1.25,1.6,L.lamps);u.sp.value=moon?1.5*L.int:7.2*L.int};
 // reflections: the sky in linear light, the sun or the moon, the ground, and lamps at night
 const es=new THREE.Scene(),ed=new THREE.Mesh(g,mk('k=pow(max(k,0.),vec3(2.2))*ek+ec*sp*smoothstep(.992,.999,dot(D,e));'));ed.scale.setScalar(60);es.add(ed);const gr=new THREE.Mesh(new THREE.CircleGeometry(60,32),new THREE.MeshBasicMaterial());gr.rotation.x=-Math.PI/2;gr.position.y=-3;es.add(gr);
 const cards=[];for(let i=0;i<20;i++){const a=i/20*TAU,c=new THREE.Color(['#ffd08a','#dfe9ff','#ffe6c0','#ffb070'][i%4]).multiplyScalar(i%3?2.2:4.4),b=new THREE.Mesh(new THREE.PlaneGeometry(i%3?2:5,i%3?4:1.6),new THREE.MeshBasicMaterial({side:2}));b.position.set(Math.cos(a)*24,2+(i*7%5)*2,Math.sin(a)*24);b.lookAt(0,2,0);es.add(b);cards.push([b.material,c])}
 // one picture of each hour, one of a covered sky, and one of nothing but lamps. Added up they give what the cars mirror; the wet road mirrors the sky alone
 const pm=new THREE.PMREMGenerator(R),day1=new THREE.Color('#4d5a40'),night=new THREE.Color('#10131a'),shot=()=>pm.fromScene(es,.015,.1,200),lit=on=>{for(const[m,c]of cards){m.color.copy(c);m.visible=on}ed.visible=gr.visible=!on};lit(false);
 const envs=MIRROR.map(r=>{light(r);gr.material.color.copy(day1).lerp(night,L.lamps);return shot()});light(20,1);gr.material.color.set('#3c4043');const dull=shot(),dull0=lum(now[10]);lit(true);const bulbs=shot();pm.dispose();
 for(const o of es.children){if(o!==ed)o.geometry.dispose();o.material.dispose()}
 // mixed for the hour: one for the cars, one for the road
 const out=blend(envs[0]),low=blend(envs[0]);mat.road.envMap=mat.tar.envMap=low.texture;
 const mix=full({A:{value:null},B:{value:null},k:{value:0},C:{value:dull.texture},c:{value:0},g:{value:1},D:{value:bulbs.texture},l:{value:0}},'varying vec2 vUv;uniform sampler2D A,B,C,D;uniform float k,c,g,l;void main(){vec4 n=mix(texture2D(A,vUv),texture2D(B,vUv),k);if(c>0.)n=mix(n,texture2D(C,vUv)*g,c);if(l>0.)n.rgb+=texture2D(D,vUv).rgb*l;gl_FragColor=n;}');let last=-9,lamp0=-9,dim0=0,wet0=-1;
 return{dome,env:out.texture,own:[clouds,out,low,dull,bulbs,...envs,mix,sheetG],light:L,set(h,s={}){const r=((h-16)%24+24)%24,c=s.dim||0,w=s.wet||0;light(r,c,s.rain||0);u.fl.value=L.flash=s.flash||0;
  soak.ink.value=lerp(.5,.8,L.lamps);if(Math.abs(w-wet0)>.002){wet0=w;soak.wet.value=w;mat.road.envMapIntensity=lerp(.32,.74,w);mat.tar.envMapIntensity=lerp(.3,.7,w);mat.rub.opacity=.4*(1-.5*w)}
  if(Math.abs(r-last)>.008||Math.abs(c-dim0)>.004){last=r;dim0=c;mix.uniforms.c.value=c*.94;mix.uniforms.g.value=(lum(now[10])/dull0)**2.2;let i=MIRROR.length-1;while(MIRROR[i]>r)i--;const a=MIRROR[i],b=MIRROR[i+1]??24;mix.uniforms.A.value=envs[i].texture;mix.uniforms.B.value=envs[(i+1)%envs.length].texture;mix.uniforms.k.value=clamp((r-a)/(b-a),0,1);mix.uniforms.l.value=0;paint(mix,low);mix.uniforms.l.value=L.lamps;paint(mix,out)}
  if(Math.abs(L.lamps-lamp0)>.002){lamp0=L.lamps;for(const f of day.dusk)f(lamp0)}return L}}}


/* ---------- pit area on the left of the main straight: entry road, pit wall, a garage and a box for every car, race control, truck park ---------- */
const PF=(a,h,b)=>at(-a,-b,h); // its frame: b = metres to the left of the centre line, a runs against the driving direction
const yard=s=>{const r=lane(s)+4.5;return s<-180?r:s<-172?lerp(r,PIT.deep,ss(-180,-172,s)):s<108?PIT.deep:s<116?lerp(PIT.deep,r,ss(108,116,s)):r}; // outer edge of the asphalt
const tint=i=>Cars.hue(i),tag=i=>Cars.LIST[i].name;
const teamRow=(g,i,name,col)=>{const y=i*128,c=new THREE.Color(col),l=c.r*.3+c.g*.6+c.b*.1;g.fillStyle=col;g.fillRect(0,y,1024,128);g.fillStyle='rgba(0,0,0,.14)';for(let k=0;k<3;k++){g.beginPath();g.moveTo(40+k*46,y+128);g.lineTo(78+k*46,y);g.lineTo(100+k*46,y);g.lineTo(62+k*46,y+128);g.fill()}
  g.fillStyle=l>.36?'#14181c':'#fff';g.textBaseline='middle';g.textAlign='center';g.font='italic 900 92px "Barlow Condensed",'+FONT;g.fillText(name,540,y+68,660);g.font='italic 800 104px "Barlow Condensed",'+FONT;g.fillText(i+1,944,y+70)};
let named=[];
const teamT=()=>tex(1024,1024,g=>{named=[];for(let i=0;i<8;i++)teamRow(g,i,tag(i),tint(i))},{rep:0});
/* who stands in which garage in this race: list[i] = [name, colour], nothing = as built */
function teams(list){const t=mat.team.map,g=t.image.getContext('2d');let n=0;for(let i=0;i<8;i++){const[a,c]=list[i]||[tag(i),tint(i)],k=a+c;if(k===(named[i]||tag(i)+tint(i)))continue;named[i]=k;teamRow(g,i,a,c);n=1}if(n)t.needsUpdate=true}
const team=(b,i,F,a0,a1,h0,h1,x)=>b.quad(F(a1,h0,x),F(a0,h0,x),F(a0,h1,x),F(a1,h1,x),[1,1,1],[.02,1-(i+1)/8+.004,.98,1-i/8-.004]); // name board facing the track
function pits(){
 const F=PF,f=bag('flat'),g=bag('glass'),l=bag('lit'),m=bag('metal'),w=bag('crowd'),A=bag('ads'),pt=bag('paint'),tm=bag('team'),wh=C('#e8ebec'),gr=C('#b4babf'),dk=C('#20262b'),red=C('#c4121c'),ye=C('#ffcf1a'),line=C('#eef0ee'),S0=PIT.yard[0],S1=PIT.out1+8,I=s=>Math.round(s/P.ds);
 const hg=C(T.hemi[1]),hm=(hg[0]+hg[1]+hg[2])/3,under=hg.map(v=>hm/v); // ceilings: light from below without its colour
 // asphalt from the edge of the track to the back of the yard, grass beside the two slip roads
 const shade=(X,Z,Y,x)=>{const v=(-x>PIT.front+13?1.28:-x>16.8?1.12:1.02)+.1*fbm(X*.2,Z*.2,3);return[v,v,v]};
 sheet('tar').add(I(S0),I(S1),i=>{const Y=yard(i*P.ds);return[[-Y-3,-2.2,-(Y+3)/14],...[1,.42,.31,.19].map(t=>[-lerp(HW,Y,t),t===1?-.05:-.02,-lerp(HW,Y,t)/14]),[-HW+.02,-.003,-HW/14]]},{rep:16,col:shade});
 const a=C(T.turf[0]),b=C(T.turf[1]),green=(X,Z)=>mixc(a,b,fbm(X/26,Z/26,3));for(const[p,q]of[[S0,-172],[108,S1]])sheet('turf').add(I(p),I(q),i=>{const Y=yard(i*P.ds);return[[-Y-22,-2.8],[-Y-15,-.22],[-Y-6,-.1],[-Y+.05,-.02]]},{rep:16,col:green});
 // lines: fast lane, speed limit, hatched wedge at the entry
 pt.along(PIT.in1,PIT.out0+4,-1,10.55,.01,10.7,.01,line);pt.along(PIT.in1,PIT.out0+4,-1,16.75,.01,16.9,.01,line);
 for(const[s,c]of[[PIT.in1,line],[PIT.in1+.6,red],[PIT.out0,line]])pt.along(s,s+.4,-1,10.7,.012,16.75,.012,c);
 {const b=new Bag(),n=8,d0=-152,d1=-137;for(let k=0;k<n;k++){const a=lerp(d0,d1,k/n),c=lerp(d0,d1,(k+1)/n),x=lane(a),y=lane(c),w=1.7,h=.013;b.quad(at(a,-x-w,h),at(a,-x+w,h),at(c,-y+w,h),at(c,-y-w,h),[1,1,1],[0,k/n,1,(k+1)/n])}
  const t=tex(256,512,g=>{g.clearRect(0,0,256,512);g.fillStyle='#f4f6f4';g.beginPath();g.moveTo(128,6);g.lineTo(196,120);g.lineTo(146,120);g.lineTo(146,236);g.lineTo(110,236);g.lineTo(110,120);g.lineTo(60,120);g.fill();g.save();g.translate(128,384);g.scale(1,2);g.font='900 116px '+FONT;g.textAlign='center';g.textBaseline='middle';g.fillText('進站',0,4);g.restore()},{rep:0}),q=b.mesh(new THREE.MeshLambertMaterial({map:t,transparent:true,opacity:.9,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}));q.receiveShadow=true;G.add(q);watch(q,300)}
 pt.along(PIT.in0+4,PIT.in1,-1,HW+1.1,.01,HW+1.25,.01,line);for(let k=0;k<7;k++){const s=-146+k*3.6,y=lane(s)-3.5;if(y<8.9)continue;const p=at(s,-8.3,.012),q=at(s+.8,-8.3,.012),r=at(s+2.6,-y,.012),e=at(s+1.8,-y,.012);pt.quad(q,p,e,r,line)}
 // barriers round the area
 const outer=i=>Math.max(P.bl[i],lane(sd(i))+5.1);row('rail',-240,-176,-1,outer);row('rail',116,208,-1,outer);
 for(const[p,q]of[[176,176.3],[-112.3,-112]]){const e=p<0?17.8:18.4;f.box(F,p,q,-.3,1,e,PIT.deep+.6,wh)}f.box(F,-112,176,-.3,1,PIT.deep+.3,PIT.deep+.6,wh);for(let d=-176;d<112;d+=P.ds)row2('mesh','yard',at(d,-PIT.deep-.4,0),at(d+P.ds,-PIT.deep-.4,0),-1);
 // pit wall with boards, and a command stand for every car
 const W0=PIT.wall0,W1=PIT.wall1,pw=PIT.wall;for(let d=W0;d<W1-.1;d+=P.ds){const e=Math.min(W1,d+P.ds);f.strip(d,e,-1,pw,-.1,pw,1.05,wh,undefined,.7);f.strip(d,e,-1,pw,1.05,pw+.36,1.05,gr);f.strip(d,e,-1,pw+.36,1.05,pw+.36,-.1,wh)}
 f.box(F,-W0,-W0+.25,-.1,1.05,pw,pw+.36,red);f.box(F,-W1-.25,-W1,-.1,1.05,pw,pw+.36,red);let k=3;for(let d=W0+2;d<W1-6;d+=6.2)A.strip(d,d+6,-1,pw-.02,.12,pw-.02,.95,[1,1,1],ad((k++*3)%16));
 for(let i=0;i<8;i++){const c=-boxAt(i)+1.5,t=C(tint(i));f.box(F,c-2.3,c+2.3,2.55,2.72,pw+.1,pw+2.3,t,{skip:''});for(const e of[c-2.2,c+2.1])m.box(F,e,e+.09,0,2.55,pw+1.5,pw+1.59,wh,{skip:'ut'});f.box(F,c-2,c+2,1.05,1.15,pw+.4,pw+1,dk,{skip:''});f.box(F,c-2,c+2,0,.55,pw+1.25,pw+1.75,C('#3a4249'));
  for(let e=0;e<3;e++){const q=c-1.55+e*1.1;f.box(F,q-.04,q+.94,1.2,1.84,pw+.42,pw+.5,dk,{skip:''});l.quad(F(q,1.26,pw+.51),F(q+.9,1.26,pw+.51),F(q+.9,1.78,pw+.51),F(q,1.78,pw+.51),C(['#58aee8','#7fd08a','#e8b64a'][e]))}person(-c+.7,-(pw+1.5),-1.57+3.14,tint(i),-.28);person(-c-.7,-(pw+1.5),1.57,'#e9ecee',-.28)}
 // garages
 const X0=PIT.front,H=4.3,n=8,ty=[];
 for(let i=0;i<n;i++){const d=boxAt(i),a0=-d-PIT.gap/2,a1=a0+PIT.gap,t=C(tint(i)),p=.55;
  f.box(F,a0,a0+p,0,H,X0,X0+.8,wh);f.box(F,a1-p,a1,0,H,X0,X0+.8,wh);f.box(F,a0+p,a1-p,3.45,H,X0+.02,X0+.5,t,{skip:'bf'});team(tm,i,F,-d-4,-d+4,3.42,4.36,X0-.03);
  const q=(A2,B,c,lo)=>f.quad(F(...A2[0]),F(...A2[1]),F(...B[0]),F(...B[1]),c,undefined,lo),Z=X0+9.4;
  f.quad(F(a1-p,0,Z),F(a0+p,0,Z),F(a0+p,3.5,Z),F(a1-p,3.5,Z),C('#dfe3e6'),undefined,.8);f.quad(F(a1-p,.5,Z-.02),F(a0+p,.5,Z-.02),F(a0+p,1.25,Z-.02),F(a1-p,1.25,Z-.02),t);team(tm,i,F,-d-3.4,-d+3.4,1.7,2.55,Z-.03);
  f.quad(F(a0+p,0,Z),F(a0+p,0,X0),F(a0+p,3.5,X0),F(a0+p,3.5,Z),C('#c9cfd3'),undefined,.7);f.quad(F(a1-p,0,X0),F(a1-p,0,Z),F(a1-p,3.5,Z),F(a1-p,3.5,X0),C('#c9cfd3'),undefined,.7);
  pt.quad(F(a0+p,.012,X0-.4),F(a0+p,.012,Z),F(a1-p,.012,Z),F(a1-p,.012,X0-.4),C('#b4babd'));pt.quad(F(a0+p,.02,X0+.1),F(a0+p,.02,X0+.5),F(a1-p,.02,X0+.5),F(a1-p,.02,X0+.1),t);f.quad(F(a0+p,3.5,X0),F(a1-p,3.5,X0),F(a1-p,3.5,Z),F(a0+p,3.5,Z),mul(under,.6));
  for(const e of[-3.4,0,3.4])l.quad(F(-d+e-1.2,3.46,X0+1.6),F(-d+e+1.2,3.46,X0+1.6),F(-d+e+1.2,3.46,X0+2),F(-d+e-1.2,3.46,X0+2),C('#f4f9ff'));l.quad(F(-d-5.2,3.46,X0+6),F(-d+5.2,3.46,X0+6),F(-d+5.2,3.46,X0+6.3),F(-d-5.2,3.46,X0+6.3),C('#f4f9ff'));
  f.box(F,a0+.8,a0+2.6,0,1.05,Z-.9,Z-.2,red);f.box(F,a1-2.5,a1-.8,0,.95,Z-1,Z-.2,C('#30363c'));l.quad(F(a1-.9,1.05,Z-.3),F(a1-2.2,1.05,Z-.3),F(a1-2.2,1.6,Z-.3),F(a1-.9,1.6,Z-.3),C('#58aee8'));f.box(F,a0+.75,a0+1.15,0,.95,X0+.9,X0+1.9,red);
  for(const[e,z,h]of[[1.15,3.1,3],[1.15,4,3],[1.15,4.9,2],[PIT.gap-1.15,2.6,4],[PIT.gap-1.15,3.5,3]])for(let y=0;y<h;y++)ty.push({p:F(a0+e,.17+y*.34,X0+z),r:0});
  // its box on the ground
  const y0=PIT.box-1.5,y1=PIT.box+1.5,o=-d;const r=(s0,s1,u0,u1,c)=>pt.quad(F(s0,.013,u0),F(s0,.013,u1),F(s1,.013,u1),F(s1,.013,u0),c);r(o-3.1,o-2.9,y0,y1,ye);r(o+2.9,o+3.1,y0,y1,ye);r(o-3.1,o+3.1,y1-.16,y1,ye);r(o-3.1,o-1.6,y0,y0+.16,ye);r(o+1.6,o+3.1,y0,y0+.16,ye);r(o-2.75,o-2.5,y0+.4,y1-.4,line);r(o-5.6,o-4.2,y1-.9,y1-.3,t);
  for(const[e,z,u]of[[4.9,-.7,.2],[-4.6,-.6,-.4],[5.6,1.6,.9]])person(d+e,-(X0+z),1.57+u,tint(i))}
 {const R=new THREE.TorusGeometry(.235,.115,7,14).rotateX(Math.PI/2);many(geo([R,'#1b1d20',0,0,0],[Tube(.15,.15,.16,10),'#9aa1a6',0,0,0]),mat.flat,ty,{far:260,cell:400})}
 // upper floor with a balcony, lounge windows and a roof
 const a0=-(boxAt(7)+PIT.gap/2),a1=-(boxAt(0)-PIT.gap/2),B=X0+12.4;f.box(F,a0,a1,0,8.4,B-.3,B,C('#c4cace'),{skip:'ulfb'});f.box(F,a1-.3,a1,0,8.4,X0+.8,B,wh,{skip:'ul'});f.box(F,a0,a0+.3,0,8.4,X0+.8,B,wh,{skip:'ul'});
 f.box(F,a0-.4,a1+.4,H,H+.42,X0-1.5,B,wh,{skip:'',u:mul(under,1.3),l:C('#f4f6f7')});for(let s=a0;s<a1;s+=2)m.box(F,s,s+.06,H+.4,H+1.45,X0-1.42,X0-1.36,wh,{skip:'ub'});for(const y of[H+.8,H+1.12,H+1.42])m.box(F,a0,a1,y,y+.05,X0-1.43,X0-1.36,wh,{skip:'fb'});
 for(let s=a0;s<a1-.1;s+=3.4){const e=s+3.4,on=hash(s*10|0,5)>.45;(T.night||on?l:g).quad(F(e-.07,H+.5,X0+1.6),F(s+.07,H+.5,X0+1.6),F(s+.07,H+3.5,X0+1.6),F(e-.07,H+3.5,X0+1.6),C(T.night?'#ffe2ad':on?'#a9b9b4':'#4f7f9c'));f.box(F,s-.07,s+.07,H+.4,H+3.6,X0+1.5,X0+1.7,wh,{skip:'ut'});
  if(hash(s*7|0,9)>.35)w.quad(F(e-.3,H+.42,X0-.4),F(s+.3,H+.42,X0-.4),F(s+.3,H+1.45,X0-.4),F(e-.3,H+1.45,X0-.4),[.95,.95,.95],[(hash(s|0,1)*40|0)/50,.504,(hash(s|0,1)*40|0)/50+.1,.996])}
 f.box(F,a0-.4,a1+.4,H+3.6,H+4.15,X0-1.3,B+.3,wh,{skip:'',u:mul(under,1.5),l:red});for(let k=0;k<5;k++){const s=a0+6+k*22;f.box(F,s,s+12,H+6.6,H+6.75,X0+1,X0+8,C('#f4f6f6'),{skip:''});for(const[p,q]of[[s+.3,X0+1.3],[s+11.6,X0+1.3],[s+.3,X0+7.6],[s+11.6,X0+7.6]])m.box(F,p,p+.1,H+4.1,H+6.6,q,q+.1,wh,{skip:'ut'});w.quad(F(s+11.5,H+4.2,X0+1.2),F(s+.5,H+4.2,X0+1.2),F(s+.5,H+5.2,X0+1.2),F(s+11.5,H+5.2,X0+1.2),[1,1,1],[k*.13,.004,k*.13+.38,.496])}
 {const s=-PIT.first-PIT.gap*3.5,q=banner(17,2.3,'進站區　PIT','#14181c',{ink:'#ffd21f'});const r=dir(-s);q.position.set(...F(s,H+5.5,X0-.9));q.rotation.y=Math.atan2(-r.z,r.x);G.add(q);f.box(F,s-8.6,s+8.6,H+4.3,H+6.7,X0-.86,X0-.6,dk,{skip:'l'})}
 {const d=-a1-.03,r=dir(d),q=banner(9.6,2.2,'極速狂飆','#c4121c'),o=banner(9.6,1.5,'進站區　維修車庫','#14181c',{ink:'#ffd21f'});for(const[m,h]of[[q,5.9],[o,3.5]]){m.position.set(...F(a1+.05,h,(X0+B)/2));m.rotation.y=Math.atan2(-r.x,-r.z);G.add(m)}}
 for(let i=0;i<8;i++){const s=-boxAt(i)-4.4;f.box(F,s-.06,s+.06,4.02,4.16,PIT.box-.1,X0-1.3,dk,{skip:''});f.box(F,s-.05,s+.05,3.5,4.1,PIT.box-.06,PIT.box+.06,dk);f.box(F,s-.1,s+.06,2.84,3.52,PIT.box-.24,PIT.box+.24,dk,{skip:''})}
 lamp=new THREE.InstancedMesh(new THREE.CircleGeometry(.17,18),new THREE.MeshBasicMaterial({toneMapped:false}),16);{const o=new THREE.Object3D();for(let i=0;i<16;i++){const d=boxAt(i>>1)+4.4,r=dir(d);o.position.set(...at(d-.13,-PIT.box,i%2?3:3.34));o.rotation.y=Math.atan2(-r.x,-r.z);o.updateMatrix();lamp.setMatrixAt(i,o.matrix);lamp.setColorAt(i,podC.set('#1b1f22'))}lamp.computeBoundingSphere();G.add(lamp);watch(lamp,320)}
 // race control
 const t=-86,T1=-72,Y=X0-.4,YB=X0+11.6,top=23;f.box(F,t,T1,0,top,Y,YB,wh,{l:C('#dfe3e6')});for(let y=0;y<4;y++){const h=H+.6+y*4.5;(T.night?l:g).box(F,t-.06,T1+.06,h,h+2.9,Y-.1,YB+.1,C(T.night?'#ffe2ad':'#3d6c88'),{skip:'utb'});for(let q=1;q<5;q++)f.box(F,t+q*2.8-.07,t+q*2.8+.07,h,h+2.9,Y-.2,Y-.08,wh,{skip:'ut'})}
 f.box(F,t-1.6,T1+1.6,top,top+.7,Y-1.9,YB+1.5,wh,{skip:'',l:red,b:red,f:red});g.box(F,t+1,T1-1,top+.7,top+3.4,Y+.6,YB-1.6,C('#3d6c88'),{skip:'u'});f.box(F,t+.4,T1-.4,top+3.4,top+3.8,Y-.4,YB-.6,wh,{skip:''});m.box(F,-79.1,-78.9,top+3.8,top+14,Y+5,Y+5.2,wh);
 // live board: on the tower for the grid and the pit lane, and on two legs beside the track
 screen();{const q=new THREE.Mesh(new THREE.PlaneGeometry(10.4,11.7),scr.m),r=dir(71);q.position.set(...F(T1+.2,15.3,(Y+YB)/2));q.rotation.y=Math.atan2(-r.x,-r.z);G.add(q);f.box(F,T1,T1+.16,9.2,21.4,Y+.3,YB-.3,dk,{skip:''});
  const s=196,x=P.br[samp(s)]+7.5,K=spot(s,x),p=new THREE.Mesh(q.geometry,scr.m);hang(p,K(-.3,8.2,0),s,-1);f.box(K,-.26,.1,2.2,14.2,-5.4,5.4,dk,{skip:''});for(const z of[-4,4])f.box(K,.1,.6,-2,13,z-.25,z+.25,C('#59636b'));blocks.push({side:1,a:s-60,b:s+6,x:x+8})}
 // signs, tents behind the garages, lines of the truck park
 sign('pit',PIT.in0-26,-(P.bl[samp(PIT.in0-26)]+1.6),2.2,1.6);sign('limit',PIT.in1-1,-17.9,1.5,1.6);sign('end',PIT.out0+2,-17.9,1.5,1.6);
 const tg=geo([new THREE.ConeGeometry(4.4,2.3,4,1),'#f6f7f7',0,3.9,0,0,Math.PI/4],[Box(6.1,.3,6.1),'#dfe3e6',0,2.7,0],[Box(.12,2.7,.12),'#aab1b6',2.9,1.35,2.9],[Box(.12,2.7,.12),'#aab1b6',-2.9,1.35,2.9],[Box(.12,2.7,.12),'#aab1b6',2.9,1.35,-2.9],[Box(.12,2.7,.12),'#aab1b6',-2.9,1.35,-2.9]),tl=[];for(let k=0;k<12;k++){const d=-34+k*11.5;tl.push({p:at(d,-PIT.deep+5,0),r:Math.atan2(-dir(d).z,dir(d).x)})}many(tg,mat.flat,tl,{cell:500});
 for(let i=0;i<=8;i++){const b=bay(i-.5),o=[b.d-b.nd*3,b.x-b.nx*3],e=[b.d+b.nd*13,b.x+b.nx*13],q=(d,x)=>at(d,x,.012),v=.09;pt.quad(q(o[0]-v,o[1]),q(o[0]+v,o[1]),q(e[0]+v,e[1]),q(e[0]-v,e[1]),line)}
 for(const[d,x]of[[W0-1.3,9.9],[W0-2.3,9.4],[W0-2.3,10.4],[W1+1,9.9]]){const q=new THREE.Mesh(geo([Tube(.42,.42,1.1,14),'#f2c21a',0,.55,0],[Tube(.43,.43,.22,14),'#14181c',0,.6,0]),mat.flat);q.position.set(...at(d,-x));q.castShadow=true;G.add(q)}
 blocks.push({side:-1,a:-250,b:215,x:PIT.deep+4});
}
let lamp; // two lamps over every box: state 0 dark, 1 red = wait, 2 green = go
const signal=(i,s)=>{if(!lamp||lamp.userData[i]===s)return;lamp.userData[i]=s;lamp.setColorAt(i*2,podC.set(s===1?'#ff2a1f':'#2a1210'));lamp.setColorAt(i*2+1,podC.set(s===2?'#2bff6a':'#10241a'));lamp.instanceColor.needsUpdate=true};
const row=(kind,d0,d1,side,x,col)=>line(kind,d0,d1,side,x,col);
/* the live ranking is drawn on a canvas and shown on every screen of the venue */
let scr;
function screen(){const t=tex(512,576,g=>{g.fillStyle='#0c1014';g.fillRect(0,0,512,576)},{rep:0});scr={t,m:new THREE.MeshBasicMaterial({map:t,toneMapped:false}),last:''}}
/* rows = [{name, col, gap, me, pit}], first one leads */
function tell(title,rows){const key=title+rows.map(r=>r.name+r.gap+(r.pit?1:0)).join();if(!scr||key===scr.last)return;scr.last=key;const g=scr.t.image.getContext('2d');g.fillStyle='#0c1014';g.fillRect(0,0,512,576);g.fillStyle='#c4121c';g.fillRect(0,0,512,78);g.textBaseline='middle';g.fillStyle='#fff';g.textAlign='left';g.font='900 46px '+FONT;g.fillText(title,20,42);
 rows.forEach((r,i)=>{const y=86+i*61;g.fillStyle=r.me?'#ffd21f':i%2?'#171d23':'#20272e';g.fillRect(8,y,496,55);g.fillStyle=r.me?'#14181c':'#fff';g.font='italic 800 44px "Barlow Condensed",'+FONT;g.textAlign='center';g.fillText(i+1,36,y+30);g.fillStyle=r.col;g.fillRect(66,y+10,12,35);g.fillStyle=r.me?'#14181c':'#fff';g.textAlign='left';g.font='900 36px '+FONT;g.fillText(r.name,92,y+29);g.textAlign='right';g.font='italic 800 38px "Barlow Condensed",'+FONT;g.fillText(r.pit?'進站':r.gap,494,y+30)});scr.t.needsUpdate=true}

/* ---------- truck park: one truck in every bay, one car in every truck ----------
   It lies behind the pit lane. A truck stands with its tail towards the track, turned 35 degrees off the driving direction.
   way(i, slot) is the line its car follows: out of the container, down the ramp, across the pit lane, to its place on the grid.
   s = metres driven (0 = parked inside). at(s) -> {d, x (metres), h, yaw (+ = nose to the right), pitch} */
const BAY={turn:.61,foot:18.4,gap:8.2,first:-94,ramp:4.9,inside:3.6,floor:1.07};
function bay(i){ // hinge of the tail door and the direction in which the truck's nose points, in track coordinates
 const c=Math.cos(BAY.turn),n=Math.sin(BAY.turn);return{d:BAY.first-BAY.gap*i-BAY.ramp*c,x:-BAY.foot-BAY.ramp*n,nd:-c,nx:-n}}
function way(i,slot){ // worked out as if the trucks stood on the right, then mirrored
 const b=bay(i),bx=-b.x,bn=-b.nx,sx=-slot.x,A=BAY.inside+BAY.ramp+2.2,t=Math.tan(BAY.turn),p0=[b.d+b.nd*BAY.inside,bx+bn*BAY.inside],p1=[p0[0]-b.nd*A,p0[1]-bn*A],side=p1[1]-sx,len=Math.min(side/t*1.95,slot.d-p1[0]-1),pts=[[...p1]],h=len*.46;
 for(let k=1;k<=40;k++){const u=k/40,v=1-u,q=(a,b2,c,e)=>v*v*v*a+3*v*v*u*b2+3*v*u*u*c+u*u*u*e;pts.push([q(p1[0],p1[0]+h*.8,p1[0]+len-h,p1[0]+len),q(p1[1],p1[1]-h*.8*t,sx,sx)])}
 const S=[A];for(let k=1;k<pts.length;k++)S.push(S[k-1]+Math.hypot(pts[k][0]-pts[k-1][0],pts[k][1]-pts[k-1][1]));const bend=S.at(-1),total=bend+slot.d-pts.at(-1)[0];
 const lift=s=>BAY.floor*(1-clamp((s-BAY.inside)/BAY.ramp,0,1)); // floor, then ramp
 return{len:total,at(s){let d,x,yaw;
  if(s<=A){d=p0[0]-b.nd*s;x=p0[1]-bn*s;yaw=-BAY.turn}else if(s>=bend){d=slot.d-(total-s);x=sx;yaw=0}
  else{let k=1;while(S[k]<s)k++;const u=(s-S[k-1])/(S[k]-S[k-1]),a=pts[k-1],c=pts[k];d=lerp(a[0],c[0],u);x=lerp(a[1],c[1],u);yaw=Math.atan2(c[1]-a[1],c[0]-a[0])}
  const f=lift(s+1.3),r=lift(s-1.3),near=Math.max(0,1-Math.abs(s-BAY.inside)/1.6)*.07+Math.max(0,1-Math.abs(s+1-BAY.inside-BAY.ramp)/2.2)*.1;
  return{d,x:-x,h:(f+r)/2+near,yaw:-yaw,pitch:Math.atan2(f-r,2.6)}}}}

/* ---------- harbour at dusk: quay with cranes and ships in the west, containers, halls, palms, the lights of the city in the east ---------- */
function nightMats(){
 const W=['#ffdf9e','#ffc978','#fff0cf','#bfe3ff'],win=f=>new THREE.MeshBasicMaterial({vertexColors:true,map:tex(512,512,f)});
 mat.fa=win(g=>{g.fillStyle='#16233a';g.fillRect(0,0,512,512);for(let y=0;y<4;y++)for(let x=0;x<8;x++){const l=g.createLinearGradient(0,y*128,0,y*128+128),on=Math.random()<.34;l.addColorStop(0,on?W[Math.random()*4|0]:'#22385a');l.addColorStop(1,on?'#b98f55':'#182943');g.fillStyle=l;g.globalAlpha=on?.55+Math.random()*.45:1;g.fillRect(x*64+3,y*128+12,58,104);g.globalAlpha=1}g.fillStyle='#0c1524';for(let y=0;y<4;y++)g.fillRect(0,y*128+118,512,10)});
 mat.fb=win(g=>{g.fillStyle='#2b303c';g.fillRect(0,0,512,512);speck(g,512,512,.25);for(let y=0;y<4;y++)for(let x=0;x<5;x++){const X=x*102+14,Y=y*128+22,on=Math.random()<.42;g.fillStyle='#1b1e27';g.fillRect(X-4,Y-4,82,76);g.fillStyle=on?W[Math.random()*3|0]:'#121824';g.fillRect(X,Y,74,68);g.fillStyle='#232732';g.fillRect(X+35,Y,4,68)}});
 lampMats();
 mat.can=new THREE.MeshLambertMaterial({map:tex(256,64,g=>{g.fillStyle='#e6e6e6';g.fillRect(0,0,256,64);for(let i=0;i<32;i++){g.fillStyle='rgba(0,0,0,.28)';g.fillRect(i*8,4,3,56);g.fillStyle='rgba(255,255,255,.5)';g.fillRect(i*8+4,4,1.5,56)}g.fillStyle='rgba(0,0,0,.35)';g.fillRect(0,0,256,4);g.fillRect(0,60,256,4);g.fillRect(0,0,4,64);g.fillRect(252,0,4,64)})})}
function lampMats(){ // pools of light on the ground, and the glow round a lamp
 const gl=tex(128,128,g=>{const r=g.createRadialGradient(64,64,0,64,64,64);for(const[s,v]of[[0,1],[.07,.9],[.16,.5],[.3,.24],[.5,.09],[.75,.02],[1,0]])r.addColorStop(s,`rgba(255,255,255,${v})`);g.fillStyle=r;g.fillRect(0,0,128,128)},{rep:0});
 mat.pool=new THREE.MeshBasicMaterial({vertexColors:true,map:tex(128,128,g=>{const r=g.createRadialGradient(64,64,0,64,64,64);for(const[s,v]of[[0,1],[.2,.8],[.45,.42],[.7,.13],[1,0]])r.addColorStop(s,`rgba(255,255,255,${v})`);g.fillStyle=r;g.fillRect(0,0,128,128)},{rep:0}),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,fog:false});
 mat.glow=new THREE.PointsMaterial({map:gl,size:5,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexColors:true,toneMapped:false,fog:false})}
/* lamps mirrored in a wet road: under every lamp a strip that always points at the eye, brightest where the mirror picture of the lamp would be, and broken up by the puddles. feet = points of the road right below the lamps, high = how high these hang */
function streaks(feet,colour,high){
 const g=new THREE.InstancedBufferGeometry(),n=8,p=[],uv=[],ix=[];for(let i=0;i<=n;i++)for(const x of[0,1]){p.push(0,0,0);uv.push(x,i/n);if(i<n&&!x){const k=i*2;ix.push(k,k+2,k+1,k+1,k+2,k+3)}}
 g.setAttribute('position',F3(p,3));g.setAttribute('uv',F3(uv,2));g.setIndex(ix);g.setAttribute('foot',new THREE.InstancedBufferAttribute(new Float32Array(feet.flat()),3));g.instanceCount=feet.length;
 const o=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:2,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,uniforms:{wet:soak.wet,pud:soak.pud,c:{value:C(colour)},H:{value:high}},
  vertexShader:`attribute vec3 foot;varying vec2 a,w;varying float q,k;uniform float H;void main(){vec2 d=foot.xz-cameraPosition.xz;float D=max(length(d),.1),hc=clamp(cameraPosition.y-foot.y,1.4,3.4),f=hc/H/mix(1.9,.3,pow(uv.y,.7)),s=D*min(f,.95),b=s*(.8/D+.02)*2.2;d/=D;a=uv;q=hc/(H*f);k=smoothstep(4.,14.,D)*smoothstep(150.,70.,D);
   vec3 p=vec3(cameraPosition.x+d.x*s-d.y*(uv.x-.5)*b,mix(cameraPosition.y-hc,foot.y,s/D)+.13,cameraPosition.z+d.y*s+d.x*(uv.x-.5)*b);w=p.xz;gl_Position=projectionMatrix*viewMatrix*vec4(k>0.?p:vec3(0.,-999.,0.),1.);}`,
  fragmentShader:`varying vec2 a,w;varying float q,k;uniform float wet;uniform vec3 c;uniform sampler2D pud;void main(){float x=(a.x-.5)*2.,n=texture2D(pud,w*.017).r*.62+texture2D(pud,w.yx*.067+.3).r*.38,water=smoothstep(1.02-wet*.66,1.14-wet*.46,n),e=q>1.?(q-1.)/.34:(1.-q)/.42,v=exp(-e*e)*exp(-x*x*mix(3.2,9.,water))*(.3+.9*water);gl_FragColor=vec4(c*v*k*smoothstep(.1,.7,wet),1.);}`}));
 o.frustumCulled=false;o.renderOrder=2;o.visible=false;G.add(o);ticks.push(()=>{o.visible=soak.wet.value>.1})}
/* block of flats or offices with lit windows */
function tower(F,l,w,h,style,o={}){const b=bag(style),t=o.tint||[1,1,1],uo=rnd()*8|0,vo=rnd()*4|0,q=(A,B,len)=>b.quad(F(A[0],0,A[1]),F(B[0],0,B[1]),F(B[0],h,B[1]),F(A[0],h,A[1]),t,[uo/8,vo/4,uo/8+Math.max(1,Math.round(len/4))/4,vo/4+Math.round(h/4)/4],1.3);
 q([-l/2,w/2],[l/2,w/2],l);q([l/2,-w/2],[-l/2,-w/2],l);q([l/2,w/2],[l/2,-w/2],w);q([-l/2,-w/2],[-l/2,w/2],w);bag('roof').quad(F(-l/2,h,-w/2),F(-l/2,h,w/2),F(l/2,h,w/2),F(l/2,h,-w/2),C('#2a303a'));if(h>70)bag('far').box(F,-.5,.5,h+7,h+8,-.5,.5,C('#ff3b30'),{skip:''})}
function harbour(){
 nightMats();const f=bag('flat'),lit=bag('lit'),pools=bag('pool'),pts=[],pc=[],glow=(p,c,k=1)=>{pts.push(...p);pc.push(...mul(C(c),k))},box=free(0,0,0,0);
 // quay, sea
 water(BAYX-3000,-300,6000,7000,-2.7,'#16324c',{wave:.5,rough:.12,env:1.5});f.box(box,BAYX-6,BAYX+62,-6,-.24,-2300,2000,C('#5a626c'),{ao:.5,l:C('#3c444e')});f.box(box,BAYX-6,BAYX-5,-.24,.1,-2300,2000,C('#d8a21a'));
 for(let z=-1700;z<1300;z+=24)f.box(box,BAYX-4.4,BAYX-3.4,-.24,.7,z,z+.9,C('#1c2126'));
 // cranes
 const r='#d8502f',cg=geo(...[[-14,-9],[-14,9],[14,-9],[14,9]].map(([x,z])=>[Box(1.9,46,1.9),r,x,23,z]),...[-9,9].flatMap(z=>[[Box(30,1.8,1.6),r,0,31,z],[Box(30,2.2,1.8),r,0,45,z]]),...[-14,14].flatMap(x=>[[Box(1.6,1.6,19),r,x,4,0],[Box(1.6,1.6,19),r,x,31,0]]),[Box(112,2.6,2.2),r,-24,46.6,-3],[Box(112,2.6,2.2),r,-24,46.6,3],[Box(2,27,1.6),r,-9,58,-3,0,0,-.18],[Box(2,27,1.6),r,-9,58,3,0,0,-.18],[Box(2,3,9),r,-6.4,71,0],[Box(.5,68,.5),r,-38,59.5,-3,0,0,1.2],[Box(.5,68,.5),r,-38,59.5,3,0,0,1.2],[Box(.5,46,.5),r,13,60,-3,0,0,-1.02],[Box(.5,46,.5),r,13,60,3,0,0,-1.02],[Box(13,6,8),'#e6e2d8',17,51,0],[Box(4,3.4,4),'#e6e2d8',-34,43,0],[Box(7,1,4),'#2a3036',-46,44.4,0],[Box(.3,26,.3),'#1c2126',-46,31,0],[Box(3,.8,12.4),'#d8a21a',-46,18,0]),cl=[];
 const LH=at(1434,-66);for(let z=-1560;z<1000;z+=150){if(Math.abs(z-LH[2])<62)continue;cl.push({p:[BAYX+20,-.3,z+rr(-22,22)],s:1,c:hash(z,4)>.3?[1,1,1]:[.5,.95,1.6]});const q=cl.at(-1).p;glow([q[0]-6,72.6,q[2]],'#ff4030',1);glow([q[0]-79,48.6,q[2]],'#ff4030',.8);for(const a of[-60,-30,0])glow([q[0]+a,44.6,q[2]],'#ffe2b0',.8);pools.quad([q[0]-30,-.2,q[2]+26],[q[0]+34,-.2,q[2]+26],[q[0]+34,-.2,q[2]-26],[q[0]-30,-.2,q[2]-26],mul(C('#ffcf8a'),.34))}
 many(cg,mat.flat,cl,{cell:400,cast:false});
 // containers, on the quay and on the ships
 const cc=['#b8402e','#2c5f9e','#3b7a57','#d08a2c','#8a8f94','#7a3b6a','#d9d4c6','#1f7f8f'].map(C),can=[],stack=(X,Z,y,a,b,hi,turn)=>{for(let i=0;i<a;i++)for(let j=0;j<b;j++){const h=Math.max(1,Math.round(hi*(.35+.9*hash(i*7+X|0,j*5+Z|0))));for(let k=0;k<h;k++){const u=(i-(a-1)/2)*12.7,v=(j-(b-1)/2)*2.62;can.push({p:turn?[X+v,y+1.3+k*2.6,Z+u]:[X+u,y+1.3+k*2.6,Z+v],r:turn?Math.PI/2:0,c:mul(cc[hash(i+k*3+Z|0,j+X|0)*8|0],rr(.8,1.1))})}}};
 for(let x=-640;x<-90;x+=88)for(let z=-560;z<800;z+=92){const n=close(x,z);if(n.D<66||hash(x|0,z|0)<.22)continue;stack(x,z,-.4,5,5+hash(z|0,x|0)*2|0,4.4);blocks.push({X:x,Z:z,r:38});if(hash(x|0,z+9|0)<.5){f.box(free(x+44,z,0),-.3,.3,-.5,19,-.3,.3,C('#4c5662'));lit.box(free(x+44,z,0),-1.6,1.6,19,19.7,-1.6,1.6,C('#fff0cc'),{skip:''});glow([x+44,19.2,z],'#ffe2b0',1.5);pools.quad([x+10,-.3,z+34],[x+78,-.3,z+34],[x+78,-.3,z-34],[x+10,-.3,z-34],mul(C('#ffd79a'),.4))}}
 for(const[z,len,col,a]of[[-1120,250,'#23406b',.9],[-330,290,'#7a2b25',1],[520,230,'#1f5a4c',.8]]){const X=BAYX-29,F=free(X,z,-2.7,Math.PI/2),pr=[[-.5,.72],[-.47,.96],[.34,1],[.44,.72],[.5,.04]].map(([s,w])=>[s*len,w*18]),hc=C(col),top=14;
  for(let i=0;i<4;i++){const[s,w]=pr[i],[t,v]=pr[i+1],up=i>1?3:0,u0=i>2?3:0;f.quad(F(s,-1,w*.9),F(t,-1,v*.8),F(t,top+up,v),F(s,top+u0,w),hc,undefined,.6);f.quad(F(t,-1,-v*.8),F(s,-1,-w*.9),F(s,top+u0,-w),F(t,top+up,-v),hc,undefined,.6);f.quad(F(s,top,-w),F(s,top,w),F(t,top,v),F(t,top,-v),C('#5b4a40'))}f.quad(F(pr[0][0],-1,-pr[0][1]),F(pr[0][0],-1,pr[0][1]),F(pr[0][0],top,pr[0][1]),F(pr[0][0],top,-pr[0][1]),hc);
  f.box(F,-.38*len,-.38*len+13,top,top+30,-16,16,C('#d6d6d0'),{skip:'u'});f.box(F,-.38*len-1,-.38*len+15,top+30,top+33.4,-20,20,C('#e4e4de'),{skip:''});f.box(F,-.38*len-9,-.38*len-3,top,top+32,-4,4,hc);for(let k=0;k<8;k++)for(let w=-14;w<14;w+=3.4)if(hash(w|0,k+z)>.35){const y=top+2.6+k*3.4;lit.quad(F(-.38*len+13.05,y,w+1.6),F(-.38*len+13.05,y,w),F(-.38*len+13.05,y+1.3,w),F(-.38*len+13.05,y+1.3,w+1.6),C('#ffe2ad'));lit.quad(F(-.38*len-.05,y,w),F(-.38*len-.05,y,w+1.6),F(-.38*len-.05,y+1.3,w+1.6),F(-.38*len-.05,y+1.3,w),C('#ffe2ad'))}
  const n=Math.floor(len*.66/13.4);for(let i=0;i<n;i++)stack(X,z-.22*len+i*13.6,top-2.6,1,12,6*a,1);for(let i=0;i<9;i++)glow([X+18.4,top,z+(i/8-.5)*len*.8],'#ffe7c0',.7)}
 many(Box(12.2,2.55,2.44),mat.can,can,{cell:260,far:1500,cast:false});
 // halls, lighthouse, wheel, arch, bridge over the bay
 for(const[x,z,w,l,h,a,c]of[[215,-330,42,110,13,1.57,'#8a94a0'],[330,-90,46,96,12,1.57,'#7d6a5c'],[210,190,40,120,12,1.57,'#6d8290'],[345,400,44,90,13,1.57,'#8a94a0'],[190,560,38,84,11,1.57,'#7d6a5c'],[-330,-1040,60,150,15,.3,'#8a94a0'],[-180,-900,40,90,12,.2,'#6d8290'],[-470,-880,40,80,11,-.2,'#7d6a5c']])shed(x,z,w,l,h,a,c);
 {const[X,,Z]=at(1434,-66),p=[];for(let i=0;i<6;i++)p.push([Tube(lerp(4,2.7,(i+1)/6),lerp(4,2.7,i/6),5,20),i%2?'#e0333c':'#f6f6f2',0,2.5+i*5,0]);p.push([Tube(4,4,.5,20),'#3a4148',0,30.3,0],[new THREE.ConeGeometry(2.8,2.6,16),'#c8323a',0,35.4,0]);const m=new THREE.Mesh(geo(...p),mat.flat);m.position.set(X,-.4,Z);G.add(m);lit.box(free(X,Z,0),-1.5,1.5,30.4,33.8,-1.5,1.5,C('#fff3c8'),{skip:''});glow([X,32,Z],'#fff0c0',3);blocks.push({X,Z,r:9});
  const bt=tex(128,64,g=>{const l=g.createLinearGradient(0,0,128,0);l.addColorStop(0,'rgba(255,240,200,.2)');l.addColorStop(1,'rgba(255,240,200,0)');g.fillStyle=l;g.fillRect(0,0,128,64)},{rep:0}),bm=new THREE.MeshBasicMaterial({map:bt,transparent:true,depthWrite:false,side:2,blending:THREE.AdditiveBlending,fog:false}),O=new THREE.Group();for(const s of[0,Math.PI])for(const q of[0,Math.PI/2]){const b=new THREE.Mesh(new THREE.BufferGeometry(),bm);b.geometry.setAttribute('position',F3([0,-.6,0,0,.6,0,260,15,0,260,-15,0],3));b.geometry.setAttribute('uv',F3([0,0,0,1,1,1,1,0],2));b.geometry.setIndex([0,1,2,0,2,3]);b.rotation.set(q,0,0);const H=new THREE.Group();H.rotation.y=s;H.add(b);O.add(H);b.frustumCulled=false}O.position.set(X,32,Z);G.add(O);ticks.push(t=>{O.rotation.y=t*.7})}
 wheelRide(150,-770,36,2.6);glow([150,42,-770],'#7fc4ff',5);arch(3100,'極速狂飆');
 {const a=[BAYX-60,-1750],b=[-2700,-2500],L=Math.hypot(b[0]-a[0],b[1]-a[1]),K=free(a[0],a[1],0,Math.atan2(b[1]-a[1],b[0]-a[0])),c=C('#6f7f9c'),lc=C('#6fb4ff');bag('roof').box(K,-200,L,34,37,-9,9,c,{skip:''});for(const s of[L*.3,L*.66]){for(const z of[-10,10])bar(bag('roof'),K(s,-4,z*1.4),K(s,150,z*.5),7,c);for(let k=1;k<10;k++)for(const e of[-1,1]){bar(bag('far'),K(s,148-k*5,0),K(s+e*k*30,37,0),.9,mul(lc,.45))}glow(K(s,152,0),'#ff4030',6)}for(let s=-180;s<L;s+=46)glow(K(s,40,0),'#ffd79a',2.2)}
 // city
 const pal=[[1,1,1],[.8,.9,1.15],[1.1,.95,.85],[.9,1,1.05]];for(let i=0;i<230;i++){const far=i%3,x=far?rr(760,1900):rr(500,760),z=rr(-2100,1700),n=close(x,z);if(n.D<90)continue;const w=rr(18,38),h=Math.round(rr(22,far?150:60)/4)*4;tower(free(x,z,height(x,z,n)-2,rnd()),w,w*rr(.7,1),h,['fa','fb'][i%2],{tint:mul(pal[i%4],far?.8:.95)})}for(let i=0;i<90;i++){const x=rr(-650,700),z=-rr(1560,2500),h=Math.round(rr(20,120)/4)*4,w=rr(18,36);tower(free(x,z,-2,rnd()),w,w*.8,h,['fa','fb'][i%2],{tint:mul(pal[i%4],.8)})}
 // lamps along the whole lap with pools of light on the road
 const c=C('#3c4652'),a=C('#ffcf8a'),feet=[];for(const s of[-1,1])for(let d=s<0?10:27;d<P.L-8;d+=34){const i=samp(d);if(s<0&&inPit(i)||s>0&&Math.abs(sd(i))<206)continue;const x=(s<0?P.bl:P.br)[i]+1.5,F=spot(d,s*x),n=-s,r=x-HW+1.5;f.box(F,-.09,.09,-.5,9.4,-.09,.09,c,{skip:'ut'});f.box(F,-.06,.06,9.3,9.45,Math.min(0,n*r),Math.max(0,n*r),c,{skip:''});lit.box(F,-.25,.25,9.14,9.3,Math.min(n*(r-1.5),n*r),Math.max(n*(r-1.5),n*r),C('#ffe3ac'),{skip:''});
  const p=(u,v)=>at(d+u,s*v,.02);const q=[p(-12,-7),p(-12,10),p(12,10),p(12,-7)];s>0?pools.quad(...q,mul(a,.5)):pools.quad(q[3],q[2],q[1],q[0],mul(a,.5));glow(F(0,9.1,n*(r-.7)),'#ffcf8a',.9);feet.push(at(d,s*(HW-.8)))}
 streaks(feet,'#ffd596',9.1);
 for(const d of[-170,-110,-50,10,70,130]){const p=(u,v)=>at(d+u,v,.02);for(let i=0;i<11;i++)pools.quad(p(i*8-44,-26),p(i*8-44,16),p(i*8-36,16),p(i*8-36,-26),mul(C('#dfe9ff'),.3),[0,i/11,1,(i+1)/11]);glow(at(d,14,10.7),'#eaf2ff',1)}
 line('glow',208,P.L-206,1,i=>P.br[i]-.05,i=>C(i%2?'#ff4a3a':'#ffe9c8'));line('glow',210,P.L-240,-1,i=>P.bl[i]-.05,i=>C(i%2?'#ff4a3a':'#ffe9c8'));lamps(-160,160,1,14.2,40);masts([[-176,1,52],[176,1,52]]);
 const pg=new THREE.BufferGeometry();pg.setAttribute('position',F3(pts,3));pg.setAttribute('color',F3(pc,3));const gp=new THREE.Points(pg,mat.glow);gp.frustumCulled=false;gp.renderOrder=3;G.add(gp);
 const pl=[];for(const s of[-1,1])for(let d=18;d<P.L-10;d+=17){const i=samp(d);if(s<0&&inPit(i)||s>0&&Math.abs(sd(i))<206)continue;const[x,,z]=at(d+rr(-2,2),s*((s<0?P.bl:P.br)[i]+rr(3.6,5))),n=plantable(x,z,2.5);if(n)pl.push({k:'palm',p:[x,height(x,z,n)-.1,z],r:rnd()*TAU,s:rr(8.5,12.5),c:[1.15,1.15,1.05]})}return pl}

/* ---------- what shines in the dark of the 24 hours: floodlights over the main straight and the slow bends, reflectors on the barriers, windows, villages, the pits. In between lies the night ---------- */
const FLOOD=[[10,330],[690,190],[1560,190],[3940,190],[5860,190],[7400,210],[9700,210],[11420,180],[12420,180],[13050,170]]; // middle of a stretch with floodlights, metres its light reaches
function nightlife(){
 lampMats();const pools=bag('pool'),pane=bag('pane'),warm='#ffdca0',cold='#e4edff',pts=[],pc=[],bts=[],bc=[],glow=(p,c,k=1)=>{pts.push(...p);pc.push(...mul(C(c),k))},big=(p,c,k=1)=>{bts.push(...p);bc.push(...mul(C(c),k))};
 /* light on the road from a to b, from x0 to x1 */
 const lay=(a,b,x0,x1,c,k)=>pools.quad(at(a,x0,.03),at(a,x1,.03),at(b,x1,.03),at(b,x0,.03),mul(C(c),k));
 for(const[d,r]of FLOOD){if(d<100)continue;const b=P.bends.reduce((q,o)=>Math.abs(o.m*P.ds-d)<Math.abs(q.m*P.ds-d)?o:q),s=-b.s;day.zones.push({d,r,p:at(d,s*9,23)}); // the masts stand outside of the bend
  for(const e of[d-84,d-28,d+28,d+84]){const i=samp(e),x=(s<0?P.bl:P.br)[i]+7;if(s<0&&inPit(i))continue;masts([[e,s,x]]);const F=spot(e,s*x);big(F(0,28.2,-s*.4),cold,1);for(const[u,v]of[[-1.6,26.9],[1.6,26.9],[0,29.4]])glow(F(u,v,-s*.5),cold,1);lay(e-46,e+46,-s*21,s*13,cold,.2)}}
 // main straight, pit lane, garages
 day.zones.push({d:10,r:330,p:at(10,-4,27)});for(const e of[-150,-88,-26,36,98,160]){lay(e-48,e+48,-HW-3,HW+6,cold,.13);lay(e-40,e+40,-PIT.front-2,-HW-1,warm,.2)}
 for(let d=-160;d<=160;d+=40)glow(at(d,14.2-2.2,10.6),cold,1);for(const e of[-174,-60,54,168])big(at(e,(e<0?52:52),28),cold,1.1);
 for(let i=0;i<8;i++){const d=boxAt(i),x=PIT.front;pools.quad(at(d-6.4,-x-9,.03),at(d-6.4,-x+1,.03),at(d+6.4,-x+1,.03),at(d+6.4,-x-9,.03),mul(C('#fff3dc'),.42));const b=(h,z)=>at(d+z,-x-9.3,h);pools.quad(b(-.6,6),b(-.6,-6),b(4.2,-6),b(4.2,6),mul(C('#fff3dc'),.5));glow(at(d,-x-1.8,3.3),'#fff3dc',.7)}
 {const X0=PIT.front,H=4.3,a0=-(boxAt(7)+PIT.gap/2),a1=-(boxAt(0)-PIT.gap/2);for(let s=a0;s<a1-.1;s+=3.4){const e=s+3.4,z=X0+1.56;pane.quad(PF(e-.07,H+.5,z),PF(s+.07,H+.5,z),PF(s+.07,H+3.5,z),PF(e-.07,H+3.5,z),mul(C('#ffe2ad'),.62+.38*hash(s*10|0,3)))}
  const t=-86,T1=-72,Y=X0-.4,YB=X0+11.6;for(let y=0;y<4;y++){const h=H+.6+y*4.5;pane.box(PF,t-.09,T1+.09,h,h+2.9,Y-.13,YB+.13,mul(C('#ffe2ad'),.8),{skip:'utb',ao:1})}}
 // reflectors: white on the straights, red where the road turns
 for(const s of[-1,1]){const B=s<0?P.bl:P.br;for(let i=0;i<P.n;i+=3){const a=sd(i);if(s<0?a>-240&&a<212:a>-208&&a<204)continue;const j=wrap(i+1),turn=Math.abs(P.k[i])>1/260;row2('cat','c'+s+Math.floor(i/80),at(i*P.ds,s*B[i]),at((i+1)*P.ds,s*B[j]),s,C(turn?'#ff4a34':'#f2f6ff'))}}
 // villages: a few street lamps each
 for(const[X,Z,r]of day.homes)for(let i=0;i<6;i++){const a=hash(X|0,i)*TAU,q=Math.sqrt(hash(i,Z|0))*r*.9,x=X+Math.cos(a)*q,z=Z+Math.sin(a)*q,n=close(x,z);if(n.D<(n.side<0?P.bl:P.br)[n.i]+4)continue;const y=height(x,z,n);bag('metal').box(free(x,z,y),-.06,.06,-.3,5.6,-.06,.06,C('#2a3036'));glow([x,y+5.8,z],warm,1.1);pools.quad([x-9,y+.25,z+9],[x+9,y+.25,z+9],[x+9,y+.25,z-9],[x-9,y+.25,z-9],mul(C(warm),.3))}
 // footbridges: a blue line of light and lamps underneath; lanterns among the people on the banks
 for(const d of[1150,8600,12330]){const j=samp(d),F=spot(d,0),a=-P.bl[j]-2,b=P.br[j]+2;for(const x of[-1.84,1.78])pane.box(F,x,x+.06,7.56,7.68,a,b,C('#8fd0ff'),{skip:'',ao:1});for(const x of[-5,0,5])glow(F(0,7.05,x),cold,.8);lay(d-16,d+16,-12,12,cold,.4)}
 for(const[a,b]of[[1230,1330],[11760,11860]])for(let i=0;i<14;i++){const d=lerp(a,b,hash(i,a)),x=P.br[samp(d)]+2.2+hash(a,i)*5;glow(at(d,x,1.9+hash(i,i)*.6),['#ffb35c','#ffdca0','#ff8a5c'][i%3],.55)}
 for(const[X,Y,Z,c,k]of day.big)big([X,Y,Z],c,k);
 const dots=(p,c,m)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',F3(p,3));g.setAttribute('color',F3(c,3));const o=new THREE.Points(g,m);o.frustumCulled=false;o.renderOrder=3;G.add(o);return o};
 mat.flare=mat.glow.clone();mat.flare.size=17;mat.blink=mat.glow.clone();mat.blink.size=9;dots(pts,pc,mat.glow);dots(bts,bc,mat.flare);dots(day.red,day.red.map((_,i)=>i%3?.08:1),mat.blink);
 day.dusk.push(k=>{day.k=k;for(const[m,a]of[[mat.pool,1],[mat.glow,1],[mat.flare,.8]]){m.color.setScalar(a*k);m.visible=k>.01}mat.pane.visible=k>.1;mat.blink.visible=k>.01});ticks.push(t=>mat.blink.color.setScalar(day.k*(t%1.6<.8?1:.06)))}

/* ---------- grounds and barriers ---------- */
const front=(d0,d1,side)=>{let x=0;for(let d=d0-8;d<=d1+8;d+=P.ds)x=Math.max(x,(side<0?P.bl:P.br)[samp(d)]);return x+2.8}; // where a stand can begin
/* level ground under stands and pits, before the land is made */
function pads(list){const n=P.n,w=f=>f.map((_,i)=>{let s=0;for(let j=-6;j<=6;j++)s=Math.max(s,f[(i+j+n)%n]);return s});P.fl=new Float32Array(n).fill(T.flat);P.fr=new Float32Array(n).fill(T.flat);
 for(let i=0;i<n;i++){const s=sd(i);if(s>-262&&s<226){P.fl[i]=Math.max(T.flat,126);P.fr[i]=Math.max(T.flat,92)}}
 for(const[d0,d1,side,rows]of list){const f=side<0?P.fl:P.fr,x=2*(front(d0,d1,side)+rows*.86+7);for(let d=d0;d<=d1;d+=P.ds)f[samp(d)]=Math.max(f[samp(d)],x)}P.fl=w(P.fl);P.fr=w(P.fr)}
function barriers(stands){
 const tc=['#3b3e43','#3b3e43','#c8202a','#3b3e43','#3b3e43','#eceeec'].map(C);
 for(const s of[-1,1]){const B=s<0?P.bl:P.br,x=i=>B[i],home=s<0?q=>q<-240||q>208:q=>q<-204||q>200;runs(i=>home(sd(i)),(a,b)=>line('rail',a*P.ds,b*P.ds,s,x));
  runs(i=>home(sd(i))&&B[i]-T.edge>3.2,(a,b)=>line('tyre',a*P.ds,b*P.ds,s,i=>B[i]-.52,i=>tc[wrap(i)%6]))}
 line('wall',-204,200,1,i=>P.br[i]);line('mesh',-204,200,1,i=>P.br[i]);adline(-196,196,1,2);
 for(const[d0,d1,side]of stands)line('mesh',d0-12,d1+12,side,i=>(side<0?P.bl:P.br)[i]);
 // boards on the barrier where the road is straight, and big ones on legs
 let k=3;for(let d=430;d<P.L-330;d+=P.L>9000?610:330){let i=samp(d),g=0;while(g++<60&&[0,10,20].some(j=>Math.abs(P.k[wrap(i+j)])>1/300||P.bl[wrap(i+j)]-T.edge>1||P.br[wrap(i+j)]-T.edge>1))i=wrap(i+3);if(g>=60)continue;const s=k%2?1:-1,e=i*P.ds;if(blocks.some(q=>!q.r&&q.side===s&&e+70>q.a&&e<q.b))continue;adline(e,e+56,s,k);if(k%3===0&&(s<0?P.cl:P.cr)[i]>40)board(e+75,s,k*3);k+=2+(k%3)}}
/* people standing on the bank behind the fence */
function crowd(d0,d1,side,n){const c=['#c8323a','#f1f1ee','#2a62b8','#f0c032','#3a4048','#e0762a','#7a8a98','#2f9457','#b9c6cf'];line('mesh',d0-8,d1+8,side,i=>(side<0?P.bl:P.br)[i]);for(let i=0;i<n;i++){const d=rr(d0,d1),x=(side<0?P.bl:P.br)[samp(d)]+1.6+Math.pow(rnd(),1.5)*5,[X,,Z]=at(d,side*x);person(d,side*x,side>0?-1.57+rr(-.5,.5):1.57+rr(-.5,.5),c[i%9],height(X,Z)+.4-at(d,0)[1]-.52)}blocks.push({side,a:d0-3,b:d1+3,x:(side<0?P.bl:P.br)[samp(d0)]+8})}
/* one row of trees beside a straight */
function avenue(k,d0,d1,gap,x,h0,h1,both=[-1,1]){const l=[];for(const s of both)for(let d=d0;d<d1;d+=gap){const e=d+rr(-1.5,1.5),[X,,Z]=at(e,s*((s<0?P.bl:P.br)[samp(e)]+x+rr(-.8,.8))),n=plantable(X,Z,x-2);if(!n)continue;const v=rr(.85,1.1);l.push({k,p:[X,height(X,Z,n)-.1,Z],r:rnd()*TAU,s:rr(h0,h1),c:[v,v,v]})}return l}

/* ---------- the six venues. stands = [from, to, side, rows, roof colour] ---------- */
const MAINS=[-148,148,1,22,'#c4121c'];
const VENUE={
 cat:{stands:[MAINS,[628,728,-1,13,'#e8b21e'],[1030,1150,-1,11],[1950,2030,1,9],[3330,3470,1,13,'#1f4f96'],[4130,4250,-1,12]],
  scene(){
   bridge(2990,7.2,'全力衝線');masts([[-170,1,52],[170,1,52],[20,1,56]]);lamps(-160,160,1,14.2,40);
   for(const[x,z,n,r]of[[-250,-420,9,70],[-330,260,8,60],[620,-700,8,70],[640,120,9,80],[-210,-1010,6,50]])hamlet(x,z,n,r,SOUTH);
   shed(-175,40,34,80,10,1.57,'#dfe2e2');shed(-180,-95,30,64,9,1.57,'#cfd6da');shed(-250,-30,40,70,11,1.57,'#e6e1d6');balloons([[520,-1150,150,'#d8323a','#f4f1ea'],[-420,-900,190,'#2b6fc2','#f0c032']]);
   crowd(2190,2250,1,46);
   return wood([['stone',3,8,13],['pine',2.4,9,14],['oak',2,5,8.5]],{per:.62,gap:5,deep:170,pow:1.7,thick:1.1}).concat(wood([['bush',1,1.2,2.8]],{per:.3,gap:3.5,deep:60,pow:1.5}))}},
 rbr:{stands:[MAINS,[286,384,-1,14,'#1f4f96'],[1226,1326,-1,13,'#e8b21e'],[2050,2210,-1,12],[2484,2600,1,11],[3790,3880,-1,12,'#c4121c']],
  scene(){
   bridge(1000,7.2,'極限甩尾');masts([[-170,1,52],[170,1,52]]);lamps(-160,160,1,14.2,40);wheelRide(-118,-470,26,.9);
   for(const[x,z,n,r]of[[-240,-170,8,70],[380,-760,9,80],[520,-20,6,55],[1040,-420,7,70],[1010,140,6,60],[-210,420,6,60]])hamlet(x,z,n,r,ALPS);chapel(-300,-250,.6);chapel(440,-830,2.2,'#8a3b32');
   crowd(2880,2950,1,50);
   const mix=[['spruce',5,11,20],['pine',1.6,12,18],['oak',1.7,7,12],['birch',1,8,12]];edge(mix,{x:70,vary:60,least:.55});
   return wood(mix,{per:.75,gap:6,deep:190,pow:1.7,thick:1.15}).concat(wood([['bush',1,1.1,2.4]],{per:.16,gap:3.5,deep:40,pow:1.4}))}},
 nr:{stands:[MAINS,[770,910,-1,13,'#1f4f96'],[3870,4010,-1,12,'#e8b21e'],[4350,4450,1,11]],
  scene(){
   bridge(2850,7.2,'氮氣加速');masts([[-170,1,52],[170,1,52]]);lamps(-160,160,1,14.2,40);water(LAKE.x,LAKE.z,560,980,LAKE.y,'#2c5a6c',{wave:.3,env:.55,rough:.2});
   for(const[x,z,n,r]of[[-260,-500,7,70],[640,980,7,60],[1390,930,6,60],[620,-1030,7,70]])hamlet(x,z,n,r,ALPS);chapel(560,1010,.3);
   crowd(1400,1470,1,40);const l=[];for(let i=0;i<P.n*.9;i++){const d=rnd()*P.L,s=rnd()<.5?-1:1,D=(s<0?P.bl:P.br)[samp(d)]+4+rnd()**1.8*80,[x,,z]=at(d,s*D),n=plantable(x,z,3.5),y=n&&height(x,z,n);if(!n||y<LAKE.y-1||fbm(x/45+3,z/45,3)<.5)continue;const k=rr(.5,2.6)**1.15,v=rr(.42,.6);l.push({p:[x,y-k*.25,z],r:rnd()*6,s:[k*rr(.9,1.4),k,k],c:[v*.96,v,v*1.04]})}rocks(l);
   const mix=[['spruce',4,10,18],['pine',3,11,17],['birch',1.4,7,11]];edge(mix,{x:64,vary:60,least:.55});
   return wood(mix,{per:.66,gap:6,deep:180,pow:1.6,thick:1.1,ok:(x,y)=>y>LAKE.y+1}).concat(wood([['bush',1,1,2.3]],{per:.14,gap:3.5,deep:40,pow:1.4}))}},
 bay:{stands:[MAINS.with(4,'#1f8fb0'),[640,770,1,12,'#1f8fb0'],[2176,2256,1,11,'#e8691c'],[5060,5200,1,11]],scene(){return harbour()}},
 lm:{stands:[MAINS,[430,530,-1,13,'#1f4f96'],[622,690,1,11],[1680,1760,-1,9],[3800,3880,-1,8],[5780,5850,1,8],[7480,7580,-1,12,'#1f4f96'],[9900,9990,-1,10],[12990,13060,1,10],[13066,13128,-1,11]],
  scene(){
   arch(818,'極速狂飆');bridge(1150,7.2,'全力衝線');bridge(8600,7.2,'氮氣加速');bridge(12330,7.2,'極限甩尾');masts([[-170,1,52],[170,1,52]]);lamps(-160,160,1,14.2,40);wheelRide(-110,-560,26,.9);
   for(const[d,x,n,r]of[[2500,-170,6,60],[4700,190,7,70],[6700,-180,6,60],[7800,-210,8,70],[8900,180,6,60],[10600,-170,6,60],[12700,190,6,60],[200,-230,7,60]]){const[X,,Z]=at(d,x);hamlet(X,Z,n,r,WEST)}
   turbines([[-900,1200,.5],[-1150,1650,.6],[-820,2050,.4],[3350,1700,.5],[3600,2300,.7]]);balloons([[-330,-1050,140,'#d8323a','#f4f1ea'],[620,-1750,190,'#2f9e5f','#f4f1ea']]);crowd(1230,1330,1,60);crowd(11760,11860,1,50);
   const mix=[['oak',5,8,14],['pine',4,11,17],['birch',1.6,8,13]];edge(mix,{x:36,vary:22,least:.5});
   return wood(mix,{per:1,gap:5,deep:62,pow:1.1}).concat(avenue('oak',1900,3760,15,7,9,14),avenue('pine',4130,5740,13,7,11,16),avenue('oak',6100,7340,15,7,9,14),avenue('birch',7700,9380,18,8,9,13))}},
 nos:{stands:[[-130,120,1,16,'#c4121c'],[1766,1830,-1,8],[2190,2280,1,9],[3000,3080,-1,6],[14020,14110,1,7],[16030,16120,1,6],[18950,19020,1,8]],
  scene(){
   bridge(480,7.2,'全力衝線');bridge(7900,7.2,'氮氣加速');bridge(16900,7.2,'極限甩尾');lamps(-120,120,1,14.2,40);
   for(const[d,x,n,r]of[[300,-190,7,60],[5500,-170,10,80],[10400,160,8,70],[15250,-160,8,70],[18700,-160,7,60],[9650,120,5,50]]){const[X,,Z]=at(d,x);hamlet(X,Z,n,r,WEST)}{const[X,,Z]=at(5560,-215);chapel(X,Z,.8,'#4a5560')}
   for(const[a,b,s]of[[4440,4490,-1],[7290,7350,-1],[8190,8260,1],[10130,10190,-1],[13600,13700,-1],[15600,15650,-1],[17310,17370,-1]])crowd(a,b,s,44);
   const mix=[['spruce',5,11,20],['oak',4,9,15],['birch',1.4,9,14],['pine',1.2,12,18]];edge(mix,{x:22,vary:16,least:.34,rows:2});
   return wood(mix,{per:1.5,gap:3.6,deep:32,pow:.95,thick:1.15})}}
};

/* ---------- build one venue ---------- */
let cur=null;
const rest=()=>new Promise(r=>setTimeout(r)),FAR={crowd:560,pane:2600,ads:900,signs:420,chev:520,team:420,paint:360,glass:1500,metal:1300,lit:2600,flat:3000,wood:1700};
async function build(ti,R,o={}){
 if(cur&&cur.ti===ti&&!cur.hours===!o.long)return cur;dispose();const step=async v=>{o.step?.(v);await rest()};
 RD=R;NEAR=o.small?120:190;P=path(ti);T=P.T;G=new THREE.Group();bags={};sheets={};rows={};blocks=[];ticks=[];folk=[];seen=[];keepRT=[];day=o.long?{k:0,dusk:[],homes:[],big:[],red:[],zones:[]}:null;ride=pods=scr=lamp=null;seed=1000+ti*77;
 const V=VENUE[T.id];survey();pads(V.stands);await step(.05);materials();const sk=day?wholeDay(R,o.small):sky(R);await step(.15);terrain();await step(.4);road();await step(.5);
 pits();for(const[a,b,s,n,roof]of V.stands)stand(a,b,s,front(a,b,s),n,{roof});barriers(V.stands);chevrons();posts();gantry(5,6.1,'極速狂飆');startLights(5,6.1);await step(.6);
 const list=V.scene();await step(.75);trees(list);many(figure(),mat.flat,folk,{far:240,cell:240,cast:false});if(day)nightlife();await step(.85);
 const cast={flat:1,metal:1,glass:1};for(const[n,s]of Object.entries(sheets))s.mesh(mat[n],n==='road'||n==='turf'?{swap:420}:{order:n==='rub'?1:0,far:n==='tar'?0:900});
 for(const[n,b]of Object.entries(bags))b.mesh(mat[n==='roof'?'flat':n==='far'?'lit':n],{cast:cast[n],receive:!['lit','pool','pane'].includes(n),far:FAR[n],order:n==='pool'?2:0});panels();
 // moving barrier between the track and the pit lane, set up once everybody is on the grid
 const g=Box(1.9,.85,.5),gate=new THREE.InstancedMesh(g,new THREE.MeshLambertMaterial({}),Math.floor((PIT.wall0-PIT.in1)/2)),M=new THREE.Object3D();for(let i=0;i<gate.count;i++){const d=PIT.in1+1+i*2,t=dir(d);M.position.set(...at(d,-PIT.wall-.2,.42));M.rotation.y=Math.atan2(-t.z,t.x);M.updateMatrix();gate.setMatrixAt(i,M.matrix);gate.setColorAt(i,new THREE.Color(i%2?'#d4222b':'#eef0ef'))}gate.castShadow=true;gate.visible=false;gate.computeBoundingSphere();G.add(gate);
 const K=ticks,rd=ride;K.forEach(f=>f(0));cur={ti,T,P,group:G,sky:sk,hours:day&&sk.set,weather:sk.weather,zones:day?.zones,gate,lights,gridPaint,tell,teams,signal,cull,tick:t=>{rd?.(t);for(const f of K)f(t)},height};await step(.9);return cur}
function dispose(){if(!cur)return;cur.group.parent?.remove(cur.group);const keep=new Set(Object.values(plants).flatMap(p=>[p.g,p.m]));if(album)keep.add(album.g).add(album.m);
 cur.group.traverse(o=>{if(!o.geometry)return;if(!keep.has(o.geometry))o.geometry.dispose();for(const m of[].concat(o.material))if(!keep.has(m)){for(const k in m)if(m[k]?.isTexture)m[k].dispose();m.dispose()}if(o.isInstancedMesh)o.dispose()});for(const r of keepRT)r.dispose();for(const r of cur.sky.own)r.dispose();cur.sky.dome.geometry.dispose();cur.sky.dome.material.dispose();cur=null}
const WORDS=ADS.map(a=>a[0]).join('')+'極速狂飆進站區維修即時名次圈';
return{WORDS,TRACKS,HW,PIT,lane,boxAt,path,at,dir,spot,build,dispose,BAY,bay,way,figure,many,get cur(){return cur},get mats(){return mat}};
})();
