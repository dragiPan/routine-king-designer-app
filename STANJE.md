# Stanje projekta

Poslednje ažuriranje: 17.08.2026. (menstrualni ciklus, dnevna/nedeljna
merenja, napredak po vežbi u Grafikonima, BOT-PROMPT.md za oba dizajnera)

---

## Šta je gotovo

Oba dizajnera rade, otvaraju se duplim klikom, prave PDF.

| | WORKOUTS | DIETS |
|---|---|---|
| Dokument je editor | da | da |
| Uvoz JSON | da | da |
| Uvoz iz teksta | da | da |
| Izvoz JSON | da | da |
| Šabloni | da | da |
| Biblioteka | vežbe | jela / namirnice |
| Klijenti | da | da |
| Provera | da | da |
| Undo / redo | da | da |
| PDF (A4) | da | da |
| Ugrađen početni šablon | da | da |
| `SPEC.md` za botove | da | da |
| `README.md` uputstvo | da | da |

### Specifično za WORKOUTS
- Tabela nedeljnog volumena - računa se sama iz vežbi i serija
- Kalkulator duple progresije (trenerski, **ne štampa se**)
- Deload (seče serije **i** kilažu) i devolume (samo serije)
- KG i Odrađeno su **prava polja** - kucaju se u dizajneru; ako ostanu
  prazna, u PDF-u izlaze kao linija za ruku
- **Tabela za klijenta** (Google Sheets) - vidi odeljak niže
- **`WORKOUTS/BOT-PROMPT.md`** - samostalan fajl za lepljenje u DRUGOG bota
  (onaj koji piše sadržaj planova), da zna u kom obliku da izveze gotov
  plan za uvoz ovde. Proveren realnim primerom drugog klijenta - vidi
  `_REFERENCA/test-bot-prompt.js` (29/0)

### Specifično za DIETS
- Makroi po sastojku, varijanti, obroku i danu
- Auto-usaglašavanje gramaža na ciljne makroe
- Promena dnevnih kalorija sa preraspodelom po obrocima
- Diet break i refeed preseti
- Baza namirnica sa punom srpskom latinicom (č ć ž š đ)
- **`WORKOUTS/BOT-PROMPT.md`** dobio blizanca: **`DIETS/BOT-PROMPT.md`** -
  isti princip, samostalan fajl za bota koji piše sadržaj plana ishrane.
  Za razliku od treninga, ovaj sadržaj **treba** punu dijakritiku (potvrđeno
  u `primer-plan.json`) - dve različite konvencije, ne mešati ih. Dodato i
  objašnjenje za `fiksno` (sastojci bez gramaže, npr. "so, biber po ukusu")
  i ručni `makroi` override po varijanti (za nepoznate/kupovne proizvode) -
  oba postojala u kodu, ali nisu bila dokumentovana u JSON delu SPEC-a.
  Usput dopunjen i `DIETS/SPEC.md` istim pravilima. Provereno u
  `test-spec-ishrana.js` (34/0, nov - SPEC.md nikad ranije nije imao svoj
  test) i `test-bot-prompt-ishrana.js` (32/0).

### Google tabela za klijenta (samo WORKOUTS, za sada)

`_REFERENCA/google/Kod.gs` - Apps Script koji ide u nalog trenera
(dpxfitnes@gmail.com), pravi tabelu po klijentu sa:
- karticom **Uputstvo** (sadržajno odvojeno od izgleda - menja se
  `sadrzajUputstva()`, izgled ostaje netaknut), objašnjava RPE 6-10, sve tri
  vrednosti kolone Status i kolonu Ciklus
- karticom po **nedelji** bloka, 11 kolona (dodata **Ciklus** kućica pre
  Statusa) - kolona **Status** se računa iz **prve serije** svake vežbe
  (dogovor 16.08.2026, ne iz svih serija)
- **Ciklus** - kućica po vežbi (17.08.2026); kad je čekirana, ceo red menja
  boju (ljubičasta `#8B5CF6` / `#F7F4FE`), preko uslovnog formata po grupi.
  Status ćelija zadržava svoju boju jer njena pravila idu prva u listi.
- karticom **Merenja** - **težina/koraci/san svaki dan**, **struk/kukovi
  jednom nedeljno** (17.08.2026, ranije je sve bilo dnevno) - nedeljne kolone
  se zasivljuju van dana merenja preko `MOD(ROW()-2,7)<>0` uslovnog formata
- skrivenom karticom **Podaci** - sažima sve nedelje po vežbi (KG po nedelji,
  prosek van/u ciklusu); **osvežava se pri SVAKOM pozivu** `napraviTabelu`
  (za razliku od ostalih kartica koje se prave samo jednom), jer je to jedini
  način da se novi unosi klijentkinje odraze u Grafikonima
- karticom **Grafikoni** - 5 grafikona merenja (težina, struk, kukovi, koraci,
  san) + odeljak **Napredak po vežbi**: padajuća lista (validacija na
  `Podaci!A`), grafikon kilaže po nedeljama za izabranu vežbu, i - ako je
  Ciklus ikad obeležen za tu vežbu - grafikon poređenja proseka van/u
  ciklusu. Vezuje se preko `INDEX/MATCH` staging formula, ne preko
  QUERY/array-stacking uživo formula (razmatrano, odbačeno kao previše
  rizično bez mogućnosti live testiranja - vidi commit `Ciklus tracking...`).

Postavljanje: `_REFERENCA/google/UPUTSTVO.md`. **Napomena:** kod je proveren
kroz `test-kod-gs.js` (72 provere), koji ga stvarno izvršava protiv lažnog
Google Sheets/Drive API-ja (`lazni-apps-script.js`) - uključujući stvarnu
agregaciju KG/Ciklus podataka kroz više nedelja - ali **nikad nije pokrenut
na pravom Google nalogu**, jer ja nemam pristup korisnikovom nalogu. Prva
prava probna izrada tabele treba da se odradi ručno; najrizičniji deo je
padajuća lista + INDEX/MATCH u Grafikonima (najsloženiji, nikad live-testiran).

**17.08.2026:** korisnik je slučajno prvi put pokrenuo skript na
`dtm.pantovic@gmail.com` (nalog povezan sa Claude sesijom) umesto na
`dpxfitnes@gmail.com`. Sledeći pokušaj ide na pravi nalog - ništa iz ovog
projekta to ne zahteva da se menja, samo je vredelo zabeležiti.

---

## Provere

```
node _REFERENCA/test-trening.js     91    motor treninga
node _REFERENCA/test-render.js      28    prikaz i ispis
node _REFERENCA/test-spec.js        76    primeri iz WORKOUTS/SPEC.md stvarno rade
node _REFERENCA/test-spec-ishrana.js 34   primeri iz DIETS/SPEC.md stvarno rade
node _REFERENCA/test-seed.js        33    ugrađeni početni šablon
node _REFERENCA/test-provera.js     23    dugme Provera u oba dizajnera
node _REFERENCA/test-kvacice.js     12    srpska latinica sa kvačicama svuda
node _REFERENCA/test-bez-crte.js     1    nigde nema em dash karaktera
node _REFERENCA/test-diet.js        53    motor ishrane
node _REFERENCA/test-sheets.js      49    slanje plana u Google tabelu
node _REFERENCA/test-kod-gs.js      72    Kod.gs stvarno izvršen protiv lažnog Sheets/Drive API-ja
node _REFERENCA/test-bot-prompt.js  30    WORKOUTS/BOT-PROMPT.md primer se stvarno uveze
node _REFERENCA/test-bot-prompt-ishrana.js 32  DIETS/BOT-PROMPT.md primer se stvarno uveze
                                   ---
                                    534   prolazi, 0 pada
```

Vizuelna provera ispisa (traži Edge, Brave ili Chrome - na ovoj mašini je Edge):

```
node _REFERENCA/napravi-pdf.js      pravi PDF oba dizajnera u _REFERENCA/pdf/
node _REFERENCA/slike-strana.js     seče ih na slike po stranama u _REFERENCA/slike/
```

Trenutno: plan treninga 18 strana, plan ishrane 17 strana (A4).

---

## Otvoreno - čeka tvoju odluku

### 1. Legenda pominje „žuta" i „siva" polja

U `WORKOUTS/primer-plan.json`, u sekciji Legenda, stoje dva reda:

> **ŽUTA POLJA** - Polja koja ti popunjavaš…
> **SIVA POLJA** - Automatski izračun, sama se popunjavaju…

To je nasleđeno iz Excel-a. U PDF-u **nema** žutih ni sivih polja - kolone koje
klijentkinja popunjava su prazne linije sa oznakom *(upisuješ ti)*.

Nisam dirao, jer je to tekst koji ti pišeš klijentu. Ali pošto je taj plan sada
i ugrađeni šablon, ta dva reda bi se prenela na svakog novog klijenta.
Predlog: obriši ta dva reda i ostavi red **KG** i **Odrađeno**, koji već tačno
opisuju šta se popunjava.

**17.08.2026 - potvrđeno da se ponavlja:** demo plan za drugog klijenta
(`Plan_treninga_klijentkinja_Split.xlsx`, koji si poslao) ima ISTU legendu sa
ŽUTA/SIVA POLJA. Znači bot koji piše sadržaj to dosledno dodaje po navici iz
starog Excel šablona. `WORKOUTS/BOT-PROMPT.md` sad eksplicitno traži da se to
ne šalje - ali za VEĆ postojeći plan (ugrađeni šablon) ova stavka i dalje čeka
tvoju odluku.

### 1b. Tabela simptoma za deload nema svoje mesto u JSON šemi

Isti demo fajl ima razrađen odeljak "DELOAD, KADA GA UVODIMO" - 5 pitanja
za samoprocenu (da/ne) i tabela koja mapira broj potvrdnih odgovora na
akciju (0-1 nastavljamo, 2 devolume, 3+ deload). Trenutna JSON šema nema
poseban prostor za ovakvu tabelu - najbliže što postoji je `pravilaProgresije`
(niz rečenica), gde bi ovo ušlo kao proza, izgubivši tabelarni oblik.

Nisam menjao šemu za ovo večeras, jer nisi tražio - samo beležim da postoji,
za slučaj da poželiš poseban odeljak "kada uvodimo deload" u dizajneru.

### 2. Nesklad u Excel tabeli volumena

U `Plan_treninga_klijentkinja.xlsx`, ručno održan „Pregled volumena" se razišao
sa stvarnim planom:

| | u tvojoj tabeli | stvarno iz vežbi |
|---|---|---|
| Trening 2, ukupno radnih serija | 13 | **11** |
| Trening 2, zadnja loža | 3 | **2** |

Sam sheet to potvrđuje - ćelija `UKUPNO RADNIH SERIJA` za Trening 2 kaže 11.
Znači greška je u ručno kucanoj tabeli pregleda, ne u planu.

U aplikaciji se ta tabela računa iz vežbi, pa se ovo više ne može desiti.
Ništa ne treba da radiš, ovo je samo da znaš zašto se brojevi razlikuju od
onih na koje si navikao.

### 3. Preimenovanje foldera

Folder se zove `PLAND AND PROGRAM` (slovna greška, treba `PLAN`).
Rekao si da ga ne diramo - prečice pokazuju na trenutno ime.
Kod ne zavisi od imena foldera, tako da može bilo kada.

### 4. Google tabela - prvo pravo pokretanje

`Kod.gs` je proveren koliko je moguće bez tvog naloga (test-kod-gs.js
stvarno izvršava skript protiv lažnog Google Sheets/Drive API-ja), ali
nikad nije pokrenut na pravom Google nalogu. Prvi put kad ga postaviš po
`UPUTSTVO.md` i napraviš probnu tabelu, moguće je da nešto sitno zapne
(najverovatnije oko dozvola pri prvom pokretanju - uputstvo ima odeljak
za to). Javi šta se desi pa doteram.

---

## Kako se nastavlja rad

Istorija je u git-u, svaki korak je zaseban commit:

```
git log --oneline
git show <commit>
```

Ako nešto pođe naopako:

```
git diff                 šta je promenjeno a nije sačuvano
git checkout -- <fajl>   vrati jedan fajl
```

Trajno pamćenje između sesija je u
`C:\Users\Dragi Pantovic\.claude\projects\D--\memory\` (Graphiti / MCP nije
povezan, pa ide preko fajlova).
