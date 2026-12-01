/* Gravité — rendu Canvas 2D (lueurs additives, textures procédurales) */
'use strict';
(function () {
  const GV = window.GV, S = GV.S;
  const R = GV.R = {};
  let cv, ctx, W = 0, H = 0, dpr = 1;
  const cam = GV.cam = { x: 0, y: 0, z: 1, secousse: 0 };
  let tReel = 0;

  // ---------- utilitaires couleur ----------
  const rgbCache = {};
  function rgb(c) {
    let v = rgbCache[c]; if (v) return v;
    const h = c.replace('#', '');
    v = [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)];
    rgbCache[c] = v; return v;
  }
  function rgba(c, a) { const v = rgb(c); return 'rgba(' + v[0] + ',' + v[1] + ',' + v[2] + ',' + a + ')'; }
  GV.rgba = rgba;
  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h || w; return c; }

  // ---------- sprites ----------
  const glowCache = {};
  function glow(c) {
    let s = glowCache[c]; if (s) return s;
    s = canvas(64); const g = s.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, rgba(c, 1)); gr.addColorStop(0.15, rgba(c, 0.6)); gr.addColorStop(0.4, rgba(c, 0.16));
    gr.addColorStop(0.7, rgba(c, 0.04)); gr.addColorStop(1, rgba(c, 0));
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    glowCache[c] = s; return s;
  }
  GV.glow = glow;
  const ptCache = {};
  function point(c) {
    let s = ptCache[c]; if (s) return s;
    s = canvas(16); const g = s.getContext('2d');
    const gr = g.createRadialGradient(8, 8, 0, 8, 8, 8);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.18, rgba(c, 1)); gr.addColorStop(0.45, rgba(c, 0.4)); gr.addColorStop(1, rgba(c, 0));
    g.fillStyle = gr; g.fillRect(0, 0, 16, 16);
    ptCache[c] = s; return s;
  }
  let flare;
  function creerFlare() {
    flare = canvas(256); const g = flare.getContext('2d');
    g.globalCompositeOperation = 'lighter';
    for (const [w, a] of [[3, 0.9], [9, 0.25]]) {
      let gr = g.createLinearGradient(0, 128, 256, 128);
      gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,' + a + ')'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 128 - w / 2, 256, w);
      gr = g.createLinearGradient(128, 0, 128, 256);
      gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,' + a + ')'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(128 - w / 2, 0, w, 256);
    }
  }

  // ---------- fond : nébuleuse + étoiles en parallaxe ----------
  let neb, couches = [];
  function creerEtoiles() {
    couches = [];
    const rnd = mulberry(1234);
    const defs = [[420, 0.5, 0.3, 0.02], [150, 0.85, 0.5, 0.06], [40, 1.3, 0.75, 0.13]];
    for (const [n, taille, alpha, f] of defs) {
      const c = canvas(512); const g = c.getContext('2d');
      for (let i = 0; i < n; i++) {
        const x = rnd() * 512, y = rnd() * 512, s = taille * (0.5 + rnd());
        const teinte = rnd();
        const col = teinte < 0.15 ? '#ffd9c0' : teinte < 0.3 ? '#c9d8ff' : teinte < 0.36 ? '#f0c0ff' : '#ffffff';
        g.globalAlpha = alpha * (0.4 + rnd() * 0.6);
        if (s > 1.2) { g.drawImage(point(col), x - s * 2, y - s * 2, s * 4, s * 4); }
        else { g.fillStyle = col; g.beginPath(); g.arc(x, y, s, 0, 6.283); g.fill(); }
      }
      couches.push({ c, f });
    }
  }
  function creerNebuleuse() {
    const w = Math.max(2, Math.ceil(W / 3)), h = Math.max(2, Math.ceil(H / 3));
    neb = canvas(w, h); const g = neb.getContext('2d');
    g.fillStyle = '#08050e'; g.fillRect(0, 0, w, h);
    const blobs = [[0.1, 0.0, 0.6, '#a855f7', 0.13], [0.98, 0.15, 0.45, '#ec4899', 0.07], [0.5, 1.15, 0.65, '#6d28d9', 0.12], [0.78, 0.8, 0.3, '#3b82f6', 0.035]];
    for (const [x, y, r, c, a] of blobs) {
      const R = r * Math.max(w, h);
      const gr = g.createRadialGradient(x * w, y * h, 0, x * w, y * h, R);
      gr.addColorStop(0, rgba(c, a)); gr.addColorStop(1, rgba(c, 0));
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    }
  }

  R.init = function (c) {
    cv = c; ctx = cv.getContext('2d', { alpha: false });
    creerFlare(); creerEtoiles(); R.resize();
  };
  R.resize = function () {
    dpr = Math.min(window.devicePixelRatio || 1, GV.mobile ? 1.5 : 2);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    creerNebuleuse();
  };
  R.taille = function () { return { W, H }; };
  R.versEcran = function (x, y) { return [(x - cam.x) * cam.z + W / 2, (y - cam.y) * cam.z + H / 2]; };
  R.versMonde = function (sx, sy) { return [(sx - W / 2) / cam.z + cam.x, (sy - H / 2) / cam.z + cam.y]; };

  // ---------- textures des planètes ----------
  const BLOBS = {
    terre: [['#3f9e5a', 12], ['#c2a76b', 5], ['#2f7d45', 7], ['#6ab0ff', 6]],
    desert: [['#c97a3f', 14], ['#f0b47a', 9], ['#8a4a22', 6]],
    glace: [['#e8f7ff', 16], ['#9cc9ea', 8], ['#ffffff', 4]],
    lave: [['#7a2a14', 14], ['#1c0b08', 10]],
    alien: [['#f472b6', 9], ['#c084fc', 12], ['#4c1d95', 6]],
    roche: [['#8a7f78', 12], ['#5d544d', 10], ['#b8ada3', 6]]
  };
  const BANDES = {
    jupiter: ['#f0dcc0', '#d9b38c', '#b5835a', '#e8c9a0', '#a0603c', '#f5e6d0'],
    saturne: ['#f3e5b5', '#e2cc8e', '#cdb277', '#f7ecc8', '#d8c08a'],
    neptune: ['#3b6fe0', '#5b8ff0', '#2f5cc8', '#7aa6ff', '#2448a8'],
    urane: ['#8fe0e8', '#a9eef3', '#7fd0dc', '#bff5f8'],
    violette: ['#c084fc', '#a855f7', '#f472b6', '#7c3aed', '#f0abfc']
  };
  function texture(b) {
    if (b.tex && b.texLook === b.look + b.type) return b.tex;
    const rnd = mulberry((b.seed * 1000) | 0);
    const gaz = b.type === 'geante';
    const N = gaz ? 128 : b.type === 'asteroide' ? 32 : 64;
    const c = canvas(N); const g = c.getContext('2d');
    const L = GV.LOOKS[b.look] || GV.LOOKS.roche;
    if (b.type === 'asteroide') {
      g.beginPath();
      const k = 9;
      for (let i = 0; i < k; i++) {
        const a = i / k * 6.283, r = N / 2 * (0.62 + rnd() * 0.38);
        const x = N / 2 + Math.cos(a) * r, y = N / 2 + Math.sin(a) * r;
        i ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.closePath(); g.fillStyle = L.c; g.fill();
      g.save(); g.clip();
      for (let i = 0; i < 6; i++) { g.fillStyle = rgba(L.b, 0.6); g.beginPath(); g.arc(rnd() * N, rnd() * N, N * (0.05 + rnd() * 0.1), 0, 6.283); g.fill(); }
      g.restore();
    } else if (gaz) {
      const pal = BANDES[b.look] || BANDES.jupiter;
      const p1 = rnd() * 6, p2 = rnd() * 6, p3 = rnd() * 6, f = 0.6 + rnd() * 0.5;
      for (let y = 0; y < N; y++) {
        const v = (Math.sin(y * 0.11 * f + p1) + Math.sin(y * 0.047 * f + p2) * 0.8 + Math.sin(y * 0.31 * f + p3) * 0.3 + 2.1) / 4.2;
        g.fillStyle = pal[Math.max(0, Math.min(pal.length - 1, (v * pal.length) | 0))];
        g.fillRect(0, y, N, 1);
      }
      // turbulences
      for (let i = 0; i < 40; i++) {
        g.fillStyle = rgba(pal[(rnd() * pal.length) | 0], 0.35);
        const y = rnd() * N, w = N * (0.1 + rnd() * 0.4);
        g.beginPath(); g.ellipse(rnd() * N, y, w, 1 + rnd() * 2.5, 0, 0, 6.283); g.fill();
      }
      if (b.look === 'jupiter' || rnd() < 0.4) {
        g.fillStyle = b.look === 'jupiter' ? 'rgba(190,90,60,0.85)' : 'rgba(255,255,255,0.35)';
        g.beginPath(); g.ellipse(N * (0.3 + rnd() * 0.4), N * (0.55 + rnd() * 0.2), N * 0.1, N * 0.055, 0, 0, 6.283); g.fill();
      }
    } else {
      g.fillStyle = L.b; g.fillRect(0, 0, N, N);
      const bl = BLOBS[b.look] || BLOBS.roche;
      for (const [col, n] of bl) for (let i = 0; i < n; i++) {
        g.fillStyle = rgba(col, 0.75);
        g.beginPath(); g.arc(rnd() * N, rnd() * N, N * (0.05 + rnd() * 0.17), 0, 6.283); g.fill();
      }
      if (b.look === 'lave') {
        g.strokeStyle = 'rgba(255,120,40,0.95)'; g.lineWidth = 1.3;
        for (let i = 0; i < 14; i++) {
          g.beginPath(); let x = rnd() * N, y = rnd() * N; g.moveTo(x, y);
          for (let j = 0; j < 4; j++) { x += (rnd() - 0.5) * 18; y += (rnd() - 0.5) * 18; g.lineTo(x, y); }
          g.stroke();
        }
      }
      if (b.look === 'terre' || b.look === 'glace') {
        g.fillStyle = 'rgba(255,255,255,0.85)';
        g.fillRect(0, 0, N, N * 0.08); g.fillRect(0, N * 0.92, N, N * 0.08);
        g.fillStyle = 'rgba(255,255,255,0.3)';
        for (let i = 0; i < 10; i++) { g.beginPath(); g.ellipse(rnd() * N, rnd() * N, N * 0.15, N * 0.03, rnd(), 0, 6.283); g.fill(); }
      }
      if (b.look === 'roche' || b.look === 'desert') {
        g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 1;
        for (let i = 0; i < 10; i++) { g.beginPath(); g.arc(rnd() * N, rnd() * N, 1 + rnd() * 4, 0, 6.283); g.stroke(); }
      }
    }
    if (b.type !== 'asteroide') {
      g.globalCompositeOperation = 'destination-in';
      g.beginPath(); g.arc(N / 2, N / 2, N / 2, 0, 6.283); g.fill();
    }
    b.tex = c; b.texLook = b.look + b.type;
    return c;
  }

  // ---------- dessins des corps ----------
  function ombrage(x, y, rr, L, alphaMin) {
    // assombrit la face opposée à l'étoile
    const I = Math.min(1, L.I);
    if (I < 0.03) {
      ctx.fillStyle = 'rgba(6,3,14,0.55)';
      ctx.beginPath(); ctx.arc(x, y, rr, 0, 6.283); ctx.fill();
      return;
    }
    const cx = x + L.lx * rr * 0.7, cy = y + L.ly * rr * 0.7;
    const gr = ctx.createRadialGradient(cx, cy, rr * 0.1, cx, cy, rr * 2);
    const d = 0.35 + 0.6 * (1 - I * 0.4);
    gr.addColorStop(0, 'rgba(6,3,14,0)'); gr.addColorStop(0.42, 'rgba(6,3,14,' + (0.1 * d).toFixed(3) + ')');
    gr.addColorStop(0.7, 'rgba(6,3,14,' + (0.8 * d).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(6,3,14,' + Math.min(0.95, d).toFixed(3) + ')');
    ctx.fillStyle = gr;
    ctx.beginPath(); ctx.arc(x, y, rr, 0, 6.283); ctx.fill();
  }

  function anneau(b, rr, devant) {
    const L = GV.LOOKS[b.look] || GV.LOOKS.saturne;
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.tilt); ctx.scale(1, 0.3);
    ctx.beginPath();
    if (devant) ctx.arc(0, 0, rr * 2.05, 0, Math.PI); else ctx.arc(0, 0, rr * 2.05, Math.PI, Math.PI * 2);
    ctx.lineWidth = rr * 0.55; ctx.strokeStyle = rgba(L.atm, 0.42); ctx.stroke();
    ctx.beginPath();
    if (devant) ctx.arc(0, 0, rr * 1.55, 0, Math.PI); else ctx.arc(0, 0, rr * 1.55, Math.PI, Math.PI * 2);
    ctx.lineWidth = rr * 0.22; ctx.strokeStyle = rgba(L.c, 0.5); ctx.stroke();
    ctx.restore();
  }

  function dessinerPlanete(b, z) {
    const L = GV.lumiere(b.x, b.y);
    b._I = L.I;
    const rr = Math.max(b.r, (b.type === 'geante' ? 4.2 : b.type === 'planete' ? 2.8 : 1.3) / z);
    const lk = GV.LOOKS[b.look] || GV.LOOKS.roche;
    const I = Math.min(1.6, L.I);
    // halo : les planètes s'illuminent près des étoiles
    ctx.globalCompositeOperation = 'lighter';
    const ha = 0.12 + 0.45 * Math.min(1, I);
    const hr = rr * (b.type === 'asteroide' ? 3 : 4.2) + 2 / z;
    ctx.globalAlpha = ha;
    ctx.drawImage(glow(lk.atm), b.x - hr, b.y - hr, hr * 2, hr * 2);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    if (rr * z < 2.2) {
      ctx.fillStyle = lk.c;
      ctx.beginPath(); ctx.arc(b.x, b.y, rr, 0, 6.283); ctx.fill();
      return;
    }
    if (b.anneaux) anneau(b, rr, false);
    ctx.drawImage(texture(b), b.x - rr, b.y - rr, rr * 2, rr * 2);
    if (b.type !== 'asteroide') {
      ombrage(b.x, b.y, rr, L);
      // liseré d'atmosphère côté lumière
      if (L.I > 0.03 && rr * z > 4) {
        ctx.globalCompositeOperation = 'lighter';
        const a0 = Math.atan2(L.ly, L.lx);
        ctx.strokeStyle = rgba(lk.atm, 0.25 + 0.4 * Math.min(1, I));
        ctx.lineWidth = Math.max(rr * 0.12, 1 / z);
        ctx.beginPath(); ctx.arc(b.x, b.y, rr * 1.02, a0 - 1.3, a0 + 1.3); ctx.stroke();
        ctx.globalCompositeOperation = 'source-over';
      }
    } else {
      ombrage(b.x, b.y, rr * 0.95, L);
    }
    if (b.anneaux) anneau(b, rr, true);
  }

  function dessinerEtoile(b, z, t) {
    const rr = Math.max(b.r, 5 / z) * (1 + 0.025 * Math.sin(t * 3 + b.seed));
    const c = b.couleur;
    ctx.globalCompositeOperation = 'lighter';
    let R1 = rr * 9;
    ctx.globalAlpha = 0.5; ctx.drawImage(glow(c), b.x - R1, b.y - R1, R1 * 2, R1 * 2);
    R1 = rr * 3.2;
    ctx.globalAlpha = 0.95; ctx.drawImage(glow(c), b.x - R1, b.y - R1, R1 * 2, R1 * 2);
    if (rr * z > 3) {
      const F = rr * 16;
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(0.3 + t * 0.03 + b.seed);
      ctx.globalAlpha = 0.28; ctx.drawImage(flare, -F, -F, F * 2, F * 2);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    const gr = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, rr);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.55, rgba(c, 1)); gr.addColorStop(1, rgba(c, 0.9));
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(b.x, b.y, rr, 0, 6.283); ctx.fill();
  }

  function disqueAccretion(rh, t, seed, avant) {
    const big = rh * 8;
    ctx.save();
    ctx.beginPath(); ctx.rect(-big, avant ? 0 : -big, big * 2, big); ctx.clip();
    ctx.scale(1, 0.34);
    const gr = ctx.createRadialGradient(0, 0, rh * 1.25, 0, 0, rh * 5.2);
    gr.addColorStop(0, 'rgba(255,245,225,0.95)'); gr.addColorStop(0.12, 'rgba(255,190,120,0.85)');
    gr.addColorStop(0.38, 'rgba(244,114,182,0.5)'); gr.addColorStop(0.7, 'rgba(168,85,247,0.2)'); gr.addColorStop(1, 'rgba(168,85,247,0)');
    ctx.fillStyle = gr;
    ctx.beginPath(); ctx.arc(0, 0, rh * 5.2, 0, 6.283); ctx.arc(0, 0, rh * 1.25, 0, 6.283, true); ctx.fill();
    ctx.lineCap = 'round';
    for (let k = 0; k < 7; k++) {
      const ri = rh * (1.5 + k * 0.5);
      const a = t * 3.2 / Math.pow(ri / rh, 1.5) + k * 1.7 + seed;
      ctx.strokeStyle = k < 3 ? 'rgba(255,230,200,0.45)' : 'rgba(250,160,210,0.3)';
      ctx.lineWidth = rh * 0.16;
      ctx.beginPath(); ctx.arc(0, 0, ri, a, a + 1.1); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, ri, a + 3.3, a + 3.9); ctx.stroke();
    }
    ctx.restore();
  }

  function dessinerTrouNoir(b, z, t) {
    const rh = Math.max(b.r, 3.5 / z);
    if (b.sansTrainee) { // bulbe de galaxie
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.45;
      const gb = 70 + 6 / z; ctx.drawImage(glow('#ffe7c2'), b.x - gb, b.y - gb, gb * 2, gb * 2); ctx.globalAlpha = 1;
    }
    // assombrissement "lentille"
    ctx.globalCompositeOperation = 'source-over';
    let gr = ctx.createRadialGradient(b.x, b.y, rh, b.x, b.y, rh * 4.5);
    gr.addColorStop(0, 'rgba(0,0,0,0.85)'); gr.addColorStop(0.5, 'rgba(0,0,0,0.3)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(b.x, b.y, rh * 4.5, 0, 6.283); ctx.fill();
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.tilt * 0.5);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.45; const G2 = rh * 4; ctx.drawImage(glow('#ff9a5c'), -G2, -G2, G2 * 2, G2 * 2); ctx.globalAlpha = 1;
    disqueAccretion(rh, t, b.seed, false);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(0, 0, rh, 0, 6.283); ctx.fill();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = 'rgba(255,215,175,0.95)'; ctx.lineWidth = Math.max(rh * 0.1, 0.8 / z);
    ctx.beginPath(); ctx.arc(0, 0, rh * 1.1, 0, 6.283); ctx.stroke();
    // image "pliée" du disque au-dessus et en dessous de l'ombre
    ctx.strokeStyle = 'rgba(255,180,130,0.55)'; ctx.lineWidth = rh * 0.28;
    ctx.beginPath(); ctx.ellipse(0, 0, rh * 1.45, rh * 1.3, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
    ctx.strokeStyle = 'rgba(244,114,182,0.35)'; ctx.lineWidth = rh * 0.18;
    ctx.beginPath(); ctx.ellipse(0, 0, rh * 1.4, rh * 1.22, 0, Math.PI * 0.1, Math.PI * 0.9); ctx.stroke();
    disqueAccretion(rh, t, b.seed, true);
    ctx.restore();
    ctx.globalCompositeOperation = 'source-over';
  }

  function dessinerComete(b, z) {
    const L = GV.lumiere(b.x, b.y); b._I = L.I;
    const rr = Math.max(b.r, 1.3 / z);
    let dx, dy;
    if (L.I > 0.01) { dx = -L.lx; dy = -L.ly; }
    else { const v = Math.hypot(b.vx, b.vy) + 1e-6; dx = -b.vx / v; dy = -b.vy / v; }
    const len = Math.min(320, rr * (6 + 45 * Math.min(L.I, 2)) + 10 / z);
    ctx.globalCompositeOperation = 'lighter';
    const queue = (ddx, ddy, l, larg, c1) => {
      const px = -ddy, py = ddx;
      const tx = b.x + ddx * l, ty = b.y + ddy * l;
      const gr = ctx.createLinearGradient(b.x, b.y, tx, ty);
      gr.addColorStop(0, c1); gr.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.moveTo(b.x + px * rr * 1.2, b.y + py * rr * 1.2);
      ctx.lineTo(tx + px * larg, ty + py * larg);
      ctx.lineTo(tx - px * larg, ty - py * larg);
      ctx.lineTo(b.x - px * rr * 1.2, b.y - py * rr * 1.2);
      ctx.fill();
    };
    queue(dx, dy, len, rr * 2.2 + 2 / z, 'rgba(150,225,255,0.75)');
    const v = Math.hypot(b.vx, b.vy) + 1e-6;
    let ex = dx * 0.75 - b.vx / v * 0.35, ey = dy * 0.75 - b.vy / v * 0.35; const e = Math.hypot(ex, ey) + 1e-6;
    queue(ex / e, ey / e, len * 0.7, rr * 4 + 3 / z, 'rgba(255,230,190,0.4)');
    const g = rr * 5;
    ctx.drawImage(glow('#bff4ff'), b.x - g, b.y - g, g * 2, g * 2);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(b.x, b.y, rr * 0.8, 0, 6.283); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
  }

  function dessinerRepulseur(b, z, t) {
    const rr = Math.max(b.r, 3 / z);
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineWidth = 1.6 / z;
    for (let k = 0; k < 4; k++) {
      const ph = (t * 0.55 + k / 4) % 1;
      ctx.strokeStyle = rgba(k % 2 ? '#a855f7' : '#f472b6', (1 - ph) * 0.55);
      ctx.beginPath(); ctx.arc(b.x, b.y, rr * (1.4 + ph * 9), 0, 6.283); ctx.stroke();
    }
    const g = rr * 4.5;
    ctx.globalAlpha = 0.8; ctx.drawImage(glow('#f472b6'), b.x - g, b.y - g, g * 2, g * 2); ctx.globalAlpha = 1;
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(t * 0.8);
    const gr = ctx.createLinearGradient(-rr, -rr, rr, rr);
    gr.addColorStop(0, '#fbcfe8'); gr.addColorStop(1, '#a855f7');
    ctx.fillStyle = gr; ctx.globalCompositeOperation = 'source-over';
    ctx.beginPath(); ctx.moveTo(0, -rr); ctx.lineTo(rr * 0.7, 0); ctx.lineTo(0, rr); ctx.lineTo(-rr * 0.7, 0); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // ---------- traînées ----------
  function chemin(tr, ti, n, i0, i1, dernier) {
    const T = GV.TRL;
    ctx.beginPath();
    for (let k = i0; k <= i1; k++) {
      const i = ((ti - n + k) % T + T) % T;
      const x = tr[i * 2], y = tr[i * 2 + 1];
      k === i0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    if (dernier) ctx.lineTo(dernier.x, dernier.y);
    ctx.stroke();
  }
  function dessinerTrainees(z) {
    const C = S.corps;
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const K = 5;
    for (const b of C) {
      if (b.type === 'repulseur' || b.sansTrainee) continue;
      const n = b.src ? b.tn : Math.min(b.tn, 40);
      if (n < 2) continue;
      ctx.strokeStyle = b.type === 'trounoir' ? '#f472b6' : b.couleur;
      ctx.lineWidth = (b.src ? (b.type === 'etoile' ? 2 : 1.5) : 1) / z;
      for (let k = 0; k < K; k++) {
        const i0 = Math.floor(k * (n - 1) / K), i1 = Math.floor((k + 1) * (n - 1) / K);
        if (i1 <= i0 && k < K - 1) continue;
        ctx.globalAlpha = (b.src ? 0.62 : 0.4) * Math.pow((k + 1) / K, 1.6);
        chemin(b.trail, b.ti, n, i0, i1, k === K - 1 ? b : null);
      }
    }
    for (let i = S.fantomes.length - 1; i >= 0; i--) {
      const f = S.fantomes[i];
      ctx.strokeStyle = f.c; ctx.lineWidth = f.l / z;
      ctx.globalAlpha = 0.45 * f.vie / f.max;
      ctx.beginPath();
      for (let k = 0; k < f.n; k++) k ? ctx.lineTo(f.pts[k * 2], f.pts[k * 2 + 1]) : ctx.moveTo(f.pts[0], f.pts[1]);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // ---------- particules ----------
  const PCOUL = GV.PCOUL = ['#ffe7c2', '#cfe0ff', '#8fb4ff', '#f472b6', '#b47cff', '#ffb070', '#ff7a4a', '#ffffff'];
  function dessinerParticules(z, vx0, vy0, vx1, vy1) {
    const n = S.pN; if (!n) return;
    ctx.globalCompositeOperation = 'lighter';
    const spr = PCOUL.map(point);
    const s = Math.max(GV.mobile ? 4 : 4.6, Math.min(9, 2.2 * Math.sqrt(z) * 3)) / z, h = s / 2;
    ctx.globalAlpha = 1;
    const px = S.px, py = S.py, pc = S.pc;
    for (let k = 0; k < n; k++) {
      const x = px[k], y = py[k];
      if (x < vx0 || x > vx1 || y < vy0 || y > vy1) continue;
      ctx.drawImage(spr[pc[k]], x - h, y - h, s, s);
    }
    ctx.globalAlpha = 1;
  }
  function dessinerDebris(z, vx0, vy0, vx1, vy1) {
    ctx.globalCompositeOperation = 'lighter';
    const PAL = GV.PAL;
    for (let k = 0; k < S.fN; k++) {
      const x = S.fx[k], y = S.fy[k];
      if (x < vx0 || x > vx1 || y < vy0 || y > vy1) continue;
      const p = S.fl[k] / S.fm[k];
      const s = Math.max(S.fs[k] * 2.2, 2.4 / z) * (0.5 + 0.5 * p);
      ctx.globalAlpha = Math.min(1, p * 1.3);
      ctx.drawImage(point(PAL[S.fc[k]] || '#ffffff'), x - s, y - s, s * 2, s * 2);
    }
    ctx.globalAlpha = 1;
  }
  function dessinerFlashs(z, dt) {
    ctx.globalCompositeOperation = 'lighter';
    for (let i = S.flashs.length - 1; i >= 0; i--) {
      const f = S.flashs[i];
      f.vie -= dt; if (f.vie <= 0) { S.flashs.splice(i, 1); continue; }
      const p = f.vie / f.max, r = f.r * (1.15 - 0.4 * p) + 6 / z;
      ctx.globalAlpha = Math.pow(p, 1.5);
      ctx.drawImage(glow(f.c), f.x - r, f.y - r, r * 2, r * 2);
      ctx.globalAlpha = Math.pow(p, 3) * 0.8;
      const r2 = r * 0.3;
      ctx.drawImage(glow('#ffffff'), f.x - r2, f.y - r2, r2 * 2, r2 * 2);
    }
    for (let i = S.ondes.length - 1; i >= 0; i--) {
      const o = S.ondes[i];
      o.vie -= dt; o.r += o.v * dt; if (o.vie <= 0) { S.ondes.splice(i, 1); continue; }
      const p = o.vie / o.max;
      ctx.globalAlpha = p * 0.8;
      ctx.strokeStyle = o.c; ctx.lineWidth = (o.l * (0.4 + p)) / z + o.r * 0.02 * p;
      ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, 6.283); ctx.stroke();
    }
    for (let i = S.fantomes.length - 1; i >= 0; i--) {
      S.fantomes[i].vie -= dt; if (S.fantomes[i].vie <= 0) S.fantomes.splice(i, 1);
    }
    ctx.globalAlpha = 1;
  }

  // ---------- image complète ----------
  R.dessiner = function (dt, etat) {
    tReel += dt;
    const t = tReel;
    const z = cam.z;
    // fond
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    ctx.drawImage(neb, 0, 0, cv.width, cv.height);
    ctx.globalCompositeOperation = 'lighter';
    for (const L of couches) {
      const f = L.f * dpr, tw = 512 * dpr;
      let ox = (-cam.x * L.f * Math.sqrt(z)) % 512; if (ox > 0) ox -= 512;
      let oy = (-cam.y * L.f * Math.sqrt(z)) % 512; if (oy > 0) oy -= 512;
      for (let x = ox * dpr; x < cv.width; x += tw) for (let y = oy * dpr; y < cv.height; y += tw) ctx.drawImage(L.c, x, y, tw, tw);
      void f;
    }
    // secousse
    let shx = 0, shy = 0;
    if (cam.secousse > 0.01) { shx = (Math.random() - 0.5) * cam.secousse * 26; shy = (Math.random() - 0.5) * cam.secousse * 26; cam.secousse *= Math.pow(0.04, dt); }
    ctx.setTransform(z * dpr, 0, 0, z * dpr, (W / 2 - cam.x * z + shx) * dpr, (H / 2 - cam.y * z + shy) * dpr);
    const m = 60 / z;
    const vx0 = cam.x - W / 2 / z - m, vx1 = cam.x + W / 2 / z + m, vy0 = cam.y - H / 2 / z - m, vy1 = cam.y + H / 2 / z + m;
    if (etat.trainees) dessinerTrainees(z);
    dessinerParticules(z, vx0, vy0, vx1, vy1);
    const C = S.corps;
    const vis = b => { const e = b.r * 12 + 40 / z; return b.x > vx0 - e && b.x < vx1 + e && b.y > vy0 - e && b.y < vy1 + e; };
    for (const b of C) if (b.type === 'trounoir' && vis(b)) dessinerTrouNoir(b, z, t);
    for (const b of C) if (b.type === 'repulseur' && vis(b)) dessinerRepulseur(b, z, t);
    for (const b of C) if ((b.type === 'planete' || b.type === 'geante' || b.type === 'asteroide') && vis(b)) dessinerPlanete(b, z);
    for (const b of C) if (b.type === 'comete' && vis(b)) dessinerComete(b, z);
    for (const b of C) if (b.type === 'etoile' && vis(b)) dessinerEtoile(b, z, t);
    dessinerDebris(z, vx0, vy0, vx1, vy1);
    dessinerFlashs(z, dt);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;

    // sélection
    if (etat.sel && etat.sel.vivant) {
      const b = etat.sel, rr = Math.max(GV.rCol(b), 2 / z) + 7 / z;
      ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.5 / z;
      ctx.setLineDash([5 / z, 5 / z]); ctx.lineDashOffset = -t * 12 / z;
      ctx.beginPath(); ctx.arc(b.x, b.y, rr, 0, 6.283); ctx.stroke(); ctx.setLineDash([]);
    }

    // interface en coordonnées écran
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (etat.visee) dessinerVisee(etat.visee, t);
    const lab = [];
    if (etat.survol && etat.survol.vivant && etat.survol !== etat.sel) lab.push(etat.survol);
    if (etat.sel && etat.sel.vivant) lab.push(etat.sel);
    ctx.font = '600 13px "Segoe UI",system-ui,sans-serif'; ctx.textAlign = 'center';
    for (const b of lab) {
      const [x, y] = R.versEcran(b.x, b.y);
      const yy = y - Math.max(GV.rCol(b) * z, 4) - 12;
      const txt = b.nom, w = ctx.measureText(txt).width + 14;
      ctx.fillStyle = 'rgba(12,7,24,0.78)'; arrondi(x - w / 2, yy - 15, w, 21, 8); ctx.fill();
      ctx.fillStyle = '#ece6ff'; ctx.fillText(txt, x, yy);
    }
  };

  function arrondi(x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  function dessinerVisee(v, t) {
    const z = cam.z;
    const [ax, ay] = R.versEcran(v.x, v.y);
    // trajectoire prévue
    const p = v.pred;
    if (p && p.n > 1) {
      ctx.lineCap = 'round';
      const pts = v.pts;
      const K = 24;
      for (let k = 0; k < K; k++) {
        const i0 = Math.floor(k * (p.n - 1) / K), i1 = Math.floor((k + 1) * (p.n - 1) / K);
        if (i1 <= i0) continue;
        const a = 0.9 * (1 - k / K);
        ctx.strokeStyle = k < K / 2 ? 'rgba(216,180,254,' + a + ')' : 'rgba(244,114,182,' + a + ')';
        ctx.lineWidth = 2.2 - 1.2 * k / K;
        ctx.setLineDash([6, 6]); ctx.lineDashOffset = -t * 30;
        ctx.beginPath();
        for (let i = i0; i <= i1; i++) {
          const x = (pts[i * 2] - cam.x) * z + W / 2, y = (pts[i * 2 + 1] - cam.y) * z + H / 2;
          i === i0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.setLineDash([]);
      if (p.hit) {
        const i = p.n - 1;
        const x = (pts[i * 2] - cam.x) * z + W / 2, y = (pts[i * 2 + 1] - cam.y) * z + H / 2;
        ctx.strokeStyle = p.hit.type === 'trounoir' ? '#f472b6' : '#fde68a'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(x - 7, y - 7); ctx.lineTo(x + 7, y + 7); ctx.moveTo(x + 7, y - 7); ctx.lineTo(x - 7, y + 7); ctx.stroke();
      }
    }
    // élastique
    if (v.dx * v.dx + v.dy * v.dy > 64) {
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.5; ctx.setLineDash([3, 5]);
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax + v.dx, ay + v.dy); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.arc(ax + v.dx, ay + v.dy, 5, 0, 6.283); ctx.fill();
    }
    // fantôme du corps
    const r = Math.max(4, Math.min(40, v.r * z));
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.7 + 0.3 * Math.sin(t * 6);
    ctx.drawImage(glow(v.c), ax - r * 3, ay - r * 3, r * 6, r * 6);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = v.c; ctx.beginPath(); ctx.arc(ax, ay, r * 0.6, 0, 6.283); ctx.fill();
    // texte
    ctx.font = '600 12px "Segoe UI",system-ui,sans-serif'; ctx.textAlign = 'left';
    const txt = (v.auto ? 'orbite auto' : 'vitesse ' + Math.round(v.vit)) + (p && p.hit ? (p.hit.type === 'trounoir' ? ' · aspiré !' : ' · collision') : '');
    const tx = ax + 14, ty = ay - 14;
    ctx.fillStyle = 'rgba(12,7,24,0.7)'; const w = ctx.measureText(txt).width + 12; arrondi(tx - 6, ty - 13, w, 19, 7); ctx.fill();
    ctx.fillStyle = '#f0abfc'; ctx.fillText(txt, tx, ty);
  }
})();
