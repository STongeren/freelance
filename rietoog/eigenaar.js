// De kant van de eigenaar: agenda met de andere sites erbij, geld, factuur en gastenregister.
import * as B from './boeken.js';
import { VANDAAG, overzicht, haalOp, geld, laad, bewaar, wis } from './gegevens.js';
import { BRON } from './kantoor.js';

const $ = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const fmt = (o, s) => new Intl.DateTimeFormat('nl-NL', { timeZone: 'UTC', ...o }).format(B.naar(s));
export const kort = s => fmt({ day: 'numeric', month: 'short' }, s).replace('.', ''), lang = s => fmt({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }, s), maandNaam = m => fmt({ month: 'long', year: 'numeric' }, m + '-01');
const wanneer = t => { const d = new Date(t), n = new Date(), dag = x => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(), v = Math.round((dag(n) - dag(d)) / 864e5), uur = d.toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' }); return (v === 0 ? 'vandaag' : v === 1 ? 'gisteren' : d.toLocaleDateString('nl-NL', { day: 'numeric', month: 'long' })) + ' om ' + uur; };

/* regels van een factuur, met de btw uit het rekenhart */
export function factuurData(b) {
  const p = B.prijs(b), regels = p.regels.map(r => [r.stuk ? `${r.naam} van ${B.euro(r.stuk)}` : r.aantal > 1 && r.extra ? `${r.naam}, ${r.aantal} keer` : r.naam, B.euro(r.bedrag), r.btw]);
  return { p, regels, nummer: b.factuur, naam: b.naam, periode: `${kort(b.van)} tot ${kort(b.tot)} ${b.tot.slice(0, 4)}, ${b.gasten} ${b.gasten === 1 ? 'gast' : 'gasten'}` };
}
export function factuurHtml(b) {
  const f = factuurData(b), ex = f.p.totaal - f.p.btw - f.p.regels.filter(r => !r.btw).reduce((s, r) => s + r.bedrag, 0), tb = f.p.regels.find(r => !r.btw);
  return `<article class="papier"><h3>Rietoog <span>Factuur ${esc(f.nummer)}</span></h3>
<div class="wie"><p>${esc(b.naam)}<br>${esc(b.plaats)}</p><p>Factuurdatum ${kort(b.gemaakt)} ${b.gemaakt.slice(0, 4)}<br>Verblijf ${esc(f.periode)}</p></div>
<table>${f.regels.map(r => `<tr><td>${esc(r[0])}</td><td>${r[1]}</td></tr>`).join('')}
<tr class="streep"><td>Totaal</td><td>${B.euro(f.p.totaal)}</td></tr>
<tr class="licht"><td>Bedrag zonder btw</td><td>${B.euro(ex)}</td></tr><tr class="licht"><td>Btw ${B.HUIS.btw}% op logies en extra's</td><td>${B.euro(f.p.btw)}</td></tr>
<tr class="licht"><td>Toeristenbelasting, geen btw berekend</td><td>${B.euro(tb.bedrag)}</td></tr></table>
<p class="voet">Borg ${B.euro(B.HUIS.borg)} staat los van deze factuur. Voorbeeldhuis: verzonnen gegevens, er is niets betaald.</p></article>`;
}

export function maakEigenaar({ W, opnieuw }) {
  const blad = $('#blad'); let tab = 'agenda', maand = VANDAAG.slice(0, 7), gekozen = '', nieuwId = '';
  const bronVan = (dag, o) => { for (const x of o.bezet) if (x.van <= dag && dag < x.tot) return x.bron; return null; };
  /* het bureau in beeld volgt wat hier gekozen is */
  function bureau(val = false) {
    const o = overzicht(), [j, m] = maand.split('-').map(Number), n = new Date(Date.UTC(j, m, 0)).getUTCDate(), dagen = {}, nieuw = [];
    const nb = o.eigen.find(b => b.id === nieuwId);
    for (let d = 1; d <= n; d++) { const s = `${maand}-${String(d).padStart(2, '0')}`, b = bronVan(s, o); if (b) dagen[d] = b; if (val && nb && nb.van <= s && s < nb.tot) nieuw.push(d); }
    W.kantoor.maand(j, m - 1, dagen, nieuw);
    const fb = o.eigen.find(b => b.id === gekozen) || o.eigen.at(-1), f = factuurData(fb);
    W.kantoor.factuur({ nummer: f.nummer, naam: f.naam, periode: f.periode, regels: f.regels.map(r => [r[0], r[1]]), totaal: B.euro(f.p.totaal) });
    return nieuw.length;
  }
  const T = {
    agenda() {
      const o = overzicht(), [j, m] = maand.split('-').map(Number), eerste = (new Date(Date.UTC(j, m - 1, 1)).getUTCDay() + 6) % 7, n = new Date(Date.UTC(j, m, 0)).getUTCDate(); let h = '';
      for (let i = 0; i < eerste; i++) h += '<div></div>';
      for (let d = 1; d <= n; d++) { const s = `${maand}-${String(d).padStart(2, '0')}`, b = bronVan(s, o), a = b && bronVan(B.plus(s, -1), o) !== b, z = b && bronVan(B.plus(s, 1), o) !== b, nw = o.eigen.some(x => x.id === nieuwId && x.van <= s && s < x.tot);
        h += `<div class="ed${b ? ' b' : ''}${a ? ' a' : ''}${z ? ' z' : ''}${b === 'Booking' ? ' don' : ''}${nw ? ' nieuw' : ''}"${b ? ` style="--k:${BRON[b]};animation-delay:${nw ? d * 30 : 0}ms"` : ''} ${b ? `title="${b === 'eigen' ? 'Eigen site' : b}"` : ''}><span>${d}</span><span class="sr">${b ? (b === 'eigen' ? ', bezet via eigen site' : ', bezet via ' + b) : ', vrij'}</span></div>`; }
      const min = VANDAAG.slice(0, 7) <= B.plus(maand + '-01', -1).slice(0, 7);
      blad.innerHTML = `<div class="maand" style="margin-top:0"><button type="button" data-m="-1" aria-label="Vorige maand"${min ? '' : ' disabled'}><svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M10 3L5 8l5 5"/></svg></button><h3 aria-live="polite">${maandNaam(maand)}</h3><button type="button" data-m="1" aria-label="Volgende maand"><svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 3l5 5-5 5"/></svg></button></div>
<div class="dagen" aria-hidden="true"><span>ma</span><span>di</span><span>wo</span><span>do</span><span>vr</span><span>za</span><span>zo</span></div><div id="eRooster">${h}</div>
<div class="leg"><span><em style="--k:${BRON.eigen}"></em>Eigen site</span><span><em style="--k:${BRON.Airbnb}"></em>Airbnb</span><span><em style="--k:${BRON.Booking}"></em>Booking</span></div>
${['Airbnb', 'Booking'].map(b => { const s = o.d.sync[b]; return `<div class="bron${s.fout ? ' mis' : ''}" data-bron="${b}"><b>${b}</b><small>${s.fout ? `${esc(s.fout)} De blokken zijn van ${wanneer(s.op)}.` : `Laatst bijgewerkt ${wanneer(s.op)}`}</small><button type="button" data-haal="${b}">${s.fout ? 'Opnieuw ophalen' : 'Bijwerken'}</button></div>`; }).join('')}
<div class="onder"><span class="klein">${wissel(o)}</span><button type="button" class="stil" data-wis>Voorbeeld terugzetten</button></div>`;
    },
    geld() {
      const o = overzicht(); let binnen = 0, open = 0; const rijen = o.eigen.slice().sort((a, b) => a.van < b.van ? -1 : 1).map(b => { const g = geld(b, o.d); binnen += g.binnen; open += g.open; const r = g.regels.find(r => !r.binnen);
        return `<li${b.id === nieuwId ? ' class="nieuw"' : ''}><span>${esc(b.naam)} <span class="bedrag">${B.euro(g.totaal)}</span></span><small>${kort(b.van)} tot ${kort(b.tot)}. ${r ? `Nog ${B.euro(g.open)}, uiterlijk ${kort(r.op)}` : 'Alles binnen'}</small>${r ? `<button type="button" data-betaald="${r.sleutel}" aria-label="Rest van ${esc(b.naam)} is ontvangen">Ontvangen</button>` : '<span class="ok" aria-hidden="true"><svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M3 9.5l4 4 8-9"/></svg></span>'}</li>`; }).join('');
      blad.innerHTML = `<div class="geld"><div><span>Binnen</span><strong>${B.euro(binnen)}</strong></div><div><span>Nog open</span><strong>${B.euro(open)}</strong></div></div><ul class="lijst">${rijen}</ul><p class="klein" style="padding-top:6px">Borg houd je apart: ${B.euro(B.HUIS.borg)} per verblijf. Het geld komt rechtstreeks bij jou.</p>`;
    },
    factuur() {
      const o = overzicht(), lijst = o.eigen.slice().reverse(); if (!lijst.some(b => b.id === gekozen)) gekozen = lijst[0].id; const b = lijst.find(x => x.id === gekozen);
      blad.innerHTML = `<div class="kies"><div class="veld"><label for="kiesF">Boeking</label><select id="kiesF">${lijst.map(x => `<option value="${x.id}"${x.id === gekozen ? ' selected' : ''}>${esc(x.naam)}, ${kort(x.van)} (${esc(x.factuur)})</option>`).join('')}</select></div><button type="button" data-print>Afdrukken</button></div>${factuurHtml(b)}`;
    },
    gasten() {
      const o = overzicht();
      blad.innerHTML = `<table class="reg"><caption class="sr">Gastenregister</caption><thead><tr><th>Hoofdboeker</th><th>Verblijf</th><th>Bewijs</th></tr></thead><tbody>${o.eigen.slice().sort((a, b) => a.van < b.van ? -1 : 1).map(b => `<tr><td>${esc(b.naam)}<small>${esc(b.plaats)}, ${b.gasten} ${b.gasten === 1 ? 'persoon' : 'personen'}</small></td><td>${kort(b.van)}<small>tot ${kort(b.tot)}</small></td><td>${esc(b.idsoort)}</td></tr>`).join('')}</tbody></table>
<p class="klein" style="margin-top:auto;padding-top:8px">Alleen het soort bewijs staat erin. Geen kopie en geen nummer.</p>`;
    },
  };
  function wissel(o) { const x = o.bezet.map(b => b.tot).filter(t => t >= VANDAAG).sort()[0]; return x ? `Eerstvolgende wissel: <b>${kort(x)}</b>` : ''; }
  const SHOT = { agenda: 'agenda', geld: 'papier', factuur: 'papier', gasten: 'sleutel' };
  function toon(t = tab, { focus = false, stil = false } = {}) {
    tab = t; for (const b of document.querySelectorAll('.tabs button')) { const aan = b.id === 'tab-' + t; b.setAttribute('aria-selected', aan); b.tabIndex = aan ? 0 : -1; if (aan && focus) b.focus(); }
    blad.setAttribute('aria-labelledby', 'tab-' + t); blad.style.animation = 'none'; void blad.offsetWidth; blad.style.animation = ''; T[t](); if (!stil) W.toon(SHOT[t]);
  }
  $('.tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) toon(b.id.slice(4)); });
  $('.tabs').addEventListener('keydown', e => { const k = ['agenda', 'geld', 'factuur', 'gasten'], i = k.indexOf(tab), d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : e.key === 'Home' ? -i : e.key === 'End' ? 3 - i : 0; if (d) { e.preventDefault(); toon(k[(i + d + 4) % 4], { focus: true }); } });
  blad.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.m) { maand = B.plus(maand + '-15', b.dataset.m * 30).slice(0, 7); bureau(); T.agenda(); blad.querySelector(`[data-m="${b.dataset.m}"]`)?.focus(); }
    else if (b.dataset.haal) { const rij = b.closest('.bron'), bron = b.dataset.haal; rij.classList.add('bezig'); b.textContent = 'Bezig'; b.disabled = true;
      setTimeout(() => { haalOp(bron); bureau(); T.agenda(); blad.querySelector(`[data-haal="${bron}"]`)?.focus(); }, 700); }
    else if (b.dataset.betaald) { const d = laad(); d.betaald[b.dataset.betaald] = 1; bewaar(d); T.geld(); }
    else if (b.dataset.print !== undefined) { const o = overzicht(); $('#afdruk').innerHTML = factuurHtml(o.eigen.find(x => x.id === gekozen)); window.print(); }
    else if (b.dataset.wis !== undefined) { wis(); nieuwId = gekozen = ''; maand = VANDAAG.slice(0, 7); W.kantoor.schuif(false); W.kantoor.hang(false); bureau(); T.agenda(); opnieuw(); blad.querySelector('[data-wis]')?.focus(); }
  });
  blad.addEventListener('change', e => { if (e.target.id === 'kiesF') { gekozen = e.target.value; bureau(); T.factuur(); $('#kiesF').focus(); } });
  return {
    /* binnenkomen: met een nieuwe boeking vallen de blokjes, schuift de factuur en gaat de sleutel aan de haak */
    open({ nieuw = '', direct = false, wacht = 0 } = {}) {
      const d = laad(), laatste = d.boekingen.at(-1); nieuwId = nieuw; if (nieuw) { const b = d.boekingen.find(x => x.id === nieuw); maand = b.van.slice(0, 7); gekozen = nieuw; } else if (laatste && !gekozen) gekozen = laatste.id;
      const n = bureau(!!nieuw && !direct);
      if (nieuw && !direct) { W.kantoor.schuif(false, true); W.kantoor.hang(false, true); W.kantoor.laatVallen(false, wacht); W.kantoor.schuif(true); W.kantoor.hang(true); }
      else { W.kantoor.laatVallen(true); W.kantoor.schuif(!!laatste, true); W.kantoor.hang(!!laatste, true); }
      toon('agenda', { stil: true }); return n;
    },
    toon, get tab() { return tab; },
  };
}
