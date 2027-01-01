import * as THREE from 'three';
import {makeCat} from './kat.js';
const MODELS={
 stolp:{n:'Stolp',p:129,s:'Geëmailleerd staal, 34 cm breed',pr:[[.06,.62],[.16,.6],[.19,.5],[.34,.44],[.62,.27],[.82,0],[.86,-.02]]},
 trechter:{n:'Trechter',p:109,s:'Geëmailleerd staal, 38 cm breed',pr:[[.06,.78],[.13,.76],[.15,.62],[.2,.56],[.9,-.02],[.94,-.02]]},
 schotel:{n:'Schotel',p:149,s:'Geëmailleerd staal, 46 cm breed',pr:[[.06,.44],[.2,.42],[.24,.3],[.3,.25],[.8,.16],[1.1,-.02],[1.14,-.01]]}};
const COLS={tomaat:['Tomaat','#c8301f'],boter:['Boter','#e9b824'],salie:['Salie','#5d8a72'],lucht:['Lucht','#5f9fc4'],roze:['Roze','#e08a98']};
const $=s=>document.querySelector(s),eur=n=>'€ '+n.toFixed(2).replace('.',',').replace(',00',',-');
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
let model='stolp',col='tomaat',on=false;
let cart=[];try{cart=JSON.parse(localStorage.trekkoord||'[]').filter(l=>MODELS[l.m]&&COLS[l.c]&&l.q>0)}catch{}

/* ---------- 3D ---------- */
const V=(x,y,z)=>new THREE.Vector3(x,y,z),V2=a=>a.map(p=>new THREE.Vector2(...p));
const stage=$('#stage'),R=new THREE.WebGLRenderer({antialias:true});
R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.toneMapping=THREE.ACESFilmicToneMapping;
R.setPixelRatio(Math.min(devicePixelRatio,2));stage.append(R.domElement);
const S=new THREE.Scene(),C=new THREE.PerspectiveCamera(32,1,.1,50);S.background=new THREE.Color('#050506');
const M=(c,r=.7,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:r,...o});
const add=(g,m,x=0,y=0,z=0,p=S,cast=true)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=cast;o.receiveShadow=true;p.add(o);return o};
/* spiegeling voor lak, glas en messing */
{const e=new THREE.Scene(),b=(c,k,w,h,d,x,y,z)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(k),side:THREE.DoubleSide}));m.position.set(x,y,z);e.add(m)};
 b('#3a3430',.5,20,12,20,0,0,0);b('#ffffff',7,.2,5,3,-8,2,3);b('#fff1da',5,4,.2,3,2,5.5,3);b('#ffdcae',3,.2,6,1,8,0,4);S.environment=new THREE.PMREMGenerator(R).fromScene(e,.02).texture}
/* muur: nieuwe verf verspreidt zich als een kring vanaf de lamp */
const paint={uA:{value:new THREE.Color(COLS[col][1])},uB:{value:new THREE.Color(COLS[col][1])},uR:{value:30}};
const wallM=M('#fff',.95,{envMapIntensity:.25});
wallM.onBeforeCompile=s=>{Object.assign(s.uniforms,paint);s.vertexShader=s.vertexShader.replace('void main() {','varying vec2 vP;\nvoid main() {vP=position.xy;');
 s.fragmentShader=s.fragmentShader.replace('void main() {','varying vec2 vP;uniform vec3 uA,uB;uniform float uR;\nvoid main() {').replace('#include <color_fragment>','#include <color_fragment>\nfloat an=atan(vP.y-.6,vP.x);float rr=distance(vP,vec2(0.,.6))+.16*sin(an*7.)+.09*sin(an*13.+1.);diffuseColor.rgb*=mix(uB,uA,smoothstep(uR-.03,uR+.03,rr));')};
const wall=new THREE.Mesh(new THREE.PlaneGeometry(40,24),wallM);wall.position.z=-1.25;wall.receiveShadow=true;S.add(wall);
const word=document.createElement('canvas');word.width=2048;word.height=640;
const wt=new THREE.CanvasTexture(word);wt.colorSpace=THREE.SRGBColorSpace;wt.anisotropy=8;
const wordMesh=new THREE.Mesh(new THREE.PlaneGeometry(1,640/2048),M('#fff',.9,{map:wt,transparent:true,envMapIntensity:.3}));
wordMesh.position.z=-1.24;wordMesh.receiveShadow=true;S.add(wordMesh);
function drawWord(){const g=word.getContext('2d');g.clearRect(0,0,2048,640);g.fillStyle='#fffaf0';g.textAlign='center';g.textBaseline='middle';
 let f=620;do{f-=10;g.font=`700 ${f}px "Familjen Grotesk",sans-serif`;g.letterSpacing=-f*.05+'px'}while(g.measureText(MODELS[model].n).width>1960);
 g.fillText(MODELS[model].n,1024,330);wt.needsUpdate=true}
const amb=new THREE.HemisphereLight(0xffffff,0x888888,.35);S.add(amb);
const key=new THREE.DirectionalLight(0xffffff,.5);key.position.set(-3,4,6);S.add(key);
/* maanlicht door een raam, alleen te zien als de lamp uit is */
const moon=new THREE.SpotLight('#9dbcff',0,0,.52,.15,0);moon.position.set(-5.5,4.6,6);moon.target.position.set(.5,-.3,-1.2);moon.castShadow=true;moon.shadow.mapSize.set(1024,1024);moon.shadow.bias=-.001;
{const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,512,512);g.filter='blur(3px)';g.fillStyle='#fff';for(let i=0;i<2;i++)for(let k=0;k<3;k++)g.fillRect(130+i*132,70+k*128,120,116);moon.map=new THREE.CanvasTexture(c)}
S.add(moon,moon.target);
/* ---------- de lamp ---------- */
const rig=new THREE.Group();S.add(rig);
const shadeOut=new THREE.MeshPhysicalMaterial({roughness:.24,clearcoat:1,clearcoatRoughness:.08,side:THREE.FrontSide,shadowSide:THREE.DoubleSide});
const shadeIn=new THREE.MeshStandardMaterial({color:'#fff8ea',roughness:.5,side:THREE.BackSide,emissive:'#ffc56e',emissiveIntensity:0});
const black=M('#1d1b19',.5),brass=M('#d2a24e',.22,{metalness:1}),cream=M('#f4efe4',.5,{emissive:'#f4efe4',emissiveIntensity:.25});
const a=new THREE.Mesh(undefined,shadeOut),b=new THREE.Mesh(undefined,shadeIn);a.castShadow=true;
const LEN=5,hang=new THREE.Group();hang.position.y=-LEN;rig.add(hang);hang.add(a,b);
const cable=add(new THREE.CylinderGeometry(.018,.018,LEN,8),black,0,-LEN/2+.6,0,rig);
const cap=new THREE.Group();hang.add(cap);add(new THREE.CylinderGeometry(.05,.092,.13,32),brass,0,0,0,cap);add(new THREE.CylinderGeometry(.028,.05,.07,24),brass,0,.1,0,cap);add(new THREE.TorusGeometry(.083,.011,10,40),brass,0,-.05,0,cap).rotation.x=Math.PI/2;
const rim=add(new THREE.TorusGeometry(1,.011,10,96),brass,0,0,0,hang,false);rim.rotation.x=Math.PI/2;
const bulbM=new THREE.MeshStandardMaterial({color:'#fff6e2',emissive:'#ffcf87',emissiveIntensity:0,roughness:.3});
const bulb=new THREE.Mesh(new THREE.SphereGeometry(.15,32,24),bulbM);hang.add(bulb);
const L=new THREE.PointLight('#ffd9a0',0,14,1.6);L.castShadow=true;L.shadow.mapSize.set(1024,1024);L.shadow.bias=-.002;L.shadow.radius=5;L.shadow.camera.near=.04;hang.add(L);
const beamM=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{g:{value:0}},vertexShader:'varying vec2 u;varying vec3 n,e;void main(){u=uv;n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);e=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',fragmentShader:'varying vec2 u;varying vec3 n,e;uniform float g;void main(){float f=pow(abs(dot(normalize(n),normalize(e))),1.6);gl_FragColor=vec4(1.,.8,.5,1.)*f*pow(u.y,1.7)*.2*g;}'});
const beam=new THREE.Mesh(undefined,beamM);hang.add(beam);
/* het koord is een slinger: de kraal kan zwaaien en blijft aan de poot hangen */
const cord=new THREE.Group();cord.position.set(.34,.06,.1);hang.add(cord);
const string=add(new THREE.CylinderGeometry(.0075,.0075,1,6),cream,0,0,0,cord),bead=add(new THREE.SphereGeometry(.058,32,24),cream,0,0,0,cord);
const hit=add(new THREE.CylinderGeometry(.2,.2,1.1,8),new THREE.MeshBasicMaterial({visible:false}),0,-.6,0,cord,false),CL=1.13,cs={x:0,z:0,vx:0,vz:0};
function smooth(p){const c=new THREE.CatmullRomCurve3(p.map(q=>V(q[0],q[1],0)),false,'centripetal');return c.getPoints(60).map(v=>new THREE.Vector2(Math.max(v.x,.001),v.y))}
function build(){const p=smooth(MODELS[model].pr).reverse();a.geometry?.dispose();b.geometry?.dispose();beam.geometry?.dispose();
 a.geometry=new THREE.LatheGeometry(p,96);b.geometry=new THREE.LatheGeometry(p.map(v=>new THREE.Vector2(v.x*.985,v.y-.012)),96);
 const q=MODELS[model].pr,t=q[0][1],r=q.at(-1)[0];cap.position.y=t+.05;rim.scale.set(r,r,1);rim.position.y=q.at(-1)[1];
 beam.geometry=new THREE.CylinderGeometry(r*.93,r*1.45,1.95,64,1,true);beam.position.y=-.99;
 bulb.position.y=Math.min(.14,t-.25);L.position.y=bulb.position.y-.05;drawWord()}
/* ---------- tafel met alles erop ---------- */
const TOP=-1.33,table=new THREE.Group();table.position.y=TOP;S.add(table);
{const c=document.createElement('canvas');c.width=2048;c.height=512;const g=c.getContext('2d');let z=5;const r=()=>(z=z*16807%2147483647)/2147483647;g.fillStyle='#8a5a38';g.fillRect(0,0,2048,512);
 for(let k=0;k<4;k++){g.fillStyle=`rgba(${r()>.5?'255,220,170':'40,16,4'},${.05+r()*.07})`;g.fillRect(0,k*128,2048,128);for(let i=0;i<70;i++){const y=k*128+r()*128,o=r()*6;g.strokeStyle=`rgba(50,22,8,${.05+r()*.2})`;g.lineWidth=.5+r()*2;g.beginPath();for(let x=0;x<=2048;x+=64)g.lineTo(x,y+Math.sin(x/340+o)*3+Math.sin(x/97+o)*1.2);g.stroke()}g.fillStyle='rgba(20,8,2,.8)';g.fillRect(0,k*128,2048,3)}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;const w=M('#fff',.42,{map:t,envMapIntensity:.35});add(new THREE.BoxGeometry(9,.11,1.95),w,0,-.055,-.1,table);add(new THREE.BoxGeometry(9,2,.06),M('#1a0f09',.8),0,-1.11,.72,table)}
const left=new THREE.Group(),mid=new THREE.Group();table.add(left,mid);
{const bl=M('#f3ede2',.25),lem=M('#f2c21c',.45),leaf=M('#3d6b3a',.6,{side:THREE.DoubleSide});
 const bowl=add(new THREE.LatheGeometry(V2([[0,0],[.13,0],[.14,.03],[.3,.13],[.37,.24],[.35,.24],[.28,.15],[0,.06]]),64),bl,0,0,.05,left);bowl.material.side=THREE.DoubleSide;
 for(const[x,y,z,q]of[[-.15,.2,.02,0],[.13,.2,-.06,1.1],[.02,.21,.17,2],[0,.34,.02,.6]]){const o=add(new THREE.SphereGeometry(.105,28,20),lem,x,y,z+.05,left);o.scale.set(1.28,1,1);o.rotation.set(.3,q,.25);const n=add(new THREE.ConeGeometry(.03,.05,12),lem,.1,0,0,o);n.rotation.z=-1.57}
 const lf=add(new THREE.SphereGeometry(.09,12,8),leaf,.1,.42,.1,left);lf.scale.set(1.3,.1,.6);lf.rotation.set(.3,.5,.4);
 /* vaas met tak */
 add(new THREE.LatheGeometry(V2([[0,0],[.1,0],[.16,.1],[.15,.24],[.06,.36],[.06,.44],[.08,.47],[.065,.47],[.045,.42]]),48),M('#22313a',.15),-.62,0,-.3,left);
 const br=new THREE.CatmullRomCurve3([V(-.62,.4,-.3),V(-.6,.75,-.3),V(-.7,1.1,-.25),V(-.55,1.45,-.3)]);add(new THREE.TubeGeometry(br,24,.012,6),M('#5b3a24'),0,0,0,left);
 for(let i=0;i<13;i++){const p=br.getPoint(.25+i*.06),s=i%2?1:-1,l=add(new THREE.SphereGeometry(.1,12,8),leaf,p.x+s*.09,p.y+.03,p.z+(i%3-1)*.06,left);l.scale.set(1,.09,.5);l.rotation.set(.5*(i%3-1),.4*(i%3),s*.5)}
 /* boeken en kopje */
 for(const[i,c,w,r]of[[0,'#e9ddc7',.52,.06],[1,'#2b5c6b',.46,-.1],[2,'#d9583a',.42,.14]]){const k=add(new THREE.BoxGeometry(w,.065,.34),M(c,.7),0,.034+i*.069,0,mid);k.rotation.y=r;const p=add(new THREE.BoxGeometry(w-.02,.045,.33),M('#fbf5e6',.9),.008,0,.008,k)}
 add(new THREE.LatheGeometry(V2([[0,0],[.06,0],[.09,.05],[.098,.13],[.088,.13],[.08,.05],[0,.02]]),40),bl,0,.205,0,mid);add(new THREE.CylinderGeometry(.085,.085,.005,32),M('#3a1d0e',.15),0,.31,0,mid,false);const h=add(new THREE.TorusGeometry(.04,.012,10,24),bl,.105,.275,0,mid)}
/* stoom */
const puff=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),q=g.createRadialGradient(32,32,0,32,32,32);q.addColorStop(0,'rgba(255,255,255,.5)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();
const steam=[...Array(6)].map((_,i)=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:puff,transparent:true,depthWrite:false,opacity:0}));s.userData.o=i/6;mid.add(s);return s});
/* ---------- kat (zie kat.js) ---------- */
const kat=await makeCat({shells:innerWidth<760?9:16,brass}),cat=kat.cat;table.add(cat);
const catHit=add(new THREE.BoxGeometry(.6,1.05,.6),new THREE.MeshBasicMaterial({visible:false}),0,.5,0,cat,false);
/* mot */
const moth=new THREE.Group();moth.scale.setScalar(.7);S.add(moth);const mw=[-1,1].map(s=>{const g=new THREE.Group();moth.add(g);const w=add(new THREE.CircleGeometry(.05,16),M('#e9dcc0',.9,{side:THREE.DoubleSide,emissive:'#ffdca0',emissiveIntensity:.35}),s*.04,0,0,g,false);w.rotation.x=-1.57;w.scale.set(1,1.3,1);return{g,s}});add(new THREE.CapsuleGeometry(.011,.045,4,8),M('#8b7350'),0,0,0,moth,false).rotation.x=1.57;
const TC=new THREE.Color(),W=new THREE.Color(),P=V(),Q=V();let pull=0,pv=0,ang=0,av=0,glow=0,mx=0,my=0,swap=null,rest=0,tall=false;
function layout(){const w=innerWidth,h=innerHeight;R.setSize(w,h);C.aspect=w/h;
 tall=w<760;const barH=tall?$('#bar').offsetHeight:130;
 C.position.z=tall?8.8:7;C.setViewOffset(w,h,0,barH/2,w,h);C.updateProjectionMatrix();
 const vh=2*Math.tan(C.fov*Math.PI/360)*(C.position.z+1.24),vw=vh*C.aspect;
 const ww=Math.min(vw*.94,7.2);wordMesh.scale.setScalar(ww);wordMesh.position.y=tall?-.28:-.36;rest=LEN+(tall?.8:.72);
 const half=Math.tan(C.fov*Math.PI/360)*C.position.z*C.aspect;
 cat.position.set(tall?.65:.91,0,.12);cat.scale.setScalar(tall?1:1.2);cat.rotation.y=-.3;
 left.position.set(tall?-.46:-Math.min(2.15,half-.75),0,0);left.scale.setScalar(tall?.72:1);mid.position.set(tall?9:-1.02,0,.3);mid.visible=!tall}
addEventListener('resize',layout);
const ray=new THREE.Raycaster(),pt=new THREE.Vector2();let drag=null;
const cast=e=>{pt.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);ray.setFromCamera(pt,C);return ray.intersectObjects([hit,a,catHit])[0]?.object};
const el=R.domElement;
el.onpointerdown=e=>{const o=cast(e);if(!o)return;if(o===catHit)return catPull();drag={o,y:e.clientY,x:e.clientX,t:0};el.setPointerCapture(e.pointerId)};
el.onpointermove=e=>{mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5;if(!drag){const o=cast(e);el.style.cursor=o===catHit?'pointer':o?'grab':'';return}
 if(drag.o===hit){drag.t=Math.max(0,Math.min(.35,(e.clientY-drag.y)/250));pull=drag.t}else ang=Math.max(-.16,Math.min(.16,(e.clientX-drag.x)/2500))};
el.onpointerup=el.onpointercancel=()=>{if(!drag)return;if(drag.o===hit)tug();else av=0;drag=null};
function tug(){if(kat.st.job!==2&&kat.st.job)kat.st.job=0;on=!on;$('#hint').classList.add('off');if(pull<.15)pv=1.6;if(!calm)av+=.35;click()}
function catPull(){if(!swap)kat.pull()}
addEventListener('keydown',e=>{if(e.key===' '&&e.target===document.body){e.preventDefault();tug()}});
let ac;function click(){try{ac??=new AudioContext();if(ac.state==='suspended')return ac.resume();const t=ac.currentTime;for(const[d,f]of[[0,1900],[.05,1200]]){const o=ac.createOscillator(),g=ac.createGain();o.type='square';o.frequency.value=f;g.gain.setValueAtTime(.05,t+d);g.gain.exponentialRampToValueAtTime(.0001,t+d+.02);o.connect(g).connect(ac.destination);o.start(t+d);o.stop(t+d+.03)}}catch{}}
/* lamp die naar de winkelwagen vliegt */
const fly=[];function send(){if(calm)return;const m=shadeOut.clone(),g=new THREE.Group(),o=new THREE.Mesh(a.geometry.clone(),m);g.add(o);add(new THREE.CylinderGeometry(.05,.09,.16,24),brass,0,cap.position.y,0,g);hang.getWorldPosition(g.position);S.add(g);const r=$('#cartBtn').getBoundingClientRect();P.set((r.left+r.width/2)/innerWidth*2-1,1-(r.top+22)/innerHeight*2,.5).unproject(C).sub(C.position).normalize().multiplyScalar(4).add(C.position);fly.push({g,o,m,a:g.position.clone(),b:P.clone(),t:0})}
let last=0,T0=0;const ease=x=>1-(1-x)**3,beadRest=V(),look=V(),DOWN=V(0,-1,0),cq=new THREE.Quaternion();
function catFrame(dt,t){
 /* waar de kraal in rust hangt, en waar de kat naar kijkt */
 beadRest.set(0,-CL,0).add(cord.position);hang.localToWorld(beadRest);bead.getWorldPosition(Q);
 if(!kat.st.job&&!(drag&&drag.o===hit)){const c=t%13;if(on&&c>6)Q.copy(moth.position);else if(c<4)Q.set(mx*5,.2-my*3.4,4)}look.lerp(Q,1-Math.exp(-dt*9));
 kat.squint=Math.max(0,(kat.squint||0)-dt*1.3);
 kat.step(dt,{look,bead:beadRest,light:glow});kat.U.rim.value.setRGB(.5,.33,.2).multiplyScalar(glow*.2).add(CO.setRGB(.1,.16,.3).multiplyScalar((1-glow)*.34));
 if(kat.st.hook){ /* de kraal zit vast aan de poot */
  kat.tip.getWorldPosition(P);hang.worldToLocal(P).sub(cord.position);const k=Math.min(1,(kat.st.jt-1.2)/.07),L0=P.length();P.normalize();const ox=cs.x,oz=cs.z;cs.x+=(Math.asin(Math.max(-.9,Math.min(.9,P.x)))-cs.x)*k;cs.z+=(Math.asin(Math.max(-.9,Math.min(.9,P.z)))-cs.z)*k;cs.vx=(cs.x-ox)/Math.max(dt,.001)*.5;cs.vz=(cs.z-oz)/Math.max(dt,.001)*.5;
  const p0=pull;pull+=(Math.max(-.05,L0-CL)-pull)*k;pv=0;if(kat.st.jt>1.47&&kat.st.job===1){kat.st.job=2;tug();if(on)kat.squint=.42}}
 else{const n=4,h=dt/n;for(let i=0;i<n;i++){cs.vx+=(-30*cs.x-1.5*cs.vx-av*1.2)*h;cs.x+=cs.vx*h;cs.vz+=(-30*cs.z-1.5*cs.vz)*h;cs.z+=cs.vz*h}}
 P.set(Math.sin(cs.x),-Math.sqrt(Math.max(.05,1-Math.sin(cs.x)**2-Math.sin(cs.z)**2)),Math.sin(cs.z));cord.quaternion.setFromUnitVectors(DOWN,P);const l=CL+pull;string.scale.y=l;string.position.y=-l/2;bead.position.y=-l}
const CO=new THREE.Color();
function frame(now){const dt=Math.min(.033,(now-last)/1000||.016);last=now;T0+=dt;const t=T0;
 if(!(drag&&drag.o===hit)&&!kat.st.hook){pv+=(-260*pull-16*pv)*dt;pull+=pv*dt}
 if(!(drag&&drag.o===a)){av+=(-22*ang-.9*av)*dt;ang+=av*dt}
 rig.rotation.z=ang*.4;hang.rotation.z=ang*.8;
 /* ander model: oude lamp omhoog, nieuwe komt zakken */
 let up=0;if(swap){swap.t+=dt*2.1;if(swap.t>=1&&!swap.d){swap.d=1;model=swap.m;build();av+=.5}if(swap.t>=2)swap=null;else up=swap.t<1?swap.t**2*2.6:(1-ease(swap.t-1))*2.6}rig.position.y=rest+up;
 glow+=((on?1:0)-glow)*(1-Math.exp(-dt*(on?14:20)));const fl=glow*(1+Math.sin(t*31)*.006);
 L.intensity=fl*24;bulbM.emissiveIntensity=fl*3.2;shadeIn.emissiveIntensity=fl*.55;beamM.uniforms.g.value=fl;amb.intensity=.1+glow*.42;key.intensity=.05+glow*.62;moon.intensity=(1-glow)*2.6;S.environmentIntensity=.14+glow*.45;cream.emissiveIntensity=.12+(1-glow)*.35;
 if(paint.uR.value<30){paint.uR.value+=dt*(5+paint.uR.value*2.2);if(paint.uR.value>14){paint.uA.value.copy(paint.uB.value);paint.uR.value=30}}
 TC.set(COLS[col][1]);const k=calm?1:1-Math.exp(-dt*7);shadeOut.color.lerp(TC,k);W.set(col==='boter'?'#2a211a':'#ffffff');wordMesh.material.color.lerp(W,k);
 const mr=.5+Math.sin(t*.7)*.16,ma=t*2.3;moth.visible=glow>.3;L.getWorldPosition(P);moth.position.set(P.x+Math.cos(ma)*mr,P.y-.36+Math.sin(t*3.1)*.14,P.z+.25+Math.sin(ma)*mr*.7);moth.rotation.y=-ma;mw.forEach(w=>w.g.rotation.z=w.s*(.5+Math.sin(t*42)*.8));
 steam.forEach((s,i)=>{const q=(t*.22+s.userData.o)%1;s.position.set(Math.sin(q*5+i)*.035,.34+q*.5,0);s.scale.setScalar(.07+q*.16);s.material.opacity=Math.sin(q*Math.PI)*.16*(.25+glow)});
 catFrame(dt,t);
 for(let i=fly.length;i--;){const f=fly[i];f.t+=dt*1.5;const e=f.t<1?f.t*f.t*(3-2*f.t):1;f.g.position.lerpVectors(f.a,f.b,e);f.g.position.y-=Math.sin(e*Math.PI)*.35;f.g.position.z+=Math.sin(e*Math.PI)*.7;f.g.rotation.set(e*.7,e*6,0);f.g.scale.setScalar(1-e*.86);if(f.t>=1){S.remove(f.g);f.o.geometry.dispose();f.m.dispose();fly.splice(i,1);const c=$('#cartBtn');c.classList.remove('hop');void c.offsetWidth;c.classList.add('hop')}}
 C.position.x+=(mx*.7-C.position.x)*.05;C.position.y+=(.1-my*.25-C.position.y)*.05;C.lookAt(0,0,-.6);
 R.render(S,C);
 if(!$('#hint').classList.contains('off')){P.set(.34,-.27,.1);hang.localToWorld(P).project(C);$('#hint').style.left=(P.x+1)/2*innerWidth+'px';$('#hint').style.top=(1-P.y)/2*innerHeight+'px'}
 if(!window.__hold)requestAnimationFrame(frame)}
if(location.hash==='#test')window.__z={kat,hang,bead,frame,C,S,R,tug,catPull,cat,get on(){return on}};

/* ---------- winkel ---------- */
function ui(model0){const mm=model0||model;
 $('#models').innerHTML=Object.entries(MODELS).map(([k,m])=>`<button data-m="${k}" aria-pressed="${k===mm}">${m.n}</button>`).join('');
 $('#cols').innerHTML=Object.entries(COLS).map(([k,c])=>`<button data-c="${k}" aria-pressed="${k===col}" aria-label="${c[0]}" title="${c[0]}" style="--c:${c[1]}"><i></i></button>`).join('');
 $('#spec').textContent=MODELS[mm].s+', kleur '+COLS[col][0].toLowerCase();$('#price').textContent=eur(MODELS[mm].p)}
let opening;$('#models').onclick=e=>{const k=e.target.closest('button')?.dataset.m;if(!k||k===(swap?.m??model))return;if(calm){model=k;build()}else swap={m:k,t:0};ui(k);$(`[data-m=${k}]`).focus()};
$('#cols').onclick=e=>{const k=e.target.closest('button')?.dataset.c;if(!k||k===col)return;paint.uA.value.copy(paint.uR.value>4?paint.uB.value:paint.uA.value);paint.uB.value.set(COLS[k][1]);paint.uR.value=calm?30:.2;if(calm)paint.uA.value.copy(paint.uB.value);col=k;ui(swap?.m);$(`[data-c=${k}]`).focus()};
const n=()=>cart.reduce((s,l)=>s+l.q,0),sub=()=>cart.reduce((s,l)=>s+l.q*MODELS[l.m].p,0),ship=()=>sub()>=150?0:6.95;
function icon(l){const p=MODELS[l.m].pr,f=p.map(q=>[28+q[0]*20,38-q[1]*30]),r=p.map(q=>[28-q[0]*20,38-q[1]*30]).reverse();return `<svg viewBox="0 0 56 56" aria-hidden="true"><path d="M28 0V20" stroke="#1c1a18" stroke-width="1.5"/><path d="M${[...f,...r].map(q=>q.map(v=>v.toFixed(1)).join(' ')).join('L')}Z" fill="${COLS[l.c][1]}"/></svg>`}
function draw(){localStorage.trekkoord=JSON.stringify(cart);$('#cartBtn').textContent=`Winkelwagen (${n()})`;
 $('#lines').innerHTML=cart.length?cart.map((l,i)=>`<li>${icon(l)}<div><b>${MODELS[l.m].n}</b>, ${COLS[l.c][0].toLowerCase()}<br><span class="qty"><button data-i="${i}" data-d="-1" aria-label="Eén minder">−</button><span>${l.q}</span><button data-i="${i}" data-d="1" aria-label="Eén meer">+</button></span></div><span>${eur(l.q*MODELS[l.m].p)}</span></li>`).join(''):'<li style="display:block;border:0" class="empty">Nog leeg. Kies een lamp en een kleur.</li>';
 const s=cart.length?`<span>Verzending${ship()?'':' (vanaf € 150 gratis)'}</span><span>${ship()?eur(ship()):'Gratis'}</span><b>Totaal</b><b>${eur(sub()+ship())}</b>`:'';
 $('#sum').innerHTML=$('#sum2').innerHTML=s;$('#toPay').hidden=!cart.length}
const show=p=>['p1','p2','p3'].forEach(k=>$('#'+k).hidden=k!==p),D=$('#cart');
$('#add').onclick=()=>{const m=swap?.m??model,l=cart.find(l=>l.m===m&&l.c===col);l?l.q=Math.min(99,l.q+1):cart.push({m,c:col,q:1});draw();send();clearTimeout(opening);opening=setTimeout(()=>{if(D.open)return;show('p1');D.showModal()},calm?0:850)};
$('#cartBtn').onclick=()=>{draw();show('p1');D.showModal()};
D.onclick=e=>{if(e.target===D||e.target.closest('[data-x]'))D.close()};
$('#lines').onclick=e=>{const b=e.target.closest('[data-i]');if(!b)return;const l=cart[b.dataset.i];l.q=Math.min(99,l.q+ +b.dataset.d);if(l.q<1)cart.splice(b.dataset.i,1);draw()};
$('#toPay').onclick=()=>{show('p2');$('#fn').focus()};
$('#p2').onsubmit=e=>{e.preventDefault();const R={fn:[v=>v.length>1,'Vul je naam in.'],fe:[v=>/^\S+@\S+\.\S+$/.test(v),'Vul een e-mailadres in, zoals naam@voorbeeld.nl.'],fp:[v=>/^\d{4}\s?[a-z]{2}$/i.test(v),'Zoals 1234 AB.'],fh:[v=>/^\d/.test(v),'Vul je huisnummer in.']};
 let first;for(const k in R){const i=$('#'+k),ok=R[k][0](i.value.trim());i.nextElementSibling.textContent=ok?'':R[k][1];i.setAttribute('aria-invalid',!ok);if(!ok)first??=i}
 if(first)return first.focus();
 $('#done').textContent=`Bedankt ${$('#fn').value.trim()}. Het totaal is ${eur(sub()+ship())}. Dit is een voorbeeldwinkel, er is niets verstuurd of afgerekend.`;cart=[];draw();e.target.reset();show('p3')};
ui();draw();shadeOut.color.set(COLS[col][1]);
document.fonts.load('700 100px "Familjen Grotesk"').catch(()=>{}).then(()=>{build();layout();rig.position.y=rest;requestAnimationFrame(frame);setTimeout(()=>{if(!on)calm?tug():catPull()},1700)});
document.fonts.ready.then(()=>layout());
