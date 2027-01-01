// Binnen in het huis: kamers, meubels, haard, en de extra's die echt worden neergelegd.
import * as THREE from 'three';
import { V, rng, tint, put, merge, rbox, tex, hout, vlek, mesh } from './vorm.js';

const PI = Math.PI, sat = x => Math.min(1, Math.max(0, x)), glad = x => x * x * (3 - 2 * x);

export function maakBinnen(huis, ctx) {
  const { std, rookMat, bord, binnenM, HP } = ctx, F = .15, L = [], G = [], buiten0 = huis; huis = new THREE.Group(); buiten0.add(huis);
  const doos = (w, h, d, x, y, z, k, r = 0, ry = 0, lijst = L) => { const g = r ? rbox(w, h, d, r, 2) : new THREE.BoxGeometry(w, h, d); if (ry) g.rotateY(ry); g.translate(x, y, z); tint(g, k); lijst.push(g); return g; };
  const rol = (r0, r1, h, x, y, z, k, n = 14, lijst = L) => { const g = new THREE.CylinderGeometry(r0, r1, h, n); g.translate(x, y, z); tint(g, k); lijst.push(g); return g; };

  /* vloer */
  const vh = hout({ w: 1024, h: 512, planks: 12, base: '#a87b4e', seed: 21, knots: 2, grain: 36, seam: .55 });
  mesh(new THREE.PlaneGeometry(6.8, 4.8).rotateX(-PI / 2), std('#fff', .72, { map: tex(vh.col) }), huis, false).position.y = F;

  /* tussenmuur met een deuropening */
  const MUUR = '#cfae82', KAP = '#d9ab6c', H = 2.75;
  doos(.12, H, 3.2, .8, H / 2, -.7, MUUR); doos(.12, H, .5, .8, H / 2, 2.05, MUUR); doos(.12, H - 2.1, .9, .8, 2.1 + (H - 2.1) / 2, 1.35, MUUR); doos(.14, .03, 4.6, .8, H + .015, 0, KAP);

  /* haard tegen de linkermuur */
  doos(.5, 1.28, 1.5, -3.05, F + .64, -.3, '#6d675d', .03); doos(.62, .07, 1.72, -3.0, F + 1.32, -.3, '#8a5f3a', .015); doos(.34, H - 1.5 - F, 1.0, -3.13, (H + 1.5 + F) / 2, -.3, '#d3c2a0');
  doos(.06, .66, .84, -2.8, F + .43, -.3, '#0e0c0a'); doos(.95, .04, 1.8, -2.88, F + .02, -.3, '#4c4943');
  for (const [z, r] of [[-.42, .2], [-.18, -.25], [-.3, 1.2]]) { const g = new THREE.CylinderGeometry(.045, .05, .42, 8); g.rotateX(PI / 2); g.rotateY(r); g.translate(-2.74, F + .1 + (r > 1 ? .08 : 0), z); tint(g, '#2a1c12'); L.push(g); }
  const vuurM = rookMat('#ff8f2e', { breed: .42, add: true }); vuurM.uniforms.uW.value = 0;
  const vuur = new THREE.Group(); vuur.position.set(-2.74, F + .13, -.3); huis.add(vuur);
  for (const r of [PI / 2, PI / 2 + .9, PI / 2 - .9]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.62, .62).translate(0, .31, 0), vuurM); m.rotation.y = r; m.renderOrder = 2; vuur.add(m); }
  const gloeiM = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), kern = new THREE.MeshBasicMaterial({ color: '#ff7a1a' });
  mesh(new THREE.PlaneGeometry(.78, .5).rotateY(PI / 2), kern, huis, false, false).position.set(-2.765, F + .36, -.3);

  /* zithoek */
  const BANK = '#4c6a57', KUS = '#5f7d67';
  doos(.86, .3, 1.6, -1.02, F + .25, 0, BANK, .07); doos(.24, .72, 1.6, -.7, F + .5, 0, BANK, .08); for (const z of [-.9, .9]) doos(.86, .5, .2, -1.02, F + .35, z, BANK, .07);
  for (const z of [-.39, .39]) doos(.6, .13, .74, -1.1, F + .45, z, KUS, .05); doos(.13, .36, .4, -.85, F + .68, -.5, '#dcb45a', .05, .25); doos(.13, .34, .38, -.86, F + .67, .52, '#c9ced0', .05, -.2);
  doos(1.8, .018, 2.5, -2.0, F + .012, -.05, '#e1cd9c'); doos(1.56, .022, 2.26, -2.0, F + .014, -.05, '#a9652f'); doos(1.2, .026, 1.9, -2.0, F + .016, -.05, '#8e4f27');
  rol(.33, .33, .04, -2.05, F + .38, .2, '#8a5f3a', 24); for (let i = 0; i < 3; i++) rol(.018, .018, .37, -2.05 + Math.cos(i * 2.1) * .22, F + .185, .2 + Math.sin(i * 2.1) * .22, '#6e4b30', 6);
  rol(.04, .034, .085, -1.98, F + .443, .3, '#e3dccb', 12); doos(.2, .03, .27, -2.16, F + .415, .1, '#3d5c4a', .005, .4);
  /* staande lamp: de kap gloeit */
  rol(.13, .15, .025, .42, F + .012, -.85, '#1d1f1c', 16); rol(.014, .014, 1.45, .42, F + .73, -.85, '#1d1f1c', 6);
  { const g = new THREE.CylinderGeometry(.15, .21, .26, 18, 1, true); g.translate(.42, F + 1.52, -.85); tint(g, '#ffd59a'); G.push(g); }

  /* eettafel met bank, en een klein keukenblok */
  doos(1.5, .05, .76, -1.62, F + .74, -1.82, '#9a6a41', .012); for (const [x, z] of [[-.68, -.3], [.68, -.3], [-.68, .3], [.68, .3]]) doos(.06, .72, .06, -1.62 + x, F + .36, -1.82 + z, '#80593a');
  doos(1.3, .045, .3, -1.62, F + .44, -1.2, '#9a6a41', .01); for (const x of [-.55, .55]) doos(.05, .42, .26, -1.62 + x, F + .21, -1.2, '#80593a');
  rol(.11, .08, .07, -1.5, F + .8, -1.85, '#c9b98a', 16); rol(.015, .015, .2, -1.95, F + .86, -1.9, '#e9e2d0', 6); rol(.03, .03, .01, -1.95, F + .77, -1.9, '#b98a4a', 10);
  doos(1.3, .86, .56, .05, F + .43, -2.0, '#d6cab0'); doos(1.36, .04, .6, .05, F + .88, -1.99, '#5e5140'); rol(.085, .1, .15, -.3, F + .975, -2.02, '#b5763a', 14); doos(.3, .02, .22, .35, F + .91, -1.98, '#8a5f3a');
  doos(.8, .02, .5, -.05, F + .012, 2.02, '#6b5a3c');

  /* slaapkamer */
  doos(1.72, .26, 2.1, 2.15, F + .19, -1.2, '#8a5f3a', .03); doos(1.72, .95, .08, 2.15, F + .55, -2.24, '#80593a', .02);
  doos(1.62, .18, 2.0, 2.15, F + .41, -1.2, '#eee7d6', .07); doos(1.68, .14, 1.38, 2.15, F + .53, -.86, '#c6b78f', .065);
  doos(1.68, .145, .3, 2.15, F + .532, -1.5, '#ece5d3', .065);
  for (const x of [-.4, .4]) doos(.64, .14, .4, 2.15 + x, F + .56, -1.93, '#f4efe2', .06, x * .12);
  doos(.4, .5, .38, 1.14, F + .25, -2.06, '#80593a', .015); rol(.05, .06, .12, 1.14, F + .56, -2.06, '#d9d2bf', 12);
  { const g = new THREE.CylinderGeometry(.075, .115, .15, 16, 1, true); g.translate(1.14, F + .7, -2.06); tint(g, '#ffd59a'); G.push(g); }
  doos(.56, 1.9, 1.15, 3.0, F + .95, 1.6, '#7b5636', .02); doos(.012, 1.7, .012, 2.715, F + .95, 1.6, '#4a3320'); for (const z of [1.5, 1.7]) rol(.014, .014, .03, 2.71, F + 1.0, z, '#c9a453', 8);
  doos(1.25, .02, .85, 2.1, F + .012, .55, '#4c6a57'); doos(1.05, .024, .65, 2.1, F + .014, .55, '#5f7d67');

  mesh(merge(L), binnenM, huis); mesh(merge(G), gloeiM, huis, false, false);

  /* ---------- extra's: komen over de voormuur naar binnen en worden neergezet ---------- */
  const extra = {}, _a = V(), _b = V();
  function ding(naam, lijst, plek, { schaduw = [.8, .7] } = {}) {
    const g = new THREE.Group(), m = mesh(merge(lijst), binnenM, g), vl = vlek(...schaduw, 0); g.visible = false; huis.add(g); vl.position.set(plek.x, plek.y + .004, plek.z); vl.visible = false; huis.add(vl);
    const start = V(plek.x * .5 - .4, 1.0, 5.3), mid = V((plek.x + start.x) / 2, 4.9, 2.9);
    extra[naam] = { groep: g, plek, zet(t) {
      g.visible = vl.visible = t > .001; if (!g.visible) return;
      const u = sat(t / .86), e = u * u * u * (u * (u * 6 - 15) + 10);
      _a.lerpVectors(start, mid, e); _b.lerpVectors(mid, plek, e); g.position.lerpVectors(_a, _b, e);
      const na = sat((t - .86) / .14), veer = Math.sin(na * PI) * (1 - na);   // kleine uitvering bij het neerzetten
      g.position.y += veer * .035; g.scale.set(1 + veer * .05, 1 - veer * .09, 1 + veer * .05); g.rotation.set((1 - e) * .5, (1 - e) * 1.3, 0);
      vl.material.opacity = e * e * e * .4;
    } };
  }
  { // mand met haardhout naast de haard
    const a = [], q = rng(4); a.push(tint(new THREE.CylinderGeometry(.27, .22, .3, 18).translate(0, .15, 0), '#a5824e'), tint(new THREE.TorusGeometry(.27, .025, 6, 18).rotateX(PI / 2).translate(0, .3, 0), '#8a6a3c'), tint(new THREE.CylinderGeometry(.245, .245, .01, 18).translate(0, .302, 0), '#3b2c1c'));
    for (let i = 0; i < 3; i++) a.push(tint(new THREE.TorusGeometry(.275 - i * .017, .008, 4, 18).rotateX(PI / 2).translate(0, .23 - i * .08, 0), '#7d5f36'));
    for (let i = 0; i < 7; i++) { const l = .42 + q() * .08, g = new THREE.CylinderGeometry(.05 + q() * .015, .055, l, 8); g.rotateZ(.25 + q() * .3 - (i % 2) * .6); g.rotateY(i * .9); g.translate(Math.cos(i * 2.4) * .1, .36 + (i > 3 ? .07 : 0), Math.sin(i * 2.4) * .1); tint(g, i % 3 ? '#6b4a30' : '#c9a26a'); a.push(g); }
    ding('hout', a, V(-2.82, F, .88), { schaduw: [.85, .85] }); }
  { // bedlinnen: een gevouwen stapel op het voeteneind
    const a = [], k = ['#f3eee2', '#b9c7b6', '#f3eee2', '#d9c9a0']; for (let i = 0; i < 4; i++) a.push(tint(rbox(.56 - i * .02, .06, .4 - i * .015, .025, 2).rotateY((i % 2 - .5) * .08).translate(0, .03 + i * .058, 0), k[i]));
    a.push(tint(rbox(.58, .012, .06, .004, 1).translate(0, .24, 0), '#b5763a'), tint(rbox(.06, .012, .42, .004, 1).translate(0, .241, 0), '#b5763a'));
    ding('linnen', a, V(2.15, F + .605, -.5), { schaduw: [.8, .6] }); }
  { // hondenmand met kussen en een bak
    const a = []; a.push(tint(new THREE.TorusGeometry(.3, .1, 8, 22).rotateX(PI / 2).scale(1, .85, .8).translate(0, .1, 0), '#8a6a44'), tint(new THREE.CylinderGeometry(.3, .3, .07, 22).scale(1, 1, .8).translate(0, .06, 0), '#d9cba4'), tint(rbox(.34, .04, .26, .018, 2).rotateY(.5).translate(.04, .11, -.02), '#a8463a'));
    a.push(tint(new THREE.CylinderGeometry(.11, .085, .07, 16).translate(.55, .035, .2), '#b5763a'), tint(new THREE.CylinderGeometry(.09, .09, .01, 16).translate(.55, .066, .2), '#2d3b3f'));
    ding('hond', a, V(-2.85, F, 1.78), { schaduw: [1.0, .8] }); }

  function stap(dt, T, sz, vlam, dakO) {
    const h = sz.haard; vuur.visible = h > .02; vuurM.uniforms.uA.value = h * 1.1; vuur.scale.y = .6 + h * .5 + (vlam - 1) * 1.5;
    kern.color.setRGB(1.6 * h * vlam + .04, .52 * h * vlam + .02, .1 * h + .01);
  }
  return { extra, stap, groep: huis };
}
