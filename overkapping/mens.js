// De mens: een doorlopend lijf met botten, kleding uit velden per punt, en beweging die door veren wordt gestuurd.
import * as T from './three.module.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, lerp = (a, b, t) => a + (b - a) * t;
/* veer: rekent in kleine stapjes, dus gelijk bij elke beeldsnelheid */
export class Spring { constructor(f, z = 1, x = 0) { this.f = f * 6.2832; this.z = z; this.x = x; this.v = 0; } to(t, dt) { const n = Math.max(1, Math.ceil(dt * 240)), h = dt / n; for (let i = 0; i < n; i++) { this.v += (this.f * this.f * (t - this.x) - 2 * this.z * this.f * this.v) * h; this.x += this.v * h; } return this.x; } set(x) { this.x = x; this.v = 0; } }
export class Spring3 { constructor(f, z = 1, p = V()) { this.s = [0, 1, 2].map(i => new Spring(f, z, p.getComponent(i))); this.p = p.clone(); } to(t, dt) { this.s.forEach((s, i) => this.p.setComponent(i, s.to(t.getComponent(i), dt))); return this.p; } set(p) { this.s.forEach((s, i) => s.set(p.getComponent(i))); this.p.copy(p); } }
/* vloeiend spoor door vaste punten, zonder stilstand bij elk punt */
export function track(K, t) { const n = K.length; if (t <= K[0][0]) return K[0].slice(1); if (t >= K[n - 1][0]) return K[n - 1].slice(1); let i = 0; while (K[i + 1][0] < t) i++; const a = K[i], b = K[i + 1], h = b[0] - a[0], u = (t - a[0]) / h, tan = (j, c) => j <= 0 || j >= n - 1 ? 0 : (K[j + 1][c] - K[j - 1][c]) / (K[j + 1][0] - K[j - 1][0]); const u2 = u * u, u3 = u2 * u, o = []; for (let c = 1; c < a.length; c++)o.push((2 * u3 - 3 * u2 + 1) * a[c] + (u3 - 2 * u2 + u) * h * tan(i, c) + (3 * u2 - 2 * u3) * b[c] + (u3 - u2) * h * tan(i + 1, c)); return o; }

/* ---------- laden ---------- */
export async function loadMens(url = 'mens.bin?v=2') {
  const buf = await (await fetch(url)).arrayBuffer(), [, jl] = new Uint32Array(buf, 0, 2), meta = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, jl))); let o = 8 + jl; const take = (C, n) => { const a = new C(buf, o, n); o += a.byteLength; return a; };
  const nv = meta.nv, D = { pos: take(Float32Array, nv * 3), nor: take(Int8Array, nv * 4), si: take(Uint8Array, nv * 4), sw: take(Uint8Array, nv * 4), A: take(Uint8Array, nv * 4), B: take(Uint8Array, nv * 4), ix: take(Uint16Array, meta.ni) }, cache = {};
  /* een lijf (gespiegeld opgeslagen) en losse delen tot een net smeden */
  function geometry(body, parts = []) { const key = body + '|' + parts.join(); if (cache[key]) return cache[key];
    const b = meta.bodies[body], ps = parts.map(p => meta.parts[p]), n = b.nv * 2 + ps.reduce((a, p) => a + p.nv, 0), pos = new Float32Array(n * 3), nor = new Int8Array(n * 4), si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4), A = new Uint8Array(n * 4), B = new Uint8Array(n * 4), ix = [];
    const put = (src, dst, cnt, flip) => { pos.set(D.pos.subarray(src * 3, (src + cnt) * 3), dst * 3); for (const [a, d] of [[D.nor, nor], [D.si, si], [D.sw, sw], [D.A, A], [D.B, B]]) d.set(a.subarray(src * 4, (src + cnt) * 4), dst * 4);
      if (flip) for (let v = dst; v < dst + cnt; v++) { pos[v * 3] *= -1; nor[v * 4] *= -1; for (let i = 0; i < 4; i++)si[v * 4 + i] = meta.mirror[si[v * 4 + i]]; } };
    put(b.v0, 0, b.nv, false); put(b.v0, b.nv, b.nv, true); const m = q => q < b.nv ? q + b.nv : q - b.nv;
    for (let i = 0; i < b.ni; i += 3) { const a = D.ix[b.i0 + i], c = D.ix[b.i0 + i + 1], d = D.ix[b.i0 + i + 2]; ix.push(a, c, d, m(a), m(d), m(c)); } for (let i = 0; i < b.ns; i++)ix.push(D.ix[b.i0 + b.ni + i]);
    let at = b.nv * 2; for (const p of ps) { put(p.v0, at, p.nv, false); for (let i = 0; i < p.ni; i++)ix.push(D.ix[p.i0 + i] + at); at += p.nv; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 4, true)); g.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(sw, 4, true)); g.setAttribute('aA', new T.BufferAttribute(A, 4, true)); g.setAttribute('aB', new T.BufferAttribute(B, 4, true));
    g.setIndex(new T.BufferAttribute(n > 65535 ? new Uint32Array(ix) : new Uint16Array(ix), 1)); g.boundingSphere = new T.Sphere(V(0, .9, 0), 1.3); return cache[key] = g; }
  const eyeG = (() => { const a = new T.SphereGeometry(meta.er, 28, 20), b = a.clone(), h = meta.bones[4]; a.translate(meta.eye[0] - h[2], meta.eye[1] - h[3], meta.eye[2] - h[4]); b.translate(-meta.eye[0] - h[2], meta.eye[1] - h[3], meta.eye[2] - h[4]);
    const g = new T.BufferGeometry(), cat = k => new T.BufferAttribute(new Float32Array([...a.attributes[k].array, ...b.attributes[k].array]), 3); g.setAttribute('position', cat('position')); g.setAttribute('normal', cat('normal')); const n = a.attributes.position.count; g.setIndex([...a.index.array, ...[...b.index.array].map(i => i + n)]); return g; })();
  return { meta, geometry, eyeG, make: o => new Mens({ meta, geometry, eyeG }, o) };
}

/* ---------- stof en huid ---------- */
const C3 = c => new T.Color(c);
function bodyMat(U) {
  const m = new T.MeshStandardMaterial({ color: '#fff', roughness: .7, envMapIntensity: .6 });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('void main() {', 'attribute vec4 aA,aB;uniform vec4 uFit,uFace;varying vec4 vA,vB;varying vec3 vP;\nvoid main() {vA=aA;vB=aB;vP=position;')
      .replace('#include <begin_vertex>', `float sl=aA.x*1.25,cf=1.-smoothstep(uFit.x-.03,uFit.x+.015,sl);
vec3 transformed=position+normal*(step(.002,sl)*(smoothstep(.36,.5,sl)*cf*uFit.y+cf*smoothstep(uFit.x-.1,uFit.x-.03,sl)*uFit.z));
if(aB.w>.7&&aB.w<.8){transformed.y+=uFace.x*.013-uFace.w*.006*(1.-smoothstep(.02,.07,abs(position.x)));transformed+=normal*(uFace.z-1.)*.0022;}`);
    s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec4 vA,vB;varying vec3 vP;uniform vec3 cSkin,cTop,cBot,cBib,cShoe,cSole,cHair,cCap,cLine,cLip,cCuff;uniform vec4 uFit,uFace;uniform vec3 uHead,uMond;uniform float uOud,uBrauw;
float edge(float f){float w=fwidth(f)*.75+1e-4;return smoothstep(.5-w,.5+w,f);}
void main() {`).replace('#include <color_fragment>', `float sl=vA.x*1.25,ws=fwidth(sl)*.75+1e-4,bare=max(smoothstep(uFit.x-ws,uFit.x+ws,sl),edge(vA.y)),cuff=smoothstep(uFit.x-.055-ws,uFit.x-.055+ws,sl)*(1.-bare)*uFit.w;
vec3 c=mix(cTop,cCuff,cuff);float rg=.82,ax=abs(vP.x);
c=mix(c,cBot,edge(vA.z));c=mix(c,cBib,edge(vB.x));c=mix(c,c*cLine,edge(vB.y)*(1.-bare));
c=mix(c,cSkin,bare);rg=mix(rg,.5,bare);
float sh=edge(vA.w);c=mix(c,vP.y<.0235?cSole:cShoe,sh);rg=mix(rg,.42,sh);
vec3 hp=vec3(vP.x/uHead.y,(vP.y-uHead.x)/uHead.y+uHead.z,vP.z/uHead.y);
if(hp.y>1.5&&bare>.5&&vB.w<.1){ /* gezicht: lippen, mond, blos en lijnen, getekend op de huid */
 float hx=abs(hp.x),fz=smoothstep(.05,.08,hp.z),fb=fwidth(hp.y)*.8+1e-5;
 vec3 rood=cSkin*vec3(1.,.70,.64);
 c=mix(c,rood,.5*exp(-dot(vec2(hx-.056,hp.y-1.603),vec2(hx-.056,hp.y-1.603))/.00042)*fz);
 c=mix(c,rood,.42*exp(-dot(vec2(hx,(hp.y-1.607)),vec2(hx,(hp.y-1.607)))/.00022)*smoothstep(.115,.135,hp.z));
 c=mix(c,rood,.45*smoothstep(.1,.116,hx)*smoothstep(.045,.02,abs(hp.y-1.636)));
 c*=1.-.16*exp(-pow((hp.y-1.6475)/.021,2.)-pow((hx-.0445)/.034,2.))*fz; /* schaduw om het oog */
 float sm_=uFace.y,op=uMond.x,w=(.0285+.0045*sm_)*uMond.y,t=hx/w,k=sqrt(max(1.-t*t,0.));
 float yc=1.5642+sm_*.0105*(t*t-.38),cup=1.-.3*exp(-hx*hx/.00002);
 float top=yc+(.0078*cup+.002*op)*pow(k,.8)*uMond.z,bot=yc-(.0092*uMond.z+.019*op)*k,iu=yc+.0015*op*k+.0002,il=yc-.0165*op*k-.0002;
 float lip=smoothstep(-fb,fb,top-hp.y)*smoothstep(-fb,fb,hp.y-bot)*step(t,1.)*fz;
 float sh_=hp.y>yc?.80:mix(.94,1.12,smoothstep(0.,.5,(yc-hp.y)/.009)*smoothstep(1.1,.5,(il-hp.y)/.009+.2));
 c=mix(c,cLip*sh_,lip*(uMond.z<.9?.58:.92));rg=mix(rg,.33,lip);
 float mid=smoothstep(.0013+fb,.0005,abs(hp.y-yc))*step(t,1.06)*(1.-smoothstep(.04,.1,op));c=mix(c,cLip*.38,mid*fz*.9);
 float gat=smoothstep(-fb,fb,iu-hp.y)*smoothstep(-fb,fb,hp.y-il)*step(t,1.)*fz*smoothstep(.03,.12,op);
 vec3 bin=mix(vec3(.16,.03,.035),vec3(.62,.2,.2),smoothstep(il+.007*op,il+.002,hp.y)*.8);
 bin=mix(bin,vec3(.93,.9,.84)*(1.-.35*t*t),smoothstep(-fb,fb,hp.y-(iu-.0068*k))*smoothstep(1.,.86,t));
 c=mix(c,bin,gat);rg=mix(rg,.3,gat);
 c*=1.-.22*exp(-pow((hx-w*1.04)/.0035,2.)-pow((hp.y-yc)/.004,2.))*fz; /* mondhoek */
 float nl=hx-(.0235+(1.603-hp.y)*.42+sm_*.003);c*=1.-(.05+.13*uOud+.06*sm_)*exp(-nl*nl/.000007)*smoothstep(1.57,1.58,hp.y)*smoothstep(1.606,1.598,hp.y)*fz; /* lachplooi */
 if(uOud>0.){float fl=0.;for(int i=0;i<3;i++){float y0=1.722+float(i)*.013+.004*cos(hx*42.);fl+=exp(-pow((hp.y-y0)/.0011,2.));}
  c*=1.-.2*uOud*fl*smoothstep(.062,.03,hx);vec2 kp=vec2(hx-.079,hp.y-1.645);float ka=atan(kp.y,kp.x);c*=1.-.2*uOud*smoothstep(.75,1.,cos(ka*9.))*smoothstep(.004,.01,length(kp))*smoothstep(.024,.014,length(kp))*step(0.,kp.x);}
}
if(vB.w>.1){bool pt=vB.w<.375,br=vB.w>.7;c=pt?cCap:cHair*(br?uBrauw:1.);rg=pt?.78:.74;
 if(!pt){float an=atan(hp.x,hp.z+.02)*26.+hp.y*40.;float st=sin(an*2.+sin(hp.y*95.)*1.2)*.5+sin(an*5.3+hp.y*60.)*.3+sin(hp.x*310.+hp.z*190.)*.2;c*=1.+.13*st*(br?.5:1.);}}
float ao=vB.z;c*=mix(vec3(.38,.3,.34),vec3(1.),ao);
diffuseColor.rgb=c;`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=rg;').replace('#include <opaque_fragment>', `float fr=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);outgoingLight+=diffuseColor.rgb*fr*.22;
#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'mens'; return m;
}
function eyeMat(U) {
  const m = new T.MeshPhysicalMaterial({ color: '#fff', roughness: .12, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: .9 });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vL;\nvoid main() {vL=position;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec3 vL;uniform vec3 uEye,cIris,cSkin,cHair;uniform vec4 uLook;uniform vec2 uLid;float rgE;
void main() {`).replace('#include <color_fragment>', `float sx=sign(vL.x);vec3 n=normalize(vL-vec3(sx*uEye.x,uEye.y,uEye.z));n.x*=sx;
vec3 g=normalize(vec3(uLook.x*sx+.05,uLook.y,1.));float a=acos(clamp(dot(n,g),-1.,1.)),w=fwidth(a)+1e-4;
vec3 c=mix(vec3(.9,.885,.86),vec3(.72,.68,.68),smoothstep(.45,.95,a));
vec3 ir=cIris*(.55+.6*smoothstep(.12,.53,a));ir*=1.-.7*smoothstep(.44,.53,a);c=mix(c,ir,1.-smoothstep(.52-w,.52+w,a));c=mix(c,vec3(.02),1.-smoothstep(.25-w,.25+w,a));
vec3 hl=normalize(g+vec3(-.3*sx,.34,0.));float ha=acos(clamp(dot(n,hl),-1.,1.));float em=1.-smoothstep(.085-w,.085+w,ha);c=mix(c,vec3(1.),em);
float u=(n.x-.01)/.77,kk=max(1.-u*u,0.),cl_=uLid.x;
float up=mix(.60,-.40,cl_)*pow(kk,.55)+.07*n.x+uLook.y*.25*kk-.06*(1.-kk),lo=-mix(.47,.26,max(cl_*.5,uLid.y))*pow(kk,.7)+.07*n.x+uLook.y*.15*kk-.06*(1.-kk);
float wl=fwidth(n.y)+1e-4,lidU=max(smoothstep(up-wl,up+wl,n.y),smoothstep(.985,1.,abs(u))),lidL=1.-smoothstep(lo-wl,lo+wl,n.y);
c*=1.-.5*smoothstep(up-.34,up,n.y);float ld=.045+.05*uLook.w*(.5+.5*smoothstep(-.4,.7,n.x));
c=mix(c,vec3(.93,.72,.68)*cSkin*1.1,smoothstep(.1,.0,n.y-lo)*.55);
float lid=max(lidU,lidL);float plooi=exp(-pow((n.y-up-.17)/.035,2.))*(1.-.7*cl_)*smoothstep(.0,.5,kk);c=mix(c,cSkin*(1.-.1*lidU-.24*plooi)*mix(1.,.93,lidL)*vec3(.9,.84,.83),lid);float wim=smoothstep(ld+wl,ld-wl,abs(n.y-up-ld*.35))*smoothstep(1.02,.97,abs(u-.03*uLook.w));c=mix(c,cHair*.18,wim*min(1.,.55+.45*uLook.w));rgE=mix(.1,.55,lid);em*=1.-lid;
diffuseColor.rgb=c;`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=rgE;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vec3(em)*.9;').replace('#include <clearcoat_normal_fragment_begin>', '#include <clearcoat_normal_fragment_begin>\n').replace('material.clearcoat = clearcoat;', 'material.clearcoat = clearcoat*(1.-lid);'); };
  m.customProgramCacheKey = () => 'mensoog'; return m;
}

/* een bril die op de neus rust, met pootjes tot achter het oor */
export function maakBril(h, mat) { const m = h.meta, hb = m.bones[4], ex = m.eye[0] + .0012, ey = m.eye[1] - hb[3] - .002, ez = m.eye[2] - hb[4] + m.er + .0075, g = new T.Group(), r = .0405, ring = new T.TorusGeometry(r, .0026, 8, 36), bar = new T.CylinderGeometry(.0024, .0024, 1, 8);
  const staaf = (a, b) => { const s = new T.Mesh(bar, mat); s.position.copy(a).add(b).multiplyScalar(.5); s.scale.y = a.distanceTo(b); s.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); g.add(s); };
  for (const s of [-1, 1]) { const o = new T.Mesh(ring, mat); o.position.set(s * ex, ey, ez); o.scale.y = .9; o.rotation.y = s * .1; g.add(o); staaf(V(s * (ex + r), ey + .008, ez - .004), V(s * .137, ey + .006, -.006)); }
  const q = new T.QuadraticBezierCurve3(V(-ex + r, ey + .008, ez + .002), V(0, ey + .02, ez + .007), V(ex - r, ey + .008, ez + .002)); g.add(new T.Mesh(new T.TubeGeometry(q, 10, .0026, 6), mat)); h.B.hoofd.add(g); return g; }

/* ---------- de mens ---------- */
const _a = V(), _b = V(), _c = V(), _d = V(), _e3 = V(), _q0 = new T.Quaternion(), _q1 = new T.Quaternion(), _q2 = new T.Quaternion(), _q3 = new T.Quaternion(), _m = new T.Matrix4(), _m2 = new T.Matrix4(), _e = new T.Euler(0, 0, 0, 'YXZ'), ID = new T.Quaternion(), UP = V(0, 1, 0);
const mirQ = q => { q.y = -q.y; q.z = -q.z; return q; }, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), sm = u => u * u * u * (u * (u * 6 - 15) + 10);
/* twee botten naar een doel: geeft de draaiing van boven- en onderbot, in de ruimte van de ouder */
function ik2(A, Tg, pole, Qpar, r1, r2, l1, l2, qU, qL, Qout) {
  _a.copy(Tg).sub(A); const len = _a.length() || 1e-6, D = cl(len, Math.abs(l1 - l2) + .02, l1 + l2 - .0012), k = cl((l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), -1, 1); _a.multiplyScalar(1 / len);
  _b.copy(pole).addScaledVector(_a, -pole.dot(_a)); if (_b.lengthSq() < 1e-8) _b.set(0, 0, 1).addScaledVector(_a, -_a.z); _b.normalize();
  _c.copy(_a).multiplyScalar(k).addScaledVector(_b, Math.sqrt(1 - k * k)); _d.copy(_a).multiplyScalar(D).addScaledVector(_c, -l1).normalize();
  _q0.copy(Qpar).invert(); _c.applyQuaternion(_q0); qU.setFromUnitVectors(r1, _c); Qout.copy(Qpar).multiply(qU); _q0.copy(Qout).invert(); _d.applyQuaternion(_q0); qL.setFromUnitVectors(r2, _d); Qout.multiply(qL); return D < len - 1e-4;
}
export class Mens {
  constructor(lib, o = {}) { const meta = lib.meta; this.meta = meta; this.g = new T.Group(); const bone = this.bone = [], B = this.B = {};
    for (const [n, p, x, y, z] of meta.bones) { const b = new T.Bone(); b.name = n; b.position.set(x, y, z); if (p >= 0) { const q = meta.bones[p]; b.position.set(x - q[2], y - q[3], z - q[4]); bone[p].add(b); } bone.push(b); B[n] = b; }
    this.home = bone.map(b => b.position.clone()); this.rest = meta.bones.map(b => V(b[2], b[3], b[4])); this.g.add(bone[0]); bone[0].updateMatrixWorld(true); this.sk = new T.Skeleton(bone);
    const col = { skin: '#e9b08c', top: '#f4f0e6', bot: '#22427f', bib: '#22427f', shoe: '#3a2416', sole: '#d8cdb8', hair: '#4a2a18', cap: '#d4222a', line: '#9aa0b4', lip: '#8a3b32', cuff: '#f4f0e6', iris: '#5a3a22', ...o.col };
    const U = this.U = { cSkin: { value: C3(col.skin) }, cTop: { value: C3(col.top) }, cBot: { value: C3(col.bot) }, cBib: { value: C3(col.bib) }, cShoe: { value: C3(col.shoe) }, cSole: { value: C3(col.sole) }, cHair: { value: C3(col.hair) }, cCap: { value: C3(col.cap) }, cLine: { value: C3(col.line) }, cLip: { value: C3(col.lip) }, cCuff: { value: C3(col.cuff) },
      uFit: { value: new T.Vector4(o.sleeve ?? .5, .005, .005, o.cuff ?? 0) }, uFace: { value: new T.Vector4(0, .5, o.brow ?? 1, 0) }, uMond: { value: V(0, o.mouth ?? 1, o.lips ?? (/vrouw|jurk|serveer/.test(o.body || '') ? 1 : .8)) }, uOud: { value: o.oud ?? 0 }, uBrauw: { value: o.browDark ?? .8 }, uHead: { value: V(...meta.head) }, uEye: { value: V(meta.eye[0] - meta.bones[4][2], meta.eye[1] - meta.bones[4][3], meta.eye[2] - meta.bones[4][4]) }, cIris: { value: C3(col.iris) }, uLook: { value: new T.Vector4(0, 0, 0, o.lash ?? .6) }, uLid: { value: new T.Vector2(0, 0) } };
    const mesh = this.mesh = new T.SkinnedMesh(lib.geometry(o.body || 'monteur', [...(o.parts || []), ...(meta.parts.brauwV || meta.parts.brauwM ? [/vrouw|jurk|serveer/.test(o.body || '') ? 'brauwV' : 'brauwM'] : [])]), bodyMat(U)); mesh.bind(this.sk, new T.Matrix4()); mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; this.g.add(mesh);
    const eyes = this.eyes = new T.Mesh(lib.eyeG, eyeMat(U)); eyes.receiveShadow = true; B.hoofd.add(eyes);
    /* vaste maten, alles in "linker" ruimte; rechts wordt gespiegeld */
    const R = this.rest, a0 = meta.arm0, l0 = meta.leg0, h = meta.hand, hu = V(...h.u), hv = V(...h.v), hn = V(...h.n);
    this.iA = [a0, a0 + 8]; this.iL = [l0, l0 + 6];
    this.k = { rU: V(...meta.dU), rF: V(...meta.dF), lU: R[a0 + 1].distanceTo(R[a0 + 3]), lF: R[a0 + 3].distanceTo(R[a0 + 4]), rT: R[l0 + 3].clone().sub(R[l0 + 1]).normalize(), rS: R[l0 + 4].clone().sub(R[l0 + 3]).normalize(), lT: R[l0 + 1].distanceTo(R[l0 + 3]), lS: R[l0 + 3].distanceTo(R[l0 + 4]),
      hu, hv, hn, M0t: new T.Matrix4().makeBasis(hu, hv, hn).transpose(), grip: V(...h.grip), tip: V(...h.tip), ball: R[l0 + 5].clone().sub(R[l0 + 4]), ankle: R[l0 + 4].clone(), hipY: R[l0 + 1].y, stance: R[l0 + 1].x, curlAx: hv.clone().negate(), sh: R[a0 + 1].clone() };
    this.k.heel = V(0, -this.k.ankle.y, -.07); { const HA = this.k.grip.length() / .0858; this.k.palmc = hu.clone().multiplyScalar(.052 * HA).addScaledVector(hn, .0145 * HA); } this.k.legMax = (this.k.lT + this.k.lS) * .996;
    this.pel = { p: V(), r: new T.Euler(0, 0, 0, 'YXZ') }; this.sp = V(); this.hd = { yaw: 0, pitch: 0, tilt: 0 };
    this.arm = [1, -1].map(s => ({ s, T: V(s * .3, 1, .1), pole: V(s * .4, -.2, -1), hq: new T.Quaternion(), has: 0, free: new T.Quaternion(), curl: .3, thumb: .25, Q: new T.Quaternion(), wrist: V(), was: false, rate: 1 }));
    this.leg = [1, -1].map(s => ({ s, T: V(s * this.k.stance, this.k.ankle.y, this.k.ankle.z), pole: V(s * .12, 0, 1), yaw: 0, pitch: 0, reach: 0 }));
    this.Qp = new T.Quaternion(); this.Qc = new T.Quaternion(); this.pC = V(); this.Qh = new T.Quaternion();
    this.w = null; this.t = Math.random() * 9; this.blink = { t: 1 + Math.random() * 3, u: 0, d: .16 }; this.lid = 0; this.squint = 0; this.open = 0;
    this.X = { ey: new Spring(7, 1), ep: new Spring(7, 1), hy: new Spring(1.7, .9), hp: new Spring(1.9, .9), py: new Spring(4.2, .85), px: new Spring(2.4, .9), pyaw: new Spring(3, .9), tw: new Spring(3, .9), aL: new Spring(3.2, .7), aR: new Spring(3.2, .7), lean: new Spring(2.2, .9) };
    this.look = null; this.lookW = 1; this.events = []; this.breath = 1;
  }
  /* hand vastleggen. grip: punt in de vuist, v = richting van het gereedschap (duimkant), n = waar de handpalm heen wijst. Alles in de ruimte van de figuur. */
  grip(i, P, v, n, w = 1) { this._hand(i, P, v, n, w, this.k.grip, true); }
  /* platte hand: P = midden van de handpalm, u = richting van de vingers, n = waar de handpalm heen wijst */
  palm(i, P, u, n, w = 1) { this._hand(i, P, u, n, w, this.k.palmc, false); }
  _hand(i, P, d1, n, w, off, isV) { const a = this.arm[i], s = a.s, k = this.k; _a.copy(d1).normalize(); _b.copy(n).addScaledVector(_a, -n.dot(_a)).normalize(); if (s < 0) { _a.x *= -1; _b.x *= -1; }
    if (isV) _c.crossVectors(_a, _b); else { _c.copy(_a); _a.crossVectors(_b, _c); } // nu: _c = u, _a = v, _b = n (links)
    _m.makeBasis(_c, _a, _b).multiply(k.M0t); _q0.setFromRotationMatrix(_m); if (s < 0) mirQ(_q0);
    a.of = a.of || off.clone(); if (a.was && a.rate < 1) { a.hq.slerp(_q0, a.rate); a.of.lerp(off, a.rate); } else { a.hq.copy(_q0); a.of.copy(off); } _d.copy(a.of); if (s < 0) _d.x *= -1; _d.applyQuaternion(a.hq).multiplyScalar(-1).add(P); a.T.lerp(_d, w); a.has = Math.max(a.has, w); }
  /* waar de greep van een hand nu is (na solve), in de ruimte van de figuur */
  gripPos(i, out = V()) { const a = this.arm[i]; out.copy(this.k.grip); if (a.s < 0) out.x *= -1; return out.applyQuaternion(a.Q).add(a.wrist); }
  solve() {
    const B = this.bone, h = this.home, k = this.k, sp = this.sp, Qp = this.Qp, Qc = this.Qc, pC = this.pC;
    B[0].position.copy(h[0]).add(this.pel.p); B[0].quaternion.setFromEuler(this.pel.r); Qp.copy(B[0].quaternion);
    B[1].quaternion.setFromEuler(_e.set(sp.x * .4, sp.y * .4, sp.z * .4)); B[2].quaternion.setFromEuler(_e.set(sp.x * .6, sp.y * .6, sp.z * .6));
    _q1.copy(Qp).multiply(B[1].quaternion); Qc.copy(_q1).multiply(B[2].quaternion); pC.copy(h[1]).applyQuaternion(Qp).add(B[0].position); _a.copy(h[2]).applyQuaternion(_q1); pC.add(_a);
    /* hoofd: blijft staan waar het kijkt, ook als het lijf leunt */
    this.Qh.setFromEuler(_e.set(this.hd.pitch, this.hd.yaw, this.hd.tilt)); _q1.copy(Qc).invert().multiply(this.Qh); B[3].quaternion.copy(ID).slerp(_q1, .42); B[4].quaternion.copy(B[3].quaternion).invert().multiply(_q1);
    for (let i = 0; i < 2; i++) { /* armen */
      const a = this.arm[i], s = a.s, b = this.iA[i], A = _e3.copy(h[b + 1]).applyQuaternion(Qc).add(pC), Tg = this._T || (this._T = V()), pole = this._P || (this._P = V()), Qpar = _q3.copy(Qc), qU = B[b + 1].quaternion, qL = B[b + 3].quaternion, qH = B[b + 4].quaternion;
      Tg.copy(a.T); pole.copy(a.pole); if (s < 0) { A.x *= -1; Tg.x *= -1; pole.x *= -1; mirQ(Qpar); }
      ik2(A, Tg, pole, Qpar, k.rU, k.rF, k.lU, k.lF, qU, qL, _q2); // _q2 = onderarm in de ruimte van de figuur
      if (a.has > 0) { _q1.copy(a.hq); if (s < 0) mirQ(_q1); qH.copy(_q2).invert().multiply(_q1);
        /* een deel van de polsdraai gaat naar de onderarm, zodat de pols niet dichtknijpt */
        const d = qH.x * k.rF.x + qH.y * k.rF.y + qH.z * k.rF.z; _q0.set(k.rF.x * d, k.rF.y * d, k.rF.z * d, qH.w); if (_q0.lengthSq() > 1e-8) { _q0.normalize(); if (_q0.w < 0) { _q0.x *= -1; _q0.y *= -1; _q0.z *= -1; _q0.w *= -1; } _q1.copy(ID).slerp(_q0, .62); qL.multiply(_q1); _q1.invert(); qH.premultiply(_q1); }
        if (a.has < 1) qH.slerp(a.free, 1 - a.has); } else qH.copy(a.free);
      /* greep terugrekenen voor wie wil weten waar de hand is */
      _q2.copy(Qpar).multiply(qU).multiply(qL); a.wrist.copy(k.rF).multiplyScalar(k.lF).applyQuaternion(_q2); _a.copy(k.rU).multiplyScalar(k.lU).applyQuaternion(_q1.copy(Qpar).multiply(qU)); a.wrist.add(_a).add(A); a.Q.copy(_q2).multiply(qH);
      const c = a.curl; B[b + 5].quaternion.setFromAxisAngle(k.curlAx, c * 1.25); B[b + 6].quaternion.setFromAxisAngle(k.curlAx, c * 1.45); B[b + 7].quaternion.setFromAxisAngle(k.hu, a.thumb * .9); _q0.setFromAxisAngle(k.hn, -a.thumb * .5); B[b + 7].quaternion.multiply(_q0);
      B[b].quaternion.copy(ID).slerp(qU, .5); B[b + 2].quaternion.copy(ID).slerp(qL, .5);
      if (s < 0) { a.wrist.x *= -1; mirQ(a.Q); for (const j of [0, 1, 2, 3, 4, 5, 6, 7]) mirQ(B[b + j].quaternion); }
      a.was = a.has > 0; a.has = 0; }
    for (let i = 0; i < 2; i++) { /* benen */
      const L = this.leg[i], s = L.s, b = this.iL[i], A = _e3.copy(h[b + 1]).applyQuaternion(Qp).add(B[0].position), Tg = this._T, pole = this._P, Qpar = _q3.copy(Qp), qU = B[b + 1].quaternion, qL = B[b + 3].quaternion;
      const Qf = this._Qf || (this._Qf = new T.Quaternion()); Qf.setFromEuler(_e.set(L.pitch, L.yaw, 0)); _a.copy(L.pitch > 0 ? k.ball : k.heel); _b.copy(_a).applyQuaternion(Qf); _q0.setFromAxisAngle(UP, L.yaw); _a.applyQuaternion(_q0).sub(_b);
      Tg.copy(L.T).add(_a); pole.copy(L.pole); if (s < 0) { A.x *= -1; Tg.x *= -1; pole.x *= -1; mirQ(Qpar); mirQ(Qf); }
      L.reach = ik2(A, Tg, pole, Qpar, k.rT, k.rS, k.lT, k.lS, qU, qL, _q2) ? 1 : 0;
      B[b + 4].quaternion.copy(_q2).invert().multiply(Qf); B[b + 5].quaternion.setFromAxisAngle(_a.set(1, 0, 0), -Math.max(0, L.pitch) * .95);
      B[b].quaternion.copy(ID).slerp(qU, .5); B[b + 2].quaternion.copy(ID).slerp(qL, .5);
      if (s < 0) for (const j of [0, 1, 2, 3, 4, 5]) mirQ(B[b + j].quaternion); }
  }
  /* ---------- lopen met voeten die blijven staan ---------- */
  /* Roep dit elke beeld aan nadat g verplaatst is. Voeten staan vast in de ruimte van de ouder van g. */
  walk(dt, o = {}) {
    const g = this.g, k = this.k, sc = g.scale.x, yaw = g.rotation.y, P = g.position, X = this.X, wide = o.wide ?? 0, toe = o.toe ?? .12;
    const homeOf = (i, out) => out.set((i ? -1 : 1) * (k.stance + wide), 0, 0).applyAxisAngle(UP, yaw).multiplyScalar(sc).add(P);
    if (!this.w) { this.w = { prev: P.clone(), v: V(), ph: 0, on: false, go: 0, f: [0, 1].map(i => ({ p: homeOf(i, V()), from: V(), yaw: yaw, fy: 0, sw: false, u: 0, h: 0, win: -9, settle: false, pitch: 0 })) }; }
    const W = this.w; _a.copy(P).sub(W.prev).multiplyScalar(1 / sc); W.prev.copy(P); const dist = _a.length(); _a.multiplyScalar(1 / Math.max(dt, 1e-5)); W.v.lerp(_a, 1 - Math.exp(-dt * 14));
    const spd = W.v.length(), walking = spd > .2, sw = .42, stride = cl(spd * .8, .34, 1.02), a = (1 - sw) * stride / 2, dphi = walking ? dist / stride : 0, dir = _d.copy(W.v).normalize();
    W.go += (ss(.15, .5, spd) - W.go) * (1 - Math.exp(-dt * 10));
    if (walking && !W.on) { /* eerste stap: de voet die het verst achter staat */ const d0 = _b.copy(W.f[0].p).sub(P).dot(dir), d1 = _b.copy(W.f[1].p).sub(P).dot(dir), air = W.f[0].sw ? 0 : W.f[1].sw ? 1 : -1, lead = air >= 0 ? air : o.lead ?? (d1 < d0 ? 1 : 0); W.ph = Math.ceil(W.ph) + (lead ? .5 : 0) + sw * (air >= 0 ? Math.max(.5, W.f[air].u) : .5); W.f.forEach(f => f.win = -9); if (air >= 0) { const f = W.f[air]; f.settle = false; f.win = Math.floor(W.ph + air * .5); f.u0 = Math.min(f.u0, f.u); } } W.on = walking; W.ph += dphi;
    for (let i = 0; i < 2; i++) { const f = W.f[i], ot = W.f[1 - i], fr = W.ph + i * .5, frac = fr - Math.floor(fr), win = Math.floor(fr), home = homeOf(i, _b), ty = yaw + (i ? -1 : 1) * toe;
      if (!f.sw) { if (walking) { if (frac < sw && f.win !== win) { if (ot.sw) ot.u = Math.max(ot.u, .9); f.sw = true; f.u = f.u0 = frac / sw > .2 ? frac / sw : 0; f.from.copy(f.p); f.fy = f.yaw; f.win = win; f.settle = false; } }
        else if (!ot.sw) { const e = _c.copy(f.p).sub(home).length() / sc + Math.abs(wrap(f.yaw - ty)) * .2, e2 = homeOf(1 - i, _c).sub(ot.p).length() / sc + Math.abs(wrap(ot.yaw - (yaw - (i ? -1 : 1) * toe))) * .2; if (e > (o.tol ?? .075) && e >= e2) { f.sw = true; f.u = f.u0 = 0; f.from.copy(f.p); f.fy = f.yaw; f.settle = true; homeOf(i, _b); } } }
      if (f.sw) { const move = walking && !f.settle; f.u = Math.min(1, f.u + (move ? dphi / sw + dt * 2.6 * (1 - W.go) : dt / .3));
        const ahead = move ? ((1 - f.u) * sw * stride + a) * W.go * sc : 0; _c.copy(home).addScaledVector(dir, ahead); const uu = (f.u - f.u0) / (1 - f.u0), e = sm(uu); f.p.lerpVectors(f.from, _c, e); const far = f.from.distanceTo(_c) / sc;
        f.h = Math.sin(Math.PI * Math.pow(uu, .85)) * (move ? .05 + .06 * W.go : cl(far * .3, .018, .06)); f.yaw = f.fy + wrap(ty - f.fy) * e;
        f.pitch = move ? track([[0, .5], [.45, .12], [.85, -.3], [1, -.26]], f.u)[0] * W.go * (f.u0 ? uu : 1) : Math.sin(Math.PI * f.u) * .12;
        if (f.u >= 1) { f.sw = false; f.settle = false; f.h = 0; this.events.push(['stap', i]); } }
      else if (walking) { const st = (frac - sw) / (1 - sw); f.pitch = track([[0, -.26], [.12, 0], [.7, 0], [1, .5]], cl(st))[0] * W.go; }
      else f.pitch += (0 - f.pitch) * (1 - Math.exp(-dt * 14));
      /* naar de ruimte van de figuur */
      const L = this.leg[i]; _c.copy(f.p).sub(P).applyAxisAngle(UP, -yaw).multiplyScalar(1 / sc); L.T.set(_c.x, k.ankle.y + f.h, _c.z + k.ankle.z); L.yaw = wrap(f.yaw - yaw); L.pitch = f.pitch; }
    /* een standvoet die te ver achterblijft (scherpe bocht): even meeslepen en meteen een stap zetten, niet door de knieen zakken */
    for (let i = 0; i < 2; i++) { const f = W.f[i], L = this.leg[i]; if (f.sw) continue; const hx = L.T.x - L.s * k.stance - X.px.x, hz = L.T.z - k.ankle.z, dd = Math.hypot(hx, hz), far = .43; if (dd <= far) continue;
      L.T.x -= hx * (1 - far / dd); L.T.z -= hz * (1 - far / dd); _c.set(L.T.x, 0, L.T.z - k.ankle.z).multiplyScalar(sc).applyAxisAngle(UP, yaw); f.p.x = P.x + _c.x; f.p.z = P.z + _c.z;
      const ot = W.f[1 - i]; if (!ot.sw || ot.u > .6) { f.sw = true; f.u = f.u0 = 0; f.from.copy(f.p); f.fy = f.yaw; f.settle = !walking; f.win = Math.floor(W.ph + i * .5); } }
    /* heup: hoogte volgt uit de benen, gewicht naar de standvoet, bekken draait mee met de stap */
    const L0 = this.leg[0], L1 = this.leg[1], f0 = W.f[0], f1 = W.f[1], sL = L0.T.z - L1.T.z, sup = f0.sw === f1.sw ? (L0.T.x + L1.T.x) / 2 : f0.sw ? L1.T.x : L0.T.x;
    X.px.to(sup * (walking ? .3 : .5) + (o.shift ?? 0), dt); X.pyaw.to(cl(-sL * .36, -.22, .22), dt); X.lean.to(cl(spd * .035, 0, .09), dt);
    const drop = o.drop ?? 0; this.pel.p.x = X.px.x; this.pel.p.z = o.back ?? 0; this.pel.r.set(X.lean.x * .4 + (o.pitch ?? 0), X.pyaw.x + (o.yaw ?? 0), (f0.sw ? -1 : f1.sw ? 1 : 0) * .035 * W.go + (o.roll ?? 0));
    let top = -.012 - drop; for (let i = 0; i < 2; i++) { const L = this.leg[i], hx = L.s * k.stance + this.pel.p.x - L.T.x, hz = this.pel.p.z - L.T.z + 0, r2 = k.legMax * k.legMax - hx * hx - hz * hz, lift = Math.max(0, L.pitch) * .11; top = Math.min(top, L.T.y + lift + Math.sqrt(Math.max(.01, r2)) - k.hipY - (W.f[i].sw ? -.03 : 0)); }
    X.py.to(top, dt); if (X.py.x > top) { X.py.x = top; X.py.v = Math.min(X.py.v, 0); } this.pel.p.y = X.py.x;
    this.sp.y = -X.pyaw.x * 1.7 + (o.twist ?? 0); this.sp.x = X.lean.x * .6 + (o.lean ?? 0); this.sp.z = -this.pel.r.z * 1.2 + (o.side ?? 0);
    /* knieen wijzen mee met de voet */
    for (const L of this.leg) L.pole.set(Math.sin(L.yaw) + L.s * (.1 + (o.knee ?? 0)), 0, Math.cos(L.yaw));
    /* armen zwaaien tegen de benen in */
    X.aL.to(-sL * 1.05, dt); X.aR.to(sL * 1.05, dt); this.swing = sL;
  }
  /* ---------- zitten: u = 0 staat, 1 zit; seat = hoogte van de zitting ---------- */
  sit(dt, o = {}) { const k = this.k, u = cl(o.u ?? 1), e = sm(u), mid = Math.sin(Math.PI * u), py = ((o.seat ?? .485) + .092 - k.hipY) * e;
    this.pel.p.set(o.shift ?? 0, py, (o.back ?? 0) * e - .06 * mid); this.pel.r.set((o.pitch ?? -.04) * e + .1 * mid, o.yaw ?? 0, o.roll ?? 0); this.sp.set((o.lean ?? 0) + .4 * mid, o.twist ?? 0, o.side ?? 0);
    for (let i = 0; i < 2; i++) { const L = this.leg[i], s = L.s, fz = (o.feet ?? .3) + (i ? -1 : 1) * (o.stagger ?? .02); L.T.set(s * (k.stance + (o.wide ?? .03) * e), k.ankle.y + .025 * mid, k.ankle.z + fz * e); L.pitch = (o.toe ?? .5) * e; L.yaw = s * (.12 + (o.splay ?? 0)); L.pole.set(s * (.1 + (o.knee ?? 0)), .3, 1); } }
  /* iets in de hand leggen: +y van het ding loopt langs de vuist omhoog (duimkant) */
  hold(i, obj, at = this.k.grip) { const k = this.k, s = i ? -1 : 1, y = V(s * k.hv.x, k.hv.y, k.hv.z), z = V(s * k.hn.x, k.hn.y, k.hn.z), x = V().crossVectors(y, z); obj.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z)); obj.position.set(s * at.x, at.y, at.z); this.bone[this.iA[i] + 4].add(obj); return obj; }
  /* de mond, in de ruimte van de figuur (stand van het vorige beeld) */
  mouth(out = V()) { const r = this.rest[4], hd = this.meta.head; out.set(0, (1.563 - hd[2]) * hd[1] + hd[0] - r.y, .128 * hd[1] - r.z); this.g.updateWorldMatrix(true, false); this.bone[0].updateMatrixWorld(true); this.bone[4].localToWorld(out); return this.g.worldToLocal(out); }
  /* losse arm: hangt en zwaait. th = hoek naar voren, out = van het lijf af */
  hang(i, th = (i ? this.X.aR.x : this.X.aL.x), out = .05, bend = 0, w = 1) { const a = this.arm[i], k = this.k, s = a.s, L = (k.lU + k.lF) * (.965 - .06 * Math.max(0, th) - bend);
    _a.copy(this.home[this.iA[i] + 1]).applyQuaternion(this.QcPrev || ID).add(this.pCPrev || _b.set(0, 0, 0)); _b.set(s * (out + .02), -Math.cos(th) * L, Math.sin(th) * L + .025).applyAxisAngle(UP, this.pel.r.y * .5); _a.add(_b);
    a.T.lerp(_a, w); a.pole.set(s * .5, .1, -1); }
  /* ---------- leven: adem, knipperen, ogen voor het hoofd uit ---------- */
  life(dt, o = {}) { const X = this.X, t = this.t += dt, U = this.U, bl = this.blink;
    const br = Math.sin(t * 1.55) * this.breath; this.bone[2].scale.set(1 + .006 * br, 1 + .003 * br, 1 + .022 * br); this.pel.p.y += .0018 * br;
    let yw = 0, pt = 0; if (this.look) { _a.copy(this.look); this.g.worldToLocal(_a); _a.sub(_b.copy(this.rest[4]).add(this.pel.p)); yw = Math.atan2(_a.x, Math.max(.05, _a.z)); if (_a.z < 0) yw = Math.sign(_a.x || 1) * 1.4; pt = -Math.atan2(_a.y - .09, Math.hypot(_a.x, _a.z)); }
    yw = cl(yw + (o.yaw ?? 0), -1.35, 1.35); pt = cl(pt + (o.pitch ?? 0), -.7, .8); X.ey.to(yw, dt); X.ep.to(pt, dt); X.hy.to(yw * (o.head ?? .8), dt); X.hp.to(pt * (o.head ?? .8), dt);
    this.hd.yaw = X.hy.x; this.hd.pitch = X.hp.x; this.hd.tilt = (o.tilt ?? 0) + Math.sin(t * .41) * .02;
    U.uLook.value.x = cl(Math.tan(cl(X.ey.x - X.hy.x, -.6, .6)) * .8, -.36, .36); U.uLook.value.y = cl(-Math.tan(cl(X.ep.x - X.hp.x, -.5, .5)), -.45, .45);
    bl.t -= dt; if (bl.t < 0) { bl.u = 1e-4; bl.d = Math.random() < .2 ? .34 : .17; bl.t = bl.d + 1.6 + Math.random() * 3.8; } if (bl.u > 0) { bl.u += dt / bl.d; if (bl.u > 1) bl.u = 0; } const u = bl.u, b = u ? u < .38 ? ss(0, .38, u) : 1 - ss(.45, 1, u) : 0;
    U.uMond.value.x = this.open; U.uLid.value.set(Math.max(b, this.lid), this.squint); }
  /* na solve: onthoud waar de borst staat, voor hangende armen in het volgende beeld */
  after() { (this.QcPrev || (this.QcPrev = new T.Quaternion())).copy(this.Qc); (this.pCPrev || (this.pCPrev = V())).copy(this.pC); }
}
