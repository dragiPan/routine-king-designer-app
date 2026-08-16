/* ============================================================
   DPX — pravljenje klijentske tabele u Google Sheets

   Ovaj kod ide u TVOJ Google nalog (dpxfitnes@gmail.com).
   Radi pod tvojim imenom, pa tabela nastaje u tvom Drive-u i ti je
   vlasnik. Dizajner ga samo pozove — nikakvi kljucevi se nigde ne
   prosledjuju.

   Postavljanje: vidi UPUTSTVO.md u istom folderu.
   ============================================================ */

var BOJA        = '#E11D48';   // brend boja
var BOJA_SOFT   = '#FDEFF2';
var BOJA_LINE   = '#F5B1C0';
var SIVA_TEKST  = '#767E8B';
var KORENI_FOLDER = 'DPX Klijenti';

/* Kolone koje klijentkinja popunjava */
var PRVA_UPIS = 6;   // F
var ZADNJA_UPIS = 9; // I

/* ============================================================
   ULAZNA TACKA
   Dizajner salje POST sa poljem "data" = JSON plana.
   ============================================================ */

function doPost(e) {
  try {
    var plan = JSON.parse(e.parameter.data);
    var rez = napraviTabelu(plan);
    return stranica(rez.ime, rez.url, rez.folder, null);
  } catch (err) {
    return stranica(null, null, null, err.message + '\n' + (err.stack || ''));
  }
}

/* Otvaranje adrese u pregledacu (bez podataka) — provera da radi */
function doGet(e) {
  if (e && e.parameter && e.parameter.data) return doPost(e);
  return HtmlService.createHtmlOutput(
    omot('<h1>DPX veza radi</h1>' +
         '<p class="p">Skript je ispravno objavljen. Sada u dizajneru treninga ' +
         'zalepi ovu istu adresu u polje <b>Adresa skripta</b> i moći ćeš da ' +
         'praviš tabele za klijente.</p>')
  );
}

/* ============================================================
   GLAVNI POSAO
   ============================================================ */

function napraviTabelu(plan) {
  var ime = (plan.klijent && plan.klijent.ime ? plan.klijent.ime : 'Bez imena').trim();
  var oznaka = plan.oznakaBloka || mesecOznaka(plan.klijent && plan.klijent.datum);
  var naziv = 'DPX — ' + ime + ' — Trening — ' + oznaka;

  /* DPX Klijenti / <Ime klijenta> / */
  var koren = folderPoImenu(DriveApp.getRootFolder(), KORENI_FOLDER);
  var folder = folderPoImenu(koren, ime);

  /* ako tabela za taj blok vec postoji, koristi nju (ne pravi duplikat) */
  var postoji = folder.getFilesByName(naziv);
  var ss;
  if (postoji.hasNext()) {
    ss = SpreadsheetApp.open(postoji.next());
  } else {
    ss = SpreadsheetApp.create(naziv);
    var fajl = DriveApp.getFileById(ss.getId());
    folder.addFile(fajl);
    DriveApp.getRootFolder().removeFile(fajl);
  }

  var brNedelja = plan.nedelja ? Number(plan.nedelja) : 8;
  if (!(brNedelja > 0) || brNedelja > 20) brNedelja = 8;

  /* kartice po nedelji */
  for (var w = 1; w <= brNedelja; w++) {
    var naslov = 'Nedelja ' + w;
    if (!ss.getSheetByName(naslov)) {
      napraviNedelju(ss, plan, naslov);
    }
  }

  if (!ss.getSheetByName('Merenja')) napraviMerenja(ss);
  if (!ss.getSheetByName('Uputstvo')) napraviUputstvo(ss, plan);

  /* skloni podrazumevani prazan list */
  var prazan = ss.getSheetByName('Sheet1') || ss.getSheetByName('List1');
  if (prazan && ss.getSheets().length > 1) ss.deleteSheet(prazan);

  ss.setActiveSheet(ss.getSheetByName('Uputstvo') || ss.getSheets()[0]);

  /* deljenje: svako sa linkom moze da menja */
  DriveApp.getFileById(ss.getId())
    .setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.EDIT);

  return { ime: naziv, url: ss.getUrl(), folder: folder.getUrl() };
}

/* ============================================================
   KARTICA JEDNE NEDELJE
   ============================================================ */

function napraviNedelju(ss, plan, naslov) {
  var sh = ss.insertSheet(naslov);
  var redovi = [];
  var grupe = [];     // {prvi, zadnji, maxPon} po vezbi — za formulu statusa

  redovi.push(['Trening', 'Vežba', 'Serija', 'Cilj ponavljanja', 'Cilj RPE',
               'KG', 'Odrađeno', 'RPE', 'Napomena', 'Status']);

  (plan.treninzi || []).forEach(function (t) {
    (t.vezbe || []).forEach(function (v) {
      var prvi = redovi.length + 1;
      (v.serije || []).forEach(function (s, k) {
        redovi.push([
          k === 0 ? (t.naziv || '') : '',
          k === 0 ? (v.naziv || '') : '',
          'Serija ' + (k + 1),
          s.ponavljanja || '',
          s.rpe || '',
          '', '', '', '', ''
        ]);
      });
      var zadnji = redovi.length;
      if (zadnji >= prvi) {
        grupe.push({ prvi: prvi, zadnji: zadnji, maxPon: gornjaGranica(v), naziv: v.naziv });
      }
    });
  });

  if (redovi.length < 2) redovi.push(['', '', '', '', '', '', '', '', '', '']);

  sh.getRange(1, 1, redovi.length, 10).setValues(redovi);

  /* formula statusa — samo na prvom redu svake vezbe */
  grupe.forEach(function (g) {
    var f = '=IF(COUNT(G' + g.prvi + ':G' + g.zadnji + ')=0,"",' +
            'IF(MAX(H' + g.prvi + ':H' + g.zadnji + ')>8,"Ponovi istu kilažu",' +
            'IF(MIN(G' + g.prvi + ':G' + g.zadnji + ')>=' + g.maxPon + ',"Diži kilažu ▲",' +
            '"Cilj "&(MIN(G' + g.prvi + ':G' + g.zadnji + ')+1)&" ponavljanja")))';
    sh.getRange(g.prvi, 10).setFormula(f);
  });

  stilizujNedelju(sh, redovi.length, grupe);
  return sh;
}

/* gornja granica raspona ponavljanja, npr. "8-12" -> 12 */
function gornjaGranica(v) {
  var s = ((v.serije || [])[0] || {}).ponavljanja || '8-12';
  var m = String(s).match(/(\d+)\s*[-–]\s*(\d+)/);
  if (m) return Number(m[2]);
  var j = String(s).match(/(\d+)/);
  return j ? Number(j[1]) : 12;
}

function stilizujNedelju(sh, brRedova, grupe) {
  /* zaglavlje */
  var zag = sh.getRange(1, 1, 1, 10);
  zag.setBackground(BOJA).setFontColor('#FFFFFF').setFontWeight('bold')
     .setVerticalAlignment('middle');
  sh.setRowHeight(1, 30);
  sh.setFrozenRows(1);
  sh.setFrozenColumns(3);

  /* kolone koje klijentkinja popunjava — blago obojene */
  sh.getRange(2, PRVA_UPIS, Math.max(1, brRedova - 1), ZADNJA_UPIS - PRVA_UPIS + 1)
    .setBackground(BOJA_SOFT)
    .setBorder(true, true, true, true, true, true, BOJA_LINE,
               SpreadsheetApp.BorderStyle.SOLID);

  /* zadate vrednosti su samo za citanje -> sivlje */
  sh.getRange(2, 1, Math.max(1, brRedova - 1), 5).setFontColor('#3D434D');
  sh.getRange(2, 3, Math.max(1, brRedova - 1), 3).setFontColor(SIVA_TEKST);

  /* status */
  sh.getRange(2, 10, Math.max(1, brRedova - 1), 1).setFontWeight('bold');

  /* razdvoji vezbe linijom */
  grupe.forEach(function (g) {
    sh.getRange(g.prvi, 1, 1, 10)
      .setBorder(true, null, null, null, null, null, '#C9CED6',
                 SpreadsheetApp.BorderStyle.SOLID);
  });

  /* sirine */
  sh.setColumnWidth(1, 105);  // trening
  sh.setColumnWidth(2, 230);  // vezba
  sh.setColumnWidth(3, 75);   // serija
  sh.setColumnWidth(4, 120);  // cilj ponavljanja
  sh.setColumnWidth(5, 80);   // cilj rpe
  sh.setColumnWidth(6, 70);   // kg
  sh.setColumnWidth(7, 90);   // odradjeno
  sh.setColumnWidth(8, 60);   // rpe
  sh.setColumnWidth(9, 220);  // napomena
  sh.setColumnWidth(10, 190); // status

  /* boje statusa */
  var opseg = sh.getRange(2, 10, Math.max(1, brRedova - 1), 1);
  var pravila = [
    SpreadsheetApp.newConditionalFormatRule()
      .whenTextContains('Diži kilažu')
      .setBackground('#E8F5EE').setFontColor('#1A7F4B')
      .setRanges([opseg]).build(),
    SpreadsheetApp.newConditionalFormatRule()
      .whenTextContains('Ponovi istu')
      .setBackground('#FFF4E6').setFontColor('#B25000')
      .setRanges([opseg]).build(),
    SpreadsheetApp.newConditionalFormatRule()
      .whenTextContains('Cilj')
      .setBackground(BOJA_SOFT).setFontColor(BOJA)
      .setRanges([opseg]).build()
  ];
  sh.setConditionalFormatRules(pravila);

  /* upozorenje ako dira zadate kolone (ne blokira, samo pita) */
  try {
    var z = sh.protect().setDescription('Zadati plan — ne menjati');
    z.setUnprotectedRanges([
      sh.getRange(2, PRVA_UPIS, Math.max(1, brRedova - 1), ZADNJA_UPIS - PRVA_UPIS + 1)
    ]);
    z.setWarningOnly(true);
  } catch (err) { /* ako naloga nema prava, preskoci */ }
}

/* ============================================================
   MERENJA
   ============================================================ */

function napraviMerenja(ss) {
  var sh = ss.insertSheet('Merenja');
  var redovi = [['Datum', 'Težina (kg)', 'Struk (cm)', 'Kukovi (cm)',
                 'Prosečni koraci', 'San (h)', 'Napomena']];
  for (var i = 0; i < 20; i++) redovi.push(['', '', '', '', '', '', '']);

  sh.getRange(1, 1, redovi.length, 7).setValues(redovi);
  sh.getRange(1, 1, 1, 7).setBackground(BOJA).setFontColor('#FFFFFF')
    .setFontWeight('bold').setVerticalAlignment('middle');
  sh.setRowHeight(1, 30);
  sh.setFrozenRows(1);
  sh.getRange(2, 1, 20, 7).setBackground(BOJA_SOFT)
    .setBorder(true, true, true, true, true, true, BOJA_LINE,
               SpreadsheetApp.BorderStyle.SOLID);
  sh.getRange(2, 1, 20, 1).setNumberFormat('dd.mm.yyyy.');
  [110, 110, 100, 110, 130, 90, 260].forEach(function (w, i) {
    sh.setColumnWidth(i + 1, w);
  });
  return sh;
}

/* ============================================================
   UPUTSTVO ZA KLIJENTA
   ============================================================ */

function napraviUputstvo(ss, plan) {
  var sh = ss.insertSheet('Uputstvo', 0);
  var ime = (plan.klijent && plan.klijent.ime) ? plan.klijent.ime : '';

  var redovi = [
    ['DPXFITNES — kako se popunjava ova tabela'],
    [''],
    [ime ? ('Plan za: ' + ime) : ''],
    [''],
    ['1.  Otvori karticu za nedelju u kojoj si (dole levo: Nedelja 1, Nedelja 2…).'],
    ['2.  Popunjavaš samo obojene kolone: KG, Odrađeno, RPE i Napomena.'],
    ['3.  KG je kilaža koju si stvarno koristila u toj seriji.'],
    ['4.  Odrađeno je koliko si ponavljanja stvarno uradila u toj seriji.'],
    ['5.  RPE je koliko ti je serija bila teška: 7 znači da si mogla još 3,'],
    ['     8 znači da si mogla još 2. U ovom bloku nikad ne idemo preko 8.'],
    [''],
    ['Kolona Status se popunjava sama, čim upišeš sve serije jedne vežbe:'],
    ['     „Diži kilažu ▲"        sve serije su na vrhu raspona, sledeći put teže'],
    ['     „Cilj X ponavljanja"   ista kilaža, ciljaj jedno ponavljanje više'],
    ['     „Ponovi istu kilažu"   bilo je preteško, ostajemo isto još jedan trening'],
    [''],
    ['Kartica Merenja je za težinu i obime, jednom nedeljno, ujutru na prazan stomak.'],
    [''],
    ['Ne moraš ništa da čuvaš — tabela se sama snima i ja odmah vidim izmene.'],
    ['Ako nešto ne razumeš ili te nešto boli, piši mi odmah, ne čekaj kraj nedelje.']
  ];

  sh.getRange(1, 1, redovi.length, 1).setValues(redovi);
  sh.getRange(1, 1).setFontSize(15).setFontWeight('bold').setFontColor(BOJA);
  sh.getRange(3, 1).setFontWeight('bold');
  sh.getRange(12, 1).setFontWeight('bold');
  sh.setColumnWidth(1, 720);
  sh.getRange(1, 1, redovi.length, 1).setVerticalAlignment('middle');
  sh.setHiddenGridlines(true);
  return sh;
}

/* ============================================================
   POMOCNE
   ============================================================ */

function folderPoImenu(roditelj, ime) {
  var it = roditelj.getFoldersByName(ime);
  return it.hasNext() ? it.next() : roditelj.createFolder(ime);
}

function mesecOznaka(datum) {
  var d = new Date();
  if (datum) {
    var m = String(datum).match(/(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{4})/);
    if (m) d = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
  }
  var mm = String(d.getMonth() + 1);
  if (mm.length < 2) mm = '0' + mm;
  return d.getFullYear() + '-' + mm;
}

/* ---------- stranica koja se prikaze posle pravljenja ---------- */

function omot(telo) {
  return '<!doctype html><meta charset="utf-8">' +
    '<style>' +
    'body{font-family:Segoe UI,system-ui,Arial,sans-serif;margin:0;padding:44px 32px;' +
    'background:#f7f8fa;color:#14161a;}' +
    '.k{max-width:640px;margin:0 auto;background:#fff;border-radius:10px;' +
    'padding:32px 34px;box-shadow:0 1px 3px rgba(0,0,0,.1),0 10px 34px rgba(0,0,0,.08);}' +
    'h1{margin:0 0 6px;font-size:22px;color:' + BOJA + ';}' +
    '.p{font-size:14px;line-height:1.6;color:#3d434d;}' +
    '.link{display:block;margin:18px 0;padding:13px 16px;background:' + BOJA_SOFT + ';' +
    'border:1px solid ' + BOJA_LINE + ';border-radius:8px;word-break:break-all;' +
    'font-size:13px;color:' + BOJA + ';text-decoration:none;font-weight:600;}' +
    '.b{display:inline-block;margin-top:6px;background:' + BOJA + ';color:#fff;' +
    'padding:11px 20px;border-radius:7px;text-decoration:none;font-size:14px;font-weight:600;}' +
    '.s{font-size:12.5px;color:#767e8b;margin-top:20px;line-height:1.6;}' +
    'pre{background:#fdecea;border:1px solid #f2c4bc;border-radius:7px;padding:12px;' +
    'font-size:12px;white-space:pre-wrap;color:#8a2617;}' +
    '</style><div class="k">' + telo + '</div>';
}

function stranica(ime, url, folderUrl, greska) {
  if (greska) {
    return HtmlService.createHtmlOutput(omot(
      '<h1>Nije uspelo</h1>' +
      '<p class="p">Tabela nije napravljena. Poruka greške:</p>' +
      '<pre>' + greska.replace(/</g, '&lt;') + '</pre>' +
      '<p class="s">Ako piše nešto o dozvolama, otvori skript u Apps Script-u ' +
      'i pokreni ga jednom ručno da odobriš pristup Drive-u.</p>'
    ));
  }
  return HtmlService.createHtmlOutput(omot(
    '<h1>Tabela je napravljena</h1>' +
    '<p class="p"><b>' + ime + '</b></p>' +
    '<p class="p">Pošalji klijentkinji ovaj link — može da upisuje odmah, ' +
    'bez naloga i bez prijave:</p>' +
    '<a class="link" href="' + url + '">' + url + '</a>' +
    '<a class="b" href="' + url + '" target="_blank">Otvori tabelu</a>' +
    '<p class="s">Tabela je u tvom Drive-u, u folderu klijenta. ' +
    'Ti si vlasnik i vidiš svaku izmenu čim je upiše.<br>' +
    '<a href="' + folderUrl + '" target="_blank">Otvori folder klijenta</a></p>'
  ));
}
