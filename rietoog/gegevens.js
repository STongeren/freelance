// Voorbeeldgegevens en opslag. Alle namen en boekingen zijn verzonnen.
// Rekenen gebeurt in boeken.js; hier staat alleen wat er bewaard wordt.
import * as B from './boeken.js';

const nu = new Date(), p2 = n => String(n).padStart(2, '0');
export const VANDAAG = `${nu.getFullYear()}-${p2(nu.getMonth() + 1)}-${p2(nu.getDate())}`;
const dag = n => B.plus(VANDAAG, n), kort = s => s.replace(/-/g, '');
const SLEUTEL = 'rietoog-boekingen';

/* eigen boekingen die er al waren */
const VAST = [
  { id: 'v1', van: dag(-5), tot: dag(1), gasten: 4, extras: ['linnen', 'hout'], naam: 'M. van Dijk', plaats: 'Leiden', idsoort: 'Paspoort', gemaakt: dag(-70), factuur: `${dag(-70).slice(0, 4)}-031` },
  { id: 'v2', van: dag(14), tot: dag(17), gasten: 2, extras: ['hout'], naam: 'Fam. de Graaf', plaats: 'Zwolle', idsoort: 'Identiteitskaart', gemaakt: dag(-20), factuur: `${dag(-20).slice(0, 4)}-038` },
  { id: 'v3', van: dag(50), tot: dag(57), gasten: 5, extras: ['linnen', 'hond'], naam: 'S. Yilmaz', plaats: 'Utrecht', idsoort: 'Rijbewijs', gemaakt: dag(-9), factuur: `${dag(-9).slice(0, 4)}-041` },
  { id: 'v4', van: dag(197), tot: dag(211), gasten: 6, extras: ['linnen', 'boot'].filter(e => e !== 'boot' || B.seizoen(dag(197)) !== 'winter'), naam: 'J. Bakker', plaats: 'Deventer', idsoort: 'Paspoort', gemaakt: dag(-3), factuur: `${dag(-3).slice(0, 4)}-044` },
];

/* agenda's van de andere sites, zoals ze als tekst binnenkomen (iCal). Er staan alleen bezette dagen in. */
const blok = (uid, a, b) => `BEGIN:VEVENT\r\nUID:${uid}\r\nDTSTAMP:${kort(VANDAAG)}T060000Z\r\nDTSTART;VALUE=DATE:${kort(dag(a))}\r\nDTEND;VALUE=DATE:${kort(dag(b))}\r\nSUMMARY:Reserved\r\nEND:VEVENT\r\n`;
const agenda = (maker, ...b) => `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//${maker}//NL\r\n${b.join('')}END:VCALENDAR\r\n`;
export const ICAL = {
  Airbnb: [agenda('Airbnb Inc//Hosting Calendar', blok('a-7f3k@airbnb', 21, 24), blok('a-9q2m@airbnb', 42, 49), blok('a-4c8x@airbnb', 190, 197))],
  // Booking: eerst de laatste goede kopie, dan een antwoord dat geen agenda is, dan weer een goede met één blok erbij
  Booking: [agenda('Booking.com//Calendar', blok('b-1182@booking', 7, 9), blok('b-1207@booking', 63, 66)),
    '<!doctype html><html><title>Sign in</title></html>',
    agenda('Booking.com//Calendar', blok('b-1182@booking', 7, 9), blok('b-1207@booking', 63, 66), blok('b-1231@booking', 58, 61))],
};

const leeg = () => ({ boekingen: [], betaald: {}, sync: { Airbnb: { op: Date.now() - 12 * 6e4, n: 0, fout: '' }, Booking: { op: new Date(nu.getFullYear(), nu.getMonth(), nu.getDate() - 1, 21, 40).getTime(), n: 0, fout: 'Booking gaf geen agenda terug.' } } });
export function laad() {
  let d; try { d = JSON.parse(localStorage.getItem(SLEUTEL)); } catch { }
  const l = leeg(); if (!d || typeof d !== 'object') return l;
  return { boekingen: Array.isArray(d.boekingen) ? d.boekingen.filter(b => b && !isNaN(B.naar(b.van)) && !isNaN(B.naar(b.tot)) && b.tot > b.van) : [], betaald: d.betaald || {}, sync: { ...l.sync, ...(d.sync || {}) } };
}
export const bewaar = d => { try { localStorage.setItem(SLEUTEL, JSON.stringify(d)); } catch { } };
export const wis = () => { try { localStorage.removeItem(SLEUTEL); } catch { } };

/* alles bij elkaar: eigen boekingen en de blokken van de andere sites */
export function overzicht(d = laad()) {
  const eigen = [...VAST, ...d.boekingen].map(b => ({ ...b, bron: 'eigen' })), extern = [];
  for (const bron of ['Airbnb', 'Booking']) { const s = d.sync[bron], lijst = ICAL[bron]; try { extern.push(...B.uitIcal(lijst[Math.min(s.n, lijst.length - 1)], bron)); } catch { } }
  return { eigen, extern, bezet: [...eigen, ...extern], d };
}
/* een agenda opnieuw ophalen. Lukt het lezen niet, dan blijven de oude blokken staan en komt er een waarschuwing. */
export function haalOp(bron) {
  const d = laad(), s = d.sync[bron], lijst = ICAL[bron], volgende = s.fout ? lijst.length - 1 : s.n;
  try { B.uitIcal(lijst[volgende], bron); s.n = volgende; s.fout = ''; s.op = Date.now(); }
  catch (e) { s.fout = `${bron} gaf geen agenda terug.`; }
  bewaar(d); return d;
}
/* geld: wat is binnen en wat staat nog open */
export function geld(b, d) {
  const plan = B.betaalplan(b, b.gemaakt), totaal = B.prijs(b).totaal;
  const regels = plan.map((r, i) => ({ ...r, binnen: r.op <= VANDAAG && i === 0 || !!d.betaald[b.id + ':' + i] || (b.id[0] === 'v' && r.op <= VANDAAG), sleutel: b.id + ':' + i }));
  const binnen = regels.filter(r => r.binnen).reduce((s, r) => s + r.bedrag, 0);
  return { regels, totaal, binnen, open: totaal - binnen };
}
