import * as T from './three.module.js';
const $=s=>document.querySelector(s), calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const hm=m=>String(m/60|0).padStart(2,'0')+':'+String(Math.round(m%60)).padStart(2,'0');
const esc=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
/* ---------- reserveringen ---------- */
const A=1020,Z=1410;
const TB=[[-3,-4.3,2],[.2,-4.3,2],[3.4,-4.3,2],[6.5,-4.3,2],[-2.3,-.6,4],[1.9,-.6,4],[6,-.6,4],[-3.1,3.5,4],[1.6,3.5,8],[6.3,3.5,4]].map(([x,z,n],i)=>({x,z,n,id:i+1}));
const seed=()=>[['Vermeer',2,1,1035],['Bakker',2,3,1065],['Yilmaz',4,5,1050],['De Wit',3,8,1065],['Jansen',4,7,1080],['Familie Smit',7,9,1095],['Okafor',2,2,1110],['Van Dijk',2,4,1125],['Mulder',4,10,1110],['Peters',4,6,1140,'Notenallergie'],['Visser',2,1,1155],['Hendriks',3,5,1185,'Kinderstoel'],['Bos',2,3,1185],['El Amrani',4,8,1200],['Dekker',4,7,1215],['Kok',2,2,1230],['Verjaardag Noor',8,9,1230,'Taart om 22:00'],['Brouwer',2,4,1245]].map((r,i)=>({id:i+1,name:r[0],n:r[1],table:r[2],start:r[3],note:r[4]||''}));
let R; try{R=JSON.parse(localStorage.zilt)}catch{} if(!Array.isArray(R))R=seed();
const save=()=>{try{localStorage.zilt=JSON.stringify(R)}catch{}};
const dur=n=>n<=2?105:120, end=r=>r.start+dur(r.n);
const at=(tb,m)=>R.find(r=>r.table===tb&&r.start<=m&&m<end(r));
const free=(tb,s,n,skip)=>!R.some(r=>r.id!==skip&&r.table===tb&&r.start<s+dur(n)&&s<end(r));
const best=(s,n)=>TB.filter(t=>t.n>=n&&free(t.id,s,n)).sort((a,b)=>a.n-b.n)[0];
const inside=m=>R.reduce((a,r)=>a+(r.start<=m&&m<end(r)?r.n:0),0);
let now=1241,sel=null,moving=null,playing=false;

/* ---------- 3D ---------- */
const ren=new T.WebGLRenderer({canvas:$('#c'),antialias:true,preserveDrawingBuffer:true});
ren.setPixelRatio(Math.min(devicePixelRatio,2));ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;
ren.toneMapping=T.ACESFilmicToneMapping;
const S=new T.Scene();S.background=new T.Color();S.fog=new T.Fog('#000',40,80);
const cam=new T.PerspectiveCamera(26,1,1,120);
const M=(c,r=.75,o={})=>new T.MeshStandardMaterial({color:c,roughness:r,...o});
const add=(g,m,x=0,y=0,z=0,p=S,cast=true)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=cast;o.receiveShadow=true;p.add(o);return o};
const box=(w,h,d)=>new T.BoxGeometry(w,h,d), cyl=(a,b,h,s=24)=>new T.CylinderGeometry(a,b,h,s);
const pts=a=>a.map(p=>new T.Vector2(...p));
const mat={wall:M('#e58f86'),dado:M('#8c1f3b',.55),trim:M('#fbe3d2'),wood:M('#7a3b22',.5),dark:M('#4a1f18',.5),brass:M('#d9a441',.28,{metalness:.75}),cloth:M('#fff6ec',.9),white:M('#ffffff',.35),leaf:M('#2f6b4c',.7),pot:M('#f2c26b'),glass:M('#ffffff',.1,{transparent:true,opacity:.35})};
{const e=new T.Scene(),bx=(c,i,w,h,d,x,y,z)=>{const m=new T.Mesh(box(w,h,d),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i),side:T.DoubleSide}));m.position.set(x,y,z);e.add(m)};bx('#4a1a26',.5,20,10,20,0,3,0);bx('#ffd9a8',9,6,.2,2,0,7.6,0);bx('#ffb56b',6,.2,3,5,-9,4,-2);bx('#ffe9d0',5,5,3,.2,3,4,-9);bx('#ff9c8a',2.5,.2,4,8,9,3,2);S.environment=new T.PMREMGenerator(ren).fromScene(e,.03).texture;S.environmentIntensity=.35}
/* gloed rond lampen en kaarsen */
const glowT=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),a=g.createRadialGradient(64,64,0,64,64,64);a.addColorStop(0,'rgba(255,205,130,.9)');a.addColorStop(.25,'rgba(255,165,80,.32)');a.addColorStop(1,'rgba(255,130,50,0)');g.fillStyle=a;g.fillRect(0,0,128,128);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t})();
const glows=[],bulbS=new T.MeshBasicMaterial({color:'#ffe1a8'});function glow(x,y,z,size,p=S,k=1){const m=new T.Sprite(new T.SpriteMaterial({map:glowT,blending:T.AdditiveBlending,depthWrite:false,transparent:true,opacity:0,fog:false}));m.position.set(x,y,z);m.scale.setScalar(size);m.userData.k=k;p.add(m);glows.push(m);return m}
/* vloer */
{const c=document.createElement('canvas');c.width=c.height=1024;const g=c.getContext('2d'),Q=256;
for(let i=0;i<4;i++)for(let j=0;j<4;j++){const d=(i+j)%2;g.save();g.beginPath();g.rect(i*Q,j*Q,Q,Q);g.clip();g.fillStyle=d?'#f7e3d3':'#9e3346';g.fillRect(i*Q,j*Q,Q,Q);
 for(let n=0;n<7;n++){g.strokeStyle=d?`rgba(170,105,90,${.08+Math.random()*.16})`:`rgba(255,190,180,${.06+Math.random()*.16})`;g.lineWidth=.6+Math.random()*3;g.beginPath();let x=i*Q+Math.random()*Q,y=j*Q-10;g.moveTo(x,y);while(y<j*Q+Q+10){x+=(Math.random()-.5)*60;y+=20+Math.random()*30;g.lineTo(x,y)}g.stroke()}g.restore();g.strokeStyle='#5a1626';g.lineWidth=3;g.strokeRect(i*Q,j*Q,Q,Q)}
const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(5,3.75);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;
const f=add(box(17,.5,12.5),[mat.dado,mat.dado,M('#fff',.2,{map:t,envMapIntensity:1.1}),mat.dado,mat.dado,mat.dado],.1,-.25,.1,S,false);f.receiveShadow=true}
/* behang */
{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,256,256);g.strokeStyle='#c9857f';for(let j=-1;j<6;j++)for(let i=-1;i<5;i++)for(const q of[30,20,10]){g.lineWidth=q===30?3:1.5;g.globalAlpha=q===30?.55:.35;g.beginPath();g.arc(i*64+(j%2?32:0)+32,j*64*.78+64,q,Math.PI,0);g.stroke()}
const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(.85,.85);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;mat.wall.map=t}
const ground=add(new T.CircleGeometry(90,48),M('#fff',1,{envMapIntensity:0}),0,-.5,0,S,false);ground.rotation.x=-Math.PI/2;
/* straat, grachtenhuizen en lantaarns in de mist */
{const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');g.fillStyle='#b9a6ab';g.fillRect(0,0,512,512);for(let j=0;j<16;j++)for(let i=-1;i<9;i++){const v=215+Math.random()*40|0;g.fillStyle=`rgb(${v},${v-6},${v-4})`;g.beginPath();g.roundRect(i*64+(j%2)*32+3,j*32+3,58,26,8);g.fill()}const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(46,46);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;ground.material.map=t}
const town=M('#fff',1,{envMapIntensity:0}),winM=new T.MeshBasicMaterial({color:'#ffc981'}),winD=new T.MeshBasicMaterial({color:'#3a1a2c'});
function house(x,z,ry,w,h,k){const g=new T.Group();g.position.set(x,-.5,z);g.rotation.y=ry;S.add(g);const s=new T.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(w/2,h);
 if(k%3===0){for(let i=1;i<=4;i++){s.lineTo(w/2-(i-1)*w*.1,h+i*.6);s.lineTo(w/2-i*w*.1,h+i*.6)}for(let i=4;i>=1;i--){s.lineTo(-w/2+i*w*.1,h+i*.6);s.lineTo(-w/2+(i-1)*w*.1,h+i*.6)}}
 else if(k%3===1){s.bezierCurveTo(w*.42,h+.9,w*.2,h+.6,w*.18,h+2.1);s.absarc(0,h+2.1,w*.18,0,Math.PI,false);s.bezierCurveTo(-w*.2,h+.6,-w*.42,h+.9,-w/2,h)}else{s.lineTo(0,h+2.6)}
 s.lineTo(-w/2,h);s.closePath();add(new T.ExtrudeGeometry(s,{depth:5,bevelEnabled:false}),town,0,0,-5,g,false);
 for(let y=1.3;y<h-.6;y+=2)for(const q of[-.3,0,.3]){const on=(k*7+y*3+q*10|0)%3!==0;add(new T.PlaneGeometry(w*.17,1.25),on?winM:winD,q*w,y+.3,.03,g,false)}}
for(let i=0,x=-31;x<24;i++){const w=3.4+(i*7%4)*.45;house(x+w/2,-19-(i%2)*.5,0,w,7.5+(i*5%4)*1.2,i);x+=w+.06}
for(let i=0,z=-13;z<30;i++){const w=3.4+(i*5%4)*.45;house(-22-(i%2)*.5,z+w/2,Math.PI/2,w,7+(i*3%4)*1.2,i+1);z+=w+.06}
const streetL=[[-11.5,-9.5],[3,-10.5],[13,-8],[-12.5,7],[13.5,9.5]];
/* stenen die de zaak eerst dicht houden en dan openbreken */
const shell=new T.Group();S.add(shell);const bricks=[];
function bevel(w,h,d){const s=new T.Shape(),b=.07;s.moveTo(-w/2+b,-h/2+b);s.lineTo(w/2-b,-h/2+b);s.lineTo(w/2-b,h/2-b);s.lineTo(-w/2+b,h/2-b);s.closePath();const g=new T.ExtrudeGeometry(s,{depth:d-2*b,bevelSize:b,bevelThickness:b,bevelSegments:2});g.translate(0,0,-(d-2*b)/2);return g}
{const stone=['#b5485a','#a8394b','#c25a66'].map(c=>M(c,.8)),roof=['#6d1a30','#7d2239','#5d1428'].map(c=>M(c,.7));
const put=(g,m,x,y,z,rx,ry,dir)=>{const o=add(g,m,x,y,z,shell);o.rotation.set(rx,ry,0);const q=Math.random;bricks.push({o,p:o.position.clone(),r:o.rotation.clone(),d:new T.Vector3(...dir).add(new T.Vector3((q()-.5)*1.2,(q()-.2)*1.1,(q()-.5)*1.2)).multiplyScalar(5+q()*5),s:new T.Vector3(q()-.5,q()-.5,q()-.5).multiplyScalar(3),t:q()*.9+Math.hypot(x-2,z-2)*.05})};
const rf=bevel(2.75,2.5,.36),gs={};
const lay=(L0,L1,k,f)=>{const w=1.72,g=.03;for(let x=L0-(k%2?w/2:0);x<L1-.1;x+=w){const a=Math.max(x,L0),b=Math.min(x+w,L1);if(b-a<.3)continue;const q=(b-a-g).toFixed(2);f(gs[q]??=bevel(+q,.8,.42),(a+b)/2)}};
for(let k=0;k<6;k++){const y=.1+k*.83-.1;let i=k;lay(-8.3,8.72,k,(g,x)=>put(g,stone[(i++*2+k)%3],x,y+.1,6.3,0,0,[0,.15,1]));lay(-6.3,6.08,k,(g,z)=>put(g,stone[(i++*2+k)%3],8.5,y+.1,z,0,Math.PI/2,[1,.15,0]))}
for(let i=0;i<6;i++)for(let j=0;j<5;j++)put(rf,roof[(i*2+j)%3],-6.9+i*2.8,4.98,-5+j*2.56,-Math.PI/2,0,[(i-2.5)*.16,1.1,(j-2)*.16])}
const burst=new T.PointLight('#ffb45e',0,30,1.1);burst.position.set(1,2.2,1);S.add(burst);
const GAP=new T.Vector3();let intro=calm?9:0;
function crack(dt){if(intro>7)return;intro+=dt;const e=u=>u<0?0:u>1?1:u*u*(3-2*u);burst.intensity=70*e((intro-.5)/1)*(1-e((intro-3.1)/2.2));
 for(const b of bricks){const k=e((intro-.7)/1.1)*.055,u=Math.max(0,intro-1.9-b.t),f=u*u/(u+.9);GAP.set(b.p.x,b.p.y-2,b.p.z).multiplyScalar(k);b.o.position.copy(b.p).add(GAP).addScaledVector(b.d,f*.75);b.o.rotation.set(b.r.x+b.s.x*f*.5,b.r.y+b.s.y*f*.5,b.s.z*f*.5);const sc=1-e((u-1.1)/1.3);b.o.scale.setScalar(Math.max(.001,sc));b.o.visible=sc>.01}
 document.body.classList.toggle('closed',intro<3.6);if(intro>7)shell.visible=false}
if(calm)shell.visible=false;
/* muren met boogramen */
const skyMat=new T.MeshBasicMaterial({transparent:true,opacity:.55});
const leaf=new T.Group();leaf.userData={a:0,v:0};
function wall(len,h,holes){const s=new T.Shape();s.moveTo(0,0);for(const [x,y,w,hh,door] of holes)if(door){s.lineTo(x-w/2,0);s.lineTo(x-w/2,hh);s.absarc(x,hh,w/2,Math.PI,0,true);s.lineTo(x+w/2,0)}s.lineTo(len,0);s.lineTo(len,h);s.lineTo(0,h);s.closePath();
 for(const [x,y,w,hh,door] of holes){if(door)continue;const p=new T.Path();p.moveTo(x-w/2,y);p.lineTo(x+w/2,y);p.lineTo(x+w/2,y+hh);p.absarc(x,y+hh,w/2,0,Math.PI,false);p.closePath();s.holes.push(p)}
 const g=new T.Group();add(new T.ExtrudeGeometry(s,{depth:.35,bevelEnabled:false,curveSegments:24}),mat.wall,0,0,0,g);
 add(box(len,.14,.5),mat.trim,len/2,h+.07,.17,g);
 for(const [x,y,w,hh,door] of holes){const r=add(new T.TorusGeometry(w/2,.07,8,28,Math.PI),mat.trim,x,y+hh,.36,g);
  for(const s of[-1,1])add(box(.14,hh,.14),mat.trim,x+s*w/2,y+hh/2,.36,g);
  const y0=door?y+hh:y,gs=new T.Shape();gs.moveTo(x-w/2,y0);gs.lineTo(x+w/2,y0);gs.lineTo(x+w/2,y+hh);gs.absarc(x,y+hh,w/2,0,Math.PI,false);const pane=add(new T.ShapeGeometry(gs,20),skyMat,0,0,.1,g,false);pane.receiveShadow=false;
  if(door){ /* echte deur: draait naar buiten open, met drempel en bovenlicht */
   add(box(w+.02,.1,.16),mat.trim,x,hh,.24,g);add(box(.06,w/2,.06),mat.trim,x,hh+w/4,.2,g);add(box(w+.1,.05,.46),mat.brass,x,.012,.2,g);add(box(w+.5,.2,1.1),mat.dark,x,-.32,-.55,g);
   const W=w-.16,D=.09;leaf.position.set(x-W/2,.045,.2);g.add(leaf);const L=(a,b,c,m,px,py,pz=0)=>add(box(a,b,c),m,px,py,pz,leaf),hh1=hh-.1;
   L(.16,hh1,D,mat.dado,.08,hh1/2);L(.16,hh1,D,mat.dado,W-.08,hh1/2);L(W-.32,.2,D,mat.dado,W/2,.1);L(W-.32,.16,D,mat.dado,W/2,1.02);L(W-.32,.16,D,mat.dado,W/2,hh1-.08);
   L(W-.32,.74,D*.5,mat.dado,W/2,.57);L(W-.62,.46,D*.86,mat.dado,W/2,.57);L(W-.32,.3,D,mat.brass,W/2,.1).scale.set(.98,.5,1.12);
   const gl=add(new T.PlaneGeometry(W-.32,hh1-1.26),skyMat,W/2,1.1+(hh1-1.26)/2,0,leaf,false);gl.receiveShadow=false;L(.045,hh1-1.26,.05,mat.trim,W/2,1.1+(hh1-1.26)/2);L(W-.32,.045,.05,mat.trim,W/2,1.1+(hh1-1.26)*.5);
   for(const q of[-1,1]){add(new T.SphereGeometry(.06,18,12),mat.brass,W-.08,1.03,q*.12,leaf);add(cyl(.02,.02,.1,10),mat.brass,W-.08,1.03,q*.07,leaf).rotation.x=Math.PI/2}}
  else{add(box(w+.3,.1,.34),mat.trim,x,y,.42,g);add(box(.06,hh+w/2,.06),mat.trim,x,y+(hh+w/2)/2,.2,g);add(box(w,.06,.06),mat.trim,x,y+hh*.55,.2,g)}}
 return g}
const H=4.7;
const back=wall(16.6,H,[[5,1.5,1.9,1.5],[8.2,1.5,1.9,1.5],[11.4,1.5,1.9,1.5],[14.5,1.5,1.9,1.5]]);back.position.set(-8.2,0,-6.35);S.add(back);
const left=wall(12.6,H,[[2.6,0,1.9,2.5,1]]);left.rotation.y=Math.PI/2;left.position.set(-8.35,0,6.3);S.add(left);
add(box(16.2,1.15,.12),mat.dado,.1,.57,-5.95);add(box(16.2,.09,.2),mat.trim,.1,1.17,-5.93);
add(box(.12,1.15,7.6),mat.dado,-7.95,.57,-2.1);add(box(.2,.09,7.6),mat.trim,-7.93,1.17,-2.1);
/* bar */
{const b=new T.Group();b.position.set(-6.5,0,-2.3);S.add(b);
 add(box(.8,1.05,5.6),mat.wood,0,.52,0,b);for(let i=0;i<7;i++)add(box(.05,.75,.6),mat.dark,.41,.55,-2.35+i*.78,b);
 add(box(1.05,.08,5.9),M('#fbe9dc',.2),0,1.1,0,b);add(cyl(.025,.025,5.6,8),mat.brass,.56,.22,0,b).rotation.x=Math.PI/2;
 for(let i=0;i<4;i++){const z=-2+i*1.3;add(cyl(.2,.2,.09),mat.dado,.95,.78,z,b);add(cyl(.03,.03,.75,8),mat.brass,.95,.38,z,b);add(cyl(.2,.22,.03),mat.brass,.95,.02,z,b)}
 const cols=['#2f6b4c','#d9a441','#8c1f3b','#4f8fa8','#f0e2c8','#c9532f'];
 for(let k=0;k<3;k++){add(box(.36,.06,5.2),mat.dark,-1.25,1.75+k*.72,0,b);for(let i=0;i<19;i++){const h=.28+((i*7+k*5)%5)*.045,c=cols[(i*3+k*2)%6],m=M(c,.15,{emissive:c,emissiveIntensity:.15});add(cyl(.065,.065,h,12),m,-1.22,1.78+k*.72+h/2,-2.4+i*.265,b);add(cyl(.025,.03,.13,8),m,-1.22,1.78+k*.72+h+.05,-2.4+i*.265,b)}}
 add(new T.SphereGeometry(.24,20,14,0,7,0,1.6),mat.brass,0,1.14,-1.9,b);
 for(const z of[.2,.5,.8,1.1])add(new T.LatheGeometry(pts([[0,0],[.07,0],[.015,.03],[.015,.14],[.08,.2],[.07,.32]]),14),mat.glass,.2,1.14,z,b,false)}
/* hanglampen */
const shade=M('#ffd9a0',.5,{emissive:'#ffb052',emissiveIntensity:0,side:T.DoubleSide});const pend=[];
for(const [x,z] of[[-6.3,-3.9],[-6.3,-2.3],[-6.3,-.7]]){add(cyl(.012,.012,1.4,6),mat.dark,x,4.05,z,S,false);add(new T.SphereGeometry(.3,24,16),shade,x,3.15,z,S,false);const l=new T.PointLight('#ffb366',0,7,1.6);l.position.set(x,2.8,z);S.add(l);pend.push(l)}
for(const[x,z]of streetL){add(cyl(.05,.09,3.6,10),mat.dark,x,1.3,z);add(cyl(.13,.17,.25,10),mat.dark,x,-.38,z);add(cyl(.17,.1,.4,6),bulbS,x,3.3,z,S,false);add(new T.ConeGeometry(.22,.2,6),mat.dark,x,3.6,z);glow(x,3.3,z,3.4,S,.8);}
/* inrichting */
const teal=M('#1f5d5c',.8,{side:T.DoubleSide}),bulb=M('#ffe2b0',.4,{emissive:'#ffb04d',emissiveIntensity:0});
function drape(x,s){const g=new T.PlaneGeometry(.62,3.15,26,12),p=g.attributes.position;for(let i=0;i<p.count;i++){const u=p.getX(i),v=(p.getY(i)+1.575)/3.15,w=.55+.45*Math.abs(v-.32)*1.5;p.setX(i,u*w-s*(1-w)*-.16);p.setZ(i,Math.sin(u*48)*.05*w+.06)}g.computeVertexNormals();add(g,teal,x,2.05,-5.86);const b=add(new T.TorusGeometry(.17,.022,8,20),mat.brass,x+s*.03,1.5,-5.8);b.rotation.x=1.57;b.scale.set(1.05,.55,1)}
for(const x of[-3.2,0,3.2,6.3]){for(const s of[-1,1])drape(x+s*1.13,s);const k=add(cyl(.03,.03,2.9,10),mat.brass,x,3.68,-5.78);k.rotation.z=Math.PI/2;for(const s of[-1,1])add(new T.SphereGeometry(.06,12,10),mat.brass,x+s*1.45,3.68,-5.78)}
for(let i=0;i<13;i++){const w=.98,x=-7.3+i*1.22;for(const[a,b,c,d]of[[w,.035,0,.37],[w,.035,0,-.37],[.035,.74,w/2,0],[.035,.74,-w/2,0]])add(box(a,b,.04),M('#a83450',.5),x+c,.6+d,-5.87)}
for(let i=0;i<6;i++){const w=.98,z=-5.2+i*1.22;for(const[a,b,c,d]of[[w,.035,0,.37],[w,.035,0,-.37],[.035,.74,w/2,0],[.035,.74,-w/2,0]])add(box(.04,b,a),M('#a83450',.5),-7.87,.6+d,z+c)}
/* wandlampen tussen de ramen */
for(const x of[-1.6,1.6,4.75]){add(cyl(.09,.09,.05,20),mat.brass,x,2.55,-5.95).rotation.x=1.57;add(new T.TorusGeometry(.12,.016,8,16,Math.PI),mat.brass,x,2.55,-5.82).rotation.set(0,1.57,Math.PI);add(new T.LatheGeometry(pts([[.05,0],[.1,.1],[.14,.2]]),20),shade,x,2.56,-5.7,S,false);glow(x,2.68,-5.66,1.5,S,.8)}
for(const z of[-3.9,-2.3,-.7])glow(-6.3,3.15,z,2.1,S,.75);
/* lampjesslinger */
{const wire=[];for(const[ax,az,bx2,bz,n]of[[-7.9,-5.9,-.05,-5.9,2],[-.05,-5.9,7.9,-5.9,2],[-7.9,5.9,-7.9,-5.9,3]])for(let k=0;k<n;k++){const P=[];for(let i=0;i<=14;i++){const u=i/14,v=(k+u)/n;P.push(new T.Vector3(ax+(bx2-ax)*v,4.45-Math.sin(u*Math.PI)*.34,az+(bz-az)*v))}add(new T.TubeGeometry(new T.CatmullRomCurve3(P),28,.012,5),mat.dark,0,0,0,S,false);for(let i=1;i<14;i+=2){const p=P[i];add(new T.SphereGeometry(.055,12,10),bulb,p.x,p.y-.07,p.z,S,false);glow(p.x,p.y-.07,p.z,.55,S,.7)}}}
/* lichtbord */
let neon;document.fonts.load('400 200px Caprasimo').then(()=>{const c=document.createElement('canvas');c.width=1024;c.height=512;const g=c.getContext('2d');g.font='400 300px Caprasimo';g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.shadowColor='#ff7a4d';g.shadowBlur=60;g.strokeStyle='#ff9a66';g.lineWidth=16;g.strokeText('Zilt',512,256);g.strokeText('Zilt',512,256);g.shadowBlur=14;g.strokeStyle='#fff3dd';g.lineWidth=7;g.strokeText('Zilt',512,256);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;neon=new T.Mesh(new T.PlaneGeometry(2.7,1.35),new T.MeshBasicMaterial({map:t,transparent:true,fog:false,toneMapped:false}));neon.position.set(-5.85,2.72,-5.8);S.add(neon);const bd=add(cyl(1,1,.08,56),M('#123c3d',.5),-5.85,2.72,-5.9);bd.rotation.x=1.57;bd.scale.set(1.28,1,.72);const ed=add(new T.TorusGeometry(1,.03,8,64),mat.brass,-5.85,2.72,-5.85);ed.scale.set(1.28,.72,1)});
const nl=new T.PointLight('#ff7f55',0,4.5,1.6);nl.position.set(-5.85,2.4,-5);S.add(nl);
/* vloerkleed */
{const c=document.createElement('canvas');c.width=1024;c.height=512;const g=c.getContext('2d');g.fillStyle='#17494a';g.fillRect(0,0,1024,512);g.strokeStyle='#e6b765';g.lineWidth=10;g.strokeRect(26,26,972,460);g.lineWidth=3;g.strokeRect(50,50,924,412);g.globalAlpha=.55;for(let j=0;j<5;j++)for(let i=0;i<11;i++){g.beginPath();g.arc(92+i*84,96+j*80,26,0,7);g.stroke();g.beginPath();g.arc(92+i*84,96+j*80,12,0,7);g.stroke()}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;add(box(5.4,.02,3.3),[teal,teal,M('#fff',.95,{map:t}),teal,teal,teal],1.6,.012,3.5,S,false)}
/* op de bar: koffiemachine, tap, taart */
{const g=new T.Group();g.position.set(-6.5,1.14,-3.5);S.add(g);add(box(.5,.42,.85),mat.brass,0,.21,0,g);add(box(.56,.05,.9),mat.dark,0,.44,0,g);for(const z of[-.22,.22]){add(cyl(.05,.05,.1,14),mat.dark,.27,.24,z,g);add(cyl(.045,.035,.07,14),mat.white,.3,.06,z,g)}for(let i=0;i<8;i++)add(cyl(.05,.035,.07,12),mat.white,-.12+(i%2)*.2,.5,-.34+(i>>1)*.22,g);
add(cyl(.05,.07,.5,16),mat.brass,0,.25,1.95,g);const k=add(cyl(.05,.05,.5,14),mat.brass,0,.5,1.95,g);k.rotation.x=1.57;for(const z of[-.17,0,.17]){add(cyl(.018,.014,.17,8),mat.dado,.05,.6,1.95+z,g);add(cyl(.014,.014,.1,8),mat.brass,.09,.44,1.95+z,g).rotation.z=.5}
add(cyl(.05,.12,.16,18),mat.white,.05,.08,3.15,g);add(cyl(.26,.26,.025,32),mat.white,.05,.17,3.15,g);add(cyl(.2,.2,.15,32),M('#f6c9c4',.6),.05,.26,3.15,g);for(let i=0;i<8;i++)add(new T.SphereGeometry(.03,10,8),mat.dado,.05+Math.cos(i*.785)*.15,.355,3.15+Math.sin(i*.785)*.15,g);add(new T.SphereGeometry(.27,28,16,0,7,0,1.57),mat.glass,.05,.18,3.15,g,false)}
/* stof in het licht */
const dust=new T.Points(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array(270).map((_,i)=>i%3===1?Math.random()*4:(Math.random()-.5)*(i%3?11:15)),3)),new T.PointsMaterial({color:'#ffd9a0',size:.035,transparent:true,opacity:.5,depthWrite:false}));S.add(dust);
/* planten */
for(const [x,z,s] of[[-7.4,5.5,.95],[-7.3,1.25,1],[7.7,-5.4,.9]]){const g=new T.Group();g.position.set(x,0,z);g.scale.setScalar(s);S.add(g);add(cyl(.32,.24,.55),mat.pot,0,.27,0,g);
 for(let i=0;i<22;i++){const a=i*2.4,l=.7+(i%5)*.17,p=add(new T.SphereGeometry(1,10,6),mat.leaf,0,0,0,g);p.scale.set(.1,l*.5,.025);p.rotation.order='YXZ';p.rotation.set(.25+(i%6)*.16,a,0);p.position.set(Math.sin(a)*Math.sin(p.rotation.x)*l*.5,.5+Math.cos(p.rotation.x)*l*.5,Math.cos(a)*Math.sin(p.rotation.x)*l*.5)}}
/* stoel, gast */
const gT=new T.TorusGeometry(.2,.02,8,20,Math.PI),gT2=new T.TorusGeometry(.12,.016,8,16,Math.PI);
function chair(p){const g=new T.Group();p.add(g);add(cyl(.23,.23,.05,22),mat.pot,0,.46,0,g);for(const[a,b]of[[1,1],[1,-1],[-1,1],[-1,-1]])add(cyl(.02,.016,.46,7),mat.dark,a*.16,.23,b*.16,g);
 const a=add(gT,mat.dark,0,.48,-.2,g);a.scale.y=2.5;const b=add(gT2,mat.dark,0,.48,-.2,g);b.scale.y=2.7;return g}
const gBody=new T.LatheGeometry(pts([[0,0],[.15,0],[.165,.1],[.14,.25],[.17,.4],[.13,.48],[.05,.51],[0,.52]]),20),gHead=new T.SphereGeometry(.13,20,16),gHair=new T.SphereGeometry(.145,20,14,0,7,0,1.75),gArm=new T.CapsuleGeometry(.042,.24,4,10),gLeg=new T.CapsuleGeometry(.065,.26,4,10);
const skin=['#f1c5a3','#c98c62','#8a5638','#ffd9bf','#6b3f2a'].map(c=>M(c,.6)),hair=['#3b1d14','#d9a441','#1e1512','#8b3d1f','#d8d0c8'].map(c=>M(c,.8)),shirt=['#f2b13c','#2f7f78','#f6eee4','#d9482f','#5d86b8','#e9a3b4','#3f6b43','#6d3b73'].map(c=>M(c,.85)),pants=M('#3d2a38');
const hairOf=k=>{const q=k*3%5,v=(k*7+(k>>2))%5;return hair[q===2||q===4?[2,2,0,4,2][v]:v]};
const eyeM=M('#2a1518',.3),gEye=new T.SphereGeometry(.014,8,8);
const gPony=new T.SphereGeometry(.075,14,10),lips=M('#a8434a',.5),frame=M('#2a1518',.3);
/* gezicht en zes kapsels */
function face(k,hd,hm,plain){const sk=skin[k*3%5];add(gHead,sk,0,0,.01,hd);for(const s of[-1,1]){const e=add(gEye,eyeM,s*.046,.005,.131,hd,false);e.scale.y=1.5;add(new T.SphereGeometry(.024,8,8),sk,s*.13,-.005,.01,hd,false);const b=add(new T.CapsuleGeometry(.0055,.028,3,6),hm,s*.047,.043,.131,hd,false);b.rotation.z=1.57+s*.12}
 add(new T.SphereGeometry(.016,8,8),sk,0,-.018,.142,hd,false);const h=add(gHair,hm,0,.015,-.015,hd);h.rotation.x=-.35;if(plain)return;
 const m=add(new T.TorusGeometry(.022,.0055,6,12,Math.PI),lips,0,-.047,.13,hd,false);m.rotation.z=Math.PI;
 const v=k%6;if(v===0){const l=add(new T.CapsuleGeometry(.115,.16,6,18),hm,0,-.07,-.065,hd);l.scale.z=.62;const f=add(gPony,hm,.03,.095,.07,hd);f.scale.set(1.4,.45,.7)}
 if(v===1){add(gPony,hm,0,.13,-.09,hd)}
 if(v===2){for(let i=0;i<11;i++){const a=i*.62+.1;add(new T.SphereGeometry(.058,10,8),hm,Math.sin(a)*.1,.06+(i%3)*.035,-Math.cos(a)*.1,hd)}}
 if(v===3){const b=add(new T.SphereGeometry(.1,14,10),hm,0,-.065,.055,hd);b.scale.set(1.05,.75,.85)}
 if(v===4){for(const s of[-1,1]){const g=add(new T.TorusGeometry(.03,.006,8,18),frame,s*.046,.005,.137,hd,false);}add(box(.03,.008,.008),frame,0,.008,.145,hd,false)}
 if(v===5){const l=add(new T.CapsuleGeometry(.04,.2,5,12),hm,0,-.05,-.16,hd);l.rotation.x=.2;add(gPony,hm,0,.07,-.13,hd).scale.setScalar(.7)}}
const fork=new T.CylinderGeometry(.006,.006,.15,6),gTor2=new T.LatheGeometry(pts([[0,0],[.14,0],[.155,.08],[.125,.2],[.155,.36],[.15,.42],[.1,.475],[.045,.5],[.04,.56],[0,.56]]),24),winep=M('#7a1230',.15),gWine=new T.LatheGeometry(pts([[0,0],[.05,0],[.01,.02],[.01,.09],[.055,.14],[.045,.22]]),12),gFill=new T.SphereGeometry(.045,12,8);
function person(k,p){const g=new T.Group();p.add(g);const b=new T.Group();g.add(b);b.position.y=.48;const sh=shirt[k*5%8],hm=hairOf(k),sk=skin[k*3%5],hd=new T.Group();hd.position.y=.67;b.add(hd);
 const t=add(gTor2,sh,0,0,0,b);t.scale.z=.84;face(k,hd,hm);const c=add(new T.TorusGeometry(.055,.016,8,20),k%2?mat.white:shirt[(k*5+3)%8],0,.487,.004,b);c.rotation.x=1.57;
 const arms=[];for(const s of[1,-1]){const u=new T.Group(),l=new T.Group();u.position.set(s*.16,.4,0);l.position.y=-.24;u.add(l);b.add(u);add(gUp,sh,0,0,0,u);add(gLo,k%3?sh:sk,0,0,0,l);add(gHand,sk,0,-.25,0,l);arms.push({u,l,s});const q=add(gLeg,pants,s*.08,.06,.17,b);q.rotation.x=1.57}
 const fk=add(fork,mat.brass,0,-.27,.05,arms[1].l,false);fk.rotation.x=1.2;const gl=new T.Group();gl.position.set(0,-.34,.02);arms[0].l.add(gl);add(gWine,mat.glass,0,0,0,gl,false);add(gFill,winep,0,.165,0,gl,false).scale.y=.75;gl.visible=false;
 g.userData={b,hd,k,arms,fk,gl,o:k*1.37,m:0};return g}
/* eten, drinken, proosten en praten */
function live(q,t,s,dt){const d=q.p.userData,L=14+d.k%5,c=(s+d.o*3)%L,food=q.f.visible,toast=(s+t.id*5)%31<2.6,sip=toast||(c>10&&c<12.6),A=d.arms,z=q.d-.06;
 d.gl.visible=sip;
 if(sip){const u=toast?1:Math.sin((c-10)/2.6*Math.PI);if(toast)reach(A[0],.06,.62+Math.sin(s*5)*.012,.42,.8,-.6,0);else reach(A[0],.12-.07*u,.34+.28*u,.34-.12*u,.8,-.6,0)}
 else if(c>6&&c<9.5&&!food)reach(A[0],.2+Math.sin(s*3)*.07,.42+Math.sin(s*4.3)*.06,.32,.7,-.6,0);else reach(A[0],.13,.35,.34,.8,-.6,0);
 if(food&&!toast){const u=Math.max(0,Math.sin((s*.9+d.o)*1.15));const e=u*u*(3-2*u);reach(A[1],-.1+.07*e,.37+.2*e,z*.72-.26*e*.8,-.8,-.6,0)}else reach(A[1],-.13,.35,.34,-.8,-.6,0);d.fk.visible=food}
/* ---------- lopende mensen: heup, knie, schouder en elleboog ---------- */
const gHand=new T.SphereGeometry(.043,12,10),DN=new T.Vector3(0,-1,0),q1=new T.Quaternion(),q2=new T.Quaternion(),va=new T.Vector3(),vb=new T.Vector3(),ve=new T.Vector3();
const gUp=new T.CapsuleGeometry(.042,.17,4,12).translate(0,-.12,0),gLo=new T.CapsuleGeometry(.034,.17,4,12).translate(0,-.12,0),gTh=new T.CapsuleGeometry(.062,.27,4,12).translate(0,-.19,0),gSh=new T.CapsuleGeometry(.045,.27,4,12).translate(0,-.19,0);
const gTorso=new T.LatheGeometry(pts([[0,-.06],[.125,-.05],[.135,.02],[.1,.14],[.105,.22],[.15,.38],[.15,.44],[.1,.5],[.045,.52],[.04,.58],[0,.58]]),28);
const shoe=M('#22121a',.3);
function rig(o){const sk=skin[o.k*3%5];const g=new T.Group(),hip=new T.Group(),tor=new T.Group(),hd=new T.Group();g.add(hip);hip.add(tor);hip.position.y=.84;
 const t=add(gTorso,o.top,0,0,0,tor);t.scale.z=.82;hd.position.y=.69;tor.add(hd);face(o.k,hd,o.hair);add(cyl(.036,.04,.1,12),skin[o.k*3%5],0,-.13,0,hd);
 const arms=[],legs=[];for(const s of[1,-1]){const u=new T.Group(),l=new T.Group();u.position.set(s*.165,.43,0);l.position.y=-.24;u.add(l);tor.add(u);add(gUp,o.top,0,0,0,u);add(gLo,o.sleeve||skin[o.k*3%5],0,0,0,l);add(gHand,skin[o.k*3%5],0,-.25,0,l);arms.push({u,l,s});
  const a=new T.Group(),b=new T.Group(),f=new T.Group();a.position.set(s*.072,-.02,0);b.position.y=-.38;f.position.y=-.4;a.add(b);b.add(f);hip.add(a);add(gTh,o.leg,0,0,0,a);add(gSh,o.leg,0,0,0,b);const sh=add(new T.SphereGeometry(.06,14,10),shoe,0,-.005,.035,f);sh.scale.set(.85,.6,1.75);legs.push({a,b,f})}
 return{g,hip,tor,hd,arms,legs,p:0,go:0,ry:0}}
/* hand naar een punt brengen, elleboog volgt vanzelf */
function reach(a,x,y,z,px,py,pz){const A1=.24,A2=.25;va.set(x,y,z).sub(a.u.position);const d=Math.min(va.length(),A1+A2-.005),c=(A1*A1+d*d-A2*A2)/(2*A1*d);va.normalize();vb.set(px,py,pz).addScaledVector(va,-(px*va.x+py*va.y+pz*va.z)).normalize();
 ve.copy(va).multiplyScalar(c).addScaledVector(vb,Math.sqrt(Math.max(0,1-c*c)));q1.setFromUnitVectors(DN,ve);a.u.quaternion.slerp(q1,.35);ve.multiplyScalar(-A1).addScaledVector(va,d).normalize();q2.setFromUnitVectors(DN,ve);a.l.quaternion.slerp(q1.invert().multiply(q2),.35)}
function swing(a,v,b){q1.setFromEuler(new T.Euler(v,0,a.s*.1));a.u.quaternion.slerp(q1,.3);q2.setFromEuler(new T.Euler(b,0,0));a.l.quaternion.slerp(q2,.3)}
/* een stap: been zwaait, knie buigt, heup veert mee */
function stride(w,dist,dt){w.p+=dist*4.6;w.go+=((dist>dt*.15?1:0)-w.go)*Math.min(1,dt*9);const g=w.go,p=w.p;
 w.legs.forEach((l,i)=>{const q=p+i*Math.PI,k=.95*Math.max(0,Math.cos(q))*g+.06;l.a.rotation.x=-Math.sin(q)*.5*g-.03;l.b.rotation.x=k;l.f.rotation.x=(-k*.45+Math.max(0,-Math.sin(q))*.35)*g});
 w.hip.position.y=.84-(.035-.035*Math.abs(Math.cos(p)))*g;w.hip.rotation.set(0,Math.sin(p)*.13*g,Math.cos(p)*.045*g);w.tor.rotation.y=-Math.sin(p)*.2*g}
function walk(w,dt,vmax){if(!w.path.length){w.v=0;stride(w,0,dt);return true}const P=w.g.position,[x,z]=w.path[0],dx=x-P.x,dz=z-P.z,d=Math.hypot(dx,dz);let rest=d;for(let i=1;i<w.path.length;i++)rest+=Math.hypot(w.path[i][0]-w.path[i-1][0],w.path[i][1]-w.path[i-1][1]);
 w.v=Math.min((w.v||0)+dt*vmax*3,vmax,rest*3.2+.25);const st=Math.min(d,w.v*dt);if(d>.001){P.x+=dx/d*st;P.z+=dz/d*st;turn(w,Math.atan2(dx,dz),dt*9)}if(d-st<(w.path.length>1?.22:.012))w.path.shift();stride(w,st,dt);return!w.path.length}
function turn(w,a,k){let q=a-w.g.rotation.y;q=Math.atan2(Math.sin(q),Math.cos(q));w.g.rotation.y+=q*Math.min(1,k)}
/* tafels */
function cloth(r,h){const g=new T.CylinderGeometry(r,r*1.08,h,72,6,true),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),k=(h/2-p.getY(i))/h,a=Math.atan2(z,x),f=1+k*.07*Math.sin(a*9);p.setX(i,x*f);p.setZ(i,z*f)}g.computeVertexNormals();return g}
const china=M('#dfe9e6',.25),gRim=new T.TorusGeometry(.158,.006,6,36);const greens=M('#4d8b4a',.7),sauce=M('#f7d9a0',.4);
function dish(k){const g=new T.Group();g.userData.k=k;const m=add(new T.SphereGeometry(.085,16,10),food[k],0,.012,0,g,false);m.scale.y=.5;if(k%2)add(new T.SphereGeometry(.05,12,8),food[(k+2)%5],.06,.02,.035,g,false).scale.y=.6;for(let i=0;i<3;i++){const l=add(new T.SphereGeometry(.032,8,6),greens,-.055+i*.02,.045,.04-i*.035,g,false);l.scale.set(1.3,.35,.7);l.rotation.y=i*1.2}for(let i=0;i<4;i++)add(new T.SphereGeometry(.011,6,5),sauce,Math.cos(i*.5+k)*.125,.002,Math.sin(i*.5+k)*.125,g,false);return g}
const food=['#d9482f','#e9b44c','#4d8b4a','#f0a3a0','#8b4a2b'].map(c=>M(c,.6)),ringM=()=>new T.MeshBasicMaterial({color:'#ffd27a',transparent:true,opacity:0,depthWrite:false});
const petal=['#f2b13c','#f6eee4','#ef7f6d','#f3a9b0'].map(c=>M(c,.8));
function flowers(g,x,z,k){add(new T.LatheGeometry(pts([[0,0],[.04,0],[.05,.06],[.025,.11],[.032,.14]]),14),mat.white,x,.8,z,g);for(let i=0;i<6;i++){const a=i*1.05,q=.03+(i%2)*.035;add(new T.SphereGeometry(.033,10,8),petal[(i+k)%4],x+Math.cos(a)*q,.98+(i%3)*.025,z+Math.sin(a)*q,g,false)}for(let i=0;i<4;i++){const l=add(new T.SphereGeometry(.03,8,6),greens,x+Math.cos(i*1.6)*.06,.94,z+Math.sin(i*1.6)*.06,g,false);l.scale.set(1.2,.4,1.2)}}
const picks=[];
for(const t of TB){const g=t.g=new T.Group();g.position.set(t.x,0,t.z);S.add(g);const long=t.n===8,r=t.n===2?.6:.82;t.r=long?2.2:r+.62;
 if(long){const w=3.9,d=1.15;add(box(w,.05,d),mat.cloth,0,.77,0,g);add(box(w+.03,.5,d+.03),mat.cloth,0,.54,0,g);for(const s of[-1,1])for(const q of[-1,1])add(box(.08,.3,.08),mat.dark,s*1.8,.15,q*.45,g);add(box(w+.06,.06,.4),mat.dado,0,.78,0,g)}
 else{add(cyl(r,r,.03,48),mat.cloth,0,.785,0,g);add(cloth(r,.5),mat.cloth,0,.54,0,g);mat.cloth.side=T.DoubleSide;add(cyl(.05,.05,.5,10),mat.dark,0,.25,0,g);add(cyl(.3,.34,.04),mat.dark,0,.02,0,g)}
 t.seats=[];for(let i=0;i<t.n;i++){let x,z,a;if(long){x=-1.4+(i>>1)*.93;const s=i%2?1:-1;z=s*.98;a=s>0?Math.PI:0}else{const an=(t.n===2?0:Math.PI/4)+i*2*Math.PI/t.n;x=Math.cos(an)*(r+.28);z=Math.sin(an)*(r+.28);a=Math.atan2(-x,-z)}
  const s=new T.Group();s.position.set(x,0,z);s.rotation.y=a;g.add(s);chair(s);const d=long?.66:.55;add(cyl(.17,.13,.025,28),china,0,.815,d,s);{const e=add(gRim,teal,0,.829,d,s,false);e.rotation.x=1.57}add(box(.07,.012,.2),mat.dado,-.24,.806,d,s,false);const f=dish((i*2+t.id)%5);f.position.set(0,.828,d);s.add(f);
  add(new T.LatheGeometry(pts([[0,0],[.05,0],[.01,.02],[.01,.09],[.055,.14],[.045,.22]]),12),mat.glass,.2,.8,d+.06,s,false);
  const p=person(t.id*3+i*7,s);p.visible=false;t.seats.push({s,p,f,d,i,v:0,vel:0,pop:1})}
 t.fl=[];for(const x of long?[-1,1]:[0]){add(cyl(.055,.05,.13,14),mat.glass,x,.87,0,g,false);add(cyl(.035,.035,.09,12),mat.trim,x,.85,0,g,false);const f=add(new T.SphereGeometry(.035,10,10),new T.MeshBasicMaterial({color:'#ffd88a'}),x,.96,0,g,false);f.scale.y=1.8;const l=new T.PointLight('#ff9d45',0,3.6,1.5);l.position.set(x,1.25,0);g.add(l);t.fl.push([f,l,glow(x,.97,0,1.15,g,0)])}
 flowers(g,long?0:.17,long?0:-.16,t.id);if(long){flowers(g,-.55,0,2);flowers(g,.55,0,4);const c=t.cake=new T.Group();c.position.set(0,.8,0);g.add(c);add(cyl(.27,.27,.17,36),M('#fff0ea',.5),0,.09,0,c);add(cyl(.17,.17,.13,30),M('#f3a9b0',.5),0,.24,0,c);for(let i=0;i<7;i++){const a=i*.9;add(cyl(.01,.01,.12,6),mat.brass,Math.cos(a)*.11,.36,Math.sin(a)*.11,c);add(new T.SphereGeometry(.018,8,8),new T.MeshBasicMaterial({color:'#ffe09a'}),Math.cos(a)*.11,.44,Math.sin(a)*.11,c,false)}glow(0,.45,0,1.6,c,.9);c.visible=false}
 const ring=t.ring=new T.Mesh(long?new T.RingGeometry(1.75,1.84,64):new T.RingGeometry(t.r,t.r+.09,64),ringM());ring.rotation.x=-Math.PI/2;ring.position.y=.02;if(long)ring.scale.x=1.45;g.add(ring);
 const pk=new T.Mesh(long?box(4.6,1.5,2.9):cyl(t.r,t.r,1.5,16),new T.MeshBasicMaterial({visible:false}));pk.position.y=.75;pk.userData.t=t;g.add(pk);picks.push(pk)}
/* ---------- de serveerster ---------- */
const dress=M('#16323a',.6,{side:T.DoubleSide}),apron=M('#fffaf3',.85,{side:T.DoubleSide});
const W=rig({k:1,top:dress,sleeve:null,leg:M('#2b1a22',.5),hair:M('#8b2f14',.5)});S.add(W.g);W.g.scale.setScalar(1.06);W.g.position.set(-4.9,0,-2.35);W.path=[];
function skirt(r0,r1,h,a0,a1,m,f){const g=new T.CylinderGeometry(r0,r1,h,64,10,true,a0,a1),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),k=(h/2-p.getY(i))/h,a=Math.atan2(x,z),q=1+k*k*f*Math.sin(a*11);p.setX(i,x*q);p.setZ(i,z*q*.88)}g.computeVertexNormals();return new T.Mesh(g,m)}
const sk=skirt(.125,.27,.42,0,Math.PI*2,dress,.055);sk.position.y=-.17;sk.castShadow=true;W.hip.add(sk);
const ap=skirt(.133,.268,.34,-1,2,apron,.055);ap.position.y=-.13;ap.scale.set(1.03,1,1.05);ap.castShadow=ap.receiveShadow=true;W.hip.add(ap);
const band=add(cyl(.122,.13,.05,28),apron,0,.035,0,W.hip);band.scale.z=.86;
for(const s of[-1,1]){const b=add(new T.SphereGeometry(.06,14,10),apron,s*.06,.04,-.135,W.hip);b.scale.set(1.15,.75,.35);b.rotation.z=s*.35;const l=add(box(.035,.2,.008),apron,s*.03,-.08,-.15,W.hip);l.rotation.set(.25,0,s*.15)}
const col=add(new T.TorusGeometry(.062,.02,8,24),apron,0,.5,0,W.tor);col.rotation.x=Math.PI/2;const bow=add(new T.OctahedronGeometry(.032),mat.dado,0,.475,.075,W.tor);bow.scale.set(1.6,.7,.6);
for(const a of W.arms)add(new T.SphereGeometry(.068,16,12),dress,0,-.01,0,a.u);
/* kapsel: knot, pony en losse lok */
{const h=M('#8b2f14',.5);add(new T.SphereGeometry(.082,18,14),h,0,.13,-.1,W.hd);const t=add(new T.TorusGeometry(.05,.014,8,20),mat.dado,0,.095,-.085,W.hd);t.rotation.x=1;const f=add(new T.SphereGeometry(.1,16,10),h,.03,.085,.06,W.hd);f.scale.set(1.15,.42,.7);f.rotation.z=-.3;for(const s of[-1,1]){const l=add(new T.CapsuleGeometry(.014,.09,4,8),h,s*.125,-.035,.05,W.hd);l.rotation.z=s*.12;add(new T.SphereGeometry(.012,8,8),mat.brass,s*.128,-.06,.015,W.hd);const c=add(new T.SphereGeometry(.022,8,8),M('#ef8f80',.9),s*.075,-.035,.108,W.hd,false);c.scale.z=.35}
 const m=add(new T.TorusGeometry(.025,.006,6,14,Math.PI),M('#a3323e',.5),0,-.045,.129,W.hd,false);m.rotation.z=Math.PI}
/* dienblad */
const tray=new T.Group();tray.position.set(.33,.69,.16);W.tor.add(tray);add(cyl(.27,.25,.018,40),mat.brass,0,0,0,tray);const rim=add(new T.TorusGeometry(.268,.012,8,40),mat.brass,0,.014,0,tray);rim.rotation.x=Math.PI/2;
const onTray=[];for(let i=0;i<4;i++){const g=new T.Group();add(cyl(.105,.08,.018,22),mat.white,0,0,0,g);const a=i*Math.PI/2+.6;g.userData.home=new T.Vector3(Math.cos(a)*.14,.024,Math.sin(a)*.14);g.position.copy(g.userData.home);g.visible=false;tray.add(g);onTray.push(g)}
const load=k=>onTray.forEach((g,i)=>{if(g.children[1])g.remove(g.children[1]);const d=dish((k+i)%5);d.scale.setScalar(.72);d.position.y=.012;g.add(d);g.position.copy(g.userData.home);g.scale.setScalar(.01);g.visible=true});
const BAR=[-5.35,-2.35];let job={st:'bar',t:0},fly=[],nr=0;W.path=[BAR];
const aisle=t=>t.z<-3?-2.5:1.5,stop=t=>[t.x,t.z<-3?t.z+1.12:t.n===8?t.z-1.62:t.z+(t.z<0?1.42:-1.42)];
const wp=new T.Vector3(),wl=new T.Vector3();
function serve(dt,s){const j=job;j.t+=dt;const there=walk(W,dt,1.75);let lean=0,hand=null;
 if(j.st==='bar'&&there){turn(W,-Math.PI/2,dt*7);if(!j.on&&j.t>.1){j.on=1;j.t=0;load(nr++)}if(j.on){onTray.forEach((g,i)=>{const u=Math.min(1,Math.max(0,j.t*2.4-i*.4));g.scale.setScalar(Math.max(.01,u));g.position.y=.024+Math.sin(u*Math.PI)*.22});hand=[-.12,.3,.36];if(j.t>1.5){const b=TB.filter(t=>at(t.id,now)&&t!==j.last&&t.seats[0].v>.9),t=b[Math.random()*b.length|0];if(t){const a=aisle(t);W.path=[[-4.9,-2.35],[-4.9,a],[t.x,a],stop(t)];job={st:'go',t:0,tb:t}}}}}
 else if(j.st==='go'&&there){job={st:'put',t:0,tb:j.tb,n:0}}
 else if(j.st==='put'){const t=j.tb;turn(W,Math.atan2(t.x-W.g.position.x,t.z-W.g.position.z),dt*7);lean=.2;const q=t.seats.filter(q=>q.v>.5);if(j.t>.45+j.n*.55&&j.n<Math.min(4,q.length)){const g=onTray[j.n],to=q[(j.n+nr)%q.length];g.getWorldPosition(wp);S.attach(g);fly.push({g,from:wp.clone(),to,u:0});j.n++}
  const f=fly.at(-1);if(f&&f.u<.6){W.tor.updateWorldMatrix(true,false);wl.copy(f.g.position);W.tor.worldToLocal(wl);hand=[wl.x,wl.y,wl.z]}
  if(j.t>.9+Math.min(4,q.length)*.55&&!fly.length){const a=aisle(t);W.path=[[t.x,a],[-4.9,a],[-4.9,-2.35],BAR];job={st:'bar',t:-9,last:t};onTray.forEach(g=>{g.visible=false;tray.attach(g);g.rotation.set(0,0,0)})}}
 if(job.st==='bar'&&there&&job.t<0)job.t=0;
 fly=fly.filter(f=>{f.u+=dt*2;const u=Math.min(1,f.u),e=u*u*(3-2*u);f.to.s.localToWorld(wl.set(0,.83,f.to.d));f.g.position.lerpVectors(f.from,wl,e);f.g.position.y+=Math.sin(u*Math.PI)*.22;f.g.rotation.set(0,f.g.rotation.y,0);f.g.scale.setScalar(1.06+.4*e);if(u<1)return true;f.g.visible=false;const d=f.g.children[1],n=dish(d.userData.k);n.position.copy(f.to.f.position);f.to.s.add(n);f.to.s.remove(f.to.f);f.to.f=n;f.to.pop=0;return false});
 W.tor.rotation.x+=(lean+.03*W.go-W.tor.rotation.x)*Math.min(1,dt*6);
 /* dienblad blijft vlak, hand eronder */
 tray.rotation.set(-W.tor.rotation.x+Math.sin(W.p*2)*.015,0,-W.hip.rotation.z);tray.position.y=.69+Math.sin(W.p*2)*.008*W.go;
 reach(W.arms[0],.33,tray.position.y-.035,.16,.7,-.6,-.3);
 if(hand)reach(W.arms[1],...hand,-.6,-.7,-.2);else swing(W.arms[1],-Math.sin(W.p+Math.PI)*-.5*W.go+.03,-.3-.25*W.go);
 W.hd.rotation.set(lean*.6-W.tor.rotation.x*.5,Math.sin(s*.6)*.12-W.tor.rotation.y*.8,W.go?0:Math.sin(s*.9)*.04)}
/* barman met shaker */
const B=rig({k:3,top:apron,sleeve:apron,leg:pants,hair:M('#1e1512',.6)});B.g.position.set(-7.22,0,-1.55);B.g.rotation.y=Math.PI/2;S.add(B.g);{const v=add(new T.CylinderGeometry(.118,.14,.34,28,1,true,.35,Math.PI*2-.7),M('#8c1f3b',.6,{side:T.DoubleSide}),0,.2,0,B.tor);v.scale.set(1.14,1,1);const b=add(new T.OctahedronGeometry(.035),mat.dark,0,.49,.075,B.tor);b.scale.set(1.9,.8,.6);const m=add(new T.CapsuleGeometry(.012,.05,4,8),mat.dark,0,-.04,.134,B.hd,false);m.rotation.z=Math.PI/2}
const shaker=new T.Group();B.tor.add(shaker);add(cyl(.045,.035,.14,18),mat.brass,0,0,0,shaker);add(cyl(.02,.045,.06,18),mat.brass,0,.1,0,shaker);
function mix(dt,s){stride(B,0,dt);const on=Math.sin(s*.45)>-.3,k=on?Math.sin(s*17):0;shaker.position.set(.12+k*.01,on?.52:.3,.24+k*.055);shaker.rotation.set(.5+k*.25,0,-.5);const p=shaker.position;reach(B.arms[0],p.x+.05,p.y-.03,p.z,.8,-.5,0);reach(B.arms[1],p.x-.05,p.y+.05,p.z,-.8,-.5,0);B.tor.rotation.set(.04,k*.03,0);B.hd.rotation.set(0,on?.25:Math.sin(s*.7)*.5,on?.1:0)}
/* gasten lopen zelf naar hun stoel en weer naar buiten */
let walkers=[];const DOOR=[-10.6,3.7];
function guest(t,q,inn){const k=q.p.userData.k,w=rig({k,top:shirt[k*5%8],sleeve:shirt[k*5%8],leg:pants,hair:hairOf(k)}),a=aisle(t);q.s.updateWorldMatrix(true,false);const e=q.s.localToWorld(new T.Vector3(0,0,-.1)),seat=[e.x,e.z],P=[DOOR,[-4.95,3.7],[-4.95,a],[e.x,a],seat];w.path=inn?P.slice(1):P.slice(0,4).reverse();const o=inn?DOOR:seat;w.g.position.set(o[0],0,o[1]);w.wait=q.i*.28;w.g.visible=false;w.q=q;w.inn=inn;w.sz=inn?1:0;w.g.scale.setScalar(Math.max(.01,w.sz));S.add(w.g);walkers.push(w);return w}
function clearWalk(){for(const w of walkers){S.remove(w.g);if(w.inn)w.q.hold=false}walkers=[]}
function crowd(dt){ /* de deur gaat open als er iemand aankomt en valt daarna rustig dicht */
 {const u=leaf.userData,near=walkers.some(w=>w.g.visible&&w.g.position.x<-6.3&&Math.abs(w.g.position.z-3.7)<1),n=Math.max(1,Math.ceil(dt*120)),h=dt/n;for(let i=0;i<n;i++){u.v+=((near?1.75:0)-u.a)*(near?46:16)*h-u.v*(near?11:7.4)*h;u.a+=u.v*h;if(u.a<0){u.a=0;u.v=0}}leaf.rotation.y=u.a}
 for(const w of walkers)w.g.position.y=-.24*Math.min(1,Math.max(0,(-8.45-w.g.position.x)/.35));
 walkers=walkers.filter(w=>{if((w.wait-=dt)>0)return true;w.g.visible=true;w.sz=Math.min(1,w.sz+dt*4);const done=walk(w,dt,3.4);w.g.scale.setScalar(Math.max(.01,done&&!w.inn?(w.sz=0,.01):w.sz));for(const a of w.arms)swing(a,Math.sin(w.p)*a.s*.55*w.go,-.35);if(done&&(w.inn||w.sz<=.01)){if(w.inn)w.q.hold=false;S.remove(w.g);return false}return true})}
/* licht */
const sun=new T.DirectionalLight('#fff',1);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-12,right:12,top:12,bottom:-12,near:1,far:50});sun.shadow.bias=-.0004;sun.shadow.normalBias=.03;S.add(sun,sun.target);
const hemi=new T.HemisphereLight('#fff','#b56',1);S.add(hemi);
const key=new T.DirectionalLight('#ffe2cf',.5);key.position.set(6,12,10);S.add(key);
const K=[[1020,'#f6c9a4','#fff1d6',4.2,1.5,.75,'#ffe9c9'],[1110,'#f3a07e','#ffc98a',4.6,1.25,.6,'#ffd09a'],[1185,'#d9637a','#ff8a5c',3.6,.85,.4,'#ff9a76'],[1245,'#74304f','#b76a9a',1.1,.5,.25,'#a4527c'],[1320,'#35142b','#7a5a9a',.35,.34,.16,'#4b2450'],[1410,'#250c1d','#6a5a9a',.25,.28,.13,'#351838']].map(k=>[k[0],new T.Color(k[1]),new T.Color(k[2]),k[3],k[4],k[5],new T.Color(k[6])]);
let candle=0;
function light(m){let i=0;while(i<K.length-2&&m>K[i+1][0])i++;const a=K[i],b=K[i+1],u=(m-a[0])/(b[0]-a[0]),L=T.MathUtils.lerp;
 S.background.lerpColors(a[1],b[1],u);S.fog.color.copy(S.background);town.color.copy(S.background).multiplyScalar(.62);winD.color.copy(S.background).multiplyScalar(.45);winM.color.set('#ffc981').lerp(winD.color,1-T.MathUtils.smoothstep(m,1090,1230));ground.material.color.copy(S.background).multiplyScalar(.74);sun.color.lerpColors(a[2],b[2],u);sun.intensity=L(a[3],b[3],u);hemi.intensity=L(a[4],b[4],u);key.intensity=L(a[5],b[5],u);skyMat.color.lerpColors(a[6],b[6],u);
 const e=(m-A)/(Z-A);sun.position.set(-3-e*9,Math.max(11-e*12,5),-13);candle=T.MathUtils.smoothstep(m,1080,1250);
 shade.emissiveIntensity=candle*1.5;bulb.emissiveIntensity=.3+candle*2.2;glows.forEach(g=>g.material.opacity=g.userData.k*(.12+candle*.88));nl.intensity=1.5+candle*7;S.environmentIntensity=.5-candle*.2;pend.forEach(l=>l.intensity=candle*9);document.body.style.background='#'+S.background.getHexString()}
/* camera */
let ox=0,oy=0,cx=0,cy=0,zoom=1,zt=1,focus=null;const tgt=new T.Vector3(),want=new T.Vector3();
function size(){const w=innerWidth,h=innerHeight;ren.setSize(w,h,false);cam.aspect=w/h;const ph=w<=760;cam.userData={d:ph?38/cam.aspect+2:Math.max(37,55/cam.aspect),y:ph?-2.2:-1.2};S.fog.near=cam.userData.d+9;S.fog.far=cam.userData.d+42;cam.updateProjectionMatrix()}
addEventListener('resize',()=>{size();place()});
function look(){want.set(0,cam.userData.y,0);if(focus){focus.getWorldPosition(want);want.y=.75}const g=calm?1:.07;tgt.lerp(want,intro<5.5?1:g);zoom+=((focus?focus.userData.zoom:zt)-zoom)*g;const q=calm?1:T.MathUtils.smootherstep(intro,0,5.5),d=cam.userData.d*(1.1-.1*q)*zoom,a=.72+cx*.12-(1-q)*.5,e=.62+cy*.05-(1-q)*.24;cam.position.set(tgt.x+Math.sin(a)*Math.cos(e)*d,tgt.y-cam.userData.y*zoom*0+Math.sin(e)*d,tgt.z+Math.cos(a)*Math.cos(e)*d);cam.lookAt(tgt)}
/* ---------- bediening ---------- */
const ray=new T.Raycaster(),hit=e=>{ray.setFromCamera(new T.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),cam);return ray.intersectObjects(picks)[0]?.object.userData.t};
const pw=new T.Mesh(cyl(.45,.45,2,10),new T.MeshBasicMaterial({visible:false}));pw.position.y=1;W.g.add(pw);W.g.userData.zoom=.2;
let hov=null;const C=$('#c');C.addEventListener('wheel',e=>{if(intro<5)return;e.preventDefault();if(focus){focus.userData.zoom=Math.min(1,Math.max(.12,focus.userData.zoom*Math.exp(e.deltaY*.001)));if(focus.userData.zoom>.85){focus.userData.zoom=focus===W.g?.2:.5;focus=null}}else zt=Math.min(1,Math.max(.45,zt*Math.exp(e.deltaY*.001)))},{passive:false});
const isW=e=>{ray.setFromCamera(new T.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),cam);return ray.intersectObject(pw).length>0};
C.addEventListener('pointermove',e=>{ox=e.clientX/innerWidth*2-1;oy=e.clientY/innerHeight*2-1;hov=e.pointerType==='mouse'?hit(e):null;C.style.cursor=hov||(e.pointerType==='mouse'&&isW(e))?'pointer':''});
$('.logo').onclick=()=>{if(calm)return;shut();stopMove();intro=0;shell.visible=true};
C.addEventListener('click',e=>{if(intro<3.6){intro=3.6;return}if(!moving&&isW(e)){shut();focus=W.g;document.body.classList.add('near');return}const t=hit(e);if(moving){if(t&&canMove(t)){moving.table=t.id;moving=null;$('#move').classList.remove('on');changed();open(t)}return}t?open(t):shut()});
addEventListener('keydown',e=>{if(e.key==='Escape'){stopMove();shut()}});
const canMove=t=>t.id!==moving.table&&t.n>=moving.n&&free(t.id,moving.start,moving.n,moving.id);
const stopMove=()=>{moving=null;$('#move').classList.remove('on')};$('#moveX').onclick=stopMove;
function shut(){sel=null;focus=null;document.body.classList.remove('near');for(const c of document.querySelectorAll('.card'))c.classList.remove('on')}
const X='<button type="button" class="x" aria-label="Sluiten"><svg width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M2 2l12 12M14 2L2 14"/></svg></button>';
document.addEventListener('click',e=>{if(e.target.closest('.x'))shut()});
const ps=n=>n===1?'1 persoon':n+' personen';
function open(t){shut();sel=t;t.g.userData.zoom=innerWidth<=760?.6:.5;focus=t.g;document.body.classList.add('near');fill();place();$('#card').classList.add('on')}
function fill(){if(!sel)return;const r=at(sel.id,now),nx=R.filter(q=>q.table===sel.id&&q.start>now).sort((a,b)=>a.start-b.start)[0];
 const k=sel.id+'|'+(r?.id||0)+'|'+(nx?.id||0);if($('#card').dataset.k===k&&$('#card').innerHTML)return;$('#card').dataset.k=k;
 $('#card').innerHTML=X+(r?`<h2>${esc(r.name)}</h2><p>Tafel ${sel.id}, ${ps(r.n)}<br>${hm(r.start)} tot ${hm(end(r))}</p>${r.note?`<p><b>${esc(r.note)}</b></p>`:''}${nx?`<p>Daarna: ${esc(nx.name)} om ${hm(nx.start)}</p>`:''}<div class="row"><button class="btn wine" data-a="mv">Andere tafel</button><button class="btn line" data-a="rm">Annuleren</button></div>`
 :`<h2>Tafel ${sel.id} is vrij</h2><p>${ps(sel.n)}${nx?`, tot ${hm(nx.start)}<br>Daarna: ${esc(nx.name)}`:', de rest van de avond'}</p><div class="row"><button class="btn wine" data-a="new">Hier reserveren</button></div>`);}
$('#card').onclick=e=>{const a=e.target.dataset.a;if(!a)return;const r=at(sel.id,now);
 if(a==='mv'){moving=r;const any=TB.some(canMove);$('#move span').textContent=any?'Kies een verlichte tafel':'Geen andere tafel vrij';$('#move').classList.add('on');shut()}
 if(a==='rm'){if(e.target.dataset.s){R=R.filter(q=>q!==r);$('#card').dataset.k='';changed()}else{e.target.dataset.s=1;e.target.textContent='Zeker weten?'}}
 if(a==='new')form(sel)};
const v3=new T.Vector3();
function place(){if(!sel||innerWidth<=760)return;const c=$('#card');v3.set(sel.x,1.2,sel.z).project(cam);let x=(v3.x+1)/2*innerWidth+80,y=(1-v3.y)/2*innerHeight-110;if(x+340>innerWidth)x-=480;c.style.left=Math.max(20,x)+'px';c.style.top=Math.min(Math.max(90,y),innerHeight-c.offsetHeight-150)+'px'}
$('#bList').onclick=()=>{const on=$('#list').classList.contains('on');shut();stopMove();if(on)return;list();$('#list').classList.add('on')};
function list(){$('#list').innerHTML=X+`<h2>Vanavond</h2><p>${R.length} reserveringen, ${R.reduce((a,r)=>a+r.n,0)} gasten</p><ul>`+[...R].sort((a,b)=>a.start-b.start).map(r=>`<li><button data-id="${r.id}"><b>${hm(r.start)}</b><span>${esc(r.name)}, ${r.n}</span><span>Tafel ${r.table}</span></button></li>`).join('')+'</ul>'}
$('#list').onclick=e=>{const b=e.target.closest('[data-id]');if(!b)return;const r=R.find(q=>q.id==b.dataset.id);go(r.start+2);open(TB[r.table-1])};
let pre=null;
function form(t){shut();stopMove();pre=t||null;const s0=Math.min(1290,Math.ceil(now/15)*15);let o='';for(let m=A;m<=1290;m+=15)o+=`<option value="${m}"${m===s0?' selected':''}>${hm(m)}</option>`;let p='';for(let n=1;n<=8;n++)p+=`<option${n===2?' selected':''}>${n}</option>`;
 $('#form').innerHTML=X+`<h2>Nieuwe reservering</h2><label>Naam<input name="nm" autocomplete="off" maxlength="40"></label><div class="two"><label>Personen<select name="n">${p}</select></label><label>Tijd<select name="s">${o}</select></label></div><label>Opmerking<input name="o" autocomplete="off" maxlength="60" placeholder="Allergie, kinderstoel"></label><div id="adv" aria-live="polite"></div><button class="btn wine" style="width:100%;margin-top:10px">Zet in de agenda</button>`;
 $('#form').classList.add('on');advise();$('#form').nm.focus()}
function pick(){const f=$('#form'),n=+f.n.value,s=+f.s.value;return pre&&pre.n>=n&&free(pre.id,s,n)?pre:best(s,n)}
function advise(){const f=$('#form'),n=+f.n.value,s=+f.s.value,t=pick(),b=f.querySelector('.wine');b.disabled=!t;
 if(t){$('#adv').innerHTML=`Tafel ${t.id} is vrij van ${hm(s)} tot ${hm(s+dur(n))}.`;return}
 const al=[];for(let d=15;d<300&&al.length<3;d+=15)for(const q of[s-d,s+d])if(q>=A&&q<=1290&&al.length<3&&best(q,n))al.push(q);
 $('#adv').innerHTML=`Om ${hm(s)} is er geen tafel voor ${ps(n)}.<br>`+(al.length?'Wel vrij: '+al.sort((a,b)=>a-b).map(q=>`<button type="button" data-q="${q}">${hm(q)}</button>`).join(''):'De avond zit vol voor deze groep.')}
$('#form').onchange=advise;$('#form').onclick=e=>{const q=e.target.dataset.q;if(q){$('#form').s.value=q;advise()}};
$('#form').onsubmit=e=>{e.preventDefault();const f=e.target,nm=f.nm.value.trim();if(!nm){$('#adv').innerHTML='<span class="err">Vul een naam in.</span>';f.nm.focus();return}const t=pick();if(!t)return;
 const r={id:Math.max(0,...R.map(q=>q.id))+1,name:nm,n:+f.n.value,table:t.id,start:+f.s.value,note:f.o.value.trim()};R.push(r);changed();go(r.start+2);open(t)};
$('#bAdd').onclick=()=>form();
/* tijdlijn */
for(let h=17;h<=23;h++)$('#hours').insertAdjacentHTML('beforeend',`<span style="left:${(h*60-A)/390*100}%">${h}<i>:00</i></span>`);
$('#hours').firstChild.style.transform='none';
function curve(to){let d='M0 68';for(let m=A;m<=to;m+=3)d+=`L${m-A} ${(66-inside(m)/36*62).toFixed(1)}`;return d+`L${to-A} 68Z`}
function changed(){save();$('#a0').setAttribute('d',curve(Z));go(now)}
function go(m,play){if(!play)clearWalk();now=Math.max(A,Math.min(Z,m));$('#t').value=now;$('#t').setAttribute('aria-valuetext',hm(now));$('#clock').textContent=hm(Math.floor(now/5)*5);const n=inside(now),b=TB.filter(t=>at(t.id,now)).length;$('#count').textContent=`${n} ${n===1?'gast':'gasten'}, ${10-b} ${10-b===1?'tafel':'tafels'} vrij`;
 $('#a1').setAttribute('d',curve(now));$('#knob').style.left=(now-A)/390*100+'%';light(now);if(sel)fill()}
$('#t').oninput=e=>{play(false);go(+e.target.value)};
function play(on){playing=on;$('#pi').setAttribute('d',on?'M3 1h6v22H3zM13 1h6v22h-6z':'M3 1l18 11L3 23z');$('#play').setAttribute('aria-label',on?'Pauze':'Speel de avond af')}
$('#play').onclick=()=>{if(!playing&&now>=Z-1)go(A);play(!playing)};
/* ---------- lus ---------- */
let last=performance.now();
const zoomNear=true;let fr=0,ft=0;window.fps=()=>fr;
function tick(ms){ft+=((ms-last)-ft)*.05;fr=1000/ft;const dt=Math.min(.05,(ms-last)/1000);last=ms;const s=ms/1000;
 if(playing){go(now+dt*6.5,1);if(now>=Z)play(false)}
 for(const t of TB){const r=at(t.id,now);t.seats.forEach((q,i)=>{const on=r&&i<r.n?r.id:0;if(q.on!==on){const was=q.on&&R.find(o=>o.id===q.on);q.hold=false;if(playing&&!calm){if(was&&Math.abs(now-end(was))<8){guest(t,q,false);q.v=0;q.vel=0}if(on&&now-r.start<8){guest(t,q,true);q.hold=true}}q.on=on}const w=on&&!q.hold?1:0;if(calm){q.v=w}else{const lag=w&&q.v<.02&&Math.random()>.12;if(!lag){q.vel+=((w-q.v)*(w?130:200)-q.vel*(w?15:28))*dt;q.v+=q.vel*dt}}
   const v=Math.max(0,q.v);q.p.visible=v>.02;q.p.scale.setScalar(Math.max(.01,v));q.p.position.y=(1-Math.min(1,v))*.5;q.p.userData.b.rotation.set(calm?0:Math.sin(s*1.3+i*2+t.id)*.045,calm?0:Math.sin(s*.7+i*1.7+t.id*2)*.13,0);q.pop=Math.min(1,q.pop+dt*4);q.f.scale.setScalar(.75+.25*q.pop+Math.sin(q.pop*Math.PI)*.35);if(!calm){const P=W.g.position,wx=P.x-t.x-q.s.position.x,wz=P.z-t.z-q.s.position.z,dd=Math.hypot(wx,wz);let a=0;if(dd<2.4){a=Math.atan2(wx,wz)-q.s.rotation.y;a=Math.atan2(Math.sin(a),Math.cos(a));a=Math.max(-1,Math.min(1,a))}const h=q.p.userData.hd;if(dd>=2.4){const tk=Math.sin(s*.33+i*2.1+t.id);a=Math.abs(tk)>.35?Math.sign(tk)*.6:0}h.rotation.y+=(a-h.rotation.y)*.06;if(v>.9&&zoomNear)live(q,t,s,dt);h.rotation.x=dd<2.4?-.15:Math.sin(s*.8+i*3)*.06}q.f.visible=v>.5&&now>r?.start+15});
  const on=(r?1:.12)*candle;t.fl.forEach(([f,l],i)=>{const fl=calm?1:.9+.1*Math.sin(s*9+t.id*3+i)*Math.sin(s*5.3+t.id);l.intensity=on*2.1*fl;t.fl[i][2].material.opacity=on*.85*fl;f.visible=on>.25;f.scale.y=1.8*fl});
  if(t.cake)t.cake.visible=!!r&&/taart/i.test(r.note)&&now>=r.start+75;const gl=moving?(canMove(t)?.75+.25*Math.sin(s*5):0):sel===t?1:hov===t?.6:0;t.ring.material.opacity+=(gl-t.ring.material.opacity)*.2}
 if(!calm){dust.rotation.y=Math.sin(s*.05)*.2;dust.position.y=Math.sin(s*.2)*.15;serve(dt,s);mix(dt,s);crowd(dt);
  cx+=(ox-cx)*.04;cy+=(oy-cy)*.04}
 crack(dt);look();if(sel)place();ren.render(S,cam);requestAnimationFrame(tick)}
if(location.hash==='#test')window.__z={W,TB,S,B,ren,foc(o,z){focus=o;o.userData.zoom=z}};
size();look();changed();requestAnimationFrame(tick);
