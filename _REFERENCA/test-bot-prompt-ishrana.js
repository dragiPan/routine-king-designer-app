/* ============================================================
   Proverava da primer iz DIETS/BOT-PROMPT.md (samostalan fajl
   koji se lepi u DRUGOG bota, van ovog projekta) stvarno može da
   se uveze. Ako se format ikad promeni a ovaj fajl ne, test pada -
   isto kao sto test-spec-ishrana.js cuva SPEC.md.

   Pokretanje:  node _REFERENCA/test-bot-prompt-ishrana.js
   ============================================================ */

const fs = require('fs');
const path = require('path');

global.window = global;
global.localStorage = {
  _d: {}, getItem(k) { return this._d[k] || null; },
  setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; }
};

const D = path.join(__dirname, '..', 'DIETS');
['foods.js', 'state.js', 'io.js'].forEach(f =>
  eval(fs.readFileSync(path.join(D, 'js', f), 'utf8')));

let ok = 0, fail = 0;
function t(naziv, uslov, info) {
  if (uslov) { ok++; console.log('  ok   ' + naziv); }
  else { fail++; console.log('  FAIL ' + naziv + (info !== undefined ? '   -> ' + info : '')); }
}

const md = fs.readFileSync(path.join(D, 'BOT-PROMPT.md'), 'utf8');
const jsonBlok = [...md.matchAll(/```json\n([\s\S]*?)```/g)].map(m => m[1])[0];

console.log('\n0 · BOT-PROMPT.md je čitljiv');
t('fajl postoji i ima JSON blok', !!jsonBlok, jsonBlok && jsonBlok.length);

let plan = null, greska = null;
try { plan = IO.izJson(jsonBlok); } catch (e) { greska = e.message; }
t('IO.izJson ne puca', !!plan, greska);

if (plan) {
  console.log('\n1 · Osnovni podaci');
  t('ime klijenta', plan.klijent.ime === 'Ime Prezime', plan.klijent.ime);
  t('napomene sadrže alergiju', /orasi/.test(plan.klijent.napomene), plan.klijent.napomene);
  t('dnevni ciljevi', plan.ciljevi.proteini === 160 && plan.ciljevi.masti === 70 && plan.ciljevi.uh === 300,
    JSON.stringify(plan.ciljevi));
  t('jedan obrok, dve varijante', plan.obroci.length === 1 && plan.obroci[0].varijante.length === 2,
    plan.obroci[0] && plan.obroci[0].varijante.length);

  console.log('\n2 · Varijanta 1: sastojak sa fiksno:true i bez gramaže');
  const v1 = plan.obroci[0].varijante[0];
  t('naziv', v1.naziv === 'Frittata sa krompirom i brokolijem', v1.naziv);
  t('5 sastojaka', v1.sastojci.length === 5, v1.sastojci.length);
  const zacini = v1.sastojci[4];
  t('poslednji sastojak je začini, bez gramaže', zacini.naziv.includes('začini') && !zacini.gramaza,
    JSON.stringify(zacini));
  t('začini su AUTOMATSKI postali fiksno (nema gramaže)', zacini.fiksno === true, zacini.fiksno);
  t('priprema ima 4 puna koraka', v1.priprema.length === 4, v1.priprema.length);
  t('koraci nisu telegrafski (svaki > 30 znakova)',
    v1.priprema.every(k => k.length > 30), v1.priprema.map(k => k.length));

  console.log('\n3 · Varijanta 1: makroi se računaju iz sastojaka (bez ručnog override)');
  const m1 = DS.makroiVarijante(v1);
  t('makroi su izračunati (auto), ne ručni', m1.auto === true, JSON.stringify(m1));
  t('proteini > 0', m1.p > 0, m1.p);
  t('nema nepoznatih sastojaka (svi su prepoznati u bazi)', m1.nepoznatih === 0, m1.nepoznatih);

  console.log('\n4 · Varijanta 2: nepoznat proizvod, ručni makroi override');
  const v2 = plan.obroci[0].varijante[1];
  t('naziv', /Restoranski obrok/i.test(v2.naziv), v2.naziv);
  t('ima ručni rucniMakroi (jer sastojak nije u bazi)', !!v2.rucniMakroi, JSON.stringify(v2.rucniMakroi));
  t('rucniMakroi.p = 30 (iz "makroi" polja u JSON-u)', v2.rucniMakroi && v2.rucniMakroi.p === 30, v2.rucniMakroi);

  const m2 = DS.makroiVarijante(v2);
  t('makroi varijante 2 koriste ručni override (auto:false)', m2.auto === false, JSON.stringify(m2));
  t('makroi varijante 2 = 30/5/10 (iz ručnog override-a)',
    m2.p === 30 && m2.m === 5 && m2.uh === 10, JSON.stringify(m2));

  console.log('\n5 · Zbir po obrocima i dnevni cilj se računaju (primer ima namerno samo 1 od N obroka)');
  const zbir = DS.zbirObroka(plan);
  const dan = DS.dnevniCilj(plan);
  t('zbir ciljP se računa iz obroka (ovde = 40, jedini obrok u primeru)', zbir.p === 40, zbir.p);
  t('dnevni cilj ostaje 160 (iz "ciljevi", nezavisno od broja obroka)', dan.p === 160, dan.p);
  t('DS.ocena ispravno prijavljuje da se NE poklapaju (jer primer ima 1/4 obroka)',
    DS.ocena(zbir.p, dan.p) !== 'ok', DS.ocena(zbir.p, dan.p));
}

console.log('\n6 · Pravila iz teksta se poklapaju sa onim što uvoz stvarno radi');
t('traži PUNU dijakritiku (za razliku od plana treninga)', /PUNOM dijakritikom/.test(md));
t('zabranjuje em dash', /Nikad ne koristi em dash \(Unicode U\+2014/.test(md));
t('kaže da se kalorije ne šalju', /Kalorije se nikad ne šalju/.test(md));
t('naglašava procenat mlečne masti kao identitet namirnice', /IDENTITETA namirnice/.test(md));
t('objašnjava fiksno za sastojke bez gramaže', /izostavi je.{0,40}po ukusu/.test(md) || /automatski postaju fiksni/.test(md));
t('objašnjava ručni makroi override', /ručni fallback/.test(md));
t('traži da napomene/izbor variraju po klijentu', /prilagodi konkretnom klijentu/.test(md));
t('traži pune rečenice sa vremenima/temperaturama, ne telegrafski stil', /telegrafski/.test(md));

const EM_DASH = String.fromCharCode(0x2014);
t('nema em dash u samom fajlu', !md.includes(EM_DASH));

console.log('\n─────────────────────────────');
console.log(ok + ' prošlo, ' + fail + ' palo');
process.exit(fail ? 1 : 0);
