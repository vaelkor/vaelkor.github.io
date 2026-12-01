/* Graphix · ui.js — petits outils d'interface partagés (stockage, toast, curseurs de paramètres) */
(function (G) {
'use strict';
var M = G.Moteur;

function $(s, r) { return (r || document).querySelector(s); }
function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
function echap(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' }[c]; }); }

var CLE = 'graphix.v1', cache = null;
var stock = {
  tout: function () {
    if (cache) return cache;
    try { cache = JSON.parse(localStorage.getItem(CLE) || '{}') || {}; } catch (e) { cache = {}; }
    return cache;
  },
  lire: function (k, def) { var t = stock.tout(); return t[k] === undefined ? def : t[k]; },
  ecrire: function (k, v) {
    stock.tout()[k] = v;
    clearTimeout(stock._t);
    stock._t = setTimeout(function () { try { localStorage.setItem(CLE, JSON.stringify(cache)); } catch (e) { /* stockage indisponible */ } }, 250);
  }
};

var tt = null;
function toast(msg) {
  var t = $('#toast');
  t.textContent = msg; t.classList.add('vu');
  clearTimeout(tt); tt = setTimeout(function () { t.classList.remove('vu'); }, 2200);
}

/* base64 « url » pour partager dans l'adresse */
function b64e(s) { return btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function b64d(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return decodeURIComponent(escape(atob(s))); }

/* lit « 2,5 » ou « -3 » ou « 1/3 » ou « pi/2 » */
function lireNombre(s) {
  s = String(s).trim();
  if (!s) return NaN;
  try { var r = M.calculer(s, { deg: false }); return r.v; } catch (e) { return NaN; }
}
function nb(x, ch) { return M.nombre(x, { chiffres: ch || 6 }); }

/* copie dans le presse-papiers (avec repli) */
function copier(txt) {
  if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(txt).then(function () { return true; }, function () { return repli(); });
  return Promise.resolve(repli());
  function repli() {
    var ta = document.createElement('textarea'); ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    var ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    ta.remove(); return ok;
  }
}

/* ===== Curseurs de paramètres (a, b, k…) avec animation aller-retour ===== */
function Curseurs(conteneur, etat, onChange) {
  this.el = conteneur; this.etat = etat; this.onChange = onChange; this.noms = [];
}
Curseurs.prototype.assurer = function (nom) {
  if (!this.etat[nom]) this.etat[nom] = { v: 1, min: -5, max: 5, joue: false, dir: 1 };
  return this.etat[nom];
};
Curseurs.prototype.maj = function (noms) {
  var self = this;
  noms = noms.slice().sort();
  noms.forEach(function (n) { self.assurer(n); });
  if (noms.join() === this.noms.join() && this.el.children.length === noms.length) { this.rafraichir(); return; }
  this.noms = noms;
  this.el.innerHTML = '';
  if (!noms.length) { this.el.innerHTML = '<p class="vide">Tape une lettre comme <b>a</b> ou <b>k</b> dans une formule (ex. a·x² + b) : un curseur apparaît ici.</p>'; return; }
  noms.forEach(function (n) {
    var p = self.etat[n];
    var d = document.createElement('div');
    d.className = 'curseur';
    d.innerHTML = '<div class="cur-l"><button class="jouer" type="button" aria-label="Animer ' + n + '"></button><label class="cur-nom"><i>' + echap(n) + '</i> =<input class="cur-v" type="text" inputmode="decimal" spellcheck="false" aria-label="Valeur de ' + n + '"></label>' +
      '<span class="cur-b"><input class="cur-min" type="text" inputmode="decimal" aria-label="Minimum"><span>à</span><input class="cur-max" type="text" inputmode="decimal" aria-label="Maximum"></span></div>' +
      '<input class="cur-r" type="range" min="0" max="1000" step="1" aria-label="Curseur ' + n + '">';
    var r = d.querySelector('.cur-r'), v = d.querySelector('.cur-v'), mi = d.querySelector('.cur-min'), ma = d.querySelector('.cur-max'), j = d.querySelector('.jouer');
    r.addEventListener('input', function () {
      var t = +r.value / 1000, val = p.min + (p.max - p.min) * t;
      var pas = Math.pow(10, Math.floor(Math.log10(Math.max(1e-9, p.max - p.min))) - 2);
      p.v = Math.round(val / pas) * pas; p.v = Number(p.v.toPrecision(12));
      p.joue = false; self.rafraichir(); self.onChange();
    });
    v.addEventListener('change', function () {
      var x = lireNombre(v.value);
      if (isFinite(x)) { p.v = x; if (x < p.min) p.min = x; if (x > p.max) p.max = x; self.onChange(); }
      self.rafraichir();
    });
    mi.addEventListener('change', function () { var x = lireNombre(mi.value); if (isFinite(x) && x < p.max) { p.min = x; if (p.v < x) p.v = x; self.onChange(); } self.rafraichir(); });
    ma.addEventListener('change', function () { var x = lireNombre(ma.value); if (isFinite(x) && x > p.min) { p.max = x; if (p.v > x) p.v = x; self.onChange(); } self.rafraichir(); });
    j.addEventListener('click', function () { p.joue = !p.joue; if (p.joue && (p.v >= p.max || p.v <= p.min)) p.dir = p.v >= p.max ? -1 : 1; self.rafraichir(); if (self.onJoue) self.onJoue(); });
    d._nom = n;
    self.el.appendChild(d);
  });
  this.rafraichir();
};
Curseurs.prototype.rafraichir = function () {
  var self = this;
  Array.prototype.forEach.call(this.el.children, function (d) {
    var p = self.etat[d._nom]; if (!p) return;
    var r = d.querySelector('.cur-r'), v = d.querySelector('.cur-v');
    if (document.activeElement !== v) v.value = nb(p.v, 4);
    var mi = d.querySelector('.cur-min'), ma = d.querySelector('.cur-max');
    if (document.activeElement !== mi) mi.value = nb(p.min, 4);
    if (document.activeElement !== ma) ma.value = nb(p.max, 4);
    r.value = String(Math.round((p.v - p.min) / (p.max - p.min) * 1000));
    r.style.setProperty('--t', ((p.v - p.min) / (p.max - p.min) * 100).toFixed(2) + '%');
    var j = d.querySelector('.jouer');
    j.classList.toggle('en-cours', !!p.joue);
    j.innerHTML = p.joue ? '<svg viewBox="0 0 24 24"><path d="M7 5h3v14H7zM14 5h3v14h-3z" fill="currentColor"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>';
  });
};
/* avance les curseurs animés ; renvoie true si quelque chose a bougé */
Curseurs.prototype.avancer = function (dt) {
  var bouge = false, self = this;
  this.noms.forEach(function (n) {
    var p = self.etat[n];
    if (!p || !p.joue) return;
    var vit = (p.max - p.min) / 4;
    p.v += p.dir * vit * dt;
    if (p.v >= p.max) { p.v = p.max; p.dir = -1; }
    if (p.v <= p.min) { p.v = p.min; p.dir = 1; }
    bouge = true;
  });
  if (bouge) this.rafraichir();
  return bouge;
};
Curseurs.prototype.valeurs = function () { var o = {}, self = this; this.noms.forEach(function (n) { o[n] = self.etat[n].v; }); return o; };
Curseurs.prototype.anime = function () { var self = this; return this.noms.some(function (n) { return self.etat[n] && self.etat[n].joue; }); };

/* barre de symboles : insère dans le dernier champ actif */
function barreSymboles(barre, cible) {
  barre.addEventListener('pointerdown', function (e) { if (e.target.closest('button')) e.preventDefault(); });
  barre.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var inp = cible(); if (!inp) return;
    inserer(inp, b.dataset.ins);
  });
}
function inserer(inp, texte) {
  var s = inp.selectionStart == null ? inp.value.length : inp.selectionStart, f = inp.selectionEnd == null ? s : inp.selectionEnd;
  var curs = texte.indexOf('§'); texte = texte.replace('§', '');
  inp.value = inp.value.slice(0, s) + texte + inp.value.slice(f);
  var pos = s + (curs >= 0 ? curs : texte.length);
  try { inp.setSelectionRange(pos, pos); } catch (e) { /* type sans sélection */ }
  inp.dispatchEvent(new Event('input', { bubbles: true }));
  if (!matchMedia('(pointer: coarse)').matches) inp.focus();
}

G.UI = { $: $, $$: $$, echap: echap, stock: stock, toast: toast, b64e: b64e, b64d: b64d, lireNombre: lireNombre, nb: nb, copier: copier, Curseurs: Curseurs, barreSymboles: barreSymboles, inserer: inserer };
})(window);
