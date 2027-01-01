// De wereld van Rietoog: meer, oever, huis, steiger, bomen, seizoenen en de camera.
// Ideeën (zelf opnieuw geschreven, geen code overgenomen):
//  - seizoen als een rij getallen waartussen je mengt, sneeuw in plekken, ijs vanaf de oever:
//    Bruno Simon, folio-2025 (MIT), https://github.com/brunosimon/folio-2025
//  - water als één vlak met ruis en een geschilderde oeverlijn: thaslle, stylized-water (MIT),
//    https://github.com/thaslle/stylized-water
//  - dak aan een scharnier met het draaipunt op nul: uuuulala, folding cardboard box (MIT),
//    https://github.com/uuuulala/Threejs-folding-cardboard-box-tutorial
import * as THREE from 'three';
import { V, rng, tint, put, merge, rbox, boxUV, buis, vel, tex, hout, mesh } from './vorm.js';
import { maakBinnen } from './binnen.js';
import { maakKantoor } from './kantoor.js';

const PI = Math.PI, damp = THREE.MathUtils.damp, lerp = THREE.MathUtils.lerp;
const sat = x => Math.min(1, Math.max(0, x)), glad = x => x * x * (3 - 2 * x);
const K = h => new THREE.Color(h);

export const oever = x => 2 + .9 * Math.sin(x * .18 + .6) + .5 * Math.sin(x * .41);
export const hoogte = (x, z) => { const d = oever(x) - z; return d < 0 ? Math.max(-2.5, d * .3) : .55 * (1 - Math.exp(-d * 1.1)) + .018 * Math.max(0, d - 9) ** 1.25; };
// kleine deining van het meer, ook in JavaScript zodat de boot dezelfde golf volgt
export const golf = (x, z, t) => .022 * Math.sin(x * .7 + t * .9) + .016 * Math.sin(z * .9 - t * .7 + x * .3);

export const SEIZOEN = {
  winter: { sneeuw: 1, blad: 0, val: 1, kleur: 1, ijs: 1, haard: 1, boot: 1, jong: 0 },
  lente: { sneeuw: 0, blad: .82, val: 0, kleur: 0, ijs: 0, haard: .35, boot: 0, jong: 1 },
  zomer: { sneeuw: 0, blad: 1, val: 0, kleur: 0, ijs: 0, haard: 0, boot: 0, jong: 0 },
  herfst: { sneeuw: 0, blad: 1, val: .6, kleur: 1, ijs: 0, haard: .7, boot: 0, jong: 0 },
};

/* ruisplaat: r = waarde, g en b = helling, a = fijne korrel. Sluit aan alle kanten aan. */
function ruisPlaat(n = 128) {
  const r = rng(7), a = new Float32Array(n * n);
  const laag = s => { const g = new Float32Array(s * s).map(() => r()); return (x, y) => { const fx = x * s / n, fy = y * s / n, x0 = Math.floor(fx), y0 = Math.floor(fy), sx = glad(fx - x0), sy = glad(fy - y0), q = (i, j) => g[(j % s) * s + i % s]; return (q(x0, y0) * (1 - sx) + q(x0 + 1, y0) * sx) * (1 - sy) + (q(x0, y0 + 1) * (1 - sx) + q(x0 + 1, y0 + 1) * sx) * sy; }; };
  const L = [[laag(4), .5], [laag(8), .27], [laag(16), .15], [laag(32), .08]];
  let lo = 9, hi = -9;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let v = 0; for (const [f, w] of L) v += f(x, y) * w; a[y * n + x] = v; lo = Math.min(lo, v); hi = Math.max(hi, v); }
  const d = new Uint8Array(n * n * 4), at = (x, y) => (a[((y + n) % n) * n + (x + n) % n] - lo) / (hi - lo);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4; d[i] = at(x, y) * 255; d[i + 1] = sat(.5 + (at(x + 1, y) - at(x - 1, y)) * 4) * 255; d[i + 2] = sat(.5 + (at(x, y + 1) - at(x, y - 1)) * 4) * 255; d[i + 3] = r() * 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

export function maakWereld(R, { klein = false, kalm = false } = {}) {
  const S = new THREE.Scene(), C = new THREE.PerspectiveCamera(30, 1, .3, 700);
  const ruis = ruisPlaat();
  /* alles wat buiten staat leest uit deze getallen */
  const U = { uSneeuw: { value: 0 }, uRuis: { value: ruis }, uWit: { value: K('#e6eae4') }, uT: { value: 0 }, uVal: { value: 0 }, uIjs: { value: 0 },
    uGras: { value: K('#33402a') }, uTop: { value: K() }, uHor: { value: K() }, uGloed: { value: K() }, uZon: { value: V(-.62, 0, -.78) } };
  const LUCHT = 'vec3 lucht(vec3 d){float h=max(d.y,0.);vec3 c=mix(uHor,uTop,pow(smoothstep(0.,.55,h),.55));float g=max(dot(normalize(vec3(d.x,0.,d.z)+1e-5),uZon),0.);return c+uGloed*(pow(g,4.)*.92+.08)*exp(-h*13.);}';
  const OEVER = 'float oever(float x){return 2.+.9*sin(x*.18+.6)+.5*sin(x*.41);}';
  /* sneeuw ligt op wat naar boven wijst (normaal in de wereld) en komt in plekken (ruis) */
  function buiten(m, { voor = '', decl = '', sneeuw = 1 } = {}) {
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWN,vWP;')
        .replace('#include <project_vertex>', '#include <project_vertex>\n{vec4 wp=vec4(transformed,1.);vec3 wn=objectNormal;\n#ifdef USE_INSTANCING\nwp=instanceMatrix*wp;wn=mat3(instanceMatrix)*wn;\n#endif\nvWP=(modelMatrix*wp).xyz;vWN=normalize(mat3(modelMatrix)*wn);}');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWN,vWP;uniform float uSneeuw,uT,uVal,uIjs;uniform sampler2D uRuis;uniform vec3 uWit,uGras;\n${OEVER}\n${decl}`)
        .replace('#include <color_fragment>', `#include <color_fragment>\n{float pad=0.;${voor}
float sr=texture2D(uRuis,vWP.xz*.07).r*.6+texture2D(uRuis,vWP.xz*.33).r*.4;float sb=smoothstep(.3,.72,normalize(vWN).y);
float sl=smoothstep(sr-.13,sr+.13,uSneeuw*1.32-.14-pad*.16);diffuseColor.rgb=mix(diffuseColor.rgb,uWit,sb*sl*${sneeuw.toFixed(2)});}`);
    };
    m.customProgramCacheKey = () => 'b' + voor.length + decl.length + sneeuw; return m;
  }
  const std = (c, r = .85, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...o });

  /* ---------- licht ---------- */
  const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, .6); S.add(hemi);
  const zon = new THREE.DirectionalLight(0xffffff, 1); zon.castShadow = true; zon.shadow.mapSize.set(klein ? 1024 : 2048, klein ? 1024 : 2048); zon.shadow.bias = -.0006; zon.shadow.normalBias = .03; zon.shadow.radius = 4;
  S.add(zon, zon.target);
  const veranda = new THREE.PointLight('#ffb063', 0, 11, 1.7), binnenL = new THREE.PointLight('#ffae62', 0, 9, 1.5), steigerL = new THREE.PointLight('#ffb35c', 0, 11, 1.7);
  S.add(veranda, binnenL, steigerL);
  S.fog = new THREE.FogExp2(0x333333, .012);
  function zetZon(bureau) {
    const c = zon.shadow.camera;
    if (bureau) { zon.position.copy(KP).add(V(-1.5, 1.15, 2.1)); zon.target.position.copy(KP).add(V(.05, 1.35, 0)); c.left = c.bottom = -1.7; c.right = c.top = 1.7; c.near = .3; c.far = 6; zon.shadow.normalBias = .004; zon.shadow.bias = -.0004; }
    else { zon.position.set(-9, 13, 12); zon.target.position.set(0, 1, -1); c.left = -13; c.right = 13; c.bottom = -9; c.top = 12; c.near = 2; c.far = 44; zon.shadow.normalBias = .03; zon.shadow.bias = -.0006; }
    c.updateProjectionMatrix(); zon.target.updateMatrixWorld(); W.schaduw = true;
  }

  /* ---------- lucht ---------- */
  const luchtM = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: U,
    vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 vD;uniform vec3 uTop,uHor,uGloed,uZon;${LUCHT}void main(){gl_FragColor=vec4(lucht(normalize(vD)),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
  const koepel = new THREE.Mesh(new THREE.SphereGeometry(500, 24, 12), luchtM); koepel.renderOrder = -2; S.add(koepel);

  /* ---------- bosrand in de verte: twee banen silhouet ---------- */
  const bosM = new THREE.MeshBasicMaterial({ map: tex(vel(1024, 128, g => { const q = rng(31); g.fillStyle = '#fff'; for (let i = 0; i < 90; i++) { const x = q() * 1024, h = 50 + q() * 74, w = 13 + q() * 15; for (const o of [0, 1024, -1024]) { g.beginPath(); g.moveTo(x + o, 128 - h); g.lineTo(x + o + w, 128); g.lineTo(x + o - w, 128); g.fill(); } } g.fillRect(0, 100, 1024, 28); }), { rep: [9, 1] }), alphaTest: .5, side: THREE.BackSide, transparent: false }); bosM.map.wrapT = THREE.ClampToEdgeWrapping;
  { const a = new THREE.CylinderGeometry(52, 52, 11, 48, 1, true, PI * .33, PI * 1.34), b = new THREE.CylinderGeometry(78, 78, 17, 48, 1, true, PI * .3, PI * 1.4);
    a.translate(0, 6.2, 6); b.translate(0, 8.5, 6); tint(a, '#ffffff'); tint(b, '#d8d8d8'); const m = mesh(merge([a, b]), bosM, S, false, false); bosM.vertexColors = true; m.renderOrder = -1; }

  /* ---------- grond ---------- */
  const grondM = buiten(std('#fff', 1), { decl: 'uniform vec3 uZand,uNaald,uPad,uStrooi;', voor: `
float d=oever(vWP.x)-vWP.z;float r=texture2D(uRuis,vWP.xz*.09).r,r2=texture2D(uRuis,vWP.xz*.45).r,rf=texture2D(uRuis,vWP.xz*2.3).a;
vec3 c=mix(uGras*.72,uGras*1.25,r2)*mix(.82,1.12,rf);c=mix(c,uNaald,smoothstep(.5,.72,r)*.65);
vec2 pa=vec2(-1.3,.95),pb=vec2(2.6,1.75),q=vWP.xz-pa,e=pb-pa;float pd=length(q-e*clamp(dot(q,e)/dot(e,e),0.,1.));pad=smoothstep(.62,.22,pd+(r2-.5)*.35);
c=mix(c,uPad*mix(.85,1.1,rf),pad*.85);
c=mix(c,uStrooi*mix(.6,1.25,rf),smoothstep(.66,.74,r2*.55+rf*.45+uVal*.24)*min(uVal*1.6,1.)*(1.-pad));
c=mix(c,uZand*mix(.86,1.1,rf),smoothstep(1.5,.45,d+(r2-.5)*.7));
c=mix(c,c*.5,smoothstep(.16,-.02,d));
c=mix(c,vec3(.78,.78,.7),smoothstep(.045,0.,abs(d-.06-.025*sin(uT*.8+vWP.x*1.3)))*.45*(1.-uIjs));
diffuseColor.rgb=c;` });
  const GU = { uZand: { value: K('#8f7f5e') }, uNaald: { value: K('#3b3324') }, uPad: { value: K('#6b5f47') }, uStrooi: { value: K('#8a4f22') } };
  { const ob = grondM.onBeforeCompile; grondM.onBeforeCompile = s => { ob(s); Object.assign(s.uniforms, GU); };
    const nx = klein ? 90 : 130, nz = klein ? 70 : 100, g = new THREE.PlaneGeometry(1, 1, nx, nz), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const a = p.getX(i) * 2, b = p.getY(i) * 2, x = 80 * (.3 * a + .7 * a * a * a), z = 2 - 52 * (.3 * b + .7 * b * b * b); p.setXYZ(i, x, hoogte(x, z), z); }
    g.computeVertexNormals(); mesh(g, grondM, S, false, true); }

  /* ---------- water ---------- */
  const WU = { ...U, uL: { value: [...Array(16)].map(() => new THREE.Vector4()) }, uDiep: { value: K() }, uBos: { value: K() }, uMistK: { value: K() }, uMist: { value: .012 }, uOndiep: { value: K() } };
  const waterM = new THREE.ShaderMaterial({ uniforms: WU,
    vertexShader: 'varying vec3 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `precision highp float;varying vec3 vP;uniform float uT,uIjs,uSneeuw,uMist;uniform sampler2D uRuis;uniform vec3 uTop,uHor,uGloed,uZon,uDiep,uBos,uMistK,uWit,uOndiep;uniform vec4 uL[16];
${LUCHT}${OEVER}
vec2 h2(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}
vec2 cel(vec2 p){vec2 i=floor(p),f=fract(p);float a=8.,b=8.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y));float d=length(g+h2(i+g)-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return vec2(a,b-a);}
void main(){
 float d=vP.z-oever(vP.x);
 vec4 r1=texture2D(uRuis,vP.xz*.045+uT*vec2(.006,.004)),r2=texture2D(uRuis,vP.xz*.17-uT*vec2(.012,.003));
 float ijs=0.;vec2 c=vec2(1.);
 if(uIjs>.002){c=cel(vP.xz*.5+r1.gb*.7);float rand=uIjs*uIjs*95.-1.5;ijs=smoothstep(rand,rand-2.5,d+(r1.r-.5)*6.+c.x*1.5);}
 vec2 g=((r1.gb-.5)*.16+(r2.gb-.5)*.2)*(1.-ijs*.94);g.x*=.4;
 vec3 N=normalize(vec3(g.x,1.,g.y)),E=normalize(cameraPosition-vP),Rf=reflect(-E,N);Rf.y=abs(Rf.y)+.001;
 vec3 sky=lucht(Rf);sky=mix(uBos,sky,smoothstep(.04,.17,Rf.y+(r2.r-.5)*.05));
 float fr=pow(1.-max(dot(N,E),0.),3.);
 vec3 col=mix(uDiep,sky,.28+.72*fr);
 col=mix(uOndiep,col,.55+.45*smoothstep(-.1,1.6,d));
 vec3 ic=uWit*mix(.56,.74,r2.r);ic*=1.-.3*smoothstep(.07,0.,c.y);
 ic=mix(ic,uWit*.97,smoothstep(.42,.6,r1.r*.65+r2.r*.35)*uSneeuw*.9);ic=mix(ic,sky,.22*fr);
 col=mix(col,ic,ijs);
 float macht=mix(420.,26.,ijs);vec3 s=vec3(0.);
 for(int i=0;i<16;i++){vec4 l=uL[i];if(l.w<.004)continue;vec3 Ld=l.xyz-vP;float q=dot(Ld,Ld);s+=pow(max(dot(Rf,Ld*inversesqrt(q)),0.),macht)*l.w/(1.+q*.01);}
 col+=vec3(1.,.55,.2)*min(s,1.1)*mix(.8,.3,ijs);
 float m=1.-exp(-pow(length(vP-cameraPosition)*uMist,2.));col=mix(col,uMistK,m);
 gl_FragColor=vec4(col,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
  { const w = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), waterM); w.rotation.x = -PI / 2; w.position.set(0, 0, 100); S.add(w); }

  /* ---------- materialen van hout, riet en steen ---------- */
  const plankH = hout({ w: 1024, h: 512, planks: 8, base: '#26382d', dark: '6,12,8', light: '150,180,150', seed: 3, knots: 2, grain: 50, seam: .9 });
  const plankM = buiten(std('#fff', .82, { map: tex(plankH.col, { rep: [1, 1] }), bumpMap: tex(plankH.bump, { srgb: false, rep: [1, 1] }), bumpScale: 1.5 }));
  const grijsH = hout({ w: 1024, h: 256, planks: 4, base: '#85735c', dark: '40,30,20', light: '230,215,190', seed: 12, knots: 2, grain: 60, seam: .7 });
  const steigerM = buiten(std('#fff', .9, { map: tex(grijsH.col, { rep: [1, 1] }), bumpMap: tex(grijsH.bump, { srgb: false, rep: [1, 1] }), bumpScale: 1.2 }));
  const rietV = vel(512, 512, g => { const q = rng(5); g.fillStyle = '#8f7e57'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 2600; i++) { const x = q() * 512, y = q() * 512, l = 40 + q() * 120, t = q(); g.strokeStyle = t < .3 ? `rgba(58,48,30,${.15 + q() * .3})` : t < .7 ? `rgba(196,172,112,${.12 + q() * .3})` : `rgba(120,116,100,${.12 + q() * .25})`; g.lineWidth = .8 + q() * 1.8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (q() - .5) * 6, y + l); g.stroke(); } for (let y = 0; y < 512; y += 128) { const k = g.createLinearGradient(0, y, 0, y + 26); k.addColorStop(0, 'rgba(30,24,14,.42)'); k.addColorStop(1, 'rgba(30,24,14,0)'); g.fillStyle = k; g.fillRect(0, y, 512, 26); } });
  const rietT = tex(rietV, { rep: [1, 1] }); rietT.wrapS = rietT.wrapT = THREE.RepeatWrapping;
  const rietDakM = buiten(std('#fff', .95, { map: rietT, bumpMap: rietT, bumpScale: 2.2 }));
  const kleurM = buiten(std('#fff', .85, { vertexColors: true }));
  for (const m of [plankM, steigerM]) { m.map.wrapS = m.map.wrapT = m.bumpMap.wrapS = m.bumpMap.wrapT = THREE.RepeatWrapping; }
  const binnenM = std('#fff', .8, { vertexColors: true });
  const glasV = vel(128, 128, g => { const q = g.createRadialGradient(64, 40, 4, 64, 64, 90); q.addColorStop(0, '#fff1c9'); q.addColorStop(.45, '#ffc66e'); q.addColorStop(1, '#e58a2e'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); g.fillStyle = 'rgba(120,52,10,.32)'; g.fillRect(0, 0, 20, 128); g.fillRect(108, 0, 20, 128); g.fillStyle = 'rgba(120,52,10,.18)'; g.fillRect(0, 96, 128, 32); });
  const glasM = new THREE.MeshBasicMaterial({ map: tex(glasV), side: THREE.DoubleSide }), glasWoonM = glasM.clone();

  /* ---------- het huis ---------- */
  const HP = V(-1.2, hoogte(-1.2, -3.2), -3.2), huis = new THREE.Group(); huis.position.copy(HP); S.add(huis);
  const H = 2.75, RZ = 2.3, L = { plank: [], wit: [], binnen: [], div: [], glas: [], glasW: [] };
  const doos = (lijst, w, h, d, x, y, z, k, r) => { const g = r ? rbox(w, h, d, r, 2) : new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); if (k) tint(g, k); lijst.push(g); return g; };
  function wand(as, vast, uit, a0, a1, gaten = []) {
    const st = []; let a = a0;
    for (const g of [...gaten].sort((p, q) => p[0] - q[0])) { if (g[0] > a) st.push([a, g[0], 0, H]); if (g[2] > 0) st.push([g[0], g[1], 0, g[2]]); if (g[3] < H) st.push([g[0], g[1], g[3], H]); a = g[1]; }
    if (a < a1) st.push([a, a1, 0, H]);
    for (const [p, q, y0, y1] of st) for (const [k, lijst] of [[.05, L.plank], [.15, L.binnen]]) {
      const w = q - p, c = vast - uit * k, g = new THREE.BoxGeometry(as === 'x' ? w : .1, y1 - y0, as === 'x' ? .1 : w); g.translate(as === 'x' ? (p + q) / 2 : c, (y0 + y1) / 2, as === 'x' ? c : (p + q) / 2);
      if (lijst === L.plank) boxUV(g, 3.2, 1.6, 'x'); else tint(g, '#c7a377'); lijst.push(g);
    }
    // dikke warme bovenkant: zo lijkt het een poppenhuis als het dak open is
    const w = a1 - a0, c = vast - uit * .1; doos(L.binnen, as === 'x' ? w : .2, .03, as === 'x' ? .2 : w, as === 'x' ? (a0 + a1) / 2 : c, H + .015, as === 'x' ? c : (a0 + a1) / 2, '#d9ab6c');
    for (const g of gaten) if (g[4] !== 'deur') raam(as, vast, uit, ...g);
  }
  function raam(as, vast, uit, a0, a1, y0, y1, woon) {
    const P = (w, h, d, a, y, k, lijst = L.wit, kl = '#e4e0d0') => { const g = new THREE.BoxGeometry(as === 'x' ? w : d, h, as === 'x' ? d : w); g.translate(as === 'x' ? a : vast + uit * k, y, as === 'x' ? vast + uit * k : a); tint(g, kl); lijst.push(g); };
    const w = a1 - a0, h = y1 - y0, m = (a0 + a1) / 2;
    P(w, h, .02, m, (y0 + y1) / 2, -.1, woon ? L.glasW : L.glas, '#ffffff');
    P(w + .16, .08, .26, m, y1 + .04, -.09); P(w + .22, .06, .34, m, y0 - .03, -.07); P(.08, h, .26, a0 - .04, (y0 + y1) / 2, -.09); P(.08, h, .26, a1 + .04, (y0 + y1) / 2, -.09);
    P(.045, h, .06, m, (y0 + y1) / 2, -.08); P(w, .04, .06, m, y0 + h * .62, -.08);
  }
  wand('x', 2.5, 1, -3.5, 3.5, [[-2.95, -1.55, .95, 2.15, 1], [-.5, .4, 0, 2.2, 'deur'], [1.15, 2.75, .95, 2.15]]);
  wand('x', -2.5, -1, -3.5, 3.5, [[-2.6, -1.3, 1.05, 2.1, 1], [1.5, 2.6, 1.05, 2.1]]);
  wand('z', -3.5, -1, -2.3, 2.3); wand('z', 3.5, 1, -2.3, 2.3, [[-1.5, .1, .95, 2.15]]);
  doos(L.div, 7.1, .42, 5.1, 0, -.09, 0, '#3b382f');                                   // plint
  // deur, met kozijn, ruitje en een lamp ernaast
  doos(L.div, .9, 2.05, .07, -.05, 1.175, 2.44, '#74502f'); doos(L.div, .78, .7, .03, -.05, .62, 2.49, '#684729'); doos(L.div, .05, .05, .07, .27, 1.15, 2.51, '#c9a453');
  doos(L.glasW, .5, .55, .02, -.05, 1.72, 2.485, '#ffffff');
  doos(L.wit, 1.06, .08, .3, -.05, 2.24, 2.42, '#e4e0d0'); doos(L.wit, .08, 2.2, .3, -.54, 1.1, 2.42, '#e4e0d0'); doos(L.wit, .08, 2.2, .3, .44, 1.1, 2.42, '#e4e0d0'); doos(L.wit, .035, .55, .04, -.05, 1.72, 2.5, '#e4e0d0');
  doos(L.div, .05, .2, .16, .78, 2.12, 2.58, '#1d1f1c'); doos(L.glas, .13, .18, .13, .78, 1.95, 2.62, '#ffffff'); doos(L.div, .17, .03, .17, .78, 2.05, 2.62, '#1d1f1c');
  // vlonder voor het huis, een trede, een bank, een kop en laarzen
  for (let i = 0; i < 6; i++) { const g = doos(L.plank, 7.3, .07, .235, 0, .115, 2.63 + i * .245); boxUV(g, 3.2, .8, 'x'); }
  doos(L.div, 7.2, .4, 1.4, 0, -.13, 3.3, '#2b2a24'); { const g = doos(L.plank, 1.5, .08, .36, -.05, -.02, 4.3); boxUV(g, 3.2, .8, 'x'); } doos(L.div, 1.4, .3, .3, -.05, -.2, 4.3, '#2b2a24');
  doos(L.div, 1.5, .05, .4, -2.25, .6, 2.85, '#80593a'); doos(L.div, .06, .46, .36, -2.9, .37, 2.85, '#6e4b30'); doos(L.div, .06, .46, .36, -1.6, .37, 2.85, '#6e4b30');
  { const k = put(new THREE.CylinderGeometry(.045, .038, .095, 14), -1.95, .672, 2.86); tint(k, '#d9d2bf'); L.div.push(k); const o = put(new THREE.TorusGeometry(.028, .008, 6, 12, PI), -1.9, .672, 2.86, 0, 0, -PI / 2); tint(o, '#d9d2bf'); L.div.push(o); }
  for (const [x, ry] of [[1.02, .25], [1.24, -.1]]) { const s = put(new THREE.CylinderGeometry(.062, .055, .3, 12), 0, .2, 0), v = put(rbox(.12, .09, .27, .04, 2), 0, .045, .07), z = put(new THREE.CylinderGeometry(.066, .066, .03, 12), 0, .345, 0); tint(s, '#2e3d2b'); tint(v, '#2a3827'); tint(z, '#c8bf9f'); for (const g of [s, v, z]) { put(g, x, .15, 2.78, 0, ry, 0); L.div.push(g); } }
  doos(L.div, .7, .02, .45, -.05, .16, 2.85, '#6b5a3c');                               // mat
  // schoorsteen buiten tegen de linkermuur: het dak kan zo open zonder iets te raken
  const steenT = tex(vel(256, 256, g => { const q = rng(9); g.fillStyle = '#5b5247'; g.fillRect(0, 0, 256, 256); for (let r = 0; r < 12; r++) for (let c = -1; c < 5; c++) { const x = c * 64 + (r % 2) * 32, y = r * 21.33; g.fillStyle = `hsl(${16 + q() * 14},${26 + q() * 16}%,${24 + q() * 12}%)`; g.fillRect(x + 2, y + 2, 60, 17.5); } }), { rep: [1, 1] }); steenT.wrapS = steenT.wrapT = THREE.RepeatWrapping;
  const steenM = buiten(std('#fff', .95, { map: steenT }));
  const ST = H + RZ + 1.0, steen = []; { const g = new THREE.BoxGeometry(.5, ST + .3, 1.0); g.translate(-3.77, (ST - .3) / 2, -.3); boxUV(g, 1.2, 1.2, 'x'); steen.push(g); const k = new THREE.BoxGeometry(.62, .1, 1.12); k.translate(-3.77, ST + .05, -.3); boxUV(k, 1.2, 1.2, 'x'); steen.push(k); for (const z of [-.52, -.08]) { const p = new THREE.CylinderGeometry(.11, .13, .26, 10, 1, true); p.translate(-3.77, ST + .23, z); steen.push(p); } }
  mesh(merge(steen), steenM, huis);
  mesh(merge(L.plank), plankM, huis); mesh(merge(L.wit), buiten(std('#fff', .7, { vertexColors: true })), huis); mesh(merge(L.div), kleurM, huis);
  mesh(merge(L.binnen), binnenM, huis, false);
  mesh(merge(L.glas), glasM, huis, false, false); mesh(merge(L.glasW), glasWoonM, huis, false, false);
  // zachte gloed voor de ramen: een vlak met een ronde vlek, opgeteld bij het beeld
  const waasM = new THREE.MeshBasicMaterial({ map: tex(vel(64, 64, g => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,190,110,.55)'); q.addColorStop(.4, 'rgba(255,160,70,.2)'); q.addColorStop(1, 'rgba(255,140,50,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); })), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  { const a = []; for (const [x, y, w, h] of [[-2.25, 1.55, 3.4, 3], [1.95, 1.55, 3.8, 3], [.78, 1.95, 1.6, 1.6], [-.05, 1.7, 1.5, 1.6]]) a.push(new THREE.PlaneGeometry(w, h).translate(x, y, 2.66)); const r = new THREE.PlaneGeometry(3.6, 3).rotateY(PI / 2).translate(3.66, 1.55, -.7); a.push(r); const m = mesh(merge(a), waasM, huis, false, false); m.renderOrder = 2; }

  /* ---------- het dak: één deksel aan een scharnier op de achterrand ---------- */
  const dak = new THREE.Group(); dak.position.set(0, H, -2.5); huis.add(dak);
  const dakDek = []; let dakSneeuw;
  { const hk = Math.atan2(RZ, 2.5), sl = 2.98 / Math.cos(hk), t = .32, x0 = -3.52, x1 = 3.82, LX = x1 - x0, cx = (x0 + x1) / 2, riet = [], hout2 = [], pl = [], sn = [];
    for (const s of [1, -1]) {
      const g = rbox(LX, t, sl, .1, 3); boxUV(g, 1.3, 1.3, 'x');
      const M = new THREE.Matrix4().makeRotationX(s * hk).setPosition(cx, RZ - Math.sin(hk) * sl / 2 + Math.cos(hk) * t / 2 + .03, 2.5 + s * (Math.cos(hk) * sl / 2 + Math.sin(hk) * t / 2));
      g.applyMatrix4(M); riet.push(g);
      for (let i = 0; i < 7; i++) { const b = new THREE.BoxGeometry(.08, .13, sl - .5); b.translate(-3 + i * 1.05, -t / 2 - .06, -.2); b.applyMatrix4(M); tint(b, '#b98955'); hout2.push(b); }
      const o = new THREE.BoxGeometry(LX - .2, .02, sl - .4); o.translate(0, -t / 2 - .005, -.15); o.applyMatrix4(M); tint(o, '#a08850'); hout2.push(o);
      // sneeuwdek dat in plekken aangroeit: elke hoek heeft een eigen drempel
      const d = new THREE.PlaneGeometry(LX + .06, sl + .05, 22, 12); d.rotateX(-PI / 2); const p = d.attributes.position, q = rng(40 + s);
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), rand = Math.min(1, (LX / 2 + .03 - Math.abs(x)) * 2.4, (sl / 2 + .02 - Math.abs(z)) * 2.4); p.setY(i, t / 2 + .005 + Math.max(0, rand) ** .5 * (.1 + .05 * Math.sin(x * 2.1 + s) * Math.cos(z * 1.7) + .03 * q())); }
      d.computeVertexNormals(); d.applyMatrix4(M); sn.push(d);
    }
    const nok = new THREE.CylinderGeometry(.25, .25, LX + .04, 12); nok.rotateZ(PI / 2); nok.translate(cx, RZ + t * 1.2, 2.5); tint(nok, '#4a4034');
    const nokB = new THREE.BoxGeometry(LX - .3, .16, .1); nokB.translate(cx, RZ - .12, 2.5); tint(nokB, '#b98955'); hout2.push(nokB);
    for (const x of [-3.45, 3.45]) { const s = new THREE.Shape(); s.moveTo(-2.5, 0); s.lineTo(2.5, 0); s.lineTo(0, RZ); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: .1, bevelEnabled: false }); g.rotateY(PI / 2); g.translate(x - .05 + (x < 0 ? 0 : 0), 0, 2.5); boxUV(g, 3.2, 1.6, 'x'); pl.push(g);
      const g2 = new THREE.ExtrudeGeometry(s, { depth: .04, bevelEnabled: false }); g2.rotateY(PI / 2); g2.scale(1, .97, .97); g2.translate(x < 0 ? x + .05 : x - .09, 0, 2.5 * .97 + .075); tint(g2, '#c7a377'); hout2.push(g2); }
    mesh(merge(riet), rietDakM, dak); mesh(merge(pl), plankM, dak); mesh(merge(hout2), binnenM, dak); mesh(merge([nok]), kleurM, dak);
    const sm = std('#e6eae4', .95); sm.onBeforeCompile = s => { s.uniforms.uDek = U.uDek; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aN;uniform float uDek;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat gr=smoothstep(aN-.16,aN+.16,uDek*1.3-.1);transformed=mix(position-normal*.22,position,gr);'); };
    U.uDek = { value: 0 }; dakSneeuw = mesh(merge(sn), sm, dak, false);
    // merge() neemt geen eigen attributen mee: de drempel per hoek komt daarom uit de plek
    const g = dakSneeuw.geometry, p = g.attributes.position, n = new Float32Array(p.count), q = rng(77); for (let i = 0; i < p.count; i++) n[i] = .15 + .5 * (.5 + .5 * Math.sin(p.getX(i) * .9 + p.getZ(i) * 1.3 + p.getY(i) * 2)) + .28 * q(); g.setAttribute('aN', new THREE.BufferAttribute(n, 1)); }

  /* ---------- steiger: per gekozen nacht komt er een lantaarn op de rand te staan ---------- */
  const SX = 2.6, LAN = [], steiger = [];
  for (let i = 0; i < 34; i++) { const q = rng(100 + i), g = new THREE.BoxGeometry(1.3 + (q() - .5) * .06, .05, .26); g.rotateY((q() - .5) * .02); g.translate(SX + (q() - .5) * .03, .5 + (q() - .5) * .008, 1.75 + i * .275); boxUV(g, 1.6, .5, 'x'); steiger.push(g); }
  for (const x of [-.45, .45]) { const g = new THREE.BoxGeometry(.1, .16, 9.6); g.translate(SX + x, .39, 6.3); boxUV(g, 1.6, .5, 'z'); steiger.push(g); }
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const z = 3.3 + i * 1.5, x = SX + s * .7, hoog = i === 5 ? 1.25 : .62, g = new THREE.CylinderGeometry(.07, .08, 2.2 + hoog, 9); g.translate(x, -2.2 / 2 + hoog / 2 - .5 + .5, z); boxUV(g, .5, 1.6, 'y'); steiger.push(g); }
  for (let i = 0; i < 14; i++) LAN.push(V(SX + (i % 2 ? .5 : -.5), .527, 2.55 + i * .6 + (i % 2 ? .0 : .15)));
  mesh(merge(steiger), steigerM, S);
  const lanG = (() => { const a = [], k = '#1f211d'; a.push(tint(put(new THREE.BoxGeometry(.17, .03, .17), 0, .015, 0), k), tint(put(new THREE.ConeGeometry(.14, .085, 4), 0, .3, 0, 0, PI / 4), k), tint(put(new THREE.TorusGeometry(.034, .007, 5, 10), 0, .365, 0), k));
    for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) a.push(tint(put(new THREE.BoxGeometry(.016, .23, .016), x * .074, .145, z * .074), k)); return merge(a); })();
  const lanM = new THREE.InstancedMesh(lanG, std('#fff', .6, { vertexColors: true }), 14), lanGlas = new THREE.InstancedMesh(put(new THREE.BoxGeometry(.13, .22, .13), 0, .145, 0), new THREE.MeshBasicMaterial(), 14), lanAan = new Float32Array(14);
  { const c = K('#2a2a24'); for (let i = 0; i < 14; i++) lanGlas.setColorAt(i, c); lanM.castShadow = true; lanM.frustumCulled = lanGlas.frustumCulled = false; S.add(lanM, lanGlas); }
  const gloedG = new THREE.BufferGeometry(); gloedG.setAttribute('position', new THREE.Float32BufferAttribute(LAN.flatMap(p => [p.x, p.y + .15, p.z]), 3)); gloedG.setAttribute('aG', new THREE.BufferAttribute(lanAan, 1));
  const gloedM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uS: { value: 1 } },
    vertexShader: 'attribute float aG;varying float vG;uniform float uS;void main(){vG=aG;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=uS*aG/-m.z;}',
    fragmentShader: 'varying float vG;void main(){float d=length(gl_PointCoord-.5)*2.;float a=pow(max(1.-d,0.),2.8);gl_FragColor=vec4(vec3(1.,.6,.24)*a*vG*.55,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
  const gloed = new THREE.Points(gloedG, gloedM); gloed.frustumCulled = false; S.add(gloed);

  /* ---------- roeiboot ---------- */
  const boot = new THREE.Group(), bootIn = new THREE.Group(); boot.add(bootIn); S.add(boot);
  { const N = 12, M = 8, Lb = 3.3, B = .66, D = .44, P = [], Cc = [], I = [], col = (k) => { const c = K(k); return [c.r, c.g, c.b]; }, rand = [[], []];
    const punt = (u, f, sc) => { const b = B * (.7 + .3 * Math.sin(PI * u * .92)) * (1 - u ** 3.4) * sc, g = D + .13 * u * u + .03 * (1 - u) ** 2, ro = .1 * u ** 3; return [(u - .5) * Lb * (sc < 1 ? .985 : 1), ro + (sc < 1 ? .03 : 0) + (g - (sc < 1 ? .03 : 0)) * (1 - Math.cos(f)) ** .85, b * Math.sign(f) * Math.abs(Math.sin(f)) ** .72]; };
    for (const [sc, k] of [[1, '#24362c'], [.93, '#9b7148']]) { const o = P.length / 3; for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) { const f = (j / M * 2 - 1) * PI / 2, q = punt(i / N, f, sc); P.push(...q); Cc.push(...col(sc === 1 && Math.abs(f) > 1.25 ? '#d9d4c2' : k)); }
      for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = o + i * (M + 1) + j, b = a + M + 1; sc === 1 ? I.push(a, a + 1, b, b, a + 1, b + 1) : I.push(a, b, a + 1, b, b + 1, a + 1); }
      const c = P.length / 3; P.push(...punt(0, 0, sc).map((v, i) => i === 1 ? D * .5 : v)); Cc.push(...col(k)); for (let j = 0; j < M; j++) sc === 1 ? I.push(c, o + j + 1, o + j) : I.push(c, o + j, o + j + 1); }
    for (let i = 0; i <= N; i++) { rand[0].push(V(...punt(i / N, -PI / 2, .97))); rand[1].push(V(...punt(i / N, PI / 2, .97))); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); g.setIndex(I); g.computeVertexNormals();
    const extra = [g, ...rand.map(r => tint(buis(r, .028, 24, 6), '#80593a'))];
    for (const u of [.3, .6]) { const b = B * (.7 + .3 * Math.sin(PI * u * .92)) * (1 - u ** 3.4) * .9; extra.push(tint(put(new THREE.BoxGeometry(.24, .03, b * 2), (u - .5) * Lb, D * .66, 0), '#9b7148')); }
    const bm = buiten(std('#fff', .7, { vertexColors: true })); mesh(merge(extra), bm, bootIn); }
  // twee blokken hout waar de boot in de winter omgekeerd op ligt
  const BW = V(1.18, 0, 6.5), BL = V(5.5, 0, .9); BL.y = hoogte(BL.x, BL.z);
  const BHOEK = PI - .55;
  { const a = []; for (const d of [-.8, .8]) { const g = new THREE.CylinderGeometry(.1, .1, 1.5, 9); g.rotateX(PI / 2); g.rotateY(BHOEK); g.translate(BL.x + Math.cos(BHOEK) * d, BL.y + .08, BL.z - Math.sin(BHOEK) * d); tint(g, '#5b4632'); a.push(g); } mesh(merge(a), kleurM, S); }

  /* ---------- dennen ---------- */
  function den(h, r, seed) {
    const L2 = [], st = new THREE.CylinderGeometry(.05 * h / 5, .12 * h / 5, h * .4, 7); st.translate(0, h * .2, 0); tint(st, '#3a2b20'); L2.push(st);
    const n = 6, A = K('#1c2f24'), B = K('#2d4a35'), T = K();
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1), rr = r * (1 - u * .8), hh = h * .3 * (1 - u * .3), y = h * (.16 + u * .6), g = new THREE.ConeGeometry(rr, hh, 10, 3, true), p = g.attributes.position, c = new Float32Array(p.count * 3);
      for (let k = 0; k < p.count; k++) { const yy = p.getY(k), a = Math.atan2(p.getZ(k), p.getX(k)), low = 1 - (yy + hh / 2) / hh, j = 1 + low * (.16 * Math.sin(a * 4 + i * 2.1 + seed) + .08 * Math.sin(a * 9 + seed * 3)); p.setXYZ(k, p.getX(k) * j, yy - low * low * hh * .1 * (1 + Math.sin(a * 3 + seed + i)), p.getZ(k) * j); T.copy(A).lerp(B, low * .9 + .1 * Math.sin(a * 5 + i)); c.set([T.r, T.g, T.b], k * 3); }
      g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); g.translate(0, y + hh / 2, 0); g.rotateY(seed + i); L2.push(g);
    }
    return L2;
  }
  { const all = []; [[-10.5, -12, 9.5], [-6.8, -15.5, 12], [-14.5, -8.5, 8.5], [-17.5, -14, 11], [-21.5, -6, 9.5], [-3, -18, 13], [-.8, -16.5, 10.5], [11.6, -10.5, 10.5], [14.6, -7, 8.5], [17, -13, 12], [12.5, -18.5, 12.5], [21, -9, 10], [-25, -12, 12.5], [-11, -20, 12.5], [18.5, -19, 13.5], [-1, -23, 13], [-7, -24, 12], [24, -16, 12], [-29, -5, 10]].forEach(([x, z, h], i) => { for (const g of den(h, h * .27, i * 3.7 + 1)) all.push(put(g, x, hoogte(x, z) - .15, z)); });
    mesh(merge(all), buiten(std('#fff', .9, { vertexColors: true }), { sneeuw: .5 }), S); }

  /* ---------- twee berken: het blad verkleurt, laat los en blijft liggen ---------- */
  const bladU = { uMaat: { value: 1 }, uKleur: { value: 0 }, uBlad: { value: K('#476f36') } };
  { const stam = [], NB = klein ? 360 : 620, leaf = new THREE.BufferGeometry(); leaf.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, -.13, .025, .18, .13, .025, .18, 0, 0, .4], 3)); leaf.setIndex([0, 2, 1, 1, 2, 3]); leaf.computeVertexNormals();
    const bomen = [[-7.4, -.5, 6.2, 1], [4.9, -4.7, 7.2, 2]], n = NB * bomen.length, im = new THREE.InstancedMesh(leaf, null, n), aL = new Float32Array(n * 3), aT = new Float32Array(n), aF = new Float32Array(n), aK = new Float32Array(n * 3), m = new THREE.Matrix4(), e = new THREE.Euler(), qq = new THREE.Quaternion(), herfst = ['#d08a24', '#b4522a', '#dcae3c', '#c76a24'].map(K);
    let k = 0;
    bomen.forEach(([x, z, h, seed], bi) => {
      const q = rng(seed * 17), y0 = hoogte(x, z), top = V(x + .35, y0 + h, z + .1), pts = [V(x, y0 - .2, z), V(x + .08, y0 + h * .4, z - .05), V(x + .22, y0 + h * .75, z + .05), top], kronen = [];
      const kleur = g => { const p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const d = Math.sin(p.getY(i) * 9 + seed) * Math.sin(p.getY(i) * 23) > .55 ? .22 : .8 + .1 * Math.sin(p.getY(i) * 40); c.set([d, d * .98, d * .9], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };
      stam.push(kleur(buis(pts, u => .14 * (1 - u * .8), 10, 7)));
      for (let i = 0; i < 6; i++) { const u = .42 + i * .1, a = i * 2.4 + seed, o = V(lerp(x, top.x, u), y0 + h * u, lerp(z, top.z, u)), l = 1.5 - i * .14, e2 = o.clone().add(V(Math.cos(a) * l, .55 + q() * .5, Math.sin(a) * l)); stam.push(kleur(buis([o, o.clone().lerp(e2, .5).add(V(0, .12, 0)), e2], u2 => .045 * (1 - u2 * .7), 6, 5))); kronen.push(e2, o.clone().lerp(e2, .6)); }
      kronen.push(top, top.clone().add(V(-.3, -.6, .2)));
      for (let i = 0; i < NB; i++, k++) {
        const c = kronen[i % kronen.length], rr = .35 + q() * .75, a = q() * 6.28, b = Math.acos(q() * 2 - 1), p = V(c.x + Math.sin(b) * Math.cos(a) * rr, c.y + Math.cos(b) * rr * .8, c.z + Math.sin(b) * Math.sin(a) * rr);
        const s = .8 + q() * .7; m.compose(p, qq.setFromEuler(e.set(q() * 1.6 - .2, q() * 6.28, q() * .8 - .4)), V(s, s, s)); im.setMatrixAt(k, m);
        let lx = p.x + (q() - .5) * 3.2 + .5, lz = p.z + (q() - .5) * 3.2 + .3; lz = Math.min(lz, oever(lx) - .25); let ly = hoogte(lx, lz);
        // blad dat op de vlonder of het dak zou vallen, blijft daar liggen
        const hx = lx - HP.x, hz = lz - HP.z; if (Math.abs(hx) < 3.7 && hz > 2.45 && hz < 3.95) ly = HP.y + .16; else if (Math.abs(hx) < 3.7 && Math.abs(hz) < 2.6) lz = HP.z + (hz < 0 ? -2.9 : 4.1), ly = hoogte(lx, lz);
        aL.set([lx, ly, lz], k * 3); aT[k] = q() * .75 + bi * .25; aF[k] = q(); const hc = herfst[(q() * 4) | 0]; aK.set([hc.r, hc.g, hc.b], k * 3);
      }
    });
    const g = im.geometry; g.setAttribute('aL', new THREE.InstancedBufferAttribute(aL, 3)); g.setAttribute('aT', new THREE.InstancedBufferAttribute(aT, 1)); g.setAttribute('aF', new THREE.InstancedBufferAttribute(aF, 1)); g.setAttribute('aK', new THREE.InstancedBufferAttribute(aK, 3));
    const bm = std('#fff', .8, { side: THREE.DoubleSide });
    bm.onBeforeCompile = s => { Object.assign(s.uniforms, bladU, { uT: U.uT, uVal: U.uVal });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aL,aK;attribute float aT,aF;uniform float uT,uVal,uMaat,uKleur;uniform vec3 uBlad;varying vec3 vK;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed*=uMaat;').replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\ntransformedNormal=normalMatrix*normalize(vec3(.15*sin(aF*40.),1.,.15*cos(aF*31.)));')
        .replace('#include <project_vertex>', `vec4 mvPosition=instanceMatrix*vec4(transformed,1.);
float ff=clamp((uVal*1.45-aT)/.4,0.,1.),ee=ff*ff*(3.-2.*ff),ca=cos(aF*6.28),sa=sin(aF*6.28);
vec3 neer=aL+vec3(transformed.x*ca-transformed.z*sa,.025+transformed.y*.3,transformed.x*sa+transformed.z*ca);
vec3 aan=mvPosition.xyz+vec3(sin(uT*1.3+aF*20.),sin(uT*1.7+aF*9.)*.5,cos(uT*1.1+aF*17.))*.014;
vec3 pp=mix(aan,neer,ee);float bo=sin(ee*3.1416);pp.x+=sin(ee*9.+aF*30.)*.4*bo;pp.z+=cos(ee*7.+aF*12.)*.3*bo;pp.y+=bo*bo*.12;
vK=mix(uBlad*(.75+aF*.5),aK,smoothstep(aT*.55,aT*.55+.4,uKleur*1.05))*1.9;
mvPosition=modelViewMatrix*vec4(pp,1.);gl_Position=projectionMatrix*mvPosition;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vK;').replace('#include <color_fragment>', 'diffuseColor.rgb=vK;'); };
    im.material = bm; im.frustumCulled = false; im.receiveShadow = true; S.add(im);
    mesh(merge(stam), kleurM, S); }

  /* ---------- riet langs de oever ---------- */
  const rietM = buiten(std('#fff', .8, { vertexColors: true, side: THREE.DoubleSide }), { sneeuw: 0 });
  { const ob = rietM.onBeforeCompile; rietM.onBeforeCompile = s => { ob(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\ntransformedNormal=normalMatrix*vec3(0.,1.,0.);').replace('#include <begin_vertex>', '#include <begin_vertex>\n{float ph=instanceMatrix[3].x*.55+instanceMatrix[3].z*.8;float b=position.y*position.y*.035;transformed.x+=(sin(uT*1.15+ph)+.4*sin(uT*2.3+ph*1.7))*b;transformed.z+=cos(uT*.9+ph*1.3)*b*.6;}'); }; rietM.customProgramCacheKey = () => 'riet';
    const P = [], Cc = [], I = [], seg = 3, A = K('#7d8a4a'), B = K('#d9c389'), Pl = K('#6a4a30'), T = K();
    const strook = (h, w, buig, rot) => { const o = P.length / 3, c = Math.cos(rot), s = Math.sin(rot); for (let i = 0; i <= seg; i++) { const u = i / seg, ww = w * (1 - u * u * .85), bx = buig * u * u; for (const sd of [-1, 1]) { P.push((sd * ww) * c + bx * s, u * h, -(sd * ww) * s + bx * c); T.copy(A).lerp(B, u * .8 + .2); Cc.push(T.r, T.g, T.b); } } for (let i = 0; i < seg; i++) { const a = o + i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } };
    strook(1, .016, .16, 0); strook(.72, .02, .3, 2.2); strook(.55, .018, -.24, 4.1);
    { const o = P.length / 3; for (const [x, y] of [[0, .9], [-.03, 1.0], [.03, 1.0], [0, 1.2]]) { P.push(x, y, .16 * y * y); Cc.push(Pl.r, Pl.g, Pl.b); } I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); g.setIndex(I); g.computeVertexNormals();
    const n = klein ? 340 : 520, im = new THREE.InstancedMesh(g, rietM, n), q = rng(23), m = new THREE.Matrix4(), qq = new THREE.Quaternion(), e = new THREE.Euler(), bedden = [[-15.5, -8.8, .36], [8.2, 13.5, .3], [-26, -18, .17], [15.5, 24, .17]];
    for (let i = 0; i < n; i++) { let t = q(), b = 0; while (t > bedden[b][2]) t -= bedden[b++][2]; const [x0, x1] = bedden[b], u = q(), x = lerp(x0, x1, u), dz = -.5 + q() * q() * 2.6 * Math.sin(PI * u) ** .5, z = oever(x) + dz, s = 1.5 + q() * .9; m.compose(V(x, Math.min(hoogte(x, z), 0) - .05, z), qq.setFromEuler(e.set(0, q() * 6.28, 0)), V(s, s * (.85 + q() * .4), s)); im.setMatrixAt(i, m); }
    im.frustumCulled = false; S.add(im); }

  /* ---------- rook, stoom en vuur: één vlak met schuivende ruis ---------- */
  function rookMat(kleur, { breed = .2, add = false } = {}) {
    return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { uT: U.uT, uRuis: U.uRuis, uA: { value: 0 }, uK: { value: K(kleur) }, uB: { value: breed }, uF: { value: Math.random() * 9 }, uW: { value: 1 } },
      vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 vU;uniform float uT,uA,uB,uF,uW;uniform sampler2D uRuis;uniform vec3 uK;void main(){float y=vU.y,t=uT+uF;float x=(vU.x-.5)/(uB+y*(.5-uB))*.5-y*y*.55*uW+sin(y*4.-t*.5)*.09*y;
float n=texture2D(uRuis,vec2(x*.16+.3,y*.3-t*.055)).r*.6+texture2D(uRuis,vec2(x*.4,y*.8-t*.1)).r*.4;
float a=smoothstep(1.,.15,abs(x))*smoothstep(0.,.1,y)*smoothstep(1.,.3,y)*smoothstep(.34,.72,n+.12*(1.-y));
gl_FragColor=vec4(uK,a*uA);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
  }
  const bord = []; // vlakken die naar de camera draaien (alleen om de staande as)
  const rook = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 5.2).translate(.6, 2.6, 0), rookMat('#c9c7bc')); rook.position.copy(HP).add(V(-3.77, ST + .25, -.3)); rook.renderOrder = 3; S.add(rook); bord.push(rook);
  const stoom = new THREE.Mesh(new THREE.PlaneGeometry(.22, .4).translate(0, .2, 0), rookMat('#e9e4d6', { breed: .3 })); stoom.position.copy(HP).add(V(-1.95, .73, 2.86)); stoom.material.uniforms.uA.value = .5; stoom.renderOrder = 3; S.add(stoom); bord.push(stoom);

  /* ---------- sneeuwvlokken ---------- */
  const vlokM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: U.uT, uA: { value: 0 }, uS: { value: 1 } },
    vertexShader: 'uniform float uT,uS;varying float vA;void main(){vec3 p=position;p.y=mod(p.y-uT*(.5+fract(p.x*7.3)*.5),14.);p.x+=sin(uT*.6+p.z*2.)*.35;p.z+=cos(uT*.5+p.x)*.25;vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=uS*(.6+fract(position.z*3.1))/-m.z;vA=smoothstep(14.,11.,p.y)*smoothstep(0.,.6,p.y);}',
    fragmentShader: 'uniform float uA;varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(.96,.97,.95),smoothstep(1.,.3,d)*vA*uA);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
  { const n = klein ? 500 : 1100, q = rng(61), p = new Float32Array(n * 3); for (let i = 0; i < n; i++) p.set([-20 + q() * 38, q() * 14, -14 + q() * 32], i * 3); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const o = new THREE.Points(g, vlokM); o.frustumCulled = false; o.renderOrder = 4; S.add(o); }

  /* ---------- binnen en het bureau van de eigenaar ---------- */
  const W = { S, C, U, schaduw: true, vuil: true };
  const KP = V(6, hoogte(6, -21), -21);
  const ctx = { U, buiten, std, rookMat, bord, binnenM, kleurM, plankM, steigerM, klein, kalm, HP, ruis };
  const binnen = maakBinnen(huis, ctx), kantoor = maakKantoor(S, KP, ctx);
  veranda.position.copy(HP).add(V(.78, 1.95, 3.0)); binnenL.position.copy(HP).add(V(-1.6, 1.7, -.2));

  /* ---------- seizoen ---------- */
  const sz = { ...SEIZOEN.winter }, doel = { ...SEIZOEN.winter }; let maat = 0, lamp = 1, naamNu = 'winter';
  const PAL = { // [schemer, winter]
    top: ['#273029', '#4a5450'], hor: ['#5c6557', '#c9a982'], gloed: ['#e8913a', '#f0a24e'], mist: ['#454b41', '#8d8877'], hemiA: ['#a3b0a2', '#aab6b0'], hemiB: ['#5a4b32', '#7d7668'], zon: ['#e6d3b0', '#ffdcb4'],
    diep: ['#0e1713', '#3d4a44'], bos: ['#10160f', '#727d74'], ondiep: ['#2a3324', '#6f7768'], bosrand: ['#131a14', '#8e988f'] };
  const kl = {}; for (const k in PAL) kl[k] = [K(PAL[k][0]), K(PAL[k][1]), K()];
  const GRAS = { winter: '#3a3f2e', lente: '#55703a', zomer: '#3f5631', herfst: '#575032' }, BLAD = { winter: '#476f36', lente: '#8aa64a', zomer: '#3f6a33', herfst: '#5a7434' };
  const grasDoel = K(GRAS.winter), bladDoel = K(BLAD.winter), rietZomer = K('#9fae6e'), rietStro = K('#f0d9a2');
  function kleuren(dt) {
    const w = sz.sneeuw, mix = k => kl[k][2].copy(kl[k][0]).lerp(kl[k][1], w);
    U.uTop.value.copy(mix('top')); U.uHor.value.copy(mix('hor')); U.uGloed.value.copy(mix('gloed')); S.fog.color.copy(mix('mist')); WU.uMistK.value.copy(kl.mist[2]); S.fog.density = WU.uMist.value = lerp(.011, .0125, w);
    hemi.color.copy(mix('hemiA')); hemi.groundColor.copy(mix('hemiB')); WU.uDiep.value.copy(mix('diep')); WU.uBos.value.copy(mix('bos')); WU.uOndiep.value.copy(mix('ondiep')); bosM.color.copy(mix('bosrand'));
    U.uGras.value.lerp(grasDoel, 1 - Math.exp(-dt * 1.6)); bladU.uBlad.value.lerp(bladDoel, 1 - Math.exp(-dt * 1.6));
    rietM.color.copy(rietZomer).lerp(rietStro, Math.max(sz.kleur, w)).multiplyScalar(1.5); kleurenLicht();
  }
  let lampMix = 0, bureauMix = 0; // 0 = buiten, 1 = aan het bureau: daar brandt alleen de lamp
  function kleurenLicht() {
    const w = sz.sneeuw, b = bureauMix;
    hemi.intensity = lerp(1.15, .9, w) * lerp(1, lerp(.3, .16, w), b); zon.color.copy(kl.zon[2].copy(kl.zon[0]).lerp(kl.zon[1], w)); if (b > .5) zon.color.set('#ffc98a');
    zon.intensity = b > .5 ? (b - .5) * 2 * 2.6 * kantoor.lamp : (1 - b * 2) * lerp(1.5, 1.0, w);
    R.toneMappingExposure = lerp(lerp(1.3, .9, w), 1.05, b);
  }
  function zetSeizoen(naam, direct) {
    naamNu = naam; Object.assign(doel, SEIZOEN[naam]); grasDoel.set(GRAS[naam]); bladDoel.set(BLAD[naam]);
    if (direct || kalm) { Object.assign(sz, doel); maat = doel.blad; U.uGras.value.copy(grasDoel); bladU.uBlad.value.copy(bladDoel); }
    W.vuil = true;
  }

  /* ---------- lantaarns ---------- */
  let lanDoel = 0, lanN = 0; const lanK = K(), UIT = K('#2a2a24'), AAN = K().setRGB(2.6, 1.5, .55);
  function nachten(n) { lanDoel = Math.min(14, Math.max(0, n | 0)); if (kalm) lanN = lanDoel; W.vuil = true; }

  /* ---------- dak ---------- */
  let dakDoel = 0, dakT = 0;
  function zetDak(open) { dakDoel = open ? 1 : 0; if (kalm) dakT = dakDoel; W.vuil = true; }

  /* ---------- camera: een doel dat over een lijn reist, de camera volgt gedempt ---------- */
  const SHOT = {
    ver: [V(16, 13, 38), V(-.5, 2.4, -1)], aankomst: [V(10.8, 3.3, 22.5), V(.2, 2.1, .5)],
    kamers: [HP.clone().add(V(.9, 14.4, 5.8)), HP.clone().add(V(.75, .8, -.1))], woon: [HP.clone().add(V(-1.5, 8.8, 2.9)), HP.clone().add(V(-1.5, .5, -.05))], slaap: [HP.clone().add(V(2.5, 8.4, 2.6)), HP.clone().add(V(2.45, .5, -.4))], hond: [HP.clone().add(V(-1.5, 8.8, 2.9)), HP.clone().add(V(-1.5, .5, -.05))],
    steiger: [V(9.2, 3.6, 13.2), V(1.9, .5, 6.2)],
    bureau: [KP.clone().add(V(.05, 1.5, 3.25)), KP.clone().add(V(.05, 1.4, 0))], agenda: [KP.clone().add(V(-.18, 1.58, 2.45)), KP.clone().add(V(-.22, 1.52, 0))],
    papier: [KP.clone().add(V(.3, 1.42, 1.75)), KP.clone().add(V(.3, .86, .42))], sleutel: [KP.clone().add(V(.5, 1.55, 2.3)), KP.clone().add(V(.55, 1.42, 0))] };
  const cam = { p: SHOT.ver[0].clone(), l: SHOT.ver[1].clone() }, gp = cam.p.clone(), gl = cam.l.clone(); let vlucht = null, muis = V(0, 0, 0), muisD = V(0, 0, 0), shotNu = 'ver', aspect = 1.2;
  function toon(naam, { direct = false, duur } = {}) {
    const [p, l] = SHOT[naam], ver = (shotNu.length && isBureau(shotNu)) !== isBureau(naam); shotNu = naam; W.vuil = true;
    if (direct || kalm) { gp.copy(p); gl.copy(l); cam.p.copy(p); cam.l.copy(l); vlucht = null; if (ver || direct) { bureauMix = lampMix = isBureau(naam) ? 1 : 0; zetZon(isBureau(naam)); } return; }
    const d = gp.distanceTo(p);
    if (ver) { // lange rit achter het huis langs, of terug
      const heen = isBureau(naam), tussen = heen ? [V(.5, 9.6, 5.5), V(2.6, 7.6, -8.5)] : [V(2.6, 7.6, -8.5), V(2.5, 9.6, 7)];
      vlucht = { t: 0, duur: duur ?? 5.4, kromme: new THREE.CatmullRomCurve3([gp.clone(), ...tussen, p.clone()], false, 'centripetal'), al: gl.clone(), bl: l, lang: true, heen };
    } else vlucht = { t: 0, duur: duur ?? Math.min(2.4, Math.max(1.1, .9 + d * .13)), a: gp.clone(), b: p, al: gl.clone(), bl: l, bult: d * .06 };
  }
  const isBureau = n => ['bureau', 'agenda', 'papier', 'sleutel'].includes(n);
  function maatZet(w, h, schuif = 0) { aspect = w / h; C.aspect = aspect; schuif ? C.setViewOffset(w, h, w * schuif, 0, w, h) : C.clearViewOffset(); C.updateProjectionMatrix(); gloedM.uniforms.uS.value = h * 2.1; vlokM.uniforms.uS.value = h * .055; W.vuil = true; }
  const _p = V(), _l = V(), _d = V();
  function camera(dt) {
    let bezig = false;
    if (vlucht) { const f = vlucht; f.t = Math.min(1, f.t + dt / f.duur); const e = f.t * f.t * f.t * (f.t * (f.t * 6 - 15) + 10);
      if (f.lang) { f.kromme.getPoint(e, gp); const le = glad(sat((f.t - .12) / .6)); gl.lerpVectors(f.al, f.bl, le);
        const b = f.heen ? glad(sat((f.t - .5) / .4)) : 1 - glad(sat((f.t - .08) / .4)); if ((b > .5) !== (bureauMix > .5)) zetZon(b > .5); bureauMix = b; lampMix = f.heen ? sat((f.t - .1) / .25) : 1 - sat((f.t - .55) / .3); W.schaduw = true; }
      else { gp.lerpVectors(f.a, f.b, e); gp.y += Math.sin(e * PI) * f.bult; gl.lerpVectors(f.al, f.bl, e); }
      if (f.t >= 1) vlucht = null; bezig = true; }
    const kp = 1 - Math.exp(-dt * 5.5), kl2 = 1 - Math.exp(-dt * 6.5); cam.p.lerp(gp, kp); cam.l.lerp(gl, kl2);
    if (cam.p.distanceToSquared(gp) > 1e-5 || cam.l.distanceToSquared(gl) > 1e-5) bezig = true;
    muisD.lerp(muis, 1 - Math.exp(-dt * 3)); if (muisD.distanceToSquared(muis) > 1e-5) bezig = true;
    // smal beeld: verder weg, zodat hetzelfde in beeld blijft
    const ver = Math.min(1.7, Math.max(1, 1.16 / aspect)), k = isBureau(shotNu) ? .12 : .5;
    _d.subVectors(cam.p, cam.l); _p.copy(cam.l).addScaledVector(_d, ver); _l.copy(cam.l);
    _p.x += muisD.x * k * (isBureau(shotNu) ? 1 : 1.4); _p.y += -muisD.y * k * .5;
    C.position.copy(_p); C.lookAt(_l);
    return bezig;
  }

  /* ---------- extra's: een ding dat echt wordt neergelegd ---------- */
  const extraSt = {}; let laatsteExtra = '';
  function extra(k, aan) { const e = binnen.extra[k]; if (!e) return; extraSt[k] ??= { t: 0 }; extraSt[k].doel = aan ? 1 : 0; if (kalm) extraSt[k].t = extraSt[k].doel; laatsteExtra = k; W.vuil = true; }

  { const a = []; for (const z of [-.09, .09]) { a.push(tint(new THREE.CylinderGeometry(.019, .022, 2.0, 7).rotateZ(PI / 2).translate(0, 0, z), '#b98955'), tint(rbox(.52, .02, .13, .008, 1).translate(1.2, 0, z), '#b98955'), tint(new THREE.CylinderGeometry(.026, .026, .2, 7).rotateZ(PI / 2).translate(-.95, 0, z), '#3b2c1c')); }
    const g = mesh(merge(a), kleurM, S), A = HP.clone().add(V(3.15, 1.25, 2.72)), qa = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, .06, 1.42)), B = V(), qb = new THREE.Quaternion(), M = V(), P1 = V(), P2 = V(), ql = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, .03));
    binnen.extra.boot = { groep: g, zet(t) { const u = sat(t / .9), e = u * u * u * (u * (u * 6 - 15) + 10); boot.updateMatrixWorld(); B.set(.1, .33, 0).applyMatrix4(boot.matrixWorld); qb.copy(boot.quaternion).multiply(ql);
      M.lerpVectors(A, B, .5); M.y += 2.2; P1.lerpVectors(A, M, e); P2.lerpVectors(M, B, e); g.position.lerpVectors(P1, P2, e); g.quaternion.slerpQuaternions(qa, qb, e); const na = sat((t - .9) / .1); g.position.y += Math.sin(na * PI) * .03 * (1 - na) + (t < .9 ? 0 : 0); } };
    binnen.extra.boot.zet(0); }

  /* ---------- per beeld ---------- */
  let leven = 1, T = 0; const LAMPP = V(-.66, 1.45, .7), HUISP = V(-1.6, 1.7, -.2); const _m = new THREE.Matrix4(), _s3 = V(), bq = new THREE.Quaternion(), bq2 = new THREE.Quaternion(), AX = V(1, 0, 0), AY = V(0, 1, 0);
  function stap(dt, rust = false) {
    let bezig = W.vuil; W.vuil = false;
    leven = kalm ? 0 : damp(leven, rust ? 0 : 1, rust ? 1.2 : 4, dt); if (leven < .004) leven = 0; T += dt * leven; U.uT.value = T;
    // seizoen: elk getal gaat zacht naar zijn doel
    const st = (k, v) => { const d = doel[k] - sz[k]; if (Math.abs(d) < .0015) { sz[k] = doel[k]; return; } sz[k] += Math.sign(d) * Math.min(Math.abs(d), dt * v * (.3 + .7 * Math.min(1, Math.abs(d) * 4))); bezig = true; };
    st('sneeuw', .55); st('kleur', .6); st('ijs', .5); st('haard', .7); st('boot', .45); st('jong', .7);
    // blad: terug aan de boom kan niet omhoog vallen, dus eerst klein worden, dan opnieuw groeien
    if (doel.val < sz.val - .002) { maat = Math.max(0, maat - dt * 1.4); if (maat <= 0) sz.val = doel.val; bezig = true; }
    else { st('val', .3); const md = doel.blad, d = md - maat; if (Math.abs(d) > .002) { maat += Math.sign(d) * Math.min(Math.abs(d), dt * (d > 0 ? .6 : .35)); bezig = true; } else maat = md; }
    U.uSneeuw.value = sz.sneeuw; U.uVal.value = sz.val; U.uIjs.value = sz.ijs; U.uDek.value = sat(sz.sneeuw * 1.25 - .25); dakSneeuw.visible = U.uDek.value > 0; bladU.uMaat.value = maat; bladU.uKleur.value = sz.kleur;
    vlokM.uniforms.uA.value = sat(sz.sneeuw * 1.4) * (1 - bureauMix) * .85;
    kleuren(dt);
    // licht in en om het huis
    const vlam = 1 + (Math.sin(T * 9.1) * .05 + Math.sin(T * 23.7) * .035 + Math.sin(T * 4.3) * .04) * sz.haard;
    waasM.color.setScalar(.5 * lamp * (1 - dakO * .7)); glasM.color.setScalar(1.25 * lamp); glasWoonM.color.setScalar((1.05 + .5 * sz.haard) * vlam * lamp);
    veranda.intensity = 7.5 * lamp * sat(1 - bureauMix * 2);
    if (lampMix > 0) { binnenL.position.copy(KP).add(LAMPP); binnenL.intensity = 1.5 * kantoor.lamp; binnenL.distance = 5; }
    else { binnenL.position.copy(HP).add(HUISP); binnenL.intensity = (1 + 9 * dakO) * vlam * (1 - bureauMix * 2); binnenL.distance = 9; }
    rook.material.uniforms.uA.value = sz.haard * .55 * (1 - bureauMix);
    // dak: eerst een klein stukje los, dan open
    if (dakT !== dakDoel) { dakT += Math.sign(dakDoel - dakT) * Math.min(Math.abs(dakDoel - dakT), dt / 2.0); bezig = true; W.schaduw = true; }
    dakO = glad(sat((dakT - .1) / .9)); dak.position.y = H + glad(sat(dakT / .16)) * .14; dak.rotation.x = -dakO * 1.42;
    // lantaarns gaan één voor één aan
    if (lanN !== lanDoel) { lanN += Math.sign(lanDoel - lanN) * Math.min(Math.abs(lanDoel - lanN), dt * 9); bezig = true; }
    let som = 0, sx = 0, sz2 = 0, ver = false;
    for (let i = 0; i < 14; i++) { const d = sat(lanN - i), v = damp(lanAan[i], d, 7, dt), nv = Math.abs(v - d) < .003 ? d : v; if (nv !== lanAan[i]) { lanAan[i] = nv; ver = true; } som += nv; sx += LAN[i].x * nv; sz2 += LAN[i].z * nv; }
    if (ver || stap.eerste !== false) { stap.eerste = false; for (let i = 0; i < 14; i++) { const a = lanAan[i], u = sat(a * 1.6), sc = a < .004 ? 0 : 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2; _m.makeRotationY((i * 1.7) % .6 - .3).scale(_s3.set(sc, sc, sc)).setPosition(LAN[i].x, LAN[i].y + (1 - u) ** 2 * .35, LAN[i].z); lanM.setMatrixAt(i, _m); lanGlas.setMatrixAt(i, _m); lanGlas.setColorAt(i, lanK.copy(UIT).lerp(AAN, sat(a * 2 - 1))); }
      lanM.instanceMatrix.needsUpdate = lanGlas.instanceMatrix.needsUpdate = lanGlas.instanceColor.needsUpdate = gloedG.attributes.aG.needsUpdate = true; bezig = true; W.schaduw = true; }
    steigerL.intensity = Math.sqrt(som) * 3.2 * (1 - bureauMix); if (som > .01) steigerL.position.set(sx / som, 1.5, sz2 / som);
    // lichtstrepen op het water: ramen, lamp bij de deur en de lantaarns
    const uL = WU.uL.value; uL[0].set(HP.x - 2.25, HP.y + 1.6, HP.z + 2.5, 4 * lamp * vlam); uL[1].set(HP.x + 1.95, HP.y + 1.6, HP.z + 2.5, 4 * lamp); uL[2].set(HP.x + .78, HP.y + 1.95, HP.z + 2.7, 2 * lamp);
    for (let i = 0; i < 13; i++) uL[3 + i].set(LAN[i].x, LAN[i].y + .15, LAN[i].z, sat(lanAan[i] * 2 - 1) * .3);
    // boot: drijft mee op de golf, of ligt omgekeerd op de wal
    { const b = glad(sz.boot), y = golf(BW.x, BW.z, T) * (1 - sz.ijs);
      boot.position.lerpVectors(BW, BL, b); boot.position.y = lerp(y - .02, BL.y + .76, b) + Math.sin(b * PI) * 1.5;
      bq.setFromAxisAngle(AY, lerp(PI / 2 + .06 + Math.sin(T * .31) * .02 * (1 - sz.ijs), BHOEK, b)); bq2.setFromAxisAngle(AX, PI * glad(sat((b - .2) / .6)) + (1 - b) * (Math.sin(T * .8) * .035 + Math.sin(T * 1.37) * .02) * (1 - sz.ijs)); boot.quaternion.copy(bq).multiply(bq2);
      if (sz.boot !== doel.boot) W.schaduw = true; }
    // extra's
    for (const k in extraSt) { const s = extraSt[k]; if (s.t !== s.doel) { s.t += Math.sign(s.doel - s.t) * Math.min(Math.abs(s.doel - s.t), dt / 1.15); bezig = true; W.schaduw = true; } binnen.extra[k].zet(s.t); }
    binnen.stap(dt, T, sz, vlam, dakO, bureauMix); binnen.groep.visible = dakT > 0 || Object.values(extraSt).some(e => e.t > 0);
    if (kantoor.stap(dt, T, lampMix)) { bezig = true; W.schaduw = true; }
    if (camera(dt)) bezig = true;
    for (const b of bord) b.rotation.y = Math.atan2(C.position.x - b.position.x, C.position.z - b.position.z);
    if (W.schaduw) { R.shadowMap.needsUpdate = true; W.schaduw = false; }
    W.stil = leven === 0; W.bezig = bezig;
    return bezig;
  }
  let dakO = 0;
  Object.assign(W, { stap, toon, zetSeizoen, nachten, zetDak, extra, maat: maatZet, kantoor, binnen, sz, doel, SHOT, cam,
    muis(x, y) { muis.set(x, y, 0); }, get seizoen() { return naamNu; }, get dak() { return dakT; }, get vlucht() { return vlucht; }, get shot() { return shotNu; } });
  R.shadowMap.autoUpdate = false; zetZon(false); zetSeizoen('winter', true); kleuren(1);
  return W;
}
