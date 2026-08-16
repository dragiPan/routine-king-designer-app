/* ============================================================
   Proverava dugme "Provera" u oba dizajnera — da javi ono što
   stvarno fali, a da ne viče na ono što je u redu.

   Pokretanje:  node _REFERENCA/test-provera.js
   ============================================================ */

const fs = require('fs');
const path = require('path');
const { ucitaj } = require('./pripremi-plan.js');

const KOREN = path.join(__dirname, '..');

let ok = 0, fail = 0;
function t(naziv, uslov, info) {
  if (uslov) { ok++; console.log('  ok   ' + naziv); }
  else { fail++; console.log('  FAIL ' + naziv + (info !== undefined ? '   -> ' + info : '')); }
}

/* ============================================================ */
console.log('\n1 · WORKOUTS provera');

let plan = JSON.parse(ucitaj('WORKOUTS').plan);
const WS = global.WS;

let up = WS.upozorenja(plan);
t('pravi plan ne pravi lavinu upozorenja', up.poruke.length <= 5,
  up.poruke.length + ': ' + up.poruke.slice(0, 3).join(' | '));

/* namerno pokvari plan i vidi da li primeti */
let lose = JSON.parse(JSON.stringify(plan));
lose.treninzi[0].vezbe[0].izvedba = ['', '  '];
lose.treninzi[0].vezbe[1].zamena = '';
lose.treninzi[1].vezbe = [];
lose.raspored[0].trening = 'TRENING 9';

up = WS.upozorenja(lose);
const spojeno = up.poruke.join('\n');
t('primeti vežbu bez izvedbe', /nema opis izvedbe/.test(spojeno));
t('primeti vežbu bez zamene', /nema zamensku/.test(spojeno));
t('primeti trening bez vežbi', /nema nijednu vežbu/.test(spojeno));
t('primeti raspored koji pominje nepostojeći trening',
  /TRENING 9/.test(spojeno), spojeno.split('\n').filter(x => /TRENING 9/.test(x)).join(''));

/* prazan plan ne sme da pukne */
let pukao = null;
try { WS.upozorenja(WS.prazanPlan()); } catch (e) { pukao = e.message; }
t('prazan plan ne ruši proveru', !pukao, pukao);

/* ============================================================ */
console.log('\n2 · DIETS provera');

plan = JSON.parse(ucitaj('DIETS').plan);
const DS = global.DS;

up = DS.upozorenja(plan);
t('vraća poruke, zbir i dnevni cilj',
  Array.isArray(up.poruke) && up.zbir && up.dan);

t('na pravom planu javlja odstupanja, ali ne stotine',
  up.poruke.length > 0 && up.poruke.length < 30, up.poruke.length);

/* zbir ciljeva po obrocima se poklapa sa dnevnim ciljem -> bez te poruke */
t('ne javlja lažni nesklad dnevnog zbira',
  !/zbir po obrocima/.test(up.poruke.join('\n')),
  up.poruke.filter(x => /zbir po obrocima/.test(x)).join(' | '));

/* prag mora da bude labav: 13% razlike NE sme da se javi */
const blizu = JSON.parse(JSON.stringify(plan));
blizu.obroci.forEach(o => { o.varijante = o.varijante.slice(0, 1); });
const v0 = blizu.obroci[0].varijante[0];
const m0 = DS.makroiVarijante(v0);
blizu.obroci[0].ciljP = DS.r1(m0.p / 1.13);   // varijanta je 13% iznad cilja
blizu.obroci[0].ciljM = DS.r1(m0.m);
blizu.obroci[0].ciljUH = DS.r1(m0.uh);
const upBlizu = DS.upozorenja(blizu);
t('13% odstupanja se NE javlja (bilo bi buka)',
  !upBlizu.poruke.some(x => x.indexOf(v0.naziv) === -1 ? false : /proteina/.test(x)),
  upBlizu.poruke.filter(x => /proteina/.test(x)).join(' | '));

/* ali 40% mora da se javi */
const daleko = JSON.parse(JSON.stringify(blizu));
daleko.obroci[0].ciljP = DS.r1(m0.p / 1.4);
const upDaleko = DS.upozorenja(daleko);
t('40% odstupanja SE javlja',
  upDaleko.poruke.some(x => /proteina/.test(x)),
  upDaleko.poruke.join(' | ').slice(0, 120));

/* pokvari plan namerno */
lose = JSON.parse(JSON.stringify(plan));
lose.obroci[0].varijante[0].priprema = ['', ' '];
lose.obroci[0].varijante[1].sastojci = [];
lose.obroci[1].varijante[0].sastojci[0].foodId = null;
lose.obroci[1].varijante[0].sastojci[0].per100 = null;
lose.obroci[2].varijante = [];

up = DS.upozorenja(lose);
const sp2 = up.poruke.join('\n');
t('primeti varijantu bez pripreme', /nema opis pripreme/.test(sp2));
t('primeti varijantu bez sastojaka', /nema nijedan sastojak/.test(sp2));
t('primeti sastojak koji nije u bazi', /nije povezan sa bazom/.test(sp2));
t('primeti obrok bez varijanti', /nema nijednu varijantu/.test(sp2));

/* nesklad dnevnog zbira mora da se javi kad ga stvarno ima */
const nesklad = JSON.parse(JSON.stringify(plan));
nesklad.ciljevi.proteini = DS.r1(DS.zbirObroka(nesklad).p * 1.5);
up = DS.upozorenja(nesklad);
t('primeti nesklad zbira obroka i dnevnog cilja',
  /zbir po obrocima/.test(up.poruke.join('\n')),
  up.poruke.filter(x => /zbir/.test(x)).join(' | '));

pukao = null;
try { DS.upozorenja(DS.prazanPlan()); } catch (e) { pukao = e.message; }
t('prazan plan ne ruši proveru', !pukao, pukao);

/* ============================================================ */
console.log('\n3 · Dugme postoji u oba dizajnera');

['WORKOUTS', 'DIETS'].forEach(f => {
  const html = fs.readFileSync(path.join(KOREN, f, 'index.html'), 'utf8');
  t(f + ': ima dugme Provera', /data-tb="provera"/.test(html));
  const main = fs.readFileSync(path.join(KOREN, f, 'js', 'main.js'), 'utf8');
  t(f + ': main.js obrađuje provera', /case 'provera'/.test(main));
  t(f + ': ima otvoriUpozorenja', /function otvoriUpozorenja/.test(main));
});

console.log('\n─────────────────────────────');
console.log(ok + ' prošlo, ' + fail + ' palo');
process.exit(fail ? 1 : 0);
