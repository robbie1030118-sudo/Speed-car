# the venue as the lobby shows it: finer sky, brush writing on the gantry, waving flags left out, real spectators, filled garages.
# Writes world.js for the pictures into the folder given: python3 build.py <folder>. The game keeps its own world.js
import os,sys
H=os.path.dirname(os.path.abspath(__file__));R=sys.argv[1].rstrip('/')+'/'
t=open(H+'/../../world.js',encoding='utf-8').read()
def rep(a,b,n=1):
    global t
    assert t.count(a)==n,(t.count(a),a[:90]);t=t.replace(a,b)
rep('new THREE.WebGLRenderTarget(2048,640,','new THREE.WebGLRenderTarget(8192,2560,')
rep('vec2(1500.,460.));float st=step(.9975,H(g))','vec2(6200.,1900.));float st=step(.9994,H(g))')
rep('tell,teams,signal,cull,tick','tell,teams,signal,cull,flown,lampsAt:podsAt,crowdAt,tick')
rep('folk=[];seen=[];keepRT=[];','folk=[];people=[];flown=[];podsAt=[];seen=[];keepRT=[];')
rep('o.updateMatrix();h1.setMatrixAt(i,o.matrix)}h1.computeBoundingSphere();lights(0)','o.updateMatrix();h1.setMatrixAt(i,o.matrix);podsAt.push(o.position.toArray())}h1.computeBoundingSphere();lights(0)')
rep('let pods;','let pods,podsAt=[];')
rep("g.font='italic 900 '+Math.round(b*.8)+'px '+FONT;g.fillText(text,a/2,b*.54)","if(text==='極速狂飆'){g.font=Math.round(b*1.08)+'px Ink';g.fillText(text,a/2,b*.5)}else{g.font='italic 900 '+Math.round(b*.8)+'px '+FONT;g.fillText(text,a/2,b*.54)}")
rep("const t=tex(1024,Math.round(1024*h/w/8)*8,","const t=tex(2048,Math.round(2048*h/w/8)*8,")
# the crowd under lamps
rep("w.strip(d,e,side,a+.5,h-.02,a+.62,h+.98,mul([1,1,1],lerp(1.05,.66,o.roof?r/rows:0))","w.strip(d,e,side,a+.5,h-.02,a+.62,h+.98,mul(T.night?[2.1,1.95,1.75]:[1,1,1],lerp(1.05,.66,o.roof?r/rows:0))")
rep(" if(o.roof){const L=Math.round((d1-d0)/P.ds);"," if(o.roof&&T.night){const a=x0-1.2,hf=hr+.9,b=xb+1,l=bag('lit');for(let d=d0+2;d<d1;d+=4)for(const u of[.1,.45,.8]){const F=spot(d,side*lerp(a,b,u)),h=lerp(hf,hr,u);l.box(F,-1.6,1.6,h-.2,h-.06,-.16,.16,C('#fff3d8'),{skip:''})}}\n if(o.roof)for(let d=d0+3;d<d1;d+=11.3)flag(d,side*(x0-1.2),hr+2.3,Math.round((d-d0)/11.3));\n if(o.roof){const L=Math.round((d1-d0)/P.ds);")
rep("function stand(d0,d1,side,x0,rows,o={}){","""const FLAG=['#d3141c','#f4f2ea','#ffd21f','#14181c'];
function flag(d,x,h,k,s=1){const f=bag('flat'),F=spot(d,x),live=d>-30&&d<(x>0?56:34);if(live)flown.push({d,x,h:h+4.4*s,w:2.7*s,t:1.55*s,k:k%4,p:F(0,h+4.4*s,.05)});const c=C(FLAG[k%4]),n=10,w=2.7*s,t=1.55*s,H=4.4*s,y=u=>Math.sin(u*6.2+k*1.9)*.24*u*s,z=u=>u*w*(1-.06*u),dr=u=>-.34*u*u*s;f.box(F,-.05,.05,h,h+H,-.05,.05,C('#dfe3e6'),{skip:''});
 if(!live)for(let i=0;i<n;i++){const u=i/n,v=(i+1)/n,l=T.night?1.5:1,g=(1+.5*(y(v)-y(u))*n/w)*l,p=[F(y(u),h+H-t+dr(u),.05+z(u)),F(y(v),h+H-t+dr(v),.05+z(v)),F(y(v),h+H+dr(v),.05+z(v)),F(y(u),h+H+dr(u),.05+z(u))];f.quad(...p,mul(c,g));f.quad(p[1],p[0],p[3],p[2],mul(c,g))}}
function stand(d0,d1,side,x0,rows,o={}){""")
rep(" {const s=-PIT.first-PIT.gap*3.5,q=banner(17,2.3,"," for(let d=boxAt(0)-5,k=1;d<boxAt(7)+7;d+=8.3,k++)if(d<3||d>23.5)flag(d,-(X0-1),H+4.15,k,.86);\n {const s=-PIT.first-PIT.gap*3.5,q=banner(17,2.3,")
i=t.index('mat.pool=');j=t.index('polygonOffsetFactor:-2,polygonOffsetUnits:-2',i);t=t[:j]+'polygonOffsetFactor:0,polygonOffsetUnits:-6'+t[j+len('polygonOffsetFactor:-2,polygonOffsetUnits:-2'):]
rep('ads:T.night?new THREE.MeshBasicMaterial({map:adsT(),vertexColors:true})',"ads:T.night?new THREE.MeshBasicMaterial({map:adsT(),vertexColors:true,color:'#a3a3ad'})")
# ---- everything that only the pictures have
rep("const rest=()=>new Promise(r=>setTimeout(r)),FAR=",open(H+'/dress.js',encoding='utf-8').read()+"const rest=()=>new Promise(r=>setTimeout(r)),FAR=")
rep("if(!z&&hash(Math.floor(d/P.ds)+r*31,side+7)>(o.empty||.06)){","if(!z&&!(o.main&&d>-50&&d<296)&&hash(Math.floor(d/P.ds)+r*31,side+7)>(o.empty||.06)){")
rep("for(const[a,b,s,n,roof]of V.stands)stand(a,b,s,front(a,b,s),n,{roof});","V.stands.forEach(([a,b,s,n,roof],i)=>{stand(a,b,s,front(a,b,s),n,{roof,main:!i});if(!i){fans(a,b,s,front(a,b,s),n);trim(a,b,s,front(a,b,s),n);crowdAt=[front(a,b,s),n]}});rooms();walls();start();gather();")
rep("  if(hash(s*7|0,9)>.35)w.quad(F(e-.3,H+.42,X0-.4)","  if(0)w.quad(F(e-.3,H+.42,X0-.4)")
rep("w.quad(F(s+11.5,H+4.2,X0+1.2),F(s+.5,H+4.2,X0+1.2)","if(0)w.quad(F(s+11.5,H+4.2,X0+1.2),F(s+.5,H+4.2,X0+1.2)")
# crew: the same people, in the colour of their team
rep("const person=(d,x,toward,c,h=0)=>{","const person=(d,x,toward,c,h=0)=>{if(d>-60&&d<200&&x<0&&x>-40){body(d,x,h,toward,{pose:rnd()<.3?4:5,shirt:c,legs:c,look:3,hair:c==='#e9ecee'?'#c4121c':'#1b1f24'});return}")
rep("const fenceT=()=>tex(128,128,g=>{g.clearRect(0,0,128,128);g.strokeStyle='rgba(196,204,210,.8)';g.lineWidth=2;","const fenceT=()=>tex(128,128,g=>{g.clearRect(0,0,128,128);g.strokeStyle='rgba(150,158,166,.55)';g.lineWidth=1.3;")
rep("let people=[],flown=[];","let people=[],flown=[],crowdAt;")
rep('sun:[.46,.5,.73]','sun:[.34,.56,.76]')
rep('sun:[.6,.38,.7]','sun:[.28,.47,.84]')
rep('sun:[.66,.36,.66]','sun:[.25,.43,.87]')
open(R+'world.js','w',encoding='utf-8').write(t);print('ok')
