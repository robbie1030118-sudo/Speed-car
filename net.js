/* Friends: who is online, letters between two players, and the line for a race of two.
   On claude.ai the players meet in the room of the page, outside of it their browsers connect directly and PeerJS only introduces them.
   Whatever arrives was written by somebody else: it is checked here, and shown as text only. */
const Net=(()=>{
const V=1,PRE='jisukuangbiao-'+V+'-',fin=Number.isFinite,obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
const rnd=()=>{const a=new Uint32Array(2);crypto.getRandomValues(a);return a[0].toString(36)+a[1].toString(36)};
let api,wire=null,state='off',why='';              // state: off, wait, on, none
const who=new Map();                               // code -> what that player says about themselves
const open=new Map(),seen=new Set(),lines=new Map(); // letters without a receipt, letters already read, races of two
const say=()=>api.changed();
const turn=(s,w='')=>{if(state!==s||why!==w){state=s;why=w;say()}};
const card=q=>{q=obj(q);return{n:Store.nick(q.n),a:Store.face(q.a)?q.a:'h1',r:fin(q.r)?Math.max(0,Math.min(999,Math.round(q.r))):0,b:q.b?1:0}};

/* a packet from player c. Letters are answered with a receipt and read once, however often they come */
function take(c,p){
 if(!Store.CODE.test(c)||c===api.me().c||!p||typeof p!=='object')return;
 if(p.ok){open.get(p.ok)?.(true);return}
 if(typeof p.l==='string'){lines.get(p.l+c)?.(p.m);return}
 if(typeof p.i!=='string'||p.i.length>20||typeof obj(p.m).k!=='string')return;
 wire?.post(c,{ok:p.i});if(seen.has(p.i))return;seen.add(p.i);if(seen.size>400)seen.delete(seen.values().next().value);api.got(c,p.m)}
/* sends a letter and answers true once the other side has it. It is repeated until then, or given up after a while */
function send(to,m,patience=9000){return new Promise(done=>{
 const i=rnd().slice(0,14),end=Date.now()+patience;let t;const stop=v=>{clearTimeout(t);open.delete(i);done(v)};open.set(i,stop);
 const go=()=>{if(Date.now()>end)return stop(false);wire?.post(to,{i,m});t=setTimeout(go,1800)};go()})}

/* ---------- claude.ai: everyone who has the page open shares a room. What a player has to say lies in their own entry for some seconds ---------- */
async function roomWire(){
 const room=await window.claude.use('room');if(!room)return null;
 const box=[];let idle;const me=()=>room.presence({g:V,...api.me(),box:box.map(({t,...q})=>q)}).catch(()=>{});
 const sweep=()=>{const now=Date.now(),n=box.length;for(let i=n-1;i>=0;i--)if(box[i].t<now)box.splice(i,1);if(box.length!==n)me()};
 const read=peers=>{const now=new Map();for(const p of peers){if(p.sameTab||p.kind==='agent')continue;const q=obj(p.presence),c=q.c;if(q.g!==V||!Store.CODE.test(c))continue;const was=now.get(c);now.set(c,card(q));if(was?.b)now.get(c).b=1; // one player on two devices
   
   if(Array.isArray(q.box))for(const l of q.box.slice(0,14))if(obj(l).to===api.me().c){const k=c+l.n;if(read.old.has(k))continue;read.old.add(k);if(read.old.size>600)read.old.delete(read.old.values().next().value);take(c,l.p)}}
  const is=JSON.stringify([...now].sort());who.clear();for(const[c,q]of now)who.set(c,q);if(is!==read.was){read.was=is;say()}};read.old=new Set();
 const dead=e=>{who.clear();turn('none',e?.code||'gone')};
 room.onPeers(ch=>read(ch.peers),dead);room.onConnection(on=>{clearTimeout(idle);if(on)turn('on');else idle=setTimeout(()=>turn('wait'),2000)},dead);setInterval(sweep,700);me();
 return{kind:'room',hello:me,find(){},
  post(to,p){box.push({to,p,n:rnd().slice(0,9),t:Date.now()+3000});while(box.length>12||JSON.stringify(box).length>3000)box.shift();me()},
  async line(name,foe){const r=await room.join('duel-'+name);let f=()=>{},last;const off=r.onPeers(ch=>{for(const p of ch.peers){const q=obj(p.presence);if(!p.sameTab&&q.c===foe&&q.m!==last){last=q.m;f(q.m)}}},()=>{});
   return{send:m=>{r.presence({c:api.me().c,m}).catch(()=>{})},hear:g=>f=g,close(){off();r.leave().catch(()=>{})}}}}}

/* ---------- anywhere else: straight from browser to browser. A public PeerJS server tells them where to find each other ---------- */
const script=u=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=()=>no(new Error('load'));document.head.append(s)});
async function peerWire(){
 if(!window.RTCPeerConnection)return null;if(!window.Peer)await script('peerjs.min.js');
 const conns=new Map(),trying=new Map();let peer,again=0,wanted=new Set(),shut=false; // code -> open connections
 const hi=()=>({hi:{g:V,...api.me()}}),put=(c,o)=>{try{c.send(o)}catch{}};
 const lost=(code,c)=>{const l=conns.get(code);if(!l)return;l.delete(c);if(!l.size){conns.delete(code);if(who.delete(code))say()}};
 const hook=c=>{const code=String(c.peer).slice(PRE.length);if(!String(c.peer).startsWith(PRE)||!Store.CODE.test(code)||conns.size>40){c.close();return}
  c.on('open',()=>{trying.delete(code);const l=conns.get(code)||new Set();l.add(c);conns.set(code,l);c.heard=Date.now();put(c,hi())});
  c.on('data',d=>{c.heard=Date.now();d=obj(d);if(d.hi){if(obj(d.hi).g===V){const q=card(d.hi),was=who.get(code);who.set(code,q);if(JSON.stringify(q)!==JSON.stringify(was))say()}}else take(code,d)});
  c.on('close',()=>lost(code,c));c.on('error',()=>lost(code,c))};
 /* knocks at a friend's door. Nobody there: wait longer and longer before the next time, and tidy up, a browser allows only so many attempts at once */
 const dial=code=>{const q=trying.get(code)||{t:0,n:0};if(!peer||peer.disconnected||peer.destroyed||conns.has(code)||Date.now()-q.t<12000*2**Math.min(q.n-1,2))return false;
  trying.set(code,{t:Date.now(),n:q.n+1});try{const c=peer.connect(PRE+code,{serialization:'json',reliable:true});if(c){hook(c);setTimeout(()=>{if(!c.open)c.close()},11000)}}catch{}return true};
 const round=n=>{for(const c of[...wanted].sort((a,b)=>(trying.get(a)?.t||0)-(trying.get(b)?.t||0)))if(n>0&&dial(c))n--}; // whoever was tried longest ago comes first
 const begin=()=>{turn('wait');peer=new Peer(PRE+api.me().c,{debug:0,...(window.SPEED_PEER||{})});
  peer.on('open',()=>{again=0;turn('on');trying.clear();round(12)});peer.on('connection',hook);
  peer.on('disconnected',()=>{if(!shut&&!peer.destroyed){turn('wait');setTimeout(()=>{if(!shut&&!peer.destroyed&&peer.disconnected)try{peer.reconnect()}catch{}},2500)}});
  peer.on('error',e=>{if(e.type==='peer-unavailable')return; // that friend is not online
   if(e.type==='unavailable-id'){turn('none','twice');later(9000)}else if(['network','server-error','socket-error','socket-closed','ssl-unavailable','browser-incompatible'].includes(e.type)){turn(e.type==='browser-incompatible'?'none':'wait',e.type);if(e.type!=='browser-incompatible')later(6000)}})};
 const later=ms=>{clearTimeout(later.t);later.t=setTimeout(()=>{if(shut||peer&&!peer.destroyed&&!peer.disconnected&&state==='on')return;try{peer?.destroy()}catch{}begin()},Math.min(60000,ms*(1+again++)))};
 setInterval(()=>{const now=Date.now();for(const[code,l]of conns)for(const c of[...l]){if(now-c.heard>16000){lost(code,c);try{c.close()}catch{}}else put(c,hi())}round(3)},4000);
 addEventListener('pagehide',()=>{shut=true;try{peer?.destroy()}catch{}});begin();
 const post=(to,p)=>{const l=conns.get(to);if(!l){dial(to);return}for(const c of l)if(c.open){put(c,p);return}};
 return{kind:'peer',hello(){for(const l of conns.values())for(const c of l)put(c,hi())},find(codes){wanted=new Set(codes);round(6)},post,
  async line(name,foe){const k=name+foe;let f=()=>{};lines.set(k,m=>f(m));return{send:m=>post(foe,{l:name,m}),hear:g=>f=g,close(){lines.delete(k)}}}}}

/* once per visit: when the player opens the friends panel, or has friends already */
let begun=false;
async function start(a){
 if(begun)return;begun=true;api=a;turn('wait');
 try{wire=window.claude?.use?await roomWire():await peerWire()}catch(e){wire=null;turn('none',e?.message==='load'?'load':'error');return}
 if(!wire)turn('none',window.claude?.use?'room':'rtc')}
return{start,send,rnd,line:(n,c)=>wire.line(n,c),hello:()=>wire?.hello(),find:l=>wire?.find(l),who:c=>who.get(c),get state(){return state},get why(){return why},get kind(){return wire?.kind||(window.claude?.use?'room':'peer')}};
})();

/* ---------- friends: requests, answers and invitations. Letters for somebody who is not there wait in the save ---------- */
const Pals=(()=>{
const $=i=>document.getElementById(i),h=(...a)=>Lobby.h(...a);
let S,api,asks=new Map(),call=null,mine=null,begun=false; // requests to answer, an invitation from somebody, my own invitation
const me=()=>({c:S().id,n:S().name,a:S().face,r:S().rank.n,b:api.busy()?1:0});
const pal=c=>S().friends.find(f=>f.c===c),name=c=>pal(c)?.n||asks.get(c)?.n||Net.who(c)?.n||c;
const drop=(to,k)=>{S().out=S().out.filter(o=>!(o.to===to&&o.k===k))};
const put=(to,k)=>{drop(to,'ask');drop(to,'yes');drop(to,'bye');S().out.push({to,k});api.keep();find();post()};
const find=()=>Net.find([...S().friends.map(f=>f.c),...S().out.map(o=>o.to)]);
function join(c,q={}){ // now they are friends
 if(!pal(c)){const f=Store.friend({c,...q});if(!f||S().friends.length>=60)return false;S().friends.push(f)}asks.delete(c);drop(c,'ask');api.keep();find();return true}
const flying=new Set();
function post(){for(const o of S().out){const k=o.to+o.k;if(flying.has(k)||!Net.who(o.to)||o.k==='ask'&&Date.now()-(o.at||0)<20000)continue;flying.add(k);
 Net.send(o.to,{k:o.k,...card()}).then(ok=>{flying.delete(k);if(!ok)return;if(o.k==='ask')o.at=Date.now();else{drop(o.to,o.k);api.keep()}})}}
const card=()=>{const{n,a,r}=me();return{n,a,r}};
function changed(){ // somebody came, went or has a new name
 let news=false;for(const f of S().friends){const q=Net.who(f.c);if(q&&(q.n!==f.n||q.a!==f.a||q.r!==f.r)){Object.assign(f,{n:q.n,a:q.a,r:q.r});news=true}}if(news)api.keep();
 for(const c of asks.keys())if(pal(c))asks.delete(c);if(begun)post();api.redraw()}
function got(c,m){
 const road=api.roads.findIndex(r=>r.id===m.road),now=Date.now();
 if(m.k==='ask'){if(pal(c)){put(c,'yes');return}if(S().out.some(o=>o.to===c&&o.k==='ask')){join(c,m);put(c,'yes');api.note(name(c)+' 也加了你，現在是好友了');api.redraw();return}
  if(asks.size<20){const old=asks.has(c);asks.set(c,Store.friend({c,...m}));if(!old)api.note(name(c)+' 想加你好友')}}
 else if(m.k==='yes'){if(S().out.some(o=>o.to===c&&o.k==='ask')&&join(c,m))api.note('和 '+name(c)+' 成為好友了')}
 else if(m.k==='no'){if(S().out.some(o=>o.to===c&&o.k==='ask')){drop(c,'ask');api.keep();api.note('對方這次沒有接受')}}
 else if(m.k==='bye'){S().friends=S().friends.filter(f=>f.c!==c);asks.delete(c);api.keep()}
 else if(m.k==='inv'){if(!pal(c)||typeof m.id!=='string'||!/^[a-z0-9]{6,20}$/.test(m.id))return;if(road<0||api.busy()||call||mine){Net.send(c,{k:'nah',id:m.id,b:1});return}
  call={c,id:m.id,road,laps:m.laps===1?1:0,even:!!m.even,look:Cars.word(...Object.values(Cars.read(m.look))),rig:m.rig===1?1:0,end:now+45000};ring()}
 else if(m.k==='go'){if(mine&&mine.c===c&&mine.id===m.id){const q=mine;hide();mine=null;begin(q,true,m)}else Net.send(c,{k:'off',id:m.id})}
 else if(m.k==='nah'){if(mine&&mine.c===c&&mine.id===m.id){mine=null;hide();api.note(name(c)+(m.b?' 正在忙，等一下再約':' 這次不比'))}}
 else if(m.k==='off'){if(call&&call.c===c&&call.id===m.id){call=null;hide();api.note(name(c)+' 取消了邀請')}else api.lost(m.id)}
 api.redraw()}

/* invitations: a card on top of everything, for both sides */
const what=q=>api.roads[q.road].name+'，'+(q.laps===1||api.roads[q.road].laps===1?'1 圈':api.roads[q.road].laps+' 圈')+(q.even?'，公平賽':'，改裝賽');
const hide=()=>{$('call').hidden=true;Lobby.veil()};
function show(title,c,text,...acts){const f=pal(c)||{};$('iT').textContent=title;$('iB').replaceChildren(h('div',{cls:'who2'},Art.face(f.a),h('div',{},h('b',{},name(c)),h('p',{},text))));$('iA').replaceChildren(...acts);$('call').hidden=false;Lobby.veil();$('iA').querySelector('button').focus()}
function ring(){const q=call;api.bell();show('挑戰',q.c,'邀你 1 對 1：'+what(q),h('button',{type:'button',cls:'go',on:()=>answer(true)},'接受'),h('button',{type:'button',cls:'alt',on:()=>answer(false)},'這次不要'));api.redraw()}
async function answer(yes){const q=call;if(!q)return;call=null;hide();if(!yes){Net.send(q.c,{k:'nah',id:q.id});return}
 const s=S();api.note('正在連線…');const ok=await Net.send(q.c,{k:'go',id:q.id,look:Cars.word(s.car,s.kit[s.car]),rig:s.rig});if(ok)begin(q,false,q);else api.note('對方離線了')}
async function invite(c,o){const s=S();if(mine||call)return;mine={c,id:Net.rnd().replace(/[^a-z0-9]/g,'').slice(0,12).padEnd(8,'0'),...o,end:Date.now()+45000};const q=mine;
 show('挑戰',c,what(q)+'。等對方接受…',h('button',{type:'button',cls:'alt',on:()=>{if(mine===q)mine=null;hide();Net.send(c,{k:'off',id:q.id})}},'取消邀請'));
 const ok=await Net.send(c,{k:'inv',id:q.id,road:api.roads[q.road].id,laps:q.laps,even:q.even?1:0,look:Cars.word(s.car,s.kit[s.car]),rig:s.rig});if(!ok&&mine===q){mine=null;hide();api.note('找不到 '+name(c)+'，可能離線了')}}
function begin(q,host,far){const f=pal(q.c)||{c:q.c,n:name(q.c),a:'h1',r:0};api.race({id:q.id,road:q.road,laps:q.laps,even:q.even,host,foe:{c:q.c,n:f.n,a:f.a,look:Cars.word(...Object.values(Cars.read(far.look))),rig:far.rig===1?1:0}})}
setInterval(()=>{if(!begun)return;const now=Date.now();if(call&&now>call.end){call=null;hide();api.redraw()}if(mine&&now>mine.end){const q=mine;mine=null;hide();Net.send(q.c,{k:'off',id:q.id});api.note(name(q.c)+' 沒有回應')}post()},3000);

/* ---------- the panel ---------- */
function add(v){v=String(v).toUpperCase().replace(/[^A-Z0-9]/g,'');
 if(!Store.CODE.test(v))return'代碼是 6 個英文或數字';if(v===S().id)return'這是你自己的代碼';if(pal(v))return'你們已經是好友了';
 if(asks.has(v)){yes(v);return''}put(v,'ask');return''}
const yes=c=>{if(join(c,asks.get(c)))put(c,'yes')};
const ENV=()=>Net.kind==='room'?'兩個人要同時開著這個網頁。朋友打不開時，請按 claude.ai 的「分享」，用電子郵件邀請他；只拿到公開連結的人不能連線。':'兩個人都開著遊戲就能連線。PeerJS 的公用伺服器幫忙牽線，之後兩邊直接連線，會傳代碼、名字、頭像、段位和車子的位置，對方的電腦也會知道你的網路位址。只加認識的人。';
const WHY={twice:'這個遊戲已經在另一個視窗開著，先關掉其中一個',load:'少了 peerjs.min.js，連不上好友',rtc:'這個瀏覽器不支援直接連線',room:'這裡連不上好友。請先登入 claude.ai，並請作者用電子郵件邀請你'};
function panel(b,f,u){
 const{tabs,tile,note,draw,arg,go,keep}=u,s=S(),on=Net.state==='on';start();
 if(arg.duel&&pal(arg.duel)){const c=arg.duel,q=arg.q??={road:api.road(),laps:1,even:true},r=api.roads[q.road],live=Net.who(c);
  b.append(h('p',{},'和 ',h('b',{},name(c)),' 1 對 1。兩台貨櫃車，兩台車，先到終點的贏。'),h('h3',{},'賽道'),h('div',{cls:'tiles three'},api.roads.map((t,i)=>tile({k:'t-'+i,now:q.road===i,on:()=>{q.road=i;draw()}},h('i',{cls:'pic road',css:`background-image:url(img/${t.id}.jpg)`}),t.name,(t.len/1000).toFixed(1)+' 公里'))),
   h('h3',{},'長度'),tabs([[1,'1 圈'],[0,'全程 '+r.laps+' 圈']].slice(0,r.laps>1?2:1),r.laps>1?q.laps:1,v=>{q.laps=v;draw()}),h('h3',{},'比法'),tabs([[1,'公平賽'],[0,'改裝賽']],q.even?1:0,v=>{q.even=!!v;draw()}),
   h('p',{cls:'hint'},q.even?'兩台車性能一樣，外觀照自己的，比技術。':'用自己的車和零件比，車庫裝了什麼都算。'),api.bottle(q.even));
  f.append(h('button',{type:'button',cls:'go',k:'send',disabled:!live||!!live.b,on:()=>invite(c,{road:q.road,laps:r.laps>1?q.laps:0,even:q.even})},!live?'對方不在線上':live.b?'對方比賽中':'送出邀請'));return}
 const msg=h('small',{role:'status'}),inp=h('input',{id:'palcode',k:'palcode',type:'text',maxlength:8,autocomplete:'off',autocapitalize:'characters',spellcheck:'false',placeholder:'6 個字的代碼',onkeydown:e=>{if(e.key==='Enter')ask()}}),ask=()=>{const t=add(inp.value);if(t)msg.textContent=t;else{inp.value='';draw();note('送出了，對方上線就會看到')}};
 inp.value=arg.text||'';inp.oninput=()=>arg.text=inp.value;
 b.append(h('div',{cls:'code'},h('span',{},'我的好友代碼'),h('b',{},s.id),h('button',{type:'button',cls:'alt',k:'copy',on:e=>{const t=e.currentTarget,ok=()=>{note('複製好了，傳給朋友吧')},no=()=>note('複製不了，請直接唸給朋友聽');try{navigator.clipboard.writeText(s.id).then(ok,no)}catch{no()}t.blur()}},Art.icon('copy'),'複製')),
  h('div',{cls:'add'},h('label',{for:'palcode'},'輸入朋友的代碼'),inp,h('button',{type:'button',cls:'go',k:'add',on:ask},'加好友'),msg),
  h('p',{cls:'hint'},Net.state==='none'?WHY[Net.why]||(Net.kind==='room'?WHY.room:'連不上好友，等一下再試'):Net.state==='on'?'已連線。'+ENV():'連線中…'));
 if(asks.size)b.append(h('h3',{},'想加你好友'),h('ul',{cls:'pals'},[...asks.values()].map(a=>h('li',{cls:'ask'},Art.face(a.a),h('div',{},h('span',{},a.n),h('small',{},a.c)),h('button',{type:'button',cls:'go',k:'y-'+a.c,on:()=>{yes(a.c);draw()}},'接受'),h('button',{type:'button',cls:'alt',k:'n-'+a.c,on:()=>{asks.delete(a.c);Net.send(a.c,{k:'no'});draw();Lobby.top()}},'不要')))));
 const list=[...s.friends].sort((x,y)=>(Net.who(y.c)?1:0)-(Net.who(x.c)?1:0)),wait=s.out.filter(o=>o.k==='ask');
 b.append(h('h3',{},'我的好友'),list.length?h('ul',{cls:'pals'},list.map(p=>{const w=Net.who(p.c),t=Store.tier(p.r);
   return arg.cut===p.c?h('li',{},Art.face(p.a),h('div',{},h('span',{},'刪掉 '+p.n+'？'),h('small',{},'要再加一次才能比賽')),h('button',{type:'button',cls:'alt',k:'cut',on:()=>{s.friends=s.friends.filter(q=>q.c!==p.c);arg.cut=null;put(p.c,'bye');draw()}},'刪除'),h('button',{type:'button',cls:'alt',k:'stay',on:()=>{arg.cut=null;draw()}},'留著')):
    h('li',{cls:w?'on':''},Art.face(p.a),h('div',{},h('span',{},p.n),h('small',{},h('i',{cls:'dot'}),(w?w.b?'比賽中':'在線上':'不在線上')+'，'+t.name+(p.w+p.l?'，'+p.w+' 勝 '+p.l+' 敗':''))),h('button',{type:'button',cls:w&&!w.b?'go':'alt',disabled:!w||!!w.b,k:'d-'+p.c,on:()=>go('friends',{duel:p.c})},'1 對 1'),h('button',{type:'button',cls:'alt x','aria-label':'刪掉 '+p.n,k:'x-'+p.c,on:()=>{arg.cut=p.c;draw()}},Art.icon('trash')))})):h('p',{},'還沒有好友。把代碼傳給朋友，或輸入朋友的代碼。'));
 if(wait.length)b.append(h('h3',{},'等對方同意'),h('ul',{cls:'rows'},wait.map(o=>h('li',{},h('span',{},name(o.to)),h('small',{},Net.who(o.to)?'在線上':'不在線上'),h('button',{type:'button',cls:'alt',k:'w-'+o.to,on:()=>{drop(o.to,'ask');keep();find();draw()}},'取消')))))}
function start(){if(begun)return;begun=true;Net.start({me,got,changed});const t=setInterval(()=>{if(Net.state==='on'){clearInterval(t);find()}},400)}
return{init(save,a){S=save;api=a;if(window.claude?.use||S().friends.length||S().out.length)start()},panel,invite,start,find,get calls(){return asks.size},hello:()=>{if(begun)Net.hello()},score(c,won){const f=pal(c);if(f){won?f.w++:f.l++;api.keep()}},busy(){call=null;mine=null;hide()}};
})();
