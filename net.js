/* Friends: who is online, letters between two players, and the line for a race of two.
   On the web page everybody who signed in with Google has an entry in the cloud (account.js). On claude.ai the players meet in the room of the page.
   These are two worlds: nobody on the one side can reach anybody on the other. So the page on claude.ai sends its player over to the web page, with everything they own.
   Whatever arrives was written by somebody else: it is checked here, and shown as text only. */
const Net=(()=>{
const V=1,KIND=window.claude?.use?'room':'cloud',fin=Number.isFinite,obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
const rnd=()=>{const a=new Uint32Array(2);crypto.getRandomValues(a);return a[0].toString(36)+a[1].toString(36)};
let api,wire=null,state='off',why='',turns=0;      // state: off, wait, on, none
const who=new Map(),how=new Map();                 // player -> what they say about themselves while they are here; the same of those who are not, null = has never been in this game
const open=new Map(),seen=new Set();               // letters without a receipt, letters already read
const say=()=>api?.changed();
const turn=(s,w='')=>{if(state!==s||why!==w){state=s;why=w;say()}};
const card=q=>{q=obj(q);return{n:Store.nick(q.n),a:Store.face(q.a)?q.a:'h1',r:fin(q.r)?Math.max(0,Math.min(999,Math.round(q.r))):0,b:q.b?1:0}};

/* a packet from player c. Letters are answered with a receipt and read once, however often they come */
function take(c,p){
 if(!Store.known(c)||c===api.me().c||!p||typeof p!=='object')return;
 if(p.ok){open.get(p.ok)?.(true);return}
 if(typeof p.i!=='string'||p.i.length>20||typeof obj(p.m).k!=='string')return;
 wire?.post(c,{ok:p.i});if(seen.has(p.i))return;seen.add(p.i);if(seen.size>400)seen.delete(seen.values().next().value);api.got(c,p.m)}
/* sends a letter and answers true once the other side has it. It is repeated until then, or given up after a while */
function send(to,m,patience=9000){return new Promise(done=>{
 const i=rnd().slice(0,14),end=Date.now()+patience;let t;const stop=v=>{clearTimeout(t);open.delete(i);done(v)};open.set(i,stop);
 const go=()=>{if(Date.now()>end)return stop(false);wire?.post(to,{i,m});t=setTimeout(go,KIND==='room'?1800:2600)};go()})}
/* letters lie in the entry of their sender, which others read again and again: each one is taken once */
const old=new Set(),letters=(c,l,mine)=>{if(Array.isArray(l))for(const o of l.slice(0,14))if(mine(obj(o))){const k=c+o.n;if(old.has(k))continue;old.add(k);if(old.size>600)old.delete(old.values().next().value);take(c,o.p)}};

/* ---------- claude.ai: everyone who has the page open shares a room. What a player has to say lies in their own entry for some seconds ---------- */
async function roomWire(){
 const room=await window.claude.use('room');if(!room)return null;
 const box=[];let idle,was;const me=()=>room.presence({g:V,...api.me(),box:box.map(({t,...q})=>q)}).catch(()=>{});
 const sweep=()=>{const now=Date.now(),n=box.length;for(let i=n-1;i>=0;i--)if(box[i].t<now)box.splice(i,1);if(box.length!==n)me()};
 const read=peers=>{const now=new Map();for(const p of peers){if(p.sameTab||p.kind==='agent')continue;const q=obj(p.presence),c=q.c;if(q.g!==V||!Store.CODE.test(c))continue;const was=now.get(c);now.set(c,card(q));if(was?.b)now.get(c).b=1; // one player on two devices
   letters(c,q.box,l=>l.to===api.me().c)}
  const is=JSON.stringify([...now].sort());who.clear();for(const[c,q]of now)who.set(c,q);if(is!==was){was=is;say()}};
 const dead=e=>{who.clear();turn('none',e?.code||'gone')};
 room.onPeers(ch=>read(ch.peers),dead);room.onConnection(on=>{clearTimeout(idle);if(on)turn('on');else idle=setTimeout(()=>turn('wait'),2000)},dead);setInterval(sweep,700);me();
 return{hello:me,find(){},
  post(to,p){box.push({to,p,n:rnd().slice(0,9),t:Date.now()+3000});while(box.length>12||JSON.stringify(box).length>3000)box.shift();me()},
  async line(name,foe){const r=await room.join('duel-'+name);let f=()=>{},last;const off=r.onPeers(ch=>{for(const p of ch.peers){const q=obj(p.presence);if(!p.sameTab&&q.c===foe&&q.m!==last){last=q.m;f(q.m)}}},()=>{});
   return{send:m=>{r.presence({c:api.me().c,m}).catch(()=>{})},hear:g=>f=g,close(){off();r.leave().catch(()=>{})}}}}}

/* ---------- the web page: everybody signed in has an entry in the cloud, and friends watch each other's. Letters lie in the sender's entry, requests and friendships in places of their own until the other one comes by ---------- */
async function cloudWire(){
 const{F,db,id,direct,room}=Account.cloud(),ref=(...p)=>F.doc(db,...p),mine=ref('profiles',id),box=[],eyes=new Map(),off=[],clocks=[];
 let skew=0,due=0,last=0;const now=()=>Math.round(Date.now()+skew),ms=t=>t?.toMillis?.()||0; // the clock of the cloud: that of this computer may be wrong
 const put=more=>{clearTimeout(due);due=0;last=Date.now();while(box.length&&(box[0].t<now()-9000||box.length>12))box.shift();const{c,code,n,...q}=api.me();
  return F.setDoc(mine,{sk:{g:V,n,q:Store.pieces(n),c:code,...q,x:JSON.stringify(box),t:F.serverTimestamp(),...more}},{merge:true})};
 const later=()=>{due||=setTimeout(()=>put().catch(()=>{}),500)};
 const patient=p=>Promise.race([p,new Promise((_,no)=>setTimeout(()=>no({code:'unavailable'}),12000))]); // without a network the cloud never answers, it only waits
 {const a=Date.now();await patient(put());const b=Date.now(),t=ms((await patient(F.getDoc(mine))).data()?.sk?.t);if(t)skew=t-(a+b)/2}
 /* who is here: whoever has shown a sign of life in the last two minutes */
 const sight=()=>{let news=false;for(const[c,e]of eyes){const on=!!e.q&&now()-e.t<130000,is=JSON.stringify([on,e.q]);if(is===e.was)continue;e.was=is;news=true;how.set(c,e.q);on?who.set(c,e.q):who.delete(c)}if(news)say()};
 const watch=c=>{const e={q:null,t:0,off:null};eyes.set(c,e);e.off=F.onSnapshot(ref('profiles',c),s=>{const q=obj(obj(s.data()).sk);e.q=q.g===V?card(q):null;e.t=ms(q.t);sight();
  let l;try{l=JSON.parse(q.x)}catch{}letters(c,l,o=>o.to===id&&Math.abs(now()-o.t)<20000)},()=>{})};
 const fail=e=>{if(wire===me){stop();turn('none',e?.code||'gone')}},list=(f,...p)=>off.push(F.onSnapshot(F.collection(db,...p),s=>{const l=[];s.forEach(d=>{if(Store.UID.test(d.id)&&d.id!==id)l.push({c:d.id,n:Store.nick(obj(d.data()).name)})});f(l)},fail));
 const awake=()=>{if(!document.hidden&&Date.now()-last>45000)put().catch(()=>{})};document.addEventListener('visibilitychange',awake);
 clocks.push(setInterval(awake,15000),setInterval(sight,10000));
 const wipe=(...p)=>F.deleteDoc(ref(...p)).catch(()=>{}),person=(c,p)=>{const q=obj(obj(p).sk),k=q.g===V?card(q):null;return{c,n:k?k.n:Store.nick(obj(p).name),a:k?k.a:'h1',r:k?k.r:0,here:!!k,on:now()-ms(q.t)<130000,code:q.c,other:Store.nick(obj(p).name,'')}};
 setTimeout(()=>{if(wire===me){list(l=>api.list(l),'friends',id,'list');list(l=>api.asked(l),'freq',id,'in')}});
 const me={hello:later,find(l){const want=new Set(l.filter(c=>Store.UID.test(c)));for(const[c,e]of eyes)if(!want.has(c)){e.off();eyes.delete(c);who.delete(c);how.delete(c)}for(const c of want)if(!eyes.has(c))watch(c)},
  post(to,p){box.push({to,p,n:rnd().slice(0,9),t:now()});put().catch(()=>{})},
  close(){for(const c of clocks)clearInterval(c);document.removeEventListener('visibilitychange',awake);for(const f of off)f();for(const e of eyes.values())e.off();return put({t:0,x:'[]'}).catch(()=>{})},
  /* friends. The request carries what the other game shows of a player, so it can be answered there too */
  async ask(c){const q=obj((await F.getDoc(mine)).data());await patient(F.setDoc(ref('freq',c,'in',id),{name:api.me().n,rp:q.rp|0,tk:q.tk|0,t:now()}))},
  async yes(c,n){await patient(F.setDoc(ref('friends',id,'list',c),{name:n,t:now()}));await patient(F.setDoc(ref('friends',c,'list',id),{name:api.me().n,t:now()}));wipe('freq',id,'in',c);wipe('freq',c,'in',id)},
  no:c=>wipe('freq',id,'in',c),undo:c=>wipe('freq',c,'in',id),asking:async c=>(await F.getDoc(ref('freq',c,'in',id))).exists(),
  async bye(c){await F.deleteDoc(ref('friends',id,'list',c));await wipe('friends',c,'list',id)},
  async look(c){const s=await patient(F.getDoc(ref('profiles',c)));return s.exists()?person(c,s.data()):null},
  /* by a piece of the name, in this game and in the other one, or by the code from before there were accounts */
  async search(t){const q=Store.plain(t),code=String(t).trim().toUpperCase(),all=F.collection(db,'profiles'),get=(...w)=>F.getDocs(F.query(all,F.where(...w),F.limit(20))),l=new Map();
   for(const s of await patient(Promise.all([get('sk.q','array-contains',q),get('ng','array-contains',q).catch(()=>null),Store.CODE.test(code)?get('sk.c','==',code).catch(()=>null):null])))s?.forEach(d=>{if(d.id!==id&&!l.has(d.id))l.set(d.id,person(d.id,d.data()))});
   const far=p=>{const n=Store.plain(p.n);return n===q?0:n.startsWith(q)?1:2};return[...l.values()].sort((a,b)=>far(a)-far(b)||b.on-a.on||b.here-a.here||a.n.length-b.n.length).slice(0,12)},
  line:(name,foe)=>duelLine({F,ref,id,direct,room},name,foe)};
 return me}
/* a race of two over the cloud. Each side writes its latest state into its own half and reads the other one. That works in every network, but only about twice a second.
   Meanwhile the two browsers try to reach each other directly; once they do, everything goes that way, many times a second and past the cloud */
function duelLine({F,ref,id,direct,room},name,foe){
 const mine=ref('rooms','sk'+name,'st',id),far=ref('rooms','sk'+name,'st',foe),first=id<foe;let f=()=>{},next=null,last=-1e9,tick=0,busy=false,pc=null,ch=null,got='',shut=false;
 const write=o=>F.setDoc(mine,o,{merge:true}).catch(()=>{}),flush=()=>{clearTimeout(tick);tick=0;if(next===null)return;last=performance.now();busy=true;write({m:next}).then(()=>{busy=false;if(next!==null)soon()});next=null}, // one at a time: in a slow network old states must not queue up
  soon=()=>{if(tick||busy)return;const w=400-(performance.now()-last);if(w<=0)flush();else tick=setTimeout(flush,w)};
 const near=()=>ch?.readyState==='open'&&pc.connectionState==='connected',hear=t=>{if(typeof t!=='string'||t.length>4000)return;let m;try{m=JSON.parse(t)}catch{return}f(m)};
 if(direct&&window.RTCPeerConnection)try{
  pc=new RTCPeerConnection({iceServers:[{urls:['stun:stun.l.google.com:19302','stun:stun.cloudflare.com:3478']}]});ch=pc.createDataChannel('race',{negotiated:true,id:0,ordered:false,maxRetransmits:0});ch.onmessage=e=>hear(e.data);ch.onopen=()=>write({s:''})}catch{pc=null} // once the line is there, the addresses need not lie in the cloud any more
 const tell=async d=>{await pc.setLocalDescription(d);if(pc.iceGatheringState!=='complete')await new Promise(r=>{setTimeout(r,2500);pc.onicegatheringstatechange=()=>{if(pc.iceGatheringState==='complete')r()}});if(!shut)write({s:JSON.stringify(pc.localDescription)})}; // one message with all addresses in it
 const meet=async s=>{if(!pc||!s||s===got)return;got=s;try{const d=JSON.parse(s);if(d.type!==(first?'answer':'offer'))return;await pc.setRemoteDescription(d);if(!first)await tell(await pc.createAnswer())}catch{}};
 let off=()=>{};(async()=>{ // the first look at the other half shows whether the room has to be set up. One of the two does that
  for(let i=0;i<12&&!shut;i++)try{await F.getDoc(far);break}catch(e){if(e?.code!=='permission-denied')break;if(first)await room('sk'+name,foe).catch(()=>{});await new Promise(r=>setTimeout(r,first?300:700))}
  if(shut)return;off=F.onSnapshot(far,s=>{const d=obj(s.data());if(typeof d.s==='string')meet(d.s);if(d.m!==undefined)hear(d.m)},()=>{});if(pc&&first)pc.createOffer().then(tell).catch(()=>{})})();
 return{hear:g=>f=g,get near(){return near()},
  send(m){const t=JSON.stringify(m);if(near())try{ch.send(t);next=null;return}catch{}next=t;soon()},
  close(){shut=true;flush();off();write({s:''});setTimeout(()=>{try{pc?.close()}catch{}},400);setTimeout(()=>F.deleteDoc(mine).catch(()=>{}),9000)}}}

/* begins when the player opens the friends panel, or has friends already; on the web page with signing in. Ends with signing out */
let begun=false;
async function start(a){
 if(begun)return;const n=++turns;begun=true;api=a;turn('wait');let w=null;
 try{if(KIND==='room'||Account.cloud())w=await(KIND==='room'?roomWire():cloudWire())}catch(e){if(n===turns){begun=false;turn('none',e?.code||'error')}return}
 if(n!==turns)return w?.close?.();wire=w;if(!w){begun=KIND==='room';turn('none','room')}else if(KIND==='cloud')turn('on')}
function stop(){const last=wire?.close?.();turns++;begun=false;wire=null;who.clear();how.clear();for(const f of[...open.values()])f(false);turn('off');return last}
return{KIND,start,stop,send,rnd,line:(n,c)=>wire.line(n,c),hello:()=>wire?.hello(),find:l=>wire?.find(l),who:c=>who.get(c),how:c=>how.get(c),get do(){return wire},get state(){return state},get why(){return why}};
})();

/* ---------- friends: finding them, requests, answers and invitations ---------- */
const Pals=(()=>{
const $=i=>document.getElementById(i),h=(...a)=>Lobby.h(...a),WEB=Net.KIND==='cloud';
let S,api,asks=new Map(),call=null,mine=null,live=false,listed=false,tried=0,guest=''; // requests to answer, an invitation from somebody, my own invitation; the cloud answers, the list of friends is there; whose link brought the player here
const me=()=>({...(WEB?{c:Account.id,code:S().id}:{c:S().id}),n:S().name,a:S().face,r:S().rank.n,b:api.busy()?1:0});
const pal=c=>S().friends.find(f=>f.c===c),sent=c=>S().out.find(o=>o.to===c&&o.k==='ask'),name=c=>pal(c)?.n||asks.get(c)?.n||Net.who(c)?.n||sent(c)?.n||c;
const drop=(to,k)=>{S().out=S().out.filter(o=>!(o.to===to&&o.k===k))},find=()=>Net.find([...S().friends.map(f=>f.c),...S().out.map(o=>o.to)]);

/* ---------- on claude.ai: a letter that waits in the save until the other one is there ---------- */
const put=(to,k)=>{drop(to,'ask');drop(to,'yes');drop(to,'bye');S().out.push({to,k});api.keep();post()};
function join(c,q={}){ // now they are friends
 if(!pal(c)){const f=Store.friend({c,...q});if(!f||S().friends.length>=60)return false;S().friends.push(f)}asks.delete(c);drop(c,'ask');api.keep();return true}
const flying=new Set(),card=()=>{const{n,a,r}=me();return{n,a,r}};
function post(){if(!WEB)for(const o of S().out){const k=o.to+o.k;if(flying.has(k)||!Net.who(o.to)||o.k==='ask'&&Date.now()-(o.at||0)<20000)continue;flying.add(k);
 Net.send(o.to,{k:o.k,...card()}).then(ok=>{flying.delete(k);if(!ok)return;if(o.k==='ask')o.at=Date.now();else{drop(o.to,o.k);api.keep()}})}}
/* ---------- on the web page: every step is written into the cloud at once, and waits there ---------- */
const oops=e=>api.note({'permission-denied':'雲端沒有開放這個動作（permission-denied）','resource-exhausted':'雲端今天的免費用量滿了，明天就恢復'}[e?.code]||'雲端沒有回應，請再試一次'),doing=new Set();
const way=WEB?{
 async ask(c,n){if(asks.has(c))return way.yes(c);if(!sent(c)){S().out.push({to:c,k:'ask',n});api.keep()}find();api.redraw();try{await Net.do.ask(c);return true}catch(e){drop(c,'ask');api.keep();oops(e);api.redraw()}},
 async yes(c){if(doing.has(c))return;doing.add(c);try{await Net.do.yes(c,name(c))}catch(e){oops(e)}doing.delete(c)}, // the list in the cloud changes, and with it the one here
 no(c){asks.delete(c);Net.do?.no(c)},undo(c){drop(c,'ask');api.keep();Net.do?.undo(c)},
 bye(c){S().friends=S().friends.filter(f=>f.c!==c);api.keep();Net.do?.bye(c).catch(oops)}}:{
 ask:c=>put(c,'ask'),yes(c){if(join(c,asks.get(c)))put(c,'yes')},no(c){asks.delete(c);Net.send(c,{k:'no'})},undo(c){drop(c,'ask');api.keep()},
 bye(c){S().friends=S().friends.filter(f=>f.c!==c);put(c,'bye')}};
function list(l){ // the friends as the cloud knows them
 const was=S().friends,now=l.slice(0,60).map(q=>was.find(f=>f.c===q.c)||Store.friend(q)).filter(Boolean),fresh=now.filter(f=>!was.includes(f)),news=fresh.filter(f=>listed||sent(f.c));
 if(fresh.length||now.length!==was.length||now.some(f=>sent(f.c))){S().friends=now;for(const f of now){asks.delete(f.c);drop(f.c,'ask')}api.keep()}
 if(news.length)api.note('和 '+news.map(f=>f.n).join('、')+' 成為好友了');listed=true;find();api.redraw()}
function asked(l){ // the requests that wait for an answer
 const was=asks;asks=new Map();for(const q of l.slice(0,30)){if(pal(q.c))Net.do.no(q.c);else if(sent(q.c)){sent(q.c).n=q.n;way.yes(q.c)}else asks.set(q.c,was.get(q.c)||Store.friend(q))} // both have asked: that is an answer
 const fresh=[...asks.values()].filter(q=>!was.has(q.c));if(fresh.length){api.note(fresh.length>1?fresh.length+' 個人想加你好友':fresh[0].n+' 想加你好友');
  for(const q of fresh)Net.do.look(q.c).then(p=>{if(!p||!asks.has(q.c))return;Object.assign(asks.get(q.c),{n:p.n,a:p.a,r:p.r});if(sent(p.code)){drop(p.code,'ask');api.keep();way.yes(q.c)}api.redraw()}).catch(()=>{})} // asked by their code long ago: an answer as well
 api.redraw()}
async function up(){ // the cloud answers
 find();if(!WEB)return;S().out=S().out.filter(o=>o.k==='ask');
 if(S().name===Store.nick(''))naming();if(guest)befriend();
 for(const o of S().out.filter(o=>o.k==='ask'))try{
  if(Store.CODE.test(o.to)){const p=(await Net.do.search(o.to)).find(p=>p.code===o.to);if(p){drop(o.to,'ask');api.keep();if(!pal(p.c))await way.ask(p.c,p.n)}} // from before there were accounts: whoever had that code has signed in by now
  else if(!await Net.do.asking(o.to))setTimeout(()=>{if(live&&!pal(o.to)&&sent(o.to)===o){drop(o.to,'ask');api.keep();api.redraw()}},4000)}catch{}} // answered with no

function changed(){ // somebody came, went or has a new name
 const on=Net.state==='on';if(on!==live){live=on;if(on)up()}
 let news=false;for(const f of S().friends){const q=Net.who(f.c)||Net.how(f.c);if(q&&(q.n!==f.n||q.a!==f.a||q.r!==f.r)){Object.assign(f,{n:q.n,a:q.a,r:q.r});news=true}}if(news)api.keep();
 for(const c of asks.keys())if(pal(c))asks.delete(c);if(on)post();api.redraw()}
function got(c,m){
 const road=api.roads.findIndex(r=>r.id===m.road),now=Date.now();
 if(!WEB&&m.k==='ask'){if(pal(c)){put(c,'yes');return}if(sent(c)){if(join(c,m)){put(c,'yes');api.note(name(c)+' 也加了你，現在是好友了')}api.redraw();return}
  if(asks.size<20){const old=asks.has(c);asks.set(c,Store.friend({c,...m}));if(!old)api.note(name(c)+' 想加你好友')}}
 else if(!WEB&&m.k==='yes'){if(sent(c)&&join(c,m))api.note('和 '+name(c)+' 成為好友了')}
 else if(!WEB&&m.k==='no'){if(sent(c)){drop(c,'ask');api.keep();api.note('對方這次沒有接受')}}
 else if(!WEB&&m.k==='bye'){S().friends=S().friends.filter(f=>f.c!==c);asks.delete(c);api.keep()}
 else if(m.k==='inv'){if(!pal(c)||typeof m.id!=='string'||!/^[a-z0-9]{6,20}$/.test(m.id))return;if(road<0||api.busy()||call||mine||!$('call').hidden){Net.send(c,{k:'nah',id:m.id,b:1});return}
  call={c,id:m.id,road,laps:m.laps===1?1:0,even:!!m.even,look:Cars.word(...Object.values(Cars.read(m.look))),rig:m.rig===1?1:0,end:now+45000};ring()}
 else if(m.k==='go'){if(mine&&mine.c===c&&mine.id===m.id){const q=mine;hide();mine=null;begin(q,true,m)}else Net.send(c,{k:'off',id:m.id})}
 else if(m.k==='nah'){if(mine&&mine.c===c&&mine.id===m.id){mine=null;hide();api.note(name(c)+(m.b?' 正在忙，等一下再約':' 這次不比'))}}
 else if(m.k==='off'){if(call&&call.c===c&&call.id===m.id){call=null;hide();api.note(name(c)+' 取消了邀請')}else api.lost(m.id)}
 api.redraw()}

/* ---------- cards on top of everything. Questions wait for each other ---------- */
const pile=[],lay=q=>{$('iT').textContent=q.title;$('iB').replaceChildren(h('div',{cls:'who2'},q.pic,h('div',{},h('b',{},q.name),h('p',{},q.text))),q.more||'');$('iA').replaceChildren(...q.acts);$('call').hidden=false;Lobby.veil();(q.more?.querySelector?.('input')||$('iA').firstElementChild).focus()};
const offer=q=>$('call').hidden?lay(q):pile.push(q),hide=()=>{$('call').hidden=true;if(pile.length)lay(pile.shift());else Lobby.veil()};
const act=(t,f=()=>{},cls='go')=>h('button',{type:'button',cls,on:()=>{hide();f()}},t);

/* invitations to a race, for both sides */
const what=q=>api.roads[q.road].name+'，'+(q.laps===1||api.roads[q.road].laps===1?'1 圈':api.roads[q.road].laps+' 圈')+(q.even?'，公平賽':'，改裝賽');
const show=(title,c,text,...acts)=>lay({title,pic:Art.face(pal(c)?.a),name:name(c),text,acts});
function ring(){const q=call;api.bell();show('挑戰',q.c,'邀你 1 對 1：'+what(q),h('button',{type:'button',cls:'go',on:()=>answer(true)},'接受'),h('button',{type:'button',cls:'alt',on:()=>answer(false)},'這次不要'));api.redraw()}
async function answer(yes){const q=call;if(!q)return;call=null;hide();if(!yes){Net.send(q.c,{k:'nah',id:q.id});return}
 const s=S();api.note('正在連線…');const ok=await Net.send(q.c,{k:'go',id:q.id,look:Cars.word(s.car,s.kit[s.car]),rig:s.rig});if(ok)begin(q,false,q);else api.note('對方離線了')}
async function invite(c,o){const s=S();if(mine||call)return;mine={c,id:Net.rnd().replace(/[^a-z0-9]/g,'').slice(0,12).padEnd(8,'0'),...o,end:Date.now()+45000};const q=mine;
 show('挑戰',c,what(q)+'。等對方接受…',h('button',{type:'button',cls:'alt',on:()=>{if(mine===q)mine=null;hide();Net.send(c,{k:'off',id:q.id})}},'取消邀請'));
 const ok=await Net.send(c,{k:'inv',id:q.id,road:api.roads[q.road].id,laps:q.laps,even:q.even?1:0,look:Cars.word(s.car,s.kit[s.car]),rig:s.rig});if(!ok&&mine===q){mine=null;hide();api.note('找不到 '+name(c)+'，可能離線了')}}
function begin(q,host,far){const f=pal(q.c)||{c:q.c,n:name(q.c),a:'h1',r:0};api.race({id:q.id,road:q.road,laps:q.laps,even:q.even,host,foe:{c:q.c,n:f.n,a:f.a,look:Cars.word(...Object.values(Cars.read(far.look))),rig:far.rig===1?1:0}})}
setInterval(()=>{const now=Date.now();if(call&&now>call.end){call=null;hide();api.redraw()}if(mine&&now>mine.end){const q=mine;mine=null;hide();Net.send(q.c,{k:'off',id:q.id});api.note(name(q.c)+' 沒有回應')}
 if(live)post();else if(WEB&&/none|off/.test(Net.state)&&Account.st==='in'&&now-tried>(/denied|exhausted/.test(Net.why)?300000:20000))start()},3000);

/* ---------- the account: what there is to say and to ask after signing in ---------- */
/* r = what came of it: bad = the cloud did not answer, moved = the progress of this browser went into the new account, guest = it is still here next to that of the account, back = was signed in already */
function welcome(r){
 if(!r.back)api.note(r.bad?'登入成功，但雲端連不上，進度先存在這台裝置':r.moved?'登入成功！這台裝置的進度存進你的帳號了':r.far?'登入成功！讀到你的進度了':'登入成功！進度會自動存在雲端');
 if(r.guest){const o=r.guest.save;offer({title:'車庫',pic:Art.face(o.face),name:o.name,text:'這台裝置上還有沒登入時的進度：'+sum(o)+'。要併進你的帳號嗎？',acts:[act('併進來',()=>{api.bring(r.guest);api.clear();api.note('併進來了，車和金幣都在')}),act('不要',undefined,'alt')]})}
 start()}
const sum=o=>`${o.stat.race} 場比賽、${o.cars.length} 台車、${o.coins.toLocaleString('en-US')} 金幣，${Store.tier(o.rank.n).name}`;
/* nobody can be found under the name everybody starts with */
async function naming(){
 const p=await Net.do.look(Account.id).catch(()=>null);await api.idle();if(!live||S().name!==Store.nick(''))return;
 const inp=h('input',{id:'iName',type:'text',maxlength:10,autocomplete:'off',spellcheck:'false',value:p?.other||Store.nick(Account.user.name,''),onkeydown:e=>{if(e.key==='Enter')ok.click()}}),
  ok=act('就用這個名字',()=>{S().name=Store.nick(inp.value);api.keep();Net.hello();Lobby.draw();Lobby.top()});
 offer({title:'車手',pic:Art.face(S().face),name:'你的名字',text:'朋友搜尋這個名字就能找到你，之後隨時可以改。',more:h('label',{cls:'field',for:'iName'},inp),acts:[ok]})}
/* their built-in browsers do not let anybody sign in */
const outside=w=>offer({title:'登入',pic:Art.icon('globe'),name:'換個瀏覽器',text:w+' 裡面不能用 Google 登入。請用 Safari 或 Chrome 打開這個網頁。',acts:[w==='LINE'?h('a',{cls:'go',href:site()+'?openExternalBrowser=1'+(guest?'#add='+guest:'')},'用瀏覽器打開'):act('複製網址',()=>copy(site()+(guest?'#add='+guest:''),'網址複製好了，貼到瀏覽器','複製不了，網址是 '+bare(site()))),act('等一下',undefined,'alt')]});

/* ---------- links: my invitation for a friend, and what the address brings along when the page opens ---------- */
const site=()=>Account.able?location.origin+location.pathname:Account.WEB,bare=u=>u.replace(/^https?:\/\/|\/$/g,''); // the address of the game for everybody
const copy=(t,yes,no)=>{const bad=()=>api.note(no),ok=()=>api.note(yes);try{navigator.clipboard.writeText(t).then(ok,bad)}catch{bad()}};
function share(){ // the question mark part makes LINE open a real browser, in its own one nobody can sign in
 const url=site()+'?openExternalBrowser=1#add='+Account.id,text='來玩《極速狂飆》！點這個，用 Google 登入，我們就是好友，可以 1 對 1：';
 if(navigator.share&&matchMedia('(pointer:coarse)').matches)navigator.share({title:'極速狂飆',text,url}).catch(()=>{});else copy(text+url,'連結複製好了，貼給朋友','複製不了，請朋友打開 '+bare(site())+'，登入後搜尋你的名字')}
async function befriend(){ // the player came by the link of a friend
 const c=guest;guest='';if(c===Account.id){Lobby.go('friends');api.note('這是你自己的連結，要傳給朋友');return}
 const p=await Net.do.look(c).catch(()=>null);await api.idle();if(!p){api.note('這個邀請連結找不到人');return}if(pal(c)){Lobby.go('friends');api.note('你和 '+p.n+' 已經是好友了');return}
 offer({title:'新好友',pic:Art.face(p.a),name:p.n,text:'邀你加好友，加了就能 1 對 1。',acts:[act('加好友',async()=>{Lobby.go('friends');asks.delete(c);try{await Net.do.yes(c,p.n)}catch{if(await way.ask(c,p.n))api.note('送出了，等 '+p.n+' 接受')}}),act('先不要',undefined,'alt')]})} // the link is the friend's word already
async function arrive(){
 const[,k,w]=location.hash.match(/^#(add|bring)=([\w-]{6,20000})$/)||[];if(!k||!Account.able)return;try{history.replaceState(null,'',location.pathname)}catch{}
 await Account.settled();await api.idle();
 if(k==='add'){if(!Store.UID.test(w))return;guest=w;if(Account.st==='in'){if(live)befriend();return}
  offer({title:'新好友',pic:Art.face('h2'),name:'朋友邀你一起玩',text:'用 Google 登入，你們就能加好友，一起 1 對 1。',acts:[Lobby.google('gc',hide),act('先不要',()=>guest='','alt')]});return}
 const q=Store.unpack(w);if(!q?.save){api.note(q?.late?'這個連結過期了，請回 claude.ai 版再按一次':'連結壞掉了，請回 claude.ai 版再按一次');return}
 const o=q.save,next=()=>{api.bring(q);if(Account.st==='in')api.note('搬好了，車和金幣都在這裡');else offer({title:'登入',pic:Art.face(S().face),name:'搬好了',text:'再用 Google 登入，進度就會存在雲端，也能加好友。',acts:[Lobby.google('gc',hide),act('等一下',undefined,'alt')]})};
 if(!Store.played(o)){next();return}offer({title:'車庫',pic:Art.face(o.face),name:o.name,text:'你在 claude.ai 版的進度：'+sum(o)+'。要搬過來嗎？',acts:[act('搬過來',next),act('這不是我的',undefined,'alt')]})}
addEventListener('hashchange',()=>{if(/^#(add|bring)=/.test(location.hash)&&Account.able&&!api.busy())arrive()});

/* ---------- the panel ---------- */
const WHY={'permission-denied':'雲端還沒開放好友功能（permission-denied）','resource-exhausted':'雲端今天的免費用量滿了，明天就恢復',unavailable:'連不上雲端，正在重試…',room:'這裡連不上好友。請先登入 claude.ai，並請作者用電子郵件邀請你'};
const rank=p=>Store.tier(p.r).name,cut=(t,...b)=>b.length?[h('h3',{},t),h('ul',{cls:'pals'},...b)]:[];
function panel(b,f,u){
 const{tabs,tile,note,draw,arg,go,keep}=u,s=S();if(!WEB)start();
 if(arg.duel&&pal(arg.duel)){const c=arg.duel,q=arg.q??={road:api.road(),laps:1,even:true},r=api.roads[q.road],there=Net.who(c);
  b.append(h('p',{},'和 ',h('b',{},name(c)),' 1 對 1。兩台貨櫃車，兩台車，先到終點的贏。'),h('h3',{},'賽道'),h('div',{cls:'tiles three'},api.roads.map((t,i)=>tile({k:'t-'+i,now:q.road===i,on:()=>{q.road=i;draw()}},h('i',{cls:'pic road',css:`background-image:url(img/${t.id}.jpg)`}),t.name,(t.len/1000).toFixed(1)+' 公里'))),
   h('h3',{},'長度'),tabs([[1,'1 圈'],[0,'全程 '+r.laps+' 圈']].slice(0,r.laps>1?2:1),r.laps>1?q.laps:1,v=>{q.laps=v;draw()}),h('h3',{},'比法'),tabs([[1,'公平賽'],[0,'改裝賽']],q.even?1:0,v=>{q.even=!!v;draw()}),
   h('p',{cls:'hint'},q.even?'兩台車性能一樣，外觀照自己的，比技術。雪鯊 Z 例外，一樣 650。':'用自己的車和零件比，車庫裝了什麼都算。'),api.bottle(q.even),Lobby.sky(r.laps>1&&q.laps!==1?r.laps:1,true));
  f.append(h('button',{type:'button',cls:'go',k:'send',disabled:!there||!!there.b,on:()=>invite(c,{road:q.road,laps:r.laps>1?q.laps:0,even:q.even})},!there?'對方不在線上':there.b?'對方比賽中':'送出邀請'));return}
 if(Account.st!=='in'&&Account.st!=='sync'){ // nobody is signed in: that is the first step, or the page on the web is
  b.append(h('div',{cls:'move'},h('b',{},WEB&&Account.able?'登入就能加好友':'和朋友比賽，要開網頁版'),h('p',{},WEB&&Account.able?'用 Google 登入後，搜尋朋友的名字就能加好友，一起 1 對 1。朋友也要登入。':'在網頁版用 Google 登入，搜尋朋友的名字就能加好友。按下面的按鈕過去，車和金幣會一起搬過去。'),Lobby.google('gp'),
   h('small',{},WEB&&Account.able?'朋友只看得到你在遊戲裡的名字、頭像和段位，看不到 Email。':'網址：'+bare(Account.WEB))));
  if(WEB)return;const more=h('details',{open:arg.more??(s.friends.length>0||asks.size>0),ontoggle:e=>arg.more=e.currentTarget.open},h('summary',{k:'more'},'朋友也有 claude.ai 帳號？'));b.append(more);b=more}
 const msg=h('small',{role:'status'}),inp=h('input',{id:'palcode',k:'palcode',type:'text',maxlength:16,autocomplete:'off',spellcheck:'false',placeholder:WEB?'朋友的名字':'6 個字的代碼',onkeydown:e=>{if(e.key==='Enter'&&!e.isComposing)seek()}});inp.value=arg.text||'';inp.oninput=()=>arg.text=inp.value;
 const seek=WEB?async()=>{const t=inp.value.trim();if(!t||arg.hits==='wait')return;arg.hits='wait';arg.word=t;draw();try{arg.hits=await Net.do.search(t)}catch(e){arg.hits=null;oops(e)}draw()}:()=>{const t=add(inp.value);if(t)msg.textContent=t;else{inp.value=arg.text='';draw();note('送出了，對方上線就會看到')}};
 const row=(p,small,...acts)=>h('li',{cls:p.cls||''},Art.face(p.a),h('div',{},h('span',{},p.n),h('small',{},small)),...acts),btn=(t,k,on,cls='go',o={})=>h('button',{type:'button',cls,k,on,...o},t);
 if(WEB){
  if(arg.edit){const e=h('input',{id:'rename',k:'rename',type:'text',maxlength:10,autocomplete:'off',spellcheck:'false',value:s.name,onkeydown:e=>{if(e.key==='Enter'&&!e.isComposing)done()}}),done=()=>{s.name=Store.nick(e.value);arg.edit=0;keep();Net.hello();draw()};b.append(h('div',{cls:'add'},h('label',{for:'rename'},'你的名字'),e,btn('好','named',done)))}
  else b.append(h('div',{cls:'code name'},h('span',{},'朋友搜尋這個名字就能找到你'),h('b',{},s.name),btn('改名字','edit',()=>{arg.edit=1;draw();$('rename').select()},'alt')));
  b.append(h('div',{cls:'send'},btn('傳邀請連結給朋友','link',share),h('small',{},'朋友點開、登入，你們就是好友。')));
  if(Net.state!=='on')b.append(h('p',{cls:'line'},Net.state==='none'?WHY[Net.why]||'連不上雲端（'+Net.why+'）':Account.err?WHY.unavailable:'連線中…'));
  else{b.append(h('div',{cls:'add'},h('label',{for:'palcode'},'搜尋朋友的名字'),inp,btn('搜尋','seek',seek)));
   if(arg.hits==='wait')b.append(h('p',{cls:'hint',role:'status'},'搜尋中…'));
   else if(arg.hits)b.append(arg.hits.length?h('ul',{cls:'pals'},arg.hits.map(p=>row({...p,cls:p.on?'on':''},[h('i',{cls:'dot'}),p.here?(p.on?'在線上，':'')+rank(p):'還沒玩過這個遊戲'],pal(p.c)?btn('已是好友','h-'+p.c,null,'alt',{disabled:true}):asks.has(p.c)?btn('接受','h-'+p.c,()=>way.yes(p.c)):sent(p.c)?btn('已送出','h-'+p.c,null,'alt',{disabled:true}):btn('加好友','h-'+p.c,async()=>{if(await way.ask(p.c,p.n))note('送出了，等 '+p.n+' 接受')})))):h('p',{cls:'hint',role:'status'},'找不到「'+arg.word+'」。請朋友先登入一次，再看看名字有沒有打對。'))}}
 else b.append(h('div',{cls:'code'},h('span',{},'我的好友代碼'),h('b',{},s.id),h('button',{type:'button',cls:'alt',k:'copy',on:e=>{copy(s.id,'複製好了，傳給朋友吧','複製不了，請直接唸給朋友聽');e.currentTarget.blur()}},Art.icon('copy'),'複製')),
  h('div',{cls:'add caps'},h('label',{for:'palcode'},'輸入朋友的代碼'),inp,btn('加好友','add',seek),msg),
  h('p',{cls:'hint'},Net.state==='none'?WHY[Net.why]||WHY.room:(Net.state==='on'?'已連線。':'連線中…')+'這裡的代碼只有 claude.ai 版能用。兩個人都要登入 claude.ai 開著這個網頁，你還要按「分享」，用電子郵件邀請朋友。'));
 b.append(...cut('想加你好友',...[...asks.values()].map(a=>row({...a,cls:'ask'},WEB?rank(a):a.c,btn('接受','y-'+a.c,()=>{way.yes(a.c);draw()}),btn('不要','n-'+a.c,()=>{way.no(a.c);draw();Lobby.top()},'alt')))));
 const all=[...s.friends].sort((x,y)=>(Net.who(y.c)?1:0)-(Net.who(x.c)?1:0)),wait=s.out.filter(o=>o.k==='ask');
 b.append(h('h3',{},'我的好友'),all.length?h('ul',{cls:'pals'},all.map(p=>{const w=Net.who(p.c),never=WEB&&Net.how(p.c)===null;
   return arg.cut===p.c?row({a:p.a,n:'刪掉 '+p.n+'？'},'要再加一次才能比賽',btn('刪除','cut',()=>{arg.cut=null;way.bye(p.c);draw()},'alt'),btn('留著','stay',()=>{arg.cut=null;draw()},'alt')):
    row({a:p.a,n:p.n,cls:w?'on':''},[h('i',{cls:'dot'}),never?'還沒玩過這個遊戲':(w?w.b?'比賽中':'在線上':'不在線上')+'，'+rank(p)+(p.w+p.l?'，'+p.w+' 勝 '+p.l+' 敗':'')],btn('1 對 1','d-'+p.c,()=>go('friends',{duel:p.c}),w&&!w.b?'go':'alt',{disabled:!w||!!w.b}),btn(Art.icon('trash'),'x-'+p.c,()=>{arg.cut=p.c;draw()},'alt x',{'aria-label':'刪掉 '+p.n}))})):h('p',{},WEB?'還沒有好友。搜尋朋友的名字，或把連結傳給朋友。':'還沒有好友。把代碼傳給朋友，或輸入朋友的代碼。'));
 if(wait.length)b.append(h('h3',{},'等對方同意'),h('ul',{cls:'rows'},wait.map(o=>h('li',{},h('span',{},name(o.to)),h('small',{},WEB?Store.CODE.test(o.to)?'還沒登入過':'等對方接受':Net.who(o.to)?'在線上':'不在這裡'),btn('取消','w-'+o.to,()=>{way.undo(o.to);find();draw()},'alt')))),
  !WEB?h('p',{cls:'hint'},'對方如果開的是網頁版，這裡加不到他。請按最上面的按鈕過去。'):'')}
function add(v){v=String(v).toUpperCase().replace(/[^A-Z0-9]/g,'');if(!Store.CODE.test(v))return'代碼是 6 個英文或數字';if(v===S().id)return'這是你自己的代碼';if(pal(v))return'你們已經是好友了';way[asks.has(v)?'yes':'ask'](v);return''}
function start(){if(WEB&&!Account.cloud())return;tried=Date.now();Net.start({me,got,changed,list,asked})}
return{init(save,a){S=save;api=a;if(!WEB&&(S().friends.length||S().out.length))start()},arrive,welcome,outside,panel,invite,start,stop(){live=listed=false;asks=new Map();return Net.stop()},get calls(){return asks.size},hello:()=>Net.hello(),score(c,won){const f=pal(c);if(f){won?f.w++:f.l++;api.keep()}}};
})();
