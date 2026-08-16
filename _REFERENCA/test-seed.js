/* ============================================================
   Proverava ugrađeni početni sadržaj (js/seed.js) oba dizajnera.

   Pokretanje:  node _REFERENCA/test-seed.js
   ============================================================ */

const fs = require('fs');
const path = require('path');

const KOREN = path.join(__dirname, '..');

let ok = 0, fail = 0;
function t(naziv, uslov, info) {
  if (uslov) { ok++; console.log('  ok   ' + naziv); }
  else { fail++; console.log('  FAIL ' + naziv + (info !== undefined ? '   -> ' + info : '')); }
}

function ucitajSeed(folder) {
  global.window = global;
  delete global.SEED;
  eval(fs.readFileSync(path.join(KOREN, folder, 'js', 'seed.js'), 'utf8'));
  return global.SEED;
}

/* ============================================================ */
console.log('\n1 · WORKOUTS seed');

const ws = ucitajSeed('WORKOUTS');
t('seed.js definiše window.SEED', !!ws);
t('ima verziju', ws.verzija === 1, ws.verzija);
t('ima tačno 1 šablon', ws.sabloni.length === 1, ws.sabloni.length);

const wsab = ws.sabloni[0];
t('šablon ima naziv', /Full Body/.test(wsab.naziv), wsab.naziv);
t('šablon ima opis', !!wsab.opis && wsab.opis.length > 10, wsab.opis);

const wp = wsab.plan;
t('plan ima treninge', Array.isArray(wp.treninzi) && wp.treninzi.length === 3, wp.treninzi && wp.treninzi.length);
t('plan ima raspored', Array.isArray(wp.raspored) && wp.raspored.length === 7, wp.raspored && wp.raspored.length);

/* mora biti UNUTRASNJI format, ne format za uvoz */
const wv = wp.treninzi[0].vezbe[0];
t('vežba ima grupe (unutrašnji format)', Array.isArray(wv.grupe) && wv.grupe.length > 0, JSON.stringify(wv.grupe));
t('grupa ima g i udeo', wv.grupe[0].g && wv.grupe[0].udeo !== undefined, JSON.stringify(wv.grupe[0]));
t('vežba ima serije', Array.isArray(wv.serije) && wv.serije.length > 0, wv.serije && wv.serije.length);
t('vežba ima izvedbu', Array.isArray(wv.izvedba) && wv.izvedba.length > 0, wv.izvedba && wv.izvedba.length);

/* ime klijentkinje NE sme da bude ugradjeno u aplikaciju */
t('šablon nema ime klijenta', !wp.klijent.ime, JSON.stringify(wp.klijent.ime));
t('šablon nema datum', !wp.klijent.datum, JSON.stringify(wp.klijent.datum));
/* ali struka mora da ostane */
t('cilj je zadržan (koristan deo šablona)', !!wp.klijent.cilj, (wp.klijent.cilj || '').slice(0, 40));

/* KG i odradjeno moraju ostati prazni i u sablonu */
let kgUpisan = 0, odrUpisan = 0;
wp.treninzi.forEach(tr => tr.vezbe.forEach(v => v.serije.forEach(s => {
  if (s.kg) kgUpisan++;
  if (s.odradjeno) odrUpisan++;
})));
t('nijedna serija nema upisan KG', kgUpisan === 0, kgUpisan);
t('nijedna serija nema upisano Odrađeno', odrUpisan === 0, odrUpisan);

/* volumen mora da radi nad seed planom */
global.window = global;
global.localStorage = { _d: {}, getItem() { return null; }, setItem() {}, removeItem() {} };
delete global.WS;
eval(fs.readFileSync(path.join(KOREN, 'WORKOUTS', 'js', 'state.js'), 'utf8'));
const vol = global.WS.volumen(wp);
t('volumen se računa nad šablonom', vol.radneUkupno > 0, vol.radneUkupno + ' radnih serija');
t('ima mišićnih grupa u tabeli', vol.redovi.length >= 5, vol.redovi.length);

/* ============================================================ */
console.log('\n2 · DIETS seed');

const ds = ucitajSeed('DIETS');
t('seed.js definiše window.SEED', !!ds);
t('ima tačno 1 šablon', ds.sabloni.length === 1, ds.sabloni.length);

const dsab = ds.sabloni[0];
t('šablon ima naziv', /obroka/.test(dsab.naziv), dsab.naziv);

const dp = dsab.plan;
t('plan ima obroke', Array.isArray(dp.obroci) && dp.obroci.length > 0, dp.obroci && dp.obroci.length);
t('obrok ima varijante', dp.obroci[0].varijante.length > 0, dp.obroci[0].varijante.length);

/* mora biti UNUTRASNJI format: sastojci sa foodId */
const sast = dp.obroci[0].varijante[0].sastojci;
t('sastojci postoje', Array.isArray(sast) && sast.length > 0, sast && sast.length);
const saId = sast.filter(s => s.foodId).length;
t('sastojci su povezani sa bazom (foodId)', saId > 0, saId + '/' + sast.length);
t('sastojak ima gramažu', sast[0].gramaza !== undefined, JSON.stringify(sast[0]).slice(0, 80));

t('šablon nema ime klijenta', !dp.klijent.ime, JSON.stringify(dp.klijent.ime));

/* makroi moraju da se racunaju nad seed planom */
delete global.DS; delete global.FOODS;
eval(fs.readFileSync(path.join(KOREN, 'DIETS', 'js', 'foods.js'), 'utf8'));
eval(fs.readFileSync(path.join(KOREN, 'DIETS', 'js', 'state.js'), 'utf8'));
const mk = global.DS.makroiVarijante(dp.obroci[0].varijante[0]);
t('makroi se računaju nad šablonom', mk.kcal > 0, Math.round(mk.kcal) + ' kcal');
t('proteini nisu nula', mk.p > 0, mk.p + ' g');

/* ============================================================ */
console.log('\n3 · index.html učitava seed.js pre main.js');

['WORKOUTS', 'DIETS'].forEach(f => {
  const html = fs.readFileSync(path.join(KOREN, f, 'index.html'), 'utf8');
  const iSeed = html.indexOf('js/seed.js');
  const iMain = html.indexOf('js/main.js');
  t(f + ': seed.js je u index.html', iSeed !== -1);
  t(f + ': seed.js dolazi pre main.js', iSeed !== -1 && iMain !== -1 && iSeed < iMain,
    iSeed + ' vs ' + iMain);
});

console.log('\n─────────────────────────────');
console.log(ok + ' prošlo, ' + fail + ' palo');
process.exit(fail ? 1 : 0);
