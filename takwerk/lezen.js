// Hart van Takwerk: leest een klantmail met vaste regels en rekent met de eigen prijslijst.
// Een prijs komt altijd uit LIJST. Wat niet in de mail staat, wordt als open punt getoond en nooit ingevuld.
// Bedragen in centen, met btw. Elke vondst onthoudt waar hij in de mail staat (van, tot).
export const LIJST={
 gras:{naam:'Gras maaien',per:'m²',prijs:35,min:3500,uur:.004,woord:/gras\s?(?:veld)?\s?(?:te\s)?(?:laten\s)?maaien|(?:gazon|gras|grasveld)[^.,;\n]{0,40}(?:gemaaid|maaien)|maaien/i},
 zoden:{naam:'Graszoden leggen',per:'m²',prijs:1450,uur:.08,woord:/gras\s?zoden|nieuw\s(?:gras|gazon)|gazon\s(?:aan)?leggen/i},
 heg:{naam:'Heg snoeien',per:'m',prijs:650,uur:.12,hoog:200,toeslag:.4,woord:/\b(?:heg|haag|hagen|heggen|coniferen|beukenhaag)\b/i},
 schutting:{naam:'Schutting plaatsen',per:'m',prijs:13500,uur:.75,vraag:'hoogte',std:180,hoog:180,toeslag:.15,woord:/schutting|tuinscherm|erfafscheiding/i},
 terras:{naam:'Terras leggen',per:'m²',prijs:6200,uur:.5,woord:/terras|bestrat|tegels|klinkers|oprit/i},
 snoei:{naam:'Boom snoeien',per:'stuk',prijs:9500,uur:1.5,woord:/(?:boom|bomen|berk|eik|fruitboom|appelboom|perenboom|wilg)[^.;\n]{0,45}(?:snoei|knot|toppen)|(?:snoei|knot)[^.,;\n]{0,25}(?:boom|bomen|berk|eik|wilg)/i},
 kap:{naam:'Boom kappen',per:'stuk',prijs:28500,uur:4,vraag:'hoogte',hoog:1000,toeslag:.35,let:'Kijk of er een vergunning nodig is.',woord:/(?:boom|bomen|berk|eik|den|spar|wilg)[^.;\n]{0,45}(?:kap|weg\b|omzag|om\shalen|verwijder)|kap(?:pen)?[^.,;\n]{0,25}(?:boom|bomen|berk|eik|spar|wilg)/i},
 border:{naam:'Border beplanten',per:'m²',prijs:3800,uur:.35,woord:/border|beplant|plantvak|vaste\splanten/i},
 afval:{naam:'Groenafval meenemen',per:'keer',prijs:7500,uur:.5,vast:1,woord:/(?:groen|tuin|snoei)\s?afval|afvoeren|meenemen/i}};
export const VOORRIJ={naam:'Voorrijden',bedrag:3500,uur:.5};
const TEL={een:1,'één':1,twee:2,drie:3,vier:4,vijf:5,zes:6,zeven:7,acht:8,negen:9,tien:10,twaalf:12,vijftien:15,twintig:20},GET='(\\d+(?:[.,]\\d+)?|'+Object.keys(TEL).join('|')+')';
const num=s=>TEL[s.toLowerCase()]??parseFloat(s.replace(',','.'));
const zoek=(re,t,o=0)=>{const m=re.exec(t);return m?{m,van:o+m.index,tot:o+m.index+m[0].length}:null};
// zinnen en zinsdelen, met hun plek; komma's in getallen breken niet
function delen(t){const r=[];let s=0;const re=/[.!?](?=\s|$)|\n+|;|,(?=\s)|\s(?:en|ook|daarnaast)\s(?=(?:ook\s)?(?:een|de|het|onze|mijn|twee|drie|vier|\d|nieuwe?|al\s))/gi;let m;while(m=re.exec(t)){r.push([s,m.index,/^[,]|^\s/.test(m[0])]);s=m.index+m[0].length}r.push([s,t.length,false]);return r.filter(([a,b])=>t.slice(a,b).trim())}
function maat(z,o,per){
 if(per==='m²'){const k=zoek(new RegExp(GET+'\\s*(?:m|meter)?\\s*(?:bij|x|×)\\s*'+GET+'(?:\\s*(?:meter|m)\\b)?','i'),z,o);if(k)return{n:Math.round(num(k.m[1])*num(k.m[2])*100)/100,van:k.van,tot:k.tot};
  const v=zoek(new RegExp(GET+'\\s*(?:m2|m²|vierkante\\s?meter|vierkante\\s?m)(?![a-z])','i'),z,o);return v?{n:num(v.m[1]),van:v.van,tot:v.tot}:null}
 if(per==='m'){const re=new RegExp(GET+'\\s*(?:strekkende\\s?)?(?:meter|m)(?![a-z0-9²])(?!\\s*(?:hoog|hoogte|breed|diep))','gi');let m;while(m=re.exec(z)){if(/(?:hoogte|hoog)\s(?:van\s|is\s|ongeveer\s)?$/i.test(z.slice(0,m.index)))continue;return{n:num(m[1]),van:o+m.index,tot:o+m.index+m[0].length}}return null}
 const s=zoek(new RegExp('\\b'+GET+'\\s+(?:\\w+\\s){0,2}?(?:bomen|boom|berk(?:en)?|eik(?:en)?|wilg(?:en)?|spar(?:ren)?|fruitbo(?:om|men)|appelbo(?:om|men)|perenbo(?:om|men))','i'),z,o);if(s)return{n:num(s.m[1]),van:s.van,tot:s.tot};
 const e=zoek(/\b(?:de|onze|mijn|die)\s+(?:\w+\s){0,2}?(?:boom|berk|eik|wilg|spar|fruitboom|appelboom|perenboom)\b/i,z,o);return e?{n:1,van:e.van,tot:e.tot}:null}
function hoogte(z,o){const h=zoek(new RegExp(GET+'\\s*(cm|meter|m)?\\s*hoog|hoog(?:te)?\\s(?:van\\s|is\\s|ongeveer\\s)?'+GET+'\\s*(cm|meter|m)?\\b','i'),z,o);if(!h)return null;const n=num(h.m[1]??h.m[3]),e=(h.m[2]??h.m[4]??'').toLowerCase();return{cm:Math.round(e==='cm'||n>20?n:n*100),van:h.van,tot:h.tot}}
const LETTER=/[0-9A-Za-zÀ-ÿ]/;
const DAGEN=['zondag','maandag','dinsdag','woensdag','donderdag','vrijdag','zaterdag'];
export function lees(t){
 const werk=[],g=zoek(/(?:met\s)?(?:vriendelijke\s)?groet(?:en|jes)?|alvast\sbedankt|mvg\b/i,t),eind=g?g.van:t.length;
 // eerst noemen, later de maat: een volgend zinsdeel vult aan wat nog ontbreekt, maar nooit wat er al staat
 let vorig=null,ver=0;const vul=(w,z,a)=>{const p=LIJST[w.k];if(p.vast)return;const m=w.n==null?maat(z,a,p.per):null,h=w.hoogte==null&&(p.hoog||p.vraag)?hoogte(z,a):null;if(m){w.n=m.n;w.maat={van:m.van,tot:m.tot}}if(h){w.hoogte=h.cm;w.hoogteBron={van:h.van,tot:h.tot}}};
 for(const[a,b]of delen(t.slice(0,eind))){const z=t.slice(a,b),neg=/\b(?:geen|niet)\b/i.test(z);let raak=0;
  for(const[k,p]of Object.entries(LIJST)){const w=zoek(p.woord,z,a);if(!w||(k==='snoei'&&/kap/i.test(w.m[0])))continue;raak=1;if(neg){vorig=null;continue}
   let x=werk.find(q=>q.k===k);if(!x){while(w.van>0&&LETTER.test(t[w.van-1]))w.van--;while(w.tot<t.length&&LETTER.test(t[w.tot]))w.tot++;x={k,bron:{van:w.van,tot:w.tot},n:p.vast?1:null,maat:p.vast?{van:w.van,tot:w.tot}:null,hoogte:null,hoogteBron:null};werk.push(x)}
   vul(x,z,a);vorig=x;ver=0}
  if(!raak&&vorig&&!neg&&ver++<2)vul(vorig,z,a)}
 const na=g?t.slice(g.tot):'',nm=zoek(/^[\s,.!]*(?:van\s)?((?:[A-ZÀ-Ý][\wà-ÿ'-]+|van|de|der|den|el)(?:[ ]+(?:[A-ZÀ-Ý][\wà-ÿ'-]+|van|de|der|den|el)){0,4})/,na,g?.tot??0),ik=nm?null:zoek(/(?:mijn\snaam\sis|ik\sben)\s((?:[A-ZÀ-Ý][\wà-ÿ'-]+)(?:\s(?:van|de|der|den|[A-ZÀ-Ý][\wà-ÿ'-]+)){0,3})/,t),N=nm||ik;
 // adres: met een straatwoord altijd goed; zonder straatwoord alleen als er na het nummer geen ding volgt ("Graag 3 bomen" is geen adres)
 const HUIS="\\s\\d{1,4}(?:\\s?[a-zA-Z]\\b)?",PLAATS="(?:,?\\s(?:in|te)?\\s?(?:\\d{4}\\s?[A-Z]{2}\\s)?([A-ZÀ-Ý][\\wà-ÿ-]+(?:\\s[A-ZÀ-Ý][\\wà-ÿ-]+)?))?";
 const ad=zoek(new RegExp("\\b((?:[A-ZÀ-Ý][\\wà-ÿ'-]*\\s){0,2}[A-ZÀ-Ý][\\wà-ÿ'-]*(?:straat|laan|weg|plein|kade|hof|pad|dijk|gracht|singel|steeg|dreef|park|plantsoen|erf|markt|wal)"+HUIS+")"+PLAATS),t)
  ||zoek(new RegExp("\\b((?:[A-ZÀ-Ý][\\wà-ÿ'-]*\\s?){1,3}"+HUIS+")(?=\\s*(?:$|[.,;!?\\n]|(?:in|te)\\s+[A-ZÀ-Ý]|\\d{4}\\s?[A-Z]{2}\\b))"+PLAATS),t)||null;
 const dg=zoek(new RegExp('(?:liefst\\s(?:op\\s)?)?\\b('+DAGEN.join('|')+')(?:ochtend|middag)?\\b','i'),t),mt=zoek(/(?:voor|in|eind|begin|half)\s(januari|februari|maart|april|mei|juni|juli|augustus|september|oktober|november|december)/i,t);
 return{werk,naam:N&&{tekst:N.m[1].trim(),van:N.van+N.m[0].indexOf(N.m[1]),tot:N.tot},adres:ad&&{tekst:ad.m[0].trim(),van:ad.van,tot:ad.tot},dag:dg&&{nr:DAGEN.indexOf(dg.m[1].toLowerCase()),deel:/ochtend/i.test(dg.m[0])?'ochtend':/middag/i.test(dg.m[0])?'middag':'',van:dg.van,tot:dg.tot},maand:mt&&{tekst:mt.m[0],van:mt.van,tot:mt.tot}}}
export function offerte(L,vul={}){
 const regels=[],open=[];
 for(const w of L.werk){const p=LIJST[w.k],n=vul[w.k]?.n??w.n,h=vul[w.k]?.hoogte??w.hoogte;
  if(n==null||!(n>0)||!Number.isFinite(n)){open.push({k:w.k,wat:'maat',vraag:p.per==='stuk'?'Hoeveel stuks?':p.per==='m'?'Hoeveel meter?':'Hoeveel vierkante meter?'});regels.push({k:w.k,naam:p.naam,n:null,per:p.per,bedrag:null,bron:w});continue}
  if(p.vraag==='hoogte'&&h==null)open.push({k:w.k,wat:'hoogte',vraag:'Hoe hoog?'});
  const extra=p.toeslag&&h>p.hoog?p.toeslag:0,stuk=Math.round(p.prijs*(1+extra));
  regels.push({k:w.k,naam:p.naam,n,per:p.per,stuk,hoogte:h,extra,bedrag:Math.max(p.min||0,Math.round(stuk*n)),uur:p.uur*n,let:p.let,richt:p.vraag==='hoogte'&&h==null,bron:w})}
 if(regels.length)regels.push({k:'rit',naam:VOORRIJ.naam,n:1,per:'keer',stuk:VOORRIJ.bedrag,bedrag:VOORRIJ.bedrag,uur:VOORRIJ.uur});
 const totaal=regels.reduce((s,r)=>s+(r.bedrag||0),0),uren=regels.reduce((s,r)=>s+(r.uur||0),0);
 if(!L.naam)open.push({wat:'naam',vraag:'Hoe heet de klant?'});if(!L.adres)open.push({wat:'adres',vraag:'Waar is de tuin?'});
 return{regels,totaal,btw:Math.round(totaal*21/121),open,dagen:Math.max(.5,Math.ceil(uren/8*2)/2),vast:!open.some(o=>o.k),leeg:!L.werk.length}}
// eerste vrije plek voor een meetbezoek; agenda: [{dag:'2027-01-05',van:9,tot:11}]
export function plek(agenda,vandaag,wens){const iso=d=>d.toISOString().slice(0,10),b=new Date(vandaag+'T12:00:00Z');let val=null;
 for(let i=1;i<=21;i++){const d=new Date(+b+i*864e5),w=d.getUTCDay();if(w===0||(w===6&&wens?.nr!==6))continue;
  for(const u of[9,10,11,13,14,15,16]){if(wens?.deel==='ochtend'&&u>11||wens?.deel==='middag'&&u<13)continue;if(agenda.some(x=>x.dag===iso(d)&&u<x.tot&&x.van<u+1))continue;const p={dag:iso(d),van:u,tot:u+1};if(!wens||wens.nr===w)return p;val??=p;break}}
 return val}
export const euro=c=>'€ '+(c/100).toLocaleString('nl-NL',{minimumFractionDigits:c%100?2:0,maximumFractionDigits:2});
