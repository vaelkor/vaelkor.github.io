/* Passe-Passe — réseau : salle en maillage WebRTC (PeerJS), transferts découpés avec contrôle de débit,
 * reprise après coupure et vérification CRC32. Le serveur PeerJS ne sert qu'à se présenter : aucune donnée n'y passe. */
(function (root) {
  'use strict';
  var PP = root.PP = root.PP || {};
  var PREFIXE = 'passepasse-v1-';
  var LETTRES = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  var LONG = 6;
  var HAUT = 8 * 1024 * 1024;        // on arrête de remplir le tampon WebRTC au-delà…
  var BAS = 2 * 1024 * 1024;         // … et on reprend en dessous
  var LECTURE = 2 * 1024 * 1024;     // taille de lecture disque
  var PAQUET_BLOB = 16 * 1024 * 1024;// regroupement côté réception (le navigateur peut ranger les Blob sur disque)
  var DELAI_OUVERTURE = 16000;
  var DELAI_PERTE = 45000;

  PP.CODE_LONG = LONG;
  PP.genCode = function () {
    var r = new Uint8Array(LONG), s = ''; crypto.getRandomValues(r);
    for (var i = 0; i < LONG; i++) s += LETTRES[r[i] % LETTRES.length];
    return s;
  };
  PP.normCode = function (c) {
    c = String(c || '').toUpperCase().replace(/[^A-Z]/g, '');
    return new RegExp('^[' + LETTRES + ']{' + LONG + '}$').test(c) ? c : null;
  };
  function pid(code) { return PREFIXE + code.toLowerCase(); }
  function codeDe(id) { return String(id || '').slice(PREFIXE.length).toUpperCase(); }

  /* ev : { pret(code), signal(etat), appareil(code, info, nouveau), parti(code, definitif), echec(code, raison),
   *        route(code, type), message(code, msg), lu(code, id), infos(code, info),
   *        rxDebut(code, rx), rxProgres(code, rx), rxFin(code, rx, blob, etat),
   *        txProgres(code, tr), txFin(code, tr, etat), exclu(code) } */
  PP.Reseau = function (moi, ev) {
    var R = this;
    var peer = null, mort = false, signalOk = false, essaiSignal = 0, timerSignal = null;
    var liens = {}, tentatives = {}, bloques = {}, rxs = {}, dejaVus = {};
    R.liens = liens; R.rxs = rxs;
    R.moi = moi;

    function emit(nom) { var f = ev[nom]; if (f) { try { f.apply(null, [].slice.call(arguments, 1)); } catch (e) { console.error(e); } } }

    /* ---------- signalisation ---------- */
    function demarrer() {
      if (mort) return;
      try {
        peer = new root.Peer(pid(moi.code), { debug: 0 });
      } catch (e) { emit('signal', 'incompatible'); return; }
      var p = peer;
      p.on('open', function () {
        if (p !== peer) return;
        essaiSignal = 0; signalOk = true;
        emit('signal', 'ok'); emit('pret', moi.code);
      });
      p.on('connection', function (conn) {
        if (p !== peer) return;
        var c = codeDe(conn.peer);
        if (bloques[c] || !PP.normCode(c)) { try { conn.close(); } catch (e) { /* */ } return; }
        brancher(conn, false, c);
      });
      p.on('disconnected', function () {
        if (p !== peer || mort) return;
        signalOk = false; emit('signal', 'perdu');
        relancerSignal(function () { if (p === peer && p.disconnected && !p.destroyed) { try { p.reconnect(); } catch (e) { recreer(); } } else if (p.destroyed) recreer(); });
      });
      p.on('error', function (e) {
        if (p !== peer || mort) return;
        var t = e && e.type || 'inconnu';
        if (t === 'peer-unavailable') {
          var m = String(e.message || '').match(/peer\s+(\S+)/i), c = m ? codeDe(m[1]) : null;
          if (c && tentatives[c]) { var tt = tentatives[c]; finTentative(c); if (tt.manuel) emit('echec', c, 'absent'); }
          return;
        }
        if (t === 'unavailable-id') {
          // code déjà utilisé (autre onglet ?) -> on en prend un autre
          moi.code = PP.genCode(); moi.codeTemporaire = true;
          try { p.destroy(); } catch (er) { /* */ }
          peer = null; setTimeout(demarrer, 50); return;
        }
        if (t === 'browser-incompatible') { emit('signal', 'incompatible'); return; }
        if (t === 'webrtc' || t === 'negotiation-failed' || t === 'connection-closed') return; // géré par connexion
        // network, server-error, socket-error, socket-closed, ssl-unavailable…
        signalOk = false; emit('signal', 'perdu');
        relancerSignal(function () {
          if (p !== peer) return;
          if (p.destroyed) recreer();
          else if (p.disconnected) { try { p.reconnect(); } catch (er) { recreer(); } }
        });
      });
    }
    function recreer() { try { peer && peer.destroy(); } catch (e) { /* */ } peer = null; demarrer(); }
    function relancerSignal(f) {
      clearTimeout(timerSignal);
      var d = Math.min(15000, 1500 * Math.pow(1.6, essaiSignal++));
      timerSignal = setTimeout(f, d);
    }
    R.reessayerSignal = function () { essaiSignal = 0; clearTimeout(timerSignal); if (!peer || peer.destroyed) recreer(); else if (peer.disconnected) { try { peer.reconnect(); } catch (e) { recreer(); } } };
    R.signalOk = function () { return signalOk; };
    R.nouveauCode = function () {
      R.quitterTout();
      moi.code = PP.genCode(); moi.codeTemporaire = false;
      try { peer && peer.destroy(); } catch (e) { /* */ }
      peer = null; demarrer();
    };

    /* ---------- connexions ---------- */
    R.connecter = function (code, manuel) {
      code = PP.normCode(code);
      if (!code || code === moi.code || !peer || peer.destroyed) { if (manuel && code === moi.code) emit('echec', code, 'soi'); return false; }
      if (bloques[code]) { if (manuel) delete bloques[code]; else return false; }
      var l = liens[code];
      if (l && l.ouvert) { if (manuel) emit('appareil', code, l.info, false); return true; }
      if (tentatives[code]) { if (manuel) tentatives[code].manuel = true; return true; }
      if (!signalOk) { if (manuel) emit('echec', code, 'serveur'); return false; }
      var conn;
      try { conn = peer.connect(pid(code), { reliable: true, serialization: 'raw' }); } catch (e) { if (manuel) emit('echec', code, 'ice'); return false; }
      if (!conn) { if (manuel) emit('echec', code, 'serveur'); return false; }
      var t = tentatives[code] = { conn: conn, manuel: !!manuel };
      t.timer = setTimeout(function () {
        if (tentatives[code] !== t) return;
        finTentative(code);
        try { conn.close(); } catch (e) { /* */ }
        if (t.manuel) emit('echec', code, 'ice');
      }, DELAI_OUVERTURE);
      brancher(conn, true, code);
      return true;
    };
    function finTentative(code) { var t = tentatives[code]; if (t) { clearTimeout(t.timer); delete tentatives[code]; } }

    function brancher(conn, sortant, code) {
      conn._ppSortant = sortant;
      var surOuverture = function () {
        if (mort) return;
        if (tentatives[code] && tentatives[code].conn === conn) finTentative(code);
        var dc = conn.dataChannel;
        if (!dc) return;
        dc.binaryType = 'arraybuffer';
        var l = liens[code];
        if (l && l.ouvert && l.conn && l.conn !== conn) {
          // deux connexions entre les mêmes appareils : on garde celle ouverte par le plus petit code (même choix des deux côtés)
          var petit = moi.code < code ? moi.code : code;
          var initNouv = sortant ? moi.code : code, initAnc = l.conn._ppSortant ? moi.code : code;
          var garderNouv = initNouv === initAnc ? true : initNouv === petit;
          if (!garderNouv) { conn._ppDoublon = true; try { conn.close(); } catch (e) { /* */ } return; }
          l.conn._ppDoublon = true; var vieux = l.conn;
          lienBas(l, vieux, true);
          try { vieux.close(); } catch (e) { /* */ }
        }
        if (!l) l = liens[code] = { code: code, txs: [], attenteRecu: {}, n: 0, info: null, ouvert: false, rxActif: null };
        clearTimeout(l.perteTimer); clearTimeout(l.reconTimer); l.essais = 0;
        l.conn = conn; l.dc = dc; l.ouvert = true; l.bye = false; l.salue = false;
        try { dc.bufferedAmountLowThreshold = BAS; } catch (e) { /* */ }
        var max = 65536;
        try { var sc = conn.peerConnection && conn.peerConnection.sctp; if (sc && sc.maxMessageSize) max = Math.min(sc.maxMessageSize, 262144); } catch (e) { /* */ }
        l.morceau = Math.max(16384, max - 64);
        ctrl(l, { t: 'salut', info: infoMoi(), pairs: pairsSauf(code), v: 1 });
        setTimeout(function () { detecterRoute(l, conn); }, 900);
      };
      conn.on('open', surOuverture);
      conn.on('data', function (d) {
        var l = liens[code];
        if (!l || l.conn !== conn) return;
        if (typeof d === 'string') { var m; try { m = JSON.parse(d); } catch (e) { return; } if (m && typeof m.t === 'string') recevoirCtrl(l, m); }
        else if (d instanceof ArrayBuffer) recevoirMorceau(l, d);
        else if (d && d.buffer instanceof ArrayBuffer) recevoirMorceau(l, d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength));
      });
      var ferme = function () {
        if (tentatives[code] && tentatives[code].conn === conn) {
          var t = tentatives[code]; finTentative(code);
          if (t.manuel && !conn._ppDoublon) emit('echec', code, 'ice');
        }
        var l = liens[code];
        if (l && l.conn === conn && !conn._ppDoublon) lienBas(l, conn, false);
      };
      conn.on('close', ferme);
      conn.on('error', ferme);
      var pc = conn.peerConnection;
      if (pc) pc.addEventListener('iceconnectionstatechange', function () {
        var s = pc.iceConnectionState;
        if (s === 'failed' || s === 'closed') { ferme(); try { conn.close(); } catch (e) { /* */ } }
      });
    }

    function lienBas(l, conn, remplace) {
      if (!l.ouvert || l.conn !== conn) return;
      l.ouvert = false; l.conn = null; l.dc = null;
      // tout ce qui était en cours repasse en pause : ce sera repris (pas recommencé) à la reconnexion
      if (l.actif) { l.actif.etat = 'pause'; l.actif = null; }
      Object.keys(l.attenteRecu).forEach(function (id) { var tr = l.attenteRecu[id]; tr.etat = 'pause'; });
      l.attenteRecu = {};
      l.txs.forEach(function (tr) { if (tr.etat === 'offre' || tr.etat === 'envoi' || tr.etat === 'verif') tr.etat = 'pause'; emit('txProgres', l.code, tr); });
      if (l.rxActif && l.rxActif.etat === 'reception') { l.rxActif.etat = 'pause'; emit('rxProgres', l.code, l.rxActif); }
      l.rxActif = null;
      if (remplace) return;
      if (l.bye || mort) { supprimer(l); return; }
      emit('parti', l.code, false);
      l.essais = 0;
      var tenter = function () {
        if (l.ouvert || mort || liens[l.code] !== l) return;
        R.connecter(l.code, false);
        l.reconTimer = setTimeout(tenter, Math.min(8000, 2000 + 1000 * (l.essais++)));
      };
      l.reconTimer = setTimeout(tenter, moi.code < l.code ? 600 : 1800);
      l.perteTimer = setTimeout(function () { if (!l.ouvert) supprimer(l); }, DELAI_PERTE);
    }
    function supprimer(l) {
      clearTimeout(l.perteTimer); clearTimeout(l.reconTimer);
      if (liens[l.code] !== l) return;
      delete liens[l.code];
      l.txs.forEach(function (tr) { if (tr.etat !== 'fini' && tr.etat !== 'annule') { tr.etat = 'erreur'; emit('txFin', l.code, tr, 'erreur'); } });
      l.txs = [];
      Object.keys(rxs).forEach(function (id) { var rx = rxs[id]; if (rx.de === l.code && rx.etat !== 'fini' && rx.etat !== 'annule') finRx(rx, null, 'erreur'); });
      emit('parti', l.code, true);
    }

    function detecterRoute(l, conn) {
      var pc = conn.peerConnection;
      if (!pc || !pc.getStats || l.conn !== conn) return;
      pc.getStats().then(function (st) {
        var paire = null, cand = {};
        st.forEach(function (r) {
          if (r.type === 'transport' && r.selectedCandidatePairId) paire = st.get(r.selectedCandidatePairId) || paire;
          if (r.type === 'local-candidate' || r.type === 'remote-candidate') cand[r.id] = r;
        });
        if (!paire) st.forEach(function (r) { if (r.type === 'candidate-pair' && (r.selected || (r.nominated && r.state === 'succeeded'))) paire = r; });
        if (!paire) return;
        var a = cand[paire.localCandidateId], b = cand[paire.remoteCandidateId];
        var ta = a && (a.candidateType || a.type), tb = b && (b.candidateType || b.type);
        var route = (ta === 'relay' || tb === 'relay') ? 'relais' : (ta === 'host' && tb === 'host') ? 'local' : 'internet';
        l.route = route; emit('route', l.code, route);
      }).catch(function () { /* */ });
    }

    function infoMoi() { return { n: moi.n, e: moi.e, k: moi.k, sid: moi.sid }; }
    function pairsSauf(code) { return Object.keys(liens).filter(function (c) { return c !== code && liens[c].ouvert; }); }
    function ctrl(l, obj) {
      if (!l || !l.ouvert || !l.dc || l.dc.readyState !== 'open') return false;
      try { l.dc.send(JSON.stringify(obj)); return true; } catch (e) { return false; }
    }
    function diffuserPairs() { Object.keys(liens).forEach(function (c) { var l = liens[c]; if (l.ouvert && l.salue) ctrl(l, { t: 'pairs', pairs: pairsSauf(c) }); }); }
    function rejoindrePairs(liste) {
      (Array.isArray(liste) ? liste : []).slice(0, 30).forEach(function (c) {
        c = PP.normCode(c);
        if (c && c !== moi.code && !liens[c] && !bloques[c]) R.connecter(c, false);
      });
    }

    /* ---------- messages de contrôle ---------- */
    function recevoirCtrl(l, m) {
      switch (m.t) {
        case 'salut': {
          var info = propre(m.info), nouveau = !dejaVus[l.code];
          if (l.info && l.info.sid && info.sid !== l.info.sid) {
            // l'autre appareil a rechargé la page : ses envois partiels sont perdus
            Object.keys(rxs).forEach(function (id) { var rx = rxs[id]; if (rx.de === l.code && rx.etat !== 'fini' && rx.etat !== 'annule') finRx(rx, null, 'erreur'); });
          }
          dejaVus[l.code] = true; l.info = info; l.salue = true;
          emit('appareil', l.code, info, nouveau);
          rejoindrePairs(m.pairs);
          diffuserPairs();
          l.txs.forEach(function (tr) { if (tr.etat === 'pause') tr.etat = 'attente'; });
          pomper(l);
          break;
        }
        case 'pairs': rejoindrePairs(m.pairs); break;
        case 'info': l.info = propre(m.info); emit('infos', l.code, l.info); break;
        case 'bye': l.bye = true; try { l.conn && l.conn.close(); } catch (e) { /* */ } break;
        case 'exclure': {
          var c = PP.normCode(m.code);
          if (c && c !== moi.code) { bloques[c] = true; var lx = liens[c]; if (lx) { lx.bye = true; try { lx.conn && lx.conn.close(); } catch (e) { /* */ } supprimer(lx); } }
          else if (c === moi.code) emit('exclu', l.code);
          break;
        }
        case 'msg':
          if (typeof m.texte === 'string' && typeof m.id === 'string') {
            ctrl(l, { t: 'lu', id: m.id });
            if (!dejaVus['m' + m.id]) { dejaVus['m' + m.id] = 1; emit('message', l.code, { id: m.id, texte: m.texte.slice(0, 200000), quand: Date.now() }); }
          }
          break;
        case 'lu': emit('lu', l.code, String(m.id)); break;
        case 'offre': recevoirOffre(l, m); break;
        case 'fin': recevoirFin(l, m); break;
        case 'ok': {
          var tr = l.actif;
          if (tr && tr.id === m.id && tr.etat === 'offre') { tr.etat = 'envoi'; tr.ack = +m.depuis || 0; tr.reprisDe = tr.ack; diffuser(l, tr, Math.max(0, Math.min(tr.taille, +m.depuis || 0))); }
          break;
        }
        case 'non': {
          var t2 = trouverTx(l, m.id);
          if (t2) { t2.etat = 'annule'; retirerTx(l, t2); emit('txFin', l.code, t2, 'refuse'); if (l.actif === t2) { l.actif = null; pomper(l); } }
          break;
        }
        case 'prog': { var t3 = trouverTx(l, m.id); if (t3 && t3.etat !== 'fini') { t3.ack = +m.recu || 0; emit('txProgres', l.code, t3); } break; }
        case 'recu': {
          var t4 = trouverTx(l, m.id);
          if (!t4) break;
          delete l.attenteRecu[t4.id];
          if (m.ok) { t4.etat = 'fini'; t4.ack = t4.taille; retirerTx(l, t4); emit('txFin', l.code, t4, 'fini'); }
          else if ((t4.reessais = (t4.reessais || 0) + 1) <= 2) { t4.etat = 'attente'; t4.ack = 0; emit('txProgres', l.code, t4); }
          else { t4.etat = 'erreur'; retirerTx(l, t4); emit('txFin', l.code, t4, 'erreur'); }
          pomper(l);
          break;
        }
        case 'stop': {
          var t5 = trouverTx(l, m.id);
          if (t5) { t5.etat = 'annule'; retirerTx(l, t5); delete l.attenteRecu[t5.id]; emit('txFin', l.code, t5, 'annule'); if (l.actif === t5) { l.actif = null; pomper(l); } }
          var rx = rxs[m.id];
          if (rx && rx.de === l.code && rx.etat !== 'fini') finRx(rx, null, 'annule');
          break;
        }
      }
    }
    function propre(i) {
      i = i || {};
      return { n: String(i.n || 'Appareil').slice(0, 32), e: String(i.e || '📱').slice(0, 8), k: ['pc', 'tel', 'tablette'].indexOf(i.k) >= 0 ? i.k : 'pc', sid: String(i.sid || '').slice(0, 24) };
    }

    /* ---------- envoi ---------- */
    R.envoyerTexte = function (codes, id, texte) {
      var ok = [];
      codes.forEach(function (c) { if (ctrl(liens[c], { t: 'msg', id: id, texte: texte })) ok.push(c); });
      return ok;
    };
    /* meta : { id, nom, chemin, type, lot, lotN, lotTaille } */
    R.envoyerFichier = function (codes, fichier, meta) {
      codes.forEach(function (c) {
        var l = liens[c];
        if (!l) return;
        var tr = {
          id: meta.id, code: c, fichier: fichier, nom: meta.nom, chemin: meta.chemin || '', taille: fichier.size,
          type: meta.type || fichier.type || '', lot: meta.lot, lotN: meta.lotN, lotTaille: meta.lotTaille,
          etat: 'attente', ack: 0, crc: 0, crcPos: 0
        };
        l.txs.push(tr);
        emit('txProgres', c, tr);
      });
      codes.forEach(function (c) { if (liens[c]) pomper(liens[c]); });
    };
    function trouverTx(l, id) { for (var i = 0; i < l.txs.length; i++) if (l.txs[i].id === id) return l.txs[i]; return l.attenteRecu[id] || null; }
    function retirerTx(l, tr) { var i = l.txs.indexOf(tr); if (i >= 0) l.txs.splice(i, 1); }

    function pomper(l) {
      if (!l.ouvert || l.actif || !l.salue) return;
      var tr = null;
      for (var i = 0; i < l.txs.length; i++) if (l.txs[i].etat === 'attente' || l.txs[i].etat === 'pause') { tr = l.txs[i]; break; }
      if (!tr) return;
      l.actif = tr; tr.etat = 'offre'; tr.n = (++l.n) >>> 0;
      ctrl(l, { t: 'offre', id: tr.id, n: tr.n, nom: tr.nom, chemin: tr.chemin, taille: tr.taille, type: tr.type, lot: tr.lot, lotN: tr.lotN, lotTaille: tr.lotTaille });
      emit('txProgres', l.code, tr);
    }

    function attendreBas(dc) {
      return new Promise(function (ok) {
        var fini = false, t;
        function f() { if (fini) return; fini = true; clearTimeout(t); dc.removeEventListener('bufferedamountlow', f); dc.removeEventListener('close', f); ok(); }
        dc.addEventListener('bufferedamountlow', f);
        dc.addEventListener('close', f);
        t = setTimeout(f, 250); // filet de sécurité
      });
    }

    async function diffuser(l, tr, depuis) {
      var dc = l.dc, n = tr.n, taille = tr.taille, f = tr.fichier, M = l.morceau || 65472;
      var vivant = function () { return l.dc === dc && l.ouvert && l.actif === tr && tr.etat === 'envoi' && dc.readyState === 'open'; };
      try {
        // le CRC couvre tout le fichier : si on reprend plus loin, on rattrape le début localement
        if (tr.crcPos > depuis) { tr.crc = 0; tr.crcPos = 0; }
        while (tr.crcPos < depuis) {
          var b0 = new Uint8Array(await f.slice(tr.crcPos, Math.min(depuis, tr.crcPos + LECTURE)).arrayBuffer());
          tr.crc = PP.crc32(tr.crc, b0); tr.crcPos += b0.length;
          if (!vivant()) return;
        }
        var pos = depuis;
        while (pos < taille) {
          var lu = await f.slice(pos, Math.min(taille, pos + LECTURE)).arrayBuffer();
          if (!vivant()) return;
          var u = new Uint8Array(lu);
          if (!u.length) throw new Error('lecture vide');
          if (tr.crcPos === pos) { tr.crc = PP.crc32(tr.crc, u); tr.crcPos += u.length; }
          for (var p = 0; p < u.length; p += M) {
            while (dc.bufferedAmount > HAUT) { await attendreBas(dc); if (!vivant()) return; }
            if (!vivant()) return;
            var part = u.subarray(p, Math.min(u.length, p + M));
            var trame = new Uint8Array(part.length + 4);
            new DataView(trame.buffer).setUint32(0, n);
            trame.set(part, 4);
            dc.send(trame.buffer);
          }
          pos += u.length;
          tr.envoye = pos;
        }
        if (!vivant()) return;
        ctrl(l, { t: 'fin', id: tr.id, crc: tr.crc });
        tr.etat = 'verif';
        l.attenteRecu[tr.id] = tr;
        l.actif = null;
        emit('txProgres', l.code, tr);
        pomper(l);
      } catch (e) {
        if (l.actif === tr) {
          if (tr.fichier && e && (e.name === 'NotReadableError' || e.name === 'NotFoundError' || e.message === 'lecture vide')) {
            // fichier devenu illisible (supprimé, déplacé…)
            tr.etat = 'erreur'; l.actif = null; retirerTx(l, tr); ctrl(l, { t: 'stop', id: tr.id });
            emit('txFin', l.code, tr, 'illisible'); pomper(l);
          } else { tr.etat = 'pause'; l.actif = null; setTimeout(function () { pomper(l); }, 500); }
        }
      }
    }

    R.annuler = function (id, code) {
      Object.keys(liens).forEach(function (c) {
        if (code && c !== code) return;
        var l = liens[c], tr = trouverTx(l, id);
        if (!tr) return;
        tr.etat = 'annule'; retirerTx(l, tr); delete l.attenteRecu[id];
        ctrl(l, { t: 'stop', id: id });
        emit('txFin', c, tr, 'annule');
        if (l.actif === tr) { l.actif = null; pomper(l); }
      });
    };

    /* ---------- réception ---------- */
    function recevoirOffre(l, m) {
      if (typeof m.id !== 'string' || !isFinite(m.taille) || m.taille < 0) return;
      var rx = rxs[m.id];
      if (rx && rx.de === l.code) {
        if (rx.etat === 'fini') { ctrl(l, { t: 'recu', id: m.id, ok: true }); return; }
        if (rx.etat === 'annule') { ctrl(l, { t: 'non', id: m.id }); return; }
        if (rx.etat === 'erreur') { remettreAZero(rx); }
        rx.n = m.n >>> 0; rx.etat = 'reception'; l.rxActif = rx;
        ctrl(l, { t: 'ok', id: m.id, depuis: rx.recu });
        emit('rxProgres', l.code, rx);
        return;
      }
      rx = rxs[m.id] = {
        id: m.id, de: l.code, n: m.n >>> 0, nom: nettoyerNom(m.nom), chemin: nettoyerChemin(m.chemin), taille: +m.taille,
        type: String(m.type || '').slice(0, 120), lot: String(m.lot || m.id), lotN: Math.max(1, +m.lotN || 1), lotTaille: +m.lotTaille || +m.taille,
        recu: 0, crc: 0, parts: [], blobs: [], tailleParts: 0, etat: 'reception', debut: Date.now()
      };
      l.rxActif = rx;
      emit('rxDebut', l.code, rx);
      ctrl(l, { t: 'ok', id: m.id, depuis: 0 });
    }
    function remettreAZero(rx) { rx.recu = 0; rx.crc = 0; rx.parts = []; rx.blobs = []; rx.tailleParts = 0; }
    function nettoyerNom(n) { n = String(n || 'fichier').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').trim().slice(0, 180); return n || 'fichier'; }
    function nettoyerChemin(c) { return String(c || '').replace(/\\/g, '/').split('/').filter(function (s) { return s && s !== '.' && s !== '..'; }).map(nettoyerNom).join('/').slice(0, 400); }

    function recevoirMorceau(l, ab) {
      var rx = l.rxActif;
      if (!rx || rx.etat !== 'reception' || ab.byteLength < 4) return;
      if (new DataView(ab).getUint32(0) !== rx.n) return;
      var u = new Uint8Array(ab, 4);
      if (rx.recu + u.length > rx.taille) { finRx(rx, null, 'erreur'); ctrl(l, { t: 'stop', id: rx.id }); return; }
      rx.crc = PP.crc32(rx.crc, u);
      rx.parts.push(u); rx.recu += u.length; rx.tailleParts += u.length;
      if (rx.tailleParts >= PAQUET_BLOB) { rx.blobs.push(new Blob(rx.parts)); rx.parts = []; rx.tailleParts = 0; }
      var t = performance.now();
      if (!rx.tAck || t - rx.tAck > 200 || rx.recu === rx.taille) { rx.tAck = t; ctrl(l, { t: 'prog', id: rx.id, recu: rx.recu }); emit('rxProgres', l.code, rx); }
    }
    function finRx(rx, blob, etat) {
      rx.etat = etat; rx.parts = []; rx.blobs = [];
      var l = liens[rx.de]; if (l && l.rxActif === rx) l.rxActif = null;
      emit('rxFin', rx.de, rx, blob, etat);
    }
    function recevoirFin(l, m) {
      var rx = rxs[m.id];
      if (!rx || rx.de !== l.code || rx.etat !== 'reception') return;
      if (rx.recu === rx.taille && (m.crc >>> 0) === rx.crc) {
        var blob = new Blob(rx.blobs.concat(rx.parts), { type: rx.type || 'application/octet-stream' });
        rx.verifie = true;
        ctrl(l, { t: 'recu', id: rx.id, ok: true });
        finRx(rx, blob, 'fini');
      } else {
        // données abîmées : on redemande depuis le début
        remettreAZero(rx); rx.reessais = (rx.reessais || 0) + 1;
        ctrl(l, { t: 'recu', id: rx.id, ok: false });
        emit('rxProgres', l.code, rx);
      }
    }
    R.refuser = function (id) {
      var rx = rxs[id]; if (!rx || rx.etat === 'fini') return;
      ctrl(liens[rx.de], { t: 'stop', id: id });
      finRx(rx, null, 'annule');
    };

    /* ---------- salle ---------- */
    R.renommer = function (info) {
      moi.n = info.n; moi.e = info.e;
      Object.keys(liens).forEach(function (c) { ctrl(liens[c], { t: 'info', info: infoMoi() }); });
    };
    R.exclure = function (code) {
      bloques[code] = true;
      var l = liens[code];
      Object.keys(liens).forEach(function (c) { if (c !== code) ctrl(liens[c], { t: 'exclure', code: code }); });
      if (l) { ctrl(l, { t: 'bye' }); l.bye = true; try { l.conn && l.conn.close(); } catch (e) { /* */ } supprimer(l); }
    };
    R.quitterTout = function () {
      Object.keys(liens).forEach(function (c) { var l = liens[c]; ctrl(l, { t: 'bye' }); l.bye = true; try { l.conn && l.conn.close(); } catch (e) { /* */ } supprimer(l); });
      Object.keys(tentatives).forEach(function (c) { try { tentatives[c].conn.close(); } catch (e) { /* */ } finTentative(c); });
    };
    R.direAuRevoir = function () { Object.keys(liens).forEach(function (c) { ctrl(liens[c], { t: 'bye' }); }); };
    R.ouverts = function () { return Object.keys(liens).filter(function (c) { return liens[c].ouvert && liens[c].salue; }); };
    R.occupe = function () {
      return Object.keys(liens).some(function (c) { return liens[c].txs.length > 0 || Object.keys(liens[c].attenteRecu).length > 0; }) ||
        Object.keys(rxs).some(function (id) { return rxs[id].etat === 'reception'; });
    };
    R.detruire = function () { mort = true; R.quitterTout(); try { peer && peer.destroy(); } catch (e) { /* */ } };

    demarrer();
  };
})(typeof window !== 'undefined' ? window : this);
