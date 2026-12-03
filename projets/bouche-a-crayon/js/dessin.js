/* Bouche-à-Crayon — dessin : rendu vectoriel, seau, éditeur tactile, rejeu trait par trait, export PNG. */
(function (root) {
  'use strict';
  var BC = root.BC = root.BC || {};
  var L = BC.L;
  var D = BC.D = {};
  var W = L.W, H = L.H;

  function hexRgb(h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function col(s) { return s[0] === 1 || s[0] === 6 ? '#ffffff' : L.PALETTE[s[1]]; }

  function setPen(ctx, s) {
    ctx.strokeStyle = ctx.fillStyle = col(s);
    ctx.lineWidth = L.SIZES[s[2]];
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  }
  function dot(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }

  // segment i (1..n-1) d'un trait de crayon
  D.segment = function (ctx, s, i) {
    setPen(ctx, s);
    if (i === 0) { dot(ctx, s[3], s[4], L.SIZES[s[2]] / 2); return; }
    var k = 3 + i * 2;
    ctx.beginPath(); ctx.moveTo(s[k - 2], s[k - 1]); ctx.lineTo(s[k], s[k + 1]); ctx.stroke();
  };
  D.nPts = function (s) { return (s.length - 3) / 2; };

  function shape(ctx, t, x0, y0, x1, y1) {
    ctx.beginPath();
    if (t === 3) { ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); }
    else if (t === 4) { ctx.rect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0)); }
    else { ctx.ellipse((x0 + x1) / 2, (y0 + y1) / 2, Math.max(1, Math.abs(x1 - x0) / 2), Math.max(1, Math.abs(y1 - y0) / 2), 0, 0, Math.PI * 2); }
    ctx.stroke();
  }
  D.shape = function (ctx, s) { setPen(ctx, s); shape(ctx, s[0], s[3], s[4], s[5], s[6]); };

  D.stroke = function (ctx, s) {
    var t = s[0];
    if (t === 0 || t === 1) { var n = D.nPts(s); for (var i = 0; i < n; i++) D.segment(ctx, s, i); }
    else if (t === 2) D.flood(ctx, s[3], s[4], L.PALETTE[s[1]]);
    else if (t === 6) D.blank(ctx);
    else D.shape(ctx, s);
  };
  D.blank = function (ctx) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H); ctx.restore(); };
  D.render = function (ctx, strokes) {
    D.blank(ctx);
    if (strokes) for (var i = 0; i < strokes.length; i++) D.stroke(ctx, strokes[i]);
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

  /* ---------- rejeu animé ---------- */
  D.replay = function (canvas, strokes, opt) {
    opt = opt || {};
    var ctx = canvas.getContext('2d');
    D.blank(ctx);
    strokes = strokes || [];
    // poids de chaque opération
    var ops = [], total = 0;
    strokes.forEach(function (s, si) {
      if (s[0] === 0 || s[0] === 1) { var n = D.nPts(s); for (var i = 0; i < n; i++) { ops.push([si, i, 1]); total += 1; } }
      else { ops.push([si, 0, 7]); total += 7; }
    });
    var dur = opt.duree || Math.max(1400, Math.min(6000, total * 9));
    var done = 0, acc = 0, t0 = null, stopped = false, raf = null;
    var reduce = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function apply(op) {
      var s = strokes[op[0]];
      if (s[0] === 0 || s[0] === 1) D.segment(ctx, s, op[1]); else D.stroke(ctx, s);
    }
    function finish() { while (done < ops.length) apply(ops[done++]); stopped = true; if (opt.fin) opt.fin(); }
    if (reduce || opt.instant || !ops.length) { finish(); return { stop: function () {} }; }
    var lastTick = 0, filet = null;
    function frame() {
      if (stopped) return;
      var ts = Date.now(); lastTick = ts;
      if (t0 === null) t0 = ts;
      var target = Math.min(total, (ts - t0) / dur * total);
      while (done < ops.length && acc + ops[done][2] <= target + 0.0001) { acc += ops[done][2]; apply(ops[done++]); }
      if (opt.progres) opt.progres(done / ops.length);
      if (done >= ops.length) { stopped = true; clearInterval(filet); if (opt.fin) opt.fin(); return; }
      raf = root.requestAnimationFrame(frame);
    }
    raf = root.requestAnimationFrame(frame);
    // filet de sécurité : si requestAnimationFrame est suspendu (onglet en arrière-plan…), on avance quand même
    filet = setInterval(function () { if (stopped) { clearInterval(filet); return; } if (Date.now() - lastTick > 120) frame(); }, 60);
    return { stop: function () { if (!stopped) { clearInterval(filet); finish(); } }, cancel: function () { stopped = true; clearInterval(filet); if (raf) root.cancelAnimationFrame(raf); } };
  };

  /* ---------- éditeur ---------- */
  D.Editor = function (canvas, opt) {
    opt = opt || {};
    var E = this;
    E.canvas = canvas;
    E.vis = canvas.getContext('2d');
    E.truthCanvas = D.makeCanvas();
    E.truth = E.truthCanvas.getContext('2d', { willReadFrequently: true });
    E.strokes = []; E.redoStack = []; E.coords = 0;
    E.tool = 0; E.color = 0; E.size = 1;
    E.invisible = !!opt.invisible;
    E.onChange = opt.onChange || function () {};
    E.onLimit = opt.onLimit || function () {};
    var cur = null, pid = null, snap = null, fadeRaf = null, lastFade = 0;

    function pos(e) {
      var r = canvas.getBoundingClientRect();
      return [Math.max(0, Math.min(W, Math.round((e.clientX - r.left) / r.width * W))), Math.max(0, Math.min(H, Math.round((e.clientY - r.top) / r.height * H)))];
    }
    function full() {
      if (E.strokes.length >= L.MAX_STROKES || E.coords >= L.MAX_COORDS - 200) { E.onLimit(); return true; }
      return false;
    }
    function down(e) {
      if (pid !== null || (e.pointerType === 'mouse' && e.button !== 0)) return;
      if (full()) return;
      e.preventDefault();
      pid = e.pointerId;
      try { canvas.setPointerCapture(pid); } catch (er) { /* */ }
      var p = pos(e);
      var t = E.tool;
      if (t === 2) {
        var s = [2, E.color, 0, p[0], p[1]];
        D.stroke(E.truth, s);
        if (E.invisible) { E.vis.fillStyle = L.PALETTE[E.color]; dot(E.vis, p[0], p[1], 40); }
        else E.vis.drawImage(E.truthCanvas, 0, 0);
        commit(s); pid = null;
        return;
      }
      cur = [t, E.color, E.size, p[0], p[1]];
      if (t === 0 || t === 1) {
        D.segment(E.truth, cur, 0);
        D.segment(E.vis, cur, 0);
      } else {
        cur.push(p[0], p[1]);
        snap = E.vis.getImageData(0, 0, W, H);
      }
    }
    function move(e) {
      if (e.pointerId !== pid || !cur) return;
      e.preventDefault();
      var evs = (e.getCoalescedEvents && e.getCoalescedEvents()) || [e];
      if (!evs.length) evs = [e];
      for (var i = 0; i < evs.length; i++) {
        var p = pos(evs[i]);
        if (cur[0] === 0 || cur[0] === 1) {
          var lx = cur[cur.length - 2], ly = cur[cur.length - 1];
          if ((p[0] - lx) * (p[0] - lx) + (p[1] - ly) * (p[1] - ly) < 6) continue;
          if (E.coords + cur.length > L.MAX_COORDS - 10) break;
          cur.push(p[0], p[1]);
          var n = D.nPts(cur) - 1;
          D.segment(E.truth, cur, n); D.segment(E.vis, cur, n);
        } else {
          cur[5] = p[0]; cur[6] = p[1];
          E.vis.putImageData(snap, 0, 0);
          D.shape(E.vis, cur);
        }
      }
    }
    function up(e) {
      if (e.pointerId !== pid) return;
      pid = null;
      if (!cur) return;
      var s = cur; cur = null;
      if (s[0] >= 3) {
        if (e.type === 'pointerup') { var p = pos(e); s[5] = p[0]; s[6] = p[1]; E.vis.putImageData(snap, 0, 0); D.shape(E.vis, s); }
        D.shape(E.truth, s);
      }
      snap = null;
      commit(s);
    }
    function commit(s) {
      E.strokes.push(s); E.coords += s.length - 3; E.redoStack = [];
      E.onChange();
      if (opt.son) opt.son();
    }
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    canvas.addEventListener('touchstart', function (e) { e.preventDefault(); }, { passive: false });

    E.redraw = function () {
      D.render(E.truth, E.strokes);
      if (E.invisible) D.blank(E.vis); else E.vis.drawImage(E.truthCanvas, 0, 0);
    };
    E.undo = function () {
      if (!E.strokes.length) return false;
      var s = E.strokes.pop(); E.coords -= s.length - 3; E.redoStack.push(s);
      E.redraw(); E.onChange(); return true;
    };
    E.redo = function () {
      if (!E.redoStack.length) return false;
      var s = E.redoStack.pop(); E.strokes.push(s); E.coords += s.length - 3;
      E.redraw(); E.onChange(); return true;
    };
    E.clear = function () {
      if (!E.strokes.length || E.strokes[E.strokes.length - 1][0] === 6) return;
      commit([6, 0, 0]);
      E.redraw();
    };
    E.load = function (strokes) { E.strokes = strokes.slice(); E.coords = 0; strokes.forEach(function (s) { E.coords += s.length - 3; }); E.redoStack = []; E.redraw(); E.onChange(); };
    E.data = function () { return E.strokes.slice(); };
    E.empty = function () { return !E.strokes.some(function (s) { return s[0] !== 6; }); };
    function fade(ts) {
      if (!E.invisible || E.dead) return;
      if (ts - lastFade > 33) {
        lastFade = ts;
        if (!cur || cur[0] < 3) { E.vis.fillStyle = 'rgba(255,255,255,0.07)'; E.vis.fillRect(0, 0, W, H); }
      }
      fadeRaf = root.requestAnimationFrame(fade);
    }
    E.destroy = function () { E.dead = true; if (fadeRaf) root.cancelAnimationFrame(fadeRaf); };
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
    ctx.fillText('BOUCHE-À-CRAYON', PAD, 34);
    ctx.fillStyle = '#ffffff'; ctx.font = '800 44px system-ui, sans-serif';
    ctx.fillText('Album de ' + BC.AVATARS[album.av] + ' ' + album.nom, PAD, 70);
    var y = 150;
    blocks.forEach(function (b) {
      var pg = b.pg;
      ctx.fillStyle = '#a78bfa'; ctx.font = '600 24px system-ui, sans-serif';
      ctx.fillText(BC.AVATARS[pg.av] + ' ' + pg.nom + (pg.k === 'draw' ? ' a dessiné :' : (pg.auto ? ' (phrase tirée au sort) :' : ' a écrit :')), PAD, y);
      if (b.lines) {
        roundRect(ctx, PAD, y + 40, W, b.h - 50, 22); ctx.fillStyle = '#1d1233'; ctx.fill();
        ctx.fillStyle = pg.missing ? '#9ca3af' : '#ffffff'; ctx.font = '600 30px system-ui, sans-serif';
        b.lines.forEach(function (ln, i) { ctx.fillText(ln, PAD + 30, y + 62 + i * 40); });
      } else {
        var dc = D.makeCanvas(); D.render(dc.getContext('2d'), pg.draw);
        roundRect(ctx, PAD - 4, y + 36, W + 8, H + 8, 20); ctx.fillStyle = '#a855f7'; ctx.fill();
        ctx.save(); roundRect(ctx, PAD, y + 40, W, H, 16); ctx.clip(); ctx.drawImage(dc, PAD, y + 40); ctx.restore();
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
