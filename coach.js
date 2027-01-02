/* The coachbuilder: puts a whole car around a net (skin.js). Shell, nose and tail, glass, wheels, mirrors, lips, blades.
   s = description of the car, p = its colours, kit = parts from the garage, H = the workshop of cars.js */
const Coach=(()=>{
const{net,track,lerp,clamp,ss,sub,plus,cross,dot,unit}=Skin,{abs,min,max,hypot,PI,cos,sin,sqrt}=Math,rad=PI/180;
const mesh=(g,m)=>new THREE.Mesh(g,m);
/* pictures on plain shapes (carbon weave): laid on from the side each face looks to */
const project=(g,m)=>{if(!m.map||!m.userData.uv||g.attributes.uv)return g;const p=g.attributes.position,n=g.attributes.normal,t=[],[a,b]=m.userData.uv;for(let i=0;i<p.count;i++){const x=abs(n.getX(i)),y=abs(n.getY(i)),z=abs(n.getZ(i));t.push(...(y>=x&&y>=z?[p.getX(i)/a,p.getZ(i)/b]:z>=x?[p.getX(i)/a,p.getY(i)/b]:[p.getZ(i)/a,p.getY(i)/b]))}g.setAttribute('uv',new THREE.Float32BufferAttribute(t,2));return g};
const turned=(pts,seg,deg=32)=>Shape.soft(new THREE.LatheGeometry(pts.map(q=>new THREE.Vector2(q[0],q[1])),seg),deg).rotateX(PI/2);

/* ---------- wheels. They look outwards along +z. k = style: n spokes of a kind, colours m (spokes), face (bright front), lip, dish = how deep the middle lies ---------- */
const KIND={
 // pairs of slim spokes that meet at the hub
 twin:(k,r0,r1)=>{const o=[];for(const q of[-1,1]){const a=k.w0??.012,b=k.w1??.016,d=(k.gap??.13)*r1,e=(k.in??.035);o.push([r0,q*e-a,r1,q*d-b,r1,q*d+b,r0,q*e+a])}return o},
 // one stem that forks towards the rim
 wye:(k,r0,r1)=>{const a=k.w0??.022,b=k.w1??.012,f=lerp(r0,r1,k.fork??.42),d=(k.gap??.24)*r1;return[[r0,-a,f,-a*.85,r1,-d-b,r1,-d+b,f+(r1-r0)*.14,0,r1,d-b,r1,d+b,f,a*.85,r0,a]]},
 // curved blades
 swirl:(k,r0,r1)=>{const a=k.w0??.014,b=k.w1??.024,t=(k.turn??.3)*r1,L=[],O=[];for(let i=0;i<=6;i++){const s=i/6,x=lerp(r0,r1,s),y=t*s*s,w=lerp(a,b,s);L.push(x,y-w);O.unshift(x,y+w)}const q=[];for(let i=0;i<O.length;i+=2)q.push(O[i],O[i+1]);return[[...L,...q]]},
 // two ribs side by side that meet far out and part again towards the rim
 knot:(k,r0,r1)=>{const P=[],w=k.w0??.0062,f=(k.fork??.7)*r1,d=(k.gap??.13)*r1,e=k.in??.016,bar=(a,b,c,d,h)=>{const l=hypot(c-a,d-b),x=(d-b)/l*h,y=(c-a)/l*h;P.push([a+x,b-y,c+x,d-y,c-x,d+y,a-x,b+y])};for(const q of[-1,1]){bar(r0,q*e,f+.006,q*w*.55,w);bar(f-.006,0,r1,q*d,w*.92)}return P},
 // straight spokes
 bar:(k,r0,r1)=>{const a=k.w0??.02,b=k.w1??.014;return[[r0,-a,r1,-b,r1,b,r0,a]]},
 // open frames: two long spokes to the rim, inside them a stem that forks at both ends
 cage:(k,r0,r1)=>{const P=[],w=k.w0??.008,bar=(a,b,c,d,h)=>{const l=hypot(c-a,d-b),x=(d-b)/l*h,y=(c-a)/l*h;P.push([a+x,b-y,c+x,d-y,c-x,d+y,a-x,b+y])};bar(.69*r1,0,.4*r1,0,w*.9);for(const q of[-1,1]){bar(r0,q*.016,.952*r1,q*.306*r1,w);bar(.94*r1,q*.295*r1,.69*r1,0,w*.8);bar(.43*r1,0,.31*r1,q*.105*r1,w*.8)}return P},
 // dark spokes, beside each one a bright frame that leans against the rim (o.line, drawn in k.face)
 fang:(k,r0,r1)=>{const a=k.w0??.014,b=k.w1??.011,w=k.w??.0048,P=(r,t)=>[r*r1*cos(t*rad),r*r1*sin(t*rad)],h=P(.2,9),o=[[...P(.2,-2),...P(.6,-3),...P(1,-3.4),...P(1,3.4),...P(.6,7),...P(.2,20)]],L=[P(.985,1),P(.705,34),P(.79,38.5),P(1,27)];o.line=[];for(let i=0;i<3;i++){const[p,q]=[L[i],L[i+1]],l=hypot(q[0]-p[0],q[1]-p[1]),x=(q[0]-p[0])/l*w,y=(q[1]-p[1])/l*w;o.line.push([p[0]-x+y,p[1]-y-x,q[0]+x+y,q[1]+y-x,q[0]+x-y,q[1]+y+x,p[0]-x-y,p[1]-y+x])}return o},
 // long thin ribs, and between them short double ones: from their foot lines run to the rim and to both neighbours (o.line = bright edges)
 lace:(k,r0,r1)=>{const P=(r,t)=>[r*r1*cos(t*rad),r*r1*sin(t*rad)],w=k.w??.0038,bar=(p,q,h,e=0)=>{const l=hypot(q[0]-p[0],q[1]-p[1]),x=(q[0]-p[0])/l,y=(q[1]-p[1])/l;p=[p[0]+y*e,p[1]-x*e];q=[q[0]+y*e,q[1]-x*e];return[p[0]+y*h,p[1]-x*h,q[0]+y*h,q[1]-x*h,q[0]-y*h,q[1]+x*h,p[0]-y*h,p[1]+x*h]},c=r0/r1,N=P(.63,-34),d=.036*r1,A=[[P(c,8),P(.43,2.5)],[P(.43,2.5),P(1,0)],[N,P(1,-10)],[P(.27,-13),N],[N,P(.4,-69)]],o=[bar(P(.6,-34),P(1,-34),d+.004)];o.line=[bar(N,P(1,-34),w,d),bar(N,P(1,-34),w,-d)];for(const[p,q]of A){o.push(bar(p,q,w+.004));o.line.push(bar(p,q,w))}return o},
 // open stars: two sharp-edged spokes run to the rim, between them a stem that forks towards both of them at either end (o.solid)
 gem:(k,r0,r1,full)=>{const o=[],t=[],W=k.w0??.008,e=k.w1??.0034,h=.002,d=k.deep??.026,bar=(a,b,c,f,m=1)=>{const l=hypot(c-a,f-b),x=(c-a)/l,y=(f-b)/l,A=s=>[[-W,-d],[-e,h],[e,h],[W,-d]].map(([v,z])=>[lerp(a,c,s)*r1-y*v,lerp(b,f,s)*r1+x*v,z]),q=(s,v)=>[lerp(a,c,s)*r1-y*v,lerp(b,f,s)*r1+x*v];for(let i=0;i<m;i++){const P=A(i/m),Q=A((i+1)/m);for(let j=0;j<3;j++)t.push(...P[j],...Q[j],...Q[j+1],...P[j],...Q[j+1],...P[j+1])}o.line.push([...q(0,-e),...q(1,-e),...q(1,e),...q(0,e)])},m=full?2:1;o.line=[];for(const q of[-1,1]){bar(r0/r1,q*.105,.958,q*.302,m*2);bar(.95,q*.298,.69,0,m);bar(.44,0,.33,q*.145)}bar(.7,0,.42,0,m);o.solid=t;return o},
 // wide arms with sharp shoulders
 arm:(k,r0,r1)=>{const a=k.w0??.03,b=k.w1??.05,m=lerp(r0,r1,.62);return[[r0,-a,m,-a*.9,r1,-b,r1,b,m,a*.9,r0,a]]},
 // thorns: two slopes that meet in a ridge and run out to a tip (o.solid = triangles with a height above the dish)
 kite:(k,r0,r1)=>{const a=k.w0??.014,b=k.w1??.03,R=(k.tip??.7)*r1,x=lerp(r0,R,k.mid??.36),o=[],t=[];for(const q of[-1,1]){const A=[r0,q*a,-.006],B=[r0,0,.006],C=[x,0,k.high??.02],D=[x,q*b*(q>0?1:.62),-.012],E=[R,0,.006],F=[R,q*.004,-.004],f=(...p)=>{for(let i=1;i<p.length-1;i++)t.push(...p[0],...(q>0?[...p[i],...p[i+1]]:[...p[i+1],...p[i]]))},l=([x,y])=>[x,y,-.04];f(B,C,D,A);f(C,E,F,D);f(A,D,l(D),l(A));f(D,F,l(F),l(D))}o.solid=t;return o}};
function wheel(B,x,q,zo,w,k){
 const{M,full,p}=B,R=x>0&&B.s.front||B.s.wheel,r=R*(k.r??.81),h=w/2,o=new THREE.Group(),g=new THREE.Group(),put=(e,m)=>{g.add(mesh(project(e,m),m));return e},seg=full?72:18,mid=(a,b,t)=>lerp(a,b,t);
 const rub=[];{const H=(a,b)=>rub.push([a,b]);if(full){H(r-.01,-h+.03);H(r+.006,-h+.006);H(r+.016,-h);H(mid(r,R,.5),-h-.008);H(mid(r,R,.52),-h-.0065);H(mid(r,R,.8),-h-.005);H(R*.966,-h+.01);H(R*.989,-h+.028);H(R,-h+.05);for(const z of[-.52,-.18,.18,.52]){const c=z*h;H(R,c-.006);H(R-.007,c-.005);H(R-.007,c+.005);H(R,c+.006)}H(R,h-.05);H(R*.989,h-.028);H(R*.966,h-.01);H(mid(r,R,.8),h+.005);H(mid(r,R,.52),h+.0065);H(mid(r,R,.5),h+.008);H(r+.016,h);H(r+.006,h-.006);H(r-.01,h-.03)}else{H(r,-h);H(R*.96,-h);H(R,-h+.05);H(R,h-.05);H(R*.96,h);H(r,h)}}
 put(turned(rub,seg),M.rubber);put(turned([[R-.001,-h+.058],[R+.0012,-h+.064],[R+.0012,h-.064],[R-.001,h-.058]],seg),M.tread);
 if(k.band){const c=mid(r,R,k.bandAt??.3);const d=(k.bandW??.008)/2;if(k.arcs)for(const[a0,a1]of k.arcs){const e=new THREE.RingGeometry(c-d,c+d,full?48:9,1,a0*rad,(a1-a0)*rad);e.translate(0,0,h+.0092);put(e,B.flat(k.band,.5))}else put(turned([[c+d,h+.005],[c+d,h+.0092],[c-d,h+.0092],[c-d,h+.005]],seg),B.flat(k.band,.5))}
 // marks of colour on the tyre: [colour, how far out, half height, [[from, to (degrees), how many blocks],...]]
 if(k.marks&&full){const[col,at,d,A]=k.marks,c=mid(r,R,at)+d;for(const[a0,a1,n]of A)for(let i=0;i<n;i++){const a=(a0+(a1-a0)*i/n)*rad,b=(a1-a0)/n*.74*rad,e=new THREE.RingGeometry(c-d,c+d,4,1,a,b);e.translate(0,0,h+.0088);put(e,B.flat(col,.6))}}
 const sp=k.m||M.rim,lip=k.lip||sp,z1=h-.014,z0=h-(k.dish??.055),r0=k.r0??.034,r1=r*.955,dish=a=>lerp(z0,z1,clamp(a/r1,0,1)**(k.bend??1.7));
 put(turned(full?[[r+.006,h-.012],[r+.009,h-.002],[r+.004,h+.002],[r-.006,h-.001],[r-.013,h-.012],[r-.02,h-.05],[r-.03,-h+.05],[r-.012,-h+.02],[r+.004,-h+.012]]:[[r+.006,h-.004],[r-.02,h-.04],[r-.02,-h+.02]],seg),B.both(lip));
 if(k.edge)put(turned([[r+.0085,h],[r+.005,h+.0045],[r-.003,h+.0035],[r-.009,h-.004],[r-.011,h-.012]],seg),k.edge);
 const shop=Parts.rim[B.kit.r];if(shop)shop(g,r*.97,w,full,p);else{ // wheels from the garage take the place of the spokes
 const c0=k.t??.03,th=a=>lerp(1.35,.8,clamp(a/r1,0,1));
 const outs=(KIND[k.kind||'twin'])(k,r0,r1,full),geos=[];for(const u of outs){const e=Shape.round(u,k.round??.006,full?3:1),f=(a,b,c)=>{const d=hypot(a,b);return[a,b,dish(d)+(c<0?c*th(d):c)]};geos.push([Shape.plate(e,-c0,0,{map:f,bevel:full?.0035:0,seg:1,L:full?.05:0}),sp]);if(k.face&&full&&!outs.line)geos.push([Shape.plate(Shape.round(Shape.grow(u,-.0045),.004,3),-.001,.0012,{map:f,bevel:0,L:.05}),k.face])}
 if(outs.solid){const t=outs.solid.slice();for(let i=0;i<t.length;i+=3)t[i+2]+=dish(hypot(t[i],t[i+1]));geos.push([Shape.soft(Shape.geo(t),20),sp])}
 for(const u of outs.line||[])geos.push([Shape.plate(Shape.round(u,0,1),-.016,.004,{map:(a,b,c)=>[a,b,dish(hypot(a,b))+c],bevel:full?.0015:0,L:full?.06:0}),k.face||M.silver]);
 for(let i=0;i<k.n;i++)for(const[e,m]of geos){const b=mesh(e,m);b.rotation.z=i/k.n*2*PI+(k.phase||0);g.add(b)}
 if(k.ring){const a=k.ring.r0*r,b=k.ring.r1*r,N=full?64:20,c=(t,n=N)=>Array.from({length:n},(_,i)=>[t*cos(i/n*2*PI),t*sin(i/n*2*PI)]),hs=[c(a).reverse()];if(k.ring.n&&full)for(let i=0;i<k.ring.n;i++){const e=i/k.ring.n*2*PI,d=PI/k.ring.n*(k.ring.w??.62),f=mid(a,b,k.ring.a??.2),l=mid(a,b,k.ring.b??.8),s=k.ring.skew||0;hs.push(Shape.round([f*cos(e-d),f*sin(e-d),f*cos(e+d),f*sin(e+d),l*cos(e+d+s),l*sin(e+d+s),l*cos(e-d+s),l*sin(e-d+s)],.004,2))}put(Shape.plate(c(b),-.016,0,{holes:hs,map:(x,y,z)=>[x,y,dish(hypot(x,y))+z+.003],bevel:full?.0025:0}),k.ring.m||M.carbon)}
 const hub=[[0,z0+.012],[.024,z0+.012],[.03,z0+.006],[r0+.018,z0+.002],[r0+.024,z0-.006],[r0+.024,z0-.05]];put(turned((full?hub:[hub[0],hub[3],hub[5]]).reverse(),full?36:10),k.hub||sp); // from the outside to the middle, so that it looks outwards
 const nut=k.nut||M.steel;if(k.bolts!==0&&full&&!k.lock)for(let i=0;i<5;i++){const a=i/5*2*PI+.3,e=new THREE.CylinderGeometry(.0065,.0075,.014,6);e.rotateX(PI/2);e.translate(.036*cos(a),.036*sin(a),z0+.004);put(Shape.soft(e),M.steel)}
 if(k.gear&&full){const n=k.gear.n||14,e=Array.from({length:n*4},(_,i)=>{const a=(i+.5)/n/4*2*PI,d=k.gear.r*(i%4<2?1:.84);return[d*cos(a),d*sin(a)]});put(Shape.plate(e,z0-.01,z0+.022,{bevel:.0015}),nut);put(turned([[0,z0+.028],[k.gear.r*.56,z0+.027],[k.gear.r*.6,z0+.02]].reverse(),28),M.gloss)}else if(k.lock!==0){const e=new THREE.CylinderGeometry(.019,.024,.026,6);e.rotateX(PI/2);e.translate(0,0,z0+.02);put(Shape.soft(e),nut)}}
 // brake: disc with holes, bell, caliper (behind the front axle, before the rear one, the same on both sides)
 const zd=h-.115,rd=r*.86;put(turned([[r*.46,zd-.016],[rd,zd-.016],[rd,zd+.016],[r*.46,zd+.016]],full?56:14),B.both(k.disc||M.disc));put(turned([[0,zd+.03],[r*.3,zd+.03],[r*.47,zd+.012],[r*.48,zd-.01]],full?36:10),M.gun);
 if(full){const e=[];for(let i=0;i<30;i++)for(let j=0;j<3;j++){const a=(i+j*.34)/30*2*PI,d=lerp(r*.54,rd*.94,j/2),c=new THREE.CircleGeometry(.0046,6);c.translate(d*cos(a),d*sin(a),zd+.0168);put(c.toNonIndexed(),M.hole)}}
 {const a0=((q<0)===(x<0)?k.calAt??168:180-(k.calAt??168))*rad,d=(full?30:26)*rad,N=full?9:3,I=[],O=[];for(let i=0;i<=N;i++){const a=a0-d+2*d*i/N;I.push(r*.55*cos(a),r*.55*sin(a));O.push([r*.915*cos(a),r*.915*sin(a)])}const f=[...I,...O.reverse().flat()];put(Shape.plate(Shape.round(f,.012,full?3:1),zd-.03,zd+.042,{bevel:full?.008:0,seg:full?2:1,deg:50}),k.cal||B.flat(p.caliper||'#c8201a',.35,.1))}
 const back=new THREE.CircleGeometry(r*.97,full?40:14);back.translate(0,0,-h+.06);put(back,M.hole);
 o.position.set(x,R,q*(zo-h));if(q<0)o.rotation.y=PI;g.rotation.z=k.at??.3;g.userData={q,R};o.add(g);if(full&&B.s.steer&&x>0){o.rotation.y+=B.s.steer}B.G.add(o);(B.G.userData.wheels??=[]).push(g)}

/* ---------- a whole car ---------- */
function make(s,p,kit,H){
 const{M}=H,full=H.Q===1,G=new THREE.Group(),[xf,xr]=s.ends,[xa,xb]=s.axles,nets=[],own=new Map();
 const B={s,p,kit,M,full,G,
  /* ink: a paint purer and brighter than the screen's own colours can name: {'#name':[r,g,b (linear), share of it on the track, or the colour there: [r,g,b]]} */
  paint:(c,o={})=>{const m=new THREE.MeshPhysicalMaterial({color:c,roughness:p.rough??.3,metalness:p.metal??.35,clearcoat:p.coat??1,clearcoatRoughness:.05,envMapIntensity:p.env??.95,...o}),n=p.ink?.[c];if(n)n[3]?.length&&!full?m.color.setRGB(...n[3]):m.color.setRGB(n[0],n[1],n[2]).multiplyScalar(full?1:n[3]??1);m.userData.paint=true;return m},
  flat:(c,r=.5,m=0)=>{const k=c+r+m;if(!own.has(k))own.set(k,new THREE.MeshPhysicalMaterial({color:c,roughness:r,metalness:m}));return own.get(k)},
  both:m=>{if(m.side===2)return m;if(!own.has(m))own.set(m,Object.assign(m.clone(),{side:2}));return own.get(m)}};
 const red=new THREE.MeshStandardMaterial({color:'#2a0004',emissive:'#ff0c12',emissiveIntensity:1.6,roughness:.3,toneMapped:false});
 B.a=B.paint(p.a);B.b=B.paint(p.b);B.c=B.paint(p.c||p.b);B.red=red;
 const top=(x,z)=>{let y=B.body.point('t',x,z)[1];const C=B.cab;if(C&&x>C.o.u[0]&&x<C.o.u[1]&&abs(z)<wide(C,x))y=max(y,C.point('t',x,z)[1]);return y},wide=(S,x)=>max(...S.lines.map(l=>l(x)[1])),W=x=>wide(B.body,x);
 const A=H.helpers({G,kit,top,W,on:(x,y,q,o=0)=>{const a=B.body.point('v',x,y);return new THREE.Vector3(a[0],a[1],q*(a[2]+o))},over:(x,z,o)=>new THREE.Vector3(x,top(x,z)+o,z)});A.red=red;B.A=A;
 const add=(g,m)=>{const e=mesh(project(g,m),m);G.add(e);return e};B.add=add;
 B.sides=(f)=>{f(1);f(-1)};
 const mirrored=g=>{const e=g.index?g.toNonIndexed():g.clone(),a=e.attributes.position.array,n=e.attributes.normal?.array;for(let i=0;i<a.length;i+=9){for(let k=0;k<3;k++){let t=a[i+3+k];a[i+3+k]=a[i+6+k];a[i+6+k]=t;if(n){t=n[i+3+k];n[i+3+k]=n[i+6+k];n[i+6+k]=t}}for(let v=2;v<9;v+=3){a[i+v]=-a[i+v];if(n)n[i+v]=-n[i+v]}}return e};
 B.pair=(g,m)=>{add(g,m);add(mirrored(g),m)};
 B.net=(o,base)=>{const S=net({mirror:true,...o},full,M,add);nets.push([S,base||B.a]);return S};
 /* the shell. bow = [how far the corners of the nose lie behind its tip, power, same for the tail, power]; each of the two lengths may be a function of the way across. bulge = [function of the way across: how far the nose stands out there, over this length] */
 B.shell=(o,base)=>{const[bf,pf,br,pr]=o.bow,w=o.w0||.95,fb=typeof bf==='function'?bf:z=>bf*(z/w)**pf,[bu,lu]=o.bulge||[()=>0,1],rb=typeof br==='function'?br:z=>br*(z/w)**pr,F=(u,y,z)=>[u-fb(abs(z))*ss(xf-(o.lf||1),xf,u)+bu(abs(z))*ss(xf-lu,xf,u)+rb(abs(z))*ss(xr+(o.lr||.8),xr,u),y,z];
  // real: the lines give true places along the car; the bow of nose and tail is taken out again here
  const lines=!o.real?o.lines:o.lines.map(([k,...l])=>{const on=(x,z)=>{let a=xr,b=xf;for(let i=0;i<26;i++){const m=(a+b)/2;if(F(m,0,z)[0]>x)b=m;else a=m}return(a+b)/2},e=p=>p[0]>=xf-1e-6||p[0]<=xr+1e-6,z=x=>track(l,2)(x)[1];return[typeof k==='number'?k:k.map(q=>e(q)?q:[on(q[0],z(q[0])),...q.slice(1)]),...l.map(p=>e(p)?p:[on(p[0],p[2]),...p.slice(1)]).filter((p,i,a)=>e(l[i])||(p[0]<xf-(o.tip??.03)&&p[0]>xr+.03))]});
  return B.body=B.net({u:[xr,xf],sg:-1,frame:F,fair:.003,...o,lines},base)};
 B.cabin=(o,base)=>B.cab=B.net({sg:-1,frame:(u,y,z)=>[u,y,z],fair:.003,...o},base);
 /* one end of the car. lines run across: [across, up, how far out of the plane of the end] */
 B.face=(dir,o,base)=>{const ue=dir>0?xf:xr,N=B.body,pts=N.outline(ue),wz=max(...pts.map(q=>q[0])),bx=z=>N.o.frame(ue,0,z)[0],S=B.net({u:[0,wz],end:1,sg:dir,frame:(z,y,c)=>[bx(z)+dir*c,y,z],L:.05,Ls:.03,rough:dir<0?1.7:0,...o},base);S.keep={id:-1,keep:true,m:null,n:pts.map(([z,y])=>S.inv('f',z,y))};S.dir=dir;S.w=wz;S.x=bx;
  // the step between the shell and the face
  const q=[],c=[0,lerp(pts[0][1],pts.at(-1)[1],.5)];for(let i=0;i<pts.length-2;i++){const e=pts[i],f=pts[i+1],a=[bx(e[0]),e[1],e[0]],b=[bx(f[0]),f[1],f[0]],d=S.point('f',...f),h=S.point('f',...e);if(hypot(...sub(a,h))+hypot(...sub(b,d))<.002)continue;const n=cross(sub(b,a),sub(h,a)),out=dir*(h[0]-a[0])>0?1:-1,v=[0,a[1]-c[1],a[2]-c[0]];if(dot(n,v)*out>0)q.push(...a,...b,...d,...a,...d,...h);else q.push(...a,...d,...b,...a,...h,...d)}if(q.length)B.pair(Shape.soft(Shape.geo(q)),o.step||B.a);
  S.T=H.face(A,(z,y,c=0)=>S.point('f',z,y,c),{dir,red,full,x:ue,w:wz,L:.045,Lr:dir<0?.08:0});return S};
 /* wheel arches: an opening in the side, with a lip. pa, pb = an outline of its own for the front, the rear one (side view) */
 B.arches=(o={})=>{for(const[x,r,P]of[[xa,o.ra??s.wheel+.045,o.pa],[xb,o.rb??s.wheel+.045,o.pb]]){const c=P?Shape.round(P,o.r??.07,full?5:2).flat():[],k=full?56:22;if(!P)for(let i=0;i<k;i++){const a=i/k*2*PI;c.push(x+r*cos(a),s.wheel+(o.up||0)+r*sin(a))}B.body.cut('v',c,null,{r:0,dir:[0,0,-1],d:.07,cap:0,wall:o.wall||M.gloss,rim:o.rim??.006,lip:o.lip||B.a,L:.05,skip:p=>p[0]<xb&&p[1]<(B.heelY??-1)-.02})}};
 /* the lower corners of the tail are left open, also round to the side: the rear tyres can be seen. y = where the opening ends at the side */
 B.heel=(S,out,o={})=>{const R=s.wheel,y=o.y??out.at(-3)-.01,k={wall:o.wall||M.gloss,rim:o.rim??.006,lip:o.lip||M.gloss};S.cut('f',out,null,{r:.02,d:o.d??.07,dir:[1,0,0],cap:0,...k});B.heelY=y;B.body.cut('v',[xr-.4,-.1,xr-.4,y,xr+.04,y,xb-R*1.02,y-(o.fall??.03),xb-R*.5,-.1],null,{r:0,...k,skip:p=>p[1]<y-.05||p[0]>xb-R*1.1})};
 /* paint with a picture on a net. draw(g,L) works in metres: x along the net, y = way from the middle, + on the driver's right. L.at(view,a,b) = [x,y] of a place, L.on(q,x,y,f,turn) = upright writing on side q.
    L.decal(w,h,place,f) = a picture of w x h metres that keeps its shape: f draws it around the middle (x to the right, y down), place(x,y) = where that lies on the net; L.side(q,x,y,turn) and L.top(x,z,turn) are such places */
 B.livery=(S,draw,o={})=>{const[ua,ub]=S.o.u,h=o.h||3.6,k=(o.k||400)*(full?1:.5),c=document.createElement('canvas');c.width=Math.round((ub-ua)*k);c.height=Math.round(h*k);const g=c.getContext('2d'),base=()=>g.setTransform(k,0,0,-k,-ua*k,h/2*k);base();
  draw(g,{h,ua,ub,at:(v,a,b)=>{const[u,s]=S.inv(v,a,b);return[u,S.way(u,s)]},on:(q,x,y,f,turn=0)=>{g.save();g.setTransform(q*k,0,0,-q*k,(x-ua)*k,(h/2-q*y)*k);g.rotate(turn);f(g);g.restore();base()},
   side:(q,x,y,t=0)=>(a,b)=>{const[u,s]=S.inv('v',x+q*(a*cos(t)-b*sin(t)),y-a*sin(t)-b*cos(t));return[u,q*S.way(u,s)]},
   top:(x,z,t=0)=>(a,b)=>{const c=z+a*sin(t)+b*cos(t),[u,s]=S.inv('t',x+a*cos(t)-b*sin(t),abs(c));return[u,(c<0?-1:1)*S.way(u,s)]},
   decal:(w,hh,place,f,n=8)=>{const o=document.createElement('canvas'),W=o.width=Math.ceil(w*k),H=o.height=Math.ceil(hh*k),e=o.getContext('2d'),P=(i,j)=>place((i/n-.5)*w,(j/n-.5)*hh);e.setTransform(k,0,0,k,W/2,H/2);f(e);for(let i=0;i<n;i++)for(let j=0;j<n;j++){const p=P(i,j),a=P(i+1,j),b=P(i,j+1),X=i*W/n,Y=j*H/n,x=(a[0]-p[0])*n/W,y=(a[1]-p[1])*n/W,u=(b[0]-p[0])*n/H,v=(b[1]-p[1])*n/H;g.save();g.transform(x,y,u,v,p[0]-X*x-Y*u,p[1]-X*y-Y*v);const sw=min(W-X,W/n+1),sh=min(H-Y,H/n+1);g.drawImage(o,X,Y,sw,sh,X,Y,sw,sh);g.restore()}}});
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;const m=B.paint('#ffffff',{map:t,...o.m});m.userData.net=h;return m};
 /* flat piece through points in space, t thick, on both sides of the car */
 B.slab=(pts,t,m,o={})=>{const n=pts.length,c=[0,1,2].map(k=>pts.reduce((a,q)=>a+q[k],0)/n);let N=[0,0,0];for(let i=0;i<n;i++)N=plus(N,cross(sub(pts[i],c),sub(pts[(i+1)%n],c)));N=unit(N);const u=unit(sub(sub(pts[1],pts[0]),[0,0,0])),e=unit(sub(u,[N[0]*dot(u,N),N[1]*dot(u,N),N[2]*dot(u,N)])),f=cross(N,e),flat=pts.flatMap(q=>{const d=sub(q,c);return[dot(d,e),dot(d,f)]});
  const g=Shape.plate(Shape.round(flat,o.r??.008,full?3:1),-t/2,t/2,{bevel:full?min(t*.35,o.b??.003):0,map:(a,b,h)=>[c[0]+e[0]*a+f[0]*b+N[0]*h,c[1]+e[1]*a+f[1]*b+N[1]*h,c[2]+e[2]*a+f[2]*b+N[2]*h],holes:(o.holes||[]).map(q=>Shape.round(q.flatMap(v=>{const d=sub(v,c);return[dot(d,e),dot(d,f)]}),o.r??.008,3))});if(o.one)add(g,m);else B.pair(g,m)};
 /* blade in space from P to Q: pointed at both ends, w = half its width, widest at k; n = the way it looks. bed = a darker one behind it. S, up = it arches so that it stays this far above the net */
 B.blade=(P,Q,w,m,{n=[.5,.7,.5],k=.45,t=.014,bed=0,bm,b=.35,one,S,up=.01,v='t'}={})=>{const u=unit(n);let H=0;if(S)for(let i=2;i<=8;i++){const e=i/10,q=[0,1,2].map(j=>lerp(P[j],Q[j],e)),s=S.point('t',q[0],q[2]);H=max(H,((s[1]-q[1])*u[1]+up)/(4*e*(1-e)))}const d=unit(sub(Q,P)),s=unit(cross(unit(n),d)),L=hypot(...sub(Q,P)),f=(w,x,c)=>{const o=[[-x,0],[k*.35*L,-w*.62],[k*L,-w],[lerp(k,1,.6)*L,-w*.55],[L+x,0],[lerp(k,1,.6)*L,w*.55],[k*L,w],[k*.35*L,w*.62]],N=unit(cross(d,s));return Shape.plate(o,c-t,c,{bevel:full?min(t*b,w*.3):0,L:H&&full?.05:0,map:(a,e,h)=>{const g=clamp(a/L,0,1),r=4*g*(1-g)*H;return[0,1,2].map(i=>P[i]+d[i]*a+s[i]*e+N[i]*h*(dot(N,n)<0?-1:1)+u[i]*r)}})};if(bed)(one?add:B.pair)(f(w+bed,bed*1.6,-t*.35),bm||M.gloss);(one?add:B.pair)(f(w,0,0),m)};
 /* skin over rings of points, closed at both ends */
 B.loft=(rows,m,o={})=>{const R=rows.map(r=>[...r,r[0]]),n=rows[0].length,g=Shape.grid(R,{su:o.su??4,sv:o.sv??4,cu:o.cu||[],cv:o.cv||[],q:full?1:.4}),t=Shape.tris(g);for(const[e,w]of[[0,0],[g[0].length-1,1]]){if(o.open)break;const r=g.map(c=>c[e]),c=[0,1,2].map(k=>r.reduce((a,q)=>a+q[k],0)/r.length);for(let i=0;i<r.length-1;i++)w?t.push(...c,...r[i],...r[i+1]):t.push(...c,...r[i+1],...r[i])}
  // outwards
  const c=[0,1,2].map(k=>rows.flat().reduce((a,q)=>a+q[k],0)/(n*rows.length));let v=0;for(let i=0;i<t.length;i+=9){const a=t.slice(i,i+3),b=t.slice(i+3,i+6),d=t.slice(i+6,i+9);v+=dot(cross(sub(b,a),sub(d,a)),sub(a,c))}if(v<0)for(let i=0;i<t.length;i+=9)for(let k=0;k<3;k++){const x=t[i+3+k];t[i+3+k]=t[i+6+k];t[i+6+k]=x}
  const e=Shape.soft(Shape.geo(t),o.deg??40);if(o.one)add(e,m);else B.pair(e,m)};
 /* flat lip under the nose or the tail: follows the curve of the end, e = [[across, how far it sticks out],...] */
 B.lip=(dir,y,t,e,back,m,o={})=>{const ue=dir>0?xf:xr,f=track(e.map(([z,v,x])=>[z,v,0,x])),w=max(...e.map(q=>q[0])),P=[],n=full?22:8,xs=new Set(e.filter(q=>q[2]).map(q=>q[0])),z=[...Array.from({length:n+1},(_,i)=>i/n*w),...xs].sort((a,b)=>a-b);for(const a of z)P.push([B.body.o.frame(ue,0,a)[0]+dir*f(a)[0],a]);const rise=o.rise||(()=>0),out=[...P.slice(1).reverse().map(([x,a])=>[x,-a]),...P,[back,w],[back,-w]];
  add(Shape.plate(out.filter((q,i)=>!i||hypot(q[0]-out[i-1][0],q[1]-out[i-1][1])>1e-4),0,t,{bevel:full?min(.004,t*.3):0,L:o.rise?full?.06:.3:0,map:(a,b,c)=>[a,y+c+rise(a,abs(b)),b]}),m)};
 /* mirror: a shell that is open to the back, on a stalk. foot = where it stands on the car */
 B.mirror=(x,y,z,o={})=>{const{w=.2,h=.12,l=.12,m=B.a,m2=M.gloss,foot,lean=.02,leaf}=o,sh=leaf?[[-.5,-.22],[-.3,-.46],[.12,-.5],[.38,-.44],[.5,-.16],[.45,.22],[.26,.46],[0,.47],[-.3,.24]]:[[-.5,-.1],[-.44,-.5],[.3,-.5],[.5,-.3],[.5,.15],[.36,.5],[-.3,.5],[-.5,.3]],ring=(dx,k,up=0,sw=0)=>sh.map(([a,b])=>[x+dx+lean*a,y+b*h*k+up,z+a*w*k+sw]);B.loft(leaf?[ring(-l*.5,1),ring(-l*.4,1.03),ring(-l*.1,1,0,-.002),ring(l*.2,.86,-.003,-.01),ring(l*.42,.6,-.007,-.024),ring(l*.54,.26,-.01,-.038)]:[ring(-l*.5,1),ring(-l*.38,1.02),ring(0,.98,0,0),ring(l*.32,.8,.002,-.004),ring(l*.47,.5,.004,-.008),ring(l*.53,.2,.006,-.01)],m,{su:3,sv:3,cu:[],cv:[1]});
  const e=Shape.plate(Shape.round(sh.flatMap(([a,b])=>[z+a*w*.9,y+b*h*.88]),.01,3),0,.004,{map:(a,b,c)=>[x-l*.5-.0035-c+lean*(a-z)/w,b,a]});B.pair(e,o.glass||M.steel);
  if(foot){const[fx,fy,fz]=foot,t=o.t??.012,a=o.deep??.05;B.loft([[[fx+a,fy,fz],[fx-a,fy,fz],[fx-a,fy+t,fz],[fx+a,fy+t,fz]],[[lerp(fx,x,.6)+a*.7,lerp(fy,y-h*.35,.55),lerp(fz,z,.5)],[lerp(fx,x,.6)-a*.7,lerp(fy,y-h*.35,.55),lerp(fz,z,.5)],[lerp(fx,x,.6)-a*.7,lerp(fy,y-h*.35,.55)+t,lerp(fz,z,.5)],[lerp(fx,x,.6)+a*.7,lerp(fy,y-h*.35,.55)+t,lerp(fz,z,.5)]],[[x+a*.5,y-h*.42,z-w*.2],[x-a*.5,y-h*.42,z-w*.2],[x-a*.5,y-h*.42+t,z-w*.2],[x+a*.5,y-h*.42+t,z-w*.2]]],o.arm||m2,{su:1,sv:4,cu:[0,1,2,3,4],deg:30})}};
 /* clear cover over a lamp, flush with the skin */
 B.cover=(S,v,out,r=.01,c=0)=>{if(!full)return;const g=Shape.sheet(Shape.round(out,r,4),{map:(a,b)=>S.point(v,a,b,c),L:.05});B.pair(g,M.cover)};
 B.wheels=(f,r=f)=>{for(const[x,k,w]of[[xa,f,s.tyre[0]],[xb,r,s.tyre[1]]])for(const q of[-1,1])wheel(B,x,q,W(x)-(s.poke??.012),w,k)};
 B.Tails=Tails;B.glass=full?M.pane:M.glass;
 /* what can be seen through the glass: dashboard, steering wheel, two seats. x, y = where the driver's shoulders are; seat, trim = colours */
 B.cockpit=(o={})=>{if(!full)return;for(const S of[B.body,B.cab])if(S)S.lined=1;const{x=-.12,y=.62,w=.36,seat='#5c1f1a',trim='#1b1e22',dash=.58,h=.68,front=.98,rear=-.56}=o,m=B.flat(seat,.62),k=B.flat(trim,.6,.1),n=(p,c0,c1,mm,f,b=.02)=>add(Shape.plate(Shape.round(p,.045,4),c0,c1,{bevel:b,seg:3,deg:50,map:f}),mm);
  {const P=[],L=B.cab.lines[B.cab.o.top];for(let i=0;i<=12;i++){const u=lerp(front,rear,i/12);P.push([u,L(u)[1]-.04])}B.body.cut('t',[...P.flat(),...P.reverse().flatMap(([a,b])=>[a,-b])],null,{r:.03});B.body.cuts.unshift(B.body.cuts.pop())} // the shell is open under the cabin
  for(const q of[-1,1]){const z=q*w,t=.36,bk=(a,b,c)=>[x-.18-b*t+c,y-.2+b,z+a],cu=(a,b,c)=>[x+.18+b,y-.33+c+b*.12,z+a];
   n([-.2,-.16,.2,-.16,.24,.1,.235,.27,.12,.36,.1,.5,-.1,.5,-.12,.36,-.235,.27,-.24,.1],-.05,.03,m,bk,.03);n([-.13,-.1,.13,-.1,.15,.2,.1,.34,-.1,.34,-.15,.2],.028,.055,k,bk,.014);n([-.07,.37,.07,.37,.07,.47,-.07,.47],.028,.05,k,bk,.014);n([-.22,-.3,.22,-.3,.24,.26,-.24,.26],-.06,.05,m,cu,.035);n([-.13,-.24,.13,-.24,.14,.2,-.14,.2],.048,.07,k,cu,.014)}
  const D=(a,b,c)=>[dash+c-.06*(a/.6)**2,b,a];n([-.66,h-.25,.66,h-.25,.66,h-.03,.3,h+.005,-.16,h+.005,-.22,h+.05,-.46,h+.05,-.52,h,-.66,h-.03],0,.16,k,D,.03);n([-.44,h-.05,-.24,h-.05,-.24,h+.03,-.44,h+.03],-.006,.0,B.flat('#0b2b38',.25),D,.002);n([-.1,h-.17,.1,h-.17,.1,h-.03,-.1,h-.03],-.01,.0,B.flat('#10262e',.25),D,.002);
  {const g=new THREE.TorusGeometry(.155,.015,10,40);g.rotateY(PI/2);g.rotateZ(.35);g.translate(dash-.17,h-.0,-w);add(g,k);A.box(dash-.165,h-.005,-w,.02,.05,.29,k,.35);A.box(dash-.18,h-.05,-w,.02,.1,.04,k,.35);const e=new THREE.CylinderGeometry(.04,.045,.03,20);e.rotateZ(PI/2+.35);e.translate(dash-.17,h-.0,-w);add(e,B.flat('#8f969c',.35,.7))}
  A.box(x+.2,y-.3,0,.95,.2,.2,k);A.box(x-.52,y-.1,0,.04,.75,1.24,M.black);A.box(.2,y-.42,0,1.5,.04,1.5,M.black);A.box(Math.min(front,dash+.36),h-.34,0,.03,.66,1.5,M.black)};
 s.build(B,A,p,M);
 // black inside, so that nothing looks hollow
 const box=(x0,x1,y0,y1,w)=>A.box((x0+x1)/2,(y0+y1)/2,0,x1-x0,y1-y0,w,M.black);if(s.inner!==0){box(xb+.42,xa-.42,.1,.42,1.3);box(xa-.5,xf-.5,.12,.34,.9);box(xr+.35,xb+.5,.14,.5,.9)}A.floor([xa-.42,-.9,xa-.42,.9,xb+.42,.9,xb+.42,-.9],.07,.02,M.black);
 for(const x of[xa,xb])B.sides(q=>{const r=s.well?.[x>0?0:1]??s.wheel+.055,low=g=>{const p=g.attributes.position,y=.1-s.wheel;for(let i=0;i<p.count;i++)if(p.getY(i)<y)p.setY(i,y);return g},fit=g=>{const p=g.attributes.position;for(let i=0;i<p.count;i++)if(p.getZ(i)*q>.1){const b=B.body.point('v',x+p.getX(i),max(.14,s.wheel+p.getY(i)));p.setZ(i,q*(min(W(x)-.03,b[2]-.02)-W(x)+.2))}return g},l=mesh(fit(low(new THREE.CylinderGeometry(r,r,.34,full?40:14,1,true).rotateX(PI/2))),M.well);l.position.set(x,s.wheel,q*(W(x)-.2));G.add(l);const d=mesh(low(new THREE.CircleGeometry(r,full?40:14)),M.hole);d.position.set(x,s.wheel,q*(W(x)-.36));if(q<0)d.rotation.y=PI;G.add(d)});
 for(const[S,base]of nets)S.build(S.base||base);
 const ex=Parts.fit(A,p,s,kit),shadow=H.shade(G);Object.assign(G.userData,{tail:red,shadow,ex});return G}
return{make,wheel,project};
})();
