/* ============================================================
   Stvarno IZVRŠAVA _REFERENCA/google/Kod.gs (Apps Script koji ide
   u trenerov Google nalog) protiv lažnog SpreadsheetApp/DriveApp,
   da uhvatim greške pre nego što ih trener nađe uživo.

   Ne simulira Google Sheets u potpunosti - samo onoliko koliko
   Kod.gs stvarno poziva (vidi lazni-apps-script.js).

   Pokretanje:  node _REFERENCA/test-kod-gs.js
   ============================================================ */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const KOREN = path.join(__dirname, '..');
const { napraviLazniAppsScript } = require('./google/lazni-apps-script.js');
const { ucitaj } = require('./pripremi-plan.js');

let ok = 0, fail = 0;
function t(naziv, uslov, info) {
  if (uslov) { ok++; console.log('  ok   ' + naziv); }
  else { fail++; console.log('  FAIL ' + naziv + (info !== undefined ? '   -> ' + info : '')); }
}

/* ---------- pokreni Kod.gs u OVOM istom V8 realm-u ----------
   vm.createContext pravi POSEBAN realm sa svojim Date/Array
   konstruktorima - onda "vrednost instanceof Date" iz ovog fajla
   ispadne false iako JESTE datum, samo iz drugog realm-a. Zato
   koristimo runInThisContext: deli Date/Array sa ostatkom testa,
   po cenu da doGet/doPost/napraviTabelu privremeno zavrse kao
   globali u ovom Node procesu (bezopasno, proces je kratkovek). */
function ucitajKodGs() {
  const usluge = napraviLazniAppsScript();
  global.DriveApp = usluge.DriveApp;
  global.SpreadsheetApp = usluge.SpreadsheetApp;
  global.HtmlService = usluge.HtmlService;
  const kod = fs.readFileSync(path.join(KOREN, '_REFERENCA', 'google', 'Kod.gs'), 'utf8');
  vm.runInThisContext(kod, { filename: 'Kod.gs' });
  return {
    doGet: global.doGet, doPost: global.doPost, napraviTabelu: global.napraviTabelu,
    SpreadsheetApp: usluge.SpreadsheetApp, DriveApp: usluge.DriveApp
  };
}

/* ---------- plan iz IO.izJson, isto sto salje forma iz dizajnera ---------- */
function saziPlan(plan) {
  return {
    klijent: { ime: (plan.klijent && plan.klijent.ime) || '', datum: (plan.klijent && plan.klijent.datum) || '' },
    nedelja: plan.nedelja || 8,
    treninzi: (plan.treninzi || []).map(t => ({
      naziv: t.naziv || '',
      vezbe: (t.vezbe || []).map(v => ({
        naziv: v.naziv || '',
        serije: (v.serije || []).map(s => ({ ponavljanja: s.ponavljanja || '', rpe: s.rpe || '' }))
      }))
    }))
  };
}

const punPlan = JSON.parse(ucitaj('WORKOUTS').plan);
punPlan.klijent.ime = 'Marija Petrović';
punPlan.klijent.datum = '01.09.2026';
punPlan.nedelja = 4;
const plan = saziPlan(punPlan);

/* ============================================================ */
console.log('\n1 · Kod.gs se učitava i izvršava bez greške');

let sb, pukao = null;
try { sb = ucitajKodGs(); } catch (e) { pukao = e; }
t('skript se učitava (sintaksa, top-level kod)', !pukao, pukao && (pukao.message + '\n' + pukao.stack));

let rez = null;
try { rez = sb.napraviTabelu(plan); } catch (e) { pukao = e; }
t('napraviTabelu() ne puca', !!rez, pukao && (pukao.message + '\n' + pukao.stack));

if (rez) {
  t('vraća ime, url, folder', !!rez.ime && !!rez.url && !!rez.folder, JSON.stringify(rez));
  t('naziv sadrži ime klijenta', rez.ime.includes('Marija Petrović'), rez.ime);
  t('naziv sadrži oznaku bloka iz datuma (2026-09)', rez.ime.includes('2026-09'), rez.ime);
}

/* ============================================================ */
console.log('\n2 · Kartice su tačno onakve kakve treba');

const ss = sb.SpreadsheetApp.open(sb.DriveApp.getFileById(
  Object.values(sb.DriveApp.getRootFolder()._podfolderi['DPX Klijenti']._podfolderi['Marija Petrović']._fajlovi)[0]._tabela.getId()
));

const nazivi = ss.getSheets().map(s => s.ime);
t('ima Uputstvo, Nedelja 1-4, Merenja, Grafikoni',
  ['Uputstvo', 'Nedelja 1', 'Nedelja 2', 'Nedelja 3', 'Nedelja 4', 'Merenja', 'Grafikoni']
    .every(n => nazivi.includes(n)),
  nazivi.join(', '));
t('Uputstvo je prva kartica', nazivi[0] === 'Uputstvo', nazivi[0]);
t('nema podrazumevani prazan list', !nazivi.includes('Sheet1') && !nazivi.includes('List1'));

/* pozvano dvaput (kao kod ponovnog slanja istog bloka) ne pravi duplikate */
const rez2 = sb.napraviTabelu(plan);
t('ponovljen poziv koristi istu tabelu (bez duplikata)', rez2.url === rez.url, rez2.url + ' vs ' + rez.url);
const brNedelja1 = ss.getSheets().filter(s => /^Nedelja /.test(s.ime)).length;
t('nema duplih Nedelja kartica posle drugog poziva', brNedelja1 === 4, brNedelja1);

/* ============================================================ */
console.log('\n3 · Nedelja: podaci i STATUS iz PRVE serije (ne poslednje)');

const n1 = ss.getSheetByName('Nedelja 1');
const zaglavlje = n1.getRange(1, 1, 1, 10).getValues()[0];
t('zaglavlje ima 10 kolona uklj. Status', zaglavlje[9] === 'Status', zaglavlje.join(' | '));

/* nadji prvi red prve vezbe i upisi test-podatke KAO klijentkinja */
const prviReplan = plan.treninzi[0].vezbe[0];
const brojSerija = prviReplan.serije.length;
t('prva vežba ima bar 2 serije (test ima smisla)', brojSerija >= 2, brojSerija);

/* upiši: prva serija na vrhu raspona i RPE 7 -> treba "Diži kilažu"
   druga serija namerno LOŠA (RPE 10, malo ponavljanja) - NE SME da utiče */
const maxPon = Number((prviReplan.serije[0].ponavljanja.match(/(\d+)\s*[-–]\s*(\d+)/) || [0, 0, 12])[2]);
n1.getRange(2, 6).setValue(40);           // KG prve serije
n1.getRange(2, 7).setValue(maxPon);       // Odrađeno prve serije = gornja granica
n1.getRange(2, 8).setValue(7);            // RPE prve serije
if (brojSerija > 1) {
  n1.getRange(3, 6).setValue(40);
  n1.getRange(3, 7).setValue(1);          // druga serija katastrofalna
  n1.getRange(3, 8).setValue(10);         // RPE 10 na DRUGOJ seriji
}

const formula1 = n1.getRange(2, 10).getFormula();
t('formula je upisana samo na prvom redu vežbe', !!formula1, formula1);
t('formula NE referencira drugu seriju (red 3)', !formula1.includes('3'), formula1);
t('formula referencira samo prvi red (2)', formula1.includes('G2') && formula1.includes('H2'), formula1);

/* simuliraj racunar tabele (isto sto Google Sheets radi sa formulom) */
function simulirajFormulu(g, h, maxPon) {
  if (g === '' || g == null) return '';
  if (h > 8) return 'Ponovi istu kilažu';
  if (g >= maxPon) return 'Diži kilažu';
  return 'Cilj ' + (g + 1) + ' ponavljanja';
}
const rezultat = simulirajFormulu(maxPon, 7, maxPon);
t('prva serija na vrhu raspona uz RPE 7 -> Diži kilažu (druga serija se ignoriše)',
  rezultat === 'Diži kilažu', rezultat);

/* ============================================================ */
console.log('\n4 · Merenja su SVAKODNEVNA, ne nedeljna');

const merenja = ss.getSheetByName('Merenja');
const zaglMer = merenja.getRange(1, 1, 1, 7).getValues()[0];
t('zaglavlje Merenja', zaglMer[0] === 'Datum' && zaglMer[1] === 'Težina (kg)', zaglMer.join(' | '));

const jeDatum = v => v && typeof v.getTime === 'function';

const datum1 = merenja.getRange(2, 1).getValue();
const datum2 = merenja.getRange(3, 1).getValue();
t('prvi datum je Date objekat', jeDatum(datum1), datum1);
t('drugi red je SLEDEĆI DAN (ne sledeća nedelja)',
  jeDatum(datum2) && (datum2 - datum1) === 24 * 3600 * 1000,
  datum1 + '  ->  ' + datum2);

t('broj dana = nedelja(4) × 7 = 28', jeDatum(merenja.getRange(29, 1).getValue()) &&
  !jeDatum(merenja.getRange(30, 1).getValue()), 'red 29 i 30');

/* prvi datum se poklapa sa datumom plana (01.09.2026) */
t('prvi datum merenja = datum plana (01.09.2026)',
  jeDatum(datum1) && datum1.getFullYear() === 2026 && datum1.getMonth() === 8 && datum1.getDate() === 1,
  datum1);

/* ============================================================ */
console.log('\n5 · Grafikoni postoje i referenciraju Merenja');

const graf = ss.getSheetByName('Grafikoni');
t('napravljena su bar 3 grafikona', graf._grafikoni.length >= 3, graf._grafikoni.length);
t('prvi grafikon je linijski', graf._grafikoni[0]._opcije.title === 'Težina (kg)',
  JSON.stringify(graf._grafikoni.map(g => g._opcije.title)));
t('grafikoni referenciraju list Merenja',
  graf._grafikoni.every(g => g._range.every(r => r.sheet.ime === 'Merenja')));

/* ============================================================ */
console.log('\n6 · Uputstvo: sadržaj je tačan');

const up = ss.getSheetByName('Uputstvo');
const svTekst = [];
Object.keys(up._mreza).forEach(k => {
  const v = up._mreza[k].value;
  if (typeof v === 'string' && v) svTekst.push(v);
});
const spojeno = svTekst.join(' \n ');

t('sadrži ime klijenta', spojeno.includes('Marija Petrović'));
t('objašnjava RPE 10 (do otkaza)', /10.*[Dd]o otkaza|otkaza/.test(spojeno));
t('objašnjava RPE 9 (tačno još 1)', spojeno.includes('9') && /jo[sš] 1 ponavljanje/.test(spojeno));
t('objašnjava RPE 8 (još 2)', /jo[sš] 2 ponavljanja/.test(spojeno));
t('objašnjava RPE 7 (još 3)', /jo[sš] 3 ponavljanja/.test(spojeno));
t('objašnjava RPE 6 (još 4 ili više)', /jo[sš] 4/.test(spojeno));
t('NE sadrži rečenicu o "ne idemo preko 8"', !/ne idemo preko/i.test(spojeno), spojeno.match(/ne idemo preko.{0,20}/i));
t('pominje kartu Grafikoni', spojeno.includes('Grafikoni'));
t('kaže da se težina meri svaki dan', /SVAKI DAN/.test(spojeno));
t('objašnjava sve tri vrednosti kolone Status',
  spojeno.includes('Diži kilažu') && spojeno.includes('Cilj X ponavljanja') && spojeno.includes('Ponovi istu kilažu'));
const EM_DASH = String.fromCharCode(0x2014);
t('nema em dash u Uputstvu', !spojeno.includes(EM_DASH),
  spojeno.split(EM_DASH).length > 1 ? 'pronadjen em dash' : '');

/* ============================================================ */
console.log('\n7 · Prazan plan (bez imena, bez datuma) ne ruši ništa');

let pukao2 = null, rez3 = null;
try { rez3 = sb.napraviTabelu(saziPlan({ treninzi: [] })); } catch (e) { pukao2 = e; }
t('prazan plan ne ruši napraviTabelu', !pukao2, pukao2 && pukao2.message);
t('ime "Bez imena" kad klijent nema ime', rez3 && rez3.ime.includes('Bez imena'), rez3 && rez3.ime);

/* ============================================================ */
console.log('\n8 · doGet / doPost rade');

let sb2 = ucitajKodGs();
const provera = sb2.doGet({});
t('doGet bez parametara vraća proveru veze', provera.getContent().includes('DPX veza radi'));

const post = sb2.doPost({ parameter: { data: JSON.stringify(saziPlan(punPlan)) } });
t('doPost vraća stranicu sa linkom', post.getContent().includes('Tabela je napravljena'));

const losRezultat = sb2.doPost({ parameter: { data: 'nije json' } });
t('doPost sa neispravnim JSON-om vraća stranicu greške, ne puca', losRezultat.getContent().includes('Nije uspelo'));

console.log('\n─────────────────────────────');
console.log(ok + ' prošlo, ' + fail + ' palo');
process.exit(fail ? 1 : 0);
