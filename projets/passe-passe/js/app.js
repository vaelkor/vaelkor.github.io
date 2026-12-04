/* Passe-Passe — interface. */
(function () {
  'use strict';
  var PP = window.PP;
  var $ = function (id) { return document.getElementById(id); };
  var TACTILE = matchMedia('(pointer:coarse)').matches;
  var MOINS_ANIM = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- stockage local (préférences seulement, jamais de fichiers) ---------- */
  function lire(cle, def) { try { var v = localStorage.getItem(cle); return v ? JSON.parse(v) : def; } catch (e) { return def; } }
  function ecrire(cle, v) { try { localStorage.setItem(cle, JSON.stringify(v)); } catch (e) { /* navigation privée */ } }

  var prefs = lire('pp-moi', null);
  if (!prefs || !PP.normCode(prefs.code) || !prefs.n) { var nh = PP.nomAuHasard(); prefs = { code: PP.genCode(), n: nh.n, e: nh.e }; ecrire('pp-moi', prefs); }
  var moi = { code: prefs.code, n: prefs.n, e: prefs.e, k: PP.typeAppareil(), sid: PP.idAuHasard(10) };
  var recents = lire('pp-recents', {});

  /* ---------- état ---------- */
  var appareils = {};      // code -> { code, info, ouvert, route }
  var cible = 'tous';
  var lots = {};           // id -> lot (sortant) ; 'in:' + code + ':' + lot -> lot (entrant)
  var fichiersOut = {};    // id fichier -> { lot, f }
  var textes = {};         // id -> item texte
  var enAttente = [];      // éléments à envoyer dès qu'un appareil arrive
  var recus = [];          // fichiers reçus complets
  var nonVus = 0, rejoindreEnCours = null, derniereEchec = null;

  /* ---------- petites aides DOM ---------- */
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function h(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  var ICO = {
    dl: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',
    copie: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a1 1 0 011-1h10"/></svg>',
    ok: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5L20 7"/></svg>',
    x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    lien: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5"/></svg>',
    partage: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5M5 14v5a2 2 0 002 2h10a2 2 0 002-2v-5"/></svg>',
    oeil: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
    zip: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h9l4 4v14H6zM11 5h2M11 8h2M11 11h2M10 14h4v4h-4z"/></svg>',
    refaire: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 0114-5l2 2M20 4v5h-5M20 12a8 8 0 01-14 5l-2-2M4 20v-5h5"/></svg>'
  };
  function genreFichier(type, nom) {
    type = type || ''; nom = (nom || '').toLowerCase();
    if (/^image\//.test(type) || /\.(jpe?g|png|gif|webp|avif|heic|bmp|svg)$/.test(nom)) return 'image';
    if (/^video\//.test(type) || /\.(mp4|webm|mov|mkv|avi)$/.test(nom)) return 'video';
    if (/^audio\//.test(type) || /\.(mp3|wav|ogg|m4a|flac|aac)$/.test(nom)) return 'audio';
    if (/pdf/.test(type) || /\.pdf$/.test(nom)) return 'pdf';
    if (/zip|rar|7z|tar|gzip/.test(type) || /\.(zip|rar|7z|tar|gz)$/.test(nom)) return 'archive';
    if (/^text\//.test(type) || /\.(txt|md|csv|json|js|py|html|css|c|cpp|java|log)$/.test(nom)) return 'texte';
    if (/\.(docx?|odt|pptx?|xlsx?|ods|odp)$/.test(nom)) return 'doc';
    if (/\.(apk|exe|msi|dmg)$/.test(nom)) return 'appli';
    return 'autre';
  }
  var EMO_GENRE = { image: '🖼️', video: '🎬', audio: '🎵', pdf: '📕', archive: '🗜️', texte: '📝', doc: '📄', appli: '📦', autre: '📎' };
  var LIB_GENRE = { image: 'image', video: 'vidéo', audio: 'audio', pdf: 'PDF', archive: 'archive', texte: 'texte', doc: 'document', appli: 'appli', autre: 'fichier' };
  var LIB_K = { pc: 'Ordinateur', tel: 'Téléphone', tablette: 'Tablette' };
  function nomApp(code) { var a = appareils[code]; return a && a.info ? a.info.n : 'Appareil ' + code; }
  function emoApp(code) { var a = appareils[code]; return a && a.info ? a.info.e : '📱'; }
  function codeJoli(c) { return c ? c.slice(0, 3) + ' ' + c.slice(3) : '······'; }

  function toast(txt, type, ms) {
    var t = h('div', 'toast ' + (type || ''), esc(txt));
    $('toasts').appendChild(t);
    requestAnimationFrame(function () { t.classList.add('vu'); });
    setTimeout(function () { t.classList.remove('vu'); setTimeout(function () { t.remove(); }, 400); }, ms || 2600);
  }
  async function copier(txt) {
    try { await navigator.clipboard.writeText(txt); return true; } catch (e) {
      var ta = h('textarea'); ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select();
      var ok = false; try { ok = document.execCommand('copy'); } catch (er) { /* */ } ta.remove(); return ok;
    }
  }
  function telecharger(blob, nom) {
    var u = URL.createObjectURL(blob), a = h('a'); a.href = u; a.download = nom; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(u); }, 60000);
  }

  /* ---------- profil ---------- */
  function afficherMoi() {
    $('moi-e').textContent = moi.e; $('moi-n').textContent = moi.n;
    $('mon-code').textContent = codeJoli(moi.code);
    var url = lienSalle();
    window.IM.drawQR($('qr'), url, 6);
    rendreAppareils();
  }
  function lienSalle() { return location.origin + location.pathname.replace(/index\.html$/, '') + '#' + moi.code; }

  /* ---------- réseau ---------- */
  var net = new PP.Reseau(moi, {
    pret: function (code) {
      if (!moi.codeTemporaire) { prefs.code = code; ecrire('pp-moi', prefs); }
      afficherMoi();
      // rejoindre automatiquement si on est arrivé par un lien / QR
      if (rejoindreEnCours) lancerRejoindre(rejoindreEnCours);
      // retrouver les appareils récents (sans bruit si absents)
      var lim = Date.now() - 30 * 864e5;
      Object.keys(recents).forEach(function (c) { if (recents[c].quand > lim && c !== moi.code) net.connecter(c, false); });
    },
    signal: function (etat) { majSignal(etat); },
    appareil: function (code, info, nouveau) {
      var deja = appareils[code] && appareils[code].ouvert;
      var revenu = appareils[code] && appareils[code].depart;   // simple rechargement de page : pas de bruit
      if (revenu) { clearTimeout(revenu); appareils[code].depart = 0; }
      appareils[code] = appareils[code] || { code: code };
      appareils[code].info = info; appareils[code].ouvert = true;
      recents[code] = { n: info.n, e: info.e, k: info.k, quand: Date.now() };
      var cles = Object.keys(recents).sort(function (a, b) { return recents[b].quand - recents[a].quand; });
      cles.slice(12).forEach(function (c) { delete recents[c]; });
      ecrire('pp-recents', recents);
      if (rejoindreEnCours === code) { rejoindreEnCours = null; $('rj-msg').textContent = ''; $('rj-msg').className = 'rj-msg'; $('code-in').value = ''; document.body.classList.remove('ajout'); }
      if (!deja && !revenu) {
        if (nouveau) animLien(info); else toast(info.e + ' ' + info.n + ' est de retour', 'ok');
      }
      rendreAppareils();
      viderAttente(code);
    },
    parti: function (code, definitif) {
      var a = appareils[code];
      if (!a) return;
      a.ouvert = false;
      if (definitif && !a.depart) {
        // on laisse quelques secondes : s'il a juste rechargé la page, il revient tout seul
        a.depart = setTimeout(function () {
          if (appareils[code] !== a || a.ouvert) return;
          delete appareils[code];
          if (cible === code) cible = 'tous';
          toast((a.info ? a.info.e + ' ' + a.info.n : 'Un appareil') + ' a quitté la salle');
          rendreAppareils();
        }, 5000);
      }
      rendreAppareils();
    },
    infos: function (code, info) { if (appareils[code]) { appareils[code].info = info; rendreAppareils(); } },
    route: function (code, route) { if (appareils[code]) { appareils[code].route = route; rendreAppareils(); } },
    echec: function (code, raison) { echecConnexion(code, raison); },
    exclu: function () { toast('Tu as été exclu de la salle', 'err', 4000); },
    message: function (code, m) { ajouterTexte({ id: m.id, sens: 'in', de: code, texte: m.texte, quand: m.quand }); signalerArrivee(); },
    lu: function (code, id) { var t = textes[id]; if (t) { t.lus[code] = true; majTexte(t); } },
    rxDebut: function (code, rx) { fichierEntrant(code, rx); },
    rxProgres: function (code, rx) { var x = trouverIn(code, rx); if (x) { x.f.recu = rx.recu; x.f.etat = rx.etat; planifier(x.lot); } },
    rxFin: function (code, rx, blob, etat) {
      var x = trouverIn(code, rx);
      if (!x) return;
      var f = x.f;
      f.etat = etat; f.recu = etat === 'fini' ? f.taille : f.recu;
      if (blob) { f.blob = blob; f.crc = rx.crc; f.verifie = rx.verifie; f.url = URL.createObjectURL(blob); recus.push(f); f.de = code; signalerArrivee(); rendreGalerie(); }
      rendreLot(x.lot);
    },
    txProgres: function (code, tr) { var x = fichiersOut[tr.id]; if (x) { var p = x.f.par[code] || (x.f.par[code] = {}); p.ack = tr.ack; p.etat = tr.etat; planifier(x.lot); } },
    txFin: function (code, tr, etat) {
      var x = fichiersOut[tr.id];
      if (!x) return;
      var p = x.f.par[code] || (x.f.par[code] = {});
      p.etat = etat; if (etat === 'fini') p.ack = x.f.taille;
      if (etat === 'illisible') toast('« ' + x.f.nom + ' » n\'est plus lisible sur cet appareil', 'err', 4000);
      rendreLot(x.lot);
    }
  });
  window.PP.app = { net: net, moi: moi, recus: recus, lots: lots, appareils: appareils, textes: textes };

  /* ---------- indicateur de signalisation ---------- */
  var timerBandeau = null;
  function majSignal(etat) {
    var s = $('signal');
    s.className = 'signal ' + etat;
    s.querySelector('b').textContent = etat === 'ok' ? 'En ligne' : etat === 'incompatible' ? 'Incompatible' : etat === 'attente' ? 'Connexion…' : 'Hors ligne';
    clearTimeout(timerBandeau);
    if (etat === 'ok') { $('bandeau').hidden = true; return; }
    if (etat === 'incompatible') { bandeau('Ton navigateur ne gère pas WebRTC. Essaie Chrome, Edge, Firefox ou Safari récents.', false); return; }
    timerBandeau = setTimeout(function () {
      var n = net.ouverts().length;
      bandeau('Serveur de mise en relation injoignable. ' + (n ? 'Tes appareils déjà connectés continuent de fonctionner. ' : 'Vérifie ta connexion Internet. ') + 'Nouvelle tentative automatique…', true);
    }, etat === 'attente' ? 8000 : 2500);
  }
  function bandeau(txt, bouton) { $('bandeau-txt').textContent = txt; $('bandeau-btn').hidden = !bouton; $('bandeau').hidden = false; }
  $('bandeau-btn').onclick = function () { net.reessayerSignal(); toast('Nouvelle tentative…'); };

  /* ---------- rejoindre ---------- */
  function lancerRejoindre(code) {
    rejoindreEnCours = code;
    var m = $('rj-msg');
    m.className = 'rj-msg attente';
    m.innerHTML = '<i class="spin" aria-hidden="true"></i> Connexion à <b>' + esc(codeJoli(code)) + '</b>…';
    if (!net.connecter(code, true) && rejoindreEnCours === code && code !== moi.code && !net.signalOk()) {
      m.textContent = 'En attente du serveur de mise en relation…';
    }
  }
  $('rejoindre').onsubmit = function (e) {
    e.preventDefault();
    var code = PP.normCode($('code-in').value);
    var m = $('rj-msg');
    if (!code) { m.className = 'rj-msg err'; m.textContent = 'Le code fait 6 lettres (il n\'y a ni I ni O).'; $('code-in').focus(); return; }
    if (code === moi.code) { m.className = 'rj-msg err'; m.textContent = 'C\'est le code de cet appareil ! Tape celui de l\'autre.'; return; }
    lancerRejoindre(code);
  };
  $('code-in').addEventListener('input', function () {
    var v = this.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 6);
    var joli = v.length > 3 ? v.slice(0, 3) + ' ' + v.slice(3) : v;
    if (this.value !== joli) this.value = joli;
    $('rj-msg').textContent = ''; $('rj-msg').className = 'rj-msg';
    if (v.length === 6 && PP.normCode(v) && v !== moi.code) $('rejoindre').requestSubmit();
  });

  function echecConnexion(code, raison) {
    if (rejoindreEnCours === code) rejoindreEnCours = null;
    $('rj-msg').className = 'rj-msg err';
    var t, liste = [];
    if (raison === 'soi') { $('rj-msg').textContent = 'C\'est le code de cet appareil !'; return; }
    if (raison === 'absent') {
      $('rj-msg').textContent = 'Aucun appareil avec le code ' + codeJoli(code) + ' en ce moment.';
      t = 'Aucun appareil n\'utilise le code ' + codeJoli(code) + ' en ce moment.';
      liste = ['Vérifie les lettres du code (il n\'y a ni I ni O).', 'Passe-Passe doit être ouvert sur l\'autre appareil, écran allumé.', 'Sur téléphone, si la page était en arrière-plan, rouvre-la puis réessaie.'];
    } else if (raison === 'serveur') {
      $('rj-msg').textContent = 'Pas de connexion au serveur de mise en relation.';
      t = 'Impossible de joindre le serveur qui permet aux appareils de se trouver.';
      liste = ['Vérifie que cet appareil est connecté à Internet.', 'Un bloqueur ou un pare-feu peut empêcher la connexion : essaie un autre réseau.'];
    } else {
      $('rj-msg').textContent = 'Les appareils se sont trouvés mais n\'arrivent pas à se parler.';
      t = 'Les deux appareils se sont trouvés, mais le réseau empêche la connexion directe. Ça arrive sur certains réseaux stricts (école, entreprise, certains opérateurs mobiles).';
      liste = ['Mets les <b>deux appareils sur le même Wi-Fi</b> : c\'est le plus fiable (et le plus rapide).', 'Coupe le VPN ou le mode « économie de données » s\'il y en a un.', 'Essaie le partage de connexion du téléphone pour l\'ordinateur.', 'Puis appuie sur <b>Réessayer</b>.'];
    }
    derniereEchec = code;
    $('echec-titre').textContent = raison === 'absent' ? 'Code introuvable' : 'Connexion impossible';
    $('echec-txt').textContent = t;
    $('echec-liste').innerHTML = liste.map(function (x) { return '<li>' + x + '</li>'; }).join('');
    ouvrirDlg($('d-echec'));
  }
  $('echec-reessayer').onclick = function () { $('d-echec').close(); if (derniereEchec) lancerRejoindre(derniereEchec); };
  $('echec-fermer').onclick = function () { $('d-echec').close(); };

  function ouvrirDlg(d) { if (!d.open) { try { d.showModal(); } catch (e) { d.setAttribute('open', ''); } } }

  /* ---------- liste des appareils et cibles ---------- */
  function rendreAppareils() {
    var codes = Object.keys(appareils);
    var ouverts = codes.filter(function (c) { return appareils[c].ouvert; });
    $('nb-app').textContent = ouverts.length + 1;
    document.body.classList.toggle('connecte', codes.length > 0);
    $('btn-quitter').hidden = codes.length === 0;
    var ul = $('liste-app'); ul.innerHTML = '';
    var li = h('li', 'app moi-li');
    li.innerHTML = '<span class="av">' + esc(moi.e) + '</span><span class="app-txt"><b>' + esc(moi.n) + '</b><small>Cet appareil · ' + LIB_K[moi.k] + '</small></span>';
    ul.appendChild(li);
    codes.forEach(function (c) {
      var a = appareils[c], i = a.info || {};
      var r = !a.ouvert ? '<span class="route rec"><i class="spin"></i>reconnexion…</span>' :
        a.route === 'local' ? '<span class="route loc" title="Les deux appareils sont sur le même réseau">⚡ même réseau</span>' :
        a.route === 'relais' ? '<span class="route rel" title="Le réseau bloque le direct : les données passent par un relais (toujours chiffrées)">🛰️ via relais</span>' :
        a.route === 'internet' ? '<span class="route net" title="Connexion directe à travers Internet">🌍 via Internet</span>' : '';
      var e = h('li', 'app' + (a.ouvert ? '' : ' hors') + (cible === c ? ' cible' : ''));
      e.innerHTML = '<span class="av">' + esc(i.e || '📱') + '<i class="pt"></i></span><span class="app-txt"><b>' + esc(i.n || c) + '</b><small>' + (LIB_K[i.k] || 'Appareil') + ' ' + r + '</small></span>' +
        '<button class="mini exclure" type="button" aria-label="Exclure ' + esc(i.n || c) + ' de la salle" title="Exclure">' + ICO.x + '</button>';
      e.querySelector('.exclure').onclick = function () {
        if (confirm('Exclure ' + (i.n || c) + ' de la salle ? Il ne pourra plus revenir avec ce code pendant cette session.')) { net.exclure(c); delete recents[c]; ecrire('pp-recents', recents); }
      };
      e.onclick = function (ev) { if (ev.target.closest('.exclure') || !a.ouvert) return; cible = cible === c ? 'tous' : c; rendreAppareils(); };
      ul.appendChild(e);
    });
    rendreCibles();
  }
  function rendreCibles() {
    var box = $('cibles'), ouverts = net.ouverts().filter(function (c) { return appareils[c]; });
    if (cible !== 'tous' && ouverts.indexOf(cible) < 0) cible = 'tous';
    box.innerHTML = '';
    if (!ouverts.length) {
      box.innerHTML = '<span class="cible-vide"><i class="pt-att"></i>Aucun appareil relié : ce que tu envoies partira dès qu\'un appareil se connecte.</span>';
      return;
    }
    box.appendChild(h('span', 'a-lbl', 'À&nbsp;:'));
    var opts = ouverts.length > 1 ? ['tous'].concat(ouverts) : ouverts;
    opts.forEach(function (c) {
      var actif = ouverts.length === 1 || cible === c;
      var b = h('button', 'puce' + (actif ? ' actif' : ''), c === 'tous' ? '<span aria-hidden="true">✨</span> Tous (' + ouverts.length + ')' : '<span aria-hidden="true">' + esc(emoApp(c)) + '</span> ' + esc(nomApp(c)));
      b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', actif ? 'true' : 'false');
      b.onclick = function () { cible = c; rendreAppareils(); };
      box.appendChild(b);
    });
  }
  function codesCibles() {
    var ouverts = net.ouverts().filter(function (c) { return appareils[c]; });
    if (cible !== 'tous' && ouverts.indexOf(cible) >= 0) return [cible];
    return ouverts;
  }

  /* ---------- animation de liaison ---------- */
  var animEnCours = false;
  function animLien(info) {
    if (animEnCours || MOINS_ANIM) { toast(info.e + ' ' + info.n + ' a rejoint la salle !', 'ok'); return; }
    animEnCours = true;
    $('al-a').textContent = moi.e; $('al-b').textContent = info.e;
    $('al-txt').innerHTML = 'Relié à <b>' + esc(info.n) + '</b>';
    var a = $('anim-lien'); a.hidden = false; a.classList.remove('joue'); void a.offsetWidth; a.classList.add('joue');
    if (navigator.vibrate) try { navigator.vibrate([20, 40, 30]); } catch (e) { /* */ }
    setTimeout(function () { a.hidden = true; a.classList.remove('joue'); animEnCours = false; }, 2100);
  }

  /* ---------- fil : textes ---------- */
  function ilSuitLeBas() { var f = $('fil'); return f.scrollHeight - f.scrollTop - f.clientHeight < 140; }
  function insererDansFil(el, sens) {
    var f = $('fil'), suivre = ilSuitLeBas() || sens === 'out';
    $('vide').hidden = true;
    f.appendChild(el);
    if (suivre) requestAnimationFrame(function () { f.scrollTo({ top: f.scrollHeight, behavior: MOINS_ANIM ? 'auto' : 'smooth' }); });
  }
  function tete(item) {
    var qui = item.sens === 'out'
      ? '<span class="qui">Toi → ' + (item.enAttente ? 'en attente d\'un appareil' : !item.cibles.length ? '—' : item.cibles.length > 1 ? 'Tous' : esc(emoApp(item.cibles[0]) + ' ' + nomApp(item.cibles[0]))) + '</span>'
      : '<span class="qui">' + esc(emoApp(item.de) + ' ' + nomApp(item.de)) + '</span>';
    return '<div class="item-tete">' + qui + '<time>' + PP.heure(item.quand) + '</time></div>';
  }
  var RE_URL = /\bhttps?:\/\/[^\s<>"']+[^\s<>"'.,;:!?)\]]/gi;
  function lier(txt) { return esc(txt).replace(/\bhttps?:\/\/[^\s<>"']+[^\s<>"'.,;:!?)\]]/gi, function (u) { var v = u.replace(/&amp;/g, '&'); return '<a href="' + esc(v) + '" target="_blank" rel="noopener noreferrer">' + u + '</a>'; }); }
  function ajouterTexte(item) {
    if (textes[item.id]) return;
    item.lus = item.lus || {}; item.cibles = item.cibles || [];
    textes[item.id] = item;
    var el = h('article', 'item texte ' + item.sens);
    item.el = el;
    var long = item.texte.length > 700 || item.texte.split('\n').length > 12;
    var urls = item.texte.match(RE_URL) || [];
    var seulLien = urls.length === 1 && urls[0] === item.texte.trim();
    el.innerHTML = tete(item) + '<div class="bulle' + (long ? ' long' : '') + '"><p>' + lier(item.texte) + '</p></div>' +
      '<div class="bulle-act">' + (long ? '<button type="button" class="mini-txt deplier">Voir tout</button>' : '') +
      (seulLien ? '<a class="mini-txt fort" href="' + esc(urls[0]) + '" target="_blank" rel="noopener noreferrer">' + ICO.lien + 'Ouvrir</a>' : '') +
      '<button type="button" class="mini-txt copier' + (item.sens === 'in' && !seulLien ? ' fort' : '') + '">' + ICO.copie + '<span>Copier</span></button><span class="lu"></span></div>';
    el.querySelector('.copier').onclick = async function () {
      var b = this;
      if (await copier(item.texte)) { b.classList.add('fait'); b.querySelector('span').textContent = 'Copié !'; setTimeout(function () { b.classList.remove('fait'); b.querySelector('span').textContent = 'Copier'; }, 1600); }
      else toast('Copie impossible', 'err');
    };
    var dep = el.querySelector('.deplier');
    if (dep) dep.onclick = function () { var b = el.querySelector('.bulle'); b.classList.toggle('long'); dep.textContent = b.classList.contains('long') ? 'Voir tout' : 'Réduire'; };
    insererDansFil(el, item.sens);
    majTexte(item);
  }
  function majTexte(t) {
    if (t.sens !== 'out' || !t.el) return;
    var s = t.el.querySelector('.lu');
    t.el.querySelector('.qui').innerHTML = 'Toi → ' + (t.enAttente ? 'en attente d\'un appareil' : t.cibles.length > 1 ? 'Tous' : esc(emoApp(t.cibles[0]) + ' ' + nomApp(t.cibles[0])));
    if (t.enAttente) { s.innerHTML = '<i class="pt-att"></i>en attente'; return; }
    var n = t.cibles.filter(function (c) { return t.lus[c]; }).length;
    s.innerHTML = n === t.cibles.length ? ICO.ok + (t.cibles.length > 1 ? 'reçu par tous' : 'reçu') : n ? n + '/' + t.cibles.length + ' reçu' : 'envoi…';
    s.classList.toggle('ok', n === t.cibles.length);
  }
  function envoyerTexte(txt) {
    txt = txt.replace(/\s+$/, '');
    if (!txt.trim()) return;
    var codes = codesCibles();
    var item = { id: PP.idAuHasard(12), sens: 'out', texte: txt.slice(0, 200000), quand: Date.now(), cibles: codes, enAttente: !codes.length };
    if (item.enAttente) enAttente.push({ type: 'texte', item: item });
    else net.envoyerTexte(codes, item.id, item.texte);
    ajouterTexte(item);
  }

  /* ---------- fil : lots de fichiers ---------- */
  function envoyerFichiers(liste) {
    liste = liste.filter(function (x) { return x && x.file; });
    if (!liste.length) return;
    var lot = { id: PP.idAuHasard(12), sens: 'out', quand: Date.now(), fichiers: [], cibles: [], enAttente: false };
    liste.forEach(function (x) {
      var f = { id: PP.idAuHasard(14), nom: x.file.name || 'fichier', chemin: x.chemin || '', taille: x.file.size, type: x.file.type || '', file: x.file, par: {} };
      f.genre = genreFichier(f.type, f.nom);
      if (f.genre === 'image' || f.genre === 'video') f.url = URL.createObjectURL(x.file);
      lot.fichiers.push(f); fichiersOut[f.id] = { lot: lot, f: f };
    });
    lot.n = lot.fichiers.length;
    lot.taille = lot.fichiers.reduce(function (s, f) { return s + f.taille; }, 0);
    lots[lot.id] = lot;
    var codes = codesCibles();
    if (!codes.length) { lot.enAttente = true; enAttente.push({ type: 'lot', lot: lot }); }
    else lancerLot(lot, codes);
    rendreLot(lot);
  }
  function lancerLot(lot, codes) {
    lot.enAttente = false; lot.cibles = codes; lot.debut = performance.now(); lot.ema = 0; lot.tPrev = 0;
    lot.fichiers.forEach(function (f) {
      codes.forEach(function (c) { f.par[c] = { ack: 0, etat: 'attente' }; });
      net.envoyerFichier(codes, f.file, { id: f.id, nom: f.nom, chemin: f.chemin, type: f.type, lot: lot.id, lotN: lot.n, lotTaille: lot.taille });
    });
  }
  function viderAttente(code) {
    if (!enAttente.length) return;
    var liste = enAttente; enAttente = [];
    liste.forEach(function (x) {
      if (x.type === 'texte') { x.item.enAttente = false; x.item.cibles = [code]; net.envoyerTexte([code], x.item.id, x.item.texte); majTexte(x.item); }
      else { lancerLot(x.lot, [code]); rendreLot(x.lot); }
    });
  }
  function fichierEntrant(code, rx) {
    var cle = 'in:' + code + ':' + rx.lot, lot = lots[cle];
    if (!lot) {
      lot = lots[cle] = { id: cle, sens: 'in', de: code, quand: Date.now(), fichiers: [], n: rx.lotN, taille: rx.lotTaille, debut: performance.now(), ema: 0, tPrev: 0 };
    }
    if (!lot.fichiers.some(function (f) { return f.id === rx.id; })) {
      var f = { id: rx.id, nom: rx.nom, chemin: rx.chemin, taille: rx.taille, type: rx.type, recu: 0, etat: 'reception', de: code, lot: lot };
      f.genre = genreFichier(f.type, f.nom);
      lot.fichiers.push(f);
    }
    rendreLot(lot);
  }
  function trouverIn(code, rx) {
    var lot = lots['in:' + code + ':' + rx.lot];
    if (!lot) return null;
    for (var i = 0; i < lot.fichiers.length; i++) if (lot.fichiers[i].id === rx.id) return { lot: lot, f: lot.fichiers[i] };
    return null;
  }

  function calcul(lot) {
    var fait = 0, total = 0, etats = {};
    if (lot.annuleAvant) return { fait: 0, total: lot.taille, etat: 'annule', etats: { annule: 1 }, pct: 0 };
    if (lot.sens === 'out') {
      var nc = Math.max(1, lot.cibles.length);
      total = lot.taille * nc;
      lot.fichiers.forEach(function (f) {
        (lot.cibles.length ? lot.cibles : ['?']).forEach(function (c) {
          var p = f.par[c] || { etat: lot.enAttente ? 'attenteApp' : 'attente', ack: 0 };
          fait += p.etat === 'fini' ? f.taille : Math.min(f.taille, p.ack || 0);
          etats[p.etat] = (etats[p.etat] || 0) + 1;
        });
      });
    } else {
      total = Math.max(lot.taille, lot.fichiers.reduce(function (s, f) { return s + f.taille; }, 0));
      lot.fichiers.forEach(function (f) { var e = f.etat === 'libere' ? 'fini' : f.etat; fait += e === 'fini' ? f.taille : f.recu || 0; etats[e] = (etats[e] || 0) + 1; });
      var manquants = lot.n - lot.fichiers.length;
      if (manquants > 0) etats.attente = (etats.attente || 0) + manquants;
    }
    var n = 0; Object.keys(etats).forEach(function (k) { n += etats[k]; });
    var etat;
    if (lot.enAttente) etat = 'attenteApp';
    else if ((etats.fini || 0) === n) etat = 'fini';
    else if (etats.envoi || etats.reception || etats.offre || etats.verif) etat = lot.sens === 'out' ? 'envoi' : 'reception';
    else if (etats.pause) etat = 'pause';
    else if (etats.attente) etat = 'attente';
    else if (etats.erreur || etats.illisible) etat = 'erreur';
    else etat = 'annule';
    return { fait: fait, total: total, etat: etat, etats: etats, pct: total ? Math.min(100, fait / total * 100) : (etat === 'fini' ? 100 : 0) };
  }

  var aMaj = new Set(), rafMaj = 0;
  function planifier(lot) { aMaj.add(lot); if (!rafMaj) rafMaj = requestAnimationFrame(function () { rafMaj = 0; var l = Array.from(aMaj); aMaj.clear(); l.forEach(majProgres); }); }

  function rendreLot(lot) {
    var el = lot.el;
    if (!el) { el = lot.el = h('article', 'item lot ' + lot.sens); el.dataset.id = lot.id; insererDansFil(el, lot.sens); }
    var c = calcul(lot);
    lot.dernierEtat = c.etat;
    var seul = lot.n === 1 && lot.fichiers.length <= 1, f0 = lot.fichiers[0];
    var html = tete(lot) + '<div class="lot-corps">';
    if (seul && f0) {
      html += '<div class="fic">' + vignette(f0, true) + '<div class="fic-info"><b class="fic-nom" title="' + esc(f0.nom) + '">' + esc(f0.nom) + '</b><span class="fic-meta">' + PP.octets(f0.taille) + ' · ' + LIB_GENRE[f0.genre] + (f0.verifie ? ' · <span class="verif" title="Contrôle d\'intégrité CRC32 réussi">✓ vérifié</span>' : '') + '</span></div></div>';
    } else {
      var dossier = dossierCommun(lot.fichiers);
      var images = lot.fichiers.filter(function (f) { return f.url && (f.genre === 'image' || f.genre === 'video'); });
      html += '<div class="lot-tete"><div class="lot-ico" aria-hidden="true">' + (dossier ? '📁' : '🗂️') + '</div><div class="fic-info"><b>' + (dossier ? esc(dossier) : lot.n + ' fichiers') + '</b><span class="fic-meta">' +
        (dossier ? lot.n + ' fichiers · ' : '') + PP.octets(lot.taille) + (c.etats.fini && lot.sens === 'in' ? ' · ' + (c.etats.fini || 0) + '/' + lot.n + ' reçus' : '') + '</span></div></div>';
      if (images.length) html += '<div class="mosaique">' + images.slice(0, 8).map(function (f, i) { return vignette(f, false, i === 7 && images.length > 8 ? '+' + (images.length - 7) : ''); }).join('') + '</div>';
      html += '<details class="lot-liste"' + (lot.ouvert ? ' open' : '') + '><summary>Voir les ' + lot.n + ' fichiers</summary><ul>' + lot.fichiers.map(function (f) {
        var ok = lot.sens === 'in' ? f.etat === 'fini' : Object.keys(f.par).length && Object.keys(f.par).every(function (k) { return f.par[k].etat === 'fini'; });
        var dl = lot.sens === 'in' && f.blob ? '<button type="button" class="mini dl1" data-f="' + esc(f.id) + '" aria-label="Télécharger ' + esc(f.nom) + '" title="Télécharger">' + ICO.dl + '</button>' : '';
        return '<li><span class="ll-e" aria-hidden="true">' + EMO_GENRE[f.genre] + '</span><span class="ll-n" title="' + esc((f.chemin ? f.chemin + '/' : '') + f.nom) + '">' + esc(f.nom) + '</span><span class="ll-t">' + PP.octets(f.taille) + '</span>' + (ok ? '<span class="ll-ok" aria-label="terminé">✓</span>' : '') + dl + '</li>';
      }).join('') + '</ul></details>';
    }
    html += '</div>';
    html += '<div class="prog" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.round(c.pct) + '" aria-label="Progression"><div class="jauge"><i></i></div><div class="prog-txt"><span class="p-etat"></span><span class="p-vit"></span></div></div>';
    if (lot.sens === 'out' && lot.cibles.length > 1) html += '<div class="dest"></div>';
    html += '<div class="lot-act"></div>';
    el.innerHTML = html;
    var det = el.querySelector('details'); if (det) det.ontoggle = function () { lot.ouvert = det.open; };
    el.querySelectorAll('[data-vis]').forEach(function (b) { b.onclick = function () { var f = lot.fichiers.find(function (x) { return x.id === b.dataset.vis; }); if (f) ouvrirVisio(f); }; });
    el.querySelectorAll('.dl1').forEach(function (b) { b.onclick = function () { var f = lot.fichiers.find(function (x) { return x.id === b.dataset.f; }); if (f) dlFichier(f); }; });
    rendreActions(lot, c);
    majProgres(lot);
    el.classList.toggle('fini', c.etat === 'fini');
  }
  function dossierCommun(fs) {
    var r = null;
    for (var i = 0; i < fs.length; i++) { var d = (fs[i].chemin || '').split('/')[0]; if (!d) return null; if (r === null) r = d; else if (r !== d) return null; }
    return r;
  }
  function vignette(f, grand, plus) {
    var cls = 'vign' + (grand ? ' grand' : '') + ' g-' + f.genre;
    var inner = f.url && f.genre === 'image' ? '<img src="' + f.url + '" alt="" loading="lazy" decoding="async">'
      : f.url && f.genre === 'video' ? '<video src="' + f.url + '#t=0.1" muted preload="metadata" playsinline></video><span class="play" aria-hidden="true">▶</span>'
      : '<span class="vign-e" aria-hidden="true">' + EMO_GENRE[f.genre] + '</span><span class="ext">' + esc((f.nom.match(/\.([a-z0-9]{1,5})$/i) || ['', ''])[1].toUpperCase()) + '</span>';
    if (plus) inner += '<span class="plus">' + plus + '</span>';
    var cliquable = f.url && (f.genre === 'image' || f.genre === 'video') || (f.blob && apercuPossible(f));
    return cliquable ? '<button type="button" class="' + cls + '" data-vis="' + esc(f.id) + '" aria-label="Aperçu de ' + esc(f.nom) + '">' + inner + '</button>' : '<div class="' + cls + '">' + inner + '</div>';
  }
  function apercuPossible(f) { return f.genre === 'image' || f.genre === 'video' || f.genre === 'audio' || (f.genre === 'texte' && f.taille < 2e6); }

  function rendreActions(lot, c) {
    var box = lot.el.querySelector('.lot-act'); box.innerHTML = '';
    function bouton(html, cls, fn) { var b = h('button', cls || 'mini-txt', html); b.type = 'button'; b.onclick = fn; box.appendChild(b); return b; }
    var enCours = c.etat === 'envoi' || c.etat === 'reception' || c.etat === 'attente' || c.etat === 'pause' || c.etat === 'attenteApp';
    if (lot.sens === 'in') {
      var prets = lot.fichiers.filter(function (f) { return f.blob; });
      if (prets.length === 1 && lot.n === 1) {
        var f = prets[0];
        if (apercuPossible(f)) bouton(ICO.oeil + 'Aperçu', 'mini-txt', function () { ouvrirVisio(f); });
        if (peutPartager([f])) bouton(ICO.partage + 'Partager', 'mini-txt', function () { partagerFichiers([f]); });
        bouton(ICO.dl + (f.telecharge ? 'Téléchargé ✓' : 'Télécharger'), 'mini-txt fort', function () { dlFichier(f); rendreLot(lot); });
      } else if (prets.length) {
        if (peutPartager(prets) && prets.length <= 30) bouton(ICO.partage + 'Partager', 'mini-txt', function () { partagerFichiers(prets); });
        bouton(ICO.zip + 'Tout en .zip' + (prets.length < lot.n ? ' (' + prets.length + ')' : ''), 'mini-txt fort', function () { zipper(prets, nomZip(lot)); });
      }
      if (!prets.length && lot.fichiers.some(function (x) { return x.etat === 'libere'; })) box.appendChild(h('span', 'libere', 'Effacé de la mémoire'));
      if (enCours) bouton(ICO.x + 'Annuler', 'mini-txt danger', function () { lot.fichiers.forEach(function (x) { if (x.etat !== 'fini') net.refuser(x.id); }); });
    } else {
      if (enCours) bouton(ICO.x + 'Annuler', 'mini-txt danger', function () {
        lot.fichiers.forEach(function (x) { net.annuler(x.id); Object.keys(x.par).forEach(function (k) { if (x.par[k].etat !== 'fini') x.par[k].etat = 'annule'; }); });
        if (lot.enAttente) { lot.enAttente = false; enAttente = enAttente.filter(function (y) { return y.lot !== lot; }); }
        lot.annuleAvant = !lot.cibles.length;
        rendreLot(lot);
      });
      if (c.etat === 'erreur' || (c.etats.erreur || c.etats.illisible)) bouton(ICO.refaire + 'Réessayer', 'mini-txt fort', function () { reessayerLot(lot); });
    }
  }
  function reessayerLot(lot) {
    var ouverts = net.ouverts(), n = 0;
    lot.fichiers.forEach(function (f) {
      Object.keys(f.par).forEach(function (c) {
        if ((f.par[c].etat === 'erreur') && ouverts.indexOf(c) >= 0) {
          f.par[c] = { ack: 0, etat: 'attente' }; n++;
          net.envoyerFichier([c], f.file, { id: f.id, nom: f.nom, chemin: f.chemin, type: f.type, lot: lot.id, lotN: lot.n, lotTaille: lot.taille });
        }
      });
    });
    if (!n) toast('L\'appareil n\'est plus connecté. Relie-le puis réessaie.', 'err', 3500);
    rendreLot(lot);
  }
  var LIB_ETAT = { attenteApp: 'En attente d\'un appareil…', attente: 'En attente…', envoi: 'Envoi', reception: 'Réception', pause: 'Coupure — reprise dès la reconnexion…', fini: '', erreur: 'Échec', annule: 'Annulé' };
  function majProgres(lot) {
    var el = lot.el; if (!el) return;
    var c = calcul(lot), now = performance.now();
    if (c.etat !== lot.dernierEtat && (c.etat === 'fini' || lot.dernierEtat === 'fini' || c.etat === 'erreur' || c.etat === 'annule')) { lot.dernierEtat = c.etat; rendreLot(lot); return; }
    if (c.etat !== lot.dernierEtat) { lot.dernierEtat = c.etat; rendreActions(lot, c); }
    if (!lot.tPrev) { lot.tPrev = now; lot.faitPrev = c.fait; }
    else if (now - lot.tPrev > 350) {
      var inst = (c.fait - lot.faitPrev) / ((now - lot.tPrev) / 1000);
      lot.ema = lot.ema ? lot.ema * 0.65 + inst * 0.35 : inst; lot.tPrev = now; lot.faitPrev = c.fait;
    }
    if (c.etat === 'fini' && !lot.fin) { lot.fin = now; }
    var p = el.querySelector('.prog'); if (!p) return;
    p.setAttribute('aria-valuenow', Math.round(c.pct));
    p.querySelector('i').style.width = c.pct.toFixed(2) + '%';
    p.className = 'prog e-' + c.etat;
    var et = p.querySelector('.p-etat'), vit = p.querySelector('.p-vit');
    if (c.etat === 'fini') {
      var duree = lot.fin && lot.debut ? (lot.fin - lot.debut) / 1000 : 0;
      et.innerHTML = ICO.ok + (lot.sens === 'out' ? (lot.cibles.length > 1 ? 'Envoyé à tous' : 'Envoyé') : 'Reçu');
      vit.textContent = duree > 0.3 && c.total > 2e6 ? PP.duree(duree) + ' · ' + PP.octets(c.total / duree) + '/s en moyenne' : '';
      lot.stats = { duree: duree, debit: duree ? c.total / duree : 0 };
    } else if (c.etat === 'envoi' || c.etat === 'reception') {
      et.textContent = LIB_ETAT[c.etat] + '… ' + Math.floor(c.pct) + ' %';
      vit.textContent = lot.ema > 1000 ? PP.octets(lot.ema) + '/s' + (lot.ema > 0 && c.total > c.fait ? ' · ' + PP.duree((c.total - c.fait) / lot.ema) + ' restantes' : '') : PP.octets(c.fait) + ' / ' + PP.octets(c.total);
    } else {
      et.textContent = LIB_ETAT[c.etat] || '';
      vit.textContent = c.etat === 'pause' || c.etat === 'erreur' ? PP.octets(c.fait) + ' / ' + PP.octets(c.total) : '';
    }
    var d = el.querySelector('.dest');
    if (d) d.innerHTML = lot.cibles.map(function (cc) {
      var tot = lot.taille, fa = 0, fini = true;
      lot.fichiers.forEach(function (f) { var q = f.par[cc] || {}; fa += q.etat === 'fini' ? f.taille : (q.ack || 0); if (q.etat !== 'fini') fini = false; });
      return '<span class="d-puce' + (fini ? ' ok' : '') + '">' + esc(emoApp(cc)) + ' ' + (fini ? '✓' : Math.floor(tot ? fa / tot * 100 : 0) + ' %') + '</span>';
    }).join('');
    majVeille();
  }

  /* ---------- téléchargement, partage, zip ---------- */
  function cheminComplet(f) { return (f.chemin ? f.chemin + '/' : '') + f.nom; }
  function dlFichier(f) { if (!f.blob) return; telecharger(f.blob, f.nom); f.telecharge = true; majMemoire(); }
  function peutPartager(fs) {
    if (!navigator.canShare || !TACTILE) return false;
    try { return navigator.canShare({ files: fs.map(function (f) { return new File([f.blob], f.nom, { type: f.type || f.blob.type }); }) }); } catch (e) { return false; }
  }
  async function partagerFichiers(fs) {
    try { await navigator.share({ files: fs.map(function (f) { return new File([f.blob], f.nom, { type: f.type || f.blob.type }); }) }); fs.forEach(function (f) { f.telecharge = true; }); }
    catch (e) { if (e && e.name !== 'AbortError') toast('Partage impossible', 'err'); }
  }
  function nomZip(lot) { var d = dossierCommun(lot.fichiers); return (d || 'passe-passe-' + horodatage()) + '.zip'; }
  function horodatage() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + '_' + String(d.getHours()).padStart(2, '0') + 'h' + String(d.getMinutes()).padStart(2, '0'); }
  function zipper(fs, nom) {
    var z = PP.zip(fs.map(function (f) { return { nom: cheminComplet(f), blob: f.blob, crc: f.crc }; }));
    if (!z) { toast('Trop gros pour un seul .zip (4 Go max) : télécharge les fichiers un par un.', 'err', 4000); return; }
    telecharger(z, nom); fs.forEach(function (f) { f.telecharge = true; }); majMemoire();
    toast('📦 ' + fs.length + ' fichiers · ' + PP.octets(z.size), 'ok');
  }

  /* ---------- galerie des reçus ---------- */
  function rendreGalerie() {
    var g = $('galerie'); g.innerHTML = '';
    $('nb-recus').hidden = !recus.length; $('nb-recus').textContent = recus.length;
    $('zip-tout').disabled = $('vider').disabled = !recus.length;
    $('recus-info').textContent = recus.length ? recus.length + ' fichier' + (recus.length > 1 ? 's' : '') + ' · ' + PP.octets(recus.reduce(function (s, f) { return s + f.taille; }, 0)) : 'Rien reçu pour l\'instant.';
    recus.slice().reverse().forEach(function (f) {
      var t = h('div', 'tuile');
      t.innerHTML = vignette(f, false) + '<div class="tuile-txt"><b title="' + esc(cheminComplet(f)) + '">' + esc(f.nom) + '</b><small>' + PP.octets(f.taille) + ' · ' + esc(emoApp(f.de)) + '</small></div>' +
        '<button type="button" class="mini dlg1" aria-label="Télécharger ' + esc(f.nom) + '" title="Télécharger">' + (f.telecharge ? ICO.ok : ICO.dl) + '</button>';
      var v = t.querySelector('[data-vis]'); if (v) v.onclick = function () { ouvrirVisio(f); };
      t.querySelector('.dlg1').onclick = function () { dlFichier(f); rendreGalerie(); };
      g.appendChild(t);
    });
    majMemoire();
  }
  function majMemoire() {
    var n = recus.reduce(function (s, f) { return s + (f.blob ? f.taille : 0); }, 0);
    $('memoire').textContent = n ? PP.octets(n) + ' en mémoire' : '';
  }
  $('zip-tout').onclick = function () { zipper(recus.filter(function (f) { return f.blob; }), 'passe-passe-' + horodatage() + '.zip'); rendreGalerie(); };
  $('vider').onclick = function () {
    var pas = recus.filter(function (f) { return !f.telecharge; }).length;
    if (pas && !confirm(pas + ' fichier(s) pas encore téléchargé(s). Les effacer de la mémoire quand même ?')) return;
    recus.forEach(function (f) { if (f.url) URL.revokeObjectURL(f.url); f.blob = null; f.url = null; f.etat = 'libere'; });
    var touches = new Set(recus.map(function (f) { return f.lot; }));
    recus.length = 0; rendreGalerie();
    touches.forEach(function (l) { if (l) rendreLot(l); });
    toast('Mémoire libérée');
  };
  function choisirOnglet(o) {
    var fil = o === 'fil';
    $('tab-fil').classList.toggle('actif', fil); $('tab-recus').classList.toggle('actif', !fil);
    $('tab-fil').setAttribute('aria-selected', fil); $('tab-recus').setAttribute('aria-selected', !fil);
    $('fil').hidden = !fil; $('recus').hidden = fil;
  }
  $('tab-fil').onclick = function () { choisirOnglet('fil'); };
  $('tab-recus').onclick = function () { choisirOnglet('recus'); };

  /* ---------- aperçu plein écran ---------- */
  var visioF = null;
  async function ouvrirVisio(f) {
    var src = f.url || (f.blob ? (f.url = URL.createObjectURL(f.blob)) : null);
    if (!src) return;
    visioF = f;
    var c = $('visio-contenu'); c.innerHTML = '';
    if (f.genre === 'image') c.innerHTML = '<img src="' + src + '" alt="' + esc(f.nom) + '">';
    else if (f.genre === 'video') c.innerHTML = '<video src="' + src + '" controls autoplay playsinline></video>';
    else if (f.genre === 'audio') c.innerHTML = '<div class="audio-box"><span>🎵</span><audio src="' + src + '" controls autoplay></audio></div>';
    else if (f.genre === 'texte') { var pre = h('pre', 'apercu-txt'); pre.textContent = await (f.blob || f.file).text(); c.appendChild(pre); }
    $('visio-nom').textContent = f.nom + ' · ' + PP.octets(f.taille);
    $('visio-dl').hidden = !f.blob;
    $('visio').hidden = false; $('visio-x').focus();
    document.body.classList.add('fige');
  }
  function fermerVisio() { $('visio').hidden = true; $('visio-contenu').innerHTML = ''; document.body.classList.remove('fige'); visioF = null; }
  $('visio-x').onclick = fermerVisio;
  $('visio').onclick = function (e) { if (e.target === this || e.target.id === 'visio-contenu') fermerVisio(); };
  $('visio-dl').onclick = function () { if (visioF) { dlFichier(visioF); var l = visioF.lot; if (l) rendreLot(l); rendreGalerie(); } };
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('visio').hidden) fermerVisio(); });

  /* ---------- composition ---------- */
  var ta = $('texte');
  function ajusterTa() { ta.style.height = 'auto'; ta.style.height = Math.min(160, ta.scrollHeight) + 'px'; }
  ta.addEventListener('input', ajusterTa);
  ta.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey && !TACTILE && !e.isComposing) { e.preventDefault(); $('compo').requestSubmit(); }
  });
  $('compo').onsubmit = function (e) { e.preventDefault(); if (!ta.value.trim()) { ta.focus(); return; } envoyerTexte(ta.value); ta.value = ''; ajusterTa(); if (!TACTILE) ta.focus(); };
  $('btn-fichiers').onclick = function () { $('in-fichiers').click(); };
  $('btn-dossier').onclick = function () { $('in-dossier').click(); };
  $('in-fichiers').onchange = function () { envoyerFichiers(Array.from(this.files).map(function (f) { return { file: f }; })); this.value = ''; };
  $('in-dossier').onchange = function () {
    envoyerFichiers(Array.from(this.files).map(function (f) { var r = f.webkitRelativePath || ''; return { file: f, chemin: r.split('/').slice(0, -1).join('/') }; }));
    this.value = '';
  };
  if (!('webkitdirectory' in document.createElement('input')) || /iPhone|iPad|Android/i.test(navigator.userAgent)) $('btn-dossier').hidden = true;

  function nommerColle(f, i) {
    if (f.name && !/^image\.(png|jpe?g|gif|webp)$/i.test(f.name)) return f;
    var ext = (f.type.split('/')[1] || 'png').replace('jpeg', 'jpg');
    return new File([f], 'image-collee-' + horodatage() + (i ? '-' + (i + 1) : '') + '.' + ext, { type: f.type });
  }
  document.addEventListener('paste', function (e) {
    var cd = e.clipboardData; if (!cd) return;
    var fs = Array.from(cd.files || []);
    if (fs.length) { e.preventDefault(); envoyerFichiers(fs.map(function (f, i) { return { file: nommerColle(f, i) }; })); return; }
    var t = cd.getData('text');
    var ae = document.activeElement;
    if (t && !(ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA'))) { e.preventDefault(); ta.value += t; ajusterTa(); ta.focus(); }
  });
  $('btn-presse').onclick = async function () {
    try {
      if (navigator.clipboard && navigator.clipboard.read) {
        var items = await navigator.clipboard.read(), fs = [];
        for (var i = 0; i < items.length; i++) {
          var it = items[i], img = it.types.find(function (t) { return /^image\//.test(t); });
          if (img) { var b = await it.getType(img); fs.push({ file: nommerColle(new File([b], 'image.' + img.split('/')[1], { type: img }), fs.length) }); }
          else if (it.types.indexOf('text/plain') >= 0) { var tx = await (await it.getType('text/plain')).text(); if (tx.trim()) { envoyerTexte(tx); toast('Presse-papiers envoyé', 'ok'); } }
        }
        if (fs.length) envoyerFichiers(fs);
        else if (!items.length) toast('Le presse-papiers est vide');
        return;
      }
      var t = await navigator.clipboard.readText();
      if (t && t.trim()) { envoyerTexte(t); toast('Presse-papiers envoyé', 'ok'); } else toast('Le presse-papiers est vide');
    } catch (e) { toast(TACTILE ? 'Accès refusé : colle plutôt dans la zone de message.' : 'Accès au presse-papiers refusé : utilise Ctrl+V.', 'err', 3500); }
  };

  /* ---------- glisser-déposer (fichiers + dossiers) ---------- */
  var compteurDrag = 0;
  function aDesFichiers(e) { return e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types || [], 'Files') >= 0; }
  window.addEventListener('dragenter', function (e) {
    if (!aDesFichiers(e)) return;
    e.preventDefault(); compteurDrag++;
    var codes = codesCibles();
    $('depot-txt').textContent = !codes.length ? 'Lâche : ça partira dès qu\'un appareil se connecte' : codes.length > 1 ? 'Lâche pour envoyer à tous (' + codes.length + ')' : 'Lâche pour envoyer à ' + emoApp(codes[0]) + ' ' + nomApp(codes[0]);
    $('depot').hidden = false;
  });
  window.addEventListener('dragover', function (e) { if (aDesFichiers(e)) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; } });
  window.addEventListener('dragleave', function (e) { if (!aDesFichiers(e)) return; compteurDrag = Math.max(0, compteurDrag - 1); if (!compteurDrag) $('depot').hidden = true; });
  window.addEventListener('drop', async function (e) {
    if (!aDesFichiers(e)) return;
    e.preventDefault(); compteurDrag = 0; $('depot').hidden = true;
    var items = Array.from(e.dataTransfer.items || []), entrees = [];
    items.forEach(function (it) { var en = it.webkitGetAsEntry && it.webkitGetAsEntry(); if (en) entrees.push(en); });
    if (!entrees.length || !entrees.some(function (en) { return en.isDirectory; })) {
      envoyerFichiers(Array.from(e.dataTransfer.files).map(function (f) { return { file: f }; })); return;
    }
    var res = [];
    await Promise.all(entrees.map(function (en) { return parcourir(en, '', res); }));
    envoyerFichiers(res);
  });
  function parcourir(en, chemin, res) {
    if (en.isFile) return new Promise(function (ok) { en.file(function (f) { res.push({ file: f, chemin: chemin }); ok(); }, function () { ok(); }); });
    if (!en.isDirectory) return Promise.resolve();
    var lecteur = en.createReader(), sous = chemin ? chemin + '/' + en.name : en.name;
    return new Promise(function (ok) {
      var tout = [];
      (function lot() {
        lecteur.readEntries(function (es) {
          if (!es.length) { Promise.all(tout.map(function (x) { return parcourir(x, sous, res); })).then(ok); return; }
          tout = tout.concat(es); lot();
        }, function () { ok(); });
      })();
    });
  }

  /* ---------- boutons de la salle ---------- */
  $('copier-lien').onclick = async function () { if (await copier(lienSalle())) toast('Lien copié : ouvre-le sur l\'autre appareil', 'ok'); };
  $('mon-code').onclick = async function () { if (await copier(moi.code)) toast('Code copié', 'ok'); };
  if (navigator.share && TACTILE) { $('partager-lien').hidden = false; $('partager-lien').onclick = function () { navigator.share({ title: 'Passe-Passe', text: 'Rejoins mon Passe-Passe', url: lienSalle() }).catch(function () { /* */ }); }; }
  $('btn-ajout').onclick = function () { document.body.classList.add('ajout'); $('fermer-ajout').hidden = false; $('carte-code').scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  $('fermer-ajout').onclick = function () { document.body.classList.remove('ajout'); };
  $('btn-quitter').onclick = function () {
    if (!confirm('Quitter la salle ? Les autres appareils seront déconnectés de celui-ci.')) return;
    Object.keys(appareils).forEach(function (c) { delete recents[c]; });
    ecrire('pp-recents', recents);
    net.quitterTout();
  };
  $('btn-nouveau-code').onclick = function () {
    if (!confirm('Changer de code ? Les appareils reliés seront déconnectés et l\'ancien code ne marchera plus.')) return;
    Object.keys(appareils).forEach(function (c) { delete recents[c]; }); ecrire('pp-recents', recents);
    net.nouveauCode(); prefs.code = moi.code; ecrire('pp-moi', prefs); afficherMoi(); $('d-aide').close(); toast('Nouveau code : ' + codeJoli(moi.code), 'ok');
  };
  $('btn-aide').onclick = function () { ouvrirDlg($('d-aide')); };
  document.querySelectorAll('dialog').forEach(function (d) { d.addEventListener('click', function (e) { if (e.target === d) d.close(); }); });

  /* ---------- profil ---------- */
  var emoChoisi = moi.e;
  function rendreEmojis() {
    var box = $('profil-emojis'); box.innerHTML = '';
    PP.EMOJIS.forEach(function (em) {
      var b = h('button', 'emo' + (em === emoChoisi ? ' actif' : ''), em); b.type = 'button';
      b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', em === emoChoisi); b.setAttribute('aria-label', em);
      b.onclick = function () { emoChoisi = em; rendreEmojis(); };
      box.appendChild(b);
    });
  }
  $('moi').onclick = function () { emoChoisi = moi.e; $('profil-nom').value = moi.n; rendreEmojis(); ouvrirDlg($('d-profil')); };
  $('profil-hasard').onclick = function () { var x = PP.nomAuHasard(); $('profil-nom').value = x.n; emoChoisi = x.e; rendreEmojis(); };
  $('f-profil').onsubmit = function (e) {
    e.preventDefault();
    var n = $('profil-nom').value.trim().slice(0, 32); if (!n) return;
    prefs.n = n; prefs.e = emoChoisi; ecrire('pp-moi', prefs);
    net.renommer({ n: n, e: emoChoisi }); afficherMoi(); $('d-profil').close();
  };

  /* ---------- scanner intégré (si le navigateur sait lire les QR) ---------- */
  if ('BarcodeDetector' in window && navigator.mediaDevices && TACTILE) {
    $('btn-scan').hidden = false;
    var flux = null, boucle = 0;
    $('btn-scan').onclick = async function () {
      var d = $('d-scan'); ouvrirDlg(d); $('scan-msg').textContent = '';
      try {
        var det = new window.BarcodeDetector({ formats: ['qr_code'] });
        flux = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        var v = $('scan-video'); v.srcObject = flux; await v.play();
        var tick = async function () {
          if (!d.open) return;
          try {
            var r = await det.detect(v);
            for (var i = 0; i < r.length; i++) {
              var m = String(r[i].rawValue).match(/#([A-Za-z]{6})\b/) || String(r[i].rawValue).match(/^([A-Za-z]{6})$/);
              var c = m && PP.normCode(m[1]);
              if (c) { d.close(); lancerRejoindre(c); return; }
            }
          } catch (e) { /* */ }
          boucle = setTimeout(tick, 250);
        };
        tick();
      } catch (e) { $('scan-msg').className = 'rj-msg err'; $('scan-msg').textContent = 'Caméra indisponible. Utilise l\'appareil photo du téléphone ou tape le code.'; }
    };
    $('d-scan').addEventListener('close', function () { clearTimeout(boucle); if (flux) flux.getTracks().forEach(function (t) { t.stop(); }); flux = null; });
  }

  /* ---------- notifications discrètes, veille, fermeture ---------- */
  function signalerArrivee() {
    if (document.hidden) { nonVus++; document.title = '(' + nonVus + ') Passe-Passe'; }
    if (navigator.vibrate && TACTILE) try { navigator.vibrate(25); } catch (e) { /* */ }
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { nonVus = 0; document.title = 'Passe-Passe · transfert entre tes appareils'; } else majVeille(); });
  var verrou = null, tVeille = 0;
  function majVeille() {
    clearTimeout(tVeille);
    tVeille = setTimeout(async function () {
      var actif = net.occupe();
      try {
        if (actif && !verrou && navigator.wakeLock && !document.hidden) { verrou = await navigator.wakeLock.request('screen'); verrou.addEventListener('release', function () { verrou = null; }); }
        else if (!actif && verrou) { await verrou.release(); verrou = null; }
      } catch (e) { /* */ }
    }, 300);
  }
  window.addEventListener('beforeunload', function (e) {
    if (net.occupe() || recus.some(function (f) { return f.blob && !f.telecharge; })) { e.preventDefault(); e.returnValue = ''; }
  });
  window.addEventListener('pagehide', function (e) { if (!e.persisted) net.direAuRevoir(); });

  /* ---------- arrivée par lien (#CODE) ou par le menu Partager ---------- */
  var m = (location.hash || '').match(/^#([A-Za-z]{6})$/);
  if (m && PP.normCode(m[1]) && PP.normCode(m[1]) !== moi.code) {
    rejoindreEnCours = PP.normCode(m[1]);
    $('rj-msg').className = 'rj-msg attente';
    $('rj-msg').innerHTML = '<i class="spin" aria-hidden="true"></i> Connexion à <b>' + esc(codeJoli(rejoindreEnCours)) + '</b>…';
  }
  var viaPartage = /[?&]partage=1/.test(location.search);
  if (location.hash || location.search) history.replaceState(null, '', location.pathname);
  if (viaPartage) recupererPartage();
  async function recupererPartage() {
    try {
      var cache = await caches.open('passe-passe-partage'), cles = await cache.keys(), fs = [], texte = '';
      for (var i = 0; i < cles.length; i++) {
        var r = await cache.match(cles[i]);
        if (/\/__partage\/meta$/.test(cles[i].url)) { var j = await r.json(); texte = [j.title, j.text, j.url].filter(Boolean).join('\n'); }
        else { var b = await r.blob(); fs.push({ file: new File([b], decodeURIComponent(r.headers.get('x-nom') || 'fichier'), { type: b.type }) }); }
        await cache.delete(cles[i]);
      }
      if (texte.trim()) envoyerTexte(texte);
      if (fs.length) envoyerFichiers(fs);
      if (texte.trim() || fs.length) toast('Reçu depuis le menu Partager : ' + (net.ouverts().length ? 'envoi en cours' : 'ça partira dès qu\'un appareil se connecte'), 'ok', 3500);
    } catch (e) { /* */ }
  }

  /* ---------- appli installable ---------- */
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js?v=1').catch(function () { /* */ }); });
  }

  if (!window.Peer || !window.RTCPeerConnection) majSignal('incompatible');
  afficherMoi();
  if (!net.signalOk()) majSignal('attente');
})();
