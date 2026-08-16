/* Provera racunskog motora bez browsera:  node test-diet.js */
const fs = require('fs');
const path = require('path');

global.window = global;
global.localStorage = {
  _d: {},
  getItem(k) { return this._d[k] || null; },
  setItem(k, v) { this._d[k] = v; }
};

const D = path.join(__dirname, '..', 'DIETS', 'js');
eval(fs.readFileSync(path.join(D, 'foods.js'), 'utf8'));
eval(fs.readFileSync(path.join(D, 'state.js'), 'utf8'));
eval(fs.readFileSync(path.join(D, 'io.js'), 'utf8'));

let pass = 0, fail = 0;
function t(ime, uslov, info) {
  if (uslov) { pass++; console.log('  ok   ' + ime); }
  else { fail++; console.log('  FAIL ' + ime + (info ? '  -> ' + info : '')); }
}

console.log('\n== 1. Kalorije iz makroa ==');
t('160P/70M/300UH = 2470 kcal', DS.kcal(160, 70, 300) === 2470, DS.kcal(160, 70, 300));

console.log('\n== 2. Uvoz iz teksta (stvarni obrok iz Excela) ==');
const tekst = `
KLIJENT: Klijentkinja
DATUM: 31.07.2026
CILJ: Mrsavljenje 2500 kcal
DNEVNO: 160 P | 70 M | 300 UH

# Obrok 1 | oko treninga (jutro) | 40 P | 20 M | 75 UH
Napomena: glavni UH obrok uz trening

## VARIJANTA 1: Frittata sa krompirom i brokolijem
- krompir, beli, oljusten | 325 g | sirova mera; kuvati pa iseckati
- cela jaja (sa zumancetom) | 3 kom
- brokoli | 150 g | sirova mera
- sir gauda, pun-masni, rendan | 20 g
1. Krompir oljustiti, iseckati na kockice i skuvati 10-12 min.
2. Brokoli izlomiti na cveticve i blansirati 3-4 min.
3. Jaja umutiti sa solju i biberom, pa umesati krompir i brokoli.

## VARIJANTA 4: Kremasta ovsena kasa sa grckim jogurtom i whey proteinom
- ovsene pahuljice, suve | 70 g | kuvati u vodi
- grcki jogurt 5% m.m. | 250 g
- whey protein u prahu | 25 g
- bobicasto voce | 60 g
- med | 10 g
1. Ovsene pahuljice skuvati u vodi 3-5 min.
2. Umesati whey, grcki jogurt, cimet i vanilu.
`;

const plan = IO.izTeksta(tekst);
t('klijent procitan', plan.klijent.ime === 'Klijentkinja', plan.klijent.ime);
t('dnevni proteini 160', plan.ciljevi.proteini === 160, plan.ciljevi.proteini);
t('1 obrok', plan.obroci.length === 1, plan.obroci.length);
t('cilj obroka 40P', plan.obroci[0].ciljP === 40, plan.obroci[0].ciljP);
t('vreme procitano', plan.obroci[0].vreme === 'oko treninga (jutro)', plan.obroci[0].vreme);
t('napomena procitana', /glavni UH/.test(plan.obroci[0].napomena), plan.obroci[0].napomena);
t('2 varijante', plan.obroci[0].varijante.length === 2, plan.obroci[0].varijante.length);

const v1 = plan.obroci[0].varijante[0];
t('naziv varijante', /Frittata/.test(v1.naziv), v1.naziv);
t('4 sastojka', v1.sastojci.length === 4, v1.sastojci.length);
t('3 koraka', v1.priprema.length === 3, v1.priprema.length);
t('jaja u komadima', v1.sastojci[1].jedinica === 'kom', v1.sastojci[1].jedinica);
t('jaja kolicina 3', v1.sastojci[1].gramaza === 3, v1.sastojci[1].gramaza);

console.log('\n== 3. Prepoznavanje namirnica iz baze ==');
v1.sastojci.forEach(s => {
  const f = DS.nadjiNamirnicu(s.foodId);
  t('"' + s.naziv + '" -> ' + (f ? f.naziv : 'NIJE PREPOZNATO'), !!f);
});

console.log('\n== 4. Automatski makroi varijante ==');
const m1 = DS.makroiVarijante(v1);
console.log('   Frittata:', m1.p.toFixed(1) + ' P /', m1.m.toFixed(1) + ' M /',
            m1.uh.toFixed(1) + ' UH /', m1.kcal + ' kcal   (Excel: 39/20/75/636)');
t('proteini u opsegu 30-50', m1.p > 30 && m1.p < 50, m1.p);
t('UH u opsegu 60-90', m1.uh > 60 && m1.uh < 90, m1.uh);
t('nema nepoznatih sastojaka', m1.nepoznatih === 0, m1.nepoznatih);

const v2 = plan.obroci[0].varijante[1];
const m2 = DS.makroiVarijante(v2);
console.log('   Ovsena kasa:', m2.p.toFixed(1) + ' P /', m2.m.toFixed(1) + ' M /',
            m2.uh.toFixed(1) + ' UH /', m2.kcal + ' kcal   (Excel: 42/18/75/630)');
// Napomena: baza namirnica ima staticke, generalne vrednosti. Odstupanje od
// Excela je razlika u izvoru podataka, ne greska u kodu - vrednosti u
// foods.js se slobodno menjaju da odgovaraju tvojim brojevima.
t('proteini u razumnom opsegu 35-60', m2.p > 35 && m2.p < 60, m2.p);
t('grcki jogurt 5% NIJE zamenjen sa 0%',
  DS.nadjiNamirnicu(v2.sastojci[1].foodId).id === 'gj5',
  DS.nadjiNamirnicu(v2.sastojci[1].foodId).naziv);

console.log('\n== 5. Auto-uskladjivanje gramaza ==');
const cilj = DS.ciljObroka(plan.obroci[0]);
console.log('   cilj obroka:', cilj.p + ' P /', cilj.m + ' M /', cilj.uh + ' UH /', cilj.kcal + ' kcal');
const pre = DS.makroiVarijante(v2);
const posle = DS.uskladiGramaze(v2, cilj);
console.log('   pre :', pre.p.toFixed(1), pre.m.toFixed(1), pre.uh.toFixed(1), pre.kcal);
console.log('   posle:', posle.p.toFixed(1), posle.m.toFixed(1), posle.uh.toFixed(1), posle.kcal);
t('P blizu cilja (+-15%)', Math.abs(posle.p - cilj.p) / cilj.p < 0.15, posle.p);
t('UH blizu cilja (+-15%)', Math.abs(posle.uh - cilj.uh) / cilj.uh < 0.15, posle.uh);

t('M blizu cilja (+-15%)', Math.abs(posle.m - cilj.m) / cilj.m < 0.15, posle.m);
t('nista nije prijavljeno kao nedostizno', posle.nedostizni.length === 0,
  JSON.stringify(posle.nedostizni));

console.log('\n== 5b. Upozorenje kad makro NIJE dostizan ==');
// Recept bez ijednog izvora masti: 20 g masti je matematicki nemoguce.
// Aplikacija to MORA da prijavi, a ne da cutke vrati pogresan rezultat.
const bezMasti = {
  id: 'x', naziv: 'Pirinac i belanca', rucniMakroi: null, priprema: [''],
  sastojci: [
    { id: 'a', naziv: 'pirinac beli, suv', gramaza: 100, jedinica: 'g', foodId: 'pirinac-suv', per100: null, fiksno: false },
    { id: 'b', naziv: 'belance',           gramaza: 300, jedinica: 'g', foodId: 'belance',     per100: null, fiksno: false }
  ]
};
const rezBM = DS.uskladiGramaze(bezMasti, { p: 40, m: 20, uh: 75, kcal: 640 });
console.log('   rezultat:', rezBM.p.toFixed(1), rezBM.m.toFixed(1), rezBM.uh.toFixed(1), rezBM.kcal);
const mast = rezBM.nedostizni.filter(x => x.makro === 'm')[0];
t('prijavljen nedostizan makro', rezBM.nedostizni.length > 0, JSON.stringify(rezBM.nedostizni));
t('prepoznato da masti fale', !!mast, 'nije prijavljeno');
t('prepoznato da nema izvora masti', mast && mast.nemaIzvora === true,
  mast ? 'nemaIzvora=' + mast.nemaIzvora : '-');
t('P i UH ipak pogodjeni', Math.abs(rezBM.p - 40) / 40 < 0.15 && Math.abs(rezBM.uh - 75) / 75 < 0.15,
  rezBM.p + '/' + rezBM.uh);
console.log('   -> upozorenje: ' + (mast
  ? 'masti ' + mast.postignuto + '/' + mast.cilj + ' g, nema izvora masti u receptu'
  : 'nema'));

console.log('\n== 6. Skaliranje celog dana ==');
const plan2 = IO.izTeksta(tekst);
plan2.obroci.push(JSON.parse(JSON.stringify(plan2.obroci[0])));
plan2.obroci.push(JSON.parse(JSON.stringify(plan2.obroci[0])));
plan2.obroci.push(JSON.parse(JSON.stringify(plan2.obroci[0])));
DS.skalirajDnevno(plan2, { p: 160, m: 70, uh: 300 });
const z = DS.zbirObroka(plan2);
console.log('   zbir po obrocima:', z.p, z.m, z.uh, '=', z.kcal, 'kcal');
t('zbir P = 160', Math.abs(z.p - 160) < 0.5, z.p);
t('zbir M = 70', Math.abs(z.m - 70) < 0.5, z.m);
t('zbir UH = 300', Math.abs(z.uh - 300) < 0.5, z.uh);

console.log('\n== 7. Diet break i refeed ==');
const db = DS.dietBreak(plan2, 2900, 0.75);
console.log('   diet break ->', db.p + ' P /', db.m + ' M /', db.uh + ' UH =',
            DS.kcal(db.p, db.m, db.uh), 'kcal (cilj 2900)');
t('diet break blizu 2900', Math.abs(DS.kcal(db.p, db.m, db.uh) - 2900) < 40);
t('protein nepromenjen', db.p === 160, db.p);

const rf = DS.refeed(plan2, 2470);
console.log('   refeed ->', rf.p + ' P /', rf.m + ' M /', rf.uh + ' UH =',
            DS.kcal(rf.p, rf.m, rf.uh), 'kcal');
t('refeed masti manje', rf.m < 70, rf.m);
t('refeed UH vise', rf.uh > 300, rf.uh);

console.log('\n== 8. JSON kruzni tok ==');
const json = JSON.stringify(plan);
const nazad = IO.izJson(json);
t('isti broj obroka', nazad.obroci.length === plan.obroci.length);
t('isti broj varijanti', nazad.obroci[0].varijante.length === plan.obroci[0].varijante.length);
t('isti sastojci', nazad.obroci[0].varijante[0].sastojci.length === 4);
const mNazad = DS.makroiVarijante(nazad.obroci[0].varijante[0]);
t('isti makroi posle kruga', Math.abs(mNazad.kcal - m1.kcal) < 1, mNazad.kcal + ' vs ' + m1.kcal);

console.log('\n== 9. Prepoznavanje namirnica: granicni slucajevi ==');
function gadja(upit, ocekivanId) {
  const got = IO.pogodiNamirnicu(upit);
  const f = DS.nadjiNamirnicu(got);
  t('"' + upit + '" -> ' + ocekivanId, got === ocekivanId,
    got ? got + ' (' + f.naziv + ')' : 'nije prepoznato');
}
// kratki nazivi moraju da rade (ranije je prag od 4 poena odbijao "med")
gadja('med', 'med');
gadja('so, biber, zacini', 'zacini');
// sinonimi
gadja('pileći file', 'pil-grudi');
gadja('pileći file (usitnjen: iseckan što sitnije nožem)', 'pil-grudi');
gadja('tuna', 'tuna-sok');
// granica reci: "losos" sadrzi "so" i "sos", ali nije ni zacin ni soja sos
gadja('losos (svež ili odmrznut file)', 'losos');
gadja('losos', 'losos');
// procenat masnoce razlikuje inace iste namirnice
gadja('grčki jogurt 0% m.m.', 'gj0');
gadja('grčki jogurt 5% m.m.', 'gj5');
// razliciti lukovi se ne mesaju
gadja('crveni luk', 'luk-crveni');
gadja('crni luk', 'luk');
// nepostojece ostaje nepoznato (bolje nista nego pogresno)
t('"vanzemaljska trava" -> nista', IO.pogodiNamirnicu('vanzemaljska trava') === null,
  IO.pogodiNamirnicu('vanzemaljska trava'));

console.log('\n----------------------------------------');
console.log(pass + ' proslo, ' + fail + ' palo');
process.exit(fail ? 1 : 0);
