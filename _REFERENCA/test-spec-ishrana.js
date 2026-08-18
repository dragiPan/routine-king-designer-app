/* ============================================================
   Proverava da primer iz DIETS/SPEC.md stvarno moze da se uveze.
   Ako se format ikad promeni a SPEC ne, ovaj test pada - isto kao
   sto test-spec.js cuva WORKOUTS/SPEC.md.

   Pokretanje:  node _REFERENCA/test-spec-ishrana.js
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

const spec = fs.readFileSync(path.join(D, 'SPEC.md'), 'utf8');
const blokovi = [...spec.matchAll(/```(\w*)\n([\s\S]*?)```/g)]
  .map(m => ({ jezik: m[1], telo: m[2] }));

console.log('\n0 · SPEC.md je čitljiv');
t('SPEC.md postoji i ima blokove koda', blokovi.length >= 3, blokovi.length);

const jsonBlok = blokovi.find(b => b.jezik === 'json');
const tekstBlok = blokovi.find(b => b.jezik === '' && /^KLIJENT:/m.test(b.telo));
const kodBlok = blokovi.find(b => b.jezik === 'js');

t('ima JSON primer', !!jsonBlok);
t('ima tekstualni primer', !!tekstBlok);
t('ima primer dodavanja namirnice u bazu', !!kodBlok);

/* ============================================================ */
console.log('\n1 · JSON primer iz SPEC-a se uvozi');

let pj = null, greska = null;
try { pj = IO.izJson(jsonBlok.telo); } catch (e) { greska = e.message; }
t('IO.izJson ne puca', !!pj, greska);

if (pj) {
  t('ime klijenta', pj.klijent.ime === 'Klijentkinja', pj.klijent.ime);
  t('cilj', /Mršavljenje/.test(pj.klijent.cilj), pj.klijent.cilj);
  t('dnevni ciljevi', pj.ciljevi.proteini === 160 && pj.ciljevi.masti === 70 && pj.ciljevi.uh === 300,
    JSON.stringify(pj.ciljevi));
  t('jedan obrok', pj.obroci.length === 1, pj.obroci.length);
  t('jedna varijanta', pj.obroci[0].varijante.length === 1, pj.obroci[0].varijante.length);

  const v = pj.obroci[0].varijante[0];
  t('varijanta je uvezena', v.naziv === 'Frittata sa krompirom i brokolijem', v.naziv);
  t('4 sastojka', v.sastojci.length === 4, v.sastojci.length);
  t('priprema ima 3 koraka', v.priprema.length === 3, v.priprema.length);

  const m = DS.makroiVarijante(v);
  t('makroi se računaju automatski (nema ručnog override)', m.auto === true, JSON.stringify(m));
  t('nema nepoznatih sastojaka', m.nepoznatih === 0, m.nepoznatih);
  t('proteini > 0', m.p > 0, m.p);

  /* SPEC izricito obecava */
  t('kalorije se NE šalju u JSON primeru (računaju se same)',
    !jsonBlok.telo.includes('"kalorije"') || jsonBlok.telo.includes('autoKcal'));
}

/* ============================================================ */
console.log('\n2 · Tekstualni primer iz SPEC-a se uvozi');

let pt = null; greska = null;
try { pt = IO.izTeksta(tekstBlok.telo); } catch (e) { greska = e.message; }
t('IO.izTeksta ne puca', !!pt, greska);

if (pt) {
  t('ime klijenta', pt.klijent.ime === 'Klijentkinja', pt.klijent.ime);
  t('dnevni ciljevi', pt.ciljevi.proteini === 160 && pt.ciljevi.masti === 70 && pt.ciljevi.uh === 300,
    JSON.stringify(pt.ciljevi));
  t('bar jedan obrok', pt.obroci.length >= 1, pt.obroci.length);

  const o1 = pt.obroci[0];
  t('obrok 1 ima cilj makroe', o1.ciljP === 40 && o1.ciljM === 20 && o1.ciljUH === 75,
    JSON.stringify({ p: o1.ciljP, m: o1.ciljM, uh: o1.ciljUH }));
  t('obrok 1 ima bar 2 varijante', o1.varijante.length >= 2, o1.varijante.length);

  const v1 = o1.varijante[0];
  t('varijanta 1 naziv', /Frittata/.test(v1.naziv), v1.naziv);
  t('varijanta 1 ima sastojke', v1.sastojci.length === 4, v1.sastojci.length);
  t('varijanta 1 ima 3 koraka pripreme', v1.priprema.length === 3, v1.priprema.length);

  const v2 = o1.varijante[1];
  t('varijanta 2 naziv', /Ovsena kaša/.test(v2.naziv), v2.naziv);
}

/* ============================================================ */
console.log('\n3 · Prompt za bota se slaže sa onim što uvoz stvarno radi');

/* prompt za bota je markdown citat (linije koje pocinju sa "> "),
   ne ograđen kod-blok kao ostali primeri */
const odeljak4 = spec.split('## 4. Prompt za bota')[1] || '';
const promptLinije = odeljak4.split('\n').filter(l => l.startsWith('> ')).map(l => l.slice(2));
const p = promptLinije.join(' ');

t('ima prompt za bota (citat sa "> ")', promptLinije.length > 5, promptLinije.length);
t('traži srpski latinicom sa punom dijakritikom', /dijakritikom/i.test(p));
t('zabranjuje em dash preko Unicode imena (ne doslovnim glifom)',
  /em dash \(Unicode U\+2014/.test(p));
t('kaže da se kalorije ne šalju', /Kalorije ne šalji/.test(p));
t('naglašava procenat mlečne masti', /procenat mlečne masti/i.test(p));
t('traži da zbir ciljP da ciljevi.proteini', /ciljevi\.proteini/.test(p));

const EM_DASH = String.fromCharCode(0x2014);
t('nema em dash u samom SPEC.md', !spec.includes(EM_DASH));

console.log('\n─────────────────────────────');
console.log(ok + ' prošlo, ' + fail + ' palo');
process.exit(fail ? 1 : 0);
