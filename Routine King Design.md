# Routine King Design.md · Routine King (Dragi Pantović Fitness)

Verzija 1.6 · 17. oktobar 2026

Jedini izvor istine za vizuelni identitet brenda. Važi za landing page, Instagram i TikTok (highlight thumbnailovi, reels coveri, karuseli), planove ishrane i treninga (PDF) i Google Sheet za praćenje napretka.

> **Pravila za LLM**
> 1. Ne izmišljaj boje, fontove ni oblik krune. Koristi tačne vrednosti iz ovog fajla.
> 2. Stavke označene sa **OTVORENO** još nisu odlučene. Ne donosi odluku umesto vlasnika brenda: pitaj ili primeni navedeno privremeno pravilo i to jasno napomeni.
> 3. Ako nešto nije pokriveno, izaberi najjednostavnije rešenje u duhu ovih pravila i navedi pretpostavku.

---

## 1. Brend ukratko

| | |
|---|---|
| Ime brenda | Routine King · Dragi Pantović Fitness |
| Instagram ime | `👑 Routine King \| Dragi Pantović Fitness` |
| TikTok ime | `👑 Routine King` |
| Username (IG i TikTok) | `coach_dragi` |
| Poruka | Gradimo zdrave rutine korak po korak, jednom za svagda. |
| Catchphrase | Tvoj put, tvoj tempo. |
| Karakter | poverenje, disciplina, smirena sigurnost; premium, ali pristupačno |
| Publika | muškarci i žene 25 do 35, Balkan, sa više propalih pokušaja (unisex dizajn) |
| Glavni motiv | kruna (sekcija 2) |
| Jezik | srpski, latinica, ekavica; nikad ćirilica |

Osećaj koji dizajn treba da ostavi: **mirno, sređeno, sigurno**. Ne "agresivni fitnes" (neon, crvena, eksplozije), nego luksuz discipline.

---

## 2. Kruna (logo znak)

### 2.1 Kanonski SVG

Jedina dozvoljena geometrija krune. Kopiraj putanje doslovno. Ne crtaj krunu ponovo, ne pojednostavljuj je i ne aproksimiraj je. Isti kod je i u fajlu `routine-king-kruna.svg`. Ovo je jedina kruna u upotrebi: logo, avatar, favicon, PDF, Sheet i sve ikonice.

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108.1 71.2" fill="currentColor" role="img" aria-label="Routine King kruna">
  <path d="M 94.07 23.53 L 95.75 27.31 C 96.79 29.65 96.25 32.46 94.43 34.18 C 91.82 36.64 87.76 35.89 86.08 32.62 L 85.83 32.14 C 84.59 29.74 85.09 26.74 87.01 24.94 L 89.42 22.7 L 82.88 3.91 C 82.57 3.01 81.42 2.88 80.94 3.7 L 71.19 20.28 L 72.67 22.6 C 74.34 25.21 74.02 28.72 71.93 30.95 L 71.62 31.28 C 68.86 34.2 64.3 33.68 62.18 30.2 C 60.61 27.62 60.93 24.21 62.95 22.02 L 65.17 19.61 L 54.99 0.59 C 54.57 -0.19 53.52 -0.19 53.1 0.59 L 42.93 19.61 L 45.15 22.02 C 47.17 24.21 47.49 27.62 45.92 30.2 C 43.8 33.68 39.23 34.2 36.48 31.28 L 36.18 30.95 C 34.08 28.72 33.76 25.21 35.43 22.6 L 36.91 20.28 L 27.16 3.7 C 26.68 2.88 25.53 3.01 25.22 3.91 L 18.68 22.7 L 21.08 24.94 C 23.01 26.74 23.51 29.74 22.27 32.14 L 22.02 32.62 C 20.34 35.89 16.28 36.64 13.67 34.18 C 11.85 32.46 11.31 29.65 12.35 27.31 L 14.03 23.53 L 2.07 10.43 C 1.32 9.6 0.01 10.34 0.23 11.48 L 9.57 59.69 L 98.53 59.69 L 107.87 11.48 C 108.09 10.34 106.78 9.6 106.03 10.43 Z"/>
  <path d="M 98.55 71.08 L 9.55 71.08 L 9.55 63.67 L 98.55 63.67 Z"/>
</svg>
```

- `viewBox="0 0 108.1 71.2"`, odnos širina : visina = **1.518 : 1** (oko 3 : 2).
- `fill="currentColor"`: boja se zadaje preko CSS svojstva `color`. Ne upisuj hex u putanje.
- Dve putanje: **telo krune** i **traka**. Uvek idu zajedno.
- Za pristupačnost: `role="img"` i `aria-label`; kad je kruna čisto dekorativna (pored teksta "Routine King"), koristi `aria-hidden="true"`.

### 2.2 Anatomija (provera tačnosti)

Koordinate u jedinicama viewBox-a, y raste nadole.

| Element | Opis | Vrednosti |
|---|---|---|
| Centralni vrh | najviši, simetričan | vrh x 54.05, y ≈ 0 |
| Unutrašnji vrhovi (2) | srednje visine, blago nagnuti ka spolja | vrhovi oko x 26.2 i 81.9, y ≈ 3.5 |
| Spoljašnji vrhovi (2) | najniži, čine gornje uglove tela, nagnuti ka spolja | x ≈ 0.2 i 107.9, y ≈ 10.5 |
| Urezi (4) | skoro pun krug sa uskim vratom (oblik kapi), između susednih vrhova | centri oko x 17, 40.5, 67.5, 90.5; dno y 34 do 37 |
| Telo | obrnuti trapez, šire gore nego dole | gore 0.2 do 107.9; dole 9.57 do 98.53 na y 59.69 |
| Prorez telo/traka | uzan razmak | y 59.69 do 63.67 (≈ 4) |
| Traka | pun pravougaonik, iste širine kao dno tela | x 9.55 do 98.55, y 63.67 do 71.08 (≈ 7.4) |
| Vrhovi | blago zaobljeni | radijus ≈ 1 |

Ključni karakter: **pet vrhova u tri visine** (stepenasti uspon ka sredini), **urezi kao kapi**, **telo koje se otvara nagore**, **odvojena traka**.

### 2.3 Dozvoljene kombinacije

| Pozadina | Kruna | Upotreba |
|---|---|---|
| Navy `#13213B` | Zlatna `#B8924A` | primarna: hero, thumbnailovi, avatar, naslovne strane |
| Krem `#F6F1E7` ili bela | Navy `#13213B` | svetle površine, PDF strane, Sheet |
| Zlatna `#B8924A` | Navy `#13213B` | retko, samo za male istaknute oznake |
| Fotografija | Krem ili zlatna | samo na tamnom, mirnom delu slike |

### 2.4 Veličina i prostor

- **Minimalna širina:** 24 px na ekranu, 8 mm u štampi. Ispod toga se urezi gube.
- **Zaštitni prostor:** slobodno najmanje 25% širine krune sa svih strana.
- **U krugu** (avatar, highlight): kruna zauzima 55 do 65% prečnika, optički centrirana (pomerena ≈ 3% naniže, jer je traka čini težom pri dnu).

### 2.5 Zabranjeno

- Razvlačenje i menjanje proporcija; rotiranje, osim nagiba na glavi lika (2.6).
- Precrtavanje ili "sličan" oblik umesto kanonskog SVG-a.
- Kontura umesto punog oblika (izuzetak je samo nacrt 2.7, uz potvrdu); gradijenti, senke, sjaj, 3D, teksture.
- Boje van palete.
- Uklanjanje trake ili odvajanje trake od tela.
- Šarena ili nemirna pozadina bez dovoljnog kontrasta.

### 2.6 Kruna na ikonicama i highlightovima

Na svim ikonicama i highlightovima koristi se **puna kanonska kruna (2.1)**. Ikonice su linijske (sekcija 6), a kruna na njima ostaje puna: to je potpis brenda.

Postavljanje krune na drugu ikonicu (na glavu lika ili iznad predmeta), u mreži 24 × 24:

```svg
<g transform="translate(AX AY) rotate(16) scale(S) translate(-54 -70)" fill="currentColor" stroke="none">
  <!-- obe putanje iz 2.1, doslovno -->
</g>
```

- `translate(-54 -70)` dovodi sredinu dna krune u tačku (AX, AY). Ta tačka je mesto gde kruna "sedi": teme glave ili vrh predmeta.
- `rotate(16)`: na glavi lika kruna stoji **nakrivo udesno** (dozvoljeno 12 do 18°), oslonjena na desnu stranu temena. Iznad predmeta: uspravno (0°) ili blago nakrivo (do 10°).
- `S` je veličina: 0.075 do 0.12 (kruna široka 8 do 13 jedinica mreže). Kruna ne sme da prekriva lice ni ključni deo ikonice; ostavi razmak od oko 0.5 jedinice.
- Boja krune je ista kao boja linija ikonice (`currentColor`).

### 2.7 Linijska kruna (NACRT)

**Nacrt, ne koristi se bez izričite potvrde vlasnika brenda.** Testirano: u konturi se urezi zatvaraju na malim veličinama, zato je za ikonice izabrana puna kruna. Ostaje kao opcija za buduće dizajnerske odluke (npr. velike dekorativne površine). Fajl: `routine-king-kruna-outline-NACRT.svg`.

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 112.1 75.2" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
  <path d="M 94.07 23.53 L 95.75 27.31 C 96.79 29.65 96.25 32.46 94.43 34.18 C 91.82 36.64 87.76 35.89 86.08 32.62 L 85.83 32.14 C 84.59 29.74 85.09 26.74 87.01 24.94 L 89.42 22.7 L 82.88 3.91 C 82.57 3.01 81.42 2.88 80.94 3.7 L 71.19 20.28 L 72.67 22.6 C 74.34 25.21 74.02 28.72 71.93 30.95 L 71.62 31.28 C 68.86 34.2 64.3 33.68 62.18 30.2 C 60.61 27.62 60.93 24.21 62.95 22.02 L 65.17 19.61 L 54.99 0.59 C 54.57 -0.19 53.52 -0.19 53.1 0.59 L 42.93 19.61 L 45.15 22.02 C 47.17 24.21 47.49 27.62 45.92 30.2 C 43.8 33.68 39.23 34.2 36.48 31.28 L 36.18 30.95 C 34.08 28.72 33.76 25.21 35.43 22.6 L 36.91 20.28 L 27.16 3.7 C 26.68 2.88 25.53 3.01 25.22 3.91 L 18.68 22.7 L 21.08 24.94 C 23.01 26.74 23.51 29.74 22.27 32.14 L 22.02 32.62 C 20.34 35.89 16.28 36.64 13.67 34.18 C 11.85 32.46 11.31 29.65 12.35 27.31 L 14.03 23.53 L 2.07 10.43 C 1.32 9.6 0.01 10.34 0.23 11.48 L 9.57 59.69 L 98.53 59.69 L 107.87 11.48 C 108.09 10.34 106.78 9.6 106.03 10.43 Z"/>
  <path d="M 9.55 67.4 H 98.55"/>
</svg>
```

- Debljina linije 4 jedinice (≈ 3.7% širine krune); deblja zatvara ureze. Minimalna širina 48 px.

### 2.8 Licenca

Osnova krune potiče iz Freepik paketa ikonica. Proveriti uslove licence sa stranice preuzimanja (navođenje autora, zabrana registracije kao zaštitnog znaka). Za buduću registraciju logotipa planirati sopstvenu izmenjenu verziju.

---

## 3. Logo: samo kruna

Logo brenda je **samo kruna**, bez fiksne kombinacije sa nazivom.

- Naziv "Routine King" se piše kao običan tekst (Playfair Display 800), nikad kao deo logotipa i nikad spojen sa krunom u jednu sliku.
- Kad se kruna i naziv pojave zajedno (npr. hero, naslovna strana PDF-a), kruna stoji iznad naziva, centrirano, sa razmakom od najmanje 25% širine krune. To je raspored, ne logo.
- Avatar, favicon, highlight i podnožja koriste samo krunu.

---

## 4. Boje

### 4.1 Paleta

| Token | Hex | Uloga |
|---|---|---|
| `navy` | `#13213B` | primarna boja, tamne površine, glavni tekst na svetlom |
| `navy-light` | `#24396A` | sekundarne tamne površine, zaglavlja tabela, hover na navy |
| `gold` | `#B8924A` | akcenat: kruna, ikonice, tanke linije, glavno dugme na tamnom |
| `gold-light` | `#E4CF9F` | sekundarni tekst i detalji na navy |
| `cream` | `#F6F1E7` | glavna svetla pozadina, tekst na navy |
| `white` | `#FFFFFF` | kartice i polja za unos na krem |
| `ink-soft` | `#3E4A63` | sekundarni tekst na svetlom |
| `line` | `#D8CFBE` | tanke linije i ivice na svetlom |

**Odnos u kompoziciji:** oko 60% jedne osnovne (navy ili krem), 30% druge osnovne, najviše 10% zlatne. Zlatna nikad nije velika površina.

**Statusne boje** (samo u Sheetu i planovima, nikad u marketingu):

| Token | Hex | Uloga |
|---|---|---|
| `success` | `#2F6B4F` | napredak, ispunjen cilj |
| `warning` | `#9A6B1F` | pažnja, odstupanje |
| `danger` | `#9B2F2F` | greška u unosu |

### 4.2 Kontrast (WCAG)

| Kombinacija | Odnos | Pravilo |
|---|---|---|
| Krem na navy | 14.3 | svaki tekst |
| Navy na krem | 14.3 | svaki tekst |
| Gold-light na navy | 10.5 | svaki tekst |
| Krem na navy-light | 10.0 | svaki tekst |
| Ink-soft na krem | 7.9 | svaki tekst |
| Zlatna na navy | 5.5 | tekst, dugmad, ikonice |
| Navy na zlatnoj | 5.5 | tekst na zlatnom dugmetu |
| Zlatna na krem ili beloj | 2.6 | **nikad tekst**; samo kruna, linije i dekor |

### 4.3 CSS tokeni

```css
:root {
  --rk-navy: #13213B;
  --rk-navy-light: #24396A;
  --rk-gold: #B8924A;
  --rk-gold-light: #E4CF9F;
  --rk-cream: #F6F1E7;
  --rk-white: #FFFFFF;
  --rk-ink-soft: #3E4A63;
  --rk-line: #D8CFBE;
  --rk-success: #2F6B4F;
  --rk-warning: #9A6B1F;
  --rk-danger: #9B2F2F;

  --rk-font-display: "Playfair Display", Georgia, "Times New Roman", serif;
  --rk-font-body: "Inter", "Helvetica Neue", Arial, sans-serif;

  --rk-radius: 12px;
  --rk-radius-sm: 8px;

  --rk-space-1: 4px;
  --rk-space-2: 8px;
  --rk-space-3: 12px;
  --rk-space-4: 16px;
  --rk-space-5: 24px;
  --rk-space-6: 32px;
  --rk-space-7: 48px;
  --rk-space-8: 64px;
  --rk-space-9: 96px;
}
```

---

## 5. Tipografija

Oba fonta su na Google Fonts i podržavaju srpsku latinicu (č, ć, š, ž, đ i velika slova Č, Ć, Š, Ž, Đ).

| Uloga | Font | Težina | Veličina (web) |
|---|---|---|---|
| H1, hero | **Playfair Display** | 800 | 40 do 56 px (telefon 32 do 40) |
| H2, naslovi sekcija | Playfair Display | 800 | 28 do 36 px |
| Istaknuti brojevi | Playfair Display | 800 | 24 px i više |
| H3, podnaslovi | **Inter** | 500 | 18 do 22 px |
| Tekst | Inter | 400 | 16 px, line-height 1.6 |
| Dugmad, oznake, tabele | Inter | 500 | 13 do 15 px |
| Sitan tekst, napomene | Inter | 400 | 13 px, nikad ispod 12 |

PDF: tekst 10 do 11 pt, naslovi 20 do 28 pt.

```html
<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@800&family=Inter:wght@400;500&display=swap" rel="stylesheet">
```

**Pravila**
- Playfair Display samo za naslove i istaknute brojeve; minimum 20 px. Nikad za pasuse, tabele ni dugmad.
- Naslovi u rečeničnom obliku ("Tvoj put, tvoj tempo"), ne SVA VELIKA SLOVA. Izuzetak: kratke oznake iznad naslova (do 3 reči) u Inter 500, velikim slovima, razmak slova 0.08em.
- Samo težine 800 (Playfair) i 400/500 (Inter).
- Brojevi u tabelama: `font-variant-numeric: tabular-nums`.

**Pravopis i formati**
- Navodnici: srpski „ovako“, ne "ovako" (u kodu i dalje obični).
- Decimalni zarez, tačka za hiljade: 84,6 kg; 5.200 koraka; 2.150 kcal.
- Datum: 17. 10. 2026. ili 17. oktobar 2026.
- Jedinice sa razmakom: 92 cm, 84,6 kg, 30 min.

---

## 6. Ikonice i highlightovi

### 6.1 Stil i izvor

Ikonice su **linijske (outline) i tanke**.

- **Ne crtaju se od nule.** Likovi, predmeti i simboli (uključujući likove za "Ja" i "Klijenti") se uzimaju iz gotovih setova ikonica i njihov SVG kod se kopira doslovno. Primarni izvor: **Lucide** (lucide.dev, ISC licenca). Ako Lucide nema odgovarajuću, **Tabler Icons** (tabler.io/icons, MIT licenca). Ne mešati više od ova dva seta i uvek proveriti licencu izvora.
- Mreža 24 × 24, debljina linije **1.5**, zaobljeni krajevi i spojevi, bez ispune. Ikonice iz Tablera (debljina 2) prepraviti na 1.5.
- Pri skaliranju linija raste proporcionalno (na 420 px oko 26 px); ne podebljavati ručno.
- Jednobojne: zlatna na navy, navy na krem ili beloj; `stroke="currentColor"`.
- **Motiv brenda:** na gotovu linijsku ikonicu se dodaje **puna kruna** po formuli iz 2.6. Ako ikonica ima lik, kruna stoji na glavi nakrivo udesno; ako je predmet, kruna stoji iznad njega.
- Opšte ikonice bez krune (u tekstu, na landing page-u, u Sheetu): `footprints`, `moon`, `glass-water`, `ruler`, `scale`, `clock` iz Lucide seta.

### 6.2 Highlightovi (brief za dizajnera)

Kategorije potiču iz Marketing Call-a i Analize profila sa Svenom. Prva dva koncepta je odredio vlasnik brenda; ostalo su predlozi koje dizajner sme da razradi, uz poštovanje stila 6.1.

| Highlight | Šta sadrži | Ikonica |
|---|---|---|
| **Ja** | lične priče, ko sam, moj put | **glava sa ramenima** (npr. Lucide `user`) + puna kruna nakrivo udesno (odlučeno) |
| **Klijenti** | rezultati i recenzije: poruke klijenata, komentari tehnike, update-i, pre i posle | **cela figura** (npr. Lucide `person-standing`) + puna kruna nakrivo udesno (odlučeno) |
| **Moj trening** | moji treninzi i izvođenje vežbi | predlog: Lucide `dumbbell` + puna kruna iznad |
| **Moja ishrana** | moji obroci | predlog: Lucide `utensils` + puna kruna iznad |
| **Moja rutina** | behind the scenes: šta merim i beležim, Google kalendar, moje alatke za praćenje | predlog: Lucide `calendar-check` + puna kruna na gornjoj ivici |
| **1% bolji** | dnevni mali saveti za trening, ishranu, navike i mindset | predlog: Lucide `trending-up` + puna kruna na vrhu strelice |

Ako "1% bolji" preraste jedan highlight, deli se na **1% Trening**, **1% Ishrana**, **1% Navike** i **1% Mindset**: ista strelica sa krunom, uz malu oznaku teme (teg, pribor, kvačica, mozak ili sijalica).

Pravila za red highlightova:
- Redosled: Ja, Klijenti, Moj trening, Moja ishrana, Moja rutina, 1% bolji.
- Svi highlightovi se prave odmah, i kad su prazni (preporuka sa Analize profila).
- Nazivi highlightova do 12 znakova da se ne skraćuju na telefonu.

---

## 7. Fotografija

Prirodne, tople boje. Fotografije treba da deluju stvarno, ne kao reklama.

- Prirodno ili toplo veštačko svetlo, bez hladnih plavih tonova.
- Lice jasno i dobro osvetljeno; mirna pozadina (teretana, kuhinja, radni sto).
- Bez jakih filtera, crno-bele obrade, preterane oštrine i zaglađivanja kože.
- Boje odeće i prostora poželjno neutralne (navy, bež, bela, siva), da ne svađaju sa paletom.
- Tekst preko fotografije samo na navy sloju `#13213B` sa providnošću 70%, nikad direktno na slici.
- Snimci ekrana (aplikacija, Sheet, grafikoni napretka) uokvireni krem ili belom karticom sa radiusom 12 px.

---

## 8. Komponente

**Dugmad**
- Glavno na tamnom: pozadina zlatna, tekst navy, Inter 500, 15 px, padding 12 × 24 px, radius 8 px.
- Glavno na svetlom: pozadina navy, tekst krem.
- Sporedno: providno, ivica 1 px (zlatna na navy, navy na krem), isti tekst.
- Tekst dugmeta: glagol, 1 do 3 reči ("Prijavi se", "Pogledaj planove").

**Kartice:** bela ili krem pozadina, ivica 0.5 do 1 px `line`, radius 12 px, padding 16 do 24 px, bez senki. Opcioni akcenat: zlatna linija 2 × 28 px iznad naslova kartice.

**Razmaci:** samo vrednosti iz skale `--rk-space-*`. Sekcije na landing page-u: 64 px vertikalno (telefon 48 px).

**Pozadine:** ravne boje. Bez gradijenata, šara i tekstura.

---

## 9. Primena

### 9.1 Landing page

- **Hero:** navy; zlatna kruna iznad naslova; naslov Playfair Display 800 u krem; podnaslov Inter u gold-light; glavno dugme zlatno.
- **Sadržaj:** krem pozadina, navy tekst, bele kartice sa `line` ivicom; zlatna samo za ikonice i tanke linije.
- **Footer:** navy, krem tekst, mala zlatna kruna, `@coach_dragi`.
- Prvo za telefon: većina posetilaca dolazi sa Instagrama.

### 9.2 Instagram highlight thumbnailovi

- Platno **1080 × 1920 px**, cela pozadina navy.
- Zlatna linijska ikonica sa punom krunom (6.2) u centru, širina oko 420 px, unutar centralnog kruga prečnika 700 px (zona koju Instagram prikazuje).
- Bez teksta na thumbnailu. Naziv ide u ime highlighta.
- Ikonice i redosled: sekcija 6.2.

### 9.3 Reels coveri i karuseli

- Reels: 1080 × 1920 px; naslov i ključni elementi u centralnoj zoni 1080 × 1440 px (prikaz na mreži profila).
- Karusel: 1080 × 1350 px (4 : 5).
- Naslov Playfair Display 800, najviše 6 reči, krem na navy ili navy na krem.
- Mala kruna ili `@coach_dragi` u donjem uglu karusela, dosledno na svim slajdovima.

### 9.4 Profilna slika

Fotografija, ne logo. Lice blizu, svetlo i jasno, mirna pozadina.

### 9.5 Planovi ishrane i treninga (PDF)

- Naslovna strana: navy, zlatna kruna, naslov plana Playfair Display 800 u krem, ime klijenta Inter u gold-light.
- Unutrašnje strane: bela ili krem pozadina, navy tekst, tabele u Inter.
- Zaglavlja tabela: navy-light pozadina, krem tekst, Inter 500.
- Naizmenični redovi: bela i krem.
- Podnožje svake strane: mala navy kruna, `@coach_dragi`, broj strane.

### 9.6 Google Sheet za praćenje

- Font: Inter za sve ćelije. Naslov lista: Playfair Display (u Sheets preko Fonts, More fonts).
- Naslovni red lista: navy pozadina, krem tekst.
- Zaglavlja kolona: navy-light pozadina, krem tekst, podebljano.
- Naizmenični redovi: bela i krem `#F6F1E7`.
- Ćelije za unos klijenta: bela pozadina, ivica `#D8CFBE`, da se jasno vidi gde se piše.
- Formule i izračunate vrednosti: tekst `#3E4A63`, zaključane ćelije.
- Napredak i odstupanja: statusne boje iz 4.1 (tekst ili tanka ivica, ne cela pozadina reda).
- Grafikoni: navy linija za glavnu meru, zlatna za cilj ili prosek, bez 3D efekata.

---

## 10. Kontrolna lista pre objave

1. Kruna je puna kanonska kruna (2.1): nije precrtana ni razvučena; rotirana samo na glavi lika (2.6).
2. Samo boje iz palete; zlatna do 10% površine.
3. Nema zlatnog teksta na krem ili beloj pozadini.
4. Naslovi Playfair Display 800 (min. 20 px), tekst Inter.
5. Č, ć, š, ž, đ se pravilno prikazuju; srpski navodnici i formati brojeva.
6. Ekavica, latinica.
7. Na telefonu je sve čitljivo i ništa ne izlazi van ekrana.
8. Nijedna stavka označena kao OTVORENO nije "odlučena" bez potvrde.
