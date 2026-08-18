/* ============================================================
   Proverava da primer iz WORKOUTS/BOT-PROMPT.md (samostalan fajl
   koji se lepi u DRUGOG bota, van ovog projekta) stvarno može da
   se uveze. Ako se format ikad promeni a ovaj fajl ne, test pada -
   isto kao sto test-spec.js cuva SPEC.md.

   Pokretanje:  node _REFERENCA/test-bot-prompt.js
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

const md = fs.readFileSync(path.join(W, 'BOT-PROMPT.md'), 'utf8');
const jsonBlok = [...md.matchAll(/```json\n([\s\S]*?)```/g)].map(m => m[1])[0];

console.log('\n0 · BOT-PROMPT.md je čitljiv');
t('fajl postoji i ima JSON blok', !!jsonBlok, jsonBlok && jsonBlok.length);

let plan = null, greska = null;
try { plan = IO.izJson(jsonBlok); } catch (e) { greska = e.message; }
t('IO.izJson ne puca', !!plan, greska);

if (plan) {
  console.log('\n1 · Osnovni podaci');
  t('ime klijenta', plan.klijent.ime === 'Ime Prezime', plan.klijent.ime);
  t('jedan trening', plan.treninzi.length === 1, plan.treninzi.length);
  t('dve vežbe', plan.treninzi[0].vezbe.length === 2,
    plan.treninzi[0].vezbe.map(v => v.naziv).join(' | '));

  console.log('\n2 · Vežba sa 2 serije (standardna)');
  const v1 = plan.treninzi[0].vezbe[0];
  t('naziv', v1.naziv === 'Leg press 45 stepeni', v1.naziv);
  t('dve serije', v1.serije.length === 2, v1.serije.length);
  t('izvedba ima 4 puna koraka', v1.izvedba.length === 4, v1.izvedba.length);
  t('koraci nisu telegrafski (svaki > 30 znakova)',
    v1.izvedba.every(k => k.length > 30), v1.izvedba.map(k => k.length));
  t('zamena sadrži i uputstvo za bol, ne samo naziv vežbe',
    /bol/i.test(v1.zamena), v1.zamena);
  t('dve mišićne grupe sa udelom 1 i 0.5', v1.grupe.length === 2 &&
    v1.grupe[0].udeo === 1 && v1.grupe[1].udeo === 0.5, JSON.stringify(v1.grupe));

  console.log('\n3 · Vežba sa 1 serijom "do otkaza" (varijabilan broj serija/RPE)');
  const v2 = plan.treninzi[0].vezbe[1];
  t('naziv', /Abdukcija/.test(v2.naziv), v2.naziv);
  t('samo JEDNA serija (ne prisilno 2)', v2.serije.length === 1, v2.serije.length);
  t('RPE je tekst "10, do otkaza", ne prost broj', v2.serije[0].rpe === '10, do otkaza', v2.serije[0].rpe);

  console.log('\n4 · KG i Odrađeno ostaju prazni (obe vežbe)');
  const sveSerije = v1.serije.concat(v2.serije);
  t('nijedna serija nema upisan KG', sveSerije.every(s => !s.kg));
  t('nijedna serija nema upisano Odrađeno', sveSerije.every(s => !s.odradjeno));

  console.log('\n5 · Feedback pitanja su prilagođena (ne generička)');
  t('feedback pominje baš "donjim leđima" (iz napomena klijenta), ne generički bol',
    plan.treninzi[0].feedback.some(p => /donjim leđima/.test(p)),
    plan.treninzi[0].feedback.join(' | '));
  t('ima bar 4 feedback pitanja', plan.treninzi[0].feedback.length >= 4,
    plan.treninzi[0].feedback.length);

  console.log('\n6 · Volumen se računa ispravno preko obe vežbe');
  const vol = WS.volumen(plan);
  const kv = vol.redovi.find(r => /kvadriceps/i.test(r.grupa));
  const gl = vol.redovi.find(r => /^gluteus maximus/i.test(r.grupa));
  const med = vol.redovi.find(r => /medius/i.test(r.grupa));
  t('kvadriceps: 2 serije (udeo 1)', kv && kv.ukupno === 2, kv && kv.ukupno);
  t('gluteus maximus: 1 (udeo 0.5 od 2 serije)', gl && gl.ukupno === 1, gl && gl.ukupno);
  t('gluteus medius/minimus: 1 (od 1 serije, udeo 1)', med && med.ukupno === 1, med && med.ukupno);
  t('ukupno radnih serija = 3 (2 + 1)', vol.radneUkupno === 3, vol.radneUkupno);
}

console.log('\n7 · Pravila iz teksta se poklapaju sa onim što uvoz stvarno radi');
t('pominje da dijakritika nije obavezna', /dijakritika.{0,20}NIJE obavezna/i.test(md));
t('zabranjuje kg/odradjeno', /NIKAD ne popunjavaj `kg` ni `odradjeno`/.test(md));
t('zabranjuje em dash', /Nikad ne koristi em dash \(Unicode U\+2014/.test(md));
t('zabranjuje "ŽUTA POLJA" / "SIVA POLJA" legendu', /ŽUTA POLJA/.test(md) && /Ne stavljaj/.test(md));
t('kaže da se stara nedeljna Progresija tabela ne šalje (zamenjena Google tabelom)',
  /Google tabela/.test(md) && /list "Progresija"/.test(md));
t('traži da feedback bude prilagođen klijentu', /prilagodi konkretnom klijentu/.test(md));
t('traži pune rečenice u izvedbi, ne telegrafski stil', /telegrafski/.test(md));

const EM_DASH = String.fromCharCode(0x2014);
t('nema em dash u fajlu', !md.includes(EM_DASH));

console.log('\n─────────────────────────────');
console.log(ok + ' prošlo, ' + fail + ' palo');
process.exit(fail ? 1 : 0);
