// Rietoog: het boeken (gewone HTML-knoppen) en het beeld ernaast. Rekenen doet boeken.js.
import * as THREE from 'three';
import * as B from './boeken.js';
import { VANDAAG, overzicht, laad, bewaar } from './gegevens.js';
import { maakWereld } from './wereld.js';
import { maakEigenaar, kort, lang, maandNaam } from './eigenaar.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const kalm = matchMedia('(prefers-reduced-motion:reduce)').matches, TEST = location.hash === '#test';
const smal = () => innerWidth <= 760;

/* ---------- beeld ---------- */
const toneel = $('#toneel'), R = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
R.setPixelRatio(Math.min(devicePixelRatio, smal() ? 1.5 : 2)); R.toneMapping = THREE.ACESFilmicToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
toneel.append(R.domElement); R.domElement.setAttribute('aria-hidden', 'true');
const W = maakWereld(R, { klein: smal(), kalm });
function pas() { const w = toneel.clientWidth, h = toneel.clientHeight; if (!w || !h) return; R.setSize(w, h, false); W.maat(w, h, smal() ? 0 : .055); wek(); }
/* tekenen stopt als er niets beweegt, als het tabblad weg is, en na een halve minuut zonder aanraking */
let last = 0, loopt = false, wakker = performance.now();
function tik(now) {
  loopt = false; const dt = Math.min(.05, Math.max(.001, (now - last) / 1000)); last = now;
  const bezig = W.stap(dt, now - wakker > 30000); R.render(W.S, W.C);
  if ((bezig || !W.stil) && !document.hidden && !window.__hold) vraag();
}
function vraag() { if (!loopt) { loopt = true; requestAnimationFrame(tik); } }
function wek() { wakker = performance.now(); if (!loopt) { last = performance.now() - 16; vraag(); } }
for (const e of ['pointerdown', 'keydown', 'wheel', 'touchstart', 'focusin']) addEventListener(e, wek, { passive: true });
addEventListener('pointermove', e => { const r = toneel.getBoundingClientRect(); if (e.pointerType === 'mouse' && !kalm) W.muis(sat((e.clientX - r.left) / r.width) - .5, sat((e.clientY - r.top) / r.height) - .5); wek(); }, { passive: true });
document.addEventListener('visibilitychange', () => { if (!document.hidden) wek(); });
new ResizeObserver(pas).observe(toneel);
function sat(x) { return Math.min(1, Math.max(0, x)); }

/* ---------- staat ---------- */
const st = { van: '', tot: '', gasten: 2, extras: new Set(), stap: 1, maand: VANDAAG.slice(0, 7), kant: 'gast', focus: '', laatste: '' };
let O = overzicht();
const keuze = () => ({ van: st.van, tot: st.tot, gasten: st.gasten, extras: [...st.extras] });
const fout = () => B.controle(keuze(), O.bezet, VANDAAG);
const MAX = B.plus(VANDAAG, 540).slice(0, 7);
const perNacht = d => B.prijs({ van: d, tot: B.plus(d, 1), gasten: 1 }).regels[0].stuk;
const vrij = d => d >= VANDAAG && !B.bezet(d, O.bezet);
const kanTot = d => st.van && !st.tot && d > st.van && !O.bezet.some(x => B.overlapt({ van: st.van, tot: d }, x));

/* bedrag dat kort doorrolt naar de nieuwe stand */
const rollen = new WeakMap();
function rol(el, cent) {
  const r = rollen.get(el) || { nu: cent, id: 0 }; rollen.set(el, r); cancelAnimationFrame(r.id);
  const zeg = el.nextElementSibling; if (zeg) zeg.textContent = cent == null ? '' : 'Totaal ' + B.euro(cent);
  if (cent == null) { el.textContent = ''; r.nu = null; return; }
  if (kalm || r.nu == null || el.closest('[hidden]')) { r.nu = cent; el.textContent = B.euro(cent); return; }
  const van = r.nu, t0 = performance.now(), loop = t => { const u = Math.min(1, (t - t0) / 380), e = 1 - (1 - u) ** 3; r.nu = Math.round((van + (cent - van) * e) / 50) * 50; if (u >= 1) r.nu = cent; el.textContent = B.euro(r.nu); if (u < 1) r.id = requestAnimationFrame(loop); };
  r.id = requestAnimationFrame(loop);
}

/* ---------- stap 1: kalender ---------- */
function rooster() {
  const [j, m] = st.maand.split('-').map(Number), eerste = (new Date(Date.UTC(j, m - 1, 1)).getUTCDay() + 6) % 7, n = new Date(Date.UTC(j, m, 0)).getUTCDate();
  $('#mNaam').textContent = maandNaam(st.maand); $('#mTerug').disabled = st.maand <= VANDAAG.slice(0, 7); $('#mVerder').disabled = st.maand >= MAX;
  let h = '', tab = st.focus && st.focus.startsWith(st.maand) ? st.focus : st.van.startsWith(st.maand) ? st.van : '';
  const dagen = []; for (let d = 1; d <= n; d++) dagen.push(`${st.maand}-${String(d).padStart(2, '0')}`);
  if (!tab) tab = dagen.find(d => vrij(d) || kanTot(d)) || dagen[0];
  for (let i = 0; i < eerste; i++) h += '<span></span>';
  for (const d of dagen) {
    const vol = B.bezet(d, O.bezet), oud = d < VANDAAG, start = vol && !B.bezet(B.plus(d, -1), O.bezet), eind = !vol && B.bezet(B.plus(d, -1), O.bezet);
    const kan = kanTot(d) || (!oud && !vol), isVan = d === st.van, isTot = d === st.tot, inn = st.van && st.tot && d > st.van && d < st.tot;
    const kl = ['dag', oud && 'oud', vol && (start ? 'half' : 'vol'), eind && !isVan && 'eind', isVan && 'van', isTot && 'tot', inn && 'in', kan && vol && 'kan', d === VANDAAG && 'nu'].filter(Boolean).join(' ');
    const zeg = `${lang(d)}, ${isVan ? 'gekozen als aankomst' : isTot ? 'gekozen als vertrek' : oud ? 'voorbij' : vol ? (kanTot(d) ? 'bezet, vertrek op deze dag kan' : 'bezet') : `vrij, ${B.euro(perNacht(d))} per nacht`}`;
    h += `<button type="button" class="${kl}" data-d="${d}" aria-label="${zeg}" aria-disabled="${!kan}" ${isVan || isTot ? 'aria-pressed="true"' : ''} tabindex="${d === tab ? 0 : -1}"><b>${+d.slice(8)}</b><i>${perNacht(d) / 100}</i></button>`;
  }
  $('#rooster').innerHTML = h;
}
function kiesDag(d) {
  st.focus = d; $('#f1').textContent = '';
  if (kanTot(d)) st.tot = d;
  else if (d === st.van && !st.tot) st.van = '';
  else if (vrij(d)) { st.van = d; st.tot = ''; }
  else { $('#f1').textContent = d < VANDAAG ? 'Deze dag is al voorbij.' : 'Deze nacht is al bezet. Kies een vrije dag.'; return; }
  keuzeKlaar();
}
/* na elke wijziging: velden, kalender, prijs en het beeld bijwerken */
function keuzeKlaar({ stilFout = false } = {}) {
  const sz = B.seizoen(st.van || VANDAAG); if (sz === 'winter') st.extras.delete('boot');
  $('#dVan').value = st.van; $('#dTot').value = st.tot; $('#dTot').min = st.van ? B.plus(st.van, 1) : VANDAAG;
  $('#gN').textContent = st.gasten; $('#gMin').disabled = st.gasten <= 1; $('#gPlus').disabled = st.gasten >= B.HUIS.max;
  rooster(); prijs();
  const f = st.van && st.tot ? fout() : ''; if (!stilFout) $('#f1').textContent = f;
  W.zetSeizoen(sz); W.nachten(st.van && st.tot && B.nachten(st.van, st.tot) > 0 ? B.nachten(st.van, st.tot) : 0);
  for (const k in B.EXTRA) W.extra(k, st.extras.has(k));
  wek();
}
function prijs() {
  const ok = st.van && st.tot && !fout(), p = ok && B.prijs(keuze()), n = p && p.nachten;
  $('#naar2').setAttribute('aria-disabled', !ok);
  if (!ok) { $('#somUit').textContent = !st.van ? 'Kies je aankomst in de kalender.' : !st.tot ? 'Kies nu de dag van vertrek.' : 'Pas je keuze aan om de prijs te zien.'; $('#somSub').textContent = st.van && !st.tot ? `Vanaf ${B.HUIS.min[B.seizoen(st.van)]} nachten in deze periode.` : ''; rol($('#totaal1'), null); return; }
  $('#somUit').textContent = `${n} ${n === 1 ? 'nacht' : 'nachten'}, ${st.gasten} ${st.gasten === 1 ? 'gast' : 'gasten'}`;
  $('#somSub').textContent = `Met schoonmaak en toeristenbelasting${st.extras.size ? ", en je extra's" : ''}`;
  rol($('#totaal1'), p.totaal); rol($('#totaal2'), p.totaal);
  // stap 2: opbouw en extra's
  $('#regels').innerHTML = p.regels.filter(r => !r.extra).map(r => `<dt>${r.stuk ? `${r.naam} van ${B.euro(r.stuk)}` : r.naam === 'Toeristenbelasting' ? `Toeristenbelasting, ${st.gasten} ${st.gasten === 1 ? 'gast' : 'gasten'}` : r.naam}</dt><dd>${B.euro(r.bedrag)}</dd>`).join('');
  $('#som2Sub').textContent = `Waarvan ${B.euro(p.btw)} btw`;
  const winter = B.seizoen(st.van) === 'winter', PER = { gast: ' per gast', nacht: ' per nacht', keer: '' };
  for (const k in B.EXTRA) { const x = B.EXTRA[k], i = $(`#extras [data-e="${k}"]`), r = p.regels.find(r => r.extra === k), dicht = k === 'boot' && winter; i.checked = st.extras.has(k); i.disabled = dicht; i.closest('label').querySelector('.wat').textContent = dicht ? 'ligt in de winter binnen' : r ? B.euro(r.bedrag) : B.euro(x.prijs) + PER[x.per]; }
  $('#borg').innerHTML = `<b>Borg ${B.euro(B.HUIS.borg)}</b> staat los van de prijs. Die krijg je na vertrek terug.`;
  // stap 3: betaalplan
  $('#plan').innerHTML = B.betaalplan(keuze(), VANDAAG).map(r => `<dt>${r.naam}${r.op > VANDAAG ? `, uiterlijk ${kort(r.op)} ${r.op.slice(0, 4)}` : ''}</dt><dd>${B.euro(r.bedrag)}</dd>`).join('');
}
$('#extras').innerHTML = Object.entries(B.EXTRA).map(([k, x]) => `<li><label class="extra"><input type="checkbox" data-e="${k}"><span class="schuif" aria-hidden="true"></span><span class="naam">${x.naam}</span><span class="wat"></span></label></li>`).join('');

$('#rooster').addEventListener('click', e => { const b = e.target.closest('.dag'); if (!b) return; kiesDag(b.dataset.d); $(`.dag[data-d="${st.focus}"]`)?.focus(); });
$('#rooster').addEventListener('keydown', e => {
  const b = e.target.closest('.dag'), stapD = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key], pag = { PageUp: -1, PageDown: 1 }[e.key]; if (!b || !(stapD || pag)) return; e.preventDefault();
  let d = stapD ? B.plus(b.dataset.d, stapD) : B.plus(b.dataset.d.slice(0, 8) + '15', pag * 30).slice(0, 8) + b.dataset.d.slice(8); if (isNaN(B.naar(d))) d = d.slice(0, 8) + '28';
  if (d.slice(0, 7) < VANDAAG.slice(0, 7) || d.slice(0, 7) > MAX) return; st.focus = d; st.maand = d.slice(0, 7); rooster(); $(`.dag[data-d="${d}"]`)?.focus();
});
function maandStap(n) { const m = B.plus(st.maand + '-15', n * 30).slice(0, 7); if (m < VANDAAG.slice(0, 7) || m > MAX) return; st.maand = m; st.focus = ''; rooster(); }
$('#mTerug').onclick = () => maandStap(-1); $('#mVerder').onclick = () => maandStap(1);
$('#gMin').onclick = () => { st.gasten = Math.max(1, st.gasten - 1); keuzeKlaar(); }; $('#gPlus').onclick = () => { st.gasten = Math.min(B.HUIS.max, st.gasten + 1); keuzeKlaar(); };
/* typen mag ook: dezelfde regels, met een melding als het niet kan */
for (const [id, k] of [['dVan', 'van'], ['dTot', 'tot']]) $('#' + id).addEventListener('change', e => {
  const v = e.target.value; if (v && isNaN(B.naar(v))) return; st[k] = v; if (k === 'van' && st.tot && st.tot <= v) st.tot = '';
  if (st.van) st.maand = (k === 'tot' && v ? v : st.van).slice(0, 7); if (st.maand < VANDAAG.slice(0, 7)) st.maand = VANDAAG.slice(0, 7); if (st.maand > MAX) st.maand = MAX; st.focus = '';
  keuzeKlaar();
  if (st.van && !st.tot) $('#f1').textContent = st.van < VANDAAG ? 'Deze aankomst is al voorbij.' : B.bezet(st.van, O.bezet) ? 'Een van deze nachten is al bezet.' : '';
});
$('#dVan').min = VANDAAG; $('#dVan').max = $('#dTot').max = B.plus(VANDAAG, 560);

/* ---------- stappen ---------- */
const DEEL = { 1: '#s1', 2: '#s2', 3: '#s3', 4: '#s4', eig: '#eig' };
function naar(stap, { focus = true, direct = false } = {}) {
  if ((stap === 2 || stap === 3) && (!st.van || !st.tot || fout())) { $('#f1').textContent = fout() || 'Kies eerst een aankomst en een vertrek.'; if (st.stap !== 1) naar(1); else $('.dag[tabindex="0"]')?.focus(); return; }
  st.stap = stap; for (const k in DEEL) $(DEEL[k]).hidden = String(stap) !== k;
  if (focus) (stap === 1 ? $('#t1') : $(DEEL[stap] + ' h2') || $('#tab-agenda'))?.focus({ preventScroll: true });
  if (stap === 2) { W.zetDak(true); W.toon('kamers', { direct }); } else if (stap !== 'eig') { W.zetDak(false); W.toon('aankomst', { direct }); }
  $('#paneel').scrollTop = 0; wek();
}
$('#t1').tabIndex = -1;
$('#naar2').onclick = () => naar(2);
$('#paneel').addEventListener('click', e => { const b = e.target.closest('[data-naar]'); if (b) naar(+b.dataset.naar); });
const KIJK = { linnen: 'slaap', hout: 'woon', hond: 'hond', boot: 'steiger' };
$('#extras').addEventListener('change', e => { const k = e.target.dataset.e; if (!k) return; e.target.checked ? st.extras.add(k) : st.extras.delete(k); keuzeKlaar(); W.toon(KIJK[k]); });

/* ---------- stap 3: gegevens ---------- */
const VELD = {
  fNaam: [v => /\p{L}.*\p{L}/u.test(v), 'Vul je voor- en achternaam in.'],
  fMail: [v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v), 'Dit e-mailadres klopt niet. Schrijf het zoals naam@voorbeeld.nl.'],
  fPlaats: [v => /\p{L}{2}/u.test(v), 'Vul je woonplaats in. Die hoort in het gastenregister.'],
  fId: [v => !!v, 'Kies welk bewijs je meeneemt. We maken geen kopie.'],
};
function keur(id) { const i = $('#' + id), ok = VELD[id][0](i.value.trim()); $('#e' + id.slice(1)).textContent = ok ? '' : VELD[id][1]; i.setAttribute('aria-invalid', !ok); return ok; }
for (const id in VELD) { $('#' + id).addEventListener('blur', () => { if ($('#' + id).value || $('#' + id).getAttribute('aria-invalid') === 'true') keur(id); }); $('#' + id).addEventListener('input', () => { if ($('#' + id).getAttribute('aria-invalid') === 'true') keur(id); }); }
$('#s3').addEventListener('submit', e => {
  e.preventDefault(); $('#f3').textContent = ''; let eerste; for (const id in VELD) if (!keur(id)) eerste ??= $('#' + id); if (eerste) return eerste.focus();
  // vlak voor het vastleggen opnieuw kijken: is er intussen iets bij gekomen?
  O = overzicht(); const f = fout();
  if (f) { st.tot = ''; if (B.bezet(st.van, O.bezet)) st.van = ''; keuzeKlaar({ stilFout: true }); naar(1); $('#f1').textContent = f + ' Kies andere dagen.'; return; }
  const d = laad(), k = keuze(), id = 'b' + Date.now().toString(36);
  d.boekingen.push({ id, ...k, naam: $('#fNaam').value.trim(), mail: $('#fMail').value.trim(), plaats: $('#fPlaats').value.trim(), idsoort: $('#fId').value, gemaakt: VANDAAG, factuur: B.factuurnummer(VANDAAG.slice(0, 4), [...O.eigen, ...d.boekingen]) });
  bewaar(d); O = overzicht(); st.laatste = id;
  const b = d.boekingen.at(-1), plan = B.betaalplan(k, VANDAAG);
  $('#klaarZin').textContent = `Bedankt ${b.naam.split(' ')[0]}. Het huis staat voor je klaar.`;
  $('#bon').innerHTML = `<dt>Aankomst</dt><dd>${lang(b.van)}</dd><dt>Vertrek</dt><dd>${lang(b.tot)}</dd><dt>Gasten</dt><dd>${b.gasten}</dd><dt>Totaal</dt><dd>${B.euro(B.prijs(k).totaal)}</dd>${plan.map(r => `<dt>${r.naam.replace(' nu', '')}</dt><dd>${B.euro(r.bedrag)}${r.op > VANDAAG ? `, uiterlijk ${kort(r.op)}` : ''}</dd>`).join('')}<dt>Factuur</dt><dd>${b.factuur}</dd>`;
  naar(4);
});

/* ---------- gast of eigenaar ---------- */
const E = maakEigenaar({ W, opnieuw() { O = overzicht(); st.laatste = ''; st.van = st.tot = ''; st.extras.clear(); keuzeKlaar(); } });
function kant(k, { nieuw = '', direct = false } = {}) {
  st.kant = k; $('#kGast').setAttribute('aria-pressed', k === 'gast'); $('#kEig').setAttribute('aria-pressed', k === 'eig');
  try { sessionStorage.setItem('rietoog-kant', k); } catch { }
  if (k === 'eig') { W.zetDak(false); const lang2 = !direct && !kalm; E.open({ nieuw, direct: direct || kalm, wacht: lang2 ? 5.0 : 0 }); naar('eig', { direct }); W.toon('bureau', { direct }); if (lang2) setTimeout(() => { if (st.kant === 'eig' && E.tab === 'agenda') W.toon('agenda'); }, 5600); else W.toon('agenda', { direct }); }
  else { O = overzicht(); keuzeKlaar({ stilFout: true }); naar(st.stap === 'eig' ? 1 : st.stap, { direct }); }
}
$('#kGast').onclick = () => { if (st.kant !== 'gast') { st.stap = 1; kant('gast'); } };
$('#kEig').onclick = () => { if (st.kant !== 'eig') kant('eig'); };
$('#naarEig').onclick = () => { const n = st.laatste; st.laatste = ''; st.van = st.tot = ''; st.extras.clear(); kant('eig', { nieuw: n }); };
$('#opnieuw').onclick = () => { st.van = st.tot = ''; st.extras.clear(); st.laatste = ''; $('#s3').reset(); for (const id in VELD) { $('#' + id).removeAttribute('aria-invalid'); $('#e' + id.slice(1)).textContent = ''; } keuzeKlaar(); naar(1); };

/* ---------- start ---------- */
let start = 'gast'; try { start = sessionStorage.getItem('rietoog-kant') || 'gast'; } catch { }
keuzeKlaar(); pas();
if (start === 'eig') kant('eig', { direct: true }); else { naar(1, { focus: false, direct: true }); if (!kalm) { W.toon('ver', { direct: true }); W.toon('aankomst', { duur: 3.6 }); } }
document.fonts?.ready.then(() => { if (st.kant === 'eig') E.open({ direct: true }); W.kantoor.herteken(); wek(); });
vraag();
if (TEST) { window.__z = { W, R, THREE, st, E, B, tik, wek, naar, kant, kiesDag, get O() { return O; }, get loopt() { return loopt; } }; import('./proefhulp.js'); }
