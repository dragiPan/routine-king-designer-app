/* ============================================================
   CUVANJE, UVOZ, IZVOZ, SABLONI, BIBLIOTEKE (ishrana)
   ============================================================ */

window.IO = (function () {

  var K = {
    plan:      'dpx_diet_plan',
    sabloni:   'dpx_diet_sabloni',
    obroci:    'dpx_diet_biblioteka_obroka',
    klijenti:  'dpx_diet_klijenti'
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

  function sacuvajPlan(plan)  { return set(K.plan, plan); }
  function ucitajPlan()       { return get(K.plan, null); }

  /* ---------- sabloni (ceo plan) ---------- */

  function sabloni()          { return get(K.sabloni, []); }
  function sacuvajSablon(naziv, plan) {
    var s = sabloni();
    s = s.filter(function (x) { return x.naziv !== naziv; });
    s.unshift({ id: DS.uid(), naziv: naziv, datum: danas(), plan: JSON.parse(JSON.stringify(plan)) });
    set(K.sabloni, s);
    return s;
  }
  function obrisiSablon(id) {
    set(K.sabloni, sabloni().filter(function (x) { return x.id !== id; }));
  }

  /* ---------- biblioteka obroka / varijanti ---------- */

  function biblioteka()       { return get(K.obroci, []); }
  function sacuvajUBiblioteku(varijanta, oznaka) {
    var b = biblioteka();
    var kopija = JSON.parse(JSON.stringify(varijanta));
    kopija.id = DS.uid();
    var m = DS.makroiVarijante(kopija);
    b.unshift({
      id: DS.uid(),
      naziv: kopija.naziv || 'Bez naziva',
      oznaka: oznaka || '',
      makroi: { p: m.p, m: m.m, uh: m.uh, kcal: m.kcal },
      datum: danas(),
      varijanta: kopija
    });
    set(K.obroci, b);
    return b;
  }
  function obrisiIzBiblioteke(id) {
    set(K.obroci, biblioteka().filter(function (x) { return x.id !== id; }));
  }

  /* ---------- klijenti ---------- */

  function klijenti()         { return get(K.klijenti, []); }
  function sacuvajKlijenta(plan) {
    var ime = (plan.klijent.ime || '').trim();
    if (!ime) return null;
    var k = klijenti();
    k = k.filter(function (x) { return x.ime !== ime; });
    k.unshift({
      id: DS.uid(),
      ime: ime,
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
    setTimeout(function () {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 300);
  }

  function izvoziPlan(plan) {
    var ime = (plan.klijent.ime || 'plan').replace(/[^\wčćžšđČĆŽŠĐ -]/g, '').trim() || 'plan';
    preuzmi('plan-ishrane-' + ime + '.json', JSON.stringify(plan, null, 2));
  }

  /* ============================================================
     UVOZ IZ JSON-a  (tolerantan: prihvata i skraceni oblik)
     ============================================================ */

  function izJson(tekst) {
    var data = JSON.parse(tekst);
    var plan = DS.prazanPlan();

    // klijent
    var k = data.klijent || data.client || {};
    plan.klijent.ime      = k.ime || k.name || data.ime || '';
    plan.klijent.datum    = k.datum || k.date || data.datum || danas();
    plan.klijent.napomene = k.napomene || k.notes || '';
    plan.klijent.cilj     = k.cilj || k.goal || '';

    // ciljevi
    var c = data.ciljevi || data.targets || {};
    plan.ciljevi.proteini = DS.n(c.proteini != null ? c.proteini : c.p, 150);
    plan.ciljevi.masti    = DS.n(c.masti    != null ? c.masti    : c.m, 60);
    plan.ciljevi.uh       = DS.n(c.uh       != null ? c.uh       : c.carbs, 200);
    plan.ciljevi.kalorije = DS.n(c.kalorije != null ? c.kalorije : c.kcal,
                                 DS.kcal(plan.ciljevi.proteini, plan.ciljevi.masti, plan.ciljevi.uh));
    plan.ciljevi.autoKcal = c.autoKcal !== false;

    // obroci
    var obroci = data.obroci || data.meals || [];
    plan.obroci = obroci.map(function (o, i) {
      return {
        id: DS.uid(),
        naziv: o.naziv || o.name || ('Obrok ' + (i + 1)),
        vreme: o.vreme || o.time || '',
        ciljP:  DS.n(o.ciljP  != null ? o.ciljP  : o.p,  0),
        ciljM:  DS.n(o.ciljM  != null ? o.ciljM  : o.m,  0),
        ciljUH: DS.n(o.ciljUH != null ? o.ciljUH : o.uh, 0),
        napomena: o.napomena || o.note || '',
        varijante: (o.varijante || o.variants || []).map(function (v, j) {
          return uvoziVarijantu(v, j);
        })
      };
    });

    if (!plan.obroci.length) plan.obroci = [DS.prazanObrok(1)];
    return plan;
  }

  function uvoziVarijantu(v, j) {
    var nv = {
      id: DS.uid(),
      naziv: v.naziv || v.name || ('Varijanta ' + (j + 1)),
      sastojci: (v.sastojci || v.ingredients || []).map(function (s) {
        if (typeof s === 'string') {
          return sastojakIzTeksta(s);
        }
        return {
          id: DS.uid(),
          naziv: s.naziv || s.name || '',
          gramaza: DS.n(s.gramaza != null ? s.gramaza : s.amount, 0),
          jedinica: s.jedinica || s.unit || 'g',
          napomena: s.napomena || s.note || '',
          foodId: s.foodId || pogodiNamirnicu(s.naziv || s.name || ''),
          per100: s.per100 || null,
          fiksno: !!s.fiksno
        };
      }),
      rucniMakroi: null,
      priprema: (v.priprema || v.steps || []).slice()
    };

    // ako su makroi eksplicitno dati, postavi ih kao rucne SAMO ako
    // ne mozemo da ih izracunamo iz sastojaka
    var m = v.makroi || v.macros;
    if (m) {
      var izracunato = DS.makroiVarijante(nv);
      var imaSve = nv.sastojci.length > 0 && izracunato.nepoznatih === 0;
      if (!imaSve) {
        nv.rucniMakroi = {
          p:  DS.n(m.p  != null ? m.p  : m.proteini),
          m:  DS.n(m.m  != null ? m.m  : m.masti),
          uh: DS.n(m.uh != null ? m.uh : m.carbs)
        };
      }
    }
    if (!nv.priprema.length) nv.priprema = [''];
    return nv;
  }

  /* procenti masnoce iz naziva: "grcki jogurt 5% m.m." -> ["5"] */
  function procenti(s) {
    var m = s.match(/(\d+(?:[.,]\d+)?)\s*%/g) || [];
    return m.map(function (x) { return x.replace(/[\s%]/g, '').replace(',', '.'); });
  }

  /* razbij na reci (procenat i tacka ostaju deo reci: "5%", "m.m.") */
  function reci(s) {
    return s.split(/[^a-z0-9%.]+/).filter(function (x) { return !!x; });
  }

  /* da li se `fraza` javlja u `t` kao cela rec (ne kao deo druge reci).
     Bez ovoga bi "so" pogadjalo "losos", a "sos" bi pogadjalo "losos". */
  function sadrziFrazu(t, fraza) {
    if (!fraza) return false;
    var i = t.indexOf(fraza);
    while (i !== -1) {
      var pre = i === 0 ? ' ' : t.charAt(i - 1);
      var poz = (i + fraza.length >= t.length) ? ' ' : t.charAt(i + fraza.length);
      if (!/[a-z0-9]/.test(pre) && !/[a-z0-9]/.test(poz)) return true;
      i = t.indexOf(fraza, i + 1);
    }
    return false;
  }

  /* koliko dobro naziv iz baze `fn` opisuje upit `t` */
  function oceni(fn, t, tReci) {
    if (!fn) return 0;
    if (fn === t) return 100;                          // identicno
    if (sadrziFrazu(t, fn)) return 40 + fn.length;     // ceo naziv iz baze je u upitu
    var s = 0;
    reci(fn).forEach(function (w) {
      if (w.length < 3) return;
      if (tReci.indexOf(w) !== -1) { s += w.length + 2; return; }   // cela rec
      // blaga tolerancija na nastavke: "pirinac" ~ "pirinacu"
      if (w.length >= 5) {
        for (var i = 0; i < tReci.length; i++) {
          if (tReci[i].indexOf(w) === 0) { s += w.length; return; }
        }
      }
    });
    return s;
  }

  /* pokusaj da prepozna namirnicu iz baze po nazivu.
     Poredi se i `naziv` i lista sinonima `sin` (npr. "pileci file").
     VAZNO: procenat masnoce razlikuje inace identicne namirnice
     (grcki jogurt 0% vs 5%), pa se poredi posebno. */
  function pogodiNamirnicu(naziv) {
    if (!naziv) return null;
    var t = normal(naziv);
    var tReci = reci(t);
    var tProc = procenti(t);
    var best = null, bestScore = 0;

    window.FOODS.forEach(function (f) {
      var kandidati = [f.naziv].concat(f.sin || []);
      var score = 0;
      kandidati.forEach(function (k) {
        var s = oceni(normal(k), t, tReci);
        if (s > score) score = s;
      });
      if (score <= 0) return;

      // uskladjivanje procenta masnoce
      var fProc = procenti(normal(f.naziv));
      if (fProc.length && tProc.length) {
        var poklapa = fProc.some(function (x) { return tProc.indexOf(x) !== -1; });
        score += poklapa ? 6 : -8;
      } else if (fProc.length && !tProc.length) {
        score -= 1;   // baza precizira %, upit ne — blaga kazna
      }

      if (score > bestScore) { bestScore = score; best = f; }
    });

    return bestScore >= 4 ? best.id : null;
  }

  function normal(s) {
    return (s || '').toLowerCase()
      .replace(/č|ć/g, 'c').replace(/ž/g, 'z')
      .replace(/š/g, 's').replace(/đ/g, 'd')
      .trim();
  }

  /* ============================================================
     UVOZ IZ OBICNOG TEKSTA
     Format je opisan u SPEC.md  —  tolerantan na sitne razlike.
     ============================================================ */

  function sastojakIzTeksta(red) {
    // "krompir, beli | 325 g | sirova mera"   ili   "krompir 325 g"
    var s = DS.prazanSastojak();
    var delovi = red.split('|').map(function (x) { return x.trim(); });

    if (delovi.length >= 2) {
      s.naziv = delovi[0];
      var kol = delovi[1].match(/([\d.,]+)\s*(\D*)/);
      if (kol) {
        s.gramaza = DS.n(kol[1]);
        s.jedinica = (kol[2] || 'g').trim() || 'g';
      }
      s.napomena = delovi[2] || '';
    } else {
      var m = red.match(/^(.*?)[\s]+([\d.,]+)\s*(g|kom|ml|kasika|kašika)?\.?$/i);
      if (m) {
        s.naziv = m[1].trim();
        s.gramaza = DS.n(m[2]);
        s.jedinica = (m[3] || 'g').toLowerCase();
      } else {
        s.naziv = red;
        s.gramaza = 0;
      }
    }
    if (s.jedinica === 'kašika' || s.jedinica === 'kasika') s.jedinica = 'kom';
    s.foodId = pogodiNamirnicu(s.naziv);
    if (!s.gramaza) s.fiksno = true;
    return s;
  }

  function izTeksta(tekst) {
    var plan = DS.prazanPlan();
    plan.obroci = [];

    var linije = tekst.split(/\r?\n/);
    var obrok = null, varijanta = null;

    function noviObrok(naslov) {
      // "OBROK 1 | oko treninga | 40 P | 20 M | 75 UH"
      var d = naslov.split('|').map(function (x) { return x.trim(); });
      var o = {
        id: DS.uid(), naziv: d[0] || 'Obrok', vreme: '',
        ciljP: 0, ciljM: 0, ciljUH: 0, napomena: '', varijante: []
      };
      for (var i = 1; i < d.length; i++) {
        var part = d[i];
        var mm = part.match(/([\d.,]+)\s*(p|m|uh|proteini|masti)/i);
        if (mm) {
          var v = DS.n(mm[1]), tip = mm[2].toLowerCase();
          if (tip[0] === 'p') o.ciljP = v;
          else if (tip === 'uh') o.ciljUH = v;
          else o.ciljM = v;
        } else if (!o.vreme) {
          o.vreme = part;
        }
      }
      return o;
    }

    linije.forEach(function (raw) {
      var l = raw.trim();
      if (!l) return;

      var mKlijent = l.match(/^(klijent|ime)\s*:\s*(.*)$/i);
      if (mKlijent) { plan.klijent.ime = mKlijent[2].trim(); return; }

      var mDatum = l.match(/^datum\s*:\s*(.*)$/i);
      if (mDatum) { plan.klijent.datum = mDatum[1].trim(); return; }

      var mCilj = l.match(/^cilj\s*:\s*(.*)$/i);
      if (mCilj) { plan.klijent.cilj = mCilj[1].trim(); return; }

      var mNap = l.match(/^napomene\s*:\s*(.*)$/i);
      if (mNap) { plan.klijent.napomene = mNap[1].trim(); return; }

      var mDnevno = l.match(/^dnevno\s*:\s*(.*)$/i);
      if (mDnevno) {
        var t = mDnevno[1];
        var gp = t.match(/([\d.,]+)\s*p\b/i), gm = t.match(/([\d.,]+)\s*m\b/i),
            gu = t.match(/([\d.,]+)\s*uh\b/i), gk = t.match(/([\d.,]+)\s*kcal/i);
        if (gp) plan.ciljevi.proteini = DS.n(gp[1]);
        if (gm) plan.ciljevi.masti    = DS.n(gm[1]);
        if (gu) plan.ciljevi.uh       = DS.n(gu[1]);
        if (gk) plan.ciljevi.kalorije = DS.n(gk[1]);
        return;
      }

      // ## VARIJANTA
      var mVar = l.match(/^##\s*(?:varijanta\s*\d*\s*[:.\-]?\s*)?(.*)$/i);
      if (mVar && l.indexOf('##') === 0) {
        varijanta = {
          id: DS.uid(),
          naziv: mVar[1].trim() || 'Varijanta',
          sastojci: [], rucniMakroi: null, priprema: []
        };
        if (!obrok) { obrok = noviObrok('Obrok 1'); plan.obroci.push(obrok); }
        obrok.varijante.push(varijanta);
        return;
      }

      // # OBROK
      var mObr = l.match(/^#\s*(.*)$/);
      if (mObr && l.indexOf('#') === 0) {
        obrok = noviObrok(mObr[1].trim());
        plan.obroci.push(obrok);
        varijanta = null;
        return;
      }

      var mNapO = l.match(/^napomena\s*:\s*(.*)$/i);
      if (mNapO && obrok) { obrok.napomena = mNapO[1].trim(); return; }

      // MAKROI: 39 P | 20 M | 75 UH
      var mMak = l.match(/^makroi\s*:\s*(.*)$/i);
      if (mMak && varijanta) {
        var s = mMak[1];
        var p = s.match(/([\d.,]+)\s*p\b/i), m2 = s.match(/([\d.,]+)\s*m\b/i),
            u = s.match(/([\d.,]+)\s*uh\b/i);
        varijanta.rucniMakroi = {
          p: p ? DS.n(p[1]) : 0,
          m: m2 ? DS.n(m2[1]) : 0,
          uh: u ? DS.n(u[1]) : 0
        };
        return;
      }

      // sastojak:  - naziv | 325 g | napomena
      if (/^[-*•]\s+/.test(l) && varijanta) {
        varijanta.sastojci.push(sastojakIzTeksta(l.replace(/^[-*•]\s+/, '')));
        return;
      }

      // korak pripreme:  1. tekst   ili   Korak 1: tekst
      var mKorak = l.match(/^(?:korak\s*\d+\s*[:.\-]\s*|\d+[).\.]\s+)(.*)$/i);
      if (mKorak && varijanta) {
        varijanta.priprema.push(mKorak[1].trim());
        return;
      }

      // slobodan tekst unutar varijante -> korak
      if (varijanta && varijanta.sastojci.length) {
        varijanta.priprema.push(l);
      }
    });

    // ocisti
    plan.obroci.forEach(function (o) {
      if (!o.varijante.length) o.varijante.push(DS.prazanaVarijanta(1));
      o.varijante.forEach(function (v) {
        if (!v.priprema.length) v.priprema = [''];
        // ako makroi nisu dati a sastojci su prepoznati, pusti auto-racun
        if (v.rucniMakroi) {
          var izr = DS.makroiVarijante({ sastojci: v.sastojci, rucniMakroi: null, priprema: [] });
          if (v.sastojci.length && izr.nepoznatih === 0) v.rucniMakroi = null;
        }
      });
    });

    if (!plan.obroci.length) plan.obroci = [DS.prazanObrok(1)];
    if (!plan.klijent.datum) plan.klijent.datum = danas();
    return plan;
  }

  return {
    sacuvajPlan: sacuvajPlan, ucitajPlan: ucitajPlan,
    sabloni: sabloni, sacuvajSablon: sacuvajSablon, obrisiSablon: obrisiSablon,
    biblioteka: biblioteka, sacuvajUBiblioteku: sacuvajUBiblioteku, obrisiIzBiblioteke: obrisiIzBiblioteke,
    klijenti: klijenti, sacuvajKlijenta: sacuvajKlijenta, obrisiKlijenta: obrisiKlijenta,
    izvoziPlan: izvoziPlan, preuzmi: preuzmi,
    izJson: izJson, izTeksta: izTeksta,
    pogodiNamirnicu: pogodiNamirnicu,
    danas: danas
  };

})();
