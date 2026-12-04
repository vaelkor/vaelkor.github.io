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
  L.SIZES = [3, 8, 16, 28, 48, 72];
  // outils : 0 crayon, 1 gomme, 2 seau, 3 ligne, 4 rectangle, 5 ellipse, 6 tout effacer,
  //          7 bombe (spray), 8 marqueur, 9 néon, 10 rectangle plein, 11 ellipse pleine, 12 tampon (x, y, n°), 13 image suivante (animation), 14 plume
  L.NCOORDS = { 0: -1, 1: -1, 2: 2, 3: 4, 4: 4, 5: 4, 6: 0, 7: -1, 8: -1, 9: -1, 10: 4, 11: 4, 12: 3, 13: 0, 14: -1 };
  L.LIBRE = { 0: 1, 1: 1, 7: 1, 8: 1, 9: 1, 14: 1 };      // outils « main levée »
  L.FORMES = { 3: 1, 4: 1, 5: 1, 10: 1, 11: 1 };
  L.MAX_TYPE = 14;
  L.COUL_LIBRE = 32;          // couleur c >= 32 : couleur libre #RRGGBB = c - 32
  L.MAX_IMAGES = 4;           // animation : 4 images max
  L.MAX_STROKES = 3000;
  L.MAX_COORDS = 60000;
  L.MAX_TEXT = 140;
  L.MAX_NAME = 16;
  L.MAX_CHAT = 100;
  L.MAX_PERSO = 60;
  L.MAX_MSG = 450000;
  L.MIN_PLAYERS = 3;
  L.MAX_PLAYERS = 16;
  L.MAX_SPECS = 8;
  L.GRACE_ABSENT = 15000;   // un absent ne bloque plus l'étape après 15 s
  L.GRACE_COLLECT = 3000;   // délai pour ramasser les copies quand le chrono tombe
  L.PING_EVERY = 4000;
  L.TIMEOUT_CONN = 16000;

  // Défis de dessin (s'appliquent aux étapes « dessiner »)
  L.MODS = {
    invisible: { nom: 'Encre invisible', emoji: '👻', desc: 'Ton encre s\'efface pendant que tu dessines.' },
    aveugle: { nom: 'Yeux bandés', emoji: '🙈', desc: 'Tu ne vois RIEN de ce que tu dessines. Courage.' },
    trait: { nom: 'Un seul trait', emoji: '➰', desc: 'Interdit de lever le crayon : un seul trait continu !' },
    palette: { nom: 'Palette imposée', emoji: '🎨', desc: 'Seulement 3 couleurs tirées au sort.' },
    miroir: { nom: 'Miroir', emoji: '🦋', desc: 'Tout ce que tu dessines apparaît en symétrie.' },
    formes: { nom: 'Cubiste', emoji: '🔷', desc: 'Que des formes : lignes, rectangles, ronds et pot de peinture.' },
    gros: { nom: 'Gros pinceau', emoji: '🖌️', desc: 'Que des pinceaux énormes. Adieu les détails !' },
    tremble: { nom: 'Tremblote', emoji: '🌀', desc: 'Ton crayon tremble comme une feuille.' },
    anim: { nom: 'Animation', emoji: '🎞️', desc: 'Dessine jusqu\'à 4 images : ton dessin bouge !' }
  };
  L.CHAOS_MODS = ['invisible', 'aveugle', 'trait', 'palette', 'miroir', 'formes', 'gros', 'tremble'];

  L.MODES = {
    classique: { nom: 'Classique', emoji: '📞', cat: 'base', desc: 'Phrase → dessin → phrase… le grand classique du bouche-à-oreille.' },
    eclair: { nom: 'Éclair', emoji: '⚡', cat: 'base', tWrite: 20, tDraw: 40, desc: 'Chronos ultra courts. Pas le temps de réfléchir, gribouille !' },
    histoire: { nom: 'Histoire', emoji: '📜', cat: 'base', desc: 'Au lieu de deviner, chacun écrit la SUITE de l\'histoire à partir du dessin.' },
    relais: { nom: 'Dessin à relais', emoji: '🧩', cat: 'base', desc: 'Tout le monde complète le MÊME dessin, puis le dernier devine ce que c\'est devenu.' },
    emoji: { nom: 'Rébus emoji', emoji: '😎', cat: 'base', desc: 'Pour décrire les dessins : uniquement des emojis !' },
    invisible: { nom: 'Encre invisible', emoji: '👻', cat: 'defi', mod: 'invisible', desc: L.MODS.invisible.desc },
    aveugle: { nom: 'Yeux bandés', emoji: '🙈', cat: 'defi', mod: 'aveugle', desc: L.MODS.aveugle.desc },
    trait: { nom: 'Un seul trait', emoji: '➰', cat: 'defi', mod: 'trait', desc: L.MODS.trait.desc },
    palette: { nom: 'Palette imposée', emoji: '🎨', cat: 'defi', mod: 'palette', desc: L.MODS.palette.desc },
    miroir: { nom: 'Miroir', emoji: '🦋', cat: 'defi', mod: 'miroir', desc: L.MODS.miroir.desc },
    formes: { nom: 'Cubiste', emoji: '🔷', cat: 'defi', mod: 'formes', desc: L.MODS.formes.desc },
    anim: { nom: 'Animation', emoji: '🎞️', cat: 'defi', mod: 'anim', desc: 'Dessine un mini dessin animé de 4 images (+50 % de temps).' },
    chaos: { nom: 'Chaos', emoji: '🎲', cat: 'chaos', desc: 'Un défi surprise différent à chaque dessin. Tu ne sais jamais ce qui t\'attend !' }
  };
  L.T_WRITE = [0, 30, 45, 60, 90];
  L.T_DRAW = [0, 45, 60, 90, 120, 180];
  L.T_AUTO = [0, 5, 8, 12];
  L.DEFAULTS = { mode: 'classique', tours: 0, tWrite: 45, tDraw: 90, max: 10, mots: false,
    theme: 'tout', perso: [], depart: false, filtre: true, auto: 0, chaos: L.CHAOS_MODS.slice() };

  /* ---------- couleurs ---------- */
  L.isColor = function (c) { return isInt(c, 0, L.PALETTE.length - 1) || isInt(c, L.COUL_LIBRE, L.COUL_LIBRE + 0xffffff); };
  L.hex = function (c) {
    if (c < L.COUL_LIBRE) return L.PALETTE[c] || '#111111';
    var s = (c - L.COUL_LIBRE).toString(16); while (s.length < 6) s = '0' + s;
    return '#' + s;
  };
  L.codeCouleur = function (hex) { // '#rrggbb' -> code (indice de palette si elle existe)
    hex = String(hex).toLowerCase();
    var i = L.PALETTE.indexOf(hex); if (i >= 0) return i;
    if (!/^#[0-9a-f]{6}$/.test(hex)) return 0;
    return L.COUL_LIBRE + parseInt(hex.slice(1), 16);
  };

  /* ---------- thèmes ---------- */
  L.themeOk = function (t) { return t === 'tout' || t === 'perso' || !!(BC.THEMES && BC.THEMES.hasOwnProperty(t)); };
  L.phrasesFor = function (st) {
    st = st || L.DEFAULTS;
    if (st.theme === 'perso' && st.perso && st.perso.length) return st.perso;
    if (st.theme !== 'tout' && BC.THEMES && BC.THEMES[st.theme]) return BC.THEMES[st.theme].phrases;
    var all = [];
    for (var k in BC.THEMES) all = all.concat(BC.THEMES[k].phrases);
    return all.length ? all : BC.INSPI;
  };
  L.motsFor = function (st) {
    st = st || L.DEFAULTS;
    if (st.theme !== 'tout' && st.theme !== 'perso' && BC.THEMES && BC.THEMES[st.theme]) return BC.THEMES[st.theme].mots;
    var all = [], vu = {};
    for (var k in BC.THEMES) BC.THEMES[k].mots.forEach(function (m) { if (!vu[m]) { vu[m] = 1; all.push(m); } });
    return all.length ? all : BC.MOTS;
  };

  /* ---------- rotation ---------- */
  // Relais : écrire, puis tout le monde dessine sur le même dessin, puis le dernier décrit.
  L.kindAt = function (s, mode, steps) {
    if (s === 0) return 'write';
    if (mode === 'relais' && steps) return s >= steps - 1 ? 'describe' : 'draw';
    return s % 2 === 1 ? 'draw' : 'describe';
  };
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
  var EMOJI_RE = null;
  try { EMOJI_RE = new RegExp('\\p{Extended_Pictographic}|\\p{Emoji_Modifier}|\\p{Regional_Indicator}|[\\u200d\\ufe0f\\u20e3 ]', 'gu'); } catch (e) { EMOJI_RE = null; }
  var PICTO_RE = null;
  try { PICTO_RE = new RegExp('\\p{Extended_Pictographic}|\\p{Regional_Indicator}', 'u'); } catch (e) { PICTO_RE = null; }
  // ne garde que les emojis (et les espaces) ; '' s'il n'y a aucun emoji
  L.emojiSeul = function (s) {
    if (typeof s !== 'string') return '';
    if (!EMOJI_RE) return s;
    var m = s.match(EMOJI_RE);
    var out = m ? m.join('').replace(/\s+/g, ' ').trim() : '';
    return PICTO_RE && !PICTO_RE.test(out) ? '' : out;
  };
  // filtrage « en direct » pendant la saisie (garde les espaces et emojis en cours)
  L.emojiFiltre = function (s) {
    if (typeof s !== 'string' || !EMOJI_RE) return s || '';
    var m = s.match(EMOJI_RE);
    return m ? m.join('') : '';
  };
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
  L.cleanText = function (s, max, sansFiltre) {
    if (typeof s !== 'string') return '';
    s = s.slice(0, max * 6).replace(CTRL, ' ').replace(/[<>]/g, function (c) { return c === '<' ? '‹' : '›'; })
      .replace(/\s+/g, ' ').trim();
    var arr = Array.from(s);
    if (arr.length > max) s = arr.slice(0, max).join('').trim();
    return sansFiltre ? s : L.filtre(s);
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
      if (!isInt(t, 0, L.MAX_TYPE) || !L.isColor(c) || !isInt(z, 0, L.SIZES.length - 1)) return null;
      var n = s.length - 3, need = L.NCOORDS[t];
      if (need === -1) { if (n < 2 || n % 2) return null; }
      else if (n !== need) return null;
      total += n;
      if (total > L.MAX_COORDS) return null;
      var o = [t, c, z];
      for (var k = 3; k < s.length; k++) {
        var v = s[k];
        if (typeof v !== 'number' || !isFinite(v)) return null;
        if (t === 12 && k === 5) { // numéro du tampon
          if (!isInt(v, 0, ((BC.TAMPONS && BC.TAMPONS.length) || 1) - 1)) return null;
          o.push(v); continue;
        }
        var lim = ((k - 3) % 2) ? L.H : L.W;
        o.push(Math.max(0, Math.min(lim, Math.round(v))));
      }
      out.push(o);
    }
    return out;
  };
  L.nbImages = function (d) { var n = 1; for (var i = 0; i < d.length; i++) if (d[i][0] === 13) n++; return n; };
  // Vérifie qu'un dessin (déjà nettoyé) respecte le défi imposé. Renvoie true si OK.
  L.checkMod = function (mod, d, couleurs) {
    var i, s, t;
    if (mod !== 'anim') { for (i = 0; i < d.length; i++) if (d[i][0] === 13) return false; }
    else if (L.nbImages(d) > L.MAX_IMAGES) return false;
    if (mod === 'trait') {
      var n = 0;
      for (i = 0; i < d.length; i++) { t = d[i][0]; if (t === 6) continue; if (!L.LIBRE[t] || t === 1) return false; n++; }
      return n <= 1;
    }
    if (mod === 'formes') {
      for (i = 0; i < d.length; i++) { t = d[i][0]; if (!(L.FORMES[t] || t === 2 || t === 1 || t === 6)) return false; }
      return true;
    }
    if (mod === 'palette') {
      if (!Array.isArray(couleurs)) return false;
      for (i = 0; i < d.length; i++) {
        s = d[i]; t = s[0];
        if (t === 12) return false;
        if (t === 1 || t === 6 || t === 13) continue;
        if (couleurs.indexOf(s[1]) < 0) return false;
      }
      return true;
    }
    if (mod === 'gros') {
      for (i = 0; i < d.length; i++) { t = d[i][0]; if (t !== 2 && t !== 6 && t !== 13 && d[i][2] < 3) return false; }
      return true;
    }
    return true;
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
    if (typeof m.theme === 'string' && L.themeOk(m.theme)) r.theme = m.theme;
    if (typeof m.depart === 'boolean') r.depart = m.depart;
    if (typeof m.filtre === 'boolean') r.filtre = m.filtre;
    if (L.T_AUTO.indexOf(m.auto) >= 0) r.auto = m.auto;
    if (Array.isArray(m.chaos)) {
      var ch = L.CHAOS_MODS.filter(function (x) { return m.chaos.indexOf(x) >= 0; });
      r.chaos = ch.length ? ch : L.CHAOS_MODS.slice();
    }
    if (Array.isArray(m.perso)) {
      var vu = {}, l = [];
      m.perso.slice(0, L.MAX_PERSO * 2).forEach(function (x) {
        var t = L.cleanText(x, L.MAX_TEXT, !r.filtre);
        if (t && !vu[t.toLowerCase()] && l.length < L.MAX_PERSO) { vu[t.toLowerCase()] = 1; l.push(t); }
      });
      r.perso = l;
    }
    return r;
  };
  L.durationFor = function (st, kind, mod) {
    var md = L.MODES[st.mode] || {};
    if (kind === 'draw') { var d = md.tDraw || st.tDraw; return d && mod === 'anim' ? Math.round(d * 1.5) : d; }
    return md.tWrite || st.tWrite;
  };

  /* ---------- l'hôte ---------- */
  L.createHost = function (o) {
    var now = o.now || Date.now, setT = o.setT || setTimeout, clearT = o.clearT || clearTimeout, rand = o.rand || Math.random;
    var H = {
      code: o.code || '', phase: 'lobby', players: {}, conns: {}, order: [], settings: L.cleanSettings(L.DEFAULTS, o.settings),
      books: [], step: -1, steps: 0, subs: {}, deadline: 0, stepStart: 0, collecting: false, stepToken: 0,
      ra: 0, rp: -1, likes: {}, banned: {}, bannedNames: {}, seq: 0,
      bad: 0, errors: 0, lastError: null, awards: null, mods: [], pal: {}, chat: []
    };
    var timers = { step: null, collect: null, end: null, rv: null };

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
      var ids = H.phase === 'lobby' ? Object.keys(H.players) : H.order.slice();
      if (H.phase !== 'lobby') for (var sid in H.players) if (H.players[sid].spec && ids.indexOf(sid) < 0 && H.players[sid].conn) ids.push(sid);
      ids.forEach(function (id) {
        var p = H.players[id];
        if (!p || (p.kicked && H.phase === 'lobby')) return;
        var o = { id: p.id, nom: p.nom, av: p.av, on: !!p.conn, hote: p.hote, out: !!p.kicked };
        if (p.spec) o.spec = true;
        if (p.bot) o.bot = true;
        l.push(o);
      });
      return l;
    }
    function nbSpecs() { var n = 0; for (var id in H.players) if (H.players[id].spec && !H.players[id].kicked) n++; return n; }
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
        case 'chat': return chat(p, m);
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
        var spec = H.phase !== 'lobby';
        // partie en cours : on entre comme spectateur (dans la limite des places)
        if (spec && (nbSpecs() >= L.MAX_SPECS || m.bot)) { send(connId, { t: 'err', code: 'encours' }); return closeLater(connId); }
        var count = 0; for (var k in H.players) if (!H.players[k].kicked && !H.players[k].spec) count++;
        if (!spec && count >= H.settings.max && connId !== 'local') { send(connId, { t: 'err', code: 'pleine' }); return closeLater(connId); }
        if (H.bannedNames[nom.toLowerCase()]) { send(connId, { t: 'err', code: 'banni' }); return closeLater(connId); }
        p = { id: 'p' + (++H.seq), nom: uniqueName(nom), av: av, jeton: tok || token(), conn: null, hote: connId === 'local',
          kicked: false, st: newStats() };
        if (spec) { p.spec = true; p.specAuto = true; }
        if (m.bot === true && connId !== 'local') p.bot = true;
        H.players[p.id] = p;
      }
      p.conn = connId; c.pid = p.id; p.leftAt = 0;
      var w = { t: 'welcome', id: p.id, jeton: p.jeton, nom: p.nom, av: p.av, hote: p.hote, code: H.code };
      if (p.spec) w.spec = true;
      send(connId, w);
      broadcastEtat();
      if (H.chat.length) send(connId, { t: 'chathist', l: H.chat });
      resync(p);
    }
    function newStats() { return { traits: 0, lettres: 0, textes: 0, temps: 0, n: 0, reacts: 0, likes: 0, dessins: 0, couleurs: {} }; }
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
      if (typeof m.spec === 'boolean' && !p.bot) { p.spec = m.spec; p.specAuto = false; }
      broadcastEtat();
    }
    function chat(p, m) {
      var t = now();
      p.cx = (p.cx || []).filter(function (x) { return t - x < 10000; });
      if (p.cx.length >= 6 || (p.cx.length && t - p.cx[p.cx.length - 1] < 500)) return bad('chat-flood');
      var txt = L.cleanText(m.txt, L.MAX_CHAT, !H.settings.filtre);
      if (!txt) return bad('chat-vide');
      p.cx.push(t);
      var msg = { t: 'chat', id: p.id, nom: p.nom, av: p.av, txt: txt };
      H.chat.push({ id: p.id, nom: p.nom, av: p.av, txt: txt });
      if (H.chat.length > 30) H.chat.shift();
      broadcast(msg);
    }
    // renvoie à un joueur (re)connecté tout ce qu'il doit voir
    function resync(p) {
      if (H.phase === 'play') { sendTask(H.order.indexOf(p.id)); broadcastProgress(); }
      else if (H.phase === 'reveal' || H.phase === 'fin') {
        sendTo(p.id, { t: 'rvdebut', albums: albumsMeta(), nP: H.steps, mode: H.settings.mode });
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
      for (var id in H.players) {
        var p = H.players[id];
        if (!p.conn || p.kicked) delete H.players[id];
        else if (!p.spec) ids.push(id);
      }
      if (ids.length < L.MIN_PLAYERS) { send('local', { t: 'err', code: 'pasassez' }); return; }
      for (var i = ids.length - 1; i > 0; i--) { var j = Math.floor(rand() * (i + 1)); var tmp = ids[i]; ids[i] = ids[j]; ids[j] = tmp; }
      H.order = ids;
      H.steps = L.stepsFor(H.settings.tours, ids.length);
      H.books = ids.map(function (pid) { return { owner: pid, pages: [] }; });
      H.step = -1; H.likes = {}; H.awards = null; H.mods = []; H.pal = {};
      var mots = L.motsFor(H.settings);
      ids.forEach(function (pid) {
        var p = H.players[pid];
        p.st = newStats();
        p.mots = H.settings.mots && !H.settings.depart ? [pick(mots), pick(mots)] : null;
        if (p.mots && p.mots[0] === p.mots[1]) p.mots[1] = mots[(mots.indexOf(p.mots[0]) + 7) % mots.length];
      });
      H.phase = 'play';
      broadcastEtat();
      nextStep();
    }
    H.kind = function (s) { return L.kindAt(s, H.settings.mode, H.steps); };
    function modFor(step) {
      if (H.kind(step) !== 'draw') return null;
      var md = L.MODES[H.settings.mode] || {};
      if (md.mod) return md.mod;
      if (H.settings.mode !== 'chaos') return null;
      var pool = (H.settings.chaos && H.settings.chaos.length ? H.settings.chaos : L.CHAOS_MODS).slice();
      var prev = H.mods[step - 2];
      if (pool.length > 1 && prev) pool = pool.filter(function (x) { return x !== prev; });
      return pick(pool);
    }
    // 3 couleurs bien distinctes tirées au sort (mode palette imposée)
    var VIVES = [0, 4, 5, 6, 8, 10, 12, 14, 15, 17, 2, 13, 19, 9, 11];
    function tirePalette() {
      var l = VIVES.slice(), r = [];
      while (r.length < 3) r.push(l.splice(Math.floor(rand() * l.length), 1)[0]);
      return r;
    }
    function phraseAuHasard(evite) {
      var l = L.phrasesFor(H.settings), s = pick(l);
      for (var k = 0; k < 8 && evite && evite[s]; k++) s = pick(l);
      return s;
    }

    function nextStep() {
      H.step++;
      clearT(timers.step); clearT(timers.collect); clearT(timers.end);
      if (H.step >= H.steps) return startReveal();
      // phrase de départ tirée au sort : on remplit l'étape 0 tout de suite
      if (H.step === 0 && H.settings.depart) {
        var vu = {};
        H.books.forEach(function (bk) { var s = phraseAuHasard(vu); vu[s] = 1; bk.pages.push({ k: 'text', by: bk.owner, text: s, auto: true, tire: true }); });
        return nextStep();
      }
      var kind = H.kind(H.step), mod = modFor(H.step);
      H.mods[H.step] = mod;
      H.pal = {};
      if (mod === 'palette') H.order.forEach(function (pid) { H.pal[pid] = tirePalette(); });
      var dur = L.durationFor(H.settings, kind, mod);
      H.subs = {}; H.collecting = false; H.stepToken++;
      H.stepStart = now();
      H.deadline = dur ? H.stepStart + dur * 1000 : 0;
      for (var j = 0; j < H.order.length; j++) sendTask(j);
      broadcastProgress();
      var tok = H.stepToken;
      if (dur) timers.step = setT(function () { if (tok === H.stepToken) timeUp(); }, dur * 1000 + 250);
    }
    function lastUsable(book, k) {
      for (var i = book.pages.length - 1; i >= 0; i--) if (!book.pages[i].missing && (!k || book.pages[i].k === k)) return { page: book.pages[i], sautee: i < book.pages.length - 1 };
      return null;
    }
    // ce que le joueur doit voir pour l'étape en cours, dans le carnet b
    function promptFor(b) {
      var bk = H.books[b];
      if (H.settings.mode === 'relais') {
        var d = lastUsable(bk, 'draw'), t0 = bk.pages[0];
        if (H.kind(H.step) === 'draw') {
          var pr = { k: 'text', text: t0 && !t0.missing ? t0.text : '…', base: d ? d.page.draw : [], relais: true };
          if (t0 && t0.auto) pr.auto = true;
          if (d) pr.sautee = d.sautee && bk.pages[bk.pages.length - 1].missing;
          return pr;
        }
        if (d) return { k: 'draw', draw: d.page.draw, sautee: d.sautee };
      }
      var u = lastUsable(bk);
      if (!u) return null;
      var r = { k: u.page.k, text: u.page.text, draw: u.page.draw, sautee: u.sautee };
      if (u.page.auto) r.auto = true;
      if (u.page.mod) r.mod = u.page.mod;
      return r;
    }
    function sendTask(j) {
      if (j < 0 || H.phase !== 'play') return;
      var pid = H.order[j], p = H.players[pid];
      if (!p || !p.conn || p.kicked) return;
      var n = H.order.length, b = L.bookFor(j, H.step, n), kind = H.kind(H.step);
      var msg = { t: 'task', step: H.step, steps: H.steps, kind: kind, mode: H.settings.mode,
        reste: H.deadline ? Math.max(0, H.deadline - now()) : 0, total: H.deadline ? H.deadline - H.stepStart : 0,
        fait: !!H.subs[pid], ramasse: H.collecting };
      if (H.mods[H.step]) msg.mod = H.mods[H.step];
      if (H.pal[pid]) msg.couleurs = H.pal[pid];
      if (H.step > 0) {
        var pr = promptFor(b);
        if (pr) msg.prompt = pr;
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
      var j = H.order.indexOf(p.id);
      if (j < 0) return bad('submit-spec');
      var kind = H.kind(H.step), page;
      if (kind === 'draw') {
        var d = L.cleanDraw(m.dessin), mod = H.mods[H.step] || null;
        if (!d) return bad('dessin');
        if (!L.checkMod(mod, d, H.pal[p.id])) return bad('dessin-defi');
        var bs = 0;
        if (H.settings.mode === 'relais') {
          d = d.filter(function (s) { return s[0] !== 6; }); // on n'efface pas le travail des autres
          var base = promptFor(L.bookFor(j, H.step, H.order.length));
          base = base && base.base ? base.base : [];
          if (d.length) {
            var tout = L.cleanDraw(base.concat(d));
            if (!tout) return bad('dessin-relais');
            bs = base.length; d = tout;
          }
        }
        if (d.length <= bs) { delete H.subs[p.id]; broadcastProgress(); return checkEnd(); }
        page = { k: 'draw', by: p.id, draw: d };
        if (bs) page.bs = bs;
        if (mod) page.mod = mod;
      } else {
        var txt = L.cleanText(m.texte, L.MAX_TEXT, !H.settings.filtre);
        if (H.settings.mode === 'emoji' && kind === 'describe') txt = L.emojiSeul(txt);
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
      var n = H.order.length, kind = H.kind(H.step), vu = {};
      for (var j = 0; j < n; j++) {
        var pid = H.order[j], b = L.bookFor(j, H.step, n), page = H.subs[pid];
        var p = H.players[pid];
        if (!page) {
          if (H.step === 0) { var s = phraseAuHasard(vu); vu[s] = 1; page = { k: 'text', by: pid, text: s, auto: true }; }
          else page = { k: kind === 'draw' ? 'draw' : 'text', by: pid, missing: true };
        } else {
          p.st.n++; p.st.temps += page.ms;
          if (page.k === 'draw') {
            p.st.dessins++;
            for (var q = page.bs || 0; q < page.draw.length; q++) {
              var st = page.draw[q];
              if (st[0] === 6 || st[0] === 13) continue;
              p.st.traits++;
              if (st[0] !== 1 && st[0] !== 12) p.st.couleurs[st[1]] = 1;
            }
          } else { p.st.lettres += page.text.length; p.st.textes++; }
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
      else if (pg.k === 'draw') { r.draw = pg.draw; if (pg.bs) r.bs = pg.bs; }
      else r.text = pg.text;
      if (pg.auto) r.auto = true;
      if (pg.tire) r.tire = true;
      if (pg.mod) r.mod = pg.mod;
      r.likes = (H.likes[a + '.' + q] || []).length;
      return r;
    }
    function startReveal() {
      H.phase = 'reveal'; H.ra = 0; H.rp = -1;
      broadcastEtat();
      broadcast({ t: 'rvdebut', albums: albumsMeta(), nP: H.steps, mode: H.settings.mode });
      revealNext();
    }
    function revealNext() {
      if (H.phase !== 'reveal') return;
      clearT(timers.rv); timers.rv = null;
      if (H.rp < H.steps - 1) H.rp++;
      else if (H.ra < H.books.length - 1) { H.ra++; H.rp = 0; }
      else return finish();
      var page = pubPage(H.ra, H.rp);
      broadcast({ t: 'rv', a: H.ra, p: H.rp, page: page, nA: H.books.length, nP: H.steps, auto: H.settings.auto || 0 });
      // défilement automatique : on laisse le temps au dessin de se rejouer
      if (H.settings.auto) {
        var ms = H.settings.auto * 1000 + (page.draw ? 3500 : 0) + (H.rp === H.steps - 1 ? 2500 : 0);
        timers.rv = setT(function () { timers.rv = null; revealNext(); }, ms);
      }
    }
    function revealed(a, q) { return isInt(a, 0, H.books.length - 1) && isInt(q, 0, H.steps - 1) && (a < H.ra || (a === H.ra && q <= H.rp)); }
    function like(p, m) {
      if (H.phase !== 'reveal' && H.phase !== 'fin') return bad('like-phase');
      if (!revealed(m.a, m.p)) return bad('like-pas-revele');
      var pg = H.books[m.a].pages[m.p];
      if (pg.missing || pg.auto || pg.by === p.id) return bad('like-interdit');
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
    var VIDES = { les: 1, des: 1, une: 1, qui: 1, que: 1, dans: 1, sur: 1, avec: 1, pour: 1, par: 1, est: 1, son: 1, ses: 1, sa: 1, aux: 1, mon: 1, pas: 1, plus: 1, tout: 1, trop: 1, très: 1, tres: 1, fait: 1, elle: 1, il: 1, ils: 1, cest: 1, crois: 1, pense: 1, peut: 1, etre: 1 };
    function motsDe(t) {
      var o = {};
      fold(String(t || '')).replace(/[^a-z\s]/g, ' ').split(/\s+/).forEach(function (w) {
        if (w.length < 3 || VIDES[w]) return;
        o[w.length > 4 && w[w.length - 1] === 's' ? w.slice(0, -1) : w] = 1;
      });
      return o;
    }
    function ressemblance(t1, t2) {
      var a = motsDe(t1), b = motsDe(t2), inter = 0, uni = 0, k;
      for (k in a) { uni++; if (b[k]) inter++; }
      for (k in b) if (!a[k]) uni++;
      return uni ? inter / uni : 0;
    }
    function computeAwards() {
      var top = [], topTxt = [];
      for (var key in H.likes) {
        var n = H.likes[key].length; if (!n) continue;
        var ap = key.split('.'), a = +ap[0], q = +ap[1], pgk = H.books[a].pages[q];
        (pgk.k === 'draw' ? top : topTxt).push({ a: a, p: q, n: n, by: pgk.by });
      }
      function tri(x, y) { return y.n - x.n || x.a - y.a || x.p - y.p; }
      top.sort(tri); topTxt.sort(tri);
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
      if (topTxt.length) {
        var tt = topTxt[0], tpg = H.books[tt.a].pages[tt.p];
        add('🤣', 'Phrase culte', H.players[tt.by], function () { return '« ' + Array.from(tpg.text).slice(0, 70).join('') + (Array.from(tpg.text).length > 70 ? '…' : '') + ' » · ' + tt.n + ' ❤️'; });
      }
      add('🤏', 'Minimaliste', best(function (p) { return p.st.dessins ? -p.st.traits / p.st.dessins : null; }, -Infinity), function (p) { return Math.round(p.st.traits / p.st.dessins) + ' trait' + (Math.round(p.st.traits / p.st.dessins) > 1 ? 's' : '') + ' par dessin'; });
      add('🌈', 'Arc-en-ciel', best(function (p) { return Object.keys(p.st.couleurs || {}).length; }, 3), function (p) { return Object.keys(p.st.couleurs).length + ' couleurs différentes'; });
      // carnets : le plus chaotique et le plus fidèle (1re phrase vs dernière phrase)
      var bk = [];
      H.books.forEach(function (b, a) {
        var t = b.pages.filter(function (pg) { return pg.k === 'text' && !pg.missing; });
        if (t.length < 2 || !b.pages[0] || b.pages[0].missing) return;
        var fin = t[t.length - 1];
        if (L.emojiSeul(fin.text) === fin.text) return; // rébus emoji : pas comparable
        bk.push({ a: a, s: ressemblance(t[0].text, fin.text), debut: t[0].text, fin: fin.text, owner: b.owner });
      });
      function court(t) { var x = Array.from(t); return x.length > 38 ? x.slice(0, 36).join('') + '…' : t; }
      if (bk.length >= 2) {
        bk.sort(function (x, y) { return x.s - y.s || x.a - y.a; });
        var ch = bk[0], fi = bk[bk.length - 1];
        add('🌀', 'Carnet le plus chaotique', H.players[ch.owner], function () { return '« ' + court(ch.debut) + ' » → « ' + court(ch.fin) + ' »'; });
        if (fi.s > 0 && fi !== ch) add('🎯', 'Télépathes', H.players[fi.owner], function () { return 'Son carnet est presque resté intact : « ' + court(fi.fin) + ' »'; });
      }
      H.awards = { top: top, prix: prix };
      return H.awards;
    }
    function finMsg() { var aw = H.awards || computeAwards(); return { t: 'fin', top: aw.top, prix: aw.prix }; }
    function finish() {
      clearT(timers.rv); timers.rv = null;
      H.phase = 'fin';
      computeAwards();
      broadcastEtat();
      broadcast(finMsg());
    }
    function relobby() {
      if (H.phase === 'lobby') return;
      clearT(timers.step); clearT(timers.collect); clearT(timers.end); clearT(timers.rv); timers.rv = null;
      H.phase = 'lobby'; H.books = []; H.order = []; H.step = -1; H.likes = {}; H.stepToken++; H.mods = []; H.pal = {};
      for (var id in H.players) {
        var p = H.players[id];
        if (!p.conn || p.kicked) delete H.players[id];
        else if (p.specAuto) { p.spec = false; p.specAuto = false; } // les spectateurs arrivés en cours de route jouent la suivante
      }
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
    H.stop = function () { H.stopped = true; clearT(timers.step); clearT(timers.collect); clearT(timers.end); clearT(timers.rv); };
    H.bye = function () { broadcast({ t: 'bye' }); };
    H.computeAwards = computeAwards;
    return H;
  };
})(typeof window !== 'undefined' ? window : this);
