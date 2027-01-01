// Alleen voor het nakijken (open met #test): de tijd staat stil en gaat in vaste stappen vooruit.
const K = window.__k;
/* n beelden van 16,7 ms verder */
K.stap = (n = 1, dt = 1 / 60) => { for (let i = 0; i < n; i++) K.beeld(dt); return +K.t.toFixed(2); };
K.op = t => { K.naarT(t); K.beeld(0); return K.modus; };
/* vel([tijden], kolommen): losse beelden van de film naast elkaar over het hele scherm */
let doek;
K.vel = (tijden, kol = 4, fn) => {
  doek?.remove(); doek = document.createElement('canvas'); doek.width = innerWidth; doek.height = innerHeight; doek.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#333';
  document.body.append(doek); const g = doek.getContext('2d'), c = K.R.domElement, rij = Math.ceil(tijden.length / kol), w = innerWidth / kol, h = Math.min(innerHeight / rij, w * c.height / c.width), bw = h * c.width / c.height;
  tijden.forEach((t, i) => { if (fn) fn(t, i); else K.op(t); g.drawImage(c, (i % kol) * w + (w - bw) / 2, (i / kol | 0) * h, bw, h); g.fillStyle = '#fff'; g.font = '13px sans-serif'; g.fillText(String(t), (i % kol) * w + 6, (i / kol | 0) * h + 15); });
};
K.weg = () => { doek?.remove(); doek = null; };
K.tel = () => { K.beeld(0); const i = K.R.info; return { tekenopdrachten: i.render.calls, driehoeken: i.render.triangles, platen: i.memory.textures, vormen: i.memory.geometries }; };
/* grootste sprong van de camera tussen twee beelden van de film, om schokken te vinden */
K.schok = () => { let p = null, v = 0, max = 0, bij = 0; for (let t = 0; t < 17.98; t += 1 / 60) { K.naarT(t); K.W.zet(t); const q = K.W.C.position.clone(); if (p) { const d = q.distanceTo(p), a = Math.abs(d - v); if (t > .1 && a > max) { max = a; bij = t; } v = d; } p = q; } return { grootsteVersnelling: +max.toFixed(4), bij: +bij.toFixed(2) }; };
