/* ============================================================
   MODEL PODATAKA + RACUNSKI MOTOR (trening)
   ============================================================ */

window.WS = (function () {

  /* ---------- pomocne ---------- */

  function uid() { return 'x' + Math.random().toString(36).slice(2, 9); }

  function n(v, def) {
    var x = parseFloat(String(v == null ? '' : v).replace(',', '.'));
    return isFinite(x) ? x : (def === undefined ? 0 : def);
  }

  function r1(x) { return Math.round(x * 10) / 10; }

  /* "8-12" -> {min:8, max:12};  "10" -> {min:10, max:10} */
  function raspon(s) {
    var m = String(s || '').match(/(\d+)\s*[-–]\s*(\d+)/);
    if (m) return { min: n(m[1]), max: n(m[2]) };
    var j = String(s || '').match(/(\d+)/);
    return j ? { min: n(j[1]), max: n(j[1]) } : { min: 8, max: 12 };
  }

  /* zaokruzi kilazu na najblizi mogucu (tegovi idu na 0.5) */
  function kg(x) { return Math.round(x * 2) / 2; }

  /* ---------- prazan plan ---------- */

  function prazanaSerija(rpe) {
    return { ponavljanja: '8-12', rpe: rpe || '8', kg: '', odradjeno: '', napomena: '' };
  }

  function prazanaVezba(i) {
    return {
      id: uid(),
      naziv: 'Vežba ' + i,
      grupe: [{ g: 'Ostalo', udeo: 1 }],
      slozena: false,
      skok: 2.5,
      pauza: '2 min',
      komentar: '',
      tempo: '',
      zamena: '',
      izvedba: [''],
      serije: [prazanaSerija('7'), prazanaSerija('8')]
    };
  }

  function prazanTrening(i) {
    return {
      id: uid(),
      naziv: 'TRENING ' + i,
      fokus: '',
      dan: '',
      vezbe: [prazanaVezba(1)],
      feedback: [
        'Kako se trening osećao (1-10)',
        'Bol ili nelagoda (DA/NE i opis)',
        'Vežba na kojoj si imala poteškoća sa izvedbom',
        'Odrađen ceo trening (DA/NE)',
        'Dodatna napomena treneru'
      ]
    };
  }

  function prazanPlan() {
    return {
      meta: { tip: 'trening', verzija: 1 },
      klijent: { ime: '', datum: '', polGodine: '', visinaTezina: '',
                 napomene: '', cilj: '', staz: '' },
      parametri: { split: 'Full Body', frekvencija: '3x nedeljno',
                   model: 'Dupla progresija', trajanjeBloka: '8-12 nedelja',
                   trajanjeTreninga: '60-75 min', kardio: '', napomena: '' },
      raspored: [
        { dan: 'Ponedeljak', trening: 'TRENING 1', fokus: '', napomena: '' },
        { dan: 'Utorak',     trening: 'Odmor',     fokus: '', napomena: '' },
        { dan: 'Sreda',      trening: 'TRENING 2', fokus: '', napomena: '' },
        { dan: 'Četvrtak',   trening: 'Odmor',     fokus: '', napomena: '' },
        { dan: 'Petak',      trening: 'TRENING 3', fokus: '', napomena: '' },
        { dan: 'Subota',     trening: 'Odmor',     fokus: '', napomena: '' },
        { dan: 'Nedelja',    trening: 'Odmor',     fokus: '', napomena: '' }
      ],
      zagrevanje: [''],
      treninzi: [prazanTrening(1), prazanTrening(2), prazanTrening(3)],
      pravilaProgresije: [],
      primerProgresije: [],
      legenda: [],
      napomene: [],
      nedelja: 12
    };
  }

  /* ---------- biblioteka vezbi ---------- */

  function nadjiVezbu(id) {
    if (!id) return null;
    var e = window.EXERCISES || [];
    for (var i = 0; i < e.length; i++) if (e[i].id === id) return e[i];
    return null;
  }

  /* napravi vezbu u planu na osnovu unosa iz biblioteke */
  function izBiblioteke(bib, serija) {
    var br = serija || 2;
    var v = {
      id: uid(),
      naziv: bib.naziv,
      grupe: JSON.parse(JSON.stringify(bib.grupe || [{ g: 'Ostalo', udeo: 1 }])),
      slozena: !!bib.slozena,
      skok: n(bib.skok, bib.slozena ? 2.5 : 2.5),
      pauza: bib.pauza || (bib.slozena ? '3 min' : '2 min'),
      komentar: '',
      tempo: bib.tempo || '',
      zamena: bib.zamena || '',
      izvedba: (bib.izvedba || ['']).slice(),
      serije: []
    };
    for (var i = 0; i < br; i++) {
      v.serije.push(prazanaSerija(i === 0 && br > 1 ? '7' : '8'));
    }
    return v;
  }

  /* ============================================================
     VOLUMEN PO MISICNOJ GRUPI
     Racuna se iz samih vezbi, pa tabela nikad ne moze da se razidje
     sa stvarnim planom (u Excelu se odrzavala rucno i jeste se razisla).
     ============================================================ */

  function serijaUTreningu(t) {
    var s = 0;
    t.vezbe.forEach(function (v) { s += v.serije.length; });
    return s;
  }

  function volumen(plan) {
    var grupe = {};       // naziv -> [po treningu]
    var brT = plan.treninzi.length;

    plan.treninzi.forEach(function (t, ti) {
      t.vezbe.forEach(function (v) {
        (v.grupe || []).forEach(function (g) {
          if (!g.g) return;
          if (!grupe[g.g]) {
            grupe[g.g] = [];
            for (var i = 0; i < brT; i++) grupe[g.g].push(0);
          }
          grupe[g.g][ti] += v.serije.length * n(g.udeo, 1);
        });
      });
    });

    var redovi = Object.keys(grupe).map(function (naziv) {
      var po = grupe[naziv].map(r1);
      var uk = r1(po.reduce(function (a, b) { return a + b; }, 0));
      return { grupa: naziv, poTreningu: po, ukupno: uk };
    });

    // najopterecenije grupe na vrh
    redovi.sort(function (a, b) { return b.ukupno - a.ukupno; });

    var radne = plan.treninzi.map(serijaUTreningu);
    return {
      redovi: redovi,
      radnePoTreningu: radne,
      radneUkupno: radne.reduce(function (a, b) { return a + b; }, 0)
    };
  }

  /* ============================================================
     DUPLA PROGRESIJA  (alat za trenera, ne ide u PDF klijenta)

     Pravila su tvoja, iz plana:
       - krece se od kilaze za 8 ponavljanja (1. serija RPE 7, 2. RPE 8)
       - svaki trening +1 ponavljanje, ista kilaza, do gornje granice
       - kad SVE serije pogode gornju granicu a RPE nije presao 8 -> dize se kilaza
       - slozene +2.5 kg, izolacije najmanji moguci skok
       - sa novom kilazom ponavljanja padaju na donju granicu
       - ako je serija presla RPE 8 -> ista kilaza jos jedan trening
     ============================================================ */

  function sledeciKorak(vezba, unos) {
    var r = raspon((vezba.serije[0] || {}).ponavljanja || '8-12');
    var kgSad = n(unos.kg);
    var pon = (unos.ponavljanja || []).map(function (x) { return n(x); })
                                      .filter(function (x) { return x > 0; });
    var rpe = n(unos.rpe, 0);

    if (!kgSad || !pon.length) {
      return { akcija: 'nedovoljno', kg: kgSad, ciljPonavljanja: r.min,
               obrazlozenje: 'Upiši kilažu i odrađena ponavljanja.' };
    }

    var najmanje = Math.min.apply(null, pon);
    var skok = n(vezba.skok, vezba.slozena ? 2.5 : 2.5);

    if (rpe > 8) {
      return {
        akcija: 'ponovi', kg: kgSad, ciljPonavljanja: najmanje,
        obrazlozenje: 'RPE ' + rpe + ' je preko 8. Ista kilaža i isti cilj još jedan trening.'
      };
    }

    if (najmanje >= r.max) {
      return {
        akcija: 'dizi', kg: kg(kgSad + skok), ciljPonavljanja: r.min,
        obrazlezenjeSkok: skok,
        obrazlozenje: 'Sve serije su na ' + r.max + ' uz RPE do 8. Kilaža ide +' +
                      skok + ' kg, ponavljanja padaju na ' + r.min + '.'
      };
    }

    return {
      akcija: 'dodaj', kg: kgSad, ciljPonavljanja: najmanje + 1,
      obrazlozenje: 'Ista kilaža, cilj ' + (najmanje + 1) + ' ponavljanja u svakoj seriji.'
    };
  }

  /* primeni predlog na vezbu: upisi novi cilj u serije */
  function primeni(vezba, korak) {
    if (korak.akcija === 'nedovoljno') return false;
    vezba.serije.forEach(function (s) {
      s.ponavljanja = String(korak.ciljPonavljanja);
      s.kg = korak.kg ? String(korak.kg) : s.kg;
    });
    return true;
  }

  /* ============================================================
     DELOAD  —  seci oboje: serije na pola I kilaza na ~70%
     ============================================================ */

  function deload(trening, procenatKilaze) {
    var p = procenatKilaze == null ? 0.70 : procenatKilaze;
    var izvestaj = [];

    trening.vezbe.forEach(function (v) {
      var pre = v.serije.length;
      var posle = Math.max(1, Math.floor(pre / 2));
      v.serije = v.serije.slice(0, posle);

      var kgPre = null, kgPosle = null;
      v.serije.forEach(function (s) {
        if (n(s.kg) > 0) {
          if (kgPre == null) kgPre = n(s.kg);
          s.kg = String(kg(n(s.kg) * p));
          if (kgPosle == null) kgPosle = n(s.kg);
        }
        // RPE se spusta, deload nije test
        s.rpe = '6';
      });

      izvestaj.push({
        vezba: v.naziv, serijePre: pre, serijePosle: posle,
        kgPre: kgPre, kgPosle: kgPosle
      });
    });

    trening.deload = true;
    return izvestaj;
  }

  /* ============================================================
     DEVOLUME  —  smanji samo broj serija, kilaza ostaje
     ============================================================ */

  function devolume(trening, procenat) {
    var p = procenat == null ? 0.70 : procenat;
    var izvestaj = [];
    trening.vezbe.forEach(function (v) {
      var pre = v.serije.length;
      var posle = Math.max(1, Math.round(pre * p));
      if (posle < pre) v.serije = v.serije.slice(0, posle);
      izvestaj.push({ vezba: v.naziv, serijePre: pre, serijePosle: posle });
    });
    return izvestaj;
  }

  /* ---------- provere koje se prikazuju treneru ---------- */

  function upozorenja(plan) {
    var u = [];
    var vol = volumen(plan);

    plan.treninzi.forEach(function (t, i) {
      if (!t.vezbe.length) u.push(t.naziv + ': nema nijednu vežbu.');
      t.vezbe.forEach(function (v) {
        if (!v.serije.length) u.push(t.naziv + ' / ' + v.naziv + ': nema nijednu seriju.');
        if (!v.izvedba.filter(function (x) { return (x || '').trim(); }).length)
          u.push(t.naziv + ' / ' + v.naziv + ': nema opis izvedbe.');
        if (!(v.zamena || '').trim())
          u.push(t.naziv + ' / ' + v.naziv + ': nema zamensku vežbu.');
      });
    });

    // raspored pominje trening koji ne postoji
    var imena = plan.treninzi.map(function (t) { return (t.naziv || '').toLowerCase(); });
    plan.raspored.forEach(function (d) {
      var tr = (d.trening || '').toLowerCase();
      if (!tr || tr === 'odmor') return;
      if (imena.indexOf(tr) === -1)
        u.push('Raspored (' + d.dan + ') pominje "' + d.trening + '", a taj trening ne postoji.');
    });

    return { poruke: u, volumen: vol };
  }

  /* ---------- javno ---------- */
  return {
    uid: uid, n: n, r1: r1, kg: kg, raspon: raspon,
    prazanPlan: prazanPlan, prazanTrening: prazanTrening,
    prazanaVezba: prazanaVezba, prazanaSerija: prazanaSerija,
    nadjiVezbu: nadjiVezbu, izBiblioteke: izBiblioteke,
    serijaUTreningu: serijaUTreningu, volumen: volumen,
    sledeciKorak: sledeciKorak, primeni: primeni,
    deload: deload, devolume: devolume,
    upozorenja: upozorenja
  };

})();
