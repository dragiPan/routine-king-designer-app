/* ============================================================
   Pretvara primer-plan.json (format za UVOZ, onakav kakav ti
   vraćaju drugi botovi) u unutrašnji format aplikacije - isto
   onako kako to uradi dugme "Uvoz" u samom dizajneru.

   Bez ovoga provera ispisa laže: sirov JSON nema foodId ni
   grupe, pa bi makroi u PDF-u ispali 0 iako je aplikacija
   ispravna.
   ============================================================ */

const fs = require('fs');
const path = require('path');

const KOREN = path.join(__dirname, '..');

/* svaki dizajner ima svoju bazu i svoj io.js */
const APPS = {
  WORKOUTS: { baza: 'exercises.js', kljuc: 'dpx_trening_plan' },
  DIETS:    { baza: 'foods.js',     kljuc: 'dpx_diet_plan' }
};

function ucitaj(folder) {
  const cfg = APPS[folder];
  if (!cfg) throw new Error('nepoznat dizajner: ' + folder);

  /* cist lazni browser za svaki poziv, da se dva dizajnera ne mesaju */
  global.window = global;
  global.localStorage = {
    _d: {},
    getItem(k) { return this._d[k] || null; },
    setItem(k, v) { this._d[k] = v; },
    removeItem(k) { delete this._d[k]; }
  };
  delete global.IO; delete global.UI; delete global.DS; delete global.WS;
  delete global.FOODS; delete global.EXERCISES;

  const dir = path.join(KOREN, folder, 'js');
  ['' + cfg.baza, 'state.js', 'io.js'].forEach(f => {
    eval(fs.readFileSync(path.join(dir, f), 'utf8'));
  });

  const sirovo = fs.readFileSync(path.join(KOREN, folder, 'primer-plan.json'), 'utf8');
  const plan = global.IO.izJson(sirovo);

  return { kljuc: cfg.kljuc, plan: JSON.stringify(plan) };
}

module.exports = { ucitaj, APPS };
