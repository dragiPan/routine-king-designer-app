/* ============================================================
   DPX - pravljenje klijentske tabele u Google Sheets

   Ovaj kod ide u TVOJ Google nalog (dpxfitnes@gmail.com).
   Radi pod tvojim imenom, pa tabela nastaje u tvom Drive-u i ti je
   vlasnik. Dizajner ga samo pozove - nikakvi kljucevi se nigde ne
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

/* Otvaranje adrese u pregledacu (bez podataka) - provera da radi */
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
  var oznaka = plan.oznakaBloka || mesecOznaka(plan);
  var naziv = 'DPX - ' + ime + ' - Trening - ' + oznaka;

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

  if (!ss.getSheetByName('Merenja')) napraviMerenja(ss, plan);
  if (!ss.getSheetByName('Grafikoni')) napraviGrafikone(ss);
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
  var grupe = [];     // {prvi, zadnji, maxPon} po vezbi - za formulu statusa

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

  /* Status se racuna SAMO iz prve serije svake vezbe (dogovor
     16.08.2026) - ne iz najslabije ili poslednje. Prva serija je
     po metodologiji ionako ta koja pokazuje da li je kilaza dobra. */
  grupe.forEach(function (g) {
    var f = '=IF(G' + g.prvi + '="","",' +
            'IF(H' + g.prvi + '>8,"Ponovi istu kilažu",' +
            'IF(G' + g.prvi + '>=' + g.maxPon + ',"Diži kilažu",' +
            '"Cilj "&(G' + g.prvi + '+1)&" ponavljanja")))';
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

  /* kolone koje klijentkinja popunjava - blago obojene */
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
    var z = sh.protect().setDescription('Zadati plan - ne menjati');
    z.setUnprotectedRanges([
      sh.getRange(2, PRVA_UPIS, Math.max(1, brRedova - 1), ZADNJA_UPIS - PRVA_UPIS + 1)
    ]);
    z.setWarningOnly(true);
  } catch (err) { /* ako naloga nema prava, preskoci */ }
}

/* ============================================================
   MERENJA - svakodnevna tezina, ostalo po zelji
   ============================================================ */

function napraviMerenja(ss, plan) {
  var sh = ss.insertSheet('Merenja');
  var brDana = (plan.nedelja ? Number(plan.nedelja) : 8) * 7;
  if (!(brDana > 0) || brDana > 200) brDana = 56;

  var pocetak = datumPocetka(plan);
  var redovi = [['Datum', 'Težina (kg)', 'Struk (cm)', 'Kukovi (cm)',
                 'Koraci', 'San (h)', 'Napomena']];

  for (var i = 0; i < brDana; i++) {
    var d = new Date(pocetak);
    d.setDate(d.getDate() + i);
    redovi.push([d, '', '', '', '', '', '']);
  }

  sh.getRange(1, 1, redovi.length, 7).setValues(redovi);
  sh.getRange(1, 1, 1, 7).setBackground(BOJA).setFontColor('#FFFFFF')
    .setFontWeight('bold').setVerticalAlignment('middle');
  sh.setRowHeight(1, 30);
  sh.setFrozenRows(1);
  sh.getRange(2, 1, brDana, 7).setBackground(BOJA_SOFT)
    .setBorder(true, true, true, true, true, true, BOJA_LINE,
               SpreadsheetApp.BorderStyle.SOLID);
  sh.getRange(2, 1, brDana, 1).setNumberFormat('dd.MM.yyyy.')
    .setBackground('#FFFFFF').setFontColor('#3D434D');
  [110, 110, 100, 110, 90, 90, 260].forEach(function (w, i) {
    sh.setColumnWidth(i + 1, w);
  });
  return sh;
}

/* ============================================================
   GRAFIKONI - kretanje merenja kroz vreme
   Referenca je na cele kolone Merenja, pa se sama siri kako se
   dodaju novi dani. "Podesivo" - trener moze klikom na grafikon
   u samom Sheets-u da promeni tip, boju ili opseg kad god hoce.
   ============================================================ */

function napraviGrafikone(ss) {
  var merenja = ss.getSheetByName('Merenja');
  if (!merenja) return null;

  var sh = ss.insertSheet('Grafikoni');
  sh.setHiddenGridlines(true);
  sh.setColumnWidth(1, 800);

  sh.getRange(1, 1).setValue('Napredak kroz vreme')
    .setFontSize(15).setFontWeight('bold').setFontColor(BOJA);
  sh.setRowHeight(1, 30);

  var brRedova = merenja.getMaxRows();

  function grafikon(naslovGrafa, kolona, gornjiRed) {
    var b = sh.newChart()
      .asLineChart()
      .addRange(merenja.getRange(1, 1, brRedova, 1))          // Datum
      .addRange(merenja.getRange(1, kolona, brRedova, 1))      // vrednost
      .setNumHeaders(1)
      .setOption('title', naslovGrafa)
      .setOption('legend', { position: 'none' })
      .setOption('colors', [BOJA])
      .setOption('curveType', 'function')
      .setOption('pointSize', 3)
      .setOption('hAxis', { format: 'dd.MM', slantedText: true })
      .setOption('width', 780)
      .setOption('height', 300)
      .setPosition(gornjiRed, 1, 0, 0);
    sh.insertChart(b.build());
  }

  grafikon('Težina (kg)', 2, 3);
  grafikon('Struk (cm)', 3, 19);
  grafikon('Kukovi (cm)', 4, 35);

  return sh;
}

/* ============================================================
   UPUTSTVO ZA KLIJENTA

   Sadrzaj je odvojen od izgleda: sadrzajUputstva() vraca spisak
   "blokova" (obican podatak, lako se menja), a iscrtajBlok() zna
   kako svaki tip bloka da nacrta. Za izmenu teksta menja se SAMO
   sadrzajUputstva - ne treba dirati stilizovanje.
   ============================================================ */

function napraviUputstvo(ss, plan) {
  var sh = ss.insertSheet('Uputstvo', 0);
  var ime = (plan.klijent && plan.klijent.ime) ? plan.klijent.ime : '';

  sh.setColumnWidth(1, 10);
  sh.setColumnWidth(2, 150);
  sh.setColumnWidth(3, 560);
  sh.setHiddenGridlines(true);

  var r = 1;
  sadrzajUputstva(ime).forEach(function (blok) {
    r = iscrtajBlok(sh, r, blok);
  });

  return sh;
}

function sadrzajUputstva(ime) {
  var blokovi = [
    { tip: 'naslov', tekst: 'DPXFITNESS', pod: 'Kako se popunjava ova tabela' }
  ];
  if (ime) blokovi.push({ tip: 'ime', tekst: 'Plan za: ' + ime });
  blokovi.push({ tip: 'razmak' });

  blokovi.push({ tip: 'odeljak', tekst: 'Šta upisuješ' });
  blokovi.push({ tip: 'tekst', tekst:
    'Otvori karticu za nedelju u kojoj si - dole na traci kartica: Nedelja 1, Nedelja 2...' });
  blokovi.push({ tip: 'tekst', tekst:
    'Popunjavaš samo obojene kolone: KG, Odrađeno, RPE i Napomena.' });
  blokovi.push({ tip: 'tekst', tekst: 'KG - kilaža koju si stvarno koristila u toj seriji.' });
  blokovi.push({ tip: 'tekst', tekst:
    'Odrađeno - koliko si ponavljanja stvarno uradila u toj seriji.' });
  blokovi.push({ tip: 'razmak' });

  blokovi.push({ tip: 'odeljak', tekst: 'Šta znači RPE' });
  blokovi.push({ tip: 'tekst', tekst:
    'RPE govori koliko ti je serija bila teška - koliko ponavljanja si još mogla ' +
    'da uradiš posle poslednjeg koje si stvarno odradila.' });
  blokovi.push({
    tip: 'tabela',
    naslov: ['RPE', 'Šta znači'],
    redovi: [
      ['10', 'Do otkaza. Nijedno ponavljanje više.'],
      ['9',  'Mogla si tačno još 1 ponavljanje.'],
      ['8',  'Mogla si još 2 ponavljanja.'],
      ['7',  'Mogla si još 3 ponavljanja.'],
      ['6',  'Lagano. Mogla si još 4 ili više.']
    ]
  });
  blokovi.push({ tip: 'razmak' });

  blokovi.push({ tip: 'odeljak', tekst: 'Kolona Status' });
  blokovi.push({ tip: 'tekst', tekst: 'Popunjava se sama, čim upišeš prvu seriju vežbe:' });
  blokovi.push({ tip: 'status', bg: '#E8F5EE', boja: '#1A7F4B', tekst: 'Diži kilažu',
    opis: 'prva serija je na vrhu raspona - sledeći put ide teža kilaža' });
  blokovi.push({ tip: 'status', bg: BOJA_SOFT, boja: BOJA, tekst: 'Cilj X ponavljanja',
    opis: 'ista kilaža, cilj je jedno ponavljanje više' });
  blokovi.push({ tip: 'status', bg: '#FFF4E6', boja: '#B25000', tekst: 'Ponovi istu kilažu',
    opis: 'bilo je preteško, ostajemo isto još jedan trening' });
  blokovi.push({ tip: 'razmak' });

  blokovi.push({ tip: 'odeljak', tekst: 'Merenja' });
  blokovi.push({ tip: 'tekst', tekst:
    'Težina se meri SVAKI DAN, ujutru, na prazan stomak, pre doručka.' });
  blokovi.push({ tip: 'tekst', tekst:
    'Struk, kukovi, koraci i san popunjavaš kad stigneš - nisu obavezni svaki dan.' });
  blokovi.push({ tip: 'tekst', tekst:
    'Kartica Grafikoni prikazuje kretanje kroz vreme i ažurira se sama.' });
  blokovi.push({ tip: 'razmak' });

  blokovi.push({ tip: 'tekst', bold: true, tekst:
    'Ne moraš ništa da čuvaš - tabela se sama snima i odmah vidim izmene.' });
  blokovi.push({ tip: 'tekst', bold: true, tekst:
    'Ako nešto ne razumeš ili te nešto boli, piši mi odmah, ne čekaj kraj nedelje.' });

  return blokovi;
}

/* Nacrta jedan blok pocevsi od reda r, vrati sledeci slobodan red. */
function iscrtajBlok(sh, r, b) {
  var SIRINA = 3;   // ukupno kolona A:C

  if (b.tip === 'naslov') {
    sh.getRange(r, 1, 1, SIRINA).merge()
      .setBackground(BOJA).setFontColor('#FFFFFF').setFontWeight('bold')
      .setFontSize(17).setVerticalAlignment('middle');
    sh.getRange(r, 1).setValue(b.tekst);
    sh.setRowHeight(r, 40);
    r++;
    sh.getRange(r, 1, 1, SIRINA).merge()
      .setBackground(BOJA).setFontColor(BOJA_LINE).setFontStyle('italic')
      .setFontSize(11).setVerticalAlignment('middle');
    sh.getRange(r, 1).setValue(b.pod || '');
    sh.setRowHeight(r, 26);
    return r + 2;   // +1 red + razmak posle banera
  }

  if (b.tip === 'ime') {
    sh.getRange(r, 1, 1, SIRINA).merge().setFontWeight('bold').setFontSize(12);
    sh.getRange(r, 1).setValue(b.tekst);
    return r + 1;
  }

  if (b.tip === 'odeljak') {
    sh.getRange(r, 1).setBackground(BOJA);
    sh.getRange(r, 2, 1, SIRINA - 1).merge()
      .setFontWeight('bold').setFontColor(BOJA).setFontSize(12.5);
    sh.getRange(r, 2).setValue(b.tekst);
    sh.setRowHeight(r, 24);
    return r + 1;
  }

  if (b.tip === 'tekst') {
    sh.getRange(r, 2, 1, SIRINA - 1).merge()
      .setWrap(true).setFontWeight(b.bold ? 'bold' : 'normal');
    sh.getRange(r, 2).setValue(b.tekst);
    return r + 1;
  }

  if (b.tip === 'tabela') {
    sh.getRange(r, 2).setBackground(BOJA).setFontColor('#FFFFFF').setFontWeight('bold')
      .setValue(b.naslov[0]);
    sh.getRange(r, 3).setBackground(BOJA).setFontColor('#FFFFFF').setFontWeight('bold')
      .setValue(b.naslov[1]);
    sh.setRowHeight(r, 24);
    r++;
    b.redovi.forEach(function (red, i) {
      sh.getRange(r, 2).setValue(red[0]).setFontWeight('bold').setHorizontalAlignment('center');
      sh.getRange(r, 3).setValue(red[1]).setWrap(true);
      sh.getRange(r, 2, 1, 2)
        .setBackground(i % 2 === 0 ? '#FFFFFF' : '#F7F8FA')
        .setBorder(null, null, true, null, null, null, '#E3E6EA', SpreadsheetApp.BorderStyle.SOLID);
      r++;
    });
    return r;
  }

  if (b.tip === 'status') {
    sh.getRange(r, 2).setValue(b.tekst)
      .setBackground(b.bg).setFontColor(b.boja).setFontWeight('bold')
      .setHorizontalAlignment('center')
      .setBorder(true, true, true, true, null, null, b.boja, SpreadsheetApp.BorderStyle.SOLID);
    sh.getRange(r, 3).setValue(b.opis).setWrap(true).setVerticalAlignment('middle');
    sh.setRowHeight(r, 26);
    return r + 1;
  }

  /* razmak */
  sh.setRowHeight(r, 10);
  return r + 1;
}

/* ============================================================
   POMOCNE
   ============================================================ */

function folderPoImenu(roditelj, ime) {
  var it = roditelj.getFoldersByName(ime);
  return it.hasNext() ? it.next() : roditelj.createFolder(ime);
}

/* Datum plana ("15.08.2026") -> Date, ili danas ako fali/ne parsira se. */
function parseDatum(datumStr) {
  var d = new Date();
  if (datumStr) {
    var m = String(datumStr).match(/(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{4})/);
    if (m) d = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
  }
  return d;
}

function datumPocetka(plan) {
  return parseDatum(plan.klijent && plan.klijent.datum);
}

function mesecOznaka(plan) {
  var d = parseDatum(plan.klijent && plan.klijent.datum);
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
    '<p class="p">Pošalji klijentkinji ovaj link - može da upisuje odmah, ' +
    'bez naloga i bez prijave:</p>' +
    '<a class="link" href="' + url + '">' + url + '</a>' +
    '<a class="b" href="' + url + '" target="_blank">Otvori tabelu</a>' +
    '<p class="s">Tabela je u tvom Drive-u, u folderu klijenta. ' +
    'Ti si vlasnik i vidiš svaku izmenu čim je upiše.<br>' +
    '<a href="' + folderUrl + '" target="_blank">Otvori folder klijenta</a></p>'
  ));
}
