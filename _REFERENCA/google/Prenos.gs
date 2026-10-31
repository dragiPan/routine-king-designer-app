/* ============================================================
   Prenos upisanih podataka iz STARE klijentske tabele u NOVU
   (28.10.2026 - Strahinja: stara tabela je imala jednu sekciju za
   TRENING 1, nova ima (1/2) i (2/2)).

   Ide kao poseban fajl u ISTI Apps Script projekat gde je Kod.gs.
   Pokretanje: izaberi funkciju prenesiPodatke gore u traci i klikni Run.
   Rezultat se vidi u Execution log.

   Sta se prenosi (samo u PRAZNE celije nove tabele - nista se ne gazi):
   - Nedelja X: KG, Odradjeno, RPE, Napomena, Ciklus po vezbi i seriji.
     Ako se vezba u staroj kartici javlja jednom, a u novoj dvaput
     (1/2 i 2/2), upis ide u PRVO pojavljivanje (1/2).
   - Merenja: sve kolone po datumu.
   - Feedback: odgovori po tekstu pitanja.
   ============================================================ */

var PRENOS_STARA = '1ERIFP8xMKbQRq27qUE15xWwbobQK37ZdYUY1nDzyjPM';
var PRENOS_NOVA  = '1UNvq0GLAtZO743GWSORdNoOJuEfFXIP8BbtbSEJZJsY';

function prenesiPodatke() {
  var izvestaj = prenesiIzmedju(SpreadsheetApp.openById(PRENOS_STARA),
                                SpreadsheetApp.openById(PRENOS_NOVA));
  Logger.log(izvestaj.join('\n'));
  return izvestaj;
}

function prenesiIzmedju(stara, nova) {
  var izvestaj = [];
  var brNedelja = 0;

  stara.getSheets().forEach(function (sh) {
    var ime = sh.getName();
    if (!/^Nedelja \d+$/.test(ime)) return;
    var cilj = nova.getSheetByName(ime);
    if (!cilj) { izvestaj.push(ime + ': nema je u novoj tabeli, preskoceno'); return; }
    brNedelja++;
    izvestaj.push(ime + ': ' + prenesiNedelju(sh, cilj) + ' celija');
  });

  var m = [stara.getSheetByName('Merenja'), nova.getSheetByName('Merenja')];
  if (m[0] && m[1]) izvestaj.push('Merenja: ' + prenesiMerenja(m[0], m[1]) + ' celija');

  var f = [stara.getSheetByName('Feedback'), nova.getSheetByName('Feedback')];
  if (f[0] && f[1]) izvestaj.push('Feedback: ' + prenesiFeedback(f[0], f[1]) + ' odgovora');

  /* osvezi Podaci/Grafikone ako je Kod.gs u istom projektu */
  if (typeof azurirajPodaci === 'function' && brNedelja) {
    azurirajPodaci(nova, { nedelja: brNedelja });
    izvestaj.push('Podaci osvezeni');
  }
  return izvestaj;
}

function prazno(x) { return x === '' || x == null || x === false; }

/* red nedeljne kartice -> kljuc "vezba|Serija N|k-to pojavljivanje vezbe" */
function redoviNedelje(sh) {
  var zadnji = sh.getLastRow();
  if (zadnji < 2) return [];
  var vals = sh.getRange(2, 1, zadnji - 1, BR_KOLONA).getValues();
  var vezba = '', brojac = {}, k = 0, out = [];
  vals.forEach(function (red, i) {
    if (red[1]) {
      vezba = String(red[1]).trim();
      brojac[vezba] = (brojac[vezba] || 0) + 1;
      k = brojac[vezba];
    }
    if (!vezba || !red[2]) return;
    out.push({ red: i + 2, kljuc: vezba + '|' + String(red[2]).trim() + '|' + k, vals: red });
  });
  return out;
}

function prenesiNedelju(staraSh, novaSh) {
  var novi = {};
  redoviNedelje(novaSh).forEach(function (r) { novi[r.kljuc] = r; });
  var br = 0;
  redoviNedelje(staraSh).forEach(function (s) {
    var n = novi[s.kljuc];
    if (!n) return;
    for (var c = PRVA_UPIS; c <= ZADNJA_UPIS; c++) {
      var v = s.vals[c - 1];
      if (prazno(v) || !prazno(n.vals[c - 1])) continue;
      novaSh.getRange(n.red, c).setValue(v);
      br++;
    }
  });
  return br;
}

function kljucDatuma(d) {
  if (d instanceof Date) return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  return String(d).trim();
}

function prenesiMerenja(staraSh, novaSh) {
  var BRK = 7;
  var sv = staraSh.getRange(2, 1, Math.max(1, staraSh.getLastRow() - 1), BRK).getValues();
  var nv = novaSh.getRange(2, 1, Math.max(1, novaSh.getLastRow() - 1), BRK).getValues();
  var poDatumu = {};
  nv.forEach(function (red, i) { if (red[0]) poDatumu[kljucDatuma(red[0])] = { red: i + 2, vals: red }; });
  var br = 0;
  sv.forEach(function (red) {
    var n = red[0] && poDatumu[kljucDatuma(red[0])];
    if (!n) return;
    for (var c = 2; c <= BRK; c++) {
      if (prazno(red[c - 1]) || !prazno(n.vals[c - 1])) continue;
      novaSh.getRange(n.red, c).setValue(red[c - 1]);
      br++;
    }
  });
  return br;
}

function prenesiFeedback(staraSh, novaSh) {
  var sv = staraSh.getRange(1, 1, Math.max(1, staraSh.getLastRow()), 3).getValues();
  var nv = novaSh.getRange(1, 1, Math.max(1, novaSh.getLastRow()), 3).getValues();
  var poPitanju = {};
  nv.forEach(function (red, i) {
    var p = String(red[1] || '').trim();
    if (p && !poPitanju[p]) poPitanju[p] = { red: i + 1, odgovor: red[2] };
  });
  var br = 0;
  sv.forEach(function (red) {
    var n = poPitanju[String(red[1] || '').trim()];
    if (!n || prazno(red[2]) || !prazno(n.odgovor)) return;
    novaSh.getRange(n.red, 3).setValue(red[2]);
    br++;
  });
  return br;
}
