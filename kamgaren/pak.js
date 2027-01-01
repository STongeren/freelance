// Het colbert. Elk patroondeel is één net van punten dat twee standen kent: plat op de snijtafel en
// gedragen op de paspop. Daartussen vliegt en buigt het. De stof heeft dikte: buitenkant, binnenkant en rand.
import * as THREE from 'three';
import { TEGEL } from './weefsel.js';

export const DIKTE = .0024, TAFEL = .9, POP = [3, .5];
const H = DIKTE / 2, PI = Math.PI, rad = d => d * PI / 180;
const sat = x => x < 0 ? 0 : x > 1 ? 1 : x, lerp = (a, b, t) => a + (b - a) * t;
export const sm = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const spow = (v, e) => v < 0 ? -((-v) ** e) : v ** e;
const cr = (a, b, c, d, t) => .5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);

/* ---------- de romp: doorsnede per hoogte (y, halve breedte, diepte voor, diepte achter, hoekigheid) ---------- */
const K = [
  [.740, .184, .128, .118, 2.6], [.800, .182, .128, .120, 2.6], [.880, .177, .125, .121, 2.6], [.970, .165, .117, .110, 2.6], [1.060, .152, .110, .100, 2.6],
  [1.160, .160, .120, .103, 2.6], [1.260, .174, .131, .110, 2.6], [1.320, .177, .127, .112, 2.5], [1.370, .186, .117, .108, 2.4], [1.400, .198, .106, .102, 2.3],
  [1.418, .205, .098, .096, 2.2], [1.432, .201, .092, .091, 2.2], [1.445, .184, .086, .087, 2.2], [1.457, .158, .080, .083, 2.2], [1.468, .128, .075, .079, 2.2], [1.478, .098, .070, .075, 2.2], [1.486, .078, .066, .072, 2.2]];
const UM = K.length - 1, PS = 16, PN = UM * PS + 1, PT = new Float64Array(PN * 8), YTOP = K[UM][0], YZOOM = K[0][0];
for (let k = 0; k < PN; k++) { const u = k / PS, i = Math.min(UM - 1, Math.floor(u)), t = u - i, a = K[Math.max(0, i - 1)], b = K[i], c = K[i + 1], d = K[Math.min(UM, i + 2)]; for (let q = 0; q < 5; q++) PT[k * 8 + q] = cr(a[q], b[q], c[q], d[q], t); }
for (let k = 0; k < PN; k++) { const a = Math.max(0, k - 1) * 8, b = Math.min(PN - 1, k + 1) * 8, dy = PT[b] - PT[a]; for (let q = 1; q < 4; q++) PT[k * 8 + 4 + q] = (PT[b + q] - PT[a + q]) / dy; }
const Q = {};
function prof(u, o) {
  const k = Math.max(0, Math.min(UM, u)) * PS, i = Math.min(PN - 2, Math.floor(k)), f = k - i, a = i * 8, b = a + 8, g = q => PT[a + q] + (PT[b + q] - PT[a + q]) * f;
  o.y = g(0); o.a = g(1); o.bf = g(2); o.bb = g(3); o.n = g(4); o.da = g(5); o.dbf = g(6); o.dbb = g(7); return o;
}
function uVanY(y) { let lo = 0, hi = PN - 1; if (y <= PT[0]) return 0; if (y >= PT[hi * 8]) return UM; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (PT[m * 8] <= y) lo = m; else hi = m; } return (lo + (y - PT[lo * 8]) / (PT[hi * 8] - PT[lo * 8])) / PS; }
/* punt op de romp bij hoek th (0 = midden voor) en hoogte u, met afstand off van het oppervlak */
function ring(th, u, off, o) {
  prof(u, Q); const s = Math.sin(th), c = Math.cos(th), e = 2 / Q.n, ax = spow(s, e), cz = spow(c, e), b = c >= 0 ? Q.bf : Q.bb, db = c >= 0 ? Q.dbf : Q.dbb;
  let nx = spow(ax, Q.n - 1) / Q.a, nz = spow(cz, Q.n - 1) / b, ny = -(s * s * Q.da / Q.a + c * c * db / b); const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
  o.x = Q.a * ax + nx * off; o.y = Q.y + ny * off; o.z = b * cz + nz * off; o.nx = nx; o.ny = ny; o.nz = nz; return o;
}
/* punt op de voorkant, recht van voren aangewezen met x en y */
function front(x, y, off, o) {
  prof(uVanY(y), Q); const t = Math.max(-.9995, Math.min(.9995, x / Q.a)), at = Math.abs(t), zz = (1 - at ** Q.n) ** (1 / Q.n);
  let nx = spow(t, Q.n - 1) / Q.a, nz = zz ** (Q.n - 1) / Q.bf, ny = -(at ** Q.n * Q.da / Q.a + zz ** Q.n * Q.dbf / Q.bf); const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
  o.x = t * Q.a + nx * off; o.y = Q.y + ny * off; o.z = Q.bf * zz + nz * off; o.nx = nx; o.ny = ny; o.nz = nz; return o;
}
function thetaVan(x, u) { prof(u, Q); const t = Math.max(-1, Math.min(1, x / Q.a)); return Math.asin(spow(t, Q.n / 2)); }
function inRomp(x, y, z) { if (y >= YTOP || y <= YZOOM) return false; prof(uVanY(y), Q); return Math.abs(x / Q.a) ** Q.n + Math.abs(z / (z >= 0 ? Q.bf : Q.bb)) ** Q.n < 1; }
/* langs de romp omlaag vanaf de hals, d meter ver: geeft de hoogte u */
const A1 = {};
function omlaag(th, d) { let u = UM, acc = 0; ring(th, u, 0, A1); let px = A1.x, py = A1.y, pz = A1.z; while (u > 0) { ring(th, u - .04, 0, A1); const l = Math.hypot(A1.x - px, A1.y - py, A1.z - pz); if (acc + l >= d) return u - .04 * (d - acc) / l; acc += l; u -= .04; px = A1.x; py = A1.y; pz = A1.z; } return 0; }

/* ---------- maten van het colbert ---------- */
const YK = 1.105, XK = -.022, HEL = .090 / .381;                   // bovenste knoop en de helling van de omslaglijn
const YW = .975, randX = y => y >= YK ? XK + (y - YK) * HEL : y < YW ? XK + .078 * (1 - Math.sqrt(Math.max(0, 1 - ((YW - y) / (YW - YZOOM)) ** 2.2))) : XK;
const offP = (x, y) => .0065 * (1 - sm(.02, .085, x)) * (1 - sm(1.22, 1.34, y)); // het linkerpand ligt over het rechter
const BP = [XK, YK], GT = [XK + .09 * .815, YK + .381 * .815], G = [XK + .09 * .80, YK + .381 * .80], N2 = [.068, YTOP];
const GR = [Math.cos(rad(-20)), Math.sin(rad(-20))], VP = [G[0] + .040 * GR[0], G[1] + .040 * GR[1]], CE = [VP[0] + .034 * Math.cos(rad(60)), VP[1] + .034 * Math.sin(rad(60))];
const PUNT = [[G[0] + .084 * GR[0], G[1] + .084 * GR[1]]];
const THN = thetaVan(N2[0], UM);
const SCHARNIER = .15, BOOG = .03;

function net(nu, nv, f, sp = 1) {
  const P = new Float32Array(nu * nv * 3), o = {};
  for (let j = 0, k = 0; j < nv; j++) for (let i = 0; i < nu; i++, k += 3) { f(i / (nu - 1), j / (nv - 1), o, i, j); P[k] = o.x * sp; P[k + 1] = o.y; P[k + 2] = o.z; }
  return P;
}
const NUV = 25, NVV = 49, NUR = 37;
const zijHoek = y => rad(90 + 10 * (1 - sm(1.30, 1.41, y)));
/* zachte plooien in het voorpand: trek vanuit de gesloten knoop; alleen naar binnen, zodat niets door de zakken steekt */
function plooi(x, y) {
  const dx = Math.abs(x), dy = y - YK, r = Math.hypot(dx, dy), hk = Math.atan2(dy, dx + 1e-6);
  const d = -.0045 * Math.exp(-r / .08) * sm(.014, .05, r) * (.5 + .5 * Math.cos(4 * hk - .5));
  return d;
}
const zoomOp = s => s > .72 ? .042 * ((s - .72) / .28) ** 2 : 0; // de zoom loopt rond omhoog naar de voorrand
const voorpand = sp => net(NUV, NVV, (s, v, o) => { const y = prof(v * UM, Q).y + zoomOp(s) * (1 - sm(0, .2, v)), u = uVanY(y); ring(lerp(zijHoek(y), thetaVan(randX(y), u), s), u, 0, o); const f = (sp > 0 ? offP(o.x, y) : 0) + plooi(o.x, y); o.x += o.nx * f; o.y += o.ny * f; o.z += o.nz * f; }, sp);
const rugpand = () => net(NUR, NVV, (s, v, o) => { const u = v * UM, t = zijHoek(prof(u, Q).y); ring(t + s * (2 * PI - 2 * t), u, 0, o); });

/* mouw: een koker langs de arm. De kop draait om een punt in de oksel: elke ring begint daar en eindigt op de lijn
   die uit de schouder komt, even boven de schoudernaad (de opgerolde kop), en dan recht omlaag valt. */
const MY = [1.30, 1.1863, 1.0725, .9588, .845], MCX = [.193, .200, .208, .216, .224], MCZ = [-.002, .002, .012, .030, .052], MRX = [.050, .048, .045, .042, .0385], MRZ = [.066, .062, .056, .050, .045];
const OKS = [.143, 1.30], KOP = rad(76);
const tab = (T, q) => { const i = Math.min(3, Math.floor(q)), t = q - i; return cr(T[Math.max(0, i - 1)], T[i], T[i + 1], T[Math.min(4, i + 2)], t); };
const NUM = 29, NC = 12, NVM = NC + 37;
function mouwRing(j, o) {
  if (j < NC) { const tau = KOP * (1 - j / NC), r = (.100 + .043 * sm(0, rad(66), tau) - .009 * sm(rad(66), KOP, tau)) / 2; o.ux = Math.cos(tau); o.uy = Math.sin(tau); o.cx = OKS[0] + r * o.ux; o.cy = OKS[1] + r * o.uy; o.rx = r; o.rz = .066 - .006 * sm(rad(30), KOP, tau); o.cz = -.002; }
  else { const q = (j - NC) / (NVM - 1 - NC) * 4; o.cx = tab(MCX, q); o.cy = tab(MY, q); o.cz = tab(MCZ, q); o.rx = tab(MRX, q); o.rz = tab(MRZ, q); o.ux = 1; o.uy = 0; }
  return o;
}
/* plooien in de mouw: drie zachte vouwen aan de binnenkant van de elleboog, schuin, en een paar onder de oksel */
function mouwPlooi(ph, y) {
  const w = Math.max(0, Math.cos(ph - 2.0)) ** 1.5, e = Math.exp(-(((y - 1.075) / .075) ** 2));
  let d = -.0058 * w * e * (.5 + .5 * Math.cos(2 * PI * (y - 1.075 + .018 * (ph - 2)) / .052));
  const w2 = Math.max(0, Math.cos(ph - 2.5)) ** 2; d -= .004 * w2 * Math.exp(-(((y - 1.235) / .05) ** 2)) * (.5 + .5 * Math.cos(2 * PI * (y - 1.235 - .02 * (ph - 2.5)) / .045));
  return d;
}
const MR = {};
const mouw = sp => net(NUM, NVM, (s, v, o, i, j) => { const ph = -PI + 2 * PI * s, m = mouwRing(j, MR), c = Math.cos(ph), sn = Math.sin(ph), f = j < NC ? 1 : 1 + mouwPlooi(ph, m.cy) / Math.hypot(m.rx * c, m.rz * sn); o.x = m.cx + m.rx * c * m.ux * f; o.y = m.cy + m.rx * c * m.uy * f; o.z = m.cz + m.rz * sn * f; }, sp);
/* punt en richting op de mouw op hoogte y (onder de kop) */
function mouwPunt(y, ph, off, o) { const q = sat((MY[0] - y) / (MY[0] - MY[4])) * 4, cx = tab(MCX, q), cz = tab(MCZ, q), rx = tab(MRX, q), rz = tab(MRZ, q); let nx = Math.cos(ph) / rx, nz = Math.sin(ph) / rz; const l = Math.hypot(nx, nz); nx /= l; nz /= l; o.x = cx + rx * Math.cos(ph) + nx * off; o.y = y; o.z = cz + rz * Math.sin(ph) + nz * off; o.nx = nx; o.ny = 0; o.nz = nz; return o; }

/* revers: vlak getekend van voren (omslaglijn tot buitenrand), daarna op de borst gelegd */
const NUL = 17, NVL = 9;
/* bovenrand van de revers. Inkeping: recht langs de spiegelnaad naar buiten. Punt: bij het eind van de kraag knikt de rand omhoog. */
const TIP = [VP[0] + .056 * Math.cos(rad(50)), VP[1] + .056 * Math.sin(rad(50))];
function reversTop(w, st, o) {
  if (!st) { o.x = lerp(GT[0], PUNT[0][0], w); o.y = lerp(GT[1], PUNT[0][1], w); return; }
  if (w < .5) { o.x = lerp(GT[0], VP[0], w * 2); o.y = lerp(GT[1], VP[1], w * 2); } else { o.x = lerp(VP[0], TIP[0], w * 2 - 1); o.y = lerp(VP[1], TIP[1], w * 2 - 1); }
}
const RT = {};
function revers2(s, w, st, o) {
  const T = st ? TIP : PUNT[0], dx = T[0] - BP[0], dy = T[1] - BP[1], l = Math.hypot(dx, dy), buik = [.011, .017][st] * Math.sin(PI * s) ** .9 * w;
  reversTop(w, st, RT); o.x = lerp(BP[0], RT.x, s) + dy / l * buik; o.y = lerp(BP[1], RT.y, s) - dx / l * buik;
}
const R2 = {};
/* hoe ver de revers van de borst staat: bij de vouw rolt hij op, in het midden bolt hij, de rand staat vrij */
const reversOp = (s, w) => (.0058 * sm(0, .14, w) + .0046 * Math.sin(PI * w) ** .8 * (.35 + .65 * (1 - s)) + .003 * w * w) * (.3 + .7 * sm(0, .3, s)); // onderaan loopt hij plat uit in de voorrand
const revers = (sp, st) => net(NUL, NVL, (s, w, o) => { revers2(s, w, st, R2); front(R2.x, R2.y, (sp > 0 ? offP(R2.x, R2.y) : 0) + reversOp(s, w), o); }, sp);

/* kraag: om de hals met een staander en een val, voor aan de revers vast */
const KS = 18, NUK = 2 * KS - 1, NVK = 8, ON2 = (() => { ring(THN, omlaag(THN, .046), 0, A1); return [A1.x, A1.y]; })();
function kraagSectie(k, sp, uit) {
  const a = A1; let A, F, O, nO;
  if (k <= 12) {
    const th = PI - k / 12 * (PI - THN); ring(th, UM, .001, a); A = [a.x, a.y, a.z]; const hl = Math.hypot(a.nx, a.nz) || 1, h = .014 + .016 * sm(THN, rad(150), th);
    F = [a.x + a.nx / hl * .004, a.y + h, a.z + a.nz / hl * .004]; ring(th, omlaag(th, .046), .0048 + .0016 * sm(rad(110), THN, th), a); O = [a.x, a.y, a.z]; nO = [a.nx, a.ny, a.nz];
  } else {
    const t = Math.min(1, (k - 12) / 4), fx = lerp(N2[0], G[0], t), fy = lerp(N2[1], G[1], t), f = sp > 0 ? offP(fx, fy) : 0; front(fx, fy, f, a); A = [a.x, a.y, a.z];
    F = [a.x + a.nx * .004, a.y + a.ny * .004 + .014 * (1 - t) ** 1.5, a.z + a.nz * .004];
    const o2 = k === 17 ? VP : [lerp(ON2[0], CE[0], t), lerp(ON2[1], CE[1], t)]; front(o2[0], o2[1], lerp(.0062, .013, t * t) + (sp > 0 ? offP(o2[0], o2[1]) : 0), a); O = [a.x, a.y, a.z]; nO = [a.nx, a.ny, a.nz];
  }
  const C = [0, 1, 2].map(q => (F[q] + O[q]) / 2 + nO[q] * .012 + (q === 1 ? .004 : 0));
  for (let q = 0; q < NVK; q++) {
    let p; if (q < 2) p = A.map((v, c) => lerp(v, F[c], q * .5)); else { const t = (q - 2) / (NVK - 3), m = 1 - t; p = F.map((v, c) => m * m * v + 2 * m * t * C[c] + t * t * O[c]); }
    uit[q] = p;
  }
}
function kraag() {
  const P = new Float32Array(NUK * NVK * 3), u = [];
  for (let i = 0; i < NUK; i++) { const k = Math.abs(i - (KS - 1)), sp = i < KS - 1 ? -1 : 1; kraagSectie(k, sp, u); for (let q = 0; q < NVK; q++) { const b = (q * NUK + i) * 3; P[b] = u[q][0] * sp; P[b + 1] = u[q][1]; P[b + 2] = u[q][2]; } }
  return P;
}
const klep = sp => net(9, 5, (s, v, o, i, j) => { let th = rad(28 + 44 * s), y = .957 - .052 * v; if (j === 4 && (i === 0 || i === 8)) { y += .007; th += rad(i ? -2.5 : 2.5); } ring(th, uVanY(y), 0, o); const f = (sp > 0 ? offP(o.x, y) : 0) + (j ? .0042 + .0034 * v : .0031); o.x += o.nx * f; o.y += o.ny * f; o.z += o.nz * f; }, sp);
const borstzak = () => net(6, 2, (s, v, o) => { const x = .098 + .064 * s, y = 1.282 + .025 * (1 - v) + .009 * s; front(x, y, offP(x, y) + .0029 + .0008 * (1 - v), o); });
const binnenzak = () => net(6, 2, (s, v, o) => { const x = .118 - .08 * s, y = 1.216 + .011 * (1 - v); front(x, y, offP(x, y) - .0027, o); });
const etiket = () => net(2, 2, (s, v, o) => { const x = .098 - .058 * s, y = 1.148 + .032 * v; front(x, y, offP(x, y) - .0021, o); });

/* ---------- van de paspop naar de wereld ---------- */
const naarW = (P, k, x, y, z) => { P[k] = POP[0] - z; P[k + 1] = y; P[k + 2] = POP[1] + x; };
export const popPunt = (x, y, z, v = new THREE.Vector3()) => v.set(POP[0] - z, y, POP[1] + x);
export const popRichting = (x, y, z, v = new THREE.Vector3()) => v.set(-z, y, x);

/* het linkerpand openslaan: buigen om een staande lijn bij de zijnaad, onder de borst het verst */
export function sla(x, y, z, open, o) {
  const d = SCHARNIER - x; if (open <= 0 || d <= 0) { o.x = x; o.z = z; return; }
  const al = open * 1.66 * sm(1.38, 1.20, y), zh = front(SCHARNIER, y, 0, A1).z, e = z - zh, lb = BOOG * al;
  if (d < lb) { const ph = d / BOOG; o.x = SCHARNIER - BOOG * Math.sin(ph) + e * Math.sin(ph); o.z = zh + BOOG * (1 - Math.cos(ph)) + e * Math.cos(ph); }
  else { const r = d - lb, s = Math.sin(al), c = Math.cos(al); o.x = SCHARNIER - BOOG * s - r * c + e * s; o.z = zh + BOOG * (1 - c) + r * s + e * c; }
}

function normalen(P, nu, nv, teken, N) {
  let leeg = 0;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = (j * nu + Math.max(0, i - 1)) * 3, b = (j * nu + Math.min(nu - 1, i + 1)) * 3, c = (Math.max(0, j - 1) * nu + i) * 3, d = (Math.min(nv - 1, j + 1) * nu + i) * 3, k = (j * nu + i) * 3;
    const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[d] - P[c], vy = P[d + 1] - P[c + 1], vz = P[d + 2] - P[c + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z);
    if (l > 1e-11) { N[k] = x / l * teken; N[k + 1] = y / l * teken; N[k + 2] = z / l * teken; } else { N[k] = NaN; leeg++; }
  }
  /* een punt zonder eigen richting (de punt van de revers, de oksel van de mouw) neemt die van een buur */
  for (let r = 0; leeg && r < 4; r++) for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const k = (j * nu + i) * 3; if (N[k] === N[k]) continue;
    for (const u of [i + 1 < nu ? k + 3 : -1, i ? k - 3 : -1, j + 1 < nv ? k + nu * 3 : -1, j ? k - nu * 3 : -1]) if (u >= 0 && N[u] === N[u]) { N[k] = N[u]; N[k + 1] = N[u + 1]; N[k + 2] = N[u + 2]; leeg--; break; }
  }
  if (leeg) for (let k = 0; k < nu * nv * 3; k += 3) if (N[k] !== N[k]) { N[k] = 0; N[k + 1] = 1; N[k + 2] = 0; }
}

/* platte vorm uit de gedragen vorm: afstanden langs het net uitgeteld */
function platNet(P, nu, nv, { anker = (nu - 1) / 2, perKolom = false, langs = false }) {
  const F = new Float32Array(nu * nv * 2), dist = (a, b) => Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]);
  if (langs) { // kraag: lang langs i, smal langs j
    const S = [0]; for (let i = 1; i < nu; i++) { let s = 0; for (let j = 2; j < nv; j++) s += dist(j * nu + i, j * nu + i - 1); S.push(S[i - 1] + s / (nv - 2)); }
    for (let i = 0; i < nu; i++) { let y = 0; for (let j = 0; j < nv; j++) { if (j) y += dist(j * nu + i, (j - 1) * nu + i); F[(j * nu + i) * 2] = S[i] - S[nu - 1] / 2; F[(j * nu + i) * 2 + 1] = -y; } }
    return F;
  }
  const Y = new Float32Array(nv); for (let j = 1; j < nv; j++) { let s = 0; for (let i = 0; i < nu; i++) s += dist(j * nu + i, (j - 1) * nu + i); Y[j] = Y[j - 1] + s / nu; }
  for (let j = 0; j < nv; j++) {
    const A = [0]; for (let i = 1; i < nu; i++) A.push(A[i - 1] + dist(j * nu + i, j * nu + i - 1));
    const ai = Math.floor(Math.min(nu - 2, anker)), a0 = lerp(A[ai], A[ai + 1], anker - ai);
    for (let i = 0; i < nu; i++) { F[(j * nu + i) * 2] = A[i] - a0; F[(j * nu + i) * 2 + 1] = Y[j]; }
  }
  if (perKolom) for (let i = 0; i < nu; i++) { let y = 0; for (let j = nv - 1; j >= 0; j--) { if (j < nv - 1) y += dist(j * nu + i, (j + 1) * nu + i); F[(j * nu + i) * 2 + 1] = y; } }
  return F;
}

export function maakPak() {
  const S = [];
  const stuk = (naam, nu, nv, D, o = {}) => { const p = { naam, nu, nv, n: nu * nv, D, dik: H, binnen: 'voering', facing: 2, open: false, vouw: 0, uit: [0, 0, 0], laat: false, venster: [0, nu - 1], as: null, om: false, ...o }; S.push(p); return p; };
  const vl = stuk('voorL', NUV, NVV, [voorpand(1)], { facing: .9, open: true, uit: [.03, 0, .03], plek: [.215, -.08], anker: 14.5 });
  const vr = stuk('voorR', NUV, NVV, [voorpand(-1)], { facing: .9, uit: [-.03, 0, .03], plek: [-.215, -.08], anker: 14.5 });
  stuk('rug', NUR, NVV, [rugpand()], { uit: [0, 0, -.045], plek: [-.17, -.9] });
  for (const sp of [1, -1]) stuk(sp > 0 ? 'mouwL' : 'mouwR', NUM, NVM, [mouw(sp)], { uit: [sp * .05, -.012, 0], plek: [sp * .225, .68], perKolom: true, venster: [10, 18], as: sp });
  const rl = stuk('reversL', NUL, NVL, [revers(1, 0), revers(1, 1)], { dik: .0026, binnen: 'stof', open: true, vouw: 1, uit: vl.uit, bij: vl });
  const rr = stuk('reversR', NUL, NVL, [revers(-1, 0), revers(-1, 1)], { dik: .0026, binnen: 'stof', vouw: -1, uit: vr.uit, bij: vr });
  stuk('kraag', NUK, NVK, [kraag()], { binnen: 'stof', uit: [0, .04, -.012], plek: [.37, -.95], langs: true, kwart: true, venster: [12, 22], kraag: true });
  stuk('klepL', 9, 5, [klep(1)], { dik: .0017, binnen: 'stof', open: true, uit: vl.uit, plek: [.37, -.6] });
  stuk('klepR', 9, 5, [klep(-1)], { dik: .0017, binnen: 'stof', uit: vr.uit, plek: [.37, -.52] });
  stuk('borstzak', 6, 2, [borstzak()], { dik: .0013, binnen: 'stof', open: true, uit: vl.uit, plek: [.37, -.45] });
  stuk('binnenzak', 6, 2, [binnenzak()], { binnen: 'stof', open: true, uit: vl.uit, laat: true, om: true });
  const et = stuk('etiket', 2, 2, [etiket()], { binnen: 'etiket', buiten: 'etiket', open: true, uit: vl.uit, laat: true, om: true, dik: .0004 });

  /* scharnier van de revers: de omslaglijn, op het pand */
  for (const p of [rl, rr]) { const f = p.vouw > 0 ? offP : () => 0, a = front(BP[0], BP[1], f(BP[0], BP[1]), {}), b = front(GT[0], GT[1], f(GT[0], GT[1]), {}); let dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z; const l = Math.hypot(dx, dy, dz); p.lijn = [a.x, a.y, a.z, dx / l, dy / l, dz / l]; }

  /* gedragen stand, in de ruimte van de paspop (voor het spiegelen geldt: links is +x) */
  const T = {};
  function draag(p, st, W) {
    const D0 = p.D[0], D1 = p.D[1], mix = D1 ? st.mix : 0, ex = st.ex, sp = p.vouw < 0 ? -1 : 1;
    for (let k = 0; k < p.n * 3; k += 3) {
      let x = D1 ? lerp(D0[k], D1[k], mix) : D0[k], y = D1 ? lerp(D0[k + 1], D1[k + 1], mix) : D0[k + 1], z = D1 ? lerp(D0[k + 2], D1[k + 2], mix) : D0[k + 2];
      if (p.vouw) { // revers opklappen om de omslaglijn; het onderste stukje van de rechter blijft plat onder het linkerpand
        let f = st.vouw; if (sp < 0) f = Math.max(f, 1 - sm(1.19, 1.26, y));
        if (f < 1) { const L = p.lijn, hk = -(1 - f * .9) * 1.85, c = Math.cos(hk), s = Math.sin(hk), px = x * sp - L[0], py = y - L[1], pz = z - L[2], d = px * L[3] + py * L[4] + pz * L[5];
          const kx = L[4] * pz - L[5] * py, ky = L[5] * px - L[3] * pz, kz = L[3] * py - L[4] * px;
          x = (L[0] + px * c + kx * s + L[3] * d * (1 - c)) * sp; y = L[1] + py * c + ky * s + L[4] * d * (1 - c); z = L[2] + pz * c + kz * s + L[5] * d * (1 - c); }
      }
      if (p.open && st.open > 0) { sla(x, y, z, st.open, T); x = T.x; z = T.z; }
      naarW(W, k, x + p.uit[0] * ex, y + p.uit[1] * ex, z + p.uit[2] * ex);
    }
  }

  /* teken van de normaal per deel: wijst de berekende richting naar buiten? */
  const AANKOMST = { ex: 1, vouw: .7, mix: 0, open: 0 }, DICHT = { ex: 0, vouw: 1, mix: 0, open: 0 };
  for (const p of S) {
    p.P = new Float32Array(p.n * 3); p.N = new Float32Array(p.n * 3); draag(p, DICHT, p.P); normalen(p.P, p.nu, p.nv, 1, p.N);
    const i = p.kraag ? (p.nv - 1) * p.nu + (p.nu >> 1) : (p.nv >> 1) * p.nu + (p.nu >> 1), k = i * 3, D = p.D[0];
    let rx = D[k], rz = D[k + 2]; if (p.as) { rx = p.as; rz = 0; } else if (!p.kraag && p.naam !== 'rug') { rx = 0; rz = 1; }
    const r = popRichting(rx, 0, rz); p.teken = (p.N[k] * r.x + p.N[k + 2] * r.z > 0 ? 1 : -1) * (p.om ? -1 : 1);
  }

  /* ---------- plat op de tafel ---------- */
  const YP = TAFEL + H;
  for (const p of S) {
    p.F = new Float32Array(p.n * 3);
    if (p.laat || p.vouw) continue;
    const F = platNet(p.D[0], p.nu, p.nv, p); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (let k = 0; k < p.n; k++) { x0 = Math.min(x0, F[k * 2]); x1 = Math.max(x1, F[k * 2]); y0 = Math.min(y0, F[k * 2 + 1]); y1 = Math.max(y1, F[k * 2 + 1]); }
    const voor = p.naam.startsWith('voor');
    if (voor || p.naam === 'rug') for (let j = 0; j < p.nv; j++) { // armsgat: de zijkant wijkt tussen oksel en schouder
      const y = p.D[0][(j * p.nu) * 3 + 1], b = Math.sin(PI * sat((y - 1.25) / (1.425 - 1.25))) ** .8 * .3;
      for (let i = 0; i < p.nu; i++) { const k = (j * p.nu + i) * 2; if (!voor) F[k] *= 1 - b * .5; else if (F[k] < 0) F[k] *= 1 - b; }
    }
    x0 = 1e9; x1 = -1e9; for (let k = 0; k < p.n; k++) { x0 = Math.min(x0, F[k * 2]); x1 = Math.max(x1, F[k * 2]); }
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2; p.maat = [x1 - x0, y1 - y0];
    const leg = fx => { for (let k = 0; k < p.n; k++) { const X = (F[k * 2] - mx) * fx, Y = F[k * 2 + 1] - my; p.F[k * 3] = p.plek[0] + (p.kwart ? Y : X); p.F[k * 3 + 1] = YP; p.F[k * 3 + 2] = p.plek[1] + (p.kwart ? X : -Y); } };
    leg(1); normalen(p.F, p.nu, p.nv, p.teken, p.N); if (p.N[((p.nv >> 1) * p.nu + (p.nu >> 1)) * 3 + 1] < 0) leg(-1);
  }
  /* de revers ligt plat in het verlengde van het voorpand, gespiegeld over de omslaglijn */
  for (const p of [rl, rr]) {
    const v = p.bij, e = v.nu - 1, tl = Math.hypot(GT[0] - BP[0], GT[1] - BP[1]), t2 = [(GT[0] - BP[0]) / tl, (GT[1] - BP[1]) / tl], n2 = [t2[1], -t2[0]];
    const rand = y => { let j = 0; while (j < v.nv - 2 && v.D[0][((j + 1) * v.nu + e) * 3 + 1] < y) j++; const a = (j * v.nu + e) * 3, b = a + v.nu * 3, f = sat((y - v.D[0][a + 1]) / (v.D[0][b + 1] - v.D[0][a + 1] || 1)); return [lerp(v.F[a], v.F[b], f), lerp(v.F[a + 2], v.F[b + 2], f)]; };
    const r0 = rand(BP[1]), r1 = rand(GT[1]); let tx = r1[0] - r0[0], tz = r1[1] - r0[1]; const l = Math.hypot(tx, tz); tx /= l; tz /= l; let nx = tz, nz = -tx;
    const rp = (21 * v.nu + e) * 3, bi = rp - 12; if ((v.F[bi] - v.F[rp]) * nx + (v.F[bi + 2] - v.F[rp + 2]) * nz > 0) { nx = -nx; nz = -nz; }
    for (let i = 0; i < p.nu; i++) for (let j = 0; j < p.nv; j++) { const s = i / (p.nu - 1); revers2(s, j / (p.nv - 1), 0, R2); const bx = lerp(BP[0], GT[0], s), by = lerp(BP[1], GT[1], s), dx = R2.x - bx, dy = R2.y - by, al = dx * t2[0] + dy * t2[1], be = dx * n2[0] + dy * n2[1], k = (j * p.nu + i) * 3, r = rand(by);
      p.F[k] = r[0] + al * tx + be * nx; p.F[k + 1] = YP; p.F[k + 2] = r[1] + al * tz + be * nz; }
  }

  /* ---------- vlucht: per deel een vast stelsel plat en een vast stelsel gedragen, daartussen draaien ---------- */
  const m4 = new THREE.Matrix4(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3();
  function stelsel(P, p) { // midden en assen uit het net zelf
    let cx = 0, cy = 0, cz = 0; for (let k = 0; k < p.n * 3; k += 3) { cx += P[k]; cy += P[k + 1]; cz += P[k + 2]; } cx /= p.n; cy /= p.n; cz /= p.n;
    v1.set(0, 0, 0); v2.set(0, 0, 0); const [i0, i1] = p.venster;
    for (let j = 0; j < p.nv; j++) { const a = (j * p.nu + i0) * 3, b = (j * p.nu + i1) * 3; v1.x += P[b] - P[a]; v1.y += P[b + 1] - P[a + 1]; v1.z += P[b + 2] - P[a + 2]; }
    for (let i = i0; i <= i1; i++) { const a = i * 3, b = ((p.nv - 1) * p.nu + i) * 3; v2.x += P[b] - P[a]; v2.y += P[b + 1] - P[a + 1]; v2.z += P[b + 2] - P[a + 2]; }
    v1.normalize(); v2.addScaledVector(v1, -v2.dot(v1)).normalize(); v3.crossVectors(v1, v2);
    return { c: new THREE.Vector3(cx, cy, cz), m: new THREE.Matrix4().makeBasis(v1, v2, v3) };
  }
  function aankomst(p, mix) {
    p.mixA = mix; const W = p.Wa ||= new Float32Array(p.n * 3); draag(p, { ...AANKOMST, mix }, W);
    const a = stelsel(p.F, p), b = stelsel(W, p), r = b.m.clone().multiply(a.m.clone().transpose()); p.cf = a.c; p.cw = b.c; p.qw = new THREE.Quaternion().setFromRotationMatrix(r);
    p.Lf ||= new Float32Array(p.n * 3); p.Lw ||= new Float32Array(p.n * 3); const inv = r.clone().transpose();
    for (let k = 0; k < p.n * 3; k += 3) { p.Lf[k] = p.F[k] - a.c.x; p.Lf[k + 1] = p.F[k + 1] - a.c.y; p.Lf[k + 2] = p.F[k + 2] - a.c.z; v1.set(W[k] - b.c.x, W[k + 1] - b.c.y, W[k + 2] - b.c.z).applyMatrix4(inv); p.Lw[k] = v1.x; p.Lw[k + 1] = v1.y; p.Lw[k + 2] = v1.z; }
  }
  for (const p of S) if (!p.laat) aankomst(p, 0);

  /* ---------- één vorm voor alles: buitenkant, binnenkant, rand ---------- */
  /* de rand krijgt eigen punten met een richting naar buiten, zodat de snijkant van de stof licht vangt */
  let nv = 0;
  for (const p of S) {
    const { nu, nv: nj } = p, lus = [], buur = [];
    for (let i = 0; i < nu; i++) { lus.push(i); buur.push(i + nu); } for (let j = 1; j < nj; j++) { lus.push(j * nu + nu - 1); buur.push(j * nu + nu - 2); }
    for (let i = nu - 2; i >= 0; i--) { lus.push((nj - 1) * nu + i); buur.push((nj - 2) * nu + i); } for (let j = nj - 2; j >= 0; j--) { lus.push(j * nu); buur.push(j * nu + 1); }
    p.lus = lus; p.buur = buur; p.b0 = nv; p.e0 = nv + p.n * 2; nv += p.n * 2 + lus.length * 2;
  }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), I = { stof: [], voering: [], etiket: [] };
  for (const p of S) {
    const { nu, nv: nj, b0, n, lus, e0 } = p, uit = I[p.buiten || 'stof'], t = p.teken > 0, L = lus.length;
    for (let k = 0; k < n; k++) { const d = p.D[0], u = p.binnen === 'etiket' ? [k % nu, Math.floor(k / nu)] : p.laat ? [d[k * 3] / TEGEL, d[k * 3 + 1] / TEGEL] : [p.F[k * 3] / TEGEL, p.F[k * 3 + 2] / TEGEL]; uv.set(u, (b0 + k) * 2); uv.set(u, (b0 + n + k) * 2); }
    for (let q = 0; q < L; q++) { const u = [uv[(b0 + lus[q]) * 2], uv[(b0 + lus[q]) * 2 + 1]]; uv.set(u, (e0 + q) * 2); uv.set(u, (e0 + L + q) * 2); }
    for (let j = 0; j < nj - 1; j++) for (let i = 0; i < nu - 1; i++) {
      const a = b0 + j * nu + i, b = a + 1, c = a + nu, d = c + 1, bin = I[i / (nu - 1) >= p.facing ? 'stof' : p.binnen];
      if (t) { uit.push(a, b, d, a, d, c); bin.push(a + n, d + n, b + n, a + n, c + n, d + n); } else { uit.push(a, d, b, a, c, d); bin.push(a + n, b + n, d + n, a + n, d + n, c + n); }
    }
    const rand = I[p.buiten === 'etiket' ? 'etiket' : 'stof'];
    for (let q = 0; q < L - 1; q++) { const a = e0 + q, b = a + 1; if (t) rand.push(a, a + L, b + L, a, b + L, b); else rand.push(a, b + L, a + L, a, b, b + L); }
  }
  const geo = new THREE.BufferGeometry(), ix = [...I.stof, ...I.voering, ...I.etiket];
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(new THREE.BufferAttribute(new Uint16Array(ix), 1)); geo.addGroup(0, I.stof.length, 0); geo.addGroup(I.stof.length, I.voering.length, 1); geo.addGroup(I.stof.length + I.voering.length, I.etiket.length, 2);
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(1.5, 1, .2), 6);

  const q = new THREE.Quaternion(), ID = new THREE.Quaternion(), ease = t => t * t * t * (t * (6 * t - 15) + 10);
  /* st: { m: { naam: 0..1 }, ex, vouw, mix, open, binnen } */
  function zet(st) {
    let anders = false;
    for (const p of S) {
      const m = p.laat ? (st.binnen ? 1 : -1) : (st.m?.[p.naam] ?? 1), sleutel = m <= 0 ? 'p' + m : m < 1 ? 'v' + m + '|' + st.mix : [st.ex, p.vouw ? st.vouw : 0, p.D[1] ? st.mix : 0, p.open ? st.open : 0].join('|');
      if (sleutel === p.sleutel) continue; p.sleutel = sleutel; anders = true;
      const P = p.P, teken = p.teken;
      if (m === -1) { const a = vl.P; for (let k = 0; k < p.n * 3; k += 3) { P[k] = a[0]; P[k + 1] = a[1]; P[k + 2] = a[2]; } }
      else if (m <= 0) P.set(p.F);
      else if (m < 1) {
        if (p.mixA !== st.mix && p.D[1]) aankomst(p, st.mix);
        const e = ease(m), hoog = Math.sin(PI * e) * .42; q.slerpQuaternions(ID, p.qw, e); m4.makeRotationFromQuaternion(q); const M = m4.elements;
        const cx = lerp(p.cf.x, p.cw.x, e), cy = lerp(p.cf.y, p.cw.y, e) + hoog, cz = lerp(p.cf.z, p.cw.z, e), Lf = p.Lf, Lw = p.Lw;
        for (let k = 0; k < p.n * 3; k += 3) { const x = lerp(Lf[k], Lw[k], e), y = lerp(Lf[k + 1], Lw[k + 1], e), z = lerp(Lf[k + 2], Lw[k + 2], e); P[k] = cx + M[0] * x + M[4] * y + M[8] * z; P[k + 1] = cy + M[1] * x + M[5] * y + M[9] * z; P[k + 2] = cz + M[2] * x + M[6] * y + M[10] * z; }
      } else draag(p, st, P);
      normalen(P, p.nu, p.nv, teken, p.N);
      const N = p.N, h = p.dik, a = p.b0 * 3, b = a + p.n * 3;
      for (let k = 0; k < p.n * 3; k++) { pos[a + k] = P[k] + N[k] * h; pos[b + k] = P[k] - N[k] * h; nor[a + k] = N[k]; nor[b + k] = -N[k]; }
      const L = p.lus.length, e = p.e0 * 3, f = e + L * 3;
      for (let q = 0; q < L; q++) { const k = p.lus[q] * 3, u = p.buur[q] * 3; let x = P[k] - P[u], y = P[k + 1] - P[u + 1], z = P[k + 2] - P[u + 2]; const l = Math.hypot(x, y, z); if (l > 1e-7) { x = x / l * .6 + N[k] * .8; y = y / l * .6 + N[k + 1] * .8; z = z / l * .6 + N[k + 2] * .8; } else { x = N[k]; y = N[k + 1]; z = N[k + 2]; }
        for (let c = 0; c < 3; c++) { pos[e + q * 3 + c] = P[k + c] + N[k + c] * h; pos[f + q * 3 + c] = P[k + c] - N[k + c] * h; } nor[e + q * 3] = nor[f + q * 3] = x; nor[e + q * 3 + 1] = nor[f + q * 3 + 1] = y; nor[e + q * 3 + 2] = nor[f + q * 3 + 2] = z; }
    }
    if (anders) { geo.attributes.position.needsUpdate = true; geo.attributes.normal.needsUpdate = true; }
    return anders;
  }

  /* omtrek van elk deel op de tafel (x, z), voor krijt en schaar */
  const omtrekken = () => S.filter(p => !p.laat).map(p => ({ naam: p.naam, punten: p.lus.map(i => [p.F[i * 3], p.F[i * 3 + 2]]) }));

  /* ---------- rijgnaad: om het linker armsgat naar boven en over de schouder naar de hals ---------- */
  function naad() {
    const D = S.find(p => p.naam === 'mouwL').D[0], ruw = [], o = {};
    const snij = i => { for (let j = 1; j < NVM; j++) { const a = ((j - 1) * NUM + i) * 3, b = (j * NUM + i) * 3; if (inRomp(D[a], D[a + 1], D[a + 2]) && !inRomp(D[b], D[b + 1], D[b + 2])) { let lo = 0, hi = 1; for (let n = 0; n < 12; n++) { const m = (lo + hi) / 2; if (inRomp(lerp(D[a], D[b], m), lerp(D[a + 1], D[b + 1], m), lerp(D[a + 2], D[b + 2], m))) lo = m; else hi = m; } return [lerp(D[a], D[b], lo), lerp(D[a + 1], D[b + 1], lo), lerp(D[a + 2], D[b + 2], lo)]; } } return null; };
    for (let i = Math.round(.9 * (NUM - 1)); i >= (NUM - 1) / 2; i--) { const s = snij(i); if (!s) continue; prof(uVanY(s[1]), Q); const th = Math.atan2(spow(s[0] / Q.a, Q.n / 2), spow(s[2] / (s[2] >= 0 ? Q.bf : Q.bb), Q.n / 2)); ring(th, uVanY(s[1]), 0, o); let nx = o.nx + .5, ny = o.ny + .15, nz = o.nz; const l = Math.hypot(nx, ny, nz); ruw.push([s[0], s[1], s[2], nx / l, ny / l, nz / l]); }
    const u0 = uVanY(1.424), u1 = omlaag(PI / 2, .052); for (let k = 1; k <= 12; k++) { ring(PI / 2, lerp(u0, u1, k / 12), 0, o); ruw.push([o.x, o.y, o.z, o.nx, o.ny, o.nz]); }
    /* gelijkmatig verdelen, elke 2 mm */
    const uit = []; let rest = 0;
    for (let k = 0; k < ruw.length - 1; k++) { const a = ruw[k], b = ruw[k + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); let d = rest; while (d < l) { const t = d / l, n = [3, 4, 5].map(c => lerp(a[c], b[c], t)), nl = Math.hypot(...n); uit.push({ p: popPunt(lerp(a[0], b[0], t) + n[0] / nl * .0034, lerp(a[1], b[1], t) + n[1] / nl * .0034, lerp(a[2], b[2], t) + n[2] / nl * .0034), n: popRichting(n[0] / nl, n[1] / nl, n[2] / nl) }); d += .002; } rest = d - l; }
    /* glad strijken, anders hapert de naald op de hoekjes van het net */
    for (let r = 0; r < 6; r++) for (let k = 1; k < uit.length - 1; k++) { uit[k].p.lerp(v1.addVectors(uit[k - 1].p, uit[k + 1].p).multiplyScalar(.5), .5); uit[k].n.lerp(uit[k - 1].n, .3).normalize(); }
    return uit;
  }

  /* plek en richting van de knopen: twee voor, drie per mouw */
  function knopen(open = 0) {
    const uit = [], o = {}, op = H + .0016;
    for (const y of [YK, .995]) { front(0, y, lerp(offP(0, y), 0, sm(0, .35, open)) + op, o); uit.push({ p: popPunt(o.x, o.y, o.z), n: popRichting(o.nx, o.ny, o.nz), r: .0105 }); }
    for (const sp of [1, -1]) for (const y of [.866, .881, .896, .911]) { mouwPunt(y, rad(-48), op, o); uit.push({ p: popPunt(o.x * sp, o.y, o.z), n: popRichting(o.nx * sp, o.ny, o.nz), r: .0064 }); }
    return uit;
  }
  return { geo, S, zet, omtrekken, naad, knopen, etiket: et };
}

/* ---------- de paspop: een romp van linnen op een staander ---------- */
export function popVorm() {
  const nu = 48, u0 = uVanY(.80), rijen = 44, hals = 5, nj = rijen + hals, P = [], Nn = [], U = [], ix = [], o = {};
  for (let j = 0; j < nj; j++) for (let i = 0; i <= nu; i++) {
    const th = PI + i / nu * 2 * PI;
    if (j < rijen) { ring(th, lerp(u0, UM, j / (rijen - 1)), -.007, o); P.push(o.x, o.y, o.z); Nn.push(o.nx, o.ny, o.nz); }
    else { const t = (j - rijen + 1) / hals, r = lerp(.064, .056, t), y = YTOP + .075 * t; prof(UM, Q); const bl = sm(0, .5, t); P.push(lerp(Q.a - .008, r, bl) * Math.sin(th), y, lerp(.064, r, bl) * Math.cos(th)); Nn.push(Math.sin(th) * .995, .1, Math.cos(th) * .995); }
    U.push(i / nu * 12, P[P.length - 2] / TEGEL);
  }
  for (let j = 0; j < nj - 1; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; ix.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(ix);
  return { romp: g, halsTop: YTOP + .075, onder: .80 };
}

/* ---------- overhemd met kraag en een das, om de paspop in het afgewerkte beeld ---------- */
export function maakHemd() {
  const o = {}, vlak = (g, nu, nv, f) => { const b = g.P.length / 3; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { f(i / (nu - 1), j / (nv - 1), o); g.P.push(o.x, o.y, o.z); } for (let j = 0; j < nv - 1; j++) for (let i = 0; i < nu - 1; i++) { const a = b + j * nu + i, c = a + 1, d = a + nu, e = d + 1; g.ix.push(a, c, d, c, e, d); } };
  const af = g => { const x = new THREE.BufferGeometry(); x.setAttribute('position', new THREE.Float32BufferAttribute(g.P, 3)); x.setIndex(g.ix); x.computeVertexNormals(); return x; };
  const hemd = { P: [], ix: [] }, das = { P: [], ix: [] }, u0 = uVanY(.80);
  vlak(hemd, 49, 34, (s, v, q) => ring(PI + s * 2 * PI, lerp(u0, UM, v), -.003, q));
  vlak(hemd, 41, 4, (s, v, q) => { const th = s * 2 * PI; q.x = lerp(.077, .069, v) * Math.sin(th); q.y = YTOP - .008 + .043 * v; q.z = lerp(.072, .067, v) * Math.cos(th); });
  /* de omgeslagen kraag: achter smal, voor twee punten met een opening voor de knoop */
  vlak(hemd, 41, 5, (s, v, q) => { const th = lerp(.17, 2 * PI - .17, s), hv = Math.min(th, 2 * PI - th), fw = sm(1.0, .2, hv), val = lerp(.03, .06, fw) * v, uitw = lerp(.008, .018, fw) * v ** .8; q.x = (.0705 + uitw) * Math.sin(th); q.y = YTOP + .0355 - val; q.z = (.0685 + uitw) * Math.cos(th); });
  vlak(das, 5, 26, (s, v, q) => { const y = lerp(YTOP - .008, 1.0, v), x = (s * 2 - 1) * lerp(.017, .038, sm(1.46, 1.05, y)), e = s * 2 - 1; front(x, y, -.0022 + .0052 * (1 - e * e), q); });
  vlak(das, 7, 5, (s, v, q) => { const e = s * 2 - 1; q.x = e * lerp(.02, .0125, v); q.y = lerp(YTOP + .026, YTOP - .016, v); q.z = .0685 + .0155 * (1 - e * e) ** .6; });
  return { hemd: af(hemd), das: af(das) };
}
