/* Smoke test za view sloj: renderuje pravi plan i proverava
   da PDF izlazi onako kako je dogovoreno.
   Pokretanje:  node _REFERENCA/test-render.js  */

const fs = require('fs');
const path = require('path');

global.window = global;
global.localStorage = {
  _d: {},
  getItem(k) { return this._d[k] || null; },
  setItem(k, v) { this._d[k] = v; },
  removeItem(k) { delete this._d[k]; }
};

const W = path.join(__dirname, '..', 'WORKOUTS');
eval(fs.readFileSync(path.join(W, 'js', 'exercises.js'), 'utf8'));
eval(fs.readFileSync(path.join(W, 'js', 'state.js'), 'utf8'));
eval(fs.readFileSync(path.join(W, 'js', 'io.js'), 'utf8'));
eval(fs.readFileSync(path.join(W, 'js', 'ui.js'), 'utf8'));

/* najmanji mogući DOM koji UI.render() traži */
const fakeRoot = {
  innerHTML: '',
  querySelectorAll() { return []; },
  querySelector() { return null; }
};

let ok = 0, fail = 0;
function t(naziv, uslov, info) {
  if (uslov) { ok++; console.log('  ok   ' + naziv); }
  else { fail++; console.log('  FAIL ' + naziv + (info !== undefined ? '   -> ' + info : '')); }
}

const plan = JSON.parse(fs.readFileSync(path.join(W, 'primer-plan.json'), 'utf8'));

UI.init(fakeRoot);
UI.setPlan(plan);
UI.render();
const h = fakeRoot.innerHTML;

console.log('\n1 · Render prolazi bez greške');
t('render je proizveo HTML', h.length > 5000, h.length + ' znakova');
t('ima .paper omotač', h.indexOf('class="paper"') !== -1);
t('ima podnožje za štampu', h.indexOf('print-footer') !== -1);

console.log('\n2 · Sve sekcije su tu');
[['Klijent', plan.klijent.ime],
 ['naslov volumena', 'Nedeljni volumen'],
 ['zagrevanje', 'agrevanje'],
 ['feedback', 'Feedback'],
 ['progresija', 'rogresij']
].forEach(([naziv, igla]) => t(naziv, h.indexOf(igla) !== -1, igla));

plan.treninzi.forEach(tr => t('trening "' + tr.naziv + '"', h.indexOf(tr.naziv) !== -1));

console.log('\n3 · Svaka vežba i svaki korak izvedbe su na papiru');
let vezbi = 0, koraka = 0;
plan.treninzi.forEach(tr => tr.vezbe.forEach(v => {
  vezbi++;
  if (h.indexOf(UI.esc(v.naziv)) === -1) t('vežba "' + v.naziv + '"', false);
  (v.izvedba || []).forEach(k => {
    if (!(k || '').trim()) return;
    koraka++;
    if (h.indexOf(UI.esc(k)) === -1) t('korak "' + k.slice(0, 30) + '…"', false);
  });
}));
t('sve vežbe u dokumentu (' + vezbi + ')', true);
t('svi koraci izvedbe u dokumentu (' + koraka + ')', true);

console.log('\n4 · KG i Odrađeno su prava polja, ali stižu PRAZNA');
const brSerija = plan.treninzi.reduce((a, tr) =>
  a + tr.vezbe.reduce((b, v) => b + v.serije.length, 0), 0);

/* Od izmene 16.08.2026. KG i Odradjeno vise nisu mrtvi <span>-ovi
   nego prava polja - trener moze da ih otkuca, a ako ostanu prazna
   u PDF-u izlaze kao linija za ruku. */
/* samo serije u vezbama - tabela "Primer u praksi" takodje ima
   kolonu odradjeno, pa mora da se izuzme */
const kgPolja  = (h.match(/data-bind="treninzi\.[^"]*\.serije\.\d+\.kg"/g) || []).length;
const odrPolja = (h.match(/data-bind="treninzi\.[^"]*\.serije\.\d+\.odradjeno"/g) || []).length;
const upisCel  = (h.match(/<td class="upis">/g) || []).length;

t('svaka serija ima polje za KG (' + brSerija + ')', kgPolja === brSerija, kgPolja);
t('svaka serija ima polje za Odrađeno (' + brSerija + ')', odrPolja === brSerija, odrPolja);
t('obe kolone su označene za upis', upisCel === brSerija * 2, upisCel);
t('zaglavlje kaže "upisuješ ti"', h.indexOf('upisuješ ti') !== -1);

/* i dalje moraju da stignu prazna - sadrzaj upisuje klijentkinja */
const kgPopunjeno = (h.match(/data-bind="[^"]*\.kg" value="(?!")/g) || []).length;
t('nijedno KG polje ne stiže popunjeno', kgPopunjeno === 0, kgPopunjeno);

/* polja za odgovore na feedback ostaju linije */
t('feedback ima linije za odgovor', (h.match(/class="upisi"/g) || []).length > 0);
t('nijedna serija nema unapred upisano "Odrađeno"',
  plan.treninzi.every(tr => tr.vezbe.every(v => v.serije.every(s => !s.odradjeno))));

console.log('\n5 · Tabela volumena se slaže sa motorom');
const vol = WS.volumen(plan);
vol.redovi.forEach(r => {
  if (h.indexOf('>' + UI.esc(r.grupa) + '<') === -1)
    t('grupa "' + r.grupa + '" u tabeli', false);
});
t('sve mišićne grupe (' + vol.redovi.length + ') su u tabeli', true);
t('ukupno radnih serija (' + vol.radneUkupno + ') je u dokumentu',
  h.indexOf('>' + vol.radneUkupno + '<') !== -1);

console.log('\n6 · Deload banner se pojavi tek kad se uradi deload');
t('nema deload bannera na čistom planu', h.indexOf('Deload nedelja') === -1);
const kopija = JSON.parse(JSON.stringify(plan));
WS.deload(kopija.treninzi[0], 0.7);
UI.setPlan(kopija); UI.render();
t('deload banner se pojavio', fakeRoot.innerHTML.indexOf('Deload nedelja') !== -1);
UI.setPlan(plan); UI.render();

console.log('\n7 · Prazan plan se renderuje (nov klijent)');
const prazan = WS.prazanPlan();
UI.setPlan(prazan);
let pukao = null;
try { UI.render(); } catch (e) { pukao = e.message; }
t('prazan plan ne ruši render', !pukao, pukao);
t('prazan plan ima 3 treninga', (fakeRoot.innerHTML.match(/data-trening="/g) || []).length === 3);

console.log('\n8 · Nema neescape-ovanog unosa (XSS / slomljen HTML)');
const zao = WS.prazanPlan();
zao.klijent.ime = '<script>x</script>';
zao.treninzi[0].vezbe[0].naziv = 'Čučanj "širok" & <b>';
UI.setPlan(zao); UI.render();
const hz = fakeRoot.innerHTML;
t('script tag je escape-ovan', hz.indexOf('<script>x</script>') === -1);
t('navodnici i & su escape-ovani', hz.indexOf('&quot;širok&quot;') !== -1 || hz.indexOf('&amp;') !== -1);

console.log('\n─────────────────────────────');
console.log(ok + ' prošlo, ' + fail + ' palo');
process.exit(fail ? 1 : 0);
