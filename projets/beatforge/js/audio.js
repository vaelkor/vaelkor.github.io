/* BeatForge — moteur audio (Web Audio API, tout est synthétisé) */
(function () {
  'use strict';
  const BF = window.BF = window.BF || {};
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  BF.mtof = mtof;
  BF.VEL = [0, 0.38, 0.75, 1];
  BF.PROBA = [1, 0.75, 0.5, 0.25];
  BF.SAMPLES = BF.SAMPLES || {}; // id -> { buf, norm }

  function makeNoise(ctx, sec, lo) {
    const len = Math.floor(ctx.sampleRate * sec), b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
    if (!lo) { for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; }
    else { let v = 0; for (let i = 0; i < len; i++) { if (i % 14 === 0) v = (Math.random() < 0.5 ? -1 : 1) * (0.55 + Math.random() * 0.45); d[i] = v; } }
    return b;
  }
  // somme de 6 carrés inharmoniques (cymbale façon 808), base 40 Hz
  function makeMetal(ctx) {
    const sr = ctx.sampleRate, len = sr, b = ctx.createBuffer(1, len, sr), d = b.getChannelData(0);
    const R = [2, 3, 4.16, 5.43, 6.79, 8.21].map(r => r * 40), ph = R.map(() => Math.random());
    for (let i = 0; i < len; i++) { let v = 0; for (let k = 0; k < 6; k++) { const x = (ph[k] + R[k] * i / sr) % 1; v += x < 0.5 ? 1 : -1; } d[i] = v / 6; }
    return b;
  }
  function makeIR(ctx, sec) {
    const sr = ctx.sampleRate, len = Math.max(1, Math.floor(sr * sec)), b = ctx.createBuffer(2, len, sr), pre = Math.floor(sr * 0.012);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch); let lp = 0;
      for (let i = 0; i < len; i++) {
        if (i < pre) { d[i] = 0; continue; }
        const x = (i - pre) / (len - pre), n = Math.random() * 2 - 1;
        lp += (1 - 0.88 * x) * (n - lp);
        d[i] = lp * Math.pow(1 - x, 2.6) * (x < 0.04 && Math.random() < 0.02 ? 3 : 1);
      }
    }
    return b;
  }
  function makeCrackle(ctx) {
    const sr = ctx.sampleRate, len = sr * 4, b = ctx.createBuffer(1, len, sr), d = b.getChannelData(0);
    let lp = 0;
    for (let i = 0; i < len; i++) { lp += 0.08 * ((Math.random() * 2 - 1) - lp); let v = lp * 0.25; if (Math.random() < 0.0004) v += (Math.random() * 2 - 1) * 0.9; d[i] = v; }
    return b;
  }
  // écrêteur doux du limiteur : linéaire jusqu'à 0,85 puis tend vers 0,955 (≈ -0,4 dBFS).
  // L'entrée est divisée par 2 avant le WaveShaper (qui n'accepte que [-1, 1]) : la courbe couvre donc ±2.
  let ceilCv = null;
  function ceilingCurve() {
    if (ceilCv) return ceilCv;
    const n = 8193, cv = new Float32Array(n), K = 0.85, R = 0.105;
    for (let i = 0; i < n; i++) { const y = (i / (n - 1) * 2 - 1) * 2, a = Math.abs(y); cv[i] = Math.sign(y) * (a <= K ? a : K + R * Math.tanh((a - K) / R)); }
    return (ceilCv = cv);
  }
  BF.ceilingCurve = ceilingCurve;
  function filterFreqs(x, sr) {
    let lpF = 20000, hpF = 10;
    if (x < 0.48) lpF = 90 * Math.pow(20000 / 90, x / 0.48);
    if (x > 0.52) hpF = 10 * Math.pow(6000 / 10, (x - 0.52) / 0.48);
    return [Math.min(lpF, sr * 0.45), hpF];
  }
  BF.filterFreqs = filterFreqs;

  class Engine {
    constructor(ctx) {
      const c = this.ctx = ctx;
      this.noise = makeNoise(c, 2, false); this.noiseLo = makeNoise(c, 1, true); this.metal = makeMetal(c);
      this.curves = {}; this.st = null;
      this.mix = c.createGain();
      this.color = this.filt('lowpass', 20000, 0.4);
      this.hp = this.filt('highpass', 10, 0.7);
      this.lp = this.filt('lowpass', 20000, 0.7);
      this.master = c.createGain();
      this.sat = c.createWaveShaper(); this.sat.curve = this.curve(1.15); this.sat.oversample = '2x';
      this.comp = c.createDynamicsCompressor();
      this.comp.threshold.value = -9; this.comp.knee.value = 8; this.comp.ratio.value = 5; this.comp.attack.value = 0.003; this.comp.release.value = 0.18;
      this.out = c.createGain(); this.out.gain.value = 0.95;
      // limiteur master : compresseur rapide (ratio 20, attaque 1 ms) + écrêteur doux de sécurité (plafond ≈ -0,4 dBFS)
      this.lim = c.createDynamicsCompressor();
      this.lim.threshold.value = -1.5; this.lim.knee.value = 0; this.lim.ratio.value = 20; this.lim.attack.value = 0.001; this.lim.release.value = 0.08;
      // le compresseur Web Audio ajoute un gain de compensation automatique (spec : (1 / gain à 0 dBFS)^0,6) :
      // on l'annule pour que le limiteur ne change pas le niveau sous le seuil (vérifié par les tests : écart < 0,05 dB)
      const fullDb = -1.5 + 1.5 / 20, makeupDb = -0.6 * fullDb;
      this.clipIn = this.gain(0.5 * Math.pow(10, -makeupDb / 20)); this.clip = c.createWaveShaper(); this.clip.curve = ceilingCurve(); this.clip.oversample = 'none';
      this.post = c.createGain(); // sortie finale (mesures, enregistrement)
      this.analyser = c.createAnalyser(); this.analyser.fftSize = 2048; this.analyser.smoothingTimeConstant = 0.78;
      this.mix.connect(this.color).connect(this.hp).connect(this.lp).connect(this.master).connect(this.sat).connect(this.comp).connect(this.out);
      this.lim.connect(this.clipIn).connect(this.clip).connect(this.post);
      this.limOn = null; this.setLimiter(true);
      this.post.connect(this.analyser).connect(c.destination);
      // nettoyage des voix (temps réel seulement) : chaque coup passe par un gain débranché après sa fin
      this.rt = !(typeof OfflineAudioContext !== 'undefined' && c instanceof OfflineAudioContext);
      this.live = []; this.lastSweep = 0;
      // réverb & écho
      this.revIn = c.createGain(); this.conv = c.createConvolver(); this.revOut = c.createGain();
      this.revIn.connect(this.conv).connect(this.revOut).connect(this.mix);
      this.delIn = c.createGain(); this.dly = c.createDelay(2); this.dlyLP = this.filt('lowpass', 3200, 0.5);
      this.dlyFb = c.createGain(); this.dlyFb.gain.value = 0.38; this.delOut = c.createGain();
      this.delIn.connect(this.dly).connect(this.dlyLP).connect(this.dlyFb).connect(this.dly);
      this.dlyLP.connect(this.delOut).connect(this.mix);
      // bus & tranches de console : in -> volume -> panoramique -> bus ; envois après le volume
      this.drumBus = c.createGain(); this.drumBus.connect(this.mix);
      this.pumpG = c.createGain(); this.pumpG.connect(this.mix);
      this.strips = [];
      for (let i = 0; i < 12; i++) {
        const s = { in: c.createGain(), g: c.createGain(), r: c.createGain(), d: c.createGain(), pan: c.createStereoPanner ? c.createStereoPanner() : null };
        s.in.connect(s.g);
        const bus = i < 10 ? this.drumBus : this.pumpG;
        if (s.pan) s.g.connect(s.pan).connect(bus); else s.g.connect(bus);
        s.g.connect(s.r).connect(this.revIn); s.g.connect(s.d).connect(this.delIn);
        this.strips.push(s);
      }
      this.crackleG = c.createGain(); this.crackleG.gain.value = 0; this.crackleG.connect(this.mix); this.crackleSrc = null;
      this.clickG = c.createGain(); this.clickG.gain.value = 0.5; this.clickG.connect(c.destination); // métronome : hors du mix
      this.ohChoke = null; this.b808Choke = null; this.bassChoke = null; this.last808 = 0;
      this.kitId = null; this.liveFilter = false; this.autoOn = false;
    }

    setLimiter(on) {
      on = !!on; if (this.limOn === on) return;
      try { this.out.disconnect(); } catch (e) { }
      this.out.connect(on ? this.lim : this.post);
      this.limOn = on;
    }
    // sortie d'un coup : en temps réel, un gain dédié débranché quand le son est fini (pas de fuite de nœuds)
    hitOut(dest, t, dur) {
      if (!this.rt) return dest;
      const g = this.ctx.createGain(); g.connect(dest);
      this.live.push({ at: t + dur + 0.25, n: g });
      return g;
    }
    trash(n, at) { if (this.rt) this.live.push({ at: at + 0.25, n }); }
    sweep(now, force) {
      if (!force && now - this.lastSweep < 0.5) return 0;
      this.lastSweep = now;
      let k = 0;
      const keep = [];
      for (const x of this.live) { if (force || x.at <= now) { try { x.n.disconnect(); } catch (e) { } k++; } else keep.push(x); }
      this.live = keep;
      return k;
    }
    // vumètres par tranche (créés seulement quand le mixeur est affiché)
    stripMeters() {
      if (this.strips[0].an) return;
      this.strips.forEach(s => { const a = this.ctx.createAnalyser(); a.fftSize = 512; a.smoothingTimeConstant = 0; (s.pan || s.g).connect(a); s.an = a; s.buf = new Float32Array(512); });
    }
    stripLevel(i) {
      const s = this.strips[i]; if (!s.an) return 0;
      s.an.getFloatTimeDomainData(s.buf); let p = 0;
      for (let k = 0; k < s.buf.length; k++) { const a = Math.abs(s.buf[k]); if (a > p) p = a; }
      return p;
    }
    filt(type, f, q) { const n = this.ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q == null ? 0.7 : q; return n; }
    curve(drive) {
      const k = Math.round(drive * 20) / 20;
      if (this.curves[k]) return this.curves[k];
      const n = 2048, cv = new Float32Array(n), norm = Math.tanh(k);
      for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; cv[i] = Math.tanh(k * x) / norm; }
      return (this.curves[k] = cv);
    }
    shaper(drive) { const s = this.ctx.createWaveShaper(); s.curve = this.curve(drive); return s; }
    shaperTo(d, out) { const s = this.shaper(d); s.connect(out); return s; }
    gain(v) { const g = this.ctx.createGain(); g.gain.value = v == null ? 1 : v; return g; }
    osc(type, f) { const o = this.ctx.createOscillator(); if (type === 'pulse') o.setPeriodicWave(this.pulseWave()); else o.type = type; o.frequency.value = f; return o; }
    pulseWave() {
      if (this._pw) return this._pw;
      const N = 64, re = new Float32Array(N), im = new Float32Array(N), D = 0.25;
      for (let n = 1; n < N; n++) { re[n] = Math.sin(2 * Math.PI * n * D) / (n * Math.PI); im[n] = (1 - Math.cos(2 * Math.PI * n * D)) / (n * Math.PI); }
      return (this._pw = this.ctx.createPeriodicWave(re, im));
    }
    noiseSrc(t, dur, lo) {
      const s = this.ctx.createBufferSource(); s.buffer = lo ? this.noiseLo : this.noise; s.loop = true;
      s.start(t, Math.random() * (s.buffer.duration - 0.1)); s.stop(t + dur + 0.03); return s;
    }
    env(g, t, v, a, hold, dec) {
      const p = g.gain; p.setValueAtTime(0, t); p.linearRampToValueAtTime(v, t + a);
      if (hold > 0) p.setValueAtTime(v, t + a + hold);
      p.exponentialRampToValueAtTime(0.0001, t + a + hold + dec);
      return t + a + hold + dec;
    }
    wobble(t, end) {
      const d = this.kit.wobble; if (!d) return null;
      const o = this.osc('sine', 0.55), g = this.gain(d); o.connect(g); o.start(t); if (end) o.stop(end); return { g, o };
    }

    /* ---------- réglages ---------- */
    setKit(id) {
      const kit = BF.KITS[id] || BF.KITS.trap;
      if (this.kitId === id) return;
      this.kitId = id; this.kit = kit;
      const vp = {};
      for (const k in BF.VOICES) vp[k] = Object.assign({}, BF.VOICES[k], (kit.voices || {})[k] || {});
      this.vp = vp;
      this.conv.buffer = makeIR(this.ctx, kit.revSize || 2.4);
      const t = this.ctx.currentTime;
      this.color.frequency.setValueAtTime(kit.color || 20000, t);
      if (kit.crackle && !this.crackleBuf) this.crackleBuf = makeCrackle(this.ctx);
      this.crackleG.gain.setValueAtTime(kit.crackle || 0, t);
    }
    applyAll(st) { this.st = st; this.setKit(st.kit); this.applyMix(st); this.applyFx(st); this.setBpm(st.bpm); this.setLimiter(st.lim !== 0); }
    applyMix(st) {
      const t = this.ctx.currentTime, anySolo = st.mix.some(m => m.s), sends = this.kit.sends;
      st.mix.forEach((m, i) => {
        const on = m.m ? 0 : (anySolo && !m.s ? 0 : 1), s = this.strips[i];
        s.g.gain.setTargetAtTime(m.v * on, t, 0.012);
        s.r.gain.setTargetAtTime(m.rv == null ? sends[i][0] : m.rv, t, 0.02);
        s.d.gain.setTargetAtTime(m.dl == null ? sends[i][1] : m.dl, t, 0.02);
        if (s.pan) s.pan.pan.setTargetAtTime(m.pan || 0, t, 0.02);
      });
      this.master.gain.setTargetAtTime(st.vol * 1.12, t, 0.02); // +2 dB : compense le panoramique à puissance constante
    }
    applyFx(st) {
      const t = this.ctx.currentTime, fx = st.fx;
      this.revOut.gain.setTargetAtTime(fx.rev * 1.6, t, 0.03);
      this.delOut.gain.setTargetAtTime(fx.del * 1.1, t, 0.03);
      this.setFilter(fx.fx, fx.fy, true);
    }
    // filtre DJ : x<0.5 passe-bas, x>0.5 passe-haut ; y = résonance
    setFilterAt(t, x, y, tc) {
      tc = tc || 0.02;
      const [lpF, hpF] = filterFreqs(x, this.ctx.sampleRate), q = 0.7 + y * 13;
      this.lp.frequency.setTargetAtTime(lpF, t, tc); this.hp.frequency.setTargetAtTime(hpF, t, tc);
      this.lp.Q.setTargetAtTime(x < 0.48 ? q : 0.7, t, tc); this.hp.Q.setTargetAtTime(x > 0.52 ? q : 0.7, t, tc);
    }
    setFilter(x, y, slow) { this.setFilterAt(this.ctx.currentTime, x, y, slow ? 0.03 : 0.015); }
    setBpm(bpm) { this.dly.delayTime.setTargetAtTime(Math.min(1.9, 0.75 * 60 / bpm), this.ctx.currentTime, 0.05); }
    pumpHit(t, sd) {
      const a = this.st.fx.pump; if (!a) return;
      const p = this.pumpG.gain;
      p.cancelScheduledValues(t); p.setValueAtTime(1 - 0.85 * a, t); p.setTargetAtTime(1, t + 0.015, sd * 1.15);
    }
    startCrackle(t) {
      if (!this.kit.crackle || !this.crackleBuf || this.crackleSrc) return;
      const s = this.ctx.createBufferSource(); s.buffer = this.crackleBuf; s.loop = true; s.connect(this.crackleG); s.start(t); this.crackleSrc = s;
    }
    stopCrackle(t) { if (this.crackleSrc) { try { this.crackleSrc.stop(t); } catch (e) { } this.crackleSrc = null; } }
    click(t, accent) {
      const o = this.osc('sine', accent ? 1760 : 1175), g = this.gain(0);
      this.env(g, t, accent ? 0.9 : 0.6, 0.001, 0.005, 0.05);
      o.connect(g).connect(this.clickG); o.start(t); o.stop(t + 0.08);
    }

    /* ---------- batterie ---------- */
    drum(i, t, vel, opt) {
      const id = BF.TRACKS[i].id, p = this.vp[id], m = this.st.mix[i];
      let semis = m.p || 0;
      if (opt && opt.n8) semis += opt.n8;
      const k = Math.pow(2, semis / 12);
      const S = m.smp && BF.SAMPLES[m.smp.id];
      const out = this.hitOut(this.strips[i].in, t, S ? S.buf.duration / k : id === 'b808' ? p.dec + 0.5 : Math.max(2.5, (p.dec || 0) + 0.5));
      if (S && this.sample(m.smp, t, vel, k, out, i)) return;
      const v = vel * p.g;
      if (p.son && this[p.son]) return this[p.son](t, v, p, k, out); // voix propres à un kit (china, ride, cymbale…)
      switch (id) {
        case 'kick': return this.kick(t, v, p, k, out);
        case 'snare': return this.snare(t, v, p, k, out);
        case 'clap': return this.clap(t, v, p, k, out);
        case 'ch': return this.hat(t, v, p, k, out, false);
        case 'oh': return this.hat(t, v, p, k, out, true);
        case 'tomL': case 'tomH': return this.tom(t, v, p, k, out);
        case 'rim': return this.rim(t, v, p, k, out);
        case 'perc': return this.perc(t, v, p, k, out);
        case 'b808': return this.b808(t, v, p, k, out, opt && opt.glide);
      }
    }
    // son perso (micro / fichier)
    sample(smp, t, vel, k, out, i) {
      const S = BF.SAMPLES[smp.id]; if (!S) return false;
      const dur = S.buf.duration, a = clamp01(smp.a) * dur, b = Math.max(a + 0.01, clamp01(smp.b == null ? 1 : smp.b) * dur);
      const src = this.ctx.createBufferSource(); src.buffer = S.buf; src.playbackRate.value = k;
      const len = (b - a) / k, g = this.gain(0), v = vel * S.norm * 0.9;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.003);
      g.gain.setValueAtTime(v, t + Math.max(0.004, len - 0.012)); g.gain.linearRampToValueAtTime(0, t + len);
      src.connect(g).connect(out); src.start(t, a, b - a); src.stop(t + len + 0.02);
      return true;
    }
    kick(t, v, p, k, out) {
      if (p.chip) {
        const o = this.osc('triangle', 380 * k), g = this.gain(0);
        o.frequency.setValueAtTime(380 * k, t); o.frequency.exponentialRampToValueAtTime(42 * k, t + 0.09);
        const end = this.env(g, t, v * 1.1, 0.001, 0.03, 0.2);
        const q = this.osc('square', 160 * k), qg = this.gain(0);
        q.frequency.setValueAtTime(160 * k, t); q.frequency.exponentialRampToValueAtTime(40, t + 0.05);
        this.env(qg, t, v * 0.25, 0.001, 0, 0.05);
        o.connect(g).connect(out); q.connect(qg).connect(out);
        o.start(t); o.stop(end + 0.02); q.start(t); q.stop(t + 0.08);
        return;
      }
      const o = this.osc('sine', p.f0 * k), g = this.gain(0);
      o.frequency.setValueAtTime(p.f0 * k, t);
      o.frequency.exponentialRampToValueAtTime(p.f1 * k, t + p.pd);
      o.frequency.exponentialRampToValueAtTime(p.f1 * k * 0.92, t + p.pd + p.dec);
      const end = this.env(g, t, v, 0.0015, p.hold, p.dec);
      o.connect(g).connect(this.shaper(p.drive)).connect(out);
      o.start(t); o.stop(end + 0.03);
      if (p.click) {
        const n = this.noiseSrc(t, 0.02), f = this.filt('highpass', p.clickF, 0.8), cg = this.gain(0);
        this.env(cg, t, p.click * v * 0.6, 0.0005, 0, 0.012); n.connect(f).connect(cg).connect(out);
      }
      if (p.tick) { // « clic » de la mailloche sur la peau (grosse caisse metal : chaque coup reste lisible en double pédale)
        const o2 = this.osc('triangle', 2400 * k), tg = this.gain(0), bp = this.filt('bandpass', 2600, 0.9);
        o2.frequency.setValueAtTime(2600 * k, t); o2.frequency.exponentialRampToValueAtTime(900 * k, t + 0.012);
        const e2 = this.env(tg, t, p.tick * v, 0.0004, 0.001, 0.014);
        o2.connect(bp).connect(tg).connect(out); o2.start(t); o2.stop(e2 + 0.01);
      }
      if (p.skin) {
        const n = this.noiseSrc(t, 0.4), f = this.filt('lowpass', 420, 1.2), sg = this.gain(0);
        this.env(sg, t, p.skin * v, 0.004, 0, 0.32); n.connect(f).connect(sg).connect(out);
      }
    }
    snare(t, v, p, k, out) {
      const o = this.osc(p.chip ? 'square' : 'triangle', p.body * k), g = this.gain(0);
      o.frequency.setValueAtTime(p.body * k * 1.15, t); o.frequency.exponentialRampToValueAtTime(p.body * k * 0.78, t + 0.06);
      const e1 = this.env(g, t, v * p.bodyG * (p.chip ? 0.5 : 1), 0.001, 0.005, p.bdec);
      o.connect(g).connect(out); o.start(t); o.stop(e1 + 0.02);
      const n = this.noiseSrc(t, p.ndec + 0.05, p.chip), hp = this.filt('highpass', p.hp * k, 0.7), lp = this.filt('lowpass', p.lp, 0.5), ng = this.gain(0);
      this.env(ng, t, v * p.nG, 0.001, 0.008, p.ndec);
      n.connect(hp).connect(lp).connect(ng).connect(out);
      if (p.crack) { // 2e mode de la peau + bruit saturé : caisse claire qui claque (metal / rock)
        const o2 = this.osc('triangle', p.body * k * 1.62), g2 = this.gain(0);
        o2.frequency.setValueAtTime(p.body * k * 1.9, t); o2.frequency.exponentialRampToValueAtTime(p.body * k * 1.55, t + 0.03);
        const e2 = this.env(g2, t, v * p.crack * 0.6, 0.0008, 0.004, 0.07);
        o2.connect(g2).connect(out); o2.start(t); o2.stop(e2 + 0.02);
        const n2 = this.noiseSrc(t, 0.12), bp = this.filt('bandpass', 2400, 0.7), g3 = this.gain(0);
        this.env(g3, t, v * p.crack * 0.35, 0.0008, 0.004, 0.09);
        n2.connect(bp).connect(this.shaper(3)).connect(g3).connect(out);
      }
    }
    // cymbales métalliques (kit Metal) : 6 carrés inharmoniques (buffer « metal ») + bruit, filtrés
    metalSrc(t, end, rate) {
      const ms = this.ctx.createBufferSource(); ms.buffer = this.metal; ms.loop = true; ms.playbackRate.value = rate;
      ms.start(t, Math.random() * 0.9); ms.stop(end + 0.03); return ms;
    }
    china(t, v, p, k, out) { // china : sale, criarde, attaque très marquée
      const end = t + p.dec, g = this.gain(0), hp = this.filt('highpass', 1800 * Math.min(k, 1.6), 0.7), pk = this.filt('peaking', 4300, 1.4), sum = this.gain(1);
      pk.gain.value = 7;
      const G = g.gain; G.setValueAtTime(0, t); G.linearRampToValueAtTime(v, t + 0.0012);
      G.exponentialRampToValueAtTime(v * 0.32, t + 0.07); G.exponentialRampToValueAtTime(0.0001, end);
      this.metalSrc(t, end, 2.9 * k).connect(this.gain(0.6)).connect(sum);
      this.metalSrc(t, end, 4.37 * k).connect(this.gain(0.45)).connect(sum);
      this.noiseSrc(t, p.dec).connect(this.gain(0.55)).connect(sum);
      sum.connect(this.shaper(3.5)).connect(hp).connect(pk).connect(g).connect(out);
    }
    cymbale(t, v, p, k, out) { // crash : grande nappe brillante qui s'ouvre puis s'éteint
      const end = t + p.dec, g = this.gain(0), hp = this.filt('highpass', 3200 * Math.min(k, 1.6), 0.6), sh = this.filt('highshelf', 8000, 0.7), sum = this.gain(1);
      sh.gain.value = 4;
      const G = g.gain; G.setValueAtTime(0, t); G.linearRampToValueAtTime(v, t + 0.002);
      G.exponentialRampToValueAtTime(v * 0.55, t + 0.12); G.exponentialRampToValueAtTime(0.0001, end);
      this.metalSrc(t, end, 1.9 * k).connect(this.filt('bandpass', 6500, 0.45)).connect(this.gain(0.8)).connect(sum);
      this.metalSrc(t, end, 3.3 * k).connect(this.gain(0.35)).connect(sum);
      this.noiseSrc(t, p.dec).connect(this.gain(0.7)).connect(sum);
      sum.connect(hp).connect(sh).connect(g).connect(out);
    }
    ride(t, v, p, k, out) { // ride : « ping » net + petit lavis
      const end = t + p.dec, g = this.gain(0), bp = this.filt('bandpass', 5200 * Math.min(k, 1.6), 1.1);
      const G = g.gain; G.setValueAtTime(0, t); G.linearRampToValueAtTime(v * 0.8, t + 0.001); G.exponentialRampToValueAtTime(v * 0.25, t + 0.06); G.exponentialRampToValueAtTime(0.0001, end);
      this.metalSrc(t, end, 3.1 * k).connect(bp).connect(g).connect(out);
      [[3150, 0.5, 0.5], [4870, 0.3, 0.35], [7210, 0.18, 0.22]].forEach(([f, a, d]) => {
        const o = this.osc('sine', f * k), og = this.gain(0), e = this.env(og, t, v * a * 0.45, 0.0006, 0, d * p.dec);
        o.connect(og).connect(out); o.start(t); o.stop(e + 0.02);
      });
      const n = this.noiseSrc(t, 0.03), nf = this.filt('highpass', 6000, 0.7), ng = this.gain(0);
      this.env(ng, t, v * 0.35, 0.0004, 0, 0.012); n.connect(nf).connect(ng).connect(out);
    }
    clap(t, v, p, k, out) {
      const n = this.noiseSrc(t, p.dec + 0.06, p.chip), bp = this.filt('bandpass', p.f * k, p.q), hp = this.filt('highpass', 500, 0.7), g = this.gain(0);
      const G = g.gain; G.setValueAtTime(0, t);
      for (let i = 0; i < 3; i++) { const tt = t + i * 0.0105; G.setValueAtTime(v, tt); G.exponentialRampToValueAtTime(v * 0.12, tt + 0.0095); }
      G.setValueAtTime(v, t + 0.032); G.exponentialRampToValueAtTime(0.0001, t + 0.032 + p.dec);
      n.connect(bp).connect(hp).connect(g).connect(out);
    }
    hat(t, v, p, k, out, open) {
      const g = this.gain(0), bp = this.filt('bandpass', p.bpf * Math.min(k, 1.6), 0.8), hp = this.filt('highpass', p.hp * Math.min(k, 1.6), 0.7);
      const end = this.env(g, t, v, 0.001, open ? 0.02 : 0, p.dec);
      let dest = g;
      if (open) { const ck = this.gain(1); g.connect(ck); dest = ck; this.ohChoke = ck; }
      else if (this.ohChoke) { const cg = this.ohChoke.gain; cg.setValueAtTime(1, Math.max(0, t - 0.001)); cg.setTargetAtTime(0, t, 0.006); this.ohChoke = null; }
      dest.connect(out); hp.connect(g);
      if (p.chip) { this.noiseSrc(t, p.dec + 0.05, true).connect(hp); return; }
      bp.connect(hp);
      const ms = this.ctx.createBufferSource(); ms.buffer = this.metal; ms.loop = true; ms.playbackRate.value = p.base / 40 * k;
      ms.connect(this.gain(0.95)).connect(bp); ms.start(t, Math.random() * 0.9); ms.stop(end + 0.02);
      this.noiseSrc(t, p.dec + 0.05).connect(this.gain(p.noise)).connect(hp);
    }
    tom(t, v, p, k, out) {
      const f = p.f * k, o = this.osc(p.chip ? 'square' : 'sine', f), g = this.gain(0);
      o.frequency.setValueAtTime(f * 1.6, t); o.frequency.exponentialRampToValueAtTime(f, t + p.pd);
      o.frequency.exponentialRampToValueAtTime(f * 0.85, t + p.pd + p.dec);
      const end = this.env(g, t, v * (p.chip ? 0.6 : 1), 0.002, 0.01, p.dec);
      o.connect(g).connect(p.chip ? out : this.shaperTo(1.4, out)); o.start(t); o.stop(end + 0.03);
      if (p.noise && !p.chip) {
        const n = this.noiseSrc(t, 0.25), lp = this.filt('lowpass', Math.min(3000, f * 14), 0.8), ng = this.gain(0);
        this.env(ng, t, v * p.noise, 0.001, 0, 0.1 + p.dec * 0.15); n.connect(lp).connect(ng).connect(out);
      }
    }
    rim(t, v, p, k, out) {
      const g = this.gain(0), hp = this.filt('highpass', 250, 0.7);
      const o1 = this.osc(p.chip ? 'square' : 'triangle', p.f1 * k), o2 = this.osc('square', p.f2 * k);
      o1.connect(this.gain(0.55)).connect(hp); o2.connect(this.gain(0.22)).connect(hp); hp.connect(g).connect(out);
      const end = this.env(g, t, v, 0.0005, 0.002, p.dec);
      o1.start(t); o2.start(t); o1.stop(end + 0.02); o2.stop(end + 0.02);
      const n = this.noiseSrc(t, 0.03), nf = this.filt('bandpass', 3000, 1), ng = this.gain(0);
      this.env(ng, t, v * 0.4, 0.0005, 0, 0.015); n.connect(nf).connect(ng).connect(out);
    }
    perc(t, v, p, k, out) {
      const type = p.type;
      if (type === 'cowbell') {
        const bp = this.filt('bandpass', 1000 * k, 0.9), g = this.gain(0);
        const o1 = this.osc('square', p.f * k), o2 = this.osc('square', p.f * k * 1.48);
        o1.connect(bp); o2.connect(bp); bp.connect(g).connect(out);
        const G = g.gain; G.setValueAtTime(0, t); G.linearRampToValueAtTime(v, t + 0.001);
        G.exponentialRampToValueAtTime(v * 0.3, t + 0.04); G.exponentialRampToValueAtTime(0.0001, t + p.dec);
        o1.start(t); o2.start(t); o1.stop(t + p.dec + 0.02); o2.stop(t + p.dec + 0.02);
      } else if (type === 'conga') {
        const o = this.osc('sine', p.f * k), g = this.gain(0);
        o.frequency.setValueAtTime(p.f * k * 1.35, t); o.frequency.exponentialRampToValueAtTime(p.f * k, t + 0.03);
        const end = this.env(g, t, v, 0.001, 0.005, p.dec);
        o.connect(g).connect(out); o.start(t); o.stop(end + 0.02);
        const n = this.noiseSrc(t, 0.02), f = this.filt('bandpass', 2500, 1), ng = this.gain(0);
        this.env(ng, t, v * 0.3, 0.0005, 0, 0.01); n.connect(f).connect(ng).connect(out);
      } else if (type === 'shaker') {
        const n = this.noiseSrc(t, 0.12), bp = this.filt('bandpass', 6500 * k, 1.2), hp = this.filt('highpass', 3500, 0.7), g = this.gain(0);
        const G = g.gain; G.setValueAtTime(0, t); G.linearRampToValueAtTime(v, t + 0.014); G.exponentialRampToValueAtTime(0.0001, t + 0.09);
        n.connect(bp).connect(hp).connect(g).connect(out);
      } else if (type === 'anvil') {
        const R = [1, 2.76, 5.4, 8.93, 13.3], A = [1, 0.6, 0.4, 0.25, 0.14], D = [1.4, 1, 0.6, 0.4, 0.25];
        const hp = this.filt('highpass', 300, 0.7); hp.connect(out);
        R.forEach((r, i) => {
          const f = p.f * k * r; if (f > this.ctx.sampleRate * 0.45) return;
          const o = this.osc('sine', f), g = this.gain(0), end = this.env(g, t, v * A[i] * 0.45, 0.001, 0, D[i] * p.dec);
          o.connect(g).connect(hp); o.start(t); o.stop(end + 0.02);
        });
        const n = this.noiseSrc(t, 0.05), f = this.filt('highpass', 2000, 0.7), ng = this.gain(0);
        this.env(ng, t, v * 0.5, 0.0005, 0, 0.03); n.connect(f).connect(ng).connect(out);
      } else if (type === 'squeak') { // grincement de lit (jersey club)
        const o = this.osc('sine', p.f * k), o2 = this.osc('triangle', p.f * k * 2.01), g = this.gain(0);
        const F = o.frequency, F2 = o2.frequency;
        F.setValueAtTime(p.f * k * 0.8, t); F.exponentialRampToValueAtTime(p.f * k * 1.25, t + 0.06); F.exponentialRampToValueAtTime(p.f * k * 0.9, t + 0.12);
        F2.setValueAtTime(p.f * k * 1.6, t); F2.exponentialRampToValueAtTime(p.f * k * 2.5, t + 0.06); F2.exponentialRampToValueAtTime(p.f * k * 1.8, t + 0.12);
        const G = g.gain; G.setValueAtTime(0, t); G.linearRampToValueAtTime(v, t + 0.01); G.setValueAtTime(v * 0.8, t + 0.08); G.exponentialRampToValueAtTime(0.0001, t + 0.16);
        o.connect(g); o2.connect(this.gain(0.3)).connect(g); g.connect(out);
        o.start(t); o2.start(t); o.stop(t + 0.18); o2.stop(t + 0.18);
      } else if (type === 'timbale') {
        const f = p.f * k, o = this.osc('sine', f), o2 = this.osc('triangle', f * 2.3), g = this.gain(0), bp = this.filt('bandpass', f * 3, 1.5);
        o.frequency.setValueAtTime(f * 1.15, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.02);
        const end = this.env(g, t, v, 0.001, 0, p.dec);
        o.connect(g); o2.connect(this.gain(0.25)).connect(g); g.connect(out);
        o.start(t); o2.start(t); o.stop(end + 0.02); o2.stop(end + 0.02);
        const n = this.noiseSrc(t, 0.2), ng = this.gain(0);
        this.env(ng, t, v * 0.35, 0.0005, 0, 0.12); n.connect(bp).connect(ng).connect(out);
      } else { // blip 8-bit
        const o = this.osc('square', p.f * k), g = this.gain(0);
        o.frequency.setValueAtTime(p.f * k, t); o.frequency.setValueAtTime(p.f * k * 1.5, t + 0.03); o.frequency.setValueAtTime(p.f * k * 2, t + 0.06);
        const end = this.env(g, t, v, 0.001, 0.07, 0.06);
        o.connect(g).connect(out); o.start(t); o.stop(end + 0.02);
      }
    }
    b808(t, v, p, k, out, glide) {
      const f = mtof(24 + this.st.key) * k;
      const o = this.osc(p.chip ? 'triangle' : 'sine', f), g = this.gain(0);
      if (glide && this.last808) { // glisse depuis la note précédente
        o.frequency.setValueAtTime(this.last808, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.12);
      } else {
        o.frequency.setValueAtTime(f * (p.chip ? 1.5 : p.punch), t); o.frequency.exponentialRampToValueAtTime(f, t + 0.045);
      }
      this.last808 = f;
      const end = this.env(g, t, v, glide ? 0.01 : 0.002, 0.03, p.dec);
      const ck = this.gain(1);
      if (this.b808Choke) { const cg = this.b808Choke.gain; cg.setValueAtTime(1, Math.max(0, t - 0.001)); cg.setTargetAtTime(0, t, glide ? 0.02 : 0.01); }
      this.b808Choke = ck;
      o.connect(g).connect(this.shaper(p.drive)).connect(ck).connect(out);
      o.start(t); o.stop(end + 0.03);
    }

    /* ---------- synthé & basse ----------
       note(..., dur) : note de durée connue. noteOn(...) : note tenue, renvoie { release(t) } */
    note(which, midi, t, dur, vel) { return this._note(which, midi, t, dur, vel); }
    noteOn(which, midi, t, vel) { return this._note(which, midi, t, null, vel); }
    _note(which, midi, t, dur, vel) {
      const st = this.st, bass = which === 'bass';
      const P = bass ? (BF.BASSES[st.bass] || BF.BASSES.sub) : (BF.SYNTHS[st.synth] || BF.SYNTHS.pluck);
      const out = this.strips[bass ? 11 : 10].in;
      let glideFrom = 0;
      if (bass && this.bassChoke && this.bassChoke.end > t - 0.03) { // basse monophonique (+ glisse)
        if (P.glide) glideFrom = this.bassChoke.f;
        const cg = this.bassChoke.g.gain; cg.setValueAtTime(1, Math.max(0, t - 0.002)); cg.setTargetAtTime(0, t, P.glide ? 0.012 : 0.006);
      }
      const ck = this.gain(1); ck.connect(out);
      const f = mtof(midi + 12 * (P.oct || 0));
      const h = P.kind === 'fm' ? this.voiceFM(P, f, t, dur, vel, ck) : P.kind === 'vox' ? this.voiceVox(P, f, t, dur, vel, ck) : this.voiceSub(P, f, t, dur, vel, ck, glideFrom);
      if (h.end != null) this.trash(ck, h.end);
      else { const r0 = h.release; h.release = tt => { const e = r0(tt); if (e != null) this.trash(ck, e); return e; }; }
      if (bass) { const bc = { g: ck, end: h.end == null ? Infinity : h.end, f }; this.bassChoke = bc; const r = h.release; h.release = tt => { const e = r(tt); bc.end = e; return e; }; }
      return h;
    }
    _ampEnv(P, G, t, peak, stops, dur) {
      G.setValueAtTime(0, t); G.linearRampToValueAtTime(peak, t + P.a);
      G.setTargetAtTime(peak * P.s, t + P.a, P.d / 3);
      let done = false;
      const release = tr => {
        if (done) return; done = true;
        tr = Math.max(tr, t + P.a + 0.01);
        G.setTargetAtTime(0, tr, P.r / 3);
        const end = tr + P.r * 2.2 + 0.05;
        for (const o of stops) try { o.stop(end); } catch (e) { }
        return end;
      };
      const h = { release, end: null };
      if (dur != null) h.end = release(t + dur);
      else setTimeout(() => { if (!done && this.ctx.state === 'running') release(this.ctx.currentTime); }, 12000); // sécurité
      return h;
    }
    voiceSub(P, f, t, dur, v, out, glideFrom) {
      const c = this.ctx, nyq = c.sampleRate * 0.45;
      const fb = P.fbRel ? f * P.fbRel : P.fb;
      const flt = this.filt(P.ft || 'lowpass', Math.min(fb, nyq), P.q), vg = this.gain(0);
      const fe = (P.fe || 0) * (0.6 + 0.4 * v), F = flt.frequency;
      F.setValueAtTime(Math.min(fb, nyq), t);
      F.linearRampToValueAtTime(Math.min(fb + fe, nyq), t + (P.fa || 0.005));
      F.setTargetAtTime(Math.min(fb + fe * (P.fs || 0), nyq), t + (P.fa || 0.005), (P.fd || 0.2) / 3);
      const stops = [];
      let vib = null;
      if (P.vib) {
        const vo = this.osc('sine', P.vib[0]), vgn = this.gain(0);
        vgn.gain.setValueAtTime(0, t); vgn.gain.linearRampToValueAtTime(P.vib[1], t + P.vib[2] + 0.3);
        vo.connect(vgn); vo.start(t); stops.push(vo); vib = vgn;
      }
      const wob = this.wobble(t); if (wob) stops.push(wob.o);
      for (const o of P.o) {
        const ff = f * Math.pow(2, o.oct || 0) * (o.r || 1);
        const os = this.osc(o.w, ff); os.detune.value = o.d || 0;
        if (glideFrom) { os.frequency.setValueAtTime(glideFrom * Math.pow(2, o.oct || 0) * (o.r || 1), t); os.frequency.exponentialRampToValueAtTime(ff, t + P.glide); }
        else if (P.pe) { os.frequency.setValueAtTime(ff * P.pe[0], t); os.frequency.exponentialRampToValueAtTime(ff, t + P.pe[1]); }
        if (vib) vib.connect(os.detune);
        if (wob) wob.g.connect(os.detune);
        os.connect(this.gain(o.g)).connect(flt);
        os.start(t); stops.push(os);
      }
      let last = flt;
      if (P.drive) { const sh = this.shaper(P.drive); flt.connect(sh); last = sh; }
      last.connect(vg).connect(out);
      return this._ampEnv(P, vg.gain, t, v * P.gain * (glideFrom ? 0.95 : 1), stops, dur);
    }
    voiceFM(P, f, t, dur, v, out) {
      const car = this.osc('sine', f), mod = this.osc('sine', f * P.ratio), mg = this.gain(0), vg = this.gain(0);
      mg.gain.setValueAtTime(P.i0 * f * (0.6 + 0.5 * v), t); mg.gain.setTargetAtTime(P.i1 * f, t, P.id / 3);
      mod.connect(mg).connect(car.frequency);
      const stops = [car, mod];
      const wob = this.wobble(t); if (wob) { wob.g.connect(car.detune); wob.g.connect(mod.detune); stops.push(wob.o); }
      car.connect(vg).connect(out);
      car.start(t); mod.start(t);
      if (P.ratio2) {
        const m2 = this.osc('sine', f * P.ratio2), m2g = this.gain(0);
        m2g.gain.setValueAtTime(P.i2 * f, t); m2g.gain.setTargetAtTime(0, t, P.i2d);
        m2.connect(m2g).connect(car.frequency); m2.start(t); m2.stop(t + 0.6);
      }
      return this._ampEnv(P, vg.gain, t, v * P.gain, stops, dur);
    }
    // voix synthétique : dents de scie -> 3 formants (« a »)
    voiceVox(P, f, t, dur, v, out) {
      const sum = this.gain(1), vg = this.gain(0), stops = [];
      const vo = this.osc('sine', P.vib[0]), vgn = this.gain(0);
      vgn.gain.setValueAtTime(0, t); vgn.gain.linearRampToValueAtTime(P.vib[1], t + P.vib[2] + 0.2);
      vo.connect(vgn); vo.start(t); stops.push(vo);
      for (const o of P.o) { const os = this.osc(o.w, f); os.detune.value = o.d || 0; vgn.connect(os.detune); os.connect(this.gain(o.g)).connect(sum); os.start(t); stops.push(os); }
      const F = [[800, 1, 6], [1150, 0.6, 8], [2900, 0.35, 10]];
      const mixF = this.gain(1);
      for (const [fr, gn, q] of F) { const bp = this.filt('bandpass', fr, q); bp.frequency.setValueAtTime(fr * 0.85, t); bp.frequency.linearRampToValueAtTime(fr, t + 0.06); sum.connect(bp).connect(this.gain(gn * 3)).connect(mixF); }
      mixF.connect(vg).connect(out);
      return this._ampEnv(P, vg.gain, t, v * P.gain, stops, dur);
    }

    /* ---------- effets spéciaux des pads ---------- */
    crash(t, v) {
      const out = this.hitOut(this.strips[4].in, t, 2.4);
      const n = this.noiseSrc(t, 2.2), hp = this.filt('highpass', 5000, 0.7), g = this.gain(0);
      this.env(g, t, v * 0.5, 0.002, 0.02, 1.9); n.connect(hp).connect(g).connect(out);
      const ms = this.ctx.createBufferSource(); ms.buffer = this.metal; ms.loop = true; ms.playbackRate.value = 1.6;
      const og = this.gain(0), bp = this.filt('bandpass', 7000, 0.5);
      this.env(og, t, v * 0.5, 0.002, 0, 1.4); ms.connect(bp).connect(og).connect(out); ms.start(t); ms.stop(t + 1.5);
    }
    impact(t, v) {
      const out = this.hitOut(this.strips[9].in, t, 1.9);
      const o = this.osc('sine', 120), g = this.gain(0);
      o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(32, t + 0.5);
      this.env(g, t, v, 0.002, 0.05, 1.6);
      o.connect(g).connect(this.shaper(3)).connect(out); o.start(t); o.stop(t + 1.8);
      const n = this.noiseSrc(t, 1.2), lp = this.filt('lowpass', 1200, 0.7), ng = this.gain(0);
      lp.frequency.setValueAtTime(4000, t); lp.frequency.exponentialRampToValueAtTime(200, t + 1);
      this.env(ng, t, v * 0.6, 0.002, 0, 1); n.connect(lp).connect(ng).connect(this.hitOut(this.strips[2].in, t, 1.3));
    }
  }
  const clamp01 = x => (typeof x === 'number' && isFinite(x)) ? Math.max(0, Math.min(1, x)) : 0;
  BF.Engine = Engine;

  /* ---------- notes de la grille ---------- */
  BF.rowsFor = function (st, which) { const len = BF.SCALES[st.scale].n.length; return which === 'b' ? len + 5 : len * 2 + 1; };
  BF.midiFor = function (st, which, r) {
    const sc = BF.SCALES[st.scale].n, len = sc.length;
    const k = st.key >= 7 ? st.key - 12 : st.key;
    const oct = (st.oct && st.oct[which]) || 0;
    return (which === 'b' ? 36 : 60) + k + 12 * oct + sc[r % len] + 12 * Math.floor(r / len);
  };

  BF.scheduleStep = function (E, st, pi, s, t, sd) {
    const P = st.pats[pi], n = st.steps;
    // automation du filtre DJ
    if (!E.liveFilter) {
      let has = false; for (let k = 0; k < n; k++) if (P.fa[k] >= 0) { has = true; break; }
      if (has) {
        if (P.fa[s] >= 0) E.setFilterAt(t, P.fa[s] / 100, P.fy[s] / 100);
        else if (!E.autoOn) E.setFilterAt(t, st.fx.fx, st.fx.fy);
        E.autoOn = true;
      } else if (E.autoOn) { E.setFilterAt(t, st.fx.fx, st.fx.fy); E.autoOn = false; }
    }
    // swing par piste : t contient déjà le swing global, on le remplace par celui de la piste
    const g0 = BF.swingOffset(st, s, sd);
    const tAt = i => { const sw = st.mix[i] && st.mix[i].sw; return sw == null ? t : t - g0 + swingOff(sw, s, sd); };
    for (let i = 0; i < 10; i++) {
      const v = P.d[i][s]; if (!v) continue;
      if (P.q[i][s] && !E.allHits && Math.random() >= BF.PROBA[P.q[i][s]]) continue;
      const nr = (P.r[i][s] || 0) + 1, opt = i === 9 ? { n8: P.n8[s], glide: P.g8[s] } : null;
      const ti = tAt(i), vel = BF.velOf(P, i, s);
      for (let k = 0; k < nr; k++) E.drum(i, ti + k * sd / nr, vel * (k ? 0.82 : 1), k && opt ? { n8: opt.n8 } : opt);
      if (i === 0) E.pumpHit(ti, sd);
    }
    const acc = s % 4 === 0 ? 0.9 : 0.78;
    for (const which of ['m', 'b']) {
      const arr = P[which], tie = P[which + 't'], cur = arr[s]; if (!cur) continue;
      const rows = BF.rowsFor(st, which), tw = tAt(which === 'm' ? 10 : 11);
      if (which === 'm' && st.arp && st.arp.mode) { BF.arpStep(E, st, cur, rows, s, tw, sd); continue; }
      const prev = s > 0 ? arr[s - 1] : 0;
      for (let r = 0; r < rows; r++) {
        if (!((cur >> r) & 1)) continue;
        if (((prev >> r) & 1) && ((tie[s] >> r) & 1)) continue; // suite d'une note tenue
        let L = 1; while (s + L < n && ((arr[s + L] >> r) & 1) && ((tie[s + L] >> r) & 1)) L++;
        E.note(which === 'b' ? 'bass' : 'synth', BF.midiFor(st, which, r), tw, L * sd - 0.012, acc);
      }
    }
  };
  // arpégiateur : joue les notes présentes sur le pas une par une
  BF.arpStep = function (E, st, bits, rows, s, t, sd) {
    const A = st.arp, list = [];
    for (let r = 0; r < rows; r++) if ((bits >> r) & 1) list.push(BF.midiFor(st, 'm', r));
    if (A.oct === 2) { const l = list.length; for (let i = 0; i < l; i++) list.push(list[i] + 12); }
    const N = list.length; if (!N) return;
    const rate = A.rate || 1;
    if (rate < 1 && s % 2) return;
    const sub = rate < 1 ? 1 : rate, dur = rate < 1 ? sd * 2 : sd / rate;
    for (let k = 0; k < sub; k++) {
      const idx = rate < 1 ? s / 2 : s * rate + k;
      let m;
      if (A.mode === 1) m = list[idx % N];
      else if (A.mode === 2) m = list[N - 1 - idx % N];
      else if (A.mode === 3) { const per = N > 1 ? 2 * N - 2 : 1, j = idx % per; m = list[j < N ? j : per - j]; }
      else m = list[Math.floor(Math.random() * N)];
      E.note('synth', m, t + k * dur, dur * 0.8, k === 0 && s % 4 === 0 ? 0.9 : 0.75);
    }
  };

  const swingOff = (sw, s, sd) => (s % 2 ? (sw / 100) * sd * 0.66 : 0);
  BF.swingOffset = (st, s, sd) => swingOff(st.swing, s, sd);
  // vélocité d'un pas : fine (1-127) si réglée, sinon le niveau (fantôme / normal / accent)
  BF.velOf = (P, i, s) => { const f = P.vl && P.vl[i] && P.vl[i][s]; return f ? f / 127 : BF.VEL[P.d[i][s]] || 0; };
  BF.levelFor = v127 => v127 < 64 ? 1 : v127 < 112 ? 2 : 3;

  /* ---------- rendu hors-ligne (export WAV) ---------- */
  BF.renderSong = async function (st, opts) {
    opts = opts || {};
    const sr = opts.sr || 44100;
    const order = opts.order || [st.cur, st.cur, st.cur, st.cur];
    const sd = 60 / st.bpm / 4, len = order.length * st.steps * sd;
    const tail = opts.tail == null ? 2.5 : opts.tail;
    const t0 = opts.t0 == null ? 0.05 : opts.t0; // marge avant le 1er pas (0 = le temps 0 tombe sur le 1er échantillon)
    const ctx = new OfflineAudioContext(2, Math.ceil((t0 + len + tail) * sr), sr);
    const E = new Engine(ctx);
    E.applyAll(st);
    const evs = [];
    let t = t0;
    for (const pi of order) for (let s = 0; s < st.steps; s++) { evs.push([pi, s, t + BF.swingOffset(st, s, sd)]); t += sd; }
    let k = 0;
    const until = lim => { while (k < evs.length && evs[k][2] < lim) { const e = evs[k++]; BF.scheduleStep(E, st, e[0], e[1], e[2], sd); } };
    let chunked = false;
    const CHUNK0 = 0.75;
    if (typeof ctx.suspend === 'function') {
      try {
        const CH = 0.5;
        for (let b = CH; b < len + t0; b += CH) {
          const lim = b + CH * 1.5;
          ctx.suspend(b).then(() => { until(lim); if (opts.onProgress) opts.onProgress(b / len); ctx.resume(); });
        }
        chunked = true;
      } catch (e) { chunked = false; }
    }
    until(chunked ? CHUNK0 : Infinity);
    E.startCrackle(0);
    if (E.crackleSrc) E.crackleSrc.stop(len + 0.5);
    const buf = await ctx.startRendering();
    return { buf, dur: len };
  };

  /* retard de la chaîne master (les compresseurs Web Audio regardent ~6 ms en avance) : mesuré une fois avec une impulsion.
     Sert au Pont : le son envoyé doit démarrer pile au temps 0, calé avec les autres applis. */
  const latCache = {};
  BF.latence = async function (sr, lim) {
    const k = sr + (lim ? 'L' : '');
    if (latCache[k] != null) return latCache[k];
    const ctx = new OfflineAudioContext(2, Math.round(sr * 0.1), sr), E = new Engine(ctx);
    E.setLimiter(!!lim);
    const b = ctx.createBuffer(1, 64, sr); b.getChannelData(0)[0] = 0.5;
    const src = ctx.createBufferSource(); src.buffer = b; src.connect(E.mix); src.start(0);
    const d = (await ctx.startRendering()).getChannelData(0);
    let im = 0; for (let i = 1; i < d.length; i++) if (Math.abs(d[i]) > Math.abs(d[im])) im = i;
    return (latCache[k] = im);
  };

  BF.stats = function (buf) {
    let peak = 0, sum = 0, n = 0;
    for (let c = 0; c < buf.numberOfChannels; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > peak) peak = a; sum += d[i] * d[i]; n++; }
    }
    return { peak, rms: Math.sqrt(sum / n) };
  };

  /* WAV : bits = 16 (PCM + dither TPDF), 24 (PCM) ou 32 (flottant IEEE).
     gainNorm : gain appliqué ; null = baisse seulement si la crête dépasse 0,98 (formats entiers). */
  BF.encodeWav = function (buf, gainNorm, bits) {
    bits = bits === 24 || bits === 32 ? bits : 16;
    const ch = buf.numberOfChannels, len = buf.length, sr = buf.sampleRate, flt = bits === 32, B = bits / 8;
    let norm = gainNorm;
    if (norm == null) { if (flt) norm = 1; else { const st = BF.stats(buf); norm = st.peak > 0.98 ? 0.98 / st.peak : 1; } }
    const head = flt ? 58 : 44, dataLen = len * ch * B;
    const ab = new ArrayBuffer(head + dataLen), dv = new DataView(ab);
    const w = (o, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
    w(0, 'RIFF'); dv.setUint32(4, head - 8 + dataLen, true); w(8, 'WAVE');
    w(12, 'fmt '); dv.setUint32(16, flt ? 18 : 16, true); dv.setUint16(20, flt ? 3 : 1, true); dv.setUint16(22, ch, true);
    dv.setUint32(24, sr, true); dv.setUint32(28, sr * ch * B, true); dv.setUint16(32, ch * B, true); dv.setUint16(34, bits, true);
    let o = 36;
    if (flt) { dv.setUint16(36, 0, true); w(38, 'fact'); dv.setUint32(42, 4, true); dv.setUint32(46, len, true); o = 50; }
    w(o, 'data'); dv.setUint32(o + 4, dataLen, true); o += 8;
    const chans = []; for (let c = 0; c < ch; c++) chans.push(buf.getChannelData(c));
    if (flt) {
      for (let i = 0; i < len; i++) for (let c = 0; c < ch; c++) { dv.setFloat32(o, chans[c][i] * norm, true); o += 4; }
    } else if (bits === 24) {
      for (let i = 0; i < len; i++) for (let c = 0; c < ch; c++) {
        let x = chans[c][i] * norm; x = x < -1 ? -1 : x > 1 ? 1 : x;
        let v = Math.round(x < 0 ? x * 0x800000 : x * 0x7fffff); if (v < 0) v += 0x1000000;
        dv.setUint8(o, v & 255); dv.setUint8(o + 1, (v >> 8) & 255); dv.setUint8(o + 2, (v >> 16) & 255); o += 3;
      }
    } else {
      for (let i = 0; i < len; i++) for (let c = 0; c < ch; c++) {
        const x = chans[c][i] * norm;
        let v = Math.round(x * 32767 + (x !== 0 ? Math.random() - Math.random() : 0)); // dither TPDF ±1 LSB (pas sur le silence numérique)
        v = v < -32768 ? -32768 : v > 32767 ? 32767 : v;
        dv.setInt16(o, v, true); o += 2;
      }
    }
    return ab;
  };

  /* ---------- loudness (UIT-R BS.1770-4 / EBU R128) ---------- */
  // coefficients du filtre de pondération K pour une fréquence d'échantillonnage donnée (formules de libebur128)
  BF.kCoefs = function (fs) {
    let f0 = 1681.974450955533, G = 3.999843853973347, Q = 0.7071752369554196;
    let K = Math.tan(Math.PI * f0 / fs);
    const Vh = Math.pow(10, G / 20), Vb = Math.pow(Vh, 0.4996667741545416), a0 = 1 + K / Q + K * K;
    const s1 = { b: [(Vh + Vb * K / Q + K * K) / a0, 2 * (K * K - Vh) / a0, (Vh - Vb * K / Q + K * K) / a0], a: [2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0] };
    f0 = 38.13547087602444; Q = 0.5003270373238773; K = Math.tan(Math.PI * f0 / fs);
    const d = 1 + K / Q + K * K;
    const s2 = { b: [1, -2, 1], a: [2 * (K * K - 1) / d, (1 - K / Q + K * K) / d] };
    return [s1, s2];
  };
  const dB = x => x > 0 ? 20 * Math.log10(x) : -Infinity;
  BF.dB = dB;
  // mesure d'un AudioBuffer : intégré (LUFS, avec portes absolue -70 et relative -10), court terme max, crête, RMS
  BF.lufs = function (buf) {
    const sr = buf.sampleRate, seg = Math.round(sr * 0.1), nSeg = Math.floor(buf.length / seg), [s1, s2] = BF.kCoefs(sr);
    const segSum = new Float64Array(nSeg);
    let peak = 0, sq = 0;
    for (let c = 0; c < Math.min(2, buf.numberOfChannels); c++) {
      const d = buf.getChannelData(c);
      let x1 = 0, x2 = 0, y1 = 0, y2 = 0, z1 = 0, z2 = 0;
      for (let i = 0; i < nSeg * seg; i++) {
        const x = d[i], a = x < 0 ? -x : x; if (a > peak) peak = a; sq += x * x;
        const y = s1.b[0] * x + s1.b[1] * x1 + s1.b[2] * x2 - s1.a[0] * y1 - s1.a[1] * y2;
        x2 = x1; x1 = x;
        const z = y - 2 * y1 + y2 - s2.a[0] * z1 - s2.a[1] * z2;
        y2 = y1; y1 = y; z2 = z1; z1 = z;
        segSum[(i / seg) | 0] += z * z;
      }
    }
    return BF.loudnessFromSegments(segSum, seg, { peak, rms: Math.sqrt(sq / Math.max(1, nSeg * seg * Math.min(2, buf.numberOfChannels))) });
  };
  // segSum[k] = somme des carrés pondérés K (tous canaux) sur le segment k de 100 ms (seg échantillons)
  BF.loudnessFromSegments = function (segSum, seg, extra) {
    const L = ms => -0.691 + 10 * Math.log10(ms);
    const blocks = [];
    for (let k = 3; k < segSum.length; k++) blocks.push((segSum[k] + segSum[k - 1] + segSum[k - 2] + segSum[k - 3]) / (4 * seg));
    let shortMax = -Infinity;
    for (let k = 29; k < segSum.length; k++) { let s = 0; for (let j = k - 29; j <= k; j++) s += segSum[j]; shortMax = Math.max(shortMax, L(s / (30 * seg))); }
    const abs = blocks.filter(z => L(z) > -70);
    let integrated = -Infinity;
    if (abs.length) {
      const rel = L(abs.reduce((a, b) => a + b, 0) / abs.length) - 10;
      const g = abs.filter(z => L(z) > rel);
      if (g.length) integrated = L(g.reduce((a, b) => a + b, 0) / g.length);
    }
    return Object.assign({ integrated, shortMax, momentaryMax: blocks.length ? Math.max(...blocks.map(L)) : -Infinity }, extra || {});
  };

  /* ---------- export MIDI ----------
     On rejoue l'ordonnanceur avec un faux moteur qui note les événements : rolls, notes tenues, arpèges,
     swing (global et par piste) et vélocités sont identiques au rendu audio. Les pas « proba » sont tous exportés. */
  BF.GM_DRUMS = [36, 38, 39, 42, 46, 45, 50, 37, 56]; // kick, caisse, clap, charley fermé/ouvert, toms, rim, cloche
  // notes GM des 9 pistes de batterie pour un kit (le kit Metal remplace clap/rim/cloche par china/ride/crash)
  BF.gmDrums = kitId => (BF.KITS[kitId] && BF.KITS[kitId].gm) || BF.GM_DRUMS;
  BF.collectEvents = function (st, order) {
    const sd = 60 / st.bpm / 4, ev = [];
    const anySolo = st.mix.some(m => m.s), audible = i => !st.mix[i].m && (!anySolo || st.mix[i].s);
    const M = {
      liveFilter: true, allHits: true, autoOn: false, st,
      drum(i, t, vel, opt) { if (audible(i)) ev.push({ k: i === 9 ? '808' : 'd', i, t, vel, n8: (opt && opt.n8) || 0 }); },
      note(which, midi, t, dur, vel) { if (audible(which === 'bass' ? 11 : 10)) ev.push({ k: which, midi, t, dur, vel }); },
      pumpHit() { }, setFilterAt() { }
    };
    let t = 0;
    for (const pi of order) for (let s = 0; s < st.steps; s++) { BF.scheduleStep(M, st, pi, s, t + BF.swingOffset(st, s, sd), sd); t += sd; }
    return { ev, len: t };
  };
  /* toutes les notes du morceau, en secondes depuis le temps 0 : { k: 'd'|'808'|'synth'|'bass', t, dur (null pour la batterie), midi, vel 1-127 }
     (sert à l'export MIDI et aux colis « notes » du Pont) */
  BF.songNotes = function (st, order) {
    const { ev, len } = BF.collectEvents(st, order), gm = BF.gmDrums(st.kit);
    const vel = v => Math.max(1, Math.min(127, Math.round(v * 127)));
    const kitV = (BF.KITS[st.kit] && BF.KITS[st.kit].voices && BF.KITS[st.kit].voices.b808) || {}, dec808 = kitV.dec || BF.VOICES.b808.dec;
    const synOct = (BF.SYNTHS[st.synth] && BF.SYNTHS[st.synth].oct) || 0, basOct = (BF.BASSES[st.bass] && BF.BASSES[st.bass].oct) || 0;
    const e808 = ev.filter(e => e.k === '808'), notes = [];
    for (const e of ev) {
      if (e.k === 'd') notes.push({ k: 'd', i: e.i, t: e.t, dur: null, midi: gm[e.i], vel: vel(e.vel) });
      else if (e.k === '808') {
        const nx = e808.find(x => x.t > e.t + 1e-6), dur = Math.min(nx ? nx.t - e.t : dec808, dec808);
        notes.push({ k: '808', t: e.t, dur, midi: Math.max(0, Math.min(127, 24 + st.key + (st.mix[9].p || 0) + e.n8)), vel: vel(e.vel) });
      } else {
        const oct = e.k === 'bass' ? basOct : synOct;
        notes.push({ k: e.k, t: e.t, dur: e.dur, midi: Math.max(0, Math.min(127, e.midi + 12 * oct)), vel: vel(e.vel) });
      }
    }
    return { notes, len };
  };
  BF.makeMidi = function (st, order) {
    const PPQ = 480, { notes, len } = BF.songNotes(st, order), tk = t => Math.max(0, Math.round(t * st.bpm / 60 * PPQ));
    const tracks = { d: [], '808': [], synth: [], bass: [] };
    for (const e of notes) {
      if (e.k === 'd') tracks.d.push([tk(e.t), e.midi, e.vel, 30]);
      else tracks[e.k].push([tk(e.t), e.midi, e.vel, Math.max(1, tk(e.t + e.dur) - tk(e.t) - (e.k === '808' ? 1 : 0))]);
    }
    const vlq = n => { const b = [n & 0x7f]; while ((n >>= 7)) b.unshift((n & 0x7f) | 0x80); return b; };
    const txt = s => Array.from(new TextEncoder().encode(s));
    const meta = (type, data) => [0xff, type].concat(vlq(data.length), data);
    const chunk = (events, endTick) => { // events : [tick, octets…]
      events.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      const out = []; let last = 0;
      for (const e of events) { out.push(...vlq(e[0] - last), ...e[2]); last = e[0]; }
      out.push(...vlq(Math.max(0, endTick - last)), 0xff, 0x2f, 0x00);
      return [0x4d, 0x54, 0x72, 0x6b, (out.length >>> 24) & 255, (out.length >>> 16) & 255, (out.length >>> 8) & 255, out.length & 255].concat(out);
    };
    const end = tk(len), us = Math.round(60000000 / st.bpm);
    const parts = [chunk([[0, 0, meta(0x03, txt(st.nom || 'BeatForge'))], [0, 0, meta(0x51, [(us >> 16) & 255, (us >> 8) & 255, us & 255])], [0, 0, meta(0x58, [4, 2, 24, 8])]], end)];
    const defs = [['d', 'Batterie', 9, null], ['808', '808', 2, 38], ['synth', 'Synthé', 0, 80], ['bass', 'Basse', 1, 38]];
    for (const [k, nom, ch, prog] of defs) {
      if (!tracks[k].length) continue;
      const evs = [[0, 0, meta(0x03, txt(nom))]];
      if (prog != null) evs.push([0, 1, [0xc0 | ch, prog]]);
      for (const [t0, n, v, d] of tracks[k]) { evs.push([t0, 3, [0x90 | ch, n, v]]); evs.push([t0 + d, 2, [0x80 | ch, n, 0]]); }
      parts.push(chunk(evs, end));
    }
    const head = [0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 1, 0, parts.length, PPQ >> 8, PPQ & 255];
    return new Uint8Array(head.concat(...parts));
  };

  /* ---------- ZIP minimal (sans compression) pour les stems ---------- */
  let crcT = null;
  function crc32(u8) {
    if (!crcT) { crcT = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crcT[n] = c >>> 0; } }
    let c = 0xffffffff; for (let i = 0; i < u8.length; i++) c = crcT[(c ^ u8[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }
  BF.makeZip = function (files) {
    const enc = new TextEncoder(), parts = [], central = [];
    let off = 0;
    for (const f of files) {
      const name = enc.encode(f.name), data = f.data instanceof Uint8Array ? f.data : new Uint8Array(f.data), crc = crc32(data);
      const h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
      h.setUint16(10, 0, true); h.setUint16(12, 0x21, true); h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true);
      h.setUint16(26, name.length, true); h.setUint16(28, 0, true);
      parts.push(new Uint8Array(h.buffer), name, data);
      const c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true);
      c.setUint16(12, 0, true); c.setUint16(14, 0x21, true); c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true);
      c.setUint16(28, name.length, true); c.setUint32(42, off, true);
      central.push(new Uint8Array(c.buffer), name);
      off += 30 + name.length + data.length;
    }
    const cSize = central.reduce((a, b) => a + b.length, 0);
    const e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cSize, true); e.setUint32(16, off, true);
    return new Blob(parts.concat(central, [new Uint8Array(e.buffer)]), { type: 'application/zip' });
  };
})();
