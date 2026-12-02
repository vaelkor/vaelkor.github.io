/* On mange quoi ce soir ? · tests de la logique (chargé seulement avec ?test=1) */
(function () {
  'use strict';
  var O = window.OMQ, P = 0, FL = 0, log = [];
  function ok(c, nom, info) { if (c) { P++; log.push('PASS ' + nom); } else { FL++; log.push('FAIL ' + nom + (info ? '  →  ' + info : '')); } }
  function eq(a, b, nom) { ok(a === b, nom, JSON.stringify(a) + ' ≠ attendu ' + JSON.stringify(b)); }
  function near(a, b, eps, nom) { ok(Math.abs(a - b) <= eps, nom, a + ' ≉ ' + b); }
  function L(id, q, u, f) { return O.ligne({ id: id, q: q, u: u || '' }, f); }

  /* --- données --- */
  eq(O.ERREURS.length, 0, 'données : aucune ligne illisible' + (O.ERREURS.length ? ' (' + O.ERREURS.slice(0, 3).join(' | ') + ')' : ''));
  var plats = O.parUnivers('plats'), gat = O.parUnivers('gateaux');
  ok(plats.length >= 120, 'données : ≥ 120 plats (' + plats.length + ')');
  ok(gat.length >= 70, 'données : ≥ 70 desserts (' + gat.length + ')');
  var ids = {}, dup = 0; O.RECETTES.forEach(function (r) { if (ids[r.id]) dup++; ids[r.id] = 1; });
  eq(dup, 0, 'données : ids uniques');
  ok(O.RECETTES.every(function (r) { return r.ing.every(function (i) { return O.ING[i.id]; }) && r.et.length >= 2 && r.prep > 0 && r.cuis >= 0; }), 'données : ingrédients connus, étapes, temps valides');
  ok(O.RECETTES.every(function (r) { return !r.moule || O.aireMoule(r.moule) > 0; }), 'données : moules lisibles');

  /* --- nombres --- */
  eq(O.fmtNum(0.5), '½', 'fmtNum ½'); eq(O.fmtNum(1.5), '1½', 'fmtNum 1½'); eq(O.fmtNum(0.25), '¼', 'fmtNum ¼');
  eq(O.fmtNum(2), '2', 'fmtNum entier'); eq(O.fmtNum(1.2), '1,2', 'fmtNum virgule'); eq(O.fmtNum(12.5), '12,5', 'fmtNum ≥ 10 en décimal');

  /* --- portions & arrondis --- */
  eq(L('spaghetti', 400, 'g', 6 / 4).qte, '600 g', 'portions : 400 g pour 4 → 600 g pour 6');
  eq(L('spaghetti', 400, 'g', 1 / 4).qte, '100 g', 'portions : 400 g pour 4 → 100 g pour 1');
  eq(L('oeuf', 3, '', 6 / 4).qte, '5', 'portions : œufs arrondis à l\'entier (4,5 → 5)');
  eq(L('oeuf', 3, '', 1 / 4).qte, '1', 'portions : jamais moins d\'1 œuf');
  eq(L('oeuf', 3, '', 2 / 4).nom, 'Œufs', 'portions : pluriel des œufs');
  eq(L('lait', 60, 'cl', 3 / 6).qte, '30 cl', 'portions : 60 cl → 30 cl');
  eq(L('lait', 60, 'cl', 2).qte, '1,2 l', 'conversion : 120 cl → 1,2 l');
  eq(L('veau', 1.2, 'kg', 0.5).qte, '600 g', 'conversion : 0,6 kg → 600 g');
  eq(L('farine', 500, 'g', 3).qte, '1,5 kg', 'conversion : 1 500 g → 1,5 kg');
  eq(L('farine', 100, 'g', 4 / 3).qte, '130 g', 'arrondi : 133 g → 130 g');
  eq(L('sel', 1, 'cs', 0.25).qte, '¾ c. à café', 'conversion : ¼ c. à soupe → ¾ c. à café');
  eq(L('sel', 1, 'cc', 3).qte, '1 c. à soupe', 'conversion : 3 c. à café → 1 c. à soupe');
  eq(L('oignon', 1, '', 0.5).qte, '½', 'portions : ½ oignon');
  eq(L('oignon', 1, '', 3).nom, 'Oignons', 'portions : pluriel automatique');
  eq(L('ail', 2, 'gousse', 1).qte, '2 gousses', 'unités : pluriel « gousses »');
  eq(L('ail', 1, 'gousse', 0.5).qte, '½ gousse', 'unités : ½ gousse');
  eq(L('levure', 1, 'sachet', 1.5).qte, '1½ sachet', 'unités : 1½ sachet');
  eq(O.ligne({ id: 'sel', q: null, u: '' }, 2).qte, '', 'sans quantité : « au goût »');
  var carbo = O.R['pates-carbonara'];
  eq(O.ligne(carbo.ing[0], 2 / 4).qte, '200 g', 'recette réelle : carbonara pour 2');

  /* --- moules --- */
  near(O.facteurMoule('r22', 'r26'), 169 / 121, 0.001, 'moule : rond 22 → 26 cm = × 1,397');
  eq(O.facteurMoule('r24', 'r24'), 1, 'moule : même moule = × 1');
  near(O.facteurMoule('c20', 'r22'), Math.PI * 121 / 400, 0.001, 'moule : carré 20 → rond 22');
  near(O.facteurMoule('x30x20', 'r24'), Math.PI * 144 / 600, 0.001, 'moule : rectangle 30×20 → rond 24');
  eq(O.mouleProche(O.aireMoule('r22') * 1.4, 'r'), 'r26', 'moule : suggestion pour × 1,4');
  eq(O.nomMoule('x30x20'), 'Rectangle 30 × 20 cm', 'moule : libellé');
  var fond = O.R['fondant-chocolat'];
  eq(O.ligne(fond.ing[0], O.facteurMoule(fond.moule, 'r26')).qte, '280 g', 'moule appliqué : 200 g de chocolat (Ø 22) → 280 g (Ø 26)');

  /* --- conversions US / four --- */
  near(O.versMetrique(1, 'cup', 'farine').v, 125, 0.01, 'US : 1 cup de farine = 125 g');
  near(O.versMetrique(1, 'cup', '').v, 240, 0.01, 'US : 1 cup de liquide = 240 ml');
  near(O.versMetrique(2, 'tbsp', '').v, 30, 0.01, 'US : 2 tbsp = 30 ml');
  near(O.versMetrique(1, 'stick').v, 113, 0.01, 'US : 1 stick = 113 g');
  eq(O.versMetrique(350, 'f').v, 177, 'US : 350 °F = 177 °C');
  eq(O.cVersF(180), 356, 'four : 180 °C = 356 °F');
  eq(O.cVersTh(180), 6, 'four : 180 °C = th. 6');
  eq(O.thVersC(7), 210, 'four : th. 7 = 210 °C');
  near(O.versUS(250, 'farine').cups, 2, 0.001, 'US : 250 g de farine = 2 cups');
  eq(O.fmtCup(1.5), '1½ cups', 'US : affichage 1½ cups');
  eq(O.fmtCup(0.33), '⅓ cup', 'US : affichage ⅓ cup');

  /* --- frigo --- */
  var have = {}; carbo.ids.forEach(function (id) { have[id] = 1; });
  var cl = O.classer(plats, have);
  eq(cl[0].m.missing.length, 0, 'frigo : la 1ʳᵉ recette est complète');
  ok(cl.some(function (x, i) { return x.r.id === 'pates-carbonara' && x.m.missing.length === 0; }), 'frigo : carbonara marquée « tout ✓ »');
  var mono = true; for (var i = 1; i < cl.length; i++) if (cl[i].m.missing.length < cl[i - 1].m.missing.length) mono = false;
  ok(mono, 'frigo : classement par ingrédients manquants croissants');
  var h2 = {}; Object.keys(have).forEach(function (k) { h2[k] = 1; }); delete h2.lardons;
  var m2 = O.match(carbo, h2);
  ok(m2.missing.length === 1 && m2.missing[0] === 'lardons', 'frigo : liste du manquant exacte');
  eq(O.badgeFrigo(m2).txt, 'Il te manque 1 ingrédient', 'frigo : badge « Il te manque 1 ingrédient »');
  eq(O.badgeFrigo(O.match(carbo, have)).txt, 'Tu as tout ✓', 'frigo : badge « Tu as tout ✓ »');
  ok(carbo.ids.indexOf('eau') < 0 && O.R['one-pot-pasta'].ids.indexOf('eau') < 0, 'frigo : l\'eau ne compte jamais');
  ok(O.R['pates-pesto'].ids.indexOf('pignons') < 0, 'frigo : les ingrédients facultatifs ne comptent pas');

  /* --- recherche & filtres --- */
  ok(O.filtrer(plats, { q: 'creme' }).some(function (r) { return /Crème|crème/.test(r.ing.map(function (i) { return O.ING[i.id].nom; }).join()); }), 'recherche : « creme » trouve « crème » (sans accents)');
  ok(O.filtrer(plats, { q: 'BOEUF' }).some(function (r) { return r.id === 'boeuf-bourguignon'; }), 'recherche : majuscules + œ');
  ok(O.filtrer(plats, { q: 'pates thon' }).some(function (r) { return r.id === 'pates-thon-tomate'; }), 'recherche : plusieurs mots');
  ok(O.filtrer(plats, { tmax: 20 }).every(function (r) { return r.tot <= 20; }), 'filtre : temps max');
  ok(O.filtrer(plats, { tags: ['vege', 'sansfour'] }).every(function (r) { return r.tagset.vege && r.ut.indexOf('four') < 0; }), 'filtre : végé + sans four');
  ok(O.filtrer(plats, { tags: ['vege'] }).every(function (r) { return r.ing.every(function (i) { return i.opt || !O.ING[i.id].v; }); }), 'filtre : végé sans viande ni poisson');
  ok(O.filtrer(gat, { dif: [1], cout: [1] }).every(function (r) { return r.dif === 1 && r.cout === 1; }), 'filtre : difficulté + budget');

  /* --- menu de la semaine --- */
  function checkMenu(pool, seed, nom, test) {
    var menu = O.menuSemaine(pool, { seed: seed });
    var full = menu.length === 7 && menu.every(Boolean), dist = {}, nd = 0, consec = 0;
    menu.forEach(function (id, k) { if (id && !dist[id]) { dist[id] = 1; nd++; } if (k && id && menu[k - 1] && O.R[id].cat === O.R[menu[k - 1]].cat) consec++; });
    ok(full && nd === 7, nom + ' : 7 dîners distincts');
    ok(menu.every(function (id) { return id && O.CATS_DINER.indexOf(O.R[id].cat) >= 0 && (!test || test(O.R[id])); }), nom + ' : respecte les filtres et que des dîners');
    ok(consec === 0, nom + ' : pas deux fois la même catégorie d\'affilée');
  }
  checkMenu(plats, 1, 'semaine');
  checkMenu(O.filtrer(plats, { tags: ['vege'] }), 7, 'semaine végé', function (r) { return r.tagset.vege; });
  checkMenu(O.filtrer(plats, { tags: ['sansfour'], tmax: 45 }), 3, 'semaine sans four ≤ 45 min', function (r) { return r.tagset.sansfour && r.tot <= 45; });
  var lk = O.menuSemaine(plats, { seed: 5, locked: ['lasagnes', null, null, null, null, null, 'couscous'] });
  ok(lk[0] === 'lasagnes' && lk[6] === 'couscous' && lk.filter(function (x) { return x === 'lasagnes'; }).length === 1, 'semaine : jours verrouillés conservés');
  var a1 = O.menuSemaine(plats, { seed: 9 }).join(), a2 = O.menuSemaine(plats, { seed: 9 }).join(), a3 = O.menuSemaine(plats, { seed: 10 }).join();
  ok(a1 === a2 && a1 !== a3, 'semaine : tirage reproductible par graine, varié sinon');

  /* --- liste de courses --- */
  var C = [];
  O.ajouterCourses(C, [{ id: 'farine', q: 200, u: 'g', src: 'A' }, { id: 'farine', q: 0.5, u: 'kg', src: 'B' }]);
  eq(C.length, 1, 'courses : même ingrédient fusionné');
  eq(O.qteCourses(C[0]), '700 g', 'courses : 200 g + 0,5 kg = 700 g');
  eq(C[0].src.join(','), 'A,B', 'courses : sources gardées');
  O.ajouterCourses(C, [{ id: 'huile', q: 2, u: 'cs' }, { id: 'huile', q: 3, u: 'cc' }]);
  eq(O.qteCourses(C[1]), '3 c. à soupe', 'courses : 2 c. à soupe + 3 c. à café = 3 c. à soupe');
  O.ajouterCourses(C, [{ id: 'lait', q: 25, u: 'cl' }, { id: 'lait', q: 500, u: 'ml' }]);
  eq(O.qteCourses(C[2]), '75 cl', 'courses : 25 cl + 500 ml = 75 cl');
  O.ajouterCourses(C, [{ id: 'lait', q: 1, u: 'l' }]);
  eq(O.qteCourses(C[2]), '1,75 l', 'courses : + 1 l = 1,75 l');
  O.ajouterCourses(C, [{ id: 'jambon', q: 4, u: 'tranche' }, { id: 'jambon', q: 2, u: 'tranche' }]);
  eq(O.qteCourses(C[3]), '6 tranches', 'courses : tranches additionnées');
  O.ajouterCourses(C, [{ id: 'oeuf', q: 2.5, u: '' }, { id: 'oeuf', q: 1, u: '' }]);
  eq(O.qteCourses(C[4]), '4', 'courses : œufs arrondis au-dessus (3,5 → 4)');
  eq(O.nomCourses(C[4]), 'Œufs', 'courses : pluriel');
  O.ajouterCourses(C, [{ id: 'farine', q: 3, u: 'cs' }]);
  eq(O.qteCourses(C[0]), '700 g + 3 c. à soupe', 'courses : unités incompatibles affichées côte à côte');
  O.ajouterCourses(C, [{ txt: 'Papier cuisson' }, { txt: 'papier  cuisson' }]);
  ok(C.filter(function (x) { return x.txt; }).length <= 2, 'courses : article libre ajouté');
  O.ajouterCourses(C, [{ txt: 'Papier cuisson' }]);
  eq(C.filter(function (x) { return x.k === 't:papier cuisson'; }).length, 1, 'courses : article libre sans doublon');
  var it = O.itemsRecette(O.R['one-pot-pasta'], 1, { spaghetti: 1 });
  ok(!it.some(function (x) { return x.id === 'eau' || x.id === 'spaghetti'; }), 'courses : sans l\'eau ni ce que j\'ai déjà');
  var sem = []; ['lasagnes', 'bolognaise'].forEach(function (id) { var r = O.R[id]; O.ajouterCourses(sem, O.itemsRecette(r, 4 / r.n)); });
  var bh = sem.filter(function (x) { return x.id === 'boeuf-hache'; })[0];
  ok(bh && bh.parts.length === 1 && Math.abs(bh.parts[0].q - (500 * 4 / 6 + 400)) < 0.01, 'courses semaine : bœuf haché additionné entre recettes');
  var txt = O.texteCourses(sem);
  ok(/Viandes & poissons/.test(txt) && /• Bœuf haché — 735 g/.test(txt), 'courses : texte à partager groupé par rayon');
  var gr = O.grouperCourses(sem).map(function (g) { return g.r.ordre; });
  ok(gr.every(function (v, k) { return !k || v >= gr[k - 1]; }), 'courses : rayons dans l\'ordre du magasin');

  /* --- interface (fumée) --- */
  ok(document.querySelectorAll('#grid .card').length > 20 || location.search.indexOf('vue=') >= 0, 'interface : grille de cartes affichée');
  ok(typeof O.app === 'object', 'interface : application démarrée');

  /* --- parcours dans l'interface (clics simulés) --- */
  var A = O.app;
  function $(q) { return document.querySelector(q); }
  function all(q) { return Array.prototype.slice.call(document.querySelectorAll(q)); }
  function clic(q) { var el = typeof q === 'string' ? $(q) : q; if (!el) throw new Error('introuvable : ' + q); el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); return el; }
  var etapes = [
    function () {
      clic('[data-act="univers"][data-u="gateaux"]'); ok(document.body.classList.contains('u-gateaux') && A.S.u === 'gateaux', 'UI : bascule vers les gâteaux');
      clic('[data-act="univers"][data-u="plats"]'); ok(A.S.u === 'plats', 'UI : retour aux plats');
      A.go('idees');
    },
    function () {
      var n0 = all('#grid .card').length; ok(n0 > 20, 'UI : cartes des idées');
      clic('[data-act="tag"][data-t="vege"]'); ok(all('#grid .card').length < n0, 'UI : le filtre végé réduit la liste');
      clic('[data-act="tag"][data-t="vege"]'); clic('#grid .card');
    },
    function () {
      ok($('#recette.on') && all('#recette .ings li').length > 1, 'UI : fiche recette ouverte');
      clic('[data-act="rpers"][data-d="1"]'); ok(/5 personnes/.test($('#recette .scaler').textContent), 'UI : portions + 1');
      clic($('[data-act="add-all"]') || $('[data-act="add-miss"]')); ok(A.S.courses.length > 0, 'UI : ajout aux courses');
      clic('#recette [data-act="fav"]'); ok(Object.keys(A.S.favs).length > 0, 'UI : favori ajouté');
      clic('[data-act="etoile"][data-n="4"]'); ok(Object.keys(A.S.etoiles).length === 1, 'UI : note en étoiles');
      clic('[data-act="cook"]');
    },
    function () {
      ok($('#cuisine.on'), 'UI : mode cuisine ouvert');
      clic('[data-act="ck-next"]'); ok(/Étape 2/.test($('#ck-sub').textContent), 'UI : étape suivante');
      clic('[data-act="ck-prev"]'); ok(/Étape 1/.test($('#ck-sub').textContent), 'UI : étape précédente');
      var n = A.S.timers.length, tb = $('#cuisine [data-act="timer"]') || $('#recette [data-act="timer"]');
      if (tb) { clic(tb); ok(A.S.timers.length === n + 1 && all('#dock .tmr').length === n + 1, 'UI : minuteur lancé'); clic('#dock [data-act="t-ok"]'); ok(A.S.timers.length === n, 'UI : minuteur annulé'); }
      clic('[data-act="ck-ings"]'); ok($('#ck-drawer.on'), 'UI : tiroir des ingrédients');
      clic('[data-act="ck-close"]'); ok(!$('#cuisine.on') && $('#recette.on'), 'UI : retour à la recette');
      A.go('frigo');
    },
    function () {
      var n = Object.keys(A.S.frigo).length; clic('.ing-t'); ok(Object.keys(A.S.frigo).length !== n, 'UI : case du frigo');
      clic('[data-act="preset"][data-p="basiques"]'); ok(A.S.frigo.sel && A.S.frigo.oeuf, 'UI : préréglage « basiques »');
      A.go('semaine');
    },
    function () {
      ok(all('.jour').length === 7, 'UI : 7 jours affichés');
      var avant = A.S.semaine.ids.join(); clic('[data-act="j-roll"][data-d="2"]'); ok(A.S.semaine.ids.join() !== avant && A.S.semaine.ids.filter(Boolean).length === 7, 'UI : relancer un jour');
      clic('[data-act="j-lock"][data-d="0"]'); var l0 = A.S.semaine.ids[0]; clic('[data-act="sem-new"]'); ok(A.S.semaine.ids[0] === l0, 'UI : jour verrouillé gardé');
      var c = A.S.courses.length; clic('[data-act="sem-courses"]'); ok(A.S.courses.length > c, 'UI : courses de la semaine');
      A.go('courses');
    },
    function () {
      ok(all('.c-item').length > 3, 'UI : liste de courses groupée');
      clic('.c-item'); ok(A.S.courses.some(function (x) { return x.ok; }), 'UI : article coché');
      clic('[data-act="c-clean"]'); ok(!A.S.courses.some(function (x) { return x.ok; }), 'UI : retirer les cochés');
      clic('[data-act="univers"][data-u="gateaux"]'); A.go('atelier');
    },
    function () {
      ok($('#t-moule') && $('#t-anniv'), 'UI : atelier affiché');
      var sel = $('#at-vers'); sel.value = 'r26'; sel.dispatchEvent(new Event('change', { bubbles: true })); ok(/1,17/.test($('#t-moule .result').textContent), 'UI : convertisseur 24 → 26 cm');
      clic('[data-act="inv"][data-d="2"]'); ok(/14 parts/.test($('#t-anniv').textContent), 'UI : invités + 2');
      clic('[data-act="th"][data-v="7"]'); ok(/210 °C/.test($('#v-atelier').textContent), 'UI : thermostat 7');
      A.go('favoris');
    },
    function () { ok(all('#v-favoris .card').length >= 1, 'UI : favoris'); A.go('idees'); },
    function () { clic('[data-act="surprise"]'); },
    function () { ok($('#tirage.on'), 'UI : tirage au sort lancé'); ok(!document.querySelector('.errjs'), 'UI : aucune erreur JavaScript'); }
  ];
  var k = 0;
  function suivant() {
    if (k >= etapes.length) { fin(); return; }
    var f = etapes[k++];
    try { f(); } catch (e) { ok(false, 'UI : étape ' + k, e.message); }
    setTimeout(suivant, 150);
  }
  setTimeout(suivant, 50);

  /* --- sortie --- */
  function fin() {
    var out = document.createElement('pre'); out.id = 'test-out';
    if (FL) out.className = 'fail';
    out.textContent = 'TESTS : ' + P + ' PASS / ' + FL + ' FAIL\n' + log.filter(function (l) { return l.indexOf('FAIL') === 0; }).join('\n') + (FL ? '\n\n' : '') + log.filter(function (l) { return l.indexOf('PASS') === 0; }).join('\n');
    document.body.appendChild(out);
    document.title = 'TESTS ' + (FL ? 'FAIL' : 'OK') + ' ' + P + '/' + (P + FL);
    try { console.log(out.textContent); } catch (e) {}
  }
})();
