/* BeatForge — outils « pro » : vumètres et loudness, mixeur, MIDI, export avancé,
   sauvegardes automatiques, glisser-déposer, fichiers projet, aide des raccourcis */
(function () {
  'use strict';
  const BF = window.BF, A = BF.A, { $, $$, clamp } = A;
  const dBtxt = (x, d) => isFinite(x) ? (x > 0 ? '+' : '') + x.toFixed(d == null ? 1 : d) : '−∞';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* =================== VUMÈTRE MASTER (crête, RMS, LUFS) =================== */
  // Processeur AudioWorklet : crête, somme des carrés et somme pondérée K, envoyées toutes les 25 ms
  const METER_CODE = `class BFMeter extends AudioWorkletProcessor {
  constructor(o) { super(); const p = o.processorOptions; this.k = p.k; this.sub = p.sub; this.f = [new Float64Array(6), new Float64Array(6)]; this.reset(); }
  reset() { this.n = 0; this.pk = [0, 0]; this.sq = [0, 0]; this.ks = 0; }
  process(inputs) {
    const inp = inputs[0], nch = inp ? Math.min(2, inp.length) : 0, len = nch ? inp[0].length : 128, s1 = this.k[0], s2 = this.k[1];
    for (let i = 0; i < len; i++) {
      for (let c = 0; c < nch; c++) {
        const x = inp[c][i], f = this.f[c], a = x < 0 ? -x : x;
        if (a > this.pk[c]) this.pk[c] = a;
        this.sq[c] += x * x;
        const y = s1.b[0] * x + s1.b[1] * f[0] + s1.b[2] * f[1] - s1.a[0] * f[2] - s1.a[1] * f[3];
        f[1] = f[0]; f[0] = x;
        const z = y - 2 * f[2] + f[3] - s2.a[0] * f[4] - s2.a[1] * f[5];
        f[3] = f[2]; f[2] = y; f[5] = f[4]; f[4] = z;
        this.ks += z * z;
      }
      if (++this.n >= this.sub) { this.port.postMessage({ pk: this.pk, sq: this.sq, k: this.ks, n: this.n }); this.reset(); }
    }
    return true;
  }
}
registerProcessor('bf-meter', BFMeter);`;
  let meterURL = null;
  const meterModule = () => meterURL || (meterURL = URL.createObjectURL(new Blob([METER_CODE], { type: 'text/javascript' })));
  // crée le nœud de mesure sur un contexte (temps réel ou hors-ligne) ; null si AudioWorklet indisponible
  async function makeMeterNode(ctx, onMsg) {
    if (!ctx.audioWorklet || typeof AudioWorkletNode === 'undefined') return null;
    await ctx.audioWorklet.addModule(meterModule());
    const sub = Math.round(ctx.sampleRate / 40);
    const n = new AudioWorkletNode(ctx, 'bf-meter', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1], channelCount: 2, channelCountMode: 'explicit', channelInterpretation: 'speakers', processorOptions: { k: BF.kCoefs(ctx.sampleRate), sub } });
    n.port.onmessage = e => onMsg(e.data);
    n.sub = sub;
    return n;
  }
  A.makeMeterNode = makeMeterNode;

  const MT = { mode: null, node: null, subs: [], segs: [], acc: 0, accN: 0, cnt: 0, segN: 0, pk: [0, 0], bar: [0, 0], rms: [0, 0], hold: 0, clip: false, M: -Infinity, S: -Infinity, I: -Infinity, dirty: true, lastT: 0, lastTxt: 0, an: null };
  A.meter = MT;
  function meterReset() {
    Object.assign(MT, { subs: [], segs: [], acc: 0, accN: 0, cnt: 0, hold: 0, clip: false, M: -Infinity, S: -Infinity, I: -Infinity, dirty: true });
    drawMeterText(true);
  }
  A.meterReset = meterReset;
  const Lk = ms => ms > 0 ? -0.691 + 10 * Math.log10(ms) : -Infinity;
  function onMeterMsg(m) {
    MT.subs.push(m); if (MT.subs.length > 12) MT.subs.shift();
    for (let c = 0; c < 2; c++) MT.pk[c] = Math.max(MT.pk[c], m.pk[c] || 0);
    const mx = Math.max(m.pk[0] || 0, m.pk[1] || 0);
    if (mx > MT.hold) MT.hold = mx;
    if (mx >= 0.9995) MT.clip = true;
    MT.acc += m.k; MT.accN += m.n;
    if (++MT.cnt === 4) {
      MT.segs.push(MT.acc); MT.segN = MT.accN; MT.acc = 0; MT.accN = 0; MT.cnt = 0;
      if (MT.segs.length > 18000) MT.segs.splice(0, MT.segs.length - 18000); // 30 min max
      const sum = k => { let s = 0; for (let j = Math.max(0, MT.segs.length - k); j < MT.segs.length; j++) s += MT.segs[j]; return s / (Math.min(k, MT.segs.length) * MT.segN); };
      MT.M = MT.segs.length >= 4 ? Lk(sum(4)) : -Infinity;
      MT.S = MT.segs.length >= 30 ? Lk(sum(30)) : -Infinity;
      if (MT.segs.length % 10 === 0) MT.I = BF.loudnessFromSegments(MT.segs, MT.segN).integrated;
    }
    let n = 0; const sq = [0, 0];
    for (const s of MT.subs) { n += s.n; sq[0] += s.sq[0]; sq[1] += s.sq[1]; }
    MT.rms = sq.map(v => Math.sqrt(v / Math.max(1, n)));
    // silence prolongé : on ne redessine plus (le worklet continue de mesurer)
    const loud = mx > 1e-6 || MT.rms[0] > 1e-6 || MT.rms[1] > 1e-6;
    if (loud || MT.wasLoud) MT.dirty = true;
    MT.wasLoud = loud;
  }
  A.onMeterMsg = onMeterMsg;
  async function attachMeter() {
    const E = A.E, ctx = A.ctx; if (!E || MT.mode) return;
    MT.mode = 'attente';
    try {
      MT.node = await makeMeterNode(ctx, onMeterMsg);
      if (MT.node) { E.post.connect(MT.node); MT.node.connect(ctx.destination); MT.mode = 'worklet'; return; }
    } catch (e) { console.warn('vumètre AudioWorklet indisponible', e); }
    // secours : analyseurs (crête + RMS, pas de LUFS)
    const sp = ctx.createChannelSplitter(2); E.post.connect(sp);
    MT.an = [0, 1].map(c => { const a = ctx.createAnalyser(); a.fftSize = 2048; sp.connect(a, c); return a; });
    MT.buf = new Float32Array(2048); MT.mode = 'analyseur';
  }
  const cv = $('#meterCv'), mg = cv && cv.getContext('2d');
  function drawMeter(now) {
    if (!mg) return;
    const dt = Math.min(0.1, (now - (MT.lastT || now)) / 1000); MT.lastT = now;
    let active = false;
    for (let c = 0; c < 2; c++) {
      const target = MT.pk[c]; MT.pk[c] = 0;
      MT.bar[c] = Math.max(target, MT.bar[c] * Math.pow(10, -dt * 1.2)); // retombée ≈ 24 dB/s
      if (MT.bar[c] > 0.002) active = true;
    }
    if (!active && !MT.dirty) return;
    MT.dirty = false;
    const r = cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = Math.max(1, Math.round(r.width * dpr)), H = Math.max(1, Math.round(r.height * dpr));
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    mg.clearRect(0, 0, W, H);
    const x = db => clamp((db + 48) / 48, 0, 1) * W, bh = H * 0.36, gap = H * 0.1;
    for (let c = 0; c < 2; c++) {
      const y = gap + c * (bh + gap * 0.8);
      mg.fillStyle = 'rgba(255,255,255,.06)'; mg.fillRect(0, y, W, bh);
      const g = mg.createLinearGradient(0, 0, W, 0);
      g.addColorStop(0, '#7c3aed'); g.addColorStop(0.72, '#22d3ee'); g.addColorStop(0.87, '#fbbf24'); g.addColorStop(1, '#f43f5e');
      mg.fillStyle = g; mg.globalAlpha = 0.45; mg.fillRect(0, y, x(BF.dB(MT.bar[c])), bh);
      mg.globalAlpha = 1; mg.fillRect(0, y + bh * 0.25, x(BF.dB(MT.rms[c] * Math.SQRT2)), bh * 0.5);
    }
    mg.fillStyle = 'rgba(255,255,255,.35)';
    for (const d of [-36, -24, -12, -6, -3]) mg.fillRect(x(d), 0, Math.max(1, dpr), H);
    if (MT.clip) { mg.fillStyle = '#f43f5e'; mg.fillRect(W - 4 * dpr, 0, 4 * dpr, H); }
    if (!active) MT.rms = [0, 0];
  }
  function drawMeterText(force) {
    const now = performance.now(); if (!force && now - MT.lastTxt < 250) return; MT.lastTxt = now;
    const set = (id, v) => { const el = document.getElementById(id); if (el && el.textContent !== v) el.textContent = v; };
    const lufs = MT.mode === 'analyseur' ? '—' : dBtxt(MT.M);
    set('mLufs', lufs); set('mInt', MT.mode === 'analyseur' ? '—' : dBtxt(MT.I));
    set('mxM', dBtxt(MT.M)); set('mxS', dBtxt(MT.S)); set('mxI', dBtxt(MT.I)); set('mxPk', dBtxt(BF.dB(MT.hold))); set('mxRms', dBtxt(BF.dB(Math.max(MT.rms[0], MT.rms[1]) * Math.SQRT2)));
    const mb = $('#meter'); if (mb) mb.classList.toggle('clip', MT.clip);
  }
  function analyserPoll() {
    if (!MT.an || !A.ctx || A.ctx.state !== 'running') return;
    const pk = [0, 0], sq = [0, 0];
    MT.an.forEach((a, c) => { a.getFloatTimeDomainData(MT.buf); for (let i = 0; i < MT.buf.length; i++) { const v = MT.buf[i], ab = Math.abs(v); if (ab > pk[c]) pk[c] = ab; sq[c] += v * v; } });
    if (pk[0] + pk[1] < 1e-5 && !MT.dirty) return;
    onMeterMsg({ pk, sq, k: 0, n: MT.buf.length });
  }
  $('#meter') && $('#meter').addEventListener('click', () => { meterReset(); A.toast('Vumètre remis à zéro (crête, clip, loudness intégré)'); });
  A.onTransport(kind => { if (kind === 'start') meterReset(); });

  /* =================== MIXEUR =================== */
  const mixer = $('#mixer');
  const nomPiste = i => i === 10 ? 'Synthé' : i === 11 ? 'Basse' : A.trackName(i, false);
  const colPiste = i => i === 10 ? BF.SYNTH_COL : i === 11 ? BF.BASS_COL : BF.TRACKS[i].col;
  const panTxt = p => Math.abs(p) < 0.05 ? 'C' : (p < 0 ? 'G' : 'D') + Math.round(Math.abs(p) * 100);
  const volTxt = v => dBtxt(BF.dB(v)) + ' dB';
  const SW_OPTS = [null, 0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60];
  function swOptions(cur) {
    const list = SW_OPTS.slice(); if (cur != null && !list.includes(cur)) list.push(cur);
    return list.sort((a, b) => (a == null ? -1 : a) - (b == null ? -1 : b)).map(v => `<option value="${v == null ? '' : v}"${v === cur ? ' selected' : ''}>${A.swTxt(v)}</option>`).join('');
  }
  function stripVide(i) {
    const P = A.curPat(), n = A.st.steps;
    return i < 10 ? !P.d[i].slice(0, n).some(v => v) : !P[i === 10 ? 'm' : 'b'].slice(0, n).some(v => v);
  }
  function buildMixer() {
    if (!mixer) return;
    const st = A.st;
    let h = '';
    for (let i = 0; i < 12; i++) {
      const m = st.mix[i], nom = esc(nomPiste(i)), rv = A.sendVal(m, i, 'rv'), dl = A.sendVal(m, i, 'dl');
      h += `<div class="mx-strip${stripVide(i) ? ' vide' : ''}" data-i="${i}" style="--c:${colPiste(i)}">
        <button class="mx-nom" data-a="ouvrir" title="${i < 10 ? 'Réglages et son perso de la piste' : 'Ouvrir l\'onglet Mélodie'}">${nom}</button>
        <div class="mx-mid"><div class="mx-meter" aria-hidden="true"><i></i></div>
          <input type="range" class="mx-fader" min="0" max="1" step="0.01" value="${m.v}" data-a="v" aria-label="Volume ${nom}"></div>
        <b class="mx-db">${volTxt(m.v)}</b>
        <label class="mx-row"><span>Pan <em>${panTxt(m.pan || 0)}</em></span><input type="range" min="-1" max="1" step="0.05" value="${m.pan || 0}" data-a="pan" aria-label="Panoramique ${nom}"></label>
        <label class="mx-row"><span>Réverb <em>${Math.round(rv * 100)}</em></span><input type="range" min="0" max="1" step="0.01" value="${rv}" data-a="rv" aria-label="Envoi réverb ${nom}"></label>
        <label class="mx-row"><span>Écho <em>${Math.round(dl * 100)}</em></span><input type="range" min="0" max="1" step="0.01" value="${dl}" data-a="dl" aria-label="Envoi écho ${nom}"></label>
        <label class="mx-row"><span>Swing</span><select data-a="sw" aria-label="Swing de ${nom}">${swOptions(m.sw)}</select></label>
        <div class="mx-ms"><button class="m${m.m ? ' on' : ''}" data-a="m" aria-pressed="${!!m.m}" aria-label="Muet ${nom}">M</button><button class="s${m.s ? ' on' : ''}" data-a="s" aria-pressed="${!!m.s}" aria-label="Solo ${nom}">S</button></div>
        <small class="mx-vide">vide</small>
      </div>`;
    }
    h += `<div class="mx-strip master" style="--c:#f472b6">
      <div class="mx-nom">Master</div>
      <div class="mx-mid"><div class="mx-meter l" aria-hidden="true"><i></i></div><div class="mx-meter r" aria-hidden="true"><i></i></div>
        <input type="range" class="mx-fader" min="0" max="1" step="0.01" value="${st.vol}" data-a="vol" aria-label="Volume master"></div>
      <b class="mx-db">${volTxt(st.vol * 1.12)}</b>
      <dl class="mx-loud"><dt>Instantané</dt><dd id="mxM">—</dd><dt>Court terme</dt><dd id="mxS">—</dd><dt>Intégré</dt><dd id="mxI">—</dd><dt>Crête max</dt><dd id="mxPk">—</dd><dt>RMS</dt><dd id="mxRms">—</dd></dl>
      <label class="check mini"><input type="checkbox" data-a="lim" ${st.lim !== 0 ? 'checked' : ''}> Limiteur</label>
      <button class="chip" data-a="raz">Remettre à zéro</button>
    </div>`;
    mixer.innerHTML = h;
    drawMeterText(true);
  }
  A.buildMixer = buildMixer;
  let mxTouched = false;
  if (mixer) {
    const touch = () => { if (!mxTouched) { A.pushUndo(); mxTouched = true; } };
    mixer.addEventListener('pointerdown', () => { mxTouched = false; });
    mixer.addEventListener('keydown', () => { mxTouched = false; });
    mixer.addEventListener('input', e => {
      const a = e.target.dataset.a, strip = e.target.closest('.mx-strip'); if (!a || !strip) return;
      const st = A.st, val = +e.target.value;
      if (a === 'vol') { touch(); st.vol = val; A.applyMix(); strip.querySelector('.mx-db').textContent = volTxt(val * 1.12); if (A.knobs.vol) A.knobs.vol.set(val); return; }
      const i = +strip.dataset.i, m = st.mix[i], em = e.target.parentElement.querySelector('em');
      touch();
      if (a === 'v') { m.v = val; strip.querySelector('.mx-db').textContent = volTxt(val); }
      if (a === 'pan') { m.pan = Math.abs(val) < 0.05 ? 0 : val; if (em) em.textContent = panTxt(m.pan); }
      if (a === 'rv' || a === 'dl') { m[a] = val; if (em) em.textContent = Math.round(val * 100); }
      A.applyMix();
      if (i >= 10 && a === 'v') A.renderMelHead();
    });
    mixer.addEventListener('change', e => {
      const a = e.target.dataset.a, strip = e.target.closest('.mx-strip'); if (!a || !strip) return;
      if (a === 'sw') { A.pushUndo(); const v = e.target.value; A.st.mix[+strip.dataset.i].sw = v === '' ? null : +v; A.scheduleSave(); e.target.blur(); }
      if (a === 'lim') { A.pushUndo(); A.st.lim = e.target.checked ? 1 : 0; if (A.E) A.E.setLimiter(!!A.st.lim); A.scheduleSave(); A.toast(A.st.lim ? 'Limiteur master activé' : 'Limiteur master coupé : attention à la saturation'); }
    });
    mixer.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      const a = b.dataset.a, strip = b.closest('.mx-strip'); if (!a) return;
      if (a === 'raz') { meterReset(); return; }
      const i = +strip.dataset.i, m = A.st.mix[i];
      if (a === 'm' || a === 's') {
        A.pushUndo(); m[a] = m[a] ? 0 : 1; A.applyMix(); A.renderDrum(); A.renderMelHead();
        mixer.querySelectorAll('.mx-strip').forEach(s => { const j = +s.dataset.i; if (isNaN(j)) return; const mm = A.st.mix[j]; ['m', 's'].forEach(k => { const bb = s.querySelector(`[data-a="${k}"]`); bb.classList.toggle('on', !!mm[k]); bb.setAttribute('aria-pressed', !!mm[k]); }); });
      }
      if (a === 'ouvrir') { if (i < 10) A.openTrackSheet(i); else { A.ui.inst = i === 10 ? 'm' : 'b'; A.setVue('melodie'); A.renderMelHead(); A.buildRoll(); } }
    });
  }
  const mxFloor = new Array(13).fill(0), mxShown = new Array(14).fill(-1);
  function drawMixerMeters() {
    if (A.ui.vue !== 'mixeur' || !A.E || !mixer) return;
    const E = A.E; E.stripMeters();
    const strips = mixer.querySelectorAll('.mx-strip');
    if (!A.ctx || A.ctx.state !== 'running') return;
    const put = (k, el, v) => { const p = Math.round(clamp((BF.dB(v) + 48) / 48, 0, 1) * 200); if (el && p !== mxShown[k]) { mxShown[k] = p; el.style.height = (p / 2) + '%'; } };
    for (let i = 0; i < 12; i++) {
      mxFloor[i] = Math.max(E.stripLevel(i), mxFloor[i] * 0.86);
      put(i, strips[i] && strips[i].querySelector('.mx-meter i'), mxFloor[i]);
    }
    const ms = strips[12]; if (ms) { const b = ms.querySelectorAll('.mx-meter i'); put(12, b[0], MT.bar[0]); put(13, b[1], MT.bar[1]); }
  }

  A.onFrame(now => {
    if (A.E && !MT.mode) attachMeter();
    if (MT.mode === 'analyseur') analyserPoll();
    drawMeter(now);
    if (MT.mode) drawMeterText(false);
    drawMixerMeters();
  });

  /* =================== MIDI (entrée, horloge, sortie) =================== */
  const LS_MIDI = 'beatforge.midi';
  const MIDI = Object.assign({ on: false, follow: false, send: false, inId: '', outId: '' }, A.lsGet(LS_MIDI, {}));
  MIDI.access = null; MIDI.clocks = []; MIDI.activity = 0;
  const saveMidi = () => A.lsSet(LS_MIDI, { on: MIDI.on, follow: MIDI.follow, send: MIDI.send, inId: MIDI.inId, outId: MIDI.outId });
  // General MIDI (canal 10) -> pistes de batterie
  const GM_IN = { 35: 0, 36: 0, 38: 1, 40: 1, 39: 2, 42: 3, 44: 3, 46: 4, 41: 5, 43: 5, 45: 5, 47: 6, 48: 6, 50: 6, 37: 7, 56: 8, 54: 8, 69: 8, 70: 8, 75: 7, 34: 9, 33: 9 };
  const GM_CRASH = [49, 52, 55, 57];
  // note MIDI -> rangée de la gamme la plus proche (en dessous ou égale) : impossible de jouer faux
  function rowFor(which, note) {
    const R = BF.rowsFor(A.st, which);
    let best = 0, bd = 1e9;
    for (let r = 0; r < R; r++) { const m = BF.midiFor(A.st, which, r); for (const o of [-24, -12, 0, 12, 24]) { const d = note - (m + o); if (d >= 0 && d < bd) { bd = d; best = r; } } }
    return best;
  }
  A.rowFor = rowFor;
  function midiMessage(data, ts) {
    const [st0, d1, d2] = data, cmd = st0 & 0xf0, ch = st0 & 0x0f;
    MIDI.activity = performance.now();
    if (st0 === 0xf8) { if (MIDI.follow) clockTick(ts == null ? performance.now() : ts); return; }
    if (st0 === 0xfa || st0 === 0xfb) { if (MIDI.follow) { MIDI.clocks.length = 0; if (st0 === 0xfa && A.pl.on) A.stop(); if (!A.pl.on) A.start(); } return; }
    if (st0 === 0xfc) { if (MIDI.follow && A.pl.on) A.stop(); return; }
    if (cmd === 0x90 && d2 > 0) {
      const vel = d2 / 127, id = 'midi' + ch + '-' + d1, ui = A.ui;
      if (ch === 9) {
        if (GM_CRASH.includes(d1)) { if (A.ensureAudio()) A.E.crash(A.ctx.currentTime + 0.003, vel); return; }
        if (GM_IN[d1] != null) A.hitTrack(GM_IN[d1], vel);
        return;
      }
      const melo = ui.vue === 'melodie' || (ui.vue === 'pads' && ui.banque === 'notes');
      if (!melo && d1 >= 36 && d1 < 48) { A.padDown(A.PAD_DEG[d1 - 36], id, vel); return; }
      const which = ui.vue === 'pads' ? ui.cible : ui.inst, r = rowFor(which, d1);
      A.noteDown(id, which, r, ui.vue === 'melodie' ? $(`#clavier .touche[data-r="${r}"]`) : null, 0.25 + vel * 0.75);
      return;
    }
    if (cmd === 0x80 || (cmd === 0x90 && d2 === 0)) { A.noteUp('midi' + ch + '-' + d1); return; }
    if (cmd === 0xb0) {
      if (d1 === 1 || d1 === 74) { A.st.fx.fx = d2 / 127; if (A.E) A.E.setFilter(A.st.fx.fx, A.st.fx.fy); A.placePuck(); }
      else if (d1 === 71) { A.st.fx.fy = d2 / 127; if (A.E) A.E.setFilter(A.st.fx.fx, A.st.fx.fy); A.placePuck(); }
      else if (d1 === 7) { A.st.vol = d2 / 127; A.applyMix(); if (A.knobs.vol) A.knobs.vol.set(A.st.vol); }
      else if (d1 === 123 || d1 === 120) for (const k of [...A.held.keys()]) A.noteUp(k);
    }
  }
  A.midiMessage = midiMessage; A.midi = MIDI;
  function clockTick(ts) {
    const c = MIDI.clocks; c.push(ts); if (c.length > 49) c.shift();
    if (c.length >= 25 && c.length % 6 === 1) {
      const per = (c[c.length - 1] - c[0]) / (c.length - 1), bpm = Math.round(60000 / (per * 24));
      if (bpm >= 50 && bpm <= 200 && bpm !== A.st.bpm) A.setBpm(bpm);
    }
  }
  // horloge sortante : 6 impulsions par double-croche, horodatées sur l'horloge audio
  function perfAt(t) {
    const ctx = A.ctx; if (!ctx) return performance.now();
    if (ctx.getOutputTimestamp) { const o = ctx.getOutputTimestamp(); if (o.contextTime != null && o.performanceTime) return o.performanceTime + (t - o.contextTime) * 1000; }
    return performance.now() + (t - ctx.currentTime) * 1000;
  }
  function outputs() { if (!MIDI.access) return []; const o = [...MIDI.access.outputs.values()]; return MIDI.outId ? o.filter(x => x.id === MIDI.outId) : o; }
  A.onSchedule((t, sd) => { if (!MIDI.send) return; for (const o of outputs()) for (let k = 0; k < 6; k++) try { o.send([0xf8], perfAt(t + k * sd / 6)); } catch (e) { } });
  A.onTransport((kind, t) => { if (!MIDI.send) return; for (const o of outputs()) try { o.send([kind === 'start' ? 0xfa : 0xfc], kind === 'start' ? perfAt(t) : undefined); } catch (e) { } });
  function bindInputs() {
    if (!MIDI.access) return;
    for (const inp of MIDI.access.inputs.values()) inp.onmidimessage = (!MIDI.inId || inp.id === MIDI.inId) ? e => midiMessage(e.data, e.timeStamp) : null;
  }
  async function enableMidi(silent) {
    if (!navigator.requestMIDIAccess) { if (!silent) A.toast('Ce navigateur ne gère pas le MIDI (essaie Chrome ou Edge)'); return false; }
    try {
      MIDI.access = await navigator.requestMIDIAccess({ sysex: false });
      MIDI.access.onstatechange = () => { bindInputs(); renderMidi(); };
      MIDI.on = true; saveMidi(); bindInputs(); renderMidi();
      if (!silent) { const n = MIDI.access.inputs.size; A.toast(n ? `🎹 MIDI activé : ${n} appareil${n > 1 ? 's' : ''} en entrée` : '🎹 MIDI activé : branche un clavier ou des pads'); }
      return true;
    } catch (e) { if (!silent) A.toast('Accès MIDI refusé ou impossible'); MIDI.on = false; saveMidi(); renderMidi(); return false; }
  }
  A.enableMidi = enableMidi;
  function renderMidi() {
    const box = $('#midiBox'); if (!box) return;
    const ins = MIDI.access ? [...MIDI.access.inputs.values()] : [], outs = MIDI.access ? [...MIDI.access.outputs.values()] : [];
    const opt = (list, cur, tous) => `<option value="">${tous}</option>` + list.map(d => `<option value="${esc(d.id)}"${d.id === cur ? ' selected' : ''}>${esc(d.name || 'Appareil')}</option>`).join('');
    box.innerHTML = !MIDI.access ? `<div class="rangee"><button class="chip plein" data-a="midiOn">🎹 Activer le MIDI</button><span class="petit">${navigator.requestMIDIAccess ? 'Joue les pads et la mélodie avec un clavier ou des pads MIDI.' : 'Non disponible sur ce navigateur (essaie Chrome ou Edge sur ordinateur).'}</span></div>`
      : `<div class="rangee"><label class="sel"><span>Entrée</span><select data-a="in">${opt(ins, MIDI.inId, ins.length ? 'Toutes' : 'Aucun appareil')}</select></label>
         <label class="sel"><span>Sortie</span><select data-a="out">${opt(outs, MIDI.outId, outs.length ? 'Toutes' : 'Aucune')}</select></label><i class="midi-led" id="midiLed" title="Activité MIDI"></i></div>
         <label class="check"><input type="checkbox" data-a="follow" ${MIDI.follow ? 'checked' : ''}> Suivre l'horloge MIDI externe (tempo, lecture, stop)</label>
         <label class="check"><input type="checkbox" data-a="send" ${MIDI.send ? 'checked' : ''}> Envoyer l'horloge MIDI (synchronise une boîte à rythmes, un séquenceur…)</label>
         <p class="petit">Canal 10 : batterie General MIDI (36 kick, 38 caisse, 42 charley…). Autres canaux : notes 36 à 47 = les 12 pads, sinon la mélodie (toujours dans la gamme). Molette (CC1) = filtre DJ, CC7 = volume.</p>`;
  }
  const midiBox = $('#midiBox');
  if (midiBox) {
    midiBox.addEventListener('click', e => { const b = e.target.closest('[data-a="midiOn"]'); if (b) enableMidi(false); });
    midiBox.addEventListener('change', e => {
      const a = e.target.dataset.a;
      if (a === 'in') { MIDI.inId = e.target.value; bindInputs(); }
      if (a === 'out') MIDI.outId = e.target.value;
      if (a === 'follow') { MIDI.follow = e.target.checked; MIDI.clocks.length = 0; }
      if (a === 'send') MIDI.send = e.target.checked;
      saveMidi();
    });
  }
  A.onFrame(now => { const led = document.getElementById('midiLed'); if (led) led.classList.toggle('on', now - MIDI.activity < 120); });

  /* =================== FENÊTRE D'EXPORT =================== */
  const LS_EXP = 'beatforge.export';
  const expOpts = Object.assign({ bits: 24, sr: 48000, scope: 'auto' }, A.lsGet(LS_EXP, {}));
  A.expOpts = expOpts;
  let lastExp = null;
  function openExport() {
    const st = A.st, songTxt = st.song && st.chain.length ? `la chanson (${A.expandChain(st).length} mesures)` : `le motif ${A.LETTRES[st.cur]} ×4`;
    const radio = (name, val, txt, cur) => `<label class="radio"><input type="radio" name="${name}" value="${val}" ${String(cur) === String(val) ? 'checked' : ''}><span>${txt}</span></label>`;
    const c = A.openSheet('Exporter', '#22d3ee', `
      <div class="exp-grille">
        <fieldset><legend>Format WAV</legend>${radio('bits', 16, '16 bits <small>(dither, CD)</small>', expOpts.bits)}${radio('bits', 24, '24 bits <small>(studio)</small>', expOpts.bits)}${radio('bits', 32, '32 bits flottant <small>(mixage)</small>', expOpts.bits)}</fieldset>
        <fieldset><legend>Fréquence</legend>${radio('sr', 44100, '44,1 kHz', expOpts.sr)}${radio('sr', 48000, '48 kHz <small>(vidéo)</small>', expOpts.sr)}</fieldset>
        <fieldset><legend>Contenu</legend>${radio('scope', 'auto', 'Ce qui est joué : ' + songTxt, expOpts.scope)}${radio('scope', 'motif', 'Le motif ' + A.LETTRES[st.cur] + ' ×4', expOpts.scope)}</fieldset>
      </div>
      <div class="rangee">
        <button class="chip plein" data-a="wav">🎧 WAV (mix)</button>
        <button class="chip" data-a="stems">📦 Stems (ZIP)</button>
        <button class="chip" data-a="midi">🎹 MIDI (.mid)</button>
        <button class="chip" data-a="projet">💾 Projet (.json)</button>
      </div>
      <p class="petit" id="expRes">${lastExp ? resTxt(lastExp) : 'Le mix passe par le limiteur master (si activé). Les stems sont sans limiteur ni normalisation, une piste par fichier. Le loudness est mesuré à la norme EBU R128.'}</p>`);
    c.onchange = e => { const t = e.target; if (t.name) { expOpts[t.name] = t.name === 'scope' ? t.value : +t.value; A.lsSet(LS_EXP, expOpts); } };
    c.onclick = async e => {
      const b = e.target.closest('button'); if (!b) return;
      const a = b.dataset.a;
      if (a === 'wav') { b.disabled = true; const r = await A.exportWav(expOpts); b.disabled = false; if (r) { lastExp = Object.assign({ fmt: A.fmtTxt(expOpts) }, r); const el = $('#expRes'); if (el) el.textContent = resTxt(lastExp); } }
      if (a === 'stems') { b.disabled = true; await A.exportStems(expOpts); b.disabled = false; }
      if (a === 'midi') A.exportMidi(expOpts);
      if (a === 'projet') exportProject();
    };
  }
  const resTxt = r => `Dernier export (${r.fmt}) : ${Math.floor(r.dur / 60)}:${String(Math.round(r.dur % 60)).padStart(2, '0')} · loudness intégré ${dBtxt(r.lufs)} LUFS · court terme max ${dBtxt(r.shortMax)} LUFS · crête ${dBtxt(r.peak)} dBFS · ${(r.size / 1048576).toFixed(1)} Mo`;
  A.openExport = openExport;
  ['#exporter', '#exportStems'].forEach(s => { const b = $(s); if (b) b.onclick = openExport; });
  const bMidi = $('#exportMidi'); if (bMidi) bMidi.onclick = () => A.exportMidi(expOpts);

  /* =================== FICHIERS PROJET =================== */
  function exportProject() {
    const data = { app: 'BeatForge', format: 1, date: new Date().toISOString(), etat: A.st };
    A.download(new Blob([JSON.stringify(data)], { type: 'application/json' }), A.slug(A.st.nom) + '.beatforge.json');
    A.toast('💾 Projet exporté (fichier .json, sans les sons enregistrés au micro)');
  }
  A.exportProject = exportProject;
  async function openProjectFile(file) {
    const txt = await file.text();
    let o; try { o = JSON.parse(txt); } catch (e) { A.toast('Ce fichier n\'est pas un projet BeatForge'); return false; }
    const etat = o && o.app === 'BeatForge' ? o.etat : o;
    if (!etat || typeof etat !== 'object' || !Array.isArray(etat.pats)) { A.toast('Ce fichier n\'est pas un projet BeatForge'); return false; }
    A.pushUndo(); if (A.pl.on) A.stop();
    A.setState(A.sanitize(etat));
    A.toast('📂 Projet « ' + A.st.nom + ' » ouvert');
    return true;
  }
  A.openProjectFile = openProjectFile;
  const isAudio = f => /^audio\//.test(f.type) || /\.(wav|mp3|ogg|oga|flac|m4a|aac|aif|aiff|webm|opus)$/i.test(f.name);
  const isProject = f => /\.json$/i.test(f.name) || f.type === 'application/json';
  async function assignFiles(files, t0) {
    let t = t0, n = 0;
    for (const f of files) {
      if (t > 9) break;
      if (f.size > 8 * 1048576) { A.toast(f.name + ' : trop gros (8 Mo max)'); continue; }
      try { await A.assignSample(t, await f.arrayBuffer(), f.name.replace(/\.[^.]+$/, '').slice(0, 24) || 'Son'); n++; t++; }
      catch (e) { A.toast(f.name + ' : fichier audio illisible'); }
    }
    if (n) { A.ui.selT = t0; A.renderVelLane(); A.toast(n > 1 ? `🎤 ${n} sons placés à partir de ${A.trackName(t0, true)}` : `🎤 « ${A.trackName(t0, true)} » remplacé par ton son`); }
    return n;
  }
  A.assignFiles = assignFiles;
  function importFile() {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json,audio/*'; inp.multiple = true;
    inp.onchange = async () => {
      const files = [...(inp.files || [])]; if (!files.length) return;
      const proj = files.find(isProject);
      if (proj) await openProjectFile(proj);
      else await assignFiles(files.filter(isAudio), A.ui.selT || 0);
    };
    inp.click();
  }
  A.importFile = importFile;
  const bOuvrir = $('#ouvrirFichier'); if (bOuvrir) bOuvrir.onclick = importFile;
  const bExpProj = $('#exporterProjet'); if (bExpProj) bExpProj.onclick = exportProject;

  /* =================== GLISSER-DÉPOSER =================== */
  const dropEl = $('#depot');
  let dragDepth = 0;
  function dropTarget(x, y) {
    const el = document.elementFromPoint(x, y); if (!el || !el.closest) return null;
    const row = el.closest('#gridD .row'); if (row) { const l = row.querySelector('.lbl'); return l ? { t: +l.dataset.t, el: row } : null; }
    const pad = el.closest('#pads .pad'); if (pad && /^t\d$/.test(pad.dataset.k || '')) return { t: +pad.dataset.k.slice(1), el: pad };
    const strip = el.closest('.mx-strip'); if (strip && +strip.dataset.i < 10) return { t: +strip.dataset.i, el: strip };
    return null;
  }
  let lastTarget = null;
  const hasFiles = e => e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files');
  function markTarget(tg) { if (lastTarget && lastTarget !== (tg && tg.el)) lastTarget.classList.remove('drop-cible'); lastTarget = tg ? tg.el : null; if (lastTarget) lastTarget.classList.add('drop-cible'); }
  document.addEventListener('dragenter', e => { if (!hasFiles(e)) return; e.preventDefault(); dragDepth++; if (dropEl) dropEl.hidden = false; });
  document.addEventListener('dragover', e => { if (!hasFiles(e)) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; markTarget(dropTarget(e.clientX, e.clientY)); });
  document.addEventListener('dragleave', e => { if (!hasFiles(e)) return; if (--dragDepth <= 0) { dragDepth = 0; if (dropEl) dropEl.hidden = true; markTarget(null); } });
  document.addEventListener('drop', async e => {
    if (!e.dataTransfer || !e.dataTransfer.files || !e.dataTransfer.files.length) return;
    e.preventDefault(); dragDepth = 0; if (dropEl) dropEl.hidden = true;
    const tg = dropTarget(e.clientX, e.clientY); markTarget(null);
    const files = [...e.dataTransfer.files], proj = files.find(isProject), audio = files.filter(isAudio);
    if (proj) { await openProjectFile(proj); return; }
    if (!audio.length) { A.toast('Dépose un fichier audio (WAV, MP3…) ou un projet .json'); return; }
    const t = tg ? tg.t : (A.ui.selT || 0);
    if (!tg) A.toast('Astuce : dépose le son directement sur une ligne de la batterie');
    await assignFiles(audio, t);
  });

  /* =================== SAUVEGARDES AUTOMATIQUES =================== */
  const AUTO_MAX = 12, AUTO_MS = 60000;
  let autoSeen = 0, autoBusy = false;
  async function autoSnapshot(force) {
    if (!A.idbAuto || autoBusy) return false;
    if (!force && (A.changes || 0) === autoSeen) return false;
    autoBusy = true;
    try {
      autoSeen = A.changes || 0;
      await A.idbAuto.put({ id: Date.now(), nom: A.st.nom, etat: JSON.parse(JSON.stringify(A.st)) });
      const list = await A.idbAuto.list();
      for (const r of list.slice(AUTO_MAX)) await A.idbAuto.del(r.id);
      renderAuto(list.slice(0, AUTO_MAX));
      return true;
    } catch (e) { return false; } finally { autoBusy = false; }
  }
  A.autoSnapshot = autoSnapshot;
  setInterval(() => autoSnapshot(false), AUTO_MS);
  document.addEventListener('visibilitychange', () => { if (document.hidden) autoSnapshot(false); });
  let failWarned = false;
  A.onSaveFail = () => { autoSnapshot(true); if (!failWarned) { failWarned = true; A.toast('Stockage local plein : ta session est gardée dans la base du navigateur'); } };
  async function renderAuto(list) {
    const ul = $('#listeAuto'); if (!ul) return;
    try { list = list || (A.idbAuto ? await A.idbAuto.list() : []); } catch (e) { list = []; }
    ul.innerHTML = '';
    if (!list.length) { ul.innerHTML = '<li class="petit">Rien pour l\'instant : une copie de ton beat est faite automatiquement chaque minute où tu le modifies.</li>'; return; }
    for (const r of list.slice(0, AUTO_MAX)) {
      const li = document.createElement('li');
      li.innerHTML = '<span class="pn"><b></b><small></small></span><button class="chip" data-a="restaurer">Restaurer</button>';
      li.querySelector('b').textContent = r.nom || 'Sans nom';
      li.querySelector('small').textContent = new Date(r.id).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'medium' });
      li.querySelector('button').onclick = () => { A.pushUndo(); if (A.pl.on) A.stop(); A.setState(A.sanitize(r.etat)); A.toast('Version de ' + new Date(r.id).toLocaleTimeString('fr-FR') + ' restaurée (Ctrl+Z pour revenir)'); };
      ul.appendChild(li);
    }
  }
  A.renderAuto = renderAuto;

  /* =================== AIDE DES RACCOURCIS =================== */
  // touches : « Ctrl+Z » = combinaison ; « A Z E R » = touches séparées ; « / » et « … » restent du texte
  const K = s => s.split(' ').map(tok => tok === '/' || tok === '…' || tok === 'ou' ? tok : tok.split('+').map(x => `<kbd>${x}</kbd>`).join('+')).join(' ');
  const SHORTCUTS = [
    ['Lecture & navigation', [['Espace', 'Lecture / stop'], ['1 … 8', 'Choisir le motif A … H'], ['Page↑ / Page↓', 'Motif précédent / suivant'], ['Alt+1 … Alt+6', 'Batterie, Mélodie, Pads, Mixeur, Projet, Effets'], ['T', 'Taper le tempo'], ['Pavé+ / Pavé−', 'Tempo ±1 (avec Maj : ±10)'], ['?', 'Cette aide'], ['Échap', 'Fermer']]],
    ['Grilles (batterie et mélodie)', [['← → ↑ ↓', 'Déplacer le curseur'], ['Entrée', 'Poser / enlever'], ['Maj+Entrée', 'Accent (batterie)'], ['Suppr', 'Effacer le pas'], ['Maj+↑ / Maj+↓', 'Vélocité du pas ±8'], ['Maj+← / Maj+→', 'Décaler la piste d\'un pas'], ['Maj+Molette', 'Vélocité de la case sous la souris']]],
    ['Édition', [['Ctrl+Z', 'Annuler'], ['Ctrl+Y ou Ctrl+Maj+Z', 'Rétablir'], ['Ctrl+C', 'Copier le motif'], ['Ctrl+X', 'Couper le motif'], ['Ctrl+V', 'Coller'], ['Ctrl+Maj+C', 'Copier la piste (ou la mélodie)'], ['Ctrl+D', 'Dupliquer le motif vers un motif libre']]],
    ['Fichiers', [['Ctrl+S', 'Sauvegarder le projet'], ['Ctrl+E', 'Exporter (WAV, stems, MIDI)'], ['Ctrl+O', 'Ouvrir un projet ou un son']]],
    ['Jouer', [['A Z E R', 'Pads du haut (AZERTY)'], ['Q S D F', 'Pads du milieu'], ['W X C V', 'Pads du bas'], ['W X C … Q S D …', 'Notes (onglet Mélodie)']]]
  ];
  function openShortcuts() {
    A.openSheet('Raccourcis clavier', '#a855f7', `<div class="aide-grille raccourcis">${SHORTCUTS.map(([titre, list]) => `<section><h4>${titre}</h4><table>${list.map(([k, d]) => `<tr><th>${K(k)}</th><td>${d}</td></tr>`).join('')}</table></section>`).join('')}</div>
      <p class="petit">Sur Mac, <kbd>Cmd</kbd> remplace <kbd>Ctrl</kbd>. Glisse un fichier audio sur une ligne de la batterie pour remplacer son son, ou un projet .json n'importe où. Un clavier ou des pads MIDI jouent aussi les pads et les notes (onglet Projet → MIDI).</p>`, true);
  }
  A.openShortcuts = openShortcuts;

  /* =================== VUES & DÉMARRAGE =================== */
  A.onVue = v => { if (v === 'mixeur') { buildMixer(); if (A.E) A.E.stripMeters(); } if (v === 'projet') renderAuto(); };
  A.afterRender = () => { if (A.ui.vue === 'mixeur') buildMixer(); renderMidi(); };
  A.onStep((ev) => { if (A.ui.vue === 'mixeur' && ev.s === 0 && mixer) mixer.querySelectorAll('.mx-strip[data-i]').forEach(s => s.classList.toggle('vide', stripVide(+s.dataset.i))); });
  const oldAfterInit = A.afterInit;
  A.afterInit = () => {
    if (oldAfterInit) oldAfterInit();
    if (A.restored && !A.params.has('test') && !A.params.has('selftest')) { const p = $('#acc-restaure'); if (p) p.hidden = false; }
    renderMidi(); renderAuto();
    if (MIDI.on && navigator.requestMIDIAccess && navigator.permissions && navigator.permissions.query) {
      navigator.permissions.query({ name: 'midi' }).then(r => { if (r.state === 'granted') enableMidi(true); }).catch(() => { });
    }
    if (A.params.has('raccourcis')) openShortcuts();
    if (A.params.has('export')) openExport();
  };
})();
BF.A.init();
