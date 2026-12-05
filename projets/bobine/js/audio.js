/* Bobine — moteur audio : lecture, mixage hors ligne, fondus, EQ, ducking automatique, détection du rythme */
(function () {
  'use strict';
  const BB = window.BB;

  const A = BB.A = { ctx: null, nodes: [], t0: 0, c0: 0, actif: false };

  A.init = function () {
    if (A.ctx) return A.ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    A.ctx = new AC({ latencyHint: 'interactive' });
    A.master = A.ctx.createGain();
    A.limit = A.ctx.createDynamicsCompressor(); A.limit.threshold.value = -1.5; A.limit.knee.value = 2; A.limit.ratio.value = 16; A.limit.attack.value = 0.002; A.limit.release.value = 0.12;
    A.an = A.ctx.createAnalyser(); A.an.fftSize = 2048; A.an.smoothingTimeConstant = 0.6;
    A.master.connect(A.limit); A.limit.connect(A.an); A.an.connect(A.ctx.destination);
    return A.ctx;
  };
  A.resume = async function () { A.init(); if (A.ctx.state !== 'running') { try { await A.ctx.resume(); } catch (e) { } } };

  /* rôle audio d'un clip pour le ducking */
  A.role = function (c, tr) {
    if (c.role && c.role !== 'auto') return c.role;
    if (tr && tr.role) return tr.role;
    const m = BB.medias.get(c.src);
    if (m && m.meta && m.meta.voix) return 'voix';
    if (c.type === 'video') return BB.P.ducking.videoVoix === false ? 'effet' : 'voix';
    return 'musique';
  };

  /* clips audibles */
  A.audibles = function () {
    const out = [];
    for (const tr of BB.P.tracks) {
      if (tr.muet || tr.type === 'texte') continue;
      for (const c of tr.clips) {
        if (c.freeze) continue;
        const m = BB.medias.get(c.src);
        if (!m || !m.buf || !m.hasAudio && m.type !== 'audio') continue;
        if (c.type === 'video' && c.muetAudio) continue;
        if (c.type !== 'audio' && c.type !== 'video') continue;
        out.push({ c, tr, m });
      }
    }
    return out;
  };

  /* enveloppe de ducking (multiplicateur de gain pour la musique), 20 points / seconde */
  let duckCache = { ver: -1, env: null };
  A.duck = function () {
    const D = BB.P.ducking || {};
    if (!D.on) return null;
    if (duckCache.ver === BB.ver) return duckCache.env;
    const R = 20, dur = BB.duree() + 1, n = Math.ceil(dur * R) + 2;
    const act = new Float32Array(n);
    let voix = 0;
    for (const { c, tr, m } of A.audibles()) {
      if (A.role(c, tr) !== 'voix') continue;
      voix++;
      const buf = m.buf, d0 = buf.getChannelData(0), sr = buf.sampleRate, win = Math.floor(sr * 0.05);
      const i0 = Math.max(0, Math.floor(c.start * R)), i1 = Math.min(n - 1, Math.ceil((c.start + c.dur) * R));
      for (let i = i0; i < i1; i++) {
        const tb = i / R, st = BB.srcTime(c, tb), s0 = Math.floor(st * sr);
        let e = 0, k = 0; for (let j = s0; j < Math.min(d0.length, s0 + win); j += 4) { e += d0[j] * d0[j]; k++; }
        const rms = Math.sqrt(e / Math.max(1, k)) * BB.pv(c, 'vol', tb - c.start) * tr.vol;
        if (rms > 0.018) act[i] = 1;
      }
    }
    if (!voix) { duckCache = { ver: BB.ver, env: null }; return null; }
    // lissage : anticipation 0,15 s, relâchement 0,6 s
    const g = new Float32Array(n), prof = 1 - BB.dbToGain(D.niveau == null ? -12 : D.niveau);
    const ant = Math.round(0.15 * R), rel = Math.round(0.6 * R);
    const ouvert = new Float32Array(n);
    for (let i = 0; i < n; i++) if (act[i]) for (let j = Math.max(0, i - ant); j <= Math.min(n - 1, i + rel); j++) ouvert[j] = 1;
    let v = 0;
    for (let i = 0; i < n; i++) { const cible = ouvert[i]; v += (cible - v) * (cible > v ? 0.45 : 0.18); g[i] = 1 - prof * v; }
    duckCache = { ver: BB.ver, env: g };
    return g;
  };

  /* courbe de gain d'un clip (volume animé × fondus × ducking × piste) */
  function courbe(c, tr, l0, duck, musique) {
    const R = 50, d = c.dur - l0, n = Math.max(2, Math.ceil(d * R) + 1), out = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const l = l0 + (i / (n - 1)) * d;
      let g = BB.pv(c, 'vol', l) * tr.vol;
      if (c.fadeIn > 0) g *= Math.sin(Math.PI / 2 * BB.clamp(l / c.fadeIn, 0, 1));
      if (c.fadeOut > 0) g *= Math.sin(Math.PI / 2 * BB.clamp((c.dur - l) / c.fadeOut, 0, 1));
      if (duck && musique) { const k = (c.start + l) * 20, i0 = Math.floor(k), f = k - i0; const a = duck[Math.min(duck.length - 1, i0)], b = duck[Math.min(duck.length - 1, i0 + 1)]; g *= a + (b - a) * f; }
      out[i] = Math.max(0, g);
    }
    return out;
  }

  /* construit le graphe audio à partir du temps t0 du montage, lancé à `when` (temps du contexte) */
  A.construire = function (ctx, dest, t0, when, fin) {
    const nodes = [], duck = A.duck();
    for (const { c, tr, m } of A.audibles()) {
      const end = c.start + c.dur;
      if (end <= t0 + 1e-3) continue;
      if (fin != null && c.start >= fin) continue;
      const l0 = Math.max(0, t0 - c.start);
      const startAt = when + Math.max(0, c.start - t0);
      const buf = c.reverse ? BB.bufRev(m) : m.buf;
      const st = BB.srcTime(c, c.start + l0);
      const off = c.reverse ? Math.max(0, m.buf.duration - st) : st;
      const rest = c.dur - l0;
      if (rest <= 0.005 || off >= buf.duration) continue;
      const s = ctx.createBufferSource(); s.buffer = buf; s.playbackRate.value = c.speed;
      const g = ctx.createGain();
      const cv = courbe(c, tr, l0, duck, A.role(c, tr) === 'musique');
      g.gain.value = cv[0];
      try { g.gain.setValueCurveAtTime(cv, startAt, Math.max(0.01, rest)); } catch (e) { g.gain.value = cv[0]; }
      let x = s;
      const eq = c.eq || {};
      const filt = (type, f, gain, q) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; if (gain != null) b.gain.value = gain; if (q) b.Q.value = q; x.connect(b); x = b; nodes.push(b); };
      if (eq.passeHaut > 0) filt('highpass', eq.passeHaut, null, 0.7);
      if (eq.debruit) { filt('highpass', 110, null, 0.7); filt('lowpass', 7500, null, 0.6); filt('peaking', 3000, 2, 1); }
      if (eq.grave) filt('lowshelf', 180, eq.grave);
      if (eq.medium) filt('peaking', 1400, eq.medium, 0.9);
      if (eq.aigu) filt('highshelf', 5200, eq.aigu);
      x.connect(g); g.connect(dest);
      s.start(startAt, off, rest * c.speed);
      nodes.push(s, g);
    }
    return nodes;
  };

  /* lecture temps réel */
  A.start = function (t0) {
    A.init(); A.stop();
    const when = A.ctx.currentTime + 0.06;
    A.master.gain.value = BB.Player.mute ? 0 : (BB.P.volume == null ? 1 : BB.P.volume);
    A.nodes = A.construire(A.ctx, A.master, t0, when);
    A.t0 = t0; A.c0 = when; A.actif = true;
  };
  A.stop = function () {
    for (const n of A.nodes) { try { if (n.stop) n.stop(); n.disconnect(); } catch (e) { } }
    A.nodes = []; A.actif = false;
  };
  A.now = function () {
    if (!A.ctx) return A.t0;
    let lat = 0;
    try { lat = (A.ctx.outputLatency || 0) + (A.ctx.baseLatency || 0); } catch (e) { }
    return A.t0 + Math.max(0, A.ctx.currentTime - A.c0 - lat * 0.5);
  };
  A.niveau = function () {
    if (!A.an || !A.actif) return 0;
    const d = new Float32Array(A.an.fftSize); A.an.getFloatTimeDomainData(d);
    let m = 0; for (let i = 0; i < d.length; i += 2) { const v = Math.abs(d[i]); if (v > m) m = v; }
    return m;
  };

  /* mixage hors ligne pour l'export */
  A.mixer = async function (t0, dur, sr) {
    sr = sr || 48000;
    const ctx = new OfflineAudioContext(2, Math.max(1, Math.ceil(dur * sr)), sr);
    const master = ctx.createGain(); master.gain.value = BB.P.volume == null ? 1 : BB.P.volume;
    const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -1.5; lim.knee.value = 2; lim.ratio.value = 16; lim.attack.value = 0.002; lim.release.value = 0.12;
    master.connect(lim); lim.connect(ctx.destination);
    A.construire(ctx, master, t0, 0, t0 + dur);
    return await ctx.startRendering();
  };

  /* ---------- détection du rythme ---------- */
  function fft(re, im) {
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
    for (let len = 2; len <= n; len <<= 1) {
      const a = -2 * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a);
      for (let i = 0; i < n; i += len) {
        let cr = 1, ci = 0;
        for (let j = 0; j < len / 2; j++) {
          const ur = re[i + j], ui = im[i + j], k = i + j + len / 2;
          const vr = re[k] * cr - im[k] * ci, vi = re[k] * ci + im[k] * cr;
          re[i + j] = ur + vr; im[i + j] = ui + vi; re[k] = ur - vr; im[k] = ui - vi;
          const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
        }
      }
    }
  }
  A.rythme = function (buf, t0, t1) {
    const sr0 = buf.sampleRate, dec = Math.max(1, Math.round(sr0 / 11025)), sr = sr0 / dec;
    const a = Math.floor((t0 || 0) * sr0), b = Math.min(buf.length, Math.floor((t1 || buf.duration) * sr0));
    const chs = []; for (let c = 0; c < Math.min(2, buf.numberOfChannels); c++) chs.push(buf.getChannelData(c));
    const n = Math.floor((b - a) / dec), x = new Float32Array(n);
    for (let i = 0; i < n; i++) { let s = 0; for (const d of chs) for (let k = 0; k < dec; k++) s += d[a + i * dec + k] || 0; x[i] = s / (dec * chs.length); }
    const N = 512, hop = 128, F = Math.max(0, Math.floor((n - N) / hop));
    const onset = new Float32Array(F), onsetB = new Float32Array(F), prev = new Float32Array(N / 2), re = new Float32Array(N), im = new Float32Array(N), win = new Float32Array(N);
    for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N);
    for (let f = 0; f < F; f++) {
      for (let i = 0; i < N; i++) { re[i] = x[f * hop + i] * win[i]; im[i] = 0; }
      fft(re, im);
      let s = 0, sb = 0;
      for (let k = 1; k < N / 2; k++) { const mag = Math.log(1 + 100 * Math.hypot(re[k], im[k])); const d = mag - prev[k]; if (d > 0) { s += d * (k < 20 ? 1.6 : 1); if (k < 12) sb += d; } prev[k] = mag; }
      onset[f] = s; onsetB[f] = sb;
    }
    // soustraction de la moyenne locale
    const fps = sr / hop, W = Math.round(fps * 0.4), o = new Float32Array(F);
    const lisse = src => { const out = new Float32Array(F); let acc = 0; const q = []; for (let i = 0; i < F; i++) { q.push(src[i]); acc += src[i]; if (q.length > W) acc -= q.shift(); out[i] = Math.max(0, src[i] - acc / q.length); } return out; };
    o.set(lisse(onset));
    const oB = lisse(onsetB); let mo = 1e-9, mb = 1e-9; for (let i = 0; i < F; i++) { if (o[i] > mo) mo = o[i]; if (oB[i] > mb) mb = oB[i]; }
    const oP = new Float32Array(F); for (let i = 0; i < F; i++) oP[i] = o[i] / mo + 1.5 * oB[i] / mb;
    // tempo par autocorrélation pondérée
    let best = 0, bestLag = 0;
    const lagMin = Math.floor(fps * 60 / 190), lagMax = Math.ceil(fps * 60 / 65);
    const ac = new Float32Array(lagMax + 2);
    for (let L = lagMin; L <= lagMax + 1; L++) { let s = 0; for (let i = 0; i + L < F; i++) s += o[i] * o[i + L]; ac[L] = s / Math.max(1, F - L); }
    for (let L = lagMin; L <= lagMax; L++) {
      const bpm = 60 * fps / L, w = Math.exp(-0.5 * Math.pow(Math.log2(bpm / 118) / 0.9, 2));
      const sc = (ac[L] + 0.5 * (ac[2 * L] || 0) + 0.25 * (ac[Math.round(L / 2)] || 0)) * w;
      if (sc > best) { best = sc; bestLag = L; }
    }
    if (!bestLag) return { bpm: 0, beats: [] };
    // affinage sub-échantillon
    const y0 = ac[bestLag - 1] || 0, y1 = ac[bestLag], y2 = ac[bestLag + 1] || 0, den = y0 - 2 * y1 + y2;
    const lag = bestLag + (den ? 0.5 * (y0 - y2) / den : 0);
    let bpm = 60 * fps / lag;
    // arrondi doux si proche d'un entier
    if (Math.abs(bpm - Math.round(bpm)) < 0.6) bpm = Math.round(bpm);
    const P = 60 * fps / bpm;
    // phase
    let bp = 0, bs = -1;
    for (let ph = 0; ph < P; ph += 0.5) { let s = 0; for (let k = ph; k < F; k += P) s += oP[Math.round(k)] || 0; if (s > bs) { bs = s; bp = ph; } }
    while (bp - P > -N / (2 * hop) - 2) bp -= P;
    const beats = [];
    for (let k = bp; k < F; k += P) beats.push(+((t0 || 0) + Math.max(0, (k * hop + N / 2 + hop) / sr)).toFixed(3));
    // premier temps de chaque mesure : le temps le plus fort parmi 4 positions
    let fort = 0, fs = -1;
    for (let r = 0; r < 4; r++) { let s = 0; for (let i = r; i < beats.length; i += 4) s += oP[Math.max(0, Math.round(bp + i * P))] || 0; if (s > fs) { fs = s; fort = r; } }
    return { bpm: Math.round(bpm * 10) / 10, beats, fort };
  };
})();
