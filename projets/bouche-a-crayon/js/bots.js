/* Bouche-à-Crayon — bots : gribouilleurs procéduraux (mode démo + tests automatiques). */
(function (root) {
  'use strict';
  var BC = root.BC = root.BC || {};
  var L = BC.L;
  var B = BC.Bots = {};

  // couleurs (indices de palette)
  var NOIR = 0, GRIS = 2, ROUGE = 4, ORANGE = 5, JAUNE = 6, CREME = 7, VERT = 8, VERTCL = 9, CYAN = 10, BLEUCL = 11, BLEU = 12,
    VIOLET = 14, ROSE = 15, ROSECL = 16, BRUN = 17, BEIGE = 18;

  function Gen(rand) { this.r = rand; this.s = []; }
  Gen.prototype.j = function (a) { return (this.r() - 0.5) * 2 * a; };
  Gen.prototype.line = function (c, z, pts) {
    var s = [0, c, z];
    for (var i = 0; i < pts.length; i += 2) s.push(Math.round(pts[i] + this.j(1.5)), Math.round(pts[i + 1] + this.j(1.5)));
    this.s.push(s);
  };
  Gen.prototype.path = function (c, z, pts, steps) { // interpole + tremblote
    var out = [];
    for (var i = 0; i + 3 < pts.length; i += 2) {
      for (var k = 0; k < steps; k++) {
        var t = k / steps;
        out.push(pts[i] + (pts[i + 2] - pts[i]) * t, pts[i + 1] + (pts[i + 3] - pts[i + 1]) * t);
      }
    }
    out.push(pts[pts.length - 2], pts[pts.length - 1]);
    this.line(c, z, out);
  };
  Gen.prototype.circle = function (c, z, cx, cy, rx, ry, a0, a1) {
    ry = ry || rx; a0 = a0 || 0; a1 = a1 === undefined ? Math.PI * 2 : a1;
    var n = Math.max(10, Math.round((rx + ry) / 5)), pts = [];
    for (var i = 0; i <= n; i++) { var a = a0 + (a1 - a0) * i / n; pts.push(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry); }
    this.line(c, z, pts);
  };
  Gen.prototype.fill = function (c, x, y) { this.s.push([2, c, 0, Math.round(x), Math.round(y)]); };
  Gen.prototype.shape = function (t, c, z, a, b, cc, d) { this.s.push([t, c, z, Math.round(a), Math.round(b), Math.round(cc), Math.round(d)]); };

  var DOODLES = [
    function maison(g) {
      var ox = g.j(40), oy = g.j(20);
      g.fill(BLEUCL, 10, 10);
      g.path(VERT, 1, [0, 470 + oy, 800, 455 + oy], 12); g.fill(VERTCL, 400, 560);
      g.path(BRUN, 1, [260 + ox, 470 + oy, 260 + ox, 300 + oy, 520 + ox, 300 + oy, 520 + ox, 470 + oy], 8); g.fill(BEIGE, 390 + ox, 400 + oy);
      g.path(ROUGE, 1, [240 + ox, 305 + oy, 390 + ox, 190 + oy, 540 + ox, 305 + oy, 240 + ox, 305 + oy], 8); g.fill(ROUGE, 390 + ox, 260 + oy);
      g.shape(4, BRUN, 1, 360 + ox, 390 + oy, 420 + ox, 470 + oy);
      g.shape(4, BLEU, 1, 290 + ox, 330 + oy, 340 + ox, 375 + oy);
      g.circle(JAUNE, 2, 670, 110, 55); g.fill(JAUNE, 670, 110);
      for (var i = 0; i < 8; i++) { var a = i * Math.PI / 4; g.line(ORANGE, 1, [670 + Math.cos(a) * 75, 110 + Math.sin(a) * 75, 670 + Math.cos(a) * 105, 110 + Math.sin(a) * 105]); }
      g.circle(NOIR, 0, 653, 100, 5); g.circle(NOIR, 0, 687, 100, 5); g.circle(NOIR, 1, 670, 118, 22, 14, 0.2, Math.PI - 0.2);
    },
    function chat(g) {
      var cx = 400 + g.j(50), cy = 320 + g.j(30);
      g.circle(NOIR, 1, cx, cy, 170, 140);
      g.path(NOIR, 1, [cx - 140, cy - 70, cx - 120, cy - 210, cx - 50, cy - 130], 8);
      g.path(NOIR, 1, [cx + 140, cy - 70, cx + 120, cy - 210, cx + 50, cy - 130], 8);
      g.fill(ORANGE, cx, cy + 60); g.fill(ROSECL, cx - 118, cy - 150); g.fill(ROSECL, cx + 118, cy - 150);
      g.circle(NOIR, 1, cx - 60, cy - 20, 22, 28); g.fill(VERT, cx - 60, cy - 20);
      g.circle(NOIR, 1, cx + 60, cy - 20, 22, 28); g.fill(VERT, cx + 60, cy - 20);
      g.circle(ROSE, 2, cx, cy + 30, 10);
      g.circle(NOIR, 1, cx - 22, cy + 55, 22, 16, 0, Math.PI); g.circle(NOIR, 1, cx + 22, cy + 55, 22, 16, 0, Math.PI);
      for (var i = -1; i <= 1; i++) { g.line(NOIR, 0, [cx - 60, cy + 40 + i * 18, cx - 200, cy + 30 + i * 35]); g.line(NOIR, 0, [cx + 60, cy + 40 + i * 18, cx + 200, cy + 30 + i * 35]); }
    },
    function fleur(g) {
      var cx = 400 + g.j(80), cy = 230 + g.j(30);
      g.path(VERT, 2, [cx, cy + 60, cx + 20, cy + 200, cx - 10, 580], 10);
      g.circle(VERT, 1, cx + 60, cy + 210, 50, 22); g.fill(VERTCL, cx + 60, cy + 210);
      for (var i = 0; i < 6; i++) {
        var a = i * Math.PI / 3;
        var px = cx + Math.cos(a) * 85, py = cy + Math.sin(a) * 85;
        g.circle(VIOLET, 1, px, py, 52); g.fill(i % 2 ? ROSE : ROSECL, px, py);
      }
      g.circle(ORANGE, 1, cx, cy, 50); g.fill(JAUNE, cx, cy);
      g.circle(NOIR, 0, cx - 15, cy - 8, 4); g.circle(NOIR, 0, cx + 15, cy - 8, 4); g.circle(NOIR, 1, cx, cy + 5, 20, 14, 0.3, Math.PI - 0.3);
      g.path(JAUNE, 3, [60, 80, 120, 60], 3);
    },
    function poisson(g) {
      g.fill(CYAN, 5, 5);
      var cx = 380 + g.j(60), cy = 300 + g.j(40);
      g.shape(5, NOIR, 1, cx - 170, cy - 100, cx + 130, cy + 100); g.fill(ORANGE, cx, cy);
      g.path(NOIR, 1, [cx - 165, cy, cx - 280, cy - 90, cx - 280, cy + 90, cx - 165, cy], 6); g.fill(JAUNE, cx - 240, cy);
      g.circle(NOIR, 1, cx + 70, cy - 30, 18); g.fill(1, cx + 70, cy - 30); g.circle(NOIR, 2, cx + 74, cy - 28, 4);
      for (var i = 0; i < 5; i++) g.circle(1, 0, cx + 190 + i * 25 + g.j(10), cy - 40 - i * 60, 12 + i * 3);
      g.path(VERT, 2, [80, 600, 100, 480, 70, 380, 100, 300], 6); g.path(VERT, 2, [700, 600, 690, 470, 720, 400], 6);
    },
    function fusee(g) {
      g.fill(13, 5, 5);
      for (var i = 0; i < 25; i++) g.circle(JAUNE, 0, g.r() * 800, g.r() * 600, 2);
      var cx = 400 + g.j(80), cy = 300 + g.j(20);
      g.path(GRIS, 1, [cx - 60, cy + 130, cx - 60, cy - 60, cx, cy - 200, cx + 60, cy - 60, cx + 60, cy + 130, cx - 60, cy + 130], 8);
      g.fill(1, cx, cy);
      g.circle(BLEU, 2, cx, cy - 40, 28); g.fill(BLEUCL, cx, cy - 40);
      g.path(ROUGE, 1, [cx - 60, cy + 40, cx - 120, cy + 150, cx - 60, cy + 130], 6); g.fill(ROUGE, cx - 80, cy + 120);
      g.path(ROUGE, 1, [cx + 60, cy + 40, cx + 120, cy + 150, cx + 60, cy + 130], 6); g.fill(ROUGE, cx + 80, cy + 120);
      g.path(ORANGE, 3, [cx - 30, cy + 150, cx, cy + 250, cx + 30, cy + 150], 6); g.path(JAUNE, 2, [cx - 12, cy + 150, cx, cy + 210, cx + 12, cy + 150], 5);
      g.circle(CREME, 1, 130, 120, 60); g.fill(CREME, 130, 120);
    },
    function fantome(g) {
      g.fill(VIOLET, 5, 5);
      var cx = 400 + g.j(60), cy = 300 + g.j(20);
      g.path(NOIR, 1, [cx - 120, cy + 170, cx - 120, cy - 40], 6);
      g.circle(NOIR, 1, cx, cy - 40, 120, 130, Math.PI, Math.PI * 2);
      g.path(NOIR, 1, [cx + 120, cy - 40, cx + 120, cy + 170, cx + 80, cy + 130, cx + 40, cy + 170, cx, cy + 130, cx - 40, cy + 170, cx - 80, cy + 130, cx - 120, cy + 170], 5);
      g.fill(1, cx, cy);
      g.circle(NOIR, 3, cx - 40, cy - 40, 6); g.circle(NOIR, 3, cx + 40, cy - 40, 6);
      g.circle(NOIR, 1, cx, cy + 30, 26, 34); g.fill(NOIR, cx, cy + 30);
      g.circle(ROSE, 2, cx - 75, cy + 5, 10); g.circle(ROSE, 2, cx + 75, cy + 5, 10);
      g.circle(JAUNE, 2, 680, 100, 50); g.fill(JAUNE, 680, 100);
    },
    function gribouillis(g) {
      for (var k = 0; k < 4; k++) {
        var x = 100 + g.r() * 600, y = 100 + g.r() * 400, pts = [];
        for (var i = 0; i < 40; i++) { x = Math.max(10, Math.min(790, x + g.j(30))); y = Math.max(10, Math.min(590, y + g.j(30))); pts.push(x, y); }
        g.line(Math.floor(g.r() * 20), 1 + Math.floor(g.r() * 3), pts);
      }
      g.shape(5, ROSE, 2, 300, 200, 500, 400);
    }
  ];

  B.dessin = function (rand, which) {
    var g = new Gen(rand || Math.random);
    var f = typeof which === 'number' ? DOODLES[which % DOODLES.length] : DOODLES[Math.floor(g.r() * DOODLES.length)];
    f(g);
    return L.cleanDraw(g.s) || [];
  };
  B.NB_DESSINS = DOODLES.length;

  /* Bot client générique.
   * opt : nom, av, send(obj), setT(fn, ms), rand, delai(kind) -> ms, tag (marqueur pour les tests), log (bool),
   *       reagit (bool : envoie des réactions/likes pendant la révélation), paresseux (n'envoie jamais rien). */
  B.createBot = function (opt) {
    var rand = opt.rand || Math.random;
    var bot = { nom: opt.nom, av: opt.av, id: null, jeton: opt.jeton || null, tasks: [], rv: [], sent: {}, errs: [], kicked: false, connected: true, step: -1, fini: false, etat: null, fin: null };
    function pick(a) { return a[Math.floor(rand() * a.length)]; }
    function content(kind) {
      if (kind === 'draw') {
        var d = B.dessin(rand);
        if (opt.tag !== undefined) d.unshift([0, opt.tag % 20, 0, 1 + opt.tag, 1, 1 + opt.tag, 1]);
        return { dessin: d };
      }
      var t = kind === 'write' ? pick(BC.INSPI) : pick(rand() < 0.5 ? BC.DEVINE : BC.INSPI);
      if (opt.tag !== undefined) t = '[b' + opt.tag + '] ' + t;
      return { texte: t };
    }
    function submitNow(step, kind) {
      if (bot.sent[step] || opt.paresseux || !bot.connected) return;
      var c = content(kind);
      bot.sent[step] = c;
      var m = { t: 'submit', step: step };
      if (c.dessin) m.dessin = c.dessin; else m.texte = c.texte;
      opt.send(m);
    }
    bot.hello = function () { opt.send({ t: 'hello', nom: bot.nom, av: bot.av, jeton: bot.jeton }); };
    bot.receive = function (str) {
      var m;
      try { m = JSON.parse(str); } catch (e) { bot.errs.push('json'); return; }
      if (!bot.connected) return;
      switch (m.t) {
        case 'welcome': bot.id = m.id; bot.jeton = m.jeton; break;
        case 'etat': bot.etat = m; break;
        case 'ping': opt.send({ t: 'pong' }); break;
        case 'task':
          bot.tasks.push(m); bot.step = m.step;
          if (!m.fait && !bot.sent[m.step]) {
            var st = m.step, k = m.kind;
            opt.setT(function () { if (bot.step === st) submitNow(st, k); }, opt.delai ? opt.delai(k) : 10);
          }
          break;
        case 'collect': if (bot.step === m.step) submitNow(m.step, L.kindAt(m.step)); break;
        case 'rv':
          bot.rv.push(m);
          if (opt.reagit) {
            var nr = Math.floor(rand() * 3);
            for (var i = 0; i < nr; i++) opt.setT(function () { opt.send({ t: 'react', e: Math.floor(rand() * BC.REACTIONS.length) }); }, 200 + rand() * 2500);
            if (m.page.k === 'draw' && !m.page.missing && m.page.by !== bot.id && rand() < 0.45) {
              var a = m.a, p = m.p;
              opt.setT(function () { opt.send({ t: 'like', a: a, p: p }); }, 500 + rand() * 2000);
            }
          }
          break;
        case 'rvsync': bot.rvsync = (bot.rvsync || 0) + 1; break;
        case 'fin': bot.fin = m; bot.fini = true; break;
        case 'kicked': bot.kicked = true; break;
        case 'err': bot.errs.push(m.code); break;
      }
    };
    bot.content = content;
    return bot;
  };
})(typeof window !== 'undefined' ? window : this);
