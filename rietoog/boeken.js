// Rekenhart van Rietoog: data, prijs, betaalplan, factuur en agenda. Geen scherm, alleen regels. Bedragen in centen.
export const HUIS={naam:'Rietoog',max:6,schoonmaak:8500,belastingPpn:225,borg:20000,aanbetaling:.3,restDagen:30,btw:21,
 tarief:{winter:14500,lente:16500,zomer:21500,herfst:15500},weekend:3000,min:{winter:2,lente:2,zomer:3,herfst:2}};
export const EXTRA={linnen:{naam:'Bedlinnen',prijs:1250,per:'gast'},hout:{naam:'Mand haardhout',prijs:1800,per:'keer'},boot:{naam:'Roeiboot',prijs:3500,per:'nacht',seizoen:['lente','zomer','herfst']},hond:{naam:'Hond mee',prijs:2500,per:'keer'}};
const DAG=864e5;
export const naar=s=>{const m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(s||'');if(!m)return NaN;const t=Date.UTC(+m[1],m[2]-1,+m[3]);return iso(t)===s?t:NaN};
export const iso=t=>new Date(t).toISOString().slice(0,10);
export const plus=(s,n)=>iso(naar(s)+n*DAG);
export const nachten=(a,b)=>Math.round((naar(b)-naar(a))/DAG);
export const seizoen=s=>{const m=+s.slice(5,7);return m<3||m>11?'winter':m<6?'lente':m<9?'zomer':'herfst'};
export const euro=c=>(c<0?'- ':'')+'€ '+(Math.abs(c)/100).toLocaleString('nl-NL',{minimumFractionDigits:c%100?2:0,maximumFractionDigits:2});
// aankomst telt mee, vertrekdag niet: wisselen op dezelfde dag mag
export const overlapt=(a,b)=>a.van<b.tot&&b.van<a.tot;
export const bezet=(dag,lijst)=>lijst.some(x=>x.van<=dag&&dag<x.tot);
export function controle(k,lijst,vandaag){
 const n=nachten(k.van,k.tot);
 if(!(n>0))return'Kies een aankomst en een vertrek.';
 if(k.van<vandaag)return'Deze aankomst is al voorbij.';
 if(lijst.some(x=>overlapt(k,x)))return'Een van deze nachten is al bezet.';
 const m=HUIS.min[seizoen(k.van)];if(n<m)return`In deze periode blijf je minimaal ${m} nachten.`;
 if(!Number.isInteger(k.gasten)||k.gasten<1||k.gasten>HUIS.max)return`Er passen 1 tot ${HUIS.max} gasten in het huis.`;
 if((k.extras||[]).some(e=>!EXTRA[e]))return'Deze extra bestaat niet.';
 if((k.extras||[]).some(e=>EXTRA[e].seizoen&&!EXTRA[e].seizoen.includes(seizoen(k.van))))return'De roeiboot ligt in de winter binnen.';
 return''}
export function prijs(k){
 const n=nachten(k.van,k.tot),per={};
 for(let i=0;i<n;i++){const d=plus(k.van,i),w=new Date(naar(d)).getUTCDay(),b=HUIS.tarief[seizoen(d)]+(w===5||w===6?HUIS.weekend:0);per[b]=(per[b]||0)+1}
 const regels=Object.entries(per).map(([b,a])=>({naam:a===1?'1 nacht':`${a} nachten`,stuk:+b,aantal:a,bedrag:b*a,btw:HUIS.btw}));
 regels.push({naam:'Schoonmaak',bedrag:HUIS.schoonmaak,btw:HUIS.btw},{naam:'Toeristenbelasting',bedrag:HUIS.belastingPpn*n*k.gasten,btw:null});
 for(const e of new Set(k.extras||[])){const x=EXTRA[e],a=x.per==='gast'?k.gasten:x.per==='nacht'?n:1;regels.push({naam:x.naam,bedrag:x.prijs*a,aantal:a,btw:HUIS.btw,extra:e})}
 const totaal=regels.reduce((s,r)=>s+r.bedrag,0),met=regels.filter(r=>r.btw).reduce((s,r)=>s+r.bedrag,0);
 return{nachten:n,regels,totaal,vanaf:totaal-regels.filter(r=>r.extra).reduce((s,r)=>s+r.bedrag,0),btw:Math.round(met*HUIS.btw/(100+HUIS.btw))}}
export function betaalplan(k,vandaag){
 const t=prijs(k).totaal,r=plus(k.van,-HUIS.restDagen);
 if(r<=vandaag)return[{naam:'Alles nu',bedrag:t,op:vandaag}];
 const a=Math.round(t*HUIS.aanbetaling);return[{naam:'Aanbetaling nu',bedrag:a,op:vandaag},{naam:'Rest',bedrag:t-a,op:r}]}
export const factuurnummer=(jaar,lijst)=>`${jaar}-${String(1+Math.max(0,...lijst.filter(x=>x.factuur?.startsWith(jaar+'-')).map(x=>+x.factuur.slice(5)))).padStart(3,'0')}`;
// agenda uitwisselen met Airbnb en Booking: alleen bezette dagen, dus geen namen in het bestand
export const naarIcal=(lijst,nu='20270101T000000Z')=>['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Rietoog//NL',...lijst.flatMap(x=>['BEGIN:VEVENT',`UID:${x.id||x.van+x.tot}@rietoog`,`DTSTAMP:${nu}`,`DTSTART;VALUE=DATE:${x.van.replace(/-/g,'')}`,`DTEND;VALUE=DATE:${x.tot.replace(/-/g,'')}`,'SUMMARY:Bezet','END:VEVENT']),'END:VCALENDAR',''].join('\r\n');
export function uitIcal(t,bron){
 const s=t.replace(/\r?\n[ \t]/g,'');if(!/^BEGIN:VCALENDAR/.test(s.trim()))throw Error('Dit is geen agendabestand.');
 return[...s.matchAll(/BEGIN:VEVENT([\s\S]*?)END:VEVENT/g)].map(([,b])=>{const g=k=>{const m=new RegExp(`^${k}[^:\\r\\n]*:(\\d{4})(\\d\\d)(\\d\\d)`,'m').exec(b);return m?`${m[1]}-${m[2]}-${m[3]}`:''};const van=g('DTSTART');return{van,tot:g('DTEND')||(van&&plus(van,1)),bron}}).filter(x=>x.van&&x.tot>x.van)}
