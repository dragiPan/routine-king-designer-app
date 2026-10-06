/* ============================================================
   MODEL PODATAKA + RACUNSKI MOTOR (ishrana)
   ============================================================ */

window.DS = (function () {

  /* ---------- pomocne ---------- */

  function uid() {
    return 'x' + Math.random().toString(36).slice(2, 9);
  }

  function n(v, def) {
    var x = parseFloat(String(v == null ? '' : v).replace(',', '.'));
    return isFinite(x) ? x : (def === undefined ? 0 : def);
  }

  function r1(x) { return Math.round(x * 10) / 10; }
  function r0(x) { return Math.round(x); }

  /* kalorije iz makroa */
  function kcal(p, m, uh) {
    return r0(4 * n(p) + 9 * n(m) + 4 * n(uh));
  }

  /* ---------- prazan plan ---------- */

  function prazanObrok(i) {
    return {
      id: uid(),
      naziv: 'Obrok ' + i,
      vreme: '',
      ciljP: 40, ciljM: 20, ciljUH: 75,
      napomena: '',
      napomeneDodatne: [],
      varijante: [prazanaVarijanta(1)]
    };
  }

  function prazanaVarijanta(i) {
    return {
      id: uid(),
      naziv: 'Varijanta ' + i,
      sastojci: [],
      rucniMakroi: null,      // {p,m,uh} ako je korisnik iskljucio auto-racun
      priprema: ['']
    };
  }

  function prazanSastojak() {
    return {
      id: uid(),
      naziv: '',
      gramaza: 100,
      jedinica: 'g',
      napomena: '',
      foodId: null,
      per100: null,           // {p,m,uh} rucni unos ako namirnica nije u bazi
      fiksno: false           // true = ne skalira se pri auto-usaglasavanju gramaza
    };
  }

  function prazanPlan() {
    return {
      meta: { tip: 'ishrana', verzija: 1 },
      klijent: { ime: '', datum: '', napomene: '', cilj: '' },
      ciljevi: { kalorije: 2000, proteini: 150, masti: 60, uh: 200, autoKcal: true },
      obroci: [prazanObrok(1), prazanObrok(2), prazanObrok(3)],
      napomeneNaKraju: []
    };
  }

  /* ---------- baza namirnica ---------- */

  function nadjiNamirnicu(id) {
    if (!id) return null;
    var f = window.IO ? IO.sveNamirnice() : (window.FOODS || []);
    for (var i = 0; i < f.length; i++) if (f[i].id === id) return f[i];
    return null;
  }

  /* vrednosti na 100 g za dati sastojak (iz baze ili rucno unete) */
  function per100(s) {
    if (s.per100 && (s.per100.p || s.per100.m || s.per100.uh)) return s.per100;
    var f = nadjiNamirnicu(s.foodId);
    if (f) return { p: f.p, m: f.m, uh: f.uh };
    return null;
  }

  /* koliko grama je ovaj sastojak zapravo */
  function grama(s) {
    var g = n(s.gramaza);
    if (s.jedinica === 'kom') {
      var f = nadjiNamirnicu(s.foodId);
      var poKom = (f && f.kom) ? f.kom : 50;
      return g * poKom;
    }
    return g;
  }

  /* makroi jednog sastojka */
  function makroiSastojka(s) {
    var pv = per100(s);
    if (!pv) return { p: 0, m: 0, uh: 0, kcal: 0, poznato: false };
    var k = grama(s) / 100;
    var p = pv.p * k, m = pv.m * k, uh = pv.uh * k;
    return { p: p, m: m, uh: uh, kcal: kcal(p, m, uh), poznato: true };
  }

  /* makroi cele varijante */
  function makroiVarijante(v) {
    if (v.rucniMakroi) {
      var rm = v.rucniMakroi;
      return {
        p: n(rm.p), m: n(rm.m), uh: n(rm.uh),
        kcal: kcal(rm.p, rm.m, rm.uh),
        auto: false, nepoznatih: 0
      };
    }
    var p = 0, m = 0, uh = 0, nepoznatih = 0;
    for (var i = 0; i < v.sastojci.length; i++) {
      var s = v.sastojci[i];
      var mm = makroiSastojka(s);
      if (!mm.poznato) {
        // sastojak bez podataka se broji kao nepoznat samo ako ima gramazu
        if (n(s.gramaza) > 0 && s.naziv) nepoznatih++;
        continue;
      }
      p += mm.p; m += mm.m; uh += mm.uh;
    }
    return {
      p: r1(p), m: r1(m), uh: r1(uh),
      kcal: kcal(p, m, uh),
      auto: true, nepoznatih: nepoznatih
    };
  }

  /* ---------- ciljevi ---------- */

  function ciljObroka(o) {
    return {
      p: n(o.ciljP), m: n(o.ciljM), uh: n(o.ciljUH),
      kcal: kcal(o.ciljP, o.ciljM, o.ciljUH)
    };
  }

  /* zbir svih ciljeva po obrocima */
  function zbirObroka(plan) {
    var p = 0, m = 0, uh = 0;
    plan.obroci.forEach(function (o) {
      p += n(o.ciljP); m += n(o.ciljM); uh += n(o.ciljUH);
    });
    return { p: r1(p), m: r1(m), uh: r1(uh), kcal: kcal(p, m, uh) };
  }

  /* dnevni cilj (kcal se moze racunati automatski iz makroa) */
  function dnevniCilj(plan) {
    var c = plan.ciljevi;
    var auto = kcal(c.proteini, c.masti, c.uh);
    return {
      p: n(c.proteini), m: n(c.masti), uh: n(c.uh),
      kcal: c.autoKcal ? auto : n(c.kalorije),
      autoKcal: auto
    };
  }

  /* ocena odstupanja: koliko je X daleko od cilja */
  function ocena(stvarno, cilj, tolerancija) {
    var t = tolerancija || 0.05;
    if (!cilj) return 'ok';
    var d = Math.abs(stvarno - cilj) / cilj;
    if (d <= t) return 'ok';
    if (d <= t * 2.5) return 'warn';
    return 'bad';
  }

  /* ============================================================
     PROVERE KOJE SE PRIKAZUJU TRENERU
     Isto kao "Provera" u dizajneru treninga: podsetnik sta fali,
     ne blokada. Plan i dalje moze da se odstampa.
     ============================================================ */

  function upozorenja(plan) {
    var u = [];

    plan.obroci.forEach(function (o) {
      var ime = o.naziv || 'Obrok';

      if (!o.varijante.length) {
        u.push(ime + ': nema nijednu varijantu.');
        return;
      }

      o.varijante.forEach(function (v) {
        var vime = ime + ' / ' + (v.naziv || 'varijanta');

        if (!v.sastojci.length) {
          u.push(vime + ': nema nijedan sastojak.');
          return;
        }

        /* sastojak koji nije povezan sa bazom ne ulazi u makroe */
        var nepoznati = v.sastojci.filter(function (s) {
          return !s.foodId && !s.per100 && n(s.gramaza) > 0;
        });
        nepoznati.forEach(function (s) {
          u.push(vime + ': "' + (s.naziv || 'bez naziva') +
                 '" nije povezan sa bazom, pa se ne računa u makroe.');
        });

        if (!v.priprema.filter(function (x) { return (x || '').trim(); }).length) {
          u.push(vime + ': nema opis pripreme.');
        }

        /* Odstupanje od cilja obroka.
           Tolerancija je namerno labavija (10%, tj. javi se tek preko
           ~25% razlike) - kod hrane je +-10 g normalno i sa strogim
           pragom bi provera vikala na skoro svaku varijantu, pa bi se
           prestala citati. */
        var m = makroiVarijante(v);
        var c = ciljObroka(o);
        [['p', 'proteina'], ['m', 'masti'], ['uh', 'ugljenih hidrata']].forEach(function (par) {
          var k = par[0];
          if (!c[k]) return;
          if (ocena(m[k], c[k], 0.10) === 'bad') {
            u.push(vime + ': ' + par[1] + ' ' + r1(m[k]) + ' g, a cilj je ' +
                   r1(c[k]) + ' g. Probaj "Uskladi gramaže".');
          }
        });
      });
    });

    /* zbir ciljeva po obrocima vs dnevni cilj */
    var zbir = zbirObroka(plan);
    var dan = dnevniCilj(plan);
    [['p', 'Proteini'], ['m', 'Masti'], ['uh', 'Ugljeni hidrati']].forEach(function (par) {
      var k = par[0];
      if (!dan[k]) return;
      if (ocena(zbir[k], dan[k]) !== 'ok') {
        u.push(par[1] + ': zbir po obrocima je ' + r1(zbir[k]) +
               ' g, a dnevni cilj ' + r1(dan[k]) + ' g.');
      }
    });

    return { poruke: u, zbir: zbir, dan: dan };
  }

  /* ============================================================
     AUTO-USAGLASAVANJE GRAMAZA
     Skalira gramaze sastojaka tako da varijanta pogodi ciljne makroe.

     Algoritam:
       1. Svaki sastojak se klasifikuje po dominantnom makrou
          (koji makro nosi najvise njegovih kalorija).
       2. U vise prolaza se skalira grupa po grupa:
          proteinske namirnice -> P cilj
          UH namirnice        -> UH cilj (uzimajuci u obzir UH iz ostalih)
          masne namirnice     -> M cilj (uzimajuci u obzir M iz ostalih)
       3. Ponavlja se dok se ne priblizi (obicno 3-4 prolaza).

     Sastojci oznaceni `fiksno` se NE menjaju (npr. zacini, jaja u komadima).
     ============================================================ */

  function dominantniMakro(s) {
    var pv = per100(s);
    if (!pv) return null;
    var kp = pv.p * 4, km = pv.m * 9, kuh = pv.uh * 4;
    if (kp === 0 && km === 0 && kuh === 0) return null;
    if (kp >= km && kp >= kuh) return 'p';
    if (kuh >= km) return 'uh';
    return 'm';
  }

  function uskladiGramaze(v, cilj, opcije) {
    opcije = opcije || {};
    var korak = opcije.korakZaokruzivanja || 5;   // zaokruzi na 5 g
    var minG = 5, maxSkala = 6;

    // grupisi sastojke
    var grupe = { p: [], m: [], uh: [] };
    v.sastojci.forEach(function (s) {
      if (s.fiksno) return;
      if (s.jedinica === 'kom') return;           // komadi se ne skaliraju
      var d = dominantniMakro(s);
      if (d) grupe[d].push(s);
    });

    function ukupno() {
      var p = 0, m = 0, uh = 0;
      v.sastojci.forEach(function (s) {
        var mm = makroiSastojka(s);
        p += mm.p; m += mm.m; uh += mm.uh;
      });
      return { p: p, m: m, uh: uh };
    }

    function doprinos(grupa, makro) {
      var t = 0;
      grupa.forEach(function (s) { t += makroiSastojka(s)[makro]; });
      return t;
    }

    function skaliraj(grupa, faktor) {
      if (!isFinite(faktor) || faktor <= 0) return;
      faktor = Math.max(1 / maxSkala, Math.min(maxSkala, faktor));
      grupa.forEach(function (s) {
        var g = n(s.gramaza) * faktor;
        s.gramaza = Math.max(minG, Math.round(g / korak) * korak);
      });
    }

    var red = [
      { makro: 'p',  grupa: grupe.p,  cilj: n(cilj.p) },
      { makro: 'uh', grupa: grupe.uh, cilj: n(cilj.uh) },
      { makro: 'm',  grupa: grupe.m,  cilj: n(cilj.m) }
    ];

    for (var iter = 0; iter < 6; iter++) {
      red.forEach(function (r) {
        if (!r.grupa.length || !r.cilj) return;
        var sve = ukupno()[r.makro];
        var moj = doprinos(r.grupa, r.makro);
        var ostali = sve - moj;
        var treba = r.cilj - ostali;
        if (treba <= 0 || moj <= 0) return;
        skaliraj(r.grupa, treba / moj);
      });
    }

    /* Provera: koji makro NIJE mogao da se dostigne i zasto.
       Najcesci razlog: u receptu ne postoji nijedna namirnica koja
       nosi taj makro (npr. trazis 20 g masti u jelu bez izvora masti). */
    var rez = makroiVarijante(v);
    var imena = { p: 'proteina', m: 'masti', uh: 'ugljenih hidrata' };
    rez.nedostizni = [];

    red.forEach(function (r) {
      if (!r.cilj) return;
      var post = rez[r.makro];
      if (Math.abs(post - r.cilj) / r.cilj <= 0.10) return;
      rez.nedostizni.push({
        makro: r.makro,
        naziv: imena[r.makro],
        cilj: r.cilj,
        postignuto: r1(post),
        nemaIzvora: r.grupa.length === 0
      });
    });

    return rez;
  }

  /* ============================================================
     SKALIRANJE CELOG DANA
     Menja dnevne ciljeve i proporcionalno raspoređuje po obrocima.
     ============================================================ */

  function skalirajDnevno(plan, novi) {
    var stari = zbirObroka(plan);
    plan.ciljevi.proteini = n(novi.p);
    plan.ciljevi.masti    = n(novi.m);
    plan.ciljevi.uh       = n(novi.uh);
    plan.ciljevi.kalorije = kcal(novi.p, novi.m, novi.uh);

    var fp  = stari.p  ? n(novi.p)  / stari.p  : 1;
    var fm  = stari.m  ? n(novi.m)  / stari.m  : 1;
    var fuh = stari.uh ? n(novi.uh) / stari.uh : 1;

    plan.obroci.forEach(function (o) {
      o.ciljP  = r1(n(o.ciljP)  * fp);
      o.ciljM  = r1(n(o.ciljM)  * fm);
      o.ciljUH = r1(n(o.ciljUH) * fuh);
    });

    // popravi zaokruzivanje na poslednjem obroku da zbir bude tacan
    var z = zbirObroka(plan);
    var last = plan.obroci[plan.obroci.length - 1];
    if (last) {
      last.ciljP  = r1(n(last.ciljP)  + (n(novi.p)  - z.p));
      last.ciljM  = r1(n(last.ciljM)  + (n(novi.m)  - z.m));
      last.ciljUH = r1(n(last.ciljUH) + (n(novi.uh) - z.uh));
    }
  }

  /* DIET BREAK: podigni na odrzavanje.
     Protein ostaje isti, visak kalorija ide vecinom u UH. */
  function dietBreak(plan, kcalOdrzavanja, udeoUH) {
    var d = dnevniCilj(plan);
    var u = (udeoUH == null ? 0.75 : udeoUH);
    var razlika = n(kcalOdrzavanja) - d.kcal;
    if (razlika <= 0) return { p: d.p, m: d.m, uh: d.uh };
    var uhDodatak = (razlika * u) / 4;
    var mDodatak  = (razlika * (1 - u)) / 9;
    return { p: d.p, m: r1(d.m + mDodatak), uh: r1(d.uh + uhDodatak) };
  }

  /* REFEED: iste ili blago vise kalorije, UH gore, masti dole */
  function refeed(plan, kcalCilj) {
    var d = dnevniCilj(plan);
    var cilj = n(kcalCilj) || d.kcal;
    var noveMasti = Math.max(30, r1(d.m * 0.5));       // masti na pola, min 30 g
    var ostatak = cilj - (d.p * 4) - (noveMasti * 9);
    return { p: d.p, m: noveMasti, uh: r1(Math.max(0, ostatak / 4)) };
  }

  /* ---------- javno ---------- */
  return {
    uid: uid, n: n, r1: r1, r0: r0, kcal: kcal,
    prazanPlan: prazanPlan,
    prazanObrok: prazanObrok,
    prazanaVarijanta: prazanaVarijanta,
    prazanSastojak: prazanSastojak,
    nadjiNamirnicu: nadjiNamirnicu,
    per100: per100,
    grama: grama,
    makroiSastojka: makroiSastojka,
    makroiVarijante: makroiVarijante,
    ciljObroka: ciljObroka,
    zbirObroka: zbirObroka,
    dnevniCilj: dnevniCilj,
    ocena: ocena,
    uskladiGramaze: uskladiGramaze,
    skalirajDnevno: skalirajDnevno,
    dietBreak: dietBreak,
    refeed: refeed,
    upozorenja: upozorenja
  };

})();
