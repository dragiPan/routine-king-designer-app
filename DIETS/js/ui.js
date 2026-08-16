/* ============================================================
   PRIKAZ / UREDJIVANJE  (ishrana)
   Dokument JESTE uredjivac - ono sto vidis je tacno ono sto se stampa.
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
    var v = DS.n(x);
    return (Math.round(v * 10) / 10).toString().replace('.0', '');
  }

  /* input koji izgleda kao tekst */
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
    var cls = 'f' + (opts.cls ? ' ' + opts.cls : '');
    return '<span class="fw">' +
      '<input class="' + cls + '" type="text"' +
        ' data-bind="' + path + '"' +
        (opts.num ? ' data-type="num"' : '') +
        ' value="' + esc(val) + '"' +
        ' placeholder="' + esc(opts.ph || '') + '">' +
      ogledalo(val, opts.cls) +
    '</span>';
  }

  function ta(path, val, opts) {
    opts = opts || {};
    var cls = 'f' + (opts.cls ? ' ' + opts.cls : '');
    return '<span class="fw">' +
      '<textarea class="' + cls + '" rows="1"' +
        ' data-bind="' + path + '"' +
        ' placeholder="' + esc(opts.ph || '') + '">' + esc(val) + '</textarea>' +
      ogledalo(val, opts.cls) +
    '</span>';
  }

  function btn(act, label, opts) {
    opts = opts || {};
    return '<button class="mini' + (opts.cls ? ' ' + opts.cls : '') + '"' +
      ' data-act="' + act + '"' +
      (opts.data || '') +
      ' title="' + esc(opts.title || label) + '">' + esc(label) + '</button>';
  }

  /* ---------- selektor namirnice ---------- */

  function selNamirnice(path, val) {
    var grupe = {};
    window.FOODS.forEach(function (f) {
      (grupe[f.grupa] = grupe[f.grupa] || []).push(f);
    });
    var h = '<select class="f" data-bind="' + path + '" data-type="food">';
    h += '<option value="">(ručno, bez baze)</option>';
    Object.keys(grupe).forEach(function (g) {
      h += '<optgroup label="' + esc(g) + '">';
      grupe[g].forEach(function (f) {
        h += '<option value="' + f.id + '"' + (f.id === val ? ' selected' : '') + '>' +
             esc(f.naziv) + '</option>';
      });
      h += '</optgroup>';
    });
    h += '</select>';
    return h;
  }

  /* ============================================================
     SEKCIJE
     ============================================================ */

  /* Datum se dopisuje samo ako postoji - bez ovoga u zaglavlju
     PDF-a stoji crta umesto datuma, sto izgleda kao greska. */
  function zaglavlje() {
    var k = plan.klijent;
    var d = esc(k.datum).trim();
    return '' +
      '<h1 class="doc-title">PLAN ISHRANE</h1>' +
      '<p class="doc-sub"><b>' + (esc(k.ime) || 'Klijent') + '</b>' +
      (d ? ' &nbsp;·&nbsp; ' + d : '') + '</p>';
  }

  function sekcijaKlijent() {
    var k = plan.klijent;
    return '' +
      '<h2 class="sec">Podaci o klijentu</h2>' +
      '<dl class="kv">' +
        '<dt>Ime klijenta</dt><dd>' + inp('klijent.ime', k.ime, { ph: 'Ime i prezime' }) + '</dd>' +
        '<dt>Datum plana</dt><dd>' + inp('klijent.datum', k.datum, { ph: 'dd.mm.gggg' }) + '</dd>' +
        '<dt>Napomene (alergije, ne voli, voli)</dt><dd>' +
          ta('klijent.napomene', k.napomene, { ph: 'ALERGIJA: … NE VOLI: … VOLI: …' }) + '</dd>' +
        '<dt>Cilj</dt><dd>' + ta('klijent.cilj', k.cilj, { ph: 'Mršavljenje / održavanje / masa…' }) + '</dd>' +
      '</dl>';
  }

  function sekcijaCiljevi() {
    var c = plan.ciljevi;
    var d = DS.dnevniCilj(plan);
    return '' +
      '<h2 class="sec">Dnevni makro ciljevi' +
        '<span class="h-actions">' +
          btn('alati', 'Alati (diet break, refeed…)', { cls: 'add' }) +
        '</span>' +
      '</h2>' +
      '<div class="macros">' +
        '<div class="macro"><span class="k">Proteini</span>' +
          '<span class="v">' + inp('ciljevi.proteini', fmt(c.proteini), { num: true, cls: 'num big' }) + '</span></div>' +
        '<div class="macro"><span class="k">Masti</span>' +
          '<span class="v">' + inp('ciljevi.masti', fmt(c.masti), { num: true, cls: 'num big' }) + '</span></div>' +
        '<div class="macro"><span class="k">Ugljeni hidrati</span>' +
          '<span class="v">' + inp('ciljevi.uh', fmt(c.uh), { num: true, cls: 'num big' }) + '</span></div>' +
        '<div class="macro kcal"><span class="k">Kalorije</span>' +
          '<span class="v" data-calc="dan:kcal">' + d.kcal + '</span></div>' +
      '</div>';
  }

  function sekcijaRaspored() {
    var d = DS.dnevniCilj(plan);
    var h = '' +
      '<h2 class="sec">Raspored obroka i ciljevi po obroku' +
        '<span class="h-actions">' + btn('dodaj-obrok', '+ obrok', { cls: 'add' }) + '</span>' +
      '</h2>' +
      '<table class="t"><thead><tr>' +
        '<th>Obrok</th><th>Okvirno vreme</th>' +
        '<th class="num">P</th><th class="num">M</th><th class="num">UH</th>' +
        '<th class="num">kcal</th><th>Napomena</th><th class="rowtools"></th>' +
      '</tr></thead><tbody>';

    plan.obroci.forEach(function (o, i) {
      var c = DS.ciljObroka(o);
      h += '<tr>' +
        '<td>' + inp('obroci.' + i + '.naziv', o.naziv, { cls: 'b' }) + '</td>' +
        '<td>' + inp('obroci.' + i + '.vreme', o.vreme, { ph: 'npr. doručak' }) + '</td>' +
        '<td class="num">' + inp('obroci.' + i + '.ciljP', fmt(o.ciljP), { num: true, cls: 'num' }) + '</td>' +
        '<td class="num">' + inp('obroci.' + i + '.ciljM', fmt(o.ciljM), { num: true, cls: 'num' }) + '</td>' +
        '<td class="num">' + inp('obroci.' + i + '.ciljUH', fmt(o.ciljUH), { num: true, cls: 'num' }) + '</td>' +
        '<td class="num calc" data-calc="obrok:' + i + ':kcal">' + c.kcal + '</td>' +
        '<td>' + inp('obroci.' + i + '.napomena', o.napomena) + '</td>' +
        '<td class="rowtools">' +
          btn('gore-obrok', '↑', { data: ' data-i="' + i + '"' }) +
          btn('dole-obrok', '↓', { data: ' data-i="' + i + '"' }) +
          btn('obrisi-obrok', '×', { cls: 'danger', data: ' data-i="' + i + '"' }) +
        '</td>' +
      '</tr>';
    });

    var z = DS.zbirObroka(plan);
    h += '<tr class="total">' +
      '<td colspan="2">Zbir</td>' +
      '<td class="num" data-calc="zbir:p">'  + fmt(z.p)  + '</td>' +
      '<td class="num" data-calc="zbir:m">'  + fmt(z.m)  + '</td>' +
      '<td class="num" data-calc="zbir:uh">' + fmt(z.uh) + '</td>' +
      '<td class="num" data-calc="zbir:kcal">' + z.kcal + '</td>' +
      '<td colspan="2" data-calc="zbir:ocena">' + ocenaZbira(z, d) + '</td>' +
    '</tr>';

    h += '</tbody></table>';
    return h;
  }

  function ocenaZbira(z, d) {
    var dp = z.p - d.p, dm = z.m - d.m, du = z.uh - d.uh, dk = z.kcal - d.kcal;
    if (!dp && !dm && !du) return '<span class="flag ok">poklapa se sa dnevnim ciljem</span>';
    var st = DS.ocena(z.kcal, d.kcal, 0.02);
    var delovi = [];
    if (dp) delovi.push((dp > 0 ? '+' : '') + fmt(dp) + ' P');
    if (dm) delovi.push((dm > 0 ? '+' : '') + fmt(dm) + ' M');
    if (du) delovi.push((du > 0 ? '+' : '') + fmt(du) + ' UH');
    if (dk) delovi.push((dk > 0 ? '+' : '') + dk + ' kcal');
    return '<span class="flag ' + st + '">odstupanje: ' + delovi.join(', ') + '</span>';
  }

  /* ---------- obrok ---------- */

  function sekcijaObrok(o, i) {
    var c = DS.ciljObroka(o);
    var h = '<section class="card meal pb" data-obrok="' + i + '">';

    h += '<div class="card-head">' +
      '<div class="grow"><h3 class="blk">' +
        inp('obroci.' + i + '.naziv', o.naziv, { cls: 'big' }) +
      '</h3></div>' +
      '<div class="tools">' +
        btn('dodaj-varijantu', '+ varijanta', { cls: 'add', data: ' data-i="' + i + '"' }) +
        btn('iz-biblioteke', 'iz biblioteke', { data: ' data-i="' + i + '"' }) +
      '</div>' +
    '</div>';

    h += '<div class="note"><span class="lbl">Ciljevi obroka</span>' +
      '<b>' + fmt(c.p) + ' g proteina &nbsp;·&nbsp; ' + fmt(c.m) + ' g masti &nbsp;·&nbsp; ' +
      fmt(c.uh) + ' g ugljenih hidrata &nbsp;·&nbsp; ' + c.kcal + ' kcal</b>' +
      (o.vreme ? '<br>Okvirno vreme: ' + esc(o.vreme) : '') +
      (o.napomena ? '<br>' + esc(o.napomena) : '') +
    '</div>';

    o.varijante.forEach(function (v, j) {
      h += varijanta(v, i, j, c);
    });

    h += '</section>';
    return h;
  }

  /* ---------- varijanta ---------- */

  function varijanta(v, i, j, cilj) {
    var base = 'obroci.' + i + '.varijante.' + j;
    var m = DS.makroiVarijante(v);

    var h = '<div class="variant">';

    h += '<div class="v-head">' +
      '<span class="v-num">Varijanta ' + (j + 1) + '</span>' +
      '<div class="grow">' + inp(base + '.naziv', v.naziv, { cls: 'b', ph: 'Naziv jela' }) + '</div>' +
      '<div class="tools">' +
        btn('uskladi', '⟳ uskladi gramaže', {
          cls: 'add', title: 'Automatski preračunaj gramaže da pogode cilj obroka',
          data: ' data-i="' + i + '" data-j="' + j + '"'
        }) +
        btn('u-biblioteku', '↓ sačuvaj', { data: ' data-i="' + i + '" data-j="' + j + '"' }) +
        btn('kopiraj-varijantu', '⧉', { title: 'Dupliraj', data: ' data-i="' + i + '" data-j="' + j + '"' }) +
        btn('gore-varijantu', '↑', { data: ' data-i="' + i + '" data-j="' + j + '"' }) +
        btn('dole-varijantu', '↓', { data: ' data-i="' + i + '" data-j="' + j + '"' }) +
        btn('obrisi-varijantu', '×', { cls: 'danger', data: ' data-i="' + i + '" data-j="' + j + '"' }) +
      '</div>' +
    '</div>';

    h += '<div class="v-body">';

    /* --- sastojci --- */
    h += '<table class="t"><thead><tr>' +
      '<th>Sastojak</th>' +
      '<th class="no-print">Namirnica iz baze</th>' +
      '<th class="num">Gramaža</th><th>Jed.</th>' +
      '<th class="num no-print">P</th><th class="num no-print">M</th><th class="num no-print">UH</th>' +
      '<th>Napomena</th><th class="rowtools"></th>' +
    '</tr></thead><tbody>';

    v.sastojci.forEach(function (s, k) {
      var sb = base + '.sastojci.' + k;
      var sm = DS.makroiSastojka(s);
      h += '<tr>' +
        '<td>' + inp(sb + '.naziv', s.naziv, { ph: 'naziv sastojka' }) + '</td>' +
        '<td class="no-print">' + selNamirnice(sb + '.foodId', s.foodId) + '</td>' +
        '<td class="num">' + inp(sb + '.gramaza', fmt(s.gramaza), { num: true, cls: 'num' }) + '</td>' +
        '<td>' + inp(sb + '.jedinica', s.jedinica, { cls: 'mid' }) + '</td>' +
        '<td class="num no-print calc' + (sm.poznato ? '' : ' locked') + '" data-calc="sast:' + i + ':' + j + ':' + k + ':p">' +
          (sm.poznato ? fmt(sm.p) : '–') + '</td>' +
        '<td class="num no-print calc' + (sm.poznato ? '' : ' locked') + '" data-calc="sast:' + i + ':' + j + ':' + k + ':m">' +
          (sm.poznato ? fmt(sm.m) : '–') + '</td>' +
        '<td class="num no-print calc' + (sm.poznato ? '' : ' locked') + '" data-calc="sast:' + i + ':' + j + ':' + k + ':uh">' +
          (sm.poznato ? fmt(sm.uh) : '–') + '</td>' +
        '<td>' + inp(sb + '.napomena', s.napomena, { ph: '' }) + '</td>' +
        '<td class="rowtools">' +
          btn('obrisi-sastojak', '×', { cls: 'danger', data: ' data-i="' + i + '" data-j="' + j + '" data-k="' + k + '"' }) +
        '</td>' +
      '</tr>';
    });

    h += '</tbody></table>';
    h += '<div class="no-print" style="margin:4px 0 2px">' +
      btn('dodaj-sastojak', '+ sastojak', { cls: 'add', data: ' data-i="' + i + '" data-j="' + j + '"' }) +
    '</div>';

    /* --- makroi varijante --- */
    var oc = {
      p:  DS.ocena(m.p,  cilj.p,  0.08),
      m:  DS.ocena(m.m,  cilj.m,  0.12),
      uh: DS.ocena(m.uh, cilj.uh, 0.08),
      k:  DS.ocena(m.kcal, cilj.kcal, 0.05)
    };

    h += '<div class="macros" data-calc="var:' + i + ':' + j + ':macros">' + makroBlok(m, cilj, oc) + '</div>';

    if (m.nepoznatih) {
      h += '<div class="note no-print" style="background:var(--warn-soft);border-color:var(--warn)">' +
        '<span class="lbl" style="color:var(--warn)">Pazi</span>' +
        m.nepoznatih + ' sastojak/sastojka nema podatke o makroima. ' +
        'Izaberi namirnicu iz baze u koloni "Namirnica iz baze", ili unesi makroe ručno.' +
      '</div>';
    }

    /* --- priprema --- */
    h += '<h2 class="sec" style="margin-top:14px">Priprema' +
      '<span class="h-actions">' +
        btn('dodaj-korak', '+ korak', { cls: 'add', data: ' data-i="' + i + '" data-j="' + j + '"' }) +
      '</span></h2>';

    h += '<div class="steps">';
    v.priprema.forEach(function (t, k) {
      h += '<div class="step">' +
        '<div class="n">' + (k + 1) + '</div>' +
        '<div class="txt">' + ta(base + '.priprema.' + k, t, { ph: 'Opis koraka…' }) + '</div>' +
        '<div class="tools">' +
          btn('gore-korak', '↑', { data: ' data-i="' + i + '" data-j="' + j + '" data-k="' + k + '"' }) +
          btn('dole-korak', '↓', { data: ' data-i="' + i + '" data-j="' + j + '" data-k="' + k + '"' }) +
          btn('obrisi-korak', '×', { cls: 'danger', data: ' data-i="' + i + '" data-j="' + j + '" data-k="' + k + '"' }) +
        '</div>' +
      '</div>';
    });
    h += '</div>';

    h += '</div></div>';
    return h;
  }

  function makroBlok(m, cilj, oc) {
    function d(stv, c) {
      var x = stv - c;
      if (!c) return '';
      if (Math.abs(x) < 0.5) return '';
      return '<span class="delta ' + DS.ocena(stv, c, 0.08) + '">' +
             (x > 0 ? '+' : '') + fmt(x) + '</span>';
    }
    return '' +
      '<div class="macro"><span class="k">Proteini</span><span class="v">' +
        fmt(m.p) + ' g' + d(m.p, cilj.p) + '</span></div>' +
      '<div class="macro"><span class="k">Masti</span><span class="v">' +
        fmt(m.m) + ' g' + d(m.m, cilj.m) + '</span></div>' +
      '<div class="macro"><span class="k">Ugljeni hidrati</span><span class="v">' +
        fmt(m.uh) + ' g' + d(m.uh, cilj.uh) + '</span></div>' +
      '<div class="macro kcal"><span class="k">Kalorije</span><span class="v">' +
        m.kcal + d(m.kcal, cilj.kcal) + '</span></div>';
  }

  function podnozje() {
    return '<div class="print-footer">' +
      '<span>' + esc(plan.klijent.ime || '') + ' &nbsp;·&nbsp; Plan ishrane</span>' +
      '<span>' + esc(plan.klijent.datum || '') + '</span>' +
    '</div>';
  }

  /* ============================================================
     GLAVNI RENDER
     ============================================================ */

  function render() {
    var h = '<div class="paper">';
    h += zaglavlje();
    h += sekcijaKlijent();
    h += sekcijaCiljevi();
    h += sekcijaRaspored();
    plan.obroci.forEach(function (o, i) { h += sekcijaObrok(o, i); });
    h += podnozje();
    h += '</div>';
    root.innerHTML = h;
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

  /* ============================================================
     OSVEZAVANJE SAMO RACUNSKIH POLJA (bez gubitka fokusa)
     ============================================================ */

  function osveziRacun() {
    var d = DS.dnevniCilj(plan);
    var z = DS.zbirObroka(plan);

    var nodes = root.querySelectorAll('[data-calc]');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      var p = el.getAttribute('data-calc').split(':');

      if (p[0] === 'dan' && p[1] === 'kcal') { el.textContent = d.kcal; }

      else if (p[0] === 'zbir') {
        if (p[1] === 'p')    el.textContent = fmt(z.p);
        if (p[1] === 'm')    el.textContent = fmt(z.m);
        if (p[1] === 'uh')   el.textContent = fmt(z.uh);
        if (p[1] === 'kcal') el.textContent = z.kcal;
        if (p[1] === 'ocena') el.innerHTML = ocenaZbira(z, d);
      }

      else if (p[0] === 'obrok') {
        var o = plan.obroci[+p[1]];
        if (o) el.textContent = DS.ciljObroka(o).kcal;
      }

      else if (p[0] === 'sast') {
        var oo = plan.obroci[+p[1]];
        if (!oo) continue;
        var vv = oo.varijante[+p[2]];
        if (!vv) continue;
        var ss = vv.sastojci[+p[3]];
        if (!ss) continue;
        var sm = DS.makroiSastojka(ss);
        el.textContent = sm.poznato ? fmt(sm[p[4]]) : '–';
        el.className = el.className.replace(' locked', '') + (sm.poznato ? '' : ' locked');
      }

      else if (p[0] === 'var' && p[3] === 'macros') {
        var o2 = plan.obroci[+p[1]];
        if (!o2) continue;
        var v2 = o2.varijante[+p[2]];
        if (!v2) continue;
        el.innerHTML = makroBlok(DS.makroiVarijante(v2), DS.ciljObroka(o2), {});
      }
    }

    /* naslov dokumenta */
    var t = root.querySelector('.doc-sub');
    if (t) {
      var dd = esc(plan.klijent.datum).trim();
      t.innerHTML = '<b>' + (esc(plan.klijent.ime) || 'Klijent') + '</b>' +
                    (dd ? ' &nbsp;·&nbsp; ' + dd : '');
    }
  }

  /* ============================================================
     API
     ============================================================ */

  return {
    init: function (el) { root = el; },
    setPlan: function (p) { plan = p; },
    getPlan: function () { return plan; },
    render: render,
    osveziRacun: osveziRacun,
    grow: grow,
    esc: esc,
    fmt: fmt
  };

})();
