/* Routine King - Android most.
   Ubacuje ga aplikacija na pocetak <head> svakog dizajnera, PRE njihovog
   koda. Dizajneri ostaju nepromenjeni; ovde se samo preusmere tri stvari
   koje WebView sam ne ume: stampa (PDF), preuzimanje fajla i povratak
   na pocetni ekran. */
(function () {
  var A = window.RKAndroid;
  if (!A) return;

  /* ---- PDF: window.print() -> Android dijalog za stampu (Sacuvaj kao PDF).
     Kad se dijalog zatvori, aplikacija posalje 'afterprint', pa stampa
     po delovima (Uvod / Treninzi / jedan trening) vrati sakrivene delove
     tek POSLE pravljenja PDF-a - isto kao na racunaru. */
  window.print = function () {
    try { window.dispatchEvent(new Event('beforeprint')); } catch (e) {}
    A.print(document.title || 'Routine King');
  };

  /* ---- Izvoz JSON: dizajneri prave <a download href="blob:..."> i kliknu.
     WebView to ne preuzima, pa sadrzaj procitamo i predamo aplikaciji. */
  function predaj(a) {
    var ime = a.getAttribute('download') || 'fajl.json';
    var tip = 'application/json';
    fetch(a.href)
      .then(function (r) { tip = (r.headers.get('content-type') || tip).split(';')[0]; return r.text(); })
      .then(function (t) { A.saveFile(ime, t, tip); })
      .catch(function (e) { alert('Izvoz nije uspeo: ' + e); });
  }
  function jePreuzimanje(a) {
    return a && a.hasAttribute && a.hasAttribute('download') && /^(blob:|data:)/.test(a.href || '');
  }
  var klik = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    if (jePreuzimanje(this)) { predaj(this); return; }
    return klik.apply(this, arguments);
  };
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[download]') : null;
    if (jePreuzimanje(a)) { e.preventDefault(); predaj(a); }
  }, true);

  /* ---- Dugme za povratak na pocetni ekran (izbor trening / ishrana) */
  document.addEventListener('DOMContentLoaded', function () {
    var tb = document.querySelector('.toolbar');
    if (!tb) return;
    var b = document.createElement('a');
    b.className = 'btn ghost rk-home';
    b.href = '/index.html';
    b.title = 'Početni ekran';
    b.textContent = '⌂';
    tb.insertBefore(b, tb.firstChild);
  });

  /* Back dugme telefona: prvo zatvori otvoren prozor (modal) dizajnera */
  window.__rkZatvoriModal = function () {
    var m = document.getElementById('modalBg');
    if (m && !m.hidden) {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      return !!m.hidden || 'pokusano';
    }
    return false;
  };
})();
