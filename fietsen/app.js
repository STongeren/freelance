import * as T from 'three';
const $=s=>document.querySelector(s),eur=n=>'€ '+n.toFixed(2).replace('.',',').replace(',00',',-');
// id: [naam, prijs, minuten, x, y, labelkant]
const P={band:['Band plakken',17.5,30,86,540,'r'],spaak:['Wiel richten',27.5,45,788,438,'r'],ketting:['Ketting vervangen',42,45,398,452,'r'],rem:['Remmen afstellen',19,30,672,196,'l'],licht:['Licht repareren',15,15,792,236,'r'],zadel:['Zadel vervangen',34,15,372,104,'l'],bel:['Nieuwe bel',9.5,15,628,92,'l']};
const X={beurt:['Grote beurt',69,90]},ALL={...P,...X};
$('#parts').innerHTML=Object.entries(P).map(([k,p])=>`<button class="part ${p[5]}" aria-pressed="false" aria-label="${p[0]}, ${eur(p[1])}" data-k="${k}"><i><svg width="16" height="16" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path class="pl" d="M8 2v12M2 8h12"/><path class="ck" d="M2.5 8.5l4 4 7-8.5"/></svg></i><span>${p[0]}</span></button>`).join('');
/* agenda: 9:00 tot 17:00, kwartieren */
const O=540,E=1020,D=[];{const d=new Date();d.setHours(0,0,0,0);while(D.length<5){d.setDate(d.getDate()+1);if(d.getDay()%6)D.push(new Date(d))}}
const key=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`,hm=m=>`${String(m/60|0).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`;
const SEED=[[[540,60,'Grote beurt'],[630,45,'Ketting'],[780,90,'E-bike'],[930,45,'Remmen']],[[570,90,'Grote beurt'],[720,30,'Band'],[840,60,'Bakfiets']],[[540,120,'Twee kinderfietsen'],[690,45,'Wiel'],[750,120,'Grote beurt'],[900,90,'E-bike']],[[600,30,'Band'],[660,45,'Ketting'],[870,60,'Remmen']],[[540,45,'Licht'],[615,90,'Grote beurt'],[780,30,'Band'],[855,90,'Bakfiets']]];
let mine=[];try{mine=JSON.parse(localStorage.slag||'[]')}catch{}
let sel=new Set(),day=0,time=null,lastB=null;
const busy=i=>[...SEED[i],...mine.filter(b=>b.d===key(D[i])).map(b=>[b.t,b.l,b.w,1])];
const len=()=>[...sel].reduce((s,k)=>s+ALL[k][2],0),sum=()=>[...sel].reduce((s,k)=>s+ALL[k][1],0);
const free=(i,t)=>t+len()<=E&&!busy(i).some(b=>t<b[0]+b[1]&&b[0]<t+len());
const long=d=>d.toLocaleDateString('nl-NL',{weekday:'long',day:'numeric',month:'long'}),dl=m=>m<60?m+' minuten':`${m/60|0} uur${m%60?' en '+m%60+' minuten':''}`;
function toggle(k){sel.has(k)?sel.delete(k):sel.add(k);time=null;if(sel.has(k))queue(k);
 show('s1');draw()}
function draw(){document.querySelectorAll('.part').forEach(g=>{const on=sel.has(g.dataset.k);g.classList.toggle('on',on);g.setAttribute('aria-pressed',on)});
 $('#empty').hidden=sel.size>0;$('#tot').hidden=!sel.size;$('#n1').disabled=!sel.size;
 $('#jobs').innerHTML=[...sel].map(k=>`<li><div><b>${ALL[k][0]}</b><small>${dl(ALL[k][2])}</small></div>${eur(ALL[k][1])}<button class="del" data-k="${k}" aria-label="${ALL[k][0]} weghalen"><svg width="16" height="16" stroke="currentColor" stroke-width="2"><path d="M2 2l12 12M14 2L2 14"/></svg></button></li>`).join('');
 $('#tot').innerHTML=`<span>Samen</span><span>${eur(sum())}</span>`;
 $('#alt').innerHTML=sel.has('beurt')?'':`<button data-k="beurt">Weet ik niet, doe een grote beurt (${eur(69)})</button>`}
function slots(){$('#days').innerHTML=D.map((d,i)=>`<button data-i="${i}" aria-pressed="${i===day}" aria-label="${long(d)}">${d.toLocaleDateString('nl-NL',{weekday:'short'})}<b>${d.getDate()}</b></button>`).join('');
 let h='',any=0;for(let t=O;t<E;t+=30){const f=free(day,t);any+=f;h+=`<button ${f?'':'disabled'} data-t="${t}" aria-pressed="${t===time}">${hm(t)}</button>`}$('#times').innerHTML=h;
 $('#dur').textContent=any?`We zijn ${dl(len())} bezig. Doorgestreepte tijden zijn te kort of bezet.`:`Deze dag heeft geen plek voor ${dl(len())}. Kies een andere dag.`;$('#n2').disabled=time===null}
function show(s){['s1','s2','s3','s4'].forEach(k=>$('#'+k).hidden=k!==s);$('aside').scrollTop=0}
$('#parts').onclick=e=>{const k=e.target.closest('.part')?.dataset.k;if(k)toggle(k)};
$('#jobs').onclick=$('#alt').onclick=e=>{const k=e.target.closest('button')?.dataset.k;if(k)toggle(k)};
$('#n1').onclick=()=>{day=Math.max(0,D.findIndex((_,i)=>{for(let t=O;t<E;t+=30)if(free(i,t))return 1}));slots();show('s2')};
$('#days').onclick=e=>{const i=e.target.closest('button')?.dataset.i;if(i){day=+i;time=null;slots();$(`[data-i="${i}"]`).focus()}};
$('#times').onclick=e=>{const t=e.target.closest('button')?.dataset.t;if(t){time=+t;slots();$(`[data-t="${t}"]`).focus()}};
$('#n2').onclick=()=>{$('#recap').textContent=`${long(D[day])} om ${hm(time)}, ${eur(sum())}. Betalen doe je bij het ophalen.`;show('s3');$('#nm').focus()};
document.querySelectorAll('[data-b]').forEach(b=>b.onclick=()=>show(b.dataset.b));
$('#s3').onsubmit=e=>{e.preventDefault();const n=$('#nm'),t=$('#tel'),a=n.value.trim().length>1,b=t.value.replace(/\D/g,'').length>=10;n.nextElementSibling.textContent=a?'':'Vul je naam in.';t.nextElementSibling.textContent=b?'':'Vul een nummer van 10 cijfers in, dan bellen we als hij klaar is.';
 if(!a)return n.focus();if(!b)return t.focus();if(!free(day,time)){show('s2');return slots()}
 lastB={d:key(D[day]),t:time,l:len(),w:[...sel].map(k=>ALL[k][0]).join(', '),n:n.value.trim()};mine.push(lastB);localStorage.slag=JSON.stringify(mine);
 $('#done').textContent=`${lastB.n}, we verwachten je fiets ${long(D[day])} om ${hm(time)}. Hij is rond ${hm(time+lastB.l)} klaar.`;show('s4');shop()};
$('#ics').onclick=()=>{const f=m=>lastB.d.replace(/-/g,'')+'T'+hm(m).replace(':','')+'00',u=URL.createObjectURL(new Blob([['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Slag//NL','BEGIN:VEVENT','UID:'+Date.now()+'@slag.invalid','DTSTAMP:'+new Date().toISOString().replace(/[-:]|\.\d+/g,''),'DTSTART:'+f(lastB.t),'DTEND:'+f(lastB.t+lastB.l),'SUMMARY:Fiets naar Slag','DESCRIPTION:'+lastB.w.replace(/,/g,'\\,'),'END:VEVENT','END:VCALENDAR'].join('\r\n')],{type:'text/calendar'})),a=document.createElement('a');a.href=u;a.download='fiets.ics';a.click();URL.revokeObjectURL(u)};
$('#again').onclick=()=>{sel.clear();time=null;$('#s3').reset();draw();show('s1')};
const esc=s=>s.replace(/[&<>"]/g,c=>'&#'+c.charCodeAt()+';');
function shop(){$('#grid').innerHTML='<div></div>'+D.map(d=>`<div class="hd">${d.toLocaleDateString('nl-NL',{weekday:'short',day:'numeric'})}</div>`).join('')+`<div class="hours">${[...Array(8)].map((_,i)=>`<span style="top:${i*12.5}%">${hm(O+i*60)}</span>`).join('')}</div>`+D.map((d,i)=>`<div class="lane">${busy(i).map(b=>`<div class="ev ${b[3]?'new':''}" style="top:${(b[0]-O)/4.8}%;height:${b[1]/4.8}%">${esc(b[2])}</div>`).join('')}</div>`).join('')}
$('#mode').onclick=()=>{const o=document.body.classList.toggle('owner');$('#shop').hidden=!o;$('#mode').innerHTML=o?'<span class="w">Terug naar de k</span><span class="m">K</span>lant':'<span class="w">Bekijk als f</span><span class="m">F</span>ietsenmaker';$('#mode').setAttribute('aria-pressed',o);shop()};
draw();

/* ---------- de werkplaats in 3D ---------- */
const V=(x,y,z=0)=>new T.Vector3(x,y,z),pts=a=>a.map(p=>new T.Vector2(...p)),X3=x=>(x-500)/200,Y3=y=>(609-y)/200,PX=(x,y,z=0)=>V(X3(x),Y3(y),z);
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,view=$('#view');
const ren=new T.WebGLRenderer({antialias:true,alpha:true});ren.setPixelRatio(Math.min(devicePixelRatio,2));ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;ren.toneMapping=T.ACESFilmicToneMapping;ren.toneMappingExposure=1;view.append(ren.domElement);
const S=new T.Scene(),cam=new T.PerspectiveCamera(28,1,.1,80);
const M=(c,r=.6,o={})=>new T.MeshStandardMaterial({color:c,roughness:r,...o}),lak=(c)=>new T.MeshPhysicalMaterial({color:c,roughness:.28,clearcoat:1,clearcoatRoughness:.06});
const add=(g,m,x=0,y=0,z=0,p=S,cast=true)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=cast;o.receiveShadow=true;p.add(o);return o};
const box=(a,b,c)=>new T.BoxGeometry(a,b,c),cyl=(a,b,h,s=24)=>new T.CylinderGeometry(a,b,h,s),sph=(r,s=24)=>new T.SphereGeometry(r,s,s*.75|0);
{const e=new T.Scene(),b=(c,k,w,h,d,x,y,z)=>{const m=new T.Mesh(box(w,h,d),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k),side:T.DoubleSide}));m.position.set(x,y,z);e.add(m)};b('#9fd3ee',.8,24,14,24,0,3,0);b('#ffcb1f',.7,24,.2,24,0,-3,0);b('#fff',6,7,.2,3,0,8,3);b('#fff',4,.2,6,2,-9,4,5);b('#fff',3,2,5,.2,7,4,9);S.environment=new T.PMREMGenerator(ren).fromScene(e,.02).texture;S.environmentIntensity=.5}
S.add(new T.HemisphereLight('#eaf6ff','#d99a1f',.62));
const sun=new T.DirectionalLight('#fff3dc',2.35);sun.position.set(-4,8,6);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-5,right:5,top:5,bottom:-3,far:24});sun.shadow.bias=-.0005;sun.shadow.normalBias=.02;sun.shadow.radius=5;S.add(sun);
const m={red:lak('#d4222a'),blk:M('#1b1b1b',.55),rub:M('#232323',.9),chr:M('#dfe6ea',.16,{metalness:1}),tan:M('#8a4b22',.55),sun:lak('#ffcb1f'),wht:M('#fff8ee',.6),blu:M('#22427f',.85),shirt:M('#f4f0e6',.9),skin:M('#e9b08c',.65),hair:M('#4a2a18',.85),steel:M('#9aa4ab',.3,{metalness:.9}),grn:M('#4c8c46',.7),flat:M('#ffb300',.95,{envMapIntensity:.2})};
/* vloer */
{const f=add(new T.CircleGeometry(9,96),m.flat,0,0,2.2,S,false);f.rotation.x=-1.5708;const r=add(new T.RingGeometry(8.7,8.9,96),M('#fff',.9),0,.004,2.2,S,false);r.rotation.x=-1.5708}
const tube=(a,b,r,mt,p)=>{const d=b.clone().sub(a),o=add(cyl(r,r,d.length(),16),mt,0,0,0,p);o.position.copy(a).addScaledVector(d,.5);o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return o};
const bend=(a,r,mt,p,n=40)=>add(new T.TubeGeometry(new T.CatmullRomCurve3(a),n,r,12),mt,0,0,0,p);
/* ---------- fiets, elk onderdeel in een eigen groep ---------- */
const bike=new T.Group();S.add(bike);const grp=[];const G=(x,y,z=0,ex=[0,0,0],rt=[0,0,0])=>{const o=new T.Group(),i=new T.Group();o.add(i);o.position.set(x,y,z);o.userData={h:V(x,y,z),ex:V(...ex),rt};bike.add(o);grp.push(o);return i};
const RW=.8;
function wheel(x,ex){const g=G(x,Y3(438),0,ex,[0,1.2,0]),spin=new T.Group();g.add(spin);const tg=new T.TorusGeometry(RW-.055,.055,18,96),ty=add(tg,m.rub,0,0,0,g);ty.userData.b=tg.attributes.position.array.slice();
 add(new T.TorusGeometry(RW-.118,.02,12,96),m.chr,0,0,0,g);add(new T.TorusGeometry(RW-.1,.012,8,96),m.wht,0,0,.035,g,false);add(new T.TorusGeometry(RW-.1,.012,8,96),m.wht,0,0,-.035,g,false);
 const sg=cyl(.0055,.0055,RW-.15,5).translate(0,(RW-.15)/2,0),im=new T.InstancedMesh(sg,m.chr,28),o=new T.Object3D();im.castShadow=true;for(let i=0;i<28;i++){const s=i%2?1:-1;o.position.set(0,0,s*.05);o.rotation.set(-s*.072,0,i*Math.PI/14,'ZXY');o.updateMatrix();im.setMatrixAt(i,o.matrix)}spin.add(im);
 const h=add(cyl(.045,.045,.15,20),m.chr,0,0,0,spin);h.rotation.x=1.5708;const v=add(cyl(.01,.01,.07,8),m.sun,0,-(RW-.17),0,spin);
 const rf=add(box(.05,.13,.03),M('#ff8a1f',.3,{emissive:'#ff7a10',emissiveIntensity:.35}),.36,.2,0,spin);rf.rotation.z=.5;return{g,spin,ty,v:0}}
const W1=wheel(X3(212),[-1.6,.7,.9]),W2=wheel(X3(788),[1.7,.9,.7]);
function squash(w,f){const b=w.ty.userData.b,p=w.ty.geometry.attributes.position,lo=-(RW-.1*(1-f));for(let i=0;i<p.count;i++){const x=b[i*3],y=b[i*3+1],z=b[i*3+2],k=Math.max(0,lo-y+.05)*(1-f);p.setXYZ(i,x*(1+k*.25),Math.max(y,lo),z*(1+k*9))}p.needsUpdate=true;w.ty.geometry.computeVertexNormals()}
const fr=G(0,0,0,[0,1.5,-.6],[0,.5,0]),bb=PX(452,446),ax=PX(212,438),hd=PX(700,232),st=PX(366,118);
tube(PX(372,150),bb,.062,m.red,fr);bend([bb,PX(560,420),PX(652,320),PX(696,222)],.068,m.red,fr);bend([PX(386,200),PX(490,248),PX(610,236),PX(690,206)],.056,m.red,fr);tube(PX(676,150),PX(706,250),.075,m.red,fr);
for(const s of[-1,1]){const z=s*.1;tube(PX(376,156,s*.05),PX(212,438,z),.03,m.red,fr);tube(PX(452,446,s*.05),PX(212,438,z),.034,m.red,fr)}
const ba=add(cyl(.09,.09,.16,24),m.chr,bb.x,bb.y,0,fr);ba.rotation.x=1.5708;for(const[p,r]of[[PX(678,156),.085],[PX(705,246),.085],[PX(371,148),.072]]){const o=add(cyl(r,r,.05,24),m.chr,p.x,p.y,0,fr);o.rotation.z=.29}
{const c=document.createElement('canvas');c.width=512;c.height=128;const g=c.getContext('2d');g.fillStyle='#fff';g.font='92px "Bowlby One",sans-serif';g.textAlign='center';document.fonts.load('92px "Bowlby One"').then(()=>{g.fillText('Slag',256,96);t.needsUpdate=true});const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const d=add(new T.PlaneGeometry(.44,.11),new T.MeshBasicMaterial({map:t,transparent:true}),X3(585),Y3(391),.075,fr,false);d.rotation.z=.68}
/* spatborden, drager, standaard */
const fen=G(0,0,0,[-.9,1.9,.4],[.6,0,0]);function fender(x,a,b){const o=add(new T.TorusGeometry(RW+.075,.05,10,60,b-a),m.blk,x,Y3(438),0,fen);o.rotation.z=a;o.scale.z=1.5}fender(X3(212),.72,3.1);
const fen2=G(0,0,0,[1.5,1.9,-.4],[-.6,0,0]);{const o=add(new T.TorusGeometry(RW+.075,.05,10,60,2.1),m.blk,X3(788),Y3(438),0,fen2);o.rotation.z=.5;o.scale.z=1.5}
const rack=G(0,0,0,[-1.5,1.6,-.5],[0,-.6,.2]);for(const s of[-1,1]){tube(PX(104,256,s*.14),PX(330,256,s*.14),.018,m.blk,rack);tube(PX(150,256,s*.14),PX(212,438,s*.13),.015,m.blk,rack);tube(PX(282,256,s*.14),PX(212,438,s*.13),.015,m.blk,rack)}for(const x of[110,170,230,290])tube(PX(x,256,-.14),PX(x,256,.14),.015,m.blk,rack);
add(box(.06,.13,.16),M('#ff3030',.3,{emissive:'#ff1010',emissiveIntensity:.6}),X3(98),Y3(268),0,rack);const roll=add(cyl(.11,.11,.5,28),M('#3a7d6b',.95),X3(215),Y3(256)+.13,0,rack);roll.rotation.x=1.5708;for(const z of[-.15,.15])add(new T.TorusGeometry(.113,.014,8,32),m.tan,X3(215),Y3(256)+.13,z,rack);
const stand=G(0,0,0,[-.3,-.2,1.5],[1,0,0]);tube(PX(412,452,.08),V(X3(372),.03,.34),.022,m.blk,stand);
/* vork, stuur, krat */
const fork=G(0,0,0,[1.1,1.2,-.9],[0,1,0]);for(const s of[-1,1])bend([PX(706,250,s*.05),PX(722,310,s*.09),PX(752,382,s*.1),PX(788,438,s*.1)],.034,m.red,fork);add(box(.1,.06,.2),m.chr,X3(707),Y3(254),0,fork);tube(PX(676,152),PX(662,92),.036,m.chr,fork);
const bar=G(0,0,0,[.5,2.3,.6],[.8,.3,0]);{const c=[PX(566,100,.44),PX(600,84,.44),PX(646,74,.36),PX(664,88,.14),PX(664,90,0)];bend([...c,...c.slice(0,4).reverse().map(p=>V(p.x,p.y,-p.z))],.027,m.chr,bar,90);for(const s of[-1,1])tube(PX(528,108,s*.44),PX(582,94,s*.44),.045,m.tan,bar)}
const crate=G(0,0,0,[2.1,1.5,.3],[0,-.9,.3]);{const cx=1.5,cy=2.16,wd=M('#f2c94c',.6);const s=.78,d=.56,h=.38;add(box(s,.03,d),wd,cx,cy,0,crate);for(const q of[-1,1])for(let i=0;i<3;i++){add(box(s,.085,.025),wd,cx,cy+.06+i*.13,q*d/2,crate);add(box(.025,.085,d),wd,cx+q*s/2,cy+.06+i*.13,0,crate)}for(const a of[-1,1])for(const b of[-1,1])add(box(.05,h+.03,.05),wd,cx+a*s/2,cy+h/2,b*d/2,crate);
 for(const z of[-.16,.16]){tube(V(1.1,2.13,z),V(1.9,2.13,z),.015,m.blk,crate);tube(V(1.66,2.13,z),V(X3(788),Y3(438),z*.8),.014,m.blk,crate)}
 const tul=['#e8323a','#ff8a5c','#f7f0e4','#e8323a','#ef6fa0','#ffb02e'];for(let i=0;i<15;i++){const a=i*2.4,r=.05+.016*i,x=cx+Math.cos(a)*r*1.3,z=Math.sin(a)*r*.9,h=.5+((i*7)%5)*.05,tx=x+Math.cos(a)*.09;tube(V(x,cy+.1,z),V(tx,cy+h,z*1.3),.012,m.grn,crate);const t=add(new T.LatheGeometry(pts([[0,0],[.045,.02],[.058,.07],[.04,.13],[.018,.14]]),12),M(tul[i%6],.5),tx,cy+h-.02,z*1.3,crate);t.rotation.z=-Math.cos(a)*.2;const l=add(sph(.07,10),m.grn,x+.03,cy+h*.68,z,crate);l.scale.set(.35,1.7,.14);l.rotation.y=a}}
/* crank, ketting */
const crk=G(bb.x,bb.y,0,[.2,-.3,1.9],[0,.9,2]);const crank=new T.Group();crk.add(crank);{const r=add(new T.TorusGeometry(.2,.022,10,56),m.sun,0,0,.1,crank);for(let i=0;i<5;i++){const a=i*1.2566,o=add(box(.19,.035,.02),m.sun,Math.cos(a)*.1,Math.sin(a)*.1,.1,crank);o.rotation.z=a}const h=add(cyl(.045,.045,.3,20),m.chr,0,0,0,crank);h.rotation.x=1.5708;
 for(const s of[1,-1]){const o=add(box(.05,.46,.03),m.chr,0,-s*.22,s*.15,crank);const p=new T.Group();p.position.set(0,-s*.43,s*.25);crank.add(p);p.userData.pd=1;add(box(.22,.045,.15),m.blk,0,0,0,p);add(box(.23,.02,.03),m.sun,0,0,.06,p)}}
const chg=G(0,0,0,[-.6,-.5,1.7],[.5,0,0]),NL=92,links=new T.InstancedMesh(box(.032,.026,.03),m.steel,NL);links.castShadow=true;links.frustumCulled=false;chg.add(links);{const c=add(cyl(.09,.09,.03,20),m.steel,ax.x,ax.y,.1,chg);c.rotation.x=1.5708}
const lo=new T.Object3D();let choff=0;function chain(f){const a=ax,b=bb,ra=.1,rb=.2,L=b.x-a.x,t=L*2+Math.PI*(ra+rb),sag=.3*(1-f);for(let i=0;i<NL;i++){let d=((i/NL*t+choff)%t+t)%t,x,y,r;
  if(d<L){const q=d/L;x=a.x+L*q;y=a.y+ra+(b.y+rb-a.y-ra)*q;r=.06}else if((d-=L)<Math.PI*rb){const q=Math.PI/2-d/rb;x=b.x+Math.cos(q)*rb;y=b.y+Math.sin(q)*rb;r=q-1.57}else if((d-=Math.PI*rb)<L){const q=d/L;x=b.x-L*q;y=b.y-rb+(a.y-ra-b.y+rb)*q-Math.sin(q*Math.PI)*sag;r=Math.cos(q*Math.PI)*sag*2.4}else{d-=L;const q=-Math.PI/2-d/ra;x=a.x+Math.cos(q)*ra;y=a.y+Math.sin(q)*ra;r=q-1.57}
  lo.position.set(x,y,.1);lo.rotation.set(0,0,r);lo.updateMatrix();links.setMatrixAt(i,lo.matrix)}links.instanceMatrix.needsUpdate=true}
/* zadel */
const sg=G(st.x-.03,Y3(118),0,[-.5,2.2,.9],[.4,.9,-.6]),sad=new T.Group();sg.add(sad);tube(V(.03,-.14),V(-.04,.17),.032,m.chr,sg);{const s=add(sph(.2,32),m.tan,-.1,.27,0,sad);s.scale.set(1.15,.42,1);const n=add(new T.CapsuleGeometry(.07,.34,8,20),m.tan,.16,.28,0,sad);n.rotation.z=1.5;n.scale.set(.75,1,1);const b=add(new T.CylinderGeometry(.19,.1,.1,32),m.tan,-.1,.24,0,sad);b.scale.x=1.1;for(const z of[-.1,.1]){for(let i=0;i<4;i++){const o=add(new T.TorusGeometry(.036,.009,8,20),m.chr,-.19,.1+i*.026,z,sad);o.rotation.x=1.5708}}for(const[x,z]of[[-.25,.1],[-.25,-.1],[-.1,.14],[-.1,-.14]])add(sph(.013,10),m.sun,x,.345,z*.85,sad)}
/* lamp, rem en bel */
const lg=G(X3(716),Y3(216),0,[1.5,.3,1.3],[0,1.4,0]),lamp=new T.Group();lg.add(lamp);const lens=M('#fff6d8',.15,{emissive:'#ffe39a',emissiveIntensity:0});{const o=add(cyl(.085,.05,.17,28),m.chr,.14,0,0,lamp);o.rotation.z=-1.5708;const l=add(cyl(.08,.08,.025,28),lens,.232,0,0,lamp);l.rotation.z=-1.5708;add(box(.08,.04,.05),m.blk,.02,0,0,lamp)}
const beamM=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{g:{value:0}},vertexShader:'varying vec2 u;varying vec3 n,e;void main(){u=uv;n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);e=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',fragmentShader:'varying vec2 u;varying vec3 n,e;uniform float g;void main(){float f=pow(abs(dot(normalize(n),normalize(e))),1.3);gl_FragColor=vec4(1.,.95,.7,f*pow(u.y,1.6)*.75*g);}'});
const bm=new T.Mesh(new T.CylinderGeometry(.08,.42,1.7,40,1,true).translate(0,-.85,0),beamM);bm.rotation.z=1.5;bm.position.x=.24;lamp.add(bm);
const brk=G(0,0,0,[.7,.5,1.6],[0,.4,.8]),pads=new T.Group();brk.add(pads);pads.position.copy(PX(724,300));for(const s of[-1,1]){add(box(.1,.045,.04),m.blk,.03,-.02,s*.09,pads);const o=bend([V(0,.13,0),V(0,.1,s*.1),V(.02,0,s*.12)],.017,m.chr,pads,14)}
const cab=add(new T.BufferGeometry(),m.blk,0,0,0,brk);const lev=new T.Group();lev.position.copy(PX(600,90,.44));brk.add(lev);bend([V(0,0,0),V(-.1,-.05,.03),V(-.28,-.04,.04)],.016,m.chr,lev,16);
let cabF=-1;function cable(f){if(Math.abs(f-cabF)<.004)return;cabF=f;cab.geometry.dispose();const d=1-f;cab.geometry=new T.TubeGeometry(new T.CatmullRomCurve3([PX(606,88,.44),V(X3(640)+d*.12,Y3(96)+.1*d,.5+d*.25),V(X3(690)+d*.25,Y3(170)-d*.25,.3+d*.35),V(X3(708)+.05*d,Y3(240)-d*.18,.14+d*.2),PX(724,278,0)]),44,.011,8)}
const bg=G(X3(622),Y3(76)+.04,.38,[-.2,1.8,1.5],[0,2,0]),bell=new T.Group();bg.add(bell);add(new T.SphereGeometry(.085,32,16,0,7,0,1.5708),m.sun,0,0,0,bell);add(cyl(.088,.088,.018,32),m.chr,0,0,0,bell);add(sph(.016,10),m.chr,0,.09,0,bell);const waves=[0,1,2].map(i=>{const o=new T.Mesh(new T.RingGeometry(.96,1,48),new T.MeshBasicMaterial({color:'#fff',transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false}));bg.add(o);o.position.y=.05;return o});let ringT=9;
/* ---------- kar, banden en pomp ---------- */
{const c=new T.Group();c.position.set(2.75,0,-1.7);c.rotation.y=-.3;S.add(c);add(box(1.05,1.15,.62),m.red,0,.78,0,c);for(let i=0;i<4;i++){add(box(.95,.22,.03),m.red,0,.4+i*.27,.32,c);const h=add(cyl(.016,.016,.5,10),m.chr,0,.45+i*.27,.36,c);h.rotation.z=1.5708}add(box(1.15,.06,.7),m.blk,0,1.38,0,c);for(const a of[-1,1])for(const b of[-1,1]){const w=add(cyl(.09,.09,.06,20),m.blk,a*.42,.09,b*.24,c);w.rotation.x=1.5708}
 add(cyl(.09,.07,.24,20),m.sun,-.32,1.53,.05,c);for(let i=0;i<4;i++)tube(V(-.35+i*.025,1.5,.05),V(-.44+i*.08,1.95,.02),.015,i%2?m.chr:m.red,c);add(cyl(.07,.06,.16,20),m.wht,.3,1.49,.1,c);const h=add(new T.TorusGeometry(.045,.012,8,20),m.wht,.38,1.49,.1,c);
 const p=new T.Group();p.position.set(-2.55,0,-1.1);S.add(p);add(box(.5,.04,.14),m.blk,0,.03,0,p);add(cyl(.055,.055,.95,20),m.sun,0,.52,0,p);add(cyl(.012,.012,.3,8),m.chr,0,1.13,0,p);tube(V(-.17,1.28,0),V(.17,1.28,0),.028,m.blk,p);bend([V(.05,.12,0),V(.3,.05,.15),V(.42,.05,-.1),V(.2,.4,.1),V(.06,.8,.03)],.015,m.blk,p)}
/* ---------- de monteur ---------- */
const DN=V(0,-1,0),q1=new T.Quaternion(),q2=new T.Quaternion(),va=V(0,0),vb=V(0,0),ve=V(0,0),tp=V(0,0),MS=1.72;
const w=(()=>{const g=new T.Group(),hip=new T.Group(),tor=new T.Group(),hd=new T.Group();g.add(hip);hip.add(tor);hip.position.y=.84;S.add(g);g.scale.setScalar(MS);
 const t=add(new T.LatheGeometry(pts([[0,-.07],[.14,-.06],[.155,.02],[.15,.14],[.15,.26],[.165,.38],[.15,.45],[.1,.5],[.05,.52],[.045,.58],[0,.58]]),32),m.shirt,0,0,0,tor);t.scale.z=.82;
 const ov=add(new T.LatheGeometry(pts([[0,-.075],[.147,-.065],[.162,.02],[.157,.14],[.156,.2]]),32),m.blu,0,0,0,tor);ov.scale.z=.84;add(box(.17,.2,.02),m.blu,0,.27,.132,tor).rotation.x=-.03;add(box(.09,.07,.012),M('#1a3466',.9),0,.27,.147,tor);for(const s of[-1,1]){bend([V(s*.07,.36,.142),V(s*.09,.47,.09),V(s*.09,.49,0),V(s*.08,.4,-.12),V(s*.06,.18,-.135)],.014,m.blu,tor,20);add(sph(.012,10),m.sun,s*.07,.35,.155,tor)}
 hd.position.y=.69;tor.add(hd);add(sph(.13,32),m.skin,0,0,0,hd).scale.set(.95,1.05,.95);add(cyl(.045,.05,.1,16),m.skin,0,-.13,0,hd);const ey=[];for(const s of[-1,1]){const e=add(sph(.0155,12),M('#16110f',.2),s*.046,.018,.114,hd,false);ey.push(e);const b=add(box(.046,.011,.014),m.hair,s*.048,.053,.115,hd,false);b.rotation.z=-s*.12;add(sph(.03,12),m.skin,s*.126,-.002,0,hd).scale.x=.5;const c=add(sph(.022,10),M('#e58a74',.8),s*.072,-.028,.097,hd,false);c.scale.z=.3;
  const mo=add(new T.CapsuleGeometry(.017,.05,6,12),m.hair,s*.03,-.048,.118,hd,false);mo.rotation.z=s*1.25}
 add(sph(.021,12),m.skin,0,-.012,.13,hd,false);const hr=add(new T.SphereGeometry(.137,28,18,0,7,0,1.75),m.hair,0,.005,-.012,hd);hr.rotation.x=-.45;
 const cp=add(new T.SphereGeometry(.142,32,16,0,7,0,1.35),m.red,0,.035,-.004,hd);cp.scale.set(1,.8,1.02);const br=add(cyl(.1,.1,.014,32),m.red,0,.062,.11,hd);br.scale.z=.85;br.rotation.x=.12;
 const arms=[],legs=[],sh=M('#3a2416',.5),U=new T.CapsuleGeometry(.05,.16,6,16).translate(0,-.12,0),F=new T.CapsuleGeometry(.036,.17,6,16).translate(0,-.12,0);
 for(const s of[1,-1]){const u=new T.Group(),l=new T.Group();u.position.set(s*.175,.42,0);l.position.y=-.24;u.add(l);tor.add(u);add(U,m.shirt,0,0,0,u);add(F,m.skin,0,0,0,l);add(cyl(.047,.045,.05,16),m.shirt,0,-.025,0,l);add(sph(.046,16),m.skin,0,-.25,0,l);arms.push({u,l,s});
  const a=new T.Group(),b=new T.Group(),f=new T.Group();a.position.set(s*.08,-.02,0);b.position.y=-.38;f.position.y=-.4;a.add(b);b.add(f);hip.add(a);add(new T.CapsuleGeometry(.074,.26,6,16).translate(0,-.18,0),m.blu,0,0,0,a);add(new T.CapsuleGeometry(.057,.27,6,16).translate(0,-.18,0),m.blu,0,0,0,b);const o=add(sph(.066,18),sh,0,-.002,.038,f);o.scale.set(.88,.62,1.75);legs.push({a,b,f})}
 const wr=new T.Group();wr.position.set(0,-.26,.02);wr.rotation.x=1.1;arms[1].l.add(wr);add(box(.026,.24,.014),m.chr,0,-.09,0,wr);const j=add(new T.TorusGeometry(.03,.012,8,20,4.6),m.chr,0,-.235,0,wr);j.rotation.z=2.5;
 return{g,hip,tor,hd,arms,legs,ey,wr,p:0,go:0,sq:0,v:0,bl:2}})();
w.g.position.set(2.2,0,-.82);
function reach(a,P,k){const A1=.24,A2=.27;va.copy(P);w.tor.worldToLocal(va);va.sub(a.u.position);const d=Math.min(va.length(),A1+A2-.005),c=(A1*A1+d*d-A2*A2)/(2*A1*d);va.normalize();vb.set(a.s*.9,-.5,-.2);vb.addScaledVector(va,-vb.dot(va)).normalize();ve.copy(va).multiplyScalar(c).addScaledVector(vb,Math.sqrt(Math.max(0,1-c*c)));q1.setFromUnitVectors(DN,ve);a.u.quaternion.slerp(q1,k);ve.multiplyScalar(-A1).addScaledVector(va,d).normalize();q2.setFromUnitVectors(DN,ve);a.l.quaternion.slerp(q1.invert().multiply(q2),k)}
const eu=new T.Euler();function swing(a,x,z,b,k){q1.setFromEuler(eu.set(x,0,z));a.u.quaternion.slerp(q1,k);q2.setFromEuler(eu.set(b,0,0));a.l.quaternion.slerp(q2,k)}
/* waar staat hij, en wat raakt hij aan */
const SPOT={band:[-1.75,PX(112,520)],spaak:[1.25,PX(788,438)],ketting:[-.55,PX(398,440)],rem:[.85,PX(722,300)],licht:[1.1,PX(738,216)],zadel:[-.75,PX(362,92)],bel:[.5,PX(624,74,.2)],beurt:[-.2,PX(470,300)]};
const fix={band:0,spaak:0,ketting:0,rem:0,licht:0,zadel:0,bel:0},vel={...fix},want={...fix},jobs=[];let job=null,jt=0;
function queue(k){if(!jobs.includes(k))jobs.push(k)}
let ac;const snd=(f,d,t=0,v=.05,ty='square')=>{try{ac??=new AudioContext();const n=ac.currentTime+t,o=ac.createOscillator(),g=ac.createGain();o.type=ty;o.frequency.value=f;g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.0001,n+d);o.connect(g).connect(ac.destination);o.start(n);o.stop(n+d)}catch{}};
const ding=()=>{ringT=0;for(const[f,v]of[[2093,.09],[4210,.04],[6290,.02]]){snd(f,.9,0,v,'sine');snd(f,1.1,.16,v,'sine')}};
/* vonken */
const sp=[...Array(22)].map((_,i)=>{const o=add(new T.OctahedronGeometry(.035),new T.MeshBasicMaterial({color:['#fff','#ffcb1f','#ff7a3c'][i%3]}),0,-9,0,S,false);o.userData={v:V(0,0),t:9};return o});let si=0;function burst(P,n=10){for(let i=0;i<n;i++){const o=sp[si++%22],a=Math.random()*6.28,q=.8+Math.random()*1.5;o.position.copy(P);o.userData.v.set(Math.cos(a)*q,Math.sin(a)*q+.9,.5+Math.random());o.userData.t=0}}
function done(k){const P=SPOT[k][1];burst(P,k==='beurt'?22:12);if(k==='bel'||k==='beurt')ding();if(k==='band'||k==='beurt')W1.v=11;if(k==='spaak'||k==='beurt')W2.v=13;if(k==='ketting'){W1.v=9}snd(880,.12,0,.04,'triangle');snd(1320,.2,.09,.04,'triangle')}
const fixd=k=>sel.has(k)||sel.has('beurt'),began=new Set();
function mech(dt,t){if(!job&&jobs.length){job=jobs.shift();jt=0;if(!sel.has(job))job=null}
 const tx=job?SPOT[job][0]:2.3,g=w.g,dx=tx-g.position.x,far=Math.abs(dx)>.03;let rot=job?0:-.42,low=0;
 const spd=far?Math.min(3.1,Math.abs(dx)*5+.3):0;w.v+=(spd-w.v)*Math.min(1,dt*9);
 if(job&&!far){jt+=dt;low=Math.min(1,Math.max(0,(1.75-SPOT[job][1].y)/1.15))}
 if(far&&w.sq>.25)w.v=0;const st=Math.sign(dx)*Math.min(Math.abs(dx),w.v*dt);g.position.x+=st;if(far)rot=Math.sign(dx)*1.35;
 g.rotation.y+=(rot-g.rotation.y)*Math.min(1,dt*9);w.sq+=(low-w.sq)*(1-Math.exp(-dt*9));const s=w.sq;
 w.p+=Math.abs(st)/MS*4.6;w.go+=((far&&w.v>.1?1:0)-w.go)*Math.min(1,dt*9);const go=w.go,p=w.p;
 w.legs.forEach((l,i)=>{const q=p+i*Math.PI,k=.95*Math.max(0,Math.cos(q))*go+.05;l.a.rotation.set(-Math.sin(q)*.5*go-.03-1.72*s,0,(i?-1:1)*.22*s);l.b.rotation.x=k+2.25*s;l.f.rotation.x=(-k*.45+Math.max(0,-Math.sin(q))*.35)*go-.5*s});
 w.hip.position.y=.84-(.035-.035*Math.abs(Math.cos(p)))*go-.43*s+Math.sin(t*1.8)*.004;w.hip.rotation.set(0,Math.sin(p)*.13*go,Math.cos(p)*.045*go);w.tor.rotation.set(.05+.3*s+(job&&!far?.14:0),-Math.sin(p)*.2*go,0);g.updateMatrixWorld(true);
 const k=1-Math.exp(-dt*13),busy=job&&!far;
 if(busy){tp.copy(SPOT[job][1]);tp.z-=.12;const wig=Math.sin(jt*17)*.05;tp.x+=wig;tp.y+=Math.cos(jt*17)*.04;reach(w.arms[1],tp,k);tp.x+=.32-wig*2;tp.y+=.04;reach(w.arms[0],tp,k);
  const n=Math.floor(jt*5);if(n!==w.n&&jt>.3&&jt<1){w.n=n;snd(1500+n%2*500,.03,0,.03)}
  if(jt>.95&&!w.d){w.d=1;began.add(job);done(job)}if(jt>1.5){job=null;w.d=0}}
 else if(go>.15){w.arms.forEach((a,i)=>{const q=Math.sin(p+(i?Math.PI:0));swing(a,q*.6,a.s*.1,-.35-.2*Math.max(0,-q),k)})}
 else{const u=(t%9)<2.2?1:0;swing(w.arms[1],-.75-.1*Math.sin(t*6)*u,-.18,-1.35,k);swing(w.arms[0],.12,.34,-.5+Math.sin(t*1.8)*.03,k)}
 const lk=busy?0:-.3+Math.sin(t*.55)*.45,ly=busy?.38:.05;w.hd.rotation.y+=(lk*(1-go)-w.hd.rotation.y)*Math.min(1,dt*6);w.hd.rotation.x+=(ly-w.hd.rotation.x)*Math.min(1,dt*6);w.bl-=dt;const b=w.bl<.1?.1:1;if(w.bl<0)w.bl=2+Math.random()*3;w.ey.forEach(e=>e.scale.y=1.25*b)}
/* ---------- opening en beeld ---------- */
let intro=calm?9:0,yaw=.26,pit=.13,drag=null,mx=0,cx=0;const oc=(x,a,b)=>{const q=Math.min(1,Math.max(0,(x-a)/(b-a)));return 1-(1-q)**3},bo=x=>{const c=1.9,y=x-1;return 1+(c+1)*y*y*y+c*y*y};
function size(){const W=view.clientWidth,H=view.clientHeight;if(!W||!H)return;ren.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix()}new ResizeObserver(size).observe(view);size();
function look(){const a=cam.aspect,small=innerWidth<=900,D=Math.max(2.95/(Math.tan(.2443)*a),small?8.2:9.6),y=small?2.45:2.06+Math.max(0,(D-10.3)*.06);const yy=yaw+cx*.12;cam.position.set(Math.sin(yy)*Math.cos(pit)*D,y+Math.sin(pit)*D,Math.cos(yy)*Math.cos(pit)*D);cam.lookAt(0,y,0)}
const el=ren.domElement;el.onpointerdown=e=>{drag={x:e.clientX,y:yaw};el.setPointerCapture(e.pointerId)};el.onpointermove=e=>{mx=e.clientX/innerWidth-.5;if(drag)yaw=Math.max(-.75,Math.min(.85,drag.y-(e.clientX-drag.x)*.005))};el.onpointerup=el.onpointercancel=()=>drag=null;
const btn=Object.fromEntries([...document.querySelectorAll('.part')].map(b=>[b.dataset.k,b])),pv=V(0,0);
let last=0,tm=0,sq=-1,fl=0;
function frame(now){requestAnimationFrame(frame);const dt=Math.min(.033,(now-last)/1000||.016);last=now;if(document.body.classList.contains('owner'))return;tm+=dt;
 if(intro<9){intro+=dt;grp.forEach((o,i)=>{const d=o.userData,a=.5+i*.07,q=Math.min(1,Math.max(0,(intro-a)/.85)),e=1-bo(q<1?q:1)*1,f=q>=1?0:e;o.position.copy(d.h).addScaledVector(d.ex,f);o.position.y+=f>0?Math.sin(intro*1.4+i)*.05*f:0;o.rotation.set(d.rt[0]*f,d.rt[1]*f,d.rt[2]*f);if(q>=1&&!d.ok){d.ok=1;if(i%3===0)burst(o.position.lengthSq()?o.position:V(0,1.3,.2),3)}});if(intro>2.6){$('#parts').classList.remove('wait')}if(intro>3.2)intro=9}
 else $('#parts').classList.remove('wait');
 mech(dt,tm);
 for(const k in fix){want[k]=fixd(k)&&(began.has(k)||began.has('beurt')||calm)?1:0;if(!fixd(k))began.delete(k);vel[k]+=((want[k]-fix[k])*150-vel[k]*13)*dt;fix[k]+=vel[k]*dt}if(!sel.has('beurt'))began.delete('beurt');
 const c=x=>Math.max(0,Math.min(1,x));if(Math.abs(fix.band-sq)>.003){sq=fix.band;squash(W1,c(sq))}const F=1-c(fix.band);bike.rotation.z=F*.033;bike.position.y=-F*.052;
 W1.v*=Math.exp(-dt*1.1);W2.v*=Math.exp(-dt*.9);W1.spin.rotation.z-=W1.v*dt;W2.spin.rotation.z-=W2.v*dt;crank.rotation.z-=W1.v*dt*.5;choff+=W1.v*dt*.1;crank.children.forEach(p=>{if(p.userData.pd)p.rotation.z=-crank.rotation.z});chain(fix.ketting);
 W2.g.rotation.x=(1-fix.spaak)*.11*(W2.v>.5?Math.sin(tm*20):1);W2.g.rotation.y=(1-fix.spaak)*.16;
 sad.rotation.set((1-fix.zadel)*.3,0,(1-fix.zadel)*.42);sad.position.y=(fix.zadel-c(fix.zadel))*.25;
 lamp.rotation.z=-(1-fix.licht)*1.15;fl=fix.licht>.6?1:(Math.sin(tm*23)*Math.sin(tm*7.1)>.72?.5:0);lens.emissiveIntensity=fl*3;beamM.uniforms.g.value+=((fix.licht>.6?1:0)-beamM.uniforms.g.value)*Math.min(1,dt*8);
 cable(c(fix.rem));lev.rotation.z=(1-fix.rem)*.75;pads.rotation.x=(1-fix.rem)*.4;pads.position.y=Y3(300)-(1-fix.rem)*.06;
 bell.rotation.z=(1-fix.bel)*-2.3;bell.position.set(0,(1-fix.bel)*-.1,0);bell.scale.setScalar(.9+.25*fix.bel);ringT+=dt;if(ringT<1)bell.rotation.z+=Math.sin(ringT*60)*.16*(1-ringT);waves.forEach((o,i)=>{const q=(ringT-i*.14)/.75;o.scale.setScalar(.15+Math.max(0,q)*.7);o.material.opacity=q>0&&q<1?(1-q)*.9:0;o.quaternion.copy(cam.quaternion)});
 for(const o of sp){const d=o.userData;d.t+=dt;if(d.t<.8){d.v.y-=5.5*dt;o.position.addScaledVector(d.v,dt);o.scale.setScalar(1-d.t/.8);o.rotation.x+=dt*9}else o.position.y=-9}
 cx+=(mx-cx)*Math.min(1,dt*4);look();ren.render(S,cam);
 const Wd=view.clientWidth,Hd=view.clientHeight;for(const k in P){pv.copy(PX(P[k][3],P[k][4],.12)).applyMatrix4(bike.matrixWorld).project(cam);let x=(pv.x+1)/2*Wd,y=(1-pv.y)/2*Hd;const b=btn[k],l=P[k][5]==='l'&&innerWidth>900;b.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)${l?' translateX(calc(-100% + 22px))':''}`}}
if(location.hash==='#test')window.__z={S,cam,ren,w,fix,W1,W2,jobs,toggle,set yaw(v){yaw=v},get job(){return job}};
squash(W1,0);chain(0);cable(0);requestAnimationFrame(frame);
