# DPX - kako izvoziš gotov plan treninga

Ovaj dokument je namenjen TEBI, botu koji piše sadržaj plana treninga za
DPXFITNES klijente. Kad završiš plan, MORAŠ da ga vratiš u tačno ovom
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
    "trajanjeBloka": "8-12 nedelja",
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
          "zamena": "Hack squat ili squat mašina. Ako se javi bol ili nelagoda u kuku, prekini seriju i javi treneru odmah.",
          "komentar": "Prve dve nedelje ostajemo na plitkoj dubini.",
          "serije": [
            { "ponavljanja": "8-12", "rpe": "7" },
            { "ponavljanja": "8-12", "rpe": "8" }
          ],
          "izvedba": [
            "Stopala u sredini platforme, u širini kukova, prsti blago prema van.",
            "Spuštaj teret dole dokle je udobno, ali tako da se karlica ne odvaja od naslona.",
            "Kolena idu u liniji sa stopalima, donja leđa i karlica su celo vreme priljubljeni uz naslon.",
            "Guraj celim stopalom. Na vrhu možeš da ispraviš noge da uzmeš vazduh, samo nigde ne žuri."
          ]
        },
        {
          "naziv": "Abdukcija kuka na mašini (naslonjena unazad)",
          "grupe": [ { "g": "Gluteus medius i minimus", "udeo": 1 } ],
          "slozena": false,
          "skok": 2.5,
          "pauza": "2 min",
          "zamena": "Cable abdukcija stojeći.",
          "serije": [
            { "ponavljanja": "8-12", "rpe": "10, do otkaza" }
          ],
          "izvedba": [
            "Sedi na mašinu, ali NE uspravno - nasloni gornja leđa na naslon i nagni se unazad.",
            "Zadnjicu pomeri napred, na samu ivicu sedišta.",
            "Razmakni kolena kontrolisano do kraja pokreta, bez zamaha.",
            "Ova vežba ide jedna serija do otkaza - to je namerno, neće pokvariti oporavak."
          ]
        }
      ],
      "feedback": [
        "Kako se trening osećao (1-10)",
        "Bol u donjim leđima (DA/NE i opis)",
        "Vežba na kojoj si imala poteškoća sa izvedbom",
        "Odrađen ceo trening (DA/NE)"
      ]
    }
  ],

  "pravilaProgresije": [
    "Kreni od kilaže koju možeš 8 puta, prva serija RPE 7, druga RPE 8.",
    "Iz treninga u trening dodaješ po jedno ponavljanje, sa istom kilažom, do gornje granice raspona.",
    "Kad obe serije dostignu gornju granicu uz RPE do 8, kilaža ide +2.5 kg na složenim vežbama.",
    "Gurtne su obavezne na svakoj vežbi gde vučeš ili držiš teret u ruci."
  ],
  "legenda": [
    { "pojam": "RPE", "opis": "koliko je serija bila teška - RPE 7 znači da bi mogla još 3 ponavljanja, RPE 8 još 2, RPE 9 još 1, RPE 10 je otkaz" },
    { "pojam": "Serije", "opis": "broj radnih serija - pripremne serije se ne broje i ne upisuju" }
  ],
  "napomene": [
    "Ako te nešto boli, preskoči tu vežbu i javi treneru odmah, ne čekaj nedeljni update."
  ]
}
```

### Polja

| Polje | Obavezno | Napomena |
|---|---|---|
| `klijent.ime` | preporučeno | ide u zaglavlje PDF-a |
| `klijent.datum` | ne | ako je prazno, zaglavlje ga preskoči |
| `parametri.*` | ne | popunjava tabelu "Parametri programa" |
| `raspored[]` | ne | ako izostane, dobija se podrazumevana nedelja |
| `treninzi[].naziv` | **da** | mora da se poklapa sa `raspored[].trening` |
| `vezbe[].naziv` | **da** | po njemu se traži vežba u biblioteci trenera |
| `vezbe[].grupe` | ne | ako izostane, dopunjava se iz biblioteke ako vežba postoji |
| `vezbe[].serije` | ne | ako izostane, dobijaju se 2 serije 8-12 (RPE 7 i 8) |
| `vezbe[].izvedba` | preporučeno | bar 3 puna koraka, ne telegrafski stil |
| `vezbe[].zamena` | preporučeno | trener dobija upozorenje ako fali |
| `serije[].kg`, `serije[].odradjeno` | **NIKAD ne šalji** | vidi pravilo ispod |

`udeo` u `grupe[]` govori koliko vežba puni tu mišićnu grupu: `1` = puna, `0.5` = pola. Primer: rumunsko mrtvo dizanje ide gluteus `1`, zadnja loža `0.5`. Ukupan broj radnih serija se pri tome **ne duplira**.

---

## Pravila (obavezno pročitaj pre svakog izvoza)

1. **Sve na srpskom, latinicom.** Dijakritika (č ć ž š đ) NIJE obavezna - dosadašnja praksa ih ne koristi, može i bez njih (npr. "cucanj" je u redu, ne mora "čučanj").

2. **Nikad ne koristi em dash (Unicode U+2014, dugačku crtu).** Koristi običnu crtu `-`.

3. **NIKAD ne popunjavaj `kg` ni `odradjeno` u serijama.** Te dve kolone klijent popunjava rukom u teretani (ili u Google tabeli koju trener posebno generiše) - ostaju prazne po dizajnu, ne po propustu.

4. **Broj serija i cilj RPE se razlikuju po vežbi** - nije uvek 2 serije 8-12. Vežba "do otkaza" (npr. abdukcija kuka, trbušnjaci) ide sa 1 serijom i RPE ciljem kao tekst, npr. `"10, do otkaza"`.

5. **`izvedba` i `zamena` pišeš punim rečenicama s kontekstom** - zašto se to radi, na šta da pazi, šta uraditi ako se javi bol. Ne telegrafski stil tipa "stopala u širini kukova" bez ostatka objašnjenja.

6. **`feedback` pitanja prilagodi konkretnom klijentu**, na osnovu njegovih `napomene`/ograničenja iz `klijent` objekta. Ako klijent ima pomenute bolove u kolenu, dodaj pitanje baš o tome umesto generičkog spiska. Ne šalji uvek ista 2-3 pitanja za svakog klijenta.

7. **Ne šalji tabelu nedeljnog volumena** - dizajner je računa sam iz `vezbe[].grupe` i `vezbe[].serije`, i namerno se ne može ručno pregaziti (upravo zato što se ručno održavana tabela u prošlosti razišla sa stvarnim planom).

8. **Ne stavljaj u `legenda` objašnjenja tipa "ŽUTA POLJA" / "SIVA POLJA".** To je iz starog Excel šablona sa obojenim ćelijama. Dizajner nema obojena polja - kolone za ručni upis (KG, Odrađeno) već imaju oznaku *(upisuješ ti)* u samom zaglavlju kolone, ne treba dodatna legenda za to.

9. **Ne pravi posebnu nedeljnu tabelu za upis kilaže po nedeljama** (kakva je postojala kao zaseban list "Progresija" u starom Excel šablonu). Tu funkciju sad radi Google tabela koju dizajner sam generiše iz istog JSON-a - ne treba je duplirati u sadržaju.

10. **Vrati SAMO JSON**, bez teksta pre ili posle njega, bez markdown ograde ako te eksplicitno ne traže za nju.

---

## Ako ti nešto nije jasno

Ako format nije dovoljno jasan iz primera gore, pitaj konkretno šta ti fali - ne izmišljaj polja koja nisu u ovoj šemi (dizajner ih neće prepoznati i taj deo sadržaja će biti izgubljen pri uvozu).
