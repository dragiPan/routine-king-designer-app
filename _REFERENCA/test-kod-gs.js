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
  Object.values(sb.DriveApp.getRootFolder()._podfolderi['DPX Klijenti']._podfolderi['Marija Petrović']._fajlovi)[0]._tabela.getId()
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
console.log('\n3 · Nedelja: kolone, STATUS formula iz PRVE serije, kućica Ciklus');

const n1 = ss.getSheetByName('Nedelja 1');
const n2 = ss.getSheetByName('Nedelja 2');
const zaglavlje = n1.getRange(1, 1, 1, 11).getValues()[0];
t('zaglavlje ima 11 kolona: ... Ciklus, Status',
  zaglavlje[9] === 'Ciklus' && zaglavlje[10] === 'Status', zaglavlje.join(' | '));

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

const formula1 = n1.getRange(2, 11).getFormula();
t('formula je upisana samo na prvom redu vežbe (kolona Status = 11)', !!formula1, formula1);
t('formula NE referencira drugu seriju (red 3)', !formula1.includes('3'), formula1);
t('formula referencira samo prvi red (2)', formula1.includes('F2') && formula1.includes('G2') && formula1.includes('H2'), formula1);

/* kućica Ciklus i uslovno bojenje celog reda vežbe */
const celijaCiklus = n1.getRange(2, 10);
t('kolona 10 (prvi red vežbe) ima ugrađenu kućicu', !!n1._mreza['2,10'].checkbox);
t('nedelja 1: Ciklus je podrazumevano NEČEKIRANO (false)', n1._mreza['2,10'].value === false);
t('nedelja 2: Ciklus je postavljen na TRUE (test ga upisao)', n2._mreza['2,10'].value === true);

const pravilaN1 = n1._pravila || [];
const cikRule = pravilaN1.find(p => p.formula && p.formula.includes('$J$2'));
t('postoji pravilo koje boji ceo red kad je $J$2=TRUE', !!cikRule, JSON.stringify(pravilaN1.map(p => p.formula || p.tekst)));
t('pravilo pokriva ceo red (kolone 1-11), ne samo kućicu',
  !!cikRule && cikRule.rasponi[0].nc === 11 && cikRule.rasponi[0].c === 1,
  cikRule && ('r=' + cikRule.rasponi[0].r + ' c=' + cikRule.rasponi[0].c +
              ' nr=' + cikRule.rasponi[0].nr + ' nc=' + cikRule.rasponi[0].nc));
t('status-obojena pravila dolaze PRE pravila za ciklus (status zadržava svoju boju)',
  pravilaN1.findIndex(p => p.tekst === 'Diži kilažu') < pravilaN1.findIndex(p => p.formula && p.formula.includes('$J$2')));

/* ============================================================ */
console.log('\n4 · Status logika (19.08.2026): nove kategorije Spusti kilažu / Smanji intenzitet / Kilaža je dobra');

/* jedinicni testovi na stvarnim pomocnim funkcijama iz Kod.gs */
t('granice("8-12") -> min 8, max 12',
  sb.granice({ serije: [{ ponavljanja: '8-12' }] }).min === 8 &&
  sb.granice({ serije: [{ ponavljanja: '8-12' }] }).max === 12);
t('granice("12") bez opsega -> min=max=12',
  sb.granice({ serije: [{ ponavljanja: '12' }] }).min === 12 &&
  sb.granice({ serije: [{ ponavljanja: '12' }] }).max === 12);

t('ciljRpeInfo("10, do otkaza") -> otkaza:true, broj:10 (mešani tekst, ne čist "do otkaza")',
  sb.ciljRpeInfo({ serije: [{ rpe: '10, do otkaza' }] }).otkaza === true &&
  sb.ciljRpeInfo({ serije: [{ rpe: '10, do otkaza' }] }).broj === 10);
t('ciljRpeInfo("7") -> otkaza:false, broj:7',
  sb.ciljRpeInfo({ serije: [{ rpe: '7' }] }).otkaza === false &&
  sb.ciljRpeInfo({ serije: [{ rpe: '7' }] }).broj === 7);
t('ciljRpeInfo("") -> otkaza:false, broj:null',
  sb.ciljRpeInfo({ serije: [{ rpe: '' }] }).otkaza === false &&
  sb.ciljRpeInfo({ serije: [{ rpe: '' }] }).broj === null);

/* end-to-end simulacija - MORA da ostane u koraku sa formulaStatus()
   u Kod.gs (mock ne izvršava spreadsheet formule, samo ih beleži
   kao tekst - zato ovde ponavljamo istu logiku i testiramo je na
   konkretnim brojevima, uključujući oba primera koje je trener
   prijavio 19.08.2026 kao pogrešna u staroj (3-kategorije) verziji). */
function simulirajStatus(g, kg, odradjeno, rpe) {
  if (kg === '' || kg == null) return '';
  if (g.otkaza) {
    if (odradjeno < g.min) return 'Spusti kilažu';
    if (odradjeno > g.max) return 'Diži kilažu';
    return 'Kilaža je dobra';
  }
  if (rpe > 8 && odradjeno < g.min) return 'Spusti kilažu';
  if (rpe > 8) return 'Ponovi istu kilažu';
  if (g.ciljBroj != null && rpe > g.ciljBroj) return 'Smanji intenzitet';
  if (odradjeno >= g.max) return 'Diži kilažu';
  return 'Cilj ' + (odradjeno + 1) + ' ponavljanja';
}

const gNormalno = { min: 8, max: 12, otkaza: false, ciljBroj: 7 };
const gOtkaza = { min: 8, max: 12, otkaza: true, ciljBroj: 10 };

/* primer trenera #1: raspon 8-12, RPE 10 (>8), Odrađeno 7 (ispod 8) -> Spusti kilažu */
t('primer #1 (RPE preko 8, ispod raspona) -> Spusti kilažu',
  simulirajStatus(gNormalno, 60, 7, 10) === 'Spusti kilažu');

/* primer trenera #2: cilj "10, do otkaza", raspon 8-12, Odrađeno 11 (u raspona) -> Kilaža je dobra */
t('primer #2 (cilj "do otkaza", odrađeno u raspona) -> Kilaža je dobra',
  simulirajStatus(gOtkaza, 10, 11, 8) === 'Kilaža je dobra');

t('do otkaza + ispod raspona -> Spusti kilažu', simulirajStatus(gOtkaza, 10, 6, 10) === 'Spusti kilažu');
t('do otkaza + iznad raspona -> Diži kilažu', simulirajStatus(gOtkaza, 10, 13, 10) === 'Diži kilažu');

t('RPE>8 i u/iznad raspona -> Ponovi istu kilažu', simulirajStatus(gNormalno, 40, 9, 9) === 'Ponovi istu kilažu');
t('cilj RPE 7, stvarni RPE 8 (prekoračio cilj, nije >8) -> Smanji intenzitet',
  simulirajStatus(gNormalno, 40, 9, 8) === 'Smanji intenzitet');
t('cilj RPE 7, stvarni RPE 7 (poklapa se, nije prekoračenje) -> normalna progresija',
  simulirajStatus(gNormalno, 40, 9, 7) === 'Cilj 10 ponavljanja');
t('na vrhu raspona, RPE u granicama cilja -> Diži kilažu',
  simulirajStatus(gNormalno, 40, 12, 7) === 'Diži kilažu');
t('bez cilja RPE (ciljBroj null) - RPE 8 ne izaziva Smanji intenzitet, ide dalje na raspon',
  simulirajStatus({ min: 8, max: 12, otkaza: false, ciljBroj: null }, 40, 9, 8) === 'Cilj 10 ponavljanja');
t('prazno KG -> prazan status', simulirajStatus(gNormalno, '', '', '') === '');

/* proveri da stvarna formula (tekst koji ide u ćeliju) sadrži prava
   imena kategorija za odgovarajuće grupe - hvata greške u kucanju */
const fOtkaza = sb.formulaStatus({ prvi: 2, min: 8, max: 12, otkaza: true, ciljBroj: 10 });
t('formula (otkaza) pominje sve 3 njene kategorije',
  fOtkaza.includes('Spusti kilažu') && fOtkaza.includes('Diži kilažu') && fOtkaza.includes('Kilaža je dobra'),
  fOtkaza);
t('formula (otkaza) NE pominje "Smanji intenzitet" (taj koncept ne važi za do-otkaza)',
  !fOtkaza.includes('Smanji intenzitet'), fOtkaza);

const fNormalna = sb.formulaStatus({ prvi: 2, min: 8, max: 12, otkaza: false, ciljBroj: 7 });
t('formula (normalna, ima cilj RPE) pominje svih 5 njenih kategorija',
  ['Spusti kilažu', 'Ponovi istu kilažu', 'Smanji intenzitet', 'Diži kilažu', 'Cilj']
    .every(x => fNormalna.includes(x)),
  fNormalna);

const fBezCiljRpe = sb.formulaStatus({ prvi: 2, min: 8, max: 12, otkaza: false, ciljBroj: null });
t('formula (bez cilja RPE) NE pominje "Smanji intenzitet" (nema sa čim da se poredi)',
  !fBezCiljRpe.includes('Smanji intenzitet'), fBezCiljRpe);

/* ============================================================ */
console.log('\n5 · Feedback posle treninga - blok u Nedelji, ne u fiksnom PDF-u');

const t1Feedback = plan.treninzi[0].feedback || [];
t('test-plan ima feedback pitanja za prvi trening (test ima smisla)', t1Feedback.length > 0, t1Feedback.length);

/* nadji zaglavlje feedback bloka u Nedelja 1: kolona A pocinje sa "Feedback" */
const poslednjiRedN1 = n1.getLastRow();
let feedbackPrvi = -1;
for (let r = 2; r <= poslednjiRedN1; r++) {
  if (String(n1.getRange(r, 1).getValue()).startsWith('Feedback')) { feedbackPrvi = r; break; }
}
t('postoji zaglavlje feedback bloka ("Feedback ...") u koloni A', feedbackPrvi !== -1);

if (feedbackPrvi !== -1) {
  const zaglavlje = n1.getRange(feedbackPrvi, 1).getValue();
  t('zaglavlje kaže da se odgovor upisuje u koloni Napomena (neobavezno, "ukoliko ih imaš")',
    /ukoliko ih imaš/.test(zaglavlje) && /Napomena/.test(zaglavlje), zaglavlje);
  t('zaglavlje je JEDAN red bez pitanja (kolona B prazna)', n1.getRange(feedbackPrvi, 2).getValue() === '');

  const pitanja = [];
  for (let r = feedbackPrvi + 1; r <= feedbackPrvi + t1Feedback.length; r++) {
    pitanja.push(n1.getRange(r, 2).getValue());
  }
  t('pitanja u koloni B (ISPOD zaglavlja) se poklapaju sa planom, tim redom',
    JSON.stringify(pitanja) === JSON.stringify(t1Feedback), pitanja.join(' | '));

  t('posle poslednjeg pitanja blok se završava (sledeći red nije pitanje)',
    !t1Feedback.includes(n1.getRange(feedbackPrvi + 1 + t1Feedback.length, 2).getValue()));

  t('kolona I (odgovor) je prazna - klijentkinja je popunjava, ne bot',
    n1.getRange(feedbackPrvi + 1, 9).getValue() === '');
  t('kolona K (status) je prazna na feedback redu - formula se ne piše tu',
    n1.getRange(feedbackPrvi + 1, 11).getFormula() === '' || n1.getRange(feedbackPrvi + 1, 11).getValue() === '');

  /* izgled: drugačija paleta od roze polja za unos */
  const cel = (r, k) => n1._mreza[r + ',' + k] || {};
  t('zaglavlje bloka je srednje sivo (#B8C2D2), NE crno, sa tamnim tekstom',
    cel(feedbackPrvi, 1).background === '#B8C2D2' && cel(feedbackPrvi, 1).fontColor === '#1F2630',
    JSON.stringify([cel(feedbackPrvi, 1).background, cel(feedbackPrvi, 1).fontColor]));
  t('zaglavlje je spojeno samo kroz A:C (3 kolone) - NE preko zamrznute ivice',
    !!cel(feedbackPrvi, 1).spojeno && cel(feedbackPrvi, 1).spojeno.nc === 3, JSON.stringify(cel(feedbackPrvi, 1).spojeno));
  /* SVAKI red sa pitanjem ima pozadinu, u SVIM kolonama (ne samo prvi red) */
  let sviRedoviObojeni = true, kojiNije = '';
  for (let i = 1; i <= t1Feedback.length; i++) {
    for (let k = 1; k <= 11; k++) {
      const bg = k === 9 ? '#F2F5FA' : '#DDE3EC';
      if (cel(feedbackPrvi + i, k).background !== bg) { sviRedoviObojeni = false; kojiNije = (feedbackPrvi + i) + ',' + k + ' = ' + cel(feedbackPrvi + i, k).background; }
    }
  }
  t('SVI redovi sa pitanjima imaju tamniju pozadinu preko SVIH kolona (ne samo prvi red)', sviRedoviObojeni, kojiNije);
  t('pozadina pitanja se razlikuje od roze polja za unos treninga',
    cel(feedbackPrvi + 1, 2).background !== cel(2, 6).background,
    cel(feedbackPrvi + 1, 2).background + ' vs ' + cel(2, 6).background);
  t('polje za odgovor (Napomena) je svetlije od pitanja, da liči na polje za unos',
    cel(feedbackPrvi + 1, 9).background === '#F2F5FA', cel(feedbackPrvi + 1, 9).background);
  t('širine kolona su postavljene (skripta nije pukla pre toga): B = 230',
    n1._sirine && n1._sirine[2] === 230, JSON.stringify(n1._sirine));
  t('pitanja su kurzivom', cel(feedbackPrvi + 1, 2).fontStyle === 'italic');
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
t('objašnjava svih 6 vrednosti kolone Status',
  ['Diži kilažu', 'Cilj X ponavljanja', 'Smanji intenzitet', 'Ponovi istu kilažu', 'Spusti kilažu', 'Kilaža je dobra']
    .every(x => spojeno.includes(x)),
  ['Diži kilažu', 'Cilj X ponavljanja', 'Smanji intenzitet', 'Ponovi istu kilažu', 'Spusti kilažu', 'Kilaža je dobra']
    .filter(x => !spojeno.includes(x)).join(', '));
t('objašnjava kolonu Ciklus', /kolona ciklus|ciklus.{0,80}kućicu|kućicu.{0,80}ciklus/i.test(spojeno.toLowerCase()) ||
  spojeno.includes('U ciklusu'));
t('kaže da ciklus ne menja plan', /ne menja u planu|ništa ne menja/i.test(spojeno));
t('kaže da su struk i kukovi jednom nedeljno', /JEDNOM NEDELJNO/.test(spojeno));
t('traži da klijentkinja izabere jedan dan i trudi se da ostane na njemu, ali dozvoljava drugi dan',
  /Izaberi jedan dan/.test(spojeno) && /nije problem/.test(spojeno) && /bar\s+jedno merenje/.test(spojeno));
t('NE tvrdi više da je dan merenja istaknut u brend boji', !/istaknut u brend boji/.test(spojeno));
t('kaže da su feedback pitanja NEOBAVEZNA i da trener sam pregleda kraj nedelje',
  /NEOBAVEZNO/.test(spojeno) && /Na kraju nedelje ja svakako pregledam/.test(spojeno));
t('kaže da se koraci i san takođe upisuju svaki dan', /koraci i san.{0,20}svaki dan/i.test(spojeno));
t('NE tvrdi da su Struk/Kukovi zaključani van dana merenja (sad je samo isticanje)',
  !/zasivljene na dane|osvetle se na dan/i.test(spojeno), spojeno.match(/zasivljene.{0,40}/i));
t('objašnjava Feedback posle treninga', /[Ff]eedback posle treninga/.test(spojeno));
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
  Object.values(sb.DriveApp.getRootFolder()._podfolderi['DPX Klijenti']._podfolderi['Marko Marković']._fajlovi)[0]._tabela.getId()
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
t('Status kolona (K) i formula rade isto kod muškarca (raspored kolona nepromenjen)',
  !!(nM1._mreza['2,11'] && nM1._mreza['2,11'].formula));

const upM = ssM.getSheetByName('Uputstvo');
const tekstM = Object.keys(upM._mreza).map(k => upM._mreza[k].value).filter(v => typeof v === 'string').join(' | ');
t('Uputstvo (M) nema "Kolona Ciklus" ni ciklus uopšte', !/Kolona Ciklus|menstrual|U ciklusu/i.test(tekstM));
t('Uputstvo (M) je u muškom rodu: "koristio", "uradio", "Mogao si", "nisi stigao"',
  /koristio/.test(tekstM) && /uradio/.test(tekstM) && /Mogao si/.test(tekstM) && /nisi stigao/.test(tekstM));
const zenskiOblici = /koristila|uradila|Mogla si|nisi stigla|odradila/;
t('Uputstvo (M) NEMA ženske oblike (koristila, uradila, Mogla si, stigla, odradila)',
  !zenskiOblici.test(tekstM), (tekstM.match(zenskiOblici) || [''])[0]);
t('Uputstvo (M) kaže samo KG, Odrađeno, RPE i Napomena (bez Ciklus)', /KG, Odrađeno, RPE i Napomena\./.test(tekstM));
t('Uputstvo (Ž) i dalje ima Kolona Ciklus, "Mogla si", "koristila" (kontrola)',
  /Kolona Ciklus/.test(spojeno) && /Mogla si/.test(spojeno) && /koristila/.test(spojeno));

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
t('doGet bez parametara vraća proveru veze', provera.getContent().includes('DPX veza radi'));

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

const losRezultat = sb2.doPost({ parameter: { data: 'nije json' } });
t('doPost sa neispravnim JSON-om vraća stranicu greške, ne puca', losRezultat.getContent().includes('Nije uspelo'));

console.log('\n─────────────────────────────');
console.log(ok + ' prošlo, ' + fail + ' palo');
process.exit(fail ? 1 : 0);
