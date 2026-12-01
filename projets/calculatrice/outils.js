/* Graphix · outils.js — conversions, pourcentages, statistiques, arithmétique, Pythagore, Thalès, fractions */
(function (G) {
'use strict';
var M = G.Moteur, Q = M.Q, S = M.S, UI = G.UI;
var nb = function (x, ch) { return M.nombre(x, { chiffres: ch || 10 }); };
var arr = function (x) { return Number(x.toPrecision(12)); };

/* ======================= LOGIQUE (testable) ======================= */
var UNITES = {
  longueurs: { nom: 'Longueurs', u: [['km', 1000], ['hm', 100], ['dam', 10], ['m', 1], ['dm', 0.1], ['cm', 0.01], ['mm', 0.001], ['µm', 1e-6], ['mile', 1609.344], ['pouce', 0.0254]] },
  masses: { nom: 'Masses', u: [['t', 1e6], ['q', 1e5], ['kg', 1000], ['hg', 100], ['dag', 10], ['g', 1], ['dg', 0.1], ['cg', 0.01], ['mg', 0.001]] },
  aires: { nom: 'Aires', u: [['km²', 1e6], ['ha', 1e4], ['a', 100], ['m²', 1], ['dm²', 0.01], ['cm²', 1e-4], ['mm²', 1e-6]] },
  volumes: { nom: 'Volumes', u: [['m³', 1000], ['hL', 100], ['dm³', 1], ['L', 1], ['dL', 0.1], ['cL', 0.01], ['cm³', 0.001], ['mL', 0.001], ['mm³', 1e-6]] },
  temps: { nom: 'Durées', u: [['s', 1], ['ms', 0.001], ['min', 60], ['h', 3600], ['j', 86400], ['semaine', 604800], ['an (365 j)', 31536000]] },
  vitesses: { nom: 'Vitesses', u: [['km/h', 1 / 3.6], ['m/s', 1], ['m/min', 1 / 60], ['km/s', 1000], ['nœud', 1852 / 3600], ['mph', 1609.344 / 3600]] },
  temperatures: { nom: 'Températures', u: [['°C'], ['°F'], ['K']] },
  donnees: { nom: 'Données', u: [['o', 1], ['bit', 0.125], ['ko', 1e3], ['Mo', 1e6], ['Go', 1e9], ['To', 1e12]] }
};
function versBase(cat, v, u) {
  if (cat === 'temperatures') return u === '°C' ? v : u === '°F' ? (v - 32) * 5 / 9 : v - 273.15;
  return v * UNITES[cat].u.find(function (x) { return x[0] === u; })[1];
}
function depuisBase(cat, v, u) {
  if (cat === 'temperatures') return u === '°C' ? v : u === '°F' ? v * 9 / 5 + 32 : v + 273.15;
  return v / UNITES[cat].u.find(function (x) { return x[0] === u; })[1];
}
function convertir(cat, v, de, vers) { return arr(depuisBase(cat, versBase(cat, v, de), vers)); }
function hms(s) {
  var neg = s < 0; s = Math.abs(s);
  var j = Math.floor(s / 86400); s -= j * 86400;
  var h = Math.floor(s / 3600); s -= h * 3600;
  var m = Math.floor(s / 60); s = arr(s - m * 60);
  if (s >= 60) { s -= 60; m++; }
  var p = [];
  if (j) p.push(j + ' j'); if (h || j) p.push(h + ' h'); p.push(m + ' min'); if (s) p.push(nb(s, 6) + ' s');
  return (neg ? '−' : '') + p.join(' ');
}

/* liste de nombres : « 12 ; 15,5 ; 9 » ou « 12 15.5 9 » ou « 12,15,9 » */
function lireListe(t) {
  t = String(t || '').trim();
  if (!t) return [];
  var morceaux;
  if (!/[;\s]/.test(t) && (t.match(/,/g) || []).length > 1) morceaux = t.split(',');
  else morceaux = t.split(/[;\s]+/);
  return morceaux.filter(function (x) { return x !== ''; }).map(function (x) {
    var v = Number(x.replace(',', '.').replace('−', '-'));
    if (!isFinite(v)) M.err('« ' + x + ' » n’est pas un nombre');
    return v;
  });
}
function statistiques(valeurs, effectifs) {
  if (!valeurs.length) M.err('Entre au moins une valeur');
  var serie = [];
  if (effectifs && effectifs.length) {
    if (effectifs.length !== valeurs.length) M.err('Il faut autant d’effectifs (' + effectifs.length + ') que de valeurs (' + valeurs.length + ')');
    valeurs.forEach(function (v, i) {
      var n = effectifs[i];
      if (!(n >= 0) || Math.round(n) !== n) M.err('Les effectifs doivent être des entiers positifs');
      for (var k = 0; k < n; k++) serie.push(v);
    });
    if (!serie.length) M.err('L’effectif total est nul');
  } else serie = valeurs.slice();
  serie.sort(function (a, b) { return a - b; });
  var N = serie.length, som = 0, i;
  for (i = 0; i < N; i++) som += serie[i];
  var moy = som / N, v2 = 0;
  for (i = 0; i < N; i++) v2 += (serie[i] - moy) * (serie[i] - moy);
  var variance = v2 / N;
  var med = N % 2 ? serie[(N - 1) / 2] : (serie[N / 2 - 1] + serie[N / 2]) / 2;
  var q1 = serie[Math.ceil(N / 4) - 1], q3 = serie[Math.ceil(3 * N / 4) - 1];
  var freq = new Map(); serie.forEach(function (v) { freq.set(v, (freq.get(v) || 0) + 1); });
  var maxf = 0; freq.forEach(function (n) { maxf = Math.max(maxf, n); });
  var modes = []; freq.forEach(function (n, v) { if (n === maxf) modes.push(v); });
  return { N: N, somme: arr(som), moyenne: arr(moy), mediane: arr(med), q1: q1, q3: q3, min: serie[0], max: serie[N - 1], etendue: arr(serie[N - 1] - serie[0]), eiq: arr(q3 - q1), variance: arr(variance), ecartType: arr(Math.sqrt(variance)), modes: maxf > 1 ? modes : [], freq: freq, serie: serie };
}

function pgcdEtapes(a, b) {
  a = BigInt(a); b = BigInt(b);
  if (a < 0n) a = -a; if (b < 0n) b = -b;
  if (a < b) { var t = a; a = b; b = t; }
  var et = [];
  if (b === 0n) return { pgcd: a, etapes: et };
  while (b !== 0n) { var q = a / b, r = a % b; et.push([a, b, q, r]); a = b; b = r; }
  return { pgcd: a, etapes: et };
}
function ppcm(a, b) { a = BigInt(Math.abs(a)); b = BigInt(Math.abs(b)); if (!a || !b) return 0n; return a / M.bgcd(a, b) * b; }
function decomposer(n) {
  n = Math.abs(Math.round(n));
  if (n < 2) return [];
  var f = [], p = 2;
  while (p * p <= n) { if (n % p === 0) { var e = 0; while (n % p === 0) { n /= p; e++; } f.push([p, e]); } p += p === 2 ? 1 : 2; }
  if (n > 1) f.push([n, 1]);
  return f;
}
function decompTexte(f) { return f.map(function (x) { return x[0] + (x[1] > 1 ? M.exposant(x[1]) : ''); }).join(' × '); }
function estPremier(n) { var f = decomposer(n); return n >= 2 && f.length === 1 && f[0][1] === 1; }

/* Pythagore : triangle ABC rectangle en A, hypoténuse [BC]. Lengths given as rationals (Q) or null. */
function pythagore(AB, AC, BC) {
  var n = [AB, AC, BC].filter(function (x) { return x; }).length;
  if (n === 3) {
    var l = [['AB', AB], ['AC', AC], ['BC', BC]].sort(function (u, v) { return Q.cmp(u[1], v[1]); });
    var g = l[2], a = l[0], b = l[1];
    var g2 = Q.mul(g[1], g[1]), s2 = Q.add(Q.mul(a[1], a[1]), Q.mul(b[1], b[1]));
    return { type: 'reciproque', grand: g[0], petits: [a[0], b[0]], g2: g2, s2: s2, a: a, b: b, g: g, rectangle: Q.eq(g2, s2) };
  }
  if (n !== 2) M.err('Entre exactement deux longueurs (ou trois pour la réciproque)');
  if (BC) {
    var c = AB || AC, nomC = AB ? 'AB' : 'AC', autre = AB ? 'AC' : 'AB';
    if (Q.cmp(c, BC) >= 0) M.err('L’hypoténuse BC doit être plus longue que ' + nomC);
    var d2 = Q.sub(Q.mul(BC, BC), Q.mul(c, c));
    return { type: 'cote', inconnu: autre, connu: nomC, carre: d2, val: S.sqrt(S.q(d2)), BC: BC, c: c };
  }
  var h2 = Q.add(Q.mul(AB, AB), Q.mul(AC, AC));
  return { type: 'hyp', carre: h2, val: S.sqrt(S.q(h2)), AB: AB, AC: AC };
}
/* Thalès : AM/AB = AN/AC = MN/BC */
function thales(L) {
  var paires = [['AM', 'AB'], ['AN', 'AC'], ['MN', 'BC']], k = null, ref = null;
  for (var i = 0; i < 3; i++) if (L[paires[i][0]] && L[paires[i][1]]) { k = Q.div(L[paires[i][0]], L[paires[i][1]]); ref = paires[i]; break; }
  if (!k) M.err('Il faut connaître au moins un couple complet : AM et AB, ou AN et AC, ou MN et BC');
  var res = {};
  paires.forEach(function (p) {
    if (p === ref) return;
    if (L[p[0]] && L[p[1]]) { res[p[0] + '/' + p[1]] = { verif: true, ok: Q.eq(Q.div(L[p[0]], L[p[1]]), k) }; return; }
    if (L[p[0]]) res[p[1]] = { val: Q.div(L[p[0]], k), num: [L[p[0]], ref[1]], den: ref[0], petit: p[0] };
    else if (L[p[1]]) res[p[0]] = { val: Q.mul(L[p[1]], k), num: [L[p[1]], ref[0]], den: ref[1], grand: p[1] };
  });
  return { k: k, ref: ref, res: res };
}
function fractionOp(n1, d1, op, n2, d2) {
  var a = Q.make(BigInt(n1), BigInt(d1)), b = Q.make(BigInt(n2), BigInt(d2));
  var r = op === '+' ? Q.add(a, b) : op === '−' ? Q.sub(a, b) : op === '×' ? Q.mul(a, b) : Q.div(a, b);
  return r;
}

/* ======================= INTERFACE ======================= */
function champ(id, label, ph, val, extra) { return '<label class="champ"><span>' + label + '</span><input id="' + id + '" type="text" inputmode="decimal" spellcheck="false" autocomplete="off" placeholder="' + (ph || '') + '" value="' + (val || '') + '"' + (extra || '') + '></label>'; }
function lireQ(id) {
  var t = UI.$('#' + id).value.trim();
  if (!t) return null;
  var r = M.calculer(t, {});
  if (!r.ex || !S.isRat(r.ex)) M.err('« ' + t + ' » : entre un nombre décimal ou une fraction');
  return S.rat(r.ex);
}
function lireV(id) { var t = UI.$('#' + id).value.trim(); if (!t) return null; var r = M.calculer(t, {}); return r.v; }
function brancher(racine, f) {
  var go = function () { try { f(); } catch (e) { var o = racine.querySelector('.res'); if (o) o.innerHTML = '<div class="err">⚠ ' + UI.echap(e.message) + '</div>'; } };
  racine.addEventListener('input', go); racine.addEventListener('change', go); go();
}
var hq = function (q) { return M.htmlQ(q); };
function vq(q) { var h = hq(q); if (!Q.isInt(q)) h += ' <span class="approx">' + (Q.decimalFini(q) && q.d <= 100000n ? '= ' : '≈ ') + nb(Q.num(q)) + '</span>'; return h; }
function vs(s) { var h = M.htmlExact(s); if (!(S.isRat(s) && Q.isInt(S.rat(s)))) h += ' <span class="approx">' + (S.isRat(s) && Q.decimalFini(S.rat(s)) ? '= ' : '≈ ') + nb(S.num(s)) + '</span>'; return h; }

var OUTILS = {
  conversions: { nom: 'Conversions', icone: '⇄', rendre: function (r) {
    var cats = Object.keys(UNITES);
    r.innerHTML = '<div class="ligne-c"><label class="champ"><span>Grandeur</span><select id="cv-cat">' + cats.map(function (c) { return '<option value="' + c + '">' + UNITES[c].nom + '</option>'; }).join('') + '</select></label></div>' +
      '<div class="ligne-c conv">' + champ('cv-v', 'Valeur', '1,5', '1,5') + '<label class="champ"><span>De</span><select id="cv-de"></select></label><button id="cv-inv" class="btn-rond" type="button" aria-label="Inverser">⇄</button><label class="champ"><span>Vers</span><select id="cv-vers"></select></label></div>' +
      '<div class="res"></div>';
    var cat = UI.$('#cv-cat'), de = UI.$('#cv-de'), vers = UI.$('#cv-vers');
    function remplir() {
      var u = UNITES[cat.value].u.map(function (x) { return '<option>' + x[0] + '</option>'; }).join('');
      de.innerHTML = u; vers.innerHTML = u;
      var defs = { longueurs: ['km', 'm'], masses: ['kg', 'g'], aires: ['m²', 'cm²'], volumes: ['m³', 'L'], temps: ['h', 'min'], vitesses: ['km/h', 'm/s'], temperatures: ['°C', '°F'], donnees: ['Go', 'Mo'] }[cat.value];
      de.value = defs[0]; vers.value = defs[1];
    }
    cat.addEventListener('change', remplir); remplir();
    UI.$('#cv-inv').addEventListener('click', function () { var t = de.value; de.value = vers.value; vers.value = t; r.dispatchEvent(new Event('input')); });
    brancher(r, function () {
      var v = lireV('cv-v'), o = r.querySelector('.res');
      if (v === null) { o.innerHTML = ''; return; }
      var c = cat.value, res = convertir(c, v, de.value, vers.value);
      var h = '<div class="gros">' + nb(v) + ' ' + de.value + ' = <b>' + nb(res) + ' ' + vers.value + '</b></div>';
      if (c === 'temps' && Math.abs(versBase(c, v, de.value)) >= 60) h += '<div class="petit">Soit ' + hms(versBase(c, v, de.value)) + '</div>';
      if (c === 'temperatures') h += '<div class="petit">Formules : °F = °C × 9/5 + 32 · K = °C + 273,15</div>';
      else if (c === 'vitesses' && (de.value === 'km/h' || vers.value === 'km/h')) h += '<div class="petit">Astuce : 1 m/s = 3,6 km/h (on multiplie ou on divise par 3,6)</div>';
      h += '<table class="tab-conv"><tbody>' + UNITES[c].u.map(function (u) { return '<tr' + (u[0] === vers.value ? ' class="sel"' : '') + '><td>' + nb(convertir(c, v, de.value, u[0])) + '</td><td>' + u[0] + '</td></tr>'; }).join('') + '</tbody></table>';
      o.innerHTML = h;
    });
  } },
  pourcentages: { nom: 'Pourcentages', icone: '%', rendre: function (r) {
    r.innerHTML = '<div class="seg" id="pc-mode"><button data-m="de" class="actif">t % de V</button><button data-m="evol">Augmenter / baisser</button><button data-m="taux">Taux d’évolution</button><button data-m="avant">Valeur de départ</button><button data-m="succ">Évolutions successives</button></div><div id="pc-ch"></div><div class="res"></div>';
    var mode = 'de', ch = UI.$('#pc-ch');
    function champs() {
      ch.innerHTML = mode === 'de' ? '<div class="ligne-c">' + champ('pc-t', 'Pourcentage t (%)', '15', '15') + champ('pc-v', 'Valeur V', '80', '80') + '</div>'
        : mode === 'evol' ? '<div class="ligne-c">' + champ('pc-v', 'Valeur de départ', '80', '80') + champ('pc-t', 'Évolution (%) : + hausse, − baisse', '-20', '-20') + '</div>'
        : mode === 'taux' ? '<div class="ligne-c">' + champ('pc-v1', 'Valeur de départ V₁', '50', '50') + champ('pc-v2', 'Valeur d’arrivée V₂', '65', '65') + '</div>'
        : mode === 'avant' ? '<div class="ligne-c">' + champ('pc-v', 'Valeur après évolution', '96', '96') + champ('pc-t', 'Évolution subie (%)', '20', '20') + '</div>'
        : '<div class="ligne-c">' + champ('pc-t1', '1re évolution (%)', '20', '20') + champ('pc-t2', '2e évolution (%)', '-20', '-20') + '</div>';
    }
    champs();
    UI.$('#pc-mode').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; mode = b.dataset.m; UI.$$('#pc-mode button').forEach(function (x) { x.classList.toggle('actif', x === b); }); champs(); r.dispatchEvent(new Event('input')); });
    brancher(r, function () {
      var o = r.querySelector('.res'), h = '';
      if (mode === 'de') { var t = lireV('pc-t'), v = lireV('pc-v'); if (t === null || v === null) { o.innerHTML = ''; return; } h = '<div class="calc-l">' + nb(t) + ' % de ' + nb(v) + ' = ' + nb(t) + '/100 × ' + nb(v) + ' = <b>' + nb(arr(t * v / 100)) + '</b></div>'; }
      else if (mode === 'evol') { var v0 = lireV('pc-v'), t0 = lireV('pc-t'); if (v0 === null || t0 === null) { o.innerHTML = ''; return; } var cm = arr(1 + t0 / 100); h = '<div class="calc-l">Coefficient multiplicateur : CM = 1 ' + (t0 >= 0 ? '+ ' : '− ') + nb(Math.abs(t0)) + '/100 = <b>' + nb(cm) + '</b></div><div class="calc-l">' + nb(v0) + ' × ' + nb(cm) + ' = <b>' + nb(arr(v0 * cm)) + '</b></div><div class="petit">' + (t0 >= 0 ? 'Augmenter de ' + nb(t0) + ' %' : 'Baisser de ' + nb(-t0) + ' %') + ', c’est multiplier par ' + nb(cm) + '.</div>'; }
      else if (mode === 'taux') { var a = lireV('pc-v1'), b = lireV('pc-v2'); if (a === null || b === null) { o.innerHTML = ''; return; } if (a === 0) M.err('La valeur de départ ne peut pas être 0'); var tx = arr((b - a) / a * 100); h = '<div class="calc-l">Taux = ' + M.htmlFrac('V₂ − V₁', 'V₁') + ' × 100 = ' + M.htmlFrac(nb(b) + ' − ' + nb(a), nb(a)) + ' × 100 = <b>' + (tx > 0 ? '+' : '') + nb(tx) + ' %</b></div><div class="calc-l">Coefficient multiplicateur : ' + M.htmlFrac('V₂', 'V₁') + ' = ' + nb(arr(b / a)) + '</div><div class="petit">' + (tx > 0 ? 'C’est une hausse.' : tx < 0 ? 'C’est une baisse.' : 'Pas d’évolution.') + '</div>'; }
      else if (mode === 'avant') { var v2 = lireV('pc-v'), t2 = lireV('pc-t'); if (v2 === null || t2 === null) { o.innerHTML = ''; return; } var c2 = arr(1 + t2 / 100); if (c2 === 0) M.err('Une baisse de 100 % ne permet pas de revenir en arrière'); h = '<div class="calc-l">CM = ' + nb(c2) + ' donc valeur de départ = ' + nb(v2) + ' ÷ ' + nb(c2) + ' = <b>' + nb(arr(v2 / c2)) + '</b></div><div class="petit">Piège classique : on ne retire pas ' + nb(Math.abs(t2)) + ' % à la valeur finale, on divise par le coefficient !</div>'; }
      else { var x1 = lireV('pc-t1'), x2 = lireV('pc-t2'); if (x1 === null || x2 === null) { o.innerHTML = ''; return; } var k1 = arr(1 + x1 / 100), k2 = arr(1 + x2 / 100), kg = arr(k1 * k2), tg = arr((kg - 1) * 100); h = '<div class="calc-l">CM global = ' + nb(k1) + ' × ' + nb(k2) + ' = <b>' + nb(kg) + '</b></div><div class="calc-l">Évolution globale : <b>' + (tg > 0 ? '+' : '') + nb(tg) + ' %</b></div><div class="petit">Les pourcentages ne s’additionnent pas : ' + (x1 >= 0 ? '+' : '') + nb(x1) + ' % puis ' + (x2 >= 0 ? '+' : '') + nb(x2) + ' %, ça ne fait pas ' + (x1 + x2 >= 0 ? '+' : '') + nb(arr(x1 + x2)) + ' %.</div>'; }
      o.innerHTML = h;
    });
  } },
  stats: { nom: 'Statistiques', icone: 'σ', rendre: function (r) {
    r.innerHTML = '<label class="champ large"><span>Valeurs (séparées par « ; » ou des espaces)</span><textarea id="st-v" rows="2" spellcheck="false">12 ; 15 ; 9 ; 18 ; 15 ; 11 ; 14 ; 15 ; 7 ; 16</textarea></label>' +
      '<label class="champ large"><span>Effectifs (facultatif, dans le même ordre)</span><input id="st-n" type="text" inputmode="decimal" spellcheck="false" placeholder="ex. 3 ; 5 ; 2"></label><div class="res"></div>';
    brancher(r, function () {
      var o = r.querySelector('.res'), vals = lireListe(UI.$('#st-v').value), eff = lireListe(UI.$('#st-n').value);
      if (!vals.length) { o.innerHTML = '<p class="petit">Entre une série de nombres.</p>'; return; }
      var s = statistiques(vals, eff);
      var lignes = [['Effectif total N', s.N], ['Moyenne', s.moyenne], ['Médiane', s.mediane], ['1er quartile Q₁', s.q1], ['3e quartile Q₃', s.q3], ['Minimum', s.min], ['Maximum', s.max], ['Étendue', s.etendue], ['Écart interquartile', s.eiq], ['Écart-type σ', s.ecartType], ['Variance', s.variance]];
      var h = '<div class="stats-g">' + lignes.map(function (l) { return '<div class="st"><span>' + l[0] + '</span><b>' + nb(l[1], 6) + '</b></div>'; }).join('') + (s.modes.length ? '<div class="st"><span>Mode' + (s.modes.length > 1 ? 's' : '') + '</span><b>' + s.modes.slice(0, 4).map(function (x) { return nb(x, 6); }).join(' ; ') + '</b></div>' : '') + '</div>';
      h += '<div class="graph-stats">' + barres(s) + boite(s) + '</div>';
      h += '<details class="autre"><summary>Comment c’est calculé ?</summary><p>Série rangée : ' + s.serie.slice(0, 60).map(function (x) { return nb(x, 6); }).join(' ; ') + (s.N > 60 ? ' …' : '') + '</p>' +
        '<p><b>Moyenne</b> = somme ÷ N = ' + nb(s.somme, 8) + ' ÷ ' + s.N + ' ≈ ' + nb(s.moyenne, 6) + '</p>' +
        '<p><b>Médiane</b> : N = ' + s.N + (s.N % 2 ? ' est impair, c’est la ' + (s.N + 1) / 2 + 'e valeur.' : ' est pair, c’est la moyenne des ' + s.N / 2 + 'e et ' + (s.N / 2 + 1) + 'e valeurs.') + '</p>' +
        '<p><b>Q₁</b> : N ÷ 4 = ' + nb(s.N / 4) + ' → on prend la ' + Math.ceil(s.N / 4) + 'e valeur. <b>Q₃</b> : 3N ÷ 4 = ' + nb(3 * s.N / 4) + ' → la ' + Math.ceil(3 * s.N / 4) + 'e valeur.</p></details>';
      o.innerHTML = h;
    });
  } },
  arith: { nom: 'PGCD & premiers', icone: '÷', rendre: function (r) {
    r.innerHTML = '<div class="ligne-c">' + champ('ar-a', 'Nombre a', '360', '360', ' inputmode="numeric"') + champ('ar-b', 'Nombre b', '84', '84', ' inputmode="numeric"') + '</div><div class="res"></div>';
    brancher(r, function () {
      var o = r.querySelector('.res'), ta = UI.$('#ar-a').value.trim(), tb = UI.$('#ar-b').value.trim();
      function ent(t) { if (!/^\d{1,15}$/.test(t)) M.err('Entre des nombres entiers positifs (jusqu’à 15 chiffres)'); return Number(t); }
      if (!ta) { o.innerHTML = ''; return; }
      var a = ent(ta), h = '';
      function dec(n) { if (n < 2) return n + ' n’a pas de diviseur premier'; return estPremier(n) ? n + ' est <b>premier</b> !' : n + ' = <b>' + decompTexte(decomposer(n)) + '</b>'; }
      h += '<div class="calc-l">' + dec(a) + '</div>';
      if (tb) {
        var b = ent(tb);
        h += '<div class="calc-l">' + dec(b) + '</div>';
        var p = pgcdEtapes(a, b);
        h += '<div class="etape"><div class="etape-t">Algorithme d’Euclide</div>' + (p.etapes.length ? p.etapes.map(function (e) { return '<div class="etape-m">' + e[0] + ' = ' + e[1] + ' × ' + e[2] + ' + <b>' + e[3] + '</b></div>'; }).join('') : '<div class="etape-m">PGCD(a ; 0) = a</div>') + '<div class="etape-n">Le PGCD est le dernier reste non nul.</div></div>';
        var g = p.pgcd, l = ppcm(a, b);
        h += '<div class="stats-g"><div class="st"><span>PGCD(' + a + ' ; ' + b + ')</span><b>' + g + '</b></div><div class="st"><span>PPCM(' + a + ' ; ' + b + ')</span><b>' + l + '</b></div></div>';
        if (g === 1n) h += '<div class="petit">' + a + ' et ' + b + ' sont <b>premiers entre eux</b>.</div>';
        if (b !== 0) {
          var irr = Q.make(BigInt(a), BigInt(b));
          h += '<div class="calc-l">Fraction irréductible : ' + M.htmlFrac(String(a), String(b)) + ' = ' + (g > 1n ? M.htmlFrac(a + ' ÷ ' + g, b + ' ÷ ' + g) + ' = ' : '') + hq(irr) + '</div>';
        }
      }
      o.innerHTML = h;
    });
  } },
  pythagore: { nom: 'Pythagore', icone: '◺', rendre: function (r) {
    r.innerHTML = '<p class="petit">Triangle ABC rectangle en A (l’hypoténuse est [BC]). Remplis deux longueurs pour trouver la troisième, ou les trois pour tester la réciproque.</p>' +
      '<div class="ligne-c">' + champ('py-ab', 'AB', '3', '3') + champ('py-ac', 'AC', '4', '4') + champ('py-bc', 'BC (hypoténuse)', '?', '') + '</div><div class="geo"><div class="res"></div><div class="fig" id="py-fig"></div></div>';
    brancher(r, function () {
      var o = r.querySelector('.res'), AB = lireQ('py-ab'), AC = lireQ('py-ac'), BC = lireQ('py-bc'), h = '';
      [AB, AC, BC].forEach(function (x) { if (x && x.n <= 0n) M.err('Les longueurs doivent être positives'); });
      var p = pythagore(AB, AC, BC), L = { AB: AB && Q.num(AB), AC: AC && Q.num(AC), BC: BC && Q.num(BC) };
      if (p.type === 'hyp') {
        h = etapes(['Dans le triangle ABC rectangle en A, d’après le théorème de Pythagore :', 'BC² = AB² + AC²', 'BC² = ' + hqp(p.AB) + '² + ' + hqp(p.AC) + '² = ' + hq(Q.mul(p.AB, p.AB)) + ' + ' + hq(Q.mul(p.AC, p.AC)) + ' = ' + hq(p.carre), 'BC = √' + hqp(p.carre) + ' = <b>' + vs(p.val) + '</b>']);
        L.BC = S.num(p.val);
      } else if (p.type === 'cote') {
        var x = p.inconnu;
        h = etapes(['Dans le triangle ABC rectangle en A, d’après le théorème de Pythagore :', 'BC² = AB² + AC²', 'donc ' + x + '² = BC² − ' + p.connu + '²', x + '² = ' + hqp(p.BC) + '² − ' + hqp(p.c) + '² = ' + hq(Q.mul(p.BC, p.BC)) + ' − ' + hq(Q.mul(p.c, p.c)) + ' = ' + hq(p.carre), x + ' = √' + hqp(p.carre) + ' = <b>' + vs(p.val) + '</b>']);
        L[x] = S.num(p.val);
      } else {
        h = etapes(['Le plus grand côté est [' + p.grand + '].', p.grand + '² = ' + hqp(p.g[1]) + '² = ' + hq(p.g2), p.petits[0] + '² + ' + p.petits[1] + '² = ' + hqp(p.a[1]) + '² + ' + hqp(p.b[1]) + '² = ' + hq(p.s2)]) +
          '<div class="concl">' + (p.rectangle ? 'Égalité ! D’après la réciproque du théorème de Pythagore, le triangle est <b>rectangle</b> (l’angle droit est en face de [' + p.grand + ']).' : hq(p.g2) + ' ≠ ' + hq(p.s2) + ' : le triangle <b>n’est pas rectangle</b> (d’après la contraposée du théorème).') + '</div>';
      }
      o.innerHTML = h;
      UI.$('#py-fig').innerHTML = figPythagore(L, p.type === 'reciproque' && !p.rectangle);
    });
  } },
  thales: { nom: 'Thalès', icone: '△', rendre: function (r) {
    r.innerHTML = '<p class="petit">M est sur [AB], N est sur [AC] et les droites (MN) et (BC) sont parallèles. Remplis les longueurs connues.</p>' +
      '<div class="ligne-c trois">' + champ('th-am', 'AM', '', '3') + champ('th-an', 'AN', '', '') + champ('th-mn', 'MN', '', '4') + champ('th-ab', 'AB', '', '5') + champ('th-ac', 'AC', '', '7,5') + champ('th-bc', 'BC', '', '') + '</div><div class="geo"><div class="res"></div><div class="fig" id="th-fig"></div></div>';
    brancher(r, function () {
      var o = r.querySelector('.res'), L = {};
      ['AM', 'AN', 'MN', 'AB', 'AC', 'BC'].forEach(function (k) { L[k] = lireQ('th-' + k.toLowerCase()); if (L[k] && L[k].n <= 0n) M.err('Les longueurs doivent être positives'); });
      if (L.AM && L.AB && Q.cmp(L.AM, L.AB) > 0) M.err('M est sur [AB] : AM doit être plus petit que AB');
      if (L.AN && L.AC && Q.cmp(L.AN, L.AC) > 0) M.err('N est sur [AC] : AN doit être plus petit que AC');
      var t = thales(L), h = [], ref = t.ref;
      h.push('Les droites (MN) et (BC) sont parallèles, M ∈ [AB] et N ∈ [AC], donc d’après le théorème de Thalès :');
      h.push(M.htmlFrac('AM', 'AB') + ' = ' + M.htmlFrac('AN', 'AC') + ' = ' + M.htmlFrac('MN', 'BC'));
      var aff = function (k) { return L[k] ? hq(L[k]) : k; };
      h.push(M.htmlFrac(aff('AM'), aff('AB')) + ' = ' + M.htmlFrac(aff('AN'), aff('AC')) + ' = ' + M.htmlFrac(aff('MN'), aff('BC')));
      var vals = {};
      Object.keys(t.res).forEach(function (k) {
        var x = t.res[k];
        if (x.verif) { h.push('Vérification de ' + k + ' : ' + (x.ok ? 'cohérent ✓' : '<span class="err">⚠ pas cohérent avec les autres longueurs</span>')); return; }
        h.push('<b>' + k + '</b> = ' + M.htmlFrac(hq(x.num[0]) + ' × ' + hq(L[x.num[1]]), hq(L[x.den])) + ' = <b>' + vq(x.val) + '</b>');
        vals[k] = x.val;
      });
      h.push('<span class="petit">(produit en croix avec le rapport ' + M.htmlFrac(ref[0], ref[1]) + ' = ' + vq(t.k) + ')</span>');
      o.innerHTML = etapes(h);
      var F = {}; Object.keys(L).forEach(function (k) { F[k] = L[k] ? Q.num(L[k]) : vals[k] ? Q.num(vals[k]) : null; });
      UI.$('#th-fig').innerHTML = figThales(F, Q.num(t.k));
    });
  } },
  fractions: { nom: 'Fractions', icone: '½', rendre: function (r) {
    r.innerHTML = '<div class="frac-in"><div class="fr-saisie"><input id="fr-n1" type="text" value="3" inputmode="numeric" aria-label="Numérateur 1"><input id="fr-d1" type="text" value="4" inputmode="numeric" aria-label="Dénominateur 1"></div>' +
      '<select id="fr-op" aria-label="Opération"><option>+</option><option>−</option><option>×</option><option>÷</option></select>' +
      '<div class="fr-saisie"><input id="fr-n2" type="text" value="5" inputmode="numeric" aria-label="Numérateur 2"><input id="fr-d2" type="text" value="6" inputmode="numeric" aria-label="Dénominateur 2"></div></div><div class="res"></div>';
    brancher(r, function () {
      var o = r.querySelector('.res'), g = function (id) { var t = UI.$('#' + id).value.trim().replace('−', '-'); if (!/^-?\d{1,12}$/.test(t)) M.err('Entre des entiers (numérateurs et dénominateurs)'); return BigInt(t); };
      var n1 = g('fr-n1'), d1 = g('fr-d1'), n2 = g('fr-n2'), d2 = g('fr-d2'), op = UI.$('#fr-op').value;
      if (!d1 || !d2) M.err('Un dénominateur ne peut pas être 0');
      if (op === '÷' && !n2) M.err('On ne peut pas diviser par 0');
      var F = function (n, d) { return M.htmlFrac(String(n).replace('-', '−'), String(d).replace('-', '−')); };
      var h = [], depart = F(n1, d1) + ' ' + op + ' ' + F(n2, d2);
      if (op === '+' || op === '−') {
        var D = ppcm(Number(d1), Number(d2)), k1 = D / d1, k2 = D / d2;
        if (d1 < 0n || d2 < 0n) D = d1 * d2, k1 = d2, k2 = d1;
        h.push(depart);
        if (k1 !== 1n || k2 !== 1n) {
          h.push('On met au même dénominateur (' + D + ') :');
          h.push('= ' + M.htmlFrac(n1 + ' × ' + k1, d1 + ' × ' + k1) + ' ' + op + ' ' + M.htmlFrac(n2 + ' × ' + k2, d2 + ' × ' + k2) + ' = ' + F(n1 * k1, D) + ' ' + op + ' ' + F(n2 * k2, D));
        }
        var num = op === '+' ? n1 * k1 + n2 * k2 : n1 * k1 - n2 * k2;
        h.push('= ' + F(num, D));
        var fin = Q.make(num, D); if (!(fin.n === num && fin.d === D)) h.push('= ' + hq(fin) + ' &nbsp;<span class="petit">(on simplifie par ' + M.bgcd(num, D) + ')</span>');
      } else if (op === '×') {
        h.push(depart + ' = ' + M.htmlFrac(n1 + ' × ' + n2, d1 + ' × ' + d2) + ' = ' + F(n1 * n2, d1 * d2));
        var f2 = Q.make(n1 * n2, d1 * d2); if (!(f2.n === n1 * n2 && f2.d === d1 * d2)) h.push('= ' + hq(f2) + ' &nbsp;<span class="petit">(simplifié)</span>');
      } else {
        h.push(depart + ' = ' + F(n1, d1) + ' × ' + F(d2, n2) + ' &nbsp;<span class="petit">(diviser, c’est multiplier par l’inverse)</span>');
        h.push('= ' + M.htmlFrac(n1 + ' × ' + d2, d1 + ' × ' + n2) + ' = ' + F(n1 * d2, d1 * n2));
        var f3 = Q.make(n1 * d2, d1 * n2); if (!(f3.n === n1 * d2 && f3.d === d1 * n2)) h.push('= ' + hq(f3) + ' &nbsp;<span class="petit">(simplifié)</span>');
      }
      var r0 = fractionOp(n1, d1, op, n2, d2), extra = '';
      if (!Q.isInt(r0) && Q.cmp(Q.abs(r0), Q.UN) > 0) { var e = Q.floor(Q.abs(r0)), reste = Q.sub(Q.abs(r0), Q.int(e)); extra = ' &nbsp;·&nbsp; ' + (r0.n < 0n ? '−(' : '') + e + ' + ' + hq(reste) + (r0.n < 0n ? ')' : ''); }
      o.innerHTML = etapes(h) + '<div class="concl">Résultat : <b>' + vq(r0) + '</b>' + extra + '</div>';
    });
  } }
};
function hqp(q) { return q.n < 0n ? '(' + hq(q) + ')' : hq(q); }
function etapes(l) { return '<div class="etape">' + l.map(function (x) { return '<div class="etape-m">' + x + '</div>'; }).join('') + '</div>'; }

/* ---------- graphiques statistiques (SVG) ---------- */
function barres(s) {
  var vals = Array.from(s.freq.keys()).sort(function (a, b) { return a - b; }), W = 340, H = 170, pad = 26;
  var groupes;
  if (vals.length > 24) {
    var k = 10, lo = s.min, w = (s.max - s.min) / k || 1; groupes = [];
    for (var i = 0; i < k; i++) groupes.push({ l: nb(arr(lo + i * w), 3), n: 0 });
    s.serie.forEach(function (v) { groupes[Math.min(k - 1, Math.floor((v - lo) / w))].n++; });
  } else groupes = vals.map(function (v) { return { l: nb(v, 4), n: s.freq.get(v) }; });
  var mx = Math.max.apply(null, groupes.map(function (g) { return g.n; })), bw = (W - pad * 2) / groupes.length;
  var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" class="svg-stat" role="img" aria-label="Diagramme des effectifs"><text x="' + W / 2 + '" y="13" text-anchor="middle" class="t">Effectifs</text>';
  groupes.forEach(function (g, i) {
    var h = (H - 58) * g.n / mx, x = pad + i * bw + bw * 0.18, y = H - 26 - h;
    svg += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + (bw * 0.64).toFixed(1) + '" height="' + h.toFixed(1) + '" rx="3" fill="url(#gb)"><animate attributeName="height" from="0" to="' + h.toFixed(1) + '" dur=".5s"/><animate attributeName="y" from="' + (H - 26) + '" to="' + y.toFixed(1) + '" dur=".5s"/></rect>';
    if (groupes.length <= 16 || i % 2 === 0) svg += '<text x="' + (x + bw * 0.32).toFixed(1) + '" y="' + (H - 11) + '" text-anchor="middle" class="l">' + g.l + '</text>';
    svg += '<text x="' + (x + bw * 0.32).toFixed(1) + '" y="' + (y - 4).toFixed(1) + '" text-anchor="middle" class="n">' + g.n + '</text>';
  });
  return svg + '<defs><linearGradient id="gb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f472b6"/><stop offset="1" stop-color="#7c3aed"/></linearGradient></defs><line x1="' + pad + '" x2="' + (W - pad) + '" y1="' + (H - 26) + '" y2="' + (H - 26) + '" stroke="#a99bc9"/></svg>';
}
function boite(s) {
  var W = 340, H = 110, a = 24, b = W - 24, lo = s.min, hi = s.max, sp = hi - lo || 1;
  var X = function (v) { return (a + (v - lo) / sp * (b - a)).toFixed(1); }, y = 52;
  var t = function (v, lbl, yy) { return '<text x="' + X(v) + '" y="' + yy + '" text-anchor="middle" class="l">' + lbl + '</text>'; };
  return '<svg viewBox="0 0 ' + W + ' ' + H + '" class="svg-stat" role="img" aria-label="Diagramme en boîte"><text x="' + W / 2 + '" y="13" text-anchor="middle" class="t">Diagramme en boîte</text>' +
    '<line x1="' + X(lo) + '" x2="' + X(s.q1) + '" y1="' + y + '" y2="' + y + '" stroke="#c4b5fd" stroke-width="2"/><line x1="' + X(s.q3) + '" x2="' + X(hi) + '" y1="' + y + '" y2="' + y + '" stroke="#c4b5fd" stroke-width="2"/>' +
    '<line x1="' + X(lo) + '" x2="' + X(lo) + '" y1="' + (y - 10) + '" y2="' + (y + 10) + '" stroke="#c4b5fd" stroke-width="2"/><line x1="' + X(hi) + '" x2="' + X(hi) + '" y1="' + (y - 10) + '" y2="' + (y + 10) + '" stroke="#c4b5fd" stroke-width="2"/>' +
    '<rect x="' + X(s.q1) + '" y="' + (y - 18) + '" width="' + (X(s.q3) - X(s.q1)).toFixed(1) + '" height="36" rx="4" fill="rgba(168,85,247,.28)" stroke="#a855f7" stroke-width="2"/>' +
    '<line x1="' + X(s.mediane) + '" x2="' + X(s.mediane) + '" y1="' + (y - 18) + '" y2="' + (y + 18) + '" stroke="#f472b6" stroke-width="3"/>' +
    t(lo, 'min ' + nb(lo, 4), y + 36) + t(hi, 'max ' + nb(hi, 4), y + 36) + t(s.q1, 'Q₁ ' + nb(s.q1, 4), y - 24) + t(s.q3, 'Q₃ ' + nb(s.q3, 4), y - 24) + '<text x="' + X(s.mediane) + '" y="' + (y + 50) + '" text-anchor="middle" class="m">Me ' + nb(s.mediane, 4) + '</text></svg>';
}
/* ---------- figures géométriques (SVG à l'échelle) ---------- */
function figPythagore(L, pasDroit) {
  var ab = L.AB || 3, ac = L.AC || 4;
  if (!L.AB && L.BC && L.AC) ab = Math.sqrt(Math.max(0, L.BC * L.BC - ac * ac)) || 3;
  if (!L.AC && L.BC && L.AB) ac = Math.sqrt(Math.max(0, L.BC * L.BC - ab * ab)) || 4;
  var W = 260, H = 200, k = Math.min(170 / ac, 140 / ab), A = [40, 170], B = [40, 170 - ab * k], C = [40 + ac * k, 170];
  var et = function (p, q, t, dx, dy) { return '<text x="' + ((p[0] + q[0]) / 2 + dx).toFixed(1) + '" y="' + ((p[1] + q[1]) / 2 + dy).toFixed(1) + '" class="lg" text-anchor="middle">' + t + '</text>'; };
  var lg = function (v) { return v ? nb(v, 4) : '?'; };
  return '<svg viewBox="0 0 ' + W + ' ' + H + '" class="svg-geo" role="img" aria-label="Triangle ABC rectangle en A">' +
    '<polygon points="' + [A, B, C].map(function (p) { return p.map(function (x) { return x.toFixed(1); }).join(','); }).join(' ') + '" fill="rgba(168,85,247,.16)" stroke="#a855f7" stroke-width="2.5" stroke-linejoin="round"/>' +
    (pasDroit ? '' : '<path d="M' + A[0] + ' ' + (A[1] - 14) + ' h14 v14" fill="none" stroke="#f472b6" stroke-width="2"/>') +
    '<text x="' + (A[0] - 14) + '" y="' + (A[1] + 14) + '" class="pt">A</text><text x="' + (B[0] - 14) + '" y="' + (B[1] + 4) + '" class="pt">B</text><text x="' + (C[0] + 4) + '" y="' + (C[1] + 14) + '" class="pt">C</text>' +
    et(A, B, lg(L.AB), -22, 4) + et(A, C, lg(L.AC), 0, 18) + et(B, C, lg(L.BC), 16, -8) + '</svg>';
}
function figThales(F, k) {
  var ab = F.AB || 5, ac = F.AC || 6, W = 280, H = 210;
  if (!isFinite(k) || k <= 0 || k >= 1) k = Math.min(0.85, Math.max(0.15, k || 0.5));
  var A = [30, 105], ang = 0.55, sc = 220 / Math.max(ab, ac);
  var B = [A[0] + ab * sc * Math.cos(-ang), A[1] + ab * sc * Math.sin(-ang)], C = [A[0] + ac * sc * Math.cos(ang), A[1] + ac * sc * Math.sin(ang)];
  var Mp = [A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k], N = [A[0] + (C[0] - A[0]) * k, A[1] + (C[1] - A[1]) * k];
  var pt = function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); };
  var l = function (v) { return v ? nb(v, 4) : '?'; };
  return '<svg viewBox="0 0 ' + W + ' ' + H + '" class="svg-geo" role="img" aria-label="Configuration de Thalès">' +
    '<polygon points="' + pt(A) + ' ' + pt(B) + ' ' + pt(C) + '" fill="rgba(168,85,247,.12)" stroke="#a855f7" stroke-width="2.4" stroke-linejoin="round"/>' +
    '<line x1="' + Mp[0].toFixed(1) + '" y1="' + Mp[1].toFixed(1) + '" x2="' + N[0].toFixed(1) + '" y2="' + N[1].toFixed(1) + '" stroke="#f472b6" stroke-width="2.6"/>' +
    '<text x="' + (A[0] - 18) + '" y="' + (A[1] + 5) + '" class="pt">A</text><text x="' + (B[0] + 4) + '" y="' + (B[1] + 2) + '" class="pt">B</text><text x="' + (C[0] + 4) + '" y="' + (C[1] + 10) + '" class="pt">C</text>' +
    '<text x="' + (Mp[0] - 4) + '" y="' + (Mp[1] - 8) + '" class="pt">M</text><text x="' + (N[0] - 4) + '" y="' + (N[1] + 20) + '" class="pt">N</text>' +
    '<text x="' + ((Mp[0] + N[0]) / 2 + 8) + '" y="' + ((Mp[1] + N[1]) / 2) + '" class="lg">' + l(F.MN) + '</text>' +
    '<text x="' + ((B[0] + C[0]) / 2 + 10) + '" y="' + ((B[1] + C[1]) / 2) + '" class="lg">' + l(F.BC) + '</text>' +
    '<text x="' + ((A[0] + Mp[0]) / 2 - 6) + '" y="' + ((A[1] + Mp[1]) / 2 - 8) + '" class="lg">' + l(F.AM) + '</text>' +
    '<text x="' + ((A[0] + N[0]) / 2 - 6) + '" y="' + ((A[1] + N[1]) / 2 + 20) + '" class="lg">' + l(F.AN) + '</text>' +
    '<text x="' + (W - 8) + '" y="' + (H - 8) + '" text-anchor="end" class="petit-svg">AB = ' + l(F.AB) + ' · AC = ' + l(F.AC) + '</text></svg>';
}

function OngletOutils() {
  var self = this, nav = UI.$('#outils-nav');
  this.cont = UI.$('#outil-contenu');
  Object.keys(OUTILS).forEach(function (k) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'outil-btn'; b.dataset.o = k;
    b.innerHTML = '<span class="ic">' + OUTILS[k].icone + '</span>' + OUTILS[k].nom;
    b.addEventListener('click', function () { self.ouvrir(k); });
    nav.appendChild(b);
  });
  this.ouvrir(UI.stock.lire('outil', 'conversions'));
}
OngletOutils.prototype.ouvrir = function (k) {
  if (!OUTILS[k]) k = 'conversions';
  UI.$$('.outil-btn').forEach(function (b) { b.classList.toggle('actif', b.dataset.o === k); });
  var d = document.createElement('div'); d.className = 'outil anim-in';
  d.innerHTML = '';
  this.cont.innerHTML = '<h2 class="outil-t">' + OUTILS[k].nom + '</h2>';
  this.cont.appendChild(d);
  OUTILS[k].rendre(d);
  UI.stock.ecrire('outil', k);
};

G.Outils = { UNITES: UNITES, convertir: convertir, hms: hms, lireListe: lireListe, statistiques: statistiques, pgcdEtapes: pgcdEtapes, ppcm: ppcm, decomposer: decomposer, decompTexte: decompTexte, estPremier: estPremier, pythagore: pythagore, thales: thales, fractionOp: fractionOp };
G.OngletOutils = OngletOutils;
})(window);
