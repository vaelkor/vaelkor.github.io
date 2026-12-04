/* Bouche-à-Crayon — interface. Tout texte venant d'un joueur passe par textContent. */
(function () {
  'use strict';
  var BC = window.BC, L = BC.L, D = BC.D, Son = BC.Son;
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }
  function each(sel, f) { Array.prototype.forEach.call(typeof sel === 'string' ? document.querySelectorAll(sel) : sel, f); }
  var Q = new URLSearchParams(location.search);
  var DEMO = Q.get('demo') === '1', TEST = Q.get('test') === '1', ECRAN = Q.get('ecran') || '';
  var REPLAY_MS = +Q.get('replay') || 0;

  /* ---------- profil local (pseudo + avatar, juste sur cet appareil) ---------- */
  var prof = { nom: '', av: Math.floor(Math.random() * BC.AVATARS.length) };
  try { var pj = JSON.parse(localStorage.getItem('bac-profil') || 'null'); if (pj && typeof pj.nom === 'string') prof.nom = pj.nom.slice(0, 16); if (pj && L.isInt(pj.av, 0, BC.AVATARS.length - 1)) prof.av = pj.av; } catch (e) { /* */ }
  if (Q.get('nom')) prof.nom = Q.get('nom').slice(0, 16);
  function saveProf() { try { localStorage.setItem('bac-profil', JSON.stringify(prof)); } catch (e) { /* */ } }

  /* ---------- état ---------- */
  var S = {
    role: null, code: null, me: null, hote: false, liste: [], reglages: L.DEFAULTS, phase: 'accueil', ecran: 'accueil',
    task: null, envoye: false, deadline: 0, total: 0, prog: { fait: [], absents: [] }, brouillons: {},
    albums: [], nP: 0, nA: 0, pages: {}, cur: { a: -1, p: -1 }, likes: {}, mesLikes: {}, fin: null, mode: 'classique',
    vu: 0, dejaConnecte: false, byeRecu: false, fini: false, autoJusqua: -1, tentatives: 0, chat: [], auto: 0
  };
  var outil = { groupe: 'pinceau', pinceau: 0, forme: 4, palette: 0 }; // préférences d'outils (gardées d'un dessin à l'autre)
  try { var po = JSON.parse(localStorage.getItem('bac-outils') || 'null'); if (po && L.isInt(po.palette, 0, BC.PALETTES.length - 1)) outil.palette = po.palette; } catch (e) { /* */ }
  window.__bac = { S: S, host: function () { return host; }, editor: function () { return editor; }, bots: function () { return bots; } };
  var link = null, host = null, net = null, editor = null, replays = [], bots = [];

  /* ---------- utilitaires ---------- */
  var ECRANS = ['accueil', 'lobby', 'ecrire', 'dessin', 'attente', 'revele', 'podium', 'message', 'connexion', 'tests'];
  function show(n) {
    ECRANS.forEach(function (x) { $('ecr-' + x).hidden = x !== n; });
    $('hud').hidden = !(n === 'ecrire' || n === 'dessin' || n === 'attente');
    if (S.ecran !== n) window.scrollTo(0, 0);
    S.ecran = n; document.body.setAttribute('data-ecran', n);
  }
  function toast(t, type) {
    var d = el('div', 'toast' + (type ? ' ' + type : ''), t);
    $('toasts').appendChild(d);
    setTimeout(function () { d.classList.add('out'); }, 2600);
    setTimeout(function () { d.remove(); }, 3100);
  }
  function joueur(id) { for (var i = 0; i < S.liste.length; i++) if (S.liste[i].id === id) return S.liste[i]; return null; }
  function moi() { return joueur(S.me) || {}; }
  function avColor(av) { return BC.AV_COULEURS[av % BC.AV_COULEURS.length]; }
  function avatarEl(av, cls) { var s = el('span', 'av ' + (cls || ''), BC.AVATARS[av] || '❓'); s.style.setProperty('--c', avColor(av)); return s; }
  function fmtT(s) { if (!s) return '∞ illimité'; return s < 60 ? s + ' s' : Math.floor(s / 60) + ' min' + (s % 60 ? ' ' + (s % 60) : ''); }
  function send(o) { if (link) link.send(o); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function jetonPour(code) {
    var k = 'bac-jeton-' + code, t = null;
    try { t = sessionStorage.getItem(k); } catch (e) { /* */ }
    if (!t || !/^[a-z0-9]{8,40}$/i.test(t)) {
      t = ''; for (var i = 0; i < 20; i++) t += 'abcdefghijkmnopqrstuvwxyz23456789'[Math.floor(Math.random() * 33)];
      try { sessionStorage.setItem(k, t); } catch (e) { /* */ }
    }
    return t;
  }
  function lienSalle() { return location.origin + location.pathname + '?salle=' + S.code; }
  function cleanPage(p) {
    p = p && typeof p === 'object' ? p : {};
    var r = { k: p.k === 'draw' ? 'draw' : 'text', by: typeof p.by === 'string' ? p.by : '', nom: L.cleanName(p.nom), av: L.isInt(p.av, 0, BC.AVATARS.length - 1) ? p.av : 0,
      text: L.cleanText(p.text, L.MAX_TEXT, !S.reglages.filtre), draw: L.cleanDraw(p.draw) || [], missing: !!p.missing, auto: !!p.auto, likes: L.isInt(p.likes, 0, 99) ? p.likes : 0 };
    if (L.isInt(p.bs, 1, L.MAX_STROKES)) r.bs = p.bs;
    if (typeof p.mod === 'string' && L.MODS.hasOwnProperty(p.mod)) r.mod = p.mod;
    if (p.tire) r.tire = true;
    if (p.relais) r.relais = true;
    if (Array.isArray(p.base)) r.base = L.cleanDraw(p.base) || [];
    return r;
  }
  function nomFichier(nom) { return nom.normalize('NFD').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'carnet'; }
  function telechargeBlob(blob, nom) {
    var u = URL.createObjectURL(blob), lien = el('a');
    lien.href = u; lien.download = nom;
    document.body.appendChild(lien); lien.click(); lien.remove();
    setTimeout(function () { URL.revokeObjectURL(u); }, 5000);
  }

  /* ---------- accueil ---------- */
  function initAccueil() {
    var grid = $('avatars');
    BC.AVATARS.forEach(function (a, i) {
      var b = el('button', 'av-choix', a);
      b.setAttribute('role', 'option'); b.setAttribute('aria-label', 'Avatar ' + a);
      b.style.setProperty('--c', avColor(i));
      b.onclick = function () { prof.av = i; saveProf(); majAvatar(); Son.clic(); };
      grid.appendChild(b);
    });
    $('in-nom').value = prof.nom;
    $('in-nom').oninput = function () { prof.nom = this.value.slice(0, 16); saveProf(); };
    $('btn-avatar').onclick = function () { grid.classList.toggle('ouvert'); };
    $('btn-avatar-hasard').onclick = function () { prof.av = Math.floor(Math.random() * BC.AVATARS.length); saveProf(); majAvatar(); Son.pop(); };
    majAvatar();
    $('btn-creer').onclick = function () { if (nomOk()) creer(); };
    $('in-code').oninput = function () { this.value = this.value.toUpperCase().replace(/[^A-Z]/g, '').replace(/[IO]/g, '').slice(0, 5); };
    $('in-code').onkeydown = function (e) { if (e.key === 'Enter') $('btn-rejoindre').click(); };
    $('btn-rejoindre').onclick = function () {
      var c = $('in-code').value;
      if (!BC.Net.validCode(c)) { toast('Le code fait 5 lettres 😉', 'err'); $('in-code').focus(); return; }
      if (nomOk()) rejoindre(c);
    };
    $('btn-demo').onclick = function () { location.href = location.pathname + '?demo=1'; };
    $('btn-autre').onclick = function () { history.replaceState(null, '', location.pathname); $('bloc-rejoindre-lien').hidden = true; $('bloc-actions').hidden = false; };
  }
  function majAvatar() {
    $('btn-avatar').textContent = BC.AVATARS[prof.av];
    $('btn-avatar').style.setProperty('--c', avColor(prof.av));
    each($('avatars').children, function (b, i) { b.classList.toggle('choisi', i === prof.av); b.setAttribute('aria-selected', i === prof.av); });
  }
  function nomOk() {
    var n = L.cleanText(prof.nom, L.MAX_NAME);
    if (!n) { toast('Choisis un pseudo d\'abord 😉', 'err'); $('in-nom').focus(); $('in-nom').classList.add('secoue'); setTimeout(function () { $('in-nom').classList.remove('secoue'); }, 500); return false; }
    return true;
  }

  /* ---------- hôte ---------- */
  function creer(codeForce) {
    if (!BC.Net.dispo()) return message('📡', 'Réseau indisponible', 'La bibliothèque réseau n\'a pas pu se charger.');
    var code = codeForce || BC.Net.genCode();
    saveProf();
    show('connexion'); $('cnx-titre').textContent = 'On ouvre ta salle…'; $('cnx-texte').textContent = 'Réservation d\'un code tout neuf.';
    net = BC.Net.host(code, {
      onOpen: function () { demarrerHote(code); },
      onConn: function (id) { if (host) host.onConnect(id); },
      onData: function (id, d) { if (host) host.onData(id, d); },
      onClose: function (id) { if (host) host.onClose(id); },
      onError: function (t) {
        if (!host && t === 'unavailable-id' && !codeForce) { net.destroy(); return creer(); }
        if (!host) return message('📡', 'Impossible d\'ouvrir la salle', 'Le serveur de mise en relation ne répond pas (' + t + '). Vérifie ta connexion et réessaie.');
        if (t !== 'peer-unavailable') toast('Petit souci réseau (' + t + ')', 'err');
      }
    });
  }
  function demarrerHote(code) {
    S.role = 'hote'; S.code = code;
    host = L.createHost({
      code: code,
      send: function (id, str) {
        if (id === 'local') setTimeout(function () { recevoir(str); }, 0);
        else if (id[0] === 'b') { var b = bots[+id.slice(1)]; if (b && b.connected) setTimeout(function () { b.receive(str); }, 20 + Math.random() * 40); }
        else if (net) net.send(id, str);
      },
      close: function (id) {
        if (id[0] === 'b') { var b = bots[+id.slice(1)]; if (b) b.connected = false; }
        else if (net) net.close(id);
      }
    });
    host.onConnect('local');
    link = { send: function (o) { var s = JSON.stringify(o); setTimeout(function () { if (host) host.onData('local', s); }, 0); }, close: function () {} };
    send({ t: 'hello', nom: prof.nom || 'Toi', av: prof.av, jeton: jetonPour(code) });
    window.addEventListener('beforeunload', function (e) {
      if (S.fini || DEMO) return;
      if (S.phase !== 'lobby' || S.liste.length > 1) { e.preventDefault(); e.returnValue = ''; }
    });
    window.addEventListener('pagehide', function () { if (host && !DEMO) host.bye(); });
  }

  /* ---------- bots (démo locale, ou ajoutés par l'hôte dans une vraie salle) ---------- */
  var NOMS_BOTS = ['Gribouilla', 'Crayonator', 'Mme Pinceau', 'Gommette', 'Picasso Jr', 'Feutrine', 'Bob Fusain', 'Aquarelle', 'Taille-Mine', 'Mr Pastel', 'Craiepette', 'Stabilo', 'Biscotte', 'Zigzag', 'Pixelle'];
  function ajouterBot(rapide) {
    if (!host) return;
    var i = bots.length, id = 'b' + i;
    var b = BC.Bots.createBot({
      nom: NOMS_BOTS[i % NOMS_BOTS.length], av: ((i * 7 + 3) % BC.AVATARS.length === prof.av ? i * 7 + 4 : i * 7 + 3) % BC.AVATARS.length,
      send: function (o) { if (!b.connected) return; if (o.t === 'hello') o.bot = true; var s = JSON.stringify(o); setTimeout(function () { if (host) host.onData(id, s); }, 20 + Math.random() * 40); },
      setT: function (f, ms) { return setTimeout(f, ms); },
      delai: function (k) {
        if (ECRAN === 'attente' && k === 'draw') return 600000;
        if (rapide) return 60 + Math.random() * 300;
        var t = S.reglages.mode === 'eclair' ? 0.5 : 1;
        return t * (k === 'draw' ? 9000 + Math.random() * 20000 : 3500 + Math.random() * 9000);
      },
      reagit: true
    });
    bots[i] = b;
    host.onConnect(id);
    b.hello();
    return b;
  }
  function demo() {
    var n = Math.max(2, Math.min(15, +Q.get('joueurs') || 5));
    if (!prof.nom) prof.nom = 'Toi';
    var rapide = !!ECRAN;
    demarrerHote('DEMO');
    S.demo = true;
    for (var i = 0; i < n; i++) setTimeout(function () { ajouterBot(rapide); }, 150 + i * 120);
    if (ECRAN) setTimeout(scenario, 200 + n * 120 + 300);
  }
  // réactions spontanées des bots pendant la révélation
  setInterval(function () {
    if (S.phase !== 'reveal' || !host || !bots.length || Math.random() < 0.35) return;
    var k = Math.floor(Math.random() * bots.length);
    if (bots[k] && bots[k].connected) host.onData('b' + k, JSON.stringify({ t: 'react', e: Math.floor(Math.random() * BC.REACTIONS.length) }));
  }, 450);
  function scenario() {
    if (ECRAN === 'lobby') return;
    S.autoJusqua = { ecrire: 0, dessin: 1, decrire: 2, attente: 2, revele: 99, podium: 99 }[ECRAN];
    if (S.autoJusqua === undefined) S.autoJusqua = 0;
    var r = {};
    if (L.MODES[Q.get('mode')]) r.mode = Q.get('mode');
    if (Q.get('mots') === '1') r.mots = true;
    if (Q.get('depart') === '1') r.depart = true;
    if (Q.get('theme') && L.themeOk(Q.get('theme'))) r.theme = Q.get('theme');
    send({ t: 'settings', r: r });
    setTimeout(function () { send({ t: 'start' }); }, 50);
  }
  function autoContenu() {
    var k = S.task.kind;
    if (k === 'draw') { editor.load(BC.Bots.dessinPour(Math.random, S.task)); }
    else {
      var t;
      if (S.task.mode === 'emoji' && k === 'describe') t = BC.Bots.emojis(Math.random);
      else if (k === 'write') t = pick(L.phrasesFor(S.reglages));
      else if (S.task.mode === 'histoire') t = pick(BC.SUITES);
      else t = pick(BC.DEVINE);
      $('in-texte').value = t; majCompteur();
    }
  }

  /* ---------- invité ---------- */
  function rejoindre(code) {
    if (!BC.Net.dispo()) return message('📡', 'Réseau indisponible', 'La bibliothèque réseau n\'a pas pu se charger.');
    S.role = 'invite'; S.code = code; saveProf();
    show('connexion'); $('cnx-titre').textContent = 'Connexion à la salle ' + code + '…'; $('cnx-texte').textContent = 'On frappe à la porte.';
    connecter();
    setInterval(function () {
      if (S.role === 'invite' && link && S.vu && !S.fini && Date.now() - S.vu > 15000) { S.vu = 0; try { link.close(); } catch (e) { /* */ } link = null; perdu(); }
    }, 3000);
  }
  function connecter() {
    var n = net = BC.Net.join(S.code, {
      onOpen: function () {
        if (n !== net) return;
        link = { send: function (o) { n.send(JSON.stringify(o)); }, close: function () { n.close(); } };
        S.vu = Date.now(); S.tentatives = 0;
        send({ t: 'hello', nom: prof.nom, av: prof.av, jeton: jetonPour(S.code) });
      },
      onData: function (d) { if (n === net) recevoir(d); },
      onClose: function () { if (n === net) { link = null; perdu(); } },
      onError: function (t) {
        if (n !== net || S.fini) return;
        if (t === 'peer-unavailable') {
          if (S.dejaConnecte) return hotePart();
          return message('🔍', 'Salle introuvable', 'Aucune salle « ' + S.code + ' » en ce moment. Vérifie le code… ou l\'hôte l\'a peut-être fermée.');
        }
        if (S.dejaConnecte) return perdu();
        if (S.tentatives++ < 1) return setTimeout(connecter, 1500);
        message('📡', 'Connexion impossible', 'Le réseau bloque peut-être les connexions directes entre appareils (Wi-Fi d\'école, certains réseaux mobiles…). Essayez un autre réseau, ou le partage de connexion d\'un téléphone.');
      }
    });
  }
  function perdu() {
    if (S.fini) return;
    if (S.byeRecu) return hotePart();
    if (S.tentatives++ >= 4) return hotePart();
    toast('Connexion perdue… on retente 🔄', 'err');
    setTimeout(connecter, 1200 * S.tentatives);
  }
  function hotePart() {
    S.fini = true;
    message('😢', 'L\'hôte a quitté la partie', 'Sans l\'hôte, la salle s\'est évaporée. Créez-en une nouvelle pour continuer à gribouiller !');
  }
  function message(emoji, titre, texte) {
    S.fini = true;
    $('msg-emoji').textContent = emoji; $('msg-titre').textContent = titre; $('msg-texte').textContent = texte;
    show('message'); Son.oups();
    if (editor) { editor.destroy(); editor = null; }
  }
  $('msg-btn').onclick = function () { location.href = location.pathname; };
  $('cnx-annuler').onclick = function () { location.href = location.pathname; };

  /* ---------- réception des messages de l'hôte ---------- */
  function recevoir(str) {
    var m;
    if (typeof str !== 'string' || str.length > 2000000) return;
    try { m = JSON.parse(str); } catch (e) { return; }
    if (!m || typeof m.t !== 'string') return;
    S.vu = Date.now();
    switch (m.t) {
      case 'ping': send({ t: 'pong' }); break;
      case 'welcome':
        S.me = String(m.id); S.hote = !!m.hote; S.dejaConnecte = true;
        if (typeof m.jeton === 'string') { try { sessionStorage.setItem('bac-jeton-' + S.code, m.jeton); } catch (e) { /* */ } }
        $('chip-salle').hidden = false; $('chip-salle').textContent = S.demo ? '🤖 Démo' : 'Salle ' + S.code;
        if (S.role === 'invite' && !DEMO) history.replaceState(null, '', location.pathname + '?salle=' + S.code);
        if (m.spec) toast('La partie a déjà commencé : tu la regardes en spectateur 👀');
        break;
      case 'etat': onEtat(m); break;
      case 'task': onTask(m); break;
      case 'prog':
        S.prog = { fait: Array.isArray(m.fait) ? m.fait : [], absents: Array.isArray(m.absents) ? m.absents : [] };
        renderProg(); break;
      case 'collect':
        if (S.task && S.task.step === m.step) { S.task.ramasse = true; if (!S.envoye) envoyer(true); $('btn-modifier').hidden = true; }
        break;
      case 'rvdebut': onRvDebut(m); break;
      case 'rv': onRv(m); break;
      case 'rvsync':
        if (L.isInt(m.a, 0, 99) && Array.isArray(m.pages)) S.pages[m.a] = m.pages.slice(0, 64).map(cleanPage);
        break;
      case 'likes':
        if (L.isInt(m.a, 0, 99) && L.isInt(m.p, 0, 99) && L.isInt(m.n, 0, 99)) { S.likes[m.a + '.' + m.p] = m.n; majLike(m.a, m.p); }
        break;
      case 'react': if (L.isInt(m.e, 0, BC.REACTIONS.length - 1)) voler(m.e, joueur(m.id)); break;
      case 'chat': ajoutChat(m, true); break;
      case 'chathist': if (Array.isArray(m.l)) { S.chat = []; m.l.slice(-30).forEach(function (x) { ajoutChat(x, false); }); } break;
      case 'fin': onFin(m); break;
      case 'kicked': S.fini = true; try { sessionStorage.removeItem('bac-jeton-' + S.code); } catch (e) { /* */ } message('🚫', 'Tu as été exclu·e', 'L\'hôte t\'a retiré·e de la salle.'); break;
      case 'bye': S.byeRecu = true; if (S.role === 'invite') hotePart(); break;
      case 'err': onErr(m.code); break;
    }
  }
  function onErr(code) {
    var E = {
      encours: ['🎬', 'La partie a déjà commencé', 'Et il n\'y a plus de place en tribune. Attends la prochaine manche !'],
      pleine: ['🚪', 'Salle pleine', 'Il n\'y a plus de place dans cette salle. Demande à l\'hôte d\'augmenter le nombre de joueurs max.'],
      banni: ['🚫', 'Accès refusé', 'L\'hôte t\'a retiré·e de cette salle.'],
      remplace: ['👯', 'Connecté·e ailleurs', 'Ta place a été reprise depuis un autre onglet ou appareil.']
    };
    if (code === 'pasassez') { toast('Il faut au moins 3 joueurs pour lancer ! 👥', 'err'); return; }
    var e = E[code]; if (e) message(e[0], e[1], e[2]);
  }
  function onEtat(m) {
    var avant = S.liste.length;
    S.liste = (Array.isArray(m.liste) ? m.liste : []).slice(0, 40).map(function (j) {
      return { id: String(j.id), nom: L.cleanName(j.nom), av: L.isInt(j.av, 0, BC.AVATARS.length - 1) ? j.av : 0, on: !!j.on, hote: !!j.hote, out: !!j.out, spec: !!j.spec, bot: !!j.bot };
    });
    S.reglages = L.cleanSettings(L.DEFAULTS, m.reglages);
    S.phase = m.phase;
    if (m.phase === 'lobby') {
      if (S.ecran !== 'lobby') entrerLobby();
      else if (S.liste.length > avant) { Son.joueur(); }
      renderLobby();
    } else {
      if (m.phase === 'play' && moi().spec) montrerSpectateur();
      renderProg();
    }
  }

  /* ---------- discussion ---------- */
  function ajoutChat(m, frais) {
    if (!m || typeof m !== 'object') return;
    var x = { id: String(m.id || ''), nom: L.cleanName(m.nom), av: L.isInt(m.av, 0, BC.AVATARS.length - 1) ? m.av : 0, txt: L.cleanText(m.txt, L.MAX_CHAT, !S.reglages.filtre) };
    if (!x.txt) return;
    S.chat.push(x); if (S.chat.length > 40) S.chat.shift();
    renderChat();
    if (frais && x.id !== S.me && (S.ecran === 'lobby' || S.ecran === 'podium')) Son.joueur();
  }
  function renderChat() {
    ['chat-lobby', 'chat-podium'].forEach(function (id) {
      var ul = $(id); ul.textContent = '';
      if (!S.chat.length) { ul.appendChild(el('li', 'chat-vide', 'Personne n\'a encore rien dit… lance-toi !')); return; }
      S.chat.forEach(function (x) {
        var li = el('li', x.id === S.me ? 'moi' : '');
        li.appendChild(avatarEl(x.av));
        var d = el('div'); d.appendChild(el('b', '', x.id === S.me ? 'Toi' : x.nom)); d.appendChild(el('span', '', x.txt));
        li.appendChild(d); ul.appendChild(li);
      });
      ul.scrollTop = ul.scrollHeight;
    });
  }
  each('form[data-chat]', function (f) {
    f.onsubmit = function (e) {
      e.preventDefault();
      var inp = f.querySelector('input'), v = inp.value.trim();
      if (!v) return;
      send({ t: 'chat', txt: v.slice(0, L.MAX_CHAT) }); inp.value = ''; Son.clic();
    };
  });

  /* ---------- salon ---------- */
  function entrerLobby() {
    S.task = null; S.pages = {}; S.likes = {}; S.mesLikes = {}; S.fin = null; S.brouillons = {}; S.cur = { a: -1, p: -1 };
    stopReplays(); fermerRevoir();
    if (editor) { editor.destroy(); editor = null; }
    show('lobby');
    $('lobby-code').textContent = S.demo ? 'DÉMO' : S.code;
    $('btn-copier').hidden = $('btn-qr').hidden = !!S.demo;
    $('btn-partager').hidden = !!S.demo || !navigator.share;
    renderChat();
    Son.etape();
  }
  var CATS = [['base', 'Les classiques'], ['defi', 'Défis de dessin'], ['chaos', 'Le grand n\'importe quoi']];
  function initLobby() {
    var t = $('r-tours'); t.appendChild(new Option('Auto (= nb de joueurs)', 0));
    for (var i = 3; i <= L.MAX_PLAYERS; i++) t.appendChild(new Option(i + ' étapes', i));
    L.T_WRITE.forEach(function (s) { $('r-twrite').appendChild(new Option(fmtT(s), s)); });
    L.T_DRAW.forEach(function (s) { $('r-tdraw').appendChild(new Option(fmtT(s), s)); });
    for (i = L.MIN_PLAYERS; i <= L.MAX_PLAYERS; i++) $('r-max').appendChild(new Option(i + ' joueurs', i));
    BC.THEME_ORDRE.forEach(function (k) {
      var nom = BC.THEME_NOMS[k] || (BC.THEMES[k].emoji + ' ' + BC.THEMES[k].nom);
      $('r-theme').appendChild(new Option(nom, k));
    });
    L.T_AUTO.forEach(function (s) { $('r-auto').appendChild(new Option(s ? '⏩ Auto, ' + s + ' s par page' : '👆 L\'hôte tourne les pages', s)); });
    // modes, par catégorie
    var box = $('modes');
    CATS.forEach(function (c) {
      box.appendChild(el('h3', 'modes-cat', c[1]));
      var g = el('div', 'modes-grille' + (c[0] === 'chaos' ? ' seul' : ''));
      Object.keys(L.MODES).forEach(function (k) {
        var md = L.MODES[k]; if (md.cat !== c[0]) return;
        var b = el('button', 'mode'); b.setAttribute('data-mode', k); b.setAttribute('role', 'radio');
        b.appendChild(el('span', 'me', md.emoji)); b.appendChild(el('b', '', md.nom)); b.appendChild(el('small', '', md.desc));
        b.onclick = function () { if (S.hote) { send({ t: 'settings', r: { mode: k } }); Son.clic(); } };
        g.appendChild(b);
      });
      box.appendChild(g);
    });
    L.CHAOS_MODS.forEach(function (k) {
      var b = el('button', 'puce', L.MODS[k].emoji + ' ' + L.MODS[k].nom); b.setAttribute('data-mod', k); b.title = L.MODS[k].desc;
      b.onclick = function () {
        if (!S.hote) return;
        var l = S.reglages.chaos.slice(), i = l.indexOf(k);
        if (i >= 0) { if (l.length <= 1) { toast('Il faut garder au moins un défi 😉'); return; } l.splice(i, 1); } else l.push(k);
        send({ t: 'settings', r: { chaos: l } }); Son.clic();
      };
      $('chaos-puces').appendChild(b);
    });
    function envoieReglages() {
      send({ t: 'settings', r: { tours: +$('r-tours').value, tWrite: +$('r-twrite').value, tDraw: +$('r-tdraw').value, max: +$('r-max').value, mots: $('r-mots').checked,
        theme: $('r-theme').value, auto: +$('r-auto').value, depart: $('r-depart').checked, filtre: $('r-filtre').checked } });
      Son.clic();
    }
    ['r-tours', 'r-twrite', 'r-tdraw', 'r-max', 'r-mots', 'r-theme', 'r-auto', 'r-depart', 'r-filtre'].forEach(function (id) { $(id).onchange = envoieReglages; });
    $('r-perso').oninput = function () { this.dataset.modif = '1'; majPersoCompte(); };
    $('btn-perso').onclick = function () {
      var l = $('r-perso').value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
      if (!l.length) { toast('Écris au moins une phrase 😉', 'err'); return; }
      send({ t: 'settings', r: { perso: l, theme: 'perso' } });
      $('r-perso').dataset.modif = '';
      toast('Liste enregistrée : ' + Math.min(l.length, L.MAX_PERSO) + ' phrase' + (l.length > 1 ? 's' : '') + ' 📝');
    };
    $('btn-lancer').onclick = function () { send({ t: 'start' }); };
    $('btn-bot').onclick = function () {
      var nb = S.liste.filter(function (j) { return !j.spec; }).length;
      if (nb >= S.reglages.max) { toast('La salle est pleine 🚪', 'err'); return; }
      ajouterBot(false); Son.pop();
    };
    $('btn-spec').onclick = function () { send({ t: 'profil', spec: !moi().spec }); Son.clic(); };
    $('btn-copier').onclick = function () {
      var u = lienSalle();
      if (navigator.clipboard) navigator.clipboard.writeText(u).then(function () { toast('Lien copié ! Envoie-le à tes potes 📋'); }, function () { window.prompt('Copie ce lien :', u); });
      else window.prompt('Copie ce lien :', u);
    };
    $('btn-partager').onclick = function () { navigator.share({ title: 'Bouche-à-Crayon', text: 'Viens gribouiller avec moi ! Salle ' + S.code, url: lienSalle() }).catch(function () {}); };
    $('btn-qr').onclick = function () {
      var b = $('qr-boite'); b.hidden = !b.hidden;
      if (!b.hidden) BC.drawQR($('qr'), lienSalle(), 6);
    };
    $('btn-quitter-lobby').onclick = quitter;
  }
  function majPersoCompte() {
    var n = S.hote ? $('r-perso').value.split('\n').filter(function (x) { return x.trim(); }).length : S.reglages.perso.length;
    $('perso-compte').textContent = n + ' phrase' + (n > 1 ? 's' : '') + (S.hote && $('r-perso').dataset.modif ? ' (pas encore enregistrée' + (n > 1 ? 's' : '') + ')' : '');
  }
  function quitter() {
    if (S.role === 'hote' && !S.demo && S.liste.length > 1 && !window.confirm('Fermer la salle pour tout le monde ?')) return;
    S.fini = true;
    if (host) host.bye();
    try { sessionStorage.removeItem('bac-jeton-' + S.code); } catch (e) { /* */ }
    setTimeout(function () { try { if (link) link.close(); if (net && net.destroy) net.destroy(); } catch (e) { /* */ } location.href = location.pathname; }, 150);
  }
  function renderLobby() {
    var ul = $('lobby-joueurs'); ul.textContent = '';
    S.liste.forEach(function (j) {
      var li = el('li', 'joueur' + (j.on ? '' : ' absent') + (j.id === S.me ? ' moi' : '') + (j.spec ? ' spec' : ''));
      li.appendChild(avatarEl(j.av));
      var n = el('span', 'nom', j.nom); li.appendChild(n);
      if (j.hote) li.appendChild(el('span', 'badge', '👑 hôte'));
      if (j.bot) { var bb = el('span', 'badge bot', '🤖'); bb.title = 'Bot'; li.appendChild(bb); }
      if (j.spec) { var bsp = el('span', 'badge spec', '👀'); bsp.title = 'Regarde seulement'; li.appendChild(bsp); }
      if (j.id === S.me) li.appendChild(el('span', 'badge toi', 'toi'));
      if (S.hote && j.id !== S.me) {
        var k = el('button', 'kick', '✖'); k.title = 'Exclure ' + j.nom; k.setAttribute('aria-label', 'Exclure ' + j.nom);
        k.onclick = function () { if (j.bot || window.confirm('Exclure ' + j.nom + ' de la salle ?')) send({ t: 'kick', id: j.id }); };
        li.appendChild(k);
      }
      ul.appendChild(li);
    });
    var r = S.reglages, joueurs = S.liste.filter(function (j) { return !j.spec; }), nb = joueurs.length, ns = S.liste.length - nb;
    $('lobby-compte').textContent = nb + '/' + r.max;
    $('lobby-min').textContent = (nb < L.MIN_PLAYERS ? 'Encore ' + (L.MIN_PLAYERS - nb) + ' joueur' + (L.MIN_PLAYERS - nb > 1 ? 's' : '') + ' minimum…' : 'Prêts à gribouiller !') + (ns ? ' · ' + ns + ' spectateur' + (ns > 1 ? 's' : '') : '');
    $('btn-bot').hidden = !S.hote;
    $('btn-bot').disabled = nb >= r.max;
    $('btn-spec').textContent = moi().spec ? '🎮 Finalement, je joue !' : '👀 Je regarde seulement';
    $('btn-spec').classList.toggle('actif', !!moi().spec);
    each('.mode', function (b) {
      var on = b.getAttribute('data-mode') === r.mode;
      b.classList.toggle('choisi', on); b.setAttribute('aria-checked', on); b.disabled = !S.hote && !on;
    });
    var md = L.MODES[r.mode];
    $('mode-detail').textContent = md.emoji + ' ' + md.nom + ' — ' + md.desc;
    $('chaos-pool').hidden = r.mode !== 'chaos';
    each('#chaos-puces .puce', function (b) { b.classList.toggle('on', r.chaos.indexOf(b.getAttribute('data-mod')) >= 0); b.disabled = !S.hote; });
    $('r-tours').value = r.tours; $('r-tdraw').value = r.tDraw; $('r-max').value = r.max; $('r-mots').checked = r.mots;
    $('r-theme').value = r.theme; $('r-auto').value = r.auto; $('r-depart').checked = r.depart; $('r-filtre').checked = r.filtre;
    var eclair = r.mode === 'eclair';
    ['r-tours', 'r-twrite', 'r-tdraw', 'r-max', 'r-mots', 'r-theme', 'r-auto', 'r-depart', 'r-filtre'].forEach(function (id) {
      $(id).disabled = !S.hote || (eclair && (id === 'r-twrite' || id === 'r-tdraw')) || (id === 'r-mots' && r.depart);
    });
    if (eclair) { $('r-twrite').value = 0; $('r-tdraw').value = 0; $('r-twrite').options[0].text = '⚡ 20 s'; $('r-tdraw').options[0].text = '⚡ 40 s'; }
    else { $('r-twrite').options[0].text = fmtT(0); $('r-tdraw').options[0].text = fmtT(0); $('r-twrite').value = r.tWrite; $('r-tdraw').value = r.tDraw; }
    // phrases perso
    $('perso-bloc').hidden = r.theme !== 'perso';
    var ta = $('r-perso');
    ta.readOnly = !S.hote; $('btn-perso').hidden = !S.hote;
    if (document.activeElement !== ta && !ta.dataset.modif) ta.value = r.perso.join('\n');
    majPersoCompte();
    if (r.theme === 'perso' && !r.perso.length) $('perso-compte').textContent += S.hote ? ' — écris tes phrases puis enregistre !' : ' — l\'hôte prépare sa liste…';
    $('reglages-qui').textContent = S.hote ? '(c\'est toi qui choisis)' : '(choisis par l\'hôte)';
    $('btn-lancer').hidden = !S.hote; $('attente-hote').hidden = S.hote;
    $('btn-lancer').disabled = nb < L.MIN_PLAYERS;
    $('btn-lancer').textContent = nb < L.MIN_PLAYERS ? 'Il faut au moins 3 joueurs 👥' : 'C\'est parti ! ' + md.emoji;
  }

  /* ---------- HUD : étape, chrono, progression ---------- */
  function renderProg() {
    var box = $('hud-prog'); box.textContent = '';
    var qf = $('qui-fini'); qf.textContent = '';
    S.liste.forEach(function (j) {
      if (j.out || j.spec) return;
      var fait = S.prog.fait.indexOf(j.id) >= 0, abs = S.prog.absents.indexOf(j.id) >= 0;
      var a = avatarEl(j.av, (fait ? 'fait' : '') + (abs ? ' absent' : '')); a.title = j.nom + (fait ? ' a fini' : abs ? ' (déconnecté·e)' : ' réfléchit…');
      box.appendChild(a);
      var li = el('li', fait ? 'fait' : (abs ? 'absent' : ''));
      li.appendChild(avatarEl(j.av)); li.appendChild(el('span', 'nom', j.nom)); li.appendChild(el('span', 'etat', fait ? '✅' : abs ? '💤' : '✏️'));
      qf.appendChild(li);
    });
  }
  var dernierTic = -1;
  setInterval(function () {
    if (!S.task || !(S.ecran === 'ecrire' || S.ecran === 'dessin' || S.ecran === 'attente')) return;
    var c = $('chrono');
    if (!S.deadline) { $('chrono-txt').textContent = '∞'; $('chrono-barre').style.transform = 'scaleX(1)'; c.classList.remove('urgent'); return; }
    var rest = Math.max(0, S.deadline - Date.now()), s = Math.ceil(rest / 1000);
    $('chrono-txt').textContent = Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2);
    $('chrono-barre').style.transform = 'scaleX(' + (S.total ? rest / S.total : 0).toFixed(3) + ')';
    var urgent = s <= 10 && !S.envoye;
    c.classList.toggle('urgent', urgent);
    if (urgent && s !== dernierTic && s > 0) { dernierTic = s; Son.tic(); if (s <= 3) Son.vibre(40); }
    if (rest <= 0 && !S.envoye) envoyer(true);
  }, 200);

  /* ---------- annonce d'un défi ---------- */
  var annonceT = null;
  function annonce(mod) {
    var m = L.MODS[mod]; if (!m) return;
    $('annonce-emoji').textContent = m.emoji; $('annonce-nom').textContent = m.nom; $('annonce-desc').textContent = m.desc;
    var a = $('annonce'); a.hidden = false; a.classList.remove('sort'); void a.offsetWidth;
    clearTimeout(annonceT);
    annonceT = setTimeout(function () { a.classList.add('sort'); annonceT = setTimeout(function () { a.hidden = true; }, 350); }, ECRAN ? 400 : 2300);
    Son.fanfare();
  }
  $('annonce').onclick = function () { clearTimeout(annonceT); $('annonce').hidden = true; };

  /* ---------- étapes de jeu ---------- */
  function onTask(m) {
    if (!L.isInt(m.step, 0, 99) || !L.isInt(m.steps, 1, 99)) return;
    var memeEtape = S.task && S.task.step === m.step;
    S.task = { step: m.step, steps: m.steps, kind: ['write', 'draw', 'describe'].indexOf(m.kind) >= 0 ? m.kind : 'write', mode: L.MODES[m.mode] ? m.mode : 'classique', ramasse: !!m.ramasse,
      mots: Array.isArray(m.mots) ? m.mots.slice(0, 2).map(function (w) { return L.cleanText(w, 30); }) : null,
      prompt: m.prompt ? cleanPage(m.prompt) : null,
      mod: typeof m.mod === 'string' && L.MODS.hasOwnProperty(m.mod) ? m.mod : null,
      couleurs: Array.isArray(m.couleurs) ? m.couleurs.filter(L.isColor).slice(0, 6) : null };
    if (m.prompt && m.prompt.sautee) S.task.prompt.sautee = true;
    S.deadline = m.reste ? Date.now() + Math.min(m.reste, 3600000) : 0;
    S.total = m.total || 0; dernierTic = -1;
    S.envoye = !!m.fait;
    $('hud-etape').textContent = 'Étape ' + (m.step + 1) + '/' + m.steps;
    var md = L.MODES[S.task.mode], txt = md && S.task.mode !== 'classique' ? md.emoji + ' ' + md.nom : '';
    if (S.task.mod && (!md || md.mod !== S.task.mod)) txt += (txt ? ' · ' : '') + L.MODS[S.task.mod].emoji + ' ' + L.MODS[S.task.mod].nom;
    $('hud-mode').textContent = txt;
    if (S.envoye) { montrerAttente(); renderProg(); return; }
    if (!memeEtape) { Son.etape(); Son.vibre([30, 40, 30]); }
    if (S.task.kind === 'draw') preparerDessin(memeEtape); else preparerTexte();
    if (!memeEtape && S.task.kind === 'draw' && S.task.mod) annonce(S.task.mod);
    renderProg();
    if (S.task.step < S.autoJusqua) { var st = S.task.step; setTimeout(function () { if (S.task && S.task.step === st && !S.envoye) { autoContenu(); envoyer(false); } }, 120); }
  }

  var EMOJI_MODE = false;
  function initClavier() {
    var k = $('clavier-emoji');
    BC.EMOJI_CLAVIER.forEach(function (e) {
      var b = el('button', 'touche', e); b.type = 'button'; b.setAttribute('aria-label', e);
      b.onclick = function () {
        var ta = $('in-texte');
        if (Array.from(ta.value).length >= L.MAX_TEXT - 2) return;
        ta.value += e; majCompteur(); Son.clic();
      };
      k.appendChild(b);
    });
    var eff = el('button', 'touche efface', '⌫'); eff.type = 'button'; eff.setAttribute('aria-label', 'Effacer');
    eff.onclick = function () { var a = Array.from($('in-texte').value); a.pop(); while (a.length && /[‍️]/.test(a[a.length - 1])) a.pop(); $('in-texte').value = a.join(''); majCompteur(); };
    k.appendChild(eff);
  }
  function preparerTexte() {
    var t = S.task, p = t.prompt, mode = t.mode;
    show('ecrire');
    $('mots').hidden = true; $('decrire-cadre').hidden = true; $('texte-prec').hidden = true;
    $('btn-inspire').hidden = t.kind !== 'write';
    EMOJI_MODE = mode === 'emoji' && t.kind === 'describe';
    $('clavier-emoji').hidden = !EMOJI_MODE;
    $('in-texte').classList.toggle('emoji', EMOJI_MODE);
    stopApercuTexte();
    if (t.kind === 'write') {
      $('ecrire-titre').textContent = mode === 'histoire' ? 'Écris le début d\'une histoire 📜' : 'Écris une phrase de départ bien absurde ✍️';
      $('ecrire-sous').textContent = mode === 'histoire' ? 'Les autres vont l\'illustrer et écrire la suite…' : mode === 'relais' ? 'Tout le monde va dessiner dessus, chacun son tour !' : 'Elle va passer de main en main… et se transformer.';
      $('in-texte').placeholder = mode === 'histoire' ? 'Il était une fois un hamster qui…' : 'Un hamster qui pilote un avion en papier…';
      if (t.mots) {
        var b = $('mots'); b.textContent = ''; b.hidden = false;
        b.appendChild(el('span', 'petit', 'Mots imposés :'));
        t.mots.forEach(function (w) { b.appendChild(el('b', 'mot', w)); });
      }
    } else if (p && p.k === 'draw') {
      if (EMOJI_MODE) {
        $('ecrire-titre').textContent = 'Traduis ce dessin… en emojis 😎';
        $('ecrire-sous').textContent = 'Que des emojis, aucun mot ! Utilise le clavier ci-dessous.';
        $('in-texte').placeholder = '🐷🚀🌙';
      } else if (mode === 'histoire') {
        $('ecrire-titre').textContent = 'Et ensuite ? 📜';
        $('ecrire-sous').textContent = 'Écris la SUITE de l\'histoire en t\'inspirant de ce dessin.';
        $('in-texte').placeholder = 'Et soudain…';
      } else if (mode === 'relais') {
        $('ecrire-titre').textContent = 'Le dessin est terminé ! 🧩';
        $('ecrire-sous').textContent = 'Plusieurs artistes y ont mis la main. Qu\'est-ce que c\'est censé être ?';
        $('in-texte').placeholder = 'Je pense que c\'est…';
      } else {
        $('ecrire-titre').textContent = 'Mais… qu\'est-ce que c\'est ?! 🧐';
        $('ecrire-sous').textContent = p.sautee ? 'Une page s\'est perdue en route, mais voilà le dernier dessin. Décris-le !' : 'Décris ce chef-d\'œuvre en une phrase.';
        $('in-texte').placeholder = 'Je pense que c\'est…';
      }
      $('decrire-cadre').hidden = false;
      apercuTexte = D.replay($('decrire-canvas'), p.draw, { duree: 1200, base: p.bs });
    } else {
      $('ecrire-titre').textContent = 'Le dessin s\'est perdu en route 🙈';
      $('ecrire-sous').textContent = EMOJI_MODE ? 'Traduis cette phrase en emojis :' : mode === 'histoire' ? 'Écris la suite de cette histoire :' : 'Reformule cette phrase à ta sauce :';
      $('texte-prec').hidden = false; $('texte-prec').textContent = '« ' + (p ? p.text : '…') + ' »';
      $('in-texte').placeholder = EMOJI_MODE ? '🐷🚀🌙' : 'Ta version…';
    }
    $('in-texte').value = S.brouillons[t.step] || '';
    majCompteur();
    if (!matchMedia('(pointer: coarse)').matches && !S.demo) setTimeout(function () { $('in-texte').focus(); }, 50);
  }
  var apercuTexte = null;
  function stopApercuTexte() { if (apercuTexte && apercuTexte.cancel) apercuTexte.cancel(); apercuTexte = null; }
  function majCompteur() {
    var ta = $('in-texte'), v = ta.value;
    if (EMOJI_MODE) { var f = L.emojiFiltre(v); if (f !== v) { ta.value = v = f; } }
    $('compteur').textContent = Array.from(v).length + '/' + L.MAX_TEXT;
    $('btn-fini-texte').disabled = EMOJI_MODE ? !L.emojiSeul(v) : !v.trim();
    if (S.task) S.brouillons[S.task.step] = v;
  }
  $('in-texte').oninput = majCompteur;
  $('in-texte').onkeydown = function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); envoyer(false); } };
  $('btn-inspire').onclick = function () {
    var cur = $('in-texte').value, s, l = L.phrasesFor(S.reglages);
    do { s = pick(l); } while (s === cur && l.length > 1);
    $('in-texte').value = s; majCompteur(); Son.pop();
  };
  $('btn-fini-texte').onclick = function () { envoyer(false); };

  /* ----- dessin ----- */
  var GROUPES = [
    ['pinceau', 'Pinceaux'], ['forme', 'Formes'], ['tampon', 'Tampons'], ['seau', 'Pot de peinture', 2], ['gomme', 'Gomme', 1], ['pipette', 'Pipette (prendre une couleur)', -1], ['sym', 'Symétrie']
  ];
  var PINCEAUX = [[0, '✏️', 'Crayon'], [8, '🖍️', 'Marqueur'], [9, '✨', 'Néon'], [7, '💨', 'Bombe'], [14, '🖋️', 'Plume']];
  var FORMES = [[3, '╱', 'Ligne'], [4, '▭', 'Rectangle'], [5, '◯', 'Ellipse'], [10, '■', 'Rectangle plein'], [11, '●', 'Ellipse pleine']];
  var ICONES = { seau: '🪣', gomme: '🧽', pipette: '💧' };
  var SYM = ['🦋', 'Symétrie : non', 'Symétrie miroir', 'Symétrie kaléidoscope ×4'];
  function groupeDe(t) {
    if (t === 2) return 'seau'; if (t === 1) return 'gomme'; if (t === -1) return 'pipette'; if (t === 12) return 'tampon';
    if (L.FORMES[t]) return 'forme'; return 'pinceau';
  }
  function choisirOutil(t) { if (!editor) return; editor.tool = t; editor.contraintes(); outil.groupe = groupeDe(editor.tool); if (L.FORMES[t]) outil.forme = t; else if (L.LIBRE[t] && t !== 1) outil.pinceau = t; majOutils(); Son.clic(); }
  function initOutils() {
    GROUPES.forEach(function (g) {
      var b = el('button', 'outil', ICONES[g[0]] || ''); b.title = g[1]; b.setAttribute('aria-label', g[1]); b.setAttribute('data-g', g[0]);
      b.onclick = function () {
        if (!editor) return;
        if (g[0] === 'sym') {
          if (editor.mod === 'miroir') { toast('Défi Miroir : la symétrie reste activée 🦋'); return; }
          editor.sym = (editor.sym + 1) % 3; majOutils(); Son.clic();
          toast(SYM[editor.sym + 1] + (editor.sym ? ' ✨' : '')); return;
        }
        if (g[0] === 'pinceau') return choisirOutil(outil.pinceau);
        if (g[0] === 'forme') return choisirOutil(outil.forme);
        if (g[0] === 'tampon') return choisirOutil(12);
        choisirOutil(g[2]);
      };
      $('outils').appendChild(b);
    });
    L.SIZES.forEach(function (z, i) {
      var b = el('button', 'taille'); b.title = 'Épaisseur ' + (i + 1); b.setAttribute('aria-label', 'Épaisseur ' + (i + 1));
      var d = el('i'); var px = Math.max(4, Math.round(Math.sqrt(z / 72) * 28)); d.style.width = d.style.height = px + 'px'; b.appendChild(d);
      b.onclick = function () { if (editor) { editor.size = i; editor.contraintes(); if (editor.tool === 2 || editor.tool === -1) choisirOutil(outil.pinceau); else { majOutils(); Son.clic(); } } };
      $('tailles').appendChild(b);
    });
    BC.PALETTES.forEach(function (p, i) { $('sel-palette').appendChild(new Option(p.emoji + ' ' + p.nom, i)); });
    $('sel-palette').value = outil.palette;
    $('sel-palette').onchange = function () { outil.palette = +this.value; try { localStorage.setItem('bac-outils', JSON.stringify({ palette: outil.palette })); } catch (e) { /* */ } majPalette(); Son.clic(); };
    $('in-couleur').oninput = function () { if (editor) { editor.color = L.codeCouleur(this.value); if (editor.tool === 1 || editor.tool === -1) editor.tool = outil.pinceau; majOutils(); } };
    $('btn-undo').onclick = function () { if (editor && editor.undo()) Son.clic(); };
    $('btn-redo').onclick = function () { if (editor && editor.redo()) Son.clic(); };
    $('btn-clear').onclick = function () {
      if (!editor || editor.empty()) return;
      if (S.task && S.task.prompt && S.task.prompt.relais) { if (!window.confirm('Effacer tout ce que TU as ajouté ? (le dessin des autres reste)')) return; while (editor.undo()) { /* */ } Son.oups(); return; }
      editor.clear(); Son.oups();
    };
    $('btn-fini-dessin').onclick = function () { envoyer(false); };
    $('btn-image').onclick = function () {
      if (!editor) return;
      if (editor.imageVide()) { toast('Dessine quelque chose sur cette image d\'abord 😉'); return; }
      if (editor.nouvelleImage()) { Son.page(); toast('Image ' + editor.image() + '/' + L.MAX_IMAGES + ' : l\'image d\'avant apparaît en transparence 👻'); }
      else toast('4 images maximum 🎞️');
    };
    $('btn-apercu').onclick = function () {
      if (!editor || editor.image() < 2) { toast('Ajoute au moins 2 images pour voir l\'animation 🎞️'); return; }
      var c = $('canvas'), ed = editor, a = D.anime(c, ed.data(), { ms: 350 });
      c.style.pointerEvents = 'none';
      setTimeout(function () { a.stop(); c.style.pointerEvents = ''; if (editor === ed) ed.redraw(); }, 350 * ed.image() * 2 + 50);
    };
    document.addEventListener('keydown', function (e) {
      if (S.ecran !== 'dessin' || !editor || !(e.ctrlKey || e.metaKey)) return;
      if (e.key === 'z' || e.key === 'Z') { e.preventDefault(); if (e.shiftKey) editor.redo(); else editor.undo(); }
      if (e.key === 'y' || e.key === 'Y') { e.preventDefault(); editor.redo(); }
    });
  }
  function couleursPalette() {
    if (editor && editor.mod === 'palette' && editor.couleurs) return editor.couleurs;
    var p = BC.PALETTES[outil.palette];
    if (!p || !p.c) return L.PALETTE.map(function (x, i) { return i; });
    return p.c.map(L.codeCouleur);
  }
  function majPalette() {
    var box = $('palette'); box.textContent = '';
    var cs = couleursPalette(), impose = editor && editor.mod === 'palette';
    box.classList.toggle('imposee', !!impose);
    cs.forEach(function (c) {
      var b = el('button', 'couleur'); b.style.background = L.hex(c); b.setAttribute('data-c', c);
      b.title = 'Couleur'; b.setAttribute('aria-label', 'Couleur ' + L.hex(c));
      b.onclick = function () { if (editor) { editor.color = c; if (editor.tool === 1 || editor.tool === -1) editor.tool = editor.mod === 'formes' ? outil.forme : outil.pinceau; editor.contraintes(); majOutils(); Son.clic(); } };
      box.appendChild(b);
    });
    $('sel-palette').hidden = !!impose; $('couleur-libre').hidden = !!impose;
    majOutils();
  }
  function majSousOutils() {
    var box = $('sous-outils'), g = outil.groupe, mod = editor && editor.mod;
    if (box.getAttribute('data-g') !== g || box.getAttribute('data-mod') !== String(mod)) {
      box.textContent = ''; box.setAttribute('data-g', g); box.setAttribute('data-mod', String(mod));
      box.className = 'sous-outils g-' + g;
      var l = g === 'pinceau' ? PINCEAUX : g === 'forme' ? FORMES : null;
      if (l) l.forEach(function (o) {
        var b = el('button', 'sous', o[1]); b.title = o[2]; b.setAttribute('aria-label', o[2]); b.setAttribute('data-t', o[0]);
        b.appendChild(el('small', '', o[2]));
        b.onclick = function () { choisirOutil(o[0]); };
        b.disabled = (mod === 'trait' && o[0] === 1);
        box.appendChild(b);
      });
      else if (g === 'tampon') BC.TAMPONS.forEach(function (e, i) {
        var b = el('button', 'tampon', e); b.setAttribute('aria-label', 'Tampon ' + e); b.setAttribute('data-i', i);
        b.onclick = function () { if (editor) { editor.tampon = i; majOutils(); Son.clic(); } };
        box.appendChild(b);
      });
      else box.appendChild(el('span', 'petit astuce', g === 'seau' ? '🪣 Touche une zone fermée pour la remplir de couleur.' : g === 'gomme' ? '🧽 La gomme peint en blanc. Choisis son épaisseur ci-dessous.' : g === 'pipette' ? '💧 Touche le dessin pour récupérer une couleur.' : ''));
    }
    each(box.querySelectorAll('.sous'), function (b) { b.classList.toggle('choisi', editor && +b.getAttribute('data-t') === editor.tool); });
    each(box.querySelectorAll('.tampon'), function (b) { b.classList.toggle('choisi', editor && +b.getAttribute('data-i') === editor.tampon); });
  }
  function majOutils() {
    if (!editor) return;
    var mod = editor.mod;
    outil.groupe = groupeDe(editor.tool);
    each($('outils').children, function (b) {
      var g = b.getAttribute('data-g');
      if (g === 'pinceau') b.textContent = (PINCEAUX.filter(function (p) { return p[0] === outil.pinceau; })[0] || PINCEAUX[0])[1];
      if (g === 'forme') b.textContent = (FORMES.filter(function (p) { return p[0] === outil.forme; })[0] || FORMES[1])[1];
      if (g === 'tampon') b.textContent = BC.TAMPONS[editor.tampon] || '⭐';
      if (g === 'sym') { b.textContent = '🦋'; b.setAttribute('data-n', editor.sym ? (editor.sym === 1 ? '×2' : '×4') : ''); b.classList.toggle('choisi', editor.sym > 0); }
      else b.classList.toggle('choisi', g === outil.groupe);
      var off = false;
      if (mod === 'trait') off = g !== 'pinceau';
      if (mod === 'formes') off = g === 'pinceau' || g === 'tampon';
      if (mod === 'palette') off = g === 'tampon' || g === 'pipette';
      b.disabled = off;
    });
    majSousOutils();
    each($('tailles').children, function (b, i) {
      b.classList.toggle('choisi', i === editor.size);
      b.disabled = mod === 'gros' && i < 3;
      b.firstChild.style.background = editor.tool === 1 ? '#ffffff' : L.hex(editor.color);
    });
    each($('palette').children, function (b) { b.classList.toggle('choisi', +b.getAttribute('data-c') === editor.color && editor.tool !== 1); });
    $('couleur-libre').classList.toggle('choisi', editor.color >= L.COUL_LIBRE && couleursPalette().indexOf(editor.color) < 0);
    $('couleur-libre').style.setProperty('--c', L.hex(editor.color));
    $('btn-undo').disabled = !editor.strokes.length; $('btn-redo').disabled = !editor.redoStack.length;
    $('btn-fini-dessin').disabled = editor.empty();
    if (mod === 'anim') {
      $('anim-num').textContent = '🎞️ Image ' + editor.image() + '/' + L.MAX_IMAGES;
      $('btn-image').disabled = editor.image() >= L.MAX_IMAGES;
    }
    var bd = $('bandeau');
    if (mod === 'trait' && editor.bloque()) { bd.hidden = false; bd.textContent = '➰ Trait terminé ! Raté ? ↶ pour recommencer'; }
    else bd.hidden = true;
  }
  function preparerDessin(memeEtape) {
    var t = S.task, p = t.prompt, mode = t.mode, relais = !!(p && p.relais);
    show('dessin');
    if (relais) {
      var commence = !p.base || !p.base.length;
      $('dessin-sur').textContent = commence ? '🧩 Commence le dessin, les suivants le compléteront :' : '🧩 Complète ce dessin ! Le sujet :';
      $('dessin-phrase').textContent = '« ' + p.text + ' »';
      $('dessin-prompt-img').hidden = true;
    } else if (p && p.k === 'draw') {
      $('dessin-sur').textContent = 'La phrase s\'est perdue en route 🙈';
      $('dessin-phrase').textContent = 'Redessine ce dessin à ta façon :';
      $('dessin-prompt-img').hidden = false;
      D.render($('dessin-prompt-canvas').getContext('2d'), p.draw);
    } else {
      $('dessin-sur').textContent = mode === 'histoire' ? 'Illustre ce passage de l\'histoire :' : p && p.auto ? 'Dessine (phrase tirée au sort) :' : 'Dessine :';
      $('dessin-phrase').textContent = '« ' + (p ? p.text : '…') + ' »';
      $('dessin-prompt-img').hidden = true;
    }
    var mod = t.mod;
    var info = $('fantome-info');
    info.hidden = !mod;
    if (mod) info.textContent = L.MODS[mod].emoji + ' ' + L.MODS[mod].nom + (mod === 'palette' ? ' : 3 couleurs' : '');
    $('cadre-dessin').classList.toggle('aveugle', mod === 'aveugle');
    $('anim-barre').hidden = mod !== 'anim';
    if (memeEtape && editor) { majOutils(); return; }
    if (editor) editor.destroy();
    var old = $('canvas'), c = D.makeCanvas(); c.id = 'canvas'; c.setAttribute('aria-label', 'Zone de dessin');
    old.parentNode.replaceChild(c, old);
    var ancien = editor;
    editor = new D.Editor(c, {
      mod: mod, couleurs: t.couleurs, base: relais ? p.base : null,
      onChange: majOutils, onLimit: function () { toast('Ton crayon est épuisé ! Trop de traits 😅', 'err'); }, son: Son.trait,
      onBloque: function () { toast('Un seul trait autorisé ! ↶ Annule pour recommencer ➰'); Son.oups(); },
      onPipette: function (code) { editor.color = code; editor.tool = editor.mod === 'formes' ? outil.forme : outil.pinceau; editor.contraintes(); majOutils(); Son.pop(); }
    });
    if (ancien) { editor.tool = ancien.tool === 1 || ancien.tool === -1 ? 0 : ancien.tool; editor.size = ancien.size; editor.color = ancien.color; editor.tampon = ancien.tampon; }
    else editor.tool = outil.pinceau;
    if (mod === 'formes') editor.tool = outil.forme;
    if (mod === 'palette' && t.couleurs) editor.color = t.couleurs[0];
    editor.contraintes();
    majPalette();
  }

  function envoyer(auto) {
    if (S.envoye || !S.task || !link) return;
    var t = S.task, msg = { t: 'submit', step: t.step };
    if (t.kind === 'draw') {
      if (!editor || (!auto && editor.empty())) return;
      var d = editor.data();
      while (d.length && d[d.length - 1][0] === 13) d.pop(); // pas d'image vide à la fin d'une animation
      msg.dessin = d;
    } else {
      var txt = $('in-texte').value.trim();
      if (!auto && !txt) return;
      msg.texte = txt;
    }
    send(msg);
    S.envoye = true;
    $('annonce').hidden = true;
    if (auto) toast('Temps écoulé ! Ta copie est ramassée ⏰'); else { Son.envoi(); Son.vibre(25); }
    montrerAttente();
  }
  var apercuAttente = null;
  function montrerAttente() {
    show('attente');
    var t = S.task;
    if (apercuAttente) { apercuAttente.stop(); apercuAttente = null; }
    $('btn-modifier').hidden = !t || t.ramasse || !S.envoye || !!S.demo && S.autoJusqua > (t ? t.step : 0);
    $('attente-apercu').hidden = true;
    var mod = t && t.mod;
    if (t && t.kind === 'draw' && editor && (mod === 'invisible' || mod === 'aveugle' || mod === 'anim' || mod === 'tremble')) {
      $('attente-titre').textContent = mod === 'anim' ? 'Ton petit dessin animé 🎞️' : mod === 'tremble' ? 'Voilà le résultat… tremblant 🌀' : 'Voilà ce que tu as VRAIMENT dessiné 😱';
      $('attente-apercu').hidden = false;
      var cv = $('attente-canvas'), d = (editor.base || []).concat(editor.data());
      if (mod === 'anim') apercuAttente = D.anime(cv, d);
      else D.render(cv.getContext('2d'), d);
      $('attente-emoji').textContent = L.MODS[mod].emoji;
    } else {
      $('attente-titre').textContent = ['C\'est envoyé !', 'Bien joué !', 'Chef-d\'œuvre envoyé !'][t ? t.step % 3 : 0];
      $('attente-emoji').textContent = ['📨', '🎉', '🖼️'][t ? t.step % 3 : 0];
    }
    $('attente-sous').textContent = 'On attend les autres artistes…';
    renderProg();
  }
  function montrerSpectateur() {
    if (S.ecran === 'attente' && document.body.classList.contains('spectateur')) { renderProg(); return; }
    S.task = null;
    show('attente'); document.body.classList.add('spectateur');
    $('btn-modifier').hidden = true; $('attente-apercu').hidden = true;
    $('attente-emoji').textContent = '👀';
    $('attente-titre').textContent = 'Tu regardes la partie';
    $('attente-sous').textContent = 'Les carnets sont secrets jusqu\'à la grande révélation… patience, ça va être drôle !';
    $('hud-etape').textContent = 'Spectateur'; $('hud-mode').textContent = (L.MODES[S.reglages.mode] || {}).nom || '';
    $('chrono-txt').textContent = '👀';
    renderProg();
  }
  $('btn-modifier').onclick = function () {
    if (!S.task || S.task.ramasse) return;
    S.envoye = false;
    if (apercuAttente) { apercuAttente.stop(); apercuAttente = null; }
    if (S.task.kind === 'draw') preparerDessin(true); else { preparerTexte(); }
  };

  /* ---------- révélation ---------- */
  function stopReplays() { replays.forEach(function (r) { r.stop(); }); replays = []; }
  function onRvDebut(m) {
    document.body.classList.remove('spectateur');
    S.albums = (Array.isArray(m.albums) ? m.albums : []).slice(0, 32).map(function (a) {
      return { owner: String(a.owner), nom: L.cleanName(a.nom), av: L.isInt(a.av, 0, BC.AVATARS.length - 1) ? a.av : 0 };
    });
    S.nP = L.isInt(m.nP, 1, 99) ? m.nP : 1; S.nA = S.albums.length;
    S.mode = L.MODES[m.mode] ? m.mode : 'classique';
    S.cur = { a: -1, p: -1 };
    if (editor) { editor.destroy(); editor = null; }
    if (apercuAttente) { apercuAttente.stop(); apercuAttente = null; }
    S.task = null;
    show('revele');
    $('fil').textContent = '';
    Son.fanfare();
  }
  function onRv(m) {
    if (!L.isInt(m.a, 0, 99) || !L.isInt(m.p, 0, 99)) return;
    if (S.ecran !== 'revele') show('revele');
    var a = m.a, p = m.p, page = cleanPage(m.page);
    S.nA = L.isInt(m.nA, 1, 99) ? m.nA : S.nA; S.nP = L.isInt(m.nP, 1, 99) ? m.nP : S.nP;
    S.auto = L.T_AUTO.indexOf(m.auto) >= 0 ? m.auto : 0;
    (S.pages[a] = S.pages[a] || [])[p] = page;
    S.likes[a + '.' + p] = page.likes;
    if (a !== S.cur.a) nouvelAlbum(a);
    stopReplays();
    S.cur = { a: a, p: p };
    // si on arrive en cours de route (reconnexion), on affiche les pages précédentes sans animation
    var fil = $('fil');
    for (var q = fil.querySelectorAll('.page').length; q < p; q++) if (S.pages[a] && S.pages[a][q]) fil.appendChild(pageEl(a, q, S.pages[a][q], false));
    var n = pageEl(a, p, page, true);
    fil.appendChild(n);
    if (p === S.nP - 1 && S.mode === 'histoire') fil.appendChild(histoireEl(a, true));
    setTimeout(function () {
      // on garde si possible la page précédente (la consigne) visible au-dessus de la nouvelle
      var der = fil.lastElementChild, bas = der.offsetTop + der.offsetHeight, prev = n.previousElementSibling;
      var haut = prev ? prev.offsetTop - 6 : n.offsetTop - 6;
      if (bas - haut > fil.clientHeight) haut = (der === n ? bas : n.offsetTop + n.offsetHeight) - fil.clientHeight + 10;
      fil.scrollTo({ top: Math.max(0, haut), behavior: ECRAN ? 'auto' : 'smooth' });
      if (der !== n) setTimeout(function () { fil.scrollTo({ top: fil.scrollHeight, behavior: ECRAN ? 'auto' : 'smooth' }); }, ECRAN ? 0 : 2500);
    }, 30);
    Son.page();
    var bs = $('btn-suivant');
    bs.hidden = !S.hote;
    bs.textContent = p < S.nP - 1 ? 'Page suivante ▶' : (a < S.nA - 1 ? 'Carnet suivant ⏭' : 'Le palmarès ! 🏆');
    $('revele-info').textContent = S.auto ? '⏩ Les pages tournent toutes seules' : S.hote ? 'C\'est toi qui tournes les pages 📖' : 'L\'hôte tourne les pages…';
    if (S.autoJusqua >= 99 && S.hote) {
      if (ECRAN === 'podium') setTimeout(function () { send({ t: 'next' }); }, 40);
      else if (ECRAN === 'revele' && a === 0 && p < (+Q.get('page') || 0)) setTimeout(function () { send({ t: 'next' }); }, 500);
    }
  }
  function nouvelAlbum(a) {
    $('fil').textContent = '';
    var al = S.albums[a] || { nom: '?', av: 0, owner: '' };
    $('album-av').textContent = BC.AVATARS[al.av]; $('album-av').style.setProperty('--c', avColor(al.av));
    $('album-num').textContent = (S.mode === 'histoire' ? 'Histoire ' : 'Carnet ') + (a + 1) + '/' + S.nA;
    $('album-titre').textContent = al.owner === S.me ? (S.mode === 'histoire' ? 'Ton histoire !' : 'Ton carnet !') : (S.mode === 'histoire' ? 'L\'histoire de ' : 'Le carnet de ') + al.nom;
    var t = $('album-titre').parentNode.parentNode; t.classList.remove('entre'); void t.offsetWidth; t.classList.add('entre');
  }
  function verbe(p, pg) {
    var m = S.mode;
    if (p === 0) return pg.tire ? 'a tiré au sort :' : pg.auto ? 'n\'a rien écrit, le hasard a choisi :' : m === 'histoire' ? 'a commencé l\'histoire :' : 'a écrit :';
    if (pg.k === 'draw') return m === 'relais' ? (pg.bs ? 'a complété le dessin :' : 'a commencé le dessin :') : m === 'histoire' ? 'a illustré :' : 'a dessiné :';
    if (m === 'emoji') return 'a traduit en emojis :';
    if (m === 'histoire') return 'a écrit la suite :';
    if (m === 'relais') return 'a deviné :';
    return 'a compris :';
  }
  function pageEl(a, p, pg, anime, liste) {
    var d = el('div', 'page ' + (pg.k === 'draw' ? 'p-dessin' : 'p-texte') + (pg.by === S.me ? ' moi' : '') + (anime ? ' arrive' : ''));
    var au = el('div', 'auteur');
    au.appendChild(avatarEl(pg.av));
    au.appendChild(el('b', '', pg.by === S.me ? 'Toi' : pg.nom));
    au.appendChild(el('small', '', verbe(p, pg)));
    if (pg.mod && pg.k === 'draw' && !pg.missing) { var ch = el('span', 'chip-mod', L.MODS[pg.mod].emoji + ' ' + L.MODS[pg.mod].nom); ch.title = L.MODS[pg.mod].desc; au.appendChild(ch); }
    d.appendChild(au);
    if (pg.missing) { d.appendChild(el('div', 'bulle-texte vide', pg.k === 'draw' ? 'Le dessin s\'est perdu en route 🙈' : 'Page sautée 🙈')); return d; }
    if (pg.k === 'text') {
      var bt = el('div', 'bulle-texte' + (S.mode === 'emoji' && p > 0 && L.emojiSeul(pg.text) === pg.text ? ' gros-emoji-txt' : ''), pg.text);
      if (pg.auto || pg.by === S.me) { d.appendChild(bt); return d; }
      var lig = el('div', 'ligne-texte'); lig.appendChild(bt); lig.appendChild(likeBtn(a, p, pg)); d.appendChild(lig);
      return d;
    }
    var cadre = el('div', 'cadre-dessin carte-dessin');
    var c = D.makeCanvas(); cadre.appendChild(c);
    d.appendChild(cadre);
    d.appendChild(likeBtn(a, p, pg));
    var r;
    if (anime) r = D.replay(c, pg.draw, { duree: REPLAY_MS || undefined, base: pg.bs });
    else if (D.nbImages(pg.draw) > 1) r = D.anime(c, pg.draw);
    else D.render(c.getContext('2d'), pg.draw);
    if (r) (liste || replays).push(r);
    return d;
  }
  function likeBtn(a, p, pg) {
    var lk = el('button', 'like'); lk.setAttribute('data-k', a + '.' + p);
    lk.onclick = function () {
      if (pg.by === S.me) { toast('Liker ' + (pg.k === 'draw' ? 'son propre dessin' : 'sa propre phrase') + ' ? Bien tenté 😏'); return; }
      var k = a + '.' + p; S.mesLikes[k] = !S.mesLikes[k];
      send({ t: 'like', a: a, p: p }); Son.pop(); Son.vibre(15); majLike(a, p);
    };
    majLikeBtn(lk, a, p, pg);
    return lk;
  }
  function histoireEl(a, anime) {
    var pages = (S.pages[a] || []).filter(function (pg) { return pg && pg.k === 'text' && !pg.missing; });
    var c = el('div', 'histoire' + (anime ? ' arrive tard' : ''));
    c.appendChild(el('h3', '', '📜 L\'histoire complète'));
    pages.forEach(function (pg) {
      var ph = el('p'); ph.appendChild(el('span', '', pg.text.replace(/[.!?…]*$/, '') + '. '));
      var qui = el('small', '', '— ' + (pg.by === S.me ? 'toi' : pg.nom)); ph.appendChild(qui);
      c.appendChild(ph);
    });
    return c;
  }
  function majLikeBtn(b, a, p, pg) {
    var k = a + '.' + p, n = S.likes[k] || 0, moiL = !!S.mesLikes[k];
    b.textContent = (moiL ? '❤️ ' : '🤍 ') + n;
    b.classList.toggle('on', moiL);
    if (pg && pg.by === S.me) b.classList.add('perso');
  }
  function majLike(a, p) {
    each('.like[data-k="' + a + '.' + p + '"]', function (b) { majLikeBtn(b, a, p, null); });
  }
  function initReactions() {
    BC.REACTIONS.forEach(function (r, i) {
      var b = el('button', 'react-btn', r); b.setAttribute('aria-label', 'Réagir ' + r);
      var dernier = 0;
      b.onclick = function () { var t = Date.now(); if (t - dernier < 250) return; dernier = t; send({ t: 'react', e: i }); Son.vibre(10); b.classList.remove('boing'); void b.offsetWidth; b.classList.add('boing'); };
      $('reactions').appendChild(b);
    });
    $('btn-suivant').onclick = function () { send({ t: 'next' }); Son.clic(); };
    $('btn-dl-album').onclick = function () { telecharger(S.cur.a); };
  }
  var dernierSonReact = 0;
  function voler(e, j) {
    var v = $('vol');
    if (v.children.length > 40) return;
    var s = el('span', 'volant');
    s.appendChild(el('span', 've', BC.REACTIONS[e]));
    if (j) s.appendChild(el('small', '', j.nom));
    s.style.left = (8 + Math.random() * 84) + '%';
    s.style.setProperty('--dx', (Math.random() * 80 - 40) + 'px');
    s.style.setProperty('--rot', (Math.random() * 40 - 20) + 'deg');
    if (ECRAN) { s.style.animation = 'none'; s.style.transform = 'translate(0,' + -Math.round(30 + Math.random() * 300) + 'px) rotate(' + Math.round(Math.random() * 30 - 15) + 'deg)'; } // captures d'écran figées
    v.appendChild(s);
    setTimeout(function () { s.remove(); }, 2600);
    var t = Date.now(); if (t - dernierSonReact > 120) { dernierSonReact = t; Son.reaction(); }
  }
  function albumPour(a) {
    var al = S.albums[a], pages = S.pages[a];
    if (!al || !pages || !pages.length) return null;
    return { nom: al.nom, av: al.av, mode: S.mode, pages: pages.filter(Boolean) };
  }
  function telecharger(a) {
    var al = albumPour(a);
    if (!al) { toast('Rien à télécharger pour l\'instant'); return; }
    try {
      var c = D.albumCanvas(al);
      c.toBlob(function (blob) {
        if (!blob) { toast('Export impossible 😕', 'err'); return; }
        telechargeBlob(blob, 'bouche-a-crayon-' + nomFichier(al.nom) + '.png');
        toast('Carnet téléchargé 📥');
      }, 'image/png');
    } catch (er) { toast('Export impossible 😕', 'err'); }
  }
  var gifEnCours = false;
  function telechargerGif(a, btn) {
    var al = albumPour(a);
    if (!al || gifEnCours) return;
    gifEnCours = true;
    var txt = btn ? btn.textContent : '';
    if (btn) { btn.disabled = true; btn.textContent = '⏳ GIF…'; }
    toast('Fabrication du GIF animé… 🎞️');
    setTimeout(function () {
      BC.GIF.carnet(al, function (blob) {
        gifEnCours = false;
        if (btn) { btn.disabled = false; btn.textContent = txt; }
        if (!blob) { toast('Export GIF impossible 😕', 'err'); return; }
        window.__dernierGif = blob.size;
        telechargeBlob(blob, 'bouche-a-crayon-' + nomFichier(al.nom) + '.gif');
        toast('GIF téléchargé (' + Math.round(blob.size / 1024) + ' Ko) 🎞️');
      });
    }, 60);
  }

  /* ---------- rediffusion d'un carnet (après la partie) ---------- */
  var revoirT = null, revoirReplays = [];
  function fermerRevoir() {
    clearTimeout(revoirT); revoirReplays.forEach(function (r) { (r.cancel || r.stop)(); }); revoirReplays = [];
    $('revoir').hidden = true; document.body.classList.remove('modal');
  }
  function revoir(a) {
    var al = albumPour(a); if (!al) return;
    fermerRevoir();
    var sal = S.albums[a];
    $('revoir-av').textContent = BC.AVATARS[al.av]; $('revoir-av').style.setProperty('--c', avColor(al.av));
    $('revoir-titre').textContent = (S.mode === 'histoire' ? 'L\'histoire de ' : 'Le carnet de ') + (sal.owner === S.me ? 'toi' : al.nom);
    $('revoir-num').textContent = '▶ Rediffusion';
    var fil = $('revoir-fil'); fil.textContent = '';
    $('revoir').hidden = false; document.body.classList.add('modal');
    var pages = S.pages[a], i = 0;
    function suivante() {
      if ($('revoir').hidden) return;
      if (i >= pages.length) {
        if (S.mode === 'histoire') { fil.appendChild(histoireEl(a, true)); fil.scrollTo({ top: fil.scrollHeight, behavior: 'smooth' }); }
        return;
      }
      var pg = pages[i], n = pageEl(a, i, pg, true, revoirReplays);
      fil.appendChild(n);
      setTimeout(function () { fil.scrollTo({ top: Math.max(0, n.offsetTop + n.offsetHeight - fil.clientHeight + 10), behavior: 'smooth' }); }, 30);
      Son.page();
      i++;
      revoirT = setTimeout(suivante, pg.k === 'draw' && !pg.missing ? (REPLAY_MS || 4200) + 1200 : 2200);
    }
    suivante();
  }
  $('revoir-fermer').onclick = fermerRevoir;
  $('revoir').onclick = function (e) { if (e.target === this) fermerRevoir(); };
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('revoir').hidden) fermerRevoir(); });

  /* ---------- palmarès ---------- */
  function onFin(m) {
    stopReplays();
    S.fin = m;
    show('podium');
    var pod = $('podium'); pod.textContent = '';
    var top = Array.isArray(m.top) ? m.top.slice(0, 3) : [];
    var medailles = ['🥇', '🥈', '🥉'];
    var ok = 0;
    top.forEach(function (t, i) {
      if (!L.isInt(t.a, 0, 99) || !L.isInt(t.p, 0, 99)) return;
      var pg = S.pages[t.a] && S.pages[t.a][t.p];
      if (!pg || pg.k !== 'draw') return;
      ok++;
      var c = el('div', 'marche m' + (i + 1));
      c.appendChild(el('div', 'medaille', medailles[i]));
      var cad = el('div', 'cadre-dessin'); var cv = D.makeCanvas(); cad.appendChild(cv); c.appendChild(cad);
      if (D.nbImages(pg.draw) > 1) D.anime(cv, pg.draw); else D.render(cv.getContext('2d'), pg.draw);
      var inf = el('div', 'marche-info'); inf.appendChild(avatarEl(pg.av)); inf.appendChild(el('b', '', pg.nom)); inf.appendChild(el('span', 'nlikes', '❤️ ' + (L.isInt(t.n, 0, 99) ? t.n : 0)));
      c.appendChild(inf);
      pod.appendChild(c);
    });
    if (!ok) pod.appendChild(el('p', 'vide-podium', 'Personne n\'a liké de dessin… vous êtes durs ! 😅 (La prochaine fois, tapez sur 🤍 pendant la révélation.)'));
    var px = $('prix'); px.textContent = '';
    (Array.isArray(m.prix) ? m.prix.slice(0, 14) : []).forEach(function (p) {
      var j = joueur(p.id); if (!j) return;
      var c = el('div', 'prix-carte');
      c.appendChild(el('span', 'prix-emoji', L.cleanText(p.emoji, 4)));
      var tx = el('div'); tx.appendChild(el('b', '', L.cleanText(p.titre, 40)));
      var qui = el('span', 'qui'); qui.appendChild(avatarEl(j.av)); qui.appendChild(el('span', '', j.id === S.me ? 'Toi !' : j.nom)); tx.appendChild(qui);
      tx.appendChild(el('small', '', L.cleanText(p.detail, 140, true)));
      c.appendChild(tx);
      px.appendChild(c);
    });
    var la = $('liste-albums'); la.textContent = '';
    S.albums.forEach(function (al, a) {
      var li = el('li');
      li.appendChild(avatarEl(al.av)); li.appendChild(el('span', 'nom', al.owner === S.me ? (S.mode === 'histoire' ? 'Ton histoire' : 'Ton carnet') : (S.mode === 'histoire' ? 'Histoire de ' : 'Carnet de ') + al.nom));
      var bts = el('span', 'album-btns');
      var bv = el('button', 'btn petit', '▶ Revoir'); bv.onclick = function () { revoir(a); }; bts.appendChild(bv);
      var b = el('button', 'btn petit', '📥 PNG'); b.onclick = function () { telecharger(a); }; bts.appendChild(b);
      var bg = el('button', 'btn petit', '🎞️ GIF'); bg.onclick = function () { telechargerGif(a, bg); }; bts.appendChild(bg);
      li.appendChild(bts); la.appendChild(li);
    });
    renderChat();
    $('btn-rejouer').hidden = !S.hote; $('attente-rejouer').hidden = S.hote;
    Son.fanfare(); Son.vibre([60, 50, 60, 50, 120]);
    confettis();
  }
  $('btn-rejouer').onclick = function () { send({ t: 'relobby' }); };
  $('btn-quitter-fin').onclick = quitter;
  function confettis() {
    var v = $('vol'), cols = ['#a855f7', '#f472b6', '#facc15', '#22d3ee', '#4ade80', '#fb923c'];
    for (var i = 0; i < 70; i++) {
      var c = el('i', 'confetti');
      c.style.left = Math.random() * 100 + '%';
      c.style.background = cols[i % cols.length];
      c.style.animationDelay = (Math.random() * 0.8) + 's';
      c.style.setProperty('--dx', (Math.random() * 160 - 80) + 'px');
      v.appendChild(c);
      (function (c) { setTimeout(function () { c.remove(); }, 4200); })(c);
    }
  }

  /* ---------- son ---------- */
  function majSon() { $('btn-son').textContent = Son.muet() ? '🔇' : '🔊'; $('btn-son').setAttribute('aria-label', Son.muet() ? 'Activer le son' : 'Couper le son'); }
  $('btn-son').onclick = function () { Son.basculer(); majSon(); Son.clic(); };

  /* ---------- démarrage ---------- */
  initAccueil(); initLobby(); initOutils(); initClavier(); initReactions(); majSon(); renderChat();
  if (TEST) {
    show('tests');
    BC.runTests(function (res) {
      $('tests-resume').textContent = 'PASS ' + res.pass + ' · FAIL ' + res.fail + (res.fail ? ' ❌' : ' ✅');
      $('tests-resume').className = 'tests-resume ' + (res.fail ? 'ko' : 'ok');
      var ol = $('tests-liste'); ol.textContent = '';
      res.lignes.forEach(function (l) { ol.appendChild(el('li', l.ok ? 'ok' : 'ko', (l.ok ? '✔ ' : '✘ ') + l.nom)); });
      document.title = 'TESTS ' + res.pass + '/' + (res.pass + res.fail);
    });
    return;
  }
  var salle = (Q.get('salle') || '').toUpperCase();
  if (DEMO) { demo(); }
  else if (Q.get('hote') === '1' && Q.get('auto') === '1') { if (!prof.nom) prof.nom = 'Hôte'; var cf = (Q.get('code') || '').toUpperCase(); creer(BC.Net.validCode(cf) ? cf : undefined); }
  else if (BC.Net.validCode(salle)) {
    var dejaJeton = false; try { dejaJeton = !!sessionStorage.getItem('bac-jeton-' + salle); } catch (e) { /* */ }
    if ((Q.get('auto') === '1' || dejaJeton) && L.cleanText(prof.nom, 16)) rejoindre(salle);
    else {
      show('accueil');
      $('bloc-rejoindre-lien').hidden = false; $('bloc-actions').hidden = true; $('code-invit').textContent = salle;
      $('btn-rejoindre-lien').onclick = function () { if (nomOk()) rejoindre(salle); };
    }
  } else show('accueil');
})();
