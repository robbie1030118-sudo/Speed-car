/* The lobby and everything that opens from it: record, events, shop, garage, friends, and the way to the start.
   It changes the save through store.js, tells the showroom what to show, and starts races through the functions game.js hands it. */
const Lobby=(()=>{
const $=i=>document.getElementById(i);
/* builds an element. Texts go in as text, never as markup: names also come from other people */
const h=(t,o={},...c)=>{const e=document.createElement(t);for(const[k,v]of Object.entries(o)){if(v==null||v===false)continue;if(k==='on')e.onclick=v;else if(k==='cls')e.className=v;else if(k==='k')e.dataset.k=v;else if(k==='css')e.style.cssText=v;else if(k.startsWith('on')||k==='value'||k==='disabled'||k==='checked')e[k]=v;else e.setAttribute(k,v===true?'':v)}e.append(...c.flat(3).filter(x=>x!=null&&x!==false));return e};
const num=n=>Math.round(n).toLocaleString('en-US'),coins=n=>h('span',{cls:'coin'},Art.icon('coin'),num(n)),TEN='一二三四五六七八九十';
let S,api,at='home',arg={},from=null,shut=null; // save, the game, view on show, its state, button that opened it

/* ---------- pictures of cars and parts: one sheet each ---------- */
const carPic=i=>h('i',{cls:'pic car',css:`background-position:${i%4*100/3}% ${Math.floor(i/4)*20}%`}),rigPic=i=>carPic(20+i),
 partPic=(k,i)=>h('i',{cls:'pic part',css:`background-position:${i*25}% ${'wreaj'.indexOf(k)*25}%`});
const coatPic=(i,car)=>{const p=Parts.COATS[i]||Cars.LIST[car].pal;return h('i',{cls:'pic coat',css:`background:linear-gradient(115deg,${p.a} 62%,${p.b} 62% 84%,${p.a} 84%)`})};
const facePic=id=>h('i',{cls:'pic mug'},Art.face(id));
/* picture and words for anything that can be given away */
const thing=g=>g.coins?[h('i',{cls:'pic ico1'},Art.icon('coin')),num(g.coins)+' 金幣']:g.nitro?[h('i',{cls:'pic ico1'},Art.icon('nitro')),'氮氣 '+g.nitro+' 瓶']:g.face?[facePic(g.face),Store.face(g.face).name+'頭像']:g.part?[g.part[0]==='c'?coatPic(+g.part[1],S.car):partPic(g.part[0],+g.part[1]),Store.PARTS[g.part[0]].n[+g.part[1]]]:g.tier!=null?[h('i',{cls:'pic ico1'},Art.badge(Store.tier(g.tier*3),false)),Store.TIERS[g.tier].name]:g.full!=null?[carPic(g.full),Cars.LIST[g.full].name+' 滿級']:g.car===-1?[h('i',{cls:'pic ico1'},Art.icon('garage')),'一台車']:[carPic(g.car),Cars.LIST[g.car].name];

/* ---------- small pieces ---------- */
const tabs=(list,now,f)=>h('div',{cls:'tabs',role:'group',css:`--n:${list.length>5?4:list.length}`},list.map(([k,t,n])=>h('button',{type:'button','aria-pressed':k===now?'true':'false',k:'tab-'+k,on:()=>f(k)},t,n?h('em',{},String(n)):null)));
const tile=(o,pic,name,note,mark)=>h('button',{type:'button',cls:'tile '+(o.cls||''),'aria-pressed':o.now?'true':'false',k:o.k,on:o.on},pic,h('span',{cls:'nm'},name),note&&h('small',{},note),mark);
const mark=(t,cls='')=>h('span',{cls:'mark '+cls},t);
const bars=(id,kit,was)=>h('dl',{cls:'bars'},Store.bars(id,kit).map(([n,v],i)=>{const a=was?Store.bars(id,was)[i][1]:v;return h('div',{},h('dt',{},n),h('dd',{},h('i',{css:`width:${Math.min(a,v)*100}%`}),v>a+.002&&h('i',{cls:'up',css:`left:${a*100}%;width:${(v-a)*100}%`}),v<a-.002&&h('i',{cls:'down',css:`left:${v*100}%;width:${(a-v)*100}%`})))}));
const kit=(c=S.car)=>S.kit[c]||{};
let noteT;const note=t=>{const n=$('note');n.textContent=t;n.hidden=false;clearTimeout(noteT);noteT=setTimeout(()=>n.hidden=true,2600)};
const keep=()=>{api.keep();top()};
const buy=(price,text,f,k='buy')=>S.coins>=price?h('button',{type:'button',cls:'go',k,on:()=>{if(f()){api.ding();keep();draw()}}},text,' ',coins(price)):h('button',{type:'button',cls:'go',disabled:true},'還差 ',coins(price-S.coins));
/* the switch "take a bottle of nitro along" */
function bottle(free){
 if(free)return h('p',{cls:'line'},Art.icon('nitro'),h('span',{},'兩邊各有一瓶免費氮氣'));
 if(!S.nitro)return h('div',{cls:'line'},Art.icon('nitro'),h('span',{},'沒有氮氣了'),S.coins>=Store.NITRO[0].price?h('button',{type:'button',cls:'alt',k:'nbuy',on:()=>{Store.buyNitro(S,0);S.take=true;api.ding();keep();draw()}},'買一瓶 ',coins(Store.NITRO[0].price)):h('small',{},'金幣不夠買一瓶'));
 return h('label',{cls:'line sw'},h('input',{type:'checkbox',id:'take',checked:S.take,onchange:e=>{S.take=e.target.checked;keep()}}),Art.icon('nitro'),h('span',{},'帶氮氣上場'),h('small',{},'剩 '+S.nitro+' 瓶，用了才扣'))}

/* what the sky may do in a race of n laps. Nobody can stop where there is only one */
const sky=(n,both)=>h('p',{cls:'line'},Art.icon('rain'),h('span',{},(both?'兩邊天氣一樣，可能會下雨。':'天氣會變，可能會下雨。')+(n>1?'路濕了要進站換雨胎':'下雨就先裝好雨胎再出發')));

/* ---------- the Google account ---------- */
/* the way in: the button of Google, or where Google lets nobody sign in, a link to the page where it does. The progress goes along in the address, so that has to be fresh */
function google(k,first){
 const g=Art.icon('google');if(Account.able)return h('button',{type:'button',cls:'g',k,on(){first?.();Account.login()}},g,h('span',{},{wait:'登入中…',bye:'登出中…'}[Account.st]||'使用 Google 帳號登入'));
 const a=h('a',{cls:'g',k,href:Account.WEB},g,h('span',{},'到網頁版用 Google 登入')),load=()=>{a.href=Account.WEB+'#bring='+api.pack()};load();a.onpointerdown=a.onfocus=load;return a}
function account(){
 const{st,err,user:u,able}=Account;
 if(st==='in'||st==='sync')return h('div',{cls:'acc'},Art.icon('google'),h('div',{},h('b',{},u.name||'Google 帳號'),u.mail&&h('small',{},u.mail),h('small',{cls:err?'bad':''},st==='sync'?'正在讀取雲端的進度…':err?'雲端連不上（'+err+'），進度先存在這台裝置，連上後會自動存':'進度存在雲端，換手機或電腦登入都能接著玩')),h('button',{type:'button',cls:'alt',k:'bye',on:Account.logout},'登出'));
 return h('div',{cls:'acc out'},h('div',{},h('b',{},able?'還沒登入':'Google 登入在網頁版'),h('small',{},able?'進度只存在這台裝置。登入後，換手機或電腦都能接著玩，也能加好友。':(window.claude?.use?'這裡的進度存在 claude.ai 帳號裡。':'這裡的進度只存在這個瀏覽器。')+'網頁版可以登入、加好友、1 對 1，車和金幣會一起搬過去。')),google('ga'))}

/* ---------- views: title, body, foot ---------- */
const VIEW={
me:{title:'戰績',draw(b){
 api.online(); // whoever gives their code away wants to be found
 const t=Store.tier(S.rank.n),s=S.stat,rows=[['出賽',num(s.race)+' 場'],['冠軍',num(s.win)+' 次'],['前三名',num(s.pod)+' 次'],['冠軍率',s.race-s.duel?Math.round(s.win/(s.race-s.duel)*100)+'%':'還沒有'],['排位賽',num(s.rrace)+' 場'],['1 對 1',s.duel?s.dwin+' 勝 '+(s.duel-s.dwin)+' 敗':'還沒比過'],['跑過',num(s.km/1000)+' 公里'],['甩尾',num(s.drift)+' 公尺']];
 b.append(h('div',{cls:'who'},h('button',{type:'button',cls:'mug',k:'mug','aria-label':'換頭像',on:()=>go('faces')},Art.face(S.face),h('span',{},'換頭像')),
  h('div',{},h('label',{for:'nick'},'名字'),h('input',{id:'nick',k:'nick',type:'text',value:S.name,maxlength:10,autocomplete:'off',spellcheck:'false',onchange:e=>{S.name=Store.nick(e.target.value);e.target.value=S.name;keep();api.hello()},onkeydown:e=>{if(e.key==='Enter')e.target.blur()}}),Net.KIND==='room'?h('p',{},'好友代碼 ',h('b',{},S.id)):Account.st==='in'&&h('p',{},'朋友搜尋這個名字就能找到你')),
  h('div',{cls:'tier',k:'up'},Art.badge(t),h('span',{cls:'ink'},t.name))),account(),
  h('dl',{cls:'facts'},rows.map(([a,v])=>h('div',{},h('dt',{},a),h('dd',{},v)))),
  h('h3',{},'各賽道最佳成績'),h('ul',{cls:'rows'},[...api.TRACKS,{id:'lm24h',name:'薩爾特 24 小時'}].map(r=>{const l=[0,1,2,'r'].map(d=>[d,api.best[r.id+d]]).filter(q=>q[1]).sort((x,y)=>x[1].t-y[1].t)[0];return h('li',{},h('span',{},r.name),l?[h('small',{},l[0]==='r'?'排位':api.DIFF[l[0]][0]),h('b',{},api.fmt(l[1].t))]:h('small',{},'還沒跑過'))})),
  ...(S.log.length?[h('h3',{},'最近的比賽'),h('ul',{cls:'rows'},S.log.map(l=>{const r=api.TRACKS.find(q=>q.id===l.r);return h('li',{},h('span',{},(r?r.name:'')+(l.w?' 對 '+l.w:'')),h('small',{},{free:'一般場',rank:'排位',duel:'1 對 1',long:'耐力賽'}[l.m]||''),h('b',{},l.m==='duel'?(l.p===1?'勝':'敗'):'第 '+l.p+' 名'))}))]:[]))}},

faces:{title:'頭像',up:'me',draw(b){
 const from={day:'活動中心每日領取',goal:'完成活動中心的挑戰',free:''};
 b.append(h('p',{},'點一個就換上。有鎖的要先拿到。'),h('div',{cls:'tiles four'},Store.FACES.map(f=>{const own=Store.has(S,f.id);return tile({k:'f-'+f.id,now:S.face===f.id,cls:own?'':'off',on:()=>{if(own){S.face=f.id;keep();api.hello();draw()}else if(f.from==='shop')go('shop',{tab:'face',pick:f.id});else note(from[f.from])}},facePic(f.id),f.name,own?null:f.from==='shop'?num(f.price)+' 金幣':f.from==='day'?'每日領取':'挑戰',own?null:h('span',{cls:'lock'},Art.icon('lock')))})))}},

event:{title:'活動中心',draw(b,f){
 const week=Store.week(S),can=Store.ready(S);
 b.append(h('p',{},'每天來領一樣，不用連續。領滿七天就送一台車。'),h('ol',{cls:'days'},week.map((d,i)=>{const[pic,name]=thing(d.g);return h('li',{k:'d-'+i,cls:d.st+(i===6?' big':'')},h('span',{cls:'ink'},'第'+TEN[i]+'天'),pic,h('span',{cls:'nm'},name),d.st==='got'?h('span',{cls:'lock ok'},Art.icon('check')):null)})),
  h('h3',{},'挑戰'),h('ul',{cls:'goals'},Store.GOALS.map(g=>{const[a,n]=g.has(S),got=S.got.includes(g.id),ok=Store.open(S,g),[pic,name]=thing(g.give);return h('li',{k:'q-'+g.id,cls:got?'got':''},pic,h('div',{},h('span',{},g.text),h('small',{},got?'已領取：'+name:name+'（'+num(Math.min(a,n))+' / '+num(n)+'）'),!got&&h('i',{cls:'track'},h('i',{css:`width:${Math.min(1,a/n)*100}%`}))),ok?h('button',{type:'button',cls:'go',k:'g-'+g.id,on:()=>{const r=Store.goal(S,g.id);if(r)won(r)}},'領取'):null)})));
 f.append(can?h('button',{type:'button',cls:'go',k:'claim',on:()=>{const r=Store.daily(S);if(r)won(r)}},'領取今天的獎品'):h('button',{type:'button',cls:'go',disabled:true},'今天領過了，明天再來'))}},

shop:{title:'商城',draw(b,f){
 const t=arg.tab||'car';b.append(tabs([['car','賽車'],['nitro','氮氣'],['part','零件'],['coat','烤漆'],['face','頭像']],t,k=>{arg={tab:k};draw(true)}));
 if(t==='car'){const i=arg.pick??=Store.CARS.map((c,i)=>i).filter(i=>!S.cars.includes(i)&&!Store.CARS[i].gift).sort((a,b)=>(Store.CARS[b].fresh||0)-(Store.CARS[a].fresh||0)||Store.CARS[a].price-Store.CARS[b].price)[0]??S.car;
  const row=(t,f)=>b.append(h('h3',{cls:'ink'},t),h('div',{cls:'tiles'},Store.CARS.map((c,i)=>({c,i})).filter(f).sort((a,b)=>(a.c.gift||0)-(b.c.gift||0)||a.c.price-b.c.price).map(({c,i})=>tile({k:'c-'+i,now:arg.pick===i,on:()=>{arg.pick=i;draw()}},carPic(i),Cars.LIST[i].name,null,S.cars.includes(i)?mark('已擁有','own'):c.gift?mark('第七天送','gift'):mark(coins(c.price))))));row('新車',q=>q.c.fresh);row('經典',q=>!q.c.fresh);
  carFoot(f,i)}
 else if(t==='nitro')b.append(h('div',{cls:'big1',k:'o-1'},h('i',{cls:'pic ico1'},Art.icon('nitro')),h('div',{},h('b',{},'你有 '+S.nitro+' 瓶'),h('p',{},'買一瓶有兩條全滿的氮氣。第一條用完，才會有第二條。'),h('p',{},'一場比賽最多用一瓶，路上不會有。比賽時按住 Shift（手機按「氮氣」）就加速。'))),
  h('div',{cls:'offers'},Store.NITRO.map((n,i)=>h('div',{k:'o-'+i},h('b',{},n.n+' 瓶'),i?h('small',{},'比單買省 '+(Store.NITRO[0].price*n.n-n.price)):null,buy(n.price,'購買',()=>Store.buyNitro(S,i)&&(note('買到 '+n.n+' 瓶氮氣'),true),'n-'+i)))));
 else if(t==='part'){b.append(h('p',{},'零件買一次，每台車都能裝。點一下先在車上看看。'));for(const k of'wreaj')b.append(h('h3',{cls:'ink'},Store.PARTS[k].name),h('div',{cls:'tiles four'},[1,2,3,4].map(i=>partTile(k,i))));partFoot(f)}
 else if(t==='coat'){b.append(h('div',{cls:'tiles four'},Parts.COATS.map((c,i)=>i?partTile('c',i):null)));partFoot(f)}
 else{const l=Store.FACES.filter(x=>x.from==='shop'),x=l.find(q=>q.id===arg.pick)||l[0];b.append(h('div',{cls:'tiles'},l.map(q=>tile({k:'f-'+q.id,now:x===q,on:()=>{arg.pick=q.id;draw()}},facePic(q.id),q.name,null,Store.has(S,q.id)?mark('已擁有','own'):mark(coins(q.price))))),h('p',{},'其他頭像在活動中心領。'));
  f.append(Store.has(S,x.id)?h('button',{type:'button',cls:'go',disabled:S.face===x.id,k:'buy',on:()=>{S.face=x.id;keep();api.hello();draw()}},S.face===x.id?'正在用這個':'換上'):buy(x.price,'購買',()=>{const ok=Store.buyFace(S,x.id);if(ok){S.face=x.id;api.hello()}return ok}))}}},

garage:{title:'車庫',draw(b,f){
 const k=arg.tab||'car';b.append(tabs([['car','賽車'],...Object.entries(Store.PARTS).map(([q,p])=>[q,p.name]),['rig','貨櫃車']],k,q=>{arg={tab:q};draw(true)}));
 if(k==='car'){ // first the cars that are there, then the others: locked, but they can be looked at and bought
  const see=seen(),rest=Store.CARS.map((c,i)=>i).filter(i=>!S.cars.includes(i)).sort((a,b)=>(Store.CARS[a].gift||0)-(Store.CARS[b].gift||0)||Store.CARS[a].price-Store.CARS[b].price);
  b.append(h('div',{cls:'tiles'},S.cars.map(i=>{const now=S.car===i,best=Store.full(S,i);return tile({k:'c-'+i,now:i===(see??S.car),on:()=>{S.car=i;arg.see=null;keep();draw()}},carPic(i),Cars.LIST[i].name,Store.CARS[i].kind,now||best?mark([now&&'出賽中',best&&'滿級'].filter(Boolean).join('，'),'own'):null)}),h('button',{type:'button',cls:'tile more',k:'more',on:()=>go('shop',{tab:'car'})},Art.icon('plus'),h('span',{cls:'nm'},'去商城買車'))));
  if(rest.length)b.append(h('h3',{},'還沒有的車'),h('div',{cls:'tiles'},rest.map(i=>tile({k:'c-'+i,now:see===i,cls:'off',on:()=>{arg.see=i;draw()}},carPic(i),Cars.LIST[i].name,null,[h('span',{cls:'lock'},Art.icon('lock')),Store.CARS[i].gift?mark('第七天送','gift'):mark(coins(Store.CARS[i].price))]))));
  if(see!=null)carFoot(f,see,kit(see));else f.append(h('div',{cls:'about'},h('b',{},Cars.LIST[S.car].name),h('small',{},'有裝的零件都算進去')),bars(S.car,kit()))}
 else if(k==='rig')b.append(h('p',{},'一台貨櫃車只載一台車。'),h('div',{cls:'tiles two'},Cars.RIGS.map((r,i)=>tile({k:'r-'+i,now:S.rig===i,on:()=>{S.rig=i;keep();draw()}},rigPic(i),r.name,null,S.rig===i?mark('使用中','own'):null))));
 else{b.append(h('p',{cls:'does'},Store.PARTS[k].does+'。買一次，每台車都能裝。'),h('div',{cls:'tiles '+(k==='c'?'four':'kit')},Store.PARTS[k].n.map((n,i)=>partTile(k,i))));partFoot(f)}}},

friends:{title:'好友',draw(b,f){api.friends(b,f,{h,tabs,tile,mark,note,keep,draw,go,Art,arg})}},

free:{title:'一般場',draw(b,f){
 const r=api.TRACKS[api.G.track],q=api.best[r.id+api.G.diff];
 b.append(h('h3',{},'賽道'),h('div',{cls:'tiles three'},api.TRACKS.map((t,i)=>tile({k:'t-'+i,now:api.G.track===i,on:()=>{api.G.track=i;api.save();draw()}},h('i',{cls:'pic road',css:`background-image:url(img/${t.id}.jpg)`}),t.name,(t.len/1000).toFixed(1)+' 公里 '+t.laps+' 圈'))),
  h('h3',{},'對手強度'),tabs(api.DIFF.map((d,i)=>[i,d[0]]),api.G.diff,i=>{api.G.diff=i;api.save();draw()}),bottle(),sky(r.laps),
  h('p',{cls:'hint'},q?'最佳成績 '+api.fmt(q.t)+'，最快單圈 '+api.fmt(q.l):'這條賽道還沒有紀錄，來當第一個。'));
 f.append(h('button',{type:'button',cls:'go',k:'start',on:()=>api.start({type:'free',road:api.G.track,level:api.DIFF[api.G.diff][1],k:api.DIFF[api.G.diff][2],laps:0,nitro:S.take&&S.nitro>0})},'出發'))}},

long:{title:'耐力賽',up:'mode',draw(b,f){ // the 24 hours: first the race that waits to go on, if there is one
 const r=api.TRACKS[api.DAY.road],n=api.DAY.laps,q=arg.fresh?null:api.long.get(),old=api.best[r.id+'24h'+api.G.diff],big=(a,t)=>h('div',{cls:'roadbig night'},h('small',{},a),h('b',{},r.name),h('span',{},t));
 if(q){const s=q.R,lap=Math.min(n,s.lap);b.append(big('利曼 24 小時，還沒跑完','第 '+lap+' 圈，一共 '+n+' 圈'),
   h('dl',{cls:'facts'},[['比賽裡的時間',api.clock(s.hour)],['名次','第 '+(1+s.cars.filter(o=>o.fin||o.d>s.d).length)+' 名'],['已經跑了',api.fmt(s.t)],['輪胎','剩 '+Math.round(s.ty*100)+'%'],['車',Cars.LIST[Cars.read(s.look).id].name],['對手',api.DIFF[q.race.diff]?.[0]||'']].map(([a,v])=>h('div',{},h('dt',{},a),h('dd',{},v)))),h('p',{cls:'hint'},'從停下來的地方接著跑。'));
  f.append(h('button',{type:'button',cls:'go',k:'start',on:()=>api.resume()},'接著跑'),h('button',{type:'button',cls:'alt',k:'fresh',on:()=>{arg={fresh:true};draw(true)}},'重新開始'));return}
 b.append(big('利曼 24 小時',Math.round(r.len*n/1000)+' 公里，'+n+' 圈'),h('ul',{cls:'rules one'},[['白天到黑夜','下午 4 點開到隔天下午 4 點'],['天氣','隨機下雨，路濕了要換雨胎'],['輪胎','一組大約跑 4 圈，要進站換'],['要多久','大約 20 到 45 分鐘，看你的車'],['中途離開','會存進度，可以接著跑']].map(([a,v])=>h('li',{},h('span',{},a),h('b',{},v)))),
  h('h3',{},'對手強度'),tabs(api.DIFF.map((d,i)=>[i,d[0]]),api.G.diff,i=>{api.G.diff=i;api.save();draw()}),bottle(),
  h('p',{cls:'hint'},arg.fresh&&api.long.get()?'按出發就從頭開始，上次的進度會不見。':old?'最佳成績 '+api.fmt(old.t)+'，最快單圈 '+api.fmt(old.l):'還沒有紀錄。跑完 10 圈，金幣很多！'));
 f.append(h('button',{type:'button',cls:'go',k:'start',on:()=>api.start({type:'long',road:api.DAY.road,level:api.DIFF[api.G.diff][1],k:api.DIFF[api.G.diff][2],diff:api.G.diff,laps:n,nitro:S.take&&S.nitro>0})},'出發'))}},

rank:{title:'排位',draw(b,f){
 const t=Store.tier(S.rank.n),r=api.TRACKS[drawn()],next=Store.TIERS[t.i+1];
 b.append(h('div',{cls:'tierbig'},h('span',{k:'up'},Art.badge(t)),h('div',{},h('b',{cls:'ink'},t.name),h('p',{},next?'再拿 '+(3-t.star)+' 顆星升上'+next.name:'最高段位，星星可以一直累積'))),
  h('div',{cls:'ladder',role:'group','aria-label':'全部的段位'},Store.TIERS.map((q,i)=>h('button',{type:'button',cls:i===t.i?'now':i>t.i?'off':'',k:'tier-'+i,on:()=>note(i===t.i?'你現在是'+q.name:i<t.i?'你已經比'+q.name+'高了':'再拿 '+(i*3-S.rank.n)+' 顆星就是'+q.name)},Art.badge(Store.tier(i*3),false),h('span',{},q.name)))),
  h('div',{cls:'roadbig',css:`background-image:url(img/${r.id}.jpg)`},h('small',{},'系統抽到的賽道'),h('b',{},r.name),h('span',{},(r.len/1000).toFixed(1)+' 公里，'+r.laps+' 圈')),
  h('ul',{cls:'rules'},[['第 1 名','+2 星'],['第 2、3 名','+1 星'],['第 4、5 名','不變'],['第 6 名以後',S.rank.n<3?'不扣星':'-1 星']].map(([a,v])=>h('li',{},h('span',{},a),h('b',{},v)))),
  bottle(),sky(r.laps),h('p',{cls:'hint'},'對手是電腦車手，段位越高越快。中途離開算最後一名。'));
 f.append(h('button',{type:'button',cls:'go',k:'start',on:()=>api.start({type:'rank',road:drawn(),level:t.level,k:1.2,laps:0,nitro:S.take&&S.nitro>0})},'出發'))}}
};
let road=null;const drawn=()=>road??=(()=>{const last=S.log.find(l=>l.m==='rank')?.r,l=api.TRACKS.map((t,i)=>i).filter(i=>api.TRACKS[i].id!==last);return l[Math.floor(Math.random()*l.length)]})(); // circuit of the next ranked race

/* ---------- cars and parts, in the garage and in the shop ---------- */
function carFoot(f,i,k={}){
 const c=Store.CARS[i],own=S.cars.includes(i);f.append(h('div',{cls:'about'},h('b',{},Cars.LIST[i].name),h('small',{},c.kind)),bars(i,k),own?h('button',{type:'button',cls:S.car===i?'alt':'go',disabled:S.car===i,k:'buy',on:()=>{S.car=i;keep();draw()}},S.car===i?'正在開這台':'開這台'):
  c.gift?h('button',{type:'button',cls:'go',k:'buy',on:()=>go('event')},'去活動中心領'):buy(c.price,'購買',()=>{const ok=Store.buyCar(S,i);if(ok){S.car=i;note(Cars.LIST[i].name+' 是你的了')}return ok}))}
const picked=()=>arg.try||null; // [part, level] only looked at, not owned
const seen=()=>at==='garage'&&arg.see!=null&&arg.see!==S.car?arg.see:null; // the same for a car of the garage
function partTile(k,i){
 const own=Store.owns(S,k,i),on=(kit()[k]||0)===i,p=picked(),now=p?p[0]===k&&p[1]===i:on&&(at==='garage'||i>0);
 return tile({k:k+i,now,on:()=>{if(own){Store.fit(S,k,i);arg.try=null;arg.last=k;api.click();keep()}else{arg.try=[k,i];arg.last=k}draw()}},k==='c'?coatPic(i,S.car):partPic(k,i),i?Store.PARTS[k].n[i]:'原廠',k==='c'?null:i?Store.PARTS[k].say(i):'沒有加成',own?(on?mark('裝備中','own'):i?mark('已擁有','own'):null):mark(coins(Store.cost(k,i))))}
function partFoot(f){
 const p=picked(),k0=kit();
 if(!p){f.append(h('div',{cls:'about'},h('b',{},Cars.LIST[S.car].name),h('small',{},'有裝的零件都算進去')),bars(S.car,k0));return}
 const[k,i]=p;f.append(h('div',{cls:'about'},h('b',{},Store.PARTS[k].n[i]),h('small',{},Store.PARTS[k].say(i))),bars(S.car,{...k0,[k]:i},k0),buy(Store.cost(k,i),'購買並裝上',()=>{const ok=Store.buyPart(S,k,i)&&Store.fit(S,k,i);if(ok){arg.try=null;arg.last=k;note('裝上了：'+Store.PARTS[k].n[i])}return ok}))}

/* ---------- something was won ---------- */
function won(g){
 keep();api.fanfare();const[pic,name]=thing(g),box=$('gift'),acts=$('gA'),car=g.car??g.full;$('gP').replaceChildren(pic);$('gP').className=car!=null?'wide':'';$('gN').textContent=name;
 const close=()=>{box.hidden=true;veil();draw();focus()},use=car!=null?car!==S.car&&['開這台',()=>{S.car=car}]:g.face?['換上',()=>{S.face=g.face;api.hello()}]:g.part?['裝上',()=>Store.fit(S,g.part[0],+g.part[1])]:null;
 acts.replaceChildren(use?h('button',{type:'button',cls:'go',on:()=>{use[1]();keep();close()}},use[0]):'',h('button',{type:'button',cls:use?'alt':'go',on:close},use?'先收著':'收下'));
 shut=close;draw();box.hidden=false;veil();acts.querySelector('button').focus()}
const veil=()=>{$('veil').hidden=$('gift').hidden&&$('call').hidden}; // behind a card that wants an answer

/* ---------- the trick: hold what you do not have for ten seconds, and it is yours ---------- */
const HOLD=10,view=()=>at+' '+(arg.tab||'');
let press=null,spent=0; // press = {g: what is wanted, v: view, id: pointer, x, y: where, t: since when, left: seconds on show, tick: timer}, spent = its time is over: letting go must not push a button of the card
/* what lies under the finger, as a gift: something of the lists, the coins or the bottles of the lobby, or the car on the stage. A car of the garage that is there already gets the best parts */
function aim(e){
 const el=e.target.closest('[data-k],#purse,#stage'),k=el?.dataset.k||'',own=at==='garage',t=arg.tab||'car',n=+k.slice(2),car=i=>i==null?null:own&&S.cars.includes(i)?{full:i}:{car:i};
 if(el?.id==='purse')return e.clientX<$('pC').getBoundingClientRect().right+5?{coins:1e5}:{nitro:10};
 if(at==='me'||at==='rank')return k==='up'?{tier:Store.tier(S.rank.n).i+1}:/^tier-\d$/.test(k)?{tier:+k.slice(5)}:null;
 if(at==='event'){const d=k[0]==='d'?Store.week(S)[n]:k[0]==='q'&&!S.got.includes(k.slice(2))&&{g:Store.GOALS.find(g=>g.id===k.slice(2))?.give};return d&&d.st!=='got'?d.g:null}
 if(at==='faces')return/^f-/.test(k)?{face:k.slice(2)}:null;if(!own&&at!=='shop')return null;
 if(el?.id==='stage')return picked()?{part:picked().join('')}:own?t==='rig'?null:car(seen()??S.car):t==='car'?car(arg.pick):null;
 return/^c-\d+$/.test(k)?car(n):/^[wreajc]\d$/.test(k)?{part:k}:/^f-/.test(k)?{face:k.slice(2)}:/^[no]-\d$/.test(k)?{nitro:Store.NITRO[n].n}:null}
function drop(){if(press)clearInterval(press.tick);press=null;$('hold').hidden=true}
function hold(e){if(press||e.button)return;const g=aim(e);if(g&&Store.lacks(S,g))press={g,v:view(),id:e.pointerId,x:e.clientX,y:e.clientY,t:performance.now(),left:0,tick:setInterval(held,100)}}
function held(){
 const p=press,s=(performance.now()-p.t)/1000,left=Math.ceil(HOLD-s),e=$('hold');if(p.v!==view()||api.G.mode!=='menu'||!$('gift').hidden||!$('call').hidden)return drop();
 if(s>=HOLD){drop();const g=Store.trick(S,p.g);if(g){spent=1;if((g.car??g.full)!=null)arg.pick=arg.see=g.car??g.full;if(g.part){arg.try=null;arg.last=g.part[0]}if(g.tier!=null)api.hello();won(g)}return}
 if(s<1||left===p.left)return e.style.setProperty('--p',s/HOLD);
 p.left=left;e.firstChild.textContent=left;e.style.cssText=`--p:${s/HOLD};left:${Math.min(innerWidth-58,Math.max(58,p.x))}px;top:${p.y<146?p.y+186:p.y}px`;e.hidden=false;if(left<=5)api.click()} // the ring is above the finger, or below it at the upper edge

/* ---------- moving between views ---------- */
function top(){ // plate, purse and dots
 const t=Store.tier(S.rank.n);$('meF').replaceChildren(Art.face(S.face));$('meN').textContent=S.name;$('meT').replaceChildren(h('i',{cls:'gem',css:'background:'+t.color}),t.name+' '+t.star+' 星',...(Account.st==='in'?[Art.icon('cloud',Account.err?'bad':'')]:[]));
 const a=Account.st,out=a!=='in'&&a!=='sync',q=out?a:'';document.body.classList.toggle('guest',out);if($('gin').dataset.st!==q){$('gin').dataset.st=q;$('gin').replaceChildren(...(out?[google('gin')]:[]))}
 $('pC').textContent=num(S.coins);$('pB2').textContent=S.nitro;
 const n=Store.waiting(S),c=api.calls?.()||0;for(const[i,v]of[['dE',n],['dF',c]]){$(i).hidden=!v;$(i).textContent=v}
 $('cN').textContent=Cars.LIST[S.car].name;$('cK').textContent=Store.CARS[S.car].kind}
function draw(head){
 if(api.G.mode!=='menu')return;top();const v=VIEW[at];if(!v)return;const b=$('body'),f=$('foot'),y=head===true?0:b.scrollTop,e=document.activeElement,k=e?.dataset?.k,c=e?.tagName==='INPUT'&&e.type==='text'?[e.selectionStart,e.selectionEnd]:null;
 b.replaceChildren();f.replaceChildren();v.draw(b,f);f.hidden=!f.childNodes.length;b.scrollTop=y;
 if(k&&document.activeElement===document.body){const n=document.querySelector(`#panel [data-k="${CSS.escape(k)}"]`)||$('back');n.focus({preventScroll:true});if(c&&n.type==='text')n.setSelectionRange(...c)}}
function go(to,a={},keepFrom){
 if(!keepFrom&&at==='home')from=document.activeElement?.id||null;at=to;arg=a;if(to==='mode'){const q=api.long.get();$('mL').textContent=q?'還沒跑完：第 '+Math.min(api.DAY.laps,q.R.lap)+' 圈，'+api.clock(q.R.hour)+'。點進來接著跑':'利曼 24 小時：跑 '+api.DAY.laps+' 圈，從白天開到隔天'}if(to==='mode')$('mode').style.setProperty('--hall',`url(img/hall-${api.TRACKS[api.G.track].id}.webp)`);const v=VIEW[to];
 $('home').hidden=to!=='home';$('mode').hidden=to!=='mode';$('panel').hidden=!v;$('tag').hidden=to!=='home';document.body.dataset.at=to;
 if(v){$('pT').textContent=v.title;$('panel').className=to;draw(true);focus()}else if(to==='mode')$('mFree').focus({preventScroll:true});else{top();if(from)$(from)?.focus({preventScroll:true})}
 api.look?.()}
const focus=()=>$('back').focus({preventScroll:true});
function back(){ // one step back; false when there is none
 if(!$('gift').hidden){shut?.();return true}
 if(at==='home')return false;const v=VIEW[at];go(v?.up||(at==='free'||at==='rank'?'mode':'home'),{},true);return true}

/* ---------- what the showroom shows ---------- */
const AIM={w:{f:[-1.75,.86,0],yaw:2.45,fit:4.3,pitch:.2},r:{f:[1.3,.42,0],yaw:-.42,fit:3.3,pitch:.1},a:{yaw:-.5,fit:5.6,pitch:.15},j:{f:[-2,.6,0],yaw:2.15,fit:3.6,pitch:.15}};
function scene(){
 const base={look:Cars.word(S.car,kit()),hall:at==='rank'?drawn():at==='long'?api.DAY.road:api.G.track,f:[0,.42,0],yaw:-.72,fit:6.1,pitch:.085,turn:true};
 if(at==='event')return{...base,look:String(S.day.n<7?8:S.car)};
 if(at==='shop'&&(arg.tab||'car')==='car')return{...base,look:arg.pick===S.car?base.look:String(arg.pick??S.car)};
 const see=seen();if(see!=null)return{...base,look:Cars.word(see,kit(see))};
 if(at==='garage'&&arg.tab==='rig')return{...base,look:'rig'+S.rig,fit:14.2,y:1.9};
 if(at==='garage'||at==='shop'){const p=picked(),k=p?p[0]:at==='garage'?arg.tab:arg.last,look=p?Cars.word(S.car,{...kit(),[p[0]]:p[1]}):base.look;
  if(k==='e'){const x=Cars.LIST[S.car].spec.eng;return{...base,look,f:[x,.8,0],yaw:x>0?-.72:2.25,fit:4,pitch:.4,turn:false}}
  return{...base,look,...(AIM[k]?{...AIM[k],turn:false}:{})}}
 return base}
/* part of the screen that is free for the car: x, y, width, height */
function room(W,H){
 if(at==='home'||at==='mode'){const low=H<=520;return W<500||W<=620&&H>400?{x:0,y:150,w:W,h:H-330}:{x:W*.12,y:low?20:60,w:W*.76,h:H-(low?70:190)}}
 const r=$('panel').getBoundingClientRect();return r.width>W*.9?{x:0,y:58,w:W,h:Math.max(90,r.top-58)}:{x:0,y:70,w:r.left,h:H-90}}

function init(save,a){
 S=save;api=a;
 const ic={bEvent:'event',bShop:'shop',bGarage:'garage',bFriends:'friends'};for(const i in ic){$(i).prepend(Art.icon(ic[i]));$(i).onclick=()=>go(ic[i])}
 $('me').onclick=()=>go('me');$('purse').onclick=()=>go('shop',{tab:'nitro'});$('pC').before(Art.icon('coin'));$('pB2').before(Art.icon('nitro'));$('back').prepend(Art.icon('back'));$('back').onclick=back;$('mBack').prepend(Art.icon('back'));$('mBack').onclick=back;
 $('bStart').onclick=()=>{api.click();go('mode')};$('mFree').onclick=()=>{api.click();go('free')};$('mRank').onclick=()=>{api.click();go('rank')};$('mLong').onclick=()=>{api.click();go('long')};
 const b=$('body'),mine=f=>e=>{if(press&&e.pointerId===press.id)f(e)};b.addEventListener('pointerdown',hold);$('purse').addEventListener('pointerdown',hold);
 addEventListener('pointermove',mine(e=>{if(!e.buttons||Math.hypot(e.clientX-press.x,e.clientY-press.y)>60)drop()}));for(const t of['pointerup','pointercancel'])addEventListener(t,mine(drop));addEventListener('blur',drop);document.addEventListener('visibilitychange',drop);
 b.addEventListener('touchmove',e=>{if(press&&e.cancelable&&performance.now()-press.t>400)e.preventDefault()},{passive:false});addEventListener('contextmenu',e=>{if(press)e.preventDefault()}); // a finger never lies quite still: the list must not run away under it
 addEventListener('pointerdown',()=>spent=0,true);addEventListener('click',e=>{if(spent&&e.detail){spent=0;e.stopPropagation()}},true);
 top()}
return{init,go,back,draw,top,hold,note,veil,bottle,sky,google,scene,room,h,get at(){return at},get arg(){return arg},renew(s){S=s;top();if(VIEW[at])draw()},raced(){road=null}};
})();
