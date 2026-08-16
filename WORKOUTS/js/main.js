/* ============================================================
   POVEZIVANJE SVEGA  (trening)
   ============================================================ */

(function () {

  var plan, root, modalBg, modalBox, toastEl, toastT;
  var undoStack = [], redoStack = [];
  var zadnjiKorak = null;      // rezultat kalkulatora progresije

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
    toastT = setTimeout(function () { toastEl.hidden = true; }, 3200);
  }

  /* ============================================================
     UNOS U POLJA
     ============================================================ */

  function naUnos(e) {
    var el = e.target;
    var path = el.getAttribute && el.getAttribute('data-bind');
    if (!path) return;

    var val = el.getAttribute('data-type') === 'num' ? WS.n(el.value, 0) : el.value;
    setByPath(plan, path, val);

    /* drzi "ogledalo" za stampu u koraku sa poljem, inace bi PDF
       pokazao staru vrednost onoga sto je upravo otkucano */
    var og = el.nextElementSibling;
    if (og && og.className.indexOf('fp') === 0) og.textContent = el.value;

    if (el.tagName === 'TEXTAREA') UI.grow(el);
    UI.osveziRacun();
    cuvaj();
  }

  /* ============================================================
     AKCIJE U DOKUMENTU
     ============================================================ */

  function naKlik(e) {
    var b = e.target.closest && e.target.closest('[data-act]');
    if (!b) return;

    var act = b.getAttribute('data-act');
    var i = +b.getAttribute('data-i');
    var j = +b.getAttribute('data-j');
    var k = +b.getAttribute('data-k');

    var t = plan.treninzi[i];
    var v = t && t.vezbe ? t.vezbe[j] : null;

    var strukturna = true;

    switch (act) {

      /* --- treninzi --- */
      case 'dodaj-trening':
        snapshot(); plan.treninzi.push(WS.prazanTrening(plan.treninzi.length + 1)); break;

      case 'obrisi-trening':
        if (!confirm('Obrisati "' + t.naziv + '"?')) return;
        snapshot(); plan.treninzi.splice(i, 1);
        if (!plan.treninzi.length) plan.treninzi.push(WS.prazanTrening(1));
        break;

      case 'gore-trening':
        if (i === 0) return;
        snapshot(); pomeri(plan.treninzi, i, i - 1); break;

      case 'dole-trening':
        if (i >= plan.treninzi.length - 1) return;
        snapshot(); pomeri(plan.treninzi, i, i + 1); break;

      case 'alati-trening':
        otvoriAlate(i); return;

      /* --- vezbe --- */
      case 'dodaj-vezbu':
        snapshot(); t.vezbe.push(WS.prazanaVezba(t.vezbe.length + 1)); break;

      case 'obrisi-vezbu':
        if (!confirm('Obrisati vežbu "' + v.naziv + '"?')) return;
        snapshot(); t.vezbe.splice(j, 1);
        if (!t.vezbe.length) t.vezbe.push(WS.prazanaVezba(1));
        break;

      case 'kopiraj-vezbu':
        snapshot();
        var kop = JSON.parse(JSON.stringify(v));
        kop.id = WS.uid();
        kop.naziv = v.naziv + ' (kopija)';
        t.vezbe.splice(j + 1, 0, kop);
        break;

      case 'gore-vezbu':
        if (j === 0) return;
        snapshot(); pomeri(t.vezbe, j, j - 1); break;

      case 'dole-vezbu':
        if (j >= t.vezbe.length - 1) return;
        snapshot(); pomeri(t.vezbe, j, j + 1); break;

      case 'u-biblioteku':
        IO.sacuvajVezbu(v);
        toast('Sačuvano u biblioteku: ' + (v.naziv || 'bez naziva'));
        return;

      case 'iz-biblioteke':
        otvoriBiblioteku(i); return;

      case 'progresija':
        otvoriProgresiju(i, j); return;

      case 'grupe':
        otvoriGrupe(i, j); return;

      /* --- serije --- */
      case 'dodaj-seriju':
        snapshot();
        var zadnja = v.serije[v.serije.length - 1];
        v.serije.push(zadnja
          ? { ponavljanja: zadnja.ponavljanja, rpe: zadnja.rpe, kg: '', odradjeno: '', napomena: '' }
          : WS.prazanaSerija('8'));
        break;

      case 'obrisi-seriju':
        if (v.serije.length <= 1) return toast('Vežba mora imati bar jednu seriju', true);
        snapshot(); v.serije.splice(k, 1); break;

      /* --- koraci izvedbe --- */
      case 'dodaj-korak':
        snapshot(); v.izvedba.push(''); break;

      case 'obrisi-korak':
        snapshot(); v.izvedba.splice(k, 1);
        if (!v.izvedba.length) v.izvedba.push('');
        break;

      case 'gore-korak':
        if (k === 0) return;
        snapshot(); pomeri(v.izvedba, k, k - 1); break;

      case 'dole-korak':
        if (k >= v.izvedba.length - 1) return;
        snapshot(); pomeri(v.izvedba, k, k + 1); break;

      /* --- raspored --- */
      case 'dodaj-dan':
        snapshot(); plan.raspored.push({ dan: '', trening: 'Odmor', fokus: '', napomena: '' }); break;

      case 'obrisi-dan':
        snapshot(); plan.raspored.splice(i, 1); break;

      case 'gore-dan':
        if (i === 0) return;
        snapshot(); pomeri(plan.raspored, i, i - 1); break;

      case 'dole-dan':
        if (i >= plan.raspored.length - 1) return;
        snapshot(); pomeri(plan.raspored, i, i + 1); break;

      /* --- zagrevanje --- */
      case 'dodaj-zagrevanje':
        snapshot(); plan.zagrevanje.push(''); break;

      case 'obrisi-zagrevanje':
        snapshot(); plan.zagrevanje.splice(i, 1);
        if (!plan.zagrevanje.length) plan.zagrevanje.push('');
        break;

      case 'gore-zagrevanje':
        if (i === 0) return;
        snapshot(); pomeri(plan.zagrevanje, i, i - 1); break;

      case 'dole-zagrevanje':
        if (i >= plan.zagrevanje.length - 1) return;
        snapshot(); pomeri(plan.zagrevanje, i, i + 1); break;

      /* --- feedback --- */
      case 'dodaj-feedback':
        snapshot(); t.feedback.push(''); break;

      case 'obrisi-feedback':
        snapshot(); t.feedback.splice(j, 1); break;

      /* --- pravila / napomene / legenda --- */
      case 'dodaj-pravilo':
        snapshot(); plan.pravilaProgresije.push(''); break;

      case 'obrisi-pravilo':
        snapshot(); plan.pravilaProgresije.splice(i, 1); break;

      case 'gore-pravilo':
        if (i === 0) return;
        snapshot(); pomeri(plan.pravilaProgresije, i, i - 1); break;

      case 'dole-pravilo':
        if (i >= plan.pravilaProgresije.length - 1) return;
        snapshot(); pomeri(plan.pravilaProgresije, i, i + 1); break;

      case 'dodaj-napomenu':
        snapshot(); plan.napomene.push(''); break;

      case 'obrisi-napomenu':
        snapshot(); plan.napomene.splice(i, 1); break;

      case 'dodaj-legendu':
        snapshot(); plan.legenda.push({ pojam: '', opis: '' }); break;

      case 'obrisi-legendu':
        snapshot(); plan.legenda.splice(i, 1); break;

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

  function otvoriUvoz() {
    modal('Uvoz plana treninga', '' +
      '<div class="tabs">' +
        '<button class="tab on" data-tab="json">JSON</button>' +
        '<button class="tab" data-tab="tekst">Običan tekst</button>' +
      '</div>' +
      '<div data-pane="json">' +
        '<p class="hint">Zalepi JSON u formatu opisanom u <code>SPEC.md</code>. ' +
        'Taj fajl daj svojim drugim botovima da ti vraćaju plan u tačno ovom obliku.</p>' +
        '<textarea class="paste" id="uvozJson" placeholder=\'{ "klijent": { "ime": "…" }, "treninzi": [ … ] }\'></textarea>' +
      '</div>' +
      '<div data-pane="tekst" hidden>' +
        '<p class="hint">Format:<br>' +
        '<code>KLIJENT: Ime</code> · <code>PARAMETRI: Full Body | 3x nedeljno | Dupla progresija</code><br>' +
        '<code># TRENING 1 | Full Body A | Ponedeljak</code><br>' +
        '<code>## Leg press 45 stepeni | 3 min | napomena</code><br>' +
        '<code>Serija 1 | 8-12 | RPE 7</code> · <code>Zamena: Goblet squat</code><br>' +
        '<code>1. Prvi korak izvedbe…</code></p>' +
        '<textarea class="paste" id="uvozTekst" placeholder="Zalepi tekst plana…"></textarea>' +
      '</div>',
      '<button class="btn" data-close>Otkaži</button>' +
      '<button class="btn primary" data-uvezi>Uvezi i popuni</button>',
      'wide');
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

    var vol = WS.volumen(plan);
    toast('Uvezeno: ' + plan.treninzi.length + ' treninga, ' + vol.radneUkupno + ' radnih serija');

    var up = WS.upozorenja(plan);
    if (up.poruke.length) {
      setTimeout(function () { otvoriUpozorenja(up.poruke); }, 400);
    }
  }

  function otvoriUpozorenja(poruke) {
    var h = '<p class="hint">Plan je uvezen. Ovo fali ili ne štima - možeš da dopuniš ' +
            'direktno u dokumentu, ništa nije blokirano.</p><ul class="bul">';
    poruke.forEach(function (x) { h += '<li>' + UI.esc(x) + '</li>'; });
    h += '</ul>';
    modal('Provera plana (' + poruke.length + ')', h);
  }

  /* ---------- ŠABLONI ---------- */

  function otvoriSablone() {
    var s = IO.sabloni();
    var h = '<p class="hint">Šabloni čuvaju ceo plan. Koristi ih kao polaznu tačku za novog klijenta.</p>';
    h += '<div class="list">';
    if (!s.length) h += '<div class="empty">Još nema sačuvanih šablona.</div>';
    s.forEach(function (x) {
      h += '<div class="row">' +
        '<div class="grow"><b>' + UI.esc(x.naziv) + '</b>' +
          '<div class="meta">' + UI.esc(x.datum) + ' · ' + x.plan.treninzi.length + ' treninga</div></div>' +
        '<button class="mini add" data-ucitaj-sablon="' + x.id + '">učitaj</button>' +
        '<button class="mini danger" data-obrisi-sablon="' + x.id + '">×</button>' +
      '</div>';
    });
    h += '</div>';
    modal('Šabloni', h,
      '<button class="btn" data-close>Zatvori</button>' +
      '<button class="btn primary" data-nov-sablon>Sačuvaj trenutni plan kao šablon</button>');
  }

  /* ---------- BIBLIOTEKA VEŽBI ---------- */

  function otvoriBiblioteku(ciljTrening) {
    var b = IO.sveVezbe();
    var h = '<p class="hint">Ugrađene vežbe i one koje si ti sačuvao. ' +
            'Klikni "↓ sačuvaj" na bilo kojoj vežbi u planu da je dodaš ovde.</p>';
    h += '<div class="list">';
    if (!b.length) h += '<div class="empty">Biblioteka je prazna.</div>';
    b.forEach(function (x, idx) {
      var grupe = (x.grupe || []).map(function (g) {
        return g.g + (g.udeo !== 1 ? ' (' + g.udeo + ')' : '');
      }).join(', ');
      h += '<div class="row">' +
        '<div class="grow"><b>' + UI.esc(x.naziv) + '</b>' +
          '<div class="meta">' + UI.esc(grupe) + ' · ' +
            (x.slozena ? 'složena' : 'izolacija') +
            (x.moja ? ' · tvoja' : '') + '</div></div>' +
        (ciljTrening != null
          ? '<button class="mini add" data-ubaci="' + idx + '" data-cilj="' + ciljTrening + '">ubaci</button>'
          : '') +
        (x.moja ? '<button class="mini danger" data-obrisi-vezbu="' + x.id + '">×</button>' : '') +
      '</div>';
    });
    h += '</div>';
    modal('Biblioteka vežbi', h);
  }

  /* ---------- KLIJENTI ---------- */

  function otvoriKlijente() {
    var kl = IO.klijenti();
    var h = '<p class="hint">Sačuvani planovi po klijentu. Otvori prošli blok i samo ga izmeni.</p>';
    h += '<div class="list">';
    if (!kl.length) h += '<div class="empty">Još nema sačuvanih klijenata.</div>';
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
      '<button class="btn primary" data-sacuvaj-klijenta>Sačuvaj trenutni plan</button>');
  }

  /* ---------- MIŠIĆNE GRUPE VEŽBE ---------- */

  function otvoriGrupe(i, j) {
    var v = plan.treninzi[i].vezbe[j];
    var h = '<p class="hint">Ovo određuje kako se vežba broji u tabeli nedeljnog volumena. ' +
            'Udeo <b>1</b> = sve serije se broje toj grupi, <b>0.5</b> = pola serija ' +
            '(npr. rumunsko mrtvo dizanje: gluteus 1, zadnja loža 0.5).</p>';
    h += '<div class="list" id="grupeLista">';
    v.grupe.forEach(function (g, k) {
      h += '<div class="row">' +
        '<input class="f grow" data-grupa="' + k + '" value="' + UI.esc(g.g) + '" placeholder="Naziv grupe">' +
        '<input class="f" style="width:70px" type="number" step="0.25" min="0" max="1" ' +
          'data-udeo="' + k + '" value="' + g.udeo + '">' +
        '<button class="mini danger" data-obrisi-grupu="' + k + '">×</button>' +
      '</div>';
    });
    h += '</div>';
    h += '<div style="margin-top:8px">' +
      '<button class="mini add" data-dodaj-grupu>+ grupa</button></div>';
    h += '<div class="field" style="margin-top:16px;max-width:280px">' +
      '<label>Skok kilaže (kg)</label>' +
      '<input type="number" step="0.5" id="gSkok" value="' + v.skok + '">' +
      '<p class="hint" style="margin-top:4px">Složene vežbe idu +2.5 kg. ' +
      'Za mašinu upiši njen najmanji mogući skok.</p></div>';
    h += '<label class="check"><input type="checkbox" id="gSlozena"' +
         (v.slozena ? ' checked' : '') + '> Složena (višezglobna) vežba</label>';

    modal('Mišićne grupe - ' + v.naziv, h,
      '<button class="btn" data-close>Otkaži</button>' +
      '<button class="btn primary" data-snimi-grupe="' + i + '.' + j + '">Sačuvaj</button>');
  }

  /* ---------- TABELA ZA KLIJENTA (Google Sheets) ---------- */

  function otvoriSheets() {
    var url = IO.adresaSkripta();
    var ime = (plan.klijent.ime || '').trim();
    var brV = plan.treninzi.reduce(function (a, t) { return a + t.vezbe.length; }, 0);
    var brS = plan.treninzi.reduce(function (a, t) { return a + WS.serijaUTreningu(t); }, 0);

    var h = '<p class="hint">Pravi Google tabelu u <b>tvom</b> Drive-u koju ' +
      'klijentkinja popunjava sa telefona - bez naloga i bez prijave. ' +
      'Ti vidiš svaku izmenu čim je upiše.</p>';

    if (!ime) {
      h += '<div class="note bad"><span class="lbl">Fali ime klijenta</span>' +
        'Tabela se imenuje po klijentu, pa prvo popuni <b>Ime i prezime</b> ' +
        'u dokumentu.</div>';
    } else {
      h += '<div class="note"><span class="lbl">Napraviće se</span>' +
        '<b>DPX - ' + UI.esc(ime) + ' - Trening - ' + oznakaBloka() + '</b><br>' +
        plan.treninzi.length + ' treninga &nbsp;·&nbsp; ' + brV + ' vežbi &nbsp;·&nbsp; ' +
        brS + ' serija &nbsp;·&nbsp; ' + (plan.nedelja || 8) + ' nedelja<br>' +
        '<span class="fine">Ide u: Moj disk / DPX Klijenti / ' + UI.esc(ime) + ' /</span>' +
        '</div>';
    }

    h += '<h4 style="margin:18px 0 6px;font-size:13px">Adresa skripta</h4>';
    h += '<p class="hint">Unosi se samo prvi put. Uputstvo kako se dobija je u ' +
      '<code>_REFERENCA/google/UPUTSTVO.md</code>.</p>';
    h += '<input class="f" id="shUrl" style="border:1px solid var(--line);' +
      'border-radius:6px;padding:9px 11px" placeholder="https://script.google.com/macros/s/…/exec" ' +
      'value="' + UI.esc(url) + '">';
    h += '<div style="margin-top:8px">' +
      '<button class="mini add" data-sh-sacuvaj>Sačuvaj adresu</button>' +
      (url ? ' <button class="mini" data-sh-proveri>Proveri vezu</button>' : '') +
      '</div>';

    if (!url) {
      h += '<div class="note warn" style="margin-top:14px">' +
        '<span class="lbl">Prvo podešavanje</span>' +
        'Dok ne uneseš adresu, dugme za pravljenje tabele ne radi. ' +
        'Postavljanje traje 10–15 minuta i radi se jednom. ' +
        'Ne treba nikakav ključ ni plaćanje.</div>';
    }

    modal('Tabela za klijenta', h,
      '<button class="btn" data-close>Zatvori</button>' +
      (url && ime ? '<button class="btn primary" data-sh-napravi>Napravi tabelu</button>' : ''));
  }

  /* oznaka bloka: 2026-08 iz datuma plana, inace tekuci mesec */
  function oznakaBloka() {
    if (plan.oznakaBloka) return plan.oznakaBloka;
    var d = new Date();
    var m = String(plan.klijent.datum || '').match(/(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{4})/);
    if (m) d = new Date(+m[3], +m[2] - 1, +m[1]);
    var mm = String(d.getMonth() + 1);
    if (mm.length < 2) mm = '0' + mm;
    return d.getFullYear() + '-' + mm;
  }

  /* ---------- KALKULATOR PROGRESIJE (trenerski alat) ---------- */

  /* ---------- KALKULATOR PROGRESIJE (trenerski alat) ---------- */

  function otvoriProgresiju(i, j) {
    var v = plan.treninzi[i].vezbe[j];
    var r = WS.raspon((v.serije[0] || {}).ponavljanja || '8-12');
    var ist = IO.istorija(plan.klijent.ime, v.naziv);
    zadnjiKorak = null;

    var h = '<p class="hint">Ovo je <b>tvoj</b> alat - ne ide u PDF. ' +
      'Upiši šta je klijentkinja stvarno odradila prošli trening, ' +
      'pa ti alat kaže šta je sledeći cilj po pravilima duple progresije.</p>';

    h += '<div class="note"><span class="lbl">Vežba</span><b>' + UI.esc(v.naziv) + '</b><br>' +
      'Raspon ponavljanja ' + r.min + '–' + r.max + ' &nbsp;·&nbsp; ' +
      v.serije.length + ' ' + (v.serije.length === 1 ? 'serija' : 'serije') + ' &nbsp;·&nbsp; ' +
      (v.slozena ? 'složena, skok ' : 'izolacija, skok ') + v.skok + ' kg</div>';

    h += '<div class="field" style="max-width:200px;margin-top:14px">' +
      '<label>Kilaža prošlog treninga</label>' +
      '<input type="number" step="0.5" id="pKg" value="' +
        (ist.length ? ist[0].kg : '') + '" placeholder="npr. 40"></div>';

    h += '<h4 style="margin:16px 0 6px;font-size:13px">Odrađena ponavljanja po seriji</h4>' +
         '<div class="grid3">';
    v.serije.forEach(function (s, k) {
      h += '<div class="field"><label>Serija ' + (k + 1) + '</label>' +
        '<input type="number" class="pPon" id="pPon' + k + '" placeholder="' + r.max + '"></div>';
    });
    h += '</div>';

    h += '<div class="field" style="max-width:200px;margin-top:10px">' +
      '<label>Najviši RPE u vežbi</label>' +
      '<input type="number" step="0.5" id="pRpe" value="8"></div>';

    h += '<div id="pRez" style="margin-top:16px"></div>';

    if (ist.length) {
      h += '<h4 style="margin:20px 0 6px;font-size:13px">Istorija (' + UI.esc(plan.klijent.ime || 'bez imena') + ')</h4>';
      h += '<table class="t"><thead><tr><th>Datum</th><th>Kilaža</th>' +
           '<th>Odrađeno</th><th>RPE</th></tr></thead><tbody>';
      ist.forEach(function (x) {
        h += '<tr><td>' + UI.esc(x.datum) + '</td><td>' + UI.esc(x.kg) + ' kg</td>' +
             '<td>' + UI.esc((x.ponavljanja || []).join(' / ')) + '</td>' +
             '<td>' + UI.esc(x.rpe) + '</td></tr>';
      });
      h += '</tbody></table>';
    }

    modal('Progresija - ' + v.naziv, h,
      '<button class="btn" data-close>Zatvori</button>' +
      '<button class="btn" data-izracunaj="' + i + '.' + j + '">Izračunaj</button>' +
      '<button class="btn primary" data-primeni-korak="' + i + '.' + j + '">Izračunaj i upiši u plan</button>');
  }

  function citajUnos() {
    var pon = [];
    modalBox.querySelectorAll('.pPon').forEach(function (el) {
      if (el.value !== '') pon.push(WS.n(el.value));
    });
    return {
      kg: WS.n(modalBox.querySelector('#pKg').value),
      ponavljanja: pon,
      rpe: WS.n(modalBox.querySelector('#pRpe').value, 8)
    };
  }

  function prikaziKorak(v, korak) {
    var boja = korak.akcija === 'dizi' ? 'ok'
             : korak.akcija === 'ponovi' ? 'warn'
             : korak.akcija === 'nedovoljno' ? 'bad' : '';
    var naslov = { dizi: 'Diži kilažu', dodaj: 'Dodaj ponavljanje',
                   ponovi: 'Ponovi isto', nedovoljno: 'Fale podaci' }[korak.akcija];

    var h = '<div class="note ' + boja + '"><span class="lbl">Sledeći trening</span>' +
      '<b style="font-size:15px">' + naslov + '</b><br>';
    if (korak.akcija !== 'nedovoljno') {
      h += '<b>' + UI.fmt(korak.kg) + ' kg &nbsp;×&nbsp; ' + korak.ciljPonavljanja +
           ' ponavljanja</b> u svakoj od ' + v.serije.length + ' serija<br>';
    }
    h += UI.esc(korak.obrazlozenje) + '</div>';
    modalBox.querySelector('#pRez').innerHTML = h;
  }

  /* ---------- ALATI: deload / devolume ---------- */

  function otvoriAlate(i) {
    var t = plan.treninzi[i];
    var ser = WS.serijaUTreningu(t);

    modal('Alati - ' + t.naziv, '' +
      '<p class="hint">Trenutno: <b>' + t.vezbe.length + ' vežbi, ' + ser + ' radnih serija</b></p>' +

      '<h4 style="margin:16px 0 6px;font-size:13px">1 · Deload nedelja</h4>' +
      '<p class="hint">Seče <b>oboje</b>: broj serija na pola I kilažu na zadati procenat. ' +
      'RPE pada na 6. Kilaža se menja samo tamo gde je već upisana.</p>' +
      '<div class="field" style="max-width:220px"><label>Procenat kilaže (%)</label>' +
        '<input type="number" id="aProcenat" value="70"></div>' +
      '<button class="btn primary" data-deload="' + i + '">Napravi deload</button>' +

      '<h4 style="margin:22px 0 6px;font-size:13px">2 · Devolume</h4>' +
      '<p class="hint">Smanjuje samo broj serija, kilaža ostaje ista. ' +
      'Za nedelje kad oporavak zaostaje, a snaga je tu.</p>' +
      '<div class="field" style="max-width:220px"><label>Zadržati serija (%)</label>' +
        '<input type="number" id="aDevol" value="70"></div>' +
      '<button class="btn primary" data-devolume="' + i + '">Smanji volumen</button>' +

      '<h4 style="margin:22px 0 6px;font-size:13px">3 · Vrati na pun volumen</h4>' +
      '<p class="hint">Skida oznaku deload nedelje sa ovog treninga. ' +
      'Serije i kilažu vrati preko <b>← Vrati</b> (Ctrl+Z) ili ručno.</p>' +
      '<button class="btn" data-skini-deload="' + i + '">Skini oznaku deload</button>',
      '<button class="btn" data-close>Zatvori</button>');
  }

  /* ---------- klik unutar modala ---------- */

  function naKlikModal(e) {
    var t = e.target;
    if (t === modalBg || t.hasAttribute('data-close')) return zatvori();

    if (t.classList.contains('tab')) {
      var name = t.getAttribute('data-tab');
      modalBox.querySelectorAll('.tab').forEach(function (x) { x.classList.toggle('on', x === t); });
      modalBox.querySelectorAll('[data-pane]').forEach(function (p) {
        p.hidden = p.getAttribute('data-pane') !== name;
      });
      return;
    }

    if (t.hasAttribute('data-uvezi')) return uveziIzModala();

    /* --- sabloni --- */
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

    /* --- biblioteka vezbi --- */
    var ub = t.getAttribute('data-ubaci');
    if (ub) {
      var cilj = +t.getAttribute('data-cilj');
      var bib = IO.sveVezbe()[+ub];
      if (bib && plan.treninzi[cilj]) {
        snapshot();
        plan.treninzi[cilj].vezbe.push(WS.izBiblioteke(bib, 2));
        UI.render(); cuvaj(); zatvori(); toast('Ubačeno: ' + bib.naziv);
      }
      return;
    }
    var ov = t.getAttribute('data-obrisi-vezbu');
    if (ov) { IO.obrisiVezbu(ov); otvoriBiblioteku(); return; }

    /* --- klijenti --- */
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

    /* --- grupe --- */
    if (t.hasAttribute('data-dodaj-grupu')) {
      var lista = modalBox.querySelector('#grupeLista');
      var k = lista.querySelectorAll('.row').length;
      var row = document.createElement('div');
      row.className = 'row';
      row.innerHTML =
        '<input class="f grow" data-grupa="' + k + '" value="" placeholder="Naziv grupe">' +
        '<input class="f" style="width:70px" type="number" step="0.25" min="0" max="1" ' +
          'data-udeo="' + k + '" value="1">' +
        '<button class="mini danger" data-obrisi-grupu="' + k + '">×</button>';
      lista.appendChild(row);
      return;
    }
    if (t.hasAttribute('data-obrisi-grupu')) {
      t.parentNode.remove();
      return;
    }
    var sg = t.getAttribute('data-snimi-grupe');
    if (sg) {
      var d = sg.split('.');
      var vg = plan.treninzi[+d[0]].vezbe[+d[1]];
      snapshot();
      var nove = [];
      modalBox.querySelectorAll('#grupeLista .row').forEach(function (row) {
        var naziv = row.querySelector('[data-grupa]').value.trim();
        var udeo = WS.n(row.querySelector('[data-udeo]').value, 1);
        if (naziv) nove.push({ g: naziv, udeo: udeo });
      });
      vg.grupe = nove.length ? nove : [{ g: 'Ostalo', udeo: 1 }];
      vg.skok = WS.n(modalBox.querySelector('#gSkok').value, 2.5);
      vg.slozena = modalBox.querySelector('#gSlozena').checked;
      UI.render(); cuvaj(); zatvori(); toast('Grupe sačuvane');
      return;
    }

    /* --- progresija --- */
    var iz = t.getAttribute('data-izracunaj');
    if (iz) {
      var di = iz.split('.');
      var vi = plan.treninzi[+di[0]].vezbe[+di[1]];
      zadnjiKorak = WS.sledeciKorak(vi, citajUnos());
      prikaziKorak(vi, zadnjiKorak);
      return;
    }

    var pk = t.getAttribute('data-primeni-korak');
    if (pk) {
      var dp = pk.split('.');
      var tr = plan.treninzi[+dp[0]];
      var vp = tr.vezbe[+dp[1]];
      var unos = citajUnos();
      var korak = WS.sledeciKorak(vp, unos);
      if (korak.akcija === 'nedovoljno') {
        prikaziKorak(vp, korak);
        return toast('Upiši kilažu i bar jedno odrađeno ponavljanje', true);
      }
      snapshot();
      WS.primeni(vp, korak);
      IO.upisiUDnevnik(plan.klijent.ime, vp.naziv, unos);
      UI.render(); cuvaj(); zatvori();
      toast(vp.naziv + ': ' + UI.fmt(korak.kg) + ' kg × ' + korak.ciljPonavljanja + ' ponavljanja');
      return;
    }

    /* --- tabela za klijenta --- */
    if (t.hasAttribute('data-sh-sacuvaj')) {
      var nova = modalBox.querySelector('#shUrl').value.trim();
      if (nova && !/^https:\/\/script\.google\.com\//.test(nova)) {
        return toast('Adresa mora da počinje sa https://script.google.com/', true);
      }
      IO.sacuvajAdresuSkripta(nova);
      toast(nova ? 'Adresa sačuvana' : 'Adresa obrisana');
      otvoriSheets();
      return;
    }

    if (t.hasAttribute('data-sh-proveri')) {
      window.open(IO.adresaSkripta(), '_blank');
      toast('Ako u novom tabu piše „DPX veza radi", sve je u redu');
      return;
    }

    if (t.hasAttribute('data-sh-napravi')) {
      var r = IO.posaljiUSheets(plan);
      if (!r.ok) return toast(r.greska, true);
      zatvori();
      toast('Tabela se pravi - link je u novom tabu');
      return;
    }

    /* --- deload / devolume --- */
    var dl = t.getAttribute('data-deload');
    if (dl) {
      var td = plan.treninzi[+dl];
      var proc = WS.n(modalBox.querySelector('#aProcenat').value, 70) / 100;
      snapshot();
      var pre = WS.serijaUTreningu(td);
      WS.deload(td, proc);
      UI.render(); cuvaj(); zatvori();
      toast('Deload: ' + pre + ' → ' + WS.serijaUTreningu(td) + ' serija, kilaža na ' +
            Math.round(proc * 100) + '%');
      return;
    }

    var dv = t.getAttribute('data-devolume');
    if (dv) {
      var tv = plan.treninzi[+dv];
      var pd = WS.n(modalBox.querySelector('#aDevol').value, 70) / 100;
      snapshot();
      var preV = WS.serijaUTreningu(tv);
      WS.devolume(tv, pd);
      UI.render(); cuvaj(); zatvori();
      toast('Devolume: ' + preV + ' → ' + WS.serijaUTreningu(tv) + ' serija, kilaža nedirnuta');
      return;
    }

    var sd = t.getAttribute('data-skini-deload');
    if (sd) {
      snapshot();
      delete plan.treninzi[+sd].deload;
      UI.render(); cuvaj(); zatvori(); toast('Oznaka deload skinuta');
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
        plan = WS.prazanPlan();
        plan.klijent.datum = IO.danas();
        UI.setPlan(plan); UI.render(); cuvaj();
        toast('Nov plan');
        break;

      case 'uvoz':       otvoriUvoz(); break;
      case 'izvoz':      IO.izvoziPlan(plan); toast('JSON preuzet'); break;
      case 'sabloni':    otvoriSablone(); break;
      case 'biblioteka': otvoriBiblioteku(); break;
      case 'klijenti':   otvoriKlijente(); break;
      case 'provera':
        var up = WS.upozorenja(plan);
        if (!up.poruke.length) toast('Sve štima - nema šta da se dopuni');
        else otvoriUpozorenja(up.poruke);
        break;
      case 'dodaj-trening':
        snapshot();
        plan.treninzi.push(WS.prazanTrening(plan.treninzi.length + 1));
        UI.render(); cuvaj(); toast('Dodat trening');
        break;
      case 'sheets':     otvoriSheets(); break;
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
    var kljuc = 'dpx_trening_zasejano';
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
    if (!plan || !plan.treninzi) {
      plan = WS.prazanPlan();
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

    document.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
      if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) { e.preventDefault(); redo(); }
      if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); IO.sacuvajPlan(plan); toast('Sačuvano'); }
      if (e.key === 'Escape' && !modalBg.hidden) zatvori();
    });

    window.addEventListener('beforeunload', function () { IO.sacuvajPlan(plan); });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else { start(); }

})();
