/* ============================================================
   Pravi PDF od oba dizajnera, sa pravim planom unutra,
   da bih mogao da proverim kako ispis stvarno izgleda.

   Pokretanje:  node _REFERENCA/napravi-pdf.js
   ============================================================ */

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const KOREN = path.join(__dirname, '..');
const IZLAZ = path.join(__dirname, 'pdf');

/* nadji Chromium browser koji postoji na ovoj masini */
const KANDIDATI = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  path.join(process.env.LOCALAPPDATA || '', 'BraveSoftware\\Brave-Browser\\Application\\brave.exe')
];
const BROWSER = KANDIDATI.find(p => p && fs.existsSync(p));
if (!BROWSER) { console.error('Nije nadjen nijedan Chromium browser.'); process.exit(1); }
console.log('Browser: ' + BROWSER + '\n');

if (!fs.existsSync(IZLAZ)) fs.mkdirSync(IZLAZ, { recursive: true });

/* ------------------------------------------------------------
   Napravi privremeni .html koji je isti kao index.html,
   samo sto pre main.js ubaci pravi plan u localStorage.
   ------------------------------------------------------------ */
const { ucitaj } = require('./pripremi-plan.js');

function pripremi(folder, kljuc, planFajl, ime) {
  const dir = path.join(KOREN, folder);
  const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');

  /* plan mora da prodje kroz IO.izJson, isto kao dugme "Uvoz" -
     inace nema foodId/grupa i makroi u PDF-u ispadnu 0 */
  const plan = ucitaj(folder).plan;

  const seed =
    '<script>try{localStorage.setItem(' + JSON.stringify(kljuc) + ',' +
    JSON.stringify(plan) + ');}catch(e){}</script>\n';

  const izmenjen = html.replace('<script src="js/main.js"></script>',
                                seed + '<script src="js/main.js"></script>');
  if (izmenjen === html) throw new Error(folder + ': nisam nasao main.js tag');

  const put = path.join(dir, '_proba-' + ime + '.html');
  fs.writeFileSync(put, izmenjen, 'utf8');
  return put;
}

function uPdf(htmlPut, pdfPut) {
  try { fs.unlinkSync(pdfPut); } catch (e) {}
  const url = 'file:///' + htmlPut.replace(/\\/g, '/').replace(/ /g, '%20');
  execFileSync(BROWSER, [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--user-data-dir=' + path.join(require('os').tmpdir(), 'dpx-pdf-' + Date.now()),
    '--disk-cache-size=1',
    '--no-pdf-header-footer',
    '--print-to-pdf-no-header',
    '--virtual-time-budget=6000',
    '--run-all-compositor-stages-before-draw',
    '--print-to-pdf=' + pdfPut,
    url
  ], { stdio: 'pipe', timeout: 90000 });
  for (let i = 0; i < 40; i++) { if (fs.existsSync(pdfPut) && Date.now() - fs.statSync(pdfPut).mtimeMs < 60000) return; Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 500); }
  throw new Error('PDF nije napisan (stari fajl)');
}

const poslovi = [
  { folder: 'WORKOUTS', kljuc: 'dpx_trening_plan', plan: 'primer-plan.json', ime: 'trening' },
  { folder: 'DIETS',    kljuc: 'dpx_diet_plan',    plan: 'primer-plan.json', ime: 'ishrana' }
];

const privremeni = [];
let pao = 0;

for (const p of poslovi) {
  const pdf = path.join(IZLAZ, p.ime + '.pdf');
  try {
    const h = pripremi(p.folder, p.kljuc, p.plan, p.ime);
    privremeni.push(h);
    uPdf(h, pdf);
    const kb = Math.round(fs.statSync(pdf).size / 1024);
    console.log('  ok   ' + p.folder + '  ->  _REFERENCA/pdf/' + p.ime + '.pdf  (' + kb + ' KB)');
  } catch (e) {
    pao++;
    console.log('  FAIL ' + p.folder + '  ->  ' + e.message.split('\n')[0]);
  }
}

/* pocisti privremene html fajlove */
privremeni.forEach(f => { try { fs.unlinkSync(f); } catch (e) {} });

console.log('\n' + (pao ? pao + ' palo' : 'Oba PDF-a napravljena'));
process.exit(pao ? 1 : 0);
