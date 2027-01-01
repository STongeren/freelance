// Alles op en rond de tafel, en het beslag van de lamp.
import * as THREE from 'three';
import { V, rng, tint, put, merge, rbox, glad, draai, buis, blad, richt, vel, tex, hout, korrel, vlek, mesh } from './vorm.js';

const PI = Math.PI;
const std = (c, r = .7, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...o });
const phys = (c, r, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: r, ...o });

/* ---------- raam: het maanlicht valt door een oud schuifraam, met een tak ervoor ---------- */
export function raam() {
  const c = vel(1024, 1024, g => {
    g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024);
    g.filter = 'blur(5px)'; g.fillStyle = '#fff';
    // twee schuiframen boven elkaar, elk drie ruiten breed en twee hoog; het onderste staat iets voor het bovenste
    const x0 = 250, w = 524, cols = 3, pw = (w - 2 * 14) / cols;
    for (const [y0, h, rows] of [[120, 352, 2], [498, 392, 2]]) { const ph = (h - 14) / rows; for (let i = 0; i < cols; i++) for (let k = 0; k < rows; k++) g.fillRect(x0 + i * (pw + 14), y0 + k * (ph + 14), pw, ph); }
    // tak met blad voor het glas
    g.filter = 'blur(7px)'; g.strokeStyle = g.fillStyle = '#000'; g.lineCap = 'round';
    const tak = (x, y, a, l, t, n) => {
      if (n < 0 || l < 14) return; const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l; g.lineWidth = t; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo((x + x2) / 2 + Math.sin(a) * l * .12, (y + y2) / 2, x2, y2); g.stroke();
      for (let i = 1; i <= 3; i++) { const u = i / 3.4, lx = x + (x2 - x) * u, ly = y + (y2 - y) * u, s = i % 2 ? 1 : -1; g.save(); g.translate(lx, ly); g.rotate(a + s * .9); g.beginPath(); g.ellipse(26, 0, 26, 9, 0, 0, 7); g.fill(); g.restore(); }
      tak(x2, y2, a + .42, l * .72, t * .7, n - 1); tak(x2, y2, a - .5, l * .6, t * .65, n - 1);
    };
    tak(1010, 250, PI * .93, 210, 9, 3); tak(1000, 640, PI * 1.08, 150, 7, 2);
  });
  return new THREE.CanvasTexture(c);
}

/* ---------- tafel ---------- */
export function tafel(table) {
  const h = hout({ w: 2048, h: 512, planks: 4, base: '#8d5b37', seed: 11, knots: 3, grain: 110 });
  const map = tex(h.col), bump = tex(h.bump, { srgb: false });
  const g = rbox(9, .11, 1.95, .016, 3), p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const top = Math.abs(n.getY(i)) > .5;
    // bovenblad: vier planken in de diepte. Voorkant: de nerf loopt door over de rand.
    u.setXY(i, (p.getX(i) + 4.5) / 9, top ? (p.getZ(i) + .975) / 1.95 : 1 - (.055 - p.getY(i)) * .5);
  }
  mesh(g, std('#fff', .46, { map, bumpMap: bump, bumpScale: 1.6, envMapIntensity: .4 }), table).position.set(0, -.055, -.1);
  // regel onder het blad, iets terug, met een schaduwnaad
  { const rg = rbox(9, .22, .05, .008), rp = rg.attributes.position, ru = rg.attributes.uv; for (let i = 0; i < rp.count; i++) ru.setXY(i, (rp.getX(i) + 4.5) / 9, .3 + rp.getY(i) * .5);
    mesh(rg, std('#7a4b2c', .6, { map, bumpMap: bump, bumpScale: 1.2, envMapIntensity: .2 }), table).position.set(0, -.225, .78); }
  mesh(new THREE.BoxGeometry(9, 2, .06), std('#1a0f09', .8), table).position.set(0, -1.11, .72);
}

/* ---------- citroen ---------- */
const poren = () => tex(korrel(256, { seed: 9, dots: 3400, rmin: .7, rmax: 1.9 }), { srgb: false, rep: [5, 3] });
function citroen(seed) {
  const r = rng(seed), k = .9 + r() * .2, g = draai([[0, -1.13], [.07, -1.135], [.16, -1.16], [.3, -1.15], [.52, -1.04], [.78, -.78], [.95, -.4], [1, .02], [.95, .42], [.8, .76], [.56, 1.02], [.36, 1.16], [.24, 1.25], [.18, 1.33], [.13, 1.4], [.06, 1.44], [0, 1.45]].map(q => [q[0] * .1, q[1] * .1 * k]), 40, 56);
  // geen twee gelijk: iets plat aan één kant, iets krom
  const p = g.attributes.position, a = r() * 6, f = .03 + r() * .05, bend = (r() - .5) * .16;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = 1 - f * (.5 + .5 * Math.cos(Math.atan2(z, x) - a)); p.setXYZ(i, x * q + bend * y * y * 8, y, z * q); }
  g.computeVertexNormals();
  // de naad van de draaivorm weer dichtmaken: eerste en laatste kolom delen hun normaal
  const nn = g.attributes.normal, rows = p.count / 41; for (let j = 0; j < rows; j++) { const i0 = j, i1 = 40 * rows + j; const x = nn.getX(i0) + nn.getX(i1), y = nn.getY(i0) + nn.getY(i1), z = nn.getZ(i0) + nn.getZ(i1), l = Math.hypot(x, y, z) || 1; nn.setXYZ(i0, x / l, y / l, z / l); nn.setXYZ(i1, x / l, y / l, z / l); }
  // kleur: groenig bij de steel, dieper geel in het midden
  const c = new Float32Array(p.count * 3), A = new THREE.Color('#f4c412'), B = new THREE.Color('#c9b016'), t = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / (.1 * k), e = Math.max(0, (-y - .82) / .32) ** 1.5 * .9 + Math.max(0, (y - 1.2) / .25) * .35; t.copy(A).lerp(B, Math.min(1, e)); c.set([t.r, t.g, t.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const kroon = tint(put(new THREE.CylinderGeometry(.0045, .007, .007, 10), 0, -.1135 * k, 0), '#4f4a22');
  const o = merge([g, kroon]); o.userData.k = k; return o;
}

/* ---------- boek ---------- */
function boek(w, t, d, kleur, titel, folie = '#e8c98a') {
  const G = new THREE.Group(), b = .007, r = Math.min(.02, t * .34);
  const s = new THREE.Shape(), z = d / 2, y = t / 2;
  s.moveTo(-z, y); s.lineTo(z - r, y); s.absarc(z - r, y - r, r, PI / 2, 0, true); s.lineTo(z, -y + r); s.absarc(z - r, -y + r, r, 0, -PI / 2, true); s.lineTo(-z, -y);
  s.lineTo(-z, -y + b); s.lineTo(z - r, -y + b); s.absarc(z - r, -y + r, r - b, -PI / 2, 0, false); s.lineTo(z - b, y - r); s.absarc(z - r, y - r, r - b, 0, PI / 2, false); s.lineTo(-z, y - b); s.closePath();
  const kaft = new THREE.ExtrudeGeometry(s, { depth: w - .004, bevelEnabled: true, bevelSize: .002, bevelThickness: .002, bevelOffset: -.002, bevelSegments: 2, curveSegments: 8 });
  kaft.rotateY(-PI / 2); kaft.translate(w / 2 - .002, 0, 0);
  // linnen: uv's gewoon uit de plek, de korrel is overal even fijn
  const p = kaft.attributes.position, u = kaft.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, (p.getX(i) + p.getY(i)) * 9, (p.getZ(i) + p.getY(i)) * 9);
  mesh(kaft, std(kleur, .82, { bumpMap: boek.linnen ??= tex(vel(128, 128, g => { g.fillStyle = '#808080'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 128; i += 2) { g.fillStyle = `rgba(0,0,0,${.18 + (i * 7 % 5) * .04})`; g.fillRect(i, 0, 1, 128); g.fillRect(0, i, 128, 1); } }), { srgb: false, rep: [1, 1] }), bumpScale: .5 }), G);
  boek.linnen.wrapS = boek.linnen.wrapT = THREE.RepeatWrapping;
  // boekblok: iets kleiner dan de kaft, met zichtbare bladen aan de drie open kanten
  const bw = w - .03, bt = t - 2 * b - .0015, bd = d - b - .018, blok = new THREE.BoxGeometry(bw, bt, bd), bu = blok.attributes.uv, bp = blok.attributes.position, bn = blok.attributes.normal;
  for (let i = 0; i < bp.count; i++) bu.setXY(i, Math.abs(bn.getX(i)) > .5 ? bp.getZ(i) * 3 : bp.getX(i) * 3, bp.getY(i) / bt + .5);
  boek.blad ??= tex(vel(64, 256, g => { const q = rng(4); g.fillStyle = '#f3ead6'; g.fillRect(0, 0, 64, 256); for (let i = 0; i < 256; i += 2) { g.fillStyle = `rgba(90,70,40,${.1 + q() * .3})`; g.fillRect(0, i, 64, 1); } for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(60,45,25,.28)'; g.fillRect(0, q() * 256 | 0, 64, 2); } }), { rep: [1, 1] });
  boek.blad.wrapS = THREE.RepeatWrapping;
  mesh(blok, std('#fff', .9, { map: boek.blad }), G).position.set(0, 0, (-z + .012 + z - b - .006) / 2);
  // rug: folie met lijnen en een titel
  if (titel) {
    const c = vel(1024, Math.round(1024 * (t - .012) / (w * .8)), (g, W, H) => {
      g.fillStyle = folie; g.textBaseline = 'middle'; g.textAlign = 'center';
      g.fillRect(30, H * .18, 6, H * .64); g.fillRect(44, H * .18, 2, H * .64); g.fillRect(W - 36, H * .18, 6, H * .64); g.fillRect(W - 46, H * .18, 2, H * .64);
      g.font = `600 ${H * .5}px Georgia,"Times New Roman",serif`; g.letterSpacing = H * .06 + 'px'; g.fillText(titel, W / 2, H * .53);
    });
    const l = new THREE.Mesh(new THREE.PlaneGeometry(w * .8, t - .012 - 2 * r * .55), new THREE.MeshStandardMaterial({ map: tex(c), transparent: true, roughness: .35, metalness: .6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    l.position.set(0, 0, z + .0004); l.receiveShadow = true; G.add(l);
  }
  return G;
}

/* ---------- alles wat op tafel staat ---------- */
export function spullen(left, mid) {
  /* schaal */
  const glazuur = phys('#f3ede2', .2, { clearcoat: .7, clearcoatRoughness: .12, vertexColors: true, envMapIntensity: .9 });
  const sg = draai([...glad([[0, .014], [.1, .014]], 4), [.104, 0], [.132, 0], ...glad([[.137, .012], [.2, .052], [.3, .135], [.356, .2], [.372, .243]], 22), [.371, .25], [.366, .254], [.359, .252], ...glad([[.355, .243], [.34, .2], [.286, .138], [.19, .07], [.1, .046], [0, .042]], 22)].map(q => Array.isArray(q) ? q : [q.x, q.y]), 72);
  { const p = sg.attributes.position, c = new Float32Array(p.count * 3), a = new THREE.Color('#ffffff'), b = new THREE.Color('#8f6a49'), t = new THREE.Color(), rr = rng(3);
    for (let i = 0; i < p.count; i++) { const y = p.getY(i), e = Math.min(1, Math.max(0, (y - .243) / .008)); t.copy(a).lerp(b, e * .75); if (y < .002) t.set('#d9c8ad'); c.set([t.r, t.g, t.b], i * 3); } sg.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
  mesh(sg, glazuur, left).position.set(0, 0, .05);
  const sv = vlek(.84, .74, .6); sv.position.set(0, .002, .05); left.add(sv);
  /* citroenen: ze liggen tegen elkaar en tegen de wand van de schaal */
  const schil = phys('#fff', .48, { vertexColors: true, bumpMap: poren(), bumpScale: .55, clearcoat: .25, clearcoatRoughness: .5, envMapIntensity: .7 });
  const C = [80, 205, 322].map((d, i) => { const a = d * PI / 180; return [Math.cos(a) * .14, .172, Math.sin(a) * .14 - .05, 0, -a - PI / 2 + [.3, -.25, .2][i], 1.57 + [.12, -.1, .16][i]]; }); C.push([-.005, .318, -.05, 0, -.3, 1.95]);
  const cg = C.map(([x, y, z, rx, ry, rz], i) => put(citroen(21 + i * 7), x, y, z + .05, rx, ry, rz, i === 3 ? 1.02 : 1));
  mesh(merge(cg), schil, left);
  // steeltje met twee blaadjes aan de bovenste citroen
  { const o = V(-.005, .318, 0), up = V(0, -1, 0).applyEuler(new THREE.Euler(0, -.3, 1.95)), tip = o.clone().addScaledVector(up, .113 * 1.02 * cg[3].userData.k), end = tip.clone().add(V(.035, .05, .0));
    const L = [tint(buis([tip.clone().addScaledVector(up, -.012), tip.clone().add(V(.014, .03, 0)), end], t => .006 - t * .002, 8, 6), '#5b4a24')];
    for (const [d, n, l, w, kl] of [[V(.8, .35, .5), V(-.2, 1, .3), .2, .05, '#3f7038'], [V(.1, .9, -.45), V(-.9, .2, .5), .15, .042, '#4a7d3e']]) L.push(tint(richt(blad(l, w, { fold: .3, curl: -.22, tip: .75, base: .72, nu: 12 }), end, d, n), kl));
    mesh(merge(L), std('#fff', .45, { vertexColors: true, side: THREE.DoubleSide, envMapIntensity: .6 }), left); }
  /* vaas */
  const vg = draai([[0, 0], [.088, 0], ...glad([[.1, .004], [.15, .07], [.158, .14], [.13, .25], [.07, .345], [.057, .4], [.06, .44], [.078, .466]], 34), [.079, .472], [.075, .477], [.069, .476], ...glad([[.066, .468], [.05, .44], [.047, .4], [.06, .345], [.12, .25], [.147, .14], [.14, .07], [.09, .016], [0, .014]], 26)].map(q => Array.isArray(q) ? q : [q.x, q.y]), 64);
  mesh(vg, phys('#1f3540', .14, { clearcoat: 1, clearcoatRoughness: .06, envMapIntensity: 1.1 }), left).position.set(-.62, 0, -.3);
  const vv = vlek(.52, .48, .62); vv.position.set(-.62, .002, -.3); left.add(vv);
  /* tak: een olijftak, met blad in paren en twee zijtakjes */
  { const r = rng(17), parts = [], hoofd = new THREE.CatmullRomCurve3([V(-.62, .05, -.3), V(-.615, .4, -.3), V(-.6, .75, -.3), V(-.69, 1.1, -.26), V(-.56, 1.47, -.3)]);
    parts.push(tint(buis(hoofd, t => .013 - t * .009, 40, 7), '#5a3d26'));
    const bladeren = (curve, from, to, n, len, start = 0) => {
      for (let i = 0; i < n; i++) {
        const u = from + (to - from) * (i + .5) / n, p = curve.getPoint(u), T = curve.getTangent(u), s = (i + start) % 2 ? 1 : -1;
        // opzij en een beetje omhoog, steeds om en om; elk blad net anders gedraaid
        const side = V(s, 0, (r() - .5) * 1.1).normalize(), dir = T.clone().multiplyScalar(.75 + r() * .5).add(side.multiplyScalar(.9)).normalize();
        const up = V((r() - .5) * .8, .35, 1).normalize(), l = len * (.75 + r() * .45) * (1 - u * .25), kl = new THREE.Color('#3d6b3a').lerp(new THREE.Color(r() < .3 ? '#6f9467' : '#2f5a33'), r() * .7);
        parts.push(tint(richt(blad(l, l * .16, { fold: .28, curl: (r() - .3) * .3, tip: .85, base: .85, nu: 9, nv: 2, twist: (r() - .5) * .8 }), p.clone().addScaledVector(dir, .012), dir, up), kl));
      }
    };
    bladeren(hoofd, .3, .985, 15, .21);
    for (const [u0, dx, dy, dz, L] of [[.52, .3, .34, .1, .42], [.72, -.27, .3, .06, .33]]) {
      const p = hoofd.getPoint(u0), tw = new THREE.CatmullRomCurve3([p, p.clone().add(V(dx * .4, dy * .45, dz * .4)), p.clone().add(V(dx * .85, dy * L / .42, dz))]);
      parts.push(tint(buis(tw, t => .006 - t * .003, 12, 5), '#5a3d26')); bladeren(tw, .25, 1, 5, .17, u0 > .6 ? 1 : 0);
    }
    mesh(merge(parts), std('#fff', .5, { vertexColors: true, side: THREE.DoubleSide, envMapIntensity: .5 }), left); }
  /* boeken */
  for (const [i, c, w, ry, t, f] of [[0, '#e6d8bd', .54, .06, 'HET LICHT IN HUIS', '#9a6a2e'], [1, '#2b5c6b', .47, -.1, 'AVONDEN', '#e8c98a'], [2, '#d9583a', .42, .14, 'EMAILLE', '#f6e2bd']]) {
    const k = boek(w, .066, .34, c, t, f); k.position.set(0, .0335 + i * .0675, 0); k.rotation.y = ry; mid.add(k);
  }
  const bv = vlek(.84, .6, .6); bv.position.set(0, .002, .01); mid.add(bv);
  // leeslint uit het bovenste boek
  { const lint = new THREE.Mesh(new THREE.BufferGeometry(), std('#e9b824', .7, { side: THREE.DoubleSide })), P = [], I = [], pts = [[.19, .17, .1], [.214, .169, .1], [.224, .16, .1], [.228, .148, .101], [.229, .139, .102]];
    pts.forEach(([x, y, z], i) => { P.push(x, y, z - .009, x, y, z + .009); if (i) { const a = i * 2 - 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
    lint.geometry.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); lint.geometry.setIndex(I); lint.geometry.computeVertexNormals(); lint.rotation.y = .14; lint.castShadow = true; mid.add(lint); }
  /* kop en schotel, met een lepeltje */
  const Y = .2025 + .0005, por = phys('#f3ede2', .2, { clearcoat: .7, clearcoatRoughness: .12, envMapIntensity: .9 });
  const schotel = draai([[0, .006], [.045, .006], [.048, 0], [.07, 0], ...glad([[.075, .003], [.11, .01], [.14, .022], [.152, .03]], 10), [.153, .034], [.15, .036], ...glad([[.146, .034], [.11, .02], [.078, .012], [.066, .013], [.06, .009], [0, .009]], 12)].map(q => Array.isArray(q) ? q : [q.x, q.y]), 56);
  mesh(schotel, por, mid).position.set(0, Y, 0);
  const kop = draai([[0, .006], [.04, .006], [.043, 0], [.056, 0], ...glad([[.059, .004], [.074, .03], [.088, .07], [.096, .118]], 16), [.0965, .123], [.094, .125], [.091, .123], ...glad([[.089, .116], [.081, .07], [.068, .033], [.05, .016], [0, .013]], 16)].map(q => Array.isArray(q) ? q : [q.x, q.y]), 56);
  mesh(kop, por, mid).position.set(0, Y + .009, 0);
  const oor = buis([[.082, .1, 0], [.108, .108, 0], [.14, .102, 0], [.152, .075, 0], [.138, .045, 0], [.105, .03, 0], [.068, .032, 0]], t => .0095 + Math.sin(t * PI) * .002, 28, 10);
  put(oor, 0, 0, 0, 0, 0, 0, [1, 1, .85]); mesh(oor, por, mid).position.set(0, Y + .009, 0);
  const koffie = new THREE.Mesh(new THREE.CircleGeometry(.0885, 48), phys('#fff', .12, { map: tex(vel(256, 256, g => { const q = g.createRadialGradient(128, 128, 20, 128, 128, 128); q.addColorStop(0, '#2a1308'); q.addColorStop(.8, '#3a1c0d'); q.addColorStop(.93, '#6d3c1c'); q.addColorStop(1, '#b07a44'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); const r = rng(8); for (let i = 0; i < 26; i++) { const a = r() * 7, d = 108 + r() * 14; g.fillStyle = `rgba(214,170,116,${.3 + r() * .4})`; g.beginPath(); g.arc(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 1 + r() * 2.6, 0, 7); g.fill(); } })), clearcoat: 1, envMapIntensity: 1 }));
  koffie.rotation.x = -PI / 2; koffie.position.set(0, Y + .009 + .108, 0); koffie.receiveShadow = true; mid.add(koffie);
  { const staal = std('#d8b46a', .24, { metalness: 1 }), bak = new THREE.SphereGeometry(.022, 20, 12, 0, PI * 2, PI * .5, PI * .5); put(bak, 0, 0, 0, 0, 0, 0, [1, .32, .68]);
    const steel = buis([[.016, -.003, 0], [.05, .002, 0], [.1, .006, 0], [.128, .004, 0]], t => .0032 + t * t * .0028, 12, 6); put(steel, 0, 0, 0, 0, 0, 0, [1, .5, 1]);
    const lepel = mesh(merge([bak, steel]), staal, mid); lepel.material.side = THREE.DoubleSide; lepel.position.set(-.06, Y + .03, .098); lepel.rotation.set(0, .12, .02); }
}

/* ---------- beslag van de lamp ---------- */
export function beslag({ cap, bulb, cable, string, bead, brass }) {
  // messing kelk op het scherm, met twee ringen en een hals
  cap.clear();
  const kelk = draai([[.108, -.078], [.112, -.07], [.108, -.058], [.098, -.052], ...glad([[.094, -.045], [.09, -.01], [.07, .038], [.054, .055]], 12), [.054, .062], [.058, .064], [.058, .07], [.054, .072], [.054, .08], [.058, .082], [.058, .088], [.052, .09], ...glad([[.05, .094], [.04, .12], [.033, .138]], 6), [.033, .15], [.029, .154], [0, .154]].map(q => Array.isArray(q) ? q : [q.x, q.y]), 56);
  mesh(kelk, brass, cap);
  // porseleinen plaatje dat het gat boven in het scherm afsluit
  mesh(put(new THREE.CylinderGeometry(.085, .085, .012, 32), 0, -.084, 0), std('#f4ecd8', .5), cap, false);
  // trekontlasting: zwarte dop met ribbels waar het snoer in verdwijnt
  const dop = draai([[.029, .15], [.03, .156], [.027, .16], [.03, .164], [.027, .168], [.03, .172], [.027, .176], [.03, .18], [.026, .186], [.022, .21], [.0195, .225], [0, .225]], 24);
  mesh(dop, std('#161412', .55), cap);
  // pijpje van kelk naar fitting
  mesh(put(new THREE.CylinderGeometry(.02, .02, .3, 16), 0, -.2, 0), brass, cap);
  // gevlochten strijkijzersnoer
  cable.geometry.dispose(); cable.geometry = new THREE.CylinderGeometry(.018, .018, 5, 14, 1, true);
  const vlecht = vel(64, 64, g => { g.fillStyle = '#6a6a6a'; g.fillRect(0, 0, 64, 64); g.lineWidth = 7; for (const [c, s] of [['#f4f4f4', 1], ['#1c1c1c', -1]]) { g.strokeStyle = c; for (let i = -64; i < 128; i += 16) { g.beginPath(); g.moveTo(i, s > 0 ? 0 : 64); g.lineTo(i + 64, s > 0 ? 64 : 0); g.stroke(); } } });
  cable.material = std('#23201d', .85, { bumpMap: tex(vlecht, { srgb: false, rep: [3, 260] }), bumpScale: 1.2, map: tex(vel(64, 64, g => { g.fillStyle = '#9a9690'; g.fillRect(0, 0, 64, 64); g.lineWidth = 5; g.strokeStyle = '#fff'; for (let i = -64; i < 128; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 64, 64); g.stroke(); } }), { rep: [3, 260] }) });
  // peer: opalen bol met hals, messing schroefdraad en een zwarte fitting
  bulb.geometry.dispose();
  bulb.geometry = draai([[0, -.15], ...glad([[.02, -.1488], [.075, -.13], [.13, -.075], [.15, 0], [.135, .065], [.1, .122], [.066, .17], [.054, .21], [.052, .232]], 40).slice(1)].map(q => Array.isArray(q) ? q : [q.x, q.y]), 48);
  const draad = draai([[.05, .228], [.053, .232], [.049, .238], [.053, .244], [.049, .25], [.053, .256], [.049, .262], [.053, .268], [.05, .274]], 32);
  mesh(draad, brass, bulb, false);
  const fit = draai([[.0, .262], [.058, .262], [.062, .268], [.062, .3], [.066, .303], [.066, .315], [.062, .318], [.062, .36], [.05, .385], [.028, .392], [0, .392]], 32);
  mesh(fit, std('#181614', .45), bulb, false);
  // trekkoord: porseleinen eikel met een messing oogje en een knoop eronder
  bead.geometry.dispose();
  bead.geometry = draai([[0, .066], [.012, .066], ...glad([[.014, .06], [.024, .046], [.046, .022], [.055, -.006], [.05, -.032], [.034, -.05], [.014, -.057]], 24), [0, -.058]].map(q => Array.isArray(q) ? q : [q.x, q.y]).reverse(), 40);
  mesh(draai([[0, .078], [.009, .078], [.013, .074], [.015, .066], [.016, .058], [.013, .056]].reverse(), 20), brass, bead, false);
  mesh(put(new THREE.SphereGeometry(.011, 12, 8), 0, -.064, 0, 0, 0, 0, [1, .8, 1]), string.material, bead, false);
  string.geometry.dispose(); string.geometry = new THREE.CylinderGeometry(.006, .006, 1, 8);
}

/* ---------- mot ---------- */
export function mot() {
  const moth = new THREE.Group(), vleugel = tex(vel(128, 128, g => {
    const r = rng(6); g.fillStyle = '#e9dcc0'; g.fillRect(0, 0, 128, 128);
    for (const [rad, c, lw] of [[34, 'rgba(120,88,52,.55)', 5], [58, 'rgba(120,88,52,.4)', 7], [84, 'rgba(90,64,38,.5)', 5], [108, 'rgba(70,50,30,.6)', 9]]) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); for (let a = 0; a <= 1.6; a += .05) g.lineTo(Math.cos(a) * (rad + Math.sin(a * 9) * 3), Math.sin(a) * (rad + Math.sin(a * 9) * 3)); g.stroke(); }
    g.fillStyle = 'rgba(60,40,24,.8)'; g.beginPath(); g.arc(52, 40, 6, 0, 7); g.fill(); g.fillStyle = '#f6ecd6'; g.beginPath(); g.arc(52, 40, 2.4, 0, 7); g.fill();
    for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(80,58,34,${r() * .25})`; g.fillRect(r() * 128, r() * 128, 2, 1); }
  }));
  const wm = std('#fff', .9, { map: vleugel, side: THREE.DoubleSide, emissive: '#ffdca0', emissiveMap: vleugel, emissiveIntensity: .3 });
  const vorm = pts => { const s = new THREE.Shape(); s.moveTo(0, 0); for (let i = 0; i < pts.length; i += 6) s.bezierCurveTo(...pts.slice(i, i + 6)); const g = new THREE.ShapeGeometry(s, 10), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, Math.abs(p.getX(i)) / .085, (p.getY(i) + .05) / .11); g.rotateX(-PI / 2); return g; };
  const mw = [-1, 1].map(s => {
    const g = new THREE.Group(); moth.add(g);
    // voorvleugel: driehoekig met een ronde punt; achtervleugel: kleiner en ronder
    const voor = vorm([s * .02, .03, s * .07, .062, s * .083, .035, s * .09, .015, s * .06, -.012, s * .012, -.012, 0, -.01, 0, -.004, 0, 0]);
    const achter = vorm([s * .03, -.002, s * .06, -.014, s * .056, -.034, s * .05, -.052, s * .018, -.05, s * .006, -.03, 0, -.02, 0, -.01, 0, 0]);
    achter.translate(0, -.0015, 0); mesh(merge([voor, achter]), wm, g, false, false).position.x = s * .008; return { g, s };
  });
  // behaard lijfje, kop en twee voelsprieten
  const lijf = draai(glad([[0, .03], [.006, .027], [.0095, .014], [.009, 0], [.007, -.02], [.003, -.036], [0, -.04]], 16).map(q => [q.x, q.y]).reverse(), 12); lijf.rotateX(-PI / 2);
  const L = [tint(lijf, '#8b7350'), tint(put(new THREE.SphereGeometry(.008, 10, 8), 0, .001, -.031), '#5d4a30')];
  for (const s of [-1, 1]) L.push(tint(buis([[s * .004, .004, -.036], [s * .016, .012, -.055], [s * .03, .012, -.066]], t => .0016 - t * .0008, 6, 4), '#4a3a26'));
  mesh(merge(L), std('#fff', 1, { vertexColors: true }), moth, false, false);
  return { moth, mw };
}
