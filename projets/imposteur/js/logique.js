/* Mytho — logique de jeu (aucun DOM, aucun réseau).
 * L'hôte fait autorité : il reçoit des chaînes JSON brutes de chaque connexion, valide TOUT,
 * et renvoie des messages via o.send(connId, chaineJSON).
 * Règle d'or : le mot d'un joueur ne part QUE vers ce joueur (message « carte »), jusqu'au bilan de la manche. */
(function (root) {
  'use strict';
  var IM = root.IM = root.IM || {};
  var L = IM.L = {};

  L.MAX_NAME = 16;
  L.MAX_INDICE = 24;
  L.MAX_MSG = 4000;
  L.MIN_PLAYERS = 3;
  L.MAX_PLAYERS = 16;
  L.GRACE_ABSENT = 12000;   // un absent ne bloque plus après 12 s
  L.REVEAL_MS = 7000;       // durée de la révélation avant la suite automatique
  L.EGALITE_MS = 3500;      // pause avant le second tour de vote
  L.T_DEVINE = 30;          // secondes pour la tentative du fantôme
  L.PING_EVERY = 4000;
  L.TIMEOUT_CONN = 16000;

  L.MODES = {
    normal: { nom: 'Normal', emoji: '🕵️', niveau: 'normal' },
    hard: { nom: 'Hard', emoji: '🧠', niveau: 'hard' },
    chaos: { nom: 'Chaos', emoji: '🌪️', niveau: 'mix', tIndice: 15, tDebat: 45, tVote: 25 },
    vocal: { nom: 'Vocal', emoji: '🎙️' }
  };
  L.NIVEAUX = ['normal', 'hard', 'mix'];
  L.T_INDICE = [0, 15, 20, 30, 45, 60];
  L.T_DEBAT = [0, 30, 45, 60, 90, 120, 180];
  L.T_VOTE = [0, 20, 25, 30, 45, 60, 90];
  L.DEFAULTS = { mode: 'normal', niveau: 'normal', themes: [], imp: 0, fant: -1, secret: true, tIndice: 30, tDebat: 60, tVote: 30, manches: 3, tours: 1, max: 10 };

  /* ---------- normalisation / comparaison de mots ---------- */
  var ACC = { 'à': 'a', 'â': 'a', 'ä': 'a', 'á': 'a', 'ã': 'a', 'å': 'a', 'é': 'e', 'è': 'e', 'ê': 'e', 'ë': 'e', 'î': 'i', 'ï': 'i', 'í': 'i', 'ì': 'i',
    'ô': 'o', 'ö': 'o', 'ó': 'o', 'ò': 'o', 'õ': 'o', 'û': 'u', 'ü': 'u', 'ù': 'u', 'ú': 'u', 'ç': 'c', 'ñ': 'n', 'ÿ': 'y', 'œ': 'oe', 'æ': 'ae' };
  L.fold = function (s) {
    s = String(s || '').toLowerCase();
    var out = '';
    for (var i = 0; i < s.length; i++) out += ACC.hasOwnProperty(s[i]) ? ACC[s[i]] : s[i];
    return out;
  };
  L.norm = function (s) { return L.fold(s).replace(/[^a-z0-9]/g, ''); };
  function stemWord(n) { return n.length > 3 && /[sx]$/.test(n) ? n.slice(0, -1) : n; }
  L.stem = function (s) { return stemWord(L.norm(s)); };
  L.tokens = function (s) { return L.fold(s).split(/[^a-z0-9]+/).filter(Boolean).map(stemWord); };
  L.lev = function (a, b) {
    if (a === b) return 0;
    if (Math.abs(a.length - b.length) > 3) return 9;
    var prev = [], cur, i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      cur = [i];
      for (j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
    return prev[b.length];
  };

  /* ---------- filtre à gros mots (repris de Bouche-à-Crayon : masque, ne bloque pas) ---------- */
  var FOLD = { 'à': 'a', 'â': 'a', 'ä': 'a', 'á': 'a', 'ã': 'a', 'é': 'e', 'è': 'e', 'ê': 'e', 'ë': 'e', 'î': 'i', 'ï': 'i', 'í': 'i', 'ì': 'i',
    'ô': 'o', 'ö': 'o', 'ó': 'o', 'ò': 'o', 'û': 'u', 'ü': 'u', 'ù': 'u', 'ú': 'u', 'ç': 'c', 'ñ': 'n', 'ÿ': 'y',
    '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', '$': 's', '€': 'e', '!': 'i' };
  var GROS = ['connard', 'connards', 'connasse', 'connasses', 'conne', 'connes', 'con', 'cons', 'salope', 'salopes', 'salop', 'salaud', 'salauds',
    'pute', 'putes', 'putain', 'putains', 'pouffiasse', 'petasse', 'grognasse', 'encule', 'enculee', 'encules', 'enculer',
    'enfoire', 'enfoiree', 'enfoires', 'batard', 'batards', 'batarde', 'merde', 'merdes', 'merdique', 'emmerde', 'emmerder', 'chier', 'chiant', 'chiante',
    'nique', 'niquer', 'niquez', 'ntm', 'fdp', 'tg', 'pd', 'pede', 'pedes', 'tapette', 'gouine', 'negre', 'negro', 'bougnoule', 'bicot', 'youpin',
    'bite', 'bites', 'couille', 'couilles', 'branleur', 'branleuse', 'branler', 'foutre', 'trouduc', 'teub', 'zob', 'schneck', 'nichon', 'nichons',
    'abruti', 'abrutie', 'gogol', 'triso', 'pouilleux', 'fuck', 'fucking', 'shit', 'bitch', 'dick', 'ptn', 'bordel'];
  var GROS_RE = new RegExp('(^|[^a-z])(' + GROS.join('|') + ')(?![a-z])', 'g');
  function foldF(s) {
    var out = '';
    for (var i = 0; i < s.length; i++) { var c = s[i].toLowerCase(); out += FOLD[c] || (c.length === 1 ? c : s[i]); }
    return out;
  }
  L.filtre = function (s) {
    if (!s) return s;
    var f = foldF(s);
    if (f.length !== s.length) return s;
    var chars = s.split(''), m; GROS_RE.lastIndex = 0;
    while ((m = GROS_RE.exec(f))) {
      var start = m.index + m[1].length, len = m[2].length;
      for (var k = start + 1; k < start + len; k++) chars[k] = '*';
      GROS_RE.lastIndex = start + len;
    }
    return chars.join('');
  };

  /* ---------- nettoyage / validation ---------- */
  var CTRL = /[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁠-⁤⁦-⁩﻿￹-￻]/g;
  L.cleanRaw = function (s, max) {
    if (typeof s !== 'string') return '';
    s = s.slice(0, max * 6).replace(CTRL, ' ').replace(/[<>]/g, function (c) { return c === '<' ? '‹' : '›'; }).replace(/\s+/g, ' ').trim();
    var arr = Array.from(s);
    if (arr.length > max) s = arr.slice(0, max).join('').trim();
    return s;
  };
  L.cleanText = function (s, max) { return L.filtre(L.cleanRaw(s, max)); };
  L.cleanName = function (s) { return L.cleanText(s, L.MAX_NAME) || 'Anonyme'; };
  function isInt(v, lo, hi) { return typeof v === 'number' && v === Math.floor(v) && v >= lo && v <= hi; }
  L.isInt = isInt;

  /* Vérifie un indice. Renvoie { ok: true, texte } ou { ok: false, code }.
   * On ne compare qu'au mot DU JOUEUR (comparer au mot des autres révélerait ce mot via le message d'erreur). */
  L.checkIndice = function (raw, mot) {
    var c = L.cleanRaw(raw, L.MAX_INDICE);
    if (!c || !/[a-z0-9]/.test(L.fold(c))) return { ok: false, code: 'vide' };
    if (L.filtre(c) !== c) return { ok: false, code: 'grosmot' };
    if (c.split(' ').length > 3) return { ok: false, code: 'long' };
    if (mot) {
      var cn = L.stem(c), mn = L.stem(mot);
      if (cn === mn) return { ok: false, code: 'pareil' };
      if ((mn.length >= 3 && cn.indexOf(mn) >= 0) || (cn.length >= 4 && mn.indexOf(cn) >= 0)) return { ok: false, code: 'contient' };
      if (mn.length >= 4 && L.lev(cn, mn) <= (mn.length >= 8 ? 2 : 1)) return { ok: false, code: 'variante' };
      var tc = L.tokens(c), tm = L.tokens(mot).filter(function (t) { return t.length >= 4; });
      for (var i = 0; i < tm.length; i++) for (var j = 0; j < tc.length; j++) {
        if (tc[j].indexOf(tm[i]) >= 0 || (tc[j].length >= 4 && tm[i].indexOf(tc[j]) >= 0)) return { ok: false, code: 'contient' };
        if (tc[j].length >= 4 && L.lev(tc[j], tm[i]) <= 1) return { ok: false, code: 'variante' };
      }
    }
    return { ok: true, texte: c };
  };
  L.MSG_INDICE = {
    vide: 'Écris au moins un vrai mot 😉',
    grosmot: 'On reste poli, détective 😇',
    long: 'Un indice = 3 mots max !',
    pareil: 'Bien tenté… mais c\'est carrément ton mot 😅',
    contient: 'Ton indice contient ton mot (ou l\'inverse). Trop facile !',
    variante: 'Presque ton mot… on a vu la feinte 👀'
  };
  // Tentative du fantôme : articles ignorés, pluriel/accents ignorés, 1 faute tolérée sur les mots longs.
  L.devineOk = function (guess, mot) {
    var g = L.fold(L.cleanRaw(guess, 40)).replace(/^(?:(?:le|la|les|un|une|des|du|de la)\s+|l\s*'\s*)/, '');
    var gn = L.stem(g), mn = L.stem(mot);
    if (!gn) return false;
    return gn === mn || (mn.length >= 5 && L.lev(gn, mn) <= 1);
  };

  L.cleanSettings = function (cur, m) {
    var r = {}, k;
    for (k in cur) r[k] = cur[k];
    r.themes = (cur.themes || []).slice();
    if (!m || typeof m !== 'object') return r;
    if (typeof m.mode === 'string' && L.MODES.hasOwnProperty(m.mode) && m.mode !== r.mode) {
      r.mode = m.mode;
      if (L.MODES[m.mode].niveau) r.niveau = L.MODES[m.mode].niveau;
    }
    if (typeof m.niveau === 'string' && L.NIVEAUX.indexOf(m.niveau) >= 0) r.niveau = m.niveau;
    if (Array.isArray(m.themes) && m.themes.length <= 64) {
      var ok = {}, ids = IM.THEMES.map(function (t) { return t.id; });
      r.themes = m.themes.filter(function (t) { if (typeof t !== 'string' || ids.indexOf(t) < 0 || ok[t]) return false; ok[t] = 1; return true; });
      if (r.themes.length === ids.length) r.themes = [];
    }
    if (isInt(m.imp, 0, 5)) r.imp = m.imp;
    if (isInt(m.fant, -1, 3)) r.fant = m.fant;
    if (typeof m.secret === 'boolean') r.secret = m.secret;
    if (L.T_INDICE.indexOf(m.tIndice) >= 0) r.tIndice = m.tIndice;
    if (L.T_DEBAT.indexOf(m.tDebat) >= 0) r.tDebat = m.tDebat;
    if (L.T_VOTE.indexOf(m.tVote) >= 0) r.tVote = m.tVote;
    if (isInt(m.manches, 1, 10)) r.manches = m.manches;
    if (isInt(m.tours, 1, 3)) r.tours = m.tours;
    if (isInt(m.max, L.MIN_PLAYERS, L.MAX_PLAYERS)) r.max = m.max;
    return r;
  };
  L.duree = function (st, quoi) {
    var md = L.MODES[st.mode] || {};
    return md[quoi] !== undefined ? md[quoi] : st[quoi];
  };
  L.vocal = function (st) { return st.mode === 'vocal'; };

  /* ---------- rôles ---------- */
  L.maxMenteurs = function (n) { return Math.max(1, Math.floor((n - 1) / 2)); };
  L.roleCounts = function (n, st) {
    var imp, fant;
    if (st.mode === 'chaos') { imp = 2; fant = 1; }
    else {
      imp = st.imp > 0 ? st.imp : (n <= 6 ? 1 : n <= 11 ? 2 : 3);
      fant = st.fant >= 0 ? st.fant : (n <= 5 ? 0 : n <= 11 ? 1 : 2);
    }
    var max = L.maxMenteurs(n);
    if (st.mode === 'chaos') { while (imp + fant > max && imp > 1) imp--; }
    while (imp + fant > max && fant > 0) fant--;
    while (imp + fant > max && imp > 1) imp--;
    return { imp: imp, fant: fant, civ: n - imp - fant };
  };
  // Qui gagne ? null = on continue.
  L.gagnant = function (civ, menteurs) {
    if (menteurs <= 0) return 'civils';
    if (menteurs >= civ) return 'imposteurs';
    return null;
  };

  /* ---------- tirage des paires (sac mélangé : jamais deux fois la même dans une session) ---------- */
  L.eligibles = function (st) {
    var th = {};
    (st.themes || []).forEach(function (id) { th[id] = 1; });
    var all = !st.themes || !st.themes.length, out = [];
    IM.PAIRES.forEach(function (p, i) {
      if (!all && !th[IM.THEMES[p.th].id]) return;
      if (st.niveau === 'normal' && p.h) return;
      if (st.niveau === 'hard' && !p.h) return;
      out.push(i);
    });
    return out;
  };
  L.tirerPaire = function (st, used, rand) {
    var el = L.eligibles(st);
    if (!el.length) el = L.eligibles({ niveau: st.niveau, themes: [] });
    var libres = el.filter(function (i) { return !used[i]; });
    if (!libres.length) { el.forEach(function (i) { delete used[i]; }); libres = el; } // sac vide : on remélange
    var i = libres[Math.floor(rand() * libres.length)];
    used[i] = 1;
    return i;
  };

  L.depouiller = function (cands, votes) {
    var compte = {};
    cands.forEach(function (c) { compte[c] = 0; });
    for (var v in votes) if (compte.hasOwnProperty(votes[v])) compte[votes[v]]++;
    var max = -1;
    cands.forEach(function (c) { if (compte[c] > max) max = compte[c]; });
    return { compte: compte, max: max, ex: cands.filter(function (c) { return compte[c] === max; }) };
  };

  /* ---------- l'hôte ---------- */
  L.createHost = function (o) {
    var now = o.now || Date.now, setT = o.setT || setTimeout, clearT = o.clearT || clearTimeout, rand = o.rand || Math.random;
    var HOSTCONN = o.hostConn || 'local';
    var H = {
      code: o.code || '', phase: 'lobby', players: {}, conns: {}, order: [], settings: L.cleanSettings(L.DEFAULTS, o.settings),
      banned: {}, bannedNames: {}, seq: 0, bad: 0, errors: 0, lastError: null, lastBad: null,
      manche: 0, used: {}, R: null, historique: [], local: !!o.local, podium: null
    };
    var timers = {};
    function stopTimer(k) { if (timers[k]) { clearT(timers[k]); timers[k] = null; } }
    function stopAll() { for (var k in timers) stopTimer(k); }
    function later(k, ms, fn) { stopTimer(k); var tok = H.R ? H.R.tok : 0; timers[k] = setT(function () { timers[k] = null; if (!H.R || H.R.tok === tok) fn(); }, ms); }

    function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rand() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    function rawSend(connId, str) { try { o.send(connId, str); } catch (e) { /* transport */ } }
    function send(connId, msg) { if (connId) rawSend(connId, JSON.stringify(msg)); }
    function sendTo(pid, msg) { var p = H.players[pid]; if (p && p.conn && !p.kicked) send(p.conn, msg); }
    function broadcast(msg) {
      var str = JSON.stringify(msg);
      for (var id in H.players) { var p = H.players[id]; if (p.conn && !p.kicked) rawSend(p.conn, str); }
    }
    function closeConn(connId) {
      if (!H.conns[connId]) return;
      try { if (o.close) o.close(connId); } catch (e) { /* */ }
      H.onClose(connId);
    }
    function token() { var s = ''; for (var i = 0; i < 20; i++) s += 'abcdefghijkmnopqrstuvwxyz23456789'[Math.floor(rand() * 33)]; return s; }
    function enJeu() { return H.phase !== 'lobby'; }
    function present(pid) { var p = H.players[pid]; return !!(p && p.conn && !p.kicked); }
    function absentDepuis(pid) { var p = H.players[pid]; if (!p || p.kicked) return Infinity; return p.conn ? 0 : now() - (p.leftAt || 0); }
    function vivants() { var R = H.R; return R ? H.order.filter(function (id) { return R.alive[id]; }) : []; }
    function vocal() { return H.local || L.vocal(H.settings); }
    function reste(dl) { return dl ? Math.max(0, dl - now()) : 0; }

    function publicList() {
      var l = [], R = H.R;
      var ids = H.phase === 'lobby' ? Object.keys(H.players) : H.order;
      ids.forEach(function (id) {
        var p = H.players[id];
        if (!p || (p.kicked && H.phase === 'lobby')) return;
        l.push({ id: p.id, nom: p.nom, av: p.av, on: !!p.conn, hote: p.hote, out: !!p.kicked, vivant: R ? !!R.alive[id] : true, pts: p.pts || 0 });
      });
      return l;
    }
    function etat() {
      return { t: 'etat', phase: H.phase, liste: publicList(), reglages: H.settings, code: H.code, manche: H.manche, nbManches: H.settings.manches,
        compte: H.R ? H.R.compte : null };
    }
    function broadcastEtat() { broadcast(etat()); }

    /* ----- entrée ----- */
    H.onConnect = function (connId) { H.conns[connId] = { pid: null, win: 0, n: 0, seen: now(), at: now() }; };
    H.onClose = function (connId) {
      var c = H.conns[connId];
      if (!c) return;
      delete H.conns[connId];
      var p = c.pid && H.players[c.pid];
      if (!p || p.conn !== connId) return;
      p.conn = null; p.leftAt = now();
      if (H.phase === 'lobby') delete H.players[p.id];
      broadcastEtat();
      if (enJeu()) { setT(function () { verifierAbsents(); }, L.GRACE_ABSENT + 50); verifierAbsents(); }
    };
    H.onData = function (connId, raw) { try { handle(connId, raw); } catch (e) { H.errors++; H.lastError = e; } };
    function bad(why) { H.bad++; H.lastBad = why; }

    function handle(connId, raw) {
      var c = H.conns[connId];
      if (!c) return;
      c.seen = now();
      if (typeof raw !== 'string') return bad('type');
      if (raw.length > L.MAX_MSG) return bad('taille');
      var t = now();
      if (t - c.win > 1000) { c.win = t; c.n = 0; }
      if (++c.n > 40) return bad('flood');
      var m;
      try { m = JSON.parse(raw); } catch (e) { return bad('json'); }
      if (!m || typeof m !== 'object' || Array.isArray(m) || typeof m.t !== 'string') return bad('forme');
      if (!c.pid) { if (m.t === 'hello') return hello(connId, c, m); return bad('pas-hello'); }
      var p = H.players[c.pid];
      if (!p || p.conn !== connId || p.kicked) return;
      var isHost = p.hote;
      switch (m.t) {
        case 'pong': return;
        case 'profil': return profil(p, m);
        case 'pret': return pret(p);
        case 'indice': return indice(p, m);
        case 'vote': return vote(p, m);
        case 'devine': return devine(p, m);
        case 'settings': if (isHost) return settings(m); break;
        case 'start': if (isHost) return start(); break;
        case 'kick': if (isHost) return kick(m.id); break;
        case 'skip': if (isHost) return skip(); break;
        case 'suite': if (isHost) return suite(); break;
        case 'finir': if (isHost) return finir(); break;
        case 'relobby': if (isHost) return relobby(); break;
        case 'designe': if (isHost && H.local) return designe(m.id); break;
      }
      return bad('inconnu:' + String(m.t).slice(0, 12));
    }

    function hello(connId, c, m) {
      var nom = L.cleanName(m.nom);
      var av = isInt(m.av, 0, IM.AVATARS.length - 1) ? m.av : Math.floor(rand() * IM.AVATARS.length);
      var tok = (typeof m.jeton === 'string' && /^[a-z0-9]{8,40}$/i.test(m.jeton)) ? m.jeton : null;
      if (tok && H.banned[tok]) { send(connId, { t: 'err', code: 'banni' }); return closeLater(connId); }
      var p = null;
      if (tok) for (var id in H.players) if (H.players[id].jeton === tok && !H.players[id].kicked) p = H.players[id];
      if (p) {
        if (p.conn && p.conn !== connId) {
          var old = p.conn; p.conn = null;
          send(old, { t: 'err', code: 'remplace' });
          var oc = H.conns[old]; if (oc) oc.pid = null;
          closeLater(old);
        }
      } else {
        if (H.phase !== 'lobby') { send(connId, { t: 'err', code: 'encours' }); return closeLater(connId); }
        var count = 0; for (var k in H.players) if (!H.players[k].kicked) count++;
        var estHote = connId === HOSTCONN || (H.local && /^l\d+$/.test(connId));
        if (count >= H.settings.max && !estHote) { send(connId, { t: 'err', code: 'pleine' }); return closeLater(connId); }
        if (H.bannedNames[nom.toLowerCase()]) { send(connId, { t: 'err', code: 'banni' }); return closeLater(connId); }
        p = { id: 'p' + (++H.seq), nom: uniqueName(nom), av: av, jeton: tok || token(), conn: null, hote: connId === HOSTCONN, kicked: false, pts: 0, st: newStats() };
        H.players[p.id] = p;
      }
      p.conn = connId; c.pid = p.id; p.leftAt = 0;
      send(connId, { t: 'welcome', id: p.id, jeton: p.jeton, nom: p.nom, av: p.av, hote: p.hote, code: H.code });
      broadcastEtat();
      resync(p);
    }
    function newStats() { return { flair: 0, recus: 0, victoiresM: 0, survie: 0, indices: 0, tIndice: 0, elimCivil: 0, fantomeOk: 0, imp: 0 }; }
    function closeLater(connId) { setT(function () { closeConn(connId); }, 250); }
    function uniqueName(nom) {
      var taken = {};
      for (var id in H.players) taken[H.players[id].nom.toLowerCase()] = 1;
      if (!taken[nom.toLowerCase()]) return nom;
      for (var i = 2; i < 100; i++) {
        var n = Array.from(nom).slice(0, L.MAX_NAME - 3).join('') + ' ' + i;
        if (!taken[n.toLowerCase()]) return n;
      }
      return nom + '?';
    }
    function profil(p, m) {
      if (H.phase !== 'lobby') return bad('profil-phase');
      if (m.nom !== undefined) { var n = L.cleanName(m.nom); if (n.toLowerCase() !== p.nom.toLowerCase()) { p.nom = ''; p.nom = uniqueName(n); } }
      if (isInt(m.av, 0, IM.AVATARS.length - 1)) p.av = m.av;
      broadcastEtat();
    }
    function settings(m) {
      if (H.phase !== 'lobby') return bad('settings-phase');
      H.settings = L.cleanSettings(H.settings, m.r);
      broadcastEtat();
    }

    /* ----- messages d'état par phase ----- */
    function carteMsg(pid) {
      var R = H.R, role = R.roles[pid];
      var msg = { t: 'carte', manche: H.manche, mot: role === 'fantome' ? null : (role === 'imposteur' ? R.motImp : R.motCivil), compte: R.compte, theme: R.themeNom };
      // en variante secrète, un imposteur reçoit EXACTEMENT la même forme de message qu'un civil
      if (role === 'fantome') msg.role = 'fantome';
      else if (!H.settings.secret) msg.role = role;
      if (H.local) msg.pour = pid; // un seul téléphone : la carte est adressée au joueur qui tient l'appareil
      return msg;
    }
    function paroleMsg() {
      var R = H.R;
      return { t: 'parole', tour: R.tour, ordre: R.parole.slice(), cur: R.cur, reste: reste(R.deadline), total: R.total, indices: R.indices.slice(), vocal: vocal() };
    }
    function debatMsg() { var R = H.R; return { t: 'debat', reste: reste(R.deadline), total: R.total, indices: R.indices.slice(), prets: Object.keys(R.prets) }; }
    function voteMsg(pid) {
      var R = H.R;
      var m = { t: 'vote', candidats: R.cands.slice(), votants: vivants(), ont: Object.keys(R.votes), reste: reste(R.deadline), total: R.total, revote: R.revote, indices: R.indices.slice() };
      if (pid && R.votes[pid]) m.monVote = R.votes[pid];
      return m;
    }
    function sendVoteToAll() { H.order.forEach(function (pid) { sendTo(pid, voteMsg(pid)); }); }
    function resync(p) {
      var R = H.R;
      if (!R || H.phase === 'lobby') return;
      if (H.phase === 'podium') { sendTo(p.id, H.podium); return; }
      if (R.roles[p.id] !== undefined) sendTo(p.id, carteMsg(p.id));
      switch (H.phase) {
        case 'carte': sendTo(p.id, { t: 'pret', ids: Object.keys(R.prets) }); break;
        case 'indices': sendTo(p.id, paroleMsg()); break;
        case 'debat': sendTo(p.id, debatMsg()); break;
        case 'vote': sendTo(p.id, voteMsg(p.id)); break;
        case 'revele': sendTo(p.id, R.reveleMsg); break;
        case 'devine': sendTo(p.id, R.reveleMsg); sendTo(p.id, devineMsg()); break;
        case 'bilan': sendTo(p.id, R.bilan); break;
        case 'egalite': sendTo(p.id, R.egaliteMsg); break;
      }
    }

    /* ----- démarrage / manches ----- */
    function start() {
      if (H.phase !== 'lobby') return bad('start-phase');
      var ids = [];
      for (var id in H.players) { var p = H.players[id]; if (p.conn && !p.kicked) ids.push(id); else delete H.players[id]; }
      if (ids.length < L.MIN_PLAYERS) { send(HOSTCONN, { t: 'err', code: 'pasassez' }); return; }
      H.order = ids; H.manche = 0; H.historique = []; H.podium = null;
      ids.forEach(function (pid) { var q = H.players[pid]; q.pts = 0; q.st = newStats(); });
      nouvelleManche();
    }
    function nouvelleManche() {
      stopAll();
      var ids = H.order.filter(function (id) { return !H.players[id].kicked; });
      var st = H.settings, n = ids.length;
      var cnt = L.roleCounts(n, st);
      var pi = L.tirerPaire(st, H.used, rand), pr = IM.PAIRES[pi];
      var swap = rand() < 0.5;
      var R = H.R = {
        tok: (H.R ? H.R.tok : 0) + 1, pair: pi, motCivil: swap ? pr.b : pr.a, motImp: swap ? pr.a : pr.b, hard: pr.h,
        themeNom: IM.THEMES[pr.th].nom, roles: {}, alive: {}, compte: cnt,
        tour: 0, toursDepuisVote: 0, parole: [], cur: 0, indices: [], deadline: 0, total: 0, turnStart: 0,
        prets: {}, votes: {}, cands: [], revote: false, tours: [], elim: [], devine: null, devineId: null, bilan: null, reveleMsg: null, fin: false
      };
      H.manche++;
      var mix = shuffle(ids.slice());
      mix.forEach(function (pid, i) {
        R.roles[pid] = i < cnt.imp ? 'imposteur' : i < cnt.imp + cnt.fant ? 'fantome' : 'civil';
        R.alive[pid] = true;
      });
      H.order.forEach(function (pid) { if (!R.roles[pid]) R.alive[pid] = false; });
      H.phase = 'carte';
      broadcastEtat();
      ids.forEach(function (pid) { if (R.roles[pid] === 'imposteur') H.players[pid].st.imp++; sendTo(pid, carteMsg(pid)); });
      broadcast({ t: 'pret', ids: [] });
      if (o.onManche) o.onManche(R);
    }
    function pret(p) {
      var R = H.R;
      if (!R || !R.alive[p.id] || (H.phase !== 'carte' && H.phase !== 'debat')) return bad('pret-phase');
      R.prets[p.id] = 1;
      if (H.phase === 'carte') broadcast({ t: 'pret', ids: Object.keys(R.prets) });
      else broadcast({ t: 'prets', ids: Object.keys(R.prets) });
      verifierPrets();
    }
    function tousPrets() {
      var R = H.R;
      return vivants().every(function (pid) { return R.prets[pid] || absentDepuis(pid) >= L.GRACE_ABSENT; });
    }
    function verifierPrets() {
      if (!H.R || (H.phase !== 'carte' && H.phase !== 'debat')) return;
      if (tousPrets()) later('prets', 600, function () { if (H.phase === 'carte') startIndices(); else if (H.phase === 'debat') startVote(null, false); });
    }

    /* ----- indices ----- */
    function startIndices() {
      var R = H.R;
      stopAll();
      R.tour++; R.toursDepuisVote++;
      R.parole = shuffle(vivants());
      R.cur = 0;
      H.phase = 'indices';
      broadcastEtat();
      startTurn();
    }
    function startTurn() {
      var R = H.R;
      stopTimer('turn');
      if (R.cur >= R.parole.length) return finIndices();
      var pid = R.parole[R.cur];
      if (!R.alive[pid]) { R.cur++; return startTurn(); }
      var d = L.duree(H.settings, 'tIndice');
      R.turnStart = now();
      R.total = d * 1000; R.deadline = d ? now() + d * 1000 : 0;
      if (d) later('turn', d * 1000 + 300, function () { passer(pid, 'temps'); });
      broadcast(paroleMsg());
      if (!present(pid)) later('absent', Math.max(0, L.GRACE_ABSENT - absentDepuis(pid)) + 50, function () { if (H.phase === 'indices' && R.parole[R.cur] === pid && !present(pid)) passer(pid, 'absent'); });
    }
    function passer(pid, pourquoi) {
      var R = H.R;
      if (H.phase !== 'indices' || R.parole[R.cur] !== pid) return;
      R.indices.push({ id: pid, texte: '', tour: R.tour, passe: pourquoi });
      R.cur++;
      startTurn();
    }
    function indice(p, m) {
      var R = H.R;
      if (H.phase !== 'indices' || !R || R.parole[R.cur] !== p.id) return bad('indice-tour');
      var rec;
      if (vocal()) rec = { id: p.id, texte: '', tour: R.tour, vocal: true };
      else {
        var role = R.roles[p.id], mot = role === 'fantome' ? null : (role === 'imposteur' ? R.motImp : R.motCivil);
        var v = L.checkIndice(m.texte, mot);
        if (!v.ok) { sendTo(p.id, { t: 'refus', code: v.code }); return bad('indice-refus'); }
        rec = { id: p.id, texte: v.texte, tour: R.tour };
        p.st.indices++; p.st.tIndice += now() - R.turnStart;
      }
      R.indices.push(rec);
      R.cur++;
      stopTimer('absent');
      startTurn();
    }
    function finIndices() {
      var R = H.R;
      stopTimer('turn'); stopTimer('absent');
      if (R.toursDepuisVote < H.settings.tours) return startIndices();
      startDebat();
    }
    function startDebat() {
      var R = H.R;
      var d = L.duree(H.settings, 'tDebat');
      R.prets = {};
      H.phase = 'debat';
      R.total = d * 1000; R.deadline = d ? now() + d * 1000 : 0;
      broadcastEtat();
      broadcast(debatMsg());
      if (d) later('debat', d * 1000 + 300, function () { if (H.phase === 'debat') startVote(null, false); });
    }

    /* ----- vote ----- */
    function startVote(cands, revote) {
      var R = H.R;
      stopAll();
      R.toursDepuisVote = 0;
      R.cands = (cands || vivants()).filter(function (c) { return R.alive[c]; });
      if (R.cands.length < 2) R.cands = vivants();
      R.revote = !!revote; R.votes = {};
      var d = L.duree(H.settings, 'tVote');
      R.total = d * 1000; R.deadline = d ? now() + d * 1000 : 0;
      H.phase = 'vote';
      broadcastEtat();
      sendVoteToAll();
      if (d) later('vote', d * 1000 + 300, finVote);
    }
    function vote(p, m) {
      var R = H.R;
      if (H.phase !== 'vote' || !R || !R.alive[p.id]) return bad('vote-phase');
      if (typeof m.id !== 'string' || R.cands.indexOf(m.id) < 0 || m.id === p.id) return bad('vote-cible');
      R.votes[p.id] = m.id;
      broadcast({ t: 'avote', ont: Object.keys(R.votes) });
      verifierVotes();
    }
    function verifierVotes() {
      var R = H.R;
      if (H.phase !== 'vote') return;
      // un candidat seul candidat ne peut voter pour personne d'autre que… lui-même : on l'ignore
      var ok = vivants().every(function (pid) {
        if (R.votes[pid] || absentDepuis(pid) >= L.GRACE_ABSENT) return true;
        return R.cands.length === 1 && R.cands[0] === pid;
      });
      if (ok) later('vote', 900, finVote);
    }
    function finVote() {
      var R = H.R;
      if (H.phase !== 'vote') return;
      stopAll();
      var d = L.depouiller(R.cands, R.votes);
      var qui = []; for (var v in R.votes) qui.push([v, R.votes[v]]);
      R.tours.push({ cands: R.cands.slice(), votes: JSON.parse(JSON.stringify(R.votes)), compte: d.compte, revote: R.revote });
      if (d.ex.length === 1) return eliminer(d.ex[0], { compte: d.compte, qui: qui, hasard: false });
      if (!R.revote) {
        // égalité : second tour entre les ex aequo
        H.phase = 'egalite';
        R.egaliteMsg = { t: 'egalite', ids: d.ex, compte: d.compte, qui: qui };
        broadcastEtat();
        broadcast(R.egaliteMsg);
        later('egalite', L.EGALITE_MS, function () { startVote(d.ex, true); });
        return;
      }
      // encore égalité : le hasard tranche
      eliminer(d.ex[Math.floor(rand() * d.ex.length)], { compte: d.compte, qui: qui, hasard: true, exaequo: d.ex });
    }
    function designe(id) {
      var R = H.R;
      if (H.phase !== 'vote' || !R || typeof id !== 'string' || !R.alive[id]) return bad('designe');
      stopAll();
      R.tours.push({ cands: R.cands.slice(), votes: {}, compte: {}, designe: id });
      eliminer(id, { compte: {}, qui: [], hasard: false, designe: true });
    }
    function eliminer(id, info) {
      var R = H.R, role = R.roles[id];
      R.alive[id] = false;
      var menteur = role !== 'civil';
      // stats : flair pour ceux qui ont voté contre un menteur (dernier tour), votes reçus
      info.qui.forEach(function (q) {
        var voter = H.players[q[0]], cible = R.roles[q[1]];
        if (voter && cible && cible !== 'civil') voter.st.flair++;
        if (H.players[q[1]]) H.players[q[1]].st.recus++;
      });
      if (!menteur && H.players[id]) H.players[id].st.elimCivil++;
      R.elim.push({ id: id, role: role, hasard: info.hasard, designe: !!info.designe });
      R.dernierElim = id;
      H.phase = 'revele';
      R.reveleMsg = { t: 'revele', id: id, role: role, compte: info.compte, qui: info.qui, hasard: info.hasard, exaequo: info.exaequo || null, designe: !!info.designe };
      broadcastEtat();
      broadcast(R.reveleMsg);
      later('revele', L.REVEAL_MS, apresRevele);
    }
    function apresRevele() {
      var R = H.R;
      if (H.phase !== 'revele') return;
      stopTimer('revele');
      var id = R.dernierElim;
      if (id && R.roles[id] === 'fantome' && !H.players[id].kicked) return startDevine(id);
      verifierFin();
    }

    /* ----- tentative du fantôme ----- */
    function devineMsg() { var R = H.R; return { t: 'devine', id: R.devineId, reste: reste(R.deadline), total: R.total }; }
    function startDevine(id) {
      var R = H.R;
      R.devineId = id; R.devine = null;
      H.phase = 'devine';
      R.total = L.T_DEVINE * 1000; R.deadline = now() + R.total;
      broadcastEtat();
      broadcast(devineMsg());
      later('devine', R.total + 300, function () { finDevine('', false); });
      if (!present(id)) later('absent', Math.max(0, L.GRACE_ABSENT - absentDepuis(id)) + 50, function () { if (H.phase === 'devine' && !present(id)) finDevine('', false); });
    }
    function devine(p, m) {
      var R = H.R;
      if (H.phase !== 'devine' || !R || R.devineId !== p.id) return bad('devine');
      var txt = L.cleanText(m.texte, L.MAX_INDICE);
      finDevine(txt, L.devineOk(txt, R.motCivil));
    }
    function finDevine(txt, ok) {
      var R = H.R;
      if (H.phase !== 'devine') return;
      stopAll();
      R.devine = { id: R.devineId, texte: txt, ok: ok };
      if (ok) return finManche('fantome');
      verifierFin();
    }

    /* ----- fin de manche ----- */
    function compteVivants() {
      var R = H.R, civ = 0, ment = 0;
      vivants().forEach(function (pid) { if (R.roles[pid] === 'civil') civ++; else ment++; });
      return { civ: civ, ment: ment };
    }
    function verifierFin() {
      var c = compteVivants(), g = L.gagnant(c.civ, c.ment);
      if (g) return finManche(g);
      startIndices();
    }
    function finManche(gagnant) {
      var R = H.R;
      stopAll();
      R.fin = true;
      var gains = {};
      H.order.forEach(function (pid) {
        var p = H.players[pid], role = R.roles[pid], g = 0;
        if (!role) return;
        if (gagnant === 'civils' && role === 'civil') g += 2;
        if (gagnant === 'imposteurs' && role !== 'civil') { g += 4; p.st.victoiresM++; }
        if (gagnant === 'fantome' && pid === R.devineId) { g += 6; p.st.victoiresM++; p.st.fantomeOk++; }
        if (R.alive[pid]) p.st.survie++;
        gains[pid] = g;
      });
      // flair : +1 par vote (tour final) contre un menteur, cumulé sur la manche
      R.tours.forEach(function (t, i) {
        var dernier = i === R.tours.length - 1 || !R.tours[i + 1].revote;
        if (!dernier) return;
        for (var v in t.votes) if (R.roles[t.votes[v]] && R.roles[t.votes[v]] !== 'civil' && gains[v] !== undefined) gains[v] += 1;
      });
      H.order.forEach(function (pid) { if (gains[pid] !== undefined) H.players[pid].pts += gains[pid]; });
      var roles = {}; H.order.forEach(function (pid) { if (R.roles[pid]) roles[pid] = R.roles[pid]; });
      var scores = {}; H.order.forEach(function (pid) { scores[pid] = H.players[pid].pts; });
      R.bilan = { t: 'bilan', manche: H.manche, nbManches: H.settings.manches, gagnant: gagnant, motCivil: R.motCivil, motImp: R.motImp, theme: R.themeNom, hard: R.hard,
        roles: roles, gains: gains, scores: scores, elim: R.elim.slice(), devine: R.devine, indices: R.indices.slice(), dernier: H.manche >= H.settings.manches };
      H.historique.push({ manche: H.manche, gagnant: gagnant, pair: R.pair });
      H.phase = 'bilan';
      broadcastEtat();
      broadcast(R.bilan);
      if (o.onBilan) o.onBilan(R);
    }
    function suite() {
      if (H.phase === 'revele') return apresRevele();
      if (H.phase !== 'bilan') return bad('suite-phase');
      if (H.manche >= H.settings.manches) return finir();
      nouvelleManche();
    }

    /* ----- podium ----- */
    function calculerPodium() {
      var ps = H.order.map(function (id) { return H.players[id]; });
      var classement = ps.slice().sort(function (a, b) { return b.pts - a.pts || b.st.flair - a.st.flair || (a.id < b.id ? -1 : 1); })
        .map(function (p) { return { id: p.id, pts: p.pts, out: !!p.kicked }; });
      function best(f, min) {
        var b = null, bv = -Infinity;
        ps.forEach(function (p) { if (p.kicked) return; var v = f(p); if (v !== null && v > bv) { bv = v; b = p; } });
        return b && bv > (min === undefined ? 0 : min) ? b : null;
      }
      var titres = [];
      function add(emoji, titre, p, detail) { if (p) titres.push({ emoji: emoji, titre: titre, id: p.id, detail: detail(p) }); }
      add('🕵️', 'Sherlock du dimanche', best(function (p) { return p.st.flair; }), function (p) { return p.st.flair + ' vote' + (p.st.flair > 1 ? 's' : '') + ' bien vu' + (p.st.flair > 1 ? 's' : ''); });
      add('🎭', 'Mytho d\'or', best(function (p) { return p.st.victoiresM; }), function (p) { return p.st.victoiresM + ' victoire' + (p.st.victoiresM > 1 ? 's' : '') + ' en menteur'; });
      add('👻', 'Médium', best(function (p) { return p.st.fantomeOk; }), function () { return 'a deviné le mot en fantôme'; });
      add('🎯', 'Cible préférée', best(function (p) { return p.st.recus; }, 1), function (p) { return p.st.recus + ' votes reçus'; });
      add('😇', 'Innocent persécuté', best(function (p) { return p.st.elimCivil; }), function (p) { return 'éliminé·e ' + p.st.elimCivil + ' fois en étant civil'; });
      add('🧊', 'Sang-froid', best(function (p) { return p.st.survie; }, 0), function (p) { return 'encore debout à ' + p.st.survie + ' fin' + (p.st.survie > 1 ? 's' : '') + ' de manche'; });
      add('⚡', 'Gâchette rapide', best(function (p) { return p.st.indices ? -p.st.tIndice / p.st.indices : null; }, -Infinity), function (p) { return Math.max(1, Math.round(p.st.tIndice / p.st.indices / 1000)) + ' s par indice'; });
      return { t: 'podium', classement: classement, titres: titres, manches: H.manche };
    }
    function finir() {
      if (H.phase === 'lobby' || H.phase === 'podium' || !H.R) return bad('finir-phase');
      if (!H.R.fin) { // partie interrompue en pleine manche : pas de points, on montre quand même les mots
        stopAll();
      }
      stopAll();
      H.phase = 'podium';
      H.podium = calculerPodium();
      broadcastEtat();
      broadcast(H.podium);
    }
    function relobby() {
      if (H.phase === 'lobby') return bad('relobby');
      stopAll();
      H.phase = 'lobby'; H.R = null; H.order = []; H.manche = 0; H.podium = null;
      for (var id in H.players) { var p = H.players[id]; if (!p.conn || p.kicked) delete H.players[id]; else { p.pts = 0; } }
      broadcastEtat();
    }

    /* ----- l'hôte force l'étape suivante ----- */
    function skip() {
      var R = H.R;
      switch (H.phase) {
        case 'carte': return startIndices();
        case 'indices': return passer(R.parole[R.cur], 'hote');
        case 'debat': return startVote(null, false);
        case 'vote': return finVote();
        case 'revele': return apresRevele();
        case 'devine': return finDevine('', false);
        default: return bad('skip-phase');
      }
    }

    /* ----- absents / exclusion ----- */
    function verifierAbsents() {
      if (!H.R) return;
      if (H.phase === 'carte' || H.phase === 'debat') verifierPrets();
      else if (H.phase === 'vote') verifierVotes();
      else if (H.phase === 'indices') {
        var pid = H.R.parole[H.R.cur];
        if (pid && !present(pid)) { if (absentDepuis(pid) >= L.GRACE_ABSENT) passer(pid, 'absent'); }
      } else if (H.phase === 'devine' && !present(H.R.devineId) && absentDepuis(H.R.devineId) >= L.GRACE_ABSENT) finDevine('', false);
    }
    function kick(id) {
      var p = typeof id === 'string' && H.players[id];
      if (!p || p.hote || p.kicked) return bad('kick');
      p.kicked = true;
      H.banned[p.jeton] = 1;
      H.bannedNames[p.nom.toLowerCase()] = 1;
      if (p.conn) { var cid = p.conn; send(cid, { t: 'kicked' }); p.conn = null; var cc = H.conns[cid]; if (cc) cc.pid = null; closeLater(cid); }
      if (H.phase === 'lobby') { delete H.players[p.id]; broadcastEtat(); return; }
      var R = H.R;
      if (R && R.alive[id] && !R.fin && H.phase !== 'podium') {
        R.alive[id] = false;
        R.elim.push({ id: id, role: R.roles[id], kick: true });
        broadcastEtat();
        var c = compteVivants(), g = L.gagnant(c.civ, c.ment);
        if (g) return finManche(g);
        if (H.phase === 'indices' && R.parole[R.cur] === id) { R.cur++; return startTurn(); }
        if (H.phase === 'indices') return broadcast(paroleMsg());
        if (H.phase === 'vote') {
          delete R.votes[id];
          for (var v in R.votes) if (R.votes[v] === id) delete R.votes[v];
          R.cands = R.cands.filter(function (c2) { return c2 !== id; });
          if (R.cands.length < 2) R.cands = vivants();
          sendVoteToAll();
          return verifierVotes();
        }
        if (H.phase === 'devine' && R.devineId === id) return finDevine('', false);
        if (H.phase === 'carte' || H.phase === 'debat') return verifierPrets();
      } else broadcastEtat();
    }

    /* ----- battement de cœur ----- */
    function heartbeat() {
      var t = now();
      for (var cid in H.conns) {
        if (cid === HOSTCONN || (H.local && /^l\d+$/.test(cid))) continue;
        var c = H.conns[cid];
        if (t - c.seen > L.TIMEOUT_CONN) { closeConn(cid); continue; }
        if (!c.pid && t - c.at > 12000) { closeConn(cid); continue; }
        send(cid, { t: 'ping' });
      }
      if (!H.stopped) setT(heartbeat, L.PING_EVERY);
    }
    if (o.heartbeat !== false) setT(heartbeat, L.PING_EVERY);
    H.stop = function () { H.stopped = true; stopAll(); };
    H.bye = function () { broadcast({ t: 'bye' }); };
    H.etat = etat;
    return H;
  };
})(typeof window !== 'undefined' ? window : this);
