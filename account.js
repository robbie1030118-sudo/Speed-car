/* The player's Google account and the door to the cloud behind it. On the web page only: Google lets nobody sign in from inside claude.ai or from a file on disk.
   It is the Firebase project of 極速跑車旅, so one account and one list of friends serve both games. What belongs to the other game is never written to. This game keeps
     profiles/{uid}.sk         what signed-in players may see of each other: game name, face, rank, when they were last here, and letters to friends
     rooms/sk-{uid}/st/{uid}   the save
     rooms/sk.../st/{uid}      a race of two: each side writes its own half
   and both games share freq/{to}/in/{from}, the requests, and friends/{uid}/list/{friend}.
   The key below is no secret, it only names the project. What anybody may read or write is up to the rules of the database. */
const Account=(()=>{
const CFG={apiKey:'AIzaSyBJV4uZ8PQyg1PQOIbhA_9Lrk4UlmOvzaA',authDomain:'speed-supercar-tour.firebaseapp.com',projectId:'speed-supercar-tour',messagingSenderId:'15787212995',appId:'1:15787212995:web:23b75ef1c5faf63fb9e276'};
const WEB='https://robbie1030118-sudo.github.io/Speed-car/',FROM='https://www.gstatic.com/firebasejs/13.5.1/firebase-',TEST=window.SPEED_CLOUD||{}; // tests bring a cloud of their own
const able=/^https?:$/.test(location.protocol)&&!window.claude?.use;
const ua=navigator.userAgent,inside=/\bLine\//i.test(ua)?'LINE':/FBA[NV]|FB_IAB|Instagram|MicroMessenger/i.test(ua)?'這個 App':''; // the small browsers inside other apps: Google refuses them too
/* st: none = not possible here, out = a guest, wait = the window of Google is open, sync = signed in, the save is being fetched, in, bye = signing out. err = why the cloud cannot be used right now */
let st=able?'out':'none',err='',user=null,api={changed(){},note(){}},root,U,F,auth,db,loading=null,basing=null,run=0;
const turn=(s,e='')=>{if(s!==st||e!==err){st=s;err=e;api.changed()}};
const mark=()=>{try{user?localStorage.setItem('speed-user',JSON.stringify({id:user.id,name:user.name})):localStorage.removeItem('speed-user')}catch{}};
if(able)try{const q=JSON.parse(localStorage.getItem('speed-user'));if(Store.UID.test(q?.id)){user={id:q.id,name:String(q.name||'').slice(0,60),mail:''};st='sync'}}catch{}

/* Firebase comes from Google in two parts: what signing in needs, and the database once somebody is signed in */
const load=()=>loading??=Promise.all([import(FROM+'app.js'),import(FROM+'auth.js')]).then(([a,u])=>{root=a.initializeApp({...CFG,...TEST.cfg});U=u;auth=u.getAuth(root);TEST.auth?.(U,auth);u.onAuthStateChanged(auth,seen)}).catch(e=>{loading=null;throw e});
const base=()=>basing??=import(FROM+'firestore.js').then(f=>{F=f;db=f.getFirestore(root);TEST.base?.(F,db)}).catch(()=>{basing=null;throw{code:'load'}});
/* Every player writes only their own half of a room. In case the rules ask for the room itself as well, it is set up the way the other game does it, and closed at once: nobody gets invited by it */
const room=async(name,guest)=>{const r=F.doc(db,'rooms',name);await F.setDoc(r,{host:user.id,guest,hostName:'',guestName:'',track:'',hostCar:'',state:'invite',at:0});await F.updateDoc(r,{state:'cancel'})};
/* the save of an account in the cloud. It is only written over the state the writer knows (met). If another device was faster, its state is the answer and nothing is written */
const shelf=id=>{const ref=()=>F.doc(db,'rooms','sk-'+id,'st',id),read=s=>{try{const o=JSON.parse(s.data().data);return o?.save?o:null}catch{return null}};return{
 get:async()=>{await base();try{return read(await F.getDoc(ref()))}catch(e){if(e?.code!=='permission-denied')throw e;await room('sk-'+id,id);return read(await F.getDoc(ref()))}},set:(o,met)=>F.runTransaction(db,async t=>{const s=await t.get(ref()),now=s.exists()?read(s):null;if(now&&now.save.at!==met&&now.save.at!==o.save.at)return now;t.set(ref(),{data:JSON.stringify(o),at:o.save.at,ts:F.serverTimestamp()});return null}),
 watch:f=>F.onSnapshot(ref(),s=>{if(s.metadata.fromCache||s.metadata.hasPendingWrites)return;const o=s.exists()?read(s):null;if(o)f(o)},()=>{})}};
/* Firebase says who is signed in: once when the page opens and at every change */
async function seen(u){
 const n=++run;if(!u){const was=user;user=null;mark();if(was||st!=='wait')turn('out');if(was)await api.leave();return}
 user={id:u.uid,name:u.displayName||'',mail:u.email||''};mark();turn('sync');let r={};
 try{r=await api.enter(u.uid,shelf(u.uid))}catch(e){r={bad:e?.code||'error'}}
 if(n!==run)return;turn('in',r.bad||'');api.welcome(r)}

const WHY={'auth/popup-closed-by-user':'','auth/user-cancelled':'','auth/popup-blocked':'瀏覽器擋住了登入視窗，請再按一次','auth/network-request-failed':'網路連不上，等一下再試','auth/unauthorized-domain':'這個網址不能登入，請到 '+WEB.slice(8,-1)};
async function login(){
 if(st==='bye')return;if(inside)return api.outside(inside);
 turn('wait');
 try{await load()}catch{turn('out');api.note('連不上 Google，請重新整理網頁再試');return}
 try{await(TEST.login?TEST.login(U,auth):U.signInWithPopup(auth,new U.GoogleAuthProvider()))}
 catch(e){const c=e?.code||'';if(c==='auth/cancelled-popup-request'||st!=='wait')return;turn('out');if(/not-supported|storage-unsupported/.test(c))return api.outside('這個瀏覽器');const t=WHY[c]??'登入失敗（'+(c||e?.message||'?')+'）';if(t)api.note(t)}} // cancelled: the button was pressed again, the newer window counts
async function logout(){
 if(!auth){api.note('現在連不上 Google，等一下再登出');return}
 turn('bye');await Promise.race([api.flush(),new Promise(r=>setTimeout(r,4000))]).catch(()=>{});
 try{await U.signOut(auth)}catch{turn('in');api.note('登出失敗，請再試一次')}}
/* whoever was signed in last time still is. For everybody else the small part is fetched ahead: browsers on phones open the window of Google only if nothing has to be loaded first */
function open(a){api=a;if(!able)return;if(user)load().catch(()=>turn('in','load'));else if(!inside)setTimeout(()=>load().catch(()=>{}),1500)}
return{WEB,able,inside,open,login,logout,settled:()=>new Promise(r=>{const t=()=>st==='sync'?setTimeout(t,150):r();t()}),mood:e=>{if(st==='in')turn('in',e)},
 cloud:()=>user&&db?{F,db,room,id:user.id,direct:!TEST.relay}:null,get id(){return user?.id||''},get st(){return st},get err(){return err},get user(){return user}};
})();
