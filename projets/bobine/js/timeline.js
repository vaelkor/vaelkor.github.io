/* Bobine — timeline multipiste (canvas) : déplacer, rogner, couper, aimanter, zoomer, fondus, transitions, images clés */
(function () {
  'use strict';
  const BB = window.BB, h = BB.h;
  const RULER = 30;
  const HT = { video: 58, audio: 46, texte: 32 };
  const COUL = { video: ['#5b21b6', '#8b5cf6'], image: ['#155e75', '#22d3ee'], anim: ['#155e75', '#22d3ee'], gen: ['#9d174d', '#f472b6'], audio: ['#115e59', '#2dd4bf'], texte: ['#92400e', '#fbbf24'], sous: ['#334155', '#94a3b8'] };

  const TL = BB.TL = { Z: 60, sx: 0, sy: 0, aimant: BB.ls.get('aimant', true), aimantTemps: BB.ls.get('aimantTemps', true), outil: 'select' };
  let cv, g, zone, hlist, W = 0, H = 0, dpr = 1, lay = [], drag = null, snapX = null, ghost = null, survol = null, sig = '';

  /* ---------- géométrie ---------- */
  const tx = t => (t - TL.sx) * TL.Z;
  const xt = x => x / TL.Z + TL.sx;
  function layout() {
    lay = []; let y = RULER - TL.sy;
    for (const tr of BB.P.tracks) { const hh = tr.sub ? 27 : HT[tr.type]; lay.push({ tr, y, h: hh }); y += hh; }
    TL.contentH = y + TL.sy - RULER;
    return lay;
  }
  const rowAt = y => lay.find(r => y >= r.y && y < r.y + r.h);
  const rowOf = tr => lay.find(r => r.tr === tr);

  function transZone(c) {
    if (!c.transIn || !c.transIn.type) return null;
    const prev = BB.ops.precedent(c);
    const d = Math.min(c.transIn.dur, c.dur, prev ? prev.dur * 2 : c.dur * 2);
    return prev ? [c.start - d / 2, c.start + d / 2] : [c.start, c.start + d];
  }

  /* ---------- dessin ---------- */
  function resize() {
    const r = zone.getBoundingClientRect();
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = Math.max(50, r.width); H = Math.max(50, r.height);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    TL.draw();
  }
  function pasRegle() {
    const steps = [1 / BB.P.fps, 2 / BB.P.fps, 5 / BB.P.fps, 0.25, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300, 600];
    for (const s of steps) if (s * TL.Z >= 70) return s;
    return 600;
  }
  function rrect(x, y, w, hh, r) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, hh, r); else g.rect(x, y, w, hh); }

  function dessinerClip(c, r, sel) {
    const x = tx(c.start), w = c.dur * TL.Z, y = r.y + 3, hh = r.h - 6;
    if (x > W || x + w < 0) return;
    const m = BB.medias.get(c.src);
    const typ = c.type === 'texte' ? (r.tr.sub ? 'sous' : 'texte') : c.type;
    const [c1, c2] = COUL[typ] || COUL.video;
    g.save();
    rrect(x, y, Math.max(2, w), hh, 6); g.fillStyle = c1; g.fill();
    g.save(); g.clip();
    // vignettes
    if (m && m.thumbs && m.thumbs.length && (c.type === 'video' || c.type === 'gen' || c.type === 'image' || c.type === 'anim')) {
      const th = hh - (c.type === 'video' && m.hasAudio ? 16 : 0) - 14, b0 = m.thumbs[0].bmp, tw = th * (b0.width / b0.height);
      g.globalAlpha = 0.85;
      const x0 = Math.max(x, 0) - ((Math.max(x, 0) - x) % tw);
      for (let px = x0; px < Math.min(x + w, W); px += tw) {
        let bmp = b0;
        if (m.thumbs.length > 1) {
          const st = c.type === 'gen' ? BB.srcExt(c, xt(px + tw / 2)) % (m.thumbs.length * 1.3) : BB.srcTime(c, xt(px + tw / 2));
          let best = m.thumbs[0], bd = 1e9; for (const t of m.thumbs) { const d = Math.abs(t.t - st); if (d < bd) { bd = d; best = t; } } bmp = best.bmp;
        }
        g.drawImage(bmp, px, y + 14, tw, th);
      }
      g.globalAlpha = 1;
      g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x, y + 14, w, th);
    }
    // forme d'onde
    if (m && m.peaks && (c.type === 'audio' || (c.type === 'video' && m.hasAudio && !c.muetAudio))) {
      const audioSeul = c.type === 'audio', wy = audioSeul ? y + 14 : y + hh - 16, wh = audioSeul ? hh - 14 : 16, mid = wy + wh / 2;
      if (!audioSeul) { g.fillStyle = 'rgba(17,94,89,.85)'; g.fillRect(x, wy, w, wh); }
      g.fillStyle = audioSeul ? 'rgba(204,251,241,.75)' : 'rgba(153,246,228,.8)';
      const a = Math.max(0, Math.floor(x)), b = Math.min(W, Math.ceil(x + w));
      for (let px = a; px < b; px += 1) {
        const t0 = xt(px), t1 = xt(px + 1);
        const s0 = BB.srcTime(c, t0) * 100, s1 = BB.srcTime(c, t1) * 100;
        let pk = 0; for (let i = Math.floor(Math.min(s0, s1)); i <= Math.ceil(Math.max(s0, s1)); i++) if (m.peaks[i] > pk) pk = m.peaks[i];
        const v = Math.min(1, pk * BB.pv(c, 'vol', t0 - c.start));
        let fade = 1; const l = t0 - c.start;
        if (c.fadeIn > 0) fade *= BB.clamp(l / c.fadeIn, 0, 1); if (c.fadeOut > 0) fade *= BB.clamp((c.dur - l) / c.fadeOut, 0, 1);
        const hv = Math.max(0.5, v * fade * wh * 0.48);
        g.fillRect(px, mid - hv, 1, hv * 2);
      }
    }
    // bandeau titre
    const txtClip = c.type === 'texte';
    if (!txtClip) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x, y, w, 14); }
    g.fillStyle = c2; g.fillRect(x, y, w, 2);
    g.fillStyle = '#fff'; g.font = '700 10.5px Segoe UI, sans-serif'; g.textBaseline = 'middle';
    let lab = txtClip ? (r.tr.sub ? '' : (BB.ANIMS[c.t.anim] || '') + ' · ') + (c.t.txt || '').replace(/\n+/g, ' / ') : (c.nom || (m ? m.nom : '?'));
    const badges = [];
    if (c.speed !== 1) badges.push(c.speed + '×'); if (c.reverse) badges.push('⟲'); if (c.freeze) badges.push('❄');
    if (c.chroma && c.chroma.on) badges.push('▣'); if (c.look && c.look !== 'aucun') badges.push('◐');
    if (Object.keys(c.kf || {}).some(k => c.kf[k].length)) badges.push('◆');
    if (c.masque && c.masque.type !== 'aucun') badges.push('◎');
    if (badges.length) lab = badges.join(' ') + '  ' + lab;
    g.fillText(lab.slice(0, 160), x + 5, txtClip ? y + hh / 2 + 1 : y + 8);
    // fondus audio
    if ((c.type === 'audio' || c.type === 'video') && w > 20) {
      g.fillStyle = 'rgba(0,0,0,.35)';
      if (c.fadeIn > 0) { g.beginPath(); g.moveTo(x, y + 14); g.lineTo(x + c.fadeIn * TL.Z, y + 14); g.lineTo(x, y + hh); g.fill(); }
      if (c.fadeOut > 0) { g.beginPath(); g.moveTo(x + w, y + 14); g.lineTo(x + w - c.fadeOut * TL.Z, y + 14); g.lineTo(x + w, y + hh); g.fill(); }
    }
    g.restore();
    // poignées de fondu (au survol / sélection)
    if ((c.type === 'audio' || (c.type === 'video' && m && m.hasAudio)) && sel && w > 30) {
      g.fillStyle = '#fff'; g.strokeStyle = '#0b0714'; g.lineWidth = 1.5;
      [[x + c.fadeIn * TL.Z, y + 14], [x + w - c.fadeOut * TL.Z, y + 14]].forEach(p => { g.beginPath(); g.arc(Math.min(Math.max(p[0], x + 4), x + w - 4), p[1], 4.5, 0, Math.PI * 2); g.fill(); g.stroke(); });
    }
    // images clés
    if (sel) {
      g.fillStyle = '#fde68a'; g.strokeStyle = '#0b0714'; g.lineWidth = 1;
      for (const k in c.kf) for (const f of c.kf[k]) {
        const kx = x + f.t * TL.Z, ky = y + hh - 6;
        g.beginPath(); g.moveTo(kx, ky - 5); g.lineTo(kx + 5, ky); g.lineTo(kx, ky + 5); g.lineTo(kx - 5, ky); g.closePath(); g.fill(); g.stroke();
      }
    }
    // cadre
    rrect(x + 0.5, y + 0.5, Math.max(1, w - 1), hh - 1, 6);
    g.lineWidth = sel ? 2 : 1; g.strokeStyle = sel ? '#ffffff' : 'rgba(255,255,255,.16)'; g.stroke();
    if (sel && w > 16) { g.fillStyle = '#fff'; g.fillRect(x + 1, y + hh / 2 - 9, 3, 18); g.fillRect(x + w - 4, y + hh / 2 - 9, 3, 18); }
    if (drag && drag.conflit && drag.ids && drag.ids.includes(c.id)) { rrect(x, y, w, hh, 6); g.fillStyle = 'rgba(251,113,133,.35)'; g.fill(); }
    g.restore();
  }

  TL.draw = function () {
    if (!g) return;
    layout();
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = '#0a0712'; g.fillRect(0, 0, W, H);
    // pistes
    for (const r of lay) {
      if (r.y > H || r.y + r.h < RULER) continue;
      g.fillStyle = r.tr.type === 'audio' ? '#0c1114' : r.tr.type === 'texte' ? '#110d0a' : '#0e0a18';
      g.fillRect(0, r.y, W, r.h);
      g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(0, r.y + r.h - 1, W, 1);
    }
    // lignes de temps
    const st = pasRegle(), t0 = Math.floor(TL.sx / st) * st;
    g.fillStyle = 'rgba(255,255,255,.035)';
    for (let t = t0; tx(t) < W; t += st) g.fillRect(Math.round(tx(t)), RULER, 1, H);
    // temps forts (beats)
    if (BB.P.beats && BB.P.beats.length && TL.Z > 12) {
      g.fillStyle = 'rgba(244,114,182,.09)';
      for (const b of BB.P.beats) { const x = tx(b); if (x < -2 || x > W) continue; g.fillRect(Math.round(x), RULER, 1, H); }
    }
    // clips
    g.save(); g.beginPath(); g.rect(0, RULER, W, H - RULER); g.clip();
    for (const r of lay) {
      if (r.y > H || r.y + r.h < RULER) continue;
      for (const c of r.tr.clips) dessinerClip(c, r, BB.sel.has(c.id));
      if (r.tr.verrou) {
        g.save(); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, r.y, W, r.h);
        g.strokeStyle = 'rgba(255,255,255,.05)'; g.lineWidth = 6; g.beginPath(); for (let x = -r.h; x < W; x += 18) { g.moveTo(x, r.y + r.h); g.lineTo(x + r.h, r.y); } g.stroke(); g.restore();
      }
      if (r.tr.cache || r.tr.muet) { g.fillStyle = 'rgba(10,7,18,.5)'; g.fillRect(0, r.y, W, r.h); }
      // transitions
      if (r.tr.type === 'video') for (const c of r.tr.clips) {
        const z = transZone(c); if (!z) continue;
        const x0 = tx(z[0]), x1 = tx(z[1]), y = r.y + 16, hh = r.h - 30;
        if (x1 < 0 || x0 > W) continue;
        const sel = BB.selTrans === c.id;
        const gr = g.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, 'rgba(167,139,250,.92)'); gr.addColorStop(1, 'rgba(244,114,182,.92)');
        rrect(x0, y, Math.max(8, x1 - x0), hh, 5); g.fillStyle = gr; g.fill();
        g.lineWidth = sel ? 2 : 1; g.strokeStyle = sel ? '#fff' : 'rgba(0,0,0,.5)'; g.stroke();
        g.fillStyle = '#12091f'; g.font = '800 10px Segoe UI, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        const nom = (BB.TRANSITIONS[c.transIn.type] || {}).nom || '';
        g.fillText(x1 - x0 > 70 ? nom : '⧓', (x0 + x1) / 2, y + hh / 2); g.textAlign = 'left';
      }
    }
    // fantôme de dépôt
    if (ghost) {
      const r = rowOf(ghost.tr);
      if (r) { rrect(tx(ghost.t), r.y + 3, Math.max(4, ghost.dur * TL.Z), r.h - 6, 6); g.fillStyle = 'rgba(196,181,253,.25)'; g.fill(); g.setLineDash([5, 4]); g.strokeStyle = '#c4b5fd'; g.lineWidth = 1.5; g.stroke(); g.setLineDash([]); }
    }
    if (drag && drag.mode === 'box' && drag.bouge) {
      const x0 = Math.min(drag.x0, drag.x1), y0 = Math.min(drag.y0, drag.y1);
      g.fillStyle = 'rgba(167,139,250,.12)'; g.strokeStyle = 'rgba(196,181,253,.7)'; g.lineWidth = 1;
      g.fillRect(x0, y0, Math.abs(drag.x1 - drag.x0), Math.abs(drag.y1 - drag.y0)); g.strokeRect(x0 + 0.5, y0 + 0.5, Math.abs(drag.x1 - drag.x0), Math.abs(drag.y1 - drag.y0));
    }
    g.restore();
    // règle
    g.fillStyle = '#120c1f'; g.fillRect(0, 0, W, RULER);
    g.fillStyle = 'rgba(167,139,250,.25)'; g.fillRect(0, RULER - 1, W, 1);
    g.fillStyle = '#8f86aa'; g.font = '600 10px ' + 'ui-monospace, Consolas, monospace'; g.textBaseline = 'top';
    for (let t = t0; tx(t) < W; t += st) {
      const x = Math.round(tx(t)); if (x < -40) continue;
      g.fillRect(x, RULER - 10, 1, 10);
      const lab = st < 1 / BB.P.fps * 6 ? BB.fmtTC(t, BB.P.fps) : BB.fmtTime(t, st < 1 ? 2 : 0);
      g.fillText(lab, x + 3, 5);
      for (let k = 1; k < 4; k++) { const xs = Math.round(tx(t + st * k / 4)); g.fillRect(xs, RULER - 5, 1, 5); }
    }
    if (BB.P.beats && TL.Z > 12) { g.fillStyle = '#f472b6'; for (const b of BB.P.beats) { const x = tx(b); if (x < 0 || x > W) continue; g.fillRect(Math.round(x) - 1, RULER - 3, 2, 3); } }
    // marqueurs
    for (const mk of BB.P.marqueurs || []) {
      const x = tx(mk.t); if (x < -60 || x > W + 4) continue;
      g.fillStyle = mk.c || '#fbbf24';
      g.beginPath(); g.moveTo(x, RULER - 2); g.lineTo(x - 5, RULER - 9); g.lineTo(x - 5, 16); g.lineTo(x + 5, 16); g.lineTo(x + 5, RULER - 9); g.closePath(); g.fill();
      g.globalAlpha = 0.5; g.fillRect(x, RULER, 1, H); g.globalAlpha = 1;
      if (mk.nom) { g.font = '700 10px Segoe UI, sans-serif'; g.fillText(mk.nom, x + 8, 17); }
    }
    // aimantation
    if (snapX != null) { g.fillStyle = '#5eead4'; g.fillRect(Math.round(tx(snapX)), 0, 1, H); }
    // tête de lecture
    const px = Math.round(tx(BB.Player.t));
    if (px >= -10 && px <= W + 10) {
      g.fillStyle = '#f472b6'; g.fillRect(px, 0, 1.5, H);
      g.beginPath(); g.moveTo(px - 7, 0); g.lineTo(px + 8, 0); g.lineTo(px + 8, 11); g.lineTo(px + 0.75, 18); g.lineTo(px - 7, 11); g.closePath(); g.fill();
    }
    // barre de défilement horizontale
    const D = Math.max(BB.duree() + 5, xt(W) - TL.sx + 0.01), vis = W / TL.Z;
    const bw = Math.max(30, W * vis / (D + vis * 0.2)), bx = (TL.sx / (D + vis * 0.2)) * W;
    g.fillStyle = 'rgba(167,139,250,.22)'; rrect(bx, H - 6, bw, 4, 2); g.fill();
    TL.scrollBar = { bx, bw, D: D + vis * 0.2 };
    const visH = H - RULER - 8;
    if (TL.contentH > visH + 2) {
      const vh = Math.max(24, visH * visH / TL.contentH), vy = RULER + (TL.sy / (TL.contentH - visH)) * (visH - vh);
      g.fillStyle = 'rgba(167,139,250,.28)'; rrect(W - 6, vy, 4, vh, 2); g.fill();
    }
    if (hlist) hlist.style.transform = 'translateY(' + (-TL.sy) + 'px)';
  };
  const redraw = (() => { let p = false; return () => { if (p) return; p = true; requestAnimationFrame(() => { p = false; TL.draw(); }); }; })();
  TL.redraw = redraw;

  /* ---------- aimantation ---------- */
  function pointsAimant(exclure) {
    const pts = [BB.Player.t, 0];
    for (const tr of BB.P.tracks) for (const c of tr.clips) { if (exclure && exclure.has(c.id)) continue; pts.push(c.start, c.start + c.dur); }
    for (const m of BB.P.marqueurs || []) pts.push(m.t);
    if (TL.aimantTemps && BB.P.beats) for (const b of BB.P.beats) pts.push(b);
    return pts;
  }
  function aimanter(t, pts, alt) {
    if (!TL.aimant || alt) return { t, s: null };
    const tol = 8 / TL.Z;
    let best = null, bd = tol;
    for (const p of pts) { const d = Math.abs(p - t); if (d < bd) { bd = d; best = p; } }
    return best == null ? { t, s: null } : { t: best, s: best };
  }

  /* ---------- détection ---------- */
  function hit(x, y) {
    if (y < RULER) {
      for (const mk of BB.P.marqueurs || []) if (Math.abs(tx(mk.t) - x) < 6 && y > 14) return { zone: 'marqueur', mk };
      return { zone: 'regle' };
    }
    const r = rowAt(y); if (!r) return { zone: 'vide' };
    const t = xt(x);
    if (r.tr.type === 'video') for (const c of r.tr.clips) {
      const z = transZone(c); if (!z) continue;
      const x0 = tx(z[0]), x1 = tx(z[1]);
      if (x >= x0 - 3 && x <= x1 + 3 && y >= r.y + 14 && y <= r.y + r.h - 12) {
        const part = Math.abs(x - x0) < 6 ? 'g' : Math.abs(x - x1) < 6 ? 'd' : 'corps';
        return { zone: 'trans', c, tr: r.tr, part };
      }
    }
    for (let i = r.tr.clips.length - 1; i >= 0; i--) {
      const c = r.tr.clips[i], x0 = tx(c.start), x1 = tx(c.start + c.dur);
      if (x < x0 - 1 || x > x1 + 1) continue;
      const sel = BB.sel.has(c.id), yy = r.y + 3, hh = r.h - 6;
      if (sel) {
        for (const k in c.kf) for (let j = 0; j < c.kf[k].length; j++) { const f = c.kf[k][j]; if (Math.abs(x - (x0 + f.t * TL.Z)) < 6 && Math.abs(y - (yy + hh - 6)) < 7) return { zone: 'kf', c, tr: r.tr, k, f }; }
        const m = BB.medias.get(c.src);
        if ((c.type === 'audio' || (c.type === 'video' && m && m.hasAudio)) && Math.abs(y - (yy + 14)) < 7) {
          if (Math.abs(x - Math.max(x0 + 4, x0 + c.fadeIn * TL.Z)) < 7) return { zone: 'clip', c, tr: r.tr, part: 'fadeIn' };
          if (Math.abs(x - Math.min(x1 - 4, x1 - c.fadeOut * TL.Z)) < 7) return { zone: 'clip', c, tr: r.tr, part: 'fadeOut' };
        }
      }
      const bord = Math.min(8, (x1 - x0) / 3);
      const part = x - x0 < bord ? 'g' : x1 - x < bord ? 'd' : 'corps';
      return { zone: 'clip', c, tr: r.tr, part, t };
    }
    return { zone: 'piste', tr: r.tr, t };
  }

  /* ---------- interactions ---------- */
  const pointers = new Map();
  function pos(e) { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }

  function onDown(e) {
    BB.geste = (BB.geste || 0) + 1;
    cv.focus({ preventScroll: true });
    const [x, y] = pos(e);
    pointers.set(e.pointerId, { x, y });
    if (pointers.size === 2) { const ps = Array.from(pointers.values()); drag = { mode: 'pinch', d0: Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y), Z0: TL.Z, cx: (ps[0].x + ps[1].x) / 2 }; return; }
    if (y > H - 8 && TL.scrollBar && x >= TL.scrollBar.bx && x <= TL.scrollBar.bx + TL.scrollBar.bw) { drag = { mode: 'scrollbar', x0: x, sx0: TL.sx }; cv.setPointerCapture(e.pointerId); return; }
    const ht = hit(x, y);
    if (e.button === 2) { menu(e, ht); return; }
    cv.setPointerCapture(e.pointerId);
    const touch = e.pointerType === 'touch';
    if (ht.zone === 'regle' || ht.zone === 'marqueur') {
      if (ht.zone === 'marqueur' && e.detail === 2) { BB.TL.editerMarqueur(ht.mk); return; }
      if (BB.Player.playing) BB.Player.pause();
      drag = { mode: 'scrub' }; scrub(x, e.altKey); return;
    }
    if (ht.zone === 'trans') {
      BB.selTrans = ht.c.id; BB.sel.clear(); BB.emit('selection');
      if (ht.part !== 'corps') drag = { mode: 'transDur', c: ht.c, x0: x };
      redraw(); return;
    }
    if (ht.zone === 'kf') { BB.Player.seek(ht.c.start + ht.f.t); drag = { mode: 'kf', c: ht.c, k: ht.k, f: ht.f, x0: x, t0: ht.f.t }; return; }
    if (ht.zone === 'clip') {
      const c = ht.c;
      if (TL.outil === 'lame' && ht.part === 'corps') { BB.edit('Couper', () => BB.ops.split(c, aimanter(ht.t, pointsAimant(), e.altKey).t)); return; }
      if (e.shiftKey || e.ctrlKey || e.metaKey) BB.select(c.id, true);
      else if (!BB.sel.has(c.id)) BB.select(c.id);
      else { BB.selTrans = null; BB.emit('selection'); }
      if (ht.tr.verrou) { BB.toast('Piste verrouillée', 'warn'); return; }
      if (e.detail === 2 && c.type === 'texte') { BB.Inspecteur.focusTexte(); return; }
      if (ht.part === 'fadeIn' || ht.part === 'fadeOut') { drag = { mode: ht.part, c, x0: x, v0: c[ht.part] }; return; }
      if (ht.part === 'g' || ht.part === 'd') {
        drag = { mode: ht.part === 'g' ? 'trimG' : 'trimD', c, x0: x, o: { start: c.start, dur: c.dur, in: c.in }, pts: pointsAimant(new Set([c.id])) };
        return;
      }
      const ids = Array.from(BB.sel).filter(id => { const f = BB.findClip(id); return f && !f.track.verrou; });
      drag = { mode: 'move', c, ids, x0: x, y0: y, orig: ids.map(id => { const f = BB.findClip(id); return { id, start: f.clip.start, tr: f.track }; }), pts: pointsAimant(new Set(ids)), touch, attente: touch ? performance.now() : 0 };
      return;
    }
    // vide / piste
    if (touch) { drag = { mode: 'pan', x0: x, y0: y, sx0: TL.sx, sy0: TL.sy, tap: true }; return; }
    drag = { mode: 'box', x0: x, y0: y, x1: x, y1: y, add: e.shiftKey, avant: new Set(BB.sel) };
  }
  function scrub(x, alt) {
    let t = Math.max(0, xt(x));
    const a = aimanter(t, pointsAimant().slice(1), alt); snapX = a.s;
    BB.Player.seek(BB.snapT(a.t));
  }
  function onMove(e) {
    const [x, y] = pos(e);
    if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { x, y });
    if (!drag) { hover(x, y); return; }
    const d = drag;
    if (d.mode === 'pinch') {
      if (pointers.size < 2) return;
      const ps = Array.from(pointers.values()), dd = Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y);
      zoomA(d.Z0 * dd / Math.max(10, d.d0), d.cx); return;
    }
    if (d.mode === 'scrollbar') { TL.sx = Math.max(0, d.sx0 + (x - d.x0) / W * TL.scrollBar.D); redraw(); return; }
    if (d.mode === 'scrub') { scrub(x, e.altKey); return; }
    if (d.mode === 'pan') { if (Math.abs(x - d.x0) + Math.abs(y - d.y0) > 6) d.tap = false; TL.sx = Math.max(0, d.sx0 - (x - d.x0) / TL.Z); TL.sy = BB.clamp(d.sy0 - (y - d.y0), 0, Math.max(0, TL.contentH - (H - RULER))); redraw(); return; }
    if (d.mode === 'box') {
      d.x1 = x; d.y1 = y; d.bouge = d.bouge || Math.abs(x - d.x0) + Math.abs(y - d.y0) > 4;
      if (d.bouge) {
        const t0 = xt(Math.min(d.x0, x)), t1 = xt(Math.max(d.x0, x)), y0 = Math.min(d.y0, y), y1 = Math.max(d.y0, y);
        const ids = [];
        for (const r of lay) if (r.y + r.h > y0 && r.y < y1) for (const c of r.tr.clips) if (c.start < t1 && c.start + c.dur > t0) ids.push(c.id);
        BB.sel = new Set(d.add ? [...d.avant, ...ids] : ids); BB.selTrans = null; BB.emit('selection');
      }
      redraw(); return;
    }
    const dt = (x - d.x0) / TL.Z;
    if (d.mode === 'transDur') {
      const c = d.c, prev = BB.ops.precedent(c);
      BB.edit('Durée de transition', () => {
        let dur = prev ? Math.abs(xt(x) - c.start) * 2 : xt(x) - c.start;
        c.transIn.dur = +BB.clamp(dur, 0.1, Math.min(4, c.dur, prev ? prev.dur * 2 : 99)).toFixed(2);
      }, 'drag-trans-' + c.id);
      return;
    }
    if (d.mode === 'kf') {
      BB.edit('Déplacer une image clé', () => { d.f.t = BB.clamp(Math.round((d.t0 + dt) * BB.P.fps) / BB.P.fps, 0, d.c.dur); d.c.kf[d.k].sort((a, b) => a.t - b.t); }, 'drag-kf');
      BB.Player.seek(d.c.start + d.f.t); return;
    }
    if (d.mode === 'fadeIn' || d.mode === 'fadeOut') {
      BB.edit('Fondu', () => { const v = d.mode === 'fadeIn' ? d.v0 + dt : d.v0 - dt; d.c[d.mode] = +BB.clamp(v, 0, d.c.dur / 2).toFixed(2); }, 'drag-fade-' + d.c.id);
      return;
    }
    if (d.mode === 'trimG' || d.mode === 'trimD') { trim(d, dt, e.altKey); return; }
    if (d.mode === 'move') {
      if (!d.bouge && Math.abs(x - d.x0) + Math.abs(y - d.y0) < 4) return;
      if (d.touch && !d.bouge && performance.now() - d.attente < 120) { // glisser sur tactile = défilement si rapide
        drag = { mode: 'pan', x0: d.x0, y0: d.y0, sx0: TL.sx, sy0: TL.sy }; return;
      }
      d.bouge = true;
      BB.edit('Déplacer', () => {
        // aimantation sur le clip principal (début ou fin)
        const o = d.orig.find(o => o.id === d.c.id);
        let ns = Math.max(0, o.start + dt);
        const a1 = aimanter(ns, d.pts, e.altKey), a2 = aimanter(ns + d.c.dur, d.pts, e.altKey);
        if (a1.s != null && (a2.s == null || Math.abs(a1.t - ns) <= Math.abs(a2.t - ns - d.c.dur))) { ns = a1.t; snapX = a1.s; }
        else if (a2.s != null) { ns = a2.t - d.c.dur; snapX = a2.s; } else snapX = null;
        const delta = BB.snapT(ns) - o.start;
        const minStart = Math.min(...d.orig.map(o => o.start));
        const dd = Math.max(-minStart, delta);
        // changement de piste (sélection simple)
        let cible = null;
        if (d.ids.length === 1) { const r = rowAt(y); if (r && r.tr.type === BB.typePiste(d.c.type) && !r.tr.verrou && !(r.tr.sub && d.c.type !== 'texte')) cible = r.tr; }
        for (const oo of d.orig) {
          const f = BB.findClip(oo.id); if (!f) continue;
          f.clip.start = BB.snapT(oo.start + dd);
          if (cible && f.track !== cible) { f.track.clips.splice(f.track.clips.indexOf(f.clip), 1); cible.clips.push(f.clip); }
        }
        BB.P.tracks.forEach(BB.sortTrack);
        d.conflit = d.ids.some(id => { const f = BB.findClip(id); return f && !BB.ops.libre(f.track, f.clip.start, f.clip.dur, id) && !d.ids.some(j => j !== id && false); });
      }, 'drag-move');
      return;
    }
  }
  function trim(d, dt, alt) {
    const c = d.c, o = d.o, tr = BB.trackOf(c.id), m = BB.medias.get(c.src);
    const borne = m && (m.type === 'video' || m.type === 'audio') && !c.freeze;
    const fr = BB.frame();
    BB.edit('Rogner', () => {
      if (d.mode === 'trimG') {
        let ns = o.start + dt;
        const a = aimanter(ns, d.pts, alt); ns = a.t; snapX = a.s;
        // voisin de gauche
        const voisin = tr.clips.filter(x => x !== c && x.start + x.dur <= o.start + 1e-4).reduce((mx, x) => Math.max(mx, x.start + x.dur), 0);
        ns = Math.max(ns, voisin, 0);
        if (borne && !c.reverse) ns = Math.max(ns, o.start - o.in / c.speed);
        if (borne && c.reverse) ns = Math.max(ns, o.start + o.dur - (m.dur - o.in) / c.speed);
        ns = Math.min(ns, o.start + o.dur - fr);
        ns = BB.snapT(ns);
        const dd = ns - o.start;
        c.start = ns; c.dur = o.dur - dd;
        if (!c.freeze && !c.reverse) c.in = Math.max(0, o.in + dd * c.speed);
        // décale les images clés
        shiftKf(c, d, dd);
      } else {
        let ne = o.start + o.dur + dt;
        const a = aimanter(ne, d.pts, alt); ne = a.t; snapX = a.s;
        const voisin = tr.clips.filter(x => x !== c && x.start >= o.start + o.dur - 1e-4).reduce((mn, x) => Math.min(mn, x.start), Infinity);
        ne = Math.min(ne, voisin);
        if (borne && !c.reverse) ne = Math.min(ne, o.start + (m.dur - o.in) / c.speed);
        if (borne && c.reverse) ne = Math.min(ne, o.start + o.dur + o.in / c.speed);
        ne = Math.max(ne, o.start + fr);
        ne = BB.snapT(ne);
        c.dur = ne - o.start;
        if (c.reverse && !c.freeze) c.in = Math.max(0, o.in + (o.dur - c.dur) * c.speed);
      }
    }, 'drag-trim-' + c.id);
  }
  function shiftKf(c, d, dd) {
    if (!d.kf0) d.kf0 = JSON.parse(JSON.stringify(c.kf));
    for (const k in d.kf0) c.kf[k] = d.kf0[k].map(f => Object.assign({}, f, { t: f.t - dd })).filter(f => f.t >= -1e-6 && f.t <= c.dur + 1e-6);
  }
  function onUp(e) {
    pointers.delete(e.pointerId);
    const d = drag; drag = null; snapX = null;
    if (!d) return;
    if (d.mode === 'box' && !d.bouge) { if (!d.add) BB.select([]); const [x] = pos(e); if (BB.Player.playing) BB.Player.pause(); BB.Player.seek(BB.snapT(Math.max(0, xt(x)))); }
    if (d.mode === 'pan' && d.tap) { BB.select([]); const [x] = pos(e); BB.Player.seek(BB.snapT(Math.max(0, xt(x)))); }
    if (d.mode === 'move' && d.bouge) {
      // résout les chevauchements : place libre la plus proche
      let deplace = false;
      for (const id of d.ids) {
        const f = BB.findClip(id); if (!f) continue;
        const { clip: c, track: tr } = f;
        if (BB.ops.libre(tr, c.start, c.dur, id)) continue;
        const autres = tr.clips.filter(o => o !== c);
        const cands = [c.start];
        for (const o of autres) cands.push(o.start + o.dur, o.start - c.dur);
        const ok = cands.filter(s => s >= 0 && BB.ops.libre(tr, s, c.dur, id)).sort((a, b) => Math.abs(a - c.start) - Math.abs(b - c.start));
        if (ok.length) { c.start = BB.snapT(ok[0]); deplace = true; }
        else { const oo = d.orig.find(o => o.id === id); c.start = oo.start; if (tr !== oo.tr) { tr.clips.splice(tr.clips.indexOf(c), 1); oo.tr.clips.push(c); } deplace = true; }
      }
      if (deplace) { BB.P.tracks.forEach(BB.sortTrack); BB.changed(); }
    }
    if (d.mode === 'move' && !d.bouge && !e.shiftKey && !e.ctrlKey && d.ids.length > 1) BB.select(d.c.id);
    redraw();
  }
  function hover(x, y) {
    const ht = hit(x, y);
    let cur = 'default';
    if (ht.zone === 'regle') cur = 'col-resize';
    else if (ht.zone === 'clip') cur = TL.outil === 'lame' ? 'crosshair' : ht.part === 'g' || ht.part === 'd' ? 'ew-resize' : ht.part.startsWith('fade') ? 'pointer' : 'grab';
    else if (ht.zone === 'trans') cur = ht.part === 'corps' ? 'pointer' : 'ew-resize';
    else if (ht.zone === 'kf') cur = 'pointer';
    cv.style.cursor = cur;
    survol = ht;
  }
  function zoomA(Z, cx) {
    const t = xt(cx);
    TL.Z = BB.clamp(Z, 2, 800);
    TL.sx = Math.max(0, t - cx / TL.Z);
    const zr = BB.$('#tlZoom'); if (zr) { zr.value = Math.log(TL.Z); zr.style.setProperty('--p', ((Math.log(TL.Z) - Math.log(2)) / (Math.log(800) - Math.log(2)) * 100) + '%'); }
    redraw();
  }
  TL.zoom = (f, cx) => zoomA(TL.Z * f, cx == null ? Math.max(0, tx(BB.Player.t)) : cx);
  TL.zoomA = zoomA;
  TL.ajuster = function () {
    const D = Math.max(5, BB.duree());
    zoomA((W - 30) / D, 0); TL.sx = 0; redraw();
  };
  function onWheel(e) {
    e.preventDefault();
    const [x] = pos(e);
    if (e.ctrlKey || e.metaKey) { zoomA(TL.Z * Math.exp(-e.deltaY * 0.0022), x); return; }
    const dx = e.shiftKey ? e.deltaY : e.deltaX;
    const dy = e.shiftKey ? 0 : e.deltaY;
    if (Math.abs(dx) > 0) TL.sx = Math.max(0, TL.sx + dx / TL.Z);
    if (dy) {
      const maxY = Math.max(0, TL.contentH - (H - RULER));
      if (maxY > 0) TL.sy = BB.clamp(TL.sy + dy, 0, maxY);
      else TL.sx = Math.max(0, TL.sx + dy / TL.Z);
    }
    redraw();
  }

  /* ---------- menu contextuel ---------- */
  function menu(e, ht) {
    e.preventDefault();
    if (ht.zone === 'clip') {
      const c = ht.c; if (!BB.sel.has(c.id)) BB.select(c.id);
      const m = BB.medias.get(c.src);
      BB.menu(e.clientX, e.clientY, [
        { txt: 'Couper à la tête de lecture', kbd: 'S', action: BB.Cmd.couper },
        { txt: 'Dupliquer', kbd: 'Ctrl D', action: BB.Cmd.dupliquer },
        { txt: 'Supprimer', kbd: 'Suppr', action: () => BB.Cmd.supprimer(false) },
        { txt: 'Supprimer et refermer le trou', kbd: 'Maj Suppr', action: () => BB.Cmd.supprimer(true) },
        '-',
        c.type === 'video' && m && m.hasAudio ? { txt: c.muetAudio ? 'Réactiver le son de la vidéo' : 'Détacher l’audio', action: BB.Cmd.detacherAudio } : null,
        BB.VISUELS.includes(c.type) && c.type !== 'image' ? { txt: 'Arrêt sur image (2 s)', action: BB.Cmd.arretImage } : null,
        c.type === 'video' || c.type === 'audio' || c.type === 'gen' || c.type === 'anim' ? { txt: c.reverse ? 'Lecture normale' : 'Lire à l’envers', action: BB.Cmd.inverser } : null,
        { txt: 'Copier les effets', kbd: 'Ctrl Alt C', action: BB.Cmd.copierEffets },
        { txt: 'Coller les effets', kbd: 'Ctrl Alt V', off: !BB.Cmd.pressePapier, action: BB.Cmd.collerEffets },
        BB.VISUELS.includes(c.type) ? { txt: 'Incrustation (PiP) en coin', action: () => BB.Cmd.pip(c) } : null,
        '-',
        { txt: 'Ajouter une transition d’entrée', off: c.type === 'texte' || c.type === 'audio', action: () => BB.Cmd.transition('fondu', c) },
        { txt: 'Propriétés…', action: () => BB.Inspecteur.ouvrir() }
      ]);
    } else if (ht.zone === 'trans') {
      BB.selTrans = ht.c.id; BB.emit('selection');
      BB.menu(e.clientX, e.clientY, [{ txt: 'Supprimer la transition', action: () => BB.edit('Supprimer la transition', () => { ht.c.transIn = null; BB.selTrans = null; }) }]);
    } else if (ht.zone === 'marqueur') {
      BB.menu(e.clientX, e.clientY, [{ txt: 'Renommer le marqueur', action: () => TL.editerMarqueur(ht.mk) }, { txt: 'Supprimer le marqueur', action: () => BB.edit('Marqueur', () => { BB.P.marqueurs = BB.P.marqueurs.filter(m => m !== ht.mk); }) }]);
    } else if (ht.zone === 'regle') {
      BB.menu(e.clientX, e.clientY, [{ txt: 'Ajouter un marqueur ici', action: () => { BB.Player.seek(xt(pos(e)[0])); BB.Cmd.marqueur(); } }, { txt: 'Effacer les temps (beats)', off: !(BB.P.beats && BB.P.beats.length), action: () => BB.edit('Effacer les beats', () => { BB.P.beats = []; }) }, { txt: 'Effacer tous les marqueurs', action: () => BB.edit('Marqueurs', () => { BB.P.marqueurs = []; }) }]);
    } else if (ht.zone === 'piste') {
      const tc = BB.snapT(Math.max(0, xt(pos(e)[0])));
      BB.menu(e.clientX, e.clientY, [{ txt: 'Coller ici', kbd: 'Ctrl V', off: !BB.App.aPP(), action: () => { BB.Player.seek(tc); BB.App.coller(); } }, { txt: 'Ajouter un marqueur ici', action: () => { BB.Player.seek(tc); BB.Cmd.marqueur(); } }, { txt: 'Tout sélectionner', kbd: 'Ctrl A', action: BB.Cmd.toutSel }]);
    }
  }
  TL.editerMarqueur = async function (mk) {
    const n = await BB.demande('Nom du marqueur', mk.nom || '');
    if (n != null) BB.edit('Marqueur', () => { mk.nom = n.slice(0, 30); });
  };

  /* ---------- glisser-déposer depuis les panneaux ---------- */
  TL.drag = null; // { type, id, dur }
  function onDragOver(e) {
    const D = TL.drag, files = e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files');
    if (!D && !files) return;
    e.preventDefault(); e.dataTransfer.dropEffect = 'copy';
    const [x, y] = pos(e); const r = rowAt(y); let t = Math.max(0, xt(x));
    if (D && (D.type === 'media' || D.type === 'titre' || D.type === 'sticker')) {
      const typ = D.type === 'media' ? BB.medias.get(D.id).type : 'texte';
      const a = aimanter(t, pointsAimant(), e.altKey); t = a.t; snapX = a.s;
      const tt = BB.typePiste(typ);
      ghost = { t, dur: D.dur || 5, tr: r && r.tr.type === tt && !r.tr.verrou ? r.tr : (BB.P.tracks.find(x => x.type === tt && !x.sub) || null) };
    } else ghost = null;
    redraw();
  }
  function onDrop(e) {
    e.preventDefault();
    const [x, y] = pos(e); const r = rowAt(y); const tRaw = Math.max(0, xt(x));
    const D = TL.drag; TL.drag = null;
    const gh = ghost; ghost = null; snapX = null;
    if (!D && e.dataTransfer.files && e.dataTransfer.files.length) { BB.importer(e.dataTransfer.files, { poser: true, at: BB.snapT(tRaw) }); redraw(); return; }
    if (!D) return;
    if (D.type === 'media') { const m = BB.medias.get(D.id); if (m) BB.poserMedia(m, BB.snapT(gh ? gh.t : tRaw), gh ? gh.tr : null); }
    else if (D.type === 'titre') BB.Cmd.ajouterTitre(D.id, BB.snapT(gh ? gh.t : tRaw), gh && !gh.tr?.sub ? gh.tr : null);
    else if (D.type === 'sticker') BB.Cmd.ajouterSticker(D.id, BB.snapT(gh ? gh.t : tRaw));
    else if (D.type === 'trans') {
      // clip dont le début est le plus proche sur la piste vidéo visée
      const tr = r && r.tr.type === 'video' ? r.tr : null;
      const cands = (tr ? tr.clips : BB.P.tracks.filter(t => t.type === 'video').flatMap(t => t.clips));
      let best = null, bd = 1e9; for (const c of cands) { const d = Math.abs(c.start - tRaw); if (d < bd) { bd = d; best = c; } }
      if (best) BB.Cmd.transition(D.id, best); else BB.toast('Dépose la transition entre deux plans vidéo', 'warn');
    } else if (D.type === 'look' || D.type === 'effet') {
      const ht = hit(x, y);
      if (ht.zone === 'clip' && BB.VISUELS.concat('texte').includes(ht.c.type)) { BB.select(ht.c.id); D.type === 'look' ? BB.Cmd.look(D.id, ht.c) : BB.Cmd.effet(D.id, ht.c); }
      else BB.toast('Dépose le filtre sur un clip vidéo ou image', 'warn');
    }
    redraw();
  }

  /* ---------- en-têtes de pistes ---------- */
  const ICO = { video: 'M3 6h13v12H3zM16 10l5-3v10l-5-3', audio: 'M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z', texte: 'M5 6h14M12 6v13M9 19h6' };
  function entetes() {
    const s = BB.P.tracks.map(t => t.id + t.nom + t.muet + t.cache + t.verrou + t.vol + t.type).join('|');
    if (s === sig) return; sig = s;
    hlist.innerHTML = '';
    BB.P.tracks.forEach((tr, i) => {
      const hh = tr.sub ? 27 : HT[tr.type];
      const bt = (txt, on, title, fn, cls) => h('button', { class: 'th-b ' + (cls || '') + (on ? ' on' : ''), title, 'aria-label': title, 'aria-pressed': on ? 'true' : 'false', onclick: e => { e.stopPropagation(); BB.edit(title, fn); } }, txt);
      const nom = h('span', { class: 'th-nom', title: 'Double-clic pour renommer' }, tr.nom);
      nom.ondblclick = async () => { const n = await BB.demande('Nom de la piste', tr.nom); if (n) BB.edit('Renommer la piste', () => { tr.nom = n.slice(0, 24); }); };
      const row = h('div', { class: 'th th-' + tr.type + (tr.sub ? ' th-sub' : ''), style: { height: hh + 'px' }, 'data-id': tr.id },
        h('span', { class: 'th-ico' }, BB.svg(tr.sub ? 'M4 6h16v12H4zM7 14h4M13 14h4M7 11h10' : ICO[tr.type])),
        nom,
        h('span', { class: 'th-bs' },
          tr.type !== 'audio' ? bt('👁', !tr.cache, tr.cache ? 'Afficher la piste' : 'Masquer la piste', () => { tr.cache = !tr.cache; }, 'oeil') : null,
          tr.type !== 'texte' ? bt('M', tr.muet, tr.muet ? 'Réactiver le son' : 'Couper le son de la piste', () => { tr.muet = !tr.muet; }, 'muet') : null,
          bt('🔒', tr.verrou, tr.verrou ? 'Déverrouiller' : 'Verrouiller la piste', () => { tr.verrou = !tr.verrou; }, 'verrou'),
          h('button', { class: 'th-b', title: 'Options de la piste', 'aria-label': 'Options de la piste', onclick: e => { e.stopPropagation(); menuPiste(e, tr, i); } }, '⋯')));
      row.addEventListener('contextmenu', e => { e.preventDefault(); menuPiste(e, tr, i); });
      hlist.appendChild(row);
    });
  }
  function menuPiste(e, tr, i) {
    BB.menu(e.clientX, e.clientY, [
      { txt: 'Renommer', action: async () => { const n = await BB.demande('Nom de la piste', tr.nom); if (n) BB.edit('Renommer', () => { tr.nom = n.slice(0, 24); }); } },
      { txt: 'Monter', off: i === 0, action: () => BB.edit('Ordre des pistes', () => { const a = BB.P.tracks; [a[i - 1], a[i]] = [a[i], a[i - 1]]; }) },
      { txt: 'Descendre', off: i === BB.P.tracks.length - 1, action: () => BB.edit('Ordre des pistes', () => { const a = BB.P.tracks; [a[i + 1], a[i]] = [a[i], a[i + 1]]; }) },
      tr.type === 'audio' ? { txt: 'Volume de la piste : ' + Math.round(tr.vol * 100) + ' %…', action: async () => { const v = await BB.demande('Volume de la piste (%)', Math.round(tr.vol * 100)); if (v != null && isFinite(+v)) BB.edit('Volume piste', () => { tr.vol = BB.clamp(+v / 100, 0, 2); }); } } : null,
      tr.type === 'audio' ? { txt: 'Rôle : ' + ({ voix: 'voix', musique: 'musique' }[tr.role] || 'automatique') + ' (ducking)', action: () => BB.edit('Rôle de piste', () => { tr.role = tr.role === 'voix' ? 'musique' : tr.role === 'musique' ? null : 'voix'; BB.toast('Rôle de la piste : ' + (tr.role || 'automatique')); }) } : null,
      '-',
      { txt: 'Supprimer la piste' + (tr.clips.length ? ' (' + tr.clips.length + ' clips)' : ''), action: async () => { if (tr.clips.length && !await BB.confirm('Supprimer la piste « ' + tr.nom + ' » et ses ' + tr.clips.length + ' clips ?', 'Supprimer')) return; BB.edit('Supprimer la piste', () => { BB.P.tracks.splice(BB.P.tracks.indexOf(tr), 1); tr.clips.forEach(c => BB.sel.delete(c.id)); }); } }
    ]);
  }
  TL.ajouterPiste = function (type) {
    BB.edit('Ajouter une piste', () => {
      const n = BB.P.tracks.filter(t => t.type === type).length + 1;
      const t = BB.newTrack(type, (type === 'video' ? 'Vidéo ' : type === 'audio' ? 'Audio ' : 'Titres ') + n);
      if (type === 'audio') BB.P.tracks.push(t);
      else if (type === 'texte') BB.P.tracks.unshift(t);
      else { const i = BB.P.tracks.findIndex(x => x.type === 'video'); BB.P.tracks.splice(i < 0 ? BB.P.tracks.findIndex(x => x.type === 'audio') : i, 0, t); }
    });
  };

  /* suivi de la tête de lecture pendant la lecture */
  function suivre(t) {
    const x = tx(t);
    if (BB.Player.playing && (x > W - 40 || x < 0)) { TL.sx = Math.max(0, t - 40 / TL.Z); }
    redraw();
  }

  TL.init = function () {
    cv = BB.$('#tlCanvas'); zone = BB.$('#tlZone'); hlist = BB.$('#tlHList');
    g = cv.getContext('2d');
    cv.tabIndex = 0;
    new ResizeObserver(resize).observe(zone);
    cv.addEventListener('pointerdown', onDown);
    cv.addEventListener('pointermove', onMove);
    cv.addEventListener('pointerup', onUp); cv.addEventListener('pointercancel', onUp);
    cv.addEventListener('wheel', onWheel, { passive: false });
    cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('dragover', onDragOver);
    cv.addEventListener('dragleave', () => { ghost = null; snapX = null; redraw(); });
    cv.addEventListener('drop', onDrop);
    cv.addEventListener('dblclick', e => { const [x, y] = pos(e); const ht = hit(x, y); if (ht.zone === 'clip') BB.Inspecteur.ouvrir(); });
    BB.$('#tlHeads').addEventListener('wheel', e => { e.preventDefault(); const maxY = Math.max(0, TL.contentH - (H - RULER)); TL.sy = BB.clamp(TL.sy + e.deltaY, 0, maxY); redraw(); }, { passive: false });
    BB.on('projet', () => { entetes(); redraw(); });
    BB.on('selection', redraw);
    BB.on('medias', redraw);
    BB.on('temps', suivre);
    BB.on('nouveau-projet', () => { sig = ''; entetes(); setTimeout(TL.ajuster, 50); });
    entetes(); resize();
  };
  TL.largeur = () => W;
})();
