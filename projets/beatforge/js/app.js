/* BeatForge — application (état, interface, lecture, partage, export) */
(function () {
  'use strict';
  const BF = window.BF;
  const A = BF.A = {};
  const $ = s => document.querySelector(s), $$ = s => Array.from(document.querySelectorAll(s));
  const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
  const rnd = a => a[Math.floor(Math.random() * a.length)];
  const chance = p => Math.random() < p;
  const params = new URLSearchParams(location.search);
  const LS_ETAT = 'beatforge.etat', LS_PROJ = 'beatforge.projets';
  const NPAT = 8, VERSION = 2;
  const LETTRES = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
  const PAT_COL = ['#a855f7', '#f472b6', '#22d3ee', '#fbbf24', '#a3e635', '#fb923c', '#60a5fa', '#f43f5e'];
  const DMODES = [['notes', 'Notes'], ['force', 'Force'], ['roll', 'Roll'], ['proba', 'Proba'], ['808', '808']];
  Object.assign(A, { $, $$, clamp, rnd, chance, params, LETTRES, PAT_COL });

  /* =================== ÉTAT =================== */
  const z32 = v => new Array(32).fill(v || 0);
  function emptyPat() {
    return {
      d: Array.from({ length: 10 }, () => z32()), r: Array.from({ length: 10 }, () => z32()), q: Array.from({ length: 10 }, () => z32()),
      vl: Array.from({ length: 10 }, () => z32()), // vélocité fine 1-127 (0 = selon le niveau du pas)
      n8: z32(), g8: z32(), m: z32(), mt: z32(), b: z32(), bt: z32(), fa: z32(-1), fy: z32(), h2: 0
    };
  }
  function newState(kitId) {
    const kit = BF.KITS[kitId] || BF.KITS.trap;
    return {
      v: VERSION, nom: 'Mon beat', kit: kitId in BF.KITS ? kitId : 'trap', bpm: kit.bpm, swing: kit.swing, steps: 16, key: 0, scale: kit.gammes[0],
      synth: kit.synth, bass: kit.bass, vol: 0.8, lim: 1,
      fx: { rev: kit.fx.rev, del: kit.fx.del, pump: kit.fx.pump, fx: 0.5, fy: 0.15 },
      arp: { mode: 0, rate: 1, oct: 1 }, oct: { m: 0, b: 0 },
      mix: Array.from({ length: 12 }, () => ({ v: 0.85, m: 0, s: 0, p: 0, pan: 0, rv: null, dl: null, sw: null, smp: null })),
      pats: Array.from({ length: NPAT }, emptyPat),
      chain: [{ p: 0, n: 2 }, { p: 1, n: 2 }], song: false, cur: 0, metro: 0, countIn: 1
    };
  }
  function chainFrom(arr) {
    const out = [];
    for (const p of arr) { if (out.length && out[out.length - 1].p === p && out[out.length - 1].n < 16) out[out.length - 1].n++; else out.push({ p, n: 1 }); }
    return out;
  }
  const expandChain = st => { const o = []; for (const c of st.chain) for (let k = 0; k < c.n; k++) o.push(c.p); return o; };
  function writeNotes(st, P, which, list) {
    const rows = BF.rowsFor(st, which), arr = P[which], tie = P[which + 't'];
    (list || []).forEach(([s, deg, len, ch]) => {
      const degs = ch === 'tri' ? [deg, deg + 2, deg + 4] : ch === '7' ? [deg, deg + 2, deg + 4, deg + 6] : [deg];
      for (let k = 0; k < len && s + k < 32; k++) for (const d of degs) {
        if (d < 0 || d >= rows) continue;
        arr[s + k] |= 1 << d;
        if (k > 0) tie[s + k] |= 1 << d; else tie[s + k] &= ~(1 << d);
      }
      if (s + len < 32) for (const d of degs) tie[s + len] &= ~(1 << d);
    });
  }
  const HALF_KEYS = ['m', 'mt', 'b', 'bt', 'n8', 'g8', 'fa', 'fy'];
  function copyHalf(P) {
    P.d.forEach(r => { for (let s = 0; s < 16; s++) r[s + 16] = r[s]; });
    P.r.forEach(r => { for (let s = 0; s < 16; s++) r[s + 16] = r[s]; });
    P.q.forEach(r => { for (let s = 0; s < 16; s++) r[s + 16] = r[s]; });
    if (P.vl) P.vl.forEach(r => { for (let s = 0; s < 16; s++) r[s + 16] = r[s]; });
    for (const k of HALF_KEYS) for (let s = 0; s < 16; s++) P[k][s + 16] = P[k][s];
  }
  function fromDef(def) {
    const st = newState(def.kit);
    st.nom = def.nom; st.bpm = def.bpm; st.key = def.key; st.scale = def.scale;
    if (def.swing != null) st.swing = def.swing;
    if (def.synth) st.synth = def.synth;
    if (def.bass) st.bass = def.bass;
    Object.assign(st.fx, def.fx || {});
    st.chain = chainFrom(def.chain); st.song = true; st.cur = def.chain[0];
    // motifs de 32 pas (2 mesures) : chaînes de 32 caractères, les deux moitiés sont différentes
    const N = def.steps === 32 ? 32 : 16; st.steps = N;
    for (const id in (def.mix || {})) {
      const ti = id === 'synth' ? 10 : id === 'bass' ? 11 : BF.TRACKS.findIndex(t => t.id === id);
      if (ti >= 0) Object.assign(st.mix[ti], def.mix[id]);
    }
    def.pats.forEach((pd, pi) => {
      const P = st.pats[pi];
      for (const id in (pd.d || {})) {
        const ti = BF.TRACKS.findIndex(t => t.id === id), str = pd.d[id]; if (ti < 0) continue;
        for (let s = 0; s < N; s++) P.d[ti][s] = Math.max(0, '.oxX'.indexOf(str[s] || '.'));
      }
      for (const id in (pd.r || {})) {
        const ti = BF.TRACKS.findIndex(t => t.id === id), str = pd.r[id]; if (ti < 0) continue;
        for (let s = 0; s < N; s++) { const n = parseInt(str[s], 10); P.r[ti][s] = n >= 2 && n <= 4 ? n - 1 : 0; }
      }
      (pd.n8 || []).forEach(([s, n, g]) => { P.n8[s] = n; P.g8[s] = g ? 1 : 0; });
      writeNotes(st, P, 'm', pd.m); writeNotes(st, P, 'b', pd.b);
      if (N === 16) copyHalf(P); else P.h2 = 1;
    });
    return st;
  }
  function sanitize(o) {
    const d = newState(o && BF.KITS[o.kit] ? o.kit : 'trap');
    if (!o || typeof o !== 'object') return d;
    const num = (x, a, b, def) => (typeof x === 'number' && isFinite(x)) ? clamp(x, a, b) : def;
    const int = (x, a, b, def) => Math.round(num(x, a, b, def));
    if (typeof o.nom === 'string') d.nom = o.nom.slice(0, 40);
    d.bpm = int(o.bpm, 50, 200, d.bpm); d.swing = num(o.swing, 0, 60, d.swing);
    d.steps = o.steps === 32 ? 32 : 16; d.key = int(o.key, 0, 11, 0);
    if (BF.SCALES[o.scale]) d.scale = o.scale;
    if (BF.SYNTHS[o.synth]) d.synth = o.synth;
    if (BF.BASSES[o.bass]) d.bass = o.bass;
    d.vol = num(o.vol, 0, 1, d.vol); d.lim = o.lim === 0 ? 0 : 1;
    if (o.fx) for (const k of ['rev', 'del', 'pump', 'fx', 'fy']) d.fx[k] = num(o.fx[k], 0, 1, d.fx[k]);
    if (o.arp && typeof o.arp === 'object') { d.arp.mode = int(o.arp.mode, 0, 4, 0); d.arp.rate = [0.5, 1, 2].includes(o.arp.rate) ? o.arp.rate : 1; d.arp.oct = o.arp.oct === 2 ? 2 : 1; }
    if (o.oct && typeof o.oct === 'object') { d.oct.m = int(o.oct.m, -2, 2, 0); d.oct.b = int(o.oct.b, -2, 2, 0); }
    if (Array.isArray(o.mix)) o.mix.slice(0, 12).forEach((m, i) => {
      if (!m || typeof m !== 'object') return;
      const smp = m.smp && typeof m.smp === 'object' && typeof m.smp.id === 'string' ? { id: m.smp.id.slice(0, 40), nom: String(m.smp.nom || 'Son perso').slice(0, 30), a: num(m.smp.a, 0, 1, 0), b: num(m.smp.b, 0, 1, 1) } : null;
      d.mix[i] = { v: num(m.v, 0, 1, 0.85), m: m.m ? 1 : 0, s: m.s ? 1 : 0, p: int(m.p, -12, 12, 0), pan: num(m.pan, -1, 1, 0), rv: m.rv == null ? null : num(m.rv, 0, 1, null), dl: m.dl == null ? null : num(m.dl, 0, 1, null), sw: m.sw == null ? null : num(m.sw, 0, 60, null), smp: i < 10 ? smp : null };
    });
    if (Array.isArray(o.pats)) o.pats.slice(0, NPAT).forEach((P, i) => {
      if (!P || typeof P !== 'object') return;
      const Q = d.pats[i];
      for (let t = 0; t < 10; t++) for (let s = 0; s < 32; s++) {
        Q.d[t][s] = int(P.d && P.d[t] && P.d[t][s], 0, 3, 0);
        Q.r[t][s] = int(P.r && P.r[t] && P.r[t][s], 0, 3, 0);
        Q.q[t][s] = int(P.q && P.q[t] && P.q[t][s], 0, 3, 0);
        Q.vl[t][s] = Q.d[t][s] ? int(P.vl && P.vl[t] && P.vl[t][s], 0, 127, 0) : 0;
      }
      for (const k of ['m', 'mt', 'b', 'bt']) for (let s = 0; s < 32; s++) Q[k][s] = num(P[k] && P[k][s], 0, 65535, 0) | 0;
      for (let s = 0; s < 32; s++) {
        Q.n8[s] = int(P.n8 && P.n8[s], -12, 12, 0); Q.g8[s] = P.g8 && P.g8[s] ? 1 : 0;
        Q.fa[s] = int(P.fa && P.fa[s], -1, 100, -1); Q.fy[s] = int(P.fy && P.fy[s], 0, 100, 0);
      }
      // anciens projets (v1) : la 2e moitié était une copie => considérée comme non modifiée
      Q.h2 = P.h2 ? 1 : 0;
    });
    if (Array.isArray(o.chain)) {
      if (o.chain.every(x => typeof x === 'number')) d.chain = chainFrom(o.chain.filter(x => x >= 0 && x < NPAT).map(x => x | 0));
      else d.chain = o.chain.filter(c => c && typeof c.p === 'number' && c.p >= 0 && c.p < NPAT).map(c => ({ p: c.p | 0, n: int(c.n, 1, 16, 1) }));
      d.chain = d.chain.slice(0, 64);
    }
    d.song = !!o.song; d.cur = int(o.cur, 0, NPAT - 1, 0);
    d.metro = o.metro ? 1 : 0; d.countIn = o.countIn === 0 ? 0 : 1;
    return d;
  }

  let st = newState('trap');
  const ui = { vue: 'batterie', inst: 'm', outil: 'note', page: 0, cols: 16, follow: true, dmode: 'notes', banque: 'bat', cible: 'm', rec: false, autoRec: false, followSong: true, tlSel: -1, selT: 0, kc: null, kr: null };
  Object.defineProperty(A, 'st', { get: () => st, set: v => { st = v; } });
  Object.assign(A, { ui, emptyPat, newState, fromDef, sanitize, chainFrom, expandChain, writeNotes, copyHalf });

  /* =================== HISTORIQUE =================== */
  const hist = { u: [], r: [] };
  function pushUndo() { hist.u.push(JSON.stringify(st)); if (hist.u.length > 80) hist.u.shift(); hist.r.length = 0; updUndo(); }
  function undo() { if (!hist.u.length) return; hist.r.push(JSON.stringify(st)); setState(JSON.parse(hist.u.pop())); toast('Annulé'); }
  function redo() { if (!hist.r.length) return; hist.u.push(JSON.stringify(st)); setState(JSON.parse(hist.r.pop())); toast('Rétabli'); }
  function updUndo() { $('#undo').disabled = !hist.u.length; $('#redo').disabled = !hist.r.length; }
  function setState(ns) { st = ns; if (E) E.applyAll(st); renderAll(); scheduleSave(); if (A.loadSamples) A.loadSamples(); }
  Object.assign(A, { pushUndo, undo, redo, setState });

  /* =================== AUDIO & LECTURE =================== */
  let ctx = null, E = null;
  function ensureAudio() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) { toast('Ton navigateur ne gère pas le son Web Audio 😢'); return null; }
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { } // iPhone : joue même en mode silencieux
      ctx = new AC({ latencyHint: 'interactive' });
      E = new BF.Engine(ctx); E.applyAll(st);
    }
    if (ctx.state === 'suspended') ctx.resume();
    vizUntil = performance.now() + 3000; // le visualiseur se réveille dès qu'un son peut sortir
    return E;
  }
  let vizUntil = 0;
  Object.defineProperty(A, 'ctx', { get: () => ctx });
  Object.defineProperty(A, 'E', { get: () => E });
  A.ensureAudio = ensureAudio;

  const pl = { on: false, nextT: 0, s: 0, pat: 0, ci: 0, rep: 0, queued: null, q: [], past: [], curStep: -1, curPat: -1, ci_ui: -1, pre: 0 };
  A.pl = pl;
  let worker = null, ivl = null;
  function timerGo() {
    if (!worker && !ivl) {
      try {
        const blob = new Blob(['let i=null;onmessage=e=>{clearInterval(i);if(e.data)i=setInterval(()=>postMessage(0),25)}'], { type: 'text/javascript' });
        worker = new Worker(URL.createObjectURL(blob)); worker.onmessage = tick;
      } catch (e) { worker = null; }
    }
    if (worker) worker.postMessage(1); else ivl = setInterval(tick, 25);
  }
  function timerStop() { if (worker) worker.postMessage(0); if (ivl) { clearInterval(ivl); ivl = null; } }

  function start(opts) {
    if (!ensureAudio() || pl.on) return;
    pl.on = true; pl.s = 0; pl.queued = null; pl.q.length = 0; pl.past.length = 0; pl.rep = 0;
    pl.pre = opts && opts.countIn ? 16 : 0;
    if (st.song && st.chain.length) { pl.ci = 0; pl.pat = st.chain[0].p; ui.followSong = true; if (st.cur !== pl.pat) { st.cur = pl.pat; renderPatternChange(); } }
    else { pl.ci = 0; pl.pat = st.cur; }
    pl.nextT = ctx.currentTime + 0.08;
    E.startCrackle(pl.nextT + pl.pre * 60 / st.bpm / 4);
    for (const fn of transportHooks) fn('start', pl.nextT);
    tick(); timerGo();
    document.body.classList.add('joue', 'deja'); deja = true;
  }
  function stop() {
    if (pl.on) for (const fn of transportHooks) fn('stop', ctx ? ctx.currentTime : 0);
    pl.on = false; timerStop();
    if (E) { E.stopCrackle(ctx.currentTime); E.autoOn = false; E.setFilter(st.fx.fx, st.fx.fy); }
    pl.q.length = 0; pl.queued = null; pl.curStep = -1; pl.curPat = -1; pl.pre = 0;
    document.body.classList.remove('joue');
    $('#decompteAff').hidden = true;
    clearPlayhead(); updPatButtons(); updChain(); placePuck();
    if (ui.rec) { ui.rec = false; updRec(); }
  }
  function toggle() { pl.on ? stop() : start(); }
  // crochets : transport (start/stop) et pas programmés (horloge MIDI sortante, etc.)
  const transportHooks = [], schedHooks = [];
  A.onTransport = fn => transportHooks.push(fn); A.onSchedule = fn => schedHooks.push(fn);
  Object.assign(A, { start, stop, toggle });

  function tick() {
    if (!pl.on) return;
    E.sweep(ctx.currentTime);
    const sd = 60 / st.bpm / 4;
    if (pl.nextT < ctx.currentTime - 0.25) pl.nextT = ctx.currentTime + 0.05;
    while (pl.nextT < ctx.currentTime + 0.13) {
      for (const fn of schedHooks) fn(pl.nextT, sd);
      if (pl.pre > 0) { // décompte : 4 temps de clics
        const k = 16 - pl.pre;
        if (k % 4 === 0) { E.click(pl.nextT, k === 0); pl.q.push({ t: pl.nextT, pre: 4 - k / 4 }); }
        pl.pre--; pl.nextT += sd; continue;
      }
      const s = pl.s, t = pl.nextT + BF.swingOffset(st, s, sd);
      BF.scheduleStep(E, st, pl.pat, s, t, sd);
      if (st.metro && s % 4 === 0) E.click(pl.nextT, s === 0);
      pl.q.push({ t, s, p: pl.pat, ci: pl.ci, rep: pl.rep });
      pl.nextT += sd; pl.s++;
      if (pl.s >= st.steps) {
        pl.s = 0;
        if (st.song && st.chain.length) {
          pl.rep++;
          const c = st.chain[pl.ci % st.chain.length];
          if (!c || pl.rep >= c.n) { pl.ci = (pl.ci + 1) % st.chain.length; pl.rep = 0; }
          pl.pat = st.chain[pl.ci].p;
        } else if (pl.queued != null) { pl.pat = pl.queued; pl.queued = null; }
      }
    }
  }

  /* =================== RENDU DE L'INTERFACE =================== */
  const gridD = $('#gridD'), roll = $('#roll'), padsEl = $('#pads');
  let drumCells = [], drumCols = [], rollCells = [], rollCols = [];
  const curPat = () => st.pats[st.cur];
  const trackName = (i, long) => {
    if (i < 10 && st.mix[i].smp) return st.mix[i].smp.nom;
    const kit = BF.KITS[st.kit], id = BF.TRACKS[i].id; return (kit.noms && kit.noms[id]) || (long ? BF.TRACKS[i].nom : BF.TRACKS[i].court);
  };
  const noteName = m => BF.NOTES[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);
  const isDesk = () => window.innerWidth >= 1000;
  Object.assign(A, { curPat, trackName, noteName });

  function computeCols() {
    const w = $('#main').clientWidth || window.innerWidth;
    const lbl = window.innerWidth >= 760 ? 150 : 64, avail = w - lbl;
    let c = 8;
    if (avail / 16 >= 30) c = 16;
    if (st.steps === 32 && avail / 32 >= 26) c = 32;
    return Math.min(c, st.steps);
  }
  function renderAll() {
    ui.cols = computeCols();
    ui.page = clamp(ui.page, 0, st.steps / ui.cols - 1);
    renderTop(); buildDrum(); buildRoll(); buildPads(); renderMelHead(); renderFx(); renderProjet(); updUndo(); renderAutoLane();
    if (A.afterRender) A.afterRender();
  }
  function renderPatternChange() { updPatButtons(); renderDrum(); renderRoll(); updChain(); renderAutoLane(); updVizInfo(); }
  A.renderAll = renderAll; A.renderPatternChange = renderPatternChange;

  // ----- barre du haut -----
  function renderTop() {
    updPatButtons();
    $('#bpmVal b').textContent = st.bpm;
    $('#kit').value = st.kit;
    const mc = $('#modeChanson'); mc.textContent = st.song ? 'Chanson' : 'Boucle'; mc.classList.toggle('on', st.song);
    $$('#pasSeg button').forEach(b => b.classList.toggle('on', +b.dataset.n === st.steps));
    $$('#modeSeg button').forEach(b => b.classList.toggle('on', b.dataset.m === ui.dmode));
    $('#metro').classList.toggle('on', !!st.metro); $('#decompte').classList.toggle('on', !!st.countIn);
    gridD.dataset.mode = ui.dmode;
    updVizInfo();
  }
  function patEmpty(P) { return !P.d.some(r => r.some(v => v)) && !P.m.some(v => v) && !P.b.some(v => v); }
  function updPatButtons() {
    $$('#pats button').forEach((b, i) => {
      b.classList.toggle('on', i === st.cur);
      b.classList.toggle('joue', pl.on && i === pl.curPat);
      b.classList.toggle('attente', pl.on && pl.queued === i);
      b.classList.toggle('vide', patEmpty(st.pats[i]));
    });
  }
  function updVizInfo() { $('#vizInfo').textContent = `${BF.KITS[st.kit].nom} · ${BF.NOTES[st.key]} ${BF.SCALES[st.scale].nom.toLowerCase()} · ${st.nom}`; }

  // ----- pages -----
  function buildPages(el) {
    el.innerHTML = '';
    const n = st.steps / ui.cols;
    el.hidden = n <= 1;
    if (n <= 1) return;
    for (let i = 0; i < n; i++) {
      const b = document.createElement('button');
      b.className = 'pg' + (i === ui.page ? ' on' : '');
      b.textContent = `${i * ui.cols + 1}–${(i + 1) * ui.cols}`;
      b.onclick = () => { ui.page = i; ui.follow = false; rebuildGrids(); };
      el.appendChild(b);
    }
    const f = document.createElement('button');
    f.className = 'pg suivre' + (ui.follow ? ' on' : ''); f.textContent = 'Suivre'; f.title = 'La page suit la tête de lecture';
    f.onclick = () => { ui.follow = !ui.follow; rebuildGrids(); };
    el.appendChild(f);
  }
  function rebuildGrids() { buildDrum(); buildRoll(); }

  // ----- grille batterie -----
  function buildDrum() {
    buildPages($('#pagesD'));
    gridD.innerHTML = ''; gridD.style.setProperty('--n', ui.cols);
    drumCells = []; drumCols = Array.from({ length: ui.cols }, () => []);
    const frag = document.createDocumentFragment();
    BF.TRACKS.forEach((tr, i) => {
      const row = document.createElement('div'); row.className = 'row'; row.style.setProperty('--c', tr.col);
      row.innerHTML = `<button class="lbl" data-t="${i}"><i></i><span></span></button><div class="ms"><button class="m" data-t="${i}" title="Muet" aria-label="Muet ${BF.TRACKS[i].nom}">M</button><button class="s" data-t="${i}" title="Solo" aria-label="Solo ${BF.TRACKS[i].nom}">S</button></div><div class="cells"></div>`;
      row.querySelector('.lbl span').textContent = trackName(i, false);
      if (st.mix[i].smp) row.classList.add('perso');
      const cells = row.querySelector('.cells'), arr = [];
      for (let c = 0; c < ui.cols; c++) {
        const s = ui.page * ui.cols + c, el = document.createElement('div');
        el.className = 'cell' + (s % 4 === 0 ? ' beat' : '') + (Math.floor(s / 4) % 2 ? ' alt' : '');
        el.dataset.t = i; el.dataset.s = s;
        cells.appendChild(el); arr.push(el); drumCols[c].push(el);
      }
      drumCells.push(arr); frag.appendChild(row);
    });
    gridD.appendChild(frag);
    renderDrum(); buildVelLane(); drawCursor();
  }
  function cellLabel(P, t, s) {
    const v = P.d[t][s]; if (!v) return '';
    const parts = [];
    if (t === 9 && (P.n8[s] || P.g8[s])) parts.push((P.g8[s] ? '↗' : '') + BF.NOTES[(((st.key + (st.mix[9].p || 0) + P.n8[s]) % 12) + 12) % 12]);
    if (P.r[t][s]) parts.push('×' + (P.r[t][s] + 1));
    if (P.q[t][s]) parts.push(Math.round(BF.PROBA[P.q[t][s]] * 100) + '%');
    return parts.join(' ');
  }
  function paintCell(el, P, t, s) {
    el.dataset.v = P.d[t][s];
    const lab = cellLabel(P, t, s);
    if (el.dataset.lab !== lab) el.dataset.lab = lab;
    el.classList.toggle('rl', !!(P.d[t][s] && P.r[t][s]));
    el.classList.toggle('pb', !!(P.d[t][s] && P.q[t][s]));
  }
  function renderDrum() {
    const P = curPat(), anySolo = st.mix.some(m => m.s);
    drumCells.forEach((arr, i) => {
      arr.forEach(el => paintCell(el, P, i, +el.dataset.s));
      const row = arr[0] && arr[0].closest('.row'), m = st.mix[i];
      if (row) {
        row.classList.toggle('muet', !!m.m || (anySolo && !m.s));
        const mb = row.querySelector('.m'), sb = row.querySelector('.s');
        mb.classList.toggle('on', !!m.m); sb.classList.toggle('on', !!m.s);
        mb.setAttribute('aria-pressed', !!m.m); sb.setAttribute('aria-pressed', !!m.s);
      }
    });
    updPatButtons(); renderVelLane();
    const vh = $('#videD'); if (vh) vh.hidden = P.d.some(r => r.slice(0, st.steps).some(v => v));
  }
  function markEdit(P, s) { if (st.steps === 32 && s >= 16) P.h2 = 1; }
  function setDrum(t, s, v) {
    const P = curPat();
    P.d[t][s] = v; P.vl[t][s] = 0;
    if (!v) { P.r[t][s] = 0; P.q[t][s] = 0; if (t === 9) { P.n8[s] = 0; P.g8[s] = 0; } }
    markEdit(P, s);
    refreshCell(t, s);
    scheduleSave();
  }
  function refreshCell(t, s) { const c = s - ui.page * ui.cols; if (c >= 0 && c < ui.cols && drumCells[t]) paintCell(drumCells[t][c], curPat(), t, s); if (t === ui.selT) renderVelLane(); }
  function preview(i, vel, opt) { if (!ensureAudio()) return; E.drum(i, ctx.currentTime + 0.005, vel || 0.8, opt); flashPad('t' + i); }
  A.preview = preview; A.renderDrum = renderDrum;

  let dragD = null;
  gridD.addEventListener('pointerdown', e => {
    const lbl = e.target.closest('.lbl'), ms = e.target.closest('.ms button');
    if (lbl) { const i = +lbl.dataset.t; ui.selT = i; renderVelLane(); preview(i); openTrackSheet(i); return; }
    if (ms) { const i = +ms.dataset.t; pushUndo(); const k = ms.classList.contains('m') ? 'm' : 's'; st.mix[i][k] = st.mix[i][k] ? 0 : 1; applyMix(); renderDrum(); return; }
    const cell = e.target.closest('.cell'); if (!cell) return;
    ensureAudio();
    const t = +cell.dataset.t, s = +cell.dataset.s, P = curPat(), v = P.d[t][s];
    pushUndo();
    if (ui.selT !== t) { ui.selT = t; renderVelLane(); }
    if (ui.kc) { ui.kc = { t, s }; drawCursor(); }
    const mode = ui.dmode;
    if (mode === 'roll' || mode === 'proba') {
      const key = mode === 'roll' ? 'r' : 'q';
      if (!v) { P.d[t][s] = 2; P[key][t][s] = 1; } else P[key][t][s] = (P[key][t][s] + 1) % 4;
      markEdit(P, s); refreshCell(t, s); scheduleSave();
      const n = P.r[t][s] + 1; for (let k = 0; k < n; k++) if (E) E.drum(t, ctx.currentTime + 0.005 + k * 60 / st.bpm / 4 / n, 0.8);
      return;
    }
    if (mode === '808' && t === 9) {
      if (!v) setDrum(9, s, 2);
      open808(s); return;
    }
    dragD = { t, s, orig: v, last: cell, count: 1, id: e.pointerId };
    if (mode === 'force') { const nv = [2, 0, 3, 1][v]; setDrum(t, s, nv); dragD.val = nv; if (nv) preview(t, BF.VEL[nv], t === 9 ? { n8: P.n8[s] } : null); }
    else if (v === 0) {
      setDrum(t, s, 2); dragD.val = 2;
      preview(t, 0.75);
      dragD.lp = setTimeout(() => { setDrum(t, s, 3); buzz(); dragD && (dragD.done = true); preview(t, 1); }, 380);
    } else {
      dragD.pending = true;
      dragD.lp = setTimeout(() => { if (!dragD) return; const nv = { 2: 3, 3: 1, 1: 2 }[v]; P.d[t][s] = nv; P.vl[t][s] = 0; refreshCell(t, s); scheduleSave(); dragD.done = true; buzz(); preview(t, BF.VEL[nv]); }, 380);
    }
  });
  gridD.addEventListener('pointermove', e => {
    if (!dragD || e.pointerId !== dragD.id) return;
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const cell = el && el.closest && el.closest('#gridD .cell');
    if (!cell || cell === dragD.last || +cell.dataset.t !== dragD.t) return;
    clearTimeout(dragD.lp);
    if (dragD.pending) { dragD.pending = false; if (dragD.done) { dragD.val = null; } else { setDrum(dragD.t, dragD.s, 0); dragD.val = 0; } }
    if (dragD.val == null) return;
    const s1 = +dragD.last.dataset.s, s2 = +cell.dataset.s, dir = s2 > s1 ? 1 : -1;
    for (let s = s1 + dir; dir > 0 ? s <= s2 : s >= s2; s += dir) setDrum(dragD.t, s, dragD.val);
    dragD.last = cell; dragD.count++;
  });
  const endD = cancel => e => {
    if (!dragD || e.pointerId !== dragD.id) return;
    clearTimeout(dragD.lp);
    if (cancel) { if (dragD.count === 1 && !dragD.done) setDrum(dragD.t, dragD.s, dragD.orig); }
    else if (dragD.pending && !dragD.done) setDrum(dragD.t, dragD.s, 0);
    dragD = null; updPatButtons();
  };
  gridD.addEventListener('pointerup', endD(false));
  gridD.addEventListener('pointercancel', endD(true));
  gridD.addEventListener('contextmenu', e => e.preventDefault());

  // ----- piano roll -----
  function buildRoll() {
    buildPages($('#pagesM'));
    const which = ui.inst, rows = BF.rowsFor(st, which), len = BF.SCALES[st.scale].n.length;
    roll.innerHTML = ''; roll.style.setProperty('--n', ui.cols);
    roll.style.setProperty('--c', which === 'm' ? BF.SYNTH_COL : BF.BASS_COL);
    rollCells = []; rollCols = Array.from({ length: ui.cols }, () => []);
    const frag = document.createDocumentFragment();
    for (let r = rows - 1; r >= 0; r--) {
      const row = document.createElement('div'); row.className = 'row' + (r % len === 0 ? ' tonique' : '');
      const lbl = document.createElement('button'); lbl.className = 'lbl'; lbl.dataset.r = r;
      lbl.textContent = noteName(BF.midiFor(st, which, r));
      const cells = document.createElement('div'); cells.className = 'cells';
      const arr = [];
      for (let c = 0; c < ui.cols; c++) {
        const s = ui.page * ui.cols + c, el = document.createElement('div');
        el.className = 'cell' + (s % 4 === 0 ? ' beat' : '') + (Math.floor(s / 4) % 2 ? ' alt' : '');
        el.dataset.r = r; el.dataset.s = s; cells.appendChild(el); arr.push(el); rollCols[c].push(el);
      }
      rollCells[r] = arr;
      row.appendChild(lbl); row.appendChild(cells); frag.appendChild(row);
    }
    roll.appendChild(frag);
    renderRoll(); buildClavier(); fitRoll(); drawCursor();
  }
  function renderRoll() {
    const which = ui.inst, P = curPat(), arr = P[which], tie = P[which + 't'];
    rollCells.forEach((cells, r) => cells.forEach(el => {
      const s = +el.dataset.s, on = (arr[s] >> r) & 1;
      const tl = on && s > 0 && ((arr[s - 1] >> r) & 1) && ((tie[s] >> r) & 1);
      const tr = on && s < 31 && ((arr[s + 1] >> r) & 1) && ((tie[s + 1] >> r) & 1);
      el.classList.toggle('on', !!on); el.classList.toggle('tl', !!tl); el.classList.toggle('tr', !!tr);
    }));
  }
  // la grille tient dans la hauteur de l'écran sur ordinateur
  function fitRoll() {
    if (!isDesk() || ui.vue !== 'melodie') { roll.style.removeProperty('--cellh'); return; }
    const rows = BF.rowsFor(st, ui.inst), top = roll.getBoundingClientRect().top + window.scrollY;
    const avail = window.innerHeight - top - 14, h = Math.floor(avail / rows) - 3;
    roll.style.setProperty('--cellh', clamp(h, 15, 34) + 'px');
  }
  A.renderRoll = renderRoll; A.buildRoll = buildRoll;
  function chordRows(r) { const rows = BF.rowsFor(st, ui.inst); return ui.outil === 'accord' ? [r, r + 2, r + 4].filter(x => x < rows) : [r]; }
  function addNotes(which, s, rows, tieIt, P) {
    P = P || curPat();
    const arr = P[which], tie = P[which + 't'];
    if (which === 'b') { const old = arr[s]; arr[s] = 0; tie[s] = 0; if (s < 31) tie[s + 1] &= ~old; }
    for (const r of rows) { arr[s] |= 1 << r; if (tieIt) tie[s] |= 1 << r; else tie[s] &= ~(1 << r); }
    if (!tieIt && s < 31) for (const r of rows) tie[s + 1] &= ~(1 << r);
    markEdit(P, s);
  }
  function delNotes(which, s, rows) {
    const P = curPat(), arr = P[which], tie = P[which + 't'];
    for (const r of rows) { arr[s] &= ~(1 << r); tie[s] &= ~(1 << r); if (s < 31) tie[s + 1] &= ~(1 << r); }
    markEdit(P, s);
  }
  function previewNotes(which, rows, dur) {
    if (!ensureAudio()) return;
    for (const r of rows) E.note(which === 'b' ? 'bass' : 'synth', BF.midiFor(st, which, r), ctx.currentTime + 0.005, dur || 0.3, 0.8);
  }
  let dragR = null;
  roll.addEventListener('pointerdown', e => {
    const lbl = e.target.closest('.lbl');
    if (lbl) { previewNotes(ui.inst, chordRows(+lbl.dataset.r)); return; }
    const cell = e.target.closest('.cell'); if (!cell) return;
    ensureAudio();
    const r = +cell.dataset.r, s = +cell.dataset.s, which = ui.inst, rows = chordRows(r);
    const on = (curPat()[which][s] >> r) & 1;
    pushUndo();
    if (on) { delNotes(which, s, rows); dragR = { val: 0 }; }
    else { addNotes(which, s, rows, false); dragR = { val: 1 }; previewNotes(which, rows); }
    Object.assign(dragR, { r, s, rows, last: s, id: e.pointerId, which });
    renderRoll(); scheduleSave();
  });
  roll.addEventListener('pointermove', e => {
    if (!dragR || e.pointerId !== dragR.id) return;
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const cell = el && el.closest && el.closest('#roll .cell');
    if (!cell) return;
    const s2 = +cell.dataset.s;
    if (s2 === dragR.last) return;
    const dir = s2 > dragR.last ? 1 : -1, P = curPat();
    for (let s = dragR.last + dir; dir > 0 ? s <= s2 : s >= s2; s += dir) {
      if (dragR.val) {
        if (dir > 0) addNotes(dragR.which, s, dragR.rows, true);
        else { addNotes(dragR.which, s, dragR.rows, false); for (const r of dragR.rows) P[dragR.which + 't'][s + 1] |= 1 << r; }
      } else delNotes(dragR.which, s, dragR.rows);
    }
    dragR.last = s2;
    renderRoll(); scheduleSave();
  });
  const endR = e => { if (dragR && e.pointerId === dragR.id) { dragR = null; updPatButtons(); } };
  roll.addEventListener('pointerup', endR); roll.addEventListener('pointercancel', endR);
  roll.addEventListener('contextmenu', e => e.preventDefault());

  // ----- clavier de la mélodie (écran + ordinateur) -----
  const KB_CODES = ['KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN', 'KeyM', 'KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL'];
  const KB_LBL = ['W', 'X', 'C', 'V', 'B', 'N', ',', 'Q', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'];
  const held = new Map();
  function buildClavier() {
    const el = $('#clavier'), which = ui.inst, rows = BF.rowsFor(st, which), len = BF.SCALES[st.scale].n.length;
    el.innerHTML = '';
    el.style.setProperty('--c', which === 'm' ? BF.SYNTH_COL : BF.BASS_COL);
    for (let r = 0; r < rows; r++) {
      const k = document.createElement('button'); k.className = 'touche' + (r % len === 0 ? ' tonique' : ''); k.dataset.r = r;
      k.innerHTML = `<b></b><kbd>${KB_LBL[r] || ''}</kbd>`;
      k.querySelector('b').textContent = noteName(BF.midiFor(st, which, r)).replace(/-?\d+$/, '');
      el.appendChild(k);
    }
  }
  function noteDown(id, which, r, el, vel) {
    if (!ensureAudio() || held.has(id)) return;
    const h = E.noteOn(which === 'b' ? 'bass' : 'synth', BF.midiFor(st, which, r), ctx.currentTime + 0.003, vel == null ? 0.85 : vel);
    const rec = ui.rec && pl.on && pl.pre === 0 ? recNoteStart(which, r) : null;
    held.set(id, { h, rec, el });
    if (el) el.classList.add('down');
  }
  function noteUp(id) {
    const o = held.get(id); if (!o) return;
    held.delete(id);
    o.h.release(ctx.currentTime);
    if (o.rec) recNoteEnd(o.rec);
    if (o.el) o.el.classList.remove('down');
  }
  A.noteDown = noteDown; A.noteUp = noteUp; A.held = held;
  const clav = $('#clavier');
  clav.addEventListener('pointerdown', e => { const k = e.target.closest('.touche'); if (!k) return; e.preventDefault(); try { clav.setPointerCapture(e.pointerId); } catch (er) { } noteDown('p' + e.pointerId, ui.inst, +k.dataset.r, k); });
  clav.addEventListener('pointermove', e => {
    const o = held.get('p' + e.pointerId); if (!o) return;
    const el = document.elementFromPoint(e.clientX, e.clientY), k = el && el.closest && el.closest('.touche');
    if (k && k !== o.el) { noteUp('p' + e.pointerId); noteDown('p' + e.pointerId, ui.inst, +k.dataset.r, k); }
  });
  ['pointerup', 'pointercancel'].forEach(ev => clav.addEventListener(ev, e => noteUp('p' + e.pointerId)));

  // enregistrement en direct (pads et clavier)
  function nearestEv() {
    const now = ctx.currentTime - (ctx.outputLatency || ctx.baseLatency || 0);
    let best = null, bd = 1e9;
    for (const ev of pl.past.concat(pl.q)) { if (ev.pre) continue; const d = Math.abs(ev.t - now); if (d < bd) { bd = d; best = ev; } }
    return best;
  }
  function recNoteStart(which, r) {
    const ev = nearestEv(); if (!ev) return null;
    const P = st.pats[ev.p];
    addNotes(which, ev.s, [r], false, P);
    afterRec(ev);
    return { which, r, ev };
  }
  function recNoteEnd(rec) {
    const ev = nearestEv(); if (!ev || ev.p !== rec.ev.p || ev.s <= rec.ev.s + 1) return;
    const P = st.pats[rec.ev.p];
    for (let s = rec.ev.s + 1; s < ev.s; s++) addNotes(rec.which, s, [rec.r], true, P);
    afterRec(ev);
  }
  function recDrum(v, vel) {
    const ev = nearestEv(); if (!ev) return;
    const P = st.pats[ev.p];
    if (vel != null) { const v127 = clamp(Math.round(vel * 127), 1, 127); P.d[v][ev.s] = BF.levelFor(v127); P.vl[v][ev.s] = v127; }
    else if (!P.d[v][ev.s]) P.d[v][ev.s] = 2;
    markEdit(P, ev.s); afterRec(ev);
  }
  function afterRec(ev) { if (ev.p === st.cur) { renderDrum(); renderRoll(); } scheduleSave(); }

  function renderMelHead() {
    $$('#instSeg button').forEach(b => b.classList.toggle('on', b.dataset.i === ui.inst));
    $$('#outilSeg button').forEach(b => b.classList.toggle('on', b.dataset.o === ui.outil));
    const sel = $('#sonSel'), list = ui.inst === 'm' ? BF.SYNTH_ORDER : BF.BASS_ORDER, defs = ui.inst === 'm' ? BF.SYNTHS : BF.BASSES;
    sel.innerHTML = list.map(k => `<option value="${k}">${defs[k].nom}</option>`).join('');
    sel.value = ui.inst === 'm' ? st.synth : st.bass;
    $('#keySel').value = st.key; $('#scaleSel').value = st.scale;
    const mi = ui.inst === 'm' ? 10 : 11, m = st.mix[mi];
    $('#melVol').value = m.v; $('#melMute').classList.toggle('on', !!m.m); $('#melSolo').classList.toggle('on', !!m.s);
    $('#outilSeg').hidden = ui.inst === 'b';
    $('#arpRow').hidden = ui.inst === 'b';
    const o = st.oct[ui.inst]; $('#octVal').textContent = (o > 0 ? '+' : '') + o;
    $('#arpMode').value = st.arp.mode; $('#arpRate').value = st.arp.rate; $('#arpOct').value = st.arp.oct;
    $('#arpRate').disabled = $('#arpOct').disabled = !st.arp.mode;
  }

  // ----- pads -----
  const PAD_CODES = ['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyZ', 'KeyX', 'KeyC', 'KeyV'];
  const PAD_LBL = ['A', 'Z', 'E', 'R', 'Q', 'S', 'D', 'F', 'W', 'X', 'C', 'V'];
  const PAD_BAT = [8, 9, 'crash', 'impact', 4, 5, 6, 7, 0, 1, 2, 3];
  const PAD_DEG = [8, 9, 10, 11, 4, 5, 6, 7, 0, 1, 2, 3];
  let padEls = [];
  function padRow(i) { const which = ui.cible; return which === 'b' ? Math.min(PAD_DEG[i], BF.rowsFor(st, 'b') - 1) : PAD_DEG[i] + BF.SCALES[st.scale].n.length; }
  function buildPads() {
    padsEl.innerHTML = ''; padEls = [];
    $$('#banqueSeg button').forEach(b => b.classList.toggle('on', b.dataset.b === ui.banque));
    $('#cibleSeg').hidden = ui.banque !== 'notes';
    $$('#cibleSeg button').forEach(b => b.classList.toggle('on', b.dataset.c === ui.cible));
    for (let i = 0; i < 12; i++) {
      const p = document.createElement('button'); p.className = 'pad'; p.dataset.i = i;
      let nom, col, key;
      if (ui.banque === 'bat') {
        const v = PAD_BAT[i];
        if (v === 'crash') { nom = 'Crash'; col = '#e2e8f0'; key = 'crash'; }
        else if (v === 'impact') { nom = 'Impact'; col = '#f43f5e'; key = 'impact'; }
        else { nom = trackName(v, false); col = BF.TRACKS[v].col; key = 't' + v; if (st.mix[v].smp) p.classList.add('perso'); }
      } else {
        const r = padRow(i);
        nom = noteName(BF.midiFor(st, ui.cible, r));
        col = r % BF.SCALES[st.scale].n.length === 0 ? '#f472b6' : (ui.cible === 'm' ? BF.SYNTH_COL : BF.BASS_COL);
        key = 'n' + i;
      }
      p.style.setProperty('--c', col); p.dataset.k = key;
      p.innerHTML = `<span class="pn"></span><kbd>${PAD_LBL[i]}</kbd>`;
      p.querySelector('.pn').textContent = nom;
      padsEl.appendChild(p); padEls.push(p);
    }
  }
  function flashPad(key) {
    if (ui.vue !== 'pads') return;
    for (const p of padEls) if (p.dataset.k === key) { p.classList.remove('hit'); void p.offsetWidth; p.classList.add('hit'); }
  }
  function padDown(i, id, vel) {
    if (!ensureAudio()) return;
    const t = ctx.currentTime + 0.003, el = padEls[i];
    if (el) { el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); }
    if (ui.banque === 'bat') {
      const v = PAD_BAT[i];
      const vv = vel == null ? 0.9 : vel;
      if (v === 'crash') return E.crash(t, vv);
      if (v === 'impact') return E.impact(t, vv);
      E.drum(v, t, vv);
      if (ui.rec && pl.on && pl.pre === 0) recDrum(v, vel);
    } else noteDown(id, ui.cible, padRow(i), el, vel);
  }
  function padUp(id) { noteUp(id); }
  // joue une piste de batterie (MIDI, glisser-déposer…) et l'enregistre si ● Rec est actif
  function hitTrack(v, vel) {
    if (!ensureAudio()) return;
    E.drum(v, ctx.currentTime + 0.003, vel == null ? 0.9 : vel);
    flashPad('t' + v);
    if (ui.rec && pl.on && pl.pre === 0) recDrum(v, vel);
  }
  A.hitTrack = hitTrack;
  A.padDown = padDown; A.padUp = padUp;
  padsEl.addEventListener('pointerdown', e => {
    const p = e.target.closest('.pad'); if (!p) return;
    e.preventDefault(); try { p.releasePointerCapture && p.releasePointerCapture(e.pointerId); } catch (er) { }
    padDown(+p.dataset.i, 'p' + e.pointerId);
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => padsEl.addEventListener(ev, e => padUp('p' + e.pointerId)));
  padsEl.addEventListener('pointerout', e => { if (e.target.closest && e.target.closest('.pad') && !padsEl.contains(e.relatedTarget)) padUp('p' + e.pointerId); });
  padsEl.addEventListener('contextmenu', e => e.preventDefault());
  function updRec() { $$('.btn-rec').forEach(b => b.classList.toggle('on', ui.rec)); }
  function toggleRec() {
    ui.rec = !ui.rec; updRec();
    if (ui.rec) {
      pushUndo();
      if (!pl.on) start({ countIn: !!st.countIn });
      toast(st.countIn && pl.pre ? 'Prépare-toi : décompte 1, 2, 3, 4…' : 'Enregistrement : ce que tu joues s\'ajoute au motif !');
    }
  }
  A.toggleRec = toggleRec;

  // ----- tête de lecture -----
  let lastCol = -1;
  const stepListeners = [];
  A.onStep = fn => stepListeners.push(fn);
  function clearPlayhead() {
    $$('.cell.ph').forEach(el => el.classList.remove('ph'));
    $$('.pg.joue').forEach(el => el.classList.remove('joue'));
    $$('#autoLane i.ph').forEach(el => el.classList.remove('ph'));
    lastCol = -1;
  }
  function showStep(ev) {
    if (ev.pre) { const d = $('#decompteAff'); d.hidden = false; d.textContent = ev.pre; d.classList.remove('pop'); void d.offsetWidth; d.classList.add('pop'); return; }
    $('#decompteAff').hidden = true;
    pl.curStep = ev.s; pl.curPat = ev.p;
    if (st.song && ui.followSong && st.cur !== ev.p) { st.cur = ev.p; renderPatternChange(); }
    if (ev.s % 4 === 0) updPatButtons();
    if (st.song && (pl.ci_ui !== ev.ci || pl.rep_ui !== ev.rep)) { pl.ci_ui = ev.ci; pl.rep_ui = ev.rep; updChain(); }
    const P = st.pats[ev.p];
    if (P.d[0][ev.s]) pulse = 1;
    for (const fn of stepListeners) fn(ev, P);
    // filtre : enregistrement d'automation, sinon le palet suit l'automation
    if (ui.autoRec && xyActive) { P.fa[ev.s] = Math.round(st.fx.fx * 100); P.fy[ev.s] = Math.round(st.fx.fy * 100); markEdit(P, ev.s); if (ev.p === st.cur) renderAutoLane(); scheduleSave(); }
    else if (!xyActive && P.fa[ev.s] >= 0) placePuck(P.fa[ev.s] / 100, P.fy[ev.s] / 100);
    if (ev.p === st.cur) { const li = $$('#autoLane i'); li.forEach((el, k) => el.classList.toggle('ph', k === ev.s)); }
    if (ui.vue === 'pads' && ui.banque === 'bat') for (let i = 0; i < 10; i++) if (P.d[i][ev.s]) flashPad('t' + i);
    const pageOf = Math.floor(ev.s / ui.cols);
    if (ui.cols < st.steps) {
      if (ui.follow && pageOf !== ui.page && ev.p === st.cur) { ui.page = pageOf; rebuildGrids(); lastCol = -1; }
      $$('.pages .pg').forEach((b, i) => b.classList.toggle('joue', i === pageOf && !b.classList.contains('suivre')));
    }
    const c = ev.s - ui.page * ui.cols;
    const visible = ev.p === st.cur && c >= 0 && c < ui.cols;
    if (lastCol >= 0) { (drumCols[lastCol] || []).forEach(el => el.classList.remove('ph')); (rollCols[lastCol] || []).forEach(el => el.classList.remove('ph')); }
    lastCol = -1;
    if (!visible) return;
    lastCol = c;
    (drumCols[c] || []).forEach(el => el.classList.add('ph'));
    (rollCols[c] || []).forEach(el => el.classList.add('ph'));
    if (ui.vue === 'batterie' || ui.vue === 'melodie') {
      const cols = ui.vue === 'melodie' ? rollCols[c] : drumCols[c];
      for (const el of cols || []) {
        if ((ui.vue === 'batterie' && el.dataset.v !== '0') || (ui.vue === 'melodie' && el.classList.contains('on') && !el.classList.contains('tl')))
          el.animate([{ transform: 'scale(1.22)', filter: 'brightness(2)' }, { transform: 'scale(1)', filter: 'brightness(1)' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.3,1)' });
      }
    }
  }

  /* =================== EFFETS =================== */
  const knobs = {};
  function makeKnob(id, label, min, max, step, dflt, fmt, onChange) {
    const C = 2 * Math.PI * 26, AA = C * 0.75;
    const el = document.createElement('div'); el.className = 'knob'; el.tabIndex = 0; el.setAttribute('role', 'slider'); el.setAttribute('aria-label', label);
    el.innerHTML = `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="26" class="k-bg" stroke-dasharray="${AA} ${C}"/><circle cx="32" cy="32" r="26" class="k-v" stroke-dasharray="0 ${C}"/><circle cx="32" cy="32" r="17" class="k-c"/><line x1="32" y1="32" x2="32" y2="19" class="k-n"/></svg><div class="kv"></div><div class="kl">${label}</div>`;
    const vEl = el.querySelector('.k-v'), nEl = el.querySelector('.k-n'), kv = el.querySelector('.kv');
    let val = dflt;
    const set = (v, fire) => {
      val = clamp(Math.round(v / step) * step, min, max);
      const f = (val - min) / (max - min);
      vEl.setAttribute('stroke-dasharray', `${AA * f} ${C}`);
      nEl.setAttribute('transform', `rotate(${-135 + 270 * f} 32 32)`);
      kv.textContent = fmt(val); el.setAttribute('aria-valuenow', val);
      if (fire) onChange(val);
    };
    let drag = null;
    el.addEventListener('pointerdown', e => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch (er) { } drag = { y: e.clientY, x: e.clientX, v: val }; el.classList.add('actif'); });
    el.addEventListener('pointermove', e => { if (!drag) return; const d = (drag.y - e.clientY) + (e.clientX - drag.x) * 0.5; set(drag.v + d / 160 * (max - min), true); });
    const up = () => { if (drag) { drag = null; el.classList.remove('actif'); scheduleSave(); } };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('dblclick', () => { set(dflt, true); scheduleSave(); });
    el.addEventListener('wheel', e => { e.preventDefault(); set(val - Math.sign(e.deltaY) * (max - min) / 40, true); scheduleSave(); }, { passive: false });
    el.addEventListener('keydown', e => {
      if (e.key === 'ArrowUp' || e.key === 'ArrowRight') { set(val + (max - min) / 40, true); e.preventDefault(); e.stopPropagation(); }
      if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') { set(val - (max - min) / 40, true); e.preventDefault(); e.stopPropagation(); }
    });
    $('#knobs').appendChild(el);
    knobs[id] = { set, el };
  }
  const pct = v => Math.round(v * 100) + '%';
  makeKnob('rev', 'Réverb', 0, 1, 0.01, 0.3, pct, v => { st.fx.rev = v; E && E.applyFx(st); });
  makeKnob('del', 'Écho', 0, 1, 0.01, 0.2, pct, v => { st.fx.del = v; E && E.applyFx(st); });
  makeKnob('pump', 'Pump', 0, 1, 0.01, 0, pct, v => { st.fx.pump = v; });
  makeKnob('swing', 'Swing', 0, 60, 1, 0, v => v + '%', v => { st.swing = v; });
  makeKnob('bpm', 'Tempo', 50, 200, 1, 120, v => v + '', v => setBpm(v, true));
  makeKnob('vol', 'Volume', 0, 1, 0.01, 0.8, pct, v => { st.vol = v; E && E.applyMix(st); });
  A.knobs = knobs;
  function renderFx() {
    knobs.rev.set(st.fx.rev); knobs.del.set(st.fx.del); knobs.pump.set(st.fx.pump);
    knobs.swing.set(st.swing); knobs.bpm.set(st.bpm); knobs.vol.set(st.vol);
    placePuck(); $('#autoRec').classList.toggle('on', ui.autoRec);
  }

  // pad XY (filtre DJ) + automation
  const xy = $('#xy'), puck = $('#puck');
  let xyDrag = false, xyActive = false, snapAnim = 0;
  function placePuck(x, y) {
    if (x == null) { x = st.fx.fx; y = st.fx.fy; }
    puck.style.left = (x * 100) + '%'; puck.style.top = ((1 - y) * 100) + '%';
    xy.style.setProperty('--lp', x < 0.48 ? (0.48 - x) / 0.48 : 0);
    xy.style.setProperty('--hp', x > 0.52 ? (x - 0.52) / 0.48 : 0);
    const [lpF, hpF] = BF.filterFreqs(x, 44100);
    $('#xyVal').textContent = x < 0.48 ? 'Passe-bas ' + fmtHz(lpF) : x > 0.52 ? 'Passe-haut ' + fmtHz(hpF) : 'Ouvert';
  }
  const fmtHz = f => f >= 1000 ? (f / 1000).toFixed(1) + ' kHz' : Math.round(f) + ' Hz';
  function setXyActive(v) { xyActive = v; if (E) E.liveFilter = v; xy.classList.toggle('rec', v && ui.autoRec && pl.on); }
  function xyMove(e) {
    const r = xy.getBoundingClientRect();
    st.fx.fx = clamp((e.clientX - r.left) / r.width, 0, 1);
    st.fx.fy = clamp(1 - (e.clientY - r.top) / r.height, 0, 1);
    if (Math.abs(st.fx.fx - 0.5) < 0.025) st.fx.fx = 0.5;
    placePuck(); if (E) E.setFilter(st.fx.fx, st.fx.fy);
  }
  xy.addEventListener('pointerdown', e => { e.preventDefault(); ensureAudio(); cancelAnimationFrame(snapAnim); try { xy.setPointerCapture(e.pointerId); } catch (er) { } xyDrag = true; setXyActive(true); xy.classList.add('actif'); xyMove(e); });
  xy.addEventListener('pointermove', e => { if (xyDrag) xyMove(e); });
  const xyUp = () => {
    if (!xyDrag) return; xyDrag = false; xy.classList.remove('actif');
    if ($('#xySnap').checked) {
      const x0 = st.fx.fx, t0 = performance.now();
      const step = now => {
        const k = Math.min(1, (now - t0) / 350), e2 = 1 - Math.pow(1 - k, 3);
        st.fx.fx = x0 + (0.5 - x0) * e2; placePuck(); if (E) E.setFilter(st.fx.fx, st.fx.fy);
        if (k < 1) snapAnim = requestAnimationFrame(step); else setXyActive(false);
      };
      snapAnim = requestAnimationFrame(step);
    } else setXyActive(false);
    scheduleSave();
  };
  xy.addEventListener('pointerup', xyUp); xy.addEventListener('pointercancel', xyUp);
  $('#autoRec').onclick = () => {
    ui.autoRec = !ui.autoRec; $('#autoRec').classList.toggle('on', ui.autoRec);
    if (ui.autoRec) { pushUndo(); if (!pl.on) start(); toast('Bouge le filtre pendant la lecture : tes gestes sont enregistrés dans le motif ' + LETTRES[st.cur]); }
  };
  $('#autoEff').onclick = () => { pushUndo(); curPat().fa.fill(-1); renderAutoLane(); scheduleSave(); if (E) { E.autoOn = false; E.setFilter(st.fx.fx, st.fx.fy); } placePuck(); toast('Automation du filtre effacée pour ce motif'); };
  function renderAutoLane() {
    const el = $('#autoLane'); if (!el) return;
    const P = curPat(), has = P.fa.slice(0, st.steps).some(v => v >= 0);
    el.innerHTML = '';
    el.classList.toggle('vide', !has);
    for (let s = 0; s < st.steps; s++) {
      const i = document.createElement('i'), v = P.fa[s];
      if (v >= 0) { i.style.setProperty('--h', Math.abs(v - 50) / 50); i.className = v < 50 ? 'lp' : 'hp'; }
      el.appendChild(i);
    }
    $('#autoInfo').textContent = has ? 'Automation : motif ' + LETTRES[st.cur] : 'Pas d\'automation sur ce motif';
  }
  A.renderAutoLane = renderAutoLane; A.placePuck = placePuck;

  function applyMix() { if (E) E.applyMix(st); scheduleSave(); }
  A.applyMix = applyMix;

  /* =================== TEMPO =================== */
  function setBpm(v, fromKnob) {
    st.bpm = clamp(Math.round(v), 50, 200);
    $('#bpmVal b').textContent = st.bpm;
    if (!fromKnob) knobs.bpm.set(st.bpm);
    if (E) E.setBpm(st.bpm);
    scheduleSave();
  }
  function autoRepeat(btn, fn) {
    let t1 = 0, t2 = 0;
    const stopR = () => { clearTimeout(t1); clearInterval(t2); };
    btn.addEventListener('pointerdown', e => { e.preventDefault(); fn(); t1 = setTimeout(() => { t2 = setInterval(fn, 60); }, 380); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => btn.addEventListener(ev, stopR));
  }
  autoRepeat($('#bpmMoins'), () => setBpm(st.bpm - 1));
  autoRepeat($('#bpmPlus'), () => setBpm(st.bpm + 1));
  (() => {
    const b = $('#bpmVal'); let d = null;
    b.addEventListener('pointerdown', e => { try { b.setPointerCapture(e.pointerId); } catch (er) { } d = { y: e.clientY, v: st.bpm }; });
    b.addEventListener('pointermove', e => { if (d) setBpm(d.v + (d.y - e.clientY) / 4); });
    b.addEventListener('pointerup', () => { d = null; });
    b.addEventListener('wheel', e => { e.preventDefault(); setBpm(st.bpm - Math.sign(e.deltaY)); }, { passive: false });
  })();
  const taps = [];
  function tapTempo() {
    const now = performance.now();
    if (taps.length && now - taps[taps.length - 1] > 2000) taps.length = 0;
    taps.push(now); if (taps.length > 5) taps.shift();
    const b = $('#tap'); b.classList.remove('flash'); void b.offsetWidth; b.classList.add('flash');
    if (taps.length >= 2) setBpm(60000 / ((taps[taps.length - 1] - taps[0]) / (taps.length - 1)));
  }
  $('#tap').addEventListener('pointerdown', e => { e.preventDefault(); tapTempo(); });
  A.setBpm = setBpm; A.tapTempo = tapTempo;
  $('#metro').onclick = () => { st.metro = st.metro ? 0 : 1; renderTop(); scheduleSave(); toast(st.metro ? 'Métronome activé (il n\'est pas dans les exports)' : 'Métronome coupé'); };
  $('#decompte').onclick = () => { st.countIn = st.countIn ? 0 : 1; renderTop(); scheduleSave(); toast(st.countIn ? 'Décompte de 4 temps avant d\'enregistrer' : 'Pas de décompte'); };

  /* =================== VUES & CONTRÔLES =================== */
  let deja = false;
  function setVue(v) {
    if (v === 'effets' && isDesk()) v = 'batterie';
    ui.vue = v;
    document.body.className = document.body.className.replace(/\bvue-\S+/g, '').trim() + ' vue-' + v;
    if (pl.on) document.body.classList.add('joue');
    if (deja) document.body.classList.add('deja');
    $$('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.vue === v));
    if (v === 'pads') buildPads();
    if (A.onVue) A.onVue(v);
    resizeViz();
    if (v === 'melodie') requestAnimationFrame(fitRoll);
  }
  A.setVue = setVue;
  $('#tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setVue(b.dataset.vue); });

  const patsEl = $('#pats');
  LETTRES.forEach((L, i) => {
    const b = document.createElement('button'); b.textContent = L; b.style.setProperty('--c', PAT_COL[i]);
    b.title = 'Motif ' + L + ' (touche ' + (i + 1) + ')'; b.setAttribute('aria-label', 'Motif ' + L);
    b.onclick = () => selectPat(i);
    patsEl.appendChild(b);
  });
  function selectPat(i) {
    st.cur = i;
    if (pl.on) { if (st.song) ui.followSong = false; else pl.queued = (i === pl.pat ? null : i); }
    renderPatternChange(); scheduleSave();
  }
  A.selectPat = selectPat;
  $('#modeChanson').onclick = () => {
    st.song = !st.song;
    if (st.song && !st.chain.length) st.chain = [{ p: st.cur, n: 1 }];
    if (pl.on) {
      if (st.song) { pl.ci = st.chain.length - 1; pl.rep = st.chain[pl.ci].n; ui.followSong = true; }
      else pl.queued = st.cur;
    }
    renderTop(); scheduleSave();
    toast(st.song ? 'Mode chanson : les motifs s\'enchaînent' : 'Mode boucle : le motif affiché tourne en boucle');
  };
  $('#play').onclick = toggle;
  $('#undo').onclick = undo; $('#redo').onclick = redo;

  $('#kit').innerHTML = BF.KIT_ORDER.map(k => `<option value="${k}">${BF.KITS[k].nom}</option>`).join('');
  $('#kit').onchange = e => {
    pushUndo();
    const id = e.target.value, kit = BF.KITS[id];
    st.kit = id; st.bpm = kit.bpm; st.swing = kit.swing; st.synth = kit.synth; st.bass = kit.bass;
    Object.assign(st.fx, kit.fx);
    if (E) E.applyAll(st);
    renderAll(); scheduleSave();
    toast(`Style ${kit.nom} · ${kit.bpm} BPM`);
    e.target.blur();
  };

  // batterie : outils
  const modeSeg = $('#modeSeg');
  modeSeg.innerHTML = DMODES.map(([k, l]) => `<button data-m="${k}">${l}</button>`).join('');
  const MODE_AIDE = {
    notes: 'Touche = poser/enlever · appui long = accent · glisse pour peindre',
    force: 'Chaque touche change la force : normal → accent → fantôme → rien',
    roll: 'Roll : touche une case pour la répéter ×2, ×3, ×4 (rafales de hi-hats !)',
    proba: 'Proba : la case ne joue que 75 %, 50 % ou 25 % du temps (beat vivant)',
    '808': '808 : touche une case de la ligne 808 pour choisir sa note et la faire glisser'
  };
  modeSeg.onclick = e => { const b = e.target.closest('button'); if (!b) return; ui.dmode = b.dataset.m; renderTop(); $('#aideD').textContent = MODE_AIDE[ui.dmode]; if (ui.dmode !== 'notes') toast(MODE_AIDE[ui.dmode]); };
  $('#pasSeg').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    const n = +b.dataset.n; if (n === st.steps) return;
    pushUndo();
    if (n === 32) st.pats.forEach(P => { if (!P.h2) copyHalf(P); }); // 2e moitié modifiée => conservée
    st.steps = n; ui.page = 0;
    renderAll(); scheduleSave();
  };
  $('#effBat').onclick = () => { pushUndo(); const P = curPat(); P.d.forEach(r => r.fill(0)); P.r.forEach(r => r.fill(0)); P.q.forEach(r => r.fill(0)); P.vl.forEach(r => r.fill(0)); P.n8.fill(0); P.g8.fill(0); renderDrum(); scheduleSave(); toast('Batterie effacée (Annuler ↶ pour revenir)'); };

  // mélodie : outils
  $('#instSeg').onclick = e => { const b = e.target.closest('button'); if (!b) return; ui.inst = b.dataset.i; renderMelHead(); buildRoll(); };
  $('#outilSeg').onclick = e => { const b = e.target.closest('button'); if (!b) return; ui.outil = b.dataset.o; renderMelHead(); };
  $('#sonSel').onchange = e => { pushUndo(); if (ui.inst === 'm') st.synth = e.target.value; else st.bass = e.target.value; previewNotes(ui.inst, ui.inst === 'm' ? [7, 9, 11] : [0], 0.5); scheduleSave(); e.target.blur(); };
  $('#keySel').innerHTML = BF.NOTES.map((n, i) => `<option value="${i}">${n}</option>`).join('');
  $('#scaleSel').innerHTML = Object.keys(BF.SCALES).map(k => `<option value="${k}">${BF.SCALES[k].nom}</option>`).join('');
  $('#keySel').onchange = e => { pushUndo(); st.key = +e.target.value; renderAll(); scheduleSave(); e.target.blur(); };
  $('#scaleSel').onchange = e => { pushUndo(); st.scale = e.target.value; renderAll(); scheduleSave(); e.target.blur(); };
  $('#melVol').oninput = e => { st.mix[ui.inst === 'm' ? 10 : 11].v = +e.target.value; applyMix(); };
  $('#melMute').onclick = () => { const m = st.mix[ui.inst === 'm' ? 10 : 11]; m.m = m.m ? 0 : 1; applyMix(); renderMelHead(); renderDrum(); };
  $('#melSolo').onclick = () => { const m = st.mix[ui.inst === 'm' ? 10 : 11]; m.s = m.s ? 0 : 1; applyMix(); renderMelHead(); renderDrum(); };
  $('#effMel').onclick = () => { pushUndo(); const P = curPat(); P[ui.inst].fill(0); P[ui.inst + 't'].fill(0); renderRoll(); scheduleSave(); toast((ui.inst === 'm' ? 'Synthé' : 'Basse') + ' effacé(e) pour ce motif'); };
  const octMove = d => { pushUndo(); st.oct[ui.inst] = clamp(st.oct[ui.inst] + d, -2, 2); renderMelHead(); buildRoll(); if (ui.vue === 'pads') buildPads(); scheduleSave(); previewNotes(ui.inst, [0, 2, 4].map(x => x + (ui.inst === 'm' ? 7 : 0)), 0.35); };
  $('#octMoins').onclick = () => octMove(-1); $('#octPlus').onclick = () => octMove(1);
  $('#arpMode').onchange = e => { pushUndo(); st.arp.mode = +e.target.value; renderMelHead(); scheduleSave(); if (st.arp.mode) toast('Arpège : pose des accords (outil Accord), ils seront joués note par note'); e.target.blur(); };
  $('#arpRate').onchange = e => { st.arp.rate = +e.target.value; scheduleSave(); e.target.blur(); };
  $('#arpOct').onchange = e => { st.arp.oct = +e.target.value; scheduleSave(); e.target.blur(); };
  // progressions d'accords
  const PROGS = [
    ['i – VI – III – VII', [0, 5, 2, 6]], ['i – iv – VII – III', [0, 3, 6, 2]], ['i – VII – VI – VII', [0, 6, 5, 6]],
    ['i – v – VI – iv', [0, 4, 5, 3]], ['I – V – vi – IV', [0, 4, 5, 3], 'maj'], ['vi – IV – I – V', [5, 3, 0, 4], 'maj'],
    ['ii – V – I – vi', [1, 4, 0, 5], 'maj'], ['i – i – iv – v', [0, 0, 3, 4]]
  ];
  $('#progSel').innerHTML = PROGS.map((p, i) => `<option value="${i}">${p[0]}</option>`).join('');
  $('#progGo').onclick = () => {
    const pr = PROGS[+$('#progSel').value], len = BF.SCALES[st.scale].n.length;
    if (len < 7) { toast('Les progressions marchent avec les gammes à 7 notes (Majeur, Mineur, Dorien…)'); return; }
    pushUndo();
    const P = curPat(), n = st.steps, L = n / 4;
    P.m.fill(0); P.mt.fill(0);
    const chords = pr[1].map((deg, k) => [k * L, deg + (deg < 3 ? len : 0), L, BF.SYNTHS[st.synth].kind === 'fm' || st.synth === 'pad' || st.synth === 'cor' ? '7' : 'tri']);
    writeNotes(st, P, 'm', chords.map(c => c[3] === '7' && c[1] + 6 >= BF.rowsFor(st, 'm') ? [c[0], c[1] - len, c[2], c[3]] : c));
    if ($('#progBasse').checked) { P.b.fill(0); P.bt.fill(0); writeNotes(st, P, 'b', pr[1].map((deg, k) => [k * L, deg, L])); }
    P.h2 = n === 32 ? 1 : P.h2;
    renderRoll(); scheduleSave();
    toast('Accords ' + pr[0] + ' posés' + (n === 16 ? ' (passe en 32 pas pour des accords plus longs)' : ''));
  };

  // pads : outils
  $('#banqueSeg').onclick = e => { const b = e.target.closest('button'); if (!b) return; ui.banque = b.dataset.b; buildPads(); };
  $('#cibleSeg').onclick = e => { const b = e.target.closest('button'); if (!b) return; ui.cible = b.dataset.c; buildPads(); };
  $$('.btn-rec').forEach(b => b.onclick = toggleRec);

  /* =================== FEUILLES (piste, 808) =================== */
  const sheet = $('#sheet');
  function closeSheet() { sheet.hidden = true; sheet.classList.remove('large'); if (A.onSheetClose) A.onSheetClose(); }
  function openSheet(title, col, html, large) {
    $('#sheetTitre').textContent = title;
    $('.sheet-box').style.setProperty('--c', col || '#a855f7');
    const c = $('#sheetCorps'); c.innerHTML = html; c.onclick = null; c.oninput = null; c.onchange = null;
    sheet.classList.toggle('large', !!large);
    sheet.hidden = false; c.scrollTop = 0;
    return c;
  }
  A.openSheet = openSheet; A.closeSheet = closeSheet;
  $('#sheetFermer').onclick = closeSheet;
  sheet.addEventListener('pointerdown', e => { if (e.target === sheet) closeSheet(); });

  const swTxt = sw => sw == null ? 'Global' : sw + '%';
  A.swTxt = swTxt;
  function sendVal(m, i, k) { return m[k] == null ? BF.KITS[st.kit].sends[i][k === 'rv' ? 0 : 1] : m[k]; }
  function openTrackSheet(i) {
    const tr = BF.TRACKS[i], m = st.mix[i];
    const panTxt = p => Math.abs(p) < 0.05 ? 'C' : (p < 0 ? 'G ' : 'D ') + Math.round(Math.abs(p) * 100);
    const c = openSheet(trackName(i, true), tr.col, `
      <div class="rangee"><button class="chip plein" data-a="ecoute">▶ Écouter</button><button class="chip m ${m.m ? 'on' : ''}" data-a="muet">Muet</button><button class="chip s ${m.s ? 'on' : ''}" data-a="solo">Solo</button></div>
      <label class="slider"><span>Volume</span><input type="range" min="0" max="1" step="0.01" value="${m.v}" data-a="vol"><b>${Math.round(m.v * 100)}%</b></label>
      <label class="slider"><span>Hauteur</span><input type="range" min="-12" max="12" step="1" value="${m.p}" data-a="pitch"><b>${m.p > 0 ? '+' : ''}${m.p}</b></label>
      <label class="slider"><span>Panoramique</span><input type="range" min="-1" max="1" step="0.05" value="${m.pan || 0}" data-a="pan"><b>${panTxt(m.pan || 0)}</b></label>
      <label class="slider"><span>Réverb</span><input type="range" min="0" max="1" step="0.01" value="${sendVal(m, i, 'rv')}" data-a="rv"><b>${Math.round(sendVal(m, i, 'rv') * 100)}%</b></label>
      <label class="slider"><span>Écho</span><input type="range" min="0" max="1" step="0.01" value="${sendVal(m, i, 'dl')}" data-a="dl"><b>${Math.round(sendVal(m, i, 'dl') * 100)}%</b></label>
      <label class="slider" title="Tout à gauche : suit le swing global"><span>Swing</span><input type="range" min="-1" max="60" step="1" value="${m.sw == null ? -1 : m.sw}" data-a="sw"><b>${swTxt(m.sw)}</b></label>
      <div id="sampleZone"></div>
      <p class="petit">Remplir le motif ${LETTRES[st.cur]} :</p>
      <div class="rangee">
        <button class="chip" data-a="f4">Chaque temps</button><button class="chip" data-a="f2">Croches</button><button class="chip" data-a="f1">Doubles</button>
        <button class="chip" data-a="hasard">Au hasard</button><button class="chip" data-a="decal">Décaler →</button><button class="chip danger" data-a="vider">Vider</button>
      </div>`);
    if (A.renderSampleZone) A.renderSampleZone($('#sampleZone'), i);
    let touched = false;
    const touch = () => { if (!touched) { pushUndo(); touched = true; } };
    c.onclick = e => {
      const a = e.target.dataset && e.target.dataset.a; if (!a) return;
      const P = curPat(), row = P.d[i], n = st.steps;
      if (a === 'ecoute') return preview(i, 0.9);
      if (a === 'muet' || a === 'solo') { touch(); const k = a === 'muet' ? 'm' : 's'; m[k] = m[k] ? 0 : 1; e.target.classList.toggle('on', !!m[k]); applyMix(); renderDrum(); return; }
      if (!['f4', 'f2', 'f1', 'hasard', 'decal', 'vider'].includes(a)) return;
      touch();
      if (['f4', 'f2', 'f1', 'hasard'].includes(a)) P.vl[i].fill(0);
      if (a === 'f4' || a === 'f2' || a === 'f1') { const k = +a[1]; for (let s = 0; s < n; s++) row[s] = s % k === 0 ? ((k === 4 ? s % 16 === 0 : s % 4 === 0) ? 3 : 2) : 0; }
      if (a === 'hasard') for (let s = 0; s < n; s++) row[s] = chance(s % 4 === 0 ? 0.5 : s % 2 === 0 ? 0.3 : 0.15) ? (chance(0.2) ? 1 : 2) : 0;
      if (a === 'decal') { for (const arr of [row, P.r[i], P.q[i], P.vl[i]]) { const last = arr[n - 1]; for (let s = n - 1; s > 0; s--) arr[s] = arr[s - 1]; arr[0] = last; } }
      if (a === 'vider') { row.fill(0); P.r[i].fill(0); P.q[i].fill(0); P.vl[i].fill(0); }
      if (n === 32) P.h2 = 1;
      for (let s = 0; s < 32; s++) if (!row[s]) { P.r[i][s] = 0; P.q[i][s] = 0; P.vl[i][s] = 0; }
      renderDrum(); scheduleSave();
    };
    c.oninput = e => {
      const a = e.target.dataset.a; if (!a) return; touch();
      const val = +e.target.value, out = e.target.nextElementSibling;
      if (a === 'vol') { m.v = val; out.textContent = Math.round(val * 100) + '%'; applyMix(); }
      if (a === 'pitch') { m.p = val; out.textContent = (val > 0 ? '+' : '') + val; scheduleSave(); renderDrum(); }
      if (a === 'pan') { m.pan = Math.abs(val) < 0.05 ? 0 : val; out.textContent = panTxt(m.pan); applyMix(); }
      if (a === 'rv' || a === 'dl') { m[a] = val; out.textContent = Math.round(val * 100) + '%'; applyMix(); }
      if (a === 'sw') { m.sw = val < 0 ? null : val; out.textContent = swTxt(m.sw); scheduleSave(); }
    };
    c.onchange = e => { if (e.target.dataset.a === 'pitch') preview(i, 0.8); };
  }
  A.openTrackSheet = openTrackSheet;

  // choix de la note de la 808 sur un pas
  function open808(s) {
    const P = curPat(), sc = BF.SCALES[st.scale].n, base = 24 + st.key + (st.mix[9].p || 0);
    const notes = [];
    for (let k = -12; k <= 12; k++) if (sc.includes(((k % 12) + 12) % 12)) notes.push(k);
    const c = openSheet('808 · pas ' + (s + 1), BF.TRACKS[9].col, `
      <p class="petit">Choisis la note de ce coup de 808 (dans la gamme). « Glisse » = la 808 glisse depuis la note d'avant, comme en drill.</p>
      <div class="notes808">${notes.map(k => `<button class="chip n8 ${P.n8[s] === k ? 'on' : ''}" data-n="${k}">${BF.NOTES[((base + k) % 12 + 12) % 12]}<small>${Math.floor((base + k) / 12) - 1}</small></button>`).join('')}</div>
      <div class="rangee"><button class="chip ${P.g8[s] ? 'on' : ''}" data-a="glisse">↗ Glisse</button><button class="chip danger" data-a="suppr">Supprimer le coup</button><button class="chip plein" data-a="ok">OK</button></div>`);
    let touched = false;
    c.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (!touched) { pushUndo(); touched = true; }
      if (b.dataset.n != null) { P.n8[s] = +b.dataset.n; c.querySelectorAll('.n8').forEach(x => x.classList.toggle('on', x === b)); preview(9, 0.9, { n8: P.n8[s] }); }
      else if (b.dataset.a === 'glisse') { P.g8[s] = P.g8[s] ? 0 : 1; b.classList.toggle('on', !!P.g8[s]); }
      else if (b.dataset.a === 'suppr') { setDrum(9, s, 0); closeSheet(); }
      else if (b.dataset.a === 'ok') closeSheet();
      markEdit(P, s); refreshCell(9, s); scheduleSave();
    };
  }
  A.open808 = open808;

  /* =================== PROJET =================== */
  function renderProjet() {
    const dm = $('#demos'); dm.innerHTML = '';
    BF.DEMOS.forEach((d, i) => {
      const b = document.createElement('button'); b.className = 'demo';
      b.style.setProperty('--c', PAT_COL[i % 8]);
      b.innerHTML = `<b></b><small></small><span></span>`;
      b.querySelector('b').textContent = d.nom; b.querySelector('small').textContent = BF.KITS[d.kit].nom + ' · ' + d.bpm + ' BPM'; b.querySelector('span').textContent = d.desc;
      b.onclick = () => loadDemo(i, true);
      dm.appendChild(b);
    });
    $('#nomProjet').value = st.nom;
    updChain(); renderListe();
    const ad = $('#addPats'); ad.innerHTML = LETTRES.map((L, i) => `<button class="chip addp" data-p="${i}" style="--c:${PAT_COL[i]}">+ ${L}</button>`).join('');
    const cp = $('#copyPats'); cp.innerHTML = LETTRES.map((L, i) => `<button class="chip copyp" data-p="${i}">${L}</button>`).join('');
  }
  // frise de la chanson : glisser pour réordonner, répétitions
  const tl = $('#timeline');
  function updChain() {
    if (!tl) return;
    tl.innerHTML = '';
    if (!st.chain.length) { tl.innerHTML = '<span class="petit">Vide : ajoute des motifs avec les boutons ci-dessous.</span>'; $('#tlCtrl').hidden = true; return; }
    let bars = 0;
    st.chain.forEach((c, k) => {
      const b = document.createElement('div'); b.className = 'blk' + (k === ui.tlSel ? ' sel' : '') + (pl.on && st.song && pl.ci_ui === k ? ' joue' : '');
      b.dataset.k = k; b.style.setProperty('--c', PAT_COL[c.p]); b.style.setProperty('--n', c.n);
      b.innerHTML = `<b>${LETTRES[c.p]}</b><small>×${c.n}</small><i style="--r:${pl.on && st.song && pl.ci_ui === k ? (pl.rep_ui + 1) / c.n : 0}"></i>`;
      tl.appendChild(b); bars += c.n * st.steps / 16;
    });
    const sec = bars * 16 * 60 / st.bpm / 4;
    $('#tlInfo').textContent = `${bars} mesure${bars > 1 ? 's' : ''} · ${Math.floor(sec / 60)}:${String(Math.round(sec % 60)).padStart(2, '0')}`;
    const sel = st.chain[ui.tlSel];
    $('#tlCtrl').hidden = !sel;
    if (sel) $('#tlRep').textContent = '×' + sel.n;
  }
  A.updChain = updChain;
  let tlDrag = null;
  tl.addEventListener('pointerdown', e => {
    const b = e.target.closest('.blk'); if (!b) return;
    e.preventDefault();
    try { tl.setPointerCapture(e.pointerId); } catch (er) { }
    tlDrag = { k: +b.dataset.k, x: e.clientX, y: e.clientY, moved: false, id: e.pointerId };
  });
  tl.addEventListener('pointermove', e => {
    if (!tlDrag || e.pointerId !== tlDrag.id) return;
    if (!tlDrag.moved && Math.hypot(e.clientX - tlDrag.x, e.clientY - tlDrag.y) < 8) return;
    if (!tlDrag.moved) { tlDrag.moved = true; pushUndo(); }
    let target = tlDrag.k, best = 1e9;
    $$('#timeline .blk').forEach(el => {
      const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, d = Math.hypot(e.clientX - cx, (e.clientY - cy) * 2);
      if (d < best) { best = d; const k = +el.dataset.k; target = e.clientX < cx ? (k > tlDrag.k ? k - 1 : k) : (k < tlDrag.k ? k + 1 : k); }
    });
    target = clamp(target, 0, st.chain.length - 1);
    if (target !== tlDrag.k) { const [it] = st.chain.splice(tlDrag.k, 1); st.chain.splice(target, 0, it); tlDrag.k = target; ui.tlSel = target; updChain(); }
    const el = tl.querySelector(`.blk[data-k="${tlDrag.k}"]`); if (el) el.classList.add('drag');
  });
  const tlUp = e => {
    if (!tlDrag || e.pointerId !== tlDrag.id) return;
    if (!tlDrag.moved) { ui.tlSel = ui.tlSel === tlDrag.k ? -1 : tlDrag.k; }
    tlDrag = null; updChain(); scheduleSave();
  };
  tl.addEventListener('pointerup', tlUp); tl.addEventListener('pointercancel', tlUp);
  $('#tlCtrl').onclick = e => {
    const a = e.target.dataset.a, c = st.chain[ui.tlSel]; if (!a || !c) return;
    pushUndo();
    if (a === 'moins') c.n = Math.max(1, c.n - 1);
    if (a === 'plus') c.n = Math.min(16, c.n + 1);
    if (a === 'dup') { st.chain.splice(ui.tlSel + 1, 0, { p: c.p, n: c.n }); ui.tlSel++; }
    if (a === 'suppr') { st.chain.splice(ui.tlSel, 1); ui.tlSel = -1; }
    if (a === 'voir') { selectPat(c.p); }
    updChain(); scheduleSave();
  };
  $('#addPats').onclick = e => { const b = e.target.closest('.addp'); if (!b || st.chain.length >= 64) return; pushUndo(); st.chain.push({ p: +b.dataset.p, n: 1 }); ui.tlSel = st.chain.length - 1; updChain(); scheduleSave(); };
  $('#copyPats').onclick = e => {
    const b = e.target.closest('.copyp'); if (!b) return;
    const to = +b.dataset.p; if (to === st.cur) return;
    pushUndo(); st.pats[to] = JSON.parse(JSON.stringify(curPat())); updPatButtons(); scheduleSave();
    toast(`Motif ${LETTRES[st.cur]} copié vers ${LETTRES[to]}`);
  };
  $('#effMotif').onclick = () => { pushUndo(); st.pats[st.cur] = emptyPat(); renderPatternChange(); scheduleSave(); toast(`Motif ${LETTRES[st.cur]} vidé`); };

  function loadDemo(i, play) {
    pushUndo();
    const wasOn = pl.on; if (wasOn) stop();
    const keep = st.mix.map(m => m.smp);
    const ns = fromDef(BF.DEMOS[i]); ns.metro = st.metro; ns.countIn = st.countIn;
    ns.mix.forEach((m, k) => { m.smp = null; });
    setState(ns);
    toast('Démo « ' + BF.DEMOS[i].nom + ' » chargée');
    if (play || wasOn) start();
    return keep;
  }
  A.loadDemo = loadDemo;

  function lsGet(k, def) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch (e) { return def; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  let saveT = 0, dirty = false;
  function flushSave() { clearTimeout(saveT); if (!lsSet(LS_ETAT, st)) { if (A.onSaveFail) A.onSaveFail(st); } dirty = false; if (A.onSaved) A.onSaved(); }
  function scheduleSave() { dirty = true; A.changes = (A.changes || 0) + 1; clearTimeout(saveT); saveT = setTimeout(flushSave, 400); }
  // fermeture / mise en arrière-plan de l'onglet : on écrit tout de suite
  window.addEventListener('pagehide', () => { if (dirty) flushSave(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && dirty) flushSave(); });
  A.flushSave = flushSave;
  Object.assign(A, { lsGet, lsSet, scheduleSave });
  function renderListe() {
    const ul = $('#listeProjets'), list = lsGet(LS_PROJ, []);
    ul.innerHTML = '';
    if (!list.length) { ul.innerHTML = '<li class="petit">Aucun projet sauvegardé pour l\'instant.</li>'; return; }
    list.forEach((p, k) => {
      const li = document.createElement('li');
      li.innerHTML = '<span class="pn"><b></b><small></small></span><button class="chip" data-a="charger">Charger</button><button class="chip danger" data-a="suppr" aria-label="Supprimer">✕</button>';
      li.querySelector('b').textContent = p.nom;
      li.querySelector('small').textContent = new Date(p.date).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' });
      li.onclick = e => {
        const a = e.target.dataset.a;
        if (a === 'charger') { pushUndo(); setState(sanitize(p.etat)); toast('« ' + p.nom + ' » chargé'); }
        if (a === 'suppr') {
          if (A.studio) { if (!e.target.classList.contains('sur')) { e.target.classList.add('sur'); e.target.textContent = 'Sûr ?'; return; } }
          else if (!confirm('Supprimer « ' + p.nom + ' » ?')) return;
          list.splice(k, 1); lsSet(LS_PROJ, list); renderListe();
        }
      };
      ul.appendChild(li);
    });
  }
  $('#nomProjet').oninput = e => { st.nom = e.target.value.slice(0, 40) || 'Mon beat'; updVizInfo(); scheduleSave(); };
  function saveProject() {
    const list = lsGet(LS_PROJ, []), nom = st.nom.trim() || 'Mon beat';
    const k = list.findIndex(p => p.nom === nom);
    const entry = { nom, date: Date.now(), etat: JSON.parse(JSON.stringify(st)) };
    if (k >= 0) list[k] = entry; else list.unshift(entry);
    if (list.length > 30) list.length = 30;
    toast(lsSet(LS_PROJ, list) ? '💾 « ' + nom + ' » sauvegardé' : 'Impossible de sauvegarder (stockage plein ou bloqué)');
    renderListe();
  }
  $('#sauver').onclick = saveProject;
  A.saveProject = saveProject;
  $('#nouveau').onclick = () => {
    pushUndo(); if (pl.on) stop();
    const ns = newState(st.kit); ns.chain = [{ p: 0, n: 4 }]; ns.pats[0].d[0][0] = 3; ns.pats[0].d[0][8] = 2; ns.pats[0].d[1][4] = 2; ns.pats[0].d[1][12] = 2;
    ns.metro = st.metro; ns.countIn = st.countIn;
    setState(ns); toast('Nouveau beat : à toi de jouer !');
  };

  /* =================== PARTAGE PAR LIEN =================== */
  function b64u(bytes) { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function unb64u(str) { const s = atob(str.replace(/-/g, '+').replace(/_/g, '/')); const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; }
  async function streamBytes(bytes, Stream) { const cs = new Stream('deflate-raw'); const w = cs.writable.getWriter(); w.write(bytes); w.close(); return new Uint8Array(await new Response(cs.readable).arrayBuffer()); }
  const j36 = a => a.map(x => x.toString(36)).join('.'), s36 = s => String(s || '').split('.').map(x => parseInt(x, 36) || 0);
  const jn = a => a.join('.'), sn = s => String(s || '').split('.').map(Number);
  const rows2s = R => R.map(r => r.join('')), s2rows = R => Array.isArray(R) ? R.map(r => String(r).split('').map(Number)) : [];
  function pack(s) {
    const o = Object.assign({}, s);
    o.pats = s.pats.map(P => ({ d: rows2s(P.d), r: rows2s(P.r), q: rows2s(P.q), vl: (P.vl || []).map(r => r.some(x => x) ? j36(r) : ''), n8: jn(P.n8), g8: P.g8.join(''), m: j36(P.m), mt: j36(P.mt), b: j36(P.b), bt: j36(P.bt), fa: jn(P.fa), fy: jn(P.fy), h2: P.h2 }));
    o.mix = s.mix.map(m => [m.v, m.m, m.s, m.p, m.pan, m.rv, m.dl, m.sw]);
    if (s.mix.some(m => m.smp)) o.smpOmis = 1;
    return o;
  }
  function unpack(o) {
    if (!o || typeof o !== 'object') return null;
    if (Array.isArray(o.pats)) o.pats = o.pats.map(P => P && ({
      d: s2rows(P.d), r: s2rows(P.r), q: s2rows(P.q), vl: Array.isArray(P.vl) ? P.vl.map(s36) : [], n8: P.n8 != null ? sn(P.n8) : [], g8: String(P.g8 || '').split('').map(Number),
      m: s36(P.m), mt: s36(P.mt), b: s36(P.b), bt: s36(P.bt), fa: P.fa != null ? sn(P.fa) : [], fy: P.fy != null ? sn(P.fy) : [], h2: P.h2
    }));
    if (Array.isArray(o.mix)) o.mix = o.mix.map(m => Array.isArray(m) ? { v: m[0], m: m[1], s: m[2], p: m[3], pan: m[4], rv: m[5], dl: m[6], sw: m[7] } : m);
    const r = sanitize(o); r._smpOmis = !!o.smpOmis; return r;
  }
  async function encodeShare(s) {
    const bytes = new TextEncoder().encode(JSON.stringify(pack(s)));
    if (window.CompressionStream) { try { return 'z' + b64u(await streamBytes(bytes, CompressionStream)); } catch (e) { } }
    return 'j' + b64u(bytes);
  }
  async function decodeShare(code) {
    const kind = code[0], bytes = unb64u(code.slice(1));
    const raw = kind === 'z' ? await streamBytes(bytes, DecompressionStream) : bytes;
    return unpack(JSON.parse(new TextDecoder().decode(raw)));
  }
  Object.assign(A, { encodeShare, decodeShare, pack, unpack });
  $('#partager').onclick = async () => {
    const code = await encodeShare(st);
    const url = location.href.split('#')[0].split('?')[0] + '#b=' + code;
    const inp = $('#lienPartage'); inp.hidden = false; inp.value = url; inp.select();
    let ok = false;
    try { await navigator.clipboard.writeText(url); ok = true; } catch (e) { try { ok = document.execCommand('copy'); } catch (e2) { } }
    const omis = st.mix.some(m => m.smp) ? ' (tes sons enregistrés au micro ne sont pas dans le lien)' : '';
    toast((ok ? '🔗 Lien copié ! Colle-le à tes potes.' : 'Lien prêt : copie-le dans la case.') + omis);
    if (navigator.share && /Android|iPhone|iPad/i.test(navigator.userAgent)) { try { await navigator.share({ title: 'BeatForge · ' + st.nom, url }); } catch (e) { } }
  };

  /* =================== EXPORTS =================== */
  const slug = s => (s || 'beat').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() || 'beat';
  function download(blob, name) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }
  const exportOrder = s => s.song && s.chain.length ? expandChain(s) : [s.cur, s.cur, s.cur, s.cur];
  function setProg(f, txt) { const p = $('#progExport'); p.hidden = f == null; if (f != null) { p.style.setProperty('--f', f); $('#progTxt').textContent = txt || ''; } }
  let busy = false;
  // opts : { sr: 44100|48000, bits: 16|24|32, scope: 'auto'|'motif' }
  const fmtTxt = o => `${o.bits === 32 ? '32 bits flottant' : (o.bits || 16) + ' bits'} · ${((o.sr || 44100) / 1000).toFixed(1).replace('.0', '')} kHz`;
  async function exportWav(opts) {
    opts = opts || {};
    if (busy) return null; busy = true;
    let res = null;
    try {
      const snap = JSON.parse(JSON.stringify(st)), order = opts.scope === 'motif' ? [snap.cur, snap.cur, snap.cur, snap.cur] : exportOrder(snap);
      setProg(0, 'Rendu de la chanson…');
      const { buf, dur } = await BF.renderSong(snap, { order, sr: opts.sr, onProgress: f => setProg(f, 'Rendu… ' + Math.round(f * 100) + '%') });
      setProg(1, 'Mesure du loudness…');
      const L = BF.lufs(buf);
      const blob = new Blob([BF.encodeWav(buf, null, opts.bits)], { type: 'audio/wav' });
      download(blob, `${slug(st.nom)}-beatforge-${opts.bits || 16}b-${Math.round((opts.sr || 44100) / 100) / 10}k.wav`);
      res = { dur, size: blob.size, lufs: L.integrated, peak: BF.dB(L.peak), shortMax: L.shortMax };
      toast(`🎧 WAV exporté (${fmtTxt(opts)}) : ${Math.round(dur)} s · ${isFinite(res.lufs) ? res.lufs.toFixed(1) + ' LUFS' : ''} · crête ${res.peak.toFixed(1)} dBFS`);
    } catch (e) { console.error(e); toast('Export impossible sur ce navigateur 😢'); }
    setProg(null); busy = false;
    return res;
  }
  // une piste = un fichier WAV, tout dans un ZIP
  async function renderStems(s, onProg, opts) {
    opts = opts || {};
    const order = opts.scope === 'motif' ? [s.cur, s.cur, s.cur, s.cur] : exportOrder(s), used = new Set(order), files = [];
    const has = i => [...used].some(p => i < 10 ? s.pats[p].d[i].slice(0, s.steps).some(v => v) : s.pats[p][i === 10 ? 'm' : 'b'].slice(0, s.steps).some(v => v));
    const list = []; for (let i = 0; i < 12; i++) if (has(i) && !s.mix[i].m) list.push(i);
    const names = i => i === 10 ? 'synthe' : i === 11 ? 'basse' : BF.TRACKS[i].id;
    for (let k = 0; k < list.length; k++) {
      const i = list[k], c = JSON.parse(JSON.stringify(s));
      c.mix.forEach((m, j) => { m.s = 0; m.m = j === i ? 0 : 1; });
      if (onProg) onProg(k / list.length, `Stem ${k + 1}/${list.length} : ${i < 10 ? BF.TRACKS[i].nom : names(i)}`);
      const { buf } = await BF.renderSong(c, { order, sr: opts.sr });
      files.push({ name: `${String(k + 1).padStart(2, '0')}-${names(i)}.wav`, data: new Uint8Array(BF.encodeWav(buf, 1, opts.bits)) });
    }
    return BF.makeZip(files);
  }
  A.renderStems = renderStems;
  async function exportStems(opts) {
    if (busy) return; busy = true;
    try {
      const snap = JSON.parse(JSON.stringify(st));
      const zip = await renderStems(snap, (f, t) => setProg(f, t), opts);
      download(zip, slug(st.nom) + '-stems.zip');
      toast(`📦 Stems exportés (${(zip.size / 1048576).toFixed(1)} Mo) : une piste par fichier WAV`);
    } catch (e) { console.error(e); toast('Export des stems impossible 😢'); }
    setProg(null); busy = false;
  }
  function exportMidi(opts) {
    const order = opts && opts.scope === 'motif' ? [st.cur, st.cur, st.cur, st.cur] : exportOrder(st);
    const bytes = BF.makeMidi(st, order);
    download(new Blob([bytes], { type: 'audio/midi' }), slug(st.nom) + '-beatforge.mid');
    toast('🎹 MIDI exporté : batterie (canal 10), 808, synthé, basse');
    return bytes;
  }
  Object.assign(A, { exportWav, exportStems, exportMidi, fmtTxt });

  // enregistrement d'une performance en direct (MediaRecorder sur la sortie)
  let perf = null;
  function togglePerf() {
    const btn = $('#recPerf');
    if (perf) { perf.mr.stop(); return; }
    if (!window.MediaRecorder || !ensureAudio() || !ctx.createMediaStreamDestination) { toast('Ton navigateur ne peut pas enregistrer le son 😢'); return; }
    if (!E.recDest) { E.recDest = ctx.createMediaStreamDestination(); E.post.connect(E.recDest); }
    const types = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
    const type = types.find(t => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) || '';
    let mr;
    try { mr = new MediaRecorder(E.recDest.stream, type ? { mimeType: type } : undefined); } catch (e) { toast('Enregistrement impossible 😢'); return; }
    const chunks = [], t0 = Date.now();
    perf = { mr, timer: setInterval(() => { const s = Math.floor((Date.now() - t0) / 1000); btn.querySelector('span').textContent = `Arrêter (${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')})`; }, 500) };
    mr.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
    mr.onstop = () => {
      clearInterval(perf.timer); perf = null; btn.classList.remove('on'); btn.querySelector('span').textContent = 'Enregistrer ma perf';
      const mt = mr.mimeType || type || 'audio/webm', ext = mt.includes('mp4') ? 'm4a' : mt.includes('ogg') ? 'ogg' : 'webm';
      const blob = new Blob(chunks, { type: mt });
      if (blob.size) { download(blob, slug(st.nom) + '-perf.' + ext); toast('🎙️ Perf enregistrée (' + ext.toUpperCase() + ')'); }
    };
    mr.start(250); btn.classList.add('on');
    toast('🔴 Ça enregistre tout ce que tu joues (pads, filtre…). Re-touche pour arrêter.');
    if (!pl.on) start();
  }
  $('#recPerf').onclick = togglePerf;
  A.togglePerf = togglePerf; A.perfActive = () => !!perf;

  /* =================== INSPIRE-MOI =================== */
  function pickN(arr, n) { const a = arr.slice(), out = []; while (out.length < n && a.length) out.push(a.splice(Math.floor(Math.random() * a.length), 1)[0]); return out; }
  function genDrums(kid) {
    const F = {}, R = {}; BF.TRACKS.forEach(t => { F[t.id] = new Array(16).fill(0); R[t.id] = new Array(16).fill(0); });
    const K = F.kick, S = F.snare, C = F.clap, H = F.ch, O = F.oh, P = F.perc, Ri = F.rim, TL = F.tomL, TH = F.tomH;
    const rollHats = (n, vals) => { const on = []; for (let s = 0; s < 16; s++) if (H[s]) on.push(s); pickN(on.filter(s => s % 4), n).forEach(s => R.ch[s] = rnd(vals)); };
    if (kid === 'house') {
      [0, 4, 8, 12].forEach(s => K[s] = s % 8 ? 2 : 3); C[4] = C[12] = 2; if (chance(0.4)) S[4] = S[12] = 1;
      for (let s = 0; s < 16; s++) { if (s % 4 === 2) O[s] = 2; else if (chance(0.7)) H[s] = s % 2 ? 1 : 2; }
      pickN([3, 6, 7, 10, 11, 14, 15], 2 + (chance(0.5) ? 1 : 0)).forEach(s => P[s] = 2);
      if (chance(0.35)) K[15] = 1; if (chance(0.5)) pickN([7, 15, 11], 1).forEach(s => Ri[s] = 2);
    } else if (kid === 'trap' || kid === 'phonk') {
      K[0] = 3; pickN(kid === 'phonk' ? [7, 8, 10, 14] : [3, 6, 7, 10, 11, 13, 14], 2 + (chance(0.5) ? 1 : 0)).forEach(s => K[s] = 2);
      if (kid === 'phonk') { C[4] = C[12] = 3; S[4] = S[12] = 2; } else { S[8] = 3; C[8] = 2; }
      for (let s = 0; s < 16; s++) { if (s % 2 === 0) H[s] = s % 4 === 0 ? 3 : 2; else if (chance(0.3)) H[s] = 2; }
      if (chance(0.5)) { const s = rnd([6, 14]); O[s] = 2; H[s] = 0; }
      if (kid === 'trap' && chance(0.5)) P[rnd([11, 15, 3])] = 1;
      if (chance(0.4)) S[rnd([14, 15])] = 1;
      rollHats(1 + (chance(0.5) ? 1 : 0), [1, 2, 3]);
    } else if (kid === 'drill') {
      K[0] = 3; pickN([6, 10, 13], 1 + (chance(0.5) ? 1 : 0)).forEach(s => K[s] = 2);
      S[8] = 3; C[8] = 2; if (chance(0.6)) S[rnd([13, 14])] = 1;
      [0, 3, 6, 8, 11, 14].forEach(s => H[s] = 2); if (chance(0.6)) H[13] = 2;
      rollHats(1 + (chance(0.6) ? 1 : 0), [2, 2, 3]);
      pickN([3, 5, 11, 15], 2).forEach(s => P[s] = 1);
    } else if (kid === 'afro') {
      [0, 4, 8, 12].forEach(s => K[s] = 2);
      for (let s = 0; s < 16; s++) P[s] = s % 2 ? 1 : 2;
      if (chance(0.7)) C[4] = C[12] = 2;
      pickN([2, 5, 7, 10, 13, 15], 3).forEach(s => Ri[s] = 2);
      pickN([3, 9, 13, 11], 2).forEach(s => TH[s] = 2); pickN([7, 15, 6], 1 + (chance(0.5) ? 1 : 0)).forEach(s => TL[s] = 2);
    } else if (kid === 'jersey') {
      [0, 3, 6, 10, 12].forEach(s => K[s] = s ? 2 : 3); if (chance(0.5)) K[14] = 2;
      C[4] = C[12] = 3;
      for (let s = 0; s < 16; s += 2) H[s] = 2;
      pickN([2, 10, 14], 1 + (chance(0.5) ? 1 : 0)).forEach(s => P[s] = 2);
    } else if (kid === 'reggaeton') {
      [0, 4, 8, 12].forEach(s => K[s] = s ? 2 : 3);
      [3, 6, 11, 14].forEach(s => S[s] = 2);
      for (let s = 0; s < 16; s += 2) if (chance(0.7)) H[s] = 2;
      if (chance(0.6)) P[rnd([13, 15, 7])] = 2; if (chance(0.4)) Ri[rnd([10, 2])] = 1;
    } else if (kid === 'lofi') {
      K[0] = 3; pickN([7, 10, 11, 13], 1 + (chance(0.5) ? 1 : 0)).forEach(s => K[s] = 2);
      S[4] = S[12] = 2; if (chance(0.6)) S[rnd([7, 15, 9])] = 1;
      for (let s = 0; s < 16; s += 2) H[s] = s % 4 === 0 ? 2 : 1;
      if (chance(0.5)) Ri[rnd([10, 6, 14])] = 1; if (chance(0.7)) [2, 6, 10, 14].forEach(s => P[s] = 1);
    } else if (kid === 'bit8') {
      K[0] = 3; K[8] = 2; pickN([6, 10, 14], Math.floor(Math.random() * 3)).forEach(s => K[s] = 2);
      S[4] = S[12] = 2; if (chance(0.5)) S[15] = 2;
      for (let s = 0; s < 16; s++) if (s % 2 === 0 || chance(0.35)) H[s] = 2;
      if (chance(0.6)) P[rnd([10, 14, 2])] = 1;
    } else { // viking
      K[0] = 3; K[8] = 3; pickN([3, 6, 11, 14], 1 + Math.floor(Math.random() * 3)).forEach(s => K[s] = 2);
      S[4] = S[12] = 3; if (chance(0.6)) C[4] = C[12] = 2;
      if (chance(0.6)) [2, 10].forEach(s => TL[s] = 2); if (chance(0.5)) [13, 14, 15].forEach(s => TH[s] = 2);
      P[0] = 2; if (chance(0.5)) for (let s = 2; s < 16; s += 4) H[s] = 2;
    }
    return { F, R };
  }
  function inspire() {
    const kid = st.kit, kit = BF.KITS[kid];
    const scale = rnd(kit.gammes), major = scale === 'majeur';
    const progs = major ? [[0, 4, 5, 3], [0, 5, 3, 4], [1, 4, 0, 5], [0, 3, 4, 3], [3, 4, 0, 5], [5, 3, 0, 4]]
      : [[0, 5, 2, 6], [0, 5, 3, 4], [0, 3, 5, 4], [0, 6, 5, 6], [0, 2, 5, 6], [0, 3, 6, 2]];
    const prog = kid === 'phonk' ? rnd([[0, 1, 0, 6], [0, 5, 1, 0], [0, 0, 1, 1]]) : rnd(progs);
    const ns = newState(kid);
    ns.nom = rnd(['Pluie', 'Rêve', 'Danse', 'Orage', 'Ombre', 'Écho', 'Vague', 'Course', 'Nuit', 'Éclat', 'Vertige', 'Flamme']) + ' de ' + rnd(['néon', 'pixel', 'minuit', 'glace', 'feu', 'cristal', 'velours', 'tonnerre', 'lune', 'chrome', 'béton', 'soleil']);
    ns.bpm = kit.bpm + rnd([-6, -3, 0, 0, 2, 4]); ns.key = Math.floor(Math.random() * 12); ns.scale = scale; ns.swing = kit.swing;
    ns.mix = JSON.parse(JSON.stringify(st.mix)); ns.vol = st.vol; ns.steps = 16; ns.metro = st.metro; ns.countIn = st.countIn;
    ns.chain = chainFrom([0, 1, 2, 1, 2, 3, 1, 2]); ns.song = true; ns.cur = 0;
    const { F, R } = genDrums(kid);
    const mk = src => BF.TRACKS.map(t => src[t.id].slice());
    const A_ = mk(F), B = mk(F), C = mk(F), D = mk(F), Rr = [mk(R), mk(R), mk(R), mk(R)];
    A_[1].fill(0); A_[2].fill(0); A_[8].fill(0); if (!['house', 'afro', 'reggaeton'].includes(kid)) A_[0] = A_[0].map((v, s) => (s === 0 || s === 8) && v ? v : 0);
    for (let s = 1; s < 16; s += 2) if (chance(0.25)) C[3][s] = C[3][s] || 1;
    if (chance(0.6)) { const s = rnd([2, 6, 10, 14]); C[4][s] = 2; C[3][s] = 0; }
    C[0][15] = C[0][15] || (chance(0.4) ? 1 : 0);
    D[0] = D[0].map((v, s) => s === 0 ? v : 0); D[2].fill(0);
    D[3] = D[3].map((v, s) => s % 4 === 0 ? v : 0);
    if (chance(0.5)) { D[1] = new Array(16).fill(0); [8, 10, 12, 13, 14, 15].forEach((s, k) => D[1][s] = k < 2 ? 1 : k < 4 ? 2 : 3); }
    else { D[5] = new Array(16).fill(0); D[6] = new Array(16).fill(0); [12, 13].forEach(s => D[6][s] = 2); [14, 15].forEach(s => D[5][s] = 3); }
    if (kid === 'trap' || kid === 'drill' || kid === 'phonk') { D[3] = new Array(16).fill(0); [0, 4, 8, 12, 14].forEach(s => D[3][s] = 2); Rr[3][3][14] = 3; Rr[3][3][12] = 2; }
    [A_, B, C, D].forEach((dd, pi) => dd.forEach((row, t) => { for (let s = 0; s < 16; s++) { ns.pats[pi].d[t][s] = row[s]; ns.pats[pi].r[t][s] = row[s] ? Rr[pi][t][s] : 0; } }));

    const len = BF.SCALES[scale].n.length, rowsM = len * 2 + 1, rowsB = len + 5, synth = kit.synth;
    const rythmes = { def: [[0, 2, 3, 6], [0, 3, 6], [0, 2, 4, 6], [0, 1, 3, 4, 6], [0, 3, 4, 6, 7], [0, 2, 3, 5, 6], [0, 3, 5]], phonk: [[0, 2, 3, 4, 6, 7], [0, 2, 3, 4, 6], [0, 1, 2, 4, 6, 7]], drill: [[0, 1, 2, 4, 5, 6], [0, 2, 3, 5, 6]], jersey: [[0, 2, 3, 6], [0, 3, 6, 7], [0, 2, 3, 5]] };
    const rset = rythmes[kid] || rythmes.def, r1 = rnd(rset), r2 = rnd(rset);
    let prev = len + 2;
    const tones = c => [c, c + 2, c + 4, c + len, c + len + 2, c + len + 4].filter(x => x >= 4 && x < rowsM);
    const melodie = (chords, ry) => {
      const out = [];
      chords.forEach((c, h) => {
        const T = tones(c);
        ry.forEach((s, k) => {
          const pool = kid === 'phonk' ? T.concat(T.map(x => x + 1).filter(x => x < rowsM)) : T;
          const cand = pool.filter(x => Math.abs(x - prev) <= 4 && x !== prev);
          const n = cand.length ? rnd(cand) : rnd(T); prev = n;
          const next = k + 1 < ry.length ? ry[k + 1] : 8;
          out.push([h * 8 + s, n, (synth === 'lead' || synth === 'cor') ? Math.min(next - s, 3) : 1]);
        });
      });
      return out;
    };
    const accords = (chords, type) => chords.map((c, h) => [h * 8, c + (c < 3 ? len : 0), 7, type]);
    const stabs = chords => { const ry = rnd([[3, 6], [2, 5], [3, 6, 7], [2, 3, 6]]); const o = []; chords.forEach((c, h) => ry.forEach(s => o.push([h * 8 + s, c + (c < 3 ? len : 0), 1, 'tri']))); return o; };
    const bassLine = (chords, pi) => {
      const o = [], kicks = ns.pats[pi === 0 ? 1 : pi].d[0];
      chords.forEach((c, h) => {
        const root = c, oct = c + len < rowsB ? c + len : c, fifth = c + 4 < rowsB ? c + 4 : c;
        const follow = maxL => { const hits = []; for (let s = 0; s < 8; s++) if (kicks[h * 8 + s]) hits.push(s); if (!hits.length || hits[0] !== 0) hits.unshift(0); hits.forEach((s, k) => o.push([h * 8 + s, root, Math.min((hits[k + 1] || 8) - s, maxL)])); };
        if (kid === 'trap' || kid === 'phonk') follow(6);
        else if (kid === 'drill') { o.push([h * 8, root, 3]); o.push([h * 8 + 3, chance(0.5) ? oct : fifth, 2]); o.push([h * 8 + 5, root, 3]); }
        else if (kid === 'jersey') follow(3);
        else if (kid === 'reggaeton') { o.push([h * 8, root, 3]); o.push([h * 8 + 3, root, 1]); o.push([h * 8 + 4, root, 2]); }
        else if (kid === 'afro') rnd([[2, 5, 7], [0, 3, 6], [2, 3, 6, 7]]).forEach(s => o.push([h * 8 + s, rnd([root, root, fifth, oct]), chance(0.5) ? 2 : 1]));
        else if (kid === 'house') { [2, 3, 6].forEach(s => o.push([h * 8 + s, s === 3 && chance(0.6) ? oct : root, 1])); if (chance(0.5)) o.push([h * 8 + 7, fifth, 1]); }
        else if (kid === 'lofi') { o.push([h * 8, root, 3]); o.push([h * 8 + 6, chance(0.5) ? fifth : root, 2]); }
        else if (kid === 'bit8') { for (let s = 0; s < 8; s += 2) o.push([h * 8 + s, s % 4 ? (chance(0.5) ? fifth : oct) : root, 1]); }
        else o.push([h * 8, root, 8]);
      });
      return o;
    };
    const sets = [[prog[0], prog[1]], [prog[0], prog[1]], [prog[2], prog[3]], [prog[2], prog[3]]];
    sets.forEach((ch, pi) => {
      const P = ns.pats[pi];
      let mel;
      if (synth === 'pad') mel = accords(ch, 'tri');
      else if (synth === 'epiano') mel = accords(ch, '7').concat(pi === 2 ? melodie(ch, [5, 6]).map(([s, n]) => [s, Math.min(n + 2, rowsM - 1), 1]) : []);
      else if (synth === 'stab') mel = stabs(ch);
      else if (synth === 'cor') mel = ch.map((c, h) => [h * 8, tones(c)[1] || c, pi === 0 ? 8 : 6]).concat(pi ? ch.map((c, h) => [h * 8 + 6, tones(c)[2] || c, 2]) : []);
      else mel = melodie(ch, pi === 2 ? r2 : r1);
      if (pi === 3) mel = mel.filter(([s]) => s < 8);
      writeNotes(ns, P, 'm', mel);
      if (pi !== 0 || ['house', 'bit8', 'afro'].includes(kid)) writeNotes(ns, P, 'b', pi === 3 ? bassLine(ch, pi).filter(([s]) => s < 8) : bassLine(ch, pi));
      copyHalf(P);
    });
    return ns;
  }
  A.inspire = inspire;
  $('#inspire').onclick = () => {
    ensureAudio(); pushUndo();
    if (pl.on) stop();
    setState(inspire());
    const b = $('#inspire'); b.classList.remove('spin'); void b.offsetWidth; b.classList.add('spin');
    toast(`🎲 « ${st.nom} » · ${BF.NOTES[st.key]} ${BF.SCALES[st.scale].nom.toLowerCase()} · ${st.bpm} BPM`);
    start();
  };

  /* =================== CURSEUR CLAVIER (grilles) =================== */
  const LEVELS = ['vide', 'fantôme', 'normal', 'accent'];
  function announce(txt) { const el = $('#annonce'); if (el) el.textContent = txt; }
  function cursorCell() {
    if (ui.vue === 'batterie' && ui.kc) { const c = ui.kc.s - ui.page * ui.cols; return drumCells[ui.kc.t] && drumCells[ui.kc.t][c]; }
    if (ui.vue === 'melodie' && ui.kr) { const c = ui.kr.s - ui.page * ui.cols; return rollCells[ui.kr.r] && rollCells[ui.kr.r][c]; }
    return null;
  }
  function drawCursor() {
    $$('.cell.kc').forEach(el => el.classList.remove('kc'));
    const el = cursorCell(); if (el) el.classList.add('kc');
  }
  function describeCursor() {
    const P = curPat();
    if (ui.vue === 'batterie' && ui.kc) {
      const { t, s } = ui.kc, v = P.d[t][s];
      return `${trackName(t, true)}, pas ${s + 1} : ${LEVELS[v]}${v ? ', vélocité ' + Math.round(BF.velOf(P, t, s) * 127) : ''}${P.r[t][s] && v ? ', roll ×' + (P.r[t][s] + 1) : ''}`;
    }
    if (ui.vue === 'melodie' && ui.kr) {
      const { r, s } = ui.kr, on = (P[ui.inst][s] >> r) & 1;
      return `${noteName(BF.midiFor(st, ui.inst, r))}, pas ${s + 1} : ${on ? 'note' : 'vide'}`;
    }
    return '';
  }
  function showPageOf(s) {
    const pg = Math.floor(s / ui.cols);
    if (pg !== ui.page) { ui.page = pg; ui.follow = false; rebuildGrids(); } else drawCursor();
  }
  function moveCursor(dx, dy) {
    if (ui.vue === 'batterie') {
      if (!ui.kc) ui.kc = { t: ui.selT || 0, s: ui.page * ui.cols };
      else { ui.kc.t = clamp(ui.kc.t + dy, 0, 9); ui.kc.s = (ui.kc.s + dx + st.steps) % st.steps; }
      if (ui.selT !== ui.kc.t) { ui.selT = ui.kc.t; renderVelLane(); }
      showPageOf(ui.kc.s);
    } else if (ui.vue === 'melodie') {
      const R = BF.rowsFor(st, ui.inst);
      if (!ui.kr) ui.kr = { r: Math.min(R - 1, BF.SCALES[st.scale].n.length), s: ui.page * ui.cols };
      else { ui.kr.r = clamp(ui.kr.r - dy, 0, R - 1); ui.kr.s = (ui.kr.s + dx + st.steps) % st.steps; }
      showPageOf(ui.kr.s);
    } else return false;
    announce(describeCursor());
    return true;
  }
  function cursorToggle(accent) {
    const P = curPat();
    if (ui.vue === 'batterie' && ui.kc) {
      const { t, s } = ui.kc, v = P.d[t][s];
      pushUndo();
      const nv = accent ? (v === 3 ? 0 : 3) : (v ? 0 : 2);
      setDrum(t, s, nv); if (nv) preview(t, BF.VEL[nv], t === 9 ? { n8: P.n8[s] } : null);
      renderVelLane(); updPatButtons();
    } else if (ui.vue === 'melodie' && ui.kr) {
      const { r, s } = ui.kr, rows = chordRows(r), on = (P[ui.inst][s] >> r) & 1;
      pushUndo();
      if (on) delNotes(ui.inst, s, rows); else { addNotes(ui.inst, s, rows, false); previewNotes(ui.inst, rows); }
      renderRoll(); scheduleSave(); updPatButtons();
    } else return false;
    drawCursor(); announce(describeCursor());
    return true;
  }
  function cursorClear() {
    if (ui.vue === 'batterie' && ui.kc) { if (curPat().d[ui.kc.t][ui.kc.s]) { pushUndo(); setDrum(ui.kc.t, ui.kc.s, 0); renderVelLane(); updPatButtons(); } }
    else if (ui.vue === 'melodie' && ui.kr) { pushUndo(); delNotes(ui.inst, ui.kr.s, [ui.kr.r]); renderRoll(); scheduleSave(); updPatButtons(); }
    else return false;
    announce(describeCursor()); return true;
  }
  // Maj+↑/↓ : vélocité fine du pas sous le curseur
  function cursorVel(d) {
    if (ui.vue !== 'batterie' || !ui.kc) return false;
    const P = curPat(), { t, s } = ui.kc; if (!P.d[t][s]) return true;
    pushUndo();
    setVel(P, t, s, Math.round(BF.velOf(P, t, s) * 127) + d);
    preview(t, BF.velOf(P, t, s), t === 9 ? { n8: P.n8[s] } : null);
    refreshCell(t, s); renderVelLane(); scheduleSave(); announce(describeCursor());
    return true;
  }
  function setVel(P, t, s, v127) { v127 = clamp(Math.round(v127), 1, 127); P.vl[t][s] = v127; P.d[t][s] = BF.levelFor(v127); markEdit(P, s); }
  // décale (fait tourner) une piste de batterie, ou la mélodie affichée, d'un pas
  function rotateRow(dir) {
    const P = curPat(), n = st.steps;
    const rot = arr => { const a = arr.slice(0, n); for (let s = 0; s < n; s++) arr[(s + dir + n) % n] = a[s]; };
    pushUndo();
    if (ui.vue === 'batterie') { const t = ui.kc ? ui.kc.t : (ui.selT || 0); [P.d[t], P.r[t], P.q[t], P.vl[t]].forEach(rot); if (t === 9) { rot(P.n8); rot(P.g8); } if (ui.kc) ui.kc.s = (ui.kc.s + dir + n) % n; renderDrum(); renderVelLane(); toast(trackName(t, true) + ' décalé' + (dir > 0 ? ' →' : ' ←')); }
    else if (ui.vue === 'melodie') { rot(P[ui.inst]); rot(P[ui.inst + 't']); P[ui.inst + 't'][0] = 0; if (ui.kr) ui.kr.s = (ui.kr.s + dir + n) % n; renderRoll(); toast((ui.inst === 'm' ? 'Synthé' : 'Basse') + ' décalé(e)' + (dir > 0 ? ' →' : ' ←')); }
    else return false;
    if (n === 32) P.h2 = 1;
    drawCursor(); scheduleSave(); return true;
  }
  Object.assign(A, { moveCursor, cursorToggle, cursorClear, cursorVel, rotateRow, setVel, describeCursor });

  /* =================== VÉLOCITÉ PAR PAS (piste choisie) =================== */
  const velLane = $('#velLane');
  function renderVelLane() {
    if (!velLane) return;
    const t = ui.selT || 0, P = curPat(), bars = velLane.querySelector('.vl-bars');
    velLane.style.setProperty('--c', BF.TRACKS[t].col);
    const sel = velLane.querySelector('select'); if (sel && +sel.value !== t) sel.value = t;
    if (!bars) return;
    if (bars.children.length !== ui.cols) { bars.style.setProperty('--n', ui.cols); bars.innerHTML = '<i><b></b></i>'.repeat(ui.cols); }
    Array.from(bars.children).forEach((el, c) => {
      const s = ui.page * ui.cols + c, on = !!P.d[t][s];
      el.classList.toggle('off', !on); el.classList.toggle('fin', on && !!P.vl[t][s]);
      el.firstChild.style.height = on ? Math.round(BF.velOf(P, t, s) * 100) + '%' : '0';
    });
  }
  function buildVelLane() {
    if (!velLane) return;
    velLane.innerHTML = `<label class="vl-h"><span>Vélocité</span><select aria-label="Piste dont on règle la vélocité">${BF.TRACKS.map((tr, i) => `<option value="${i}">${trackName(i, true)}</option>`).join('')}</select></label><div class="vl-bars" role="group" aria-label="Vélocité de chaque pas : glisse verticalement"></div>`;
    velLane.querySelector('select').onchange = e => { ui.selT = +e.target.value; renderVelLane(); e.target.blur(); };
    renderVelLane();
  }
  let dragV = null;
  if (velLane) {
    const at = e => {
      const bars = velLane.querySelector('.vl-bars'), r = bars.getBoundingClientRect();
      const c = clamp(Math.floor((e.clientX - r.left) / r.width * ui.cols), 0, ui.cols - 1);
      return { s: ui.page * ui.cols + c, v: clamp(Math.round((1 - (e.clientY - r.top) / r.height) * 127), 1, 127) };
    };
    const apply = (e, first) => {
      const { s, v } = at(e), P = curPat(), t = ui.selT || 0;
      if (!P.d[t][s]) return;
      if (!dragV.pushed) { pushUndo(); dragV.pushed = true; }
      setVel(P, t, s, v); refreshCell(t, s); renderVelLane();
      if (first) preview(t, v / 127, t === 9 ? { n8: P.n8[s] } : null);
    };
    velLane.addEventListener('pointerdown', e => {
      if (!e.target.closest('.vl-bars')) return;
      e.preventDefault(); try { velLane.setPointerCapture(e.pointerId); } catch (er) { }
      dragV = { id: e.pointerId, pushed: false }; apply(e, true);
    });
    velLane.addEventListener('pointermove', e => { if (dragV && e.pointerId === dragV.id) apply(e, false); });
    const endV = e => { if (dragV && e.pointerId === dragV.id) { dragV = null; scheduleSave(); } };
    velLane.addEventListener('pointerup', endV); velLane.addEventListener('pointercancel', endV);
  }
  // molette + Maj sur une case : vélocité fine
  gridD.addEventListener('wheel', e => {
    if (!e.shiftKey) return;
    const cell = e.target.closest('.cell'); if (!cell) return;
    const t = +cell.dataset.t, s = +cell.dataset.s, P = curPat(); if (!P.d[t][s]) return;
    e.preventDefault();
    pushUndo(); setVel(P, t, s, Math.round(BF.velOf(P, t, s) * 127) - Math.sign(e.deltaY || e.deltaX) * 6);
    ui.selT = t; refreshCell(t, s); renderVelLane(); scheduleSave();
  }, { passive: false });
  A.renderVelLane = renderVelLane;

  /* =================== PRESSE-PAPIERS DE MOTIFS =================== */
  const LS_CLIP = 'beatforge.pressepapier';
  function copyPattern(cut) {
    lsSet(LS_CLIP, { kind: 'pat', data: curPat() });
    if (cut) { pushUndo(); st.pats[st.cur] = emptyPat(); renderPatternChange(); renderVelLane(); scheduleSave(); }
    toast(`Motif ${LETTRES[st.cur]} ${cut ? 'coupé' : 'copié'} (Ctrl+V pour le coller)`);
  }
  function copyRow() {
    const P = curPat();
    if (ui.vue === 'melodie') { lsSet(LS_CLIP, { kind: 'mel', which: ui.inst, a: P[ui.inst], t: P[ui.inst + 't'] }); toast((ui.inst === 'm' ? 'Synthé' : 'Basse') + ' copié(e)'); return; }
    const t = ui.kc ? ui.kc.t : (ui.selT || 0);
    lsSet(LS_CLIP, { kind: 'row', t, d: P.d[t], r: P.r[t], q: P.q[t], vl: P.vl[t], n8: P.n8, g8: P.g8 });
    toast('Piste ' + trackName(t, true) + ' copiée');
  }
  function paste() {
    const c = lsGet(LS_CLIP, null); if (!c) { toast('Rien à coller : copie d\'abord un motif (Ctrl+C)'); return; }
    const P = curPat(), cl = (src, n, a, b) => { for (let s = 0; s < 32; s++) n[s] = clamp(Math.round(+(src && src[s]) || 0), a, b); };
    pushUndo();
    if (c.kind === 'pat') { st.pats[st.cur] = sanitize({ kit: st.kit, pats: [c.data] }).pats[0]; toast(`Motif collé dans ${LETTRES[st.cur]}`); }
    else if (c.kind === 'row') {
      const t = ui.kc ? ui.kc.t : (ui.selT != null ? ui.selT : c.t);
      cl(c.d, P.d[t], 0, 3); cl(c.r, P.r[t], 0, 3); cl(c.q, P.q[t], 0, 3); cl(c.vl, P.vl[t], 0, 127);
      if (t === 9 && c.t === 9) { cl(c.n8, P.n8, -12, 12); cl(c.g8, P.g8, 0, 1); }
      toast('Piste collée sur ' + trackName(t, true));
    } else if (c.kind === 'mel') {
      const w = ui.vue === 'melodie' ? ui.inst : c.which;
      cl(c.a, P[w], 0, 65535); cl(c.t, P[w + 't'], 0, 65535);
      toast((w === 'm' ? 'Synthé' : 'Basse') + ' collé(e)');
    }
    P.h2 = st.steps === 32 ? 1 : P.h2;
    renderPatternChange(); renderVelLane(); scheduleSave();
  }
  function duplicatePattern() {
    let to = -1;
    for (let k = 1; k < NPAT; k++) { const i = (st.cur + k) % NPAT; if (patEmpty(st.pats[i])) { to = i; break; } }
    if (to < 0) { toast('Pas de motif libre : vide un motif d\'abord'); return; }
    pushUndo(); st.pats[to] = JSON.parse(JSON.stringify(curPat()));
    toast(`Motif ${LETTRES[st.cur]} dupliqué vers ${LETTRES[to]}`);
    selectPat(to);
  }
  Object.assign(A, { copyPattern, copyRow, paste, duplicatePattern });

  /* =================== CLAVIER DE L'ORDINATEUR =================== */
  const VUES = ['batterie', 'melodie', 'pads', 'mixeur', 'projet', 'effets'];
  const isField = el => { const tag = (el && el.tagName || '').toLowerCase(); return tag === 'input' || tag === 'select' || tag === 'textarea' || (el && el.isContentEditable); };
  const onControl = () => { const a = document.activeElement; return a && a !== document.body && a !== gridD && a !== roll && /^(button|a|summary)$/i.test(a.tagName); };
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (A.onEscape && A.onEscape()) return; closeSheet(); return; }
    const k = (e.key || '').toLowerCase(), mod = (e.ctrlKey || e.metaKey) && !e.altKey;
    if (mod && k === 's') { e.preventDefault(); A.saveProject(); return; }
    if (isField(e.target)) return;
    if (!$('#accueil').hidden && (e.key === 'Enter' || e.code === 'Space')) { e.preventDefault(); $('#commencer').click(); return; }
    if (mod) {
      if (k === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
      else if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); redo(); }
      else if (k === 'c' && !(window.getSelection && String(window.getSelection()))) { e.preventDefault(); e.shiftKey ? copyRow() : copyPattern(false); }
      else if (k === 'x') { e.preventDefault(); copyPattern(true); }
      else if (k === 'v') { e.preventDefault(); paste(); }
      else if (k === 'd') { e.preventDefault(); duplicatePattern(); }
      else if (k === 'e') { e.preventDefault(); if (A.openExport) A.openExport(); }
      else if (k === 'o') { e.preventDefault(); if (A.importFile) A.importFile(); }
      return;
    }
    if (e.altKey && !e.ctrlKey) {
      const d = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6'].indexOf(e.code);
      if (d >= 0) { e.preventDefault(); setVue(VUES[d]); }
      return;
    }
    if (e.altKey) return;
    if (e.key === '?' || e.key === 'F1') { e.preventDefault(); if (A.openShortcuts) A.openShortcuts(); return; }
    if (e.code === 'Space') { e.preventDefault(); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); toggle(); return; }
    // flèches : curseur dans la grille (Maj : vélocité / décalage), Entrée : poser, Suppr : effacer
    const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (arrows[e.key] && (ui.vue === 'batterie' || ui.vue === 'melodie')) {
      const [dx, dy] = arrows[e.key];
      if (e.shiftKey) { if (dy) cursorVel(-dy * 8); else rotateRow(dx); }
      else moveCursor(dx, dy);
      e.preventDefault(); return;
    }
    if ((e.key === 'Enter' || e.key === 'Delete' || e.key === 'Backspace') && !onControl()) {
      if (e.key === 'Enter' ? cursorToggle(e.shiftKey) : cursorClear()) e.preventDefault();
      return;
    }
    if (e.key === 'PageUp' || e.key === 'PageDown') { e.preventDefault(); selectPat((st.cur + (e.key === 'PageDown' ? 1 : NPAT - 1)) % NPAT); return; }
    if (e.code === 'NumpadAdd' || e.code === 'NumpadSubtract') { e.preventDefault(); setBpm(st.bpm + (e.code === 'NumpadAdd' ? 1 : -1) * (e.shiftKey ? 10 : 1)); toast(st.bpm + ' BPM'); return; }
    if (e.repeat) { if (KB_CODES.includes(e.code) || PAD_CODES.includes(e.code)) e.preventDefault(); return; }
    if (e.code === 'KeyT') { tapTempo(); return; }
    const d = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8'].indexOf(e.code);
    if (d >= 0) { selectPat(d); return; }
    if (ui.vue === 'melodie') {
      const r = KB_CODES.indexOf(e.code);
      if (r >= 0 && r < BF.rowsFor(st, ui.inst)) { e.preventDefault(); noteDown('k' + e.code, ui.inst, r, $(`#clavier .touche[data-r="${r}"]`)); }
      return;
    }
    const pi = PAD_CODES.indexOf(e.code);
    if (pi >= 0) { e.preventDefault(); if (!padEls.length) buildPads(); padDown(pi, 'k' + e.code); }
  });
  document.addEventListener('keyup', e => noteUp('k' + e.code));
  window.addEventListener('blur', () => { for (const id of [...held.keys()]) noteUp(id); });

  /* =================== VISUALISEUR =================== */
  const viz = $('#viz'), vg = viz.getContext('2d');
  let VW = 0, VH = 0, pulse = 0, freq = null, wave = null, bars = [];
  const fakeViz = params.has('step') || params.has('fakeviz');
  function resizeViz() {
    const r = viz.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    VW = Math.max(1, Math.round(r.width * dpr)); VH = Math.max(1, Math.round(r.height * dpr));
    if (viz.width !== VW || viz.height !== VH) { viz.width = VW; viz.height = VH; vizStatic = false; }
  }
  A.getAudioData = () => {
    if (!(E && ctx && ctx.state === 'running')) return null;
    const an = E.analyser;
    if (!freq) { freq = new Uint8Array(an.frequencyBinCount); wave = new Uint8Array(an.fftSize); }
    an.getByteFrequencyData(freq); an.getByteTimeDomainData(wave);
    return { freq, wave, sr: ctx.sampleRate };
  };
  // le visualiseur ne se redessine que s'il y a du son (lecture, note tenue, son récent) : rien à l'arrêt
  let vizStatic = false;
  function vizNeeded(now) {
    if (A.concertOn || document.hidden || !viz.offsetParent) return false;
    if (fakeViz || pl.on || held.size || now < vizUntil) { vizStatic = false; return true; }
    if (bars.some(b => b > 0.03)) return true;
    if (!vizStatic) { vizStatic = true; return true; } // une dernière image calme, puis plus rien
    return false;
  }
  function drawViz(now) {
    const W = VW, H = VH; if (!W || H < 2) return;
    vg.clearRect(0, 0, W, H);
    const N = W < 900 ? 48 : 80;
    if (bars.length !== N) bars = new Array(N).fill(0);
    const data = A.getAudioData(), live = !!data;
    const t = now / 1000, sr = ctx ? ctx.sampleRate : 48000, bins = 1024;
    const lo = 35 / (sr / 2) * bins, hi = 15000 / (sr / 2) * bins;
    for (let i = 0; i < N; i++) {
      let v;
      if (live) {
        const a = Math.floor(lo * Math.pow(hi / lo, i / N)), b = Math.max(a + 1, Math.floor(lo * Math.pow(hi / lo, (i + 1) / N)));
        let m = 0; for (let k = a; k < b && k < bins; k++) if (data.freq[k] > m) m = data.freq[k];
        v = Math.pow(m / 255, 1.6) * (1 + i / N * 0.6);
      } else if (fakeViz) { const x = i / N; v = 0.82 * Math.exp(-x * 1.6) * (0.75 + 0.25 * Math.sin(i * 1.7) * Math.cos(i * 0.6)) + 0.12; }
      else v = 0.02 + 0.03 * (1 + Math.sin(i * 0.35)) * 0.5;
      bars[i] = Math.max(v, bars[i] * 0.86);
    }
    const mid = H * 0.62, bw = W / N;
    const grad = vg.createLinearGradient(0, 0, W, 0);
    grad.addColorStop(0, '#7c3aed'); grad.addColorStop(0.45, '#c084fc'); grad.addColorStop(0.75, '#f472b6'); grad.addColorStop(1, '#22d3ee');
    vg.fillStyle = grad;
    for (let i = 0; i < N; i++) {
      const h = Math.min(1, bars[i]) * mid * 0.95, x = i * bw + bw * 0.18, w = bw * 0.64;
      vg.globalAlpha = 0.9; roundRect(x, mid - h, w, h, Math.min(w / 2, 4 * (W / viz.clientWidth || 1)));
      vg.globalAlpha = 0.22; vg.fillRect(x, mid + 2, w, h * 0.45);
    }
    vg.globalAlpha = 1;
    vg.lineWidth = Math.max(1.5, H / 60); vg.strokeStyle = 'rgba(244,240,255,.85)';
    vg.shadowColor = '#f472b6'; vg.shadowBlur = 12;
    vg.beginPath();
    const M = 160;
    for (let i = 0; i <= M; i++) {
      const y = live ? (data.wave[Math.floor(i / M * (data.wave.length - 1))] - 128) / 128 : (fakeViz ? 0.35 * Math.sin(i / M * Math.PI * 6 + t * 3) * Math.sin(i / M * Math.PI) : 0);
      const px = i / M * W, py = mid - H * 0.18 + y * H * 0.32;
      i ? vg.lineTo(px, py) : vg.moveTo(px, py);
    }
    vg.stroke(); vg.shadowBlur = 0;
  }
  function roundRect(x, y, w, h, r) {
    if (h < 1) return;
    r = Math.min(r, h / 2, w / 2);
    vg.beginPath(); vg.moveTo(x, y + h); vg.lineTo(x, y + r); vg.quadraticCurveTo(x, y, x + r, y); vg.lineTo(x + w - r, y); vg.quadraticCurveTo(x + w, y, x + w, y + r); vg.lineTo(x + w, y + h); vg.closePath(); vg.fill();
  }
  const frameHooks = [];
  A.onFrame = fn => frameHooks.push(fn);
  function frame(now) {
    requestAnimationFrame(frame);
    if (ctx && pl.on) {
      const t = ctx.currentTime - (ctx.outputLatency || 0);
      while (pl.q.length && pl.q[0].t <= t) { const ev = pl.q.shift(); if (!ev.pre) { pl.past.push(ev); if (pl.past.length > 8) pl.past.shift(); } showStep(ev); }
    }
    if (vizNeeded(now)) drawViz(now);
    for (const fn of frameHooks) fn(now);
    if (pulse > 0.01) { document.documentElement.style.setProperty('--pulse', pulse.toFixed(3)); pulse *= 0.88; }
    else if (pulse) { pulse = 0; document.documentElement.style.setProperty('--pulse', 0); }
  }

  /* =================== DIVERS =================== */
  let toastT = 0;
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); }
  function buzz() { try { navigator.vibrate && navigator.vibrate(12); } catch (e) { } }
  A.toast = toast;
  // ?report=1 (tests automatiques) : chaque ligne de résultat est envoyée au serveur de test
  A.report = s => { if (params.has('report')) try { fetch('/result', { method: 'POST', body: String(s) }).catch(() => { }); } catch (e) { } };
  const showErr = msg => {
    console.log('BFSELF ERREUR ' + msg); A.report('ERREUR JS ' + msg);
    if (params.has('test') || params.has('selftest') || params.has('debug')) { const d = document.createElement('div'); d.className = 'err'; d.textContent = 'ERREUR JS : ' + msg; document.body.appendChild(d); }
  };
  window.addEventListener('error', e => showErr(e.message + ' @' + (e.filename || '').split('/').pop() + ':' + (e.lineno || '?')));
  window.addEventListener('unhandledrejection', e => showErr('promesse rejetée : ' + (e.reason && e.reason.message || e.reason)));

  let rzT = 0;
  window.addEventListener('resize', () => {
    clearTimeout(rzT);
    rzT = setTimeout(() => {
      const c = computeCols(); resizeViz(); vizStatic = false;
      if (c !== ui.cols) { ui.cols = c; ui.page = clamp(Math.floor((ui.page * ui.cols) / c) || 0, 0, st.steps / c - 1); rebuildGrids(); }
      else fitRoll();
      if (ui.vue === 'effets' && isDesk()) setVue('batterie');
    }, 120);
  });

  (() => {
    const bars = $('.acc-bars');
    for (let i = 0; i < 28; i++) { const s = document.createElement('span'); s.style.animationDelay = (-Math.random() * 1.6).toFixed(2) + 's'; s.style.animationDuration = (0.9 + Math.random() * 0.9).toFixed(2) + 's'; bars.appendChild(s); }
  })();
  let partage = false;
  $('#commencer').onclick = () => {
    ensureAudio();
    if (partage) start();
    const a = $('#accueil'); a.classList.add('sortie');
    setTimeout(() => { a.hidden = true; if (A.maybeTuto) A.maybeTuto(); }, 450);
    resizeViz();
  };
  document.addEventListener('pointerdown', () => { if (ctx && ctx.state === 'suspended') ctx.resume(); }, true);

  /* =================== DÉMARRAGE =================== */
  // démo par numéro (?demo=2) ou par nom (?demo=brise-tempete, utilisé par le Pont)
  function demoIndex(v) {
    const k = BF.DEMOS.findIndex(d => d.id && d.id === v);
    return k >= 0 ? k : clamp(+v || 0, 0, BF.DEMOS.length - 1);
  }
  A.demoIndex = demoIndex;
  A.studio = !!(window.Pont && window.Pont.dansStudio());
  A.init = async function () {
    let loaded = false;
    const h = location.hash;
    if (h.startsWith('#b=')) {
      try {
        st = await decodeShare(h.slice(3)); loaded = partage = true;
        $('#acc-partage').hidden = false; $('#commencer').textContent = 'Écouter le beat';
        if (st._smpOmis) $('#acc-partage').textContent += ' (les sons enregistrés au micro ne sont pas inclus)';
        delete st._smpOmis;
        history.replaceState(null, '', location.pathname + location.search);
      } catch (e) { console.warn('lien invalide', e); }
    }
    if (!loaded && params.has('demo')) { st = fromDef(BF.DEMOS[demoIndex(params.get('demo'))]); loaded = true; }
    if (!loaded) { const saved = lsGet(LS_ETAT, null); if (saved) { st = sanitize(saved); loaded = true; A.restored = true; } }
    if (!loaded) st = fromDef(BF.DEMOS[0]);
    if (params.has('inspire')) { if (params.get('kit') && BF.KITS[params.get('kit')]) st.kit = params.get('kit'); st = inspire(); }
    if (params.has('pas32')) { st.steps = 32; }
    if (params.has('pat')) st.cur = clamp(+params.get('pat') || 0, 0, NPAT - 1);
    if (params.has('inst')) ui.inst = params.get('inst') === 'b' ? 'b' : 'm';
    if (params.has('banque')) ui.banque = params.get('banque') === 'notes' ? 'notes' : 'bat';
    if (params.has('mode')) ui.dmode = params.get('mode');
    if (params.has('demo') || params.has('vue') || params.has('test') || params.has('selftest') || params.has('direct') || A.studio) $('#accueil').hidden = true;
    if (A.studio) document.body.classList.add('studio'); // dans Studio : écran principal direct, interface compacte
    renderAll();
    setVue(params.get('vue') || 'batterie');
    if (params.has('fx')) { st.fx.fx = +params.get('fx'); placePuck(); }
    resizeViz();
    requestAnimationFrame(frame);
    if (params.has('step')) {
      const s = clamp(+params.get('step') || 0, 0, st.steps - 1);
      document.body.classList.add('joue'); pl.curPat = st.cur; updPatButtons();
      const c = s - ui.page * ui.cols;
      (drumCols[c] || []).forEach(el => el.classList.add('ph')); (rollCols[c] || []).forEach(el => el.classList.add('ph'));
      if (ui.vue === 'pads') for (let i = 0; i < 10; i++) if (curPat().d[i][s]) flashPad('t' + i);
    }
    if (A.loadSamples) A.loadSamples();
    if (A.afterInit) A.afterInit();
    if (params.has('test') || params.has('selftest')) { const sc = document.createElement('script'); sc.src = 'js/tests.js'; document.body.appendChild(sc); }
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => { });
  };
  Object.assign(A, { showStep, tick, setDrum, addNotes, delNotes, markEdit, fitRoll, nearestEv, exportOrder, slug, download, isDesk, renderMelHead, buildPads, renderTop, renderPatternChange, padDown, padUp, noteDown, noteUp, ensureAudio, patEmpty, sendVal, openTrackSheet, renderProjet, NPAT, PAD_DEG, PAD_BAT, flashPad, drawCursor });
})();
