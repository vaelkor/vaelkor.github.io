/* Les Allumés — rendu Canvas 2D : interpolation des instantanés, bonshommes animés, pantins (ragdolls),
 * particules, taches d'encre, effets et interface en jeu. */
(function (root) {
  'use strict';
  var AL = root.AL = root.AL || {};
  var M = AL.M, Son = AL.Son;
  var W = M.W, H = M.H;
  var TAU = Math.PI * 2;
  var POLICE = 'ui-rounded, "SF Pro Rounded", "Nunito", "Segoe UI Variable Display", "Segoe UI", system-ui, sans-serif';
  var NOIR = '#0b0614';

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
      stun: !!(fl & 32), sauts: fl & 64 ? 1 : 0, charge: !!(fl & 128), invu: !!(fl & 256), bras: fl & 512 ? 1 : 0,
      hp: a[6], w: a[7] ? M.LA[a[7] - 1] : '', am: a[8], aim: a[9] / 100, frappe: a[10], swing: a[11], jet: a[12], bou: a[13], ack: a[14], mur: a[15], chute: a[16], coyote: a[17] };
  }
  AL.decodeP = decodeP;

  /* résolution à deux segments (cinématique inverse) */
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
      buf: [], rt: 0, evK: 0, direct: false, delai: 5, infos: {}, moi: -1, pred: null,
      parts: [], ragdolls: [], textes: [], rayons: [], annonces: [], feed: [], anim: {}, secousse: 0, flash: 0,
      ar: -1, A: null, fond: null, deco: null, banniere: null, etat: null, zoom: 1, zx: W / 2, zy: H / 2, t: 0, neige: [], vueCourante: null,
      echelle: 1, ox: 0, oy: 0, hud: true, cameraAuto: true, zoomMax: 1.3, camX: W / 2, camY: H / 2, scores: {}, objectif: 5
    };
    var dpr = 1;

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
      V.buf = []; V.parts = []; V.ragdolls = []; V.textes = []; V.rayons = []; V.annonces = []; V.anim = {}; V.evK = 0; V.rt = 0; V.banniere = null; V.zoom = 1;
      V.fond = fabriqueFond(V.A);
      V.deco = fabriqueDeco(V.A);
      V.neige = [];
      if (V.A.cle === 'banquise') for (var i = 0; i < 90; i++) V.neige.push([rnd(0, W), rnd(0, H), rnd(0.4, 1.4), rnd(0, TAU)]);
      if (V.A.cle === 'station' || V.A.cle === 'toits') for (i = 0; i < 70; i++) V.neige.push([rnd(0, W), rnd(0, H * 0.7), rnd(0.5, 1.8), rnd(0, TAU)]);
    };
    function toile(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
    function fabriqueFond(A) {
      var c = toile(W, H), g = c.getContext('2d');
      var gr = g.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, A.ciel[0]); gr.addColorStop(0.6, A.ciel[1]); gr.addColorStop(1, A.ciel[2]);
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
      var i, x;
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
        for (var k = 0; k < 2; k++) {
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
        gr.addColorStop(0, eclaircit(A.bloc.length === 7 ? A.bloc : '#333333', 0.12)); gr.addColorStop(1, A.bloc);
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
      A.s.forEach(function (s) { var o = s[4] || ''; dessinePlateforme(g, s, A, o.indexOf('u') >= 0, o.indexOf('g') >= 0); });
      return c;
    }
    /* tache d'encre collée sur les plateformes */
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
      if (b.length && s.k <= b[b.length - 1].k) {
        if (s.k === b[b.length - 1].k) return;
        // en retard : ignoré
        return;
      }
      s.P = s.p.map(decodeP);
      b.push(s);
      if (b.length > 40) b.shift();
      if (b.length === 1 || Math.abs(V.rt - s.k) > 90) { V.rt = s.k - (V.direct ? 1 : V.delai); V.evK = Math.min(V.evK, s.k - 1); if (V.evK < V.rt - 1) V.evK = V.rt - 1; }
    };

    /* ---------- particules ---------- */
    function part(o) { if (V.parts.length < 900) V.parts.push(o); return o; }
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
    function couleur(slot) { var i = V.infos[slot]; return M.COULEURS[i ? i.c : slot % M.COULEURS.length]; }
    function nom(slot) { var i = V.infos[slot]; return i ? i.nom : '?'; }
    V.couleur = couleur;

    /* ---------- évènements ---------- */
    var NOMS_ITEMS = M.ITEMS.map(function (k) { return M.ARMES[k] ? M.ARMES[k].nom : (M.NOMS_BONUS[k] || 'Caisse'); });
    function joueurVue(slot) { var v = V.vueCourante; if (!v) return null; for (var i = 0; i < v.P.length; i++) if (v.P[i].slot === slot) return v.P[i]; return null; }
    function traite(e) {
      var k = e[0], p, c;
      switch (k) {
        case 'bip': texte(W / 2, H / 2 - 40, String(e[1]), '#fff', 110, 45); Son.jouer('bip'); break;
        case 'go': texte(W / 2, H / 2 - 40, 'BASTON !', '#ffd23f', 96, 60); Son.jouer('go'); V.secoue(8); break;
        case 'saut': poussiere(e[3], e[4], e[2] === 1 ? 5 : 8); Son.jouer(e[2] === 1 ? 'saut' : e[2] === 2 ? 'mur' : 'saut2', e[3]); if (e[2] === 3) anneau(e[3], e[4], 22, 'rgba(255,255,255,.7)'); break;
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
          var cause = ['', ' est tombé·e', ' a fondu', ' a fait plouf'][e[6]] || '';
          V.feed.push({ t: 0, tueur: e[7], victime: e[1], cause: e[6] });
          if (V.feed.length > 5) V.feed.shift();
          if (e[6] === 2) fumee(e[2], Math.min(e[3], H - 30), 14, 'rgba(255,140,60,', 1.5);
          if (e[6] === 3) for (var s = 0; s < 20; s++) part({ k: 'encre', x: e[2], y: 690, vx: rnd(-200, 200), vy: rnd(-600, -200), life: 0, max: 50, col: '#bfe9ff', r: rnd(2, 5), g: 1 });
          if (e[7] >= 0 && e[7] === V.moi) texte(e[2], e[3] - 90, 'K.O. !', '#ffd23f', 40, 70);
          if (cause && e[7] < 0) texte(e[2], Math.min(e[3], H - 40) - 80, nom(e[1]) + cause, '#fff', 20, 70);
          break;
        case 'tir':
          var a = e[4] / 100, x = e[2], y = e[3];
          part({ k: 'flash', x: x, y: y, vx: 0, vy: 0, life: 0, max: 5, r: e[1] === 3 || e[1] === 5 ? 26 : 16, a: a, g: 0, col: e[1] === 6 ? '#7df9ff' : '#ffe9a3' });
          if (e[1] <= 4) part({ k: 'douille', x: x - Math.cos(a) * 14, y: y, vx: -Math.cos(a) * 120 + rnd(-40, 40), vy: rnd(-320, -200), life: 0, max: 60, rot: 0, vr: 0.4, g: 1, col: '#ffcf5c' });
          if (e[1] === 3) fumee(x, y, 6);
          if (e[1] === 5) fumee(x, y, 8);
          Son.jouer('tir' + e[1], x);
          V.secoue([0, 1.5, 0.8, 7, 9, 6, 6][e[1]]);
          an(e[5]).recul = [0, 5, 3, 9, 10, 8, 6][e[1]];
          break;
        case 'rayon':
          var pts = e.slice(3);
          V.rayons.push({ pts: pts, type: e[1], col: couleur(e[2]), life: 0, max: e[1] === 2 ? 16 : 12 });
          for (var i = 2; i < pts.length; i += 2) etincelles(pts[i], pts[i + 1], 6, e[1] === 2 ? '#7df9ff' : '#fff', 300);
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
          V.secoue(18); V.flash = Math.max(V.flash, 0.35);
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
          var nomI = e[4] ? M.NOMS_BONUS.serpent : NOMS_ITEMS[e[3]] || '?';
          texte(e[1], e[2] - 50, nomI, e[4] ? '#7bf1a8' : '#fff', 20, 55);
          Son.jouer('ouvre', e[1]);
          if (e[4]) Son.jouer('morsure', e[1]);
          break;
        case 'prend':
          p = joueurVue(e[1]);
          var kItem = M.ITEMS[e[2]];
          if (p) texte(p.x, p.y - 92, (NOMS_ITEMS[e[2]] || '').toUpperCase() + ' !', M.ARMES[kItem] ? '#ffd23f' : '#7bf1a8', 22, 60);
          Son.jouer(M.ARMES[kItem] ? 'prend' : 'bonus', p ? p.x : undefined);
          if (p && !M.ARMES[kItem]) anneau(p.x, p.y - 30, 40, '#7bf1a8');
          break;
        case 'clic': p = joueurVue(e[1]); Son.jouer('clic'); if (p) texte(p.x, p.y - 80, 'vide !', '#ffb4c4', 16, 40); break;
        case 'attrape': Son.jouer('prend'); break;
        case 'colle': Son.jouer('colle', e[1]); encre(e[1], e[2], '#ff5fd2', 5, null, 140, 0); break;
        case 'tic': Son.jouer('tic', e[1], 0.6); break;
        case 'arme': Son.jouer('arme', e[1]); break;
        case 'bipmine': Son.jouer('bipmine', e[1]); break;
        case 'morsure': Son.jouer('morsure', e[1]); texte(e[1], e[2] - 40, 'Sss !', '#7bf1a8', 18, 30); break;
        case 'pouf': fumee(e[1], e[2], 8); Son.jouer('pouf', e[1]); break;
        case 'bris': debris(e[1], e[2], 10, '#d8f4ff', 300); Son.jouer('bris', e[1]); break;
        case 'pics': etincelles(e[1], e[2], 10, '#fff', 260); Son.jouer('pics', e[1]); break;
        case 'cloche': Son.jouer('cloche', e[1]); V.secoue(10); etincelles(e[1], e[2], 14, '#ffe28a', 400); break;
        case 'bouclier': p = joueurVue(e[1]); Son.jouer('bouclier'); if (p) anneau(p.x, p.y - 30, e[2] ? 50 : 38, '#7df9ff'); break;
        case 'vent': Son.jouer('vent'); V.annonces.push({ t: e[1] > 0 ? 'RAFALE →' : '← RAFALE', life: 0, max: 100, col: '#bde0ff' }); break;
        case 'annonce': Son.jouer('annonce'); V.annonces.push({ t: e[1] === 1 ? 'LA LAVE MONTE !' : 'MORT SUBITE !', life: 0, max: 130, col: e[1] === 1 ? '#ffb347' : '#ff4d6d' }); V.secoue(8); break;
        case 'alerte': Son.jouer('alerte', e[1]); break;
      }
    }
    function an(slot) {
      var a = V.anim[slot];
      if (!a) a = V.anim[slot] = { phase: 0, flash: 0, recul: 0, choc: 0, trace: [], echarpe: null, cligne: rnd(60, 200), squash: 0, solAvant: true };
      return a;
    }

    /* ---------- pantin (ragdoll) en Verlet ---------- */
    var OS = [[0, 1, 10], [1, 2, 20], [1, 3, 12], [3, 4, 12], [1, 5, 12], [5, 6, 12], [2, 7, 14], [7, 8, 14], [2, 9, 14], [9, 10, 14], [0, 2, 30], [7, 9, 0], [3, 5, 0]];
    function creeRagdoll(p, vx, vy, col, cause) {
      var j = pose(p, an(p.slot), 0);
      var pts = [j.tete, j.cou, j.hanche, j.coudeA, j.mainA, j.coudeB, j.mainB, j.genouA, j.piedA, j.genouB, j.piedB].map(function (q, i) {
        var dvx = vx / 60 * (1 + (i === 0 ? 0.4 : 0)) + rnd(-1.5, 1.5), dvy = vy / 60 + rnd(-1.5, 1.5) - (i < 2 ? 2 : 0);
        return { x: q[0], y: q[1], px: q[0] - dvx, py: q[1] - dvy };
      });
      return { pts: pts, col: col, life: 0, max: 260, cause: cause, slot: p.slot, w: p.w };
    }
    function pasRagdoll(r, dt) {
      r.life++;
      var g = 2300 * (V.A.grav || 1) * dt * dt, vue = V.vueCourante;
      r.pts.forEach(function (q) {
        var vx = (q.x - q.px) * 0.995, vy = (q.y - q.py) * 0.995;
        q.px = q.x; q.py = q.y;
        q.x += vx; q.y += vy + g;
      });
      for (var it = 0; it < 4; it++) {
        OS.forEach(function (o) {
          if (!o[2]) return;
          var a = r.pts[o[0]], b = r.pts[o[1]], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.01, f = (d - o[2]) / d * 0.5;
          if (o[0] === 0 && o[1] === 2 && d > o[2] * 0.8) return;
          a.x += dx * f; a.y += dy * f; b.x -= dx * f; b.y -= dy * f;
        });
        r.pts.forEach(function (q, i) {
          var rad = i === 0 ? 8 : 2;
          if (vue && vue.sol) for (var k = 0; k < vue.sol.length; k++) {
            var s = vue.sol[k];
            if (q.x > s.x && q.x < s.x + s.w && q.y + rad > s.y && q.y + rad < s.y + Math.min(s.h, 24) && q.py + rad <= s.y + 6) {
              q.y = s.y - rad; var fr = q.x - q.px; q.px = q.x - fr * 0.7; q.py = q.y + (q.y - q.py) * 0.3; q.x += s.dx || 0;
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
      // yeux en croix
      ctx.strokeStyle = NOIR; ctx.lineWidth = 1.8;
      [-3.5, 3.5].forEach(function (o) { var ex = P[0].x + o, ey = P[0].y - 1; ctx.beginPath(); ctx.moveTo(ex - 2, ey - 2); ctx.lineTo(ex + 2, ey + 2); ctx.moveTo(ex + 2, ey - 2); ctx.lineTo(ex - 2, ey + 2); ctx.stroke(); });
      ctx.restore();
    }

    /* ---------- pose d'un bonhomme ---------- */
    function pose(p, a, dt) {
      var f = p.face, sp = Math.abs(p.vx), x = p.x, y = p.y;
      if (p.sol && sp > 30) a.phase += sp * dt * 0.05;
      var lean = p.sol ? clamp(p.vx / 340, -1, 1) * 5 : clamp(p.vx / 450, -1, 1) * 4;
      var bob = p.sol && sp > 40 ? Math.abs(Math.sin(a.phase)) * 2.5 : Math.sin(V.t * 2.2 + (+p.slot || 3)) * 0.7;
      var sq = a.squash || 0;
      var hanche = [x + lean * 0.3, y - 27 + bob * 0.5 + sq * 6];
      var cou = [x + lean, y - 47 + bob + sq * 8];
      if (a.choc > 0) { cou[0] -= f * a.choc * 6; }
      var tete = [cou[0] + lean * 0.25 + f * 0.8, cou[1] - 10];
      var pieds = [], i;
      for (i = 0; i < 2; i++) {
        var fx, fy;
        if (p.sol) {
          if (sp > 30) { var ph = a.phase + i * Math.PI, sg = p.vx > 0 ? 1 : -1; fx = x + sg * Math.sin(ph) * 13; fy = y - Math.max(0, -Math.cos(ph)) * 9; }
          else { fx = x + (i ? 6 : -6); fy = y; }
        } else if (p.glisse) { fx = x + p.mur * 9; fy = y - (i ? 4 : 16); }
        else if (p.vy < 0) { fx = x + (i ? 9 : -5) * f - p.vx * 0.012; fy = y - (i ? 6 : 13); }
        else { fx = x + (i ? 7 : -7) * f * 0.8 - p.vx * 0.01; fy = y - (i ? 1 : 5); }
        pieds.push(ik(hanche[0], hanche[1], fx, fy, 14, 14, -f));
      }
      var ep = [cou[0], cou[1] + 3], mains = [], ca = Math.cos(p.aim), sa = Math.sin(p.aim), lame = null;
      var rec = a.recul || 0;
      var arme = p.w;
      if (arme && !M.ARMES[arme].melee) {
        var dist = arme === 'grenades' || arme === 'collante' || arme === 'mines' ? 16 : 19;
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
      } else if (p.frappe > 0) {
        var pg = (16 - p.frappe) / 16, ext = pg < 0.3 ? pg / 0.3 : 1 - (pg - 0.3) / 0.7;
        var poing = [ep[0] + ca * (6 + 20 * ext), ep[1] + sa * (6 + 20 * ext)];
        var garde = [ep[0] + ca * 8 + f * 2, ep[1] + sa * 8 + 8];
        if (p.bras) mains.push(poing, garde); else mains.push(garde, poing);
      } else if (!p.sol) {
        var fl = Math.sin(V.t * 14 + (+p.slot || 3)) * 4;
        mains.push([ep[0] - 14 * f, ep[1] - 8 + fl], [ep[0] + 13 * f, ep[1] - 12 - fl]);
      } else {
        var bal = sp > 30 ? Math.sin(a.phase) * 9 * (p.vx > 0 ? 1 : -1) : 0;
        mains.push([ep[0] + bal + 3 * f, ep[1] + 20], [ep[0] - bal - 2 * f, ep[1] + 20]);
      }
      var bras = mains.map(function (m) { return ik(ep[0], ep[1], m[0], m[1], 12, 12, f * (arme ? 1 : 1)); });
      return { tete: tete, cou: cou, hanche: hanche, ep: ep, coudeA: [bras[0][0], bras[0][1]], mainA: [bras[0][2], bras[0][3]], coudeB: [bras[1][0], bras[1][1]], mainB: [bras[1][2], bras[1][3]],
        genouA: [pieds[0][0], pieds[0][1]], piedA: [pieds[0][2], pieds[0][3]], genouB: [pieds[1][0], pieds[1][1]], piedB: [pieds[1][2], pieds[1][3]], lame: lame };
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
        case 'jetpack': g.fillStyle = '#9aa3b8'; g.fillRect(-9, -12, 8, 22); g.fillRect(1, -12, 8, 22); g.fillStyle = '#ff8c42'; g.beginPath(); g.moveTo(-8, 10); g.lineTo(-5, 18); g.lineTo(-2, 10); g.moveTo(2, 10); g.lineTo(5, 18); g.lineTo(8, 10); g.fill(); break;
        case 'bouclier': g.strokeStyle = '#7df9ff'; g.lineWidth = 3; g.fillStyle = 'rgba(125,249,255,.3)'; g.beginPath(); g.arc(0, 0, 12, 0, TAU); g.fill(); g.stroke(); break;
        case 'soin': g.fillStyle = '#fff'; g.fillRect(-11, -11, 22, 22); g.fillStyle = '#ff4d6d'; g.fillRect(-3, -8, 6, 16); g.fillRect(-8, -3, 16, 6); break;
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
      }
      g.restore();
    }
    V.dessineChapeau = dessineChapeau;

    function dessineBonhomme(p, a, dt, moi) {
      var j = pose(p, a, dt), info = V.infos[p.slot] || { c: p.slot, h: 0, nom: '?' };
      var col = M.COULEURS[info.c % M.COULEURS.length], f = p.face;
      var blanc = a.flash > 0;
      var trait = blanc ? '#ffffff' : col;
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      if (p.invu && (V.t * 20 | 0) % 2) ctx.globalAlpha = 0.5;
      // jetpack dans le dos
      if (p.jet > 0) {
        ctx.save(); ctx.translate(j.cou[0] - f * 8, j.cou[1] + 12); dessineArme(ctx, 'jetpack', false);
        if (p.pousse) { for (var fl = 0; fl < 2; fl++) part({ k: 'feu', x: j.cou[0] - f * 8 + rnd(-5, 5), y: j.cou[1] + 30, vx: rnd(-40, 40), vy: rnd(200, 400), life: 0, max: 12, r: rnd(3, 6), g: 0 }); }
        ctx.restore();
      }
      // lueur de charge laser
      if (p.charge) { ctx.save(); ctx.globalAlpha = 0.5 + Math.sin(V.t * 40) * 0.3; ctx.fillStyle = '#7df9ff'; ctx.beginPath(); ctx.arc(j.mainA[0], j.mainA[1], 10 + Math.random() * 5, 0, TAU); ctx.fill(); ctx.restore(); }
      // traîne du katana / marteau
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
      // bras arrière, jambes, corps
      var segs = [[j.ep, j.coudeB, j.mainB], [j.hanche, j.genouA, j.piedA], [j.hanche, j.genouB, j.piedB], [j.cou, j.hanche]];
      [[NOIR, 8.5], [trait, 5]].forEach(function (st, n) {
        ctx.strokeStyle = n && !blanc ? fonce(col, 0.82) : st[0]; ctx.lineWidth = st[1];
        ctx.beginPath(); ctx.moveTo(j.ep[0], j.ep[1]); ctx.lineTo(j.coudeB[0], j.coudeB[1]); ctx.lineTo(j.mainB[0], j.mainB[1]); ctx.stroke();
        ctx.strokeStyle = st[0] === NOIR ? NOIR : trait;
        ctx.beginPath();
        segs.slice(1).forEach(function (s) { ctx.moveTo(s[0][0], s[0][1]); for (var i = 1; i < s.length; i++) ctx.lineTo(s[i][0], s[i][1]); });
        ctx.stroke();
      });
      // tête
      ctx.fillStyle = trait; ctx.strokeStyle = NOIR; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(j.tete[0], j.tete[1], 9.5, 0, TAU); ctx.fill(); ctx.stroke();
      // yeux qui regardent la visée
      var ex = Math.cos(p.aim) * 2.2, ey = Math.sin(p.aim) * 1.8;
      a.cligne -= 1;
      var ferme = a.cligne < 0; if (a.cligne < -6) a.cligne = rnd(90, 260);
      for (var o = -1; o <= 1; o += 2) {
        var cx = j.tete[0] + o * 3.6 + f * 1.4, cy = j.tete[1] - 1;
        if (ferme || p.stun) { ctx.strokeStyle = NOIR; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(cx - 2, cy + ey); ctx.lineTo(cx + 2, cy + ey); ctx.stroke(); }
        else { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx, cy, 2.9, 0, TAU); ctx.fill(); ctx.fillStyle = NOIR; ctx.beginPath(); ctx.arc(cx + ex * 0.6, cy + ey * 0.6, 1.5, 0, TAU); ctx.fill(); }
      }
      if (info.h) dessineChapeau(ctx, info.h, j.tete[0], j.tete[1], f, col);
      // arme en main
      if (p.w) {
        var ang = j.lame !== null ? j.lame : p.aim;
        ctx.save(); ctx.translate(j.mainA[0], j.mainA[1]); ctx.rotate(ang);
        dessineArme(ctx, p.w, Math.cos(ang) < 0 && j.lame === null);
        ctx.restore();
      }
      // bras avant
      [[NOIR, 8.5], [trait, 5]].forEach(function (st) {
        ctx.strokeStyle = st[0]; ctx.lineWidth = st[1];
        ctx.beginPath(); ctx.moveTo(j.ep[0], j.ep[1]); ctx.lineTo(j.coudeA[0], j.coudeA[1]); ctx.lineTo(j.mainA[0], j.mainA[1]); ctx.stroke();
      });
      ctx.globalAlpha = 1;
      // bouclier
      if (p.bou > 0) {
        ctx.save(); ctx.strokeStyle = 'rgba(125,249,255,.85)'; ctx.fillStyle = 'rgba(125,249,255,.12)'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(p.x, p.y - 30, 40 + Math.sin(V.t * 6) * 2, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore();
      }
      if (p.stun && !p.sol) { /* rien */ }
      // nom + vie
      if (V.hud) {
        var ny = j.tete[1] - (info.h ? 34 : 24);
        ctx.font = '800 13px ' + POLICE; ctx.textAlign = 'center';
        ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(8,5,14,.85)'; ctx.strokeText(info.nom, p.x, ny);
        ctx.fillStyle = moi ? '#fff' : col; ctx.fillText(info.nom, p.x, ny);
        if (moi) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(p.x - 5, ny - 18); ctx.lineTo(p.x + 5, ny - 18); ctx.lineTo(p.x, ny - 12); ctx.fill(); }
        var hp = clamp(p.hp, 0, 100);
        ctx.fillStyle = 'rgba(8,5,14,.75)'; ctx.fillRect(p.x - 17, ny + 4, 34, 5);
        ctx.fillStyle = hp > 50 ? '#7bf1a8' : hp > 25 ? '#ffd23f' : '#ff4d6d'; ctx.fillRect(p.x - 16, ny + 5, 32 * hp / 100, 3);
        if (p.w && p.am > 0) { ctx.font = '800 11px ' + POLICE; ctx.fillStyle = '#ffe28a'; ctx.fillText(p.am, p.x + 26, ny + 9); }
        if (p.jet > 0) { ctx.fillStyle = '#ff8c42'; ctx.fillRect(p.x - 16, ny + 10, 32 * Math.min(1, p.jet / 300), 2); }
      }
      if (a.flash > 0) a.flash--;
      a.choc *= 0.85; a.recul *= 0.75;
      return j;
    }

    /* ---------- projectiles et objets ---------- */
    function dessineProj(q) {
      var k = M.PROJ[q[1]], x = q[2], y = q[3], r = q[4] / 100;
      ctx.save(); ctx.translate(x, y);
      switch (k) {
        case 'balle': ctx.rotate(r); ctx.strokeStyle = '#fff6c2'; ctx.lineWidth = 3; ctx.shadowColor = '#ffd23f'; ctx.shadowBlur = 8; ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(2, 0); ctx.stroke(); break;
        case 'plomb': ctx.rotate(r); ctx.strokeStyle = '#ffd08a'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(1, 0); ctx.stroke(); break;
        case 'roquette': ctx.rotate(r); ctx.fillStyle = '#d9dde8'; ctx.fillRect(-12, -4, 18, 8); ctx.fillStyle = '#ff4d6d'; ctx.beginPath(); ctx.moveTo(6, -4); ctx.lineTo(13, 0); ctx.lineTo(6, 4); ctx.fill(); ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.moveTo(-12, -4); ctx.lineTo(-22 - Math.random() * 8, 0); ctx.lineTo(-12, 4); ctx.fill(); break;
        case 'grenade': ctx.fillStyle = '#3f6b3a'; ctx.strokeStyle = NOIR; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 7, 0, TAU); ctx.fill(); ctx.stroke(); if ((V.t * 8 | 0) % 2) { ctx.fillStyle = '#ff4d6d'; ctx.beginPath(); ctx.arc(0, -7, 2.5, 0, TAU); ctx.fill(); } break;
        case 'collante': ctx.fillStyle = '#ff5fd2'; ctx.shadowColor = '#ff5fd2'; ctx.shadowBlur = (V.t * 10 | 0) % 2 ? 16 : 4; ctx.beginPath(); ctx.arc(0, 0, 7.5, 0, TAU); ctx.fill(); break;
        case 'mine': ctx.fillStyle = '#4a4e5e'; ctx.strokeStyle = NOIR; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, -3, 11, 5, 0, Math.PI, 0); ctx.fill(); ctx.stroke(); ctx.fillRect(-12, -3, 24, 3);
          ctx.fillStyle = q[6] === 2 ? '#ff4d6d' : q[6] === 1 ? ((V.t * 2 | 0) % 2 ? '#7bf1a8' : '#2b6a3f') : '#888'; ctx.beginPath(); ctx.arc(0, -8, 2.5, 0, TAU); ctx.fill(); break;
        case 'boomerang': ctx.rotate(V.t * 25); dessineArme(ctx, 'boomerang', false); break;
        case 'arme': ctx.rotate(r); dessineArme(ctx, M.LA[q[6] - 1], false); break;
        case 'serpent':
          var f = q[6] || 1; ctx.scale(f, 1);
          ctx.strokeStyle = NOIR; ctx.lineWidth = 9; ctx.lineCap = 'round';
          var pts = []; for (var i = 0; i < 8; i++) pts.push([-i * 5, -4 + Math.sin(V.t * 14 + i) * 3]);
          [[NOIR, 9], ['#5ee07a', 6]].forEach(function (st) { ctx.strokeStyle = st[0]; ctx.lineWidth = st[1]; ctx.beginPath(); pts.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }); ctx.stroke(); });
          ctx.fillStyle = '#5ee07a'; ctx.beginPath(); ctx.arc(3, -6, 6, 0, TAU); ctx.fill(); ctx.stroke();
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
      var A = V.A, i;
      // plateformes mobiles
      (A.m || []).forEach(function (pm) {
        var p = AL.posMobile(pm, t);
        dessinePlateforme(ctx, [p[0], p[1], pm.l, pm.h], A, false, !!A.glace);
        ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(p[0] + pm.l / 2 - 10, p[1] + pm.h - 4, 20, 3);
      });
      // blocs cassables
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
      // pics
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
      // boulet de démolition
      if (A.boulet) {
        var bl = AL.posBoulet(A.boulet, t);
        ctx.strokeStyle = '#2a2a33'; ctx.lineWidth = 4; ctx.setLineDash([8, 5]);
        ctx.beginPath(); ctx.moveTo(A.boulet.px, A.boulet.py); ctx.lineTo(bl[0], bl[1]); ctx.stroke(); ctx.setLineDash([]);
        var gr = ctx.createRadialGradient(bl[0] - 10, bl[1] - 10, 4, bl[0], bl[1], A.boulet.r);
        gr.addColorStop(0, '#6b6b7a'); gr.addColorStop(1, '#1d1d24');
        ctx.fillStyle = gr; ctx.strokeStyle = NOIR; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(bl[0], bl[1], A.boulet.r, 0, TAU); ctx.fill(); ctx.stroke();
      }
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

    /* ---------- particules : mise à jour + dessin ---------- */
    function pasParts(dt, vue) {
      var g = 2300 * dt, vent = vue && vue.vt ? vue.vt : 0;
      for (var i = V.parts.length - 1; i >= 0; i--) {
        var p = V.parts[i];
        p.life++;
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
        }
      }
    }
    V.confettis = function (n, cols) {
      for (var i = 0; i < n; i++) part({ k: 'confetti', x: rnd(0, W), y: rnd(-200, -10), vx: rnd(-80, 80), vy: rnd(50, 250), life: 0, max: rnd(150, 240), col: cols[i % cols.length], rot: rnd(0, TAU), vr: rnd(-0.2, 0.2), g: 0.06 });
    };

    /* ---------- interpolation ---------- */
    function etatInterpole() {
      var b = V.buf;
      if (!b.length) return null;
      var A = b[0], B = b[0];
      for (var i = 0; i < b.length; i++) { if (b[i].k <= V.rt) A = b[i]; if (b[i].k >= V.rt) { B = b[i]; break; } B = b[i]; }
      if (B.k < A.k) B = A;
      var al = B.k > A.k ? clamp((V.rt - A.k) / (B.k - A.k), 0, 1) : 0;
      var P = B.P.map(function (pb) {
        var pa = null; for (var j = 0; j < A.P.length; j++) if (A.P[j].slot === pb.slot) { pa = A.P[j]; break; }
        if (!pa || !pa.vivant || Math.abs(pa.x - pb.x) > 150 || Math.abs(pa.y - pb.y) > 150) return pb;
        var o = {}; for (var kk in pb) o[kk] = pb[kk];
        o.x = lerp(pa.x, pb.x, al); o.y = lerp(pa.y, pb.y, al); o.vx = lerp(pa.vx, pb.vx, al); o.vy = lerp(pa.vy, pb.vy, al); o.aim = lerpA(pa.aim, pb.aim, al);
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
      var t = lerp(A.k, B.k, al);
      var vue = { k: B.k, t: t, P: P, q: interpListe(A.q, B.q, true), it: interpListe(A.it, B.it, false), b: B.b, lv: B.lv !== undefined ? lerp(A.lv !== undefined ? A.lv : B.lv, B.lv, al) : undefined, vt: B.vt, ms: B.ms, dc: B.dc, sl: B.sl, f: B.f, ts: B.ts };
      // solides au tick rendu (pour pantins et particules)
      var sol = [];
      V.A.s.forEach(function (s) { sol.push({ x: s[0], y: s[1], w: s[2], h: s[3], u: (s[4] || '').indexOf('u') >= 0, dx: 0 }); });
      (V.A.m || []).forEach(function (pm) { var p = AL.posMobile(pm, t), q = AL.posMobile(pm, t - 1); sol.push({ x: p[0], y: p[1], w: pm.l, h: pm.h, u: false, dx: p[0] - q[0] }); });
      (V.A.b || []).forEach(function (bb, idx) { if (!vue.b || vue.b[idx] !== '0') sol.push({ x: bb[0], y: bb[1], w: bb[2], h: bb[3], u: false, dx: 0 }); });
      vue.sol = sol;
      return vue;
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
        if (V.rt > dernier.k) V.rt = dernier.k;
        // évènements arrivés à échéance
        for (var i = 0; i < b.length; i++) {
          var s = b[i];
          if (s.k > V.evK && s.k <= V.rt + 0.5) { V.evK = s.k; if (s.ev) s.ev.forEach(function (e) { try { traite(e); } catch (err) { /* */ } }); }
        }
      }
      var vue = etatInterpole();
      V.vueCourante = vue;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = V.A.ciel[0]; ctx.fillRect(0, 0, canvas.width, canvas.height);
      // caméra
      var zc = 1, fx = W / 2, fy = H / 2;
      if (vue && vue.sl && vue.f) { zc = 1.45; fx = vue.f[0]; fy = vue.f[1]; }
      else if (vue && V.cameraAuto) {
        var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, nv = 0;
        vue.P.forEach(function (p) { if (!p.vivant || p.y > H + 50 || p.y < -200) return; nv++; x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y - 60); y1 = Math.max(y1, p.y); });
        if (nv) { zc = clamp(Math.min(W / (x1 - x0 + 520), H / (y1 - y0 + 360)), 1, V.zoomMax); fx = (x0 + x1) / 2; fy = (y0 + y1) / 2; }
      }
      V.zoom += (zc - V.zoom) * 0.05; V.zx += (fx - V.zx) * 0.06; V.zy += (fy - V.zy) * 0.06;
      V.camX = clamp(V.zx, W / (2 * V.zoom), W - W / (2 * V.zoom)); V.camY = clamp(V.zy, H / (2 * V.zoom), H - H / (2 * V.zoom));
      var sh = V.secousse; V.secousse *= 0.86; if (V.secousse < 0.3) V.secousse = 0;
      var e = V.echelle;
      ctx.setTransform(e, 0, 0, e, V.ox, V.oy);
      ctx.translate(rnd(-sh, sh), rnd(-sh, sh));
      if (V.zoom > 1.001) {
        var z = V.zoom, cx = V.camX, cy = V.camY;
        ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-cx, -cy);
      }
      // fond étendu aux bords (écrans larges)
      ctx.drawImage(V.fond, -W, 0, W, H); ctx.drawImage(V.fond, W, 0, W, H);
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(-W, 0, W, H); ctx.fillRect(W, 0, W, H);
      ctx.drawImage(V.fond, 0, 0);
      // ciel animé
      V.neige.forEach(function (n) {
        if (V.A.cle === 'banquise') { n[1] += n[2] * 40 * dt; n[0] += Math.sin(V.t + n[3]) * 0.3 + (vue && vue.vt ? vue.vt * dt * 0.05 : 0); if (n[1] > H) { n[1] = -5; n[0] = rnd(0, W); } ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fillRect(n[0], n[1], n[2] * 2, n[2] * 2); }
        else { ctx.fillStyle = 'rgba(255,255,255,' + (0.3 + Math.sin(V.t * 2 + n[3]) * 0.3) + ')'; ctx.fillRect(n[0], n[1], n[2], n[2]); }
      });
      if (vue && vue.vt) {
        ctx.strokeStyle = 'rgba(220,235,255,.35)'; ctx.lineWidth = 2;
        for (var w = 0; w < 14; w++) { var wx = ((V.t * vue.vt * 0.9 + w * 211) % (W + 200) + W + 200) % (W + 200) - 100, wy = (w * 97) % H; ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx - vue.vt * 0.08, wy); ctx.stroke(); }
      }
      if (!vue) { dessineTextes(dt); return; }
      ctx.drawImage(V.deco, 0, 0);
      dessineMonde(vue, vue.t);
      vue.it.forEach(dessineItem);
      // pantins
      for (i = V.ragdolls.length - 1; i >= 0; i--) { var r = V.ragdolls[i]; pasRagdoll(r, dt); dessineRagdoll(r); if (r.life > r.max) V.ragdolls.splice(i, 1); }
      // joueurs
      var joints = {};
      vue.P.forEach(function (p) {
        if (!p.vivant) return;
        var a = an(p.slot);
        var q = p;
        if (p.slot === V.moi && V.pred) { var pr = V.pred(p, vue); if (pr) q = pr; }
        // écrasement à l'atterrissage
        if (q.sol && !a.solAvant) a.squash = 1; a.solAvant = q.sol; a.squash *= 0.8;
        joints[p.slot] = dessineBonhomme(q, a, dt, p.slot === V.moi);
        if (p.slot === V.moi) V.posMoi = [q.x, q.y - 42];
      });
      vue.q.forEach(dessineProj);
      pasParts(dt, vue);
      dessineParts();
      // rayons
      for (i = V.rayons.length - 1; i >= 0; i--) {
        var ry = V.rayons[i], f = ry.life / ry.max;
        ctx.save(); ctx.lineCap = 'round';
        var pts = ry.pts;
        [[ry.type === 2 ? '#7df9ff' : '#fff6c2', ry.type === 2 ? 12 : 7, 0.35], [ry.type === 2 ? '#ffffff' : '#ffffff', ry.type === 2 ? 4 : 2, 1]].forEach(function (st) {
          ctx.strokeStyle = st[0]; ctx.lineWidth = st[1] * (1 - f); ctx.globalAlpha = st[2] * (1 - f);
          ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (var k = 2; k < pts.length; k += 2) ctx.lineTo(pts[k], pts[k + 1]); ctx.stroke();
        });
        ctx.restore();
        if (++ry.life > ry.max) V.rayons.splice(i, 1);
      }
      dessineLave(vue.lv);
      dessineEau();
      dessineTextes(dt);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (V.flash > 0) { ctx.fillStyle = 'rgba(255,255,255,' + V.flash + ')'; ctx.fillRect(0, 0, canvas.width, canvas.height); V.flash *= 0.8; if (V.flash < 0.02) V.flash = 0; }
      if (vue.sl) { ctx.fillStyle = 'rgba(10,0,20,.18)'; ctx.fillRect(0, 0, canvas.width, canvas.height); }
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
        ctx.save(); ctx.translate(W / 2, 150); var sc = a.life < 10 ? 0.5 + a.life / 20 : 1; ctx.scale(sc, sc); ctx.rotate(-0.04);
        ctx.globalAlpha = Math.min(1, (1 - fa) * 3);
        ctx.font = '900 52px ' + POLICE; ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(8,5,14,.9)'; ctx.strokeText(a.t, 0, 0); ctx.fillStyle = a.col; ctx.fillText(a.t, 0, 0);
        ctx.restore();
        if (++a.life > a.max) V.annonces.splice(i, 1);
      }
    }
    function dessineHud(vue) {
      var e = V.echelle, s = Math.max(0.6, Math.min(1.2, e * 1.05));
      ctx.save(); ctx.translate(V.ox, V.oy); ctx.scale(s, s);
      var largeur = canvas.width / s - V.ox * 2 / s;
      // tableau des scores en haut
      var ids = vue.P.map(function (p) { return p.slot; });
      var lw = 92, x0 = (W * e / s - ids.length * lw) / 2;
      ctx.font = '800 13px ' + POLICE; ctx.textAlign = 'left';
      ids.forEach(function (slot, i) {
        var p = vue.P[i], x = x0 + i * lw, y = 8, col = couleur(slot), info = V.infos[slot] || {};
        ctx.globalAlpha = p.vivant ? 1 : 0.45;
        ctx.fillStyle = 'rgba(8,5,14,.65)'; rectArrondi(ctx, x, y, lw - 6, 30, 15); ctx.fill();
        if (slot === V.moi) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); }
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x + 15, y + 15, 9, 0, TAU); ctx.fill();
        if (!p.vivant) { ctx.strokeStyle = NOIR; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + 11, y + 11); ctx.lineTo(x + 19, y + 19); ctx.moveTo(x + 19, y + 11); ctx.lineTo(x + 11, y + 19); ctx.stroke(); }
        ctx.fillStyle = '#fff'; ctx.fillText(String(info.nom || '?').slice(0, 7), x + 28, y + 13);
        var sc = V.scores[slot] || 0, obj = V.objectif;
        for (var k = 0; k < Math.min(obj, 10); k++) { ctx.fillStyle = k < sc ? '#ffd23f' : 'rgba(255,255,255,.2)'; ctx.fillRect(x + 28 + k * (Math.min(48, 5.6 * 10) / Math.min(obj, 10)), y + 19, Math.max(2, 48 / Math.min(obj, 10) - 2), 5); }
        ctx.globalAlpha = 1;
      });
      // fil des K.O.
      var fy = 48;
      V.feed.forEach(function (f) {
        f.t++;
        if (f.t > 300) return;
        var a = Math.min(1, (300 - f.t) / 40);
        ctx.globalAlpha = a; ctx.textAlign = 'right'; ctx.font = '800 13px ' + POLICE;
        var txt = f.tueur >= 0 ? nom(f.tueur) + '  ➜  ' + nom(f.victime) : nom(f.victime) + ['  💥', '  ⬇', '  🔥', '  💦'][f.cause];
        var xr = W * e / s - 10;
        var tw = ctx.measureText(txt).width;
        ctx.fillStyle = 'rgba(8,5,14,.6)'; rectArrondi(ctx, xr - tw - 12, fy - 13, tw + 20, 20, 10); ctx.fill();
        if (f.tueur >= 0) { ctx.fillStyle = couleur(f.victime); ctx.fillText(nom(f.victime), xr, fy + 2); var w2 = ctx.measureText('  ➜  ' + nom(f.victime)).width; ctx.fillStyle = '#fff'; ctx.fillText('  ➜  ', xr - ctx.measureText(nom(f.victime)).width, fy + 2); ctx.fillStyle = couleur(f.tueur); ctx.fillText(nom(f.tueur), xr - w2, fy + 2); }
        else { ctx.fillStyle = couleur(f.victime); ctx.fillText(txt, xr, fy + 2); }
        fy += 24; ctx.globalAlpha = 1;
      });
      V.feed = V.feed.filter(function (f) { return f.t <= 300; });
      ctx.restore();
      // bannière de fin de manche
      if (V.banniere) {
        var bn = V.banniere; bn.t = (bn.t || 0) + 1;
        ctx.save(); ctx.translate(V.ox + W * e / 2, V.oy + H * e * 0.42); var k2 = Math.min(1, bn.t / 12); ctx.scale(e * (0.6 + 0.4 * k2), e * (0.6 + 0.4 * k2));
        ctx.globalAlpha = k2;
        ctx.fillStyle = 'rgba(8,5,14,.78)'; rectArrondi(ctx, -330, -70, 660, 140, 28); ctx.fill();
        ctx.strokeStyle = bn.col || '#ffd23f'; ctx.lineWidth = 4; ctx.stroke();
        ctx.textAlign = 'center'; ctx.font = '900 46px ' + POLICE; ctx.fillStyle = bn.col || '#fff'; ctx.fillText(bn.texte, 0, -8);
        ctx.font = '800 20px ' + POLICE; ctx.fillStyle = '#e9ddff'; ctx.fillText(bn.sous || '', 0, 36);
        ctx.restore();
      }
    }
    V.tache = tache;
    /* dessine un bonhomme sur un autre contexte (portraits du salon, aperçu, podium) */
    V.portrait = function (g, p, info, cle) {
      var ancien = ctx, hud = V.hud;
      ctx = g; V.hud = false;
      var s = '_' + cle; V.infos[s] = info; p.slot = s;
      try { dessineBonhomme(p, an(s), 1 / 60, false); } finally { ctx = ancien; V.hud = hud; }
    };
    V.avance = function (dt) { V.t += dt; };
    /* position écran (px CSS) d'un point du monde */
    V.versEcran = function (x, y) {
      var r = canvas.getBoundingClientRect();
      if (V.zoom > 1.001) { x = (x - V.camX) * V.zoom + W / 2; y = (y - V.camY) * V.zoom + H / 2; }
      return { x: r.left + (V.ox + x * V.echelle) / dpr, y: r.top + (V.oy + y * V.echelle) / dpr };
    };
    return V;
  };
})(typeof window !== 'undefined' ? window : this);
