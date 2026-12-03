/* Bouche-à-Crayon — interface. Tout texte venant d'un joueur passe par textContent. */
(function () {
  'use strict';
  var BC = window.BC, L = BC.L, D = BC.D, Son = BC.Son;
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }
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
    albums: [], nP: 0, nA: 0, pages: {}, cur: { a: -1, p: -1 }, likes: {}, mesLikes: {}, fin: null,
    vu: 0, dejaConnecte: false, byeRecu: false, fini: false, autoJusqua: -1, tentatives: 0
  };
  window.__bac = { S: S, host: function () { return host; } };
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
  function avColor(av) { return BC.AV_COULEURS[av % BC.AV_COULEURS.length]; }
  function avatarEl(av, cls) { var s = el('span', 'av ' + (cls || ''), BC.AVATARS[av] || '❓'); s.style.setProperty('--c', avColor(av)); return s; }
  function fmtT(s) { if (!s) return '∞ illimité'; return s < 60 ? s + ' s' : Math.floor(s / 60) + ' min' + (s % 60 ? ' ' + (s % 60) : ''); }
  function send(o) { if (link) link.send(o); }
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
    return { k: p.k === 'draw' ? 'draw' : 'text', by: typeof p.by === 'string' ? p.by : '', nom: L.cleanName(p.nom), av: L.isInt(p.av, 0, BC.AVATARS.length - 1) ? p.av : 0,
      text: L.cleanText(p.text, L.MAX_TEXT), draw: L.cleanDraw(p.draw) || [], missing: !!p.missing, auto: !!p.auto, likes: L.isInt(p.likes, 0, 99) ? p.likes : 0 };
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
    Array.prototype.forEach.call($('avatars').children, function (b, i) { b.classList.toggle('choisi', i === prof.av); b.setAttribute('aria-selected', i === prof.av); });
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
  function demarrerHote(code, envoiExterne) {
    S.role = 'hote'; S.code = code;
    host = L.createHost({
      code: code,
      send: function (id, str) {
        if (id === 'local') setTimeout(function () { recevoir(str); }, 0);
        else if (envoiExterne) envoiExterne(id, str);
        else if (net) net.send(id, str);
      },
      close: function (id) { if (envoiExterne) envoiExterne(id, null); else if (net) net.close(id); }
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

  /* ---------- démo locale (bots, aucun réseau) ---------- */
  var NOMS_BOTS = ['Gribouilla', 'Crayonator', 'Mme Pinceau', 'Gommette', 'Picasso Jr', 'Feutrine', 'Bob Fusain', 'Aquarelle', 'Taille-Mine', 'Mr Pastel', 'Craiepette', 'Stabilo', 'Biscotte', 'Zigzag', 'Pixelle'];
  function demo() {
    var n = Math.max(2, Math.min(15, +Q.get('joueurs') || 5));
    if (!prof.nom) prof.nom = 'Toi';
    var rapide = !!ECRAN;
    demarrerHote('DEMO', function (id, str) {
      var b = bots[+id.slice(1)];
      if (!b) return;
      if (str === null) { b.connected = false; return; }
      setTimeout(function () { b.receive(str); }, 20 + Math.random() * 40);
    });
    S.demo = true;
    for (var i = 0; i < n; i++) (function (i) {
      var id = 'b' + i;
      host.onConnect(id);
      var b = BC.Bots.createBot({
        nom: NOMS_BOTS[i % NOMS_BOTS.length], av: ((i * 7 + 3) % BC.AVATARS.length === prof.av ? i * 7 + 4 : i * 7 + 3) % BC.AVATARS.length,
        send: function (o) { var s = JSON.stringify(o); setTimeout(function () { if (host) host.onData(id, s); }, 20 + Math.random() * 40); },
        setT: function (f, ms) { return setTimeout(f, ms); },
        delai: function (k) {
          if (ECRAN === 'attente' && k === 'draw') return 600000;
          if (rapide) return 60 + Math.random() * 300;
          return (k === 'draw' ? 9000 + Math.random() * 20000 : 3500 + Math.random() * 9000);
        },
        reagit: true
      });
      bots[i] = b;
      setTimeout(function () { b.hello(); }, 150 + i * 120);
    })(i);
    // réactions spontanées des bots pendant la révélation
    setInterval(function () {
      if (S.phase !== 'reveal' || !host || Math.random() < 0.35) return;
      var k = Math.floor(Math.random() * bots.length);
      host.onData('b' + k, JSON.stringify({ t: 'react', e: Math.floor(Math.random() * BC.REACTIONS.length) }));
    }, 450);
    if (ECRAN) setTimeout(scenario, 200 + n * 120 + 300);
  }
  function scenario() {
    if (ECRAN === 'lobby') return;
    S.autoJusqua = { ecrire: 0, dessin: 1, decrire: 2, attente: 2, revele: 99, podium: 99 }[ECRAN];
    if (S.autoJusqua === undefined) S.autoJusqua = 0;
    if (L.MODES[Q.get('mode')]) send({ t: 'settings', r: { mode: Q.get('mode'), mots: Q.get('mots') === '1' } });
    setTimeout(function () { send({ t: 'start' }); }, 50);
  }
  function autoContenu() {
    var k = S.task.kind;
    if (k === 'draw') { editor.load(BC.Bots.dessin(Math.random, S.task.step % BC.Bots.NB_DESSINS)); }
    else { $('in-texte').value = k === 'write' ? BC.INSPI[Math.floor(Math.random() * BC.INSPI.length)] : BC.DEVINE[Math.floor(Math.random() * BC.DEVINE.length)]; majCompteur(); }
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
      case 'fin': onFin(m); break;
      case 'kicked': S.fini = true; try { sessionStorage.removeItem('bac-jeton-' + S.code); } catch (e) { /* */ } message('🚫', 'Tu as été exclu·e', 'L\'hôte t\'a retiré·e de la salle.'); break;
      case 'bye': S.byeRecu = true; if (S.role === 'invite') hotePart(); break;
      case 'err': onErr(m.code); break;
    }
  }
  function onErr(code) {
    var E = {
      encours: ['🎬', 'La partie a déjà commencé', 'Attends la prochaine manche, ou demande à l\'hôte de revenir au salon.'],
      pleine: ['🚪', 'Salle pleine', 'Il n\'y a plus de place dans cette salle. Demande à l\'hôte d\'augmenter le nombre de joueurs max.'],
      banni: ['🚫', 'Accès refusé', 'L\'hôte t\'a retiré·e de cette salle.'],
      remplace: ['👯', 'Connecté·e ailleurs', 'Ta place a été reprise depuis un autre onglet ou appareil.']
    };
    if (code === 'pasassez') { toast('Il faut au moins 3 joueurs pour lancer ! 👥', 'err'); return; }
    var e = E[code]; if (e) message(e[0], e[1], e[2]);
  }
  function onEtat(m) {
    var avant = S.liste.length;
    S.liste = (Array.isArray(m.liste) ? m.liste : []).slice(0, 32).map(function (j) {
      return { id: String(j.id), nom: L.cleanName(j.nom), av: L.isInt(j.av, 0, BC.AVATARS.length - 1) ? j.av : 0, on: !!j.on, hote: !!j.hote, out: !!j.out };
    });
    S.reglages = L.cleanSettings(L.DEFAULTS, m.reglages);
    S.phase = m.phase;
    if (m.phase === 'lobby') {
      if (S.ecran !== 'lobby') entrerLobby();
      else if (S.liste.length > avant) { Son.joueur(); }
      renderLobby();
    } else renderProg();
  }

  /* ---------- salon ---------- */
  function entrerLobby() {
    S.task = null; S.pages = {}; S.likes = {}; S.mesLikes = {}; S.fin = null; S.brouillons = {}; S.cur = { a: -1, p: -1 };
    stopReplays();
    if (editor) { editor.destroy(); editor = null; }
    show('lobby');
    $('lobby-code').textContent = S.demo ? 'DÉMO' : S.code;
    $('btn-copier').hidden = $('btn-qr').hidden = !!S.demo;
    $('btn-partager').hidden = !!S.demo || !navigator.share;
    Son.etape();
  }
  function initLobby() {
    var t = $('r-tours'); t.appendChild(new Option('Auto (= nb de joueurs)', 0));
    for (var i = 3; i <= L.MAX_PLAYERS; i++) t.appendChild(new Option(i + ' étapes', i));
    L.T_WRITE.forEach(function (s) { $('r-twrite').appendChild(new Option(fmtT(s), s)); });
    L.T_DRAW.forEach(function (s) { $('r-tdraw').appendChild(new Option(fmtT(s), s)); });
    for (i = L.MIN_PLAYERS; i <= L.MAX_PLAYERS; i++) $('r-max').appendChild(new Option(i + ' joueurs', i));
    function envoieReglages() {
      send({ t: 'settings', r: { tours: +$('r-tours').value, tWrite: +$('r-twrite').value, tDraw: +$('r-tdraw').value, max: +$('r-max').value, mots: $('r-mots').checked } });
      Son.clic();
    }
    ['r-tours', 'r-twrite', 'r-tdraw', 'r-max', 'r-mots'].forEach(function (id) { $(id).onchange = envoieReglages; });
    Array.prototype.forEach.call(document.querySelectorAll('.mode'), function (b) {
      b.onclick = function () { if (S.hote) { send({ t: 'settings', r: { mode: b.getAttribute('data-mode') } }); Son.clic(); } };
    });
    $('btn-lancer').onclick = function () { send({ t: 'start' }); };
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
      var li = el('li', 'joueur' + (j.on ? '' : ' absent') + (j.id === S.me ? ' moi' : ''));
      li.appendChild(avatarEl(j.av));
      var n = el('span', 'nom', j.nom); li.appendChild(n);
      if (j.hote) li.appendChild(el('span', 'badge', '👑 hôte'));
      if (j.id === S.me) li.appendChild(el('span', 'badge toi', 'toi'));
      if (S.hote && j.id !== S.me) {
        var k = el('button', 'kick', '✖'); k.title = 'Exclure ' + j.nom; k.setAttribute('aria-label', 'Exclure ' + j.nom);
        k.onclick = function () { if (window.confirm('Exclure ' + j.nom + ' de la salle ?')) send({ t: 'kick', id: j.id }); };
        li.appendChild(k);
      }
      ul.appendChild(li);
    });
    var r = S.reglages, nb = S.liste.length;
    $('lobby-compte').textContent = nb + '/' + r.max;
    $('lobby-min').textContent = nb < L.MIN_PLAYERS ? 'Encore ' + (L.MIN_PLAYERS - nb) + ' joueur' + (L.MIN_PLAYERS - nb > 1 ? 's' : '') + ' minimum…' : 'Prêts à gribouiller !';
    Array.prototype.forEach.call(document.querySelectorAll('.mode'), function (b) {
      var on = b.getAttribute('data-mode') === r.mode;
      b.classList.toggle('choisi', on); b.setAttribute('aria-checked', on); b.disabled = !S.hote && !on;
    });
    $('r-tours').value = r.tours; $('r-twrite').value = r.tWrite; $('r-tdraw').value = r.tDraw; $('r-max').value = r.max; $('r-mots').checked = r.mots;
    var eclair = r.mode === 'eclair';
    ['r-tours', 'r-twrite', 'r-tdraw', 'r-max', 'r-mots'].forEach(function (id) { $(id).disabled = !S.hote || (eclair && (id === 'r-twrite' || id === 'r-tdraw')); });
    if (eclair) { $('r-twrite').value = 0; $('r-tdraw').value = 0; $('r-twrite').options[0].text = '⚡ 20 s'; $('r-tdraw').options[0].text = '⚡ 40 s'; }
    else { $('r-twrite').options[0].text = fmtT(0); $('r-tdraw').options[0].text = fmtT(0); $('r-twrite').value = r.tWrite; $('r-tdraw').value = r.tDraw; }
    $('reglages-qui').textContent = S.hote ? '(c\'est toi qui choisis)' : '(choisis par l\'hôte)';
    $('btn-lancer').hidden = !S.hote; $('attente-hote').hidden = S.hote;
    $('btn-lancer').disabled = nb < L.MIN_PLAYERS;
    $('btn-lancer').textContent = nb < L.MIN_PLAYERS ? 'Il faut au moins 3 joueurs 👥' : 'C\'est parti ! 🎬';
  }

  /* ---------- HUD : étape, chrono, progression ---------- */
  function renderProg() {
    var box = $('hud-prog'); box.textContent = '';
    var qf = $('qui-fini'); qf.textContent = '';
    S.liste.forEach(function (j) {
      if (j.out) return;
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

  /* ---------- étapes de jeu ---------- */
  function onTask(m) {
    if (!L.isInt(m.step, 0, 99) || !L.isInt(m.steps, 1, 99)) return;
    var memeEtape = S.task && S.task.step === m.step;
    S.task = { step: m.step, steps: m.steps, kind: ['write', 'draw', 'describe'].indexOf(m.kind) >= 0 ? m.kind : 'write', mode: m.mode, ramasse: !!m.ramasse,
      mots: Array.isArray(m.mots) ? m.mots.slice(0, 2).map(function (w) { return L.cleanText(w, 30); }) : null,
      prompt: m.prompt ? cleanPage(m.prompt) : null };
    if (m.prompt && m.prompt.sautee) S.task.prompt.sautee = true;
    S.deadline = m.reste ? Date.now() + Math.min(m.reste, 3600000) : 0;
    S.total = m.total || 0; dernierTic = -1;
    S.envoye = !!m.fait;
    $('hud-etape').textContent = 'Étape ' + (m.step + 1) + '/' + m.steps;
    var md = L.MODES[S.task.mode]; $('hud-mode').textContent = md && S.task.mode !== 'classique' ? md.emoji + ' ' + md.nom : '';
    if (S.envoye) { montrerAttente(); renderProg(); return; }
    if (!memeEtape) { Son.etape(); Son.vibre([30, 40, 30]); }
    if (S.task.kind === 'draw') preparerDessin(memeEtape); else preparerTexte();
    renderProg();
    if (S.task.step < S.autoJusqua) { var st = S.task.step; setTimeout(function () { if (S.task && S.task.step === st && !S.envoye) { autoContenu(); envoyer(false); } }, 120); }
  }

  function preparerTexte() {
    var t = S.task, p = t.prompt;
    show('ecrire');
    $('mots').hidden = true; $('decrire-cadre').hidden = true; $('texte-prec').hidden = true;
    $('btn-inspire').hidden = t.kind !== 'write';
    if (t.kind === 'write') {
      $('ecrire-titre').textContent = 'Écris une phrase de départ bien absurde ✍️';
      $('ecrire-sous').textContent = 'Elle va passer de main en main… et se transformer.';
      $('in-texte').placeholder = 'Un hamster qui pilote un avion en papier…';
      if (t.mots) {
        var b = $('mots'); b.textContent = ''; b.hidden = false;
        b.appendChild(el('span', 'petit', 'Mots imposés :'));
        t.mots.forEach(function (w) { b.appendChild(el('b', 'mot', w)); });
      }
    } else if (p && p.k === 'draw') {
      $('ecrire-titre').textContent = 'Mais… qu\'est-ce que c\'est ?! 🧐';
      $('ecrire-sous').textContent = p.sautee ? 'Une page s\'est perdue en route, mais voilà le dernier dessin. Décris-le !' : 'Décris ce chef-d\'œuvre en une phrase.';
      $('in-texte').placeholder = 'Je pense que c\'est…';
      $('decrire-cadre').hidden = false;
      D.replay($('decrire-canvas'), p.draw, { duree: 1200 });
    } else {
      $('ecrire-titre').textContent = 'Le dessin s\'est perdu en route 🙈';
      $('ecrire-sous').textContent = 'Reformule cette phrase à ta sauce :';
      $('texte-prec').hidden = false; $('texte-prec').textContent = '« ' + (p ? p.text : '…') + ' »';
      $('in-texte').placeholder = 'Ta version…';
    }
    $('in-texte').value = S.brouillons[t.step] || '';
    majCompteur();
    if (!matchMedia('(pointer: coarse)').matches && !S.demo) setTimeout(function () { $('in-texte').focus(); }, 50);
  }
  function majCompteur() {
    var v = $('in-texte').value;
    $('compteur').textContent = v.length + '/' + L.MAX_TEXT;
    $('btn-fini-texte').disabled = !v.trim();
    if (S.task) S.brouillons[S.task.step] = v;
  }
  $('in-texte').oninput = majCompteur;
  $('in-texte').onkeydown = function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); envoyer(false); } };
  $('btn-inspire').onclick = function () {
    var cur = $('in-texte').value, s;
    do { s = BC.INSPI[Math.floor(Math.random() * BC.INSPI.length)]; } while (s === cur && BC.INSPI.length > 1);
    $('in-texte').value = s; majCompteur(); Son.pop();
  };
  $('btn-fini-texte').onclick = function () { envoyer(false); };

  /* ----- dessin ----- */
  var OUTILS = [['✏️', 'Crayon', 0], ['🧽', 'Gomme', 1], ['🪣', 'Pot de peinture', 2], ['╱', 'Ligne', 3], ['▭', 'Rectangle', 4], ['◯', 'Ellipse', 5]];
  function initOutils() {
    OUTILS.forEach(function (o) {
      var b = el('button', 'outil', o[0]); b.title = o[1]; b.setAttribute('aria-label', o[1]); b.setAttribute('data-t', o[2]);
      b.onclick = function () { if (editor) { editor.tool = o[2]; majOutils(); Son.clic(); } };
      $('outils').appendChild(b);
    });
    L.SIZES.forEach(function (z, i) {
      var b = el('button', 'taille'); b.title = 'Épaisseur ' + (i + 1); b.setAttribute('aria-label', 'Épaisseur ' + (i + 1));
      var d = el('i'); var px = Math.max(4, Math.round(z / 48 * 26)); d.style.width = d.style.height = px + 'px'; b.appendChild(d);
      b.onclick = function () { if (editor) { editor.size = i; if (editor.tool === 2) editor.tool = 0; majOutils(); Son.clic(); } };
      $('tailles').appendChild(b);
    });
    L.PALETTE.forEach(function (c, i) {
      var b = el('button', 'couleur'); b.style.background = c; b.title = 'Couleur'; b.setAttribute('aria-label', 'Couleur ' + c);
      b.onclick = function () { if (editor) { editor.color = i; if (editor.tool === 1) editor.tool = 0; majOutils(); Son.clic(); } };
      $('palette').appendChild(b);
    });
    $('btn-undo').onclick = function () { if (editor && editor.undo()) Son.clic(); };
    $('btn-redo').onclick = function () { if (editor && editor.redo()) Son.clic(); };
    $('btn-clear').onclick = function () { if (editor && !editor.empty()) { editor.clear(); Son.oups(); } };
    $('btn-fini-dessin').onclick = function () { envoyer(false); };
    document.addEventListener('keydown', function (e) {
      if (S.ecran !== 'dessin' || !editor || !(e.ctrlKey || e.metaKey)) return;
      if (e.key === 'z' || e.key === 'Z') { e.preventDefault(); if (e.shiftKey) editor.redo(); else editor.undo(); }
      if (e.key === 'y' || e.key === 'Y') { e.preventDefault(); editor.redo(); }
    });
  }
  function majOutils() {
    if (!editor) return;
    Array.prototype.forEach.call($('outils').children, function (b) { b.classList.toggle('choisi', +b.getAttribute('data-t') === editor.tool); });
    Array.prototype.forEach.call($('tailles').children, function (b, i) {
      b.classList.toggle('choisi', i === editor.size);
      b.firstChild.style.background = editor.tool === 1 ? '#ffffff' : L.PALETTE[editor.color];
    });
    Array.prototype.forEach.call($('palette').children, function (b, i) { b.classList.toggle('choisi', i === editor.color && editor.tool !== 1); });
    $('btn-undo').disabled = !editor.strokes.length; $('btn-redo').disabled = !editor.redoStack.length;
    $('btn-fini-dessin').disabled = editor.empty();
  }
  function preparerDessin(memeEtape) {
    var t = S.task, p = t.prompt;
    show('dessin');
    if (p && p.k === 'draw') {
      $('dessin-sur').textContent = 'La phrase s\'est perdue en route 🙈';
      $('dessin-phrase').textContent = 'Redessine ce dessin à ta façon :';
      $('dessin-prompt-img').hidden = false;
      D.render($('dessin-prompt-canvas').getContext('2d'), p.draw);
    } else {
      $('dessin-sur').textContent = p && p.auto ? 'Dessine (phrase tirée au sort) :' : 'Dessine :';
      $('dessin-phrase').textContent = '« ' + (p ? p.text : '…') + ' »';
      $('dessin-prompt-img').hidden = true;
    }
    var inv = t.mode === 'invisible';
    $('fantome-info').hidden = !inv;
    if (memeEtape && editor) { majOutils(); return; }
    if (editor) editor.destroy();
    var old = $('canvas'), c = D.makeCanvas(); c.id = 'canvas'; c.setAttribute('aria-label', 'Zone de dessin');
    old.parentNode.replaceChild(c, old);
    var ancien = editor;
    editor = new D.Editor(c, { invisible: inv, onChange: majOutils, onLimit: function () { toast('Ton crayon est épuisé ! Trop de traits 😅', 'err'); }, son: Son.trait });
    if (ancien) { editor.tool = ancien.tool === 1 ? 0 : ancien.tool; editor.size = ancien.size; editor.color = ancien.color; }
    majOutils();
  }

  function envoyer(auto) {
    if (S.envoye || !S.task || !link) return;
    var t = S.task, msg = { t: 'submit', step: t.step };
    if (t.kind === 'draw') {
      if (!editor || (!auto && editor.empty())) return;
      msg.dessin = editor.data();
    } else {
      var txt = $('in-texte').value.trim();
      if (!auto && !txt) return;
      msg.texte = txt;
    }
    send(msg);
    S.envoye = true;
    if (auto) toast('Temps écoulé ! Ta copie est ramassée ⏰'); else { Son.envoi(); Son.vibre(25); }
    montrerAttente();
  }
  function montrerAttente() {
    show('attente');
    var t = S.task;
    $('btn-modifier').hidden = !t || t.ramasse || !S.envoye || !!S.demo && S.autoJusqua > (t ? t.step : 0);
    $('attente-apercu').hidden = true;
    if (t && t.kind === 'draw' && t.mode === 'invisible' && editor) {
      $('attente-titre').textContent = 'Voilà ce que tu as VRAIMENT dessiné 😱';
      $('attente-apercu').hidden = false;
      D.render($('attente-canvas').getContext('2d'), editor.data());
      $('attente-emoji').textContent = '👻';
    } else {
      $('attente-titre').textContent = ['C\'est envoyé !', 'Bien joué !', 'Chef-d\'œuvre envoyé !'][t ? t.step % 3 : 0];
      $('attente-emoji').textContent = ['📨', '🎉', '🖼️'][t ? t.step % 3 : 0];
    }
    $('attente-sous').textContent = 'On attend les autres artistes…';
    renderProg();
  }
  $('btn-modifier').onclick = function () {
    if (!S.task || S.task.ramasse) return;
    S.envoye = false;
    if (S.task.kind === 'draw') preparerDessin(true); else { preparerTexte(); }
  };

  /* ---------- révélation ---------- */
  function stopReplays() { replays.forEach(function (r) { r.stop(); }); replays = []; }
  function onRvDebut(m) {
    S.albums = (Array.isArray(m.albums) ? m.albums : []).slice(0, 32).map(function (a) {
      return { owner: String(a.owner), nom: L.cleanName(a.nom), av: L.isInt(a.av, 0, BC.AVATARS.length - 1) ? a.av : 0 };
    });
    S.nP = L.isInt(m.nP, 1, 99) ? m.nP : 1; S.nA = S.albums.length;
    S.cur = { a: -1, p: -1 };
    if (editor) { editor.destroy(); editor = null; }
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
    (S.pages[a] = S.pages[a] || [])[p] = page;
    S.likes[a + '.' + p] = page.likes;
    if (a !== S.cur.a) nouvelAlbum(a);
    stopReplays();
    S.cur = { a: a, p: p };
    // si on arrive en cours de route (reconnexion), on affiche les pages précédentes sans animation
    var fil = $('fil');
    for (var q = fil.children.length; q < p; q++) if (S.pages[a] && S.pages[a][q]) fil.appendChild(pageEl(a, q, S.pages[a][q], false));
    var n = pageEl(a, p, page, true);
    fil.appendChild(n);
    setTimeout(function () {
      // on garde si possible la page précédente (la consigne) visible au-dessus de la nouvelle
      var bas = n.offsetTop + n.offsetHeight, prev = n.previousElementSibling;
      var haut = prev ? prev.offsetTop - 6 : n.offsetTop - 6;
      if (bas - haut > fil.clientHeight) haut = bas - fil.clientHeight + 10;
      fil.scrollTo({ top: Math.max(0, haut), behavior: ECRAN ? 'auto' : 'smooth' });
    }, 30);
    Son.page();
    var bs = $('btn-suivant');
    bs.hidden = !S.hote;
    bs.textContent = p < S.nP - 1 ? 'Page suivante ▶' : (a < S.nA - 1 ? 'Carnet suivant ⏭' : 'Le palmarès ! 🏆');
    $('revele-info').textContent = S.hote ? 'C\'est toi qui tournes les pages 📖' : 'L\'hôte tourne les pages…';
    if (S.autoJusqua >= 99 && S.hote) {
      if (ECRAN === 'podium') setTimeout(function () { send({ t: 'next' }); }, 40);
      else if (ECRAN === 'revele' && a === 0 && p === 0) setTimeout(function () { send({ t: 'next' }); }, 500);
    }
  }
  function nouvelAlbum(a) {
    $('fil').textContent = '';
    var al = S.albums[a] || { nom: '?', av: 0, owner: '' };
    $('album-av').textContent = BC.AVATARS[al.av]; $('album-av').style.setProperty('--c', avColor(al.av));
    $('album-num').textContent = 'Carnet ' + (a + 1) + '/' + S.nA;
    $('album-titre').textContent = al.owner === S.me ? 'Ton carnet !' : 'Le carnet de ' + al.nom;
    var t = $('album-titre').parentNode.parentNode; t.classList.remove('entre'); void t.offsetWidth; t.classList.add('entre');
  }
  function pageEl(a, p, pg, anime) {
    var d = el('div', 'page ' + (pg.k === 'draw' ? 'p-dessin' : 'p-texte') + (pg.by === S.me ? ' moi' : '') + (anime ? ' arrive' : ''));
    var au = el('div', 'auteur');
    au.appendChild(avatarEl(pg.av));
    au.appendChild(el('b', '', pg.by === S.me ? 'Toi' : pg.nom));
    var verbe = p === 0 ? (pg.auto ? 'n\'a rien écrit, le hasard a choisi :' : 'a écrit :') : (pg.k === 'draw' ? 'a dessiné :' : 'a compris :');
    au.appendChild(el('small', '', verbe));
    d.appendChild(au);
    if (pg.missing) { d.appendChild(el('div', 'bulle-texte vide', pg.k === 'draw' ? 'Le dessin s\'est perdu en route 🙈' : 'Page sautée 🙈')); return d; }
    if (pg.k === 'text') { d.appendChild(el('div', 'bulle-texte', pg.text)); return d; }
    var cadre = el('div', 'cadre-dessin carte-dessin');
    var c = D.makeCanvas(); cadre.appendChild(c);
    d.appendChild(cadre);
    var lk = el('button', 'like'); lk.setAttribute('data-k', a + '.' + p);
    lk.onclick = function () {
      if (pg.by === S.me) { toast('Liker son propre dessin ? Bien tenté 😏'); return; }
      var k = a + '.' + p; S.mesLikes[k] = !S.mesLikes[k];
      send({ t: 'like', a: a, p: p }); Son.pop(); Son.vibre(15); majLike(a, p);
    };
    d.appendChild(lk);
    majLikeBtn(lk, a, p, pg);
    if (anime) replays.push(D.replay(c, pg.draw, { duree: REPLAY_MS || undefined }));
    else D.render(c.getContext('2d'), pg.draw);
    return d;
  }
  function majLikeBtn(b, a, p, pg) {
    var k = a + '.' + p, n = S.likes[k] || 0, moi = !!S.mesLikes[k];
    b.textContent = (moi ? '❤️ ' : '🤍 ') + n;
    b.classList.toggle('on', moi);
    if (pg && pg.by === S.me) b.classList.add('perso');
  }
  function majLike(a, p) {
    Array.prototype.forEach.call(document.querySelectorAll('.like[data-k="' + a + '.' + p + '"]'), function (b) { majLikeBtn(b, a, p, null); });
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
  function telecharger(a) {
    var al = S.albums[a], pages = S.pages[a];
    if (!al || !pages || !pages.length) { toast('Rien à télécharger pour l\'instant'); return; }
    try {
      var c = D.albumCanvas({ nom: al.nom, av: al.av, pages: pages.filter(Boolean) });
      c.toBlob(function (blob) {
        if (!blob) { toast('Export impossible 😕', 'err'); return; }
        var u = URL.createObjectURL(blob), lien = el('a');
        lien.href = u;
        lien.download = 'bouche-a-crayon-' + (al.nom.normalize('NFD').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'carnet') + '.png';
        document.body.appendChild(lien); lien.click(); lien.remove();
        setTimeout(function () { URL.revokeObjectURL(u); }, 5000);
        toast('Carnet téléchargé 📥');
      }, 'image/png');
    } catch (er) { toast('Export impossible 😕', 'err'); }
  }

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
      D.render(cv.getContext('2d'), pg.draw);
      var inf = el('div', 'marche-info'); inf.appendChild(avatarEl(pg.av)); inf.appendChild(el('b', '', pg.nom)); inf.appendChild(el('span', 'nlikes', '❤️ ' + (L.isInt(t.n, 0, 99) ? t.n : 0)));
      c.appendChild(inf);
      pod.appendChild(c);
    });
    if (!ok) pod.appendChild(el('p', 'vide-podium', 'Personne n\'a liké de dessin… vous êtes durs ! 😅 (La prochaine fois, tapez sur 🤍 pendant la révélation.)'));
    var px = $('prix'); px.textContent = '';
    (Array.isArray(m.prix) ? m.prix.slice(0, 8) : []).forEach(function (p) {
      var j = joueur(p.id); if (!j) return;
      var c = el('div', 'prix-carte');
      c.appendChild(el('span', 'prix-emoji', L.cleanText(p.emoji, 4)));
      var tx = el('div'); tx.appendChild(el('b', '', L.cleanText(p.titre, 40)));
      var qui = el('span', 'qui'); qui.appendChild(avatarEl(j.av)); qui.appendChild(el('span', '', j.nom)); tx.appendChild(qui);
      tx.appendChild(el('small', '', L.cleanText(p.detail, 60)));
      c.appendChild(tx);
      px.appendChild(c);
    });
    var la = $('liste-albums'); la.textContent = '';
    S.albums.forEach(function (al, a) {
      var li = el('li');
      li.appendChild(avatarEl(al.av)); li.appendChild(el('span', 'nom', al.owner === S.me ? 'Ton carnet' : 'Carnet de ' + al.nom));
      var b = el('button', 'btn petit', '📥 PNG'); b.onclick = function () { telecharger(a); };
      li.appendChild(b); la.appendChild(li);
    });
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
  initAccueil(); initLobby(); initOutils(); initReactions(); majSon();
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
