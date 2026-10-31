# Routine King · Format plana treninga

Ovaj fajl opisuje **u kom obliku dizajner očekuje gotov plan treninga**.

Namena: daš ga svom botu koji piše sadržaj plana (koje vežbe, koliko serija,
kakva izvedba), pa ti on vraća plan u obliku koji dizajner ume da uveze
odjednom, bez ručnog prekucavanja.

Dva su ulaza, oba rade:

1. **JSON** - precizniji, preporučeno kad bot ume da ga proizvede
2. **Običan tekst** - kad je lakše diktirati ili kopirati iz poruke

Oba se lepe u dizajneru preko dugmeta **Uvoz**. Posle uvoza **sve može ručno
da se menja** u dokumentu - uvoz je polazna tačka, nije konačna reč.

---

## 1. JSON format (preporučeno)

```json
{
  "klijent": {
    "ime": "Ime Prezime",
    "datum": "16.08.2026",
    "polGodine": "Ž / 28",
    "visinaTezina": "168 cm / 64 kg",
    "cilj": "Redukcija uz očuvanje mišićne mase.",
    "staz": "5 godina treninga, pa 5 godina pauze. Povratnica.",
    "napomene": "Artritis kukova. Bez skokova i doskoka."
  },

  "parametri": {
    "split": "Full Body",
    "frekvencija": "3x nedeljno",
    "model": "Dupla progresija",
    "trajanjeBloka": "8 nedelja",
    "trajanjeTreninga": "60-75 min",
    "kardio": "Ciljani broj koraka dnevno, bez trčanja",
    "napomena": "Nikad dva treninga zaredom."
  },

  "raspored": [
    { "dan": "Ponedeljak", "trening": "TRENING 1", "fokus": "Full Body A", "napomena": "" },
    { "dan": "Utorak",     "trening": "Odmor",     "fokus": "Šetnja",      "napomena": "Aktivan oporavak" }
  ],

  "zagrevanje": [
    "5 min bicikl umerenim tempom",
    "Krugovi ramenima, 10 u svakom smeru"
  ],

  "treninzi": [
    {
      "naziv": "TRENING 1",
      "fokus": "Full Body A",
      "dan": "Ponedeljak",
      "vezbe": [
        {
          "naziv": "Leg press 45 stepeni",
          "grupe": [
            { "g": "Kvadriceps", "udeo": 1 },
            { "g": "Gluteus maximus", "udeo": 0.5 }
          ],
          "slozena": true,
          "skok": 2.5,
          "pauza": "3 min",
          "tempo": "2 sekunde spuštanje, kontrolisano guranje",
          "zamena": "Hack squat ili squat mašina.",
          "komentar": "Prve dve nedelje ostajemo na plitkoj dubini.",
          "serije": [
            { "ponavljanja": "8-12", "rpe": "7" },
            { "ponavljanja": "8-12", "rpe": "8" }
          ],
          "izvedba": [
            "Stopala u sredini platforme, u širini kukova.",
            "Spuštaj teret do dubine na kojoj nema nelagode u kuku."
          ]
        }
      ],
      "feedback": [
        "Kako se trening osećao (1-10)",
        "Bol ili nelagoda (DA/NE i opis)"
      ]
    }
  ],

  "pravilaProgresije": [
    "Kreni od kilaže koju možeš 8 puta, prva serija RPE 7, druga RPE 8."
  ],
  "legenda": [
    { "pojam": "RPE", "opis": "subjektivna procena napora, 1-10" }
  ],
  "napomene": [
    "Ako te nešto boli, preskoči tu vežbu i javi mi."
  ],
  "nedelja": 8
}
```

### Polja

| Polje | Obavezno | Napomena |
|---|---|---|
| `klijent.ime` | preporučeno | ide u zaglavlje PDF-a |
| `klijent.datum` | ne | ako je prazno, zaglavlje ga preskoči |
| `parametri.*` | ne | popunjava tabelu "Parametri programa" |
| `parametri.trajanjeBloka` | **da** | tačan broj nedelja, npr. `"8 nedelja"`. **Jedini izvor broja nedeljnih kartica u Google tabeli** - dizajner uzima broj iz ovog polja (raspon `"8-12"` = gornja granica, 12). Trener ga menja u dizajneru u tabeli Parametri programa |
| `nedelja` | **da** | isti broj kao čist broj (`8`); koristi se samo ako u `trajanjeBloka` nema broja. Pri izvozu JSON-a dizajner ga sam usklađuje sa `trajanjeBloka` |
| `raspored[]` | ne | ako izostane, dobiješ podrazumevanu nedelju |
| `treninzi[].naziv` | **da** | mora da se poklapa sa `raspored[].trening` |
| `vezbe[].naziv` | **da** | po njemu se traži vežba u biblioteci |
| `vezbe[].grupe` | ne | **ako izostane, dopunjava se iz biblioteke vežbi** |
| `vezbe[].serije` | ne | ako izostane, dobiješ 2 serije 8-12 (RPE 7 i 8) |
| `vezbe[].izvedba` | preporučeno | ako izostane, uzima se iz biblioteke ako vežba postoji |
| `vezbe[].zamena` | preporučeno | dizajner te upozori ako fali |
| `vezbe[].video` | **ne šalji** | link ka snimku izvedbe (YouTube) - trener ga upisuje ručno u dizajneru, u PDF-u je klikabilan. Ne izmišljaj linkove. Ako ga ipak uvoziš: `"video": "https://youtu.be/..."`, a u tekstu `Video: https://...` |
| `serije[].kg` | **ne šalji** | vidi dole |

### `grupe` i `udeo` - zašto postoji

`udeo` određuje koliko se ta vežba broji u tabeli nedeljnog volumena:

- `udeo: 1` - sve serije te vežbe se broje toj grupi
- `udeo: 0.5` - broji se pola serija

Primer: rumunsko mrtvo dizanje ide `gluteus 1`, `zadnja loža 0.5`. Ukupan broj
radnih serija se pri tome **ne duplira** - vežba i dalje ima onoliko serija
koliko ima.

Tabela volumena se **računa sama** iz vežbi i serija. Ne šalje se u JSON-u i ne
može ručno da se pregazi - upravo zato ne može da se raziđe sa stvarnim planom.

### `kg` i `odrađeno` - namerno se nikad ne šalju

**Ne popunjavaj `serije[].kg` ni `serije[].odradjeno`.**

Te vrednosti klijentkinja upisuje uživo u Google tabeli koju dizajner sam
generiše iz istog JSON-a (19.08.2026) - u samom PDF-u tih kolona nema. Tabela
NE računa šta ide sledeće: kako klijent napreduje objašnjava se u
`pravilaProgresije` (i `primerProgresije`), koji idu u PDF.

---

## 2. Tekst format (za copy-paste)

Kad je lakše diktirati nego praviti JSON. Isti podaci, samo linijski.

```
KLIJENT: Ime Prezime
DATUM: 16.08.2026
POL/GODINE: Ž / 28
VISINA/TEZINA: 168 cm / 64 kg
CILJ: Redukcija uz očuvanje mišićne mase.
STAŽ: Povratnica posle 5 godina pauze.
NAPOMENE: Artritis kukova, bez skokova.
PARAMETRI: Full Body | 3x nedeljno | Dupla progresija | 8 nedelja | 60-75 min | koraci dnevno

RASPORED:
- Ponedeljak | TRENING 1 | Full Body A | prvi trening u nedelji
- Utorak | Odmor | Šetnja | aktivan oporavak

ZAGREVANJE:
1. 5 min bicikl umerenim tempom
2. Krugovi ramenima, 10 u svakom smeru

# TRENING 1 | Full Body A | Ponedeljak

## Leg press 45 stepeni | 3 min | prve dve nedelje plitka dubina
Serija 1 | 8-12 | RPE 7
Serija 2 | 8-12 | RPE 8
Tempo: 2 sekunde spuštanje, kontrolisano guranje
Zamena: Hack squat ili squat mašina
Grupe: Kvadriceps 1, Gluteus maximus 0.5
1. Stopala u sredini platforme, u širini kukova.
2. Spuštaj teret do dubine na kojoj nema nelagode u kuku.

## Chest press mašina | 3 min
Serija 1 | 8-12 | RPE 7
Serija 2 | 8-12 | RPE 8
Zamena: Bench press sa bučicama
1. Namesti sedište tako da su ručke u visini sredine grudi.

FEEDBACK:
- Kako se trening osećao (1-10)
- Bol ili nelagoda (DA/NE i opis)

PRAVILA PROGRESIJE:
- Kreni od kilaže koju možeš 8 puta, prva serija RPE 7, druga RPE 8.

LEGENDA:
- RPE = subjektivna procena napora, 1-10
```

### Pravila čitanja

| Oblik | Znači |
|---|---|
| `KLJUČ: vrednost` | polje zaglavlja |
| `# Naziv \| fokus \| dan` | novi **trening** |
| `## Naziv \| pauza \| komentar` | nova **vežba** |
| `Serija N \| ponavljanja \| RPE X` | jedna serija |
| `Tempo:` `Zamena:` `Pauza:` `Grupe:` | polja tekuće vežbe |
| `1.` `2.` `3.` unutar vežbe | koraci izvedbe |
| `- stavka` posle `RASPORED:` itd. | stavka te sekcije |

Sekcije se pišu velikim slovima na svom redu: `RASPORED:`, `ZAGREVANJE:`,
`FEEDBACK:`, `PRAVILA PROGRESIJE:`, `LEGENDA:`, `NAPOMENE:`.

---

## 3. Šta se dešava posle uvoza

1. Za svaku vežbu se traži poklapanje u **biblioteci vežbi** (po nazivu,
   tolerantno na padeže i velika slova).
2. Ako se nađe, dopunjavaju se polja koja nisi poslao: `grupe`, `slozena`,
   `skok`, `pauza`, `tempo`, `zamena`, `izvedba`.
3. Ako se ne nađe, vežba i dalje ulazi u plan - samo sa grupom `Ostalo`.
   Postaviš joj grupe ručno, dugmetom **grupe**.
4. Tabela nedeljnog volumena se izračuna.
5. Otvori se **Provera** sa spiskom onoga što fali (vežba bez izvedbe, vežba
   bez zamene, raspored koji pominje nepostojeći trening…). Ništa nije
   blokirano - to je podsetnik, ne greška.

---

## 4. Prompt za bota koji piše sadržaj

Ovo možeš da zalepiš svom botu kao instrukciju:

```
Kad ti tražim plan treninga, vrati mi ga kao JSON u tačno ovom obliku:

{
  "klijent": { "ime", "datum", "polGodine", "visinaTezina", "cilj", "staz", "napomene" },
  "parametri": { "split", "frekvencija", "model", "trajanjeBloka", "trajanjeTreninga", "kardio", "napomena" },
  "raspored": [ { "dan", "trening", "fokus", "napomena" } ],
  "zagrevanje": [ "korak", ... ],
  "treninzi": [ {
      "naziv": "TRENING 1", "fokus", "dan",
      "vezbe": [ {
        "naziv", "slozena": true/false, "skok": 2.5, "pauza", "tempo", "zamena", "komentar",
        "grupe": [ { "g": "Kvadriceps", "udeo": 1 } ],
        "serije": [ { "ponavljanja": "8-12", "rpe": "7" } ],
        "izvedba": [ "korak 1", "korak 2" ]
      } ],
      "feedback": [ "pitanje", ... ]
  } ],
  "pravilaProgresije": [ ... ], "legenda": [ { "pojam", "opis" } ], "napomene": [ ... ],
  "nedelja": 8
}

Pravila:
- Sve na srpskom, latinicom. Dijakritika (č ć ž š đ) NIJE obavezna -
  dosadašnja praksa ih ne koristi, može i bez njih.
- Nikad ne koristi em dash (Unicode U+2014, dugačku crtu) - koristi
  običnu crtu "-".
- NIKAD ne popunjavaj "kg" ni "odradjeno" u serijama. Te vrednosti klijent
  upisuje uživo u Google tabeli - u PDF-u tih kolona više nema.
- "pauza" izostavi po pravilu - dizajner sam ubacuje opšte pravilo (uvek
  minimum 2 minuta, i pri unilateralnim vežbama, u praksi onoliko koliko
  treba da umor ne utiče na radnu seriju, može biti i 5+ min). Popuni je
  SAMO kad ta vežba treba nešto drugačije, i napiši i zašto.
- "udeo" je 1 kad vežba puni grupu u celosti, 0.5 kad je puni upola
  (npr. rumunsko mrtvo: gluteus 1, zadnja loža 0.5).
- Ne šalji tabelu volumena, ona se računa automatski.
- Broj nedelja piši na dva mesta i neka se slažu: "trajanjeBloka": "8 nedelja"
  i "nedelja": 8. Iz tog broja se pravi isto toliko kartica u Google tabeli.
  Jedan tačan broj, ne raspon ("8-12 nedelja" = 12 kartica). 1 do 20.
- Broj serija i cilj RPE se RAZLIKUJU po vežbi - nije uvek 2 serije.
  Vežba "do otkaza" (npr. abdukcija, trbušnjaci) ide sa 1 serijom i
  RPE ciljem tipa "10, do otkaza".
- Svaka vežba treba "zamena" (šta ako je mašina zauzeta) i bar 3 koraka
  u "izvedba" - pune rečenice s kontekstom (zašto, na šta da pazi), ne
  telegrafski stil.
- "feedback" pitanja se NE štampaju u PDF-u; u Google tabeli se dodaju
  ispod fiksnih pitanja na kartici Feedback (grupa po treningu) i klijent
  neobavezno odgovara (jedno polje, upisuje najnoviji odgovor). Fiksna opšta pitanja (osećaj, bolovi,
  uživanje, ishrana, pohvale, kritika...) već postoje - ne ponavljaj ih.
  Prazan niz je dozvoljen. Pitanja PRILAGODI konkretnom klijentu, na osnovu njegovih
  napomena/ograničenja (npr. ako klijent ima bolove u kolenu, dodaj
  pitanje baš o tome) - ne šalji uvek ista 2 generička pitanja.
- NE stavljaj u "legenda" objašnjenja tipa "ŽUTA POLJA" / "SIVA POLJA" -
  to je iz starog Excel šablona sa obojenim ćelijama. Dizajner nema
  obojena polja, a KG/Odrađeno ni ne postoje u PDF-u - ne treba legenda.
- Ne pravi posebnu nedeljnu tabelu za upis kilaže po nedeljama (stari
  Excel list "Progresija") - tu funkciju sad radi Google tabela koju
  dizajner sam generiše.
- Lice/obraćanje: kad rečenica pominje trenera, piši u prvom licu
  ("javi mi", ne "javi treneru"). Kad se obraća klijentkinji, obraćaj
  joj se direktno u drugom licu ("uradi", "javi", ne bezlično/treće
  lice). Važi za "napomene", "zamena", "komentar" i slična polja.
- Vrati SAMO JSON, bez objašnjenja oko njega.
```
