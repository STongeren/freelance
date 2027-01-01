// Kamgaren: alles wat gerekend wordt. Prijzen in centen, dagen als 'JJJJ-MM-DD'. Geen scherm, geen 3D.

export const BASIS = { naam: 'Pak op maat, colbert en pantalon', bedrag: 149500 };

export const STOF = [
  { id: 'flanel', naam: 'Flanel', tint: 'antraciet', gewicht: 340, plus: 0 },
  { id: 'visgraat', naam: 'Visgraat', tint: 'grijs', gewicht: 360, plus: 9000 },
  { id: 'krijtstreep', naam: 'Krijtstreep', tint: 'houtskool', gewicht: 320, plus: 12000 },
  { id: 'glencheck', naam: 'Glencheck', tint: 'lichtgrijs', gewicht: 300, plus: 16000 },
  { id: 'hopsack', naam: 'Hopsack', tint: 'flessengroen', gewicht: 280, plus: 6000 },
  { id: 'tweed', naam: 'Tweed', tint: 'turf', gewicht: 420, plus: 21000 },
];
export const VOERING = [
  { id: 'bordeaux', naam: 'Bordeaux', kleur: '#6e1c2b', plus: 0 },
  { id: 'oker', naam: 'Oker', kleur: '#b7852a', plus: 0 },
  { id: 'dennen', naam: 'Dennengroen', kleur: '#1d4a3a', plus: 0 },
  { id: 'zilver', naam: 'Zilvergrijs', kleur: '#9c9e9f', plus: 0 },
  { id: 'zijde', naam: 'Zijde, ivoor', kleur: '#e2d7bf', plus: 8500 },
];
export const KNOOP = [
  { id: 'donker', naam: 'Donker hoorn', plus: 0 },
  { id: 'blond', naam: 'Blond hoorn', plus: 2500 },
  { id: 'messing', naam: 'Messing', plus: 4500 },
];
export const REVERS = [
  { id: 'inkeping', naam: 'Inkeping', plus: 0 },
  { id: 'punt', naam: 'Punt', plus: 7000 },
];
export const SOORT = { stof: STOF, voering: VOERING, knoop: KNOOP, revers: REVERS };
export const WOORD = { stof: 'Stof', voering: 'Voering', knoop: 'Knopen', revers: 'Revers' };
export const BEGIN = { stof: 'flanel', voering: 'bordeaux', knoop: 'donker', revers: 'inkeping' };
const BTW = 21;

export const vind = (soort, id) => SOORT[soort]?.find(x => x.id === id);
/* regels en totaal voor een keuze; een onbekende keuze is een fout, geen stille nul */
export function prijs(keuze) {
  const regels = [{ ...BASIS }];
  for (const soort in SOORT) {
    const x = vind(soort, keuze?.[soort]);
    if (!x) throw new Error(`Onbekende keuze voor ${soort}: ${keuze?.[soort]}`);
    if (x.plus) regels.push({ naam: `${WOORD[soort]}: ${x.naam}`, bedrag: x.plus, soort });
  }
  const totaal = regels.reduce((s, r) => s + r.bedrag, 0);
  return { regels, totaal, btw: Math.round(totaal * BTW / (100 + BTW)) };
}
export function euro(cent) {
  const min = cent < 0, c = Math.abs(Math.round(cent)), heel = String(Math.floor(c / 100)).replace(/\B(?=(\d{3})+$)/g, '.'), rest = c % 100;
  return `${min ? '- ' : ''}€ ${heel}${rest ? ',' + String(rest).padStart(2, '0') : ''}`;
}
export const toeslag = cent => cent ? '+ ' + euro(cent) : 'inbegrepen';
export function zin(keuze) {
  const n = s => vind(s, keuze[s]);
  return `${n('stof').naam} in ${n('stof').tint}, voering ${n('voering').naam.toLowerCase()}, knopen van ${n('knoop').naam.toLowerCase()}, revers met ${n('revers').naam.toLowerCase()}`;
}

/* ---------- agenda ---------- */
const DAG = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
const MAAND = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
const DICHT = ['01-01', '04-27', '05-05', '12-25', '12-26', '12-31'];
const UREN = ['10:00', '11:30', '13:30', '15:00', '16:30'];
export const naar = iso => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(iso || ''); if (!m) return NaN; const t = Date.UTC(+m[1], +m[2] - 1, +m[3]); return new Date(t).toISOString().slice(0, 10) === iso ? t : NaN; };
export const plus = (iso, n) => new Date(naar(iso) + n * 864e5).toISOString().slice(0, 10);
export const weekdag = iso => new Date(naar(iso)).getUTCDay();
/* het atelier past op dinsdag tot en met zaterdag, niet op feestdagen */
export const open = iso => !isNaN(naar(iso)) && weekdag(iso) >= 2 && !DICHT.includes(iso.slice(5));
/* de eerste n dagen waarop gepast kan worden; vandaag en morgen zijn te kort dag */
export function dagen(vandaag, n = 8) {
  if (isNaN(naar(vandaag))) throw new Error('Geen geldige datum: ' + vandaag);
  const uit = []; for (let d = plus(vandaag, 2), i = 0; uit.length < n && i < 90; d = plus(d, 1), i++) if (open(d)) uit.push(d);
  return uit;
}
const hak = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
/* tijden van een dag. Een vast deel is al bezet, zaterdag sluit eerder. Er blijft altijd iets vrij. */
export function tijden(dag) {
  if (!open(dag)) return [];
  const uren = weekdag(dag) === 6 ? UREN.slice(0, 4) : UREN, uit = uren.map(tijd => ({ tijd, vrij: hak(dag + tijd) % 10 >= 4 }));
  if (!uit.some(x => x.vrij)) uit[hak(dag) % uit.length].vrij = true;
  return uit;
}
export function dagNaam(iso, lang = false) {
  const d = new Date(naar(iso)), w = DAG[d.getUTCDay()], m = MAAND[d.getUTCMonth()];
  return lang ? `${w} ${d.getUTCDate()} ${m}` : `${w.slice(0, 2)} ${d.getUTCDate()} ${m.slice(0, 3)}`;
}
/* de naam zoals hij in het etiket komt: alleen letters, streepjes en spaties, niet te lang */
export const ETIKET_MAX = 22;
export function etiket(naam) {
  return String(naam ?? '').normalize('NFC').replace(/[^\p{L}\s.'-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, ETIKET_MAX).trim();
}
export function controle({ naam, dag, tijd }, vandaag) {
  if (!dag || !dagen(vandaag, 12).includes(dag)) return 'Kies een dag.';
  const t = tijden(dag).find(x => x.tijd === tijd);
  if (!t) return 'Kies een tijd.';
  if (!t.vrij) return 'Deze tijd is al bezet. Kies een andere.';
  if (etiket(naam).replace(/[^\p{L}]/gu, '').length < 2) return 'Vul je naam in.';
  return '';
}
