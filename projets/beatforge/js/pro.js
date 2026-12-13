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
  const isVmus = f => /\.vmus$/i.test(f.name);
  // morceau .vmus (Morceau Vaelkor, voir commun/morceau.js) : BeatForge en prend la batterie (et le style)
  async function openVmus(f) {
    try {
      if (!window.Morceau) throw new Error('lecteur de morceaux absent');
      const v = window.Morceau.lire(await f.text());
      if (!v.batterie) { A.toast(`« ${v.titre} » n'a pas de batterie : ouvre-le dans Partition Code ou dans Studio`); return; }
      A.pushUndo(); if (A.pl.on) A.stop();
      const st = A.st;                       // page blanche : sinon l'import garde la mélodie et la basse du beat actuel
      st.pats = st.pats.map(() => A.emptyPat()); st.song = false; st.chain = [{ p: 0, n: 1 }]; st.cur = 0; st.steps = 16;
      if (v.kit && BF.KITS[v.kit]) st.kit = v.kit;
      await A.recevoirNotes({ titre: v.titre, bpm: v.bpm, tonalite: v.tonalite, donnees: v.batterie });
    } catch (e) { A.toast('Morceau .vmus illisible : ' + (e.message || e)); }
  }
  A.openVmus = openVmus;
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
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,.vmus,application/json,audio/*'; inp.multiple = true;
    inp.onchange = async () => {
      const files = [...(inp.files || [])]; if (!files.length) return;
      const vm = files.find(isVmus); if (vm) { await openVmus(vm); return; }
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
    const files = [...e.dataTransfer.files], proj = files.find(isProject), audio = files.filter(isAudio), vm = files.find(isVmus);
    if (vm) { await openVmus(vm); return; }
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

  /* =================== PONT (échanges avec les autres applis du site : Partition Code, Sillon, Studio) ===================
     Contrat : ../commun/PONT.md. Sans pont.js (fichier absent), BeatForge marche normalement. */
  const Pont = window.Pont;
  const PONT_APP = 'beatforge';
  const NOTES_FR = ['do', 'do#', 'ré', 'ré#', 'mi', 'fa', 'fa#', 'sol', 'sol#', 'la', 'la#', 'si'];
  const tonaliteTxt = s => BF.NOTES[s.key] + ' ' + BF.SCALES[s.scale].nom.toLowerCase();
  const mesuresDe = s => A.exportOrder(s).length * s.steps / 16;
  const pontOrder = s => A.exportOrder(s);

  // ----- envois -----
  // son : rendu hors-ligne (jamais de son sur les haut-parleurs), temps 0 = 1er échantillon, queue ≤ 2 s
  const QUEUE = 1.8;
  async function pontAudio(onProg) {
    const snap = JSON.parse(JSON.stringify(A.st)), order = pontOrder(snap), sr = 44100;
    const lat = await BF.latence(sr, snap.lim !== 0); // retard des compresseurs du master, retiré ensuite
    const { buf, dur } = await BF.renderSong(snap, { order, sr, t0: 0, tail: QUEUE + lat / sr, onProgress: onProg });
    const n = Math.ceil((dur + QUEUE) * sr), canaux = [];
    for (let c = 0; c < buf.numberOfChannels; c++) canaux.push(buf.getChannelData(c).slice(lat, lat + n));
    const donnees = { sampleRate: sr, canaux }, nf = Math.round(sr * 0.25);
    // fondu sur le dernier quart de seconde de la queue (pas de clic si une cymbale sonne encore)
    for (const c of donnees.canaux) for (let i = 0; i < nf; i++) c[c.length - 1 - i] *= i / nf;
    return { donnees, bpm: snap.bpm, tonalite: tonaliteTxt(snap), mesure: '4/4', titre: snap.nom + ' (BeatForge)', duree: n / sr, latence: lat, mesures: dur * snap.bpm / 240 };
  }
  // notes : batterie en notes GM (piste batterie: true) + 808, synthé et basse sur leurs pistes
  function pontNotes() {
    const snap = JSON.parse(JSON.stringify(A.st)), order = pontOrder(snap), q = 60 / snap.bpm;
    const { notes } = BF.songNotes(snap, order);
    const kit = BF.KITS[snap.kit], syn = BF.SYNTHS[snap.synth], bas = BF.BASSES[snap.bass];
    const pistes = [
      { id: 'batterie', nom: 'Batterie', instrument: 'Batterie ' + kit.nom, batterie: true },
      { id: '808', nom: '808', instrument: '808' },
      { id: 'synthe', nom: 'Synthé', instrument: syn ? syn.nom : 'Synthé' },
      { id: 'basse', nom: 'Basse', instrument: bas ? bas.nom : 'Basse' }
    ];
    const P = { d: 'batterie', '808': '808', synth: 'synthe', bass: 'basse' };
    const r6 = x => Math.round(x * 1e6) / 1e6;
    const out = notes.map(n => ({ t: r6(n.t / q), d: n.dur == null ? 0.25 : Math.max(0.01, r6(n.dur / q)), midi: n.midi, vel: n.vel, piste: P[n.k] }));
    const used = new Set(out.map(n => n.piste));
    return { donnees: { pistes: pistes.filter(p => used.has(p.id)), notes: out }, bpm: snap.bpm, tonalite: tonaliteTxt(snap), mesure: '4/4', titre: snap.nom + ' (BeatForge)' };
  }
  A.pontAudio = pontAudio; A.pontNotes = pontNotes;

  // ----- réceptions -----
  // son reçu : devient le son d'une ligne de batterie (comme un fichier glissé dessus)
  function ligneLibre() {
    const s = A.st, order = new Set(A.exportOrder(s).concat([s.cur]));
    const vide = i => ![...order].some(p => s.pats[p].d[i].slice(0, s.steps).some(v => v)) && !s.mix[i].smp;
    for (const i of [8, 7, 2, 6, 5, 4]) if (vide(i)) return i;
    return 8;
  }
  async function recevoirAudio(colis) {
    const d = colis.donnees;
    if (!d || !d.canaux || !d.canaux.length) throw new Error('son vide');
    const i = ligneLibre(), nom = String(colis.titre || 'Son reçu').slice(0, 24), ligne = A.trackName(i, true);
    const ab = await Pont.wav(d).arrayBuffer();
    await A.assignSample(i, ab, nom, true);
    const s = A.st, dur = d.canaux[0].length / d.sampleRate, motif = s.steps * 15 / s.bpm, smp = s.mix[i].smp;
    // un son plus long qu'un motif : on ne garde que le début (réglable dans la fiche de la piste)
    if (smp && dur > motif + 0.05) smp.b = Math.max(smp.a + 0.01, Math.min(smp.b, smp.a + motif / dur));
    const P = A.curPat();
    if (!P.d[i].some(v => v)) { P.d[i][0] = 2; A.markEdit(P, 0); }
    A.ui.selT = i; A.renderDrum(); A.renderVelLane(); A.buildPads(); A.scheduleSave();
    A.toast(`« ${nom} » remplace le son de la ligne ${ligne}` + (dur > motif + 0.05 ? ' (début du son seulement, réglable en touchant le nom de la ligne)' : ''));
    return { ligne: i };
  }
  // GM -> ligne de batterie (dépend du kit : le kit Metal a china, ride et crash)
  function gmVersLigne(midi, kitId) {
    const metal = !!(BF.KITS[kitId] && BF.KITS[kitId].gm);
    const T = { 35: 0, 36: 0, 38: 1, 40: 1, 42: 3, 44: 3, 22: 3, 46: 4, 26: 4, 41: 5, 43: 5, 45: 5, 47: 6, 48: 6, 50: 6 };
    if (midi in T) return { i: T[midi] };
    if (metal) {
      const M = { 37: 1, 39: 1, 52: 2, 51: 7, 59: 7, 53: 7, 49: 8, 57: 8, 55: 8, 56: 8, 54: 3 };
      return midi in M ? { i: M[midi] } : null;
    }
    const G = { 37: 7, 39: 2, 54: 8, 56: 8, 69: 8, 70: 8, 49: 4, 57: 4, 55: 4, 52: 4, 51: 3, 59: 3, 53: 3 };
    return midi in G ? { i: G[midi], cymbale: [49, 57, 55, 52, 51, 59, 53].includes(midi) } : null;
  }
  // « Mi mineur », « E minor », « Em » -> { key, scale }
  function lireTonalite(txt) {
    if (!txt) return null;
    const t = String(txt).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
    let key = -1, m;
    if ((m = t.match(/^(do|re|mi|fa|sol|la|si)\s*(#|♯|diese|b|♭|bemol)?/))) {
      key = ['do', '', 're', '', 'mi', 'fa', '', 'sol', '', 'la', '', 'si'].indexOf(m[1]);
      if (m[2]) key += /#|♯|diese/.test(m[2]) ? 1 : -1;
    } else if ((m = t.match(/^([a-g])\s*(#|♯|b|♭)?/))) {
      key = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }[m[1]];
      if (m[2]) key += /#|♯/.test(m[2]) ? 1 : -1;
    }
    if (key < 0) return null;
    const mineur = /min|mineur|^[a-g][#b♯♭]?m(\b|$)/.test(t);
    return { key: (key + 12) % 12, scale: mineur ? 'mineur' : 'majeur' };
  }
  // notes reçues : batterie GM -> grille (quantifiée aux doubles croches), mélodie / basse / 808 -> leurs lignes.
  // Le morceau est découpé en motifs de 1 ou 2 mesures, les motifs identiques sont réutilisés, la chanson les enchaîne.
  async function recevoirNotes(colis) {
    const D = colis.donnees || {}, notes = (D.notes || []).filter(n => Number.isFinite(n.t) && Number.isFinite(n.d) && Number.isFinite(n.midi));
    if (!notes.length) throw new Error('aucune note dans ce colis');
    const pistes = D.pistes || [], pisteDe = id => pistes.find(p => p.id === id) || {};
    const estBat = n => !!pisteDe(n.piste).batterie;
    const bat = notes.filter(estBat), mel = notes.filter(n => !estBat(n));
    const old = A.st, ns = JSON.parse(JSON.stringify(old)), info = [];
    if (colis.bpm) ns.bpm = clamp(Math.round(colis.bpm), 50, 200);
    const ton = lireTonalite(colis.tonalite);
    if (ton && mel.length) { ns.key = ton.key; ns.scale = ton.scale; }
    // groupes mélodiques : 808 / basse (le plus grave) / synthé (le plus aigu) ; les autres pistes sont ignorées
    const groupes = {};
    mel.forEach(n => { const k = n.piste == null ? '_' : String(n.piste); (groupes[k] = groupes[k] || []).push(n); });
    const moy = l => l.reduce((a, n) => a + n.midi, 0) / l.length;
    let g808 = null, gBas = null, gSyn = null;
    const cles = Object.keys(groupes).filter(k => {
      const p = pisteDe(k);
      if (!g808 && (/808/.test(k) || /808/.test(p.nom || '') || /808/.test(p.instrument || ''))) { g808 = groupes[k]; return false; }
      return true;
    }).sort((a, b) => moy(groupes[a]) - moy(groupes[b]));
    if (cles.length === 1) { if (moy(groupes[cles[0]]) < 48) gBas = groupes[cles[0]]; else gSyn = groupes[cles[0]]; }
    else if (cles.length >= 2) { gBas = groupes[cles[0]]; gSyn = groupes[cles[cles.length - 1]]; }
    if (cles.length > 2) info.push(`${cles.length - 2} piste${cles.length > 3 ? 's' : ''} ignorée${cles.length > 3 ? 's' : ''} (BeatForge n'a qu'un synthé et une basse : la plus aiguë et la plus grave sont gardées)`);
    const parts = { bat: bat.length > 0, m: !!gSyn, b: !!gBas, b808: !!g808 };

    // ---- ligne de temps en doubles croches ----
    const pas = n => Math.round(n.t * 4), fin = n => Math.max(pas(n) + 1, Math.round((n.t + n.d) * 4));
    let total = notes.reduce((m, n) => Math.max(m, estBat(n) ? pas(n) + 1 : fin(n)), 0);
    total = Math.ceil(total / 16) * 16;
    // ce que le colis n'apporte pas est repris du beat actuel (bouclé sur toute la durée)
    const ordre = A.exportOrder(old), oldLen = ordre.length * old.steps;
    if (!parts.bat || !parts.m || !parts.b || !parts.b808) total = Math.max(total, Math.min(oldLen, 64 * 32));
    const TL = { d: [], r: [], q: [], vl: [], n8: new Array(total).fill(0), g8: new Array(total).fill(0), m: new Array(total).fill(0), mt: new Array(total).fill(0), b: new Array(total).fill(0), bt: new Array(total).fill(0), fa: new Array(total).fill(-1), fy: new Array(total).fill(0) };
    for (let i = 0; i < 10; i++) for (const k of ['d', 'r', 'q', 'vl']) TL[k][i] = new Array(total).fill(0);
    for (let a = 0; a < total && oldLen; a++) {
      const P = old.pats[ordre[Math.floor(a / old.steps) % ordre.length]], s = a % old.steps;
      TL.fa[a] = P.fa[s]; TL.fy[a] = P.fy[s];
      for (let i = 0; i < 10; i++) if ((i < 9 && !parts.bat) || (i === 9 && !parts.b808)) for (const k of ['d', 'r', 'q', 'vl']) TL[k][i][a] = P[k][i][s];
      if (!parts.b808) { TL.n8[a] = P.n8[s]; TL.g8[a] = P.g8[s]; }
      if (!parts.m) { TL.m[a] = P.m[s]; TL.mt[a] = s ? P.mt[s] : 0; }
      if (!parts.b) { TL.b[a] = P.b[s]; TL.bt[a] = s ? P.bt[s] : 0; }
    }
    // batterie
    let horsKit = 0, cymb = 0;
    const niveau = v => { const l = BF.levelFor(v); return { l, vl: Math.round(BF.VEL[l] * 127) === v ? 0 : v }; };
    bat.forEach(n => {
      const g = gmVersLigne(Math.round(n.midi), ns.kit), a = pas(n);
      if (!g) { horsKit++; return; }
      if (a < 0 || a >= total) return;
      if (g.cymbale) cymb++;
      const v = clamp(Math.round(n.vel || 100), 1, 127), { l, vl } = niveau(v);
      if (l >= TL.d[g.i][a]) { TL.d[g.i][a] = l; TL.vl[g.i][a] = vl; }
    });
    if (horsKit) info.push(`${horsKit} coup${horsKit > 1 ? 's' : ''} de batterie sans équivalent dans le kit ignoré${horsKit > 1 ? 's' : ''}`);
    if (cymb) info.push(`astuce : le style Metal a de vraies china, ride et crash`);
    // 808 : une note par coup, hauteur relative à la tonalité
    if (g808) g808.forEach(n => {
      const a = pas(n); if (a < 0 || a >= total) return;
      let dn = Math.round(n.midi) - (24 + ns.key + (ns.mix[9].p || 0));
      while (dn > 12) dn -= 12; while (dn < -12) dn += 12;
      const v = clamp(Math.round(n.vel || 100), 1, 127), { l, vl } = niveau(v);
      TL.d[9][a] = l; TL.vl[9][a] = vl; TL.n8[a] = dn;
    });
    // mélodie et basse : notes de la gamme, octave choisie pour que le plus de notes rentrent dans la grille
    let ajust = 0, deplac = 0;
    const poser = (which, list) => {
      const rows = BF.rowsFor(ns, which);
      let best = 0, bestN = -1;
      for (const o of [0, -1, 1, -2, 2]) {
        ns.oct[which] = o;
        const lo = BF.midiFor(ns, which, 0), hi = BF.midiFor(ns, which, rows - 1), k = list.filter(n => n.midi >= lo - 0.5 && n.midi <= hi + 0.5).length;
        if (k > bestN) { bestN = k; best = o; }
      }
      ns.oct[which] = best;
      const tab = []; for (let r = 0; r < rows; r++) tab.push(BF.midiFor(ns, which, r));
      const arr = TL[which], tie = TL[which + 't'], debuts = [];
      list.forEach(n => {
        let m = Math.round(n.midi);
        while (m < tab[0] - 0.5) { m += 12; deplac++; }
        while (m > tab[rows - 1] + 0.5) { m -= 12; deplac++; }
        let r = 0; for (let k = 1; k < rows; k++) if (Math.abs(tab[k] - m) < Math.abs(tab[r] - m)) r = k;
        if (tab[r] !== m) ajust++;
        const a0 = pas(n), a1 = Math.min(total, fin(n));
        for (let a = Math.max(0, a0); a < a1; a++) { arr[a] |= 1 << r; if (a > a0) tie[a] |= 1 << r; }
        if (a0 >= 0 && a0 < total) debuts.push([a0, r]);
      });
      debuts.forEach(([a, r]) => { tie[a] &= ~(1 << r); });
    };
    if (gSyn) poser('m', gSyn);
    if (gBas) poser('b', gBas);
    if (ajust) info.push(`${ajust} note${ajust > 1 ? 's' : ''} hors gamme rapprochée${ajust > 1 ? 's' : ''} (${BF.NOTES[ns.key]} ${BF.SCALES[ns.scale].nom.toLowerCase()})`);
    if (deplac) info.push(`des notes trop graves ou trop aiguës ont été changées d'octave`);

    // ---- découpe en motifs (8 au maximum), 1 ou 2 mesures par motif ----
    const KEYS1 = ['n8', 'g8', 'm', 'mt', 'b', 'bt', 'fa', 'fy'];
    const decouper = N => {
      const pats = [], sig = [], seq = [];
      for (let a0 = 0; a0 < total; a0 += N) {
        const P = A.emptyPat();
        for (let s = 0; s < N && a0 + s < total; s++) {
          for (let i = 0; i < 10; i++) for (const k of ['d', 'r', 'q', 'vl']) P[k][i][s] = TL[k][i][a0 + s];
          for (const k of KEYS1) P[k][s] = TL[k][a0 + s];
        }
        P.mt[0] = 0; P.bt[0] = 0; P.h2 = N === 32 ? 1 : 0;
        if (N === 16) A.copyHalf(P);
        const g = JSON.stringify(P);
        let k = sig.indexOf(g);
        if (k < 0) { if (pats.length >= A.NPAT) break; k = pats.length; pats.push(P); sig.push(g); }
        seq.push(k);
      }
      return { N, pats, seq, complet: seq.length * N >= total };
    };
    const d16 = decouper(16), d32 = decouper(32);
    const D_ = d16.complet ? d16 : d32.complet ? d32 : (d32.seq.length * 32 > d16.seq.length * 16 ? d32 : d16);
    ns.steps = D_.N;
    ns.pats = D_.pats.concat(Array.from({ length: A.NPAT - D_.pats.length }, A.emptyPat));
    ns.chain = A.chainFrom(D_.seq).slice(0, 64); ns.song = true; ns.cur = ns.chain[0].p;
    if (colis.titre) ns.nom = String(colis.titre).slice(0, 40);
    const mesures = D_.seq.length * D_.N / 16, totalMes = total / 16;
    if (!D_.complet) info.unshift(`BeatForge a 8 motifs : seules les ${mesures} premières mesures sur ${totalMes} ont été importées`);
    A.pushUndo(); if (A.pl.on) A.stop();
    A.setState(A.sanitize(ns));
    const quoi = [parts.bat && 'batterie', parts.b808 && '808', parts.m && 'mélodie', parts.b && 'basse'].filter(Boolean).join(', ');
    const msg = `Importé (${quoi}) : ${mesures} mesures en ${D_.pats.length} motif${D_.pats.length > 1 ? 's' : ''}, mode chanson.` + (info.length ? ' ' + info.join(' · ') + '.' : '');
    A.toast(msg); A.dernierImport = msg;
    return { mesures, motifs: D_.pats.length, pas: D_.N, info };
  }
  A.recevoirNotes = recevoirNotes; A.recevoirAudio = recevoirAudio; A.gmVersLigne = gmVersLigne; A.lireTonalite = lireTonalite;

  // ----- tempo partagé -----
  const LS_SUIVRE = 'beatforge.suivreTempo';
  let suivre = !!A.lsGet(LS_SUIVRE, 0), deLaPont = false, departT = 0;
  function publier(joue, tCtx) {
    if (!Pont || deLaPont) return;
    const s = A.st, ctx = A.ctx;
    const o = { bpm: s.bpm, joue, de: PONT_APP };
    if (joue && ctx) o.origine = Date.now() + ((tCtx + (A.pl.pre || 0) * 15 / s.bpm) - ctx.currentTime) * 1000;
    Pont.publierTransport(o);
  }
  function surTransport(tr) {
    if (!suivre || !tr || tr.de === PONT_APP) return;
    if (tr.bpm && Math.round(tr.bpm) !== A.st.bpm) A.setBpm(tr.bpm);
    deLaPont = true;
    try {
      if (tr.joue && !A.pl.on && tr.origine) {
        // démarrage calé sur la prochaine mesure du transport partagé
        const ms = 60000 / (tr.bpm || A.st.bpm), ecoule = Date.now() - tr.origine, mes = ms * 4;
        const attente = ecoule < 0 ? -ecoule : (mes - (ecoule % mes)) % mes;
        clearTimeout(departT);
        departT = setTimeout(() => { deLaPont = true; try { if (!A.pl.on) A.start(); } finally { deLaPont = false; } }, Math.max(0, attente - 80));
      } else if (!tr.joue && A.pl.on) { clearTimeout(departT); A.stop(); }
    } finally { deLaPont = false; }
  }
  A.surTransport = surTransport;

  function monterPont() {
    if (!Pont) return;
    const zone = document.createElement('span'); zone.className = 'pont-zone';
    const act = $('.top-act'); act.insertBefore(zone, act.firstChild);
    Pont.monterBouton(zone, {
      app: PONT_APP,
      envois: [
        { type: 'audio', titre: 'Le beat en son (toute la chanson)', faire: () => pontAudio() },
        { type: 'notes', titre: 'Le beat en notes (batterie GM, 808, synthé, basse)', faire: async () => pontNotes() }
      ],
      recevoir: { audio: recevoirAudio, notes: recevoirNotes }
    });
    Pont.presenter(PONT_APP, () => ({ titre: A.st.nom, bpm: A.st.bpm, joue: A.pl.on }));
    let occupe = false;
    Pont.surCommande(PONT_APP, async (action, args) => {
      args = args || {};
      if (action === 'etat') return { pret: true, titre: A.st.nom, bpm: A.st.bpm, joue: A.pl.on, mesures: mesuresDe(A.st) };
      if (action === 'charger-demo') {
        const k = BF.DEMOS.findIndex(d => d.id === args.nom);
        if (k < 0) throw new Error('Démo inconnue dans BeatForge : « ' + args.nom + ' »');
        A.loadDemo(k, false);
        return { titre: A.st.nom, bpm: A.st.bpm, mesures: mesuresDe(A.st) };
      }
      if (action === 'rendre-et-envoyer') {
        const type = args.type || 'audio';
        if (type === 'code') throw new Error('BeatForge ne fabrique pas de code : demande « audio » ou « notes »');
        if (type !== 'audio' && type !== 'notes') throw new Error('Type inconnu : ' + type);
        if (occupe) throw new Error('BeatForge est déjà en train de rendre un morceau');
        occupe = true;
        try {
          let r;
          if (type === 'audio') {
            let der = -1;
            Pont.progres(PONT_APP, 'Rendu du son…', 0);
            r = await pontAudio(f => { const p = Math.floor(f * 20); if (p !== der) { der = p; Pont.progres(PONT_APP, 'Rendu du son… ' + Math.round(f * 100) + ' %', Math.min(1, f)); } });
            Pont.progres(PONT_APP, 'Envoi du son…', 1);
          } else r = pontNotes();
          const id = await Pont.envoyer(Object.assign({ type, de: PONT_APP, vers: args.vers || '*' }, r));
          Pont.progres(PONT_APP, type === 'audio' ? 'Son envoyé' : 'Notes envoyées', 1);
          return { id };
        } finally { occupe = false; }
      }
      if (action === 'jouer') { A.ensureAudio(); if (!A.pl.on) A.start(); return null; }
      if (action === 'stop') { if (A.pl.on) A.stop(); return null; }
      throw new Error('Commande inconnue pour BeatForge : ' + action);
    });
    A.onTransport(kind => { publier(kind === 'start', A.pl.nextT); });
    Pont.ecouter(m => { if (m && m.k === 'transport') surTransport(m.transport); });
    const cb = $('#suivreTempo');
    if (cb) { cb.checked = suivre; cb.onchange = () => { suivre = cb.checked; A.lsSet(LS_SUIVRE, suivre ? 1 : 0); A.toast(suivre ? 'BeatForge suit le tempo des autres applis' : 'Tempo partagé ignoré'); if (suivre) surTransport(Pont.transport()); }; }
  }
  const pontCarte = $('#pontCarte'); if (pontCarte && !Pont) pontCarte.hidden = true;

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
    monterPont();
    if (A.params.has('raccourcis')) openShortcuts();
    if (A.params.has('export')) openExport();
  };
})();
BF.A.init();
