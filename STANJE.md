# Stanje projekta

Poslednje ažuriranje: 16.08.2026. (kasno veče - kvačice, brend boja,
Google tabela, em dash pravilo)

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

### Specifično za DIETS
- Makroi po sastojku, varijanti, obroku i danu
- Auto-usaglašavanje gramaža na ciljne makroe
- Promena dnevnih kalorija sa preraspodelom po obrocima
- Diet break i refeed preseti
- Baza namirnica sa punom srpskom latinicom (č ć ž š đ)

### Google tabela za klijenta (samo WORKOUTS, za sada)

`_REFERENCA/google/Kod.gs` - Apps Script koji ide u nalog trenera
(dpxfitnes@gmail.com), pravi tabelu po klijentu sa:
- karticom **Uputstvo** (redizajnirana, sadržajno odvojeno od izgleda -
  menja se `sadrzajUputstva()`, izgled ostaje netaknut), objašnjava RPE 6-10
  i sve tri vrednosti kolone Status
- karticom po **nedelji** bloka - kolona **Status** se računa iz **prve
  serije** svake vežbe (dogovor 16.08.2026, ne iz svih serija)
- karticom **Merenja** - težina se unosi **svaki dan** (ne nedeljno),
  datumi su unapred popunjeni od datuma plana
- karticom **Grafikoni** - 3 linijska grafikona (težina, struk, kukovi) koji
  se sami šire kako se dodaju novi dani

Postavljanje: `_REFERENCA/google/UPUTSTVO.md`. **Napomena:** kod je proveren
kroz `test-kod-gs.js`, koji ga stvarno izvršava protiv lažnog
Google Sheets/Drive API-ja (`lazni-apps-script.js`) - ali nikad nije pokrenut
na pravom Google nalogu, jer ja nemam pristup korisnikovom nalogu. Prva
prava probna izrada tabele treba da se odradi ručno.

---

## Provere

```
node _REFERENCA/test-trening.js     91    motor treninga
node _REFERENCA/test-render.js      28    prikaz i ispis
node _REFERENCA/test-spec.js        76    primeri iz SPEC.md stvarno rade
node _REFERENCA/test-seed.js        33    ugrađeni početni šablon
node _REFERENCA/test-provera.js     23    dugme Provera u oba dizajnera
node _REFERENCA/test-kvacice.js     12    srpska latinica sa kvačicama svuda
node _REFERENCA/test-bez-crte.js     1    nigde nema em dash karaktera
node _REFERENCA/test-diet.js        53    motor ishrane
node _REFERENCA/test-sheets.js      46    slanje plana u Google tabelu
node _REFERENCA/test-kod-gs.js      40    Kod.gs stvarno izvršen protiv lažnog Sheets/Drive API-ja
                                   ---
                                    403   prolazi, 0 pada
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
