// Weefsels: elke stof wordt draad voor draad getekend (ketting en inslag, binding, kleurvolgorde).
// Eén tegel is 8 cm stof en herhaalt naadloos. Ook de voering, het linnen van de paspop en de knopen.

export const TEGEL = .08;
const N = 512, D = 4, DR = N / D, PI = Math.PI;
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

const keper = (i, j) => ((i + j) & 3) < 2;
const graat = b => (i, j) => { const k = i % (2 * b), ii = k < b ? k : 2 * b + 1 - k; return ((ii + j) & 3) < 2; };
const mat = (i, j) => (((i >> 1) + (j >> 1)) & 1) === 0;
const plat = (i, j) => ((i + j) & 1) === 0;
/* glencheck: blokken van vier donker vier licht, dan twee om twee; in keper geeft dat het bekende ruitje */
const ruit = i => { const m = i % 64; if (m === 14) return '#7c2a2c'; return (m < 32 ? (m >> 2) & 1 : (m >> 1) & 1) ? '#cdc9c0' : '#2b2a29'; };

const SOORT = {
  flanel: { k: ['#4a4c4f', '#3f4144'], bind: keper, ruw: .72, jit: .035, mel: 18, relief: .5 },
  visgraat: { k: ['#2b2927', '#a19c93'], bind: graat(16), ruw: .18, jit: .06, mel: 7, relief: .9 },
  krijtstreep: { k: ['#3d3937', '#34312f'], bind: keper, ruw: .5, jit: .07, mel: 10, relief: .6, ketting: i => i % 16 === 0 ? '#e2ddd0' : null },
  glencheck: { k: ['#2b2a29', '#cdc9c0'], bind: keper, ruw: .16, jit: .04, mel: 6, relief: .8, ketting: ruit, inslag: ruit },
  hopsack: { k: ['#2f4d3d', '#274233'], bind: mat, ruw: .08, jit: .13, mel: 9, relief: 1, br: 2 },
  tweed: { k: ['#3f3127', '#917858'], bind: graat(16), ruw: .38, jit: .17, mel: 18, relief: .9, nop: ['#b4552a', '#c8a03a', '#4e6b4b', '#d9cfba'] },
  linnen: { k: ['#ada28e', '#a59a86'], bind: plat, ruw: .3, jit: .05, mel: 9, relief: .7 },
};

function doek(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

/* geeft { kleur, hoogte }: twee doeken van 512 bij 512 */
export function weef(id) {
  const s = SOORT[id], r = rnd(hex(s.k[0])[0] * 977 + id.length * 131 + 7), br = s.br || 1, w = D * br;
  const kc = [], ic = [], jk = [], ji = [];
  for (let i = 0; i < DR; i++) { kc.push(hex(s.ketting?.(i) || s.k[0])); ic.push(hex(s.inslag?.(i) || s.k[1])); }
  for (let i = 0; i < DR / br; i++) { jk.push(1 + (r() - .5) * 2 * s.jit); ji.push(1 + (r() - .5) * 2 * s.jit); }
  /* noppen in de inslag van tweed */
  const nop = s.nop ? Array.from({ length: (DR / 2) * DR }, () => r() < .055 ? hex(s.nop[(r() * s.nop.length) | 0]) : null) : null;
  const ck = doek(N, N), ch = doek(N, N), gk = ck.getContext('2d'), gh = ch.getContext('2d'), a = gk.createImageData(N, N), b = gh.createImageData(N, N);
  for (let y = 0, p = 0; y < N; y++) for (let x = 0; x < N; x++, p += 4) {
    const i = x >> 2, j = y >> 2, boven = s.bind(i, j), fx = ((x % w) + .5) / w, fy = ((y % w) + .5) / w;
    let c, h, sh;
    if (boven) { c = kc[i]; h = Math.sin(PI * fx) * (.8 + .2 * Math.sin(PI * fy)); sh = jk[(i / br) | 0]; }
    else { c = ic[j]; if (nop) c = nop[(i >> 1) + (DR / 2) * j] || c; h = .93 * Math.sin(PI * fy) * (.8 + .2 * Math.sin(PI * fx)); sh = ji[(j / br) | 0]; }
    h = h ** .6;
    const licht = (.64 + .36 * h) * sh, ruis = (r() - .5) * s.mel, o = boven ? ic[j] : kc[i], m = s.ruw * .5;
    for (let q = 0; q < 3; q++) a.data[p + q] = (c[q] * (1 - m) + o[q] * m) * (licht * (1 - m) + m * .86) + ruis;
    a.data[p + 3] = 255;
    const hv = 255 * (.12 + (1 - s.ruw * .55) * h * s.relief * .8 + r() * .12 * s.ruw);
    b.data[p] = b.data[p + 1] = b.data[p + 2] = hv; b.data[p + 3] = 255;
  }
  gk.putImageData(a, 0, 0); gh.putImageData(b, 0, 0);
  return { kleur: ck, hoogte: ch };
}

/* rond staaltje voor een knop op het scherm: 4 cm stof */
export function staal(kleur, px = 96) {
  const c = doek(px, px), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(kleur, 0, 0, 288, 288, 0, 0, px, px); return c.toDataURL('image/jpeg', .86);
}

/* voering: fijn satijn met een klein ingeweven ruitje, grijs zodat de kleur erover kan */
export function voeringDoek() {
  const n = 256, c = doek(n, n), g = c.getContext('2d'), a = g.createImageData(n, n), r = rnd(91);
  for (let y = 0, p = 0; y < n; y++) for (let x = 0; x < n; x++, p += 4) {
    const dx = Math.abs(((x + 16) % 32) - 16), dy = Math.abs(((y + 16) % 32) - 16), in1 = dx + dy < 7, in2 = Math.abs(((x) % 32) - 16) + Math.abs(((y) % 32) - 16) < 3;
    const v = 226 + 12 * Math.sin((x * 3 + y) * PI / 4) * (in1 ? -1 : 1) - (in1 ? 16 : 0) - (in2 ? 10 : 0) + (r() - .5) * 6;
    a.data[p] = a.data[p + 1] = a.data[p + 2] = v; a.data[p + 3] = 255;
  }
  g.putImageData(a, 0, 0); return c;
}

/* knopen: bovenkant met vier gaatjes en een kruis van garen, of een messing blazerknoop */
const KNOOP = {
  donker: { a: '#3a2c22', b: '#15100c', streep: '#6b5038', garen: '#1b1714' },
  blond: { a: '#c9ab7c', b: '#8f6f45', streep: '#efe0bd', garen: '#6b5437' },
  messing: { a: '#d8b863', b: '#8d6d28', streep: '#f6e6a8', metaal: true },
};
export function knoopDoek(id, px = 128) {
  const k = KNOOP[id], c = doek(px, px), g = c.getContext('2d'), m = px / 2, r = rnd(id.length * 7919 + 3);
  const v = g.createRadialGradient(m * .8, m * .75, 2, m, m, m); v.addColorStop(0, k.a); v.addColorStop(1, k.b);
  g.fillStyle = v; g.fillRect(0, 0, px, px);
  if (k.metaal) {
    g.strokeStyle = k.b; g.lineWidth = px * .03; for (const q of [.8, .52]) { g.beginPath(); g.arc(m, m, m * q, 0, 7); g.stroke(); }
    g.strokeStyle = k.streep; g.globalAlpha = .55; g.lineWidth = px * .012; for (const q of [.77, .49]) { g.beginPath(); g.arc(m, m, m * q, 3.4, 5.2); g.stroke(); }
    g.globalAlpha = 1; g.fillStyle = k.b; g.font = `700 ${px * .34}px Georgia,serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('K', m, m * 1.04);
  } else {
    g.globalAlpha = .35; g.strokeStyle = k.streep; for (let i = 0; i < 9; i++) { g.lineWidth = 1 + r() * px * .04; g.beginPath(); const y = r() * px; g.moveTo(0, y); g.bezierCurveTo(px * .3, y + (r() - .5) * px * .5, px * .7, y + (r() - .5) * px * .5, px, y + (r() - .5) * px * .3); g.stroke(); }
    g.globalAlpha = 1; g.strokeStyle = '#0006'; g.lineWidth = px * .035; g.beginPath(); g.arc(m, m, m * .7, 0, 7); g.stroke();
    const d = px * .105; g.strokeStyle = k.garen; g.lineWidth = px * .05; g.lineCap = 'round';
    g.beginPath(); g.moveTo(m - d, m - d); g.lineTo(m + d, m + d); g.moveTo(m + d, m - d); g.lineTo(m - d, m + d); g.stroke();
    g.fillStyle = '#0b0908'; for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.beginPath(); g.arc(m + x * d, m + y * d, px * .035, 0, 7); g.fill(); }
  }
  return c;
}
export const KNOOP_METAAL = id => !!KNOOP[id].metaal;
