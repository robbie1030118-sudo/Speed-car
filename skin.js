/* Bodies made of a net: lines that run from the nose to the tail, or across a face, with a smooth or a creased surface between them.
   Panels, openings, lamps and seams are cut exactly into that surface, so their edges stay sharp however close you look.
   Metres; +x is the nose, y is up, z is across. Only one half is described, the other one is its mirror image. */
const Skin=(()=>{
const lerp=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>v<a?a:v>b?b:v,ss=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)},{abs,min,max,hypot,round:R,floor,ceil,PI,cos,sin}=Math;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],plus=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],unit=a=>{const l=hypot(a[0],a[1],a[2]);return l>1e-12?[a[0]/l,a[1]/l,a[2]/l]:null};

/* curve through [place, value, value, 1 if it may bend sharply there] */
function track(p,w=2){
 p=[...p].sort((a,b)=>a[0]-b[0]);const n=p.length,t=p.map(q=>q[0]);if(n===1)return()=>p[0].slice(1,1+w);const X=new Set(),S=[];p.forEach((q,i)=>{if(q[w+1])X.add(i)});for(let k=1;k<=w;k++)S.push(Shape.slopes(p.map(q=>q[k]),t,X));
 return u=>{u=clamp(u,t[0],t[n-1]);let i=0,e=n-2;while(i<e){const m=(i+e)>>1;if(u>t[m+1])i=m+1;else e=m}const h=t[i+1]-t[i],s=(u-t[i])/h,s2=s*s,s3=s2*s,A=2*s3-3*s2+1,B=(s3-2*s2+s)*h,C=3*s2-2*s3,D=(s3-s2)*h;return S.map((q,k)=>A*p[i][k+1]+B*q[1][i]+C*p[i+1][k+1]+D*q[0][i+1])}}

/* takes the small waves out of a net: every point of the lines may move by a few millimetres (o.fair) until the surface bends evenly along and across. Ends, creases and marked corners stay */
function fair(o,L,K,lines){
 const n=L.length,[ua,ub]=o.u,fix=[...new Set([ua,ub,...lines.flatMap(l=>l.slice(1).filter(q=>q[3]).map(q=>q[0]))])].sort((a,b)=>a-b).filter((u,i,a)=>!i||u-a[i-1]>.004||u===ub),us=[ua];
 for(let i=1;i<fix.length;i++){const a=fix[i-1],b=fix[i],c=(a+b)/2;let u=a;const go=[];while(u<b-1e-9){go.push(u);u+=clamp(.012+.1*(min(u-ua,ub-u)-.35),.012,.045)}const k=(b-a)/(u-a);for(const v of go.slice(1))us.push(a+(v-a)*k);us.push(b)}
 const m=us.length,Y=L.map(f=>us.map(u=>f(u))),Y0=Y.map(l=>l.map(q=>[...q])),hard=lines.map(l=>new Set(l.slice(1).filter(q=>q[3]).map(q=>us.reduce((b,u,j)=>abs(u-q[0])<abs(us[b]-q[0])?j:b,0))));
 // value that a point would have on an even curve through its neighbours: their weights
 const even=(t,c)=>{const w=t.map((a,k)=>t.reduce((q,b,j)=>j===k?q:q/(a-b),1));return w.map((v,k)=>k===c?0:-v/w[c])};
 const T=Y.map((l,i)=>l.map((q,j)=>{const u=us[j],g=lines[i].slice(1).map(a=>a[0]),d=a=>a?hypot(a[j][0]-q[0],a[j][1]-q[1]):1;let k=o.fair*ss(0,.04,min(u-ua,ub-u));for(const h of hard[i])k*=ss(0,.06,abs(us[h]-u));return min(k,.15*d(Y[i-1]),.15*d(Y[i+1]))}));
 const A=Y.map((l,i)=>l.map(()=>null)); // neighbours across
 for(let j=1;j<m-1;j++){const t=[0],c=K.map(f=>f(us[j])>.3);for(let i=1;i<n;i++)t.push(t[i-1]+max(1e-4,hypot(Y[i][j][0]-Y[i-1][j][0],Y[i][j][1]-Y[i-1][j][1])**.75));
  for(let i=0;i<n-1;i++){if(c[i])continue;let a=i,b=i;while(a>0&&!c[a])a--;while(b<n-1&&!c[b])b++;if(!a&&o.mirror&&!c[0])a=-2;const I=i-2>=a&&i+2<=b?[-2,-1,0,1,2]:i-1>=a&&i+2<=b?[-1,0,1,2]:i-2>=a&&i+1<=b?[-2,-1,0,1]:null;if(I){const id=I.map(k=>i+k);A[i][j]=[id,even(id.map(k=>k<0?-t[-k]:t[k]),I.indexOf(0))]}}}
 for(const st of[4,2,1,4,2,1]){
  const U=us.map((u,j)=>{if(!j||j===m-1)return null;const I=j-2*st>=0&&j+2*st<m?[-2*st,-st,0,st,2*st]:st>1?null:j+2<m?[-1,0,1,2]:[-2,-1,0,1];return I&&[I.map(k=>j+k),even(I.map(k=>us[j+k]),I.indexOf(0))]});
  for(let r=0;r<20;r++)for(let i=0;i<n;i++)for(let j=1;j<m-1;j++){const q=T[i][j];if(q<1e-5)continue;let w=0,a=0,b=0;const e=U[j],f=A[i][j];
   if(e){let ok=1;for(const h of hard[i])if(h>e[0][0]&&h<e[0].at(-1))ok=0;if(ok){e[0].forEach((k,x)=>{a+=Y[i][k][0]*e[1][x];b+=Y[i][k][1]*e[1][x]});w++}}
   if(f){f[0].forEach((k,x)=>{const g=Y[abs(k)][j];a+=g[0]*f[1][x];b+=(k<0?-g[1]:g[1])*f[1][x]});w++}
   if(!w)continue;const p=Y[i][j],z=Y0[i][j];let dy=p[0]+.9*(a/w-p[0])-z[0],dz=i||!o.mirror?p[1]+.9*(b/w-p[1])-z[1]:0;const l=hypot(dy,dz);if(l>q){dy*=q/l;dz*=q/l}p[0]=z[0]+dy;p[1]=z[1]+dz}}
 return Y.map((l,i)=>track(l.map((q,j)=>[us[j],q[0],q[1],hard[i].has(j)?1:0])))}

/* ---------- the net. lines = [[sharp, [u,a,b], ...], ...]: sharp = 0 round .. 1 crease, or [[u,sharp],...] along the way; u = place along the line.
   frame(u,a,b) puts it into space. top = last line that can be seen from above, side = first one that can be seen from the side (or side(u)) ---------- */
let serial=0;
function net(o,full,M,add){
 const n=o.lines.length;let L=o.lines.map(l=>track(l.slice(1)));const K=o.lines.map(l=>{const k=l[0];if(typeof k==='number')return()=>k;const f=track(k,1);return u=>clamp(f(u)[0],0,1)}),[ua,ub]=o.u,memo=new Map(),cuts=[],sg=o.sg||1;o.top??=n-1;o.side??=0;if(full&&o.fair)L=fair(o,L,K,o.lines);
 const sect=u=>{const key=R(u*2e6);let c=memo.get(key);if(c)return c;if(memo.size>5000)memo.clear();const P=L.map(f=>f(u)),t=[0],l=[],r=[];for(let i=1;i<n;i++)t.push(t[i-1]+max(1e-4,hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1])**.75));
  for(let i=0;i<n;i++){const k=clamp(K[i](u),0,1),A=[],B=[];for(let v=0;v<2;v++){const d=j=>(P[j+1][v]-P[j][v])/(t[j+1]-t[j]);if(i===0){const m=d(0)*(v===0&&o.mirror?k:1);A.push(m);B.push(m)}else if(i===n-1){const m=n>2?1.5*d(n-2)-.5*r[n-2][v]:d(n-2);A.push(m);B.push(m)}
    else{const p=d(i-1),q=d(i),h=t[i]-t[i-1],g=t[i+1]-t[i];let m=(p*g+q*h)/(h+g);if(p*q<0){const x=min(abs(p),abs(q))/max(abs(p),abs(q));m*=1-.5*min(1,x*5)}A.push(lerp(m,p,k));B.push(lerp(m,q,k))}}l.push(A);r.push(B)}
  memo.set(key,c={P,t,l,r});return c};
 const val=(c,i,t,v)=>{const h=c.t[i+1]-c.t[i],t2=t*t,t3=t2*t;return(2*t3-3*t2+1)*c.P[i][v]+(t3-2*t2+t)*h*c.r[i][v]+(3*t2-2*t3)*c.P[i+1][v]+(t3-t2)*h*c.l[i+1][v]};
 const at2=(u,i,t)=>{const c=sect(u);return o.frame(u,val(c,i,t,0),val(c,i,t,1))},at=(u,s)=>{const i=clamp(floor(s),0,n-2);return at2(u,i,s-i)};
 const nor1=(u,i,t)=>{for(let k=0;k<4;k++){const e=(t<.5?1:-1)*2e-3,h=(u+1e-3<=ub?1:-1)*1e-3,p=at2(u,i,t),c=cross(sub(at2(u+h,i,t),p),sub(at2(u,i,t+e),p)),g=unit(c);if(g&&hypot(...c)>3e-11){const f=sg*(h>0?1:-1)*(e>0?1:-1);return[g[0]*f,g[1]*f,g[2]*f]}t=lerp(t,.5,.15);u=lerp(u,(ua+ub)/2,.004)}return[0,1,0]};
 /* on a crease the light meets half way: with a narrow strip on both sides that looks like a real, slightly rounded edge */
 const nor=(u,s)=>{const i=clamp(floor(s+1e-6),0,n-2),t=clamp(s-i,0,1);if(full&&t<1e-5&&K[i](u)>.02){const b=nor1(u,i,0);if(i>0){const a=nor1(u,i-1,1);return unit(plus(a,b))||a}if(o.mirror){b[2]=0;return unit(b)||[0,1,0]}}return nor1(u,i,t)};
 const find=(u,v,w,a,b)=>{const c=sect(u),P=c.P;let best=a,bd=1e9;for(let i=a;i<b;i++){const p=P[i][v],q=P[i+1][v];if((w-p)*(w-q)<=0&&p!==q){let lo=0,hi=1;const up=q>p;for(let k=0;k<22;k++){const m=(lo+hi)/2;if((val(c,i,m,v)>w)===up)hi=m;else lo=m}return i+(lo+hi)/2}if(abs(p-w)<bd){bd=abs(p-w);best=i}if(abs(q-w)<bd){bd=abs(q-w);best=i+1}}return best};
 /* where a point of a drawing lies on the net. Drawings: t = from above (x,z), v = from the side (x,y), f = from the front or the back (z,y), n = on the net itself */
 const back=(x,z)=>{let lo=ua,hi=ub;for(let k=0;k<22;k++){const m=(lo+hi)/2;if(o.frame(m,0,z)[0]>x)hi=m;else lo=m}return(lo+hi)/2}; // place along the net for a place along the car
 const inv=(v,a,b)=>{if(v==='n')return[clamp(a,ua,ub),b];if(v==='f'){const u=clamp(abs(a),ua,ub);return[u,find(u,0,b,0,n-1)]}if(v==='t'){const u=back(a,abs(b));return[u,find(u,1,abs(b),0,o.top)]}
  let u=clamp(a,ua,ub),s=0;const down=u=>find(u,0,b,typeof o.side==='number'?o.side:o.side(u),n-1);for(let k=0;k<5;k++){s=down(u);const q=back(a,at(u,s)[2]);if(abs(q-u)<1e-5)break;u=q}s=down(u);
  // round noses: the steps above can run past the place, then it is closed in from both sides
  if(a>ua&&a<ub&&abs(at(u,s)[0]-a)>.003){let lo=ua,hi=ub;for(let k=0;k<20;k++){const m=(lo+hi)/2;if(at(m,down(m))[0]>a)hi=m;else lo=m}u=(lo+hi)/2;s=down(u)}return[u,s]};
 const point=(v,a,b,c=0)=>{const[u,s]=inv(v,a,b);let p=at(u,s);if(c)p=plus(p,nor(u,s),c);if((v==='t'&&b<0)||(v==='f'&&a<0))p[2]=-p[2];return p};
 /* way across the net from its first line, in metres: with it pictures can lie on the net without a break (materials with userData.net = height of the picture in metres, both sides together) */
 const way=(u,s)=>{const c=sect(u),i=clamp(floor(s),0,n-2);let w=0;for(let j=0;j<i;j++)w+=hypot(c.P[j+1][0]-c.P[j][0],c.P[j+1][1]-c.P[j][1]);return w+hypot(val(c,i,s-i,0)-c.P[i][0],val(c,i,s-i,1)-c.P[i][1])};
 /* [u,s] of the place on the net that lies nearest to a point in space; a = [u from, to, line from, to] */
 const near=(p,[a,b,c,d]=[ua,ub,0,n-1])=>{let u=(a+b)/2,s=(c+d)/2,w=(b-a)/2,h=(d-c)/2,k=12;for(let r=0;r<9;r++){let m=1e9,x=u,y=s;for(let i=-k;i<=k;i++)for(let j=-k;j<=k;j++){const e=clamp(u+w*i/k,a,b),f=clamp(s+h*j/k,c,d),q=at(e,f),l=hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2]);if(l<m){m=l;x=e;y=f}}u=x;s=y;w*=r?.4:.2;h*=r?.4:.2;k=2}return[u,s]};
 const S={o,at,nor,inv,point,way,near,lines:L,cuts,
  /* a region: another material (m), sunk in by d, or a hole (m = null). r = radius of its corners, q = 1 or -1 for one side only */
  cut(v,p,m,c={}){if(c.fine&&!full)return S;let P=Shape.round(c.q===-1&&v!=='v'?p.map((x,i)=>i%2===(v==='t'?1:0)?-x:x):p,c.r??.012,full?4:1);const zi=v==='t'?1:v==='f'?0:-1;
   if(zi>=0){const o2=[];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];if(a[zi]>=0)o2.push(a);if(a[zi]>=0!==b[zi]>=0){const t=a[zi]/(a[zi]-b[zi]);o2.push([lerp(a[0],b[0],t),lerp(a[1],b[1],t)])}}P=o2}
   const Q=[],step=c.L||(full?.03:.09),N=v==='n'?[1,.15]:[1,1];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],k=max(1,ceil(hypot((a[0]-b[0])*N[0],(a[1]-b[1])*N[1])/step));for(let j=0;j<k;j++)Q.push(inv(v,lerp(a[0],b[0],j/k),lerp(a[1],b[1],j/k)))}
   if(Q.length>2)cuts.push({id:++serial,n:Q,m,...c});return S},
  /* a line [u,s,...] with more points on an even curve through the given ones; it stays sharp where it turns by more than 40 degrees */
  soft(p,k=full?4:1){const N=p.length/2,P=i=>[p[i*2],p[i*2+1]],A=i=>at(...P(i)),hard=i=>{if(i<=0||i>=N-1)return true;const a=unit(sub(A(i),A(i-1))),b=unit(sub(A(i+1),A(i)));return!a||!b||dot(a,b)<.766},o=[];if(k<2)return p;
   for(let i=0;i<N-1;i++){const b=P(i),c=P(i+1),a=hard(i)?b:P(i-1),d=hard(i+1)?c:P(i+2);for(let j=0;j<k;j++){const t=j/k;for(let v=0;v<2;v++)o.push(.5*(2*b[v]+(c[v]-a[v])*t+(2*a[v]-5*b[v]+4*c[v]-d[v])*t*t+(3*b[v]-a[v]-3*c[v]+d[v])*t*t*t))}}return[...o,...P(N-1)]},
 /* outline of a band along a line on the net ([u,s,...], view n), w metres wide everywhere (or a function of the way, 0..1), its bends rounded off */
  strip(p,w,k=full?4:1){const W=typeof w==='function'?w:()=>w,q=S.soft(p,k),o=[],h=1e-3,A=(u,s)=>at(clamp(u,ua,ub),clamp(s,0,n-1)),len=(a,b)=>hypot(...sub(a,b));
   for(let i=0;i<q.length;i+=2)o.push([q[i],q[i+1]]);
   const L=[],R2=[];o.forEach(([u,s],i)=>{const q=at(u,s),gu=max(.2,len(A(u+h,s),A(u-h,s))/(min(u+h,ub)-max(u-h,ua))),up=s+h<=n-1?len(A(u,s+h),q)/h:0,dn=s-h>=0?len(q,A(u,s-h))/h:0,g=max(.004,(up&&dn)?(up+dn)/2:up||dn),[a,b]=o[max(0,i-1)],[c,d]=o[min(o.length-1,i+1)],x=(c-a)*gu,y=(d-b)*g,l=hypot(x,y)||1,e=W(i/(o.length-1))/2,du=-y/l*e/gu,m=x/l*e,ds=(t)=>t/max(.004,(t>0?up||dn:dn||up));L.push(u+du,s+ds(m));R2.unshift(u-du,s+ds(-m))});return[...L,...R2]},
  seam(v,p,w=.0045,m=M.hole,c={}){return full?S.cut(v,v==='n'?S.strip(p,w):Shape.strip(p,w),m,{r:0,fine:true,...c}):S},
  ring(v,a,b,r,m,c={}){const p=[],k=c.k||(full?44:20);for(let i=0;i<k;i++)p.push(a+r*cos(i/k*2*PI),b+r*(c.e||1)*sin(i/k*2*PI));return S.cut(v,p,m,{...c,r:0})},
  /* tools for a drawing: the same names as for the tails */
  tool(v){const map=(a,b,c=0)=>point(v,a,b,c),sym=(a,b,c)=>{const p=map(a,b,c);p[2]=-p[2];return p},Z=v==='n'?(full?.16:.1):1,sq=p=>Z===1?p:p.map((x,i)=>i%2?x*Z:x),un=f=>Z===1?f:(a,b,c)=>f(a,b/Z,c),T={map, // on the net itself a step from line to line counts like ~10 cm
   one:(p,c0,c1,m,k={},f=map)=>add(Shape.plate(Shape.round(sq(p),k.r??.006,full?3:1),c0,c1,{map:un(f),L:full?k.L??.08:k.R??.17,bevel:full?k.b??.002:0,holes:(k.holes||[]).map(h=>Shape.round(sq(h),k.r??.006,full?3:1))}),m),
   put:(p,c0,c1,m,k={})=>{if(k.fine&&!full)return;T.one(p,c0,c1,m,k);T.one(p,c0,c1,m,k,sym)},
   line:(p,w,k={})=>{const e=Shape.strip(p,w,...(k.t||[1,1])),c=k.c??.004;for(const f of k.one?[map]:[map,sym]){if(k.bed)T.one(Shape.grow(e,k.bed),c-.02,c-.003,k.bm||M.gloss,{r:.004,b:.001,L:k.L,R:k.R},f);T.one(e,c-.006,c+.002,k.m,{r:k.r??.002,b:.0008,L:k.L??.06,R:k.R},f)}},
   mesh:(p,c=-.02,k={})=>{for(const f of k.one?[map]:[map,sym])add(Shape.sheet(Shape.round(sq(p),k.r??.012,full?3:1),{map:(a,b)=>f(a,b/Z,c),L:full?.1:.2,uv:(a,b)=>[a/(k.s||.021),(Z===1?b:way(a,b/Z))/(k.s||.021)/1.734]}),full?k.m||M.mesh:M.carbon)}};return T},
  /* everything is cut and becomes geometry. base = material of the rest */
  build(base){
   const Lu=(o.L||.045)*(full?1:o.rough||3.2),Ls=(o.Ls||.035)*(full?1:o.rough||3),us=[];{const k=max(1,ceil((ub-ua)/Lu));for(let i=0;i<=k;i++)us.push(lerp(ua,ub,i/k));for(const x of o.ux||[])if(us.every(u=>abs(u-x)>.002))us.push(x);us.sort((a,b)=>a-b)}
   const ls=[0];for(let i=0;i<n-1;i++){let l=0;for(let k=0;k<=12;k++){const c=sect(lerp(ua,ub,k/12)).P;l=max(l,hypot(c[i][0]-c[i+1][0],c[i][1]-c[i+1][1]))}const k=clamp(ceil(l/Ls),full?3:1,16),d=min(.008/max(.02,l),.2/k),ka=full&&[0,1,2,3,4].some(j=>K[i](lerp(ua,ub,j/4))>.02),kb=full&&[0,1,2,3,4].some(j=>K[i+1](lerp(ua,ub,j/4))>.02);if(ka&&(i>0||!o.mirror||1))ls.push(i+d);for(let j=1;j<k;j++)ls.push(i+j/k);if(kb)ls.push(i+1-d);ls.push(i+1)}
   const sides=cuts.some(r=>r.q)?[1,-1]:[0];
   for(const q of sides){const sets=weave(us,ls,[...cuts.filter(r=>!r.q||!q||r.q===q),...(S.keep?[S.keep]:[])],base);for(const[m,g]of sets)for(const k of q?[q]:[1,-1]){if(!o.mirror&&k<0&&!q)continue;{add(finish(g,k,m),m);if(full&&S.lined&&m!==M.pane)add(finish(g,k,M.well),M.well)}}
    for(const r of cuts)if((r.d||r.rim)&&(!r.q||!q||r.q===q))for(const k of q?[q]:o.mirror?[1,-1]:[1])edge(r,k)}},
  /* the closed outline of one end, (across, up) from the middle of the top to the middle of the bottom */
  outline(u,k=full?10:4){const p=[];for(let i=0;i<n-1;i++)for(let j=0;j<k;j++){const c=sect(u);p.push([val(c,i,j/k,1),val(c,i,j/k,0)])}const c=sect(u).P[n-1];p.push([c[1],c[0]]);p.push([0,c[0]]);return p}};
 const shift=(r,u,s)=>r.dir?[r.dir[0]*r.d,r.dir[1]*r.d,r.dir[2]*r.d]:(m=>[-m[0]*r.d,-m[1]*r.d,-m[2]*r.d])(nor(u,s));
 /* wall around a region that lies deeper or higher, and a bead along its edge */
 const edge=(r,k)=>{const a=[],b=[],ok=[],no=[],N=r.n.length;let up=[0,0,0];for(const[u,s]of r.n){const p=at(u,s),m=nor(u,s),d=r.d?shift(r,u,s):[0,0,0],f=r.from?plus(p,m,-r.from):p;no.push((o.end&&u>ub-1e-4)||!!r.skip?.(p));ok.push((!o.mirror||abs(p[2])>1e-4)&&s<n-1-1e-4&&!no.at(-1));up=plus(up,m);const e=plus(p,d);a.push([f[0],f[1],f[2]*k]);b.push([e[0],e[1],e[2]*k])}
  if(r.d&&r.wall!==0){const p=[];for(let i=0;i<N;i++){const j=(i+1)%N;if(!ok[i]&&!ok[j])continue;p.push(...a[i],...a[j],...b[j],...a[i],...b[j],...b[i])}if(p.length){const w=r.wall||M.dark;add(Shape.soft(Shape.geo(p)),w);if(w.side!==2){const q=[];for(let i=0;i<p.length;i+=9)q.push(...p.slice(i,i+3),...p.slice(i+6,i+9),...p.slice(i+3,i+6));add(Shape.soft(Shape.geo(q)),w)}}
   if(!r.m&&r.cap!==0){const q=[],f=r.n.map(v=>new THREE.Vector2(v[0],v[1]));for(const t of THREE.ShapeUtils.triangulateShape(f,[])){const[x,y,z]=t.map(i=>b[i]);q.push(...x,...y,...z,...x,...z,...y)}if(q.length)add(Shape.soft(Shape.geo(q)),M.hole)}} // the end of a duct is closed
  if(r.rim&&full){const open=ok.indexOf(false),P=[];if(open<0)P.push(...a);else{let i=open;while(!ok[i%N]&&i<open+N)i++;for(let c=0;c<N&&ok[(i+c)%N];c++)P.push(a[(i+c)%N]);const e=(i-1+N)%N,f=(i+P.length)%N;if(!no[e])P.unshift(a[e]);if(!no[f])P.push(a[f])}if(P.length>2)add(Shape.bead(P,r.rim,{closed:open<0,up:unit([up[0],up[1],up[2]*k])||[0,1,0]}),r.lip||M.gloss)}};
 /* cuts the regions into the cells of the net. Every cell stays convex and keeps to one strip between two lines, so creases survive */
 function weave(us,ls,regs,base){
  const E=1e-7,X={m:null},cut=new Map(),nu=us.length-1,ns=ls.length-1,who=new Array(nu*ns).fill(null),B=new Map(),bp=(k,v)=>{const a=B.get(k);a?a.push(v):B.set(k,[v])};
  const T=regs.map(r=>{const g=[],p=r.n;let a=1e9,b=-1e9,c=1e9,d=-1e9;for(let i=0;i<p.length;i++){const A=p[i],C=p[(i+1)%p.length];a=min(a,A[0]);b=max(b,A[0]);c=min(c,A[1]);d=max(d,A[1]);if(abs(A[0]-C[0])+abs(A[1]-C[1])>1e-8)g.push([A[0],A[1],C[0],C[1]])}
   return{r,g,a,b,c,d,keep:r.keep,in:(x,y)=>{let w=false;for(const[a,b,c,d]of g)if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)w=!w;return w}}});
  const split=(q,e)=>{const p=q.p,k=p.length,dx=e[2]-e[0],dy=e[3]-e[1],l=hypot(dx,dy),d=p.map(v=>(dx*(v[1]-e[1])-dy*(v[0]-e[0]))/l);let a=0,b=0;for(const v of d){if(v>E)a=1;if(v<-E)b=1}if(!a||!b)return[q];const A=[],C=[],Z=[];
   for(let i=0;i<k;i++){const j=(i+1)%k,v=p[i],w=p[j];if(d[i]>=-E)A.push(v);if(d[i]<=E)C.push(v);if(abs(d[i])<=E)Z.push(v);if((d[i]>E&&d[j]<-E)||(d[i]<-E&&d[j]>E)){const t=d[i]/(d[i]-d[j]),z=[lerp(v[0],w[0],t),lerp(v[1],w[1],t)];A.push(z);C.push(z);Z.push(z)}}
   let lo=1e9,hi=-1e9;for(const v of Z){const t=((v[0]-e[0])*dx+(v[1]-e[1])*dy)/(l*l);lo=min(lo,t);hi=max(hi,t)}if((min(1,hi)-max(0,lo))*l<1e-6)return[q];return[{p:A,r:q.r},{p:C,r:q.r}]};
  const mid=p=>{let x=0,y=0;for(const v of p){x+=v[0];y+=v[1]}return[x/p.length,y/p.length]};
  for(let i=0;i<nu;i++)for(let j=0;j<ns;j++){const u0=us[i],u1=us[i+1],s0=ls[j],s1=ls[j+1];let P=null,m=null;const all=x=>{if(P)for(const q of P)q.r=x;else m=x};
   for(const t of T){if(u1<=t.a||u0>=t.b||s1<=t.c||s0>=t.d){if(t.keep)all(X);continue}
    const g=[];for(const e of t.g){if(max(e[0],e[2])<=u0||min(e[0],e[2])>=u1||max(e[1],e[3])<=s0||min(e[1],e[3])>=s1)continue;const dx=e[2]-e[0],dy=e[3]-e[1],f=(x,y)=>dx*(y-e[1])-dy*(x-e[0]),a=f(u0,s0),b=f(u1,s0),c=f(u1,s1),d=f(u0,s1);if((a>=-E&&b>=-E&&c>=-E&&d>=-E)||(a<=E&&b<=E&&c<=E&&d<=E))continue;g.push(e)}
    const mine=t.keep?X:t.r;if(!g.length){if(t.in((u0+u1)/2,(s0+s1)/2)!==!!t.keep)all(mine);continue}
    P??=[{p:[[u0,s0],[u1,s0],[u1,s1],[u0,s1]],r:m}];for(const e of g)P=P.flatMap(q=>split(q,e));for(const q of P){const c=mid(q.p);if(t.in(c[0],c[1])!==!!t.keep)q.r=mine}}
   if(P){cut.set(i*ns+j,P);for(const q of P)for(const[u,s]of q.p){if(abs(s-s0)<E)bp('h'+i+'_'+j,[u,s0]);else if(abs(s-s1)<E)bp('h'+i+'_'+(j+1),[u,s1]);if(abs(u-u0)<E)bp('v'+i+'_'+j,[u0,s]);else if(abs(u-u1)<E)bp('v'+(i+1)+'_'+j,[u1,s])}}else who[i*ns+j]=m}
  const sets=new Map(),vert=(u,s,i,r,b)=>{const m=r?r.m:b;let g=sets.get(m);if(!g)sets.set(m,g={p:[],n:[],i:[],k:new Map()});const key=R(u*1e6)+'_'+R(s*1e5)+(full?'':'_'+i)+(r?.d?'r'+r.id:'');let k=g.k.get(key);if(k===undefined){k=g.p.length/3;g.k.set(key,k);let p=at2(u,i,clamp(s-i,0,1));const n=full?nor(u,s):nor1(u,i,clamp(s-i,0,1));if(r?.d)p=plus(p,shift(r,u,s));g.p.push(...p);g.n.push(...n);if(m.userData.net)(g.t??=[]).push((u-ua)/(ub-ua),way(u,s))}return k};
  const far=(g,a,b)=>hypot(g.p[a*3]-g.p[b*3],g.p[a*3+1]-g.p[b*3+1],g.p[a*3+2]-g.p[b*3+2]);
  for(let i=0;i<nu;i++)for(let j=0;j<ns;j++){const P=cut.get(i*ns+j),st=clamp(floor((ls[j]+ls[j+1])/2),0,n-2),pts=['h'+i+'_'+j,'h'+i+'_'+(j+1),'v'+i+'_'+j,'v'+(i+1)+'_'+j].flatMap(k=>B.get(k)||[]),sq=[[us[i],ls[j]],[us[i+1],ls[j]],[us[i+1],ls[j+1]],[us[i],ls[j+1]]];
   if(!P){const r=who[i*ns+j];if(r===X||(r&&!r.m))continue;const extra=pts.some(([u,s])=>sq.every(c=>abs(c[0]-u)+abs(c[1]-s)>1e-6));if(!extra){const[a,b,c,d]=sq.map(v=>vert(v[0],v[1],st,r,base)),g=sets.get(r?r.m:base);if(far(g,a,c)<=far(g,b,d))g.i.push(a,b,c,a,c,d);else g.i.push(a,b,d,b,c,d);continue}}
   const Q=P||[{p:sq,r:who[i*ns+j]}];if(P)for(const q of P)pts.push(...q.p);
   for(const q of Q){if(q.r===X||(q.r&&!q.r.m))continue;const p=q.p,k=p.length;let A=0;for(let a=0;a<k;a++){const b=(a+1)%k;A+=p[a][0]*p[b][1]-p[b][0]*p[a][1]}if(abs(A)<1e-9)continue;const o2=[];let more=false;
    for(let a=0;a<k;a++){const v=p[a],w=p[(a+1)%k],dx=w[0]-v[0],dy=w[1]-v[1],l=hypot(dx,dy);o2.push(v);if(l<1e-7)continue;const on=[];for(const z of pts){const t=((z[0]-v[0])*dx+(z[1]-v[1])*dy)/(l*l);if(t*l>1e-6&&(1-t)*l>1e-6&&abs(dx*(z[1]-v[1])-dy*(z[0]-v[0]))/l<1e-6)on.push([t,z])}if(on.length){more=true;on.sort((x,y)=>x[0]-y[0]);let l0=-1;for(const[t,z]of on)if(t-l0>1e-6){o2.push(z);l0=t}}}
    const ids=o2.map(v=>vert(v[0],v[1],st,q.r,base)),g=sets.get(q.r?q.r.m:base);if(more&&o2.length>4){const c=mid(p),m=vert(c[0],c[1],st,q.r,base);for(let a=0;a<ids.length;a++)g.i.push(m,ids[a],ids[(a+1)%ids.length])}else for(let a=1;a<ids.length-1;a++)g.i.push(ids[0],ids[a],ids[a+1])}}
  return sets}
 const finish=(g,k,m)=>{const e=new THREE.BufferGeometry(),p=new Float32Array(g.p),q=new Float32Array(g.n),turn=sg*k<0,I=new Array(g.i.length);if(k<0)for(let i=2;i<p.length;i+=3){p[i]=-p[i];q[i]=-q[i]}for(let i=0;i<I.length;i+=3){I[i]=g.i[i];I[i+1]=g.i[i+(turn?2:1)];I[i+2]=g.i[i+(turn?1:2)]}
  e.setAttribute('position',new THREE.BufferAttribute(p,3));e.setAttribute('normal',new THREE.BufferAttribute(q,3));if(g.t){const t=new Float32Array(g.t);for(let i=1;i<t.length;i+=2)t[i]=.5+k*t[i]/m.userData.net;e.setAttribute('uv',new THREE.BufferAttribute(t,2))}else if(m.map){const t=[],[a,b]=m.userData.uv||[1,1];for(let i=0;i<p.length;i+=3){const x=abs(q[i]),y=abs(q[i+1]),z=abs(q[i+2]);t.push(...(y>=x&&y>=z?[p[i]/a,p[i+2]/b]:z>=x?[p[i]/a,p[i+1]/b]:[p[i+2]/a,p[i+1]/b]))}e.setAttribute('uv',new THREE.Float32BufferAttribute(t,2))}e.setIndex(I);return e};
 return S}
return{net,track,lerp,clamp,ss,sub,plus,cross,dot,unit};
})();
