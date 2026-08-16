/* Uvezi stvarni plan iz Excela i proveri sta baza NE prepoznaje:
   node test-primer.js */
const fs = require('fs');
const path = require('path');

global.window = global;
global.localStorage = { _d: {}, getItem(k){return this._d[k]||null}, setItem(k,v){this._d[k]=v} };

const D = path.join(__dirname, '..', 'DIETS', 'js');
eval(fs.readFileSync(path.join(D, 'foods.js'), 'utf8'));
eval(fs.readFileSync(path.join(D, 'state.js'), 'utf8'));
eval(fs.readFileSync(path.join(D, 'io.js'), 'utf8'));

const plan = IO.izJson(fs.readFileSync(path.join(__dirname, '..', 'DIETS', 'primer-plan.json'), 'utf8'));

const nepoznate = new Map();
let ukupno = 0, prepoznato = 0;

console.log('KLIJENT: ' + plan.klijent.ime + '   DNEVNO: ' +
  plan.ciljevi.proteini + ' P / ' + plan.ciljevi.masti + ' M / ' +
  plan.ciljevi.uh + ' UH = ' + DS.kcal(plan.ciljevi.proteini, plan.ciljevi.masti, plan.ciljevi.uh) + ' kcal\n');

plan.obroci.forEach(o => {
  const c = DS.ciljObroka(o);
  console.log(o.naziv + '  (' + o.vreme + ')   cilj ' + c.p + '/' + c.m + '/' + c.uh + ' = ' + c.kcal + ' kcal');
  o.varijante.forEach(v => {
    v.sastojci.forEach(s => {
      if (!s.naziv) return;
      ukupno++;
      if (DS.per100(s)) prepoznato++;
      else if (DS.n(s.gramaza) > 0) nepoznate.set(s.naziv, (nepoznate.get(s.naziv) || 0) + 1);
    });
    const m = DS.makroiVarijante(v);
    const d = k => { const x = Math.abs(m[k] - c[k]) / (c[k] || 1); return x <= 0.10 ? ' ' : (x <= 0.25 ? '~' : '!'); };
    console.log('   ' + d('p') + d('m') + d('uh') + ' ' +
      String(Math.round(m.p)).padStart(3) + 'P ' +
      String(Math.round(m.m)).padStart(3) + 'M ' +
      String(Math.round(m.uh)).padStart(3) + 'UH ' +
      String(m.kcal).padStart(4) + 'kcal  ' + v.naziv);
  });
  console.log('');
});

console.log('--------------------------------------------------');
console.log('sastojaka: ' + ukupno + ', prepoznato iz baze: ' + prepoznato +
            ' (' + Math.round(prepoznato / ukupno * 100) + '%)');
if (nepoznate.size) {
  console.log('\nNEPOZNATO (dodaj u foods.js):');
  [...nepoznate.entries()].sort((a, b) => b[1] - a[1])
    .forEach(([n, c]) => console.log('  ' + String(c) + 'x  ' + n));
} else {
  console.log('sve namirnice prepoznate');
}
