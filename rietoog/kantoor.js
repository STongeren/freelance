// Het bureau van de eigenaar: wandkalender met blokjes, factuur uit het bakje, sleutel aan de haak.
import * as THREE from 'three';
import { V, rng, tint, put, merge, rbox, boxUV, buis, vel, tex, hout, mesh } from './vorm.js';

const PI = Math.PI, sat = x => Math.min(1, Math.max(0, x)), glad = x => x * x * (3 - 2 * x);
export const BRON = { eigen: '#e9a440', Airbnb: '#d6c79c', Booking: '#4f7d63' };
const MAAND = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];

export function maakKantoor(S, KP, ctx) {
  const { std, rookMat, bord } = ctx, groep = new THREE.Group(); groep.position.copy(KP); S.add(groep);
  const L = [], doos = (w, h, d, x, y, z, k, r = 0, ry = 0, lijst = L) => { const g = r ? rbox(w, h, d, r, 2) : new THREE.BoxGeometry(w, h, d); if (ry) g.rotateY(ry); g.translate(x, y, z); tint(g, k); lijst.push(g); return g; };
  const rol = (r0, r1, h, x, y, z, k, n = 14) => { const g = new THREE.CylinderGeometry(r0, r1, h, n); g.translate(x, y, z); tint(g, k); L.push(g); return g; };

  /* wand van staande planken, vloer en een afdak */
  const wh = hout({ w: 1024, h: 1024, planks: 9, base: '#614a38', seed: 33, knots: 3, grain: 70, seam: .85 });
  const wandM = std('#fff', .78, { map: tex(wh.col), bumpMap: tex(wh.bump, { srgb: false }), bumpScale: 1.4 }); for (const t of [wandM.map, wandM.bumpMap]) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  { const a = [], w = new THREE.BoxGeometry(10, 5.4, .12); w.translate(0, 2.2, -.06); boxUV(w, 2.4, 1.6, 'y'); a.push(w);
    const v = new THREE.BoxGeometry(10, .12, 3); v.translate(0, -.06, 1.4); boxUV(v, 2.4, 1.6, 'x'); a.push(v);
    for (const x of [-4.9, 4.9]) { const z = new THREE.BoxGeometry(.12, 5.4, 3); z.translate(x, 2.2, 1.4); boxUV(z, 2.4, 1.6, 'y'); a.push(z); }
    mesh(merge(a), wandM, groep);
    // het afdak hoort bij buiten: zelfde planken als het huis, en er blijft sneeuw op liggen
    const d = new THREE.BoxGeometry(10.8, .14, 3.9); d.rotateX(.2); d.translate(0, 4.4, 1.5); boxUV(d, 3.2, 1.6, 'x'); mesh(d, ctx.plankM, groep);
    const r = new THREE.BoxGeometry(10.24, 5.4, .1); r.translate(0, 2.2, -.17); boxUV(r, 3.2, 1.6, 'x'); mesh(r, ctx.plankM, groep); }

  /* bureau */
  const bh = hout({ w: 1024, h: 512, planks: 3, base: '#a9783f', seed: 8, knots: 3, grain: 90, seam: .5 });
  const bladM = std('#fff', .5, { map: tex(bh.col), bumpMap: tex(bh.bump, { srgb: false }), bumpScale: .8 });
  { const g = rbox(2.5, .05, .86, .012, 2), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, (p.getX(i) + 1.25) / 2.5, (p.getZ(i) + .43) / .86 + p.getY(i)); mesh(g, bladM, groep).position.set(0, .755, .44); }
  doos(2.36, .12, .03, 0, .67, .82, '#7d5731'); for (const x of [-1.15, 1.15]) for (const z of [.08, .8]) doos(.07, .73, .07, x, .365, z, '#7d5731');

  /* bureaulamp: de kap wijst naar de kalender */
  const LK = V(-.84, 1.3, .44);
  rol(.1, .11, .025, -1.13, .793, .36, '#2f4a3b', 20); L.push(tint(buis([V(-1.13, .8, .36), V(-1.16, 1.1, .36), V(-1.1, 1.32, .38), V(-.92, 1.36, .42)], .011, 20, 6), '#c9a453'));
  const kap = new THREE.Group(); kap.position.copy(LK); kap.rotation.set(0, 0, -1.05); groep.add(kap);
  { const g = new THREE.LatheGeometry([[.025, .1], [.05, .09], [.075, .04], [.125, -.06], [.13, -.065]].map(p => new THREE.Vector2(...p)), 24); mesh(g, std('#2f4a3b', .35, { side: THREE.DoubleSide, metalness: .2 }), kap, false);
    const pit = new THREE.MeshBasicMaterial({ color: '#fff0cf' }); mesh(new THREE.SphereGeometry(.035, 12, 10), pit, kap, false, false).position.y = -.01; kap.userData.pit = pit; }

  /* wandkalender: plank met richels, de dagen staan erop gedrukt */
  const KX = -.22, KY = 1.55, KB = 1.0, KH = .88, CW = .134, RH = .112, Y0 = .255, kalV = vel(1000, 880, () => { }), kalT = tex(kalV);
  doos(KB + .05, KH + .05, .03, KX, KY, .015, '#5e4128', .006); mesh(new THREE.PlaneGeometry(KB, KH), std('#fff', .75, { map: kalT }), groep, false).position.set(KX, KY, .0312);
  for (let r = 0; r < 6; r++) doos(.95, .011, .034, KX, KY + Y0 - RH * (r + 1) + .0055, .047, '#b89a68');
  const slot = i => V(KX - .469 + CW * (i % 7 + .5), KY + Y0 - RH * ((i / 7 | 0) + 1) + .011 + .033, .05);
  const blokG = rbox(.112, .066, .03, .007, 2), blokken = new THREE.InstancedMesh(blokG, std('#fff', .6), 42); blokken.castShadow = blokken.receiveShadow = true; blokken.frustumCulled = false; groep.add(blokken);
  const bak = V(-.5, .81, .66), vak = [...Array(42)].map(() => ({ bron: null, t: 1, wacht: 0 })), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = V(), _a = V(), _b = V(), _s = V(), _k = new THREE.Color();
  // bakje met losse blokjes op het bureau
  doos(.3, .012, .2, bak.x, .787, bak.z, '#80593a'); for (const [x, z, w, d] of [[0, -.1, .3, .012], [0, .1, .3, .012], [-.15, 0, .012, .2], [.15, 0, .012, .2]]) doos(w, .05, d, bak.x + x, .805, bak.z + z, '#80593a');
  { const q = rng(2); for (let i = 0; i < 5; i++) doos(.112, .03, .066, bak.x - .08 + (i % 3) * .08 + q() * .02, .8 + (i > 2 ? .03 : 0), bak.z - .03 + (i % 2) * .07, [BRON.eigen, BRON.Airbnb, BRON.eigen, BRON.Booking, BRON.eigen][i], .006, q() * .5); }
  function tekenKalender(jaar, m0) {
    const g = kalV.getContext('2d'); g.fillStyle = '#d9c599'; g.fillRect(0, 0, 1000, 880);
    const q = rng(5); for (let i = 0; i < 260; i++) { g.strokeStyle = `rgba(90,60,20,${.03 + q() * .05})`; g.lineWidth = 1 + q() * 2; const y = q() * 880; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(300, y + q() * 12 - 6, 700, y + q() * 12 - 6, 1000, y + q() * 8 - 4); g.stroke(); }
    g.fillStyle = '#2b2317'; g.textBaseline = 'middle'; g.font = '400 78px "Young Serif",Georgia,serif'; g.fillText(MAAND[m0], 32, 74); g.textAlign = 'right'; g.font = '500 44px "Hanken Grotesk",sans-serif'; g.fillStyle = '#6b5a3c'; g.fillText(jaar, 968, 78);
    g.font = '500 27px "Hanken Grotesk",sans-serif'; g.textAlign = 'left';
    ['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo'].forEach((d, i) => g.fillText(d, 38 + i * 134, 160));
    const eerste = (new Date(Date.UTC(jaar, m0, 1)).getUTCDay() + 6) % 7, n = new Date(Date.UTC(jaar, m0 + 1, 0)).getUTCDate();
    g.fillStyle = '#2b2317'; g.font = '600 26px "Hanken Grotesk",sans-serif';
    for (let d = 1; d <= n; d++) { const i = eerste + d - 1; g.fillText(d, 38 + (i % 7) * 134, 207 + (i / 7 | 0) * 112); }
    kalT.needsUpdate = true; return { eerste, n };
  }
  let kal = { eerste: 0, n: 31, jaar: 2027, m0: 0 };
  function zetBlok(i) {
    const v = vak[i]; if (!v.bron) { _m.makeScale(0, 0, 0); blokken.setMatrixAt(i, _m); return; }
    const e = slot(i), t = sat(v.t);
    if (t >= 1) { _m.makeTranslation(e.x, e.y, e.z); }
    else { // boog van het bakje naar de richel, dan een korte val en een tikje veer
      const u = sat(t / .8), k = u * u * (3 - 2 * u); _a.set((bak.x + e.x) / 2, Math.max(e.y, 1.1) + .18, .42); _p.lerpVectors(bak, _a, k); _b.set(e.x, e.y + .03, e.z + .02).lerp(_a, 1 - k); _p.lerp(_b, k);
      const na = sat((t - .8) / .2); if (t > .8) { _p.set(e.x, e.y + .03 * (1 - na) ** 2 + Math.sin(na * PI) * .006 * (1 - na), e.z + .02 * (1 - na)); }
      _q.setFromEuler(_e.set((1 - k) * -1.57, (1 - k) * .6, (1 - k) * .3)); _m.compose(_p, _q, _s.setScalar(1)); }
    blokken.setMatrixAt(i, _m);
  }
  /* dagen = { dagnummer: bron }, nieuw = dagnummers die nog moeten vallen */
  function maand(jaar, m0, dagen, nieuw = []) {
    if (jaar !== kal.jaar || m0 !== kal.m0 || !kal.klaar) kal = { ...tekenKalender(jaar, m0), jaar, m0, klaar: true };
    vak.forEach((v, i) => { const d = i - kal.eerste + 1, b = d >= 1 && d <= kal.n ? dagen[d] || null : null; v.bron = b; v.t = 1; v.wacht = 0; if (b) blokken.setColorAt(i, _k.set(BRON[b] || BRON.eigen)); });
    nieuw.forEach((d, k) => { const v = vak[kal.eerste + d - 1]; if (v?.bron) { v.t = 0; v.wacht = k * .13; } });
    for (let i = 0; i < 42; i++) zetBlok(i); blokken.instanceMatrix.needsUpdate = true; if (blokken.instanceColor) blokken.instanceColor.needsUpdate = true; vuil = true;
  }
  let vallen = false, vuil = true;
  function laatVallen(direct, wacht = 0) { for (const v of vak) if (v.bron && v.t < 1) v.wacht += wacht; if (direct) { for (const v of vak) v.t = 1; for (let i = 0; i < 42; i++) zetBlok(i); blokken.instanceMatrix.needsUpdate = true; vuil = true; } else vallen = true; }

  /* factuur: een vel in een bakje, het schuift eruit */
  const BAKJE = V(.74, .787, .4); doos(.26, .01, .34, BAKJE.x, .785, BAKJE.z, '#5e4128', 0, -.12); for (const [x, z, w, d] of [[-.13, 0, .012, .34], [.13, 0, .012, .34], [0, -.17, .26, .012]]) { const g = new THREE.BoxGeometry(w, .045, d); g.translate(x, .022, z); g.rotateY(-.12); g.translate(BAKJE.x, .785, BAKJE.z); tint(g, '#5e4128'); L.push(g); }
  doos(.2, .006, .28, BAKJE.x, .792, BAKJE.z - .01, '#e6dec8', 0, -.1);
  const velV = vel(420, 594, () => { }), velT = tex(velV), vel3 = mesh(new THREE.PlaneGeometry(.21, .297).rotateX(-PI / 2), std('#fff', .85, { map: velT }), groep); vel3.castShadow = false;
  const VEL0 = V(BAKJE.x, .797, BAKJE.z - .01), VEL1 = V(.3, .7835, .52); let velT1 = 0, velDoel = 0;
  function factuur(f) {
    const g = velV.getContext('2d'); g.fillStyle = '#efe8d5'; g.fillRect(0, 0, 420, 594); g.fillStyle = '#25221b'; g.textBaseline = 'alphabetic';
    if (!f) { velT.needsUpdate = true; return; }
    g.font = '400 36px "Young Serif",Georgia,serif'; g.fillText('Rietoog', 30, 62); g.font = '500 15px "Hanken Grotesk",sans-serif'; g.textAlign = 'right'; g.fillText('Factuur ' + f.nummer, 390, 60); g.textAlign = 'left';
    g.fillStyle = '#5b5648'; g.fillText(f.naam, 30, 104); g.fillText(f.periode, 30, 126); g.fillStyle = '#25221b';
    let y = 176; for (const [a, b] of f.regels) { g.textAlign = 'left'; g.fillText(a, 30, y); g.textAlign = 'right'; g.fillText(b, 390, y); y += 26; }
    g.fillRect(30, y - 10, 360, 1.5); y += 22; g.font = '600 19px "Hanken Grotesk",sans-serif'; g.textAlign = 'left'; g.fillText('Totaal', 30, y); g.textAlign = 'right'; g.fillText(f.totaal, 390, y); g.textAlign = 'left';
    velT.needsUpdate = true; vuil = true;
  }
  function zetVel() { const e = glad(sat(velT1)); vel3.position.lerpVectors(VEL0, VEL1, e); vel3.position.y = VEL1.y + (VEL0.y - VEL1.y) * (1 - sat(velT1 * 2.2)) ; vel3.rotation.y = -.1 + e * .24; }
  function schuif(aan, direct) { velDoel = aan ? 1 : 0; if (direct) { velT1 = velDoel; zetVel(); vuil = true; } }

  /* sleutelrek en de sleutel met label */
  const REK = V(.78, 1.62, 0), HAAK = [-.14, 0, .14].map(x => V(REK.x + x, REK.y - .035, .045));
  doos(.44, .085, .022, REK.x, REK.y, .011, '#5e4128', .006); for (const h of HAAK) { const g = buis([V(h.x, h.y + .02, .02), V(h.x, h.y + .012, .05), V(h.x, h.y - .004, .058), V(h.x, h.y + .012, .07)], .004, 10, 5); tint(g, '#c9a453'); L.push(g); }
  function sleutelG(label) {
    const a = []; a.push(tint(new THREE.TorusGeometry(.016, .0022, 5, 16).translate(0, -.016, 0), '#b9b3a4'), tint(new THREE.CylinderGeometry(.013, .013, .004, 14).rotateX(PI / 2).translate(.004, -.046, .002), '#c9a453'), tint(new THREE.BoxGeometry(.007, .046, .003).translate(.004, -.078, .002), '#c9a453'), tint(new THREE.BoxGeometry(.012, .008, .003).translate(.01, -.09, .002), '#c9a453'), tint(new THREE.BoxGeometry(.01, .006, .003).translate(.009, -.078, .002), '#c9a453'));
    a.push(tint(rbox(.04, .062, .006, .003, 1).rotateZ(.12).translate(-.012, -.07, -.004), label)); return merge(a);
  }
  const metM = std('#fff', .4, { vertexColors: true, metalness: .3 });
  mesh(sleutelG('#4f7d63'), metM, groep).position.copy(HAAK[2]).add(V(0, 0, .015));
  const sleutel = mesh(sleutelG('#e9a440'), metM, groep), SL0 = V(.42, .7875, .68), SL1 = HAAK[1].clone().add(V(0, 0, .015)); let slT = 0, slDoel = 0, slNa = 9;
  function zetSleutel() {
    const u = sat(slT), e = u * u * (3 - 2 * u); _a.set((SL0.x + SL1.x) / 2, 1.25, .5); _p.lerpVectors(SL0, _a, e); _b.lerpVectors(_a, SL1, e); sleutel.position.lerpVectors(_p, _b, e);
    const lig = 1 - e; sleutel.position.y += lig * .0; // plat op het bureau: gekanteld en met de ring naar achteren
    const zwaai = e >= 1 ? Math.exp(-slNa * 1.9) * Math.cos(slNa * 7.5) * .5 : 0; sleutel.rotation.set(-PI / 2 * lig, lig * .8, zwaai + lig * .2);
    if (lig > .98) sleutel.position.set(SL0.x, SL0.y, SL0.z);
  }
  function hang(aan, direct) { slDoel = aan ? 1 : 0; if (direct) { slT = slDoel; slNa = 9; zetSleutel(); vuil = true; } }

  /* kop met stoom, een gastenboek en een potlood */
  rol(.043, .036, .09, .98, .826, .24, '#d9d2bf', 14); L.push(tint(new THREE.TorusGeometry(.027, .008, 6, 12, PI).rotateZ(-PI / 2).translate(1.024, .826, .24), '#d9d2bf')); rol(.037, .037, .004, .98, .866, .24, '#2a1a10', 14);
  const stoom = new THREE.Mesh(new THREE.PlaneGeometry(.2, .36).translate(0, .18, 0), rookMat('#f0e6d0', { breed: .3 })); stoom.position.set(.98, .872, .24); stoom.material.uniforms.uA.value = .4; stoom.renderOrder = 3; groep.add(stoom);
  doos(.25, .028, .33, -.08, .795, .5, '#3d5c4a', .006, .18); doos(.235, .024, .31, -.078, .797, .502, '#e6dec8', .004, .18); doos(.25, .006, .33, -.08, .811, .5, '#3d5c4a', .002, .18);
  L.push(tint(new THREE.CylinderGeometry(.0045, .0045, .17, 6).rotateZ(PI / 2).rotateY(.5).translate(.1, .787, .7), '#d6a23a'));
  mesh(merge(L), std('#fff', .7, { vertexColors: true }), groep);

  const K = { groep, lamp: 0, herteken() { tekenKalender(kal.jaar, kal.m0); vuil = true; }, maand, laatVallen, factuur, schuif, hang, BRON,
    /* alles wat hoort bij een nieuwe boeking, achter elkaar */
    nieuweBoeking() { vallen = true; setTimeout(() => schuif(true), 50); },
    stap(dt, T, mix) {
      let bezig = vuil; vuil = false;
      const ld = mix > .3 ? 1 : 0; if (K.lamp !== ld) { K.lamp += Math.sign(ld - K.lamp) * Math.min(Math.abs(ld - K.lamp), dt / .9); bezig = true; }
      kap.userData.pit.color.setRGB(.1 + 2.6 * K.lamp, .09 + 2.0 * K.lamp, .07 + 1.2 * K.lamp);
      if (vallen) { let open = false; for (let i = 0; i < 42; i++) { const v = vak[i]; if (!v.bron || v.t >= 1) continue; open = true; if (v.wacht > 0) { v.wacht -= dt; zetBlok(i); continue; } v.t = Math.min(1, v.t + dt / .62); zetBlok(i); } blokken.instanceMatrix.needsUpdate = true; if (!open) vallen = false; bezig = true; }
      // de factuur wacht tot de blokjes liggen, de sleutel tot de factuur ligt
      if (velT1 !== velDoel && !(vallen && velDoel)) { velT1 += Math.sign(velDoel - velT1) * Math.min(Math.abs(velDoel - velT1), dt / .85); zetVel(); bezig = true; }
      if (slT !== slDoel && !((vallen || velT1 < .9) && slDoel)) { slT += Math.sign(slDoel - slT) * Math.min(Math.abs(slDoel - slT), dt / .9); slNa = 0; zetSleutel(); bezig = true; }
      else if (slT >= 1 && slNa < 4) { slNa += dt; zetSleutel(); bezig = true; }
      return bezig;
    } };
  maand(2027, 0, {}); factuur(null); zetVel(); zetSleutel();
  return K;
}
