/* ============================================================
   PRIKAZ / UREDJIVANJE  (trening)
   Dokument JESTE uredjivac - ono sto vidis je tacno ono sto se stampa.

   KG i Odradjeno se vise ne kucaju ovde - klijentkinja ih upisuje
   uzivo u Google tabeli (vidi _REFERENCA/google/Kod.gs). Trenerski
   kalkulator progresije je odvojen (dugme "progresija") i ne stampa se.
   ============================================================ */

window.UI = (function () {

  var root, plan;

  /* ---------- pomocne ---------- */

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function fmt(x) {
    var v = WS.n(x);
    return (Math.round(v * 10) / 10).toString().replace(/\.0$/, '');
  }

  /* Svako polje nosi uz sebe i "ogledalo" - običan tekst koji se vidi
     samo pri štampi. Razlog: <input> ne prelama tekst, a <textarea>
     ima visinu izračunatu na širini ekrana, pa bi na papiru (koji je
     uži) duži tekst bio odsečen. Ogledalo je čist tekst i uvek se
     prelomi kako treba. Održava se u main.js pri svakom kucanju. */
  function ogledalo(val, cls) {
    return '<span class="fp' + (cls ? ' ' + cls : '') + '">' + esc(val) + '</span>';
  }

  function inp(path, val, opts) {
    opts = opts || {};
    return '<span class="fw">' +
      '<input class="f' + (opts.cls ? ' ' + opts.cls : '') + '" type="text"' +
        ' data-bind="' + path + '"' +
        (opts.num ? ' data-type="num"' : '') +
        ' value="' + esc(val) + '"' +
        ' placeholder="' + esc(opts.ph || '') + '">' +
      ogledalo(val, opts.cls) +
    '</span>';
  }

  function ta(path, val, opts) {
    opts = opts || {};
    return '<span class="fw">' +
      '<textarea class="f' + (opts.cls ? ' ' + opts.cls : '') + '" rows="1"' +
        ' data-bind="' + path + '"' +
        ' placeholder="' + esc(opts.ph || '') + '">' + esc(val) + '</textarea>' +
      ogledalo(val, opts.cls) +
    '</span>';
  }

  /* Link ka snimku izvedbe. Samo http(s) - nista drugo ne sme da postane
     href (javascript: i slicno). Bez protokola dopisuje https://. */
  function bezbedanLink(s) {
    s = String(s == null ? '' : s).trim();
    if (!s) return '';
    if (!/^[a-z][a-z0-9+.-]*:/i.test(s)) s = 'https://' + s;
    return /^https?:\/\//i.test(s) ? s : '';
  }

  /* Polje za link: na ekranu je input, na papiru "ogledalo" je pravi
     <a href> - Chromium ga u PDF-u pretvara u klikabilan link. */
  function linkPolje(path, val) {
    var u = bezbedanLink(val);
    return '<span class="fw">' +
      '<input class="f" type="text" data-bind="' + path + '"' +
        ' value="' + esc(val) + '"' +
        ' placeholder="npr. https://youtu.be/…  (u PDF-u postaje klikabilan link)">' +
      '<a class="fp vid"' + (u ? ' href="' + esc(u) + '"' : '') + '>' +
        (u ? '▶ Pogledaj izvedbu (YouTube)' : '') + '</a>' +
    '</span>';
  }

  function btn(act, label, opts) {
    opts = opts || {};
    return '<button class="mini' + (opts.cls ? ' ' + opts.cls : '') + '"' +
      ' data-act="' + act + '"' + (opts.data || '') +
      ' title="' + esc(opts.title || label) + '">' + esc(label) + '</button>';
  }

  function d(i, j, k) {
    var s = ' data-i="' + i + '"';
    if (j !== undefined) s += ' data-j="' + j + '"';
    if (k !== undefined) s += ' data-k="' + k + '"';
    return s;
  }

  /* Neobavezan red: na ekranu se uvek vidi (da moze da se popuni),
     a u PDF-u se sakriva ako je prazan - inace klijent dobija
     prazne "Napomena trenera" redove kroz ceo dokument. */
  function opt(val) {
    return String(val == null ? '' : val).trim() ? '' : ' class="opt"';
  }

  /* ============================================================
     ZAGLAVLJE + KLIJENT
     ============================================================ */

  /* Datum se dopisuje samo ako postoji - bez ovoga u zaglavlju
     PDF-a stoji crta umesto datuma, sto izgleda kao greska. */
  /* Kanonska kruna (Routine King Design.md 2.1) - putanje doslovno, boja
     dolazi iz CSS svojstva color (fill="currentColor"). */
  var KRUNA = '<svg class="kruna" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 91.41 91.09" ' +
    'fill="currentColor" aria-hidden="true">' +
    '<path d="M91.41 91.09L91.41 73.91L0 73.91L0 91.09L91.41 91.09Z"/><path d="M59.68 66.03L74.24 66.03L91.41 66.03C91.41 23.13 91.41 16.97 91.41 0L72.74 18.66C72.85 18.82 72.94 18.96 73.05 19.12C77.59 24.08 80.64 30.16 81.86 36.73C82.52 40.35 81.55 44.07 79.2 46.9C76.84 49.73 73.35 51.38 69.68 51.38L69.67 51.38C65.2 51.38 61.27 48.42 60.03 44.13C58.79 39.84 60.54 35.25 64.32 32.86C65.48 32.13 66.73 31.51 68.05 31.03L45.7 11.66L23.35 31.03C24.67 31.51 25.92 32.13 27.08 32.86C30.86 35.25 32.61 39.84 31.37 44.13C30.13 48.42 26.2 51.38 21.73 51.38L21.72 51.38C18.05 51.38 14.56 49.73 12.2 46.9C9.85 44.07 8.88 40.35 9.55 36.73C10.76 30.16 13.81 24.08 18.35 19.12C18.46 18.96 18.55 18.82 18.66 18.66L0 0C0 16.97 0 23.13 0 66.03L17.16 66.03L31.73 66.03L59.68 66.03Z"/></svg>';

  /* Navy zaglavlje: zlatna kruna levo, pa naslov plana velikim slovima
     (Inter). Ime klijenta i datum su u "Podaci o klijentu" i podnozju. */
  function zaglavlje() {
    return '' +
      '<header class="doc-hero">' + KRUNA +
        '<h1 class="doc-title">Plan treninga</h1>' +
      '</header>';
  }

  function sekcijaKlijent() {
    var k = plan.klijent;
    return '' +
      '<h2 class="sec">Podaci o klijentu</h2>' +
      '<dl class="kv">' +
        '<dt>Ime i prezime</dt><dd>' + inp('klijent.ime', k.ime, { ph: 'Ime i prezime' }) + '</dd>' +
        '<dt>Datum plana</dt><dd>' + inp('klijent.datum', k.datum, { ph: 'dd.mm.gggg' }) + '</dd>' +
        '<dt>Pol / godine</dt><dd>' + inp('klijent.polGodine', k.polGodine, { ph: 'Ž / 28  ili  M / 30' }) + '</dd>' +
        '<dt>Visina / težina</dt><dd>' + inp('klijent.visinaTezina', k.visinaTezina, { ph: '168 cm / 64 kg' }) + '</dd>' +
        '<dt>Cilj</dt><dd>' + ta('klijent.cilj', k.cilj, { ph: 'Rekompozicija / snaga / hipertrofija…' }) + '</dd>' +
        '<dt>Trenažni staž</dt><dd>' + ta('klijent.staz', k.staz, { ph: 'npr. 6 meseci sa pauzama' }) + '</dd>' +
        '<dt>Napomene (povrede, ograničenja)</dt><dd>' +
          ta('klijent.napomene', k.napomene, { ph: 'POVREDE: … OGRANIČENJA: …' }) + '</dd>' +
      '</dl>';
  }

  function sekcijaParametri() {
    var p = plan.parametri;
    return '' +
      '<h2 class="sec">Parametri programa</h2>' +
      '<table class="t"><thead><tr>' +
        '<th>Split</th><th>Frekvencija</th><th>Model progresije</th>' +
        '<th>Trajanje bloka</th><th>Trajanje treninga</th><th>Kardio</th>' +
      '</tr></thead><tbody><tr>' +
        '<td>' + inp('parametri.split', p.split) + '</td>' +
        '<td>' + inp('parametri.frekvencija', p.frekvencija) + '</td>' +
        '<td>' + inp('parametri.model', p.model) + '</td>' +
        '<td>' + inp('parametri.trajanjeBloka', p.trajanjeBloka) + '</td>' +
        '<td>' + inp('parametri.trajanjeTreninga', p.trajanjeTreninga) + '</td>' +
        '<td>' + ta('parametri.kardio', p.kardio, { ph: 'npr. 2x 30 min hodanje' }) + '</td>' +
      '</tr></tbody></table>' +
      (p.napomena || true
        ? '<div class="note"><span class="lbl">Napomena uz program</span>' +
          ta('parametri.napomena', p.napomena, { ph: 'Dodatna napomena uz ceo program…' }) + '</div>'
        : '');
  }

  /* ============================================================
     RASPORED NEDELJE
     ============================================================ */

  function sekcijaRaspored() {
    var h = '' +
      '<h2 class="sec">Raspored nedelje' +
        '<span class="h-actions">' + btn('dodaj-dan', '+ dan', { cls: 'add' }) + '</span>' +
      '</h2>' +
      '<table class="t"><thead><tr>' +
        '<th style="width:16%">Dan</th><th style="width:20%">Trening</th>' +
        '<th style="width:34%">Fokus</th><th>Napomena</th><th class="rowtools"></th>' +
      '</tr></thead><tbody>';

    plan.raspored.forEach(function (r, i) {
      var odmor = /odmor/i.test(r.trening || '');
      h += '<tr' + (odmor ? ' class="dim"' : '') + '>' +
        '<td>' + inp('raspored.' + i + '.dan', r.dan, { cls: 'b' }) + '</td>' +
        '<td>' + inp('raspored.' + i + '.trening', r.trening, { ph: 'TRENING 1 / Odmor' }) + '</td>' +
        '<td>' + ta('raspored.' + i + '.fokus', r.fokus) + '</td>' +
        '<td>' + ta('raspored.' + i + '.napomena', r.napomena) + '</td>' +
        '<td class="rowtools">' +
          btn('gore-dan', '↑', { data: d(i) }) +
          btn('dole-dan', '↓', { data: d(i) }) +
          btn('obrisi-dan', '×', { cls: 'danger', data: d(i) }) +
        '</td>' +
      '</tr>';
    });

    h += '</tbody></table>';
    return h;
  }

  /* ============================================================
     NEDELJNI VOLUMEN  -  racuna se iz vezbi, ne kuca se rukom
     ============================================================ */

  function tabelaVolumena() {
    var v = WS.volumen(plan);
    var h = '<thead><tr><th>Mišićna grupa</th>';
    plan.treninzi.forEach(function (t) {
      h += '<th class="num">' + esc(t.naziv) + '</th>';
    });
    h += '<th class="num">Nedeljno</th></tr></thead><tbody>';

    v.redovi.forEach(function (r) {
      h += '<tr><td>' + esc(r.grupa) + '</td>';
      r.poTreningu.forEach(function (x) {
        h += '<td class="num' + (x ? '' : ' dim') + '">' + (x ? fmt(x) : '–') + '</td>';
      });
      h += '<td class="num b">' + fmt(r.ukupno) + '</td></tr>';
    });

    h += '<tr class="total"><td>Ukupno radnih serija</td>';
    v.radnePoTreningu.forEach(function (x) { h += '<td class="num">' + x + '</td>'; });
    h += '<td class="num">' + v.radneUkupno + '</td></tr>';
    h += '</tbody>';
    return h;
  }

  function sekcijaVolumen() {
    return '' +
      '<h2 class="sec">Nedeljni volumen po mišićnoj grupi</h2>' +
      '<table class="t vol" data-calc="volumen">' + tabelaVolumena() + '</table>' +
      '<p class="fine">Tabela se računa automatski iz vežbi i serija u planu. ' +
      'Vežba može da puni dve grupe (npr. rumunsko mrtvo dizanje: gluteus pun udeo, ' +
      'zadnja loža pola).</p>';
  }

  /* ============================================================
     ZAGREVANJE
     ============================================================ */

  function sekcijaZagrevanje() {
    var h = '<h2 class="sec">Zagrevanje (pre svakog treninga)' +
      '<span class="h-actions">' + btn('dodaj-zagrevanje', '+ korak', { cls: 'add' }) + '</span></h2>';
    h += '<div class="steps">';
    plan.zagrevanje.forEach(function (t, i) {
      h += '<div class="step">' +
        '<div class="n">' + (i + 1) + '</div>' +
        '<div class="txt">' + ta('zagrevanje.' + i, t, { ph: 'Opis koraka zagrevanja…' }) + '</div>' +
        '<div class="tools">' +
          btn('gore-zagrevanje', '↑', { data: d(i) }) +
          btn('dole-zagrevanje', '↓', { data: d(i) }) +
          btn('obrisi-zagrevanje', '×', { cls: 'danger', data: d(i) }) +
        '</div></div>';
    });
    h += '</div>';
    return h;
  }

  /* ============================================================
     TRENING
     ============================================================ */

  function sekcijaTrening(t, i) {
    var h = '<section class="card meal pb" data-trening="' + i + '">';

    h += '<div class="card-head">' +
      '<div class="grow"><h3 class="blk">' +
        ta('treninzi.' + i + '.naziv', t.naziv, { cls: 'big' }) +
      '</h3></div>' +
      '<div class="tools">' +
        btn('dodaj-vezbu', '+ vežba', { cls: 'add', data: d(i) }) +
        btn('iz-biblioteke', 'iz biblioteke', { data: d(i) }) +
        btn('alati-trening', 'deload / devolume', { title: 'Deload i devolume za ovaj trening', data: d(i) }) +
        btn('stampaj-trening', 'Ovaj trening (PDF)', { title: 'Odštampaj samo ovaj trening', data: d(i) }) +
        btn('gore-trening', '↑', { data: d(i) }) +
        btn('dole-trening', '↓', { data: d(i) }) +
        btn('obrisi-trening', '×', { cls: 'danger', data: d(i) }) +
      '</div></div>';

    h += '<dl class="kv tight">' +
      '<dt>Fokus</dt><dd>' + ta('treninzi.' + i + '.fokus', t.fokus, { ph: 'npr. Full Body A' }) + '</dd>' +
      '<dt>Dan</dt><dd>' + inp('treninzi.' + i + '.dan', t.dan, { ph: 'Ponedeljak' }) + '</dd>' +
    '</dl>';

    if (t.deload) {
      h += '<div class="note" style="background:var(--warn-soft);border-color:var(--warn)">' +
        '<span class="lbl" style="color:var(--warn)">Deload nedelja</span>' +
        'Manje serija i lakša kilaža. Cilj je oporavak, ne rekord - ' +
        'ne teraj do otkaza ni na jednoj seriji.</div>';
    }

    /* --- pregled vezbi --- */
    h += '<h2 class="sec">Pregled treninga</h2>';
    h += '<table class="t"><thead><tr>' +
      '<th style="width:34%">Vežba</th><th class="num">Serije</th>' +
      '<th>Ponavljanja</th><th>RPE</th><th>Pauza</th><th>Napomena</th>' +
    '</tr></thead><tbody>';
    t.vezbe.forEach(function (v) {
      var s0 = v.serije[0] || {};
      var rpe = v.serije.map(function (s) { return s.rpe; })
                        .filter(function (x, k, a) { return a.indexOf(x) === k; }).join('/');
      h += '<tr>' +
        '<td>' + esc(v.naziv) + '</td>' +
        '<td class="num">' + v.serije.length + '</td>' +
        '<td>' + esc(s0.ponavljanja || '') + '</td>' +
        '<td>' + esc(rpe) + '</td>' +
        '<td>' + esc(v.pauza) + '</td>' +
        '<td>' + esc(v.komentar) + '</td>' +
      '</tr>';
    });
    h += '<tr class="total"><td>Ukupno radnih serija</td>' +
      '<td class="num" data-calc="serije:' + i + '">' + WS.serijaUTreningu(t) + '</td>' +
      '<td colspan="4"></td></tr>';
    h += '</tbody></table>';

    t.vezbe.forEach(function (v, j) { h += vezbaBlok(v, i, j); });

    /* --- feedback ---
       Ova sekcija se ne stampa (klasa no-print). Pitanja odavde se u
       Google tabeli dodaju ispod fiksnih pitanja na kartici Feedback
       (jedna grupa po treningu). */
    h += '<div class="no-print">';
    h += '<h2 class="sec" style="margin-top:16px">Feedback posle treninga' +
      '<span class="h-actions">' + btn('dodaj-feedback', '+ pitanje', { cls: 'add', data: d(i) }) +
      '</span></h2>';
    h += '<p class="fine">Samo za tebe: ova sekcija se <b>ne štampa</b> u PDF-u. Kartica ' +
      'Feedback u Google tabeli već ima fiksna pitanja (trening, ishrana, saradnja); ' +
      'pitanja odavde se <b>dodaju ispod njih</b>, kao grupa za ovaj trening, i klijent ' +
      'na njih neobavezno odgovara (upisuje najnoviji odgovor). Ovde stavi samo ono što je specifično ' +
      'za ovog klijenta; sve što ovde stoji ide u tabelu pri „Napravi tabelu".</p>';
    h += '<table class="t"><tbody>';
    t.feedback.forEach(function (f, j) {
      h += '<tr>' +
        '<td style="width:90%">' + ta('treninzi.' + i + '.feedback.' + j, f) + '</td>' +
        '<td class="rowtools">' + btn('obrisi-feedback', '×', { cls: 'danger', data: d(i, j) }) + '</td>' +
      '</tr>';
    });
    h += '</tbody></table>';
    h += '</div>';

    h += '</section>';
    return h;
  }

  /* ---------- jedna vezba ---------- */

  function vezbaBlok(v, i, j) {
    var base = 'treninzi.' + i + '.vezbe.' + j;
    var h = '<div class="variant">';

    h += '<div class="v-head">' +
      '<span class="v-num">' + (j + 1) + '</span>' +
      '<div class="grow">' + ta(base + '.naziv', v.naziv, { cls: 'b', ph: 'Naziv vežbe' }) + '</div>' +
      '<div class="tools">' +
        btn('grupe', 'grupe', { title: 'Koje mišićne grupe puni ova vežba', data: d(i, j) }) +
        btn('u-biblioteku', '↓ sačuvaj', { title: 'Sačuvaj vežbu u biblioteku', data: d(i, j) }) +
        btn('kopiraj-vezbu', '⧉', { title: 'Dupliraj', data: d(i, j) }) +
        btn('gore-vezbu', '↑', { data: d(i, j) }) +
        btn('dole-vezbu', '↓', { data: d(i, j) }) +
        btn('obrisi-vezbu', '×', { cls: 'danger', data: d(i, j) }) +
      '</div></div>';

    h += '<div class="v-body">';

    /* --- serije ---
       KG i Odradjeno se vise ne kucaju ovde - to sada zivi u Google
       tabeli za klijenta (uzivo, kolona se sama racuna). Ovaj PDF je
       fiksan dokument, nema smisla da se popunjava rukom naknadno. */
    h += '<table class="t"><thead><tr>' +
      '<th style="width:18%">Serija</th><th style="width:22%">Ponavljanja</th>' +
      '<th style="width:14%">RPE</th>' +
      '<th>Napomena</th><th class="rowtools"></th>' +
    '</tr></thead><tbody>';

    v.serije.forEach(function (s, k) {
      var sb = base + '.serije.' + k;
      h += '<tr>' +
        '<td class="b">Serija ' + (k + 1) + '</td>' +
        '<td>' + inp(sb + '.ponavljanja', s.ponavljanja, { ph: '8-12' }) + '</td>' +
        '<td>' + inp(sb + '.rpe', s.rpe, { ph: '8' }) + '</td>' +
        '<td>' + ta(sb + '.napomena', s.napomena) + '</td>' +
        '<td class="rowtools">' +
          btn('obrisi-seriju', '×', { cls: 'danger', data: d(i, j, k) }) +
        '</td>' +
      '</tr>';
    });

    h += '</tbody></table>' +
      '<div class="no-print" style="margin:4px 0 2px">' +
        btn('dodaj-seriju', '+ serija', { cls: 'add', data: d(i, j) }) +
      '</div>';

    /* --- pauza / tempo / zamena ---
       Tempo, zamena i napomena umeju da budu duge recenice, pa idu kao
       textarea koji se sam siri. Obican <input> bi ih u PDF-u odsekao. */
    h += '<dl class="kv tight">' +
      '<dt' + opt(v.pauza) + '>Pauza (min)</dt>' +
        '<dd' + opt(v.pauza) + '>' + ta(base + '.pauza', v.pauza, { ph: 'npr. 4-5 min ako je teška složena vežba' }) + '</dd>' +
      '<dt' + opt(v.tempo) + '>Tempo izvedbe</dt>' +
        '<dd' + opt(v.tempo) + '>' + ta(base + '.tempo', v.tempo, { ph: 'npr. 2-0-1-0' }) + '</dd>' +
      '<dt' + opt(v.zamena) + '>Zamena vežbe</dt>' +
        '<dd' + opt(v.zamena) + '>' + ta(base + '.zamena', v.zamena, { ph: 'ako je mašina zauzeta…' }) + '</dd>' +
      '<dt' + opt(v.video) + '>Video izvedbe</dt>' +
        '<dd' + opt(v.video) + '>' + linkPolje(base + '.video', v.video) + '</dd>' +
      '<dt' + opt(v.komentar) + '>Napomena trenera</dt>' +
        '<dd' + opt(v.komentar) + '>' + ta(base + '.komentar', v.komentar, { ph: 'na šta da pazi…' }) + '</dd>' +
    '</dl>';

    /* --- izvedba --- */
    h += '<h2 class="sec" style="margin-top:12px">Izvedba i tehnika' +
      '<span class="h-actions">' + btn('dodaj-korak', '+ korak', { cls: 'add', data: d(i, j) }) +
      '</span></h2>';
    h += '<div class="steps">';
    v.izvedba.forEach(function (x, k) {
      h += '<div class="step">' +
        '<div class="n">' + (k + 1) + '</div>' +
        '<div class="txt">' + ta(base + '.izvedba.' + k, x, { ph: 'Opis koraka izvedbe…' }) + '</div>' +
        '<div class="tools">' +
          btn('gore-korak', '↑', { data: d(i, j, k) }) +
          btn('dole-korak', '↓', { data: d(i, j, k) }) +
          btn('obrisi-korak', '×', { cls: 'danger', data: d(i, j, k) }) +
        '</div></div>';
    });
    h += '</div>';

    h += '</div></div>';
    return h;
  }

  /* ============================================================
     PROGRESIJA / LEGENDA / NAPOMENE
     ============================================================ */

  function sekcijaProgresija() {
    /* Prazna sekcija se i dalje vidi na ekranu (da pravila mogu da se
       dodaju i u novom planu), ali ne ide u PDF dok je prazna. */
    var prazno = !plan.pravilaProgresije.length && !plan.primerProgresije.length;
    var h = '<section class="card pb' + (prazno ? ' no-print' : '') + '">';
    h += '<div class="card-head"><div class="grow"><h3 class="blk">' +
         esc(plan.parametri.model || 'Model progresije') + '</h3></div>' +
         '<div class="tools">' + btn('dodaj-pravilo', '+ pravilo', { cls: 'add' }) + '</div></div>';
    if (prazno) {
      h += '<p class="fine">Ovde objasni klijentu kako napreduje: kada dodaje ponavljanje, ' +
        'kada diže kilažu, za koliko, i šta radi kad serija bude preteška. ' +
        'Ne štampa se dok je prazno.</p>';
    }

    h += '<div class="steps">';
    plan.pravilaProgresije.forEach(function (x, i) {
      h += '<div class="step">' +
        '<div class="n">' + (i + 1) + '</div>' +
        '<div class="txt">' + ta('pravilaProgresije.' + i, x, { ph: 'Pravilo…' }) + '</div>' +
        '<div class="tools">' +
          btn('gore-pravilo', '↑', { data: d(i) }) +
          btn('dole-pravilo', '↓', { data: d(i) }) +
          btn('obrisi-pravilo', '×', { cls: 'danger', data: d(i) }) +
        '</div></div>';
    });
    h += '</div>';

    if (plan.primerProgresije.length) {
      h += '<h2 class="sec" style="margin-top:14px">Primer u praksi</h2>';
      h += '<table class="t"><thead><tr>' +
        '<th>Nedelja</th><th>Kilaža</th><th>Odrađeno</th><th>RPE</th><th>Sledeći trening</th>' +
      '</tr></thead><tbody>';
      plan.primerProgresije.forEach(function (r, i) {
        h += '<tr>' +
          '<td>' + inp('primerProgresije.' + i + '.nedelja', r.nedelja) + '</td>' +
          '<td>' + inp('primerProgresije.' + i + '.kilaza', r.kilaza) + '</td>' +
          '<td>' + inp('primerProgresije.' + i + '.odradjeno', r.odradjeno) + '</td>' +
          '<td>' + inp('primerProgresije.' + i + '.rpe', r.rpe) + '</td>' +
          '<td>' + inp('primerProgresije.' + i + '.sledece', r.sledece) + '</td>' +
        '</tr>';
      });
      h += '</tbody></table>';
    }

    if (plan.napomene.length) {
      h += '<h2 class="sec" style="margin-top:14px">Važno' +
        '<span class="h-actions">' + btn('dodaj-napomenu', '+ napomena', { cls: 'add' }) + '</span></h2>';
      h += '<ul class="bul">';
      plan.napomene.forEach(function (x, i) {
        h += '<li>' + ta('napomene.' + i, x) +
             '<span class="tools">' + btn('obrisi-napomenu', '×', { cls: 'danger', data: d(i) }) + '</span></li>';
      });
      h += '</ul>';
    }

    h += '</section>';
    return h;
  }

  function sekcijaLegenda() {
    if (!plan.legenda.length) return '';
    var h = '<h2 class="sec">Legenda' +
      '<span class="h-actions">' + btn('dodaj-legendu', '+ pojam', { cls: 'add' }) + '</span></h2>';
    h += '<table class="t"><thead><tr><th style="width:26%">Pojam</th><th>Objašnjenje</th>' +
         '<th class="rowtools"></th></tr></thead><tbody>';
    plan.legenda.forEach(function (l, i) {
      h += '<tr>' +
        '<td>' + inp('legenda.' + i + '.pojam', l.pojam, { cls: 'b' }) + '</td>' +
        '<td>' + ta('legenda.' + i + '.opis', l.opis) + '</td>' +
        '<td class="rowtools">' + btn('obrisi-legendu', '×', { cls: 'danger', data: d(i) }) + '</td>' +
      '</tr>';
    });
    h += '</tbody></table>';
    return h;
  }

  /* Podnozje stampe ide kroz @page margin box (vidi print.css), a tekst mu
     stize preko CSS promenljivih na <html>. Ostaje i skriven element. */
  /* Chromium nudi document.title kao ime fajla pri štampi u PDF.
     Drzimo ga u koraku sa imenom klijenta: "Routine King - Plan Treninga <ime>". */
  function naslovDokumenta() {
    if (typeof document === 'undefined') return;
    var ime = String((plan.klijent && plan.klijent.ime) || '').trim();
    document.title = 'Routine King - Plan Treninga' + (ime ? ' ' + ime : '');
  }

  function podnozje() {
    var rs = typeof document !== 'undefined' ? document.documentElement.style : { setProperty: function () {} };
    /* levo: (kruna iz print.css) @coach_dragi · ime · plan · datum; desno: broj strane */
    var pf = ['@coach_dragi', plan.klijent.ime || '', 'Plan treninga', plan.klijent.datum || '']
      .filter(function (x) { return String(x).trim(); }).join('  ·  ');
    rs.setProperty('--pf-l', JSON.stringify(pf));
    return '<div class="print-footer">' +
      '<span>' + esc(plan.klijent.ime || '') + ' &nbsp;·&nbsp; Plan treninga</span>' +
      '<span>' + esc(plan.klijent.datum || '') + '</span>' +
    '</div>';
  }

  /* ============================================================
     GLAVNI RENDER
     ============================================================ */

  /* Pravilo o pauzi je namerno JEDNO mesto, ne po vezbi svuda -
     vezbe imaju polje "Pauza" samo kad odstupaju od ovoga (opt()).
     Sad izmenjivo (19.08.2026) - stari planovi bez `napomenaPauza`
     polja i dalje prikazuju podrazumevani tekst dok se prvi put ne
     izmeni (WS.pauzaDefault). */
  function napomenaPauza() {
    var tekst = plan.napomenaPauza != null ? plan.napomenaPauza : WS.pauzaDefault;
    return '<div class="note">' +
      '<span class="lbl">Pauza između serija</span>' +
      ta('napomenaPauza', tekst, { ph: 'Pravilo o pauzi između serija…' }) +
    '</div>';
  }

  function render() {
    var h = '<div class="paper">';
    h += '<div id="intro-block">';
    h += zaglavlje();
    h += sekcijaKlijent();
    h += sekcijaParametri();
    h += sekcijaRaspored();
    h += sekcijaVolumen();
    h += sekcijaZagrevanje();
    h += napomenaPauza();
    h += '</div>';
    plan.treninzi.forEach(function (t, i) { h += sekcijaTrening(t, i); });
    h += '<div id="rep-block">';
    h += sekcijaProgresija();
    h += sekcijaLegenda();
    h += '</div>';
    h += podnozje();
    h += '</div>';
    root.innerHTML = h;
    naslovDokumenta();
    autoGrow();
  }

  function autoGrow() {
    var tas = root.querySelectorAll('textarea');
    for (var i = 0; i < tas.length; i++) grow(tas[i]);
  }

  function grow(t) {
    t.style.height = 'auto';
    t.style.height = (t.scrollHeight + 2) + 'px';
  }

  /* ---------- osvezi samo racunska polja (bez gubitka fokusa) ---------- */

  function osveziRacun() {
    var nodes = root.querySelectorAll('[data-calc]');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      var p = el.getAttribute('data-calc').split(':');
      if (p[0] === 'volumen') el.innerHTML = tabelaVolumena();
      else if (p[0] === 'serije') {
        var t = plan.treninzi[+p[1]];
        if (t) el.textContent = WS.serijaUTreningu(t);
      }
    }
  }

  return {
    init: function (el) { root = el; },
    setPlan: function (p) { plan = p; },
    getPlan: function () { return plan; },
    render: render,
    osveziRacun: osveziRacun,
    grow: grow,
    naslovDokumenta: naslovDokumenta,
    bezbedanLink: bezbedanLink,
    esc: esc,
    fmt: fmt
  };

})();
