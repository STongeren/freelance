// De monteur: ziet wat er stuk is, pakt het goede gereedschap, loopt erheen, repareert en kijkt of het klopt.
import * as T from 'three';
import { loadMens, Spring, Spring3, track } from './mens.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, sm = u => { u = cl(u); return u * u * u * (u * (u * 6 - 15) + 10); };
const OFF = { zadel: .44, bel: -.05, licht: -.3, rem: -.32, spaak: -.1, ketting: .1, band: .02, beurt: .1 }, TOOL = { band: '', spaak: 'spaak', ketting: '', rem: 'schroef', licht: 'schroef', zadel: 'sleutel', bel: 'schroef', beurt: 'sleutel' }, DUR = { band: 4.3, spaak: 4.6, ketting: 4.4, rem: 4.2, licht: 3.6, zadel: 3.5, bel: 3.3, beurt: 3.4 };
export function maakMonteur(o) {
  const { S, SPOT, jobs, sel, began, done, snd, fix, bike, calm, cam } = o, SC = 1.66, HOME = 2.42, LANE = -.82;
  const api = { g: null, job: null, ready: false, ph: 'rust', tick() { if (calm && jobs.length) { const k = jobs.shift(); if (sel.has(k)) began.add(k); } return null; }, dbg: {} };
  const M = (c, r = .5, x = {}) => new T.MeshStandardMaterial({ color: c, roughness: r, ...x }), chr = M('#dfe6ea', .18, { metalness: 1 }), put = (g, m, p, x = 0, y = 0, z = 0) => { const q = new T.Mesh(g, m); q.position.set(x, y, z); q.castShadow = true; p.add(q); return q; };
  /* gereedschap: steel in het midden, werkkant naar +y */
  function sleutel() { const g = new T.Group(); put(new T.BoxGeometry(.017, .15, .0055), chr, g); const j = put(new T.TorusGeometry(.017, .0065, 8, 20, 4.5), chr, g, 0, .09, 0); j.rotation.z = 2.46; put(new T.TorusGeometry(.013, .006, 8, 20), chr, g, 0, -.087, 0); return g; }
  function schroef() { const g = new T.Group(); put(new T.CylinderGeometry(.015, .013, .085, 14), M('#d4222a', .4), g); put(new T.CylinderGeometry(.016, .016, .012, 14), M('#1b1b1b', .5), g, 0, -.036, 0); put(new T.CylinderGeometry(.0042, .0042, .115, 8), chr, g, 0, -.1, 0); put(new T.BoxGeometry(.009, .012, .0025), chr, g, 0, -.16, 0); return g; }
  function spaak() { const g = new T.Group(); const d = put(new T.CylinderGeometry(.02, .02, .009, 18), M('#ffcb1f', .35), g, 0, .0, 0); d.rotation.x = 1.5708; put(new T.BoxGeometry(.008, .012, .012), chr, g, 0, .024, 0); return g; }
  loadMens(o.url || 'mens.bin?v=2').then(lib => {
    const h = lib.make({ body: 'monteur', parts: ['pet', 'haarPet', 'snor'], sleeve: .5, cuff: 1, col: { cuff: '#e6e0d2' } }), g = h.g, k = h.k; g.scale.setScalar(SC); g.position.set(HOME, 0, LANE); g.rotation.y = -.42; S.add(g); api.g = g; api.h = h;
    /* gereedschap in de hand en aan de heup */
    const tools = { sleutel: sleutel(), schroef: schroef(), spaak: spaak() }, belt = { sleutel: sleutel(), schroef: schroef(), spaak: spaak() }, HB = h.B.handR;
    { const y = V(-k.hv.x, k.hv.y, k.hv.z), z = V(-k.hn.x, k.hn.y, k.hn.z), x = V().crossVectors(y, z), q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z));
      for (const n in tools) { const t = tools[n]; t.position.set(-k.grip.x, k.grip.y, k.grip.z); t.quaternion.copy(q); if (n === 'spaak') t.position.set(-k.tip.x, k.tip.y, k.tip.z); t.visible = false; HB.add(t); } }
    const HOL = V(-.215, .79, .0); { const hp = h.rest[0], loop = put(new T.BoxGeometry(.012, .05, .07), M('#1a3466', .9), h.B.heup, -.197, .06, .0); let i = 0; for (const n in belt) { const t = belt[n]; t.position.set(HOL.x - hp.x - .004, HOL.y - hp.y - .06 + (n === 'schroef' ? .04 : 0), HOL.z - hp.z + (i - 1) * .03); if (n === 'schroef') t.rotation.z = 0; t.rotation.y = 1.5708; h.B.heup.add(t); i++; } }
    /* vloerpomp bij het achterwiel */
    const pomp = new T.Group(), PX0 = SPOT.band[0] + .02, PZ = -.42; pomp.position.set(PX0, 0, PZ); S.add(pomp); const yel = M('#ffcb1f', .35), blk = M('#1b1b1b', .6);
    put(new T.BoxGeometry(.46, .035, .13), blk, pomp, 0, .02, 0); put(new T.CylinderGeometry(.05, .055, .95, 20), yel, pomp, 0, .5, 0); put(new T.CylinderGeometry(.058, .058, .05, 20), blk, pomp, 0, .98, 0); const dial = put(new T.CylinderGeometry(.07, .07, .03, 20), M('#fff', .3), pomp, 0, .16, .075); dial.rotation.x = 1.5708;
    const rod = put(new T.CylinderGeometry(.013, .013, .6, 8), chr, pomp, 0, 1.2, 0), bar = put(new T.CapsuleGeometry(.026, .3, 6, 12), blk, pomp, 0, 1.5, 0); bar.rotation.z = 1.5708;
    const hose = new T.Mesh(new T.BufferGeometry(), blk); hose.castShadow = true; S.add(hose); const VALVE = SPOT.band[1].clone().add(V(.02, .04, -.07)), CLIP = V(PX0 + .09, .78, PZ), hoseEnd = CLIP.clone(), hoseWas = V(9, 9, 9);
    function drawHose() { if (hoseWas.distanceToSquared(hoseEnd) < 1e-6) return; hoseWas.copy(hoseEnd); hose.geometry.dispose(); const a = V(PX0, .1, PZ + .06), m = a.clone().lerp(hoseEnd, .5); m.y = Math.min(a.y, hoseEnd.y) * .4 + .03; m.z += .12; hose.geometry = new T.TubeGeometry(new T.CatmullRomCurve3([a, V(PX0 + .03, .06, PZ + .16), m, hoseEnd.clone().add(V(0, -.05, -.04)), hoseEnd]), 24, .012, 6); }
    let handleY = 1.5; const setHandle = y => { handleY = y; bar.position.y = y; rod.position.y = y - .3; };
    /* ---------- toestand ---------- */
    let ph = 'rust', pt = 0, job = null, tool = '', hit = false, v = 0, t = 0, idle = { n: '', t: 0, next: 3, side: 1, st: 2, lk: 0, lt: 0 }, react = 0, lastStep = 0;
    const X = { yaw: new Spring(2.4, 1, -.42), z: new Spring(2, 1, LANE), drop: new Spring(2.1, .9), wide: new Spring(2.2, 1), lean: new Spring(2.4, .85), twist: new Spring(2.4, .9), shift: new Spring(.9, 1), wR: new Spring(1.9, 1), wL: new Spring(1.9, 1), cR: new Spring(7, 1, .3), cL: new Spring(7, 1, .3), tR: new Spring(7, 1, .25), tL: new Spring(7, 1, .25), nod: new Spring(3.2, .45), brow: new Spring(4, .7), sq: new Spring(5, 1), roll: new Spring(1.2, 1), back: new Spring(2.2, 1) };
    const HR = { p: new Spring3(5.5, 1), v: V(0, 1, 0), n: V(0, 0, 1) }, HL = { p: new Spring3(5.5, 1), v: V(0, 1, 0), n: V(0, 0, 1) }, lookP = new Spring3(3, 1, V(0, 2, 6)), lk = V(), a = V(), b = V(), c = V(), d = V(), e = V();
    const toC = (w, out) => g.worldToLocal(out.copy(w)), part = (kk, out) => out.copy(SPOT[kk][1]);
    /* wat een hand wil: m = 0 hangen, 1 vuist om gereedschap (P = greep), 2 platte hand (P = handpalm) */
    const want = { R: { m: 0, P: V(), v: V(), n: V(), curl: .3, th: .25, f: 5.5 }, L: { m: 0, P: V(), v: V(), n: V(), curl: .3, th: .25, f: 5.5 } };
    const setH = (s, m, P, vv, n, curl = .3, th = .25, f = 5.5) => { const w = want[s]; w.m = m; w.P.copy(P); w.v.copy(vv); w.n.copy(n); w.curl = curl; w.th = th; w.f = f; };
    const take = n => { if (tool) { tools[tool].visible = false; belt[tool].visible = true; } tool = n; if (n) { tools[n].visible = true; belt[n].visible = false; snd(900, .03, 0, .02, 'triangle'); } };
    const go = (p) => { ph = p; pt = 0; };
    function nextJob() { while (jobs.length) { const kk = jobs.shift(); if (sel.has(kk)) return kk; } return null; }
    /* ---------- het werk zelf: per klus een eigen handeling. Alles in de ruimte van de figuur. ---------- */
    const Pc = V(), act = {
      /* kwartslagen met de steeksleutel, telkens opnieuw aanzetten */
      draai(u, n, T1, C, lh) { const i = Math.min(n - 1, Math.floor(u / T1)), q = cl((u - i * T1) / T1), last = i === n - 1, pull = sm(q / .5), back = last ? 0 : sm((q - .62) / .38), lift = last ? 0 : Math.sin(Math.PI * cl((q - .62) / .38)), an = .55 - 1.25 * (pull - back);
        a.set(-Math.cos(an), Math.sin(an), -.18).normalize(); b.copy(C).addScaledVector(a, .108); b.z -= lift * .035; b.y += lift * .01; c.copy(a).negate(); setH('R', 1, b, c, d.set(0, -1, .25), 1, 1, 9);
        if (lh) setH('L', 2, lh, d.set(-.1, .1, 1), e.set(0, -1, .15), .35, .3);
        wantB.lean += .07 * Math.sin(Math.PI * cl(q / .55)); wantB.twist += .1 * (pull - back) - .03; if (q > .5 && act.tick !== i) { act.tick = i; snd(1500 + i % 2 * 500, .03, 0, .03); } return last && q > .5; },
      /* schroevendraaier: punt blijft op de schroef, de pols draait en pakt over */
      schroef(u, n, T1, C, ax, lh) { const i = Math.min(n - 1, Math.floor(u / T1)), q = cl((u - i * T1) / T1), last = i === n - 1, tw = sm(q / .55), back = last ? 0 : sm((q - .62) / .38), th = -0.5 + 1.7 * (tw - back);
        a.copy(ax).normalize(); b.copy(C).addScaledVector(a, .163 + .004 * Math.sin(u * 40) * (tw < 1 ? 1 : 0)); d.set(0, 1, .2).addScaledVector(a, -a.y).normalize().applyAxisAngle(a, th); setH('R', 1, b, a, d, back > 0 && back < 1 ? .82 : 1, 1, 9);
        if (lh) setH('L', 2, lh, d.set(-.1, .1, 1), e.set(0, -1, .15), .35, .3);
        wantB.twist += .05 * (tw - back); if (q > .5 && act.tick !== i) { act.tick = i; snd(700 + i * 60, .025, 0, .02, 'triangle'); } return last && q > .55; },
      zadel(u) { const C = toC(Pc.copy(SPOT.zadel[1]).add(V(.02, .02, -.1)), V()), top = toC(V(SPOT.zadel[1].x - .02, SPOT.zadel[1].y + .3 + (1 - cl(fix.zadel)) * .03, -.02), V());
        lk.copy(SPOT.zadel[1]); if (u < 2.25) return act.draai(u - .25, 3, .66, C, top) && u > .25;
        const p = u - 2.25; top.y -= Math.abs(Math.sin(p * 9)) * .03 * ss(1.1, .2, p) - .03; setH('L', 2, top, d.set(-.1, .1, 1), e.set(0, -1, .1), .3, .3, 8); wantB.nod = p > .5 ? 1 : 0; return true; },
      beurt(u) { const C = toC(Pc.copy(SPOT.beurt[1]).add(V(.05, .1, -.12)), V()), l = toC(V(SPOT.beurt[1].x + .5, SPOT.beurt[1].y + .55, -.1), V()); lk.copy(SPOT.beurt[1]); lk.x += Math.sin(u * 1.6) * .8; lk.y += .3;
        if (u < 2.3) return act.draai(u - .2, 3, .68, C, l) && u > .2; wipe(u - 2.3); return true; },
      licht(u) { const P = SPOT.licht[1], C = toC(Pc.set(P.x - .06, P.y - .02, -.1), V()), l = toC(V(P.x + .42, P.y + .02, -.05), V()); lk.copy(P);
        if (u < 2.1) return act.schroef(u - .3, 3, .58, C, a.set(-.3, .18, -1), null) && u > .3;
        const p = u - 2.1; setH('L', 2, l, d.set(0, 1, .2), e.set(-1, 0, .15), .15, .1, 6); lk.set(P.x + .5, P.y, 0); wantB.nod = p > .7 ? 1 : 0; wantB.brow = 1; return true; },
      bel(u) { const P = SPOT.bel[1], C = toC(Pc.set(P.x, P.y + .06, .2), V()); lk.copy(P); lk.z = .3; wantB.lean += .12;
        if (u < 1.9) return act.schroef(u - .3, 3, .52, C, a.set(-.28, .3, -1), null) && false;
        const p = u - 1.9, tap = Math.max(0, Math.sin((p - .15) * 9.5)) * ss(.15, .3, p) * ss(.85, .7, p); C.y += .09 - tap * .075; C.z -= .02; a.set(-.3, .75, -.6).normalize(); b.copy(C).addScaledVector(a, .163); setH('R', 1, b, a, d.set(0, .3, 1), 1, 1, 10); wantB.nod = p > .95 ? 1 : 0; return p > .42; },
      rem(u) { const P = SPOT.rem[1], C = toC(Pc.set(P.x - .03, P.y, -.13), V()), rim = toC(V(P.x + .3, P.y + .42, -.09), V()); lk.copy(P);
        if (u < 2) return act.schroef(u - .3, 3, .55, C, a.set(-.35, .1, -1), null) && u > .3;
        const p = u - 2; /* wiel een zwieper geven, dan knijpen: het wiel staat meteen stil */
        rim.y -= sm(cl((p - .3) / .25)) * .16; rim.x += sm(cl((p - .3) / .25)) * .05; setH('L', 2, rim, d.set(.2, -.4, 1), e.set(.2, -1, .3), .3, .3, 8); if (p > .42 && act.tick !== 'z') { act.tick = 'z'; bike.W2.v = Math.max(bike.W2.v, 8); }
        if (p > 1.15) { const cp = toC(Pc.set(P.x + .02, P.y + .05, -.1), V()); setH('L', 1, cp, d.set(-1, 0, .2), e.set(0, -.3, 1), ss(1.2, 1.4, p), .6, 8); if (p > 1.42) { bike.W2.v *= .6; if (act.tick !== 'k') { act.tick = 'k'; snd(240, .08, 0, .04, 'sawtooth'); } } wantB.nod = p > 1.7 ? 1 : 0; } return true; },
      spaak(u) { const P = SPOT.spaak[1], top = toC(V(P.x - .42, P.y + .7, -.09), V()), sp = toC(Pc.set(P.x - .2, P.y + .56, -.1), V()); lk.set(P.x, P.y + .6, 0);
        const spin = (p, v2) => { const q = sm(cl(p / .3)); top.y -= q * .22; top.x -= q * .08; setH('L', 2, top, d.set(.1, -.5, 1), e.set(.3, -1, .4), .3, .3, 8); if (p > .16 && act.tick !== v2) { act.tick = v2; bike.W2.v = v2; } };
        if (u < .8) { spin(u - .3, 9); return false; } if (u < 1.7) { wantB.squint = 1; wantB.tilt = .22; wantB.lean += .1; lk.set(P.x, P.y + .78, 0); return false; }
        if (u < 3.5) { const p = u - 1.7, i = Math.min(2, Math.floor(p / .55)), q = (p - i * .55) / .55, tw = sm(q / .6) - sm((q - .65) / .35); a.set(-.5, .1, -1).normalize(); b.copy(sp); d.set(0, 1, 0).applyAxisAngle(a, -.3 + tw * .9); setH('R', 2, b, e.copy(a).negate(), d.crossVectors(a, d), .78, .85, 9); if (q > .5 && act.tick !== 's' + i) { act.tick = 's' + i; snd(2100 + i * 200, .03, 0, .02, 'triangle'); } lk.copy(Pc); return false; }
        spin(u - 3.6, 12); wantB.nod = u > 4.1 ? 1 : 0; return u > 3.78; },
      ketting(u) { const P = SPOT.ketting[1], bb = o.bb, lo = toC(V(P.x - .42, P.y - .2, -.1), V()), ring = toC(V(bb.x - .12, bb.y - .16, -.12), V()); lk.copy(P); lk.y -= .1;
        if (u < 1.9) { /* ketting met twee handen op het blad leggen */ const q = sm(cl((u - .5) / .5)), pr = sm(cl((u - 1.25) / .25)); lo.y += q * .1 - pr * .03; ring.y += q * .14 - pr * .04; ring.x += pr * .04;
          setH('L', 2, lo, d.set(.3, -.2, 1), e.set(.1, 1, .3), .7, .7, 8); setH('R', 2, ring, d.set(.1, -.1, 1), e.set(-.2, 1, .2), .7, .7, 8); wantB.lean += .06 * pr; return u > 1.42; }
        /* aan de trapper draaien: de hand blijft op de trapper */ const th = bike.crank.rotation.z, ped = toC(V(bb.x - .43 * Math.sin(th), bb.y + .43 * Math.cos(th), -.29), V()); const on = ss(1.9, 2.3, u) * ss(4.0, 3.7, u);
        if (u > 2.25 && u < 3.7) bike.W1.v += (13 - bike.W1.v) * .12; setH('R', 1, ped, d.set(.15, .1, 1), e.set(0, -1, .1), .9, .8, 12); want.R.w = on; setH('L', 2, toC(V(P.x - .5, P.y + .75, -.2), V()), d.set(.2, -.3, 1), e.set(0, -1, .3), .3, .3); lk.set(bb.x - .5, bb.y, 0); wantB.nod = u > 3.9 ? 1 : 0; return true; },
      band(u) { const P = SPOT.band[1]; lk.copy(VALVE);
        if (u < 1.25) { /* slang op het ventiel */ const q = sm(cl((u - .15) / .45)), r = sm(cl((u - .6) / .4)); a.copy(CLIP).lerp(VALVE, r); a.y += Math.sin(Math.PI * r) * .1; hoseEnd.copy(a); b.copy(CLIP).lerp(a, q); setH('L', 2, toC(b.add(V(0, .03, -.06)), V()), d.set(-.3, -.5, 1), e.set(.2, -1, .5), .75, .8, 8); want.L.w = ss(.1, .3, u) * ss(1.25, 1.05, u); if (r >= 1 && act.tick !== 'v') { act.tick = 'v'; snd(320, .05, 0, .03, 'square'); } wantB.drop = .32 * Math.sin(Math.PI * cl(u / 1.2)) ** .7; wantB.lean += .25 * Math.sin(Math.PI * cl(u / 1.2)); return false; }
        hoseEnd.copy(VALVE); const p = u - 1.3, n = 5, T1 = .56, i = Math.min(n - 1, Math.floor(p / T1)), q = cl((p - i * T1) / T1), dn = p > n * T1 ? 0 : sm(q / .42) - sm((q - .48) / .52), y = 1.5 - dn * .46 * ss(0, .3, p + .3);
        if (p > -.28) setHandle(y); for (const [s, sx] of [['L', 1], ['R', -1]]) { setH(s, 1, toC(V(PX0 + sx * .13, handleY, PZ), V()), d.set(-sx, 0, 0), e.set(0, -1, .12), 1, 1, 14); want[s].w = ss(-.3, -.05, p) * ss(n * T1 + .45, n * T1 + .2, p); }
        wantB.drop = dn * .1; wantB.lean += .16 + dn * .3; wantB.back = -.02; lk.set(PX0, .9 + .4 * (1 - dn), PZ); if (q > .4 && act.tick !== i && p > 0 && p < n * T1) { act.tick = i; snd(150, .12, 0, .05, 'sine'); snd(90, .1, .02, .04, 'triangle'); }
        if (p > n * T1 + .1) { lk.copy(P); wantB.nod = 1; } return i >= 2 && q > .4; },
    };
    const wantB = { drop: 0, lean: 0, twist: 0, nod: 0, brow: 0, squint: 0, tilt: 0, back: 0 };
    function wipe(p) { const s = Math.sin(p * 13) * .035 * ss(0, .15, p) * ss(1.1, .9, p); setH('L', 2, a.set(.055, .94 + s, .215), d.set(-.8, .3, .4), e.set(-.5, -.2, -1), .3, .3, 7); setH('R', 2, b.set(-.055, .94 - s, .235), d.set(.8, .3, .4), e.set(.5, -.2, -1), .3, .3, 7); lk.set(g.position.x, 1.5, 1); }
    function thumb(p) { const r = sm(cl(p / .3)) * (1 - sm(cl((p - .85) / .3))); setH('L', 1, a.set(.24, 1.16 + .04 * Math.sin(p * 9) * r, .3), d.set(0, 1, 0), e.set(-1, 0, .1), 1, -.6, 7); want.L.w = r; }
    /* ---------- elk beeld ---------- */
    api.tick = (dt, tm) => { t += dt; pt += dt; const P = g.position; let tx = HOME, tz = LANE, yawT = -.42, drop = 0, wideT = 0;
      for (const kk in wantB) wantB[kk] = 0; want.R.m = want.L.m = 0; want.R.w = want.L.w = 1; lk.set(P.x + 1, 1.9, 6);
      if (job && !sel.has(job) && ph !== 'klaar' && ph !== 'rust') { job = null; go('klaar'); pt = 9; }
      if (ph === 'rust') { job = nextJob(); if (job) { go('zien'); hit = false; act.tick = null; } else rust(dt); }
      if (ph === 'zien') { part(job, lk); wantB.brow = 1; tx = P.x; yawT = X.yaw.x; if (pt > .42) go(TOOL[job] === tool ? 'loop' : 'pak'); }
      if (ph === 'pak') { /* oud gereedschap terug aan de heup, nieuw eruit */ part(job, lk); const nt = TOOL[job], two = tool && nt, D = tool || nt ? .5 : 0, q = pt / Math.max(D, .01);
        if (D) { const r = Math.sin(Math.PI * cl(two ? (q % 1) : q)); want.R.w = r; setH('R', 1, a.copy(HOL).add(V(-.02, .06, .03)), d.set(0, 1, 0), e.set(1, 0, .2), 1, 1, 8); if ((two ? (q % 1) : q) > .5 && act.tick !== 'p' + Math.floor(q)) { act.tick = 'p' + Math.floor(q); take(two && q < 1 ? '' : nt); } }
        tx = pt > .18 ? SPOT[job][0] + OFF[job] : P.x; if (pt >= D * (two ? 2 : 1)) go('loop'); }
      if (ph === 'loop' || ph === 'pak') { if (ph === 'loop') { part(job, lk); tx = SPOT[job][0] + OFF[job]; } const dx = tx - P.x; yawT = Math.abs(dx) > .45 ? Math.sign(dx) * 1.15 : .0; if (ph === 'loop' && Math.abs(dx) < .02 && Math.abs(v) < .05) { go('werk'); act.tick = null; } }
      if (ph === 'werk' || ph === 'klaar') { tx = job ? SPOT[job][0] + OFF[job] : P.x; yawT = 0; tz = LANE + .06; }
      if (ph === 'werk') { const low = cl((1.75 - SPOT[job][1].y) / 1.15); drop = (job === 'band' ? 0 : .4 * low * low); wideT = .07 * low; wantB.lean += .1 + .18 * low;
        const u = pt - .35 * low - .6; if (act[job](Math.max(0, u)) && u > 0 && !hit) { hit = true; began.add(job); done(job); }
        if (pt > DUR[job] + .35 * low + .5) { go('klaar'); react = (react + 1) % 3; } }
      if (ph === 'klaar') { /* tevreden: duim, knik of handen afvegen, en door naar de volgende klus */ if (job) part(job, lk); if (pt < 1) { if (react === 0) thumb(pt); else if (react === 1) { wantB.nod = 1; lk.copy(cam.position); } else wipe(pt); if (react === 0) lk.copy(cam.position); }
        if (pt > (job ? 1.05 : .1)) { job = nextJob(); if (job) { go('zien'); pt = .2; hit = false; act.tick = null; } else go(tool ? 'weg' : 'rust'); } }
      if (ph === 'weg') { tx = P.x; yawT = X.yaw.x; const r = Math.sin(Math.PI * cl(pt / .5)); want.R.w = r; setH('R', 1, a.copy(HOL).add(V(-.02, .06, .03)), d.set(0, 1, 0), e.set(1, 0, .2), 1, 1, 8); if (pt > .25 && tool) take(''); if (pt > .5) go('rust'); }
      if (ph === 'rust' && !job) { const dx = HOME - P.x; yawT = Math.abs(dx) > .45 ? Math.sign(dx) * 1.15 : -.42 + idle.side * .08; }
      /* verplaatsen: rustig op gang, zacht aankomen */
      const dx = tx - P.x, vt = Math.abs(dx) < .012 ? 0 : Math.sign(dx) * Math.min(2.25, Math.abs(dx) * 3.4 + .22), turned = Math.abs(Math.atan2(Math.sin(yawT - g.rotation.y), Math.cos(yawT - g.rotation.y))) < 1.1 || Math.abs(dx) < .5;
      v += cl((turned ? vt : vt * .25) - v, -dt * 7, dt * 5.5); if (Math.abs(dx) < .012 && Math.abs(v) < .3) v = 0; const st = v * dt; P.x += Math.abs(st) > Math.abs(dx) && Math.sign(st) === Math.sign(dx) ? dx : st;
      P.z = X.z.to(tz, dt); g.rotation.y = X.yaw.to(yawT, dt);
      X.drop.to(drop + wantB.drop, dt); X.wide.to(wideT, dt); X.lean.to(wantB.lean, dt); X.twist.to(wantB.twist, dt); X.back.to(wantB.back, dt);
      const D = X.drop.x; h.walk(dt, { drop: D, wide: X.wide.x, knee: D * 1.3, pitch: D * .55 + X.lean.x * .3, back: -D * .3 + X.back.x, lean: D * .35 + X.lean.x, twist: X.twist.x, shift: X.shift.x, roll: X.roll.x, toe: .12 + D * .6 });
      for (const ev of h.events) if (ev[0] === 'stap' && Math.abs(v) > .3 && t - lastStep > .12) { lastStep = t; } h.events.length = 0;
      /* handen: hangen, of naar hun werk, met een veer ertussen zodat niets verspringt */
      g.updateMatrixWorld(true);
      for (const [s, i, Hs, ws, cs, ts] of [['L', 0, HL, X.wL, X.cL, X.tL], ['R', 1, HR, X.wR, X.cR, X.tR]]) { const w = want[s], on = w.m ? w.w : 0; ws.to(on > .02 ? 1 : 0, dt); const ww = cl(ws.x) * (w.m ? cl(w.w * 1.0) : 1);
        h.hang(i, undefined, i ? .05 : .05, 0); const A = h.arm[i];
        if (w.m) { { const far = ss(.05, .26, Hs.p.p.distanceTo(w.P)), f1 = w.f + (Math.min(w.f, 2.1) - w.f) * far, ff = 2.1 + (f1 - 2.1) * cl(ws.x) ** 3; Hs.p.s.forEach(q => q.f = ff * 6.2832); } if (ws.x < .03 && !Hs.live) Hs.p.set(A.T); Hs.live = true; Hs.p.to(w.P, dt); A.rate = 1 - Math.exp(-dt * (2.4 + (w.f - 2.4) * cl(ws.x) ** 3) * 2.4); Hs.v.copy(w.v); Hs.n.copy(w.n); Hs.m = w.m; } else if (ws.x < .03) Hs.live = false;
        if (ws.x > .01 && Hs.live) { const www = cl(ws.x) * (w.m ? 1 : 1); if (Hs.m === 1) h.grip(i, Hs.p.p, Hs.v, Hs.n, www); else h.palm(i, Hs.p.p, Hs.v, Hs.n, www); if (Hs.m === 1 || w.m) A.pole.set(A.s * .75, -.45, -.5); }
        A.curl = cs.to(w.m ? w.curl : (i === 1 && tool ? 1 : .32), dt); A.thumb = ts.to(w.m ? w.th : (i === 1 && tool ? 1 : .25), dt); }
      X.nod.to(wantB.nod, dt); X.brow.to(wantB.brow, dt); X.sq.to(wantB.squint, dt); h.squint = X.sq.x; h.U.uFace.value.x = X.brow.x * .8; h.U.uFace.value.y = .55 + .35 * cl(X.nod.x); h.open = .4 * cl(X.nod.x);
      lookP.to(lk, dt); h.look = lookP.p; h.life(dt, { pitch: Math.sin(cl(X.nod.x, 0, 1.3) * 2.2) * .0 + X.nod.v * .05 + D * .25, tilt: wantB.tilt * .0 + X.sq.x * .2 });
      h.solve(); h.after(); drawHose(); api.job = job; api.ph = ph; return job; };
    /* ---------- in rust: kleine dingen doen ---------- */
    function rust(dt) { const I = idle; I.t += dt; I.st -= dt; if (I.st < 0) { I.st = 3.5 + Math.random() * 3; I.side *= -1; } X.shift.to(I.side * .03, dt); X.roll.to(I.side * .025, dt);
      I.lt -= dt; if (I.lt < 0) { I.lt = 1.6 + Math.random() * 2.6; I.lk = (I.lk + 1 + (Math.random() * 3 | 0)) % 5; } const L = [[0, 1.4, 0], [cam.position.x, cam.position.y, cam.position.z], [-1.6, .8, 0], [1.4, 2.2, 0], [3.6, 1.6, -1.5]][I.lk]; lk.set(...L);
      if (Math.abs(HOME - g.position.x) > .1) { I.n = ''; return; }
      if (!I.n && I.t > I.next) { I.n = ['pet', 'heup', 'veeg'][Math.random() * 3 | 0]; I.t = 0; }
      const p = I.t; if (I.n === 'pet') { /* pet rechtzetten */ const r = sm(cl(p / .45)) * (1 - sm(cl((p - 1.25) / .4))), tug = Math.sin(cl((p - .5) / .6) * Math.PI * 2) * .012; setH('R', 2, a.set(-.075, 1.655 + tug, .2), d.set(.75, .2, -.5), e.set(.3, -1, -.1), .55, .5, 6); want.R.w = r; wantB.nod = 0; lk.set(g.position.x + .5, 1.6, 5); if (p > 1.7) { I.n = ''; I.t = 0; I.next = 4 + Math.random() * 5; } }
      if (I.n === 'heup') { /* handen in de zij, even achterover */ const r = sm(cl(p / .5)) * (1 - sm(cl((p - 2.6) / .5))); for (const [s, sx] of [['L', 1], ['R', -1]]) { setH(s, 2, a.set(sx * .2, .9, -.01), d.set(sx * .15, -.6, .8), e.set(-sx, -.1, .1), .35, .6, 5); want[s].w = r; } wantB.lean = -.07 * r; wantB.back = .02 * r; if (p > 3.2) { I.n = ''; I.t = 0; I.next = 4 + Math.random() * 5; } }
      if (I.n === 'veeg') { wipe(p); want.L.w = want.R.w = sm(cl(p / .3)) * (1 - sm(cl((p - 1.05) / .3))); lk.set(g.position.x, .9, 1); if (p > 1.4) { I.n = ''; I.t = 0; I.next = 4 + Math.random() * 5; } } }
    for (let i = 0; i < 40; i++) api.tick(1 / 60, 0); api.ready = true;
  });
  return api;
}
