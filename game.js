/* The race: rules, rivals, friends, sound, display and the main loop. The lobby (lobby.js) starts races, view.js draws them. */
{
const $=i=>document.getElementById(i);
const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t;
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const fmt=t=>{const c=Math.round(t*100),m=Math.floor(c/6000);return m+':'+String(Math.floor(c%6000/100)).padStart(2,'0')+'.'+String(c%100).padStart(2,'0')};

/* ---------- measures: metres and seconds. 62 m/s is shown as 300 km/h. x is counted in half road widths ---------- */
const MAX=62, HW=World.HW, PIT=World.PIT, LONG=4.75, WIDE=2.15;
const TRACKS=World.TRACKS;
let T,P,LEN,LAPS;
const build=(i,laps=0)=>{T=TRACKS[i];P=World.path(i);LEN=P.L;LAPS=laps||T.laps};
const slot=d=>((Math.round(d/P.ds)%P.n)+P.n)%P.n;
/* how hard the road bends at d. The tightest bends count a little less, or nobody could hold them */
const bend=d=>{let u=d/P.ds%P.n;if(u<0)u+=P.n;const i=Math.floor(u)%P.n,c=lerp(P.c[i],P.c[(i+1)%P.n],u-Math.floor(u)),a=Math.abs(c);return a<3.5?c:Math.sign(c)*(3.5+(a-3.5)*.62)};
const room=(d,side)=>((side<0?P.bl:P.br)[slot(d)]-1.35)/HW; // how far out the barrier lets you go

/* ---------- state ---------- */
const DIFF=[['輕鬆',.86,.8],['標準',.94,1],['瘋狂',1.01,1.25]]; // name, pace of the rivals, factor of the prize money
const FOES=['阿速','小風','雷哥','飄移婆婆','九號','鐵頭','閃電貓'];
const G={mode:'menu',track:0,diff:1,sound:true,auto:false};
/* the race that is on, or comes next. type: free = own choice, rank = for stars, duel = against a friend, long = the 24 hours. k = factor of the prize, nitro = bring a bottle along, gift = that bottle is free */
let race={type:'free',road:0,level:DIFF[1][1],k:1,laps:0,nitro:false};
/* the 24 hours: ten laps of the longest day circuit. from = hour of the start, set = laps a set of tyres lasts, turn = laps between two stops of a rival, say = what is told at which hour */
const DAY={road:TRACKS.findIndex(t=>t.id==='lm'),laps:10,from:16,set:4.2,turn:3,say:[[20.6,'太陽快下山了'],[22.2,'天黑了，車燈打開'],[24,'半夜 12 點，還在跑！'],[29.9,'天亮了！'],[36,'中午 12 點，還有 4 小時']]};
const HOUR=5670,is24=()=>race.type==='long'; // metres of one hour
const passed=()=>is24()?24*clamp(R.d/(LAPS*LEN),0,1):Math.max(0,R.d)/HOUR; // hours since the start: they pass with the distance, so that the last one of the 24 ends at the finish line
/* the weather. Every race draws its own showers: [start, end, strength], in hours since the start. They begin on the way round, and never so late that nobody can come in for rain tyres any more.
   Clouds, rain and the water on the road follow from the hour alone: a race that goes on later finds its weather again, the pit crew can look ahead, and two friends get wet at the same place */
function showers(r=Math.random){const l=[],lap=24/DAY.laps,u=(a,b)=>a+(b-a)*r(),two=v=>Math.round(v*100)/100;let n=[0,0,1,1,2][Math.floor(r()*5)];
 while(n<DAY.laps-1){const a=n+u(.3,.75),b=a+u(1.35,1.95);l.push([two(a*lap),two(b*lap),two(u(.5,1))]);n=Math.ceil(b+u(.7,1.9))}return l}
/* in the shorter races there is one shower or none. It comes early enough for a stop at the end of a lap, or it rains from the start and everybody sets out on rain tyres. So it always is where nobody can stop, because the race has a single lap */
let fair=1; // races without rain in a row: the longer it stays dry, the sooner it rains
function shower(r,chance){const lap=LEN/HOUR,u=(a,b)=>a+(b-a)*r(),two=v=>Math.round(v*100)/100,w=two(u(.6,1));if(r()>=chance)return[];
 if(LAPS<2||r()<.25)return[[-2,two(u(.45,1.1)*LAPS*lap),w]];const a=(LAPS>2&&r()<.4?1:0)+u(.2,.68);return[[two(a*lap),two((a+u(1.3,2.3))*lap),w]]}
const dice=t=>{let s=7;for(const c of t)s=(s*31+c.charCodeAt(0))%2147483647||1;const r=()=>(s=s*16807%2147483647)/2147483647;r();r();r();return r}; // the same word gives the same throws on both sides of a duel
function forecast(){if(G.wx)return G.wx;if(is24())return showers();if(race.type==='duel')return shower(dice(String(race.id)),.6);const l=shower(Math.random,[.45,.7,1][Math.min(2,fair)]);fair=l.length?0:fair+1;return l} // G.wx = weather asked for by a test
const most=f=>R.wx.reduce((m,[a,b,w])=>Math.max(m,f(a,b,w)),0),haste=()=>is24()?1:.5; // clouds gather and roads dry twice as fast where the race is short
const rainAt=h=>{const q=haste();return most((a,b,w)=>w*soft(a,a+.3*q,h)*(1-soft(b-.4*q,b,h)))},cloudAt=h=>{const q=haste();return most((a,b,w)=>(.64+.36*w)*soft(a-1.2*q,a-.05*q,h)*(1-soft(b-.1*q,b+1.1*q,h)))},waterAt=h=>{const q=haste();return most((a,b,w)=>Math.min(1,.6+.5*w)*soft(a+.04*q,a+.55*q,h)*(1-soft(b-.15*q,b+1.2*q,h)))};
const suits=()=>R.wx.length&&waterAt(passed()+.55*haste())>.3?1:0; // tyres the crew puts on now: 1 = rain tyres
const take=o=>{if(Number.isInteger(o.diff))G.diff=clamp(o.diff,0,2);if(typeof o.sound==='boolean')G.sound=o.sound;G.track=Math.max(0,TRACKS.findIndex(t=>t.id===o.trk))};
const mine=()=>({trk:TRACKS[G.track].id,car:S.car,rig:S.rig,diff:G.diff,sound:G.sound});
const SAVE=6; // version of a race that is put away to go on later; older ones know nothing of the life of a set of tyres
const stored=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch{return null}};
const old=stored('speed-opt')||{};take(old);
/* on the web page everybody has a place of their own in this browser: the guest, and every Google account that signed in here */
let own=Account.id;const spot=k=>own?k+'.'+own:k;
/* the save. Whoever played before there was a lobby keeps the car they drove */
let S;{const s=stored(spot('speed-save'));S=Store.mend(s);if(!s&&Number.isInteger(old.car)&&old.car>0&&old.car<8){S.cars.push(old.car);S.car=old.car;S.rig=old.rig===1?1:0}}
// best times by circuit; those of roads that no longer exist stay in the list untouched
let best=stored(spot('speed-best-3d'))||{};
const save=()=>{try{localStorage.setItem('speed-opt',JSON.stringify(mine()));localStorage.setItem(spot('speed-best-3d'),JSON.stringify(best))}catch{}};
/* every change of the save goes to this browser at once, and a moment later into the player's account: the one of claude.ai, or the one of Google on the web page */
const keep=()=>{S.at=Date.now();try{localStorage.setItem(spot('speed-save'),JSON.stringify(S))}catch{}save();cloud.push()};
const quick=(a,b)=>{const o={...a};for(const k in b||{}){const p=o[k],q=b[k];if(q&&q.t>0)o[k]=p?{t:Math.min(p.t,q.t),l:Math.min(p.l,q.l)}:{...q}}return o}; // the better of two lists of times
const home=()=>new Promise(r=>{const t=()=>G.mode==='menu'?r():setTimeout(t,300);t()}); // nobody gets another save in the middle of a race
/* far = a save from the account that still has to be taken over. Until then nothing is written there. With Google: met = the state this browser and the cloud last had in common, mine = what this page has written itself */
const cloud={doc:null,far:null,busy:false,due:0,sent:'',off:null,met:0,mine:new Set(),
 async open(){try{const use=window.claude?.use;if(!use)return;const[db,user]=await Promise.all([use('db'),use('user')]);const id=db&&user&&await user.id();if(!id)return;
   const doc=db.doc('data/users/'+id+'/save'),snap=await doc.get();if(snap.metadata.fromCache)return; // not sure what is stored there: leave it alone on this visit
   const far=snap.exists?snap.data():null,acc=(()=>{try{return localStorage.getItem('speed-acc')}catch{return null}})();
   if(far?.save?acc!==id||(far.save.at||0)>S.at:acc&&acc!==id)this.far=far?.save?far:{save:Store.fresh(),best:{},other:true}; // nobody goes on with the save of somebody else who used this browser
   try{localStorage.setItem('speed-acc',id)}catch{}this.doc=doc;this.sent=far?JSON.stringify(far):'';this.take();this.push();
   doc.onSnapshot(s=>{if(s.metadata.fromCache||!s.exists)return;const d=s.data();if((d?.save?.at||0)>S.at){this.far=d;this.take()}},()=>{})}catch{}}, // no account, no matter: the save on this device is enough
 take(){const d=this.far;if(!d||G.mode!=='menu')return;this.far=null;const both=own&&S.at!==this.met; // both sides have gone on: nothing of either gets lost
  S=both?Store.merge(d.save,S):Store.mend(JSON.parse(JSON.stringify(d.save)));if(both)S.at=Date.now();best=d.other?{}:quick(best,d.best);this.met=d.save.at;this.lay();Lobby.renew(S);Pals.hello();if(both)this.push()},
 lay(){try{localStorage.setItem(spot('speed-save'),JSON.stringify(S));localStorage.setItem(spot('speed-best-3d'),JSON.stringify(best))}catch{}this.mark()},
 mark(){if(own)try{localStorage.setItem('speed-sync.'+own,this.met)}catch{}},
 push(){if(!this.doc||this.due||this.far)return;this.due=setTimeout(()=>{this.due=0;this.write()},1500)},
 async write(){if(this.far||!this.doc)return;if(this.busy)return this.push();const o={save:S,best},t=JSON.stringify(o),doc=this.doc;if(t===this.sent)return;this.busy=true;const at=S.at;this.mine.add(at);const slow=setTimeout(()=>Account.mood('unavailable'),9000); // without a network this takes until there is one
  try{const other=await doc.set(JSON.parse(t),this.met);if(doc===this.doc&&own&&other){this.far=other;setTimeout(()=>this.take())}else if(doc===this.doc){this.sent=t;this.met=at;this.mark();Account.mood('')}}
  catch(e){if(doc===this.doc){if(e?.code==='unavailable')this.push();else{this.doc=null;Account.mood(e?.code||'error');if(own)this.again(own,doc,e?.code)}}}
  clearTimeout(slow);if(doc===this.doc||!this.doc)this.busy=false},
 async flush(){clearTimeout(this.due);this.due=0;for(let i=0;i<40&&this.busy;i++)await new Promise(r=>setTimeout(r,100));await this.write()},
 drop(){this.off?.();clearTimeout(this.due);this.off=this.doc=this.far=null;this.due=this.met=0;this.sent='';this.busy=false},
 again(id,doc,why){setTimeout(()=>{if(Account.id===id&&!this.doc)this.enter(id,doc).then(r=>Account.mood(r.bad||''))},/denied|exhausted/.test(why)?300000:30000)},
 /* somebody signed in with Google. Their save in the cloud, what this browser has of it, and what was done here without signing in come together */
 async enter(id,doc){
  let far=null,bad='';try{far=await doc.get();if(far)far={save:Store.mend(far.save),best:far.best||{}}}catch(e){bad=e?.code||'error'}
  await home();if(Account.id!==id)return{back:true};
  const back=own===id,raw=stored('speed-save.'+id),here=raw&&{save:back?S:Store.mend(raw),best:back?best:stored('speed-best-3d.'+id)||{}},guest=own?null:{save:S,best},mark=+stored('speed-sync.'+id)||0; // mark = when this browser and the cloud last agreed
  const one=far&&here&&(far.save.at===mark||far.save.at===here.save.at?here:here.save.at===mark?far:null); // only one of the two has gone on since then
  const now=far&&here?one||{save:Store.merge(far.save,here.save),best:{}}:far||here||guest||{save:Store.fresh(),best:{}},moved=now===guest;
  this.drop();own=id;S=now.save;best=quick(quick({...here?.best},far?.best),now.best);if(now!==far&&now!==here)S.at=Date.now();
  if(moved)try{localStorage.removeItem('speed-save');localStorage.removeItem('speed-best-3d')}catch{}
  this.met=bad?mark:far?far.save.at:0;this.lay();
  if(bad)this.again(id,doc,bad);else{this.doc=doc;this.sent=far?JSON.stringify(far):'';this.off=doc.watch(d=>{if(d.save.at!==this.met&&!this.mine.has(d.save.at)){this.far=d;this.take()}})}
  Lobby.renew(S);this.push();return{bad,back,far:!!far,moved:moved&&Store.played(S),guest:guest&&!moved&&Store.played(guest.save)?guest:null}},
 async leave(){await home();this.drop();own='';S=Store.mend(stored('speed-save'));best=stored('speed-best-3d')||{};Lobby.renew(S)}}; // signed out: the guest of this browser is back
let R; // race state, plain JSON
let ways=[]; // the line of every car from its container to the grid
const keys={l:0,r:0,u:0,d:0,h:0,n:0}; // h = drift, n = nitro

const mix=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}; // in any order
function grid(wx=[]){ // wx = the showers of this race
 const car=S.car,kit=S.kit[car]||{},look=Cars.word(car,kit),duel=race.type==='duel',long=race.type==='long',lvl=race.level,pits=LAPS>1?1:0,o=[];
 const place=i=>({d:-6-7.5*i,x:i%2?-.45:.45}),when=long?[2,3,4,3,2,4,3]:LAPS>2?[1,2,1,2,2,1,2]:[1,1,0,1,1,0,1]; // lap after which a rival stops for tyres
 const field=mix(Cars.LIST.map((c,i)=>i).filter(i=>i!==car)).slice(0,7),spare=[0,1,2,3,4,5,6,7].filter(i=>i!==car&&!field.includes(i)),box=i=>i<8?i:spare.shift(); // other rivals every time. The first eight cars have a garage of their own, the rest move into the free ones
 const foe=(name,look,box,q,i,more)=>({name,id:Cars.read(look).id,look:String(look),box,col:Cars.hue(look),foe:1,len:LONG,d:q.d,x:q.x,tx:q.x,lv:0,slot:q.d,sx:q.x,s:0,v:0,top:MAX*(lvl||1)*(1-i*.016),fin:0,pd:0,row:7-i,ty:1,rt:0,bold:i%4===2?1:0,far:70+i*5%7*30,beat:.72+i*3%7*.07,pit:0,go:0,wait:0,py:0,stop:pits*when[i],turn:long?DAY.turn:0,halt:3+(i*5%7)*.2,...more});
 if(duel)o.push(foe(race.foe.n,race.foe.look,race.host?1:0,{d:-6,x:race.host?-.45:.45},0,{net:1,rig:race.foe.rig,board:race.foe.n,stop:0,halt:View.HALT,dr:0,on:0}));
 else FOES.forEach((name,i)=>o.push(foe(name,field[i],box(field[i]),place(i),i)));
 const q=duel?{d:-6,x:race.host?.45:-.45}:place(7),p=duel&&race.even?Store.even(car):Store.perf(car,kit);
 R={d:q.d,x:q.x,slot:q.d,sx:q.x,s:0,off:0,ft:0,v:0,st:0,dr:0,look,box:duel?(race.host?0:1):box(car),p,nos:race.nitro?1:0,nb:race.nitro?2:0,lock:0,used:0,on:0,slide:0,slid:0,t:0,lapT:0,lap:1,laps:[],fin:0,cnt:3.6,launch:0,bump:0,pits,life:(long?DAY.set:.62*LAPS)*LEN,...(long?{hour:DAY.from,told:0}:{}),wx,sky:0,rain:0,wet:0,dim:0,rt:0,ty:1,warn:0,want:0,pit:0,go:0,wait:0,py:0,braking:0,halt:View.HALT,board:duel?S.name:'',cars:o};
 if(wx.length){R.rain=rainAt(0);R.dim=cloudAt(0);R.wet=waterAt(0);if(R.wet>.3){R.sky=-1;for(const q of[R,...o])q.rt=1}}
 plot();
}
const plot=()=>{ways=[...R.cars.filter(o=>o.foe),R].map((o,i)=>World.way(i,{d:o.slot,x:o.sx*HW}))};
const gap=(a,b)=>{let z=(a.d-b.d)%LEN;if(z>LEN/2)z-=LEN;if(z<-LEN/2)z+=LEN;return z},near=o=>gap(o,R); // metres from b to a along the lap

/* ---------- arrival: the film, then your own way out of the container ---------- */
function follow(o,w,dt){ // a rival rolls down its ramp and to its place
 o.v=Math.min(o.v+(o.s<7?3.4:7)*dt,15.5,(w.len-o.s)*1.05+.3);o.s=Math.min(w.len,o.s+o.v*dt);if(w.len-o.s<.06){o.s=w.len;o.v=0}
 const a=w.at(o.s);o.d=a.d;o.x=a.x/HW}
let quiet=false; // no truck sounds while the film is being skipped
function arrive(dt){ // the film runs on race state too, so skipping it only means running it faster
 const t=R.ft;R.ft+=dt;R.cars.forEach((o,i)=>{if(R.ft>View.FILM.go(i))follow(o,ways[i],dt)});
 if(R.ft>=View.FILM.end){G.mode='form';const a=ways.at(-1).at(0);R.d=a.d;R.x=a.x/HW;return true}
 if(quiet)return;for(let i=0;i<ways.length;i++){const c=View.FILM.door(i,ways.length)+1;if(t<c&&R.ft>=c)clank()}
 const k=View.FILM.park;if(R.ft>k+.2&&R.ft<k+3.2&&Math.floor(t*2)!==Math.floor(R.ft*2))beep(1180,.2,.05)}
function form(dt){
 const w=ways.at(-1),I=G.auto?{s:0,u:1,d:0}:{s:keys.r-keys.l,u:keys.u||(touch&&!keys.d),d:keys.d},rem=w.len-R.s;
 R.v=clamp(R.v+(I.u?8:I.d?-28:-6)*dt,0,Math.min(R.s<7.5?6.5:18,rem*1.1+.35));R.st+=(I.s-R.st)*Math.min(1,dt*9);R.dr=0;R.on=0;
 if(R.s>9)R.off+=dt*6.5*R.st*Math.min(1,R.v/11);if(rem<28)R.off-=R.off*Math.min(1,dt*2.6*Math.min(1,R.v/7));
 R.s=Math.min(w.len,R.s+R.v*dt);const a=w.at(R.s);R.off=clamp(a.x+R.off,Math.min(-.86*HW,a.x),.86*HW)-a.x;R.d=a.d;R.x=(a.x+R.off)/HW;
 let ok=1;R.cars.forEach((o,i)=>{follow(o,ways[i],dt);if(o.s<ways[i].len)ok=0});
 say(rem>1.5?(R.v<.4&&!I.u?(touch?'放開煞車，把車開出貨櫃':'按住 ↑ 把車開出貨櫃'):R.s<9?'開下尾門斜坡':'前往黃色起跑格，還有 '+Math.max(1,Math.round(rem))+' 公尺'):'就位');
 if(rem<.1&&ok){R.d=R.slot;R.x=R.sx;R.off=R.v=R.st=0;for(const o of R.cars){o.d=o.slot;o.x=o.tx=o.sx;o.v=0}R.cnt=3.6;G.mode='count';if(race.type==='duel'){R.cnt=99;Duel.ready()}else say(touch?'':'轉彎時按住空白鍵甩尾'+(R.nb?'，Shift 放氮氣':''))}
}
const say=t=>{if(last.say!==t){last.say=t;$('toast').textContent=t;$('toast').style.opacity=t?1:0;toastT=0}};

/* ---------- pit stop: the car drives itself along the pit lane to its own garage, stands there, and comes back out ----------
   pit = 0 on the track, 1 on the way in, 2 standing, 3 on the way out */
const since=d=>{const s=(d%LEN+LEN)%LEN;return s>LEN/2?s-LEN:s}; // metres from the finish line, negative before it
const soft=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
const through=(id,s)=>{const l=World.lane(s),u=s-World.boxAt(id);return -(l+(PIT.box-l)*soft(-17,-5,u)*(1-soft(4,17,u)))/HW}; // where the car of this garage drives
const IN=-285,LATE=-212; // from here to here the turn into the pits can still be made
const nextIn=()=>R.d<0?1:Math.floor(R.d/LEN)+1+(since(R.d)<0&&since(R.d)>LATE?1:0); // lap at whose end the pit entry comes next
const free=()=>!!R.pits&&!R.pit&&!R.fin,can=()=>free()&&nextIn()<LAPS;
function stop(o,id,dt,all){
 if(o.pit===2){o.v=0;o.braking=1;o.wait-=dt;if(o.wait<=0&&!all.some(q=>q!==o&&(q.pit&1)&&gap(q,o)>-17&&gap(q,o)<6&&Math.abs(q.x)<2.3)){o.pit=3;o.ty=1;o.rt=o.fit}return} // leave when the lane is clear
 const s=since(o.d),go=o.go=World.boxAt(id)-s;let lim=o.pit===3&&s>PIT.out0?MAX:PIT.limit,hard=MAX*.55;
 if(o.pit===1){if(s<PIT.in1){hard=Math.max(hard,(o.v*o.v-lim*lim)/2/(PIT.in1-s));lim=Math.sqrt(lim*lim+44*(PIT.in1-s))}lim=Math.min(lim,Math.sqrt(16*Math.max(0,go))+.2)}
 for(const q of all)if(q!==o&&q.pit&1){const z=gap(q,o);if(z>0&&z<26&&Math.abs(q.x-o.x)*HW<2.4)lim=Math.min(lim,Math.max(0,q.v+(z-8)*.9))} // keep behind whoever is in the lane
 o.braking=lim<o.v-.5?1:0;o.v+=clamp(lim-o.v,-hard*dt,MAX*.2*dt);o.d+=o.v*dt;
 const x=o.x+clamp(through(id,since(o.d))-o.x,-1.2*dt,1.2*dt);if(o.v>.4)o.py+=(Math.atan2((x-o.x)*HW,o.v*dt)-o.py)*Math.min(1,dt*12);o.x=x;
 if(o.pit===1)o.fit=suits();if(o.pit===1&&go<.2){o.pit=2;o.took=o.rt;o.wait=o.halt;o.v=0;o.py=0}else if(o.pit===3&&since(o.d)>PIT.out1)o.pit=0}
function book(){ // ask for a stop, or take it back
 if(G.mode!=='race'||R.pit)return;if(!R.pits)return toast('這場只跑一圈，輪胎夠用');
 if(R.want){R.want=0;return toast('取消進站')}if(!can())return toast('最後一圈不用再進站');R.want=1;beep(700,.12);toast('這圈跑完就進站'+(R.rt===suits()?'':'，換'+TYRE[suits()]))}
const grip=o=>1-.24*Math.pow(1-o.ty,1.4); // worn tyres make a car slower
const wear=(o,dt,k=1)=>{if(R.pits)o.ty=Math.max(0,o.ty-o.v*dt*k*(o.rt?lerp(1.7,.85,R.wet):1-.3*R.wet)/R.life)};
/* water on the road: dry tyres slide and lose speed, rain tyres grip. On a dry road rain tyres are too soft: a little slow, and soon gone */
const TYRE=['乾胎','雨胎'],hug=o=>o.rt?lerp(.93,.9,R.wet):1-.44*R.wet,pace=o=>o.rt?lerp(.93,.96,R.wet):1-(is24()?.17:.22)*R.wet; // in a short race there are few metres to win back a stop, so there dry tyres lose more
/* R.sky = what was told last: 0 fair, 1 clouds, 2 rain, 3 rain is over, road still wet, -1 nothing yet of the rain at the start */
function weather(){
 const h=passed(),key=touch?'點「進站」':'按 P 進站';R.rain=rainAt(h);R.dim=cloudAt(h);R.wet=waterAt(h);
 if(R.sky<0){if(R.t>2.4){R.sky=2;toast('下雨天出發，車隊已經裝好雨胎')}return}
 if(!R.sky&&R.dim>.2){R.sky=1;if(R.rain<.1)toast('天空變暗，快下雨了')}
 if(R.sky!==2&&R.rain>.1){R.sky=2;beep(520,.3);toast(R.rt?'下雨了！雨胎剛好派上用場':'下雨了！路很滑，'+key+'換雨胎')}
 else if(R.sky===2&&R.rain<.06){R.sky=3;toast('雨停了，路還濕濕的')}
 else if(R.sky===3&&R.wet<.22){R.sky=0;toast(R.rt?(can()?'路乾了，'+key+'換回乾胎':'路乾了'):'路乾了，可以全力衝')}}

/* how a rival minds the player: ahead it waits a little, behind it hurries */
const band=z=>z>46?.93:z>18?.97:z<-80?1.09:z<-26?1.05:1;
/* in the long race nobody shall drive alone for hours: every rival swings round the player, now ahead and now behind. The end is raced like any other race */
const pack=(o,z)=>{const l=R.d/LEN,k=soft(.25,1.1,l)*(1-soft(LAPS-1.4,LAPS-.9,l));return lerp(band(z),clamp(1-(z-o.far*Math.sin(passed()*o.beat+o.row*2.3)-(race.level-.94)*900)*.0011,.84,1.13/race.level),k)};

/* ---------- simulation ---------- */
const hold=d=>MAX*Math.min(1.3,.84*hug(R)/(.17*Math.max(.1,Math.abs(bend(d))))); // fastest pace for the bend at d without sliding
function pilot(){ // drives after the finish
 const c=bend(R.d+9);let want=clamp(c*.07,-.5,.5),lim=99;for(let z=0;z<R.v*R.v/46+10;z+=6)lim=Math.min(lim,Math.sqrt(hold(R.d+z)**2+44*hug(R)*z));
 for(const o of R.cars){const z=near(o);if(z>0&&z<27&&o.v<R.v&&Math.abs(o.x-want)<.5)want=o.x>0?o.x-.62:o.x+.62}
 return{s:clamp(bend(R.d+2)*.17*(R.v/MAX)+(want-R.x)*3,-1,1),u:1,d:R.v>lim+1?1:0,n:0};
}
const LANES=[-.74,-.37,0,.37,.74]; // where rivals may drive
/* two cars touch: nose to tail passes speed on, side by side pushes both apart */
function contact(o){
 const z=near(o),deep=(o.len+LONG)/2-Math.abs(z),wide=WIDE-Math.abs(o.x-R.x)*HW;if(deep<=0||wide<=0)return;
 const s=R.x>=o.x?1:-1,hit=z>0?R.v-o.v:o.v-R.v,p=wide/HW;
 if(hit>0&&wide>.3&&deep<1.6){ // somebody ran into the car in front
  if(z>0){R.v=lerp(R.v,o.v*.9,.35+.65*R.p.hit);if(!o.net)o.v=Math.min(MAX*1.1,o.v+hit*.25);R.d-=deep;R.x+=s*.05}else{if(!o.net){o.v=R.v*.92;o.d-=deep}R.v+=hit*.2}
  if(hit>MAX*.08){thud();View.spark(R,0,Math.min(1,.25+hit/MAX))}
 }else{
  R.x+=s*p*.55;if(!o.net)o.x-=s*p*.45;
  if(R.bump<=0){R.bump=.35;R.v*=1-.024*R.p.hit;thud(.5);View.spark(R,-s,.35)}
 }
}
/* the player's car in the pits */
function drive(){
 const dt=drive.dt,was=R.pit,w=R.wait;R.st*=.8;R.dr=0;R.launch=0;R.bump=Math.max(0,R.bump-dt);stop(R,R.box,dt,[...R.cars,R]);
 if(R.pit===2){const t=R.halt-R.wait;for(const k of[.35,1.2])if(R.halt-w<k&&t>=k)gun();if(R.wait<.3&&w>=.3)beep(880,.3);say(R.wait>.3?(R.wx.length?'換'+TYRE[suits()]+' ':'換輪胎 ')+Math.max(0,R.wait).toFixed(1)+' 秒':'出發！')}
 else if(R.pit===3&&was===2){R.warn=0;R.lit=1}else if(R.pit===3&&R.lit&&since(R.d)>World.boxAt(R.box)+22){R.lit=0;say('離開進站區前，限速 100')}
 else if(!R.pit&&was){last.say='';toast(R.wx.length?'換好'+TYRE[R.rt]+(R.rt?'，抓得住濕濕的路':'了'):'換好新輪胎')}}
function step(dt){
 drive.dt=dt;
 if(G.mode==='film')return arrive(dt)?show():0;if(G.mode==='form')return form(dt);
 if(G.mode==='menu'||G.mode==='load')return;
 if(G.mode==='count'){const b=Math.ceil(R.cnt);if(race.type==='duel')R.cnt=Duel.count();else R.cnt-=dt;const a=Math.ceil(R.cnt);if(a<4&&b>=4)say('');if(a!==b&&a>=0&&a<=3)beep(a?440:880,a?.16:.5);
  if(R.cnt<=0){G.mode='race';R.cnt=1;R.launch=keys.u||touch?.9:0;say('')}}
 else if(R.cnt>0)R.cnt-=dt;
 if(G.mode!=='race'&&G.mode!=='done'){R.v=0;return}
 const auto=G.mode!=='race'||G.auto,I=auto?pilot():{s:keys.r-keys.l,u:keys.u||(touch&&!keys.d),d:keys.d,h:keys.h,n:keys.n},p=R.p;
 if(G.auto&&G.mode==='race'){let c=0;for(let z=0;z<190;z+=10)c=Math.max(c,Math.abs(bend(R.d+z)));I.n=R.nb&&R.t>3&&c<1.6?1:0}
 const all=[...R.cars,R],home=since(R.d);if(!R.fin)weather();
 if(G.auto&&!R.want&&(race.type==='long'?R.ty<.42||R.rt!==suits():R.wx.length?R.rt!==suits()||R.ty<.5&&nextIn()===LAPS-1:nextIn()===LAPS-1)&&can())R.want=1;
 if(G.mode==='race'&&free()&&(R.want&&can()&&home>IN&&home<LATE||home>-172&&home<-130&&R.x<-1.13&&R.v<90&&nextIn()<=LAPS)){R.pit=1;R.want=0;R.on=0;say('進站，限速 100')}
 if(R.pit)drive();else{
 const pct=R.v/MAX,c=bend(R.d),off=Math.abs(R.x)>1.04,fresh=grip(R),bite=hug(R);R.launch=Math.max(0,R.launch-dt);R.bump=Math.max(0,R.bump-dt);
 R.st+=(I.s-R.st)*Math.min(1,dt*(R.wet&&!R.rt?9-5*R.wet:9));
 const drift=I.h&&I.s&&pct>.42&&!off&&(R.dr===0||Math.sign(R.dr)===Math.sign(I.s));
 R.dr+=((drift?Math.sign(I.s):0)-R.dr)*Math.min(1,dt*(drift?7:5));if(!drift&&Math.abs(R.dr)<.04)R.dr=0;
 // one bottle fills two bars. The second one comes when the first is empty, and wants a new press of the key
 if(!I.n)R.lock=0;else if(!R.nb&&!R.lock&&G.mode==='race'){R.lock=1;toast(R.used?'氮氣用完了':'這場沒帶氮氣')}
 R.on=I.n&&I.u&&R.nb&&!R.lock?1:0;
 if(R.on){if(!R.used){R.used=1;if(!race.gift){S.nitro=Math.max(0,S.nitro-1);keep()}long.put()}R.nos-=dt/p.burn;if(R.nos<=0){R.nb--;R.on=0;R.lock=1;R.nos=R.nb?1:0;toast(R.nb?'第一條用完，第二條滿了':'氮氣用完了');if(R.nb)beep(990,.2)}}
 if(Math.abs(R.dr)>.5&&G.mode==='race')R.slide+=R.v*dt;else if(R.slide){if(R.slide>=25){R.slid+=R.slide;toast('甩尾 '+Math.round(R.slide)+' 公尺')}R.slide=0}
 let top=MAX*Math.min(p.cap||9,p.v*(R.on?1+p.boost:1)*fresh*pace(R));if(off)top=MAX*.42;if(drift)top=Math.min(top,MAX*.95*p.v);wear(R,dt,(1+Math.abs(R.dr)*.9+(off?1:0))*p.wear);
 if(R.v>top)R.v=Math.max(top,R.v-MAX*(off?.75:.28)*dt);
 else if(I.d&&!drift)R.v-=MAX*.5*(.25+.75*bite)*dt;
 else if(I.u)R.v=Math.min(top,R.v+MAX*(R.on?.5:.36)*p.a*(.4+.6*bite)*(1-.72*Math.min(1,pct))*dt);
 else R.v-=MAX*.18*dt;
 R.v=Math.max(0,R.v);
 R.x+=dt*2.1*Math.min(1,pct*1.4)*(R.st*(1+.5*Math.abs(R.dr))*(.35+.65*fresh)*p.g*bite-c*.17*pct);
 if(R.wet&&!R.rt&&R.v>18)R.x+=dt*.13*R.wet*pct*Math.sin(R.d*.019+2.6*Math.sin(R.d*.0071)); // on a film of water the car swims
 const wall=room(R.d,R.x);if(Math.abs(R.x)>wall){R.x=Math.sign(R.x)*wall;if(R.v>MAX*.3){R.v-=MAX*.55*p.hit*dt;View.spark(R,Math.sign(R.x),.45)}}
 R.d+=R.v*dt;
 if(R.pits&&!R.warn&&R.ty<.45&&can()&&!R.want&&R.sky!==2){R.warn=1;toast(touch?'輪胎磨損了，點「進站」換新的':'輪胎磨損了，按 P 進站換新的')}}
 if(!R.fin&&G.mode==='race'){
  const add=race.type==='duel'?Math.max(0,Duel.time()-R.t):dt;R.t+=add;R.lapT+=add; // against a friend the real clock counts
  const L=clamp(Math.floor(R.d/LEN)+1,1,LAPS+1);
  if(L>R.lap){const late=since(R.d)/Math.max(9,R.v),lt=R.lapT-late;R.laps.push(lt);R.lapT=late;R.lap=L;
   if(L>LAPS){R.fin=R.t-late;finish()}else if(!R.pit){toast(L===LAPS?'最後一圈！':'第 '+(L-1)+' 圈 '+fmt(lt));beep(660,.25)}long.put()}
  if(race.type==='long'){const q=DAY.say[R.told];if(q&&DAY.from+passed()>=q[0]){R.told++;toast(q[1])}}
 }
 for(const o of R.cars){
  if(o.net){Duel.move(o,dt);contact(o);o.pd=near(o);continue}
  if(!o.pit&&G.mode==='race'&&(o.stop||o.turn||R.wx.length)){const L=Math.floor(o.d/LEN)+1,s=since(o.d); // tyres are worn, or wrong for the weather. Who is bold waits until the road shows it
   if(s>IN&&s<LATE&&L<LAPS&&(L===o.stop||R.wx.length&&o.rt!==suits()&&(!o.bold||(o.rt?R.wet<.3:R.wet>.5)))){o.pit=1;o.stop=o.turn&&L+o.turn<LAPS?L+o.turn:0}}
  if(o.pit){stop(o,o.box,dt,all);contact(o);o.pd=near(o);o.tx=o.x;o.lv=0;continue}
  let want=o.top*grip(o)*pace(o);wear(o,dt);
  if(o.foe){
   want*=1-Math.max(0,Math.max(Math.abs(bend(o.d)),Math.abs(bend(o.d+17)))-2.5)*.022*(1+1.6*(1-hug(o)));
   if(G.mode==='race')want*=race.type==='long'?pack(o,o.d-R.d):band(o.d-R.d);
   if(R.fin&&o.fin)want*=.8;
   // own line through the bend, unless somebody slower is in the way: then the clearest lane. The faster, the further ahead
   const line=clamp(bend(o.d+10)*.07,-.5,.5)+(o.row%3-1)*.34,cost=LANES.map(l=>Math.abs(l-line)*.8+Math.abs(l-o.x)*.5);let busy=0;
   for(const q of all)if(q!==o){let z=(q.d-o.d)%LEN;if(z<-LEN/2)z+=LEN;if(z>LEN/2)z-=LEN;const w=Math.abs(q.x-o.x),far=14+1.6*Math.max(0,o.v-q.v);
    if(z>-LONG-.8&&z<far&&(z<LONG||q.v<o.v+1.5)){busy=1;LANES.forEach((l,i)=>{if(Math.abs(q.x-l)<.42)cost[i]+=.6+2.4*(1-Math.max(0,z)/far)});if(z>0&&z<6&&w<.31)o.v=Math.min(o.v,q===R?R.v*.97:q.v)}
    if(q!==R&&Math.abs(z)<LONG+.3&&w<.34)o.x+=(o.x>=q.x?1:-1)*(.34-w)*Math.min(1,dt*4)}
   o.tx=clamp(busy?LANES[cost.indexOf(Math.min(...cost))]:line,-.85,.85);o.lv+=(clamp((o.tx-o.x)*2.2,-1,1)*Math.min(1,o.v/MAX*2)-o.lv)*Math.min(1,dt*6);o.x=clamp(o.x+o.lv*dt,-.95,.95);
  }
  o.braking=want<o.v-1.5?1:0;
  o.v+=clamp(want-o.v,-MAX*.5*dt,MAX*.25*dt);
  o.d+=o.v*dt;
  if(o.foe&&!o.fin&&o.d>=LAPS*LEN)o.fin=R.t-(o.d-LAPS*LEN)/Math.max(9,o.v);
  contact(o);
  const z=near(o);if(G.mode==='race'&&o.pd>0&&z<=0&&z>-10&&Math.abs(o.x-R.x)<.56&&R.v-o.v>MAX*.14)toast('驚險超車')
  o.pd=z;
 }
}
const rank=()=>1+R.cars.filter(o=>R.fin?o.fin&&o.fin<R.fin:o.fin||o.d>R.d).length;

/* ---------- sound ---------- */
let ac,eng,eg,ef,nz,ng,rn,mus,nextN=0,beat=0,storm=6;
function audio(){
 if(ac){if(G.sound)ac.resume();return}
 try{ac=new(window.AudioContext||window.webkitAudioContext)();
 const out=ac.createDynamicsCompressor();out.connect(ac.destination);ac.out=out;
 eng=[1,.5].map((m,i)=>{const o=ac.createOscillator();o.type=i?'square':'sawtooth';o.m=m;o.start();return o});ef=ac.createBiquadFilter();ef.type='lowpass';eg=ac.createGain();eg.gain.value=0;eng.forEach(o=>o.connect(ef));ef.connect(eg).connect(out);
 const b=ac.createBuffer(1,ac.sampleRate,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;ac.nb=b;
 nz=ac.createBufferSource();nz.buffer=b;nz.loop=true;nz.f=ac.createBiquadFilter();nz.f.type='bandpass';ng=ac.createGain();ng.gain.value=0;nz.connect(nz.f).connect(ng).connect(out);nz.start();
 {const s=ac.createBufferSource(),f=ac.createBiquadFilter();s.buffer=b;s.loop=true;s.playbackRate.value=.83;f.type='lowpass';f.frequency.value=2600;rn=ac.createGain();rn.gain.value=0;s.connect(f).connect(rn).connect(out);s.start()}
 mus=ac.createGain();mus.gain.value=.16;mus.connect(out);if(!G.sound)ac.suspend()}catch{ac=null}
}
const note=(f,t,d,type,v,dst)=>{const o=ac.createOscillator(),a=ac.createGain();o.type=type;o.frequency.value=f;a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(a).connect(dst);o.start(t);o.stop(t+d)};
const beep=(f,d,v=.14)=>{if(ac&&G.sound&&G.mode!=='menu')note(f,ac.currentTime,d,'square',v,ac.out)};
const hiss=(t,d,v,fr)=>{const s=ac.createBufferSource(),a=ac.createGain(),q=ac.createBiquadFilter();q.type='highpass';q.frequency.value=fr;s.buffer=ac.nb;a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(q).connect(a).connect(ac.out);s.start(t,Math.random()*.5,d)};
const gun=()=>{if(ac&&G.sound)for(let i=0;i<9;i++){const t=ac.currentTime+i*.035;note(150+i*9,t,.05,'sawtooth',.16,ac.out);hiss(t,.03,.07,3200)}}; // wheel nuts
const thud=(v=1)=>{if(ac&&G.sound&&G.mode==='race'){hiss(ac.currentTime,.25,.35*v,300);note(80,ac.currentTime,.25,'triangle',.5*v,ac.out)}};
const thunder=(wait,v)=>{if(!ac||!G.sound)return;const t=ac.currentTime+wait,s=ac.createBufferSource(),a=ac.createGain(),q=ac.createBiquadFilter();q.type='lowpass';q.frequency.setValueAtTime(420,t);q.frequency.exponentialRampToValueAtTime(70,t+2.6);s.buffer=ac.nb;s.loop=true;s.playbackRate.value=.5;a.gain.setValueAtTime(.001,t);for(const[x,y]of[[.08,1],[.5,.45],[.8,.8],[1.5,.3],[1.9,.45],[3.2,.001]])a.gain.exponentialRampToValueAtTime(Math.max(.001,y*v),t+x);s.connect(q).connect(a).connect(ac.out);s.start(t);s.stop(t+3.3)};
const clank=()=>{if(ac&&G.sound){hiss(ac.currentTime,.3,.16,900);note(62,ac.currentTime,.3,'triangle',.34,ac.out)}}; // a tail door lands
function hum(){
 if(!ac||!G.sound)return;const t=ac.currentTime,live=['race','count','done','form','film'].includes(G.mode),p=R.v/MAX/Math.max(1,Math.min(R.p?.cap||1,R.p?.v||1)/1.2),gear=Math.min(4,Math.floor(p*5)),rpm=(p*5-gear);
 const fr=G.mode==='film'?40:G.mode==='count'?62+(keys.u?50:0):58+gear*9+Math.min(1.3,rpm)*72;
 eng.forEach(o=>o.frequency.setTargetAtTime(fr*o.m*1.5,t,.05));ef.frequency.setTargetAtTime(500+p*1500+(R.on?1200:0),t,.08);eg.gain.setTargetAtTime(live?.075:0,t,.1);
 const sk=Math.abs(R.dr)>.3;nz.f.frequency.setTargetAtTime(sk?2400:700,t,.05);nz.f.Q.value=sk?5:.6;ng.gain.setTargetAtTime(live?(sk?.2:R.on?.16:p*.03):0,t,.06);rn.gain.setTargetAtTime(live&&R.rain?.055*R.rain+.05*R.wet*Math.min(1,p):0,t,.3);
 if(G.mode!=='race'){nextN=t+.1;beat=0;return}
 while(nextN<t+.15){const b=beat%64,root=[110,87.31,130.81,98][b>>4],e=b%4;
  if(b%2===0)note(root/(b%8===6?1:2)*1,nextN,.2,'sawtooth',.5,mus);
  if(e===0)note(56,nextN,.14,'sine',1.6,mus);if(b%8===4)hiss(nextN,.12,.06,1500);if(e===2)hiss(nextN,.04,.035,7000);
  const ar=[1,1.5,2,3,2,1.5,2.5,2][b%8];if(beat>=64&&b%2===0||b%16===14)note(root*2*ar,nextN,.16,'square',.16,mus);
  beat++;nextN+=60/146/4*1}
}

/* ---------- interface ---------- */
let touch=matchMedia('(pointer: coarse)').matches,W=0,H=0,dpr=1;
let asked=false,ready=false; // the question "leave the race?" is open while a duel goes on; the result card is filled
const mark=()=>document.body.classList.toggle('touch',touch);mark();
function size(){W=innerWidth;H=innerHeight;if(scrollX||scrollY)scrollTo(0,0);dpr=Math.min(devicePixelRatio||1,2,Math.sqrt((touch?2.2e6:3.4e6)/Math.max(1,W*H)));View.size(W,H,dpr);if(R)plan()}
let toastT=0;const toast=s=>{if(G.mode!=='race')return;$('toast').textContent=s;$('toast').style.opacity=1;toastT=1.5};
function show(){
 const m=G.mode,drive=m==='race'||m==='count'||m==='form',play=drive||m==='pause',home=m==='menu';
 $('film').hidden=m!=='film';$('hud').hidden=!play;$('pau').hidden=!drive;$('pit').hidden=!play||!R.pits;$('clk').hidden=!play;$('paused').hidden=m!=='pause'&&!(asked&&drive);$('done').hidden=m!=='done'||!ready;$('load').hidden=m!=='load';$('pads').classList.toggle('on',drive);
 if(!home)for(const i of['home','mode','panel','tag','gift'])$(i).hidden=true;document.body.classList.toggle('room',home)}
/* the lettering on boards, trucks and shops is painted into pictures, so its typeface has to be there first */
let type;const fonts=()=>type??=Promise.race([Promise.all([['900 90px "Noto Sans TC"',World.WORDS+Cars.LIST.map(c=>c.name).join('')+FOES.join('')+'極速車隊你'],['italic 800 90px "Barlow Condensed"','0123456789GTRK+.']].map(a=>document.fonts.load(...a))).catch(()=>{}),new Promise(r=>setTimeout(r,2500))]);
const bar=v=>{$('load').querySelector('i').style.transform='scaleX('+v.toFixed(3)+')'};
const paint=()=>new Promise(r=>{requestAnimationFrame(()=>setTimeout(r))});
/* full = with the film of the trucks. A second run on the same road goes straight to the container */
async function start(full){
 if(!Cars.ready()||G.mode==='load')return;
 if(race.type==='rank')Lobby.raced();if(race.type==='long')long.drop();build(race.road,race.laps);grid(forecast());for(const k in keys)keys[k]=0;audio();document.activeElement?.blur();save();last.say=null;asked=ready=false;
 G.mode='load';bar(.04);show();Pals.hello();await paint();await fonts();await View.enter(R,{track:race.road,look:R.look,rig:S.rig,small:touch},bar);plan();
 G.mode='film';if(race.type==='duel'&&Duel.dead)return Duel.gone();
 if(full!==true)skip();show();if(G.mode==='film')$('skip').focus({preventScroll:true})}
const PHASE=['貨櫃車進場，一台載一台車','放下尾門','對手出車','輪到你了'];
function skip(){if(G.mode!=='film')return;quiet=true;while(!arrive(1/30));quiet=false;for(const k in keys)keys[k]=0;document.activeElement?.blur();show()}
/* the 24 hours take long. Every few seconds the race is put away, so it can go on from there, also after the page was closed */
const long={due:0,key:()=>spot('speed-24h'),
 put(){if(race.type!=='long'||R.fin||!(G.mode==='race'||G.mode==='pause'&&G.was==='race'))return;this.due=5;try{localStorage.setItem(this.key(),JSON.stringify({v:SAVE,race,R}))}catch{}},
 get(){const q=stored(this.key()),s=q?.R,num=(o,...k)=>k.every(x=>Number.isFinite(o?.[x])); // only a race that is whole goes on
  return q?.v===SAVE&&q.race?.type==='long'&&q.race.road===DAY.road&&q.race.laps===DAY.laps&&num(q.race,'level','k')&&s?.p&&num(s,'d','x','v','t','ty','lap','life','hour')&&Array.isArray(s.laps)&&Array.isArray(s.wx)&&s.wx.every(w=>Array.isArray(w)&&w.length===3&&w.every(Number.isFinite))&&s.cars?.length===FOES.length&&s.cars.every(o=>num(o,'d','x','v','ty'))?q:null},
 drop(){try{localStorage.removeItem(this.key())}catch{}}};
/* an interrupted race is set up again. It waits until the player goes on */
async function resume(q){
 race=q.race;build(race.road,race.laps);grid();R=q.R;R.wx??=[];plot();for(const k in keys)keys[k]=0;last.say=null;asked=ready=false;G.mode='load';bar(.04);show();Pals.hello();
 await paint();await fonts();await View.enter(R,{track:race.road,look:R.look,rig:S.rig,small:touch},bar);plan();G.was='race';G.mode='race';pause(true)}
/* back in the lobby */
const plain=()=>({type:'free',road:G.track,level:DIFF[G.diff][1],k:DIFF[G.diff][2],laps:0,nitro:false});
function menu(to='home',arg){last.say=null;asked=ready=false;Duel.close();race=plain();build(G.track);grid();G.mode='menu';show();Lobby.go(to,arg);Pals.hello();if(cloud.far){cloud.take();cloud.push()}}
function pause(on){
 const m=G.mode,t=race.type,live=m==='race'||m==='count'||m==='form';
 if(on&&live){put('zT',t==='duel'?'要離開嗎':'暫停');put('zP',t==='duel'?'1 對 1 不能暫停，比賽還在跑。現在離開就算輸。':t==='rank'?(S.rank.n<3?'排位賽不能重新開始。現在離開算最後一名，青銅不扣星。':'排位賽不能重新開始。現在離開算最後一名，扣一顆星。'):t==='long'?'進度存好了。關掉網頁也沒關係，下次按「接著跑」從這裡繼續。':'比賽停在這裡。');$('re1').hidden=t!=='free';put('qu1',t==='free'||t==='long'?'回大廳':'離開比賽')}
 if(t==='duel'){asked=!!on&&live;show();return}
 if(on&&live){G.was=m;G.mode='pause';long.put();ac?.suspend();show();$('res').focus()}
 else if(!on&&m==='pause'){G.mode=G.was||'race';if(G.sound)ac?.resume();for(const k in keys)keys[k]=0;document.activeElement?.blur();show()}}
function quit(){ // leaving a race that counts has its price
 if(G.sound)ac?.resume();const t=race.type,live=G.mode!=='done';
 if(live&&t==='rank'){Store.book(S,{mode:'rank',road:TRACKS[race.road].id,place:8,t:R.t,km:Math.max(0,R.d)/1000,drift:R.slid});const d=Store.ranked(S,8);keep();menu('rank');Lobby.note(d?'中途離開，扣一顆星':'中途離開，算最後一名');return}
 if(live&&t==='duel')Duel.leave();if(t==='long')return menu(live?'long':'home');menu()}
function again(){const t=race.type,c=race.foe?.c;if(t==='rank')menu('rank');else if(t==='duel')menu('friends',{duel:c});else if(t==='long')menu('long');else{race.nitro=S.take&&S.nitro>0;start()}}

/* ---------- after the finish: prize, stars, record ---------- */
const {h}=Lobby;
/* q = {title, text, list of {name, col, t, me, note}, pay, stars: change, next: text of the first button} */
function result(q){
 $('dT').textContent=q.title;$('dP').textContent=q.text;
 const p=q.pay;$('dW').hidden=!p;if(p)$('dW').replaceChildren(h('span',{cls:'coin'},Art.icon('coin'),'+'+p.all.toLocaleString('en-US')),...[['名次',p.place],['甩尾',p.drift],['新紀錄',p.rec]].filter(a=>a[1]).map(([a,v])=>h('small',{},a+' '+v)));
 const s=$('dS');s.hidden=q.stars==null;if(q.stars!=null){const t=Store.tier(S.rank.n),b=Store.tier(S.rank.n-q.stars);s.replaceChildren(Art.badge(t),h('div',{},h('b',{},q.stars>0?(t.i>b.i?'升上'+t.name+'！':'+'+q.stars+' 星'):q.stars<0?(t.i<b.i?'掉到'+t.name:q.stars+' 星'):'星數不變'),h('small',{},t.name+(t.of?'，'+t.star+' / 3 星':'，'+t.star+' 星'))))}
 $('dL').replaceChildren(...q.list.map((o,i)=>o.el=h('li',{cls:o.me?'me':''},h('b',{},String(i+1)),h('i',{css:'background:'+o.col}),h('span',{},o.name),h('b',{},o.t?fmt(o.t):o.note||''))));
 put('re2',q.next);ready=true;G.mode='done';show();Pals.hello();setTimeout(()=>{if(G.mode==='done'&&$('call').hidden)$('re2').focus({preventScroll:true})},600)}
function finish(){
 if(R.slide>=25)R.slid+=R.slide;R.slide=0;if(race.type==='duel')return Duel.finish();
 const road=TRACKS[race.road].id,ranked=race.type==='rank',whole=race.type==='long',place=rank(),fast=Math.min(...R.laps),key=road+(ranked?'r':whole?'24h'+race.diff:G.diff),old=best[key],rec=!old||R.fin<old.t,km=LAPS*LEN/1000;
 best[key]={t:old?Math.min(old.t,R.fin):R.fin,l:old?Math.min(old.l,fast):fast};
 const pay=Store.wage({place,km,k:race.k,drift:R.slid,rec:rec&&!!old,whole});if(whole)long.drop();S.coins+=pay.all;Store.book(S,{mode:race.type,road,place,t:R.fin,km,drift:R.slid,coins:pay.all});const stars=ranked?Store.ranked(S,place):null;keep();
 beep(place<=3?1046:520,.7);result({title:place===1?'冠軍！':'第'+'一二三四五六七八'[place-1]+'名',text:(whole?'24 小時跑完了！':'')+'最快單圈 '+fmt(fast)+(!old?'，第一次在這裡留下紀錄':rec?'，刷新自己的最佳時間':'，自己最佳 '+fmt(old.t)),stars,pay,next:ranked?'再排一場':'再跑一次',
  list:[{name:S.name,col:Cars.hue(R.look),t:R.fin,me:1},...R.cars.map(o=>({name:o.name,col:o.col,t:o.fin||R.fin+Math.max(.05,(LAPS*LEN-o.d)/(o.top*.95))}))].sort((a,b)=>a.t-b.t)})}

/* ---------- against a friend: both compute their own car and tell the other side where it is ---------- */
const Duel=(()=>{
const WILD=MAX*2.2; // no car is faster, whatever the other side says
let q=null,line=null,timer=0,n=0,far=null,at=0,phase=0,off=0,trip=1e9,pings=0,go=0,dead=0,row=null,born=0,skipped=0,sim=0,acc=0;
/* phase: 0 loading, 1 arriving, 2 on the grid, 3 racing, 4 finished, 5 left. off = clock of the other side minus mine, sim = the moment the cars on the screen belong to, acc = how fast the other car gains speed */
const now=()=>performance.now(),r=(v,k)=>{const f=10**k;return Math.round(v*f)/f},num=(v,a,b)=>Number.isFinite(v)?clamp(v,a,b):0;
const close=()=>{clearInterval(timer);line?.close();line=null;q=null;far=null;row=null;dead=0};
async function open(w){
 close();q=w;n=0;at=0;phase=0;off=0;acc=0;trip=1e9;pings=0;go=0;born=now();skipped=0;
 race={type:'duel',id:w.id,road:w.road,laps:w.laps,even:w.even,host:w.host,foe:w.foe,level:1,k:1,nitro:w.even||S.take&&S.nitro>0,gift:w.even};
 const mine=w;try{const l=await Net.line(w.id,w.foe.c);if(q!==mine){l.close();return}line=l;l.hear(hear);timer=setInterval(beat,60)}catch{dead=2}
 start(true)}
/* every message is the whole state, so one that gets lost does no harm. k = my clock; e, w = the last clock heard from the other side and how long ago that was. From these both learn how far their clocks are apart */
function tell(){
 const m={n:++n,p:phase,k:Math.round(now())};if(far){m.e=far.k;m.w=Math.round(now()-at)}if(q.host&&go)m.g=Math.round(go);
 if(phase>1&&R.cars[0]?.net){Object.assign(m,{s:Math.round(sim),d:r(R.d,2),x:r(R.x,3),v:document.hidden?0:r(R.v,2),dr:r(R.dr,2),on:R.on,b:R.pit?R.braking:keys.d,pit:R.pit,py:r(R.py,3),wa:r(R.wait,2),go:r(R.go,1)});if(R.fin)m.f=r(R.fin,3)}
 line.send(m)}
function hear(m){
 if(!q||!m||typeof m!=='object'||!Number.isInteger(m.n)||!Number.isFinite(m.k)||far&&m.n<=far.n)return;
 const t=now();if(Number.isFinite(m.e)&&Number.isFinite(m.w)){const a=t-m.e-m.w;if(a>=0&&a<5000){pings++;trip+=.4;if(a<=trip){trip=a;off=m.k+a/2-t}}}
 const was=far,gap=was?(m.s-was.s)/1000:0;far=m;at=t;if(gap>.02)acc=gap<2?clamp((num(m.v,0,WILD)-num(was.v,0,WILD))/gap,-40,25):0;
 if(!q.host&&Number.isFinite(m.g)&&G.mode!=='race'&&G.mode!=='done')go=m.g-off;
 if(m.f>0&&!was?.f){if(G.mode==='race')toast(q.foe.n+' 到終點了');row?.(num(m.f,1,9e4))}
 if(m.p===5)gone(1)}
function beat(){
 const t=now(),quiet=t-(at||born);if(phase===2&&G.mode==='race')phase=3;if(phase>1||++skipped%5===0)tell();
 if(q.host&&phase===2&&far?.p===2&&pings>4&&!go)go=t+4700;
 if(G.mode==='count')say(go?(touch?'':'轉彎時按住空白鍵甩尾'+(R.nb?'，Shift 放氮氣':'')):'等 '+q.foe.n+' 就位');
 if(quiet>(phase<3?40000:12000))gone(2);else if(phase===3&&quiet>2500&&!far?.f)say('和 '+q.foe.n+' 的連線不穩');else if(phase===3&&last.say?.endsWith('連線不穩'))say('')}
/* the friend's car: shown where it must be by now, going by its last report */
function move(o,dt){
 sim+=dt*1000;if(!far||far.d===undefined||!line){o.v=Math.max(0,o.v-18*dt);o.d+=o.v*dt;return}
 const age=clamp((sim-(num(far.s,0,1e12)-off))/1000,0,1.2),v0=num(far.v,0,WILD),on=acc<0?Math.min(age,v0/-acc):age,v=Math.min(WILD,v0+acc*on),d=num(far.d,-60,(LAPS+3)*LEN)+(v0+v)/2*on,k=Math.min(1,dt*9);
 o.v=v;o.d+=v*dt;const e=d-o.d;o.d+=Math.abs(e)>15?e:e*Math.min(1,dt*6);o.x+=(num(far.x,-4,4)-o.x)*k;o.tx=o.x;o.dr+=(num(far.dr,-1,1)-o.dr)*k;o.on=far.on?1:0;o.braking=far.b?1:0;
 o.pit=[0,1,2,3].includes(far.pit)?far.pit:0;o.py+=(num(far.py,-2,2)-o.py)*k;o.wait=Math.max(0,num(far.wa,0,9)-age);o.go=num(far.go,-500,500);if(far.f>0&&!o.fin)o.fin=num(far.f,1,9e4)}
/* money and books. win = true or false */
function settle(win){const km=(R.fin?LAPS*LEN:Math.max(0,R.d))/1000,pay=Store.wage({base:win?600:300,km,drift:R.slid});S.coins+=pay.all;Store.book(S,{mode:'duel',road:TRACKS[race.road].id,place:win?1:2,t:R.fin||R.t,km,drift:R.slid,win,coins:pay.all,who:q.foe.n});Pals.score(q.foe.c,win);keep();return pay}
const both=(me,foe)=>[{name:S.name,col:Cars.hue(R.look),me:1,...me},{name:q.foe.n,col:Cars.hue(q.foe.look),...foe}];
function finish(){ // the other side may have been faster by less than a message takes
 phase=4;tell();ready=false;G.mode='done';show();const w=q;setTimeout(()=>{if(q!==w||G.mode!=='done'||ready)return;
  const f=far?.f>0?num(far.f,1,9e4):0,win=!f||R.fin<=f,pay=settle(win),l=both({t:R.fin},f?{t:f}:{note:'還在跑'});if(!win)l.reverse();beep(win?1046:520,.7);
  result({title:win?'你贏了！':'對手贏了',text:f?(win?'贏 ':'輸 ')+q.foe.n+' '+Math.abs(f-R.fin).toFixed(2)+' 秒。最快單圈 '+fmt(Math.min(...R.laps)):'最快單圈 '+fmt(Math.min(...R.laps)),pay,list:l,next:'再比一場'});
  if(!f)row=t=>{l[1].el.lastChild.textContent=fmt(t)}},1300)}
/* why: 1 = the friend left, 2 = the line is dead */
function gone(why=dead){
 if(!q||phase===4||far?.f)return;if(G.mode==='load'){dead=why;return}if(G.mode==='done'||G.mode==='menu')return;
 const won=why===1&&phase===3,pay=won?settle(true):null,l=both({note:''},{note:why===1?'離開了':'離線了'});if(!won&&why===2)Net.send(q.foe.c,{k:'off',id:q.id});
 R.slide=0;result({title:won?'你贏了！':why===1?'對方離開了':'連線中斷',text:won?q.foe.n+' 棄權了。':why===1?q.foe.n+' 沒有留下來比，這場不算。':'和 '+q.foe.n+' 的連線斷了，這場不算。',pay,list:l,next:'再比一場'});clearInterval(timer)}
function leave(){ // giving up counts as a defeat once the race is on
 if(!q)return;const w=q;if(phase===3)settle(false);phase=5;if(line)tell();Net.send(w.foe.c,{k:'off',id:w.id},5000)}
return{open,close,move,finish,frame:dt=>{sim=now()-dt*1000},gone,leave,ready(){phase=2},count:()=>go?(go-now())/1000:99,time:()=>go?Math.max(0,(now()-go)/1000):0,lost:id=>{if(q?.id===id)gone(1)},get dead(){return dead},get far(){return far},get phase(){return phase},get trip(){return trip},get q(){return q}};
})();

/* ---------- display ---------- */
const clockT=h=>{const m=Math.floor(h*60+.001)%1440;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
const last={};const put=(i,v)=>{if(last[i]!==v)$(i).textContent=last[i]=v};
const tyrI=$('tyr').querySelector('i'),nosI=[...$('nos').querySelectorAll('i')];
/* little map: the outline is drawn once per circuit, the cars on top of it every frame */
const mapC=$('map'),mapG=mapC.getContext('2d');let sheet,mapK;
function plan(){
 const b=mapC.getBoundingClientRect(),w=Math.round((b.width||mapC.clientWidth||200)*2),h=w;if(!w)return;mapC.width=w;mapC.height=h;
 let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let i=0;i<P.n;i++){x0=Math.min(x0,P.X[i]);x1=Math.max(x1,P.X[i]);z0=Math.min(z0,P.Z[i]);z1=Math.max(z1,P.Z[i])}
 const m=w*.06,k=Math.min((w-m*2)/(x1-x0),(h-m*2)/(z1-z0));mapK={k,x:w/2-(x0+x1)/2*k,z:h/2-(z0+z1)/2*k,r:w/380};
 sheet=document.createElement('canvas');sheet.width=w;sheet.height=h;const g=sheet.getContext('2d'),r=mapK.r;g.lineJoin='round';g.beginPath();for(let i=0;i<=P.n;i+=2){const j=i%P.n;g.lineTo(P.X[j]*k+mapK.x,P.Z[j]*k+mapK.z)}g.closePath();
 g.strokeStyle='rgba(12,20,26,.72)';g.lineWidth=17*r;g.stroke();g.strokeStyle='#fff';g.lineWidth=8*r;g.stroke();
 const a=World.at(0,-26/k*r,0,P),c=World.at(0,26/k*r,0,P);g.beginPath();g.moveTo(a[0]*k+mapK.x,a[2]*k+mapK.z);g.lineTo(c[0]*k+mapK.x,c[2]*k+mapK.z);g.strokeStyle='#14242b';g.lineWidth=9*r;g.stroke();g.strokeStyle='#ffd21f';g.lineWidth=5*r;g.stroke()}
function map(){
 if(!sheet)plan();if(!sheet)return;mapG.clearRect(0,0,mapC.width,mapC.height);mapG.drawImage(sheet,0,0);const r=mapK.r;
 const dot=(o,c,s)=>{const a=World.at(o.d,0,0,P);mapG.beginPath();mapG.arc(a[0]*mapK.k+mapK.x,a[2]*mapK.k+mapK.z,s*r,0,7);mapG.fillStyle=c;mapG.fill();mapG.lineWidth=3.5*r;mapG.strokeStyle='#14242b';mapG.stroke()};
 for(let i=R.cars.length-1;i>=0;i--)dot(R.cars[i],R.cars[i].col,R.cars[i].net?14:10);dot(R,'#ffd21f',15)}
/* name of the bend that comes next */
function corner(){const d=R.d<0?0:R.d%LEN,c=T.corners.find(c=>c[0]>d-25&&c[0]<d+330);return c&&G.mode==='race'&&!R.pit?'　'+c[1]:''}
/* live ranking on the big screens beside the main straight */
let told=0;function board(dt){if((told-=dt)>0||Math.abs(near({d:0}))>1500)return;told=.5;const l=[...R.cars.map(o=>({name:o.name,col:o.col,d:o.d,pit:o.pit})),{name:race.type==='duel'?S.name:'你',col:Cars.hue(R.look),d:R.d,pit:R.pit,me:1}].sort((a,b)=>b.d-a.d);
 World.cur?.tell(LAPS>1?'第 '+clamp(Math.floor(l[0].d/LEN)+1,1,LAPS)+' 圈':'即時名次',l.map((o,i)=>({...o,gap:i?'+'+((l[0].d-o.d)/54).toFixed(1):'領先'})))}
function hud(dt){
 if($('hud').hidden)return;
 put('pN',rank());put('pA','/'+(R.cars.length+1));put('lN',LAPS>1?'第 '+Math.min(LAPS,R.lap)+' / '+LAPS+' 圈':'還有 '+(Math.max(0,LEN-Math.max(0,R.d))/1000).toFixed(1)+' 公里');put('tU',corner());put('tN',fmt(R.t));put('bN','本圈 '+fmt(R.lapT));put('sN',Math.round(R.v/MAX*300));map();
 const all=R.hour!==undefined,night=all?R.hour<6||R.hour>=21.7:!!T.night,n=(R.rain>.06?'rain':R.dim>.35?'cloud':night?'night':'')+(all?'':' bare'); // clock and weather, or the weather alone
 if(all)put('cT',clockT(R.hour));if(last.moon!==n)$('clk').className='plate '+(last.moon=n);put('cW',R.rain>.06?'下雨':R.wet>.22?'路濕':R.dim>.35?(R.sky===1?'快下雨':'多雲'):all?'':night?'晴朗':'晴天');
 // two bars of nitro. The second one waits, dimmed, until the first is empty
 nosI[0].style.transform='scaleX('+(R.nb===2?R.nos:0).toFixed(3)+')';nosI[1].style.transform='scaleX('+(R.nb===2?1:R.nb?R.nos:0).toFixed(3)+')';const none=!R.nb;$('nos').className='bar'+(R.on?' on':'')+(R.nb===2?' two':none?' none':'');$('kN').classList.toggle('none',none);
 tyrI.style.transform='scaleX('+R.ty.toFixed(3)+')';const ask=can(),bad=ask&&R.rt!==suits(),to=bad?'換'+TYRE[1-R.rt]:'進站';$('tyr').className='bar'+(R.ty<.25?' low':R.ty<.5?' mid':R.rt?' wet':'')+(bad?' bad':'');put('tW',TYRE[R.rt]);$('pit').className=R.want||R.pit?'set':ask&&(R.ty<.45||bad)?'ask':'';$('pit').disabled=!ask;put('pB',R.pit?'進站中':R.want?'取消進站':ask?(touch?to:'P '+to):'不用再進站');
 put('big',G.mode==='count'||G.mode==='pause'&&G.was==='count'?(R.cnt<=3?String(Math.ceil(R.cnt)):''):G.mode==='race'&&R.cnt>0&&R.t<1.2?'GO':'');
 if(toastT>0&&(toastT-=dt)<=0)$('toast').style.opacity=0;
}

/* inputs: space = drift, shift = nitro */
const MAP={ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',ArrowUp:'u',KeyW:'u',ArrowDown:'d',KeyS:'d',Space:'h',ShiftLeft:'n',ShiftRight:'n'};
addEventListener('keydown',e=>{
 if(e.code==='Escape'){if(e.repeat)return;if(G.mode==='menu')Lobby.back();else pause(G.mode!=='pause'&&!asked);return}
 if(e.code==='KeyP'&&G.mode!=='menu'){if(!e.repeat)book();return}
 const k=MAP[e.code];if(!k||!(G.mode==='race'||G.mode==='count'||G.mode==='form')||asked&&e.code==='Space')return;
 e.preventDefault();keys[k]=1;if(touch&&!matchMedia('(pointer: coarse)').matches){touch=false;mark()}});
addEventListener('keyup',e=>{const k=MAP[e.code];if(k)keys[k]=0});
addEventListener('touchstart',()=>{if(!touch){touch=true;mark()}},{passive:true});
for(const[i,k]of[['kL','l'],['kR','r'],['kB','d'],['kH','h'],['kN','n']]){const b=$(i),set=v=>{keys[k]=v;b.classList.toggle('hit',!!v)};
 b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);set(1)});for(const t of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(t,()=>set(0));b.addEventListener('contextmenu',e=>e.preventDefault())}
const away=()=>{for(const k in keys)keys[k]=0;if(race.type!=='duel')pause(true)};addEventListener('blur',away);document.addEventListener('visibilitychange',()=>{if(document.hidden){away();cloud.flush()}});addEventListener('pagehide',()=>long.put());
addEventListener('resize',size);
$('res').onclick=()=>pause(false);$('re1').onclick=()=>{race.nitro=S.take&&S.nitro>0;start()};$('re2').onclick=again;$('skip').onclick=skip;$('qu1').onclick=$('qu2').onclick=quit;$('pau').onclick=()=>pause(true);$('pit').onclick=()=>{book();$('pit').blur()};
const sound=()=>{$('wav').style.display=G.sound?'':'none';$('snd').setAttribute('aria-pressed',G.sound)};
$('snd').onclick=()=>{G.sound=!G.sound;sound();save();if(ac)G.sound&&G.mode!=='pause'?ac.resume():ac.suspend();$('snd').blur()};
/* sounds of the lobby: [pitch, when, how long] */
const tune=(l,v=.12,type='triangle')=>{audio();if(ac&&G.sound)for(const[f,t,d]of l)note(f,ac.currentTime+.01+t,d,type,v,ac.out)};

/* ---------- showroom: the car stands in the part of the screen the panels leave free. It turns by itself, or drag it ---------- */
let spin=0,drag=null,idle=0,eye=null;const enso=$('enso');
$('stage').addEventListener('pointerdown',e=>{if(G.mode!=='menu')return;Lobby.hold(e);drag=e.clientX;$('stage').setPointerCapture(e.pointerId)});
$('stage').addEventListener('pointermove',e=>{if(drag===null)return;spin+=(e.clientX-drag)*.009;drag=e.clientX;idle=2.5});
for(const t of['pointerup','pointercancel'])$('stage').addEventListener(t,()=>drag=null);
function showroom(dt){
 if(!Cars.ready()||Lobby.at==='mode')return;const q=Lobby.scene(),a=Lobby.room(W,H),to={x:a.x+a.w/2,y:a.y+a.h/2,use:Math.min(a.w,a.h*1.7)/W,yaw:q.yaw,fit:q.fit,pitch:q.pitch,fx:q.f[0],fy:q.y||q.f[1],fz:q.f[2]};
 if(drag===null&&(idle-=dt)<0){if(!q.turn)spin-=Math.sin(spin/2)*2*Math.min(1,dt*5);else if(!calm)spin+=dt*.22}
 if(!eye||eye.W!==W||eye.H!==H||calm)eye={...to,W,H};else{const k=1-Math.exp(-dt*6);for(const i in to)eye[i]+=(i==='yaw'?Math.atan2(Math.sin(to.yaw-eye.yaw),Math.cos(to.yaw-eye.yaw)):to[i]-eye[i])*k}
 enso.style.transform=`translate(${eye.x.toFixed(1)}px,${(eye.y-Math.min(a.h,W)*.04).toFixed(1)}px) translate(-50%,-50%)`;
 Cars.show(q.look,eye.yaw+spin,W,H,dpr,(eye.x-W/2)/(W/2),{fit:eye.fit,use:eye.use,pitch:eye.pitch,oy:-(eye.y-H/2)/(H/2),f:[eye.fx,eye.fy,eye.fz],hall:TRACKS[q.hall]?.id,quick:calm,...(q.look.startsWith('rig')?{car:Cars.word(S.car,S.kit[S.car])}:{})})}

/* ---------- boot ---------- */
function boot(saved){
 if(saved?.opt)take(saved.opt);if(saved?.save&&(saved.save.at||0)>S.at)S=Store.mend(saved.save);
 const able=Cars.init($('stage'))&&View.init();if(!able){$('no3d').hidden=false;$('bStart').disabled=true}
 sound();size();
 Lobby.init(S,{G,TRACKS,DIFF,get best(){return best},fmt,keep,save,calls:()=>Pals.calls,hello:()=>Pals.hello(),pack:()=>Store.pack(S,best),friends:Pals.panel,online:Pals.start,start(o){race=o;start(true)},DAY,long,clock:clockT,resume(){const q=long.get();if(q&&Cars.ready()&&G.mode==='menu'){audio();resume(q)}},click:()=>tune([[520,0,.06]],.07),ding:()=>tune([[880,0,.12],[1320,.07,.22]]),fanfare:()=>tune([[523,0,.16],[659,.11,.16],[784,.22,.16],[1046,.33,.5]],.16)});
 Pals.init(()=>S,{roads:TRACKS,road:()=>G.track,keep,bottle:Lobby.bottle,note:t=>{if(G.mode==='menu'||G.mode==='done')Lobby.note(t)},busy:()=>G.mode!=='menu'&&G.mode!=='done',race:Duel.open,lost:Duel.lost,idle:home,bring(q){S=Store.merge(S,q.save);best=quick(best,q.best);keep();Lobby.renew(S)},clear(){if(own)try{localStorage.removeItem('speed-save');localStorage.removeItem('speed-best-3d')}catch{}},bell:()=>tune([[784,0,.2],[1046,.16,.2],[784,.5,.2],[1046,.66,.4]],.16),redraw(){if(G.mode==='menu'){Lobby.top();if(Lobby.at==='friends')Lobby.draw()}}});
 if(saved?.R&&saved.race&&saved.v===SAVE&&able)resume(saved);else menu();
 Account.open({note:t=>{if(G.mode==='menu'||G.mode==='done')Lobby.note(t)},changed(){if(G.mode==='menu'){Lobby.top();if(Lobby.at==='me'||Lobby.at==='friends')Lobby.draw()}},
  enter:(id,doc)=>cloud.enter(id,doc),leave(){Pals.stop();return cloud.leave()},flush:()=>Promise.all([Pals.stop(),cloud.flush()]),welcome:Pals.welcome,outside:Pals.outside});
 Pals.arrive();cloud.open();
 const picture=(dt,raw=dt)=>{const held=G.mode==='pause';if(race.type==='long'){R.hour=(DAY.from+passed())%24;if(G.mode==='race'&&(long.due-=raw)<0)long.put()}
  if(R.wx.length&&G.mode==='race'){R.flash=Math.max(0,(R.flash||0)-raw*2.4);if(R.rain>.7&&(storm-=raw)<0){storm=9+Math.random()*13;R.flash=1;thunder(.5+Math.random()*1.5,.5)}}
  View.frame(held?0:dt,raw,held?G.was:G.mode,R,keys);if(G.mode==='film')put('fT',PHASE[View.phase(R.ft)]);hud(dt);if(!held)board(dt)};
 window.game={G,step,picture,get R(){return R},get S(){return S},get race(){return race},set race(v){race=v},start,skip,menu,keys,book,long,resume,LEN:()=>LEN,rank,keep,Duel,prep(o){race={...plain(),...o};build(race.road,race.laps);grid(forecast());G.mode='film'}}; // prep: a race without pictures, for tests
 let t0=performance.now();
 const tick=t=>{requestAnimationFrame(tick);if(innerWidth!==W||innerHeight!==H)size(); // some phones tell of a turn before they know their new size
  const raw=Math.max(0,(t-t0)/1000),dt=Math.min(race.type==='duel'?.5:.05,raw);t0=t;if(window.game.hold)return; // against a friend lost time has to be caught up
  if(G.mode!=='pause'&&G.mode!=='load'){if(race.type==='duel')Duel.frame(dt);const n=Math.ceil(dt/.0167);for(let i=0;i<n;i++)step(dt/n)}
  if(G.mode==='menu')showroom(Math.min(.05,dt));else if(G.mode!=='load')picture(dt,raw);
  hum()};
 requestAnimationFrame(tick);
}
const hot=window.claude?.hot;
hot?.snapshot?.(()=>{const on=race.type!=='duel'&&(G.mode==='race'||G.mode==='count'||G.mode==='pause'&&G.was!=='form');return{v:SAVE,opt:mine(),save:S,race:on?race:null,R:on?{...R,cnt:0}:null}});
if(hot?.ready)hot.ready(boot);else boot(hot?.data);
}
