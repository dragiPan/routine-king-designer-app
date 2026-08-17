# DPX · Dizajner plana treninga

Dupli klik na **`index.html`**. Otvara se u pregledaču koji ti je podrazumevan
(na ovom računaru: Edge ili Brave - oba rade jednako dobro, Chrome nije potreban).
Nema instalacije, nema interneta, nema naloga. Sve ostaje na tvom računaru.

---

## Radni tok

1. **Uvoz** - zalepi plan koji ti je vratio bot (JSON ili običan tekst).
   Format je opisan u `SPEC.md`; taj fajl daj botu kao instrukciju.
2. **Sredi** - sve u dokumentu je izmenjivo. Ono što vidiš na ekranu je tačno
   ono što izlazi na papir.
3. **Provera** - kaže ti šta fali (vežba bez izvedbe, bez zamene, raspored koji
   pominje trening koji ne postoji). Ništa nije blokirano, to je podsetnik.
4. **Sačuvaj kao PDF** - `Ctrl+P`, pa *Sačuvaj kao PDF*.

### Podešavanja štampe (samo prvi put)

| Stavka | Vrednost |
|---|---|
| Odredište | Sačuvaj kao PDF |
| Veličina papira | A4 |
| Margine | Podrazumevano |
| Zaglavlja i podnožja | **isključeno** |
| Pozadinska grafika | **uključeno** |

Bez poslednja dva PDF izgleda osiromašeno - nema narandžastih naslova i
sivih polja, a na vrhu svake strane piše adresa fajla.

---

## Alatna traka

| Dugme | Šta radi |
|---|---|
| **Uvoz** | Zalepi ceo plan odjednom - JSON ili tekst |
| **Izvoz JSON** | Snima plan kao fajl, za arhivu ili slanje |
| **Šabloni** | Sačuvaj ceo plan kao polaznu tačku za sledećeg klijenta |
| **Biblioteka vežbi** | Ugrađene vežbe + one koje si ti sačuvao |
| **Klijenti** | Sačuvani planovi po imenu klijenta |
| **Provera** | Spisak onoga što fali u planu |
| **Tabela za klijenta** | Pravi Google tabelu koju klijentkinja popunjava (vidi niže) |
| **+ Trening** | Dodaje nov trening na kraj |
| **← Vrati** | `Ctrl+Z`. Ima 60 koraka unazad |
| **Nov plan** | Prazan plan od nule |
| **Sačuvaj kao PDF** | `Ctrl+P` |

Prečice: `Ctrl+Z` vrati, `Ctrl+Y` ponovi, `Ctrl+S` snimi, `Esc` zatvori prozor.

Plan se sam čuva u pregledaču dok radiš. Ako slučajno zatvoriš prozor, otvoriš
ga ponovo i plan je tu.

---

## Uređivanje

Svako polje se klikne i kuca. Dugmići uz svaki red:

| | |
|---|---|
| `↑` `↓` | pomeri gore/dole |
| `×` | obriši |
| `+ serija`, `+ korak`, `+ vežba` | dodaj |
| `⧉` | kopiraj vežbu ispod (sa svim serijama i izvedbom) |
| `↓ sačuvaj` | pošalji vežbu u biblioteku, za sledeći put |

### Po vežbi postoje još tri dugmeta

**`grupe`** - koje mišićne grupe vežba puni i sa kojim udelom.
Udeo `1` znači da se sve serije broje toj grupi, `0.5` da se broji pola.
Primer: rumunsko mrtvo dizanje → gluteus `1`, zadnja loža `0.5`.
Tu se podešava i skok kilaže i da li je vežba složena.

**`progresija`** - kalkulator, opisan niže.

**`alati`** (na nivou treninga) - deload i devolume.

---

## Tabela nedeljnog volumena

Računa se **sama**, iz vežbi i serija koje su u planu. Ne popunjava se ručno i
ne može ručno da se pregazi.

To je namerno: u tvojoj Excel tabeli ručno održan pregled volumena se vremenom
razišao sa stvarnim planom (Trening 2 je u pregledu imao 13 radnih serija, a
stvarno ih je bilo 11 - sam sheet je to protivrečio u ćeliji
`UKUPNO RADNIH SERIJA`). Ovako se to ne može desiti.

---

## Progresija - trenerski alat

Dugme **`progresija`** na svakoj vežbi. **Ne ide u PDF.**

Uneseš šta je klijentkinja stvarno odradila prošli trening - kilažu, ponavljanja
po svakoj seriji, najviši RPE - i alat kaže šta je sledeći cilj, po tvojim
pravilima:

| Situacija | Predlog |
|---|---|
| RPE preko 8 | ista kilaža, isti cilj još jedan trening |
| sve serije na gornjoj granici, RPE do 8 | **+ skok kilaže**, ponavljanja padaju na donju granicu |
| inače | ista kilaža, cilj = najslabija serija + 1 ponavljanje |

Složene vežbe idu `+2.5 kg`, izolacije onoliko koliko mašina dozvoljava
(podešava se u `grupe`).

Dugme **Izračunaj i upiši u plan** primeni predlog na sve serije te vežbe i
zapiše unos u dnevnik, da sledeći put imaš istoriju pred sobom.

### Zašto su kolone KG i Odrađeno prazne u PDF-u

Zato što ih klijentkinja popunjava rukom u teretani - to je tvoja
autoregulacija. U PDF-u stoje kao prazne linije sa oznakom *(upisuješ ti)*.

Kalkulator je odvojen baš zato da bi PDF ostao prazan. Ako se ikad pojavi
upisana kilaža u PDF-u koju nisi ti stavio - to je greška, javi.

---

## Tabela za klijenta (Google Sheets)

PDF je za čitanje. Za upisivanje klijentkinja dobija **Google tabelu** -
otvara je na telefonu, kuca odmah, bez naloga i bez prijave. Ti vidiš svaku
izmenu čim je upiše, jer je tabela u tvom Drive-u i ti si vlasnik.

Postavlja se **jednom**, uputstvo je u `_REFERENCA/google/UPUTSTVO.md`.
Ne traži nikakav ključ, nalog kod trećih strana ni plaćanje.

Posle toga: unesi ime klijenta → **Tabela za klijenta** → **Napravi tabelu**
→ dobiješ link koji pošalješ.

```
Moj disk / DPX Klijenti / <Ime klijenta> / DPX - <Ime> - Trening - 2026-08
```

| Kartica | Šta je |
|---|---|
| **Uputstvo** | objašnjenje za klijentkinju, na srpskom; RPE, Status, Ciklus |
| **Nedelja 1…N** | jedna po nedelji bloka; popunjava KG, Odrađeno, RPE, Napomenu, Ciklus |
| **Merenja** | težina/koraci/san svaki dan; struk/kukovi jednom nedeljno |
| **Grafikoni** | 5 grafikona merenja + napredak po vežbi sa poređenjem ciklusa |
| **Podaci** | skrivena radna kartica, sažima sve nedelje za Grafikone |

Kolona **Status** se popunjava sama iz **prve serije** vežbe (dogovor
16.08.2026 - ostale serije se namerno ne broje). To je namerno drugačije od
dugmeta `progresija` u dizajneru, koje gleda sve serije koje mu ručno uneseš
kad sedneš da pregledaš detaljnije. Tabela je za brz pregled uzgred, dugme
za detaljan pregled kad ti zatreba.

Kolona **Ciklus** - kućica po vežbi; kad je čekirana, ceo red te vežbe menja
boju (ljubičasta). Ništa ne menja u planu, samo obeležava - kasnije se koristi
u Grafikonima za poređenje proseka van/u ciklusu, po vežbi.

Grafikoni imaju padajuću listu vežbi: prvi grafikon prikazuje kilažu prve
serije kroz nedelje, drugi (ako je Ciklus ikad obeležen za tu vežbu) prosek
van ciklusa naspram u ciklusu. Osvežava se kad ponovo klikneš
**Napravi tabelu** za taj blok - ostalih pet grafikona (merenja) su uvek uživo.

Sve ovo je provereno u `_REFERENCA/test-kod-gs.js`, koje stvarno izvršava
Kod.gs protiv lažnog Google Sheets/Drive API-ja - ali **nikad nije pokrenuto
na pravom Google nalogu**. Prva prava izrada je prvi pravi test.

---

## Deload i devolume

Dugme **`alati`** u zaglavlju treninga.

**Deload** seče **oboje**: broj serija na pola *i* kilažu na zadati procenat
(podrazumevano 70%). RPE pada na 6. Trening dobije narandžastu traku sa
objašnjenjem da je cilj oporavak, ne rekord.

**Devolume** smanjuje **samo broj serija**, kilaža ostaje ista. Za nedelje kad
oporavak zaostaje a snaga je tu.

Oba se vraćaju sa `Ctrl+Z` ako se predomisliš.

---

## Fajlovi

```
WORKOUTS/
  index.html          ← ovo se otvara
  SPEC.md             ← format za tvoje botove
  README.md           ← ovaj fajl
  primer-plan.json    ← pravi plan, za probu
  css/
    app.css           ← izgled na ekranu
    print.css         ← izgled na papiru
  js/
    exercises.js      ← biblioteka vežbi
    state.js          ← računica (volumen, progresija, deload)
    io.js             ← uvoz, izvoz, čuvanje
    ui.js             ← crtanje dokumenta
    main.js           ← povezivanje dugmadi
```

### Dodavanje vežbi u biblioteku

Najlakše: napravi vežbu u planu kako treba, pa klikni `↓ sačuvaj`.

Trajno (da bude tu i posle brisanja podataka pregledača): dopiši je u
`js/exercises.js`, po uzoru na postojeće:

```js
{
  id: 'leg-press',
  naziv: 'Leg press 45 stepeni',
  grupe: [{ g: 'Kvadriceps', udeo: 1 }, { g: 'Gluteus maximus', udeo: 0.5 }],
  slozena: true,
  skok: 2.5,
  pauza: '3 min',
  tempo: '2 sekunde spuštanje, kontrolisano guranje',
  zamena: 'Hack squat ili squat mašina',
  izvedba: ['Stopala u sredini platforme…', '…']
}
```

### Boja brenda

U `css/app.css`, na vrhu:

```css
--accent: #E8590C;
```

Promeniš tu jednu liniju i menja se svuda - i na ekranu i u PDF-u.

---

## Provera računice

```
node ../_REFERENCA/test-trening.js    motor: volumen, progresija, deload
node ../_REFERENCA/test-render.js     prikaz: da sve izađe na papir
node ../_REFERENCA/test-spec.js       da primeri iz SPEC.md stvarno rade
```

Za vizuelnu proveru ispisa:

```
node ../_REFERENCA/napravi-pdf.js     napravi PDF oba dizajnera
node ../_REFERENCA/slike-strana.js    iseci ih na slike po stranama
```
