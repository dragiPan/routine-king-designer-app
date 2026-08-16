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
5. Ti vidiš svaku izmenu u realnom vremenu

Tabela ide u:

```
Moj disk /  DPX Klijenti /  <Ime klijenta> /  DPX - <Ime> - Trening - 2026-08
```

Kartice u tabeli:

| Kartica | Šta je |
|---|---|
| **Uputstvo** | objašnjenje za klijentkinju, na srpskom, sa objašnjenjem RPE i Statusa |
| **Nedelja 1…N** | jedna kartica po nedelji bloka |
| **Merenja** | težina svaki dan; struk, kukovi, koraci, san kad stigne |
| **Grafikoni** | kretanje kroz vreme, crta se samo iz Merenja |

---

## Šta klijentkinja može da menja

Popunjava samo obojene kolone: **KG, Odrađeno, RPE, Napomena**.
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

| Kad (prva serija) | Piše |
|---|---|
| RPE preko 8 | **Ponovi istu kilažu** (narandžasto) |
| na vrhu raspona, RPE do 8 | **Diži kilažu** (zeleno) |
| inače | **Cilj X ponavljanja** (u brend boji) |

Otvoriš tabelu i odmah vidiš na kojim vežbama ide teža kilaža, bez računanja.

> Ovo je namerno drugačije od kalkulatora **progresija** u samom dizajneru
> treninga - taj gleda sve serije koje mu ručno uneseš, kad sedneš da
> pregledaš nedelju detaljnije. Tabela je za brz pregled, kalkulator je za
> detaljan.

---

## Ako nešto zapne

**„Nije uspelo" sa porukom o dozvolama** - otvori skript, izaberi funkciju
`doGet` i pritisni **Run** jednom ručno, pa odobri pristup.

**Promenio si kod** - moraš ponovo **Deploy** → **Manage deployments** →
olovka → *Version: New version* → **Deploy**. Adresa ostaje ista.

**Tabela nastane, ali ne u pravom folderu** - proveri da si prijavljen na
`dpxfitnes@gmail.com`, a ne na drugi nalog.

**Hoćeš da promeniš boju ili kolone** - sve je na vrhu `Kod.gs`
(promenljive `BOJA`, `BOJA_SOFT`, `BOJA_LINE`).
