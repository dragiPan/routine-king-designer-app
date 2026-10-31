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
    doGet: global.doGet, doPost: global.doPost, napraviTabelu: global.napraviTabelu, jeMusko: global.jeMusko,
    granice: global.granice, ciljRpeInfo: global.ciljRpeInfo, formulaStatus: global.formulaStatus,
    SpreadsheetApp: usluge.SpreadsheetApp, DriveApp: usluge.DriveApp
  };
}

/* ---------- plan iz IO.izJson, isto sto salje forma iz dizajnera ---------- */
function saziPlan(plan) {
  return {
    klijent: { ime: (plan.klijent && plan.klijent.ime) || '', datum: (plan.klijent && plan.klijent.datum) || '', polGodine: (plan.klijent && plan.klijent.polGodine) || '' },
    nedelja: plan.nedelja || 8,
    treninzi: (plan.treninzi || []).map(t => ({
      naziv: t.naziv || '',
      feedback: t.feedback || [],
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
  Object.values(sb.DriveApp.getRootFolder()._podfolderi['Routine King Klijenti']._podfolderi['Marija Petrović']._fajlovi)[0]._tabela.getId()
));

const nazivi = ss.getSheets().map(s => s.ime);
t('ima Uputstvo, Nedelja 1-4, Merenja, Grafikoni (cela tabela, ne samo pocetak)',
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
console.log('\n3 · Nedelja: 10 kolona (bez Statusa), kućica Ciklus');

const n1 = ss.getSheetByName('Nedelja 1');
const n2 = ss.getSheetByName('Nedelja 2');
const zaglavlje = n1.getRange(1, 1, 1, 11).getValues()[0];
t('zaglavlje ima 10 kolona, poslednja je Ciklus (Status izbačen 17.10.2026)',
  zaglavlje[9] === 'Ciklus' && !zaglavlje[10], zaglavlje.join(' | '));
t('nigde u Nedelji nema formule (nema Status kolone)',
  !Object.keys(n1._mreza).some(k => n1._mreza[k].formula));

/* nadji prvi red prve vezbe i upisi test-podatke KAO klijentkinja */
const prviReplan = plan.treninzi[0].vezbe[0];
const nazivVezbe = prviReplan.naziv;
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

/* nedelja 2: ista vežba, druga kilaža, OVOG PUTA u ciklusu */
n2.getRange(2, 6).setValue(42);
n2.getRange(2, 7).setValue(maxPon);
n2.getRange(2, 8).setValue(7);
n2.getRange(2, 10).setValue(true);        // Ciklus = TRUE

/* kućica Ciklus i uslovno bojenje celog reda vežbe */
const celijaCiklus = n1.getRange(2, 10);
t('kolona 10 (prvi red vežbe) ima ugrađenu kućicu', !!n1._mreza['2,10'].checkbox);
t('nedelja 1: Ciklus je podrazumevano NEČEKIRANO (false)', n1._mreza['2,10'].value === false);
t('nedelja 2: Ciklus je postavljen na TRUE (test ga upisao)', n2._mreza['2,10'].value === true);

const pravilaN1 = n1._pravila || [];
const cikRule = pravilaN1.find(p => p.formula && p.formula.includes('$J$2'));
t('postoji pravilo koje boji ceo red kad je $J$2=TRUE', !!cikRule, JSON.stringify(pravilaN1.map(p => p.formula || p.tekst)));
t('pravilo pokriva ceo red (kolone 1-10), ne samo kućicu',
  !!cikRule && cikRule.rasponi[0].nc === 10 && cikRule.rasponi[0].c === 1,
  cikRule && ('r=' + cikRule.rasponi[0].r + ' c=' + cikRule.rasponi[0].c +
              ' nr=' + cikRule.rasponi[0].nr + ' nc=' + cikRule.rasponi[0].nc));
t('nema pravila boja za Status', !pravilaN1.some(p => p.tekst));

/* ============================================================ */
/* ============================================================ */
console.log('\n5 · Feedback (17.10.2026): jedna kartica posle Uputstva, ne blok ispod svakog treninga');

const t1Feedback = plan.treninzi[0].feedback || [];
t('test-plan ima feedback pitanja za prvi trening (test ima smisla)', t1Feedback.length > 0, t1Feedback.length);

/* Nedelja vise NEMA feedback blokova */
const poslednjiRedN1 = n1.getLastRow();
let imaFbUNedelji = false;
for (let r = 2; r <= poslednjiRedN1; r++) {
  if (String(n1.getRange(r, 1).getValue()).startsWith('Feedback') ||
      t1Feedback.includes(n1.getRange(r, 2).getValue())) imaFbUNedelji = true;
}
t('Nedelja nema feedback blok ni pitanja iz plana', !imaFbUNedelji);

const nazivi2 = ss.getSheets().map(s => s.ime);
t('kartica Feedback postoji', nazivi2.includes('Feedback'), nazivi2.join(', '));
t('Feedback je odmah posle Uputstva, pre Nedelje 1',
  nazivi2[0] === 'Uputstvo' && nazivi2[1] === 'Feedback' && nazivi2[2] === 'Nedelja 1', nazivi2.join(', '));

const fb = ss.getSheetByName('Feedback');
if (fb) {
  const celF = (r, k) => fb._mreza[r + ',' + k] || {};
  t('naslov je "Feedback", Playfair Display, krem na navy',
    celF(1, 1).value === 'Feedback' && celF(1, 1).fontFamily === 'Playfair Display' &&
    celF(1, 1).fontColor === '#F6F1E7' && celF(1, 1).background === '#13213B',
    JSON.stringify(celF(1, 1)));
  t('podnaslov: obriši stari odgovor i upiši najnoviji, neobavezno',
    /obriši stari odgovor/.test(celF(2, 1).value) && /neobavezna/.test(celF(2, 1).value), celF(2, 1).value);

  const sveVrednosti = Object.keys(fb._mreza).map(k => String(fb._mreza[k].value || ''));
  t('NEMA kolona po nedeljama', !sveVrednosti.some(v => /^Nedelja \d/.test(v)), sveVrednosti.filter(v => /Nedelja/.test(v)).join(', '));
  t('nijedna ćelija van kolona A-C (jedna kolona za odgovor)',
    !Object.keys(fb._mreza).some(k => Number(k.split(',')[1]) > 3 && fb._mreza[k].value !== undefined));

  const kolB = [];
  for (let r = 1; r <= fb.getLastRow(); r++) kolB.push(String(celF(r, 2).value || ''));
  const sveFb = kolB.join(' | ');
  t('ima grupe Trening, Ishrana, Saradnja i utisci',
    ['Trening', 'Ishrana', 'Saradnja i utisci'].every(g => kolB.includes(g)), sveFb);
  t('pita za bolove, uživanje, napomene treneru, dodatne komentare',
    /bolove/.test(sveFb) && /uživala/.test(sveFb) && /Napomene treneru/.test(sveFb) && /Dodatni komentari/.test(sveFb));
  t('pita o obroku posebno, šta se svidelo, šta nije, šta da ubacim',
    /obroku posebno/.test(sveFb) && /najviše svidelo/.test(sveFb) && /nije svidelo/.test(sveFb) && /ubacim/.test(sveFb));
  t('ima pohvale i konstruktivnu kritiku', /Pohvale/.test(sveFb) && /Konstruktivna kritika/.test(sveFb));
  t('nijedno pitanje nije označeno kao obavezno (podrazumevano)', !/obavezno/.test(sveFb));

  const red = kolB.findIndex(x => /bolove/.test(x)) + 1;
  t('odgovor: belo polje u koloni C, prazno, prelama tekst',
    red > 0 && celF(red, 3).background === '#FFFFFF' && !celF(red, 3).value && celF(red, 3).wrap === true, red);
  t('pitanje je na krem pozadini (samo za čitanje)', red > 0 && celF(red, 2).background === '#F6F1E7');
  t('ceo list koristi Inter', celF(5, 3).fontFamily === 'Inter', celF(5, 3).fontFamily);

  /* pitanja iz dizajnera (treninzi[].feedback) idu ISPOD fiksnih */
  const kolA = kolB;
  const posSaradnja = kolA.indexOf('Saradnja i utisci');
  const posPlan = kolA.findIndex(x => / - pitanja za tvoj plan$/.test(x));
  t('postoji grupa "<trening> - pitanja za tvoj plan" posle fiksnih grupa',
    posPlan > posSaradnja && posSaradnja !== -1, kolA[posPlan]);
  t('sva pitanja prvog treninga iz plana su na kartici Feedback, ispod fiksnih',
    t1Feedback.every(p => kolA.indexOf(String(p).trim()) > posSaradnja),
    t1Feedback.filter(p => kolA.indexOf(String(p).trim()) <= posSaradnja).join(' | '));
  const sviIzPlana = [].concat(...plan.treninzi.map(tr => tr.feedback || [])).map(x => String(x).trim()).filter(Boolean);
  t('ponovljena pitanja iz plana se ne dupliraju',
    sviIzPlana.every(p => kolA.filter(x => x === p).length === 1));
  const zadnjiRed = fb.getLastRow();
  t('dodata pitanja imaju belo polje za odgovor kao i fiksna',
    celF(zadnjiRed, 3).background === '#FFFFFF' && celF(zadnjiRed, 2).background === '#F6F1E7');
}

/* word wrap: duga pitanja / nazivi vezbi / odgovori moraju da se prelome */
t('word wrap je uključen na redovima kartice (Napomena i ostale ćelije)',
  n1._mreza['2,9'] && n1._mreza['2,9'].wrap !== false &&
  Object.keys(n1._mreza).some(k => n1._mreza[k].wrap === true), 'wrap postavljen: ' +
  Object.keys(n1._mreza).filter(k => n1._mreza[k].wrap === true).length + ' ćelija');

/* ============================================================ */
console.log('\n6 · Merenja su SVAKODNEVNA; Struk/Kukovi ostaju upisiva svaki dan');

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

/* Struk/Kukovi: NEMA vise "dana merenja" (13.10.2026) - klijentkinja sama
   bira dan, svi dani su jednako otvoreni. Nedelje se razlikuju
   naizmenicnim tonom pozadine (blokovi od po 7 dana). */
const pravilaMer = merenja._pravila || [];
t('nema uslovnog formata koji izdvaja jedan dan merenja (nema MOD pravila)',
  !pravilaMer.some(p => p.formula && p.formula.includes('MOD(')),
  JSON.stringify(pravilaMer.map(p => p.formula)));
const bg = (red, kol) => merenja._mreza[red + ',' + kol] && merenja._mreza[red + ',' + kol].background;
t('nedelja 1 i nedelja 2 imaju RAZLIČIT ton (naizmenično svetlije/tamnije)',
  bg(2, 3) && bg(9, 3) && bg(2, 3) !== bg(9, 3), bg(2, 3) + ' vs ' + bg(9, 3));
t('nedelja 3 ima isti ton kao nedelja 1 (naizmenično)', bg(16, 3) === bg(2, 3), bg(16, 3) + ' vs ' + bg(2, 3));
t('svih 7 dana jedne nedelje ima isti ton (nijedan dan nije zasivljen/izdvojen)',
  [2, 3, 4, 5, 6, 7, 8].every(r => bg(r, 3) === bg(2, 3) && bg(r, 4) === bg(2, 4)));
t('ton važi za sve kolone unosa (Težina..Napomena), ne samo Struk/Kukovi',
  [2, 3, 4, 5, 6, 7].every(k => bg(2, k) === bg(2, 3)));

/* ============================================================ */
console.log('\n7 · Grafikoni: 5 merenja (sa interpolateNulls) + 1 napredak po vežbi sa 2 nezavisne linije');

const graf = ss.getSheetByName('Grafikoni');
t('napravljeno je tačno 6 grafikona', graf._grafikoni.length === 6, graf._grafikoni.length);

const naslovi = graf._grafikoni.map(g => g._opcije.title);
t('prvih 5 su merenja (težina, struk, kukovi, koraci, san)',
  /Težina/.test(naslovi[0]) && /Struk/.test(naslovi[1]) && /Kukovi/.test(naslovi[2]) &&
  /Koraci/.test(naslovi[3]) && /San/.test(naslovi[4]),
  JSON.stringify(naslovi));
t('prvih 5 grafikona referenciraju list Merenja',
  graf._grafikoni.slice(0, 5).every(g => g._range.every(r => r.sheet.ime === 'Merenja')));
t('Struk/Kukovi grafikoni imaju interpolateNulls (linija spaja nedeljne tačke preko praznina)',
  graf._grafikoni[1]._opcije.interpolateNulls === true &&
  graf._grafikoni[2]._opcije.interpolateNulls === true,
  JSON.stringify([graf._grafikoni[1]._opcije.interpolateNulls, graf._grafikoni[2]._opcije.interpolateNulls]));

t('6. grafikon je napredak po vežbi: van ciklusa i u ciklusu, svaki sam sa sobom',
  /Kilaža po nedeljama/.test(naslovi[5]) && /van ciklusa i u ciklusu/.test(naslovi[5]), naslovi[5]);
t('poslednji grafikon referencira SVOJ list (Grafikoni), ne Merenja',
  graf._grafikoni.slice(5).every(g => g._range.every(r => r.sheet.ime === 'Grafikoni')));
t('grafikon napretka je linijski sa DVE serije (van / u ciklusu)',
  graf._grafikoni[5]._tip === 'line' && graf._grafikoni[5]._opcije.colors.length === 2,
  graf._grafikoni[5]._tip + ' colors=' + JSON.stringify(graf._grafikoni[5]._opcije.colors));
t('grafikon napretka ima interpolateNulls (svaka linija preskače nedelje bez unosa)',
  graf._grafikoni[5]._opcije.interpolateNulls === true);
t('nema više stubičastog "van naspram u" poređenja proseka',
  !graf._grafikoni.some(g => g._tip === 'column'));

/* ============================================================ */
console.log('\n8 · Uputstvo: sadržaj je tačan (uključujući nove Status kategorije)');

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
t('Uputstvo NE pominje kolonu Status (izbačena 17.10.2026)', !/Kolona Status|Diži kilažu|Spusti kilažu/.test(spojeno));
t('objašnjava kolonu Ciklus', /kolona ciklus|ciklus.{0,80}kućicu|kućicu.{0,80}ciklus/i.test(spojeno.toLowerCase()) ||
  spojeno.includes('U ciklusu'));
t('kaže da ciklus ne menja plan', /ne menja u planu|ništa ne menja/i.test(spojeno));
t('kaže da su struk i kukovi jednom nedeljno', /JEDNOM NEDELJNO/.test(spojeno));
t('traži da klijentkinja izabere jedan dan i trudi se da ostane na njemu, ali dozvoljava drugi dan',
  /Izaberi jedan dan/.test(spojeno) && /nije problem/.test(spojeno) && /bar\s+jedno merenje/.test(spojeno));
t('NE tvrdi više da je dan merenja istaknut u brend boji', !/istaknut u brend boji/.test(spojeno));
t('kaže da su feedback pitanja NEOBAVEZNA (osim kad trener kaže) i da trener pregleda svake nedelje',
  /NEOBAVEZNA/.test(spojeno) && /posebno kažem/.test(spojeno) && /Svake nedelje pregledam/.test(spojeno));
t('kaže da se koraci i san takođe upisuju svaki dan', /koraci i san.{0,20}svaki dan/i.test(spojeno));
t('NE tvrdi da su Struk/Kukovi zaključani van dana merenja (sad je samo isticanje)',
  !/zasivljene na dane|osvetle se na dan/i.test(spojeno), spojeno.match(/zasivljene.{0,40}/i));
t('objašnjava karticu Feedback (posle uputstva, jedno polje, prepiši najnovijim)',
  /Kartica Feedback je odmah posle ovog uputstva/.test(spojeno) && /obriši stari odgovor/.test(spojeno) &&
  /do kraja nedelje/.test(spojeno));
t('Uputstvo počinje sa "👑 Routine King"', spojeno.includes('👑 Routine King'));
t('NE pominje više feedback ispod treninga', !/[Ff]eedback posle treninga/.test(spojeno));
const EM_DASH = String.fromCharCode(0x2014);
t('nema em dash u Uputstvu', !spojeno.includes(EM_DASH),
  spojeno.split(EM_DASH).length > 1 ? 'pronadjen em dash' : '');

/* ============================================================ */
console.log('\n9 · Prazan plan (bez imena, bez datuma) ne ruši ništa');

let pukao2 = null, rez3 = null;
try { rez3 = sb.napraviTabelu(saziPlan({ treninzi: [] })); } catch (e) { pukao2 = e; }
t('prazan plan ne ruši napraviTabelu', !pukao2, pukao2 && pukao2.message);
t('ime "Bez imena" kad klijent nema ime', rez3 && rez3.ime.includes('Bez imena'), rez3 && rez3.ime);

/* ============================================================ */
console.log('\n10 · Podaci: dva nezavisna niza po vežbi (van ciklusa / u ciklusu) (feedback redovi se NE mešaju)');

/* poziv #3 - simulira trenera koji klikne "Napravi tabelu" ponovo
   da OSVEŽI analitiku posle onoga sto je klijentkinja upisala */
let pukao3 = null;
try { sb.napraviTabelu(plan); } catch (e) { pukao3 = e; }
t('treći poziv (osvežavanje) ne ruši ništa', !pukao3, pukao3 && pukao3.message);

const podaci = ss.getSheetByName('Podaci');
t('Podaci postoji i skriven je', !!podaci && podaci._skriven === true);

const zaglPodaci = podaci.getRange(1, 1, 1, 1 + 4 + 4 + 1).getValues()[0];
t('zaglavlje Podaci: Vežba, V1..V4 (van ciklusa), U1..U4 (u ciklusu), ima ciklus',
  zaglPodaci[0] === 'Vežba' && zaglPodaci[1] === 'V1' && zaglPodaci[4] === 'V4' &&
  zaglPodaci[5] === 'U1' && zaglPodaci[8] === 'U4' && zaglPodaci[9] === 'Ima ciklus',
  zaglPodaci.join(' | '));

/* nadji red nase test-vezbe u Podaci */
const poslednjiRedPodaci = podaci.getLastRow();
let redVezbe = -1;
const naziviUPodaci = [];
for (let i = 2; i <= poslednjiRedPodaci; i++) {
  const naz = podaci.getRange(i, 1).getValue();
  if (naz) naziviUPodaci.push(naz);
  if (naz === nazivVezbe) redVezbe = i;
}
t('test-vežba se pojavljuje u Podaci', redVezbe !== -1, nazivVezbe);
t('feedback pitanja se NE pojavljuju kao lažne "vežbe" u Podaci',
  t1Feedback.every(pit => !naziviUPodaci.includes(pit)),
  naziviUPodaci.filter(n => t1Feedback.includes(n)).join(', '));

if (redVezbe !== -1) {
  const v = n => podaci.getRange(redVezbe, 1 + n).getValue();            // V<n>
  const u = n => podaci.getRange(redVezbe, 1 + 4 + n).getValue();        // U<n>
  t('nedelja 1 (van ciklusa): V1 = 40, U1 prazno', v(1) === 40 && u(1) === '', v(1) + ' / ' + u(1));
  t('nedelja 2 (u ciklusu): U2 = 42, V2 prazno - 42 NE ulazi u niz van ciklusa',
    u(2) === 42 && v(2) === '', v(2) + ' / ' + u(2));
  t('nedelje 3-4 bez unosa su prazne u OBA niza',
    v(3) === '' && v(4) === '' && u(3) === '' && u(4) === '');
  t('ima ciklus = true', podaci.getRange(redVezbe, 10).getValue() === true);
}

/* ============================================================ */
console.log('\n11 · Grafikoni: padajuća lista i INDEX/MATCH prema Podaci');

const grafPoZadnjemPozivu = ss.getSheetByName('Grafikoni');
/* dugme/celija za izbor vezbe: nadji red koji ima validaciju ka Podaci */
let celijaIzboraNadjena = null;
Object.keys(grafPoZadnjemPozivu._mreza).forEach(k => {
  const cel = grafPoZadnjemPozivu._mreza[k];
  if (cel.validation && cel.validation._opseg && cel.validation._opseg.sheet.ime === 'Podaci') {
    celijaIzboraNadjena = { kljuc: k, cel: cel };
  }
});
t('postoji padajuća lista vezana za Podaci (kolona A)',
  !!celijaIzboraNadjena && celijaIzboraNadjena.cel.validation._opseg.c === 1,
  celijaIzboraNadjena && ('list=' + celijaIzboraNadjena.cel.validation._opseg.sheet.ime +
    ' c=' + celijaIzboraNadjena.cel.validation._opseg.c));
t('padajuća lista dozvoljava samo vrednosti iz opsega (setAllowInvalid(false))',
  !!celijaIzboraNadjena && celijaIzboraNadjena.cel.validation._dozvoliNevazece === false);
t('padajuća lista ima podrazumevanu vrednost (nije prazna)',
  !!celijaIzboraNadjena && !!celijaIzboraNadjena.cel.value, celijaIzboraNadjena && celijaIzboraNadjena.cel.value);

/* staging: kolona "van ciklusa" vuca V1..V4, kolona "u ciklusu" vuca U1..U4 */
const formuleVan = [], formuleU = [];
Object.keys(grafPoZadnjemPozivu._mreza).forEach(k => {
  const f = grafPoZadnjemPozivu._mreza[k].formula;
  if (!f || !f.includes('INDEX(Podaci!')) return;
  const [rd, kol] = k.split(',').map(Number);
  if (kol === 2) formuleVan.push(f); else if (kol === 3) formuleU.push(f);
});
t('4 formule za van ciklusa (po nedelji) i 4 za u ciklusu',
  formuleVan.length === 4 && formuleU.length === 4, formuleVan.length + ' / ' + formuleU.length);
t('"van ciklusa" formule traže kolone 1..4 (V1..V4), "u ciklusu" kolone 5..8 (U1..U4)',
  formuleVan.every((f, i) => f.endsWith(',' + (i + 1) + '),"")')) &&
  formuleU.every((f, i) => f.endsWith(',' + (4 + i + 1) + '),"")')),
  formuleVan[0] + '  ||  ' + formuleU[0]);

/* staging formule: bar jedna sadrži INDEX(Podaci! i MATCH( */
let ima_index_match = false;
Object.keys(grafPoZadnjemPozivu._mreza).forEach(k => {
  const f = grafPoZadnjemPozivu._mreza[k].formula;
  if (f && f.includes('INDEX(Podaci!') && f.includes('MATCH(')) ima_index_match = true;
});
t('postoje INDEX/MATCH formule koje povlače podatke iz Podaci', ima_index_match);

/* ============================================================ */
console.log('\n13 · Pol klijenta: muškarac nema Ciklus, tekst je u muškom rodu (izbor iz polja "Pol / godine")');

const jm = tekst => sb.jeMusko({ klijent: { polGodine: tekst } });
const MUSKI = ['M / 31', 'M', 'Muški', 'muski', 'm', 'm/30'];
const ZENSKI = ['Ž / 28', 'Z', 'Ženski', 'zenski', '', 'Mirjana / 30'];
t('"M / 31", "M", "Muški", "muski", "m", "m/30" su MUŠKO', MUSKI.every(jm), JSON.stringify(MUSKI.map(jm)));
t('"Ž / 28", "Z", "Ženski", "zenski", prazno, "Mirjana" su ŽENSKO (podrazumevano)',
  ZENSKI.every(x => !jm(x)), JSON.stringify(ZENSKI.map(jm)));

const planM = JSON.parse(JSON.stringify(plan));
planM.klijent.ime = 'Marko Marković';
planM.klijent.polGodine = 'M / 31';
sb.napraviTabelu(planM);
const ssM = sb.SpreadsheetApp.open(sb.DriveApp.getFileById(
  Object.values(sb.DriveApp.getRootFolder()._podfolderi['Routine King Klijenti']._podfolderi['Marko Marković']._fajlovi)[0]._tabela.getId()
));
const nM1 = ssM.getSheetByName('Nedelja 1');
let kucicaM = 0, kucicaZ = 0;
Object.keys(nM1._mreza).forEach(k => { if (nM1._mreza[k].checkbox) kucicaM++; });
Object.keys(n1._mreza).forEach(k => { if (n1._mreza[k].checkbox) kucicaZ++; });
t('žena: ima kućice Ciklus (kontrola)', kucicaZ > 0, kucicaZ);
t('MUŠKARAC: NEMA nijednu kućicu Ciklus', kucicaM === 0, kucicaM);
t('MUŠKARAC: kolona Ciklus (10) je sakrivena', (nM1._skriveneKolone || []).includes(10), JSON.stringify(nM1._skriveneKolone));
t('žena: kolona Ciklus NIJE sakrivena', !(n1._skriveneKolone || []).includes(10));
const jeCiklusPravilo = p => p.formula && p.formula.indexOf('$J$') !== -1;
t('MUŠKARAC: nema uslovnog bojenja reda ciklusom', !(nM1._pravila || []).some(jeCiklusPravilo));
t('žena: ima bojenje reda ciklusom (kontrola)', (n1._pravila || []).some(jeCiklusPravilo));
t('MUŠKARAC: Nedelja ima isti raspored kolona (Ciklus sakriven, ne obrisan)', nM1._mreza['1,10'] && nM1._mreza['1,10'].value === 'Ciklus');

const upM = ssM.getSheetByName('Uputstvo');
const tekstM = Object.keys(upM._mreza).map(k => upM._mreza[k].value).filter(v => typeof v === 'string').join(' | ');
t('Uputstvo (M) nema "Kolona Ciklus" ni ciklus uopšte', !/Kolona Ciklus|menstrual|U ciklusu/i.test(tekstM));
t('Uputstvo (M) je u muškom rodu: "koristio", "uradio", "Mogao si", "osećao"',
  /koristio/.test(tekstM) && /uradio/.test(tekstM) && /Mogao si/.test(tekstM) && /osećao/.test(tekstM));
const zenskiOblici = /koristila|uradila|Mogla si|nisi stigla|odradila/;
t('Uputstvo (M) NEMA ženske oblike (koristila, uradila, Mogla si, stigla, odradila)',
  !zenskiOblici.test(tekstM), (tekstM.match(zenskiOblici) || [''])[0]);
t('Uputstvo (M) kaže samo KG, Odrađeno, RPE i Napomena (bez Ciklus)', /KG, Odrađeno, RPE i Napomena\./.test(tekstM));
t('Uputstvo (Ž) i dalje ima Kolona Ciklus, "Mogla si", "koristila" (kontrola)',
  /Kolona Ciklus/.test(spojeno) && /Mogla si/.test(spojeno) && /koristila/.test(spojeno));

const fbM = ssM.getSheetByName('Feedback');
const tekstFbM = Object.keys(fbM._mreza).map(k => String(fbM._mreza[k].value || '')).join(' | ');
t('Feedback (M): pitanja u muškom rodu (osećao, uživao), bez ženskih oblika',
  /osećao/.test(tekstFbM) && /uživao/.test(tekstFbM) && !/osećala|uživala/.test(tekstFbM));

const grM = ssM.getSheetByName('Grafikoni');
const grafProgM = grM._grafikoni[grM._grafikoni.length - 1];
t('Grafikon napretka (M): jedna linija, bez "u ciklusu"',
  grafProgM._opcije.colors.length === 1 && !/ciklus/i.test(grafProgM._opcije.title), JSON.stringify(grafProgM._opcije));
t('Grafikoni (M): nema pomoćne kolone "U ciklusu"',
  !Object.keys(grM._mreza).some(k => grM._mreza[k].value === 'U ciklusu'));

/* ============================================================ */
console.log('\n12 · doGet / doPost rade');

/* NAMERNO poslednja sekcija: ucitajKodGs() zamenjuje global.DriveApp
   i global.SpreadsheetApp svezim, praznim lažnim Drive-om, pa bi
   sledeći poziv sb.napraviTabelu(...) posle ovoga tiho radio nad
   TIM praznim svetom umesto nad "ss" koji smo gradili od sekcije 2 -
   otkriveno tako što je sekcija 10 prijavila prazne KG vrednosti kad
   je ovaj blok bio pre nje. */
let sb2 = ucitajKodGs();
const provera = sb2.doGet({});
t('doGet bez parametara vraća proveru veze', provera.getContent().includes('Routine King veza radi'));

const post = sb2.doPost({ parameter: { data: JSON.stringify(saziPlan(punPlan)) } });
t('doPost vraća stranicu sa linkom', post.getContent().includes('Tabela je napravljena'));

t('doPost (žena) javlja: ŽENSKA tabela + primljeni pol + verzija koda',
  /ŽENSKA tabela/.test(post.getContent()) && /Verzija koda/.test(post.getContent()), post.getContent().slice(-300));
const punPlanM = saziPlan(punPlan); punPlanM.klijent.ime = 'Pera Peric'; punPlanM.klijent.polGodine = 'M / 38';
const postM = sb2.doPost({ parameter: { data: JSON.stringify(punPlanM) } });
t('doPost (muškarac "M / 38") javlja: MUŠKA tabela i primljeni pol "M / 38"',
  /MUŠKA tabela/.test(postM.getContent()) && /M \/ 38/.test(postM.getContent()), postM.getContent().slice(-300));
t('doGet ("Proveri vezu") prikazuje verziju koda', /Verzija koda/.test(sb2.doGet({}).getContent()));

const postM2 = sb2.doPost({ parameter: { data: JSON.stringify(punPlanM) } });
t('drugi poziv za ISTU tabelu: upozorava da je tabela VEĆ POSTOJALA i da kartice nisu menjane',
  /VEĆ POSTOJALA/.test(postM2.getContent()) && /obriši staru tabelu/.test(postM2.getContent()),
  postM2.getContent().slice(-400));
t('drugi poziv NE tvrdi lažno "Napravljena je MUŠKA tabela"', !/Napravljena je <b>MUŠKA/.test(postM2.getContent()));
t('prvi poziv (nova tabela) NEMA upozorenje', !/VEĆ POSTOJALA/.test(postM.getContent()));

/* tabela napravljena PRE preimenovanja (DPX Klijenti / <ime> / DPX - ...)
   se i dalje pronalazi - ne pravi se duplikat pod novim imenom */
const planStari = saziPlan(punPlan); planStari.klijent.ime = 'Stara Klijentkinja';
const oznakaStari = '2026-09';
const stariFolder = sb2.DriveApp.getRootFolder().createFolder('DPX Klijenti').createFolder('Stara Klijentkinja');
const staraSS = sb2.SpreadsheetApp.create('DPX - Stara Klijentkinja - Trening - ' + oznakaStari);
stariFolder.addFile(sb2.DriveApp.getFileById(staraSS.getId()));
const rezStari = sb2.napraviTabelu(planStari);
t('stara DPX tabela se pronalazi i osvežava (isti url, bez duplikata)',
  rezStari.url === staraSS.getUrl() && rezStari.vecPostojala === true, JSON.stringify(rezStari));
const noviFolderStari = (sb2.DriveApp.getRootFolder()._podfolderi['Routine King Klijenti'] || { _podfolderi: {} })
  ._podfolderi['Stara Klijentkinja'];
t('pod novim folderom nije napravljena nova tabela za staru klijentkinju',
  !noviFolderStari || Object.keys(noviFolderStari._fajlovi).length === 0);

/* isti trening dva puta u rasporedu -> dve sekcije u Nedelji, sa (1/2) i (2/2) */
const planDvaput = saziPlan(punPlan);
planDvaput.klijent.ime = 'Dvaput Nedeljno';
planDvaput.treninzi = [planDvaput.treninzi[0]];
const nazivT = planDvaput.treninzi[0].naziv;
planDvaput.raspored = [
  { dan: 'Ponedeljak', trening: nazivT }, { dan: 'Utorak', trening: 'Odmor' },
  { dan: 'Četvrtak', trening: ' ' + nazivT.toLowerCase() + ' ' }, { dan: 'Nedelja', trening: 'Odmor' }
];
sb2.napraviTabelu(planDvaput);
const ssD = sb2.SpreadsheetApp.open(sb2.DriveApp.getFileById(
  Object.values(sb2.DriveApp.getRootFolder()._podfolderi['Routine King Klijenti']._podfolderi['Dvaput Nedeljno']._fajlovi)[0]._tabela.getId()
));
const nD = ssD.getSheetByName('Nedelja 1');
const kolA = [...new Set(nD.getRange(2, 1, nD.getLastRow() - 1, 1).getValues().map(r => r[0]).filter(Boolean))];
t('isti trening 2x u rasporedu daje DVE sekcije u Nedelji', kolA.length === 2, kolA.join(' | '));
t('sekcije su označene samo (1/2) i (2/2), bez dana',
  kolA[0] === nazivT + ' (1/2)' && kolA[1] === nazivT + ' (2/2)', JSON.stringify(kolA));
const brSerijaT = planDvaput.treninzi[0].vezbe.reduce((a, v) => a + v.serije.length, 0);
t('svaka sekcija ima sve serije treninga', nD.getLastRow() - 1 === 2 * brSerijaT, (nD.getLastRow() - 1) + ' vs ' + 2 * brSerijaT);

const losRezultat = sb2.doPost({ parameter: { data: 'nije json' } });
t('doPost sa neispravnim JSON-om vraća stranicu greške, ne puca', losRezultat.getContent().includes('Nije uspelo'));

console.log('\n─────────────────────────────');
console.log(ok + ' prošlo, ' + fail + ' palo');
process.exit(fail ? 1 : 0);
