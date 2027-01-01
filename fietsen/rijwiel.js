// De onderdelen van de rode fiets, de tulpen, de gereedschapskar en de pomp.
// Elk onderdeel wordt in de groep gebouwd die app.js al heeft, zodat alle reparaties blijven werken.
import * as THREE from 'three';
import { V, rng, tint, put, merge, rbox, draai, glad, buis, blad, vel, tex, mesh, staaf } from './vorm.js';

const PI = Math.PI;
/* ketting: steek en de twee tandwielen horen bij elkaar (17 en 34 tanden) */
export const RA = .0976, RB = .1953, LK = 1.2, STEEK = 2 * PI * RA / 17;

/* ---------- wiel: band met wang en profiel, kastvelg, naaf met flenzen, 36 spaken driemaal gekruist ---------- */
let bandMat;
export function maakWiel(g, m, RW = .8) {
  const spin = new THREE.Group(); g.add(spin);
  bandMat ??= new THREE.MeshStandardMaterial({ roughness: .88, envMapIntensity: .35,
    map: tex(vel(8, 128, (c) => { c.fillStyle = '#242424'; c.fillRect(0, 0, 8, 128); c.fillStyle = '#efe6d2'; c.fillRect(0, 17, 8, 15); c.fillRect(0, 96, 8, 15); c.fillStyle = '#1a1a1a'; c.fillRect(0, 44, 8, 40); })),
    bumpMap: tex(vel(64, 128, (c) => { c.fillStyle = '#808080'; c.fillRect(0, 0, 64, 128); c.fillStyle = '#000'; c.lineWidth = 5; c.strokeStyle = '#000'; for (let x = 0; x < 64; x += 16) { c.beginPath(); c.moveTo(x, 40); c.lineTo(x + 10, 64); c.lineTo(x, 88); c.stroke(); } c.fillRect(0, 62, 64, 3); c.fillStyle = '#a0a0a0'; c.fillRect(0, 17, 64, 2); c.fillRect(0, 109, 64, 2); }), { srgb: false, rep: [44, 1] }), bumpScale: 2.2 });
  bandMat.bumpMap.wrapT = THREE.ClampToEdgeWrapping;
  // doorsnede van de band: hiel, wang, schouder, loopvlak
  const dn = glad([[RW - .112, -.03], [RW - .1, -.046], [RW - .07, -.057], [RW - .034, -.052], [RW - .01, -.032], [RW, 0], [RW - .01, .032], [RW - .034, .052], [RW - .07, .057], [RW - .1, .046], [RW - .112, .03]], 26).map(q => [q.x, q.y]);
  const tg = draai(dn, 96); tg.rotateX(PI / 2);
  const ty = mesh(tg, bandMat, g); ty.userData.b = tg.attributes.position.array.slice();
  // velg met remvlak en velgbed
  const vg = draai([[RW - .108, -.034], [RW - .104, -.04], [RW - .14, -.038], [RW - .166, -.024], [RW - .174, -.008], [RW - .174, .008], [RW - .166, .024], [RW - .14, .038], [RW - .104, .04], [RW - .108, .034], [RW - .128, .02], [RW - .128, -.02], [RW - .108, -.034]].reverse(), 96); vg.rotateX(PI / 2);
  mesh(vg, m.chr, g);
  // naaf
  const naaf = draai([[0, -.125], [.012, -.125], [.012, -.1], [.024, -.1], [.024, -.082], [.016, -.08], [.016, -.062], [.03, -.058], [.056, -.055], [.056, -.047], [.03, -.044], [.027, -.02], [.027, .02], [.03, .044], [.056, .047], [.056, .055], [.03, .058], [.016, .062], [.016, .08], [.024, .082], [.024, .1], [.012, .1], [.012, .125], [0, .125]], 24); naaf.rotateX(PI / 2);
  const L = [naaf], N = 36, rr = RW - .17;
  for (let i = 0; i < N; i++) {
    const a = i / N * PI * 2, s = i % 2 ? 1 : -1, dir = (i >> 1) % 2 ? 1 : -1, b = a + dir * PI / 3;
    const p0 = V(Math.cos(b) * .05, Math.sin(b) * .05, s * (.051 + (dir > 0 ? .006 : -.002))), p1 = V(Math.cos(a) * rr, Math.sin(a) * rr, s * .008);
    L.push(staaf(p0, p1, .0048, 5));
    const n = p1.clone().sub(p0).normalize(); L.push(staaf(p1.clone().addScaledVector(n, -.035), p1, .009, 6));
  }
  mesh(merge(L), m.chr, spin);
  // ventiel met dopje
  mesh(merge([tint(staaf(V(0, -(RW - .17), 0), V(0, -(RW - .25), 0), .009, 8), '#d2a24e'), tint(staaf(V(0, -(RW - .25), 0), V(0, -(RW - .28), 0), .012, 8), '#1b1b1b')]), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .4, metalness: .5 }), spin);
  // twee reflectoren tussen de spaken
  const refl = new THREE.MeshStandardMaterial({ color: '#ff8a1f', roughness: .25, emissive: '#ff7a10', emissiveIntensity: .35 });
  for (const a of [.55, .55 + PI]) { const r = mesh(rbox(.15, .05, .026, .012, 2), refl, spin); r.position.set(Math.cos(a) * .46, Math.sin(a) * .46, 0); r.rotation.z = a; }
  return { g, spin, ty, v: 0 };
}

/* ---------- tandwiel als platte vorm met echte tanden; dal 0 ligt op hoek 'fase' ---------- */
function tandwiel(n, rp, fase, dik, gaten) {
  const s = new THREE.Shape(), rv = rp - .0105, rt = rp + .011, st = PI * 2 / n;
  for (let i = 0; i < n; i++) {
    const a = fase + i * st;
    for (const [da, r] of [[-.5, rt - .004], [-.36, rp - .003], [-.14, rv], [.14, rv], [.36, rp - .003], [.5, rt - .004]].slice(i ? 1 : 0)) { const x = Math.cos(a + da * st) * r, y = Math.sin(a + da * st) * r; (i === 0 && da === -.5) ? s.moveTo(x, y) : s.lineTo(x, y); }
  }
  s.closePath(); gaten?.(s);
  const g = new THREE.ExtrudeGeometry(s, { depth: dik, bevelEnabled: true, bevelSize: .0025, bevelThickness: .0025, bevelSegments: 1, curveSegments: 10 }); g.translate(0, 0, -dik / 2); return g;
}
export function maakCrank(crank, m) {
  // kettingblad met vijf armen: de tanden staan precies in de schakels
  const blad5 = tandwiel(34, RB, PI / 2 + LK / RB, .012, s => {
    for (let i = 0; i < 5; i++) { const a0 = i * PI * 2 / 5 + .2, a1 = (i + 1) * PI * 2 / 5 - .2, h = new THREE.Path(); h.absarc(0, 0, .152, a0, a1, false); h.absarc(0, 0, .07, a1 - .12, a0 + .12, true); h.closePath(); s.holes.push(h); }
  });
  mesh(blad5, m.sun, crank).position.z = .1;
  const as = new THREE.CylinderGeometry(.03, .03, .34, 16); as.rotateX(PI / 2);
  const dop = draai([[0, 0], [.05, 0], [.055, .008], [.05, .02], [.03, .026], [0, .026]], 20); dop.rotateX(PI / 2);
  mesh(merge([as, put(dop.clone(), 0, 0, .165), put(dop, 0, 0, -.165, PI)]), m.chr, crank);
  for (const s of [1, -1]) {
    // crankarm: smal bij de trapper, breed bij de as
    const sh = new THREE.Shape(); sh.absarc(0, 0, .042, 0, PI, false); sh.lineTo(-.026, -.43); sh.absarc(0, -.43, .026, PI, 2 * PI, false); sh.lineTo(.042, 0);
    const arm = new THREE.ExtrudeGeometry(sh, { depth: .022, bevelEnabled: true, bevelSize: .006, bevelThickness: .006, bevelSegments: 2, curveSegments: 10 }); arm.translate(0, 0, -.011);
    const a = mesh(arm, m.chr, crank); a.position.z = s * .155; a.rotation.z = s > 0 ? 0 : PI;
    // bloktrapper
    const p = new THREE.Group(); p.position.set(0, -s * .43, s * .265); crank.add(p); p.userData.pd = 1;
    const as2 = new THREE.CylinderGeometry(.014, .014, .2, 10); as2.rotateX(PI / 2);
    mesh(merge([as2, put(rbox(.25, .028, .012, .005, 2), 0, 0, .082), put(rbox(.25, .028, .012, .005, 2), 0, 0, -.082)]), m.chr, p);
    mesh(merge([put(rbox(.085, .05, .15, .014, 2), .075, 0, 0), put(rbox(.085, .05, .15, .014, 2), -.075, 0, 0)]), m.rub, p);
    mesh(merge([put(rbox(.012, .03, .1, .004, 2), .12, 0, 0), put(rbox(.012, .03, .1, .004, 2), -.12, 0, 0)]), m.sun, p);
  }
}
/* achtertandwiel met vrijloop, draait mee met het wiel */
export function maakTandwiel(spin, m) {
  const g = tandwiel(17, RA, -PI / 2 + (2 * LK + PI * RB) / RA, .01);
  const vr = new THREE.CylinderGeometry(.06, .06, .05, 20); vr.rotateX(PI / 2);
  mesh(merge([g, put(vr, 0, 0, -.025)]), m.steel, spin).position.z = .1;
}
/* één schakel: rol met twee lipjes */
export function schakel() {
  const rol = new THREE.CylinderGeometry(.0115, .0115, .024, 8); rol.rotateX(PI / 2);
  return merge([rol, put(rbox(STEEK * 1.12, .021, .004, .008, 2), 0, 0, .014), put(rbox(STEEK * 1.12, .021, .004, .008, 2), 0, 0, -.014)]);
}

/* ---------- zadel: leren dek op een veren onderstel ---------- */
export function maakZadel(sad, m) {
  const nu = 30, nv = 14, P = [], I = [], ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const punt = (u, v) => {
    let W = .205 + (.04 - .205) * ss(.16, .8, u); W *= 1 - Math.pow(1 - Math.min(1, u / .13), 2.5) * .42; if (u > .9) W *= Math.sqrt(Math.max(0, 1 - ((u - .9) / .1) ** 2));
    const fm = 1.72 + .35 * u, f = v * fm, D = .09 - .035 * u, yt = .325 + .034 * (2 * u - 1.1) ** 2 + .03 * (1 - u) ** 3 - (u > .9 ? (u - .9) * .35 : 0);
    return [-.35 + .71 * u, yt - D * (1 - Math.cos(f)), W * Math.sin(f)];
  };
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) P.push(...punt(i / nu, j / nv * 2 - 1));
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
  const dek = new THREE.BufferGeometry(); dek.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); dek.setIndex(I); dek.computeVertexNormals();
  const leer = m.tan.clone(); leer.side = THREE.DoubleSide; leer.roughness = .5;
  mesh(dek, leer, sad);
  // klinknagels: vijf achter, twee bij de neus
  const kn = []; for (const v of [-.74, -.4, 0, .4, .74]) { const p = punt(.045, v); kn.push(put(new THREE.SphereGeometry(.013, 10, 8), p[0], p[1] + .004, p[2], 0, 0, 0, [1, .55, 1])); } for (const v of [-.42, .42]) { const p = punt(.88, v); kn.push(put(new THREE.SphereGeometry(.011, 10, 8), p[0], p[1] + .003, p[2], 0, 0, 0, [1, .55, 1])); }
  mesh(merge(kn), m.sun, sad);
  // onderstel: twee draden van neus naar achter, achterbrug, twee schroefveren, klem op de pen
  const L = [];
  for (const s of [-1, 1]) {
    L.push(buis([[.3, .285, s * .012], [.12, .2, s * .03], [-.08, .185, s * .045], [-.24, .215, s * .1]], .009, 20, 6));
    const veer = []; for (let k = 0; k <= 60; k++) { const a = k / 60 * PI * 2 * 5; veer.push(V(-.245 + Math.cos(a) * .034, .105 + k / 60 * .125, s * .1 + Math.sin(a) * .034)); }
    L.push(buis(veer, .0085, 120, 6)); L.push(staaf(V(-.245, .09, s * .1), V(-.245, .105, s * .1), .02, 8), staaf(V(-.245, .23, s * .1), V(-.245, .25, s * .1), .022, 8));
    L.push(buis([[-.245, .095, s * .1], [-.14, .1, s * .07], [-.05, .17, s * .04]], .009, 12, 6));
  }
  L.push(buis([[-.25, .25, -.135], [-.3, .262, -.07], [-.315, .268, 0], [-.3, .262, .07], [-.25, .25, .135]], .011, 16, 6), put(rbox(.1, .05, .11, .012, 2), -.04, .18, 0, 0, 0, .2));
  mesh(merge(L), m.chr, sad);
}

/* ---------- koplamp: verchroomde kogel met glas ---------- */
export function maakKoplamp(lamp, m, lens) {
  const huis = draai([[0, .045], ...glad([[.022, .047], [.06, .075], [.082, .13], [.088, .19], [.088, .215]], 18).map(q => [q.x, q.y]), [.094, .217], [.096, .226], [.094, .238], [.086, .24], [.08, .232]], 32); huis.rotateZ(-PI / 2);
  mesh(huis, m.chr, lamp);
  const glas = draai([[0, .252], ...glad([[.02, .2515], [.05, .247], [.075, .238], [.086, .23]], 8).map(q => [q.x, q.y])].reverse(), 28); glas.rotateZ(-PI / 2);
  mesh(glas, lens, lamp, false);
  // beugel met bout naar het balhoofd
  mesh(merge([put(rbox(.11, .03, .06, .008, 2), .045, -.05, 0, 0, 0, -.5), put(rbox(.05, .07, .07, .01, 2), 0, -.04, 0)]), m.blk, lamp);
  mesh(put(new THREE.CylinderGeometry(.014, .014, .09, 8), .09, -.03, 0, PI / 2), m.chr, lamp);
}

/* ---------- spatbord: gebogen plaat met omgezette rand, stangen naar de as, wit eind met reflector achter ---------- */
export function maakSpatbord(grp, m, cx, cy, a0, a1, achter, RW = .8) {
  const R = RW + .052, nu = 44, nv = 8, P = [], I = [], C = [], zw = new THREE.Color('#1b1b1b'), wit = new THREE.Color('#f3eee2');
  for (let i = 0; i <= nu; i++) { const a = a0 + (a1 - a0) * i / nu; for (let j = 0; j <= nv; j++) { const t = j / nv * 2 - 1, r = R - t * t * .034 - Math.pow(Math.abs(t), 6) * .02; P.push(cx + Math.cos(a) * r, cy + Math.sin(a) * r, t * .083); const c = achter && a > a1 - .4 ? wit : zw; C.push(c.r, c.g, c.b); } }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
  mesh(g, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .35, clearcoat: .6, clearcoatRoughness: .2, side: THREE.DoubleSide }), grp);
  const L = [], ax = V(cx, cy, 0);
  for (const a of achter ? [a1 - .22, a1 - .95] : [a0 + .12]) for (const s of [-1, 1]) L.push(staaf(V(cx, cy, s * .105), V(cx + Math.cos(a) * (R - .03), cy + Math.sin(a) * (R - .03), s * .082), .0075, 6), put(new THREE.SphereGeometry(.014, 8, 6), cx + Math.cos(a) * (R - .03), cy + Math.sin(a) * (R - .03), s * .084));
  mesh(merge(L), m.chr, grp);
  if (achter) { const r = mesh(rbox(.025, .1, .07, .01, 2), new THREE.MeshStandardMaterial({ color: '#d8202a', roughness: .25, emissive: '#a00810', emissiveIntensity: .4 }), grp); const a = a1 - .16; r.position.set(cx + Math.cos(a) * (R + .012), cy + Math.sin(a) * (R + .012), 0); r.rotation.z = a; }
}

/* ---------- bel ---------- */
export function maakBel(bell, m) {
  mesh(draai([[.092, -.004], [.095, .002], [.092, .01], ...glad([[.09, .016], [.082, .05], [.055, .08], [.02, .092], [0, .093]], 14).map(q => [q.x, q.y])], 32), m.sun, bell);
  mesh(merge([new THREE.CylinderGeometry(.08, .086, .016, 28), put(draai([[0, 0], [.014, 0], [.018, .008], [.012, .018], [0, .02]], 12), 0, .092, 0), put(rbox(.075, .014, .03, .006, 2), .105, .004, .02, 0, .3, 0), put(rbox(.03, .05, .05, .008, 2), 0, -.03, 0)]), m.chr, bell);
}

/* ---------- tulpen in het krat ---------- */
function bloemblad(th, R, H, open) {
  const nu = 8, nv = 4, P = [], I = [];
  for (let i = 0; i <= nu; i++) { const u = i / nu, r = R * (.3 + .7 * Math.sin(PI * Math.min(u * .7 + .06, 1))) * (1 + open * u * u), f = .98 * Math.sqrt(1 - u ** 3) * (.4 + .6 * Math.min(1, u * 3));
    for (let j = 0; j <= nv; j++) { const v = j / nv * 2 - 1, a = th + v * f, rr = r * (1 - .06 * v * v); P.push(Math.cos(a) * rr, H * u * (1 - .04 * v * v), Math.sin(a) * rr); } }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
export function maakTulpen(crate, cx, cy) {
  const kl = ['#e8323a', '#ff8a5c', '#f7f0e4', '#e8323a', '#ef6fa0', '#ffb02e'], L = [], r = rng(23), groen = ['#4c8c46', '#3f7a3f', '#5b9a4c'];
  for (let i = 0; i < 15; i++) {
    const a = i * 2.4, rad = .05 + .016 * i, x = cx + Math.cos(a) * rad * 1.3, z = Math.sin(a) * rad * .9, h = .5 + ((i * 7) % 5) * .05, tx = x + Math.cos(a) * .09, tz = z * 1.3, top = V(tx, cy + h - .02, tz), voet = V(x, cy + .06, z);
    const mid = voet.clone().lerp(top, .55).add(V(Math.cos(a) * .02, 0, Math.sin(a) * .02));
    L.push(tint(buis([voet, mid, top], t => .0125 - t * .003, 10, 6), groen[i % 3]));
    // twee lange bladeren die om de steel vouwen
    for (let k = 0; k < 2; k++) { const b = a + 1.3 + k * 2.6 + r(), d = V(Math.cos(b) * .42, 1, Math.sin(b) * .42), l = h * (.72 - k * .18); L.push(tint(put(blad(l, .05, { fold: .55, curl: -.35 + r() * .2, tip: .7, base: .6, nu: 10, nv: 2, twist: (r() - .5) * 1.4 }), 0, 0, 0), groen[(i + k) % 3])); const g = L[L.length - 1], zz = d.normalize(), xx = V(-Math.sin(b), 0, Math.cos(b)), yy = new THREE.Vector3().crossVectors(zz, xx); g.applyMatrix4(new THREE.Matrix4().makeBasis(xx, yy, zz).setPosition(voet.x, voet.y + .04 + k * .05, voet.z)); }
    const c = new THREE.Color(kl[i % 6]), open = r() * .35, kop = [];
    for (let k = 0; k < 6; k++) { const g = bloemblad(k * PI / 3 + r() * .15, (k % 2 ? .05 : .057), (k % 2 ? .148 : .155) * (.92 + r() * .16), open * (k % 2 ? .6 : 1)); kop.push(tint(g, '#' + c.clone().offsetHSL(0, 0, (k % 2 ? -.035 : .02)).getHexString())); }
    kop.push(tint(put(new THREE.SphereGeometry(.022, 8, 6), 0, .012, 0), groen[0]));
    const kg = merge(kop); put(kg, top.x, top.y, top.z, Math.sin(a) * .16, 0, -Math.cos(a) * .2); L.push(kg);
  }
  return mesh(merge(L), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, side: THREE.DoubleSide, envMapIntensity: .5 }), crate);
}

/* ---------- gereedschapskar ---------- */
export function maakKar(c, m) {
  mesh(merge([put(rbox(1.05, 1.13, .62, .035, 3), 0, .785, 0), ...[0, 1, 2, 3].map(i => put(rbox(.96, .235, .04, .016, 2), 0, .385 + i * .265, .305)), put(rbox(1.05, .07, .06, .02, 2), 0, .2, .3)]), m.red, c);
  const chr = [], zw = [put(rbox(1.16, .05, .72, .02, 2), 0, 1.375, 0), put(rbox(1.0, .012, .56, .004, 1), 0, 1.405, 0)];
  for (let i = 0; i < 4; i++) { chr.push(put(buis([[-.26, 0, 0], [-.24, 0, .035], [.24, 0, .035], [.26, 0, 0]], .013, 12, 6), 0, .43 + i * .265, .325)); zw.push(put(rbox(.12, .05, .006, .004, 1), .34, .385 + i * .265, .327)); }
  // duwbeugel opzij
  chr.push(buis([[.525, 1.2, -.2], [.64, 1.22, -.2], [.64, 1.22, .2], [.525, 1.2, .2]], .016, 16, 6));
  // zwenkwielen met vork
  for (const a of [-1, 1]) for (const b of [-1, 1]) { const x = a * .43, z = b * .24; chr.push(put(new THREE.CylinderGeometry(.03, .03, .03, 10), x, .2, z), put(rbox(.012, .12, .07, .004, 1), x, .13, z + .038), put(rbox(.012, .12, .07, .004, 1), x, .13, z - .038)); const w = new THREE.CylinderGeometry(.085, .085, .05, 18); w.rotateX(PI / 2); zw.push(put(w, x + .03, .085, z)); }
  mesh(merge(chr), m.chr, c); mesh(merge(zw), m.blk, c);
  // blik met gereedschap en een mok
  const kl = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .45, metalness: .15 }), L = [];
  L.push(tint(put(draai([[0, 0], [.085, 0], [.088, .008], [.088, .23], [.092, .236], [.088, .242], [.08, .24], [.08, .012], [0, .012]], 24), -.32, 1.41, .05), '#ffcb1f'));
  const steel = '#cfd6da';
  for (const [dx, dz, h, k, lean] of [[-.03, .02, .5, '#d4222a', -.16], [.03, -.02, .44, '#22427f', .12], [.0, .04, .4, '#1b1b1b', .05]]) { const o = V(-.32 + dx, 1.44, .05 + dz), t = V(-.32 + dx + lean, 1.44 + h, .05 + dz * 2); L.push(tint(staaf(o, o.clone().lerp(t, .6), .008, 6), steel), tint(staaf(o.clone().lerp(t, .6), t, .024, 10, .02), k)); }
  { const o = V(-.36, 1.44, .02), t = V(-.47, 1.93, -.02), n = t.clone().sub(o).normalize(); L.push(tint(staaf(o, t, .013, 6), steel)); const kop = new THREE.TorusGeometry(.038, .014, 6, 14, 4.6); kop.rotateZ(2.4); kop.translate(t.x - .02, t.y + .03, t.z); L.push(tint(kop, steel)); }
  L.push(tint(put(draai([[0, 0], [.058, 0], [.064, .01], [.072, .15], [.068, .152], [.062, .02], [0, .016]], 24), .3, 1.41, .1), '#fff8ee'), tint(put(buis([[.066, .125, 0], [.1, .13, 0], [.118, .095, 0], [.1, .05, 0], [.064, .04, 0]], .011, 14, 6), .3, 1.41, .1), '#fff8ee'), tint(put(new THREE.CylinderGeometry(.063, .063, .004, 20), .3, 1.535, .1), '#3a1d0e'));
  // poetsdoek over de rand
  { const g = new THREE.PlaneGeometry(.3, .34, 6, 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setZ(i, Math.sin(p.getX(i) * 20) * .008); if (y < 0) { p.setZ(i, p.getZ(i) + y * .0); } } g.rotateX(-PI / 2); const q = g.attributes.position; for (let i = 0; i < q.count; i++) { const z = q.getZ(i); if (z > .06) q.setXYZ(i, q.getX(i), q.getY(i) - (z - .06) * .95, .06 + (z - .06) * .15); } g.computeVertexNormals(); L.push(tint(put(g, .02, 1.412, .3), '#f4f0e6')); }
  const o = mesh(merge(L), kl, c); o.material.side = THREE.DoubleSide;
}

/* ---------- vloerpomp ---------- */
export function maakPomp(p, m) {
  mesh(merge([put(rbox(.56, .035, .12, .012, 2), 0, .02, 0), put(rbox(.13, .03, .2, .01, 2), 0, .02, 0), put(new THREE.CylinderGeometry(.075, .085, .08, 20), 0, .075, 0), put(new THREE.CylinderGeometry(.062, .062, .03, 20), 0, 1.0, 0), put(rbox(.13, .022, .1, .008, 2), -.21, .045, 0), put(rbox(.13, .022, .1, .008, 2), .21, .045, 0)]), m.blk, p);
  mesh(put(new THREE.CylinderGeometry(.054, .054, .9, 24), 0, .55, 0), m.sun, p);
  const zuiger = new THREE.CylinderGeometry(.013, .013, .34, 8); zuiger.translate(0, 1.16, 0);
  const klok = new THREE.CylinderGeometry(.075, .075, .03, 24); klok.rotateX(PI / 2); klok.translate(0, .2, .075);
  mesh(merge([zuiger, klok, put(new THREE.CylinderGeometry(.03, .03, .06, 12), 0, 1.33, 0)]), m.chr, p);
  const wijzer = new THREE.Mesh(new THREE.CircleGeometry(.066, 24), new THREE.MeshBasicMaterial({ map: tex(vel(96, 96, g => { g.fillStyle = '#fffaf0'; g.beginPath(); g.arc(48, 48, 48, 0, 7); g.fill(); g.strokeStyle = '#1b1b1b'; g.lineWidth = 3; for (let i = 0; i <= 10; i++) { const a = PI * .8 + i / 10 * PI * 1.4; g.beginPath(); g.moveTo(48 + Math.cos(a) * 34, 48 + Math.sin(a) * 34); g.lineTo(48 + Math.cos(a) * 42, 48 + Math.sin(a) * 42); g.stroke(); } g.strokeStyle = '#d4222a'; g.lineWidth = 6; g.beginPath(); g.arc(48, 48, 38, PI * 1.9, PI * 2.2); g.stroke(); g.lineWidth = 4; g.beginPath(); g.moveTo(48, 48); g.lineTo(30, 24); g.stroke(); g.fillStyle = '#1b1b1b'; g.beginPath(); g.arc(48, 48, 5, 0, 7); g.fill(); })) })); wijzer.position.set(0, .2, .0915); p.add(wijzer);
  // handvat met twee grepen
  const greep = draai([[0, 0], [.03, 0], [.036, .015], [.034, .06], [.038, .11], [.034, .16], [.02, .17], [0, .17]], 14);
  mesh(merge([put(greep.clone(), .03, 1.36, 0, 0, 0, -PI / 2), put(greep, -.03, 1.36, 0, 0, 0, PI / 2)]), m.tan, p);
  // slang met ventielkop, in de klem langs de cilinder
  mesh(merge([buis([[.0, .09, .07], [.22, .05, .16], [.4, .06, -.02], [.3, .3, -.1], [.1, .62, -.075], [.06, .86, -.07]], .016, 40, 8), put(rbox(.05, .06, .05, .01, 2), .03, .86, -.065)]), m.blk, p);
  mesh(put(new THREE.CylinderGeometry(.02, .016, .07, 10), .06, .91, -.07), new THREE.MeshStandardMaterial({ color: '#d2a24e', roughness: .3, metalness: 1 }), p);
}

/* ---------- zachte gloed op het onderdeel dat in de lijst of op de fiets wordt aangewezen ---------- */
export function maakGloed(bike) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(vel(128, 128, g => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,246,210,.95)'); q.addColorStop(.35, 'rgba(255,236,170,.5)'); q.addColorStop(1, 'rgba(255,230,150,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); })), transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
  s.renderOrder = 5; s.visible = false; bike.add(s); let a = 0;
  return { tick(dt, p) { if (p) s.position.copy(p); a += ((p ? 1 : 0) - a) * Math.min(1, dt * 10); s.visible = a > .01; s.material.opacity = a * .75; s.scale.setScalar(.95 + .3 * a); } };
}
