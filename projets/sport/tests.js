/* Forge · auto-tests (?test=1) */
(function () {
  'use strict';
  function run() {
    var F = window.FORGE, A = window.FORGE_ANIM, D = window.FORGE_DATA, EX = F.EX;
    var groups = [], cur = null, pass = 0, fail = 0;
    function group(n) { cur = { n: n, p: 0, f: 0, msgs: [] }; groups.push(cur); }
    function ok(c, msg) { if (c) { pass++; cur.p++; } else { fail++; cur.f++; if (cur.msgs.length < 12) cur.msgs.push(msg); } }
    function eq(a, b, msg) { ok(a === b, msg + ' (attendu ' + JSON.stringify(b) + ', obtenu ' + JSON.stringify(a) + ')'); }
    var T0 = performance.now();

    /* ---- données & animations ---- */
    group('Données & animations');
    D.exercices.forEach(function (e) {
      ok(!!A.ANIMS[e.id], e.id + ' : animation manquante');
      ok(!e.facile || !!EX[e.facile], e.id + ' : version facile inexistante');
      ok(!e.difficile || !!EX[e.difficile], e.id + ' : version difficile inexistante');
      ok(e.etapes.length >= 3 && e.etapes.length <= 4, e.id + ' : 3-4 étapes');
    });
    Object.keys(A.ANIMS).forEach(function (id) {
      var an = A.ANIMS[id], worst = 0, bad = false;
      for (var i = 0; i < 24; i++) {
        var S = A.skeletonAt(an, i / 24);
        var pts = [S.hip, S.sh, S.head].concat(S.aN, S.aF, S.lN, S.lF, S.fN, S.fF);
        pts.forEach(function (q) { if (!isFinite(q[0]) || !isFinite(q[1])) bad = true; if (q[1] < worst) worst = q[1]; });
        if (S.head[1] - 10 < worst) worst = S.head[1] - 10;
      }
      ok(!bad, id + ' : coordonnées invalides');
      ok(worst > -6, id + ' : passe sous le sol (' + worst.toFixed(1) + ')');
    });

    /* ---- générateur de programmes ---- */
    group('Générateur de programmes');
    var OBJ = Object.keys(D.objectifs), MATS = [[], ['chaise', 'barre', 'elastique', 'sac', 'corde']], nPlans = 0;
    var SPORTS = ['aucun', 'foot', 'natation', 'danse', 'combat'];
    OBJ.forEach(function (obj) {
      [1, 2, 3].forEach(function (niv) {
        [2, 3, 4, 5, 6].forEach(function (jours) {
          [10, 20, 30, 45].forEach(function (duree) {
            MATS.forEach(function (mat, mi) {
              var sport = obj === 'sport' ? SPORTS[(niv + jours + duree / 5 + mi) % SPORTS.length] : 'aucun';
              if (obj === 'sport' && sport === 'aucun') sport = 'basket';
              var p = { objectif: obj, niveau: niv, jours: jours, duree: duree, mat: mat, sport: sport, semaines: 8 };
              var plan = F.generatePlan(p, '2026-09-07'), tag = obj + '/n' + niv + '/' + jours + 'j/' + duree + 'min/' + (mi ? 'mat' : 'rien') + '/' + sport;
              nPlans++;
              eq(plan.semaines.length, 8, tag + ' : 8 semaines');
              plan.semaines.forEach(function (w, wi) {
                var sess = w.jours.filter(function (j) { return !j.repos; });
                eq(sess.length, jours, tag + ' S' + (wi + 1) + ' : nb séances');
                ok(w.jours.length === 7 && w.jours.some(function (j) { return j.repos; }), tag + ' S' + (wi + 1) + ' : jour de repos présent');
                sess.forEach(function (j) {
                  var st = j.seance.steps, exos = st.filter(function (s) { return s.k === 'exo'; });
                  ok(st[0].k === 'prep' && exos[0].bloc === 'echauffement', tag + ' : commence par l\'échauffement');
                  var last = exos[exos.length - 1];
                  ok(last.bloc === 'retour' && (EX[last.id].cat === 'etirement' || EX[last.id].cat === 'mobilite'), tag + ' : finit par des étirements');
                  var order = { echauffement: 0, principal: 1, retour: 2 }, prev = 0, mono = true;
                  st.forEach(function (s) { if (order[s.bloc] < prev) mono = false; prev = order[s.bloc]; });
                  ok(mono, tag + ' : ordre échauffement → principal → retour');
                  ok(exos.every(function (s) { return F.matOk(EX[s.id], mat); }), tag + ' : matériel respecté');
                  ok(exos.every(function (s) { return EX[s.id].tags.indexOf('dehors') < 0; }), tag + ' : pas d\'exercice d\'extérieur imposé');
                  ok(exos.some(function (s) { return s.bloc === 'principal'; }), tag + ' : bloc principal non vide');
                  if (wi === 0) { var r = j.seance.estim / (duree * 60); ok(r >= 0.7 && r <= 1.35, tag + ' : durée ' + Math.round(j.seance.estim / 60) + ' min pour ' + duree); }
                });
              });
              /* progression : semaines 1→2→3 croissantes, semaine 4 plus légère, versions plus dures en bloc 2 */
              var vol = function (w, i) { return F.volume(plan.semaines[w].jours.filter(function (j) { return !j.repos; })[i].seance); };
              for (var i = 0; i < jours; i++) {
                ok(vol(1, i) > vol(0, i) && vol(2, i) > vol(1, i), tag + ' séance ' + (i + 1) + ' : progression S1<S2<S3');
                ok(vol(3, i) < vol(2, i), tag + ' séance ' + (i + 1) + ' : semaine récup plus légère');
                ok(vol(5, i) > vol(4, i) && vol(6, i) > vol(5, i), tag + ' séance ' + (i + 1) + ' : progression S5<S6<S7');
              }
              ok(plan.semaines[3].deload && plan.semaines[7].deload, tag + ' : semaines récup 4 et 8');
              var lvlAvg = function (w) { var tot = 0, ns = 0; plan.semaines[w].jours.forEach(function (j) { if (j.repos) return; var n = 0, s = 0, seen = {}; j.seance.steps.forEach(function (x) { if (x.k === 'exo' && x.bloc === 'principal' && !seen[x.id]) { seen[x.id] = 1; n++; s += EX[x.id].niveau; } }); tot += s / n; ns++; }); return tot / ns; };
              ok(lvlAvg(4) >= lvlAvg(0) - 1e-9, tag + ' : niveau des exercices ne baisse pas au bloc 2');
              if (niv < 3 && obj !== 'souplesse') ok(lvlAvg(4) > lvlAvg(0), tag + ' : versions plus dures débloquées');
            });
          });
        });
      });
    });

    group('Programmes tout prêts & séances express');
    D.programmes.forEach(function (pp) {
      var plan = F.generatePlan(Object.assign({}, pp.params, { mat: [] }), '2026-09-07');
      eq(plan.semaines.length, pp.params.semaines, pp.id + ' : nb semaines');
      var ses = F.planSessions(plan);
      eq(ses.length, pp.params.semaines * pp.params.jours, pp.id + ' : nb séances');
      ok(ses.every(function (x) { var e = x.s.steps.filter(function (s) { return s.k === 'exo'; }); return e[0].bloc === 'echauffement' && e[e.length - 1].bloc === 'retour'; }), pp.id + ' : échauffement / étirements');
      var r = ses[0].s.estim / (pp.params.duree * 60);
      ok(r > 0.6 && r < 1.45, pp.id + ' : durée cohérente (' + Math.round(ses[0].s.estim / 60) + ' min)');
    });
    var dp = F.generatePlan({ objectif: 'force', niveau: 2, jours: 3, duree: 20, semaines: 6, special: 'pompes', mat: [] }, '2026-09-07');
    var tot = dp.semaines.map(function (w) { return w.jours.filter(function (j) { return !j.repos; })[0].seance.total; });
    eq(tot[5], 100, 'défi pompes : 100 pompes en semaine 6');
    ok(tot[0] < tot[1] && tot[1] < tot[2] && tot[3] < tot[2] && tot[4] > tot[2], 'défi pompes : progression avec récup ' + tot.join(','));
    var dp1 = F.generatePlan({ objectif: 'force', niveau: 1, jours: 3, duree: 20, semaines: 6, special: 'pompes', mat: [] }, '2026-09-07');
    ok(F.planSessions(dp1)[0].s.steps.some(function (s) { return s.id === 'pompes-genoux'; }), 'défi pompes niveau 1 : pompes sur les genoux');
    Object.keys(F.QUICK).forEach(function (k) {
      var s = F.buildQuick(k, { niveau: 1, mat: [] }), e = s.steps.filter(function (x) { return x.k === 'exo'; });
      ok(e[0].bloc === 'echauffement' && e[e.length - 1].bloc === 'retour', 'séance express ' + k + ' : structure');
      ok(Math.abs(s.estim / 60 - F.QUICK[k].o.duree) <= F.QUICK[k].o.duree * 0.35, 'séance express ' + k + ' : durée ~' + F.QUICK[k].o.duree + ' min (' + Math.round(s.estim / 60) + ')');
    });

    /* ---- séquenceur ---- */
    group('Séquenceur de séance (chrono)');
    var steps = [{ k: 'prep', sec: 10, bloc: 'echauffement' }, { k: 'exo', id: 'jumping-jacks', mode: 'temps', val: 30, bloc: 'echauffement' }, { k: 'repos', sec: 15, bloc: 'principal' },
      { k: 'exo', id: 'pompes', mode: 'reps', val: 10, bloc: 'principal' }, { k: 'repos', sec: 10, bloc: 'principal' }, { k: 'exo', id: 'pompes', mode: 'reps', val: 8, bloc: 'principal' },
      { k: 'repos', sec: 10, bloc: 'principal' }, { k: 'exo', id: 'planche', mode: 'temps', val: 20, bloc: 'principal' }, { k: 'exo', id: 'cobra', mode: 'temps', val: 20, bloc: 'retour' }];
    var ev = [];
    var q = new F.Seq(steps, function (t, x) { ev.push(t + (t === 'bip' ? x : '')); });
    eq(q.i, 0, 'démarre sur la préparation');
    function run(sec) { for (var t = 0; t < sec - 1e-9; t += 0.1) q.tick(0.1); }
    run(10.05);
    eq(q.i, 1, 'après 10 s : exercice 1');
    eq(ev.filter(function (e) { return /^bip/.test(e); }).join(','), 'bip3,bip2,bip1', 'bips 3-2-1 en fin de préparation');
    ev = [];
    run(15);
    eq(q.i, 1, 'à mi-parcours, toujours sur l\'exercice');
    ok(ev.indexOf('moitie') >= 0, 'annonce « moitié »');
    run(15);
    ok(ev.indexOf('dix') >= 0, 'annonce « encore 10 secondes »');
    eq(ev.filter(function (e) { return e === 'dix'; }).length, 1, '« 10 secondes » annoncé une seule fois');
    eq(q.i, 2, 'après 30 s : repos');
    eq(q.res[0].sec, 30, 'temps enregistré pour l\'exercice chrono');
    run(15.05);
    eq(q.i, 3, 'après le repos : exercice en répétitions');
    run(120);
    eq(q.i, 3, 'un exercice en répétitions attend « Fini »');
    for (var k = 0; k < 7; k++) q.tap();
    q.finishReps(q.count);
    eq(q.res[q.res.length - 1].reps, 7, 'répétitions comptées au tap');
    eq(q.i, 4, 'passe au repos suivant');
    q.pause(true); var tBefore = q.t; run(5); eq(q.t, tBefore, 'pause : le temps est figé'); q.pause(false);
    q.addRest(20); eq(q.dur(), 30, '+20 s de repos');
    q.skip(); eq(q.i, 5, 'passer le repos');
    var to = q.swapEasier();
    eq(to, 'pompes-genoux', 'trop dur → version facile');
    eq(q.cur().id, 'pompes-genoux', 'exercice courant remplacé');
    q.finishReps(); eq(q.res[q.res.length - 1].reps, 8, '« Fini » sans comptage = objectif');
    q.back(); eq(q.i, 5, 'retour en arrière vers l\'exercice précédent (saute le repos)');
    q.finishReps(6);
    q.tick(10.01 + 20 + 3);
    eq(q.i, 8, 'grand pas de temps : enchaîne repos + exercice');
    ok(Math.abs(q.t - 3) < 0.05, 'le temps en trop est reporté sur l\'étape suivante');
    q.tick(30);
    ok(q.done, 'séance terminée');
    ok(ev.indexOf('fin') >= 0, 'événement de fin');
    var sm = q.summary();
    eq(sm.reps, 7 + 6, 'total des répétitions');
    eq(sm.nbExos, 5, 'nombre d\'exercices distincts');
    ok(sm.duree > 0, 'durée de séance comptée');
    var q2 = new F.Seq([{ k: 'exo', id: 'fentes-avant', mode: 'reps', val: 8, cote: 1 }, { k: 'exo', id: 'fentes-avant', mode: 'reps', val: 8, cote: 2 }]);
    q2.skip(); eq(q2.res[0].skip, true, 'exercice passé = marqué « skip »');
    var cs = window.FORGE_APP.chronoSteps;
    var CH = window.FORGE_APP.CH, old = CH.mode;
    CH.mode = 'tabata'; CH.blocs = 1; var tb = cs();
    eq(tb.filter(function (s) { return s.k === 'exo'; }).length, 8, 'Tabata : 8 tours de travail');
    eq(F.estimate(tb), 10 + 8 * 20 + 7 * 10, 'Tabata : 4 min (+10 s de préparation)');
    CH.mode = 'emom'; CH.emom = 10; var em = cs();
    eq(em.filter(function (s) { return s.k === 'exo' && s.val === 60; }).length, 10, 'EMOM 10 : 10 minutes');
    CH.mode = 'intervalles'; CH.travail = 40; CH.repos = 20; CH.tours = 5; CH.series = 2; CH.reposSeries = 60; var iv = cs();
    eq(F.estimate(iv), 10 + 2 * (5 * 40 + 4 * 20) + 60, 'Intervalles 40/20 ×5 ×2');
    CH.mode = old;

    /* ---- séries ---- */
    group('Séries (repos bienveillant)');
    function H(days) { return days.map(function (d) { return { date: d, ts: 0 }; }); }
    var s0 = F.serie([], '2026-10-10'); eq(s0.actuelle, 0, 'aucune séance');
    var s1 = F.serie(H(['2026-10-01', '2026-10-02', '2026-10-04', '2026-10-07']), '2026-10-07');
    eq(s1.actuelle, 4, '2 jours de repos entre deux séances ne cassent pas la série');
    var s2 = F.serie(H(['2026-10-01', '2026-10-05']), '2026-10-05'); eq(s2.actuelle, 1, '3 jours de repos d\'affilée : nouvelle série');
    var s3 = F.serie(H(['2026-10-01', '2026-10-02', '2026-10-03']), '2026-10-06'); eq(s3.actuelle, 3, 'série encore vivante 3 jours après');
    var s4 = F.serie(H(['2026-10-01', '2026-10-02', '2026-10-03']), '2026-10-07'); eq(s4.actuelle, 0, 'série terminée au 4e jour');
    eq(s4.meilleure, 3, 'la meilleure série est conservée');
    var s5 = F.serie(H(['2026-10-01', '2026-10-01', '2026-10-02']), '2026-10-02'); eq(s5.actuelle, 2, 'deux séances le même jour comptent pour 1');
    var s6 = F.serie(H(['2026-09-28', '2026-09-30', '2026-10-03', '2026-10-05', '2026-12-01']), '2026-12-01'); eq(s6.meilleure, 4, 'meilleure série historique');
    eq(F.semainesActives(H(['2026-09-29', '2026-10-07', '2026-10-13']), '2026-10-14'), 3, '3 semaines actives d\'affilée');
    eq(F.semainesActives(H(['2026-10-07']), '2026-10-13'), 1, 'semaine en cours vide : la précédente compte encore');
    eq(F.semainesActives(H(['2026-09-20']), '2026-10-13'), 0, 'semaines actives remises à zéro');
    eq(F.diffDays('2026-03-28', '2026-03-30'), 2, 'calcul de jours (changement d\'heure)');

    /* ---- records ---- */
    group('Records personnels');
    var hist = [
      { date: '2026-10-01', ts: 1, exos: [{ id: 'pompes', bestReps: 8, bestSec: 0, reps: 20 }, { id: 'planche', bestReps: 0, bestSec: 30, sec: 60 }] },
      { date: '2026-10-03', ts: 2, exos: [{ id: 'pompes', bestReps: 12, bestSec: 0, reps: 30 }, { id: 'planche', bestReps: 0, bestSec: 25, sec: 50 }] },
      { date: '2026-10-05', ts: 3, exos: [{ id: 'pompes', bestReps: 10, bestSec: 0, reps: 30 }] }];
    var rec = F.computeRecords(hist, [{ date: '2026-10-06', pompes: 21, gainage: 70 }]);
    eq(rec['pompes|reps'].val, 12, 'record de pompes d\'affilée');
    eq(rec['pompes|reps'].date, '2026-10-03', 'date du record');
    eq(rec['planche|sec'].val, 70, 'record de gainage (test inclus)');
    eq(rec['pompes|min'].val, 21, 'record du test pompes 1 min');
    var nr = F.newRecords(rec, { exos: [{ id: 'pompes', bestReps: 13, bestSec: 0 }, { id: 'planche', bestReps: 0, bestSec: 70 }, { id: 'squat', bestReps: 15, bestSec: 0 }] });
    eq(nr.length, 2, 'nouveaux records détectés (égalité ≠ record)');
    eq(nr[0].avant, 12, 'ancien record mémorisé');
    var rh = F.recordHistory(hist, 'pompes', 'reps');
    eq(rh.map(function (p) { return p.best; }).join(','), '8,12,12', 'courbe du record');

    /* ---- sauvegarde ---- */
    group('Sauvegarde export / import');
    var st = F.demoState('2026-12-02');
    var txt = F.exportData(st), back = F.importData(txt);
    eq(JSON.stringify(back), JSON.stringify(st), 'export → import : données identiques');
    eq(back.historique.length, st.historique.length, 'historique conservé');
    var e1 = null; try { F.importData('pas du json'); } catch (x) { e1 = x.message; } ok(!!e1, 'JSON invalide refusé');
    var e2 = null; try { F.importData(JSON.stringify({ app: 'autre', data: {} })); } catch (x) { e2 = x.message; } ok(!!e2, 'fichier d\'une autre appli refusé');
    var e3 = null; try { F.importData(JSON.stringify({ app: 'forge', data: { historique: 3 } })); } catch (x) { e3 = x.message; } ok(!!e3, 'sauvegarde incomplète refusée');
    var part = F.importData(JSON.stringify({ app: 'forge', data: { historique: [] } }));
    ok(part.reglages && part.reglages.voix === true && Array.isArray(part.tests), 'valeurs par défaut complétées');

    /* ---- badges & divers ---- */
    group('Badges, stats & tests de forme');
    var b0 = F.defaults(); eq(F.checkBadges(b0, '2026-12-02').length, 0, 'aucun badge sans séance');
    b0.historique.push({ date: '2026-12-02', ts: 1, duree: 600, reps: 40, exos: [{ id: 'pompes', reps: 100, sec: 0, bestReps: 10 }] });
    var nb = F.checkBadges(b0, '2026-12-02').map(function (b) { return b.id; });
    ok(nb.indexOf('premiere') >= 0, 'badge première séance');
    ok(nb.indexOf('p100') >= 0, 'badge 100 pompes cumulées');
    eq(F.checkBadges(b0, '2026-12-02').length, 0, 'un badge n\'est donné qu\'une fois');
    var stt = F.stats(st, '2026-12-02'); ok(stt.seances > 20 && stt.minutes > 0, 'stats de démo');
    var ru = F.ruffier(60, 100, 80); eq(ru.indice, 4, 'indice de Ruffier');
    eq(ru.label, 'Très bien', 'interprétation Ruffier');

    var ms = Math.round(performance.now() - T0);
    var html = '<div class="page-h"><h1>🧪 Tests Forge</h1><p>' + nPlans + ' programmes générés et vérifiés · ' + ms + ' ms</p></div><div class="test-sum ' + (fail ? 'ko' : 'ok') + '">PASS <b id="t-pass">' + pass + '</b> · FAIL <b id="t-fail">' + fail + '</b></div>' +
      groups.map(function (g) { return '<div class="card"><h3>' + (g.f ? '❌' : '✅') + ' ' + g.n + ' <small>' + g.p + ' ok' + (g.f ? ', ' + g.f + ' échec(s)' : '') + '</small></h3>' + (g.msgs.length ? '<ul class="fails">' + g.msgs.map(function (m) { return '<li>' + window.FORGE_APP.esc(m) + '</li>'; }).join('') + '</ul>' : '') + '</div>'; }).join('');
    document.getElementById('vue').innerHTML = '<div class="vue">' + html + '</div>';
    document.title = 'TESTS PASS=' + pass + ' FAIL=' + fail;
    return { pass: pass, fail: fail };
  }
  window.FORGE_TESTS = { run: run };
})();
