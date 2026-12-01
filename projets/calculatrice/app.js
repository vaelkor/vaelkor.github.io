/* Graphix · app.js — onglets, calculatrice, équations, partage, démo, PWA */
(function (G) {
'use strict';
var M = G.Moteur, UI = G.UI, $ = UI.$, $$ = UI.$$;
var params = new URLSearchParams(location.search);
var tactile = matchMedia('(pointer: coarse)').matches;

/* ======================= Calculatrice ======================= */
var TOUCHES = [
  [['2nde', 'snd', 'f2'], ['DEG', 'deg', 'f2'], ['π', 'π'], ['e', 'e'], ['ans', 'ans', 'f2']],
  [['sin', 'sin(', 'fn', 'sin⁻¹', 'asin('], ['cos', 'cos(', 'fn', 'cos⁻¹', 'acos('], ['tan', 'tan(', 'fn', 'tan⁻¹', 'atan('], ['ln', 'ln(', 'fn', 'eˣ', 'e^('], ['log', 'log(', 'fn', '10ˣ', '10^(']],
  [['x²', '²', 'fn', 'x³', '³'], ['xʸ', '^', 'fn', 'ʸ√x', 'racine(§;)'], ['√', '√(', 'fn', '∛', '∛('], ['(', '(', 'fn'], [')', ')', 'fn']],
  [['|x|', 'abs(', 'fn', 'pgcd', 'pgcd('], ['n!', '!', 'fn', 'ent', 'ent('], ['%', '%', 'fn', 'mod', 'mod('], ['×10ⁿ', '×10^', 'fn', ';', ';'], ['S⇔D', 'sd', 'f2']],
  [['7', '7', 'ch'], ['8', '8', 'ch'], ['9', '9', 'ch'], ['⌫', 'del', 'del'], ['AC', 'ac', 'ac']],
  [['4', '4', 'ch'], ['5', '5', 'ch'], ['6', '6', 'ch'], ['×', '×', 'op'], ['÷', '÷', 'op']],
  [['1', '1', 'ch'], ['2', '2', 'ch'], ['3', '3', 'ch'], ['+', '+', 'op'], ['−', '−', 'op']],
  [['0', '0', 'ch zero'], [',', ',', 'ch'], ['=', 'eq', 'egal']]
];
function Calc() {
  var self = this;
  this.inp = $('#saisie'); this.apercu = $('#apercu'); this.histo = $('#historique');
  this.deg = UI.stock.lire('deg', true); this.snd = false;
  this.hist = UI.stock.lire('hist', []);
  this.ans = null;
  var sa = UI.stock.lire('ans', null);
  if (sa) try { this.ans = M.calculer(sa, { deg: this.deg }); } catch (e) { this.ans = null; }
  this.posHist = -1;
  /* clavier */
  var cl = $('#clavier');
  TOUCHES.forEach(function (rang) {
    rang.forEach(function (t) {
      var b = document.createElement('button'); b.type = 'button';
      b.className = 'tc ' + (t[2] || '').split(' ').map(function (c) { return c ? 'tc-' + c : ''; }).join(' ');
      b.dataset.k = t[1]; b.dataset.l = t[0];
      if (t[3]) { b.dataset.k2 = t[4]; b.dataset.l2 = t[3]; }
      b.innerHTML = '<span class="tc-p">' + t[0] + '</span>' + (t[3] ? '<span class="tc-s">' + t[3] + '</span>' : '');
      cl.appendChild(b);
    });
  });
  cl.addEventListener('pointerdown', function (e) { if (e.target.closest('button')) e.preventDefault(); });
  cl.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { self.touche(b); if (navigator.vibrate && tactile) navigator.vibrate(6); } });
  if (tactile) this.inp.setAttribute('inputmode', 'none');
  $('#clavier-sys').addEventListener('click', function () {
    var none = self.inp.getAttribute('inputmode') === 'none';
    self.inp.setAttribute('inputmode', none ? 'text' : 'none');
    self.inp.blur(); setTimeout(function () { self.inp.focus(); }, 30);
    UI.toast(none ? 'Clavier du téléphone activé' : 'Clavier de la calculatrice');
  });
  this.inp.addEventListener('input', function () {
    var v = self.inp.value;
    if (v.indexOf('*') >= 0) { var p = self.inp.selectionStart; self.inp.value = v.replace(/\*/g, '×'); self.inp.setSelectionRange(p, p); }
    if (self.ans && /^[×÷/+^²³!%]/.test(self.inp.value) && self._avant === '') { self.inp.value = 'ans' + self.inp.value; self.inp.setSelectionRange(self.inp.value.length, self.inp.value.length); }
    self._avant = self.inp.value;
    self.posHist = -1;
    self.previsualiser();
  });
  this._avant = '';
  this.inp.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); self.valider(); }
    else if (e.key === 'Escape') { e.preventDefault(); self.inp.value = ''; self._avant = ''; self.previsualiser(); }
    else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      if (!self.hist.length) return;
      e.preventDefault();
      self.posHist = Math.max(-1, Math.min(self.hist.length - 1, self.posHist + (e.key === 'ArrowUp' ? 1 : -1)));
      self.inp.value = self.posHist < 0 ? '' : self.hist[self.hist.length - 1 - self.posHist].expr;
      self._avant = self.inp.value; self.previsualiser();
    }
  });
  this.histo.addEventListener('click', function (e) {
    var t = e.target.closest('[data-i]'); if (!t) return;
    var h = self.hist[+t.dataset.i]; if (!h) return;
    if (t.classList.contains('h-expr')) { self.inp.value = h.expr; self._avant = h.expr; self.previsualiser(); }
    else UI.inserer(self.inp, h.saisie);
    if (!tactile) self.inp.focus();
  });
  $('#vider-hist').addEventListener('click', function () { self.hist = []; self.sauver(); self.rendreHist(); UI.toast('Historique effacé'); });
  this.majDeg(); this.rendreHist(); this.previsualiser();
}
var CP = Calc.prototype;
CP.ctx = function () {
  var f = (G.App && G.App.o2d && G.App.o2d.registre) || {};
  return { deg: this.deg, vars: this.ans ? { ans: this.ans } : {}, fonctions: f };
};
CP.touche = function (b) {
  var k = (this.snd && b.dataset.k2) ? b.dataset.k2 : b.dataset.k, inp = this.inp;
  if (k === 'snd') { this.snd = !this.snd; $('#clavier').classList.toggle('seconde', this.snd); return; }
  if (this.snd && b.dataset.k2) { this.snd = false; $('#clavier').classList.remove('seconde'); }
  if (k === 'deg') { this.deg = !this.deg; this.majDeg(); UI.stock.ecrire('deg', this.deg); this.previsualiser(); UI.toast(this.deg ? 'Angles en degrés' : 'Angles en radians'); return; }
  if (k === 'eq') return this.valider();
  if (k === 'ac') { inp.value = ''; this._avant = ''; this.previsualiser(); return; }
  if (k === 'sd') { this.basculerSD(); return; }
  if (k === 'del') {
    var s = inp.selectionStart == null ? inp.value.length : inp.selectionStart, f = inp.selectionEnd == null ? s : inp.selectionEnd;
    if (s === f && s > 0) { var avant = inp.value.slice(0, s), m = avant.match(/(asin\(|acos\(|atan\(|sin\(|cos\(|tan\(|log\(|ln\(|abs\(|pgcd\(|ent\(|mod\(|racine\(|ans|×10\^)$/); s -= m ? m[0].length : 1; }
    inp.value = inp.value.slice(0, s) + inp.value.slice(f);
    inp.setSelectionRange(s, s); this._avant = inp.value; this.previsualiser(); return;
  }
  if (this.ans && inp.value === '' && /^[×÷+^²³!%]/.test(k)) k = 'ans' + k;
  UI.inserer(inp, k);
  if (!tactile) inp.focus();
};
CP.majDeg = function () {
  var b = $('#clavier [data-k="deg"] .tc-p'); if (b) b.textContent = this.deg ? 'DEG' : 'RAD';
  $('#mode-angle').textContent = this.deg ? 'degrés' : 'radians';
};
CP.previsualiser = function () {
  var t = this.inp.value.trim(), a = this.apercu;
  a.classList.remove('err');
  if (!t) { a.innerHTML = '&nbsp;'; return; }
  try {
    var r = M.calculer(t, this.ctx()), p = M.presenter(r);
    a.innerHTML = '= ' + (p.exactHTML || p.decHTML) + (p.exactHTML ? ' <span class="approx">' + (p.egal ? '= ' : '≈ ') + p.decHTML + '</span>' : '');
  } catch (e) {
    var fermees = (t.match(/\(/g) || []).length - (t.match(/\)/g) || []).length;
    if (fermees > 0) { try { var r2 = M.calculer(t + ')'.repeat(fermees), this.ctx()), p2 = M.presenter(r2); a.innerHTML = '= ' + (p2.exactHTML || p2.decHTML) + ' <span class="approx">(je fermerai la parenthèse)</span>'; return; } catch (e2) { /* on affiche l'erreur d'origine */ } }
    a.textContent = e.message || 'Erreur'; a.classList.add('err');
  }
};
CP.valider = function () {
  var t = this.inp.value.trim();
  if (!t) { if (this.hist.length) { this.inp.value = this.hist[this.hist.length - 1].expr; this.previsualiser(); } return; }
  var ouv = (t.match(/\(/g) || []).length - (t.match(/\)/g) || []).length;
  if (ouv > 0) t += ')'.repeat(ouv);
  try {
    var r = M.calculer(t, this.ctx()), p = M.presenter(r);
    this.ans = r;
    this.hist.push({ expr: t, exact: p.exactHTML, dec: p.decHTML, egal: p.egal, saisie: p.saisie, d: this.deg && M.contientPi(r.ast) === false && /sin|cos|tan/.test(t) ? 1 : 0 });
    if (this.hist.length > 80) this.hist.shift();
    UI.stock.ecrire('ans', p.saisie);
    this.inp.value = ''; this._avant = ''; this.posHist = -1;
    this.sauver(); this.rendreHist(true); this.previsualiser();
  } catch (e) {
    this.apercu.textContent = e.message; this.apercu.classList.add('err');
    this.inp.classList.remove('secoue'); void this.inp.offsetWidth; this.inp.classList.add('secoue');
  }
};
CP.basculerSD = function () {
  var h = this.hist[this.hist.length - 1]; if (!h || !h.exact) { UI.toast('Pas de forme exacte pour ce résultat'); return; }
  h.inv = !h.inv; this.sauver(); this.rendreHist();
};
CP.rendreHist = function (nouveau) {
  var self = this, el = this.histo;
  if (!this.hist.length) { el.innerHTML = '<div class="h-vide"><b>Tape un calcul</b><span>Exemples : √12 · 3/4 + 5/6 · cos(60) · 10! · 2^0,5</span><span>Touche un ancien calcul ou un résultat pour le réutiliser.</span></div>'; return; }
  el.innerHTML = this.hist.map(function (h, i) {
    var a = h.exact || h.dec, b = h.exact ? (h.egal ? '= ' : '≈ ') + h.dec : '';
    if (h.inv && h.exact) { a = h.dec; b = '= ' + h.exact; }
    var der = i === self.hist.length - 1;
    return '<div class="h-item' + (der && nouveau ? ' nouveau' : '') + '"><div class="h-expr" data-i="' + i + '" title="Réutiliser le calcul">' + UI.echap(h.expr) + '</div>' +
      '<div class="h-res" data-i="' + i + '" title="Insérer ce résultat"><span class="h-a">' + a + '</span>' + (b ? '<span class="h-b">' + b + '</span>' : '') + '</div></div>';
  }).join('');
  el.scrollTop = el.scrollHeight;
};
CP.sauver = function () { UI.stock.ecrire('hist', this.hist); };

/* ======================= Équations ======================= */
var EX_EQ = ['3x + 5 = 2x − 7', '2x² + 3x − 5 = 0', 'x² − 4x + 4 = 0', 'x² + x + 1 = 0', '(2x + 1)(x − 3) = 0', 'x² = 7', '4(x − 1) − 3 ≤ 2x + 1', 'x² − 5x + 6 > 0', '1/2 x + 1/3 = 5/6', 'cos(x) = x'];
var EX_SYS = [['2x + 3y = 7', 'x − y = 1'], ['3x + 2y = 12', '5x − 4y = 9'], ['x + y = 3', '2x + 2y = 6'], ['x + y = 3', 'x + y = 5'], ['y = 2x − 1', 'y = −x + 5']];
function Equations() {
  var self = this;
  this.mode = UI.stock.lire('eqmode', 'eq');
  this.g = new G.Graphe($('#eq-c'), { interactif: true, analyse: false, petit: true });
  $$('#eq-modes button').forEach(function (b) { b.addEventListener('click', function () { self.choisir(b.dataset.m); }); });
  var ex = $('#eq-ex');
  EX_EQ.forEach(function (e) { var b = document.createElement('button'); b.className = 'puce'; b.type = 'button'; b.textContent = e; b.addEventListener('click', function () { $('#eq-in').value = e; self.lancer(); }); ex.appendChild(b); });
  var es = $('#sys-ex');
  EX_SYS.forEach(function (e) { var b = document.createElement('button'); b.className = 'puce'; b.type = 'button'; b.textContent = e[0] + ' ; ' + e[1]; b.addEventListener('click', function () { $('#sys1').value = e[0]; $('#sys2').value = e[1]; self.lancer(); }); es.appendChild(b); });
  var last = null;
  ['#eq-in', '#sys1', '#sys2', '#ap-in', '#ap-a', '#ap-b'].forEach(function (s) {
    var i = $(s);
    i.addEventListener('input', function () { clearTimeout(self._t); self._t = setTimeout(function () { self.lancer(); }, 220); });
    i.addEventListener('focus', function () { last = i; });
    i.addEventListener('keydown', function (e) { if (e.key === 'Enter') self.lancer(); });
  });
  UI.barreSymboles($('#eq-sym'), function () { return last || (self.mode === 'sys' ? $('#sys1') : self.mode === 'ap' ? $('#ap-in') : $('#eq-in')); });
  var st = UI.stock.lire('eqs', null);
  if (!st) st = { e: 'x² − 5x + 6 = 0', s1: '2x + 3y = 7', s2: 'x − y = 1', a: 'cos(x) = x' };
  $('#eq-in').value = st.e || ''; $('#sys1').value = st.s1 || ''; $('#sys2').value = st.s2 || ''; $('#ap-in').value = st.a || '';
  this.choisir(this.mode);
}
var EP = Equations.prototype;
EP.choisir = function (m) {
  this.mode = m;
  $$('#eq-modes button').forEach(function (b) { b.classList.toggle('actif', b.dataset.m === m); });
  $$('.eq-zone').forEach(function (z) { z.hidden = z.dataset.m !== m; });
  UI.stock.ecrire('eqmode', m);
  this.lancer();
};
EP.lancer = function () {
  var out = $('#eq-out'), g = this.g, leg = $('#eq-leg');
  UI.stock.ecrire('eqs', { e: $('#eq-in').value, s1: $('#sys1').value, s2: $('#sys2').value, a: $('#ap-in').value });
  try {
    if (this.mode === 'eq') {
      var t = $('#eq-in').value.trim();
      if (!t) { out.innerHTML = '<p class="vide">Tape une équation (ou choisis un exemple) : la résolution s’affiche ici, étape par étape.</p>'; g.definir({ courbes: [], marques: [] }); leg.textContent = ''; return; }
      var r = G.Solveur.resoudre(t);
      out.innerHTML = r.html;
      this.tracer(r.gauche, r.droite, r.v, r.sols);
      leg.innerHTML = '<span style="color:#a855f7">━</span> membre de gauche &nbsp; <span style="color:#f472b6">━</span> membre de droite &nbsp; <span class="pt-leg"></span> solutions';
    } else if (this.mode === 'sys') {
      var a = $('#sys1').value.trim(), b = $('#sys2').value.trim();
      if (!a || !b) { out.innerHTML = '<p class="vide">Tape les deux équations du système (avec x et y).</p>'; g.definir({ courbes: [], marques: [] }); leg.textContent = ''; return; }
      var s = G.Solveur.systeme(a, b);
      out.innerHTML = s.html;
      this.tracerSysteme(s);
      leg.innerHTML = '<span style="color:#a855f7">━</span> (E₁) &nbsp; <span style="color:#22d3ee">━</span> (E₂)' + (s.type === 'unique' ? ' &nbsp; <span class="pt-leg"></span> solution' : '');
    } else {
      var ta = $('#ap-in').value.trim(), lo = UI.lireNombre($('#ap-a').value), hi = UI.lireNombre($('#ap-b').value);
      if (!ta) { out.innerHTML = '<p class="vide">Tape une équation comme cos(x) = x ou x³ − 2x = 1, puis l’intervalle où chercher.</p>'; g.definir({ courbes: [], marques: [] }); leg.textContent = ''; return; }
      if (!isFinite(lo) || !isFinite(hi)) M.err('Les bornes de l’intervalle ne sont pas des nombres');
      var ap = G.Solveur.approche(ta, lo, hi);
      out.innerHTML = '<div class="etape"><div class="etape-t">Solutions sur [' + M.nombre(lo) + ' ; ' + M.nombre(hi) + ']</div>' + (ap.sols.length ? ap.sols.slice(0, 30).map(function (x) {
        var rec = M.reconnaitre(x, 1e-9);
        return '<div class="etape-m"><i>' + ap.v + '</i> ≈ <b>' + M.nombre(x, { chiffres: 12 }) + '</b>' + (rec ? ' <span class="approx">(sans doute ' + rec.html + ')</span>' : '') + '</div>';
      }).join('') + (ap.sols.length > 30 ? '<div class="etape-n">… et ' + (ap.sols.length - 30) + ' autres</div>' : '') : '<div class="etape-m">Aucune solution sur cet intervalle.</div>') +
        '<div class="etape-n">Méthode : balayage de l’intervalle en 20 000 morceaux, puis dichotomie sur chaque changement de signe (et recherche des solutions « tangentes »).</div></div>';
      this.tracer(ap.gauche, ap.droite, ap.v, ap.sols, [lo, hi]);
      leg.innerHTML = '<span style="color:#a855f7">━</span> membre de gauche &nbsp; <span style="color:#f472b6">━</span> membre de droite &nbsp; <span class="pt-leg"></span> solutions';
    }
  } catch (e) {
    out.innerHTML = '<div class="err-bloc">⚠ ' + UI.echap(e.message || String(e)) + '</div>';
  }
};
EP.tracer = function (L, R, v, sols, inter) {
  var mk = function (F) { var e = {}; return function (x) { e[v] = x; return F(e); }; };
  var fl = mk(L), fr = mk(R);
  sols = (sols || []).filter(isFinite);
  var x0, x1;
  if (inter) { x0 = inter[0]; x1 = inter[1]; }
  else if (sols.length) { var a = Math.min.apply(null, sols), b = Math.max.apply(null, sols), m = Math.max(2, (b - a) * 0.4); x0 = a - m; x1 = b + m; }
  else { x0 = -8; x1 = 8; }
  var ys = [];
  for (var i = 0; i <= 120; i++) { var x = x0 + (x1 - x0) * i / 120; [fl(x), fr(x)].forEach(function (y) { if (isFinite(y)) ys.push(y); }); }
  sols.forEach(function (s) { ys.push(fl(s)); });
  ys.sort(function (p, q) { return p - q; });
  var lo = ys.length ? ys[Math.floor(ys.length * 0.05)] : -5, hi = ys.length ? ys[Math.ceil(ys.length * 0.95) - 1] : 5;
  if (ys.length && ys[ys.length - 1] - ys[0] <= 4 * (hi - lo)) { lo = ys[0]; hi = ys[ys.length - 1]; }
  if (hi - lo < 1e-6) { lo -= 2; hi += 2; }
  var pad = (hi - lo) * 0.18;
  this.g.definir({
    courbes: [{ id: 1, nom: '', nomF: 'gauche', couleur: '#a855f7', f: fl, t0: performance.now() }, { id: 2, nom: '', nomF: 'droite', couleur: '#f472b6', f: fr, t0: performance.now() + 150 }],
    marques: sols.slice(0, 40).map(function (s) { return { type: 'marque', x: s, y: fl(s), titre: 'Solution', label: sols.length <= 6 ? M.nombre(s, { chiffres: 4 }) : '' }; })
  });
  this.g.cadrer(x0, x1, Math.min(lo, 0) - pad, Math.max(hi, 0) + pad);
};
EP.tracerSysteme = function (s) {
  var courbes = [], imp = [], cols = ['#a855f7', '#22d3ee'];
  s.E.forEach(function (e, i) {
    var a = M.Q.num(e.a), b = M.Q.num(e.b), c = M.Q.num(e.c);
    if (b !== 0) courbes.push({ id: i + 1, nom: '', nomF: 'E' + (i + 1), couleur: cols[i], f: function (x) { return (c - a * x) / b; }, t0: performance.now() + i * 150 });
    else if (a !== 0) imp.push({ id: i + 1, couleur: cols[i], op: '=', F: function (x) { return a * x - c; } });
  });
  var cx = s.type === 'unique' ? s.x : 0, cy = s.type === 'unique' ? s.y : 0, r = Math.max(5, Math.abs(cx) * 0.6, Math.abs(cy) * 0.6);
  this.g.definir({ courbes: courbes, implicites: imp, marques: s.type === 'unique' ? [{ type: 'marque', x: s.x, y: s.y, titre: 'Solution du système', label: '(' + M.nombre(s.x, { chiffres: 4 }) + ' ; ' + M.nombre(s.y, { chiffres: 4 }) + ')' }] : [] });
  this.g.cadrer(cx - r * 1.4, cx + r * 1.4, cy - r, cy + r);
};

/* ======================= Application ======================= */
var ONGLETS = ['calc', '2d', '3d', 'equations', 'outils'];
var App = {
  onglet: 'calc',
  init: function () {
    var self = this;
    this.calc = new Calc();
    this.o2d = new G.Onglet2D();
    this.o3d = null;
    this.eq = new Equations();
    this.outils = new G.OngletOutils();
    $$('#onglets button').forEach(function (b) { b.addEventListener('click', function () { self.aller(b.dataset.o); }); });
    var h = location.hash, dep = params.get('onglet') || UI.stock.lire('onglet', 'calc');
    if (dep === 'equation') dep = 'equations';
    try {
      if (h.indexOf('#2d=') === 0) { this.o2d.appliquerPartage(JSON.parse(UI.b64d(h.slice(4)))); dep = '2d'; }
      if (h.indexOf('#3d=') === 0) { this._partage3d = JSON.parse(UI.b64d(h.slice(4))); dep = '3d'; }
    } catch (e) { UI.toast('Lien de partage illisible'); }
    if (params.get('demo')) this.demo(dep);
    this.aller(ONGLETS.indexOf(dep) >= 0 ? dep : 'calc', true);
    document.addEventListener('keydown', function (e) {
      if (self.onglet !== 'calc' || e.ctrlKey || e.metaKey || e.altKey) return;
      var a = document.activeElement;
      if (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT')) return;
      if (e.key.length === 1 || e.key === 'Backspace' || e.key === 'Enter') { self.calc.inp.focus(); }
    });
    if (params.get('test')) this.tests();
    if (/^https?:$/.test(location.protocol)) { var lm = document.createElement('link'); lm.rel = 'manifest'; lm.href = 'manifest.webmanifest'; document.head.appendChild(lm); }
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) addEventListener('load', function () { navigator.serviceWorker.register('sw.js', { scope: './' }).catch(function () {}); });
  },
  aller: function (o, initial) {
    this.onglet = o;
    document.body.dataset.onglet = o;
    $$('#onglets button').forEach(function (b) { var a = b.dataset.o === o; b.classList.toggle('actif', a); b.setAttribute('aria-selected', a ? 'true' : 'false'); });
    $$('.page').forEach(function (p) { var a = p.id === 'page-' + o; p.hidden = !a; if (a && !initial) { p.classList.remove('anim-in'); void p.offsetWidth; p.classList.add('anim-in'); } });
    if (o === '3d') {
      if (!this.o3d) { this.o3d = new G.Onglet3D(); if (this._partage3d) this.o3d.appliquerPartage(this._partage3d); if (this._demo3d) this._demo3d(); }
      this.o3d.reveiller();
    }
    if (o === '2d') { this.o2d.graphe.redim(); }
    if (o === 'equations') this.eq.g.redim();
    if (o === 'calc' && !tactile && !params.get('test')) this.calc.inp.focus();
    UI.stock.ecrire('onglet', o);
    this.boucle();
  },
  boucle: function () {
    var self = this;
    if (this._b) return;
    var t0 = performance.now();
    var tick = function (t) {
      var dt = Math.min(0.05, (t - t0) / 1000); t0 = t;
      var actif = false;
      if (self.onglet === '2d') { self.o2d.tick(dt); actif = self.o2d.anime(); }
      if (actif) self._b = requestAnimationFrame(tick); else self._b = 0;
    };
    this._b = requestAnimationFrame(tick);
  },
  demo: function (o) {
    var self = this;
    if (o === '2d') {
      this.o2d.params.a = { v: 0.5, min: -2, max: 2, dir: 1 };
      this.o2d.params.b = { v: -3, min: -5, max: 5, dir: 1 };
      this.o2d.params.k = { v: 2, min: 0, max: 4, dir: 1 };
      this.o2d.appliquerPartage({ f: [['f(x)=a·x²+b', 0], ['g(x)=k·sin(x)', 1], ['h(x)=1/(x−1)', 2], ['x²+y²≤4', 3]], p: { a: [0.5, -2, 2], b: [-3, -5, 5], k: [2, 0, 4] }, v: [0.2, 0, 72, 72] });
      setTimeout(function () {
        var g = self.o2d.graphe, p = g.speciaux.filter(function (s) { return s.type === 'inter'; })[1] || g.speciaux[0];
        if (p) { g.sel = p; g.majCarte(); g.demander(); }
        if (!params.get('statique')) { g.trace = null; }
      }, 1400);
    }
    if (o === '3d') this._demo3d = function () { var x = self.o3d; x.inp.value = PRESETS3D_ONDES; x.R = 10; x.params.t = { v: 1.2, min: 0, max: 6.28, joue: false, dir: 1 }; $('#etendue-3d').value = '10'; x.majEtendue(); x.surf.mode = 'mix'; $$('[name="mode3d"]').forEach(function (r) { r.checked = r.value === 'mix'; }); x.compiler(false); };
    if (o === 'equations') { var m = params.get('mode') || 'eq'; $('#eq-in').value = '2x² + 3x − 5 = 0'; $('#sys1').value = '3x + 2y = 12'; $('#sys2').value = '5x − 4y = 9'; $('#ap-in').value = 'cos(x) = x/3'; this.eq.choisir(m); }
    if (o === 'calc') {
      var c = this.calc; c.hist = []; c.deg = true; c.majDeg();
      ['√12', '3/4 + 5/6', 'sin(60)', '(1+√5)/2', '−2^2', '2^3^2', '15!', '0,1 + 0,2'].forEach(function (e) { c.inp.value = e; c.valider(); });
      c.inp.value = 'cos(45) × √8'; c.previsualiser();
    }
    if (o === 'outils') this.outils.ouvrir(params.get('outil') || 'stats');
  },
  tests: function () {
    var r = G.Tests.lancer(), d = document.createElement('div'), self = this;
    /* tests d'interface : on « appuie » sur les vraies touches et on ouvre les vrais outils */
    function chk(nom, f) {
      r.total++; r.cats.interface = r.cats.interface || [0, 0]; r.cats.interface[1]++;
      var ok = false; try { ok = f(); } catch (e) { ok = 'exception ' + e.message; }
      if (ok === true) { r.ok++; r.cats.interface[0]++; } else r.echecs.push('[interface] ' + nom + ' → ' + ok);
    }
    var c = this.calc, appuie = function (ks) { ks.forEach(function (k) { c.touche($('#clavier [data-k="' + k + '"]')); }); };
    var dernier = function () { return c.hist[c.hist.length - 1]; };
    chk('clavier 7 × 6 = 42', function () { c.inp.value = ''; c._avant = ''; appuie(['7', '×', '6', 'eq']); return dernier().dec === '42' || dernier().dec; });
    chk('opérateur sur saisie vide → ans + 1 = 43', function () { appuie(['+', '1', 'eq']); return (dernier().expr === 'ans+1' && dernier().dec === '43') || dernier().expr; });
    chk('√ puis 12 puis = (parenthèse fermée toute seule) → 2√3', function () { appuie(['√(', '1', '2', 'eq']); return /2.*√.*3/.test(dernier().exact.replace(/<[^>]+>/g, '')) || dernier().exact; });
    chk('2nde sin → asin( ; asin(0,5) = 30 en degrés', function () { if (!c.deg) appuie(['deg']); appuie(['snd']); c.touche($('#clavier [data-k="sin("]')); appuie(['0', ',', '5', 'eq']); return (dernier().expr === 'asin(0,5)' && dernier().dec === '30') || dernier().expr + ' ' + dernier().dec; });
    chk('⌫ efface « sin( » d’un coup', function () { c.inp.value = ''; appuie(['sin(', 'del']); return c.inp.value === '' || c.inp.value; });
    chk('erreur affichée en français', function () { c.inp.value = '3+*2'; c.previsualiser(); return ($('#apercu').classList.contains('err') && /opérateurs/.test($('#apercu').textContent)) || $('#apercu').textContent; });
    chk('S⇔D bascule l’affichage', function () { c.inp.value = '3/4'; c.valider(); c.basculerSD(); return dernier().inv === true || 'non'; });
    Object.keys(G.Outils).length && UI.$$('#outils-nav button').forEach(function (b) {
      chk('outil « ' + b.textContent.trim() + ' » s’affiche sans erreur', function () { self.outils.ouvrir(b.dataset.o); var e = $('#outil-contenu .err'); return (!e && $('#outil-contenu .res').innerHTML.length > 20) || (e ? e.textContent : 'vide'); });
    });
    ['eq', 'sys', 'ap'].forEach(function (m) {
      chk('équations, mode ' + m, function () { $('#eq-in').value = 'x² − 5x + 6 = 0'; $('#sys1').value = '2x + 3y = 7'; $('#sys2').value = 'x − y = 1'; $('#ap-in').value = 'cos(x) = x'; self.eq.choisir(m); return (!$('#eq-out .err-bloc') && $('#eq-out .etape')) ? true : $('#eq-out').textContent.slice(0, 80); });
    });
    chk('2D : la liste des fonctions est construite', function () { return UI.$$('#liste-f .entree').length >= 1 || 'non'; });
    d.id = 'tests';
    d.innerHTML = '<div class="t-res ' + (r.echecs.length ? 'ko' : 'ok') + '">PASS ' + r.ok + ' · FAIL ' + r.echecs.length + ' <small>(' + r.total + ' tests)</small></div>' +
      (r.echecs.length ? '<ol>' + r.echecs.map(function (e) { return '<li>' + UI.echap(e) + '</li>'; }).join('') + '</ol>' : '<p>Tous les tests passent ✓</p>') +
      '<details><summary>Détail par catégorie</summary><ul>' + Object.keys(r.cats).map(function (k) { return '<li>' + k + ' : ' + r.cats[k][0] + ' / ' + r.cats[k][1] + '</li>'; }).join('') + '</ul></details>';
    document.body.appendChild(d);
    document.title = 'PASS ' + r.ok + ' FAIL ' + r.echecs.length;
  }
};
var PRESETS3D_ONDES = 'cos(√(x²+y²)−t)·e^(−0,03(x²+y²))';
G.App = App;
G.Calc = Calc;
document.addEventListener('DOMContentLoaded', function () {
  try { App.init(); } catch (e) { console.error(e); var d = document.createElement('pre'); d.className = 'crash'; d.textContent = 'Oups : ' + e.message + (params.get('test') ? ' | ' + e.stack : ''); document.body.appendChild(d); }
});
})(window);
