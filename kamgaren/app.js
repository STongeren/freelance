// Kamgaren: de film afspelen en spoelen, de keuzes en de afspraak. Rekenen doet prijs.js, het beeld film.js.
import * as THREE from 'three';
import * as P from './prijs.js';
import { maakFilm, DUUR } from './film.js';
import { staal } from './weefsel.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const kalm = matchMedia('(prefers-reduced-motion:reduce)').matches, TEST = location.hash.startsWith('#test');
const smal = () => innerWidth <= 760, sat = x => Math.min(1, Math.max(0, x));

/* ---------- beeld ---------- */
const toneel = $('#toneel'), R = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: TEST });
R.setPixelRatio(Math.min(devicePixelRatio, smal() ? 1.5 : 1.75)); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap;
toneel.append(R.domElement); R.domElement.setAttribute('aria-hidden', 'true');
const W = maakFilm(R, { smal: smal(), bin: await (await fetch('./pak.bin')).arrayBuffer() }); W.snel = kalm;

/* ---------- staat ---------- */
const keuze = { ...P.BEGIN };
let t = kalm ? DUUR : 0, modus = 'film', speelt = !kalm, sleept = false, wachtTot = 0, paneel = 'opties', dag = '', tijd = '', terugTimer = 0;
const nu = new Date(), VANDAAG = `${nu.getFullYear()}-${String(nu.getMonth() + 1).padStart(2, '0')}-${String(nu.getDate()).padStart(2, '0')}`;

/* ---------- geluid: alleen een korte tik bij een keuze, en standaard uit ---------- */
let ac, geluid = false;
function tik2(f = 1500, d = .05, v = .05) { if (!geluid) return; try { ac ??= new AudioContext(); if (ac.state === 'suspended') ac.resume(); const n = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(f * .55, n + d); g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.0001, n + d); o.connect(g).connect(ac.destination); o.start(n); o.stop(n + d + .02); } catch { } }
$('#geluid').onclick = e => { geluid = !geluid; e.currentTarget.setAttribute('aria-pressed', geluid); e.currentTarget.textContent = geluid ? 'Geluid aan' : 'Geluid uit'; tik2(); };

/* ---------- de draad ---------- */
const draad = $('#draad'), svg = draad.querySelector('svg'), pVast = svg.querySelector('.vast'), pLos = svg.querySelector('.los'), gNaald = svg.querySelector('.naald');
const TEKST = [[0, 'De stof rolt uit'], [W.MOMENT.krijt, 'Krijt tekent het patroon'], [W.MOMENT.knip, 'De schaar knipt'], [W.MOMENT.vlucht, 'De delen gaan naar de paspop'], [W.MOMENT.rijg, 'Rijgen met naald en draad'], [W.MOMENT.knoop, 'Knopen erop'], [W.MOMENT.klaar, 'Jouw colbert']];
let draadB = 0, laatsteX = -1, laatsteTekst = '';
function tekenDraad() {
  const b = draad.clientWidth; if (!b) return; const x = Math.round((t / DUUR) * (b - 34) * 2) / 2; if (x === laatsteX && b === draadB) return; laatsteX = x; draadB = b;
  pVast.setAttribute('d', `M0 24H${Math.max(0, x - 3)}`); gNaald.setAttribute('transform', `translate(${x} 0)`);
  let d = `M${x + 27} 9.6C${x + 44} 2 ${x + 52} 25 ${x + 74} 24`; for (let q = x + 86; q < b; q += 12) d += `L${q} ${(24 + 2.6 * Math.sin((q - x) / 30) * Math.min(1, (b - q) / 40)).toFixed(1)}`; if (x + 74 < b) d += `L${b} 24`; pLos.setAttribute('d', x + 74 < b ? d : `M${x + 27} 9.6L${Math.max(b, x + 28)} 14`);
  draad.setAttribute('aria-valuenow', t.toFixed(1)); let zin = TEKST[0][1]; for (const [m, z] of TEKST) if (t >= m) zin = z;
  if (zin !== laatsteTekst) { laatsteTekst = zin; $('#bijschrift b').textContent = zin; draad.setAttribute('aria-valuetext', zin); }
  $('#bijschrift span').style.opacity = t > .4 && t < 5 && modus === 'film' ? 1 : 0;
}

/* ---------- film en paskamer ---------- */
function zetModus(m) {
  if (m === modus) return; modus = m; document.body.classList.toggle('kiest', m === 'kies'); $('#kies').classList.toggle('weg', m !== 'kies'); $('#kies').inert = m !== 'kies'; $('#sla').textContent = m === 'kies' ? 'Film opnieuw' : 'Overslaan';
  if (m === 'kies') { W.ui = 1; W.toon('heel'); } else { toonPaneel('opties', false); W.toon('heel', true); W.cfg.open = W.cfg.openDoel = 0; clearTimeout(terugTimer); }
}
function naarT(x) { t = Math.max(0, Math.min(DUUR, x)); W.zet(t); zetModus(t >= DUUR ? 'kies' : 'film'); wek(); }
function sprong(x, daarna) { // zwart ertussen in plaats van door de film heen te razen
  if (kalm || TEST) { naarT(x); daarna?.(); return; }
  toneel.classList.add('dim'); setTimeout(() => { naarT(x); daarna?.(); toneel.classList.remove('dim'); }, 280);
}
$('#sla').onclick = () => { if (modus === 'kies') sprong(0, () => { speelt = true; }); else sprong(DUUR); };

let last = 0, loopt = false;
function beeld(dt) {
  if (modus === 'film') { if (speelt && !sleept && performance.now() > wachtTot) t = Math.min(DUUR, t + dt); W.zet(t); if (t >= DUUR) zetModus('kies'); }
  const bezig = W.stap(dt); tekenDraad(); R.render(W.S, W.C); return bezig || (modus === 'film' && speelt);
}
let rustig = 0; const begin = performance.now();
function rondje(now) {
  loopt = false;
  if (rustig < 3) { rustig = now - begin > 2500 ? 3 : now - last < 34 ? rustig + 1 : 0; last = now; beeld(0); vraag(); return; }
  const dt = Math.min(.05, Math.max(.001, (now - last) / 1000)); last = now; if (beeld(dt) && !document.hidden) vraag(); }
function vraag() { if (!loopt && !TEST) { loopt = true; requestAnimationFrame(rondje); } }
function wek() { if (!loopt) { last = performance.now() - 16; vraag(); } }
document.addEventListener('visibilitychange', () => { if (!document.hidden) wek(); });
function pas() { const w = toneel.clientWidth, h = toneel.clientHeight; if (!w || !h) return; R.setSize(w, h, false); W.maat(w, h, smal()); laatsteX = -1; if (TEST) beeld(0); else wek(); }
new ResizeObserver(pas).observe(toneel);

/* spoelen: de naald slepen, scrollen, pijltjes, of over het beeld vegen */
function spoel(naar) { speelt = true; naarT(naar); }
draad.addEventListener('pointerdown', e => { draad.setPointerCapture(e.pointerId); sleept = true; const r = draad.getBoundingClientRect(), f = x => spoel(sat((x - r.left - 14) / (r.width - 34)) * DUUR); f(e.clientX); draad.onpointermove = v => f(v.clientX); });
for (const n of ['pointerup', 'pointercancel']) draad.addEventListener(n, () => { sleept = false; draad.onpointermove = null; wek(); });
draad.addEventListener('keydown', e => { const d = { ArrowRight: .5, ArrowUp: .5, ArrowLeft: -.5, ArrowDown: -.5, PageUp: 2, PageDown: -2 }[e.key]; if (d) { e.preventDefault(); wachtTot = performance.now() + 1500; spoel(t + d); } else if (e.key === 'Home') { e.preventDefault(); spoel(0); } else if (e.key === 'End') { e.preventDefault(); spoel(DUUR); } });
addEventListener('wheel', e => { if (modus !== 'film' || e.ctrlKey) return; wachtTot = performance.now() + 900; spoel(Math.min(DUUR - .02, t + e.deltaY * (e.deltaMode ? .12 : .004))); }, { passive: true });
{ const c = R.domElement; let x0 = 0, vast = false;
  c.addEventListener('pointerdown', e => { vast = true; x0 = e.clientX; c.setPointerCapture(e.pointerId); if (modus === 'film') sleept = true; });
  c.addEventListener('pointermove', e => { if (!vast) return; const dx = e.clientX - x0; x0 = e.clientX; if (modus === 'film') spoel(Math.min(DUUR - .02, t + dx / c.clientWidth * DUUR * .7)); else if (paneel === 'opties') { W.draai(-dx * .007); clearTimeout(terugTimer); wek(); } });
  for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, () => { vast = false; sleept = false; wek(); }); }

/* ---------- keuzes ---------- */
const ICOON = { inkeping: '<path d="M9 28 17 6l-7 1-4 6 5 2-4 4z"/><path d="M21 28 13 6"/>', punt: '<path d="M9 28 17 6l-6 2-7-1 6 8z"/><path d="M21 28 13 6"/>' };
const KIJK = { stof: 'stof', voering: 'voering', knoop: 'knoop', revers: 'revers' };
$('#rijen').innerHTML = Object.keys(P.SOORT).map(s => `<div class="rij" data-soort="${s}"><div class="kop"><h2 id="k-${s}">${P.WOORD[s]}</h2><span class="wat"></span><span class="plus"></span></div><div class="stalen" role="group" aria-labelledby="k-${s}">${P.SOORT[s].map(x => `<button type="button" class="staal" data-id="${x.id}" aria-label="${x.naam}${x.tint ? ', ' + x.tint : ''}, ${P.toeslag(x.plus)}" title="${x.naam}">${s === 'revers' ? `<svg viewBox="0 0 30 34">${ICOON[x.id]}</svg>` : ''}</button>`).join('')}</div></div>`).join('');
for (const b of $$('.rij[data-soort=stof] .staal')) b.style.backgroundImage = `url(${staal(W.stofTex(b.dataset.id).doek, 96)})`;
for (const b of $$('.rij[data-soort=knoop] .staal')) b.style.backgroundImage = `url(${W.knoopDoek(b.dataset.id, 96).toDataURL()})`;
for (const b of $$('.rij[data-soort=voering] .staal')) { const k = P.vind('voering', b.dataset.id).kleur; b.style.backgroundImage = `radial-gradient(circle at 34% 30%,#ffffff55,#ffffff00 46%),linear-gradient(135deg,${k},${k} 55%,#00000055)`; b.style.backgroundColor = k; }

const rollen = new WeakMap();
function rol(el, cent) { // het bedrag loopt kort door naar de nieuwe stand
  const r = rollen.get(el) || { nu: cent, id: 0 }; rollen.set(el, r); cancelAnimationFrame(r.id);
  if (kalm || TEST || r.nu === cent) { r.nu = cent; el.textContent = P.euro(cent); return; }
  const van = r.nu, t0 = performance.now(), loop = n => { const u = Math.min(1, (n - t0) / 420), e = 1 - (1 - u) ** 3; r.nu = u >= 1 ? cent : Math.round((van + (cent - van) * e) / 100) * 100; el.textContent = P.euro(r.nu); if (u < 1) r.id = requestAnimationFrame(loop); };
  r.id = requestAnimationFrame(loop);
}
function toonKeuze() {
  for (const s in P.SOORT) { const x = P.vind(s, keuze[s]), rij = $(`.rij[data-soort=${s}]`); rij.querySelector('.wat').textContent = x.tint ? `${x.naam}, ${x.tint}` : x.naam; rij.querySelector('.plus').textContent = P.toeslag(x.plus); for (const b of rij.querySelectorAll('.staal')) b.setAttribute('aria-pressed', b.dataset.id === x.id); }
  const p = P.prijs(keuze); rol($('#prijs'), p.totaal); $('#prijsUit').textContent = `${P.euro(p.totaal)} voor colbert en pantalon, drie pasbeurten inbegrepen`;
}
$('#prijsUit').style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)';
$('.som').insertAdjacentHTML('beforeend', '<p aria-hidden="true">colbert en pantalon,<br>drie pasbeurten inbegrepen</p>');
function kies(soort, id, direct = false) {
  const x = P.vind(soort, id); if (!x) return; const zelfde = keuze[soort] === id; keuze[soort] = id; toonKeuze();
  if (!direct) { W.toon(KIJK[soort]); clearTimeout(terugTimer); terugTimer = setTimeout(() => { if (paneel === 'opties' && modus === 'kies') { W.toon('heel'); wek(); } }, soort === 'voering' ? 4600 : soort === 'stof' ? 0 : 3400); }
  if (!zelfde || direct) { if (soort === 'stof') W.kiesStof(id, direct); if (soort === 'voering') W.kiesVoering(x.kleur, direct); if (soort === 'knoop') W.kiesKnoop(id, direct); if (soort === 'revers') W.kiesRevers(id === 'punt', direct); tik2(soort === 'knoop' ? 2100 : 1500); }
  wek();
}
$('#rijen').addEventListener('click', e => { const b = e.target.closest('.staal'); if (b) kies(b.closest('.rij').dataset.soort, b.dataset.id); });

/* ---------- afspraak ---------- */
function toonPaneel(naam, focus = true) {
  paneel = naam; for (const n of ['opties', 'afspraak', 'klaar']) $('#' + n).hidden = n !== naam; clearTimeout(terugTimer);
  if (modus === 'kies') W.toon(naam === 'opties' ? 'heel' : 'etiket');
  if (focus) $('#' + naam + ' h1').focus({ preventScroll: true }); wek();
}
function vulDagen() {
  const lijst = P.dagen(VANDAAG, 8); if (!lijst.includes(dag)) dag = lijst[0];
  $('#dagen').innerHTML = lijst.map(d => `<button type="button" data-d="${d}" aria-pressed="${d === dag}" aria-label="${P.dagNaam(d, true)}">${P.dagNaam(d)}</button>`).join('');
  const uren = P.tijden(dag); if (!uren.some(u => u.tijd === tijd && u.vrij)) tijd = '';
  $('#tijden').innerHTML = uren.map(u => `<button type="button" data-t="${u.tijd}" aria-pressed="${u.tijd === tijd}" aria-disabled="${!u.vrij}" aria-label="${u.tijd}${u.vrij ? '' : ', bezet'}">${u.tijd}</button>`).join('');
}
$('#dagen').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; dag = b.dataset.d; vulDagen(); $('#fout').textContent = ''; $(`#dagen [data-d="${dag}"]`).focus(); tik2(); });
$('#tijden').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.getAttribute('aria-disabled') === 'true') { $('#fout').textContent = 'Deze tijd is al bezet. Kies een andere.'; return; } tijd = b.dataset.t; vulDagen(); $('#fout').textContent = ''; $(`#tijden [data-t="${tijd}"]`).focus(); tik2(); });
$('#fNaam').addEventListener('input', e => { W.naam(P.etiket(e.target.value)); if ($('#fout').textContent.includes('naam')) $('#fout').textContent = ''; wek(); });
$('#naarAfspraak').onclick = () => { vulDagen(); toonPaneel('afspraak'); };
$('#afspraak').addEventListener('submit', e => {
  e.preventDefault(); const naam = $('#fNaam').value, f = P.controle({ naam, dag, tijd }, VANDAAG); $('#fout').textContent = f;
  if (f) { (f.includes('naam') ? $('#fNaam') : f.includes('dag') ? $('#dagen button') : $('#tijden button:not([aria-disabled=true])'))?.focus(); return; }
  const net = P.etiket(naam); W.naam(net); $('#t3').textContent = `Tot ${P.dagNaam(dag, true).split(' ')[0]}, ${net.split(' ')[0]}.`;
  $('#klaarWaar').textContent = `${P.dagNaam(dag, true)} om ${tijd} uur, Tuinstraat 14 in Tilburg. Je naam staat in het etiket.`;
  $('#klaarWat').textContent = `${P.zin(keuze)}. ${P.euro(P.prijs(keuze).totaal)}.`; tik2(900, .12); toonPaneel('klaar');
});
for (const b of $$('[data-terug]')) b.onclick = () => { toonPaneel('opties', false); $('#naarAfspraak').focus({ preventScroll: true }); };

/* ---------- start ---------- */
toonKeuze(); pas();
W.zet(t); W.warm(P.KNOOP.map(k => k.id), P.STOF.map(x => x.id)); last = performance.now();
if (kalm) { W.zet(DUUR); zetModus('kies'); W.toon('heel', true); }
document.fonts?.ready.then(() => { W.herteken(); wek(); });
if (TEST) { window.__k = { W, R, THREE, P, keuze, beeld, naarT, kies, toonPaneel, get t() { return t; }, get modus() { return modus; } }; import('./proef.js'); } else vraag();
