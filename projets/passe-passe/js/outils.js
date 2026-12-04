/* Passe-Passe — outils : CRC32 rapide, écriture de ZIP (stockage sans compression), noms d'appareils, formats. */
(function (root) {
  'use strict';
  var PP = root.PP = root.PP || {};

  /* ---------- CRC32 (tranches de 8 octets) ---------- */
  var T = new Int32Array(256 * 8);
  (function () {
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
      T[n] = c;
    }
    for (n = 0; n < 256; n++) for (k = 1; k < 8; k++) { var p = T[(k - 1) * 256 + n]; T[k * 256 + n] = (p >>> 8) ^ T[p & 255]; }
  })();
  /* crc32(précédent, Uint8Array) -> nouveau CRC (non signé). Commencer avec 0. */
  PP.crc32 = function (prev, u8) {
    var crc = ~prev, i = 0, len = u8.length, end8 = len - (len & 7);
    for (; i < end8; i += 8) {
      var a = crc ^ (u8[i] | (u8[i + 1] << 8) | (u8[i + 2] << 16) | (u8[i + 3] << 24));
      crc = T[1792 + (a & 255)] ^ T[1536 + ((a >>> 8) & 255)] ^ T[1280 + ((a >>> 16) & 255)] ^ T[1024 + (a >>> 24)] ^
        T[768 + u8[i + 4]] ^ T[512 + u8[i + 5]] ^ T[256 + u8[i + 6]] ^ T[u8[i + 7]];
    }
    for (; i < len; i++) crc = T[(crc ^ u8[i]) & 255] ^ (crc >>> 8);
    return (~crc) >>> 0;
  };

  /* ---------- ZIP « stocké » : aucun octet n'est recopié, on assemble des Blob ---------- */
  function dosDate(d) {
    return {
      t: (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1),
      d: ((Math.max(1980, d.getFullYear()) - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()
    };
  }
  /* entrees : [{ nom: 'dossier/photo.jpg', blob: Blob, crc: number, date?: Date }] -> Blob | null si trop gros */
  PP.zip = function (entrees) {
    var enc = new TextEncoder(), parts = [], central = [], off = 0, vus = {};
    if (entrees.length > 65000) return null;
    for (var i = 0; i < entrees.length; i++) {
      var e = entrees[i], nom = dedoublonner(e.nom.replace(/^\/+/, '').replace(/\\/g, '/'), vus);
      var n = enc.encode(nom), taille = e.blob.size, dt = dosDate(e.date || new Date());
      if (off + taille + 30 + n.length > 0xFFFFFFF0) return null; // il faudrait du ZIP64
      var h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
      h.setUint16(10, dt.t, true); h.setUint16(12, dt.d, true); h.setUint32(14, e.crc >>> 0, true);
      h.setUint32(18, taille, true); h.setUint32(22, taille, true); h.setUint16(26, n.length, true); h.setUint16(28, 0, true);
      parts.push(h.buffer, n, e.blob);
      var c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true);
      c.setUint16(10, 0, true); c.setUint16(12, dt.t, true); c.setUint16(14, dt.d, true); c.setUint32(16, e.crc >>> 0, true);
      c.setUint32(20, taille, true); c.setUint32(24, taille, true); c.setUint16(28, n.length, true);
      c.setUint32(42, off, true);
      central.push(c.buffer, n);
      off += 30 + n.length + taille;
    }
    var cdTaille = central.reduce(function (s, b) { return s + b.byteLength; }, 0);
    var fin = new DataView(new ArrayBuffer(22));
    fin.setUint32(0, 0x06054b50, true); fin.setUint16(8, entrees.length, true); fin.setUint16(10, entrees.length, true);
    fin.setUint32(12, cdTaille, true); fin.setUint32(16, off, true);
    return new Blob(parts.concat(central, [fin.buffer]), { type: 'application/zip' });
  };
  function dedoublonner(nom, vus) {
    if (!vus[nom.toLowerCase()]) { vus[nom.toLowerCase()] = 1; return nom; }
    var m = nom.match(/^(.*?)(\.[^./]*)?$/), k = 2, essai;
    do { essai = m[1] + ' (' + k + ')' + (m[2] || ''); k++; } while (vus[essai.toLowerCase()]);
    vus[essai.toLowerCase()] = 1;
    return essai;
  }

  /* ---------- noms d'appareils ---------- */
  var ANIMAUX = [
    ['🦊', 'Renard', 'm'], ['🐼', 'Panda', 'm'], ['🐨', 'Koala', 'm'], ['🦉', 'Hibou', 'm'], ['🐬', 'Dauphin', 'm'],
    ['🦁', 'Lion', 'm'], ['🐯', 'Tigre', 'm'], ['🐧', 'Pingouin', 'm'], ['🐙', 'Poulpe', 'm'], ['🦔', 'Hérisson', 'm'],
    ['🦫', 'Castor', 'm'], ['🦩', 'Flamant', 'm'], ['🦚', 'Paon', 'm'], ['🦜', 'Perroquet', 'm'], ['🦙', 'Lama', 'm'],
    ['🦝', 'Raton', 'm'], ['🦈', 'Requin', 'm'], ['🦋', 'Papillon', 'm'], ['🐉', 'Dragon', 'm'], ['🐻', 'Ours', 'm'],
    ['🐺', 'Loup', 'm'], ['🐱', 'Chat', 'm'], ['🐰', 'Lapin', 'm'], ['🦌', 'Cerf', 'm'], ['🦀', 'Crabe', 'm'],
    ['🦦', 'Loutre', 'f'], ['🐳', 'Baleine', 'f'], ['🦄', 'Licorne', 'f'], ['🐢', 'Tortue', 'f'], ['🐝', 'Abeille', 'f'],
    ['🐸', 'Grenouille', 'f'], ['🦒', 'Girafe', 'f'], ['🐞', 'Coccinelle', 'f'], ['🐭', 'Souris', 'f'], ['🦓', 'Zèbre', 'm']
  ];
  var ADJ = [
    ['Cosmique'], ['Rapide'], ['Malicieux', 'Malicieuse'], ['Agile'], ['Électrique'], ['Mystérieux', 'Mystérieuse'],
    ['Joyeux', 'Joyeuse'], ['Turbo'], ['Lunaire'], ['Sauvage'], ['Brillant', 'Brillante'], ['Curieux', 'Curieuse'],
    ['Rusé', 'Rusée'], ['Zen'], ['Pétillant', 'Pétillante'], ['Doré', 'Dorée'], ['Nocturne'], ['Galactique'],
    ['Intrépide'], ['Futé', 'Futée'], ['Magique'], ['Légendaire'], ['Volant', 'Volante'], ['Rêveur', 'Rêveuse']
  ];
  PP.EMOJIS = ANIMAUX.map(function (a) { return a[0]; });
  function hasard(t) { return t[Math.floor(Math.random() * t.length)]; }
  PP.nomAuHasard = function () {
    var a = hasard(ANIMAUX), j = hasard(ADJ);
    return { e: a[0], n: a[1] + ' ' + (a[2] === 'f' && j[1] ? j[1] : j[0]) };
  };
  PP.typeAppareil = function () {
    var ua = navigator.userAgent || '';
    if (/iPad|Tablet/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'tablette';
    if (/Android|iPhone|iPod|Mobile/i.test(ua)) return 'tel';
    return 'pc';
  };
  PP.idAuHasard = function (n) {
    var s = '', a = 'abcdefghijkmnpqrstuvwxyz23456789', r = new Uint8Array(n || 12);
    crypto.getRandomValues(r);
    for (var i = 0; i < r.length; i++) s += a[r[i] % a.length];
    return s;
  };

  /* ---------- formats ---------- */
  PP.octets = function (n) {
    if (!isFinite(n) || n < 0) n = 0;
    if (n < 1000) return n + ' o';
    var u = ['Ko', 'Mo', 'Go', 'To'], i = -1;
    do { n /= 1000; i++; } while (n >= 1000 && i < u.length - 1);
    return (n >= 100 ? Math.round(n) : n.toFixed(n >= 10 ? 1 : 2).replace(/\.?0+$/, '')).toString().replace('.', ',') + ' ' + u[i];
  };
  PP.duree = function (s) {
    if (!isFinite(s) || s < 0) return '';
    s = Math.ceil(s);
    if (s < 60) return s + ' s';
    var m = Math.floor(s / 60); s = s % 60;
    if (m < 60) return m + ' min' + (s ? ' ' + String(s).padStart(2, '0') : '');
    return Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0');
  };
  PP.heure = function (t) { var d = new Date(t); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
})(typeof window !== 'undefined' ? window : this);
