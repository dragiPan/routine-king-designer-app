# Routine King · Format plana ishrane

Ovaj dokument je **ugovor o formatu**. Daj ga botu koji piše sadržaj plana
i njegov izlaz se uvozi u dizajner bez ijedne ručne ispravke.

Postoje dva formata. Oba rade, biraš šta ti je zgodnije:

| Format | Kada ga koristiš |
|---|---|
| **JSON** | Kad bot može da vrati čist JSON. Precizniji, ništa se ne pogađa. |
| **Tekst** | Kad kopiraš iz chata, Worda, mejla. Tolerantniji, ali pogađa namirnice. |

Uvoz: dugme **Uvoz** u alatnoj traci → nalepi → *Uvezi*.

---

## 1. JSON format (preporučeno)

```json
{
  "klijent": {
    "ime": "Klijentkinja",
    "datum": "31.07.2026",
    "cilj": "Mršavljenje 2500 kcal",
    "napomene": "Ne jede plodove mora."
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
            { "naziv": "sir gauda, punmasni, rendan", "gramaza": 20, "jedinica": "g" }
          ],
          "priprema": [
            "Krompir oljuštiti, iseckati na kockice i skuvati 10-12 min.",
            "Brokoli izlomiti na cvetiće i blanširati 3-4 min.",
            "Jaja umutiti sa solju i biberom, pa umešati krompir i brokoli."
          ]
        }
      ]
    }
  ]
}
```

### Polja

**`klijent`** - sve opciono.
`ime`, `datum` (tekst, bilo koji oblik), `cilj`, `napomene`.

**`ciljevi`** - dnevni makroi u gramima.
`proteini`, `masti`, `uh`. Kalorije se **računaju same** (4P + 9M + 4UH), ne šalji ih.
Ako baš hoćeš ručno: dodaj `"kalorije": 2470` i `"autoKcal": false`.

**`obroci`** - niz, redosled se poštuje.

| Polje | Tip | Značenje |
|---|---|---|
| `naziv` | tekst | „Obrok 1", „Doručak"… |
| `vreme` | tekst | „oko treninga (jutro)", „20:00"… slobodan tekst |
| `ciljP` `ciljM` `ciljUH` | broj | **ciljni** makroi obroka u gramima |
| `napomena` | tekst | ide u sivi okvir ispod naslova obroka |
| `varijante` | niz | zamene za taj obrok (klijent bira jednu) |

> Zbir `ciljP` po svim obrocima treba da da `ciljevi.proteini`. Dizajner ti
> pokazuje razliku ako se ne poklopi - ne ispravlja te ćutke.

**`varijante`** - svaka je jedno jelo.

| Polje | Tip | Značenje |
|---|---|---|
| `naziv` | tekst | naziv jela |
| `sastojci` | niz | vidi dole |
| `priprema` | niz teksta | jedan korak = jedan element niza, **bez** brojeva na početku |

**`sastojci`**

| Polje | Tip | Značenje |
|---|---|---|
| `naziv` | tekst | ime namirnice - po njemu se traži u bazi |
| `gramaza` | broj | količina - **izostavi je** za "po ukusu" sastojke (so, biber); automatski postaju `fiksno` |
| `jedinica` | tekst | `"g"` (podrazumevano), `"kom"`, `"ml"` |
| `napomena` | tekst | „sirova mera", „kuvati u vodi"… |
| `foodId` | tekst | *opciono* - ako znaš tačan id iz `js/foods.js`, preskače se pogađanje |
| `per100` | objekat | *opciono* - `{"p":8.5,"m":5,"uh":4}` za namirnicu koje nema u bazi |
| `fiksno` | bool | `true` = ne dira se pri automatskom usklađivanju gramaža (dodaci, jaja u komadima) |

**`makroi`** na nivou **varijante** (opciono, retko potrebno)

Ručni fallback kad sastojci ne mogu potpuno da se izračunaju (npr. gotov
kupovni proizvod bez poznatog sastava): `"makroi": {"p":39,"m":20,"uh":75}`.
Koristi se **samo** ako makar jedan sastojak ostane nepoznat - ako svi
sastojci imaju podatke, ovo se ignoriše i makroi se računaju iz njih.

---

## 2. Tekst format (za copy-paste)

```
KLIJENT: Klijentkinja
DATUM: 31.07.2026
CILJ: Mršavljenje 2500 kcal
DNEVNO: 160 P | 70 M | 300 UH

# Obrok 1 | oko treninga (jutro) | 40 P | 20 M | 75 UH
Napomena: glavni UH obrok uz trening

## VARIJANTA 1: Frittata sa krompirom i brokolijem
- krompir, beli, oljušten | 325 g | sirova mera
- cela jaja (sa žumancetom) | 3 kom
- brokoli | 150 g | sirova mera
- sir gauda, punmasni, rendan | 20 g
1. Krompir oljuštiti, iseckati na kockice i skuvati 10-12 min.
2. Brokoli izlomiti na cvetiće i blanširati 3-4 min.
3. Jaja umutiti sa solju i biberom, pa umešati krompir i brokoli.

## VARIJANTA 2: Ovsena kaša sa grčkim jogurtom
- ovsene pahuljice, suve | 70 g | kuvati u vodi
- grčki jogurt 5% m.m. | 250 g
- whey protein u prahu | 25 g

# Obrok 2 | ručak | 45 P | 25 M | 80 UH
...
```

### Pravila

- `# ` počinje **obrok**, `## ` počinje **varijantu**. Broj crtica je bitan.
- U naslovu obroka delovi se odvajaju `|`. Deo koji nije makro (`40 P`) čita se kao **vreme**.
- Sastojak: red počinje sa `-`, `*` ili `•`.
  Oblik: `naziv | količina jedinica | napomena` - drugi i treći deo su opcioni.
  Radi i bez crta: `krompir 325 g`.
- Korak pripreme: red koji počinje brojem (`1.`, `2)`) ili sa `Korak 1:`.
  Slobodan red unutar varijante koja već ima sastojke se takođe upisuje kao korak.
- `MAKROI: 39 P | 20 M | 75 UH` unutar varijante - postavlja makroe **ručno**.
  Koristi samo ako sastojci nisu u bazi; inače se računaju sami i ovo se ignoriše.

---

## 3. Šta se dešava posle uvoza

1. Svaki sastojak se traži u bazi `js/foods.js` po nazivu.
   **Procenat mlečne masti je bitan** - „grčki jogurt 5%" i „grčki jogurt 0%"
   su različite namirnice i ne mešaju se.
2. Makroi varijante se sabiraju iz sastojaka. Nepoznata namirnica se prijavljuje
   crvenom zastavicom - dodaš je u `foods.js` ili joj upišeš `per100`.
3. Sve je i dalje **ručno izmenjivo** u dizajneru. Uvoz je početna tačka, ne finalna.

### Ako namirnice nema u bazi

Otvori `js/foods.js` i dodaj red:

```js
{ id:'moja-namirnica', naziv:'Moja namirnica', grupa:'Ostalo', p:12, m:3, uh:60 },
```

`kom:55` dodaj ako se meri u komadima (55 = koliko grama je jedan komad).
Vrednosti su na **100 g**. Slobodno menjaj i postojeće brojeve da odgovaraju
tvojim izvorima - baza je namerno tvoja, ne zaključana.

---

## 4. Prompt za bota koji piše sadržaj

Kopiraj ovo:

> Vrati mi plan ishrane isključivo kao JSON, bez ijedne reči objašnjenja pre ili posle.
> Sav tekst na srpskom, latinica, sa punom dijakritikom (č ć ž š đ).
> Nikad ne koristi em dash (Unicode U+2014, dugačku crtu) - koristi običnu crtu "-".
> Struktura:
> `{ "klijent": {"ime","datum","cilj","napomene"}, "ciljevi": {"proteini","masti","uh"},
> "obroci": [ {"naziv","vreme","ciljP","ciljM","ciljUH","napomena",
> "varijante": [ {"naziv","sastojci":[{"naziv","gramaza","jedinica","napomena","fiksno"}],
> "priprema":["korak","korak"]} ]} ] }`
> Makroe daj u gramima. Kalorije ne šalji - računaju se same.
> `jedinica` je "g" osim za jaja i slično gde je "kom".
> Procenat mlečne masti je deo naziva namirnice, ne izostavljaj ga -
> "grčki jogurt 5%" i "grčki jogurt 0%" su različite namirnice.
> Koraci pripreme su rečenice bez rednih brojeva na početku, sa konkretnim
> vremenima i temperaturama gde je bitno, ne telegrafski stil.
> Napomene o klijentu (alergije, šta voli/ne voli) drži specifične, i
> variraj obroke i varijante u skladu s njima - ne šalji uvek isti šablon.
> Zbir `ciljP` po obrocima mora da da `ciljevi.proteini` (isto za masti i UH).
> Lice/obraćanje: kad rečenica pominje trenera, piši u prvom licu
> ("javi mi", ne "javi treneru"). Kad se obraća klijentkinji, obraćaj
> joj se direktno u drugom licu, ne bezlično/treće lice. Važi za
> `klijent.napomene`, `obroci[].napomena` i slična polja.
