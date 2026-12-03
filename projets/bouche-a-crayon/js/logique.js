/* Bouche-à-Crayon — logique de jeu (aucun DOM, aucun réseau).
 * L'hôte fait autorité : il reçoit des chaînes JSON brutes de chaque connexion,
 * valide TOUT, et renvoie des messages via o.send(connId, chaineJSON). */
(function (root) {
  'use strict';
  var BC = root.BC = root.BC || {};
  var L = BC.L = {};

  L.W = 800; L.H = 600;
  L.PALETTE = ['#111111', '#ffffff', '#9ca3af', '#4b5563', '#ef4444', '#f97316', '#facc15', '#fde68a', '#22c55e', '#86efac',
    '#06b6d4', '#93c5fd', '#3b82f6', '#1e3a8a', '#a855f7', '#f472b6', '#fbcfe8', '#92400e', '#d6a77a', '#7f1d1d'];
  L.SIZES = [3, 8, 16, 28, 48];
  // outils : 0 crayon, 1 gomme, 2 seau, 3 ligne, 4 rectangle, 5 ellipse, 6 tout effacer
  L.NCOORDS = { 0: -1, 1: -1, 2: 2, 3: 4, 4: 4, 5: 4, 6: 0 };
  L.MAX_STROKES = 3000;
  L.MAX_COORDS = 60000;
  L.MAX_TEXT = 140;
  L.MAX_NAME = 16;
  L.MAX_MSG = 450000;
  L.MIN_PLAYERS = 3;
  L.MAX_PLAYERS = 16;
  L.GRACE_ABSENT = 15000;   // un absent ne bloque plus l'étape après 15 s
  L.GRACE_COLLECT = 3000;   // délai pour ramasser les copies quand le chrono tombe
  L.PING_EVERY = 4000;
  L.TIMEOUT_CONN = 16000;

  L.MODES = {
    classique: { nom: 'Classique', emoji: '📞' },
    eclair: { nom: 'Éclair', emoji: '⚡', tWrite: 20, tDraw: 40 },
    invisible: { nom: 'Encre invisible', emoji: '👻' }
  };
  L.T_WRITE = [0, 30, 45, 60, 90];
  L.T_DRAW = [0, 45, 60, 90, 120, 180];
  L.DEFAULTS = { mode: 'classique', tours: 0, tWrite: 45, tDraw: 90, max: 10, mots: false };

  /* ---------- rotation ---------- */
  L.kindAt = function (s) { return s === 0 ? 'write' : (s % 2 === 1 ? 'draw' : 'describe'); };
  L.bookFor = function (j, s, n) { return (((j - s) % n) + n) % n; };   // livre tenu par le joueur j à l'étape s
  L.playerFor = function (b, s, n) { return (b + s) % n; };          // joueur qui tient le livre b à l'étape s
  L.stepsFor = function (tours, n) { return tours > 0 ? Math.max(2, Math.min(tours, n)) : n; };

  /* ---------- filtre à gros mots (masque, ne bloque pas) ---------- */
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
  function fold(s) {
    var out = '';
    for (var i = 0; i < s.length; i++) {
      var c = s[i].toLowerCase();
      out += FOLD[c] || (c.length === 1 ? c : s[i]);
    }
    return out;
  }
  L.filtre = function (s) {
    if (!s) return s;
    var f = fold(s);
    if (f.length !== s.length) return s; // sécurité : mapping 1 pour 1 obligatoire
    var chars = s.split('');
    var m; GROS_RE.lastIndex = 0;
    while ((m = GROS_RE.exec(f))) {
      var start = m.index + m[1].length, len = m[2].length;
      for (var k = start + 1; k < start + len; k++) chars[k] = '*';
      GROS_RE.lastIndex = start + len;
    }
    return chars.join('');
  };

  /* ---------- nettoyage / validation ---------- */
  var CTRL = /[\u0000-\u001f\u007f-\u009f​‌‎‏‪-‮⁠-⁤⁦-⁩﻿￹-￻]/g;
  L.cleanText = function (s, max) {
    if (typeof s !== 'string') return '';
    s = s.slice(0, max * 6).replace(CTRL, ' ').replace(/[<>]/g, function (c) { return c === '<' ? '‹' : '›'; })
      .replace(/\s+/g, ' ').trim();
    var arr = Array.from(s);
    if (arr.length > max) s = arr.slice(0, max).join('').trim();
    return L.filtre(s);
  };
  L.cleanName = function (s) {
    var n = L.cleanText(s, L.MAX_NAME);
    return n || 'Anonyme';
  };
  function isInt(v, lo, hi) { return typeof v === 'number' && v === Math.floor(v) && v >= lo && v <= hi; }
  L.isInt = isInt;
  // Renvoie un tableau de traits propre, ou null si invalide.
  L.cleanDraw = function (d) {
    if (!Array.isArray(d) || d.length > L.MAX_STROKES) return null;
    var out = [], total = 0;
    for (var i = 0; i < d.length; i++) {
      var s = d[i];
      if (!Array.isArray(s) || s.length < 3) return null;
      var t = s[0], c = s[1], z = s[2];
      if (!isInt(t, 0, 6) || !isInt(c, 0, L.PALETTE.length - 1) || !isInt(z, 0, L.SIZES.length - 1)) return null;
      var n = s.length - 3, need = L.NCOORDS[t];
      if (need === -1) { if (n < 2 || n % 2) return null; }
      else if (n !== need) return null;
      total += n;
      if (total > L.MAX_COORDS) return null;
      var o = [t, c, z];
      for (var k = 3; k < s.length; k++) {
        var v = s[k];
        if (typeof v !== 'number' || !isFinite(v)) return null;
        var lim = ((k - 3) % 2) ? L.H : L.W;
        o.push(Math.max(0, Math.min(lim, Math.round(v))));
      }
      out.push(o);
    }
    return out;
  };
  L.cleanSettings = function (cur, m) {
    var r = {};
    for (var k in cur) r[k] = cur[k];
    if (!m || typeof m !== 'object') return r;
    if (typeof m.mode === 'string' && L.MODES.hasOwnProperty(m.mode)) r.mode = m.mode;
    if (isInt(m.tours, 0, L.MAX_PLAYERS)) r.tours = (m.tours === 1 || m.tours === 2) ? 3 : m.tours;
    if (L.T_WRITE.indexOf(m.tWrite) >= 0) r.tWrite = m.tWrite;
    if (L.T_DRAW.indexOf(m.tDraw) >= 0) r.tDraw = m.tDraw;
    if (isInt(m.max, L.MIN_PLAYERS, L.MAX_PLAYERS)) r.max = m.max;
    if (typeof m.mots === 'boolean') r.mots = m.mots;
    return r;
  };
  L.durationFor = function (st, kind) {
    var md = L.MODES[st.mode] || {};
    if (kind === 'draw') return md.tDraw || st.tDraw;
    return md.tWrite || st.tWrite;
  };

  /* ---------- l'hôte ---------- */
  L.createHost = function (o) {
    var now = o.now || Date.now, setT = o.setT || setTimeout, clearT = o.clearT || clearTimeout, rand = o.rand || Math.random;
    var H = {
      code: o.code || '', phase: 'lobby', players: {}, conns: {}, order: [], settings: L.cleanSettings(L.DEFAULTS, o.settings),
      books: [], step: -1, steps: 0, subs: {}, deadline: 0, stepStart: 0, collecting: false, stepToken: 0,
      ra: 0, rp: -1, likes: {}, banned: {}, bannedNames: {}, seq: 0,
      bad: 0, errors: 0, lastError: null, awards: null
    };
    var timers = { step: null, collect: null, end: null };

    function pick(arr) { return arr[Math.floor(rand() * arr.length)]; }
    function rawSend(connId, str) { try { o.send(connId, str); } catch (e) { /* transport */ } }
    function send(connId, msg) { if (connId) rawSend(connId, JSON.stringify(msg)); }
    function sendTo(pid, msg) { var p = H.players[pid]; if (p && p.conn) send(p.conn, msg); }
    function broadcast(msg) {
      var str = JSON.stringify(msg);
      for (var id in H.players) { var p = H.players[id]; if (p.conn && !p.kicked) rawSend(p.conn, str); }
    }
    function closeConn(connId) {
      if (!H.conns[connId]) return;
      try { o.close && o.close(connId); } catch (e) { /* */ }
      H.onClose(connId);
    }
    function token() { var s = ''; for (var i = 0; i < 20; i++) s += 'abcdefghijkmnopqrstuvwxyz23456789'[Math.floor(rand() * 33)]; return s; }

    function publicList() {
      var l = [];
      var ids = H.phase === 'lobby' ? Object.keys(H.players) : H.order;
      ids.forEach(function (id) {
        var p = H.players[id];
        if (!p || (p.kicked && H.phase === 'lobby')) return;
        l.push({ id: p.id, nom: p.nom, av: p.av, on: !!p.conn, hote: p.hote, out: !!p.kicked });
      });
      return l;
    }
    function etat() { return { t: 'etat', phase: H.phase, liste: publicList(), reglages: H.settings, code: H.code }; }
    function broadcastEtat() { broadcast(etat()); }

    /* ----- entrée ----- */
    H.onConnect = function (connId) {
      H.conns[connId] = { pid: null, win: 0, n: 0, seen: now(), at: now() };
    };
    H.onClose = function (connId) {
      var c = H.conns[connId];
      if (!c) return;
      delete H.conns[connId];
      var p = c.pid && H.players[c.pid];
      if (!p || p.conn !== connId) return;
      p.conn = null; p.leftAt = now();
      if (H.phase === 'lobby') {
        delete H.players[p.id];
      }
      broadcastEtat();
      if (H.phase === 'play') {
        broadcastProgress();
        setT(function () { checkEnd(); }, L.GRACE_ABSENT + 50);
      }
    };
    H.onData = function (connId, raw) {
      try { handle(connId, raw); } catch (e) { H.errors++; H.lastError = e; }
    };

    function bad(why) { H.bad++; H.lastBad = why; }

    function handle(connId, raw) {
      var c = H.conns[connId];
      if (!c) return;
      c.seen = now();
      if (typeof raw !== 'string') return bad('type');
      if (raw.length > L.MAX_MSG) return bad('taille');
      var t = now();
      if (t - c.win > 1000) { c.win = t; c.n = 0; }
      if (++c.n > 60) return bad('flood');
      var m;
      try { m = JSON.parse(raw); } catch (e) { return bad('json'); }
      if (!m || typeof m !== 'object' || Array.isArray(m) || typeof m.t !== 'string') return bad('forme');
      if (!c.pid) {
        if (m.t === 'hello') return hello(connId, c, m);
        return bad('pas-hello');
      }
      var p = H.players[c.pid];
      if (!p || p.conn !== connId || p.kicked) return;
      var isHost = connId === 'local';
      switch (m.t) {
        case 'pong': return;
        case 'submit': return submit(p, m);
        case 'react': return react(p, m);
        case 'like': return like(p, m);
        case 'profil': return profil(p, m);
        case 'settings': if (isHost) return settings(m); break;
        case 'start': if (isHost) return start(); break;
        case 'kick': if (isHost) return kick(m.id); break;
        case 'next': if (isHost) return revealNext(); break;
        case 'relobby': if (isHost) return relobby(); break;
      }
      return bad('inconnu:' + String(m.t).slice(0, 12));
    }

    function hello(connId, c, m) {
      var nom = L.cleanName(m.nom);
      var av = isInt(m.av, 0, BC.AVATARS.length - 1) ? m.av : Math.floor(rand() * BC.AVATARS.length);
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
        if (count >= H.settings.max && connId !== 'local') { send(connId, { t: 'err', code: 'pleine' }); return closeLater(connId); }
        if (H.bannedNames[nom.toLowerCase()]) { send(connId, { t: 'err', code: 'banni' }); return closeLater(connId); }
        p = { id: 'p' + (++H.seq), nom: uniqueName(nom), av: av, jeton: tok || token(), conn: null, hote: connId === 'local',
          kicked: false, st: { traits: 0, lettres: 0, textes: 0, temps: 0, n: 0, reacts: 0, likes: 0 } };
        H.players[p.id] = p;
      }
      p.conn = connId; c.pid = p.id; p.leftAt = 0;
      send(connId, { t: 'welcome', id: p.id, jeton: p.jeton, nom: p.nom, av: p.av, hote: p.hote, code: H.code });
      broadcastEtat();
      resync(p);
    }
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
      if (H.phase !== 'lobby') return;
      if (m.nom !== undefined) { var n = L.cleanName(m.nom); if (n.toLowerCase() !== p.nom.toLowerCase()) { p.nom = ''; p.nom = uniqueName(n); } }
      if (isInt(m.av, 0, BC.AVATARS.length - 1)) p.av = m.av;
      broadcastEtat();
    }
    // renvoie à un joueur (re)connecté tout ce qu'il doit voir
    function resync(p) {
      if (H.phase === 'play') { sendTask(H.order.indexOf(p.id)); broadcastProgress(); }
      else if (H.phase === 'reveal' || H.phase === 'fin') {
        sendTo(p.id, { t: 'rvdebut', albums: albumsMeta(), nP: H.steps });
        for (var a = 0; a <= H.ra && a < H.books.length; a++) {
          var last = a < H.ra ? H.steps - 1 : H.rp;
          if (last < 0) continue;
          var pages = [];
          for (var q = 0; q <= last; q++) pages.push(pubPage(a, q));
          sendTo(p.id, { t: 'rvsync', a: a, pages: pages });
        }
        if (H.phase === 'fin') sendTo(p.id, finMsg());
        else if (H.rp >= 0) sendTo(p.id, { t: 'rv', a: H.ra, p: H.rp, page: pubPage(H.ra, H.rp), nA: H.books.length, nP: H.steps, sync: true });
      }
    }

    function settings(m) {
      if (H.phase !== 'lobby') return;
      H.settings = L.cleanSettings(H.settings, m.r);
      broadcastEtat();
    }

    function kick(id) {
      var p = typeof id === 'string' && H.players[id];
      if (!p || p.hote || p.kicked) return bad('kick');
      p.kicked = true;
      H.banned[p.jeton] = 1;
      H.bannedNames[p.nom.toLowerCase()] = 1;
      if (p.conn) { var cid = p.conn; send(cid, { t: 'kicked' }); p.conn = null; var cc = H.conns[cid]; if (cc) cc.pid = null; closeLater(cid); }
      if (H.phase === 'lobby') delete H.players[p.id];
      broadcastEtat();
      if (H.phase === 'play') { broadcastProgress(); checkEnd(); }
    }

    /* ----- partie ----- */
    function start() {
      if (H.phase !== 'lobby') return;
      var ids = [];
      for (var id in H.players) { var p = H.players[id]; if (p.conn && !p.kicked) ids.push(id); else delete H.players[id]; }
      if (ids.length < L.MIN_PLAYERS) { send('local', { t: 'err', code: 'pasassez' }); return; }
      for (var i = ids.length - 1; i > 0; i--) { var j = Math.floor(rand() * (i + 1)); var tmp = ids[i]; ids[i] = ids[j]; ids[j] = tmp; }
      H.order = ids;
      H.steps = L.stepsFor(H.settings.tours, ids.length);
      H.books = ids.map(function (pid) { return { owner: pid, pages: [] }; });
      H.step = -1; H.likes = {}; H.awards = null;
      ids.forEach(function (pid) {
        var p = H.players[pid];
        p.st = { traits: 0, lettres: 0, textes: 0, temps: 0, n: 0, reacts: 0, likes: 0 };
        p.mots = H.settings.mots ? [pick(BC.MOTS), pick(BC.MOTS)] : null;
        if (p.mots && p.mots[0] === p.mots[1]) p.mots[1] = BC.MOTS[(BC.MOTS.indexOf(p.mots[0]) + 7) % BC.MOTS.length];
      });
      H.phase = 'play';
      broadcastEtat();
      nextStep();
    }

    function nextStep() {
      H.step++;
      clearT(timers.step); clearT(timers.collect); clearT(timers.end);
      if (H.step >= H.steps) return startReveal();
      var kind = L.kindAt(H.step);
      var dur = L.durationFor(H.settings, kind);
      H.subs = {}; H.collecting = false; H.stepToken++;
      H.stepStart = now();
      H.deadline = dur ? H.stepStart + dur * 1000 : 0;
      for (var j = 0; j < H.order.length; j++) sendTask(j);
      broadcastProgress();
      var tok = H.stepToken;
      if (dur) timers.step = setT(function () { if (tok === H.stepToken) timeUp(); }, dur * 1000 + 250);
    }
    function lastUsable(book) {
      for (var i = book.pages.length - 1; i >= 0; i--) if (!book.pages[i].missing) return { page: book.pages[i], sautee: i < book.pages.length - 1 };
      return null;
    }
    function sendTask(j) {
      if (j < 0 || H.phase !== 'play') return;
      var pid = H.order[j], p = H.players[pid];
      if (!p || !p.conn || p.kicked) return;
      var n = H.order.length, b = L.bookFor(j, H.step, n), kind = L.kindAt(H.step);
      var msg = { t: 'task', step: H.step, steps: H.steps, kind: kind, mode: H.settings.mode,
        reste: H.deadline ? Math.max(0, H.deadline - now()) : 0, total: H.deadline ? H.deadline - H.stepStart : 0,
        fait: !!H.subs[pid], ramasse: H.collecting };
      if (H.step > 0) {
        var u = lastUsable(H.books[b]);
        if (u) msg.prompt = { k: u.page.k, text: u.page.text, draw: u.page.draw, sautee: u.sautee };
      } else if (p.mots) msg.mots = p.mots;
      if (o.onTask) o.onTask(pid, b, H.step, msg);
      send(p.conn, msg);
    }
    function broadcastProgress() {
      if (H.phase !== 'play') return;
      var fait = [], absents = [];
      H.order.forEach(function (pid) {
        var p = H.players[pid];
        if (H.subs[pid]) fait.push(pid);
        if (!p.conn || p.kicked) absents.push(pid);
      });
      broadcast({ t: 'prog', step: H.step, fait: fait, absents: absents });
    }

    function submit(p, m) {
      if (H.phase !== 'play' || m.step !== H.step) return bad('submit-step');
      var kind = L.kindAt(H.step), page;
      if (kind === 'draw') {
        var d = L.cleanDraw(m.dessin);
        if (!d) return bad('dessin');
        if (!d.length) { delete H.subs[p.id]; broadcastProgress(); return checkEnd(); }
        page = { k: 'draw', by: p.id, draw: d };
      } else {
        var txt = L.cleanText(m.texte, L.MAX_TEXT);
        if (!txt) { delete H.subs[p.id]; broadcastProgress(); return checkEnd(); }
        page = { k: 'text', by: p.id, text: txt };
      }
      page.ms = Math.max(0, now() - H.stepStart);
      H.subs[p.id] = page;
      broadcastProgress();
      checkEnd();
    }
    function checkEnd() {
      if (H.phase !== 'play') return;
      var t = now();
      var ok = H.order.every(function (pid) {
        var p = H.players[pid];
        if (H.subs[pid] || p.kicked) return true;
        if (!p.conn && t - (p.leftAt || 0) >= L.GRACE_ABSENT) return true;
        return false;
      });
      if (ok && !timers.end) {
        var tok = H.stepToken;
        timers.end = setT(function () { timers.end = null; if (tok === H.stepToken) endStep(); }, 600);
      }
    }
    function timeUp() {
      if (H.phase !== 'play' || H.collecting) return;
      H.collecting = true;
      broadcast({ t: 'collect', step: H.step });
      var tok = H.stepToken;
      timers.collect = setT(function () { if (tok === H.stepToken) endStep(); }, L.GRACE_COLLECT);
    }
    function endStep() {
      if (H.phase !== 'play') return;
      timers.end = null;
      var n = H.order.length, kind = L.kindAt(H.step);
      for (var j = 0; j < n; j++) {
        var pid = H.order[j], b = L.bookFor(j, H.step, n), page = H.subs[pid];
        var p = H.players[pid];
        if (!page) {
          if (H.step === 0) page = { k: 'text', by: pid, text: pick(BC.INSPI), auto: true };
          else page = { k: kind === 'draw' ? 'draw' : 'text', by: pid, missing: true };
        } else {
          p.st.n++; p.st.temps += page.ms;
          if (page.k === 'draw') p.st.traits += page.draw.length;
          else { p.st.lettres += page.text.length; p.st.textes++; }
        }
        H.books[b].pages.push(page);
      }
      nextStep();
    }

    /* ----- révélation ----- */
    function albumsMeta() {
      return H.books.map(function (bk) { var p = H.players[bk.owner]; return { owner: bk.owner, nom: p.nom, av: p.av }; });
    }
    function pubPage(a, q) {
      var pg = H.books[a].pages[q], p = H.players[pg.by];
      var r = { k: pg.k, by: pg.by, nom: p ? p.nom : '?', av: p ? p.av : 0 };
      if (pg.missing) r.missing = true;
      else if (pg.k === 'draw') r.draw = pg.draw;
      else r.text = pg.text;
      if (pg.auto) r.auto = true;
      r.likes = (H.likes[a + '.' + q] || []).length;
      return r;
    }
    function startReveal() {
      H.phase = 'reveal'; H.ra = 0; H.rp = -1;
      broadcastEtat();
      broadcast({ t: 'rvdebut', albums: albumsMeta(), nP: H.steps });
      revealNext();
    }
    function revealNext() {
      if (H.phase !== 'reveal') return;
      if (H.rp < H.steps - 1) H.rp++;
      else if (H.ra < H.books.length - 1) { H.ra++; H.rp = 0; }
      else return finish();
      broadcast({ t: 'rv', a: H.ra, p: H.rp, page: pubPage(H.ra, H.rp), nA: H.books.length, nP: H.steps });
    }
    function revealed(a, q) { return isInt(a, 0, H.books.length - 1) && isInt(q, 0, H.steps - 1) && (a < H.ra || (a === H.ra && q <= H.rp)); }
    function like(p, m) {
      if (H.phase !== 'reveal' && H.phase !== 'fin') return bad('like-phase');
      if (!revealed(m.a, m.p)) return bad('like-pas-revele');
      var pg = H.books[m.a].pages[m.p];
      if (pg.k !== 'draw' || pg.missing || pg.by === p.id) return bad('like-interdit');
      var key = m.a + '.' + m.p, l = H.likes[key] || (H.likes[key] = []);
      var i = l.indexOf(p.id);
      if (i >= 0) l.splice(i, 1); else l.push(p.id);
      broadcast({ t: 'likes', a: m.a, p: m.p, n: l.length });
      if (H.phase === 'fin') { computeAwards(); }
    }
    function react(p, m) {
      if (H.phase !== 'reveal' && H.phase !== 'fin') return bad('react-phase');
      if (!isInt(m.e, 0, BC.REACTIONS.length - 1)) return bad('react');
      var t = now();
      p.rx = (p.rx || []).filter(function (x) { return t - x < 1000; });
      if (p.rx.length >= 4) return;
      p.rx.push(t);
      broadcast({ t: 'react', e: m.e, id: p.id });
      if (H.phase === 'reveal' && H.rp >= 0) {
        var pg = H.books[H.ra].pages[H.rp], au = H.players[pg.by];
        if (au && au.id !== p.id && !pg.missing) au.st.reacts++;
      }
    }
    function computeAwards() {
      var top = [];
      for (var key in H.likes) {
        var n = H.likes[key].length; if (!n) continue;
        var ap = key.split('.'), a = +ap[0], q = +ap[1];
        top.push({ a: a, p: q, n: n, by: H.books[a].pages[q].by });
      }
      top.sort(function (x, y) { return y.n - x.n || x.a - y.a || x.p - y.p; });
      top = top.slice(0, 3);
      var ps = H.order.map(function (id) { return H.players[id]; });
      ps.forEach(function (p) { p.st.likes = 0; });
      for (var k2 in H.likes) { var ap2 = k2.split('.'); var pg = H.books[+ap2[0]].pages[+ap2[1]]; if (H.players[pg.by]) H.players[pg.by].st.likes += H.likes[k2].length; }
      function best(f, min) {
        var b = null, bv = -Infinity;
        ps.forEach(function (p) { var v = f(p); if (v !== null && v > bv) { bv = v; b = p; } });
        return b && bv > (min || 0) ? b : null;
      }
      var prix = [];
      function add(emoji, titre, p, detail) { if (p) prix.push({ emoji: emoji, titre: titre, id: p.id, detail: detail(p) }); }
      add('💖', 'Cœur du public', best(function (p) { return p.st.likes; }), function (p) { return p.st.likes + ' like' + (p.st.likes > 1 ? 's' : ''); });
      add('🎨', 'Picasso du dimanche', best(function (p) { return p.st.traits; }), function (p) { return p.st.traits + ' traits de génie'; });
      add('✒️', 'Plume d\'or', best(function (p) { return p.st.textes ? p.st.lettres / p.st.textes : null; }), function (p) { return Math.round(p.st.lettres / p.st.textes) + ' lettres par phrase'; });
      add('⚡', 'Flash', best(function (p) { return p.st.n ? -p.st.temps / p.st.n : null; }, -Infinity), function (p) { return Math.round(p.st.temps / p.st.n / 1000) + ' s en moyenne'; });
      add('🌟', 'Star des réactions', best(function (p) { return p.st.reacts; }), function (p) { return p.st.reacts + ' réactions'; });
      H.awards = { top: top, prix: prix };
      return H.awards;
    }
    function finMsg() { var aw = H.awards || computeAwards(); return { t: 'fin', top: aw.top, prix: aw.prix }; }
    function finish() {
      H.phase = 'fin';
      computeAwards();
      broadcastEtat();
      broadcast(finMsg());
    }
    function relobby() {
      if (H.phase === 'lobby') return;
      clearT(timers.step); clearT(timers.collect); clearT(timers.end);
      H.phase = 'lobby'; H.books = []; H.order = []; H.step = -1; H.likes = {}; H.stepToken++;
      for (var id in H.players) { var p = H.players[id]; if (!p.conn || p.kicked) delete H.players[id]; }
      broadcastEtat();
    }

    /* ----- battement de cœur ----- */
    function heartbeat() {
      var t = now();
      for (var cid in H.conns) {
        if (cid === 'local') continue;
        var c = H.conns[cid];
        if (t - c.seen > L.TIMEOUT_CONN) { closeConn(cid); continue; }
        if (!c.pid && t - c.at > 12000) { closeConn(cid); continue; }
        send(cid, { t: 'ping' });
      }
      if (!H.stopped) setT(heartbeat, L.PING_EVERY);
    }
    if (o.heartbeat !== false) setT(heartbeat, L.PING_EVERY);
    H.stop = function () { H.stopped = true; clearT(timers.step); clearT(timers.collect); clearT(timers.end); };
    H.bye = function () { broadcast({ t: 'bye' }); };
    H.computeAwards = computeAwards;
    return H;
  };
})(typeof window !== 'undefined' ? window : this);
