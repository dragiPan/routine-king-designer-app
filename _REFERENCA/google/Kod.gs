/* ============================================================
   Routine King - pravljenje klijentske tabele u Google Sheets

   Ovaj kod ide u TVOJ Google nalog (dpxfitnes@gmail.com).
   Radi pod tvojim imenom, pa tabela nastaje u tvom Drive-u i ti je
   vlasnik. Dizajner ga samo pozove - nikakvi kljucevi se nigde ne
   prosledjuju.

   Izgled prati "Routine King Design.md" (sekcija 9.6): Inter za sve
   celije, Playfair Display za naslove, samo boje iz palete brenda.

   Postavljanje: vidi UPUTSTVO.md u istom folderu.
   ============================================================ */

/* oznaka verzije koda - vidi se na stranici posle pravljenja i na "Proveri vezu",
   da se odmah zna da li je Google objavio NAJNOVIJI kod */
var VERZIJA     = '2026-10-28b · Routine King, ponovljen trening kao (1/2), (2/2), bez dana';

/* Paleta brenda (Routine King Design.md, 4.1) - ne dodavati boje van ove liste */
var NAVY        = '#13213B';   // naslovni redovi, glavni tekst
var NAVY_LIGHT  = '#24396A';   // zaglavlja kolona
var GOLD        = '#DEAE45';   // akcenat: tanke linije, druga linija grafikona (nikad tekst na svetlom)
var GOLD_LIGHT  = '#E4CF9F';   // podnaslov na navy, oznaka reda u ciklusu
var CREAM       = '#F6F1E7';   // zadate vrednosti, naizmenicni redovi
var WHITE       = '#FFFFFF';   // celije za unos
var INK_SOFT    = '#3E4A63';   // sekundarni tekst, izracunate vrednosti
var LINE        = '#D8CFBE';   // tanke linije i ivice
var SUCCESS     = '#2F6B4F';
var WARNING     = '#9A6B1F';
var DANGER      = '#9B2F2F';

var FONT        = 'Inter';
var FONT_NASLOV = 'Playfair Display';

var KORENI_FOLDER = 'Routine King Klijenti';
/* stari naziv (pre 17.10.2026) - tabela napravljena ranije se i dalje
   pronalazi i osvezava, ne pravi se duplikat pod novim imenom */
var STARI_FOLDER  = 'DPX Klijenti';
var STARI_PREFIKS = 'DPX - ';

/* Vezbe odradjene u menstrualnom ciklusu: ceo red dobija gold-light
   pozadinu, a u grafikonu napretka linija "u ciklusu" je zlatna
   (navy je glavna mera, zlatna druga - Design.md 9.6). */
var CIKLUS_BOJA = GOLD;
var CIKLUS_SOFT = GOLD_LIGHT;

/* Kolone u nedeljnoj kartici (1-bazirano):
   1 Trening, 2 Vezba, 3 Serija, 4 Cilj ponavljanja, 5 Cilj RPE,
   6 KG, 7 Odradjeno, 8 RPE, 9 Napomena, 10 Ciklus.
   Klijentkinja popunjava 6-10 (KG..Ciklus). Kolona Status je izbacena
   17.10.2026 - pravila progresije su u dizajneru (PDF), ne u tabeli. */
var PRVA_UPIS = 6;
var ZADNJA_UPIS = 10;
var KOL_CIKLUS = 10;
var BR_KOLONA = 10;   // ukupno kolona u nedeljnoj kartici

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
    omot('<h1>Routine King veza radi</h1>' +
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
  var naziv = 'Routine King - ' + ime + ' - Trening - ' + oznaka;

  /* Routine King Klijenti / <Ime klijenta> / */
  var koren = folderPoImenu(DriveApp.getRootFolder(), KORENI_FOLDER);
  var folder = folderPoImenu(koren, ime);

  /* ako tabela za taj blok vec postoji, koristi nju (ne pravi duplikat) -
     prvo pod novim imenom, pa pod starim (DPX Klijenti / DPX - ...) */
  var postoji = folder.getFilesByName(naziv);
  var ss;
  var vecPostojala = postoji.hasNext();
  if (!vecPostojala) {
    var stara = staraTabela(ime, oznaka);
    if (stara) {
      postoji = stara.fajlovi;
      folder = stara.folder;
      naziv = stara.naziv;
      vecPostojala = true;
    }
  }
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
  if (!ss.getSheetByName('Feedback')) napraviFeedback(ss, plan);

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
  var grupe = [];             // {prvi, zadnji} po vezbi
  var treninziGranice = [];   // prvi red svakog NOVOG treninga - za debelu liniju

  redovi.push(['Trening', 'Vežba', 'Serija', 'Cilj ponavljanja', 'Cilj RPE',
               'KG', 'Odrađeno', 'RPE', 'Napomena', 'Ciklus']);

  sesijeNedelje(plan).forEach(function (sesija) {
    var t = sesija.trening;
    treninziGranice.push(redovi.length + 1);

    (t.vezbe || []).forEach(function (v) {
      var prvi = redovi.length + 1;
      (v.serije || []).forEach(function (s, k) {
        redovi.push([
          k === 0 ? sesija.oznaka : '',
          k === 0 ? (v.naziv || '') : '',
          'Serija ' + (k + 1),
          s.ponavljanja || '',
          s.rpe || '',
          '', '', '', '', ''
        ]);
      });
      var zadnji = redovi.length;
      if (zadnji >= prvi) grupe.push({ prvi: prvi, zadnji: zadnji, naziv: v.naziv });
    });
  });

  if (redovi.length < 2) redovi.push(['', '', '', '', '', '', '', '', '', '']);

  sh.getRange(1, 1, redovi.length, BR_KOLONA).setValues(redovi);

  if (!musko) grupe.forEach(function (g) {
    /* kucica "u ciklusu" - jedna po vezbi, na prvom redu grupe.
       setValue(false) POSLE insertCheckboxes() je namerno: ta celija
       je vec dobila prazan string '' iz masovnog setValues() poziva
       gore, a prazan string nije isto sto i FALSE, pa bi bez ovoga
       pocetno stanje kucice bilo neodredjeno. */
    sh.getRange(g.prvi, KOL_CIKLUS).insertCheckboxes();
    sh.getRange(g.prvi, KOL_CIKLUS).setValue(false);
  });

  stilizujNedelju(sh, redovi.length, grupe, treninziGranice, musko);
  return sh;
}

/* Sekcije nedeljne kartice idu po RASPOREDU, ne po spisku treninga:
   svaki dan treninga dobija svoju sekciju, i kad je isti trening
   zakazan vise puta (npr. "TRENING 1" u ponedeljak i cetvrtak). Takav
   trening dobija oznaku "(1/2)", "(2/2)" - bez dana, jer klijent sam
   bira kog dana trenira. Trening koji se ne
   pominje u rasporedu dobija jednu sekciju na kraju, a bez rasporeda
   (ili kad se nazivi ne poklapaju) radi kao ranije - jednom po treningu. */
function sesijeNedelje(plan) {
  var treninzi = plan.treninzi || [];
  function kljuc(x) { return String(x == null ? '' : x).trim().toLowerCase(); }

  var poNazivu = {};
  treninzi.forEach(function (t) {
    var k = kljuc(t.naziv);
    if (k && !poNazivu[k]) poNazivu[k] = t;
  });

  var zakazano = [];
  (plan.raspored || []).forEach(function (r) {
    var t = poNazivu[kljuc(r.trening)];
    if (t) zakazano.push({ trening: t, dan: String(r.dan || '').trim() });
  });

  var ukupno = {};
  zakazano.forEach(function (z) { ukupno[kljuc(z.trening.naziv)] = (ukupno[kljuc(z.trening.naziv)] || 0) + 1; });

  var redni = {};
  var sesije = zakazano.map(function (z) {
    var k = kljuc(z.trening.naziv);
    var oznaka = z.trening.naziv || '';
    if (ukupno[k] > 1) {
      redni[k] = (redni[k] || 0) + 1;
      oznaka += ' (' + redni[k] + '/' + ukupno[k] + ')';
    }
    return { trening: z.trening, oznaka: oznaka };
  });

  treninzi.forEach(function (t) {
    if (!ukupno[kljuc(t.naziv)]) sesije.push({ trening: t, oznaka: t.naziv || '' });
  });
  return sesije;
}

function stilizujNedelju(sh, brRedova, grupe, treninziGranice, musko) {
  var brDatihRedova = Math.max(1, brRedova - 1);
  fontovi(sh);

  /* zaglavlje kolona: navy-light, krem tekst (Design.md 9.6) */
  var zag = sh.getRange(1, 1, 1, BR_KOLONA);
  zag.setBackground(NAVY_LIGHT).setFontColor(CREAM).setFontWeight('bold')
     .setVerticalAlignment('middle');
  sh.setRowHeight(1, 32);
  sh.setFrozenRows(1);
  sh.setFrozenColumns(3);

  /* zadate vrednosti (Trening..Cilj RPE): krem, samo za citanje */
  sh.getRange(2, 1, brDatihRedova, 5).setBackground(CREAM).setFontColor(NAVY);
  sh.getRange(2, 3, brDatihRedova, 3).setFontColor(INK_SOFT);

  /* kolone koje klijent popunjava (KG..Ciklus): bele, sa ivicom - da se
     jasno vidi gde se pise */
  sh.getRange(2, PRVA_UPIS, brDatihRedova, ZADNJA_UPIS - PRVA_UPIS + 1)
    .setBackground(WHITE).setFontColor(NAVY)
    .setBorder(true, true, true, true, true, true, LINE,
               SpreadsheetApp.BorderStyle.SOLID);

  /* word wrap svuda: dugacki nazivi vezbi i napomene moraju da se prelome
     u svojoj celiji, a visina reda se sama prilagodi */
  if (brDatihRedova > 0) {
    sh.getRange(2, 1, brDatihRedova, BR_KOLONA)
      .setWrap(true).setVerticalAlignment('middle');
  }

  /* razdvajanje linijama: DEBELA navy linija na pocetku SVAKOG NOVOG
     treninga, tanja ali jasna linija izmedju vezbi u istom treningu. */
  var treningSet = {};
  treninziGranice.forEach(function (r) { treningSet[r] = true; });

  var svePocetne = grupe.map(function (g) { return g.prvi; })
    .sort(function (a, b) { return a - b; });

  svePocetne.forEach(function (r) {
    var debela = !!treningSet[r];
    sh.getRange(r, 1, 1, BR_KOLONA)
      .setBorder(true, null, null, null, null, null,
                 debela ? NAVY : INK_SOFT,
                 debela ? SpreadsheetApp.BorderStyle.SOLID_THICK
                        : SpreadsheetApp.BorderStyle.SOLID);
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

  var pravila = [];
  /* ceo red vezbe menja boju kad je kucica "Ciklus" cekirana */
  (musko ? [] : grupe).forEach(function (g) {
    var opsegReda = sh.getRange(g.prvi, 1, g.zadnji - g.prvi + 1, BR_KOLONA);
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
     ostaje isti, pa Podaci/formule rade identicno) */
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

/* Inter za sve celije lista (Design.md 9.6). Naslovi posle ovoga
   dobijaju Playfair Display pojedinacno. */
function fontovi(sh) {
  try {
    sh.getRange(1, 1, sh.getMaxRows(), sh.getMaxColumns())
      .setFontFamily(FONT).setFontColor(NAVY);
  } catch (err) { /* font nije kritican */ }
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

  fontovi(sh);
  sh.getRange(1, 1, redovi.length, 7).setValues(redovi);
  sh.getRange(1, 1, 1, 7).setBackground(NAVY_LIGHT).setFontColor(CREAM)
    .setFontWeight('bold').setVerticalAlignment('middle');
  sh.setRowHeight(1, 32);
  sh.setFrozenRows(1);

  sh.getRange(2, 1, brDana, 1).setNumberFormat('dd.MM.yyyy.')
    .setBackground(CREAM).setFontColor(INK_SOFT);

  /* Svih 7 dana je jednako upisivo za SVE kolone (i Struk/Kukovi) - nema
     "dana merenja" ni zakljucavanja. Klijentkinja sama bira koji dan u
     nedelji meri, a ako zaboravi moze koji drugi dan. Da se nedelje lakse
     razlikuju, blokovi od po 7 dana naizmenicno menjaju ton (bela / krem),
     uz deblju navy liniju na prvom danu svake nedelje. */
  for (var n = 0; n < Math.ceil(brDana / 7); n++) {
    var prvi = 2 + n * 7;
    var broj = Math.min(7, brDana - n * 7);
    var ton = (n % 2 === 0) ? WHITE : CREAM;
    var blok = sh.getRange(prvi, 2, broj, 6);
    blok.setBackground(ton)
      .setBorder(true, true, true, true, true, true, LINE,
                 SpreadsheetApp.BorderStyle.SOLID);
    sh.getRange(prvi, 1, 1, 7)
      .setBorder(true, null, null, null, null, null, NAVY,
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

    var vals = sh.getRange(2, 1, poslednjiRed - 1, BR_KOLONA).getValues();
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
  fontovi(sh);
  sh.setColumnWidth(1, 200);
  sh.setColumnWidth(2, 160);

  var r = 1;
  naslovLista(sh.getRange(r, 1).setValue('Merenja kroz vreme'));
  sh.setRowHeight(r, 36);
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
      .setOption('colors', [NAVY])
      .setOption('fontName', FONT)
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

  naslovLista(sh.getRange(r, 1).setValue('Napredak po vežbi'));
  sh.setRowHeight(r, 36);
  r++;

  sh.getRange(r, 1, 1, 6).merge().setWrap(true).setFontColor(INK_SOFT).setFontSize(10.5)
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
    .setBackground(WHITE).setFontWeight('bold').setFontColor(NAVY)
    .setBorder(true, true, true, true, null, null, LINE, SpreadsheetApp.BorderStyle.SOLID);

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
  if (!musko) sh.getRange(r, 3).setValue('U ciklusu').setFontWeight('bold')
    .setBackground(CIKLUS_SOFT).setFontColor(NAVY);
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
    .setOption('colors', musko ? [NAVY] : [NAVY, CIKLUS_BOJA])
    .setOption('fontName', FONT)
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
    sh.getRange(r, 1, 1, 6).merge().setWrap(true).setFontColor(INK_SOFT).setFontSize(10)
      .setValue('Ako za izabranu vežbu Ciklus nikad nije obeležen, zlatna linija ostaje ' +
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
  fontovi(sh);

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
    { tip: 'naslov', tekst: '👑 Routine King', pod: 'Kako se popunjava ova tabela' }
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

  if (!musko) {   /* kolona Ciklus postoji samo kod zena */
  blokovi.push({ tip: 'odeljak', tekst: 'Kolona Ciklus' });
  blokovi.push({ tip: 'tekst', tekst:
    'Ako si tog dana trenirala u menstrualnom ciklusu, čekiraj kućicu u koloni Ciklus ' +
    'pored te vežbe - ceo red će promeniti boju.' });
  blokovi.push({ tip: 'status', bg: CIKLUS_SOFT, boja: NAVY, ivica: GOLD, tekst: 'U ciklusu',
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

  blokovi.push({ tip: 'odeljak', tekst: 'Feedback' });
  blokovi.push({ tip: 'tekst', tekst:
    'Kartica Feedback je odmah posle ovog uputstva, pre nedelja. Pitanja su o treningu ' +
    '(kako si se ' + g('osećao', 'osećala') + ', bolovi, uživanje), o ishrani (obroci, šta ti se ' +
    'svidelo, šta bi ' + g('voleo', 'volela') + ' da ubacim) i o mom radu sa tobom.' });
  blokovi.push({ tip: 'tekst', tekst:
    'Svako pitanje ima jedno polje za odgovor. Kad imaš nešto novo, obriši stari odgovor ' +
    'i upiši najnoviji - ne treba da čuvaš odgovore iz prethodnih nedelja. Najbolje je da ' +
    'ga osvežiš do kraja nedelje. Pohvale i konstruktivne kritike su podjednako dobrodošle.' });
  blokovi.push({ tip: 'tekst', tekst:
    'Sva pitanja su NEOBAVEZNA: piši kratko i samo ono što želiš. Ako ti za neko pitanje ' +
    'posebno kažem da ga popuniš, tada je to obavezno.' });
  blokovi.push({ tip: 'tekst', tekst:
    'Svake nedelje pregledam odgovore, treninge i merenja i po njima menjam plan ili program, ' +
    'ako to već nismo dogovorili preko poruka.' });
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
      .setBackground(NAVY).setVerticalAlignment('middle');
    naslovLista(sh.getRange(r, 1).setValue(b.tekst), CREAM, 22);
    sh.setRowHeight(r, 52);
    r++;
    sh.getRange(r, 1, 1, SIRINA).merge()
      .setBackground(NAVY).setFontColor(GOLD_LIGHT)
      .setFontSize(11).setVerticalAlignment('middle');
    sh.getRange(r, 1).setValue(b.pod || '');
    sh.setRowHeight(r, 28);
    /* tanka zlatna linija ispod banera */
    sh.getRange(r, 1, 1, SIRINA)
      .setBorder(null, null, true, null, null, null, GOLD, SpreadsheetApp.BorderStyle.SOLID_MEDIUM);
    return r + 2;   // +1 red + razmak posle banera
  }

  if (b.tip === 'ime') {
    sh.getRange(r, 1, 1, SIRINA).merge().setFontWeight('bold').setFontSize(12).setFontColor(NAVY);
    sh.getRange(r, 1).setValue(b.tekst);
    return r + 1;
  }

  if (b.tip === 'odeljak') {
    sh.getRange(r, 1).setBackground(GOLD);
    sh.getRange(r, 2, 1, SIRINA - 1).merge()
      .setFontWeight('bold').setFontColor(NAVY).setFontSize(12.5);
    sh.getRange(r, 2).setValue(b.tekst);
    sh.setRowHeight(r, 26);
    return r + 1;
  }

  if (b.tip === 'tekst') {
    sh.getRange(r, 2, 1, SIRINA - 1).merge()
      .setWrap(true).setFontColor(NAVY).setFontWeight(b.bold ? 'bold' : 'normal');
    sh.getRange(r, 2).setValue(b.tekst);
    return r + 1;
  }

  if (b.tip === 'tabela') {
    sh.getRange(r, 2).setBackground(NAVY_LIGHT).setFontColor(CREAM).setFontWeight('bold')
      .setValue(b.naslov[0]);
    sh.getRange(r, 3).setBackground(NAVY_LIGHT).setFontColor(CREAM).setFontWeight('bold')
      .setValue(b.naslov[1]);
    sh.setRowHeight(r, 26);
    r++;
    b.redovi.forEach(function (red, i) {
      sh.getRange(r, 2).setValue(red[0]).setFontWeight('bold').setHorizontalAlignment('center');
      sh.getRange(r, 3).setValue(red[1]).setWrap(true);
      sh.getRange(r, 2, 1, 2)
        .setBackground(i % 2 === 0 ? WHITE : CREAM).setFontColor(NAVY)
        .setBorder(null, null, true, null, null, null, LINE, SpreadsheetApp.BorderStyle.SOLID);
      r++;
    });
    return r;
  }

  if (b.tip === 'status') {
    var boja = b.boja || NAVY;
    sh.getRange(r, 2).setValue(b.tekst)
      .setBackground(b.bg || WHITE).setFontColor(boja).setFontWeight('bold')
      .setHorizontalAlignment('center')
      .setBorder(true, true, true, true, null, null, b.ivica || boja, SpreadsheetApp.BorderStyle.SOLID);
    sh.getRange(r, 3).setValue(b.opis).setWrap(true).setVerticalAlignment('middle').setFontColor(NAVY);
    sh.setRowHeight(r, 28);
    return r + 1;
  }

  /* razmak */
  sh.setRowHeight(r, 10);
  return r + 1;
}

/* Naslov lista: Playfair Display (Design.md 9.6), podrazumevano navy. */
function naslovLista(opseg, boja, velicina) {
  opseg.setFontSize(velicina || 18).setFontWeight('bold').setFontColor(boja || NAVY);
  try { opseg.setFontFamily(FONT_NASLOV); } catch (err) { /* font nije kritican */ }
  return opseg;
}

/* ============================================================
   FEEDBACK (17.10.2026)
   Jedna kartica odmah posle Uputstva, umesto pitanja ispod svakog
   treninga. Red = pitanje, pored njega JEDNO polje za odgovor (nema
   kolone po nedelji): klijent prepise stari odgovor najnovijim. Sva
   pitanja su neobavezna (osim kad trener posebno kaze). Trener svake
   nedelje pregleda i po potrebi menja plan.

   Sadrzaj je odvojen od izgleda kao i kod Uputstva: za izmenu
   fiksnih pitanja menja se SAMO sadrzajFeedbacka(). Pitanja koja
   trener doda po treningu u dizajneru idu ispod (dodatnaPitanja). Pitanje sa
   obavezno: true dobija oznaku "(obavezno)" i podebljan tekst.
   ============================================================ */

function sadrzajFeedbacka(musko) {
  function g(m, z) { return musko ? m : z; }
  return [
    { grupa: 'Trening', pitanja: [
      { tekst: 'Kako si se ' + g('osećao', 'osećala') + ' na treninzima? (energija, snaga, motivacija)' },
      { tekst: 'Da li si ' + g('imao', 'imala') + ' bolove ili neprijatnost? Gde i pri kojoj vežbi?' },
      { tekst: 'Koliko si ' + g('uživao', 'uživala') + ' u treninzima (1 do 10) i zašto?' },
      { tekst: 'Koja vežba ti je bila najbolja, a koja najteža ili nejasna?' }
    ] },
    { grupa: 'Ishrana', pitanja: [
      { tekst: 'Da li imaš napomenu o nekom obroku posebno? (koji obrok i šta)' },
      { tekst: 'Šta ti se najviše svidelo kod plana ishrane?' },
      { tekst: 'Šta ti se nije svidelo ili ti je bilo teško da ispoštuješ?' },
      { tekst: 'Da li želiš da nešto ubacim? (namirnica, jelo, obrok)' },
      { tekst: 'Kako su ti bili glad, sitost i varenje tokom dana?' }
    ] },
    { grupa: 'Saradnja i utisci', pitanja: [
      { tekst: 'Napomene treneru (šta treba da znam pre sledeće nedelje)' },
      { tekst: 'Pohvale: šta ti se sviđa u mom pristupu i načinu rada?' },
      { tekst: 'Konstruktivna kritika: šta bih mogao da radim bolje?' },
      { tekst: 'Dodatni komentari i utisci' }
    ] }
  ];
}

/* Pitanja koja trener doda u dizajneru (treninzi[].feedback) - nadovezuju
   se ISPOD fiksnih, jedna grupa po treningu koji ih ima. Prazna i ponovljena
   pitanja se preskacu. */
function dodatnaPitanja(plan) {
  var vidjeno = {};
  var grupe = [];
  (plan.treninzi || []).forEach(function (t, i) {
    var pitanja = [];
    (t.feedback || []).forEach(function (f) {
      var tekst = String(f == null ? '' : f).trim();
      if (!tekst || vidjeno[tekst]) return;
      vidjeno[tekst] = true;
      pitanja.push({ tekst: tekst });
    });
    if (pitanja.length) {
      var naziv = String(t.naziv || '').trim() || ('Trening ' + (i + 1));
      grupe.push({ grupa: naziv + ' - pitanja za tvoj plan', pitanja: pitanja });
    }
  });
  return grupe;
}

function napraviFeedback(ss, plan) {
  var musko = jeMusko(plan);

  /* odmah posle Uputstva, pre svih nedelja */
  var sh = ss.insertSheet('Feedback', ss.getSheetByName('Uputstvo') ? 1 : 0);
  sh.setHiddenGridlines(true);
  fontovi(sh);

  sh.setColumnWidth(1, 10);
  sh.setColumnWidth(2, 340);
  sh.setColumnWidth(3, 520);

  /* naslov (navy) i podnaslov */
  sh.getRange(1, 1, 1, 3).merge().setBackground(NAVY).setVerticalAlignment('middle');
  naslovLista(sh.getRange(1, 1).setValue('Feedback'), CREAM, 22);
  sh.setRowHeight(1, 52);
  sh.getRange(2, 1, 1, 3).merge().setBackground(NAVY).setFontColor(GOLD_LIGHT)
    .setFontSize(10.5).setWrap(true).setVerticalAlignment('middle');
  sh.getRange(2, 1).setValue(
    'Kad imaš nešto novo, obriši stari odgovor i upiši najnoviji. Najbolje do kraja nedelje. ' +
    'Sva pitanja su neobavezna, osim ako ti posebno kažem da nešto popuniš.');
  sh.setRowHeight(2, 44);
  sh.getRange(2, 1, 1, 3)
    .setBorder(null, null, true, null, null, null, GOLD, SpreadsheetApp.BorderStyle.SOLID_MEDIUM);

  var r = 4;
  var upis = [];   // polja za odgovore - ostaju otkljucana
  sadrzajFeedbacka(musko).concat(dodatnaPitanja(plan)).forEach(function (grupa) {
    /* zaglavlje grupe: navy-light traka, krem tekst; zlatni akcenat levo */
    sh.getRange(r, 1).setBackground(GOLD);
    sh.getRange(r, 2, 1, 2).merge().setBackground(NAVY_LIGHT).setFontColor(CREAM)
      .setFontWeight('bold').setFontSize(12).setVerticalAlignment('middle');
    sh.getRange(r, 2).setValue(grupa.grupa);
    sh.setRowHeight(r, 30);
    r++;

    var prvi = r;
    grupa.pitanja.forEach(function (p) {
      sh.getRange(r, 2).setValue(p.tekst + (p.obavezno ? ' (obavezno)' : ''))
        .setFontWeight(p.obavezno ? 'bold' : 'normal');
      sh.setRowHeight(r, 56);
      r++;
    });
    var br = r - prvi;
    sh.getRange(prvi, 2, br, 1).setBackground(CREAM).setFontColor(NAVY)
      .setWrap(true).setVerticalAlignment('top');
    var odgovori = sh.getRange(prvi, 3, br, 1);
    odgovori.setBackground(WHITE).setFontColor(NAVY).setWrap(true).setVerticalAlignment('top')
      .setBorder(true, true, true, true, true, true, LINE, SpreadsheetApp.BorderStyle.SOLID);
    upis.push(odgovori);
    r++;   // razmak izmedju grupa
  });

  /* upozorenje ako dira pitanja (ne blokira, samo pita) */
  try {
    var z = sh.protect().setDescription('Pitanja - ne menjati');
    z.setUnprotectedRanges(upis);
    z.setWarningOnly(true);
  } catch (err) { /* ako naloga nema prava, preskoci */ }

  return sh;
}

/* ============================================================
   POMOCNE
   ============================================================ */

function folderPoImenu(roditelj, ime) {
  var it = roditelj.getFoldersByName(ime);
  return it.hasNext() ? it.next() : roditelj.createFolder(ime);
}

/* Tabela napravljena pre preimenovanja (DPX Klijenti / <ime> / DPX - ...).
   Samo trazi, nikad ne pravi foldere pod starim imenom. */
function staraTabela(ime, oznaka) {
  var k = DriveApp.getRootFolder().getFoldersByName(STARI_FOLDER);
  if (!k.hasNext()) return null;
  var f = k.next().getFoldersByName(ime);
  if (!f.hasNext()) return null;
  var folder = f.next();
  var naziv = STARI_PREFIKS + ime + ' - Trening - ' + oznaka;
  var fajlovi = folder.getFilesByName(naziv);
  return fajlovi.hasNext() ? { folder: folder, naziv: naziv, fajlovi: fajlovi } : null;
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

/* kanonska kruna (Routine King Design.md 2.1) - doslovno, bez izmena */
var KRUNA_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 91.41 91.09" fill="currentColor" aria-hidden="true">' +
  '<path d="M91.41 91.09L91.41 73.91L0 73.91L0 91.09L91.41 91.09Z"/>' +
  '<path d="M59.68 66.03L74.24 66.03L91.41 66.03C91.41 23.13 91.41 16.97 91.41 0L72.74 18.66C72.85 18.82 72.94 18.96 73.05 19.12C77.59 24.08 80.64 30.16 81.86 36.73C82.52 40.35 81.55 44.07 79.2 46.9C76.84 49.73 73.35 51.38 69.68 51.38L69.67 51.38C65.2 51.38 61.27 48.42 60.03 44.13C58.79 39.84 60.54 35.25 64.32 32.86C65.48 32.13 66.73 31.51 68.05 31.03L45.7 11.66L23.35 31.03C24.67 31.51 25.92 32.13 27.08 32.86C30.86 35.25 32.61 39.84 31.37 44.13C30.13 48.42 26.2 51.38 21.73 51.38L21.72 51.38C18.05 51.38 14.56 49.73 12.2 46.9C9.85 44.07 8.88 40.35 9.55 36.73C10.76 30.16 13.81 24.08 18.35 19.12C18.46 18.96 18.55 18.82 18.66 18.66L0 0C0 16.97 0 23.13 0 66.03L17.16 66.03L31.73 66.03L59.68 66.03Z"/>' +
  '</svg>';

function omot(telo) {
  return '<!doctype html><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1">' +
    '<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@800&family=Inter:wght@400;500&display=swap" rel="stylesheet">' +
    '<style>' +
    'body{font-family:Inter,"Helvetica Neue",Arial,sans-serif;margin:0;padding:48px 16px;' +
    'background:' + CREAM + ';color:' + NAVY + ';}' +
    '.top{max-width:640px;margin:0 auto;background:' + NAVY + ';border-radius:12px 12px 0 0;' +
    'padding:24px 32px;text-align:center;color:' + GOLD + ';}' +
    '.top svg{width:40px;height:auto;display:block;margin:0 auto;}' +
    '.k{max-width:640px;margin:0 auto;background:' + WHITE + ';border:1px solid ' + LINE + ';' +
    'border-top:0;border-radius:0 0 12px 12px;padding:32px;box-sizing:border-box;}' +
    'h1{margin:0 0 8px;font-family:"Playfair Display",Georgia,serif;font-weight:800;font-size:28px;color:' + NAVY + ';}' +
    'b{font-weight:500;}' +
    '.p{font-size:15px;line-height:1.6;color:' + INK_SOFT + ';}' +
    '.link{display:block;margin:18px 0;padding:12px 16px;background:' + CREAM + ';' +
    'border:1px solid ' + LINE + ';border-radius:8px;word-break:break-all;' +
    'font-size:13px;color:' + NAVY_LIGHT + ';text-decoration:none;font-weight:500;}' +
    '.b{display:inline-block;margin-top:8px;background:' + NAVY + ';color:' + CREAM + ';' +
    'padding:12px 24px;border-radius:8px;text-decoration:none;font-size:15px;font-weight:500;}' +
    '.s{font-size:13px;color:' + INK_SOFT + ';margin-top:20px;line-height:1.6;}' +
    '.s a{color:' + NAVY_LIGHT + ';}' +
    'pre{background:' + CREAM + ';border:1px solid ' + DANGER + ';border-radius:8px;padding:12px;' +
    'font-size:12px;white-space:pre-wrap;color:' + DANGER + ';}' +
    '</style><div class="top">' + KRUNA_SVG + '</div><div class="k">' + telo + '</div>';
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
