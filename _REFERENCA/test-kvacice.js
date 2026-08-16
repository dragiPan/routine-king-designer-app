/* ============================================================
   Čuva srpsku latinicu SA kvačicama (č ć ž š đ) u oba dizajnera.

   Ako neko (ili ja) ubaci tekst bez kvačica, ovaj test pada i kaže
   tačno gde. Klijent ne sme da dobije PDF na "čelavici".

   Pokretanje:  node _REFERENCA/test-kvacice.js
   ============================================================ */

const fs = require('fs');
const path = require('path');

const KOREN = path.join(__dirname, '..');

let ok = 0, fail = 0;
function t(naziv, uslov, info) {
  if (uslov) { ok++; console.log('  ok   ' + naziv); }
  else { fail++; console.log('  FAIL ' + naziv + (info !== undefined ? '\n         ' + info : '')); }
}

/* Reči koje se u srpskom OBAVEZNO pišu sa kvačicom.
   Ključ je pogrešan oblik (bez kvačice), vrednost ispravan. */
const TREBA = {
  'sablon': 'šablon', 'sabloni': 'šabloni', 'sablona': 'šablona', 'sablone': 'šablone',
  'sacuvaj': 'sačuvaj', 'sacuvan': 'sačuvan', 'sacuvano': 'sačuvano', 'sacuvana': 'sačuvana',
  'ucitan': 'učitan', 'ucitaj': 'učitaj',
  'racuna': 'računa', 'racun': 'račun', 'izracun': 'izračun', 'preracunaj': 'preračunaj',
  'gramaza': 'gramaža', 'gramaze': 'gramaže', 'gramazu': 'gramažu',
  'rucno': 'ručno', 'rucni': 'ručni',
  'sta': 'šta', 'moze': 'može', 'nece': 'neće', 'zeli': 'želi', 'jos': 'još',
  'vise': 'više', 'nista': 'ništa', 'vec': 'već', 'ce': 'će',
  'greska': 'greška', 'citanje': 'čitanje', 'citanju': 'čitanju',
  'uskladjeno': 'usklađeno', 'vraceno': 'vraćeno', 'moguce': 'moguće',
  'sledeci': 'sledeći', 'pocetni': 'početni', 'obrisi': 'obriši', 'otkazi': 'otkaži',
  'tezina': 'težina', 'visina': 'visina',
  'mrsavljenje': 'mršavljenje', 'odrzavanje': 'održavanje',
  'dorucak': 'doručak', 'rucak': 'ručak', 'vecera': 'večera',
  'povrce': 'povrće', 'voce': 'voće', 'mlecni': 'mlečni',
  'secer': 'šećer', 'secerac': 'šećerac', 'psenicna': 'pšenična',
  'grcki': 'grčki', 'pirinac': 'pirinač', 'oljusten': 'oljušten',
  'zumancetom': 'žumancetom', 'ocedjena': 'oceđena', 'koze': 'kože',
  'curetina': 'ćuretina', 'oslic': 'oslić', 'spanac': 'spanać',
  'sargarepa': 'šargarepa', 'narandza': 'narandža', 'pomorandze': 'pomorandže',
  'dumbir': 'đumbir', 'svez': 'svež', 'prasak': 'prašak', 'zacini': 'začini',
  'bobicasto': 'bobičasto', 'cedjen': 'ceđen',
  'vezba': 'vežba', 'vezbe': 'vežbe', 'vezbi': 'vežbi', 'vezbu': 'vežbu',
  'misicna': 'mišićna', 'misicne': 'mišićne', 'kilaza': 'kilaža', 'kilazu': 'kilažu',
  'odradjeno': 'odrađeno', 'izvedba': 'izvedba', 'zamena': 'zamena',
  'stampa': 'štampa', 'stampaj': 'štampaj', 'sacekaj': 'sačekaj',
  'ukljuci': 'uključi', 'iskljuci': 'isključi', 'nedostizni': 'nedostižni'
};

/* Izvlaci tekst koji korisnik STVARNO vidi:
   - string literali u JS (bez komentara)
   - tekst izmedju HTML tagova
   Preskace: id-jeve, imena funkcija, CSS klase, putanje. */
function vidljivTekst(fajl) {
  let src = fs.readFileSync(fajl, 'utf8');
  const komadi = [];

  /* sin:[...] su kljucevi za prepoznavanje naziva pri uvozu, ne
     prikazuju se nigde. Namerno su bez kvacica jer se pri poredjenju
     ionako skidaju (io.js -> normal()). Isto vazi za zamena/sinonime
     u bazi vezbi. */
  src = src.replace(/sin\s*:\s*\[[^\]]*\]/g, 'sin:[]');

  if (fajl.endsWith('.html')) {
    /* tekst izmedju tagova + title/placeholder atributi */
    [...src.matchAll(/>([^<]+)</g)].forEach(m => komadi.push({ t: m[1], l: null }));
    [...src.matchAll(/(?:title|placeholder)="([^"]+)"/g)].forEach(m => komadi.push({ t: m[1], l: null }));
    return komadi;
  }

  src.split(/\r?\n/).forEach((linija, i) => {
    /* preskoci komentare - oni se ne prikazuju korisniku */
    const bezKom = linija.replace(/\/\*.*?\*\//g, '').replace(/\/\/.*$/, '');
    if (/^\s*[*]/.test(linija)) return;

    const m = bezKom.match(/'[^']*'|"[^"]*"/g);
    if (!m) return;
    m.forEach(s => {
      const t = s.slice(1, -1);
      if (t.length < 3) return;
      if (!/ /.test(t)) return;              // jedna rec bez razmaka -> najcesce kljuc
      if (/^[<>\/#.\[]/.test(t)) return;     // selektor ili tag
      if (/data-|class=|style=/.test(t) && !/[a-zčćžšđ]{4,} [a-zčćžšđ]{3,}/i.test(t)) return;
      komadi.push({ t: t, l: i + 1 });
    });
  });
  return komadi;
}

function proveri(fajl) {
  const puna = path.join(KOREN, fajl);
  if (!fs.existsSync(puna)) return [];
  const problemi = [];

  vidljivTekst(puna).forEach(k => {
    /* tekst koji vec ima kvacice je sigurno namerno pisan */
    k.t.split(/[^A-Za-zčćžšđČĆŽŠĐ]+/).forEach(rec => {
      if (!rec) return;
      const mala = rec.toLowerCase();
      if (!TREBA[mala]) return;
      if (TREBA[mala] === mala) return;
      problemi.push((k.l ? 'red ' + k.l + ': ' : '') + '"' + rec + '" -> "' + TREBA[mala] + '"   u: ' + k.t.trim().slice(0, 70));
    });
  });
  return problemi;
}

const FAJLOVI = [
  'WORKOUTS/index.html', 'WORKOUTS/js/ui.js', 'WORKOUTS/js/main.js',
  'WORKOUTS/js/state.js', 'WORKOUTS/js/io.js', 'WORKOUTS/js/exercises.js',
  'DIETS/index.html', 'DIETS/js/ui.js', 'DIETS/js/main.js',
  'DIETS/js/state.js', 'DIETS/js/io.js', 'DIETS/js/foods.js'
];

console.log('\nSrpska latinica sa kvačicama - vidljiv tekst\n');

FAJLOVI.forEach(f => {
  const p = proveri(f);
  t(f, p.length === 0, p.slice(0, 8).join('\n         ') +
    (p.length > 8 ? '\n         ... i još ' + (p.length - 8) : ''));
});

console.log('\n─────────────────────────────');
console.log(ok + ' prošlo, ' + fail + ' palo');
process.exit(fail ? 1 : 0);
