import * as T from './three.module.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const OPTIONS = { roof: ['plat', 'schuin', 'punt'], left: ['open', 'hout', 'glas'], back: ['open', 'hout', 'glas'], right: ['open', 'hout', 'glas'], tint: ['naturel', 'grijs', 'zwart'] };
const RANGE = { w: [300, 800], d: [250, 500], h: [220, 300] };
const state = { w: 500, d: 350, h: 240, roof: 'plat', left: 'hout', back: 'hout', right: 'open', tint: 'naturel' };

// A configuration lives in the address, so it can be shared. Unknown values are ignored.
for (const [k, v] of new URLSearchParams(location.hash.slice(1))) {
  if (RANGE[k] && Number.isFinite(+v)) state[k] = Math.min(RANGE[k][1], Math.max(RANGE[k][0], Math.round(+v)));
  else if (OPTIONS[k]?.includes(v)) state[k] = v;
}

/* ---------- geometry shared by 3D, drawing and price (metres) ---------- */
const POST = .15, BEAM = .2, OVER = .25;
const slope = { plat: 0, schuin: .17, punt: .47 };
function heights(c) { // underside of the roof at the back, the front and the middle
  const s = slope[c.roof];
  if (c.roof === 'schuin') return { b: c.h, f: c.h + s * c.d, m: c.h + s * c.d / 2 };
  if (c.roof === 'punt') return { b: c.h, f: c.h, m: c.h + s * c.d / 2 };
  return { b: c.h, f: c.h, m: c.h };
}
const bays = w => Math.ceil((w - POST) / 4);
function price(s) {
  const w = s.w / 100, d = s.d / 100, h = s.h / 100, H = heights({ w, d, h, roof: s.roof });
  const side = d * (s.roof === 'punt' ? (H.b + H.m) / 2 : (H.b + H.f) / 2);
  let p = 1150 + w * d * 205 * { plat: 1, schuin: 1.08, punt: 1.25 }[s.roof] + (h - 2.2) * 400;
  for (const [k, area] of [['left', side], ['right', side], ['back', w * h]]) p += area * { open: 0, hout: 85, glas: 280 }[s[k]];
  if (s.tint !== 'naturel') p += w * d * 14;
  return Math.round(p / 10) * 10;
}

/* ---------- 3D ---------- */
const stage = $('#stage');
const gl = new T.WebGLRenderer({ antialias: true });
gl.setPixelRatio(Math.min(devicePixelRatio, 2));
gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap;
gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1;
stage.prepend(gl.domElement);
const scene = new T.Scene(); scene.fog = new T.Fog('#dfe5e6', 24, 70);
const cam = new T.PerspectiveCamera(36, 1, .1, 160);
const hemi = new T.HemisphereLight('#f2f6fa', '#8d8a78', 1); scene.add(hemi);
const sun = new T.DirectionalLight('#fff0d8', 3); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -9, far: 40 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; sun.shadow.radius = 4;
scene.add(sun, sun.target);
const C3 = c => new T.Color(c);
// Each mood is one set of numbers; the scene glides from one to the next.
const MOOD = {
  zon: { top: C3('#4f9fd8'), low: C3('#d8ecf2'), sunC: C3('#fff0d2'), sunI: 2.9, pos: [7, 10, 9], hemi: .85, sky: C3('#e8f3fb'), lamp: 0, rain: 0, env: .42, fogN: 26, win: .0, disc: 1 },
  avond: { top: C3('#1c2447'), low: C3('#f08a5b'), sunC: C3('#ff9d5c'), sunI: .75, pos: [-10, 3.4, 5], hemi: .34, sky: C3('#8b8fc4'), lamp: 1, rain: 0, env: .2, fogN: 24, win: 1, disc: 0 },
  regen: { top: C3('#6c7a85'), low: C3('#b3bdc2'), sunC: C3('#dfe8ee'), sunI: .55, pos: [3, 12, 7], hemi: 1.15, sky: C3('#d5dfe6'), lamp: .55, rain: 1, env: .4, fogN: 12, win: .7, disc: 0 }
};
let mood = 'zon'; const now = { ...MOOD.zon, top: MOOD.zon.top.clone(), low: MOOD.zon.low.clone(), sunC: MOOD.zon.sunC.clone(), sky: MOOD.zon.sky.clone(), pos: [...MOOD.zon.pos] };
const skyM = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: now.top }, b: { value: now.low }, s: { value: new T.Vector3() }, k: { value: 1 }, n: { value: 0 } },
  vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 p;uniform vec3 a,b,s;uniform float k,n;float h(vec2 q){return fract(sin(dot(q,vec2(12.9,78.2)))*43758.5);}
void main(){vec3 d=normalize(p);float y=clamp(d.y*1.9,0.,1.);vec3 c=mix(b,a,pow(y,.62));float q=max(0.,dot(d,normalize(s)));c+=vec3(1.,.9,.7)*(pow(q,240.)*.9+pow(q,9.)*.16)*k;
vec2 g=floor(d.xz/max(.08,d.y)*70.);float t=step(.9965,h(g))*n*smoothstep(.12,.5,d.y);c+=t*.8;gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
const sky = new T.Mesh(new T.SphereGeometry(90, 32, 20), skyM); scene.add(sky);
{ const e = new T.Scene(), b = (c, k, w, h, d, x, y, z) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); e.add(m); };
  b('#bcd9ea', 1, 30, 16, 30, 0, 7, 0); b('#7d8f5c', .7, 30, .2, 30, 0, -1, 0); b('#fff', 7, 6, .2, 4, 4, 13, 4); b('#fff', 2.5, .2, 6, 8, -13, 6, 2); scene.environment = new T.PMREMGenerator(gl).fromScene(e, .03).texture; }

let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
function canvasTex(size, draw) {
  const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size);
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}
// One texture tile is one metre. Grain runs along v. `boards` adds joints between planks.
const woodTex = boards => canvasTex(1024, (g, n) => {
  const k = boards || 1, bw = n / k;
  for (let b = 0; b < k; b++) {
    const l = boards ? 222 + rnd() * 30 : 240; g.fillStyle = `rgb(${l},${l * .985},${l * .96})`; g.fillRect(b * bw, 0, bw, n);
    for (let i = 0; i < 260 / k + 20; i++) {
      const x = b * bw + rnd() * bw, a = rnd() * 3, amp = 2 + rnd() * 4; g.strokeStyle = `rgba(70,35,12,${.03 + rnd() * .1})`; g.lineWidth = .6 + rnd() * 2;
      g.beginPath(); for (let y = 0; y <= n; y += 32) g.lineTo(x + Math.sin(y / n * Math.PI * 2 + a) * amp, y); g.stroke();
    }
    if (boards && rnd() > .35) { const x = b * bw + bw * (.3 + rnd() * .4), y = rnd() * n; g.fillStyle = 'rgba(66,30,10,.5)'; g.beginPath(); g.ellipse(x, y, 7, 11, 0, 0, 7); g.fill(); }
    if (boards) { g.fillStyle = 'rgba(25,14,6,.75)'; g.fillRect(b * bw, 0, 5, n); }
  }
});
const TINT = { naturel: '#cf945c', grijs: '#96918a', zwart: '#4d4843' };
const beamMat = new T.MeshStandardMaterial({ map: woodTex(0), roughness: .82, color: TINT[state.tint] });
const wallMat = new T.MeshStandardMaterial({ map: woodTex(7), roughness: .86, color: TINT[state.tint], side: T.DoubleSide });
const roofMat = new T.MeshStandardMaterial({ color: '#34363a', roughness: .9 });
const glassMat = new T.MeshStandardMaterial({ color: '#b9d3d6', transparent: true, opacity: .26, roughness: .03, metalness: .2, envMapIntensity: 2.2, side: T.DoubleSide, depthWrite: false });
const frameMat = new T.MeshStandardMaterial({ color: '#2b2c2e', roughness: .6 });
const grass = new T.Mesh(new T.CircleGeometry(70, 48), new T.MeshStandardMaterial({
  color: '#6f9148', roughness: 1, map: canvasTex(512, (g, n) => { g.fillStyle = '#eee'; g.fillRect(0, 0, n, n); for (let i = 0; i < 9000; i++) { const v = 190 + rnd() * 65; g.fillStyle = `rgba(${v},${v},${v},.5)`; g.fillRect(rnd() * n, rnd() * n, 2, 5); } })
}));
grass.material.map.repeat.set(50, 50); grass.rotation.x = -Math.PI / 2; grass.receiveShadow = true; scene.add(grass);
const tileMat = new T.MeshStandardMaterial({ roughness: .95, color: '#c9c5bc', map: canvasTex(512, (g, n) => { g.fillStyle = '#f2f0ec'; g.fillRect(0, 0, n, n); for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(90,85,75,${rnd() * .09})`; g.fillRect(rnd() * n, rnd() * n, 3, 3); } g.strokeStyle = '#8e897e'; g.lineWidth = 5; g.strokeRect(0, 0, n, n); }) });

const house = new T.Group(); scene.add(house);
/* ---------- the garden around it ---------- */
const mk = (c, r = .8, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: r, ...o });
const put3 = (g, m, x = 0, y = 0, z = 0, p = scene, cast = true) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; p.add(o); return o; };
const bx = (a, b, c) => new T.BoxGeometry(a, b, c), cy = (a, b, h, s = 20) => new T.CylinderGeometry(a, b, h, s);
const winM = mk('#31424a', .08, { emissive: '#ffbf6b', emissiveIntensity: 0, metalness: .3, envMapIntensity: 1.6 }), white = mk('#f4f2ec', .6), bulbM = mk('#fff3d6', .3, { emissive: '#ffc76a', emissiveIntensity: 0 });
{ // the house
  const h = new T.Group(); h.position.set(1.6, 0, -11); scene.add(h);
  const brick = canvasTex(512, (g, n) => { g.fillStyle = '#cfc4b4'; g.fillRect(0, 0, n, n); for (let j = 0; j < 16; j++) for (let i = -1; i < 5; i++) { const v = rnd(); g.fillStyle = `rgb(${150 + v * 40 | 0},${78 + v * 30 | 0},${58 + v * 22 | 0})`; g.fillRect(i * n / 4 + (j % 2) * n / 8 + 3, j * n / 16 + 3, n / 4 - 6, n / 16 - 6); } }); brick.repeat.set(1.1, 1.1);
  const wallB = mk('#fff', .95, { map: brick }), sh = new T.Shape([[-5.4, 0], [5.4, 0], [5.4, 3], [0, 7.4], [-5.4, 3]].map(p => new T.Vector2(...p)));
  put3(new T.ExtrudeGeometry(sh, { depth: 8, bevelEnabled: false }), wallB, 0, 0, -8, h);
  const tiles = canvasTex(256, (g, n) => { g.fillStyle = '#4a4d52'; g.fillRect(0, 0, n, n); for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const v = 62 + rnd() * 26; g.fillStyle = `rgb(${v},${v + 3},${v + 8})`; g.beginPath(); g.roundRect(i * 32 + 1, j * 32 + 1, 30, 29, [0, 0, 12, 12]); g.fill(); } }); tiles.repeat.set(4, 3);
  for (const s of [-1, 1]) { const L = Math.hypot(5.9, 4.8), o = put3(bx(L, .16, 8.9), mk('#fff', .8, { map: tiles }), s * 2.82, 5.28, -3.85, h); o.rotation.z = -s * Math.atan2(4.4, 5.4); }
  put3(bx(.7, 1.8, .7), wallB, 2.8, 7.1, -3, h); put3(bx(.85, .12, .85), white, 2.8, 8.02, -3, h);
  const win = (x, y, w, H, n) => { put3(bx(w + .2, H + .2, .1), white, x, y, .03, h); put3(bx(w, H, .06), winM, x, y, .07, h); for (let i = 1; i < n; i++) put3(bx(.07, H, .1), white, x - w / 2 + w * i / n, y, .08, h); put3(bx(w + .4, .08, .22), white, x, y - H / 2 - .1, .1, h); };
  win(-1.9, 1.25, 4.6, 2.3, 4); win(3.3, 1.55, 1.9, 1.6, 2); win(0, 4.6, 2.2, 1.5, 2);
  for (const x of [1.55, 5.05]) { const l = put3(cy(.07, .09, .26), mk('#22262a'), x, 2.35, .18, h); put3(new T.SphereGeometry(.07, 14, 10), bulbM, x, 2.2, .18, h, false); }
}
const leafG = (() => { const g = new T.IcosahedronGeometry(1, 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + .13 * Math.sin(x * 5 + y * 3) * Math.cos(z * 5 - y * 2) + .05 * Math.sin(x * 13 + z * 11); p.setXYZ(i, x * k, y * k, z * k); } g.computeVertexNormals(); return g; })();
const greens = ['#41682c', '#4d7832', '#355a2a', '#628238'].map(c => mk(c, .95)), sway = [], bark = mk('#5d4634', .95);
function tree(x, z, h, k) { const g = new T.Group(); g.position.set(x, 0, z); scene.add(g); put3(cy(.09 * h / 4, .17 * h / 4, h * .6, 10), bark, 0, h * .3, 0, g); const c = new T.Group(); c.position.y = h * .55; g.add(c); for (let i = 0; i < 6; i++) { const a = i * 2.4 + k, r = i ? h * .17 : 0, s = h * (.25 - .018 * i); const o = put3(leafG, greens[(i + k) % 4], Math.cos(a) * r, h * .1 + (i % 3) * h * .12, Math.sin(a) * r, c); o.scale.set(s, s * .9, s); o.rotation.y = a; } sway.push({ c, k: k * 1.7 + x }); }
[[-8.6, -4.5, 5.6, 1], [-11, -9, 7.4, 2], [-7.2, -12.5, 8.2, 0], [9.6, -5.2, 5.2, 3], [12.5, -10, 7.6, 1], [-13.5, -3, 6, 2], [14, -3.5, 6.2, 0], [-16, -12, 8, 3], [17, -12, 8, 2], [6, -19, 9, 1], [-3, -20, 9.5, 0]].forEach(a => tree(...a));
// loose leaves over every crown and hedge, so nothing reads as a smooth ball
const leafS = new T.CircleGeometry(.11, 5), leafM = mk('#c9d8b8', 1, { side: T.DoubleSide, envMapIntensity: .25 }); leafS.scale(1, 1.5, 1);
function leaves(parent, list, per) { const im = new T.InstancedMesh(leafS, leafM, list.length * per), o = new T.Object3D(), c = new T.Color(), v = new T.Vector3(); let n = 0; for (const b of list) for (let i = 0; i < per; i++) { const a = rnd() * 6.283, u = rnd() * 1.75 - .75; v.set(Math.cos(a) * Math.sqrt(Math.max(0, 1 - u * u)), u, Math.sin(a) * Math.sqrt(Math.max(0, 1 - u * u))); o.position.copy(b.position).add(v.clone().multiply(b.scale).multiplyScalar(1 + rnd() * .09)); o.lookAt(o.position.clone().add(v)); o.rotateX((rnd() - .5) * 1.5); o.rotateY((rnd() - .5) * 1.5); o.rotateZ(rnd() * 6); o.scale.setScalar((.7 + rnd() * .8) * Math.min(1.5, .55 + b.scale.x * .55)); o.updateMatrix(); im.setMatrixAt(n, o.matrix); im.setColorAt(n++, c.setHSL(.23 + rnd() * .07, .42 + rnd() * .2, .2 + rnd() * .2)); } im.castShadow = im.receiveShadow = true; im.frustumCulled = false; parent.add(im); }
sway.forEach(s => leaves(s.c, [...s.c.children], 420));
const bushes = [];
// hedges, border and pots
for (const [x, z, w, d] of [[-10.5, -7, 7.6, .9], [11, -7.4, 6.6, .9], [-14.4, 0, .9, 13], [15, 0, .9, 13]]) { const n = Math.max(3, Math.round(Math.max(w, d) / .75)); for (let i = 0; i < n; i++) { const q = (i + .5) / n - .5, o = put3(leafG, greens[i % 3], x + (w > d ? q * w : 0), .85, z + (d > w ? q * d : 0)); o.scale.set(.68, .98, .68); o.rotation.y = i * 1.3; bushes.push(o); } }
const petals = ['#8f6fc9', '#b794e0', '#f3f0ff', '#e889a8'].map(c => mk(c, .8)), stemG = cy(.008, .012, .5, 5), flowG = new T.CapsuleGeometry(.03, .11, 4, 8);
for (let i = 0; i < 150; i++) { const s = i % 2 ? 1 : -1, x = s * (5.6 + rnd() * 1.2) + (s > 0 ? .3 : -.3), z = -4.6 + rnd() * 4.4, h = .35 + rnd() * .3; const a = put3(stemG, greens[2], x, h / 2, z, scene, false); a.scale.y = h * 2; const f = put3(flowG, petals[(i * 7) % 4], x, h + .05, z); f.rotation.z = (rnd() - .5) * .3; }
for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const o = put3(leafG, greens[(i + 1) % 4], s * (6.2 + (i % 2) * .5), .16, -4.4 + i * .8); o.scale.set(.42, .26, .45); bushes.push(o); }
leaves(scene, bushes, 170);
for (let i = 0; i < 7; i++) { const o = put3(cy(.34, .36, .05, 7), mk('#b9b3a6', .95), .5 + Math.sin(i * .9) * .25, .012, 3.6 + i * .95); o.rotation.y = i; o.scale.z = .75; }
// grass blades, left out where the terrace lies
const bladeG = new T.ConeGeometry(.018, .15, 3).translate(0, .07, 0), NB = 9000, blades = new T.InstancedMesh(bladeG, mk('#fff', .9), NB), BP = []; blades.receiveShadow = true; blades.frustumCulled = false; scene.add(blades);
for (let i = 0; i < NB; i++) { const a = rnd() * 6.283, r = 2.2 + Math.sqrt(rnd()) * 11; BP.push([Math.cos(a) * r, Math.sin(a) * r, rnd() * 6, .7 + rnd() * .9, (rnd() - .5) * .7]); blades.setColorAt(i, new T.Color().setHSL(.235 + rnd() * .05, .4 + rnd() * .15, .2 + rnd() * .13)); }
const ob = new T.Object3D(); let mown = ''; function mow(w, d) { const k = w.toFixed(2) + d.toFixed(2); if (k === mown) return; mown = k; BP.forEach((b, i) => { const off = Math.abs(b[0]) < w / 2 + .34 && Math.abs(b[1]) < d / 2 + .34; ob.position.set(b[0], 0, b[1]); ob.rotation.set(b[4], b[2], b[4] * .6); ob.scale.setScalar(off ? 0 : b[3]); ob.updateMatrix(); blades.setMatrixAt(i, ob.matrix); }); blades.instanceMatrix.needsUpdate = true; }
/* ---------- life under the roof ---------- */
const life = new T.Group(); scene.add(life); const people = [], cloth = ['#e4572e', '#2e6e8e', '#f2c14e', '#e9e4d8'].map(c => mk(c, .85)), skins = ['#e8b18d', '#8d5a3c', '#f0c3a2'].map(c => mk(c, .65)), hairs = ['#3a2418', '#16110f', '#c98d3f'].map(c => mk(c, .9)), jeans = mk('#34435a', .9);
const torso = new T.LatheGeometry([[0, 0], [.13, .01], [.14, .1], [.12, .24], [.155, .4], [.14, .46], [.05, .52], [.045, .57], [0, .57]].map(p => new T.Vector2(...p)), 24), limbA = new T.CapsuleGeometry(.04, .2, 4, 10).translate(0, -.12, 0), limbB = new T.CapsuleGeometry(.033, .18, 4, 10).translate(0, -.11, 0), thigh = new T.CapsuleGeometry(.064, .3, 4, 12).rotateX(Math.PI / 2), shin = new T.CapsuleGeometry(.047, .28, 4, 12);
function person(k, x, z, ry) {
  const g = new T.Group(); g.position.set(x, .53, z); g.rotation.y = ry; life.add(g); const t = put3(torso, cloth[k], 0, 0, 0, g); t.scale.z = .82; const hd = new T.Group(); hd.position.y = .67; g.add(hd);
  put3(new T.SphereGeometry(.118, 24, 18), skins[k % 3], 0, 0, 0, hd); const h = put3(new T.SphereGeometry(.128, 24, 16, 0, 7, 0, 1.75), hairs[k % 3], 0, .012, -.014, hd); h.rotation.x = -.5;
  if (k === 1) put3(new T.SphereGeometry(.06, 14, 10), hairs[k % 3], 0, .12, -.1, hd); if (k === 2) { const p = put3(new T.CapsuleGeometry(.045, .16, 5, 12), hairs[2], 0, -.09, -.12, hd); p.rotation.x = .2; }
  for (const s of [-1, 1]) { const e = put3(new T.SphereGeometry(.013, 8, 6), mk('#15110f', .2), s * .04, .01, .108, hd, false); e.scale.y = 1.3; put3(thigh, jeans, s * .08, .04, .2, g); put3(shin, jeans, s * .08, -.2, .4, g); const f = put3(new T.SphereGeometry(.055, 12, 8), white, s * .08, -.43, .44, g); f.scale.set(.85, .6, 1.6); }
  put3(new T.SphereGeometry(.017, 8, 6), skins[k % 3], 0, -.012, .12, hd, false);
  const arms = [1, -1].map(s => { const u = new T.Group(), l = new T.Group(); u.position.set(s * .165, .41, 0); l.position.y = -.25; u.add(l); g.add(u); put3(limbA, cloth[k], 0, 0, 0, u); put3(limbB, skins[k % 3], 0, 0, 0, l); put3(new T.SphereGeometry(.042, 12, 8), skins[k % 3], 0, -.24, 0, l); u.rotation.set(-.62, 0, s * .12); l.rotation.x = -.95; return { u, l, s }; });
  const gl = put3(new T.LatheGeometry([[0, 0], [.035, 0], [.006, .01], [.006, .08], [.04, .12], [.032, .19]].map(p => new T.Vector2(...p)), 14), mk('#fff', .05, { transparent: true, opacity: .45 }), 0, -.3, .03, arms[0].l, false); gl.rotation.x = 1.5;
  people.push({ g, hd, arms, k });
}
person(0, -.45, -.84, 0); person(1, .42, -.84, 0); person(2, .05, .63, Math.PI);
{ // table, lamps, planter, barbecue
  const plate = mk('#f2efe6', .3), T0 = -.1; for (const [x, z] of [[-.45, -.32], [.42, -.32], [.05, .14]]) { put3(cy(.13, .1, .02, 28), plate, x, .825, T0 + z + .02, life); const f = put3(new T.SphereGeometry(.05, 12, 8), cloth[0], x, .845, T0 + z + .02, life); f.scale.y = .5; const l = put3(new T.SphereGeometry(.05, 10, 7), greens[1], x + .05, .845, T0 + z, life); l.scale.y = .4; }
  put3(cy(.15, .09, .09, 28), mk('#2e6e8e', .3), -.02, .86, T0, life); for (let i = 0; i < 5; i++) put3(new T.SphereGeometry(.045, 12, 9), mk(['#f2c14e', '#e4572e'][i % 2], .5), -.02 + Math.cos(i * 1.3) * .07, .92, T0 + Math.sin(i * 1.3) * .07, life);
  put3(cy(.035, .045, .24, 16), mk('#23492f', .1), -.62, .93, T0 + .06, life); put3(cy(.014, .02, .1, 12), mk('#23492f', .1), -.62, 1.09, T0 + .06, life);
  put3(cy(.05, .05, .1, 16), mk('#fff', .1, { transparent: true, opacity: .5 }), .62, .86, T0 + .05, life); put3(new T.SphereGeometry(.018, 8, 6), bulbM, .62, .88, T0 + .05, life, false);
}
const grill = new T.Group(); scene.add(grill); { const g = mk('#22402f', .3, { envMapIntensity: 1.4 }), b = mk('#1d1f20', .6); const o = put3(new T.SphereGeometry(.34, 32, 24), g, 0, .82, 0, grill); o.scale.y = 1.12; put3(cy(.345, .345, .05, 32), b, 0, .86, 0, grill); put3(cy(.06, .07, .12), b, 0, 1.24, 0, grill); for (let i = 0; i < 3; i++) { const l = put3(cy(.02, .02, .62, 8), b, Math.cos(i * 2.09) * .22, .28, Math.sin(i * 2.09) * .22, grill); l.rotation.set(Math.sin(i * 2.09) * .22, 0, -Math.cos(i * 2.09) * -.22); } const hn = put3(cy(.018, .018, .34, 10), mk('#a8693a'), 0, .98, .39, grill); hn.rotation.z = Math.PI / 2; }
const smoke = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,.6)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); const t = new T.CanvasTexture(c); return [...Array(7)].map((_, i) => { const s = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0 })); s.userData.o = i / 7; grill.add(s); return s; }); })();
const glowT = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,205,130,.85)'); q.addColorStop(.3, 'rgba(255,165,80,.25)'); q.addColorStop(1, 'rgba(255,130,50,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; })(), glowM = new T.SpriteMaterial({ map: glowT, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 });
const lampL = [-.9, .9].map(x => { const l = new T.PointLight('#ffb867', 0, 11, 1.7); l.position.x = x; scene.add(l); return l; }); lampL[0].castShadow = true; lampL[0].shadow.mapSize.set(1024, 1024); lampL[0].shadow.bias = -.003; lampL[0].shadow.radius = 5;
const porch = new T.PointLight('#ffb867', 0, 12, 1.6); porch.position.set(2.8, 2.2, -10.2); scene.add(porch);
// rain: every drop stops at the roof, so it stays dry underneath
const NR = 1500, drops = [...Array(NR)].map(() => ({ x: (rnd() - .5) * 22, z: -9 + rnd() * 19, y: rnd() * 9, v: 11 + rnd() * 4 })), rainP = new Float32Array(NR * 6), rainG = new T.BufferGeometry(); rainG.setAttribute('position', new T.BufferAttribute(rainP, 3)); const rainM = new T.LineBasicMaterial({ color: '#f2f8ff', transparent: true, opacity: 0 }), rainO = new T.LineSegments(rainG, rainM); rainO.frustumCulled = false; rainO.visible = false; scene.add(rainO);
const splG = new T.RingGeometry(.02, .035, 10).rotateX(-Math.PI / 2), spl = new T.InstancedMesh(splG, new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .6 }), 160), SP = [...Array(160)].map(() => ({ t: 9, x: 0, y: -5, z: 0 })); let spi = 0; spl.frustumCulled = false; scene.add(spl);
// Box whose texture follows real size, with the grain along the longest side.
function box(x, y, z, mat, parent = house) {
  const g = new T.BoxGeometry(x, y, z), uv = g.attributes.uv, faces = [[z, y], [z, y], [x, z], [x, z], [x, y], [x, y]];
  const long = Math.max(x, y, z), shift = (x * 3.7 + y * 1.3 + z * 2.9) % 1;
  faces.forEach(([a, b], f) => { for (let i = f * 4; i < f * 4 + 4; i++) { const u = uv.getX(i) * a, v = uv.getY(i) * b; a === long && b !== long ? uv.setXY(i, v + shift, u) : uv.setXY(i, u + shift, v); } });
  const m = new T.Mesh(g, mat); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}
const put = (m, x, y, z) => (m.position.set(x, y, z), m);
function sloped(x, thick, z0, y0, z1, y1, mat, atX) { // bar between two points in the side view
  const m = box(x, thick, Math.hypot(z1 - z0, y1 - y0), mat); m.rotation.x = -Math.atan2(y1 - y0, z1 - z0); return put(m, atX, (y0 + y1) / 2, (z0 + z1) / 2);
}
function wall(kind, pts, grow, place) { // pts: outline in the wall's own plane
  if (kind === 'open') return;
  const g = new T.Group(), sh = new T.Shape(pts.map(p => new T.Vector2(...p)));
  const m = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: kind === 'glas' ? .012 : .028, bevelEnabled: false }), kind === 'glas' ? glassMat : wallMat);
  m.castShadow = kind === 'hout'; m.receiveShadow = true; g.add(m);
  if (kind === 'glas') {
    const x0 = Math.min(...pts.map(p => p[0])), x1 = Math.max(...pts.map(p => p[0])), n = Math.max(2, Math.round((x1 - x0) / 1));
    const top = x => { let y = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if (a[0] !== b[0] && x >= Math.min(a[0], b[0]) - 1e-6 && x <= Math.max(a[0], b[0]) + 1e-6) y = Math.max(y, a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])); } return y; };
    for (let i = 0; i <= n; i++) { const x = x0 + .02 + (x1 - x0 - .04) * i / n, h = top(x); put(box(.035, h, .05, frameMat, g), x, h / 2, .01); }
    put(box(x1 - x0, .05, .05, frameMat, g), (x0 + x1) / 2, .025, .01);
  }
  g.scale.y = Math.max(.001, grow); place(g); house.add(g);
}
function build(c, grow) {
  house.traverse(o => { if (o.geometry && !o.isSprite && !keep.has(o.geometry)) o.geometry.dispose(); }); house.clear();
  const { w, d } = c, H = heights(c), X = w / 2 - POST / 2, Z = d / 2 - POST / 2, n = bays(w);
  const floor = put(box(w + .6, .06, d + .6, tileMat), 0, .03, 0); { const uv = floor.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / .6, uv.getY(i) / .6); }
  for (let i = 0; i <= n; i++) for (const [z, y] of [[Z, H.f], [-Z, H.b]]) put(box(POST, y - BEAM, POST, beamMat), -X + 2 * X * i / n, (y - BEAM) / 2, z);
  put(box(w, BEAM, .12, beamMat), 0, H.f - BEAM / 2, Z); put(box(w, BEAM, .12, beamMat), 0, H.b - BEAM / 2, -Z);
  // braces, only on the front so the walls stay clean
  for (const s of [-1, 1]) { const b = box(.09, .85, .09, beamMat); b.rotation.z = s * Math.PI / 4; put(b, s * (X - .33), H.f - BEAM - .3, Z); }
  for (const s of [-1, 1]) if (c.roof !== 'schuin') put(box(.12, BEAM, d - .2, beamMat), s * X, H.b - BEAM / 2, 0);
  const R = .15, rn = Math.round(w / .6), t = slope[c.roof], y = z => c.roof === 'schuin' ? H.b + (z + d / 2) * t : c.roof === 'punt' ? H.m - Math.abs(z) * t : H.b;
  const e = d / 2 + OVER, W = w + OVER * 2, runs = c.roof === 'punt' ? [[-e, 0], [0, e]] : [[-e, e]];
  for (const [a, b] of runs) {
    const ya = y(a), yb = y(b);
    for (let i = 0; i <= rn; i++) sloped(.06, R, a + .03, ya + R / 2, b - .03, yb + R / 2, beamMat, -w / 2 + .04 + (w - .08) * i / rn);
    sloped(W, .025, a, ya + R + .0125, b, yb + R + .0125, wallMat, 0);
    sloped(W + .02, .05, a - .01, ya + R + .05, b + .01, yb + R + .05, roofMat, 0);
    for (const s of [-1, 1]) sloped(.03, R + .09, a, ya + R / 2 + .02, b, yb + R / 2 + .02, beamMat, s * W / 2);
  }
  for (const z of [-e, e]) put(box(W + .03, R + .1, .03, beamMat), 0, y(z) + R / 2 + .02, z);
  if (c.roof === 'punt') { put(box(w, .2, .1, beamMat), 0, H.m - .08, 0); put(box(W + .02, .05, .22, roofMat), 0, H.m + R + .085, 0); }
  const in_ = d / 2 - POST, lo = .06, sideTop = y;
  const side = [[-in_, lo], [in_, lo], [in_, sideTop(in_)], ...(c.roof === 'punt' ? [[0, H.m]] : []), [-in_, sideTop(-in_)]];
  wall(c.left, side.map(([z, v]) => [-z, v]), grow.left, g => { g.rotation.y = Math.PI / 2; g.position.x = -X - .014; });
  wall(c.right, side.map(([z, v]) => [-z, v]), grow.right, g => { g.rotation.y = Math.PI / 2; g.position.x = X - .014; });
  wall(c.back, [[-w / 2 + POST, lo], [w / 2 - POST, lo], [w / 2 - POST, H.b - BEAM], [-w / 2 + POST, H.b - BEAM]], grow.back, g => { g.position.z = -Z - .014; });
  // a string of lights along the front beam, and two lamps above the table
  const nb = Math.round(w / .55); for (let i = 0; i <= nb; i++) { const q = i / nb, x = -X + 2 * X * q, sag = Math.sin(q * Math.PI * Math.max(2, n * 2)) ** 2 * .14, yy = H.f - BEAM - .03 - sag; const b = new T.Mesh(bulbG, bulbM); put(b, x, yy, Z + .1); house.add(b); const s = new T.Sprite(glowM); s.scale.setScalar(.6); put(s, x, yy, Z + .12); house.add(s); }
  { const p = []; for (let i = 0; i <= 90; i++) { const q = i / 90; p.push(new T.Vector3(-X + 2 * X * q, H.f - BEAM - .005 - Math.sin(q * Math.PI * Math.max(2, n * 2)) ** 2 * .14, Z + .1)); } const c = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(p), 120, .007, 5), frameMat); house.add(c); }
  const roofAt = c.roof === 'punt' ? H.m + .1 : c.roof === 'schuin' ? H.b + (d / 2 - .1) * t + .1 : H.b + .1, ly = Math.min(1.95, roofAt - .35);
  for (const s of [-1, 1]) { const k = new T.Mesh(shadeG, shadeM); k.castShadow = false; put(k, s * .42, ly, -.1); house.add(k); const wi = new T.Mesh(wireG, frameMat); wi.scale.y = roofAt - ly - .08; put(wi, s * .42, ly + .08 + wi.scale.y / 2, -.1); house.add(wi); const b = new T.Mesh(bulbG, bulbM); b.scale.setScalar(1.7); put(b, s * .42, ly - .02, -.1); house.add(b); const g = new T.Sprite(glowM); g.scale.setScalar(1.3); put(g, s * .42, ly - .05, -.1); house.add(g); lampL[s < 0 ? 0 : 1].position.set(s * .42, ly - .14, -.1); }
  grill.position.set(-w / 2 - .95, 0, d / 2 - .5); mow(w, d);
}
const bulbG = new T.SphereGeometry(.035, 14, 10), shadeG = new T.CylinderGeometry(.05, .19, .16, 32, 1, true), wireG = new T.CylinderGeometry(.006, .006, 1, 6), shadeM = new T.MeshStandardMaterial({ color: '#23492f', roughness: .35, side: T.DoubleSide });
const keep = new Set([bulbG, shadeG, wireG]);
put(box(1.8, .05, .8, beamMat, life), 0, .79, -.1);
for (const s of [-1, 1]) { put(box(.08, .72, .6, beamMat, life), s * .7, .42, -.1); put(box(1.7, .05, .3, beamMat, life), 0, .5, -.1 + s * .72); for (const q of [-1, 1]) put(box(.06, .44, .26, beamMat, life), q * .65, .27, -.1 + s * .72); }

/* ---------- camera and animation ---------- */
let yaw = .62, pitch = .18, zoom = 1, dirty = true;
const cur = { w: state.w / 100, d: state.d / 100, h: state.h / 100 }, grow = { left: 1, back: 1, right: 1 };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
function look() {
  const r = Math.hypot(cur.w + .5, cur.d + .5, cur.h * 1.25) / 2, v = T.MathUtils.degToRad(cam.fov / 2), u = Math.atan(Math.tan(v) * cam.aspect);
  const D = r / Math.sin(Math.min(u, v)) * .92 * zoom, cy = cur.h * .6;
  cam.position.set(Math.sin(yaw) * Math.cos(pitch) * D, cy + Math.sin(pitch) * D, Math.cos(yaw) * Math.cos(pitch) * D); cam.lookAt(0, cy, 0);
}
let last = 0, clock = 0, intro = calm ? 99 : 0, parts = null; const ease = x => 1 - (1 - x) ** 3, hop = x => { const c = 1.25, y = x - 1; return 1 + (c + 1) * y * y * y + c * y * y; };
// the opening: the kit comes down piece by piece, posts first and the roof last
function raise(dt) {
  if (!parts) { parts = [...house.children].filter(o => !o.isSprite).map((o, i) => ({ o, p: o.position.clone(), r: o.rotation.clone(), i })); parts.sort((a, b) => a.p.y - b.p.y || a.p.x - b.p.x); parts.forEach((q, n) => { q.t = .25 + n / parts.length * 2.1; }); life.children.forEach((o, n) => { o.userData.y = o.position.y; o.userData.t = 2.3 + n * .018; }); grill.scale.setScalar(.001); }
  intro += dt; for (const q of parts) { const e = Math.min(1, Math.max(0, (intro - q.t) / .6)), k = 1 - hop(e); q.o.visible = e > 0; q.o.position.set(q.p.x + Math.sin(q.i * 2.1) * k * 1.6, q.p.y + k * 4.2, q.p.z + Math.cos(q.i * 1.7) * k * 1.6); q.o.rotation.set(q.r.x + k * .5 * Math.sin(q.i), q.r.y + k * .7, q.r.z + k * .4 * Math.cos(q.i)); }
  life.children.forEach(o => { const e = Math.min(1, Math.max(0, (intro - o.userData.t) / .45)); o.visible = e > 0; o.position.y = o.userData.y + (1 - hop(e)) * 1.4; }); grill.scale.setScalar(Math.max(.001, hop(Math.min(1, Math.max(0, (intro - 2.9) / .4)))));
  const c = ease(Math.min(1, intro / 3.6)); yaw = -.75 + 1.37 * c; zoom = 1.45 - .45 * c; pitch = .42 - .24 * c;
  if (intro > 3.9) { intro = 99; parts = null; rebuild = true; }
}
function weather(dt, k) {
  const m = MOOD[mood]; for (const c of ['top', 'low', 'sunC', 'sky']) now[c].lerp(m[c], k); for (const c of ['sunI', 'hemi', 'lamp', 'rain', 'env', 'fogN', 'win', 'disc']) now[c] += (m[c] - now[c]) * k; m.pos.forEach((v, i) => { now.pos[i] += (v - now.pos[i]) * k; });
  sun.position.set(...now.pos); sun.intensity = now.sunI; sun.color.copy(now.sunC); hemi.intensity = now.hemi; hemi.color.copy(now.sky); scene.fog.color.copy(now.low); scene.fog.near = now.fogN; scene.environmentIntensity = now.env; skyM.uniforms.s.value.copy(sun.position); skyM.uniforms.k.value = now.disc; skyM.uniforms.n.value = Math.max(0, now.win - now.rain * 1.5);
  const f = now.lamp; bulbM.emissiveIntensity = f * 4; glowM.opacity = f * .8; lampL.forEach(l => { l.intensity = f * 9; }); porch.intensity = f * 7; winM.emissiveIntensity = now.win * 1.15;
  for (const t of [tileMat, roofMat]) t.roughness = .92 - now.rain * .62;
  rainO.visible = now.rain > .03; rainM.opacity = now.rain * .5; if (rainO.visible) {
    const H = heights({ w: cur.w, d: cur.d, h: cur.h, roof: state.roof }), ew = cur.w / 2 + OVER, ed = cur.d / 2 + OVER, tt = slope[state.roof];
    drops.forEach((o, i) => { o.y -= o.v * dt; o.x -= dt * .8; let fl = 0; if (Math.abs(o.x) < ew && Math.abs(o.z) < ed) fl = (state.roof === 'punt' ? H.m - Math.abs(o.z) * tt : state.roof === 'schuin' ? H.b + (o.z + cur.d / 2) * tt : H.b) + .24;
      if (o.y < fl) { const s = SP[spi++ % 160]; s.t = 0; s.x = o.x; s.y = fl + .02; s.z = o.z; o.y = 8 + Math.random() * 1.5; o.x = (Math.random() - .5) * 22; } const j = i * 6; rainP[j] = o.x; rainP[j + 1] = o.y; rainP[j + 2] = o.z; rainP[j + 3] = o.x + .018; rainP[j + 4] = o.y + .3; rainP[j + 5] = o.z; }); rainG.attributes.position.needsUpdate = true; }
  spl.visible = rainO.visible; if (spl.visible) { SP.forEach((s, i) => { s.t += dt; const q = s.t / .28; ob.rotation.set(0, 0, 0); ob.position.set(s.x, s.y, s.z); ob.scale.setScalar(q < 1 ? .5 + q * 2.4 : 0); ob.updateMatrix(); spl.setMatrixAt(i, ob.matrix); }); spl.instanceMatrix.needsUpdate = true; }
}
function living(t, dt) {
  sway.forEach(s => { s.c.rotation.z = Math.sin(t * .8 + s.k) * .018; s.c.rotation.x = Math.cos(t * .63 + s.k) * .014; });
  people.forEach(({ hd, arms, k }) => { const q = (t + k * 3.1) % 11, sip = q < 2.4 ? Math.sin(q / 2.4 * Math.PI) ** .7 : 0, talk = q > 5 && q < 8 ? 1 : 0; arms[0].u.rotation.x = -.62 - sip * .38; arms[0].l.rotation.x = -.95 - sip * 1.25; arms[0].u.rotation.z = .12 - sip * .3; arms[1].u.rotation.x = -.62 - talk * (.25 + Math.sin(t * 4 + k) * .12); arms[1].l.rotation.x = -.95 - talk * .3; hd.rotation.y = Math.sin(t * .5 + k * 2) * .4; hd.rotation.x = -sip * .2 + Math.sin(t * 1.3 + k) * .04 + talk * Math.sin(t * 6) * .03; });
  smoke.forEach((s, i) => { const q = (t * .16 + s.userData.o) % 1; s.position.set(Math.sin(q * 4 + i) * .1 - q * .35, 1.3 + q * 1.5, 0); s.scale.setScalar(.12 + q * .6); s.material.opacity = Math.sin(q * Math.PI) * .2 * (intro > 90 ? 1 : 0); });
}
function tick(ts) {
  requestAnimationFrame(tick);
  const dt = Math.min(.05, (ts - last) / 1000 || .016); last = ts; clock += dt; let moving = false; const k = calm ? 1 : 1 - Math.exp(-dt * 12);
  if (document.body.classList.contains('two')) return;
  for (const key of ['w', 'd', 'h']) { const g = state[key] / 100 - cur[key]; if (g) { cur[key] = Math.abs(g) < .002 ? state[key] / 100 : cur[key] + g * k; moving = true; } }
  for (const key in grow) if (grow[key] < 1) { grow[key] = calm || grow[key] > .995 ? 1 : grow[key] + (1 - grow[key]) * k; moving = true; }
  beamMat.color.lerp(C3(TINT[state.tint]), k); wallMat.color.copy(beamMat.color);
  if (moving || rebuild) { build({ ...state, ...cur }, grow); rebuild = false; if (parts) { parts = null; intro = 99; life.children.forEach(o => { o.visible = true; o.position.y = o.userData.y; }); grill.scale.setScalar(1); } }
  if (intro < 90) raise(dt);
  weather(dt, calm ? 1 : 1 - Math.exp(-dt * 2.2)); if (!calm) living(clock, dt);
  look(); gl.render(scene, cam);
}
if (location.hash.includes('test')) window.__z = { gl, scene, cam, state, set(y, p, z) { yaw = y; pitch = p; zoom = z; } };
let rebuild = true;
new ResizeObserver(() => { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); dirty = true; }).observe(stage);
const touch = new Map(); let pinch = 0; const el = gl.domElement;
el.addEventListener('pointerdown', e => { el.setPointerCapture(e.pointerId); touch.set(e.pointerId, e); pinch = 0; });
el.addEventListener('pointermove', e => {
  const p = touch.get(e.pointerId); if (!p) return;
  if (touch.size === 1) { intro = Math.max(intro, parts ? 3.95 : 99); yaw = Math.min(1.3, Math.max(-1.3, yaw - (e.clientX - p.clientX) * .006)); pitch = Math.min(1.2, Math.max(.03, pitch + (e.clientY - p.clientY) * .005)); }
  touch.set(e.pointerId, e);
  if (touch.size === 2) { const [a, b] = [...touch.values()], D = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pinch) setZoom(zoom * pinch / D); pinch = D; }
  dirty = true;
});
for (const t of ['pointerup', 'pointercancel']) el.addEventListener(t, e => { touch.delete(e.pointerId); pinch = 0; });
const setZoom = z => { zoom = Math.min(1.5, Math.max(.35, z)); dirty = true; };
el.addEventListener('wheel', e => { e.preventDefault(); setZoom(zoom * Math.exp(e.deltaY * .001)); }, { passive: false });

/* ---------- drawing: floor plan and front view, in centimetres ---------- */
function drawing() {
  const { w, d, h, roof } = state, H = heights({ w: w / 100, d: d / 100, h: h / 100, roof }), P = 15, n = bays(w / 100), top = Math.round(H.m * 100), f = Math.round(H.f * 100);
  const peak = Math.max(top, f) + 25, FS = innerWidth < 800 ? 38 : 26, W = w + 270, Hh = d + peak + 345;
  const line = (x1, y1, x2, y2, s = 2, c = '#23211e', dash = '') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${s}" stroke-dasharray="${dash}"/>`;
  const text = (x, y, t, rot = 0, a = 'middle', b = 400) => `<text x="${x}" y="${y}" font-size="${FS}" font-weight="${b}" text-anchor="${a}" fill="#23211e" ${rot ? `transform="rotate(${rot} ${x} ${y})"` : ''}>${t}</text>`;
  const dimH = (x1, x2, y, t) => line(x1, y, x2, y, 1.5) + line(x1, y - 9, x1, y + 9) + line(x2, y - 9, x2, y + 9) + text((x1 + x2) / 2, y + FS + 6, t);
  const dimV = (x, y1, y2, t) => line(x, y1, x, y2, 1.5) + line(x - 9, y1, x + 9, y1) + line(x - 9, y2, x + 9, y2) + text(x - 13, (y1 + y2) / 2, t, -90);
  const wallLine = (k, x1, y1, x2, y2) => k === 'open' ? line(x1, y1, x2, y2, 1.5, '#9a948a', '8 8') : line(x1, y1, x2, y2, k === 'hout' ? 7 : 3, k === 'hout' ? '#8a5229' : '#4f8a92');
  const posts = [...Array(n + 1)].map((_, i) => P / 2 + (w - P) * i / n), sq = (x, y) => `<rect x="${x - P / 2}" y="${y - P / 2}" width="${P}" height="${P}" fill="#23211e"/>`;
  const ov = OVER * 100, x0 = 120, y0 = 75;
  let s = `<g transform="translate(${x0} ${y0})">` + text(0, -44, 'Bovenaanzicht', 0, 'start', 600) +
    `<rect x="${-ov}" y="${-ov}" width="${w + 2 * ov}" height="${d + 2 * ov}" fill="none" stroke="#b5afa4" stroke-width="1.5" stroke-dasharray="14 8"/>` +
    wallLine(state.back, P, P / 2, w - P, P / 2) + wallLine(state.left, P / 2, P, P / 2, d - P) + wallLine(state.right, w - P / 2, P, w - P / 2, d - P) +
    posts.map(x => sq(x, P / 2) + sq(x, d - P / 2)).join('') + dimH(0, w, d + 48, w + ' cm') + dimV(-48, 0, d, d + ' cm') + '</g>';
  const fx = x0, base = y0 + d + 165 + peak;
  const Y = v => -v;
  s += `<g transform="translate(${fx} ${base})">` + text(0, Y(peak) - 20, 'Vooraanzicht', 0, 'start', 600) + line(-60, 0, w + 60, 0, 2.5) +
    posts.map(x => `<rect x="${x - P / 2}" y="${Y(f - 20)}" width="${P}" height="${f - 20}" fill="#fff" stroke="#23211e" stroke-width="2"/>`).join('') +
    `<rect x="0" y="${Y(f)}" width="${w}" height="20" fill="#fff" stroke="#23211e" stroke-width="2"/>` +
    `<rect x="${-ov}" y="${Y(f + 22 + (roof === 'punt' ? top - f : 0))}" width="${w + 2 * ov}" height="${22 + (roof === 'punt' ? top - f : 0)}" fill="#ece8e1" stroke="#23211e" stroke-width="2"/>` +
    dimH(0, w, 48, w + ' cm') + dimV(-48, Y(f), 0, f + ' cm') + (roof === 'punt' ? dimV(w + 92, Y(top + 22), 0, top + 22 + ' cm') : '') + '</g>';
  $('#plan').innerHTML = `<svg viewBox="0 0 ${W} ${Hh}" role="img" aria-label="Tekening: ${w} bij ${d} cm, voorzijde ${f} cm hoog" font-family="Segoe UI, system-ui, sans-serif">${s}</svg>`;
}

/* ---------- controls ---------- */
const ic = d => `<svg viewBox="0 0 44 28" aria-hidden="true">${d}</svg>`, L = 'fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"';
const ICON = { plat: `<path d="M5 9h34M9 9v16M35 9v16" ${L}/>`, schuin: `<path d="M5 12L39 5M9 11v14M35 6v19" ${L}/>`, punt: `<path d="M4 13L22 4l18 9M9 11v14M35 11v14" ${L}/>`, open: `<path d="M9 4v21M35 4v21" ${L}/>`, hout: `<path d="M9 4v21h26V4zM15.5 4v21M22 4v21M28.5 4v21" ${L}/>`, glas: `<path d="M9 4v21h26V4zM15 17l8-8M20 20l10-10" ${L}/>` };
for (const k of ['left', 'back', 'right']) $(`[data-key=${k}]`).innerHTML = ['open', 'hout', 'glas'].map(v => `<button type="button" data-v="${v}">${ic(ICON[v])}${v[0].toUpperCase() + v.slice(1)}</button>`).join('');
$$('[data-key=roof] button').forEach(b => b.insertAdjacentHTML('afterbegin', ic(ICON[b.dataset.v]))); $$('[data-key=tint] button').forEach(b => b.insertAdjacentHTML('afterbegin', `<i style="--c:${{ naturel: '#c88a52', grijs: '#96918a', zwart: '#35312d' }[b.dataset.v]}"></i>`));
$('#mood').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; mood = b.dataset.mood; $$('#mood button').forEach(x => x.setAttribute('aria-pressed', x === b)); });
let shown = price(state), anim;
function paint() {
  for (const k of ['w', 'd', 'h']) { $('#' + k).value = state[k]; $('#o' + k).textContent = state[k] + ' cm'; }
  $$('.seg[data-key]').forEach(s => [...s.children].forEach(b => b.setAttribute('aria-pressed', state[s.dataset.key] === b.dataset.v)));
  const goal = price(state), from = shown, t0 = performance.now(); cancelAnimationFrame(anim);
  (function step(t) { const q = calm ? 1 : Math.min(1, Math.max(0, (t - t0) / 260)); shown = from + (goal - from) * q; $('#price').textContent = '€ ' + Math.round(shown).toLocaleString('nl-NL'); if (q < 1) anim = requestAnimationFrame(step); })(t0);
  history.replaceState(null, '', '#' + new URLSearchParams(state)); drawing(); rebuild = true;
}
for (const k of ['w', 'd', 'h']) $('#' + k).addEventListener('input', e => { state[k] = +e.target.value; paint(); });
$$('.seg[data-key]').forEach(s => s.addEventListener('click', e => { const v = e.target.closest('button')?.dataset.v, k = s.dataset.key; if (!v || state[k] === v) return; state[k] = v; if (k in grow) grow[k] = .02; paint(); }));
$$('[data-view]').forEach(b => b.addEventListener('click', () => { document.body.classList.toggle('two', b.dataset.view === '2d'); $$('[data-view]').forEach(x => x.setAttribute('aria-pressed', x === b)); }));
$('#print').addEventListener('click', () => print());
addEventListener('resize', drawing);
paint(); requestAnimationFrame(tick);
