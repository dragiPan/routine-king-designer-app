# Routine King - kako izvoziš gotov plan ishrane

Ovaj dokument je namenjen TEBI, botu koji piše sadržaj plana ishrane za
Routine King klijente. Kad završiš plan, MORAŠ da ga vratiš u tačno ovom
JSON obliku, da bi trener mogao direktno da ga uveze u svoj dizajner
(dugme "Uvoz"), bez ručnog prekucavanja.

Ne treba ti pristup nijednom drugom fajlu - ovaj dokument je samodovoljan.

---

## Format

```json
{
  "klijent": {
    "ime": "Ime Prezime",
    "datum": "16.08.2026",
    "cilj": "Mršavljenje: 2500 kcal, 160 P / 70 M / 300 UH",
    "napomene": "ALERGIJA: orasi. NE VOLI: crveno meso, gljive. VOLI: piletina, sirevi, jogurti, karfiol, brokoli."
  },

  "ciljevi": { "proteini": 160, "masti": 70, "uh": 300 },

  "obroci": [
    {
      "naziv": "Obrok 1",
      "vreme": "oko treninga (jutro)",
      "ciljP": 40, "ciljM": 20, "ciljUH": 75,
      "napomena": "Glavni UH obrok uz trening.",

      "varijante": [
        {
          "naziv": "Frittata sa krompirom i brokolijem",
          "sastojci": [
            { "naziv": "krompir, beli, oljušten", "gramaza": 325, "jedinica": "g", "napomena": "sirova mera" },
            { "naziv": "cela jaja (sa žumancetom)", "gramaza": 3, "jedinica": "kom" },
            { "naziv": "brokoli", "gramaza": 150, "jedinica": "g", "napomena": "sirova mera" },
            { "naziv": "sir gauda, punomasni, rendan", "gramaza": 20, "jedinica": "g" },
            { "naziv": "so, biber, začini", "jedinica": "g", "napomena": "po ukusu", "fiksno": true }
          ],
          "priprema": [
            "Krompir oljuštiti, iseckati na kockice oko 1.5 cm i skuvati u slanoj vodi 10-12 minuta dok ne omekša.",
            "Brokoli izlomiti na cvetiće i blanširati 3-4 minuta u kipućoj vodi ili na pari.",
            "Jaja umutiti sa solju i biberom, pa umešati krompir i brokoli.",
            "Sipati smesu u tiganj, posuti rendanim sirom i peći na srednjoj vatri dok se sredina ne stegne."
          ]
        },
        {
          "naziv": "Restoranski obrok van kuće (kad nema vremena za kuvanje)",
          "sastojci": [
            { "naziv": "restoranski obrok, tačan sastav nepoznat", "gramaza": 1, "jedinica": "kom", "napomena": "procena po nutritivnoj deklaraciji restorana, ako je ima" }
          ],
          "makroi": { "p": 30, "m": 5, "uh": 10 },
          "priprema": [
            "Samo za dane kad stvarno nema vremena za kuvanje - nije zamena za redovne obroke iz plana."
          ]
        }
      ]
    }
  ]
}
```

### Polja

**`klijent`** - sve opciono: `ime`, `datum` (tekst, bilo koji oblik), `cilj`, `napomene`.

**`ciljevi`** - dnevni makroi u gramima: `proteini`, `masti`, `uh`. Kalorije se **računaju same** (4×P + 9×M + 4×UH) - nikad ih ne šalji.

**`obroci[]`** - niz, redosled se poštuje.

| Polje | Tip | Značenje |
|---|---|---|
| `naziv` | tekst | „Obrok 1", „Doručak"… |
| `vreme` | tekst | „oko treninga (jutro)", „20:00"… slobodan tekst |
| `ciljP` `ciljM` `ciljUH` | broj | **ciljni** makroi obroka u gramima |
| `napomena` | tekst | ide u okvir ispod naslova obroka |
| `varijante` | niz | zamene za taj obrok, klijent bira jednu |

Zbir `ciljP` po svim obrocima treba da da `ciljevi.proteini` (isto za masti i UH).

**`varijante[]`** - svaka je jedno jelo: `naziv`, `sastojci[]`, `priprema[]` (jedan korak = jedan element niza, **bez** rednih brojeva na početku).

**`sastojci[]`**

| Polje | Tip | Značenje |
|---|---|---|
| `naziv` | tekst | ime namirnice - po njemu se traži u bazi |
| `gramaza` | broj | količina - **izostavi je** za "po ukusu" sastojke (so, biber); automatski postaju fiksni |
| `jedinica` | tekst | `"g"` (podrazumevano), `"kom"`, `"ml"` |
| `napomena` | tekst | „sirova mera", „kuvati u vodi"… |
| `fiksno` | bool | `true` = ne dira se pri automatskom usklađivanju gramaža (dodaci, jaja u komadima, začini) |
| `per100` | objekat | *opciono* - `{"p":8.5,"m":5,"uh":4}` za namirnicu koje trener nema u bazi |

**`makroi`** na nivou varijante (opciono, retko potrebno) - ručni fallback kad sastojci ne mogu potpuno da se izračunaju, npr. gotov kupovni proizvod bez poznatog punog sastava: `"makroi": {"p":30,"m":5,"uh":10}`. Koristi **samo** kad makar jedan sastojak ostaje nepoznat - ako svi sastojci imaju podatke, ovo se ignoriše i makroi se računaju iz njih (kao u prvom primeru gore).

---

## Pravila (obavezno pročitaj pre svakog izvoza)

1. **Sve na srpskom, latinicom, sa PUNOM dijakritikom** (č ć ž š đ) - za razliku od plana treninga (drugi dokument, druga konvencija), sadržaj plana ishrane ovde treba pravilnu dijakritiku.

2. **Nikad ne koristi em dash (Unicode U+2014, dugačku crtu).** Koristi običnu crtu `-`.

3. **Kalorije se nikad ne šalju** - dizajner ih računa sam iz makroa (4P + 9M + 4UH). Ako ih pošalješ, biće ignorisane.

4. **Procenat mlečne masti je deo IDENTITETA namirnice, ne izostavljaj ga.** „Grčki jogurt 5% m.m." i „Grčki jogurt 0% m.m." su različite namirnice sa različitim makroima - ne mešaj ih i ne piši samo „grčki jogurt" kad je procenat bitan za tačnost.

5. **Sastojci bez poznatog punog sastava** (gotovi kupovni proizvodi, restoranska hrana) idu sa ručnim `makroi` na nivou varijante, ne izmišljaj sastav namirnice koja ne postoji u bazi trenera.

6. **`priprema` koraci pišeš punim rečenicama, sa konkretnim vremenima i temperaturama** gde je bitno (npr. „skuvati 10-12 minuta", „peći na srednjoj vatri"), ne telegrafski stil.

7. **`napomene` i izbor varijanti prilagodi konkretnom klijentu** - iskoristi alergije i „voli/ne voli" liste iz `klijent.napomene` da BIRAŠ stvarno jestive varijante za tog klijenta, ne generički meni koji ignoriše te podatke.

8. **Lice/obraćanje: prvo lice za trenera, drugo lice direktno za klijentkinju.** Kad rečenica pominje tebe (trenera), piši u prvom licu - "javi mi", ne "javi treneru". Kad se rečenica obraća klijentkinji, obraćaj joj se direktno u drugom licu, ne bezlično/treće lice ("klijentkinja treba da..."). Ovo važi za `klijent.napomene`, `obroci[].napomena` i slična polja koja klijentkinja čita u gotovom PDF-u.

9. **Vrati SAMO JSON**, bez teksta pre ili posle njega, bez markdown ograde ako te eksplicitno ne traže za nju.

---

## Ako ti nešto nije jasno

Ako format nije dovoljno jasan iz primera gore, pitaj konkretno šta ti fali - ne izmišljaj polja koja nisu u ovoj šemi (dizajner ih neće prepoznati i taj deo sadržaja će biti izgubljen pri uvozu).
