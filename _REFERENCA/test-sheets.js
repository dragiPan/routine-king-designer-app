/* ============================================================
   Provera veze sa Google Sheets.

   Najvažnije što ovde stoji: status koji tabela računa sama mora
   da se slaže sa kalkulatorom progresije u dizajneru. Ako se ta
   dva raziđu, ti i klijentkinja gledate različite preporuke.

   Pokretanje:  node _REFERENCA/test-sheets.js
   ============================================================ */

const fs = require('fs');
const path = require('path');

const KOREN = path.join(__dirname, '..');

/* ---------- lazni browser ---------- */
global.window = global;
global.localStorage = {
  _d: {}, getItem(k) { return this._d[k] || null; },
  setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; }
};

let poslato = null;      // ovde zavrsi ono sto bi forma poslala
global.document = {
  body: { appendChild() {}, removeChild() {} },
  createElement(tag) {
    const el = { tagName: tag.toUpperCase(), style: {}, children: [],
      appendChild(c) { this.children.push(c); },
      submit() { poslato = (this.children[0] || {}).value; } };
    return el;
  }
};
global.setTimeout = (fn) => fn();

['exercises.js', 'state.js', 'io.js'].forEach(f =>
  eval(fs.readFileSync(path.join(KOREN, 'WORKOUTS', 'js', f), 'utf8')));

let ok = 0, fail = 0;
function t(naziv, uslov, info) {
  if (uslov) { ok++; console.log('  ok   ' + naziv); }
  else { fail++; console.log('  FAIL ' + naziv + (info !== undefined ? '   -> ' + info : '')); }
}

const plan = IO.izJson(fs.readFileSync(path.join(KOREN, 'WORKOUTS', 'primer-plan.json'), 'utf8'));
plan.klijent.ime = 'Marija Petrović';

/* ============================================================ */
console.log('\n1 · Adresa skripta');

t('na početku nema adrese', IO.adresaSkripta() === '');

let r = IO.posaljiUSheets(plan);
t('bez adrese odbija slanje', r.ok === false, JSON.stringify(r));
t('kaže zašto', /adresa/i.test(r.greska), r.greska);

IO.sacuvajAdresuSkripta('http://zlonamerno.example.com/exec');
r = IO.posaljiUSheets(plan);
t('odbija adresu koja nije script.google.com', r.ok === false, JSON.stringify(r));

IO.sacuvajAdresuSkripta('https://script.google.com/macros/s/TEST123/exec');
t('pamti ispravnu adresu',
  IO.adresaSkripta() === 'https://script.google.com/macros/s/TEST123/exec');

/* ============================================================ */
console.log('\n2 · Šta se stvarno šalje');

poslato = null;
r = IO.posaljiUSheets(plan);
t('slanje prolazi', r.ok === true, JSON.stringify(r));
t('forma je poslata', !!poslato);

const p = JSON.parse(poslato);
t('ime klijenta je poslato', p.klijent.ime === 'Marija Petrović', p.klijent.ime);
t('svi treninzi su poslati', p.treninzi.length === plan.treninzi.length, p.treninzi.length);

const posV = p.treninzi.reduce((a, x) => a + x.vezbe.length, 0);
const izvV = plan.treninzi.reduce((a, x) => a + x.vezbe.length, 0);
t('sve vežbe su poslate (' + izvV + ')', posV === izvV, posV);

const posS = p.treninzi.reduce((a, x) => a + x.vezbe.reduce((b, v) => b + v.serije.length, 0), 0);
const izvS = plan.treninzi.reduce((a, x) => a + x.vezbe.reduce((b, v) => b + v.serije.length, 0), 0);
t('sve serije su poslate (' + izvS + ')', posS === izvS, posS);

/* ono sto NE treba da ide — to je u PDF-u, ne u tabeli */
const sirovo = poslato;
t('ne šalje se opis izvedbe', !/Stopala u sredini/.test(sirovo));
t('ne šalje se legenda', !/RPE = /.test(sirovo));
t('ne šalju se pravila progresije', !sirovo.includes('pravilaProgresije'));

const v0 = p.treninzi[0].vezbe[0];
t('vežba nosi ciljna ponavljanja', !!v0.serije[0].ponavljanja, JSON.stringify(v0.serije[0]));
t('vežba nosi ciljni RPE', !!v0.serije[0].rpe, JSON.stringify(v0.serije[0]));
t('ne šalje se prazan KG', v0.serije[0].kg === undefined, JSON.stringify(v0.serije[0]));

t('poruka nije prevelika za jedan zahtev', sirovo.length < 60000, sirovo.length + ' znakova');

/* ============================================================ */
console.log('\n3 · Status u tabeli se slaže sa kalkulatorom u dizajneru');

/* Ista pravila, dve implementacije: Kod.gs racuna formulom u
   tabeli, WS.sledeciKorak racuna u dizajneru. Moraju isto. */
function statusIzTabele(maxPon, odradjeno, rpe) {
  if (!odradjeno.length) return '';
  if (Math.max.apply(null, rpe) > 8) return 'Ponovi istu kilažu';
  if (Math.min.apply(null, odradjeno) >= maxPon) return 'Diži kilažu';
  return 'Cilj ' + (Math.min.apply(null, odradjeno) + 1) + ' ponavljanja';
}

const vezba = { serije: [{ ponavljanja: '8-12' }, { ponavljanja: '8-12' }], skok: 2.5, slozena: true };

const slucajevi = [
  { opis: 'sve na 12, RPE 8',        pon: [12, 12], rpe: [7, 8],  ocek: 'dizi' },
  { opis: 'sve na 12, RPE 9',        pon: [12, 12], rpe: [8, 9],  ocek: 'ponovi' },
  { opis: '8 i 8, RPE 8',            pon: [8, 8],   rpe: [7, 8],  ocek: 'dodaj' },
  { opis: '12 i 10, RPE 8',          pon: [12, 10], rpe: [7, 8],  ocek: 'dodaj' },
  { opis: '11 i 12, RPE 7',          pon: [11, 12], rpe: [7, 7],  ocek: 'dodaj' },
  { opis: '12 i 12, RPE 8.5',        pon: [12, 12], rpe: [8, 8.5], ocek: 'ponovi' }
];

slucajevi.forEach(s => {
  const korak = WS.sledeciKorak(vezba, { kg: 40, ponavljanja: s.pon, rpe: Math.max.apply(null, s.rpe) });
  const izTabele = statusIzTabele(12, s.pon, s.rpe);

  t('dizajner: ' + s.opis + ' -> ' + s.ocek, korak.akcija === s.ocek, korak.akcija);

  const slaze =
    (korak.akcija === 'dizi'   && izTabele === 'Diži kilažu') ||
    (korak.akcija === 'ponovi' && izTabele === 'Ponovi istu kilažu') ||
    (korak.akcija === 'dodaj'  && izTabele === 'Cilj ' + korak.ciljPonavljanja + ' ponavljanja');
  t('tabela se slaže: ' + s.opis, slaze, izTabele + '  vs  ' + korak.akcija + '/' + korak.ciljPonavljanja);
});

/* ============================================================ */
console.log('\n4 · Apps Script kod je na mestu i celovit');

const gs = fs.readFileSync(path.join(KOREN, '_REFERENCA', 'google', 'Kod.gs'), 'utf8');
t('Kod.gs postoji', gs.length > 3000, gs.length + ' znakova');
t('ima doPost (prima plan)', /function doPost/.test(gs));
t('ima doGet (provera veze)', /function doGet/.test(gs));
t('koristi brend boju #E11D48', /#E11D48/.test(gs));
t('pravi folder DPX Klijenti', /DPX Klijenti/.test(gs));
t('imenuje po konvenciji', /'DPX — ' \+ ime \+ ' — Trening — '/.test(gs));
t('pravi karticu Merenja', /napraviMerenja/.test(gs));
t('pravi Uputstvo za klijenta', /napraviUputstvo/.test(gs));
t('deli link svima sa linkom', /ANYONE_WITH_LINK/.test(gs));
t('zaključava zadate kolone', /setUnprotectedRanges/.test(gs));
t('status formula koristi RPE 8 kao granicu', /">8,"/.test(gs.replace(/\s/g, '')) || />8/.test(gs));

const up = fs.readFileSync(path.join(KOREN, '_REFERENCA', 'google', 'UPUTSTVO.md'), 'utf8');
t('UPUTSTVO.md postoji', up.length > 1500, up.length);
t('uputstvo kaže da ne treba ključ', /ne treba|Ništa mi ne šalješ/i.test(up));
t('uputstvo pominje dpxfitnes@gmail.com', /dpxfitnes@gmail\.com/.test(up));

console.log('\n─────────────────────────────');
console.log(ok + ' prošlo, ' + fail + ' palo');
process.exit(fail ? 1 : 0);
