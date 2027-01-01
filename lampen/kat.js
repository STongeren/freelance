// De kat: een doorlopend lijf met botten, echte vacht en beweging die door veren wordt gestuurd.
import * as T from 'three';
const V=(x,y,z)=>new T.Vector3(x,y,z),cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
/* veer: rekent in kleine stapjes, dus gelijk bij elke beeldsnelheid */
class Spring{constructor(f,z=1,x=0){this.f=f*6.2832;this.z=z;this.x=x;this.v=0}to(t,dt){const n=Math.max(1,Math.ceil(dt*240)),h=dt/n;for(let i=0;i<n;i++){this.v+=(this.f*this.f*(t-this.x)-2*this.z*this.f*this.v)*h;this.x+=this.v*h}return this.x}}
/* vloeiend spoor door vaste punten, zonder stilstand bij elk punt */
function track(K,t){const n=K.length;if(t<=K[0][0])return K[0].slice(1);if(t>=K[n-1][0])return K[n-1].slice(1);let i=0;while(K[i+1][0]<t)i++;const a=K[i],b=K[i+1],h=b[0]-a[0],u=(t-a[0])/h,tan=(j,c)=>j<=0||j>=n-1?0:(K[j+1][c]-K[j-1][c])/(K[j+1][0]-K[j-1][0]);const u2=u*u,u3=u2*u,o=[];for(let c=1;c<a.length;c++)o.push((2*u3-3*u2+1)*a[c]+(u3-2*u2+u)*h*tan(i,c)+(3*u2-2*u3)*b[c]+(u3-u2)*h*tan(i+1,c));return o}
export async function makeCat({shells=14,brass}){
 const buf=await(await fetch('cat.bin')).arrayBuffer(),[nv,ni,nb]=new Uint32Array(buf,0,4);let o=16;const take=(C,n)=>{const a=new C(buf,o,n);o+=a.byteLength;return a};
 const B=take(Float32Array,nb*4),pos=take(Float32Array,nv*3),nor=take(Int8Array,nv*4),si=take(Uint8Array,nv*4),sw=take(Uint8Array,nv*4),ex=take(Uint8Array,nv*4),ix=take(Uint32Array,ni);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,4,true));g.setAttribute('skinIndex',new T.BufferAttribute(si,4));g.setAttribute('skinWeight',new T.BufferAttribute(sw,4,true));g.setAttribute('ex',new T.BufferAttribute(ex,4,true));g.setIndex(new T.BufferAttribute(ix,1));
 const cat=new T.Group(),bone=[];for(let i=0;i<nb;i++){const b=new T.Bone(),p=B[i*4];b.position.set(B[i*4+1],B[i*4+2],B[i*4+3]);if(p>=0){b.position.sub(V(B[p*4+1],B[p*4+2],B[p*4+3]));bone[p].add(b)}bone.push(b)}
 bone[0].updateMatrixWorld(true);const sk=new T.Skeleton(bone);cat.add(bone[0]);const home=bone.map(b=>b.position.clone());
 const U={rim:{value:new T.Color('#000')},br:{value:0}};
 const mat=k=>{const m=new T.MeshStandardMaterial({color:'#fff',roughness:k?.62:.8,envMapIntensity:.5});m.onBeforeCompile=s=>{s.uniforms.uK={value:k};s.uniforms.uRim=U.rim;s.uniforms.uBr=U.br;
   s.vertexShader=s.vertexShader.replace('void main() {','attribute vec4 ex;uniform float uK,uBr;varying vec3 vB;varying vec2 vE;\nvoid main() {vB=position;vE=ex.xy;').replace('#include <begin_vertex>','vec3 transformed=position+normal*(uBr*ex.z+uK*uK*.0+uK*ex.x*.03);transformed.y-=uK*uK*ex.x*.011;transformed.z-=uK*ex.x*.006;');
   s.fragmentShader=s.fragmentShader.replace('void main() {',`varying vec3 vB;varying vec2 vE;uniform float uK;uniform vec3 uRim;
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
void main() {`).replace('#include <color_fragment>',`float cl0=h3(floor(vB*34.));
if(uK>0.){vec3 q=vB*235.,c=floor(q);float n=.42+.58*h3(c),d=length(fract(q)-.5);if(n<uK*.93||d>.95-uK*.55)discard;}
vec3 fur=mix(vec3(.0075,.007,.0072),vec3(.0098,.009,.0094),uK*uK);fur*=.85+.3*cl0*uK;
float ax=abs(vB.x),my=.742-.9*ax+14.*ax*ax,mo=(1.-smoothstep(.0016,.0042,abs(vB.y-my)))*(1.-smoothstep(.036,.046,ax));mo=max(mo,(1.-smoothstep(.0012,.003,ax))*step(.742,vB.y)*step(vB.y,.768))*step(.2,vB.z);if(mo>.5&&uK>.0)discard;fur=mix(fur,vec3(.11,.045,.04),mo);diffuseColor.rgb=mix(fur,vec3(.34,.13,.115),vE.y*(1.-uK*.5));`).replace('#include <opaque_fragment>',`float fr=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.6);outgoingLight-=.62*(reflectedLight.directSpecular+reflectedLight.indirectSpecular);outgoingLight+=uRim*fr*(.35+.9*uK)*(1.-vE.y);
#include <opaque_fragment>`)};m.customProgramCacheKey=()=>'kat'+(k>0);return m};
 for(let i=0;i<=shells;i++){const m=new T.SkinnedMesh(g,mat(i/shells));m.bind(sk,new T.Matrix4());m.frustumCulled=false;m.castShadow=i===0;m.receiveShadow=i===0||i===shells;cat.add(m)}
 const [root,spine,chest,neck,hd,eL,eR,uL,lL,pL,uR,lR,pR]=bone,tail=bone.slice(13);
 const add=(g,m,x,y,z,p,c=false)=>{const q=new T.Mesh(g,m);q.position.set(x,y,z);q.castShadow=c;p.add(q);return q},off=b=>{let v=V(0,0,0),q=b;while(q&&q!==cat){v.add(home[bone.indexOf(q)]);q=q.parent}return v},hO=off(hd);
 /* ogen: bol met iris en spleet, en echte oogleden */
 const eu={p:{value:.14},e:{value:.1}},eyeM=new T.MeshPhysicalMaterial({color:'#fff',roughness:.08,clearcoat:1,clearcoatRoughness:.02,envMapIntensity:1.1});eyeM.onBeforeCompile=s=>{s.uniforms.uP=eu.p;s.uniforms.uE=eu.e;s.vertexShader=s.vertexShader.replace('void main() {','varying vec3 vL;\nvoid main() {vL=position;');
  s.fragmentShader=s.fragmentShader.replace('void main() {','varying vec3 vL;uniform float uP,uE;\nvoid main() {').replace('#include <color_fragment>',`vec2 e=vL.xy/.043;float r=length(e),a=atan(e.y,e.x);vec3 ir=mix(vec3(.78,.62,.07),vec3(.3,.5,.06),smoothstep(.15,.8,r));ir*=.82+.18*sin(a*46.+sin(a*17.)*2.);ir*=1.-smoothstep(.72,.9,r)*.92;float pu=length(vec2(e.x/uP,e.y/.68));ir*=smoothstep(.86,1.06,pu);diffuseColor.rgb=ir;`).replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=ir*uE;')};
 const lidM=new T.MeshStandardMaterial({color:'#0b0908',roughness:.95,side:T.DoubleSide}),eyes=[-1,1].map(s=>{const h=new T.Group();h.position.set(s*.067,.803,.19).sub(hO);h.rotation.set(-.05,s*.3,s*.2);h.scale.setScalar(1.1);hd.add(h);const b=add(new T.SphereGeometry(.043,40,30),eyeM,0,0,0,h);const u=add(new T.SphereGeometry(.0452,32,16,0,6.2832,0,1.5708),lidM,0,0,0,h),l=add(new T.SphereGeometry(.0449,32,16,0,6.2832,1.5708,1.5708),lidM,0,0,0,h);return{b,u,l,s}});
 {const s=new T.Shape();s.moveTo(-.016,.007);s.quadraticCurveTo(0,.012,.016,.007);s.quadraticCurveTo(.014,-.004,0,-.011);s.quadraticCurveTo(-.014,-.004,-.016,.007);const n=add(new T.ExtrudeGeometry(s,{depth:.006,bevelSize:.003,bevelThickness:.004,bevelSegments:5,curveSegments:16}),new T.MeshStandardMaterial({color:'#4a2724',roughness:.35}),0,.771-hO.y,.25-hO.z,hd);n.rotation.x=-.25}
 const wm=new T.MeshStandardMaterial({color:'#e8e2d8',roughness:.5}),whisk=[];for(const s of[-1,1]){const p=new T.Group();p.position.set(s*.045,.748-hO.y,.24-hO.z);hd.add(p);whisk.push({p,s});for(let i=0;i<7;i++){const a=(i-3)*.17,L=.15+.03*Math.cos(i*1.7),q=new T.QuadraticBezierCurve3(V(0,(i%3-1)*.008,0),V(s*L*.55,a*L*.5+.015,.02),V(s*L,a*L-.025,-.03));add(new T.TubeGeometry(q,12,.0011,4),wm,0,0,0,p)}}
 const col=add(new T.TorusGeometry(.119,.0125,12,56),new T.MeshStandardMaterial({color:'#c8301f',roughness:.45}),0,.03,.015,neck,true);col.rotation.x=1.25;const bell=add(new T.SphereGeometry(.024,24,18),brass,0,.005,.135,neck,true);
 /* ---------- houding ---------- */
 const X=Object.fromEntries(Object.entries({hy:[1.7,.9],hp:[1.9,.9],ht:[1.4,.8],ey:[7,1],ep:[7,1],lean:[2.1,.82],rise:[2.3,.85],tw:[1.9,.9],sh:[2.2,.9],el:[5,.55],er:[5,.55],pu:[2.2,1],cl:[3.2,.9],fl:[3.5,1],blk:[1,1],tl:[.9,.8],fk:[1.3,.9],w:[1.8,1],po:[3,1]}).map(([k,a])=>[k,new Spring(...a)]));
 const P=[new Spring(5,.95,-.075),new Spring(5,.95,.05),new Spring(5,.95,.2)],Q=[new Spring(2.4,.95,.08),new Spring(2.4,.95,.05),new Spring(2.4,.95,.2)],RL=V(-.075,.05,.2),RR=V(.08,.05,.2);
 const st={t:0,job:0,jt:0,hook:false,bl:0,bt:2.2,bd:.16,ear:3,flick:0,ft:4,idle:6,mode:'',mt:0};
 const a=V(0,0,0),b=V(0,0,0),c=V(0,0,0),q0=new T.Quaternion(),q1=new T.Quaternion(),q2=new T.Quaternion(),e0=new T.Euler(0,0,0,'YXZ'),F=V(0,0,1),c2=V(0,0,0),OUTL=V(-.9,-.35,-.35),OUTR=V(.62,-.75,-.1),inv=new T.Matrix4(),tip=new T.Object3D();tip.position.set(0,-.035,.07);pL.add(tip);
 function limb(u,l,p,t,pole,flat,curl,steun){let A=.21,BB=.2;u.parent.updateWorldMatrix(true,false);inv.copy(u.parent.matrixWorld).invert();a.copy(t);cat.localToWorld(a).applyMatrix4(inv).sub(u.position);let D=Math.max(a.length(),.12);if(steun){ /* schouderblad schuift mee, zodat de poot op tafel blijft */
   const w=D/(A+BB-.006),s=Math.min(1.4,.5*(w+1+Math.sqrt((w-1)*(w-1)+.0018)));A*=s;BB*=s;l.position.copy(home[bone.indexOf(l)]).multiplyScalar(s);p.position.copy(home[bone.indexOf(p)]).multiplyScalar(s);st.rek=s}else{const m=A+BB-.0015,d=.045;if(D>m-d)D=m-d*Math.exp(-(D-m+d)/d)}const k=(A*A+D*D-BB*BB)/(2*A*D);a.normalize();b.copy(pole);b.addScaledVector(a,-b.dot(a)).normalize();c.copy(a).multiplyScalar(k).addScaledVector(b,Math.sqrt(Math.max(0,1-k*k)));
  u.quaternion.setFromUnitVectors(F,c);c.multiplyScalar(-A).addScaledVector(a,D).normalize();c.applyQuaternion(q0.copy(u.quaternion).invert());l.quaternion.setFromUnitVectors(F,c);l.updateWorldMatrix(true,false);
  /* poot plat op tafel, of losjes gekruld in de lucht */
  cat.getWorldQuaternion(q1);l.getWorldQuaternion(q2).invert();q2.multiply(q1);q1.setFromEuler(e0.set(curl,0,0));p.quaternion.copy(q1).slerp(q2,flat)}
 const api={cat,st,X,tip,eu,U,bone,
  pull(){if(st.job)return false;st.job=1;st.jt=0;st.mode='';st.from=P.map(s=>s.x);return true},
  /* look: punt in de wereld; bead: kraal in de wereld (rust); light: 0..1 */
  step(dt,{look,bead,light}){
   st.t+=dt;const t=st.t;cat.updateMatrixWorld(true);inv.copy(cat.matrixWorld).invert();const bd=bead.clone().applyMatrix4(inv),lk=look.clone().applyMatrix4(inv);
   let lean=0,rise=0,tw=0,sh=0,claw=0,flat=1,hp=null,ears=0,pw=null;st.hook=false;
   if(st.job){st.jt+=dt;if(st.jt<1.2||!st.bd0)st.bd0=bd.clone();else bd.copy(st.bd0);const j=st.jt,R=st.from,x=bd.x,y=bd.y,z=bd.z;
    /* wachten, gewicht verplaatsen, uithalen, haken, trekken, loslaten, neerzetten */
    pw=track([[0,...R],[.34,R[0],R[1],R[2]],[.6,R[0]-.06,.2,.33],[.86,x+.13,y-.2,z+.27],[1.08,x-.02,y+.125,z+.0],[1.2,x-.05,y+.11,z-.09],[1.46,x-.02,y-.09,z-.06],[1.58,x+.0,y-.13,z-.04],[1.86,x+.2,y-.46,z+.16],[2.14,RL.x-.05,.2,.31],[2.4,RL.x,RL.y+.02,RL.z+.01],[2.55,RL.x,RL.y,RL.z]],j);
    [lean,rise,tw,sh,claw,flat,ears]=track([[0,0,0,0,0,0,1,0],[.3,-.18,-.14,-.1,-.3,0,1,1],[.62,.25,.3,.2,.3,.1,.3,1],[1.05,1.15,1.1,.5,1,.9,0,1],[1.25,1.15,1.1,.5,1,1,0,1],[1.56,.86,.55,.35,.7,1,0,.3],[2.0,.25,.12,.05,.2,.2,.3,.2],[2.45,0,0,0,0,0,1,.2],[3,0,0,0,0,0,1,0]],j);
    st.hook=j>1.2&&j<1.6;if(j>3)st.job=0}
   else{ /* in rust: kijken, met een oor draaien, soms een poot wassen */
    st.idle-=dt;if(st.idle<0&&!st.mode){st.mode='was';st.mt=0}
    if(st.mode==='was'){st.mt+=dt;const m=st.mt,w=ss(.25,.9,m)*(1-ss(3.7,4.4,m)),s=Math.sin((m-.9)*7.2);Q[0].g=.08+(.03-.08)*w;Q[1].g=.05+w*(.52+.018*s);Q[2].g=.2+w*(.1+.012*s);sh=-.25*w;st.wt=w;st.lick=s;if(m>4.5){st.mode='';st.idle=9+Math.random()*8}}else st.wt=0}
   if(st.job)st.wt=0;st.w=cl(X.w.to(st.wt||0,dt));if(st.w<.002)st.w=0;
   if(pw)P.forEach((s,i)=>{const n=pw[i];s.v=(n-s.x)/Math.max(dt,1e-4);s.x=n});else P.forEach((s,i)=>s.to([RL.x,RL.y,RL.z][i],dt));
   const w=st.w;Q.forEach((s,i)=>s.to(st.mode?s.g:[RR.x,RR.y,RR.z][i],dt));
   X.lean.to(lean,dt);X.rise.to(rise,dt);X.tw.to(tw,dt);X.sh.to(sh,dt);X.cl.to(claw,dt);X.fl.to(flat,dt);
   const L=X.lean.x,R=X.rise.x,br=Math.sin(t*1.75);U.br.value=.0035*br;
   root.position.copy(home[0]);root.rotation.set(0,0,0);
   spine.rotation.set(-.12*R+.006*br,-.2*X.tw.x,.2*L);spine.position.copy(home[1]);spine.position.x-=.035*L;spine.position.y+=.03*R;chest.rotation.set(-.06*R-.008*br+.1*w,-.12*X.tw.x-.06*w,.17*L);chest.position.copy(home[2]);chest.position.y+=.04*R;
   /* kop: ogen eerst, dan de kop, en de nek deelt mee */
   const hx=-.24*L,hy=.8+.1*R,dx=lk.x-hx,dy=lk.y-hy,dz=lk.z-.1;let yw=cl(Math.atan2(dx,Math.max(.05,dz)),-1.25,1.25),pt=cl(-Math.atan2(dy,Math.hypot(dx,dz)),-.75,.5);if(st.w>0){yw=yw*(1-st.w)-.06*st.w;pt=pt*(1-st.w)+st.w*(.52+.07*st.lick)}
   X.ey.to(yw,dt);X.ep.to(pt,dt);X.hy.to(yw*.86,dt);X.hp.to(pt*.84,dt);X.ht.to(.1*Math.sin(t*.37)+yw*-.1+.12*L,dt);
   neck.rotation.set(X.hp.x*.35,X.hy.x*.4,-.12*L);neck.updateWorldMatrix(true,false);neck.getWorldQuaternion(q1).invert();cat.getWorldQuaternion(q2);q1.multiply(q2);q2.setFromEuler(e0.set(X.hp.x,X.hy.x,X.ht.x));hd.quaternion.copy(q1).multiply(q2);
   /* oren */
   st.ear-=dt;if(st.ear<0){st.ear=1.6+Math.random()*4;(Math.random()>.5?X.el:X.er).v+=(Math.random()>.3?9:-7)}
   X.el.to(ears*.14-st.w*.25,dt);X.er.to(ears*.14-st.w*.25,dt);eL.rotation.set(X.el.x*.6,-X.el.x*.9,X.el.x*.5);eR.rotation.set(X.er.x*.6,X.er.x*.9,-X.er.x*.5);
   /* knipperen: dicht gaat sneller dan open */
   st.bt-=dt;if(st.bt<0){st.bl=1e-4;st.bd=Math.random()<.25?.62:.2;st.bt=st.bd+1.8+Math.random()*4.5}if(st.bl>0){st.bl+=dt/st.bd;if(st.bl>1)st.bl=0}const u=st.bl,bk=u?u<.38?ss(0,.38,u):1-ss(.45,1,u):0;X.blk.x=Math.max(bk,st.w*.72,api.squint||0);const open=1-X.blk.x;
   eyes.forEach(({b,u,l,s})=>{u.rotation.x=.3-1.2*open;l.rotation.x=.3+.78*open;u.rotation.z=s*.06;b.rotation.set(cl((X.ep.x-X.hp.x)*.8,-.3,.3),cl((X.ey.x-X.hy.x)*.8,-.34,.34)-s*.2,0)});X.pu.to(st.job&&st.jt<1.2?.5:.62-.34*light,dt);eu.p.value=Math.max(.1,X.pu.x);eu.e.value=.5*(1-light)+.03;
   whisk.forEach(({p,s})=>{p.rotation.y=s*(-.18*X.cl.x+.03*Math.sin(t*2.3))});
   /* poten */
   b.set(0,0,0);a.set(P[0].x,P[1].x,P[2].x);X.po.to(1-cl(X.fl.x),dt);const t1=a.clone();limb(uL,lL,pL,t1,c2.set(-.35,-.3,-.9).lerp(OUTL,cl(X.po.x)),cl(X.fl.x),.3+.75*X.cl.x-.9*Math.sin(cl(X.cl.x)*3.14)*.35);a.set(Q[0].x,Q[1].x,Q[2].x);limb(uR,lR,pR,a.clone(),c2.set(.35,-.3,-.9).lerp(OUTR,ss(.02,.5,w)),1-ss(.05,.5,w),.2+.5*w,true);
   /* staart: een golf die naar de punt loopt */
   st.ft-=dt;if(st.ft<0){st.ft=2.5+Math.random()*5;st.flick=1}st.flick*=Math.exp(-dt*.9);X.fk.to(st.flick,dt);X.tl.to(st.job?1:0,dt);
   tail.forEach((b,i)=>{const k=i/11,am=(.02+.05*k)*(1+1.6*X.fk.x+.9*X.tl.x);b.rotation.set(i===0?0:.012+Math.max(0,k-.45)*(.14+.12*Math.sin(t*1.15-i*.35)+.16*X.tl.x),-(i<2?.16:.265)+Math.sin(t*(1.3)-i*.42)*am,0)});
   cat.updateMatrixWorld(true)}};
 for(let i=0;i<90;i++)api.step(1/60,{look:V(0,.8,3),bead:V(-.5,1,.2),light:0});return api}
