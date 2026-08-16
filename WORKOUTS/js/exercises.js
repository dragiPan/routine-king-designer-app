/* ============================================================
   BIBLIOTEKA VEZBI
   `grupe` = koje misicne grupe vezba puni i sa kojim udelom serija.
     udeo 1   = sve serije se broje toj grupi
     udeo 0.5 = pola serija (npr. rumunsko mrtvo: gluteus pun, zadnja loza pola)
   `slozena` = true -> kilaza se dize za 2.5 kg; false -> najmanji skok na masini.

   SLOBODNO DODAJ SVOJE: samo dopisi objekat u listu ispod.
   ============================================================ */

window.EXERCISES = [
  {
    "id": "leg-press-45-stepeni",
    "naziv": "Leg press 45 stepeni",
    "grupe": [
      {
        "g": "Kvadriceps",
        "udeo": 1
      }
    ],
    "slozena": true,
    "pauza": "3 min",
    "tempo": "2 sekunde spuštanje, kontrolisano guranje",
    "zamena": "Hack squat ili squat mašina. Ako ne znaš izvedbu zamenske vežbe, slobodno me pitaj pre nego što je uradiš.",
    "izvedba": [
      "Stopala u sredini platforme, u širini kukova, prsti blago prema van.",
      "Spuštaj teret do dubine na kojoj nema nelagode u kuku. Dubinu tražimo postupno, ne forsiramo je.",
      "Kolena prate liniju stopala, donja leđa su celo vreme priljubljena uz naslon.",
      "Guraj celim stopalom. Slobodno možeš da zaključaš kolena na vrhu pokreta, da uzmeš dah za sledeće ponavljanje. Samo nigde ne žuri."
    ]
  },
  {
    "id": "chest-press-masina",
    "naziv": "Chest press mašina",
    "grupe": [
      {
        "g": "Prsa (push)",
        "udeo": 1
      }
    ],
    "slozena": true,
    "pauza": "3 min",
    "tempo": "2 sekunde spuštanje, kontrolisano guranje",
    "zamena": "Bench press sa bučicama, samo ako je izvedba komforna. Ako ne znaš izvedbu zamenske vežbe, slobodno me pitaj pre nego što je uradiš.",
    "izvedba": [
      "Namesti sedište tako da su ti ručke u visini sredine grudi.",
      "Ravna leđa nasloni uz naslon i spusti ramena.",
      "Guraj do skoro pune ekstenzije, bez zaključavanja laktova.",
      "Spuštaj kontrolisano dok ne osetiš istezanje u grudima, ali nikada u toku radne serije nemoj da spustiš teg do kraja i skineš napetost."
    ]
  },
  {
    "id": "hip-thrust",
    "naziv": "Hip thrust (mašina ili šipka)",
    "grupe": [
      {
        "g": "Gluteus maximus",
        "udeo": 1
      }
    ],
    "slozena": true,
    "pauza": "3 min",
    "tempo": "2 sekunde spuštanje, 1 sekunda stisak na vrhu",
    "zamena": "Nema zamene, hip thrust uvek može da se radi.",
    "izvedba": [
      "Donja ivica lopatica naslonjena na klupu. Ako radiš na mašini, naslon je najčešće već pod uglom, pa se samo normalno nasloni na njega.",
      "Stopala postavi tako da su ti potkolenice pod pravim uglom u odnosu na pod u gornjoj poziciji.",
      "Guraj petama i stegni gluteus na vrhu 1 sekundu, bez preteranog izvijanja donjih leđa.",
      "Spuštaj kontrolisano, ne odbijaj teret od poda."
    ]
  },
  {
    "id": "lat-pulldown",
    "naziv": "Lat pulldown (nadhvat)",
    "grupe": [
      {
        "g": "Leda (pull)",
        "udeo": 1
      }
    ],
    "slozena": true,
    "pauza": "3 min",
    "tempo": "1-2 sekunde povlačenje, 2-3 sekunde povratak",
    "zamena": "Assisted pull up mašina. Ako ne znaš izvedbu zamenske vežbe, slobodno me pitaj pre nego što je uradiš.",
    "izvedba": [
      "OBAVEZNO koristi gurtne. Ne želimo da te stisak šake izda pre nego što leđa odrade svoj posao.",
      "Hvat nešto širi od ramena, butine fiksirane pod jastukom.",
      "Kreni pokret spuštanjem lopatica, pa tek onda povuci laktovima nadole.",
      "Šipku povuci do gornjeg dela grudi, grudi gurni prema šipci, pa vrati kontrolisano do pune ekstenzije ruku."
    ]
  },
  {
    "id": "nozna-ekstenzija",
    "naziv": "Nožna ekstenzija",
    "grupe": [
      {
        "g": "Kvadriceps",
        "udeo": 1
      }
    ],
    "slozena": false,
    "pauza": "2 min",
    "tempo": "1 sekunda gore, 2-3 sekunde dole",
    "zamena": "Sissy squat. Ako ne znaš izvedbu zamenske vežbe, slobodno me pitaj pre nego što je uradiš.",
    "izvedba": [
      "Namesti naslon tako da ti koleno bude poravnato sa osom rotacije mašine.",
      "Ispruži noge do pune ekstenzije i zadrži 1 sekundu.",
      "Spuštaj polako, bez naglog puštanja tereta.",
      "Ako se javi bol u prednjem delu kolena, smanji obim pokreta i javi mi odmah."
    ]
  },
  {
    "id": "machine-lateral-raise",
    "naziv": "Machine lateral raise (bočna glava ramena)",
    "grupe": [
      {
        "g": "Ramena, bocna glava",
        "udeo": 1
      }
    ],
    "slozena": false,
    "pauza": "2 min",
    "tempo": "1 sekunda gore, 2 sekunde dole",
    "zamena": "Prvi izbor je uvek mašina. Ako je nema ili je zauzeta, radi sa bučicama ili na kablu jednoručno. Ako ne znaš izvedbu zamenske vežbe, slobodno me pitaj pre nego što je uradiš.",
    "izvedba": [
      "Ruke blago savijene u laktovima i fiksirane u tom uglu celu seriju.",
      "Podiži ruke u stranu do visine ramena, laktovi vode pokret a ne šake.",
      "Ne diži ramena prema ušima i ne zamahuj telom da bi podigla teret.",
      "Spuštaj kontrolisano 2 sekunde, bez puštanja tereta."
    ]
  },
  {
    "id": "abdukcija-kuka-na-masini",
    "naziv": "Abdukcija kuka na mašini (naslonjena unazad)",
    "grupe": [
      {
        "g": "Gluteus medius i minimus",
        "udeo": 1
      }
    ],
    "slozena": false,
    "pauza": "2 min",
    "tempo": "1 sekunda stisak, 2 sekunde povratak",
    "zamena": "Cable abdukcija stojeći ili bočni koraci sa gumom. Ako ne znaš izvedbu zamenske vežbe, slobodno me pitaj pre nego što je uradiš.",
    "izvedba": [
      "Sedi na mašinu, ali NE uspravno. Nasloni gornja leđa na naslon i nagni se unazad.",
      "Zadnjicu pomeri napred, na samu ivicu sedišta. Taj položaj repliciraš kao da stojiš, i tako pogađamo gornji deo gluteusa.",
      "Razmakni kolena kontrolisano do kraja obima pokreta, bez zamaha i bez pomeranja trupa.",
      "Zadrži 1 sekundu u krajnjoj poziciji, pa vraćaj polako. Nikada nemoj da spustiš teg do kraja u toku radne serije."
    ]
  },
  {
    "id": "goblet-squat",
    "naziv": "Goblet squat",
    "grupe": [
      {
        "g": "Kvadriceps",
        "udeo": 1
      }
    ],
    "slozena": true,
    "pauza": "3 min",
    "tempo": "2-3 sekunde spuštanje, kontrolisano dizanje",
    "zamena": "Smith squat mašina. Šipku stavi napred na ramena, tegove pod pete isto kao kod gobleta, i pusti da ti šipka diktira putanju spuštanja. Ako ne znaš izvedbu zamenske vežbe, slobodno me pitaj pre nego što je uradiš.",
    "izvedba": [
      "Pod pete stavi male tegove od 1.25 ili 2.5 kg. To ti omogućava da ostaneš uspravna i rasterećuje kuk.",
      "Bučicu ili teg drži uz grudi, laktovi nadole, trup uspravan. Stopala u širini ramena, prsti blago prema van.",
      "KRENI SA VRLO MALOM KILAŽOM. Prve nedelje su tu da se kolena naviknu na pokret, ne da se diže teško.",
      "Spuštaj se do dubine bez nelagode u kuku i kolenu. Dubinu gradimo postupno, guraj celim stopalom."
    ]
  },
  {
    "id": "shoulder-press-masina",
    "naziv": "Shoulder press mašina",
    "grupe": [
      {
        "g": "Ramena, prednja glava",
        "udeo": 1
      }
    ],
    "slozena": true,
    "pauza": "3 min",
    "tempo": "2 sekunde spuštanje, kontrolisano guranje",
    "zamena": "Bučice shoulder press sedeći sa naslonom. Ako ne znaš izvedbu zamenske vežbe, slobodno me pitaj pre nego što je uradiš.",
    "izvedba": [
      "Namesti sedište tako da su ti ručke u visini ramena.",
      "Leđa naslonjena, stomak lagano stegnut, bez izvijanja donjih leđa.",
      "Guraj nagore do skoro pune ekstenzije, bez zaključavanja laktova.",
      "Spuštaj kontrolisano do visine ramena."
    ]
  },
  {
    "id": "rumunsko-mrtvo-dizanje",
    "naziv": "Rumunsko mrtvo dizanje (bučice)",
    "grupe": [
      {
        "g": "Gluteus maximus",
        "udeo": 1
      },
      {
        "g": "Zadnja loza",
        "udeo": 0.5
      }
    ],
    "slozena": true,
    "pauza": "3 min",
    "tempo": "3 sekunde spuštanje, 1 sekunda dizanje",
    "zamena": "Back extension sa tegom. Ako ne znaš izvedbu zamenske vežbe, slobodno me pitaj pre nego što je uradiš.",
    "izvedba": [
      "OBAVEZNO koristi gurtne. Ne želimo da te stisak šake izda pre zadnje lože.",
      "Kolena blago savijena i fiksirana u tom uglu ceo pokret. Guraj kukove unazad, bučice klize tik uz noge.",
      "Spuštaj dok osećaš istezanje u zadnjoj loži. Dovoljno je da staneš negde u visini kolena, a ako možeš malo niže, ne škodi. Leđa ostaju ravna, ne zaobljuj ih.",
      "Vrati se stiskom gluteusa, bez izvijanja leđa na vrhu."
    ]
  },
  {
    "id": "seated-row-sa-naslonom",
    "naziv": "Seated row sa naslonom za grudi",
    "grupe": [
      {
        "g": "Leda (pull)",
        "udeo": 1
      }
    ],
    "slozena": true,
    "pauza": "3 min",
    "tempo": "1-2 sekunde povlačenje, 2-3 sekunde povratak",
    "zamena": "Chest supported row sa bučicama na kosoj klupi. Ako ne znaš izvedbu zamenske vežbe, slobodno me pitaj pre nego što je uradiš.",
    "izvedba": [
      "OBAVEZNO varijanta sa naslonom za grudi, nikako bez naslona. Danas već imaš rumunsko mrtvo dizanje, pa ne želimo dodatno da opterećujemo donja leđa.",
      "OBAVEZNO koristi gurtne.",
      "Kreni povlačenjem lopatica, laktovi uz telo. Povuci do stomaka i stegni lopatice 1 sekundu.",
      "Vrati kontrolisano do pune ekstenzije ruku, trup ostaje priljubljen uz naslon."
    ]
  },
  {
    "id": "sedeca-nozna-fleksija",
    "naziv": "Sedeća nožna fleksija",
    "grupe": [
      {
        "g": "Zadnja loza",
        "udeo": 1
      }
    ],
    "slozena": false,
    "pauza": "2 min",
    "tempo": "1 sekunda kontrakcija, 2-3 sekunde povratak",
    "zamena": "Ležeći ili stojeći leg curl, koja god je mašina slobodna. Ako sedeći leg curl nema fiksator za kolena, radije uradi jednu od ove dve alternative. Ako ne znaš izvedbu zamenske vežbe, slobodno me pitaj pre nego što je uradiš.",
    "izvedba": [
      "Fiksator za kolena treba da bude tik iznad kolena. Leđa normalno nasloni uz naslon, a valjak sa sunđerom treba da stoji u visini Ahilove tetive u gornjem položaju.",
      "Savij noge do pune kontrakcije i zadrži 1 sekundu.",
      "Vrati polako i kontrolisano."
    ]
  },
  {
    "id": "listovi-na-masini",
    "naziv": "Listovi na mašini",
    "grupe": [
      {
        "g": "Listovi",
        "udeo": 1
      }
    ],
    "slozena": false,
    "pauza": "2 min",
    "tempo": "1 sekunda stisak gore, 2-3 sekunde spuštanje",
    "zamena": "Stojeća calf raise mašina ili jednonožno sa bučicom. Ako ne znaš izvedbu zamenske vežbe, slobodno me pitaj pre nego što je uradiš.",
    "izvedba": [
      "Stopala u širini kukova, prsti pravo napred.",
      "Spuštaj petu ispod nivoa platforme do punog istezanja lista.",
      "Podigni se na prste, malo više od poravnatih stopala, i zadrži 1 sekundu.",
      "Bez odskakanja i bez brzih ponavljanja. Ako osetiš nelagodu u levoj potkolenici, prekini i javi mi."
    ]
  },
  {
    "id": "jednonozni-leg-press",
    "naziv": "Jednonožni leg press",
    "grupe": [
      {
        "g": "Kvadriceps",
        "udeo": 1
      }
    ],
    "slozena": true,
    "pauza": "3 min",
    "tempo": "2-3 sekunde spuštanje, kontrolisano guranje",
    "zamena": "Bugarski čučanj, sa zadnjom nogom na klupi. Isto pravilo, ide se duboko radi istezanja gluteusa. Ako ne znaš izvedbu zamenske vežbe, slobodno me pitaj pre nego što je uradiš.",
    "izvedba": [
      "Radi jednu nogu na platformi, a drugu nogu ispruži ispod platforme, slično kao kod step upa sa kablom.",
      "Idi duboko, jer nam je cilj da se gluteus dobro istegne u donjoj poziciji.",
      "Koleno prati liniju stopala, bez uvrtanja unutra. Guraj petom.",
      "Ako osetiš nelagodu u kuku ili kolenu, smanji dubinu i javi mi odmah."
    ]
  }
];
