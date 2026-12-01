/* BeatForge — application (état, interface, lecture, partage, export) */
(function () {
  'use strict';
  const BF = window.BF;
  const $ = s => document.querySelector(s), $$ = s => Array.from(document.querySelectorAll(s));
  const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
  const rnd = a => a[Math.floor(Math.random() * a.length)];
  const chance = p => Math.random() < p;
  const params = new URLSearchParams(location.search);
  const TEST = params.has('test');
  const LS_ETAT = 'beatforge.etat', LS_PROJ = 'beatforge.projets';
  const LETTRES = ['A', 'B', 'C', 'D'];
  const PAT_COL = ['#a855f7', '#f472b6', '#22d3ee', '#fbbf24'];

  /* =================== ÉTAT =================== */
  function emptyPat() {
    const z = () => new Array(32).fill(0);
    return { d: Array.from({ length: 10 }, z), m: z(), mt: z(), b: z(), bt: z() };
  }
  function newState(kitId) {
    const kit = BF.KITS[kitId] || BF.KITS.trap;
    return {
      nom: 'Mon beat', kit: kitId in BF.KITS ? kitId : 'trap', bpm: kit.bpm, swing: kit.swing, steps: 16, key: 0, scale: kit.gammes[0],
      synth: kit.synth, bass: kit.bass, vol: 0.8,
      fx: { rev: kit.fx.rev, del: kit.fx.del, pump: kit.fx.pump, fx: 0.5, fy: 0.15 },
      mix: Array.from({ length: 12 }, () => ({ v: 0.85, m: 0, s: 0, p: 0 })),
      pats: [emptyPat(), emptyPat(), emptyPat(), emptyPat()],
      chain: [0, 1, 0, 1], song: false, cur: 0
    };
  }
  function writeNotes(st, P, which, list) {
    const rows = BF.rowsFor(st, which), arr = P[which], tie = P[which + 't'];
    (list || []).forEach(([s, deg, len, ch]) => {
      const degs = ch === 'tri' ? [deg, deg + 2, deg + 4] : ch === '7' ? [deg, deg + 2, deg + 4, deg + 6] : [deg];
      for (let k = 0; k < len && s + k < 32; k++) for (const d of degs) {
        if (d >= rows) continue;
        arr[s + k] |= 1 << d;
        if (k > 0) tie[s + k] |= 1 << d; else tie[s + k] &= ~(1 << d);
      }
    });
  }
  function fromDef(def) {
    const st = newState(def.kit);
    st.nom = def.nom; st.bpm = def.bpm; st.key = def.key; st.scale = def.scale;
    if (def.swing != null) st.swing = def.swing;
    if (def.synth) st.synth = def.synth;
    if (def.bass) st.bass = def.bass;
    Object.assign(st.fx, def.fx || {});
    st.chain = def.chain.slice(); st.song = true; st.cur = st.chain[0];
    def.pats.forEach((pd, pi) => {
      const P = st.pats[pi];
      for (const id in (pd.d || {})) {
        const ti = BF.TRACKS.findIndex(t => t.id === id), str = pd.d[id];
        if (ti < 0) continue;
        for (let s = 0; s < 16; s++) { const v = Math.max(0, '.oxX'.indexOf(str[s] || '.')); P.d[ti][s] = v; P.d[ti][s + 16] = v; }
      }
      writeNotes(st, P, 'm', pd.m); writeNotes(st, P, 'b', pd.b);
      // copie dans la 2e moitié (mode 32 pas)
      for (const k of ['m', 'mt', 'b', 'bt']) for (let s = 0; s < 16; s++) P[k][s + 16] = P[k][s];
    });
    return st;
  }
  function sanitize(o) {
    const d = newState(o && BF.KITS[o.kit] ? o.kit : 'trap');
    if (!o || typeof o !== 'object') return d;
    const num = (x, a, b, def) => (typeof x === 'number' && isFinite(x)) ? clamp(x, a, b) : def;
    if (typeof o.nom === 'string') d.nom = o.nom.slice(0, 40);
    d.bpm = Math.round(num(o.bpm, 50, 200, d.bpm)); d.swing = num(o.swing, 0, 60, d.swing);
    d.steps = o.steps === 32 ? 32 : 16; d.key = Math.round(num(o.key, 0, 11, 0));
    if (BF.SCALES[o.scale]) d.scale = o.scale;
    if (BF.SYNTHS[o.synth]) d.synth = o.synth;
    if (BF.BASSES[o.bass]) d.bass = o.bass;
    d.vol = num(o.vol, 0, 1, d.vol);
    if (o.fx) for (const k of ['rev', 'del', 'pump', 'fx', 'fy']) d.fx[k] = num(o.fx[k], 0, 1, d.fx[k]);
    if (Array.isArray(o.mix)) o.mix.slice(0, 12).forEach((m, i) => {
      if (m && typeof m === 'object') d.mix[i] = { v: num(m.v, 0, 1, 0.85), m: m.m ? 1 : 0, s: m.s ? 1 : 0, p: Math.round(num(m.p, -12, 12, 0)) };
    });
    if (Array.isArray(o.pats)) o.pats.slice(0, 4).forEach((P, i) => {
      if (!P || typeof P !== 'object') return;
      const Q = d.pats[i];
      for (let t = 0; t < 10; t++) for (let s = 0; s < 32; s++) Q.d[t][s] = Math.round(num(P.d && P.d[t] && P.d[t][s], 0, 3, 0));
      for (const k of ['m', 'mt', 'b', 'bt']) for (let s = 0; s < 32; s++) Q[k][s] = num(P[k] && P[k][s], 0, 65535, 0) | 0;
    });
    if (Array.isArray(o.chain)) d.chain = o.chain.filter(x => typeof x === 'number' && x >= 0 && x < 4).map(x => x | 0).slice(0, 64);
    d.song = !!o.song; d.cur = Math.round(num(o.cur, 0, 3, 0));
    return d;
  }

  let st = newState('trap');
  const ui = { vue: 'batterie', inst: 'm', outil: 'note', page: 0, cols: 16, follow: true, nuances: false, banque: 'bat', cible: 'm', rec: false, followSong: true };

  /* =================== HISTORIQUE =================== */
  const hist = { u: [], r: [] };
  function pushUndo() { hist.u.push(JSON.stringify(st)); if (hist.u.length > 80) hist.u.shift(); hist.r.length = 0; updUndo(); }
  function undo() { if (!hist.u.length) return; hist.r.push(JSON.stringify(st)); setState(JSON.parse(hist.u.pop())); toast('Annulé'); }
  function redo() { if (!hist.r.length) return; hist.u.push(JSON.stringify(st)); setState(JSON.parse(hist.r.pop())); toast('Rétabli'); }
  function updUndo() { $('#undo').disabled = !hist.u.length; $('#redo').disabled = !hist.r.length; }

  function setState(ns) {
    st = ns;
    if (E) E.applyAll(st);
    renderAll();
    scheduleSave();
  }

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
    return E;
  }

  const pl = { on: false, nextT: 0, s: 0, pat: 0, ci: 0, queued: null, q: [], past: [], curStep: -1, curPat: -1, ci_ui: -1 };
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

  function start() {
    if (!ensureAudio() || pl.on) return;
    pl.on = true; pl.s = 0; pl.queued = null; pl.q.length = 0; pl.past.length = 0;
    if (st.song && st.chain.length) { pl.ci = 0; pl.pat = st.chain[0]; ui.followSong = true; if (st.cur !== pl.pat) { st.cur = pl.pat; renderPatternChange(); } }
    else { pl.ci = 0; pl.pat = st.cur; }
    pl.nextT = ctx.currentTime + 0.08;
    E.startCrackle(pl.nextT);
    tick(); timerGo();
    document.body.classList.add('joue', 'deja'); deja = true;
  }
  function stop() {
    pl.on = false; timerStop();
    if (E) E.stopCrackle(ctx.currentTime);
    pl.q.length = 0; pl.queued = null; pl.curStep = -1; pl.curPat = -1;
    document.body.classList.remove('joue');
    clearPlayhead(); updPatButtons(); updChain();
    if (ui.rec) { ui.rec = false; updRec(); }
  }
  function toggle() { pl.on ? stop() : start(); }

  function tick() {
    if (!pl.on) return;
    const sd = 60 / st.bpm / 4;
    if (pl.nextT < ctx.currentTime - 0.25) pl.nextT = ctx.currentTime + 0.05; // l'onglet dormait
    while (pl.nextT < ctx.currentTime + 0.13) {
      const s = pl.s, t = pl.nextT + BF.swingOffset(st, s, sd);
      BF.scheduleStep(E, st, pl.pat, s, t, sd);
      pl.q.push({ t, s, p: pl.pat, ci: pl.ci });
      pl.nextT += sd; pl.s++;
      if (pl.s >= st.steps) {
        pl.s = 0;
        if (st.song && st.chain.length) { pl.ci = (pl.ci + 1) % st.chain.length; pl.pat = st.chain[pl.ci]; }
        else if (pl.queued != null) { pl.pat = pl.queued; pl.queued = null; }
      }
    }
  }

  /* =================== RENDU DE L'INTERFACE =================== */
  const gridD = $('#gridD'), roll = $('#roll'), padsEl = $('#pads');
  let drumCells = [], drumCols = [], rollCells = [], rollCols = [];
  const curPat = () => st.pats[st.cur];
  const trackName = (i, long) => { const kit = BF.KITS[st.kit], id = BF.TRACKS[i].id; return (kit.noms && kit.noms[id]) || (long ? BF.TRACKS[i].nom : BF.TRACKS[i].court); };
  const noteName = m => BF.NOTES[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);

  function computeCols() {
    const w = $('#main').clientWidth || window.innerWidth;
    const lbl = window.innerWidth >= 760 ? 150 : 64;
    const avail = w - lbl;
    let c = 8;
    if (avail / 16 >= 30) c = 16;
    if (st.steps === 32 && avail / 32 >= 26) c = 32;
    return Math.min(c, st.steps);
  }

  function renderAll() {
    ui.cols = computeCols();
    ui.page = clamp(ui.page, 0, st.steps / ui.cols - 1);
    renderTop(); buildDrum(); buildRoll(); buildPads(); renderMelHead(); renderFx(); renderProjet(); updUndo();
  }
  function renderPatternChange() { updPatButtons(); renderDrum(); renderRoll(); updChain(); }

  // ----- barre du haut -----
  function renderTop() {
    updPatButtons();
    $('#bpmVal b').textContent = st.bpm;
    $('#kit').value = st.kit;
    const mc = $('#modeChanson'); mc.textContent = st.song ? 'Chanson' : 'Boucle'; mc.classList.toggle('on', st.song);
    $$('#pasSeg button').forEach(b => b.classList.toggle('on', +b.dataset.n === st.steps));
    $('#nuances').classList.toggle('on', ui.nuances);
    updVizInfo();
  }
  function patEmpty(P) {
    if (P.d.some(r => r.some(v => v))) return false;
    return !P.m.some(v => v) && !P.b.some(v => v);
  }
  function updPatButtons() {
    $$('#pats button').forEach((b, i) => {
      b.classList.toggle('on', i === st.cur);
      b.classList.toggle('joue', pl.on && i === pl.curPat);
      b.classList.toggle('attente', pl.on && pl.queued === i);
      b.classList.toggle('vide', patEmpty(st.pats[i]));
    });
  }
  function updVizInfo() {
    $('#vizInfo').textContent = `${BF.KITS[st.kit].nom} · ${BF.NOTES[st.key]} ${BF.SCALES[st.scale].nom.toLowerCase()} · ${st.nom}`;
  }

  // ----- pages (mobile) -----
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
      row.innerHTML = `<button class="lbl" data-t="${i}"><i></i><span></span></button><div class="ms"><button class="m" data-t="${i}" title="Muet">M</button><button class="s" data-t="${i}" title="Solo">S</button></div><div class="cells"></div>`;
      row.querySelector('.lbl span').textContent = trackName(i, false);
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
    renderDrum();
  }
  function renderDrum() {
    const P = curPat(), anySolo = st.mix.some(m => m.s);
    drumCells.forEach((arr, i) => {
      arr.forEach(el => { el.dataset.v = P.d[i][+el.dataset.s]; });
      const row = arr[0] && arr[0].closest('.row'), m = st.mix[i];
      if (row) {
        row.classList.toggle('muet', !!m.m || (anySolo && !m.s));
        row.querySelector('.m').classList.toggle('on', !!m.m);
        row.querySelector('.s').classList.toggle('on', !!m.s);
      }
    });
    updPatButtons();
  }
  function setDrum(t, s, v) {
    curPat().d[t][s] = v;
    const c = s - ui.page * ui.cols;
    if (c >= 0 && c < ui.cols && drumCells[t]) drumCells[t][c].dataset.v = v;
    scheduleSave();
  }
  function preview(i, vel) { if (!ensureAudio()) return; E.drum(i, ctx.currentTime + 0.005, vel || 0.8); flashPad('t' + i); }

  // pointeurs sur la grille batterie
  let dragD = null;
  gridD.addEventListener('pointerdown', e => {
    const lbl = e.target.closest('.lbl'), ms = e.target.closest('.ms button');
    if (lbl) { const i = +lbl.dataset.t; preview(i); openTrackSheet(i); return; }
    if (ms) { const i = +ms.dataset.t; pushUndo(); const k = ms.classList.contains('m') ? 'm' : 's'; st.mix[i][k] = st.mix[i][k] ? 0 : 1; applyMix(); renderDrum(); return; }
    const cell = e.target.closest('.cell'); if (!cell) return;
    ensureAudio();
    const t = +cell.dataset.t, s = +cell.dataset.s, v = curPat().d[t][s];
    pushUndo();
    dragD = { t, s, orig: v, last: cell, count: 1, id: e.pointerId };
    if (ui.nuances) { const nv = [2, 0, 3, 1][v]; setDrum(t, s, nv); dragD.val = nv; if (nv && !pl.on) preview(t, BF.VEL[nv]); }
    else if (v === 0) {
      setDrum(t, s, 2); dragD.val = 2;
      if (!pl.on) preview(t, 0.75);
      dragD.lp = setTimeout(() => { setDrum(t, s, 3); buzz(); dragD && (dragD.done = true); if (!pl.on) preview(t, 1); }, 380);
    } else {
      dragD.pending = true;
      dragD.lp = setTimeout(() => { if (!dragD) return; const nv = { 2: 3, 3: 1, 1: 2 }[v]; setDrum(t, s, nv); dragD.done = true; buzz(); if (!pl.on) preview(t, BF.VEL[nv]); }, 380);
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
    renderRoll();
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
  function chordRows(r) { const rows = BF.rowsFor(st, ui.inst); return ui.outil === 'accord' ? [r, r + 2, r + 4].filter(x => x < rows) : [r]; }
  function addNotes(which, s, rows, tieIt) {
    const P = curPat(), arr = P[which], tie = P[which + 't'];
    if (which === 'b') { const old = arr[s]; arr[s] = 0; tie[s] = 0; if (s < 31) tie[s + 1] &= ~old; }
    for (const r of rows) { arr[s] |= 1 << r; if (tieIt) tie[s] |= 1 << r; else tie[s] &= ~(1 << r); }
    if (!tieIt && s < 31) for (const r of rows) tie[s + 1] &= ~(1 << r); // une nouvelle note ne s'attache pas à la suivante
  }
  function delNotes(which, s, rows) {
    const P = curPat(), arr = P[which], tie = P[which + 't'];
    for (const r of rows) { arr[s] &= ~(1 << r); tie[s] &= ~(1 << r); if (s < 31) tie[s + 1] &= ~(1 << r); }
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
    else { addNotes(which, s, rows, false); dragR = { val: 1 }; if (!pl.on) previewNotes(which, rows); }
    Object.assign(dragR, { r, s, rows, last: s, first: s, id: e.pointerId, count: 1, which });
    renderRoll(); scheduleSave();
  });
  roll.addEventListener('pointermove', e => {
    if (!dragR || e.pointerId !== dragR.id) return;
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const cell = el && el.closest && el.closest('#roll .cell');
    if (!cell) return;
    const s2 = +cell.dataset.s;
    if (s2 === dragR.last) return;
    const dir = s2 > dragR.last ? 1 : -1;
    for (let s = dragR.last + dir; dir > 0 ? s <= s2 : s >= s2; s += dir) {
      if (dragR.val) {
        if (dir > 0) addNotes(dragR.which, s, dragR.rows, true);
        else { addNotes(dragR.which, s, dragR.rows, false); const P = curPat(), tie = P[dragR.which + 't']; for (const r of dragR.rows) tie[s + 1] |= 1 << r; }
      } else delNotes(dragR.which, s, dragR.rows);
    }
    dragR.last = s2; dragR.count++;
    renderRoll(); scheduleSave();
  });
  const endR = e => { if (dragR && e.pointerId === dragR.id) { dragR = null; updPatButtons(); } };
  roll.addEventListener('pointerup', endR); roll.addEventListener('pointercancel', endR);
  roll.addEventListener('contextmenu', e => e.preventDefault());

  function renderMelHead() {
    $$('#instSeg button').forEach(b => b.classList.toggle('on', b.dataset.i === ui.inst));
    $$('#outilSeg button').forEach(b => b.classList.toggle('on', b.dataset.o === ui.outil));
    const sel = $('#sonSel'), list = ui.inst === 'm' ? BF.SYNTH_ORDER : BF.BASS_ORDER, defs = ui.inst === 'm' ? BF.SYNTHS : BF.BASSES;
    sel.innerHTML = list.map(k => `<option value="${k}">${defs[k].nom}</option>`).join('');
    sel.value = ui.inst === 'm' ? st.synth : st.bass;
    $('#keySel').value = st.key; $('#scaleSel').value = st.scale;
    const mi = ui.inst === 'm' ? 10 : 11, m = st.mix[mi];
    $('#melVol').value = m.v; $('#melMute').classList.toggle('on', !!m.m); $('#melSolo').classList.toggle('on', !!m.s);
    $('#outilSeg').style.visibility = ui.inst === 'b' ? 'hidden' : '';
  }

  // ----- pads -----
  const PAD_CODES = ['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyZ', 'KeyX', 'KeyC', 'KeyV'];
  const PAD_LBL = ['A', 'Z', 'E', 'R', 'Q', 'S', 'D', 'F', 'W', 'X', 'C', 'V'];
  const PAD_BAT = [8, 9, 'crash', 'impact', 4, 5, 6, 7, 0, 1, 2, 3];
  const PAD_DEG = [8, 9, 10, 11, 4, 5, 6, 7, 0, 1, 2, 3];
  let padEls = [];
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
        else { nom = trackName(v, false); col = BF.TRACKS[v].col; key = 't' + v; }
      } else {
        const deg = PAD_DEG[i], which = ui.cible;
        nom = noteName(BF.midiFor(st, which, which === 'b' ? Math.min(deg, BF.rowsFor(st, 'b') - 1) : deg + BF.SCALES[st.scale].n.length));
        col = deg % BF.SCALES[st.scale].n.length === 0 ? '#f472b6' : (which === 'm' ? BF.SYNTH_COL : BF.BASS_COL);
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
    for (const p of padEls) if (p.dataset.k === key) {
      p.classList.remove('hit'); void p.offsetWidth; p.classList.add('hit');
    }
  }
  function hitPad(i) {
    if (!ensureAudio()) return;
    const t = ctx.currentTime + 0.003;
    const el = padEls[i];
    if (el) { el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); }
    if (ui.banque === 'bat') {
      const v = PAD_BAT[i];
      if (v === 'crash') return E.crash(t, 0.9);
      if (v === 'impact') return E.impact(t, 0.9);
      E.drum(v, t, 0.9);
      if (ui.rec && pl.on) recordHit(ev => { const P = st.pats[ev.p]; if (!P.d[v][ev.s]) P.d[v][ev.s] = 2; });
    } else {
      const which = ui.cible, len = BF.SCALES[st.scale].n.length;
      const r = which === 'b' ? Math.min(PAD_DEG[i], BF.rowsFor(st, 'b') - 1) : PAD_DEG[i] + len;
      E.note(which === 'b' ? 'bass' : 'synth', BF.midiFor(st, which, r), t, 0.35, 0.85);
      if (ui.rec && pl.on) recordHit(ev => {
        const P = st.pats[ev.p], arr = P[which], tie = P[which + 't'];
        if (which === 'b') { arr[ev.s] = 0; tie[ev.s] = 0; }
        arr[ev.s] |= 1 << r; tie[ev.s] &= ~(1 << r); if (ev.s < 31) tie[ev.s + 1] &= ~(1 << r);
      });
    }
  }
  function recordHit(fn) {
    const now = ctx.currentTime - (ctx.outputLatency || ctx.baseLatency || 0);
    let best = null, bd = 1e9;
    for (const ev of pl.past.concat(pl.q)) { const d = Math.abs(ev.t - now); if (d < bd) { bd = d; best = ev; } }
    if (!best) return;
    fn(best);
    if (best.p === st.cur) { renderDrum(); renderRoll(); }
    scheduleSave();
  }
  padsEl.addEventListener('pointerdown', e => {
    const p = e.target.closest('.pad'); if (!p) return;
    e.preventDefault(); hitPad(+p.dataset.i);
  });
  padsEl.addEventListener('contextmenu', e => e.preventDefault());
  function updRec() { $('#rec').classList.toggle('on', ui.rec); }

  // ----- tête de lecture -----
  let lastCol = -1;
  function clearPlayhead() {
    $$('.cell.ph').forEach(el => el.classList.remove('ph'));
    $$('.pg.joue').forEach(el => el.classList.remove('joue'));
    lastCol = -1;
  }
  function showStep(ev) {
    pl.curStep = ev.s;
    if (pl.curPat !== ev.p) { pl.curPat = ev.p; }
    if (st.song && ui.followSong && st.cur !== ev.p) { st.cur = ev.p; renderPatternChange(); }
    if (ev.s === 0 || ev.s % 4 === 0) updPatButtons();
    if (st.song && pl.ci_ui !== ev.ci) { pl.ci_ui = ev.ci; updChain(); }
    const P = st.pats[ev.p];
    if (P.d[0][ev.s]) pulse = 1;
    // pads qui s'allument
    if (ui.vue === 'pads' && ui.banque === 'bat') for (let i = 0; i < 10; i++) if (P.d[i][ev.s]) flashPad('t' + i);
    // pages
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
    const cols = ui.vue === 'melodie' ? rollCols[c] : drumCols[c];
    (drumCols[c] || []).forEach(el => el.classList.add('ph'));
    (rollCols[c] || []).forEach(el => el.classList.add('ph'));
    if (ui.vue === 'batterie' || ui.vue === 'melodie') {
      for (const el of cols || []) {
        if ((ui.vue === 'batterie' && el.dataset.v !== '0') || (ui.vue === 'melodie' && el.classList.contains('on') && !el.classList.contains('tl'))) {
          el.animate([{ transform: 'scale(1.22)', filter: 'brightness(2)' }, { transform: 'scale(1)', filter: 'brightness(1)' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.3,1)' });
        }
      }
    }
  }

  /* =================== EFFETS =================== */
  const knobs = {};
  function makeKnob(id, label, min, max, step, dflt, fmt, onChange) {
    const C = 2 * Math.PI * 26, A = C * 0.75;
    const el = document.createElement('div'); el.className = 'knob'; el.tabIndex = 0; el.setAttribute('role', 'slider'); el.setAttribute('aria-label', label);
    el.innerHTML = `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="26" class="k-bg" stroke-dasharray="${A} ${C}"/><circle cx="32" cy="32" r="26" class="k-v" stroke-dasharray="0 ${C}"/><circle cx="32" cy="32" r="17" class="k-c"/><line x1="32" y1="32" x2="32" y2="19" class="k-n"/></svg><div class="kv"></div><div class="kl">${label}</div>`;
    const vEl = el.querySelector('.k-v'), nEl = el.querySelector('.k-n'), kv = el.querySelector('.kv');
    let val = dflt;
    const set = (v, fire) => {
      val = clamp(Math.round(v / step) * step, min, max);
      const f = (val - min) / (max - min);
      vEl.setAttribute('stroke-dasharray', `${A * f} ${C}`);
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
    knobs[id] = { set };
  }
  const pct = v => Math.round(v * 100) + '%';
  makeKnob('rev', 'Réverb', 0, 1, 0.01, 0.3, pct, v => { st.fx.rev = v; E && E.applyFx(st); });
  makeKnob('del', 'Écho', 0, 1, 0.01, 0.2, pct, v => { st.fx.del = v; E && E.applyFx(st); });
  makeKnob('pump', 'Pump', 0, 1, 0.01, 0, pct, v => { st.fx.pump = v; });
  makeKnob('swing', 'Swing', 0, 60, 1, 0, v => v + '%', v => { st.swing = v; });
  makeKnob('bpm', 'Tempo', 50, 200, 1, 120, v => v + '', v => setBpm(v, true));
  makeKnob('vol', 'Volume', 0, 1, 0.01, 0.8, pct, v => { st.vol = v; E && E.applyMix(st); });

  function renderFx() {
    knobs.rev.set(st.fx.rev); knobs.del.set(st.fx.del); knobs.pump.set(st.fx.pump);
    knobs.swing.set(st.swing); knobs.bpm.set(st.bpm); knobs.vol.set(st.vol);
    placePuck();
  }

  // pad XY (filtre DJ)
  const xy = $('#xy'), puck = $('#puck');
  function placePuck() {
    puck.style.left = (st.fx.fx * 100) + '%'; puck.style.top = ((1 - st.fx.fy) * 100) + '%';
    const x = st.fx.fx;
    xy.style.setProperty('--lp', x < 0.48 ? (0.48 - x) / 0.48 : 0);
    xy.style.setProperty('--hp', x > 0.52 ? (x - 0.52) / 0.48 : 0);
  }
  let xyDrag = null, snapAnim = 0;
  function xyMove(e) {
    const r = xy.getBoundingClientRect();
    st.fx.fx = clamp((e.clientX - r.left) / r.width, 0, 1);
    st.fx.fy = clamp(1 - (e.clientY - r.top) / r.height, 0, 1);
    if (Math.abs(st.fx.fx - 0.5) < 0.025) st.fx.fx = 0.5;
    placePuck(); if (E) E.setFilter(st.fx.fx, st.fx.fy);
  }
  xy.addEventListener('pointerdown', e => { e.preventDefault(); ensureAudio(); cancelAnimationFrame(snapAnim); try { xy.setPointerCapture(e.pointerId); } catch (er) { } xyDrag = true; xy.classList.add('actif'); xyMove(e); });
  xy.addEventListener('pointermove', e => { if (xyDrag) xyMove(e); });
  const xyUp = () => {
    if (!xyDrag) return; xyDrag = false; xy.classList.remove('actif');
    if ($('#xySnap').checked) {
      const x0 = st.fx.fx, t0 = performance.now();
      const step = now => {
        const k = Math.min(1, (now - t0) / 350), e2 = 1 - Math.pow(1 - k, 3);
        st.fx.fx = x0 + (0.5 - x0) * e2; placePuck(); if (E) E.setFilter(st.fx.fx, st.fx.fy);
        if (k < 1) snapAnim = requestAnimationFrame(step);
      };
      snapAnim = requestAnimationFrame(step);
    }
    scheduleSave();
  };
  xy.addEventListener('pointerup', xyUp); xy.addEventListener('pointercancel', xyUp);

  function applyMix() { if (E) E.applyMix(st); scheduleSave(); }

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
  $('#tap').addEventListener('pointerdown', e => {
    e.preventDefault();
    const now = performance.now();
    if (taps.length && now - taps[taps.length - 1] > 2000) taps.length = 0;
    taps.push(now); if (taps.length > 5) taps.shift();
    const b = $('#tap'); b.classList.remove('flash'); void b.offsetWidth; b.classList.add('flash');
    if (taps.length >= 2) {
      const avg = (taps[taps.length - 1] - taps[0]) / (taps.length - 1);
      setBpm(60000 / avg);
    }
  });

  /* =================== VUES & CONTRÔLES =================== */
  let deja = false;
  function setVue(v) {
    if (v === 'effets' && window.innerWidth >= 1000) v = 'batterie';
    ui.vue = v;
    document.body.className = document.body.className.replace(/\bvue-\S+/g, '').trim() + ' vue-' + v;
    if (pl.on) document.body.classList.add('joue');
    if (deja) document.body.classList.add('deja');
    $$('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.vue === v));
    if (v === 'pads') buildPads();
    resizeViz();
  }
  $('#tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setVue(b.dataset.vue); });

  // motifs
  const patsEl = $('#pats');
  LETTRES.forEach((L, i) => {
    const b = document.createElement('button'); b.textContent = L; b.style.setProperty('--c', PAT_COL[i]);
    b.title = 'Motif ' + L;
    b.onclick = () => selectPat(i);
    patsEl.appendChild(b);
  });
  function selectPat(i) {
    st.cur = i;
    if (pl.on) { if (st.song) ui.followSong = false; else pl.queued = (i === pl.pat ? null : i); }
    renderPatternChange(); updVizInfo(); scheduleSave();
  }
  $('#modeChanson').onclick = () => {
    st.song = !st.song;
    if (st.song && !st.chain.length) st.chain = [st.cur];
    if (pl.on) {
      if (st.song) { pl.ci = st.chain.length - 1; ui.followSong = true; }
      else { pl.queued = st.cur; }
    }
    renderTop(); scheduleSave();
    toast(st.song ? 'Mode chanson : les motifs s\'enchaînent' : 'Mode boucle : le motif affiché tourne en boucle');
  };
  $('#play').onclick = toggle;
  $('#undo').onclick = undo; $('#redo').onclick = redo;

  // kit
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
  $('#nuances').onclick = () => { ui.nuances = !ui.nuances; renderTop(); toast(ui.nuances ? 'Nuances : touche une case pour changer sa force' : 'Nuances désactivées'); };
  $('#pasSeg').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    const n = +b.dataset.n; if (n === st.steps) return;
    pushUndo();
    if (n === 32) st.pats.forEach(P => { // la mesure est doublée : la 2e moitié reprend la 1re
      P.d.forEach(r => { for (let s = 0; s < 16; s++) r[s + 16] = r[s]; });
      for (const k of ['m', 'mt', 'b', 'bt']) for (let s = 0; s < 16; s++) P[k][s + 16] = P[k][s];
    });
    st.steps = n; ui.page = 0;
    renderAll(); scheduleSave();
  };
  $('#effBat').onclick = () => { pushUndo(); curPat().d.forEach(r => r.fill(0)); renderDrum(); scheduleSave(); toast('Batterie effacée (Annuler ↶ pour revenir)'); };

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

  // pads : outils
  $('#banqueSeg').onclick = e => { const b = e.target.closest('button'); if (!b) return; ui.banque = b.dataset.b; buildPads(); };
  $('#cibleSeg').onclick = e => { const b = e.target.closest('button'); if (!b) return; ui.cible = b.dataset.c; buildPads(); };
  $('#rec').onclick = () => {
    ui.rec = !ui.rec; updRec();
    if (ui.rec) { pushUndo(); if (!pl.on) start(); toast('Enregistrement : joue sur les pads, c\'est ajouté au motif !'); }
  };

  /* =================== FEUILLE DE PISTE =================== */
  const sheet = $('#sheet');
  function closeSheet() { sheet.hidden = true; }
  $('#sheetFermer').onclick = closeSheet;
  sheet.addEventListener('pointerdown', e => { if (e.target === sheet) closeSheet(); });
  function openTrackSheet(i) {
    const tr = BF.TRACKS[i], m = st.mix[i];
    $('#sheetTitre').textContent = trackName(i, true);
    $('.sheet-box').style.setProperty('--c', tr.col);
    const c = $('#sheetCorps');
    c.innerHTML = `
      <div class="rangee"><button class="chip plein" data-a="ecoute">▶ Écouter</button><button class="chip m ${m.m ? 'on' : ''}" data-a="muet">Muet</button><button class="chip s ${m.s ? 'on' : ''}" data-a="solo">Solo</button></div>
      <label class="slider"><span>Volume</span><input type="range" min="0" max="1" step="0.01" value="${m.v}" data-a="vol"><b>${Math.round(m.v * 100)}%</b></label>
      <label class="slider"><span>Hauteur</span><input type="range" min="-12" max="12" step="1" value="${m.p}" data-a="pitch"><b>${m.p > 0 ? '+' : ''}${m.p}</b></label>
      <p class="petit">Remplir le motif ${LETTRES[st.cur]} :</p>
      <div class="rangee">
        <button class="chip" data-a="f4">Chaque temps</button><button class="chip" data-a="f2">Croches</button><button class="chip" data-a="f1">Doubles</button>
        <button class="chip" data-a="hasard">Au hasard</button><button class="chip" data-a="decal">Décaler →</button><button class="chip danger" data-a="vider">Vider</button>
      </div>`;
    let touched = false;
    const touch = () => { if (!touched) { pushUndo(); touched = true; } };
    c.onclick = e => {
      const a = e.target.dataset && e.target.dataset.a; if (!a) return;
      const row = curPat().d[i], n = st.steps;
      if (a === 'ecoute') return preview(i, 0.9);
      if (a === 'muet' || a === 'solo') { touch(); const k = a === 'muet' ? 'm' : 's'; m[k] = m[k] ? 0 : 1; e.target.classList.toggle('on', !!m[k]); applyMix(); renderDrum(); return; }
      touch();
      if (a === 'f4' || a === 'f2' || a === 'f1') { const k = +a[1]; for (let s = 0; s < n; s++) row[s] = s % k === 0 ? ((k === 4 ? s % 16 === 0 : s % 4 === 0) ? 3 : 2) : 0; }
      if (a === 'hasard') for (let s = 0; s < n; s++) row[s] = chance(s % 4 === 0 ? 0.5 : s % 2 === 0 ? 0.3 : 0.15) ? (chance(0.2) ? 1 : 2) : 0;
      if (a === 'decal') { const last = row[n - 1]; for (let s = n - 1; s > 0; s--) row[s] = row[s - 1]; row[0] = last; }
      if (a === 'vider') for (let s = 0; s < 32; s++) row[s] = 0;
      renderDrum(); scheduleSave();
    };
    c.oninput = e => {
      const a = e.target.dataset.a; touch();
      if (a === 'vol') { m.v = +e.target.value; e.target.nextElementSibling.textContent = Math.round(m.v * 100) + '%'; applyMix(); }
      if (a === 'pitch') { m.p = +e.target.value; e.target.nextElementSibling.textContent = (m.p > 0 ? '+' : '') + m.p; scheduleSave(); }
    };
    c.onchange = e => { if (e.target.dataset.a === 'pitch') preview(i, 0.8); };
    sheet.hidden = false;
  }

  /* =================== PROJET =================== */
  function renderProjet() {
    const dm = $('#demos'); dm.innerHTML = '';
    BF.DEMOS.forEach((d, i) => {
      const b = document.createElement('button'); b.className = 'demo';
      b.style.setProperty('--c', [ '#a855f7', '#22d3ee', '#fbbf24', '#a3e635', '#fb7185'][i % 5]);
      b.innerHTML = `<b></b><small></small><span></span>`;
      b.querySelector('b').textContent = d.nom; b.querySelector('small').textContent = BF.KITS[d.kit].nom + ' · ' + d.bpm + ' BPM'; b.querySelector('span').textContent = d.desc;
      b.onclick = () => loadDemo(i, true);
      dm.appendChild(b);
    });
    $('#nomProjet').value = st.nom;
    updChain(); renderListe();
  }
  function updChain() {
    const el = $('#chaine'); if (!el) return;
    el.innerHTML = '';
    if (!st.chain.length) { el.innerHTML = '<span class="petit">Vide : ajoute des motifs avec les boutons ci-dessous.</span>'; return; }
    st.chain.forEach((p, k) => {
      const b = document.createElement('button'); b.className = 'slot' + (pl.on && st.song && pl.ci_ui === k ? ' joue' : '');
      b.textContent = LETTRES[p]; b.style.setProperty('--c', PAT_COL[p]); b.title = 'Retirer';
      b.onclick = () => { pushUndo(); st.chain.splice(k, 1); updChain(); scheduleSave(); };
      el.appendChild(b);
    });
  }
  $$('.addp').forEach(b => b.onclick = () => { if (st.chain.length >= 64) return; pushUndo(); st.chain.push(+b.dataset.p); updChain(); scheduleSave(); });
  $('#chaineSuppr').onclick = () => { if (!st.chain.length) return; pushUndo(); st.chain.pop(); updChain(); scheduleSave(); };
  $$('.copyp').forEach(b => b.onclick = () => {
    const to = +b.dataset.p; if (to === st.cur) return;
    pushUndo(); st.pats[to] = JSON.parse(JSON.stringify(curPat())); updPatButtons(); scheduleSave();
    toast(`Motif ${LETTRES[st.cur]} copié vers ${LETTRES[to]}`);
  });
  $('#effMotif').onclick = () => { pushUndo(); st.pats[st.cur] = emptyPat(); renderPatternChange(); scheduleSave(); toast(`Motif ${LETTRES[st.cur]} vidé`); };

  function loadDemo(i, play) {
    pushUndo();
    const wasOn = pl.on; if (wasOn) stop();
    setState(fromDef(BF.DEMOS[i]));
    toast('Démo « ' + BF.DEMOS[i].nom + ' » chargée');
    if (play || wasOn) start();
  }

  // sauvegardes locales
  function lsGet(k, def) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch (e) { return def; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  let saveT = 0;
  function scheduleSave() { clearTimeout(saveT); saveT = setTimeout(() => lsSet(LS_ETAT, st), 400); }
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
        if (a === 'suppr') { if (!confirm('Supprimer « ' + p.nom + ' » ?')) return; list.splice(k, 1); lsSet(LS_PROJ, list); renderListe(); }
      };
      ul.appendChild(li);
    });
  }
  $('#nomProjet').oninput = e => { st.nom = e.target.value.slice(0, 40) || 'Mon beat'; updVizInfo(); scheduleSave(); };
  $('#sauver').onclick = () => {
    const list = lsGet(LS_PROJ, []), nom = st.nom.trim() || 'Mon beat';
    const k = list.findIndex(p => p.nom === nom);
    const entry = { nom, date: Date.now(), etat: JSON.parse(JSON.stringify(st)) };
    if (k >= 0) list[k] = entry; else list.unshift(entry);
    if (list.length > 30) list.length = 30;
    toast(lsSet(LS_PROJ, list) ? '💾 « ' + nom + ' » sauvegardé' : 'Impossible de sauvegarder (stockage plein ou bloqué)');
    renderListe();
  };
  $('#nouveau').onclick = () => {
    pushUndo(); const wasOn = pl.on; if (wasOn) stop();
    const ns = newState(st.kit); ns.chain = [0]; ns.pats[0].d[0][0] = 3; ns.pats[0].d[0][8] = 2; ns.pats[0].d[1][4] = 2; ns.pats[0].d[1][12] = 2;
    setState(ns); toast('Nouveau beat : à toi de jouer !');
  };

  /* =================== PARTAGE PAR LIEN =================== */
  function b64u(bytes) { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function unb64u(str) { const s = atob(str.replace(/-/g, '+').replace(/_/g, '/')); const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; }
  async function streamBytes(bytes, Stream) { const cs = new Stream('deflate-raw'); const w = cs.writable.getWriter(); w.write(bytes); w.close(); return new Uint8Array(await new Response(cs.readable).arrayBuffer()); }
  function pack(s) {
    const o = Object.assign({}, s);
    o.pats = s.pats.map(P => ({ d: P.d.map(r => r.join('')), m: P.m.map(x => x.toString(36)).join('.'), mt: P.mt.map(x => x.toString(36)).join('.'), b: P.b.map(x => x.toString(36)).join('.'), bt: P.bt.map(x => x.toString(36)).join('.') }));
    o.mix = s.mix.map(m => [m.v, m.m, m.s, m.p]);
    return o;
  }
  function unpack(o) {
    if (!o || typeof o !== 'object') return null;
    if (Array.isArray(o.pats)) o.pats = o.pats.map(P => P && ({
      d: Array.isArray(P.d) ? P.d.map(r => String(r).split('').map(Number)) : [],
      m: String(P.m || '').split('.').map(x => parseInt(x, 36) || 0), mt: String(P.mt || '').split('.').map(x => parseInt(x, 36) || 0),
      b: String(P.b || '').split('.').map(x => parseInt(x, 36) || 0), bt: String(P.bt || '').split('.').map(x => parseInt(x, 36) || 0)
    }));
    if (Array.isArray(o.mix)) o.mix = o.mix.map(m => Array.isArray(m) ? { v: m[0], m: m[1], s: m[2], p: m[3] } : m);
    return sanitize(o);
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
  BF._share = { encodeShare, decodeShare };
  $('#partager').onclick = async () => {
    const code = await encodeShare(st);
    const url = location.href.split('#')[0] + '#b=' + code;
    const inp = $('#lienPartage'); inp.hidden = false; inp.value = url; inp.select();
    let ok = false;
    try { await navigator.clipboard.writeText(url); ok = true; } catch (e) { try { ok = document.execCommand('copy'); } catch (e2) { } }
    toast(ok ? '🔗 Lien copié ! Colle-le à tes potes.' : 'Lien prêt : copie-le dans la case.');
    if (navigator.share && /Android|iPhone|iPad/i.test(navigator.userAgent)) { try { await navigator.share({ title: 'BeatForge · ' + st.nom, url }); } catch (e) { } }
  };

  /* =================== EXPORT WAV =================== */
  $('#exporter').onclick = async () => {
    const btn = $('#exporter'), prog = $('#progExport');
    if (btn.disabled) return;
    btn.disabled = true; prog.hidden = false; btn.textContent = 'Rendu en cours…';
    try {
      const snap = JSON.parse(JSON.stringify(st));
      const { buf, dur } = await BF.renderSong(snap, {});
      const wav = BF.encodeWav(buf);
      const blob = new Blob([wav], { type: 'audio/wav' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = (st.nom || 'beat').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() + '-beatforge.wav';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 20000);
      toast(`🎧 WAV exporté : ${Math.round(dur)} s, ${(blob.size / 1048576).toFixed(1)} Mo`);
    } catch (e) { console.error(e); toast('Export impossible sur ce navigateur 😢'); }
    btn.disabled = false; prog.hidden = true; btn.textContent = 'Exporter en WAV';
  };

  /* =================== INSPIRE-MOI =================== */
  function pickN(arr, n) { const a = arr.slice(), out = []; while (out.length < n && a.length) out.push(a.splice(Math.floor(Math.random() * a.length), 1)[0]); return out; }
  function genDrums(kid) {
    const F = {}; BF.TRACKS.forEach(t => F[t.id] = new Array(16).fill(0));
    const K = F.kick, S = F.snare, C = F.clap, H = F.ch, O = F.oh, P = F.perc, R = F.rim, TL = F.tomL, TH = F.tomH;
    if (kid === 'house') {
      [0, 4, 8, 12].forEach(s => K[s] = s % 8 ? 2 : 3); C[4] = C[12] = 2; if (chance(0.4)) S[4] = S[12] = 1;
      for (let s = 0; s < 16; s++) { if (s % 4 === 2) O[s] = 2; else if (chance(0.7)) H[s] = s % 2 ? 1 : 2; }
      pickN([3, 6, 7, 10, 11, 14, 15], 2 + (chance(0.5) ? 1 : 0)).forEach(s => P[s] = 2);
      if (chance(0.35)) K[15] = 1;
      if (chance(0.5)) pickN([7, 15, 11], 1).forEach(s => R[s] = 2);
    } else if (kid === 'trap') {
      K[0] = 3; pickN([3, 6, 7, 10, 11, 13, 14], 2 + (chance(0.5) ? 1 : 0)).forEach(s => K[s] = 2);
      S[8] = 3; C[8] = 2;
      for (let s = 0; s < 16; s++) { if (s % 2 === 0) H[s] = s % 4 === 0 ? 3 : 2; else if (chance(0.3)) H[s] = 2; }
      if (chance(0.5)) { const s = rnd([6, 14]); O[s] = 2; H[s] = 0; }
      if (chance(0.5)) P[rnd([11, 15, 3])] = 1;
      if (chance(0.4)) S[rnd([14, 15])] = 1;
    } else if (kid === 'lofi') {
      K[0] = 3; pickN([7, 10, 11, 13], 1 + (chance(0.5) ? 1 : 0)).forEach(s => K[s] = 2);
      S[4] = S[12] = 2; if (chance(0.6)) S[rnd([7, 15, 9])] = 1;
      for (let s = 0; s < 16; s += 2) H[s] = s % 4 === 0 ? 2 : 1;
      if (chance(0.5)) R[rnd([10, 6, 14])] = 1;
      if (chance(0.7)) [2, 6, 10, 14].forEach(s => P[s] = 1);
    } else if (kid === 'bit8') {
      K[0] = 3; K[8] = 2; pickN([6, 10, 14], Math.floor(Math.random() * 3)).forEach(s => K[s] = 2);
      S[4] = S[12] = 2; if (chance(0.5)) S[15] = 2;
      for (let s = 0; s < 16; s++) if (s % 2 === 0 || chance(0.35)) H[s] = 2;
      if (chance(0.6)) P[rnd([10, 14, 2])] = 1;
    } else { // viking
      K[0] = 3; K[8] = 3; pickN([3, 6, 11, 14], 1 + Math.floor(Math.random() * 3)).forEach(s => K[s] = 2);
      S[4] = S[12] = 3; if (chance(0.6)) C[4] = C[12] = 2;
      if (chance(0.6)) [2, 10].forEach(s => TL[s] = 2);
      if (chance(0.5)) [13, 14, 15].forEach(s => TH[s] = 2);
      P[0] = 2; if (chance(0.5)) for (let s = 2; s < 16; s += 4) H[s] = 2;
    }
    return F;
  }
  function inspire() {
    const kid = st.kit, kit = BF.KITS[kid];
    const scale = rnd(kit.gammes), major = scale === 'majeur';
    const progs = major ? [[0, 4, 5, 3], [0, 5, 3, 4], [1, 4, 0, 5], [0, 3, 4, 3], [3, 4, 0, 5], [5, 3, 0, 4]]
      : [[0, 5, 2, 6], [0, 5, 3, 4], [0, 3, 5, 4], [0, 6, 5, 6], [0, 2, 5, 6], [0, 3, 6, 2]];
    const prog = rnd(progs);
    const ns = newState(kid);
    ns.nom = rnd(['Pluie', 'Rêve', 'Danse', 'Orage', 'Ombre', 'Écho', 'Vague', 'Course', 'Nuit', 'Éclat']) + ' de ' + rnd(['néon', 'pixel', 'minuit', 'glace', 'feu', 'cristal', 'velours', 'tonnerre', 'lune', 'chrome']);
    ns.bpm = kit.bpm + rnd([-6, -3, 0, 0, 2, 4]); ns.key = Math.floor(Math.random() * 12); ns.scale = scale; ns.swing = kit.swing;
    ns.mix = JSON.parse(JSON.stringify(st.mix)); ns.vol = st.vol; ns.steps = 16;
    ns.chain = [0, 1, 2, 1, 2, 3, 1, 2]; ns.song = true; ns.cur = 0;
    const F = genDrums(kid);
    // variantes A (intro), B (plein), C (variation), D (pause/roulement)
    const mk = () => BF.TRACKS.map(t => F[t.id].slice());
    const A = mk(), B = mk(), C = mk(), D = mk();
    A[1].fill(0); A[2].fill(0); A[8].fill(0); if (kid !== 'house') A[0] = A[0].map((v, s) => (s === 0 || s === 8) && v ? v : 0);
    for (let s = 1; s < 16; s += 2) if (chance(0.25)) C[3][s] = C[3][s] || 1;
    if (chance(0.6)) { const s = rnd([2, 6, 10, 14]); C[4][s] = 2; C[3][s] = 0; }
    C[0][15] = C[0][15] || (chance(0.4) ? 1 : 0);
    D[0] = D[0].map((v, s) => s === 0 ? v : 0); D[2].fill(0);
    D[3] = D[3].map((v, s) => s % 4 === 0 ? v : 0);
    if (chance(0.5)) { D[1] = new Array(16).fill(0); [8, 10, 12, 13, 14, 15].forEach((s, k) => D[1][s] = k < 2 ? 1 : k < 4 ? 2 : 3); }
    else { D[5] = new Array(16).fill(0); D[6] = new Array(16).fill(0); [12, 13].forEach(s => D[6][s] = 2); [14, 15].forEach(s => D[5][s] = 3); }
    [A, B, C, D].forEach((dd, pi) => dd.forEach((row, t) => { for (let s = 0; s < 16; s++) { ns.pats[pi].d[t][s] = row[s]; ns.pats[pi].d[t][s + 16] = row[s]; } }));

    // mélodie
    const len = BF.SCALES[scale].n.length, rowsM = len * 2 + 1, rowsB = len + 5;
    const synth = kit.synth;
    const rythmes = [[0, 2, 3, 6], [0, 3, 6], [0, 2, 4, 6], [0, 1, 3, 4, 6], [0, 3, 4, 6, 7], [0, 2, 3, 5, 6], [0, 3, 5]];
    const r1 = rnd(rythmes), r2 = rnd(rythmes);
    let prev = len + 2;
    const tones = c => [c, c + 2, c + 4, c + len, c + len + 2, c + len + 4].filter(x => x >= 4 && x < rowsM);
    const melodie = (chords, ry) => {
      const out = [];
      chords.forEach((c, h) => {
        const T = tones(c);
        ry.forEach((s, k) => {
          const cand = T.filter(x => Math.abs(x - prev) <= 4 && x !== prev);
          const n = cand.length ? rnd(cand) : rnd(T);
          prev = n;
          const next = k + 1 < ry.length ? ry[k + 1] : 8;
          const L = (synth === 'lead' || synth === 'cor') ? Math.min(next - s, 3) : 1;
          out.push([h * 8 + s, n, L]);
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
        if (kid === 'trap') {
          const hits = []; for (let s = 0; s < 8; s++) if (kicks[h * 8 + s]) hits.push(s);
          if (!hits.length || hits[0] !== 0) hits.unshift(0);
          hits.forEach((s, k) => o.push([h * 8 + s, root, Math.min((hits[k + 1] || 8) - s, 6)]));
        } else if (kid === 'house') { [2, 3, 6].forEach(s => o.push([h * 8 + s, s === 3 && chance(0.6) ? oct : root, 1])); if (chance(0.5)) o.push([h * 8 + 7, fifth, 1]); }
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
      if (pi !== 0 || kid === 'house' || kid === 'bit8') writeNotes(ns, P, 'b', pi === 3 ? bassLine(ch, pi).filter(([s]) => s < 8) : bassLine(ch, pi));
      for (const k of ['m', 'mt', 'b', 'bt']) for (let s = 0; s < 16; s++) P[k][s + 16] = P[k][s];
    });
    return ns;
  }
  $('#inspire').onclick = () => {
    ensureAudio();
    pushUndo();
    const wasOn = pl.on; if (wasOn) stop();
    setState(inspire());
    const b = $('#inspire'); b.classList.remove('spin'); void b.offsetWidth; b.classList.add('spin');
    toast(`🎲 « ${st.nom} » · ${BF.NOTES[st.key]} ${BF.SCALES[st.scale].nom.toLowerCase()} · ${st.bpm} BPM`);
    start();
  };

  /* =================== CLAVIER =================== */
  document.addEventListener('keydown', e => {
    const tag = (e.target.tagName || '').toLowerCase();
    if (e.key === 'Escape') { closeSheet(); return; }
    if (tag === 'input' || tag === 'select' || tag === 'textarea') return;
    if (!$('#accueil').hidden && (e.key === 'Enter' || e.code === 'Space')) { e.preventDefault(); $('#commencer').click(); return; }
    if ((e.ctrlKey || e.metaKey) && !e.altKey) {
      const k = e.key.toLowerCase();
      if (k === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
      else if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); redo(); }
      return;
    }
    if (e.altKey) return;
    if (e.code === 'Space') { e.preventDefault(); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); toggle(); return; }
    if (e.repeat) return;
    const d = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code);
    if (d >= 0) { selectPat(d); return; }
    const pi = PAD_CODES.indexOf(e.code);
    if (pi >= 0) { e.preventDefault(); if (!padEls.length) buildPads(); hitPad(pi); }
  });

  /* =================== VISUALISEUR =================== */
  const viz = $('#viz'), vg = viz.getContext('2d');
  let VW = 0, VH = 0, pulse = 0, freq = null, wave = null, bars = [];
  const fakeViz = params.has('step') || params.has('fakeviz');
  function resizeViz() {
    const r = viz.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    VW = Math.max(1, Math.round(r.width * dpr)); VH = Math.max(1, Math.round(r.height * dpr));
    if (viz.width !== VW || viz.height !== VH) { viz.width = VW; viz.height = VH; }
  }
  function drawViz(now) {
    const W = VW, H = VH; if (!W) return;
    vg.clearRect(0, 0, W, H);
    const N = W < 900 ? 48 : 80;
    if (bars.length !== N) bars = new Array(N).fill(0);
    const live = E && ctx && ctx.state === 'running';
    if (live) {
      const an = E.analyser;
      if (!freq) { freq = new Uint8Array(an.frequencyBinCount); wave = new Uint8Array(an.fftSize); }
      an.getByteFrequencyData(freq); an.getByteTimeDomainData(wave);
    }
    const t = now / 1000, sr = ctx ? ctx.sampleRate : 48000, bins = 1024;
    const lo = 35 / (sr / 2) * bins, hi = 15000 / (sr / 2) * bins;
    for (let i = 0; i < N; i++) {
      let v;
      if (live) {
        const a = Math.floor(lo * Math.pow(hi / lo, i / N)), b = Math.max(a + 1, Math.floor(lo * Math.pow(hi / lo, (i + 1) / N)));
        let m = 0; for (let k = a; k < b && k < bins; k++) if (freq[k] > m) m = freq[k];
        v = Math.pow(m / 255, 1.6) * (1 + i / N * 0.6);
      } else if (fakeViz) {
        const x = i / N; v = 0.82 * Math.exp(-x * 1.6) * (0.75 + 0.25 * Math.sin(i * 1.7) * Math.cos(i * 0.6)) + 0.12;
      } else {
        v = 0.05 + 0.04 * (1 + Math.sin(t * 1.6 + i * 0.35)) + 0.03 * (1 + Math.sin(t * 2.3 - i * 0.21));
      }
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
    // forme d'onde
    vg.lineWidth = Math.max(1.5, H / 60); vg.strokeStyle = 'rgba(244,240,255,.85)';
    vg.shadowColor = '#f472b6'; vg.shadowBlur = 12;
    vg.beginPath();
    const M = 160;
    for (let i = 0; i <= M; i++) {
      let y;
      if (live) y = (wave[Math.floor(i / M * (wave.length - 1))] - 128) / 128;
      else y = (fakeViz ? 0.35 : 0.08) * Math.sin(i / M * Math.PI * 6 + t * 3) * Math.sin(i / M * Math.PI);
      const px = i / M * W, py = mid - H * 0.18 + y * H * 0.32;
      i ? vg.lineTo(px, py) : vg.moveTo(px, py);
    }
    vg.stroke(); vg.shadowBlur = 0;
    // pulsation au kick
    if (pulse > 0.01) { document.documentElement.style.setProperty('--pulse', pulse.toFixed(3)); pulse *= 0.88; }
    else if (pulse) { pulse = 0; document.documentElement.style.setProperty('--pulse', 0); }
  }
  function roundRect(x, y, w, h, r) {
    if (h < 1) return;
    r = Math.min(r, h / 2, w / 2);
    vg.beginPath(); vg.moveTo(x, y + h); vg.lineTo(x, y + r); vg.quadraticCurveTo(x, y, x + r, y); vg.lineTo(x + w - r, y); vg.quadraticCurveTo(x + w, y, x + w, y + r); vg.lineTo(x + w, y + h); vg.closePath(); vg.fill();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    if (ctx && pl.on) {
      const t = ctx.currentTime - (ctx.outputLatency || 0);
      while (pl.q.length && pl.q[0].t <= t) { const ev = pl.q.shift(); pl.past.push(ev); if (pl.past.length > 8) pl.past.shift(); showStep(ev); }
    }
    drawViz(now);
  }

  /* =================== DIVERS =================== */
  let toastT = 0;
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2400); }
  function buzz() { try { navigator.vibrate && navigator.vibrate(12); } catch (e) { } }
  window.addEventListener('error', e => { console.log('BFSELF ERREUR ' + e.message + ' @' + e.lineno); if (TEST || params.has('debug')) { const d = document.createElement('div'); d.className = 'err'; d.textContent = 'ERREUR JS : ' + e.message + ' @' + (e.lineno || '?'); document.body.appendChild(d); } });

  let rzT = 0;
  window.addEventListener('resize', () => {
    clearTimeout(rzT);
    rzT = setTimeout(() => { const c = computeCols(); resizeViz(); if (c !== ui.cols) { ui.cols = c; ui.page = Math.floor((ui.page * ui.cols) / c) || 0; ui.page = clamp(ui.page, 0, st.steps / c - 1); rebuildGrids(); } if (ui.vue === 'effets' && window.innerWidth >= 1000) setVue('batterie'); }, 120);
  });

  // accueil
  (() => {
    const bars = $('.acc-bars');
    for (let i = 0; i < 28; i++) { const s = document.createElement('span'); s.style.animationDelay = (-Math.random() * 1.6).toFixed(2) + 's'; s.style.animationDuration = (0.9 + Math.random() * 0.9).toFixed(2) + 's'; bars.appendChild(s); }
  })();
  let partage = false;
  $('#commencer').onclick = () => {
    ensureAudio();
    if (partage) start();
    const a = $('#accueil'); a.classList.add('sortie');
    setTimeout(() => { a.hidden = true; }, 450);
    resizeViz();
  };
  document.addEventListener('pointerdown', () => { if (ctx && ctx.state === 'suspended') ctx.resume(); }, true);

  /* =================== TESTS (?test=1) =================== */
  async function runTests() {
    const out = [], log = s => { console.log("BFTEST " + s); out.push(s); pre.textContent = out.join('\n'); };
    const pre = document.createElement('pre'); pre.id = 'testOut'; pre.className = 'test-out'; document.body.appendChild(pre);
    const f = x => x.toFixed(3);
    try {
      // voix seules, pour chaque kit
      for (const kid of BF.KIT_ORDER) {
        const parts = [];
        for (let i = 0; i < 10; i++) {
          const s = newState(kid); s.pats[0].d[i][0] = 2; s.fx.rev = 0; s.fx.del = 0;
          const { buf } = await BF.renderSong(s, { order: [0], tail: 0.5 });
          const r = BF.stats(buf); parts.push(BF.TRACKS[i].id + ' ' + f(r.peak));
        }
        log('[' + kid + '] ' + parts.join(' | '));
      }
      const sp = [];
      for (const k of BF.SYNTH_ORDER) { const s = newState('trap'); s.synth = k; s.fx.rev = 0; s.fx.del = 0; s.pats[0].m[0] = 0b10000000; s.pats[0].m[1] = 0b10000000; s.pats[0].mt[1] = 0b10000000; const { buf } = await BF.renderSong(s, { order: [0], tail: 0.5 }); sp.push(k + ' ' + f(BF.stats(buf).peak)); }
      log('[synthés] ' + sp.join(' | '));
      const bp = [];
      for (const k of BF.BASS_ORDER) { const s = newState('trap'); s.bass = k; s.fx.rev = 0; s.fx.del = 0; s.pats[0].b[0] = 1; s.pats[0].b[1] = 1; s.pats[0].bt[1] = 1; const { buf } = await BF.renderSong(s, { order: [0], tail: 0.5 }); bp.push(k + ' ' + f(BF.stats(buf).peak)); }
      log('[basses] ' + bp.join(' | '));
      // démos complètes
      for (const d of BF.DEMOS) {
        const t0 = performance.now();
        const { buf, dur } = await BF.renderSong(fromDef(d), {});
        const r = BF.stats(buf);
        log(`[démo] ${d.nom}: ${dur.toFixed(1)}s peak ${f(r.peak)} rms ${f(r.rms)} (${Math.round(performance.now() - t0)} ms)`);
      }
      // inspire
      for (const kid of BF.KIT_ORDER) { st = newState(kid); const ns = inspire(); const { buf } = await BF.renderSong(ns, {}); const r = BF.stats(buf); log(`[inspire ${kid}] ${ns.nom} peak ${f(r.peak)} rms ${f(r.rms)}`); }
      // WAV
      const { buf } = await BF.renderSong(fromDef(BF.DEMOS[0]), { order: [1] });
      const wav = new DataView(BF.encodeWav(buf));
      const tag = String.fromCharCode(wav.getUint8(0), wav.getUint8(1), wav.getUint8(2), wav.getUint8(3)) + '/' + String.fromCharCode(wav.getUint8(8), wav.getUint8(9), wav.getUint8(10), wav.getUint8(11));
      let nz = 0, pk = 0; const n = (wav.byteLength - 44) / 2;
      for (let i = 0; i < n; i++) { const v = Math.abs(wav.getInt16(44 + i * 2, true)); if (v > 30) nz++; if (v > pk) pk = v; }
      log(`[wav] ${tag} ${wav.byteLength} octets, sr ${wav.getUint32(24, true)}, canaux ${wav.getUint16(22, true)}, non-silence ${(nz / n * 100).toFixed(1)}%, crête ${pk}`);
      // partage
      const s0 = fromDef(BF.DEMOS[2]); const code = await encodeShare(s0); const back = await decodeShare(code);
      log(`[partage] ${code.length} caractères, identique : ${JSON.stringify(back) === JSON.stringify(sanitize(s0))}`);
      log('TEST TERMINÉ');
      document.title = 'TEST OK';
    } catch (e) { log('ÉCHEC : ' + e.message + '\n' + e.stack); document.title = 'TEST ÉCHEC'; }
  }

  /* =================== AUTO-TEST DE L'INTERFACE (?selftest=1) =================== */
  async function selfTest() {
    const L = m => console.log('BFSELF ' + m);
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const ptr = (el, type, x, y) => { const r = el.getBoundingClientRect(); el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'mouse', clientX: x != null ? x : r.left + r.width / 2, clientY: y != null ? y : r.top + r.height / 2, button: 0, buttons: 1 })); };
    const center = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
    const ok = (c, m) => L((c ? 'OK   ' : 'FAIL ') + m);
    try {
      setVue('batterie'); st.cur = 0; renderPatternChange();
      const P = () => curPat();
      P().d[1].fill(0); P().d[2].fill(0); renderDrum();
      let c = gridD.querySelector('.cell[data-t="1"][data-s="1"]');
      ptr(c, 'pointerdown'); ptr(c, 'pointerup');
      ok(P().d[1][1] === 2, 'tap pose une note');
      ptr(c, 'pointerdown'); ptr(c, 'pointerup');
      ok(P().d[1][1] === 0, 're-tap enleve la note');
      ptr(c, 'pointerdown'); await wait(450); ptr(c, 'pointerup');
      ok(P().d[1][1] === 3, 'appui long = accent (' + P().d[1][1] + ')');
      const a0 = gridD.querySelector('.cell[data-t="2"][data-s="0"]'), a3 = gridD.querySelector('.cell[data-t="2"][data-s="3"]');
      ptr(a0, 'pointerdown'); const [x, y] = center(a3); ptr(gridD, 'pointermove', x, y); ptr(a3, 'pointerup', x, y);
      ok(P().d[2].slice(0, 4).every(v => v === 2), 'glisser peint 4 cases : ' + P().d[2].slice(0, 4).join(''));
      undo(); ok(P().d[2][0] === 0, 'annuler');
      redo(); ok(P().d[2][0] === 2, 'retablir');
      setVue('melodie'); ui.inst = 'm'; buildRoll(); P().m.fill(0); P().mt.fill(0); renderRoll();
      roll.querySelector('.cell[data-r="3"][data-s="0"]').scrollIntoView({ block: 'center' });
      const r0 = roll.querySelector('.cell[data-r="3"][data-s="0"]'), r3 = roll.querySelector('.cell[data-r="3"][data-s="3"]');
      ptr(r0, 'pointerdown'); const [x2, y2] = center(r3); ptr(roll, 'pointermove', x2, y2); ptr(r3, 'pointerup', x2, y2);
      ok([0, 1, 2, 3].every(s => (P().m[s] >> 3) & 1) && !((P().mt[0] >> 3) & 1) && [1, 2, 3].every(s => (P().mt[s] >> 3) & 1), 'note tenue sur 4 pas');
      const r5 = roll.querySelector('.cell[data-r="3"][data-s="4"]'); ptr(r5, 'pointerdown'); ptr(r5, 'pointerup');
      ok(((P().m[4] >> 3) & 1) && !((P().mt[4] >> 3) & 1), 'note voisine separee');
      ui.outil = 'accord'; const rc = roll.querySelector('.cell[data-r="0"][data-s="6"]'); ptr(rc, 'pointerdown'); ptr(rc, 'pointerup'); ui.outil = 'note';
      ok(P().m[6] === 21, 'outil accord = 3 notes (' + P().m[6].toString(2) + ')');
      ui.inst = 'b'; buildRoll(); const b1 = roll.querySelector('.cell[data-r="2"][data-s="0"]'), b2 = roll.querySelector('.cell[data-r="4"][data-s="0"]');
      ptr(b1, 'pointerdown'); ptr(b1, 'pointerup'); ptr(b2, 'pointerdown'); ptr(b2, 'pointerup');
      ok(P().b[0] === 16, 'basse monophonique (' + P().b[0] + ')');
      ui.inst = 'm';
      setVue('pads'); hitPad(8); hitPad(1); ok(!!ctx, 'pads, audio cree (' + (ctx && ctx.state) + ')');
      setVue('batterie'); const lb = gridD.querySelector('.lbl[data-t="0"]'); ptr(lb, 'pointerdown');
      ok(!sheet.hidden, 'feuille de piste ouverte');
      const vol = $('#sheetCorps input[data-a="vol"]'); vol.value = 0.5; vol.dispatchEvent(new Event('input', { bubbles: true }));
      ok(st.mix[0].v === 0.5, 'volume de piste');
      $('#sheetCorps [data-a="f4"]').click(); ok(P().d[0][4] === 2 && P().d[0][0] === 3 && P().d[0][1] === 0, 'remplir chaque temps');
      closeSheet();
      const k = $('#kit'); k.value = 'viking'; k.dispatchEvent(new Event('change')); ok(st.kit === 'viking' && st.bpm === 90, 'changement de style');
      $('#pasSeg button[data-n="32"]').click(); ok(st.steps === 32 && P().d[0][20] === P().d[0][4] && P().d[2][17] === 2, '32 pas');
      $('#pasSeg button[data-n="16"]').click();
      const kn = $('#knobs .knob'); ptr(kn, 'pointerdown', 100, 300); kn.dispatchEvent(new PointerEvent('pointermove', { pointerId: 7, clientX: 100, clientY: 220, bubbles: true })); ptr(kn, 'pointerup', 100, 220);
      ok(st.fx.rev > 0.8, 'potard reverb (' + st.fx.rev.toFixed(2) + ')');
      $('#inspire').click(); ok(pl.on && st.song, 'Inspire-moi lance la lecture : ' + st.nom);
      await wait(1500);
      ok(pl.past.length > 0, 'la tete de lecture avance (pas ' + pl.curStep + ', ctx ' + ctx.state + ')');
      ok(document.querySelectorAll('.cell.ph').length > 0 || ui.cols < 16, 'colonne de lecture affichee');
      selectPat(2); ok(st.cur === 2, 'changement de motif pendant la lecture');
      $('#modeChanson').click(); ok(!st.song && pl.queued === 2, 'mode boucle met le motif en attente');
      stop(); ok(!pl.on, 'stop');
      const code = await encodeShare(st), back = await decodeShare(code);
      ok(JSON.stringify(back) === JSON.stringify(sanitize(st)), 'lien de partage (' + code.length + ' car.)');
      L('CODE ' + await encodeShare(fromDef(BF.DEMOS[4])));
      $('#nomProjet').value = 'Test auto'; $('#nomProjet').dispatchEvent(new Event('input')); $('#sauver').click();
      ok(lsGet(LS_PROJ, []).some(p => p.nom === 'Test auto'), 'sauvegarde locale');
      const l = lsGet(LS_PROJ, []).filter(p => p.nom !== 'Test auto'); lsSet(LS_PROJ, l);
      for (let i = 0; i < BF.DEMOS.length; i++) loadDemo(i, false);
      ok(st.nom === BF.DEMOS[BF.DEMOS.length - 1].nom, 'chargement des demos');
      L('FIN');
    } catch (e) { L('EXCEPTION ' + e.message + ' ' + e.stack); }
  }

  /* =================== DÉMARRAGE =================== */
  async function init() {
    let loaded = false;
    const h = location.hash;
    if (h.startsWith('#b=')) {
      try { st = await decodeShare(h.slice(3)); loaded = partage = true; $('#acc-partage').hidden = false; $('#commencer').textContent = 'Écouter le beat'; history.replaceState(null, '', location.pathname + location.search); }
      catch (e) { console.warn('lien invalide', e); }
    }
    if (!loaded && params.has('demo')) { st = fromDef(BF.DEMOS[clamp(+params.get('demo') || 0, 0, BF.DEMOS.length - 1)]); loaded = true; }
    if (!loaded) { const saved = lsGet(LS_ETAT, null); if (saved) { st = sanitize(saved); loaded = true; } }
    if (!loaded) st = fromDef(BF.DEMOS[0]);
    if (params.has('inspire')) { if (params.get('kit') && BF.KITS[params.get('kit')]) st.kit = params.get('kit'); st = inspire(); }
    if (params.has('pas32')) { st.steps = 32; }
    if (params.has('pat')) st.cur = clamp(+params.get('pat') || 0, 0, 3);
    if (params.has('inst')) ui.inst = params.get('inst') === 'b' ? 'b' : 'm';
    if (params.has('banque')) ui.banque = params.get('banque') === 'notes' ? 'notes' : 'bat';
    if (params.has('demo') || params.has('vue') || TEST || params.has('direct')) $('#accueil').hidden = true;
    renderAll();
    setVue(params.get('vue') || 'batterie');
    if (params.has('fx')) { st.fx.fx = +params.get('fx'); placePuck(); }
    resizeViz();
    requestAnimationFrame(frame);
    if (params.has('step')) { // simulation visuelle de la lecture (captures d'écran)
      const s = clamp(+params.get('step') || 0, 0, st.steps - 1);
      document.body.classList.add('joue'); pl.curPat = st.cur; updPatButtons();
      const c = s - ui.page * ui.cols;
      (drumCols[c] || []).forEach(el => el.classList.add('ph')); (rollCols[c] || []).forEach(el => el.classList.add('ph'));
      if (ui.vue === 'pads') for (let i = 0; i < 10; i++) if (curPat().d[i][s]) flashPad('t' + i);
    }
    if (TEST) runTests();
    if (params.has('selftest')) setTimeout(selfTest, 300);
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => { });
  }
  init();
})();
