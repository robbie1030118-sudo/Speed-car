/* What the player owns, what things cost and what they do. Nothing in here draws or touches the page, so it can be tested on its own.
   s = the save: one plain object. Coins come from racing only, there is no real money in this game. */
const Store=(()=>{
const clamp=(v,a,b)=>v<a?a:v>b?b:v,whole=(v,a,b,d=a)=>Number.isFinite(v)?clamp(Math.round(v),a,b):d;

/* ---------- catalogue ---------- */
/* cars, compared with the first one in per cent: v = top speed, a = pick-up, g = grip in bends, h = how little a bump costs. fresh = shown first in the shop, max = the display never goes beyond it, in km/h */
const CARS=[
 {price:0,v:0,a:0,g:0,h:0,kind:'耐力原型車，鯊魚鰭'},
 {price:8800,v:2,a:3,g:3,h:0,kind:'耐力原型車，貫穿尾燈'},
 {price:12000,v:3.5,a:5,g:2,h:0,kind:'賽道限定超跑'},
 {price:4500,v:.5,a:6,g:1,h:5,kind:'GT 賽車，鵝頸尾翼'},
 {price:9800,v:2,a:10,g:1,h:5,kind:'限量超跑，鏡面銀'},
 {price:3000,v:0,a:2,g:2,h:10,kind:'GT 賽車，斜紋塗裝'},
 {price:6000,v:1,a:1,g:4,h:10,kind:'GT 賽車，長車頭'},
 {price:5200,v:1,a:1,g:1,h:20,kind:'GT 賽車，高尾翼'},
 {price:0,gift:1,v:3,a:6,g:4,h:15,kind:'龍鱗超跑，只送不賣'},
 {price:13500,fresh:1,v:4,a:5,g:2,h:5,kind:'古銅超跑，環車燈帶'},
 {price:7600,fresh:1,v:1.5,a:5,g:3,h:5,kind:'白藍超跑，六角光環燈'},
 {price:14500,fresh:1,v:3,a:8,g:4,h:5,kind:'冰藍超跑，直立光劍燈'},
 {price:6800,fresh:1,v:1,a:6,g:3,h:5,kind:'亮黃超跑，虎爪尾燈'},
 {price:11000,fresh:1,v:1.5,a:5,g:6,h:5,kind:'賽道版，六角鱗片塗裝'},
 {price:18000,fresh:1,v:4.5,a:9,g:3,h:0,kind:'玫瑰金超跑，交叉光刃'},
 {price:16000,fresh:1,v:186,a:180,g:5,h:5,max:650,kind:'極速 650，玻璃圓頂座艙'},
 {price:20000,fresh:1,v:5,a:8,g:5,h:5,kind:'限量超跑，紅線魚鰭'},
 {price:12800,fresh:1,v:3.5,a:8,g:3,h:0,kind:'敞篷超跑，雙防滾架'},
 {price:10200,fresh:1,v:3,a:6,g:3,h:5,kind:'亮紫超跑，閃電尾燈'},
 {price:8900,fresh:1,v:2,a:5,g:5,h:5,kind:'紅黑超跑，蓮瓣尾燈'}];
/* parts: bought once, then they fit every car. n = names of levels 1 to 4 */
const LEVEL=[0,600,1400,2800,5000];
const PARTS={
 w:{name:'尾翼',does:'過彎更穩',n:['','碳纖鴨尾','GT 高尾翼','雙層尾翼','雷電尾翼'],say:i=>'過彎抓地 +'+[0,2,4,6,8][i]+'%'},
 r:{name:'車輪',does:'輪胎更耐磨',n:['','銀星五爪','金網輪框','渦輪輪框','光環輪框'],say:i=>'磨損 -'+[0,12,24,36,48][i]+'%，加速 +'+[0,2,3,4,6][i]+'%'},
 e:{name:'引擎',does:'跑得更快',n:['','碳纖進氣口','八喉進氣','機械增壓','電漿核心'],say:i=>'極速 +'+i+'%，加速 +'+[0,2,4,6,9][i]+'%'},
 a:{name:'鋼板',does:'撞到損失更少',n:['','側裙鋼板','防撞鋼架','警示裝甲','熾紋裝甲'],say:i=>'碰撞減速 -'+i*15+'%'},
 j:{name:'推進器',does:'氮氣更強更久',n:['','雙管推進器','四管推進器','火箭推進器','離子推進器'],say:i=>'氮氣極速 +'+i*2+'%，時間 +'+i*5+'%'},
 c:{name:'烤漆',does:'換顏色',n:['','烈焰紅','海洋藍','賽道綠','活力橘','霓虹紫','消光黑','櫻花粉','黃金'],say:()=>'只換外觀'}};
const COAT=[0,300,300,300,300,500,500,500,1500];
const cost=(k,i)=>k==='c'?COAT[i]:LEVEL[i];
const NITRO=[{n:1,price:200},{n:5,price:900}];
/* faces: from = where they come from */
const FACES=[['h1','赤焰頭盔'],['h2','海藍頭盔'],['h3','夜戰頭盔'],['h4','旭日頭盔'],['fox','狐狸'],['cat','貓咪'],
 ['tiger','老虎','day'],['panda','熊貓','day'],['wolf','野狼','goal'],['panther','黑豹','goal'],['eagle','老鷹','goal'],['robot','機器人','goal'],['dragon','青龍','goal'],
 ['bull','蠻牛','shop',1200],['shark','鯊魚','shop',1200],['gold','黃金頭盔','shop',3000]].map(([id,name,from='free',price=0])=>({id,name,from,price}));
const face=id=>FACES.find(f=>f.id===id);

/* ---------- seven days: one thing a day, the car on the seventh. Days need not follow each other ---------- */
const DAYS=[{coins:500},{nitro:2},{face:'tiger'},{part:'r2'},{coins:1000},{face:'panda'},{car:8}];
const MORE=[{coins:500},{nitro:2},{coins:800},{nitro:2},{coins:1000},{nitro:3},{car:-1}]; // every later round
/* what day i (0 to 6) gives this player: things already owned turn into coins */
function gift(s,i){
 const g={...(s.day.n<7?DAYS:MORE)[i]};
 if(g.car===-1){const rest=CARS.map((c,k)=>k).filter(k=>!s.cars.includes(k)).sort((a,b)=>CARS[a].price-CARS[b].price);return rest.length?{car:rest[0]}:{coins:3000}}
 if(g.car!=null&&s.cars.includes(g.car)&&s.day.n<7)return{coins:3000};
 if(g.part&&s.parts.includes(g.part))return{coins:cost(g.part[0],+g.part[1])};
 if(g.face&&s.faces.includes(g.face))return{coins:800};
 return g}
const today=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const ready=(s,t=today())=>s.day.last!==t; // is there something to fetch today
function give(s,g){
 if(g.coins)s.coins+=g.coins;if(g.nitro)s.nitro+=g.nitro;
 if(g.face&&!s.faces.includes(g.face))s.faces.push(g.face);if(g.part&&!s.parts.includes(g.part))s.parts.push(g.part);if(g.car!=null&&!s.cars.includes(g.car))s.cars.push(g.car);return g}
/* the seven days as shown: got, now (can be fetched today) or next */
function week(s,t=today()){const can=ready(s,t),n=s.day.n,done=can?n%7:n%7||(n?7:0),table=(can?n:n-1)<7?DAYS:MORE;return table.map((g,i)=>i<done?{g,st:'got'}:{g:gift(s,i),st:i===done&&can?'now':'next'})}
function daily(s,t=today()){if(!ready(s,t))return null;const g=gift(s,s.day.n%7);s.day.n++;s.day.last=t;return give(s,g)}

/* ---------- goals: each can be fetched once ---------- */
const GOALS=[
 {id:'race1',text:'跑完第一場比賽',has:s=>[s.stat.race,1],give:{coins:300}},
 {id:'win1',text:'第一次拿到冠軍',has:s=>[s.stat.win,1],give:{nitro:2}},
 {id:'drift',text:'甩尾累積 2,000 公尺',has:s=>[s.stat.drift,2000],give:{face:'wolf'}},
 {id:'silver',text:'排位升上白銀',has:s=>[s.rank.best,3],give:{face:'eagle'}},
 {id:'friend',text:'加到第一個好友',has:s=>[s.friends.length,1],give:{coins:500}},
 {id:'duel',text:'跑完第一場 1 對 1',has:s=>[s.stat.duel,1],give:{face:'robot'}},
 {id:'win10',text:'拿到 10 次冠軍',has:s=>[s.stat.win,10],give:{face:'panther'}},
 {id:'six',text:'六條賽道都跑過',has:s=>[s.stat.roads.length,6],give:{coins:1500}},
 {id:'day',text:'跑完 24 小時耐力賽',has:s=>[s.stat.day,1],give:{coins:2000}},
 {id:'diamond',text:'排位升上鑽石',has:s=>[s.rank.best,12],give:{face:'dragon'}}];
const open=(s,g)=>!s.got.includes(g.id)&&g.has(s)[0]>=g.has(s)[1];
function goal(s,id){const g=GOALS.find(g=>g.id===id);if(!g||!open(s,g))return null;s.got.push(id);return give(s,{...g.give})}
const waiting=(s,t)=>(ready(s,t)?1:0)+GOALS.filter(g=>open(s,g)).length; // things to fetch right now

/* ---------- ranked races: stars add up, three of them make a tier ---------- */
const TIERS=[['青銅','#b5713a',.84],['白銀','#c9d2d9',.89],['黃金','#f0bf3c',.93],['白金','#7fd6d0',.965],['鑽石','#6fa8ff',1],['車神','#ff4b3a',1.04]].map(([name,color,level])=>({name,color,level}));
const tier=n=>{const i=Math.min(5,Math.floor(n/3));return{i,...TIERS[i],star:n-i*3,of:i<5?3:0,level:i<5?TIERS[i].level+(n%3)*.01:Math.min(1.09,1.04+(n-15)*.005)}};
const STARS=[2,1,1,0,0,-1,-1,-1]; // by place
function ranked(s,place){const a=s.rank.n,d=STARS[place-1]??-1;s.rank.n=Math.max(a<3?0:d<0?Math.min(a,a+d):0,a+d);if(a<3)s.rank.n=Math.max(a,s.rank.n);s.rank.best=Math.max(s.rank.best,s.rank.n);return s.rank.n-a}

/* ---------- money for a race ---------- */
const PAY=[1000,760,600,480,400,340,300,260];
/* km = length of the race, k = factor of the difficulty, drift = metres slid, rec = new personal best, base = prize of a race of two, whole = the 24 hours: paid for every kilometre, and a fifth more */
function wage({place=1,km,k=1,drift=0,rec=false,whole=false,base=PAY[clamp(place,1,8)-1]}){const far=whole?km/14*1.2:clamp(km/14,.7,1.6),a=Math.round(base*far*k/10)*10,b=Math.min(250,Math.round(drift/50)*10),c=rec?100:0;return{place:a,drift:b,rec:c,all:a+b+c}}

/* ---------- what a car does on the road with its parts ---------- */
function perf(id,kit={}){const c=CARS[id]||CARS[0],{w=0,r=0,e=0,a=0,j=0}=kit,pc=v=>1+v/100;
 return{v:pc(c.v+e),a:pc(c.a+[0,2,3,4,6][r]+[0,2,4,6,9][e]),g:pc(c.g+w*2),hit:(1-c.h/100)*(1-a*.15),wear:1-r*.12,boost:.25+j*.02,burn:3.4*(1+j*.05),cap:(c.max||3000)/300}}
/* in a fair race every car is as good as the first one, and parts do not count. Only a car with a top speed of its own keeps what it can do */
const EVEN=perf(0),even=id=>CARS[id]?.max?perf(id):EVEN;
/* bars of the car card, 0 to 1 */
const bars=(id,kit)=>{const p=perf(id,kit);return[['極速',(p.v-.94)/.15],['加速',(p.a-.8)/.48],['過彎',(p.g-.9)/.25],['耐撞',1-p.hit*.86],['氮氣',(p.boost*p.burn-.5)/.9]].map(([n,v])=>[n,clamp(v,.05,1)])};

/* ---------- the save ---------- */
const ABC='ABCDEFGHJKMNPQRSTUVWXYZ23456789',CODE=/^[A-HJKMNP-Z2-9]{6}$/, // no letters that look like digits
 UID=/^[A-Za-z0-9]{20,40}$/,known=c=>CODE.test(c)||UID.test(c); // a player is known by their Google account on the web page, by their code on claude.ai
const code=()=>{const a=new Uint32Array(6);crypto.getRandomValues(a);return[...a].map(v=>ABC[v%ABC.length]).join('')};
/* names come from people, also from other people: short, one line, no invisible characters */
const nick=(v,d='車手')=>([...(typeof v==='string'?v:'').normalize('NFC').replace(/[\p{C}\p{Zl}\p{Zp}]/gu,'').replace(/\s+/gu,' ').trim()].slice(0,10).join('').trim()||d);
/* a name as the search sees it, and all pieces of it: whoever types one of them finds the player */
const plain=v=>String(v??'').normalize('NFKC').trim().toLowerCase().slice(0,16),pieces=v=>{const c=[...plain(v)],o=new Set();for(let i=0;i<c.length;i++)for(let j=i+1;j<=c.length;j++)o.add(c.slice(i,j).join(''));return[...o].slice(0,160)};
const fresh=()=>({v:1,at:0,id:code(),name:'車手',face:'h1',faces:[],coins:1200,nitro:2,cars:[0],car:0,rig:0,parts:[],kit:{},day:{n:0,last:''},got:[],rank:{n:0,best:0},
 stat:{race:0,win:0,pod:0,km:0,drift:0,rrace:0,rwin:0,duel:0,dwin:0,day:0,roads:[]},log:[],friends:[],out:[],take:true});
const MOST={coins:9999999,nitro:999}; // more than this nobody can own
const obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{},arr=v=>Array.isArray(v)?v:[],uniq=a=>[...new Set(a)];
const friend=f=>known(obj(f).c)?{c:f.c,n:nick(f.n),a:face(f.a)?f.a:'h1',r:whole(f.r,0,999),w:whole(f.w,0,9999),l:whole(f.l,0,9999)}:null;
/* a save from disk, from the account or from an older version becomes a whole one. Fields this version does not know are kept */
function mend(raw){
 const d=fresh(),s={...d,...obj(raw)};
 s.v=1;s.at=whole(s.at,0,9e15);if(!CODE.test(s.id))s.id=d.id;s.name=nick(s.name);s.coins=whole(s.coins,0,MOST.coins);s.nitro=whole(s.nitro,0,MOST.nitro);
 {const all=uniq([...arr(s.cars),...arr(s.newer)].filter(i=>Number.isInteger(i)&&i>=0&&i<99));s.cars=uniq([0,...all.filter(i=>CARS[i])]);s.newer=all.filter(i=>!CARS[i]);if(!s.newer.length)delete s.newer} // newer = cars of a later version: they wait here
 if(!s.cars.includes(s.car))s.car=s.cars.at(-1);s.rig=whole(s.rig,0,1);
 const own=p=>/^[wreajc]\d$/.test(p)&&+p[1]>0&&PARTS[p[0]].n[+p[1]];s.parts=uniq(arr(s.parts).filter(own));
 const kits={};for(const[i,k]of Object.entries(obj(s.kit)))if(CARS[i]||s.newer?.includes(+i)){const q={};for(const x in PARTS)if(s.parts.includes(x+obj(k)[x]))q[x]=+k[x];kits[i]=q}s.kit=kits;
 s.faces=uniq(arr(s.faces).filter(i=>face(i)&&face(i).from!=='free'));if(!has(s,s.face))s.face='h1';
 s.day={n:whole(obj(s.day).n,0,99999),last:String(obj(s.day).last||'').slice(0,10)};s.got=uniq(arr(s.got).filter(i=>typeof i==='string')).slice(0,99);
 const n=whole(obj(s.rank).n,0,999);s.rank={n,best:Math.max(n,whole(obj(s.rank).best,0,999))};
 const t=obj(s.stat);s.stat={...d.stat};for(const k in d.stat)if(k!=='roads')s.stat[k]=whole(t[k],0,1e9);s.stat.roads=uniq(arr(t.roads).filter(r=>typeof r==='string')).slice(0,40);
 s.log=arr(s.log).filter(l=>l&&typeof l==='object').slice(0,12);s.friends=arr(s.friends).map(friend).filter(f=>f&&f.c!==s.id).filter((f,i,a)=>a.findIndex(g=>g.c===f.c)===i).slice(0,60);
 s.out=arr(s.out).filter(o=>o&&known(o.to)&&['ask','yes','bye'].includes(o.k)).slice(0,60);s.take=s.take!==false;return s}
const has=(s,id)=>face(id)?.from==='free'||s.faces.includes(id);
/* a = the save here, b = one that comes along from another page. Both belong to the same player: nothing that is owned gets lost, and what both have does not count twice */
function merge(a,b){
 a=mend(a);b=mend(b);const s=mend(b),top=(x,y)=>Math.max(x,y),main=b.stat.race>=a.stat.race?b:a,id=a.friends.length||a.out.length?a.id:b.id; // a code that friends use already stays
 s.id=id;s.name=b.name!==nick('')?b.name:a.name;s.face=b.face!=='h1'?b.face:a.face;s.coins=top(a.coins,b.coins);s.nitro=top(a.nitro,b.nitro);
 for(const k of['cars','parts','faces','got'])s[k]=uniq([...a[k],...b[k]]);{const l=uniq([...a.newer||[],...b.newer||[]]);if(l.length)s.newer=l}s.car=main.car;s.rig=main.rig;s.kit={};for(const i of s.cars)if(a.kit[i]||b.kit[i])s.kit[i]={...a.kit[i],...b.kit[i]};
 s.day={n:top(a.day.n,b.day.n),last:a.day.last>b.day.last?a.day.last:b.day.last};s.rank={n:top(a.rank.n,b.rank.n),best:top(a.rank.best,b.rank.best)};
 for(const k in s.stat)s.stat[k]=k==='roads'?uniq([...a.stat.roads,...b.stat.roads]):top(a.stat[k],b.stat[k]);s.log=uniq([...b.log,...a.log].map(l=>JSON.stringify(l))).slice(0,12).map(l=>JSON.parse(l));
 const one=(l,k)=>l.filter((o,i)=>o[k]!==id&&l.findIndex(p=>p[k]===o[k])===i);s.friends=one([...a.friends,...b.friends],'c').slice(0,60);s.out=one([...a.out,...b.out],'to').filter(o=>o.k!=='ask'||!s.friends.some(f=>f.c===o.to)).slice(0,60);
 return s}
/* is there anything in this save that somebody would miss */
const played=s=>s.stat.race>0||s.cars.length>1||s.parts.length>0||s.day.n>0||s.coins!==1200;
/* a save with its best times as one word for an address, and back. Such a word is good for a quarter of an hour, so that nobody else can go on with it later */
const pack=(s,best={},t=Date.now())=>{const b={};for(const k in best)b[k]=[+(+best[k].t).toFixed(3),+(+best[k].l).toFixed(3)];
 return btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify({v:1,t,s:{...s,log:s.log.slice(0,6)},b})))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
function unpack(w,now=Date.now()){
 try{const q=obj(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(String(w).replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)))));if(q.v!==1||!obj(q.s).v)return null;if(!(Math.abs(now-q.t)<9e5))return{late:true};
  const best={};for(const[k,v]of Object.entries(obj(q.b)).slice(0,60))if(/^[a-z0-9]{2,12}$/.test(k)&&Array.isArray(v)&&v[0]>1&&v[1]>1&&v[0]<1e5&&v[1]<1e5)best[k]={t:v[0],l:v[1]};return{save:mend(q.s),best}}catch{return null}}

/* ---------- buying and changing. They answer true when it worked ---------- */
const spend=(s,n)=>s.coins>=n?(s.coins-=n,true):false;
const buyCar=(s,i)=>!!CARS[i]&&!CARS[i].gift&&!s.cars.includes(i)&&spend(s,CARS[i].price)&&(s.cars.push(i),true);
/* the trick: whoever holds a thing long enough gets it for nothing. g = what is held: {car}, {part}, {face}, {nitro}, {coins}, {tier: 0 to 5} or {full: car} = the best level of all five parts on that car.
   lacks = is it something this player does not have yet */
const BEST=[...'wreaj'],full=(s,i)=>BEST.every(k=>s.kit[i]?.[k]===4);
function lacks(s,g){
 if(g.car!=null)return!!CARS[g.car]&&!s.cars.includes(g.car);if(g.full!=null)return s.cars.includes(g.full)&&!full(s,g.full);if(g.tier!=null)return!!TIERS[g.tier]&&tier(s.rank.n).i!==g.tier;
 if(g.part)return/^[wreajc][1-9]$/.test(g.part)&&!!PARTS[g.part[0]].n[g.part[1]]&&!s.parts.includes(g.part);if(g.face)return!!face(g.face)&&!has(s,g.face);
 return g.coins>0&&s.coins<MOST.coins||g.nitro>0&&s.nitro<MOST.nitro}
function trick(s,g){
 if(!lacks(s,g))return null;if(g.tier!=null){s.rank.n=g.tier*3;s.rank.best=Math.max(s.rank.best,s.rank.n);return g}
 if(g.full!=null){for(const k of BEST){if(!s.parts.includes(k+4))s.parts.push(k+4);fit(s,k,4,g.full)}return g}
 give(s,g);for(const k in MOST)s[k]=Math.min(s[k],MOST[k]);return g}
const buyNitro=(s,i)=>!!NITRO[i]&&spend(s,NITRO[i].price)&&(s.nitro+=NITRO[i].n,true);
const buyFace=(s,id)=>face(id)?.from==='shop'&&!s.faces.includes(id)&&spend(s,face(id).price)&&(s.faces.push(id),true);
const owns=(s,k,i)=>i===0||s.parts.includes(k+i);
const buyPart=(s,k,i)=>!!PARTS[k]?.n[i]&&!owns(s,k,i)&&spend(s,cost(k,i))&&(s.parts.push(k+i),true);
const fit=(s,k,i,car=s.car)=>{if(!PARTS[k]||!owns(s,k,i))return false;const q=s.kit[car]??={};if(i)q[k]=i;else delete q[k];return true};
/* a finished race goes into the books. r = {mode:'free'|'rank'|'duel'|'long', road, place, t, km, drift, win} */
function book(s,r){const t=s.stat;t.race++;t.km+=Math.round(r.km*1000);t.drift+=Math.round(r.drift||0);if(!t.roads.includes(r.road))t.roads.push(r.road);
 if(r.mode==='duel'){t.duel++;if(r.win)t.dwin++}else{if(r.place===1)t.win++;if(r.place<=3)t.pod++;if(r.mode==='long')t.day++;if(r.mode==='rank'){t.rrace++;if(r.place===1)t.rwin++}}
 s.log.unshift({m:r.mode,r:r.road,p:r.place,t:Math.round(r.t*100)/100,d:today(),c:r.coins||0,...(r.who?{w:nick(r.who)}:{})});s.log.length=Math.min(12,s.log.length)}

return{CARS,PARTS,NITRO,FACES,DAYS,GOALS,TIERS,STARS,EVEN,even,CODE,UID,known,plain,pieces,played,cost,face,gift,today,ready,week,daily,goal,open,waiting,tier,ranked,wage,perf,bars,nick,fresh,mend,merge,pack,unpack,friend,has,buyCar,full,lacks,trick,buyNitro,buyFace,owns,buyPart,fit,book};
})();
if(typeof module!=='undefined')module.exports=Store;
