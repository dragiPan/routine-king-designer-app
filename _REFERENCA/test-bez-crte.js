/* ============================================================
   Em dash (Unicode U+2014) se ne koristi nigde u projektu -
   pravilo korisnika od 16.08.2026. Umesto njega ide obično "-".

   Karakter se ovde namerno NE piše kao doslovan glif u izvoru
   (nego preko String.fromCharCode) - inace bi ovaj fajl sam sebe
   prijavio kao prekrsioca pravila koje proverava.

   Skenira sve fajlove praćene u git-u (git ls-files), osim
   graphify-out/ koji je generisan medjurezultat.

   Pokretanje:  node _REFERENCA/test-bez-crte.js
   ============================================================ */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const KOREN = path.join(__dirname, '..');
const IZUZETI = /graphify-out|(^|[\\/])\.git([\\/]|$)/;
const EM_DASH = String.fromCharCode(0x2014);

let ok = 0, fail = 0;

const lista = execSync('git ls-files', { cwd: KOREN, encoding: 'utf8' })
  .split('\n').filter(Boolean).filter(f => !IZUZETI.test(f));

console.log('\nProjekat ne koristi em dash (U+2014) nigde\n');

let ukupnoProblema = 0;
lista.forEach(rel => {
  const p = path.join(KOREN, rel);
  if (!fs.existsSync(p)) return;
  let s;
  try { s = fs.readFileSync(p, 'utf8'); } catch (e) { return; }
  if (!s.includes(EM_DASH)) return;

  ukupnoProblema++;
  const redovi = s.split(/\r?\n/);
  const mesta = [];
  redovi.forEach((red, i) => { if (red.includes(EM_DASH)) mesta.push('red ' + (i + 1)); });

  fail++;
  console.log('  FAIL ' + rel + '   -> ' + mesta.slice(0, 5).join(', ') +
    (mesta.length > 5 ? ' ... i jos ' + (mesta.length - 5) : ''));
});

if (!ukupnoProblema) {
  ok++;
  console.log('  ok   nijedan praćen fajl ne sadrži em-dash (' + lista.length + ' fajlova provereno)');
}

console.log('\n─────────────────────────────');
console.log(ok + ' prošlo, ' + fail + ' palo');
process.exit(fail ? 1 : 0);
