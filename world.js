/* Real 3D venues. Every circuit is a closed loop you could walk around; everything here is built from code.
   Units are metres. d = distance along the lap (0 = start line), x = metres to the right of the centre line.
   All layouts, buildings and boards are original: no real circuit, brand or sponsor. */
const World=(()=>{
const HW=7,DS=4,TAU=Math.PI*2; // half road width, spacing of the samples along the lap
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,ss=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
let seed=1;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647,rr=(a,b)=>a+(b-a)*rnd();

/* ---------- circuits: control points [east, south, height]; the road is a smooth closed curve through them ---------- */
const TRACKS=[
 {id:'coast',name:'海岸公路',start:[40,0],edge:10,sun:[-.42,.52,-.74],sunC:'#fff0d2',sunI:3.7,hemi:['#bfe0f2','#8f9a78',1.5],fog:['#cfe6ec',.00042],
  sky:{top:'#1f6fb8',mid:'#6fb3df',hor:'#d3e9ef',cov:.5},road:'#5d5e5e',shade:'#16384a',
  ctrl:[[-330,0],[-230,0],[-130,0],[-30,0],[70,0],[170,2,.5],[276,22,2],[362,80,5],[400,166,9],[374,246,11],[392,326,12],[354,406,10],[266,438,7],[180,412,5],[96,416,5],[20,464,8],[-76,474,13],[-160,428,18],[-196,342,20],[-164,264,18],[-206,184,14],[-300,188,10],[-396,156,4],[-416,60,1]]},
 {id:'snow',name:'高山雪道',start:[0,0],edge:9.6,sun:[.45,.42,.79],sunC:'#ffe9cf',sunI:3.3,hemi:['#c9dcf2','#aab4c2',1.7],fog:['#dfe8f0',.00062],
  sky:{top:'#3f7fbe',mid:'#93bfe2',hor:'#eaeef2',cov:.54},road:'#5b6065',shade:'#2a3c50',
  ctrl:[[310,0],[210,0],[110,0],[10,0],[-90,0],[-190,0],[-292,16,3],[-362,84,10],[-350,170,17],[-276,214,22],[-190,206,26],[-112,160,30],[-28,176,34],[-8,256,38],[-70,316,42],[-160,330,45],[-214,400,46],[-172,478,44],[-76,494,40],[20,470,35],[110,430,29],[196,446,24],[284,440,18],[336,370,12],[300,294,7],[226,246,4],[238,166,2],[318,142,1],[396,92,0],[390,18,0]]},
 {id:'city',name:'城市夜巡',start:[-60,0],edge:10,night:1,sun:[-.35,.62,-.7],sunC:'#a9c0ff',sunI:.9,hemi:['#6f8cc4','#4a4048',1.7],fog:['#1c2a44',.0011],
  sky:{top:'#050b1c',mid:'#14254a',hor:'#3a4a70',cov:.62},road:'#33383e',shade:'#0a0f18',
  ctrl:[[-420,0],[-310,0],[-210,0],[-110,0],[-10,0],[90,0],[190,0],[270,0],[330,20],[344,86],[344,170],[344,250],[322,310],[250,322],[170,322],[108,340],[96,404],[96,480],[66,540],[-10,552],[-100,552],[-200,552],[-300,552],[-382,540],[-412,476],[-398,404],[-330,376],[-262,350],[-248,284],[-284,226],[-366,206],[-444,178],[-470,104],[-462,24]]},
 {id:'gp',name:'國際賽道',start:[40,0],edge:12.5,sun:[-.3,.62,-.72],sunC:'#fff2dc',sunI:3.7,hemi:['#c4dcf2','#7f8a62',1.5],fog:['#d2e1ea',.00046],
  sky:{top:'#2a6fb5',mid:'#7db3dc',hor:'#d8e6ee',cov:.47},road:'#505153',shade:'#1d2c22',
  ctrl:[[-340,0],[-240,0],[-140,0],[-40,0],[60,0],[160,0],[260,0],[350,6],[428,58,1],[430,140,3],[360,188,5],[268,176,7],[196,206,8],[176,286,8],[236,352,7],[336,352,8],[420,400,10],[420,486,11],[336,530,10],[226,520,8],[116,520,6],[6,520,5],[-94,516,5],[-176,470,6],[-176,388,7],[-120,324,7],[-130,244,6],[-210,210,4],[-300,250,2],[-388,236,1],[-440,160],[-430,60]]}
];

/* ---------- centre line, resampled every DS metres ---------- */
const paths=[];
function path(ti){
 if(paths[ti])return paths[ti];
 const T=TRACKS[ti],C=T.ctrl,m=C.length,K=32,q=[];
 for(let i=0;i<m;i++)for(let j=0;j<K;j++){const t=j/K,a=(1-t)**3/6,b=(3*t**3-6*t*t+4)/6,c=(-3*t**3+3*t*t+3*t+1)/6,e=t**3/6,A=C[(i+m-1)%m],B=C[i],D=C[(i+1)%m],E=C[(i+2)%m];
  q.push([0,1,2].map(k=>(A[k]||0)*a+(B[k]||0)*b+(D[k]||0)*c+(E[k]||0)*e))}
 const N=q.length,S=[0];for(let i=0;i<N;i++){const a=q[i],b=q[(i+1)%N];S.push(S[i]+Math.hypot(b[0]-a[0],b[1]-a[1]))}
 const L=S[N],n=Math.round(L/DS),ds=L/n,F=()=>new Float32Array(n),P={L,n,ds,HW,X:F(),Y:F(),Z:F(),TX:F(),TZ:F(),NX:F(),NZ:F(),k:F(),c:F(),B:F(),bl:F(),br:F(),T};
 let s0=0,near=1e9;for(let i=0;i<N;i++){const r=Math.hypot(q[i][0]-T.start[0],q[i][1]-T.start[1]);if(r<near){near=r;s0=S[i]}}
 for(let i=0;i<n;i++){const s=(s0+i*ds)%L;let lo=0,hi=N;while(hi-lo>1){const c=lo+hi>>1;S[c]<=s?lo=c:hi=c}const t=(s-S[lo])/(S[lo+1]-S[lo]),a=q[lo],b=q[(lo+1)%N];P.X[i]=lerp(a[0],b[0],t);P.Z[i]=lerp(a[1],b[1],t);P.Y[i]=lerp(a[2],b[2],t)}
 for(let i=0;i<n;i++){const a=(i+n-1)%n,b=(i+1)%n,x=P.X[b]-P.X[a],z=P.Z[b]-P.Z[a],l=Math.hypot(x,z);P.TX[i]=x/l;P.TZ[i]=z/l;P.NX[i]=-z/l;P.NZ[i]=x/l}
 for(let i=0;i<n;i++){const a=(i+n-1)%n,b=(i+1)%n;P.k[i]=Math.asin(clamp(P.TX[a]*P.TZ[b]-P.TZ[a]*P.TX[b],-1,1))/(2*ds)} // + turns right
 const blur=(f,r)=>{const o=F();for(let i=0;i<n;i++){let s=0;for(let j=-r;j<=r;j++)s+=f[(i+j+n)%n];o[i]=s/(2*r+1)}return o};
 P.k=blur(P.k,2);P.B=blur(P.k.map(k=>T.id==='city'?0:clamp(k*3.4,-.055,.055)),5);
 const out=blur(P.k,4);
 for(let i=0;i<n;i++){P.c[i]=390*P.k[i];const w=T.id==='gp'?6.5*ss(1/230,1/110,Math.abs(out[i])):0;P.bl[i]=T.edge+(out[i]>0?w:0);P.br[i]=T.edge+(out[i]<0?w:0)}
 P.bl=blur(P.bl,8);P.br=blur(P.br,8);
 return paths[ti]=P;
}

/* ---------- where things are ---------- */
let P,T,G; // current path, track, group
const wrap=i=>((i%P.n)+P.n)%P.n,bank=(i,x)=>-P.B[i]*clamp(x,-9,9);
const sd=i=>{const s=wrap(i)*P.ds;return s>P.L/2?s-P.L:s}; // signed distance from the start line
function at(d,x,h=0,p=P){let u=d/p.ds%p.n;if(u<0)u+=p.n;const i=Math.floor(u)%p.n,j=(i+1)%p.n,t=u-Math.floor(u);
 const nx=lerp(p.NX[i],p.NX[j],t),nz=lerp(p.NZ[i],p.NZ[j],t);return[lerp(p.X[i],p.X[j],t)+nx*x,lerp(p.Y[i],p.Y[j],t)-lerp(p.B[i],p.B[j],t)*clamp(x,-9,9)+h,lerp(p.Z[i],p.Z[j],t)+nz*x]}
function dir(d,p=P){let u=d/p.ds%p.n;if(u<0)u+=p.n;const i=Math.floor(u)%p.n,j=(i+1)%p.n,t=u-Math.floor(u),x=lerp(p.TX[i],p.TX[j],t),z=lerp(p.TZ[i],p.TZ[j],t),l=Math.hypot(x,z);return{x:x/l,z:z/l,y:(p.Y[j]-p.Y[i])/p.ds,b:lerp(p.B[i],p.B[j],t)}}
/* rigid local frame at a spot beside the track: (s forward, h up, x right) -> world */
const spot=(d,x,yaw=0)=>{const o=at(d,x),t=dir(d),c=Math.cos(yaw),s=Math.sin(yaw),fx=t.x*c-t.z*s,fz=t.z*c+t.x*s;return(a,h,b)=>[o[0]+fx*a-fz*b,o[1]+h,o[2]+fz*a+fx*b]};
const free=(X,Z,Y=0,yaw=0)=>{const c=Math.cos(yaw),s=Math.sin(yaw);return(a,h,b)=>[X+c*a-s*b,Y+h,Z+s*a+c*b]};
const bent=(s,h,x)=>at(s,x,h); // follows the road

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
 if(T.id==='gp'){wear(7,4.2,.3);wear(5.4,1.1,.2);wear(8.6,1.1,.2)}else for(const c of[1.75,5.25,8.75,12.25]){wear(c-.85,.6,.16);wear(c+.85,.6,.16)}
 g.fillStyle='rgba(20,22,24,.5)';for(const x of[3.5,7,10.5])g.fillRect(x*m-1,0,2,h);
 const line=(x,t,c,a=0,b=h)=>{g.fillStyle=c;g.fillRect((x-t/2)*m,a,t*m,b-a)};
 const white='#e9ebe8',yellow=T.id==='snow'?'#f0b52c':'#eeb62b';
 line(.42,.16,white);line(13.58,.16,white);
 if(T.id==='coast'||T.id==='snow'){line(6.86,.12,yellow);line(7.14,.12,yellow);for(const x of[3.6,10.4])line(x,.12,white,0,h*.36)}
 if(T.id==='city')for(const x of[3.6,7,10.4])line(x,.13,white,0,h*.36);
 g.globalCompositeOperation='multiply';speck(g,w,h,.22);g.globalCompositeOperation='source-over'});
const soil={ // ground detail; the colour itself comes from the vertices
 grass:g=>{g.fillStyle='#d2d6c8';g.fillRect(0,0,512,512);for(let i=0;i<15000;i++){const v=150+Math.random()*105|0,x=Math.random()*512,y=Math.random()*512,l=4+Math.random()*9,a=Math.random()*TAU;g.strokeStyle=`rgba(${v-14},${v},${v-50},.5)`;g.lineWidth=1+Math.random();for(const[ox,oy]of[[0,0],[x>500?-512:0,y>500?-512:0]]){g.beginPath();g.moveTo(x+ox,y+oy);g.lineTo(x+ox+Math.cos(a)*l,y+oy+Math.sin(a)*l);g.stroke()}}},
 snow:g=>{g.fillStyle='#f2f5f8';g.fillRect(0,0,512,512);speck(g,512,512,.1,2);speck(g,512,512,.07,8);for(let i=0;i<500;i++){g.fillStyle=Math.random()<.5?'rgba(190,208,226,.16)':'rgba(255,255,255,.5)';g.beginPath();g.ellipse(Math.random()*512,Math.random()*512,6+Math.random()*26,3+Math.random()*9,Math.random()*3,0,7);g.fill()}},
 pave:g=>{g.fillStyle='#cfd2d4';g.fillRect(0,0,512,512);speck(g,512,512,.3);speck(g,512,512,.2,8);g.strokeStyle='rgba(40,44,48,.5)';g.lineWidth=2;for(let i=0;i<=512;i+=64){g.strokeRect(-4,i,520,64);g.beginPath();g.moveTo(i,-4);g.lineTo(i,516);g.stroke()}}
};
const canopy={ // seen from far away: crowns and the gaps between them
 green:g=>{g.fillStyle='#3c4a30';g.fillRect(0,0,512,512);for(let i=0;i<1500;i++){const x=Math.random()*512,y=Math.random()*512,r=7+Math.random()*13,v=Math.random();for(const ox of[-512,0,512])for(const oy of[-512,0,512]){if(x+ox<-22||x+ox>534||y+oy<-22||y+oy>534)continue;g.fillStyle='rgba(28,36,24,.55)';g.beginPath();g.arc(x+ox+3,y+oy+4,r,0,7);g.fill();g.fillStyle=`hsl(${74+v*28},${24+v*14}%,${50+v*20}%)`;g.beginPath();g.arc(x+ox,y+oy,r*.9,0,7);g.fill();g.fillStyle='rgba(255,255,220,.22)';g.beginPath();g.arc(x+ox-r*.25,y+oy-r*.3,r*.5,0,7);g.fill()}}},
 snow:g=>{g.fillStyle='#ffffff';g.fillRect(0,0,512,512);for(let i=0;i<760;i++){const x=Math.random()*512,y=Math.random()*512,r=5+Math.random()*8;for(const ox of[-512,0,512])for(const oy of[-512,0,512]){if(x+ox<-22||x+ox>534||y+oy<-22||y+oy>534)continue;g.fillStyle='rgba(120,140,165,.35)';g.beginPath();g.arc(x+ox+3,y+oy+4,r,0,7);g.fill();g.fillStyle=Math.random()<.5?'#4d625c':'#6d827f';g.beginPath();g.arc(x+ox,y+oy,r*.8,0,7);g.fill();g.fillStyle='rgba(240,246,250,.7)';g.beginPath();g.arc(x+ox-r*.2,y+oy-r*.25,r*.42,0,7);g.fill()}}}
};
const gravelT=()=>tex(256,256,g=>{g.fillStyle='#b9a885';g.fillRect(0,0,256,256);for(let i=0;i<5200;i++){const v=Math.random();g.fillStyle=v<.33?'#8f8163':v<.66?'#d6c8a6':'#a89878';g.beginPath();g.ellipse(Math.random()*256,Math.random()*256,1+Math.random()*2.4,1+Math.random()*1.8,Math.random()*3,0,7);g.fill()}});
const fenceT=()=>tex(128,128,g=>{g.clearRect(0,0,128,128);g.strokeStyle='rgba(196,204,210,.8)';g.lineWidth=2;for(let i=-128;i<256;i+=16){g.beginPath();g.moveTo(i,0);g.lineTo(i+128,128);g.moveTo(i+128,0);g.lineTo(i,128);g.stroke()}g.fillStyle='rgba(150,160,168,1)';g.fillRect(0,0,128,3);g.fillRect(0,62,128,3)});
const ADS=[['極速狂飆','#c4121c','#fff'],['全力衝線','#10202a','#ffd21f'],['甩尾集氣','#f2f2ef','#c4121c'],['氮氣加速','#0c6fae','#fff'],['SPEED','#ffd21f','#10202a'],['安全駕駛','#1d7a4c','#fff'],['衝衝衝','#e8691c','#fff'],['國際賽道','#f2f2ef','#10202a']];
const adsT=()=>tex(1024,1024,g=>{for(let i=0;i<16;i++){const[t,b,f]=ADS[i%8],x=(i%2)*512,y=(i>>1)*128,v=i>7;g.fillStyle=v?f:b;g.fillRect(x,y,512,128);g.fillStyle=v?b:f;g.save();g.beginPath();g.rect(x,y,512,128);g.clip();
  if(i%3===0){g.globalAlpha=.16;for(let k=0;k<9;k++){g.beginPath();g.moveTo(x+k*70-60,y+128);g.lineTo(x+k*70-20,y);g.lineTo(x+k*70+6,y);g.lineTo(x+k*70-34,y+128);g.fill()}g.globalAlpha=1}
  g.textAlign='center';g.textBaseline='middle';g.font='italic 900 '+(t.length>4?92:96)+'px '+FONT;g.fillText(t,x+250,y+68);g.restore();g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=3;g.strokeRect(x+1,y+1,510,126)}},{rep:0});
const ad=i=>{const x=(i%2)/2,y=1-((i>>1)%8+1)/8;return[x+.002,y+.002,x+.498,y+.123]};
const crowdT=()=>tex(2048,256,g=>{g.clearRect(0,0,2048,256);const sh=['#c8323a','#f1f1ee','#2a62b8','#f0c032','#22262b','#e0762a','#7a8a98','#2f9457','#b9c6cf','#8d3f8f','#f1f1ee','#dfe3e6'],sk=['#e9bd94','#d9a173','#b57b4f','#8a5a3c'],hr=['#1b1512','#2b1d14','#4a3322','#15120f'];
 for(let r=0;r<2;r++)for(let i=0;i<50;i++){if(Math.random()<.1)continue;const x=i*41+10+Math.random()*8,y=128*r+12+Math.random()*12,s=sh[Math.random()*12|0],k=sk[Math.random()*4|0],b=y+118;
  g.fillStyle=s;g.beginPath();g.moveTo(x-3,b);g.lineTo(x-2,y+40);g.quadraticCurveTo(x,y+30,x+10,y+28);g.lineTo(x+20,y+28);g.quadraticCurveTo(x+31,y+30,x+33,y+40);g.lineTo(x+34,b);g.fill();
  g.fillStyle='rgba(0,0,0,.18)';g.fillRect(x+22,y+34,11,80);g.fillStyle=k;g.fillRect(x+12,y+20,7,11);g.beginPath();g.ellipse(x+15.5,y+13,8.5,10.5,0,0,7);g.fill();
  g.fillStyle=Math.random()<.25?sh[Math.random()*12|0]:hr[Math.random()*4|0];g.beginPath();g.ellipse(x+15.5,y+8,9.4,8,0,Math.PI,TAU);g.fill();if(Math.random()<.14){g.fillStyle=k;g.save();g.translate(x+2,y+36);g.rotate(-.35);g.fillRect(-4,-34,7,36);g.restore();g.fillStyle=sh[Math.random()*12|0];g.fillRect(x-20,y-6,20,13)}}},{an:4});

/* ---------- batches: everything of one material becomes one mesh ---------- */
class Bag{
 constructor(){this.p=[];this.n=[];this.c=[];this.t=[];this.i=[]}
 /* a,b,c,d anticlockwise seen from the front; lo = brightness of the a-b side (cheap ambient occlusion) */
 quad(a,b,c,d,col,uv=[0,0,1,1],lo=1){
  const k=this.p.length/3,ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2];let x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;const l=Math.hypot(x,y,z)||1;x/=l;y/=l;z/=l;
  this.p.push(...a,...b,...c,...d);for(let j=0;j<4;j++){this.n.push(x,y,z);const m=j<2?lo:1;this.c.push(col[0]*m,col[1]*m,col[2]*m)}
  this.t.push(uv[0],uv[1],uv[2],uv[1],uv[2],uv[3],uv[0],uv[3]);this.i.push(k,k+1,k+2,k,k+2,k+3)}
 /* box in a local frame F(s,h,x); faces: r l f b t u(nder) */
 box(F,s0,s1,h0,h1,x0,x1,col,o={}){const k=o.skip||'u',q=(f,a,b,c,d,lo)=>{if(!k.includes(f))this.quad(a,b,c,d,o[f]||col,o.uv,lo)},A=o.ao??.72;
  q('r',F(s0,h0,x1),F(s1,h0,x1),F(s1,h1,x1),F(s0,h1,x1),A);q('l',F(s1,h0,x0),F(s0,h0,x0),F(s0,h1,x0),F(s1,h1,x0),A);
  q('f',F(s1,h0,x1),F(s1,h0,x0),F(s1,h1,x0),F(s1,h1,x1),A);q('b',F(s0,h0,x0),F(s0,h0,x1),F(s0,h1,x1),F(s0,h1,x0),A);
  q('t',F(s0,h1,x0),F(s0,h1,x1),F(s1,h1,x1),F(s1,h1,x0));q('u',F(s1,h0,x0),F(s1,h0,x1),F(s0,h0,x1),F(s0,h0,x0))}
 /* strip along the road between two points of the cross-section; faces the track, or up. xa,xb are distances from the centre line on that side */
 strip(d0,d1,side,xa,ha,xb,hb,col,uv=[0,0,1,1],lo=1){
  const a=at(d0,side*xa,ha),b=at(d0,side*xb,hb),c=at(d1,side*xb,hb),d=at(d1,side*xa,ha),k=this.p.length/3;
  if(side>0)this.quad(a,b,c,d,col,uv);else this.quad(d,c,b,a,col,uv);
  const t=this.t,m=t.length-8,[u0,v0,u1,v1]=uv,z=side>0?[u1,v0,u1,v1,u0,v1,u0,v0]:[u1,v0,u1,v1,u0,v1,u0,v0];for(let j=0;j<8;j++)t[m+j]=z[j];
  if(lo!==1)for(const j of side>0?[0,3]:[0,3]){const e=(k+j)*3;this.c[e]*=lo;this.c[e+1]*=lo;this.c[e+2]*=lo}}
 along(d0,d1,...a){for(let d=d0;d<d1-.01;){const e=Math.min(d1,(Math.floor(d/P.ds+1e-4)+1)*P.ds);this.strip(d,e,...a);d=e}}
 mesh(m,o={}){if(!this.i.length)return null;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(this.t,2));g.setIndex(this.i);
  const q=new THREE.Mesh(g,m);q.castShadow=!!o.cast;q.receiveShadow=o.receive!==false;G.add(q);return q}
}
let bags;const bag=n=>bags[n]??=new Bag();

/* smooth strip along the lap: row(i) -> [[x,h],...] from left to right; the surface faces up */
function ribbon(i0,i1,row,mat,o={}){
 const p=[],t=[],c=[],ix=[];let m=0;const W=new THREE.Color(1,1,1);
 for(let i=i0;i<=i1;i++){const r=row(i),j=wrap(i);m=r.length;for(const[x,h,u]of r){const X=P.X[j]+P.NX[j]*x,Z=P.Z[j]+P.NZ[j]*x,Y=P.Y[j]+bank(j,x)+h;p.push(X,Y,Z);if(o.world)t.push(X/o.world,Z/o.world);else t.push(u??x,i*P.ds/(o.rep||1));if(o.col){const k=o.col(X,Z,Y,x,i);c.push(k[0],k[1],k[2])}}}
 for(let i=0;i<i1-i0;i++)for(let j=0;j<m-1;j++){const a=i*m+j,b=a+m;ix.push(a,a+1,b,a+1,b+1,b)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(t,2));if(o.col)g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(ix);g.computeVertexNormals();if(o.world===7)g.setAttribute('far',new THREE.BufferAttribute(new Float32Array(p.length/3),1));
 const q=new THREE.Mesh(g,mat);q.receiveShadow=true;q.castShadow=!!o.cast;G.add(q);return q}

/* ---------- ground ---------- */
let samp; // every third sample, for distance tests
function close(x,z){let b=1e12,i=0;for(let k=0;k<samp.length;k++){const j=samp[k],a=P.X[j]-x,c=P.Z[j]-z,q=a*a+c*c;if(q<b){b=q;i=j}}let best=b,bi=i;for(let e=-2;e<=2;e++){const j=wrap(i+e),a=P.X[j]-x,c=P.Z[j]-z,q=a*a+c*c;if(q<best){best=q;bi=j}}
 return{i:bi,D:Math.sqrt(best),side:(x-P.X[bi])*P.NX[bi]+(z-P.Z[bi])*P.NZ[bi]>0?1:-1}}
function level(x,z){let s=0,w=0;for(let k=0;k<samp.length;k+=2){const j=samp[k],a=P.X[j]-x,c=P.Z[j]-z,q=1/(a*a+c*c+30)**2;s+=q*P.Y[j];w+=q}return s/w}
const flat=i=>{const s=sd(i);return s>-215&&s<190?52:26};
function height(x,z,n=close(x,z)){if(LAND[T.id].full)return LAND[T.id].full(x,z,n);const f=flat(n.i),b=n.D<f?P.Y[n.i]:level(x,z),t=ss(f,f+70,n.D);return t>0?lerp(b-.4,LAND[T.id].h(x,z,n,b),t):b-.4}
const SEA=-1.6,mainland=(x,z)=>ss(330,430,-x*.55+z*.83); // coast: water level, and where the peninsula joins the mainland
const GAL={a:1312,b:1452}; // snow: open gallery built against the hillside
const LAND={
 coast:{full(x,z,n){const y=P.Y[n.i],b=n.D<26?y:level(x,z),hill=b-.4+ss(30,130,n.D)*(6+fbm(x/120,z/120)*62+ss(200,900,n.D)*ridge(x/700,z/700)*150);if(n.side>0)return hill;
   const w=1-mainland(x,z),hi=ss(3,8,y),drop=ss(17,lerp(66,36,hi),n.D),rock=(fbm(x/14,z/14,3)-.5)*9*hi*ss(18,30,n.D)*(1-ss(60,120,n.D)),sea=lerp(b-.4,-6-ss(50,260,n.D)*12,drop)+rock;return lerp(hill,sea,w)},
  c(x,z,h,s,n){const v=fbm(x/34,z/34,4),f=fbm(x/170+4,z/170,3);let c=mixc(C('#7c8350'),C('#a3976a'),v);c=mixc(c,C('#66754a'),ss(.42,.66,f));const out=n.side<0?1-mainland(x,z):0;
   if(out>.3){const sand=mixc(C('#e6d2a0'),C('#d3ba84'),v);c=mixc(c,sand,ss(4.5,2.2,h)*ss(11,15,n.D));if(h<-1.2)c=mixc(sand,C('#33493c'),ss(-2.2,-9,h))}
   return h>-1.2?mixc(c,mixc(C('#8d8678'),C('#b3a892'),v),ss(.45,1.1,s)):c},
  far:[34,110],wild:(x,z,h,n)=>(n.side<0?mainland(x,z):1)*(.25+.75*ss(.36,.56,fbm(x/46+2,z/46,3)))},
 snow:{h:(x,z,n,b)=>b+(fbm(x/130,z/130)-.34)*46+ss(120,1100,n.D)*(ridge(x/760+2,z/760+5)*560+ridge(x/210,z/210,4)*90),
  c(x,z,h,s,n){const v=fbm(x/26,z/26,4),w=mixc(C('#eef3f8'),C('#dbe5ef'),v);return mixc(w,mixc(C('#5d6873'),C('#7d858c'),v),ss(.55,1.25,s+(v-.5)*.5)*ss(40,90,n.D))},
  wild:(x,z,h,n)=>ss(360,210,h)*ss(.36,.5,fbm(x/210+3,z/210,3))},
 city:{h:(x,z,n,b)=>b+ss(700,2000,n.D)*ridge(x/800,z/800)*190,c:(x,z,h,s,n)=>{const v=.8+.3*fbm(x/20,z/20,3);return n.D>600?mul(C('#1b2536'),v):mul(C('#4a525d'),v)}},
 gp:{h:(x,z,n,b)=>b+(fbm(x/190,z/190)-.4)*34+ss(230,1500,n.D)*(ridge(x/900+3,z/900)*330+ridge(x/240,z/240,4)*60)*(1-.72*ss(1500,300,Math.abs(z+x*.25))*ss(300,900,x)),
  c:(x,z,h,s,n)=>{const v=fbm(x/38,z/38,4),f=fbm(x/240+9,z/240,3);let c=mixc(C('#69794a'),C('#87905c'),v);c=mixc(c,C('#566741'),ss(.4,.7,f)*ss(40,160,n.D));if(n.D<64)c=mul(c,Math.floor((x+z*.35)/9)%2?1.07:.93);c=mixc(c,C('#86946a'),ss(140,260,n.D)*.7);return mixc(c,C('#7b8a86'),ss(.5,.9,s)*ss(300,900,n.D))}}
};
function terrain(){
 let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let i=0;i<P.n;i++){x0=Math.min(x0,P.X[i]);x1=Math.max(x1,P.X[i]);z0=Math.min(z0,P.Z[i]);z1=Math.max(z1,P.Z[i])}
 const line=(a,b)=>{const o=[],c=10;for(let v=a-190;v<=b+190;v+=c)o.push(v);const A=o[0],B=o.at(-1);let g=14,q=0;for(let i=0;i<19;i++){q+=g;g*=1.235;o.push(B+q);o.unshift(A-q)}return o};
 const xs=line(x0,x1),zs=line(z0,z1),nx=xs.length,nz=zs.length,p=new Float32Array(nx*nz*3),t=new Float32Array(nx*nz*2),c=new Float32Array(nx*nz*3),N=[],ix=[];
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const k=j*nx+i,x=xs[i],z=zs[j],n=close(x,z);N[k]=n;p[k*3]=x;p[k*3+1]=height(x,z,n);p[k*3+2]=z;t[k*2]=x/7;t[k*2+1]=z/7}
 for(let j=0;j<nz-1;j++)for(let i=0;i<nx-1;i++){const a=j*nx+i;ix.push(a,a+nx,a+1,a+1,a+nx,a+nx+1)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('uv',new THREE.BufferAttribute(t,2));g.setIndex(ix);g.computeVertexNormals();
 const nn=g.attributes.normal;for(let k=0;k<nx*nz;k++){const s=1-nn.getY(k),q=LAND[T.id].c(p[k*3],p[k*3+2],p[k*3+1],s*3,N[k]);c[k*3]=q[0];c[k*3+1]=q[1];c[k*3+2]=q[2]}
 g.setAttribute('color',new THREE.BufferAttribute(c,3));const fa=new Float32Array(nx*nz);for(let k=0;k<nx*nz;k++)fa[k]=T.id==='city'?0:ss(...(LAND[T.id].far||[95,230]),N[k].D)*(LAND[T.id].wild?.(p[k*3],p[k*3+2],p[k*3+1],N[k])??1);g.setAttribute('far',new THREE.BufferAttribute(fa,1));const m=new THREE.Mesh(g,mat.ground);m.receiveShadow=true;G.add(m);return m}

/* ---------- materials ---------- */
let mat;
function materials(){
 const L=o=>new THREE.MeshLambertMaterial(o),S=o=>new THREE.MeshStandardMaterial(o);
 const wild=tex(512,512,canopy[T.id==='snow'?'snow':'green']),ground=L({map:tex(512,512,soil[T.id==='snow'?'snow':T.id==='city'?'pave':'grass']),vertexColors:true});
 ground.onBeforeCompile=q=>{q.uniforms.wild={value:wild};q.vertexShader=q.vertexShader.replace('void main() {','attribute float far;varying float vF;\nvoid main() {\nvF=far;');
  q.fragmentShader=q.fragmentShader.replace('void main() {','uniform sampler2D wild;varying float vF;\nvoid main() {').replace('#include <color_fragment>','#include <color_fragment>\nif(vF>0.){vec3 w=texture2D(wild,vMapUv*.082).rgb*texture2D(wild,vMapUv*.0231+.37).rgb*2.1;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*w,vF);}')};
 ground.addEventListener('dispose',()=>wild.dispose());
 mat={ground,
  road:S({map:asphalt(1),roughness:T.night?.42:.86,metalness:0,envMapIntensity:T.night?1.3:.32,vertexColors:true}),
  tar:S({map:asphalt(0),roughness:T.night?.5:.92,envMapIntensity:T.night?1:.3,vertexColors:true}),
  flat:L({vertexColors:true}),metal:S({vertexColors:true,roughness:.42,metalness:.75}),glass:S({vertexColors:true,roughness:.08,metalness:.35,envMapIntensity:1.25}),
  lit:new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false}),
  paint:L({vertexColors:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),
  ads:T.night?new THREE.MeshBasicMaterial({map:adsT(),vertexColors:true}):L({map:adsT(),vertexColors:true}),
  crowd:L({map:crowdT(),vertexColors:true,alphaTest:.4,side:2}),fence:new THREE.MeshBasicMaterial({map:fenceT(),transparent:true,depthWrite:false,side:2,opacity:T.night?.4:.75,color:T.night?'#7d8ea8':'#dfe6ea'}),
  gravel:L({map:gravelT(),vertexColors:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})};
}

/* ---------- road, shoulders, barriers ---------- */
const APRON={a:-176,b:-64,w:30}; // where the trucks park, right of the road before the grid
const inApron=i=>{const s=sd(i);return s>=APRON.a-.1&&s<=APRON.b+.1};
function road(){
 const n=P.n,rep=P.L/Math.round(P.L/16),tone=i=>{const v=.9+.2*fbm(i*.12,3.3,3);return v};
 ribbon(0,n,()=>[[-HW,0,0],[-3.5,0,.25],[0,0,.5],[3.5,0,.75],[HW,0,1]],mat.road,{rep,col:(X,Z,Y,x,i)=>{const v=tone(i%n)*(Math.abs(x)>6?.94:1);return[v,v,v]}});
 const land=LAND[T.id].c,col=(X,Z,Y,x,i)=>{const c=land(X,Z,Y,0,{i:wrap(i),D:Math.abs(x),side:Math.sign(x)}),e=Math.abs(x)-HW;return e<.3?mul(mixc(c,C('#8b8474'),.55),.82):c};
 const runs=(ok,f)=>{let a=null;for(let i=0;i<=n;i++){const y=i<n&&ok(i);if(y&&a===null)a=i;if(!y&&a!==null){f(a,i);a=null}}};
 // left shoulder, then the right one around the apron
 if(T.id!=='city'){
  ribbon(0,n,i=>{const b=P.bl[wrap(i)];return[[-b-10,-2.8],[-b-5.5,-.16],[-b,-.1],[-lerp(HW,b,.45),-.06],[-HW-1,-.03],[-HW+.03,-.004]]},mat.ground,{world:7,col});
  runs(i=>!(inApron(i)&&inApron(i+1)),(a,b)=>ribbon(a,b,i=>{const r=P.br[wrap(i)];return[[HW-.03,-.004],[HW+1,-.03],[lerp(HW,r,.45),-.06],[r,-.1],[r+5.5,-.16],[r+10,-2.8]]},mat.ground,{world:7,col}));
 }
 const A=Math.round(APRON.a/P.ds),B=Math.round(APRON.b/P.ds);
 ribbon(A,B,()=>[[HW-.02,-.002],[14,0],[22,0],[APRON.w,0],[APRON.w+4,-.2],[APRON.w+8,-3]],mat.tar,{rep:16,col:(X,Z,Y,x)=>{const v=x>APRON.w+1?.7:1.18+.12*fbm(X*.2,Z*.2,3);return[v,v,v]}}).geometry.attributes.uv.array.forEach((v,i,u)=>{if(i%2===0)u[i]=v/14});
}
/* steel crash barrier with posts */
function armco(d0,d1,side,x,o={}){
 const i0=Math.ceil(d0/P.ds-.01),i1=Math.floor(d1/P.ds+.01),hs=o.rails||[.3,.66],X=i=>typeof x==='function'?x(wrap(i)):x,c=C(o.col||'#c3c9cd');
 for(const h of hs){const pr=[[.0,.0],[-.07,.05],[-.07,.1],[-.01,.15],[-.07,.2],[-.07,.25],[0,.3]];
  const q=ribbon(i0,i1,i=>{const r=pr.map(([a,b])=>[side*(X(i)+a),h+b]);return side>0?r:r.reverse()},mat.metal,{col:()=>c});q.castShadow=false}
 const f=bag('flat'),pc=C('#7d858b');for(let i=i0;i<=i1;i++){const F=spot(i*P.ds,side*(X(i)+.1));f.box(F,-.06,.06,-.3,hs.at(-1)+.34,-.05,.05,pc)}
}
function fence(d0,d1,side,x,h0=1,h1=3.6){
 const f=bag('fence'),m=bag('flat'),X=d=>typeof x==='function'?x(wrap(Math.round(d/P.ds))):x,w=[1,1,1],i0=Math.round(d0/P.ds),i1=Math.round(d1/P.ds);
 for(let i=i0;i<i1;i++){const a=i*P.ds,b=a+P.ds,xa=X(a),xb=X(b),p=at(a,side*xa,h0),q=at(b,side*xb,h0),r=at(b,side*xb,h1),s=at(a,side*xa,h1),r2=at(b,side*(xb-.7),h1+.7),s2=at(a,side*(xa-.7),h1+.7);
  f.quad(p,q,r,s,w,[0,0,2,1.3]);f.quad(s,r,r2,s2,w,[0,0,2,.5]);m.box(spot(a,side*(xa+.06)),-.04,.04,0,h1,-.04,.04,C('#8b9399'),{skip:'ut'})}}
function kerbs(){
 const red=C('#c2202a'),wh=C('#eceeec'),f=bag('flat'),n=P.n,on=(i,sg)=>{for(let j=-3;j<=5;j++)if(Math.abs(P.k[wrap(i+j)])>1/210&&(sg===0||Math.sign(P.k[wrap(i+j)])===sg))return 1;return 0};
 for(let i=0;i<n;i++){if(!on(i,0)||inApron(i))continue;const d=i*P.ds;for(let k=0;k<2;k++){const c=(i*2+k)%2?red:wh,a=d+k*P.ds/2,b=a+P.ds/2;for(const s of[-1,1]){f.strip(a,b,s,HW-.12,.012,HW+.55,.075,c);f.strip(a,b,s,HW+.55,.075,HW+1.15,.03,mul(c,.92));f.strip(a,b,s,HW+1.15,.03,HW+1.2,-.1,mul(c,.5))}}}}
function gravel(){const n=P.n;for(const s of[-1,1]){const w=i=>(s<0?P.bl:P.br)[wrap(i)]-T.edge;let a=null;for(let i=0;i<=n;i++){const y=i<n&&w(i)>1.2;if(y&&a===null)a=i;if(!y&&a!==null){
  ribbon(a,i-1,j=>{const t=ss(1.2,4,w(j)),x0=lerp(HW+3.6,HW+2.2,t),x1=lerp(HW+4,T.edge+w(j)-1.1,t),r=[[s*x0,-.045],[s*lerp(x0,x1,.5),-.02],[s*x1,-.05]];return s>0?r:r.reverse()},mat.gravel,{world:3,col:(X,Z)=>{const v=.92+.2*fbm(X*.3,Z*.3,3);return[v,v,v]}});a=null}}}}
/* stacks of painted tyres in front of the barrier on the outside of the corners */
function tyres(){
 mat.tyre=new THREE.MeshLambertMaterial({vertexColors:true,map:tex(64,256,g=>{for(let i=0;i<4;i++){const y=i*64,l=g.createLinearGradient(0,y,0,y+64);for(const[k,v]of[[0,24],[.1,120],[.3,232],[.5,255],[.72,225],[.9,110],[1,20]])l.addColorStop(k,`rgb(${v},${v},${v})`);g.fillStyle=l;g.fillRect(0,y,64,64);g.fillStyle='rgba(0,0,0,.3)';for(const k of[.36,.5,.64])g.fillRect(0,y+64*k,64,3);for(let x=0;x<64;x+=8){g.fillRect(x,y+15,2.5,8);g.fillRect(x+4,y+44,2.5,8)}}},{an:4})});
 const f=bag('tyre'),n=P.n,cs=[C('#2a2c30'),C('#c8202a'),C('#2a2c30'),C('#e9ebe9')],R=.33,A=[-1.57,-.55,.55,1.57];
 for(const s of[-1,1])for(let d=0;d<P.L;d+=.68){const i=wrap(Math.round(d/P.ds)),w=(s<0?P.bl:P.br)[i]-T.edge;if(w<3.4)continue;const F=spot(d,s*(T.edge+w-.55)),c=cs[(Math.floor(d/.68)>>2)%4],q=(an,h)=>F(Math.sin(an)*R,h,-s*Math.cos(an)*R);
  for(let k=0;k<3;k++){const m=mul(c,k===1?1:.68),p0=q(A[k],0),p1=q(A[k+1],0),p2=q(A[k+1],1.08),p3=q(A[k],1.08),uv=[k/3,0,(k+1)/3,1];s>0?f.quad(p1,p0,p3,p2,m,uv):f.quad(p0,p1,p2,p3,m,uv)}
  f.quad(F(-R,1.08,-R),F(-R,1.08,R),F(R,1.08,R),F(R,1.08,-R),mul(c,.55),[0,.4,1,.6])}}

/* ---------- planting ---------- */
const plants={};
function grow(kind){
 if(plants[kind])return plants[kind];
 const p=[],n=[],u=[],c=[],ix=[],V=(x,y,z,nx,ny,nz,s,t,k)=>{p.push(x,y,z);const l=Math.hypot(nx,ny,nz)||1;n.push(nx/l,ny/l,nz/l);u.push(s,t);c.push(k,k,k);return p.length/3-1};let map,o={};
 const trunk=(pts,r0,r1,sides,u0,u1)=>{let pr;pts.forEach(([x,y,z],i)=>{const r=lerp(r0,r1,i/(pts.length-1)),row=[];for(let a=0;a<=sides;a++){const q=a/sides*TAU;row.push(V(x+Math.cos(q)*r,y,z+Math.sin(q)*r,Math.cos(q),.1,Math.sin(q),lerp(u0,u1,a/sides),i/(pts.length-1),.9))}if(pr)for(let a=0;a<sides;a++)ix.push(pr[a],row[a],pr[a+1],pr[a+1],row[a],row[a+1]);pr=row})};
 const S0=seed;seed=77;
 if(kind==='tree'||kind==='bush'){
  map=tex(512,256,g=>{g.clearRect(0,0,512,256);for(let i=0;i<1500;i++){const r=Math.sqrt(Math.random())*112,a=Math.random()*TAU,x=128+Math.cos(a)*r,y=128+Math.sin(a)*r*.95,l=23+i/1500*19+Math.random()*9-(y-128)*.07;g.fillStyle=`hsl(${74+Math.random()*24},${26+Math.random()*16}%,${l}%)`;g.beginPath();g.ellipse(x,y,3+Math.random()*4.5,1.6+Math.random()*2.2,Math.random()*3.1,0,7);g.fill()}
   g.fillStyle='#6b5b4b';g.fillRect(288,0,224,256);for(let i=0;i<260;i++){g.fillStyle=Math.random()<.5?'rgba(30,22,16,.4)':'rgba(190,175,155,.3)';g.fillRect(288+Math.random()*224,Math.random()*256,3+Math.random()*5,20+Math.random()*50)}},{rep:0,an:4});
  const low=kind==='bush';if(!low)trunk([[0,-.03,0],[.01,.2,.005],[-.005,.45,0]],.034,.016,5,.6,.95);
  const cy=low?.3:.63,ry=low?.3:.33,rx=low?.55:.34;for(let i=0;i<(low?9:22);i++){const a=i*2.4+rnd(),h=low?rr(-.5,.8):lerp(-.95,.95,(i+.5)/22),r=Math.sqrt(1-h*h*.9)*rr(.5,.8),x=Math.cos(a)*r*rx,y=cy+h*ry*.82,z=Math.sin(a)*r*rx,s=rr(.2,.27)*(low?1.3:1),nx=Math.cos(a)*r,ny=h+.35,nz=Math.sin(a)*r;
   const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),new THREE.Vector3(nx+rr(-.7,.7),ny*.6+rr(-.5,.5),nz+rr(-.7,.7)).normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,0,1),rnd()*6)),k=[];
   for(const[e,f]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const v=new THREE.Vector3(e*s,f*s,0).applyQuaternion(q),Y=y+v.y;k.push(V(x+v.x,Y,z+v.z,nx+v.x*2,ny+v.y*2,nz+v.z*2,(e+1)/4,(f+1)/2,lerp(.42,1.08,clamp((Y-(cy-ry))/(2*ry),0,1))*rr(.88,1.08)))}ix.push(k[0],k[1],k[2],k[0],k[2],k[3])}
 }
 if(kind==='pine'){
  map=tex(512,256,g=>{g.clearRect(0,0,512,256);for(let i=0;i<2600;i++){const y=Math.random()**.8*236,x=Math.random()*384,l=10+Math.random()*16,v=Math.random();g.strokeStyle=`hsl(${146+v*22},${20+v*12}%,${13+v*17}%)`;g.lineWidth=1.6+Math.random()*1.6;g.beginPath();g.moveTo(x,y);g.lineTo(x+(Math.random()-.5)*9,Math.min(255,y+l));g.stroke()}
   for(let i=0;i<620;i++){const y=Math.random()**1.5*205,x=Math.random()*384,v=Math.random();g.fillStyle=`rgba(${232+v*23},${240+v*15},250,${.55+v*.45})`;g.beginPath();g.ellipse(x,y,3+Math.random()*9,1.6+Math.random()*3.4,(Math.random()-.5)*.5,0,7);g.fill()}
   g.fillStyle='#4a3b31';g.fillRect(400,0,112,256);for(let i=0;i<120;i++){g.fillStyle=Math.random()<.5?'rgba(20,14,10,.4)':'rgba(170,150,130,.3)';g.fillRect(400+Math.random()*112,Math.random()*256,3,20+Math.random()*40)}},{rep:0,an:4});
  trunk([[0,-.03,0],[0,.3,0]],.028,.018,5,.8,.98);
  const N=7,sg=9;for(let t=0;t<N;t++){const y1=lerp(.34,1,(t+1)/N),y0=lerp(.1,.86,t/N)-.02,r=lerp(.25,.05,t/(N-.4)),off=t*1.3;let pr;for(let a=0;a<=sg;a++){const q=a/sg*TAU+off,w=a%sg%2?1:.86,cx=Math.cos(q),sz=Math.sin(q),u0=a/sg*.74*(1-.0)+.0,k=lerp(.62,1,t/N),row=[V(0,y1,0,cx*.5,1,sz*.5,u0,1,k*1.1),V(cx*r*w,y0-(w<1?.018:0),sz*r*w,cx,.55,sz,u0,.02,k*.78)];if(pr)ix.push(pr[0],row[1],pr[1],pr[0],row[0],row[1]);pr=row}}
 }
 if(kind==='palm'){
  map=tex(512,256,g=>{g.clearRect(0,0,512,256);g.strokeStyle='#7d8a45';g.lineWidth=5;g.beginPath();g.moveTo(0,128);g.lineTo(372,128);g.stroke();for(let i=0;i<92;i++){const x=i*4,t=i/92,l=(118*Math.sin(Math.PI*Math.min(1,t*.86+.14))**.6)*(1-t*.25);for(const q of[-1,1]){const v=Math.random();g.strokeStyle=`hsl(${74+v*24},${34+v*14}%,${26+v*20}%)`;g.lineWidth=3.4;g.beginPath();g.moveTo(x,128);g.quadraticCurveTo(x+14,128+q*l*.5,x+30,128+q*l);g.stroke()}}
   g.fillStyle='#8a7459';g.fillRect(400,0,112,256);for(let i=0;i<256;i+=11){g.fillStyle='rgba(50,36,24,.45)';g.fillRect(400,i,112,3)}},{rep:0,an:4});
  trunk([[0,-.03,0],[.012,.2,0],[.035,.42,.005],[.07,.64,.01],[.115,.86,.014]],.03,.017,6,.8,.98);
  for(let i=0;i<13;i++){const a=i*2.4,up=rr(.1,.95),L=rr(.36,.46),ca=Math.cos(a),sa=Math.sin(a);let pr;for(let j=0;j<=4;j++){const t=j/4,x=L*t*(1-.12*t),y=.86+L*(up*t*.75-t*t*(.55+.5*up)),w=.085,tw=.35*t;const P3=(e)=>[.115+ca*x-sa*w*e,y-Math.abs(e)*w*.35-tw*.02,.014+sa*x+ca*w*e];const A=P3(-1),B=P3(1),k=lerp(.7,1.12,t),row=[V(...A,ca*.4,1,sa*.4,t*.72,0,k),V(...B,ca*.4,1,sa*.4,t*.72,1,k)];if(pr)ix.push(pr[0],row[0],pr[1],pr[1],row[0],row[1]);pr=row}}
  for(let i=0;i<5;i++){const a=i*1.3;const q=[.115+Math.cos(a)*.02,.84,.014+Math.sin(a)*.02],r=.012;const m=[V(q[0]-r,q[1]-r,q[2],-1,0,0,.85,.1,.6),V(q[0]+r,q[1]-r,q[2],1,0,0,.86,.1,.6),V(q[0],q[1]+r,q[2]+r,0,1,1,.86,.12,.6)];ix.push(...m)}
 }
 seed=S0;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(ix);
 const m=new THREE.MeshLambertMaterial({map,vertexColors:true,side:THREE.DoubleSide,alphaTest:.42,...o});m.onBeforeCompile=q=>{q.fragmentShader=q.fragmentShader.replace('#include <normal_fragment_begin>','float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')};
 return plants[kind]={g,m}}
/* many copies, grouped in map squares so what is behind you is skipped */
function scatter(geo,m,list,o={}){
 const cells={};for(const q of list)(cells[Math.floor(q.p[0]/(o.cell||190))+','+Math.floor(q.p[2]/(o.cell||190))]??=[]).push(q);
 const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),A=new THREE.Vector3(),B=new THREE.Vector3(),K=new THREE.Color();
 for(const l of Object.values(cells)){const h=new THREE.InstancedMesh(geo,m,l.length);l.forEach((q,i)=>{E.set(q.tx||0,q.r||0,q.tz||0);Q.setFromEuler(E);const s=q.s;M.compose(A.set(...q.p),Q,Array.isArray(s)?B.set(...s):B.set(s,s,s));h.setMatrixAt(i,M);if(q.c)h.setColorAt(i,K.setRGB(...q.c))});h.castShadow=o.cast!==false;h.receiveShadow=!!o.receive;h.computeBoundingSphere();G.add(h)}}
/* keep clear of every stretch of road, the apron, stands and pits */
function plantable(x,z,gap){const n=close(x,z),b=(n.side<0?P.bl:P.br)[n.i];if(n.D<b+gap)return null;const s=sd(n.i);if(blocks.some(q=>q.side===n.side&&s>q.a-6&&s<q.b+6&&n.D<q.x+3))return null;return n}
let blocks;
function forest(kind,count,o){
 const list=[],{g,m}=grow(kind);let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let i=0;i<P.n;i++){x0=Math.min(x0,P.X[i]);x1=Math.max(x1,P.X[i]);z0=Math.min(z0,P.Z[i]);z1=Math.max(z1,P.Z[i])}
 for(let k=0;k<count*9&&list.length<count;k++){const x=rr(x0-230,x1+230),z=rr(z0-230,z1+230),n=plantable(x,z,o.gap||6);if(!n||n.D>240)continue;const f=fbm(x/90+5,z/90,3);if(f<(o.dense||.48)-.16*ss(60,16,n.D))continue;const y=height(x,z,n);if(o.ok&&!o.ok(x,y,z,n))continue;
  const v=rr(.78,1.12);list.push({p:[x,y-.1,z],r:rnd()*TAU,s:rr(...o.size),c:o.tint?o.tint(v):[v*rr(.9,1.1),v,v*rr(.85,1)]})}
 scatter(g,m,list,o)}

/* ---------- grandstand: real steps, a crowd on every one of them, roof and supports; follows the bend ---------- */
function stand(d0,d1,side,x0,rows,o={}){ // the underside of the roof is lit from the ground: take the colour of the grass out of it
 const under=v=>C(T.hemi[1]).map(q=>v/Math.max(.06,q)),f=bag('flat'),w=bag('crowd'),m=bag('metal'),con=C('#b9bfc3'),dk=C('#8e969c'),st=.42,dp=.86,h0=1.3,xb=x0+rows*dp,hb=h0+rows*st,hr=hb+3.6,seats=[C('#c4202a'),C('#dfe3e6'),C('#1f4f96')];blocks.push({side,a:d0,b:d1,x:xb+3});
 for(let d=d0;d<d1-.1;d+=P.ds){const e=d+P.ds,z=Math.floor((d-d0)/P.ds)%5===0;
  f.strip(d,e,side,x0,-.6,x0,h0,con,undefined,.6);f.strip(d,e,side,x0,h0,x0+.3,h0,dk);
  for(let r=0;r<rows;r++){const a=x0+.3+r*dp,h=h0+r*st;f.strip(d,e,side,a,h-.02,a+dp,h-.02,mul(z?con:seats[Math.floor(r/Math.ceil(rows/3))%3],.72),undefined,.8);f.strip(d,e,side,a+dp,h-.02,a+dp,h+st-.02,mul(z?con:dk,.7),undefined,.6);
   if(!z){const u=hash(r*7+side,d|0)*40|0,v=(hash(r,d|0)>.5?0:.5);w.strip(d,e,side,a+.5,h-.02,a+.62,h+.98,mul([1,1,1],lerp(1.05,.66,o.roof?r/rows:0)),[u/50,v+.004,u/50+P.ds/27.5,v+.496])}}
  f.strip(d,e,side,xb+.3,hb+.9,xb+.3,-3,mul(con,.9));f.strip(d,e,side,xb+.3,hb-.1,xb+.3,hb+.9,dk);
  if(o.roof){const a=x0-1.2,hf=hr+.9;f.strip(d,e,side,a,hf+.3,xb+1,hr+.3,C('#e6eaec'));f.strip(d,e,side,xb+1,hr,a,hf,under(z?.3:.42));f.strip(d,e,side,a,hf-.55,a,hf+.45,C(o.roof));}
 }
 if(o.roof)for(let d=d0;d<=d1+.1;d+=P.ds*4){const F=spot(d,side*(xb+.1));m.box(F,-.16,.16,0,hr+.2,-.16,.16,C('#dfe4e7'));const q=spot(d,side*(xb-1));for(const[a,b]of[[0,rows*dp+.4]]){const A=F(-.07,hr-.4,-side*.1),B=F(.07,hr-.4,-side*.1),K=F(.07,hr+.75,-side*b),J=F(-.07,hr+.75,-side*b);m.quad(A,B,K,J,C('#cfd5d9'));m.quad(J,K,B,A,C('#aab2b7'))}}
 for(const[d,s]of[[d0,-1],[d1,1]])for(let r=0;r<rows;r++){const a=x0+.3+r*dp,h=h0+r*st,p=at(d,side*a,-.6),q=at(d,side*(a+dp),-.6),t=at(d,side*(a+dp),h),u=at(d,side*a,h);(s*side>0)?f.quad(q,p,u,t,con,undefined,.65):f.quad(p,q,t,u,con,undefined,.65)}
}
/* overhead structures */
function gantry(d,h,text,o={}){
 const x=o.x||HW+4.4,F=spot(d,0),f=bag('flat'),m=bag('metal'),c=C(o.col||'#e4e8ea'),dk=C('#1a2026');
 for(const s of[-1,1]){for(const[a,b]of[[-.5,-.42],[.5,-.42],[-.5,.42],[.5,.42]])m.box(F,a-.07,a+.07,0,h+1.6,s*x+b-.07,s*x+b+.07,c);for(let y=.4;y<h+1;y+=1.3)for(const b of[-.42,.42])m.box(F,-.5,.5,y,y+.07,s*x+b-.04,s*x+b+.04,c);f.box(F,-.9,.9,-.3,.35,s*x-.8,s*x+.8,C('#9da4a9'))}
 for(const a of[-.5,.5])for(const y of[h,h+1.5])m.box(F,a-.08,a+.08,y,y+.14,-x,x,c,{skip:''});for(let z=-x;z<x;z+=1.5)for(const a of[-.5,.5])m.box(F,a-.04,a+.04,h,h+1.5,z-.04,z+.04,c);
 const W=Math.min(x-1,7.4),t=tex(1024,112,g=>{g.fillStyle=o.bg||'#c4121c';g.fillRect(0,0,1024,112);g.fillStyle='#fff';for(let i=0;i<8;i++)for(let j=0;j<4;j++)if((i+j)%2){g.fillRect(i*28,j*28,28,28);g.fillRect(1024-224+i*28,j*28,28,28)}g.textAlign='center';g.textBaseline='middle';g.font='italic 900 90px '+FONT;g.fillText(text,512,60)},{rep:0});
 const q=new THREE.Mesh(new THREE.PlaneGeometry(W*2,1.62),T.night?new THREE.MeshBasicMaterial({map:t}):new THREE.MeshLambertMaterial({map:t})),p=F(-.62,h+.76,0),r=dir(d);q.position.set(...p);q.rotation.y=Math.atan2(-r.x,-r.z);G.add(q);
 const back=q.clone();back.position.set(...F(.62,h+.76,0));back.rotation.y+=Math.PI;G.add(back);f.box(F,-.58,.58,h-.05,h+1.57,-W,W,dk,{skip:''});
}
/* start lights on the gantry: five pods, switched by the race */
let pods;
function startLights(d,h){
 const F=spot(d,0),f=bag('flat');pods=[];const r=dir(d),g=new THREE.CircleGeometry(.17,20);f.box(F,-.35,.1,h-.95,h-.05,-2.6,2.6,C('#14181c'),{skip:''});
 for(let i=0;i<5;i++)for(let j=0;j<2;j++){const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:'#2a0608',toneMapped:false}));m.position.set(...F(-.37,h-.3-j*.42,(i-2)*.96));m.rotation.y=Math.atan2(-r.x,-r.z);G.add(m);pods.push(m.material)}}
const lights=(n,go)=>pods?.forEach((m,i)=>m.color.set(go?'#22ff5a':(i>>1)<n?'#ff1a1a':'#2a0608'));

/* painted start line and grid boxes */
function gridPaint(slots,mine){
 const f=new Bag(),wh=C('#eef0ee'),bl=C('#15181b'),ye=C('#ffcf1a'),q=(d0,d1,x0,x1,c,h=.012)=>f.quad(at(d0,x0,h),at(d0,x1,h),at(d1,x1,h),at(d1,x0,h),c);
 for(let i=0;i<20;i++)for(let j=0;j<2;j++)q(j*.7-.7,j*.7,-HW+i*.7,-HW+(i+1)*.7,(i+j)%2?wh:bl);
 slots.forEach((s,i)=>{const c=i===mine?ye:wh,a=s.d+2.9,w=1.35;q(a,a+.2,s.x-w,s.x+w,c);for(const e of[-1,1])q(a-1.5,a,s.x+e*w-.09,s.x+e*w+.09,c);if(i===mine){q(a-5.9,a-1.5,s.x-w-.09,s.x-w+.09,c);q(a-5.9,a-1.5,s.x+w-.09,s.x+w+.09,c);q(a-6.1,a-5.9,s.x-w,s.x+w,c)}});
 const m=f.mesh(mat.paint);m.receiveShadow=true;return m}

/* ---------- sky: painted once by the graphics card, then used as backdrop and as reflections ---------- */
const DOME=`float el=-.06+1.63*pow(vUv.y,1.5),az=vUv.x*6.2831853;vec3 D=vec3(cos(el)*cos(az),sin(el),cos(el)*sin(az));`;
function sky(R){
 const c=h=>{const k=new THREE.Color().setStyle(h,THREE.LinearSRGBColorSpace);return new THREE.Vector3(k.r,k.g,k.b)},s=new THREE.Vector3(...T.sun).normalize(),K=T.sky,rt=new THREE.WebGLRenderTarget(2048,640,{depthBuffer:false});rt.texture.wrapS=THREE.RepeatWrapping;
 const m=new THREE.ShaderMaterial({depthTest:false,uniforms:{a:{value:c(K.top)},b:{value:c(K.mid)},h:{value:c(K.hor)},s:{value:s},cov:{value:K.cov},nt:{value:T.night?1:0},o:{value:TRACKS.indexOf(T)*7.3}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`precision highp float;varying vec2 vUv;uniform vec3 a,b,h,s;uniform float cov,nt,o;
  float H(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float N(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(H(i),H(i+vec2(1,0)),f.x),mix(H(i+vec2(0,1)),H(i+vec2(1,1)),f.x),f.y);}
  float B(vec2 p){float v=0.,k=.5;for(int i=0;i<7;i++){v+=k*N(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;k*=.5;}return v;}
  void main(){${DOME}float y=max(D.y,0.);vec3 k=mix(h,b,smoothstep(0.,.26,y));k=mix(k,a,smoothstep(.16,.85,y));float q=max(dot(D,s),0.);
   if(nt<.5){k+=vec3(1.,.9,.7)*(pow(q,6.)*.10+pow(q,60.)*.22+pow(q,900.)*.9);}
   vec2 p=D.xz/(y+.13)*1.25+o;float f=B(p),e=B(p+s.xz*.16),w=smoothstep(cov,cov+.26,f)*smoothstep(.015,.14,y),l=clamp(.72+(f-e)*3.2,0.,1.);
   vec3 cl=nt>.5?mix(vec3(.06,.09,.17),vec3(.20,.24,.36),l*.6):mix(vec3(.66,.72,.79),vec3(1.),l)+vec3(.25,.18,.08)*pow(q,8.);k=mix(k,cl,w*(nt>.5?.75:.92));
   float ci=smoothstep(.5,.9,B(p*vec2(.35,1.3)+9.))*smoothstep(.05,.3,y);if(nt<.5)k=mix(k,vec3(1.),ci*.28);
   if(nt>.5){vec2 g=floor(vUv*vec2(1500.,460.));float st=step(.9975,H(g))*smoothstep(.06,.3,y)*(1.-w);k+=st*(.35+.65*H(g+3.));float mo=smoothstep(.99935,.9996,q);k=mix(k,vec3(.96,.94,.86),mo*(1.-w*.6));k+=vec3(.3,.34,.45)*pow(q,160.)*.5;k+=vec3(.34,.22,.13)*exp(-y*9.)*.55;}
   k+=(H(vUv*931.)-.5)/255.;gl_FragColor=vec4(k,1.);}`});
 const sc=new THREE.Scene(),cm=new THREE.Camera(),q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),m);q.frustumCulled=false;sc.add(q);const old=R.getRenderTarget();R.setRenderTarget(rt);R.render(sc,cm);R.setRenderTarget(old);m.dispose();
 const g=new THREE.BufferGeometry(),p=[],t=[],ix=[],nu=48,nv=20;for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const v=j/nv,el=-.06+1.63*v**1.5,az=i/nu*TAU;p.push(Math.cos(el)*Math.cos(az),Math.sin(el),Math.cos(el)*Math.sin(az));t.push(i/nu,v)}for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const k=j*(nu+1)+i;ix.push(k,k+1,k+nu+1,k+1,k+nu+2,k+nu+1)}
 g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(t,2));g.setIndex(ix);
 const mk=f=>new THREE.ShaderMaterial({side:THREE.DoubleSide,depthWrite:false,depthTest:false,fog:false,uniforms:{t:{value:rt.texture},s:{value:s}},vertexShader:'varying vec2 vUv;varying vec3 D;void main(){vUv=uv;D=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec2 vUv;varying vec3 D;uniform sampler2D t;uniform vec3 s;void main(){vec3 k=texture2D(t,vUv).rgb;${f}gl_FragColor=vec4(k,1.);}`});
 const dome=new THREE.Mesh(g,mk(''));dome.scale.setScalar(900);dome.frustumCulled=false;dome.renderOrder=-100;
 // reflections: sky in linear light, a bright sun, ground below
 const es=new THREE.Scene(),ed=new THREE.Mesh(g,mk(`k=pow(k,vec3(2.2))*${T.night?'1.6':'1.25'};float q=dot(normalize(D),s);k+=vec3(1.,.93,.8)*smoothstep(.992,.999,q)*${T.night?'1.5':'26.'};`));ed.scale.setScalar(60);es.add(ed);
 const gr=new THREE.Mesh(new THREE.CircleGeometry(60,32),new THREE.MeshBasicMaterial({color:T.id==='snow'?'#aab6c2':T.night?'#14181f':T.id==='coast'?'#6d7a78':'#4d5a40'}));gr.rotation.x=-Math.PI/2;gr.position.y=-3;es.add(gr);
 if(T.night)for(let i=0;i<26;i++){const a=i/26*TAU,b=new THREE.Mesh(new THREE.PlaneGeometry(i%3?2:5,i%3?5:2),new THREE.MeshBasicMaterial({color:new THREE.Color(['#ffd08a','#8fd6ff','#ff6aa8','#ffe6c0'][i%4]).multiplyScalar(i%3?3:6),side:2}));b.position.set(Math.cos(a)*24,2+(i*7%5)*2,Math.sin(a)*24);b.lookAt(0,2,0);es.add(b)}
 const pm=new THREE.PMREMGenerator(R),env=pm.fromScene(es,.015,.1,200);pm.dispose();q.geometry.dispose();for(const o of es.children){if(o!==ed)o.geometry.dispose();o.material.dispose()}
 return{dome,env:env.texture,rt,envRT:env}}

/* ---------- pieces for the coast, the mountain and the city ---------- */
const facing=(b,d,x,h0,h1,w,uv=[0,0,1,1],col=[1,1,1],back)=>{const F=spot(d,x);bag(b).quad(F(0,h0,-w/2),F(0,h0,w/2),F(0,h1,w/2),F(0,h1,-w/2),col,uv);if(back)bag(b).quad(F(.05,h0,w/2),F(.05,h0,-w/2),F(.05,h1,-w/2),F(.05,h1,w/2),back)};
function chevrons(){ // arrow boards on the outside of the bends
 mat.chev=new THREE[T.night?'MeshBasicMaterial':'MeshLambertMaterial']({vertexColors:true,map:tex(256,256,g=>{g.fillStyle='#14181c';g.fillRect(0,0,256,256);g.fillStyle='#ffd21f';g.fillRect(8,8,240,240);g.fillStyle='#14181c';for(const x of[34,134]){g.beginPath();g.moveTo(x,34);g.lineTo(x+48,34);g.lineTo(x+98,128);g.lineTo(x+48,222);g.lineTo(x,222);g.lineTo(x+50,128);g.fill()}},{rep:0})});
 const f=bag('flat');for(let i=0;i<P.n;i+=3){const k=P.k[i];if(Math.abs(k)<1/125||inApron(i)||(sd(i)>-220&&sd(i)<60))continue;const s=k>0?-1:1,x=s*((s<0?P.bl:P.br)[i]+.7),d=i*P.ds;facing('chev',d,x,1.15,2.45,1.3,k>0?[0,0,1,1]:[1,0,0,1],[1,1,1],[.12,.13,.14]);const F=spot(d,x);f.box(F,.02,.1,-.6,1.2,-.5,-.42,C('#6f777d'));f.box(F,.02,.1,-.6,1.2,.42,.5,C('#6f777d'))}}
function parapet(d0,d1,side,x,col,len=3.4){const f=bag('flat'),c=C(col),e=C('#c8202a');let k=0;for(let d=d0;d<d1-len;d+=len+.55,k++){if(side>0&&d+len>P.L+APRON.a-2&&d<P.L+APRON.b+2)continue;const F=(a,h,b)=>at(d+a,side*(x+b),h),B=side>0?F:(a,h,b)=>at(d+len-a,side*(x+b),h);
  f.quad(B(0,-.2,0),B(len,-.2,0),B(len,.74,.05),B(0,.74,.05),c);}}
function block(d0,d1,side,x,h,w,col,o={}){ // continuous low wall that follows the bend
 const f=bag('flat'),c=C(col);for(let d=d0;d<d1-.05;){const e=Math.min(d1,(Math.floor(d/P.ds+1e-4)+1)*P.ds),k=o.dash?(Math.floor(d/P.ds)%2?c:C(o.dash)):c;f.strip(d,e,side,x,-.3,x+.06,h,k,undefined,.62);f.strip(d,e,side,x+.06,h,x+w,h,mul(k,1.05));f.strip(d,e,side,x+w,h,x+w,-.6,mul(k,.8));d=e}
 for(const[d,t]of[[d0,-1],[d1,1]]){const p=at(d,side*x,-.3),q=at(d,side*(x+w),-.3),r=at(d,side*(x+w),h),u=at(d,side*(x+.06),h);t*side<0?f.quad(p,q,r,u,c):f.quad(q,p,u,r,c)}}
/* rock face where the road is cut into the hill */
const rock=()=>mat.rock??=new THREE.MeshLambertMaterial({vertexColors:true,flatShading:true,side:2,map:tex(512,512,(g,w,h)=>{
 g.fillStyle='#d9d5cd';g.fillRect(0,0,w,h);speck(g,w,h,.5);speck(g,w,h,.4,5);speck(g,w,h,.34,19);g.lineJoin='round';
 for(let i=0;i<80;i++){const l=[[Math.random()*w,Math.random()*h]],long=i<26;let a=long?Math.PI/2+(Math.random()-.5)*.5:Math.random()*TAU;for(let k=0;k<(long?9:5);k++){const[x,y]=l.at(-1),s=12+Math.random()*26;a+=(Math.random()-.5)*(long?.7:1.5);l.push([x+Math.cos(a)*s,y+Math.sin(a)*s])}
  for(const[o,c,q]of[[0,`rgba(38,32,26,${.3+Math.random()*.4})`,1+Math.random()*2.6],[2,'rgba(255,250,238,.22)',1.2]])for(const X of[-w,0,w])for(const Y of[-h,0,h]){g.strokeStyle=c;g.lineWidth=q;g.beginPath();for(const[x,y]of l)g.lineTo(x+X+o,y+Y+o);g.stroke()}}},{an:8})});
function cliff(d0,d1,side,x0,H){const i0=Math.round(d0/P.ds),i1=Math.round(d1/P.ds),pr=[[0,-.5],[.3,.9],[.9,2.2],[.9,3.6],[2,5],[2.3,6.6],[3.8,8.2],[6.5,9.6],[11,10.3],[18,9.6],[27,6],[36,-2]],a=C('#c2b498'),b=C('#8f8470'),g=C('#74804f');
 const m=ribbon(i0,i1,i=>{const t=Math.sin(Math.PI*clamp((i-i0)/(i1-i0),0,1))**.5,k=H/10*t*(.72+.5*fbm(i*.11,8,3)),r=pr.map(([x,h],j)=>{const n=fbm(i*.43,j*.9+3,3)-.5,n2=fbm(i*1.3+40,j*1.7,2)-.5;return[side*(x0+x*(.5+.5*t)+(j&&j<10?n*3.4+n2*2.6+(i%3?0:.7):0)),h>0?h*k+(j>1&&j<9?n2*1.7*t:0):h]});r.forEach((q,j)=>q[2]=j?r[j-1][2]+Math.hypot(q[0]-r[j-1][0],q[1]-r[j-1][1])/7:0);return side>0?r:r.reverse()},rock(),{cast:1,rep:7,col:(X,Z,Y,x,i)=>{const u=Math.abs(x)-x0,v=fbm(X*.35,Y*.5+Z*.35,3),y=Y-P.Y[wrap(i)];return mixc(mixc(b,a,v*1.2),g,ss(5.2,8.5,y+v*3))}});
 blocks.push({side,a:d0-P.L*(d0>P.L/2),b:d1-P.L*(d1>P.L/2),x:x0+20});return m}
function sea(){
 const nm=tex(256,256,g=>{const N=256,h=new Float32Array(N*N),W=[];for(let i=0;i<34;i++){const kx=Math.round((Math.random()-.5)*18),ky=Math.round((Math.random()-.5)*18);if(kx||ky)W.push([kx,ky,Math.random()*TAU,1/Math.hypot(kx,ky)])}for(let y=0;y<N;y++)for(let x=0;x<N;x++){let v=0;for(const w of W)v+=w[3]*Math.sin((w[0]*x+w[1]*y)/N*TAU+w[2]);h[y*N+x]=v}
  const m=g.createImageData(N,N);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const dx=h[y*N+(x+1)%N]-h[y*N+(x+N-1)%N],dy=h[((y+1)%N)*N+x]-h[((y+N-1)%N)*N+x],i=(y*N+x)*4,l=Math.hypot(dx,dy,.5);m.data[i]=128-dx/l*127;m.data[i+1]=128-dy/l*127;m.data[i+2]=.5/l*127+128;m.data[i+3]=255}g.putImageData(m,0,0)});nm.colorSpace=THREE.NoColorSpace;nm.repeat.set(560,560);
 const w=new THREE.Mesh(new THREE.PlaneGeometry(9000,9000),new THREE.MeshStandardMaterial({color:'#0f6a86',roughness:.16,metalness:.05,normalMap:nm,normalScale:new THREE.Vector2(.55,.55),transparent:true,opacity:.74,envMapIntensity:1}));w.rotation.x=-Math.PI/2;w.position.set(0,SEA,0);w.receiveShadow=false;G.add(w);
 // foam where the beach meets the water
 const ft=tex(256,64,g=>{g.clearRect(0,0,256,64);for(let k=0;k<3;k++)for(let x=0;x<256;x+=2){const y=18+k*15+Math.sin(x/256*TAU*(2+k)+k)*5+Math.sin(x/256*TAU*7)*2;g.fillStyle=`rgba(255,255,255,${.85-k*.25})`;g.beginPath();g.ellipse(x,y,3+Math.random()*3,1+Math.random()*(5-k),0,0,7);g.fill()}}),fm=new THREE.MeshBasicMaterial({map:ft,transparent:true,depthWrite:false,side:2,opacity:.9}),p=[],t=[],ix=[];let prev=null;
 for(let i=0;i<=P.n;i++){const d=i*P.ds;let D=0;for(let q=13;q<130;q+=1.5){const[X,,Z]=at(d,-q);if(height(X,Z,{i:wrap(i),D:q,side:-1})<SEA){D=q;break}}if(!D||P.Y[wrap(i)]>6){prev=null;continue}const a=at(d,-D+2.5),b=at(d,-D-5);p.push(a[0],SEA+.05,a[2],b[0],SEA+.05,b[2]);t.push(d/22,0,d/22,1);const k=p.length/3-2;if(prev!==null)ix.push(prev,k,prev+1,prev+1,k,k+1);prev=k}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(t,2));g.setIndex(ix);const f=new THREE.Mesh(g,fm);f.renderOrder=2;G.add(f);
 ticks.push(c=>{nm.offset.set(c*.011,c*.017);ft.offset.y=Math.sin(c*.55)*.13;fm.opacity=.62+.25*Math.sin(c*.55+1)})}
let ticks=[];
const geo=(...parts)=>{ // merge small coloured primitives: [geometry, colour, x,y,z, rx,ry,rz]
 const p=[],n=[],c=[],ix=[];for(const[g,col,x=0,y=0,z=0,a=0,b=0,e=0]of parts){const q=g.clone();q.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(a,b,e)).setPosition(x,y,z));const k=p.length/3,A=q.attributes.position,N=q.attributes.normal,K=C(col);for(let i=0;i<A.count;i++){p.push(A.getX(i),A.getY(i),A.getZ(i));n.push(N.getX(i),N.getY(i),N.getZ(i));c.push(...K)}const I=q.index;if(I)for(let i=0;i<I.count;i++)ix.push(k+I.getX(i));else for(let i=0;i<A.count;i++)ix.push(k+i);q.dispose();g.dispose()}
 const o=new THREE.BufferGeometry();o.setAttribute('position',new THREE.Float32BufferAttribute(p,3));o.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));o.setAttribute('color',new THREE.Float32BufferAttribute(c,3));o.setIndex(ix);return o};
function house(X,Z,w,l,h,wall,roof,o={}){ // gabled house with windows
 const y=height(X,Z)-.2,yaw=o.yaw??rnd()*TAU,F=free(X,y,Z),K=free(X,Z,y,yaw),f=bag('flat'),W=C(wall),R0=C(roof),hw=w/2,hl=l/2,rf=h+w*(o.pitch||.32),e=.5;f.box(K,-hl,hl,-2.5,h,-hw,hw,W,{ao:.8});
 for(const s of[-1,1]){const a=K(s*hl,h,-hw),b=K(s*hl,h,hw),c=K(s*hl,rf,0);s>0?f.quad(b,a,c,c,W):f.quad(a,b,c,c,W)}
 for(const s of[-1,1]){const a=K(-hl-e,h-.22,s*(hw+e)),b=K(hl+e,h-.22,s*(hw+e)),c=K(hl+e,rf+.12,0),d=K(-hl-e,rf+.12,0);s>0?f.quad(a,b,c,d,R0):f.quad(b,a,d,c,R0);if(o.snow){const u=.42,A=K(-hl-e,h-.22+u,s*(hw+e)),B=K(hl+e,h-.22+u,s*(hw+e)),Q=K(hl+e,rf+.12+u,0),D=K(-hl-e,rf+.12+u,0);s>0?f.quad(A,B,Q,D,C('#f3f7fb')):f.quad(B,A,D,Q,C('#f3f7fb'));s>0?f.quad(a,b,B,A,C('#dfe9f2')):f.quad(b,a,A,B,C('#dfe9f2'))}else{const A=K(-hl-e,h-.4,s*(hw+e)),B=K(hl+e,h-.4,s*(hw+e));s>0?f.quad(A,B,b,a,mul(R0,.6)):f.quad(B,A,a,b,mul(R0,.6))}}
 const g=bag(o.lit?'lit':'glass'),wc=C(o.lit?'#ffd58a':'#3b5566');for(const s of[-1,1])for(let q=-hl+1.1;q<hl-1;q+=2.3){const a=K(q,1,s*(hw+.03)),b=K(q+1.1,1,s*(hw+.03)),c=K(q+1.1,2.3,s*(hw+.03)),d=K(q,2.3,s*(hw+.03));s>0?g.quad(a,b,c,d,wc):g.quad(b,a,d,c,wc)}
 if(o.chimney)f.box(K,hl*.4,hl*.4+.7,h,rf+1,-hw*.5,-hw*.5+.7,C('#8a6a58'))}
function lighthouse(d,x){const[X,,Z]=at(d,x),c=new THREE.Mesh(geo([new THREE.ConeGeometry(19,20,9,3),'#8b8478',0,0,0],[new THREE.DodecahedronGeometry(8,0),'#7d766b',11,-2,6],[new THREE.DodecahedronGeometry(7,0),'#948c7e',-11,-2,-4]),new THREE.MeshLambertMaterial({vertexColors:true,flatShading:true}));c.position.set(X,1,Z);c.castShadow=true;G.add(c);
 const p=[];for(let i=0;i<6;i++)p.push([new THREE.CylinderGeometry(lerp(2.5,1.75,(i+1)/6),lerp(2.5,1.75,i/6),3,20),i%2?'#c8323a':'#f4f4f0',0,8.5+i*3,0]);p.push([new THREE.CylinderGeometry(2.7,2.7,.35,20),'#3a4148',0,25.2,0],[new THREE.CylinderGeometry(1.2,1.2,2.2,12),'#fff3c0',0,26.4,0],[new THREE.ConeGeometry(1.9,1.7,16),'#c8323a',0,28.3,0]);const m=new THREE.Mesh(geo(...p),mat.flat);m.position.set(X,1,Z);m.castShadow=true;G.add(m)}
function sails(list){const g=geo([new THREE.SphereGeometry(1,10,6,0,TAU,Math.PI/2,Math.PI/2),'#f4f5f3',0,.5,0],[new THREE.CylinderGeometry(.06,.06,9,5),'#8d9499',.3,4.8,0]),q=g.attributes.position;for(let i=0;i<q.count;i++)if(q.getY(i)<.51)q.setXYZ(i,q.getX(i)*4,q.getY(i)*.9+.1,q.getZ(i)*1.25);
 const s=new THREE.BufferGeometry();s.setAttribute('position',new THREE.Float32BufferAttribute([.2,1.2,0,.2,9,0,-3.6,1.4,.5,.45,8,0,.45,1,0,3.6,1,.35],3));s.setAttribute('normal',new THREE.Float32BufferAttribute([0,.3,1,0,.3,1,0,.3,1,0,.3,1,0,.3,1,0,.3,1],3));s.setIndex([0,1,2,3,4,5]);const l=list.map(([x,z,r,k])=>({p:[x,SEA-.2,z],r,s:k,c:[1,1,1]}));scatter(g,mat.flat,l,{cell:5000});scatter(s,new THREE.MeshLambertMaterial({color:'#fbfaf4',side:2}),l,{cell:5000})}
/* open gallery: roof, back wall and columns, with daylight between them */
function gallery(){
 const{a,b}=GAL,f=bag('flat'),con=C('#a9b0b6'),sn=C('#f1f5fa'),xl=-(HW+3),xr=HW+3.2,l=bag('lit');
 for(let d=a;d<b-.1;d+=P.ds){const e=Math.min(b,d+P.ds),q=(A,B,c,lo)=>f.quad(at(d,A[0],A[1]),at(d,B[0],B[1]),at(e,B[0],B[1]),at(e,A[0],A[1]),c,undefined,lo);
  q([xr,-.3],[xr,6.9],mul(con,.82));q([xr,6.9],[xl-.6,6.2],mul(con,.7));q([xl-.6,7.3],[xl-.6,7.95],sn);q([xl-.6,6.2],[xl-.6,7.3],con);q([xl-.6,7.95],[xr,8.5],sn);q([xr,8.5],[xr+10,11.5],sn);q([xr+10,11.5],[xr+24,14],sn);q([xr+24,14],[xr+40,6],sn);q([HW+1,.3],[xr,.9],sn);q([xl,-.3],[xl,.9],con);q([xl,.9],[xl-.5,.9],con);q([xl-.5,.9],[xl-.5,-.6],con)}
 for(let d=a+1;d<b;d+=6){const F=spot(d,xl-.1);f.box(F,-.42,.42,.8,6.4,-.42,.42,con);f.box(spot(d,0),-.3,.3,6.05,6.5,xl,xr,mul(con,.9),{skip:'t'})}
 for(let d=a+4;d<b-3;d+=12){const F=spot(d,2.5);l.quad(F(0,6.4,.5),F(0,6.4,-.5),F(3,6.4,-.5),F(3,6.4,.5),C('#fff0c8'))}
 for(const[d,s]of[[a,-1],[b,1]]){const v=(x,h)=>at(d,x,h),q=(p0,p1,p2,p3,c)=>s<0?f.quad(p0,p1,p2,p3,c):f.quad(p1,p0,p3,p2,c);q(v(xr,-1),v(xr+10,-1),v(xr+10,11.5),v(xr,8.5),C('#8f9aa4'));q(v(xr+10,-1),v(xr+24,-1),v(xr+24,14),v(xr+10,11.5),C('#dfe8f0'));q(v(xr+24,-1),v(xr+40,-1),v(xr+40,6),v(xr+24,14),sn);q(v(xl-.6,6.2),v(xr,6.9),v(xr,8.5),v(xl-.6,7.95),con)}
 for(const[d,s]of[[a,-1],[b,1]])for(let i=0;i<9;i++){const h=.9+i*.66,q=[at(d+s*.03,xr,h),at(d+s*.03,xr+.9,h+.3),at(d+s*.03,xr+.9,h+.96),at(d+s*.03,xr,h+.66)],c=C(i%2?'#f4f6f8':'#e0661a');s<0?f.quad(...q,c):f.quad(q[1],q[0],q[3],q[2],c)}
 const t=tex(1024,128,g=>{g.fillStyle='#1c5a3c';g.fillRect(0,0,1024,128);g.strokeStyle='#fff';g.lineWidth=5;g.strokeRect(8,8,1008,112);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.font='900 84px '+FONT;g.fillText('高山明隧道　減速慢行',512,67)},{rep:0}),r=dir(a),p=new THREE.Mesh(new THREE.PlaneGeometry(9,1.12),new THREE.MeshLambertMaterial({map:t}));p.position.set(...at(a-.5,-1,7.12));p.rotation.y=Math.atan2(-r.x,-r.z);G.add(p);
 blocks.push({side:1,a:a>P.L/2?a-P.L:a,b:b>P.L/2?b-P.L:b,x:56})}
/* ---------- night city ---------- */
const SIGNS=[['夜市','#ff3d5a'],['茶飲','#18b6a8'],['牛肉麵','#ff8a1f'],['書店','#3d7bff'],['火鍋','#ff2f3f'],['咖啡','#c98b4a'],['旅館','#b04dff'],['麵包','#ffb52e']];
function cityMats(){
 const win=(f)=>new THREE.MeshBasicMaterial({vertexColors:true,map:tex(512,512,f)}),W=['#ffdf9e','#ffc978','#fff0cf','#bfe3ff'];
 mat.fa=win(g=>{g.fillStyle='#16233a';g.fillRect(0,0,512,512);for(let y=0;y<4;y++)for(let x=0;x<8;x++){const l=g.createLinearGradient(0,y*128,0,y*128+128),on=Math.random()<.34;l.addColorStop(0,on?W[Math.random()*4|0]:'#22385a');l.addColorStop(1,on?'#b98f55':'#182943');g.fillStyle=l;g.globalAlpha=on?.55+Math.random()*.45:1;g.fillRect(x*64+3,y*128+12,58,104);g.globalAlpha=1;if(on&&Math.random()<.6){g.fillStyle='rgba(20,24,34,.5)';g.fillRect(x*64+8+Math.random()*30,y*128+76,14,40)}}g.fillStyle='#0c1524';for(let y=0;y<4;y++)g.fillRect(0,y*128+118,512,10)});
 mat.fb=win(g=>{g.fillStyle='#3b3f4b';g.fillRect(0,0,512,512);speck(g,512,512,.25);for(let y=0;y<4;y++)for(let x=0;x<5;x++){const X=x*102+14,Y=y*128+22,on=Math.random()<.4;g.fillStyle='#22252e';g.fillRect(X-4,Y-4,82,76);g.fillStyle=on?W[Math.random()*3|0]:'#141a26';g.fillRect(X,Y,74,68);if(on){g.fillStyle='rgba(150,80,40,.35)';g.fillRect(X,Y,20,68);g.fillRect(X+54,Y,20,68)}g.fillStyle='#2b2f39';g.fillRect(X+35,Y,4,68);g.fillStyle='#565b68';g.fillRect(X-8,Y+72,90,9);if(Math.random()<.5){g.fillStyle='#7c828e';g.fillRect(X+16,Y+84,30,18)}}});
 mat.fc=win(g=>{g.fillStyle='#262a33';g.fillRect(0,0,512,512);for(let y=0;y<4;y++){const Y=y*128+30;g.fillStyle='#0f1724';g.fillRect(0,Y,512,66);let x=0;while(x<512){const w=40+Math.random()*90;if(Math.random()<.55){g.fillStyle=Math.random()<.5?'#d7ecff':'#ffe6b5';g.globalAlpha=.5+Math.random()*.45;g.fillRect(x,Y+4,w-4,56);g.globalAlpha=1}x+=w}g.fillStyle='#3d434f';g.fillRect(0,Y+66,512,10)}});
 mat.shop=new THREE.MeshBasicMaterial({vertexColors:true,map:tex(2048,256,g=>{const N=['茶飲','牛肉麵','書店','便當','麵包','眼鏡','火鍋','咖啡'],B=['#0f9c8f','#e07a1a','#2f66d8','#d8a21a','#c9843c','#2c8fd0','#d4232f','#7a5232'];for(let i=0;i<8;i++){const x=i*256;g.fillStyle='#171a20';g.fillRect(x,0,256,256);const l=g.createLinearGradient(0,90,0,250);l.addColorStop(0,'#fff3d2');l.addColorStop(1,'#d9a862');g.fillStyle=l;g.fillRect(x+12,92,232,158);g.fillStyle='rgba(70,44,22,.55)';for(let k=0;k<7;k++)g.fillRect(x+18+k*32,150+Math.random()*50,20,100);g.fillStyle='rgba(25,28,34,.9)';for(const q of[12,124,240])g.fillRect(x+q,92,5,158);g.fillStyle=B[i];g.fillRect(x+6,14,244,70);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.font='900 52px '+FONT;g.fillText(N[i],x+128,52)}})});
 mat.sign=new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false,map:tex(1024,512,g=>{SIGNS.forEach(([t,c],i)=>{const x=i*128;g.fillStyle='#0c0e14';g.fillRect(x,0,128,512);g.fillStyle=c;g.fillRect(x+8,8,112,496);g.fillStyle='rgba(0,0,0,.28)';g.fillRect(x+16,16,96,480);g.strokeStyle='#fff';g.lineWidth=4;g.strokeRect(x+18,18,92,476);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.font='900 84px '+FONT;const k=[...t];k.forEach((q,j)=>g.fillText(q,x+64,256+(j-(k.length-1)/2)*(k.length>2?140:190)))})},{rep:0})});
 const gl=tex(128,128,g=>{const r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.35,'rgba(255,255,255,.42)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,128,128)},{rep:0});
 mat.pool=new THREE.MeshBasicMaterial({vertexColors:true,map:gl,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,fog:false});mat.glow=new THREE.PointsMaterial({map:gl,size:5,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexColors:true,toneMapped:false,fog:false})}
function tower(F,l,w,h,style,o={}){const b=bag(style),H=16,t=o.tint||[1,1,1],lo=mul(t,1.25),uo=rnd()*8|0,vo=rnd()*4|0,q=(A,B,len)=>{const y=o.base||0;b.quad(F(A[0],y,A[1]),F(B[0],y,B[1]),F(B[0],h,B[1]),F(A[0],h,A[1]),t,[uo/8,vo/4,uo/8+Math.max(1,Math.round(len/4))/4,vo/4+Math.round(h/4)/4],1.3)};
 q([-l/2,w/2],[l/2,w/2],l);q([l/2,-w/2],[-l/2,-w/2],l);q([l/2,w/2],[l/2,-w/2],w);q([-l/2,-w/2],[-l/2,w/2],w);const f=bag('flat');f.quad(F(-l/2,h,-w/2),F(-l/2,h,w/2),F(l/2,h,w/2),F(l/2,h,-w/2),C('#2a303a'));
 if(!o.plain){f.box(F,-l*.2,l*.15,h,h+2.6,-w*.2,w*.2,C('#333a45'));if(h>50)bag('lit').box(F,-.25,.25,h+8,h+8.5,-.25,.25,C('#ff3b30'));if(h>50)f.box(F,-.12,.12,h,h+8,-.12,.12,C('#59636f'))}}
function city(){
 cityMats();const f=bag('flat'),L=P.L,lit=bag('lit'),side=[[-1],[1]],pools=bag('pool'),pts=[],pc=[];
 for(const s of[-1,1]){ // kerb, pavement
  const rows=i=>{const r=[[HW-.02,-.004],[HW+.3,-.004],[HW+.3,.15],[HW+.55,.15],[10.4,.15],[17.5,.15],[28,.12],[34,-3]].map(([x,h])=>[s*x,h]);return s>0?r:r.reverse()},col=(X,Z,Y,x)=>{const a=Math.abs(x);return a<HW+.6?C('#8d949c'):mul(C('#68717c'),.9+.25*fbm(X*.2,Z*.2,3))};
  if(s<0)ribbon(0,P.n,rows,mat.ground,{world:7,col});else{ribbon(0,Math.round((L+APRON.a)/P.ds),rows,mat.ground,{world:7,col});ribbon(Math.round((L+APRON.b)/P.ds),P.n,rows,mat.ground,{world:7,col})}
  const R0=s<0?[[0,L]]:[[0,L+APRON.a-2],[L+APRON.b+2,L]];for(const[a,b]of R0){block(a,b,s,10,.95,.5,'#8b939d',{dash:'#9aa2ab'});for(let d=a;d<b-.1;d+=P.ds){const e=Math.min(b,d+P.ds);lit.strip(d,e,s,9.985,.78,9.99,.86,C(Math.floor(d/P.ds)%2?'#ff4a3a':'#ffe9c8'))}}}
 // buildings along the street
 const ok=(X,Z,r)=>{const n=close(X,Z);return n.D>r},pal=[[1,1,1],[.8,.9,1.15],[1.1,.95,.85],[.9,1,1.05]];
 for(const s of[-1,1]){let d=6,k=0;while(d<L-8){const l=rr(15,30),i=wrap(Math.round((d+l/2)/P.ds)),kk=P.k[i]*s,w=rr(17,25),m=sd(i);if(kk>1/90){d+=6;continue} // no room on the inside of a tight bend
   if(s>0&&m>-205&&m<-45){d+=10;continue}
   const x0=rr(17.6,19.5),F=spot(d+l/2,s*(x0+w/2)),h=Math.round(lerp(16,rnd()<.25?76:42,rnd())/4)*4,st=['fa','fb','fc','fb'][k%4];tower(F,l,w,h,st,{tint:pal[k%4],base:4.6});
   const z=-s*w/2,A=F(-s*-l/2,0,z),sh=bag('shop'),u=(rnd()*8|0)/8,e=u+Math.max(1,Math.round(l/8))/8,a=s>0?F(-l/2,.1,z):F(l/2,.1,z);// shop fronts face the road
   const p0=s>0?[l/2,-l/2]:[-l/2,l/2];sh.quad(F(s>0?p0[0]:p0[0],.1,z),F(p0[1],.1,z),F(p0[1],4.6,z),F(p0[0],4.6,z),[1,1,1],[u,0,e,1]);f.box(F,-l/2,l/2,0,4.6,Math.min(z,-z)+.05,Math.max(z,-z)-.05,C('#1d222b'));
   if(k%2===0&&h>18){const q=(k*5+(s>0?3:0))%8,sg=bag('sign'),xx=rr(-l/3,l/3),y0=6.5,y1=12.8,zz=z-s*.3,z2=z-s*1.9,u0=q/8+.002,u1=u0+.121;sg.quad(F(xx,y0,Math.min(zz,z2)),F(xx,y0,Math.max(zz,z2)),F(xx,y1,Math.max(zz,z2)),F(xx,y1,Math.min(zz,z2)),[1,1,1],[u0,0,u1,1]);sg.quad(F(xx+.3,y0,Math.max(zz,z2)),F(xx+.3,y0,Math.min(zz,z2)),F(xx+.3,y1,Math.min(zz,z2)),F(xx+.3,y1,Math.max(zz,z2)),[1,1,1],[u0,0,u1,1]);const pz=at(d+l/2+xx*1,s*9.2);
    const cc=C(SIGNS[q][1]),PF=spot(d+l/2+xx,s*7.5);pools.quad(PF(-7,.03,-5),PF(-7,.03,5),PF(7,.03,5),PF(7,.03,-5),mul(cc,.16));pts.push(F(xx,9.6,z2));pc.push(mul(cc,.55))}
   d+=l+rr(.5,3.5);k++}}
 // blocks behind and a skyline further out
 for(let i=0;i<520;i++){const X=rr(-640,560),Z=rr(-170,720);if(!ok(X,Z,62))continue;const l=rr(16,30),w=rr(16,30),h=Math.round(rr(20,rnd()<.22?120:62)/4)*4;tower(free(X,Z,-.5,Math.round(rnd()*3)*.05),l,w,h,['fa','fc','fb'][i%3],{tint:mul(pal[i%4],.8)})}
 for(let i=0;i<190;i++){const a=rnd()*TAU,r=rr(620,1250),X=-60+Math.cos(a)*r*1.15,Z=270+Math.sin(a)*r,h=Math.round(rr(40,190)/4)*4,w=rr(24,46);tower(free(X,Z,-4,rnd()),w,w,h,['fa','fc'][i%2],{tint:mul(pal[i%4],.75),plain:i%3})}
 {const X=620,Z=-330,g=bag('lit'),K=free(X,Z,0,.4);tower(K,46,46,64,'fa',{plain:1});for(let i=0;i<8;i++){const y=64+i*25,a=15,b=20;const q=(p,r,c)=>bag('fa').quad(K(p[0]*a,y,p[1]*a),K(r[0]*a,y,r[1]*a),K(r[0]*b,y+24,r[1]*b),K(p[0]*b,y+24,p[1]*b),[.95,1.15,1.1],[0,0,2,1.5]);q([-1,1],[1,1]);q([1,-1],[-1,-1]);q([1,1],[1,-1]);q([-1,-1],[-1,1]);g.box(K,-b-.4,b+.4,y+24,y+25,-b-.4,b+.4,C('#6ff0c8'),{skip:''})}bag('flat').box(K,-5,5,264,290,-5,5,C('#3a4a5a'));g.box(K,-.8,.8,290,330,-.8,.8,C('#8ff7d8'))}
 // street lamps with pools of light
 for(const s of[-1,1])for(let d=s<0?10:24;d<L-8;d+=28){const i=wrap(Math.round(d/P.ds));if(s>0&&inApron(i))continue;const F=spot(d,s*11.2),c=C('#4c5662'),n=-s;f.box(F,-.09,.09,0,8.4,-.09,.09,c);f.box(F,-.06,.06,8.3,8.45,Math.min(0,n*4.4),Math.max(0,n*4.4),c,{skip:''});lit.box(F,-.22,.22,8.16,8.3,Math.min(n*3.2,n*4.6),Math.max(n*3.2,n*4.6),C('#ffe3ac'),{skip:''});
  const a=C('#ffcf8a');pools.quad(F(-11,.02-.15,n*-1.5),F(-11,.02-.15,n*12.5),F(11,.02-.15,n*12.5),F(11,.02-.15,n*-1.5),mul(a,.5));if(s>0)pools.quad(F(11,.03-.15,n*-1.5),F(11,.03-.15,n*12.5),F(-11,.03-.15,n*12.5),F(-11,.03-.15,n*-1.5),mul(a,.5));pts.push(F(0,8.15,n*3.9));pc.push(mul(a,.9))}
 // elevated road across the bottom straight, with traffic lights moving on it
 const D=1320,K=spot(D,0,Math.PI/2),c2=C('#6a727c'),dk=C('#474e58');for(let a=-170;a<170;a+=10){f.box(K,a,a+10,9,10.6,-6,6,c2,{skip:'',u:dk});f.box(K,a,a+10,10.6,11.6,-6.2,-5.9,c2);f.box(K,a,a+10,10.6,11.6,5.9,6.2,c2);lit.box(K,a+1,a+9,10.9,11,-6.26,-6.2,C('#58c8ff'),{skip:'rtub'});lit.box(K,a+1,a+9,10.9,11,6.2,6.26,C('#58c8ff'),{skip:'ltub'})}
 for(const a of[-150,-118,-86,-54,-21,21,54,86,118,150]){f.box(K,a-1.3,a+1.3,-.5,9,-1.6,1.6,c2);f.box(K,a-1.3,a+1.3,7.6,9,-5,5,c2,{skip:''})}
 const mv=new THREE.BufferGeometry(),mp=new Float32Array(36*3),mc=new Float32Array(36*3);for(let i=0;i<36;i++){const q=i%2?C('#ff3a28'):C('#fff2cf');mc.set(mul(q,.8),i*3)}mv.setAttribute('position',new THREE.BufferAttribute(mp,3));mv.setAttribute('color',new THREE.BufferAttribute(mc,3));const mo=new THREE.Points(mv,new THREE.PointsMaterial({...{map:mat.glow.map,size:1.7,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexColors:true,toneMapped:false}}));mo.frustumCulled=false;G.add(mo);
 ticks.push(t=>{for(let i=0;i<36;i++){const r=i%2,v=((i*37.7+t*(15+i%5))%340)-170;mp.set(K(r?v:-v,12,r?-3:3),i*3)}mv.attributes.position.needsUpdate=true});
 const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.Float32BufferAttribute(pts.flat(),3));pg.setAttribute('color',new THREE.Float32BufferAttribute(pc.flat(),3));const gp=new THREE.Points(pg,mat.glow);gp.frustumCulled=false;G.add(gp)}

/* ---------- venues ---------- */
const VENUE={
 coast(){
  const L=P.L;blocks.push({side:1,a:-190,b:-50,x:40});sea();kerbsOff();block(0,L,-1,(P.bl[0]),.72,.42,'#eceae2',{dash:'#d9d6cb'});armco(0,L+APRON.a-4,1,10);armco(L+APRON.b+4,L,1,10);armco(APRON.a-4,APRON.b+4,1,APRON.w);
  cliff(470,700,1,12.5,13);cliff(900,1010,1,12.5,8);cliff(1230,1350,1,12.5,12);chevrons();
  const pal=[];for(let d=6;d<L;d+=13){const i=wrap(Math.round(d/P.ds)),y=P.Y[i];for(const s of[-1,1]){const m=sd(i);if(s>0&&(m>-195&&m<-45))continue;if(s<0&&y>7)continue;if(s>0&&blocks.some(b=>b.side===1&&m>b.a-4&&m<b.b+4))continue;const q=at(d+rr(-3,3),s*rr(12.6,15.5),-.15);pal.push({p:q,r:rnd()*TAU,s:rr(8.5,12.5),c:[1,1,1].map(()=>rr(.9,1.1))})}}
  {const{g,m}=grow('palm');scatter(g,m,pal)}
  const um=[],uc=['#e0443c','#f4f3ea','#2f7fc4','#f0b232'];for(let i=0;i<90;i++){const d=rr(-330,210),x=-rr(19,44),p=at(d,x),h=height(p[0],p[2]);if(h<-1)continue;um.push({p:[p[0],h-.1,p[2]],r:rnd()*6,tz:rr(-.14,.14),s:rr(.9,1.1),c:C(uc[i%4])})}
  {const g=geo([new THREE.ConeGeometry(1.6,.62,8,1,true),'#ffffff',0,2.35,0],[new THREE.CylinderGeometry(.035,.035,2.4,5),'#d9d9d4',0,1.2,0],[new THREE.BoxGeometry(1.9,.16,.62),'#f2efe4',.2,.34,1],[new THREE.BoxGeometry(.7,.14,.62),'#f2efe4',-.95,.58,1,0,0,-.7]);scatter(g,new THREE.MeshLambertMaterial({vertexColors:true,side:2}),um,{cell:400})}
  sails([[120,-190,.4,1.1],[260,-300,1.2,1.3],[-60,-260,2.2,1.2],[420,-210,.2,1.5],[560,60,2.6,1.3],[620,260,1.5,1.5],[-240,-330,.9,1.4],[40,-420,1.9,1.7],[330,-520,.6,1.9],[540,430,.8,1.3]]);lighthouse(452,-44);
  let k=0;for(let i=0;i<400&&k<34;i++){const x=rr(-330,330),z=rr(60,400),n=plantable(x,z,16);if(!n||n.side<0||n.D>110)continue;const y=height(x,z,n),sl=Math.abs(height(x+6,z)-y);if(sl>3)continue;house(x,z,rr(7,9),rr(9,13),rr(3.4,6.4),['#f6f4ee','#f3ead8','#f8f7f3'][k%3],['#2f6fb0','#c2633f','#c2633f'][k%3],{pitch:.24});k++}
  forest('tree',760,{size:[4.2,8],gap:5,dense:.36,ok:(x,y)=>y>1.2});forest('bush',900,{size:[1.3,3],gap:2.5,dense:.22,cast:false,ok:(x,y)=>y>.2});boardsFor([[240,-1],[760,1],[1180,1],[1700,-1]]);
 },
 snow(){
  const L=P.L;blocks.push({side:1,a:-190,b:-50,x:42});gallery();chevrons();
  for(const[a,b,s]of[[0,GAL.a-2,-1],[GAL.b+2,L,-1],[0,GAL.a-2,1],[GAL.b+2,L+APRON.a-4,1],[L+APRON.b+4,L,1]])armco(a,b,s,9.6);armco(APRON.a-4,APRON.b+4,1,APRON.w);
  // ploughed snow beside the road
  const bankRow=(s,i)=>{const n=fbm(i*.33,s*5,3),h=.34+n*.62;const r=[[HW+.5,-.05],[HW+.85,h*.62],[HW+1.35,h],[HW+1.9,h*.86],[HW+2.5,-.1]].map(([x,y])=>[s*(x+(n-.5)*.5),y]);return s>0?r:r.reverse()},sm=new THREE.MeshLambertMaterial({color:'#f2f6fb'});
  for(const[a,b,s]of[[0,GAL.a,-1],[GAL.b,L,-1],[0,GAL.a,1],[GAL.b,L+APRON.a,1],[L+APRON.b,L,1]])ribbon(Math.ceil(a/P.ds),Math.floor(b/P.ds),i=>bankRow(s,i),sm,{cast:0});
  const f=bag('flat');for(const s of[-1,1])for(let d=0;d<L;d+=20){const i=wrap(Math.round(d/P.ds));if((s>0&&inApron(i))||(d>GAL.a-4&&d<GAL.b+4))continue;const F=spot(d,s*(HW+2.75));f.box(F,-.045,.045,0,1.9,-.045,.045,C('#e8691c'));f.box(F,-.05,.05,1.3,1.6,-.05,.05,C('#f4f6f8'))}
  let k=0;for(let i=0;i<500&&k<22;i++){const x=rr(-330,380),z=rr(-70,470),n=plantable(x,z,15);if(!n||n.D>90)continue;const y=height(x,z,n);if(Math.abs(height(x+6,z)-y)>2.6||Math.abs(height(x,z+6)-y)>2.6)continue;house(x,z,rr(7,9),rr(9,13),rr(3.2,4.6),['#7a5a42','#8c6a4c','#6a4d3a'][k%3],'#5a4436',{snow:1,lit:1,pitch:.5,chimney:1});k++}
  forest('pine',1500,{size:[8,16],gap:4.5,dense:.4});
  const rk=new THREE.DodecahedronGeometry(1,1),q=rk.attributes.position,cc=[];for(let i=0;i<q.count;i++){const n=1+.35*(vn(q.getX(i)*2+9,q.getY(i)*2+q.getZ(i)*3)-.5);q.setXYZ(i,q.getX(i)*n,q.getY(i)*n*.75,q.getZ(i)*n)}rk.computeVertexNormals();for(let i=0;i<q.count;i++)cc.push(...(rk.attributes.normal.getY(i)>.35?C('#f1f5fa'):C('#68727c')));rk.setAttribute('color',new THREE.Float32BufferAttribute(cc,3));
  const rl=[];for(let i=0;i<700&&rl.length<150;i++){const x=rr(-420,470),z=rr(-90,560),n=plantable(x,z,4);if(n&&n.D<70)rl.push({p:[x,height(x,z,n)-.2,z],r:rnd()*6,s:rr(.8,3.4),c:[1,1,1]})}scatter(rk,new THREE.MeshLambertMaterial({vertexColors:true}),rl);
  boardsFor([[250,-1],[980,1],[1560,1],[2000,-1]]);
 },
 city(){city();chevrons();masts([[-180,1],[-66,1]]);wheelRide(330,-170);
  const tr=[];for(const s of[-1,1])for(let d=17;d<P.L-6;d+=14){const i=wrap(Math.round(d/P.ds));if(s>0&&sd(i)>-200&&sd(i)<-40)continue;tr.push({p:at(d,s*13.6,.1),r:rnd()*6,s:rr(5,6.6),c:[1.15,1.2,.95]})}const{g,m}=grow('tree');scatter(g,m,tr,{cast:false})},
 gp(){
  blocks.push({side:1,a:-190,b:170,x:46});
  kerbs();gravel();tyres();
  const n=P.n,L=P.L,bl=i=>P.bl[i],br=i=>P.br[i];
  armco(0,L,-1,bl);armco(156,L+APRON.a-4,1,br);armco(APRON.a-4,APRON.b+4,1,APRON.w);
  const near=(i,s)=>((s<0?P.bl:P.br)[i]-T.edge)>1.5;for(const s of[-1,1]){let a=null;for(let i=40;i<=n-45;i++){const y=near(i,s)&&i<n-45;if(y&&a===null)a=i;if(!y&&a!==null){fence(a*P.ds,i*P.ds,s,s<0?bl:br);a=null}}}
  // main straight: grandstand on the left, pit wall, pit lane and pit building on the right
  stand(-128,148,-1,16.4,20,{roof:'#c4121c'});fence(-150,168,-1,bl);
  pits();
  stand(430,540,-1,23,11);stand(1020,1130,-1,23,12,{roof:'#1f4f96'});stand(1660,1750,-1,23,11);
  // boards on the barriers
  const A=bag('ads'),w=[1,1,1];const run=(a,b,s,x,k0)=>{let k=k0;for(let d=a;d<b-5;d+=6.2,k++){const i=wrap(Math.round(d/P.ds));A.strip(d,d+6,s,(typeof x==='function'?x(i):x)-.14,.06,(typeof x==='function'?x(i):x)-.14,1.04,w,ad((k*5)%16))}};
  run(-150,160,-1,bl,0);run(560,660,1,br,2);run(900,1000,1,br,4);run(1180,1620,-1,bl,1);run(1260,1560,1,br,6);run(1960,2060,1,br,0);
  // braking boards, marshal posts, bridge, big wheel
  const f=bag('flat');let prev=0;for(let i=0;i<n;i++){const c=Math.abs(P.k[i])>1/120;if(c&&!prev&&i>50){const s=P.k[i]>0?-1:1;for(const m of[50,100,150]){const d=i*P.ds-m-10,F=spot(d,s*(HW+2.6));f.box(F,-.04,.04,0,1,-.05,.05,C('#555c61'));boardNo(d,s*(HW+2.6),m)}}prev=c}
  for(let d=330;d<L-260;d+=330){const i=wrap(Math.round(d/P.ds)),s=P.k[i]>0?1:-1,x=(s<0?P.bl:P.br)[i]+1.6,F=spot(d,s*x);for(const[a,b]of[[-.9,-.9],[.9,-.9],[-.9,.9],[.9,.9]])f.box(F,a-.06,a+.06,-.4,3.5,b-.06,b+.06,C('#66707a'));f.box(F,-1,1,1,1.12,-1,1,C('#8a949b'));f.box(F,-1,1,1.1,2.1,-1,1,C('#e8791e'),{skip:'u'});f.box(F,-1.3,1.3,3.5,3.65,-1.3,1.3,C('#eef1f2'),{skip:''})}
  bridge(1400,7.2,'全力衝線');wheelRide(60,300);masts([[-150,-1],[40,-1],[170,-1],[-190,1],[165,1]]);
  forest('tree',1150,{size:[7.5,13.5],gap:9,dense:.44});forest('bush',260,{size:[1.6,2.8],gap:3.5,dense:.42,cast:false});fuji(4300,-900,1150,2300);
 }
};
const kerbsOff=()=>{};
function boardsFor(list){const f=bag('flat'),A=bag('ads');list.forEach(([d,s],i)=>{const b=(s<0?P.bl:P.br)[wrap(Math.round(d/P.ds))]+4.5,F=spot(d,s*b,s*.35);for(const z of[-2.6,2.6])f.box(F,.05,.25,-2,5.4,z-.1,z+.1,C('#59636b'));f.box(F,.02,.2,2.5,5.5,-4.1,4.1,C('#2a3036'),{skip:''});A.quad(F(0,2.6,-4),F(0,2.6,4),F(0,5.4,4),F(0,5.4,-4),[1,1,1],ad((i*3)%16))})}
function boardNo(d,x,m){const A=boardNo.b??={};const t=A[m]??=new THREE.MeshLambertMaterial({map:tex(128,128,g=>{g.fillStyle='#f4f5f3';g.fillRect(0,0,128,128);g.fillStyle='#14181c';g.fillRect(0,0,128,10);g.fillRect(0,118,128,10);g.textAlign='center';g.textBaseline='middle';g.font='800 76px "Barlow Condensed","Arial Narrow",sans-serif';g.fillText(m,64,69)},{rep:0}),side:2});
 const q=new THREE.Mesh(new THREE.PlaneGeometry(1.3,1.3),t),r=dir(d);q.position.set(...at(d,x,1.6));q.rotation.y=Math.atan2(-r.x,-r.z);G.add(q)}
function pits(){
 const f=bag('flat'),g=bag('glass'),l=bag('lit'),m=bag('metal'),w=bag('crowd'),A=bag('ads'),wh=C('#e6e9ea'),dk=C('#23282d'),red=C('#c4121c'),a=-54,b=150,x0=25,F=bent;
 // pit lane, wall with fence, team stands
 ribbon(Math.round(APRON.b/P.ds),Math.round(168/P.ds),()=>[[HW+5,-.02],[18,-.01],[x0+1,-.01],[44,-.02],[48,-3]],mat.tar,{rep:16,col:(X,Z,Y,x)=>{const v=x<x0+.5?1.1:1.35;return[v,v,v]}}).geometry.attributes.uv.array.forEach((v,i,u)=>{if(i%2===0)u[i]=v/14});
 const pl=bag('paint');pl.along(a,b,1,14.6,.01,14.75,.01,C('#e9ebe8'));pl.along(a,b,1,21.8,.01,21.95,.01,C('#e9ebe8'));
 const pw=10.6;for(let d=a;d<b;d+=P.ds){f.strip(d,d+P.ds,1,pw,-.1,pw,1.05,wh,undefined,.7);f.strip(d,d+P.ds,1,pw,1.05,pw+.35,1.05,C('#cfd4d7'));f.strip(d,d+P.ds,1,pw+.35,1.05,pw+.35,-.1,wh)}
 f.box(F,a-.2,a,-.1,1.05,pw,pw+.35,red);let k=3;for(let d=a+2;d<b-6;d+=6.2)A.strip(d,d+6,1,pw-.02,.12,pw-.02,.95,[1,1,1],ad((k++*3)%16));
 for(let d=a+8;d<b-8;d+=17){const t=C(['#c4121c','#1f4f96','#e8a21e','#2a8a5a','#22262b'][(d+54)/17%5|0]);f.box(F,d,d+5,2.55,2.7,pw+.4,pw+2.2,t,{skip:''});for(const e of[d+.1,d+4.8])m.box(F,e,e+.08,0,2.55,pw+2,pw+2.08,wh);f.box(F,d+.3,d+4.7,.9,1,pw+.5,pw+1.3,dk,{skip:''});for(let e=0;e<3;e++)l.quad(F(d+1+e*1.3,1.9,pw+1),F(d+.1+e*1.3+.0,1.9,pw+1),F(d+.1+e*1.3,2.4,pw+1),F(d+1+e*1.3,2.4,pw+1),C('#5aa9e0'))}
 // building: open garages, glass lounge with a balcony, roof terrace
 const H=3.7;let i=0;for(let d=a;d<b-.1;d+=6.8,i++){const e=Math.min(b,d+6.8),p=.45,c=C(['#c4121c','#1f4f96','#e8a21e','#2a8a5a','#5b6068'][i%5]);
  f.box(F,d,d+p,0,H,x0,x0+.7,wh);f.strip(d+p,e,1,x0+7,0,x0+7,H-.5,C('#3a4047'),undefined,.7);f.strip(d+p,e,1,x0+.1,.01,x0+7,.01,C('#aeb4b8'));
  f.quad(F(d+p,0,x0),F(d+p,0,x0+7),F(d+p,H,x0+7),F(d+p,H,x0),C('#59616a'));f.quad(F(e,0,x0+7),F(e,0,x0),F(e,H,x0),F(e,H,x0+7),C('#59616a'));
  l.strip(d+1.2,e-.8,1,x0+6.95,2.75,x0+6.95,2.9,C('#f4f9ff'));f.strip(d+p,e,1,x0+6.9,.5,x0+6.9,1.5,c);f.strip(d+p,e,1,x0-.02,H-.62,x0-.02,H,c);
  f.box(F,d+1.1,d+2.3,0,1.05,x0+5.4,x0+6.5,C('#c8202a'));f.box(F,e-2.3,e-1.2,0,.9,x0+5.6,x0+6.5,C('#30363c'));
  g.strip(d+.12,e-.12,1,x0+1.6,H+.45,x0+1.6,H+3.3,C('#4f7f9c'));f.box(F,d-.12,d+.12,H+.4,H+3.4,x0+1.5,x0+1.75,wh);
  if(i%2)w.strip(d+.6,d+4.6,1,x0+.5,H+.35,x0+.5,H+1.45,[.95,.95,.95],[i*.13,.504,i*.13+.14,.996])}
 f.box(F,a,b,H,H+.4,x0-1.2,x0+14,wh,{skip:'',t:C('#c3c9cd')});f.box(F,a,b,H+3.35,H+3.9,x0+.2,x0+14,wh,{skip:'',l:red});
 for(let d=a;d<b;d+=2)m.box(F,d,d+.05,H+.4,H+1.35,x0-1.1,x0-1.05,wh,{skip:'ub'});for(const y of[H+.75,H+1.05,H+1.35])m.box(F,a,b,y,y+.05,x0-1.12,x0-1.04,wh);
 f.box(F,a,b,0,H+3.4,x0+13.8,x0+14,C('#c9cfd3'));for(const[e,s]of[[a,0],[b-.2,1]])f.box(F,e,e+.2,H,H+3.4,x0+1.5,x0+14,wh);
 for(let d=a+4;d<b-22;d+=24){f.box(F,d,d+16,H+6.7,H+6.85,x0+1,x0+8,C('#f2f4f4'),{skip:''});for(const[p,q]of[[d+.3,x0+1.4],[d+15.6,x0+1.4],[d+.3,x0+7.6],[d+15.6,x0+7.6]])m.box(F,p,p+.1,H+3.9,H+6.7,q,q+.1,wh);w.strip(d+1,d+15,1,x0+1.2,H+3.9,x0+1.2,H+4.95,[1,1,1],[d*.07,.004,d*.07+.5,.496])}
 // race control tower
 const t=8;f.box(F,t,t+13,0,21,x0-.6,x0+12,wh,{l:C('#d5dadd')});for(let y=0;y<4;y++){const h=H+.6+y*4.1;g.box(F,t-.06,t+13.06,h,h+2.7,x0-.72,x0+12.1,C('#3d6c88'),{skip:'ut'});for(let q=1;q<5;q++)f.box(F,t+q*2.6-.07,t+q*2.6+.07,h,h+2.7,x0-.8,x0-.7,wh)}
 f.box(F,t-1.6,t+14.6,21,21.7,x0-2.4,x0+13.5,wh,{skip:'',l:red,b:red,f:red});g.box(F,t+1,t+12,21.7,24.4,x0+.2,x0+10,C('#3d6c88'),{skip:'u'});f.box(F,t+.4,t+12.6,24.4,24.8,x0-.8,x0+11,wh,{skip:''});m.box(F,t+6,t+6.2,24.8,34,x0+5,x0+5.2,wh);
}
function bridge(d,h,text){ // footbridge with boards
 const x=HW+9.5,F=spot(d,0),f=bag('flat'),c=C('#e2e6e8'),m=bag('metal');f.box(F,-1.6,1.6,h,h+.35,-x-1,x+1,C('#aab1b6'),{skip:''});for(const a of[-1.7,1.6])f.box(F,a,a+.1,h+.3,h+2,-x-1,x+1,C('#1f4f96'),{skip:''});
 for(const s of[-1,1]){f.box(F,-1.4,1.4,-1,h,s*x-.5,s*x+.5,c);for(let i=0;i<9;i++)f.box(F,1.7+i*.75,2.45+i*.75,Math.max(-.5,h-.8-i*.82),h-.1-i*.8,s*x-.9,s*x+.9,C('#b6bdc2'),{skip:''})}
 const t=tex(1024,128,g=>{g.fillStyle='#10202a';g.fillRect(0,0,1024,128);g.fillStyle='#ffd21f';g.fillRect(0,116,1024,12);g.textAlign='center';g.textBaseline='middle';g.font='italic 900 96px '+FONT;g.fillText(text+'　極速狂飆',512,62)},{rep:0}),mm=new THREE.MeshLambertMaterial({map:t}),r=dir(d);
 for(const a of[-1,1]){const q=new THREE.Mesh(new THREE.PlaneGeometry(15,1.66),mm);q.position.set(...F(a*1.76,h+1.16,0));q.rotation.y=Math.atan2(a*r.x,a*r.z);G.add(q)}
}
let ride;
function wheelRide(X,Z){ // big wheel in the infield, turning slowly
 const y=height(X,Z),R0=24,g=new THREE.Group(),m=new THREE.MeshStandardMaterial({color:T.night?'#cfe4ff':'#eef1f2',roughness:.5,metalness:.3,emissive:T.night?'#4fa0ff':'#000000',emissiveIntensity:T.night?.9:0}),K=(a,b)=>new THREE.Mesh(a,b||m);
 for(const z of[-1.2,1.2])for(const r of[R0,R0-2.2]){const t=K(new THREE.TorusGeometry(r,.16,5,64));t.position.z=z;g.add(t)}
 const N=24,sp=new THREE.InstancedMesh(new THREE.BoxGeometry(.12,R0,.12),m,N*2),q=new THREE.Object3D(),cars=new THREE.InstancedMesh(new THREE.CylinderGeometry(1.15,1,2.2,8),new THREE.MeshStandardMaterial({roughness:.4,emissive:T.night?'#ffffff':'#000000',emissiveIntensity:T.night?.25:0}),N),col=['#d8323a','#f0b429','#2f9e5f','#2b6fc2','#e87a24','#8a4fa8'];
 for(let i=0;i<N;i++){const a=i/N*TAU;for(const[j,z]of[[0,-1.2],[1,1.2]]){q.position.set(Math.cos(a)*R0/2,Math.sin(a)*R0/2,z);q.rotation.set(0,0,a-Math.PI/2);q.updateMatrix();sp.setMatrixAt(i*2+j,q.matrix)}cars.setColorAt(i,new THREE.Color(col[i%6]))}
 g.add(sp);const H=R0+4.5,O=new THREE.Group();g.position.y=H;O.add(g,cars);for(const z of[-2.6,2.6])for(const s of[-1,1]){const l=K(new THREE.CylinderGeometry(.28,.42,H*1.1,8));l.position.set(s*6,H/2,z);l.rotation.z=s*.25;O.add(l)}const ax=K(new THREE.CylinderGeometry(.9,.9,6.4,16));ax.rotation.x=Math.PI/2;ax.position.y=H;O.add(ax);
 O.position.set(X,y,Z);O.rotation.y=.5;O.traverse(o=>{if(o.isMesh){o.castShadow=true;o.frustumCulled=false}});G.add(O);ride=t=>{g.rotation.z=t*.05;for(let i=0;i<N;i++){const a=i/N*TAU+t*.05;q.position.set(Math.cos(a)*R0,H+Math.sin(a)*R0-1.5,0);q.rotation.set(0,0,0);q.updateMatrix();cars.setMatrixAt(i,q.matrix)}cars.instanceMatrix.needsUpdate=true};ride(0)}
function masts(list){const m=bag('metal'),l=bag('lit');for(const[d,s]of list){const x=s<0?36:50,F=spot(d,s*x),c=C('#c9d0d4');m.box(F,-.3,.3,-2,27,-.3,.3,c);m.box(F,-2.6,2.6,26,30,-.2,.2,C('#59636b'),{skip:''});for(let i=0;i<5;i++)for(let j=0;j<4;j++){const a=-2.4+i,h=26.2+j*.95,z=-s*.24;const p=[F(a+.8,h,z),F(a,h,z),F(a,h+.75,z),F(a+.8,h+.75,z)];s>0?l.quad(...p,C('#f3f6f4')):l.quad(p[1],p[0],p[3],p[2],C('#f3f6f4'))}}}
function fuji(X,Z,H,Rd){ // lone snow-capped cone on the horizon, shaded and hazed by hand
 const nu=128,nv=44,p=[],c=[],ix=[],rock=C('#5f7389'),low=C('#7d93a6'),snow=C('#ffffff'),haze=C(T.sky.hor),sun=new THREE.Vector3(...T.sun).normalize(),q=new THREE.Vector3();
 for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const t=j/nv,an=i/nu*TAU,ca=Math.cos(an),sa=Math.sin(an),gul=ridge(ca*3.1+7,sa*3.1+t*.35,4)-.5,r=Rd*(Math.pow(1-t,1.7)*.95+.05)*(1+gul*.13*(1-t*.6)),crater=t>.985?-.012:0;
  p.push(X+ca*r,(t+crater+gul*.02)*H-60,Z+sa*r);q.set(ca*.75+gul*.5,.62,sa*.75-gul*.5).normalize();const l=clamp(q.dot(sun)*.95+.3+gul*.5,.34,1.1),sn=ss(-.05,.05,t-.66+(gul*.62)+(fbm(an*14,t*9,3)-.5)*.2);c.push(...mixc(mul(mixc(mixc(low,rock,t),snow,sn),l),haze,lerp(.62,.24,t)))}
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const k=j*(nu+1)+i;ix.push(k,k+nu+1,k+1,k+1,k+nu+1,k+nu+2)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(ix);const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,fog:false,toneMapped:false}));m.frustumCulled=false;G.add(m)}

/* ---------- truck park: one truck in every bay, one car in every truck ----------
   A truck stands with its tail towards the road, turned 35 degrees off the driving direction.
   way(i, slot) is the line its car follows: out of the container, down the ramp, onto the road, to its place on the grid.
   s = metres driven (0 = parked inside). at(s) -> {d, x (metres), h, yaw (+ = nose to the right), pitch} */
const BAY={turn:.61,foot:11.5,gap:8.2,first:-78,ramp:4.9,inside:3.6,floor:1.07};
function bay(i){ // hinge of the tail door and the direction in which the truck's nose points, in track coordinates
 const c=Math.cos(BAY.turn),n=Math.sin(BAY.turn);return{d:BAY.first-BAY.gap*i-BAY.ramp*c,x:BAY.foot+BAY.ramp*n,nd:-c,nx:n}}
function way(i,slot){
 const b=bay(i),A=BAY.inside+BAY.ramp+2.2,t=Math.tan(BAY.turn),p0=[b.d+b.nd*BAY.inside,b.x+b.nx*BAY.inside],p1=[p0[0]-b.nd*A,p0[1]-b.nx*A],side=p1[1]-slot.x,len=Math.min(side/t*1.95,slot.d-p1[0]-1),pts=[[...p1]],h=len*.46;
 for(let k=1;k<=40;k++){const u=k/40,v=1-u,q=(a,b2,c,e)=>v*v*v*a+3*v*v*u*b2+3*v*u*u*c+u*u*u*e;pts.push([q(p1[0],p1[0]+h*.8,p1[0]+len-h,p1[0]+len),q(p1[1],p1[1]-h*.8*t,slot.x,slot.x)])}
 const S=[A];for(let k=1;k<pts.length;k++)S.push(S[k-1]+Math.hypot(pts[k][0]-pts[k-1][0],pts[k][1]-pts[k-1][1]));const bend=S.at(-1),total=bend+slot.d-pts.at(-1)[0];
 const lift=s=>BAY.floor*(1-clamp((s-BAY.inside)/BAY.ramp,0,1)); // floor, then ramp
 return{len:total,at(s){let d,x,yaw;
  if(s<=A){d=p0[0]-b.nd*s;x=p0[1]-b.nx*s;yaw=-BAY.turn}else if(s>=bend){d=slot.d-(total-s);x=slot.x;yaw=0}
  else{let k=1;while(S[k]<s)k++;const u=(s-S[k-1])/(S[k]-S[k-1]),a=pts[k-1],c=pts[k];d=lerp(a[0],c[0],u);x=lerp(a[1],c[1],u);yaw=Math.atan2(c[1]-a[1],c[0]-a[0])}
  const f=lift(s+1.3),r=lift(s-1.3),near=Math.max(0,1-Math.abs(s-BAY.inside)/1.6)*.07+Math.max(0,1-Math.abs(s+1-BAY.inside-BAY.ramp)/2.2)*.1;
  return{d,x,h:(f+r)/2+near,yaw,pitch:Math.atan2(f-r,2.6)}}}}

/* ---------- build one venue ---------- */
let cur=null;
function build(ti,R){
 if(cur&&cur.ti===ti)return cur;dispose();
 P=path(ti);T=P.T;G=new THREE.Group();bags={};blocks=[];ticks=[];ride=null;pods=null;seed=1000+ti*77;samp=[];for(let i=0;i<P.n;i+=3)samp.push(i);
 materials();const sk=sky(R);terrain();road();
 VENUE[T.id]();
 gantry(5,6.1,'極速狂飆');startLights(5,6.1);
 const cast={flat:1,metal:1,glass:1,tyre:1,ads:0,crowd:0};for(const[n,b]of Object.entries(bags))b.mesh(mat[n],{cast:cast[n],receive:n!=='lit'&&n!=='fence'});
 // moving barrier that closes the truck park once everybody is on the grid
 const g=new THREE.BoxGeometry(1.9,.85,.5),gate=new THREE.InstancedMesh(g,new THREE.MeshLambertMaterial({}),Math.floor((APRON.b-APRON.a)/2)+2),M=new THREE.Object3D();for(let i=0;i<gate.count;i++){const d=APRON.a-1+i*2,t=dir(d);M.position.set(...at(d,HW+2.7,.42));M.rotation.y=Math.atan2(-t.z,t.x);M.updateMatrix();gate.setMatrixAt(i,M.matrix);gate.setColorAt(i,new THREE.Color(i%2?'#d4222b':'#eef0ef'))}gate.castShadow=true;gate.visible=false;G.add(gate);
 const K=ticks,rd=ride;K.forEach(f=>f(0));cur={ti,T,P,group:G,sky:sk,gate,apron:APRON,lights,gridPaint,tick:t=>{rd?.(t);for(const f of K)f(t)},height};return cur}
function dispose(){if(!cur)return;cur.group.parent?.remove(cur.group);const keep=new Set(Object.values(plants).flatMap(p=>[p.g,p.m]));cur.group.traverse(o=>{if(!o.isMesh||keep.has(o.geometry))return;o.geometry.dispose();for(const m of[].concat(o.material))if(!keep.has(m)){for(const k in m)if(m[k]?.isTexture)m[k].dispose();m.dispose()}if(o.isInstancedMesh)o.dispose()});cur.sky.rt.dispose();cur.sky.envRT.dispose();cur.sky.dome.geometry.dispose();cur.sky.dome.material.dispose();boardNo.b=null;cur=null}
const WORDS=ADS.map(a=>a[0]).join('')+SIGNS.map(a=>a[0]).join('')+'便當眼鏡國際賽道極速狂飆高山明隧道減速慢行氮'; // everything written on boards and shops
return{WORDS,TRACKS,HW,path,at,dir,spot,build,dispose,APRON,BAY,bay,way,get cur(){return cur}};
})();
