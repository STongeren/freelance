// The three people at the garden table: they eat, drink, talk and laugh with each other.
import * as T from './three.module.js';
import { loadMens, Spring, Spring3 } from './mens.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = u => { u = cl(u); return u * u * (3 - 2 * u); }, UP = V(0, 1, 0);
const FLOOR = .06, BENCH = .525, TABLE = .815;
export async function maakMensen({ life }) {
  const lib = await loadMens('mens.bin'), a = V(), b = V(), c = V(), d = V(), M = V(), q0 = new T.Quaternion(), q1 = new T.Quaternion();
  const mat = (col, r = .4, o = {}) => new T.MeshStandardMaterial({ color: col, roughness: r, ...o });
  const steel = mat('#d8dde0', .25, { metalness: .9 }), glassM = mat('#ffffff', .05, { transparent: true, opacity: .42 }), frameM = mat('#2a1c18', .3);
  const gGlass = new T.LatheGeometry([[0, 0], [.034, 0], [.006, .01], [.006, .075], [.04, .115], [.033, .185]].map(p => new T.Vector2(...p)), 18), gDrink = new T.CylinderGeometry(.03, .022, .05, 14), gFork = new T.CylinderGeometry(.0055, .0045, .17, 6), gTine = new T.BoxGeometry(.02, .035, .004);
  const gRing = new T.TorusGeometry(.031, .0036, 6, 20), gBar = new T.BoxGeometry(.018, .0045, .0045), gSide = new T.BoxGeometry(.0045, .0045, .1);
  function bril(h) { const m = h.meta, hb = m.bones[4], ex = m.eye[0] - hb[2], ey = m.eye[1] - hb[3], ez = m.eye[2] - hb[4] + m.er * .82, g = new T.Group();
    for (const s of [-1, 1]) { const r = new T.Mesh(gRing, frameM); r.position.set(s * ex, ey, ez); g.add(r); const l = new T.Mesh(gSide, frameM); l.position.set(s * (ex + .05), ey + .002, ez - .05); l.rotation.y = s * .32; g.add(l); }
    const br = new T.Mesh(gBar, frameM); br.position.set(0, ey + .006, ez + .001); g.add(br); h.B.hoofd.add(g); }
  /* three clearly different people */
  const WHO = [
    { x: -.45, z: -.84, ry: 0, sc: 1.03, pz: .44, bril: true, wine: '#7a1230', o: { body: 'dik', parts: ['haarRand', 'baard'], sleeve: 1, brow: 1.25, lash: .4, col: { skin: '#e8b18d', top: '#efe6d6', bib: '#b8452b', line: '#8a8a8a', bot: '#4b4a50', hair: '#d2ccc4', shoe: '#6b4a32', sole: '#2a1c14', lip: '#a86a5e', iris: '#4a5f7a' } } },
    { x: .42, z: -.84, ry: 0, sc: .95, pz: .44, wine: '#e9d58a', o: { body: 'vrouw', parts: ['haarKrul'], sleeve: 1, brow: .8, lash: 1, col: { skin: '#8d5a3c', top: '#2e6e8e', bib: '#f3efe6', bot: '#34435a', hair: '#16110f', shoe: '#f1eee6', sole: '#d9d4c8', lip: '#8e2f3a', iris: '#2a1a12' } } },
    { x: .05, z: .63, ry: Math.PI, sc: 1, pz: .5, wine: '#7a1230', o: { body: 'gilet', parts: ['haarKort'], sleeve: .56, cuff: 1, brow: 1, lash: .5, col: { skin: '#f0c3a2', top: '#f2c14e', cuff: '#f2c14e', bib: '#35553a', line: '#8f8f8f', bot: '#34435a', hair: '#c98d3f', shoe: '#f1eee6', sole: '#d9d4c8', lip: '#b5685c', iris: '#3f5a44' } } },
  ];
  const P = WHO.map((w, i) => { const g = new T.Group(); g.position.set(w.x, FLOOR, w.z); g.rotation.y = w.ry; g.scale.setScalar(w.sc); life.add(g); const h = lib.make(w.o); g.add(h.g); if (w.bril) bril(h); h.lid = w.bril ? .4 : .28;
    const fork = new T.Group(), st = new T.Mesh(gFork, steel), tn = new T.Mesh(gTine, steel); tn.position.y = .1; fork.add(st, tn); fork.children.forEach(m => m.castShadow = true); h.hold(1, fork); fork.translateY(.045);
    const glass = new T.Group(), g1 = new T.Mesh(gGlass, glassM), g2 = new T.Mesh(gDrink, mat(w.wine, .2)); g2.position.y = .135; glass.add(g1, g2); g.add(glass);
    const ty = (TABLE - FLOOR) / w.sc, G = V(.29, ty, .4);
    return { i, w, g, h, fork, glass, ty, G, seat: (BENCH - FLOOR) / w.sc, pz: w.pz / w.sc, HL: new Spring3(2.8, 1), HR: new Spring3(2.8, 1), st: 'rust', t: 0, wait: 1 + i * 1.7, next: i % 2 ? 'drink' : 'eet', held: 0,
      X: { laugh: new Spring(3, .8), talk: new Spring(3, 1), down: new Spring(3, 1), lean: new Spring(2, 1), chew: new Spring(4, 1), curlL: new Spring(6, 1, .12), curlR: new Spring(6, 1, 1) }, lk: V(), lkS: new Spring3(2.2, 1), init: false }; });
  const headW = (p, out) => p.h.B.hoofd.getWorldPosition(out);
  const key = (t, K) => { if (t <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (t <= K[i][0]) { const u = (t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]); return K[i - 1][1] + (K[i][1] - K[i - 1][1]) * sm(u); } return K[K.length - 1][1]; };
  let still = true; const EAT = 2.9, SIP = 3.6, TURN = 5.2;
  function een(p, t, dt, spk, laughing) { const h = p.h, X = p.X, ty = p.ty, AL = h.arm[0], AR = h.arm[1], speaking = spk === p.i; p.t += dt;
    /* what to do next */
    if (p.st === 'rust') { p.wait -= dt; if (p.wait < 0 && !speaking && !laughing && !still) { p.st = p.next; p.next = p.next === 'eet' ? 'drink' : 'eet'; p.t = 0; } }
    else if (p.t > (p.st === 'eet' ? EAT : SIP)) { p.st = 'rust'; p.wait = 1.2 + ((p.i * 7 + Math.floor(t)) % 5) * .45; p.chewT = p.next === 'drink' ? 1.6 : 0; }
    const eat = p.st === 'eet' ? p.t : -1, sip = p.st === 'drink' ? p.t : -1; if (p.chewT > 0) p.chewT -= dt;
    X.laugh.to(laughing && !speaking ? 1 : laughing ? .5 : 0, dt); X.talk.to(speaking ? 1 : 0, dt); const lg = cl(X.laugh.x), tk = cl(X.talk.x);
    /* the body on the bench */
    const toPlate = eat >= 0 ? key(eat, [[0, 0], [.5, 1], [1.1, 1], [1.6, .35], [2.3, 0]]) : 0; X.lean.to(.1 + .13 * toPlate - .1 * lg + (speaking ? .05 : 0), dt);
    h.sit(dt, { u: 1, seat: p.seat, feet: .3, toe: .5, wide: p.i === 1 ? -.01 : .05, knee: p.i === 1 ? -.05 : .05, lean: X.lean.x + Math.sin(t * 13 + p.i) * .022 * lg, twist: h.X.hy.x * .22, side: Math.sin(t * .31 + p.i * 2) * .018, stagger: p.i === 2 ? .06 : .02 });
    h.mouth(M);
    /* right hand: the fork, from the plate to the mouth */
    const rate = 1 - Math.exp(-dt * 9); AL.rate = AR.rate = p.init ? rate : 1;
    const r0 = a.set(-.16, ty + .075, .3), e1 = eat >= 0 ? key(eat, [[0, 0], [.5, 1], [2.1, 1], [2.9, 0]]) : 0, e2 = eat >= 0 ? key(eat, [[.85, 0], [1.5, 1], [1.95, 1], [2.5, 0]]) : 0, dip = eat >= 0 ? Math.max(0, Math.sin((eat - .45) / .4 * Math.PI)) * (eat > .45 && eat < .85 ? 1 : 0) : 0;
    b.set(-.04, ty + .115 - dip * .03, Math.min(p.pz, .47) - .15); r0.lerp(b, e1); b.set(M.x - .07, M.y - .03, M.z + .1); r0.lerp(b, e2); r0.y += Math.sin(Math.PI * e2) * .035;
    if (!p.init) p.HR.set(r0); p.HR.to(r0, dt);
    b.set(.15, .45, .88).lerp(c.set(.12, -.55, .82), e1).lerp(c.set(.5, .4, -.75), e2).normalize(); c.set(1, -.25, 0).lerp(d.set(.55, -.3, -.75), e2);
    h.grip(1, p.HR.p, b, c); AR.pole.set(-.9, -.55, -.25); AR.curl = 1; AR.thumb = .9;
    /* left hand: the glass, or a gesture while talking */
    const s1 = sip >= 0 ? key(sip, [[0, 0], [.55, 1], [3.0, 1], [3.6, 0]]) : 0, s2 = sip >= 0 ? key(sip, [[.7, 0], [1.5, 1], [2.1, 1], [2.9, 0]]) : 0, tilt = sip >= 0 ? key(sip, [[1.3, 0], [1.7, 1], [2.0, 1], [2.4, 0]]) : 0, hold = sip > .55 && sip < 3.02;
    const ax = d.set(0, 1, 0).lerp(c.set(0, .7, -.72), tilt).normalize();
    a.set(.12, ty + .028, .28); if (tk > .05 && sip < 0) a.lerp(b.set(.25 + Math.sin(t * 3.1 + p.i) * .07, ty + .2 + Math.sin(t * 4.3 + p.i) * .06, .3 + Math.sin(t * 2.3) * .03), tk);
    b.copy(p.G); b.y += .1; a.lerp(b, s1); b.copy(M).addScaledVector(ax, -.085); b.z += .02; b.x += .012; a.lerp(b, s2);
    if (!p.init) { p.HL.set(a); p.init = true; } p.HL.to(a, dt);
    if (s1 > .5) h.grip(0, p.HL.p, ax, c.set(-1, 0, .2)); else if (tk > .3 && sip < 0) h.palm(0, p.HL.p, b.set(-.2, .35, 1), c.set(-.35, .8, -.4)); else h.palm(0, p.HL.p, b.set(-.3, 0, 1), c.set(0, -1, 0));
    AL.pole.set(.9, -.55, -.25); AL.curl = X.curlL.to(hold ? .72 : s1 > .5 ? .35 : tk > .3 ? .22 : .12, dt); AL.thumb = hold ? .6 : .25;
    /* face and eyes */
    X.chew.to(p.chewT > 0 || (eat > 1.6) ? 1 : 0, dt);
    h.U.uFace.value.set(.25 * tk + .6 * lg, cl(.55 + .3 * tk * Math.sin(t * 9 + p.i) + .5 * lg + .12 * X.chew.x * Math.sin(t * 11)), h.U.uFace.value.z, 0); h.squint = .3 + .5 * lg;
    X.down.to(Math.max(e1 * (1 - e2), s1 > .5 && s2 < .3 ? .6 : 0), dt); p.lkS.to(p.lk, dt); h.look = p.lkS.p;
    h.life(dt, { pitch: .42 * cl(X.down.x) - .2 * lg - .1 * tilt + (speaking ? Math.sin(t * 5.2) * .03 : 0), tilt: Math.sin(t * .7 + p.i * 2) * .04 * tk, head: .8 * (1 - .55 * cl(X.down.x)) });
    h.solve(); h.after();
    /* the glass: stands on the table, or sits in the closed hand */
    p.held += ((hold ? 1 : 0) - p.held) * (dt > 0 ? 1 - Math.exp(-dt * 26) : 1); const gl = p.glass; gl.position.copy(p.G); gl.quaternion.identity();
    if (p.held > .002) { h.gripPos(0, a); b.copy(h.k.hv).applyQuaternion(h.arm[0].Q).normalize(); a.addScaledVector(b, -.1); gl.position.lerp(a, p.held); q0.setFromUnitVectors(UP, b); gl.quaternion.slerp(q0, p.held); } }
  function tick(t, dt) { const turn = Math.floor(t / TURN), u = (t % TURN) / TURN, spk = turn % 3, laughing = turn % 2 === 1 && u > .8;
    /* everyone looks at whoever is talking; the speaker looks from one to the other */
    const hs = P.map(p => headW(p, V())); P.forEach(p => { const to = p.i === spk ? (p.i + 1 + (Math.floor(t / 2.3) % 2)) % 3 : spk; p.lk.copy(hs[to]); p.lk.y -= .02; });
    for (const p of P) een(p, t, dt, spk, laughing); }
  for (let i = 0; i < 80; i++) tick(0, 1 / 30); still = false; // settle into a calm starting pose
  return { tick, P, lib };
}
