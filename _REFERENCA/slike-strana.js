/* ============================================================
   Renderuje svaki dizajner onako kako izgleda NA PAPIRU
   i seče ga na A4 strane kao .png, da mogu da ih pogledam.

   Radi tako što odmota pravila iz print.css (koja su inače
   unutar @media print) i pusti ih na ekran, pa slika stranu
   po stranu u tačnim A4 dimenzijama.

   Pokretanje:  node _REFERENCA/slike-strana.js [broj_strana]
   ============================================================ */

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const KOREN = path.join(__dirname, '..');
const IZLAZ = path.join(__dirname, 'slike');

/* A4 pri 96 dpi, minus margine iz @page (13mm gore/strane, 22mm dole) */
const MM = 96 / 25.4;
const SIRINA = Math.round((210 - 13 - 13) * MM);   // 696
const VISINA = Math.round((297 - 13 - 22) * MM);   // 1013 (stara vrednost, sad ~ 940)

const KANDIDATI = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  path.join(process.env.LOCALAPPDATA || '', 'BraveSoftware\\Brave-Browser\\Application\\brave.exe')
];
const BROWSER = KANDIDATI.find(p => p && fs.existsSync(p));
if (!BROWSER) { console.error('Nema Chromium browsera.'); process.exit(1); }

if (!fs.existsSync(IZLAZ)) fs.mkdirSync(IZLAZ, { recursive: true });

/* ---------- koliko strana ima gotov PDF ---------- */
function brojStrana(pdfPut) {
  if (!fs.existsSync(pdfPut)) return null;
  const buf = fs.readFileSync(pdfPut).toString('latin1');
  const m = buf.match(/\/Type\s*\/Page[^s]/g);
  return m ? m.length : null;
}

/* ---------- print.css bez @media print omotaca ---------- */
/* Odmota SVE @media print blokove, ne samo prvi - inace pravila
   dopisana u novom bloku ne bi ni bila u proveri, pa bi slika
   pokazivala nesto drugo od pravog PDF-a. */
function odmotaj(cssPut) {
  let s = fs.readFileSync(cssPut, 'utf8');
  let i;
  while ((i = s.indexOf('@media print')) !== -1) {
    const otvorena = s.indexOf('{', i);
    if (otvorena === -1) break;
    let dubina = 0, kraj = -1;
    for (let k = otvorena; k < s.length; k++) {
      if (s[k] === '{') dubina++;
      else if (s[k] === '}') { dubina--; if (dubina === 0) { kraj = k; break; } }
    }
    if (kraj === -1) break;
    s = s.slice(0, i) + s.slice(otvorena + 1, kraj) + s.slice(kraj + 1);
  }
  return s;
}

const { ucitaj } = require('./pripremi-plan.js');

function pripremi(folder, kljuc, planFajl, ime) {
  const dir = path.join(KOREN, folder);

  /* isto kao u napravi-pdf.js: plan ide kroz IO.izJson */
  const plan = ucitaj(folder).plan;
  const printCss = odmotaj(path.join(dir, 'css', 'print.css'));
  fs.writeFileSync(path.join(dir, '_proba-print.css'), printCss, 'utf8');

  let html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');

  /* print.css -> odmotana verzija koja vazi i na ekranu */
  html = html.replace('<link rel="stylesheet" href="css/print.css">',
                      '<link rel="stylesheet" href="_proba-print.css">');

  /* seme: pravi plan + secenje na strane */
  const seed =
    '<script>try{localStorage.setItem(' + JSON.stringify(kljuc) + ',' +
    JSON.stringify(plan) + ');}catch(e){}</script>\n' +
    '<style>\n' +
    '  html,body{margin:0!important;padding:0!important;background:#fff!important;}\n' +
    '  .desk{padding:0!important;margin:0!important;}\n' +
    '  #okvir{width:' + SIRINA + 'px;height:' + VISINA + 'px;overflow:hidden;position:relative;}\n' +
    '  #okvir>*{position:absolute;left:0;width:' + SIRINA + 'px;}\n' +
    '</style>\n' +
    '<script>window.addEventListener("load",function(){\n' +
    '  var p=+(location.search.match(/p=(\\d+)/)||[0,0])[1];\n' +
    '  var desk=document.querySelector(".desk");\n' +
    '  var okvir=document.createElement("div"); okvir.id="okvir";\n' +
    '  desk.parentNode.insertBefore(okvir,desk);\n' +
    '  okvir.appendChild(desk);\n' +
    '  desk.style.top=(-p*' + VISINA + ')+"px";\n' +
    '});</script>\n';

  html = html.replace('</body>', seed + '</body>');
  const put = path.join(dir, '_proba-slika.html');
  fs.writeFileSync(put, html, 'utf8');
  return put;
}

function slikaj(htmlPut, strana, pngPut) {
  const url = 'file:///' + htmlPut.replace(/\\/g, '/').replace(/ /g, '%20') + '?p=' + strana;
  execFileSync(BROWSER, [
    '--headless=new', '--disable-gpu', '--no-sandbox',
    '--hide-scrollbars',
    '--force-device-scale-factor=2',
    '--virtual-time-budget=5000',
    '--window-size=' + SIRINA + ',' + VISINA,
    '--screenshot=' + pngPut,
    url
  ], { stdio: 'pipe', timeout: 60000 });
}

const traziStrana = process.argv[2] ? +process.argv[2] : null;

const poslovi = [
  { folder: 'WORKOUTS', kljuc: 'dpx_trening_plan', plan: 'primer-plan.json', ime: 'trening' },
  { folder: 'DIETS',    kljuc: 'dpx_diet_plan',    plan: 'primer-plan.json', ime: 'ishrana' }
];

for (const p of poslovi) {
  const strana = traziStrana || brojStrana(path.join(__dirname, 'pdf', p.ime + '.pdf')) || 8;
  console.log('\n' + p.folder + ' - ' + strana + ' strana');
  let html;
  try { html = pripremi(p.folder, p.kljuc, p.plan, p.ime); }
  catch (e) { console.log('  FAIL priprema: ' + e.message); continue; }

  for (let i = 0; i < strana; i++) {
    const png = path.join(IZLAZ, p.ime + '-' + String(i + 1).padStart(2, '0') + '.png');
    try {
      slikaj(html, i, png);
      console.log('  ok   strana ' + (i + 1) + '  ->  ' +
                  Math.round(fs.statSync(png).size / 1024) + ' KB');
    } catch (e) { console.log('  FAIL strana ' + (i + 1) + ': ' + e.message.split('\n')[0]); }
  }

  try { fs.unlinkSync(html); } catch (e) {}
  try { fs.unlinkSync(path.join(KOREN, p.folder, '_proba-print.css')); } catch (e) {}
}

console.log('\nSlike su u _REFERENCA/slike/');
