/* Sillon — mode DJ : deux platines (AudioWorklet), jog/scratch, pitch, sync, cues, boucles, EQ kill, filtre, pads FX, crossfader, enregistrement */
(function () {
  'use strict';
  const SL = window.SL, h = SL.h;
  const DJ = SL.DJ = { decks: [], xf: 0.5, rec: null };
  const REV = 1.8; // secondes de son par tour de platine
  let root, built = false, audioOk = false;

  function mkDeck(i) {
    return { i, src: null, pos: 0, play: false, rate: 1, range: 0.08, cues: [null, null, null, null], loop: null, bpm: 0, offset: 0, msg: { pos: 0, rate: 0, t: 0 }, el: {}, peaks: null, jogA: 0 };
  }
  DJ.init = function () {
    root = SL.$('#v-dj');
    DJ.decks = [mkDeck(0), mkDeck(1)];
    root.append(
      h('div', { class: 'vue-h dj-h' }, h('h2', null, 'Platines DJ'), h('p', null, 'Glisse la platine pour scratcher, le bord pour pousser le tempo. SYNC cale le tempo et la phase sur l\'autre platine.'),
        h('span', { class: 'sp' }), h('button', { class: 'btn', onclick: () => DJ.autoLoad(true) }, 'Charger les démos')),
      h('div', { class: 'dj' }, deckUI(DJ.decks[0]), mixerUI(), deckUI(DJ.decks[1])),
      h('div', { class: 'dj-bas' },
        h('span', { class: 'xf-l' }, 'A'),
        (() => { const r = h('input', { type: 'range', min: 0, max: 1, step: 0.001, value: 0.5, class: 'xf', 'aria-label': 'Crossfader' }); r.addEventListener('input', () => { DJ.xf = +r.value; applyXf(); }); r.addEventListener('dblclick', () => { r.value = 0.5; DJ.xf = 0.5; applyXf(); }); DJ.xfEl = r; return r; })(),
        h('span', { class: 'xf-l' }, 'B'),
        h('button', { class: 'btn rec', id: 'djRec', onclick: () => DJ.toggleRec() }, h('i'), h('span', null, 'Enregistrer le mix')),
        h('b', { class: 'rec-t', id: 'djRecT' }, '')));
    SL.on('sources', () => DJ.decks.forEach(fillSel));
    DJ.decks.forEach(fillSel);
    built = true;
    requestAnimationFrame(loop);
  };
  function ensureAudio() {
    if (audioOk || !SL.E.ctx) return audioOk;
    if (!SL.E.worklets) { SL.toast('Ton navigateur ne gère pas AudioWorklet : platines indisponibles', 'warn'); return false; }
    const ctx = SL.E.ctx;
    DJ.bus = ctx.createGain();
    DJ.recNode = new AudioWorkletNode(ctx, 'sl-rec', { outputChannelCount: [2] });
    DJ.bus.connect(DJ.recNode).connect(SL.E.djOut);
    DJ.recNode.port.onmessage = e => { const m = e.data; if (!DJ.rec) return; if (m.t === 'data') DJ.rec.chunks.push([m.L, m.R]); else if (m.t === 'done') finishRec(); };
    for (const d of DJ.decks) {
      const n = d.node = new AudioWorkletNode(ctx, 'sl-deck', { numberOfInputs: 0, outputChannelCount: [2] });
      n.port.onmessage = e => { const m = e.data; if (m.t === 'pos') { d.msg = { pos: m.pos, rate: m.rate, t: ctx.currentTime }; } else if (m.t === 'end' || m.t === 'stopped') { d.play = false; render(d); } };
      const trim = ctx.createGain(), hi = ctx.createBiquadFilter(), mid = ctx.createBiquadFilter(), lo = ctx.createBiquadFilter(), lp = ctx.createBiquadFilter(), hp = ctx.createBiquadFilter();
      hi.type = 'highshelf'; hi.frequency.value = 3200; mid.type = 'peaking'; mid.frequency.value = 1000; mid.Q.value = 0.7; lo.type = 'lowshelf'; lo.frequency.value = 250;
      lp.type = 'lowpass'; lp.frequency.value = ctx.sampleRate * 0.49; lp.Q.value = 1; hp.type = 'highpass'; hp.frequency.value = 10; hp.Q.value = 1;
      const fxIn = ctx.createGain(), out = ctx.createGain(), echoS = ctx.createGain(), echoD = ctx.createDelay(2), echoF = ctx.createGain(), revS = ctx.createGain(), conv = ctx.createConvolver();
      echoS.gain.value = 0; echoF.gain.value = 0.55; revS.gain.value = 0; conv.buffer = SL.FX.impulse(ctx, 3.5, 0.5);
      n.connect(trim).connect(hi).connect(mid).connect(lo).connect(lp).connect(hp).connect(fxIn);
      fxIn.connect(out); fxIn.connect(echoS).connect(echoD); echoD.connect(echoF).connect(echoD); echoD.connect(out); fxIn.connect(revS).connect(conv).connect(out);
      const fader = ctx.createGain(), xf = ctx.createGain(), an = ctx.createAnalyser(); an.fftSize = 512;
      out.connect(fader).connect(xf).connect(DJ.bus); xf.connect(an);
      d.a = { trim, hi, mid, lo, lp, hp, echoS, echoD, revS, fader, xf, an };
      fader.gain.value = 0.9;
    }
    applyXf();
    audioOk = true;
    return true;
  }
  function applyXf() {
    if (!audioOk) return;
    const x = DJ.xf, t = SL.E.ctx.currentTime;
    DJ.decks[0].a.xf.gain.setTargetAtTime(Math.cos(x * Math.PI / 2), t, 0.01);
    DJ.decks[1].a.xf.gain.setTargetAtTime(Math.sin(x * Math.PI / 2), t, 0.01);
  }
  function fillSel(d) {
    const s = d.el.sel; if (!s) return;
    const v = d.src; s.textContent = '';
    s.appendChild(h('option', { value: '' }, '— charger un son —'));
    for (const x of SL.src.values()) s.appendChild(h('option', { value: x.id, selected: x.id === v }, x.nom));
  }

  /* ---------- interface d'une platine ---------- */
  function deckUI(d) {
    const L = d.i ? 'B' : 'A', E = d.el;
    E.sel = h('select', { 'aria-label': 'Son de la platine ' + L });
    E.sel.addEventListener('change', () => DJ.load(d.i, E.sel.value));
    E.titre = h('b', { class: 'dk-titre' }, 'Platine vide');
    E.bpm = h('span', { class: 'dk-bpm' }, '—'); E.key = h('span', { class: 'dk-key' }, ''); E.tps = h('span', { class: 'dk-tps' }, '');
    E.wave = h('canvas', { class: 'dk-wave' }); E.over = h('canvas', { class: 'dk-over' });
    E.jog = h('canvas', { class: 'dk-jog', width: 220, height: 220, 'aria-label': 'Platine ' + L + ' (glisser pour scratcher)' });
    E.play = h('button', { class: 'dk-btn play', onclick: () => DJ.togglePlay(d.i) }, '▶');
    E.cue = h('button', { class: 'dk-btn cue', onclick: () => DJ.cue(d.i) }, 'CUE');
    E.sync = h('button', { class: 'dk-btn sync', onclick: () => DJ.sync(d.i) }, 'SYNC');
    E.pitch = h('input', { type: 'range', min: -1, max: 1, step: 0.001, value: 0, class: 'pitch', 'aria-label': 'Pitch ' + L });
    E.pitch.addEventListener('input', () => { setRate(d, 1 - (+E.pitch.value) * d.range); });
    E.pitch.addEventListener('dblclick', () => { E.pitch.value = 0; setRate(d, 1); });
    E.pitchV = h('span', { class: 'pitch-v' }, '0.0 %');
    E.range = h('button', { class: 'mini', title: 'Amplitude du pitch', onclick: () => { d.range = d.range === 0.08 ? 0.16 : d.range === 0.16 ? 0.5 : 0.08; E.range.textContent = '±' + Math.round(d.range * 100) + '%'; E.pitch.value = SL.clamp((1 - d.rate) / d.range, -1, 1); } }, '±8%');
    const nudge = (s) => { const b = h('button', { class: 'mini', title: s > 0 ? 'Pousser (accélère un instant)' : 'Retenir (ralentit un instant)' }, s > 0 ? '»' : '«'); const on = () => d.node && d.node.port.postMessage({ t: 'nudge', v: s * 0.04 }); const off = () => d.node && d.node.port.postMessage({ t: 'nudge', v: 0 }); b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointerleave', off); return b; };
    E.cues = [0, 1, 2, 3].map(k => { const b = h('button', { class: 'hc', title: 'Hot cue ' + (k + 1) + ' (clic droit = effacer)' }, String(k + 1)); b.addEventListener('click', e => DJ.hotcue(d.i, k, e.shiftKey)); b.addEventListener('contextmenu', e => { e.preventDefault(); DJ.hotcue(d.i, k, true); }); return b; });
    E.loops = [0.5, 1, 2, 4, 8].map(n => h('button', { class: 'lp', onclick: () => DJ.loop(d.i, n) }, n === 0.5 ? '½' : String(n)));
    const pad = (nom, kind) => { const b = h('button', { class: 'fxp', 'data-k': kind }, nom); const on = e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (_) { } DJ.fx(d.i, kind, true); b.classList.add('on'); }; const off = () => { if (!b.classList.contains('on')) return; DJ.fx(d.i, kind, false); b.classList.remove('on'); }; b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); return b; };
    E.pads = [pad('Écho', 'echo'), pad('Stutter', 'stutter'), pad('Freinage', 'brake'), pad('Réverb', 'reverb')];
    const el = h('div', { class: 'dj-deck d' + L },
      h('div', { class: 'dk-h' }, h('span', { class: 'dk-l' }, L), h('label', { class: 'sel' }, E.sel)),
      h('div', { class: 'dk-meta' }, E.titre, h('span', { class: 'sp' }), E.bpm, E.key, E.tps),
      h('div', { class: 'dk-waves' }, E.wave, E.over),
      h('div', { class: 'dk-mid' },
        h('div', { class: 'dk-jogw' }, E.jog),
        h('div', { class: 'dk-pitch' }, E.range, E.pitch, E.pitchV, h('div', { class: 'rangee serre' }, nudge(-1), nudge(1)))),
      h('div', { class: 'dk-tr' }, E.cue, E.play, E.sync),
      h('div', { class: 'dk-row' }, h('small', null, 'Hot cues'), h('div', { class: 'hcs' }, E.cues)),
      h('div', { class: 'dk-row' }, h('small', null, 'Boucle (temps)'), h('div', { class: 'lps' }, E.loops)),
      h('div', { class: 'dk-row' }, h('small', null, 'FX (maintenir)'), h('div', { class: 'fxps' }, E.pads)));
    jogEvents(d);
    E.over.addEventListener('pointerdown', e => { const s = SL.src.get(d.src); if (!s) return; const r = E.over.getBoundingClientRect(); DJ.seek(d.i, (e.clientX - r.left) / r.width * s.buf.duration); });
    return el;
  }
  function mixerUI() {
    const ch = d => {
      const k = (nom, min, max, def, fn, o) => SL.knob(Object.assign({ nom, min, max, def, val: def, petit: true, onInput: fn }, o || {}));
      const kill = (band, knobRef) => { const b = h('button', { class: 'kill', title: 'Coupe totalement cette bande' }, 'KILL'); b.addEventListener('click', () => { b.classList.toggle('on'); eq(d, band, b.classList.contains('on') ? -40 : knobRef().getVal()); }); return b; };
      let kh, km, kl;
      kh = k('Aigus', -26, 6, 0, v => eq(d, 'hi', v), { unite: ' dB', bipolaire: true });
      km = k('Médiums', -26, 6, 0, v => eq(d, 'mid', v), { unite: ' dB', bipolaire: true });
      kl = k('Graves', -26, 6, 0, v => eq(d, 'lo', v), { unite: ' dB', bipolaire: true });
      const flt = k('Filtre', -1, 1, 0, v => filt(d, v), { bipolaire: true, fmt: v => Math.abs(v) < 0.02 ? 'off' : v < 0 ? 'PB' : 'PH' });
      const gain = k('Gain', 0, 2, 1, v => { if (d.a) d.a.trim.gain.value = v; }, { fmt: v => SL.gainToDb(v).toFixed(1) });
      const fader = h('input', { type: 'range', min: 0, max: 1, step: 0.001, value: 0.9, class: 'fader', 'aria-label': 'Volume ' + (d.i ? 'B' : 'A') });
      fader.addEventListener('input', () => { if (d.a) d.a.fader.gain.value = Math.pow(+fader.value, 1.6) * 1.2; });
      d.el.vu = h('div', { class: 'dj-vu' }, h('i'));
      return h('div', { class: 'mx-ch' }, h('span', { class: 'dk-l petit' }, d.i ? 'B' : 'A'), gain, h('div', { class: 'eqk' }, kh, kill('hi', () => kh)), h('div', { class: 'eqk' }, km, kill('mid', () => km)), h('div', { class: 'eqk' }, kl, kill('lo', () => kl)), flt, h('div', { class: 'fader-w' }, d.el.vu, fader));
    };
    return h('div', { class: 'dj-mixer' }, h('div', { class: 'mx-t' }, 'Table de mixage'), h('div', { class: 'mx-chs' }, ch(DJ.decks[0]), ch(DJ.decks[1])));
  }
  function eq(d, band, v) { if (!d.a) return; d.a[band].gain.setTargetAtTime(v, SL.E.ctx.currentTime, 0.01); }
  function filt(d, v) {
    if (!d.a) return;
    const t = SL.E.ctx.currentTime;
    const ny = SL.E.ctx.sampleRate * 0.49;
    d.a.lp.frequency.setTargetAtTime(v < -0.02 ? ny * Math.pow(2, v * 9) : ny, t, 0.02);
    d.a.hp.frequency.setTargetAtTime(v > 0.02 ? 20 * Math.pow(2, v * 9.5) : 10, t, 0.02);
    d.a.lp.Q.value = d.a.hp.Q.value = Math.abs(v) > 0.02 ? 2.2 : 0.7;
  }

  /* ---------- actions ---------- */
  const cur = d => { if (!d.src) return 0; const s = SL.src.get(d.src); const dt = SL.E.ctx.currentTime - d.msg.t; return SL.clamp(d.msg.pos + dt * d.msg.rate, 0, s ? s.buf.duration : 0); };
  DJ.pos = i => cur(DJ.decks[i]);
  DJ.load = async function (i, id) {
    await SL.E.resume();
    if (!ensureAudio()) return;
    const d = DJ.decks[i], s = SL.src.get(id); if (!s) return;
    d.src = id; d.play = false; d.loop = null; d.cues = [null, null, null, null]; d.msg = { pos: 0, rate: 0, t: SL.E.ctx.currentTime };
    const chs = SL.bufChans(s.buf).map(c => c.slice());
    d.node.port.postMessage({ t: 'load', ch: chs, sr: s.buf.sampleRate }, chs.map(c => c.buffer));
    d.node.port.postMessage({ t: 'rate', v: d.rate });
    d.el.sel.value = id; d.el.titre.textContent = s.nom;
    d.peaks = SL.peaks(s);
    render(d);
    if (!s.meta.bpm) { d.el.bpm.textContent = 'analyse…'; try { await SL.Outils.ensureAnalysis(s, true); } catch (e) { } }
    d.bpm = s.meta.bpm || 0; d.offset = s.meta.offset || 0;
    render(d);
  };
  DJ.togglePlay = function (i) {
    const d = DJ.decks[i]; if (!d.src || !audioOk) return SL.toast('Charge d\'abord un son sur la platine', 'warn');
    SL.E.resume();
    d.play = !d.play; d.node.port.postMessage({ t: d.play ? 'play' : 'pause' });
    render(d);
  };
  DJ.seek = function (i, t) { const d = DJ.decks[i]; if (!d.node) return; d.node.port.postMessage({ t: 'seek', pos: t }); d.msg = { pos: t, rate: d.msg.rate, t: SL.E.ctx.currentTime }; };
  DJ.cue = function (i) {
    const d = DJ.decks[i]; if (!d.src) return;
    if (d.play) { d.play = false; d.node.port.postMessage({ t: 'pause' }); DJ.seek(i, d.cue || 0); }
    else { d.cue = snapBeat(d, cur(d)); DJ.seek(i, d.cue); SL.toast('Point CUE posé'); }
    render(d);
  };
  function snapBeat(d, t) { if (!d.bpm) return t; const b = 60 / d.bpm; return Math.max(0, d.offset + Math.round((t - d.offset) / b) * b); }
  function setRate(d, r) {
    d.rate = r; if (d.node) d.node.port.postMessage({ t: 'rate', v: r });
    d.el.pitchV.textContent = ((r - 1) * 100 >= 0 ? '+' : '') + ((r - 1) * 100).toFixed(1) + ' %';
    renderBpm(d);
  }
  DJ.setRate = (i, r) => { const d = DJ.decks[i]; setRate(d, r); d.el.pitch.value = SL.clamp((1 - r) / d.range, -1, 1); };
  DJ.sync = function (i) {
    DJ.nSync = (DJ.nSync || 0) + 1;
    const d = DJ.decks[i], o = DJ.decks[1 - i];
    if (!d.bpm || !o.bpm) return SL.toast('Les deux platines doivent avoir un tempo détecté', 'warn');
    const r = o.bpm * o.rate / d.bpm;
    if (Math.abs(r - 1) > d.range) d.range = Math.abs(r - 1) > 0.16 ? 0.5 : 0.16;
    d.el.range.textContent = '±' + Math.round(d.range * 100) + '%';
    DJ.setRate(i, r);
    // phase : aligne les temps sur ceux de l'autre platine
    const bo = 60 / o.bpm, bd = 60 / d.bpm;
    const fo = ((cur(o) - o.offset) / bo) % 1, fd = ((cur(d) - d.offset) / bd) % 1;
    let df = (fo - fd) % 1; if (df > 0.5) df -= 1; if (df < -0.5) df += 1;
    if (o.play) DJ.seek(i, Math.max(0, cur(d) + df * bd));
    d.el.sync.classList.add('flash'); setTimeout(() => d.el.sync.classList.remove('flash'), 400);
    return r;
  };
  DJ.hotcue = function (i, k, del) {
    const d = DJ.decks[i]; if (!d.src) return;
    if (del) d.cues[k] = null;
    else if (d.cues[k] == null) d.cues[k] = snapBeat(d, cur(d));
    else { DJ.seek(i, d.cues[k]); if (!d.play) DJ.togglePlay(i); }
    render(d);
  };
  DJ.loop = function (i, beats) {
    const d = DJ.decks[i]; if (!d.src) return;
    if (d.loop && d.loop.n === beats) { d.loop = null; d.node.port.postMessage({ t: 'loopoff' }); render(d); return; }
    const b = 60 / (d.bpm || SL.P.bpm);
    let a = cur(d);
    if (d.bpm) a = d.offset + Math.floor((a - d.offset) / (b * Math.min(1, beats)) + 1e-6) * b * Math.min(1, beats);
    d.loop = { a: Math.max(0, a), b: Math.max(0, a) + beats * b, n: beats };
    d.node.port.postMessage({ t: 'loop', a: d.loop.a, b: d.loop.b });
    render(d);
  };
  DJ.fx = function (i, kind, on) {
    const d = DJ.decks[i]; if (!d.a) return;
    const t = SL.E.ctx.currentTime, b = 60 / ((d.bpm || SL.P.bpm) * d.rate);
    if (kind === 'echo') { d.a.echoD.delayTime.value = Math.min(1.9, b * 0.75); d.a.echoS.gain.setTargetAtTime(on ? 0.7 : 0, t, 0.01); }
    if (kind === 'reverb') d.a.revS.gain.setTargetAtTime(on ? 0.9 : 0, t, 0.02);
    if (kind === 'stutter') d.node.port.postMessage(on ? { t: 'stutter', len: 60 / (d.bpm || SL.P.bpm) / 2 } : { t: 'stutteroff' });
    if (kind === 'brake' && on && d.play) { d.node.port.postMessage({ t: 'brake', dur: 0.9 }); setTimeout(() => { d.play = false; render(d); }, 950); }
  };

  /* ---------- jog ---------- */
  function jogEvents(d) {
    const cv = d.el.jog;
    let st = null;
    const ang = e => { const r = cv.getBoundingClientRect(); return { a: Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2), rad: Math.hypot(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) / (r.width / 2) }; };
    cv.addEventListener('pointerdown', e => {
      if (!d.src || !d.node) return;
      e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (_) { } DJ.nJog = (DJ.nJog || 0) + 1;
      const p = ang(e);
      st = { a: p.a, t: performance.now(), edge: p.rad > 0.78 && d.play, still: null };
      if (!st.edge) d.node.port.postMessage({ t: 'jog', v: 0 });
      cv.classList.add('touche');
    });
    cv.addEventListener('pointermove', e => {
      if (!st) return;
      const p = ang(e), now = performance.now();
      let da = p.a - st.a; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI;
      const dt = Math.max(1, now - st.t) / 1000;
      st.a = p.a; st.t = now;
      if (st.edge) d.node.port.postMessage({ t: 'nudge', v: SL.clamp(da / dt * 0.02, -0.25, 0.25) });
      else { d.node.port.postMessage({ t: 'jog', v: SL.clamp(da / (2 * Math.PI) * REV / dt, -6, 6) }); d.jogA += da; }
      clearTimeout(st.still);
      st.still = setTimeout(() => { if (st && !st.edge) d.node.port.postMessage({ t: 'jog', v: 0 }); else if (st) d.node.port.postMessage({ t: 'nudge', v: 0 }); }, 60);
    });
    const up = () => { if (!st) return; clearTimeout(st.still); d.node.port.postMessage(st.edge ? { t: 'nudge', v: 0 } : { t: 'jogend' }); st = null; cv.classList.remove('touche'); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  }

  /* ---------- rendu ---------- */
  function renderBpm(d) { d.el.bpm.textContent = d.bpm ? (d.bpm * d.rate).toFixed(1) + ' BPM' : '— BPM'; }
  function render(d) {
    const E = d.el, s = SL.src.get(d.src);
    E.play.textContent = d.play ? '❚❚' : '▶'; E.play.classList.toggle('on', d.play);
    E.cue.classList.toggle('on', d.cue != null);
    renderBpm(d);
    E.key.textContent = s && s.meta.key ? SL.keyShort(s.meta.key) : '';
    E.cues.forEach((b, k) => b.classList.toggle('on', d.cues[k] != null));
    E.loops.forEach((b, k) => b.classList.toggle('on', !!d.loop && d.loop.n === [0.5, 1, 2, 4, 8][k]));
  }
  function drawWave(d) {
    const E = d.el, s = SL.src.get(d.src), cv = E.wave;
    const W = cv.clientWidth, H = cv.clientHeight; if (!W) return;
    const g = SL.canvasFit(cv, W, H);
    g.fillStyle = '#0a0712'; g.fillRect(0, 0, W, H);
    const col = d.i ? '#f472b6' : '#a78bfa';
    if (!s) { g.fillStyle = '#6f6788'; g.font = '13px system-ui'; g.textAlign = 'center'; g.fillText('Choisis un son à charger', W / 2, H / 2); return; }
    const p = cur(d), span = 6 / Math.max(0.5, d.rate), pps = W / span, t0 = p - span / 2;
    const pk = d.peaks;
    if (d.loop) { g.fillStyle = 'rgba(94,234,212,.13)'; g.fillRect((d.loop.a - t0) * pps, 0, (d.loop.b - d.loop.a) * pps, H); }
    if (d.bpm) {
      const b = 60 / d.bpm;
      for (let k = Math.ceil((t0 - d.offset) / b); d.offset + k * b < t0 + span; k++) {
        const x = (d.offset + k * b - t0) * pps;
        g.fillStyle = k % 4 === 0 ? 'rgba(255,255,255,.35)' : 'rgba(255,255,255,.1)'; g.fillRect(x, 0, k % 4 === 0 ? 2 : 1, H);
      }
    }
    g.fillStyle = col;
    for (let x = 0; x < W; x++) {
      const t = t0 + x / pps; if (t < 0 || t > s.buf.duration) continue;
      const [mn, mx] = SL.peakRange(pk, t, t + 1 / pps);
      g.fillRect(x, H / 2 - mx * H * 0.46, 1, Math.max(1, (mx - mn) * H * 0.46));
    }
    if (d.cue != null) { const x = (d.cue - t0) * pps; g.fillStyle = '#fbbf24'; g.beginPath(); g.moveTo(x - 5, 0); g.lineTo(x + 5, 0); g.lineTo(x, 7); g.fill(); }
    d.cues.forEach((c, k) => { if (c == null) return; const x = (c - t0) * pps; g.fillStyle = '#5eead4'; g.fillRect(x, 0, 2, H); g.font = '700 10px system-ui'; g.fillText(String(k + 1), x + 4, H - 4); });
    g.fillStyle = '#fff'; g.fillRect(W / 2 - 1, 0, 2, H);
    // vue d'ensemble
    const o = E.over, OW = o.clientWidth, OH = o.clientHeight; if (!OW) return;
    const go = SL.canvasFit(o, OW, OH);
    go.fillStyle = '#0a0712'; go.fillRect(0, 0, OW, OH);
    const dur = s.buf.duration;
    for (let x = 0; x < OW; x++) {
      const t = x / OW * dur, [mn, mx] = SL.peakRange(pk, t, t + dur / OW);
      go.fillStyle = t < p ? col : 'rgba(255,255,255,.28)';
      go.fillRect(x, OH / 2 - mx * OH * 0.45, 1, Math.max(1, (mx - mn) * OH * 0.45));
    }
    go.fillStyle = '#fff'; go.fillRect(p / dur * OW, 0, 2, OH);
    E.tps.textContent = '-' + SL.fmtTime(Math.max(0, dur - p), 1);
  }
  function drawJog(d) {
    const cv = d.el.jog, W = cv.clientWidth; if (!W) return;
    const g = SL.canvasFit(cv, W, W), r = W / 2;
    g.clearRect(0, 0, W, W);
    const p = d.src ? cur(d) : 0, a = p / REV * Math.PI * 2;
    const grd = g.createRadialGradient(r, r, r * 0.2, r, r, r);
    grd.addColorStop(0, '#1b1328'); grd.addColorStop(1, '#0b0812');
    g.fillStyle = grd; g.beginPath(); g.arc(r, r, r - 2, 0, 7); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.05)'; g.lineWidth = 1;
    for (let k = 0.42; k < 0.96; k += 0.045) { g.beginPath(); g.arc(r, r, r * k, 0, 7); g.stroke(); }
    const col = d.i ? '#f472b6' : '#a78bfa';
    g.strokeStyle = col; g.lineWidth = 3; g.globalAlpha = 0.35; g.beginPath(); g.arc(r, r, r - 4, 0, 7); g.stroke(); g.globalAlpha = 1;
    g.save(); g.translate(r, r); g.rotate(a);
    const lg = g.createLinearGradient(-r * 0.36, -r * 0.36, r * 0.36, r * 0.36); lg.addColorStop(0, col); lg.addColorStop(1, '#1b1328');
    g.fillStyle = lg; g.beginPath(); g.arc(0, 0, r * 0.36, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.fillRect(-2, -r * 0.95, 4, r * 0.3);
    g.fillStyle = '#0b0812'; g.beginPath(); g.arc(0, 0, 5, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,.85)'; g.font = '800 ' + Math.round(r * 0.2) + 'px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(d.i ? 'B' : 'A', 0, r * 0.16);
    g.restore();
    if (d.play) { g.strokeStyle = col; g.lineWidth = 2; g.beginPath(); g.arc(r, r, r - 2, a - 0.3, a + 0.3); g.stroke(); }
  }
  const vbuf = new Float32Array(512);
  function loop() {
    requestAnimationFrame(loop);
    if (!built || !document.body.classList.contains('vue-dj')) return;
    for (const d of DJ.decks) {
      // ne redessine une platine que si sa position ou son état a changé (économise le processeur à l'arrêt)
      const k = d.src + '|' + (d.src ? cur(d).toFixed(4) : 0) + '|' + d.play + '|' + d.rate + '|' + (d.loop ? d.loop.a + ',' + d.loop.b : '') + '|' + d.cues.join() + '|' + d.cue + '|' + d.bpm + '|' + d.el.wave.clientWidth + 'x' + d.el.wave.clientHeight + '|' + d.el.jog.clientWidth;
      if (k !== d._k) { d._k = k; drawWave(d); drawJog(d); }
      if (d.a && d.el.vu) { d.a.an.getFloatTimeDomainData(vbuf); let p = 0; for (let i = 0; i < 512; i++) p = Math.max(p, Math.abs(vbuf[i])); d.el.vu.firstChild.style.transform = `scaleY(${Math.max(0, 1 + SL.gainToDb(p) / 48).toFixed(3)})`; }
    }
    if (DJ.rec) SL.$('#djRecT').textContent = SL.fmtTime(SL.E.ctx.currentTime - DJ.rec.t0, 0);
  }

  /* ---------- enregistrement ---------- */
  DJ.toggleRec = function () {
    if (!ensureAudio()) return;
    SL.E.resume();
    if (!DJ.rec) {
      DJ.rec = { chunks: [], t0: SL.E.ctx.currentTime };
      DJ.recNode.port.postMessage({ t: 'start' });
      SL.$('#djRec').classList.add('on'); SL.$('#djRec span').textContent = 'Arrêter';
    } else { DJ.recNode.port.postMessage({ t: 'stop' }); SL.$('#djRec').classList.remove('on'); SL.$('#djRec span').textContent = 'Enregistrer le mix'; }
  };
  function finishRec() {
    const R = DJ.rec; DJ.rec = null; SL.$('#djRecT').textContent = '';
    const n = R.chunks.reduce((a, c) => a + c[0].length, 0);
    if (n < 1000) return SL.toast('Enregistrement trop court');
    const L = new Float32Array(n), Rr = new Float32Array(n); let o = 0;
    for (const [a, b] of R.chunks) { L.set(a, o); Rr.set(b, o); o += a.length; }
    const d = new Date();
    const id = SL.addSource(SL.mkBuf([L, Rr], SL.E.ctx.sampleRate), 'Mix DJ ' + d.getHours() + 'h' + String(d.getMinutes()).padStart(2, '0'), { djmix: true });
    DJ.lastRec = id;
    SL.toast('Mix enregistré (' + SL.fmtTime(n / SL.E.ctx.sampleRate, 0) + ') : il est dans la bibliothèque', 'ok', 3500);
    SL.Studio.placeSource(id, null, 0);
  }

  DJ.autoLoad = function (force) {
    const mixes = Array.from(SL.src.values()).filter(s => s.meta.mix);
    if (mixes.length < 2) { if (!DJ._autoTried || force) { DJ._autoTried = true; SL.loadDemo('AB', true).then(() => DJ.autoLoad(false)); } return; }
    if (force || !DJ.decks[0].src) DJ.load(0, mixes[0].id);
    if (force || !DJ.decks[1].src) DJ.load(1, mixes[1].id);
  };
  DJ.show = function (ctx) {
    if (!SL.E.ctx) return;
    ensureAudio();
    if (ctx && ctx.src != null) DJ.load(ctx.deck || 0, ctx.src);
    else if (!DJ.decks[0].src && !DJ.decks[1].src) DJ.autoLoad(false);
  };
})();
