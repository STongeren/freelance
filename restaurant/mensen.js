// De mensen van het restaurant: gasten aan tafel, gasten die lopen, de serveerster en de barman.
import * as T from './three.module.js';
import { loadMens, Spring, Spring3 } from './mens.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = u => u * u * (3 - 2 * u), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), UP = V(0, 1, 0);
const SEAT = .485, OFF = .05; // hoogte van de zitting, en hoe ver iemand naar voren zit
export async function maakMensen({ mat, skin, hair, shirt, pants, hairOf, calm, fork, gWine, gFill, winep }) {
  const lib = await loadMens('mens.bin'), list = [], a = V(), b = V(), c = V(), d = V(), e = V(), q0 = new T.Quaternion();
  /* ---------- wie is wie: lijf, haar en kleren volgen uit het nummer ---------- */
  const hash = k => { let x = Math.imul(k + 11, 2654435761) >>> 0; x ^= x >>> 15; x = Math.imul(x, 2246822519) >>> 0; return x ^ x >>> 13; };
  const frameM = new T.MeshStandardMaterial({ color: '#2a1518', roughness: .3 }), gRing = new T.TorusGeometry(.031, .0036, 6, 20), gBar = new T.BoxGeometry(.018, .0045, .0045), gSide = new T.BoxGeometry(.0045, .0045, .1);
  function bril(h) { const m = h.meta, hb = m.bones[4], ex = m.eye[0] - hb[2], ey = m.eye[1] - hb[3], ez = m.eye[2] - hb[4] + m.er * .82, g = new T.Group();
    for (const s of [-1, 1]) { const r = new T.Mesh(gRing, frameM); r.position.set(s * ex, ey, ez); g.add(r); const l = new T.Mesh(gSide, frameM); l.position.set(s * (ex + .05), ey + .002, ez - .05); l.rotation.y = s * .32; g.add(l); }
    const br = new T.Mesh(gBar, frameM); br.position.set(0, ey + .006, ez + .001); g.add(br); h.B.hoofd.add(g); }
  function lookOf(k) { const h = hash(k), si = k * 3 % 5, sk = skin[si].color, hm = hairOf(k), top = shirt[k * 5 % 8].color, grey = hm === hair[4], dark = si === 2 || si === 4, woman = (h >> 3) % 2 === 1, o = { parts: [], col: { skin: sk, hair: hm.color, top, shoe: '#22121a', sole: '#140c10', iris: ['#5a3a22', '#3a2a1e', '#4a5f7a', '#3f5a44'][dark ? (h >> 20) % 2 : (h >> 20) % 4] } };
    if (woman) { o.col.lip = '#a8434a'; o.lash = 1; o.brow = .8; o.sc = .93 + (h >> 16) % 7 / 100; o.parts.push(dark && (h >> 7) % 2 ? 'haarKrul' : (h >> 7) % 3 === 0 ? 'haarKnot' : 'haarBob');
      if ((h >> 5) % 3 === 0) { o.body = 'jurk'; o.sleeve = .24; o.col.bib = top; o.col.bot = sk; o.col.line = '#d9d9d9'; o.skirt = 1; }
      else { o.body = 'vrouw'; o.sleeve = (h >> 11) % 2 ? 1 : .62; o.col.bib = k % 2 ? '#fffaf3' : shirt[(k * 5 + 3) % 8].color; o.col.bot = pants.color; } }
    else { o.col.lip = new T.Color(sk).multiply(new T.Color('#c98a84')); o.lash = .45; o.brow = 1.15; o.sc = .98 + (h >> 16) % 8 / 100; o.body = 'gilet'; o.sleeve = (h >> 11) % 3 === 0 ? .55 : 1; o.col.bot = pants.color;
      if ((h >> 5) % 3 === 0) { o.col.bib = new T.Color(shirt[(k * 5 + 3) % 8].color).multiplyScalar(.45); o.col.line = '#8a8a8a'; } else { o.col.bib = top; o.col.line = '#ffffff'; }
      o.parts.push(grey && (h >> 7) % 2 ? 'haarRand' : dark && (h >> 8) % 2 ? 'haarKrul' : 'haarKort'); const fh = (h >> 9) % 4; if (fh === 0) o.parts.push('baard'); if (fh === 1) o.parts.push('snor'); }
    o.bril = (h >> 13) % 5 === 0; return o; }
  function maak(L) { const h = lib.make(L); if (L.bril) bril(h); h.g.scale.setScalar(L.sc || 1); h.sc = L.sc || 1; h.skirt = !!L.skirt; h.g.userData.h = h; h.lid = .12; return h; }
  /* ---------- zitten ---------- */
  const zit = (h, dt, u, lean = 0, twist = 0) => h.sit(dt, { u, seat: SEAT / h.sc, feet: .3, toe: .55, wide: h.skirt ? -.012 : .04, lean, twist, knee: h.skirt ? -.06 : .04 });
  /* handen in rust op tafel; w = hoe sterk (0 = laat hangen) */
  const TY = h => .803 / h.sc;
  function rustHand(h, i, w) { const s = i ? -1 : 1; h.palm(i, a.set(s * .17, TY(h) + .028, .31), b.set(-s * .3, 0, 1), c.set(0, -1, 0), w); h.arm[i].pole.set(s * .9, -.5, -.3); }
  function person(k, p) { const g = new T.Group(); p.add(g); const h = maak(lookOf(k)); h.g.position.z = OFF; g.add(h.g); h.mesh.castShadow = false; /* de stoel geeft de schaduw al */
    const fk = new T.Mesh(fork, mat.brass); h.hold(1, fk); fk.translateY(.04);
    const gl = new T.Group(), w1 = new T.Mesh(gWine, mat.glass), w2 = new T.Mesh(gFill, winep); w1.position.y = -.13; w2.position.y = .035; w2.scale.y = .75; gl.add(w1, w2); h.hold(0, gl); gl.visible = false;
    g.userData = { b: new T.Object3D(), hd: new T.Object3D(), k, arms: [], fk, gl, o: k * 1.37, m: 0, h, HL: new Spring3(2.6, 1), HR: new Spring3(2.6, 1), liveS: -1, q: null, t: null, done: false, init: false, ex: { sip: new Spring(3, 1), eat: new Spring(5, 1), talk: new Spring(3, 1), food: new Spring(4, 1) } };
    list.push(g); return g; }
  const live = (q, t, s) => { const u = q.p.userData; u.q = q; u.t = t; u.liveS = s; };
  function gast(D, dt, s) { const h = D.h, q = D.q, act = !calm && D.liveS === s && q, ty = TY(h), pz = ((q ? q.d : .55) - OFF) / h.sc, X = D.ex;
    let food = 0, toast = false, sipT = 0, glass = false, talk = 0, eat = 0;
    if (act) { const L = 14 + D.k % 5, cc = (s + D.o * 3) % L; food = q.f.visible ? 1 : 0; toast = (s + D.t.id * 5) % 31 < 2.6; glass = toast || (cc > 10 && cc < 12.6); sipT = toast ? 0 : glass ? Math.sin((cc - 10) / 2.6 * Math.PI) : 0; talk = !glass && cc > 6 && cc < 9.5 && !food ? 1 : 0;
      if (food && !toast) { const u = Math.max(0, Math.sin((s * .9 + D.o) * 1.15)); eat = sm(u); } }
    X.sip.to(sipT, dt); X.eat.to(eat, dt); X.talk.to(talk, dt); X.food.to(food, dt); const M = h.mouth(e);
    zit(h, dt, 1, .1 + D.b.rotation.x + .07 * X.eat.x * (1 - X.eat.x) * 4, D.b.rotation.y * .7);
    /* links: glas of gebaar */
    const AL = h.arm[0], AR = h.arm[1], rate = 1 - Math.exp(-dt * 9); AL.rate = AR.rate = rate;
    if (glass) { const u = cl(X.sip.x); if (toast) a.set(.1, ty + .42 + Math.sin(s * 5) * .012, .38); else a.set(.19, ty + .14, .34).lerp(b.set(M.x + .012, M.y - .105, M.z + .05), u); b.set(0, 1, 0).lerp(d.set(0, .72, -.7), toast ? 0 : u * u).normalize(); }
    else if (talk) a.set(.24 + Math.sin(s * 3 + D.o) * .06, ty + .2 + Math.sin(s * 4.3 + D.o) * .05, .3); else a.set(.17, ty + .028, .31);
    if (!D.init) { D.HL.set(a); } D.HL.to(a, dt);
    if (glass) h.grip(0, D.HL.p, b, c.set(-1, 0, .15)); else if (talk) h.palm(0, D.HL.p, b.set(-.2, .35, 1), c.set(-.35, .8, -.4)); else h.palm(0, D.HL.p, b.set(-.3, 0, 1), c.set(0, -1, 0));
    AL.pole.set(.9, -.5, -.3); AL.curl += ((glass ? .7 : talk ? .2 : .12) - AL.curl) * (calm ? 1 : rate); AL.thumb += ((glass ? .6 : .2) - AL.thumb) * (calm ? 1 : rate);
    D.gl.visible = glass && D.HL.p.y > ty + .1;
    /* rechts: vork van bord naar mond */
    const f = cl(X.food.x), u = cl(X.eat.x);
    if (f > .5) { a.set(-.05, ty + .105, pz - .17).lerp(b.set(M.x - .075, M.y - .035, M.z + .105), u); a.y += Math.sin(Math.PI * u) * .03; if (u < .02 && eat === 0) a.set(-.17, ty + .075, .3); } else a.set(-.17, ty + .028, .31);
    if (!D.init) { D.HR.set(a); D.init = true; } D.HR.to(a, dt);
    if (f > .5) { b.set(.12, -.5, .85).lerp(d.set(.5, .4, -.75), u).normalize(); c.set(1, -.25, 0).lerp(d.set(.55, -.3, -.75), u); h.grip(1, D.HR.p, b, c); } else h.palm(1, D.HR.p, b.set(.3, 0, 1), c.set(0, -1, 0));
    AR.pole.set(-.9, -.5, -.3); AR.curl += ((f > .5 ? 1 : .12) - AR.curl) * (calm ? 1 : rate); AR.thumb += ((f > .5 ? .9 : .2) - AR.thumb) * (calm ? 1 : rate); D.fk.visible = f > .5;
    h.U.uFace.value.y = .55 + (X.talk.x > .3 ? .3 * Math.sin(s * 9 + D.o) : 0) + .25 * (toast ? 1 : 0);
    h.look = null; h.life(dt, { yaw: D.hd.rotation.y, pitch: D.hd.rotation.x + .28 * Math.sin(Math.PI * cl(u * 1.3)) * f - .12 * X.sip.x, head: .85 }); h.solve(); h.after(); }
  /* ---------- staan en lopen ---------- */
  function staand(L) { const h = maak(L), w = { g: h.g, h, path: [], v: 0, p: 0, go: 0, tor: new T.Group(), hip: new T.Group(), hd: new T.Group(), arms: [], legs: [], u: 0, wR: new Spring(3, 1), HR: new Spring3(3.2, 1) }; h.g.add(w.tor); return w; }
  const out = h => h.skirt ? .1 : .05;
  function sta(w, dt, o) { const h = w.h; h.walk(dt, o || {}); h.hang(0, undefined, out(h)); h.hang(1, undefined, out(h)); }
  const klaar = (w, dt) => { const h = w.h; h.life(dt, { head: .8 }); h.solve(); h.after(); w.p = (h.w ? h.w.ph : 0) * 6.2832; w.go = h.w ? h.w.go : 0; };
  const nieuweGast = k => staand(lookOf(k));
  /* gaan zitten of opstaan: u loopt van 0 (staan) naar 1 (zitten) */
  function zitOver(w, dt) { const h = w.h; if (!w.cap) w.cap = { T: h.leg.map(L => L.T.clone()), p: h.pel.p.clone() };
    h.hang(0, 0, out(h)); h.hang(1, 0, out(h)); zit(h, dt, w.u, .1 * sm(cl(w.u))); const k = sm(cl(w.u * 3)); if (w.inn && k < 1) { h.leg.forEach((L, i) => L.T.lerpVectors(w.cap.T[i], L.T, k)); h.pel.p.lerpVectors(w.cap.p, h.pel.p, k); }
    const hw = sm(cl((w.u - .45) / .55)); if (hw > 0) { h.arm[0].rate = h.arm[1].rate = 1; rustHand(h, 0, hw); rustHand(h, 1, hw); } h.arm[0].curl = h.arm[1].curl = .3 - .18 * hw; }
  /* een gast per beeld; geeft false als hij klaar is */
  function loop(w, dt, walk, S) { const h = w.h, q = w.q, ys = q.s.rotation.y; w.wait -= dt;
    if (w.inn) { if (w.wait > 0) return true; w.g.visible = true;
      if (!w.zit) { if (walk(w, dt, 2.5)) { const dy = wrap(ys - w.g.rotation.y); w.g.rotation.y += dy * Math.min(1, dt * 7); w.t0 = (w.t0 || 0) + dt; if (Math.abs(dy) < .06 && w.t0 > .45 && !h.w.f[0].sw && !h.w.f[1].sw) { w.zit = true; w.g.rotation.y = ys; } } sta(w, dt); klaar(w, dt); return true; }
      w.u = Math.min(1, w.u + dt / .8); zitOver(w, dt); klaar(w, dt); if (w.u >= 1) { q.hold = false; q.v = 1; q.vel = 0; const D = q.p.userData; D.init = false; S.remove(w.g); return false; } return true; }
    if (w.u > 0) { if (w.wait <= 0) w.u = Math.max(0, w.u - dt / .75); zitOver(w, dt); klaar(w, dt); if (w.u <= 0) h.w = null; return true; }
    const done = walk(w, dt, 2.5); sta(w, dt); klaar(w, dt); if (done) { S.remove(w.g); return false; } return true; }
  /* ---------- de serveerster ---------- */
  const W = staand({ body: 'serveerster', parts: ['haarKnot'], sleeve: .3, cuff: 1, lash: 1, brow: .8, skirt: 1, col: { skin: skin[3].color, top: '#16323a', bib: '#fffaf3', bot: '#2b1a22', hair: '#8b2f14', cuff: '#fffaf3', shoe: '#22121a', sole: '#120a0e', lip: '#a3323e', line: '#aebdc0', iris: '#3a5a4a' } });
  W.tor.position.set(.19, .73, 0); // het dienblad hangt aan deze groep: naast het hoofd, boven de schouder
  const wLean = new Spring(2.2, 1);
  W.pose = (dt, s, lean, hand) => { const h = W.h, tr = W.tor.children[0]; lean = wLean.to(lean, dt); h.walk(dt, { lean: lean * .9, pitch: lean * .3 }); h.hang(1, undefined, .1);
    if (tr) { a.copy(tr.position).add(W.tor.position); a.y -= .024; h.arm[0].rate = 1; h.palm(0, a, b.set(.4, 0, -1), c.set(0, 1, 0)); h.arm[0].pole.set(.35, -1, .3); h.arm[0].curl = .06; h.arm[0].thumb = .1; } else h.hang(0, undefined, .1);
    const wr = W.wR; wr.to(hand ? 1 : 0, dt); if (hand) { a.set(hand[0], hand[1] + W.tor.position.y + .03, hand[2]); if (wr.x < .03) W.HR.set(a); W.HR.to(a, dt); }
    if (wr.x > .01) { h.arm[1].rate = 1; h.palm(1, W.HR.p, b.set(.15, -.25, 1), c.set(.1, -1, .2), cl(wr.x)); h.arm[1].pole.set(-.8, -.6, -.3); } h.arm[1].curl = .3;
    h.U.uFace.value.y = .7; h.look = null; h.life(dt, { yaw: Math.sin(s * .6) * .22 * (1 - cl(lean * 5)), pitch: lean * 1.3, head: .8 }); h.solve(); h.after(); W.p = h.w.ph * 6.2832; W.go = h.w.go; };
  /* ---------- de barman met shaker ---------- */
  const B = staand({ body: 'gilet', parts: ['haarKort', 'snor'], sleeve: .55, cuff: 1, brow: 1.2, lash: .4, col: { skin: skin[4].color, top: '#fffaf3', cuff: '#fffaf3', bib: '#8c1f3b', bot: pants.color, hair: '#1e1512', shoe: '#22121a', sole: '#120a0e', lip: '#4f2a20', line: '#8f8f8f', iris: '#2a1a12' } });
  const bs = { on: new Spring(1.5, 1), C: new Spring3(3, 1, V(-.05, 1.17, .27)) };
  B.mix = (dt, s, shaker) => { const h = B.h, on = !calm && Math.sin(s * .45) > -.3, u = cl(bs.on.to(on ? 1 : 0, dt)), k = Math.sin(s * 17) * u * u; h.walk(dt, { twist: -.12 * u + k * .03 });
    d.set(0, 1, 0).lerp(b.set(.3, .72, .55), u).normalize(); b.set(0, .3 * k, .9 * k).applyAxisAngle(UP, 0); d.addScaledVector(b, .22).normalize();
    a.set(-.05 - .1 * u, 1.17 + .17 * u, .27 - .02 * u).addScaledVector(d, k * .05); bs.C.to(a, dt); const C = bs.C.p;
    if (shaker) { shaker.position.copy(C); shaker.quaternion.setFromUnitVectors(UP, d); }
    h.arm[0].rate = h.arm[1].rate = 1; h.grip(1, a.copy(C).addScaledVector(d, .035), d, c.set(1, 0, .35)); h.grip(0, a.copy(C).addScaledVector(d, -.045), d, c.set(-1, 0, .35)); h.arm[0].pole.set(.8, -.6, -.2); h.arm[1].pole.set(-.8, -.6, -.2);
    h.arm[0].curl = h.arm[1].curl = .62; h.arm[0].thumb = h.arm[1].thumb = .5; h.U.uFace.value.y = .6 + .2 * u;
    h.look = null; h.life(dt, { yaw: u * .22 + (1 - u) * Math.sin(s * .7) * .5, pitch: .12 * u, tilt: .08 * u, head: .85 }); h.solve(); h.after(); };
  /* ---------- elk beeld: iedereen die aan tafel zit ---------- */
  function tick(dt, s) { for (const g of list) { const D = g.userData; if (!g.visible) { D.done = false; continue; } if (calm && D.done) continue; gast(D, calm ? 0 : dt, s); D.done = true; } }
  return { person, live, tick, W, B, gast: nieuweGast, loop, list, lib };
}
