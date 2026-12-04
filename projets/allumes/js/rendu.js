/* Les Allumés — rendu Canvas 2D : interpolation des instantanés, bonshommes animés (lissés), pantins (ragdolls),
 * particules, taches d'encre, effets, obscurité, ralenti, replay du K.O. final, kill cam et interface en jeu. */
(function (root) {
  'use strict';
  var AL = root.AL = root.AL || {};
  var M = AL.M, Son = AL.Son;
  var W = M.W, H = M.H;
  var TAU = Math.PI * 2;
  var POLICE = 'ui-rounded, "SF Pro Rounded", "Nunito", "Segoe UI Variable Display", "Segoe UI", system-ui, sans-serif';
  var NOIR = '#0b0614';
  AL.COUL_EQ = ['#ff4d6d', '#4cc9f0'];
  AL.NOMS_EQ = ['Rouges', 'Bleus'];

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function lerpA(a, b, t) { var d = b - a; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return a + d * t; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function eclaircit(hex, f) {
    var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    r = Math.round(r + (255 - r) * f); g = Math.round(g + (255 - g) * f); b = Math.round(b + (255 - b) * f);
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }
  function fonce(hex, f) {
    var n = parseInt(hex.slice(1), 16);
    return 'rgb(' + Math.round((n >> 16) * f) + ',' + Math.round(((n >> 8) & 255) * f) + ',' + Math.round((n & 255) * f) + ')';
  }
  AL.eclaircit = eclaircit;

  function decodeP(a) {
    var fl = a[5];
    return { slot: a[0], x: a[1], y: a[2], vx: a[3], vy: a[4], sol: !!(fl & 1), vivant: !!(fl & 2), face: fl & 4 ? 1 : -1, glisse: !!(fl & 8), pousse: !!(fl & 16),
      sauts: fl & 64 ? 1 : 0, charge: !!(fl & 128), invu: !!(fl & 256), bras: fl & 512 ? 1 : 0, garde: !!(fl & 1024), plonge: !!(fl & 2048), scie: !!(fl & 4096), dashAir: !!(fl & 8192),
      hp: a[6], w: a[7] ? M.LA[a[7] - 1] : '', am: a[8], aim: a[9] / 100, frappe: a[10], swing: a[11], jet: a[12], bou: a[13], ack: a[14], mur: a[15], chute: a[16], coyote: a[17],
      stun: a[18] | 0, endu: a[19], emote: a[20], gx: a[21], gy: a[22], niv: a[23], pts: a[24], spin: a[25], dashCd: a[26], gel: a[27], glissade: a[28], saisiPar: a[29], taille: a[30], dashT: a[31], reapT: a[32] };
  }
  AL.decodeP = decodeP;

  function ik(bx, by, tx, ty, l1, l2, pli) {
    var dx = tx - bx, dy = ty - by, d = Math.hypot(dx, dy), max = l1 + l2 - 0.01;
    if (d > max) { tx = bx + dx / d * max; ty = by + dy / d * max; d = max; }
    if (d < 0.01) d = 0.01;
    var a = Math.atan2(dy, dx), c = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
    var an = a + pli * Math.acos(c);
    return [bx + Math.cos(an) * l1, by + Math.sin(an) * l1, tx, ty];
  }

  AL.creerVue = function (canvas) {
    var ctx = canvas.getContext('2d');
    var V = {
      buf: [], hist: [], evQ: [], evHist: [], rt: 0, evK: 0, direct: false, delai: 5, jit: 0, derArr: 0, derK: 0, infos: {}, moi: -1, pred: null,
      parts: [], ragdolls: [], textes: [], rayons: [], cordes: [], annonces: [], feed: [], anim: {}, secousse: 0, flash: 0, eclair: 0,
      ar: -1, A: null, fond: null, deco: null, banniere: null, zoom: 1, zx: W / 2, zy: H / 2, t: 0, neige: [], vueCourante: null,
      echelle: 1, ox: 0, oy: 0, hud: true, cameraAuto: true, zoomMax: 1.3, camX: W / 2, camY: H / 2, scores: {}, objectif: 5,
      equipes: null, mode: 'classique', replay: null, killcam: null, surEvent: null, onReplayFin: null, trainX: 0, pluie: []
    };
    var dpr = 1, noir = null;

    V.taille = function () {
      dpr = Math.min(root.devicePixelRatio || 1, 1.75);
      var w = canvas.clientWidth || root.innerWidth, h = canvas.clientHeight || root.innerHeight;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      V.echelle = Math.min(canvas.width / W, canvas.height / H);
      V.ox = (canvas.width - W * V.echelle) / 2; V.oy = (canvas.height - H * V.echelle) / 2;
      V.zoomMax = w < 900 ? 1.55 : 1.3;
    };

    /* ---------- arène : couches statiques ---------- */
    V.arene = function (idx) {
      V.ar = idx; V.A = AL.ARENES[idx];
      V.buf = []; V.hist = []; V.evQ = []; V.evHist = []; V.parts = []; V.ragdolls = []; V.textes = []; V.rayons = []; V.cordes = []; V.annonces = []; V.anim = {};
      V.evK = 0; V.rt = 0; V.banniere = null; V.zoom = 1; V.replay = null; V.killcam = null; V.eclair = 0;
      V.fond = fabriqueFond(V.A);
      V.deco = fabriqueDeco(V.A);
      V.neige = []; V.pluie = [];
      var i;
      if (V.A.cle === 'banquise') for (i = 0; i < 90; i++) V.neige.push([rnd(0, W), rnd(0, H), rnd(0.4, 1.4), rnd(0, TAU)]);
      if (V.A.cle === 'station' || V.A.cle === 'toits') for (i = 0; i < 70; i++) V.neige.push([rnd(0, W), rnd(0, H * 0.7), rnd(0.5, 1.8), rnd(0, TAU)]);
      if (V.A.cle === 'orage') for (i = 0; i < 140; i++) V.pluie.push([rnd(-200, W + 200), rnd(-H, H), rnd(900, 1300)]);
      if (V.A.noir && !noir) { noir = toile(W, H / 2 | 0); noir.width = W / 2 * 3; }
    };
    function toile(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
    function fabriqueFond(A) {
      var c = toile(W, H), g = c.getContext('2d');
      var gr = g.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, A.ciel[0]); gr.addColorStop(0.6, A.ciel[1]); gr.addColorStop(1, A.ciel[2]);
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
      var i, x, k;
      if (A.deco === 'ville') {
        g.fillStyle = 'rgba(255,220,240,.9)'; g.beginPath(); g.arc(1040, 130, 46, 0, TAU); g.fill();
        g.fillStyle = A.ciel[1]; g.beginPath(); g.arc(1060, 118, 42, 0, TAU); g.fill();
        for (var couche = 0; couche < 2; couche++) {
          g.fillStyle = couche ? '#1a1030' : '#2a1846';
          for (x = -20; x < W; x += rnd(50, 110)) {
            var bw = rnd(50, 100), bh = rnd(140, 360) - couche * 80;
            g.fillRect(x, H - bh - couche * 20, bw, bh + 40);
            if (couche) for (var wy = H - bh + 10; wy < H; wy += 18) for (var wx = x + 8; wx < x + bw - 8; wx += 14) if (Math.random() < 0.35) { g.fillStyle = Math.random() < 0.5 ? 'rgba(255,214,102,.55)' : 'rgba(255,111,181,.4)'; g.fillRect(wx, wy, 6, 8); g.fillStyle = '#1a1030'; }
          }
        }
        g.save(); g.font = '900 54px ' + POLICE; g.textAlign = 'center'; g.shadowColor = '#ff6fb5'; g.shadowBlur = 24; g.fillStyle = '#ffd1ea'; g.globalAlpha = 0.35;
        g.fillText('LES ALLUMÉS', 640, 180); g.restore();
      } else if (A.deco === 'usine') {
        g.fillStyle = '#240c06';
        for (i = 0; i < 7; i++) { x = 40 + i * 190; g.fillRect(x, 220 + (i % 2) * 60, 46, 600); g.fillRect(x - 30, 380 + (i % 3) * 30, 140, 500); }
        g.fillStyle = 'rgba(255,160,60,.10)';
        for (i = 0; i < 7; i++) { x = 40 + i * 190; g.beginPath(); g.ellipse(x + 23, 200 + (i % 2) * 60, 40, 20, 0, 0, TAU); g.fill(); }
      } else if (A.deco === 'montagnes') {
        for (k = 0; k < 2; k++) {
          g.fillStyle = k ? '#2c5d8a' : '#6ea8d6';
          g.beginPath(); g.moveTo(0, H);
          for (x = 0; x <= W; x += 80) g.lineTo(x, (k ? 470 : 380) + Math.sin(x * 0.013 + k * 2) * 70 + Math.sin(x * 0.041) * 30);
          g.lineTo(W, H); g.fill();
        }
        g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.arc(260, 120, 34, 0, TAU); g.fill();
        g.fillStyle = '#0d3a63'; g.fillRect(0, 690, W, 40);
      } else if (A.deco === 'temple') {
        g.fillStyle = 'rgba(20,30,15,.7)';
        for (i = 0; i < 6; i++) { x = 110 + i * 210; g.fillRect(x, 120, 50, 560); g.fillRect(x - 12, 110, 74, 20); }
        g.fillStyle = 'rgba(255,220,120,.08)'; g.beginPath(); g.moveTo(640, 0); g.lineTo(300, H); g.lineTo(980, H); g.fill();
        g.strokeStyle = 'rgba(80,120,40,.6)'; g.lineWidth = 4;
        for (i = 0; i < 12; i++) { x = rnd(40, W - 40); g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + rnd(-40, 40), 100, x + rnd(-20, 20), rnd(120, 260)); g.stroke(); }
      } else if (A.deco === 'grues') {
        g.fillStyle = 'rgba(60,25,10,.55)';
        for (i = 0; i < 9; i++) { x = i * 150 + rnd(-20, 20); var hh = rnd(200, 380); g.fillRect(x, H - hh, 110, hh); }
        g.strokeStyle = 'rgba(40,20,10,.7)'; g.lineWidth = 6;
        g.beginPath(); g.moveTo(140, H); g.lineTo(140, 80); g.lineTo(560, 80); g.moveTo(140, 120); g.lineTo(60, 80); g.stroke();
        g.beginPath(); g.moveTo(1150, H); g.lineTo(1150, 60); g.lineTo(820, 60); g.stroke();
        g.fillStyle = 'rgba(255,240,200,.85)'; g.beginPath(); g.arc(980, 220, 60, 0, TAU); g.fill();
      } else if (A.deco === 'espace') {
        for (i = 0; i < 160; i++) { g.fillStyle = 'rgba(255,255,255,' + rnd(0.2, 0.9) + ')'; g.fillRect(rnd(0, W), rnd(0, H), rnd(1, 2.5), rnd(1, 2.5)); }
        var pg = g.createRadialGradient(1020, 170, 10, 1050, 200, 150); pg.addColorStop(0, '#ff9ecf'); pg.addColorStop(1, '#5b2a86');
        g.fillStyle = pg; g.beginPath(); g.arc(1050, 200, 110, 0, TAU); g.fill();
        g.strokeStyle = 'rgba(255,220,255,.5)'; g.lineWidth = 6; g.beginPath(); g.ellipse(1050, 200, 190, 40, -0.3, 0, TAU); g.stroke();
        g.fillStyle = 'rgba(125,249,255,.12)'; g.beginPath(); g.arc(200, 620, 260, 0, TAU); g.fill();
      } else if (A.deco === 'train') {
        g.fillStyle = 'rgba(255,220,150,.9)'; g.beginPath(); g.arc(1000, 170, 70, 0, TAU); g.fill();
      } else if (A.deco === 'tour') {
        g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(180, 0, 920, H);
        for (var yy = 20; yy < H; yy += 90) for (x = 200; x < 1080; x += 110) { g.fillStyle = Math.random() < 0.4 ? 'rgba(255,230,150,.25)' : 'rgba(158,240,255,.08)'; g.fillRect(x, yy, 60, 50); }
        g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 8; for (x = 180; x <= 1100; x += 230) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
      } else if (A.deco === 'engrenages') {
        g.fillStyle = 'rgba(0,0,0,.25)'; for (i = 0; i < 12; i++) g.fillRect(i * 110, 120 + (i % 3) * 40, 80, 600);
        g.strokeStyle = 'rgba(249,199,79,.15)'; g.lineWidth = 3; for (i = 0; i < 6; i++) { g.beginPath(); g.moveTo(0, 80 + i * 30); g.lineTo(W, 80 + i * 30); g.stroke(); }
      } else if (A.deco === 'chateau') {
        g.fillStyle = '#080a14';
        g.fillRect(60, 220, 160, 500); g.fillRect(1060, 200, 160, 520); g.fillRect(480, 260, 320, 460);
        for (i = 0; i < 6; i++) { g.fillRect(60 + i * 30, 200, 18, 24); g.fillRect(1060 + i * 30, 180, 18, 24); }
        g.beginPath(); g.moveTo(560, 260); g.lineTo(640, 90); g.lineTo(720, 260); g.fill();
        g.fillStyle = 'rgba(255,220,120,.25)'; [[120, 300], [1120, 290], [620, 330], [660, 400]].forEach(function (f) { g.fillRect(f[0], f[1], 14, 22); });
        g.fillStyle = 'rgba(200,210,255,.85)'; g.beginPath(); g.arc(300, 110, 36, 0, TAU); g.fill();
        g.fillStyle = '#0d1224'; g.beginPath(); g.arc(316, 100, 32, 0, TAU); g.fill();
      } else if (A.deco === 'stade') {
        for (k = 0; k < 4; k++) {
          g.fillStyle = ['#16243a', '#1a2c47', '#1e3454', '#223b60'][k]; g.fillRect(0, 120 + k * 70, W, 70);
          for (x = 10; x < W; x += 16) { g.fillStyle = ['#ff4d6d', '#4cc9f0', '#ffd23f', '#fff', '#7bf1a8'][(x / 16 + k * 3) % 5 | 0]; g.globalAlpha = 0.5; g.beginPath(); g.arc(x + rnd(-3, 3), 150 + k * 70 + rnd(-6, 6), 5, 0, TAU); g.fill(); g.globalAlpha = 1; }
        }
        g.fillStyle = '#2d6a4f'; g.fillRect(0, 430, W, 300);
        for (x = 0; x < W; x += 80) { g.fillStyle = (x / 80) % 2 ? 'rgba(255,255,255,.04)' : 'rgba(0,0,0,.05)'; g.fillRect(x, 430, 80, 300); }
        g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 3; g.beginPath(); g.moveTo(640, 430); g.lineTo(640, 620); g.stroke();
        g.beginPath(); g.ellipse(640, 610, 90, 14, 0, 0, TAU); g.stroke();
        for (i = 0; i < 4; i++) { g.fillStyle = 'rgba(255,255,230,.9)'; g.beginPath(); g.arc(160 + i * 320, 40, 12, 0, TAU); g.fill(); }
      }
      return c;
    }
    function rectArrondi(g, x, y, w, h, r) {
      r = Math.min(r, w / 2, h / 2);
      g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
    }
    function dessinePlateforme(g, s, A, u, glace) {
      if (u) {
        g.fillStyle = A.bloc; rectArrondi(g, s[0], s[1], s[2], s[3], 6); g.fill();
        g.fillStyle = 'rgba(0,0,0,.25)'; for (var x = s[0] + 10; x < s[0] + s[2] - 6; x += 22) g.fillRect(x, s[1] + s[3] - 4, 10, 4);
      } else {
        var gr = g.createLinearGradient(0, s[1], 0, s[1] + Math.min(s[3], 200));
        gr.addColorStop(0, eclaircit(A.bloc, 0.12)); gr.addColorStop(1, A.bloc);
        g.fillStyle = gr; rectArrondi(g, s[0], s[1], s[2], s[3], 8); g.fill();
        g.fillStyle = 'rgba(0,0,0,.12)';
        for (var yy = s[1] + 18; yy < s[1] + s[3] - 6; yy += 22) for (var xx = s[0] + ((yy / 22 | 0) % 2) * 18 + 6; xx < s[0] + s[2] - 20; xx += 36) g.fillRect(xx, yy, 24, 3);
      }
      g.fillStyle = glace ? 'rgba(255,255,255,.9)' : A.bord;
      rectArrondi(g, s[0], s[1], s[2], 5, 3); g.fill();
      if (glace) { g.fillStyle = 'rgba(255,255,255,.5)'; for (var i = 0; i < s[2] / 60; i++) g.fillRect(s[0] + 14 + i * 60, s[1] + 8, 22, 3); }
    }
    function fabriqueDeco(A) {
      var c = toile(W, H), g = c.getContext('2d');
      if (A.buts) A.buts.forEach(function (b) {
        g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(b[0], b[1], b[2], b[3]);
        g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1.5;
        for (var x = b[0]; x <= b[0] + b[2]; x += 10) { g.beginPath(); g.moveTo(x, b[1]); g.lineTo(x, b[1] + b[3]); g.stroke(); }
        for (var y = b[1]; y <= b[1] + b[3]; y += 10) { g.beginPath(); g.moveTo(b[0], y); g.lineTo(b[0] + b[2], y); g.stroke(); }
      });
      A.s.forEach(function (s) { var o = s[4] || ''; dessinePlateforme(g, s, A, o.indexOf('u') >= 0, o.indexOf('g') >= 0); });
      if (A.cle === 'train') A.s.forEach(function (s) {
        if (s[3] < 100) return;
        g.fillStyle = 'rgba(255,230,170,.75)'; for (var x = s[0] + 30; x < s[0] + s[2] - 40; x += 70) { rectArrondi(g, x, s[1] + 40, 44, 34, 6); g.fill(); }
        g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(s[0], s[1] + 110, s[2], 10);
      });
      if (A.cle === 'stade') { g.fillStyle = '#fff'; A.buts.forEach(function (b) { g.fillRect(b[0] + (b[0] < 640 ? b[2] - 6 : 0), b[1] - 16, 6, b[3] + 16); }); }
      return c;
    }
    function tache(x, y, col, r) {
      if (!V.deco) return;
      var g = V.deco.getContext('2d');
      g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = col; g.globalAlpha = 0.85;
      g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
      for (var i = 0; i < 4; i++) { var a = rnd(0, TAU), d = rnd(r * 0.6, r * 1.7); g.beginPath(); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, r * rnd(0.2, 0.5), 0, TAU); g.fill(); }
      g.restore();
    }

    /* ---------- réception ---------- */
    V.recoit = function (s) {
      var b = V.buf;
      if (b.length && s.k <= b[b.length - 1].k) return;          // doublon ou paquet en retard (canal non fiable)
      s.P = s.p.map(decodeP);
      // gigue réseau : on adapte le retard d'interpolation
      var now = performance.now();
      if (!V.direct && V.derArr) {
        var attendu = (s.k - V.derK) / 60 * 1000 / Math.max(0.25, s.ts || 1);
        V.jit = V.jit * 0.92 + Math.abs((now - V.derArr) - attendu) * 0.08;
        V.delai = clamp(Math.round(3 + V.jit / 16.7 * 2.2), 4, 12);
      }
      V.derArr = now; V.derK = s.k;
      b.push(s);
      if (b.length > 40) b.shift();
      V.hist.push(s);
      if (V.hist.length > (V.direct ? 420 : 220)) V.hist.shift();
      if (s.ev && s.ev.length) V.recoitEv(s.k, s.ev);
      if (b.length === 1 || Math.abs(V.rt - s.k) > 90) { V.rt = s.k - (V.direct ? 1 : V.delai); if (V.evK < V.rt - 1) V.evK = V.rt - 1; }
    };
    /* évènements (canal fiable), datés par tick */
    V.recoitEv = function (k, evs) {
      if (!Array.isArray(evs) || !evs.length) return;
      if (k <= V.evK && !V.replay) { traiteListe(k, evs); return; }
      var q = V.evQ, i = q.length;
      while (i > 0 && q[i - 1].k > k) i--;
      q.splice(i, 0, { k: k, ev: evs });
    };
    function traiteListe(k, evs) {
      evs.forEach(function (e) { if (Array.isArray(e) && typeof e[0] === 'string') { try { traite(e, false); } catch (err) { /* */ } } });
      V.evHist.push({ k: k, ev: evs });
      if (V.evHist.length > 400) V.evHist.shift();
    }

    /* ---------- particules ---------- */
    function part(o) { if (V.parts.length < 1000) V.parts.push(o); return o; }
    function encre(x, y, col, n, a, sp, dispersion) {
      for (var i = 0; i < n; i++) {
        var an = a === null ? rnd(0, TAU) : a + rnd(-dispersion, dispersion), v = rnd(sp * 0.3, sp);
        part({ k: 'encre', x: x, y: y, vx: Math.cos(an) * v, vy: Math.sin(an) * v - rnd(0, 120), life: 0, max: rnd(40, 80), col: col, r: rnd(2, 5.5), g: 1 });
      }
    }
    function etincelles(x, y, n, col, sp) {
      for (var i = 0; i < n; i++) { var a = rnd(0, TAU), v = rnd(sp * 0.3, sp); part({ k: 'etin', x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: rnd(10, 22), col: col || '#ffe28a', g: 0.5 }); }
    }
    function fumee(x, y, n, col, taille) {
      for (var i = 0; i < n; i++) part({ k: 'fumee', x: x + rnd(-6, 6), y: y + rnd(-6, 6), vx: rnd(-40, 40), vy: rnd(-60, -10), life: 0, max: rnd(30, 60), col: col || 'rgba(220,220,230,', r: rnd(4, 10) * (taille || 1), g: -0.05 });
    }
    function poussiere(x, y, n) { for (var i = 0; i < n; i++) part({ k: 'fumee', x: x + rnd(-10, 10), y: y - 2, vx: rnd(-160, 160), vy: rnd(-80, -10), life: 0, max: rnd(18, 32), col: 'rgba(240,230,255,', r: rnd(3, 6), g: 0 }); }
    function debris(x, y, n, col, sp) { for (var i = 0; i < n; i++) { var a = rnd(-Math.PI, 0), v = rnd(sp * 0.3, sp); part({ k: 'debris', x: x + rnd(-10, 10), y: y + rnd(-10, 10), vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: rnd(50, 90), col: col, r: rnd(3, 8), rot: rnd(0, TAU), vr: rnd(-0.3, 0.3), g: 1 }); } }
    function texte(x, y, t, col, taille, vie) { V.textes.push({ x: x, y: y, t: t, col: col || '#fff', s: taille || 22, life: 0, max: vie || 60 }); }
    function anneau(x, y, r, col) { part({ k: 'anneau', x: x, y: y, vx: 0, vy: 0, life: 0, max: 18, r: r, col: col || '#fff', g: 0 }); }
    V.secoue = function (n) { V.secousse = Math.min(26, Math.max(V.secousse, n)); };
    function couleur(slot) { var i = V.infos[slot]; return M.COULEURS[i ? i.c % M.COULEURS.length : slot % M.COULEURS.length]; }
    function nom(slot) { var i = V.infos[slot]; return i ? i.nom : '?'; }
    V.couleur = couleur;

    /* ---------- évènements ---------- */
    var NOMS_ITEMS = M.ITEMS.map(function (k) { return M.ARMES[k] ? M.ARMES[k].nom : (M.NOMS_BONUS[k] || 'Caisse'); });
    function joueurVue(slot) { var v = V.vueCourante; if (!v) return null; for (var i = 0; i < v.P.length; i++) if (v.P[i].slot === slot) return v.P[i]; return null; }
    function traite(e, enReplay) {
      var k = e[0], p, c, i;
      if (V.surEvent && !V.replay) { try { V.surEvent(e); } catch (er) { /* */ } }
      switch (k) {
        case 'bip': if (!V.replay) { texte(W / 2, H / 2 - 40, String(e[1]), '#fff', 110, 45); Son.jouer('bip'); } break;
        case 'go': if (!V.replay) { texte(W / 2, H / 2 - 40, 'BASTON !', '#ffd23f', 96, 60); Son.jouer('go'); V.secoue(8); } break;
        case 'saut': poussiere(e[3], e[4], e[2] === 1 ? 5 : 8); Son.jouer(e[2] === 1 ? 'saut' : e[2] === 2 ? 'mur' : 'saut2', e[3]); if (e[2] === 3) anneau(e[3], e[4], 22, 'rgba(255,255,255,.7)'); break;
        case 'dash': poussiere(e[3], e[4], 6); Son.jouer('dash', e[3]); an(e[1]).fantomes = []; break;
        case 'atterrit': poussiere(e[1], e[2], Math.min(14, e[3] / 90 | 0)); if (e[3] > 900) { Son.jouer('atterrit', e[1]); V.secoue(3); } break;
        case 'whoosh': p = joueurVue(e[1]); Son.jouer('rate', p ? p.x : undefined, 0.6); break;
        case 'coup':
          c = couleur(e[3]);
          encre(e[1], e[2], c, 6 + Math.min(20, e[4] / 2 | 0), e[5] / 100, 260 + e[4] * 8, 0.8);
          V.secoue(2 + e[4] / 6);
          Son.jouer(e[4] <= 12 ? 'poing' : 'coup', e[1]);
          an(e[3]).flash = 5; an(e[3]).choc = Math.min(1, e[4] / 30);
          texte(e[1] + rnd(-10, 10), e[2] - 26, '-' + e[4], e[4] >= 40 ? '#ffd23f' : '#fff', e[4] >= 40 ? 26 : 18, 40);
          break;
        case 'mort':
          c = couleur(e[1]);
          p = joueurVue(e[1]);
          V.ragdolls.push(creeRagdoll(p || { slot: e[1], x: e[2], y: e[3], vx: e[4], vy: e[5], face: 1, aim: 0, sol: false, w: '', frappe: 0, swing: 0, vivant: true }, e[4], e[5], c, e[6]));
          encre(e[2], e[3] - 30, c, 40, null, 700, 0);
          anneau(e[2], e[3] - 30, 60, c);
          V.secoue(14); V.flash = Math.max(V.flash, 0.25);
          Son.jouer('mort', e[2]);
          if (!enReplay && !V.replay) {
            V.feed.push({ t: 0, tueur: e[7], victime: e[1], cause: e[6] });
            if (V.feed.length > 5) V.feed.shift();
            if (e[1] === V.moi && e[7] >= 0) V.killcam = { slot: e[7], t: 170 };
          }
          if (e[6] === 2) fumee(e[2], Math.min(e[3], H - 30), 14, 'rgba(255,140,60,', 1.5);
          if (e[6] === 3) for (var s = 0; s < 20; s++) part({ k: 'encre', x: e[2], y: 690, vx: rnd(-200, 200), vy: rnd(-600, -200), life: 0, max: 50, col: '#bfe9ff', r: rnd(2, 5), g: 1 });
          if (e[6] === 4) debris(e[2], 650, 16, c, 500);
          if (e[7] >= 0 && e[7] === V.moi) texte(e[2], e[3] - 90, 'K.O. !', '#ffd23f', 40, 70);
          var cause = ['', ' est tombé·e', ' a fondu', ' a fait plouf', ' a été broyé·e'][e[6]] || '';
          if (cause && e[7] < 0) texte(e[2], Math.min(e[3], H - 40) - 80, nom(e[1]) + cause, '#fff', 20, 70);
          break;
        case 'reapparait': anneau(e[2], e[3] - 30, 50, couleur(e[1])); etincelles(e[2], e[3] - 30, 14, couleur(e[1]), 300); Son.jouer('tp', e[2]); if (e[1] === V.moi) V.killcam = null; break;
        case 'tir':
          var a = e[4] / 100, x = e[2], y = e[3];
          part({ k: 'flash', x: x, y: y, vx: 0, vy: 0, life: 0, max: 5, r: e[1] === 3 || e[1] === 5 ? 26 : 16, a: a, g: 0, col: e[1] === 6 || e[1] === 8 ? '#7df9ff' : '#ffe9a3' });
          if (e[1] <= 4 || e[1] === 7) part({ k: 'douille', x: x - Math.cos(a) * 14, y: y, vx: -Math.cos(a) * 120 + rnd(-40, 40), vy: rnd(-320, -200), life: 0, max: 60, rot: 0, vr: 0.4, g: 1, col: '#ffcf5c' });
          if (e[1] === 3 || e[1] === 5) fumee(x, y, 7);
          Son.jouer('tir' + e[1], x);
          V.secoue([0, 1.5, 0.8, 7, 9, 6, 6, 0.6, 2][e[1]]);
          an(e[5]).recul = [0, 5, 3, 9, 10, 8, 6, 2, 4][e[1]];
          break;
        case 'rayon':
          var pts = e.slice(3);
          V.rayons.push({ pts: pts, type: e[1], col: couleur(e[2]), life: 0, max: e[1] === 2 ? 16 : 12 });
          for (i = 2; i < pts.length; i += 2) etincelles(pts[i], pts[i + 1], 6, e[1] === 2 ? '#7df9ff' : e[1] === 3 ? '#bdf7ff' : '#fff', 300);
          break;
        case 'etincelle': etincelles(e[1], e[2], 8, '#ffe28a', 320); break;
        case 'impact': etincelles(e[1], e[2], e[3] ? 2 : 5, '#ffe28a', 240); if (!e[3]) Son.jouer('impact', e[1], 0.5); break;
        case 'boum':
          var r = e[3];
          part({ k: 'boule', x: e[1], y: e[2], vx: 0, vy: 0, life: 0, max: 14, r: r, g: 0 });
          anneau(e[1], e[2], r * 1.1, '#fff4c2');
          for (i = 0; i < 26; i++) { var aa = rnd(0, TAU), vv = rnd(100, 600); part({ k: 'feu', x: e[1], y: e[2], vx: Math.cos(aa) * vv, vy: Math.sin(aa) * vv, life: 0, max: rnd(18, 34), r: rnd(6, 14), g: -0.2 }); }
          fumee(e[1], e[2], 14, null, 2);
          debris(e[1], e[2], 8, '#3a2f2f', 500);
          V.secoue(18); V.flash = Math.max(V.flash, 0.35); V.eclair = Math.max(V.eclair, 0.5);
          Son.jouer('boum', e[1]);
          for (i = 0; i < 6; i++) tache(e[1] + rnd(-r, r) * 0.6, e[2] + rnd(-r, r) * 0.4 + 20, 'rgba(20,12,24,.55)', rnd(8, 18));
          break;
        case 'fumee': fumee(e[1], e[2], 1, 'rgba(200,200,210,', 0.8); part({ k: 'feu', x: e[1], y: e[2], vx: rnd(-30, 30), vy: rnd(-30, 30), life: 0, max: 8, r: 5, g: 0 }); break;
        case 'lance': p = joueurVue(e[1]); Son.jouer('lance', p ? p.x : undefined); break;
        case 'pose': Son.jouer('arme'); break;
        case 'charge': p = joueurVue(e[1]); Son.jouer('charge', p ? p.x : undefined); break;
        case 'swing': p = joueurVue(e[1]); Son.jouer('swing' + e[2], p ? p.x : undefined); an(e[1]).trace = []; break;
        case 'onde': anneau(e[1], e[2], 70, '#fff'); poussiere(e[1], e[2] + 20, 14); V.secoue(12); Son.jouer('onde', e[1]); break;
        case 'renvoi': etincelles(e[1], e[2], 12, '#bdf7ff', 380); anneau(e[1], e[2], 26, '#bdf7ff'); Son.jouer('renvoi', e[1]); texte(e[1], e[2] - 20, 'RENVOYÉ !', '#bdf7ff', 18, 40); break;
        case 'bloc':
          var b = V.A.b[e[1]];
          if (!b) break;
          var colB = { bois: '#a0673a', brique: '#9a5b45', glace: '#d8f4ff', metal: '#8a94b0' }[b[4]] || '#888';
          if (e[2]) { debris(b[0] + b[2] / 2, b[1] + b[3] / 2, 18, colB, 520); fumee(b[0] + b[2] / 2, b[1] + b[3] / 2, 6); Son.jouer(b[4] === 'glace' ? 'bris' : 'bloc', b[0]); V.secoue(6); }
          else { debris(b[0] + b[2] / 2, b[1] + b[3] / 2, 3, colB, 200); Son.jouer('impact', b[0], 0.6); an('b' + e[1]).flash = 4; }
          break;
        case 'caisse': Son.jouer('caisse', e[1], 0.6); break;
        case 'ouvre':
          debris(e[1], e[2] - 14, 10, '#c58a4a', 380);
          texte(e[1], e[2] - 50, e[4] ? M.NOMS_BONUS.serpent : NOMS_ITEMS[e[3]] || '?', e[4] ? '#7bf1a8' : '#fff', 20, 55);
          Son.jouer('ouvre', e[1]);
          if (e[4]) Son.jouer('morsure', e[1]);
          break;
        case 'prend':
          p = joueurVue(e[1]);
          var kItem = M.ITEMS[e[2]];
          if (p && kItem !== 'potion') texte(p.x, p.y - 92, (NOMS_ITEMS[e[2]] || '').toUpperCase() + ' !', M.ARMES[kItem] ? '#ffd23f' : '#7bf1a8', 22, 60);
          Son.jouer(M.ARMES[kItem] ? 'prend' : 'bonus', p ? p.x : undefined);
          if (p && !M.ARMES[kItem]) anneau(p.x, p.y - 30, 40, '#7bf1a8');
          break;
        case 'potion': p = joueurVue(e[1]); Son.jouer('potion'); if (p) { texte(p.x, p.y - 92, e[2] === 1 ? 'GÉANT !' : 'MINUS !', '#c77dff', 26, 60); for (i = 0; i < 12; i++) part({ k: 'bulle', x: p.x + rnd(-14, 14), y: p.y - rnd(10, 60), vx: rnd(-30, 30), vy: rnd(-90, -30), life: 0, max: 40, r: rnd(3, 6), col: '#c77dff', g: 0 }); } break;
        case 'clic': p = joueurVue(e[1]); Son.jouer('clic'); if (p) texte(p.x, p.y - 80, 'vide !', '#ffb4c4', 16, 40); break;
        case 'attrape': Son.jouer('prend'); break;
        case 'colle': Son.jouer('colle', e[1]); encre(e[1], e[2], '#ff5fd2', 5, null, 140, 0); break;
        case 'tic': Son.jouer('tic', e[1], 0.6); break;
        case 'arme': Son.jouer('arme', e[1]); break;
        case 'bipmine': Son.jouer('bipmine', e[1]); break;
        case 'morsure': Son.jouer('morsure', e[1]); texte(e[1], e[2] - 40, 'Sss !', '#7bf1a8', 18, 30); break;
        case 'pouf': fumee(e[1], e[2], 8); Son.jouer('pouf', e[1]); break;
        case 'bris': debris(e[1], e[2], 10, '#d8f4ff', 300); Son.jouer('bris', e[1]); break;
        case 'brise': debris(e[1], e[2], 16, '#d8f4ff', 420); Son.jouer('bris', e[1]); texte(e[1], e[2] - 40, 'BRISÉ !', '#bdf7ff', 22, 45); break;
        case 'gele': Son.jouer('gel', e[2]); for (i = 0; i < 14; i++) part({ k: 'etin', x: e[2] + rnd(-14, 14), y: e[3] - rnd(0, 58), vx: rnd(-120, 120), vy: rnd(-160, 40), life: 0, max: 22, col: '#bdf7ff', g: 0.2 }); break;
        case 'pics': etincelles(e[1], e[2], 10, '#fff', 260); Son.jouer('pics', e[1]); break;
        case 'cloche': Son.jouer('cloche', e[1]); V.secoue(10); etincelles(e[1], e[2], 14, '#ffe28a', 400); break;
        case 'bouclier': p = joueurVue(e[1]); Son.jouer('bouclier'); if (p) anneau(p.x, p.y - 30, e[2] ? 50 : 38, '#7df9ff'); break;
        case 'vent': if (!V.replay) { Son.jouer('vent'); V.annonces.push({ t: e[1] > 0 ? 'RAFALE →' : '← RAFALE', life: 0, max: 100, col: '#bde0ff' }); } break;
        case 'annonce': if (!V.replay) { Son.jouer('annonce'); V.annonces.push({ t: e[1] === 1 ? 'LA LAVE MONTE !' : 'MORT SUBITE !', life: 0, max: 130, col: e[1] === 1 ? '#ffb347' : '#ff4d6d' }); V.secoue(8); } break;
        case 'evt': if (!V.replay) { Son.jouer('annonce'); V.annonces.push({ t: M.EVENEMENTS[e[1]] || '!', life: 0, max: 130, col: '#7bf1a8' }); if (e[1] === 2) V.secoue(22); } break;
        case 'alerte': Son.jouer('alerte', e[1]); break;
        case 'parade': etincelles(e[2], e[3], 16, '#fff', 420); anneau(e[2], e[3], 34, '#ffd23f'); texte(e[2], e[3] - 30, 'PARADE !', '#ffd23f', 24, 50); Son.jouer('parade', e[2]); V.secoue(6); break;
        case 'bloque': etincelles(e[2], e[3], 6, '#bdf7ff', 200); Son.jouer('bloque', e[2]); break;
        case 'cassegarde': texte(e[2], e[3] - 80, 'GARDE BRISÉE', '#ff8c42', 20, 50); Son.jouer('bris', e[2]); anneau(e[2], e[3] - 30, 40, '#ff8c42'); break;
        case 'combo': texte(e[3], e[4] - 40, 'COMBO x' + e[2] + ' !', '#ff8c42', 28, 55); Son.jouer('combo', e[3]); V.secoue(10); anneau(e[3], e[4], 40, '#ff8c42'); break;
        case 'saisie': Son.jouer('saisie', e[3]); break;
        case 'projete': Son.jouer('lance', e[3]); texte(e[3], e[4] - 70, 'VOLTIGE !', '#ffd23f', 20, 40); break;
        case 'echappe': p = joueurVue(e[1]); if (p) texte(p.x, p.y - 80, 'Libre !', '#7bf1a8', 18, 40); break;
        case 'debat': break;
        case 'bonk': etincelles(e[1], e[2], 10, '#fff', 300); Son.jouer('coup', e[1]); texte(e[1], e[2] - 30, 'BONK', '#fff', 22, 35); break;
        case 'glisse': Son.jouer('banane', e[1]); texte(e[1], e[2] - 70, 'GLISSADE !', '#ffe066', 22, 50); break;
        case 'tp': for (i = 0; i < 2; i++) { var tx = e[1 + i * 2], ty = e[2 + i * 2]; anneau(tx, ty, 34, '#c77dff'); for (var j = 0; j < 10; j++) part({ k: 'etoile', x: tx + rnd(-16, 16), y: ty + rnd(-30, 30), vx: rnd(-80, 80), vy: rnd(-80, 80), life: 0, max: 26, col: '#e0aaff', r: 4, g: 0, rot: rnd(0, TAU), vr: 0.2 }); } Son.jouer('tp', e[3]); break;
        case 'accroche': etincelles(e[1], e[2], 6, '#fff', 200); Son.jouer('tic', e[1]); break;
        case 'tire': V.cordes.push({ a: e[1], b: e[2], t: 14, lasso: e[3] }); Son.jouer('lasso'); break;
        case 'trounoir': Son.jouer('trounoir', e[1]); anneau(e[1], e[2], 90, '#c77dff'); break;
        case 'scie': p = joueurVue(e[1]); Son.jouer('scie', p ? p.x : undefined, 0.5); if (p) etincelles(p.x + Math.cos(p.aim) * 50, p.y - 42 + Math.sin(p.aim) * 50, 3, '#ffe28a', 260); break;
        case 'niveau': p = joueurVue(e[1]); if (p && e[2] < M.GG.length) texte(p.x, p.y - 95, '⬆ ' + M.ARMES[M.GG[e[2]]].nom, '#7bf1a8', 20, 60); Son.jouer('prend'); break;
        case 'zone': if (!V.replay) { V.annonces.push({ t: 'La colline bouge !', life: 0, max: 90, col: '#ffd23f' }); Son.jouer('zone'); } break;
        case 'point': if (e[1] === V.moi) Son.jouer('ui', undefined, 0.4); break;
        case 'ballon': Son.jouer('ballon', e[1], Math.min(1, 0.3 + e[3] / 9)); break;
        case 'but': V.annonces.push({ t: 'BUUUT !', life: 0, max: 110, col: AL.COUL_EQ[e[1]] }); Son.jouer('but'); V.secoue(14); V.confettis(90, [AL.COUL_EQ[e[1]], '#fff', '#ffd23f']); break;
        case 'emote': p = joueurVue(e[1]); Son.jouer('emote', p ? p.x : undefined, 0.6); break;
        case 'eclair': V.eclair = 1; Son.jouer('tonnerre', undefined, 0.5); break;
        case 'foudre':
          V.eclair = 1.2; V.secoue(16); Son.jouer('foudre', e[1]);
          V.rayons.push({ pts: [e[1] + rnd(-20, 20), -20, e[1] + rnd(-30, 30), e[2] * 0.33, e[1] + rnd(-30, 30), e[2] * 0.66, e[1], e[2]], type: 4, col: '#fff', life: 0, max: 14 });
          etincelles(e[1], e[2], 20, '#e0e7ff', 500); poussiere(e[1], e[2], 12);
          break;
        case 'klaxon': if (!V.replay) { Son.jouer('klaxon'); V.annonces.push({ t: '⚠ PORTIQUE ! SAUTE !', life: 0, max: 80, col: '#ffd166' }); } break;
        case 'pilon': Son.jouer('pilon', e[1]); V.secoue(7); poussiere(e[1], e[2], 10); break;
      }
    }
    function an(slot) {
      var a = V.anim[slot];
      if (!a) a = V.anim[slot] = { phase: 0, flash: 0, recul: 0, choc: 0, trace: [], cligne: rnd(60, 200), squash: 0, solAvant: true, lisse: null, fantomes: [], traineeT: 0 };
      return a;
    }

    /* ---------- pantin (ragdoll) en Verlet ---------- */
    var OS = [[0, 1, 10], [1, 2, 20], [1, 3, 12], [3, 4, 12], [1, 5, 12], [5, 6, 12], [2, 7, 14], [7, 8, 14], [2, 9, 14], [9, 10, 14], [0, 2, 30]];
    function creeRagdoll(p, vx, vy, col, cause) {
      var j = pose(p, an(p.slot), 0);
      var pts = [j.tete, j.cou, j.hanche, j.coudeA, j.mainA, j.coudeB, j.mainB, j.genouA, j.piedA, j.genouB, j.piedB].map(function (q, i) {
        var dvx = vx / 60 * (1 + (i === 0 ? 0.4 : 0)) + rnd(-1.5, 1.5), dvy = vy / 60 + rnd(-1.5, 1.5) - (i < 2 ? 2 : 0);
        return { x: q[0], y: q[1], px: q[0] - dvx, py: q[1] - dvy };
      });
      return { pts: pts, col: col, life: 0, max: 260, cause: cause, slot: p.slot, info: V.infos[p.slot] };
    }
    function pasRagdoll(r, dt, vue) {
      r.life++;
      var g = 2300 * (V.A.grav || 1) * dt * dt;
      r.pts.forEach(function (q) {
        var vx = (q.x - q.px) * 0.995, vy = (q.y - q.py) * 0.995;
        q.px = q.x; q.py = q.y;
        q.x += vx; q.y += vy + g;
      });
      for (var it = 0; it < 4; it++) {
        OS.forEach(function (o) {
          var a = r.pts[o[0]], b = r.pts[o[1]], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.01, f = (d - o[2]) / d * 0.5;
          if (o[0] === 0 && o[1] === 2 && d > o[2] * 0.8) return;
          a.x += dx * f; a.y += dy * f; b.x -= dx * f; b.y -= dy * f;
        });
        r.pts.forEach(function (q, i) {
          var rad = i === 0 ? 8 : 2;
          if (vue && vue.sol) for (var k = 0; k < vue.sol.length; k++) {
            var s = vue.sol[k];
            if (q.x > s.x && q.x < s.x + s.w && q.y + rad > s.y && q.y + rad < s.y + Math.min(s.h, 24) && q.py + rad <= s.y + 6) {
              q.y = s.y - rad; var fr = q.x - q.px; q.px = q.x - fr * 0.7; q.py = q.y + (q.y - q.py) * 0.3; q.x += (s.dx || 0) + (s.tapis || 0) * dt;
            } else if (!s.u && q.x > s.x && q.x < s.x + s.w && q.y > s.y && q.y < s.y + s.h) {
              var dl = q.x - s.x, dr = s.x + s.w - q.x, db = s.y + s.h - q.y;
              if (db < dl && db < dr) q.y = s.y + s.h + 1; else if (dl < dr) q.x = s.x - 1; else q.x = s.x + s.w + 1;
            }
          }
        });
      }
    }
    function dessineRagdoll(r) {
      var a = 1 - Math.max(0, (r.life - r.max + 40) / 40);
      if (a <= 0) return;
      var P = r.pts;
      ctx.save(); ctx.globalAlpha = a; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      var col = r.cause === 2 ? '#3b1d12' : r.col;
      [[NOIR, 8], [col, 5]].forEach(function (st) {
        ctx.strokeStyle = st[0]; ctx.lineWidth = st[1];
        ctx.beginPath();
        ctx.moveTo(P[1].x, P[1].y); ctx.lineTo(P[2].x, P[2].y);
        ctx.moveTo(P[1].x, P[1].y); ctx.lineTo(P[3].x, P[3].y); ctx.lineTo(P[4].x, P[4].y);
        ctx.moveTo(P[1].x, P[1].y); ctx.lineTo(P[5].x, P[5].y); ctx.lineTo(P[6].x, P[6].y);
        ctx.moveTo(P[2].x, P[2].y); ctx.lineTo(P[7].x, P[7].y); ctx.lineTo(P[8].x, P[8].y);
        ctx.moveTo(P[2].x, P[2].y); ctx.lineTo(P[9].x, P[9].y); ctx.lineTo(P[10].x, P[10].y);
        ctx.stroke();
      });
      ctx.fillStyle = col; ctx.strokeStyle = NOIR; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(P[0].x, P[0].y, 9, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = NOIR; ctx.lineWidth = 1.8;
      [-3.5, 3.5].forEach(function (o) { var ex = P[0].x + o, ey = P[0].y - 1; ctx.beginPath(); ctx.moveTo(ex - 2, ey - 2); ctx.lineTo(ex + 2, ey + 2); ctx.moveTo(ex + 2, ey - 2); ctx.lineTo(ex - 2, ey + 2); ctx.stroke(); });
      if (r.info && r.info.h) dessineChapeau(ctx, r.info.h, P[0].x, P[0].y, 1, col);
      ctx.restore();
    }

    /* ---------- pose d'un bonhomme (lissée) ---------- */
    var JOINTS = ['tete', 'cou', 'hanche', 'ep', 'coudeA', 'mainA', 'coudeB', 'mainB', 'genouA', 'piedA', 'genouB', 'piedB'];
    function pose(p, a, dt) {
      var f = p.face, sp = Math.abs(p.vx), x = p.x, y = p.y, sl = +p.slot || 3;
      if (p.sol && sp > 30) a.phase += sp * dt * 0.05;
      var lean = p.sol ? clamp(p.vx / 340, -1, 1) * 5 : clamp(p.vx / 450, -1, 1) * 4;
      if (p.dashT > 0) lean = clamp(p.vx / 300, -1, 1) * 10;
      var bob = p.sol && sp > 40 ? Math.abs(Math.sin(a.phase)) * 2.5 : Math.sin(V.t * 2.2 + sl) * 0.7;
      if (p.emote === 1) bob += Math.abs(Math.sin(V.t * 18)) * 3;
      var sq = a.squash || 0;
      var hanche = [x + lean * 0.3, y - 27 + bob * 0.5 + sq * 6];
      var cou = [x + lean, y - 47 + bob + sq * 8];
      if (p.garde) { cou[0] -= f * 2; cou[1] += 3; hanche[1] += 2; }
      if (a.choc > 0) { cou[0] -= f * a.choc * 6; }
      var tete = [cou[0] + lean * 0.25 + f * 0.8, cou[1] - 10];
      var pieds = [], i;
      for (i = 0; i < 2; i++) {
        var fx, fy;
        if (p.plonge) { fx = x + (i ? 3 : -3); fy = y + 2; }
        else if (p.sol) {
          if (sp > 30) { var ph = a.phase + i * Math.PI, sg = p.vx > 0 ? 1 : -1; fx = x + sg * Math.sin(ph) * 13; fy = y - Math.max(0, -Math.cos(ph)) * 9; }
          else if (p.garde) { fx = x + (i ? 9 : -7) * f; fy = y; }
          else { fx = x + (i ? 6 : -6); fy = y; }
        } else if (p.glisse) { fx = x + p.mur * 9; fy = y - (i ? 4 : 16); }
        else if (p.vy < 0) { fx = x + (i ? 9 : -5) * f - p.vx * 0.012; fy = y - (i ? 6 : 13); }
        else { fx = x + (i ? 7 : -7) * f * 0.8 - p.vx * 0.01; fy = y - (i ? 1 : 5); }
        pieds.push(ik(hanche[0], hanche[1], fx, fy, 14, 14, -f));
      }
      var ep = [cou[0], cou[1] + 3], mains = [], ca = Math.cos(p.aim), sa = Math.sin(p.aim), lame = null;
      var rec = a.recul || 0, arme = p.w;
      if (p.tient) { mains.push([ep[0] - 7, ep[1] - 22], [ep[0] + 7, ep[1] - 22]); }
      else if (p.garde) { mains.push([ep[0] + f * 12, ep[1] + 1], [ep[0] + f * 10, ep[1] + 9]); }
      else if (p.plonge) { mains.push([ep[0] - 10, ep[1] - 16], [ep[0] + 10, ep[1] - 16]); }
      else if (arme && !M.ARMES[arme].melee) {
        var dist = arme === 'grenades' || arme === 'collante' || arme === 'mines' || arme === 'banane' || arme === 'trounoir' ? 16 : 19;
        mains.push([ep[0] + ca * (dist - rec), ep[1] + sa * (dist - rec)]);
        mains.push([ep[0] + ca * (dist - 8 - rec) - sa * 3 * f, ep[1] + sa * (dist - 8 - rec) + 3]);
      } else if (arme === 'katana') {
        var s = p.swing, ang;
        if (s > 0) { var pr = 1 - s / 16; ang = p.aim - f * 1.7 + f * 3.1 * Math.min(1, pr * 1.3); }
        else ang = p.aim - f * 0.9;
        mains.push([ep[0] + Math.cos(ang) * 17, ep[1] + Math.sin(ang) * 17]);
        mains.push([ep[0] + Math.cos(ang) * 12, ep[1] + Math.sin(ang) * 12 + 2]);
        lame = ang;
      } else if (arme === 'marteau') {
        var s2 = p.swing, ang2;
        if (s2 > 14) ang2 = p.aim - f * 2.5 * (1 - (s2 - 14) / 16);
        else if (s2 > 8) ang2 = p.aim - f * 2.5 + f * 3.1 * (1 - (s2 - 8) / 6);
        else if (s2 > 0) ang2 = p.aim + f * 0.6 * (s2 / 8);
        else ang2 = p.aim - f * 1.1;
        mains.push([ep[0] + Math.cos(ang2) * 18, ep[1] + Math.sin(ang2) * 18]);
        mains.push([ep[0] + Math.cos(ang2) * 11, ep[1] + Math.sin(ang2) * 11]);
        lame = ang2;
      } else if (arme === 'tronconneuse') {
        var tr = Math.sin(V.t * 50) * (p.scie ? 1.5 : 0);
        mains.push([ep[0] + ca * 16, ep[1] + sa * 16 + tr], [ep[0] + ca * 10, ep[1] + sa * 10 + 5]);
        lame = p.aim;
      } else if (p.frappe > 0) {
        var pg = (16 - p.frappe) / 16, ext = pg < 0.3 ? pg / 0.3 : 1 - (pg - 0.3) / 0.7;
        var poing = [ep[0] + ca * (6 + 20 * ext), ep[1] + sa * (6 + 20 * ext)];
        var gardeM = [ep[0] + ca * 8 + f * 2, ep[1] + sa * 8 + 8];
        if (p.bras) mains.push(poing, gardeM); else mains.push(gardeM, poing);
      } else if (p.emote >= 0 && p.sol) {
        var em = p.emote, wv = Math.sin(V.t * 12) * 6;
        if (em === 0) mains.push([ep[0] + f * 8 + wv, ep[1] - 20], [ep[0] - f * 3, ep[1] + 20]);
        else if (em === 3) mains.push([ep[0] - 15, ep[1] - 4 - Math.abs(wv)], [ep[0] + 15, ep[1] - 4 - Math.abs(wv)]);
        else if (em === 4) mains.push([tete[0] - 9, tete[1] - 6], [tete[0] + 9, tete[1] - 6]);
        else if (em === 5) mains.push([ep[0] - 10 + wv * 0.5, ep[1] - 22], [ep[0] + 10 - wv * 0.5, ep[1] - 22]);
        else if (em === 2) mains.push([ep[0] + f * 8, ep[1] + 8], [ep[0] + f * 10, ep[1] + 4]);
        else mains.push([ep[0] + 6, ep[1] + 14 + wv * 0.4], [ep[0] - 6, ep[1] + 14 - wv * 0.4]);
      } else if (!p.sol) {
        var fl = Math.sin(V.t * 14 + sl) * 4;
        mains.push([ep[0] - 14 * f, ep[1] - 8 + fl], [ep[0] + 13 * f, ep[1] - 12 - fl]);
      } else {
        var bal = sp > 30 ? Math.sin(a.phase) * 9 * (p.vx > 0 ? 1 : -1) : 0;
        mains.push([ep[0] + bal + 3 * f, ep[1] + 20], [ep[0] - bal - 2 * f, ep[1] + 20]);
      }
      var bras = mains.map(function (m) { return ik(ep[0], ep[1], m[0], m[1], 12, 12, f); });
      var j = { tete: tete, cou: cou, hanche: hanche, ep: ep, coudeA: [bras[0][0], bras[0][1]], mainA: [bras[0][2], bras[0][3]], coudeB: [bras[1][0], bras[1][1]], mainB: [bras[1][2], bras[1][3]],
        genouA: [pieds[0][0], pieds[0][1]], piedA: [pieds[0][2], pieds[0][3]], genouB: [pieds[1][0], pieds[1][1]], piedB: [pieds[1][2], pieds[1][3]], lame: lame };
      // lissage des articulations (relatif aux pieds) : mouvements plus souples
      if (dt > 0) {
        var vif = p.frappe > 0 || p.swing > 0 || p.dashT > 0;
        var kc = 1 - Math.exp(-dt * 30), km = vif ? 1 - Math.exp(-dt * 90) : kc;
        if (!a.lisse || Math.abs((a.lx || 0) - x) > 120 || Math.abs((a.ly || 0) - y) > 120) { a.lisse = {}; JOINTS.forEach(function (n) { a.lisse[n] = [j[n][0] - x, j[n][1] - y]; }); }
        else JOINTS.forEach(function (n) {
          var k = n.indexOf('main') === 0 || n.indexOf('coude') === 0 ? km : kc, l = a.lisse[n];
          l[0] += (j[n][0] - x - l[0]) * k; l[1] += (j[n][1] - y - l[1]) * k;
          j[n] = [l[0] + x, l[1] + y];
        });
        a.lx = x; a.ly = y;
      }
      return j;
    }

    /* ---------- armes ---------- */
    function dessineArme(g, k, gauche) {
      g.save();
      if (gauche) g.scale(1, -1);
      g.lineCap = 'round'; g.lineJoin = 'round';
      switch (k) {
        case 'pistolet': g.fillStyle = '#c9cbd6'; g.fillRect(-2, -4, 18, 6); g.fillStyle = '#4a4e5e'; g.fillRect(-2, 0, 6, 9); g.fillStyle = '#fff'; g.fillRect(12, -4, 4, 2); break;
        case 'sulfateuse': g.fillStyle = '#3d4b5e'; g.fillRect(-6, -5, 30, 8); g.fillStyle = '#9fb3c8'; g.fillRect(22, -3, 10, 3); g.fillStyle = '#ffb347'; g.beginPath(); g.arc(6, 6, 6, 0, TAU); g.fill(); g.fillStyle = '#2b3442'; g.fillRect(-10, -3, 6, 10); break;
        case 'petoire': g.fillStyle = '#7a4a2a'; g.fillRect(-12, -3, 14, 8); g.fillStyle = '#56596a'; g.fillRect(0, -5, 28, 4); g.fillRect(0, -1, 28, 4); break;
        case 'sniper': g.fillStyle = '#2f3e33'; g.fillRect(-12, -3, 22, 7); g.fillStyle = '#8a9a8f'; g.fillRect(8, -2, 34, 3); g.fillStyle = '#111'; g.fillRect(0, -9, 14, 5); g.fillStyle = '#7df9ff'; g.fillRect(12, -8, 2, 3); break;
        case 'bazooka': g.fillStyle = '#4f7a3a'; g.fillRect(-14, -7, 40, 12); g.fillStyle = '#2b3d22'; g.fillRect(22, -8, 6, 14); g.fillStyle = '#ff4d6d'; g.fillRect(-16, -5, 3, 8); break;
        case 'grenades': g.fillStyle = '#3f6b3a'; g.beginPath(); g.arc(4, 0, 6, 0, TAU); g.fill(); g.fillStyle = '#c9cbd6'; g.fillRect(2, -9, 4, 4); break;
        case 'collante': g.fillStyle = '#ff5fd2'; g.beginPath(); g.arc(4, 0, 6.5, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.arc(2, -2, 2, 0, TAU); g.fill(); break;
        case 'mines': g.fillStyle = '#4a4e5e'; g.beginPath(); g.ellipse(4, 0, 9, 4, 0, 0, TAU); g.fill(); g.fillStyle = '#ff4d6d'; g.fillRect(3, -5, 3, 2); break;
        case 'laser': g.fillStyle = '#e8f6ff'; g.fillRect(-4, -5, 24, 9); g.fillStyle = '#7df9ff'; g.fillRect(18, -3, 8, 5); g.fillStyle = '#4a4e8e'; g.fillRect(-2, 2, 6, 8); g.shadowColor = '#7df9ff'; g.shadowBlur = 10; g.fillRect(22, -2, 4, 3); break;
        case 'katana': g.strokeStyle = '#3a2a4a'; g.lineWidth = 4; g.beginPath(); g.moveTo(-6, 0); g.lineTo(6, 0); g.stroke(); g.fillStyle = '#ffd23f'; g.fillRect(5, -5, 3, 10); g.strokeStyle = '#eef3ff'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(8, 0); g.quadraticCurveTo(30, -2, 50, -6); g.stroke(); break;
        case 'marteau': g.strokeStyle = '#8b5a2b'; g.lineWidth = 4; g.beginPath(); g.moveTo(-6, 0); g.lineTo(32, 0); g.stroke(); g.fillStyle = '#5b6478'; g.fillRect(28, -12, 16, 24); g.fillStyle = '#8a94b0'; g.fillRect(28, -12, 16, 5); break;
        case 'boomerang': g.strokeStyle = '#ff8c42'; g.lineWidth = 5; g.beginPath(); g.moveTo(-2, -10); g.lineTo(8, 0); g.lineTo(-2, 10); g.stroke(); break;
        case 'grappin': g.fillStyle = '#5b6478'; g.fillRect(-4, -4, 20, 8); g.fillStyle = '#4a4e5e'; g.fillRect(-2, 2, 6, 8); g.strokeStyle = '#ffd23f'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(16, 0); g.lineTo(24, 0); g.moveTo(24, 0); g.lineTo(20, -5); g.moveTo(24, 0); g.lineTo(20, 5); g.stroke(); break;
        case 'gel': g.fillStyle = '#d8f4ff'; g.fillRect(-4, -5, 22, 9); g.fillStyle = '#4cc9f0'; g.beginPath(); g.arc(22, -1, 5, 0, TAU); g.fill(); g.fillStyle = '#3a6ea5'; g.fillRect(-2, 2, 6, 8); g.fillStyle = '#fff'; g.fillRect(4, -3, 8, 2); break;
        case 'tronconneuse':
          g.fillStyle = '#ff8c42'; g.fillRect(-10, -7, 16, 13); g.fillStyle = '#2b2b33'; g.fillRect(-12, -9, 6, 4);
          g.fillStyle = '#c9cbd6'; g.fillRect(6, -4, 34, 7);
          g.fillStyle = '#4a4e5e'; for (var tz = 0; tz < 8; tz++) { var o = ((V.t * 200) % 5); g.fillRect(6 + tz * 4.4 + o * 0.8, -6, 2, 2); g.fillRect(6 + tz * 4.4 - o * 0.8 + 1, 3, 2, 2); }
          break;
        case 'trounoir': g.fillStyle = '#120420'; g.strokeStyle = '#c77dff'; g.lineWidth = 2; g.beginPath(); g.arc(6, 0, 7, 0, TAU); g.fill(); g.stroke(); break;
        case 'minigun': g.fillStyle = '#3d4b5e'; g.fillRect(-10, -7, 18, 14); g.fillStyle = '#8a94b0'; for (var bi = 0; bi < 3; bi++) g.fillRect(8, -6 + bi * 4 + Math.sin(V.t * 30 + bi) * 0.8, 26, 2.5); g.fillStyle = '#ffd23f'; g.fillRect(-12, 4, 8, 5); break;
        case 'lasso': g.strokeStyle = '#c58a4a'; g.lineWidth = 2.5; g.beginPath(); g.ellipse(6, 0, 8, 6, 0, 0, TAU); g.stroke(); g.beginPath(); g.ellipse(6, 0, 5, 3, 0, 0, TAU); g.stroke(); break;
        case 'banane': g.fillStyle = '#ffe066'; g.strokeStyle = '#8a6d1e'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-2, -6); g.quadraticCurveTo(14, -4, 14, 8); g.quadraticCurveTo(8, 0, -2, 0); g.closePath(); g.fill(); g.stroke(); break;
        case 'teleporteur': g.fillStyle = '#2b2b45'; g.fillRect(-4, -5, 16, 10); g.fillStyle = '#c77dff'; g.beginPath(); g.arc(16, 0, 5 + Math.sin(V.t * 8), 0, TAU); g.fill(); g.fillStyle = '#e0aaff'; g.fillRect(-1, -2, 6, 3); break;
        case 'jetpack': g.fillStyle = '#9aa3b8'; g.fillRect(-9, -12, 8, 22); g.fillRect(1, -12, 8, 22); g.fillStyle = '#ff8c42'; g.beginPath(); g.moveTo(-8, 10); g.lineTo(-5, 18); g.lineTo(-2, 10); g.moveTo(2, 10); g.lineTo(5, 18); g.lineTo(8, 10); g.fill(); break;
        case 'bouclier': g.strokeStyle = '#7df9ff'; g.lineWidth = 3; g.fillStyle = 'rgba(125,249,255,.3)'; g.beginPath(); g.arc(0, 0, 12, 0, TAU); g.fill(); g.stroke(); break;
        case 'soin': g.fillStyle = '#fff'; g.fillRect(-11, -11, 22, 22); g.fillStyle = '#ff4d6d'; g.fillRect(-3, -8, 6, 16); g.fillRect(-8, -3, 16, 6); break;
        case 'potion': g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(0, 2, 10, 0, TAU); g.fill(); g.fillStyle = '#c77dff'; g.beginPath(); g.arc(0, 4, 7, 0, TAU); g.fill(); g.fillStyle = '#c58a4a'; g.fillRect(-3, -12, 6, 6); g.fillStyle = '#fff'; g.fillRect(-4, 0, 3, 3); break;
      }
      g.restore();
    }
    V.dessineArme = dessineArme;

    function dessineChapeau(g, h, tx, ty, f, col) {
      g.save(); g.translate(tx, ty); g.scale(f, 1); g.lineJoin = 'round';
      g.strokeStyle = NOIR; g.lineWidth = 2;
      switch (M.CHAPEAUX[h]) {
        case 'couronne': g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(-8, -6); g.lineTo(-8, -15); g.lineTo(-4, -10); g.lineTo(0, -17); g.lineTo(4, -10); g.lineTo(8, -15); g.lineTo(8, -6); g.closePath(); g.fill(); g.stroke(); break;
        case 'casquette': g.fillStyle = col; g.beginPath(); g.arc(0, -5, 9, Math.PI, 0); g.fill(); g.stroke(); g.fillStyle = '#222'; g.fillRect(4, -7, 10, 3); break;
        case 'bandeau': g.fillStyle = '#ff4d6d'; g.fillRect(-9, -6, 18, 4); g.beginPath(); g.moveTo(-8, -5); g.lineTo(-17, -1 + Math.sin(V.t * 12) * 3); g.lineTo(-16, -8 + Math.sin(V.t * 12 + 1) * 3); g.fill(); break;
        case 'cornes': g.fillStyle = '#fff1d6'; g.beginPath(); g.moveTo(-6, -6); g.quadraticCurveTo(-12, -12, -9, -19); g.lineTo(-3, -8); g.fill(); g.stroke(); g.beginPath(); g.moveTo(6, -6); g.quadraticCurveTo(12, -12, 9, -19); g.lineTo(3, -8); g.fill(); g.stroke(); break;
        case 'aureole': g.strokeStyle = '#ffe680'; g.lineWidth = 2.5; g.shadowColor = '#ffe680'; g.shadowBlur = 8; g.beginPath(); g.ellipse(0, -16 + Math.sin(V.t * 3) * 1.5, 8, 3, 0, 0, TAU); g.stroke(); break;
        case 'haut': g.fillStyle = '#1b1b24'; g.fillRect(-11, -9, 22, 3); g.fillRect(-7, -24, 14, 16); g.fillStyle = '#ff4d6d'; g.fillRect(-7, -12, 14, 3); break;
        case 'antenne': g.strokeStyle = '#ddd'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, -8); g.lineTo(3, -20); g.stroke(); g.fillStyle = '#ff4d6d'; g.beginPath(); g.arc(3, -21, 3, 0, TAU); g.fill(); break;
        case 'crete': g.fillStyle = '#ff2bd6'; for (var i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(i * 5 - 3, -7); g.lineTo(i * 5, -20 + Math.abs(i) * 3); g.lineTo(i * 5 + 3, -7); g.fill(); } break;
        case 'chef': g.fillStyle = '#fff'; g.fillRect(-8, -12, 16, 6); g.beginPath(); g.arc(-4, -14, 5, 0, TAU); g.arc(4, -14, 5, 0, TAU); g.arc(0, -18, 5, 0, TAU); g.fill(); break;
        case 'pirate': g.fillStyle = '#1b1b24'; g.beginPath(); g.moveTo(-14, -6); g.quadraticCurveTo(0, -24, 14, -6); g.quadraticCurveTo(0, -11, -14, -6); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, -12, 2.5, 0, TAU); g.fill(); g.fillStyle = '#ffd23f'; g.fillRect(-12, -7, 24, 1.5); break;
        case 'sorcier': g.fillStyle = '#5a2ea6'; g.beginPath(); g.moveTo(-12, -6); g.lineTo(12, -6); g.lineTo(4, -20); g.lineTo(-4, -30); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#ffd23f'; g.font = '900 8px sans-serif'; g.fillText('★', -3, -12); break;
        case 'cowboy': g.fillStyle = '#8b5a2b'; g.beginPath(); g.ellipse(0, -7, 15, 3.5, 0, 0, TAU); g.fill(); g.stroke(); g.fillRect(-7, -17, 14, 10); g.strokeRect(-7, -17, 14, 10); g.fillStyle = '#3a2a1a'; g.fillRect(-7, -10, 14, 2); break;
        case 'chat': g.fillStyle = col; g.beginPath(); g.moveTo(-9, -4); g.lineTo(-7, -17); g.lineTo(-2, -8); g.fill(); g.stroke(); g.beginPath(); g.moveTo(9, -4); g.lineTo(7, -17); g.lineTo(2, -8); g.fill(); g.stroke(); g.fillStyle = '#ffb3c6'; g.beginPath(); g.moveTo(-7, -7); g.lineTo(-6.5, -13); g.lineTo(-4, -8); g.fill(); g.beginPath(); g.moveTo(7, -7); g.lineTo(6.5, -13); g.lineTo(4, -8); g.fill(); break;
        case 'helice': g.fillStyle = '#3a86ff'; g.beginPath(); g.arc(0, -5, 9, Math.PI, 0); g.fill(); g.stroke(); g.fillStyle = '#ffd23f'; g.fillRect(-1, -17, 2, 5); var pa = V.t * 25; g.fillStyle = '#ff4d6d'; g.beginPath(); g.ellipse(0, -17, Math.abs(Math.cos(pa)) * 11 + 1, 2, 0, 0, TAU); g.fill(); break;
        case 'bonnet': g.fillStyle = '#ff4d6d'; g.beginPath(); g.arc(0, -5, 9.5, Math.PI, 0); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.fillRect(-10, -6, 20, 4); g.beginPath(); g.arc(0, -16, 4, 0, TAU); g.fill(); g.stroke(); break;
        case 'fleur': g.translate(6, -7); for (var pt = 0; pt < 5; pt++) { g.fillStyle = '#ff8fab'; g.beginPath(); g.arc(Math.cos(pt * 1.256) * 4, Math.sin(pt * 1.256) * 4, 3, 0, TAU); g.fill(); } g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(0, 0, 2.5, 0, TAU); g.fill(); break;
        case 'casque': g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(0, -5, 10, Math.PI, 0); g.fill(); g.stroke(); g.fillRect(-13, -6, 26, 3); g.strokeRect(-13, -6, 26, 3); g.fillStyle = '#e6b800'; g.fillRect(-1.5, -14, 3, 8); break;
      }
      g.restore();
    }
    V.dessineChapeau = dessineChapeau;

    function dessineVisage(g, vis, tx, ty, f, aim, ferme, stun) {
      var ex = Math.cos(aim) * 2.2, ey = Math.sin(aim) * 1.8, o, cx, cy;
      var nomV = M.VISAGES[vis] || 'normal';
      if (stun && nomV !== 'lunettes' && nomV !== 'masque') nomV = 'sonne';
      g.save();
      switch (nomV) {
        case 'cyclope':
          cx = tx + f * 1.6; cy = ty - 1;
          if (ferme) { g.strokeStyle = NOIR; g.lineWidth = 1.8; g.beginPath(); g.moveTo(cx - 4, cy); g.lineTo(cx + 4, cy); g.stroke(); }
          else { g.fillStyle = '#fff'; g.beginPath(); g.arc(cx, cy, 4.6, 0, TAU); g.fill(); g.fillStyle = NOIR; g.beginPath(); g.arc(cx + ex, cy + ey, 2.2, 0, TAU); g.fill(); }
          break;
        case 'lunettes':
          g.fillStyle = NOIR; g.fillRect(tx - 8 + f * 1.4, ty - 4, 16, 5); g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(tx - 6 + f * 1.4, ty - 3, 3, 1.5); g.fillRect(tx + 2 + f * 1.4, ty - 3, 3, 1.5); break;
        case 'masque':
          g.fillStyle = '#1b1b24'; rectArrondi(g, tx - 9 + f * 1.4, ty - 5, 18, 7, 3); g.fill();
          for (o = -1; o <= 1; o += 2) { g.fillStyle = '#fff'; g.beginPath(); g.arc(tx + o * 3.6 + f * 1.4 + ex * 0.4, ty - 1.5, 1.6, 0, TAU); g.fill(); }
          break;
        case 'sommeil':
          g.strokeStyle = NOIR; g.lineWidth = 1.6;
          for (o = -1; o <= 1; o += 2) { g.beginPath(); g.arc(tx + o * 3.6 + f * 1.4, ty - 1.5, 2, 0.2, Math.PI - 0.2); g.stroke(); }
          if ((V.t * 1.2 | 0) % 2) { g.fillStyle = '#fff'; g.font = '900 8px sans-serif'; g.fillText('z', tx + f * 10, ty - 10); }
          break;
        case 'etoiles':
          for (o = -1; o <= 1; o += 2) etoile(g, tx + o * 3.8 + f * 1.4, ty - 1, 3.2, '#ffd23f');
          break;
        case 'sonne':
          g.strokeStyle = NOIR; g.lineWidth = 1.5;
          for (o = -1; o <= 1; o += 2) { cx = tx + o * 3.6 + f * 1.4; cy = ty - 1; g.beginPath(); g.moveTo(cx - 2, cy - 2); g.lineTo(cx + 2, cy + 2); g.moveTo(cx + 2, cy - 2); g.lineTo(cx - 2, cy + 2); g.stroke(); }
          break;
        default:
          for (o = -1; o <= 1; o += 2) {
            cx = tx + o * 3.6 + f * 1.4; cy = ty - 1;
            if (ferme) { g.strokeStyle = NOIR; g.lineWidth = 1.6; g.beginPath(); g.moveTo(cx - 2, cy + ey); g.lineTo(cx + 2, cy + ey); g.stroke(); continue; }
            var r = nomV === 'kawaii' ? 3.4 : 2.9;
            g.fillStyle = '#fff'; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill();
            g.fillStyle = NOIR; g.beginPath(); g.arc(cx + ex * 0.6, cy + ey * 0.6, nomV === 'kawaii' ? 2.2 : 1.5, 0, TAU); g.fill();
            if (nomV === 'kawaii') { g.fillStyle = '#fff'; g.beginPath(); g.arc(cx + ex * 0.6 - 0.8, cy + ey * 0.6 - 0.9, 0.8, 0, TAU); g.fill(); }
          }
          if (nomV === 'colere') { g.strokeStyle = NOIR; g.lineWidth = 2; g.beginPath(); g.moveTo(tx - 6.5 + f, ty - 7); g.lineTo(tx - 1.5 + f, ty - 4.5); g.moveTo(tx + 6.5 + f, ty - 7); g.lineTo(tx + 1.5 + f, ty - 4.5); g.stroke(); }
          if (nomV === 'kawaii') { g.fillStyle = 'rgba(255,120,160,.55)'; g.beginPath(); g.arc(tx - 6 + f, ty + 3, 2, 0, TAU); g.arc(tx + 6 + f, ty + 3, 2, 0, TAU); g.fill(); }
      }
      g.restore();
    }
    function etoile(g, x, y, r, col) {
      g.fillStyle = col; g.beginPath();
      for (var i = 0; i < 10; i++) { var a = i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
      g.closePath(); g.fill();
    }
    V.dessineVisage = dessineVisage;

    function traineeParts(p, info, a, dt) {
      var t = M.TRAINEES[info.t || 0];
      if (!t || t === 'aucune') return;
      var v = Math.hypot(p.vx, p.vy);
      if (v < 140) return;
      a.traineeT += dt * Math.min(3, v / 200) * 30;
      while (a.traineeT > 1) {
        a.traineeT--;
        var x = p.x + rnd(-6, 6), y = p.y - rnd(10, 45);
        if (t === 'bulles') part({ k: 'bulle', x: x, y: y, vx: rnd(-20, 20), vy: rnd(-60, -20), life: 0, max: 40, r: rnd(2, 5), col: '#bde0ff', g: 0 });
        else if (t === 'etincelles') part({ k: 'etin', x: x, y: y, vx: rnd(-80, 80), vy: rnd(-80, 40), life: 0, max: 16, col: '#ffe28a', g: 0.3 });
        else if (t === 'arcenciel') part({ k: 'trait', x: p.x, y: p.y - 30 + rnd(-8, 8), vx: 0, vy: 0, life: 0, max: 22, r: 5, col: 'hsl(' + ((V.t * 300) % 360 | 0) + ',90%,65%)', g: 0 });
        else if (t === 'flammes') part({ k: 'feu', x: x, y: p.y - 6, vx: rnd(-30, 30), vy: rnd(-90, -30), life: 0, max: 16, r: rnd(3, 6), g: 0 });
        else if (t === 'etoiles') part({ k: 'etoile', x: x, y: y, vx: rnd(-40, 40), vy: rnd(-40, 40), life: 0, max: 30, r: rnd(3, 5), col: '#ffd23f', g: 0, rot: 0, vr: 0.15 });
        else if (t === 'notes') part({ k: 'note', x: x, y: y, vx: rnd(-30, 30), vy: rnd(-70, -30), life: 0, max: 40, col: couleur(p.slot), g: 0, t: Math.random() < 0.5 ? '♪' : '♫' });
      }
    }

    function dessineBonhomme(p, a, dt, moi) {
      var info = V.infos[p.slot] || { c: p.slot, h: 0, nom: '?', f: 0, t: 0 };
      var col = M.COULEURS[info.c % M.COULEURS.length], f = p.face;
      if (dt > 0) traineeParts(p, info, a, dt);
      // images fantômes de la ruée
      if (dt > 0) {
        if (p.dashT > 0 || (p.projete)) { a.fantomes.push({ x: p.x, y: p.y, j: null, t: 1 }); if (a.fantomes.length > 6) a.fantomes.shift(); }
        a.fantomes.forEach(function (g) { g.t -= dt * 5; });
        a.fantomes = a.fantomes.filter(function (g) { return g.t > 0; });
      }
      var j = pose(p, a, dt);
      a.fantomes.forEach(function (g) {
        ctx.save(); ctx.globalAlpha = g.t * 0.3; ctx.strokeStyle = col; ctx.lineWidth = 5; ctx.lineCap = 'round';
        var dx = g.x - p.x, dy = g.y - p.y;
        ctx.beginPath(); ctx.moveTo(j.cou[0] + dx, j.cou[1] + dy); ctx.lineTo(j.hanche[0] + dx, j.hanche[1] + dy); ctx.lineTo(j.piedA[0] + dx, j.piedA[1] + dy);
        ctx.moveTo(j.hanche[0] + dx, j.hanche[1] + dy); ctx.lineTo(j.piedB[0] + dx, j.piedB[1] + dy); ctx.stroke();
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(j.tete[0] + dx, j.tete[1] + dy, 9, 0, TAU); ctx.fill(); ctx.restore();
      });
      var echelle = p.taille === 1 ? 1.35 : p.taille === 2 ? 0.72 : 1;
      ctx.save();
      if (echelle !== 1) { ctx.translate(p.x, p.y); ctx.scale(echelle, echelle); ctx.translate(-p.x, -p.y); }
      if (p.glissade > 0) { ctx.translate(p.x, p.y - 30); ctx.rotate(V.t * 14 * (p.vx >= 0 ? 1 : -1)); ctx.translate(-p.x, -(p.y - 30)); }
      else if (p.saisiPar >= 0) { ctx.translate(p.x, p.y - 30); ctx.rotate(Math.PI / 2 * f); ctx.translate(-p.x, -(p.y - 30)); }
      var blanc = a.flash > 0;
      var trait = blanc ? '#ffffff' : col;
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      if (p.invu && (V.t * 20 | 0) % 2) ctx.globalAlpha = 0.5;
      if (p.jet > 0) {
        ctx.save(); ctx.translate(j.cou[0] - f * 8, j.cou[1] + 12); dessineArme(ctx, 'jetpack', false);
        if (p.pousse && dt > 0) { for (var fl = 0; fl < 2; fl++) part({ k: 'feu', x: j.cou[0] - f * 8 + rnd(-5, 5), y: j.cou[1] + 30, vx: rnd(-40, 40), vy: rnd(200, 400), life: 0, max: 12, r: rnd(3, 6), g: 0 }); }
        ctx.restore();
      }
      if (p.charge) { ctx.save(); ctx.globalAlpha = 0.5 + Math.sin(V.t * 40) * 0.3; ctx.fillStyle = '#7df9ff'; ctx.beginPath(); ctx.arc(j.mainA[0], j.mainA[1], 10 + Math.random() * 5, 0, TAU); ctx.fill(); ctx.restore(); }
      if (j.lame !== null && p.swing > 0) {
        var lg = p.w === 'katana' ? 52 : 46;
        a.trace.push([j.mainA[0] + Math.cos(j.lame) * lg, j.mainA[1] + Math.sin(j.lame) * lg, j.mainA[0] + Math.cos(j.lame) * 14, j.mainA[1] + Math.sin(j.lame) * 14]);
        if (a.trace.length > 7) a.trace.shift();
      } else if (a.trace.length) a.trace.shift();
      if (a.trace.length > 1) {
        ctx.save(); ctx.fillStyle = p.w === 'katana' ? 'rgba(220,240,255,.45)' : 'rgba(255,255,255,.25)';
        ctx.beginPath(); ctx.moveTo(a.trace[0][0], a.trace[0][1]);
        for (var t = 1; t < a.trace.length; t++) ctx.lineTo(a.trace[t][0], a.trace[t][1]);
        for (t = a.trace.length - 1; t >= 0; t--) ctx.lineTo(a.trace[t][2], a.trace[t][3]);
        ctx.fill(); ctx.restore();
      }
      [[NOIR, 8.5], [trait, 5]].forEach(function (st, n) {
        ctx.strokeStyle = n && !blanc ? fonce(col, 0.82) : st[0]; ctx.lineWidth = st[1];
        ctx.beginPath(); ctx.moveTo(j.ep[0], j.ep[1]); ctx.lineTo(j.coudeB[0], j.coudeB[1]); ctx.lineTo(j.mainB[0], j.mainB[1]); ctx.stroke();
        ctx.strokeStyle = st[0] === NOIR ? NOIR : trait;
        ctx.beginPath();
        ctx.moveTo(j.hanche[0], j.hanche[1]); ctx.lineTo(j.genouA[0], j.genouA[1]); ctx.lineTo(j.piedA[0], j.piedA[1]);
        ctx.moveTo(j.hanche[0], j.hanche[1]); ctx.lineTo(j.genouB[0], j.genouB[1]); ctx.lineTo(j.piedB[0], j.piedB[1]);
        ctx.moveTo(j.cou[0], j.cou[1]); ctx.lineTo(j.hanche[0], j.hanche[1]);
        ctx.stroke();
      });
      ctx.fillStyle = trait; ctx.strokeStyle = NOIR; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(j.tete[0], j.tete[1], 9.5, 0, TAU); ctx.fill(); ctx.stroke();
      if (dt > 0) { a.cligne -= 1; if (a.cligne < -6) a.cligne = rnd(90, 260); }
      dessineVisage(ctx, info.f || 0, j.tete[0], j.tete[1], f, p.aim, a.cligne < 0, p.stun > 12 || p.glissade > 0);
      if (info.h) dessineChapeau(ctx, info.h, j.tete[0], j.tete[1], f, col);
      if (p.w) {
        var ang = j.lame !== null ? j.lame : p.aim;
        ctx.save(); ctx.translate(j.mainA[0], j.mainA[1]); ctx.rotate(ang);
        dessineArme(ctx, p.w, Math.cos(ang) < 0 && (j.lame === null || p.w === 'tronconneuse'));
        ctx.restore();
      }
      [[NOIR, 8.5], [trait, 5]].forEach(function (st) {
        ctx.strokeStyle = st[0]; ctx.lineWidth = st[1];
        ctx.beginPath(); ctx.moveTo(j.ep[0], j.ep[1]); ctx.lineTo(j.coudeA[0], j.coudeA[1]); ctx.lineTo(j.mainA[0], j.mainA[1]); ctx.stroke();
      });
      ctx.globalAlpha = 1;
      if (p.garde) {
        ctx.strokeStyle = 'rgba(189,247,255,' + (0.4 + p.endu / 200) + ')'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(p.x, p.y - 32, 34, f > 0 ? -1.1 : Math.PI - 1.1 + 0.2, f > 0 ? 1.1 : Math.PI + 1.1 - 0.2); ctx.stroke();
      }
      if (p.gel > 0) {
        ctx.fillStyle = 'rgba(190,235,255,.55)'; ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 2;
        rectArrondi(ctx, p.x - 20, p.y - 72, 40, 74, 6); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.moveTo(p.x - 12, p.y - 64); ctx.lineTo(p.x - 4, p.y - 50); ctx.moveTo(p.x + 8, p.y - 30); ctx.lineTo(p.x + 14, p.y - 16); ctx.stroke();
      }
      ctx.restore();
      if (p.bou > 0) {
        ctx.save(); ctx.strokeStyle = 'rgba(125,249,255,.85)'; ctx.fillStyle = 'rgba(125,249,255,.12)'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(p.x, p.y - 30 * echelle, 40 * echelle + Math.sin(V.t * 6) * 2, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore();
      }
      if (p.stun > 14 && !p.glissade && p.saisiPar < 0) for (var e = 0; e < 3; e++) { var aa = V.t * 6 + e * 2.1; etoile(ctx, j.tete[0] + Math.cos(aa) * 12, j.tete[1] - 14 + Math.sin(aa) * 3, 3, '#ffd23f'); }
      if (V.hud) {
        var ny = p.y - (58 * echelle) - (info.h ? 30 : 20) - 6;
        var eq = V.equipes && V.equipes[p.slot] !== undefined ? V.equipes[p.slot] : -1;
        ctx.font = '800 13px ' + POLICE; ctx.textAlign = 'center';
        ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(8,5,14,.85)'; ctx.strokeText(info.nom, p.x, ny);
        ctx.fillStyle = moi ? '#fff' : col; ctx.fillText(info.nom, p.x, ny);
        if (eq >= 0) { ctx.fillStyle = AL.COUL_EQ[eq]; ctx.fillRect(p.x - 14, ny + 2, 28, 2.5); }
        if (moi || eq >= 0) { ctx.fillStyle = moi ? '#fff' : AL.COUL_EQ[eq]; ctx.beginPath(); ctx.moveTo(p.x - 5, ny - 18); ctx.lineTo(p.x + 5, ny - 18); ctx.lineTo(p.x, ny - 12); ctx.fill(); }
        var hp = clamp(p.hp, 0, 130);
        ctx.fillStyle = 'rgba(8,5,14,.75)'; ctx.fillRect(p.x - 17, ny + 5, 34, 5);
        ctx.fillStyle = hp > 50 ? '#7bf1a8' : hp > 25 ? '#ffd23f' : '#ff4d6d'; ctx.fillRect(p.x - 16, ny + 6, 32 * Math.min(100, hp) / 100, 3);
        if (hp > 100) { ctx.fillStyle = '#c77dff'; ctx.fillRect(p.x - 16, ny + 6, 32 * (hp - 100) / 100, 3); }
        var yb = ny + 11;
        if (p.endu < 99 && p.endu >= 0) { ctx.fillStyle = 'rgba(189,247,255,.85)'; ctx.fillRect(p.x - 16, yb, 32 * p.endu / 100, 2); yb += 3; }
        if (p.jet > 0) { ctx.fillStyle = '#ff8c42'; ctx.fillRect(p.x - 16, yb, 32 * Math.min(1, p.jet / 300), 2); yb += 3; }
        if (p.w && p.am > 0) { ctx.font = '800 11px ' + POLICE; ctx.fillStyle = '#ffe28a'; ctx.fillText(p.am, p.x + 26, ny + 10); }
        if (p.emote >= 0 && M.EMOTES[p.emote]) {
          var tx = M.EMOTES[p.emote]; ctx.font = '800 14px ' + POLICE; var tw = ctx.measureText(tx).width + 16, by = ny - 40;
          ctx.fillStyle = 'rgba(255,255,255,.95)'; rectArrondi(ctx, p.x - tw / 2, by - 14, tw, 24, 12); ctx.fill();
          ctx.beginPath(); ctx.moveTo(p.x - 5, by + 9); ctx.lineTo(p.x + 5, by + 9); ctx.lineTo(p.x, by + 16); ctx.fill();
          ctx.fillStyle = '#1b1b24'; ctx.fillText(tx, p.x, by + 3);
        }
      }
      if (dt > 0) { if (a.flash > 0) a.flash--; a.choc *= 0.85; a.recul *= 0.75; }
      return j;
    }

    /* ---------- projectiles et objets ---------- */
    function mainDe(slot) { var p = joueurVue(slot); return p ? [p.x + Math.cos(p.aim) * 18, p.y - 42 + Math.sin(p.aim) * 18] : null; }
    function corde(x1, y1, x2, y2, col) {
      ctx.strokeStyle = col || '#c58a4a'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(x1, y1);
      var mx = (x1 + x2) / 2, my = (y1 + y2) / 2 + Math.min(30, Math.hypot(x2 - x1, y2 - y1) * 0.08);
      ctx.quadraticCurveTo(mx, my, x2, y2); ctx.stroke();
    }
    function dessineProj(q) {
      var k = M.PROJ[q[1]], x = q[2], y = q[3], r = q[4] / 100;
      if (k === 'crochet' || k === 'lasso') { var mh = mainDe(q[5]); if (mh) corde(mh[0], mh[1], x, y, k === 'lasso' ? '#c58a4a' : '#d9dde8'); }
      ctx.save(); ctx.translate(x, y);
      switch (k) {
        case 'balle': ctx.rotate(r); ctx.strokeStyle = '#fff6c2'; ctx.lineWidth = 3; ctx.shadowColor = '#ffd23f'; ctx.shadowBlur = 8; ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(2, 0); ctx.stroke(); break;
        case 'plomb': ctx.rotate(r); ctx.strokeStyle = '#ffd08a'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(1, 0); ctx.stroke(); break;
        case 'roquette': ctx.rotate(r); ctx.fillStyle = '#d9dde8'; ctx.fillRect(-12, -4, 18, 8); ctx.fillStyle = '#ff4d6d'; ctx.beginPath(); ctx.moveTo(6, -4); ctx.lineTo(13, 0); ctx.lineTo(6, 4); ctx.fill(); ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.moveTo(-12, -4); ctx.lineTo(-22 - Math.random() * 8, 0); ctx.lineTo(-12, 4); ctx.fill(); break;
        case 'grenade': ctx.fillStyle = '#3f6b3a'; ctx.strokeStyle = NOIR; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 7, 0, TAU); ctx.fill(); ctx.stroke(); if ((V.t * 8 | 0) % 2) { ctx.fillStyle = '#ff4d6d'; ctx.beginPath(); ctx.arc(0, -7, 2.5, 0, TAU); ctx.fill(); } break;
        case 'collante': ctx.fillStyle = '#ff5fd2'; ctx.shadowColor = '#ff5fd2'; ctx.shadowBlur = (V.t * 10 | 0) % 2 ? 16 : 4; ctx.beginPath(); ctx.arc(0, 0, 7.5, 0, TAU); ctx.fill(); break;
        case 'mine': ctx.fillStyle = '#4a4e5e'; ctx.strokeStyle = NOIR; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, -3, 11, 5, 0, Math.PI, 0); ctx.fill(); ctx.stroke(); ctx.fillRect(-12, -3, 24, 3);
          ctx.fillStyle = q[6] === 2 ? '#ff4d6d' : q[6] === 1 ? ((V.t * 2 | 0) % 2 ? '#7bf1a8' : '#2b6a3f') : '#888'; ctx.beginPath(); ctx.arc(0, -8, 2.5, 0, TAU); ctx.fill(); break;
        case 'banane': ctx.translate(0, -3); dessineArme(ctx, 'banane', false); break;
        case 'boomerang': ctx.rotate(V.t * 25); dessineArme(ctx, 'boomerang', false); break;
        case 'arme': ctx.rotate(r); dessineArme(ctx, M.LA[q[6] - 1], false); break;
        case 'crochet': ctx.rotate(r); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(6, 0); ctx.moveTo(6, 0); ctx.lineTo(0, -6); ctx.moveTo(6, 0); ctx.lineTo(0, 6); ctx.stroke(); break;
        case 'lasso': ctx.strokeStyle = '#c58a4a'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(0, 0, 13, 9, V.t * 10, 0, TAU); ctx.stroke(); break;
        case 'trounoir':
          if (q[6]) {
            var rr = 18 + Math.sin(V.t * 10) * 2;
            var gr = ctx.createRadialGradient(0, 0, 2, 0, 0, rr * 3); gr.addColorStop(0, 'rgba(199,125,255,.5)'); gr.addColorStop(1, 'rgba(199,125,255,0)');
            ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, rr * 3, 0, TAU); ctx.fill();
            ctx.save(); ctx.rotate(V.t * 4); ctx.strokeStyle = '#e0aaff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, 0, rr * 1.9, rr * 0.6, 0, 0, TAU); ctx.stroke(); ctx.restore();
            ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(0, 0, rr, 0, TAU); ctx.fill();
            if (Math.random() < 0.6) { var aa = rnd(0, TAU), dd = rnd(80, 200); part({ k: 'aspire', x: x + Math.cos(aa) * dd, y: y + Math.sin(aa) * dd, cx: x, cy: y, vx: 0, vy: 0, life: 0, max: 30, col: '#c77dff', g: 0 }); }
          } else { ctx.fillStyle = '#120420'; ctx.strokeStyle = '#c77dff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 8, 0, TAU); ctx.fill(); ctx.stroke(); }
          break;
        case 'serpent':
          var f = q[6] || 1; ctx.scale(f, 1);
          ctx.lineCap = 'round';
          var pts = []; for (var i = 0; i < 8; i++) pts.push([-i * 5, -4 + Math.sin(V.t * 14 + i) * 3]);
          [[NOIR, 9], ['#5ee07a', 6]].forEach(function (st) { ctx.strokeStyle = st[0]; ctx.lineWidth = st[1]; ctx.beginPath(); pts.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }); ctx.stroke(); });
          ctx.fillStyle = '#5ee07a'; ctx.strokeStyle = NOIR; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(3, -6, 6, 0, TAU); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(5, -8, 2, 0, TAU); ctx.fill(); ctx.fillStyle = '#ff4d6d'; ctx.fillRect(8, -5, 6, 1.5);
          break;
        case 'bombe': ctx.fillStyle = '#1b1b24'; ctx.beginPath(); ctx.arc(0, 0, 10, 0, TAU); ctx.fill(); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(4, -9); ctx.lineTo(8, -15); ctx.stroke(); etincelles(x + 8, y - 15, 1, '#ffd23f', 80); break;
        case 'glacon':
          if (q[6]) { ctx.translate(Math.sin(V.t * 60) * 2, 70); ctx.globalAlpha = 0.6; ctx.fillStyle = '#ff4d6d'; ctx.beginPath(); ctx.moveTo(0, -60); ctx.lineTo(-8, -76); ctx.lineTo(8, -76); ctx.fill(); }
          ctx.fillStyle = '#d8f4ff'; ctx.strokeStyle = '#8fd3ff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-9, -20); ctx.lineTo(9, -20); ctx.lineTo(0, 22); ctx.closePath(); ctx.fill(); ctx.stroke(); break;
      }
      ctx.restore();
    }
    function dessineItem(it) {
      var k = M.ITEMS[it[1]], x = it[2], y = it[3];
      ctx.save(); ctx.translate(x, y);
      if (k === 'caisse') {
        ctx.fillStyle = '#c58a4a'; ctx.strokeStyle = NOIR; ctx.lineWidth = 2.5;
        ctx.fillRect(-15, -30, 30, 30); ctx.strokeRect(-15, -30, 30, 30);
        ctx.strokeStyle = '#7a4f24'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-13, -28); ctx.lineTo(13, -2); ctx.moveTo(13, -28); ctx.lineTo(-13, -2); ctx.stroke();
        ctx.fillStyle = '#ffd23f'; ctx.font = '900 18px ' + POLICE; ctx.textAlign = 'center'; ctx.fillText('?', 0, -9);
      } else {
        var bob = Math.sin(V.t * 4 + it[0]) * 3;
        ctx.translate(0, -14 + bob);
        ctx.fillStyle = 'rgba(255,230,140,.18)'; ctx.beginPath(); ctx.arc(0, 0, 20, 0, TAU); ctx.fill();
        if (M.ARMES[k]) { ctx.rotate(-0.2); ctx.translate(-12, 0); }
        dessineArme(ctx, k, false);
      }
      ctx.restore();
    }

    /* ---------- dangers, décor dynamique ---------- */
    function dessineMonde(s, t) {
      var A = V.A;
      if (A.cle === 'tour') (A.m || []).forEach(function (pm) { var p = AL.posMobile(pm, t); ctx.strokeStyle = 'rgba(20,20,30,.8)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(p[0] + 10, 0); ctx.lineTo(p[0] + 10, p[1]); ctx.moveTo(p[0] + pm.l - 10, 0); ctx.lineTo(p[0] + pm.l - 10, p[1]); ctx.stroke(); });
      (A.m || []).forEach(function (pm) {
        var p = AL.posMobile(pm, t);
        dessinePlateforme(ctx, [p[0], p[1], pm.l, pm.h], A, false, !!A.glace);
        ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(p[0] + pm.l / 2 - 10, p[1] + pm.h - 4, 20, 3);
      });
      // tapis roulants
      A.s.forEach(function (sd) {
        var tp = sd[5] && sd[5].tapis; if (!tp) return;
        ctx.save(); ctx.beginPath(); ctx.rect(sd[0], sd[1], sd[2], 7); ctx.clip();
        ctx.fillStyle = '#2b2b33'; ctx.fillRect(sd[0], sd[1], sd[2], 7);
        ctx.fillStyle = '#f9c74f'; var off = (t * tp / 60) % 24;
        for (var x = sd[0] - 24 + off; x < sd[0] + sd[2] + 24; x += 24) { ctx.beginPath(); if (tp > 0) { ctx.moveTo(x, sd[1]); ctx.lineTo(x + 8, sd[1] + 3.5); ctx.lineTo(x, sd[1] + 7); } else { ctx.moveTo(x + 8, sd[1]); ctx.lineTo(x, sd[1] + 3.5); ctx.lineTo(x + 8, sd[1] + 7); } ctx.fill(); }
        ctx.restore();
      });
      (A.b || []).forEach(function (b, idx) {
        if (s.b && s.b[idx] === '0') return;
        var col = { bois: '#a0673a', brique: '#9a5b45', glace: 'rgba(200,240,255,.85)', metal: '#7a849e' }[b[4]];
        var fl = V.anim['b' + idx] && V.anim['b' + idx].flash > 0;
        if (fl) V.anim['b' + idx].flash--;
        ctx.fillStyle = fl ? '#fff' : col; ctx.strokeStyle = NOIR; ctx.lineWidth = 2.5;
        rectArrondi(ctx, b[0], b[1], b[2], b[3], 4); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = 'rgba(0,0,0,.3)'; ctx.lineWidth = 2;
        if (b[4] === 'bois') { ctx.beginPath(); ctx.moveTo(b[0] + 4, b[1] + 4); ctx.lineTo(b[0] + b[2] - 4, b[1] + b[3] - 4); ctx.moveTo(b[0] + b[2] - 4, b[1] + 4); ctx.lineTo(b[0] + 4, b[1] + b[3] - 4); ctx.stroke(); }
        else if (b[4] === 'brique') { for (var yy = b[1] + 8; yy < b[1] + b[3]; yy += 8) { ctx.beginPath(); ctx.moveTo(b[0], yy); ctx.lineTo(b[0] + b[2], yy); ctx.stroke(); } }
        else if (b[4] === 'glace') { ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.moveTo(b[0] + 8, b[1] + 10); ctx.lineTo(b[0] + 14, b[1] + 30); ctx.stroke(); }
        else { ctx.fillStyle = '#c8d0e0'; [[6, 6], [b[2] - 9, 6], [6, b[3] - 9], [b[2] - 9, b[3] - 9]].forEach(function (v) { ctx.fillRect(b[0] + v[0], b[1] + v[1], 3, 3); }); }
      });
      function pics(z, haut) {
        ctx.fillStyle = '#d9dde8'; ctx.strokeStyle = NOIR; ctx.lineWidth = 1.5;
        for (var x = z[0]; x < z[0] + z[2] - 4; x += 14) {
          ctx.beginPath();
          if (haut) { ctx.moveTo(x, z[1]); ctx.lineTo(x + 7, z[1] + z[3]); ctx.lineTo(x + 14, z[1]); }
          else { ctx.moveTo(x, z[1] + z[3]); ctx.lineTo(x + 7, z[1]); ctx.lineTo(x + 14, z[1] + z[3]); }
          ctx.fill(); ctx.stroke();
        }
      }
      (A.pics || []).forEach(function (z) { pics(z, z[1] < 100); });
      (A.pieges || []).forEach(function (pg) {
        var actif = AL.piegeActif(pg, t), avant = !actif && (t % pg[4]) > pg[4] - 40;
        if (actif) pics(pg, false);
        else { ctx.fillStyle = avant && (V.t * 12 | 0) % 2 ? '#ff4d6d' : '#3a3428'; for (var x = pg[0]; x < pg[0] + pg[2]; x += 14) ctx.fillRect(x + 4, pg[1] + pg[3] - 3, 6, 3); }
      });
      if (A.boulet) {
        var bl = AL.posBoulet(A.boulet, t);
        ctx.strokeStyle = '#2a2a33'; ctx.lineWidth = 4; ctx.setLineDash([8, 5]);
        ctx.beginPath(); ctx.moveTo(A.boulet.px, A.boulet.py); ctx.lineTo(bl[0], bl[1]); ctx.stroke(); ctx.setLineDash([]);
        var gr = ctx.createRadialGradient(bl[0] - 10, bl[1] - 10, 4, bl[0], bl[1], A.boulet.r);
        gr.addColorStop(0, '#6b6b7a'); gr.addColorStop(1, '#1d1d24');
        ctx.fillStyle = gr; ctx.strokeStyle = NOIR; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(bl[0], bl[1], A.boulet.r, 0, TAU); ctx.fill(); ctx.stroke();
      }
      if (A.portique) {
        var pq = AL.posPortique(A.portique, t);
        if (pq && pq.alerte) { if ((V.t * 8 | 0) % 2) { ctx.fillStyle = '#ffd166'; ctx.font = '900 40px ' + POLICE; ctx.textAlign = 'center'; ctx.fillText('⚠', W - 40, pq.y + 34); } }
        else if (pq) {
          ctx.fillStyle = '#3a3f4b'; ctx.fillRect(pq.x + pq.w / 2 - 6, -40, 12, pq.y + 40);
          ctx.fillStyle = '#ffd166'; ctx.fillRect(pq.x, pq.y, pq.w, pq.h);
          ctx.fillStyle = '#1b1b24'; for (var sx = 0; sx < pq.h; sx += 12) ctx.fillRect(pq.x, pq.y + sx, pq.w, 6);
          ctx.strokeStyle = NOIR; ctx.lineWidth = 2.5; ctx.strokeRect(pq.x, pq.y, pq.w, pq.h);
        }
      }
      (A.pilons || []).forEach(function (pl) {
        var p = AL.posPilon(pl, t);
        ctx.fillStyle = '#4a4e5e'; ctx.fillRect(p.x + p.w / 2 - 8, -20, 16, p.y - 14);
        ctx.fillStyle = p.alerte && (V.t * 10 | 0) % 2 ? '#ff4d6d' : '#8a94b0'; ctx.strokeStyle = NOIR; ctx.lineWidth = 2.5;
        rectArrondi(ctx, p.x, p.y - 34, p.w, 34, 4); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffd23f'; for (var px = p.x + 4; px < p.x + p.w - 10; px += 18) ctx.fillRect(px, p.y - 8, 10, 5);
      });
      if (s.fo) {
        var fa = 0.25 + 0.35 * Math.abs(Math.sin(V.t * 12));
        ctx.fillStyle = 'rgba(200,210,255,' + fa * 0.4 + ')'; ctx.fillRect(s.fo[0] - 30, 0, 60, H);
        ctx.strokeStyle = 'rgba(255,255,255,' + fa + ')'; ctx.lineWidth = 2; ctx.setLineDash([10, 8]); ctx.beginPath(); ctx.moveTo(s.fo[0], 0); ctx.lineTo(s.fo[0], H); ctx.stroke(); ctx.setLineDash([]);
      }
      if (s.z) {
        var z = s.z, conteste = z[4];
        ctx.save();
        ctx.fillStyle = conteste ? 'rgba(255,77,109,.16)' : 'rgba(255,210,63,.16)'; ctx.fillRect(z[0], z[1], z[2], z[3]);
        ctx.strokeStyle = conteste ? '#ff4d6d' : '#ffd23f'; ctx.lineWidth = 3; ctx.setLineDash([12, 8]); ctx.lineDashOffset = -V.t * 40;
        ctx.strokeRect(z[0], z[1], z[2], z[3]); ctx.setLineDash([]);
        ctx.font = '900 22px ' + POLICE; ctx.textAlign = 'center'; ctx.fillText(conteste ? '⚔️' : '👑', z[0] + z[2] / 2, z[1] - 8 + Math.sin(V.t * 3) * 3);
        ctx.restore();
      }
    }
    function dessineBallon(b) {
      ctx.save(); ctx.translate(b[0], b[1]); ctx.rotate(b[2] / 100);
      ctx.fillStyle = '#fff'; ctx.strokeStyle = NOIR; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, 0, 18, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#1b1b24';
      for (var i = 0; i < 5; i++) { var a = i * TAU / 5; ctx.beginPath(); ctx.arc(Math.cos(a) * 11, Math.sin(a) * 11, 4, 0, TAU); ctx.fill(); }
      ctx.beginPath(); ctx.arc(0, 0, 5, 0, TAU); ctx.fill();
      ctx.restore();
    }
    function dessineLave(lv) {
      if (!lv || lv > H + 20) return;
      var g = ctx.createLinearGradient(0, lv, 0, H);
      g.addColorStop(0, '#ffd23f'); g.addColorStop(0.08, '#ff6a1a'); g.addColorStop(1, '#8a1405');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(-200, H + 300);
      for (var x = -200; x <= W + 200; x += 20) ctx.lineTo(x, lv + Math.sin(x * 0.03 + V.t * 3) * 4 + Math.sin(x * 0.011 - V.t * 2) * 3);
      ctx.lineTo(W + 200, H + 300); ctx.fill();
      if (Math.random() < 0.3) part({ k: 'feu', x: rnd(0, W), y: lv, vx: rnd(-20, 20), vy: rnd(-200, -80), life: 0, max: 30, r: rnd(2, 5), g: 0.5 });
    }
    function dessineEau() {
      var z = (V.A.mort || []).filter(function (m) { return m[4] === 'eau'; })[0];
      if (!z) return;
      ctx.fillStyle = 'rgba(40,120,200,.75)';
      ctx.beginPath(); ctx.moveTo(-200, H + 300);
      for (var x = -200; x <= W + 200; x += 20) ctx.lineTo(x, z[1] - 4 + Math.sin(x * 0.02 + V.t * 2) * 4);
      ctx.lineTo(W + 200, H + 300); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 2; ctx.beginPath();
      for (x = -200; x <= W + 200; x += 20) ctx.lineTo(x, z[1] - 4 + Math.sin(x * 0.02 + V.t * 2) * 4);
      ctx.stroke();
    }
    function dessineBroyeur() {
      var z = (V.A.mort || []).filter(function (m) { return m[4] === 'broyeur'; })[0];
      if (!z) return;
      ctx.fillStyle = '#15121b'; ctx.fillRect(z[0], z[1], z[2], H - z[1] + 40);
      for (var i = 0; i < 4; i++) {
        var cx = z[0] + 20 + i * 40, cy = z[1] + 30, a = V.t * (i % 2 ? 6 : -6);
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(a); ctx.fillStyle = '#8a94b0';
        for (var d = 0; d < 8; d++) { ctx.rotate(TAU / 8); ctx.fillRect(-3, -22, 6, 10); }
        ctx.beginPath(); ctx.arc(0, 0, 14, 0, TAU); ctx.fill(); ctx.restore();
      }
    }
    function decorDynamique(dt, vue) {
      var A = V.A, i;
      if (A.cle === 'train') {
        V.trainX += dt * 700;
        ctx.fillStyle = '#5b7bb0';
        ctx.beginPath(); ctx.moveTo(-W, H);
        for (var x = -W; x <= 2 * W; x += 60) ctx.lineTo(x, 380 + Math.sin((x + V.trainX * 0.15) * 0.01) * 60 + Math.sin((x + V.trainX * 0.15) * 0.031) * 25);
        ctx.lineTo(2 * W, H); ctx.fill();
        ctx.fillStyle = '#3f5f3a'; ctx.fillRect(-W, 520, 3 * W, 200);
        ctx.fillStyle = '#2b3d22';
        for (i = 0; i < 16; i++) { var tx = ((i * 260 - V.trainX) % (W + 400) + W + 400) % (W + 400) - 200; ctx.beginPath(); ctx.moveTo(tx, 520); ctx.lineTo(tx + 26, 440); ctx.lineTo(tx + 52, 520); ctx.fill(); }
        ctx.fillStyle = '#4a3a2a';
        for (i = 0; i < 6; i++) { var px = ((i * 330 - V.trainX * 1.6) % (W + 600) + W + 600) % (W + 600) - 300; ctx.fillRect(px, 300, 8, 300); ctx.fillRect(px - 20, 300, 48, 6); }
        ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 2;
        for (i = 0; i < 10; i++) { var lx = ((i * 177 - V.trainX * 2.4) % (W + 300) + W + 300) % (W + 300) - 150, ly = 60 + i * 37; ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx + 60, ly); ctx.stroke(); }
      } else if (A.cle === 'usine') {
        [[180, 160, 70], [1080, 140, 90], [640, 120, 50]].forEach(function (gg, k) {
          ctx.save(); ctx.translate(gg[0], gg[1]); ctx.rotate(V.t * (k % 2 ? 0.6 : -0.4)); ctx.fillStyle = 'rgba(0,0,0,.22)';
          for (var d = 0; d < 10; d++) { ctx.rotate(TAU / 10); ctx.fillRect(-gg[2] * 0.12, -gg[2] * 1.15, gg[2] * 0.24, gg[2] * 0.3); }
          ctx.beginPath(); ctx.arc(0, 0, gg[2], 0, TAU); ctx.fill(); ctx.restore();
        });
      }
    }
    function dessinePluie(dt) {
      if (!V.pluie.length) return;
      ctx.strokeStyle = 'rgba(170,190,255,.35)'; ctx.lineWidth = 1.5; ctx.beginPath();
      V.pluie.forEach(function (r) { r[1] += r[2] * dt; r[0] -= r[2] * dt * 0.15; if (r[1] > H) { r[1] = rnd(-200, -20); r[0] = rnd(-100, W + 300); } ctx.moveTo(r[0], r[1]); ctx.lineTo(r[0] + 4, r[1] - 22); });
      ctx.stroke();
    }
    /* obscurité de l'arène d'orage : on « perce » des lumières autour des joueurs et des explosions */
    function dessineNoir(vue) {
      if (!V.A.noir || !noir) return;
      var g = noir.getContext('2d'), s = 0.5;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalCompositeOperation = 'source-over';
      g.clearRect(0, 0, noir.width, noir.height);
      g.fillStyle = 'rgba(2,3,10,' + clamp(0.95 - V.eclair * 0.95, 0, 0.95) + ')';
      g.fillRect(0, 0, noir.width, noir.height);
      g.globalCompositeOperation = 'destination-out';
      function lumiere(x, y, r, f) {
        var gx = (x + W) * s, gy = y * s, rr = r * s;
        var gr = g.createRadialGradient(gx, gy, 0, gx, gy, rr); gr.addColorStop(0, 'rgba(0,0,0,' + (f || 1) + ')'); gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr; g.beginPath(); g.arc(gx, gy, rr, 0, TAU); g.fill();
      }
      vue.P.forEach(function (p) { if (p.vivant) lumiere(p.x, p.y - 30, p.slot === V.moi ? 190 : 140, 1); });
      vue.q.forEach(function (q) { lumiere(q[2], q[3], 60, 0.8); });
      vue.it.forEach(function (it) { if (it[1] === 0) lumiere(it[2], it[3] - 15, 50, 0.6); });
      V.parts.forEach(function (p) { if (p.k === 'feu' || p.k === 'boule') lumiere(p.x, p.y, (p.r || 8) * 4, 0.5); });
      if (vue.fo) lumiere(vue.fo[0], 600, 120, 0.6);
      [[150, 300], [1130, 290], [640, 330]].forEach(function (l) { lumiere(l[0], l[1], 90, 0.5 + Math.sin(V.t * 9 + l[0]) * 0.1); });
      ctx.drawImage(noir, -W, 0, W * 3, H);
    }

    /* ---------- particules : mise à jour + dessin ---------- */
    function pasParts(dt, vue) {
      var g = 2300 * dt, vent = vue && vue.vt ? vue.vt : 0;
      for (var i = V.parts.length - 1; i >= 0; i--) {
        var p = V.parts[i];
        p.life++;
        if (p.k === 'aspire') { var f = p.life / p.max; p.x += (p.cx - p.x) * 0.12; p.y += (p.cy - p.y) * 0.12; if (p.life >= p.max) V.parts.splice(i, 1); continue; }
        p.vy += g * p.g; p.vx += vent * dt * 0.4;
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.k === 'encre' || p.k === 'debris' || p.k === 'douille') {
          var s = vue && vue.sol ? solideA(vue.sol, p.x, p.y) : null;
          if (s) {
            if (p.k === 'encre') { tache(p.x, p.y, p.col, p.r * 1.3); V.parts.splice(i, 1); continue; }
            p.y = s.y - 1; p.vy *= -0.3; p.vx *= 0.6;
          }
        }
        if (p.vr) p.rot += p.vr;
        if (p.life >= p.max || p.y > H + 60) V.parts.splice(i, 1);
      }
    }
    function solideA(sol, x, y) { for (var i = 0; i < sol.length; i++) { var s = sol[i]; if (x > s.x && x < s.x + s.w && y > s.y && y < s.y + s.h) return s; } return null; }
    function dessineParts() {
      for (var i = 0; i < V.parts.length; i++) {
        var p = V.parts[i], f = p.life / p.max;
        switch (p.k) {
          case 'encre': ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1 - f * 0.4), 0, TAU); ctx.fill(); break;
          case 'etin': ctx.strokeStyle = p.col; ctx.globalAlpha = 1 - f; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.02, p.y - p.vy * 0.02); ctx.stroke(); ctx.globalAlpha = 1; break;
          case 'fumee': ctx.fillStyle = p.col + (0.45 * (1 - f)) + ')'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1 + f * 1.5), 0, TAU); ctx.fill(); break;
          case 'feu': ctx.fillStyle = f < 0.3 ? '#fff4c2' : f < 0.6 ? '#ffb347' : 'rgba(255,90,40,' + (1 - f) + ')'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1 - f * 0.6), 0, TAU); ctx.fill(); break;
          case 'debris': case 'douille': ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.globalAlpha = Math.min(1, (1 - f) * 3); ctx.fillStyle = p.col; if (p.k === 'douille') ctx.fillRect(-2, -1, 5, 2.5); else ctx.fillRect(-p.r / 2, -p.r / 2, p.r, p.r * 0.7); ctx.restore(); break;
          case 'anneau': ctx.strokeStyle = p.col; ctx.globalAlpha = 1 - f; ctx.lineWidth = 4 * (1 - f) + 1; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (0.3 + f * 0.9), 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; break;
          case 'flash': ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = p.col; ctx.globalAlpha = 1 - f; ctx.beginPath(); ctx.moveTo(0, -p.r * 0.35); ctx.lineTo(p.r * 1.3, 0); ctx.lineTo(0, p.r * 0.35); ctx.arc(0, 0, p.r * 0.4, 0, TAU); ctx.fill(); ctx.restore(); break;
          case 'boule': var gr = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * (0.5 + f * 0.6)); gr.addColorStop(0, 'rgba(255,255,230,' + (1 - f) + ')'); gr.addColorStop(0.5, 'rgba(255,170,60,' + (0.8 - f * 0.8) + ')'); gr.addColorStop(1, 'rgba(255,80,40,0)'); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (0.5 + f * 0.6), 0, TAU); ctx.fill(); break;
          case 'confetti': ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.col; ctx.fillRect(-4, -2, 8, 4); ctx.restore(); break;
          case 'bulle': ctx.strokeStyle = p.col; ctx.globalAlpha = 1 - f; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; break;
          case 'trait': ctx.fillStyle = p.col; ctx.globalAlpha = (1 - f) * 0.8; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1 - f * 0.5), 0, TAU); ctx.fill(); ctx.globalAlpha = 1; break;
          case 'etoile': ctx.save(); ctx.globalAlpha = 1 - f; ctx.translate(p.x, p.y); ctx.rotate(p.rot || 0); etoile(ctx, 0, 0, p.r, p.col); ctx.restore(); break;
          case 'note': ctx.globalAlpha = 1 - f; ctx.fillStyle = p.col; ctx.font = '900 14px sans-serif'; ctx.fillText(p.t, p.x, p.y); ctx.globalAlpha = 1; break;
          case 'aspire': ctx.fillStyle = p.col; ctx.globalAlpha = 0.7; ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3); ctx.globalAlpha = 1; break;
        }
      }
    }
    V.confettis = function (n, cols) {
      for (var i = 0; i < n; i++) part({ k: 'confetti', x: rnd(0, W), y: rnd(-200, -10), vx: rnd(-80, 80), vy: rnd(50, 250), life: 0, max: rnd(150, 240), col: cols[i % cols.length], rot: rnd(0, TAU), vr: rnd(-0.2, 0.2), g: 0.06 });
    };

    /* ---------- interpolation ---------- */
    function etatInterpole(b, rt) {
      if (!b.length) return null;
      var A = b[0], B = b[0];
      for (var i = 0; i < b.length; i++) { if (b[i].k <= rt) A = b[i]; if (b[i].k >= rt) { B = b[i]; break; } B = b[i]; }
      if (B.k < A.k) B = A;
      var al = B.k > A.k ? clamp((rt - A.k) / (B.k - A.k), 0, 1) : 0;
      var extra = rt > B.k ? Math.min(4, rt - B.k) / 60 : 0;     // petite extrapolation si les paquets tardent
      var P = B.P.map(function (pb) {
        var pa = null; for (var j = 0; j < A.P.length; j++) if (A.P[j].slot === pb.slot) { pa = A.P[j]; break; }
        if (!pa || !pa.vivant || Math.abs(pa.x - pb.x) > 150 || Math.abs(pa.y - pb.y) > 150) {
          if (!extra) return pb;
          pa = pb;
        }
        var o = {}; for (var kk in pb) o[kk] = pb[kk];
        o.x = lerp(pa.x, pb.x, al) + pb.vx * extra; o.y = lerp(pa.y, pb.y, al) + (pb.sol ? 0 : pb.vy * extra); o.vx = lerp(pa.vx, pb.vx, al); o.vy = lerp(pa.vy, pb.vy, al); o.aim = lerpA(pa.aim, pb.aim, al);
        if (al < 0.5) { o.frappe = pa.frappe; o.swing = pa.swing; o.sol = pa.sol; }
        return o;
      });
      function interpListe(la, lb, ang) {
        return lb.map(function (qb) {
          for (var j = 0; j < la.length; j++) if (la[j][0] === qb[0]) {
            var qa = la[j], o = qb.slice();
            o[2] = lerp(qa[2], qb[2], al); o[3] = lerp(qa[3], qb[3], al);
            if (ang) o[4] = lerpA(qa[4] / 100, qb[4] / 100, al) * 100;
            return o;
          }
          return qb;
        });
      }
      var t = lerp(A.k, B.k, al) + extra * 60;
      var vue = { k: B.k, t: t, P: P, q: interpListe(A.q, B.q, true), it: interpListe(A.it, B.it, false), b: B.b, lv: B.lv !== undefined ? lerp(A.lv !== undefined ? A.lv : B.lv, B.lv, al) : undefined,
        vt: B.vt, ms: B.ms, dc: B.dc, sl: B.sl, f: B.f, ts: B.ts, z: B.z, fo: B.fo, ge: B.ge,
        bl: B.bl ? (A.bl ? [lerp(A.bl[0], B.bl[0], al), lerp(A.bl[1], B.bl[1], al), B.bl[2]] : B.bl) : null };
      var sol = [];
      V.A.s.forEach(function (s) { sol.push({ x: s[0], y: s[1], w: s[2], h: s[3], u: (s[4] || '').indexOf('u') >= 0, dx: 0, tapis: s[5] && s[5].tapis || 0 }); });
      (V.A.m || []).forEach(function (pm) { var p = AL.posMobile(pm, t), q = AL.posMobile(pm, t - 1); sol.push({ x: p[0], y: p[1], w: pm.l, h: pm.h, u: false, dx: p[0] - q[0] }); });
      (V.A.b || []).forEach(function (bb, idx) { if (!vue.b || vue.b[idx] !== '0') sol.push({ x: bb[0], y: bb[1], w: bb[2], h: bb[3], u: false, dx: 0 }); });
      vue.sol = sol;
      return vue;
    }

    /* ---------- replay du K.O. final ---------- */
    V.lanceReplay = function (kt, focus) {
      if (!V.hist.length || kt < 0) return false;
      var debut = Math.max(V.hist[0].k, kt - 100), fin = Math.min(V.hist[V.hist.length - 1].k, kt + 40);
      if (fin - debut < 30) return false;
      V.replay = { rt: debut, debut: debut, fin: fin, evK: debut, focus: focus, vit: 0.45 };
      V.killcam = null; V.banniere = null;
      V.ragdolls = []; V.rayons = []; V.cordes = [];
      return true;
    };
    function pasReplay(dt) {
      var r = V.replay, avant = r.rt;
      r.rt += dt * 60 * r.vit * (r.rt > r.fin - 50 && r.rt < r.fin - 20 ? 0.6 : 1);
      V.evHist.forEach(function (h) { if (h.k > avant && h.k <= r.rt) h.ev.forEach(function (e) { try { traite(e, true); } catch (er) { /* */ } }); });
      if (r.rt >= r.fin) { V.replay = null; V.zoom = 1; if (V.onReplayFin) V.onReplayFin(); }
    }

    /* ---------- image ---------- */
    V.frame = function (dt) {
      dt = Math.min(dt, 0.05);
      V.t += dt;
      var b = V.buf;
      if (!V.A) return;
      if (b.length) {
        var dernier = b[b.length - 1], cible = dernier.k - (V.direct ? 1 : V.delai);
        var ts = dernier.ts === undefined ? 1 : dernier.ts;
        V.rt += dt * 60 * ts;
        var ecart = cible - V.rt;
        if (Math.abs(ecart) > 40) V.rt = cible;
        else V.rt += ecart * (V.direct ? 0.25 : 0.06);
        if (V.rt > dernier.k + 4) V.rt = dernier.k + 4;
        while (V.evQ.length && V.evQ[0].k <= V.rt + 0.5) { var h = V.evQ.shift(); V.evK = Math.max(V.evK, h.k); traiteListe(h.k, h.ev); }
        V.evK = Math.max(V.evK, Math.floor(V.rt));
      }
      if (V.replay) pasReplay(dt);
      var vue = V.replay ? etatInterpole(V.hist, V.replay.rt) : etatInterpole(b, V.rt);
      V.vueCourante = vue;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = V.A.ciel[0]; ctx.fillRect(0, 0, canvas.width, canvas.height);
      // caméra
      var zc = 1, fx = W / 2, fy = H / 2;
      if (V.killcam && V.killcam.t > 0 && vue) {
        V.killcam.t--;
        var kp = null; vue.P.forEach(function (p) { if (p.slot === V.killcam.slot && p.vivant) kp = p; });
        if (kp) { zc = 1.6; fx = kp.x; fy = kp.y - 40; } else V.killcam.t = Math.min(V.killcam.t, 1);
        if (V.killcam.t <= 0) V.killcam = null;
      } else if (V.replay && V.replay.focus) { zc = 1.55; fx = V.replay.focus[0]; fy = V.replay.focus[1]; }
      else if (vue && vue.sl && vue.f) { zc = 1.45; fx = vue.f[0]; fy = vue.f[1]; }
      else if (vue && V.cameraAuto) {
        var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, nv = 0;
        vue.P.forEach(function (p) { if (!p.vivant || p.y > H + 50 || p.y < -200) return; nv++; x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y - 60); y1 = Math.max(y1, p.y); });
        if (vue.bl) { nv++; x0 = Math.min(x0, vue.bl[0]); x1 = Math.max(x1, vue.bl[0]); y0 = Math.min(y0, vue.bl[1]); y1 = Math.max(y1, vue.bl[1]); }
        if (V.A.noir) nv = 0;
        if (nv) { zc = clamp(Math.min(W / (x1 - x0 + 520), H / (y1 - y0 + 360)), 1, V.zoomMax); fx = (x0 + x1) / 2; fy = (y0 + y1) / 2; }
      }
      V.zoom += (zc - V.zoom) * 0.05; V.zx += (fx - V.zx) * 0.06; V.zy += (fy - V.zy) * 0.06;
      V.camX = clamp(V.zx, W / (2 * V.zoom), W - W / (2 * V.zoom)); V.camY = clamp(V.zy, H / (2 * V.zoom), H - H / (2 * V.zoom));
      var sh = V.secousse; V.secousse *= 0.86; if (V.secousse < 0.3) V.secousse = 0;
      var e = V.echelle;
      ctx.setTransform(e, 0, 0, e, V.ox, V.oy);
      ctx.translate(rnd(-sh, sh), rnd(-sh, sh));
      if (V.zoom > 1.001) { var z = V.zoom; ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-V.camX, -V.camY); }
      ctx.drawImage(V.fond, -W, 0, W, H); ctx.drawImage(V.fond, W, 0, W, H);
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(-W, 0, W, H); ctx.fillRect(W, 0, W, H);
      ctx.drawImage(V.fond, 0, 0);
      decorDynamique(dt, vue);
      V.neige.forEach(function (n) {
        if (V.A.cle === 'banquise') { n[1] += n[2] * 40 * dt; n[0] += Math.sin(V.t + n[3]) * 0.3 + (vue && vue.vt ? vue.vt * dt * 0.05 : 0); if (n[1] > H) { n[1] = -5; n[0] = rnd(0, W); } ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fillRect(n[0], n[1], n[2] * 2, n[2] * 2); }
        else { ctx.fillStyle = 'rgba(255,255,255,' + (0.3 + Math.sin(V.t * 2 + n[3]) * 0.3) + ')'; ctx.fillRect(n[0], n[1], n[2], n[2]); }
      });
      if (vue && vue.vt) {
        ctx.strokeStyle = 'rgba(220,235,255,.35)'; ctx.lineWidth = 2;
        for (var w = 0; w < 14; w++) { var wx = ((V.t * vue.vt * 0.9 + w * 211) % (W + 200) + W + 200) % (W + 200) - 100, wy = (w * 97) % H; ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx - vue.vt * 0.08, wy); ctx.stroke(); }
      }
      if (!vue) { dessineTextes(dt); return; }
      dessineBroyeur();
      ctx.drawImage(V.deco, 0, 0);
      dessineMonde(vue, vue.t);
      vue.it.forEach(dessineItem);
      for (var i = V.ragdolls.length - 1; i >= 0; i--) { var r = V.ragdolls[i]; pasRagdoll(r, dt, vue); dessineRagdoll(r); if (r.life > r.max) V.ragdolls.splice(i, 1); }
      // qui tient qui ?
      vue.P.forEach(function (p) { p.tient = false; });
      vue.P.forEach(function (p) { if (p.saisiPar >= 0) vue.P.forEach(function (h) { if (h.slot === p.saisiPar) h.tient = true; }); });
      // grappins accrochés
      vue.P.forEach(function (p) { if (p.vivant && p.gx >= 0) { corde(p.x + Math.cos(p.aim) * 18, p.y - 44, p.gx, p.gy, '#d9dde8'); ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(p.gx, p.gy, 4, 0, TAU); ctx.fill(); } });
      for (i = V.cordes.length - 1; i >= 0; i--) {
        var cd = V.cordes[i], pa = joueurVue(cd.a), pb = joueurVue(cd.b);
        if (pa && pb) corde(pa.x, pa.y - 40, pb.x, pb.y - 34, cd.lasso ? '#c58a4a' : '#d9dde8');
        if (--cd.t <= 0) V.cordes.splice(i, 1);
      }
      var ordre = vue.P.slice().sort(function (a, b2) { return (a.saisiPar >= 0 ? 1 : 0) - (b2.saisiPar >= 0 ? 1 : 0); });
      ordre.forEach(function (p) {
        if (!p.vivant) return;
        var a = an(p.slot), q = p;
        if (p.slot === V.moi && V.pred && !V.replay) { var pr = V.pred(p, vue); if (pr) q = pr; }
        if (q.sol && !a.solAvant) a.squash = 1; a.solAvant = q.sol; a.squash *= 0.8;
        dessineBonhomme(q, a, dt, p.slot === V.moi);
        if (p.slot === V.moi) V.posMoi = [q.x, q.y - 42];
      });
      if (vue.bl) dessineBallon(vue.bl);
      vue.q.forEach(dessineProj);
      pasParts(dt, vue);
      dessineParts();
      for (i = V.rayons.length - 1; i >= 0; i--) {
        var ry = V.rayons[i], f = ry.life / ry.max;
        ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        var pts = ry.pts, cols = ry.type === 2 ? ['#7df9ff', 12] : ry.type === 3 ? ['#bdf7ff', 10] : ry.type === 4 ? ['#c8d0ff', 14] : ['#fff6c2', 7];
        [[cols[0], cols[1], 0.35], ['#ffffff', ry.type === 1 ? 2 : 4, 1]].forEach(function (st) {
          ctx.strokeStyle = st[0]; ctx.lineWidth = st[1] * (1 - f); ctx.globalAlpha = st[2] * (1 - f);
          ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (var k = 2; k < pts.length; k += 2) ctx.lineTo(pts[k], pts[k + 1]); ctx.stroke();
        });
        ctx.restore();
        if (++ry.life > ry.max) V.rayons.splice(i, 1);
      }
      dessineLave(vue.lv);
      dessineEau();
      dessinePluie(dt);
      dessineNoir(vue);
      if (V.eclair > 0) V.eclair = Math.max(0, V.eclair - dt * 3);
      dessineTextes(dt);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (V.flash > 0) { ctx.fillStyle = 'rgba(255,255,255,' + V.flash + ')'; ctx.fillRect(0, 0, canvas.width, canvas.height); V.flash *= 0.8; if (V.flash < 0.02) V.flash = 0; }
      if (V.A.noir && V.eclair > 0.6) { ctx.fillStyle = 'rgba(220,230,255,' + (V.eclair - 0.6) * 0.5 + ')'; ctx.fillRect(0, 0, canvas.width, canvas.height); }
      if (vue.sl || V.replay) { ctx.fillStyle = 'rgba(10,0,20,.18)'; ctx.fillRect(0, 0, canvas.width, canvas.height); }
      if (V.hud) dessineHud(vue);
    };
    function dessineTextes(dt) {
      ctx.textAlign = 'center';
      for (var i = V.textes.length - 1; i >= 0; i--) {
        var t = V.textes[i], f = t.life / t.max, s = t.s * (t.life < 6 ? 0.6 + t.life / 15 : 1);
        ctx.font = '900 ' + Math.round(s) + 'px ' + POLICE;
        ctx.globalAlpha = Math.min(1, (1 - f) * 2.5);
        ctx.lineWidth = Math.max(3, s / 7); ctx.strokeStyle = 'rgba(8,5,14,.9)';
        var y = t.y - t.life * (t.s > 60 ? 0 : 0.6);
        ctx.strokeText(t.t, t.x, y); ctx.fillStyle = t.col; ctx.fillText(t.t, t.x, y);
        ctx.globalAlpha = 1;
        if (++t.life > t.max) V.textes.splice(i, 1);
      }
      for (i = V.annonces.length - 1; i >= 0; i--) {
        var a = V.annonces[i];
        if (a.life < 0) { a.life++; continue; }
        var fa = a.life / a.max;
        ctx.save(); ctx.translate(V.camX || W / 2, (V.camY || H / 2) - H / (2 * Math.max(1, V.zoom)) + 150 / Math.max(1, V.zoom)); var sc = (a.life < 10 ? 0.5 + a.life / 20 : 1) / Math.max(1, V.zoom); ctx.scale(sc, sc); ctx.rotate(-0.04);
        ctx.globalAlpha = Math.min(1, (1 - fa) * 3);
        ctx.font = '900 52px ' + POLICE; ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(8,5,14,.9)'; ctx.strokeText(a.t, 0, 0); ctx.fillStyle = a.col; ctx.fillText(a.t, 0, 0);
        ctx.restore();
        if (++a.life > a.max) V.annonces.splice(i, 1);
      }
    }
    function dessineHud(vue) {
      var e = V.echelle, s = Math.max(0.6, Math.min(1.2, e * 1.05));
      ctx.save(); ctx.translate(V.ox, V.oy); ctx.scale(s, s);
      var Wl = W * e / s;
      var ids = vue.P.map(function (p) { return p.slot; });
      var lw = 92, x0 = (Wl - ids.length * lw) / 2;
      ctx.font = '800 13px ' + POLICE; ctx.textAlign = 'left';
      ids.forEach(function (slot, i) {
        var p = vue.P[i], x = x0 + i * lw, y = 8, col = couleur(slot), info = V.infos[slot] || {};
        var eq = V.equipes && V.equipes[slot] !== undefined ? V.equipes[slot] : -1;
        ctx.globalAlpha = p.vivant ? 1 : 0.45;
        ctx.fillStyle = 'rgba(8,5,14,.65)'; rectArrondi(ctx, x, y, lw - 6, 30, 15); ctx.fill();
        if (eq >= 0) { ctx.strokeStyle = AL.COUL_EQ[eq]; ctx.lineWidth = 2.5; ctx.stroke(); }
        else if (slot === V.moi) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); }
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x + 15, y + 15, 9, 0, TAU); ctx.fill();
        if (!p.vivant) { ctx.strokeStyle = NOIR; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + 11, y + 11); ctx.lineTo(x + 19, y + 19); ctx.moveTo(x + 19, y + 11); ctx.lineTo(x + 11, y + 19); ctx.stroke(); }
        if (!p.vivant && p.reapT > 0) { ctx.fillStyle = '#fff'; ctx.font = '900 10px ' + POLICE; ctx.textAlign = 'center'; ctx.fillText(Math.ceil(p.reapT / 60), x + 15, y + 19); ctx.textAlign = 'left'; ctx.font = '800 13px ' + POLICE; }
        ctx.fillStyle = '#fff'; ctx.fillText(String(info.nom || '?').slice(0, 7), x + 28, y + 13);
        if (V.mode === 'gungame') { ctx.fillStyle = '#7bf1a8'; ctx.font = '800 11px ' + POLICE; ctx.fillText('arme ' + Math.min(M.GG.length, p.niv + 1) + '/' + M.GG.length, x + 28, y + 26); ctx.font = '800 13px ' + POLICE; }
        else if (V.mode === 'roi') { ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.fillRect(x + 28, y + 19, 50, 5); ctx.fillStyle = '#ffd23f'; ctx.fillRect(x + 28, y + 19, 50 * Math.min(1, p.pts / 600), 5); }
        else {
          var sc = V.scores[slot] || 0, obj = V.objectif, n = Math.min(obj, 10);
          for (var k = 0; k < n; k++) { ctx.fillStyle = k < sc ? '#ffd23f' : 'rgba(255,255,255,.2)'; ctx.fillRect(x + 28 + k * (50 / n), y + 19, Math.max(2, 50 / n - 2), 5); }
        }
        ctx.globalAlpha = 1;
      });
      if (V.mode === 'roi') {
        vue.P.forEach(function (p) {
          if (p.pts > 0 && p.slot === V.moi) { ctx.font = '800 12px ' + POLICE; ctx.textAlign = 'center'; ctx.fillStyle = '#ffd23f'; ctx.fillText('👑 ' + (p.pts / 60).toFixed(1) + ' / 10 s', Wl / 2, 54); }
        });
      }
      if (vue.ge) { ctx.font = '800 13px ' + POLICE; ctx.textAlign = 'left'; ctx.fillStyle = '#7bf1a8'; ctx.fillText('🪐 gravité en panne', 140, 26); }
      // fil des K.O.
      var fy = 48;
      V.feed.forEach(function (f) {
        f.t++;
        if (f.t > 300) return;
        var a = Math.min(1, (300 - f.t) / 40);
        ctx.globalAlpha = a; ctx.textAlign = 'right'; ctx.font = '800 13px ' + POLICE;
        var txt = f.tueur >= 0 ? nom(f.tueur) + '  ➜  ' + nom(f.victime) : nom(f.victime) + ['  💥', '  ⬇', '  🔥', '  💦', '  ⚙️'][f.cause];
        var xr = Wl - 10;
        var tw = ctx.measureText(txt).width;
        ctx.fillStyle = 'rgba(8,5,14,.6)'; rectArrondi(ctx, xr - tw - 12, fy - 13, tw + 20, 20, 10); ctx.fill();
        if (f.tueur >= 0) { ctx.fillStyle = couleur(f.victime); ctx.fillText(nom(f.victime), xr, fy + 2); var w2 = ctx.measureText('  ➜  ' + nom(f.victime)).width; ctx.fillStyle = '#fff'; ctx.fillText('  ➜  ', xr - ctx.measureText(nom(f.victime)).width, fy + 2); ctx.fillStyle = couleur(f.tueur); ctx.fillText(nom(f.tueur), xr - w2, fy + 2); }
        else { ctx.fillStyle = couleur(f.victime); ctx.fillText(txt, xr, fy + 2); }
        fy += 24; ctx.globalAlpha = 1;
      });
      V.feed = V.feed.filter(function (f) { return f.t <= 300; });
      var Hl = H * e / s;
      if (V.replay) {
        ctx.fillStyle = '#000'; ctx.fillRect(-V.ox / s, 0, Wl + V.ox * 2 / s, 40); ctx.fillRect(-V.ox / s, Hl - 40, Wl + V.ox * 2 / s, 40);
        ctx.textAlign = 'center'; ctx.font = '900 22px ' + POLICE; ctx.fillStyle = (V.t * 2 | 0) % 2 ? '#ff4d6d' : '#fff'; ctx.fillText('⏪ REPLAY DU COUP FINAL', Wl / 2, Hl - 13);
      } else if (V.killcam) {
        ctx.textAlign = 'center'; ctx.font = '900 18px ' + POLICE;
        var kt = '📷 Kill cam : ' + nom(V.killcam.slot) + ' t\'a eu !', kw = ctx.measureText(kt).width + 30;
        ctx.fillStyle = 'rgba(8,5,14,.75)'; rectArrondi(ctx, Wl / 2 - kw / 2, Hl - 52, kw, 34, 17); ctx.fill();
        ctx.fillStyle = couleur(V.killcam.slot); ctx.fillText(kt, Wl / 2, Hl - 29);
      }
      ctx.restore();
      if (V.banniere && !V.replay) {
        var bn = V.banniere; bn.t = (bn.t || 0) + 1;
        ctx.save(); ctx.translate(V.ox + W * e / 2, V.oy + H * e * 0.42); var k2 = Math.min(1, bn.t / 12); ctx.scale(e * (0.6 + 0.4 * k2), e * (0.6 + 0.4 * k2));
        ctx.globalAlpha = k2;
        ctx.fillStyle = 'rgba(8,5,14,.78)'; rectArrondi(ctx, -340, -70, 680, 140, 28); ctx.fill();
        ctx.strokeStyle = bn.col || '#ffd23f'; ctx.lineWidth = 4; ctx.stroke();
        ctx.textAlign = 'center'; ctx.font = '900 44px ' + POLICE; ctx.fillStyle = bn.col || '#fff'; ctx.fillText(bn.texte, 0, -8);
        ctx.font = '800 20px ' + POLICE; ctx.fillStyle = '#e9ddff'; ctx.fillText(bn.sous || '', 0, 36);
        ctx.restore();
      }
    }
    V.tache = tache;
    V.portrait = function (g, p, info, cle) {
      var ancien = ctx, hud = V.hud;
      ctx = g; V.hud = false;
      var s = '_' + cle; V.infos[s] = info; p.slot = s;
      if (p.emote === undefined) p.emote = -1;
      if (p.saisiPar === undefined) p.saisiPar = -1;
      try { dessineBonhomme(p, an(s), 1 / 60, false); } finally { ctx = ancien; V.hud = hud; }
    };
    V.avance = function (dt) {
      V.t += dt;
      // les traînées des portraits (accueil) n'ont pas de vue : on les vide
      if (V.parts.length > 200) V.parts.length = 0;
    };
    V.dessinePartsSur = function (g) { var a = ctx; ctx = g; pasParts(1 / 60, null); dessineParts(); ctx = a; };
    V.versEcran = function (x, y) {
      var r = canvas.getBoundingClientRect();
      if (V.zoom > 1.001) { x = (x - V.camX) * V.zoom + W / 2; y = (y - V.camY) * V.zoom + H / 2; }
      return { x: r.left + (V.ox + x * V.echelle) / dpr, y: r.top + (V.oy + y * V.echelle) / dpr };
    };
    return V;
  };
})(typeof window !== 'undefined' ? window : this);
