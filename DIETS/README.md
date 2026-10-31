# Routine King · Dizajner plana ishrane

Dupli klik na **`index.html`**. Otvara se u pregledaču koji ti je podrazumevan
(na ovom računaru: Edge ili Brave - Chrome nije potreban). Nema instalacije, nema interneta,
nema naloga. Sve radi lokalno na tvom računaru.

---

## Radni tok

```
bot napiše plan  →  Uvoz  →  doteraš u dizajneru  →  Sačuvaj kao PDF
```

1. **Uvoz** - nalepiš JSON ili tekst od bota (format je u `SPEC.md`).
2. **Urediš** - klikneš na bilo koji tekst u dokumentu i kucaš. Dokument *jeste* editor;
   ono što vidiš na ekranu je tačno ono što izlazi u PDF-u.
3. **Sačuvaj kao PDF** - otvara prozor za štampu. Odaberi *Sačuvaj kao PDF*, A4.
   U *More settings* isključi „Headers and footers".

Sve se čuva automatski u browseru. Zatvoriš prozor, otvoriš sutra - plan je tu.

---

## Alatna traka

| Dugme | Šta radi |
|---|---|
| **Uvoz** | Nalepi JSON ili tekst i napravi ceo plan odjednom |
| **Izvoz JSON** | Snimi plan kao `.json` fajl (bekap, slanje, arhiva) |
| **Šabloni** | Sačuvaj ceo plan kao šablon i pozovi ga za sledećeg klijenta |
| **Biblioteka jela** | Pojedinačna jela koja se ponavljaju - sačuvaj jednom, ubaci svuda. Pretraga/filter u prozoru; ponovno "↓ sačuvaj" pod istim nazivom AŽURIRA postojeće jelo (ne pravi duplikat) |
| **Biblioteka namirnica** | Ugrađena baza + tvoje dodate namirnice - pretraga/filter, ručno dodavanje. Uvoz JSON-a i dugme "↓ baza" na sastojku ovde takođe automatski čuvaju namirnice koje nisu bile u bazi |
| **Klijenti** | Spisak klijenata sa njihovim planovima |
| **Provera** | Spisak onoga što fali ili jako odstupa od cilja |
| **← Vrati** | Undo (Ctrl+Z) |
| **Nov plan** | Prazan plan od nule |
| **Sačuvaj kao PDF** | Štampa (Ctrl+P) |

---

## Uređivanje

Na svakom **obroku** (hover pokazuje dugmiće):

- `+ Varijanta` - dodaj alternativno jelo za taj obrok
- `↑ ↓` - pomeri obrok
- `×` - obriši

Na svakoj **varijanti**:

- `+ Sastojak`, `+ Korak`
- **`Uskladi gramaže`** - automatski skalira gramaže sastojaka da varijanta pogodi
  ciljne makroe obroka. Sastojci u komadima (jaja) i oni označeni kao *fiksno*
  se ne diraju.
  Ako neki makro **nije dostižan** - recimo tražiš 20 g masti u jelu bez ijednog
  izvora masti - dobiješ crveno upozorenje sa brojkama, a ne tih pogrešan rezultat.
- `U biblioteku` - sačuvaj ovo jelo za kasnije
- `Kopiraj` - dupliraj pa menjaj

Na svakom **sastojku**: ako namirnica nije u bazi (padajuća lista pokazuje
"(ručno, bez baze)"), upiši makroe ručno u kolone **P/100g M/100g UH/100g**
(19.08.2026) - dizajner ih koristi za računicu isto kao da je namirnica
iz baze. Kad su ti kolone popunjene, pojavi se dugme **`↓ baza`** koje tu
namirnicu trajno snima u Biblioteku namirnica, pa je sledeći put prepoznaje
sama (i po nazivu, pri uvozu JSON-a, i u padajućoj listi).

**Alati** (dugme pored dnevnih ciljeva):

- **Promeni dnevne kalorije** - upišeš nove makroe, ciljevi svih obroka se
  proporcionalno preračunaju
- **Diet break** - podigne na kalorije održavanja. Protein ostaje isti,
  višak ide ~75% u ugljene hidrate
- **Refeed dan** - masti na pola (min 30 g), sve ostalo u ugljene hidrate

---

## Šta klijent vidi u PDF-u

Namerno **manje** nego ti na ekranu. U PDF-u nema kolona sa makroima po sastojku,
nema dugmića, nema alata. Klijent dobija: naziv jela, gramaže, napomene, korake
pripreme i ukupne makroe obroka. Čisto i čitljivo.

---

## Fajlovi

```
DIETS/
  index.html        ← duplim klikom ovo otvaraš
  SPEC.md           ← format koji daješ svojim botovima
  README.md         ← ovo
  css/app.css       ← izgled na ekranu; --accent menja boju celog brenda
  css/print.css     ← izgled u PDF-u (A4)
  js/foods.js       ← BAZA NAMIRNICA - slobodno menjaj i dopunjuj
  js/state.js       ← model i računica (kalorije, usklađivanje, diet break)
  js/io.js          ← uvoz/izvoz, čuvanje, prepoznavanje namirnica
  js/ui.js          ← crtanje dokumenta
  js/main.js        ← dugmići, undo, prozori
```

### Baza namirnica

`js/foods.js` je običan tekstualni fajl. Jedan red = jedna namirnica, vrednosti na 100 g:

```js
{ id:'gj5', naziv:'Grčki jogurt 5% m.m.', grupa:'Mlečni', p:8.5, m:5, uh:4 },
{ id:'jaje', naziv:'Cela jaja (sa žumancetom)', grupa:'Meso i riba', p:13, m:11, uh:1.1, kom:55 },
```

`kom:55` znači „jedan komad = 55 g". Brojevi su standardni, iz opštih tabela -
ako tvoj izvor kaže drugačije, prepravi ih. Baza je tvoja.

### Boja brenda

U `css/app.css`, prvi red:

```css
--accent: #E2571F;
```

Promeniš tu jednu vrednost i ceo dizajner i PDF menjaju boju.

---

## Provera računice

```
cd _REFERENCA
node test-diet.js
```

53 provere nad stvarnim receptima iz tvog Excela - kalorije, uvoz, prepoznavanje
namirnica, usklađivanje gramaža, diet break, refeed, JSON kružni tok.
Pokreni posle svake izmene u `js/foods.js` ili `js/state.js`.
