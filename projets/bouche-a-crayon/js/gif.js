/* Bouche-à-Crayon — export d'un carnet en GIF animé (encodeur GIF89a maison, LZW, aucune dépendance). */
(function (root) {
  'use strict';
  var BC = root.BC = root.BC || {};
  var L = BC.L, D = BC.D;
  var G = BC.GIF = {};

  /* ----- palette : cube 6×6×6 + couleurs du jeu + gris ; l'indice 255 = transparent ----- */
  function hexRgb(h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function palette() {
    var p = [], vu = {};
    function add(c) { var k = (c[0] << 16) | (c[1] << 8) | c[2]; if (vu[k] || p.length >= 255) return; vu[k] = 1; p.push(c); }
    L.PALETTE.forEach(function (h) { add(hexRgb(h)); });
    ['#08050e', '#120822', '#150c26', '#1f1236', '#1d1233', '#a855f7', '#f472b6', '#a78bfa', '#f5edff', '#b9a7d6', '#6b5b8a', '#e9e2f5', '#1b1325'].forEach(function (h) { add(hexRgb(h)); });
    for (var r = 0; r < 6; r++) for (var g = 0; g < 6; g++) for (var b = 0; b < 6; b++) add([r * 51, g * 51, b * 51]);
    for (var k = 8; p.length < 255; k += 9) add([k % 256, k % 256, k % 256]);
    p.push([0, 0, 0]); // 255 : transparent
    return p;
  }
  G.encode = function (frames, w, h) {
    var pal = palette(), cache = new Map(), out = [];
    function nearest(r, g, b) {
      var key = (r << 16) | (g << 8) | b, v = cache.get(key);
      if (v !== undefined) return v;
      var best = 0, bd = 1e9;
      for (var i = 0; i < 255; i++) { var c = pal[i], dr = c[0] - r, dg = c[1] - g, db = c[2] - b, d = dr * dr * 3 + dg * dg * 4 + db * db * 2; if (d < bd) { bd = d; best = i; if (!d) break; } }
      cache.set(key, best);
      return best;
    }
    function u16(n) { out.push(n & 255, (n >> 8) & 255); }
    function str(s) { for (var i = 0; i < s.length; i++) out.push(s.charCodeAt(i)); }
    str('GIF89a'); u16(w); u16(h); out.push(0xf7, 0, 0); // palette globale de 256 couleurs
    pal.forEach(function (c) { out.push(c[0], c[1], c[2]); });
    out.push(0x21, 0xff, 11); str('NETSCAPE2.0'); out.push(3, 1); u16(0); out.push(0); // boucle infinie
    var prev = null;
    frames.forEach(function (f) {
      var px = f.data, n = w * h, idx = new Uint8Array(n);
      for (var i = 0, q = 0; i < n; i++, q += 4) idx[i] = nearest(px[q], px[q + 1], px[q + 2]);
      var enc = idx, transp = !!prev;
      if (prev) { enc = new Uint8Array(n); for (i = 0; i < n; i++) enc[i] = idx[i] === prev[i] ? 255 : idx[i]; }
      prev = idx;
      out.push(0x21, 0xf9, 4, (1 << 2) | (transp ? 1 : 0)); u16(f.delay || 10); out.push(255, 0);
      out.push(0x2c); u16(0); u16(0); u16(w); u16(h); out.push(0);
      lzw(enc, 8, out);
    });
    out.push(0x3b);
    return new Uint8Array(out);
  };
  function lzw(ind, min, out) {
    out.push(min);
    var clear = 1 << min, eoi = clear + 1, next = eoi + 1, size = min + 1, dict = new Map();
    var cur = 0, nb = 0, bytes = [];
    function emit(c) { cur |= c << nb; nb += size; while (nb >= 8) { bytes.push(cur & 255); cur >>>= 8; nb -= 8; } }
    emit(clear);
    var prefix = ind[0];
    for (var i = 1; i < ind.length; i++) {
      var k = ind[i], key = prefix * 256 + k, v = dict.get(key);
      if (v !== undefined) { prefix = v; continue; }
      emit(prefix);
      if (next === 4096) { emit(clear); dict.clear(); next = eoi + 1; size = min + 1; }
      else { if (next >= (1 << size)) size++; dict.set(key, next++); }
      prefix = k;
    }
    emit(prefix); emit(eoi);
    if (nb > 0) bytes.push(cur & 255);
    for (var o = 0; o < bytes.length; o += 255) { var l = Math.min(255, bytes.length - o); out.push(l); for (var j = 0; j < l; j++) out.push(bytes[o + j]); }
    out.push(0);
  }

  /* ----- images d'un carnet ----- */
  var GW = 480, GH = 420, BX = 40, BY = 104, BW = 400, BH = 300;
  // album : { nom, av, mode, pages:[{k, nom, av, text, draw, bs, missing, auto, mod}] } ; fin(blob) ; progres(0..1)
  G.carnet = function (album, fin, progres) {
    var c = document.createElement('canvas'); c.width = GW; c.height = GH;
    var ctx = c.getContext('2d', { willReadFrequently: true }), frames = [];
    var dc = D.makeCanvas(), dctx = dc.getContext('2d');
    function fond(i, pg, verbe) {
      var g = ctx.createLinearGradient(0, 0, GW, GH); g.addColorStop(0, '#1f1236'); g.addColorStop(1, '#08050e');
      ctx.fillStyle = g; ctx.fillRect(0, 0, GW, GH);
      ctx.textBaseline = 'top'; ctx.textAlign = 'left';
      ctx.fillStyle = '#f472b6'; ctx.font = '800 15px system-ui, sans-serif';
      ctx.fillText('BOUCHE-À-CRAYON · ' + (album.mode === 'histoire' ? 'L\'HISTOIRE' : 'LE CARNET') + ' DE ' + album.nom.toUpperCase(), 16, 14);
      ctx.fillStyle = '#b9a7d6'; ctx.font = '700 14px system-ui, sans-serif'; ctx.textAlign = 'right';
      ctx.fillText((i + 1) + '/' + album.pages.length, GW - 16, 15); ctx.textAlign = 'left';
      ctx.fillStyle = '#ffffff'; ctx.font = '800 22px system-ui, sans-serif';
      ctx.fillText((BC.AVATARS[pg.av] || '') + ' ' + pg.nom + ' ' + verbe, 16, 46);
    }
    function pousse(delay) { frames.push({ data: ctx.getImageData(0, 0, GW, GH).data, delay: delay }); }
    function cadre() { ctx.fillStyle = '#a855f7'; D.roundRect(ctx, BX - 4, BY - 4, BW + 8, BH + 8, 14); ctx.fill(); }
    album.pages.forEach(function (pg, i) {
      if (pg.k === 'draw' && !pg.missing) {
        var v = pg.mod && L.MODS[pg.mod] ? 'a dessiné ' + L.MODS[pg.mod].emoji : 'a dessiné :';
        var st = pg.draw, base = pg.bs || 0, im = D.images(st);
        var etapes = 7;
        for (var k = 1; k <= etapes; k++) {
          var cut = base + Math.round((st.length - base) * k / etapes);
          fond(i, pg, v); cadre();
          D.render(dctx, st.slice(0, cut));
          ctx.drawImage(dc, BX, BY, BW, BH);
          pousse(k === etapes ? (im.length > 1 ? 40 : 160) : 16);
        }
        if (im.length > 1) {
          for (var boucle = 0; boucle < 3; boucle++) im.forEach(function (l, j) {
            fond(i, pg, v); cadre(); D.blank(dctx); l.forEach(function (s) { D.stroke(dctx, s); });
            ctx.drawImage(dc, BX, BY, BW, BH);
            ctx.fillStyle = 'rgba(27,19,37,.75)'; D.roundRect(ctx, BX + BW - 70, BY + 8, 62, 26, 13); ctx.fill();
            ctx.fillStyle = '#fff'; ctx.font = '800 14px system-ui, sans-serif'; ctx.fillText('🎞️ ' + (j + 1) + '/' + im.length, BX + BW - 62, BY + 13);
            pousse(38);
          });
        }
      } else {
        var txt = pg.missing ? (pg.k === 'draw' ? '(dessin perdu en route 🙈)' : '(page sautée 🙈)') : pg.text;
        fond(i, pg, pg.k === 'draw' ? 'a dessiné :' : (i === 0 ? (pg.auto ? '(phrase tirée au sort) :' : 'a écrit :') : 'a écrit :'));
        ctx.font = '800 26px system-ui, sans-serif';
        var lines = D.wrap(ctx, txt, BW - 40).slice(0, 7), hh = lines.length * 34 + 36, y0 = BY + (BH - hh) / 2;
        ctx.fillStyle = pg.missing ? '#1f1236' : '#ffffff'; D.roundRect(ctx, BX, y0, BW, hh, 22); ctx.fill();
        ctx.fillStyle = pg.missing ? '#b9a7d6' : '#1b1325'; ctx.textAlign = 'center';
        lines.forEach(function (ln, j) { ctx.fillText(ln, GW / 2, y0 + 20 + j * 34); });
        ctx.textAlign = 'left';
        pousse(i === album.pages.length - 1 ? 300 : 220);
      }
    });
    // encodage découpé pour ne pas figer l'écran
    setTimeout(function () {
      try {
        var bytes = G.encode(frames, GW, GH);
        if (progres) progres(1);
        fin(new Blob([bytes], { type: 'image/gif' }));
      } catch (e) { fin(null); }
    }, 30);
  };
})(typeof window !== 'undefined' ? window : this);
