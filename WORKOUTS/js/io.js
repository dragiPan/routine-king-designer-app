/* ============================================================
   CUVANJE, UVOZ, IZVOZ, SABLONI, BIBLIOTEKE (trening)
   ============================================================ */

window.IO = (function () {

  var K = {
    plan:     'dpx_trening_plan',
    sabloni:  'dpx_trening_sabloni',
    vezbe:    'dpx_trening_biblioteka_vezbi',
    klijenti: 'dpx_trening_klijenti'
  };

  /* ---------- localStorage ---------- */

  function get(key, def) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : def;
    } catch (e) { return def; }
  }

  function set(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); return true; }
    catch (e) { return false; }
  }

  /* ---------- tekuci plan ---------- */

  function sacuvajPlan(plan) { return set(K.plan, plan); }
  function ucitajPlan()      { return get(K.plan, null); }

  /* ---------- sabloni (ceo plan) ---------- */

  function sabloni() { return get(K.sabloni, []); }
  function sacuvajSablon(naziv, plan) {
    var s = sabloni().filter(function (x) { return x.naziv !== naziv; });
    s.unshift({ id: WS.uid(), naziv: naziv, datum: danas(),
                plan: JSON.parse(JSON.stringify(plan)) });
    set(K.sabloni, s);
    return s;
  }
  function obrisiSablon(id) {
    set(K.sabloni, sabloni().filter(function (x) { return x.id !== id; }));
  }

  /* ---------- biblioteka vezbi (tvoje dodate, uz ugradjene) ---------- */

  function mojeVezbe() { return get(K.vezbe, []); }

  function sacuvajVezbu(vezba) {
    var b = mojeVezbe();
    var kopija = {
      id: WS.uid(),
      naziv: vezba.naziv || 'Bez naziva',
      grupe: JSON.parse(JSON.stringify(vezba.grupe || [])),
      slozena: !!vezba.slozena,
      skok: WS.n(vezba.skok, 2.5),
      pauza: vezba.pauza || '',
      tempo: vezba.tempo || '',
      zamena: vezba.zamena || '',
      video: vezba.video || '',
      izvedba: (vezba.izvedba || []).slice(),
      moja: true
    };
    b = b.filter(function (x) { return x.naziv !== kopija.naziv; });
    b.unshift(kopija);
    set(K.vezbe, b);
    return b;
  }

  function obrisiVezbu(id) {
    set(K.vezbe, mojeVezbe().filter(function (x) { return x.id !== id; }));
  }

  /* ugradjene + tvoje, na jednom mestu */
  function sveVezbe() {
    return (window.EXERCISES || []).concat(mojeVezbe());
  }

  /* ---------- klijenti ---------- */

  function klijenti() { return get(K.klijenti, []); }
  function sacuvajKlijenta(plan) {
    var ime = (plan.klijent.ime || '').trim();
    if (!ime) return null;
    var k = klijenti().filter(function (x) { return x.ime !== ime; });
    k.unshift({
      id: WS.uid(), ime: ime,
      datum: plan.klijent.datum || danas(),
      izmenjeno: danas(),
      plan: JSON.parse(JSON.stringify(plan))
    });
    set(K.klijenti, k);
    return k;
  }
  function obrisiKlijenta(id) {
    set(K.klijenti, klijenti().filter(function (x) { return x.id !== id; }));
  }

  function danas() {
    var d = new Date();
    function p(x) { return (x < 10 ? '0' : '') + x; }
    return p(d.getDate()) + '.' + p(d.getMonth() + 1) + '.' + d.getFullYear();
  }

  /* ============================================================
     IZVOZ / UVOZ JSON FAJLA
     ============================================================ */

  function preuzmi(naziv, tekst) {
    var blob = new Blob([tekst], { type: 'application/json;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = naziv;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 300);
  }

  function izvoziPlan(plan) {
    var ime = (plan.klijent.ime || 'plan').replace(/[^\wčćžšđČĆŽŠĐ -]/g, '').trim() || 'plan';
    /* nedelja uvek prati Trajanje bloka, da izvezeni JSON ne nosi staru vrednost */
    plan.nedelja = brojNedelja(plan);
    preuzmi('plan-treninga-' + ime + '.json', JSON.stringify(plan, null, 2));
  }

  /* ============================================================
     UVOZ IZ JSON-a  (tolerantan: prihvata i skraceni oblik)
     ============================================================ */

  function niz(x) {
    if (x == null) return [];
    if (Array.isArray(x)) return x;
    return String(x).split(/\r?\n/).filter(function (s) { return s.trim(); });
  }

  function uvoziSeriju(s, i, ukupno) {
    if (typeof s === 'string') s = { ponavljanja: s };
    s = s || {};
    return {
      ponavljanja: String(s.ponavljanja || s.reps || '8-12'),
      rpe:         String(s.rpe == null ? (i === 0 && ukupno > 1 ? '7' : '8') : s.rpe),
      kg:          String(s.kg || ''),
      odradjeno:   String(s.odradjeno || ''),
      napomena:    String(s.napomena || '')
    };
  }

  function uvoziVezbu(v, i) {
    v = v || {};
    var bib = pogodiVezbu(v.naziv);
    var serije = Array.isArray(v.serije) ? v.serije : [];
    if (!serije.length) {
      var br = WS.n(v.brojSerija, 2);
      serije = [];
      for (var k = 0; k < br; k++) serije.push({});
    }
    var izvedba = niz(v.izvedba || v.tehnika);
    if (!izvedba.length && bib) izvedba = (bib.izvedba || []).slice();

    return {
      id: WS.uid(),
      naziv: String(v.naziv || ('Vežba ' + (i + 1))),
      grupe: Array.isArray(v.grupe) && v.grupe.length
               ? v.grupe.map(function (g) {
                   return typeof g === 'string'
                     ? { g: g, udeo: 1 }
                     : { g: String(g.g || g.grupa || 'Ostalo'), udeo: WS.n(g.udeo, 1) };
                 })
               : (bib ? JSON.parse(JSON.stringify(bib.grupe)) : [{ g: 'Ostalo', udeo: 1 }]),
      slozena: v.slozena != null ? !!v.slozena : (bib ? !!bib.slozena : false),
      skok:    WS.n(v.skok, bib ? WS.n(bib.skok, 2.5) : 2.5),
      pauza:   String(v.pauza || (bib ? bib.pauza : '') || '2 min'),
      komentar: String(v.komentar || v.napomena || ''),
      tempo:   String(v.tempo || (bib ? bib.tempo : '') || ''),
      zamena:  String(v.zamena || (bib ? bib.zamena : '') || ''),
      video:   String(v.video || v.link || (bib ? bib.video : '') || '').trim(),
      izvedba: izvedba.length ? izvedba : [''],
      serije:  serije.map(function (s, j) { return uvoziSeriju(s, j, serije.length); })
    };
  }

  function uvoziTrening(t, i) {
    t = t || {};
    var vezbe = (Array.isArray(t.vezbe) ? t.vezbe : []).map(uvoziVezbu);
    return {
      id: WS.uid(),
      naziv: String(t.naziv || ('TRENING ' + (i + 1))),
      fokus: String(t.fokus || ''),
      dan:   String(t.dan || ''),
      vezbe: vezbe.length ? vezbe : [WS.prazanaVezba(1)],
      feedback: niz(t.feedback)
    };
  }

  function izJson(tekst) {
    var d = typeof tekst === 'string' ? JSON.parse(tekst) : tekst;
    var p = WS.prazanPlan();

    if (d.klijent) {
      Object.keys(p.klijent).forEach(function (k) {
        if (d.klijent[k] != null) p.klijent[k] = String(d.klijent[k]);
      });
    }
    if (d.parametri) {
      Object.keys(p.parametri).forEach(function (k) {
        if (d.parametri[k] != null) p.parametri[k] = String(d.parametri[k]);
      });
    }

    if (Array.isArray(d.raspored) && d.raspored.length) {
      p.raspored = d.raspored.map(function (r) {
        return {
          dan: String(r.dan || ''), trening: String(r.trening || 'Odmor'),
          fokus: String(r.fokus || ''), napomena: String(r.napomena || '')
        };
      });
    }

    p.zagrevanje = niz(d.zagrevanje);
    if (!p.zagrevanje.length) p.zagrevanje = [''];

    if (Array.isArray(d.treninzi) && d.treninzi.length) {
      p.treninzi = d.treninzi.map(uvoziTrening);
    }

    p.pravilaProgresije = niz(d.pravilaProgresije);
    p.napomene = niz(d.napomene);

    p.primerProgresije = (Array.isArray(d.primerProgresije) ? d.primerProgresije : [])
      .map(function (r) {
        return {
          nedelja: String(r.nedelja || ''), kilaza: String(r.kilaza || ''),
          odradjeno: String(r.odradjeno || ''), rpe: String(r.rpe || ''),
          sledece: String(r.sledece || '')
        };
      });

    p.legenda = (Array.isArray(d.legenda) ? d.legenda : []).map(function (l) {
      return typeof l === 'string'
        ? { pojam: l.split(/\s*[=:]\s*/)[0], opis: l.split(/\s*[=:]\s*/).slice(1).join(' = ') }
        : { pojam: String(l.pojam || ''), opis: String(l.opis || '') };
    });

    if (d.nedelja) p.nedelja = WS.n(d.nedelja, 12);
    return p;
  }

  /* ============================================================
     PREPOZNAVANJE VEZBE IZ BIBLIOTEKE
     Isti pristup kao kod namirnica: cela rec, bez lazenja u sredinu
     druge reci, uz toleranciju na nastavke.
     ============================================================ */

  function normal(s) {
    return String(s || '')
      .toLowerCase()
      .replace(/č|ć/g, 'c').replace(/ž/g, 'z').replace(/š/g, 's').replace(/đ/g, 'd')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function reci(s) {
    return normal(s).split(/[^a-z0-9]+/).filter(function (x) { return x.length > 2; });
  }

  function oceni(nazivBaze, upit, upitReci) {
    var b = normal(nazivBaze);
    if (!b) return 0;
    if (b === upit) return 100;
    var s = 0;
    reci(b).forEach(function (w) {
      if (upitReci.indexOf(w) !== -1) { s += w.length + 2; return; }
      if (w.length >= 5) {
        for (var i = 0; i < upitReci.length; i++) {
          if (upitReci[i].indexOf(w) === 0) { s += w.length; return; }
        }
      }
    });
    return s;
  }

  function pogodiVezbu(naziv) {
    if (!naziv) return null;
    var t = normal(naziv), tr = reci(naziv);
    var best = null, bestScore = 0;
    sveVezbe().forEach(function (v) {
      var s = oceni(v.naziv, t, tr);
      (v.sin || []).forEach(function (k) {
        var x = oceni(k, t, tr);
        if (x > s) s = x;
      });
      if (s > bestScore) { bestScore = s; best = v; }
    });
    return bestScore >= 5 ? best : null;
  }

  /* ============================================================
     UVOZ IZ SLOBODNOG TEKSTA

       KLIJENT: Ime
       DATUM: 15.08.2026
       POL/GODINE: Ž / 28
       VISINA/TEZINA: 168 cm / 64 kg
       CILJ: ...
       STAŽ: ...
       NAPOMENE: ...
       PARAMETRI: Full Body | 3x nedeljno | Dupla progresija | 8-12 nedelja | 60-75 min | kardio

       RASPORED:
       - Ponedeljak | TRENING 1 | Full Body A | napomena
       - Utorak | Odmor

       ZAGREVANJE:
       1. 5 min bicikl umerenim tempom
       2. ...

       # TRENING 1 | Full Body A | Ponedeljak

       ## Leg press 45 stepeni | 3 min | komentar trenera
       Serija 1 | 8-12 | RPE 7
       Serija 2 | 8-12 | RPE 8
       Tempo: 2-0-1-0
       Zamena: Goblet squat
       1. Namesti sedište tako da...
       2. ...

       FEEDBACK:
       - Kako se trening osećao (1-10)

       PRAVILA PROGRESIJE:
       - ...

       LEGENDA:
       - RPE = subjektivna procena napora
     ============================================================ */

  function deli(red) {
    return red.split('|').map(function (x) { return x.trim(); });
  }

  function izTeksta(tekst) {
    var p = WS.prazanPlan();
    p.treninzi = [];
    p.zagrevanje = [];
    p.raspored = [];

    var linije = String(tekst || '').split(/\r?\n/);
    var sekcija = '';          // raspored | zagrevanje | feedback | pravila | legenda | napomene | primer
    var trening = null;
    var vezba = null;

    function zatvoriVezbu() {
      if (vezba && trening) {
        if (!vezba.izvedba.length) vezba.izvedba = [''];
        if (!vezba.serije.length) {
          vezba.serije = [WS.prazanaSerija('7'), WS.prazanaSerija('8')];
        }
        trening.vezbe.push(vezba);
      }
      vezba = null;
    }
    function zatvoriTrening() {
      zatvoriVezbu();
      if (trening) p.treninzi.push(trening);
      trening = null;
    }

    for (var i = 0; i < linije.length; i++) {
      var red = linije[i].trim();
      if (!red) continue;

      /* --- naslovi sekcija --- */
      var vel = red.toUpperCase();

      if (/^#{2}\s/.test(red)) {                       // ## vezba
        zatvoriVezbu();
        if (!trening) { trening = WS.prazanTrening(p.treninzi.length + 1); trening.vezbe = []; }
        var dv = deli(red.replace(/^#{2}\s*/, ''));
        var bib = pogodiVezbu(dv[0]);
        vezba = {
          id: WS.uid(),
          naziv: dv[0],
          grupe: bib ? JSON.parse(JSON.stringify(bib.grupe)) : [{ g: 'Ostalo', udeo: 1 }],
          slozena: bib ? !!bib.slozena : false,
          skok: bib ? WS.n(bib.skok, 2.5) : 2.5,
          pauza: dv[1] || (bib ? bib.pauza : '') || '2 min',
          komentar: dv[2] || '',
          tempo: bib ? bib.tempo : '',
          zamena: bib ? bib.zamena : '',
          video: bib ? (bib.video || '') : '',
          izvedba: [],
          serije: []
        };
        sekcija = 'vezba';
        continue;
      }

      if (/^#\s/.test(red)) {                          // # trening
        zatvoriTrening();
        var dt = deli(red.replace(/^#\s*/, ''));
        trening = WS.prazanTrening(p.treninzi.length + 1);
        trening.naziv = dt[0] || trening.naziv;
        trening.fokus = dt[1] || '';
        trening.dan = dt[2] || '';
        trening.vezbe = [];
        trening.feedback = [];
        sekcija = 'trening';
        continue;
      }

      if (/^RASPORED\s*:?$/.test(vel))            { sekcija = 'raspored';  continue; }
      if (/^ZAGREVANJE\s*:?$/.test(vel))          { sekcija = 'zagrevanje'; continue; }
      if (/^FEEDBACK/.test(vel))                  { zatvoriVezbu(); sekcija = 'feedback'; continue; }
      if (/^PRAVILA/.test(vel))                   { zatvoriTrening(); sekcija = 'pravila'; continue; }
      if (/^LEGENDA\s*:?$/.test(vel))             { zatvoriTrening(); sekcija = 'legenda'; continue; }
      if (/^NAPOMENE\s*:?$/.test(vel) && !/:.+/.test(red)) { zatvoriTrening(); sekcija = 'napomene'; continue; }

      /* --- polja zaglavlja: KLJUC: vrednost --- */
      var m = red.match(/^([A-Za-zČĆŽŠĐčćžšđ \/]+)\s*:\s*(.+)$/);
      if (m && sekcija !== 'vezba') {
        var kljuc = normal(m[1]).replace(/\s+/g, ' ');
        var val = m[2].trim();
        if (kljuc === 'klijent')                       { p.klijent.ime = val; continue; }
        if (kljuc === 'datum')                         { p.klijent.datum = val; continue; }
        if (/^pol/.test(kljuc))                        { p.klijent.polGodine = val; continue; }
        if (/^visina/.test(kljuc))                     { p.klijent.visinaTezina = val; continue; }
        if (kljuc === 'cilj')                          { p.klijent.cilj = val; continue; }
        if (/^staz/.test(kljuc))                       { p.klijent.staz = val; continue; }
        if (/^napomen/.test(kljuc) && sekcija !== 'napomene') { p.klijent.napomene = val; continue; }
        if (kljuc === 'parametri') {
          var d = deli(val);
          p.parametri.split = d[0] || p.parametri.split;
          p.parametri.frekvencija = d[1] || p.parametri.frekvencija;
          p.parametri.model = d[2] || p.parametri.model;
          p.parametri.trajanjeBloka = d[3] || p.parametri.trajanjeBloka;
          p.parametri.trajanjeTreninga = d[4] || p.parametri.trajanjeTreninga;
          p.parametri.kardio = d[5] || '';
          p.parametri.napomena = d[6] || '';
          continue;
        }
      }

      /* --- unutar vezbe --- */
      if (sekcija === 'vezba' && vezba) {
        if (/^serija/i.test(red)) {
          var ds = deli(red);
          var pon = (ds[1] || '8-12').replace(/ponavljanja?/i, '').trim();
          var rpe = (ds[2] || '').replace(/rpe/i, '').trim();
          vezba.serije.push({
            ponavljanja: pon || '8-12',
            rpe: rpe || (vezba.serije.length === 0 ? '7' : '8'),
            kg: '', odradjeno: '', napomena: ds[3] || ''
          });
          continue;
        }
        if (/^tempo\s*:/i.test(red))  { vezba.tempo  = red.replace(/^tempo\s*:\s*/i, ''); continue; }
        if (/^zamena\s*:/i.test(red)) { vezba.zamena = red.replace(/^zamena[^:]*:\s*/i, ''); continue; }
        if (/^(video|link)\s*:/i.test(red)) { vezba.video = red.replace(/^(video|link)\s*:\s*/i, '').trim(); continue; }
        if (/^pauza\s*:/i.test(red))  { vezba.pauza  = red.replace(/^pauza\s*:\s*/i, ''); continue; }
        if (/^grupe?\s*:/i.test(red)) {
          vezba.grupe = red.replace(/^grupe?\s*:\s*/i, '').split(',').map(function (g) {
            var mm = g.trim().match(/^(.+?)\s*\(?\s*([\d.,]+)\s*\)?$/);
            return mm && mm[2] && /[\d]/.test(mm[2])
              ? { g: mm[1].trim(), udeo: WS.n(mm[2], 1) }
              : { g: g.trim(), udeo: 1 };
          }).filter(function (g) { return g.g; });
          continue;
        }
        // numerisan korak izvedbe
        var k = red.match(/^\d+[.)]\s*(.+)$/);
        if (k) { vezba.izvedba.push(k[1]); continue; }
        if (/^-\s+/.test(red)) { vezba.izvedba.push(red.replace(/^-\s+/, '')); continue; }
        vezba.izvedba.push(red);
        continue;
      }

      /* --- liste po sekcijama --- */
      var stavka = red.replace(/^[-•*]\s*/, '').replace(/^\d+[.)]\s*/, '').trim();
      if (!stavka) continue;

      if (sekcija === 'raspored') {
        var dr = deli(stavka);
        p.raspored.push({ dan: dr[0] || '', trening: dr[1] || 'Odmor',
                          fokus: dr[2] || '', napomena: dr[3] || '' });
        continue;
      }
      if (sekcija === 'zagrevanje') { p.zagrevanje.push(stavka); continue; }
      if (sekcija === 'feedback' && trening) { trening.feedback.push(stavka); continue; }
      if (sekcija === 'pravila')  { p.pravilaProgresije.push(stavka); continue; }
      if (sekcija === 'napomene') { p.napomene.push(stavka); continue; }
      if (sekcija === 'legenda') {
        var dl = stavka.split(/\s*[=:]\s*/);
        p.legenda.push({ pojam: dl[0], opis: dl.slice(1).join(' = ') });
        continue;
      }
    }

    zatvoriTrening();

    if (!p.treninzi.length) p.treninzi = [WS.prazanTrening(1)];
    if (!p.zagrevanje.length) p.zagrevanje = [''];
    if (!p.raspored.length) p.raspored = WS.prazanPlan().raspored;

    return p;
  }

  /* ============================================================
     GOOGLE SHEETS - tabela koju klijentkinja popunjava

     Zasto forma a ne fetch(): stranica otvorena duplim klikom radi
     na file:// protokolu, gde pregledac blokira fetch ka spoljnoj
     adresi (CORS). Slanje preko <form target="_blank"> nije pod tim
     ogranicenjem - otvori se novi tab, skript odradi svoje i prikaze
     link. Zato ovo radi bez ijednog servera i bez instalacije.
     ============================================================ */

  var K_SKRIPT = 'dpx_trening_apps_script';

  /* Pol klijenta iz polja "Pol / godine": M / Muski = musko, ostalo = zensko.
     Isto pravilo kao jeMusko() u Kod.gs. Jedna skripta pravi obe verzije
     tabele, pa je adresa skripta samo jedna. */
  function polMuski(plan) {
    var t = String((plan && plan.klijent && plan.klijent.polGodine) || '').trim().toLowerCase();
    return /^(m(\s|\/|,|\.|$)|mu[sš]k|male|man\b)/.test(t);
  }

  /* Broj nedelja (kartica) u Google tabeli. Jedini izvor je polje
     "Trajanje bloka" u Parametrima - ono sto trener vidi i menja.
     "8 nedelja" = 8; raspon "8-12 nedelja" = gornja granica (12), da
     tabeli nikad ne fali nedelja. Ako u polju nema broja, ide stari
     plan.nedelja (JSON od bota), pa 8. Granica 1-20 kao u Kod.gs. */
  function brojNedelja(plan) {
    var t = String((plan && plan.parametri && plan.parametri.trajanjeBloka) || '');
    var brojevi = (t.match(/\d+/g) || []).map(Number).filter(function (x) { return x > 0; });
    var w = brojevi.length ? Math.max.apply(null, brojevi) : Number(plan && plan.nedelja);
    if (!(w > 0) || w > 20) w = 8;
    return Math.round(w);
  }

  function adresaSkripta() { return get(K_SKRIPT, ''); }

  function sacuvajAdresuSkripta(url) {
    url = String(url || '').trim();
    return set(K_SKRIPT, url);
  }

  /* Salje samo ono sto tabeli treba - ne ceo plan.
     Bez izvedbe, napomena i legende: to je u PDF-u. */
  function saziPlan(plan) {
    return {
      /* polGodine ide da bi skripta znala da li je tabela muska ili zenska */
      klijent: { ime: (plan.klijent && plan.klijent.ime) || '',
                 datum: (plan.klijent && plan.klijent.datum) || '',
                 polGodine: (plan.klijent && plan.klijent.polGodine) || '' },
      nedelja: brojNedelja(plan),
      oznakaBloka: plan.oznakaBloka || '',
      /* raspored ide da bi tabela dobila POSEBNU sekciju za svaki dan
         treninga - i kad se isti trening radi vise puta nedeljno */
      raspored: (plan.raspored || []).map(function (r) {
        return { dan: r.dan || '', trening: r.trening || '' };
      }),
      treninzi: (plan.treninzi || []).map(function (t) {
        return {
          naziv: t.naziv || '',
          /* feedback pitanja idu u tabelu, ispod poslednje vezbe treninga */
          feedback: (t.feedback || []).filter(function (x) { return String(x || '').trim(); }),
          vezbe: (t.vezbe || []).map(function (v) {
            return {
              naziv: v.naziv || '',
              serije: (v.serije || []).map(function (s) {
                return { ponavljanja: s.ponavljanja || '', rpe: s.rpe || '' };
              })
            };
          })
        };
      })
    };
  }

  function posaljiUSheets(plan) {
    var url = adresaSkripta();
    if (!url) return { ok: false, greska: 'Nije uneta adresa skripta.' };
    if (!/^https:\/\/script\.google\.com\//.test(url)) {
      return { ok: false, greska: 'Adresa mora da počinje sa https://script.google.com/' };
    }

    var f = document.createElement('form');
    f.method = 'POST';
    f.action = url;
    f.target = '_blank';
    f.style.display = 'none';

    var polje = document.createElement('input');
    polje.type = 'hidden';
    polje.name = 'data';
    polje.value = JSON.stringify(saziPlan(plan));
    f.appendChild(polje);

    document.body.appendChild(f);
    f.submit();
    setTimeout(function () { document.body.removeChild(f); }, 1000);
    return { ok: true };
  }

  /* ---------- javno ---------- */
  return {
    sacuvajPlan: sacuvajPlan, ucitajPlan: ucitajPlan,
    sabloni: sabloni, sacuvajSablon: sacuvajSablon, obrisiSablon: obrisiSablon,
    mojeVezbe: mojeVezbe, sacuvajVezbu: sacuvajVezbu, obrisiVezbu: obrisiVezbu,
    sveVezbe: sveVezbe, pogodiVezbu: pogodiVezbu,
    klijenti: klijenti, sacuvajKlijenta: sacuvajKlijenta, obrisiKlijenta: obrisiKlijenta,
    izvoziPlan: izvoziPlan, preuzmi: preuzmi,
    adresaSkripta: adresaSkripta, sacuvajAdresuSkripta: sacuvajAdresuSkripta,
    polMuski: polMuski, brojNedelja: brojNedelja, saziPlan: saziPlan,
    posaljiUSheets: posaljiUSheets,
    izJson: izJson, izTeksta: izTeksta,
    danas: danas
  };

})();
