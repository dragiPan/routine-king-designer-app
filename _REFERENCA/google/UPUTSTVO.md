# Povezivanje sa Google Sheets - postavljanje

Radi se **jednom**, traje 10–15 minuta. Posle toga u dizajneru samo klikneš
dugme i tabela za klijenta nastane sama.

> **Ništa mi ne šalješ.** Nema API ključeva, nema lozinki, nema plaćanja.
> Skript radi pod tvojim nalogom, u tvom Drive-u. Ja sam samo napisao kod
> koji ti nalepiš.

Prijavi se na **dpxfitnes@gmail.com** pre nego što počneš. Ako si prijavljen
na više Google naloga, najsigurnije je da otvoriš novi prozor u anonimnom
režimu i prijaviš se samo na taj nalog.

---

## 1. Napravi projekat

1. Otvori **https://script.google.com**
2. Klikni **Novi projekat** (New project)
3. Gore levo klikni na naziv *Untitled project* i preimenuj u
   **DPX - tabele za klijente**

## 2. Nalepi kod

1. U levom meniju izaberi fajl **Code.gs** (ili `Kod.gs`)
2. Obriši sve što je unutra (tu je samo prazna `myFunction`)
3. Otvori fajl `_REFERENCA/google/Kod.gs` iz našeg projekta, kopiraj **sve**,
   pa nalepi
4. Klikni ikonicu diskete (**Sačuvaj projekat**)

## 3. Objavi kao web aplikaciju

1. Gore desno **Deploy** → **New deployment**
2. Pored *Select type* klikni zupčanik → **Web app**
3. Popuni:

   | Polje | Vrednost |
   |---|---|
   | Description | `DPX tabele` |
   | Execute as | **Me (dpxfitnes@gmail.com)** |
   | Who has access | **Anyone** |

   > „Anyone" znači da adresa može da se pozove bez prijave - ali skript i
   > dalje radi **pod tvojim nalogom** i pravi tabele **u tvom Drive-u**.
   > Adresa je duga i nasumična; drži je za sebe kao lozinku.

4. Klikni **Deploy**
5. Google će tražiti dozvolu:
   - **Authorize access** → izaberi `dpxfitnes@gmail.com`
   - Pisaće **„Google hasn't verified this app"** - to je normalno, ti si
     autor. Klikni **Advanced** → **Go to DPX - tabele za klijente (unsafe)**
   - **Allow**
6. Kopiraj **Web app URL**. Izgleda ovako:

   ```
   https://script.google.com/macros/s/AKfycb.....dugačko...../exec
   ```

## 4. Proveri da radi

Otvori tu adresu u pregledaču. Treba da piše **„DPX veza radi"**.
Ako piše nešto drugo, vrati se na korak 3.

## 5. Unesi adresu u dizajner

1. Otvori `WORKOUTS/index.html`
2. Klikni **Tabela za klijenta**
3. Nalepi adresu u polje **Adresa skripta** i klikni **Sačuvaj adresu**

Pamti se u pregledaču, unosi se samo jednom.

---

## Kako se koristi posle

1. U dizajneru napravi plan i unesi ime klijenta
2. **Tabela za klijenta** → **Napravi tabelu**
3. Otvara se novi tab, tabela nastaje, dobiješ link
4. Pošalji link klijentkinji - otvara ga na telefonu, upisuje odmah,
   bez naloga i bez prijave
5. Ti vidiš svaku izmenu u realnom vremenu - vežbe, KG, Ciklus, merenja

Tabela ide u:

```
Moj disk /  DPX Klijenti /  <Ime klijenta> /  DPX - <Ime> - Trening - 2026-08
```

Kartice u tabeli:

| Kartica | Šta je |
|---|---|
| **Uputstvo** | objašnjenje za klijentkinju, na srpskom - RPE, Status, Ciklus |
| **Nedelja 1…N** | jedna kartica po nedelji bloka; ispod poslednje vežbe svakog treninga ide i **Feedback posle treninga** (19.08.2026 - odgovori se više ne pišu u fiksni PDF, upisuju se ovde, kurzivom su izdvojena pitanja; odgovaranje je neobavezno) |
| **Merenja** | težina/koraci/san svaki dan; struk/kukovi jednom nedeljno, a dan bira klijentkinja (svi dani su otvoreni, nedelje se razlikuju naizmeničnim tonom) |
| **Grafikoni** | merenja kroz vreme + napredak po vežbi (vidi niže) |
| **Podaci** | skrivena, radna kartica - ne treba da je diraš |

> **Jedna razlika u brzini osvežavanja:** same vežbe, KG i Ciklus su
> uvek uživo - to je isti Google dokument, vidiš izmenu čim je upiše.
> Ali deo **Grafikoni → Napredak po vežbi** (padajuća lista i njena
> dva grafikona) se osvežava samo kad ti ponovo klikneš
> **Tabela za klijenta → Napravi tabelu** za taj blok - tada skript
> ponovo pročita sve nedelje i osveži brojke. Ostalih pet grafikona
> (težina, struk, kukovi, koraci, san) su uvek uživo, njih ništa ne
> treba da osvežava.

---

## Šta klijentkinja može da menja

Popunjava samo obojene kolone: **KG, Odrađeno, RPE, Napomena, Ciklus**.
Zadate kolone (vežba, serije, ciljevi) su zaštićene - ako pokuša da ih
menja, Google je pita „da li si sigurna".

> Zaštita je namerno „upozorenje", a ne tvrda brava. Tvrda brava traži da
> klijent bude prijavljen sa Google nalogom, a mi hoćemo da može bez prijave.
> Ako ti je važnije da ne može uopšte da dira plan, javi - onda tabela traži
> prijavu, pa se zaključa kako treba.

## Kolona Status

Popunjava se sama, čim upiše **prvu seriju** vežbe - ostale serije se
namerno ne gledaju, po tvom izričitom dogovoru (16.08.2026): prva serija je
ta koja pokazuje da li je kilaža dobra, pa nema potrebe komplikovati.

Logika je doterana 19.08.2026 (šest kategorija umesto tri), pošto je stara
verzija davala pogrešan savet u dva slučaja koje si prijavio: kad RPE
pređe 8 a klijentkinja nije stigla ni do donje granice ponavljanja
(definitivno je preteško, ne "ponovi istu"), i kod serija "do otkaza"
(cilj tu nije "jedno ponavljanje više", nego da otkaz padne u raspon).

**Kad je cilj vežbe običan broj (npr. RPE 7, ne "do otkaza"):**

| Kad (prva serija) | Piše |
|---|---|
| RPE preko 8, a nije stigla ni do donje granice ponavljanja | **Spusti kilažu** (crveno) |
| RPE preko 8 | **Ponovi istu kilažu** (narandžasto) |
| RPE preko CILJANOG RPE za tu vežbu (a nije preko 8) | **Smanji intenzitet** (žuto) |
| na vrhu raspona | **Diži kilažu** (zeleno) |
| inače | **Cilj X ponavljanja** (u brend boji) |

**Kad je cilj vežbe "do otkaza"** (npr. `"10, do otkaza"` u Cilj RPE):

| Kad (prva serija) | Piše |
|---|---|
| ispod donje granice ponavljanja | **Spusti kilažu** |
| iznad gornje granice ponavljanja | **Diži kilažu** |
| otkaz je pao unutar raspona | **Kilaža je dobra** (plavo) |

Otvoriš tabelu i odmah vidiš na kojim vežbama ide teža kilaža, bez računanja.

> Ovo je namerno drugačije od kalkulatora **progresija** u samom dizajneru
> treninga - taj gleda sve serije koje mu ručno uneseš, kad sedneš da
> pregledaš nedelju detaljnije. Tabela je za brz pregled, kalkulator je za
> detaljan.

---

## Pol klijenta: muška i ženska tabela

Jedna skripta pravi obe verzije. Koja će biti, određuje se iz polja
**Pol / godine** u dizajneru: `M / 31` (ili `Muški`) daje mušku tabelu, a
`Ž / 28`, `Z`, `Ženski` ili prazno polje daje žensku (podrazumevano). U dijalogu
**Tabela za klijenta** piše za koga će se napraviti.

Muška tabela je ista, samo što **nema Ciklus**: nema kućica, kolona Ciklus je
sakrivena, nema ljubičaste linije u Grafikonima ni objašnjenja ciklusa u
Uputstvu, a sav tekst Uputstva je u muškom rodu (koristio, uradio, mogao...).

## Kolona Ciklus

Kućica pored svake vežbe - klijentkinja je čekira ako je tog dana trenirala
u menstrualnom ciklusu. Kad je čekirana, **ceo red te vežbe** menja boju u
ljubičastu (`#8B5CF6`), da se vizuelno izdvoji od ostatka nedelje. Status
ćelija u tom redu i dalje pokazuje svoju boju (zeleno/žuto/roze) - ljubičasta
prekriva samo ostatak reda, ne gasi informaciju o statusu.

Ništa u planu se time ne menja - ovo je samo obeležavanje, da bi se napredak
pratio u istom kontekstu.

**Logika praćenja (bitno):** performanse u ciklusu i van njega se prate kao
**dve potpuno nezavisne linije**, kao da pratimo dve različite osobe - u
ciklusu je normalno da je kilaža vidno slabija i to se ne računa kao
nazadovanje. Dan u ciklusu se poredi **samo** sa ranijim danima u ciklusu, a
dan van ciklusa **samo** sa ranijim danima van ciklusa. Nikad se ne mešaju,
ni u grafikonu ni u prosecima.

## Grafikoni → Napredak po vežbi

Ispod pet grafikona merenja je padajuća lista sa nazivima vežbi. Kad izabereš
vežbu, dobijaš **jedan grafikon sa dve linije** - kilaža prve serije te vežbe
kroz nedelje bloka:

- **Crvena linija: van ciklusa** - samo nedelje kad kućica Ciklus nije bila
  čekirana.
- **Ljubičasta linija: u ciklusu** - samo nedelje kad je kućica bila čekirana.

Svaka linija spaja samo svoje sopstvene tačke: nedelja koju vežba nije imala
u tom kontekstu se preskače (ne pada na nulu). Ako Ciklus nikad nije obeležen
(npr. klijent je muškarac), ljubičasta linija jednostavno ostaje prazna - nije
greška, tako je zamišljeno.

Padajuća lista i grafikon vuku podatke iz skrivene kartice **Podaci**,
koja se osvežava kad klikneš **Napravi tabelu** (vidi napomenu o osvežavanju
gore). Ne moraš da otvaraš Podaci - ali ako je ikad otvoriš iz radoznalosti,
desni klik na karticu "Nedelja 1" dole → **Prikaži skrivene listove**.

---

## Ako nešto zapne

**„Nije uspelo" sa porukom o dozvolama** - otvori skript, izaberi funkciju
`doGet` i pritisni **Run** jednom ručno, pa odobri pristup.

**Google Disk kaže „ne možemo da otvorimo datoteku" / „proverite adresu"**
kad otvoriš `/exec` adresu - ovo skoro uvek znači da je Chrome pomešao
naloge, ne da nešto stvarno ne radi. Adresa izgleda ovako:
`script.google.com/macros/u/1/s/…/exec` - taj **`u/1`** je redni broj
naloga u TOM pregledaču (0 = prvi prijavljen, 1 = drugi, itd.), ne mora
da se poklapa sa nalogom pod kojim je skript objavljen.

Rešenje: otvori adresu u prozoru gde je `dpxfitnes@gmail.com` **jedini**
prijavljen nalog (novi/anonimni prozor prijavljen samo na taj nalog je
najsigurnije), ili ručno probaj da promeniš `u/1` u `u/0`, `u/2`… dok ne
pogodiš. Ako i dalje ne radi, proveri u `script.google.com` (dok si
prijavljen KAO `dpxfitnes@gmail.com`) da li **Deploy → Manage deployments**
uopšte pokazuje aktivan Web app deployment, i uzmi adresu direktno odatle
- ne iz stare beleške ili sa drugog naloga.

Google One (plaćen dodatni prostor) tu nema veze - Apps Script i pravljenje
tabela rade i na potpuno besplatnom nalogu, sve dok se ne popuni besplatnih
15 GB. To bi se javilo kao jasna poruka o prekoračenom prostoru, ne kao
„ne možemo da otvorimo datoteku".

**Promenio si kod** - moraš ponovo **Deploy** → **Manage deployments** →
olovka → *Version: New version* → **Deploy**. Adresa ostaje ista.

**Tabela nastane, ali ne u pravom folderu** - proveri da si prijavljen na
`dpxfitnes@gmail.com`, a ne na drugi nalog.

**Hoćeš da promeniš boju ili kolone** - sve je na vrhu `Kod.gs`
(promenljive `BOJA`, `BOJA_SOFT`, `BOJA_LINE`, `CIKLUS_BOJA`, `CIKLUS_SOFT`).

**Grafikon "Napredak po vežbi" ne pokazuje ništa/pogrešnu vežbu** - klikni
**Napravi tabelu** ponovo za taj blok da osvežiš karticu Podaci, pa proveri
da li je u padajućoj listi zaista izabrana vežba čiji naziv postoji u planu
(padajuća lista dozvoljava samo vrednosti koje već postoje u Podaci).
Ovaj deo (padajuća lista + dva grafikona ispod nje) je najsloženiji u celoj
tabeli i jedini koji nikad nije proveren na pravom Google nalogu - ako se
ponaša čudno, pošalji mi šta tačno vidiš pa doteram.
