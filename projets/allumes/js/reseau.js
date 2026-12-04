/* Les Allumés — transport : WebRTC via PeerJS (signalisation PeerServer public), en pair-à-pair.
 * Uniquement des chaînes JSON circulent ; l'hôte valide tout ce qu'il reçoit. */
(function (root) {
  'use strict';
  var AL = root.AL = root.AL || {};
  var N = AL.Net = {};
  N.PREFIX = 'allumes-baston-v1-';
  N.LETTRES = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  N.genCode = function () { var s = ''; for (var i = 0; i < 5; i++) s += N.LETTRES[Math.floor(Math.random() * N.LETTRES.length)]; return s; };
  N.validCode = function (c) { return typeof c === 'string' && /^[A-HJ-NP-Z]{5}$/.test(c); };
  N.peerId = function (code) { return N.PREFIX + code.toLowerCase(); };
  N.dispo = function () { return typeof root.Peer === 'function'; };

  /* Canal « non fiable » (ni ordre ni renvoi) ouvert à côté du canal PeerJS, pour les instantanés et les entrées :
   * un paquet perdu est simplement remplacé par le suivant, sans bloquer les autres. Négocié des deux côtés (même id). */
  function canalRapide(conn, onMsg) {
    var o = { dc: null, ok: false };
    try {
      var pc = conn.peerConnection;
      if (!pc || !pc.createDataChannel) return o;
      var dc = pc.createDataChannel('allumes-rapide', { negotiated: true, id: 77, ordered: false, maxRetransmits: 0 });
      o.dc = dc;
      dc.onopen = function () { o.ok = true; };
      dc.onclose = function () { o.ok = false; };
      dc.onerror = function () { o.ok = false; };
      dc.onmessage = function (e) { if (typeof e.data === 'string') onMsg(e.data); };
    } catch (e) { o.dc = null; }
    return o;
  }
  function envoieRapide(r, conn, str) {
    if (r && r.ok && r.dc && r.dc.readyState === 'open' && r.dc.bufferedAmount < 65536 && str.length < 60000) { try { r.dc.send(str); return; } catch (e) { /* */ } }
    if (conn && conn.open) { try { conn.send(str); } catch (e) { /* */ } }
  }
  N.rapideActif = function (r) { return !!(r && r.ok); };

  /* Hôte : h = { onOpen(code), onConn(id), onData(id, str), onClose(id), onError(type) } */
  N.host = function (code, h) {
    var conns = {}, rapides = {}, n = 0, dead = false, peer;
    try { peer = new root.Peer(N.peerId(code), { debug: 0 }); } catch (e) { setTimeout(function () { h.onError('init'); }, 0); return { send: function () {}, close: function () {}, destroy: function () {} }; }
    peer.on('open', function () { h.onOpen(code); });
    peer.on('error', function (e) { if (!dead) h.onError(e && e.type || 'inconnu'); });
    peer.on('disconnected', function () {
      if (!dead) setTimeout(function () { if (!dead && peer.disconnected && !peer.destroyed) { try { peer.reconnect(); } catch (e) { /* */ } } }, 2000);
    });
    peer.on('connection', function (conn) {
      var id = 'c' + (++n), opened = false;
      conns[id] = conn;
      conn.on('open', function () { opened = true; rapides[id] = canalRapide(conn, function (d) { if (conns[id]) h.onData(id, d); }); h.onConn(id); });
      conn.on('data', function (d) { if (conns[id] && opened) h.onData(id, d); });
      function gone() { if (conns[id]) { delete conns[id]; if (opened) h.onClose(id); } }
      conn.on('close', gone);
      conn.on('error', gone);
      if (conn.peerConnection) conn.peerConnection.addEventListener('iceconnectionstatechange', function () {
        var s = conn.peerConnection && conn.peerConnection.iceConnectionState;
        if (s === 'failed' || s === 'closed') gone();
      });
    });
    return {
      send: function (id, str) { var c = conns[id]; if (c && c.open) { try { c.send(str); } catch (e) { /* */ } } },
      sendU: function (id, str) { var c = conns[id]; if (c) envoieRapide(rapides[id], c, str); },
      rapide: function (id) { return N.rapideActif(rapides[id]); },
      close: function (id) { var c = conns[id]; if (c) { delete conns[id]; delete rapides[id]; try { c.close(); } catch (e) { /* */ } } },
      destroy: function () { dead = true; try { peer.destroy(); } catch (e) { /* */ } }
    };
  };

  /* Invité : h = { onOpen(), onData(str), onClose(), onError(type) } */
  N.join = function (code, h) {
    var dead = false, conn = null, opened = false, peer, rapide = null;
    var to = setTimeout(function () { if (!opened && !dead) { fail('timeout'); } }, 20000);
    function fail(t) { if (dead) return; dead = true; clearTimeout(to); try { peer.destroy(); } catch (e) { /* */ } h.onError(t); }
    try { peer = new root.Peer({ debug: 0 }); } catch (e) { setTimeout(function () { fail('init'); }, 0); return { send: function () {}, close: function () {} }; }
    peer.on('open', function () {
      conn = peer.connect(N.peerId(code), { reliable: true });
      conn.on('open', function () { opened = true; clearTimeout(to); rapide = canalRapide(conn, function (d) { if (!dead) h.onData(d); }); h.onOpen(); });
      conn.on('data', function (d) { if (!dead) h.onData(d); });
      conn.on('close', function () { if (!dead) { dead = true; clearTimeout(to); try { peer.destroy(); } catch (e) { /* */ } if (opened) h.onClose(); else h.onError('ferme'); } });
      conn.on('error', function () { /* close suivra */ });
    });
    peer.on('error', function (e) { var t = e && e.type || 'inconnu'; if (opened && t !== 'peer-unavailable') return; fail(t); });
    return {
      send: function (str) { if (conn && conn.open) { try { conn.send(str); } catch (e) { /* */ } } },
      sendU: function (str) { envoieRapide(rapide, conn, str); },
      rapide: function () { return N.rapideActif(rapide); },
      close: function () { if (dead) return; dead = true; clearTimeout(to); try { conn && conn.close(); } catch (e) { /* */ } try { peer.destroy(); } catch (e) { /* */ } }
    };
  };
})(typeof window !== 'undefined' ? window : this);
