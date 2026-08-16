/* ============================================================
   Proverava da primeri iz WORKOUTS/SPEC.md stvarno mogu da se
   uvezu. Ako se format ikad promeni a SPEC ne, ovaj test pada —
   pa dokument koji daješ svojim botovima ne može tiho da zastari.

   Pokretanje:  node _REFERENCA/test-spec.js
   ============================================================ */

const fs = require('fs');
const path = require('path');

global.window = global;
global.localStorage = {
  _d: {}, getItem(k) { return this._d[k] || null; },
  setItem(k, v) { this._d[k] = v; }, removeItem(k) { delete this._d[k]; }
};

const W = path.join(__dirname, '..', 'WORKOUTS');
['exercises.js', 'state.js', 'io.js'].forEach(f =>
  eval(fs.readFileSync(path.join(W, 'js', f), 'utf8')));

let ok = 0, fail = 0;
function t(naziv, uslov, info) {
  if (uslov) { ok++; console.log('  ok   ' + naziv); }
  else { fail++; console.log('  FAIL ' + naziv + (info !== undefined ? '   -> ' + info : '')); }
}

/* ---------- izvuci blokove iz SPEC.md ---------- */
const spec = fs.readFileSync(path.join(W, 'SPEC.md'), 'utf8');
const blokovi = [...spec.matchAll(/```(\w*)\n([\s\S]*?)```/g)]
  .map(m => ({ jezik: m[1], telo: m[2] }));

console.log('\n0 · SPEC.md je čitljiv');
t('SPEC.md postoji i ima blokove koda', blokovi.length >= 3, blokovi.length);

const jsonBlok = blokovi.find(b => b.jezik === 'json');
const tekstBlok = blokovi.find(b => b.jezik === '' && /^KLIJENT:/m.test(b.telo));
const promptBlok = blokovi.find(b => b.jezik === '' && /Vrati SAMO JSON/.test(b.telo));

t('ima JSON primer', !!jsonBlok);
t('ima tekstualni primer', !!tekstBlok);
t('ima prompt za bota', !!promptBlok);

/* ============================================================ */
console.log('\n1 · JSON primer iz SPEC-a se uvozi');

let pj = null, greska = null;
try { pj = IO.izJson(jsonBlok.telo); } catch (e) { greska = e.message; }
t('IO.izJson ne puca', !!pj, greska);

if (pj) {
  t('ime klijenta', pj.klijent.ime === 'Ime Prezime', pj.klijent.ime);
  t('split iz parametara', pj.parametri.split === 'Full Body', pj.parametri.split);
  t('raspored ima 2 dana', pj.raspored.length === 2, pj.raspored.length);
  t('zagrevanje ima 2 koraka', pj.zagrevanje.length === 2, pj.zagrevanje.length);
  t('jedan trening', pj.treninzi.length === 1, pj.treninzi.length);

  const v = pj.treninzi[0].vezbe[0];
  t('vežba je uvezena', v && v.naziv === 'Leg press 45 stepeni', v && v.naziv);
  t('dve serije', v.serije.length === 2, v.serije.length);
  t('ponavljanja 8-12', v.serije[0].ponavljanja === '8-12', v.serije[0].ponavljanja);
  t('RPE prve serije je 7', String(v.serije[0].rpe) === '7', v.serije[0].rpe);
  t('složena vežba', v.slozena === true, v.slozena);
  t('skok 2.5', WS.n(v.skok) === 2.5, v.skok);
  t('zamena je preneta', /Hack squat/.test(v.zamena), v.zamena);
  t('izvedba ima 2 koraka', v.izvedba.length === 2, v.izvedba.length);

  t('dve mišićne grupe', v.grupe.length === 2, v.grupe.length);
  t('kvadriceps udeo 1', v.grupe[0].udeo === 1, JSON.stringify(v.grupe[0]));
  t('gluteus udeo 0.5', v.grupe[1].udeo === 0.5, JSON.stringify(v.grupe[1]));

  /* ono sto SPEC izricito obecava */
  t('KG ostaje prazno (SPEC to obećava)',
    v.serije.every(s => !s.kg), JSON.stringify(v.serije.map(s => s.kg)));
  t('Odrađeno ostaje prazno (SPEC to obećava)',
    v.serije.every(s => !s.odradjeno), JSON.stringify(v.serije.map(s => s.odradjeno)));

  t('feedback pitanja preneta', pj.treninzi[0].feedback.length === 2, pj.treninzi[0].feedback.length);
  t('pravila progresije', pj.pravilaProgresije.length === 1, pj.pravilaProgresije.length);
  t('legenda', pj.legenda.length === 1 && pj.legenda[0].pojam === 'RPE', JSON.stringify(pj.legenda));

  /* volumen: 2 serije, kvadriceps pun udeo, gluteus pola */
  const vol = WS.volumen(pj);
  const kv = vol.redovi.find(r => /kvadriceps/i.test(r.grupa));
  const gl = vol.redovi.find(r => /gluteus/i.test(r.grupa));
  t('kvadriceps dobija 2 serije', kv && kv.ukupno === 2, kv && kv.ukupno);
  t('gluteus dobija 1 (0.5 od 2)', gl && gl.ukupno === 1, gl && gl.ukupno);
  t('radne serije se ne dupliraju', vol.radneUkupno === 2, vol.radneUkupno);
}

/* ============================================================ */
console.log('\n2 · Tekstualni primer iz SPEC-a se uvozi');

let pt = null; greska = null;
try { pt = IO.izTeksta(tekstBlok.telo); } catch (e) { greska = e.message; }
t('IO.izTeksta ne puca', !!pt, greska);

if (pt) {
  t('ime klijenta', pt.klijent.ime === 'Ime Prezime', pt.klijent.ime);
  t('datum', pt.klijent.datum === '16.08.2026', pt.klijent.datum);
  t('parametri: split', pt.parametri.split === 'Full Body', pt.parametri.split);
  t('parametri: frekvencija', pt.parametri.frekvencija === '3x nedeljno', pt.parametri.frekvencija);
  t('raspored ima 2 reda', pt.raspored.length === 2, pt.raspored.length);
  t('prvi dan je Ponedeljak', pt.raspored[0].dan === 'Ponedeljak', pt.raspored[0].dan);
  t('zagrevanje ima 2 koraka', pt.zagrevanje.length === 2, pt.zagrevanje.length);
  t('jedan trening', pt.treninzi.length === 1, pt.treninzi.length);
  t('trening ima 2 vežbe', pt.treninzi[0].vezbe.length === 2,
    pt.treninzi[0].vezbe.map(v => v.naziv).join(' | '));

  const lp = pt.treninzi[0].vezbe[0];
  t('prva vežba: leg press', /leg press/i.test(lp.naziv), lp.naziv);
  t('pauza iz zaglavlja vežbe', lp.pauza === '3 min', lp.pauza);
  t('komentar iz zaglavlja vežbe', /plitka dubina/.test(lp.komentar), lp.komentar);
  t('dve serije', lp.serije.length === 2, lp.serije.length);
  t('tempo je pročitan', /2 sekunde/.test(lp.tempo), lp.tempo);
  t('zamena je pročitana', /Hack squat/.test(lp.zamena), lp.zamena);
  t('izvedba ima 2 koraka', lp.izvedba.length === 2, lp.izvedba.length);

  /* red "Grupe: Kvadriceps 1, Gluteus maximus 0.5" */
  t('Grupe: red je pročitan', lp.grupe.length === 2, JSON.stringify(lp.grupe));
  t('kvadriceps udeo 1', lp.grupe[0] && lp.grupe[0].udeo === 1, JSON.stringify(lp.grupe[0]));
  t('gluteus udeo 0.5', lp.grupe[1] && lp.grupe[1].udeo === 0.5, JSON.stringify(lp.grupe[1]));

  t('KG ostaje prazno', lp.serije.every(s => !s.kg));
  t('Odrađeno ostaje prazno', lp.serije.every(s => !s.odradjeno));

  const cp = pt.treninzi[0].vezbe[1];
  t('druga vežba: chest press', /chest press/i.test(cp.naziv), cp.naziv);
  t('druga vežba dopunjena iz biblioteke (grupe)',
    cp.grupe.length && cp.grupe[0].g !== 'Ostalo', JSON.stringify(cp.grupe));

  t('feedback pitanja', pt.treninzi[0].feedback.length === 2, pt.treninzi[0].feedback.length);
  t('pravila progresije', pt.pravilaProgresije.length === 1, pt.pravilaProgresije.length);
  t('legenda: RPE', pt.legenda.length === 1 && pt.legenda[0].pojam === 'RPE',
    JSON.stringify(pt.legenda));
}

/* ============================================================ */
console.log('\n3 · Prompt za bota se slaže sa onim što uvoz stvarno radi');

if (promptBlok) {
  const p = promptBlok.telo;
  t('prompt zabranjuje kg', /NIKAD ne popunjavaj "kg"/.test(p));
  t('prompt traži srpski latinicom', /latinicom/i.test(p));
  t('prompt objašnjava udeo 0.5', /0\.5/.test(p));
  t('prompt kaže da se volumen ne šalje', /ne šalji tabelu volumena/i.test(p));

  /* svako polje koje prompt pominje mora da postoji u praznom planu */
  const prazan = WS.prazanPlan();
  ['klijent', 'parametri', 'raspored', 'zagrevanje', 'treninzi',
   'pravilaProgresije', 'legenda', 'napomene'].forEach(k => {
    t('prazan plan ima "' + k + '"', prazan[k] !== undefined);
    t('prompt pominje "' + k + '"', p.indexOf(k) !== -1);
  });
}

console.log('\n─────────────────────────────');
console.log(ok + ' prošlo, ' + fail + ' palo');
process.exit(fail ? 1 : 0);
