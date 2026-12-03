/* Mytho — tests automatiques (?test=1) : logique + faux transport en mémoire + horloge simulée + bots. */
(function (root) {
  'use strict';
  var IM = root.IM = root.IM || {};
  var L = IM.L;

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
  function escRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function contientMot(str, mot) {
    var w = L.fold(mot);
    return new RegExp('(^|[^a-z0-9])' + escRe(w) + '([^a-z0-9]|$)').test(L.fold(str));
  }

  function World(seed, opt) {
    opt = opt || {};
    var clock = Clock(), rand = mulberry(seed);
    var W = { clock: clock, rand: rand, bots: [], byConn: {}, seq: 0, log: [], fuites: [], manches: [] };
    var host = W.host = L.createHost({
      settings: opt.reglages || { max: 16 }, local: !!opt.local, hostConn: opt.hostConn,
      code: 'TESTS', now: clock.now, setT: clock.setT, clearT: clock.clearT, rand: rand,
      send: function (cid, str) {
        // espion : on vérifie CHAQUE message qui part vers chaque pair
        var b = W.byConn[cid], R = host.R, ph = host.phase;
        var pid = (host.conns[cid] && host.conns[cid].pid) || (b && b.id);
        W.log.push({ cid: cid, pid: pid, str: str, phase: ph, manche: host.manche });
        if (R && !R.fin && ph !== 'lobby' && ph !== 'bilan' && ph !== 'podium') {
          var role = R.roles[pid], interdits = [];
          if (role === 'civil') interdits = [R.motImp];
          else if (role === 'imposteur') interdits = [R.motCivil];
          else interdits = [R.motCivil, R.motImp];
          interdits.forEach(function (w) { if (contientMot(str, w)) W.fuites.push(pid + '(' + role + ') a reçu « ' + w + ' » dans ' + str.slice(0, 80)); });
          if (str.indexOf('"t":"carte"') < 0 && /"mot(Civil|Imp)?":/.test(str)) W.fuites.push('champ « mot » hors carte pour ' + pid + ' : ' + str.slice(0, 60));
        }
        if (!b) return;
        clock.setT(function () { if (b.conn === cid) b.receive(str); else if (b.vieux === cid) b.oldMsgs.push(JSON.parse(str)); }, W.lat('h>' + cid));
      },
      close: function (cid) { var b = W.byConn[cid]; delete W.byConn[cid]; if (b && b.conn === cid) { b.conn = null; b.connected = false; } },
      onBilan: function (R) { W.manches.push(R); }
    });
    var dernier = {};
    W.lat = function (canal) { var at = Math.max(clock.t + 5 + rand() * 20, (dernier[canal] || 0) + 0.001); dernier[canal] = at; return at - clock.t; };
    W.add = function (i, o) {
      o = o || {};
      var cid = o.cid || (i === 0 ? (opt.hostConn || 'local') : 'k' + (++W.seq)), b;
      b = IM.Bots.createBot({
        nom: o.nom || ('Bot' + i), av: i % IM.AVATARS.length, rand: rand, setT: clock.setT, paresseux: o.paresseux, tricheur: o.tricheur,
        choix: o.choix || opt.choix, devine: o.devine || opt.devine, presse: o.presse !== undefined ? o.presse : opt.presse,
        delai: o.delai || function () { return 200 + rand() * 2500; },
        send: function (m) { var c = b.conn; if (!c) return; var s = JSON.stringify(m); clock.setT(function () { if (W.byConn[c] === b) host.onData(c, s); }, W.lat(c + '>h')); }
      });
      b.tag = i; b.conn = cid; b.oldMsgs = [];
      W.byConn[cid] = b; W.bots.push(b);
      host.onConnect(cid); b.hello();
      return b;
    };
    W.disconnect = function (b) { var c = b.conn; b.conn = null; b.connected = false; delete W.byConn[c]; clock.setT(function () { host.onClose(c); }, 5); };
    W.reconnect = function (b, sansCoupure) {
      var cid = 'k' + (++W.seq);
      if (sansCoupure) b.vieux = b.conn;
      b.conn = cid; b.connected = true; W.byConn[cid] = b;
      if (sansCoupure) W.byConn[b.vieux] = b;
      host.onConnect(cid); b.hello();
    };
    W.raw = function (b, str) { host.onData(b.conn, str); };
    W.cmd = function (o) { host.onData(opt.hostConn || 'local', JSON.stringify(o)); };
    W.until = function (pred, max) { return clock.run(pred, max || 600000); };
    W.bot = function (pid) { return W.bots.filter(function (b) { return b.id === pid; })[0]; };
    return W;
  }

  IM.runTests = function (done) {
    var res = { pass: 0, fail: 0, lignes: [] };
    function ok(c, nom) { if (c) res.pass++; else res.fail++; res.lignes.push({ ok: !!c, nom: nom }); }
    function essai(nom, f) { try { f(); } catch (e) { ok(false, nom + ' — exception : ' + e.message + ' ' + (e.stack || '').split('\n')[1]); } }
    var t0 = Date.now();

    /* ---------- banque de mots ---------- */
    essai('mots', function () {
      var P = IM.PAIRES, hard = P.filter(function (p) { return p.h; }).length, vus = {}, dbl = 0, cont = 0, vide = 0;
      P.forEach(function (p) {
        var a = L.norm(p.a), b = L.norm(p.b), k = a < b ? a + '/' + b : b + '/' + a;
        if (vus[k]) dbl++; vus[k] = 1;
        if (a.indexOf(b) >= 0 || b.indexOf(a) >= 0) cont++;
        if (!a || !b || p.a.length > 24 || p.b.length > 24) vide++;
      });
      ok(P.length >= 600, 'Banque : au moins 600 paires (' + P.length + ')');
      ok(hard >= 200, 'Banque : au moins 200 paires hard (' + hard + ')');
      ok(IM.THEMES.length >= 15 && IM.THEMES.every(function (t) { return P.some(function (p) { return IM.THEMES[p.th] === t && p.h; }) && P.some(function (p) { return IM.THEMES[p.th] === t && !p.h; }); }), 'Banque : ' + IM.THEMES.length + ' thèmes, chacun avec des paires normales et hard');
      ok(dbl === 0 && cont === 0 && vide === 0, 'Banque : aucun doublon, aucun mot contenu dans son partenaire, aucune paire vide/trop longue');
      ok(IM.INDICES_BOTS.every(function (w) { return !P.some(function (p) { return L.norm(p.a) === L.norm(w) || L.norm(p.b) === L.norm(w); }); }), 'Banque : les indices des bots ne sont jamais des mots de la banque');
      var el = L.eligibles({ niveau: 'hard', themes: ['animaux'] });
      ok(el.length > 10 && el.every(function (i) { return P[i].h && IM.THEMES[P[i].th].id === 'animaux'; }), 'Filtre thème + niveau (animaux, hard : ' + el.length + ')');
      var used = {}, vu = {}, rep = false, r = mulberry(5);
      for (var i = 0; i < el.length; i++) { var x = L.tirerPaire({ niveau: 'hard', themes: ['animaux'] }, used, r); if (vu[x]) rep = true; vu[x] = 1; }
      ok(!rep && Object.keys(vu).length === el.length, 'Sac mélangé : ' + el.length + ' tirages sans aucune répétition');
      var x2 = L.tirerPaire({ niveau: 'hard', themes: ['animaux'] }, used, r);
      ok(el.indexOf(x2) >= 0 && Object.keys(used).length === 1, 'Sac vide : on remélange proprement');
      ok(L.eligibles({ niveau: 'mix', themes: [] }).length === P.length && L.eligibles({ niveau: 'normal', themes: [] }).length === P.length - hard, 'Niveau « mélange » = toutes les paires');
    });

    /* ---------- fonctions pures ---------- */
    essai('indices', function () {
      function code(c, m) { var v = L.checkIndice(c, m); return v.ok ? 'ok' : v.code; }
      ok(code('chat', 'chat') === 'pareil' && code('Chats', 'chat') === 'pareil' && code('CHÂT', 'chat') === 'pareil', 'Indice : le mot lui-même (casse, pluriel, accent) refusé');
      ok(code('océans', 'océan') === 'pareil' && code('ocean', 'Océan') === 'pareil', 'Indice : océan / ocean / océans');
      ok(code('chaton', 'chat') === 'contient' && code('chienne', 'chien') === 'contient' && code('super chat', 'chat') === 'contient', 'Indice : contient le mot refusé');
      ok(code('chocolat', 'pain au chocolat') === 'contient' && code('chocolatine', 'pain au chocolat') === 'contient', 'Indice : un morceau d\'un mot composé refusé');
      ok(code('chevaux', 'cheval') === 'variante' && code('crepes', 'crêpe') === 'pareil' && code('pankake', 'pancake') === 'variante', 'Indice : variantes triviales (chevaux, faute de frappe) refusées');
      ok(code('ronronne', 'chat') === 'ok' && code('miaou', 'chat') === 'ok' && code('eau', 'bateau') === 'ok' && code('vague', 'mer') === 'ok', 'Indice : indices normaux acceptés (pas de faux positifs)');
      ok(code('', 'chat') === 'vide' && code('   ', 'chat') === 'vide' && code('!!!', 'chat') === 'vide' && code(42, 'chat') === 'vide', 'Indice : vide / ponctuation / non-texte refusé');
      ok(code('un deux trois quatre', 'chat') === 'long' && code('connard', 'chat') === 'grosmot', 'Indice : 3 mots max, gros mots refusés');
      ok(code('blanc', null) === 'ok' && code('x'.repeat(200), null) === 'ok' && Array.from(L.checkIndice('x'.repeat(200), null).texte).length === L.MAX_INDICE, 'Indice du fantôme (pas de mot) : tronqué à ' + L.MAX_INDICE);
      ok(L.checkIndice('<b>a</b>', null).texte.indexOf('<') < 0, 'Indice : chevrons neutralisés');
      ok(L.devineOk('Croissant', 'croissant') && L.devineOk('le croissant', 'croissant') && L.devineOk('croissants', 'croissant') && L.devineOk('croisant', 'croissant') && L.devineOk("l'océan", 'océan'), 'Fantôme : articles, pluriel, accents, 1 faute tolérés');
      ok(!L.devineOk('pain', 'croissant') && !L.devineOk('', 'croissant') && !L.devineOk('mère', 'mer') && L.devineOk('lentilles', 'lentilles') && L.devineOk('les lentilles', 'lentilles'), 'Fantôme : mauvaise réponse refusée (et « lentilles » n’est pas pris pour un article)');
      ok(!L.devineOk('chien', 'chat') && !L.devineOk('rat', 'chat'), 'Fantôme : pas de tolérance sur les mots courts');
      ok(L.filtre('espèce de connard') === 'espèce de c******' && L.filtre('un contenu content') === 'un contenu content', 'Filtre à gros mots (repris de Bouche-à-Crayon)');
      ok(L.cleanName('') === 'Anonyme' && Array.from(L.cleanName('😀'.repeat(40))).length === 16 && L.cleanName('<img src=x>').indexOf('<') < 0, 'Pseudos nettoyés');
    });
    essai('rôles', function () {
      var bon = true, pourquoi = '';
      ['normal', 'hard', 'chaos', 'vocal'].forEach(function (mode) {
        for (var n = 3; n <= 16; n++) {
          [{ imp: 0, fant: -1 }, { imp: 5, fant: 3 }, { imp: 1, fant: 0 }, { imp: 2, fant: 2 }].forEach(function (o) {
            var c = L.roleCounts(n, { mode: mode, imp: o.imp, fant: o.fant });
            if (c.imp < 1 || c.fant < 0 || c.imp + c.fant >= c.civ || c.imp + c.fant + c.civ !== n) { bon = false; pourquoi = mode + ' n=' + n + ' ' + JSON.stringify(c); }
          });
        }
      });
      ok(bon, 'Rôles : toujours ≥1 imposteur et moins de menteurs que de civils (N=3..16, tous modes)' + (pourquoi ? ' — ' + pourquoi : ''));
      var c7 = L.roleCounts(7, { mode: 'chaos' }), c3 = L.roleCounts(3, { mode: 'chaos' });
      ok(c7.imp === 2 && c7.fant === 1 && c3.imp === 1 && c3.fant === 0, 'Chaos : 2 imposteurs + 1 fantôme dès 7 joueurs, réduit à petit effectif');
      var d = [3, 6, 9, 16].map(function (n) { var c = L.roleCounts(n, { mode: 'normal', imp: 0, fant: -1 }); return c.imp + '+' + c.fant; });
      ok(d.join() === '1+0,1+1,2+1,3+2', 'Valeurs par défaut selon le nombre de joueurs (' + d.join(' ') + ')');
      ok(L.gagnant(3, 0) === 'civils' && L.gagnant(1, 1) === 'imposteurs' && L.gagnant(2, 3) === 'imposteurs' && L.gagnant(3, 1) === null && L.gagnant(2, 1) === null, 'Conditions de victoire');
      var dp = L.depouiller(['a', 'b', 'c'], { x: 'a', y: 'b', z: 'a', w: 'zz' });
      var dp2 = L.depouiller(['a', 'b'], { x: 'a', y: 'b' }), dp3 = L.depouiller(['a', 'b'], {});
      ok(dp.ex.join() === 'a' && dp.compte.a === 2 && dp2.ex.length === 2 && dp3.ex.length === 2, 'Dépouillement : majorité, égalité, aucun vote, vote hors liste ignoré');
      var st = L.cleanSettings(L.DEFAULTS, { mode: 'hack', niveau: 'ultra', themes: ['animaux', 'x', 'animaux', 5], imp: 99, fant: -5, secret: 'oui', tIndice: 7, manches: 0, max: 1000, tours: 9 });
      ok(st.mode === 'normal' && st.niveau === 'normal' && st.themes.join() === 'animaux' && st.imp === 0 && st.fant === -1 && st.secret === true && st.tIndice === 30 && st.manches === 3 && st.max === 10 && st.tours === 1, 'Réglages invalides ignorés');
      ok(L.cleanSettings(L.DEFAULTS, { mode: 'hard' }).niveau === 'hard' && L.cleanSettings(L.DEFAULTS, { mode: 'chaos' }).niveau === 'mix', 'Mode Hard → paires hard, Chaos → mélange');
    });
    essai('qr', function () {
      var q = IM.qr('https://vaelkor.github.io/projets/imposteur/?salle=ABCDE');
      ok(q && q.size === q.version * 4 + 17 && q.get(0, 0) === true && q.get(7, 7) === false, 'QR code généré (v' + (q && q.version) + ')');
    });

    /* ---------- parties complètes ---------- */
    var WC = null; // monde en cours (pour les choix de vote forcés)
    function partie(n, reglages, seed, evts) {
      evts = evts || {};
      var W = WC = World(seed, { choix: evts.choix, devine: evts.devine, presse: evts.presse });
      for (var i = 0; i < n; i++) W.add(i, evts.botOpt && evts.botOpt(i));
      W.until(function () { return W.bots.every(function (b) { return b.id; }); }, 5000);
      W.cmd({ t: 'settings', r: reglages });
      W.clock.wait(50);
      if (evts.lobby) evts.lobby(W);
      W.cmd({ t: 'start' });
      var H = W.host, last = null, garde = 0, suiteFaite = {};
      while (H.phase !== 'podium' && garde++ < 20000) {
        W.clock.wait(250);
        if (H.phase !== last) { last = H.phase; if (evts.phase) evts.phase(W, H.phase, H.R); }
        if (H.phase === 'bilan' && !suiteFaite[H.manche]) { suiteFaite[H.manche] = 1; W.clock.wait(1500); W.cmd({ t: 'suite' }); }
        if (H.phase === 'lobby' && garde > 5) break;
      }
      W.clock.wait(500);
      H.stop();
      return W;
    }
    function verifier(W, nom, o) {
      o = o || {};
      var H = W.host, bon, pq;
      ok(H.phase === 'podium', nom + ' : partie jouée jusqu\'au podium (' + H.manche + ' manches)');
      ok(H.errors === 0, nom + ' : aucune exception côté hôte' + (H.lastError ? ' (' + H.lastError.message + ')' : ''));
      ok(W.fuites.length === 0, nom + ' : aucun mot ne fuite vers un autre joueur (' + W.log.length + ' messages inspectés)' + (W.fuites.length ? ' — ' + W.fuites[0] : ''));
      // rôles + cartes
      bon = true; pq = '';
      W.manches.forEach(function (R, mi) {
        var ids = Object.keys(R.roles), c = { imposteur: 0, fantome: 0, civil: 0 };
        ids.forEach(function (pid) { c[R.roles[pid]]++; });
        var att = L.roleCounts(ids.length, H.settings);
        if (c.imposteur !== att.imp || c.fantome !== att.fant || c.civil !== att.civ) { bon = false; pq = 'compte manche ' + (mi + 1); }
        if (R.motCivil === R.motImp || !R.motCivil || !R.motImp) { bon = false; pq = 'mots'; }
        var p = IM.PAIRES[R.pair];
        if (!((p.a === R.motCivil && p.b === R.motImp) || (p.b === R.motCivil && p.a === R.motImp))) { bon = false; pq = 'paire'; }
        ids.forEach(function (pid) {
          var b = W.bot(pid); if (!b) return;
          var cartes = b.cartes.filter(function (k) { return k.manche === mi + 1; });
          if (!cartes.length) { if (!o.sauf || o.sauf.indexOf(b) < 0) { bon = false; pq = 'pas de carte ' + b.nom; } return; }
          cartes.forEach(function (k) {
            var role = R.roles[pid];
            if (role === 'civil' && (k.mot !== R.motCivil || (H.settings.secret ? k.role !== undefined : k.role !== 'civil'))) { bon = false; pq = 'carte civil'; }
            if (role === 'imposteur' && (k.mot !== R.motImp || (H.settings.secret ? k.role !== undefined : k.role !== 'imposteur'))) { bon = false; pq = 'carte imposteur'; }
            if (role === 'fantome' && (k.mot !== null || k.role !== 'fantome')) { bon = false; pq = 'carte fantôme'; }
            if (H.settings.secret && role !== 'fantome' && Object.keys(k).sort().join() !== 'compte,manche,mot,t,theme') { bon = false; pq = 'forme carte ' + Object.keys(k).join(); }
          });
        });
      });
      ok(bon && W.manches.length === H.manche, nom + ' : rôles bien comptés, civils = même mot, imposteurs = mot partenaire, fantômes = rien' + (H.settings.secret ? ' (cartes indiscernables)' : '') + (pq ? ' — ' + pq : ''));
      // ordre de parole + indices valides
      bon = true; pq = '';
      W.manches.forEach(function (R, mi) {
        var parT = {};
        R.indices.forEach(function (x) { (parT[x.tour] = parT[x.tour] || []).push(x); });
        var ordres = {};
        W.log.forEach(function (l) { if (l.manche !== mi + 1 || l.str.indexOf('"t":"parole"') < 0) return; var m = JSON.parse(l.str); if (!ordres[m.tour]) ordres[m.tour] = m.ordre; });
        Object.keys(parT).forEach(function (t) {
          var ids = parT[t].map(function (x) { return x.id; });
          var att = (ordres[t] || []).filter(function (pid) { return ids.indexOf(pid) >= 0 || !R.elim.some(function (e) { return e.id === pid && e.kick; }); });
          if (ids.join() !== att.join()) { bon = false; pq = 'ordre manche ' + (mi + 1) + ' tour ' + t + ' : ' + ids.join() + ' ≠ ' + att.join(); }
          parT[t].forEach(function (x) {
            if (x.passe || x.vocal) return;
            var role = R.roles[x.id], mot = role === 'civil' ? R.motCivil : role === 'imposteur' ? R.motImp : null;
            if (!L.checkIndice(x.texte, mot).ok) { bon = false; pq = 'indice invalide « ' + x.texte + ' » pour ' + mot; }
          });
          if (L.vocal(H.settings) && parT[t].some(function (x) { return x.texte; })) { bon = false; pq = 'texte en mode vocal'; }
        });
      });
      ok(bon, nom + ' : ordre de parole respecté, chacun parle une fois par tour, indices tous valides' + (pq ? ' — ' + pq : ''));
      // votes, égalités, éliminations
      bon = true; pq = '';
      W.manches.forEach(function (R, mi) {
        var elims = R.elim.filter(function (e) { return !e.kick; }), k = 0;
        R.tours.forEach(function (t, i) {
          if (t.designe) { if (elims[k++].id !== t.designe) { bon = false; pq = 'désigné'; } return; }
          var d = L.depouiller(t.cands, t.votes);
          if (JSON.stringify(d.compte) !== JSON.stringify(t.compte)) { bon = false; pq = 'compte'; }
          for (var v in t.votes) if (v === t.votes[v] || t.cands.indexOf(t.votes[v]) < 0) { bon = false; pq = 'vote illégal'; }
          if (d.ex.length === 1) { var e = elims[k++]; if (!e || e.id !== d.ex[0] || e.hasard) { bon = false; pq = 'élimination ≠ majorité (manche ' + (mi + 1) + ')'; } }
          else if (!t.revote) { var nx = R.tours[i + 1]; if (nx && (!nx.revote || nx.cands.slice().sort().join() !== d.ex.slice().sort().join())) { bon = false; pq = 'pas de second tour entre ex aequo'; } }
          else { var e2 = elims[k++]; if (!e2 || d.ex.indexOf(e2.id) < 0 || !e2.hasard) { bon = false; pq = 'hasard hors ex aequo'; } }
        });
        if (k !== elims.length) { bon = false; pq = 'éliminations sans vote ' + k + '/' + elims.length; }
      });
      ok(bon, nom + ' : dépouillements exacts, égalités → second tour puis hasard' + (pq ? ' — ' + pq : ''));
      // fin de manche + scores
      bon = true; pq = '';
      var pts = {};
      W.manches.forEach(function (R, mi) {
        var b = R.bilan, civ = 0, ment = 0;
        Object.keys(R.roles).forEach(function (pid) { if (R.alive[pid]) { if (R.roles[pid] === 'civil') civ++; else ment++; } });
        var g = L.gagnant(civ, ment);
        if (b.gagnant === 'fantome') { if (!R.devine || !R.devine.ok || !L.devineOk(R.devine.texte, R.motCivil)) { bon = false; pq = 'fantôme gagnant sans bonne réponse'; } }
        else if (g !== b.gagnant) { bon = false; pq = 'gagnant ' + b.gagnant + ' ≠ ' + g + ' (civ ' + civ + ', menteurs ' + ment + ')'; }
        if (b.motCivil !== R.motCivil || b.motImp !== R.motImp) { bon = false; pq = 'mots au bilan'; }
        Object.keys(R.roles).forEach(function (pid) {
          var role = R.roles[pid], gg = 0;
          if (b.gagnant === 'civils' && role === 'civil') gg += 2;
          if (b.gagnant === 'imposteurs' && role !== 'civil') gg += 4;
          if (b.gagnant === 'fantome' && pid === R.devineId) gg += 6;
          R.tours.forEach(function (t, i) { if (i < R.tours.length - 1 && R.tours[i + 1].revote) return; if (t.votes[pid] && R.roles[t.votes[pid]] !== 'civil') gg++; });
          if (b.gains[pid] !== gg) { bon = false; pq = 'gain ' + pid + ' ' + b.gains[pid] + ' ≠ ' + gg; }
          pts[pid] = (pts[pid] || 0) + gg;
        });
        if (mi > 0 && b.manche !== mi + 1) bon = false;
      });
      H.order.forEach(function (pid) { if ((pts[pid] || 0) !== H.players[pid].pts) { bon = false; pq = 'total ' + pid; } });
      ok(bon, nom + ' : vainqueur de chaque manche correct, points recalculés identiques' + (pq ? ' — ' + pq : ''));
      var paires = H.historique.map(function (x) { return x.pair; });
      ok(paires.filter(function (x, i) { return paires.indexOf(x) !== i; }).length === 0, nom + ' : aucune paire répétée dans la session (' + paires.length + ' manches)');
      var actifs = W.bots.filter(function (b) { return !b.kicked && b.connected && (!o.sauf || o.sauf.indexOf(b) < 0); });
      ok(actifs.every(function (b) { return b.podium && b.podium.classement.length === H.order.length && b.bilans.length === H.manche; }), nom + ' : tout le monde reçoit chaque bilan et le podium');
      if (o.n) ok(H.order.length === o.n, nom + ' : ' + o.n + ' joueurs');
    }

    var MODES = ['normal', 'hard', 'chaos', 'vocal'];
    [3, 4, 6, 9, 16].forEach(function (nb, ni) {
      MODES.forEach(function (mode, mi) {
        essai(nb + ' joueurs ' + mode, function () {
          var reg = { mode: mode, manches: nb >= 9 ? 2 : 3, tIndice: 20, tDebat: 30, tVote: 20, max: 16, secret: (ni + mi) % 2 === 0 };
          if (mode === 'vocal') reg.niveau = 'mix';
          if (nb === 6 && mode === 'normal') reg.tours = 2;
          var W = partie(nb, reg, 100 + ni * 10 + mi, { presse: mi % 2 === 1 });
          verifier(W, nb + ' joueurs ' + L.MODES[mode].emoji + ' ' + mode + (reg.secret ? ' secret' : ''), { n: nb });
          if (mode === 'hard') ok(W.manches.every(function (R) { return R.hard; }), nb + ' joueurs hard : uniquement des paires hard');
          if (mode === 'normal') ok(W.manches.every(function (R) { return !R.hard; }), nb + ' joueurs normal : uniquement des paires normales');
        });
      });
    });

    function rolesDe(W, role) { var R = W.host.R; return W.host.order.filter(function (pid) { return R && R.roles[pid] === role && R.alive[pid]; }); }

    essai('égalité → hasard', function () {
      var W, A, C;
      W = partie(5, { mode: 'normal', imp: 1, fant: 0, manches: 1, tVote: 20, tDebat: 30 }, 7, {
        choix: function (bot, m) {
          var ids = WC.host.order; A = ids[0]; C = ids[2];
          if (!m.revote) {
            if (bot.id === ids[0] || bot.id === ids[1]) return C;
            if (bot.id === ids[2] || bot.id === ids[3]) return A;
            return false;
          }
          if (bot.id === A) return C;
          if (bot.id === C) return A;
          return false;
        },
        phase: function (W, ph) { if (ph === 'revele') W.host.onData('local', JSON.stringify({ t: 'finir' })); }
      });
      var R = W.host.R, egal = W.bots[1].recus.filter(function (m) { return m.t === 'egalite'; })[0];
      var vote2 = W.bots[1].votes.filter(function (m) { return m.revote; })[0];
      ok(egal && egal.ids.slice().sort().join() === [A, C].sort().join(), 'Égalité 2-2 annoncée à tous');
      ok(vote2 && vote2.candidats.slice().sort().join() === [A, C].sort().join(), 'Second tour uniquement entre les ex aequo');
      var rv = W.bots[1].reveles[0];
      ok(rv && rv.hasard && [A, C].indexOf(rv.id) >= 0 && R.tours.length === 2, 'Nouvelle égalité → le hasard tranche entre les ex aequo');
      ok(W.host.errors === 0, 'Égalité : aucune erreur');
    });
    essai('égalité → second tour décisif', function () {
      var W, A, C;
      W = partie(5, { mode: 'normal', imp: 1, fant: 0, manches: 1, tVote: 20 }, 8, {
        choix: function (bot, m) {
          var ids = WC.host.order; A = ids[0]; C = ids[2];
          if (!m.revote) { if (bot.id === ids[0] || bot.id === ids[1]) return C; if (bot.id === ids[2] || bot.id === ids[3]) return A; return false; }
          return bot.id === C ? A : C;
        },
        phase: function (W, ph) { if (ph === 'revele') W.host.onData('local', JSON.stringify({ t: 'finir' })); }
      });
      var rv = W.bots[0].reveles[0];
      ok(rv && rv.id === C && !rv.hasard && rv.compte[C] === 4, 'Second tour : la majorité élimine (4 voix contre 1)');
    });

    essai('fantôme devine juste', function () {
      var W = partie(6, { mode: 'normal', imp: 1, fant: 1, manches: 1, tVote: 20 }, 9, {
        choix: function (bot, m) { var f = rolesDe(WC, 'fantome')[0]; return f && f !== bot.id ? f : null; },
        devine: function () { return 'Le ' + L.fold(WC.host.R.motCivil).toUpperCase() + 'S'; }
      });
      var R = W.manches[0], f = Object.keys(R.roles).filter(function (p) { return R.roles[p] === 'fantome'; })[0];
      ok(R.bilan.gagnant === 'fantome' && R.devine.ok && R.bilan.gains[f] >= 6, 'Fantôme éliminé qui devine le mot civil (majuscules, sans accent, pluriel, article) → il gagne la manche');
      ok(W.bots.every(function (b) { return b.id === f || !b.recus.some(function (m) { return m.t === 'devine' && m.id === b.id; }); }), 'Seul le fantôme est invité à deviner');
      verifier(W, 'Fantôme gagnant', { n: 6 });
    });
    essai('fantôme se trompe', function () {
      var W = partie(6, { mode: 'normal', imp: 1, fant: 1, manches: 1, tVote: 20 }, 10, {
        choix: function (bot) { var f = rolesDe(WC, 'fantome')[0] || rolesDe(WC, 'imposteur')[0]; return f && f !== bot.id ? f : null; },
        devine: function () { return 'xylophone géant'; }
      });
      var R = W.manches[0];
      ok(R.devine && !R.devine.ok && R.bilan.gagnant === 'civils' && R.elim.length === 2, 'Fantôme qui se trompe : la partie continue, puis l\'imposteur tombe → victoire des civils');
      verifier(W, 'Fantôme perdant', { n: 6 });
    });
    essai('imposteurs gagnent à la parité', function () {
      var W = partie(4, { mode: 'normal', imp: 1, fant: 0, manches: 1, tVote: 20 }, 11, {
        choix: function (bot) { var c = rolesDe(WC, 'civil').filter(function (x) { return x !== bot.id; })[0]; return c || null; }
      });
      var R = W.manches[0];
      ok(R.bilan.gagnant === 'imposteurs' && R.elim.length === 2, 'Deux civils éliminés → 1 contre 1 → les imposteurs gagnent');
      verifier(W, 'Parité', { n: 4 });
    });

    essai('déconnexions / reconnexions', function () {
      var cible, absentVote, cartesAvant = 0, W;
      W = partie(6, { mode: 'normal', imp: 1, fant: 1, manches: 2, tIndice: 30, tVote: 30, tDebat: 30 }, 12, {
        phase: function (W, ph, R) {
          var H = W.host;
          if (ph === 'indices' && H.manche === 1 && !cible) {
            var pid = R.parole[R.cur] === W.bots[0].id ? R.parole[R.cur + 1] : R.parole[R.cur];
            cible = W.bot(pid);
            W.disconnect(cible);
            W.clock.wait(L.GRACE_ABSENT + 3000);
            ok(R.indices.some(function (x) { return x.id === cible.id && x.passe === 'absent'; }), 'Un joueur déconnecté pendant son tour est sauté après le délai de grâce');
          }
          if (ph === 'vote' && H.manche === 1 && cible && !cible.connected) {
            cartesAvant = cible.cartes.length;
            W.reconnect(cible); W.clock.wait(400);
            ok(cible.cartes.length === cartesAvant + 1 && cible.cartes[cible.cartes.length - 1].mot === cible.cartes[0].mot, 'Reconnexion (pseudo + jeton) : il récupère SA carte, même mot');
            ok(cible.votes.length > 0 && cible.votes[cible.votes.length - 1].candidats.length > 0, 'Reconnexion : il reçoit le vote en cours');
            absentVote = W.bots.filter(function (b) { return b !== cible && b !== W.bots[0] && R.alive[b.id] && !R.votes[b.id]; })[0];
            if (absentVote) W.disconnect(absentVote);
          }
          if (ph === 'carte' && H.manche === 2 && absentVote && !absentVote.connected) { W.reconnect(absentVote); W.clock.wait(300); }
        }
      });
      ok(cible && W.host.players[cible.id] && Object.keys(W.host.players).length === 6, 'Pas de joueur fantôme créé par les reconnexions');
      verifier(W, 'Déconnexions', { n: 6, sauf: [absentVote] });
    });
    essai('remplacement 2e onglet', function () {
      var W = World(13); for (var i = 0; i < 3; i++) W.add(i);
      W.clock.wait(300);
      var b = W.bots[2]; W.reconnect(b, true); W.clock.wait(400);
      ok(b.oldMsgs.some(function (m) { return m.t === 'err' && m.code === 'remplace'; }) && Object.keys(W.host.players).length === 3, 'Ancienne connexion remplacée proprement (2e onglet)');
      W.host.stop();
    });

    essai('exclusion', function () {
      var kicked, W;
      W = partie(4, { mode: 'normal', imp: 1, fant: 0, manches: 1, tVote: 20 }, 14, {
        phase: function (W, ph, R) {
          if (ph === 'indices' && !kicked) {
            var imp = rolesDe(W, 'imposteur')[0];
            if (imp === W.bots[0].id) return;
            kicked = W.bot(imp);
            W.cmd({ t: 'kick', id: imp }); W.clock.wait(400);
            ok(kicked.kicked, 'Exclusion en pleine manche : le joueur est prévenu');
            ok(W.host.phase === 'bilan' && W.host.R.bilan.gagnant === 'civils', 'Exclure le seul imposteur → les civils gagnent la manche');
            W.reconnect(kicked); W.clock.wait(400);
            ok(kicked.errs.indexOf('banni') >= 0, 'L\'exclu ne peut pas revenir avec son jeton');
          }
        }
      });
      ok(kicked && W.host.errors === 0 && W.host.phase === 'podium', 'Exclusion : la partie se termine normalement');
    });
    essai('exclusion pendant le vote', function () {
      var kicked, W;
      W = partie(6, { mode: 'normal', imp: 1, fant: 1, manches: 1, tVote: 30 }, 15, {
        phase: function (W, ph, R) {
          if (ph === 'vote' && !kicked) {
            var c = rolesDe(W, 'civil').filter(function (x) { return x !== W.bots[0].id; })[0];
            kicked = W.bot(c);
            W.cmd({ t: 'kick', id: c }); W.clock.wait(300);
            ok(R.cands.indexOf(c) < 0 && !R.alive[c], 'Exclusion pendant le vote : retiré des candidats');
          }
        }
      });
      verifier(W, 'Exclusion pendant le vote', { n: 6, sauf: [kicked], kick: true });
    });

    essai('indices refusés via le réseau', function () {
      var W = partie(4, { mode: 'normal', manches: 1, tIndice: 30 }, 16, { botOpt: function (i) { return { tricheur: i === 1 || i === 2 }; } });
      var t1 = W.bots[1], t2 = W.bots[2];
      ok(t1.refus.length >= 1 && t2.refus.length >= 1 && t1.refus.concat(t2.refus).every(function (c) { return c === 'pareil' || c === 'variante' || c === 'contient'; }), 'Indice = son propre mot → refusé avec un message (' + t1.refus.concat(t2.refus).join(',') + ')');
      verifier(W, 'Tricheurs', { n: 4 });
    });

    essai('messages pourris', function () {
      var W = World(17, { reglages: { max: 6 } });
      for (var i = 0; i < 5; i++) W.add(i);
      W.clock.wait(300);
      var b7 = W.add(6, { nom: 'Retard' }); W.clock.wait(100);
      var b8 = W.add(7, { nom: 'Retard2' }); W.clock.wait(300);
      ok(b8.errs.indexOf('pleine') >= 0, 'Salle pleine → joueur refusé');
      W.bots = W.bots.filter(function (b) { return b !== b8; });
      W.raw(W.bots[1], JSON.stringify({ t: 'start' })); W.clock.wait(50);
      ok(W.host.phase === 'lobby', 'Un invité ne peut pas lancer la partie');
      W.raw(W.bots[1], JSON.stringify({ t: 'settings', r: { mode: 'chaos' } })); W.clock.wait(50);
      ok(W.host.settings.mode === 'normal', 'Un invité ne peut pas changer les réglages');
      W.cmd({ t: 'settings', r: { tVote: 20, tIndice: 20, tDebat: 30 } });
      W.cmd({ t: 'start' }); W.clock.wait(500);
      var H = W.host, v = W.bots[2], badAvant = H.bad;
      var intrus = W.add(9, { nom: 'Intrus' }); W.clock.wait(300);
      ok(intrus.errs.indexOf('encours') >= 0, 'Impossible de rejoindre une partie en cours');
      W.bots.pop();
      var pourris = ['pas du json', '', '{}', '[]', 'null', '42', '{"t":5}', 'x'.repeat(L.MAX_MSG + 1), '{"t":"indice","texte":"' + 'a'.repeat(5000) + '"}',
        JSON.stringify({ t: 'indice', texte: 'hors tour' }), JSON.stringify({ t: 'vote', id: v.id }), JSON.stringify({ t: 'vote', id: 'p999' }), JSON.stringify({ t: 'vote', id: { a: 1 } }),
        JSON.stringify({ t: 'devine', texte: 'x' }), JSON.stringify({ t: 'kick', id: W.bots[0].id }), JSON.stringify({ t: 'skip' }), JSON.stringify({ t: 'suite' }),
        JSON.stringify({ t: 'finir' }), JSON.stringify({ t: 'relobby' }), JSON.stringify({ t: 'designe', id: W.bots[1].id }), JSON.stringify({ t: '__proto__' }),
        JSON.stringify({ t: 'constructor' }), JSON.stringify({ t: 'hello', nom: 'Re' }), JSON.stringify({ t: 'profil', nom: 'Nouveau' })];
      pourris.forEach(function (s) { W.raw(v, s); });
      H.onData(v.conn, 12345); H.onData(v.conn, { t: 'pong' }); H.onData('inconnu', '{"t":"hello"}');
      ok(H.bad >= badAvant + pourris.length && H.errors === 0, pourris.length + 3 + ' messages malformés / interdits / trop gros ignorés sans planter');
      ok(H.phase !== 'lobby' && H.phase !== 'podium' && !W.bots[0].kicked && H.players[v.id].nom === v.nom, 'Les commandes d\'hôte venant d\'un invité sont ignorées');
      W.clock.wait(1100);
      for (i = 0; i < 80; i++) W.raw(v, '{"t":"pong"}');
      ok(H.lastBad === 'flood', 'Anti-flood actif');
      W.clock.wait(1100);
      if (H.phase === 'carte') W.cmd({ t: 'skip' }); // le « prêt » du flooder a été jeté par l'anti-flood : l'hôte force
      W.until(function () { return H.phase === 'vote'; }, 400000);
      W.raw(W.bots[3], JSON.stringify({ t: 'vote', id: W.bots[3].id }));
      ok(H.lastBad === 'vote-cible' && !H.R.votes[W.bots[3].id], 'Voter contre soi-même : refusé (' + H.phase + ' ' + H.lastBad + ')');
      H.stop();
    });

    essai('salon', function () {
      var W = World(18);
      W.add(0); W.add(1); W.clock.wait(200);
      W.cmd({ t: 'start' }); W.clock.wait(200);
      ok(W.host.phase === 'lobby' && W.bots[0].errs.indexOf('pasassez') >= 0, 'Impossible de lancer à 2');
      var b = W.add(2, { nom: 'Bot1' }); W.clock.wait(200);
      ok(W.host.players[b.id].nom === 'Bot1 2', 'Pseudo en double renommé');
      W.raw(b, JSON.stringify({ t: 'profil', nom: '<img src=x onerror=alert(1)> connard' })); W.clock.wait(50);
      var nm = W.host.players[b.id].nom;
      ok(nm.indexOf('<') < 0 && Array.from(nm).length <= 16, 'Pseudo nettoyé (' + nm + ')');
      W.disconnect(W.bots[1]); W.clock.wait(200);
      ok(Object.keys(W.host.players).length === 2, 'Un joueur qui part disparaît du salon');
      W.cmd({ t: 'kick', id: W.bots[2].id }); W.clock.wait(400);
      ok(Object.keys(W.host.players).length === 1 && W.bots[2].kicked, 'Exclusion au salon');
      W.host.stop();
    });

    essai('un seul téléphone', function () {
      var W = World(19, { local: true, hostConn: 'l0', reglages: { mode: 'vocal', tIndice: 0, tDebat: 0, tVote: 0, manches: 1 } });
      for (var i = 0; i < 5; i++) W.add(i, { cid: 'l' + i, paresseux: true });
      W.clock.wait(300);
      var H = W.host;
      W.cmd({ t: 'start' }); W.clock.wait(200);
      var ok1 = H.phase === 'carte' && W.bots.every(function (b) { var k = b.cartes[0]; return k && k.pour === b.id; });
      ok(ok1, 'Un seul téléphone : chaque carte est adressée à son joueur (écran de confidentialité)');
      W.bots.forEach(function (b) { H.onData(b.conn, JSON.stringify({ t: 'pret' })); });
      W.clock.wait(1000);
      ok(H.phase === 'indices', 'Un seul téléphone : tout le monde prêt → indices');
      var g = 0;
      while (H.phase === 'indices' && g++ < 20) { var pid = H.R.parole[H.R.cur]; H.onData(H.players[pid].conn, JSON.stringify({ t: 'indice' })); W.clock.wait(50); }
      ok(H.phase === 'debat' && H.R.indices.length === 5 && H.R.indices.every(function (x) { return x.vocal; }), 'Un seul téléphone : tours de parole à voix haute');
      W.cmd({ t: 'skip' }); W.clock.wait(100);
      var imp = Object.keys(H.R.roles).filter(function (p) { return H.R.roles[p] === 'imposteur'; })[0];
      H.onData('l1', JSON.stringify({ t: 'designe', id: imp }));
      ok(H.phase === 'vote', 'Un seul téléphone : seul l\'appareil hôte peut désigner');
      W.cmd({ t: 'designe', id: imp }); W.clock.wait(100);
      ok(H.phase === 'revele' && H.R.reveleMsg.id === imp && H.R.reveleMsg.designe, 'Un seul téléphone : vote à main levée → élimination désignée');
      W.cmd({ t: 'suite' }); W.clock.wait(100);
      ok(H.phase === 'bilan' && H.R.bilan.gagnant === 'civils', 'Un seul téléphone : bilan de manche');
      W.cmd({ t: 'suite' }); W.clock.wait(100);
      ok(H.phase === 'podium' && H.errors === 0, 'Un seul téléphone : podium');
      var W2 = World(20); for (i = 0; i < 3; i++) W2.add(i); W2.clock.wait(200); W2.cmd({ t: 'start' }); W2.clock.wait(100); W2.cmd({ t: 'skip' }); W2.clock.wait(100); W2.cmd({ t: 'skip' }); W2.cmd({ t: 'skip' }); W2.cmd({ t: 'skip' }); W2.cmd({ t: 'skip' }); W2.clock.wait(100);
      W2.cmd({ t: 'designe', id: W2.bots[1].id });
      ok(W2.host.lastBad === 'inconnu:designe' && W2.host.phase !== 'revele', 'En ligne, « désigner » est interdit même à l\'hôte');
      H.stop(); W2.host.stop();
    });

    ok(!(root.__erreurs && root.__erreurs.length), 'Aucune erreur JavaScript sur la page');
    res.lignes.push({ ok: true, nom: '(durée : ' + (Date.now() - t0) + ' ms)' });
    done(res);
  };
})(typeof window !== 'undefined' ? window : this);
