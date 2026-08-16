/* ============================================================
   Pravi js/seed.js za oba dizajnera.

   Seed je tvoj pravi plan, ugrađen u aplikaciju, da prvi put kad
   je otvoriš ne gledaš prazan papir nego imaš gotov šablon i
   klijenta u spisku.

   Seje se SAMO jednom (pamti se zastavica u pregledaču), pa ti
   kasnije ne vraća obrisano nazad.

   Pokretanje:  node _REFERENCA/napravi-seed.js
   ============================================================ */

const fs = require('fs');
const path = require('path');
const { ucitaj } = require('./pripremi-plan.js');

const KOREN = path.join(__dirname, '..');

const POSLOVI = [
  {
    folder: 'WORKOUTS',
    sablon: 'Full Body 3x nedeljno - polazni',
    opis: 'Tvoj postojeći plan iz Excel-a, kao polazna tačka za novog klijenta.'
  },
  {
    folder: 'DIETS',
    sablon: '4 obroka, 5 varijanti - polazni',
    opis: 'Tvoj postojeći plan ishrane iz Excel-a, kao polazna tačka.'
  }
];

for (const p of POSLOVI) {
  const { plan } = ucitaj(p.folder);
  const obj = JSON.parse(plan);

  /* Klijent u seed-u ide bez imena: plan je koristan kao sablon,
     ali ime stvarne klijentkinje ne treba da stoji ugradjeno u
     aplikaciju koja se kopira na drugi racunar. */
  const zaSablon = JSON.parse(JSON.stringify(obj));
  if (zaSablon.klijent) {
    zaSablon.klijent.ime = '';
    zaSablon.klijent.datum = '';
  }

  const telo =
    '/* ============================================================\n' +
    '   POCETNI SADRZAJ  (' + p.folder + ')\n' +
    '\n' +
    '   Ovo je tvoj postojeci plan, ugradjen kao sablon da prvi put\n' +
    '   ne kreces od praznog papira.\n' +
    '\n' +
    '   Seje se SAMO jednom. Ako obrises sablon, nece se vratiti.\n' +
    '   Fajl pravi _REFERENCA/napravi-seed.js - ne diraj ga rucno,\n' +
    '   nego promeni primer-plan.json pa pokreni skriptu ponovo.\n' +
    '   ============================================================ */\n\n' +
    'window.SEED = {\n' +
    '  verzija: 1,\n' +
    '  sabloni: [\n' +
    '    {\n' +
    '      naziv: ' + JSON.stringify(p.sablon) + ',\n' +
    '      opis: ' + JSON.stringify(p.opis) + ',\n' +
    '      plan: ' + JSON.stringify(zaSablon) + '\n' +
    '    }\n' +
    '  ]\n' +
    '};\n';

  const put = path.join(KOREN, p.folder, 'js', 'seed.js');
  fs.writeFileSync(put, telo, 'utf8');
  console.log('  ok   ' + p.folder + '/js/seed.js  (' +
              Math.round(telo.length / 1024) + ' KB)  - šablon: ' + p.sablon);
}

console.log('\nGotovo. Ne zaboravi <script src="js/seed.js"> u index.html.');
