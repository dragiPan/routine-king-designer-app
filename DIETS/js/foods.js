/* ============================================================
   BAZA NAMIRNICA  -  vrednosti su na 100 g (sirova mera)
   `kom` = koliko grama ima jedan komad (za jaja, banane...)

   SLOBODNO DODAJ SVOJE: samo dopisi red u listu ispod.
   Aplikacija automatski racuna makroe kad izaberes namirnicu.

   `sin` = sinonimi. Kako god ti (ili tvoj bot) napises namirnicu,
   dopisi taj oblik u `sin` i uvoz ce je ubuduce prepoznati.
   ============================================================ */

window.FOODS = [

  /* ---------- MESO, RIBA, JAJA ---------- */
  { id:'pil-grudi',   naziv:'Piletina, belo meso (grudi), sirovo', grupa:'Meso i riba', p:23,   m:1.5, uh:0,
    sin:['pileci file','pileci filet','pilece grudi','pileca prsa','piletina file','pileci file (usitnjen)'] },
  { id:'pil-batak',   naziv:'Piletina, batak bez kože, sirovo',    grupa:'Meso i riba', p:20,   m:5,   uh:0,
    sin:['pileci batak','pileci bataci'] },
  { id:'curetina',    naziv:'Ćuretina, grudi, sirovo',             grupa:'Meso i riba', p:24,   m:1.5, uh:0,
    sin:['cureci file','cureca prsa'] },
  { id:'junetina10',  naziv:'Junetina mlevena 10% m.m., sirovo',   grupa:'Meso i riba', p:20,   m:10,  uh:0,
    sin:['mleveno junece meso','junece mleveno'] },
  { id:'svinj-but',   naziv:'Svinjski but, sirovo',                grupa:'Meso i riba', p:21,   m:6,   uh:0 },
  { id:'losos',       naziv:'Losos, sirov',                        grupa:'Meso i riba', p:20,   m:13,  uh:0,
    sin:['losos file','file lososa'] },
  { id:'tuna-sok',    naziv:'Tuna u sopstvenom soku, oceđena',    grupa:'Meso i riba', p:25,   m:1,   uh:0,
    sin:['tuna','tuna iz konzerve'] },
  { id:'oslic',       naziv:'Oslić / bela riba, sirovo',           grupa:'Meso i riba', p:17,   m:1,   uh:0 },
  { id:'jaje',        naziv:'Cela jaja (sa žumancetom)',           grupa:'Meso i riba', p:12.6, m:9.5, uh:0.7, kom:55 },
  { id:'belance',     naziv:'Belance',                             grupa:'Meso i riba', p:11,   m:0.2, uh:0.7, kom:33 },

  /* ---------- MLECNI PROIZVODI ---------- */
  { id:'gj0',         naziv:'Grčki jogurt 0% m.m.',                grupa:'Mlečni',  p:10,  m:0.4, uh:3.6 },
  { id:'gj5',         naziv:'Grčki jogurt 5% m.m.',                grupa:'Mlečni',  p:8.5, m:5,   uh:4 },
  { id:'skyr',        naziv:'Skyr',                                grupa:'Mlečni',  p:11,  m:0.2, uh:4 },
  { id:'jogurt28',    naziv:'Jogurt 2.8% m.m.',                    grupa:'Mlečni',  p:3.3, m:2.8, uh:4.7 },
  { id:'mleko28',     naziv:'Mleko 2.8% m.m.',                     grupa:'Mlečni',  p:3.3, m:2.8, uh:4.7 },
  { id:'mleko32',     naziv:'Mleko 3.2% m.m.',                     grupa:'Mlečni',  p:3.2, m:3.2, uh:4.5,
    sin:['mleko 3,2% m.m.','punomasno mleko 3.2%'] },
  { id:'cottage',     naziv:'Cottage sir (4-5% m.m.)',             grupa:'Mlečni',  p:11,  m:4.3, uh:3.4 },
  { id:'gauda',       naziv:'Sir gauda, pun-masni',                grupa:'Mlečni',  p:25,  m:27,  uh:1.3 },
  { id:'mocarela',    naziv:'Mocarela',                            grupa:'Mlečni',  p:22,  m:22,  uh:2.2 },
  { id:'beli-sir',    naziv:'Beli sir / feta',                     grupa:'Mlečni',  p:14,  m:21,  uh:4 },
  { id:'whey',        naziv:'Whey protein u prahu',                grupa:'Mlečni',  p:80,  m:6,   uh:8 },

  /* ---------- UGLJENI HIDRATI ---------- */
  { id:'pirinac-suv', naziv:'Pirinač beli, suv',                   grupa:'Ugljeni hidrati', p:7,  m:0.7, uh:78,
    sin:['pirinac','riza','riza suva','pirinac suv','basmati'] },
  { id:'pirinac-kuv', naziv:'Pirinač beli, kuvan',                 grupa:'Ugljeni hidrati', p:2.4,m:0.2, uh:28,
    sin:['riza kuvana'] },
  { id:'ovas',        naziv:'Ovsene pahuljice, suve',              grupa:'Ugljeni hidrati', p:13, m:7,   uh:60,
    sin:['ovas','ovsene pahuljice','zobene pahuljice'] },
  { id:'krompir',     naziv:'Krompir beli, oljušten, sirov',       grupa:'Ugljeni hidrati', p:2,  m:0.3, uh:17,
    sin:['krompir','beli krompir'] },
  { id:'batat',       naziv:'Slatki krompir (batat), sirov',       grupa:'Ugljeni hidrati', p:1.6,m:0.1, uh:20,
    sin:['batat','slatki krompir'] },
  { id:'testenina',   naziv:'Testenina, suva',                     grupa:'Ugljeni hidrati', p:12, m:1.5, uh:71 },
  { id:'heljda',      naziv:'Heljda, suva',                        grupa:'Ugljeni hidrati', p:13, m:3.4, uh:72 },
  { id:'kuskus',      naziv:'Kus-kus, suv',                        grupa:'Ugljeni hidrati', p:12, m:0.6, uh:72 },
  { id:'hleb-int',    naziv:'Hleb integralni',                     grupa:'Ugljeni hidrati', p:9,  m:3.5, uh:43 },
  { id:'tortilja',    naziv:'Tortilja (pšenična)',                 grupa:'Ugljeni hidrati', p:8,  m:7,   uh:50 },
  { id:'granola',     naziv:'Granola',                             grupa:'Ugljeni hidrati', p:10, m:15,  uh:60 },
  { id:'kukuruz',     naziv:'Kukuruz šećerac',                     grupa:'Ugljeni hidrati', p:3.3,m:1.2, uh:19 },
  { id:'med',         naziv:'Med',                                 grupa:'Ugljeni hidrati', p:0.3,m:0,   uh:82 },

  /* ---------- POVRCE (Povrće) ---------- */
  { id:'brokoli',     naziv:'Brokoli',                             grupa:'Povrće', p:2.8, m:0.4, uh:7 },
  { id:'karfiol',     naziv:'Karfiol',                             grupa:'Povrće', p:1.9, m:0.3, uh:5 },
  { id:'tikvice',     naziv:'Tikvice',                             grupa:'Povrće', p:1.2, m:0.3, uh:3.1 },
  { id:'paradajz',    naziv:'Paradajz',                            grupa:'Povrće', p:0.9, m:0.2, uh:3.9 },
  { id:'paprika',     naziv:'Paprika (babura)',                    grupa:'Povrće', p:1,   m:0.3, uh:6 },
  { id:'krastavac',   naziv:'Krastavac',                           grupa:'Povrće', p:0.7, m:0.1, uh:3.6 },
  { id:'spanac',      naziv:'Spanać',                              grupa:'Povrće', p:2.9, m:0.4, uh:3.6 },
  { id:'mahune',      naziv:'Mahune',                              grupa:'Povrće', p:1.8, m:0.1, uh:7,
    sin:['boranija'] },
  { id:'sargarepa',   naziv:'Šargarepa',                           grupa:'Povrće', p:0.9, m:0.2, uh:10 },
  { id:'luk',         naziv:'Crni luk',                            grupa:'Povrće', p:1.1, m:0.1, uh:9,
    sin:['luk','crni luk'] },
  { id:'luk-crveni',  naziv:'Crveni luk',                          grupa:'Povrće', p:1.1, m:0.1, uh:9,
    sin:['crveni luk','ljubicasti luk'] },
  { id:'beli-luk',    naziv:'Beli luk',                            grupa:'Povrće', p:6.4, m:0.5, uh:33, kom:3 },
  { id:'salata',      naziv:'Zelena salata',                       grupa:'Povrće', p:1.4, m:0.2, uh:2.9 },

  /* ---------- VOCE (Voće) ---------- */
  { id:'banana',      naziv:'Banana',                              grupa:'Voće', p:1.1, m:0.3, uh:23, kom:120 },
  { id:'jabuka',      naziv:'Jabuka',                              grupa:'Voće', p:0.3, m:0.2, uh:14, kom:180 },
  { id:'jagode',      naziv:'Jagode',                              grupa:'Voće', p:0.7, m:0.3, uh:7.7 },
  { id:'borovnice',   naziv:'Borovnice',                           grupa:'Voće', p:0.7, m:0.3, uh:14 },
  { id:'maline',      naziv:'Maline',                              grupa:'Voće', p:1.2, m:0.7, uh:12 },
  { id:'bobicasto',   naziv:'Bobičasto voće (mix)',                grupa:'Voće', p:0.8, m:0.4, uh:10 },
  { id:'breskva',     naziv:'Breskva',                             grupa:'Voće', p:0.9, m:0.3, uh:10, kom:150 },
  { id:'narandza',    naziv:'Narandža',                            grupa:'Voće', p:0.9, m:0.1, uh:12, kom:180 },

  /* ---------- MASTI I ORASASTI ---------- */
  { id:'maslinovo',   naziv:'Maslinovo ulje',                      grupa:'Masti', p:0,  m:100, uh:0 },
  { id:'suncokretovo',naziv:'Suncokretovo ulje',                   grupa:'Masti', p:0,  m:100, uh:0 },
  { id:'susamovo',    naziv:'Susamovo ulje',                       grupa:'Masti', p:0,  m:100, uh:0,
    sin:['sesamovo ulje'] },
  { id:'puter-kik',   naziv:'Puter od kikirikija',                 grupa:'Masti', p:25, m:50,  uh:20 },
  { id:'badem',       naziv:'Badem',                               grupa:'Masti', p:21, m:50,  uh:22 },
  { id:'orasi',       naziv:'Orasi',                               grupa:'Masti', p:15, m:65,  uh:14 },
  { id:'avokado',     naziv:'Avokado',                             grupa:'Masti', p:2,  m:15,  uh:9 },
  { id:'suncokret',   naziv:'Semenke suncokreta',                  grupa:'Masti', p:21, m:51,  uh:20 },

  /* ---------- ZACINI I NULA-KALORIJSKO ---------- */
  { id:'zacini',      naziv:'So, biber, začini',                   grupa:'Ostalo', p:0, m:0, uh:0,
    sin:['so','biber','zacini','so i biber','vlasac','cimet','vanila','cimet, vanila','peršun','origano'] },
  { id:'spray',       naziv:'Cooking spray',                       grupa:'Ostalo', p:0, m:0, uh:0 },
  { id:'stevia',      naziv:'Stevia / eritritol',                  grupa:'Ostalo', p:0, m:0, uh:0,
    sin:['stevia','eritritol','zaslađivac','vestacki zasladjivac'] },
  { id:'guma',        naziv:'Guar / ksantan guma',                 grupa:'Ostalo', p:0, m:0, uh:0,
    sin:['guar guma','ksantan guma','guar ili ksantan guma','ksantan'] },
  { id:'dumbir',      naziv:'Đumbir, svež',                        grupa:'Ostalo', p:1.8, m:0.8, uh:18,
    sin:['dumbir','dumbir svez rendan','mleveni dumbir'] },
  { id:'prasak-pec',  naziv:'Prašak za pecivo',                    grupa:'Ostalo', p:0, m:0, uh:28,
    sin:['prasak za pecivo','baking powder'] },
  { id:'soja-sos',    naziv:'Soja sos',                            grupa:'Ostalo', p:8, m:0, uh:5 },
  { id:'teriyaki',    naziv:'Teriyaki sos (kupovni)',              grupa:'Ostalo', p:3, m:0, uh:16,
    sin:['teriyaki sos','terijaki sos','teriyaki'] },
  { id:'kecap-light', naziv:'Kecap light',                         grupa:'Ostalo', p:1, m:0, uh:10 },
  { id:'sok-pomor',   naziv:'Sok od pomorandže, ceđen',           grupa:'Voće', p:0.7, m:0.2, uh:10,
    sin:['sok od pomorandze','sok od narandze','ceđeni sok od pomorandze'] }

];
