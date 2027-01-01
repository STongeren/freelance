// Het atelier en de film. Alles wat in de film gebeurt is een functie van de tijd t (seconden),
// zodat de draad onder in beeld hem vooruit en terug kan trekken. Na de film is hetzelfde beeld de paskamer.
import * as THREE from 'three';
import { maakPak, maakHemd, popVorm, popPunt, DIKTE, TAFEL, POP, sm } from './pak.js';
import { maakColbert } from './pak2.js';
import { weef, TEGEL, voeringDoek, knoopDoek, KNOOP_METAAL } from './weefsel.js';

export const DUUR = 18;
const PI = Math.PI, sat = x => x < 0 ? 0 : x > 1 ? 1 : x, lerp = (a, b, t) => a + (b - a) * t;
const zacht = t => t * t * t * (t * (6 * t - 15) + 10), V = (x, y, z) => new THREE.Vector3(x, y, z);
const Z0 = -1.3, ZL = 2.4, BREED = .9, ZB0 = -1.28, ZB1 = 1.17;           // de lap op de tafel en de weg van de rol
const pop = (x, y, z) => [POP[0] - z, y, POP[1] + x];

/* camerastanden van de film: tijd, plek, kijkpunt, hoek. Breed en smal scherm apart. */
const STAND = {
  breed: [[0, [.56, 1.5, 2.45], [0, .9, -.6], 30], [2.2, [.5, 1.47, 2.38], [0, .9, 0], 30], [4.3, [.4, 1.44, 2.3], [0, .92, .5], 30],
    [5.9, [-1.2, 1.85, 1.5], [.03, .9, -.12], 36], [8, [-1.14, 1.78, 1.36], [.03, .9, -.1], 36], [10.1, [-1.08, 1.74, 1.2], [.1, .9, -.08], 36], [11.8, [-.2, 1.75, 1.55], [1.7, 1.05, .3], 34],
    [13.4, pop(.5, 1.47, .6), pop(.185, 1.375, .03), 30], [15.9, pop(.56, 1.5, .62), pop(.16, 1.39, .02), 30], [17.5, pop(.45, 1.18, 2.35), pop(0, 1.12, 0), 30], [18, pop(.45, 1.18, 2.35), pop(0, 1.12, 0), 30]],
  smal: [[0, [.25, 1.75, 2.9], [0, .9, -.4], 40], [2.2, [.22, 1.72, 2.85], [0, .9, .1], 40], [4.3, [.18, 1.7, 2.8], [0, .92, .5], 40],
    [5.9, [0, 3.75, 2.1], [0, .9, -.05], 44], [8, [0, 3.7, 2], [0, .9, -.05], 44], [10.1, [.1, 3.5, 1.9], [.1, .9, -.05], 44], [10.9, [-.7, 2.7, 1.5], [2.2, 1.05, .4], 44], [11.8, [-1.25, 1.95, .85], [2.6, 1.12, .5], 42],
    [13.4, pop(.45, 1.47, .72), pop(.185, 1.375, .03), 34], [15.9, pop(.5, 1.5, .76), pop(.165, 1.39, .02), 34], [17.5, pop(.3, 1.2, 2.5), pop(0, 1.12, 0), 38], [18, pop(.3, 1.2, 2.5), pop(0, 1.12, 0), 38]],
};
/* standen in de paskamer, in de ruimte van de paspop: plek, kijkpunt */
const KIJK = {
  heel: [[.45, 1.18, 2.35], [0, 1.12, 0]], stof: [[.45, 1.18, 2.35], [0, 1.12, 0]], voering: [[-1.38, 1.22, 1.58], [.03, 1.14, .17]],
  knoop: [[.3, 1.1, 1.3], [0, 1.05, .1]], revers: [[.32, 1.4, 1.2], [0, 1.32, .08]], etiket: [[-.44, 1.2, .46], [.1, 1.166, .17]],
};
const MOMENT = { krijt: 5.2, knip: 8, weg: 9.4, vlucht: 10.2, rijg: 13.6, vouw: 15.7, knoop: 16.4, klaar: 17.5 };
const VOLG = [['rug', 0], ['voorR', .25], ['voorL', .5], ['mouwR', .75], ['mouwL', 1], ['kraag', 1], ['klepR', 1.02], ['klepL', 1.04], ['borstzak', 1.05]], VLIEG = 1.9, WISSEL = 13.15;

export function maakFilm(R, { smal = false, bin } = {}) {
  const S = new THREE.Scene(), ACHTER = new THREE.Color('#0f0e0d'); S.background = ACHTER; S.fog = new THREE.Fog(ACHTER, 5, 11);
  const C = new THREE.PerspectiveCamera(30, 1, .05, 30);
  const aniso = Math.min(8, R.capabilities.getMaxAnisotropy());

  /* weerschijn voor knopen, schaar en voering: een donkere kamer met één licht vlak */
  { const e = new THREE.Scene(), b = (c, k, w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); e.add(m); };
    b('#1f1f1f', .6, 20, 12, 20, 0, 0, 0); b('#f6f4f0', 7, 5, .2, 5, -2, 5.6, 1); b('#eef1f6', 2, .2, 4, 5, -9, 1, 0);
    const pm = new THREE.PMREMGenerator(R); S.environment = pm.fromScene(e, .04).texture; S.environmentIntensity = .4; pm.dispose(); }

  /* licht: één lamp die meeverhuist van de tafel naar de paspop */
  const hemi = new THREE.HemisphereLight('#ecebea', '#262524', .5); S.add(hemi);
  const lamp = new THREE.SpotLight('#ffffff', 1, 0, .5, .75, 2); lamp.castShadow = true; lamp.shadow.mapSize.set(2048, 2048); lamp.shadow.bias = -.0006; lamp.shadow.normalBias = .004; lamp.shadow.radius = 2.4; lamp.shadow.camera.near = .6; lamp.shadow.camera.far = 9;
  S.add(lamp, lamp.target);
  const rand = new THREE.DirectionalLight('#ffd9b0', .5), RA = V(1.2, 2.2, 4), RB = V(POP[0] + 2.4, 2.1, POP[1] + 1.9), RKL = [new THREE.Color('#ffd9b0'), new THREE.Color('#cfdcf2')]; // randlicht: warm boven de tafel, koel en zacht achter de paspop S.add(rand, rand.target);
  const LA = [V(-1.7, 1.8, -2.7), V(0, .9, 0), 80, .44], LB = [V(1.45, 2.8, -1.3), V(POP[0], 1.1, POP[1]), 42, .3];

  const std = (c, r = .8, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...o });
  const doekTex = (c, srgb = true) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const mesh = (g, m, schaduw = true, vangt = true) => { const x = new THREE.Mesh(g, m); x.castShadow = schaduw; x.receiveShadow = vangt; return x; };

  /* vloer en snijtafel */
  const tafelM = [];
  { const v = mesh(new THREE.PlaneGeometry(30, 30).rotateX(-PI / 2), std('#1b1917', .95, { envMapIntensity: .1 }), false); S.add(v);
    const c = document.createElement('canvas'); c.width = 256; c.height = 1024; const g = c.getContext('2d'); g.fillStyle = '#7b5c3d'; g.fillRect(0, 0, 256, 1024);
    let z = 7; const r = () => (z = z * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 260; i++) { g.strokeStyle = `rgba(${r() < .5 ? '40,24,12' : '190,150,105'},${.05 + r() * .13})`; g.lineWidth = .6 + r() * 2.2; const x = r() * 256; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + (r() - .5) * 14, 340, x + (r() - .5) * 14, 680, x + (r() - .5) * 10, 1024); g.stroke(); }
    for (const x of [64, 128, 192]) { g.fillStyle = 'rgba(30,18,8,.5)'; g.fillRect(x, 0, 1.4, 1024); }
    const hout = doekTex(c);
    const bladM = std('#c9b9a6', .86, { map: hout, envMapIntensity: .15 }), blad = mesh(new THREE.BoxGeometry(1.2, .05, 2.9), bladM); tafelM.push([bladM, new THREE.Color('#c9b9a6')]); blad.position.set(0, TAFEL - .025, 0); S.add(blad);
    const pg = new THREE.BoxGeometry(.07, TAFEL - .05, .07), poten = [];
    for (const [x, zz] of [[-.5, -1.35], [.5, -1.35], [-.5, 1.35], [.5, 1.35]]) poten.push(pg.clone().translate(x, (TAFEL - .05) / 2, zz));
    poten.push(new THREE.BoxGeometry(1.07, .09, .03).translate(0, TAFEL - .1, 1.35), new THREE.BoxGeometry(1.07, .09, .03).translate(0, TAFEL - .1, -1.35), new THREE.BoxGeometry(.03, .09, 2.7).translate(-.5, TAFEL - .1, 0), new THREE.BoxGeometry(.03, .09, 2.7).translate(.5, TAFEL - .1, 0));
    const onder = new THREE.BufferGeometry(), pp = [], nn = [], ii = []; let b = 0;
    for (const q of poten) { pp.push(...q.attributes.position.array); nn.push(...q.attributes.normal.array); for (const k of q.index.array) ii.push(k + b); b += q.attributes.position.count; }
    onder.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3)); onder.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); onder.setIndex(ii); const onderM = std('#3a2a1c', .7); tafelM.push([onderM, new THREE.Color('#3a2a1c')]); S.add(mesh(onder, onderM)); }

  /* een zachte lichtvlek op de achterwand, zodat een donker pak loskomt van het donker */
  const gloed = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = g.createRadialGradient(128, 128, 0, 128, 128, 128); for (const [p, a] of [[0, .5], [.25, .36], [.5, .17], [.75, .05], [1, 0]]) r.addColorStop(p, `rgba(255,255,255,${a})`); g.fillStyle = r; g.fillRect(0, 0, 256, 256);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 3.1), new THREE.MeshBasicMaterial({ color: '#4c4c4b', map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, fog: false, toneMapped: false })); m.rotation.y = -PI / 2; m.position.set(POP[0] + 2.6, 1.66, POP[1] - .1); m.renderOrder = -1; S.add(m); return m; })();

  /* ---------- stoffen ---------- */
  const stoffen = {}, stofTex = id => stoffen[id] ||= (w => ({ kaart: doekTex(w.kleur), bobbel: doekTex(w.hoogte, false), doek: w.kleur }))(weef(id));
  let nu = stofTex('flanel');
  /* een nieuwe stof trekt van boven naar beneden over het pak: twee kaarten, een grens op hoogte uWis en een plooi op de grens */
  function wisMat(m) {
    const u = m.userData.u = { uMapB: { value: m.map }, uWis: { value: 9 }, uBol: { value: 0 }, uKolA: { value: new THREE.Color(1, 1, 1) }, uKolB: { value: new THREE.Color(1, 1, 1) } };
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, u);
      sh.vertexShader = 'varying float vWy;uniform float uWis;uniform float uBol;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWy = position.y; transformed += normal * uBol * exp(-pow((position.y - uWis) / .03, 2.));');
      sh.fragmentShader = 'varying float vWy;uniform sampler2D uMapB;uniform float uWis;uniform vec3 uKolA;uniform vec3 uKolB;\n' + sh.fragmentShader.replace('#include <map_fragment>', 'float wk = smoothstep(uWis - .012, uWis + .012, vWy); diffuseColor.rgb *= mix(texture2D(map, vMapUv).rgb * uKolA, texture2D(uMapB, vMapUv).rgb * uKolB, wk);');
    };
    return m;
  }
    const STOF = { bumpScale: 1.6, roughness: .93, sheen: .24, sheenRoughness: .6, sheenColor: new THREE.Color('#8a8b8d'), envMapIntensity: .35 };
  const lapMat = new THREE.MeshPhysicalMaterial({ map: nu.kaart, bumpMap: nu.bobbel, ...STOF, side: THREE.DoubleSide });
  const stofMat = wisMat(new THREE.MeshPhysicalMaterial({ map: nu.kaart, bumpMap: nu.bobbel, ...STOF }));
  const voerTex = doekTex(voeringDoek());
  const voerMat = wisMat(new THREE.MeshPhysicalMaterial({ map: nu.kaart, roughness: .46, sheen: .3, sheenRoughness: .3, envMapIntensity: .9 }));
  const voerKleur = new THREE.Color('#6e1c2b');
  const etDoek = document.createElement('canvas'); etDoek.width = 512; etDoek.height = 282; const etTex = new THREE.CanvasTexture(etDoek); etTex.colorSpace = THREE.SRGBColorSpace; etTex.anisotropy = aniso;
  const etMat = std('#ffffff', .78, { map: etTex, envMapIntensity: .2 });

  /* ---------- het pak ---------- */
  const NIET = new THREE.MeshBasicMaterial({ visible: false });
  const pak = maakPak(), pakMesh = mesh(pak.geo, [stofMat, NIET, NIET]), pakBinnen = mesh(pak.geo, [NIET, voerMat, etMat], true, false); // de voering vangt geen slagschaduw: op een dubbele laag geeft die een rafelrand
  pakMesh.frustumCulled = pakBinnen.frustumCulled = false; S.add(pakMesh, pakBinnen);

  /* ---------- de lap op tafel, met plooien zolang de rol loopt ---------- */
  const NX = 18, NZ = 120, lapGeo = new THREE.PlaneGeometry(BREED, ZL, NX, NZ).rotateX(-PI / 2).translate(0, 0, Z0 + ZL / 2), lapPos = lapGeo.attributes.position, lapRust = lapPos.array.slice();
  { const u = lapGeo.attributes.uv; for (let k = 0; k < lapPos.count; k++) u.setXY(k, lapRust[k * 3] / TEGEL, lapRust[k * 3 + 2] / TEGEL); }
  const lap = mesh(lapGeo, lapMat, false); lap.frustumCulled = false; S.add(lap);
  const YLAP = TAFEL + DIKTE;
  /* de rol */
  const rol = new THREE.Group(); S.add(rol);
  { const g = new THREE.CylinderGeometry(1, 1, BREED + .012, 44, 1, true).rotateZ(PI / 2), u = g.attributes.uv; for (let k = 0; k < u.count; k++) u.setXY(k, u.getY(k) * BREED / TEGEL, u.getX(k) * 5);
    rol.add(mesh(g, lapMat));
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#4a4b4c'; x.fillRect(0, 0, 256, 256); x.strokeStyle = '#2b2b2c'; x.lineWidth = 1.6; x.beginPath(); for (let a = 0; a < 150; a += .05) { const r = 34 + a * .62; x.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } x.stroke();
    x.fillStyle = '#9a7c55'; x.beginPath(); x.arc(128, 128, 34, 0, 7); x.fill(); x.fillStyle = '#1a1512'; x.beginPath(); x.arc(128, 128, 25, 0, 7); x.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const eind = new THREE.CircleGeometry(1, 40), m = std('#ffffff', .9, { map: t });
    rol.userData.eind = m; for (const s of [1, -1]) { const e = mesh(eind, m, false); e.rotation.y = s * PI / 2; e.position.x = s * (BREED / 2 + .006); rol.add(e); } }
  const RK = .03, R0 = .085, rolStraal = p => Math.sqrt(RK * RK + (1 - p) * (R0 * R0 - RK * RK)), rolHoek = [0];
  for (let i = 1; i <= 240; i++) rolHoek.push(rolHoek[i - 1] + (ZB1 - ZB0) / 240 / rolStraal((i - .5) / 240));

  /* ---------- wat overblijft na het knippen: de lap met gaten ---------- */
  const omtrek = pak.omtrekken(), krijtG = new THREE.Group(); S.add(krijtG);
  const restGeo = new THREE.PlaneGeometry(BREED, ZL).rotateX(-PI / 2).translate(0, 0, Z0 + ZL / 2);
  { const p = restGeo.attributes.position, u = restGeo.attributes.uv, u1 = new Float32Array(p.count * 2); for (let k = 0; k < p.count; k++) { u.setXY(k, p.getX(k) / TEGEL, p.getZ(k) / TEGEL); u1[k * 2] = (p.getX(k) + BREED / 2) / BREED; u1[k * 2 + 1] = 1 - (p.getZ(k) - Z0) / ZL; } restGeo.setAttribute('uv1', new THREE.BufferAttribute(u1, 2)); }
  const gat = document.createElement('canvas'); gat.width = 768; gat.height = 2048;
  { const g = gat.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 768, 2048); g.fillStyle = '#000'; g.strokeStyle = '#fff'; g.lineWidth = 1.5;
    for (const o of omtrek) { g.beginPath(); o.punten.forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo']((x + BREED / 2) / BREED * 768, (z - Z0) / ZL * 2048)); g.closePath(); g.fill(); }
    for (const o of omtrek) if (!o.naam.startsWith('revers')) { g.beginPath(); o.punten.forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo']((x + BREED / 2) / BREED * 768, (z - Z0) / ZL * 2048)); g.closePath(); g.stroke(); } }
  const gatTex = new THREE.CanvasTexture(gat); gatTex.channel = 1; gatTex.anisotropy = aniso;
  const restMat = new THREE.MeshPhysicalMaterial({ map: nu.kaart, bumpMap: nu.bobbel, ...STOF, alphaMap: gatTex, alphaTest: .5, side: THREE.DoubleSide });
  const rest = mesh(restGeo, restMat, false); rest.position.y = YLAP + .00015; krijtG.add(rest);

  /* krijtlijnen: per patroondeel een smal lint dat met de tijd langer wordt */
  const krijtMat = new THREE.MeshBasicMaterial({ color: '#cfcabd', side: THREE.DoubleSide }), krijt = [];
  for (const o of omtrek) {
    const P = o.punten, pos = [], ix = [], lang = [0]; for (let k = 1; k < P.length; k++) lang.push(lang[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]));
    for (let k = 0; k < P.length; k++) { const a = P[Math.max(0, k - 1)], b = P[Math.min(P.length - 1, k + 1)]; let tx = b[0] - a[0], tz = b[1] - a[1]; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l; const w = .0027 * (1 + .3 * Math.sin(k * 1.7)); pos.push(P[k][0] - tz * w, 0, P[k][1] + tx * w, P[k][0] + tz * w, 0, P[k][1] - tx * w); if (k) { const q = k * 2; ix.push(q - 2, q - 1, q, q, q - 1, q + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); const nr = g.attributes.normal; for (let k = 0; k < nr.count; k++) nr.setXYZ(k, 0, 1, 0);
    const m = mesh(g, krijtMat, false, false); m.position.y = YLAP + .0006; m.frustumCulled = false; krijtG.add(m); krijt.push({ m, P, lang, n: P.length - 1, naam: o.naam });
  }
  const krijtVolg = ['voorL', 'reversL', 'voorR', 'reversR', 'rug', 'mouwL', 'mouwR', 'kraag', 'klepL', 'klepR', 'borstzak'].map(n => krijt.find(k => k.naam === n)).filter(Boolean);
  const krijtje = mesh(new THREE.CylinderGeometry(.03, .03, .007, 3).rotateX(.9).translate(0, .012, 0), std('#f4efe4', .95, { envMapIntensity: 0 })); S.add(krijtje);

  /* de schaar: twee helften om een schroef */
  const schaar = new THREE.Group(), helft = [];
  { const staal = new THREE.Color('#b9bcc0'), zwart = new THREE.Color('#141312');
    for (const s of [1, -1]) {
      const sh = new THREE.Shape(); sh.moveTo(-.015, -.011 * s); sh.lineTo(.17, .001 * s); sh.lineTo(.168, .004 * s); sh.lineTo(-.015, .009 * s); sh.closePath();
      const blad = new THREE.ExtrudeGeometry(sh, { depth: .0022, bevelEnabled: false }).rotateX(-PI / 2).translate(0, s > 0 ? 0 : .0023, 0);
      const arm = new THREE.BoxGeometry(.075, .005, .011).translate(-.05, .0025, -.012 * s).rotateY(-.18 * s), oog = new THREE.TorusGeometry(s > 0 ? .021 : .025, .0055, 8, 22).rotateX(PI / 2).scale(1.25, 1, 1).translate(-.11, .004, -.034 * s);
      const delen = [[blad, staal], [arm, zwart], [oog, zwart]], pp = [], nn = [], cc = [], ii = []; let b = 0;
      for (const [q0, kl] of delen) { const q = q0.index ? q0.toNonIndexed() : q0; q.computeVertexNormals(); pp.push(...q.attributes.position.array); nn.push(...q.attributes.normal.array); for (let k = 0; k < q.attributes.position.count; k++) { cc.push(kl.r, kl.g, kl.b); ii.push(b + k); } b += q.attributes.position.count; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3));
      const h = mesh(g, std('#ffffff', .34, { metalness: .85, vertexColors: true, envMapIntensity: 1.3 })); schaar.add(h); helft.push(h);
    }
    S.add(schaar); }
  const knipPad = (() => { const o = omtrek.find(x => x.naam === 'mouwR').punten, n = o.length, uit = []; let beste = 0; for (let k = 0; k < n; k++) if (o[k][0] + o[k][1] * .2 < o[beste][0] + o[beste][1] * .2) beste = k; for (let k = 0; k < 46; k++) uit.push(o[(beste + k) % n]); return uit; })();

  /* ---------- de paspop ---------- */
  const popG = new THREE.Group(); popG.position.set(POP[0], 0, POP[1]); popG.rotation.y = -PI / 2; S.add(popG);
  { const pv = popVorm(), linnen = weef('linnen'), lt = doekTex(linnen.kleur), lb = doekTex(linnen.hoogte, false);
    popG.add(mesh(pv.romp, std('#ffffff', .95, { map: lt, bumpMap: lb, bumpScale: 1.2, envMapIntensity: .2 })));
    const houtM = std('#5a3d27', .45, { envMapIntensity: .6 }), ijzer = std('#2a2826', .5, { metalness: .7, envMapIntensity: .8 });
    const pr = [[0, 0], [.058, 0], [.061, .004], [.061, .011], [.056, .015], [.02, .016], [.014, .022], [.017, .03], [.014, .038], [0, .04]].map(([x, y]) => new THREE.Vector2(x, y));
    const dop = mesh(new THREE.LatheGeometry(pr, 32), houtM); dop.position.y = pv.halsTop - .002; popG.add(dop);
    const bodem = mesh(new THREE.CylinderGeometry(.17, .17, .012, 40).scale(1, 1, .66), houtM); bodem.position.y = pv.onder - .004; popG.add(bodem);
    const paal = mesh(new THREE.CylinderGeometry(.016, .016, pv.onder - .04, 16), ijzer); paal.position.y = (pv.onder + .04) / 2; popG.add(paal);
    const vp = [[0, 0], [.2, 0], [.205, .008], [.19, .022], [.09, .034], [.04, .05], [.03, .075], [0, .075]].map(([x, y]) => new THREE.Vector2(x, y));
    popG.add(mesh(new THREE.LatheGeometry(vp, 40), houtM)); }

  /* ---------- het gedragen colbert uit een stuk, en het overhemd met das ---------- */
  const col = maakColbert(bin), colG = new THREE.Group(); popG.add(colG);
  const colStof = mesh(col.geo, stofMat), colVoer = mesh(col.binnen, voerMat, true, false), colDelen = mesh(col.delen, stofMat), colEt = mesh(col.etiket, etMat, false, false); { const s = mesh(col.schaduw, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), false, false); s.frustumCulled = false; colDelen.add(s); }
  for (const x of [colStof, colVoer, colDelen, colEt]) { x.frustumCulled = false; colG.add(x); }
  const hg = maakHemd(), hemdMat = std('#dcdbd6', .85, { side: THREE.DoubleSide, envMapIntensity: .3, transparent: true }), dasMat = std('#2b2524', .62, { side: THREE.DoubleSide, envMapIntensity: .5, transparent: true });
  const hemd = mesh(hg.hemd, hemdMat), das = mesh(hg.das, dasMat); popG.add(hemd, das);

  /* ---------- knopen ---------- */
  const knoopGeo = (() => { const pr = [[1, 0], [1, .0018], [.9, .0028], [.72, .0022], [.55, .001], [0, .0012]].map(([x, y]) => new THREE.Vector2(x, y)), g = new THREE.LatheGeometry(pr, 28), p = g.attributes.position, u = g.attributes.uv; for (let k = 0; k < p.count; k++) u.setXY(k, p.getX(k) * .5 + .5, p.getZ(k) * .5 + .5); return g; })();
  const knoopMat = {}, kMat = id => knoopMat[id] ||= std('#ffffff', KNOOP_METAAL(id) ? .3 : .42, { map: (t => (t.colorSpace = THREE.SRGBColorSpace, t))(new THREE.CanvasTexture(knoopDoek(id))), metalness: KNOOP_METAAL(id) ? .9 : 0, envMapIntensity: KNOOP_METAAL(id) ? 1.4 : .8 });
  const AANTAL = 10, knA = new THREE.InstancedMesh(knoopGeo, kMat('donker'), AANTAL), knB = new THREE.InstancedMesh(knoopGeo, kMat('donker'), AANTAL);
  for (const k of [knA, knB]) { k.castShadow = true; k.frustumCulled = false; S.add(k); } knB.visible = false;
  const OP = V(0, 1, 0), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), ma = new THREE.Matrix4(), va = V(0, 0, 0), vb = V(0, 0, 0), vc = V(0, 0, 0), NUL = new THREE.Matrix4().makeScale(0, 0, 0);
  /* een knoop neerzetten: i, plek, richting, straal, afstand van het pak, draai om de eigen as en kanteling */
  function zetKnoop(im, i, k, weg = 0, draai = 0, val = 0, schaal = 1) {
    if (schaal <= 0) { im.setMatrixAt(i, NUL); return; }
    qa.setFromUnitVectors(OP, k.n); qb.setFromAxisAngle(OP, draai); qa.multiply(qb); if (val) { qb.setFromAxisAngle(va.set(1, 0, 0), val * 5); qa.multiply(qb); }
    va.copy(k.p).addScaledVector(k.n, weg); va.y -= val * val * 1.6; ma.compose(va, qa, vb.set(k.r * schaal, 1, k.r * schaal)); im.setMatrixAt(i, ma);
  }

  /* ---------- naald, draad en rijgsteken ---------- */
  const naad = col.naad(), STEEK = 7, steken = Math.floor((naad.length - 5) / STEEK);
  const steekGeo = (() => { const pos = [], nor = [], ix = []; for (let s = 0; s < steken; s++) { const a = naad[s * STEEK], b = naad[s * STEEK + 4], t = vb.subVectors(b.p, a.p).normalize().clone(), n = a.n, z = vc.crossVectors(t, n).normalize().clone(), m = va.addVectors(a.p, b.p).multiplyScalar(.5).clone(), l = a.p.distanceTo(b.p) / 2, q0 = pos.length / 3;
      for (const [x, y, w] of [[-1, 0, 0], [1, 0, 0], [-.6, 1, 1], [.6, 1, 1], [-.6, 1, -1], [.6, 1, -1], [-1, 0, 1], [1, 0, -1]]) { const p = m.clone().addScaledVector(t, x * l).addScaledVector(n, y * .001 - .0002).addScaledVector(z, w * .0014 * (y ? .6 : 0)); pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); }
      ix.push(q0, q0 + 4, q0 + 2, q0 + 2, q0 + 4, q0 + 5, q0 + 2, q0 + 5, q0 + 3, q0 + 3, q0 + 5, q0 + 1, q0, q0 + 2, q0 + 3, q0, q0 + 3, q0 + 1, q0, q0 + 5, q0 + 4, q0, q0 + 1, q0 + 5); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(ix); return g; })();
  const garen = new THREE.MeshStandardMaterial({ color: '#f6f1e6', roughness: .9, side: THREE.DoubleSide, envMapIntensity: .2, emissive: '#2b2a27' });
  const steekMesh = mesh(steekGeo, garen, false, false); steekMesh.frustumCulled = false; S.add(steekMesh);
  const naald = mesh(new THREE.CylinderGeometry(.0003, .0011, .066, 6), std('#eef0f2', .2, { metalness: 1, envMapIntensity: 2.6 }), true, false); S.add(naald);
  const DN = 16, DZ = 5, draadGeo = new THREE.BufferGeometry(), draadPos = new Float32Array(DN * DZ * 3);
  { const ix = []; for (let i = 0; i < DN - 1; i++) for (let j = 0; j < DZ; j++) { const a = i * DZ + j, b = i * DZ + (j + 1) % DZ; ix.push(a, b, a + DZ, b, b + DZ, a + DZ); } draadGeo.setAttribute('position', new THREE.BufferAttribute(draadPos, 3)); draadGeo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(DN * DZ * 3), 3)); draadGeo.setIndex(ix); }
  const draad = mesh(draadGeo, garen, false, false); draad.frustumCulled = false; S.add(draad);
  const d0 = V(0, 0, 0), d1 = V(0, 0, 0), d2 = V(0, 0, 0), dp = V(0, 0, 0), dt = V(0, 0, 0), dn = V(0, 0, 0), db = V(0, 0, 0);
  function zetDraad(a, c, b, r) { // kromme van a via c naar b als dun buisje
    const nor = draadGeo.attributes.normal.array;
    for (let i = 0; i < DN; i++) { const t = i / (DN - 1), m = 1 - t; dp.set(0, 0, 0).addScaledVector(a, m * m).addScaledVector(c, 2 * m * t).addScaledVector(b, t * t); dt.set(0, 0, 0).addScaledVector(a, -2 * m).addScaledVector(c, 2 * m - 2 * t).addScaledVector(b, 2 * t).normalize();
      dn.set(0, 1, 0).addScaledVector(dt, -dt.y).normalize(); db.crossVectors(dt, dn);
      for (let j = 0; j < DZ; j++) { const h = j / DZ * 2 * PI, cx = Math.cos(h), sx = Math.sin(h), k = (i * DZ + j) * 3; nor[k] = dn.x * cx + db.x * sx; nor[k + 1] = dn.y * cx + db.y * sx; nor[k + 2] = dn.z * cx + db.z * sx; draadPos[k] = dp.x + nor[k] * r; draadPos[k + 1] = dp.y + nor[k + 1] * r; draadPos[k + 2] = dp.z + nor[k + 2] * r; } }
    draadGeo.attributes.position.needsUpdate = true; draadGeo.attributes.normal.needsUpdate = true;
  }

  /* ---------- het etiket ---------- */
  let etNaam = '', etVoort = 0, etDoel = '', etGaren = '#6e1c2b';
  function tekenEtiket() {
    const g = etDoek.getContext('2d'), w = 512, h = 282, lt = getComputedStyle(document.body).fontFamily;
    g.globalCompositeOperation = 'source-over'; g.fillStyle = '#ece6d8'; g.fillRect(0, 0, w, h);
    g.globalAlpha = .06; g.fillStyle = '#000'; for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1); for (let x = 0; x < w; x += 3) g.fillRect(x, 0, 1, h); g.globalAlpha = 1;
    g.strokeStyle = '#3a342d'; g.lineWidth = 3; g.setLineDash([11, 7]); g.strokeRect(12, 12, w - 24, h - 24); g.setLineDash([]);
    g.fillStyle = '#26221e'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = `600 58px ${lt}`; g.fillText('Kamgaren', w / 2, 92);
    g.font = `400 23px ${lt}`; g.fillText(etNaam ? 'op maat gemaakt voor' : 'op maat gemaakt in Tilburg', w / 2, 134);
    if (!etNaam) return void (etTex.needsUpdate = true);
    let px = 60; g.font = `600 ${px}px ${lt}`; const br = g.measureText(etNaam).width; if (br > w - 70) { px *= (w - 70) / br; g.font = `600 ${px}px ${lt}`; }
    const tot = g.measureText(etNaam).width, x0 = w / 2 - tot / 2, heel = Math.floor(etVoort), deel = etVoort - heel, tot1 = g.measureText(etNaam.slice(0, heel)).width, tot2 = g.measureText(etNaam.slice(0, heel + 1)).width;
    g.save(); g.beginPath(); g.rect(0, 150, x0 + tot1 + (tot2 - tot1) * deel, 120); g.clip(); g.textAlign = 'left'; g.fillStyle = etGaren; g.fillText(etNaam, x0, 216);
    g.globalCompositeOperation = 'source-atop'; g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 1.3; g.beginPath(); for (let x = -h; x < w; x += 5) { g.moveTo(x, 270); g.lineTo(x + 120, 150); } g.stroke(); g.restore();
    etTex.needsUpdate = true;
  }
  tekenEtiket();

  /* ---------- stand van de paskamer (na de film) ---------- */
  const cfg = { vouw: 1, open: 0, mix: 0, kn: 1, knoop: 'donker', openDoel: 0 };
  const lopend = [];
  function beweeg(o, k, naar, duur, klaar, wacht = 0) { for (let i = lopend.length - 1; i >= 0; i--) if (lopend[i].o === o && lopend[i].k === k) lopend.splice(i, 1); lopend.push({ o, k, van: null, naar, t: -wacht, duur: Math.max(.001, duur), klaar }); }
  let stofKlaar = null, voerKlaar = null, snel = false;
  const D = x => snel ? 0 : x;
  function kiesStof(id, direct) {
    stofKlaar?.(); const n = stofTex(id), u = stofMat.userData.u; nu = n; lapMat.map = restMat.map = n.kaart; lapMat.bumpMap = restMat.bumpMap = n.bobbel;
    const af = stofKlaar = () => { stofMat.map = n.kaart; stofMat.bumpMap = n.bobbel; u.uMapB.value = n.kaart; u.uWis.value = 9; u.uBol.value = 0; stofKlaar = null; for (let i = lopend.length - 1; i >= 0; i--) if (lopend[i].o === u.uWis) lopend.splice(i, 1); };
    if (direct || snel) return af();
    u.uMapB.value = n.kaart; u.uWis.value = 1.62; u.uBol.value = .0042; beweeg(u.uWis, 'value', .62, 1.3, af);
  }
  function kiesVoering(kleur, direct) {
    voerKlaar?.(); const u = voerMat.userData.u, af = voerKlaar = () => { voerKleur.set(kleur); u.uKolA.value.copy(voerKleur); u.uWis.value = 9; voerKlaar = null; for (let i = lopend.length - 1; i >= 0; i--) if (lopend[i].o === u.uWis) lopend.splice(i, 1); };
    etGaren = new THREE.Color(kleur).getHSL({}).l < .5 ? kleur : '#4a3a2a'; tekenEtiket();
    if (direct || snel) return af();
    voerMat.map = voerTex; u.uMapB.value = voerTex; u.uKolA.value.copy(voerKleur); u.uKolB.value.set(kleur); u.uWis.value = 1.62; beweeg(u.uWis, 'value', .6, 1.15, af, .6);
  }
  function kiesKnoop(id, direct) {
    if (direct || snel || id === cfg.knoop) { cfg.knoop = id; knA.material = kMat(id); knB.visible = false; cfg.kn = 1; return; }
    knA.material = kMat(cfg.knoop); knB.material = kMat(id); cfg.knoop = id; cfg.kn = 0; knB.visible = true; beweeg(cfg, 'kn', 1, 1.25, () => { knA.material = kMat(id); knB.visible = false; });
  }
  function kiesRevers(punt, direct) {
    const naar = punt ? 1 : 0; if (direct || snel) { cfg.mix = naar; cfg.vouw = 1; return; }
    beweeg(cfg, 'vouw', .4, .42, () => beweeg(cfg, 'mix', naar, .5, () => beweeg(cfg, 'vouw', 1, .55)));
  }
  function naam(tekst) { etDoel = tekst; }

  /* ---------- camera ---------- */
  let smalNu = smal, kijk = 'heel', draaiing = 0, ui = 0, uiDoel = 0, W = 1, Hh = 1;
  const camP = V(0, 0, 0), camL = V(0, 0, 0), doelP = V(0, 0, 0), doelL = V(0, 0, 0); let camF = 30, inFilm = true;
  function filmCam(t) {
    const K = STAND[smalNu ? 'smal' : 'breed']; let i = 0; while (i < K.length - 2 && K[i + 1][0] <= t) i++;
    const a = K[Math.max(0, i - 1)], b = K[i], c = K[i + 1], d = K[Math.min(K.length - 1, i + 2)], h = c[0] - b[0], u = sat((t - b[0]) / h), u2 = u * u, u3 = u2 * u;
    const h00 = 2 * u3 - 3 * u2 + 1, h10 = u3 - 2 * u2 + u, h01 = -2 * u3 + 3 * u2, h11 = u3 - u2;
    const f = (k, q) => { const m0 = i === 0 ? (c[k][q] - b[k][q]) / h : (c[k][q] - a[k][q]) / (c[0] - a[0]), m1 = i >= K.length - 2 ? (c[k][q] - b[k][q]) / h : (d[k][q] - b[k][q]) / (d[0] - b[0]); return h00 * b[k][q] + h10 * h * m0 + h01 * c[k][q] + h11 * h * m1; };
    camP.set(f(1, 0), f(1, 1), f(1, 2)); camL.set(f(2, 0), f(2, 1), f(2, 2)); camF = lerp(b[3], c[3], zacht(u));
  }
  function kiesCam() {
    const k = KIJK[kijk], sch = smalNu ? (kijk === 'heel' || kijk === 'stof' ? 1.4 : kijk === 'etiket' ? 1.3 : 1.5) : 1, c = Math.cos(draaiing), s = Math.sin(draaiing);
    const lx = k[1][0], lz = k[1][2], px = lx + (k[0][0] - lx) * sch, py = k[1][1] + (k[0][1] - k[1][1]) * sch, pz = lz + (k[0][2] - lz) * sch;
    popPunt(px * c + pz * s, py, -px * s + pz * c, doelP); popPunt(lx * c + lz * s, k[1][1], -lx * s + lz * c, doelL);
  }
  function zetCam() {
    C.position.copy(camP); C.fov = inFilm ? camF : (smalNu ? 38 : 30); C.lookAt(camL);
    /* het pak schuift opzij (breed) of omhoog (smal) om plaats te maken voor de keuzes */
    const sx = smalNu ? 0 : .155 * ui, sy = smalNu ? .2 * ui : 0;
    C.setViewOffset(W, Hh, sx * W, sy * Hh, W, Hh); C.updateProjectionMatrix();
  }

  /* ---------- de film: alles uit t ---------- */
  const st = { m: {}, ex: 0, vouw: 1, mix: 0, open: 0, binnen: true };
  let tNu = -1, knOpen = -1, kn; const naaldPlek = V(0, 0, 0);
  function zet(t) {
    const was = inFilm; tNu = t; inFilm = t < DUUR - 1e-4; if (was && !inFilm) { filmCam(DUUR); ui = 1; }
    /* lamp */
    const lm = sm(10.4, 13, t); lamp.position.lerpVectors(LA[0], LB[0], lm); lamp.target.position.lerpVectors(LA[1], LB[1], lm); lamp.intensity = lerp(LA[2], LB[2], lm); lamp.angle = lerp(LA[3], LB[3], lm); hemi.intensity = lerp(.5, .3, lm) + .15 * cfg.open; rand.intensity = lerp(.9, 2.3, lm); rand.color.lerpColors(RKL[0], RKL[1], lm); rand.position.lerpVectors(RA, RB, lm); rand.target.position.lerpVectors(LA[1], LB[1], lm);
    for (const [m, c] of tafelM) m.color.copy(c).multiplyScalar(1 - .93 * sm(12.6, 14.2, t)); // de tafel verdwijnt in het donker als de lamp weg is
    stofMat.sheen = lerp(.1, .24, sm(10.4, 12.4, t)); lapMat.sheen = restMat.sheen = .1; // plat op tafel zou de gloed de stof bleek maken
    /* rol en lap */
    const p = zacht(sat(t / 4.4)), zb = lerp(ZB0, ZB1, p), rr = rolStraal(p), hk = rolHoek[Math.round(p * 240)];
    rol.position.set(0, YLAP + rr, zb); rol.scale.set(1, rr, rr); rol.rotation.x = hk; rol.visible = t < 13.5;
    lap.visible = t < MOMENT.knip; pakMesh.visible = pakBinnen.visible = t >= MOMENT.knip && t < WISSEL; colG.visible = t >= WISSEL; { const s = 1 + .03 * (1 - sm(WISSEL, WISSEL + .4, t)); colG.scale.set(s, 1, s); }
    const hz = sm(16.4, 17.2, t); hemd.visible = das.visible = hz > 0; hemdMat.opacity = dasMat.opacity = hz;
    if (lap.visible) {
      const a = lapPos.array, glad = 1 - sm(4.3, 5.2, t), golf = .014 * (1 - sm(4.0, 5.0, t));
      for (let k = 0; k < a.length; k += 3) { const x = lapRust[k], z = Math.min(lapRust[k + 2], zb), d = zb - z;
        a[k + 2] = z; a[k + 1] = YLAP + (d <= 0 ? 0 : golf * Math.exp(-d / .42) * (1 - Math.exp(-d / .035)) * (.55 + .3 * Math.sin(27 * d + 3.1 * x) + .15 * Math.sin(43 * d - 6 * x + 1.3)) + glad * .0026 * (1 - Math.exp(-d / .25)) * (2 + Math.sin(21 * z + 3.4 * x) + Math.sin(33 * z - 5.3 * x + 1))); }
      lapPos.needsUpdate = true; lapGeo.computeVertexNormals();
    }
    /* krijt */
    const kt = t - MOMENT.krijt; krijtG.visible = t >= MOMENT.krijt && t < 10.9; let kop = null;
    krijtVolg.forEach((k, i) => { const begin = i < 2 ? 0 : .3 + i * .1, f = zacht(sat((kt - begin) / (i < 2 ? 2.35 : 1.45))), n = Math.floor(f * k.n); k.m.geometry.setDrawRange(0, n * 6); k.m.visible = n > 0 && t < 10.9; if (!i) kop = [k, f]; });
    krijtje.visible = kt > -.3 && kt < 2.6;
    if (krijtje.visible) { const [k, f] = kop, q = Math.min(k.n - 1.001, f * k.n), i = Math.floor(q), u = q - i, a = k.P[i], b = k.P[i + 1], op = sm(-.3, 0, kt) * (1 - sm(2.35, 2.6, kt)); krijtje.position.set(lerp(a[0], b[0], u), YLAP + .012 * (1 - op) * 6, lerp(a[1], b[1], u)); krijtje.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]); krijtje.scale.setScalar(op || .001); }
    /* schaar */
    const kn2 = t - MOMENT.knip; schaar.visible = kn2 > -.5 && kn2 < 2.1;
    if (schaar.visible) { const f = zacht(sat(kn2 / 1.45)) * (knipPad.length - 1.001), i = Math.floor(f), u = f - i, a = knipPad[i], b = knipPad[i + 1], in_ = sm(-.5, 0, kn2), uit = sm(1.5, 2.1, kn2), hoek = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
      schaar.position.set(lerp(a[0], b[0], u) - Math.cos(hoek) * .1 - (1 - in_) * .5, YLAP + .004 + uit * .25, lerp(a[1], b[1], u) + Math.sin(hoek) * .1 + uit * .2); schaar.rotation.y = hoek;
      const bek = kn2 < 0 || kn2 > 1.5 ? .12 : .06 + .2 * Math.abs(Math.sin(kn2 * PI * 2.6)); helft[0].rotation.y = bek; helft[1].rotation.y = -bek; }
    /* de rest van de lap wordt weggetrokken */
    const wg = sat((t - MOMENT.weg) / 1.4); krijtG.position.set(0, wg * wg * .05, -3.2 * wg * wg * wg); rest.visible = t >= MOMENT.knip && t < 10.9;
    /* patroondelen: plat, vliegen, gedragen */
    for (const [nm, begin] of VOLG) st.m[nm] = sat((t - MOMENT.vlucht - begin) / VLIEG);
    st.m.reversL = st.m.voorL; st.m.reversR = st.m.voorR;
    st.ex = 1 - sm(13.3, 14.5, t); st.vouw = Math.min(lerp(.96, 1, sm(13.2, 14.5, t)), cfg.vouw); st.mix = cfg.mix; st.open = inFilm ? 0 : cfg.open; st.binnen = t >= 17;
    if (t < WISSEL + .1) pak.zet(st); col.zet(st.mix, st.vouw, st.open); pakBinnen.receiveShadow = colVoer.receiveShadow = st.open < .004; // dicht ligt de voering in de schaduw van het pak, open vangt ze geen slagschaduw
    gloed.material.opacity = lm; gloed.visible = lm > 0;
    /* voering: in de film is de binnenkant eerst nog gewoon stof */
    const vu = voerMat.userData.u;
    if (t < 17.6) { voerMat.map = nu.kaart; vu.uMapB.value = voerTex; vu.uKolA.value.set(1, 1, 1); vu.uKolB.value.copy(voerKleur); vu.uWis.value = lerp(1.62, .6, sm(16.5, 17.6, t)); }
    else if (!voerKlaar) { voerMat.map = voerTex; vu.uMapB.value = voerTex; vu.uKolA.value.copy(voerKleur); vu.uWis.value = 9; }
    /* rijgen */
    const rj = zacht(sat((t - MOMENT.rijg) / 2.15)), los = sm(16.1, 16.8, t), si = Math.floor(rj * steken), s0 = Math.floor(los * steken);
    steekGeo.setDrawRange(s0 * 24, Math.max(0, si - s0) * 24); steekMesh.visible = si > s0;
    const nz = t > 13.2 && t < 16.3; naald.visible = draad.visible = nz;
    if (nz) { const q = Math.min(naad.length - 2, rj * (naad.length - 2)), i = Math.floor(q), a = naad[i], b = naad[i + 1], fase = (q / STEEK) % 1, in_ = sm(13.2, 13.6, t), weg = sm(15.75, 16.3, t);
      d0.subVectors(b.p, a.p).normalize(); d1.copy(a.n); const duik = Math.cos(fase * 2 * PI);
      d2.copy(d0).addScaledVector(d1, -.55 * Math.sin(fase * 2 * PI)).normalize();
      dp.lerpVectors(a.p, b.p, q - i).addScaledVector(d1, .0035 + .004 * (.5 + .5 * duik) + (1 - in_) * .12 + weg * .2).addScaledVector(d0, .02);
      naald.position.copy(dp); naald.quaternion.setFromUnitVectors(OP, d2); naald.scale.setScalar(1 - weg * .999);
      const oog = dt.copy(dp).addScaledVector(d2, -.032).clone(), vast = naad[Math.min(naad.length - 1, Math.max(0, si * STEEK - 2))].p, mid = dn.addVectors(oog, vast).multiplyScalar(.5).addScaledVector(d1, .012).clone(); mid.y -= .006;
      zetDraad(vast, mid, oog, .001 * (1 - weg)); naaldPlek.copy(dp); }
    /* knopen */
    const op = inFilm ? 0 : cfg.open; if (op !== knOpen) { knOpen = op; kn = col.knopen(op); }
    const kf = t - MOMENT.knoop;
    for (let i = 0; i < AANTAL; i++) {
      const e = zacht(sat((kf - i * .07) / .55));
      if (cfg.kn >= 1 || inFilm) zetKnoop(knA, i, kn[i], (1 - e) * .22, (1 - e) * 5, 0, e > 0 ? 1 : 0);
      else { const a = sat((cfg.kn * 1.25 - i * .05) / .55), b = zacht(sat((cfg.kn * 1.25 - .5 - i * .05) / .5)); zetKnoop(knA, i, kn[i], a * .02, 0, a, a < 1 ? 1 : 0); zetKnoop(knB, i, kn[i], (1 - b) * .2, (1 - b) * 5, 0, b > 0 ? 1 : 0); }
    }
    knA.instanceMatrix.needsUpdate = true; knB.instanceMatrix.needsUpdate = true;
    if (inFilm) { filmCam(t); if (nz) camL.lerp(naaldPlek, .75 * sm(13.3, 14, t) * (1 - sm(15.6, 16.2, t))); ui = sm(16.6, 17.8, t); zetCam(); }
  }

  /* ---------- per beeld: lopende bewegingen en de camera van de paskamer ---------- */
  let bezigCam = false;
  function stap(dt) {
    let bezig = false;
    for (let i = lopend.length - 1; i >= 0; i--) { const b = lopend[i]; b.t += dt; if (b.t < 0) { bezig = true; continue; } if (b.van === null) b.van = b.o[b.k]; const u = sat(b.t / b.duur); b.o[b.k] = lerp(b.van, b.naar, zacht(u)); bezig = true; if (u >= 1) { lopend.splice(i, 1); b.klaar?.(); } }
    if (cfg.open !== cfg.openDoel && !lopend.some(b => b.o === cfg && b.k === 'open')) beweeg(cfg, 'open', cfg.openDoel, D(cfg.openDoel ? .95 : .8));
    if (etDoel !== etNaam || etVoort < etNaam.length) {
      if (etDoel !== etNaam) { let g = 0; while (g < etDoel.length && g < etNaam.length && etDoel[g] === etNaam[g]) g++; etNaam = etDoel; etVoort = Math.min(etVoort, g); }
      etVoort = snel ? etNaam.length : Math.min(etNaam.length, etVoort + dt * 11); tekenEtiket(); bezig = true;
    }
    if (!inFilm) {
      zet(DUUR); kiesCam();
      const k = snel ? 1 : 1 - Math.exp(-dt * 4.2); camP.lerp(doelP, k); camL.lerp(doelL, k); ui += (uiDoel - ui) * k;
      bezigCam = camP.distanceToSquared(doelP) > 1e-8 || camL.distanceToSquared(doelL) > 1e-8 || Math.abs(ui - uiDoel) > 1e-4; if (!bezigCam) { camP.copy(doelP); camL.copy(doelL); ui = uiDoel; }
      zetCam(); bezig ||= bezigCam;
    }
    return bezig;
  }
  function toon(naam2, direct) { kijk = naam2; cfg.openDoel = naam2 === 'voering' || naam2 === 'etiket' ? 1 : 0; if (naam2 !== 'heel' && naam2 !== 'stof') draaiing = 0; if (direct || snel) { cfg.open = cfg.openDoel; kiesCam(); camP.copy(doelP); camL.copy(doelL); ui = uiDoel; } }
  function maat(w, h, isSmal) { W = w; Hh = h; smalNu = isSmal; C.aspect = w / h; if (tNu >= 0) { if (inFilm) zet(tNu); else { kiesCam(); camP.copy(doelP); camL.copy(doelL); zetCam(); } } }
  kiesVoering('#6e1c2b', true);

  /* alles één keer tekenen voor de film begint: programma's, kaarten en netten staan dan klaar en de film hapert niet */
  function warm(knoopIds = [], stofIds = []) {
    const oud = [], bereik = [steekGeo, ...krijt.map(k => k.m.geometry)].map(g => [g, g.drawRange.start, g.drawRange.count]);
    S.traverse(o => { oud.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; }); for (const [g] of bereik) g.setDrawRange(0, Infinity);
    for (const id of knoopIds) R.initTexture(kMat(id).map); for (const id of stofIds) { const x = stofTex(id); R.initTexture(x.kaart); R.initTexture(x.bobbel); }
    for (const x of [voerTex, etTex, gatTex]) R.initTexture(x);
    pakBinnen.receiveShadow = false; R.render(S, C); pakBinnen.receiveShadow = true; R.render(S, C);
    for (const [o, v, f] of oud) { o.visible = v; o.frustumCulled = f; } for (const [g, a, n] of bereik) g.setDrawRange(a, n);
  }

  return { S, C, zet, stap, toon, maat, naam, warm, kiesStof, kiesVoering, kiesKnoop, kiesRevers, stofTex, knoopDoek, MOMENT,
    draai(d) { if (kijk === 'heel' || kijk === 'stof') draaiing = Math.max(-1.15, Math.min(1.15, draaiing + d)); },
    set ui(x) { uiDoel = x; }, get ui() { return ui; }, set snel(x) { snel = x; }, get kijk() { return kijk; }, get inFilm() { return inFilm; }, herteken: tekenEtiket, pak, cfg, KIJK };
}
