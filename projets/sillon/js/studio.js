/* Sillon — studio multipiste : timeline sur canvas, clips, pistes, automation, bibliothèque, inspecteur */
(function () {
  'use strict';
  const SL = window.SL, h = SL.h;
  const S = SL.Studio = {};
  const RULER = 30, SCROLLBAR = 12;
  const V = S.view = { x0: 0, pps: 40, sy: 0, snap: 'beat', tool: 'pointeur', follow: true };
  const sel = S.sel = new Set();
  let cv, ov, g, go, zone, hlist, W = 0, H = 0, dirty = true, drag = null, hover = null;
  const TH = () => (window.innerWidth < 760 ? 62 : window.innerHeight < 860 ? 68 : 78), LANE = () => (window.innerWidth < 760 ? 52 : 60);

  /* ---------- menu flottant ---------- */
  // menu contextuel : souris, tactile et clavier (flèches, Origine/Fin, Entrée, Échap)
  SL.menu = function (x, y, items) {
    document.querySelectorAll('.ctx-menu').forEach(m => m.fermer ? m.fermer(false) : m.remove());
    const avant = document.activeElement;
    const m = h('div', { class: 'ctx-menu', role: 'menu' });
    const fermer = rendFocus => {
      m.remove(); document.removeEventListener('pointerdown', close, true); window.removeEventListener('resize', fermer); window.removeEventListener('blur', fermer);
      if (rendFocus !== false && avant && avant.focus && document.contains(avant)) try { avant.focus({ preventScroll: true }); } catch (e) { }
    };
    m.fermer = fermer;
    for (const it of items) {
      if (!it) { m.appendChild(h('hr')); continue; }
      m.appendChild(h('button', { role: 'menuitem', tabindex: -1, class: it.danger ? 'danger' : '', disabled: it.disabled, onclick: () => { fermer(); it.fn(); } }, h('span', null, it.t), it.k ? h('kbd', null, it.k) : null));
    }
    document.body.appendChild(m);
    const r = m.getBoundingClientRect();
    m.style.left = Math.max(4, Math.min(x, innerWidth - r.width - 6)) + 'px';
    m.style.top = Math.max(4, Math.min(y, innerHeight - r.height - 6)) + 'px';
    const btns = () => SL.$$('button:not([disabled])', m);
    m.addEventListener('keydown', e => {
      const b = btns(), i = b.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); b[(i + 1) % b.length].focus(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); b[(i - 1 + b.length) % b.length].focus(); }
      else if (e.key === 'Home') { e.preventDefault(); b[0].focus(); }
      else if (e.key === 'End') { e.preventDefault(); b[b.length - 1].focus(); }
      else if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); fermer(); }
      e.stopPropagation();
    });
    const close = e => { if (!m.contains(e.target)) fermer(false); };
    setTimeout(() => { document.addEventListener('pointerdown', close, true); window.addEventListener('resize', fermer); window.addEventListener('blur', fermer); }, 0);
    const f = btns()[0]; if (f) f.focus({ preventScroll: true });
    return m;
  };

  /* ---------- géométrie ---------- */
  const tx = t => (t - V.x0) * V.pps;
  const xt = x => x / V.pps + V.x0;
  function rows() {
    const out = []; let y = RULER - V.sy;
    for (const t of SL.P.tracks) { const hh = TH() + (t.auto.show ? LANE() : 0); out.push({ t, y, h: hh, ch: TH() }); y += hh; }
    return out;
  }
  const contentH = () => SL.P.tracks.reduce((a, t) => a + TH() + (t.auto.show ? LANE() : 0), 0);
  function gridStep() {
    const b = SL.beat();
    return { bar: SL.bar(), beat: b, '1/2': b / 2, '1/4': b / 4, '1/8': b / 8, off: 0 }[V.snap] || 0;
  }
  S.snapT = function (t, force) {
    const st = gridStep();
    if (!st || (!force && S.noSnap)) return Math.max(0, t);
    return Math.max(0, Math.round(t / st) * st);
  };
  // magnétisme sur les bords des autres clips, la tête de lecture et la boucle (8 px), en plus de la grille
  S.edges = true;
  function edgeCands(exclude) {
    const out = [SL.E.pos()];
    const L = SL.P.loop; if (L.b > L.a) out.push(L.a, L.b);
    for (const t of SL.P.tracks) for (const c of t.clips) if (!exclude || !exclude.has(c.id)) out.push(c.start, c.start + c.dur);
    return out;
  }
  function snapEdge(ts, exclude) {
    if (!S.edges || S.noSnap) return null;
    let best = null, bd = 8;
    const cands = edgeCands(exclude);
    for (const t of ts) for (const c of cands) { const d = Math.abs((c - t) * V.pps); if (d < bd) { bd = d; best = { d: c - t, at: c }; } }
    return best;
  }
  function hitClip(x, y) {
    for (const r of rows()) {
      if (y < r.y || y >= r.y + r.ch) continue;
      const t = xt(x);
      for (let i = r.t.clips.length - 1; i >= 0; i--) {
        const c = r.t.clips[i], x0 = tx(c.start), x1 = tx(c.start + c.dur);
        if (x >= x0 - 2 && x <= x1 + 2) {
          const edge = SL.isTouch ? 14 : 8, w = x1 - x0;
          let part = 'body';
          if (y - r.y < 16 && w > 40) { if (x - x0 < 18) part = 'fadeIn'; else if (x1 - x < 18) part = 'fadeOut'; }
          if (part === 'body') { if (x - x0 < Math.min(edge, w / 3)) part = 'trimL'; else if (x1 - x < Math.min(edge, w / 3)) part = 'trimR'; }
          return { clip: c, track: r.t, row: r, part, t };
        }
      }
      return { track: r.t, row: r, t };
    }
    return null;
  }
  function rowAt(y) { for (const r of rows()) if (y >= r.y && y < r.y + r.h) return r; return null; }
  function laneAt(y) { for (const r of rows()) if (r.t.auto.show && y >= r.y + r.ch && y < r.y + r.h) return r; return null; }

  /* ---------- construction du DOM ---------- */
  S.init = function () {
    const root = SL.$('#v-studio');
    const snapSel = SL.select([['bar', 'Mesure'], ['beat', 'Temps'], ['1/2', '1/8'], ['1/4', '1/16'], ['1/8', '1/32'], ['off', 'Libre']], V.snap, v => { V.snap = v; dirty = true; }, { id: 'snapSel', 'aria-label': 'Grille magnétique' });
    const bar = h('div', { class: 'st-bar' },
      h('div', { class: 'seg', id: 'toolSeg' },
        h('button', { 'data-tool': 'pointeur', title: 'Pointeur (V)', class: 'on' }, '↖ Pointeur'),
        h('button', { 'data-tool': 'ciseaux', title: 'Ciseaux : clique un clip pour le couper (C)' }, '✂ Ciseaux')),
      h('label', { class: 'sel' }, h('span', null, 'Grille'), snapSel),
      h('button', { class: 'btn', onclick: () => S.addTrack() }, '＋ Piste'),
      h('button', { class: 'btn', onclick: () => SL.$('#fichier').click() }, '⤒ Importer'),
      h('button', { class: 'btn', id: 'btnDemo', onclick: e => SL.menu(e.clientX, e.clientY + 10, [
        { t: 'Néon Nocturne — 124 BPM, 5 pistes', fn: () => SL.loadDemo('A') },
        { t: 'Brume Lo-fi — 88 BPM, 4 pistes', fn: () => SL.loadDemo('B') },
        { t: 'Les deux (pour mashup / DJ)', fn: () => SL.loadDemo('AB') }]) }, '♫ Démos'),
      h('span', { class: 'sp' }),
      h('button', { class: 'tb', title: 'Dézoomer (-)', 'aria-label': 'Dézoomer', onclick: () => S.zoom(1 / 1.4) }, '−'),
      h('button', { class: 'tb', title: 'Zoomer (+)', 'aria-label': 'Zoomer', onclick: () => S.zoom(1.4) }, '+'),
      h('button', { class: 'btn', title: 'Tout voir', onclick: () => S.fit() }, '⇔ Ajuster'),
      h('button', { class: 'btn on', id: 'btnSuivre', title: 'La vue suit la tête de lecture', onclick: e => { V.follow = !V.follow; e.currentTarget.classList.toggle('on', V.follow); } }, 'Suivre'));
    bar.querySelectorAll('#toolSeg button').forEach(b => b.addEventListener('click', () => S.setTool(b.dataset.tool)));

    hlist = h('div', { class: 'tl-hlist' });
    cv = h('canvas', { class: 'tl-cv' }); ov = h('canvas', { class: 'tl-ov' });
    const vide = h('div', { class: 'tl-vide', id: 'tlVide' },
      h('div', { class: 'vide-ico' }, '♫'),
      h('h2', null, 'Ton studio est vide'),
      h('p', null, 'Glisse des fichiers audio ici, importe-les, ou lance une démo synthétisée pour tester tout de suite.'),
      h('div', { class: 'rangee' },
        h('button', { class: 'btn plein', onclick: () => SL.loadDemo('A') }, '▶ Charger la démo'),
        h('button', { class: 'btn', onclick: () => SL.$('#fichier').click() }, '⤒ Importer un morceau')));
    zone = h('div', { class: 'tl-zone' }, cv, ov, vide);
    const tl = h('div', { class: 'tl', id: 'tl' },
      h('div', { class: 'tl-heads' }, h('div', { class: 'tl-corner' }, h('span', null, 'Pistes'), h('button', { class: 'mini', title: 'Ajouter une piste', onclick: () => S.addTrack() }, '＋')), hlist),
      zone);
    const biblio = h('div', { class: 'panel biblio' },
      h('div', { class: 'panel-h' }, h('h3', null, 'Bibliothèque'), h('small', { id: 'biblioN' }), h('span', { class: 'sp' }), h('button', { class: 'mini', onclick: () => SL.$('#fichier').click() }, '⤒ Importer')),
      h('div', { class: 'biblio-l', id: 'biblioL' }));
    const insp = h('div', { class: 'panel inspect', id: 'inspect' });
    root.append(bar, tl, h('div', { class: 'st-bas' }, biblio, insp));

    g = cv.getContext('2d'); go = ov.getContext('2d');
    new ResizeObserver(() => { resize(); }).observe(zone);
    zone.addEventListener('pointerdown', onDown);
    zone.addEventListener('pointermove', onMove);
    zone.addEventListener('pointerup', onUp);
    zone.addEventListener('pointercancel', onUp);
    zone.addEventListener('dblclick', onDbl);
    zone.addEventListener('contextmenu', onCtx);
    zone.addEventListener('wheel', onWheel, { passive: false });
    zone.addEventListener('dragover', e => { if (e.dataTransfer.types.includes('text/sillon-src') || e.dataTransfer.types.includes('Files')) { e.preventDefault(); e.stopPropagation(); hover = { dropX: e.offsetX, dropY: e.offsetY }; } });
    zone.addEventListener('dragleave', () => { hover = null; });
    zone.addEventListener('drop', e => {
      e.preventDefault(); e.stopPropagation(); hover = null;
      const r = rowAt(e.offsetY), at = S.snapT(xt(e.offsetX), true);
      const id = e.dataTransfer.getData('text/sillon-src');
      if (id) S.placeSource(id, r ? r.t.id : null, at);
      else if (e.dataTransfer.files.length) SL.importFiles(e.dataTransfer.files, { at, track: r ? r.t.id : null });
      SL.$('#dropZone').hidden = true;
    });

    SL.on('change', () => { S.cleanSel(); S.renderHeads(); dirty = true; S.renderInspect(); });
    SL.on('projet', () => { sel.clear(); V.x0 = 0; V.sy = 0; S.fit(); });
    SL.on('sources', () => { S.renderBiblio(); dirty = true; });
    SL.on('preview', () => S.renderBiblio());
    SL.on('seek', () => { dirty = true; });
    SL.on('transport', () => { dirty = true; });
    S.renderHeads(); S.renderBiblio(); S.renderInspect();
    requestAnimationFrame(loop);
  };
  S.setTool = function (t) { V.tool = t; SL.$$('#toolSeg button').forEach(b => b.classList.toggle('on', b.dataset.tool === t)); zone.style.cursor = t === 'ciseaux' ? 'crosshair' : ''; };
  S.cleanSel = function () { for (const id of [...sel]) if (!SL.findClip(id)) sel.delete(id); };
  function resize() {
    const r = zone.getBoundingClientRect(); W = r.width; H = r.height;
    if (W < 2 || H < 2) return;
    SL.canvasFit(cv, W, H); SL.canvasFit(ov, W, H);
    g = cv.getContext('2d'); go = ov.getContext('2d');
    const dpr = Math.min(2, window.devicePixelRatio || 1); g.setTransform(dpr, 0, 0, dpr, 0, 0); go.setTransform(dpr, 0, 0, dpr, 0, 0);
    clampScroll(); dirty = true;
  }
  function clampScroll() { V.sy = SL.clamp(V.sy, 0, Math.max(0, contentH() - (H - RULER - SCROLLBAR) + 20)); V.x0 = Math.max(0, V.x0); hlist.style.transform = `translateY(${-V.sy}px)`; }
  S.zoom = function (f, atX) {
    atX = atX == null ? W / 2 : atX;
    const t = xt(atX);
    V.pps = SL.clamp(V.pps * f, 2, 1200);
    V.x0 = Math.max(0, t - atX / V.pps); dirty = true;
  };
  S.fit = function () {
    const end = Math.max(SL.projEnd(), SL.bar() * 8);
    if (W > 0) V.pps = SL.clamp((W - 30) / end, 2, 1200);
    V.x0 = 0; dirty = true;
  };
  S.redraw = () => { dirty = true; };

  /* ---------- en-têtes de pistes ---------- */
  S.renderHeads = function () {
    if (!hlist) return;
    const P = SL.P;
    hlist.textContent = '';
    P.tracks.forEach((t, i) => {
      const col = SL.couleur(t.couleur);
      const nom = h('span', { class: 'th-nom', title: 'Double-clic pour renommer' }, t.nom);
      nom.addEventListener('dblclick', async () => { const n = await SL.prompt('Nom de la piste', t.nom); if (n) SL.mut('nom', () => { t.nom = n.slice(0, 30); }); });
      const vol = h('input', { type: 'range', min: 0, max: 1.4, step: 0.01, value: t.vol, class: 'th-vol', 'aria-label': 'Volume ' + t.nom, title: 'Volume' });
      vol.style.setProperty('--p', (t.vol / 1.4 * 100) + '%');
      vol.addEventListener('input', () => { SL.checkpoint('vol' + t.id); t.vol = +vol.value; vol.style.setProperty('--p', (t.vol / 1.4 * 100) + '%'); SL.E.applyAll(); });
      vol.addEventListener('dblclick', () => { t.vol = 0.8; vol.value = 0.8; SL.E.applyAll(); });
      const pan = SL.knob({ nom: 'Pan', min: -1, max: 1, def: 0, val: t.pan, petit: true, bipolaire: true, fmt: v => Math.abs(v) < 0.02 ? 'C' : (v < 0 ? 'G' : 'D') + Math.round(Math.abs(v) * 100), onInput: v => { SL.checkpoint('pan' + t.id); t.pan = v; SL.E.applyAll(); } });
      const meter = h('div', { class: 'th-vu' }, h('i'));
      const btn = (txt, cls, on, title, fn) => h('button', { class: 'mini ' + cls + (on ? ' on' : ''), title, 'aria-pressed': on ? 'true' : 'false', onclick: fn }, txt);
      const lane = t.auto.show ? h('div', { class: 'th-lane', style: { height: LANE() + 'px' } },
        SL.select(Object.entries(SL.AUTO).map(([k, a]) => [k, a.nom]), t.auto.param, v => SL.mut('lane', () => { t.auto.param = v; })),
        t.auto.param === 'wet' && t.fx.length ? SL.select(t.fx.filter(f => SL.FX.DEFS[f.type].mix !== false).map(f => [f.id, SL.FX.DEFS[f.type].nom]), t.auto.target, v => SL.mut('cible', () => { t.auto.target = v; })) : null,
        h('button', { class: 'mini', title: 'Effacer les points de cette automation', onclick: () => SL.mut('auto', () => { t.auto[t.auto.param] = []; }, true) }, '⌫')) : null;
      const el = h('div', { class: 'th' + (S.selTrack === t.id ? ' choisie' : ''), style: { height: (TH() + (t.auto.show ? LANE() : 0)) + 'px', '--c': col }, 'data-id': t.id },
        h('div', { class: 'th-main', style: { height: TH() + 'px' } },
          h('div', { class: 'th-l1' }, h('i', { class: 'th-col', title: 'Changer la couleur', onclick: () => SL.mut('coul', () => { t.couleur = (t.couleur + 1) % SL.COULEURS.length; }) }), nom),
          h('div', { class: 'th-l2' },
            btn('M', 'm', t.mute, 'Muet', () => SL.mut('mute', () => { t.mute = !t.mute; })),
            btn('S', 's', t.solo, 'Solo', () => SL.mut('solo', () => { t.solo = !t.solo; })),
            btn('FX' + (t.fx.length ? ' ' + t.fx.length : ''), 'fx' + (t.fx.length ? ' a-fx' : ''), false, 'Effets de la piste', () => { SL.Effets.open(t.id); }),
            btn('A', 'a', t.auto.show, 'Automation (volume, filtre, mix d\'effet)', () => SL.mut('lane', () => { t.auto.show = !t.auto.show; })),
            btn('⋯', 'plus', false, 'Plus', e => trackMenu(t, e))),
          h('div', { class: 'th-l3' }, vol, pan, meter)),
        lane);
      el.addEventListener('pointerdown', e => { if (e.target.closest('button,input,select,.knob')) return; S.selTrack = t.id; SL.$$('.th', hlist).forEach(x => x.classList.toggle('choisie', x === el)); });
      el._vu = meter.firstChild;
      hlist.appendChild(el);
    });
    SL.$('#tlVide').hidden = P.tracks.length > 0;
    clampScroll();
  };
  function trackMenu(t, e) {
    const r = e.currentTarget.getBoundingClientRect();
    SL.menu(r.left, r.bottom + 4, [
      { t: 'Renommer', fn: async () => { const n = await SL.prompt('Nom de la piste', t.nom); if (n) SL.mut('nom', () => { t.nom = n.slice(0, 30); }); } },
      { t: 'Dupliquer la piste', fn: () => SL.mut('dup', () => { const c = JSON.parse(JSON.stringify(t)); c.id = SL.uid('t'); c.nom = t.nom + ' (copie)'; c.clips.forEach(x => x.id = SL.uid('c')); c.fx.forEach(f => f.id = SL.uid('f')); SL.P.tracks.splice(SL.P.tracks.indexOf(t) + 1, 0, c); }, true) },
      { t: 'Monter', disabled: SL.P.tracks.indexOf(t) === 0, fn: () => SL.mut('ordre', () => { const i = SL.P.tracks.indexOf(t); SL.P.tracks.splice(i, 1); SL.P.tracks.splice(i - 1, 0, t); }, true) },
      { t: 'Descendre', disabled: SL.P.tracks.indexOf(t) === SL.P.tracks.length - 1, fn: () => SL.mut('ordre', () => { const i = SL.P.tracks.indexOf(t); SL.P.tracks.splice(i, 1); SL.P.tracks.splice(i + 1, 0, t); }, true) },
      { t: 'Effets…', fn: () => SL.Effets.open(t.id) },
      { t: 'Exporter cette piste (WAV)', fn: () => SL.Projet.exportStem(t.id) },
      null,
      { t: 'Supprimer la piste', danger: true, fn: () => S.delTrack(t.id) }]);
  }
  S.addTrack = function (nom, couleur) {
    let t;
    SL.mut('piste', () => { t = SL.newTrack(nom, couleur); SL.P.tracks.push(t); }, true);
    S.selTrack = t.id;
    return t;
  };
  S.delTrack = function (id) { SL.mut('supp', () => { SL.P.tracks = SL.P.tracks.filter(t => t.id !== id); }, true); };
  S.placeSource = function (srcId, trackId, at, o) {
    const s = SL.src.get(srcId); if (!s) return;
    let c;
    SL.mut('poser', () => {
      let t = trackId && SL.track(trackId);
      if (!t) { t = SL.newTrack(s.nom.slice(0, 28)); SL.P.tracks.push(t); }
      c = SL.newClip(srcId, at || 0, o);
      t.clips.push(c);
      S.selTrack = t.id;
    }, true);
    sel.clear(); sel.add(c.id);
    if (SL.projEnd() > xt(W)) S.fit();
    SL.E.refresh();
    return c;
  };
  S.addSourceAsTrack = (srcId, at, o) => S.placeSource(srcId, null, at, o);

  /* ---------- dessin ---------- */
  function hexA(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }
  function draw() {
    if (!W) return;
    const P = SL.P, bpm = P.bpm;
    g.clearRect(0, 0, W, H);
    g.fillStyle = '#0b0814'; g.fillRect(0, 0, W, H);
    const R = rows();
    // fonds des pistes
    R.forEach((r, i) => {
      g.fillStyle = i % 2 ? '#0d0a17' : '#0f0b1a'; g.fillRect(0, r.y, W, r.ch);
      if (r.t.auto.show) { g.fillStyle = '#09070f'; g.fillRect(0, r.y + r.ch, W, r.h - r.ch); }
      if (S.selTrack === r.t.id) { g.fillStyle = 'rgba(167,139,250,.04)'; g.fillRect(0, r.y, W, r.h); }
      g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(0, r.y + r.h - 1, W, 1);
    });
    // grille
    const beat = 60 / bpm, barS = beat * P.num, bpx = barS * V.pps;
    let barEvery = 1; while (bpx * barEvery < 36) barEvery *= 2;
    const sub = beat * V.pps > 90 ? 4 : beat * V.pps > 45 ? 2 : 1;
    const tStart = xt(0), tEnd = xt(W);
    const lastY = R.length ? R[R.length - 1].y + R[R.length - 1].h : RULER;
    if (bpx > 24) {
      const st = beat / sub;
      for (let k = Math.floor(tStart / st); k * st <= tEnd; k++) {
        const x = Math.round(tx(k * st)) + 0.5;
        const isBar = k % (sub * P.num) === 0, isBeat = k % sub === 0;
        if (isBar) continue;
        g.fillStyle = isBeat ? 'rgba(255,255,255,.055)' : 'rgba(255,255,255,.025)';
        g.fillRect(x, RULER, 1, Math.max(0, lastY - RULER));
      }
    }
    for (let k = Math.floor(tStart / barS / barEvery) * barEvery; k * barS <= tEnd; k += barEvery) {
      const x = Math.round(tx(k * barS)) + 0.5;
      g.fillStyle = 'rgba(167,139,250,.16)'; g.fillRect(x, RULER, 1, Math.max(0, lastY - RULER));
    }
    // boucle (zone)
    const L = P.loop;
    if (L.b > L.a) {
      const xa = tx(L.a), xb = tx(L.b);
      if (L.on) { g.fillStyle = 'rgba(94,234,212,.045)'; g.fillRect(xa, RULER, xb - xa, Math.max(0, lastY - RULER)); }
    }
    // clips
    g.save(); g.beginPath(); g.rect(0, RULER, W, H - RULER - SCROLLBAR); g.clip();
    for (const r of R) {
      if (r.y > H || r.y + r.h < RULER) continue;
      for (const c of r.t.clips) {
        const x0 = tx(c.start), x1 = tx(c.start + c.dur);
        if (x1 < 0 || x0 > W) continue;
        drawClip(c, r.t, x0, r.y + 3, x1 - x0, r.ch - 6, sel.has(c.id));
      }
      if (r.t.auto.show) drawLane(r);
    }
    // aperçu de dépôt
    if (hover && hover.dropX != null) { g.fillStyle = 'rgba(244,114,182,.5)'; g.fillRect(tx(S.snapT(xt(hover.dropX), true)), RULER, 2, H); }
    if (drag && drag.kind === 'band') {
      const x = Math.min(drag.x0, drag.x1), y = Math.min(drag.y0, drag.y1);
      g.fillStyle = 'rgba(167,139,250,.12)'; g.strokeStyle = 'rgba(167,139,250,.7)'; g.lineWidth = 1;
      g.fillRect(x, y, Math.abs(drag.x1 - drag.x0), Math.abs(drag.y1 - drag.y0)); g.strokeRect(x + 0.5, y + 0.5, Math.abs(drag.x1 - drag.x0), Math.abs(drag.y1 - drag.y0));
    }
    g.restore();
    // règle
    const grd = g.createLinearGradient(0, 0, 0, RULER); grd.addColorStop(0, '#171026'); grd.addColorStop(1, '#120c1f');
    g.fillStyle = grd; g.fillRect(0, 0, W, RULER);
    g.fillStyle = 'rgba(167,139,250,.25)'; g.fillRect(0, RULER - 1, W, 1);
    if (L.b > L.a) {
      const xa = tx(L.a), xb = tx(L.b);
      g.fillStyle = L.on ? 'rgba(94,234,212,.32)' : 'rgba(255,255,255,.08)';
      SL.rrect(g, xa, 3, xb - xa, 10, 3); g.fill();
      g.fillStyle = L.on ? '#5eead4' : 'rgba(255,255,255,.3)'; g.fillRect(xa, 3, 2, 10); g.fillRect(xb - 2, 3, 2, 10);
    }
    g.font = '600 11px ui-monospace,Consolas,monospace'; g.textBaseline = 'middle';
    for (let k = Math.floor(tStart / barS / barEvery) * barEvery; k * barS <= tEnd; k += barEvery) {
      const x = Math.round(tx(k * barS)) + 0.5;
      g.fillStyle = 'rgba(236,230,255,.55)'; g.fillRect(x, 14, 1, RULER - 14);
      g.fillStyle = '#cfc4f0'; g.fillText(String(k + 1), x + 4, 21);
    }
    if (bpx > 60) for (let k = Math.floor(tStart / beat); k * beat <= tEnd; k++) { if (k % P.num === 0) continue; const x = Math.round(tx(k * beat)) + 0.5; g.fillStyle = 'rgba(236,230,255,.22)'; g.fillRect(x, 22, 1, RULER - 22); }
    // barre de défilement horizontale
    const end = Math.max(SL.projEnd() + barS * 2, tEnd);
    const sbX = V.x0 / end * W, sbW = Math.max(30, (tEnd - tStart) / end * W);
    g.fillStyle = '#0a0711'; g.fillRect(0, H - SCROLLBAR, W, SCROLLBAR);
    g.fillStyle = 'rgba(167,139,250,.35)'; SL.rrect(g, sbX, H - SCROLLBAR + 3, Math.min(sbW, W - sbX), SCROLLBAR - 6, 3); g.fill();
    S.sb = { x: sbX, w: sbW, end };
  }
  function drawClip(c, t, x, y, w, hh, on) {
    const col = SL.couleur(t.couleur), s = SL.src.get(c.src);
    const muted = t.mute;
    g.globalAlpha = muted ? 0.45 : 1;
    SL.rrect(g, x, y, Math.max(2, w), hh, 6);
    g.fillStyle = hexA(col, on ? 0.3 : 0.17); g.fill();
    g.lineWidth = on ? 2 : 1; g.strokeStyle = on ? '#fff' : hexA(col, 0.7); g.stroke();
    // bandeau
    g.save(); SL.rrect(g, x, y, Math.max(2, w), hh, 6); g.clip();
    g.fillStyle = hexA(col, on ? 0.55 : 0.38); g.fillRect(x, y, w, 15);
    if (w > 26) {
      g.fillStyle = '#fff'; g.font = '600 10.5px "Segoe UI",system-ui,sans-serif'; g.textBaseline = 'middle';
      const lab = (c.nom || (s ? s.nom : '?')) + (c.loop ? '  ⟳' : '') + ((c.rate || 1) !== 1 ? '  ×' + (+c.rate).toFixed(2) : '');
      g.fillText(lab, x + 6, y + 8, Math.max(10, w - 12));
    }
    // forme d'onde
    if (s) {
      const pk = SL.peaks(s), bd = s.buf.duration, rate = c.rate || 1;
      const top = y + 17, wh = hh - 19, mid = top + wh / 2, amp = wh / 2 * Math.min(1.6, c.gain == null ? 1 : c.gain) * 0.95;
      const xa = Math.max(Math.floor(x), 0), xb = Math.min(Math.ceil(x + w), W);
      const L = c.loop ? Math.min(c.len, bd - c.off) : 0;
      g.fillStyle = hexA(col, 0.95);
      const dt = rate / V.pps;
      for (let px = xa; px < xb; px++) {
        const tt = (px - x) / V.pps;
        let b0 = c.loop && L > 0.01 ? c.off + ((((c.ph || 0) + tt * rate) % L) + L) % L : c.off + tt * rate;
        if (b0 > bd) continue;
        const [mn, mx] = SL.peakRange(pk, b0, b0 + dt);
        const fadeG = Math.min(1, c.fi ? tt / c.fi : 1, c.fo ? (c.dur - tt) / c.fo : 1);
        const a = amp * Math.max(0, fadeG);
        const y0 = mid - mx * a, y1 = mid - mn * a;
        g.fillRect(px, y0, 1, Math.max(1, y1 - y0));
      }
      // repères de boucle
      if (c.loop && L > 0.01) {
        g.fillStyle = 'rgba(255,255,255,.35)';
        for (let k = 1; ; k++) { const tl = (k * L - (c.ph || 0)) / rate; if (tl >= c.dur) break; if (tl <= 0) continue; const lx = x + tl * V.pps; if (lx > W) break; for (let yy = y + 16; yy < y + hh; yy += 6) g.fillRect(lx, yy, 1, 3); }
      }
    }
    // fondus
    g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1.2;
    if (c.fi > 0) { g.beginPath(); g.moveTo(x, y + hh); g.lineTo(x + c.fi * V.pps, y + 16); g.stroke(); }
    if (c.fo > 0) { g.beginPath(); g.moveTo(x + w - c.fo * V.pps, y + 16); g.lineTo(x + w, y + hh); g.stroke(); }
    if (on && w > 40) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x + Math.max(6, c.fi * V.pps), y + 16, 3.5, 0, 7); g.arc(x + w - Math.max(6, c.fo * V.pps), y + 16, 3.5, 0, 7); g.fill(); }
    g.restore();
    g.globalAlpha = 1;
  }
  function drawLane(r) {
    const t = r.t, A = t.auto, pts = A[A.param], def = SL.AUTO[A.param].def;
    const y = r.y + r.ch, hh = r.h - r.ch, col = SL.couleur(t.couleur);
    const vy = v => y + 6 + (1 - v) * (hh - 12);
    g.fillStyle = 'rgba(255,255,255,.35)'; g.font = '600 10px "Segoe UI",system-ui'; g.textBaseline = 'top';
    g.fillText(SL.AUTO[A.param].nom + (pts.length ? '' : ' — clique pour ajouter des points'), 8, y + 4);
    g.strokeStyle = col; g.lineWidth = 2;
    g.beginPath();
    if (!pts.length) { g.setLineDash([4, 4]); g.moveTo(0, vy(def)); g.lineTo(W, vy(def)); g.stroke(); g.setLineDash([]); return; }
    g.moveTo(0, vy(pts[0].v));
    for (const p of pts) g.lineTo(tx(p.t), vy(p.v));
    g.lineTo(W, vy(pts[pts.length - 1].v)); g.stroke();
    g.fillStyle = hexA(col, 0.12); g.lineTo(W, y + hh); g.lineTo(0, y + hh); g.closePath(); g.fill();
    for (const p of pts) { const px = tx(p.t); if (px < -6 || px > W + 6) continue; g.fillStyle = '#0b0814'; g.beginPath(); g.arc(px, vy(p.v), 5, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.stroke(); }
  }
  let ovKey = '';
  function drawOverlay() {
    const pos = SL.E.pos();
    // ne redessine que si quelque chose a bougé (tête, survol ciseaux, repère de magnétisme)
    const k = Math.round(tx(pos) * 2) + '|' + SL.E.playing + '|' + (hover && V.tool === 'ciseaux' && hover.clip ? Math.round(hover.x) : '') + '|' + S.guide + '|' + V.x0 + '|' + V.pps + '|' + W + '|' + H;
    if (k === ovKey) return;
    ovKey = k;
    go.clearRect(0, 0, W, H);
    if (S.guide != null) { const gx = Math.round(tx(S.guide)) + 0.5; go.strokeStyle = '#5eead4'; go.setLineDash([3, 3]); go.beginPath(); go.moveTo(gx, RULER); go.lineTo(gx, H - SCROLLBAR); go.stroke(); go.setLineDash([]); }
    const x = Math.round(tx(pos)) + 0.5;
    if (x >= -2 && x <= W + 2) {
      go.fillStyle = '#f472b6'; go.fillRect(x - 0.5, 0, 2, H - SCROLLBAR);
      go.beginPath(); go.moveTo(x - 6, 0); go.lineTo(x + 7, 0); go.lineTo(x + 0.5, 9); go.closePath(); go.fill();
      if (SL.E.playing) { go.fillStyle = 'rgba(244,114,182,.12)'; go.fillRect(x - 8, RULER, 8, H - RULER - SCROLLBAR); }
    }
    if (hover && hover.x != null && !drag && V.tool === 'ciseaux' && hover.clip) {
      const cx = tx(S.snapT(xt(hover.x))); go.strokeStyle = '#fbbf24'; go.setLineDash([4, 3]); go.beginPath(); go.moveTo(cx + 0.5, hover.row.y); go.lineTo(cx + 0.5, hover.row.y + hover.row.ch); go.stroke(); go.setLineDash([]);
    }
  }
  function loop() {
    requestAnimationFrame(loop);
    if (!document.body.classList.contains('vue-studio') || !W) return;
    const E = SL.E;
    if (E.playing && V.follow && !drag) {
      const x = tx(E.pos());
      if (x > W * 0.88 || x < 0) { V.x0 = Math.max(0, E.pos() - (W * 0.12) / V.pps); dirty = true; }
    }
    if (dirty) { dirty = false; draw(); }
    drawOverlay();
    // vumètres des pistes (seulement pendant la lecture, et une dernière fois pour les remettre à zéro)
    if (E.G && (E.playing || S._vuOn)) {
      S._vuOn = E.playing;
      const buf = S._vuBuf || (S._vuBuf = new Float32Array(512));
      for (const el of hlist.children) {
        const tg = E.G.tracks.get(el.dataset.id); if (!tg || !tg.an || !el._vu) continue;
        let p = 0;
        if (E.playing) { tg.an.getFloatTimeDomainData(buf); for (let i = 0; i < buf.length; i++) { const a = Math.abs(buf[i]); if (a > p) p = a; } }
        const v = p > 0 ? Math.max(0, 1 + SL.gainToDb(p) / 48) : 0;
        el._vu.style.transform = `scaleY(${v.toFixed(3)})`;
        el._vu.classList.toggle('clip', p > 0.99);
      }
    }
  }

  /* ---------- interactions ---------- */
  const pointers = new Map();
  function local(e) { const r = zone.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  function onDown(e) {
    if (e.target.closest('.tl-vide')) return;
    SL.E.resume();
    const p = local(e);
    pointers.set(e.pointerId, p);
    try { zone.setPointerCapture(e.pointerId); } catch (_) { }
    if (pointers.size === 2) { const [a, b] = [...pointers.values()]; drag = { kind: 'pinch', d0: Math.hypot(a.x - b.x, a.y - b.y), pps0: V.pps, t: xt((a.x + b.x) / 2), x: (a.x + b.x) / 2 }; return; }
    if (e.button === 1) { drag = { kind: 'pan', x: p.x, y: p.y, x0: V.x0, sy: V.sy }; return; }
    if (e.button === 2) return;
    S.noSnap = e.shiftKey;
    // barre de défilement
    if (p.y > H - SCROLLBAR) { drag = { kind: 'sb', x: p.x, x0: V.x0, end: S.sb.end }; if (p.x < S.sb.x || p.x > S.sb.x + S.sb.w) { V.x0 = Math.max(0, p.x / W * S.sb.end - (W / V.pps) / 2); drag.x0 = V.x0; dirty = true; } return; }
    // règle : clic = déplacer la tête, glisser = boucle
    if (p.y < RULER) { drag = { kind: 'ruler', x: p.x, t: S.snapT(xt(p.x), true), moved: false }; return; }
    // automation
    const lr = laneAt(p.y);
    if (lr) {
      const t = lr.t, A = t.auto, pts = A[A.param], y = lr.y + lr.ch, hh = lr.h - lr.ch;
      const vOf = py => SL.clamp(1 - (py - y - 6) / (hh - 12), 0, 1);
      let idx = pts.findIndex(q => Math.abs(tx(q.t) - p.x) < 8 && Math.abs(y + 6 + (1 - q.v) * (hh - 12) - p.y) < 8);
      SL.checkpoint();
      let pt = pts[idx];
      if (idx < 0) { pt = { t: S.snapT(xt(p.x)), v: vOf(p.y) }; pts.push(pt); pts.sort((a, b) => a.t - b.t); if (pts.length === 1) SL.changed(true); }
      drag = { kind: 'auto', t, pts, pt, vOf };
      dirty = true; return;
    }
    const hit = hitClip(p.x, p.y);
    if (!hit) { if (!e.shiftKey) sel.clear(); drag = SL.isTouch || e.pointerType === 'touch' ? { kind: 'pan', x: p.x, y: p.y, x0: V.x0, sy: V.sy, tap: true } : { kind: 'band', x0: p.x, y0: p.y, x1: p.x, y1: p.y }; dirty = true; S.renderInspect(); return; }
    S.selTrack = hit.track.id; SL.$$('.th', hlist).forEach(x => x.classList.toggle('choisie', x.dataset.id === hit.track.id));
    if (!hit.clip) { if (!e.shiftKey) sel.clear(); drag = SL.isTouch || e.pointerType === 'touch' ? { kind: 'pan', x: p.x, y: p.y, x0: V.x0, sy: V.sy, tap: true } : { kind: 'band', x0: p.x, y0: p.y, x1: p.x, y1: p.y, seekT: xt(p.x) }; dirty = true; S.renderInspect(); return; }
    const c = hit.clip;
    if (V.tool === 'ciseaux') { S.split([c.id], S.snapT(hit.t)); return; }
    if (e.shiftKey && !hit.part.startsWith('trim')) { sel.has(c.id) ? sel.delete(c.id) : sel.add(c.id); }
    else if (!sel.has(c.id)) { sel.clear(); sel.add(c.id); }
    dirty = true; S.renderInspect();
    if (hit.part === 'trimL' || hit.part === 'trimR' || hit.part === 'fadeIn' || hit.part === 'fadeOut') { drag = { kind: hit.part, c, o: Object.assign({}, c), x: p.x, moved: false }; return; }
    const ti = SL.P.tracks.indexOf(hit.track);
    drag = { kind: 'move', x: p.x, y: p.y, anchor: c, ti, moved: false, dup: e.ctrlKey || e.metaKey || e.altKey, orig: null };
  }
  function onMove(e) {
    const p = local(e);
    if (pointers.has(e.pointerId)) pointers.set(e.pointerId, p);
    if (!drag) {
      const hit = p.y > RULER && p.y < H - SCROLLBAR ? hitClip(p.x, p.y) : null;
      hover = hit ? { x: p.x, clip: hit.clip, row: hit.row } : null;
      zone.style.cursor = V.tool === 'ciseaux' ? 'crosshair' : !hit || !hit.clip ? (laneAt(p.y) ? 'crosshair' : '') : hit.part.startsWith('trim') ? 'ew-resize' : hit.part.startsWith('fade') ? 'nesw-resize' : 'grab';
      return;
    }
    S.noSnap = e.shiftKey;
    const P = SL.P;
    switch (drag.kind) {
      case 'pinch': {
        if (pointers.size < 2) return;
        const [a, b] = [...pointers.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y);
        V.pps = SL.clamp(drag.pps0 * d / Math.max(10, drag.d0), 2, 1200); V.x0 = Math.max(0, drag.t - drag.x / V.pps); dirty = true; return;
      }
      case 'pan': if (Math.abs(p.x - drag.x) + Math.abs(p.y - drag.y) > 6) drag.tap = false; V.x0 = Math.max(0, drag.x0 - (p.x - drag.x) / V.pps); V.sy = drag.sy - (p.y - drag.y); clampScroll(); dirty = true; return;
      case 'sb': V.x0 = Math.max(0, drag.x0 + (p.x - drag.x) / W * drag.end); dirty = true; return;
      case 'ruler': {
        if (Math.abs(p.x - drag.x) > 5) drag.moved = true;
        if (drag.moved) { const t = S.snapT(xt(p.x), true); P.loop.a = Math.min(drag.t, t); P.loop.b = Math.max(drag.t, t); P.loop.on = P.loop.b - P.loop.a > 0.05; dirty = true; SL.emit('loop'); }
        return;
      }
      case 'band': {
        drag.x1 = p.x; drag.y1 = p.y;
        const ta = xt(Math.min(drag.x0, drag.x1)), tb = xt(Math.max(drag.x0, drag.x1)), ya = Math.min(drag.y0, drag.y1), yb = Math.max(drag.y0, drag.y1);
        if (!e.shiftKey) sel.clear();
        for (const r of rows()) if (r.y + r.ch > ya && r.y < yb) for (const c of r.t.clips) if (c.start < tb && c.start + c.dur > ta) sel.add(c.id);
        dirty = true; return;
      }
      case 'auto': { drag.pt.t = Math.max(0, S.snapT(xt(p.x))); drag.pt.v = drag.vOf(p.y); drag.pts.sort((a, b) => a.t - b.t); dirty = true; return; }
      case 'trimL': case 'trimR': case 'fadeIn': case 'fadeOut': {
        if (!drag.moved) { if (Math.abs(p.x - drag.x) < 3) return; drag.moved = true; SL.checkpoint(); }
        const c = drag.c, o = drag.o, rate = c.rate || 1, s = SL.src.get(c.src), bd = s ? s.buf.duration : 1e9;
        if (drag.kind === 'trimR') {
          const se = snapEdge([xt(p.x)], new Set([c.id]));
          let end = se ? se.at : S.snapT(xt(p.x)); S.guide = se ? se.at : null;
          let maxDur = c.loop ? 1e9 : (bd - c.off) / rate;
          c.dur = SL.clamp(end - c.start, 0.02, maxDur);
          c.fo = Math.min(c.fo, c.dur / 2);
        } else if (drag.kind === 'trimL') {
          const se = snapEdge([xt(p.x)], new Set([c.id]));
          let st = se ? se.at : S.snapT(xt(p.x)); S.guide = se ? se.at : null;
          st = Math.min(st, o.start + o.dur - 0.02);
          let d = st - o.start;
          if (!c.loop) d = Math.max(d, -o.off / rate);
          c.start = o.start + d; c.dur = o.dur - d;
          if (c.loop) c.ph = (o.ph || 0) + d * rate; else c.off = o.off + d * rate;
          c.fi = Math.min(c.fi, c.dur / 2);
        } else if (drag.kind === 'fadeIn') c.fi = SL.clamp(xt(p.x) - c.start, 0, c.dur - (c.fo || 0));
        else c.fo = SL.clamp(c.start + c.dur - xt(p.x), 0, c.dur - (c.fi || 0));
        dirty = true; S.renderInspect(); return;
      }
      case 'move': {
        if (!drag.moved) {
          if (Math.abs(p.x - drag.x) + Math.abs(p.y - drag.y) < 4) return;
          drag.moved = true; SL.checkpoint();
          if (drag.dup) {
            const nsel = new Set();
            for (const id of sel) { const f = SL.findClip(id); const cc = Object.assign({}, f.clip, { id: SL.uid('c') }); f.track.clips.push(cc); nsel.add(cc.id); if (f.clip === drag.anchor) drag.anchor = cc; }
            sel.clear(); nsel.forEach(i => sel.add(i));
          }
          drag.orig = new Map(); for (const id of sel) { const f = SL.findClip(id); drag.orig.set(id, { start: f.clip.start, ti: SL.P.tracks.indexOf(f.track) }); }
          zone.style.cursor = 'grabbing';
        }
        const a = drag.orig.get(drag.anchor.id);
        let ns = S.snapT(a.start + (p.x - drag.x) / V.pps);
        const raw = a.start + (p.x - drag.x) / V.pps, se = snapEdge([raw, raw + drag.anchor.dur], sel);
        S.guide = null;
        if (se && Math.abs(se.d * V.pps) < Math.abs((ns - raw) * V.pps) + 0.5) { ns = Math.max(0, raw + se.d); S.guide = se.at; }
        const dt = ns - a.start;
        const r = rowAt(p.y); const dti = r ? P.tracks.indexOf(r.t) - drag.ti : 0;
        let minStart = Infinity, minTi = Infinity, maxTi = -Infinity;
        for (const [, o] of drag.orig) { minStart = Math.min(minStart, o.start); minTi = Math.min(minTi, o.ti); maxTi = Math.max(maxTi, o.ti); }
        const ddt = Math.max(dt, -minStart), dd = SL.clamp(dti, -minTi, P.tracks.length - 1 - maxTi);
        for (const [id, o] of drag.orig) {
          const f = SL.findClip(id); if (!f) continue;
          f.clip.start = o.start + ddt;
          const nt = P.tracks[o.ti + dd];
          if (nt && nt !== f.track) { f.track.clips.splice(f.track.clips.indexOf(f.clip), 1); nt.clips.push(f.clip); }
        }
        dirty = true; return;
      }
    }
  }
  function onUp(e) {
    pointers.delete(e.pointerId);
    S.guide = null;
    if (!drag) return;
    const d = drag; drag = null;
    const p = local(e);
    if (d.kind === 'ruler' && !d.moved) SL.E.seek(Math.max(0, xt(p.x)));
    if (d.kind === 'ruler' && d.moved) { SL.changed(); SL.E.refresh(); }
    if (d.kind === 'band' && Math.abs(d.x1 - d.x0) < 4 && Math.abs(d.y1 - d.y0) < 4) SL.E.seek(Math.max(0, S.snapT(xt(p.x))));
    if (d.kind === 'pan' && d.tap) SL.E.seek(Math.max(0, S.snapT(xt(p.x))));
    if (d.kind === 'auto') { SL.changed(); SL.E.refresh(); }
    if ((d.kind === 'move' || d.kind.startsWith('trim') || d.kind.startsWith('fade')) && d.moved) { SL.changed(); SL.E.refresh(); }
    zone.style.cursor = V.tool === 'ciseaux' ? 'crosshair' : '';
    dirty = true; S.renderInspect();
  }
  function onDbl(e) {
    const p = local(e);
    const lr = laneAt(p.y);
    if (lr) {
      const t = lr.t, A = t.auto, pts = A[A.param], y = lr.y + lr.ch, hh = lr.h - lr.ch;
      const i = pts.findIndex(q => Math.abs(tx(q.t) - p.x) < 9 && Math.abs(y + 6 + (1 - q.v) * (hh - 12) - p.y) < 9);
      if (i >= 0) SL.mut('auto', () => { pts.splice(i, 1); }, !pts.length);
      return;
    }
    if (p.y < RULER) { SL.mut('boucle', () => { SL.P.loop.on = !SL.P.loop.on; }); SL.E.refresh(); return; }
    const hit = hitClip(p.x, p.y);
    if (hit && hit.clip) S.split([hit.clip.id], S.snapT(hit.t));
  }
  function onCtx(e) {
    e.preventDefault();
    const p = local(e);
    const lr = laneAt(p.y);
    if (lr) { onDbl(e); return; }
    const hit = hitClip(p.x, p.y);
    if (!hit || !hit.clip) {
      SL.menu(e.clientX, e.clientY, [
        { t: 'Placer la tête de lecture ici', fn: () => SL.E.seek(S.snapT(xt(p.x))) },
        { t: 'Coller', k: 'Ctrl+V', disabled: !S.clip, fn: () => S.paste(S.snapT(xt(p.x)), hit && hit.track) },
        { t: 'Nouvelle piste', fn: () => S.addTrack() }]);
      return;
    }
    if (!sel.has(hit.clip.id)) { sel.clear(); sel.add(hit.clip.id); dirty = true; S.renderInspect(); }
    clipMenu(e.clientX, e.clientY, hit.clip, S.snapT(hit.t));
  }
  function clipMenu(x, y, c, at) {
    SL.menu(x, y, [
      { t: 'Couper ici', k: 'S', fn: () => S.split([c.id], at) },
      { t: 'Dupliquer', k: 'Ctrl+D', fn: () => S.duplicate() },
      { t: 'Copier', k: 'Ctrl+C', fn: () => S.copy() },
      { t: c.loop ? 'Désactiver la boucle' : 'Boucler le clip', fn: () => S.toggleLoop(c) },
      { t: 'Inverser (à l\'envers)', fn: () => S.reverseClip(c) },
      null,
      { t: 'Vitesse & tonalité…', fn: () => SL.go('vitesse', { clip: c.id }) },
      { t: 'Karaoké / séparation…', fn: () => SL.go('karaoke', { clip: c.id }) },
      { t: 'Découper en pads…', fn: () => SL.go('decoupe', { src: c.src }) },
      { t: 'Glitch…', fn: () => SL.go('glitch', { clip: c.id }) },
      null,
      { t: 'Supprimer', k: 'Suppr', danger: true, fn: () => S.deleteSel() }]);
  }
  function onWheel(e) {
    e.preventDefault();
    const p = local(e);
    if (e.ctrlKey || e.metaKey) { S.zoom(Math.exp(-e.deltaY * 0.0025), p.x); return; }
    const dx = e.shiftKey ? e.deltaY : e.deltaX, dy = e.shiftKey ? 0 : e.deltaY;
    if (dx) V.x0 = Math.max(0, V.x0 + dx / V.pps);
    if (dy) { if (contentH() > H - RULER - SCROLLBAR) V.sy += dy; else V.x0 = Math.max(0, V.x0 + dy / V.pps); }
    clampScroll(); dirty = true;
  }

  /* ---------- opérations sur les clips ---------- */
  S.split = function (ids, at) {
    let n = 0;
    SL.checkpoint();
    for (const id of ids) {
      const f = SL.findClip(id); if (!f) continue;
      const c = f.clip; if (at <= c.start + 0.01 || at >= c.start + c.dur - 0.01) continue;
      const d = at - c.start, rate = c.rate || 1;
      const b = Object.assign({}, c, { id: SL.uid('c'), start: at, dur: c.dur - d, fi: 0 });
      if (c.loop) b.ph = (c.ph || 0) + d * rate; else b.off = c.off + d * rate;
      c.dur = d; c.fo = 0;
      f.track.clips.push(b); n++;
    }
    if (n) { SL.changed(); SL.E.refresh(); } else SL.toast('Place la tête de lecture sur un clip pour le couper');
  };
  S.splitAtPlayhead = function () {
    const at = SL.E.pos();
    let ids = [...sel];
    if (!ids.length) { const t = SL.track(S.selTrack) || SL.P.tracks[0]; if (t) ids = t.clips.filter(c => c.start < at && c.start + c.dur > at).map(c => c.id); }
    S.split(ids, at);
  };
  S.deleteSel = function () {
    if (!sel.size) return;
    SL.mut('supp', () => { for (const t of SL.P.tracks) t.clips = t.clips.filter(c => !sel.has(c.id)); });
    sel.clear(); SL.E.refresh(); S.renderInspect();
  };
  S.duplicate = function () {
    if (!sel.size) return;
    SL.checkpoint();
    const items = [...sel].map(id => SL.findClip(id)).filter(Boolean);
    const a = Math.min(...items.map(f => f.clip.start)), b = Math.max(...items.map(f => f.clip.start + f.clip.dur));
    let span = b - a; const bar = SL.bar(); span = Math.ceil(span / bar - 1e-6) * bar || span;
    sel.clear();
    for (const f of items) { const c = Object.assign({}, f.clip, { id: SL.uid('c'), start: f.clip.start + span }); f.track.clips.push(c); sel.add(c.id); }
    SL.changed(); SL.E.refresh();
  };
  S.copy = function () { S.clip = [...sel].map(id => SL.findClip(id)).filter(Boolean).map(f => ({ c: Object.assign({}, f.clip), t: f.track.id })); if (S.clip.length) SL.toast(S.clip.length + ' clip(s) copié(s)'); };
  S.paste = function (at, track) {
    if (!S.clip || !S.clip.length) return;
    at = at != null ? at : SL.E.pos();
    const a = Math.min(...S.clip.map(x => x.c.start));
    SL.checkpoint(); sel.clear();
    for (const x of S.clip) {
      const t = (S.clip.length === 1 && track) || SL.track(x.t) || SL.track(S.selTrack) || SL.P.tracks[0]; if (!t) continue;
      const c = Object.assign({}, x.c, { id: SL.uid('c'), start: at + x.c.start - a }); t.clips.push(c); sel.add(c.id);
    }
    SL.changed(); SL.E.refresh();
  };
  S.nudge = function (dir) {
    if (!sel.size) return;
    const st = gridStep() || SL.beat() / 4;
    SL.mut('nudge', () => { for (const id of sel) { const f = SL.findClip(id); if (f) f.clip.start = Math.max(0, f.clip.start + dir * st); } });
    SL.E.refresh();
  };
  S.toggleLoop = function (c) {
    SL.mut('boucle', () => {
      const s = SL.src.get(c.src), rate = c.rate || 1;
      if (!c.loop) { c.loop = true; c.len = Math.min(c.dur * rate, s.buf.duration - c.off); c.ph = 0; }
      else { c.loop = false; c.off = c.off + ((c.ph || 0) % c.len); c.ph = 0; c.dur = Math.min(c.dur, (s.buf.duration - c.off) / rate); }
    });
    SL.E.refresh();
  };
  S.reverseClip = async function (c) {
    const s = SL.src.get(c.src); if (!s) return;
    let rid = s.meta.revOf ? null : s.meta.revId;
    if (s.meta.revOf) rid = s.meta.revOf;
    if (!rid || !SL.src.get(rid)) {
      const r = await SL.work('Inversion…', 'reverse', { chs: SL.srcChans(s) });
      rid = SL.addSource(SL.mkBuf(r.chs, s.buf.sampleRate), s.nom + ' (inversé)', { revOf: s.id, bpm: s.meta.bpm, key: s.meta.key });
      s.meta.revId = rid;
    }
    const bd = s.buf.duration, rate = c.rate || 1;
    SL.mut('inverser', () => {
      c.src = rid;
      if (c.loop) c.off = bd - c.off - c.len; else c.off = Math.max(0, bd - c.off - c.dur * rate);
    });
    SL.E.refresh(); SL.toast('Clip inversé');
  };
  S.selectAll = function () { sel.clear(); for (const t of SL.P.tracks) for (const c of t.clips) sel.add(c.id); dirty = true; S.renderInspect(); };

  /* ---------- bibliothèque ---------- */
  S.renderBiblio = function () {
    const L = SL.$('#biblioL'); if (!L) return;
    L.textContent = '';
    SL.$('#biblioN').textContent = SL.src.size ? SL.src.size + ' son' + (SL.src.size > 1 ? 's' : '') : '';
    if (!SL.src.size) { L.appendChild(h('p', { class: 'vide-petit' }, 'Aucun son pour l\'instant. Importe un fichier ou charge une démo.')); return; }
    for (const s of SL.src.values()) {
      const m = s.meta, playing = SL.E.previewing(s.id);
      const it = h('div', { class: 'src-it', draggable: 'true', title: 'Glisse sur la timeline' },
        h('button', { class: 'mini rond' + (playing ? ' on' : ''), 'aria-label': playing ? 'Arrêter l\'écoute' : 'Écouter', onclick: () => playing ? SL.E.previewStop() : SL.E.preview(s.buf, s.id) }, playing ? '■' : '▶'),
        h('div', { class: 'src-txt' }, h('b', null, s.nom), h('small', null, SL.fmtTime(s.buf.duration, 1) + (m.bpm ? ' · ' + m.bpm + ' BPM' : '') + (m.key ? ' · ' + SL.keyShort(m.key) : '') + (m.demo ? ' · démo' : ''))),
        h('button', { class: 'mini', title: 'Ajouter sur une nouvelle piste', onclick: () => S.placeSource(s.id, null, SL.E.playing ? 0 : S.snapT(SL.E.cursor, true)) }, '＋'),
        h('button', { class: 'mini', title: 'Plus', onclick: e => srcMenu(s, e) }, '⋯'));
      it.addEventListener('dragstart', e => { e.dataTransfer.setData('text/sillon-src', s.id); e.dataTransfer.effectAllowed = 'copy'; });
      L.appendChild(it);
    }
  };
  function srcMenu(s, e) {
    const r = e.currentTarget.getBoundingClientRect();
    SL.menu(r.left - 150, r.bottom + 4, [
      { t: 'Renommer', fn: async () => { const n = await SL.prompt('Nom du son', s.nom); if (n) { s.nom = n.slice(0, 40); SL.emit('sources'); } } },
      { t: 'Analyser (BPM, tonalité)', fn: () => SL.go('analyse', { src: s.id }) },
      { t: 'Vitesse & tonalité', fn: () => SL.go('vitesse', { src: s.id }) },
      { t: 'Karaoké / séparation', fn: () => SL.go('karaoke', { src: s.id }) },
      { t: 'Découper en pads', fn: () => SL.go('decoupe', { src: s.id }) },
      { t: 'Charger sur la platine A', fn: () => SL.go('dj', { deck: 0, src: s.id }) },
      { t: 'Charger sur la platine B', fn: () => SL.go('dj', { deck: 1, src: s.id }) },
      { t: 'Télécharger (WAV)', fn: () => SL.download(SL.wavBlob(s.buf), SL.slug(s.nom) + '.wav') },
      null,
      { t: 'Supprimer de la bibliothèque', danger: true, fn: async () => { if (SL.srcUsed(s.id)) { if (!await SL.confirm('Supprimer ?', 'Ce son est utilisé dans la timeline : ses clips seront aussi supprimés.', 'Supprimer')) return; SL.mut('supp', () => { for (const t of SL.P.tracks) t.clips = t.clips.filter(c => c.src !== s.id); }); } SL.src.delete(s.id); SL.emit('sources'); } }]);
  }

  /* ---------- inspecteur ---------- */
  S.renderInspect = function () {
    const I = SL.$('#inspect'); if (!I) return;
    const ids = [...sel];
    I.textContent = '';
    if (ids.length !== 1) {
      I.append(h('div', { class: 'panel-h' }, h('h3', null, ids.length ? ids.length + ' clips sélectionnés' : 'Inspecteur')));
      if (ids.length > 1) I.append(h('div', { class: 'rangee' }, h('button', { class: 'btn', onclick: () => S.duplicate() }, 'Dupliquer'), h('button', { class: 'btn', onclick: () => S.splitAtPlayhead() }, 'Couper à la tête'), h('button', { class: 'btn danger', onclick: () => S.deleteSel() }, 'Supprimer')));
      else I.append(h('div', { class: 'astuces' },
        h('p', null, 'Sélectionne un clip pour régler son volume, ses fondus, sa vitesse ou le boucler.'),
        h('ul', null,
          h('li', null, h('kbd', null, 'Espace'), ' lecture · ', h('kbd', null, 'S'), ' couper à la tête'),
          h('li', null, h('kbd', null, 'Ctrl'), '+glisser = copier · ', h('kbd', null, 'Maj'), ' = sans grille'),
          h('li', null, 'Glisse sur la règle pour créer une boucle'),
          h('li', null, 'Bords du clip = rogner · coins du haut = fondus'))));
      return;
    }
    const f = SL.findClip(ids[0]); if (!f) return;
    const c = f.clip, s = SL.src.get(c.src), P = SL.P;
    const live = (key, fn) => v => { SL.checkpoint(key + c.id); fn(v); dirty = true; SL.E.refresh(); };
    I.append(
      h('div', { class: 'panel-h' }, h('i', { class: 'pastille', style: { background: SL.couleur(f.track.couleur) } }), h('h3', null, c.nom || (s ? s.nom : 'Clip')), h('small', null, SL.fmtBBT(c.start, P.bpm, P.num) + ' · ' + SL.fmtTime(c.dur, 2))),
      h('div', { class: 'insp-g' },
        SL.slider({ nom: 'Volume', min: 0, max: 2, val: c.gain == null ? 1 : c.gain, def: 1, fmt: v => (v <= 0.001 ? '-∞' : SL.gainToDb(v).toFixed(1)) + ' dB', onInput: live('gain', v => { c.gain = v; }) }),
        SL.slider({ nom: 'Fondu entrée', min: 0, max: Math.min(8, c.dur / 2), val: c.fi, def: 0, fmt: v => v.toFixed(2) + ' s', onInput: live('fi', v => { c.fi = v; }) }),
        SL.slider({ nom: 'Fondu sortie', min: 0, max: Math.min(8, c.dur / 2), val: c.fo, def: 0, fmt: v => v.toFixed(2) + ' s', onInput: live('fo', v => { c.fo = v; }) }),
        SL.slider({ nom: 'Vitesse vinyle', min: 0.5, max: 2, val: c.rate || 1, def: 1, pas: 0.01, fmt: v => '×' + v.toFixed(2), onCommit: v => {
          SL.mut('rate', () => { const old = c.rate || 1; if (c.loop) c.dur = c.dur * old / v; else { const s2 = SL.src.get(c.src); c.dur = Math.min(c.dur * old / v, (s2.buf.duration - c.off) / v); } c.rate = v; }); SL.E.refresh();
        } })),
      h('div', { class: 'rangee' },
        h('button', { class: 'btn' + (c.loop ? ' on' : ''), onclick: () => S.toggleLoop(c) }, '⟳ Boucle'),
        h('button', { class: 'btn', onclick: () => S.split([c.id], SL.E.pos()) }, '✂ Couper'),
        h('button', { class: 'btn', onclick: () => S.duplicate() }, '⧉ Dupliquer'),
        h('button', { class: 'btn', onclick: () => S.reverseClip(c) }, '⇄ Inverser'),
        h('button', { class: 'btn', onclick: e => clipMenu(e.clientX, e.clientY - 300, c, SL.E.pos()) }, 'Plus…'),
        h('button', { class: 'btn danger', onclick: () => S.deleteSel() }, 'Supprimer')));
  };

  S.cycleGrid = function (dir) {
    const L = ['bar', 'beat', '1/2', '1/4', '1/8', 'off'], i = L.indexOf(V.snap);
    V.snap = L[(i + (dir || 1) + L.length) % L.length]; SL.$('#snapSel').value = V.snap; dirty = true;
    SL.toast('Grille : ' + SL.$('#snapSel').selectedOptions[0].textContent);
  };
  S.toggleMagnet = function () {
    if (V.snap === 'off') { V.snap = V.snapPrev || 'beat'; S.edges = true; } else { V.snapPrev = V.snap; V.snap = 'off'; S.edges = false; }
    SL.$('#snapSel').value = V.snap; dirty = true;
    SL.toast(V.snap === 'off' ? 'Magnétisme désactivé (placement libre)' : 'Magnétisme activé : grille + bords des clips');
  };
  S.cut = function () { if (!sel.size) return; S.copy(); S.deleteSel(); };
  S.menuSel = function () {
    const id = [...sel][0], f = id && SL.findClip(id);
    const r = zone.getBoundingClientRect();
    if (!f) { SL.menu(r.left + 40, r.top + 40, [{ t: 'Coller', k: 'Ctrl+V', disabled: !S.clip, fn: () => S.paste() }, { t: 'Nouvelle piste', k: 'T', fn: () => S.addTrack() }]); return; }
    const row = rows().find(x => x.t === f.track);
    clipMenu(r.left + SL.clamp(tx(f.clip.start) + 10, 0, W - 10), r.top + (row ? row.y + 20 : 40), f.clip, SL.E.pos());
  };
  S.movePlayhead = function (dir, bar) {
    const st = bar ? SL.bar() : (gridStep() || SL.beat());
    const p = SL.E.pos(), t = dir > 0 ? Math.floor(p / st + 1e-6) * st + st : Math.ceil(p / st - 1e-6) * st - st;
    SL.E.seek(Math.max(0, t));
    const x = tx(SL.E.pos()); if (x < 0 || x > W - 20) { V.x0 = Math.max(0, SL.E.pos() - (W * 0.3) / V.pps); dirty = true; }
  };
  S.key = function (e) {
    const k = e.key, ctrl = e.ctrlKey || e.metaKey;
    if (ctrl && (k === 'd' || k === 'D')) { e.preventDefault(); S.duplicate(); return true; }
    if (ctrl && (k === 'x' || k === 'X')) { S.cut(); return true; }
    if (ctrl && (k === 'ArrowLeft' || k === 'ArrowRight')) { S.movePlayhead(k === 'ArrowRight' ? 1 : -1, true); return true; }
    if (k === 'ContextMenu' || (e.shiftKey && k === 'F10')) { S.menuSel(); return true; }
    if (ctrl && (k === 'c' || k === 'C')) { S.copy(); return true; }
    if (ctrl && (k === 'v' || k === 'V')) { S.paste(); return true; }
    if (ctrl && (k === 'a' || k === 'A')) { e.preventDefault(); S.selectAll(); return true; }
    if (ctrl) return false;
    if (k === 'Delete' || k === 'Backspace') { S.deleteSel(); return true; }
    if (k === 's' || k === 'S') { S.splitAtPlayhead(); return true; }
    if (k === 'c' || k === 'C') { S.setTool(V.tool === 'ciseaux' ? 'pointeur' : 'ciseaux'); return true; }
    if (k === 'v' || k === 'V') { S.setTool('pointeur'); return true; }
    if (k === '+' || k === '=') { S.zoom(1.4); return true; }
    if (k === '-' || k === '_') { S.zoom(1 / 1.4); return true; }
    if (k === 'ArrowLeft' || k === 'ArrowRight') { const d = k === 'ArrowRight' ? 1 : -1; if (sel.size) S.nudge(d); else S.movePlayhead(d); return true; }
    if (k === 'f' || k === 'F') { S.fit(); return true; }
    if (k === 'g' || k === 'G') { S.cycleGrid(e.shiftKey ? -1 : 1); return true; }
    if (k === 'n' || k === 'N') { S.toggleMagnet(); return true; }
    if (k === 't' || k === 'T') { S.addTrack(); return true; }
    if (k === 'Escape') { sel.clear(); dirty = true; S.renderInspect(); return true; }
    return false;
  };
})();
