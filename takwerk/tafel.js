// De werktafel: licht, hout, papier en gereedschap. Alles in eenheden van 500 ontwerp-pixels,
// recht van boven bekeken, zodat gewone tekst precies op het papier past.
import * as THREE from 'three';
import { V, rng, tint, put, merge, rbox, draai, buis, blad, vel, tex, hout, korrel, mesh } from './vorm.js';

export const E = 500;
const PI = Math.PI;
const std = (c, r = .7, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...o });
const KLEUR = { papier: '#efe6d3', rug: '#e6d8bd', kraft: '#a98a66', mos: '#33441f', touw: '#e0662a' };

export function maak(stage, bovenDoek) {
  const test = location.hash.startsWith('#test');
  const R = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: test });
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
  R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.setClearColor(0x000000, 0); stage.append(R.domElement);
  const S = new THREE.Scene(), BG = new THREE.Color('#0b0907'); S.background = BG;
  const C = new THREE.PerspectiveCamera(26, 1, .3, 20); C.up.set(0, 0, -1);
  const bx = bovenDoek.getContext('2d');

  /* spiegeling voor lak en metaal */
  { const e = new THREE.Scene(), b = (c, k, w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); e.add(m); };
    b('#2a2018', .5, 20, 12, 20, 0, 0, 0); b('#ffe2b8', 6, 4, .2, 4, 0, 5.5, -1); b('#ffd9a8', 2, .2, 5, 3, -8, 2, 3); S.environment = new THREE.PMREMGenerator(R).fromScene(e, .03).texture; S.environmentIntensity = .5; }

  /* licht: één lamp boven de tafel, de rest van de schuur is donker */
  const hemi = new THREE.HemisphereLight('#f3e6d4', '#1f1710', .5); hemi.layers.enableAll(); S.add(hemi);
  const lamp = new THREE.SpotLight('#ffe0bd', 1, 0, .66, 1, 1.25); lamp.castShadow = true; lamp.shadow.mapSize.set(2048, 2048); lamp.shadow.bias = -.0006; lamp.shadow.normalBias = .004; lamp.shadow.camera.near = .4; lamp.shadow.camera.far = 6;
  lamp.layers.enableAll(); S.add(lamp, lamp.target);
  let sterkte = 1; const licht = x => { sterkte = x; lamp.intensity = 19 * x; hemi.intensity = .1 + .34 * x; S.environmentIntensity = .12 + .4 * x; };
  licht(1);

  /* tafelblad: brede planken van een oude werkbank */
  { const h = hout({ w: 2048, h: 1024, planks: 5, base: '#58432e', seed: 23, knots: 3, grain: 230, seam: 1, dark: '30,17,8', light: '235,212,180' });
    const map = tex(h.col), bump = tex(h.bump, { srgb: false });
    for (const t of [map, bump]) { t.wrapS = THREE.MirroredRepeatWrapping; t.wrapT = THREE.RepeatWrapping; t.repeat.set(2.6, 2); }
    const g = new THREE.PlaneGeometry(9, 5); g.rotateX(-PI / 2);
    mesh(g, std('#ffffff', .78, { map, bumpMap: bump, bumpScale: 1.4, envMapIntensity: .25 }), S, false); }

  /* zachte schaduwrand onder een vel, zodat papier op de tafel ligt en er niet op geplakt is */
  const randTex = new THREE.CanvasTexture(vel(128, 128, g => { g.filter = 'blur(9px)'; g.fillStyle = '#000'; g.fillRect(22, 22, 84, 84); }));
  const rand = (w, h, a = .5) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w * 128 / 84 * 1.03, h * 128 / 84 * 1.03), new THREE.MeshBasicMaterial({ map: randTex, transparent: true, opacity: a, depthWrite: false, color: 0, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.rotation.x = -PI / 2; m.position.set(0, .0006, h * .012); m.renderOrder = 1; return m; };

  const papier = (c = KLEUR.papier) => std(c, .94, { envMapIntensity: .12 });
  const staal = std('#c9cdd0', .32, { metalness: 1 }), messing = std('#c79a4c', .3, { metalness: 1 });
  const veelkleur = (r = .6, o = {}) => std('#ffffff', r, { vertexColors: true, ...o });
  const beuk = (() => { const h = hout({ w: 512, h: 128, planks: 1, base: '#b08654', seed: 4, knots: 0, grain: 60 }); return std('#fff', .6, { map: tex(h.col, { rep: [1, 1] }), envMapIntensity: .3 }); })();
  const weg = o => { o?.traverse(m => { m.geometry?.dispose(); }); o?.removeFromParent(); };

  /* ---------- brief: drie delen met twee vouwen ---------- */
  function brief(w, h) {
    const G = new THREE.Group(), t = .0014, d = h / 3;
    const doek = vel(Math.round(w * E * 2), Math.round(h * E * 2), g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 9999, 9999); }), kaart = tex(doek);
    const boven = papier(), tekst = std(KLEUR.papier, .94, { map: kaart, envMapIntensity: .12 }), rug = papier(KLEUR.rug);
    const deel = i => { const g = new THREE.BoxGeometry(w, t, d), p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
      for (let k = 0; k < p.count; k++) if (n.getY(k) > .5) u.setXY(k, p.getX(k) / w + .5, 1 - (p.getZ(k) + d / 2 + i * d) / h);
      return mesh(g, [boven, boven, tekst, rug, boven, boven]); };
    const mid = deel(1); mid.position.y = t / 2; G.add(mid);
    const sa = new THREE.Group(), sb = new THREE.Group(); sa.position.set(0, t / 2, -d / 2); sb.position.set(0, t / 2, d / 2); G.add(sa, sb);
    const a = deel(0), b = deel(2); a.position.z = -d / 2; b.position.z = d / 2; sa.add(a); sb.add(b);
    const r = rand(w, h, .42); G.add(r);
    // a: bovenste deel, b: onderste deel; 1 is dichtgevouwen. Het onderste deel ligt bovenop en gaat dus eerst open.
    const vouw = (fa, fb) => { sa.rotation.x = .035 + fa * (PI - .05); sb.rotation.x = -(.028 + fb * (PI - .046)); sb.position.y = t / 2 + .0075 * Math.min(1, fb * 3) * Math.min(1, fa * 3);
      const open = 1 - Math.max(fa, fb); r.scale.set(1, (1 + 2 * open) / 3, 1); };
    vouw(0, 0);
    return { G, doek, kaart, vouw, w, h };
  }

  /* ---------- envelop, van achteren gezien ---------- */
  function envelop(w, h) {
    const G = new THREE.Group(), kraft = std(KLEUR.kraft, .88, { envMapIntensity: .1 }), hoog = .024;
    const rugTex = tex(vel(512, 256, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 256); g.strokeStyle = 'rgba(70,40,15,.28)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, 256); g.lineTo(215, 118); g.moveTo(512, 256); g.lineTo(297, 118); g.stroke(); g.strokeStyle = 'rgba(255,240,215,.35)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, 253); g.lineTo(215, 115); g.moveTo(512, 253); g.lineTo(297, 115); g.stroke(); }));
    mesh(new THREE.BoxGeometry(w, .0015, h), kraft, G).position.y = .00075;
    const achter = new THREE.BoxGeometry(w, .0015, h); mesh(achter, [kraft, kraft, std(KLEUR.kraft, .88, { map: rugTex, envMapIntensity: .1 }), kraft, kraft, kraft], G).position.y = hoog;
    for (const [x, z, bw, bd] of [[-w / 2 + .002, 0, .004, h], [w / 2 - .002, 0, .004, h], [0, h / 2 - .002, w, .004]]) mesh(new THREE.BoxGeometry(bw, hoog, bd), kraft, G).position.set(x, hoog / 2, z);
    // klep met een mosgroene voering
    const s = new THREE.Shape(), fl = h * .56; s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(.05, fl - .012); s.quadraticCurveTo(0, fl + .006, -.05, fl - .012); s.closePath();
    const kg = new THREE.ExtrudeGeometry(s, { depth: .0014, bevelEnabled: false }); kg.rotateX(PI / 2); kg.translate(0, .0014, 0);
    const voering = tex(vel(256, 256, g => { g.fillStyle = '#3d5127'; g.fillRect(0, 0, 256, 256); g.fillStyle = 'rgba(214,226,170,.5)'; const r = rng(8); for (let i = 0; i < 8; i++) for (let k = 0; k < 8; k++) { g.save(); g.translate(16 + i * 32 + (k % 2) * 16, 16 + k * 32); g.rotate(r() * 6); g.beginPath(); g.ellipse(0, 0, 7, 2.6, 0, 0, 7); g.fill(); g.restore(); } }), { rep: [5, 3] });
    const sg = new THREE.ShapeGeometry(s); sg.rotateX(PI / 2);
    const as = new THREE.Group(); as.position.set(0, hoog + .001, -h / 2); G.add(as);
    const klepTex = tex(vel(512, 300, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 300); const q = g.createLinearGradient(0, 0, 0, 300); q.addColorStop(0, 'rgba(60,35,12,.0)'); q.addColorStop(1, 'rgba(60,35,12,.16)'); g.fillStyle = q; g.fillRect(0, 0, 512, 300); g.lineCap = 'round'; for (const [c, lw, dy] of [['rgba(70,42,16,.34)', 3.5, 0], ['rgba(255,240,214,.4)', 1.5, -4]]) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.moveTo(2, 2 + dy); g.lineTo(222, 286 + dy); g.quadraticCurveTo(256, 302 + dy, 290, 286 + dy); g.lineTo(510, 2 + dy); g.stroke(); } }));
    { const p = kg.attributes.position, u = kg.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / w + .5, 1 - p.getZ(i) / fl); }
    mesh(kg, std('#b39470', .88, { map: klepTex, envMapIntensity: .1 }), as, false, false); const vm = mesh(sg, std('#fff', .85, { map: voering, envMapIntensity: .1 }), as, false); vm.position.y = -.0003;
    const klep = o => { as.rotation.x = -o * (PI - .05); as.position.y = hoog + .001 - o * (hoog - .001); };
    G.add(rand(w, h, .55));
    return { G, klep, w, h };
  }

  /* ---------- offerte: het vel en de strook zijn vanaf het begin twee delen ---------- */
  function offerte(w, h, sw, sh) {
    const G = new THREE.Group(), t = .0022, s = new THREE.Shape();
    s.moveTo(-w / 2, -h / 2); s.lineTo(w / 2, -h / 2); s.lineTo(w / 2, h / 2 - sh); s.lineTo(w / 2 - sw, h / 2 - sh); s.lineTo(w / 2 - sw, h / 2); s.lineTo(-w / 2, h / 2); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false }); g.rotateX(PI / 2); g.translate(0, t, 0);
    mesh(g, papier(), G); G.add(rand(w, h, .45));
    const strook = new THREE.Group(); mesh(new THREE.BoxGeometry(sw - .003, t, sh - .003), papier('#f1e8d6'), strook).position.y = t / 2;
    const sr = rand(sw, sh, 0); strook.add(sr);
    return { G, strook, rand: sr, w, h, sw, sh };
  }

  /* ---------- agenda met ringen ---------- */
  function agenda(w, h) {
    const G = new THREE.Group();
    mesh(rbox(w + .028, h + .028, .012, .005, 2).rotateX(PI / 2), std(KLEUR.mos, .85, { envMapIntensity: .15 }), G).position.y = .006;
    mesh(new THREE.BoxGeometry(w, .007, h), papier('#f0e9d9'), G).position.y = .0155;
    const n = Math.round(w / .052), ring = [];
    for (let i = 0; i < n; i++) ring.push(put(new THREE.TorusGeometry(.0125, .0026, 8, 20), -w / 2 + (i + .5) * w / n, .017, -h / 2 + .004, 0, PI / 2, 0));
    mesh(merge(ring), staal, G); G.add(rand(w + .028, h + .028, .6));
    return { G, w, h };
  }

  /* ---------- bakje voor wat op antwoord wacht ---------- */
  function bak(w, h) {
    const G = new THREE.Group(), d = .016, hg = .034;
    mesh(new THREE.BoxGeometry(w - d, .005, h - d), std('#3a4726', 1, { envMapIntensity: 0 }), G).position.y = .0045;
    const lat = (lw, ld, x, z) => { const g = rbox(lw, hg, ld, .004, 2); mesh(g, beuk, G).position.set(x, hg / 2, z); };
    lat(w, d, 0, -h / 2 + d / 2); lat(w, d, 0, h / 2 - d / 2); lat(d, h - d * 2, -w / 2 + d / 2, 0); lat(d, h - d * 2, w / 2 - d / 2, 0);
    G.add(rand(w, h, .62));
    return { G, w, h };
  }
  const vlak = (w, h, c, t = .0026, a = .45) => { const G = new THREE.Group(); mesh(new THREE.BoxGeometry(w, t, h), papier(c), G).position.y = t / 2; G.add(rand(w, h, a)); return { G, w, h }; };

  /* ---------- vaste spullen ---------- */
  // scheurkalender
  const kalender = new THREE.Group(); {
    const r = rng(3), rand2 = tex(vel(64, 64, g => { g.fillStyle = '#e9dfc9'; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 64; i += 2) { g.fillStyle = `rgba(90,70,40,${.1 + r() * .25})`; g.fillRect(0, i, 64, 1); } }));
    const top = papier('#f2ead9'), zij = std('#fff', .9, { map: rand2 });
    mesh(new THREE.BoxGeometry(.184, .05, .208), [zij, zij, top, top, zij, zij], kalender).position.y = .025;
    mesh(rbox(.19, .034, .056, .004, 2).rotateX(PI / 2), std('#2b3a1c', .4, { metalness: .6, envMapIntensity: .5 }), kalender).position.set(0, .028, -.09);
    for (const x of [-.055, .055]) mesh(new THREE.CylinderGeometry(.007, .007, .004, 16), messing, kalender).position.set(x, .058, -.09);
    kalender.add(rand(.19, .215, .6));
  }
  const pagina = () => { const m = mesh(new THREE.BoxGeometry(.18, .001, .176), new THREE.MeshStandardMaterial({ color: '#f2ead9', roughness: .94, transparent: true }), S); return m; };

  // stempel op een stempelkussen
  const kussen = new THREE.Group(); {
    mesh(rbox(.37, .17, .026, .012, 3).rotateX(PI / 2), std('#27331a', .35, { metalness: .5, envMapIntensity: .6 }), kussen).position.y = .013;
    mesh(rbox(.335, .137, .008, .006, 2).rotateX(PI / 2), std('#1c2a12', 1, { envMapIntensity: 0 }), kussen).position.y = .028;
    kussen.add(rand(.37, .17, .6));
  }
  const stempel = new THREE.Group(); {
    const noot = std('#4a2d1a', .5, { envMapIntensity: .35 });
    mesh(rbox(.315, .13, .04, .008, 3).rotateX(PI / 2), noot, stempel).position.y = .024;
    mesh(new THREE.BoxGeometry(.305, .006, .12), std('#2a2a22', .95), stempel).position.y = .003;
    mesh(draai([[0, .04], [.034, .04], [.03, .05], [.02, .07], [.017, .1], [.024, .125], [.038, .15], [.041, .17], [.034, .188], [.018, .197], [0, .199]], 40, 40), std('#8a5a32', .42, { envMapIntensity: .4 }), stempel);
  }
  // potlood, punt in de oorsprong, langs +x
  const potlood = new THREE.Group(); {
    const r = .0085, langs = g => g.rotateZ(-PI / 2);
    const d = [tint(put(new THREE.ConeGeometry(.0032, .013, 10).rotateZ(PI / 2), .0065), '#2b2b2b'),
      tint(put(langs(new THREE.CylinderGeometry(r, .0032, .03, 6, 1, true)), .028), '#d9b98a'),
      tint(put(langs(new THREE.CylinderGeometry(r, r, .33, 6)), .208), '#3f5a2a'),
      tint(put(langs(new THREE.CylinderGeometry(r * 1.01, r * 1.01, .03, 6)), .388), KLEUR.touw)];
    const m = mesh(merge(d), veelkleur(.38, { flatShading: true, envMapIntensity: .6 }), potlood); m.rotation.x = PI / 6;
  }
  // punaise
  const punaise = new THREE.Group(); mesh(draai([[0, .0135], [.008, .013], [.0125, .0105], [.014, .007], [.0125, .003], [.009, .001], [0, .001]], 28), std(KLEUR.touw, .3, { envMapIntensity: .8 }), punaise); punaise.visible = false;

  // pot met stekjes
  const pot = new THREE.Group(); {
    mesh(draai([[0, 0], [.066, 0], [.07, .004], [.098, .145], [.1, .15], [.108, .151], [.11, .156], [.11, .176], [.106, .181], [.097, .181], [.094, .176], [.09, .15], [.066, .012], [0, .012]], 56), std('#b0603a', .9, { envMapIntensity: .1 }), pot);
    const aarde = new THREE.CircleGeometry(.094, 40); aarde.rotateX(-PI / 2); mesh(aarde, std('#231710', 1, { bumpMap: tex(korrel(128, { seed: 5, dots: 900, rmin: 1, rmax: 4 }), { srgb: false, rep: [3, 3] }), bumpScale: 4, envMapIntensity: 0 }), pot, false).position.y = .158;
    const r = rng(41), d = [];
    for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2 + r(), q = .018 + r() * .05, x = Math.cos(a) * q, z = Math.sin(a) * q, hg = .05 + r() * .06;
      d.push(tint(put(new THREE.CylinderGeometry(.0022, .003, hg, 6), x, .158 + hg / 2, z), '#5d7a34'));
      const nb = 3 + (r() * 3 | 0); for (let k = 0; k < nb; k++) { const b = a + k * 2.4 + r(), len = .045 + r() * .04, g = blad(len, len * .3, { fold: .3, curl: .25 + r() * .3 });
        d.push(tint(put(g, x, .158 + hg * (.45 + .55 * k / nb), z, -.25 - r() * .35, b, 0), ['#5f8a35', '#6f9a3c', '#4f7a2e', '#7da644'][(i + k) % 4])); } }
    mesh(merge(d), veelkleur(.62, { side: THREE.DoubleSide, envMapIntensity: .2 }), pot);
    const kr = []; for (let i = 0; i < 16; i++) { const a = r() * 7, q = .12 + r() * .09; kr.push(put(new THREE.IcosahedronGeometry(.003 + r() * .005, 0), Math.cos(a) * q, .003, Math.sin(a) * q, r() * 3, r() * 3, 0)); }
    mesh(merge(kr), std('#2a1b12', 1), pot);
  }
  // bol snoeitouw met een los eind
  const touw = new THREE.Group(); {
    const c = vel(512, 256, g => { g.fillStyle = '#d65f27'; g.fillRect(0, 0, 512, 256); const r = rng(12); for (let i = 0; i < 520; i++) { const y = r() * 256, sl = (r() - .5) * 90; g.strokeStyle = r() < .5 ? `rgba(120,40,8,${.25 + r() * .3})` : `rgba(255,178,110,${.2 + r() * .3})`; g.lineWidth = 1.5 + r() * 2.5; g.beginPath(); g.moveTo(-20, y); g.lineTo(532, y + sl); g.stroke(); } });
    const m = std('#fff', .95, { map: tex(c), bumpMap: tex(c, { srgb: false }), bumpScale: 3, envMapIntensity: .1 });
    const bol = new THREE.SphereGeometry(.072, 48, 32); bol.scale(1, .88, 1); bol.rotateZ(.5); bol.rotateY(.8); mesh(bol, m, touw).position.y = .063;
    mesh(buis([[.05, .012, .045], [.1, .004, .085], [.17, .004, .07], [.235, .004, .1], [.27, .004, .16], [.255, .004, .2]], .0042, 60, 6), std('#d8622a', .95), touw);
  }
  // snoeischaar
  const schaar = new THREE.Group(); {
    const lem = (pts, y, c) => { const s = new THREE.Shape(); s.moveTo(...pts[0]); for (let i = 1; i < pts.length; i++) s.lineTo(...pts[i]); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: .005, bevelEnabled: true, bevelSize: .0012, bevelThickness: .0012, bevelSegments: 1, curveSegments: 12 }); g.rotateX(PI / 2); g.translate(0, y, 0); return g; };
    const kr = n => { const o = []; for (let i = 0; i <= n; i++) o.push(i / n); return o; };
    const mes = kr(14).map(u => [-.012 + u * .135, -.024 + Math.sin(u * PI) * .006 - u * u * .01]).concat(kr(14).reverse().map(u => [-.012 + u * .135, .016 - u * u * .05 + Math.sin(u * PI) * .012]));
    const haak = kr(14).map(u => [-.012 + u * .12, .03 + Math.sin(u * PI) * .012 - u * u * .018]).concat(kr(14).reverse().map(u => [-.012 + u * .12, .012 + Math.sin(u * PI * .9) * .014 - u * u * .004]));
    mesh(lem(mes, .016, 0), std('#8f9598', .46, { metalness: .9, envMapIntensity: .7 }), schaar); mesh(lem(haak, .0105, 0), std('#5f6467', .5, { metalness: .9, envMapIntensity: .6 }), schaar);
    const lak = std('#3d5526', .36, { envMapIntensity: .7 }), dik = u => .0115 - .003 * Math.abs(u - .55);
    mesh(buis([[-.005, .013, .012], [-.06, .013, .03], [-.13, .013, .052], [-.21, .013, .05], [-.235, .013, .043]], dik, 40, 12), lak, schaar);
    mesh(buis([[-.005, .013, -.01], [-.06, .013, -.022], [-.13, .013, -.046], [-.21, .013, -.058], [-.235, .013, -.056]], dik, 40, 12), lak, schaar);
    mesh(new THREE.CylinderGeometry(.0095, .0095, .024, 20), messing, schaar).position.set(0, .013, .002);
    const veer = []; for (let i = 0; i < 7; i++) veer.push(put(new THREE.TorusGeometry(.0085, .0016, 6, 16), -.05, .013, -.018 + i * .0065, 0, 0, 0));
    mesh(merge(veer), staal, schaar);
  }
  for (const o of [kalender, kussen, stempel, potlood, punaise, pot, touw, schaar]) S.add(o);

  /* ---------- vellen die met de schermmaat meegroeien ---------- */
  const T = { R, S, C, E, lamp, licht, kalender, kussen, stempel, potlood, punaise, pot, touw, schaar, pagina, weg };
  T.vellen = d => {
    for (const k of ['brief', 'envelop', 'offerte', 'agenda', 'bak', 'kaart', 'prijs']) weg(T[k]?.G);
    T.brief = brief(...d.brief); T.envelop = envelop(...d.envelop); T.offerte = offerte(...d.offerte); T.agenda = agenda(...d.agenda); T.bak = bak(...d.bak);
    T.kaart = vlak(...d.kaart, '#eadfc6', .0028, .5); T.prijs = vlak(...d.prijs, '#e9e6d2', .003, .6);
    for (const k of ['brief', 'envelop', 'offerte', 'agenda', 'bak', 'kaart', 'prijs']) S.add(T[k].G);
    S.add(T.offerte.strook);
  };

  /* bovenlaag: wat over de tekst heen beweegt, wordt nog eens los getekend boven de tekst */
  const bovenop = new Set(); let bovenLeeg = true;
  T.boven = (o, aan) => { o.traverse(m => aan ? m.layers.enable(1) : m.layers.disable(1)); aan ? bovenop.add(o) : bovenop.delete(o); };
  T.maat = (w, h) => { R.setSize(w, h); C.aspect = w / h; C.updateProjectionMatrix(); const d = R.domElement; bovenDoek.width = d.width; bovenDoek.height = d.height; bovenLeeg = true; };
  T.teken = () => {
    C.layers.set(0); S.background = BG; R.shadowMap.autoUpdate = true; R.render(S, C);
    if (bovenop.size) {
      C.layers.set(1); S.background = null; R.shadowMap.autoUpdate = false; R.render(S, C);
      bx.clearRect(0, 0, bovenDoek.width, bovenDoek.height); bx.drawImage(R.domElement, 0, 0); bovenLeeg = false;
      C.layers.set(0); S.background = BG; R.render(S, C); R.shadowMap.autoUpdate = true;
    } else if (!bovenLeeg) { bx.clearRect(0, 0, bovenDoek.width, bovenDoek.height); bovenLeeg = true; }
  };
  return T;
}
