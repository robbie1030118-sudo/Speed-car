/* Shapes the cars are made of: panels through a net of points, plates with round corners and soft edges, beads, pipes, grilles.
   Everything comes back as plain geometry in metres. Normals are smooth over gentle bends and sharp over edges. */
const Shape=(()=>{
const lerp=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>v<a?a:v>b?b:v,{hypot,min,max,round:R,cos,sin,PI}=Math;
const geo=(p,uv)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));if(uv)g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));return g};

/* an outline a,b,a,b,... gets round corners of radius r. Comes back as [[a,b],...] */
function round(p,r=.012,n=3){
 const k=p.length/2,o=[];if(!r){for(let i=0;i<k;i++)o.push([p[i*2],p[i*2+1]]);return o}
 for(let i=0;i<k;i++){const a=(i+k-1)%k*2,b=i*2,c=(i+1)%k*2,bx=p[b],by=p[b+1];let ux=p[a]-bx,uy=p[a+1]-by,vx=p[c]-bx,vy=p[c+1]-by;const lu=hypot(ux,uy)||1e-6,lv=hypot(vx,vy)||1e-6;ux/=lu;uy/=lu;vx/=lv;vy/=lv;
  const h=Math.acos(clamp(ux*vx+uy*vy,-1,1))/2,t=min(r/Math.tan(h),lu*.48,lv*.48);if(t<.0006||h>1.5){o.push([bx,by]);continue}
  for(let j=0;j<=n;j++){const s=j/n,q=(1-s)*(1-s)*t,w=s*s*t;o.push([bx+ux*q+vx*w,by+uy*q+vy*w])}}
 return o}
const flip=p=>p.map((v,i)=>i%2?v:-v); // the same outline on the other side
/* a band of width w along a line a,b,a,b,... w0 and w1 = width at both ends, in parts of w; w2 = width in the middle: then it becomes a smooth blade */
function strip(p,w,w0=1,w1=1,w2){
 if(w2!==undefined){const n=p.length/2,o=[],P=i=>{i=clamp(i,0,n-1);return[p[i*2],p[i*2+1]]};for(let i=0;i<n-1;i++){const a=P(i-1),b=P(i),c=P(i+1),d=P(i+2);for(let j=0;j<5;j++){const s=j/5;for(let v=0;v<2;v++)o.push(.5*(2*b[v]+(c[v]-a[v])*s+(2*a[v]-5*b[v]+4*c[v]-d[v])*s*s+(3*b[v]-a[v]-3*c[v]+d[v])*s*s*s))}}p=[...o,...P(n-1)]}
 const k=p.length/2,L=[],O=[];let len=[0];for(let i=1;i<k;i++)len.push(len[i-1]+hypot(p[i*2]-p[i*2-2],p[i*2+1]-p[i*2-1]));
 for(let i=0;i<k;i++){const a=max(0,i-1),c=min(k-1,i+1),d=(u,v)=>{const x=p[v*2]-p[u*2],y=p[v*2+1]-p[u*2+1],l=hypot(x,y)||1;return[x/l,y/l]},e=i?d(a,i):d(i,c),f=i<k-1?d(i,c):d(a,i);let nx=-(e[1]+f[1]),ny=e[0]+f[0];const l=hypot(nx,ny)||1;nx/=l;ny/=l;const m=min(2.5,1/max(.3,-nx*e[1]+ny*e[0])),s=len[i]/len[k-1],e0=lerp(w0,w1,s),h=w/2*m*(w2===undefined?e0:lerp(e0,w2,Math.sin(PI*s)));L.push(p[i*2]+nx*h,p[i*2+1]+ny*h);O.unshift(p[i*2]-nx*h,p[i*2+1]-ny*h)}
 return[...L,...O]}
/* the same outline, d further out */
function grow(p,d){
 const k=p.length/2,o=[];let A=0;for(let i=0;i<k;i++){const j=(i+1)%k;A+=p[i*2]*p[j*2+1]-p[j*2]*p[i*2+1]}const s=A>0?1:-1;
 for(let i=0;i<k;i++){const a=(i+k-1)%k,c=(i+1)%k,u=[p[i*2]-p[a*2],p[i*2+1]-p[a*2+1]],v=[p[c*2]-p[i*2],p[c*2+1]-p[i*2+1]],lu=hypot(...u)||1,lv=hypot(...v)||1,n=[u[1]/lu,-u[0]/lu],m=[v[1]/lv,-v[0]/lv];let x=n[0]+m[0],y=n[1]+m[1];const l=hypot(x,y)||1;x/=l;y/=l;const h=d*s/max(.4,x*n[0]+y*n[1]);o.push(p[i*2]+x*h,p[i*2+1]+y*h)}
 return o}

/* smooth over bends, sharp over edges of more than deg degrees */
function soft(g,deg=38){
 if(g.index)g=g.toNonIndexed();const p=g.attributes.position.array,n=p.length/9,F=new Float32Array(n*3),U=new Float32Array(n*3),N=new Float32Array(p.length),at=new Map(),ids=new Int32Array(n*3),lists=[],c=cos(deg*PI/180),K=80001;
 for(let t=0;t<n;t++){const i=t*9,ax=p[i+3]-p[i],ay=p[i+4]-p[i+1],az=p[i+5]-p[i+2],bx=p[i+6]-p[i],by=p[i+7]-p[i+1],bz=p[i+8]-p[i+2],x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx,l=hypot(x,y,z)||1;F[t*3]=x;F[t*3+1]=y;F[t*3+2]=z;U[t*3]=x/l;U[t*3+1]=y/l;U[t*3+2]=z/l;
  if(l>1e-12)for(let v=0;v<3;v++){const j=i+v*3,key=(R(p[j]*5e3)+4e4)*K*K+(R(p[j+1]*5e3)+4e4)*K+R(p[j+2]*5e3)+4e4;let q=at.get(key);if(q===undefined){at.set(key,q=lists.length);lists.push([])}lists[q].push(t);ids[t*3+v]=q}else ids[t*3]=ids[t*3+1]=ids[t*3+2]=-1}
 for(let t=0;t<n;t++)for(let v=0;v<3;v++){const a=U[t*3],b=U[t*3+1],d=U[t*3+2];let x=0,y=0,z=0;const l=ids[t*3+v]<0?[]:lists[ids[t*3+v]];for(const q of l)if(U[q*3]*a+U[q*3+1]*b+U[q*3+2]*d>c){x+=F[q*3];y+=F[q*3+1];z+=F[q*3+2]}const m=hypot(x,y,z)||1,j=t*9+v*3;N[j]=x/m;N[j+1]=y/m;N[j+2]=z/m}
 g.setAttribute('normal',new THREE.BufferAttribute(N,3));return g}
/* no edge longer than L: such a plate can be bent */
function fine(p,L){
 const o=[],l2=L*L,go=(a,b,c,k)=>{const d=(q,r)=>(q[0]-r[0])**2+(q[1]-r[1])**2+(q[2]-r[2])**2,x=d(a,b),y=d(b,c),z=d(c,a),m=max(x,y,z);if(m<=l2||k>14){o.push(...a,...b,...c);return}const h=(q,r)=>[(q[0]+r[0])/2,(q[1]+r[1])/2,(q[2]+r[2])/2];
  if(m===x){const q=h(a,b);go(a,q,c,k+1);go(q,b,c,k+1)}else if(m===y){const q=h(b,c);go(a,b,q,k+1);go(a,q,c,k+1)}else{const q=h(c,a);go(a,b,q,k+1);go(q,b,c,k+1)}};
 for(let i=0;i<p.length;i+=9)go([p[i],p[i+1],p[i+2]],[p[i+3],p[i+4],p[i+5]],[p[i+6],p[i+7],p[i+8]],0);return o}
/* every point goes through f(a,b,c) -> [x,y,z]; triangles are turned if f mirrors them */
function warp(p,f){
 const q=new Array(p.length);for(let i=0;i<p.length;i+=3){const v=f(p[i],p[i+1],p[i+2]);q[i]=v[0];q[i+1]=v[1];q[i+2]=v[2]}
 const e=1e-3,i=0,o=f(p[i],p[i+1],p[i+2]),a=f(p[i]+e,p[i+1],p[i+2]),b=f(p[i],p[i+1]+e,p[i+2]),c=f(p[i],p[i+1],p[i+2]+e),A=[a[0]-o[0],a[1]-o[1],a[2]-o[2]],B=[b[0]-o[0],b[1]-o[1],b[2]-o[2]],C=[c[0]-o[0],c[1]-o[1],c[2]-o[2]],det=A[0]*(B[1]*C[2]-B[2]*C[1])-A[1]*(B[0]*C[2]-B[2]*C[0])+A[2]*(B[0]*C[1]-B[1]*C[0]);
 if(det<0)for(let j=0;j<q.length;j+=9)for(let k=0;k<3;k++){const t=q[j+3+k];q[j+3+k]=q[j+6+k];q[j+6+k]=t}
 return q}
const path=o=>o.map(p=>new THREE.Vector2(p[0],p[1]));
/* plate: outline and holes in the plane a,b; thick from c0 to c1 with a bevelled edge; map puts it into space */
function plate(out,c0,c1,{holes=[],bevel=.003,seg=1,L=0,map,deg}={}){
 const s=new THREE.Shape(path(out));s.holes=holes.map(h=>new THREE.Path(path(h)));const t=c1-c0,b=min(bevel,t*.45),e=new THREE.ExtrudeGeometry(s,{depth:t-2*b,bevelEnabled:b>0,bevelThickness:b,bevelSize:b,bevelOffset:-b,bevelSegments:seg,curveSegments:1});e.translate(0,0,c0+b);
 let p=e.index?e.toNonIndexed().attributes.position.array:e.attributes.position.array;e.dispose();if(L)p=fine(p,L);if(map)p=warp(p,map);return soft(geo(p),deg)}
/* flat sheet in the plane a,b with its own picture coordinates */
function sheet(out,{holes=[],L=0,map=(a,b)=>[a,b,0],uv=(a,b)=>[a,b]}={}){
 const s=new THREE.Shape(path(out));s.holes=holes.map(h=>new THREE.Path(path(h)));const e=new THREE.ShapeGeometry(s,1);let p=e.toNonIndexed().attributes.position.array;e.dispose();if(L)p=fine(p,L);const t=[];
 const q=warp(p,map);if(q.length){const k=[];for(let i=0;i<p.length;i+=3)k.push(uv(p[i],p[i+1]));const o=warp(p,map);for(let j=0;j<p.length/9;j++){const a=j*9,sw=Math.abs(o[a+3]-map(p[a+3],p[a+4],0)[0])+Math.abs(o[a+4]-map(p[a+3],p[a+4],0)[1])+Math.abs(o[a+5]-map(p[a+3],p[a+4],0)[2])>1e-6;const[x,y,z]=sw?[0,2,1]:[0,1,2];t.push(...k[j*3+x],...k[j*3+y],...k[j*3+z])}}
 return soft(geo(q,t))}
/* wall along an outline: from c0 to c1, seen from inside and outside */
function wall(out,c0,c1,map){
 const p=[],n=out.length;for(let i=0;i<n;i++){const a=out[i],b=out[(i+1)%n],q=[map(a[0],a[1],c0),map(b[0],b[1],c0),map(b[0],b[1],c1),map(a[0],a[1],c1)];p.push(...q[0],...q[1],...q[2],...q[0],...q[2],...q[3])}return soft(geo(p))}
/* round bead of radius r along points in space. up = a direction that is never along the way */
function bead(pts,r,{n=6,closed=true,up=[1,0,0]}={}){
 const V=(a,b)=>new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize(),k=pts.length,rings=[],U=new THREE.Vector3(...up);
 for(let i=0;i<k;i++){const a=pts[closed?(i+k-1)%k:max(0,i-1)],b=pts[i],c=pts[closed?(i+1)%k:min(k-1,i+1)],t=V(a,c),s=new THREE.Vector3().crossVectors(t,U).normalize(),u=new THREE.Vector3().crossVectors(s,t),e=V(a,b),w=clamp(1/max(.35,Math.abs(t.dot(e))||1),1,2.2);rings.push(Array.from({length:n},(_,j)=>{const g=j/n*2*PI,x=cos(g)*r*w,y=sin(g)*r;return[b[0]+s.x*x+u.x*y,b[1]+s.y*x+u.y*y,b[2]+s.z*x+u.z*y]}))}
 const p=[];for(let i=0;i<(closed?k:k-1);i++)for(let j=0;j<n;j++){const a=rings[i][j],b=rings[(i+1)%k][j],c=rings[(i+1)%k][(j+1)%n],d=rings[i][(j+1)%n];p.push(...a,...c,...b,...a,...d,...c)}return soft(geo(p),60)}

/* ---------- panels: a net of points, rows across, points along. The surface goes through all of them ---------- */
/* slopes of a curve through values v at places t; x = places where it may bend sharply */
const slopes=(v,t,x)=>{const n=v.length,l=new Array(n),r=new Array(n),d=i=>(v[i+1]-v[i])/(t[i+1]-t[i]||1e-9);for(let i=0;i<n;i++){if(i===0)l[i]=r[i]=n>2&&!x.has(1)?1.5*d(0)-.5*(d(0)*(t[2]-t[1])+d(1)*(t[1]-t[0]))/(t[2]-t[0]||1e-9):d(0);else if(i===n-1)l[i]=r[i]=n>2&&!x.has(n-2)?1.5*d(n-2)-.5*(d(n-3)*(t[n-1]-t[n-2])+d(n-2)*(t[n-2]-t[n-3]))/(t[n-1]-t[n-3]||1e-9):d(n-2);
  else if(x.has(i)){l[i]=d(i-1);r[i]=d(i)}else{const a=d(i-1),b=d(i),h=t[i]-t[i-1],k=t[i+1]-t[i];let m=(a*k+b*h)/(h+k||1e-9);if(a*b<=0)m*=.35;l[i]=r[i]=m}}return[l,r]};
const places=p=>{const t=[0];for(let i=1;i<p.length;i++)t.push(t[i-1]+max(1e-5,hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1],p[i][2]-p[i-1][2])**.75));return t};
/* curve through points in space: f(i,s) = place s (0..1) between point i and the next */
function curve(pts,x=new Set()){
 const t=places(pts),S=[0,1,2].map(k=>slopes(pts.map(p=>p[k]),t,x));return(i,s)=>{const h=t[i+1]-t[i],s2=s*s,s3=s2*s,a=2*s3-3*s2+1,b=s3-2*s2+s,c=3*s2-2*s3,d=s3-s2;return[0,1,2].map(k=>a*pts[i][k]+b*h*S[k][1][i]+c*pts[i+1][k]+d*h*S[k][0][i+1])}}
/* steps between two neighbours, closer together next to a sharp bend: that gives the edge a narrow highlight */
const steps=(n,a,b,e)=>{const s=[];for(let i=0;i<=n;i++)s.push(i/n);if(a)s.splice(1,0,min(e,.3/n));if(b)s.splice(s.length-1,0,1-min(e,.3/n));return s};
/* rows = [[[x,y,z],...],...]; su, sv = steps between two points; cu, cv = points and rows with a sharp bend. Returns a grid of points */
function grid(rows,{su=5,sv=5,cu=[],cv=[],q=1}={}){
 const X=new Set(cu),Y=new Set(cv),C=rows.map(r=>curve(r,X)),m=rows[0].length,out=[],nu=max(1,R(su*q)),nv=max(1,R(sv*q));
 for(let i=0;i<m-1;i++)for(const s of steps(nu,X.has(i)&&q>.6,X.has(i+1)&&q>.6,.06)){if(s===1&&i<m-2)continue;const P=C.map(c=>c(i,s)),col=curve(P,Y),l=[];for(let j=0;j<rows.length-1;j++)for(const w of steps(nv,Y.has(j)&&q>.6,Y.has(j+1)&&q>.6,.06)){if(w===1&&j<rows.length-2)continue;l.push(col(j,w))}out.push(l)}
 return out}
/* triangles of a grid of points */
function tris(G,turn){const p=[];for(let i=0;i<G.length-1;i++)for(let j=0;j<G[i].length-1;j++){const a=G[i][j],b=G[i+1][j],c=G[i+1][j+1],d=G[i][j+1];if(turn)p.push(...a,...c,...b,...a,...d,...c);else p.push(...a,...b,...c,...a,...c,...d)}return p}
const mirror=p=>{const o=new Array(p.length);for(let i=0;i<p.length;i+=9)for(let v=0;v<3;v++){const s=i+[0,2,1][v]*3,d=i+v*3;o[d]=p[s];o[d+1]=p[s+1];o[d+2]=-p[s+2]}return o};
return{geo,round,flip,strip,grow,soft,fine,warp,plate,sheet,wall,bead,slopes,curve,grid,tris,mirror};
})();
