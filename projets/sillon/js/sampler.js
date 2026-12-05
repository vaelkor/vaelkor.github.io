/* Sillon — mode Découpe / Pads : découpe auto (transitoires, grille, égales), 16 pads jouables, séquenceur, enregistrement */
(function () {
  'use strict';
  const SL = window.SL, h = SL.h;
  const SP = SL.Sampler = { slices: [], src: null, seq: [], steps: 16, swing: 0, sel: 0, mode: 'trans', sens: 0.5, playing: false, recQ: false, perf: null, bars: 4 };
  const CODES = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyZ', 'KeyX', 'KeyC', 'KeyV'];
  let LABELS = ['1', '2', '3', '4', 'A', 'Z', 'E', 'R', 'Q', 'S', 'D', 'F', 'W', 'X', 'C', 'V'];
  const PADCOL = ['#a78bfa', '#c084fc', '#e879f9', '#f472b6', '#fb7185', '#f97316', '#fbbf24', '#facc15', '#a3e635', '#4ade80', '#5eead4', '#22d3ee', '#60a5fa', '#818cf8', '#a78bfa', '#f0abfc'];
  let pick, wave, padsEl, grid, edit, bus, revCache = new Map(), voices = new Map();

  SP.init = function () {
    const root = SL.$('#v-decoupe');
    pick = SL.Outils.picker(() => { if (pick.source() && pick.source().id !== SP.src) SP.slice(); });
    SP.seq = Array.from({ length: 16 }, () => new Array(32).fill(0));
    wave = h('canvas', { class: 'sp-wave' });
    padsEl = h('div', { class: 'pads' });
    edit = h('div', { class: 'pad-edit' });
    grid = h('div', { class: 'seq' });
    const modeSeg = h('div', { class: 'seg' }, [['trans', 'Transitoires'], ['grille', 'Grille (temps)'], ['egal', '16 égales']].map(([v, t]) => h('button', { 'data-v': v, class: SP.mode === v ? 'on' : '', onclick: e => { SP.mode = v; modeSeg.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === e.currentTarget)); SP.slice(); } }, t)));
    const seqPlay = h('button', { class: 'btn plein', id: 'seqPlay', onclick: () => SP.togglePlay() }, '▶ Séquence');
    const recQ = h('button', { class: 'btn rec', id: 'seqRec', title: 'Les pads joués pendant la séquence s\'écrivent dans la grille', onclick: () => { SP.recQ = !SP.recQ; recQ.classList.toggle('on', SP.recQ); if (SP.recQ && !SP.playing) SP.togglePlay(); } }, h('i'), 'Rec grille');
    const perf = h('button', { class: 'btn rec', id: 'perfRec', title: 'Enregistre ton jeu libre puis le pose dans le studio', onclick: () => SP.togglePerf() }, h('i'), 'Perf → studio');
    root.append(
      h('div', { class: 'vue-h' }, h('h2', null, 'Découpe & pads'), h('p', null, 'Découpe un morceau en 16 morceaux (sur les attaques ou la grille de tempo), joue-les au clavier ou au doigt, programme une séquence et envoie-la dans le studio.')),
      h('div', { class: 'panel' }, pick.el, h('div', { class: 'rangee' }, modeSeg, SL.slider({ nom: 'Sensibilité', min: 0, max: 1, val: SP.sens, def: 0.5, fmt: v => Math.round(v * 100) + ' %', onCommit: v => { SP.sens = v; if (SP.mode === 'trans') SP.slice(); } }), h('button', { class: 'btn', onclick: () => SP.slice() }, '✂ Redécouper'))),
      h('div', { class: 'panel sp-wave-w' }, wave, h('small', { class: 'aide' }, 'Glisse les repères pour ajuster les découpes · clique une zone pour l\'écouter')),
      h('div', { class: 'sp-grid' }, h('div', { class: 'panel' }, padsEl), h('div', { class: 'panel' }, edit)),
      h('div', { class: 'panel' },
        h('div', { class: 'panel-h' }, h('h3', null, 'Séquenceur'), h('small', null, 'au tempo du projet')),
        h('div', { class: 'rangee' }, seqPlay, recQ,
          h('label', { class: 'sel' }, h('span', null, 'Pas'), SL.select([['16', '16 (1 mesure)'], ['32', '32 (2 mesures)']], '16', v => { SP.steps = +v; renderSeq(); })),
          SL.slider({ nom: 'Swing', min: 0, max: 0.6, val: 0, def: 0, fmt: v => Math.round(v * 100) + ' %', onInput: v => { SP.swing = v; } }),
          h('button', { class: 'btn', onclick: () => SP.random() }, '🎲 Aléatoire'),
          h('button', { class: 'btn danger', onclick: () => { SP.seq.forEach(r => r.fill(0)); renderSeq(); } }, 'Effacer')),
        grid,
        h('div', { class: 'rangee' },
          h('label', { class: 'sel' }, h('span', null, 'Durée'), SL.select([['1', '1 mesure'], ['2', '2 mesures'], ['4', '4 mesures'], ['8', '8 mesures']], String(SP.bars), v => { SP.bars = +v; })),
          h('button', { class: 'btn plein', onclick: () => SP.toStudio() }, '⤓ Séquence vers le studio'), perf)));
    if (navigator.keyboard && navigator.keyboard.getLayoutMap) navigator.keyboard.getLayoutMap().then(m => { const L = CODES.map((c, i) => c.startsWith('Digit') ? String(i + 1) : (m.get(c) || '').toUpperCase()); if (L.every(x => /^[A-Z0-9]$/.test(x))) { LABELS = L; renderPads(); } }).catch(() => { });
    waveEvents();
    renderPads(); renderSeq(); renderEdit();
    requestAnimationFrame(loop);
  };
  function ensureBus() { if (!bus && SL.E.ctx) { bus = SL.E.ctx.createGain(); bus.connect(SL.E.aux); } return bus; }
  SP.show = function (ctx) { pick.set(ctx); if (pick.source() && pick.source().id !== SP.src) SP.slice(); else drawWave(); };

  /* ---------- découpe ---------- */
  SP.slice = async function () {
    const s = pick.source(); if (!s) { SP.slices = []; renderPads(); drawWave(); return; }
    SP.src = s.id;
    const dur = s.buf.duration;
    let times;
    if (SP.mode === 'egal') { const span = Math.min(dur, s.meta.bpm ? 64 * 60 / s.meta.bpm : dur); times = Array.from({ length: 16 }, (_, k) => k * span / 16); }
    else if (SP.mode === 'grille') {
      const m = await SL.Outils.ensureAnalysis(s);
      const b = 60 / m.bpm; let o = m.offset || 0; while (o - b > 0) o -= b;
      times = []; for (let k = 0; k < 16 && o + k * b < dur; k++) times.push(o + k * b);
    } else {
      const r = await SL.work('Détection des attaques…', 'slices', { chs: SL.srcChans(s), sr: s.buf.sampleRate, count: 16, sens: SP.sens });
      times = r.times;
    }
    const old = SP.slices;
    SP.slices = times.map((t, k) => ({ t0: t, t1: k + 1 < times.length ? times[k + 1] : Math.min(dur, t + Math.max(0.25, (t - (times[k - 1] || 0)) * 1.5)), pitch: old[k] ? old[k].pitch : 0, gain: old[k] ? old[k].gain : 1, rev: false, gate: old[k] ? old[k].gate : false }));
    SP.sel = Math.min(SP.sel, Math.max(0, SP.slices.length - 1));
    renderPads(); renderEdit(); drawWave();
    SL.toast(SP.slices.length + ' découpes');
  };
  function reversed(s) {
    let r = revCache.get(s.id); if (r) return r;
    r = SL.mkBuf(SL.bufChans(s.buf).map(c => c.slice().reverse()), s.buf.sampleRate); revCache.set(s.id, r); return r;
  }
  // joue une découpe (dans ctx donné, à l'instant t)
  function voice(ctx, dest, k, t, s, revBuf) {
    const sl = SP.slices[k]; if (!sl || !s) return null;
    const src = ctx.createBufferSource(), g = ctx.createGain();
    const len = Math.max(0.02, sl.t1 - sl.t0), rate = Math.pow(2, sl.pitch / 12);
    src.buffer = sl.rev ? (revBuf || reversed(s)) : s.buf; src.playbackRate.value = rate;
    const off = sl.rev ? s.buf.duration - sl.t1 : sl.t0;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(sl.gain, t + 0.003);
    const end = t + len / rate;
    g.gain.setValueAtTime(sl.gain, Math.max(t + 0.004, end - 0.01)); g.gain.linearRampToValueAtTime(0, end);
    src.connect(g).connect(dest); src.start(t, Math.max(0, off)); src.stop(end + 0.01);
    return { src, g, end };
  }
  SP.hit = function (k, t) {
    const s = SL.src.get(SP.src); if (!s || !SP.slices[k] || !SL.E.ctx) return;
    SL.E.resume();
    const ctx = SL.E.ctx, at = t || ctx.currentTime;
    const prev = voices.get(k); if (prev) { try { prev.g.gain.cancelScheduledValues(at); prev.g.gain.setTargetAtTime(0, at, 0.005); prev.src.stop(at + 0.05); } catch (e) { } }
    const v = voice(ctx, ensureBus(), k, at, s); voices.set(k, v);
    flash(k);
    if (!t) {
      SP.nHits = (SP.nHits || 0) + 1;
      if (SP.recQ && SP.playing) { const st = Math.round(SP.stepPos()) % SP.steps; SP.seq[k][st] = 1; renderSeq(); }
      if (SP.perf) SP.perf.hits.push({ k, t: ctx.currentTime - SP.perf.t0 });
    }
  };
  SP.release = function (k) {
    const sl = SP.slices[k], v = voices.get(k); if (!sl || !v || !sl.gate) return;
    const t = SL.E.ctx.currentTime; try { v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0, t, 0.01); v.src.stop(t + 0.08); } catch (e) { }
    if (SP.perf) { const last = [...SP.perf.hits].reverse().find(x => x.k === k && x.off == null); if (last) last.off = t - SP.perf.t0; }
  };
  function flash(k) { const b = padsEl.children[k]; if (b) { b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); } SP.lastHit = { k, t: performance.now() }; }

  /* ---------- pads ---------- */
  function renderPads() {
    padsEl.textContent = '';
    for (let k = 0; k < 16; k++) {
      const sl = SP.slices[k];
      const b = h('button', { class: 'pad' + (sl ? '' : ' vide') + (SP.sel === k ? ' sel' : ''), style: { '--c': PADCOL[k] }, 'aria-label': 'Pad ' + (k + 1), disabled: !sl },
        h('span', { class: 'pad-n' }, String(k + 1)), h('kbd', null, LABELS[k]), sl ? h('small', null, sl.t0.toFixed(2) + ' s' + (sl.pitch ? ' · ' + (sl.pitch > 0 ? '+' : '') + sl.pitch : '') + (sl.rev ? ' · ⇄' : '')) : null);
      b.addEventListener('pointerdown', e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (_) { } SP.sel = k; SP.hit(k); padsEl.querySelectorAll('.pad').forEach((x, i) => x.classList.toggle('sel', i === k)); renderEdit(); });
      b.addEventListener('pointerup', () => SP.release(k)); b.addEventListener('pointercancel', () => SP.release(k));
      padsEl.appendChild(b);
    }
  }
  function renderEdit() {
    edit.textContent = '';
    const sl = SP.slices[SP.sel];
    if (!sl) { edit.append(h('p', { class: 'vide-petit' }, 'Choisis un son : il sera découpé automatiquement en 16 pads.')); return; }
    const upd = () => { renderPads(); drawWave(); };
    edit.append(h('div', { class: 'panel-h' }, h('i', { class: 'pastille', style: { background: PADCOL[SP.sel] } }), h('h3', null, 'Pad ' + (SP.sel + 1)), h('small', null, sl.t0.toFixed(3) + ' → ' + sl.t1.toFixed(3) + ' s')),
      SL.slider({ nom: 'Hauteur', min: -12, max: 12, pas: 1, val: sl.pitch, def: 0, fmt: v => (v > 0 ? '+' : '') + v + ' dt', onCommit: v => { sl.pitch = v; upd(); } }),
      SL.slider({ nom: 'Volume', min: 0, max: 1.5, val: sl.gain, def: 1, fmt: v => Math.round(v * 100) + ' %', onInput: v => { sl.gain = v; } }),
      h('div', { class: 'rangee' },
        h('label', { class: 'tog' }, h('input', { type: 'checkbox', checked: sl.rev, onchange: e => { sl.rev = e.target.checked; upd(); } }), h('span', null, 'À l\'envers')),
        h('label', { class: 'tog' }, h('input', { type: 'checkbox', checked: sl.gate, onchange: e => { sl.gate = e.target.checked; } }), h('span', null, 'Joue tant qu\'on appuie'))),
      h('div', { class: 'rangee' }, h('button', { class: 'btn', onclick: () => SP.hit(SP.sel) }, '▶ Écouter'), h('button', { class: 'btn', onclick: () => { for (const s of SP.slices) { s.pitch = 0; s.rev = false; s.gain = 1; } upd(); renderEdit(); } }, 'Tout réinitialiser')));
  }

  /* ---------- forme d'onde ---------- */
  function drawWave() {
    const W = wave.clientWidth, H = wave.clientHeight; if (!W) return;
    const g = SL.canvasFit(wave, W, H);
    g.fillStyle = '#0a0712'; g.fillRect(0, 0, W, H);
    const s = SL.src.get(SP.src); if (!s) return;
    const dur = s.buf.duration, pk = SL.peaks(s);
    SP.slices.forEach((sl, k) => {
      g.fillStyle = PADCOL[k] + (k === SP.sel ? '38' : '16');
      g.fillRect(sl.t0 / dur * W, 0, (sl.t1 - sl.t0) / dur * W, H);
    });
    for (let x = 0; x < W; x++) {
      const t = x / W * dur, [mn, mx] = SL.peakRange(pk, t, t + dur / W);
      const k = SP.slices.findIndex(sl => t >= sl.t0 && t < sl.t1);
      g.fillStyle = k >= 0 ? PADCOL[k] : 'rgba(255,255,255,.25)';
      g.fillRect(x, H / 2 - mx * H * 0.45, 1, Math.max(1, (mx - mn) * H * 0.45));
    }
    SP.slices.forEach((sl, k) => { const x = sl.t0 / dur * W; g.fillStyle = '#fff'; g.fillRect(x, 0, 1.5, H); g.font = '700 10px system-ui'; g.fillText(String(k + 1), x + 3, 11); });
    if (SP.lastHit && performance.now() - SP.lastHit.t < 300) { const sl = SP.slices[SP.lastHit.k]; if (sl) { g.fillStyle = 'rgba(255,255,255,' + (0.25 * (1 - (performance.now() - SP.lastHit.t) / 300)) + ')'; g.fillRect(sl.t0 / dur * W, 0, (sl.t1 - sl.t0) / dur * W, H); } }
  }
  function waveEvents() {
    let dr = null;
    wave.addEventListener('pointerdown', e => {
      const s = SL.src.get(SP.src); if (!s) return;
      const r = wave.getBoundingClientRect(), t = (e.clientX - r.left) / r.width * s.buf.duration, tol = 6 / r.width * s.buf.duration;
      const k = SP.slices.findIndex(sl => Math.abs(sl.t0 - t) < tol);
      if (k > 0) { dr = { k, s, r }; try { wave.setPointerCapture(e.pointerId); } catch (_) { } return; }
      const j = SP.slices.findIndex(sl => t >= sl.t0 && t < sl.t1);
      if (j >= 0) { SP.sel = j; SP.hit(j); renderPads(); renderEdit(); }
    });
    wave.addEventListener('pointermove', e => {
      if (!dr) return;
      const t = (e.clientX - dr.r.left) / dr.r.width * dr.s.buf.duration, a = SP.slices[dr.k - 1], b = SP.slices[dr.k];
      const nt = SL.clamp(t, a.t0 + 0.02, b.t1 - 0.02); b.t0 = nt; a.t1 = nt; drawWave();
    });
    wave.addEventListener('pointerup', () => { if (dr) { dr = null; renderPads(); renderEdit(); } });
  }

  /* ---------- séquenceur ---------- */
  function renderSeq() {
    grid.textContent = '';
    grid.style.setProperty('--n', SP.steps);
    for (let k = 0; k < 16; k++) {
      const row = h('div', { class: 'seq-r' + (SP.slices[k] ? '' : ' off') }, h('span', { class: 'seq-l', style: { color: PADCOL[k] } }, String(k + 1)));
      for (let s = 0; s < SP.steps; s++) {
        const c = h('button', { class: 'st' + (SP.seq[k][s] ? ' on' : '') + (s % 4 === 0 ? ' temps' : ''), style: { '--c': PADCOL[k] }, 'aria-label': 'Pad ' + (k + 1) + ' pas ' + (s + 1) });
        c.addEventListener('click', () => { SP.seq[k][s] = SP.seq[k][s] ? 0 : 1; c.classList.toggle('on', !!SP.seq[k][s]); if (SP.seq[k][s] && !SP.playing) SP.hit(k); });
        row.appendChild(c);
      }
      grid.appendChild(row);
    }
  }
  SP.random = function () {
    const n = SP.slices.length; if (!n) return;
    SP.seq.forEach(r => r.fill(0));
    const R = Math.random;
    for (let s = 0; s < SP.steps; s++) {
      if (s % 4 === 0 || R() < 0.3) SP.seq[s % 4 === 0 ? 0 : Math.floor(R() * Math.min(n, 16))][s] = 1;
      if (s % 8 === 4 && n > 1) SP.seq[1][s] = 1;
    }
    renderSeq();
  };
  const stepDur = () => 60 / SL.P.bpm / 4;
  SP.stepPos = () => SP.playing ? (SL.E.ctx.currentTime - SP.t0) / stepDur() : 0;
  function stepTime(i) { const sd = stepDur(); return i * sd + (i % 2 ? SP.swing * sd * 0.5 : 0); }
  SP.togglePlay = function () {
    if (!SL.E.ctx) return;
    SL.E.resume();
    SP.playing = !SP.playing;
    SL.$('#seqPlay').textContent = SP.playing ? '■ Stop' : '▶ Séquence';
    if (SP.playing) { SP.t0 = SL.E.ctx.currentTime + 0.05; SP.next = 0; SP.timer = setInterval(sched, 25); }
    else { clearInterval(SP.timer); if (SP.recQ) { SP.recQ = false; SL.$('#seqRec').classList.remove('on'); } }
  };
  function sched() {
    const ctx = SL.E.ctx, s = SL.src.get(SP.src); if (!s) return;
    while (true) {
      const at = SP.t0 + stepTime(SP.next);
      if (at > ctx.currentTime + 0.12) break;
      const st = SP.next % SP.steps;
      if (at >= ctx.currentTime - 0.01) for (let k = 0; k < 16; k++) if (SP.seq[k][st] && SP.slices[k]) { const v = voice(ctx, ensureBus(), k, at, s); voices.set(k, v); setTimeout(() => flash(k), Math.max(0, (at - ctx.currentTime) * 1000)); }
      SP.next++;
    }
  }
  function loop() {
    requestAnimationFrame(loop);
    if (!document.body.classList.contains('vue-decoupe')) return;
    if (SP.lastHit && performance.now() - SP.lastHit.t < 320) drawWave();
    const st = SP.playing ? Math.floor(SP.stepPos()) % SP.steps : -1;
    if (st !== SP._lastSt) { SP._lastSt = st; grid.querySelectorAll('.seq-r').forEach(r => { Array.from(r.children).forEach((c, i) => c.classList.toggle('cur', i - 1 === st)); }); }
  }
  SP.render = async function (bars) {
    const s = SL.src.get(SP.src); if (!s) return null;
    const sr = 44100, sd = stepDur(), total = bars * 16;
    const len = Math.ceil((total * sd + 2) * sr);
    const ctx = new OfflineAudioContext(2, len, sr);
    const out = ctx.createGain(); out.connect(ctx.destination);
    const rev = SP.slices.some(x => x.rev) ? reversed(s) : null;
    for (let i = 0; i < total; i++) { const st = i % SP.steps; for (let k = 0; k < 16; k++) if (SP.seq[k][st] && SP.slices[k]) voice(ctx, out, k, stepTime(i), s, rev); }
    const b = await ctx.startRendering();
    // on coupe à la longueur exacte (la queue est mélangée au début pour boucler proprement)
    const n = Math.round(total * sd * sr), chs = SL.bufChans(b).map(c => { const y = c.slice(0, n); for (let i = n; i < c.length && i - n < n; i++) y[i - n] += c[i]; return y; });
    return SL.mkBuf(chs, sr);
  };
  SP.toStudio = async function () {
    if (!SP.seq.some(r => r.some(Boolean))) return SL.toast('La séquence est vide : allume des cases ou clique « Aléatoire »', 'warn');
    SL.busy('Rendu de la séquence…');
    try {
      const b = await SP.render(SP.bars);
      const s = SL.src.get(SP.src);
      const id = SL.addSource(b, 'Pads — ' + (s ? s.nom.slice(0, 24) : 'séquence'), { bpm: SL.P.bpm, offset: 0 });
      SL.Studio.placeSource(id, null, SL.Studio.snapT(SL.E.playing ? 0 : SL.E.cursor, true));
      SL.toast('Séquence posée dans le studio');
      return id;
    } finally { SL.busy(false); }
  };
  SP.togglePerf = async function () {
    const b = SL.$('#perfRec');
    if (!SP.perf) { SL.E.resume(); SP.perf = { t0: SL.E.ctx.currentTime, hits: [] }; b.classList.add('on'); SL.toast('Enregistrement : joue sur les pads, puis reclique pour arrêter'); return; }
    const P = SP.perf; SP.perf = null; b.classList.remove('on');
    if (!P.hits.length) return SL.toast('Rien n\'a été joué');
    const s = SL.src.get(SP.src), sr = 44100;
    const first = P.hits[0].t, last = Math.max(...P.hits.map(x => (x.off || x.t + 2)));
    const ctx = new OfflineAudioContext(2, Math.ceil((last - first + 0.5) * sr), sr);
    const rev = SP.slices.some(x => x.rev) ? reversed(s) : null;
    for (const x of P.hits) { const v = voice(ctx, ctx.destination, x.k, x.t - first, s, rev); if (v && x.off) { v.g.gain.setTargetAtTime(0, x.off - first, 0.01); } }
    const buf = await ctx.startRendering();
    const id = SL.addSource(buf, 'Perf pads', { perf: true });
    SL.Studio.placeSource(id, null, SL.Studio.snapT(SL.E.cursor, true));
    SL.toast('Performance enregistrée (' + P.hits.length + ' coups) et posée dans le studio');
  };
  SP.key = function (e, down) {
    if (e.ctrlKey || e.metaKey || e.altKey) return false;
    const k = CODES.indexOf(e.code); if (k < 0) return false;
    if (down) { if (!e.repeat) { SP.sel = k; SP.hit(k); } } else SP.release(k);
    return true;
  };
  SP.resize = () => drawWave();
})();
