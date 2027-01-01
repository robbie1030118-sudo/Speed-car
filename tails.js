/* The tails of the cars. Every car has its own: openings in the skin, lamps, pipes, mesh and the floor that sweeps up under it.
   Places on the tail are (across, up), measured in metres from the middle of the road; everything is mirrored unless it says one.
   holes = [outline, how deep, {r: corner radius, one: not mirrored}] */
const Tails=(()=>{
const lerp=(a,b,t)=>a+(b-a)*t;
/* the floor behind the axle: a ramp with fins under it. x = end of the car, w = half width, h = how far it climbs, n = fins */
function ramp(T,A,M,o){
 const{x,w,h=.25,n=7,y=.065,len=.66,out=.06,lip,tip,cut=.05}=o,f=t=>y+.012+h*t**1.7,X=t=>x+len-t*(len+out),S=10,up=[];for(let i=0;i<=S;i++)up.push(X(i/S),f(i/S));
 const put=(p,c0,c1,m,b=.004)=>T.add(Shape.plate(Shape.round(p,0),c0,c1,{bevel:T.full?b:0}),m);
 const back=[];for(let i=S;i>=0;i--)back.push(X(i/S)+.002,f(i/S)+.016);put([...up,...back],-w,w,M.carbon);
 A.box(x+.36,y+h*.75+.03,0,.5,h*.7,w*1.9,M.black);
 if(lip)put([X(.94),f(.94)+.012,X(1)-.012,f(1)+.008,X(1)-.012,f(1)+.022,X(.94),f(.94)+.026],-w,w,lip,.003);
 for(let i=0;i<n;i++){const z=lerp(-w,w,i/(n-1)),end=i===0||i===n-1,t=end?.018:.011,a=[];for(let k=S;k>=1;k--)a.push(X(k/S),f(k/S)+.004);
  put([x+len*.9,y,x+cut,y,x-out-.012-(end?.02:0),y+h*.52,...a],z-t/2,z+t/2,end?o.end||M.carbon:M.carbon,.003);
  if(tip&&!end)put([x+cut,y-.002,x-out-.016,y+h*.52,x-out-.002,y+h*.52,x+cut+.016,y-.002],z-t/2-.002,z+t/2+.002,tip,.001)}
}
/* red light for rain: two columns of small lamps in a black frame, hanging in the middle of the floor */
const rain=(T,M,y=.275,o={})=>{const w=o.w??.04,h=o.h??.11,c=o.c??.1;T.one([-.012,y,.012,y,.012,y+.1,-.012,y+.1],c-.06,c-.02,M.gun,{r:.002});T.one([-w,y-h/2,w,y-h/2,w,y+h/2,-w,y+h/2],c-.03,c,M.gloss,{r:.012});for(let j=0;j<4;j++)for(const q of[-1,1])T.one([q*w*.45-w*.34,y-h*.42+j*h*.215,q*w*.45+w*.34,y-h*.42+j*h*.215,q*w*.45+w*.34,y-h*.42+(j+.82)*h*.215,q*w*.45-w*.34,y-h*.42+(j+.82)*h*.215],c-.002,c+.005,T.red,{r:.003,b:.001})};
/* a number of bars across an opening */
const bars=(T,m,n,f,c0=-.07,c1=-.015)=>{for(let i=0;i<n;i++)T.put(f(i/(n-1)),c0,c1,m,{r:.002,b:.0015})};
/* six corners */
const hex=(z,y,r,k=1,a=0)=>{const p=[];for(let i=0;i<6;i++)p.push(z+r*k*Math.cos(a+i*Math.PI/3),y+r*Math.sin(a+i*Math.PI/3));return p};
/* tow hook, a detail every race car has */
const hook=(T,A,M,z,y,m)=>{const[x,,]=T.map(z,y);const g=new THREE.Mesh(new THREE.TorusGeometry(.026,.007,8,18),m||new THREE.MeshStandardMaterial({color:'#e8b21c',roughness:.5}));g.position.set(x-.035,y,z);A.add(g);A.box(x+.01,y,z,.05,.012,.014,M.gun)};

/* rear wing. x, y = middle of the main blade; ch = its depth, ang = its tilt; flap = [behind, above, depth, tilt]; end = outline of the end plates from the side;
   necks = outline of the two mounts, nz = how far apart; word = lettering on the blade that faces backwards */
function wing(A,M,o){
 const{x,y,ch=.34,span=1.86,ang=.15,flap,end,endM=M.carbon,m=M.carbon,necks,nz=.3,neckM=M.gun,edge,tail,word,lift=.0}=o,h=span/2,te=(x0,y0,c,a)=>[x0-c/2*Math.cos(a),y0+c/2*Math.sin(a)],put=(p,z,t,mm,r=.02,holes)=>A.add(new THREE.Mesh(Shape.plate(Shape.round(p,r),z-t/2,z+t/2,{bevel:A.full?.003:0,holes:holes?.map(q=>Shape.round(q,.004))}),mm));
 A.foil(x,y,ch,span,ang,m);let[ex,ey]=te(x,y,ch,ang),fx,fy;if(flap){fx=ex-flap[0];fy=ey+flap[1];A.foil(fx,fy,flap[2],span,flap[3],o.flapM||m);[ex,ey]=te(fx,fy,flap[2],flap[3])}
 if(edge)A.box(ex-.002,ey+.004,0,.008,.022,span,edge); // bright strip along the last edge
 A.both(q=>{put(end,q*(h+.006),.014,endM,o.er??.03);if(o.slots)for(let i=0;i<4;i++){const[sx,sy,l,a]=o.slots,u=sx-i*.034;put([u,sy,u-.014,sy,u-.014-a*l,sy+l,u-a*l,sy+l],q*(h+.006),.0165,M.hole,.003)}
  if(necks)put(necks,q*nz,.018,neckM,.03)});
 if(tail)A.both(q=>put(tail,q*(h+.006),.018,A.red,.004));
 if(word&&A.full){const[t,col]=word,w=.9,hh=.9*96/768,b=flap?[fx,fy,flap[2],flap[3]]:[x,y,ch,ang],g=new THREE.Mesh(new THREE.PlaneGeometry(w,hh),new THREE.MeshStandardMaterial({transparent:true,roughness:.5,map:A.text(t,col,768,96),polygonOffset:true,polygonOffsetFactor:-2}));g.rotation.set(0,-Math.PI/2,0);g.rotation.order='ZYX';g.rotation.z=Math.PI/2-b[3]-.0;const[px,py]=te(b[0],b[1],b[2]*.1,b[3]);g.position.set(px-Math.sin(b[3])*.03,py-Math.cos(b[3])*.03-.004,0);if(o.show)A.add(g)}
}

const list={wing,ramp,rain,bars,hex,hook};
/* one line of light from side to side that turns down at both ends; one big pipe in the middle */
list.flame={prof:[[.38,.03],[.46,0],[.53,.0],[.57,.055]],edge:[[.38,.03],[.5,.0],[.66,.0],[.76,.03],[.81,.055]],round:.028,
 holes:[[[.6,.425,.875,.425,.895,.58,.88,.72,.79,.72,.71,.6,.6,.52],.16,{r:.03}],[[-.53,.41,.53,.41,.53,.515,-.53,.515],.2,{r:.02,one:1}]],
 parts(T,A,p,M){
  T.mesh([.6,.425,.875,.425,.895,.58,.88,.72,.79,.72,.71,.6,.6,.52],-.09);T.mesh([-.53,.41,.53,.41,.53,.515,-.53,.515],-.1,{one:1});
  T.line([-.915,.44,-.932,.58,-.915,.748,-.775,.748,-.69,.618,-.62,.546,.62,.546,.69,.618,.775,.748,.915,.748,.932,.58,.915,.44],.017,{one:1,t:[.6,1]});
  T.pipe(0,.465,.066,{c:.05,l:.22});for(const q of[-1,1])T.pipe(q*.2,.462,.03,{c:.0,l:.12,m:M.gun});
  bars(T,M.carbon,4,t=>{const y=lerp(.455,.66,t),z=lerp(.6,.75,Math.max(0,t-.3)/.7);return[z,y,.9,y,.9,y+.014,z,y+.014]});
  ramp(T,A,M,{x:T.x,w:.7,h:.25,n:9});rain(T,M);hook(T,A,M,.42,.35)}};
/* a band of many small lamps, two pipes */
list.falcon={prof:[[.38,.03],[.47,0],[.56,.0],[.61,.05]],edge:[[.38,.03],[.5,.0],[.68,.0],[.76,.03],[.81,.05]],round:.035,
 art(g,p,poly){poly(g,p.b,-1.1,0,1.1,0,1.1,1.3,-1.1,1.3)},
 holes:[[[.56,.425,.88,.425,.9,.56,.875,.665,.74,.64,.58,.55],.16,{r:.035}],[[-.47,.415,.47,.415,.47,.53,-.47,.53],.2,{r:.025,one:1}]],
 parts(T,A,p,M){
  T.mesh([.56,.425,.88,.425,.9,.56,.875,.665,.74,.64,.58,.55],-.1);T.mesh([-.47,.415,.47,.415,.47,.53,-.47,.53],-.11,{one:1});
  const y=z=>.578+.15*Math.max(0,(Math.abs(z)-.5)/.44)**1.35;{const a=[];for(let i=0;i<=24;i++){const z=lerp(-.945,.945,i/24);a.push(z,y(z)+.006)}T.one(Shape.strip(a,.045),-.03,.004,M.gloss,{r:.01,b:.002,L:.07})}
  for(let i=0;i<46;i++){const z=lerp(-.925,.925,(i+.5)/46),h=.011;T.one([z-.0165,y(z-.0165)+.006-h,z+.0165,y(z+.0165)+.006-h,z+.0165,y(z+.0165)+.006+h,z-.0165,y(z-.0165)+.006+h],-.004,.009,T.red,{r:.002,b:0,L:0})}
  for(const q of[-1,1]){T.pipe(q*.16,.472,.052,{c:.05,l:.2});A.box(T.x+.02,.472,q*.3,.1,.05,.03,M.gun)}
  bars(T,M.carbon,3,t=>{const a=lerp(.455,.56,t);return[.55,a,.91,a+.012,.91,a+.026,.55,a+.014]});
  ramp(T,A,M,{x:T.x,w:.72,h:.25,n:7});rain(T,M);hook(T,A,M,-.4,.35)}};
/* three claws on each side, cut into tall dark corners */
list.blade={prof:[[.4,.03],[.5,0],[.56,.0],[.59,.04]],edge:[[.4,.04],[.52,.0],[.8,.0],[.9,.04],[.94,.06]],round:.03,
 holes:[[[.5,.43,.86,.43,.885,.6,.875,.845,.74,.845,.62,.68,.5,.575],.2,{r:.02}],[[-.42,.42,.42,.42,.42,.53,-.42,.53],.2,{r:.012,one:1}]],
 parts(T,A,p,M){
  T.mesh([.5,.43,.86,.43,.885,.6,.875,.845,.74,.845,.62,.68,.5,.575],-.15);T.mesh([-.42,.42,.42,.42,.42,.53,-.42,.53],-.12,{one:1});
  for(let i=0;i<3;i++){const a=.53+i*.105,b=.5+i*.095,k=i*.012;T.put(Shape.grow(Shape.strip([a,b,a+.125,b+.205+k],.03,.45,1),.01),-.11,-.018,M.gloss,{r:.004});T.put(Shape.strip([a,b,a+.125,b+.205+k],.02,.35,1),-.03,-.004,T.red,{r:.003,b:.002})}
  T.line([0,.556,.47,.566],.008,{t:[1,.5],c:.006,bed:.007});
  for(const z of[-.1,.1])T.pipe(z,.475,.05,{c:.05,l:.2});for(const q of[-1,1])T.pipe(q*.26,.474,.026,{c:.0,l:.12,m:M.gun});
  ramp(T,A,M,{x:T.x,w:.78,h:.28,n:11});rain(T,M)}};
/* two arrows of light, honeycomb behind them, two pipes high up */
list.bee={prof:[[.38,.05],[.47,.03],[.55,0],[.74,0],[.8,.03],[.9,.05]],round:.02,
 holes:[[[.27,.56,.6,.56,.72,.5,.885,.5,.9,.62,.885,.8,.7,.8,.56,.74,.27,.74],.14,{r:.022}],[[-.235,.56,.235,.56,.235,.74,-.235,.74],.2,{r:.03,one:1}],[[.3,.41,.8,.41,.86,.47,.68,.47,.58,.5,.3,.5],.1,{r:.015}]],
 art(g,p,poly){for(const q of[-1,1])poly(g,p.b,q*.05,.385,q*.99,.385,q*.99,.4,q*.05,.4)},
 parts(T,A,p,M){
  T.mesh([.27,.56,.6,.56,.72,.5,.885,.5,.9,.62,.885,.8,.7,.8,.56,.74,.27,.74],-.08,{s:.03});T.mesh([-.235,.56,.235,.56,.235,.74,-.235,.74],-.1,{one:1,s:.03});T.mesh([.3,.41,.8,.41,.86,.47,.68,.47,.58,.5,.3,.5],-.05,{s:.026});
  T.line([.4,.65,.64,.65,.83,.755],.018,{t:[.35,1],c:-.012,bed:.014});T.line([.655,.645,.83,.545],.018,{t:[1,.6],c:-.012,bed:.014});T.line([.31,.65,.37,.65],.012,{c:-.012});
  for(const q of[-1,1]){T.pipe(q*.115,.65,.066,{c:.04,l:.2});const[x]=T.map(q*.115,.65);A.add(new THREE.Mesh(Shape.plate(Shape.round(hex(q*.115,.65,.098),.01),0,.02,{map:(a,b,c)=>[x-.006-c,b,a],holes:[Shape.round(hex(q*.115,.65,.072,1,.5),.02)]}),M.gloss))}
  T.one([-.3,.79,.3,.79,.27,.835,-.27,.835],-.005,.006,M.gloss,{r:.01});
  ramp(T,A,M,{x:T.x,w:.74,h:.27,n:7,lip:new THREE.MeshPhysicalMaterial({color:p.b,clearcoat:1,roughness:.35})});rain(T,M);hook(T,A,M,.5,.345)}};
/* three-armed stars of light in deep wells, red edges */
list.thorn={prof:[[.38,.04],[.46,.02],[.55,0],[.68,0],[.76,.05],[.8,.06]],edge:[[.38,.05],[.5,.0],[.72,.0],[.84,.05],[.88,.06]],round:.016,
 holes:[[[.3,.52,.5,.52,.62,.43,.83,.43,.895,.52,.885,.79,.78,.79,.6,.7,.3,.68],.17,{r:.012}],[[-.26,.45,.26,.45,.2,.66,-.2,.66],.22,{r:.012,one:1}]],
 parts(T,A,p,M){const red=new THREE.MeshPhysicalMaterial({color:p.b,clearcoat:1,roughness:.35});
  T.mesh([.3,.52,.5,.52,.62,.43,.83,.43,.895,.52,.885,.79,.78,.79,.6,.7,.3,.68],-.12,{s:.028});T.mesh([-.26,.45,.26,.45,.2,.66,-.2,.66],-.13,{one:1,s:.028});
  T.line([.36,.615,.64,.615],.02,{t:[.25,1],c:-.02,bed:.016});T.line([.64,.615,.86,.755],.02,{t:[1,.8],c:-.02,bed:.016});T.line([.64,.615,.8,.47],.02,{t:[1,.5],c:-.02,bed:.016});
  for(const q of[-1,1])T.pipe(q*.095,.545,.062,{c:.05,l:.22});T.one([-.27,.436,.27,.436,.27,.446,-.27,.446],-.01,.008,red,{r:.002});
  T.put([.27,.44,.31,.44,.28,.7,.24,.7],-.06,.02,M.carbon,{r:.004});T.put([.9,.42,.94,.42,.94,.8,.9,.8],-.02,.012,M.carbon,{r:.006});
  ramp(T,A,M,{x:T.x,w:.8,h:.28,n:9,lip:red});rain(T,M)}};
/* a black belt with two corners of light, lip above it */
list.wave={prof:[[.38,.06],[.5,.05],[.58,.02],[.64,-.01],[.77,-.01],[.82,.03],[.9,.055]],round:.035,
 art(g,p,poly){poly(g,p.b,-1.1,0,1.1,0,1.1,1.3,-1.1,1.3);for(const q of[-1,1]){poly(g,p.c,q*1.1,.3,q*1.1,.62,q*.66,.6,q*.5,.3);for(let i=0;i<4;i++)poly(g,p.a,q*(1.06-i*.12),.3,q*(1.01-i*.12),.3,q*(.9-i*.12),.62,q*(.95-i*.12),.62)}poly(g,p.a,-1.1,.845,1.1,.845,1.1,.86,-1.1,.86)},
 holes:[[[-.885,.645,.885,.645,.885,.79,.8,.81,-.8,.81,-.885,.79],.07,{r:.028,one:1}],[[-.34,.415,.34,.415,.3,.53,-.3,.53],.2,{r:.03,one:1}],[[.62,.42,.84,.42,.86,.56,.7,.56],.1,{r:.02}]],
 parts(T,A,p,M){
  T.one([-.875,.655,.875,.655,.875,.785,.795,.8,-.795,.8,-.875,.785],-.05,-.02,M.gloss,{r:.022,L:.12});T.mesh([.62,.42,.84,.42,.86,.56,.7,.56],-.05);T.mesh([-.34,.415,.34,.415,.3,.53,-.3,.53],-.12,{one:1});
  T.line([.4,.775,.845,.775,.845,.68,.6,.68],.014,{t:[.5,1],c:-.006,bed:0});T.line([.5,.728,.79,.728],.02,{c:-.006,bed:0,t:[.4,1]});T.line([-.36,.775,.36,.775],.005,{one:1,c:-.008,bed:0});
  for(let i=0;i<5;i++)T.put([.46+i*.035,.672,.48+i*.035,.672,.48+i*.035,.69,.46+i*.035,.69],-.02,-.008,T.red,{r:.002,b:0});
  for(const q of[-1,1])T.pipe(q*.115,.47,.06,{c:.06,l:.2});T.put([.655,.47,.84,.47,.845,.482,.66,.482],-.05,-.005,M.carbon,{r:.002});T.put([.67,.515,.85,.515,.855,.527,.675,.527],-.05,-.005,M.carbon,{r:.002});
  ramp(T,A,M,{x:T.x,w:.72,h:.26,n:7,end:new THREE.MeshPhysicalMaterial({color:p.c,clearcoat:1,roughness:.35})});rain(T,M);hook(T,A,M,.44,.345,new THREE.MeshStandardMaterial({color:p.a,roughness:.5}))}};
/* two thin hooks of light in the round corners, a band in the second colour */
list.jade={prof:[[.38,.06],[.5,.05],[.6,.01],[.7,0],[.79,.01],[.86,.05]],round:.05,
 art(g,p,poly){poly(g,p.b,-1.1,.0,1.1,0,1.1,.5,.72,.5,.6,.6,-.6,.6,-.72,.5,-1.1,.5);g.strokeStyle='#d8a545';g.lineWidth=.008;for(let i=0;i<9;i++)for(let k=1;k<3;k++){g.beginPath();g.ellipse(-.88+i*.22,.43,.07*k,.04*k,i,0,7);g.stroke()}poly(g,p.c,-1.1,.5,-.72,.5,-.6,.6,.6,.6,.72,.5,1.1,.5,1.1,.515,.73,.515,.61,.615,-.61,.615,-.73,.515,-1.1,.515)},
 holes:[[[.42,.64,.83,.64,.865,.7,.84,.775,.5,.785,.42,.74],.09,{r:.03}],[[-.25,.415,.25,.415,.25,.54,-.25,.54],.2,{r:.045,one:1}],[[.4,.42,.66,.42,.6,.52,.44,.52],.16,{r:.04}]],
 parts(T,A,p,M){const or=new THREE.MeshPhysicalMaterial({color:p.c,clearcoat:1,roughness:.4});
  T.put([.43,.65,.825,.65,.855,.7,.833,.767,.505,.777,.43,.735],-.07,-.035,M.lens,{r:.024});T.mesh([-.25,.415,.25,.415,.25,.54,-.25,.54],-.1,{one:1});
  T.line([.47,.75,.79,.745,.83,.7,.79,.667,.6,.665],.013,{t:[.35,1],c:-.016,bed:0});for(let i=0;i<6;i++)T.put([.5+i*.045,.69,.53+i*.045,.69,.53+i*.045,.722,.5+i*.045,.722],-.036,-.026,T.red,{r:.006,b:0});
  T.one([-.37,.655,.37,.655,.37,.765,-.37,.765],-.02,.004,M.gloss,{r:.02,L:.12});T.one([-.35,.704,.35,.704,.35,.712,-.35,.712],.0,.008,T.red,{r:.002,b:0});
  for(const q of[-1,1])T.pipe(q*.53,.47,.05,{c:.05,l:.2,k:1.5,m:M.gun});
  ramp(T,A,M,{x:T.x,w:.72,h:.26,n:7,lip:or});rain(T,M);hook(T,A,M,-.36,.345)}};
/* rings of light, two on each side, in a black belt between two blades */
list.white={prof:[[.38,.07],[.52,.06],[.62,.02],[.68,-.01],[.86,-.01],[.91,.04],[1.0,.07]],round:.022,
 art(g,p,poly){for(const q of[-1,1]){poly(g,p.b,q*1.1,.3,q*1.1,.64,q*.86,.64,q*.72,.5,q*.84,.3);poly(g,p.b,q*1.1,.92,q*.5,.92,q*.46,.935,q*1.1,.935)}},
 holes:[[[-.9,.68,.9,.68,.9,.87,.84,.9,-.84,.9,-.9,.87],.08,{r:.02,one:1}],[[-.52,.42,.52,.42,.44,.58,-.44,.58],.2,{r:.02,one:1}]],
 parts(T,A,p,M){const red=new THREE.MeshPhysicalMaterial({color:p.b,clearcoat:1,roughness:.35});
  T.one([-.89,.69,.89,.69,.89,.86,.832,.89,-.832,.89,-.89,.86],-.06,-.03,M.gloss,{r:.016,L:.12});T.mesh([-.52,.42,.52,.42,.44,.58,-.44,.58],-.12,{one:1,s:.026});
  for(const[z,r]of[[.75,.076],[.545,.066]]){T.put(hex(z,.785,r+.012),-.05,-.012,M.gun,{r:.01,holes:[hex(z,.785,r)]});T.put(hex(z,.785,r-.004),-.05,-.012,T.red,{r:.01,holes:[hex(z,.785,r*.62)]});T.put(hex(z,.785,r*.36),-.05,-.02,M.lens,{r:.006})}
  T.one([-.42,.765,.42,.765,.42,.805,-.42,.805],-.05,-.016,M.carbon,{r:.006,L:.14});T.one([-.4,.782,.4,.782,.4,.788,-.4,.788],-.02,-.01,T.red,{r:.001,b:0});
  for(const q of[-1,1]){T.pipe(q*.34,.5,.066,{c:.07,l:.22});T.pipe(q*.19,.5,.05,{c:.06,l:.2})}T.put([.58,.42,.6,.42,.53,.58,.51,.58],-.03,.05,M.carbon,{r:.003});T.put([.66,.42,.68,.42,.61,.58,.59,.58],-.03,.05,M.carbon,{r:.003});
  ramp(T,A,M,{x:T.x,w:.78,h:.27,n:9,lip:red,end:red});rain(T,M);hook(T,A,M,-.5,.35,red)}};
/* the eyes and claws of a dragon, gold round everything */
list.dragon={prof:[[.4,.05],[.5,.01],[.58,.0],[.64,.06]],edge:[[.4,.05],[.52,.0],[.84,.0],[.92,.05],[.96,.07]],round:.026,
 art(g,p,poly){g.strokeStyle=p.b;for(let i=0;i<9;i++)for(let j=-10;j<=10;j++){g.globalAlpha=.9;g.lineWidth=.007;g.beginPath();g.ellipse((j+(i%2)*.5)*.1,.42+i*.064,.056,.06,0,Math.PI,2*Math.PI);g.stroke()}g.globalAlpha=1},
 holes:[[[.36,.47,.62,.43,.87,.43,.9,.6,.885,.86,.78,.86,.66,.72,.5,.6,.36,.56],.19,{r:.02}],[[-.29,.43,.29,.43,.24,.575,-.24,.575],.22,{r:.03,one:1}]],
 parts(T,A,p,M){const au=new THREE.MeshPhysicalMaterial({color:p.b,roughness:.3,metalness:.85,clearcoat:.8});
  const w=[.36,.47,.62,.43,.87,.43,.9,.6,.885,.86,.78,.86,.66,.72,.5,.6,.36,.56];T.mesh(w,-.14,{s:.026});T.mesh([-.29,.43,.29,.43,.24,.575,-.24,.575],-.13,{one:1,s:.026});
  T.put(Shape.grow(w,.014),-.01,.01,au,{r:.03,holes:[Shape.grow(w,-.002)]});T.one([-.306,.42,.306,.42,.25,.59,-.25,.59],-.01,.012,au,{r:.036,holes:[[-.285,.436,.285,.436,.235,.572,-.235,.572]]});
  // eye: a slit of light under a golden brow; claws under it
  T.put([.5,.6,.66,.7,.83,.79,.86,.74,.8,.66,.68,.6],-.08,-.03,M.gloss,{r:.012});T.put([.55,.622,.67,.69,.82,.765,.838,.738,.785,.672,.68,.625],-.04,-.014,T.red,{r:.01,b:.003});T.put([.665,.628,.715,.642,.735,.72,.69,.7],-.03,-.006,M.hole,{r:.012,b:0});
  for(let i=0;i<3;i++)T.put(Shape.strip([.44+i*.14,.445+i*.002,.5+i*.14,.5+i*.02,.53+i*.14,.57+i*.03],.03,.2,1),-.05,.016,au,{r:.003});
  for(const z of[-.12,.12])T.pipe(z,.502,.056,{c:.06,l:.22,m:M.gold});T.line([-.3,.612,.3,.612],.008,{one:1,c:.006,bed:.007});
  ramp(T,A,M,{x:T.x,w:.8,h:.28,n:9,lip:au,end:au});rain(T,M)}};
return list;
})();
