/* ============================================================
   DPX - pravljenje klijentske tabele u Google Sheets

   Ovaj kod ide u TVOJ Google nalog (dpxfitnes@gmail.com).
   Radi pod tvojim imenom, pa tabela nastaje u tvom Drive-u i ti je
   vlasnik. Dizajner ga samo pozove - nikakvi kljucevi se nigde ne
   prosledjuju.

   Postavljanje: vidi UPUTSTVO.md u istom folderu.
   ============================================================ */

/* oznaka verzije koda - vidi se na stranici posle pravljenja i na "Proveri vezu",
   da se odmah zna da li je Google objavio NAJNOVIJI kod */
var VERZIJA     = '2026-10-13 · pol M/Ž';

var BOJA        = '#E11D48';   // brend boja
var BOJA_SOFT   = '#FDEFF2';
var BOJA_LINE   = '#F5B1C0';
var MERENJA_TAMNIJE = '#F9DAE2';
var FB_ZAGLAVLJE = '#B8C2D2';  // zaglavlje feedback bloka (srednje tamno, nije crno)
var FB_POZADINA = '#DDE3EC';  // SVA pitanja - primetno tamnija od ostalih kolona, ali svetla
var FB_ODGOVOR  = '#F2F5FA';  // polje za odgovor u Napomeni
var FB_LINIJA  = '#7B8798';   // okvir bloka   // naizmenicni ton nedelja u Merenjima
var SIVA_TEKST  = '#767E8B';
var KORENI_FOLDER = 'DPX Klijenti';

/* Boja za vezbe odradjene u menstrualnom ciklusu - namerno druga
   nijansa (ljubicasta) da se jasno razlikuje od brend boje i od
   zelene/narandzaste koje vec nosi kolona Status. */
var CIKLUS_BOJA = '#8B5CF6';
var CIKLUS_SOFT = '#F7F4FE';
var CIKLUS_LINE = '#D8C8FC';

/* Kolone u nedeljnoj kartici (1-bazirano):
   1 Trening, 2 Vezba, 3 Serija, 4 Cilj ponavljanja, 5 Cilj RPE,
   6 KG, 7 Odradjeno, 8 RPE, 9 Napomena, 10 Ciklus, 11 Status.
   Klijentkinja popunjava 6-10 (KG..Ciklus). Status se racuna sam. */
var PRVA_UPIS = 6;
var ZADNJA_UPIS = 10;
var KOL_CIKLUS = 10;
var PRVA_UPIS_FB = 9;   // kolona Napomena - tu se upisuje odgovor na feedback pitanje
var KOL_STATUS = 11;

/* Koliko redova u "Podaci" rezervisemo za razlicite nazive vezbi -
   dropdown i INDEX/MATCH u Grafikonima gledaju uvek ovoliko redova,
   bez obzira koliko ih je trenutno stvarno popunjeno. */
var PODACI_REZERVA = 100;

/* ============================================================
   ULAZNA TACKA
   Dizajner salje POST sa poljem "data" = JSON plana.
   ============================================================ */

function doPost(e) {
  try {
    var plan = JSON.parse(e.parameter.data);
    var rez = napraviTabelu(plan);
    return stranica(rez.ime, rez.url, rez.folder, null, rez.pol, rez.vecPostojala);
  } catch (err) {
    return stranica(null, null, null, err.message + '\n' + (err.stack || ''), null);
  }
}

/* Otvaranje adrese u pregledacu (bez podataka) - provera da radi */
function doGet(e) {
  if (e && e.parameter && e.parameter.data) return doPost(e);
  return HtmlService.createHtmlOutput(
    omot('<h1>DPX veza radi</h1>' +
         '<p class="p"><b>Verzija koda: ' + VERZIJA + '</b></p>' +
         '<p class="p">Skript je ispravno objavljen. Sada u dizajneru treninga ' +
         'zalepi ovu istu adresu u polje <b>Adresa skripta</b> i moći ćeš da ' +
         'praviš tabele za klijente.</p>')
  );
}

/* ============================================================
   GLAVNI POSAO
   ============================================================ */

/* Pol klijenta se cita iz polja "Pol / godine" u dizajneru (npr. "Z / 38",
   "M / 30", "Zenski", "Muski"). Sve sto pocinje sa M / Muski je musko;
   ostalo (Z, Z sa kvacicom, Zenski, prazno) je zensko - podrazumevano. */
function jeMusko(plan) {
  var k = (plan && plan.klijent) || {};
  var tekst = String(k.pol || k.polGodine || '').trim().toLowerCase();
  return /^(m(\s|\/|,|\.|$)|mu[sš]k|male|man\b)/.test(tekst);
}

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
  var vecPostojala = postoji.hasNext();
  if (vecPostojala) {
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

  /* Podaci se OSVEZAVAJU pri svakom pozivu (i kad tabela vec
     postoji) - to je jedini nacin da nova kilaza/ciklus koje
     klijentkinja upise budu vidljivi u Grafikonima, jer ovaj
     skript inace ne radi u pozadini vec samo kad ga neko pozove. */
  azurirajPodaci(ss, plan);

  if (!ss.getSheetByName('Merenja')) napraviMerenja(ss, plan);
  if (!ss.getSheetByName('Grafikoni')) napraviGrafikone(ss, plan);
  if (!ss.getSheetByName('Uputstvo')) napraviUputstvo(ss, plan);

  /* skloni podrazumevani prazan list */
  var prazan = ss.getSheetByName('Sheet1') || ss.getSheetByName('List1');
  if (prazan && ss.getSheets().length > 1) ss.deleteSheet(prazan);

  ss.setActiveSheet(ss.getSheetByName('Uputstvo') || ss.getSheets()[0]);

  /* deljenje: svako sa linkom moze da menja */
  DriveApp.getFileById(ss.getId())
    .setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.EDIT);

  var pol = {
    primljeno: String((plan.klijent && plan.klijent.polGodine) || ''),
    musko: jeMusko(plan)
  };
  return { ime: naziv, url: ss.getUrl(), folder: folder.getUrl(), pol: pol,
           vecPostojala: vecPostojala };
}

/* ============================================================
   KARTICA JEDNE NEDELJE
   ============================================================ */

function napraviNedelju(ss, plan, naslov) {
  var musko = jeMusko(plan);
  var sh = ss.insertSheet(naslov);
  var redovi = [];
  var grupe = [];             // {prvi, zadnji, min, max, otkaza, ciljBroj} po vezbi
  var treninziGranice = [];   // prvi red svakog NOVOG treninga - za debelu liniju
  var feedbackRedovi = [];    // {prvi, zadnji} - blokovi feedback pitanja

  redovi.push(['Trening', 'Vežba', 'Serija', 'Cilj ponavljanja', 'Cilj RPE',
               'KG', 'Odrađeno', 'RPE', 'Napomena', 'Ciklus', 'Status']);

  (plan.treninzi || []).forEach(function (t) {
    treninziGranice.push(redovi.length + 1);

    (t.vezbe || []).forEach(function (v) {
      var prvi = redovi.length + 1;
      (v.serije || []).forEach(function (s, k) {
        redovi.push([
          k === 0 ? (t.naziv || '') : '',
          k === 0 ? (v.naziv || '') : '',
          'Serija ' + (k + 1),
          s.ponavljanja || '',
          s.rpe || '',
          '', '', '', '', '', ''
        ]);
      });
      var zadnji = redovi.length;
      if (zadnji >= prvi) {
        var raspon = granice(v);
        var cilj = ciljRpeInfo(v);
        grupe.push({
          prvi: prvi, zadnji: zadnji,
          min: raspon.min, max: raspon.max,
          otkaza: cilj.otkaza, ciljBroj: cilj.broj,
          naziv: v.naziv
        });
      }
    });

    /* Feedback posle treninga (19.08.2026): odgovori se vise ne
       upisuju u fiksni PDF (nema smisla popunjavati fiksan dokument
       naknadno) - sele se ovamo, kao blok ispod poslednje vezbe tog
       treninga, pre nego sto pocne sledeci trening. Kolona B nosi
       pitanje, kolona I (Napomena) je gde klijentkinja upisuje
       odgovor - vec je u opsegu koji nije zasticen (PRVA_UPIS..ZADNJA_UPIS). */
    if ((t.feedback || []).length) {
      /* zaglavlje bloka (jedan red) + po jedan red za svako pitanje.
         Kolona D ostaje prazna, pa analitika() ove redove ne meša sa vežbama. */
      var fPrvi = redovi.length + 1;
      redovi.push(['Feedback (ukoliko ih imaš, upiši u koloni Napomena)',
                   '', '', '', '', '', '', '', '', '', '']);
      t.feedback.forEach(function (pitanje) {
        redovi.push(['', pitanje, '', '', '', '', '', '', '', '', '']);
      });
      feedbackRedovi.push({ prvi: fPrvi, zadnji: redovi.length });
    }
  });

  if (redovi.length < 2) redovi.push(['', '', '', '', '', '', '', '', '', '', '']);

  sh.getRange(1, 1, redovi.length, KOL_STATUS).setValues(redovi);

  grupe.forEach(function (g) {
    /* kucica "u ciklusu" - jedna po vezbi, na prvom redu grupe.
       setValue(false) POSLE insertCheckboxes() je namerno: ta celija
       je vec dobila prazan string '' iz masovnog setValues() poziva
       gore, a prazan string nije isto sto i FALSE, pa bi bez ovoga
       pocetno stanje kucice bilo neodredjeno. */
    if (!musko) {   /* muskarci nemaju kolonu Ciklus - nema kucica */
      sh.getRange(g.prvi, KOL_CIKLUS).insertCheckboxes();
      sh.getRange(g.prvi, KOL_CIKLUS).setValue(false);
    }

    /* Status se racuna SAMO iz prve serije svake vezbe (dogovor
       16.08.2026) - ne iz najslabije ili poslednje. */
    sh.getRange(g.prvi, KOL_STATUS).setFormula(formulaStatus(g));
  });

  stilizujNedelju(sh, redovi.length, grupe, treninziGranice, feedbackRedovi, musko);
  return sh;
}

/* donja/gornja granica raspona ponavljanja, npr. "8-12" -> {min:8,max:12}.
   Jedan broj bez opsega (npr. "12") tretira se kao min=max=12. */
function granice(v) {
  var s = ((v.serije || [])[0] || {}).ponavljanja || '8-12';
  var m = String(s).match(/(\d+)\s*[-–]\s*(\d+)/);
  if (m) return { min: Number(m[1]), max: Number(m[2]) };
  var j = String(s).match(/(\d+)/);
  var n = j ? Number(j[1]) : 12;
  return { min: n, max: n };
}

/* Cilj RPE prve serije - "otkaza" ako pominje "do otkaza" makar i uz
   broj ispred (npr. "10, do otkaza"), inace ciljani broj ako postoji.
   Ovo se cita iz PLANA (trenerski unos), ne iz zive celije - klijentkinja
   ne menja kolonu Cilj RPE, pa nema potrebe da se to trazi u samoj tabeli. */
function ciljRpeInfo(v) {
  var s = String(((v.serije || [])[0] || {}).rpe || '');
  var otkaza = /do\s*otkaza/i.test(s);
  var m = s.match(/(\d+)/);
  return { otkaza: otkaza, broj: m ? Number(m[1]) : null };
}

/* Gradi formulu za kolonu Status, na osnovu prve serije vezbe (g.prvi).
   Kategorije (dogovor 19.08.2026):
   - "do otkaza" cilj: ispod raspona -> Spusti kilažu, iznad -> Diži
     kilažu, u raspona -> Kilaža je dobra (nema "jos jedno ponavljanje"
     smisla kod seta do otkaza).
   - obican broj cilj: RPE>8 i ispod raspona -> Spusti kilažu (definitivno
     preteska); RPE>8 -> Ponovi istu kilažu; RPE preko CILJANOG RPE (ne
     preko 8) -> Smanji intenzitet (blaze upozorenje, precenila je tempo
     tog seta iako nije blizu otkaza); na vrhu raspona -> Diži kilažu;
     inace -> Cilj o+1 ponavljanja. */
function formulaStatus(g) {
  var r = g.prvi;
  var F = 'F' + r, G = 'G' + r, H = 'H' + r;

  if (g.otkaza) {
    return '=IF(' + F + '="","",' +
      'IF(' + G + '<' + g.min + ',"Spusti kilažu",' +
      'IF(' + G + '>' + g.max + ',"Diži kilažu",' +
      '"Kilaža je dobra")))';
  }

  var precenio = g.ciljBroj != null
    ? 'IF(' + H + '>' + g.ciljBroj + ',"Smanji intenzitet",'
    : '';
  var zatvori = g.ciljBroj != null ? ')' : '';

  return '=IF(' + F + '="","",' +
    'IF(AND(' + H + '>8,' + G + '<' + g.min + '),"Spusti kilažu",' +
    'IF(' + H + '>8,"Ponovi istu kilažu",' +
    precenio +
    'IF(' + G + '>=' + g.max + ',"Diži kilažu",' +
    '"Cilj "&(' + G + '+1)&" ponavljanja")' +
    zatvori + ')))';
}

function stilizujNedelju(sh, brRedova, grupe, treninziGranice, feedbackRedovi, musko) {
  var brDatihRedova = Math.max(1, brRedova - 1);

  /* zaglavlje */
  var zag = sh.getRange(1, 1, 1, KOL_STATUS);
  zag.setBackground(BOJA).setFontColor('#FFFFFF').setFontWeight('bold')
     .setVerticalAlignment('middle');
  sh.setRowHeight(1, 30);
  sh.setFrozenRows(1);
  sh.setFrozenColumns(3);

  /* kolone koje klijentkinja popunjava (KG..Ciklus) - blago obojene */
  sh.getRange(2, PRVA_UPIS, brDatihRedova, ZADNJA_UPIS - PRVA_UPIS + 1)
    .setBackground(BOJA_SOFT)
    .setBorder(true, true, true, true, true, true, BOJA_LINE,
               SpreadsheetApp.BorderStyle.SOLID);

  /* zadate vrednosti su samo za citanje -> sivlje */
  sh.getRange(2, 1, brDatihRedova, 5).setFontColor('#3D434D');
  sh.getRange(2, 3, brDatihRedova, 3).setFontColor(SIVA_TEKST);

  /* status */
  sh.getRange(2, KOL_STATUS, brDatihRedova, 1).setFontWeight('bold');

  /* word wrap svuda: dugacki nazivi vezbi, pitanja i odgovori u Napomeni
     moraju da se prelome u svojoj celiji, a visina reda se sama prilagodi */
  if (brDatihRedova > 0) {
    sh.getRange(2, 1, brDatihRedova, KOL_STATUS)
      .setWrap(true).setVerticalAlignment('middle');
  }

  /* FEEDBACK BLOK - druga paleta (hladno siva/plava) od roze polja za unos,
     da se odmah vidi gde pocinje a gde se zavrsava:
       - zaglavlje: srednje siva traka preko cele sirine
       - SVAKI red sa pitanjem: ista hladno siva pozadina preko SVIH kolona
       - odgovor: svetlije polje sa okvirom u koloni Napomena
       - ceo blok: jedan okvir
     NAPOMENA: prve 3 kolone su zamrznute, a Google ne dozvoljava spajanje
     preko zamrznute ivice - zato se tekst zaglavlja spaja SAMO kroz A:C. */
  feedbackRedovi.forEach(function (f) {
    var brRed = f.zadnji - f.prvi + 1;

    /* zaglavlje */
    sh.getRange(f.prvi, 1, 1, KOL_STATUS)
      .setBackground(FB_ZAGLAVLJE).setFontColor('#1F2630').setFontWeight('bold')
      .setFontStyle('normal');
    sh.getRange(f.prvi, 1, 1, 3).merge().setWrap(true)
      .setHorizontalAlignment('left').setVerticalAlignment('middle');
    sh.setRowHeight(f.prvi, 34);

    /* pitanja - svi redovi, sve kolone */
    if (brRed > 1) {
      sh.getRange(f.prvi + 1, 1, brRed - 1, KOL_STATUS)
        .setBackground(FB_POZADINA).setFontStyle('italic').setFontColor('#2A2F37')
        .setBorder(null, null, null, null, null, true, '#C0C8D4',
                   SpreadsheetApp.BorderStyle.SOLID);
      /* polje za odgovor: svetlije, sa okvirom */
      sh.getRange(f.prvi + 1, PRVA_UPIS_FB, brRed - 1, 1)
        .setBackground(FB_ODGOVOR).setFontStyle('normal').setFontColor('#14161A')
        .setBorder(true, true, true, true, true, true, FB_LINIJA,
                   SpreadsheetApp.BorderStyle.SOLID);
    }

    /* okvir oko celog bloka */
    sh.getRange(f.prvi, 1, brRed, KOL_STATUS)
      .setBorder(true, true, true, true, null, null, FB_LINIJA,
                 SpreadsheetApp.BorderStyle.SOLID_MEDIUM);
  });

  /* razdvajanje linijama (18.08.2026 - "malo tesko da se vidi razlika"):
     DEBLJA linija na pocetku SVAKOG NOVOG treninga (u brend boji), tanja
     ali primetnija linija izmedju vezbi/feedback bloka u istom treningu. */
  var treningSet = {};
  treninziGranice.forEach(function (r) { treningSet[r] = true; });

  var svePocetne = grupe.map(function (g) { return g.prvi; })
    .sort(function (a, b) { return a - b; });

  svePocetne.forEach(function (r) {
    var debela = !!treningSet[r];
    sh.getRange(r, 1, 1, KOL_STATUS)
      .setBorder(true, null, null, null, null, null,
                 debela ? BOJA : '#9AA2AF',
                 debela ? SpreadsheetApp.BorderStyle.SOLID_THICK
                        : SpreadsheetApp.BorderStyle.SOLID_MEDIUM);
  });

  /* sirine */
  sh.setColumnWidth(1, 105);   // trening
  sh.setColumnWidth(2, 230);   // vezba
  sh.setColumnWidth(3, 75);    // serija
  sh.setColumnWidth(4, 120);   // cilj ponavljanja
  sh.setColumnWidth(5, 80);    // cilj rpe
  sh.setColumnWidth(6, 70);    // kg
  sh.setColumnWidth(7, 90);    // odradjeno
  sh.setColumnWidth(8, 60);    // rpe
  sh.setColumnWidth(9, 220);   // napomena
  sh.setColumnWidth(10, 70);   // ciklus (kucica)
  sh.setColumnWidth(11, 190);  // status

  /* pravila boja - REDOSLED je bitan: status boje idu PRVE, pa
     status celija zadrzi svoju boju cak i kad je ceo red obojen
     ciklusom (uzi opseg u listi pobedjuje siri, na istoj celiji) */
  var opsegStatus = sh.getRange(2, KOL_STATUS, brDatihRedova, 1);
  var pravila = [
    SpreadsheetApp.newConditionalFormatRule()
      .whenTextContains('Diži kilažu')
      .setBackground('#E8F5EE').setFontColor('#1A7F4B')
      .setRanges([opsegStatus]).build(),
    SpreadsheetApp.newConditionalFormatRule()
      .whenTextContains('Ponovi istu')
      .setBackground('#FFF4E6').setFontColor('#B25000')
      .setRanges([opsegStatus]).build(),
    SpreadsheetApp.newConditionalFormatRule()
      .whenTextContains('Cilj')
      .setBackground(BOJA_SOFT).setFontColor(BOJA)
      .setRanges([opsegStatus]).build()
  ];

  /* ceo red vezbe menja boju kad je kucica "Ciklus" cekirana */
  (musko ? [] : grupe).forEach(function (g) {
    var opsegReda = sh.getRange(g.prvi, 1, g.zadnji - g.prvi + 1, KOL_STATUS);
    pravila.push(
      SpreadsheetApp.newConditionalFormatRule()
        .whenFormulaSatisfied('=$J$' + g.prvi + '=TRUE')
        .setBackground(CIKLUS_SOFT)
        .setRanges([opsegReda])
        .build()
    );
  });

  sh.setConditionalFormatRules(pravila);

  /* muskarci nemaju Ciklus - kolona se sakrije (raspored ostalih kolona
     ostaje isti, pa Status/Podaci/formule rade identicno) */
  if (musko) {
    try { sh.hideColumns(KOL_CIKLUS); } catch (err) { /* nije bitno */ }
  }

  /* upozorenje ako dira zadate kolone (ne blokira, samo pita) */
  try {
    var z = sh.protect().setDescription('Zadati plan - ne menjati');
    z.setUnprotectedRanges([
      sh.getRange(2, PRVA_UPIS, brDatihRedova, ZADNJA_UPIS - PRVA_UPIS + 1)
    ]);
    z.setWarningOnly(true);
  } catch (err) { /* ako naloga nema prava, preskoci */ }
}

/* ============================================================
   MERENJA
   Tezina, koraci i san su svakodnevni. Struk i kukovi se mere
   jednom nedeljno, ali klijentkinja SAMA bira koji dan - zato su
   svi dani otvoreni, a nedelje se razlikuju naizmenicnim tonom.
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

  sh.getRange(2, 1, brDana, 1).setNumberFormat('dd.MM.yyyy.')
    .setBackground('#FFFFFF').setFontColor('#3D434D');

  /* Svih 7 dana je jednako upisivo za SVE kolone (i Struk/Kukovi) - nema
     "dana merenja" ni zakljucavanja. Klijentkinja sama bira koji dan u
     nedelji meri, a ako zaboravi moze koji drugi dan. Da se nedelje lakse
     razlikuju, blokovi od po 7 dana naizmenicno menjaju ton (svetlije /
     tamnije), uz nesto deblju liniju na prvom danu svake nedelje. */
  for (var n = 0; n < Math.ceil(brDana / 7); n++) {
    var prvi = 2 + n * 7;
    var broj = Math.min(7, brDana - n * 7);
    var ton = (n % 2 === 0) ? BOJA_SOFT : MERENJA_TAMNIJE;
    var blok = sh.getRange(prvi, 2, broj, 6);
    blok.setBackground(ton)
      .setBorder(true, true, true, true, true, true, BOJA_LINE,
                 SpreadsheetApp.BorderStyle.SOLID);
    sh.getRange(prvi, 1, 1, 7)
      .setBorder(true, null, null, null, null, null, BOJA,
                 SpreadsheetApp.BorderStyle.SOLID_MEDIUM);
  }
  sh.setConditionalFormatRules([]);

  sh.setColumnWidth(1, 110); sh.setColumnWidth(2, 110); sh.setColumnWidth(3, 100);
  sh.setColumnWidth(4, 110); sh.setColumnWidth(5, 90); sh.setColumnWidth(6, 90);
  sh.setColumnWidth(7, 260);
  return sh;
}

/* ============================================================
   PODACI (skrivena kartica) - jedan red po vezbi, sazima sve
   nedeljne kartice u tabelu koju Grafikoni koriste preko
   INDEX/MATCH. Osvezava se pri SVAKOM pozivu napraviTabelu (za
   razliku od ostalih kartica koje se prave samo jednom).
   ============================================================ */

function analitika(ss, brNedelja) {
  /* Svaka vezba se prati u DVA NEZAVISNA NIZA: van ciklusa i u ciklusu.
     Za svaku nedelju se pamti kilaza posebno za jedan i drugi kontekst
     (ako je vezba u istoj nedelji radjena vise puta u istom kontekstu,
     vazi poslednji unos). Niz "u ciklusu" se poredi samo sa ranijim
     ciklus-danima, a "van ciklusa" samo sa ranijim danima van ciklusa -
     nikad jedno sa drugim. */
  var poVezbi = {};

  function prazanNiz() {
    var niz = [];
    for (var z = 0; z < brNedelja; z++) niz.push('');
    return niz;
  }

  for (var w = 1; w <= brNedelja; w++) {
    var sh = ss.getSheetByName('Nedelja ' + w);
    if (!sh) continue;
    var poslednjiRed = sh.getLastRow();
    if (poslednjiRed < 2) continue;

    var vals = sh.getRange(2, 1, poslednjiRed - 1, KOL_STATUS).getValues();
    for (var i = 0; i < vals.length; i++) {
      var red = vals[i];
      var naziv = red[1];              // B: Vezba (samo prvi red grupe ga ima)
      var ciljPon = red[3];            // D: Cilj ponavljanja - prazno kod feedback redova,
                                        // pa ovo razlikuje pravu vezbu od feedback pitanja
                                        // (kolona B kod feedback reda nosi TEKST PITANJA, ne naziv vezbe)
      if (!naziv || !ciljPon) continue;

      var kg = red[5];                 // F: KG
      var ciklus = red[KOL_CIKLUS - 1] === true;

      if (!poVezbi[naziv]) poVezbi[naziv] = { van: prazanNiz(), u: prazanNiz() };

      var kgN = Number(kg);
      if (kg !== '' && kg != null && !isNaN(kgN) && kgN > 0) {
        (ciklus ? poVezbi[naziv].u : poVezbi[naziv].van)[w - 1] = kgN;
      }
    }
  }

  var nazivi = Object.keys(poVezbi).sort();
  return nazivi.map(function (naziv) {
    var v = poVezbi[naziv];
    return {
      naziv: naziv,
      van: v.van,
      u: v.u,
      imaCiklus: v.u.some(function (x) { return x !== ''; })
    };
  });
}

function azurirajPodaci(ss, plan) {
  var brNedelja = plan.nedelja ? Number(plan.nedelja) : 8;
  if (!(brNedelja > 0) || brNedelja > 20) brNedelja = 8;

  var podaci = analitika(ss, brNedelja);

  var sh = ss.getSheetByName('Podaci');
  if (!sh) {
    sh = ss.insertSheet('Podaci');
    try { sh.hideSheet(); } catch (err) { /* nije bitno ako ne uspe */ }
  }
  sh.clear();
  try { sh.clearConditionalFormatRules(); } catch (err) { /* nema ih prvi put */ }

  /* kolone: Vezba | V1..Vn (van ciklusa) | U1..Un (u ciklusu) | Ima ciklus */
  var zaglavlje = ['Vežba'];
  for (var w = 1; w <= brNedelja; w++) zaglavlje.push('V' + w);
  for (var w1 = 1; w1 <= brNedelja; w1++) zaglavlje.push('U' + w1);
  zaglavlje.push('Ima ciklus');

  var redovi = [zaglavlje];
  podaci.forEach(function (p) {
    redovi.push([p.naziv].concat(p.van, p.u, [p.imaCiklus]));
  });

  if (redovi.length < 2) {
    var praznina = [''];
    for (var w2 = 0; w2 < 2 * brNedelja; w2++) praznina.push('');
    praznina.push(false);
    redovi.push(praznina);
  }

  sh.getRange(1, 1, redovi.length, zaglavlje.length).setValues(redovi);
  return { brNedelja: brNedelja, brVezbi: podaci.length };
}

/* pretvori broj kolone (1-bazirano) u slovo, npr. 28 -> "AB" */
function slovoKolone(broj) {
  var slovo = '';
  while (broj > 0) {
    var ostatak = (broj - 1) % 26;
    slovo = String.fromCharCode(65 + ostatak) + slovo;
    broj = Math.floor((broj - 1) / 26);
  }
  return slovo;
}

/* ============================================================
   GRAFIKONI
   Gornji deo: merenja kroz vreme (5 grafikona, isto kao pre, plus
   koraci i san). Donji deo: napredak po vezbi preko padajuce liste,
   sa poredjenjem van/u ciklusu ako takvih podataka ima.
   ============================================================ */

function napraviGrafikone(ss, plan) {
  var merenja = ss.getSheetByName('Merenja');
  var podaciSheet = ss.getSheetByName('Podaci');
  if (!merenja || !podaciSheet) return null;

  var musko = jeMusko(plan);
  var brNedelja = plan.nedelja ? Number(plan.nedelja) : 8;
  if (!(brNedelja > 0) || brNedelja > 20) brNedelja = 8;

  var sh = ss.insertSheet('Grafikoni');
  sh.setHiddenGridlines(true);
  sh.setColumnWidth(1, 200);
  sh.setColumnWidth(2, 160);

  var r = 1;
  sh.getRange(r, 1).setValue('Merenja kroz vreme')
    .setFontSize(15).setFontWeight('bold').setFontColor(BOJA);
  sh.setRowHeight(r, 30);
  r += 2;

  var brRedovaMerenja = merenja.getMaxRows();

  function meraGraf(naslovGrafa, kolona, gornjiRed) {
    var b = sh.newChart()
      .asLineChart()
      .addRange(merenja.getRange(1, 1, brRedovaMerenja, 1))
      .addRange(merenja.getRange(1, kolona, brRedovaMerenja, 1))
      .setNumHeaders(1)
      .setOption('title', naslovGrafa)
      .setOption('legend', { position: 'none' })
      .setOption('colors', [BOJA])
      .setOption('curveType', 'function')
      .setOption('pointSize', 3)
      /* Struk/Kukovi su nedeljni - 6 od 7 celija je prazno, pa bez
         ovoga linija ne spaja tacke preko praznina (18.08.2026). */
      .setOption('interpolateNulls', true)
      .setOption('hAxis', { format: 'dd.MM', slantedText: true })
      .setOption('width', 780)
      .setOption('height', 260)
      .setPosition(gornjiRed, 1, 0, 0);
    sh.insertChart(b.build());
  }

  meraGraf('Težina (kg) - svaki dan', 2, r);        r += 14;
  meraGraf('Struk (cm) - jednom nedeljno', 3, r);    r += 14;
  meraGraf('Kukovi (cm) - jednom nedeljno', 4, r);   r += 14;
  meraGraf('Koraci - svaki dan', 5, r);              r += 14;
  meraGraf('San (h) - svaki dan', 6, r);             r += 16;

  /* ---------- Napredak po vezbi ---------- */

  sh.getRange(r, 1).setValue('Napredak po vežbi')
    .setFontSize(15).setFontWeight('bold').setFontColor(BOJA);
  sh.setRowHeight(r, 30);
  r++;

  sh.getRange(r, 1, 1, 6).merge().setWrap(true).setFontColor(SIVA_TEKST).setFontSize(10.5)
    .setValue(musko
      ? 'Izaberi vežbu - grafikon prikazuje kilažu prve serije kroz nedelje.'
      : 'Izaberi vežbu - grafikon prikazuje kilažu prve serije kroz nedelje, ' +
        'u DVE NEZAVISNE LINIJE: van ciklusa i u ciklusu. Dani u ciklusu se porede samo ' +
        'sa ranijim danima u ciklusu, a ostali dani samo sa ranijim danima van ciklusa - ' +
        'dve linije se nikad ne mešaju niti porede jedna sa drugom.');
  r += 2;

  sh.getRange(r, 1).setValue('Vežba:').setFontWeight('bold');
  var celijaIzbor = sh.getRange(r, 2);
  var opsegImena = podaciSheet.getRange(2, 1, PODACI_REZERVA, 1);
  var praviloValidacije = SpreadsheetApp.newDataValidation()
    .requireValueInRange(opsegImena, true)
    .setAllowInvalid(false)
    .build();
  celijaIzbor.setDataValidation(praviloValidacije)
    .setBackground(BOJA_SOFT).setFontWeight('bold').setFontColor(BOJA);

  var prviNaziv = '';
  if (podaciSheet.getLastRow() >= 2) {
    var mozda = podaciSheet.getRange(2, 1).getValue();
    if (mozda) prviNaziv = mozda;
  }
  celijaIzbor.setValue(prviNaziv);

  var redIzbora = r;
  r += 2;

  var slovoZadnjeU = slovoKolone(1 + 2 * brNedelja);
  var zadnjiPodaciRed = 1 + PODACI_REZERVA;

  function formulaMatch() {
    return 'MATCH($B$' + redIzbora + ',Podaci!$A$2:$A$' + zadnjiPodaciRed + ',0)';
  }

  /* pomocna tabela: nedelja | van ciklusa | u ciklusu
     (kolone Podaci: V1..Vn su 2..n+1, U1..Un su n+2..2n+1) */
  sh.getRange(r, 1).setValue('Nedelja').setFontWeight('bold');
  sh.getRange(r, 2).setValue('Van ciklusa').setFontWeight('bold');
  if (!musko) sh.getRange(r, 3).setValue('U ciklusu').setFontWeight('bold').setFontColor(CIKLUS_BOJA);
  r++;
  var redNedeljaOd = r;
  for (var w = 1; w <= brNedelja; w++) {
    sh.getRange(r, 1).setValue(w);
    sh.getRange(r, 2).setFormula(
      '=IFERROR(INDEX(Podaci!$B$2:$' + slovoZadnjeU + '$' + zadnjiPodaciRed + ',' +
      formulaMatch() + ',' + w + '),"")'
    );
    if (!musko) {
      sh.getRange(r, 3).setFormula(
        '=IFERROR(INDEX(Podaci!$B$2:$' + slovoZadnjeU + '$' + zadnjiPodaciRed + ',' +
        formulaMatch() + ',' + (brNedelja + w) + '),"")'
      );
    }
    r++;
  }
  r++;

  /* jedan grafikon, dve nezavisne linije. interpolateNulls spaja tacke
     SVAKE linije samo sa njenim sopstvenim sledecim unosom - nedelje bez
     unosa u tom kontekstu se preskacu, ne crtaju kao pad na nulu. */
  var gTrend = sh.newChart()
    .asLineChart()
    .addRange(sh.getRange(redNedeljaOd - 1, 1, brNedelja + 1, musko ? 2 : 3))
    .setNumHeaders(1)
    .setOption('title', musko
      ? 'Kilaža po nedeljama (izabrana vežba)'
      : 'Kilaža po nedeljama: van ciklusa i u ciklusu (svaka linija sama sa sobom)')
    .setOption('legend', { position: musko ? 'none' : 'bottom' })
    .setOption('colors', musko ? [BOJA] : [BOJA, CIKLUS_BOJA])
    .setOption('curveType', 'function')
    .setOption('pointSize', 4)
    .setOption('interpolateNulls', true)
    .setOption('hAxis', { title: 'Nedelja' })
    .setOption('width', 780)
    .setOption('height', 300)
    .setPosition(r, 1, 0, 0);
  sh.insertChart(gTrend.build());
  r += 16;

  if (!musko) {
    sh.getRange(r, 1, 1, 6).merge().setWrap(true).setFontColor(SIVA_TEKST).setFontSize(10)
      .setValue('Ako za izabranu vežbu Ciklus nikad nije obeležen, ljubičasta linija ostaje ' +
        'prazna - to je normalno, ne znači grešku. Nedelja u kojoj je vežba rađena samo u jednom ' +
        'kontekstu ima tačku samo na toj liniji.');
  }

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
  sadrzajUputstva(ime, jeMusko(plan)).forEach(function (blok) {
    r = iscrtajBlok(sh, r, blok);
  });

  return sh;
}

function sadrzajUputstva(ime, musko) {
  /* g(muski, zenski) - oblik reci prema polu klijenta */
  function g(m, z) { return musko ? m : z; }
  var blokovi = [
    { tip: 'naslov', tekst: 'DPXFITNESS', pod: 'Kako se popunjava ova tabela' }
  ];
  if (ime) blokovi.push({ tip: 'ime', tekst: 'Plan za: ' + ime });
  blokovi.push({ tip: 'razmak' });

  blokovi.push({ tip: 'odeljak', tekst: 'Šta upisuješ' });
  blokovi.push({ tip: 'tekst', tekst:
    'Otvori karticu za nedelju u kojoj si - dole na traci kartica: Nedelja 1, Nedelja 2...' });
  blokovi.push({ tip: 'tekst', tekst:
    'Popunjavaš samo obojene kolone: ' +
    (musko ? 'KG, Odrađeno, RPE i Napomena.' : 'KG, Odrađeno, RPE, Napomena i Ciklus.') });
  blokovi.push({ tip: 'tekst', tekst: 'KG - kilaža koju si stvarno ' + g('koristio', 'koristila') + ' u toj seriji.' });
  blokovi.push({ tip: 'tekst', tekst:
    'Odrađeno - koliko si ponavljanja stvarno ' + g('uradio', 'uradila') + ' u toj seriji.' });
  blokovi.push({ tip: 'razmak' });

  blokovi.push({ tip: 'odeljak', tekst: 'Šta znači RPE' });
  blokovi.push({ tip: 'tekst', tekst:
    'RPE govori koliko ti je serija bila teška - koliko ponavljanja si još ' +
    g('mogao', 'mogla') + ' da uradiš posle poslednjeg koje si stvarno ' +
    g('odradio', 'odradila') + '.' });
  blokovi.push({
    tip: 'tabela',
    naslov: ['RPE', 'Šta znači'],
    redovi: [
      ['10', 'Do otkaza. Nijedno ponavljanje više.'],
      ['9',  g('Mogao', 'Mogla') + ' si tačno još 1 ponavljanje.'],
      ['8',  g('Mogao', 'Mogla') + ' si još 2 ponavljanja.'],
      ['7',  g('Mogao', 'Mogla') + ' si još 3 ponavljanja.'],
      ['6',  'Lagano. ' + g('Mogao', 'Mogla') + ' si još 4 ili više.']
    ]
  });
  blokovi.push({ tip: 'razmak' });

  blokovi.push({ tip: 'odeljak', tekst: 'Kolona Status' });
  blokovi.push({ tip: 'tekst', tekst: 'Popunjava se sama, čim upišeš prvu seriju vežbe:' });
  blokovi.push({ tip: 'status', bg: '#E8F5EE', boja: '#1A7F4B', tekst: 'Diži kilažu',
    opis: 'prva serija je na vrhu raspona uz podnošljiv napor - sledeći put ide teža kilaža' });
  blokovi.push({ tip: 'status', bg: BOJA_SOFT, boja: BOJA, tekst: 'Cilj X ponavljanja',
    opis: 'ista kilaža, cilj je jedno ponavljanje više' });
  blokovi.push({ tip: 'status', bg: '#FFF9E6', boja: '#8A6D00', tekst: 'Smanji intenzitet',
    opis: 'serija je bila teža nego što je trebalo za tu vežbu - sledeći put malo manja kilaža ili malo manje ponavljanja' });
  blokovi.push({ tip: 'status', bg: '#FFF4E6', boja: '#B25000', tekst: 'Ponovi istu kilažu',
    opis: 'bilo je skoro do otkaza, ostajemo isto još jedan trening' });
  blokovi.push({ tip: 'status', bg: '#FDEAEA', boja: '#B3261E', tekst: 'Spusti kilažu',
    opis: 'skoro do otkaza, a nisi ' + g('stigao', 'stigla') + ' ni do donje granice ponavljanja - kilaža je definitivno preteška' });
  blokovi.push({ tip: 'status', bg: '#E8F0FE', boja: '#1A56DB', tekst: 'Kilaža je dobra',
    opis: 'kod serija "do otkaza" - otkaz je stigao baš u okviru cilja, ostaje ista kilaža' });
  blokovi.push({ tip: 'razmak' });

  if (!musko) {   /* kolona Ciklus postoji samo kod zena */
  blokovi.push({ tip: 'odeljak', tekst: 'Kolona Ciklus' });
  blokovi.push({ tip: 'tekst', tekst:
    'Ako si tog dana trenirala u menstrualnom ciklusu, čekiraj kućicu u koloni Ciklus ' +
    'pored te vežbe - ceo red će promeniti boju.' });
  blokovi.push({ tip: 'status', bg: CIKLUS_SOFT, boja: CIKLUS_BOJA, tekst: 'U ciklusu',
    opis: 'ništa ne menja u planu - samo nam omogućava da napredak pratimo u istom kontekstu' });
  blokovi.push({ tip: 'tekst', tekst:
    'Zašto ovo radimo: tvoje performanse u ciklusu i van njega pratimo kao dve odvojene ' +
    'priče, kao da pratimo dve različite osobe. Kad ti je ciklus, normalno je da si ' +
    'slabija - to nije nazadovanje i ne poredimo te sa običnim danima. Dane u ciklusu ' +
    'poredimo SAMO sa tvojim prethodnim danima u ciklusu, a sve ostale dane SAMO sa ' +
    'prethodnim danima van ciklusa. Tako napredak uvek merimo u istim uslovima. Zato je ' +
    'važno da kućicu čekiraš svaki put kad treniraš u ciklusu, a da je ne čekiraš kad nisi.' });
  blokovi.push({ tip: 'razmak' });
  }

  blokovi.push({ tip: 'odeljak', tekst: 'Merenja' });
  blokovi.push({ tip: 'tekst', tekst:
    'Težina se meri SVAKI DAN, ujutru, na prazan stomak, pre doručka.' });
  blokovi.push({ tip: 'tekst', tekst:
    'Koraci i san se takođe upisuju svaki dan.' });
  blokovi.push({ tip: 'tekst', tekst:
    'Struk i kukovi se mere JEDNOM NEDELJNO. Izaberi jedan dan u nedelji koji ti najbolje ' +
    'odgovara i trudi se da meriš baš tog dana, iz nedelje u nedelju (npr. svake nedelje ' +
    'u subotu ujutru). Ako taj dan zaboraviš, nije problem - upiši merenje bilo kog drugog ' +
    'dana te nedelje, kolone su otvorene svaki dan. Bitno je da u svakoj nedelji imaš bar ' +
    'jedno merenje. Svaka nedelja je u tabeli drugačije osenčena (svetlije / tamnije) da ih ' +
    'lakše razlikuješ.' });
  blokovi.push({ tip: 'tekst', tekst:
    'Kartica Grafikoni prikazuje sva merenja kroz vreme, i napredak po vežbi ako izabereš ' +
    'vežbu iz padajuće liste. Sve se ažurira automatski.' });
  blokovi.push({ tip: 'razmak' });

  blokovi.push({ tip: 'odeljak', tekst: 'Feedback posle treninga' });
  blokovi.push({ tip: 'tekst', tekst:
    'Na dnu svakog treninga (ispod poslednje vežbe, pre nego što počne sledeći trening) ' +
    'stoji nekoliko pitanja, kurzivom. Odgovor upisuješ pored pitanja, u istoj koloni gde ' +
    'i Napomenu. Odgovaranje je NEOBAVEZNO - upiši samo ako želiš nešto da mi javiš ' +
    'dok je sveže. Na kraju nedelje ja svakako pregledam celu nedelju (treninge, merenja ' +
    'i odgovore), a ako mi za neku vežbu, trening ili nedelju posebno kažem da nešto ' +
    'popuniš, tada to popuni.' });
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

function stranica(ime, url, folderUrl, greska, pol, vecPostojala) {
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
    (vecPostojala ? '<pre>PAŽNJA: tabela sa ovim imenom je VEĆ POSTOJALA i nije pravljena ispočetka.\n' +
      'Postojeće kartice (Uputstvo, Nedelje, Merenja) su ostale kakve su bile -\n' +
      'namerno, da se ne obriše ono što je klijent već upisao. Osveženi su samo Podaci/Grafikoni.\n\n' +
      'Ako si menjao pol ili plan: obriši staru tabelu u folderu klijenta,\n' +
      'pa klikni Napravi tabelu ponovo.</pre>' : '') +
    (pol && !vecPostojala ? '<p class="p">Napravljena je <b>' +
      (pol.musko ? 'MUŠKA tabela (bez Ciklusa)' : 'ŽENSKA tabela (sa Ciklusom)') +
      '</b>. Skripta je primila pol: „' + String(pol.primljeno || '(prazno)').replace(/</g, '&lt;') +
      '“. <span class="s">Verzija koda: ' + VERZIJA + '</span></p>' : '') +
    '<p class="p">Pošalji ovaj link klijentu - upis je moguć odmah, ' +
    'bez naloga i bez prijave:</p>' +
    '<a class="link" href="' + url + '">' + url + '</a>' +
    '<a class="b" href="' + url + '" target="_blank">Otvori tabelu</a>' +
    '<p class="s">Tabela je u tvom Drive-u, u folderu klijenta. ' +
    'Ti si vlasnik i vidiš svaku izmenu čim je upiše.<br>' +
    '<a href="' + folderUrl + '" target="_blank">Otvori folder klijenta</a></p>'
  ));
}
