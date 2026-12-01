/* Graphix · tests.js — batterie de tests (ouvrir index.html?test=1) */
(function (G) {
'use strict';
function lancer() {
  var M = G.Moteur, Sv = G.Solveur, O = G.Outils, Q = M.Q, S = M.S;
  var ok = 0, total = 0, echecs = [], cats = {};
  function proche(a, b, tol) { if (Number.isNaN(a) && Number.isNaN(b)) return true; if (a === b) return true; return Math.abs(a - b) <= (tol || 1e-9) * Math.max(1, Math.abs(b)); }
  function test(cat, nom, f) {
    total++; cats[cat] = cats[cat] || [0, 0]; cats[cat][1]++;
    var r;
    try { r = f(); } catch (e) { r = 'exception : ' + (e && e.message); }
    if (r === true) { ok++; cats[cat][0]++; } else echecs.push('[' + cat + '] ' + nom + ' → ' + r);
  }
  function val(expr, attendu, ctx) {
    test('calcul', expr + ' = ' + attendu, function () { var r = M.calculer(expr, ctx || { deg: true }); return proche(r.v, attendu) || 'obtenu ' + r.v; });
  }
  function erreur(expr, morceau, ctx) {
    test('erreurs', '« ' + expr + ' » → « ' + morceau + ' »', function () {
      try { var r = M.calculer(expr, ctx || { deg: true }); return 'pas d’erreur (valeur ' + r.v + ')'; }
      catch (e) { return (e instanceof M.ErreurCalc && e.message.indexOf(morceau) >= 0) || 'message : ' + e.message; }
    });
  }
  function exact(expr, attendu, ctx) {
    test('exact', expr + ' = ' + attendu, function () { var r = M.calculer(expr, ctx || { deg: true }); var t = r.ex ? M.texteExact(r.ex) : null; return t === attendu || 'obtenu ' + t + ' (≈ ' + r.v + ')'; });
  }
  var RAD = { deg: false }, DEG = { deg: true };

  /* ---------- priorités, signes, implicite ---------- */
  val('1+2*3', 7); val('(1+2)*3', 9); val('2^3^2', 512); val('-2^2', -4); val('(-2)^2', 4); val('−2²', -4);
  val('2^-1', 0.5); val('2*-3', -6); val('2--3', 5); val('-3!', -6); val('3!', 6); val('0!', 1); val('10/4', 2.5);
  val('7-2-1', 4); val('8/2/2', 2); val('2^2^0', 2); val('-(-3)', 3); val('+5', 5); val('2*(3+4)^2', 98); val('100/10*10', 100);
  val('2(3+1)', 8); val('(1+1)(2+2)', 8); val('2π', 2 * Math.PI); val('3√4', 6); val('√4√9', 6); val('2sin(30)', 1);
  val('|−3|', 3); val('|2−5|+1', 4); val('2|−3|', 6); val('||−2|−5|', 3); val('√16', 4); val('√(9+16)', 5); val('√2²', 2);
  val('2³', 8); val('5²−3²', 16); val('2×3', 6); val('6÷3', 2); val('2·3', 6); val('5:2', 2.5); val('2**3', 8); val('[2+1]×2', 6);
  val('sin30', 0.5); val('ln e', 1); val('2e', 2 * Math.E); val('e', Math.E); val('π', Math.PI); val('pi', Math.PI);
  /* décimaux à la française, pourcentages */
  val('2,5+1,5', 4); val('0,1+0,2', 0.3); val('1,5×2', 3); val('3.25', 3.25); val('1 000+1', 1001); val(',5+1', 1.5);
  val('50%', 0.5); val('200×15%', 30); val('10%×10%', 0.01);
  /* fonctions */
  val('sin(30)', 0.5); val('cos(60)', 0.5); val('tan(45)', 1); val('sin(90)', 1); val('cos(180)', -1); val('sin(−30)', -0.5);
  val('asin(0,5)', 30); val('acos(0)', 90); val('atan(1)', 45); val('arcsin(1)', 90);
  val('sin(π/6)', 0.5, RAD); val('cos(π)', -1, RAD); val('sin(1)', Math.sin(1), RAD); val('atan(1)', Math.PI / 4, RAD); val('cos(2π/3)', -0.5, RAD); val('sin(30)', Math.sin(30), RAD);
  val('ln(e)', 1); val('ln(e^3)', 3); val('log(1000)', 3); val('log(8;2)', 3); val('log(8, 2)', 3); val('arrondi(2,345)', 2); val('arrondi(2,345;1)', 2.3); val('√(6,25)', 2.5); val('racine(15,625;3)', 2.5); val('exp(0)', 1); val('ln(1)', 0); val('exp(1)', Math.E); val('log(0,01)', -2); val('ln(2)', Math.LN2);
  val('ent(3,7)', 3); val('ent(−3,2)', -4); val('arrondi(3,14159;2)', 3.14); val('round(2,5)', 3); val('arrondi(−2,5)', -3); val('ceil(2,1)', 3); val('floor(−0,5)', -1);
  val('pgcd(12;18)', 6); val('pgcd(12,18)', 6); val('ppcm(4;6)', 12); val('max(1,5;2)', 2); val('max(1,5)', 5); val('min(3;−2;7)', -2);
  val('mod(17;5)', 2); val('racine(8;3)', 2); val('∛27', 3); val('cbrt(−8)', -2); val('(−8)^(1/3)', -2); val('sqrt(2)', Math.SQRT2);
  val('abs(−7)', 7); val('signe(−4)', -1); val('fact(5)', 120); val('5!', 120); val('2^0,5', Math.SQRT2); val('10^−3', 0.001);
  val('ans×2', 10, { deg: true, vars: { ans: M.calculer('5', {}) } }); val('ans²', 25, { deg: true, vars: { ans: M.calculer('−5', {}) } });
  val('f(2)+1', 5, { deg: true, fonctions: { f: function (x) { return x * x; } } }); val('f\'(3)', 6, { deg: true, fonctions: { f: function (x) { return x * x; } } });

  /* ---------- erreurs en français ---------- */
  erreur('(1+2', 'parenthèse fermante'); erreur('2×(3+(4−1)', 'parenthèse fermante'); erreur('1+2)', 'en trop'); erreur('', 'vide'); erreur('3+', 'après');
  erreur('*3', 'avant'); erreur('3*/2', 'Deux opérateurs'); erreur('1/0', 'Division par zéro'); erreur('5/(2−2)', 'Division par zéro');
  erreur('√(−4)', 'négatif'); erreur('ln(0)', 'logarithme'); erreur('log(−1)', 'logarithme'); erreur('(−1)!', 'factorielle'); erreur('2,5!', 'factorielle');
  erreur('tan(90)', 'n’existe pas'); erreur('tan(π/2)', 'n’existe pas', RAD); erreur('foo', 'Variable inconnue'); erreur('2 3', 'Il manque un opérateur');
  erreur('3 = 3', 'Pas besoin'); erreur('|3', 'barre'); erreur('()', 'vides'); erreur('3$', 'Caractère inconnu'); erreur('asin(2)', 'entre −1 et 1');
  erreur('log(5;1)', 'base'); erreur('0^0', 'pas défini'); erreur('1,2,3', 'deux virgules'); erreur('sin()', 'argument'); erreur('x+1', 'n’a pas de valeur');
  erreur('0^(−1)', 'Division par zéro'); erreur('(−4)^0,5', 'puissance non entière'); erreur('171!', 'trop grande'); erreur('ans+1', 'vide'); erreur('pgcd(2,5;3)', 'entiers');
  erreur('log(1;2;3)', 'attend'); erreur('2+(', 'parenthèse'); erreur('3 < 4', 'comparaison');

  /* ---------- valeurs exactes ---------- */
  exact('3/4', '3/4'); exact('1/3+1/6', '1/2'); exact('0,75', '3/4'); exact('√12', '2√3'); exact('√8/2', '√2'); exact('√(1/2)', '√2/2');
  exact('cos(30)', '√3/2'); exact('sin(45)', '√2/2'); exact('tan(30)', '√3/3'); exact('sin(15)', '(−√2 + √6)/4'); exact('tan(15)', '2 − √3'); exact('cos(135)', '−√2/2');
  exact('(1+√5)/2', '(1 + √5)/2'); exact('√2×√3', '√6'); exact('1/√2', '√2/2'); exact('2^10', '1024'); exact('(2/3)^2', '4/9'); exact('(−8)^(2/3)', '4');
  exact('4^(1/2)', '2'); exact('8^(−1/3)', '1/2'); exact('15!', '1307674368000'); exact('25!', '15511210043330985984000000'); exact('1/(1+√2)', '−1 + √2');
  exact('(1+√2)(1−√2)', '−1'); exact('√2×√2', '2'); exact('cos(π/4)', '√2/2', RAD); exact('sin(2π/3)', '√3/2', RAD); exact('√50+√18', '8√2'); exact('(√3)^3', '3√3');
  exact('2/3 − 1/4', '5/12'); exact('0,1+0,2', '3/10'); exact('1,5^2', '9/4'); exact('√(0,25)', '1/2'); exact('2^−2', '1/4'); exact('3×(1/3)', '1');
  test('exact', 'présentation 0,1+0,2 → 3/10 = 0,3', function () { var p = M.presenter(M.calculer('0,1+0,2', DEG)); return (p.exact === '3/10' && p.egal && p.dec === '0,3') || JSON.stringify(p); });
  test('exact', 'présentation π/2 (radians)', function () { var p = M.presenter(M.calculer('π/2', RAD)); return p.exact === 'π/2' || p.exact; });
  test('exact', 'présentation 2√3 ≈ 3,464101615', function () { var p = M.presenter(M.calculer('√12', DEG)); return (p.exact === '2√3' && !p.egal && p.dec === '3,464101615') || JSON.stringify(p); });
  test('exact', 'présentation entier → pas de double affichage', function () { var p = M.presenter(M.calculer('6×7', DEG)); return (p.exact === null && p.dec === '42') || JSON.stringify(p); });
  test('exact', 'grand entier 2^100 exact', function () { var p = M.presenter(M.calculer('2^100', DEG)); return p.exact === '1 267 650 600 228 229 401 496 703 205 376' || p.exact; });

  /* ---------- affichage des nombres ---------- */
  [[1234567.891, '1 234 567,891'], [0.1 + 0.2, '0,3'], [1e15, '1 × 10¹⁵'], [-0.5, '−0,5'], [2 / 3, '0,6666666667'], [1234, '1234'], [0.000001234, '0,000001234'], [1.234e-7, '1,234 × 10⁻⁷'], [100, '100']].forEach(function (c) {
    test('affichage', String(c[0]), function () { var t = M.nombre(c[0]); return t === c[1] || 'obtenu « ' + t + ' »'; });
  });

  /* ---------- compilation (graphes) ---------- */
  [['2x+1', { x: 3 }, 7], ['x²', { x: -3 }, 9], ['xsin(x)', { x: Math.PI / 2 }, Math.PI / 2], ['3(x+1)', { x: 1 }, 6], ['x^(1/3)', { x: -8 }, -2], ['ax²+b', { a: 2, b: 1, x: 3 }, 19],
    ['|x|', { x: -2 }, 2], ['e^x', { x: 1 }, Math.E], ['2^x', { x: 3 }, 8], ['sqrt(x)', { x: -1 }, NaN], ['1/x', { x: 0 }, Infinity], ['x(x−1)', { x: 3 }, 6], ['−x²', { x: 2 }, -4], ['2x³−x', { x: 2 }, 14],
    ['sin(x)cos(x)', { x: 0.3 }, Math.sin(0.3) * Math.cos(0.3)], ['ln(x)/x', { x: Math.E }, 1 / Math.E], ['x^(2/3)', { x: -8 }, 4]].forEach(function (c) {
    test('graphe', c[0] + ' ' + JSON.stringify(c[1]), function () { var f = M.compile(M.parse(c[0])); var r = f(c[1]); return proche(r, c[2]) || 'obtenu ' + r; });
  });
  /* ---------- analyse numérique ---------- */
  function liste(a, b, tol) { if (a.length !== b.length) return 'obtenu [' + a.join(' ; ') + ']'; for (var i = 0; i < a.length; i++) if (!proche(a[i], b[i], tol || 1e-9)) return 'obtenu [' + a.join(' ; ') + ']'; return true; }
  test('numérique', 'racines de x²−2', function () { return liste(M.racines(function (x) { return x * x - 2; }, -5, 5), [-Math.SQRT2, Math.SQRT2]); });
  test('numérique', 'racine double de x²', function () { return liste(M.racines(function (x) { return x * x; }, -3, 3.1), [0], 1e-6); });
  test('numérique', 'tan n’a pas de racine en π/2', function () { return liste(M.racines(Math.tan, 1, 2), []); });
  test('numérique', '1/x n’a pas de racine', function () { return liste(M.racines(function (x) { return 1 / x; }, -2, 2.3), []); });
  test('numérique', 'saut de ent(x)−0,5', function () { return liste(M.racines(function (x) { return Math.floor(x) - 0.5; }, -2, 2.2), []); });
  test('numérique', 'plateau de ent(x) : une seule racine marquée', function () { return M.racines(Math.floor, -0.37, 3.3).length === 1 || String(M.racines(Math.floor, -0.37, 3.3).length); });
  test('numérique', 'racines de sin sur [−1 ; 7]', function () { return liste(M.racines(Math.sin, -1, 7), [0, Math.PI, 2 * Math.PI]); });
  test('numérique', 'minimum de x²−2x', function () { var e = M.extremums(function (x) { return x * x - 2 * x; }, -4, 5); return (e.length === 1 && e[0].type === 'min' && proche(e[0].x, 1, 1e-7) && proche(e[0].y, -1)) || JSON.stringify(e); });
  test('numérique', 'extremums de sin', function () { var e = M.extremums(Math.sin, 0, 6); return (e.length === 2 && e[0].type === 'max' && proche(e[0].x, Math.PI / 2, 1e-7) && e[1].type === 'min' && proche(e[1].x, 3 * Math.PI / 2, 1e-7)) || JSON.stringify(e); });
  test('numérique', 'pas d’extremum fantôme pour tan', function () { var e = M.extremums(Math.tan, -3, 3); return e.length === 0 || JSON.stringify(e); });
  test('numérique', 'pas d’extremum pour ent(x)', function () { var e = M.extremums(Math.floor, -3, 3.3); return e.length === 0 || JSON.stringify(e); });
  [[Math.SQRT2, '√2'], [1 / 3, '1/3'], [(1 + Math.sqrt(5)) / 2, '(1 + √5)/2'], [Math.PI / 3, 'π/3'], [-0.75, '−3/4'], [Math.sqrt(3) / 2, '√3/2'], [2 - Math.sqrt(3), '2 − √3']].forEach(function (c) {
    test('numérique', 'reconnaître ' + c[1], function () { var r = M.reconnaitre(c[0]); return (r && r.texte === c[1]) || 'obtenu ' + (r && r.texte); });
  });
  test('numérique', 'pas de reconnaissance farfelue pour 0,1234567891', function () { return M.reconnaitre(0.1234567891) === null || M.reconnaitre(0.1234567891).texte; });

  /* ---------- équations ---------- */
  function eq(t, sols, morceau, tol) {
    test('équations', t, function () {
      var r = Sv.resoudre(t);
      var l = liste(r.sols, sols, tol || 1e-9); if (l !== true) return l;
      if (morceau && r.html.replace(/<[^>]+>/g, '').indexOf(morceau) < 0) return 'texte sans « ' + morceau + ' »';
      return true;
    });
  }
  eq('3x + 5 = 2x − 7', [-12], 'S = { −12 }'); eq('2x = 5', [2.5], '2,5'); eq('2x² + 3x − 5 = 0', [-2.5, 1], 'Δ = 9 + 40 = 49');
  eq('x² − 4x + 4 = 0', [2], 'Δ = 0'); eq('x² + x + 1 = 0', [], 'pas de solution réelle'); eq('x² − 2 = 0', [-Math.SQRT2, Math.SQRT2], '√2');
  eq('(2x+1)(x−3) = 0', [-0.5, 3], 'produit nul'); eq('3x + 1 = 3x + 2', [], 'pas de solution'); eq('2(x+1) = 2x + 2', [], 'infinité de solutions');
  eq('x² = 9', [-3, 3]); eq('x² + 3x = 0', [-3, 0], 'factorise'); eq('1/2 x + 1/3 = 5/6', [1]); eq('x² + 1 = 0', [], 'pas de solution');
  eq('x² − 5x + 6 = 0', [2, 3], 'Δ = 25 − 24 = 1'); eq('−x² + 2x + 3 = 0', [-1, 3]); eq('x² − 2x − 1 = 0', [1 - Math.SQRT2, 1 + Math.SQRT2], '1 − √2');
  eq('x(x+1) = x² + 3', [3], 's’éliminent'); eq('5 = 2t + 1', [2]); eq('(x−1)² = 0', [1]); eq('4(x − 1) − 3 = 2x + 1', [4]);
  eq('2x + 3 > 7', [2], ']2 ; +∞['); eq('−3x ≤ 6', [-2], 'change le sens'); eq('x² − 5x + 6 > 0', [2, 3], '∪'); eq('x² + 1 < 0', [], 'S = ∅');
  eq('cos(x) = x', [0.7390851332151607], '0,7390851332', 1e-9); eq('x³ − x = 0', [-1, 0, 1]); eq('x^3 = 8', [2]); eq('x³ = 2', [Math.cbrt(2)], null, 1e-9);
  test('équations', '3 = 3 sans inconnue', function () { return Sv.resoudre('3 = 3').html.indexOf('vraie') >= 0 || 'non'; });
  test('équations', 'deux inconnues → message', function () { try { Sv.resoudre('x + y = 2'); return 'pas d’erreur'; } catch (e) { return e.message.indexOf('Système') >= 0 || e.message; } });
  function sys(a, b, attendu, cx, cy, morceau) {
    test('systèmes', a + ' ; ' + b, function () {
      var r = Sv.systeme(a, b);
      if (r.type !== attendu) return 'type ' + r.type;
      if (attendu === 'unique' && !(proche(r.x, cx) && proche(r.y, cy))) return 'obtenu (' + r.x + ' ; ' + r.y + ')';
      if (morceau && r.html.replace(/<[^>]+>/g, '').indexOf(morceau) < 0) return 'texte sans « ' + morceau + ' »';
      return true;
    });
  }
  sys('2x + 3y = 7', 'x − y = 1', 'unique', 2, 1, 'substitution'); sys('3x + 2y = 12', '5x − 4y = 9', 'unique', 3, 1.5, 'combinaison');
  sys('x + y = 3', '2x + 2y = 6', 'infinie', 0, 0, 'infinité'); sys('x + y = 3', 'x + y = 5', 'aucune', 0, 0, 'aucune solution');
  sys('y = 2x − 1', 'y = −x + 5', 'unique', 2, 3); sys('2x = 4', 'x + y = 5', 'unique', 2, 3); sys('2x + 4y = 5', '3x − 5y = 2', 'unique', 33 / 22, 11 / 22);
  sys('0,5x + y = 2', 'x − 0,5y = 1,5', 'unique', 2, 1); sys('3x + 5y = 1', '2x + 7y = −3', 'unique', 2, -1, 'Vérification');
  test('systèmes', 'erreur si x²', function () { try { Sv.systeme('x² + y = 1', 'x + y = 2'); return 'pas d’erreur'; } catch (e) { return e.message.indexOf('premier degré') >= 0 || e.message; } });
  test('équations', 'approché x² = 2 sur [0 ; 5]', function () { return liste(Sv.approche('x^2 = 2', 0, 5).sols, [Math.SQRT2]); });
  test('équations', 'approché sin(x) = 0,5 sur [0 ; 7]', function () { return liste(Sv.approche('sin(x) = 0,5', 0, 7).sols, [Math.PI / 6, 5 * Math.PI / 6, 13 * Math.PI / 6]); });

  /* ---------- statistiques ---------- */
  test('stats', 'série de 10 valeurs', function () {
    var s = O.statistiques([12, 15, 9, 18, 15, 11, 14, 15, 7, 16]);
    return (s.N === 10 && proche(s.moyenne, 13.2) && s.mediane === 14.5 && s.q1 === 11 && s.q3 === 15 && s.etendue === 11 && proche(s.variance, 10.36) && proche(s.ecartType, Math.sqrt(10.36)) && s.modes.join() === '15') || JSON.stringify(s);
  });
  test('stats', 'série impaire', function () { var s = O.statistiques([3, 1, 2]); return (s.mediane === 2 && s.q1 === 1 && s.q3 === 3 && proche(s.moyenne, 2)) || JSON.stringify(s); });
  test('stats', 'avec effectifs', function () { var s = O.statistiques([1, 2, 3], [2, 3, 5]); return (s.N === 10 && proche(s.moyenne, 2.3) && s.mediane === 2.5 && s.q1 === 2 && s.q3 === 3) || JSON.stringify(s); });
  test('stats', 'une seule valeur', function () { var s = O.statistiques([7]); return (s.mediane === 7 && s.ecartType === 0 && s.etendue === 0) || JSON.stringify(s); });
  test('stats', 'lire « 12 ; 15,5 ; 9 »', function () { return liste(O.lireListe('12 ; 15,5 ; 9'), [12, 15.5, 9]); });
  test('stats', 'lire « 1,2,3 »', function () { return liste(O.lireListe('1,2,3'), [1, 2, 3]); });
  test('stats', 'lire « 4 5\\n6 »', function () { return liste(O.lireListe('4 5\n6'), [4, 5, 6]); });
  test('stats', 'effectifs incohérents → erreur', function () { try { O.statistiques([1, 2], [1]); return 'pas d’erreur'; } catch (e) { return e.message.indexOf('autant') >= 0 || e.message; } });

  /* ---------- conversions ---------- */
  [['longueurs', 1.5, 'km', 'm', 1500], ['longueurs', 25, 'mm', 'dm', 0.25], ['aires', 1, 'm²', 'cm²', 10000], ['aires', 3, 'ha', 'm²', 30000], ['aires', 250, 'a', 'ha', 2.5],
    ['volumes', 1, 'm³', 'L', 1000], ['volumes', 1, 'cm³', 'mL', 1], ['volumes', 33, 'cL', 'L', 0.33], ['temps', 1.75, 'h', 'min', 105], ['temps', 2, 'j', 'h', 48],
    ['vitesses', 36, 'km/h', 'm/s', 10], ['vitesses', 10, 'm/s', 'km/h', 36], ['temperatures', 100, '°C', '°F', 212], ['temperatures', 0, 'K', '°C', -273.15], ['temperatures', 98.6, '°F', '°C', 37],
    ['masses', 2.5, 't', 'kg', 2500], ['masses', 350, 'mg', 'g', 0.35], ['donnees', 2, 'Go', 'Mo', 2000]].forEach(function (c) {
    test('conversions', c[1] + ' ' + c[2] + ' → ' + c[3], function () { var r = O.convertir(c[0], c[1], c[2], c[3]); return proche(r, c[4], 1e-12) || 'obtenu ' + r; });
  });
  test('conversions', '5400 s = 1 h 30 min', function () { return O.hms(5400) === '1 h 30 min' || O.hms(5400); });
  test('conversions', '3725 s = 1 h 2 min 5 s', function () { return O.hms(3725) === '1 h 2 min 5 s' || O.hms(3725); });

  /* ---------- arithmétique ---------- */
  test('arithmétique', 'PGCD(360 ; 84) = 12 en 3 étapes', function () { var p = O.pgcdEtapes(360, 84); return (p.pgcd === 12n && p.etapes.length === 3 && p.etapes[0].join() === '360,84,4,24') || JSON.stringify(p.etapes.map(String)); });
  test('arithmétique', 'PGCD(17 ; 5) = 1', function () { return O.pgcdEtapes(17, 5).pgcd === 1n || 'non'; });
  test('arithmétique', 'PGCD(84 ; 360) (ordre inversé)', function () { return O.pgcdEtapes(84, 360).pgcd === 12n || 'non'; });
  test('arithmétique', 'PPCM(360 ; 84) = 2520', function () { return O.ppcm(360, 84) === 2520n || String(O.ppcm(360, 84)); });
  test('arithmétique', 'PPCM(4 ; 6) = 12', function () { return O.ppcm(4, 6) === 12n || 'non'; });
  test('arithmétique', '360 = 2³ × 3² × 5', function () { var t = O.decompTexte(O.decomposer(360)); return t === '2³ × 3² × 5' || t; });
  test('arithmétique', '1001 = 7 × 11 × 13', function () { var t = O.decompTexte(O.decomposer(1001)); return t === '7 × 11 × 13' || t; });
  test('arithmétique', '97 est premier, 91 non, 1 non', function () { return (O.estPremier(97) && !O.estPremier(91) && !O.estPremier(1) && O.estPremier(2)) || 'non'; });

  /* ---------- géométrie, fractions ---------- */
  function q(x) { return M.calculer(String(x), {}).ex ? S.rat(M.calculer(String(x), {}).ex) : null; }
  test('géométrie', 'Pythagore 3-4 → 5', function () { var p = O.pythagore(q(3), q(4), null); return M.texteExact(p.val) === '5' || M.texteExact(p.val); });
  test('géométrie', 'Pythagore 1-1 → √2', function () { var p = O.pythagore(q(1), q(1), null); return M.texteExact(p.val) === '√2' || M.texteExact(p.val); });
  test('géométrie', 'Pythagore AB=5, BC=13 → AC=12', function () { var p = O.pythagore(q(5), null, q(13)); return (p.inconnu === 'AC' && M.texteExact(p.val) === '12') || M.texteExact(p.val); });
  test('géométrie', 'Pythagore 2,5 et 6 → 6,5', function () { var p = O.pythagore(q('2,5'), q(6), null); return M.texteExact(p.val) === '13/2' || M.texteExact(p.val); });
  test('géométrie', 'réciproque 3-4-5 rectangle', function () { return O.pythagore(q(3), q(4), q(5)).rectangle === true || 'non'; });
  test('géométrie', 'réciproque 3-4-6 pas rectangle', function () { return O.pythagore(q(3), q(4), q(6)).rectangle === false || 'non'; });
  test('géométrie', 'hypoténuse trop courte → erreur', function () { try { O.pythagore(q(5), null, q(3)); return 'pas d’erreur'; } catch (e) { return e.message.indexOf('hypoténuse') >= 0 || e.message; } });
  test('géométrie', 'Thalès AN = 4,5 et BC = 20/3', function () {
    var t = O.thales({ AM: q(3), AB: q(5), AC: q('7,5'), MN: q(4) });
    return (Q.eq(t.res.AN.val, Q.make(9n, 2n)) && Q.eq(t.res.BC.val, Q.make(20n, 3n))) || JSON.stringify(Object.keys(t.res));
  });
  test('géométrie', 'Thalès à partir de MN/BC', function () { var t = O.thales({ MN: q(2), BC: q(6), AB: q(9) }); return Q.eq(t.res.AM.val, Q.int(3)) || 'non'; });
  [[3, 4, '+', 5, 6, '19/12'], [1, 2, '÷', 3, 4, '2/3'], [2, 3, '×', 9, 4, '3/2'], [1, 3, '−', 1, 2, '−1/6'], [-1, 2, '+', 1, 2, '0']].forEach(function (c) {
    test('fractions', c.slice(0, 5).join(' '), function () { var r = O.fractionOp(c[0], c[1], c[2], c[3], c[4]); return Q.str(r) === c[5] || Q.str(r); });
  });

  /* ---------- saisie du graphe 2D ---------- */
  [['f(x)=a·x²+b', 'fonction', 'a,b'], ['y > x²', 'implicite', ''], ['A(2;3)', 'point', ''], ['x²+y²=4', 'implicite', ''], ['sin(x)', 'fonction', ''], ['y = 2x + k', 'fonction', 'k'], ['g(t)=t²', 'fonction', ''], ['x=2', 'implicite', '']].forEach(function (c) {
    test('graphe', 'entrée « ' + c[0] + ' »', function () { var a = G.analyserEntree(c[0], ['f', 'g']); return (a.type === c[1] && a.params.sort().join() === c[2]) || a.type + ' ' + a.params; });
  });
  test('graphe', 'entrée avec y seul → erreur claire', function () { try { G.analyserEntree('x+y', []); return 'pas d’erreur'; } catch (e) { return e.message.indexOf('équation') >= 0 || e.message; } });

  return { ok: ok, total: total, echecs: echecs, cats: cats };
}
G.Tests = { lancer: lancer };
})(window);
