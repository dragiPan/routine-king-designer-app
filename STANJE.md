# Stanje projekta

Poslednje ažuriranje: 17.10.2026. (Rebrending u Routine King po
`Routine King Design.md`; Feedback u Google tabeli je sad jedna kartica)

---

## 17.10.2026 - Routine King dizajn (logika nepromenjena)

- **Oba dizajnera:** paleta brenda (navy / navy-light / zlatna / krem, tokeni
  `--rk-*` u `css/app.css`), Inter za tekst, Playfair Display 800 za naslove i
  istaknute brojeve (Google Fonts; bez interneta pada na Georgia/Arial).
  Navy zaglavlje dokumenta sa kanonskom krunom, „Routine King" i naslovom plana;
  tabele sa navy-light zaglavljem i naizmeničnim belim/krem redovima. Podnožje
  PDF-a: mala navy kruna + `@coach_dragi · ime · plan · datum`, broj strane desno.
  Favicon i traka sa alatima sa krunom. Naslov fajla: „Routine King - Plan …".
- **localStorage ključevi `dpx_*` namerno NISU preimenovani** - to bi obrisalo
  sačuvane planove, šablone, biblioteke i klijente.
- **Google tabela (`Kod.gs`):** iste boje i fontovi (Design.md 9.6); polja za
  unos bela sa ivicom, zadate vrednosti krem; Ciklus red = gold-light, linija „u ciklusu"
  u grafikonu = zlatna (ljubičasta nije u paleti). Folder `Routine King Klijenti`,
  naziv `Routine King - <ime> - Trening - <blok>`; stare tabele (`DPX Klijenti`)
  se i dalje pronalaze i osvežavaju, ne prave se duplikati.
- **Feedback:** uklonjen blok ispod svakog treninga. Nova kartica **Feedback**
  odmah posle Uputstva: red = pitanje (Trening / Ishrana / Saradnja i utisci),
  JEDNO polje za odgovor (bez kolona po nedeljama - klijent prepiše stari
  odgovor najnovijim), sve neobavezno; pitanja u `sadrzajFeedbacka()`
  (`obavezno: true` za obavezno). Pitanja koja trener doda po treningu u
  dizajneru (`treninzi[].feedback`) se nadovezuju ispod fiksnih, kao grupa
  „<trening> - pitanja za tvoj plan" (prazna i ponovljena se preskaču);
  BOT-PROMPT/SPEC kažu botu da ne ponavlja fiksna pitanja.
  Važi samo za NOVE tabele (novi Deploy).
- **Kolona Status izbačena iz tabele** (17.10.2026, odluka vlasnika: „menja se
  dosta"). Nedelja ima 10 kolona (Ciklus poslednja), nema formule ni pravila
  boja za Status, Uputstvo ga ne pominje. Pravila progresije stoje samo u
  sekciji progresije u dizajneru treninga, koja se sad vidi i kad je prazna
  (ne štampa se dok je prazna). Istorijski opis Status logike niže u ovom
  fajlu više ne važi.
- **Zaglavlje dokumenta (oba dizajnera):** kruna levo, pa „PLAN TRENINGA" /
  „PLAN ISHRANE" velikim slovima u Inter fontu; bez natpisa Routine King i bez
  imena klijenta (ime i datum su u Podacima o klijentu i u podnožju).
  Uputstvo u tabeli počinje sa „👑 Routine King".
- Brojevi ostaju u dosadašnjem formatu (decimalna tačka, npr. 50.4 g) -
  odluka vlasnika 17.10.2026, ne prebacivati na zarez iz Design.md.
- Trening PDF 17 strana (bilo 16), ishrana 19 (bilo 17) - krupniji naslovi.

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
- **19.08.2026 - kalkulator duple progresije uklonjen** (dugme `progresija`,
  dnevnik istorije po klijentu/vežbi) - redundantan otkad Status u Google
  tabeli radi isti posao uživo ("vidi celokupni kod, skloni šta je
  redundantno", korisnikove reči)
- Deload (seče serije **i** kilažu) i devolume (samo serije)
- **19.08.2026 - KG i Odrađeno su uklonjeni iz dizajnera i PDF-a.** Otkad
  postoji Google tabela (vidi niže), nema smisla da se te dve kolone i
  dalje nude na fiksnom dokumentu - klijentkinja ih upisuje uživo tamo.
  Polje i dalje postoji u state-u (koristi ga trenerski kalkulator
  progresije), samo se više nigde ne renderuje kao input.
- **19.08.2026 - Feedback posle treninga se više ne štampa.** Pitanja se i
  dalje uređuju u dizajneru, ali cela sekcija ide pod `no-print` - odgovori
  se sad pišu u Google tabeli, ispod odgovarajućeg treninga (vidi niže).
- **19.08.2026 - pravilo o pauzi je sad JEDNO mesto, ne po vežbi svuda.**
  Fiksna napomena u dizajneru: pauza je uvek minimum 2 minuta (i pri
  unilateralnim vežbama, i između strana), u praksi onoliko koliko treba
  da umor ne utiče na radnu seriju. Polje `pauza` po vežbi je sad opciono
  (kao Tempo/Zamena) - koristi se SAMO kad vežba odstupa od pravila.
- **19.08.2026 - štampa po delovima.** Pored postojećeg "Sačuvaj kao PDF"
  (ceo dokument, nepromenjen), nova dugmad "Uvod (PDF)" i "PDF" po treningu
  privremeno sakriju ostatak dokumenta i pozovu `window.print()` - i dalje
  ručno biraš gde snimaš, ali fajl ostaje pravi tekst (ista kvaliteta).
- **19.08.2026 - ispravljen bug pri štampi:** podnožje (`print-footer`) je
  koristilo `position:fixed; bottom:-10mm` - negativna vrednost gura
  fiksni element ISPOD fizičke ivice papira, pa ga Chromium umesto da ga
  odseče, prelije na sledeću stranu i tamo se preklopi sa sadržajem.
  Popravljeno na `bottom: 4mm` (unutar donje `@page` margine od 16mm).
- **Tabela za klijenta** (Google Sheets) - vidi odeljak niže
- **`WORKOUTS/BOT-PROMPT.md`** - samostalan fajl za lepljenje u DRUGOG bota
  (onaj koji piše sadržaj planova), da zna u kom obliku da izveze gotov
  plan za uvoz ovde. Proveren realnim primerom drugog klijenta - vidi
  `_REFERENCA/test-bot-prompt.js` (30/0). Ažuriran 19.08.2026 da odražava
  uklanjanje KG/Odrađeno i novo pravilo o pauzi.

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

**19.08.2026, drugi krug - DIETS dizajner dobio biblioteku namirnica
(analognu biblioteci vežbi iz WORKOUTS-a) i ručni unos makroa.** Sastojak
koji nije prepoznat u bazi (padajuća lista "(ručno, bez baze)") sad ima tri
editabilna polja **P/100g M/100g UH/100g** direktno u redu (pišu u
`s.per100`, polje je već postojalo u modelu - samo mu je falila UI). Dugme
**`↓ baza`** takav sastojak trajno snima u novu biblioteku (`IO.mojeNamirnice`,
localStorage `dpx_diet_moje_namirnice`), i dodeljuje mu `foodId` - sledeći
put ga `pogodiNamirnicu` prepoznaje po nazivu, kao i JSON uvoz. Nova stavka
alatne trake **Biblioteka namirnica** (pretraga/filter + ručno dodavanje +
brisanje). **Biblioteka jela** dobila pretragu/filter (isti `data-pretraga`
obrazac kao WORKOUTS), i `sacuvajUBiblioteku` sad dedupe-uje po nazivu -
ponovno "↓ sačuvaj" AŽURIRA postojeće jelo umesto da pravi duplikat (WORKOUTS-ova
biblioteka vežbi je ovo već radila, DIETS-ova nije).

**JSON uvoz sad auto-čuva u obe biblioteke** - svaka uvezena varijanta ide u
Biblioteku jela, a svaki uvezeni sastojak sa gotovim `per100` a bez poznatog
`foodId` ide u Biblioteku namirnica (korisnikova ideja, verujući da WORKOUTS
uvoz JSON-a već radi isto za vežbe - **provereno da NE radi**, WORKOUTS
`izJson`/`uvoziVezbu` ne poziva `sacuvajVezbu` nigde, samo čita iz biblioteke
da popuni praznine. Ostavljeno tako u WORKOUTS-u za sada, DIETS je dobio
novo ponašanje po eksplicitnom zahtevu - ako se traži i za WORKOUTS, dodati
isti obrazac tamo).

**19.08.2026, treći krug - pogrešno pogađanje namirnice (sardine u paradajz
sosu su se izračunale kao Paradajz).** Uzrok: `pogodiNamirnicu`/`sadrziFrazu`
davao je veliki fiksni bonus čim se CELO ime neke namirnice pojavi kao cela
reč bilo gde u upitu, bez obzira gde - "paradajz" kao sporedna reč u opisu
sosa je tako "otela" pogađanje iako "sardine" (glavni sastojak) uopšte ne
postoji u bazi. Dodata sigurnosna provera u `pogodiNamirnicu`: prva sadržajna
reč upita mora da se poklapa sa nazivom/sinonimima pogođene namirnice, inače
se vraća `null` (ide u ručni unos) umesto pogrešnog spoja. Popravka je prvo
smanjila prepoznavanje u `test-primer.js` sa 99% na 90% (odbacila i neke
ranije "slabe ali bezazlene" pogotke tipa suncokretovo ulje -> maslinovo
ulje) - deo je bio stvarna false-negative (boranija je sinonim za mahune,
nedostajao u `sin`), deo prava nepoznata namirnica (suncokretovo/susamovo
ulje nisu ni postojali u bazi) - oba popravljena dodavanjem u `foods.js`,
vratilo se na 95% (108/114). Preostalih 5% su namerno nejasni "X ili Y"
opisi u samom tekstu recepta (npr. "spanać ili karfiol") gde ni čovek ne bi
znao koju namirnicu da izabere bez daljeg konteksta - ispravno ostaju
neupareni, trener bira ručno.

**Isti krug - tekst se sekao dok se uređuje (ali je ispravno izlazio u PDF).**
Naslovi varijante/jela/vežbe/treninga i kolone koje umeju da nose duži tekst
(sastojak naziv, sastojak napomena, obrok napomena u tabeli rasporeda) su
bili `<input>` polja - ne prelamaju tekst, pa se dugačak naziv vizuelno seče
kad ga stisnu dugmići pored (npr. "Lateral raise (bocna glava ra…" u
WORKOUTS-u, "Sardine u paradajz sosu sa p…" u DIETS-u). PDF je uvek bio OK
jer print koristi "ogledalo" (`.fp` span, `white-space:pre-wrap`), ne sâmo
polje. Rešenje: ta polja prebačena sa `inp()` na `ta()` (auto-rastuća
textarea, isti mehanizam koji već rade pauza/tempo/zamena/izvedba) - sad se
i na ekranu prelama i raste kao što će izgledati u PDF-u. Zahvaćeno u OBA
dizajnera: `vezbaBlok`/`sekcijaTrening` naziv (WORKOUTS), `varijanta`/
`sekcijaObrok` naziv, sastojak naziv/napomena, obrok napomena (DIETS).

**19.08.2026, četvrti krug - sastojci tabela u DIETS-u imala previše kolona
(12), pa se na širini papira sve stiskalo - `rowtools` (dugme za brisanje ×)
se gurao van vidljivog dela, delovalo je kao da brisanje/menjanje sastojaka
uopšte ne postoji.** Spojeno: 3 ručna P/M/UH polja u jednu kolonu
(`.tri` - tri uska polja jedno pored drugog), 3 izračunata P/M/UH u jednu
kolonu (tri `<span data-calc>` razdvojena kosom crtom, ista logika
`osveziRacun()`-a, samo sad na `<span>` umesto na `<td>`). Tabela sad ima
8 kolona umesto 12, plus `.tbl-wrap{overflow-x:auto}` kao sigurnosna mreža
ako se i dalje ne stigne. Usput nađeno i da je "Obrok N" naziv u tabeli
**Raspored obroka** (gornji pregled, ne kartica ispod) i dalje bio `inp()`
umesto `ta()` - propušteno u prošlom krugu, sad ispravljeno.

**Isti krug - Biblioteka namirnica dobila pravo inline uređivanje** za
sopstvene (moja:true) stavke - naziv/grupa/P/M/UH na 100g su sad direktno
editabilna polja u samoj listi (ne treba insert-u-plan-pa-presnimi obilazak).
Nova `IO.azurirajNamirnicu(id, polja)` menja postojeću stavku PO ID-U (ne
pravi novu, ne dedupe-uje po nazivu - za razliku od `sacuvajNamirnicu`).
Ugrađene (iz `foods.js`) namirnice ostaju read-only prikaz, namerno - menjaju
se samo kroz sam `foods.js` fajl. Biblioteka jela i biblioteka vežbi
(WORKOUTS) i dalje nemaju ovaj inline-edit obrazac - editovanje im i dalje
ide kroz "ubaci u plan → izmeni → ponovo sačuvaj pod istim nazivom"
(dedupe-po-nazivu to već ažurira, ne pravi duplikat) - korisnik je rekao da
mu ni to trenutno "nije korisno", ali pošto obe biblioteke nose ugnježdene
nizove (sastojci/koraci izvedbe) nije jasno da li bi želeo isti tip
inline-edita samo za osnovna polja (naziv/oznaka za jela, naziv/pauza/tempo/
zamena za vežbe) ili nešto drugo - vraćeno mu pitanje umesto nagađanja.

**19.08.2026, peti krug.** `--paper-w` u DIETS-u sa ekranom sa 210mm (prava
A4 širina) na `min(94vw, 1400px)` - print.css već resetuje `.paper` u
`@media print`, pa ovo ne menja PDF, samo daje sastojci tabeli više prostora
na ekranu. Namirnica-iz-baze `<select>` zamenjen `<input list="dl-namirnice">`
+ jedan zajednički `<datalist>` (renderovan jednom u `render()`, ne po
sastojku) - isto ponašanje dropdown-a (klik pokaže ceo spisak), ali kucanje
sad filtrira kao brzi search bar, u istom polju. Rešavanje u `naUnos()`:
tačno poklapanje po nazivu odmah postavlja `foodId`; na `change` (blur) uz
to i fazi-pogađanje (`IO.pogodiNamirnicu`) kao rezerva, pa se polje "zalepi"
na tačan naziv. **Biblioteka namirnica - ugrađene stavke (iz `foods.js`)
sad su i one editabilne**, ne samo ručno dodate - `foods.js` ne može da se
prepisuje iz browsera, pa se izmena čuva kao "zakrpa" po id-u
(`dpx_diet_namirnice_override`) koju `IO.sveNamirnice()` prelije preko
originala; dugme "vrati original" briše zakrpu. `+ varijanta` dugme dodato
i na dno liste varijanti unutar obroka (ne samo na vrhu kartice), da ne
treba skrolovati nazad.

**19.08.2026, šesti krug.** `--paper-w` primenjen i na WORKOUTS (bio je
identičan problem, samo tabele tamo nisu bile toliko zagušene da se
primeti). **WORKOUTS "Pauza između serija" je sad izmenjivo polje**
(`plan.napomenaPauza`, podrazumevani tekst u `WS.pauzaDefault`) - i dalje
JEDNO fiksno mesto po planu, ne po vežbi, ali sad se može prilagoditi
konkretnom klijentu. Stari planovi bez ovog polja prikazuju podrazumevani
tekst dok se prvi put ne izmeni (bez migracije). **DIETS "Ciljevi obroka"
blok - Okvirno vreme i napomena su sad editabilni direktno tu** (isti
podaci kao gornja tabela Raspored obroka, samo bez skrolovanja do vrha), i
dodato novo polje `o.napomeneDodatne` (niz) sa dugmetom "+ napomena" za
dodavanje dodatnih slobodnih napomena po obroku, po istom obrascu kao
koraci/pitanja svuda drugde u kodu. Provereno da stari sačuvani planovi
(bez `napomenaPauza`/`napomeneDodatne`) i dalje rendaju bez greške.

Proverio i "↓ baza" dugme kod ručno dodate namirnice (sastojak bez
foodId-a sa popunjenim P/100g M/100g UH/100g) - kod je ispravan i dugme se
renderuje (potvrđeno direktnim testom renderovanja), ako se korisniku ne
vidi najverovatnije je keš stranice pre poslednje runde izmena.

Ostale sitnije stavke istog kruga: red "ZBIR ... poklapa se sa dnevnim
ciljem" u tabeli rasporeda obroka je sad `no-print` (samo za trenera, ne
ide u PDF klijentu). Popravljen identičan bug `print-footer` preklapanja
kao u WORKOUTS-u (`bottom:-10mm` → `bottom:4mm`, ista fizička-ivica-papira
zamka). Dodato pravilo **lice/obraćanje** u `BOT-PROMPT.md`/`SPEC.md` OBA
dizajnera - prvo lice za trenera ("javi mi"), drugo lice direktno za
klijentkinju; usput nađena i ispravljena stvarna nesuslednost u
`WORKOUTS/BOT-PROMPT.md` ("javi treneru odmah" - trebalo "javi mi odmah",
`SPEC.md` je već imao ispravnu verziju).

### Google tabela za klijenta (samo WORKOUTS, za sada)

`_REFERENCA/google/Kod.gs` - Apps Script koji ide u nalog trenera
(dpxfitnes@gmail.com), pravi tabelu po klijentu sa:
- karticom **Uputstvo** (sadržajno odvojeno od izgleda - menja se
  `sadrzajUputstva()`, izgled ostaje netaknut), objašnjava RPE 6-10, svih
  **šest** vrednosti kolone Status, kolonu Ciklus i Feedback posle treninga
- karticom po **nedelji** bloka, 11 kolona (dodata **Ciklus** kućica pre
  Statusa) - kolona **Status** se računa iz **prve serije** svake vežbe
  (dogovor 16.08.2026, ne iz svih serija)
- **Status - 19.08.2026, doterana logika (6 kategorija umesto 3).** Stara
  verzija je davala pogrešan savet u dva stvarna slučaja koje je trener
  prijavio: RPE preko 8 dok klijentkinja nije stigla ni do donje granice
  ponavljanja (sad **Spusti kilažu**, ne "ponovi istu"), i serije "do
  otkaza" gde cilj nije "još jedno ponavljanje" nego da otkaz padne u
  raspon (sad **Kilaža je dobra**). Dodata i **Smanji intenzitet** - RPE je
  prešao CILJANI RPE te vežbe (ne fiksnih 8) a nije blizu otkaza. Cilj
  "do otkaza" se prepoznaje iz PLANA (`v.serije[0].rpe`, npr. `"10, do
  otkaza"` - radi i kad je pomešano sa brojem), ne traži se u živoj ćeliji.
- **Feedback posle treninga - 19.08.2026, seli se ovamo iz PDF-a.** Ispod
  poslednje vežbe svakog treninga (pre nego što počne sledeći) ide blok
  pitanja iz `treninzi[].feedback` - kolona B nosi pitanje (kurzivom),
  kolona I (Napomena, već u opsegu koji klijentkinja sme da menja) je gde
  upisuje odgovor. `analitika()` ove redove svesno preskače (razlikuje ih
  od vežbi preko prazne kolone D - "Cilj ponavljanja"), da se ne pojave
  kao lažne "vežbe" u Podaci/Grafikonima.
- **Ciklus** - kućica po vežbi (17.08.2026); kad je čekirana, ceo red menja
  boju (ljubičasta `#8B5CF6` / `#F7F4FE`), preko uslovnog formata po grupi.
  Status ćelija zadržava svoju boju jer njena pravila idu prva u listi.
- **Linije - 19.08.2026, deblje i primetnije** ("teško se videla razlika").
  Debela linija u brend boji na početku svakog NOVOG treninga, srednja
  siva linija između vežbi/feedback bloka u istom treningu (bilo tanko
  `#C9CED6` SOLID za sve, sad `#9AA2AF` SOLID_MEDIUM / brend SOLID_THICK).
- karticom **Merenja** - **težina/koraci/san svaki dan**, **struk/kukovi
  jednom nedeljno** (17.08.2026, ranije je sve bilo dnevno). **19.08.2026 -
  Struk/Kukovi se više NE zasivljuju van dana merenja** ("ne ograničavaj
  kad može da popuni, možda zaboravi") - kolone ostaju isto upisive svaki
  dan, samo se dan merenja ISTIČE (brend boja, podebljano) preko
  `MOD(ROW()-2,7)=0` uslovnog formata.
- skrivenom karticom **Podaci** - sažima sve nedelje po vežbi (KG po nedelji,
  prosek van/u ciklusu); **osvežava se pri SVAKOM pozivu** `napraviTabelu`
  (za razliku od ostalih kartica koje se prave samo jednom), jer je to jedini
  način da se novi unosi klijentkinje odraze u Grafikonima
- karticom **Grafikoni** - 5 grafikona merenja (težina, struk, kukovi, koraci,
  san) + odeljak **Napredak po vežbi**: padajuća lista (validacija na
  `Podaci!A`), grafikon kilaže po nedeljama za izabranu vežbu, i - ako je
  Ciklus ikad obeležen za tu vežbu - grafikon poređenja proseka van/u
  ciklusu. **13.10.2026 - Pol klijenta (jedna skripta, dve verzije tabele).** `jeMusko(plan)`
u `Kod.gs` čita polje "Pol / godine" (M / Muški = muško; Ž / Z / Ženski / prazno
= žensko). Muška tabela: bez kućica Ciklus (kolona J sakrivena, raspored kolona
nepromenjen pa Status/Podaci rade isto), bez bojenja reda, jedna linija u
grafikonu napretka, Uputstvo bez ciklusa i u muškom rodu (`g(muški, ženski)`
pomoćnik u `sadrzajUputstva`). Dijalog "Tabela za klijenta" pokazuje za koga se
pravi. 120 provera u `test-kod-gs.js`. Tekst koji dolazi iz PLANA (npr. feedback
pitanja, napomene) piše bot/trener i nije obuhvaćen ovim.

**13.10.2026 - Merenja: klijentkinja sama bira dan za Struk/Kukovi.**
Uklonjeno isticanje jednog dana (`MOD(ROW()-2,7)=0` pravilo); svi dani su
jednako otvoreni, a blokovi od po 7 dana naizmenično menjaju ton
(`BOJA_SOFT` / `MERENJA_TAMNIJE`) uz deblju liniju na prvom danu nedelje.
Uputstvo: izaberi jedan dan, trudi se da ostaneš na njemu, drugi dan je
dozvoljen, bar jedno merenje nedeljno. **Feedback posle treninga** je u
Uputstvu označen kao neobavezan (trener svakako pregleda kraj nedelje).
Napomena: izmene u `Kod.gs` ne menjaju VEĆ napravljene tabele - treba novi
Deploy (New version) i nova tabela.

**13.10.2026 - Ciklus: dve NEZAVISNE linije.** Ranije je grafikon mešao
nedelje u ciklusu i van njega u jednu liniju i poredio samo proseke. Sad
`Podaci` ima V1..Vn (van ciklusa) i U1..Un (u ciklusu) po vežbi, a Grafikoni
jedan linijski grafikon sa dve serije (crvena/ljubičasta, `interpolateNulls`).
Dan u ciklusu se poredi samo sa ranijim danima u ciklusu i obrnuto; Uputstvo
to objašnjava klijentkinji. Status kolona nikad nije poredila nedelje (računa
se samo iz tekućeg reda), pa nju ovo ne dotiče. 102 provere u `test-kod-gs.js`.
Vezuje se preko `INDEX/MATCH` staging formula, ne preko
  QUERY/array-stacking uživo formula (razmatrano, odbačeno kao previše
  rizično bez mogućnosti live testiranja - vidi commit `Ciklus tracking...`).
  **19.08.2026** - Struk/Kukovi grafikoni dobili `interpolateNulls: true`
  (6 od 7 ćelija je prazno jer je merenje nedeljno, pa linija bez ovoga
  nije spajala tačke preko praznina).

Postavljanje: `_REFERENCA/google/UPUTSTVO.md`. **Napomena:** kod je proveren
kroz `test-kod-gs.js` (100 provera), koji ga stvarno izvršava protiv lažnog
Google Sheets/Drive API-ja (`lazni-apps-script.js`) - uključujući stvarnu
agregaciju KG/Ciklus podataka kroz više nedelja i celu novu Status logiku -
ali **nikad nije pokrenut na pravom Google nalogu do kraja**, jer ja nemam
pristup korisnikovom nalogu. Najrizičniji deo je padajuća lista + INDEX/MATCH
u Grafikonima (najsloženiji, nikad live-testiran).

**17.08.2026:** korisnik je slučajno prvi put pokrenuo skript na
`dtm.pantovic@gmail.com` (nalog povezan sa Claude sesijom) umesto na
`dpxfitnes@gmail.com`. Radilo je tamo.

**19.08.2026:** prvi pokušaj na pravom nalogu (`dpxfitnes@gmail.com`) je
zapeo na Google Disk grešci "ne možemo da otvorimo datoteku" na
`.../macros/u/1/s/.../exec` adresi - najverovatnije mešanje naloga u istom
Chrome prozoru (`/u/1/` je redni broj naloga u pregledaču, ne mora da se
poklapa sa nalogom pod kojim je skript objavljen). Rešenje i objašnjenje
dodati u `UPUTSTVO.md` → "Ako nešto zapne". Da li je stvarno to bio uzrok
još nije potvrđeno - čeka se sledeći pokušaj.

---

## Provere

```
node _REFERENCA/test-trening.js     77    motor treninga
node _REFERENCA/test-render.js      26    prikaz i ispis
node _REFERENCA/test-spec.js        76    primeri iz WORKOUTS/SPEC.md stvarno rade
node _REFERENCA/test-spec-ishrana.js 34   primeri iz DIETS/SPEC.md stvarno rade
node _REFERENCA/test-seed.js        33    ugrađeni početni šablon
node _REFERENCA/test-provera.js     23    dugme Provera u oba dizajnera
node _REFERENCA/test-kvacice.js     12    srpska latinica sa kvačicama svuda
node _REFERENCA/test-bez-crte.js     1    nigde nema em dash karaktera
node _REFERENCA/test-diet.js        53    motor ishrane
node _REFERENCA/test-sheets.js      38    slanje plana u Google tabelu
node _REFERENCA/test-kod-gs.js     100    Kod.gs stvarno izvršen protiv lažnog Sheets/Drive API-ja
node _REFERENCA/test-bot-prompt.js  30    WORKOUTS/BOT-PROMPT.md primer se stvarno uveze
node _REFERENCA/test-bot-prompt-ishrana.js 32  DIETS/BOT-PROMPT.md primer se stvarno uveze
                                   ---
                                    535   prolazi, 0 pada
```

Vizuelna provera ispisa (traži Edge, Brave ili Chrome - na ovoj mašini je Edge):

```
node _REFERENCA/napravi-pdf.js      pravi PDF oba dizajnera u _REFERENCA/pdf/
node _REFERENCA/slike-strana.js     seče ih na slike po stranama u _REFERENCA/slike/
```

Trenutno: plan treninga 16 strana (bilo 18 - kraće otkad su KG/Odrađeno i
Feedback uklonjeni iz PDF-a), plan ishrane 17 strana (A4).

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

**17.10.2026 - folder je premešten** iz `D:\PLAND AND PROGRAM` u
`D:\Personal Brand\PLAND AND PROGRAM` (kod koristi samo relativne putanje, pa
se ništa nije lomilo; ažurirane su jedino apsolutne putanje u `graphify-out/`).
Ako imaš otvorene prozore/prečice/oznake koje pokazuju na staru lokaciju
(npr. `file:///D:/PLAND%20AND%20PROGRAM/WORKOUTS/index.html`), otvori ih ponovo
sa nove putanje.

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
