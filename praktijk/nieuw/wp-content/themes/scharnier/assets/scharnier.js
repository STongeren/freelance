/* Werkt ook zonder 3D: de links en teksten komen gewoon uit WordPress. */
(() => {
  const $ = (q, e = document) => e.querySelector(q), $$ = (q, e = document) => [...e.querySelectorAll(q)];
  const doos = $('.pop');
  let pop = null, wens = null, haal = () => {};

  /* de pop komt pas als de rest er staat */
  if (doos) {
    wens = { gewricht: doos.dataset.gewricht, houding: doos.dataset.houding };
    let bezig = false, tik = null;
    haal = () => { if (bezig) return; bezig = true; import(doos.dataset.script).then(async m => {
      pop = await m.maakPop(doos, { kies: g => kiesGewricht && kiesGewricht(g), wijs: g => wijsGewricht && wijsGewricht(g), wijsbaar: !!$('.wijzer') });
      pop.zet(wens.gewricht, wens.houding, true);
      if (tik) pop.tik(...tik);
    }).catch(() => {}); };
    const straks = () => (window.requestIdleCallback || setTimeout)(haal, { timeout: 1500 });
    /* op een telefoon staat eerst het plaatje: de 3D komt pas als iemand iets aanraakt, dat scheelt data */
    if (matchMedia('(pointer:coarse)').matches && !wens.gewricht && !wens.houding) {
      doos.addEventListener('pointerdown', e => { if (!pop) tik = [e.clientX, e.clientY]; });
      doos.addEventListener('pointercancel', () => tik = null);   /* het was vegen */
      for (const s of ['pointerdown', 'keydown', 'scroll']) addEventListener(s, haal, { once: true, passive: true });
    } else document.readyState === 'complete' ? straks() : addEventListener('load', straks);
  }
  const zetPop = (gewricht, houding) => { wens = { gewricht, houding }; pop ? pop.zet(gewricht, houding) : haal(); };
  let kiesGewricht, wijsGewricht;

  /* team */
  const leden = $$('.lid');
  leden.forEach(l => $('button', l).addEventListener('click', () => {
    leden.forEach(x => { const aan = x === l; x.classList.toggle('aan', aan); $('button', x).setAttribute('aria-expanded', aan); });
    zetPop('', l.dataset.houding);
  }));

  /* klachten */
  const w = $('.wijzer');
  if (!w) return;
  const alle = JSON.parse($('.gegevens', w).textContent), verhaal = $('.verhaal', w), links = $$('.plekken a', w);
  const kop = $('h1', w), tekst = $('.tekst', w), oefening = $('.oefening', w), knop = $('.tape', w);
  const titel = w.dataset.naam;
  const begin = { kop: 'Waar doet het pijn?', tekst: 'Wijs het aan op de pop. U ziet een oefening en wie u kan helpen.' };
  let nu = alle.find(k => String(k.id) === $('.plekken [aria-current]', w)?.dataset.id) || null, agenda = null;

  function toon(k) {
    dicht(); nu = k;
    w.classList.toggle('gekozen', !!k);
    kop.textContent = k ? k.naam : begin.kop;
    tekst.textContent = k ? k.tekst : begin.tekst;
    oefening.hidden = knop.hidden = !k;
    if (k) { oefening.textContent = k.oefening; knop.textContent = 'Kies een tijd bij ' + k.wie.voornaam; }
    links.forEach(a => k && a.dataset.id === String(k.id) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    document.title = k ? k.naam + ' – ' + titel : titel;
    zetPop(k ? k.gewricht : '', '');
  }
  const ga = k => { if (k === nu && !agenda) return; toon(k); history.pushState({ id: k ? k.id : 0 }, '', k ? k.url : w.dataset.thuis); };
  links.forEach(a => {
    const k = alle.find(x => String(x.id) === a.dataset.id);
    a.addEventListener('click', e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); ga(k); });
    a.addEventListener('pointerenter', () => pop && pop.licht(k.gewricht));
    a.addEventListener('pointerleave', () => pop && pop.licht(''));
  });
  kiesGewricht = g => { const k = alle.find(x => x.gewricht === g); k && ga(k); };
  wijsGewricht = g => links.forEach(a => a.classList.toggle('wijst', !!g && alle.find(x => String(x.id) === a.dataset.id).gewricht === g));
  history.replaceState({ id: nu ? nu.id : 0 }, '');
  addEventListener('popstate', e => toon(alle.find(k => k.id === (e.state && e.state.id)) || null));

  /* ---------- afspraak ---------- */
  const DAG = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'], MAAND = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
  const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const los = w.dataset.rest === '';                       /* losse kopie zonder WordPress erachter */
  const bewaard = () => { try { return JSON.parse(localStorage.getItem('scharnier') || '[]'); } catch { return []; } };
  function werkdagen(wie, n = 5) {
    const uit = [], d = new Date(); d.setHours(12, 0, 0, 0);
    for (let i = 0; i < 30 && uit.length < n; i++) { d.setDate(d.getDate() + 1); if (wie.dagen.includes(d.getDay())) uit.push(new Date(d)); }
    return uit;
  }
  const druk = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 997; return h % 5 < 2; };
  async function haalBezet(wie) {
    if (!los) return fetch(w.dataset.rest + 'bezet').then(r => { if (!r.ok) throw 0; return r.json(); });
    return bewaard().concat(werkdagen(wie).flatMap(d => wie.tijden.map(t => `${wie.id} ${iso(d)} ${t}`).filter(druk)));
  }
  const el = (soort, eigen = {}, ...kind) => { const e = Object.assign(document.createElement(soort), eigen); e.append(...kind); return e; };

  function dicht() {
    if (!agenda) return;
    agenda.remove(); agenda = null; w.classList.remove('bezig-plannen');
    tekst.hidden = false;
  }
  knop.addEventListener('click', async () => {
    const k = nu, wie = k.wie; let bezet = [], dag = null, tijd = null;
    knop.disabled = true;
    try { bezet = await haalBezet(wie); } catch { /* de server kijkt bij het opslaan nog een keer */ }
    knop.disabled = false;
    if (nu !== k) return;
    const vrij = (d, t) => !bezet.includes(`${wie.id} ${iso(d)} ${t}`), dagen = werkdagen(wie);
    const dagRij = el('div', { className: 'rij' }), uren = el('div', { className: 'rij uren' }), fout = el('p', { className: 'fout' });
    fout.setAttribute('role', 'alert');
    const naam = el('input', { name: 'naam', autocomplete: 'name', maxLength: 80 }), tel = el('input', { name: 'telefoon', type: 'tel', autocomplete: 'tel', maxLength: 20 });
    const website = el('input', { name: 'website', tabIndex: -1, autocomplete: 'off', className: 'niet' }); website.setAttribute('aria-hidden', 'true');
    const maak = el('button', { className: 'tape', type: 'submit', textContent: 'Maak de afspraak' }), terug = el('button', { className: 'terug', type: 'button', textContent: 'Terug' });
    const druktIn = (rij, b) => $$('button', rij).forEach(x => x.setAttribute('aria-pressed', x === b));
    const toonUren = () => {
      tijd = null;
      uren.replaceChildren(...wie.tijden.map(t => {
        const b = el('button', { type: 'button', textContent: t, disabled: !vrij(dag, t) }); b.setAttribute('aria-pressed', false);
        b.onclick = () => { tijd = t; druktIn(uren, b); fout.textContent = ''; }; return b;
      }));
    };
    dagen.forEach(d => {
      const b = el('button', { type: 'button', disabled: !wie.tijden.some(t => vrij(d, t)) }, DAG[d.getDay()] + ' ' + d.getDate(), el('small', { textContent: MAAND[d.getMonth()] }));
      b.onclick = () => { dag = d; druktIn(dagRij, b); toonUren(); }; dagRij.append(b);
    });
    agenda = el('form', { className: 'agenda', noValidate: true },
      el('fieldset', {}, el('legend', { textContent: 'Dag' }), dagRij), el('fieldset', {}, el('legend', { textContent: 'Tijd' }), uren),
      el('div', { className: 'velden' }, el('label', {}, 'Naam', naam), el('label', {}, 'Telefoon', tel)), website, fout, el('div', { className: 'acties' }, maak, terug));
    tekst.hidden = oefening.hidden = knop.hidden = true; w.classList.add('bezig-plannen');
    kop.textContent = k.naam + ', bij ' + wie.voornaam;
    verhaal.append(agenda);
    const eerste = $$('button', dagRij).find(b => !b.disabled); if (eerste) { eerste.click(); eerste.focus({ preventScroll: true }); }
    terug.onclick = () => { toon(k); knop.focus(); };
    agenda.onsubmit = async e => {
      e.preventDefault();
      const klaag = (t, v) => { fout.textContent = t; v && v.focus(); };
      if (!tijd) return klaag('Kies een tijd.', $$('button', uren).find(b => !b.disabled));
      if (naam.value.trim().length < 2) return klaag('Vul uw naam in.', naam);
      const c = tel.value.replace(/\D/g, ''); if (c.length < 10 || c.length > 13) return klaag('Vul een telefoonnummer van tien cijfers in.', tel);
      maak.disabled = true; fout.textContent = '';
      try {
        if (los) localStorage.setItem('scharnier', JSON.stringify([...bewaard(), `${wie.id} ${iso(dag)} ${tijd}`]));
        else {
          const r = await fetch(w.dataset.rest + 'afspraak', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ klacht: k.id, datum: iso(dag), tijd, naam: naam.value, telefoon: tel.value, website: website.value }) });
          const j = await r.json(); if (!r.ok) { maak.disabled = false; if (r.status === 409) { bezet.push(`${wie.id} ${iso(dag)} ${tijd}`); toonUren(); } return klaag(j.message); }
        }
      } catch { maak.disabled = false; return klaag('Opslaan lukte niet. Probeer het nog een keer of bel ons.'); }
      const voor = naam.value.trim().split(' ')[0];
      dicht();
      kop.textContent = 'Tot dan, ' + voor;
      tekst.textContent = `${wie.voornaam} ziet u op ${dag.toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' })} om ${tijd}.`;
      verhaal.append(agenda = el('p', { className: 'eerlijk', textContent: los ? 'Scharnier is een voorbeeldpraktijk. Uw gegevens blijven op dit apparaat.' : 'De praktijk ziet uw aanvraag nu in WordPress.' }));
      pop && pop.zwaai(); kop.tabIndex = -1; kop.focus({ preventScroll: true });
    };
  });
})();
