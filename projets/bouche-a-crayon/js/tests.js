/* Bouche-à-Crayon — tests automatiques (?test=1) : logique + faux transport en mémoire + horloge simulée. */
(function (root) {
  'use strict';
  var BC = root.BC = root.BC || {};
  var L = BC.L;

  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  function Clock() {
    var c = { t: 1000000, q: [], seq: 0 };
    c.now = function () { return c.t; };
    c.setT = function (fn, ms) { var id = ++c.seq; c.q.push({ id: id, at: c.t + Math.max(0, +ms || 0), fn: fn }); return id; };
    c.clearT = function (id) { if (id == null) return; for (var i = 0; i < c.q.length; i++) if (c.q[i].id === id) { c.q.splice(i, 1); return; } };
    c.run = function (until, maxMs) {
      var lim = c.t + maxMs, guard = 0;
      while (c.q.length && !until()) {
        var bi = 0;
        for (var i = 1; i < c.q.length; i++) { var a = c.q[i], b = c.q[bi]; if (a.at < b.at || (a.at === b.at && a.id < b.id)) bi = i; }
        if (c.q[bi].at > lim) { c.t = lim; break; }
        var it = c.q.splice(bi, 1)[0];
        c.t = Math.max(c.t, it.at);
        it.fn();
        if (++guard > 3000000) throw new Error('boucle infinie');
      }
      return until();
    };
    c.wait = function (ms) { var end = c.t + ms; c.run(function () { return false; }, ms); c.t = Math.max(c.t, end); };
    return c;
  }

  function World(seed, reglagesInit) {
    var clock = Clock(), rand = mulberry(seed), W = { clock: clock, rand: rand, bots: [], byConn: {}, tasksLog: [], violations: [], seq: 0 };
    var host = W.host = L.createHost({
      settings: reglagesInit || { max: 16 },
      code: 'TESTS', now: clock.now, setT: clock.setT, clearT: clock.clearT, rand: rand,
      send: function (cid, str) {
        var b = W.byConn[cid]; if (!b) return;
        clock.setT(function () { if (b.conn === cid) b.receive(str); else if (b.vieux === cid) b.receiveOld(str); }, W.lat('h>' + cid));
      },
      close: function (cid) { var b = W.byConn[cid]; delete W.byConn[cid]; if (b && b.conn === cid) { b.conn = null; b.connected = false; } },
      onTask: function (pid, bk, step) {
        W.tasksLog.push({ pid: pid, b: bk, step: step });
        if (step > 0 && host.books[bk].owner === pid) W.violations.push('livre perso envoyé à ' + pid);
        var j = host.order.indexOf(pid);
        if (L.bookFor(j, step, host.order.length) !== bk) W.violations.push('mauvais livre');
      }
    });
    // latence aléatoire mais FIFO par connexion (comme un DataChannel fiable et ordonné)
    var dernier = {};
    W.lat = function (canal) {
      var at = Math.max(clock.t + 5 + rand() * 20, (dernier[canal] || 0) + 0.001);
      dernier[canal] = at;
      return at - clock.t;
    };
    W.add = function (i, opt) {
      opt = opt || {};
      var cid = i === 0 ? 'local' : 'k' + (++W.seq), b;
      b = BC.Bots.createBot({
        nom: opt.nom || ('Bot' + i), av: i % BC.AVATARS.length, tag: i, rand: rand, setT: clock.setT, paresseux: opt.paresseux, reagit: false,
        delai: opt.delai || function (k) { return 200 + rand() * (k === 'draw' ? 5000 : 2500); },
        send: function (o) { var c = b.conn; if (!c) return; var s = JSON.stringify(o); clock.setT(function () { if (W.byConn[c] === b) host.onData(c, s); }, W.lat(c + '>h')); }
      });
      b.tag = i; b.conn = cid; b.oldMsgs = []; b.receiveOld = function (s) { b.oldMsgs.push(JSON.parse(s)); };
      W.byConn[cid] = b; W.bots.push(b);
      host.onConnect(cid); b.hello();
      return b;
    };
    W.disconnect = function (b) { var c = b.conn; b.conn = null; b.connected = false; delete W.byConn[c]; clock.setT(function () { host.onClose(c); }, 5); };
    W.reconnect = function (b, sansCoupure) {
      var cid = 'k' + (++W.seq);
      if (sansCoupure) b.vieux = b.conn; // l'ancienne connexion reste ouverte (ex : 2e onglet)
      b.conn = cid; b.connected = true; W.byConn[cid] = b;
      if (sansCoupure) W.byConn[b.vieux] = b;
      host.onConnect(cid); b.hello();
    };
    W.raw = function (b, str) { host.onData(b.conn, str); };
    W.cmd = function (o) { host.onData('local', JSON.stringify(o)); };
    W.until = function (pred, max) { return clock.run(pred, max || 600000); };
    return W;
  }

  BC.runTests = function (done) {
    var res = { pass: 0, fail: 0, lignes: [] };
    function ok(c, nom) { if (c) res.pass++; else res.fail++; res.lignes.push({ ok: !!c, nom: nom }); }
    function essai(nom, f) { try { f(); } catch (e) { ok(false, nom + ' — exception : ' + e.message + ' ' + (e.stack || '').split('\n')[1]); } }
    var t0 = Date.now();

    /* ---------- fonctions pures ---------- */
    essai('rotation', function () {
      var bon = true;
      for (var n = 3; n <= 16; n++) for (var s = 2; s <= n; s++) {
        for (var st = 0; st < s; st++) { // bijection joueurs <-> livres à chaque étape
          var vus = {};
          for (var j = 0; j < n; j++) { var b = L.bookFor(j, st, n); if (vus[b] || L.playerFor(b, st, n) !== j) bon = false; vus[b] = 1; }
        }
        for (var b2 = 0; b2 < n; b2++) { var v = {}; for (st = 0; st < s; st++) { var p = L.playerFor(b2, st, n); if (v[p]) bon = false; v[p] = 1; if (st > 0 && p === b2) bon = false; } }
      }
      ok(bon, 'Rotation : chaque étape est une bijection, aucun carnet ne repasse chez le même joueur (N=3..16)');
      ok(L.stepsFor(0, 7) === 7 && L.stepsFor(5, 12) === 5 && L.stepsFor(16, 4) === 4, 'Nombre d\'étapes = N ou réglage de l\'hôte (plafonné à N)');
      ok(L.kindAt(0) === 'write' && L.kindAt(1) === 'draw' && L.kindAt(2) === 'describe' && L.kindAt(5) === 'draw', 'Alternance écrire / dessiner / décrire');
    });
    essai('validation', function () {
      ok(L.cleanDraw([[0, 0, 0, 1, 2, 3, 4]]) !== null, 'Dessin valide accepté');
      ok(L.cleanDraw([[0, 0, 0, 1e9, -5]])[0][3] === L.W && L.cleanDraw([[0, 0, 0, 1e9, -5]])[0][4] === 0, 'Coordonnées hors cadre ramenées dans le cadre');
      ok(L.cleanDraw('abc') === null && L.cleanDraw([[9, 0, 0, 1, 1]]) === null && L.cleanDraw([[0, 99, 0, 1, 1]]) === null
        && L.cleanDraw([[0, 0, 0, 1]]) === null && L.cleanDraw([[2, 0, 0, 1, 1, 2, 2]]) === null && L.cleanDraw([[0, 0, 0, 'x', 1]]) === null
        && L.cleanDraw([[0, 0, 0, null, 1]]) === null && L.cleanDraw([{}]) === null && L.cleanDraw([[0.5, 0, 0, 1, 1]]) === null, 'Dessins malformés refusés');
      var gros = []; for (var i = 0; i < L.MAX_STROKES + 1; i++) gros.push([0, 0, 0, 1, 1]);
      ok(L.cleanDraw(gros) === null, 'Trop de traits refusé');
      var long = [0, 0, 0]; for (i = 0; i < L.MAX_COORDS + 2; i++) long.push(5);
      ok(L.cleanDraw([long]) === null, 'Trop de points refusé');
      ok(L.cleanText('a\u0000b‮c<script>', 140) === 'a b c‹script›', 'Caractères de contrôle et chevrons neutralisés');
      ok(Array.from(L.cleanText('x'.repeat(500), 140)).length === 140, 'Texte tronqué à 140');
      ok(L.cleanName('') === 'Anonyme' && Array.from(L.cleanName('😀'.repeat(40))).length === 16, 'Pseudo vide / trop long');
      ok(L.filtre('espèce de connard') === 'espèce de c******', 'Filtre : insulte masquée');
      ok(L.filtre('Quel CON !') === 'Quel C** !' && L.filtre('c0nnard') === 'c******', 'Filtre : majuscules et leetspeak');
      ok(L.filtre('un contenu content de la confiture, dispute, répute') === 'un contenu content de la confiture, dispute, répute', 'Filtre : pas de faux positifs sur les mots normaux');
      ok(L.filtre('putain de merde') === 'p***** de m****', 'Filtre : plusieurs mots');
      var st = L.cleanSettings(L.DEFAULTS, { mode: 'hack', tours: 999, tWrite: 7, max: 1000, mots: 'oui' });
      ok(st.mode === 'classique' && st.tours === 0 && st.tWrite === 45 && st.max === 10 && st.mots === false, 'Réglages invalides ignorés');
      ok(BC.INSPI.length >= 100, 'Au moins 100 phrases d\'inspiration (' + BC.INSPI.length + ')');
      var dbl = {}; BC.INSPI.forEach(function (s) { dbl[s] = (dbl[s] || 0) + 1; });
      ok(Object.keys(dbl).length === BC.INSPI.length, 'Phrases d\'inspiration sans doublon');
    });
    essai('qr', function () {
      var q = BC.qr('https://vaelkor.github.io/projets/bouche-a-crayon/?salle=ABCDE');
      ok(q && q.size === q.version * 4 + 17 && q.get(0, 0) === true && q.get(7, 7) === false && q.get(8, q.size - 8) === true, 'QR : motifs de repère + module noir (v' + (q && q.version) + ')');
      ok(BC.qr('x'.repeat(400)) === null, 'QR : texte trop long refusé proprement');
    });
    essai('rendu', function () {
      var c = BC.D.makeCanvas(), ctx = c.getContext('2d');
      var d = BC.Bots.dessin(mulberry(4), 0);
      BC.D.render(ctx, d);
      var px = ctx.getImageData(5, 5, 1, 1).data;
      ok(d.length > 10 && !(px[0] === 255 && px[1] === 255 && px[2] === 255), 'Rendu d\'un dessin avec pot de peinture');
      var big = BC.D.albumCanvas({ nom: 'Test', av: 0, pages: [{ k: 'text', nom: 'A', av: 1, text: 'Une phrase', by: 'x' }, { k: 'draw', nom: 'B', av: 2, draw: d, by: 'y' }, { k: 'text', missing: true, nom: 'C', av: 3, by: 'z' }] });
      ok(big.width === 880 && big.height > 900, 'Export de carnet en bande PNG');
    });

    essai('éditeur', function () {
      [false, true].forEach(function (inv) {
        var box = document.createElement('div');
        box.style.cssText = 'position:fixed;left:0;top:0;width:400px;height:300px;opacity:0;pointer-events:none';
        var c = BC.D.makeCanvas(); c.style.cssText = 'width:400px;height:300px;display:block';
        box.appendChild(c); document.body.appendChild(box);
        var changes = 0, E = new BC.D.Editor(c, { invisible: inv, onChange: function () { changes++; } });
        function ev(type, x, y) {
          var e = new PointerEvent(type, { pointerId: 7, pointerType: 'touch', clientX: x, clientY: y, bubbles: true, cancelable: true, isPrimary: true });
          c.dispatchEvent(e);
        }
        ev('pointerdown', 20, 20); for (var i = 1; i <= 20; i++) ev('pointermove', 20 + i * 8, 20 + i * 4); ev('pointerup', 180, 100);
        var nom = inv ? 'Éditeur (encre invisible)' : 'Éditeur';
        ok(E.strokes.length === 1 && E.strokes[0][0] === 0 && BC.D.nPts(E.strokes[0]) >= 10, nom + ' : un trait de crayon enregistré (' + BC.D.nPts(E.strokes[0]) + ' points)');
        ok(E.strokes[0][3] === 40 && E.strokes[0][4] === 40, nom + ' : coordonnées converties à l’échelle 800×600');
        E.tool = 4; ev('pointerdown', 50, 50); ev('pointermove', 120, 90); ev('pointerup', 150, 120);
        ok(E.strokes[1][0] === 4 && E.strokes[1].length === 7 && E.strokes[1][5] === 300, nom + ' : rectangle');
        E.tool = 2; E.color = 4; ev('pointerdown', 70, 70); ev('pointerup', 70, 70);
        var px = E.truth.getImageData(150, 150, 1, 1).data;
        ok(E.strokes[2][0] === 2 && px[0] === 239 && px[1] === 68, nom + ' : pot de peinture remplit l’intérieur du rectangle');
        ok(E.undo() && E.strokes.length === 2 && E.truth.getImageData(150, 150, 1, 1).data[1] === 255, nom + ' : annuler');
        ok(E.redo() && E.strokes.length === 3, nom + ' : rétablir');
        E.clear();
        ok(E.strokes.length === 4 && E.strokes[3][0] === 6 && E.empty() === false && E.undo() && E.strokes.length === 3, nom + ' : tout effacer (annulable)');
        ok(L.cleanDraw(E.data()) !== null && JSON.stringify(L.cleanDraw(E.data())) === JSON.stringify(E.data()), nom + ' : données compatibles avec la validation de l’hôte');
        E.destroy(); box.remove();
      });
    });

    /* ---------- parties complètes ---------- */
    function verifier(W, nom, opt) {
      opt = opt || {};
      var H = W.host, n = H.order.length, S = H.steps, bon;
      ok(H.phase === 'fin', nom + ' : partie terminée jusqu\'au palmarès');
      ok(H.errors === 0, nom + ' : aucune exception côté hôte' + (H.lastError ? ' (' + H.lastError.message + ')' : ''));
      ok(H.books.length === n && H.books.every(function (b) { return b.pages.length === S; }), nom + ' : ' + n + ' carnets de ' + S + ' pages');
      bon = H.books.every(function (b, bi) { return b.pages.every(function (p, i) { return p.k === (i % 2 ? 'draw' : 'text'); }); });
      ok(bon, nom + ' : alternance texte / dessin');
      bon = H.books.every(function (b, bi) {
        var v = {};
        return b.owner === H.order[bi] && b.pages.every(function (p, i) { if (v[p.by]) return false; v[p.by] = 1; return p.by === H.order[(bi + i) % n]; });
      });
      ok(bon, nom + ' : aucun carnet ne passe deux fois chez le même joueur');
      ok(W.violations.length === 0, nom + ' : personne ne reçoit son propre carnet avant la révélation' + (W.violations.length ? ' (' + W.violations[0] + ')' : ''));
      // côté bots : jamais un contenu qu'ils ont eux-mêmes produit
      bon = true;
      W.bots.forEach(function (b) {
        b.tasks.forEach(function (t) {
          if (!t.prompt) return;
          if (t.prompt.text && t.prompt.text.indexOf('[b' + b.tag + ']') === 0) bon = false;
          if (t.prompt.draw && t.prompt.draw[0] && t.prompt.draw[0][3] === 1 + b.tag && t.prompt.draw[0][4] === 1) bon = false;
        });
      });
      ok(bon, nom + ' : aucun bot ne reçoit son propre texte ou dessin');
      ok(W.rvAvant === 0, nom + ' : rien n\'est révélé avant la fin des étapes');
      // ordre de révélation
      var attendu = []; for (var a = 0; a < n; a++) for (var p = 0; p < S; p++) attendu.push(a + '.' + p);
      bon = true; var nb = 0, pourquoi = '';
      W.bots.forEach(function (b) {
        if (opt.sauf && opt.sauf.indexOf(b) >= 0) return;
        if (b.kicked || !b.connected) return;
        nb++;
        var vu = b.rv.map(function (m) { return m.a + '.' + m.p; });
        if (vu.join() !== attendu.join()) { bon = false; pourquoi = 'ordre ' + b.nom + ' ' + vu.slice(0, 6).join() + '… (' + vu.length + '/' + attendu.length + ')'; }
        b.rv.forEach(function (m) {
          var pg = H.books[m.a].pages[m.p];
          if (m.page.by !== pg.by || m.page.k !== pg.k || !!m.page.missing !== !!pg.missing) { bon = false; pourquoi = 'meta ' + m.a + '.' + m.p; }
          if (!pg.missing && (pg.k === 'draw' ? JSON.stringify(m.page.draw) !== JSON.stringify(pg.draw) : m.page.text !== pg.text)) { bon = false; pourquoi = 'contenu ' + m.a + '.' + m.p; }
        });
        if (!b.fin) { bon = false; pourquoi = 'pas de fin ' + b.nom; }
      });
      ok(bon && nb > 0, nom + ' : révélation dans l\'ordre, contenu identique, palmarès reçu (' + nb + ' joueurs vérifiés)' + (pourquoi ? ' — ' + pourquoi : ''));
      ok(n === opt.n, nom + ' : ' + opt.n + ' joueurs dans la partie (' + n + ')');
    }
    function partie(n, reglages, seed, evts) {
      var W = World(seed);
      for (var i = 0; i < n; i++) W.add(i, evts && evts.botOpt && evts.botOpt(i));
      W.until(function () { return W.bots.every(function (b) { return b.id; }); }, 5000);
      if (reglages) W.cmd({ t: 'settings', r: reglages });
      W.clock.wait(50);
      if (evts && evts.lobby) evts.lobby(W);
      W.cmd({ t: 'start' });
      W.until(function () { return W.host.phase === 'play'; }, 5000);
      var S = W.host.steps;
      for (var s = 0; s < S; s++) {
        W.until(function () { return W.host.step >= s || W.host.phase !== 'play'; }, 2000000);
        if (evts && evts.step) evts.step(W, s);
      }
      W.until(function () { return W.host.phase !== 'play'; }, 2000000);
      W.rvAvant = 0;
      W.bots.forEach(function (b) { W.rvAvant += b.rv.length; });
      // (les rv envoyés pendant la toute 1re seconde de révélation sont normaux ; on a compté avant)
      if (evts && evts.reveal) evts.reveal(W);
      var garde = 0;
      while (W.host.phase === 'reveal' && garde++ < 600) { W.cmd({ t: 'next' }); W.clock.wait(120); if (evts && evts.pendantReveal) evts.pendantReveal(W, garde); }
      W.clock.wait(500);
      W.host.stop();
      return W;
    }

    essai('3 joueurs', function () {
      var W = partie(3, { mode: 'classique', tWrite: 30, tDraw: 60 }, 11, {
        reveal: function (W) {
          W.clock.wait(200);
        },
        pendantReveal: function (W, k) {
          if (k !== 2) return; // page 1 (dessin) du carnet 0 révélée
          var H = W.host, pg = H.books[0].pages[1], auteur = W.bots.filter(function (b) { return b.id === pg.by; })[0];
          var autre = W.bots.filter(function (b) { return b.id !== pg.by; })[0];
          var bad0 = H.bad;
          auteur.conn && W.host.onData(auteur.conn, JSON.stringify({ t: 'like', a: 0, p: 1 }));
          ok((H.likes['0.1'] || []).length === 0 && H.bad === bad0 + 1, '3 joueurs : impossible de liker son propre dessin');
          W.host.onData(autre.conn, JSON.stringify({ t: 'like', a: 0, p: 1 }));
          ok(H.likes['0.1'].length === 1, '3 joueurs : like d\'un autre joueur compté');
          W.host.onData(autre.conn, JSON.stringify({ t: 'like', a: 2, p: 1 }));
          ok(H.bad === bad0 + 2, '3 joueurs : like d\'une page pas encore révélée refusé');
          W.host.onData(autre.conn, JSON.stringify({ t: 'like', a: 0, p: 1 }));
          W.host.onData(autre.conn, JSON.stringify({ t: 'like', a: 0, p: 1 }));
          ok(H.likes['0.1'].length === 1, '3 joueurs : re-cliquer retire puis remet le like');
          for (var i = 0; i < 10; i++) W.host.onData(autre.conn, JSON.stringify({ t: 'react', e: 1 }));
          ok(H.errors === 0, '3 joueurs : rafale de réactions sans erreur');
        }
      });
      verifier(W, '3 joueurs', { n: 3 });
      ok(W.host.awards && W.host.awards.top.length >= 1 && W.host.awards.top[0].n === 1, '3 joueurs : le dessin liké est au palmarès');
    });

    essai('4 joueurs éclair + absent', function () {
      var W = partie(4, { mode: 'eclair' }, 22, { botOpt: function (i) { return i === 2 ? { paresseux: true } : null; } });
      verifier(W, '4 joueurs ⚡ avec un joueur qui ne rend rien', { n: 4 });
      var H = W.host, lazy = W.bots[2].id, bon = true, sautee = false;
      H.books.forEach(function (b) { b.pages.forEach(function (p, i) { if (p.by === lazy && !(i === 0 ? p.auto : p.missing)) bon = false; }); });
      ok(bon, '4 joueurs ⚡ : pages du joueur absent = phrase au hasard puis pages sautées');
      W.bots.forEach(function (b) { b.tasks.forEach(function (t) { if (t.prompt && t.prompt.sautee) sautee = true; }); });
      ok(sautee, '4 joueurs ⚡ : après une page sautée, le suivant reçoit la dernière page utilisable');
      ok(W.tasksLog.length === 4 * H.steps, '4 joueurs ⚡ : une consigne par joueur et par étape');
    });

    essai('7 joueurs encre invisible + reconnexions', function () {
      var b3, b5, b6, b3rec = 0;
      var W = partie(7, { mode: 'invisible', mots: true, tWrite: 45, tDraw: 60 }, 33, {
        step: function (W, s) {
          b3 = W.bots[3]; b5 = W.bots[5];
          if (s === 1) {
            var mots = W.bots[1].tasks[0].mots;
            ok(Array.isArray(mots) && mots.length === 2 && BC.MOTS.indexOf(mots[0]) >= 0, '7 joueurs : mots imposés reçus à l\'écriture');
          }
          if (s === 2) W.disconnect(b3);
          if (s === 3) { b3rec = b3.tasks.length; W.reconnect(b3); W.clock.wait(300); }
          if (s === 4) { W.reconnect(b5, true); W.clock.wait(300); }
        },
        reveal: function (W) { b6 = W.bots[6]; W.disconnect(b6); W.clock.wait(100); },
        pendantReveal: function (W, k) { if (k === 4) { W.reconnect(b6); W.clock.wait(300); } }
      });
      verifier(W, '7 joueurs 👻', { sauf: [W.bots[6]], n: 7 });
      var H = W.host, id3 = b3.id;
      var p3 = []; H.books.forEach(function (b) { b.pages.forEach(function (p, i) { if (p.by === id3) p3[i] = p; }); });
      ok(p3[2] && p3[2].missing, '7 joueurs : page manquante pendant la déconnexion');
      ok(p3[3] && !p3[3].missing && p3[4] && !p3[4].missing, '7 joueurs : le joueur reconnecté (pseudo + jeton) reprend la partie');
      ok(b3.tasks.length > b3rec && b3.tasks[b3rec].step === 3, '7 joueurs : consigne renvoyée à la reconnexion');
      ok(b5.oldMsgs.some(function (m) { return m.t === 'err' && m.code === 'remplace'; }), '7 joueurs : ancienne connexion remplacée proprement (2e onglet)');
      ok((W.bots[6].rvsync || 0) >= 1 && W.bots[6].fin, '7 joueurs : reconnexion pendant la révélation → carnets resynchronisés');
      ok(Object.keys(H.players).filter(function (k) { return !H.players[k].kicked; }).length === 7, '7 joueurs : pas de joueur fantôme créé');
    });

    essai('12 joueurs exclusion + messages pourris', function () {
      var kicked, intrus, W, badAvant = 0, nbPourris = 0;
      W = partie(12, { mode: 'classique', tWrite: 30, tDraw: 45, max: 12 }, 44, {
        lobby: function (W) {
          var b = W.add(12, { nom: 'Retardataire' });
          W.clock.wait(200);
          ok(b.errs.indexOf('pleine') >= 0, '12 joueurs : salle pleine → 13e refusé (' + b.errs.join() + ')');
          W.bots.pop();
          W.raw(W.bots[1], JSON.stringify({ t: 'start' }));
          W.clock.wait(50);
          ok(W.host.phase === 'lobby', '12 joueurs : un invité ne peut pas lancer la partie');
        },
        step: function (W, s) {
          var H = W.host, v = W.bots[7];
          if (s === 1) {
            kicked = W.bots[4];
            W.cmd({ t: 'kick', id: kicked.id });
            W.clock.wait(400);
            ok(kicked.kicked, '12 joueurs : le joueur exclu est prévenu');
            W.reconnect(kicked); W.clock.wait(400);
            ok(kicked.errs.indexOf('banni') >= 0, '12 joueurs : l\'exclu ne peut pas revenir avec son jeton');
            intrus = W.add(13, { nom: 'Intrus' }); W.clock.wait(200);
            ok(intrus.errs.indexOf('encours') >= 0, '12 joueurs : impossible de rejoindre une partie en cours');
          }
          if (s === 2) {
            badAvant = H.bad;
            var huge = '{"t":"submit","step":2,"texte":"' + 'a'.repeat(L.MAX_MSG) + '"}';
            var trop = []; for (var i = 0; i < 4000; i++) trop.push([0, 1, 1, 5, 5]);
            var pourris = ['pas du json', '', '{}', '[]', 'null', '42', '{"t":5}', huge, '{"t":"submit","step":"2"}',
              JSON.stringify({ t: 'submit', step: 1, texte: 'trop tard' }),
              JSON.stringify({ t: 'like', a: -1, p: 0 }), JSON.stringify({ t: 'react', e: 99 }), JSON.stringify({ t: 'react', e: '1' }),
              JSON.stringify({ t: 'kick', id: W.bots[0].id }), JSON.stringify({ t: 'next' }), JSON.stringify({ t: 'relobby' }),
              JSON.stringify({ t: 'settings', r: { mode: 'eclair' } }), JSON.stringify({ t: 'hello', nom: 'Re' }), JSON.stringify({ t: '__proto__' }),
              JSON.stringify({ t: 'like', a: { x: 1 }, p: [] }), JSON.stringify({ t: 'constructor' })];
            nbPourris = pourris.length;
            pourris.forEach(function (str) { W.raw(v, str); });
            W.host.onData(v.conn, 12345); W.host.onData(v.conn, { t: 'pong' }); W.host.onData('inconnu', '{"t":"hello"}');
            ok(H.bad >= badAvant + nbPourris && H.errors === 0, '12 joueurs : ' + (nbPourris + 2) + ' messages malformés ignorés sans planter');
            ok(H.phase === 'play' && H.settings.mode === 'classique' && !W.bots[0].kicked, '12 joueurs : les commandes d\'hôte venant d\'un invité sont ignorées');
            W.clock.wait(1100);
            for (i = 0; i < 100; i++) W.raw(v, '{"t":"pong"}');
            ok(H.lastBad === 'flood', '12 joueurs : anti-flood actif');
            W.clock.wait(1100);
          }
          if (s === 3) {
            var w = W.bots[8];
            W.raw(w, JSON.stringify({ t: 'submit', step: 3, dessin: trop2() }));
            function trop2() { var a = []; for (var i = 0; i < 4000; i++) a.push([0, 1, 1, 5, 5]); return a; }
            W.clock.wait(10);
            ok(!H.subs[w.id] || H.subs[w.id].draw.length < 4000, '12 joueurs : dessin géant refusé');
            W.raw(w, JSON.stringify({ t: 'submit', step: 3, dessin: [[0, 3, 2, 10, 10, 20, 20, 1e6, NaN]] }));
            W.clock.wait(10);
            ok(H.errors === 0, '12 joueurs : coordonnées NaN/énormes sans planter');
          }
          if (s === 5) W.disconnect(W.bots[9]);
        }
      });
      verifier(W, '12 joueurs', { sauf: [W.bots[4], W.bots[9]], n: 12 });
      var H = W.host, kid = kicked.id, bon = true;
      H.books.forEach(function (b) { b.pages.forEach(function (p, i) { if (p.by === kid && i >= 2 && !p.missing) bon = false; }); });
      ok(bon, '12 joueurs : les pages de l\'exclu sont sautées, la partie continue');
      var tl = true; H.books.forEach(function (b) { b.pages.forEach(function (p) { if (p.text && Array.from(p.text).length > L.MAX_TEXT) tl = false; }); });
      ok(tl, '12 joueurs : aucun texte de plus de 140 caractères stocké');
    });

    essai('12 joueurs, 5 étapes', function () {
      var W = partie(12, { tours: 5, tWrite: 0, tDraw: 0 }, 55, {
        lobby: function (W) {
          W.raw(W.bots[3], JSON.stringify({ t: 'profil', nom: '<img src=x onerror=alert(1)> connard', av: 4 }));
          W.clock.wait(50);
          var p = W.host.players[W.bots[3].id];
          ok(p && p.nom.indexOf('<') < 0 && Array.from(p.nom).length <= 16, '12 joueurs : pseudo nettoyé (' + p.nom + ')');
        }
      });
      verifier(W, '12 joueurs (5 étapes, sans chrono)', { n: 12 });
      ok(W.host.steps === 5, '12 joueurs : réglage des étapes respecté');
    });

    essai('salon', function () {
      var W = World(66);
      W.add(0); W.add(1);
      W.clock.wait(200);
      W.cmd({ t: 'start' });
      W.clock.wait(200);
      ok(W.host.phase === 'lobby' && W.bots[0].errs.indexOf('pasassez') >= 0, 'Salon : impossible de lancer à 2');
      var b = W.add(2, { nom: 'Bot1' });
      W.clock.wait(200);
      ok(W.host.players[b.id].nom === 'Bot1 2', 'Salon : pseudo en double renommé');
      W.disconnect(W.bots[1]); W.clock.wait(200);
      ok(Object.keys(W.host.players).length === 2, 'Salon : un joueur qui part disparaît de la liste');
      W.reconnect(W.bots[1]); W.clock.wait(200);
      ok(Object.keys(W.host.players).length === 3 && W.bots[1].etat.liste.length === 3, 'Salon : il peut revenir');
      W.cmd({ t: 'kick', id: W.bots[2].id }); W.clock.wait(400);
      ok(Object.keys(W.host.players).length === 2 && W.bots[2].kicked, 'Salon : exclusion');
      W.host.stop();
    });

    ok(!(root.__erreurs && root.__erreurs.length), 'Aucune erreur JavaScript sur la page');
    res.lignes.push({ ok: true, nom: '(durée : ' + (Date.now() - t0) + ' ms)' });
    done(res);
  };
})(typeof window !== 'undefined' ? window : this);
