/* Bobine — lecteur : transport, synchronisation des vidéos, aperçu WebGL, manipulation directe dans l'image */
(function () {
  'use strict';
  const BB = window.BB, A = BB.A;

  const Pl = BB.Player = { t: 0, playing: false, rate: 1, mute: false, dirty: true, qualite: BB.ls.get('qualite', 'auto'), zones: BB.ls.get('zones', false), grille: false, boucle: false };
  const pool = new Map(); // clip.id → { v, src }
  let rendu = null, ov = null, ecran = null, lastTs = 0;

  Pl.videoPour = function (c) {
    const m = BB.medias.get(c.src);
    let e = pool.get(c.id);
    if (e && e.src !== m.id) { e.v.remove(); pool.delete(c.id); e = null; }
    if (!e) {
      const v = BB.videoEl(m.url);
      v.addEventListener('seeked', () => { Pl.dirty = true; });
      v.addEventListener('loadeddata', () => { Pl.dirty = true; });
      e = { v, src: m.id, vu: performance.now() }; pool.set(c.id, e);
    }
    e.vu = performance.now();
    return e.v;
  };
  Pl.oublier = function (mediaId) {
    for (const [k, e] of pool) if (!mediaId || e.src === mediaId) { e.v.pause(); e.v.removeAttribute('src'); e.v.load(); e.v.remove(); pool.delete(k); if (rendu) rendu.compo.oublier('v' + k); }
  };

  Pl.duree = () => Math.max(BB.duree(), 0);

  Pl.seek = function (t, silencieux) {
    t = BB.clamp(t, 0, Math.max(Pl.duree(), 0));
    Pl.t = t; Pl.dirty = true;
    if (Pl.playing && Pl.rate === 1) A.start(t);
    if (!silencieux) BB.emit('temps', t);
  };
  Pl.play = async function () {
    if (Pl.playing && Pl.rate === 1) return;
    if (Pl.t >= Pl.duree() - 0.02) Pl.t = 0;
    Pl.rate = 1;
    await A.resume();
    A.start(Pl.t);
    Pl.playing = true; document.body.classList.add('joue');
    lastTs = performance.now();
    BB.emit('lecture', true);
  };
  Pl.pause = function () {
    if (!Pl.playing) return;
    Pl.playing = false; Pl.rate = 1; A.stop();
    for (const e of pool.values()) if (!e.v.paused) e.v.pause();
    document.body.classList.remove('joue');
    Pl.t = BB.snapT(Pl.t); Pl.dirty = true;
    BB.emit('lecture', false); BB.emit('temps', Pl.t);
  };
  Pl.toggle = () => Pl.playing ? Pl.pause() : Pl.play();
  /* J / K / L : navette */
  Pl.navette = function (dir) {
    if (dir === 0) { Pl.pause(); return; }
    let r = Pl.playing ? Pl.rate : 0;
    if (dir > 0) r = r <= 0 ? 1 : Math.min(8, r * 2); else r = r >= 0 ? -1 : Math.max(-8, r * 2);
    if (r === 1) { Pl.pause(); Pl.play(); BB.toast('Lecture ×1', '', 700); return; }
    A.stop();
    Pl.playing = true; Pl.rate = r; document.body.classList.add('joue'); lastTs = performance.now();
    BB.toast((r < 0 ? 'Arrière ×' : 'Avant ×') + Math.abs(r), '', 700);
    BB.emit('lecture', true);
  };
  Pl.pas = function (n) { Pl.pause(); Pl.seek(BB.snapT(Pl.t) + n / BB.P.fps); };

  /* synchronise les éléments vidéo avec la tête de lecture */
  function syncVideos(t) {
    if (!rendu) return;
    const besoin = new Set();
    const vis = rendu.calques(t);
    const traite = (c, actif) => {
      const m = BB.medias.get(c.src); if (!m || m.type !== 'video') return;
      besoin.add(c.id);
      const v = Pl.videoPour(c), cible = BB.srcExt(c, t);
      const enCours = actif && Pl.playing && Pl.rate === 1 && !c.reverse && !c.freeze && t >= c.start && t < c.start + c.dur;
      if (enCours) {
        if (Math.abs(v.playbackRate - c.speed) > 1e-3) v.playbackRate = c.speed;
        if (v.paused) { v.currentTime = cible; const p = v.play(); if (p) p.catch(() => { }); }
        else if (Math.abs(v.currentTime - cible) > 0.22 * Math.max(1, c.speed)) v.currentTime = cible;
      } else {
        if (!v.paused) v.pause();
        if (!v.seeking && Math.abs(v.currentTime - cible) > 0.45 / BB.P.fps) v.currentTime = cible + 0.0005;
      }
    };
    for (const L of vis) {
      if (L.trans) { if (L.trans.A) traite(L.trans.A, false); traite(L.trans.B, false); }
      else traite(L.c, true);
    }
    // préchargement des plans qui arrivent
    if (Pl.playing) for (const tr of BB.P.tracks) if (tr.type === 'video' && !tr.cache) for (const c of tr.clips) {
      if (besoin.has(c.id) || c.start < t || c.start > t + 1.2) continue;
      const m = BB.medias.get(c.src); if (!m || m.type !== 'video') continue;
      besoin.add(c.id);
      const v = Pl.videoPour(c), cible = BB.srcExt(c, c.start);
      if (!v.paused) v.pause();
      if (!v.seeking && Math.abs(v.currentTime - cible) > 0.05) v.currentTime = cible;
    }
    for (const [k, e] of pool) if (!besoin.has(k) && !e.v.paused) e.v.pause();
    // ménage
    if (pool.size > 14) {
      const vieux = Array.from(pool.entries()).filter(([k]) => !besoin.has(k)).sort((a, b) => a[1].vu - b[1].vu);
      for (const [k, e] of vieux.slice(0, pool.size - 10)) { e.v.removeAttribute('src'); e.v.load(); e.v.remove(); pool.delete(k); rendu.compo.oublier('v' + k); }
    }
  }

  /* ---------- taille de l'aperçu ---------- */
  function ajuster() {
    if (!ecran) return;
    const box = ecran.parentElement.getBoundingClientRect();
    const P = BB.P, ar = P.w / P.h;
    let w = box.width - 8, h = box.height - 8;
    if (w <= 0 || h <= 0) return;
    if (w / h > ar) w = h * ar; else h = w / ar;
    w = Math.floor(w); h = Math.floor(h);
    ecran.style.width = w + 'px'; ecran.style.height = h + 'px';
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let rw = Math.round(w * dpr);
    const cap = Pl.qualite === 'eco' ? 640 : Pl.qualite === 'plein' ? P.w : 1280;
    rw = Math.min(rw, cap, P.w);
    if (P.w < P.h) rw = Math.min(rw, Math.round(cap * ar), P.w);
    const rh = Math.round(rw / ar);
    rendu.taille(Math.max(16, rw & ~1), Math.max(16, rh & ~1));
    ov.width = Math.round(w * dpr); ov.height = Math.round(h * dpr);
    Pl.dirty = true;
  }
  Pl.ajuster = ajuster;

  /* ---------- boucle d'affichage ---------- */
  let fpsN = 0, fpsT = 0;
  function boucle(ts) {
    requestAnimationFrame(boucle);
    const dt = Math.min(0.1, (ts - lastTs) / 1000); lastTs = ts;
    if (Pl.playing) {
      const D = Pl.duree();
      if (Pl.rate === 1) Pl.t = A.now(); else Pl.t += dt * Pl.rate;
      if (Pl.boucle && Pl.rate === 1 && Pl.t >= D - 0.01 && D > 0.2) { Pl.t = 0; A.start(0); }
      else if (Pl.t >= D || Pl.t <= 0 && Pl.rate < 0) { Pl.t = BB.clamp(Pl.t, 0, D); Pl.pause(); }
      Pl.dirty = true;
      BB.emit('temps', Pl.t);
    }
    if (!rendu) return;
    syncVideos(Pl.t);
    if (Pl.dirty) {
      Pl.dirty = false;
      try { rendu.dessiner(Pl.t); } catch (e) { console.error(e); }
      dessinerOverlay();
      fpsN++;
    }
    if (ts - fpsT > 1000) { Pl.fps = fpsN; fpsN = 0; fpsT = ts; }
    if (Pl.playing) { const n = A.niveau(); BB.emit('vu', n); }
  }

  /* ---------- surcouche : sélection, poignées, zones de sécurité ---------- */
  const HANDLE = 9;
  function versEcran(p) { const k = ov.width / BB.P.w; return [p[0] * k, p[1] * k]; }
  function versProjet(e) { const r = ov.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * BB.P.w, (e.clientY - r.top) / r.height * BB.P.h]; }
  function boiteDe(id) {
    const b = rendu && rendu.boites.get(id); if (!b) return null;
    if (b.coins) return b.coins;
    return [[b.x, b.y], [b.x + b.w, b.y], [b.x + b.w, b.y + b.h], [b.x, b.y + b.h]];
  }
  function dessinerOverlay() {
    if (!ov) return;
    const g = ov.getContext('2d'), W = ov.width, H = ov.height, k = W / BB.P.w, dpr = Math.min(2, window.devicePixelRatio || 1);
    g.clearRect(0, 0, W, H);
    if (Pl.grille) {
      g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 1;
      g.beginPath(); for (let i = 1; i < 3; i++) { g.moveTo(W * i / 3, 0); g.lineTo(W * i / 3, H); g.moveTo(0, H * i / 3); g.lineTo(W, H * i / 3); } g.stroke();
    }
    if (Pl.zones) {
      g.save(); g.lineWidth = 1.5 * dpr; g.setLineDash([6 * dpr, 5 * dpr]);
      if (BB.P.h > BB.P.w) {
        // interface des applis verticales : haut, bas, colonne d'icônes à droite
        g.fillStyle = 'rgba(244,114,182,.13)'; g.strokeStyle = 'rgba(244,114,182,.7)';
        g.fillRect(0, 0, W, H * 0.11); g.fillRect(0, H * 0.78, W, H * 0.22); g.fillRect(W * 0.86, H * 0.4, W * 0.14, H * 0.38);
        g.strokeRect(W * 0.05, H * 0.11, W * 0.81, H * 0.67);
        g.setLineDash([]); g.fillStyle = 'rgba(255,255,255,.85)'; g.font = (11 * dpr) + 'px Segoe UI, sans-serif';
        g.fillText('Zone cachée par l’interface', 8 * dpr, H * 0.11 - 6 * dpr); g.fillText('Légende, pseudo, musique', 8 * dpr, H * 0.78 + 16 * dpr); g.save(); g.translate(W * 0.93, H * 0.59); g.rotate(-Math.PI / 2); g.textAlign = 'center'; g.fillText('Boutons', 0, 4 * dpr); g.restore();
      } else {
        g.strokeStyle = 'rgba(94,234,212,.6)'; g.strokeRect(W * 0.05, H * 0.05, W * 0.9, H * 0.9);
        g.strokeStyle = 'rgba(244,114,182,.6)'; g.strokeRect(W * 0.1, H * 0.1, W * 0.8, H * 0.8);
      }
      g.restore();
    }
    // guides d'alignement
    if (drag && drag.guides) {
      g.strokeStyle = '#f472b6'; g.lineWidth = 1 * dpr;
      g.beginPath(); if (drag.guides.x) { g.moveTo(W / 2, 0); g.lineTo(W / 2, H); } if (drag.guides.y) { g.moveTo(0, H / 2); g.lineTo(W, H / 2); } g.stroke();
    }
    const c = BB.sel1();
    if (!c || BB.sel.size !== 1) return;
    const pts = boiteDe(c.id); if (!pts) return;
    const ps = pts.map(versEcran);
    g.save();
    g.strokeStyle = '#c4b5fd'; g.lineWidth = 1.5 * dpr; g.setLineDash([]);
    g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 4;
    g.beginPath(); ps.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.stroke();
    if (c.type !== 'texte' || true) {
      g.fillStyle = '#fff';
      ps.forEach(p => { g.beginPath(); g.rect(p[0] - HANDLE / 2 * dpr, p[1] - HANDLE / 2 * dpr, HANDLE * dpr, HANDLE * dpr); g.fill(); g.stroke(); });
      const top = [(ps[0][0] + ps[1][0]) / 2, (ps[0][1] + ps[1][1]) / 2], cen = ps.reduce((a, p) => [a[0] + p[0] / 4, a[1] + p[1] / 4], [0, 0]);
      const dx = top[0] - cen[0], dy = top[1] - cen[1], l = Math.hypot(dx, dy) || 1, rp = [top[0] + dx / l * 26 * dpr, top[1] + dy / l * 26 * dpr];
      g.beginPath(); g.moveTo(top[0], top[1]); g.lineTo(rp[0], rp[1]); g.stroke();
      g.fillStyle = '#f472b6'; g.beginPath(); g.arc(rp[0], rp[1], 6 * dpr, 0, Math.PI * 2); g.fill(); g.stroke();
    }
    // masque
    if (c.masque && c.masque.type !== 'aucun' && BB.Inspecteur && BB.Inspecteur.onglet === 'effets') {
      const b = rendu.boites.get(c.id);
      if (b && b.L) {
        const L = b.L, m = c.masque, co = Math.cos(L.rotRad), si = Math.sin(L.rotRad);
        const P2 = (u, v) => { const lx = (u - 0.5) * L.bw * L.s, ly = (v - 0.5) * L.bh * L.s; return versEcran([L.cx + lx * co - ly * si, L.cy + lx * si + ly * co]); };
        g.setLineDash([5 * dpr, 4 * dpr]); g.strokeStyle = '#5eead4';
        g.beginPath();
        if (m.type === 'rect') [[m.x - m.w / 2, m.y - m.h / 2], [m.x + m.w / 2, m.y - m.h / 2], [m.x + m.w / 2, m.y + m.h / 2], [m.x - m.w / 2, m.y + m.h / 2]].forEach((q, i) => { const p = P2(q[0], q[1]); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); });
        else for (let i = 0; i <= 48; i++) { const a = i / 48 * Math.PI * 2, p = P2(m.x + Math.cos(a) * m.w / 2, m.y + Math.sin(a) * m.h / 2); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }
        g.closePath(); g.stroke();
      }
    }
    g.restore();
  }
  Pl.overlay = () => dessinerOverlay();

  /* ---------- manipulation directe ---------- */
  let drag = null;
  function dans(pt, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
      if (((yi > pt[1]) !== (yj > pt[1])) && (pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi)) inside = !inside;
    }
    return inside;
  }
  function onDown(e) {
    if (e.button === 2) return;
    BB.geste = (BB.geste || 0) + 1;
    const p = versProjet(e), k = BB.P.w / ov.getBoundingClientRect().width, tol = 12 * k;
    let c = BB.sel1();
    let mode = null;
    if (c && BB.sel.size === 1) {
      const pts = boiteDe(c.id);
      if (pts) {
        const top = [(pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2], cen = pts.reduce((a, q) => [a[0] + q[0] / 4, a[1] + q[1] / 4], [0, 0]);
        const dx = top[0] - cen[0], dy = top[1] - cen[1], l = Math.hypot(dx, dy) || 1, rp = [top[0] + dx / l * 26 * k, top[1] + dy / l * 26 * k];
        if (Math.hypot(p[0] - rp[0], p[1] - rp[1]) < tol * 1.3) mode = 'rot';
        else if (pts.some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) < tol)) mode = 'echelle';
        else if (dans(p, pts)) mode = 'deplacer';
      }
    }
    if (!mode) {
      // sélection par clic dans l'image (calque du dessus d'abord)
      const ids = Array.from(rendu.boites.keys()).reverse();
      const hit = ids.find(id => { const pts = boiteDe(id); const f = BB.findClip(id); return pts && f && !f.track.verrou && dans(p, pts); });
      if (hit) { BB.select(hit); c = BB.clip(hit); mode = 'deplacer'; }
      else { if (BB.sel.size) BB.select([]); return; }
    }
    const tr = BB.trackOf(c.id); if (tr && tr.verrou) { BB.toast('Piste verrouillée', 'warn'); return; }
    const tl = Pl.t - c.start;
    const pts = boiteDe(c.id), cen = pts.reduce((a, q) => [a[0] + q[0] / 4, a[1] + q[1] / 4], [0, 0]);
    drag = { mode, c, p0: p, x0: BB.pv(c, 'x', tl), y0: BB.pv(c, 'y', tl), s0: BB.pv(c, 'scale', tl), r0: BB.pv(c, 'rot', tl), cen, d0: Math.hypot(p[0] - cen[0], p[1] - cen[1]), a0: Math.atan2(p[1] - cen[1], p[0] - cen[0]), id: e.pointerId, bouge: false };
    ov.setPointerCapture(e.pointerId);
    e.preventDefault();
  }
  function onMove(e) {
    if (!drag) { // curseur
      if (!rendu || e.pointerType !== 'mouse') return;
      const c = BB.sel1(); let cur = 'default';
      if (c) { const pts = boiteDe(c.id), p = versProjet(e), k = BB.P.w / ov.getBoundingClientRect().width; if (pts) { if (pts.some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) < 12 * k)) cur = 'nwse-resize'; else if (dans(p, pts)) cur = 'move'; } }
      ov.style.cursor = cur; return;
    }
    const p = versProjet(e), c = drag.c;
    if (!drag.bouge && Math.hypot(p[0] - drag.p0[0], p[1] - drag.p0[1]) < 3) return;
    drag.bouge = true;
    BB.edit('Transformer', () => {
      if (drag.mode === 'deplacer') {
        let x = drag.x0 + p[0] - drag.p0[0], y = drag.y0 + p[1] - drag.p0[1];
        const k = BB.P.w / ov.getBoundingClientRect().width;
        drag.guides = {};
        if (!e.altKey) { if (Math.abs(x) < 10 * k) { x = 0; drag.guides.x = true; } if (Math.abs(y) < 10 * k) { y = 0; drag.guides.y = true; } }
        BB.setProp(c, 'x', Math.round(x)); BB.setProp(c, 'y', Math.round(y));
      } else if (drag.mode === 'echelle') {
        const d = Math.hypot(p[0] - drag.cen[0], p[1] - drag.cen[1]);
        BB.setProp(c, 'scale', BB.clamp(+(drag.s0 * d / Math.max(1, drag.d0)).toFixed(3), 0.02, 8));
      } else if (drag.mode === 'rot') {
        let r = drag.r0 + (Math.atan2(p[1] - drag.cen[1], p[0] - drag.cen[0]) - drag.a0) * 180 / Math.PI;
        if (e.shiftKey) r = Math.round(r / 15) * 15;
        BB.setProp(c, 'rot', +r.toFixed(1));
      }
    }, 'drag-' + drag.id);
  }
  function onUp() { if (drag) { drag = null; Pl.dirty = true; BB.emit('selection-props'); } }

  Pl.rendu = () => rendu;
  Pl.init = function () {
    ecran = BB.$('#ecran'); ov = BB.$('#vueOv');
    rendu = new BB.Rendu(BB.$('#vue'), 'preview');
    if (rendu.d2) BB.toast('WebGL2 indisponible : aperçu simplifié (certains effets ne s’affichent pas)', 'warn', 5000);
    new ResizeObserver(ajuster).observe(ecran.parentElement);
    ov.addEventListener('pointerdown', onDown);
    ov.addEventListener('pointermove', onMove);
    ov.addEventListener('pointerup', onUp); ov.addEventListener('pointercancel', onUp);
    ov.addEventListener('dblclick', () => { const c = BB.sel1(); if (c && c.type === 'texte') BB.Inspecteur.focusTexte(); });
    BB.on('projet', () => { Pl.dirty = true; if (Pl.t > Pl.duree()) Pl.t = Pl.duree(); });
    BB.on('selection', () => { Pl.dirty = true; });
    BB.on('medias', () => { Pl.dirty = true; });
    BB.on('format', () => ajuster());
    ajuster();
    requestAnimationFrame(boucle);
  };
})();
