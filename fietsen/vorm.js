// Gedeelde bouwstenen voor de modellen: vormen samenvoegen, afgeronde blokken,
// draaivormen, bladeren, houtnerf en zachte schaduwvlekken.
import * as THREE from 'three';

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const rng = seed => { let z = seed; return () => (z = z * 16807 % 2147483647) / 2147483647; };
const _c = new THREE.Color(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();

/* kleur per onderdeel, zodat veel onderdelen samen één mesh en één materiaal kunnen zijn */
export function tint(g, color) { g.userData.c = color; return g; }
/* onderdeel op zijn plek zetten (verplaatsen, draaien, schalen) */
export function put(g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) {
  const sc = typeof s === 'number' ? V(s, s, s) : V(...s);
  _m.compose(V(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), sc); g.applyMatrix4(_m); return g;
}
export function merge(list) {
  let nv = 0, ni = 0;
  for (const g of list) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), U = new Float32Array(nv * 2), C = new Float32Array(nv * 3);
  const I = new (nv > 65535 ? Uint32Array : Uint16Array)(ni);
  let v = 0, i = 0;
  for (const g of list) {
    const a = g.attributes, c = a.position.count;
    for (let k = 0; k < c; k++) {
      P[(v + k) * 3] = a.position.getX(k); P[(v + k) * 3 + 1] = a.position.getY(k); P[(v + k) * 3 + 2] = a.position.getZ(k);
      if (a.normal) { N[(v + k) * 3] = a.normal.getX(k); N[(v + k) * 3 + 1] = a.normal.getY(k); N[(v + k) * 3 + 2] = a.normal.getZ(k); }
      if (a.uv) { U[(v + k) * 2] = a.uv.getX(k); U[(v + k) * 2 + 1] = a.uv.getY(k); }
    }
    if (a.color) for (let k = 0; k < c * 3; k++) C[v * 3 + k] = a.color.array[k];
    else { _c.set(g.userData.c ?? '#ffffff'); for (let k = 0; k < c; k++) { C[(v + k) * 3] = _c.r; C[(v + k) * 3 + 1] = _c.g; C[(v + k) * 3 + 2] = _c.b; } }
    if (g.index) for (let k = 0; k < g.index.count; k++) I[i++] = g.index.getX(k) + v; else for (let k = 0; k < c; k++) I[i++] = v + k;
    v += c; g.dispose();
  }
  const o = new THREE.BufferGeometry();
  o.setAttribute('position', new THREE.BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  o.setAttribute('uv', new THREE.BufferAttribute(U, 2)); o.setAttribute('color', new THREE.BufferAttribute(C, 3));
  o.setIndex(new THREE.BufferAttribute(I, 1)); return o;
}
/* blok met afgeronde randen, precies w × h × d groot */
export function rbox(w, h, d, r = .01, seg = 3) {
  r = Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4);
  const s = new THREE.Shape(), x = w / 2, y = h / 2;
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2);
  s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * r, bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelOffset: -r, bevelSegments: seg, curveSegments: seg * 2 });
  g.translate(0, 0, -(d - 2 * r) / 2); return g;
}
/* uv's als bij een doos: elk vlak krijgt de textuur recht erop. sx = meter per herhaling */
export function boxUV(g, sx = 1, sy = sx, along = 'x') {
  const p = g.attributes.position, n = g.attributes.normal, u = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)), x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    let a, b;
    if (along === 'x') { a = x; b = ay >= az ? z : y; if (ax > ay && ax > az) { a = z; b = y; } }
    else if (along === 'y') { a = y; b = ax >= az ? z : x; if (ay > ax && ay > az) { a = x; b = z; } }
    else { a = z; b = ay >= ax ? x : y; if (az > ax && az > ay) { a = x; b = y; } }
    u[i * 2] = a / sx; u[i * 2 + 1] = b / sy;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); return g;
}
/* vloeiende lijn door punten [[r,y],...] voor een draaivorm */
export function glad(pts, n = 48) {
  const c = new THREE.CatmullRomCurve3(pts.map(q => V(q[0], q[1], 0)), false, 'centripetal');
  return c.getPoints(n).map(v => new THREE.Vector2(Math.max(v.x, 0), v.y));
}
export const draai = (pts, seg = 48, smooth = 0) => new THREE.LatheGeometry(smooth ? glad(pts, smooth) : pts.map(p => new THREE.Vector2(p[0], p[1])), seg);
/* buis langs punten, met eigen dikte per plek: r kan een functie van 0..1 zijn */
export function buis(pts, r = .01, seg = 24, rad = 8, closed = false) {
  const c = pts.isCurve3 || pts.getPoint ? pts : new THREE.CatmullRomCurve3(pts.map(p => p.isVector3 ? p : V(...p)), closed, 'centripetal');
  const g = new THREE.TubeGeometry(c, seg, 1, rad, closed);
  if (typeof r === 'number') { const f = r; r = () => f; }
  const p = g.attributes.position, n = g.attributes.normal;
  // TubeGeometry zet elke ring op straal 1 rond de lijn: schuif langs de normaal naar de gewenste dikte
  for (let i = 0; i <= seg; i++) { const k = r(i / seg) - 1; for (let j = 0; j <= rad; j++) { const q = i * (rad + 1) + j; p.setXYZ(q, p.getX(q) + n.getX(q) * k, p.getY(q) + n.getY(q) * k, p.getZ(q) + n.getZ(q) * k); } }
  return g;
}
/* blad: spits ovaal met een vouw over de nerf en een lichte kromming */
export function blad(len = .1, wid = .03, { fold = .25, curl = .3, tip = .8, base = .8, nu = 10, nv = 4, twist = 0 } = {}) {
  const P = [], U = [], I = [];
  for (let i = 0; i <= nu; i++) {
    const u = i / nu, w = wid * Math.pow(Math.sin(Math.PI * Math.pow(u, base)), tip), yc = len * curl * u * u, tw = twist * u;
    for (let j = 0; j <= nv; j++) {
      const v = j / nv * 2 - 1, x = v * w, y = Math.abs(v) * w * fold;
      P.push(x * Math.cos(tw) - y * Math.sin(tw), yc + x * Math.sin(tw) + y * Math.cos(tw), u * len); U.push(j / nv, u);
    }
  }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I); g.computeVertexNormals(); return g;
}
/* onderdeel richten: z-as langs 'dir', y-as zo dicht mogelijk bij 'up' */
export function richt(g, pos, dir, up = V(0, 1, 0), s = 1) {
  const z = dir.clone().normalize(), x = new THREE.Vector3().crossVectors(up, z); if (x.lengthSq() < 1e-6) x.set(1, 0, 0); x.normalize();
  const y = new THREE.Vector3().crossVectors(z, x), m = new THREE.Matrix4().makeBasis(x, y, z); m.scale(V(s, s, s)); m.setPosition(pos); g.applyMatrix4(m); return g;
}
/* tekenvel */
export function vel(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
export function tex(c, { srgb = true, rep, aniso = 8 } = {}) {
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t;
}
/* houtnerf die met de plank meeloopt (planken liggen langs de breedte van het vel).
   Geeft kleur en een hoogtekaart terug. */
export function hout({ w = 2048, h = 512, planks = 4, base = '#8a5a38', dark = '40,18,6', light = '255,224,178', seed = 5, seam = .8, knots = 3, grain = 90 } = {}) {
  const r = rng(seed), ph = h / planks, bump = vel(w, h, g => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); });
  const gb = bump.getContext('2d');
  const col = vel(w, h, g => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let k = 0; k < planks; k++) {
      const y0 = k * ph; g.save(); g.beginPath(); g.rect(0, y0, w, ph); g.clip(); gb.save(); gb.beginPath(); gb.rect(0, y0, w, ph); gb.clip();
      g.fillStyle = `rgba(${r() > .5 ? light : dark},${.04 + r() * .1})`; g.fillRect(0, y0, w, ph);
      // noesten: de nerf buigt eromheen
      const K = []; for (let i = 0; i < knots; i++) if (r() < .55) K.push([r() * w, y0 + ph * (.25 + r() * .5), 5 + r() * 9]);
      const off = (x, y) => { let d = 0; for (const [kx, ky, kr] of K) { const dx = (x - kx) / (kr * 7), dy = y - ky; d += Math.sign(dy || 1) * kr * 1.5 * Math.exp(-dx * dx) * Math.exp(-Math.abs(dy) / (kr * 3)); } return d; };
      const o1 = r() * 9, o2 = r() * 9, bow = (r() - .5) * ph * .5;
      for (let i = 0; i < grain; i++) {
        // brede zachte banen en fijne lijntjes door elkaar
        const breed = r() < .3, y = y0 + r() * ph, a = breed ? .03 + r() * .06 : .03 + r() * .11, lw = breed ? 5 + r() * 12 : .5 + r() * 1.3, li = r() < .3;
        g.strokeStyle = `rgba(${li ? light : dark},${li ? a * .6 : a})`; g.lineWidth = lw; gb.strokeStyle = li ? `rgba(255,255,255,${a * .5})` : `rgba(0,0,0,${a})`; gb.lineWidth = Math.min(lw, 2);
        g.beginPath(); gb.beginPath();
        for (let x = 0; x <= w; x += 24) { const yy = y + Math.sin(x / w * Math.PI) * bow * (y - y0 - ph / 2) / ph + Math.sin(x / 340 + o1) * 3 + Math.sin(x / 97 + o2) * 1.2 + off(x, y); g.lineTo(x, yy); gb.lineTo(x, yy); }
        g.stroke(); gb.stroke();
      }
      for (const [kx, ky, kr] of K) { const q = g.createRadialGradient(kx, ky, 0, kx, ky, kr * 1.6); q.addColorStop(0, 'rgba(30,12,4,.85)'); q.addColorStop(.6, 'rgba(50,22,8,.5)'); q.addColorStop(1, 'rgba(50,22,8,0)'); g.fillStyle = q; g.save(); g.translate(kx, ky); g.scale(1.9, 1); g.translate(-kx, -ky); g.fillRect(kx - 30, ky - 30, 60, 60); g.restore(); }
      // fijne poriën
      for (let i = 0; i < grain * 14; i++) { const x = r() * w, y = y0 + r() * ph, l = 6 + r() * 30; g.fillStyle = `rgba(${dark},${.04 + r() * .09})`; g.fillRect(x, y, l, 1); gb.fillStyle = 'rgba(0,0,0,.1)'; gb.fillRect(x, y, l, 1); }
      g.restore(); gb.restore();
      if (seam && k) { g.fillStyle = `rgba(16,7,2,${seam})`; g.fillRect(0, y0 - 1.5, w, 3); gb.fillStyle = '#000'; gb.fillRect(0, y0 - 2.5, w, 5); g.fillStyle = `rgba(${light},.12)`; g.fillRect(0, y0 + 1.5, w, 1.5); }
    }
  });
  return { col, bump };
}
/* korrel: egaal ruisvel, voor sinaasappelhuid, steen, linnen */
export function korrel(size = 256, { seed = 3, dots = 2600, rmin = .6, rmax = 2.2, dark = true } = {}) {
  const r = rng(seed);
  return vel(size, size, g => {
    g.fillStyle = '#808080'; g.fillRect(0, 0, size, size);
    for (let i = 0; i < dots; i++) {
      const x = r() * size, y = r() * size, q = rmin + r() * (rmax - rmin), a = .25 + r() * .5;
      for (const [ox, oy] of [[0, 0], [size, 0], [0, size], [-size, 0], [0, -size]]) { if (x + ox < -q || y + oy < -q || x + ox > size + q || y + oy > size + q) continue; g.fillStyle = (dark ? r() < .85 : r() < .5) ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a})`; g.beginPath(); g.arc(x + ox, y + oy, q, 0, 7); g.fill(); }
    }
  });
}
/* zachte vlek op de ondergrond waar iets staat */
let _blob;
export function vlek(w, d, a = .45) {
  _blob ??= new THREE.CanvasTexture(vel(128, 128, g => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(0,0,0,1)'); q.addColorStop(.45, 'rgba(0,0,0,.62)'); q.addColorStop(.75, 'rgba(0,0,0,.2)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }));
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: _blob, transparent: true, opacity: a, depthWrite: false, color: 0x000000, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, toneMapped: false }));
  m.rotation.x = -Math.PI / 2; m.renderOrder = 1; return m;
}
/* mesh met schaduw */
export function mesh(g, m, p, cast = true, recv = true) { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = recv; p?.add(o); return o; }
/* staaf tussen twee punten (voor samengevoegde vormen) */
const _up = new THREE.Vector3(0, 1, 0), _qq = new THREE.Quaternion();
export function staaf(a, b, r = .02, seg = 8, r2 = r) {
  const d = b.clone().sub(a), l = d.length(), g = new THREE.CylinderGeometry(r2, r, l, seg);
  g.applyQuaternion(_qq.setFromUnitVectors(_up, d.multiplyScalar(1 / l))); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); return g;
}
/* kleur mengen */
export const meng = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
