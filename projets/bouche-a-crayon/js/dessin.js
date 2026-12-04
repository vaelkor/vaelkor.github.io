/* Bouche-à-Crayon — dessin : rendu vectoriel (pinceaux, formes, tampons), seau, éditeur tactile
 * (symétrie, animation, défis), rejeu trait par trait, flipbook, export PNG. */
(function (root) {
  'use strict';
  var BC = root.BC = root.BC || {};
  var L = BC.L;
  var D = BC.D = {};
  var W = L.W, H = L.H;
  var POLICE_EMOJI = '"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji","Twemoji Mozilla",sans-serif';
  D.TAILLES_TAMPON = [28, 44, 64, 92, 130, 180];

  function hexRgb(h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function rgbHex(r, g, b) { return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1); }
  function mix(hex, k) { var c = hexRgb(hex); return rgbHex(Math.round(c[0] + (255 - c[0]) * k), Math.round(c[1] + (255 - c[1]) * k), Math.round(c[2] + (255 - c[2]) * k)); }
  function col(s) { return s[0] === 1 || s[0] === 6 ? '#ffffff' : L.hex(s[1]); }
  D.couleur = function (c) { return L.hex(c); };

  function setPen(ctx, s) {
    ctx.strokeStyle = ctx.fillStyle = col(s);
    ctx.lineWidth = L.SIZES[s[2]];
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  }
  function dot(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }

  /* ----- pinceaux spéciaux ----- */
  function rnd(seed) { var s = seed | 0; return function () { s = (Math.imul(s, 1103515245) + 12345) | 0; return ((s >>> 8) & 0xffff) / 65536; }; }
  function spray(ctx, s, x0, y0, x1, y1, seed) {
    var r = L.SIZES[s[2]] * 1.15 + 5, w = Math.max(1.4, r / 14);
    var dx = x1 - x0, dy = y1 - y0, dist = Math.sqrt(dx * dx + dy * dy);
    var steps = Math.max(1, Math.ceil(dist / (r * 0.45))), n = Math.round(5 + r * 0.45), g = rnd(seed);
    ctx.fillStyle = col(s);
    for (var k = 0; k < steps; k++) {
      var cx = x0 + dx * (k + 1) / steps, cy = y0 + dy * (k + 1) / steps;
      for (var q = 0; q < n; q++) {
        var a = g() * Math.PI * 2, d = Math.sqrt(g()) * r;
        ctx.fillRect(cx + Math.cos(a) * d - w / 2, cy + Math.sin(a) * d - w / 2, w, w);
      }
    }
  }
  function plume(ctx, s, x0, y0, x1, y1) {
    var w = L.SIZES[s[2]] * 1.3 + 3, nx = w * 0.42, ny = -w * 0.42;
    ctx.fillStyle = ctx.strokeStyle = col(s); ctx.lineWidth = 1.5; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(x0 + nx, y0 + ny); ctx.lineTo(x1 + nx, y1 + ny); ctx.lineTo(x1 - nx, y1 - ny); ctx.lineTo(x0 - nx, y0 - ny); ctx.closePath();
    ctx.fill(); ctx.stroke();
  }
  function avecStyle(ctx, s, f) {
    var t = s[0];
    if (t === 8) { // marqueur : couleur éclaircie en mode « assombrir » (pas de surépaisseur aux jointures)
      ctx.save(); ctx.globalCompositeOperation = 'darken';
      ctx.strokeStyle = ctx.fillStyle = mix(col(s), 0.45); ctx.lineWidth = L.SIZES[s[2]] * 1.6 + 4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      f(ctx.lineWidth); ctx.restore(); return;
    }
    if (t === 9) { // néon : cœur pâle + halo coloré
      ctx.save(); var c = col(s);
      ctx.shadowColor = c; ctx.shadowBlur = L.SIZES[s[2]] * 0.9 + 12;
      ctx.strokeStyle = ctx.fillStyle = mix(c, 0.55); ctx.lineWidth = Math.max(3, L.SIZES[s[2]] * 0.7); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      f(ctx.lineWidth); ctx.restore(); return;
    }
    setPen(ctx, s); f(ctx.lineWidth);
  }

  // segment i (0..n-1) d'un trait à main levée
  D.segment = function (ctx, s, i) {
    var t = s[0], k = 3 + i * 2;
    if (t === 7) { if (i === 0) spray(ctx, s, s[3], s[4], s[3], s[4], s[3] * 7919 + s[4]); else spray(ctx, s, s[k - 2], s[k - 1], s[k], s[k + 1], s[k] * 7919 + s[k + 1] * 31 + i); return; }
    if (t === 14) { if (i === 0) plume(ctx, s, s[3], s[4], s[3], s[4]); else plume(ctx, s, s[k - 2], s[k - 1], s[k], s[k + 1]); return; }
    avecStyle(ctx, s, function (lw) {
      if (i === 0) { dot(ctx, s[3], s[4], lw / 2); return; }
      ctx.beginPath(); ctx.moveTo(s[k - 2], s[k - 1]); ctx.lineTo(s[k], s[k + 1]); ctx.stroke();
    });
  };
  D.nPts = function (s) { return (s.length - 3) / 2; };

  function shape(ctx, t, x0, y0, x1, y1) {
    ctx.beginPath();
    if (t === 3) { ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); }
    else if (t === 4 || t === 10) { ctx.rect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0)); }
    else { ctx.ellipse((x0 + x1) / 2, (y0 + y1) / 2, Math.max(1, Math.abs(x1 - x0) / 2), Math.max(1, Math.abs(y1 - y0) / 2), 0, 0, Math.PI * 2); }
    if (t === 10 || t === 11) ctx.fill();
    ctx.stroke();
  }
  D.shape = function (ctx, s) { setPen(ctx, s); shape(ctx, s[0], s[3], s[4], s[5], s[6]); };
  D.tampon = function (ctx, s) {
    var e = BC.TAMPONS && BC.TAMPONS[s[5]]; if (!e) return;
    ctx.save();
    ctx.font = D.TAILLES_TAMPON[s[2]] + 'px ' + POLICE_EMOJI;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#111';
    ctx.fillText(e, s[3], s[4]);
    ctx.restore();
  };

  D.stroke = function (ctx, s) {
    var t = s[0];
    if (L.LIBRE[t]) { var n = D.nPts(s); for (var i = 0; i < n; i++) D.segment(ctx, s, i); }
    else if (t === 2) D.flood(ctx, s[3], s[4], L.hex(s[1]));
    else if (t === 6 || t === 13) D.blank(ctx);
    else if (t === 12) D.tampon(ctx, s);
    else D.shape(ctx, s);
  };
  D.blank = function (ctx) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H); ctx.restore(); };
  // découpe un dessin en images (animation)
  D.images = function (strokes) {
    var out = [[]];
    (strokes || []).forEach(function (s) { if (s[0] === 13) out.push([]); else out[out.length - 1].push(s); });
    return out;
  };
  D.nbImages = function (strokes) { return D.images(strokes).length; };
  // rendu : la dernière image (ou opt.image) si c'est une animation
  D.render = function (ctx, strokes, image) {
    D.blank(ctx);
    if (!strokes) return;
    var im = D.images(strokes);
    var l = im.length > 1 ? im[image === undefined ? im.length - 1 : Math.min(image, im.length - 1)] : strokes;
    for (var i = 0; i < l.length; i++) D.stroke(ctx, l[i]);
  };

  // Remplissage par diffusion (scanline), tolérance + 1 px de débord pour gommer l'anticrénelage.
  D.flood = function (ctx, x, y, hex) {
    x = Math.min(W - 1, Math.max(0, x | 0)); y = Math.min(H - 1, Math.max(0, y | 0));
    var img = ctx.getImageData(0, 0, W, H), d = img.data;
    var p0 = (y * W + x) * 4, tr = d[p0], tg = d[p0 + 1], tb = d[p0 + 2];
    var c = hexRgb(hex);
    if (Math.abs(tr - c[0]) + Math.abs(tg - c[1]) + Math.abs(tb - c[2]) < 6) return;
    var TOL = 70;
    var mask = new Uint8Array(W * H);
    function ok(i) { var q = i * 4; return !mask[i] && Math.abs(d[q] - tr) + Math.abs(d[q + 1] - tg) + Math.abs(d[q + 2] - tb) <= TOL; }
    var stack = [x, y];
    while (stack.length) {
      var sy = stack.pop(), sx = stack.pop();
      var i = sy * W + sx;
      if (!ok(i)) continue;
      var lx = sx, rx = sx;
      while (lx > 0 && ok(sy * W + lx - 1)) lx--;
      while (rx < W - 1 && ok(sy * W + rx + 1)) rx++;
      for (var xx = lx; xx <= rx; xx++) mask[sy * W + xx] = 1;
      for (var dy = -1; dy <= 1; dy += 2) {
        var ny = sy + dy; if (ny < 0 || ny >= H) continue;
        var inRun = false;
        for (xx = lx; xx <= rx; xx++) {
          if (ok(ny * W + xx)) { if (!inRun) { stack.push(xx, ny); inRun = true; } } else inRun = false;
        }
      }
    }
    for (var yy = 0; yy < H; yy++) {
      for (var x2 = 0; x2 < W; x2++) {
        var k = yy * W + x2;
        if (mask[k] || (x2 > 0 && mask[k - 1] === 1) || (x2 < W - 1 && mask[k + 1] === 1) || (yy > 0 && mask[k - W] === 1) || (yy < H - 1 && mask[k + W] === 1)) {
          var q = k * 4; d[q] = c[0]; d[q + 1] = c[1]; d[q + 2] = c[2]; d[q + 3] = 255;
        }
      }
    }
    ctx.putImageData(img, 0, 0);
  };

  D.makeCanvas = function (cls) {
    var c = document.createElement('canvas');
    c.width = W; c.height = H;
    if (cls) c.className = cls;
    return c;
  };

  /* ---------- flipbook (animation en boucle) ---------- */
  D.anime = function (canvas, strokes, opt) {
    opt = opt || {};
    var im = D.images(strokes), ctx = canvas.getContext('2d');
    if (im.length < 2) { D.render(ctx, strokes); return { stop: function () {}, anime: false }; }
    var frames = im.map(function (l) { var c = D.makeCanvas(), x = c.getContext('2d'); D.blank(x); l.forEach(function (s) { D.stroke(x, s); }); return c; });
    var i = opt.depart || 0, vuAttache = false, it = null;
    function tick() {
      if (canvas.isConnected) vuAttache = true;
      else if (vuAttache) { clearInterval(it); return; }
      ctx.drawImage(frames[i % frames.length], 0, 0);
      if (opt.badge !== false) {
        ctx.save(); ctx.fillStyle = 'rgba(27,19,37,.72)'; D.roundRect(ctx, W - 118, 12, 106, 40, 20); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = '800 22px system-ui, sans-serif'; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
        ctx.fillText('🎞️ ' + (i % frames.length + 1) + '/' + frames.length, W - 65, 33); ctx.restore();
      }
      i++;
    }
    tick();
    it = setInterval(tick, opt.ms || 380);
    return { stop: function () { clearInterval(it); }, anime: true };
  };

  /* ---------- rejeu animé ---------- */
  D.replay = function (canvas, strokes, opt) {
    opt = opt || {};
    var ctx = canvas.getContext('2d');
    D.blank(ctx);
    strokes = strokes || [];
    var base = Math.min(opt.base || 0, strokes.length);
    for (var b = 0; b < base; b++) D.stroke(ctx, strokes[b]);
    // poids de chaque opération
    var ops = [], total = 0;
    strokes.forEach(function (s, si) {
      if (si < base) return;
      if (L.LIBRE[s[0]]) { var n = D.nPts(s); for (var i = 0; i < n; i++) { ops.push([si, i, 1]); total += 1; } }
      else if (s[0] === 13) { ops.push([si, 0, 25]); total += 25; } // petite pause entre deux images
      else { ops.push([si, 0, 7]); total += 7; }
    });
    var multi = D.nbImages(strokes) > 1, loop = null;
    var dur = opt.duree || Math.max(1400, Math.min(multi ? 8000 : 6000, total * 9));
    var done = 0, acc = 0, t0 = null, stopped = false, raf = null;
    var reduce = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function apply(op) {
      var s = strokes[op[0]];
      if (L.LIBRE[s[0]]) D.segment(ctx, s, op[1]); else D.stroke(ctx, s);
    }
    function fin() {
      stopped = true;
      if (multi && opt.boucle !== false) loop = D.anime(canvas, strokes, { depart: 0 });
      if (opt.fin) opt.fin();
    }
    function finish() { while (done < ops.length) apply(ops[done++]); fin(); }
    if (reduce || opt.instant || !ops.length) { finish(); return { stop: function () {}, cancel: function () { if (loop) loop.stop(); } }; }
    var lastTick = 0, filet = null;
    function frame() {
      if (stopped) return;
      var ts = Date.now(); lastTick = ts;
      if (t0 === null) t0 = ts;
      var target = Math.min(total, (ts - t0) / dur * total);
      while (done < ops.length && acc + ops[done][2] <= target + 0.0001) { acc += ops[done][2]; apply(ops[done++]); }
      if (opt.progres) opt.progres(done / ops.length);
      if (done >= ops.length) { clearInterval(filet); fin(); return; }
      raf = root.requestAnimationFrame(frame);
    }
    raf = root.requestAnimationFrame(frame);
    // filet de sécurité : si requestAnimationFrame est suspendu (onglet en arrière-plan…), on avance quand même
    filet = setInterval(function () { if (stopped) { clearInterval(filet); return; } if (Date.now() - lastTick > 120) frame(); }, 60);
    return {
      stop: function () { if (!stopped) { clearInterval(filet); finish(); } },
      cancel: function () { stopped = true; clearInterval(filet); if (raf) root.cancelAnimationFrame(raf); if (loop) loop.stop(); }
    };
  };

  /* ---------- symétries ---------- */
  function transforme(s, fx, fy) {
    var o = s.slice(), t = s[0], n = L.NCOORDS[t] === -1 ? s.length - 3 : (t === 12 ? 2 : L.NCOORDS[t]);
    for (var k = 3; k < 3 + n; k++) {
      if ((k - 3) % 2 === 0) { if (fx) o[k] = W - o[k]; }
      else if (fy) o[k] = H - o[k];
    }
    return o;
  }
  D.variantes = function (s, sym) {
    var l = [s];
    if (sym >= 1) l.push(transforme(s, true, false));
    if (sym >= 2) { l.push(transforme(s, false, true)); l.push(transforme(s, true, true)); }
    return l;
  };

  /* ---------- éditeur ---------- */
  // opt : invisible, mod, couleurs (palette imposée), base (relais), onChange, onLimit, onBloque, onPipette, son
  D.Editor = function (canvas, opt) {
    opt = opt || {};
    var E = this;
    E.canvas = canvas;
    E.vis = canvas.getContext('2d');
    E.truthCanvas = D.makeCanvas();
    E.truth = E.truthCanvas.getContext('2d', { willReadFrequently: true });
    E.onionCanvas = null;
    E.strokes = []; E.groups = []; E.redoStack = []; E.coords = 0;
    E.base = Array.isArray(opt.base) ? opt.base : [];
    E.baseCoords = 0; E.base.forEach(function (s) { E.baseCoords += s.length - 3; });
    E.tool = 0; E.color = 0; E.size = 1; E.tampon = 0; E.sym = 0;
    E.mod = opt.mod || null;
    E.couleurs = Array.isArray(opt.couleurs) ? opt.couleurs : null;
    E.invisible = !!opt.invisible || E.mod === 'invisible';
    E.aveugle = E.mod === 'aveugle';
    E.onChange = opt.onChange || function () {};
    E.onLimit = opt.onLimit || function () {};
    var cur = null, curs = null, pid = null, snap = null, fadeRaf = null, lastFade = 0, curseur = null;

    E.contraintes = function () {
      if (E.mod === 'miroir' && E.sym < 1) E.sym = 1;
      if (E.mod === 'trait' && (!L.LIBRE[E.tool] || E.tool === 1)) E.tool = 0;
      if (E.mod === 'formes' && !(L.FORMES[E.tool] || E.tool === 2 || E.tool === 1 || E.tool === -1)) E.tool = 4;
      if (E.mod === 'palette' && E.couleurs && E.couleurs.indexOf(E.color) < 0) E.color = E.couleurs[0];
      if (E.mod === 'palette' && E.tool === 12) E.tool = 0;
      if (E.mod === 'gros' && E.size < 3) E.size = 3;
    };
    E.bloque = function () { return E.mod === 'trait' && E.strokes.some(function (s) { return s[0] !== 6; }); };

    function pos(e) {
      var r = canvas.getBoundingClientRect();
      return [Math.max(0, Math.min(W, Math.round((e.clientX - r.left) / r.width * W))), Math.max(0, Math.min(H, Math.round((e.clientY - r.top) / r.height * H)))];
    }
    function full(extra) {
      if (E.base.length + E.strokes.length + (extra || 1) > L.MAX_STROKES || E.baseCoords + E.coords >= L.MAX_COORDS - 200 * (E.sym >= 2 ? 4 : E.sym + 1)) { E.onLimit(); return true; }
      return false;
    }
    function tremble(p) {
      if (E.mod !== 'tremble') return p;
      var a = 5 + L.SIZES[E.size] * 0.25;
      return [Math.max(0, Math.min(W, Math.round(p[0] + (Math.random() - 0.5) * 2 * a))), Math.max(0, Math.min(H, Math.round(p[1] + (Math.random() - 0.5) * 2 * a)))];
    }
    function nVar() { return E.sym >= 2 ? 4 : E.sym + 1; }
    function montreCurseur(p) {
      if (!E.aveugle) return;
      D.blank(E.vis);
      if (!p) return;
      E.vis.save(); E.vis.strokeStyle = 'rgba(168,85,247,.55)'; E.vis.lineWidth = 3;
      E.vis.beginPath(); E.vis.arc(p[0], p[1], 14, 0, Math.PI * 2); E.vis.stroke(); E.vis.restore();
    }
    function down(e) {
      if (pid !== null || (e.pointerType === 'mouse' && e.button !== 0)) return;
      E.contraintes();
      if (E.bloque()) { e.preventDefault(); if (opt.onBloque) opt.onBloque(); return; }
      if (full(nVar())) return;
      e.preventDefault();
      pid = e.pointerId;
      try { canvas.setPointerCapture(pid); } catch (er) { /* */ }
      var p = pos(e);
      var t = E.tool;
      if (t === -1) { // pipette
        var px = E.truth.getImageData(Math.min(W - 1, p[0]), Math.min(H - 1, p[1]), 1, 1).data;
        pid = null;
        if (opt.onPipette) opt.onPipette(L.codeCouleur(rgbHex(px[0], px[1], px[2])));
        return;
      }
      if (t === 2 || t === 12) {
        var s0 = t === 2 ? [2, E.color, 0, p[0], p[1]] : [12, 0, E.size, p[0], p[1], E.tampon];
        var vs = D.variantes(s0, E.sym);
        vs.forEach(function (s) { D.stroke(E.truth, s); });
        if (E.invisible) { E.vis.fillStyle = t === 2 ? L.hex(E.color) : '#a855f7'; vs.forEach(function (s) { dot(E.vis, s[3], s[4], 40); }); }
        else if (E.aveugle) montreCurseur(p);
        else paint();
        commit(vs); pid = null;
        return;
      }
      p = tremble(p);
      cur = [t, E.color, E.size, p[0], p[1]];
      if (L.LIBRE[t]) {
        curs = D.variantes(cur, E.sym);
        curs.forEach(function (c) { D.segment(E.truth, c, 0); if (!E.aveugle) D.segment(E.vis, c, 0); });
        montreCurseur(p);
      } else {
        cur.push(p[0], p[1]);
        curs = D.variantes(cur, E.sym);
        snap = E.vis.getImageData(0, 0, W, H);
      }
    }
    function move(e) {
      if (E.aveugle && pid === null && e.pointerType === 'mouse') { montreCurseur(pos(e)); return; }
      if (e.pointerId !== pid || !cur) return;
      e.preventDefault();
      var evs = (e.getCoalescedEvents && e.getCoalescedEvents()) || [e];
      if (!evs.length) evs = [e];
      for (var i = 0; i < evs.length; i++) {
        var p = pos(evs[i]);
        if (L.LIBRE[cur[0]]) {
          var lx = cur[cur.length - 2], ly = cur[cur.length - 1];
          if ((p[0] - lx) * (p[0] - lx) + (p[1] - ly) * (p[1] - ly) < (E.mod === 'tremble' ? 60 : 6)) continue;
          if (E.baseCoords + E.coords + cur.length * nVar() > L.MAX_COORDS - 10 * nVar()) break;
          p = tremble(p);
          cur.push(p[0], p[1]);
          var nv = D.variantes(cur, E.sym), n = D.nPts(cur) - 1;
          for (var v = 0; v < nv.length; v++) {
            curs[v] = nv[v];
            D.segment(E.truth, curs[v], n);
            if (!E.aveugle) D.segment(E.vis, curs[v], n);
          }
          montreCurseur(p);
        } else {
          cur[5] = p[0]; cur[6] = p[1];
          curs = D.variantes(cur, E.sym);
          if (E.aveugle) { montreCurseur(p); continue; }
          E.vis.putImageData(snap, 0, 0);
          curs.forEach(function (c) { D.shape(E.vis, c); });
        }
      }
    }
    function up(e) {
      if (e.pointerId !== pid) return;
      pid = null;
      if (!cur) return;
      var s = cur; cur = null;
      if (!L.LIBRE[s[0]]) {
        if (e.type === 'pointerup') { var p = pos(e); s[5] = p[0]; s[6] = p[1]; }
        curs = D.variantes(s, E.sym);
        if (!E.aveugle) { E.vis.putImageData(snap, 0, 0); curs.forEach(function (c) { D.shape(E.vis, c); }); }
        curs.forEach(function (c) { D.shape(E.truth, c); });
      }
      snap = null;
      var l = curs; curs = null;
      montreCurseur(null);
      commit(l);
    }
    function commit(l) {
      l.forEach(function (s) { E.strokes.push(s); E.coords += s.length - 3; });
      E.groups.push(l.length); E.redoStack = [];
      E.onChange();
      if (opt.son) opt.son();
    }
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('pointerleave', function (e) { if (E.aveugle && pid === null && e.pointerType === 'mouse') montreCurseur(null); });
    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    canvas.addEventListener('touchstart', function (e) { e.preventDefault(); }, { passive: false });

    // vis = calque visible : image précédente en transparence (animation) + vérité
    function paint() {
      if (E.invisible || E.aveugle) return;
      if (E.onionCanvas) {
        E.vis.drawImage(E.onionCanvas, 0, 0);
        E.vis.save(); E.vis.globalCompositeOperation = 'multiply'; E.vis.drawImage(E.truthCanvas, 0, 0); E.vis.restore();
      } else E.vis.drawImage(E.truthCanvas, 0, 0);
    }
    E.redraw = function () {
      var im = D.images(E.strokes), courant = im[im.length - 1];
      D.blank(E.truth);
      if (im.length === 1) E.base.forEach(function (s) { D.stroke(E.truth, s); });
      courant.forEach(function (s) { D.stroke(E.truth, s); });
      E.onionCanvas = null;
      if (im.length > 1) {
        var oc = D.makeCanvas(), ox = oc.getContext('2d');
        D.blank(ox); ox.globalAlpha = 0.22; var tmp = D.makeCanvas(); D.render(tmp.getContext('2d'), im[im.length - 2]);
        ox.drawImage(tmp, 0, 0); ox.globalAlpha = 1;
        E.onionCanvas = oc;
      }
      if (E.invisible || E.aveugle) D.blank(E.vis); else paint();
    };
    E.undo = function () {
      if (!E.strokes.length) return false;
      var n = E.groups.pop() || 1, l = E.strokes.splice(E.strokes.length - n, n);
      l.forEach(function (s) { E.coords -= s.length - 3; });
      E.redoStack.push(l);
      E.redraw(); E.onChange(); return true;
    };
    E.redo = function () {
      if (!E.redoStack.length) return false;
      var l = E.redoStack.pop();
      l.forEach(function (s) { E.strokes.push(s); E.coords += s.length - 3; });
      E.groups.push(l.length);
      E.redraw(); E.onChange(); return true;
    };
    E.clear = function () {
      if (E.mod === 'trait') { // un seul trait : « tout effacer » = recommencer à zéro
        if (!E.strokes.length) return;
        E.redoStack.push(E.strokes.slice()); E.strokes = []; E.groups = []; E.coords = 0; E.redraw(); E.onChange(); return;
      }
      var last = E.strokes[E.strokes.length - 1];
      if (!E.strokes.length || last[0] === 6 || last[0] === 13) return;
      commit([[6, 0, 0]]);
      E.redraw();
    };
    // animation
    E.image = function () { return D.nbImages(E.strokes); };
    E.imageVide = function () { var im = D.images(E.strokes); return !im[im.length - 1].some(function (s) { return s[0] !== 6; }); };
    E.nouvelleImage = function () {
      if (E.image() >= L.MAX_IMAGES || E.imageVide() || full()) return false;
      commit([[13, 0, 0]]);
      E.redraw();
      return true;
    };
    E.load = function (strokes) {
      E.strokes = strokes.slice(); E.groups = strokes.map(function () { return 1; }); E.coords = 0;
      strokes.forEach(function (s) { E.coords += s.length - 3; }); E.redoStack = []; E.redraw(); E.onChange();
    };
    E.data = function () { return E.strokes.slice(); };
    E.empty = function () { return !E.strokes.some(function (s) { return s[0] !== 6 && s[0] !== 13; }); };
    function fade(ts) {
      if (!E.invisible || E.dead) return;
      if (ts - lastFade > 33) {
        lastFade = ts;
        if (!cur || L.LIBRE[cur[0]]) { E.vis.fillStyle = 'rgba(255,255,255,0.07)'; E.vis.fillRect(0, 0, W, H); }
      }
      fadeRaf = root.requestAnimationFrame(fade);
    }
    E.destroy = function () { E.dead = true; if (fadeRaf) root.cancelAnimationFrame(fadeRaf); };
    E.contraintes();
    E.redraw();
    if (E.invisible) fadeRaf = root.requestAnimationFrame(fade);
  };

  /* ---------- album en bande PNG ---------- */
  function wrap(ctx, text, maxW) {
    var words = String(text).split(' '), lines = [], line = '';
    words.forEach(function (w) {
      var t = line ? line + ' ' + w : w;
      if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t;
    });
    if (line) lines.push(line);
    return lines;
  }
  D.wrap = wrap;
  // dessine un dessin (ou une planche de 4 images pour une animation) dans un rectangle
  D.vignette = function (ctx, strokes, x, y, w, h) {
    var im = D.images(strokes);
    if (im.length < 2) { var dc = D.makeCanvas(); D.render(dc.getContext('2d'), strokes); ctx.drawImage(dc, x, y, w, h); return; }
    var cols = 2, rows = Math.ceil(im.length / 2), cw = w / cols, ch = h / rows;
    ctx.fillStyle = '#e9e2f5'; ctx.fillRect(x, y, w, h);
    im.forEach(function (l, i) {
      var c = D.makeCanvas(), cx = c.getContext('2d'); D.blank(cx); l.forEach(function (s) { D.stroke(cx, s); });
      var px = x + (i % cols) * cw, py = y + Math.floor(i / cols) * ch;
      ctx.drawImage(c, px + 3, py + 3, cw - 6, ch - 6);
      ctx.fillStyle = 'rgba(27,19,37,.75)'; ctx.fillRect(px + 8, py + 8, 34, 28);
      ctx.fillStyle = '#fff'; ctx.font = '800 20px system-ui, sans-serif'; ctx.textBaseline = 'top'; ctx.fillText(String(i + 1), px + 18, py + 12);
    });
  };
  D.albumCanvas = function (album) {
    var PAD = 40, CW = W + PAD * 2;
    var meas = document.createElement('canvas').getContext('2d');
    meas.font = '600 30px system-ui, sans-serif';
    var blocks = album.pages.map(function (pg) {
      if (pg.k === 'draw' && !pg.missing) return { pg: pg, h: H + 70 };
      var txt = pg.missing ? (pg.k === 'draw' ? '(dessin perdu en route 🙈)' : '(page sautée 🙈)') : pg.text;
      var lines = wrap(meas, txt, W - 60);
      return { pg: pg, lines: lines, h: 70 + lines.length * 40 + 40 };
    });
    var total = 150 + blocks.reduce(function (a, b) { return a + b.h + 24; }, 0) + 60;
    var c = document.createElement('canvas'); c.width = CW; c.height = total;
    var ctx = c.getContext('2d');
    var g = ctx.createLinearGradient(0, 0, CW, total);
    g.addColorStop(0, '#120822'); g.addColorStop(1, '#08050e');
    ctx.fillStyle = g; ctx.fillRect(0, 0, CW, total);
    ctx.fillStyle = '#f472b6'; ctx.font = '800 26px system-ui, sans-serif'; ctx.textBaseline = 'top';
    ctx.fillText('BOUCHE-À-CRAYON' + (album.mode && L.MODES[album.mode] && album.mode !== 'classique' ? '  ·  ' + L.MODES[album.mode].emoji + ' ' + L.MODES[album.mode].nom.toUpperCase() : ''), PAD, 34);
    ctx.fillStyle = '#ffffff'; ctx.font = '800 44px system-ui, sans-serif';
    ctx.fillText((album.mode === 'histoire' ? 'L\'histoire de ' : 'Album de ') + BC.AVATARS[album.av] + ' ' + album.nom, PAD, 70);
    var y = 150;
    blocks.forEach(function (b) {
      var pg = b.pg;
      ctx.fillStyle = '#a78bfa'; ctx.font = '600 24px system-ui, sans-serif';
      var md = pg.mod && L.MODS[pg.mod] ? '  (' + L.MODS[pg.mod].emoji + ' ' + L.MODS[pg.mod].nom + ')' : '';
      ctx.fillText(BC.AVATARS[pg.av] + ' ' + pg.nom + (pg.k === 'draw' ? ' a dessiné :' + md : (pg.auto ? ' (phrase tirée au sort) :' : ' a écrit :')), PAD, y);
      if (b.lines) {
        roundRect(ctx, PAD, y + 40, W, b.h - 50, 22); ctx.fillStyle = '#1d1233'; ctx.fill();
        ctx.fillStyle = pg.missing ? '#9ca3af' : '#ffffff'; ctx.font = '600 30px system-ui, sans-serif';
        b.lines.forEach(function (ln, i) { ctx.fillText(ln, PAD + 30, y + 62 + i * 40); });
      } else {
        roundRect(ctx, PAD - 4, y + 36, W + 8, H + 8, 20); ctx.fillStyle = '#a855f7'; ctx.fill();
        ctx.save(); roundRect(ctx, PAD, y + 40, W, H, 16); ctx.clip(); D.vignette(ctx, pg.draw, PAD, y + 40, W, H); ctx.restore();
      }
      y += b.h + 24;
    });
    ctx.fillStyle = '#6b5b8a'; ctx.font = '500 20px system-ui, sans-serif';
    ctx.fillText('vaelkor.github.io · par vaelkor', PAD, total - 44);
    return c;
  };
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  D.roundRect = roundRect;
})(typeof window !== 'undefined' ? window : this);
