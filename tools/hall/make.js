// Takes the pictures that the lobby shows behind the car: node tools/hall/make.js [track number ...]   (0-5, without numbers all six)
// Needs node with playwright, python3 with pillow, numpy and scipy, and the internet once for the brush font. Writes img/hall-*.webp and prints
// what hall.js has to know about every picture: direction of the sun, colour of the road, places of the start lights and of the waving flags.
const{chromium}=require('playwright'),fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const H=__dirname,T=path.join(H,'tmp'),FONT='https://raw.githubusercontent.com/max32002/masafont/master/webfont/MasaFont-Bold.woff2',VIEW={tx:.72,tt:.46,tb:.16},W=2560,HIGH=1102;
(async()=>{
 fs.mkdirSync(T,{recursive:true});const f=path.join(T,'brush.woff2');if(!fs.existsSync(f)){const r=await fetch(FONT);if(!r.ok)throw Error('brush font: '+r.status);fs.writeFileSync(f,Buffer.from(await r.arrayBuffer()))}
 execFileSync('python3',[path.join(H,'build.py'),T],{stdio:'inherit'});
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--allow-file-access-from-files']});
 for(const ti of process.argv.length>2?process.argv.slice(2).map(Number):[0,1,2,3,4,5]){
  const p=await b.newPage({viewport:{width:400,height:300}});p.on('pageerror',e=>console.log('error',e.message));await p.goto('file://'+path.join(H,'hall.html'));await p.evaluate(ti=>setup(ti),ti);
  const save=(name,u)=>fs.writeFileSync(path.join(T,name),Buffer.from(u.split(',')[1],'base64'));
  // four parts, each as large as the finished picture: halved afterwards, all edges are smooth
  for(let j=0;j<2;j++)for(let i=0;i<2;i++)save(`${j}${i}.png`,await p.evaluate(([W,H,q])=>{shot(W,H,[-34,0,1.05],0,q);return R.domElement.toDataURL('image/png')},[W,HIGH,{...VIEW,x0:(i-1)*VIEW.tx,x1:i*VIEW.tx,y1:VIEW.tt-j*(VIEW.tt+VIEW.tb)/2,y0:VIEW.tt-(j+1)*(VIEW.tt+VIEW.tb)/2}]));
  save('z.png',await p.evaluate(([W,H,q])=>{depth(W,H,[-34,0,1.05],0,q);return R.domElement.toDataURL('image/png')},[W,HIGH,{...VIEW,x0:-VIEW.tx,x1:VIEW.tx,y0:-VIEW.tb,y1:VIEW.tt}]));
  const o=await p.evaluate(()=>{const t=World.dir(-34),s=new THREE.Vector3(...w.T.sun).normalize(),n=v=>+v.toFixed(4),q=p=>{const x=p[0]-cam.position.x,y=p[1]-cam.position.y,z=p[2]-cam.position.z,d=x*t.x+z*t.z;return[n((z*t.x-x*t.z)/d),n(y/d),d]},L=w.lampsAt.map(q);
   return{id:w.T.id,sun:[n(s.z*t.x-s.x*t.z),n(s.y),n(-s.x*t.x-s.z*t.z)],lamps:[L[0][0],n(L[2][0]-L[0][0]),L[0][1],L[1][1]],flags:w.flown.map(o=>{const c=q(o.p);return[c[0],c[1],n(o.w/c[2]),o.k]}).filter(f=>Math.abs(f[0])<.74&&f[1]<.47)}});
  console.log(JSON.stringify(o));execFileSync('python3',[path.join(H,'grade.py'),T,o.id],{stdio:'inherit'});await p.close()}
 await b.close()})().catch(e=>{console.error(e.message);process.exit(1)});
