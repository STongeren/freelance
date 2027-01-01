/* Het gedragen colbert: een doorlopend net uit pak.bin (gemaakt door maak-pak.mjs), gespiegeld tot een heel pak,
   met revers, kraag, kleppen, borstzak en etiket er als dikke delen op. Ruimte van de paspop. */
import * as THREE from 'three';
import { TEGEL } from './weefsel.js';
import { popPunt, popRichting, sla, sm } from './pak.js';

const r4 = n => (n + 3) & ~3, lerp = (a, b, t) => a + (b - a) * t;

export function maakColbert(buf) {
  const kl = new DataView(buf).getUint32(0, true), kop = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, kl))), nv = kop.nv;
  let o = 4 + r4(kl); const p16 = new Int16Array(buf, o, nv * 3); o += r4(nv * 6); const n8 = new Int8Array(buf, o, nv * 3); o += r4(nv * 3); const u16 = new Int16Array(buf, o, nv * 2); o += r4(nv * 4);
  const ixL = kop.ix32 ? new Uint32Array(buf, o, kop.ni) : new Uint16Array(buf, o, kop.ni);

  /* ---------- het net: links zoals opgeslagen, rechts het spiegelbeeld ---------- */
  const N = nv * 2, RUIM = N + 400, rust = new Float32Array(RUIM * 3), rustN = new Float32Array(RUIM * 3), uv = new Float32Array(RUIM * 2); let ix = new Uint32Array(kop.ni * 2);
  for (let i = 0; i < nv; i++) {
    let x = (p16[i * 3] + 32000) / kop.sch + kop.lo[0], y = (p16[i * 3 + 1] + 32000) / kop.sch + kop.lo[1], z = (p16[i * 3 + 2] + 32000) / kop.sch + kop.lo[2]; if (Math.abs(x) < 2e-5) x = 0;
    const nx = n8[i * 3] / 127, ny = n8[i * 3 + 1] / 127, nz = n8[i * 3 + 2] / 127, l = Math.hypot(nx, ny, nz) || 1, a = i * 3, b = (nv + i) * 3;
    rust[a] = x; rust[a + 1] = y; rust[a + 2] = z; rust[b] = -x; rust[b + 1] = y; rust[b + 2] = z;
    rustN[a] = nx / l; rustN[a + 1] = ny / l; rustN[a + 2] = nz / l; rustN[b] = -nx / l; rustN[b + 1] = ny / l; rustN[b + 2] = nz / l;
    const u = u16[i * 2] / 20000 / TEGEL, v = u16[i * 2 + 1] / 20000 / TEGEL; uv[i * 2] = u; uv[i * 2 + 1] = v; uv[(nv + i) * 2] = -u; uv[(nv + i) * 2 + 1] = v;
  }
  for (let k = 0; k < kop.ni; k += 3) { ix[k] = ixL[k]; ix[k + 1] = ixL[k + 1]; ix[k + 2] = ixL[k + 2]; ix[kop.ni + k] = nv + ixL[k]; ix[kop.ni + k + 1] = nv + ixL[k + 2]; ix[kop.ni + k + 2] = nv + ixL[k + 1]; }
  /* het linkerpand ligt over het rechter: langs de sluiting een trede van een stofdikte, met een randje dat de trede dicht maakt */
  const YK = kop.knopen[0][1], til = [];
  for (let i = 0; i < nv; i++) { const a = i * 3, x = rust[a], y = rust[a + 1], z = rust[a + 2]; if (z <= 0 || x > .1 || y > YK + .03) continue; const w = .003 * sm(.1, .004, x) * sm(YK + .03, YK - .012, y); if (x === 0 && til.length < 400) { const e = N + til.length; for (let c = 0; c < 3; c++) { rust[e * 3 + c] = rust[a + c]; rustN[e * 3 + c] = rustN[a + c]; } uv[e * 2] = uv[i * 2]; uv[e * 2 + 1] = uv[i * 2 + 1]; til.push(i); } rust[a] += rustN[a] * w; rust[a + 1] += rustN[a + 1] * w; rust[a + 2] += rustN[a + 2] * w; }
  { const isRand = new Int32Array(nv).fill(-1), extra = []; til.forEach((i, k) => isRand[i] = N + k); for (let k = 0; k < kop.ni; k += 3) for (let e = 0; e < 3; e++) { const a = ixL[k + e], b = ixL[k + (e + 1) % 3]; if (isRand[a] >= 0 && isRand[b] >= 0) { const c = isRand[a], d = isRand[b]; extra.push(a, b, d, a, d, c, b, a, d, d, a, c); } } const oud = ix; ix = new Uint32Array(oud.length + extra.length); ix.set(oud); ix.set(extra, oud.length); }
  const pos = new THREE.BufferAttribute(rust.slice(), 3), nor = new THREE.BufferAttribute(rustN.slice(), 3), norB = new THREE.BufferAttribute(rustN.map(q => -q), 3), uvA = new THREE.BufferAttribute(uv, 2);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', pos); geo.setAttribute('normal', nor); geo.setAttribute('uv', uvA); geo.setIndex(new THREE.BufferAttribute(ix, 1));
  const ixB = ix.slice(); for (let k = 0; k < ixB.length; k += 3) { const t = ixB[k + 1]; ixB[k + 1] = ixB[k + 2]; ixB[k + 2] = t; }
  const binnen = new THREE.BufferGeometry(); binnen.setAttribute('position', pos); binnen.setAttribute('normal', norB); binnen.setAttribute('uv', uvA); binnen.setIndex(new THREE.BufferAttribute(ixB, 1));
  /* welke punten slaan mee open: het linker voorpand */
  const mee = []; for (let i = 0; i < nv; i++) if (rust[i * 3 + 2] > 0 && rust[i * 3] < kop.scharnier) mee.push(i); til.forEach((i, k) => mee.push(N + k));

  /* ---------- losse delen: bovenvlak uit het bestand, onderkant en randen hier ---------- */
  const D = kop.delen, lijst = [];
  /* wijst het rooster met zijn bovenkant naar buiten? Gemeten in het midden (de kraag: midden achter) */
  const kant = (d, kraag) => { const p = d.p, gu = d.nu, j = Math.floor((d.nv - 1) / 2), i = kraag ? 0 : Math.floor(gu / 2), k = (j * gu + i) * 3, i1 = k + 3, j0 = k, j1 = k + gu * 3, ax = p[i1] - p[k], ay = p[i1 + 1] - p[k + 1], az = p[i1 + 2] - p[k + 2], bx = p[j1] - p[j0], by = p[j1 + 1] - p[j0 + 1], bz = p[j1 + 2] - p[j0 + 2], ny = az * bx - ax * bz, nz = ax * by - ay * bx; return (kraag ? ny * .5 - nz : nz) < 0 ? -1 : 1; };
  const deel = (naam, links, alt) => { const d = D[naam], n = d.nu * d.nv, rand = 2 * (d.nu + d.nv) - 4; lijst.push({ d, alt: alt ? D[alt] : null, links, n, rand, v0: 0, revers: !!alt, kraag: naam === 'kraag', richting: kant(d, naam === 'kraag'), open: links > 0 && naam !== 'kraag', top: new Float32Array(n * 3), tn: new Float32Array(n * 3) }); };
  deel('reversA', 1, 'reversB'); deel('reversA', -1, 'reversB'); deel('kraag', 1); deel('kraag', -1); deel('klep', 1); deel('klep', -1); deel('borstzak', 1);
  let tv = 0, ti = 0; for (const s of lijst) { s.v0 = tv; tv += s.n * 2 + s.rand * 2; ti += ((s.d.nu - 1) * (s.d.nv - 1) * 2 + s.rand) * 6; }
  const dp = new Float32Array(tv * 3), du = new Float32Array(tv * 2), di = new Uint16Array(ti); let q = 0;
  for (const s of lijst) { const { nu, nv: nw } = s.d, f = (s.links < 0) !== (s.richting < 0), drie = (a, b, c) => { di[q++] = a; di[q++] = f ? c : b; di[q++] = f ? b : c; }, v0 = s.v0, b0 = v0 + s.n, r0 = b0 + s.n;
    for (let j = 0; j < nw - 1; j++) for (let i = 0; i < nu - 1; i++) { const a = j * nu + i, b = a + 1, c = a + nu, e = c + 1; drie(v0 + a, v0 + b, v0 + c); drie(v0 + b, v0 + e, v0 + c); drie(b0 + a, b0 + c, b0 + b); drie(b0 + b, b0 + c, b0 + e); }
    const lus = []; for (let i = 0; i < nu; i++) lus.push(i); for (let j = 1; j < nw; j++) lus.push(j * nu + nu - 1); for (let i = nu - 2; i >= 0; i--) lus.push((nw - 1) * nu + i); for (let j = nw - 2; j > 0; j--) lus.push(j * nu);
    s.lus = lus; for (let k = 0; k < s.rand; k++) { const a = r0 + k, b = r0 + (k + 1) % s.rand, c = a + s.rand, e = b + s.rand; drie(a, c, b); drie(b, c, e); } }
  const dPos = new THREE.BufferAttribute(dp, 3), delen = new THREE.BufferGeometry(); delen.setAttribute('position', dPos); delen.setAttribute('uv', new THREE.BufferAttribute(du, 2)); delen.setIndex(new THREE.BufferAttribute(di, 1));
  /* zachte contactschaduw: een strookje van 3 mm langs de rand van elk deel, buiten donker naar doorzichtig */
  const sn = lijst.reduce((a, s) => a + s.rand, 0), sPos = new THREE.BufferAttribute(new Float32Array(sn * 6), 3), sKl = new Float32Array(sn * 8), sIx = []; { let v = 0; for (const s of lijst) { s.s0 = v; for (let e = 0; e < s.rand; e++) { const a = v + e * 2, b = v + (e + 1) % s.rand * 2; sKl[a * 4 + 3] = .62; sIx.push(a, b, a + 1, b, b + 1, a + 1); } v += s.rand * 2; } }
  const schaduw = new THREE.BufferGeometry(); schaduw.setAttribute('position', sPos); schaduw.setAttribute('color', new THREE.BufferAttribute(sKl, 4)); schaduw.setIndex(sIx);
  /* etiket aan de binnenkant van het linkerpand */
  const etRust = kop.etiket, etPos = new THREE.BufferAttribute(new Float32Array(12), 3), etiket = new THREE.BufferGeometry(); etiket.setAttribute('position', etPos); etiket.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), 2)); etiket.setIndex([0, 1, 2, 1, 3, 2]);

  const A = kop.lijn[0], B = kop.lijn[1], as = (() => { const d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], l = Math.hypot(...d); return d.map(x => x / l); })(), S = {};
  const nu = { mix: -1, vouw: -1, open: -1 };
  function zet(mix, vouw, open) {
    if (open !== nu.open) {
      const P = pos.array, Nn = nor.array, NB = norB.array;
      for (const i of mee) { const a = i * 3, x = rust[a], y = rust[a + 1], z = rust[a + 2]; sla(x, y, z, open, S); P[a] = S.x; P[a + 2] = S.z;
        const d = kop.scharnier - x, al = open * 1.66 * sm(1.38, 1.20, y), ph = Math.min(al, d / .03), c = Math.cos(ph), sn = Math.sin(ph), nx = rustN[a], nz = rustN[a + 2];
        Nn[a] = nx * c + nz * sn; Nn[a + 2] = -nx * sn + nz * c; NB[a] = -Nn[a]; NB[a + 2] = -Nn[a + 2]; }
      pos.needsUpdate = nor.needsUpdate = norB.needsUpdate = true;
      const E = etPos.array; for (let k = 0; k < 4; k++) { sla(etRust[k * 3], etRust[k * 3 + 1], etRust[k * 3 + 2], open, S); E[k * 3] = S.x; E[k * 3 + 1] = etRust[k * 3 + 1]; E[k * 3 + 2] = S.z; } etPos.needsUpdate = true; etiket.computeVertexNormals();
    }
    if (mix !== nu.mix || vouw !== nu.vouw || open !== nu.open) {
      const hk = -(1 - vouw) * 1.25, ch = Math.cos(hk), sh = Math.sin(hk);
      for (const s of lijst) { const { nu: gu, nv: gw } = s.d, T = s.top, TN = s.tn, pa = s.d.p, pb = s.alt ? s.alt.p : pa, m = s.alt ? mix : 0;
        for (let k = 0; k < s.n * 3; k += 3) { let x = lerp(pa[k], pb[k], m), y = lerp(pa[k + 1], pb[k + 1], m), z = lerp(pa[k + 2], pb[k + 2], m);
          if (s.revers && hk) { const rx = x - A[0], ry = y - A[1], rz = z - A[2], dt = rx * as[0] + ry * as[1] + rz * as[2], kx = as[1] * rz - as[2] * ry, ky = as[2] * rx - as[0] * rz, kz = as[0] * ry - as[1] * rx; x = A[0] + rx * ch + kx * sh + as[0] * dt * (1 - ch); y = A[1] + ry * ch + ky * sh + as[1] * dt * (1 - ch); z = A[2] + rz * ch + kz * sh + as[2] * dt * (1 - ch); }
          T[k] = x; T[k + 1] = y; T[k + 2] = z; }
        /* normaal van het bovenvlak uit het rooster */
        for (let j = 0; j < gw; j++) for (let i = 0; i < gu; i++) { const k = (j * gu + i) * 3, i0 = (j * gu + Math.max(0, i - 1)) * 3, i1 = (j * gu + Math.min(gu - 1, i + 1)) * 3, j0 = (Math.max(0, j - 1) * gu + i) * 3, j1 = (Math.min(gw - 1, j + 1) * gu + i) * 3;
          const ax = T[i1] - T[i0], ay = T[i1 + 1] - T[i0 + 1], az = T[i1 + 2] - T[i0 + 2], bx = T[j1] - T[j0], by = T[j1 + 1] - T[j0 + 1], bz = T[j1 + 2] - T[j0 + 2]; let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const l = Math.hypot(nx, ny, nz) || 1; const r = s.richting; TN[k] = r * nx / l; TN[k + 1] = r * ny / l; TN[k + 2] = r * nz / l; }
        const sp = s.links, zetP = (v, x, y, z) => { if (s.open && open > 0) { sla(x, y, z, open, S); x = S.x; z = S.z; } dp[v * 3] = x * sp; dp[v * 3 + 1] = y; dp[v * 3 + 2] = z; du[v * 2] = x * sp / TEGEL; du[v * 2 + 1] = y / TEGEL; };
        for (let k = 0; k < s.n; k++) { const a = k * 3, x = T[a], y = T[a + 1], z = T[a + 2], bx = x - TN[a] * s.d.dik, by = y - TN[a + 1] * s.d.dik, bz = z - TN[a + 2] * s.d.dik; zetP(s.v0 + k, x, y, z); zetP(s.v0 + s.n + k, bx, by, bz); }
        const r0 = s.v0 + s.n * 2; s.lus.forEach((k, e) => { const a = k * 3; zetP(r0 + e, T[a], T[a + 1], T[a + 2]); zetP(r0 + s.rand + e, T[a] - TN[a] * s.d.dik, T[a + 1] - TN[a + 1] * s.d.dik, T[a + 2] - TN[a + 2] * s.d.dik); });
        s.lus.forEach((k, e) => { const a = k * 3, i = k % gu, j = (k - i) / gu, ki = (i === 0 ? k + 1 : i === gu - 1 ? k - 1 : k) * 3, kj = (j === 0 ? k + gu : j === gw - 1 ? k - gu : k) * 3, d = [0, 0, 0], l1 = ki === a ? 1 : Math.hypot(T[a] - T[ki], T[a + 1] - T[ki + 1], T[a + 2] - T[ki + 2]) || 1, l2 = kj === a ? 1 : Math.hypot(T[a] - T[kj], T[a + 1] - T[kj + 1], T[a + 2] - T[kj + 2]) || 1;
          for (let c = 0; c < 3; c++) d[c] = (T[a + c] - T[ki + c]) / l1 + (T[a + c] - T[kj + c]) / l2; const l = (Math.hypot(...d) || 1) / .003;
          for (let u = 0; u < 2; u++) { const z = s.d.dik * .55; let px = T[a] - TN[a] * z + u * d[0] / l, py = T[a + 1] - TN[a + 1] * z + u * d[1] / l, pz = T[a + 2] - TN[a + 2] * z + u * d[2] / l; if (s.open && open > 0) { sla(px, py, pz, open, S); px = S.x; pz = S.z; } sPos.setXYZ(s.s0 + e * 2 + u, px * sp, py, pz); } });
      }
      sPos.needsUpdate = dPos.needsUpdate = true; delen.attributes.uv.needsUpdate = true; delen.computeVertexNormals();
    }
    nu.mix = mix; nu.vouw = vouw; nu.open = open;
  }
  zet(0, 1, 0);

  function knopen(open = 0) {
    const uit = [], op = .0028, K = kop.knopen, een = (k, sp, mee2) => { let x = k[0], y = k[1], z = k[2], nx = k[3], ny = k[4], nz = k[5]; if (mee2) { x += nx * .0027; y += ny * .0027; z += nz * .0027; if (open > 0) { sla(x, y, z, open, S); const al = open * 1.66 * sm(1.38, 1.20, y), c = Math.cos(al), s = Math.sin(al), ox = nx; x = S.x; z = S.z; nx = ox * c + nz * s; nz = -ox * s + nz * c; } }
      uit.push({ p: popPunt(sp * (x + nx * op), y + ny * op, z + nz * op), n: popRichting(sp * nx, ny, nz).normalize(), r: k[6] }); };
    een(K[0], 1, true); een(K[1], 1, true); for (const sp of [1, -1]) for (let k = 2; k < K.length; k++) een(K[k], sp, false);
    return uit;
  }
  function naad() {
    const ruw = kop.naad, uit = [], v1 = new THREE.Vector3(); let rest = 0;
    for (let k = 0; k < ruw.length - 1; k++) { const a = ruw[k], b = ruw[k + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); let d = rest; while (d < l) { const t = d / l, n = [3, 4, 5].map(c => lerp(a[c], b[c], t)), nl = Math.hypot(...n); uit.push({ p: popPunt(lerp(a[0], b[0], t) + n[0] / nl * .001, lerp(a[1], b[1], t) + n[1] / nl * .001, lerp(a[2], b[2], t) + n[2] / nl * .001), n: popRichting(n[0] / nl, n[1] / nl, n[2] / nl) }); d += .002; } rest = d - l; }
    for (let r = 0; r < 6; r++) for (let k = 1; k < uit.length - 1; k++) { uit[k].p.lerp(v1.addVectors(uit[k - 1].p, uit[k + 1].p).multiplyScalar(.5), .5); uit[k].n.lerp(uit[k - 1].n, .3).normalize(); }
    return uit;
  }
  return { geo, binnen, delen, schaduw, etiket, zet, knopen, naad };
}
