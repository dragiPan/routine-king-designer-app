/* ============================================================
   POVEZIVANJE SVEGA  (ishrana)
   ============================================================ */

(function () {

  var plan, root, modalBg, modalBox, toastEl, toastT;
  var undoStack = [], redoStack = [];

  /* ---------- putanje ---------- */

  function getByPath(obj, path) {
    var parts = path.split('.'), cur = obj;
    for (var i = 0; i < parts.length; i++) {
      if (cur == null) return undefined;
      cur = cur[/^\d+$/.test(parts[i]) ? +parts[i] : parts[i]];
    }
    return cur;
  }

  function setByPath(obj, path, val) {
    var parts = path.split('.'), cur = obj;
    for (var i = 0; i < parts.length - 1; i++) {
      var kk = /^\d+$/.test(parts[i]) ? +parts[i] : parts[i];
      if (cur[kk] == null) cur[kk] = /^\d+$/.test(parts[i + 1]) ? [] : {};
      cur = cur[kk];
    }
    var last = parts[parts.length - 1];
    cur[/^\d+$/.test(last) ? +last : last] = val;
  }

  /* ---------- undo ---------- */

  function snapshot() {
    undoStack.push(JSON.stringify(plan));
    if (undoStack.length > 60) undoStack.shift();
    redoStack.length = 0;
  }

  function undo() {
    if (!undoStack.length) return toast('Nema šta da se vrati');
    redoStack.push(JSON.stringify(plan));
    plan = JSON.parse(undoStack.pop());
    UI.setPlan(plan); UI.render(); cuvaj();
    toast('Vraćeno');
  }

  function redo() {
    if (!redoStack.length) return toast('Nema šta da se ponovi');
    undoStack.push(JSON.stringify(plan));
    plan = JSON.parse(redoStack.pop());
    UI.setPlan(plan); UI.render(); cuvaj();
    toast('Ponovljeno');
  }

  /* ---------- cuvanje ---------- */

  var cuvajT;
  function cuvaj() {
    clearTimeout(cuvajT);
    cuvajT = setTimeout(function () { IO.sacuvajPlan(plan); }, 400);
  }

  function toast(msg, bad) {
    toastEl.textContent = msg;
    toastEl.className = 'toast' + (bad ? ' bad' : '');
    toastEl.hidden = false;
    clearTimeout(toastT);
    toastT = setTimeout(function () { toastEl.hidden = true; }, 2600);
  }

  /* ============================================================
     UNOS U POLJA
     ============================================================ */

  function naUnos(e) {
    var el = e.target;
    var path = el.getAttribute && el.getAttribute('data-bind');
    if (!path) return;

    var tip = el.getAttribute('data-type');
    var val = el.value;

    if (tip === 'num') {
      val = DS.n(val, 0);
    } else if (tip === 'food') {
      val = val || null;
      setByPath(plan, path, val);
      // kad se izabere namirnica, ocisti rucne makroe tog sastojka
      var bez = path.replace(/\.foodId$/, '');
      var s = getByPath(plan, bez);
      if (s) s.per100 = null;
      UI.osveziRacun(); cuvaj();
      return;
    } else if (tip === 'foodsearch') {
      /* input + datalist umesto select-a - kucanje se poredi sa nazivom
         namirnice. Tacno poklapanje (i klik na predlog iz datalist-a daje
         tacno poklapanje) odmah postavlja foodId. Napustanje polja
         (change/blur) dodatno pokusava fazi-pogadjanje (kao pri uvozu),
         za slucaj sitne razlike u kucanju - i "zalepi" polje na tacan naziv. */
      var upit = (val || '').trim();
      var poklapanje = upit
        ? IO.sveNamirnice().filter(function (f) { return f.naziv.toLowerCase() === upit.toLowerCase(); })[0]
        : null;
      if (!poklapanje && upit && e.type === 'change') {
        var pogId = IO.pogodiNamirnicu(upit);
        if (pogId) poklapanje = DS.nadjiNamirnicu(pogId);
      }
      var bezF = path.replace(/\.foodId$/, '');
      var sF = getByPath(plan, bezF);
      setByPath(plan, path, poklapanje ? poklapanje.id : null);
      if (sF && poklapanje) sF.per100 = null;
      if (e.type === 'change' && poklapanje) el.value = poklapanje.naziv;
      UI.osveziRacun(); cuvaj();
      return;
    }

    setByPath(plan, path, val);

    /* drzi "ogledalo" za stampu u koraku sa poljem, inace bi PDF
       pokazao staru vrednost onoga sto je upravo otkucano */
    if (path === 'klijent.ime') UI.naslovDokumenta();
    var og = el.nextElementSibling;
    if (og && og.className.indexOf('fp') === 0) og.textContent = el.value;

    if (el.tagName === 'TEXTAREA') UI.grow(el);
    UI.osveziRacun();
    cuvaj();
  }

  /* ============================================================
     AKCIJE (dugmici u dokumentu)
     ============================================================ */

  function naKlik(e) {
    var b = e.target.closest && e.target.closest('[data-act]');
    if (!b) return;
    var act = b.getAttribute('data-act');
    var i = +b.getAttribute('data-i');
    var j = +b.getAttribute('data-j');
    var k = +b.getAttribute('data-k');

    var o = plan.obroci[i];
    var v = o && o.varijante ? o.varijante[j] : null;

    var strukturna = true;

    switch (act) {

      /* --- obroci --- */
      case 'dodaj-obrok':
        snapshot();
        plan.obroci.push(DS.prazanObrok(plan.obroci.length + 1));
        break;

      case 'obrisi-obrok':
        if (!confirm('Obrisati "' + o.naziv + '"?')) return;
        snapshot(); plan.obroci.splice(i, 1);
        if (!plan.obroci.length) plan.obroci.push(DS.prazanObrok(1));
        break;

      case 'gore-obrok':
        if (i === 0) return;
        snapshot(); pomeri(plan.obroci, i, i - 1); break;

      case 'dole-obrok':
        if (i >= plan.obroci.length - 1) return;
        snapshot(); pomeri(plan.obroci, i, i + 1); break;

      case 'dodaj-napomenu-obroka':
        snapshot();
        if (!o.napomeneDodatne) o.napomeneDodatne = [];
        o.napomeneDodatne.push('');
        break;

      case 'obrisi-napomenu-obroka':
        snapshot(); o.napomeneDodatne.splice(k, 1); break;

      /* --- varijante --- */
      case 'dodaj-varijantu':
        snapshot();
        o.varijante.push(DS.prazanaVarijanta(o.varijante.length + 1));
        break;

      case 'obrisi-varijantu':
        if (!confirm('Obrisati varijantu "' + v.naziv + '"?')) return;
        snapshot(); o.varijante.splice(j, 1);
        if (!o.varijante.length) o.varijante.push(DS.prazanaVarijanta(1));
        break;

      case 'kopiraj-varijantu':
        snapshot();
        var kop = JSON.parse(JSON.stringify(v));
        kop.id = DS.uid();
        kop.naziv = v.naziv + ' (kopija)';
        kop.sastojci.forEach(function (s) { s.id = DS.uid(); });
        o.varijante.splice(j + 1, 0, kop);
        break;

      case 'gore-varijantu':
        if (j === 0) return;
        snapshot(); pomeri(o.varijante, j, j - 1); break;

      case 'dole-varijantu':
        if (j >= o.varijante.length - 1) return;
        snapshot(); pomeri(o.varijante, j, j + 1); break;

      case 'uskladi':
        snapshot();
        var rez = DS.uskladiGramaze(v, DS.ciljObroka(o));
        var poruka = 'Usklađeno: ' + UI.fmt(rez.p) + ' P / ' + UI.fmt(rez.m) +
                     ' M / ' + UI.fmt(rez.uh) + ' UH / ' + rez.kcal + ' kcal';
        if (rez.nedostizni && rez.nedostizni.length) {
          var opis = rez.nedostizni.map(function (x) {
            return x.naziv + ' ' + UI.fmt(x.postignuto) + '/' + UI.fmt(x.cilj) + ' g' +
                   (x.nemaIzvora ? ' (nema izvora u receptu!)' : '');
          }).join(', ');
          toast('Nije moguće pogoditi: ' + opis, true);
        } else {
          toast(poruka);
        }
        break;

      case 'u-biblioteku':
        IO.sacuvajUBiblioteku(v, o.naziv);
        toast('Sačuvano u biblioteku: ' + (v.naziv || 'bez naziva'));
        return;

      case 'iz-biblioteke':
        otvoriBiblioteku(i);
        return;

      /* --- sastojci --- */
      case 'dodaj-sastojak':
        snapshot(); v.sastojci.push(DS.prazanSastojak()); break;

      case 'obrisi-sastojak':
        snapshot(); v.sastojci.splice(k, 1); break;

      case 'u-bazu-namirnica':
        var sast = v.sastojci[k];
        if (!sast || !sast.per100) return;
        IO.sacuvajNamirnicu({
          naziv: sast.naziv, grupa: 'Ostalo',
          p: sast.per100.p, m: sast.per100.m, uh: sast.per100.uh
        });
        snapshot();
        sast.foodId = IO.mojeNamirnice()[0].id;
        sast.per100 = null;
        toast('Sačuvano u bazu namirnica: ' + sast.naziv);
        break;

      /* --- koraci --- */
      case 'dodaj-korak':
        snapshot(); v.priprema.push(''); break;

      case 'obrisi-korak':
        snapshot(); v.priprema.splice(k, 1);
        if (!v.priprema.length) v.priprema.push('');
        break;

      case 'gore-korak':
        if (k === 0) return;
        snapshot(); pomeri(v.priprema, k, k - 1); break;

      case 'dole-korak':
        if (k >= v.priprema.length - 1) return;
        snapshot(); pomeri(v.priprema, k, k + 1); break;

      /* --- alati --- */
      case 'alati':
        otvoriAlate();
        return;

      default:
        strukturna = false;
    }

    if (strukturna) { UI.render(); cuvaj(); }
  }

  function pomeri(arr, from, to) {
    var x = arr.splice(from, 1)[0];
    arr.splice(to, 0, x);
  }

  /* ============================================================
     MODALI
     ============================================================ */

  function modal(naslov, telo, dugmad, klasa) {
    modalBox.className = 'modal' + (klasa ? ' ' + klasa : '');
    modalBox.innerHTML =
      '<header><h3>' + UI.esc(naslov) + '</h3>' +
        '<button class="mini" data-close>zatvori</button></header>' +
      '<div class="body">' + telo + '</div>' +
      '<footer>' + (dugmad || '<button class="btn" data-close>Zatvori</button>') + '</footer>';
    modalBg.hidden = false;
  }

  function zatvori() { modalBg.hidden = true; modalBox.innerHTML = ''; }

  /* ---------- UVOZ ---------- */

  /* Spisak onoga sto fali u planu. Podsetnik, ne blokada -
     plan i dalje moze da se odstampa takav kakav je. */
  function otvoriUpozorenja(poruke) {
    var h = '<p class="hint">Ovo fali ili ne štima. Možeš da dopuniš direktno ' +
            'u dokumentu - ništa nije blokirano.</p><ul class="bul">';
    poruke.forEach(function (x) { h += '<li>' + UI.esc(x) + '</li>'; });
    h += '</ul>';
    modal('Provera plana (' + poruke.length + ')', h);
  }

  function otvoriUvoz() {
    modal('Uvoz plana', '' +
      '<div class="tabs">' +
        '<button class="tab on" data-tab="json">JSON</button>' +
        '<button class="tab" data-tab="tekst">Obican tekst</button>' +
      '</div>' +
      '<div data-pane="json">' +
        '<p class="hint">Zalepi JSON u formatu opisanom u <code>SPEC.md</code>. ' +
        'Taj fajl daj svojim drugim botovima da ti vracaju plan u tacno ovom obliku.</p>' +
        '<p><label class="btn" for="uvozFajl">Učitaj iz fajla</label> ' +
        '<span class="hint">ili zalepi JSON ispod</span>' +
        '<input type="file" id="uvozFajl" accept=".json,application/json,text/plain" hidden></p>' +
        '<textarea class="paste" id="uvozJson" placeholder=\'{ "klijent": { "ime": "…" }, "ciljevi": {…}, "obroci": [ … ] }\'></textarea>' +
      '</div>' +
      '<div data-pane="tekst" hidden>' +
        '<p class="hint">Format:<br>' +
        '<code>KLIJENT: Ime</code> · <code>DATUM: 31.07.2026</code> · <code>DNEVNO: 160 P | 70 M | 300 UH</code><br>' +
        '<code># OBROK 1 | jutro | 40 P | 20 M | 75 UH</code><br>' +
        '<code>## VARIJANTA 1: Naziv jela</code><br>' +
        '<code>- krompir | 325 g | sirova mera</code><br>' +
        '<code>1. Prvi korak pripreme…</code></p>' +
        '<textarea class="paste" id="uvozTekst" placeholder="Zalepi tekst plana…"></textarea>' +
      '</div>',
      '<button class="btn" data-close>Otkazi</button>' +
      '<button class="btn primary" data-uvezi>Uvezi i popuni</button>',
      'wide');

    /* Ucitavanje iz fajla: ceo sadrzaj fajla ide u JSON polje, pa kroz isti
       uvoz kao zalepljen tekst. Zaobilazi ogranicenje duzine kopiranja na
       telefonu. Na Androidu izbor fajla otvara onShowFileChooser. */
    var fajl = modalBox.querySelector('#uvozFajl');
    fajl.addEventListener('change', function () {
      var f = fajl.files && fajl.files[0];
      if (!f) return;
      var r = new FileReader();
      r.onload = function () {
        modalBox.querySelector('#uvozJson').value = String(r.result || '');
        uveziIzModala();
      };
      r.onerror = function () { toast('Fajl nije moguće pročitati', true); };
      r.readAsText(f, 'utf-8');
      fajl.value = '';
    });
  }

  function uveziIzModala() {
    var jsonPane = modalBox.querySelector('[data-pane="json"]');
    var jeJson = !jsonPane.hidden;
    var txt = (jeJson
      ? modalBox.querySelector('#uvozJson').value
      : modalBox.querySelector('#uvozTekst').value).trim();

    if (!txt) return toast('Prazno polje', true);

    var novi;
    try {
      novi = jeJson ? IO.izJson(txt) : IO.izTeksta(txt);
    } catch (err) {
      return toast('Greška pri čitanju: ' + err.message, true);
    }

    snapshot();
    plan = novi;
    UI.setPlan(plan); UI.render(); cuvaj();
    zatvori();

    var brVar = 0;
    plan.obroci.forEach(function (o) { brVar += o.varijante.length; });
    toast('Uvezeno: ' + plan.obroci.length + ' obroka, ' + brVar + ' varijanti');
  }

  /* ---------- SABLONI ---------- */

  function otvoriSablone() {
    var s = IO.sabloni();
    var h = '<p class="hint">Sabloni cuvaju ceo plan. Koristi ih kao polaznu tacku za novog klijenta.</p>';
    h += '<div class="list">';
    if (!s.length) h += '<div class="empty">Jos nema sacuvanih sablona.</div>';
    s.forEach(function (x) {
      h += '<div class="row">' +
        '<div class="grow"><b>' + UI.esc(x.naziv) + '</b>' +
          '<div class="meta">' + UI.esc(x.datum) + ' · ' + x.plan.obroci.length + ' obroka</div></div>' +
        '<button class="mini add" data-ucitaj-sablon="' + x.id + '">ucitaj</button>' +
        '<button class="mini danger" data-obrisi-sablon="' + x.id + '">×</button>' +
      '</div>';
    });
    h += '</div>';
    modal('Sabloni', h,
      '<button class="btn" data-close>Zatvori</button>' +
      '<button class="btn primary" data-nov-sablon>Sacuvaj trenutni plan kao sablon</button>');
  }

  /* ---------- BIBLIOTEKA JELA ---------- */

  function otvoriBiblioteku(ciljObrok) {
    var b = IO.biblioteka();
    var h = '<p class="hint">Biblioteka pojedinacnih jela. Sacuvaj varijantu jednom (ili je uvezi iz JSON-a), ' +
            'koristi je kod svakog buduceg klijenta. Ponovno "↓ sačuvaj" pod istim nazivom je ažurira.</p>';
    h += '<input class="f" id="bibJelaFilter" type="text" placeholder="Pretraži po nazivu ili obroku…" style="margin-bottom:10px">';
    h += '<div class="list" id="bibJelaLista">';
    if (!b.length) h += '<div class="empty">Biblioteka je prazna. Klikni "↓ sacuvaj" na bilo kojoj varijanti.</div>';
    b.forEach(function (x) {
      var pretraga = (x.naziv + ' ' + (x.oznaka || '')).toLowerCase();
      h += '<div class="row" data-pretraga="' + UI.esc(pretraga) + '">' +
        '<div class="grow"><b>' + UI.esc(x.naziv) + '</b>' +
          '<div class="meta">' + UI.esc(x.oznaka || '') + ' · ' +
            UI.fmt(x.makroi.p) + ' P / ' + UI.fmt(x.makroi.m) + ' M / ' +
            UI.fmt(x.makroi.uh) + ' UH · ' + x.makroi.kcal + ' kcal</div></div>' +
        (ciljObrok != null
          ? '<button class="mini add" data-ubaci="' + x.id + '" data-cilj="' + ciljObrok + '">ubaci</button>'
          : '') +
        '<button class="mini danger" data-obrisi-bib="' + x.id + '">×</button>' +
      '</div>';
    });
    h += '</div>';
    modal('Biblioteka jela', h);
  }

  function filtrirajListu(inputEl, listaEl) {
    var q = (inputEl.value || '').trim().toLowerCase();
    var redovi = listaEl.querySelectorAll('.row');
    for (var i = 0; i < redovi.length; i++) {
      var r = redovi[i];
      r.hidden = !!q && r.getAttribute('data-pretraga').indexOf(q) === -1;
    }
  }

  /* ---------- BIBLIOTEKA NAMIRNICA ---------- */

  function otvoriNamirnice() {
    var b = IO.sveNamirnice();
    var h = '<p class="hint">Ugrađena baza + namirnice koje si ti dodao (ručno ovde, uvozom JSON-a, ili dugmetom ' +
            '"↓ baza" na sastojku). Sve je direktno editabilno ispod - i ugrađene (izmena se čuva kao zakrpa, ' +
            '"vrati original" je poništava).</p>';
    h += '<input class="f" id="namFilter" type="text" placeholder="Pretraži po nazivu ili grupi…" style="margin-bottom:10px">';

    h += '<div class="grid3" style="margin-bottom:8px">' +
      '<div class="field"><label>Naziv</label><input type="text" id="nNaziv"></div>' +
      '<div class="field"><label>Grupa</label><input type="text" id="nGrupa" value="Ostalo"></div>' +
      '<div class="field"><label>Kom = koliko g (opciono)</label><input type="number" id="nKom"></div>' +
    '</div>' +
    '<div class="grid3" style="margin-bottom:8px">' +
      '<div class="field"><label>Proteini /100g</label><input type="number" id="nP"></div>' +
      '<div class="field"><label>Masti /100g</label><input type="number" id="nM"></div>' +
      '<div class="field"><label>UH /100g</label><input type="number" id="nUH"></div>' +
    '</div>' +
    '<button class="btn primary" data-dodaj-namirnicu style="margin-bottom:14px">+ dodaj namirnicu</button>';

    h += '<div class="list" id="namLista">';
    if (!b.length) h += '<div class="empty">Baza je prazna.</div>';
    b.forEach(function (x) {
      var pretraga = (x.naziv + ' ' + x.grupa).toLowerCase();
      var oznaka = x.moja ? 'tvoja' : (x.izmenjena ? 'ugrađena, izmenjena' : 'ugrađena');
      /* SVAKA namirnica je direktno editabilna ovde - i tvoje i ugradjene
         (19.08.2026, ranije su ugradjene bile samo za čitanje). Izmena
         ugradjene se čuva kao zakrpa preko id-a (foods.js se ne može
         prepisivati iz browsera), "vrati original" je briše. Čuva se na
         svaku izmenu, bez re-otvaranja modala, da ne izgubiš fokus dok
         kucaš. */
      h += '<div class="row" data-pretraga="' + UI.esc(pretraga) + '">' +
        '<div class="grow">' +
          '<input class="f b" type="text" data-edit-nam="' + x.id + '" data-polje="naziv" value="' + UI.esc(x.naziv) + '">' +
          '<div class="meta tri-meta">' +
            '<input class="f mini" type="text" data-edit-nam="' + x.id + '" data-polje="grupa" value="' + UI.esc(x.grupa) + '"> ·' +
            '<input class="f mini num" type="number" data-edit-nam="' + x.id + '" data-polje="p" value="' + UI.fmt(x.p) + '"> P /' +
            '<input class="f mini num" type="number" data-edit-nam="' + x.id + '" data-polje="m" value="' + UI.fmt(x.m) + '"> M /' +
            '<input class="f mini num" type="number" data-edit-nam="' + x.id + '" data-polje="uh" value="' + UI.fmt(x.uh) + '"> UH na 100g · ' + oznaka +
          '</div>' +
        '</div>' +
        (x.moja
          ? '<button class="mini danger" data-obrisi-namirnicu="' + x.id + '">×</button>'
          : (x.izmenjena ? '<button class="mini" data-vrati-namirnicu="' + x.id + '">vrati original</button>' : '')) +
      '</div>';
    });
    h += '</div>';
    modal('Biblioteka namirnica', h);
  }

  /* ---------- KLIJENTI ---------- */

  function otvoriKlijente() {
    var kl = IO.klijenti();
    var h = '<p class="hint">Sacuvani planovi po klijentu. Otvori proslomesecni plan i samo ga izmeni.</p>';
    h += '<div class="list">';
    if (!kl.length) h += '<div class="empty">Jos nema sacuvanih klijenata.</div>';
    kl.forEach(function (x) {
      h += '<div class="row">' +
        '<div class="grow"><b>' + UI.esc(x.ime) + '</b>' +
          '<div class="meta">plan od ' + UI.esc(x.datum) + ' · sačuvano ' + UI.esc(x.izmenjeno) + '</div></div>' +
        '<button class="mini add" data-ucitaj-klijenta="' + x.id + '">otvori</button>' +
        '<button class="mini danger" data-obrisi-klijenta="' + x.id + '">×</button>' +
      '</div>';
    });
    h += '</div>';
    modal('Klijenti', h,
      '<button class="btn" data-close>Zatvori</button>' +
      '<button class="btn primary" data-sacuvaj-klijenta>Sacuvaj trenutni plan</button>');
  }

  /* ---------- ALATI: diet break, refeed, skaliranje ---------- */

  function otvoriAlate() {
    var d = DS.dnevniCilj(plan);
    modal('Alati - preračunavanje plana', '' +
      '<p class="hint">Trenutno: <b>' + d.kcal + ' kcal</b> · ' +
        UI.fmt(d.p) + ' P / ' + UI.fmt(d.m) + ' M / ' + UI.fmt(d.uh) + ' UH</p>' +

      '<h4 style="margin:16px 0 6px;font-size:13px">1 · Promeni dnevni cilj</h4>' +
      '<p class="hint">Novi makroi se proporcionalno rasporedjuju na sve obroke.</p>' +
      '<div class="grid3">' +
        '<div class="field"><label>Proteini (g)</label><input type="number" id="aP" value="' + d.p + '"></div>' +
        '<div class="field"><label>Masti (g)</label><input type="number" id="aM" value="' + d.m + '"></div>' +
        '<div class="field"><label>UH (g)</label><input type="number" id="aUH" value="' + d.uh + '"></div>' +
      '</div>' +
      '<button class="btn primary" data-primeni-makroe>Primeni novi cilj</button>' +

      '<h4 style="margin:22px 0 6px;font-size:13px">2 · Diet break (podizanje na odrzavanje)</h4>' +
      '<p class="hint">Proteini ostaju isti, visak kalorija ide vecinom u ugljene hidrate.</p>' +
      '<div class="grid2">' +
        '<div class="field"><label>Kalorije odrzavanja</label>' +
          '<input type="number" id="aOdrzavanje" value="' + (d.kcal + 400) + '"></div>' +
        '<div class="field"><label>Udeo viska u UH (%)</label>' +
          '<input type="number" id="aUdeo" value="75"></div>' +
      '</div>' +
      '<button class="btn primary" data-diet-break>Napravi diet break</button>' +

      '<h4 style="margin:22px 0 6px;font-size:13px">3 · Refeed dan</h4>' +
      '<p class="hint">Masti na pola, sve ostale kalorije u ugljene hidrate.</p>' +
      '<div class="field" style="max-width:240px"><label>Ciljane kalorije</label>' +
        '<input type="number" id="aRefeed" value="' + d.kcal + '"></div>' +
      '<button class="btn primary" data-refeed>Napravi refeed</button>' +

      '<h4 style="margin:22px 0 6px;font-size:13px">4 · Uskladi SVE gramaze</h4>' +
      '<p class="hint">Prolazi kroz svaku varijantu i preracunava gramaze da pogode cilj svog obroka. ' +
        'Sastojci u komadima i oni bez podataka se ne diraju.</p>' +
      '<button class="btn primary" data-uskladi-sve>Uskladi sve varijante</button>',
      '<button class="btn" data-close>Zatvori</button>');
  }

  /* ---------- klik unutar modala ---------- */

  function naKlikModal(e) {
    var t = e.target;
    if (t === modalBg || t.hasAttribute('data-close')) return zatvori();

    /* tabovi */
    if (t.classList.contains('tab')) {
      var name = t.getAttribute('data-tab');
      modalBox.querySelectorAll('.tab').forEach(function (x) { x.classList.toggle('on', x === t); });
      modalBox.querySelectorAll('[data-pane]').forEach(function (p) {
        p.hidden = p.getAttribute('data-pane') !== name;
      });
      return;
    }

    if (t.hasAttribute('data-uvezi')) return uveziIzModala();

    /* sabloni */
    if (t.hasAttribute('data-nov-sablon')) {
      var ime = prompt('Naziv šablona:', plan.klijent.ime || 'Novi šablon');
      if (!ime) return;
      IO.sacuvajSablon(ime, plan);
      toast('Šablon sačuvan'); otvoriSablone(); return;
    }
    var us = t.getAttribute('data-ucitaj-sablon');
    if (us) {
      var s = IO.sabloni().filter(function (x) { return x.id === us; })[0];
      if (s) {
        snapshot(); plan = JSON.parse(JSON.stringify(s.plan));
        UI.setPlan(plan); UI.render(); cuvaj(); zatvori(); toast('Šablon učitan');
      }
      return;
    }
    var os = t.getAttribute('data-obrisi-sablon');
    if (os) { IO.obrisiSablon(os); otvoriSablone(); return; }

    /* biblioteka */
    var ub = t.getAttribute('data-ubaci');
    if (ub) {
      var cilj = +t.getAttribute('data-cilj');
      var stavka = IO.biblioteka().filter(function (x) { return x.id === ub; })[0];
      if (stavka && plan.obroci[cilj]) {
        snapshot();
        var kop = JSON.parse(JSON.stringify(stavka.varijanta));
        kop.id = DS.uid();
        kop.sastojci.forEach(function (s) { s.id = DS.uid(); });
        plan.obroci[cilj].varijante.push(kop);
        UI.render(); cuvaj(); zatvori(); toast('Ubaceno: ' + kop.naziv);
      }
      return;
    }
    var ob = t.getAttribute('data-obrisi-bib');
    if (ob) { IO.obrisiIzBiblioteke(ob); otvoriBiblioteku(); return; }

    /* biblioteka namirnica */
    if (t.hasAttribute('data-dodaj-namirnicu')) {
      var nn = modalBox.querySelector('#nNaziv').value.trim();
      if (!nn) return toast('Unesi naziv namirnice', true);
      IO.sacuvajNamirnicu({
        naziv: nn,
        grupa: modalBox.querySelector('#nGrupa').value.trim() || 'Ostalo',
        p: DS.n(modalBox.querySelector('#nP').value),
        m: DS.n(modalBox.querySelector('#nM').value),
        uh: DS.n(modalBox.querySelector('#nUH').value),
        kom: DS.n(modalBox.querySelector('#nKom').value) || undefined
      });
      toast('Namirnica dodata: ' + nn);
      UI.render();
      otvoriNamirnice();
      return;
    }
    var on = t.getAttribute('data-obrisi-namirnicu');
    if (on) { IO.obrisiNamirnicu(on); UI.render(); otvoriNamirnice(); return; }
    var vn = t.getAttribute('data-vrati-namirnicu');
    if (vn) { IO.obrisiPreklapanjeNamirnice(vn); UI.render(); otvoriNamirnice(); return; }

    /* klijenti */
    if (t.hasAttribute('data-sacuvaj-klijenta')) {
      if (!plan.klijent.ime) return toast('Prvo unesi ime klijenta', true);
      IO.sacuvajKlijenta(plan); toast('Klijent sačuvan'); otvoriKlijente(); return;
    }
    var uk = t.getAttribute('data-ucitaj-klijenta');
    if (uk) {
      var kx = IO.klijenti().filter(function (x) { return x.id === uk; })[0];
      if (kx) {
        snapshot(); plan = JSON.parse(JSON.stringify(kx.plan));
        UI.setPlan(plan); UI.render(); cuvaj(); zatvori(); toast('Učitan plan: ' + kx.ime);
      }
      return;
    }
    var ok = t.getAttribute('data-obrisi-klijenta');
    if (ok) { IO.obrisiKlijenta(ok); otvoriKlijente(); return; }

    /* alati */
    if (t.hasAttribute('data-primeni-makroe')) {
      snapshot();
      DS.skalirajDnevno(plan, {
        p:  DS.n(modalBox.querySelector('#aP').value),
        m:  DS.n(modalBox.querySelector('#aM').value),
        uh: DS.n(modalBox.querySelector('#aUH').value)
      });
      UI.render(); cuvaj(); zatvori(); toast('Dnevni cilj primenjen na sve obroke');
      return;
    }

    if (t.hasAttribute('data-diet-break')) {
      snapshot();
      var novo = DS.dietBreak(plan,
        DS.n(modalBox.querySelector('#aOdrzavanje').value),
        DS.n(modalBox.querySelector('#aUdeo').value) / 100);
      DS.skalirajDnevno(plan, novo);
      UI.render(); cuvaj(); zatvori();
      toast('Diet break: ' + DS.kcal(novo.p, novo.m, novo.uh) + ' kcal');
      return;
    }

    if (t.hasAttribute('data-refeed')) {
      snapshot();
      var rf = DS.refeed(plan, DS.n(modalBox.querySelector('#aRefeed').value));
      DS.skalirajDnevno(plan, rf);
      UI.render(); cuvaj(); zatvori();
      toast('Refeed: ' + UI.fmt(rf.uh) + ' g UH, ' + UI.fmt(rf.m) + ' g masti');
      return;
    }

    if (t.hasAttribute('data-uskladi-sve')) {
      snapshot();
      var br = 0;
      plan.obroci.forEach(function (o) {
        var c = DS.ciljObroka(o);
        o.varijante.forEach(function (v) {
          if (v.sastojci.length) { DS.uskladiGramaze(v, c); br++; }
        });
      });
      UI.render(); cuvaj(); zatvori();
      toast('Usklađeno varijanti: ' + br);
      return;
    }
  }

  /* ============================================================
     TOOLBAR
     ============================================================ */

  function naToolbar(e) {
    var b = e.target.closest && e.target.closest('[data-tb]');
    if (!b) return;
    switch (b.getAttribute('data-tb')) {

      case 'novi':
        if (!confirm('Napraviti nov, prazan plan? Trenutni plan će biti zamenjen.')) return;
        snapshot();
        plan = DS.prazanPlan();
        plan.klijent.datum = IO.danas();
        UI.setPlan(plan); UI.render(); cuvaj();
        toast('Nov plan');
        break;

      case 'uvoz':       otvoriUvoz(); break;
      case 'izvoz':      IO.izvoziPlan(plan); toast('JSON preuzet'); break;
      case 'sabloni':    otvoriSablone(); break;
      case 'biblioteka': otvoriBiblioteku(); break;
      case 'namirnice':  otvoriNamirnice(); break;
      case 'klijenti':   otvoriKlijente(); break;
      case 'provera':
        var up = DS.upozorenja(plan);
        if (!up.poruke.length) toast('Sve štima - nema šta da se dopuni');
        else otvoriUpozorenja(up.poruke);
        break;
      case 'undo':       undo(); break;
      case 'stampa':     window.print(); break;
    }
  }

  /* ============================================================
     START
     ============================================================ */

  /* Prvi put kad se aplikacija otvori, ubaci ugradjeni sablon
     (tvoj postojeci plan) medju sablone. Radi se SAMO jednom -
     ako ga posle obrises, ne vraca se. */
  function zasej() {
    if (!window.SEED || !SEED.sabloni) return;
    var kljuc = 'dpx_diet_zasejano';
    try {
      if (localStorage.getItem(kljuc) === String(SEED.verzija)) return;
      SEED.sabloni.forEach(function (s) {
        var vec = IO.sabloni().some(function (x) { return x.naziv === s.naziv; });
        if (!vec) IO.sacuvajSablon(s.naziv, s.plan);
      });
      localStorage.setItem(kljuc, String(SEED.verzija));
    } catch (e) { /* pregledac blokira localStorage - nista strasno */ }
  }

  function start() {
    root     = document.getElementById('doc');
    modalBg  = document.getElementById('modalBg');
    modalBox = document.getElementById('modalBox');
    toastEl  = document.getElementById('toast');

    zasej();

    plan = IO.ucitajPlan();
    if (!plan || !plan.obroci) {
      plan = DS.prazanPlan();
      plan.klijent.datum = IO.danas();
    }

    UI.init(root);
    UI.setPlan(plan);
    UI.render();

    root.addEventListener('input',  naUnos);
    root.addEventListener('change', naUnos);
    root.addEventListener('click',  naKlik);

    document.querySelector('.toolbar').addEventListener('click', naToolbar);
    modalBg.addEventListener('click', naKlikModal);
    modalBg.addEventListener('input', function (e) {
      if (e.target.id === 'bibJelaFilter') filtrirajListu(e.target, modalBox.querySelector('#bibJelaLista'));
      if (e.target.id === 'namFilter') filtrirajListu(e.target, modalBox.querySelector('#namLista'));
      var editId = e.target.getAttribute && e.target.getAttribute('data-edit-nam');
      if (editId) {
        var polje = e.target.getAttribute('data-polje');
        var izmena = {}; izmena[polje] = e.target.value;
        IO.azurirajNamirnicu(editId, izmena);
        UI.render();
      }
    });

    document.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
      if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) { e.preventDefault(); redo(); }
      if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); IO.sacuvajPlan(plan); toast('Sacuvano'); }
      if (e.key === 'Escape' && !modalBg.hidden) zatvori();
    });

    window.addEventListener('beforeunload', function () { IO.sacuvajPlan(plan); });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else { start(); }

})();
