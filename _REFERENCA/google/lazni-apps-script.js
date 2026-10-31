/* ============================================================
   Lazna (mock) implementacija Google Apps Script servisa koje
   Kod.gs koristi - SpreadsheetApp, DriveApp, HtmlService.

   Cilj: moci stvarno IZVRSITI Kod.gs u Node-u i proveriti da ne
   puca i da pravi ono sto treba, bez pristupa pravom Google
   nalogu. Ne simulira Google Sheets u potpunosti - samo onoliko
   koliko Kod.gs stvarno poziva.
   ============================================================ */

function napraviLazniAppsScript() {

  function LazniOpseg(sheet, r, c, nr, nc) {
    this.sheet = sheet; this.r = r; this.c = c;
    this.nr = nr || 1; this.nc = nc || 1;
  }
  LazniOpseg.prototype._celije = function () {
    var niz = [];
    for (var i = 0; i < this.nr; i++) {
      for (var j = 0; j < this.nc; j++) niz.push(this.sheet._celija(this.r + i, this.c + j));
    }
    return niz;
  };
  LazniOpseg.prototype.setValue = function (v) { this.sheet._celija(this.r, this.c).value = v; return this; };
  LazniOpseg.prototype.getValue = function () { return this.sheet._celija(this.r, this.c).value; };
  LazniOpseg.prototype.setValues = function (vals) {
    for (var i = 0; i < vals.length; i++) {
      for (var j = 0; j < vals[i].length; j++) this.sheet._celija(this.r + i, this.c + j).value = vals[i][j];
    }
    return this;
  };
  LazniOpseg.prototype.getValues = function () {
    var out = [];
    for (var i = 0; i < this.nr; i++) {
      var red = [];
      for (var j = 0; j < this.nc; j++) red.push(this.sheet._celija(this.r + i, this.c + j).value);
      out.push(red);
    }
    return out;
  };
  LazniOpseg.prototype.setFormula = function (f) { this.sheet._celija(this.r, this.c).formula = f; return this; };
  LazniOpseg.prototype.getFormula = function () { return this.sheet._celija(this.r, this.c).formula || ''; };
  ['setBackground', 'setFontColor', 'setFontWeight', 'setFontStyle', 'setFontFamily',
   'setFontSize', 'setHorizontalAlignment', 'setNumberFormat'].forEach(function (ime) {
    var kljuc = ime.replace('set', '').replace(/^./, function (c) { return c.toLowerCase(); });
    LazniOpseg.prototype[ime] = function (v) {
      this._celije().forEach(function (cel) { cel[kljuc] = v; });
      return this;
    };
  });
  LazniOpseg.prototype.setVerticalAlignment = function () { return this; };
  LazniOpseg.prototype.setWrap = function (v) { this._celije().forEach(function (cel) { cel.wrap = (v !== false); }); return this; };
  LazniOpseg.prototype.setBorder = function () { return this; };
  LazniOpseg.prototype.merge = function () {
    /* pravi Google odbija spajanje preko ivice zamrznutih kolona/redova:
       "You can't merge frozen and non-frozen columns together" */
    var zk = this.sheet._zamrzKol, zr = this.sheet._zamrzRed;
    if (zk && this.c <= zk && this.c + this.nc - 1 > zk)
      throw new Error("You can't merge frozen and non-frozen columns together.");
    if (zr && this.r <= zr && this.r + this.nr - 1 > zr)
      throw new Error("You can't merge frozen and non-frozen rows together.");
    this.sheet._celija(this.r, this.c).spojeno = { nr: this.nr, nc: this.nc };
    return this;
  };
  LazniOpseg.prototype.insertCheckboxes = function () {
    /* Pravi Sheets ne garantuje da ce postojeci sadrzaj celije
       (npr. prazan string iz masovnog setValues) automatski postati
       FALSE - zato ovaj mock namerno NE dira vrednost, isto kao ni
       stvarni API. Kod.gs mora eksplicitno da pozove setValue(false)
       posle ovoga ako zeli garantovano pocetno stanje. */
    this._celije().forEach(function (cel) { cel.checkbox = true; });
    return this;
  };
  LazniOpseg.prototype.setDataValidation = function (pravilo) {
    this._celije().forEach(function (cel) { cel.validation = pravilo; });
    return this;
  };

  function LazniList(ime) {
    this.ime = ime; this._mreza = {}; this._sirine = {}; this._visine = {}; this._grafikoni = [];
  }
  LazniList.prototype.getName = function () { return this.ime; };
  LazniList.prototype._celija = function (r, c) {
    var k = r + ',' + c;
    if (!this._mreza[k]) this._mreza[k] = {};
    return this._mreza[k];
  };
  LazniList.prototype.getRange = function (r, c, nr, nc) { return new LazniOpseg(this, r, c, nr, nc); };
  LazniList.prototype.setColumnWidth = function (c, w) { this._sirine[c] = w; return this; };
  LazniList.prototype.setRowHeight = function (r, h) { this._visine[r] = h; return this; };
  LazniList.prototype.setFrozenRows = function (n) { this._zamrzRed = n; return this; };
  LazniList.prototype.setFrozenColumns = function (n) { this._zamrzKol = n; return this; };
  LazniList.prototype.setHiddenGridlines = function () { return this; };
  LazniList.prototype.setConditionalFormatRules = function (arr) { this._pravila = arr; return this; };
  LazniList.prototype.clearConditionalFormatRules = function () { this._pravila = []; return this; };
  LazniList.prototype.clear = function () { this._mreza = {}; return this; };
  LazniList.prototype.hideSheet = function () { this._skriven = true; return this; };
  LazniList.prototype.hideColumns = function (kol) { (this._skriveneKolone = this._skriveneKolone || []).push(kol); return this; };
  LazniList.prototype.getLastRow = function () {
    var max = 0;
    var mreza = this._mreza;
    Object.keys(mreza).forEach(function (k) {
      var cel = mreza[k];
      if (cel.value !== undefined || cel.formula !== undefined) {
        var r = parseInt(k.split(',')[0], 10);
        if (r > max) max = r;
      }
    });
    return max;
  };
  LazniList.prototype.protect = function () {
    return {
      setDescription: function () { return this; },
      setUnprotectedRanges: function () { return this; },
      setWarningOnly: function () { return this; }
    };
  };
  LazniList.prototype.getMaxRows = function () { return 1000; };
  LazniList.prototype.getMaxColumns = function () { return 26; };
  LazniList.prototype.newChart = function () {
    var b = {
      _opcije: {}, _range: [],
      asLineChart: function () { this._tip = 'line'; return this; },
      asColumnChart: function () { this._tip = 'column'; return this; },
      addRange: function (r) { this._range.push(r); return this; },
      setNumHeaders: function () { return this; },
      setOption: function (k, v) { this._opcije[k] = v; return this; },
      setTransposeRowsAndColumns: function () { return this; },
      setPosition: function () { return this; },
      build: function () { return this; }
    };
    return b;
  };
  LazniList.prototype.insertChart = function (c) { this._grafikoni.push(c); return this; };
  /* svaka celija koja ima .value, obrise se pri deleteSheet - nije nam bitno */

  function LazniTabela(ime) {
    this.ime = ime;
    this._id = 'id-' + Math.random().toString(36).slice(2);
    this._listovi = {};
    this._redosled = [];
  }
  LazniTabela.prototype.getId = function () { return this._id; };
  LazniTabela.prototype.getUrl = function () { return 'https://docs.google.com/spreadsheets/d/' + this._id; };
  LazniTabela.prototype.getSheetByName = function (n) { return this._listovi[n] || null; };
  LazniTabela.prototype.insertSheet = function (n, idx) {
    var l = new LazniList(n);
    this._listovi[n] = l;
    if (typeof idx === 'number') this._redosled.splice(idx, 0, n); else this._redosled.push(n);
    return l;
  };
  LazniTabela.prototype.getSheets = function () {
    var self = this;
    return this._redosled.map(function (n) { return self._listovi[n]; });
  };
  LazniTabela.prototype.deleteSheet = function (l) {
    delete this._listovi[l.ime];
    this._redosled = this._redosled.filter(function (n) { return n !== l.ime; });
  };
  LazniTabela.prototype.setActiveSheet = function () { return this; };

  function LazniFolder(ime) { this.ime = ime; this._podfolderi = {}; this._fajlovi = {}; }
  LazniFolder.prototype.getFoldersByName = function (ime) {
    var f = this._podfolderi[ime], vraceno = false;
    return { hasNext: function () { return !vraceno && !!f; }, next: function () { vraceno = true; return f; } };
  };
  LazniFolder.prototype.createFolder = function (ime) {
    var f = new LazniFolder(ime);
    this._podfolderi[ime] = f;
    return f;
  };
  LazniFolder.prototype.getFilesByName = function (ime) {
    var f = this._fajlovi[ime], vraceno = false;
    return { hasNext: function () { return !vraceno && !!f; }, next: function () { vraceno = true; return f; } };
  };
  LazniFolder.prototype.addFile = function (f) { this._fajlovi[f._tabela.ime] = f; };
  LazniFolder.prototype.removeFile = function () {};
  LazniFolder.prototype.getUrl = function () { return 'https://drive.google.com/drive/folders/' + this.ime; };

  function LazniFajl(tabela) { this._tabela = tabela; }
  LazniFajl.prototype.getUrl = function () { return this._tabela.getUrl(); };
  LazniFajl.prototype.setSharing = function () { return this; };

  var koren = new LazniFolder('Moj disk');
  var tabeleZaId = {};

  var DriveApp = {
    getRootFolder: function () { return koren; },
    getFileById: function (id) { return tabeleZaId[id]; },
    Access: { ANYONE_WITH_LINK: 'ANYONE_WITH_LINK' },
    Permission: { EDIT: 'EDIT' }
  };

  var SpreadsheetApp = {
    create: function (ime) {
      var t = new LazniTabela(ime);
      var f = new LazniFajl(t);
      tabeleZaId[t.getId()] = f;
      return t;
    },
    open: function (fajl) { return fajl._tabela; },
    newConditionalFormatRule: function () {
      var pravilo = { rasponi: [] };
      return {
        whenTextContains: function (t) { pravilo.tekst = t; return this; },
        whenFormulaSatisfied: function (f) { pravilo.formula = f; return this; },
        setBackground: function (c) { pravilo.pozadina = c; return this; },
        setFontColor: function (c) { pravilo.boja = c; return this; },
        setBold: function (b) { pravilo.podebljano = b; return this; },
        setRanges: function (r) { pravilo.rasponi = r; return this; },
        build: function () { return pravilo; }
      };
    },
    BorderStyle: { SOLID: 'SOLID', SOLID_MEDIUM: 'SOLID_MEDIUM', SOLID_THICK: 'SOLID_THICK' },
    newDataValidation: function () {
      return {
        _opseg: null,
        requireValueInRange: function (opseg, prikaziDropdown) {
          this._opseg = opseg; this._dropdown = prikaziDropdown; return this;
        },
        setAllowInvalid: function (b) { this._dozvoliNevazece = b; return this; },
        build: function () { return this; }
      };
    }
  };

  var HtmlService = {
    createHtmlOutput: function (html) { return { getContent: function () { return html; } }; }
  };

  return { DriveApp: DriveApp, SpreadsheetApp: SpreadsheetApp, HtmlService: HtmlService, koren: koren };
}

module.exports = { napraviLazniAppsScript: napraviLazniAppsScript };
