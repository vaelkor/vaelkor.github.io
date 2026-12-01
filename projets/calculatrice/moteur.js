/* Graphix · moteur.js
   Moteur de calcul écrit à la main (aucune bibliothèque) :
   rationnels exacts (BigInt), racines simplifiées, analyse lexicale, analyse syntaxique
   avec multiplication implicite, évaluation exacte + décimale, compilation rapide pour les graphes,
   reconnaissance de valeurs exactes et recherche numérique de racines / extremums. */
(function (G) {
'use strict';

/* ================= Erreurs ================= */
function ErreurCalc(message, pos) {
  this.message = message; this.pos = pos; this.name = 'ErreurCalc';
  this.stack = (new Error(message)).stack;
}
ErreurCalc.prototype = Object.create(Error.prototype);
ErreurCalc.prototype.constructor = ErreurCalc;
function err(m, pos) { throw new ErreurCalc(m, pos); }

var MSG = {
  div0: 'Division par zéro : on ne peut pas diviser par 0',
  racNeg: 'Pas de racine carrée d’un nombre négatif (dans ℝ)',
  logNeg: 'Le logarithme n’existe que pour les nombres strictement positifs',
  trop: 'Résultat trop grand pour être affiché',
  nd: 'Résultat non défini',
  fact: 'La factorielle n’existe que pour les entiers positifs (0, 1, 2, 3…)',
  factGrand: 'Factorielle trop grande (maximum 170!)',
  zz: '0⁰ n’est pas défini',
  powNeg: 'Un nombre négatif à une puissance non entière, ça n’existe pas dans ℝ',
  entiers: 'Il faut des nombres entiers ici'
};

/* ================= Entiers BigInt ================= */
function babs(a) { return a < 0n ? -a : a; }
function bgcd(a, b) { a = babs(a); b = babs(b); while (b) { var t = a % b; a = b; b = t; } return a; }
function isqrt(n) {
  if (n < 0n) return null;
  if (n < 4503599627370496n) { var r = BigInt(Math.floor(Math.sqrt(Number(n)))); while (r * r > n) r--; while ((r + 1n) * (r + 1n) <= n) r++; return r; }
  var x = 1n << BigInt(Math.ceil(n.toString(2).length / 2) + 1);
  for (;;) { var y = (x + n / x) >> 1n; if (y >= x) break; x = y; }
  while (x * x > n) x--; while ((x + 1n) * (x + 1n) <= n) x++;
  return x;
}
/* racine k-ième entière exacte de n ≥ 0, ou null */
function iroot(n, k) {
  if (n < 0n) return null;
  if (n < 2n) return n;
  k = BigInt(k);
  var approx = Math.round(Math.pow(Number(n), 1 / Number(k)));
  if (!isFinite(approx)) return null;
  for (var d = -1; d <= 1; d++) { var c = BigInt(approx + d); if (c >= 0n && c ** k === n) return c; }
  return null;
}
/* m = s²·r avec r sans facteur carré → [s, r] */
function extraitCarre(m) {
  if (m === 0n) return [0n, 1n];
  if (m > 10n ** 30n) return null;
  var s = 1n, r = 1n, k = m;
  if (k < 9007199254740992n) {
    var kn = Number(k), sn = 1, rn = 1;
    for (var p = 2; p * p <= kn && p < 100000; p += (p === 2 ? 1 : 2)) {
      if (kn % p === 0) { var e = 0; while (kn % p === 0) { kn /= p; e++; } sn *= Math.pow(p, e >> 1); if (e & 1) rn *= p; }
    }
    s = BigInt(sn); r = BigInt(rn); k = BigInt(kn);
  } else {
    for (var q = 2n; q * q <= k && q < 100000n; q += (q === 2n ? 1n : 2n)) {
      if (k % q === 0n) { var f = 0; while (k % q === 0n) { k /= q; f++; } s *= q ** BigInt(f >> 1); if (f & 1) r *= q; }
    }
  }
  if (k > 1n) { var t = isqrt(k); if (t * t === k) s *= t; else r *= k; }
  return [s, r];
}

/* ================= Rationnels exacts ================= */
var Q = {
  make: function (n, d) {
    if (d === undefined) d = 1n;
    if (d === 0n) err(MSG.div0);
    if (d < 0n) { n = -n; d = -d; }
    var g = bgcd(n, d); if (g > 1n) { n /= g; d /= g; }
    return { n: n, d: d };
  },
  int: function (k) { return { n: BigInt(k), d: 1n }; },
  ZERO: { n: 0n, d: 1n }, UN: { n: 1n, d: 1n },
  add: function (a, b) { return Q.make(a.n * b.d + b.n * a.d, a.d * b.d); },
  sub: function (a, b) { return Q.make(a.n * b.d - b.n * a.d, a.d * b.d); },
  mul: function (a, b) { return Q.make(a.n * b.n, a.d * b.d); },
  div: function (a, b) { if (b.n === 0n) err(MSG.div0); return Q.make(a.n * b.d, a.d * b.n); },
  neg: function (a) { return { n: -a.n, d: a.d }; },
  inv: function (a) { return Q.div(Q.UN, a); },
  abs: function (a) { return a.n < 0n ? Q.neg(a) : a; },
  cmp: function (a, b) { var x = a.n * b.d - b.n * a.d; return x < 0n ? -1 : x > 0n ? 1 : 0; },
  eq: function (a, b) { return a.n === b.n && a.d === b.d; },
  isZero: function (a) { return a.n === 0n; },
  isInt: function (a) { return a.d === 1n; },
  sign: function (a) { return a.n < 0n ? -1 : a.n > 0n ? 1 : 0; },
  floor: function (a) { var q = a.n / a.d; if (a.n < 0n && q * a.d !== a.n) q -= 1n; return q; },
  num: function (a) {
    var x = Number(a.n), y = Number(a.d);
    if (isFinite(x) && isFinite(y)) return x / y;
    var ln = babs(a.n).toString().length, ld = a.d.toString().length, k = Math.max(ln, ld) - 300;
    var p = 10n ** BigInt(k);
    return Number(a.n / p) / Number(a.d / p);
  },
  fromDec: function (ent, frac) {
    frac = frac || '';
    return Q.make(BigInt((ent || '0') + frac), 10n ** BigInt(frac.length));
  },
  /* nombre JS → rationnel « joli » (fractions continues), dénominateur ≤ dmax, ou null */
  approx: function (x, dmax, tol) {
    if (!isFinite(x)) return null;
    dmax = dmax || 1000; tol = tol || 1e-12;
    var s = x < 0 ? -1 : 1; x = Math.abs(x);
    var h0 = 1, h1 = Math.floor(x), k0 = 0, k1 = 1, r = x - Math.floor(x);
    for (var it = 0; it < 40; it++) {
      if (Math.abs(h1 / k1 - x) <= tol * Math.max(1, x)) return Q.make(BigInt(s * h1), BigInt(k1));
      if (r < 1e-15) break;
      var a = Math.floor(1 / r); r = 1 / r - a;
      var h2 = a * h1 + h0, k2 = a * k1 + k0;
      if (k2 > dmax || !isFinite(h2) || h2 > 9e15) break;
      h0 = h1; h1 = h2; k0 = k1; k1 = k2;
    }
    if (Math.abs(h1 / k1 - x) <= tol * Math.max(1, x)) return Q.make(BigInt(s * h1), BigInt(k1));
    return null;
  },
  str: function (a) { var t = babs(a.n).toString() + (a.d === 1n ? '' : '/' + a.d); return (a.n < 0n ? '−' : '') + t; },
  saisie: function (a) { return (a.n < 0n ? '-' : '') + babs(a.n) + (a.d === 1n ? '' : '/' + a.d); },
  /* décimal fini ? (dénominateur = 2^a·5^b) */
  decimalFini: function (a) { var d = a.d; while (d % 2n === 0n) d /= 2n; while (d % 5n === 0n) d /= 5n; return d === 1n; }
};

/* ================= Sommes de racines exactes : Σ qᵢ√rᵢ ================= */
function trie(t) { t.sort(function (x, y) { return x.r < y.r ? -1 : x.r > y.r ? 1 : 0; }); return t; }
var S = {
  q: function (q) { return Q.isZero(q) ? [] : [{ q: q, r: 1n }]; },
  int: function (k) { return S.q(Q.int(k)); },
  isRat: function (s) { return s.length === 0 || (s.length === 1 && s[0].r === 1n); },
  rat: function (s) { return s.length === 0 ? Q.ZERO : s[0].q; },
  isZero: function (s) { return s.length === 0; },
  norm: function (terms) {
    var m = new Map();
    for (var i = 0; i < terms.length; i++) {
      var t = terms[i], k = t.r.toString(), p = m.get(k);
      m.set(k, p ? { q: Q.add(p.q, t.q), r: t.r } : t);
    }
    var out = [];
    m.forEach(function (t) { if (!Q.isZero(t.q)) out.push(t); });
    return out.length > 6 ? null : trie(out);
  },
  add: function (a, b) { if (!a || !b) return null; return S.norm(a.concat(b)); },
  neg: function (a) { if (!a) return null; return a.map(function (t) { return { q: Q.neg(t.q), r: t.r }; }); },
  sub: function (a, b) { return S.add(a, S.neg(b)); },
  scale: function (a, q) { if (!a) return null; return S.norm(a.map(function (t) { return { q: Q.mul(t.q, q), r: t.r }; })); },
  mul: function (a, b) {
    if (!a || !b) return null;
    var out = [];
    for (var i = 0; i < a.length; i++) for (var j = 0; j < b.length; j++) {
      var g = bgcd(a[i].r, b[j].r);
      out.push({ q: Q.mul(Q.mul(a[i].q, b[j].q), Q.int(g)), r: (a[i].r / g) * (b[j].r / g) });
    }
    return S.norm(out);
  },
  div: function (a, b) {
    if (!a || !b) return null;
    if (b.length === 0) err(MSG.div0);
    if (b.length === 1) { var t = b[0]; return S.mul(a, [{ q: Q.inv(Q.mul(t.q, Q.int(t.r))), r: t.r }]); }
    if (b.length === 2) {
      var conj = [b[0], { q: Q.neg(b[1].q), r: b[1].r }];
      var den = S.mul(b, conj);
      if (!den || !S.isRat(den) || S.isZero(den)) return null;
      return S.scale(S.mul(a, conj), Q.inv(S.rat(den)));
    }
    return null;
  },
  sqrt: function (s) {
    if (!s || !S.isRat(s)) return null;
    var q = S.rat(s);
    if (q.n < 0n) err(MSG.racNeg);
    if (q.n === 0n) return [];
    var e = extraitCarre(q.n * q.d); if (!e) return null;
    return [{ q: Q.make(e[0], q.d), r: e[1] }];
  },
  pow: function (a, e) {
    if (!a) return null;
    var i, r;
    if (Q.isInt(e)) {
      var k = e.n, neg = k < 0n; if (neg) k = -k;
      if (S.isRat(a)) {
        var q = S.rat(a);
        if (Q.isZero(q)) { if (neg) err(MSG.div0); if (k === 0n) err(MSG.zz); return []; }
        var dig = Math.max(babs(q.n).toString().length, q.d.toString().length) * Number(k);
        if (dig > 600) return null;
        r = { n: q.n ** k, d: q.d ** k };
        return S.q(neg ? Q.inv(r) : r);
      }
      if (k > 40n) return null;
      r = S.int(1);
      var base = a;
      while (k > 0n) { if (k & 1n) { r = S.mul(r, base); if (!r) return null; } k >>= 1n; if (k) { base = S.mul(base, base); if (!base) return null; } }
      return neg ? S.div(S.int(1), r) : r;
    }
    if (!S.isRat(a)) return null;
    var b = S.rat(a), p = e.n, den = e.d;
    if (den > 12n) return null;
    if (b.n < 0n) {
      if (den % 2n === 0n) err(MSG.powNeg);
      var pos = S.pow(S.q(Q.neg(b)), e);
      if (!pos) return null;
      return (p % 2n === 0n) ? pos : S.neg(pos);
    }
    var rn = iroot(b.n, den), rd = iroot(b.d, den);
    if (rn !== null && rd !== null) return S.pow(S.q(Q.make(rn, rd)), Q.int(p));
    if (den === 2n) { var sq = S.sqrt(S.q(b)); return sq && S.pow(sq, Q.int(p)); }
    return null;
  },
  num: function (s) {
    var x = 0;
    for (var i = 0; i < s.length; i++) x += Q.num(s[i].q) * (s[i].r === 1n ? 1 : Math.sqrt(Number(s[i].r)));
    return x;
  },
  /* découpe en (numérateurs entiers, dénominateur commun) en simplifiant le facteur commun */
  parts: function (s) {
    var D = 1n, i;
    for (i = 0; i < s.length; i++) D = D / bgcd(D, s[i].q.d) * s[i].q.d;
    var nums = s.map(function (t) { return { n: t.q.n * (D / t.q.d), r: t.r }; });
    var g = D; for (i = 0; i < nums.length; i++) g = bgcd(g, nums[i].n);
    if (g > 1n) { D /= g; nums.forEach(function (t) { t.n /= g; }); }
    return { nums: nums, D: D };
  }
};

/* ---- écriture d'une valeur exacte ---- */
function texteExact(s, saisie) {
  if (!s) return '';
  if (s.length === 0) return '0';
  var p = S.parts(s), moins = saisie ? '-' : '−', sp = saisie ? '' : ' ';
  var str = '';
  p.nums.forEach(function (t, i) {
    var neg = t.n < 0n, a = babs(t.n);
    var core = t.r === 1n ? a.toString() : (a === 1n ? '' : a.toString()) + '√' + t.r;
    if (i === 0) str += (neg ? moins : '') + core;
    else str += sp + (neg ? moins : '+') + sp + core;
  });
  if (p.D === 1n) return str;
  if (p.nums.length > 1) return '(' + str + ')/' + p.D;
  return str + '/' + p.D;
}
function htmlRacine(r) { return '<span class="rac">√<span class="rac-in">' + r + '</span></span>'; }
function htmlFrac(num, den) { return '<span class="fr"><span class="fr-n">' + num + '</span><span class="fr-d">' + den + '</span></span>'; }
function htmlExact(s) {
  if (!s) return '';
  if (s.length === 0) return '0';
  var p = S.parts(s);
  var lead = '', str = '';
  if (p.D !== 1n && p.nums.length === 1 && p.nums[0].n < 0n) { lead = '−'; p.nums[0].n = -p.nums[0].n; }
  p.nums.forEach(function (t, i) {
    var neg = t.n < 0n, a = babs(t.n);
    var core = t.r === 1n ? a.toString() : (a === 1n ? '' : a.toString()) + htmlRacine(t.r);
    if (i === 0) str += (neg ? '−' : '') + core;
    else str += (neg ? ' − ' : ' + ') + core;
  });
  if (p.D === 1n) return str;
  return lead + htmlFrac(str, p.D.toString());
}
function htmlQ(q) { return htmlExact(S.q(q)); }

/* ================= Nombres décimaux à la française ================= */
var SUP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻', '+': '' };
function exposant(e) { return String(e).split('').map(function (c) { return SUP[c] !== undefined ? SUP[c] : c; }).join(''); }
function grouper(ent) {
  if (ent.length <= 4) return ent;
  return ent.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}
function trimZ(m) { return m.indexOf('.') >= 0 ? m.replace(/0+$/, '').replace(/\.$/, '') : m; }
/* opts.chiffres (significatifs, défaut 10), opts.html (exposant en <sup>) */
function nombre(x, opts) {
  opts = opts || {};
  var ch = opts.chiffres || 10;
  if (Number.isNaN(x)) return 'non défini';
  if (!isFinite(x)) return x > 0 ? '+∞' : '−∞';
  if (x === 0 || Math.abs(x) < 1e-300) return '0';
  var neg = x < 0, ax = Math.abs(x), s;
  if (ax >= 1e12 || ax < 1e-6) {
    var parts = ax.toExponential(ch - 1).split('e');
    var m = trimZ(parts[0]).replace('.', ','), e = parseInt(parts[1], 10);
    if (m === '10') { m = '1'; e += 1; }
    s = m + ' × 10' + (opts.html ? '<sup>' + String(e).replace('-', '−') + '</sup>' : exposant(e));
  } else {
    var t = trimZ(ax.toPrecision(ch));
    if (t.indexOf('e') >= 0) t = trimZ(Number(t).toFixed(Math.max(0, ch - 1)));
    var ip = t.split('.');
    s = grouper(ip[0]) + (ip[1] ? ',' + ip[1] : '');
  }
  return (neg ? '−' : '') + s;
}
/* version « à retaper » dans une saisie */
function nombreSaisie(x) {
  if (!isFinite(x)) return '';
  var t = Number(x.toPrecision(15));
  var s = String(t);
  if (s.indexOf('e') >= 0) {
    var p = t.toExponential(14).split('e');
    return trimZ(p[0]).replace('.', ',') + '×10^(' + parseInt(p[1], 10) + ')';
  }
  return s.replace('.', ',');
}

/* ================= Analyse lexicale ================= */
var FN = {
  sin: [1, 1], cos: [1, 1], tan: [1, 1], asin: [1, 1], acos: [1, 1], atan: [1, 1],
  arcsin: [1, 1], arccos: [1, 1], arctan: [1, 1], sinh: [1, 1], cosh: [1, 1], tanh: [1, 1],
  ln: [1, 1], log: [1, 2], exp: [1, 1], sqrt: [1, 2], racine: [1, 2], cbrt: [1, 1], abs: [1, 1],
  floor: [1, 1], ent: [1, 1], ceil: [1, 1], round: [1, 2], arrondi: [1, 2], sign: [1, 1], signe: [1, 1],
  pgcd: [2, 9], gcd: [2, 9], ppcm: [2, 9], lcm: [2, 9], max: [1, 9], min: [1, 9], mod: [2, 2], fact: [1, 1]
};
var ALIAS = { arcsin: 'asin', arccos: 'acos', arctan: 'atan', racine: 'sqrt', ent: 'floor', arrondi: 'round', signe: 'sign', gcd: 'pgcd', lcm: 'ppcm' };
var SEP_VIRGULE = { pgcd: 1, gcd: 1, ppcm: 1, lcm: 1, mod: 1, max: 1, min: 1 };
var NOMS = Object.keys(FN).concat(['pi', 'ans']).sort(function (a, b) { return b.length - a.length; });
var AFF = { '*': '×', '/': '÷', '-': '−', '+': '+', '^': '^' };

function chiffre(c) { return c >= '0' && c <= '9'; }

function tokeniser(src) {
  var toks = [], pile = [], i = 0, n = src.length;
  /* 0 : parenthèse ordinaire · 1 : fonction à plusieurs arguments (virgule décimale si suivie d'un chiffre)
     2 : fonction à arguments entiers (pgcd, max…) : la virgule sépare, sauf si on trouve « ; » */
  function niveau() { return pile.length > 0 ? pile[pile.length - 1] : 0; }
  function multi() { return niveau() === 2; }
  function push(k, v, s, pos) { toks.push({ k: k, v: v, s: s, pos: pos }); }
  while (i < n) {
    var c = src[i];
    if (c === ' ' || c === '\t' || c === '\n' || c === '\r' || c === ' ' || c === ' ') { i++; continue; }
    var nx = src[i + 1] || '';
    if (chiffre(c) || ((c === '.' || (c === ',' && !multi())) && chiffre(nx))) {
      var j = i, ent = '', frac = null;
      while (j < n) {
        var d = src[j];
        if (chiffre(d)) { if (frac === null) ent += d; else frac += d; j++; }
        else if ((d === '.' || (d === ',' && !multi())) && frac === null && chiffre(src[j + 1] || '')) { frac = ''; j++; }
        else if ((d === ' ' || d === ' ') && frac === null && /^[0-9]{3}/.test(src.slice(j + 1, j + 4))) j++;
        else break;
      }
      if (frac !== null && (src[j] === '.' || (src[j] === ',' && !multi())) && chiffre(src[j + 1] || '')) err('Nombre mal écrit : « ' + src.slice(i, j + 2) + '… » a deux virgules', i);
      push('num', Q.fromDec(ent, frac), src.slice(i, j), i);
      i = j; continue;
    }
    if (/[a-zA-Zπθ]/.test(c)) {
      var k = i; while (k < n && /[a-zA-Zπθ]/.test(src[k])) k++;
      var mot = src.slice(i, k).replace(/π/g, 'pi').toLowerCase(), p = 0;
      while (p < mot.length) {
        var trouve = null;
        for (var m = 0; m < NOMS.length; m++) if (mot.startsWith(NOMS[m], p)) { trouve = NOMS[m]; break; }
        if (!trouve) trouve = mot[p];
        push('id', trouve, trouve, i + p);
        p += trouve.length;
      }
      i = k; continue;
    }
    if (c === '(' || c === '[' || c === '{') {
      var prev = toks[toks.length - 1], est = 0;
      if (prev && prev.k === 'id' && FN[prev.v] && FN[prev.v][1] > 1) {
        /* dans pgcd(12,18) la virgule sépare ; mais si on trouve « ; » dans la parenthèse, la virgule redevient décimale */
        est = SEP_VIRGULE[prev.v] ? 2 : 1; var prof = 0;
        for (var q = i + 1; q < n; q++) {
          var ch = src[q];
          if (ch === '(' || ch === '[') prof++;
          else if (ch === ')' || ch === ']') { if (prof === 0) break; prof--; }
          else if (ch === ';' && prof === 0) { est = 1; break; }
        }
      }
      pile.push(est); push('(', '(', c, i); i++; continue;
    }
    if (c === ')' || c === ']' || c === '}') { pile.pop(); push(')', ')', c, i); i++; continue; }
    if (c === '|') { push('|', '|', c, i); i++; continue; }
    if (c === '√') { push('sqrt', 2, c, i); i++; continue; }
    if (c === '∛') { push('sqrt', 3, c, i); i++; continue; }
    if (c === '+') { push('op', '+', '+', i); i++; continue; }
    if (c === '-' || c === '−' || c === '–') { push('op', '-', '−', i); i++; continue; }
    if (c === '*' && nx === '*') { push('op', '^', '^', i); i += 2; continue; }
    if (c === '*' || c === '×' || c === '·' || c === '∙' || c === '⋅') { push('op', '*', '×', i); i++; continue; }
    if (c === '/' || c === '÷' || c === ':') { push('op', '/', '÷', i); i++; continue; }
    if (c === '^') { push('op', '^', '^', i); i++; continue; }
    if (c === '!' || c === '%' || c === '²' || c === '³') { push('post', c, c, i); i++; continue; }
    if (c === '=') { push('cmp', '=', '=', i); i += (nx === '=' ? 2 : 1); continue; }
    if (c === '<') { if (nx === '=') { push('cmp', '<=', '≤', i); i += 2; } else { push('cmp', '<', '<', i); i++; } continue; }
    if (c === '>') { if (nx === '=') { push('cmp', '>=', '≥', i); i += 2; } else { push('cmp', '>', '>', i); i++; } continue; }
    if (c === '≤' || c === '⩽') { push('cmp', '<=', '≤', i); i++; continue; }
    if (c === '≥' || c === '⩾') { push('cmp', '>=', '≥', i); i++; continue; }
    if (c === ';') { push(';', ';', ';', i); i++; continue; }
    if (c === ',') {
      if (niveau() > 0) { push(';', ';', ',', i); i++; continue; }
      err('Virgule mal placée : écris les décimaux comme 2,5 (et sépare les valeurs avec « ; »)', i);
    }
    if (c === '\'' || c === '’') { push('prime', '\'', c, i); i++; continue; }
    err('Caractère inconnu « ' + c + ' »', i);
  }
  return toks;
}

/* ================= Analyse syntaxique ================= */
/* Grammaire (du moins prioritaire au plus prioritaire) :
   relation : somme [(= < > ≤ ≥) somme]
   somme    : terme (('+'|'-') terme)*
   terme    : unaire (('*'|'/') unaire | multiplication implicite puissance)*
   unaire   : ('-'|'+') unaire | puissance          → -2^2 = -(2^2) = -4
   puissance: postfixe ['^' unaire]                → associatif à droite : 2^3^2 = 2^9
   postfixe : primaire ('!' | '%' | '²' | '³')*
   primaire : nombre | (somme) | |somme| | √postfixe | fonction(args) | fonction unaire | variable | constante */
function Parseur(toks, opts) { this.t = toks; this.i = 0; this.abs = 0; this.o = opts || {}; }
Parseur.prototype = {
  peek: function () { return this.t[this.i]; },
  next: function () { return this.t[this.i++]; },
  fin: function () { return this.i >= this.t.length; },
  apres: function (tok) {
    if (this.fin()) err('Il manque quelque chose après « ' + tok.s + ' »', tok.pos);
  },
  relation: function () {
    if (!this.t.length) err('Expression vide : tape un calcul');
    var a = this.somme(), p = this.peek();
    if (p && p.k === 'cmp') {
      if (!this.o.relation) {
        if (p.v === '=') err('Pas besoin de « = » ici : tape juste le calcul', p.pos);
        err('Pas de comparaison (« ' + p.s + ' ») dans un calcul', p.pos);
      }
      this.next(); this.apres(p);
      var b = this.somme(), q = this.peek();
      if (q && q.k === 'cmp') err('Une seule comparaison à la fois, s’il te plaît', q.pos);
      a = { t: 'cmp', op: p.v, a: a, b: b };
    }
    if (!this.fin()) {
      var r = this.peek();
      if (r.k === ')') err('Il y a une parenthèse fermante « ) » en trop', r.pos);
      if (r.k === '|') err('Barre « | » en trop', r.pos);
      if (r.k === ';') err('« ; » sert seulement à séparer les arguments d’une fonction, comme pgcd(12;18)', r.pos);
      err('Je ne comprends pas « ' + r.s + ' » à cet endroit', r.pos);
    }
    return a;
  },
  somme: function () {
    var a = this.terme();
    for (;;) {
      var p = this.peek();
      if (!p || p.k !== 'op' || (p.v !== '+' && p.v !== '-')) return a;
      this.next(); this.apres(p); this.pasOp(p);
      a = { t: 'bin', op: p.v, a: a, b: this.terme() };
    }
  },
  pasOp: function (prev) {
    var q = this.peek();
    if (q && q.k === 'op' && q.v !== '-' && q.v !== '+') err('Deux opérateurs à la suite : « ' + prev.s + ' » puis « ' + q.s + ' »', q.pos);
    if (q && q.k === 'post') err('« ' + q.s + ' » mal placé après « ' + prev.s + ' »', q.pos);
  },
  debutOperande: function (p) {
    if (!p) return false;
    return p.k === 'num' || p.k === 'id' || p.k === '(' || p.k === 'sqrt' || (p.k === '|' && this.abs === 0);
  },
  terme: function () {
    var a = this.unaire();
    for (;;) {
      var p = this.peek();
      if (p && p.k === 'op' && (p.v === '*' || p.v === '/')) {
        this.next(); this.apres(p); this.pasOp(p);
        a = { t: 'bin', op: p.v, a: a, b: this.unaire() };
      } else if (this.debutOperande(p)) {
        var prec = this.t[this.i - 1];
        if (p.k === 'num' && prec && prec.k === 'num') err('Il manque un opérateur entre ' + prec.s + ' et ' + p.s, p.pos);
        a = { t: 'bin', op: '*', a: a, b: this.puissance(), impl: true };
      } else return a;
    }
  },
  unaire: function () {
    var p = this.peek();
    if (p && p.k === 'op' && (p.v === '-' || p.v === '+')) {
      this.next(); this.apres(p); this.pasOp(p);
      var u = this.unaire();
      return p.v === '-' ? { t: 'neg', a: u } : u;
    }
    return this.puissance();
  },
  puissance: function () {
    var b = this.postfixe(), p = this.peek();
    if (p && p.k === 'op' && p.v === '^') {
      this.next(); this.apres(p); this.pasOp(p);
      return { t: 'bin', op: '^', a: b, b: this.unaire() };
    }
    return b;
  },
  postfixe: function () {
    var a = this.primaire();
    for (;;) {
      var p = this.peek();
      if (!p || p.k !== 'post') return a;
      this.next();
      if (p.v === '!') a = { t: 'fn', nom: 'fact', args: [a] };
      else if (p.v === '%') a = { t: 'pct', a: a };
      else a = { t: 'bin', op: '^', a: a, b: numQ(Q.int(p.v === '²' ? 2 : 3)) };
    }
  },
  args: function (nom, tok) {
    var open = this.next(), args = [];
    if (this.peek() && this.peek().k === ')') err('Il manque l’argument de « ' + nom + ' »', open.pos);
    args.push(this.somme());
    while (this.peek() && this.peek().k === ';') { var sc = this.next(); this.apres(sc); args.push(this.somme()); }
    var c = this.peek();
    if (!c) err('Il manque une parenthèse fermante « ) »', open.pos);
    if (c.k !== ')') err('Je ne comprends pas « ' + c.s + ' » dans « ' + nom + '(…) »', c.pos);
    this.next();
    return args;
  },
  primaire: function () {
    var p = this.peek();
    if (!p) err('Expression incomplète');
    if (p.k === 'num') { this.next(); return numQ(p.v); }
    if (p.k === '(') {
      this.next();
      if (this.peek() && this.peek().k === ')') err('Parenthèses vides « () »', p.pos);
      if (this.fin()) err('Il manque une parenthèse fermante « ) »', p.pos);
      var e = this.somme(), c = this.peek();
      if (!c) err('Il manque une parenthèse fermante « ) »', p.pos);
      if (c.k === ';') err('« ; » sert seulement à séparer les arguments d’une fonction', c.pos);
      if (c.k !== ')') err('Je ne comprends pas « ' + c.s + ' » ici', c.pos);
      this.next();
      return e;
    }
    if (p.k === '|') {
      this.next(); this.abs++;
      if (this.fin()) err('Il manque la barre « | » qui ferme la valeur absolue', p.pos);
      var v = this.somme(); this.abs--;
      var b = this.peek();
      if (!b || b.k !== '|') err('Il manque la barre « | » qui ferme la valeur absolue', p.pos);
      this.next();
      return { t: 'fn', nom: 'abs', args: [v] };
    }
    if (p.k === 'sqrt') {
      this.next(); this.apres(p);
      var arg = this.postfixe();
      return p.v === 3 ? { t: 'fn', nom: 'cbrt', args: [arg] } : { t: 'fn', nom: 'sqrt', args: [arg] };
    }
    if (p.k === 'id') {
      this.next();
      var nom = p.v;
      if (nom === 'pi') return { t: 'const', nom: 'pi' };
      if (nom === 'e') return { t: 'const', nom: 'e' };
      if (FN[nom]) {
        var lim = FN[nom], canon = ALIAS[nom] || nom, args;
        if (this.peek() && this.peek().k === '(') args = this.args(nom, p);
        else {
          if (this.fin()) err('Il manque l’argument de « ' + nom + ' »', p.pos);
          var q = this.peek();
          if (q.k === 'op' && q.v !== '-' && q.v !== '+') err('Il manque l’argument de « ' + nom + ' »', p.pos);
          args = [this.unaire()];
        }
        if (args.length < lim[0] || args.length > lim[1]) {
          err('La fonction « ' + nom + ' » attend ' + (lim[0] === lim[1] ? lim[0] + ' argument' + (lim[0] > 1 ? 's' : '') : lim[0] + ' à ' + lim[1] + ' arguments (séparés par « ; »)'), p.pos);
        }
        return { t: 'fn', nom: canon, args: args };
      }
      var fs = this.o.fonctions;
      if (fs && fs.indexOf(nom) >= 0) {
        var d = 0;
        while (this.peek() && this.peek().k === 'prime') { this.next(); d++; }
        if (this.peek() && this.peek().k === '(') {
          var a2 = this.args(nom, p);
          if (a2.length !== 1) err('« ' + nom + ' » attend un seul argument', p.pos);
          return { t: 'call', nom: nom, d: d, args: a2 };
        }
        if (d) err('Écris ' + nom + '′(x) avec des parenthèses', p.pos);
      }
      if (this.peek() && this.peek().k === 'prime') err('« ' + nom + '′ » : ' + nom + ' n’est pas une fonction définie', p.pos);
      return { t: 'var', nom: nom };
    }
    if (p.k === ')') err('Il manque un nombre avant « ) »', p.pos);
    if (p.k === 'op') err('Il manque un nombre avant « ' + p.s + ' »', p.pos);
    if (p.k === 'post') err('Il manque un nombre avant « ' + p.s + ' »', p.pos);
    if (p.k === 'cmp') err('Il manque quelque chose avant « ' + p.s + ' »', p.pos);
    if (p.k === ';') err('« ; » mal placé', p.pos);
    if (p.k === 'prime') err('Apostrophe mal placée', p.pos);
    err('Je ne comprends pas « ' + p.s + ' »', p.pos);
  }
};
function numQ(q) { return { t: 'num', q: q, v: Q.num(q) }; }

function parse(src, opts) {
  var toks = tokeniser(String(src));
  return new Parseur(toks, opts).relation();
}

/* variables libres d'un arbre */
function variables(node, set) {
  set = set || new Set();
  (function v(n) {
    if (!n) return;
    if (n.t === 'var') set.add(n.nom);
    if (n.a) v(n.a); if (n.b) v(n.b);
    if (n.args) n.args.forEach(v);
  })(node);
  return set;
}
function contientPi(node) {
  var r = false;
  (function v(n) { if (!n || r) return; if (n.t === 'const' && n.nom === 'pi') r = true; if (n.a) v(n.a); if (n.b) v(n.b); if (n.args) n.args.forEach(v); })(node);
  return r;
}
/* valeur exacte rationnelle d'un sous-arbre constant (sans variable) ou null */
function constQ(node) {
  try {
    if (variables(node).size) return null;
    var r = evaluer(node, { deg: false, vars: {} });
    return (r.ex && S.isRat(r.ex)) ? S.rat(r.ex) : null;
  } catch (e) { return null; }
}

/* ================= Fonctions réelles (rapides) ================= */
var FACT = [1]; for (var fi = 1; fi <= 170; fi++) FACT[fi] = FACT[fi - 1] * fi;
function factR(x) { if (x < 0 || x !== Math.floor(x) || x > 170) return NaN; return FACT[x]; }
function gcdR(a, b) { a = Math.abs(a); b = Math.abs(b); if (a !== Math.floor(a) || b !== Math.floor(b)) return NaN; while (b) { var t = a % b; a = b; b = t; } return a; }
function roundR(x, n) { var p = Math.pow(10, n || 0), ax = Math.abs(x); return Math.sign(x) * Math.round(Number((ax * p).toPrecision(15))) / p; }
function rootR(x, n) { if (x < 0) { if (Math.round(n) === n && n % 2 === 1) return -Math.pow(-x, 1 / n); return NaN; } return Math.pow(x, 1 / n); }
function powR(a, b) {
  if (a < 0 && b !== Math.floor(b)) {
    var q = Q.approx(b, 99, 1e-13);
    if (q && q.d % 2n === 1n) { var r = Math.pow(-a, b); return (q.n % 2n === 0n) ? r : -r; }
    return NaN;
  }
  return Math.pow(a, b);
}
function reel(nom, deg) {
  var k = deg ? Math.PI / 180 : 1;
  switch (nom) {
    case 'sin': return deg ? function (x) { return Math.sin(x * k); } : Math.sin;
    case 'cos': return deg ? function (x) { return Math.cos(x * k); } : Math.cos;
    case 'tan': return deg ? function (x) { return Math.tan(x * k); } : Math.tan;
    case 'asin': return function (x) { return Math.asin(x) / k; };
    case 'acos': return function (x) { return Math.acos(x) / k; };
    case 'atan': return function (x) { return Math.atan(x) / k; };
    case 'sinh': return Math.sinh; case 'cosh': return Math.cosh; case 'tanh': return Math.tanh;
    case 'ln': return Math.log;
    case 'log': return function (x, b) { return b === undefined ? Math.log10(x) : Math.log(x) / Math.log(b); };
    case 'exp': return Math.exp;
    case 'sqrt': return function (x, n) { return n === undefined ? Math.sqrt(x) : rootR(x, n); };
    case 'cbrt': return Math.cbrt;
    case 'abs': return Math.abs;
    case 'floor': return Math.floor; case 'ceil': return Math.ceil;
    case 'round': return function (x, n) { return roundR(x, n); };
    case 'sign': return Math.sign;
    case 'fact': return factR;
    case 'mod': return function (a, b) { return b === 0 ? NaN : a - b * Math.floor(a / b); };
    case 'max': return Math.max; case 'min': return Math.min;
    case 'pgcd': return function () { var g = 0; for (var i = 0; i < arguments.length; i++) g = gcdR(g, arguments[i]); return g; };
    case 'ppcm': return function () { var l = 1; for (var i = 0; i < arguments.length; i++) { var a = Math.abs(arguments[i]), g = gcdR(l, a); if (isNaN(g) || g === 0) return a === 0 ? 0 : NaN; l = l / g * a; } return l; };
  }
  return function () { return NaN; };
}

/* ================= Compilation en fonction JS (pour les graphes) =================
   compile(arbre, {deg, fonctions}) → function(env) ; env = { x:…, y:…, a:… } */
function compile(node, o) {
  o = o || {};
  function c(n) {
    switch (n.t) {
      case 'num': var v = n.v; return function () { return v; };
      case 'const': var k = n.nom === 'pi' ? Math.PI : Math.E; return function () { return k; };
      case 'var': var nom = n.nom; return function (env) { var r = env[nom]; return r === undefined ? NaN : r; };
      case 'neg': var a0 = c(n.a); return function (env) { return -a0(env); };
      case 'pct': var a1 = c(n.a); return function (env) { return a1(env) / 100; };
      case 'bin':
        var A = c(n.a), B = c(n.b);
        switch (n.op) {
          case '+': return function (env) { return A(env) + B(env); };
          case '-': return function (env) { return A(env) - B(env); };
          case '*': return function (env) { return A(env) * B(env); };
          case '/': return function (env) { return A(env) / B(env); };
          case '^':
            var eq = constQ(n.b);
            if (eq && Q.isInt(eq)) { var ei = Q.num(eq); if (ei === 2) return function (env) { var t = A(env); return t * t; }; return function (env) { return Math.pow(A(env), ei); }; }
            if (eq && eq.d % 2n === 1n) { var ef = Q.num(eq), pair = eq.n % 2n === 0n; return function (env) { var t = A(env); if (t >= 0) return Math.pow(t, ef); var r = Math.pow(-t, ef); return pair ? r : -r; }; }
            return function (env) { return powR(A(env), B(env)); };
        }
        break;
      case 'fn':
        var f = reel(n.nom, o.deg), args = n.args.map(c);
        if (args.length === 1) { var x0 = args[0]; return function (env) { return f(x0(env)); }; }
        if (args.length === 2) { var y0 = args[0], y1 = args[1]; return function (env) { return f(y0(env), y1(env)); }; }
        return function (env) { return f.apply(null, args.map(function (g) { return g(env); })); };
      case 'call':
        var fs = o.fonctions || {}, cn = n.nom, d = n.d, ar = c(n.args[0]);
        if (d === 0) return function (env) { var g = fs[cn]; return g ? g(ar(env)) : NaN; };
        if (d === 1) return function (env) { var g = fs[cn]; if (!g) return NaN; var x = ar(env), h = 1e-5 * Math.max(1, Math.abs(x)); return (g(x + h) - g(x - h)) / (2 * h); };
        return function (env) { var g = fs[cn]; if (!g) return NaN; var x = ar(env), h = 1e-3 * Math.max(1, Math.abs(x)); return (g(x + h) - 2 * g(x) + g(x - h)) / (h * h); };
      case 'cmp': var L = c(n.a), R = c(n.b); return function (env) { return L(env) - R(env); };
    }
    return function () { return NaN; };
  }
  return c(node);
}

/* ================= Évaluation stricte (mode calcul) : valeur exacte + décimale ================= */
function proche(a, b) { return Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b)); }
/* tables exactes des angles remarquables (multiples de 15°) */
var SIN_T = null, TAN_T = null;
function tables() {
  if (SIN_T) return;
  var r2 = [{ q: Q.make(1n, 2n), r: 2n }], r3 = [{ q: Q.make(1n, 2n), r: 3n }];
  var a = [{ q: Q.make(-1n, 4n), r: 2n }, { q: Q.make(1n, 4n), r: 6n }];
  var b = [{ q: Q.make(1n, 4n), r: 2n }, { q: Q.make(1n, 4n), r: 6n }];
  SIN_T = [[], a, S.q(Q.make(1n, 2n)), r2, r3, b, S.int(1)];
  TAN_T = [[], [{ q: Q.int(2), r: 1n }, { q: Q.int(-1), r: 3n }], [{ q: Q.make(1n, 3n), r: 3n }], S.int(1), [{ q: Q.UN, r: 3n }], [{ q: Q.int(2), r: 1n }, { q: Q.UN, r: 3n }], null];
}
function sinDeg(d) { d = ((d % 360) + 360) % 360; tables(); if (d <= 90) return SIN_T[d / 15]; if (d <= 180) return SIN_T[(180 - d) / 15]; if (d <= 270) return S.neg(SIN_T[(d - 180) / 15]); return S.neg(SIN_T[(360 - d) / 15]); }
function tanDeg(d, ctx) {
  d = ((d % 180) + 180) % 180; tables();
  if (d === 90) err(ctx.deg ? 'tan(90°) n’existe pas : cos(90°) = 0, on diviserait par zéro' : 'tan(π/2) n’existe pas : cos(π/2) = 0, on diviserait par zéro');
  return d < 90 ? TAN_T[d / 15] : S.neg(TAN_T[(180 - d) / 15]);
}
/* angle exact (en degrés, entier multiple de 15) ou null */
function angleExact(argNode, a, ctx) {
  var deg = null;
  if (ctx.deg) { if (a.ex && S.isRat(a.ex)) { var q = S.rat(a.ex); if (Q.isInt(q)) deg = Number(q.n % 360n); } }
  else if (contientPi(argNode)) { var k = a.v / Math.PI * 12, r = Math.round(k); if (Math.abs(k - r) < 1e-9) deg = (r * 15) % 360; }
  if (deg === null || deg % 15 !== 0) return null;
  return deg;
}

function R(v, ex, pi) { return { v: v, ex: ex || null, pi: !!pi }; }

function evaluer(node, ctx) {
  ctx = ctx || {};
  var r = ev(node, ctx);
  return r;
}
function fin(v, ex, pi) {
  if (ex) { var x = S.num(ex); if (isFinite(x) && (proche(x, v) || !isFinite(v))) v = x; else if (isFinite(v) || !isFinite(x)) ex = null; }
  return R(v, ex, pi);
}
function ev(n, ctx) {
  var a, b, v, ex, i;
  switch (n.t) {
    case 'num': return R(n.v, S.q(n.q));
    case 'const': return n.nom === 'pi' ? R(Math.PI, null, true) : R(Math.E, null);
    case 'var':
      var vs = ctx.vars || {};
      if (vs[n.nom]) return vs[n.nom];
      if (n.nom === 'ans') err('ans (le dernier résultat) est vide pour l’instant');
      if (n.nom === 'x' || n.nom === 'y') err('« ' + n.nom + ' » n’a pas de valeur ici. Pour tracer, va dans Graphe 2D ; pour résoudre, dans Équations');
      err('Variable inconnue « ' + n.nom + ' »');
      break;
    case 'neg': a = ev(n.a, ctx); return R(-a.v, a.ex && S.neg(a.ex), a.pi);
    case 'pct': a = ev(n.a, ctx); return fin(a.v / 100, a.ex && S.scale(a.ex, Q.make(1n, 100n)), a.pi);
    case 'cmp': err('Pas de comparaison dans un calcul');
    case 'call':
      var fs = ctx.fonctions || {}, g = fs[n.nom];
      if (!g) err('La fonction « ' + n.nom + ' » n’est pas définie');
      a = ev(n.args[0], ctx);
      var fn = compile({ t: 'call', nom: n.nom, d: n.d, args: [{ t: 'num', v: a.v, q: Q.ZERO }] }, { fonctions: fs });
      v = fn({});
      if (!isFinite(v)) err(n.nom + (n.d ? '′'.repeat(n.d) : '') + ' n’est pas définie en ' + nombre(a.v));
      return R(v, null);
    case 'bin':
      a = ev(n.a, ctx); b = ev(n.b, ctx);
      var pi = a.pi || b.pi;
      switch (n.op) {
        case '+': return fin(a.v + b.v, a.ex && b.ex && S.add(a.ex, b.ex), pi);
        case '-': return fin(a.v - b.v, a.ex && b.ex && S.sub(a.ex, b.ex), pi);
        case '*': return fin(a.v * b.v, a.ex && b.ex && S.mul(a.ex, b.ex), pi);
        case '/':
          if (b.v === 0 || (b.ex && S.isZero(b.ex))) err(MSG.div0);
          return fin(a.v / b.v, a.ex && b.ex && S.div(a.ex, b.ex), pi);
        case '^':
          if ((a.v === 0 || (a.ex && S.isZero(a.ex))) && b.v < 0) err(MSG.div0);
          if ((a.v === 0 || (a.ex && S.isZero(a.ex))) && b.v === 0) err(MSG.zz);
          ex = (a.ex && b.ex && S.isRat(b.ex)) ? S.pow(a.ex, S.rat(b.ex)) : null;
          if (a.v < 0 && b.v !== Math.floor(b.v)) {
            var qb = (b.ex && S.isRat(b.ex)) ? S.rat(b.ex) : null;
            if (!qb || qb.d % 2n === 0n) err(MSG.powNeg);
            v = Math.pow(-a.v, b.v) * (qb.n % 2n === 0n ? 1 : -1);
          } else v = Math.pow(a.v, b.v);
          if (!isFinite(v) && !ex) err(MSG.trop);
          return fin(v, ex, pi);
      }
      break;
    case 'fn':
      var args = n.args.map(function (x) { return ev(x, ctx); });
      a = args[0];
      var qa = (a.ex && S.isRat(a.ex)) ? S.rat(a.ex) : null;
      var tous = args.every(function (x) { return x.ex && S.isRat(x.ex) && Q.isInt(S.rat(x.ex)); });
      switch (n.nom) {
        case 'sin': case 'cos': case 'tan':
          var d = angleExact(n.args[0], a, ctx);
          if (n.nom === 'tan') {
            if (d !== null) { ex = tanDeg(d, ctx); return fin(S.num(ex), ex); }
            v = reel('tan', ctx.deg)(a.v);
            if (ctx.deg && Math.abs(((a.v % 180) + 180) % 180 - 90) < 1e-12) tanDeg(90, ctx);
            return R(v, null);
          }
          if (d !== null) { ex = sinDeg(n.nom === 'cos' ? d + 90 : d); return fin(S.num(ex), ex); }
          return R(reel(n.nom, ctx.deg)(a.v), null);
        case 'asin': case 'acos':
          if (a.v < -1 - 1e-12 || a.v > 1 + 1e-12) err((n.nom === 'asin' ? 'arcsin' : 'arccos') + ' n’existe qu’entre −1 et 1');
          v = reel(n.nom, ctx.deg)(Math.max(-1, Math.min(1, a.v)));
          return angleRes(v, a, ctx);
        case 'atan': return angleRes(reel('atan', ctx.deg)(a.v), a, ctx);
        case 'sinh': case 'cosh': case 'tanh': return R(Math[n.nom](a.v), null);
        case 'ln':
          if (a.v <= 0) err(MSG.logNeg);
          if (n.args[0].t === 'const' && n.args[0].nom === 'e') return R(1, S.int(1));
          if (n.args[0].t === 'bin' && n.args[0].op === '^' && n.args[0].a.t === 'const' && n.args[0].a.nom === 'e') { var ke = ev(n.args[0].b, ctx); if (ke.ex && S.isRat(ke.ex)) return fin(ke.v, ke.ex); }
          if (qa && Q.eq(qa, Q.UN)) return R(0, []);
          return R(Math.log(a.v), null);
        case 'log':
          if (a.v <= 0) err(MSG.logNeg);
          if (args.length === 2) {
            var bb = args[1];
            if (bb.v <= 0 || bb.v === 1) err('La base du logarithme doit être positive et différente de 1');
            v = Math.log(a.v) / Math.log(bb.v);
            var kk = Math.round(v);
            if (qa && bb.ex && S.isRat(bb.ex) && Math.abs(v - kk) < 1e-9) { var pw = S.pow(bb.ex, Q.int(kk)); if (pw && S.isRat(pw) && Q.eq(S.rat(pw), qa)) return R(kk, S.int(kk)); }
            return R(v, null);
          }
          v = Math.log10(a.v);
          if (qa) { var k10 = Math.round(v); if (Math.abs(v - k10) < 1e-9 && Q.eq(qa, k10 >= 0 ? Q.make(10n ** BigInt(k10)) : Q.make(1n, 10n ** BigInt(-k10)))) return R(k10, S.int(k10)); }
          return R(v, null);
        case 'exp':
          if (qa && Q.isZero(qa)) return R(1, S.int(1));
          v = Math.exp(a.v); if (!isFinite(v)) err(MSG.trop);
          return R(v, null);
        case 'sqrt':
          if (args.length === 2) {
            var nr = args[1];
            if (!(nr.ex && S.isRat(nr.ex) && Q.isInt(S.rat(nr.ex)) && nr.v >= 2)) err('L’indice de la racine doit être un entier ≥ 2');
            if (a.v < 0 && nr.v % 2 === 0) err(MSG.racNeg);
            return fin(rootR(a.v, nr.v), a.ex ? S.pow(a.ex, Q.make(1n, S.rat(nr.ex).n)) : null, a.pi);
          }
          if (a.v < 0) err(MSG.racNeg);
          return fin(Math.sqrt(a.v), a.ex ? S.sqrt(a.ex) : null, a.pi);
        case 'cbrt': return fin(Math.cbrt(a.v), a.ex ? S.pow(a.ex, Q.make(1n, 3n)) : null, a.pi);
        case 'abs': return R(Math.abs(a.v), a.ex ? (a.v < 0 ? S.neg(a.ex) : a.ex) : null, a.pi);
        case 'floor': return R(Math.floor(a.v), qa ? S.q(Q.int(Q.floor(qa))) : null);
        case 'ceil': return R(Math.ceil(a.v), qa ? S.q(Q.neg(Q.int(Q.floor(Q.neg(qa))))) : null);
        case 'sign': return R(Math.sign(a.v), S.int(Math.sign(a.v)));
        case 'round':
          var nd = 0;
          if (args.length === 2) { if (!(args[1].ex && S.isRat(args[1].ex) && Q.isInt(S.rat(args[1].ex)))) err('arrondi(x ; n) : n doit être un entier'); nd = Number(S.rat(args[1].ex).n); }
          v = roundR(a.v, nd);
          if (qa && nd >= 0 && nd < 20) {
            var p10 = Q.make(10n ** BigInt(nd)), sc = Q.mul(Q.abs(qa), p10);
            var fl = Q.floor(Q.add(sc, Q.make(1n, 2n)));
            var rq = Q.div(Q.int(fl), p10); if (qa.n < 0n) rq = Q.neg(rq);
            return fin(v, S.q(rq));
          }
          return R(v, null);
        case 'fact':
          if (!(qa && Q.isInt(qa) && qa.n >= 0n)) err(MSG.fact);
          if (qa.n > 170n) err(MSG.factGrand);
          var fb = 1n; for (var j = 2n; j <= qa.n; j++) fb *= j;
          return R(FACT[Number(qa.n)], S.q(Q.make(fb)));
        case 'mod':
          if (args[1].v === 0) err(MSG.div0);
          v = args[0].v - args[1].v * Math.floor(args[0].v / args[1].v);
          if (qa && args[1].ex && S.isRat(args[1].ex)) { var qb2 = S.rat(args[1].ex); return fin(v, S.q(Q.sub(qa, Q.mul(qb2, Q.int(Q.floor(Q.div(qa, qb2))))))); }
          return R(v, null);
        case 'max': case 'min':
          var best = args[0];
          for (i = 1; i < args.length; i++) if (n.nom === 'max' ? args[i].v > best.v : args[i].v < best.v) best = args[i];
          return best;
        case 'pgcd': case 'ppcm':
          if (!tous) err('PGCD / PPCM : il faut des nombres entiers');
          var acc = n.nom === 'pgcd' ? 0n : 1n;
          for (i = 0; i < args.length; i++) {
            var z = babs(S.rat(args[i].ex).n);
            if (n.nom === 'pgcd') acc = bgcd(acc, z);
            else acc = (acc === 0n || z === 0n) ? 0n : acc / bgcd(acc, z) * z;
          }
          return R(Number(acc), S.q(Q.make(acc)));
      }
      err('Fonction inconnue « ' + n.nom + ' »');
  }
  err(MSG.nd);
}
function angleRes(v, a, ctx) {
  if (ctx.deg) { var r = Math.round(v); if (a.ex && Math.abs(v - r) < 1e-9 && r % 15 === 0) return R(r, S.int(r)); return R(v, null); }
  return R(v, null, true);
}

/* Calcul complet d'une saisie (mode calculatrice) */
function calculer(src, ctx) {
  ctx = ctx || {};
  var fonctions = ctx.fonctions ? Object.keys(ctx.fonctions) : [];
  var ast = parse(src, { fonctions: fonctions });
  var r = evaluer(ast, ctx);
  if (Number.isNaN(r.v)) err(MSG.nd);
  if (!isFinite(r.v) && !(r.ex && S.isRat(r.ex))) err(MSG.trop);
  r.ast = ast;
  return r;
}

/* Présentation d'un résultat : exact + décimal */
function presenter(r) {
  var out = { dec: null, decHTML: null, exact: null, exactHTML: null, egal: false, saisie: '' };
  var v = r.v;
  if (r.ex && S.isRat(r.ex) && Q.isInt(S.rat(r.ex)) && !isFinite(v)) {
    var s = S.rat(r.ex).n.toString(), neg = s[0] === '-'; if (neg) s = s.slice(1);
    out.exact = (neg ? '−' : '') + grouper(s);
    out.exactHTML = out.exact;
    out.dec = (neg ? '−' : '') + s[0] + ',' + s.slice(1, 10).replace(/0+$/, '') + ' × 10' + exposant(s.length - 1);
    out.decHTML = out.dec.replace(/10(\S+)$/, '10<sup>' + (s.length - 1) + '</sup>');
    out.saisie = (neg ? '-' : '') + s;
    return out;
  }
  out.dec = nombre(v); out.decHTML = nombre(v, { html: true });
  out.saisie = nombreSaisie(v);
  if (r.ex) {
    var q = S.isRat(r.ex) ? S.rat(r.ex) : null;
    if (q && Q.isInt(q)) { if (Math.abs(v) < 1e12) return out; out.exact = out.exactHTML = (q.n < 0n ? '−' : '') + grouper(babs(q.n).toString()); out.saisie = q.n.toString(); return out; }
    else {
      out.exact = texteExact(r.ex); out.exactHTML = htmlExact(r.ex);
      out.saisie = texteExact(r.ex, true);
      if (q && Q.decimalFini(q) && Q.num(Q.abs(q)) >= 1e-6 && q.d <= 10n ** 9n) out.egal = true;
      return out;
    }
  }
  if (r.pi && isFinite(v) && v !== 0) {
    var kp = Q.approx(v / Math.PI, 24, 1e-11);
    if (kp && babs(kp.n) <= 1000n) {
      var num = (kp.n < 0n ? '−' : '') + (babs(kp.n) === 1n ? '' : babs(kp.n).toString()) + 'π';
      out.exact = num + (kp.d === 1n ? '' : '/' + kp.d);
      out.exactHTML = kp.d === 1n ? out.exact : (kp.n < 0n ? '−' : '') + htmlFrac((babs(kp.n) === 1n ? '' : babs(kp.n).toString()) + 'π', kp.d.toString());
      out.saisie = (kp.n < 0n ? '-' : '') + (babs(kp.n) === 1n ? '' : babs(kp.n).toString()) + 'π' + (kp.d === 1n ? '' : '/' + kp.d);
    }
  }
  return out;
}

/* ================= Reconnaissance de valeurs « presque exactes » ================= */
var SANS_CARRE = [2, 3, 5, 6, 7, 10, 11, 13, 14, 15, 17, 19, 21, 22, 23, 26, 29, 30, 31, 33, 34, 35, 37, 38, 39, 41, 42, 43, 46, 47, 51, 53, 55, 57, 58, 59, 61, 62, 65, 66, 67, 69, 70, 71, 73, 74, 77, 78, 79, 82, 83, 85, 86, 87, 89, 91, 93, 94, 95, 97];
/* renvoie { texte, html } ou null. Les entiers ne sont pas « reconnus » (ils s'affichent tels quels). */
function reconnaitre(x, tol) {
  if (!isFinite(x)) return null;
  tol = tol || 1e-9;
  var ax = Math.abs(x);
  if (ax < 1e-12 || ax > 1e6) return null;
  if (Math.abs(x - Math.round(x)) < tol * Math.max(1, ax)) return null;
  function ok(s) { return s && { texte: texteExact(s), html: htmlExact(s) }; }
  var q = Q.approx(x, 100, tol);
  if (q) return ok(S.q(q));
  var i, j, b, d;
  for (i = 0; i < SANS_CARRE.length; i++) {
    var rr = SANS_CARRE[i], t = x / Math.sqrt(rr), qq = Q.approx(t, 24, tol);
    if (qq) return ok([{ q: qq, r: BigInt(rr) }]);
  }
  var kp = Q.approx(x / Math.PI, 12, tol);
  if (kp && babs(kp.n) <= 50n) {
    var tx = (kp.n < 0n ? '−' : '') + (babs(kp.n) === 1n ? '' : babs(kp.n)) + 'π';
    return { texte: tx + (kp.d === 1n ? '' : '/' + kp.d), html: kp.d === 1n ? tx : (kp.n < 0n ? '−' : '') + htmlFrac((babs(kp.n) === 1n ? '' : babs(kp.n)) + 'π', String(kp.d)) };
  }
  for (d = 1; d <= 12; d++) for (i = 0; i < 25; i++) {
    var r2 = Math.sqrt(SANS_CARRE[i]);
    for (b = 1; b <= 12; b++) for (j = -1; j <= 1; j += 2) {
      var a = x * d - j * b * r2, ar = Math.round(a);
      if (ar !== 0 && Math.abs(ar) <= 200 && Math.abs(a - ar) < tol * Math.max(1, Math.abs(x * d)) * 4) {
        return ok(S.norm([{ q: Q.make(BigInt(ar), BigInt(d)), r: 1n }, { q: Q.make(BigInt(j * b), BigInt(d)), r: BigInt(SANS_CARRE[i]) }]));
      }
    }
  }
  return null;
}

/* ================= Numérique : racines et extremums ================= */
function echantillons(f, a, b, N) {
  var xs = new Float64Array(N + 1), ys = new Float64Array(N + 1), abs = [];
  for (var i = 0; i <= N; i++) { var x = a + (b - a) * i / N; xs[i] = x; var y = f(x); ys[i] = y; if (isFinite(y)) abs.push(Math.abs(y)); }
  abs.sort(function (p, q) { return p - q; });
  var med = abs.length ? abs[abs.length >> 1] : 1;
  return { xs: xs, ys: ys, ech: Math.max(1, med) };
}
function dicho(f, a, b, fa, tol) {
  var fb;
  for (var k = 0; k < 200; k++) {
    var m = (a + b) / 2;
    if (m <= Math.min(a, b) || m >= Math.max(a, b)) break;
    var fm = f(m);
    if (!isFinite(fm)) return null;
    if (fm === 0) return m;
    if ((fm < 0) === (fa < 0)) { a = m; fa = fm; } else b = m;
  }
  fa = f(a); fb = f(b);
  if (Math.abs(fa) <= tol && Math.abs(fb) <= tol) return Math.abs(fa) <= Math.abs(fb) ? a : b;
  return null;
}
function doré(g, a, b) {
  var r = (Math.sqrt(5) - 1) / 2, c = b - r * (b - a), d = a + r * (b - a), gc = g(c), gd = g(d);
  for (var k = 0; k < 120 && Math.abs(b - a) > 1e-15 * Math.max(1, Math.abs(a)); k++) {
    if (gc < gd) { b = d; d = c; gd = gc; c = b - r * (b - a); gc = g(c); }
    else { a = c; c = d; gc = gd; d = a + r * (b - a); gd = g(d); }
  }
  return (a + b) / 2;
}
function ajoute(liste, x, eps) {
  for (var i = 0; i < liste.length; i++) if (Math.abs(liste[i] - x) <= eps) return;
  liste.push(x);
}
function racines(f, a, b, N) {
  N = N || 800;
  var E = echantillons(f, a, b, N), xs = E.xs, ys = E.ys, tol = 1e-7 * E.ech, res = [], eps = (b - a) * 1e-7 + 1e-12, i;
  for (i = 0; i <= N; i++) {
    var y0 = ys[i];
    if (y0 === 0) { if (i === 0 || ys[i - 1] !== 0) ajoute(res, xs[i], eps); continue; }
    if (i < N) {
      var y1 = ys[i + 1];
      if (isFinite(y0) && isFinite(y1) && y1 !== 0 && (y0 < 0) !== (y1 < 0)) {
        var x = dicho(f, xs[i], xs[i + 1], y0, tol);
        if (x !== null) ajoute(res, x, eps);
      }
    }
  }
  /* racines « tangentes » (sans changement de signe), ex. x² en 0 */
  for (i = 1; i < N; i++) {
    var p = ys[i - 1], c = ys[i], s = ys[i + 1];
    if (!(isFinite(p) && isFinite(c) && isFinite(s)) || c === 0) continue;
    if ((p < 0) !== (c < 0) || (s < 0) !== (c < 0)) continue;
    if (Math.abs(c) <= Math.abs(p) && Math.abs(c) <= Math.abs(s) && Math.abs(c) < 0.05 * E.ech * Math.max(1e-3, (b - a) / N * 20)) {
      var xm = doré(function (t) { return Math.abs(f(t)); }, xs[i - 1], xs[i + 1]);
      var fm = f(xm);
      if (Math.abs(fm) < 1e-10 * E.ech) {
        /* affinage par la dérivée nulle */
        var xr = affineDerivee(f, xs[i - 1], xs[i + 1], c < 0 ? 'max' : 'min');
        ajoute(res, xr !== null && Math.abs(f(xr)) <= Math.abs(fm) * 10 + 1e-14 ? xr : xm, eps);
      }
    }
  }
  return res.sort(function (u, v) { return u - v; });
}
function derivee(f, x, h) { return (f(x + h) - f(x - h)) / (2 * h); }
function affineDerivee(f, a, b, type) {
  var h = Math.max(1e-9, (b - a) * 1e-6), da = derivee(f, a, h), db = derivee(f, b, h);
  if (!isFinite(da) || !isFinite(db)) return null;
  if (type === 'max' ? !(da > 0 && db < 0) : !(da < 0 && db > 0)) return null;
  for (var k = 0; k < 100; k++) {
    var m = (a + b) / 2; if (m <= a || m >= b) break;
    var dm = derivee(f, m, h);
    if (!isFinite(dm)) return null;
    if ((dm > 0) === (da > 0)) { a = m; da = dm; } else b = m;
  }
  return (a + b) / 2;
}
function extremums(f, a, b, N) {
  N = N || 800;
  var E = echantillons(f, a, b, N), xs = E.xs, ys = E.ys, res = [], eps = (b - a) * 1e-6;
  for (var i = 1; i < N; i++) {
    var p = ys[i - 1], c = ys[i], s = ys[i + 1];
    if (!(isFinite(p) && isFinite(c) && isFinite(s))) continue;
    var type = null;
    if ((c > p && c >= s) || (c >= p && c > s)) type = 'max';
    else if ((c < p && c <= s) || (c <= p && c < s)) type = 'min';
    if (!type) continue;
    var sg = type === 'max' ? -1 : 1;
    var x = affineDerivee(f, xs[i - 1], xs[i + 1], type);
    if (x === null) x = doré(function (t) { var y = f(t); return isFinite(y) ? sg * y : Infinity; }, xs[i - 1], xs[i + 1]);
    var w = xs[i + 1] - xs[i - 1];
    if (x - xs[i - 1] < w * 0.01 || xs[i + 1] - x < w * 0.01) continue;
    var y = f(x), d = w * 0.05, yl = f(x - d), yr = f(x + d);
    if (!isFinite(y) || !isFinite(yl) || !isFinite(yr)) continue;
    if (type === 'max' ? !(y > yl && y > yr) : !(y < yl && y < yr)) continue;
    /* éviter les « faux sommets » au bord d'une discontinuité */
    if (Math.abs(yl - y) > 10 * E.ech + Math.abs(p - c) * 4 || Math.abs(yr - y) > 10 * E.ech + Math.abs(s - c) * 4) continue;
    var dup = false;
    for (var k = 0; k < res.length; k++) if (Math.abs(res[k].x - x) <= eps) dup = true;
    if (!dup) res.push({ x: x, y: y, type: type });
  }
  return res;
}

G.Moteur = {
  ErreurCalc: ErreurCalc, err: err, MSG: MSG, Q: Q, S: S, bgcd: bgcd, extraitCarre: extraitCarre, isqrt: isqrt,
  tokeniser: tokeniser, parse: parse, compile: compile, evaluer: evaluer, calculer: calculer, presenter: presenter,
  variables: variables, contientPi: contientPi, constQ: constQ,
  nombre: nombre, nombreSaisie: nombreSaisie, exposant: exposant, texteExact: texteExact, htmlExact: htmlExact, htmlQ: htmlQ, htmlFrac: htmlFrac, htmlRacine: htmlRacine,
  reconnaitre: reconnaitre, racines: racines, extremums: extremums, FN: FN
};
})(window);
