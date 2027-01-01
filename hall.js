/* The place round the car in the lobby: the start of the track the player has chosen.
   Everything further away is one wide picture, taken in the venue itself by a level camera on the grid. Drawn live: the road under the car, which carries on the road of the picture and mirrors the venue and the car, the flags on the roofs, the start lights and the flashes of the cameras in the stand. */
const Hall=(()=>{
const TX=.72,TT=.46,TB=.16,EYE=1.05; // frame of the pictures on the plane one metre ahead of the camera, and how high it stood
const EDGE=6.19; // the white lines at both sides of the road run to the vanishing point: this much sideways for every step down
/* light of every venue. key, fill and back = [colour, strength], sun = where the key light stands: right, up, towards the viewer. wet = how much the road mirrors, dark = how deep the shadow is, road = its colour where the live road begins. lamps = the five pairs of start lights: x of the first, step, upper and lower row; flags: [x, y of the upper corner at the pole, width, colour] */
const DAY={key:['#fff0d8',2.5],fill:['#cfe0f2',1],back:['#fff6e6',.8],wet:.2,dark:.5,gain:1.25,soft:.55,top:'#2f78c2',hor:'#dfe9ee'},
LIGHT={cat:{...DAY,sun:[.4,.56,.73],road:'#525456',lamps:[-.0486,.0249,.1135,.1027],flags:[[-.5947,.297,.0636,2],[-.3546,.1731,.0379,1],[.2792,.4098,.0572,2],[.2248,.3289,.0461,3],[.188,.2744,.0387,0],[.1614,.2352,.0333,1]]},
 rbr:{...DAY,sun:[.34,.56,.76],road:'#585a5b',lamps:[-.0497,.0248,.1226,.1117],flags:[[-.5959,.3059,.0636,2],[-.3542,.1831,.0378,1],[.2786,.4194,.0572,2],[.2248,.339,.0462,3],[.1884,.2849,.0387,0],[.1621,.246,.0333,1]]},
 nr:{...DAY,sun:[.28,.47,.84],road:'#454647',lamps:[-.0497,.0248,.123,.1121],flags:[[-.5959,.3064,.0636,2],[-.3542,.1821,.0378,1],[.2786,.4193,.0572,2],[.2248,.3383,.0462,3],[.1884,.2835,.0387,0],[.1621,.244,.0333,1]]},
 lm:{...DAY,sun:[.25,.43,.87],road:'#42403e',lamps:[-.0514,.0249,.1453,.1345],flags:[[-.5982,.3292,.0637,2],[-.3556,.2013,.0378,1],[.2663,.4402,.0572,2],[.2148,.3578,.0462,3],[.1801,.3016,.0387,0],[.1551,.2606,.0333,1]]},
 nos:{...DAY,sun:[.38,.52,.76],road:'#434645',lamps:[-.0497,.0248,.1416,.1307],flags:[[-.5959,.3249,.0636,2],[-.3542,.2004,.0378,1],[.2641,.4238,.0634,0],[.2087,.3386,.0501,1],[.1725,.2831,.0414,2],[.1471,.2442,.0353,3],[.1281,.2155,.0308,0]]},
 bay:{key:['#eaf0ff',1.9],fill:['#8ea2ea',1],back:['#ff9c5c',2.2],sun:[.42,.8,.6],wet:.85,dark:.34,night:1,gain:1.5,soft:.8,top:'#16234e',hor:'#c9785c',road:'#4b4665',lamps:[-.0497,.0248,.123,.1121],flags:[[-.5959,.3064,.0636,2],[-.3542,.1821,.0378,1],[.268,.4193,.0572,2],[.2162,.3383,.0462,3],[.1812,.2835,.0387,0],[.156,.244,.0333,1]]}};
let R,wall,floor,shade,dots,uni,blank,from,now,wish,k=1,al=0,last=0;
const all=new Map();
const flat=hex=>{const c=new THREE.Color().setStyle(hex,THREE.LinearSRGBColorSpace);return new THREE.Vector3(c.r,c.g,c.b)};
/* a picture is asked for when somebody is about to stand there. Its colours stay as they are in the file */
function load(id){
 if(!LIGHT[id])id='cat';let o=all.get(id);if(o&&!(o.bad&&wish!==id)){wish=id;return o}
 wish=id;all.set(id,o={id,...LIGHT[id],t:null,env:null,bad:false});
 fetch('img/hall-'+id+'.webp').then(r=>r.ok?r.blob():Promise.reject()).then(b=>createImageBitmap(b,{premultiplyAlpha:'none',colorSpaceConversion:'none'}).catch(()=>createImageBitmap(b))).then(m=>{
  const t=new THREE.Texture(m);t.flipY=false;t.wrapS=THREE.MirroredRepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.needsUpdate=true;t.onUpdate=()=>{t.onUpdate=null;m.close?.()};o.t=t}).catch(()=>o.bad=true);
 return o}
/* grain of the asphalt: r = stones, g = soft patches, b = stones, shifted. It repeats without a seam */
function asphalt(){
 const n=256,c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d'),m=g.createImageData(n,n),H=(x,y)=>{let h=Math.imul(x,374761393)+Math.imul(y,668265263)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296},s=t=>t*t*(3-2*t);
 const N=(x,y,p,o)=>{const i=Math.floor(x),j=Math.floor(y),u=s(x-i),v=s(y-j),q=(a,b)=>H(a%p+o,b%p+o*3);return(q(i,j)*(1-u)+q(i+1,j)*u)*(1-v)+(q(i,j+1)*(1-u)+q(i+1,j+1)*u)*v};
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=(y*n+x)*4,f=p=>N(x*p/n,y*p/n,p,p);m.data[i]=255*(H(x,y)*.6+f(96)*.4);m.data[i+1]=255*(f(5)*.5+f(11)*.3+f(24)*.2);m.data[i+2]=255*(H(x+999,y)*.5+f(64)*.5);m.data[i+3]=255}
 g.putImageData(m,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t}
const num=v=>v.toFixed(4),UV=`vec2(q.x/${num(2*TX)}+.5,(${num(TT)}-q.y)/${num(TT+TB)})`,PIC=`uniform sampler2D a,b;uniform float k,al;vec3 pic(vec2 q,float l){vec2 u=${UV};vec3 c=textureLod(b,u,l).rgb;if(k<1.)c=mix(textureLod(a,u,l).rgb,c,k);return c;}`;
function make(scene){
 blank=new THREE.DataTexture(new Uint8Array([44,48,54,255]),1,1);blank.needsUpdate=true;
 uni={a:{value:blank},b:{value:blank},k:{value:0},al:{value:0},m:{value:1},g:{value:asphalt()},road:{value:new THREE.Vector3()},wet:{value:0},t:{value:0},px:{value:1}};
 const quad=p=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex([0,1,2,0,2,3]);return g};
 // the picture goes where the camera goes. It is drawn first, with the solid things, although it fades in
 wall=new THREE.Mesh(quad([-250,-60,-100,250,-60,-100,250,140,-100,-250,140,-100]),new THREE.ShaderMaterial({uniforms:uni,depthTest:false,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
  vertexShader:'varying vec2 q;void main(){q=position.xy/100.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 q;uniform sampler2D a,b;uniform float k,al;void main(){vec2 u=${UV};vec3 c=texture2D(b,u).rgb;if(k<1.)c=mix(textureLod(a,u,0.).rgb,c,k);gl_FragColor=vec4(c*al,al);}`}));wall.renderOrder=-10;
 floor=new THREE.Mesh(quad([-400,0,60,400,0,60,400,0,-900,-400,0,-900]),new THREE.ShaderMaterial({uniforms:uni,transparent:true,depthWrite:false,vertexShader:'varying vec3 P;void main(){P=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 P;${PIC}uniform sampler2D g;uniform vec3 road;uniform float wet,m;
  void main(){
   // q = where this spot lies in the picture, side = how far out towards the white line
   vec3 V=P-cameraPosition;float z=max(-V.z,.05),s=-V.y/z;vec2 q=vec2(V.x/z,-s)/m;float side=abs(q.x)/max(-q.y,1e-4);if(side>${num(EDGE)})discard;
   float in1=smoothstep(${num(EDGE)},${num(EDGE-.16)},side),near=smoothstep(.1,.15,-q.y)*in1,mir=smoothstep(.055,.085,-q.y)*in1;
   vec3 n=texture2D(g,P.xz*.62).rgb,n2=texture2D(g,P.xz*.171+.37).rgb;float soft=texture2D(g,P.xz*.045+.11).g*.65+texture2D(g,P.xz*.13).g*.35;
   vec3 base=road*(.72+.34*n.r+.22*(n2.b-.5))*(.9+.28*(soft-.5));
   vec2 c0=P.xz*vec2(.8,1.);base*=1.+.34*exp(-dot(c0,c0)/15.);
   // rubber: the streaks of the starts go on towards the viewer, and somebody has turned on the spot
   float t0=side*1.05,t1=min(abs(t0-2.15),abs(t0-3.75)),r1=length(P.xz-vec2(.12,-.1)),r2=length(P.xz-vec2(-.2,.25)),turn=smoothstep(.15,.07,abs(r1-1.72))+smoothstep(.16,.08,abs(r2-2.52))*smoothstep(-2.4,1.2,P.x-P.z);
   base*=1.-(.34*smoothstep(.2,.1,t1)*smoothstep(.34,.14,-q.y)+.36*min(turn,1.))*(.45+.55*n.g)*(.6+.5*soft);
   if(near<1.)base=mix(pic(q,0.),base,near);
   // what it mirrors: more the flatter one looks, and most of all in the puddles
   float c=s/sqrt(1.+s*s+V.x*V.x/(z*z)),F=.03+.97*pow(1.-c,5.),puddle=smoothstep(.44,.6,soft),w=max(0.,wet*mix(.55,1.,puddle)*F*smoothstep(.004,.03,-q.y)*in1-.012);
   vec3 l=vec3(0.);
   if(w>0.){vec2 o=(n.rb-.5)*mix(.05,.012,puddle),r=vec2(q.x+o.x*.5,max(-q.y-${num(2*EYE/45)}/m,0.)+.004);float sp=mix(.05,.018,puddle);
    for(int i=0;i<3;i++)l+=pic(r+vec2(o.x*.4,o.y+(float(i)-.8)*sp*1.7),mix(4.4,2.8,puddle));}
   vec3 col=(base*(1.-w*.5)+l*.333*w*1.15)*(1.-.42*smoothstep(.13,.42,s));
   gl_FragColor=vec4(col,(1.-clamp(mir*wet*F*mix(.5,1.,puddle)*.9,0.,.6))*al);}`}));floor.renderOrder=1;
 shade=new THREE.Mesh(new THREE.PlaneGeometry(60,60).rotateX(-Math.PI/2),new THREE.ShadowMaterial({color:'#05070c',depthWrite:false}));shade.position.y=.003;shade.receiveShadow=true;shade.renderOrder=2;
 {const n=LAMPS+FLASH,g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('a',new THREE.BufferAttribute(new Float32Array(n*4),4));g.setAttribute('size',new THREE.BufferAttribute(new Float32Array(n).map((_,i)=>i<LAMPS?.036:.03),1));
  dots=new THREE.Points(g,new THREE.ShaderMaterial({uniforms:{px:uni.px,al:uni.al},depthTest:false,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:'attribute vec4 a;attribute float size;uniform float px;varying vec4 C;void main(){C=a;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=size*px;}',
   fragmentShader:'uniform float al;varying vec4 C;void main(){float r=length(gl_PointCoord-.5)*2.,k=smoothstep(.27,.2,r)+.5*exp(-r*r*7.)*smoothstep(1.,.7,r);gl_FragColor=vec4((C.rgb+.5*smoothstep(.2,.0,r))*k,C.a*al);}'}));dots.frustumCulled=false;dots.renderOrder=-8;wall.add(dots)}
 wall.frustumCulled=floor.frustumCulled=shade.frustumCulled=false;scene.add(wall,floor,shade)}
/* the flags of a venue, as strips that hang on their poles in the picture */
const INK=[[.83,.08,.11],[.96,.95,.92],[1,.82,.12],[.08,.09,.11]];
function cloth(o){
 const p=[],u=[],c=[],ix=[],n=12;o.flags.forEach(([x,y,w,k],f)=>{const b=p.length/3;for(let i=0;i<=n;i++)for(const v of[0,1]){p.push(x*100,y*100,-100);u.push(i/n,v,w*100,f*1.9);c.push(...INK[k])}for(let i=0;i<n;i++){const a=b+i*2;ix.push(a,a+1,a+2,a+2,a+1,a+3)}});
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('w',new THREE.Float32BufferAttribute(u,4));g.setAttribute('ink',new THREE.Float32BufferAttribute(c,3));g.setIndex(ix);
 const m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:{t:uni.t,al:{value:1},lit:{value:o.night?new THREE.Vector3(.66,.68,.86):new THREE.Vector3(.95,.95,.95)}},side:2,depthTest:false,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
  vertexShader:'attribute vec4 w;attribute vec3 ink;uniform float t;varying vec3 C;void main(){float a=w.x*6.-t*4.6+w.w,b=w.x*11.-t*7.3+w.w*2.;C=ink*(1.+.26*cos(a)*min(1.,w.x*3.)+.1*cos(b)*w.x)+.05*cos(a)*w.x;vec3 p=position;p.x+=w.z*(w.x*.97+.02*cos(a)*w.x);p.y+=w.z*(-w.y*.574+w.x*(.055*sin(a)+.02*sin(b))-.05*w.x*w.x);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
  fragmentShader:'uniform float al;uniform vec3 lit;varying vec3 C;void main(){gl_FragColor=vec4(C*lit*al,al);}'}));m.frustumCulled=false;m.renderOrder=-9;wall.add(m);return m}
/* start lights and flashes: glowing dots on the picture. Five pairs of lamps come on one by one, stay for a moment and go out */
const LAMPS=10,FLASH=7,born=Array(FLASH).fill(-9);
function glow(o,t,dt,still){
 const p=dots.geometry.attributes.position,a=dots.geometry.attributes.a,s=t%13,on=still||s<2?0:s<7?Math.floor(s-1):s<8.4?5:0;
 for(let i=0;i<LAMPS;i++){p.setXYZ(i,(o.lamps[0]+(i>>1)*o.lamps[1])*100,o.lamps[2+i%2]*100,-100);a.setXYZW(i,1,.13,.08,(i>>1)<on?1:0)}
 for(let i=0;i<FLASH;i++){let v=t-born[i];if(v<0||v>.26){if(!still&&Math.random()<dt*.0007){born[i]=t;const z=1/(1/70+Math.random()*(1/15-1/70)),r=Math.random()*15;p.setXYZ(LAMPS+i,(14.2+r*.86)/z*100,(1.45+.42*r)/z*100,-100)}v=1}a.setXYZW(LAMPS+i,1,1,1,still?0:Math.max(0,1-v/.26)**2)}
 p.needsUpdate=a.needsUpdate=true}
/* what the paint of the car mirrors: the picture all round, sky above, road below, and a few soft lamps */
function shine(o){
 const s=new THREE.Scene(),m=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{t:{value:o.t},top:{value:flat(o.top)},hor:{value:flat(o.hor)},road:{value:flat(o.road)},gain:{value:o.gain}},vertexShader:'varying vec3 D;void main(){D=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 D;uniform sampler2D t;uniform vec3 top,hor,road;uniform float gain;void main(){vec3 d=normalize(D);float az=atan(d.x,-d.z)*.9549,x=abs(mod(az+1.,4.)-2.)-1.,y=d.y/max(length(d.xz),.001);
   vec3 c=d.y>0.?mix(hor,top,pow(d.y,.55)):road;float w=smoothstep(.46,.3,y)*smoothstep(-.15,-.05,y);c=mix(c,textureLod(t,vec2(-x*.5+.5,(${num(TT)}-y)/${num(TT+TB)}),1.).rgb,w);gl_FragColor=vec4(pow(c,vec3(2.2))*gain,1.);}`});
 s.add(new THREE.Mesh(new THREE.SphereGeometry(20,32,20),m));
 const L=(x,y,z,w,h,i,col='#ffffff')=>{const q=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(col).multiplyScalar(i*o.soft),side:2}));q.position.set(x,y,z);q.lookAt(0,0,0);s.add(q)};
 L(0,9,0,12,2,6);L(1,6,10,14,1.6,7);L(1,6,-10,14,1.6,7);L(0,1.9,13,22,.9,2.4);L(12,4,3,3,5,5);L(-11,5,0,10,1.6,6,o.back[0]);
 const p=new THREE.PMREMGenerator(R),t=p.fromScene(s,.015);p.dispose();s.traverse(q=>{q.geometry?.dispose();q.material?.dispose()});return t}
/* puts the place into the scene and says how the car is lit. null = there is no picture yet, or none can be had */
function show(id,r,scene,cam,quick){
 if(!r.capabilities.isWebGL2)return null;
 R=r;const o=load(id),t=performance.now(),dt=t-last;last=t;
 if(o!==now&&o.t){from=now;now=o;k=from?0:1}
 if(!now){hide();return null}
 if(!uni)make(scene);now.env??=shine(now);k=quick?1:Math.min(1,k+dt/450);al=quick?1:Math.min(1,al+Math.min(dt,50)/300);
 const f=from?.t?from:now,e=k*k*(3-2*k),asp=cam.aspect;uni.a.value=f.t;uni.b.value=now.t;uni.k.value=e;uni.al.value=al;uni.road.value.copy(flat(f.road)).lerp(flat(now.road),e);uni.wet.value=f.wet+(now.wet-f.wet)*e;shade.material.opacity=(f.dark+(now.dark-f.dark)*e)*al;
 // upright screens see more of the picture, very wide ones are filled by it
 uni.m.value=Math.max(Math.min(1,Math.max(.6,.6+(asp-1)*.8)),asp*Math.tan(cam.fov*Math.PI/360)/TX*1.02);
 if(k===1)for(const q of all.values())if(q!==now&&q!==from&&q.t){q.t.onUpdate?.();q.t.dispose();q.env?.dispose();if(q.cloth){wall.remove(q.cloth);q.cloth.geometry.dispose();q.cloth.material.dispose()}all.delete(q.id)}
 wall.position.copy(cam.position);wall.scale.set(uni.m.value,uni.m.value,1);wall.visible=floor.visible=shade.visible=true;
 const l=e<.5?f:now,T=quick?0:t/1000;uni.t.value=T;uni.px.value=uni.m.value*R.domElement.height/2/Math.tan(cam.fov*Math.PI/360);for(const q of all.values())if(q.cloth)q.cloth.visible=false;l.cloth??=cloth(l);l.cloth.visible=true;l.cloth.material.uniforms.al.value=al*Math.abs(e*2-1);glow(l,T,Math.min(dt,100),quick);
 return{...l,env:(l.env||now.env).texture,full:al===1}}
const hide=()=>{if(wall)wall.visible=floor.visible=shade.visible=false};
return{show,hide};
})();
