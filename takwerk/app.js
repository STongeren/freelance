// Takwerk: de mail wordt gelezen (lezen.js), de offerte rekent met de eigen prijslijst,
// en elke stap is een beweging op de werktafel (tafel.js).
import * as THREE from 'three';
import { maak, E } from './tafel.js';
import { lees, offerte, plek, LIJST, VOORRIJ, euro } from './lezen.js';

const $ = s => document.querySelector(s), PI = Math.PI;
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const test = location.hash.startsWith('#test');
const kalm = matchMedia('(prefers-reduced-motion:reduce)').matches || location.hash === '#testkalm';
const lerp = (a, b, u) => a + (b - a) * u;

const MAILS = [{ naam: 'Schutting', t: `Hallo,

Wij zoeken iemand voor onze tuin aan de Lindelaan 14 in Delft. De oude schutting is omgewaaid, dus er moet een nieuwe schutting komen van 12 meter. Ook willen we een terras van 4 bij 5 meter en de heg mag gesnoeid, die is 8 meter. Het tuinafval graag meenemen. Liefst op donderdagochtend.

Groetjes,
Marieke de Boer` }, { naam: 'Bomen', t: `Goedemiddag,

In onze achtertuin staat een grote berk die weg moet, hij staat te dicht op het huis. De twee appelbomen wil ik graag laten snoeien. Kunt u het snoeiafval afvoeren? Wij wonen aan de Meidoornweg 3 in Zeist. Vrijdag zijn we thuis.

Met vriendelijke groet,
Hans Verbeek` }, { naam: 'Gazon', t: `Hoi Takwerk,

Ons gazon is na de verbouwing helemaal kaal. We willen nieuwe graszoden, het gaat om 6 bij 9 meter. En kan er een border van 12 m2 beplant worden? Adres: Wilgenpad 27, Amersfoort.

Groet, Samira` }];

/* ---------- dagen ---------- */
const DAG = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'], MAAND = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'], MND = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const datum = s => new Date(s + 'T12:00:00'), plus = (d, n) => { const e = new Date(d); e.setDate(e.getDate() + n); return e; };
const START = new Date(); START.setHours(12, 0, 0, 0);
const kort = d => `${DAG[d.getDay()]} ${d.getDate()} ${MND[d.getMonth()]}`;
const weeknr = d => { const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7)); return Math.ceil(((t - Date.UTC(t.getUTCFullYear(), 0, 1)) / 864e5 + 1) / 7); };
// wat er al in de agenda staat: elke week hetzelfde vaste werk
const VAST = { 1: [[9, 12, 'Jansen'], [13, 15, 'Smit']], 2: [[9, 11, 'Bakker'], [13, 17, 'Yilmaz']], 3: [[9, 12, 'De Wit'], [14, 16, 'Visser']], 4: [[10, 12, 'Mulder'], [13, 15, 'Peters']], 5: [[9, 10, 'Kok'], [11, 12, 'Dekker'], [14, 17, 'Prins']], 6: [[9, 11, 'Hof']] };
const AGENDA = []; for (let i = 0; i < 30; i++) { const d = plus(START, i); for (const [van, tot, naam] of VAST[d.getDay()] || []) AGENDA.push({ dag: iso(d), van, tot, naam }); }

/* ---------- prijslijst bewaren ---------- */
const STD = Object.fromEntries(Object.entries(LIJST).map(([k, p]) => [k, p.prijs])); STD.rit = VOORRIJ.bedrag;
const prijsVan = k => k === 'rit' ? VOORRIJ.bedrag : LIJST[k].prijs, zetPrijs = (k, v) => { if (k === 'rit') VOORRIJ.bedrag = v; else LIJST[k].prijs = v; };
const goedePrijs = v => Number.isInteger(v) && v > 0 && v <= 500000;
try { const d = JSON.parse(localStorage.getItem('takwerk')); if (d && typeof d === 'object' && d.prijzen && typeof d.prijzen === 'object') for (const k of Object.keys(STD)) if (goedePrijs(d.prijzen[k])) zetPrijs(k, d.prijzen[k]); } catch { /* kapotte of oude inhoud: gewoon de standaardlijst */ }
const bewaar = () => { try { const p = {}; for (const k of Object.keys(STD)) if (prijsVan(k) !== STD[k]) p[k] = prijsVan(k); if (Object.keys(p).length) localStorage.setItem('takwerk', JSON.stringify({ v: 1, prijzen: p })); else localStorage.removeItem('takwerk'); } catch { /* geen opslag: werkt verder zonder */ } };

/* ---------- beweging: één klok voor alles ---------- */
const uit = x => 1 - (1 - x) ** 3, in_ = x => x * x * x, inuit = x => x < .5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2, recht = x => x;
const veer = x => x >= 1 ? 1 : 1 - Math.exp(-6.5 * x) * Math.cos(9 * x);
const lopend = new Set(); let vuil = true;
function tw(dur, fn, ease = inuit) { if (kalm) dur = 0; return new Promise(klaar => { if (dur <= 0) { fn(1); vuil = true; klaar(); return; } fn(ease(0)); lopend.add({ t: 0, dur, fn, ease, klaar }); }); }
const wacht = s => tw(s, () => { });
const vervaag = (e, a, b, dur = .2) => tw(dur, u => { e.style.opacity = lerp(a, b, u); }, recht);
function toon(e, aan = true) { e.classList.toggle('weg', !aan); e.classList.remove('stil'); e.inert = !aan; if (aan) e.style.opacity = ''; }

let ac; function klank(s) {
  if (test) return;
  try { ac ??= new AudioContext(); if (ac.state === 'suspended') ac.resume(); const t = ac.currentTime;
    const ruis = (d, f, q, v, type = 'bandpass') => { const n = ac.sampleRate * d | 0, b = ac.createBuffer(1, n, ac.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2; const src = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain(); src.buffer = b; fl.type = type; fl.frequency.value = f; fl.Q.value = q; g.gain.value = v; src.connect(fl).connect(g).connect(ac.destination); src.start(t); };
    if (s === 'papier') ruis(.22, 2600, .7, .05); else if (s === 'kras') ruis(.1, 4200, 1.5, .018); else if (s === 'scheur') ruis(.3, 3400, .5, .08); else if (s === 'stempel') ruis(.13, 150, .8, .5, 'lowpass'); else if (s === 'tik') ruis(.04, 1800, 2, .1);
  } catch { /* geen geluid: niet erg */ }
}

/* ---------- tafel en indeling ---------- */
const T = maak($('#toneel'), $('#boven'));
const FOV = 26 * PI / 180, tafel = $('#tafel'), top = $('#top'), hoofd = $('#hoofd');
const D = { brief: $('#brief'), mail: $('#mail'), rol: $('.rol'), laag: $('#strepen'), keuze: $('#keuze'), offerte: $('#offerte'), agenda: $('#agenda'), kalender: $('#kalender'), bak: $('#bak'), strook: $('#strook'), kaart: $('#kaart'), prijs: $('#prijs'), open: $('#open'), wenk: $('#wenk'), keur: $('#keur'), merk: $('#merk'), regels: $('#regels') };
let W, H, k, Dw, Dh, Hc, smal, camx = 0, P = {}, plaats = 0, vellenMaat = '';
let fase = 'begin', ronde = 0, mailNr = 0, L = null, O = null, vul = {}, slot = null, vandaag = START, strookVast = false, strookIn = false, prijsOpen = 0, keer = 0;
const wx = dx => (dx - Dw / 2) / E, wz = dy => (dy - Dh / 2) / E;
const midden = (g, r, y = 0) => g.position.set(wx(r[0] + r[2] / 2), y, wz(r[1] + r[3] / 2));
const doos = (e, r) => { e.style.left = r[0] + 'px'; e.style.top = r[1] + 'px'; e.style.width = r[2] + 'px'; e.style.height = r[3] + 'px'; };
// tekst die met een los voorwerp meebeweegt: plek, draai en hoe dichtbij het is
function volg(e, m, w, h) { const s = Hc / (Hc - m.position.y), x = Dw / 2 + camx + (m.position.x * E - camx) * s, y = Dh / 2 + m.position.z * E * s; e.style.width = w + 'px'; e.style.height = h + 'px'; e.style.transform = `translate(${x - w / 2}px,${y - h / 2}px) rotate(${-m.rotation.y}rad) scale(${s})`; }

function indeling() {
  W = innerWidth; H = innerHeight; smal = W < 900; k = smal ? 1 : Math.min(W / 1280, H / 720); Dw = W / k; Dh = H / k; Hc = Dh / E / (2 * Math.tan(FOV / 2));
  if (smal) {
    const bw = W - 32, t = 126, vh = H - t - 98, s1 = W + 40, s2 = 2 * (W + 40);
    P = { brief: [16, t, bw, vh - 50], keuze: [16, t + vh - 46, bw, 44], env: [4, t + 120, bw + 24, 200], offerte: [s1 + 16, t, bw, vh], agenda: [s2 + 16, t, bw, 282], kalender: [s2 + 16, t + 298, 92, 104], bak: [s2 + 120, t + 294, bw - 104, 244], kussen: [s1 + W / 2, -150], pot: [s2 + 50, H + 30], touw: [s1 + bw - 10, H + 16], schaar: null, potlood: [60, H + 90, 0], prijs: [plaats * (W + 40) + 16, t, bw, vh] };
    camx = plaats * (W + 40);
  } else {
    const ox = (Dw - 1280) / 2, oy = (Dh - 720) / 2; plaats = 0; camx = 0;
    P = { brief: [ox + 40, oy + 100, 360, 490], keuze: [ox + 40, oy + 596, 360, 44], env: [ox + 25, oy + 245, 390, 200], offerte: [ox + 432, oy + 100, 400, 590], agenda: [ox + 872, oy + 100, 368, 282], kalender: [ox + 872, oy + 398, 92, 104], bak: [ox + 984, oy + 400, 256, 244], kussen: [ox + 640, 50 + oy * .5], pot: [ox + 66, oy + 712], touw: [ox + 1196, oy + 694], schaar: [ox + 920, oy + 588], potlood: [ox + 178, oy + 668, -.1], prijs: [ox + 872, oy + 100, 368, 596] };
  }
  P.strook = [P.offerte[0] + P.offerte[2] - 168, P.offerte[1] + P.offerte[3] - 44, 168, 44];
  P.kaart = [P.bak[0] + 10, P.bak[1] + 10, P.bak[2] - 20, P.bak[3] - 20];
  P.merk = [P.offerte[0] + (smal ? 20 : 26) + 75, P.offerte[1] + P.offerte[3] - 46];
  const e = r => [r[2] / E, r[3] / E], maat = JSON.stringify([P.brief, P.env, P.offerte, P.agenda, P.bak, P.prijs].map(e));
  if (maat !== vellenMaat) { vellenMaat = maat; T.vellen({ brief: e(P.brief), envelop: e(P.env), offerte: [...e(P.offerte), 168 / E, 44 / E], agenda: e(P.agenda), bak: e(P.bak), kaart: e(P.kaart), prijs: e(P.prijs) }); }
  T.maat(W, H); T.C.fov = 26; T.C.updateProjectionMatrix();
  hoofd.style.transform = `scale(${k})`; hoofd.style.width = Dw + 'px';
  for (const n of ['brief', 'keuze', 'offerte', 'agenda', 'bak']) doos(D[n], P[n]);
  doos(D.kalender, [P.kalender[0], P.kalender[1], 92, 104]); doos(D.open, P.env);
  doos(D.wenk, [P.env[0], P.env[1] + P.env[3] + 14, P.env[2], 30]);
  for (const b of document.querySelectorAll('#stap button')) b.setAttribute('aria-pressed', +b.dataset.s === plaats);
  rust(); vuil = true;
}
function camera() {
  T.C.position.set(camx / E, Hc, 0); T.C.lookAt(camx / E, 0, 0);
  const tr = `scale(${k}) translateX(${-camx}px)`; tafel.style.transform = tr; top.style.transform = tr;
  // de lamp hangt boven de tafel, net buiten beeld
  T.lamp.position.set(camx / E - .12, 2.6, -Dh / E * .3); T.lamp.target.position.set(camx / E - .1, 0, -.04);
}
// alles op zijn rustplek voor de stap waarin we zitten (na laden en na een andere schermmaat)
function rust() {
  camera();
  const e = T.envelop, b = T.brief, o = T.offerte, voor = fase === 'begin' || fase === 'komt' || fase === 'envelop';
  midden(T.agenda.G, P.agenda); midden(T.bak.G, P.bak); midden(T.kalender, P.kalender); midden(o.G, P.offerte);
  T.kussen.position.set(wx(P.kussen[0]), 0, wz(P.kussen[1]));
  T.stempel.position.set(T.kussen.position.x, .03, T.kussen.position.z); T.stempel.rotation.y = 0;
  T.potlood.position.set(wx(P.potlood[0]), .0076, wz(P.potlood[1])); T.potlood.rotation.set(0, P.potlood[2], 0);
  T.pot.position.set(wx(P.pot[0]), 0, wz(P.pot[1])); T.touw.position.set(wx(P.touw[0]), 0, wz(P.touw[1])); T.touw.rotation.y = -2.2;
  T.schaar.visible = !!P.schaar; if (P.schaar) { T.schaar.position.set(wx(P.schaar[0]), 0, wz(P.schaar[1])); T.schaar.rotation.y = PI / 2 + .08; }
  e.G.visible = fase === 'envelop' || fase === 'komt'; b.G.visible = fase !== 'begin';
  if (voor) { midden(e.G, P.env); e.G.rotation.y = 0; e.klep(0); b.vouw(1, 1); b.G.position.copy(e.G.position); b.G.position.y = .004; }
  else { midden(b.G, P.brief); b.vouw(0, 0); }
  b.G.rotation.y = 0;
  strookPlek(); kaartPlek(); prijsPlek(prijsOpen);
}
function strookPlek() {
  const s = T.offerte.strook;
  s.visible = !strookIn; s.scale.setScalar(1); if (strookIn) { T.punaise.visible = false; return; }
  if (strookVast && slot) { const p = doelStrook(); s.position.set(p.x, p.y, p.z); s.rotation.y = p.r; T.punaise.position.set(p.px, p.y + .0022, p.z); T.punaise.visible = true; }
  else { midden(s, P.strook); s.rotation.y = 0; T.punaise.visible = false; }
  volg(D.strook, s, 168, 44);
}
function kaartPlek() {
  const c = T.kaart.G, in_bak = fase === 'wacht' || fase === 'opvolg';
  c.visible = in_bak; midden(c, P.kaart, fase === 'opvolg' ? .045 : .012); c.rotation.y = 0;
  volg(D.kaart, c, P.kaart[2], P.kaart[3]);
}
// prijslijst: een vel dat van rechts over de tafel schuift; wat eronder ligt, verdwijnt onder de rand
function prijsPlek(u) {
  const g = T.prijs.G, r = P.prijs, x0 = camx + Dw + 30, x = lerp(x0, r[0], u); g.visible = u > 0;
  g.position.set(wx(x + r[2] / 2), .07, wz(r[1] + r[3] / 2)); volg(D.prijs, g, r[2], r[3]);
  const s = Hc / (Hc - .07), rand = Dw / 2 + camx + (x - Dw / 2 - camx) * s - 4;
  for (const n of ['brief', 'keuze', 'offerte', 'agenda', 'kalender', 'bak']) { const q = P[n], over = q[0] + (q[2] ?? 92) - rand; D[n].style.clipPath = u > 0 && over > 0 ? `inset(-40px ${over}px -40px -40px)` : ''; }
  for (const e of [D.strook, D.kaart]) e.style.visibility = u > 0 && e.getBoundingClientRect().right / k + camx > rand ? 'hidden' : '';
}

function tik(dt) {
  for (const o of [...lopend]) { o.t += dt; const x = Math.min(1, o.t / o.dur); o.fn(o.ease(x)); if (x >= 1) { lopend.delete(o); o.klaar(); } vuil = true; }
  if (vuil) { camera(); volg(D.strook, T.offerte.strook, 168, 44); volg(D.kaart, T.kaart.G, P.kaart[2], P.kaart[3]); if (prijsOpen > 0) prijsPlek(prijsOpen); T.teken(); vuil = false; }
}

/* ---------- de mail als echte tekst ---------- */
try { D.mail.contentEditable = 'plaintext-only'; } catch { /* oudere browser */ }
if (D.mail.contentEditable !== 'plaintext-only') {
  D.mail.contentEditable = 'true';
  D.mail.addEventListener('paste', e => { e.preventDefault(); document.execCommand('insertText', false, (e.clipboardData || window.clipboardData).getData('text/plain')); });
  D.mail.addEventListener('beforeinput', e => { if (e.inputType.startsWith('format')) e.preventDefault(); });
  D.mail.addEventListener('drop', e => e.preventDefault());
}
let dom = { t: '', k: [] };
function leesDom() { let t = ''; const kaart = []; (function loop(n) { for (const c of n.childNodes) { if (c.nodeType === 3) { kaart.push([c, t.length]); t += c.data; } else if (c.nodeName === 'BR') t += '\n'; else { const blok = /^(DIV|P)$/.test(c.nodeName); if (blok && t && !t.endsWith('\n')) t += '\n'; loop(c); if (blok && !t.endsWith('\n')) t += '\n'; } } })(D.mail); dom = { t, k: kaart }; return t; }
function bereik(van, tot) { let a, b; for (const [n, o] of dom.k) { const e = o + n.data.length; if (!a && van >= o && van < e) a = [n, van - o]; if (tot > o && tot <= e) b = [n, tot - o]; } if (!a || !b) return null; const r = document.createRange(); r.setStart(...a); r.setEnd(...b); return r; }

/* potloodstrepen onder wat gevonden is */
let stukken = [];
function bouwStrepen() {
  D.laag.replaceChildren(); stukken = []; if (!L) return;
  const per = new Map(), voeg = (key, b) => { if (b) (per.get(key) ?? per.set(key, []).get(key)).push([b.van, b.tot]); };
  for (const w of L.werk) { voeg(w.k, w.bron); voeg(w.k, w.maat); voeg(w.k, w.hoogteBron); }
  voeg('naam', L.naam); voeg('adres', L.adres); voeg('dag', L.dag);
  const basis = D.rol.getBoundingClientRect();
  for (const [key, lijst] of per) {
    lijst.sort((a, b) => a[0] - b[0]); const samen = []; for (const s of lijst) { const v = samen.at(-1); if (v && s[0] <= v[1]) v[1] = Math.max(v[1], s[1]); else samen.push([...s]); }
    for (const [van, tot] of samen) { const r = bereik(van, tot); if (!r) continue;
      for (const q of r.getClientRects()) { if (q.width < 7 * k) continue; const x = (q.left - basis.left) / k + D.rol.scrollLeft, y = (q.top - basis.top) / k + D.rol.scrollTop, w = q.width / k, h = q.height / k;
        const g = el('i', 'gloed'), s = el('i', 'streep'); g.dataset.k = key; g.style.cssText = `left:${x - 2}px;top:${y + 1}px;width:${w + 4}px;height:${h - 2}px`; s.style.cssText = `left:${x}px;top:${y + h - 3.5}px;width:${w}px`;
        const stuk = { k: key, x, y, w, h, g, s, van }; stuk.gedaan = new Promise(af => { stuk.af = af; }); D.laag.append(g, s); stukken.push(stuk); } }
  }
  stukken.sort((a, b) => a.y - b.y || a.x - b.x);
}
async function onderstreep() {
  const r = ronde, p = T.potlood; if (!stukken.length || kalm) { for (const s of stukken) s.af(); return; }
  for (const s of stukken) s.s.style.clipPath = 'inset(0 100% 0 0)';
  const basis = D.rol.getBoundingClientRect(), punt = (s, u) => [wx(basis.left / k + camx + s.x + s.w * u - D.rol.scrollLeft), wz(basis.top / k + s.y + s.h - 2 - D.rol.scrollTop)];
  const a0 = p.position.clone(), r0 = p.rotation.y; T.boven(p, true);
  const naar = (x, z, dur, ease = inuit) => { const a = p.position.clone(), ry = p.rotation.y, rz = p.rotation.z; return tw(dur, u => { p.position.set(lerp(a.x, x, u), lerp(a.y, .005, u), lerp(a.z, z, u)); p.rotation.y = lerp(ry, -.62, u); p.rotation.z = lerp(rz, .72, u); }, ease); };
  let eerst = true;
  for (const s of stukken) { const [ax, az] = punt(s, 0), [bx] = punt(s, 1);
    await naar(ax, az, eerst ? .4 : .11); eerst = false; if (r !== ronde) break; klank('kras');
    await tw(.07 + s.w / 1100, u => { p.position.x = lerp(ax, bx, u); s.s.style.clipPath = `inset(0 ${100 - u * 100}% 0 0)`; }, recht); s.af(); if (r !== ronde) break; }
  for (const s of stukken) { s.s.style.clipPath = ''; s.af(); }
  const a = p.position.clone(), ry = p.rotation.y, rz = p.rotation.z;
  await tw(.45, u => { p.position.lerpVectors(a, a0, u); p.rotation.y = lerp(ry, r0, u); p.rotation.z = lerp(rz, 0, u); });
  T.boven(p, false);
}
// de brief als plaatje op het 3D-vel, woord voor woord op dezelfde plek als de echte tekst
function tekenBrief() {
  const d = T.brief.doek, g = d.getContext('2d'), s = d.width / P.brief[2], basis = D.brief.getBoundingClientRect(); g.fillStyle = '#fff'; g.fillRect(0, 0, d.width, d.height); g.textBaseline = 'alphabetic';
  const wk = document.createTreeWalker(D.brief, NodeFilter.SHOW_TEXT), r = document.createRange();
  for (let n; (n = wk.nextNode());) { const st = getComputedStyle(n.parentElement), px = parseFloat(st.fontSize) * s; g.font = `${st.fontStyle} ${st.fontWeight} ${px}px ${st.fontFamily}`; g.fillStyle = '#0c0a07'; const op = g.measureText('x').fontBoundingBoxAscent;
    for (const m of n.data.matchAll(/\S+/g)) { r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length); const q = r.getClientRects()[0]; if (q) g.fillText(m[0], (q.left - basis.left) / k * s, (q.top - basis.top) / k * s + op); } }
  const lijn = $('#briefkop').getBoundingClientRect(); g.fillStyle = 'rgba(38,34,28,.2)'; g.fillRect((lijn.left - basis.left) / k * s, (lijn.bottom - basis.top) / k * s - s, lijn.width / k * s, s);
  T.brief.kaart.needsUpdate = true;
}
function wisBrief() { const d = T.brief.doek, g = d.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, d.width, d.height); T.brief.kaart.needsUpdate = true; vuil = true; }

/* ---------- lezen en de offerte ---------- */
const nl = n => n.toLocaleString('nl-NL', { maximumFractionDigits: 2 });
const SOORT = k => LIJST[k].naam.split(' ')[0].toLowerCase();
function getal(s, { min, max, heel, eenheid, vb }) {
  s = s.trim().replace(/\s*(cm|meter|m2|m²|m|stuks?)\.?$/i, ''); if (!s) return { leeg: 1 };
  if (/^-/.test(s)) return { fout: 'Vul een getal boven nul in.' };
  if (!/^\d{1,9}([.,]\d{1,2})?$/.test(s)) return { fout: `Alleen een getal, bijvoorbeeld ${vb}.` };
  let n = parseFloat(s.replace(',', '.')); if (eenheid === 'cm' && n > 0 && n <= 4) n = Math.round(n * 100); // 1,80 is vast in meters bedoeld
  if (!(n > 0)) return { fout: 'Vul een getal boven nul in.' };
  if (heel && !Number.isInteger(n)) return { fout: 'Een heel aantal graag.' };
  if (n < min) return { fout: `Minder dan ${nl(min)} ${eenheid}? Dat kan niet kloppen.` };
  if (n > max) return { fout: `Meer dan ${nl(max)} ${eenheid}? Dat meet ik liever zelf op.` };
  return { n };
}
const VRAAG = (kk, soort) => { const p = LIJST[kk];
  if (soort === 'hoogte') return kk === 'kap' ? { vraag: 'Hoe hoog is de boom?', eenheid: 'meter', min: 1, max: 45, vb: 8, maal: 100, naam: 'hoogte ' + SOORT(kk) } : { vraag: 'Hoe hoog?', eenheid: 'cm', min: 50, max: 300, vb: p.std || 180, maal: 1, naam: 'hoogte ' + SOORT(kk) };
  return p.per === 'stuk' ? { vraag: 'Hoeveel stuks?', eenheid: 'stuks', min: 1, max: 60, heel: 1, vb: 2, maal: 1, naam: 'aantal ' + SOORT(kk) } : p.per === 'm' ? { vraag: 'Hoeveel meter?', eenheid: 'meter', min: .5, max: 500, vb: 12, maal: 1, naam: 'lengte ' + SOORT(kk) } : { vraag: 'Hoeveel vierkante meter?', eenheid: 'm²', min: 1, max: 5000, vb: 20, maal: 1, naam: 'maat ' + SOORT(kk) }; };

const rij = new Map(), kopVeld = {};
function maakVeld(spec, opInvoer, lang) {
  const wrap = el('label', 'vraag'), tekst = el('span', null, spec.vraag), inp = el('input'), eenh = el('span', null, spec.eenheid || ''), fout = el('small');
  inp.type = 'text'; inp.autocomplete = 'off'; inp.inputMode = lang ? 'text' : 'decimal'; if (lang) { inp.className = 'lang'; inp.maxLength = 60; } else inp.maxLength = 12;
  fout.setAttribute('aria-live', 'polite'); wrap.append(tekst, inp, eenh, fout);
  inp.addEventListener('input', () => { const f = opInvoer(inp.value); fout.textContent = f || ''; inp.setAttribute('aria-invalid', f ? 'true' : 'false'); tekenOfferte(); });
  return { wrap, inp, fout };
}
function veld(e, kk, soort, aan) {
  let v = e.veld[soort]; if (!aan) { if (v) { v.wrap.remove(); delete e.veld[soort]; if (vul[kk]) delete vul[kk][soort === 'maat' ? 'n' : 'hoogte']; } return; }
  if (!v) { const spec = VRAAG(kk, soort), sl = soort === 'maat' ? 'n' : 'hoogte';
    v = e.veld[soort] = maakVeld(spec, w => { const q = getal(w, spec); v.net = q.n != null ? nl(q.n) : null; if (q.n != null) (vul[kk] ??= {})[sl] = q.n * spec.maal; else if (vul[kk]) delete vul[kk][sl]; return q.fout; }); v.inp.addEventListener('change', () => { if (v.net) v.inp.value = v.net; }); e.li.append(v.wrap); }
  v.wrap.classList.toggle('ok', (soort === 'maat' ? vul[kk]?.n : vul[kk]?.hoogte) != null);
}
function kop(soort, gevonden, spec) {
  let v = kopVeld[soort]; const wil = gevonden ? 'tekst' : 'veld';
  if (!v || v.soort !== wil) { v?.e.remove(); if (gevonden) { v = { soort: wil, e: el('span') }; v.e.dataset.k = soort; v.e.tabIndex = 0; } else { const f = maakVeld(spec, w => { const s = w.trim(); if (spec.goed(s)) { vul[soort] = s; return ''; } delete vul[soort]; return s ? spec.fout : ''; }, true); v = { soort: wil, e: f.wrap, f }; } kopVeld[soort] = v; }
  if (gevonden) v.e.textContent = gevonden.tekst; else v.e.classList.toggle('ok', !!vul[soort]);
  return v.e;
}
function tekenOfferte() {
  if (!L) return;
  const L2 = { ...L, naam: L.naam || (vul.naam ? { tekst: vul.naam } : null), adres: L.adres || (vul.adres ? { tekst: vul.adres } : null) };
  O = offerte(L2, vul);
  $('#leeg').hidden = true; $('#snapniet').hidden = !O.leeg; D.regels.hidden = O.leeg; $('#som').hidden = O.leeg; $('#voet').hidden = false;
  // voor wie
  const voor = $('#voor');
  if (O.leeg) voor.replaceChildren(); else { const a = kop('naam', L.naam, { vraag: 'Hoe heet de klant?', goed: s => s.length >= 2 && /\p{L}/u.test(s), fout: 'Een naam graag.' }), b = kop('adres', L.adres, { vraag: 'Waar is de tuin?', goed: s => s.length >= 4 && /\p{L}/u.test(s) && /\d/.test(s), fout: 'Straat en huisnummer graag.' });
    if (voor.children[0] !== a || voor.children[1] !== b || voor.childNodes.length !== 4) voor.replaceChildren(document.createTextNode(L.naam ? 'voor ' : ''), a, document.createTextNode(L.naam && L.adres ? ', ' : ' '), b); }
  // regels
  const zien = new Set();
  O.regels.forEach((r, i) => { let e = rij.get(r.k);
    if (!e) { const li = el('li'); li.tabIndex = 0; li.dataset.k = r.k; e = { li, naam: el('span', 'r-naam'), bedrag: el('span', 'r-bedrag'), maat: el('span', 'r-maat'), noot: el('span', 'r-noot'), veld: {} }; li.append(e.naam, e.maat, e.bedrag, e.noot); rij.set(r.k, e); }
    if (D.regels.children[i] !== e.li) D.regels.insertBefore(e.li, D.regels.children[i] || null);
    zien.add(r.k); e.naam.textContent = r.naam; e.bedrag.textContent = r.bedrag == null ? '' : euro(r.bedrag);
    e.maat.textContent = r.k === 'rit' ? '' : r.n == null ? 'maat nog nodig' : LIJST[r.k].vast ? 'vast bedrag' : `${nl(r.n)} ${r.per === 'stuk' && r.n !== 1 ? 'stuks' : r.per} × ${euro(r.stuk)}`;
    const p = LIJST[r.k];
    e.noot.textContent = r.k === 'rit' ? '' : [r.extra ? `hoger dan ${p.hoog} cm, ${Math.round(r.extra * 100)}% erbij` : '', p.min && r.bedrag === p.min ? 'minimumbedrag' : '', r.let || ''].filter(Boolean).join('. ');
    if (r.k !== 'rit') { veld(e, r.k, 'maat', r.bron.n == null); veld(e, r.k, 'hoogte', p.vraag === 'hoogte' && r.bron.hoogte == null && r.n != null); } });
  for (const [kk, e] of rij) if (!zien.has(kk)) { e.li.remove(); rij.delete(kk); delete vul[kk]; }
  // som
  $('#somnaam').textContent = O.vast ? 'Totaal' : 'Richtprijs'; $('#sombedrag').textContent = euro(O.totaal);
  $('#somklein').textContent = `met ${euro(O.btw)} btw, ${O.dagen === .5 ? 'een halve dag' : nl(O.dagen) + (O.dagen === 1 ? ' dag' : ' dagen')} werk`;
  // goedkeuren
  const mis = O.leeg ? ['een klus in de mail'] : O.open.map(o => o.k ? VRAAG(o.k, o.wat).naam : o.wat);
  $('#waarom').textContent = fase === 'offerte' || fase === 'lezen' ? (mis.length ? 'Nog nodig: ' + mis.join(', ') + '.' : '') : '';
  D.keur.setAttribute('aria-disabled', mis.length ? 'true' : 'false');
  tekenAgenda();
}
function herlees() {
  const t = leesDom().slice(0, 4000); L = lees(t);
  for (const w of L.werk) if (vul[w.k]) { if (w.n != null) delete vul[w.k].n; if (w.hoogte != null) delete vul[w.k].hoogte; }
  if (L.naam) delete vul.naam; if (L.adres) delete vul.adres;
  tekenOfferte(); bouwStrepen();
  $('#zeg').textContent = O.leeg ? 'Geen tuinklus gevonden in de mail.' : `${O.vast ? 'Totaal' : 'Richtprijs'} ${euro(O.totaal)}.`;
}

/* ---------- agenda ---------- */
function tekenAgenda() {
  slot = fase === 'begin' || !L || O?.leeg ? (strookVast ? slot : null) : strookVast ? slot : plek(AGENDA, iso(START), L.dag || undefined);
  const basis = datum((slot || plek(AGENDA, iso(START))).dag), ma = plus(basis, -((basis.getDay() + 6) % 7)), za = plus(ma, 5);
  $('#week').textContent = 'Week ' + weeknr(ma); $('#weekdagen').textContent = ma.getMonth() === za.getMonth() ? `${ma.getDate()} tot ${za.getDate()} ${MAAND[za.getMonth()]}` : `${ma.getDate()} ${MND[ma.getMonth()]} tot ${za.getDate()} ${MND[za.getMonth()]}`;
  const r = $('#rooster'), f = document.createDocumentFragment(), zet = (e, kol, rij1, n = 1) => { e.style.gridColumn = kol; e.style.gridRow = `${rij1} / span ${n}`; f.append(e); return e; };
  for (let u = 9; u < 17; u++) zet(el('span', 'u', u), 1, u - 7);
  for (let i = 0; i < 6; i++) { const d = plus(ma, i), di = iso(d); zet(el('span', 'd', `${DAG[d.getDay()]} ${d.getDate()}`), i + 2, 1);
    for (let u = 9; u < 17; u++) zet(el('span', u === 12 ? 'c pauze' : 'c'), i + 2, u - 7);
    for (const a of AGENDA) if (a.dag === di) zet(el('span', 'b', a.naam), i + 2, a.van - 7, a.tot - a.van);
    if (slot && slot.dag === di) { const p = zet(el('span', strookVast ? 'plek vast' : 'plek'), i + 2, slot.van - 7); p.id = 'plek'; p.dataset.kol = i; if (strookIn) p.textContent = achternaam(); } }
  r.replaceChildren(f);
  const sd = slot && datum(slot.dag); $('#strooktekst').textContent = slot ? `${kort(sd)}, ${slot.van}.00 uur` : '';
  if (!strookVast) toon(D.strook, !!slot && fase !== 'begin' && fase !== 'komt' && fase !== 'envelop' && fase !== 'openen');
}
function doelStrook() {
  const p = $('#plek'), q = p.getBoundingClientRect(), cx = (q.left + q.width / 2) / k + camx, cy = (q.top + q.height / 2) / k, links = +p.dataset.kol < 3;
  D.strook.classList.toggle('links', links); D.strook.classList.toggle('rechts', !links);
  return { x: wx(cx + (links ? 70 : -70)), px: wx(cx), z: wz(cy), y: .0192, r: links ? -.045 : .04 };
}
function kalenderTekst(d) { $('#kdag').textContent = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'][d.getDay()]; $('#knr').textContent = d.getDate(); $('#kmaand').textContent = MAAND[d.getMonth()]; }

/* ---------- oplichten: regel in de offerte en woorden in de mail horen bij elkaar ---------- */
let aanK = null, vastK = null;
function licht(kk) { if (kk === aanK) return; aanK = kk; for (const e of document.querySelectorAll('.aan')) e.classList.remove('aan'); if (kk) for (const e of document.querySelectorAll(`[data-k="${CSS.escape(kk)}"]`)) e.classList.add('aan'); }
const raakK = e => e.target.closest?.('[data-k]')?.dataset.k || null;
for (const zone of [D.offerte, D.strook]) {
  zone.addEventListener('pointerover', e => { const kk = raakK(e); if (kk) licht(kk); else licht(vastK); });
  zone.addEventListener('pointerleave', () => licht(vastK));
  zone.addEventListener('focusin', e => { const kk = raakK(e); if (kk) licht(kk); });
  zone.addEventListener('focusout', () => licht(vastK));
  zone.addEventListener('click', e => { const kk = raakK(e); if (e.target.closest('input,button')) return; vastK = kk && kk !== vastK ? kk : null; licht(vastK); });
}
const stukBij = (x, y) => { const b = D.rol.getBoundingClientRect(), px = (x - b.left) / k + D.rol.scrollLeft, py = (y - b.top) / k + D.rol.scrollTop; return stukken.find(s => px >= s.x - 2 && px <= s.x + s.w + 2 && py >= s.y && py <= s.y + s.h)?.k || null; };
D.mail.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') licht(stukBij(e.clientX, e.clientY) || vastK); });
D.mail.addEventListener('pointerleave', () => licht(vastK));
D.mail.addEventListener('click', e => { vastK = stukBij(e.clientX, e.clientY); licht(vastK); });
document.addEventListener('selectionchange', () => { const s = getSelection(); if (!s.rangeCount || !D.mail.contains(s.anchorNode) || document.activeElement !== D.mail) return; const q = s.getRangeAt(0).getClientRects()[0]; if (q) { vastK = stukBij(q.left + 1, q.top + q.height / 2); licht(vastK); } });
D.mail.addEventListener('input', () => { if (fase === 'offerte') herlees(); });

/* ---------- de stappen ---------- */
async function binnen() {
  const r = ++ronde, e = T.envelop.G, b = T.brief.G; fase = 'komt'; rust(); e.visible = true; T.envelop.klep(0);
  const x1 = e.position.x, z1 = e.position.z, x0 = wx(camx - P.env[2] - 60);
  tw(1.1, u => T.licht(.12 + .88 * u), uit);
  await tw(1.1, u => { e.position.set(lerp(x0, x1, u), 0, z1 - (1 - u) * .12); e.rotation.y = (1 - u) * .42; b.position.set(e.position.x, .004, e.position.z); b.rotation.y = e.rotation.y; }, uit);
  if (r !== ronde) return; fase = 'envelop'; toon(D.open); toon(D.wenk);
}
async function openen() {
  if (fase !== 'envelop') return; fase = 'openen'; const r = ronde, e = T.envelop, b = T.brief; toon(D.open, false); toon(D.wenk, false); klank('papier');
  $('#leeg').textContent = 'De mail wordt gelezen.'; D.mail.textContent = MAILS[mailNr].t; leesDom(); await document.fonts.ready; tekenBrief();
  await tw(.45, u => e.klep(u));
  const z0 = e.G.position.z, z1 = z0 - (e.h / 2 + b.h / 6 + .03);
  await tw(.5, u => { b.G.position.z = lerp(z0, z1, u); b.G.position.y = .004 + .02 * u; });
  const ex = e.G.position.x, x0 = b.G.position.x, tx = wx(P.brief[0] + P.brief[2] / 2), tz = wz(P.brief[1] + P.brief[3] / 2);
  tw(.7, u => { e.G.position.x = lerp(ex, wx(camx - P.env[2] - 60), u); e.G.rotation.y = -u * .3; }, in_).then(() => { e.G.visible = false; });
  await tw(.45, u => b.G.position.set(lerp(x0, tx, u), .024 * (1 - u), lerp(z1, tz, u)));
  klank('papier'); await tw(.42, u => b.vouw(1, 1 - u)); await tw(.42, u => b.vouw(1 - u, 0)); if (r !== ronde) return;
  D.brief.classList.remove('stil'); D.brief.inert = false; await vervaag(D.brief, 0, 1, .18); D.brief.style.opacity = ''; wisBrief();
  fase = 'lezen'; L = lees(leesDom()); vul = {}; bouwStrepen(); await Promise.all([onderstreep(), inkt()]); if (r !== ronde) return;
  fase = 'offerte'; tekenOfferte(); toon(D.keuze); if (!kalm) vervaag(D.keuze, 0, 1, .3); if (smal) naar(1);
}
// de gevonden woorden lopen naar de offerte, regel voor regel
async function inkt() {
  tekenOfferte(); const delen = [$('#voor'), ...D.regels.children, $('#som'), $('#voet')]; for (const e of delen) e.style.opacity = 0;
  toon(D.strook, false);
  const alles = Promise.all(stukken.map(s => s.gedaan)); let na = 0;
  await Promise.all(delen.map(async e => { const kk = e.dataset?.k || (e.id === 'voor' ? 'naam' : null), bron = kk && stukken.filter(s => s.k === kk).at(-1);
    if (bron) await bron.gedaan; else { const i = na++; await alles; await wacht(i * .12); }
    if (bron && !smal && !kalm) { const a = bron.s.getBoundingClientRect(), b = e.getBoundingClientRect(), v = el('span', 'vlieg', dom.t.slice(bron.van).split(/\n/)[0].slice(0, Math.max(3, Math.round(bron.w / 8))));
      top.append(v); const ax = a.left / k + camx, ay = a.top / k - 18, bx = b.left / k + camx + 8, by = b.top / k + 6;
      await tw(.42, u => { v.style.transform = `translate(${lerp(ax, bx, u)}px,${lerp(ay, by, u) - Math.sin(u * PI) * 26}px)`; v.style.opacity = u < .75 ? 1 : (1 - u) * 4; }); v.remove(); }
    await vervaag(e, 0, 1, .22); e.style.opacity = ''; }));
  toon(D.strook, !!slot); if (slot && !kalm) await vervaag(D.strook, 0, 1, .25); D.strook.style.opacity = '';
}

async function keur() {
  if (fase !== 'offerte') return;
  if (D.keur.getAttribute('aria-disabled') === 'true') { const eerste = D.offerte.querySelector('.vraag:not(.ok) input') || D.mail; eerste.focus(); return; }
  fase = 'stempel'; const r = ronde, s = T.stempel, a = s.position.clone(), mx = wx(P.merk[0]), mz = wz(P.merk[1]);
  D.mail.contentEditable = 'false'; for (const i of D.offerte.querySelectorAll('input')) { i.dispatchEvent(new Event('change')); i.disabled = true; } $('#lijstknop').setAttribute('aria-disabled', 'true'); toon(D.keuze, false); $('#waarom').textContent = ''; licht(vastK = null);
  $('#merkdag').textContent = 'Takwerk, ' + kort(vandaag); if (smal) await naar(1);
  vervaag(D.keur, 1, 0, .25).then(() => toon(D.keur, false)); T.boven(s, true);
  await tw(.25, u => { s.position.y = .03 + .22 * u; }, uit);
  await tw(.5, u => { s.position.x = lerp(a.x, mx, u); s.position.z = lerp(a.z, mz, u); s.rotation.y = .12 * u; });
  await tw(.13, u => { s.position.y = lerp(.25, .0022, u); }, in_); toon(D.merk); klank('stempel'); await wacht(.18);
  await tw(.28, u => { s.position.y = lerp(.0022, .25, u); }, uit);
  await tw(.5, u => { s.position.x = lerp(mx, a.x, u); s.position.z = lerp(mz, a.z, u); s.rotation.y = .12 * (1 - u); });
  await tw(.2, u => { s.position.y = lerp(.25, .03, u); }, in_); T.boven(s, false); if (r !== ronde) return;
  // strook scheurt af en gaat naar de agenda
  const st = T.offerte.strook, p0 = st.position.clone(); T.boven(st, true); T.offerte.rand.material.opacity = .5; klank('scheur');
  await tw(.32, u => { st.position.set(p0.x + .014 * u, .05 * u, p0.z + .016 * u); st.rotation.y = -.1 * u; }, uit);
  if (smal) await naar(2);
  const p1 = st.position.clone(), d = doelStrook();
  await tw(.8, u => { st.position.set(lerp(p1.x, d.x, u), lerp(p1.y, d.y, u) + .16 * Math.sin(u * PI), lerp(p1.z, d.z, u)); st.rotation.y = lerp(-.1, d.r, u); });
  const pn = T.punaise; pn.visible = true; T.boven(pn, true); await tw(.2, u => pn.position.set(d.px, lerp(.35, d.y + .0022, u), d.z), in_); klank('tik');
  strookVast = true; $('#plek')?.classList.add('vast'); if (r !== ronde) return;
  // de strook krimpt in het vak en wordt een afspraak, zodat de andere namen leesbaar blijven
  await wacht(.9); if (r !== ronde) return; const kx = $('#plek').getBoundingClientRect().width / k / 168;
  await tw(.45, u => { const q = lerp(1, kx, u); st.scale.set(q, 1, q); st.position.x = lerp(d.x, d.px, u); st.rotation.y = d.r * (1 - u); pn.position.y = lerp(d.y + .0022, .2, u); D.strook.style.opacity = Math.max(0, 1 - u * 2.5); });
  strookIn = true; st.visible = false; pn.visible = false; toon(D.strook, false); D.strook.style.opacity = ''; $('#plek').textContent = achternaam(); vuil = true;
  // kaartje in het bakje
  const c = T.kaart.G, kr = P.kaart, xt = wx(kr[0] + kr[2] / 2), zt = wz(kr[1] + kr[3] / 2), xs = wx(camx + Dw + kr[2]);
  $('#kw-dag').textContent = 'Verstuurd op ' + kort(vandaag); $('#kw-naam').textContent = naamKlant(); $('#kw-bedrag').textContent = euro(O.totaal); D.kaart.dataset.stand = 'wacht';
  c.visible = true; toon(D.kaart); $('#baktekst').style.opacity = 0; klank('papier');
  await tw(.65, u => { c.position.set(lerp(xs, xt, u), .012 + .04 * (1 - u), zt); c.rotation.y = -.3 * (1 - u); }, uit);
  fase = 'wacht'; $('#zeg').textContent = 'Goedgekeurd. De afspraak staat in de agenda.'; await wacht(1.1); if (r !== ronde) return;
  await sprong();
}
const achternaam = () => { const d = naamKlant().split(/\s+/), a = d.slice(1).join(' ') || d[0]; return a[0].toUpperCase() + a.slice(1); };
const naamKlant = () => L?.naam?.tekst || vul.naam || 'de klant';
// vijf dagen verder: de lamp gaat uit en weer aan, de scheurkalender verliest vijf blaadjes
async function sprong() {
  const r = ronde, c = T.kaart.G, kal = T.kalender.position; $('#ks-tekst').textContent = keer ? 'Weer vijf dagen later' : 'Vijf dagen later'; D.kaart.dataset.stand = 'sprong';
  await tw(.6, u => T.licht(1 - .88 * u));
  for (let i = 0; i < 5; i++) { const g = new THREE.Group(), m = T.pagina(); g.add(m); m.position.z = .088; g.position.set(kal.x, .052, kal.z - .072); T.S.add(g); T.boven(g, true);
    vandaag = plus(vandaag, 1); kalenderTekst(vandaag); klank('tik');
    await tw(.24, u => { g.rotation.x = -u * 1.5; g.position.y = .052 + .2 * u; g.position.z = kal.z - .072 - .5 * u * u; m.material.opacity = 1 - u * u; }, recht);
    T.boven(g, false); g.removeFromParent(); m.geometry.dispose(); m.material.dispose(); if (r !== ronde) return; }
  await tw(.7, u => T.licht(.12 + .88 * u)); if (r !== ronde) return;
  $('#kv-dag').textContent = `${kort(vandaag)}, ${keer ? 'weer ' : ''}vijf dagen later`; D.kaart.dataset.stand = 'vraag';
  await tw(.6, u => { c.position.y = lerp(.012, .045, u); }, veer);
  fase = 'opvolg'; $('#zeg').textContent = 'Vijf dagen later. Nog niets gehoord, herinnering sturen?';
  if (document.activeElement === document.body) $('#herinner').focus({ preventScroll: true });
}
async function herinner() {
  if (fase !== 'opvolg') return; fase = 'wacht'; const r = ronde, c = T.kaart.G; keer++; D.kaart.dataset.stand = 'gestuurd'; klank('papier');
  await tw(.4, u => { c.position.y = lerp(.045, .012, u); }); await wacht(1.2); if (r !== ronde) return; await sprong();
  if (r === ronde) $('#herinner').focus({ preventScroll: true });
}
async function antwoord() {
  if (fase !== 'opvolg') return; fase = 'weg'; const r = ronde, c = T.kaart.G, x0 = c.position.x, x1 = wx(camx + Dw + P.kaart[2]); klank('papier');
  await tw(.6, u => { c.position.x = lerp(x0, x1, u); c.position.y = .045 + .05 * Math.sin(u * PI); c.rotation.y = -.5 * u; }, in_); if (r !== ronde) return;
  c.visible = false; toon(D.kaart, false); fase = 'klaar';
  $('#baktekst').hidden = true; $('#klaar').hidden = false; $('#klaartekst').textContent = `${naamKlant().split(' ')[0]} heeft geantwoord. De afspraak staat.`;
  vervaag($('#klaar'), 0, 1, .3); $('#nieuw').focus({ preventScroll: true }); $('#zeg').textContent = $('#klaartekst').textContent;
}
async function opnieuw() {
  if (fase !== 'klaar') return; const r = ++ronde; fase = 'begin';
  await Promise.all([vervaag(D.brief, 1, 0, .3), vervaag(D.offerte, 1, 0, .3), vervaag(D.strook, 1, 0, .3), vervaag(D.bak, 1, 0, .3)]); if (r !== ronde) return;
  mailNr = (mailNr + 1) % MAILS.length; L = null; O = null; vul = {}; slot = null; strookVast = strookIn = false; T.offerte.strook.visible = true; T.offerte.strook.scale.setScalar(1); keer = 0; vandaag = START; kalenderTekst(vandaag);
  D.brief.classList.add('stil'); D.brief.inert = true; D.brief.style.opacity = ''; D.mail.contentEditable = 'plaintext-only'; if (D.mail.contentEditable !== 'plaintext-only') D.mail.contentEditable = 'true';
  D.laag.replaceChildren(); stukken = []; rij.clear(); D.regels.replaceChildren(); for (const n of ['naam', 'adres']) delete kopVeld[n]; $('#voor').replaceChildren();
  $('#leeg').hidden = false; $('#leeg').textContent = 'Nog leeg. Open eerst de mail.'; $('#snapniet').hidden = true; D.regels.hidden = true; $('#som').hidden = true; $('#voet').hidden = true; toon(D.merk, false); toon(D.keur); toon(D.strook, false); D.strook.className = 'weg';
  $('#baktekst').hidden = false; $('#baktekst').style.opacity = ''; $('#klaar').hidden = true; $('#lijstknop').setAttribute('aria-disabled', 'false');
  T.boven(T.offerte.strook, false); T.boven(T.punaise, false); T.offerte.rand.material.opacity = 0; kiesKnoppen();
  tekenAgenda(); rust(); if (smal) await naar(0);
  vervaag(D.offerte, 0, 1, .3).then(() => { D.offerte.style.opacity = ''; }); vervaag(D.bak, 0, 1, .3).then(() => { D.bak.style.opacity = ''; });
  await binnen(); if (r === ronde - 0 && fase === 'envelop') D.open.focus({ preventScroll: true });
}

/* ---------- andere mail kiezen ---------- */
function kiesKnoppen() { for (const b of D.keuze.querySelectorAll('button')) b.setAttribute('aria-pressed', +b.dataset.m === mailNr); }
MAILS.forEach((m, i) => { const b = el('button', null, m.naam); b.type = 'button'; b.dataset.m = i; D.keuze.append(b); });
D.keuze.addEventListener('click', async e => { const b = e.target.closest('button'); if (!b || fase !== 'offerte' || +b.dataset.m === mailNr && leesDom() === MAILS[mailNr].t) return;
  mailNr = +b.dataset.m; kiesKnoppen(); await vervaag(D.rol, 1, 0, .15); D.mail.textContent = MAILS[mailNr].t; vul = {}; vastK = null; licht(null); herlees(); await vervaag(D.rol, 0, 1, .2); D.rol.style.opacity = ''; });
kiesKnoppen();

/* ---------- prijslijst ---------- */
const PRIJSRIJ = [...Object.entries(LIJST).map(([kk, p]) => [kk, p.naam, 'per ' + p.per]), ['rit', VOORRIJ.naam, 'per klus']];
const alsEuro = c => (c / 100).toLocaleString('nl-NL', { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: false });
for (const [kk, naam, per] of PRIJSRIJ) { const li = el('li'), lab = el('label', null, naam), inp = el('input'); lab.append(el('small', null, per)); lab.htmlFor = inp.id = 'p-' + kk; inp.type = 'text'; inp.inputMode = 'decimal'; inp.autocomplete = 'off'; inp.maxLength = 9; inp.dataset.p = kk; inp.value = alsEuro(prijsVan(kk)); li.append(lab, el('span', null, '€'), inp); $('#prijzen').append(li); }
$('#prijzen').addEventListener('input', e => { const i = e.target, s = i.value.trim().replace(/^€\s*/, ''), goed = /^\d{1,4}([.,]\d{1,2})?$/.test(s), c = goed ? Math.round(parseFloat(s.replace(',', '.')) * 100) : 0;
  if (goedePrijs(c)) { zetPrijs(i.dataset.p, c); i.setAttribute('aria-invalid', 'false'); bewaar(); tekenOfferte(); } else i.setAttribute('aria-invalid', 'true');
  $('#prijsfout').textContent = $('#prijzen [aria-invalid=true]') ? 'Vul een bedrag in, bijvoorbeeld 6,50. Tot die tijd geldt de oude prijs.' : ''; });
$('#prijzen').addEventListener('focusout', e => { const i = e.target; if (i.dataset?.p && i.getAttribute('aria-invalid') !== 'true') i.value = alsEuro(prijsVan(i.dataset.p)); });
$('#terug').addEventListener('click', () => { for (const kk of Object.keys(STD)) zetPrijs(kk, STD[kk]); for (const i of document.querySelectorAll('#prijzen input')) { i.value = alsEuro(prijsVan(i.dataset.p)); i.setAttribute('aria-invalid', 'false'); } $('#prijsfout').textContent = 'De standaardprijzen staan er weer.'; bewaar(); tekenOfferte(); });
let lijstBezig = false;
async function lijst(open) {
  if (lijstBezig || open === prijsOpen > 0 || open && $('#lijstknop').getAttribute('aria-disabled') === 'true') return; lijstBezig = true;
  $('#lijstknop').setAttribute('aria-expanded', open); if (smal) P.prijs[0] = camx + 16;
  if (open) { toon(D.prijs); klank('papier'); $('#prijsfout').textContent = ''; }
  const a = prijsOpen, b = open ? 1 : 0; await tw(.5, u => { prijsOpen = lerp(a, b, u); prijsPlek(prijsOpen); }, open ? uit : inuit); prijsOpen = b; prijsPlek(b);
  if (open) $('#prijzen input').focus({ preventScroll: true }); else { toon(D.prijs, false); $('#lijstknop').focus({ preventScroll: true }); }
  lijstBezig = false;
}
$('#lijstknop').addEventListener('click', () => lijst(!(prijsOpen > 0)));
$('#dicht').addEventListener('click', () => lijst(false));
addEventListener('keydown', e => { if (e.key === 'Escape' && prijsOpen > 0) lijst(false); });

/* ---------- telefoon: naar een andere plek op de tafel ---------- */
function naar(s) { if (!smal || s === plaats) return Promise.resolve(); if (prijsOpen > 0) lijst(false); const a = camx, b = s * (W + 40); plaats = s; for (const q of document.querySelectorAll('#stap button')) q.setAttribute('aria-pressed', +q.dataset.s === s); return tw(.55, u => { camx = lerp(a, b, u); }); }
$('#stap').addEventListener('click', e => { const b = e.target.closest('button'); if (b) naar(+b.dataset.s); });

D.open.addEventListener('click', openen); D.keur.addEventListener('click', keur); $('#herinner').addEventListener('click', herinner); $('#antwoord').addEventListener('click', antwoord); $('#nieuw').addEventListener('click', opnieuw);

/* ---------- start ---------- */
$('#vandaag').textContent = `${START.getDate()} ${MAAND[START.getMonth()]} ${START.getFullYear()}`; kalenderTekst(START);
indeling(); tekenAgenda(); T.licht(.12);
addEventListener('resize', () => { indeling(); if (L && fase !== 'begin') { bouwStrepen(); } });
if (test) {
  // alleen voor het nakijken: zelf beelden vooruit stappen
  const adem = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });
  window.__t = { T, D, stap: async (n = 1, dt = 1 / 60) => { for (let i = 0; i < n; i++) { tik(dt); await adem(); await adem(); } return fase; }, tot: async (f, max = 4000) => { let n = 0; while (fase !== f && n++ < max) { tik(1 / 60); await adem(); await adem(); } return n; }, get fase() { return fase; }, get O() { return O; }, get vul() { return vul; }, get P() { return P; }, get lopend() { return lopend.size; }, teken: () => { vuil = true; tik(0); } };
  binnen();
} else {
  let vorige = 0; const lus = nu => { const dt = Math.min(.05, (nu - vorige) / 1000 || .016); vorige = nu; tik(dt); requestAnimationFrame(lus); };
  document.fonts.ready.then(() => { binnen(); requestAnimationFrame(lus); });
}
