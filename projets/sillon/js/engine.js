/* Sillon — moteur audio : graphe des pistes, lecture, boucle, métronome, automation, rendu hors ligne */
(function () {
  'use strict';
  const SL = window.SL;
  const E = SL.E = { ctx: null, playing: false, cursor: 0, segs: [], srcs: new Set(), worklets: false };

  /* ---------- worker de calcul ---------- */
  const W = SL.W = { w: null, id: 0, pend: new Map() };
  W.init = function () {
    try {
      W.w = new Worker('js/worker.js?v=7');
      W.w.onmessage = e => {
        const m = e.data, p = W.pend.get(m.id); if (!p) return;
        if (m.prog != null) { if (p.onProg) p.onProg(m.prog); return; }
        W.pend.delete(m.id);
        m.ok ? p.res(m.r) : p.rej(new Error(m.err));
      };
      W.w.onerror = e => {
        console.warn('worker', e.message);
        // le worker est cassé : on rejette les calculs en attente au lieu de les laisser bloqués
        for (const p of W.pend.values()) p.rej(new Error('le module de calcul a planté (mémoire insuffisante ?)'));
        W.pend.clear();
      };
    } catch (e) { W.w = null; }
  };
  W.run = function (op, args, onProg) {
    if (!W.w) return W.local(op, args, onProg);
    return new Promise((res, rej) => {
      const id = ++W.id; W.pend.set(id, { res, rej, onProg });
      const tr = [];
      const walk = v => { if (!v) return; if (v instanceof Float32Array) { if (tr.indexOf(v.buffer) < 0) tr.push(v.buffer); } else if (Array.isArray(v)) v.forEach(walk); else if (typeof v === 'object') for (const k in v) walk(v[k]); };
      walk(args);
      try { W.w.postMessage({ id, op, args }, tr); }
      catch (e) { W.w.postMessage({ id, op, args }); } // certaines données (ex. canaux d'un AudioBuffer) ne sont pas transférables partout : copie
    });
  };
  // secours sans worker (même code, fil principal)
  W.local = async function (op, a, onProg) {
    const D = window.SLDSP; await SL.wait(10);
    const prog = onProg || (() => { });
    switch (op) {
      case 'demo': return D.demo(a.which, a.sr);
      case 'timePitch': return { chs: D.timePitch(a.chs, a.sr, a.tempo, a.semis, a.linked, prog) };
      case 'stretch': return { chs: D.stretch(a.chs, a.sr, a.factor, prog) };
      case 'resample': return { chs: a.chs.map(c => D.resample(c, a.ratio, a.sr)) };
      case 'reverse': return { chs: a.chs.map(c => c.slice().reverse()) };
      case 'analyse': { const m = D.mono(a.chs), t = D.detectBpm(m, a.sr), k = D.detectKey(m, a.sr); return { bpm: t.bpm, offset: t.offset, conf: t.conf, key: { tonic: k.tonic, mode: k.mode, conf: k.conf }, chroma: k.chroma, camelot: D.camelot(k) }; }
      case 'bpm': return D.detectBpm(D.mono(a.chs), a.sr);
      case 'slices': return { times: D.slicePoints(D.mono(a.chs), a.sr, a.count, a.sens) };
      case 'separate': return { chs: D.separate(a.chs, a.sr, a.mode, a.force, prog) };
      case 'glitch': return { chs: D.glitch(a.chs, a.sr, a.bpm, a.tool, a.o) };
      case 'generate': return { chs: D.generate(a.kind, a.sr, a.bpm, a.bars) };
      case 'domFreq': return { f: D.domFreq(a.x, a.sr) };
      case 'trAna': return D.transitionAna(D.mono(a.chs), a.sr, a.bpm, a.offset);
      case 'measure': return D.measure(a.chs, a.sr);
      case 'master': return D.master(a.chs, a.sr, a.o, prog);
      case 'masterChs': { const r = D.master(a.chs, a.sr, Object.assign({}, a.o, { encode: false }), prog); r.chs = a.chs; return r; }
      case 'encode': return { wav: D.encodeWav(a.chs, a.sr, a.bits, a.dither) };
    }
  };
  // exécute une op avec la fenêtre « traitement » et la barre de progression
  SL.work = async function (msg, op, args) {
    SL.busy(msg, 0);
    try { return await W.run(op, args, p => SL.busyProg(p)); }
    finally { SL.busy(false); }
  };

  /* ---------- initialisation ---------- */
  E.init = function () {
    if (!E._p) E._p = initImpl();
    return E._p;
  };
  async function initImpl() {
    const C = window.AudioContext || window.webkitAudioContext;
    E.ctx = new C({ latencyHint: 'interactive' });
    const ctx = E.ctx;
    E.out = ctx.createGain();
    E.analyser = ctx.createAnalyser(); E.analyser.fftSize = 4096; E.analyser.smoothingTimeConstant = 0.78;
    E.out.connect(E.analyser); E.out.connect(ctx.destination);
    E.aux = ctx.createGain(); E.prevOut = ctx.createGain(); E.prevOut.connect(E.out);
    E.djOut = ctx.createGain(); E.djOut.connect(E.out);
    E.metroOut = ctx.createGain(); E.metroOut.gain.value = 0.5; E.metroOut.connect(ctx.destination);
    try { await ctx.audioWorklet.addModule('js/worklets.js?v=7'); E.worklets = true; } catch (e) { console.warn('AudioWorklet indisponible', e); E.worklets = false; }
    if (E.worklets) {
      try {
        E.meter = new AudioWorkletNode(ctx, 'sl-meter', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1] });
        const z = ctx.createGain(); z.gain.value = 0; E.out.connect(E.meter); E.meter.connect(z).connect(ctx.destination);
        E.meter.port.onmessage = e => SL.emit('meter', e.data);
      } catch (e) { E.meter = null; }
    }
    W.init();
    E.rebuild();
    setInterval(tick, 25);
    SL.on('change', d => { if (d.struct) E.rebuild(); else E.applyAll(); });
  }
  // sans geste de l'utilisateur (ex. dans une iframe de Studio), ctx.resume() reste en attente : on n'attend pas plus de 0,3 s
  E.resume = () => { if (E.ctx && E.ctx.state !== 'running') return Promise.race([E.ctx.resume().catch(() => { }), SL.wait(300)]); };

  /* ---------- graphe ---------- */
  function audible(P, t, only) { if (only) return t.id === only; const s = P.tracks.some(x => x.solo); return !t.mute && (!s || t.solo); }
  function buildGraph(ctx, P, o) {
    const env = { bpm: P.bpm, t0: o.t0 || 0, worklets: o.worklets };
    const G = { env, tracks: new Map(), masterFx: [], nodes: [] };
    SL.FX.collect(G.nodes);
    const mIn = ctx.createGain(); let n = mIn;
    if (!o.noMasterFx) for (const st of P.master.fx) { const inst = SL.FX.create(ctx, st, env); n.connect(inst.input); n = inst.output; G.masterFx.push(inst); }
    const mg = ctx.createGain(); mg.gain.value = o.stem ? 1 : P.master.vol; n.connect(mg);
    let last = mg;
    if (P.master.limit !== false && !o.stem) {
      const ceil = P.master.ceil != null ? P.master.ceil : -1;
      let lim = null;
      if (o.worklets) try { lim = new AudioWorkletNode(ctx, 'sl-limiter', { outputChannelCount: [2], parameterData: { ceil } }); G.limW = true; } catch (e) { lim = null; }
      if (!lim) { lim = ctx.createDynamicsCompressor(); lim.threshold.value = ceil; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.002; lim.release.value = 0.1; }
      if (G.limW) G.nodes.push(lim);
      mg.connect(lim); last = lim; G.lim = lim; G.ceil = ceil;
      if (G.limW && o.meters) lim.port.onmessage = e => { E.gr = e.data.gr; };
    }
    last.connect(o.dest);
    if (o.meters) { G.mAn = [ctx.createAnalyser(), ctx.createAnalyser()]; const sp = ctx.createChannelSplitter(2); last.connect(sp); G.mAn.forEach((a, i) => { a.fftSize = 1024; sp.connect(a, i); }); }
    Object.assign(G, { masterIn: mIn, masterGain: mg, masterOut: last });
    for (const t of P.tracks) {
      const tin = ctx.createGain(); let x = tin; const fx = [];
      for (const st of t.fx) { const inst = SL.FX.create(ctx, st, env); x.connect(inst.input); x = inst.output; fx.push(inst); }
      let af = null;
      if (t.auto.cutoff.length) { af = ctx.createBiquadFilter(); af.type = 'lowpass'; af.Q.value = 0.9; af.frequency.value = Math.min(20000, ctx.sampleRate * 0.49); x.connect(af); x = af; }
      const ag = ctx.createGain(), vol = ctx.createGain(), pan = ctx.createStereoPanner(), mute = ctx.createGain();
      vol.gain.value = t.vol; pan.pan.value = t.pan; mute.gain.value = audible(P, t, o.only) ? 1 : 0;
      x.connect(ag).connect(vol).connect(pan).connect(mute).connect(mIn);
      let an = null;
      if (o.meters) { an = ctx.createAnalyser(); an.fftSize = 512; mute.connect(an); }
      G.tracks.set(t.id, { t, in: tin, fx, af, ag, vol, pan, mute, an });
    }
    SL.FX.collect(null);
    return G;
  }
  E.buildGraph = buildGraph;
  // libère un graphe : arrête oscillateurs et worklets (sinon ils tourneraient pour rien après chaque reconstruction)
  function disposeGraph(G) {
    if (!G) return;
    for (const n of G.nodes) { try { if (n.stop) n.stop(); } catch (e) { } try { if (n.port) n.port.postMessage({ dispose: true }); } catch (e) { } try { n.disconnect(); } catch (e) { } }
    G.nodes.length = 0;
    for (const f of G.masterFx) f.dispose();
    for (const tg of G.tracks.values()) { for (const f of tg.fx) f.dispose(); for (const k of ['in', 'af', 'ag', 'vol', 'pan', 'mute', 'an']) if (tg[k]) try { tg[k].disconnect(); } catch (e) { } }
    for (const k of ['masterIn', 'masterGain', 'masterOut']) if (G[k]) try { G[k].disconnect(); } catch (e) { }
    if (G.mAn) G.mAn.forEach(a => { try { a.disconnect(); } catch (e) { } });
  }
  E.disposeGraph = disposeGraph;

  E.rebuild = function () {
    if (!E.ctx) return;
    const wasPlaying = E.playing, p = E.pos();
    if (wasPlaying) stopSources();
    if (E.G) { try { E.aux.disconnect(); } catch (e) { } disposeGraph(E.G); }
    E.G = buildGraph(E.ctx, SL.P, { dest: E.out, worklets: E.worklets, meters: true });
    E.aux.connect(E.G.masterIn);
    if (wasPlaying) startAt(p); else applyStaticAuto();
    SL.emit('graph');
  };
  E.applyAll = function () {
    const G = E.G, P = SL.P; if (!G) return;
    // structure différente ? (nouvelle piste, effet ajouté…) → reconstruire
    if (G.tracks.size !== P.tracks.length || P.tracks.some(t => { const tg = G.tracks.get(t.id); return !tg || tg.fx.length !== t.fx.length || tg.fx.some((f, i) => f.st.id !== t.fx[i].id || f.st.type !== t.fx[i].type) || !!tg.af !== !!t.auto.cutoff.length; })
      || G.masterFx.length !== P.master.fx.length || G.masterFx.some((f, i) => f.st.id !== P.master.fx[i].id) || !!G.lim !== (P.master.limit !== false)) return E.rebuild();
    for (const t of P.tracks) {
      const tg = G.tracks.get(t.id);
      tg.t = t;
      tg.vol.gain.setTargetAtTime(t.vol, E.ctx.currentTime, 0.015);
      tg.pan.pan.setTargetAtTime(t.pan, E.ctx.currentTime, 0.015);
      tg.mute.gain.setTargetAtTime(audible(P, t) ? 1 : 0, E.ctx.currentTime, 0.01);
      tg.fx.forEach((f, i) => { f.st = t.fx[i]; f.apply(); });
    }
    G.masterFx.forEach((f, i) => { f.st = P.master.fx[i]; f.apply(); });
    G.masterGain.gain.setTargetAtTime(P.master.vol, E.ctx.currentTime, 0.015);
    const ceil = P.master.ceil != null ? P.master.ceil : -1;
    if (G.lim && G.ceil !== ceil) { G.ceil = ceil; if (G.limW) G.lim.parameters.get('ceil').setValueAtTime(ceil, E.ctx.currentTime); else G.lim.threshold.value = ceil; }
    if (G.env.bpm !== P.bpm) { G.env.bpm = P.bpm; syncFx(G, E.segs.length ? E.segs[E.segs.length - 1].when0 : 0, P.bpm); }
    if (!E.playing) applyStaticAuto();
  };
  E.applyFx = function (trackId, fxId) {
    const G = E.G; if (!G) return;
    const list = trackId === 'master' ? G.masterFx : (G.tracks.get(trackId) || {}).fx || [];
    const f = list.find(f => f.st.id === fxId);
    if (f) f.apply(); else E.applyAll();
  };
  function syncFx(G, t0, bpm) {
    for (const f of G.masterFx) f.sync(t0, bpm);
    for (const tg of G.tracks.values()) for (const f of tg.fx) f.sync(t0, bpm);
  }

  /* ---------- planification des clips ---------- */
  function scheduleClip(ctx, c, s, dest, when0, from, to, list) {
    const cs = Math.max(c.start, from), ce = Math.min(c.start + c.dur, to);
    if (ce - cs < 0.002 || !s) return;
    const rate = c.rate || 1, bd = s.buf.duration;
    const src = ctx.createBufferSource(); src.buffer = s.buf; src.playbackRate.value = rate;
    const g = ctx.createGain();
    const into = cs - c.start;
    let off;
    if (c.loop && c.len > 0.01) {
      src.loop = true; src.loopStart = c.off; src.loopEnd = Math.min(bd, c.off + c.len);
      const L = src.loopEnd - src.loopStart;
      off = c.off + (((c.ph || 0) + into * rate) % L + L) % L;
    } else {
      off = c.off + into * rate;
      if (off >= bd) return;
    }
    const T = Math.max(when0 + cs, 0);
    const gp = g.gain, end = when0 + c.start + c.dur, st = when0 + c.start;
    const fi = Math.max(0.003, c.fi || 0), fo = Math.max(0.003, c.fo || 0), G0 = c.gain == null ? 1 : c.gain;
    const valAt = tt => { const a = Math.min(1, (tt - st) / fi), b = Math.min(1, (end - tt) / fo); return G0 * Math.max(0, Math.min(a, b)); };
    gp.setValueAtTime(valAt(T), T);
    if (T < st + fi) gp.linearRampToValueAtTime(G0, st + fi);
    const foStart = Math.max(T, end - fo);
    if (foStart > T) gp.setValueAtTime(valAt(foStart), foStart);
    gp.linearRampToValueAtTime(0, end);
    src.connect(g).connect(dest);
    src.start(T, Math.max(0, off));
    src.stop(when0 + ce + 0.005);
    if (list) {
      list.add(src); list.add(g);
      src.onended = () => { list.delete(src); list.delete(g); try { src.disconnect(); g.disconnect(); } catch (e) { } };
    }
  }
  function scheduleAuto(param, pts, map, when0, from, to) {
    if (!param) return;
    const t0 = Math.max(0, when0 + from);
    param.cancelScheduledValues(t0);
    param.setValueAtTime(map(SL.autoVal(pts, from, 1)), t0);
    let prevT = from;
    const step = (ta, tb) => {
      const n = 8; for (let i = 1; i <= n; i++) { const tt = ta + (tb - ta) * i / n; param.linearRampToValueAtTime(map(SL.autoVal(pts, tt, 1)), when0 + tt); }
    };
    for (const p of pts) { if (p.t <= from) continue; if (p.t > to) break; step(prevT, p.t); prevT = p.t; }
    if (prevT < to && to < 1e6) step(prevT, Math.min(to, prevT + 3600));
  }
  function wetTarget(tg, t) {
    const f = (t.auto.target && tg.fx.find(f => f.st.id === t.auto.target)) || tg.fx.find(f => f.def.mix !== false);
    return f;
  }
  function scheduleSeg(ctx, G, P, seg, list) {
    for (const t of P.tracks) {
      const tg = G.tracks.get(t.id); if (!tg) continue;
      for (const c of t.clips) scheduleClip(ctx, c, SL.src.get(c.src), tg.in, seg.when0, seg.from, seg.to, list);
      const A = t.auto;
      if (A.vol.length) scheduleAuto(tg.ag.gain, A.vol, SL.AUTO.vol.map, seg.when0, seg.from, seg.to);
      if (A.cutoff.length && tg.af) { const ny = ctx.sampleRate * 0.49; scheduleAuto(tg.af.frequency, A.cutoff, v => Math.min(ny, SL.AUTO.cutoff.map(v)), seg.when0, seg.from, seg.to); }
      if (A.wet.length) { const f = wetTarget(tg, t); if (f) { scheduleAuto(f.wet, A.wet, v => f.st.on ? v : 0, seg.when0, seg.from, seg.to); scheduleAuto(f.dry, A.wet, v => f.st.on ? 1 - v : 1, seg.when0, seg.from, seg.to); } }
    }
  }
  function applyStaticAuto() {
    const G = E.G; if (!G || !E.ctx) return;
    const now = E.ctx.currentTime, t0 = E.cursor;
    for (const t of SL.P.tracks) {
      const tg = G.tracks.get(t.id); if (!tg) continue;
      const set = (p, v) => { p.cancelScheduledValues(0); p.setValueAtTime(v, now); };
      set(tg.ag.gain, t.auto.vol.length ? SL.AUTO.vol.map(SL.autoVal(t.auto.vol, t0, 1)) : 1);
      if (tg.af) set(tg.af.frequency, Math.min(E.ctx.sampleRate * 0.49, SL.AUTO.cutoff.map(SL.autoVal(t.auto.cutoff, t0, 1))));
      if (t.auto.wet.length) { const f = wetTarget(tg, t); if (f) { const v = SL.autoVal(t.auto.wet, t0, 0.5); set(f.wet, f.st.on ? v : 0); set(f.dry, f.st.on ? 1 - v : 1); } }
    }
  }
  E.applyStaticAuto = applyStaticAuto;

  /* ---------- transport ---------- */
  function stopSources() {
    for (const n of E.srcs) { try { if (n.stop) n.stop(); } catch (e) { } try { n.disconnect(); } catch (e) { } }
    E.srcs = new Set(); E.segs = [];
  }
  function startAt(pos) {
    const P = SL.P, ctx = E.ctx;
    const L = P.loop;
    const loopOn = L.on && L.b - L.a > 0.05;
    if (loopOn && (pos >= L.b || pos < L.a - 0.001)) pos = L.a;
    const T = ctx.currentTime + 0.04;
    const seg = { when0: T - pos, from: pos, to: loopOn ? L.b : Math.max(SL.projEnd(), pos) + 0.25 };
    syncFx(E.G, seg.when0, P.bpm);
    E.segs = [seg];
    scheduleSeg(ctx, E.G, P, seg, E.srcs);
    E.metroNext = Math.ceil(pos * P.bpm / 60 - 1e-6);
    E.playing = true;
  }
  E.play = function (from) {
    if (!E.ctx) return;
    E.resume();
    if (E.playing) stopSources();
    startAt(from != null ? from : E.cursor);
    E.playFrom = E.segs[0].from;
    if (E.playFrom < 0.05 && E.meter) E.meter.port.postMessage({ reset: true });
    document.body.classList.add('joue');
    SL.emit('transport');
  };
  E.pause = function () {
    if (!E.playing) return;
    E.cursor = E.pos();
    stopSources(); E.playing = false;
    applyStaticAuto();
    document.body.classList.remove('joue');
    SL.emit('transport');
  };
  E.toggle = () => E.playing ? E.pause() : E.play();
  E.stop = function () {
    const back = E.playing ? (E.playFrom || 0) : 0;
    E.pause(); E.cursor = SL.P.loop.on ? SL.P.loop.a : back; applyStaticAuto(); SL.emit('transport');
  };
  E.seek = function (t) {
    t = Math.max(0, t);
    if (E.playing) { stopSources(); startAt(t); } else { E.cursor = t; applyStaticAuto(); }
    SL.emit('seek');
  };
  E.refresh = function () { if (E.playing) { const p = E.pos(); stopSources(); startAt(p); } };
  E.pos = function () {
    if (!E.playing || !E.segs.length) return E.cursor;
    const now = E.ctx.currentTime; let s = E.segs[0];
    for (const sg of E.segs) if (now >= sg.when0 + sg.from - 1e-4) s = sg;
    return Math.max(s.from, Math.min(s.to, now - s.when0));
  };
  function click(t, fort) {
    const ctx = E.ctx, o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = fort ? 1760 : 1175; o.type = 'square';
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(fort ? 0.5 : 0.3, t + 0.001); g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    o.connect(g).connect(E.metroOut); o.start(t); o.stop(t + 0.06);
  }
  E.click = click;
  function tick() {
    if (!E.playing || !E.ctx) return;
    const P = SL.P, now = E.ctx.currentTime, L = P.loop;
    let seg = E.segs[E.segs.length - 1];
    const loopOn = L.on && L.b - L.a > 0.05;
    if (loopOn && seg.to === L.b && now > seg.when0 + seg.to - 0.3) {
      const nseg = { when0: seg.when0 + seg.to - L.a, from: L.a, to: L.b };
      scheduleSeg(E.ctx, E.G, P, nseg, E.srcs);
      E.segs.push(nseg); if (E.segs.length > 3) E.segs.shift();
      E.metroNext = Math.ceil(L.a * P.bpm / 60 - 1e-6) + 0;
      E.metroSeg = nseg;
    }
    if (!loopOn && seg.to !== Infinity && now > seg.when0 + seg.to + 0.05) { E.pause(); E.cursor = 0; SL.emit('transport'); return; }
    if (P.metro) {
      const bs = 60 / P.bpm;
      for (const sg of E.segs) {
        if (sg.metroDone == null) sg.metroDone = Math.ceil(sg.from / bs - 1e-6);
        while (true) {
          const tl = sg.metroDone * bs; if (tl >= sg.to - 1e-4) break;
          const at = sg.when0 + tl; if (at > now + 0.15) break;
          if (at >= now - 0.01) click(at, sg.metroDone % P.num === 0);
          sg.metroDone++;
        }
      }
    }
  }

  /* ---------- aperçu (bibliothèque, résultats d'outils) ---------- */
  E.preview = function (buf, id, from) {
    E.previewStop();
    E.resume();
    const s = E.ctx.createBufferSource(); s.buffer = buf; s.connect(E.prevOut);
    s.start(0, from || 0);
    E.prev = { s, id, t: E.ctx.currentTime - (from || 0), buf };
    s.onended = () => { if (E.prev && E.prev.s === s) { E.prev = null; SL.emit('preview'); } };
    SL.emit('preview');
  };
  E.previewStop = function () { if (E.prev) { try { E.prev.s.stop(); } catch (e) { } E.prev = null; SL.emit('preview'); } };
  E.previewing = id => !!(E.prev && E.prev.id === id);

  /* ---------- rendu hors ligne ---------- */
  E.render = async function (o) {
    o = o || {};
    const P = o.project || SL.P, sr = o.sr || 44100;
    const from = o.from || 0, to = o.to != null ? o.to : SL.projEnd();
    const tail = o.tail != null ? o.tail : 0;
    const len = Math.max(1, Math.ceil((to - from + tail) * sr));
    const ctx = new OfflineAudioContext(2, len, sr);
    let wk = false;
    if (E.worklets) { try { await ctx.audioWorklet.addModule('js/worklets.js?v=7'); wk = true; } catch (e) { wk = false; } }
    const G = buildGraph(ctx, P, { dest: ctx.destination, worklets: wk, t0: -from, only: o.only, noMasterFx: o.stem, stem: o.stem });
    syncFx(G, -from, P.bpm);
    scheduleSeg(ctx, G, P, { when0: -from, from, to }, null);
    const buf = await ctx.startRendering();
    return buf;
  };
})();
