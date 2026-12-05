/* Sillon — mode Transition : passer d'un morceau A à un morceau B comme un DJ, en un clic.
   Analyse (tempo, grille des temps, énergie, silences « breaks », « hits »), choix des points de sortie/entrée,
   effets calés sur le tempo (passe-haut, écho ping-pong, réverb inversée, montée, impact), rendu hors ligne,
   puis 3 pistes dans le studio (A, Transition, B) pour écouter, retoucher et exporter. */
(function () {
  'use strict';
  const SL = window.SL, h = SL.h;
  const FX = [
    ['hp', 'Filtre passe-haut', 'Les basses de A s\'en vont pendant sa dernière mesure.', '#60a5fa', 'Passe-haut'],
    ['echo', 'Écho de sortie', 'Le dernier demi-temps de A rebondit à gauche et à droite, de plus en plus sombre.', '#5eead4', 'Écho'],
    ['swell', 'Réverb inversée', 'Un souffle qui monte jusqu\'au hit, fait avec le début de B joué à l\'envers.', '#c084fc', 'Réverb inversée'],
    ['riser', 'Montée de bruit', 'Un léger « chhh » qui s\'ouvre pendant 2 mesures.', '#fbbf24', 'Montée'],
    ['impact', 'Impact', 'Un « boum » grave pile sur le hit.', '#fb7185', 'Impact']
  ];
  const STYLES = {
    drop: { nom: '💥 Drop', gap: 0.5, fx: { hp: 1, echo: 1, swell: 1, riser: 1, impact: 1 } },
    fondu: { nom: '🌊 Fondu long', gap: 0, fx: {} },
    coupe: { nom: '✂ Coupure sèche', gap: 0, fx: {} }
  };
  const SWELL_SRC = 0.6, SWELL_IR = 1.5, XF = 0.02;
  const TR = SL.Transition = {
    o: { style: 'drop', gap: 0.5, fade: 16, swap: true, tempo: 'auto', match: true, limit: true, portee: 'tout',
      fx: { hp: { on: true, v: 1 }, echo: { on: true, v: 1 }, swell: { on: true, v: 1 }, riser: { on: true, v: 1 }, impact: { on: true, v: 1, cym: true } } },
    idA: null, idB: null, exit: null, entry: null, plan: null, nCreate: 0, nEcoute: 0, nAuto: 0
  };
  const ANA = new Map(), STR = new Map();
  let root, selA, selB, cvA, cvB, cvT, labA, labB, statut, btnEcoute, slA, slB, ui = {}, ver = 0, timer = 0;

  /* ---------- analyse ---------- */
  function analyse(s) {
    if (!ANA.has(s.id)) {
      const p = (async () => {
        await SL.Outils.ensureAnalysis(s, true);
        const bpm = s.meta.bpm || 120, offset = s.meta.offset || 0;
        const r = await SL.W.run('trAna', { chs: SL.srcChans(s), sr: s.buf.sampleRate, bpm, offset });
        r.bpm = bpm; r.dur = s.buf.duration;
        return r;
      })();
      p.catch(() => ANA.delete(s.id));
      ANA.set(s.id, p);
    }
    return ANA.get(s.id);
  }
  const meanR = (r, t0, t1) => {
    const n = r.rms.length, a = SL.clamp(Math.round((t0 - r.t0) * r.fps), 0, n - 1), b = SL.clamp(Math.round((t1 - r.t0) * r.fps), a + 1, n);
    let s = 0; for (let i = a; i < b; i++) s += r.rms[i]; return s / Math.max(1, b - a);
  };
  // points de sortie possibles : les barres de mesure de A, notées
  function exitCands(r) {
    const out = [];
    for (let k = 1; ; k++) {
      const t = r.bar0 + k * r.bar; if (t > r.dur + 0.02) break;
      const phrase = k % 8 === 0 ? 2 : k % 4 === 0 ? 1 : 0;
      const brk = r.breaks.some(b => b.a >= t - 1.5 * r.beat && b.a <= t + 0.25 * r.beat);
      let sc = phrase + (brk ? 3 : 0) + 0.8 * t / r.dur;
      if (meanR(r, t - r.bar, t) < 0.35 * r.loud) sc -= 2;
      out.push({ t, k, sc, brk, phrase });
    }
    return out;
  }
  function autoExit(r) {
    const c = exitCands(r); if (!c.length) return Math.min(r.dur, r.bar0 + r.bar);
    const late = c.filter(x => x.t >= 0.4 * r.dur), pool = late.length ? late : c;
    return pool.reduce((a, b) => b.sc > a.sc ? b : a).t;
  }
  // un hit garde son instant d'attaque mesuré (plus précis que la grille quand le batteur « joue » autour du temps)
  const snapE = (r, t) => t;
  function entryCands(r) {
    const l = r.hits.filter(x => x.t < r.dur - 2 * r.beat).map(x => ({ t: snapE(r, x.t), hit: x }));
    for (let t = r.bar0; t < r.dur - r.bar; t += 4 * r.bar) if (!l.some(x => Math.abs(x.t - t) < 0.25)) l.push({ t: Math.max(0, t), hit: null });
    return l.sort((a, b) => a.t - b.t);
  }
  function autoEntry(r) {
    let best = null, bs = -1;
    for (const x of r.hits) { if (x.t > r.dur - 4 * r.beat) continue; const sc = x.sc / (1 + x.t / 90); if (sc > bs) { bs = sc; best = x; } }
    if (best) return snapE(r, best.t);
    for (let t = r.bar0; t < r.dur - r.bar; t += r.bar) if (meanR(r, t, t + 4 * r.bar) >= 0.6 * r.loud) return Math.max(0, t);
    return Math.max(0, r.bar0);
  }

  /* ---------- tempo : B étiré au tempo de A (mis en cache) ---------- */
  async function stretched(B, tempo) {
    if (Math.abs(tempo - 1) < 1e-4) return { buf: B.buf };
    const k = B.id + '|' + tempo.toFixed(5);
    if (!STR.has(k)) {
      const r = await SL.work('Étirement de B au tempo de A (×' + tempo.toFixed(3) + ')…', 'timePitch', { chs: SL.srcChans(B), sr: B.buf.sampleRate, tempo, semis: 0, linked: false });
      STR.set(k, { buf: SL.mkBuf(r.chs, B.buf.sampleRate) });
    }
    return STR.get(k);
  }

  /* ---------- plan : où tombe chaque chose sur la timeline finale ---------- */
  function computePlan(A, B, ra, rb, bBuf, tempo) {
    const o = JSON.parse(JSON.stringify(TR.o)), beatA = ra.beat, barA = ra.bar;
    const X = TR.exit, Ep = TR.entry / tempo, durB2 = bBuf.duration;
    let aFrom, sh;
    if (o.portee === 'court') { const k = Math.min(16, Math.floor((X + 1e-6) / barA)); aFrom = X - k * barA; sh = 0; }
    else { aFrom = 0; sh = ((-X % barA) + barA) % barA; if (sh > barA - 1e-4) sh = 0; }
    const off = sh - aFrom, Xo = X + off;
    const gap = o.style === 'fondu' ? 0 : Math.min(o.gap * beatA, barA * 0.75);
    const cutO = Xo - gap;
    const fadeLen = o.style === 'fondu' ? o.fade * barA : 0;
    const bStartO = Xo - Math.min(fadeLen, Ep);
    const barB2 = rb.bar / tempo;
    const bEndO = o.portee === 'court' ? Math.min(Xo + durB2 - Ep, Xo + 16 * barB2) : Xo + durB2 - Ep;
    const on = k => o.fx[k].on && o.fx[k].v > 0;
    const zones = [];
    if (o.style === 'fondu') zones.push({ k: 'fondu', a: Math.max(sh, Xo - fadeLen), b: Xo });
    if (on('hp') && cutO - Math.max(sh, Xo - barA) > 0.05) zones.push({ k: 'hp', a: Math.max(sh, Xo - barA), b: cutO });
    if (on('echo')) zones.push({ k: 'echo', a: cutO - beatA / 2, b: cutO + 2.8 });
    if (on('swell')) zones.push({ k: 'swell', a: Xo - 0.01 - (SWELL_SRC + SWELL_IR), b: Xo - 0.01 });
    if (on('riser')) zones.push({ k: 'riser', a: Xo - 2 * barA, b: Xo - 0.01 });
    if (on('impact')) zones.push({ k: 'impact', a: Xo, b: Xo + 1.4 });
    let Z0 = Math.min(cutO - 0.05, bStartO - 0.05, ...zones.map(z => z.a)) - 0.05;
    Z0 = Math.max(0, Z0);
    const Z1 = Math.max(Xo + 0.08, ...zones.map(z => z.b)) + 0.1;
    for (const z of zones) z.a = Math.max(0, z.a);
    const gA = 1, gB = o.match ? SL.clamp(ra.loud / Math.max(1e-5, rb.loud), 0.3, 2.5) : 1;
    return { A, B, ra, rb, bBuf, tempo, o, beatA, barA, X, E: TR.entry, Ep, aFrom, sh, off, Xo, gap, cutO, fadeLen, bStartO, bEndO, zones, Z0, Z1, gA, gB, xf: XF,
      aEndO: Math.min(cutO, A.buf.duration + off) };
  }

  /* ---------- rendu hors ligne de la zone de transition [Z0, Z1] ---------- */
  function noiseBuf(ctx, sec, seed, ch) {
    const b = ctx.createBuffer(ch || 1, Math.max(1, Math.round(sec * ctx.sampleRate)), ctx.sampleRate), r = SL.rng(seed);
    for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (r() * 2 - 1) * 1.732; }
    return b;
  }
  // réverb inversée : début de B (0,6 s) dans une réverb de bruit, puis retourné
  async function swellBuf(pl) {
    const sr = pl.bBuf.sampleRate, n = Math.ceil((SWELL_SRC + SWELL_IR) * sr);
    const ctx = new OfflineAudioContext(2, n, sr);
    const ir = ctx.createBuffer(2, Math.round(SWELL_IR * sr), sr), rnd = SL.rng(20251205);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (rnd() * 2 - 1) * Math.exp(-i / sr * 4.2); }
    const cv = ctx.createConvolver(); cv.normalize = true; cv.buffer = ir;
    const s = ctx.createBufferSource(); s.buffer = pl.bBuf;
    const g = ctx.createGain(); g.gain.setValueAtTime(0, 0); g.gain.linearRampToValueAtTime(1, 0.005); g.gain.setValueAtTime(1, SWELL_SRC - 0.03); g.gain.linearRampToValueAtTime(0, SWELL_SRC);
    s.connect(g).connect(cv).connect(ctx.destination);
    s.start(0, Math.min(pl.Ep, Math.max(0, pl.bBuf.duration - 0.01))); s.stop(SWELL_SRC + 0.01);
    const r = await ctx.startRendering();
    const chs = SL.bufChans(r).map(c => c.slice().reverse());
    let pk = 0; for (const c of chs) for (let i = 0; i < c.length; i++) pk = Math.max(pk, Math.abs(c[i]));
    const L = chs[0].length, fo = Math.round(0.003 * sr);
    for (const c of chs) for (let i = 0; i < L; i++) { const u = i / L; let g2 = u * u / Math.max(1e-6, pk); if (i > L - fo) g2 *= (L - i) / fo; c[i] *= g2; }
    return SL.mkBuf(chs, sr);
  }
  async function renderT(pl) {
    const sr = SL.E.ctx.sampleRate, o = pl.o, fx = o.fx, len = Math.max(1, Math.ceil((pl.Z1 - pl.Z0) * sr));
    const ctx = new OfflineAudioContext(2, len, sr);
    const T = t => Math.max(0, t - pl.Z0);
    const zone = k => pl.zones.find(z => z.k === k);
    const out = ctx.createGain(); out.connect(ctx.destination);
    const M = pl.Xo - pl.fadeLen / 2, bt = pl.beatA;
    // --- A ---
    const aS = Math.max(pl.Z0, pl.sh), aE = pl.aEndO;
    let busA = null;
    if (aE > aS + 0.01) {
      const s = ctx.createBufferSource(); s.buffer = pl.A.buf;
      const g = ctx.createGain(), hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 10; hp.Q.value = 0.9;
      s.connect(g).connect(hp).connect(out); busA = hp;
      g.gain.value = pl.gA;
      if (o.style === 'fondu' && pl.fadeLen > 0) {
        const fa = Math.max(aS, pl.Xo - pl.fadeLen), cu = new Float32Array(64);
        for (let i = 0; i < 64; i++) cu[i] = pl.gA * Math.cos(i / 63 * Math.PI / 2);
        g.gain.setValueCurveAtTime(cu, T(fa), Math.max(0.01, pl.Xo - fa));
        if (o.swap) { hp.frequency.setValueAtTime(10, T(M - bt / 2)); hp.frequency.exponentialRampToValueAtTime(280, T(M + bt / 2)); }
      } else {
        g.gain.setValueAtTime(pl.gA, Math.max(T(aS), T(aE) - 0.006)); g.gain.linearRampToValueAtTime(0, T(aE));
        const z = zone('hp');
        if (z) { hp.Q.value = 1.1; hp.frequency.setValueAtTime(30, T(z.a)); hp.frequency.exponentialRampToValueAtTime(30 * Math.pow(500 / 30, fx.hp.v), Math.max(T(z.a) + 0.01, T(z.b))); }
      }
      s.start(T(aS), aS - pl.off); s.stop(T(aE) + 0.01);
    }
    // --- écho ping-pong sur le dernier demi-temps de A ---
    if (busA && zone('echo')) {
      const d = bt / 2, w = 0.9 * fx.echo.v;
      const ein = ctx.createGain(), dL = ctx.createDelay(2), dR = ctx.createDelay(2), lp = ctx.createBiquadFilter(), fb = ctx.createGain(), mg = ctx.createChannelMerger(2), eo = ctx.createGain();
      dL.delayTime.value = d; dR.delayTime.value = d; lp.type = 'lowpass'; lp.Q.value = 0.7; fb.gain.value = 0.55;
      busA.connect(ein); ein.connect(dL); dL.connect(lp); lp.connect(dR); dR.connect(fb); fb.connect(dL);
      dL.connect(mg, 0, 0); dR.connect(mg, 0, 1); mg.connect(eo); eo.connect(out);
      const s0 = T(pl.cutO - d), s1 = T(pl.cutO);
      ein.gain.value = 0; ein.gain.setValueAtTime(0, Math.max(0, s0 - 0.004)); ein.gain.linearRampToValueAtTime(1, s0); ein.gain.setValueAtTime(1, Math.max(s0, s1 - 0.006)); ein.gain.linearRampToValueAtTime(0, s1);
      lp.frequency.setValueAtTime(9000, s0); lp.frequency.exponentialRampToValueAtTime(600, s1 + 2.5);
      eo.gain.value = w; eo.gain.setValueAtTime(w, s1 + 1); eo.gain.linearRampToValueAtTime(0, s1 + 2.8);
    }
    // --- réverb inversée (finit 10 ms avant le hit) ---
    if (zone('swell')) {
      const sb = await swellBuf(pl);
      const s = ctx.createBufferSource(); s.buffer = sb; const g = ctx.createGain(); g.gain.value = 0.42 * fx.swell.v * Math.min(1.5, pl.gB);
      s.connect(g).connect(out);
      const st = pl.Xo - 0.01 - sb.duration;
      s.start(T(st), Math.max(0, pl.Z0 - st));
    }
    // --- montée de bruit filtré (≈ −27 dB) ---
    const zr = zone('riser');
    if (zr) {
      const s = ctx.createBufferSource(); s.buffer = noiseBuf(ctx, zr.b - zr.a + 0.05, 777, 2);
      const hp = ctx.createBiquadFilter(), lp = ctx.createBiquadFilter(), g = ctx.createGain();
      hp.type = 'highpass'; hp.frequency.value = 150; lp.type = 'lowpass'; lp.Q.value = 1.6;
      lp.frequency.setValueAtTime(400, T(zr.a)); lp.frequency.exponentialRampToValueAtTime(9000, T(zr.b));
      const lvl = Math.pow(10, -27 / 20) * fx.riser.v;
      g.gain.value = 0.0005; g.gain.setValueAtTime(0.0005, T(zr.a)); g.gain.exponentialRampToValueAtTime(Math.max(0.0006, lvl), T(zr.b) - 0.008); g.gain.linearRampToValueAtTime(0, T(zr.b));
      s.connect(hp).connect(lp).connect(g).connect(out);
      s.start(T(zr.a)); s.stop(T(zr.b) + 0.01);
    }
    // --- impact : « boum » qui descend de 105 à 40 Hz (+ cymbale) ---
    if (zone('impact')) {
      const t0 = T(pl.Xo), v = fx.impact.v;
      const osc = ctx.createOscillator(), g = ctx.createGain(); osc.type = 'sine';
      osc.frequency.setValueAtTime(105, t0); osc.frequency.exponentialRampToValueAtTime(40, t0 + 0.45);
      g.gain.value = 0; g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.55 * v, t0 + 0.003); g.gain.exponentialRampToValueAtTime(0.001, t0 + 1.2); g.gain.linearRampToValueAtTime(0, t0 + 1.25);
      osc.connect(g).connect(out); osc.start(t0); osc.stop(t0 + 1.3);
      if (fx.impact.cym) {
        const n = ctx.createBufferSource(); n.buffer = noiseBuf(ctx, 1.4, 4321, 2);
        const hp = ctx.createBiquadFilter(), gc = ctx.createGain(); hp.type = 'highpass'; hp.frequency.value = 5500;
        gc.gain.value = 0; gc.gain.setValueAtTime(0, t0); gc.gain.linearRampToValueAtTime(0.16 * v, t0 + 0.002); gc.gain.exponentialRampToValueAtTime(0.001, t0 + 1.3); gc.gain.linearRampToValueAtTime(0, t0 + 1.35);
        n.connect(hp).connect(gc).connect(out); n.start(t0); n.stop(t0 + 1.4);
      }
    }
    // --- B ---
    const bS = Math.max(pl.Z0, pl.bStartO);
    if (pl.Z1 > bS + 0.005 && pl.Ep + (bS - pl.Xo) < pl.bBuf.duration) {
      const s = ctx.createBufferSource(); s.buffer = pl.bBuf;
      const g = ctx.createGain(); s.connect(g);
      let last = g;
      if (o.style === 'fondu' && pl.Xo - bS > 0.05) {
        const cu = new Float32Array(64); for (let i = 0; i < 64; i++) cu[i] = pl.gB * Math.sin(i / 63 * Math.PI / 2);
        g.gain.value = 0; g.gain.setValueCurveAtTime(cu, T(bS), pl.Xo - bS);
        if (o.swap) { const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.Q.value = 0.9; hp.frequency.value = 280; hp.frequency.setValueAtTime(280, T(M - bt / 2)); hp.frequency.exponentialRampToValueAtTime(10, T(M + bt / 2)); g.connect(hp); last = hp; }
      } else { g.gain.value = 0; g.gain.setValueAtTime(0, T(bS)); g.gain.linearRampToValueAtTime(pl.gB, T(bS) + 0.003); }
      last.connect(out);
      s.start(T(bS), Math.max(0, pl.Ep + (bS - pl.Xo)));
    }
    return ctx.startRendering();
  }

  /* ---------- projet : 3 pistes A / Transition / B ---------- */
  function buildProject(pl, ids) {
    const P = SL.newProject();
    P.nom = ('Transition ' + pl.A.nom.slice(0, 16) + ' → ' + pl.B.nom.slice(0, 16)).slice(0, 40);
    P.bpm = Math.round(pl.ra.bpm * 1000) / 1000; P.master.limit = !!pl.o.limit;
    const mk = (nom, col) => { const t = SL.newTrack(nom, col); t.vol = 1; return t; };
    const tA = mk('A · ' + pl.A.nom.slice(0, 20), 0), tT = mk('Transition (' + STYLES[pl.o.style].nom.replace(/^\S+ /, '') + ')', 3), tB = mk('B · ' + pl.B.nom.slice(0, 20), 1);
    const hasA = pl.Z0 - pl.sh > 0.03;
    if (hasA) tA.clips.push(SL.newClip(ids.a, pl.sh, { off: pl.aFrom, dur: pl.Z0 + pl.xf - pl.sh, fo: pl.xf, gain: pl.gA }));
    const bS = pl.Z1 - pl.xf, hasB = pl.bEndO - bS > 0.05;
    tT.clips.push(SL.newClip(ids.t, pl.Z0, { off: 0, dur: pl.Z1 - pl.Z0, fi: hasA ? pl.xf : 0, fo: hasB ? pl.xf : 0.003 }));
    if (hasB) tB.clips.push(SL.newClip(ids.b, bS, { off: pl.Ep + (bS - pl.Xo), dur: pl.bEndO - bS, fi: pl.xf, gain: pl.gB }));
    P.tracks.push(tA, tT, tB);
    P.loop = { on: false, a: Math.max(0, pl.Xo - 8), b: pl.Xo + 8 };
    return P;
  }
  // rendu d'une fenêtre par le même moteur que l'export (sources temporaires)
  async function renderWindow(pl, from, to) {
    SL.src.set('_trT', { id: '_trT', nom: 'transition', buf: pl.tbuf, meta: {}, peaks: null });
    SL.src.set('_trB', { id: '_trB', nom: 'B', buf: pl.bBuf, meta: {}, peaks: null });
    try { return await SL.E.render({ project: buildProject(pl, { a: pl.A.id, t: '_trT', b: '_trB' }), from, to, sr: SL.E.ctx.sampleRate }); }
    finally { SL.src.delete('_trT'); SL.src.delete('_trB'); }
  }
  TR.renderWindow = renderWindow;

  /* ---------- mise à jour ---------- */
  const sig = () => JSON.stringify([TR.idA, TR.idB, TR.exit, TR.entry, TR.o]);
  function schedule(ms) { clearTimeout(timer); timer = setTimeout(() => { TR.refresh().catch(e => console.error(e)); }, ms == null ? 160 : ms); }
  TR.refresh = async function () {
    const v = ++ver;
    const A = SL.src.get(TR.idA), B = SL.src.get(TR.idB);
    if (!A || !B) { TR.plan = null; setStatut([h('span', null, 'Choisis deux morceaux (A puis B)… ou clique sur « Charger la démo ».')]); drawAll(); return null; }
    setStatut([h('span', null, 'Analyse de A et B : tempo, silences, hits…')]);
    let ra, rb;
    try { [ra, rb] = await Promise.all([analyse(A), analyse(B)]); }
    catch (e) { if (v === ver) setStatut([h('span', null, 'Analyse impossible : ' + e.message)]); return null; }
    if (v !== ver) return null;
    if (TR.exitFor !== A.id || TR.exit == null) { TR.exit = autoExit(ra); TR.exitFor = A.id; }
    if (TR.entryFor !== B.id || TR.entry == null) { TR.entry = autoEntry(rb); TR.entryFor = B.id; }
    syncSliders(ra, rb);
    const ratio = ra.bpm / rb.bpm, ecart = Math.abs(ratio - 1), o = TR.o;
    const stretch = ecart > 1e-4 && (o.tempo === 'toujours' || (o.tempo === 'auto' && ecart <= 0.08));
    const tempo = stretch ? ratio : 1;
    let sb;
    try { sb = await stretched(B, tempo); } catch (e) { if (v === ver) setStatut([h('span', null, 'Étirement impossible : ' + e.message)]); return null; }
    if (v !== ver) return null;
    const s = sig();
    const pl = computePlan(A, B, ra, rb, sb.buf, tempo);
    pl.sig = s; pl.stretch = stretch; pl.ratio = ratio; pl.ecart = ecart;
    pl.tbuf = await renderT(pl);
    if (v !== ver) return null;
    TR.plan = pl;
    drawAll(); majStatut(pl);
    return pl;
  };
  TR.ready = async function () {
    for (let i = 0; i < 6; i++) {
      if (TR.plan && TR.plan.sig === sig()) return TR.plan;
      clearTimeout(timer);
      const p = await TR.refresh();
      if (p && p.sig === sig()) return p;
      if (!SL.src.get(TR.idA) || !SL.src.get(TR.idB)) return null;
    }
    return TR.plan;
  };

  /* ---------- actions ---------- */
  function applyStyle(st) {
    const S = STYLES[st], o = TR.o; o.style = st; o.gap = S.gap;
    for (const [k] of FX) o.fx[k].on = !!S.fx[k];
    majCtl();
  }
  TR.setStyle = function (st) { applyStyle(st); schedule(0); };
  TR.auto = async function () {
    TR.nAuto++;
    const A = SL.src.get(TR.idA), B = SL.src.get(TR.idB); if (!A || !B) return;
    const [ra, rb] = await Promise.all([analyse(A), analyse(B)]);
    TR.exit = autoExit(ra); TR.entry = autoEntry(rb); TR.exitFor = A.id; TR.entryFor = B.id;
    TR.o.tempo = 'auto'; TR.o.match = true; TR.o.limit = true;
    applyStyle(TR.o.style);
    for (const [k] of FX) TR.o.fx[k].v = 1;
    TR.o.fx.impact.cym = true;
    majCtl(); schedule(0);
    SL.toast('Points et effets choisis automatiquement', 'ok');
  };
  TR.select = function (a, b) { TR.touched = true; if (a) TR.idA = a; if (b) TR.idB = b; fill(); schedule(0); };
  TR.setExit = function (t) { TR.exit = t; drawOv(); schedule(); };
  TR.setEntry = function (t) { TR.entry = t; drawOv(); schedule(); };
  async function pas(cote, dir) {
    const s = SL.src.get(cote === 'A' ? TR.idA : TR.idB); if (!s) return;
    const r = await analyse(s);
    const list = cote === 'A' ? exitCands(r).filter(x => x.phrase || x.brk) : entryCands(r);
    const pool = list.length ? list : (cote === 'A' ? exitCands(r) : []);
    if (!pool.length) return;
    const cur = cote === 'A' ? TR.exit : TR.entry;
    let nx = dir > 0 ? pool.find(x => x.t > cur + 0.05) : pool.slice().reverse().find(x => x.t < cur - 0.05);
    if (!nx) nx = dir > 0 ? pool[0] : pool[pool.length - 1];
    cote === 'A' ? TR.setExit(nx.t) : TR.setEntry(nx.t);
  }
  TR.pas = pas;
  TR.ecouter = async function () {
    if (SL.E.previewing('tr')) { SL.E.previewStop(); return; }
    await SL.E.resume();
    const pl = await TR.ready(); if (!pl) return SL.toast('Choisis d\'abord deux morceaux', 'warn');
    const from = Math.max(0, Math.min(pl.Xo - 8, pl.o.style === 'fondu' ? pl.Xo - pl.fadeLen - 2 : Infinity)), to = Math.min(pl.Xo + 8, pl.bEndO);
    SL.busy('Préparation de l\'écoute…');
    let buf;
    try { buf = await renderWindow(pl, from, to); } finally { SL.busy(false); }
    TR.prevFrom = from; TR.nEcoute++;
    SL.E.preview(buf, 'tr');
  };
  TR.create = async function (goStudio) {
    const pl = await TR.ready(); if (!pl) { SL.toast('Choisis d\'abord deux morceaux', 'warn'); return null; }
    SL.E.previewStop();
    const idT = SL.addSource(pl.tbuf, 'Transition ' + pl.A.nom.slice(0, 14) + ' → ' + pl.B.nom.slice(0, 14), { transition: true, bpm: pl.ra.bpm, bpmFixe: true, offset: 0 });
    let idB = pl.B.id;
    if (pl.stretch) {
      const c = STR.get(pl.B.id + '|' + pl.tempo.toFixed(5));
      if (!c.id || !SL.src.get(c.id)) c.id = SL.addSource(pl.bBuf, pl.B.nom.slice(0, 30) + ' @' + Math.round(pl.ra.bpm), { bpm: pl.ra.bpm, bpmFixe: true, offset: ((pl.rb.bar0 / pl.tempo) % pl.beatA), key: pl.B.meta.key });
      idB = c.id;
    }
    const P = buildProject(pl, { a: pl.A.id, t: idT, b: idB });
    SL.E.pause();
    SL.setProject(P);
    SL.E.cursor = Math.max(0, pl.Xo - 8);
    SL.emit('bpm'); SL.emit('projet-nom');
    TR.nCreate++; TR.last = { Xo: pl.Xo, Z0: pl.Z0, Z1: pl.Z1, cutO: pl.cutO, style: pl.o.style };
    if (goStudio !== false) { SL.go('studio'); SL.Studio.fit(); }
    SL.toast('Transition posée sur 3 pistes : le hit tombe à ' + SL.fmtTime(pl.Xo, 1) + '. Appuie sur Espace !', 'ok', 4000);
    return P;
  };
  TR.exporter = async function () { const P = await TR.create(); if (P) setTimeout(() => SL.Projet.exportDialog(), 120); };

  /* ---------- démo : deux morceaux fabriqués à partir des démos synthétisées ---------- */
  TR.loadDemo = async function () {
    await SL.E.init(); await SL.E.resume();
    let a = Array.from(SL.src.values()).find(s => s.meta.trDemo === 'A'), b = Array.from(SL.src.values()).find(s => s.meta.trDemo === 'B');
    if (!a || !b) {
      const res = await SL.loadDemo('AB', true);
      SL.busy('Préparation de la démo…');
      try {
        const sr = SL.E.ctx.sampleRate, [dA, dB] = res;
        // A : Néon Nocturne ×2 (16 mesures), avec un temps de silence (break) à la fin de la mesure 12
        const mA = SL.bufChans(dA.mix.buf), bpmA = dA.info.bpm, barA = 4 * 60 / bpmA * sr, LA = mA[0].length, nA = Math.round(16 * barA);
        const A = [new Float32Array(nA), new Float32Array(nA)];
        for (let c = 0; c < 2; c++) for (let i = 0; i < nA; i++) A[c][i] = mA[c][i % LA];
        const b0 = Math.round(11 * barA + 3 * barA / 4), b1 = Math.round(12 * barA), fd = Math.round(sr * 0.008);
        for (let c = 0; c < 2; c++) for (let i = b0 - fd; i < b1; i++) A[c][i] *= i < b0 ? (b0 - i) / fd : 0;
        // B : Brume Lo-fi, intro douce de 4 mesures (piano + voix), un break, puis tout arrive d'un coup
        const bpmB = dB.info.bpm, barB = 4 * 60 / bpmB * sr, mB = SL.bufChans(dB.mix.buf), LB = mB[0].length;
        const gains = { 'Batterie': 0.8, 'Basse': 0.7, 'Piano': 0.7, 'Voix (fredonnée)': 0.75 };
        const sum = [new Float32Array(LB), new Float32Array(LB)], intro = [new Float32Array(LB), new Float32Array(LB)];
        for (const st of dB.stems) {
          const k = gains[st.meta.stemNom] || 0.6, ch = SL.bufChans(st.buf), doux = /Piano|Voix/.test(st.meta.stemNom);
          for (let c = 0; c < 2; c++) for (let i = 0; i < LB; i++) { const v = ch[c][i] * k; sum[c][i] += v; if (doux) intro[c][i] += v; }
        }
        let pk = 0; for (const c of sum) for (let i = 0; i < LB; i++) pk = Math.max(pk, Math.abs(c[i]));
        const sc = pk ? 0.89 / pk : 1, nI = Math.round(4 * barB), nB = nI + LB;
        const B = [new Float32Array(nB), new Float32Array(nB)];
        for (let c = 0; c < 2; c++) { for (let i = 0; i < nI; i++) B[c][i] = intro[c][i % LB] * sc; for (let i = 0; i < LB; i++) B[c][nI + i] = mB[c][i]; }
        const c0 = Math.round(3 * barB + 3 * barB / 4);
        for (let c = 0; c < 2; c++) for (let i = c0 - fd; i < nI; i++) B[c][i] *= i < c0 ? (c0 - i) / fd : 0;
        const meta = (w, d) => ({ trDemo: w, bpm: d.info.bpm, offset: 0, key: d.info.key, bpmFixe: true, camelot: SLDSP.camelot(d.info.key) });
        a = SL.src.get(SL.addSource(SL.mkBuf(A, sr), 'Démo A — Néon Nocturne (sortie)', meta('A', dA)));
        b = SL.src.get(SL.addSource(SL.mkBuf(B, sr), 'Démo B — Brume Lo-fi (entrée)', meta('B', dB)));
      } finally { SL.busy(false); }
    }
    TR.idA = a.id; TR.idB = b.id; TR.touched = true; TR.exit = TR.entry = null;
    fill(); schedule(0);
    return [a.id, b.id];
  };

  /* ---------- interface ---------- */
  function liste() { return Array.from(SL.src.values()).filter(s => !s.meta.transition && s.id[0] !== '_'); }
  function fill() {
    if (!selA) return;
    const all = liste();
    if (!TR.touched || !SL.src.get(TR.idA) || !SL.src.get(TR.idB)) {
      const imp = all.filter(s => s.meta.origine === 'import'), dm = all.filter(s => s.meta.trDemo).sort((x, y) => x.meta.trDemo < y.meta.trDemo ? -1 : 1);
      if (imp.length >= 2) { TR.idA = imp[imp.length - 2].id; TR.idB = imp[imp.length - 1].id; }
      else if (imp.length === 1 && dm.length === 2) { TR.idA = imp[0].id; TR.idB = dm[1].id; }
      else if (dm.length === 2) { TR.idA = dm[0].id; TR.idB = dm[1].id; }
    }
    for (const [sel, id] of [[selA, TR.idA], [selB, TR.idB]]) {
      sel.textContent = '';
      if (!all.length) sel.appendChild(h('option', { value: '' }, '— aucun son —'));
      for (const s of all) sel.appendChild(h('option', { value: s.id, selected: s.id === id }, s.nom));
    }
  }
  function setStatut(kids) { if (!statut) return; statut.textContent = ''; statut.append(...kids); }
  function majStatut(pl) {
    const pc = Math.round(pl.ecart * 100), ba = pl.ra.bpm.toFixed(1), bb = pl.rb.bpm.toFixed(1);
    let tempo;
    if (pl.ecart < 1e-4) tempo = 'même tempo, parfait';
    else if (pl.stretch) tempo = 'B étiré ×' + pl.tempo.toFixed(3) + ' pour battre à ' + ba + ' BPM (sans changer sa hauteur)';
    else tempo = 'écart de ' + pc + ' % : B garde son tempo' + (pl.ecart > 0.08 ? ' (trop différent pour l\'étirer proprement — « Toujours caler » pour forcer)' : '');
    const kids = [h('span', null, 'Tempo ', h('b', null, ba + ' → ' + bb + ' BPM'), ' — ' + tempo)];
    if (pl.o.style === 'fondu' && !pl.stretch && pl.ecart > 0.01) kids.push(h('span', { class: 'tr-warn' }, '⚠ Pour un fondu long, les deux tempos doivent être calés : choisis « Toujours caler B sur A ».'));
    if (pl.o.match) kids.push(h('span', null, 'Volume de B ', h('b', null, (pl.gB >= 1 ? '+' : '') + SL.gainToDb(pl.gB).toFixed(1) + ' dB'), ' pour sonner aussi fort que A'));
    kids.push(h('span', null, 'Le hit tombe à ', h('b', null, SL.fmtTime(pl.Xo, 1)), ' du résultat'));
    setStatut(kids);
  }
  function barInfo(r, t) { const x = (t - r.bar0) / r.beat, n = Math.abs(x - Math.round(x)) * r.beat < 0.06 ? Math.round(x) : Math.floor(x); return { m: Math.floor(n / 4) + 1, b: ((n % 4) + 4) % 4 + 1 }; }
  function majLabels() {
    const A = SL.src.get(TR.idA), B = SL.src.get(TR.idB), ra = A && TR._ra, rb = B && TR._rb;
    if (labA) { labA.textContent = ''; if (ra && TR.exit != null) { const c = exitCands(ra).find(x => Math.abs(x.t - TR.exit) < 0.01); labA.append('Sortie : ', h('b', null, 'fin de la mesure ' + Math.round((TR.exit - ra.bar0) / ra.bar)), ' · ' + SL.fmtTime(TR.exit, 1) + (c && c.brk ? ' · juste avant un silence' : c && c.phrase ? ' · fin de phrase' : '')); } }
    if (labB) { labB.textContent = ''; if (rb && TR.entry != null) { const bi = barInfo(rb, TR.entry), hit = rb.hits.find(x => Math.abs(snapE(rb, x.t) - TR.entry) < 0.05); labB.append('Entrée : ', h('b', null, 'mesure ' + bi.m + (bi.b > 1 ? ', temps ' + bi.b : '')), ' · ' + SL.fmtTime(TR.entry, 1) + (hit ? (hit.brk ? ' · hit après un silence' : ' · gros changement d\'énergie') : '')); } }
  }
  function syncSliders(ra, rb) {
    TR._ra = ra; TR._rb = rb;
    if (slA) { const K = Math.max(1, Math.floor((ra.dur + 0.02 - ra.bar0) / ra.bar)); ui.oA.max = K; slA.input.max = K; slA.setVal(SL.clamp(Math.round((TR.exit - ra.bar0) / ra.bar), 1, K)); }
    if (slB) { const J = Math.max(1, Math.floor((rb.dur - rb.bar0) / rb.beat) - 1); ui.oB.max = J; slB.input.max = J; slB.setVal(SL.clamp(Math.round((TR.entry - rb.bar0) / rb.beat), 0, J)); }
    majLabels();
  }
  function majCtl() {
    const o = TR.o;
    if (!ui.style) return;
    ui.style.maj(); ui.gap.maj(); ui.fondu.hidden = o.style !== 'fondu'; ui.gapW.hidden = o.style === 'fondu';
    for (const [k] of FX) { const c = ui.fx[k]; c.cb.checked = o.fx[k].on; c.sl.setVal(Math.round(o.fx[k].v * 100)); c.el.classList.toggle('off', !o.fx[k].on); }
    ui.cym.checked = o.fx.impact.cym; ui.tempo.value = o.tempo; ui.match.checked = o.match; ui.limit.checked = o.limit; ui.fade.value = String(o.fade); ui.swap.checked = o.swap; ui.portee.value = o.portee;
  }
  function seg(list, get, set) {
    const el = h('div', { class: 'seg' }, list.map(([v, t]) => h('button', { type: 'button', 'data-v': String(v), onclick: () => { set(v); maj(); } }, t)));
    const maj = () => el.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === String(get())));
    maj(); el.maj = maj; return el;
  }
  const tog = (txt, val, fn) => { const cb = h('input', { type: 'checkbox', checked: !!val, onchange: e => fn(e.target.checked) }); return { cb, el: h('label', { class: 'tog' }, cb, h('span', null, txt)) }; };

  TR.init = function () {
    root = SL.$('#v-transition'); if (!root) return;
    const o = TR.o;
    selA = h('select', { 'aria-label': 'Morceau A (celui qui joue)' }); selB = h('select', { 'aria-label': 'Morceau B (celui qui arrive)' });
    selA.addEventListener('change', () => { TR.touched = true; TR.idA = selA.value; schedule(0); });
    selB.addEventListener('change', () => { TR.touched = true; TR.idB = selB.value; schedule(0); });
    SL.on('sources', () => { fill(); });
    cvA = h('canvas', { class: 'tr-ov', 'aria-label': 'Forme d\'onde de A : clique pour choisir le point de sortie' });
    cvB = h('canvas', { class: 'tr-ov', 'aria-label': 'Forme d\'onde de B : clique pour choisir le point d\'entrée' });
    cvT = h('canvas', { class: 'tr-tl', 'aria-label': 'Timeline de la transition' });
    labA = h('div', { class: 'tr-lab' }); labB = h('div', { class: 'tr-lab' });
    ui.oA = { nom: 'Mesure', min: 1, max: 16, pas: 1, val: 1, fmt: v => String(v), onInput: v => { const r = TR._ra; if (r) TR.setExit(r.bar0 + v * r.bar); } };
    ui.oB = { nom: 'Temps', min: 0, max: 64, pas: 1, val: 0, fmt: v => String(v + 1), onInput: v => { const r = TR._rb; if (r) TR.setEntry(Math.max(0, r.bar0 + v * r.beat)); } };
    slA = SL.slider(ui.oA); slB = SL.slider(ui.oB);
    ovEvents(cvA, 'A'); ovEvents(cvB, 'B');
    const deck = (L, sel, cv, lab, sl, txt) => h('div', { class: 'panel mu-deck tr-' + L.toLowerCase() },
      h('div', { class: 'panel-h' }, h('span', { class: 'mu-l' }, L), h('h3', null, txt)),
      h('label', { class: 'sel grand' }, h('span', null, 'Son'), sel),
      cv, lab,
      h('div', { class: 'tr-nav' },
        h('button', { class: 'btn', onclick: () => pas(L, -1) }, '‹ Point précédent'),
        h('button', { class: 'btn', onclick: () => pas(L, 1) }, 'Point suivant ›'),
        h('button', { class: 'mini', onclick: () => { const s = SL.src.get(L === 'A' ? TR.idA : TR.idB); if (!s) return; const id = 'trs' + s.id; if (SL.E.previewing(id)) SL.E.previewStop(); else SL.E.preview(s.buf, id, Math.max(0, (L === 'A' ? TR.exit - 6 : TR.entry) || 0)); } }, '▶ Écouter ici')),
      sl);
    // réglages
    ui.style = seg(Object.keys(STYLES).map(k => [k, STYLES[k].nom]), () => o.style, v => TR.setStyle(v));
    ui.gap = seg([[0, 'Aucun'], [0.25, '¼ temps'], [0.5, '½ temps'], [1, '1 temps']], () => o.gap, v => { o.gap = v; schedule(); });
    ui.gapW = h('div', { class: 'opt' }, h('span', null, 'Silence avant le hit'), ui.gap);
    ui.fade = SL.select([['8', '8 mesures'], ['16', '16 mesures']], String(o.fade), v => { o.fade = +v; schedule(); });
    const swap = tog('Échanger les basses au milieu', o.swap, v => { o.swap = v; schedule(); }); ui.swap = swap.cb;
    ui.fondu = h('div', { class: 'opt', hidden: true }, h('label', { class: 'sel' }, h('span', null, 'Longueur du fondu'), ui.fade), swap.el);
    ui.tempo = SL.select([['auto', 'Auto (si écart ≤ 8 %)'], ['toujours', 'Toujours caler B sur A'], ['jamais', 'Jamais (B garde son tempo)']], o.tempo, v => { o.tempo = v; schedule(0); });
    ui.portee = SL.select([['tout', 'A en entier, puis B en entier'], ['court', 'Juste autour (16 mesures avant/après)']], o.portee, v => { o.portee = v; schedule(); });
    const match = tog('Même volume pour A et B', o.match, v => { o.match = v; schedule(); }); ui.match = match.cb;
    const limit = tog('Limiteur doux sur le master', o.limit, v => { o.limit = v; schedule(); }); ui.limit = limit.cb;
    // effets
    ui.fx = {};
    const fxCards = FX.map(([k, nom, desc, col]) => {
      const t = tog(nom, o.fx[k].on, v => { o.fx[k].on = v; c.el.classList.toggle('off', !v); schedule(); });
      const sl = SL.slider({ nom: 'Intensité', min: 0, max: 150, pas: 5, val: Math.round(o.fx[k].v * 100), def: 100, fmt: v => v + ' %', onInput: v => { o.fx[k].v = v / 100; schedule(); } });
      const extra = k === 'impact' ? (() => { const c2 = tog('+ cymbale', o.fx.impact.cym, v => { o.fx.impact.cym = v; schedule(); }); ui.cym = c2.cb; return c2.el; })() : null;
      const c = { cb: t.cb, sl, el: h('div', { class: 'tr-fxc', 'data-fx': k, style: { '--c': col } }, h('div', { class: 'tr-fxh' }, t.el, extra), h('p', null, desc), sl) };
      ui.fx[k] = c; return c.el;
    });
    btnEcoute = h('button', { class: 'btn plein grand', id: 'trEcoute', onclick: () => TR.ecouter() }, '▶ Écouter la transition');
    SL.on('preview', () => { const on = SL.E.previewing('tr'); btnEcoute.textContent = on ? '■ Arrêter' : '▶ Écouter la transition'; btnEcoute.classList.toggle('on', on); });
    statut = h('div', { class: 'compat tr-statut' });
    root.append(
      h('div', { class: 'vue-h' }, h('h2', null, 'Transition'), h('p', null, 'Passe d\'un morceau A à un morceau B comme un DJ. Sillon trouve le tempo, un bon moment pour quitter A et un « hit » pour faire entrer B, puis ajoute les effets, calés sur le rythme. Un clic, c\'est prêt.'),
        h('button', { class: 'btn', onclick: () => TR.loadDemo() }, '♫ Charger la démo'),
        h('button', { class: 'btn', onclick: () => SL.$('#fichier').click() }, '⤒ Importer mes morceaux')),
      h('div', { class: 'mu-grid' }, deck('A', selA, cvA, labA, slA, 'A : le morceau qui joue'), h('div', { class: 'mu-x' }, '→'), deck('B', selB, cvB, labB, slB, 'B : le morceau qui arrive')),
      statut,
      h('div', { class: 'panel tr-time' }, h('div', { class: 'panel-h' }, h('h3', null, 'La transition'), h('small', null, 'zoom autour du hit')),
        cvT,
        h('div', { class: 'tr-leg' }, h('span', null, h('i', { style: { background: '#a78bfa' } }), 'A'), h('span', null, h('i', { style: { background: '#f472b6' } }), 'B'), h('span', null, h('i', { style: { background: 'rgba(251,191,36,.45)' } }), 'silence'),
          FX.map(([k, , , col, court]) => h('span', null, h('i', { style: { background: col } }), court)), h('span', null, h('i', { style: { background: '#a3e635' } }), 'fondu')),
        h('div', { class: 'rangee' }, btnEcoute,
          h('button', { class: 'btn', onclick: () => TR.auto() }, '🪄 Remplir automatiquement'),
          h('button', { class: 'btn', onclick: () => TR.create() }, '⇥ Créer dans le studio'),
          h('button', { class: 'btn', onclick: () => TR.exporter() }, '⬇ Exporter…'))),
      h('div', { class: 'panel tr-styles' }, h('div', { class: 'panel-h' }, h('h3', null, 'Style')),
        h('div', { class: 'mu-opts' },
          h('div', { class: 'opt' }, h('span', null, 'Style'), ui.style),
          ui.gapW, ui.fondu,
          h('label', { class: 'sel' }, h('span', null, 'Tempo'), ui.tempo),
          h('label', { class: 'sel' }, h('span', null, 'Longueur'), ui.portee),
          match.el, limit.el)),
      h('div', { class: 'panel' }, h('div', { class: 'panel-h' }, h('h3', null, 'Effets'), h('small', null, 'tous calés sur les temps de A')), h('div', { class: 'tr-fx' }, fxCards)));
    majCtl();
    fill();
    window.addEventListener('resize', () => { if (document.body.classList.contains('vue-transition')) drawAll(); });
    if (window.ResizeObserver) { let lw = 0; new ResizeObserver(en => { const w = Math.round(en[0].contentRect.width); if (w && w !== lw) { lw = w; drawAll(); } }).observe(root); }
    requestAnimationFrame(boucle);
  };
  TR.show = async function () {
    fill();
    const ok = SL.src.get(TR.idA) && SL.src.get(TR.idB);
    if (!ok && !TR._demoTried && SL.E.ctx) { TR._demoTried = true; try { await TR.loadDemo(); } catch (e) { console.error(e); } return; }
    drawAll(); schedule(0);
  };

  /* ---------- dessin ---------- */
  const COL = { A: '#a78bfa', B: '#f472b6' };
  function ovEvents(cv, L) {
    let drag = false;
    const set = e => {
      const s = SL.src.get(L === 'A' ? TR.idA : TR.idB), r = L === 'A' ? TR._ra : TR._rb; if (!s || !r) return;
      const b = cv.getBoundingClientRect(), t = SL.clamp((e.clientX - b.left) / b.width, 0, 1) * s.buf.duration;
      if (L === 'A') { const k = SL.clamp(Math.round((t - r.bar0) / r.bar), 1, Math.max(1, Math.floor((r.dur + 0.02 - r.bar0) / r.bar))); TR.setExit(r.bar0 + k * r.bar); }
      else { const hit = entryCands(r).filter(x => x.hit).find(x => Math.abs(x.t - t) < Math.max(0.3, s.buf.duration / b.width * 6)); TR.setEntry(hit ? hit.t : Math.max(0, r.bar0 + Math.round((t - r.bar0) / r.beat) * r.beat)); }
      majLabels();
    };
    cv.addEventListener('pointerdown', e => { drag = true; try { cv.setPointerCapture(e.pointerId); } catch (_) { } set(e); });
    cv.addEventListener('pointermove', e => { if (drag) set(e); });
    const up = () => { drag = false; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  }
  function drawOne(cv, L) {
    cv.style.width = '100%'; cv.style.height = '';
    const W = cv.clientWidth, H = cv.clientHeight || 70; if (!W) return;
    const g = SL.canvasFit(cv, W, H), s = SL.src.get(L === 'A' ? TR.idA : TR.idB), r = L === 'A' ? TR._ra : TR._rb;
    g.fillStyle = '#0a0712'; g.fillRect(0, 0, W, H);
    if (!s) { g.fillStyle = '#6f6788'; g.font = '13px system-ui'; g.textAlign = 'center'; g.fillText('Choisis un son', W / 2, H / 2 + 4); return; }
    const dur = s.buf.duration, pk = SL.peaks(s), X = t => t / dur * W;
    if (r) {
      g.fillStyle = 'rgba(251,191,36,.22)'; for (const b of r.breaks) g.fillRect(X(b.a), 0, Math.max(2, X(b.b) - X(b.a)), H);
      for (let k = 0, t = r.bar0; t < dur; t += r.bar, k++) if (k % 4 === 0) { g.fillStyle = k % 8 === 0 ? 'rgba(255,255,255,.12)' : 'rgba(255,255,255,.05)'; g.fillRect(X(t), 0, 1, H); }
    }
    for (let x = 0; x < W; x++) { const t = x / W * dur, [mn, mx] = SL.peakRange(pk, t, t + dur / W); g.fillStyle = COL[L]; g.fillRect(x, H / 2 - mx * H * 0.44, 1, Math.max(1, (mx - mn) * H * 0.44)); }
    if (r && L === 'B') { g.fillStyle = '#5eead4'; for (const c of entryCands(r)) if (c.hit) { const x = X(c.t); g.beginPath(); g.moveTo(x - 5, 0); g.lineTo(x + 5, 0); g.lineTo(x, 8); g.fill(); } }
    if (r && L === 'A') { g.fillStyle = '#fbbf24'; for (const c of exitCands(r)) if (c.brk) { const x = X(c.t); g.beginPath(); g.moveTo(x - 4, H); g.lineTo(x + 4, H); g.lineTo(x, H - 7); g.fill(); } }
    const sel = L === 'A' ? TR.exit : TR.entry;
    if (sel != null) {
      const x = X(sel);
      g.fillStyle = 'rgba(7,5,12,.62)'; if (L === 'A') g.fillRect(x, 0, W - x, H); else g.fillRect(0, 0, x, H);
      g.fillStyle = L === 'A' ? '#f472b6' : '#5eead4'; g.fillRect(x - 1, 0, 3, H);
      g.font = '700 11px system-ui'; g.textAlign = L === 'A' ? 'right' : 'left'; g.fillText(L === 'A' ? 'sortie' : 'entrée', L === 'A' ? Math.max(40, x - 5) : Math.min(W - 40, x + 6), 12);
    }
  }
  function drawOv() { if (cvA) { drawOne(cvA, 'A'); drawOne(cvB, 'B'); } majLabels(); }
  function drawTl(play) {
    const cv = cvT; if (!cv) return;
    cv.style.width = '100%';
    const W = cv.clientWidth; if (!W) return;
    const pl = TR.plan, nz = pl ? pl.zones.length : 0;
    const RU = 16, LA = 48, H = RU + LA * 2 + 14 + Math.max(1, nz) * 13 + 6;
    const g = SL.canvasFit(cv, W, H);
    g.fillStyle = '#0a0712'; g.fillRect(0, 0, W, H);
    if (!pl) { g.fillStyle = '#6f6788'; g.font = '13px system-ui'; g.textAlign = 'center'; g.fillText('La transition apparaîtra ici', W / 2, H / 2); return; }
    const t0 = Math.max(0, Math.min(pl.Xo - 8, pl.Z0 - 0.6)), t1 = Math.max(pl.Xo + 6, pl.Z1 + 0.4), pps = W / (t1 - t0), X = t => (t - t0) * pps;
    const yA = RU + 2, yB = yA + LA + 4, yF = yB + LA + 8;
    // grille des mesures de A, numérotées par rapport au hit
    g.font = '600 10px system-ui'; g.textAlign = 'center';
    for (let k = Math.ceil((t0 - pl.Xo) / pl.barA); pl.Xo + k * pl.barA <= t1; k++) {
      const x = X(pl.Xo + k * pl.barA);
      g.fillStyle = k === 0 ? 'rgba(244,114,182,.0)' : 'rgba(255,255,255,.08)'; g.fillRect(x, RU, 1, H - RU);
      g.fillStyle = k === 0 ? '#f472b6' : '#6f6788'; if (k) g.fillText((k > 0 ? '+' : '') + k, x, 11);
    }
    if (pl.cutO < pl.Xo - 0.005) { g.fillStyle = 'rgba(251,191,36,.18)'; g.fillRect(X(pl.cutO), RU, Math.max(1, X(pl.Xo) - X(pl.cutO)), yF - RU - 4); }
    const lane = (y, s, mapT, from, to, col) => {
      const pk = SL.peaks(s), d = s.buf.duration;
      for (let x = 0; x < W; x++) {
        const t = t0 + x / pps, st = mapT(t), st2 = mapT(t + 1 / pps); if (st < 0 || st > d) continue;
        const [mn, mx] = SL.peakRange(pk, Math.min(st, st2), Math.max(st, st2) + 1e-4);
        g.fillStyle = t >= from && t <= to ? col : 'rgba(255,255,255,.1)';
        g.fillRect(x, y + LA / 2 - mx * LA * 0.46, 1, Math.max(1, (mx - mn) * LA * 0.46));
      }
    };
    lane(yA, pl.A, t => t - pl.off, pl.sh, pl.aEndO, COL.A);
    lane(yB, pl.B, t => (pl.Ep + t - pl.Xo) * pl.tempo, pl.bStartO, pl.bEndO, COL.B);
    g.font = '800 11px system-ui'; g.textAlign = 'left'; g.fillStyle = COL.A; g.fillText('A', 5, yA + 12); g.fillStyle = COL.B; g.fillText('B', 5, yB + 12);
    // effets
    const COLS = Object.fromEntries(FX.map(f => [f[0], f[3]])); COLS.fondu = '#a3e635';
    const NOMS = Object.fromEntries(FX.map(f => [f[0], f[4]])); NOMS.fondu = 'Fondu';
    g.font = '600 10px system-ui';
    pl.zones.forEach((z, i) => {
      const y = yF + i * 13, x0 = X(z.a), x1 = Math.max(x0 + 3, X(z.b));
      g.fillStyle = COLS[z.k]; g.globalAlpha = 0.85; SL.rrect(g, x0, y, x1 - x0, 9, 3); g.fill(); g.globalAlpha = 1;
      g.fillStyle = '#e8e2f6'; g.textAlign = x1 + 70 < W ? 'left' : 'right'; g.fillText(NOMS[z.k], x1 + 70 < W ? x1 + 4 : x0 - 4, y + 8);
    });
    // le hit
    const xh = X(pl.Xo); g.fillStyle = '#f472b6'; g.fillRect(xh - 1, RU - 2, 2, H - RU); g.font = '800 10px system-ui'; g.textAlign = 'center'; g.fillText('HIT', xh, 11);
    if (play != null) { const xp = X(play); g.fillStyle = '#fff'; g.fillRect(xp - 1, RU, 2, H - RU); }
  }
  function drawAll() { drawOv(); drawTl(); }
  TR.draw = drawAll;
  function boucle() {
    requestAnimationFrame(boucle);
    if (!document.body.classList.contains('vue-transition')) return;
    const E = SL.E;
    if (E.prev && E.prev.id === 'tr' && TR.plan) { drawTl(TR.prevFrom + (E.ctx.currentTime - E.prev.t)); TR._was = true; }
    else if (TR._was) { TR._was = false; drawTl(); }
  }
})();
