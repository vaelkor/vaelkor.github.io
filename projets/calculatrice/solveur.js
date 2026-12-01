/* Graphix · solveur.js — équations, inéquations et systèmes, étape par étape, comme au tableau. */
(function (G) {
'use strict';
var M = G.Moteur, Q = M.Q, S = M.S;

/* ================= Polynômes exacts (1 ou 2 variables) ================= */
function cle(i, j) { return i + ',' + j; }
var P = {
  c: function (q) { var p = {}; if (!Q.isZero(q)) p['0,0'] = q; return p; },
  v: function (k) { var p = {}; p[k === 0 ? '1,0' : '0,1'] = Q.UN; return p; },
  add: function (a, b) {
    var r = {}, k;
    for (k in a) r[k] = a[k];
    for (k in b) { r[k] = r[k] ? Q.add(r[k], b[k]) : b[k]; if (Q.isZero(r[k])) delete r[k]; }
    return r;
  },
  scale: function (a, q) { var r = {}; if (Q.isZero(q)) return r; for (var k in a) r[k] = Q.mul(a[k], q); return r; },
  mul: function (a, b) {
    var r = {};
    for (var ka in a) for (var kb in b) {
      var ea = ka.split(','), eb = kb.split(','), k = cle(+ea[0] + +eb[0], +ea[1] + +eb[1]);
      var v = Q.mul(a[ka], b[kb]);
      r[k] = r[k] ? Q.add(r[k], v) : v;
      if (Q.isZero(r[k])) delete r[k];
    }
    return r;
  },
  pow: function (a, n) { var r = P.c(Q.UN); for (var i = 0; i < n; i++) r = P.mul(r, a); return r; },
  coef: function (a, i, j) { return a[cle(i, j || 0)] || Q.ZERO; },
  deg: function (a) { var d = 0; for (var k in a) { var e = k.split(','); d = Math.max(d, +e[0] + +e[1]); } return d; },
  estConst: function (a) { for (var k in a) if (k !== '0,0') return false; return true; },
  estNul: function (a) { for (var k in a) return false; return true; },
  val: function (a, x, y) {
    var s = Q.ZERO;
    for (var k in a) { var e = k.split(','), t = a[k]; for (var i = 0; i < +e[0]; i++) t = Q.mul(t, x); for (var j = 0; j < +e[1]; j++) t = Q.mul(t, y); s = Q.add(s, t); }
    return s;
  }
};
/* arbre → polynôme en vars (ou null si ce n'est pas un polynôme à coefficients rationnels) */
function polyDe(n, vars) {
  var a, b, q;
  switch (n.t) {
    case 'num': return P.c(n.q);
    case 'var': var k = vars.indexOf(n.nom); return k < 0 ? null : P.v(k);
    case 'neg': a = polyDe(n.a, vars); return a && P.scale(a, Q.int(-1));
    case 'pct': a = polyDe(n.a, vars); return a && P.scale(a, Q.make(1n, 100n));
    case 'bin':
      a = polyDe(n.a, vars); if (!a) return null;
      if (n.op === '^') {
        q = M.constQ(n.b);
        if (!q || !Q.isInt(q) || q.n < 0n || q.n > 12n) return null;
        return P.pow(a, Number(q.n));
      }
      b = polyDe(n.b, vars); if (!b) return null;
      if (n.op === '+') return P.add(a, b);
      if (n.op === '-') return P.add(a, P.scale(b, Q.int(-1)));
      if (n.op === '*') return P.mul(a, b);
      if (n.op === '/') { if (!P.estConst(b)) return null; var c = P.coef(b, 0, 0); if (Q.isZero(c)) M.err(M.MSG.div0); return P.scale(a, Q.inv(c)); }
      return null;
    case 'fn': case 'const':
      if (M.variables(n).size) return null;
      q = M.constQ(n); return q ? P.c(q) : null;
  }
  return null;
}

/* ================= Mise en forme HTML ================= */
var SUPS = ['', '', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'];
function hq(q) { return M.htmlQ(q); }
function hqp(q) { return q.n < 0n ? '(' + hq(q) + ')' : hq(q); }
function hs(s) { return M.htmlExact(s); }
function iv(v) { return '<i>' + v + '</i>'; }
function terme(q, v, p, premier) {
  if (Q.isZero(q)) return '';
  var neg = q.n < 0n, a = Q.abs(q);
  var coef = (p > 0 && Q.eq(a, Q.UN)) ? '' : hq(a);
  var mon = p === 0 ? '' : iv(v) + (p > 1 ? (SUPS[p] || '<sup>' + p + '</sup>') : '');
  if (premier) return (neg ? '−' : '') + coef + mon;
  return (neg ? ' − ' : ' + ') + coef + mon;
}
function poly1(cs, v) {
  var s = '', prem = true;
  for (var i = cs.length - 1; i >= 0; i--) { if (!cs[i] || Q.isZero(cs[i])) continue; s += terme(cs[i], v, i, prem); prem = false; }
  return s || '0';
}
/* a·x + b·y (+ c) */
function lin(a, x, b, y, c) {
  var s = '', prem = true;
  if (!Q.isZero(a)) { s += terme(a, x, 1, prem); prem = false; }
  if (y && !Q.isZero(b)) { s += terme(b, y, 1, prem); prem = false; }
  if (c && !Q.isZero(c)) { s += terme(c, '', 0, prem); prem = false; }
  return s || '0';
}
function coefs1(p, maxd) { var cs = []; for (var i = 0; i <= maxd; i++) cs.push(P.coef(p, i, 0)); return cs; }
function valeur(s) {
  var h = hs(s);
  if (S.isRat(s) && (Q.isInt(S.rat(s)) || Q.decimalFini(S.rat(s)) && S.rat(s).d <= 1000n)) {
    if (!Q.isInt(S.rat(s))) h += ' = ' + M.nombre(S.num(s));
    return h;
  }
  return h + ' <span class="approx">≈ ' + M.nombre(S.num(s)) + '</span>';
}
var OPH = { '=': '=', '<': '&lt;', '>': '&gt;', '<=': '≤', '>=': '≥' };
var INV = { '<': '>', '>': '<', '<=': '>=', '>=': '<=', '=': '=' };
function etape(titre, lignes, note) {
  return '<div class="etape"><div class="etape-t">' + titre + '</div>' + lignes.map(function (l) { return '<div class="etape-m">' + l + '</div>'; }).join('') + (note ? '<div class="etape-n">' + note + '</div>' : '') + '</div>';
}
function conclusion(html) { return '<div class="concl">' + html + '</div>'; }
function ensemble(vals) { return 'S = { ' + vals.map(hs).join(' ; ') + ' }'; }

/* l'expression est-elle déjà réduite (somme de monômes de degrés distincts) ? */
function dejaReduit(n, vars) {
  var termes = [];
  (function plat(t) {
    if (t.t === 'bin' && (t.op === '+' || t.op === '-')) { plat(t.a); plat(t.b); }
    else if (t.t === 'neg') plat(t.a);
    else termes.push(t);
  })(n);
  var vus = {};
  function nombrePur(t) { return t.t === 'num' || (t.t === 'bin' && t.op === '/' && t.a.t === 'num' && t.b.t === 'num'); }
  function monome(t) {
    if (nombrePur(t)) return 0;
    if (t.t === 'var' && vars.indexOf(t.nom) >= 0) return 1;
    if (t.t === 'bin' && t.op === '^' && t.a.t === 'var' && t.b.t === 'num') return Q.isInt(t.b.q) ? Number(t.b.q.n) : -1;
    if (t.t === 'neg') return monome(t.a);
    if (t.t === 'bin' && t.op === '*' && nombrePur(t.a)) { var d = monome(t.b); return d > 0 ? d : -1; }
    if (t.t === 'bin' && t.op === '/' && t.b.t === 'num') { var e = monome(t.a); return e > 0 ? e : -1; }
    return -1;
  }
  for (var i = 0; i < termes.length; i++) {
    var d = monome(termes[i]);
    if (d < 0 || vus[d]) return false;
    vus[d] = true;
  }
  return true;
}

/* droite numérique pour une inéquation */
function droiteSVG(r, op) {
  var gauche = op === '<' || op === '<=', ferme = op === '<=' || op === '>=';
  var x0 = 160, w = 320;
  var zone = gauche ? 'M14 30 H' + x0 : 'M' + x0 + ' 30 H' + (w - 14);
  return '<svg class="droite" viewBox="0 0 ' + w + ' 56" role="img" aria-label="Ensemble des solutions sur une droite graduée">' +
    '<path d="M6 30 H' + (w - 6) + '" stroke="#a99bc9" stroke-width="2"/><path d="M' + (w - 14) + ' 24 L' + (w - 6) + ' 30 L' + (w - 14) + ' 36" fill="none" stroke="#a99bc9" stroke-width="2"/>' +
    '<path d="' + zone + '" stroke="#f472b6" stroke-width="7" stroke-linecap="round" opacity=".85"/>' +
    '<text x="' + x0 + '" y="54" text-anchor="middle" fill="#ece6ff" font-size="13">' + M.texteExact(S.q(r)) + '</text>' +
    '<text x="' + (x0 + (gauche ? (ferme ? 8 : -2) : (ferme ? -8 : 2))) + '" y="38" text-anchor="middle" fill="#f472b6" font-size="26" font-weight="700">' + (gauche ? (ferme ? ']' : '[') : (ferme ? '[' : ']')) + '</text></svg>';
}
function intervalle(r, op) {
  var h = hq(r);
  if (op === '>') return ']' + h + ' ; +∞[';
  if (op === '>=') return '[' + h + ' ; +∞[';
  if (op === '<') return ']−∞ ; ' + h + '[';
  return ']−∞ ; ' + h + ']';
}
function vrai(op, c) { var s = Q.sign(c); return op === '=' ? s === 0 : op === '<' ? 0 < s : op === '>' ? 0 > s : op === '<=' ? 0 <= s : 0 >= s; }

/* ================= 1er degré ================= */
function premierDegre(A, B, v, op, n, html) {
  var a1 = P.coef(A, 1), c1 = P.coef(A, 0), a2 = P.coef(B, 1), c2 = P.coef(B, 0), o = OPH[op], ineq = op !== '=';
  var num = 1;
  if (!dejaReduit(n.a, [v]) || !dejaReduit(n.b, [v])) {
    html.push(etape((num++) + '. On développe et on réduit chaque membre', [poly1([c1, a1], v) + ' ' + o + ' ' + poly1([c2, a2], v)]));
  }
  if (!Q.isZero(a2) || !Q.isZero(c1)) {
    var g = '', d = '';
    if (!Q.isZero(a1)) g += terme(a1, v, 1, true);
    if (!Q.isZero(a2)) g += terme(Q.neg(a2), v, 1, Q.isZero(a1));
    if (!g) g = '0';
    if (!Q.isZero(c2)) d += terme(c2, '', 0, true);
    if (!Q.isZero(c1)) d += terme(Q.neg(c1), '', 0, Q.isZero(c2));
    if (!d) d = '0';
    html.push(etape((num++) + '. On regroupe les ' + iv(v) + ' à gauche et les nombres à droite', [g + ' ' + o + ' ' + d], 'Quand un terme change de membre, il change de signe.'));
  }
  var a = Q.sub(a1, a2), c = Q.sub(c2, c1);
  html.push(etape((num++) + '. On réduit', [lin(a, v) + ' ' + o + ' ' + hq(c)]));
  if (Q.isZero(a)) {
    var ok = vrai(op, c);
    html.push(etape((num++) + '. Il n’y a plus de ' + iv(v) + ' !', ['0 ' + o + ' ' + hq(c) + (ok ? ' : c’est toujours vrai.' : ' : c’est toujours faux.')]));
    html.push(conclusion(ok ? (ineq ? 'Tous les nombres sont solutions : S = ℝ' : 'Tous les nombres sont solutions : <b>une infinité de solutions</b>, S = ℝ') : 'Aucun nombre ne convient : <b>pas de solution</b>, S = ∅'));
    return { sols: ok ? 'R' : [] };
  }
  var r = Q.div(c, a), opf = op;
  if (!Q.eq(a, Q.UN)) {
    var note = '';
    if (ineq && a.n < 0n) { opf = INV[op]; note = '⚠️ On divise par un nombre <b>négatif</b> (' + hq(a) + ') : on <b>change le sens</b> de l’inégalité !'; }
    var lignes = [iv(v) + ' ' + OPH[opf] + ' ' + M.htmlFrac(hq(c), hq(a))];
    var rh = hq(r);
    if (rh !== M.htmlFrac(hq(c), hq(a))) lignes.push(iv(v) + ' ' + OPH[opf] + ' ' + valeur(S.q(r)));
    html.push(etape((num++) + '. On divise les deux membres par ' + hq(a), lignes, note));
  }
  if (!ineq) {
    var gv = P.val(A, r), dv = P.val(B, r);
    html.push(etape('Vérification', ['Pour ' + iv(v) + ' = ' + hq(r) + ' : membre de gauche = ' + hq(gv) + ', membre de droite = ' + hq(dv) + (Q.eq(gv, dv) ? ' <span class="ok">✓</span>' : ' ✗')]));
    html.push(conclusion('L’équation a une seule solution : ' + iv(v) + ' = ' + valeur(S.q(r)) + '<br>' + ensemble([S.q(r)])));
    return { sols: [Q.num(r)] };
  }
  html.push(conclusion('Les solutions sont les nombres ' + iv(v) + ' ' + OPH[opf] + ' ' + hq(r) + '<br>S = ' + intervalle(r, opf) + droiteSVG(r, opf)));
  return { sols: [Q.num(r)], ineq: { r: Q.num(r), op: opf } };
}

/* ================= Équation produit nul ================= */
function facteurs(n) {
  var out = [];
  (function f(t) {
    if (t.t === 'bin' && t.op === '*') { f(t.a); f(t.b); }
    else if (t.t === 'bin' && t.op === '^') { var q = M.constQ(t.b); if (q && Q.isInt(q) && q.n >= 1n && q.n <= 12n) out.push({ n: t.a, k: Number(q.n) }); else out.push({ n: t, k: 1 }); }
    else out.push({ n: t, k: 1 });
  })(n);
  return out;
}
function produitNul(n, v, html) {
  var cote = null, A = polyDe(n.a, [v]), B = polyDe(n.b, [v]);
  if (B && P.estNul(B)) cote = n.a; else if (A && P.estNul(A)) cote = n.b;
  if (!cote) return null;
  var fs = facteurs(cote), lin1 = [], k = 0;
  if (fs.length < 2 && !(fs.length === 1 && fs[0].k > 1)) return null;
  for (var i = 0; i < fs.length; i++) {
    var p = polyDe(fs[i].n, [v]); if (!p) return null;
    var d = P.deg(p);
    if (d > 1) return null;
    if (d === 1) { lin1.push(p); k++; }
    else if (Q.isZero(P.coef(p, 0))) { /* facteur nul : 0 × … = 0 */ return null; }
  }
  if (k === 0) return null;
  var eqs = lin1.map(function (p) { return poly1(coefs1(p, 1), v) + ' = 0'; });
  html.push(etape('1. C’est une équation produit nul', [eqs.join(' &nbsp;<b>ou</b>&nbsp; ')], 'Un produit est nul si et seulement si l’un au moins de ses facteurs est nul.'));
  var sols = [], lignes = [];
  lin1.forEach(function (p) {
    var a = P.coef(p, 1), b = P.coef(p, 0), r = Q.div(Q.neg(b), a), l = poly1([b, a], v) + ' = 0';
    if (!Q.isZero(b)) l += ' &nbsp;⟺&nbsp; ' + lin(a, v) + ' = ' + hq(Q.neg(b));
    if (!Q.eq(a, Q.UN)) l += ' &nbsp;⟺&nbsp; ' + iv(v) + ' = ' + hq(r);
    lignes.push(l);
    if (!sols.some(function (s) { return Q.eq(s, r); })) sols.push(r);
  });
  html.push(etape('2. On résout chaque petite équation', lignes));
  sols.sort(Q.cmp);
  html.push(conclusion((sols.length === 1 ? 'Une seule solution : ' : 'Les solutions sont ') + sols.map(function (s) { return iv(v) + ' = ' + valeur(S.q(s)); }).join(' et ') + '<br>' + ensemble(sols.map(S.q))));
  return { sols: sols.map(Q.num) };
}

/* ================= 2nd degré ================= */
function txt(s) { return M.texteExact(s); }
function facteurTxt(v, s) {
  if (S.isZero(s)) return iv(v);
  var neg = S.num(s) < 0, a = neg ? S.neg(s) : s, multi = a.length > 1;
  return '(' + iv(v) + (neg ? ' + ' : ' − ') + (multi ? '(' + hs(a) + ')' : hs(a)) + ')';
}
function secondDegre(A, B, v, op, n, html, rapide) {
  var Pp = P.add(A, P.scale(B, Q.int(-1)));
  var a = P.coef(Pp, 2), b = P.coef(Pp, 1), c = P.coef(Pp, 0), o = OPH[op], ineq = op !== '=', num = 1;
  var forme = poly1([c, b, a], v) + ' ' + o + ' 0';
  var debut = [];
  if (!P.estNul(B)) debut.push(etape((num++) + '. On ramène tout dans le membre de gauche et on réduit', [forme]));
  else if (!dejaReduit(n.a, [v])) debut.push(etape((num++) + '. On développe et on réduit', [forme]));
  /* méthode rapide (3e) quand b = 0 ou c = 0 */
  var rapideHTML = [];
  if (!ineq && rapide !== false && (Q.isZero(b) || Q.isZero(c))) {
    var nr = num;
    if (Q.isZero(b)) {
      var k = Q.div(Q.neg(c), a);
      rapideHTML.push(etape((nr++) + '. On isole ' + iv(v) + '²', [iv(v) + '² = ' + (Q.eq(a, Q.UN) ? '' : M.htmlFrac(hq(Q.neg(c)), hq(a)) + ' = ') + hq(k)]));
      if (k.n > 0n) {
        var rk = S.sqrt(S.q(k));
        rapideHTML.push(etape((nr++) + '. Un nombre positif a deux racines carrées : une positive et une négative', [iv(v) + ' = √' + hqp(k) + ' &nbsp;ou&nbsp; ' + iv(v) + ' = −√' + hqp(k)]));
        rapideHTML.push(conclusion('Deux solutions : ' + iv(v) + ' = ' + valeur(S.neg(rk)) + ' et ' + iv(v) + ' = ' + valeur(rk) + '<br>' + ensemble([S.neg(rk), rk])));
        return fini([S.neg(rk), rk]);
      }
      if (k.n === 0n) { rapideHTML.push(conclusion('Une seule solution : ' + iv(v) + ' = 0<br>S = { 0 }')); return fini([[]]); }
      rapideHTML.push(conclusion('Un carré est toujours positif ou nul, il ne peut pas valoir ' + hq(k) + ' : <b>pas de solution</b>. S = ∅'));
      return fini([]);
    } else {
      var r2 = Q.div(Q.neg(b), a);
      rapideHTML.push(etape((nr++) + '. On factorise par ' + iv(v), [iv(v) + '(' + lin(a, v, null, null, b) + ') = 0'], 'Le facteur commun est ' + iv(v) + '.'));
      rapideHTML.push(etape((nr++) + '. Produit nul : un des facteurs est nul', [iv(v) + ' = 0 &nbsp;<b>ou</b>&nbsp; ' + lin(a, v, null, null, b) + ' = 0 &nbsp;⟺&nbsp; ' + iv(v) + ' = ' + hq(r2)]));
      var ss = [Q.ZERO, r2].sort(Q.cmp).map(S.q);
      rapideHTML.push(conclusion('Deux solutions : ' + ss.map(function (s) { return iv(v) + ' = ' + valeur(s); }).join(' et ') + '<br>' + ensemble(ss)));
      return fini(ss);
    }
  }
  return delta(false);

  function fini(sols) {
    html.push.apply(html, debut);
    html.push('<div class="methode">Méthode rapide (niveau 3e)</div>');
    html.push.apply(html, rapideHTML);
    var autre = [];
    delta(true, autre);
    html.push('<details class="autre"><summary>Avec le discriminant Δ (méthode de 1re)</summary>' + autre.join('') + '</details>');
    return { sols: sols.map(S.num) };
  }
  function delta(secondaire, out) {
    out = out || html;
    var k = secondaire ? 1 : num;
    if (!secondaire) out.push.apply(out, debut);
    out.push(etape((k++) + '. On reconnaît ' + (ineq ? 'un trinôme' : 'une équation du second degré') + ' <span class="nowrap">a' + iv(v) + '² + b' + iv(v) + ' + c</span>', ['a = ' + hq(a) + ' &nbsp; b = ' + hq(b) + ' &nbsp; c = ' + hq(c)]));
    var b2 = Q.mul(b, b), ac4 = Q.mul(Q.int(4), Q.mul(a, c)), D = Q.sub(b2, ac4);
    out.push(etape((k++) + '. On calcule le discriminant Δ', [
      'Δ = b² − 4ac = ' + hqp(b) + '² − 4 × ' + hqp(a) + ' × ' + hqp(c),
      'Δ = ' + hq(b2) + (ac4.n >= 0n ? ' − ' + hq(ac4) : ' + ' + hq(Q.neg(ac4))) + ' = <b>' + hq(D) + '</b>'
    ]));
    var deuxA = Q.mul(Q.int(2), a), mb = Q.neg(b), sols = [];
    if (D.n > 0n) {
      var rD = S.sqrt(S.q(D));
      var x1 = S.scale(S.sub(S.q(mb), rD), Q.inv(deuxA)), x2 = S.scale(S.add(S.q(mb), rD), Q.inv(deuxA));
      if (S.num(x1) > S.num(x2)) { var t = x1; x1 = x2; x2 = t; }
      var lign = [];
      if (S.isRat(rD)) lign.push('√Δ = √' + hq(D) + ' = ' + hs(rD));
      else if (!Q.isInt(D) || hs(rD) !== M.htmlRacine(D.n)) lign.push('√Δ = √' + hq(D) + ' = ' + hs(rD));
      var sq = S.isRat(rD) ? hs(rD) : '√' + hq(D);
      lign.push(iv(v) + '₁ = ' + M.htmlFrac('−b − √Δ', '2a') + ' = ' + M.htmlFrac(hq(mb) + ' − ' + sq, '2 × ' + hqp(a)) + ' = ' + valeur(S.scale(S.sub(S.q(mb), rD), Q.inv(deuxA))));
      lign.push(iv(v) + '₂ = ' + M.htmlFrac('−b + √Δ', '2a') + ' = ' + M.htmlFrac(hq(mb) + ' + ' + sq, '2 × ' + hqp(a)) + ' = ' + valeur(S.scale(S.add(S.q(mb), rD), Q.inv(deuxA))));
      out.push(etape((k++) + '. Δ &gt; 0 : il y a deux solutions', lign));
      sols = [x1, x2];
      out.push(etape('Forme factorisée', [hq(a).replace(/^1$/, '').replace(/^−1$/, '−') + facteurTxt(v, x1) + facteurTxt(v, x2)]));
    } else if (D.n === 0n) {
      var x0 = S.q(Q.div(mb, deuxA));
      out.push(etape((k++) + '. Δ = 0 : il y a une seule solution (racine double)', [iv(v) + '₀ = ' + M.htmlFrac('−b', '2a') + ' = ' + M.htmlFrac(hq(mb), '2 × ' + hqp(a)) + ' = ' + valeur(x0)]));
      sols = [x0];
      out.push(etape('Forme factorisée', [hq(a).replace(/^1$/, '').replace(/^−1$/, '−') + facteurTxt(v, x0) + '²']));
    } else {
      var re = S.q(Q.div(mb, deuxA)), im = S.scale(S.sqrt(S.q(Q.neg(D))), Q.inv(Q.abs(deuxA)));
      out.push(etape((k++) + '. Δ &lt; 0 : pas de solution réelle', ['Un carré ne peut pas être négatif, donc aucun nombre réel ne convient.'],
        'Bonus terminale (nombres complexes) : z = ' + (S.isZero(re) ? '' : txt(re) + ' ') + '± i' + (S.isRat(im) && Q.eq(S.rat(im), Q.UN) ? '' : '·' + (im.length > 1 ? '(' + txt(im) + ')' : txt(im)))));
    }
    if (secondaire) return;
    if (!ineq) {
      if (sols.length) out.push(conclusion((sols.length === 2 ? 'Deux solutions : ' : 'Une solution : ') + sols.map(function (s) { return iv(v) + ' = ' + valeur(s); }).join(' et ') + '<br>' + ensemble(sols)));
      else out.push(conclusion('<b>Pas de solution</b> dans ℝ : S = ∅'));
      return { sols: sols.map(S.num) };
    }
    /* inéquation du second degré : signe du trinôme */
    var pos = a.n > 0n, res;
    var signe = 'Le trinôme est du signe de a (' + (pos ? 'positif' : 'négatif') + ') ' + (sols.length === 2 ? 'à l’extérieur des racines, et du signe contraire entre les racines.' : sols.length === 1 ? 'partout, et s’annule en ' + hs(sols[0]) + '.' : 'pour tout ' + iv(v) + ' (il ne s’annule jamais).');
    var veut = (op === '>' || op === '>=') ? 1 : -1, large = op === '<=' || op === '>=';
    if (sols.length === 2) {
      var e1 = hs(sols[0]), e2 = hs(sols[1]);
      if ((veut > 0) === pos) res = ']−∞ ; ' + e1 + (large ? ']' : '[') + ' ∪ ' + (large ? '[' : ']') + e2 + ' ; +∞[';
      else res = (large ? '[' : ']') + e1 + ' ; ' + e2 + (large ? ']' : '[');
    } else if (sols.length === 1) {
      var e0 = hs(sols[0]);
      if ((veut > 0) === pos) res = large ? 'ℝ' : 'ℝ privé de ' + e0 + ' : ]−∞ ; ' + e0 + '[ ∪ ]' + e0 + ' ; +∞[';
      else res = large ? '{ ' + e0 + ' }' : '∅';
    } else res = ((veut > 0) === pos) ? 'ℝ' : '∅';
    out.push(etape('Signe du trinôme', [signe]));
    out.push(conclusion('S = ' + res));
    return { sols: sols.map(S.num) };
  }
}

/* ================= Résolution numérique (repli) ================= */
function numerique(F, v, op, html, titre, a, b) {
  a = a === undefined ? -100 : a; b = b === undefined ? 100 : b;
  var f = function (x) { var e = {}; e[v] = x; return F(e); };
  var rs = M.racines(f, a, b, 20000);
  html.push(etape(titre, ['Je cherche les solutions entre ' + M.nombre(a) + ' et ' + M.nombre(b) + ' par balayage puis dichotomie (précision ≈ 10⁻¹²).']));
  if (op !== '=') {
    /* intervalles où l'inégalité est vraie */
    var bornes = [a].concat(rs, [b]), morceaux = [];
    for (var i = 0; i < bornes.length - 1; i++) {
      var m = (bornes[i] + bornes[i + 1]) / 2, y = f(m);
      if (!isFinite(y)) continue;
      var okk = op === '<' || op === '<=' ? y < 0 : y > 0;
      if (okk) morceaux.push([bornes[i], bornes[i + 1]]);
    }
    var large = op === '<=' || op === '>=';
    if (!morceaux.length) html.push(conclusion(rs.length && large ? 'Seulement aux points ' + rs.map(function (x) { return M.nombre(x, { chiffres: 8 }); }).join(' ; ') : 'Aucune solution trouvée sur [' + M.nombre(a) + ' ; ' + M.nombre(b) + ']'));
    else html.push(conclusion('S ≈ ' + morceaux.map(function (p) { return (p[0] === a ? ']−∞' : (large ? '[' : ']') + M.nombre(p[0], { chiffres: 8 })) + ' ; ' + (p[1] === b ? '+∞[' : M.nombre(p[1], { chiffres: 8 }) + (large ? ']' : '[')); }).join(' ∪ ') + '<div class="petit">(bornes approchées, en supposant que rien ne change au-delà de ±100)</div>'));
    return { sols: rs };
  }
  if (!rs.length) { html.push(conclusion('Aucune solution trouvée entre ' + M.nombre(a) + ' et ' + M.nombre(b) + '.')); return { sols: [] }; }
  var montre = rs.slice(0, 16);
  html.push(conclusion((rs.length === 1 ? 'Une solution : ' : rs.length + ' solutions trouvées' + (rs.length > 16 ? ' (voici les 16 premières)' : '') + ' :<br>') + montre.map(function (x) {
    var rec = M.reconnaitre(x, 1e-9);
    return iv(v) + ' ≈ ' + M.nombre(x) + (rec ? ' <span class="approx">(sans doute ' + rec.html + ')</span>' : '');
  }).join('<br>')));
  return { sols: rs };
}

/* ================= Point d'entrée : équation / inéquation ================= */
function resoudre(texte) {
  var n = M.parse(texte, { relation: true });
  if (n.t !== 'cmp') n = { t: 'cmp', op: '=', a: n, b: { t: 'num', q: Q.ZERO, v: 0 } };
  var vs = Array.from(M.variables(n));
  var html = [];
  var gauche = M.compile(n.a), droite = M.compile(n.b);
  if (vs.length === 0) {
    var r = M.evaluer({ t: 'bin', op: '-', a: n.a, b: n.b }, { deg: false, vars: {} });
    var ok = n.op === '=' ? Math.abs(r.v) < 1e-12 : n.op === '<' ? r.v < 0 : n.op === '>' ? r.v > 0 : n.op === '<=' ? r.v <= 1e-12 : r.v >= -1e-12;
    html.push(conclusion('Il n’y a pas d’inconnue : c’est une égalité à vérifier. Elle est <b>' + (ok ? 'vraie ✓' : 'fausse ✗') + '</b>.'));
    return { html: html.join(''), v: 'x', gauche: gauche, droite: droite, sols: [] };
  }
  if (vs.length > 1) M.err('Il y a plusieurs inconnues (' + vs.join(', ') + '). Pour deux équations à deux inconnues, utilise « Système ».');
  var v = vs[0], res = null;
  var A = polyDe(n.a, [v]), B = polyDe(n.b, [v]);
  if (n.op === '=') res = produitNul(n, v, html);
  if (!res && A && B) {
    var d = Math.max(P.deg(A), P.deg(B), P.deg(P.add(A, P.scale(B, Q.int(-1)))));
    var dd = P.deg(P.add(A, P.scale(B, Q.int(-1))));
    if (d <= 1 || dd <= 1) {
      if (dd <= 1 && d === 2) {
        /* les x² s'éliminent : on se ramène au 1er degré */
        var Ap = P.add(A, P.scale(P.c(Q.ZERO), Q.UN)), x2 = P.coef(A, 2);
        html.push(etape('Les termes en ' + iv(v) + '² s’éliminent', [poly1(coefs1(A, 2), v) + ' ' + OPH[n.op] + ' ' + poly1(coefs1(B, 2), v)], 'On peut retirer ' + hq(x2) + iv(v) + '² des deux côtés.'));
        var A1 = {}, B1 = {}; A1['1,0'] = P.coef(A, 1); A1['0,0'] = P.coef(A, 0); B1['1,0'] = P.coef(B, 1); B1['0,0'] = P.coef(B, 0);
        for (var kk in A1) if (Q.isZero(A1[kk])) delete A1[kk];
        for (var kb in B1) if (Q.isZero(B1[kb])) delete B1[kb];
        res = premierDegre(A1, B1, v, n.op, { a: { t: 'var', nom: '_' }, b: { t: 'var', nom: '_' } }, html);
        void Ap;
      } else res = premierDegre(A, B, v, n.op, n, html);
    } else if (dd === 2) res = secondDegre(A, B, v, n.op, n, html);
    else {
      html.push('<div class="info">Équation de degré ' + dd + ' : il n’y a pas de méthode « à la main » au lycée pour ce cas général.</div>');
      res = numerique(M.compile({ t: 'cmp', a: n.a, b: n.b }), v, n.op, html, 'Résolution approchée');
    }
  }
  if (!res) res = numerique(M.compile({ t: 'cmp', a: n.a, b: n.b }), v, n.op, html, 'Ce n’est pas une équation polynomiale : résolution approchée', -50, 50);
  return { html: html.join(''), v: v, gauche: gauche, droite: droite, sols: res.sols === 'R' ? [] : res.sols, ineq: res.ineq };
}

/* ================= Systèmes 2×2 ================= */
function equationLineaire(t, num) {
  var n = M.parse(t, { relation: true });
  if (n.t !== 'cmp' || n.op !== '=') M.err('L’équation (E' + num + ') doit contenir un signe « = »');
  var vs = Array.from(M.variables(n)).filter(function (x) { return x !== 'x' && x !== 'y'; });
  if (vs.length) M.err('(E' + num + ') : les inconnues doivent s’appeler x et y (j’ai trouvé « ' + vs[0] + ' »)');
  var A = polyDe(n.a, ['x', 'y']), B = polyDe(n.b, ['x', 'y']);
  if (!A || !B) M.err('(E' + num + ') n’est pas une équation du premier degré');
  var Pp = P.add(A, P.scale(B, Q.int(-1)));
  if (P.deg(Pp) > 1) M.err('(E' + num + ') n’est pas du premier degré (il y a des x², des xy…)');
  return { a: P.coef(Pp, 1, 0), b: P.coef(Pp, 0, 1), c: Q.neg(P.coef(Pp, 0, 0)) };
}
function eqH(e) { return lin(e.a, 'x', e.b, 'y') + ' = ' + hq(e.c); }
function sysH(l1, l2) { return '<span class="sys"><span class="acc">{</span><span class="sys-l"><span>' + l1 + '</span><span>' + l2 + '</span></span></span>'; }
function systeme(t1, t2) {
  var E1 = equationLineaire(t1, 1), E2 = equationLineaire(t2, 2), html = [];
  var E = [E1, E2], num = 1;
  html.push(etape((num++) + '. On écrit le système sous la forme ax + by = c', [sysH('(E₁) &nbsp;' + eqH(E1), '(E₂) &nbsp;' + eqH(E2))]));
  var D = Q.sub(Q.mul(E1.a, E2.b), Q.mul(E2.a, E1.b));
  var vide = function (e) { return Q.isZero(e.a) && Q.isZero(e.b); };
  if (Q.isZero(D)) {
    if (vide(E1) || vide(E2)) {
      var e0 = vide(E1) ? E1 : E2, autre = vide(E1) ? E2 : E1;
      if (!Q.isZero(e0.c)) { html.push(conclusion('Une des équations dit 0 = ' + hq(e0.c) + ', c’est impossible : <b>aucune solution</b>.')); return { html: html.join(''), E: E, type: 'aucune' }; }
      html.push(conclusion(vide(autre) ? (Q.isZero(autre.c) ? 'Les deux équations sont toujours vraies : tous les couples (x ; y) conviennent.' : '<b>Aucune solution</b>.') : 'Une des équations est toujours vraie (0 = 0). Il y a <b>une infinité de solutions</b> : tous les couples (x ; y) tels que ' + eqH(autre) + '.'));
      return { html: html.join(''), E: E, type: 'infinie' };
    }
    html.push(etape((num++) + '. On calcule le déterminant', ['a₁b₂ − a₂b₁ = ' + hqp(E1.a) + ' × ' + hqp(E2.b) + ' − ' + hqp(E2.a) + ' × ' + hqp(E1.b) + ' = 0'], 'Les coefficients de x et y sont proportionnels : les deux droites sont parallèles.'));
    var prop = Q.isZero(Q.sub(Q.mul(E1.a, E2.c), Q.mul(E2.a, E1.c))) && Q.isZero(Q.sub(Q.mul(E1.b, E2.c), Q.mul(E2.b, E1.c)));
    if (prop) html.push(conclusion('Les deux équations sont équivalentes (droites confondues) : <b>une infinité de solutions</b>, tous les couples (x ; y) tels que ' + eqH(E1) + '.'));
    else html.push(conclusion('Les droites sont parallèles et distinctes : <b>aucune solution</b>. S = ∅'));
    return { html: html.join(''), E: E, type: prop ? 'infinie' : 'aucune' };
  }
  var x, y;
  var un = function (q) { return Q.eq(Q.abs(q), Q.UN); };
  /* choix de la méthode */
  var cand = null;
  for (var i = 0; i < 2 && !cand; i++) {
    if (Q.isZero(E[i].a) && !Q.isZero(E[i].b)) cand = { i: i, v: 'y', direct: true };
    else if (Q.isZero(E[i].b) && !Q.isZero(E[i].a)) cand = { i: i, v: 'x', direct: true };
  }
  if (!cand) for (var j = 0; j < 2 && !cand; j++) {
    if (un(E[j].b)) cand = { i: j, v: 'y' };
    else if (un(E[j].a)) cand = { i: j, v: 'x' };
  }
  if (cand) {
    var e = E[cand.i], f = E[1 - cand.i], ni = cand.i ? '₂' : '₁', nf = cand.i ? '₁' : '₂';
    var v = cand.v, o = v === 'x' ? 'y' : 'x';
    var cv = v === 'x' ? e.a : e.b, co = v === 'x' ? e.b : e.a;
    var fv = v === 'x' ? f.a : f.b, fo = v === 'x' ? f.b : f.a;
    /* v = p + m·o */
    var p = Q.div(e.c, cv), m = Q.div(Q.neg(co), cv);
    var expr = lin(m, o, null, null, p);
    html.push(etape((num++) + '. Méthode par substitution : on isole ' + iv(v) + ' dans (E' + ni + ')', [iv(v) + ' = ' + expr], cand.direct ? 'Cette équation ne contient qu’une seule inconnue : facile !' : 'Le coefficient de ' + iv(v) + ' vaut ' + hq(cv) + ', c’est le plus simple à isoler.'));
    var coefTxt = Q.eq(fv, Q.UN) ? '' : Q.eq(fv, Q.int(-1)) ? '−' : hq(fv) + ' × ';
    var subst = coefTxt + '(' + expr + ')';
    var ligneSub = v === 'x' ? subst + terme(fo, o, 1, false) : (Q.isZero(fo) ? '' : terme(fo, o, 1, true) + ' ') + (Q.isZero(fo) ? subst : (fv.n < 0n ? '− ' + (Q.eq(fv, Q.int(-1)) ? '' : hq(Q.neg(fv)) + ' × ') + '(' + expr + ')' : '+ ' + subst));
    var K = Q.add(Q.mul(fv, m), fo), R2 = Q.sub(f.c, Q.mul(fv, p));
    html.push(etape((num++) + '. On remplace ' + iv(v) + ' dans (E' + nf + ')', [ligneSub + ' = ' + hq(f.c), lin(K, o) + ' = ' + hq(f.c) + (Q.isZero(Q.mul(fv, p)) ? '' : (Q.mul(fv, p).n < 0n ? ' + ' + hq(Q.neg(Q.mul(fv, p))) : ' − ' + hq(Q.mul(fv, p)))), lin(K, o) + ' = ' + hq(R2)]));
    var vo = Q.div(R2, K);
    if (!Q.eq(K, Q.UN)) html.push(etape((num++) + '. On divise par ' + hq(K), [iv(o) + ' = ' + M.htmlFrac(hq(R2), hq(K)) + (Q.isInt(vo) || hq(vo) !== M.htmlFrac(hq(R2), hq(K)) ? ' = ' + hq(vo) : '')]));
    var vv = Q.add(p, Q.mul(m, vo));
    html.push(etape((num++) + '. On calcule ' + iv(v), [iv(v) + ' = ' + (Q.isZero(m) ? hq(p) : (Q.isZero(p) ? '' : hq(p) + ' ') + (Q.isZero(p) ? (m.n < 0n ? '−' : '') : (m.n < 0n ? '− ' : '+ ')) + (Q.eq(Q.abs(m), Q.UN) ? '' : hq(Q.abs(m)) + ' × ') + hqp(vo)) + ' = ' + hq(vv)]));
    if (v === 'x') { x = vv; y = vo; } else { y = vv; x = vo; }
  } else {
    /* combinaison linéaire : on élimine y */
    var m1 = Q.abs(E2.b), m2 = Q.abs(E1.b), memeSigne = Q.sign(E1.b) === Q.sign(E2.b);
    if (Q.isInt(m1) && Q.isInt(m2)) { var g = M.bgcd(m1.n, m2.n); m1 = Q.make(m1.n / g); m2 = Q.make(m2.n / g); }
    var L1 = { a: Q.mul(E1.a, m1), b: Q.mul(E1.b, m1), c: Q.mul(E1.c, m1) }, L2 = { a: Q.mul(E2.a, m2), b: Q.mul(E2.b, m2), c: Q.mul(E2.c, m2) };
    var mult = function (k, nom, L) { return Q.eq(k, Q.UN) ? '(' + nom + ') reste : &nbsp;' + eqH(L) : '(' + nom + ') × ' + hqp(k) + ' : &nbsp;' + eqH(L); };
    html.push(etape((num++) + '. Méthode par combinaison : on multiplie pour avoir ' + (memeSigne ? 'le même nombre de y' : 'des y opposés'), [mult(m1, 'E₁', L1), mult(m2, 'E₂', L2)]));
    var ka = memeSigne ? Q.sub(L1.a, L2.a) : Q.add(L1.a, L2.a), kc = memeSigne ? Q.sub(L1.c, L2.c) : Q.add(L1.c, L2.c);
    html.push(etape((num++) + '. On ' + (memeSigne ? 'soustrait' : 'additionne') + ' membre à membre : les y disparaissent', [lin(ka, 'x') + ' = ' + hq(kc), iv('x') + ' = ' + M.htmlFrac(hq(kc), hq(ka)) + ' = ' + hq(Q.div(kc, ka))]));
    x = Q.div(kc, ka);
    var bx = Q.mul(E1.a, x), reste = Q.sub(E1.c, bx);
    y = Q.div(reste, E1.b);
    html.push(etape((num++) + '. On remplace x par ' + hq(x) + ' dans (E₁)', [
      hq(E1.a).replace(/^1$/, '').replace(/^−1$/, '−') + (Q.eq(Q.abs(E1.a), Q.UN) ? '' : ' × ') + hqp(x) + terme(E1.b, 'y', 1, false) + ' = ' + hq(E1.c),
      lin(E1.b, 'y') + ' = ' + hq(E1.c) + (bx.n < 0n ? ' + ' + hq(Q.neg(bx)) : ' − ' + hq(bx)) + ' = ' + hq(reste),
      iv('y') + ' = ' + hq(y)]));
  }
  function verif(e) {
    var g = Q.add(Q.mul(e.a, x), Q.mul(e.b, y));
    return (Q.isZero(e.a) ? '' : (Q.eq(e.a, Q.UN) ? '' : hq(e.a) + ' × ') + hqp(x)) + (Q.isZero(e.b) ? '' : (Q.isZero(e.a) ? '' : (e.b.n < 0n ? ' − ' : ' + ')) + (Q.isZero(e.a) && e.b.n < 0n ? '−' : '') + (Q.eq(Q.abs(e.b), Q.UN) ? '' : hq(Q.abs(e.b)) + ' × ') + hqp(y)) + ' = ' + hq(g) + (Q.eq(g, e.c) ? ' <span class="ok">✓</span>' : ' ✗');
  }
  html.push(etape('Vérification', ['(E₁) : ' + verif(E1), '(E₂) : ' + verif(E2)]));
  html.push(conclusion('Le système a une unique solution : le couple <b>(' + hq(x) + ' ; ' + hq(y) + ')</b>' + (Q.isInt(x) && Q.isInt(y) ? '' : '<div class="petit">≈ (' + M.nombre(Q.num(x)) + ' ; ' + M.nombre(Q.num(y)) + ')</div>') + '<div class="petit">Graphiquement : c’est le point où les deux droites se croisent.</div>'));
  return { html: html.join(''), E: E, type: 'unique', x: Q.num(x), y: Q.num(y), xq: x, yq: y };
}

/* ================= Solveur approché f(x) = g(x) sur [a ; b] ================= */
function approche(texte, a, b) {
  var n = M.parse(texte, { relation: true });
  if (n.t !== 'cmp') n = { t: 'cmp', op: '=', a: n, b: { t: 'num', q: Q.ZERO, v: 0 } };
  if (n.op !== '=') M.err('Ici on cherche les solutions d’une égalité : utilise « = »');
  var vs = Array.from(M.variables(n));
  if (vs.length > 1) M.err('Une seule inconnue s’il te plaît (j’ai trouvé ' + vs.join(', ') + ')');
  var v = vs[0] || 'x';
  if (!(b > a)) M.err('L’intervalle doit être de la forme [a ; b] avec a < b');
  var F = M.compile(n), f = function (x) { var e = {}; e[v] = x; return F(e); };
  var rs = M.racines(f, a, b, 20000);
  return { v: v, sols: rs, gauche: M.compile(n.a), droite: M.compile(n.b) };
}

G.Solveur = { P: P, polyDe: polyDe, resoudre: resoudre, systeme: systeme, approche: approche, equationLineaire: equationLineaire };
})(window);
