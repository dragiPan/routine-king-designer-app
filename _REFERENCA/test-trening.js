/* Provera racunskog motora za trening bez browsera:  node test-trening.js */
const fs = require('fs');
const path = require('path');

global.window = global;
global.localStorage = {
  _d: {},
  getItem(k) { return this._d[k] || null; },
  setItem(k, v) { this._d[k] = v; }
};

const W = path.join(__dirname, '..', 'WORKOUTS');
eval(fs.readFileSync(path.join(W, 'js', 'exercises.js'), 'utf8'));
eval(fs.readFileSync(path.join(W, 'js', 'state.js'), 'utf8'));
eval(fs.readFileSync(path.join(W, 'js', 'io.js'), 'utf8'));

let pass = 0, fail = 0;
function t(ime, uslov, info) {
  if (uslov) { pass++; console.log('  ok   ' + ime); }
  else { fail++; console.log('  FAIL ' + ime + (info !== undefined ? '  -> ' + info : '')); }
}

console.log('\n== 1. Prazan plan ==');
const prazan = WS.prazanPlan();
t('3 treninga', prazan.treninzi.length === 3, prazan.treninzi.length);
t('7 dana u rasporedu', prazan.raspored.length === 7, prazan.raspored.length);
t('svaka vezba ima serije', prazan.treninzi[0].vezbe[0].serije.length === 2);

console.log('\n== 2. Raspon ponavljanja ==');
t('"8-12" -> 8..12', WS.raspon('8-12').min === 8 && WS.raspon('8-12').max === 12);
t('"8–12" (en dash)', WS.raspon('8–12').max === 12, JSON.stringify(WS.raspon('8–12')));
t('"10" -> 10..10', WS.raspon('10').min === 10 && WS.raspon('10').max === 10);
t('prazno -> podrazumevano 8-12', WS.raspon('').min === 8);

console.log('\n== 3. Uvoz stvarnog plana iz Excela ==');
const plan = IO.izJson(fs.readFileSync(path.join(W, 'primer-plan.json'), 'utf8'));
t('klijent procitan', !!plan.klijent.ime, plan.klijent.ime);
t('3 treninga', plan.treninzi.length === 3, plan.treninzi.length);
t('split Full Body', /full body/i.test(plan.parametri.split), plan.parametri.split);
t('7 dana rasporeda', plan.raspored.length === 7, plan.raspored.length);
t('zagrevanje ima korake', plan.zagrevanje.length >= 3, plan.zagrevanje.length);
t('pravila progresije', plan.pravilaProgresije.length >= 5, plan.pravilaProgresije.length);
t('legenda', plan.legenda.length >= 5, plan.legenda.length);

plan.treninzi.forEach(tr => {
  const ser = WS.serijaUTreningu(tr);
  console.log('   ' + tr.naziv + ': ' + tr.vezbe.length + ' vežbi, ' + ser + ' serija');
  t(tr.naziv + ' ima vežbe', tr.vezbe.length > 0);
  t(tr.naziv + ' svaka vežba ima izvedbu',
    tr.vezbe.every(v => v.izvedba.filter(x => x.trim()).length > 0),
    tr.vezbe.filter(v => !v.izvedba.filter(x => x.trim()).length).map(v => v.naziv).join(', '));
  t(tr.naziv + ' svaka vežba ima zamenu',
    tr.vezbe.every(v => (v.zamena || '').trim()),
    tr.vezbe.filter(v => !(v.zamena || '').trim()).map(v => v.naziv).join(', '));
  t(tr.naziv + ' feedback pitanja', tr.feedback.length >= 5, tr.feedback.length);
});

console.log('\n== 4. Volumen po mišićnoj grupi (računa se iz vežbi) ==');
const vol = WS.volumen(plan);
console.log('   grupa                          T1   T2   T3   uk');
vol.redovi.forEach(r => {
  console.log('   ' + r.grupa.padEnd(30) +
    r.poTreningu.map(x => String(x).padStart(4)).join(' ') + String(r.ukupno).padStart(5));
});
console.log('   ' + 'RADNE SERIJE'.padEnd(30) +
  vol.radnePoTreningu.map(x => String(x).padStart(4)).join(' ') +
  String(vol.radneUkupno).padStart(5));

const poRedu = vol.redovi.reduce((a, r) => a + r.ukupno, 0);
const poKoloni = vol.redovi.reduce((a, r) => a + r.poTreningu.reduce((x, y) => x + y, 0), 0);
t('zbir po redovima = zbir po kolonama', Math.abs(poRedu - poKoloni) < 0.01,
  poRedu + ' vs ' + poKoloni);

const kvad = vol.redovi.find(r => /kvadriceps/i.test(r.grupa));
t('kvadriceps postoji', !!kvad);
t('kvadriceps T1 = 3 (leg press 2 + nožna ekstenzija 1)',
  kvad && kvad.poTreningu[0] === 3, kvad && kvad.poTreningu[0]);

const zadnja = vol.redovi.find(r => /zadnja lo/i.test(r.grupa));
t('zadnja loža postoji', !!zadnja, vol.redovi.map(r => r.grupa).join(', '));

// Rumunsko mrtvo dizanje: gluteus pun udeo (1), zadnja loza pola (0.5).
// Izdvojeno u mini-plan da se vidi sam mehanizam, bez ostalih vezbi.
const rmd = plan.treninzi.reduce((n, tr) => n || tr.vezbe.find(v => /rumunsko/i.test(v.naziv)), null);
t('rumunsko mrtvo pronađeno u planu', !!rmd, rmd && rmd.naziv);
const mini = WS.prazanPlan();
mini.treninzi = [{ naziv: 'T', vezbe: [JSON.parse(JSON.stringify(rmd))], feedback: [] }];
const volMini = WS.volumen(mini);
const gMax = volMini.redovi.find(r => /gluteus maximus/i.test(r.grupa));
const zl = volMini.redovi.find(r => /zadnja lo/i.test(r.grupa));
console.log('   rumunsko mrtvo, ' + rmd.serije.length + ' serije -> gluteus ' +
            (gMax && gMax.ukupno) + ', zadnja loža ' + (zl && zl.ukupno));
t('gluteus dobija PUN broj serija', gMax && gMax.ukupno === rmd.serije.length,
  gMax && gMax.ukupno);
t('zadnja loža dobija POLA (udeo 0.5)', zl && zl.ukupno === rmd.serije.length / 2,
  zl && zl.ukupno);
t('radne serije se ne duplaju zbog dve grupe',
  volMini.radneUkupno === rmd.serije.length, volMini.radneUkupno);

// tabela se racuna iz vezbi, pa mora da se poklopi sa stvarnim brojem serija
t('radne serije po treningu = zbir serija u vežbama',
  vol.radnePoTreningu.every((x, i) =>
    x === plan.treninzi[i].vezbe.reduce((a, v) => a + v.serije.length, 0)),
  vol.radnePoTreningu.join('/'));

console.log('\n== 5. Dupla progresija ==');
const v = plan.treninzi[0].vezbe[0];      // Leg press, složena
console.log('   vežba: ' + v.naziv + '  (složena: ' + v.slozena + ', skok ' + v.skok + ' kg)');

let k = WS.sledeciKorak(v, { kg: 40, ponavljanja: [8, 8], rpe: 8 });
console.log('   40kg 8/8 RPE8  -> ' + k.akcija + ' ' + k.kg + 'kg x' + k.ciljPonavljanja);
t('8/8 pri RPE 8 -> dodaj ponavljanje', k.akcija === 'dodaj', k.akcija);
t('kilaža ostaje 40', k.kg === 40, k.kg);
t('cilj 9', k.ciljPonavljanja === 9, k.ciljPonavljanja);

k = WS.sledeciKorak(v, { kg: 40, ponavljanja: [12, 12], rpe: 8 });
console.log('   40kg 12/12 RPE8 -> ' + k.akcija + ' ' + k.kg + 'kg x' + k.ciljPonavljanja);
t('12/12 pri RPE 8 -> diži kilažu', k.akcija === 'dizi', k.akcija);
t('složena +2.5 kg', k.kg === 42.5, k.kg);
t('ponavljanja padaju na 8', k.ciljPonavljanja === 8, k.ciljPonavljanja);

k = WS.sledeciKorak(v, { kg: 40, ponavljanja: [12, 12], rpe: 9 });
console.log('   40kg 12/12 RPE9 -> ' + k.akcija + ' ' + k.kg + 'kg x' + k.ciljPonavljanja);
t('RPE preko 8 -> ponovi istu kilažu', k.akcija === 'ponovi', k.akcija);
t('kilaža se NE diže i pored 12/12', k.kg === 40, k.kg);

k = WS.sledeciKorak(v, { kg: 40, ponavljanja: [12, 10], rpe: 8 });
console.log('   40kg 12/10 RPE8 -> ' + k.akcija + ' ' + k.kg + 'kg x' + k.ciljPonavljanja);
t('nisu SVE serije na 12 -> ne diže kilažu', k.akcija === 'dodaj', k.akcija);
t('cilj se vodi po najslabijoj seriji (10+1=11)', k.ciljPonavljanja === 11, k.ciljPonavljanja);

k = WS.sledeciKorak(v, { kg: '', ponavljanja: [], rpe: 8 });
t('bez unosa -> traži podatke', k.akcija === 'nedovoljno', k.akcija);

const izo = plan.treninzi[0].vezbe.find(x => !x.slozena);
console.log('   izolacija: ' + izo.naziv + ' (skok ' + izo.skok + ' kg)');
k = WS.sledeciKorak(izo, { kg: 7.5, ponavljanja: [12, 12], rpe: 7 });
t('izolacija diže za svoj skok', k.akcija === 'dizi' && k.kg === WS.kg(7.5 + izo.skok), k.kg);

console.log('\n== 6. Primena predloga na vežbu ==');
const kopija = JSON.parse(JSON.stringify(v));
WS.primeni(kopija, WS.sledeciKorak(v, { kg: 40, ponavljanja: [12, 12], rpe: 8 }));
t('sve serije dobile novi cilj', kopija.serije.every(s => s.ponavljanja === '8'),
  kopija.serije.map(s => s.ponavljanja).join('/'));
t('sve serije dobile novu kilažu', kopija.serije.every(s => s.kg === '42.5'),
  kopija.serije.map(s => s.kg).join('/'));

console.log('\n== 7. Deload: seci serije I kilažu ==');
const planD = IO.izJson(fs.readFileSync(path.join(W, 'primer-plan.json'), 'utf8'));
planD.treninzi[0].vezbe.forEach(x => x.serije.forEach(s => { s.kg = '40'; }));
const serijePre = WS.serijaUTreningu(planD.treninzi[0]);
const izv = WS.deload(planD.treninzi[0]);
const serijePosle = WS.serijaUTreningu(planD.treninzi[0]);
console.log('   serije: ' + serijePre + ' -> ' + serijePosle +
            ',  kilaža: 40 -> ' + izv[0].kgPosle + ' kg');
t('serije prepolovljene', serijePosle < serijePre && serijePosle >= planD.treninzi[0].vezbe.length,
  serijePre + ' -> ' + serijePosle);
t('kilaža na 70%', izv[0].kgPosle === 28, izv[0].kgPosle);
t('nijedna vežba nije ostala bez serije',
  planD.treninzi[0].vezbe.every(x => x.serije.length >= 1));
t('RPE spušten na 6',
  planD.treninzi[0].vezbe.every(x => x.serije.every(s => s.rpe === '6')));
t('trening označen kao deload', planD.treninzi[0].deload === true);

console.log('\n== 8. Devolume: samo serije, kilaža ostaje ==');
const planV = IO.izJson(fs.readFileSync(path.join(W, 'primer-plan.json'), 'utf8'));
planV.treninzi[0].vezbe.forEach(x => x.serije.forEach(s => { s.kg = '40'; }));
const preV = WS.serijaUTreningu(planV.treninzi[0]);
WS.devolume(planV.treninzi[0], 0.7);
const posleV = WS.serijaUTreningu(planV.treninzi[0]);
console.log('   serije: ' + preV + ' -> ' + posleV + ' (cilj ~70%)');
t('serija manje', posleV < preV, preV + ' -> ' + posleV);
t('kilaža nedirnuta',
  planV.treninzi[0].vezbe.every(x => x.serije.every(s => s.kg === '40')));

console.log('\n== 9. Prepoznavanje vežbe iz biblioteke ==');
function gadja(upit, ocekivanId) {
  const got = IO.pogodiVezbu(upit);
  t('"' + upit + '" -> ' + ocekivanId, got && got.id === ocekivanId,
    got ? got.id + ' (' + got.naziv + ')' : 'nije prepoznato');
}
gadja('Leg press 45 stepeni', 'leg-press-45-stepeni');
gadja('LEG PRESS 45 STEPENI', 'leg-press-45-stepeni');
gadja('lat pulldown', 'lat-pulldown');
gadja('Hip thrust', 'hip-thrust');
gadja('Rumunsko mrtvo dizanje sa bučicama', 'rumunsko-mrtvo-dizanje');
t('"kuvanje pasulja" -> ništa', IO.pogodiVezbu('kuvanje pasulja') === null,
  IO.pogodiVezbu('kuvanje pasulja') && IO.pogodiVezbu('kuvanje pasulja').naziv);

console.log('\n== 10. Uvoz iz slobodnog teksta ==');
const tekst = `
KLIJENT: Test Klijentkinja
DATUM: 15.08.2026
POL/GODINE: Ž / 28
CILJ: Rekompozicija
PARAMETRI: Full Body | 3x nedeljno | Dupla progresija | 8-12 nedelja | 60-75 min | 2x 30 min hodanje

RASPORED:
- Ponedeljak | TRENING 1 | Full Body A
- Utorak | Odmor
- Sreda | TRENING 2 | Full Body B

ZAGREVANJE:
1. 5 min bicikl umerenim tempom
2. Krugovi ramenima 10x

# TRENING 1 | Full Body A | Ponedeljak

## Leg press 45 stepeni | 3 min | Kontroliši spuštanje
Serija 1 | 8-12 | RPE 7
Serija 2 | 8-12 | RPE 8
Tempo: 2-0-1-0
Zamena: Goblet squat
1. Namesti sedište tako da su kolena pod 90 stepeni.
2. Stopala u širini kukova, sredina platforme.

## Machine lateral raise | 90 s
Serija 1 | 12-15 | RPE 8
Zamena: Bočno podizanje sa bučicama
1. Laktovi blago savijeni.

FEEDBACK:
- Kako se trening osećao (1-10)
- Bol ili nelagoda (DA/NE i opis)

PRAVILA PROGRESIJE:
- Kreni od kilaže koju možeš za 8 ponavljanja.
- Kad sve serije dođu do 12 uz RPE do 8, diži kilažu.

LEGENDA:
- RPE = subjektivna procena napora od 1 do 10
`;
const pt = IO.izTeksta(tekst);
t('klijent', pt.klijent.ime === 'Test Klijentkinja', pt.klijent.ime);
t('cilj', pt.klijent.cilj === 'Rekompozicija', pt.klijent.cilj);
t('parametri split', pt.parametri.split === 'Full Body', pt.parametri.split);
t('parametri kardio', /hodanje/.test(pt.parametri.kardio), pt.parametri.kardio);
t('raspored 3 reda', pt.raspored.length === 3, pt.raspored.length);
t('zagrevanje 2 koraka', pt.zagrevanje.length === 2, pt.zagrevanje.length);
t('1 trening', pt.treninzi.length === 1, pt.treninzi.length);
t('2 vežbe', pt.treninzi[0].vezbe.length === 2, pt.treninzi[0].vezbe.length);

const lp = pt.treninzi[0].vezbe[0];
t('naziv vežbe', lp.naziv === 'Leg press 45 stepeni', lp.naziv);
t('pauza iz reda', lp.pauza === '3 min', lp.pauza);
t('komentar iz reda', /Kontroliši/.test(lp.komentar), lp.komentar);
t('2 serije', lp.serije.length === 2, lp.serije.length);
t('RPE 7 pa 8', lp.serije[0].rpe === '7' && lp.serije[1].rpe === '8',
  lp.serije.map(s => s.rpe).join('/'));
t('tempo', lp.tempo === '2-0-1-0', lp.tempo);
t('zamena', lp.zamena === 'Goblet squat', lp.zamena);
t('2 koraka izvedbe', lp.izvedba.length === 2, lp.izvedba.length);
t('grupe popunjene iz biblioteke', lp.grupe[0].g === 'Kvadriceps', JSON.stringify(lp.grupe));
t('složena prepoznata iz biblioteke', lp.slozena === true, lp.slozena);
t('KG ostaje prazno (klijentkinja upisuje)', lp.serije.every(s => s.kg === ''));

const mlr = pt.treninzi[0].vezbe[1];
t('izolacija nije označena kao složena', mlr.slozena === false, mlr.slozena);
t('feedback 2 pitanja', pt.treninzi[0].feedback.length === 2, pt.treninzi[0].feedback.length);
t('pravila progresije 2', pt.pravilaProgresije.length === 2, pt.pravilaProgresije.length);
t('legenda razdvojena na pojam/opis',
  pt.legenda[0].pojam === 'RPE' && /subjektivna/.test(pt.legenda[0].opis),
  JSON.stringify(pt.legenda[0]));

console.log('\n== 11. JSON kružni tok ==');
const nazad = IO.izJson(JSON.stringify(plan));
t('isti broj treninga', nazad.treninzi.length === plan.treninzi.length);
t('iste vežbe', nazad.treninzi[0].vezbe.length === plan.treninzi[0].vezbe.length);
const volNazad = WS.volumen(nazad);
t('isti volumen posle kruga', volNazad.radneUkupno === vol.radneUkupno,
  volNazad.radneUkupno + ' vs ' + vol.radneUkupno);

console.log('\n== 12. Upozorenja treneru ==');
const up = WS.upozorenja(plan);
console.log('   ' + (up.poruke.length ? up.poruke.join('\n   ') : '(nema upozorenja)'));
t('stvarni plan prolazi bez upozorenja', up.poruke.length === 0, up.poruke.length);

const los = WS.prazanPlan();
los.raspored[0].trening = 'TRENING 9';
const upLos = WS.upozorenja(los);
t('prazan plan prijavljuje nedostatke', upLos.poruke.length > 0, upLos.poruke.length);
t('prijavljen nepostojeći trening u rasporedu',
  upLos.poruke.some(x => /TRENING 9/.test(x)),
  upLos.poruke.filter(x => /raspored/i.test(x)).join(' | '));

console.log('\n----------------------------------------');
console.log(pass + ' proslo, ' + fail + ' palo');
process.exit(fail ? 1 : 0);
