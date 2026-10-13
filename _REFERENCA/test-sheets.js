/* ============================================================
   Provera veze sa Google Sheets: šta se šalje formom, i da je
   Kod.gs/UPUTSTVO.md na mestu i celovito (stvarno IZVRŠAVANJE
   Kod.gs je pokriveno u test-kod-gs.js).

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
t('POL klijenta se šalje (polGodine) - bez toga skripta ne zna da li je tabela muška',
  typeof p.klijent.polGodine === 'string' && p.klijent.polGodine === (plan.klijent.polGodine || ''),
  JSON.stringify(p.klijent));
t('FEEDBACK pitanja se šalju za svaki trening koji ih ima',
  plan.treninzi.every((tr, i) => JSON.stringify(p.treninzi[i].feedback) ===
    JSON.stringify((tr.feedback || []).filter(x => String(x || '').trim()))) &&
  p.treninzi.some(tr => tr.feedback.length > 0),
  JSON.stringify(p.treninzi.map(tr => tr.feedback.length)));
t('svi treninzi su poslati', p.treninzi.length === plan.treninzi.length, p.treninzi.length);

const posV = p.treninzi.reduce((a, x) => a + x.vezbe.length, 0);
const izvV = plan.treninzi.reduce((a, x) => a + x.vezbe.length, 0);
t('sve vežbe su poslate (' + izvV + ')', posV === izvV, posV);

const posS = p.treninzi.reduce((a, x) => a + x.vezbe.reduce((b, v) => b + v.serije.length, 0), 0);
const izvS = plan.treninzi.reduce((a, x) => a + x.vezbe.reduce((b, v) => b + v.serije.length, 0), 0);
t('sve serije su poslate (' + izvS + ')', posS === izvS, posS);

/* ono sto NE treba da ide - to je u PDF-u, ne u tabeli */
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
console.log('\n2b · Posebna adresa za muškarce (neobavezna)');

const OPSTA = 'https://script.google.com/macros/s/TEST123/exec';
const MUSKA = 'https://script.google.com/macros/s/MUSKA456/exec';
const planZ = JSON.parse(JSON.stringify(plan)); planZ.klijent.polGodine = 'Ž / 28';
const planM = JSON.parse(JSON.stringify(plan)); planM.klijent.polGodine = 'M / 31';

IO.sacuvajAdresuSkriptaMuska('');
t('bez posebne adrese: žena i muškarac koriste opštu',
  IO.adresaZaPlan(planZ) === OPSTA && IO.adresaZaPlan(planM) === OPSTA);

IO.sacuvajAdresuSkriptaMuska(MUSKA);
t('sa posebnom adresom: muškarac ide na MUŠKU adresu', IO.adresaZaPlan(planM) === MUSKA, IO.adresaZaPlan(planM));
t('sa posebnom adresom: žena OSTAJE na opštoj (nije pomešano)', IO.adresaZaPlan(planZ) === OPSTA, IO.adresaZaPlan(planZ));
t('muška adresa ne briše opštu', IO.adresaSkripta() === OPSTA);
t('prepoznaje pol iz polja', IO.polMuski(planM) === true && IO.polMuski(planZ) === false);

let poslataAkcija = null;
const origCreate = global.document.createElement;
global.document.createElement = function (tag) {
  const el = origCreate.call(global.document, tag);
  if (tag === 'form') Object.defineProperty(el, 'action', { set(v) { poslataAkcija = v; }, get() { return poslataAkcija; } });
  return el;
};
IO.posaljiUSheets(planM);
t('slanje muškarca stvarno gađa mušku adresu', poslataAkcija === MUSKA, poslataAkcija);
IO.posaljiUSheets(planZ);
t('slanje žene stvarno gađa opštu adresu', poslataAkcija === OPSTA, poslataAkcija);
global.document.createElement = origCreate;
IO.sacuvajAdresuSkriptaMuska('');

/* ============================================================ */
console.log('\n3 · Apps Script kod je na mestu i celovit');

const gs = fs.readFileSync(path.join(KOREN, '_REFERENCA', 'google', 'Kod.gs'), 'utf8');
t('Kod.gs postoji', gs.length > 3000, gs.length + ' znakova');
t('ima doPost (prima plan)', /function doPost/.test(gs));
t('ima doGet (provera veze)', /function doGet/.test(gs));
t('koristi brend boju #E11D48', /#E11D48/.test(gs));
t('pravi folder DPX Klijenti', /DPX Klijenti/.test(gs));
t('imenuje po konvenciji', /'DPX - ' \+ ime \+ ' - Trening - '/.test(gs));
t('pravi karticu Merenja', /napraviMerenja/.test(gs));
t('pravi Uputstvo za klijenta', /napraviUputstvo/.test(gs));
t('deli link svima sa linkom', /ANYONE_WITH_LINK/.test(gs));
t('zaključava zadate kolone', /setUnprotectedRanges/.test(gs));
t('status formula koristi RPE 8 kao granicu', /">8,"/.test(gs.replace(/\s/g, '')) || />8/.test(gs));
t('pravi karticu Grafikoni', /napraviGrafikone/.test(gs));
t('Merenja su svakodnevna (broj dana = nedelja × 7)',
  /brDana = \(plan\.nedelja/.test(gs) && gs.includes('* 7'));
t('nema em dash u Kod.gs', !gs.includes(String.fromCharCode(0x2014)));
t('ima kolonu/kućicu Ciklus', /KOL_CIKLUS/.test(gs) && /insertCheckboxes/.test(gs));
t('ima karticu Podaci koja se osvežava svaki poziv (van if-provere)',
  /function azurirajPodaci/.test(gs) && /azurirajPodaci\(ss, plan\);/.test(gs));
t('ima grafikon napretka sa dve nezavisne linije (van ciklusa / u ciklusu)', /van ciklusa i u ciklusu/.test(gs) && /interpolateNulls/.test(gs) && !/asColumnChart/.test(gs));

const up = fs.readFileSync(path.join(KOREN, '_REFERENCA', 'google', 'UPUTSTVO.md'), 'utf8');
t('UPUTSTVO.md postoji', up.length > 1500, up.length);
t('uputstvo kaže da ne treba ključ', /ne treba|Ništa mi ne šalješ/i.test(up));
t('uputstvo pominje dpxfitnes@gmail.com', /dpxfitnes@gmail\.com/.test(up));

console.log('\n─────────────────────────────');
console.log(ok + ' prošlo, ' + fail + ' palo');
process.exit(fail ? 1 : 0);
