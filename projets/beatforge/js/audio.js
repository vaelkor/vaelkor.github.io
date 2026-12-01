/* BeatForge — moteur audio (Web Audio API, tout est synthétisé) */
(function () {
  'use strict';
  const BF = window.BF = window.BF || {};
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  BF.mtof = mtof;
  BF.VEL = [0, 0.38, 0.75, 1];

  function makeNoise(ctx, sec, lo) {
    const len = Math.floor(ctx.sampleRate * sec), b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
    if (!lo) { for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; }
    else { let v = 0; for (let i = 0; i < len; i++) { if (i % 14 === 0) v = (Math.random() < 0.5 ? -1 : 1) * (0.55 + Math.random() * 0.45); d[i] = v; } }
    return b;
  }

  // somme de 6 carrés inharmoniques (cymbale façon 808), base 40 Hz
  function makeMetal(ctx) {
    const sr = ctx.sampleRate, len = sr, b = ctx.createBuffer(1, len, sr), d = b.getChannelData(0);
    const R = [2, 3, 4.16, 5.43, 6.79, 8.21].map(r => r * 40);
    const ph = R.map(() => Math.random());
    for (let i = 0; i < len; i++) {
      let v = 0;
      for (let k = 0; k < 6; k++) { const x = (ph[k] + R[k] * i / sr) % 1; v += x < 0.5 ? 1 : -1; }
      d[i] = v / 6;
    }
    return b;
  }

  function makeIR(ctx, sec) {
    const sr = ctx.sampleRate, len = Math.max(1, Math.floor(sr * sec)), b = ctx.createBuffer(2, len, sr);
    const pre = Math.floor(sr * 0.012);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch); let lp = 0;
      for (let i = 0; i < len; i++) {
        if (i < pre) { d[i] = 0; continue; }
        const x = (i - pre) / (len - pre);
        const n = Math.random() * 2 - 1;
        lp += (1 - 0.88 * x) * (n - lp);           // de plus en plus sombre
        d[i] = lp * Math.pow(1 - x, 2.6) * (x < 0.04 && Math.random() < 0.02 ? 3 : 1);
      }
    }
    return b;
  }

  function makeCrackle(ctx) {
    const sr = ctx.sampleRate, len = sr * 4, b = ctx.createBuffer(1, len, sr), d = b.getChannelData(0);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      lp += 0.08 * ((Math.random() * 2 - 1) - lp);
      let v = lp * 0.25;                                  // souffle
      if (Math.random() < 0.0004) v += (Math.random() * 2 - 1) * 0.9; // craquements
      d[i] = v;
    }
    return b;
  }

  class Engine {
    constructor(ctx) {
      const c = this.ctx = ctx;
      this.noise = makeNoise(c, 2, false);
      this.noiseLo = makeNoise(c, 1, true);
      this.metal = makeMetal(c);
      this.curves = {};
      this.st = null;

      this.mix = c.createGain();
      this.color = this.filt('lowpass', 20000, 0.4);
      this.hp = this.filt('highpass', 10, 0.7);
      this.lp = this.filt('lowpass', 20000, 0.7);
      this.master = c.createGain();
      this.sat = c.createWaveShaper(); this.sat.curve = this.curve(1.15); this.sat.oversample = '2x';
      this.comp = c.createDynamicsCompressor();
      this.comp.threshold.value = -9; this.comp.knee.value = 8; this.comp.ratio.value = 5;
      this.comp.attack.value = 0.003; this.comp.release.value = 0.18;
      this.out = c.createGain(); this.out.gain.value = 0.95;
      this.analyser = c.createAnalyser(); this.analyser.fftSize = 2048; this.analyser.smoothingTimeConstant = 0.78;
      this.mix.connect(this.color).connect(this.hp).connect(this.lp).connect(this.master)
        .connect(this.sat).connect(this.comp).connect(this.out).connect(this.analyser).connect(c.destination);

      // réverb
      this.revIn = c.createGain();
      this.conv = c.createConvolver();
      this.revOut = c.createGain();
      this.revIn.connect(this.conv).connect(this.revOut).connect(this.mix);
      // écho (delay) avec feedback filtré
      this.delIn = c.createGain();
      this.dly = c.createDelay(2);
      this.dlyLP = this.filt('lowpass', 3200, 0.5);
      this.dlyFb = c.createGain(); this.dlyFb.gain.value = 0.38;
      this.delOut = c.createGain();
      this.delIn.connect(this.dly).connect(this.dlyLP).connect(this.dlyFb).connect(this.dly);
      this.dlyLP.connect(this.delOut).connect(this.mix);
      // bus
      this.drumBus = c.createGain(); this.drumBus.connect(this.mix);
      this.pumpG = c.createGain(); this.pumpG.connect(this.mix);
      this.strips = [];
      for (let i = 0; i < 12; i++) {
        const s = { in: c.createGain(), g: c.createGain(), r: c.createGain(), d: c.createGain() };
        s.in.connect(s.g); s.g.connect(i < 10 ? this.drumBus : this.pumpG);
        s.g.connect(s.r).connect(this.revIn); s.g.connect(s.d).connect(this.delIn);
        this.strips.push(s);
      }
      // vinyle
      this.crackleG = c.createGain(); this.crackleG.gain.value = 0; this.crackleG.connect(this.mix);
      this.crackleSrc = null;

      this.ohChoke = null; this.b808Choke = null; this.bassChoke = null;
      this.kitId = null;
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
    // enveloppe percussive : 0 -> v (attaque a) -> maintien -> décroissance exponentielle
    env(g, t, v, a, hold, dec) {
      const p = g.gain; p.setValueAtTime(0, t); p.linearRampToValueAtTime(v, t + a);
      if (hold > 0) p.setValueAtTime(v, t + a + hold);
      p.exponentialRampToValueAtTime(0.0001, t + a + hold + dec);
      return t + a + hold + dec;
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
    applyAll(st) { this.st = st; this.setKit(st.kit); this.applyMix(st); this.applyFx(st); this.setBpm(st.bpm); }
    applyMix(st) {
      const t = this.ctx.currentTime, anySolo = st.mix.some(m => m.s);
      const sends = this.kit.sends;
      st.mix.forEach((m, i) => {
        const on = m.m ? 0 : (anySolo && !m.s ? 0 : 1);
        const s = this.strips[i];
        s.g.gain.setTargetAtTime(m.v * on, t, 0.012);
        s.r.gain.setTargetAtTime(sends[i][0], t, 0.02);
        s.d.gain.setTargetAtTime(sends[i][1], t, 0.02);
      });
      this.master.gain.setTargetAtTime(st.vol * 0.9, t, 0.02);
    }
    applyFx(st) {
      const t = this.ctx.currentTime, fx = st.fx;
      this.revOut.gain.setTargetAtTime(fx.rev * 1.6, t, 0.03);
      this.delOut.gain.setTargetAtTime(fx.del * 1.1, t, 0.03);
      this.setFilter(fx.fx, fx.fy, true);
    }
    // filtre DJ : x<0.5 passe-bas, x>0.5 passe-haut ; y = résonance
    setFilter(x, y, slow) {
      const t = this.ctx.currentTime, tc = slow ? 0.03 : 0.015;
      const q = 0.7 + y * 13;
      let lpF = 20000, hpF = 10;
      if (x < 0.48) lpF = 90 * Math.pow(20000 / 90, x / 0.48);
      if (x > 0.52) hpF = 10 * Math.pow(6000 / 10, (x - 0.52) / 0.48);
      this.lp.frequency.setTargetAtTime(Math.min(lpF, this.ctx.sampleRate * 0.45), t, tc);
      this.hp.frequency.setTargetAtTime(hpF, t, tc);
      this.lp.Q.setTargetAtTime(x < 0.48 ? q : 0.7, t, tc);
      this.hp.Q.setTargetAtTime(x > 0.52 ? q : 0.7, t, tc);
    }
    setBpm(bpm) { this.dly.delayTime.setTargetAtTime(Math.min(1.9, 0.75 * 60 / bpm), this.ctx.currentTime, 0.05); }
    pumpHit(t, sd) {
      const a = this.st.fx.pump; if (!a) return;
      const p = this.pumpG.gain;
      p.cancelScheduledValues(t); p.setValueAtTime(1 - 0.85 * a, t); p.setTargetAtTime(1, t + 0.015, sd * 1.15);
    }
    startCrackle(t) {
      if (!this.kit.crackle || !this.crackleBuf || this.crackleSrc) return;
      const s = this.ctx.createBufferSource(); s.buffer = this.crackleBuf; s.loop = true;
      s.connect(this.crackleG); s.start(t); this.crackleSrc = s;
    }
    stopCrackle(t) { if (this.crackleSrc) { try { this.crackleSrc.stop(t); } catch (e) { } this.crackleSrc = null; } }

    /* ---------- batterie ---------- */
    drum(i, t, vel) {
      const id = BF.TRACKS[i].id, p = this.vp[id], out = this.strips[i].in;
      const k = Math.pow(2, (this.st.mix[i].p || 0) / 12);
      const v = vel * p.g;
      switch (id) {
        case 'kick': return this.kick(t, v, p, k, out);
        case 'snare': return this.snare(t, v, p, k, out);
        case 'clap': return this.clap(t, v, p, k, out);
        case 'ch': return this.hat(t, v, p, k, out, false);
        case 'oh': return this.hat(t, v, p, k, out, true);
        case 'tomL': case 'tomH': return this.tom(t, v, p, k, out);
        case 'rim': return this.rim(t, v, p, k, out);
        case 'perc': return this.perc(t, v, p, k, out);
        case 'b808': return this.b808(t, v, p, k, out);
      }
    }
    kick(t, v, p, k, out) {
      const c = this.ctx;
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
      const sh = this.shaper(p.drive);
      o.connect(g).connect(sh).connect(out);
      o.start(t); o.stop(end + 0.03);
      if (p.click) {
        const n = this.noiseSrc(t, 0.02), f = this.filt('highpass', p.clickF, 0.8), cg = this.gain(0);
        this.env(cg, t, p.click * v * 0.6, 0.0005, 0, 0.012);
        n.connect(f).connect(cg).connect(out);
      }
      if (p.skin) { // peau de gros tambour
        const n = this.noiseSrc(t, 0.4), f = this.filt('lowpass', 420, 1.2), sg = this.gain(0);
        this.env(sg, t, p.skin * v, 0.004, 0, 0.32);
        n.connect(f).connect(sg).connect(out);
      }
    }
    snare(t, v, p, k, out) {
      const o = this.osc(p.chip ? 'square' : 'triangle', p.body * k), g = this.gain(0);
      o.frequency.setValueAtTime(p.body * k * 1.15, t);
      o.frequency.exponentialRampToValueAtTime(p.body * k * 0.78, t + 0.06);
      const e1 = this.env(g, t, v * p.bodyG * (p.chip ? 0.5 : 1), 0.001, 0.005, p.bdec);
      o.connect(g).connect(out); o.start(t); o.stop(e1 + 0.02);
      const n = this.noiseSrc(t, p.ndec + 0.05, p.chip), hp = this.filt('highpass', p.hp * k, 0.7), lp = this.filt('lowpass', p.lp, 0.5), ng = this.gain(0);
      this.env(ng, t, v * p.nG, 0.001, 0.008, p.ndec);
      n.connect(hp).connect(lp).connect(ng).connect(out);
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
      dest.connect(out);
      hp.connect(g);
      if (p.chip) {
        const n = this.noiseSrc(t, p.dec + 0.05, true); n.connect(hp);
        return;
      }
      bp.connect(hp);
      const ms = this.ctx.createBufferSource(); ms.buffer = this.metal; ms.loop = true; ms.playbackRate.value = p.base / 40 * k;
      const og = this.gain(0.95);
      ms.connect(og).connect(bp); ms.start(t, Math.random() * 0.9); ms.stop(end + 0.02);
      const n = this.noiseSrc(t, p.dec + 0.05), ng = this.gain(p.noise);
      n.connect(ng).connect(hp);
    }
    tom(t, v, p, k, out) {
      const f = p.f * k;
      const o = this.osc(p.chip ? 'square' : 'sine', f), g = this.gain(0);
      o.frequency.setValueAtTime(f * 1.6, t); o.frequency.exponentialRampToValueAtTime(f, t + p.pd);
      o.frequency.exponentialRampToValueAtTime(f * 0.85, t + p.pd + p.dec);
      const end = this.env(g, t, v * (p.chip ? 0.6 : 1), 0.002, 0.01, p.dec);
      o.connect(g).connect(p.chip ? out : this.shaperTo(1.4, out)); o.start(t); o.stop(end + 0.03);
      if (p.noise && !p.chip) {
        const n = this.noiseSrc(t, 0.25), lp = this.filt('lowpass', Math.min(3000, f * 14), 0.8), ng = this.gain(0);
        this.env(ng, t, v * p.noise, 0.001, 0, 0.1 + p.dec * 0.15);
        n.connect(lp).connect(ng).connect(out);
      }
    }
    // LFO « bande magnétique » du kit lo-fi (une par voix, synchronisée sur l'horloge)
    wobble(t, end) {
      const d = this.kit.wobble; if (!d) return null;
      const o = this.osc('sine', 0.55), g = this.gain(d); o.connect(g); o.start(t); o.stop(end); return g;
    }
    shaperTo(d, out) { const s = this.shaper(d); s.connect(out); return s; }
    rim(t, v, p, k, out) {
      const g = this.gain(0), hp = this.filt('highpass', 250, 0.7);
      const o1 = this.osc(p.chip ? 'square' : 'triangle', p.f1 * k), o2 = this.osc('square', p.f2 * k);
      const g1 = this.gain(0.55), g2 = this.gain(0.22);
      o1.connect(g1).connect(hp); o2.connect(g2).connect(hp); hp.connect(g).connect(out);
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
          const o = this.osc('sine', f), g = this.gain(0);
          const end = this.env(g, t, v * A[i] * 0.45, 0.001, 0, D[i] * p.dec);
          o.connect(g).connect(hp); o.start(t); o.stop(end + 0.02);
        });
        const n = this.noiseSrc(t, 0.05), f = this.filt('highpass', 2000, 0.7), ng = this.gain(0);
        this.env(ng, t, v * 0.5, 0.0005, 0, 0.03); n.connect(f).connect(ng).connect(out);
      } else { // blip 8-bit
        const o = this.osc('square', p.f * k), g = this.gain(0);
        o.frequency.setValueAtTime(p.f * k, t); o.frequency.setValueAtTime(p.f * k * 1.5, t + 0.03); o.frequency.setValueAtTime(p.f * k * 2, t + 0.06);
        const end = this.env(g, t, v, 0.001, 0.07, 0.06);
        o.connect(g).connect(out); o.start(t); o.stop(end + 0.02);
      }
    }
    b808(t, v, p, k, out) {
      const base = 24 + this.st.key;
      const f = mtof(base) * k;
      const o = this.osc(p.chip ? 'triangle' : 'sine', f), g = this.gain(0);
      o.frequency.setValueAtTime(f * (p.chip ? 1.5 : p.punch), t); o.frequency.exponentialRampToValueAtTime(f, t + 0.045);
      const end = this.env(g, t, v, 0.002, 0.03, p.dec);
      const ck = this.gain(1);
      if (this.b808Choke) { const cg = this.b808Choke.gain; cg.setValueAtTime(1, Math.max(0, t - 0.001)); cg.setTargetAtTime(0, t, 0.01); }
      this.b808Choke = ck;
      o.connect(g).connect(this.shaper(p.drive)).connect(ck).connect(out);
      o.start(t); o.stop(end + 0.03);
    }

    /* ---------- synthé & basse ---------- */
    note(which, midi, t, dur, vel) {
      const st = this.st;
      const P = which === 'bass' ? (BF.BASSES[st.bass] || BF.BASSES.sub) : (BF.SYNTHS[st.synth] || BF.SYNTHS.pluck);
      const out = this.strips[which === 'bass' ? 11 : 10].in;
      if (which === 'bass' && this.bassChoke && this.bassChoke.end > t) { // basse monophonique
        const cg = this.bassChoke.g.gain; cg.setValueAtTime(1, Math.max(0, t - 0.002)); cg.setTargetAtTime(0, t, 0.006);
      }
      const ck = this.gain(1); ck.connect(out);
      const end = P.kind === 'fm' ? this.voiceFM(P, midi, t, dur, vel, ck) : this.voiceSub(P, midi, t, dur, vel, ck);
      if (which === 'bass') this.bassChoke = { g: ck, end };
    }
    voiceSub(P, midi, t, dur, v, out) {
      const c = this.ctx, f = mtof(midi + 12 * (P.oct || 0));
      const flt = this.filt('lowpass', P.fb, P.q), vg = this.gain(0);
      const fe = P.fe * (0.6 + 0.4 * v);
      const F = flt.frequency, nyq = c.sampleRate * 0.45;
      F.setValueAtTime(Math.min(P.fb, nyq), t);
      F.linearRampToValueAtTime(Math.min(P.fb + fe, nyq), t + (P.fa || 0.005));
      F.setTargetAtTime(Math.min(P.fb + fe * (P.fs || 0), nyq), t + (P.fa || 0.005), (P.fd || 0.2) / 3);
      const peak = v * P.gain, tr = Math.max(t + dur, t + P.a + 0.01);
      const G = vg.gain; G.setValueAtTime(0, t); G.linearRampToValueAtTime(peak, t + P.a);
      G.setTargetAtTime(peak * P.s, t + P.a, P.d / 3);
      G.setTargetAtTime(0, tr, P.r / 3);
      const end = tr + P.r * 2.2 + 0.05;
      let vib = null;
      if (P.vib) {
        vib = this.osc('sine', P.vib[0]); const vgn = this.gain(0);
        vgn.gain.setValueAtTime(0, t); vgn.gain.linearRampToValueAtTime(P.vib[1], t + P.vib[2] + 0.3);
        vib.connect(vgn); vib.start(t); vib.stop(end); vib = vgn;
      }
      const wob = this.wobble(t, end);
      for (const o of P.o) {
        const os = this.osc(o.w, f * Math.pow(2, o.oct || 0)); os.detune.value = o.d || 0;
        if (P.pe) { os.frequency.setValueAtTime(f * Math.pow(2, o.oct || 0) * P.pe[0], t); os.frequency.exponentialRampToValueAtTime(f * Math.pow(2, o.oct || 0), t + P.pe[1]); }
        if (vib) vib.connect(os.detune);
        if (wob) wob.connect(os.detune);
        const og = this.gain(o.g); os.connect(og).connect(flt);
        os.start(t); os.stop(end);
      }
      let last = flt;
      if (P.drive) { const sh = this.shaper(P.drive); flt.connect(sh); last = sh; }
      last.connect(vg).connect(out);
      return end;
    }
    voiceFM(P, midi, t, dur, v, out) {
      const f = mtof(midi + 12 * (P.oct || 0));
      const car = this.osc('sine', f), mod = this.osc('sine', f * P.ratio), mg = this.gain(0), vg = this.gain(0);
      mg.gain.setValueAtTime(P.i0 * f * (0.6 + 0.5 * v), t); mg.gain.setTargetAtTime(P.i1 * f, t, P.id / 3);
      mod.connect(mg).connect(car.frequency);
      const peak = v * P.gain, tr = Math.max(t + dur, t + P.a + 0.01);
      const G = vg.gain; G.setValueAtTime(0, t); G.linearRampToValueAtTime(peak, t + P.a);
      G.setTargetAtTime(peak * P.s, t + P.a, P.d / 3);
      G.setTargetAtTime(0, tr, P.r / 3);
      const end = tr + P.r * 2.2 + 0.05;
      const wob = this.wobble(t, end);
      if (wob) { wob.connect(car.detune); wob.connect(mod.detune); }
      car.connect(vg).connect(out);
      car.start(t); mod.start(t); car.stop(end); mod.stop(end);
      if (P.ratio2) {
        const m2 = this.osc('sine', f * P.ratio2), m2g = this.gain(0);
        m2g.gain.setValueAtTime(P.i2 * f, t); m2g.gain.setTargetAtTime(0, t, P.i2d);
        m2.connect(m2g).connect(car.frequency); m2.start(t); m2.stop(Math.min(end, t + 0.5));
      }
      return end;
    }

    /* ---------- effets spéciaux des pads (non enregistrés) ---------- */
    crash(t, v) {
      const out = this.strips[4].in;
      const n = this.noiseSrc(t, 2.2), hp = this.filt('highpass', 5000, 0.7), g = this.gain(0);
      this.env(g, t, v * 0.5, 0.002, 0.02, 1.9);
      n.connect(hp).connect(g).connect(out);
      const R = [2, 3, 4.16, 5.43, 6.79, 8.21], og = this.gain(0), bp = this.filt('bandpass', 7000, 0.5);
      this.env(og, t, v * 0.08, 0.002, 0, 1.4);
      for (const r of R) { const o = this.osc('square', 63 * r); o.connect(bp); o.start(t); o.stop(t + 1.5); }
      bp.connect(og).connect(out);
    }
    impact(t, v) {
      const out = this.strips[9].in;
      const o = this.osc('sine', 120), g = this.gain(0);
      o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(32, t + 0.5);
      this.env(g, t, v, 0.002, 0.05, 1.6);
      o.connect(g).connect(this.shaper(3)).connect(out); o.start(t); o.stop(t + 1.8);
      const n = this.noiseSrc(t, 1.2), lp = this.filt('lowpass', 1200, 0.7), ng = this.gain(0);
      lp.frequency.setValueAtTime(4000, t); lp.frequency.exponentialRampToValueAtTime(200, t + 1);
      this.env(ng, t, v * 0.6, 0.002, 0, 1);
      n.connect(lp).connect(ng).connect(this.strips[2].in);
    }
  }
  BF.Engine = Engine;

  /* ---------- séquence : notes de la grille ---------- */
  BF.rowsFor = function (st, which) { const len = BF.SCALES[st.scale].n.length; return which === 'b' ? len + 5 : len * 2 + 1; };
  BF.midiFor = function (st, which, r) {
    const sc = BF.SCALES[st.scale].n, len = sc.length;
    const k = st.key >= 7 ? st.key - 12 : st.key;
    const base = (which === 'b' ? 36 : 60) + k;
    return base + sc[r % len] + 12 * Math.floor(r / len);
  };

  BF.scheduleStep = function (E, st, pi, s, t, sd) {
    const P = st.pats[pi], n = st.steps;
    for (let i = 0; i < 10; i++) {
      const v = P.d[i][s];
      if (v) { E.drum(i, t, BF.VEL[v]); if (i === 0) E.pumpHit(t, sd); }
    }
    const acc = s % 4 === 0 ? 0.9 : 0.78;
    for (const which of ['m', 'b']) {
      const arr = P[which], tie = P[which + 't'], cur = arr[s]; if (!cur) continue;
      const prev = s > 0 ? arr[s - 1] : 0, rows = BF.rowsFor(st, which);
      for (let r = 0; r < rows; r++) {
        if (!((cur >> r) & 1)) continue;
        if (((prev >> r) & 1) && ((tie[s] >> r) & 1)) continue; // suite d'une note tenue
        let L = 1; while (s + L < n && ((arr[s + L] >> r) & 1) && ((tie[s + L] >> r) & 1)) L++;
        E.note(which === 'b' ? 'bass' : 'synth', BF.midiFor(st, which, r), t, L * sd - 0.012, acc);
      }
    }
  };

  BF.swingOffset = (st, s, sd) => (s % 2 ? (st.swing / 100) * sd * 0.66 : 0);

  /* ---------- rendu hors-ligne (export WAV) ---------- */
  BF.renderSong = async function (st, opts) {
    opts = opts || {};
    const sr = opts.sr || 44100;
    const order = opts.order || (st.song ? st.chain.slice() : new Array(opts.loops || 4).fill(st.cur));
    const sd = 60 / st.bpm / 4;
    const len = order.length * st.steps * sd;
    const tail = opts.tail == null ? 2.5 : opts.tail;
    const ctx = new OfflineAudioContext(2, Math.ceil((len + tail + 0.05) * sr), sr);
    const E = new Engine(ctx);
    E.applyAll(st);
    const evs = [];
    let t = 0.05;
    for (const pi of order) {
      for (let s = 0; s < st.steps; s++) { evs.push([pi, s, t + BF.swingOffset(st, s, sd)]); t += sd; }
    }
    let k = 0;
    const until = lim => { while (k < evs.length && evs[k][2] < lim) { const e = evs[k++]; BF.scheduleStep(E, st, e[0], e[1], e[2], sd); } };
    // planification par morceaux : évite de garder tout le graphe du morceau en mémoire
    let chunked = false;
    if (typeof ctx.suspend === 'function') {
      try {
        const CH = 0.5;
        for (let b = CH; b < len + 0.05; b += CH) {
          const lim = b + CH * 1.5;
          ctx.suspend(b).then(() => { until(lim); ctx.resume(); });
        }
        chunked = true;
      } catch (e) { chunked = false; }
    }
    until(chunked ? 0.75 : Infinity);
    if (opts.onProgress) opts.onProgress(0);
    E.startCrackle(0);
    if (E.crackleSrc) E.crackleSrc.stop(len + 0.5);
    const buf = await ctx.startRendering();
    return { buf, dur: len };
  };

  BF.stats = function (buf) {
    let peak = 0, sum = 0, n = 0;
    for (let c = 0; c < buf.numberOfChannels; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > peak) peak = a; sum += d[i] * d[i]; n++; }
    }
    return { peak, rms: Math.sqrt(sum / n) };
  };

  BF.encodeWav = function (buf) {
    const ch = buf.numberOfChannels, len = buf.length, sr = buf.sampleRate;
    const st = BF.stats(buf), norm = st.peak > 0.98 ? 0.98 / st.peak : 1;
    const ab = new ArrayBuffer(44 + len * ch * 2), dv = new DataView(ab);
    const w = (o, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
    w(0, 'RIFF'); dv.setUint32(4, 36 + len * ch * 2, true); w(8, 'WAVE');
    w(12, 'fmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, ch, true);
    dv.setUint32(24, sr, true); dv.setUint32(28, sr * ch * 2, true); dv.setUint16(32, ch * 2, true); dv.setUint16(34, 16, true);
    w(36, 'data'); dv.setUint32(40, len * ch * 2, true);
    const chans = []; for (let c = 0; c < ch; c++) chans.push(buf.getChannelData(c));
    let o = 44;
    for (let i = 0; i < len; i++) for (let c = 0; c < ch; c++) {
      let x = chans[c][i] * norm; x = x < -1 ? -1 : x > 1 ? 1 : x;
      dv.setInt16(o, x < 0 ? x * 0x8000 : x * 0x7fff, true); o += 2;
    }
    return ab;
  };
})();
