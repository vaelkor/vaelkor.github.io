/* Mytho — interface. Tout texte venant d'un joueur passe par textContent. */
(function () {
  'use strict';
  var IM = window.IM, L = IM.L, Son = IM.Son;
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }
  var Q = new URLSearchParams(location.search);
  var DEMO = Q.get('demo') === '1', TEST = Q.get('test') === '1', ECRAN = Q.get('ecran') || '';
  var AUTOJEU = Q.get('autojeu') === '1';

  /* ---------- profil local (pseudo + avatar, juste sur cet appareil) ---------- */
  var prof = { nom: '', av: Math.floor(Math.random() * IM.AVATARS.length) };
  try { var pj = JSON.parse(localStorage.getItem('mytho-profil') || 'null'); if (pj && typeof pj.nom === 'string') prof.nom = pj.nom.slice(0, 16); if (pj && L.isInt(pj.av, 0, IM.AVATARS.length - 1)) prof.av = pj.av; } catch (e) { /* */ }
  if (Q.get('nom')) prof.nom = Q.get('nom').slice(0, 16);
  function saveProf() { try { localStorage.setItem('mytho-profil', JSON.stringify(prof)); } catch (e) { /* */ } }

  /* ---------- état ---------- */
  var S = {
    role: null, code: null, me: null, hote: false, liste: [], reglages: L.DEFAULTS, phase: 'accueil', ecran: 'accueil',
    manche: 0, nbManches: 3, compte: null, carte: null, parole: null, debat: null, vote: null, monVote: null, prets: [], pretsVote: [],
    deadline: 0, total: 0, vu: 0, dejaConnecte: false, byeRecu: false, fini: false, tentatives: 0,
    local: false, conns: {}, cartes: {}, lseq: 0, voteSecret: false, file: null, auto: AUTOJEU || !!ECRAN, flip: false
  };
  window.__mytho = { S: S, host: function () { return host; } };
  var link = null, host = null, net = null, bots = [];

  /* ---------- utilitaires ---------- */
  var ECRANS = ['accueil', 'lobby', 'carte', 'passe', 'indices', 'debat', 'vote', 'revele', 'devine', 'bilan', 'podium', 'message', 'connexion', 'tests'];
  var EN_JEU = { carte: 1, passe: 1, indices: 1, debat: 1, vote: 1, revele: 1, devine: 1, bilan: 1 };
  function show(n) {
    ECRANS.forEach(function (x) { $('ecr-' + x).hidden = x !== n; });
    $('hud').hidden = !EN_JEU[n];
    $('btn-mon-mot').hidden = S.local || !S.carte || n === 'carte' || n === 'passe' || n === 'bilan';
    if (S.ecran !== n) window.scrollTo(0, 0);
    S.ecran = n; document.body.setAttribute('data-ecran', n);
    Array.prototype.forEach.call(document.querySelectorAll('.hote-seul'), function (b) { b.hidden = !S.hote; });
  }
  function toast(t, type) {
    var d = el('div', 'toast ' + (type || ''), t);
    $('toasts').appendChild(d);
    setTimeout(function () { d.classList.add('out'); }, 2800);
    setTimeout(function () { d.remove(); }, 3300);
  }
  function joueur(id) { for (var i = 0; i < S.liste.length; i++) if (S.liste[i].id === id) return S.liste[i]; return null; }
  function nomDe(id) { var j = joueur(id); return j ? j.nom : '???'; }
  function avColor(av) { return IM.AV_COULEURS[av % IM.AV_COULEURS.length]; }
  function avatarEl(av, cls) { var s = el('span', 'av ' + (cls || ''), IM.AVATARS[av] || '❓'); s.style.setProperty('--c', avColor(av)); return s; }
  function avDe(id, cls) { var j = joueur(id); return avatarEl(j ? j.av : 0, cls); }
  function qui(id, cls) { var s = el('span', 'qui ' + (cls || '')); s.appendChild(avDe(id)); s.appendChild(el('b', '', nomDe(id))); return s; }
  function pts(n) { return n + (n > 1 ? ' pts' : ' pt'); }
  function fmtT(s) { if (!s) return '∞ illimité'; return s < 60 ? s + ' s' : Math.floor(s / 60) + ' min' + (s % 60 ? ' ' + (s % 60) + ' s' : ''); }
  function send(o) { if (link) link.send(o); }
  function sendAs(pid, o) { var c = S.conns[pid]; if (c && host) { var s = JSON.stringify(o); setTimeout(function () { if (host) host.onData(c, s); }, 0); } }
  function jetonPour(code) {
    var k = 'mytho-jeton-' + code, t = null;
    try { t = sessionStorage.getItem(k); } catch (e) { /* */ }
    if (!t || !/^[a-z0-9]{8,40}$/i.test(t)) {
      t = ''; for (var i = 0; i < 20; i++) t += 'abcdefghijkmnopqrstuvwxyz23456789'[Math.floor(Math.random() * 33)];
      try { sessionStorage.setItem(k, t); } catch (e) { /* */ }
    }
    return t;
  }
  function lienSalle() { return location.origin + location.pathname + '?salle=' + S.code; }
  function setChrono(reste, total) {
    S.deadline = reste ? Date.now() + reste : 0; S.total = total || 0;
    $('chrono').hidden = !reste;
    majChrono();
  }
  var dernierTic = -1;
  function majChrono() {
    if (!S.deadline) return;
    var r = Math.max(0, S.deadline - Date.now()), s = Math.ceil(r / 1000);
    $('chrono-txt').textContent = Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2);
    $('chrono-barre').style.transform = 'scaleX(' + (S.total ? Math.max(0, Math.min(1, r / S.total)) : 0) + ')';
    $('chrono').classList.toggle('urgent', s <= 5);
    if (s <= 5 && s > 0 && s !== dernierTic && (S.ecran === 'vote' || (S.ecran === 'indices' && monTour()))) { dernierTic = s; Son.tic(); }
  }
  setInterval(majChrono, 200);
  function vivant(id) { var j = joueur(id); return j && j.vivant && !j.out; }
  function monTour() { var p = S.parole; return !!(p && p.ordre[p.cur] === S.me); }

  /* ---------- accueil ---------- */
  function initAccueil() {
    var grid = $('avatars');
    IM.AVATARS.forEach(function (a, i) {
      var b = el('button', 'av-choix', a);
      b.type = 'button'; b.setAttribute('role', 'option'); b.setAttribute('aria-label', 'Avatar ' + a);
      b.style.setProperty('--c', avColor(i));
      b.onclick = function () { prof.av = i; saveProf(); majAvatar(); Son.clic(); grid.classList.remove('ouvert'); };
      grid.appendChild(b);
    });
    $('in-nom').value = prof.nom;
    $('in-nom').oninput = function () { prof.nom = this.value.slice(0, 16); saveProf(); };
    $('btn-avatar').onclick = function () { grid.classList.toggle('ouvert'); };
    $('btn-avatar-hasard').onclick = function () { prof.av = Math.floor(Math.random() * IM.AVATARS.length); saveProf(); majAvatar(); Son.pop(); };
    majAvatar();
    $('btn-creer').onclick = function () { if (nomOk()) creer(); };
    $('in-code').oninput = function () { this.value = this.value.toUpperCase().replace(/[^A-Z]/g, '').replace(/[IO]/g, '').slice(0, 5); };
    $('in-code').onkeydown = function (e) { if (e.key === 'Enter') $('btn-rejoindre').click(); };
    $('btn-rejoindre').onclick = function () {
      var c = $('in-code').value.toUpperCase();
      if (!IM.Net.validCode(c)) { toast('Le code fait 5 lettres 😉', 'err'); return; }
      if (nomOk()) rejoindre(c);
    };
    $('btn-local').onclick = function () { if (!prof.nom.trim()) prof.nom = 'Joueur 1'; demarrerLocal(); };
    $('btn-demo').onclick = function () { location.href = location.pathname + '?demo=1'; };
    $('btn-autre').onclick = function () { history.replaceState(null, '', location.pathname); $('bloc-rejoindre-lien').hidden = true; $('bloc-actions').hidden = false; };
  }
  function majAvatar() {
    $('btn-avatar').textContent = IM.AVATARS[prof.av];
    $('btn-avatar').style.setProperty('--c', avColor(prof.av));
    Array.prototype.forEach.call($('avatars').children, function (b, i) { b.classList.toggle('choisi', i === prof.av); b.setAttribute('aria-selected', i === prof.av); });
  }
  function nomOk() {
    var n = L.cleanText(prof.nom, 16);
    if (!n) { toast('Choisis un pseudo d\'abord 😉', 'err'); $('in-nom').focus(); $('in-nom').classList.add('secoue'); setTimeout(function () { $('in-nom').classList.remove('secoue'); }, 500); return false; }
    return true;
  }

  /* ---------- aide ---------- */
  function ouvrirAide() { var d = $('aide'); if (d.showModal) d.showModal(); else d.setAttribute('open', ''); Son.page(); }
  $('btn-aide').onclick = ouvrirAide; $('btn-aide2').onclick = ouvrirAide;
  $('aide-fermer').onclick = function () { var d = $('aide'); if (d.close) d.close(); else d.removeAttribute('open'); };
  $('aide').addEventListener('click', function (e) { if (e.target === this && this.close) this.close(); });

  /* ---------- hôte ---------- */
  function creer(codeForce) {
    if (!IM.Net.dispo()) return message('📡', 'Réseau indisponible', 'La bibliothèque réseau n\'a pas pu se charger.');
    var code = codeForce || IM.Net.genCode();
    saveProf();
    show('connexion'); $('cnx-titre').textContent = 'On ouvre ta salle…'; $('cnx-texte').textContent = 'Réservation d\'un code tout neuf.';
    net = IM.Net.host(code, {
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
  function demarrerHote(code, envoiExterne, opts) {
    opts = opts || {};
    S.role = 'hote'; S.code = code;
    var hc = opts.local ? 'l0' : 'local';
    host = L.createHost({
      code: code, local: !!opts.local, hostConn: hc, settings: opts.settings, heartbeat: !opts.local,
      send: function (id, str) {
        if (id === hc) setTimeout(function () { recevoir(str); }, 0);
        else if (opts.local) setTimeout(function () { recevoirLocal(id, str); }, 0);
        else if (envoiExterne) envoiExterne(id, str);
        else if (net) net.send(id, str);
      },
      close: function (id) { if (opts.local) return; if (envoiExterne) envoiExterne(id, null); else if (net) net.close(id); }
    });
    host.onConnect(hc);
    link = { send: function (o) { var s = JSON.stringify(o); setTimeout(function () { if (host) host.onData(hc, s); }, 0); }, close: function () {} };
    send({ t: 'hello', nom: prof.nom || 'Toi', av: prof.av, jeton: opts.local ? undefined : jetonPour(code) });
    window.addEventListener('beforeunload', function (e) {
      if (S.fini || DEMO || S.local) return;
      if (S.phase !== 'lobby' || S.liste.length > 1) { e.preventDefault(); e.returnValue = ''; }
    });
    window.addEventListener('pagehide', function () { if (host && !DEMO && !S.local) host.bye(); });
  }

  /* ---------- un seul téléphone (aucun réseau) ---------- */
  function demarrerLocal(noms) {
    S.local = true; S.voteSecret = false;
    saveProf();
    demarrerHote('LOCAL', null, { local: true, settings: { tIndice: 0, tDebat: 90, tVote: 0, max: 16 } });
    (noms || []).forEach(function (n) { ajouterLocal(n); });
  }
  function ajouterLocal(nom) {
    if (!host || host.phase !== 'lobby') return;
    if (S.liste.length >= L.MAX_PLAYERS) { toast('16 joueurs max !', 'err'); return; }
    var cid = 'l' + (++S.lseq);
    host.onConnect(cid);
    host.onData(cid, JSON.stringify({ t: 'hello', nom: nom, av: (S.lseq * 5 + prof.av + 1) % IM.AVATARS.length }));
  }
  function recevoirLocal(cid, str) {
    var m; try { m = JSON.parse(str); } catch (e) { return; }
    if (m.t === 'welcome') S.conns[m.id] = cid;
    else if (m.t === 'carte' && typeof m.pour === 'string') S.cartes[m.pour] = m;
  }
  function connDe(pid) { return S.conns[pid]; }

  /* ---------- démo locale (bots, aucun réseau) ---------- */
  var NOMS_BOTS = ['Agent Croquette', 'Loupiote', 'Mme Soupçon', 'Fouineur', 'Cap\'tain Doute', 'Pistache', 'Mr Alibi', 'Commissaire Mou', 'Zigzag', 'Biscotte', 'Pixelle', 'Bluffy', 'Sourcil', 'Calepin', 'Inspectrice Wifi'];
  function demo() {
    var n = Math.max(2, Math.min(15, +Q.get('joueurs') || 5));
    if (!prof.nom) prof.nom = 'Toi';
    var rapide = !!ECRAN;
    if (ECRAN === 'revele') L.REVEAL_MS = 600000; // on fige la révélation pour la capture d'écran
    if (ECRAN === 'passe') { demarrerLocal(['Léa', 'Sami', 'Noé', 'Inès']); setTimeout(function () { send({ t: 'start' }); }, 300); return; }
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
      var b = IM.Bots.createBot({
        nom: NOMS_BOTS[i % NOMS_BOTS.length], av: (i * 7 + 3) % IM.AVATARS.length === prof.av ? (i * 7 + 4) % IM.AVATARS.length : (i * 7 + 3) % IM.AVATARS.length,
        send: function (o) { var s = JSON.stringify(o); setTimeout(function () { if (host) host.onData(id, s); }, 20 + Math.random() * 40); },
        setT: function (f, ms) { return setTimeout(f, ms); },
        presse: true,
        delai: function (k) {
          if (rapide) return 80 + Math.random() * 300;
          return { carte: 1500 + Math.random() * 4000, indice: 2500 + Math.random() * 5000, debat: 8000 + Math.random() * 25000, vote: 3000 + Math.random() * 9000, devine: 4000 }[k] || 2000;
        }
      });
      bots[i] = b;
      setTimeout(function () { b.hello(); }, 150 + i * 100);
    })(i);
    if (ECRAN) setTimeout(scenario, 200 + n * 100 + 300);
  }
  function scenario() {
    if (ECRAN === 'lobby') { S.auto = false; return; }
    var r = { manches: ECRAN === 'podium' ? 1 : 2, tIndice: 30, tDebat: 60, tVote: 30 };
    if (L.MODES[Q.get('mode')]) r.mode = Q.get('mode');
    send({ t: 'settings', r: r });
    setTimeout(function () { send({ t: 'start' }); }, 50);
  }
  function stop(ecran) { return ECRAN === ecran; }
  // jeu automatique (mode ?autojeu=1 pour les tests P2P, ou ?ecran=… pour aller vite à un écran)
  function auto(quand, fn, ms) { if (S.auto && !stop(quand)) setTimeout(fn, ms === undefined ? 300 + Math.random() * 400 : ms); }

  /* ---------- invité ---------- */
  function rejoindre(code) {
    if (!IM.Net.dispo()) return message('📡', 'Réseau indisponible', 'La bibliothèque réseau n\'a pas pu se charger.');
    S.role = 'invite'; S.code = code; saveProf();
    show('connexion'); $('cnx-titre').textContent = 'Connexion à la salle ' + code + '…'; $('cnx-texte').textContent = 'On frappe à la porte.';
    connecter();
    setInterval(function () {
      if (S.role === 'invite' && link && S.vu && !S.fini && Date.now() - S.vu > 15000) { S.vu = 0; try { link.close(); } catch (e) { /* */ } link = null; perdu(); }
    }, 3000);
  }
  function connecter() {
    var n = net = IM.Net.join(S.code, {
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
    message('🕳️', 'L\'hôte a quitté la partie', 'Sans l\'hôte, la salle s\'est volatilisée (suspect, non ?). Créez-en une nouvelle pour continuer l\'enquête !');
  }
  function message(emoji, titre, texte) {
    S.fini = true;
    $('msg-emoji').textContent = emoji; $('msg-titre').textContent = titre; $('msg-texte').textContent = texte;
    show('message'); Son.oups();
  }
  $('msg-btn').onclick = function () { location.href = location.pathname; };
  $('cnx-annuler').onclick = function () { location.href = location.pathname; };

  /* ---------- réception des messages de l'hôte ---------- */
  function ids(a) { return Array.isArray(a) ? a.slice(0, 32).map(String) : []; }
  function cleanIndices(a) {
    return (Array.isArray(a) ? a.slice(0, 400) : []).map(function (x) {
      return { id: String(x && x.id), texte: L.cleanText(x && x.texte, L.MAX_INDICE), tour: L.isInt(x && x.tour, 0, 999) ? x.tour : 0, passe: x && x.passe ? String(x.passe) : '', vocal: !!(x && x.vocal) };
    });
  }
  function recevoir(str) {
    var m;
    if (typeof str !== 'string' || str.length > 200000) return;
    try { m = JSON.parse(str); } catch (e) { return; }
    if (!m || typeof m.t !== 'string') return;
    S.vu = Date.now();
    switch (m.t) {
      case 'ping': send({ t: 'pong' }); break;
      case 'welcome':
        S.me = String(m.id); S.hote = !!m.hote; S.dejaConnecte = true;
        if (S.local) S.conns[S.me] = 'l0';
        if (typeof m.jeton === 'string' && !S.local) { try { sessionStorage.setItem('mytho-jeton-' + S.code, m.jeton); } catch (e) { /* */ } }
        $('chip-salle').hidden = false; $('chip-salle').textContent = S.local ? '📱 Un seul tel' : S.demo ? '🤖 Démo' : 'Salle ' + S.code;
        if (S.role === 'invite' && !DEMO) history.replaceState(null, '', location.pathname + '?salle=' + S.code);
        break;
      case 'etat': onEtat(m); break;
      case 'carte': onCarte(m); break;
      case 'pret': S.prets = ids(m.ids); renderPrets(); break;
      case 'prets': S.pretsVote = ids(m.ids); renderPretsVote(); break;
      case 'parole': onParole(m); break;
      case 'refus': onRefus(m.code); break;
      case 'debat': onDebat(m); break;
      case 'vote': onVote(m); break;
      case 'avote': if (S.vote) { S.vote.ont = ids(m.ont); renderOntVote(); } break;
      case 'egalite': onEgalite(m); break;
      case 'revele': onRevele(m); break;
      case 'devine': onDevine(m); break;
      case 'bilan': onBilan(m); break;
      case 'podium': onPodium(m); break;
      case 'kicked': S.fini = true; try { sessionStorage.removeItem('mytho-jeton-' + S.code); } catch (e) { /* */ } message('🚫', 'Tu as été exclu·e', 'L\'hôte t\'a retiré·e de la salle.'); break;
      case 'bye': S.byeRecu = true; if (S.role === 'invite') hotePart(); break;
      case 'err': onErr(m.code); break;
    }
  }
  function onErr(code) {
    var E = {
      encours: ['🎬', 'La partie a déjà commencé', 'Attends la prochaine partie, ou demande à l\'hôte de revenir au salon.'],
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
      return { id: String(j.id), nom: L.cleanName(j.nom), av: L.isInt(j.av, 0, IM.AVATARS.length - 1) ? j.av : 0, on: !!j.on, hote: !!j.hote, out: !!j.out,
        vivant: j.vivant !== false, pts: L.isInt(j.pts, 0, 9999) ? j.pts : 0 };
    });
    S.reglages = L.cleanSettings(L.DEFAULTS, m.reglages);
    var phaseAvant = S.phase;
    S.phase = String(m.phase);
    S.manche = L.isInt(m.manche, 0, 99) ? m.manche : 0;
    S.nbManches = L.isInt(m.nbManches, 1, 10) ? m.nbManches : 3;
    if (m.compte && typeof m.compte === 'object') S.compte = { imp: +m.compte.imp || 0, fant: +m.compte.fant || 0, civ: +m.compte.civ || 0 };
    majHud();
    if (S.phase === 'lobby') {
      if (S.ecran !== 'lobby') entrerLobby();
      else if (S.liste.length > avant) Son.joueur();
      renderLobby();
    } else {
      if (S.ecran === 'indices') renderParole();
      if (S.ecran === 'debat') renderDebat();
      if (S.ecran === 'vote') renderOntVote();
    }
    if (phaseAvant === 'lobby' && S.phase !== 'lobby') { S.carte = null; S.cartes = {}; }
  }
  function majHud() {
    $('hud-manche').textContent = 'Manche ' + S.manche + '/' + S.nbManches;
    var c = S.compte, t = [];
    if (c) {
      t.push(c.imp + ' 🎭');
      if (c.fant) t.push(c.fant + ' 👻');
      var vivants = S.liste.filter(function (j) { return j.vivant && !j.out; }).length;
      t.push(vivants + ' en jeu');
    }
    $('hud-info').textContent = t.join(' · ');
  }

  /* ---------- salon ---------- */
  function entrerLobby() {
    S.carte = null; S.parole = null; S.vote = null; S.file = null; S.cartes = {};
    show('lobby');
    $('salon-haut').hidden = !!S.local;
    $('lobby-code').textContent = S.demo ? 'DÉMO' : S.code;
    $('btn-copier').hidden = $('btn-qr').hidden = !!S.demo;
    $('btn-partager').hidden = !!S.demo || !navigator.share;
    $('ajout-local').hidden = !S.local;
    $('lbl-max').hidden = !!S.local;
    $('lbl-vote-secret').hidden = !S.local;
    document.querySelector('.mode[data-mode="vocal"]').hidden = !!S.local;
    $('chrono').hidden = true; S.deadline = 0;
  }
  function remplirSelect(id, vals, fmt) { var s = $(id); s.textContent = ''; vals.forEach(function (v) { s.appendChild(new Option(fmt(v), v)); }); }
  function initLobby() {
    remplirSelect('r-imp', [0, 1, 2, 3, 4], function (v) { return v ? String(v) : 'Auto'; });
    remplirSelect('r-fant', [-1, 0, 1, 2, 3], function (v) { return v < 0 ? 'Auto' : v ? String(v) : 'Aucun'; });
    remplirSelect('r-manches', [1, 2, 3, 4, 5, 6, 8, 10], function (v) { return v + ' manche' + (v > 1 ? 's' : ''); });
    remplirSelect('r-tindice', L.T_INDICE, fmtT);
    remplirSelect('r-tdebat', L.T_DEBAT, fmtT);
    remplirSelect('r-tvote', L.T_VOTE, fmtT);
    var mx = []; for (var i = L.MIN_PLAYERS; i <= L.MAX_PLAYERS; i++) mx.push(i);
    remplirSelect('r-max', mx, String);
    IM.THEMES.forEach(function (t) {
      var b = el('button', 'theme', t.emoji + ' ' + t.nom);
      b.type = 'button'; b.setAttribute('data-theme', t.id); b.setAttribute('aria-pressed', 'true');
      b.onclick = function () {
        if (!S.hote) return;
        var cur = S.reglages.themes.length ? S.reglages.themes.slice() : IM.THEMES.map(function (x) { return x.id; });
        var k = cur.indexOf(t.id);
        if (k >= 0) cur.splice(k, 1); else cur.push(t.id);
        if (!cur.length) { toast('Garde au moins un thème 😉', 'err'); return; }
        send({ t: 'settings', r: { themes: cur } }); Son.clic();
      };
      $('themes').appendChild(b);
    });
    $('btn-themes-tous').onclick = function () { if (S.hote) send({ t: 'settings', r: { themes: [] } }); };
    function envoieReglages() {
      if (!S.hote) return;
      send({ t: 'settings', r: { niveau: $('r-niveau').value, imp: +$('r-imp').value, fant: +$('r-fant').value, manches: +$('r-manches').value,
        tIndice: +$('r-tindice').value, tDebat: +$('r-tdebat').value, tVote: +$('r-tvote').value, tours: +$('r-tours').value, max: +$('r-max').value, secret: $('r-secret').checked } });
    }
    ['r-niveau', 'r-imp', 'r-fant', 'r-manches', 'r-tindice', 'r-tdebat', 'r-tvote', 'r-tours', 'r-max', 'r-secret'].forEach(function (id) { $(id).onchange = envoieReglages; });
    $('r-vote-secret').onchange = function () { S.voteSecret = this.checked; };
    Array.prototype.forEach.call(document.querySelectorAll('.mode'), function (b) {
      b.onclick = function () { if (S.hote) { send({ t: 'settings', r: { mode: b.getAttribute('data-mode') } }); Son.clic(); } };
    });
    $('btn-lancer').onclick = function () { send({ t: 'start' }); };
    $('ajout-local').onsubmit = function (e) {
      e.preventDefault();
      var n = L.cleanText($('in-local').value, 16);
      if (!n) { toast('Écris un prénom 😉', 'err'); return; }
      ajouterLocal(n); $('in-local').value = ''; $('in-local').focus(); Son.pop();
    };
    $('btn-copier').onclick = function () {
      var u = lienSalle();
      if (navigator.clipboard) navigator.clipboard.writeText(u).then(function () { toast('Lien copié ! Envoie-le à tes suspects 📋'); }, function () { window.prompt('Copie ce lien :', u); });
      else window.prompt('Copie ce lien :', u);
    };
    $('btn-partager').onclick = function () { navigator.share({ title: 'Mytho', text: 'Viens jouer à Mytho (qui est l\'imposteur ?) ! Salle ' + S.code, url: lienSalle() }).catch(function () {}); };
    $('btn-qr').onclick = function () {
      var b = $('qr-boite');
      b.hidden = !b.hidden;
      if (!b.hidden) IM.drawQR($('qr'), lienSalle(), 6);
    };
    $('btn-quitter-lobby').onclick = quitter;
    $('btn-quitter-fin').onclick = quitter;
  }
  function quitter() {
    if (S.role === 'hote' && !S.demo && !S.local && S.liste.length > 1 && !window.confirm('Fermer la salle pour tout le monde ?')) return;
    S.fini = true;
    if (host && !S.local) host.bye();
    setTimeout(function () { try { if (link) link.close(); if (net && net.destroy) net.destroy(); } catch (e) { /* */ } location.href = location.pathname; }, 150);
  }
  function renderLobby() {
    var ul = $('lobby-joueurs'); ul.textContent = '';
    S.liste.forEach(function (j) {
      var li = el('li', 'joueur' + (j.id === S.me ? ' moi' : '') + (j.on ? '' : ' absent'));
      li.appendChild(avatarEl(j.av));
      li.appendChild(el('span', 'nom', j.nom));
      if (j.hote && !S.local) li.appendChild(el('span', 'badge', '👑'));
      if (j.id === S.me && !S.local) li.appendChild(el('span', 'badge moi-b', 'toi'));
      if (S.hote && j.id !== S.me) {
        var k = el('button', 'kick', S.local ? '✕' : '🚫');
        k.title = S.local ? 'Retirer' : 'Exclure'; k.setAttribute('aria-label', (S.local ? 'Retirer ' : 'Exclure ') + j.nom);
        k.onclick = function () {
          if (S.local) { var c = connDe(j.id); if (c && host) host.onClose(c); return; }
          if (window.confirm('Exclure ' + j.nom + ' de la salle ?')) send({ t: 'kick', id: j.id });
        };
        li.appendChild(k);
      }
      ul.appendChild(li);
    });
    $('lobby-compte').textContent = S.liste.length;
    var n = S.liste.length;
    $('lobby-min').textContent = n < 3 ? 'Encore ' + (3 - n) + ' joueur' + (3 - n > 1 ? 's' : '') + ' minimum' : (S.local ? 'Prêts à jouer !' : 'max ' + S.reglages.max);
    var r = S.reglages, chaos = r.mode === 'chaos';
    Array.prototype.forEach.call(document.querySelectorAll('.mode'), function (b) {
      var on = b.getAttribute('data-mode') === r.mode;
      b.classList.toggle('actif', on); b.setAttribute('aria-checked', on); b.disabled = !S.hote;
    });
    $('r-niveau').value = r.niveau; $('r-imp').value = r.imp; $('r-fant').value = r.fant; $('r-manches').value = r.manches;
    $('r-tindice').value = r.tIndice; $('r-tdebat').value = r.tDebat; $('r-tvote').value = r.tVote; $('r-tours').value = r.tours; $('r-max').value = r.max; $('r-secret').checked = r.secret;
    $('r-vote-secret').checked = S.voteSecret;
    ['r-niveau', 'r-imp', 'r-fant', 'r-manches', 'r-tindice', 'r-tdebat', 'r-tvote', 'r-tours', 'r-max', 'r-secret', 'r-vote-secret'].forEach(function (id) {
      $(id).disabled = !S.hote || (chaos && /r-(imp|fant|tindice|tdebat|tvote)$/.test(id));
    });
    $('r-tindice').closest('label').hidden = !!S.local || r.mode === 'vocal';
    $('r-tvote').closest('label').hidden = !!S.local;
    var th = r.themes.length ? r.themes : null;
    Array.prototype.forEach.call($('themes').children, function (b) {
      var on = !th || th.indexOf(b.getAttribute('data-theme')) >= 0;
      b.classList.toggle('actif', on); b.setAttribute('aria-pressed', on); b.disabled = !S.hote;
    });
    $('btn-themes-tous').hidden = !S.hote || !th;
    $('reglages-qui').textContent = S.hote ? '' : '(choisis par l\'hôte)';
    var c = L.roleCounts(Math.max(3, n), r), nb = L.eligibles(r).length;
    $('reglages-resume').textContent = '📚 ' + nb + ' paires de mots dispo · à ' + Math.max(3, n) + ' joueurs : ' + c.imp + ' imposteur' + (c.imp > 1 ? 's' : '') +
      (c.fant ? ' + ' + c.fant + ' fantôme' + (c.fant > 1 ? 's' : '') : '') + ' contre ' + c.civ + ' civils.';
    $('btn-lancer').hidden = !S.hote;
    $('btn-lancer').disabled = n < 3;
    $('btn-lancer').textContent = n < 3 ? 'Il faut 3 joueurs minimum 👥' : 'Lancer l\'enquête 🔎';
    $('attente-hote').hidden = S.hote;
    if (S.hote && S.auto && Q.get('attendre') && n >= +Q.get('attendre') && !S.autoLance) {
      S.autoLance = true;
      send({ t: 'settings', r: { manches: 1, tIndice: 20, tDebat: 30, tVote: 20 } });
      setTimeout(function () { send({ t: 'start' }); }, 400);
    }
  }

  /* ---------- carte secrète ---------- */
  function texteRole(c) {
    if (c.role === 'fantome') return { role: '👻 Tu es le FANTÔME', mot: 'Aucun mot !', info: 'Bluffe avec des indices vagues. Si on t\'élimine, tu pourras deviner le mot des civils pour gagner.' };
    if (c.role === 'imposteur') return { role: '🎭 Tu es l\'IMPOSTEUR', mot: c.mot, info: 'Ton mot est proche de celui des autres, mais pas pareil. Fonds-toi dans la masse !' };
    if (c.role === 'civil') return { role: '😇 Tu es CIVIL', mot: c.mot, info: 'Un mytho se cache parmi vous. Donne un indice malin, sans trop en dire.' };
    return { role: 'Ton mot secret', mot: c.mot, info: 'Attention : l\'imposteur ne sait pas qu\'il en est un… et ça pourrait être toi 👀' };
  }
  function cleanCarte(m) {
    var role = m.role === 'fantome' || m.role === 'imposteur' || m.role === 'civil' ? m.role : null;
    return { mot: typeof m.mot === 'string' ? L.cleanRaw(m.mot, 40) : null, role: role, theme: L.cleanRaw(m.theme, 40), manche: L.isInt(m.manche, 0, 99) ? m.manche : 0 };
  }
  function onCarte(m) {
    var c = cleanCarte(m);
    if (S.local) { S.cartes[m.pour] = m; if (!S.file || S.file.type !== 'carte' || S.file.manche !== c.manche) setTimeout(function () { lancerFileCartes(c.manche); }, 60); return; }
    var nouvelle = !S.carte || S.carte.manche !== c.manche;
    S.carte = c;
    if (S.phase !== 'carte' && !nouvelle) return; // simple resynchro en cours de manche
    if (S.phase !== 'carte') return;
    afficherCarte(c, null);
    Son.mystere(); Son.vibre(30);
    auto('carte', function () { if (S.phase === 'carte') send({ t: 'pret' }); });
    if (stop('carte') && Q.get('flip') === '1') setTimeout(function () { retourner(true); }, 500);
  }
  function afficherCarte(c, pourQui) {
    show('carte');
    var t = texteRole(c);
    $('carte3d').classList.remove('retournee'); S.flip = false;
    $('carte3d').classList.toggle('fantome', c.role === 'fantome');
    $('carte-role').textContent = t.role; $('carte-mot').textContent = t.mot; $('carte-info').textContent = t.info;
    $('carte-theme').textContent = 'Manche ' + c.manche + ' · thème : ' + (c.theme || '?');
    $('carte-titre').textContent = pourQui ? 'La carte de ' + nomDe(pourQui) + ' 🤫' : 'Ton mot secret 🤫';
    var k = S.compte;
    $('carte-compte').textContent = k ? 'Cette manche : ' + k.imp + ' imposteur' + (k.imp > 1 ? 's' : '') + (k.fant ? ' · ' + k.fant + ' fantôme' + (k.fant > 1 ? 's' : '') : '') + ' · ' + k.civ + ' civils' : '';
    $('btn-pret').disabled = false;
    $('btn-pret').textContent = 'C\'est mémorisé ✅';
    renderPrets();
  }
  function retourner(force) {
    S.flip = force === undefined ? !S.flip : force;
    $('carte3d').classList.toggle('retournee', S.flip);
    Son.flip(); Son.vibre(15);
  }
  $('carte3d').onclick = function () { retourner(); };
  $('btn-pret').onclick = function () {
    if (S.local && S.file && S.file.type === 'carte') { var pid = S.file.ids[S.file.i]; sendAs(pid, { t: 'pret' }); S.file.i++; Son.envoi(); return suiteFile(); }
    send({ t: 'pret' }); this.disabled = true; this.textContent = 'On attend les autres… ⏳';
    $('carte3d').classList.remove('retournee'); S.flip = false; Son.envoi();
  };
  $('btn-skip-carte').onclick = function () { send({ t: 'skip' }); };
  function renderPrets() {
    var ul = $('qui-pret'); ul.textContent = '';
    if (S.local) return;
    S.liste.forEach(function (j) {
      if (!j.vivant || j.out) return;
      var li = el('li', S.prets.indexOf(j.id) >= 0 ? 'ok' : '');
      li.appendChild(avatarEl(j.av)); li.title = j.nom;
      ul.appendChild(li);
    });
  }

  /* ---------- un seul téléphone : files d'attente « passe le tel » ---------- */
  function lancerFileCartes(manche) {
    var vivants = S.liste.filter(function (j) { return j.vivant && !j.out; }).map(function (j) { return j.id; });
    S.file = { type: 'carte', ids: vivants, i: 0, manche: manche };
    suiteFile();
  }
  function suiteFile() {
    var f = S.file;
    if (!f) return;
    if (f.i >= f.ids.length) {
      if (f.type === 'carte') { show('passe'); $('passe-nom').textContent = 'Tout le monde a vu sa carte !'; $('passe-av').textContent = '✅'; $('passe-sous').textContent = 'Posez le téléphone au milieu, l\'enquête commence…'; $('btn-passe').hidden = true; }
      return;
    }
    var pid = f.ids[f.i], j = joueur(pid);
    show('passe');
    $('btn-passe').hidden = false;
    $('passe-av').textContent = j ? IM.AVATARS[j.av] : '🕵️';
    $('passe-av').style.setProperty('--c', avColor(j ? j.av : 0));
    $('passe-nom').textContent = nomDe(pid);
    $('passe-sous').textContent = f.type === 'carte' ? 'Les autres, on regarde ailleurs 🙈' : 'Vote en secret, puis repasse le téléphone 🤫';
    Son.page();
  }
  $('btn-passe').onclick = function () {
    var f = S.file; if (!f) return;
    var pid = f.ids[f.i];
    if (f.type === 'carte') { var m = S.cartes[pid]; if (!m) { toast('Carte pas encore arrivée, réessaie', 'err'); return; } afficherCarte(cleanCarte(m), pid); }
    else if (f.type === 'vote') renderVote(pid);
  };

  /* ---------- indices ---------- */
  function onParole(m) {
    S.parole = { tour: L.isInt(m.tour, 0, 999) ? m.tour : 0, ordre: ids(m.ordre), cur: L.isInt(m.cur, 0, 99) ? m.cur : 0, indices: cleanIndices(m.indices), vocal: !!m.vocal };
    S.file = null;
    var etaitIci = S.ecran === 'indices', avant = S.dernierCur;
    show('indices');
    setChrono(+m.reste || 0, +m.total || 0);
    renderParole();
    var cle = S.manche + '.' + S.parole.tour + '.' + S.parole.cur;
    if (S.dernierCur !== cle) {
      S.dernierCur = cle;
      if (monTour() && !S.local) {
        Son.joueur(); Son.vibre([40, 60, 40]);
        $('in-indice').value = ''; $('btn-indice').disabled = false;
        if (!S.parole.vocal && !matchMedia('(pointer: coarse)').matches) setTimeout(function () { $('in-indice').focus(); }, 60);
        auto('indices', function () {
          if (!monTour()) return;
          if (S.parole.vocal) send({ t: 'indice' });
          else { var b = IM.Bots.createBot({ rand: Math.random }); b.mot = S.carte && S.carte.mot; send({ t: 'indice', texte: b.indiceValide() }); }
        });
      } else if (etaitIci && avant) Son.pop();
    }
  }
  function renderParole() {
    var p = S.parole; if (!p) return;
    var cur = p.ordre[p.cur], moi = cur === S.me && !S.local;
    $('ind-tour').textContent = 'Tour d\'indices ' + p.tour + (p.vocal ? ' · 🎙️ à voix haute' : '');
    $('ind-titre').textContent = S.local ? '🎙️ Au tour de ' + nomDe(cur) + ' !' : moi ? (p.vocal ? '🎙️ À toi de parler !' : '🎯 À toi ! Ton indice ?') : (p.vocal ? '🎙️ ' + nomDe(cur) + ' parle…' : '🤔 ' + nomDe(cur) + ' cherche son indice…');
    $('ind-saisie').hidden = !moi || p.vocal;
    $('ind-vocal').hidden = !(S.local || (moi && p.vocal));
    $('ind-vocal-txt').textContent = S.local ? nomDe(cur) + ' dit son indice à voix haute, puis on passe au suivant.' : 'C\'est à toi ! Dis ton indice à voix haute (un seul mot ou presque).';
    $('btn-parle').textContent = S.local ? 'Suivant ▶' : 'J\'ai donné mon indice ✅';
    var ol = $('ind-ordre'); ol.textContent = '';
    p.ordre.forEach(function (pid, i) {
      var li = el('li', 'pos' + (i === p.cur ? ' actuel' : '') + (i < p.cur ? ' fait' : '') + (pid === S.me && !S.local ? ' moi' : ''));
      li.appendChild(el('span', 'num', String(i + 1)));
      li.appendChild(avDe(pid));
      var c = el('div', 'contenu');
      c.appendChild(el('b', 'nom', nomDe(pid)));
      var anciens = p.indices.filter(function (x) { return x.id === pid && x.tour < p.tour && x.texte; });
      if (anciens.length) { var a = el('span', 'anciens'); anciens.forEach(function (x) { a.appendChild(el('i', '', x.texte)); }); c.appendChild(a); }
      li.appendChild(c);
      var ce = p.indices.filter(function (x) { return x.id === pid && x.tour === p.tour; })[0];
      var bulle;
      if (ce) bulle = ce.passe ? el('span', 'bulle passe', ce.passe === 'absent' ? 'absent 💤' : 'a passé 😶') : ce.vocal ? el('span', 'bulle', '🎙️ a parlé') : el('span', 'bulle indice', '« ' + ce.texte + ' »');
      else if (i === p.cur) bulle = el('span', 'bulle attente', '…');
      else bulle = el('span', 'bulle vide', '');
      li.appendChild(bulle);
      ol.appendChild(li);
    });
  }
  $('form-indice').onsubmit = function (e) {
    e.preventDefault();
    var v = $('in-indice').value, chk = L.checkIndice(v, S.carte && S.carte.mot);
    if (!chk.ok) return onRefus(chk.code);
    send({ t: 'indice', texte: chk.texte });
    $('btn-indice').disabled = true; Son.envoi();
  };
  $('btn-parle').onclick = function () {
    if (S.local) { var p = S.parole; if (p && p.ordre[p.cur]) { sendAs(p.ordre[p.cur], { t: 'indice' }); Son.envoi(); } return; }
    send({ t: 'indice' }); Son.envoi();
  };
  $('btn-skip-ind').onclick = function () { send({ t: 'skip' }); };
  function onRefus(code) {
    var t = L.MSG_INDICE[code] || 'Indice refusé 🤨';
    toast(t, 'err'); Son.oups(); Son.vibre(80);
    $('btn-indice').disabled = false;
    $('ind-aide').textContent = t; $('ind-aide').classList.add('erreur');
    $('in-indice').classList.add('secoue'); setTimeout(function () { $('in-indice').classList.remove('secoue'); }, 500);
  }

  /* ---------- débat ---------- */
  function onDebat(m) {
    S.debat = { indices: cleanIndices(m.indices) };
    S.pretsVote = ids(m.prets);
    show('debat');
    setChrono(+m.reste || 0, +m.total || 0);
    renderDebat();
    $('btn-pret-vote').hidden = !!S.local || !vivant(S.me);
    $('btn-pret-vote').disabled = false;
    $('btn-skip-debat').textContent = S.local ? 'On passe au vote 🗳️' : 'Passer au vote ⏭️';
    $('btn-skip-debat').classList.toggle('gros', !!S.local); $('btn-skip-debat').classList.toggle('principal', !!S.local); $('btn-skip-debat').classList.toggle('lien', !S.local);
    $('debat-sous').textContent = S.local ? 'Discutez à voix haute : qui a donné un indice louche ? Accusez, défendez-vous, mentez avec aplomb.' : 'Qui a donné un indice louche ? Accusez, défendez-vous (dans le vocal ou en vrai), mentez avec aplomb.';
    Son.etape();
    auto('debat', function () { if (S.hote && S.phase === 'debat') send({ t: 'skip' }); }, 900);
  }
  function recapIndices(ul, indicesList, onlyIds) {
    ul.textContent = '';
    S.liste.forEach(function (j) {
      if (onlyIds && onlyIds.indexOf(j.id) < 0) return;
      if (!onlyIds && (!j.vivant || j.out)) return;
      var li = el('li', 'recap-l' + (j.id === S.me && !S.local ? ' moi' : ''));
      li.appendChild(avatarEl(j.av));
      li.appendChild(el('b', 'nom', j.nom));
      var s = el('span', 'chips');
      indicesList.filter(function (x) { return x.id === j.id; }).forEach(function (x) {
        s.appendChild(el('i', x.texte ? '' : 'vide', x.texte ? x.texte : x.vocal ? '🎙️' : '😶'));
      });
      li.appendChild(s);
      ul.appendChild(li);
    });
  }
  function renderDebat() { if (S.debat) recapIndices($('debat-recap'), S.debat.indices); renderPretsVote(); }
  function renderPretsVote() {
    var ul = $('qui-pret-vote'); ul.textContent = '';
    if (S.local) return;
    S.liste.forEach(function (j) {
      if (!j.vivant || j.out) return;
      var li = el('li', S.pretsVote.indexOf(j.id) >= 0 ? 'ok' : ''); li.appendChild(avatarEl(j.av)); li.title = j.nom; ul.appendChild(li);
    });
  }
  $('btn-pret-vote').onclick = function () { send({ t: 'pret' }); this.disabled = true; Son.clic(); };
  $('btn-skip-debat').onclick = function () { send({ t: 'skip' }); };

  /* ---------- vote ---------- */
  function onVote(m) {
    S.vote = { candidats: ids(m.candidats), votants: ids(m.votants), ont: ids(m.ont), revote: !!m.revote, indices: cleanIndices(m.indices) };
    S.monVote = typeof m.monVote === 'string' ? m.monVote : null;
    setChrono(+m.reste || 0, +m.total || 0);
    if (S.local && S.voteSecret) {
      S.file = { type: 'vote', ids: S.vote.votants.slice(), i: 0 };
      return suiteFile();
    }
    S.file = null;
    renderVote(null);
    Son.etape(); Son.vibre(30);
    if (vivant(S.me) && !S.monVote && S.vote.votants.indexOf(S.me) >= 0) {
      auto('vote', function () {
        if (S.phase !== 'vote' || S.monVote) return;
        var c = S.vote.candidats.filter(function (x) { return x !== S.me; });
        voter(c[Math.floor(Math.random() * c.length)]);
      });
    }
    auto('vote', function () { if (S.hote && S.phase === 'vote') send({ t: 'skip' }); }, 2500);
  }
  function renderVote(pourQui) {
    var v = S.vote; if (!v) return;
    show('vote');
    var votant = S.local ? pourQui : S.me;
    var mainLevee = S.local && !S.voteSecret;
    $('vote-titre').textContent = v.revote ? '⚖️ Second tour : départagez-les !' : mainLevee ? '🙋 Votez à main levée !' : S.local ? '🗳️ ' + nomDe(pourQui) + ', qui est le mytho ?' : '🗳️ Qui est le mytho ?';
    $('vote-sous').textContent = mainLevee ? 'Comptez les mains, puis touchez le suspect que le groupe élimine.' :
      (!S.local && !vivant(S.me)) ? 'Tu es éliminé·e : tu regardes le spectacle 👀' :
      v.revote ? 'Égalité au premier tour. On revote uniquement entre les ex aequo.' : 'Vote en secret. Tu peux changer d\'avis tant que le vote n\'est pas clos.';
    var g = $('vote-grille'); g.textContent = '';
    v.candidats.forEach(function (pid) {
      var j = joueur(pid);
      var b = el('button', 'suspect' + (S.monVote === pid && !S.local ? ' choisi' : '') + (pid === votant ? ' soi' : ''));
      b.type = 'button';
      b.appendChild(avDe(pid, 'grand'));
      b.appendChild(el('b', 'nom', j ? j.nom : '???'));
      var chips = el('span', 'chips');
      v.indices.filter(function (x) { return x.id === pid; }).forEach(function (x) { chips.appendChild(el('i', x.texte ? '' : 'vide', x.texte || (x.vocal ? '🎙️' : '😶'))); });
      b.appendChild(chips);
      if (pid === votant) b.appendChild(el('small', 'soi-txt', 'c\'est toi'));
      b.disabled = pid === votant || (!S.local && (!vivant(S.me) || v.votants.indexOf(S.me) < 0));
      b.onclick = function () {
        if (mainLevee) { if (window.confirm('Le groupe élimine ' + nomDe(pid) + ' ?')) { send({ t: 'designe', id: pid }); Son.vote(); } return; }
        if (S.local) { sendAs(pourQui, { t: 'vote', id: pid }); Son.vote(); S.file.i++; return suiteFile(); }
        voter(pid);
      };
      g.appendChild(b);
    });
    renderOntVote();
  }
  function voter(pid) {
    S.monVote = pid; send({ t: 'vote', id: pid }); Son.vote(); Son.vibre(20);
    Array.prototype.forEach.call($('vote-grille').children, function (b, i) { b.classList.toggle('choisi', S.vote.candidats[i] === pid); });
  }
  function renderOntVote() {
    var d = $('ont-vote'); d.textContent = '';
    var v = S.vote; if (!v || (S.local && !S.voteSecret)) return;
    d.appendChild(el('span', 'petit', 'Ont voté : '));
    v.votants.forEach(function (pid) {
      var s = el('span', 'votant' + (v.ont.indexOf(pid) >= 0 ? ' ok' : ''));
      s.appendChild(avDe(pid)); s.title = nomDe(pid);
      d.appendChild(s);
    });
  }
  $('btn-skip-vote').onclick = function () { send({ t: 'skip' }); };

  /* ---------- égalité / révélation ---------- */
  function detailVotes(ul, qui) {
    ul.textContent = '';
    (Array.isArray(qui) ? qui.slice(0, 32) : []).forEach(function (q) {
      if (!Array.isArray(q)) return;
      var li = el('li');
      li.appendChild(avDe(String(q[0]))); li.appendChild(el('span', 'fl', '→')); li.appendChild(avDe(String(q[1])));
      li.title = nomDe(String(q[0])) + ' a voté contre ' + nomDe(String(q[1]));
      ul.appendChild(li);
    });
  }
  function onEgalite(m) {
    show('revele');
    var ex = ids(m.ids);
    $('rv-suspense').textContent = '⚖️ Égalité !';
    $('rv-av').textContent = '⚖️'; $('rv-av').style.setProperty('--c', '#facc15');
    $('rv-nom').textContent = ex.map(nomDe).join(' / ');
    $('rv-accuse').className = 'accuse entre';
    $('rv-verdict').hidden = true;
    $('rv-note').textContent = 'Second tour entre les ex aequo dans un instant…';
    detailVotes($('rv-votes'), m.qui);
    $('btn-rv-suite').hidden = true;
    setChrono(0, 0); Son.mystere();
  }
  function onRevele(m) {
    var id = String(m.id), role = m.role === 'fantome' || m.role === 'imposteur' ? m.role : 'civil';
    show('revele');
    setChrono(0, 0);
    $('rv-suspense').textContent = m.hasard ? '🎲 Égalité encore… le hasard a choisi :' : m.designe ? 'Le groupe a désigné…' : 'Le groupe a décidé d\'éliminer…';
    var j = joueur(id);
    $('rv-av').textContent = j ? IM.AVATARS[j.av] : '❓'; $('rv-av').style.setProperty('--c', avColor(j ? j.av : 0));
    $('rv-nom').textContent = (j ? j.nom : '???') + (id === S.me && !S.local ? ' (toi !)' : '');
    $('rv-accuse').className = 'accuse entre';
    $('rv-verdict').hidden = true;
    $('rv-note').textContent = '';
    detailVotes($('rv-votes'), m.qui);
    $('btn-rv-suite').hidden = true;
    Son.tambour(1.8); Son.vibre([20, 40, 20, 40, 20]);
    var tok = S.revTok = (S.revTok || 0) + 1;
    setTimeout(function () {
      if (S.revTok !== tok || S.ecran !== 'revele') return;
      var tp = $('rv-tampon');
      tp.textContent = role === 'civil' ? 'CIVIL' : role === 'imposteur' ? 'IMPOSTEUR' : 'FANTÔME';
      tp.className = 'tampon ' + role;
      $('rv-phrase').textContent = role === 'civil' ? '😇 Oups… c\'était un·e innocent·e !' : role === 'imposteur' ? '🎭 Bien vu, c\'était un mytho !' : '👻 Démasqué ! Mais il a encore une chance de deviner le mot…';
      $('rv-verdict').hidden = false;
      $('rv-accuse').className = 'accuse entre ' + (role === 'civil' ? 'innocent' : 'coupable');
      Son.tampon(); setTimeout(function () { if (role === 'civil') Son.mechant(); else { Son.gentil(); confettis(40); } }, 250);
      Son.vibre(role === 'civil' ? [200] : [60, 40, 60]);
      $('btn-rv-suite').hidden = !S.hote;
      if (m.hasard) $('rv-note').textContent = 'Les ex aequo étaient à égalité deux fois : le hasard a tranché.';
    }, 1900);
    auto('revele', function () { if (S.hote && S.phase === 'revele') send({ t: 'suite' }); }, 2600);
  }
  $('btn-rv-suite').onclick = function () { send({ t: 'suite' }); };

  /* ---------- fantôme ---------- */
  function onDevine(m) {
    var id = String(m.id);
    show('devine');
    setChrono(+m.reste || 0, +m.total || 0);
    var moi = S.local || id === S.me;
    $('dv-titre').textContent = moi ? (S.local ? '👻 ' + nomDe(id) + ', devine le mot des civils !' : '👻 Dernière chance : devine le mot des civils !') : '👻 ' + nomDe(id) + ' tente de deviner le mot des civils…';
    $('dv-sous').textContent = moi ? 'Tape le mot que tout le monde avait. Si c\'est le bon, tu gagnes la manche (+6 pts).' : 'S\'il trouve, le fantôme gagne la manche tout seul. Croisez les doigts 🤞';
    $('form-devine').hidden = !moi;
    $('in-devine').value = '';
    S.devineId = id;
    Son.mystere();
    if (moi && !S.local) auto('devine', function () { send({ t: 'devine', texte: 'aucune idée' }); });
    auto('devine', function () { if (S.hote && S.phase === 'devine') send({ t: 'skip' }); }, 3000);
  }
  $('form-devine').onsubmit = function (e) {
    e.preventDefault();
    var v = L.cleanText($('in-devine').value, L.MAX_INDICE);
    if (!v) return;
    if (S.local) sendAs(S.devineId, { t: 'devine', texte: v }); else send({ t: 'devine', texte: v });
    $('form-devine').hidden = true; Son.envoi();
  };
  $('btn-skip-devine').onclick = function () { send({ t: 'skip' }); };

  /* ---------- bilan de manche ---------- */
  var NOM_ROLE = { civil: '😇 Civil', imposteur: '🎭 Imposteur', fantome: '👻 Fantôme' };
  function onBilan(m) {
    show('bilan');
    setChrono(0, 0);
    S.file = null;
    var g = m.gagnant === 'imposteurs' || m.gagnant === 'fantome' ? m.gagnant : 'civils';
    var roles = m.roles && typeof m.roles === 'object' ? m.roles : {};
    var monRole = roles[S.me];
    var gagne = !S.local && monRole && ((g === 'civils' && monRole === 'civil') || (g === 'imposteurs' && monRole !== 'civil') || (g === 'fantome' && m.devine && m.devine.id === S.me));
    var T = {
      civils: ['😇', 'Les civils gagnent !', 'Tous les menteurs ont été démasqués. Beau travail, détectives.'],
      imposteurs: ['🎭', 'Les mythos l\'emportent !', 'Ils ont bluffé jusqu\'au bout. Personne n\'a rien vu venir.'],
      fantome: ['👻', 'Le fantôme a tout deviné !', 'Sans aucun mot au départ… respect.']
    }[g];
    $('bl-emoji').textContent = T[0]; $('bl-titre').textContent = T[1];
    var sous = T[2];
    if (m.devine && typeof m.devine === 'object' && m.devine.texte !== undefined) {
      var dt = L.cleanText(String(m.devine.texte || ''), L.MAX_INDICE);
      sous += m.devine.ok ? ' Il a trouvé « ' + dt + ' ».' : (dt ? ' (Le fantôme avait tenté « ' + dt + ' »… raté !)' : ' (Le fantôme n\'a rien tenté.)');
    }
    if (!S.local && monRole) sous = (gagne ? '🏆 Ton camp gagne ! ' : '💀 Ton camp a perdu… ') + sous;
    $('bl-sous').textContent = sous;
    $('bl-bandeau').className = 'bandeau ' + g;
    $('bl-civil').textContent = L.cleanRaw(String(m.motCivil || ''), 40);
    $('bl-imp').textContent = L.cleanRaw(String(m.motImp || ''), 40);
    $('bl-theme').textContent = 'Thème : ' + L.cleanRaw(String(m.theme || ''), 40) + (m.hard ? ' · paire 🧠 hard' : '');
    var gains = m.gains || {}, scores = m.scores || {};
    var ul = $('bl-roles'); ul.textContent = '';
    S.liste.slice().sort(function (a, b) { return (+scores[b.id] || 0) - (+scores[a.id] || 0); }).forEach(function (j) {
      var r = roles[j.id]; if (!r) return;
      var li = el('li', 'role-l ' + r + (j.id === S.me && !S.local ? ' moi' : '') + (j.vivant ? '' : ' mort'));
      li.appendChild(avatarEl(j.av));
      li.appendChild(el('b', 'nom', j.nom));
      li.appendChild(el('span', 'badge-role', NOM_ROLE[r] || r));
      var gg = +gains[j.id] || 0;
      li.appendChild(el('span', 'gain' + (gg ? ' plus' : ''), gg ? '+' + gg : '+0'));
      li.appendChild(el('span', 'score', pts(+scores[j.id] || 0)));
      ul.appendChild(li);
    });
    var dernier = !!m.dernier;
    $('btn-bl-suite').textContent = dernier ? 'Voir le podium 🏆' : 'Manche suivante ▶';
    $('btn-bl-finir').hidden = !S.hote || dernier;
    $('bl-attente').hidden = S.hote;
    if (gagne || S.local) { Son.fanfare(); confettis(90); } else Son.oups();
    Son.vibre(gagne ? [80, 50, 80, 50, 160] : [300]);
    auto('bilan', function () { if (S.hote && S.phase === 'bilan') send({ t: 'suite' }); }, 1500);
  }
  $('btn-bl-suite').onclick = function () { send({ t: 'suite' }); };
  $('btn-bl-finir').onclick = function () { if (window.confirm('Terminer la partie maintenant et voir le podium ?')) send({ t: 'finir' }); };

  /* ---------- podium ---------- */
  function onPodium(m) {
    show('podium');
    setChrono(0, 0);
    var cl = (Array.isArray(m.classement) ? m.classement.slice(0, 32) : []).map(function (x) { return { id: String(x.id), pts: L.isInt(x.pts, 0, 9999) ? x.pts : 0 }; });
    var pod = $('podium'); pod.textContent = '';
    [1, 0, 2].forEach(function (rang) {
      var x = cl[rang]; if (!x) return;
      var d = el('div', 'marche m' + (rang + 1));
      d.appendChild(el('span', 'medaille', ['🥇', '🥈', '🥉'][rang]));
      d.appendChild(avDe(x.id, 'grand'));
      d.appendChild(el('b', 'nom', nomDe(x.id)));
      d.appendChild(el('span', 'pts', pts(x.pts)));
      d.appendChild(el('span', 'socle', String(rang + 1)));
      pod.appendChild(d);
    });
    var ol = $('classement'); ol.textContent = '';
    cl.slice(3).forEach(function (x, i) {
      var li = el('li', x.id === S.me && !S.local ? 'moi' : '');
      li.appendChild(el('span', 'num', String(i + 4)));
      li.appendChild(avDe(x.id)); li.appendChild(el('b', 'nom', nomDe(x.id))); li.appendChild(el('span', 'pts', pts(x.pts)));
      ol.appendChild(li);
    });
    var pr = $('prix'); pr.textContent = '';
    (Array.isArray(m.titres) ? m.titres.slice(0, 10) : []).forEach(function (t) {
      var d = el('div', 'prix-c');
      d.appendChild(el('span', 'prix-e', L.cleanRaw(String(t.emoji || '🏅'), 4)));
      var c = el('div');
      c.appendChild(el('b', '', L.cleanRaw(String(t.titre || ''), 40)));
      var q = el('span', 'prix-qui'); q.appendChild(avDe(String(t.id))); q.appendChild(el('span', '', nomDe(String(t.id)))); c.appendChild(q);
      c.appendChild(el('small', '', L.cleanRaw(String(t.detail || ''), 60)));
      d.appendChild(c);
      pr.appendChild(d);
    });
    $('btn-rejouer').hidden = !S.hote;
    $('attente-rejouer').hidden = S.hote;
    Son.fanfare(); confettis(140); Son.vibre([100, 50, 100]);
  }
  $('btn-rejouer').onclick = function () { send({ t: 'relobby' }); };

  /* ---------- « mon mot » (maintenir pour voir) ---------- */
  function peek(on) {
    if (on && S.carte) {
      var t = texteRole(S.carte);
      $('peek-mot').textContent = S.carte.role === 'fantome' ? '👻 aucun mot' : t.mot;
      $('peek').hidden = false;
    } else $('peek').hidden = true;
  }
  var bm = $('btn-mon-mot');
  bm.addEventListener('pointerdown', function (e) { e.preventDefault(); peek(true); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (t) { bm.addEventListener(t, function () { peek(false); }); });
  bm.addEventListener('keydown', function (e) { if (e.key === ' ' || e.key === 'Enter') peek(true); });
  bm.addEventListener('keyup', function () { peek(false); });
  bm.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  /* ---------- confettis ---------- */
  function confettis(n) {
    var v = $('vol'), cols = ['#a855f7', '#f472b6', '#facc15', '#22d3ee', '#4ade80', '#fb923c'];
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    for (var i = 0; i < n; i++) {
      var c = el('i', 'confetti');
      c.style.left = (Math.random() * 100) + 'vw';
      c.style.background = cols[i % cols.length];
      c.style.animationDelay = (Math.random() * 0.8) + 's';
      c.style.animationDuration = (2.4 + Math.random() * 1.6) + 's';
      c.style.setProperty('--dx', (Math.random() * 160 - 80) + 'px');
      c.style.setProperty('--r', (Math.random() * 720 - 360) + 'deg');
      v.appendChild(c);
      (function (c) { setTimeout(function () { c.remove(); }, 4800); })(c);
    }
  }

  /* ---------- son ---------- */
  function majSon() { $('btn-son').textContent = Son.muet() ? '🔇' : '🔊'; $('btn-son').setAttribute('aria-label', Son.muet() ? 'Activer le son' : 'Couper le son'); }
  $('btn-son').onclick = function () { Son.basculer(); majSon(); Son.clic(); };

  /* ---------- démarrage ---------- */
  initAccueil(); initLobby(); majSon();
  if (ECRAN) document.body.classList.add('capture');
  if (ECRAN === 'aide') setTimeout(ouvrirAide, 100);
  if (TEST) {
    show('tests');
    IM.runTests(function (res) {
      $('tests-resume').textContent = 'PASS ' + res.pass + ' · FAIL ' + res.fail + (res.fail ? ' ❌' : ' ✅');
      $('tests-resume').className = 'tests-resume ' + (res.fail ? 'ko' : 'ok');
      var ol = $('tests-liste'); ol.textContent = '';
      res.lignes.forEach(function (l) { ol.appendChild(el('li', l.ok ? 'ok' : 'ko', (l.ok ? '✔ ' : '✘ ') + l.nom)); });
      document.title = 'TESTS ' + res.pass + '/' + (res.pass + res.fail);
    });
    return;
  }
  var salle = (Q.get('salle') || '').toUpperCase();
  if (DEMO) demo();
  else if (Q.get('local') === '1') { if (!prof.nom) prof.nom = 'Joueur 1'; demarrerLocal(); }
  else if (Q.get('hote') === '1' && Q.get('auto') === '1') { if (!prof.nom) prof.nom = 'Hôte'; var cf = (Q.get('code') || '').toUpperCase(); creer(IM.Net.validCode(cf) ? cf : undefined); }
  else if (IM.Net.validCode(salle)) {
    var dejaJeton = false; try { dejaJeton = !!sessionStorage.getItem('mytho-jeton-' + salle); } catch (e) { /* */ }
    if ((Q.get('auto') === '1' || dejaJeton) && L.cleanText(prof.nom, 16)) rejoindre(salle);
    else {
      show('accueil');
      $('bloc-rejoindre-lien').hidden = false; $('bloc-actions').hidden = true; $('code-invit').textContent = salle;
      $('btn-rejoindre-lien').onclick = function () { if (nomOk()) rejoindre(salle); };
    }
  } else show('accueil');

  // journal pour les tests P2P headless (?autojeu=1) : un résumé lisible via --dump-dom
  if (AUTOJEU) {
    var jr = el('pre', 'journal-p2p'); jr.id = 'journal-p2p'; document.body.appendChild(jr);
    setInterval(function () {
      jr.textContent = 'P2P role=' + S.role + ' me=' + S.me + ' phase=' + S.phase + ' ecran=' + S.ecran + ' manche=' + S.manche + ' joueurs=' + S.liste.length +
        ' mot=' + (S.carte ? (S.carte.mot || 'AUCUN') : '-') + ' fini=' + S.fini;
      document.title = jr.textContent + (S.ecran === 'message' ? ' MSG=' + $('msg-titre').textContent : '') + (S.ecran === 'bilan' ? ' BILAN=' + $('bl-titre').textContent + ' ' + $('bl-civil').textContent + '/' + $('bl-imp').textContent : '');
    }, 250);
  }
})();
