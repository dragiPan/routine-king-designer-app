# HANDOFF: Plan Ishrane Bot

Dokument za lokalnog Claude-a. Opisuje o čemu se radi u projektu, koja pravila važe i šta se nalazi u fajlovima. Istorija chata je namerno izostavljena.

---

## 1. Šta je ovo

Dragi je online fitnes i nutricionistički trener (brend dpxfitness / platforma DPXFITNES, srpsko tržište). Pravi strukturirane planove ishrane za rekreativne klijente (mršavljenje i opšta zdrava ishrana, ne takmičari).

Radni tok:
1. Dragi daje makro profil po obroku i restrikcije klijenta.
2. Claude iz baze od oko 900 recepata bira i prilagođava recepte.
3. Gotov plan se izvozi kao JSON u formatu iz `BOT-PROMPT.md`, koji dizajner uvozi dugmetom "Uvoz".

Sav sadržaj ide na **srpskom, latinicom, sa punom dijakritikom** (č ć ž š đ). Dragi komunicira na srpskom i voli sažete, direktne odgovore.

---

## 2. Fajlovi u projektu

| Fajl | Sadržaj |
|---|---|
| `BOT-PROMPT.md` | Šema i pravila JSON izvoza plana (samodovoljan dokument) |
| `BAZA-RECEPATA-master-referenca.md` | Konsolidovani indeks svih recepata sa makroima, tagovima, principima, zamenama za Srbiju i prazninama |
| `HIGH_PROTEIN.md` | High Protein Recipe Pack (52 recepta) |
| `LOW_CARB.md` | Low Carb Recipe Pack (40) |
| `vegetarian.md` | Vegetarian Recipe Pack (58) |
| `vegan.md` | Vegan Recipe Pack (40) |
| `Gluten_Free_Recipe_Pack.md` | Gluten Free Recipe Pack (45) |
| `smoothie-pack.md` | Smoothie Recipe Pack (30) |
| `The_Anabolic_Cookbook__Dave_Ruel...md` | Dave Ruel, Anabolic Cooking (157) |
| `The_Shredded_Chef...md` | Michael Matthews (121, makroi za 113) |
| `Copy_of_The_Ultimate_Anabolic_Cookbook_3_1.md` | Greg Doucette, Ultimate Anabolic 3.1 (180) |
| `The_Ultimate_Meatless_Anabolic_Cookbook_By_Greg_Doucette.md` | Greg Doucette, Meatless (80) |
| `The_Bodybuilder_s_Kitchen...md` | Erin Stern (100 recepata + 5 sedmodnevnih šablona) |
| `kandida-preporucene-namirnice.md` | Lista namirnica za klijente sa kandidom |

Ukupno oko 900 indeksiranih recepata, oko 540 sa kompletnim makroima u tekstu.

### Poznate praznine u bazi
- **Greg Doucette (obe knjige, 260 recepata):** PDF konverzija je razbila nutritivne tabele. Makroe vaditi po receptu iz fajla kad zatrebaju, masovno vađenje nije pouzdano.
- **Erin Stern:** makroi su bili u slikama, nema ih numerički. Recepti služe kao ideje, makroe računati iz sastojaka.
- 4 recepta iz Recipe Pack-ova imaju oštećen nutritivni red.
- Gramaže u velikim knjigama su imperijalne (oz, cups): konvertovati u grame.
- Baza ne pokriva: trudnoću i dojenje, dečju ishranu, bubrežne dijete, FODMAP. Za takve klijente raditi van baze.

---

## 3. Fiksni redosled pravljenja plana

Uvek ovim redom:

1. Dragi daje makro profil po obroku plus restrikcije (alergije, ne voli, voli).
2. Pretražiti master bazu i izvorne fajlove i izvući SVE recepte blizu tog makro profila.
3. Odbaciti recepte sa alergenima i neželjenim namirnicama. Davati prednost receptima sa namirnicama koje klijent voli i tražiti slične.
4. Birati recepte koji već sadrže potrebne UH i masti. NE dodavati nasumične priloge (kuvani krompir, hleb) samo da se pogode makroi.
5. Fino podesiti gramaže postojećih sastojaka recepta da ukupni makroi obroka budu što bliži cilju.
6. Uvek navesti originalni izvor recepta iz baze i finalne makroe.

Dodatna pravila procesa:
- Kad si neodlučan oko detalja (zadržati ili promeniti sastojak ili recept), **pitaj Dragija**, ne odlučuj sam.
- Proveri logistiku svakog recepta prema gramažama, ne samo makroe: realna veličina porcije na tanjiru, realne veličine tortilja i hleba, odnos fila i hleba, vreme pripreme. Nikad ne "nabijati" grame samo da se pogode makroi.
- **Makroi i kalorije uvek dolaze iz stvarnih deklaracija proizvoda i postavljenih ciljeva**, nikad iz onoga što klijent prijavi. Povratne informacije klijenta se koriste samo za probleme i preferencije.
- Ako nema brojeva pola, godina, visine, težine (ili cilja i aktivnosti), ne pravi plan nego pitaj.

### Logovi hrane klijenata
Klijent može da loguje obroke kodom, npr. `O1V5` = Obrok 1, Varijanta 5 iz PDF plana (kod uvek znači obrok i varijantu iz plana, bez obzira kad je pojedeno), sa svojim izmenama u zagradi. Ili samo opiše obrok imenom. Logovi su hronološki sa vremenima. Čitati oba oblika.

### Prilagođavanje plana povratnim informacijama
- Alternative sastojaka stavljati kao napomenu uz sastojak, ne zamenjivati original.
- Gde god ima voća, u napomeni navesti 3 do 5 ekvivalentnih zamena voća.
- Pri reviziji prema logovima ne brisati varijante koje je klijent stvarno jeo. Dodati ili zadržati njegovu stvarnu verziju (npr. piletina umesto šunke) sa dozama koje pogađaju makro cilj obroka.
- Ako klijent redovno preskače desert ili dodatak, napraviti dve varijante: sa opcionim desertom i skaliranu da pogodi makroe bez njega.
- Užina: klijent sme da jede šta hoće dokle god su navedene kalorije striktno ispoštovane. Ponuditi gotove opcije sa tačnim makroima. Ako se obrok smanji (bez ulja, manja zapremina), nedostajući makroi idu u fiksnu dodatnu stavku, ne gube se.
- Užine moraju biti jednostavne i brze. Ako je izvorni recept previše komplikovan za užinu, uzeti jednostavniji iz druge knjige.

---

## 4. Standardi za recepte (stalna pravila)

### Sastojci i količine
- Sve količine su **sirove mere** (pre kuvanja i pečenja). Šta klijent radi sa sirovom namirnicom Dragi navodi posebno u planu.
- Uvek navesti tačan tip namirnice (sorta krompira, tačan procenat mlečne masti), nikad generički naziv. Procenat m.m. je deo identiteta namirnice ("Grčki jogurt 5% m.m." i "0% m.m." su različite namirnice).
- Za sastojke koji se mere vagom nikad ne pisati procenjen broj komada pored grama (samo tačna gramaža).
- Izuzeci: prirodno prebrojive stvari (jaja: "2 kom") i slučajevi gde ciljna težina celog voća skoro odgovara jednoj jedinici (npr. "1 banana, srednje veličine").
- Veće voće (banana, jabuka, kruška, pomorandža): bez grama, piše se porcija: "pola", "mala", "srednja", "velika". Sitno voće (bobice, grožđe) ostaje u gramima.
- Jabuka kao prilog: samo "Jabuka", bez težine i veličine (makroi računati na oko 100 do 150 g).
- Kad je više sastojaka u jednoj liniji recepta, svaki ide sa svojom gramažom, nikad zbirna težina grupe.
- Sos sa nutritivno značajnim sastojcima (med, teriyaki): navesti tačne količine i uračunati u makroe.
- Sardine: pisati "sardine", ne "srdele".
- Beli luk: koristiti beli luk u prahu, ne svež čen.
- Sveže začinsko bilje: uvek ponuditi svežu i sušenu opciju.
- Gotovi sosovi (npr. paradajz sos) pišu se generički, bez brenda.

### Jaja
- Uvek **cela jaja** (sa žumancetom), nikad samo belanca, bez izuzetaka (uključujući proteinske deserte i palačinke gde original koristi samo belanca: prilagoditi na cela jaja).
- Izuzetak: ako original koristi žumance drugde u smesi, a belance se samo posebno tuče radi teksture, to nije prekršaj i tehnika ostaje.

### Ulja i masti
- Podmazivanje tiganja/pleha kad mast nije namerno dodata: ne pisati komentar tipa "ne broji se u makroe". Pisati konkretno uputstvo, i to se ne računa u makroe.
  - Tiganj: uvek obe opcije: "poprskati kuvarskim sprejom ili tanko razmazati suncokretovo ulje maramicom".
  - Pleh ili kalup za mafine: samo bez ulja (folija, papir za pečenje, silikonski kalup) ili samo sprej. Razmazivanje maramicom važi samo za tiganj.
  - Vatrostalna posuda: uvek dodati "ili pleh" ("u vatrostalnu posudu ili na pleh").
- Kad je ulje potrebno kao računat sastojak: malo za prženje (tanak sloj), a veći deo kao preliv na kraju preko gotovog jela (ulje u tiganju se uglavnom ne pojede, preliv se pojede u celosti).
- Preferirana konvencija: tiganj spreman sprejom ili tankim slojem suncokretovog ulja (ne računa se), a izmereno ulje koje SE računa je maslinovo ulje kao hladan preliv posle kuvanja ili u hladne smese. Wrap i burito se tostiraju u čistom suvom tiganju bez ulja.
- Za prženje i kuvanje: rafinisano maslinovo ili suncokretovo ulje, nikad ekstra devičansko.
- Za hladnu upotrebu, dresinge i salate: ekstra devičansko maslinovo ulje.
- Izbegavati nišna ulja (kokosovo itd.) osim ako recept bitno zavisi od njihovog ukusa.

### Zaslađivači
- Ako recept već ima med ili drugi kalorični zaslađivač, ta količina ostaje.
- Ako klijent želi slađe: NE dodavati još meda ili šećera. Uputiti ga na veštački zaslađivač po ukusu (ne menja makroe).
- Pisati "zaslađivač po ukusu" i pojasniti da su ciklamat/saharin Dragijeva lična preporuka (stevia mu ima neprihvatljiv ukus), a eritritol ili bilo koji drugi je u redu, uz napomenu da eritritol kod nekih izaziva blage digestivne tegobe pa ga treba unapred isprobati.
- Ako se kaloričan zaslađivač menja nekaloričnim, nadoknaditi izgubljene UH drugde u istom receptu da makro cilj ostane isti.

### Konzervirana riba
- Tunjevina i slična riba na srpskom tržištu skoro nikad nije u vodi: računati tunjevinu u biljnom ulju (najčešće sojino), oceđenu. Pisati "u biljnom ulju", nikad "u maslinovom".
- Okvirni makroi oceđene konzerve tunjevine: oko 200 kcal / 25 P / 0 UH / 11 M na 100 g.
- Količina u receptu mora odgovarati celoj oceđenoj neto težini standardne konzerve (za tunjevinu tipično oko 116 g oceđeno od konzerve sa oko 160 g neto), da klijent ne baca višak ili ne ostavlja otvorenu konzervu. Ostale sastojke prilagoditi.
- Smanjiti dodato ulje (dresing, prženje) da obrok ne pređe ciljnu mast.

### Protein u prahu
- Ukus whey proteina iz originalnog recepta pisati kao preporuku, uz napomenu da radi bilo koji ukus koji klijent ima.
- Ne pretpostavljati da klijent ima protein u prahu: dati zamene (grčki jogurt, skyr, mladi sir, jaja).

### Izvor recepta i adaptacije
- Uvek krenuti od STVARNOG recepta iz master baze ili izvornih knjiga i prilagoditi ga. Nikad ne izmišljati varijantu od nule i citirati je kao "inspirisano".
- Uvek navesti tačan izvor (npr. "Izvor: Dave Ruel - Sweet Potato Pancakes").
- Kad se recept adaptira (sastojci, količine, tehnika), uz izvor dodati kratku napomenu šta je tačno promenjeno i zašto.
- Tortilje u Srbiji su tipično 20 do 25 cm, 30 cm je teško naći. Wrap i burito dizajnirati za 20 do 25 cm.
- Porcije iz Ruela i Greg-a su pisane za muškarce od 90 do 110 kg. Za prosečnu klijentkinju od 65 kg to je 1.5 do 2x previše, uvek skalirati.

### Priprema (koraci)
- Uz svaku varijantu obroka uvek ide kratak postupak (nekoliko koraka), ne samo sastojci i makroi.
- Svaki korak u svom redu, bez rednih brojeva na početku (lako brisanje i dodavanje).
- Bez generičnih završnih fraza tipa "Servirati odmah". Završiti poslednjom radnjom pripreme.
- Pripremu jednog tiganja pisati u kontinuitetu: ne vaditi sastojak iz tiganja pa ga vraćati, nego dodavati redom (npr. piletina, pa pečurke, pa sos ili pavlaka, pa testenina).
- Ne pretpostavljati da klijent ima blender: koraci moraju da rade ručno (žica ili viljuška) uz dodatak "ili izmiksati u blenderu ako ga ima".
- Koraci punim rečenicama sa konkretnim vremenima i temperaturama gde je bitno, ne telegrafski.

---

## 5. Jezik i terminologija

- Srpski, latinica, puna dijakritika.
- **Nikada em dash ni en dash** (ni u tekstu, ni u fajlovima, ni u JSON-u). Koristiti običnu crtu "-", zagrade ili zarez.
- Izbegavati engleske kulinarske izraze u zagradama ("(fold)", "(whisk)") kad postoji jasan srpski opis. Opisati radnju na srpskom.
- Lice u poljima koja klijentkinja čita u PDF-u (`klijent.napomene`, `obroci[].napomena`): prvo lice za trenera ("javi mi", ne "javi treneru"), drugo lice direktno za klijentkinju (ne "klijentkinja treba da...").
- Izbor varijanti i napomene prilagoditi konkretnom klijentu (alergije, voli/ne voli), ne generički meni.

---

## 6. Excel (klijentski fajlovi)

- Izvori i reference na knjige NE idu u klijentski sheet, ostaju interna referenca samo u chatu.
- Sav tekst mora biti potpuno vidljiv bez menjanja veličine ćelija (wrap text plus odgovarajuće širine kolona i visine redova).
- Bez legende i bez pomoćnih napomena tipa "unesi npr...." ili "treba da odgovara..." (to je Dragijevo interno znanje).
- Koraci pripreme: jedan po redu ("Korak 1", "Korak 2", ...).

---

## 7. JSON izvoz (sažetak, kompletna šema je u `BOT-PROMPT.md`)

Gotov plan se vraća kao JSON. Vrati SAMO JSON, bez teksta pre ili posle, bez markdown ograde osim ako se eksplicitno traži.

Struktura:
- `klijent`: `ime`, `datum`, `cilj`, `napomene` (sve opciono)
- `ciljevi`: `proteini`, `masti`, `uh` (dnevni makroi u gramima)
- `obroci[]`: `naziv`, `vreme`, `ciljP`, `ciljM`, `ciljUH`, `napomena`, `varijante[]`
- `varijante[]`: `naziv`, `sastojci[]`, `priprema[]`, opciono `makroi` (`p`, `m`, `uh`)
- `sastojci[]`: `naziv`, `gramaza`, `jedinica` ("g", "kom", "ml"), `napomena`, `fiksno`, opciono `per100`

Ključna pravila:
- **Kalorije se nikad ne šalju** (dizajner računa 4P + 9M + 4UH).
- Zbir `ciljP`, `ciljM`, `ciljUH` po svim obrocima mora dati `ciljevi`.
- `gramaza` izostaviti za sastojke "po ukusu" (so, biber), oni postaju fiksni.
- `fiksno: true` za dodatke, jaja u komadima i začine (ne dira se pri automatskom usklađivanju gramaža).
- Ručni `makroi` na nivou varijante samo kad bar jedan sastojak ostaje nepoznat (gotov kupovni proizvod, restoranska hrana). Ne izmišljati sastav namirnice koje nema u bazi trenera.
- Ne izmišljati polja koja nisu u šemi (dizajner ih ne prepoznaje).
- Ako šema nije jasna, pitati.

---

## 8. Principi iz master reference (kratko)

- Protein u svakom obroku: 25 do 40 g po glavnom obroku, 15 do 20 g po užini.
- Postupak: BMR (Mifflin-St Jeor), pa TDEE, pa ciljne kalorije (deficit 15 do 20%, ne više). Protein 1.6 do 2.2 g/kg. Masti minimum 0.8 g/kg. UH je ostatak. Nikad ispod BMR.
- Obroke graditi kao P+UH ili P+M, retko P+UH+M u punom obimu. UH oko treninga, masti daleko od treninga.
- Broj obroka prema rasporedu klijenta (3 do 5), bez mita o 5 do 6 obroka.
- Klijentu davati opsege, ne decimale (deklaracije variraju do 20%).
- Šabloni strukture obroka po cilju (mršavljenje, rekompozicija, održavanje, cikliranje UH) su u sekciji 9.3 master reference.
- Zamene za srpsko tržište (skyr, mladi sir, batat, ćureće belo meso, galete itd.) su u sekciji 11 master reference.

### Kandida protokol
Kad klijent ima kandidu, filtrirati bazu na recepte bez voća (osim limuna i limete), bez šećera, meda i javorovog sirupa, bez glutena i bez sireva sa plesni. Glavni izvori postaju Low Carb pack, Ruelovi mesni recepti i Gluten Free pack. Detalji u `kandida-preporucene-namirnice.md` i sekciji 8 master reference.

---

## 9. Trenutno stanje

- Sistem za pravljenje planova je uspostavljen i ponovljiv, usavršava se sa svakim novim klijentom.
- Nedavno je rađen plan za klijentkinju sa ciljem mršavljenja, strukturom od 4 obroka, koja ne voli iznutrice i određene vrste ribe i ne podnosi ovas.
- **Otvoreno pitanje:** da li je njeno ograničenje oko mlečnih proizvoda preferencija ili nešto što treba zaobići drugačije. Razjasniti sa Dragijem pre daljeg rada na njenom planu.

---

## 10. Kako da lokalni Claude koristi ovo

1. Kopiraj sve fajlove iz projekta (spisak u sekciji 2) u jedan lokalni folder zajedno sa ovim dokumentom.
2. Za svaki novi plan prati redosled iz sekcije 3 i standarde iz sekcije 4.
3. Pre izvoza ponovo pročitaj `BOT-PROMPT.md` (sekcija 7 ovde je samo sažetak).
4. Kad nešto nije jasno, pitaj Dragija, ne pogađaj.
