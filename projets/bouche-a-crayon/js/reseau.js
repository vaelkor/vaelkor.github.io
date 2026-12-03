/* Bouche-à-Crayon — transport : WebRTC via PeerJS (signalisation PeerServer public), en pair-à-pair.
 * Uniquement des chaînes JSON circulent ; la validation se fait dans logique.js. */
(function (root) {
  'use strict';
  var BC = root.BC = root.BC || {};
  var N = BC.Net = {};
  N.PREFIX = 'bouche-a-crayon-v1-';
  N.LETTRES = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  N.genCode = function () { var s = ''; for (var i = 0; i < 5; i++) s += N.LETTRES[Math.floor(Math.random() * N.LETTRES.length)]; return s; };
  N.validCode = function (c) { return typeof c === 'string' && /^[A-HJ-NP-Z]{5}$/.test(c); };
  N.peerId = function (code) { return N.PREFIX + code.toLowerCase(); };
  N.dispo = function () { return typeof root.Peer === 'function'; };

  /* Hôte : h = { onOpen(code), onConn(id), onData(id, str), onClose(id), onError(type) } */
  N.host = function (code, h) {
    var conns = {}, n = 0, dead = false, peer;
    try { peer = new root.Peer(N.peerId(code), { debug: 0 }); } catch (e) { setTimeout(function () { h.onError('init'); }, 0); return { send: function () {}, close: function () {}, destroy: function () {} }; }
    peer.on('open', function () { h.onOpen(code); });
    peer.on('error', function (e) { if (!dead) h.onError(e && e.type || 'inconnu'); });
    peer.on('disconnected', function () {
      // perte du serveur de signalisation : les connexions établies continuent, on se réenregistre
      if (!dead) setTimeout(function () { if (!dead && peer.disconnected && !peer.destroyed) { try { peer.reconnect(); } catch (e) { /* */ } } }, 2000);
    });
    peer.on('connection', function (conn) {
      var id = 'c' + (++n), opened = false;
      conns[id] = conn;
      conn.on('open', function () { opened = true; h.onConn(id); });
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
      close: function (id) { var c = conns[id]; if (c) { delete conns[id]; try { c.close(); } catch (e) { /* */ } } },
      destroy: function () { dead = true; try { peer.destroy(); } catch (e) { /* */ } }
    };
  };

  /* Invité : h = { onOpen(), onData(str), onClose(), onError(type) } */
  N.join = function (code, h) {
    var dead = false, conn = null, opened = false, peer;
    var to = setTimeout(function () { if (!opened && !dead) { fail('timeout'); } }, 20000);
    function fail(t) { if (dead) return; dead = true; clearTimeout(to); try { peer.destroy(); } catch (e) { /* */ } h.onError(t); }
    try { peer = new root.Peer({ debug: 0 }); } catch (e) { setTimeout(function () { fail('init'); }, 0); return { send: function () {}, close: function () {} }; }
    peer.on('open', function () {
      conn = peer.connect(N.peerId(code), { reliable: true });
      conn.on('open', function () { opened = true; clearTimeout(to); h.onOpen(); });
      conn.on('data', function (d) { if (!dead) h.onData(d); });
      conn.on('close', function () { if (!dead) { dead = true; clearTimeout(to); try { peer.destroy(); } catch (e) { /* */ } if (opened) h.onClose(); else h.onError('ferme'); } });
      conn.on('error', function () { /* close suivra */ });
    });
    peer.on('error', function (e) { var t = e && e.type || 'inconnu'; if (opened && t !== 'peer-unavailable') return; fail(t); });
    return {
      send: function (str) { if (conn && conn.open) { try { conn.send(str); } catch (e) { /* */ } } },
      close: function () { if (dead) return; dead = true; clearTimeout(to); try { conn && conn.close(); } catch (e) { /* */ } try { peer.destroy(); } catch (e) { /* */ } }
    };
  };
})(typeof window !== 'undefined' ? window : this);
