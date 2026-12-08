/* Sillon — processeurs AudioWorklet : bitcrusher, modulateurs synchronisés (trémolo, pompe, gate), platines DJ, enregistreur,
   limiteur master à anticipation, mesure de sonie EBU R128 + crête vraie */
const TAU = Math.PI * 2;

class Crusher extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [{ name: 'bits', defaultValue: 8, minValue: 1, maxValue: 16, automationRate: 'k-rate' },
      { name: 'reduce', defaultValue: 4, minValue: 1, maxValue: 64, automationRate: 'k-rate' }];
  }
  constructor() { super(); this.hold = [0, 0]; this.cnt = [0, 0]; this.dead = false; this.port.onmessage = e => { if (e.data && e.data.dispose) this.dead = true; }; }
  process(ins, outs, p) {
    if (this.dead) return false;
    const inp = ins[0], out = outs[0];
    const bits = p.bits[0], red = Math.max(1, p.reduce[0]), q = Math.pow(2, bits - 1);
    for (let c = 0; c < out.length; c++) {
      const x = inp.length ? inp[Math.min(c, inp.length - 1)] : null, y = out[c];
      for (let i = 0; i < y.length; i++) {
        if (++this.cnt[c] >= red) { this.cnt[c] = 0; const v = x ? x[i] : 0; this.hold[c] = Math.round(v * q) / q; }
        y[i] = this.hold[c];
      }
    }
    return true;
  }
}
registerProcessor('sl-crusher', Crusher);

// modulateur d'amplitude calé sur le tempo (le temps 0 du morceau = t0 en secondes de contexte)
class Mod extends AudioWorkletProcessor {
  constructor(opt) {
    super();
    this.c = Object.assign({ mode: 'trem', div: 1, depth: 0.5, bpm: 120, t0: 0, pattern: 0xB6B6, smooth: 4, shape: 'sine', rel: 0.6 }, (opt && opt.processorOptions) || {});
    this.g = 1;
    this.dead = false;
    this.port.onmessage = e => { if (e.data && e.data.dispose) this.dead = true; else Object.assign(this.c, e.data); };
  }
  process(ins, outs) {
    if (this.dead) return false;
    const inp = ins[0], out = outs[0], c = this.c, n = out[0].length;
    const bps = c.bpm / 60, k = 1 - Math.exp(-1 / (sampleRate * Math.max(0.3, c.smooth) / 1000));
    for (let s = 0; s < n; s++) {
      const t = currentTime + s / sampleRate;
      let ph = (t - c.t0) * bps / c.div; ph -= Math.floor(ph);
      let target;
      if (c.mode === 'trem') {
        const v = c.shape === 'carre' ? (ph < 0.5 ? 1 : 0) : c.shape === 'dent' ? ph : 0.5 - 0.5 * Math.cos(TAU * ph);
        target = 1 - c.depth * v;
      } else if (c.mode === 'pump') {
        const a = 0.012, env = ph < a ? ph / a : Math.max(0, 1 - (ph - a) / c.rel);
        target = 1 - c.depth * (ph < a ? env : env * env);
      } else {
        const step = Math.floor(ph * 16) & 15;
        target = (c.pattern >> step) & 1 ? 1 : 1 - c.depth;
      }
      this.g += (target - this.g) * (c.mode === 'pump' ? 0.5 : k);
      for (let ch = 0; ch < out.length; ch++) {
        const x = inp.length ? inp[Math.min(ch, inp.length - 1)] : null;
        out[ch][s] = x ? x[s] * this.g : 0;
      }
    }
    return true;
  }
}
registerProcessor('sl-mod', Mod);

// platine DJ : vitesse variable (y compris en arrière pour le scratch), boucles, freinage, stutter « slip »
class Deck extends AudioWorkletProcessor {
  constructor() {
    super();
    this.ch = null; this.len = 0; this.pos = 0; this.play = false; this.rate = 1; this.cur = 0;
    this.loop = null; this.jog = null; this.nudge = 0; this.bk = 0; this.bkStep = 0; this.stut = null; this.n = 0; this.ratio = 1; this.ssr = sampleRate;
    this.port.onmessage = e => this.msg(e.data);
  }
  msg(m) {
    switch (m.t) {
      case 'load': this.ch = m.ch; this.len = m.ch[0].length; this.ssr = m.sr; this.ratio = m.sr / sampleRate; this.pos = 0; this.play = false; this.loop = null; this.stut = null; this.cur = 0; break;
      case 'play': this.play = true; this.bk = 0; break;
      case 'pause': this.play = false; break;
      case 'seek': this.pos = Math.max(0, Math.min(this.len - 1, m.pos * this.ssr)); this.stut = null; break;
      case 'rate': this.rate = m.v; break;
      case 'loop': this.loop = [m.a * this.ssr, m.b * this.ssr]; if (this.pos >= this.loop[1] || this.pos < this.loop[0] - 1) this.pos = this.loop[0]; break;
      case 'loopoff': this.loop = null; break;
      case 'jog': this.jog = m.v; break;
      case 'jogend': this.jog = null; break;
      case 'nudge': this.nudge = m.v; break;
      case 'brake': if (this.play) { this.bk = 1; this.bkStep = 1 / (Math.max(0.05, m.dur) * sampleRate); } break;
      case 'stutter': this.stut = { a: this.pos, len: m.len * this.ssr, p: 0 }; break;
      case 'stutteroff': this.stut = null; break;
    }
  }
  process(ins, outs) {
    const o = outs[0], n = o[0].length;
    if (!this.ch) { for (const c of o) c.fill(0); return true; }
    const ch = this.ch, nch = ch.length, len = this.len;
    for (let i = 0; i < n; i++) {
      let target;
      if (this.jog != null) target = this.jog;
      else if (this.play) {
        target = this.rate + this.nudge;
        if (this.bk > 0) { this.bk -= this.bkStep; if (this.bk <= 0) { this.bk = 0; this.play = false; this.port.postMessage({ t: 'stopped' }); } target *= this.bk * this.bk; }
      } else target = 0;
      this.cur += (target - this.cur) * (this.jog != null ? 0.0035 : this.bk > 0 ? 1 : 0.0025);
      const step = this.cur * this.ratio;
      let p = this.pos;
      if (this.stut) { const L = this.stut.len; let q = this.stut.p % L; if (q < 0) q += L; p = this.stut.a + q; }
      const ip = Math.floor(p), t = p - ip;
      for (let c = 0; c < o.length; c++) {
        const x = ch[Math.min(c, nch - 1)];
        const a = ip >= 0 && ip < len ? x[ip] : 0, b = ip + 1 >= 0 && ip + 1 < len ? x[ip + 1] : 0;
        o[c][i] = a + (b - a) * t;
      }
      this.pos += step;
      if (this.stut) this.stut.p += step;
      if (this.loop && step > 0 && this.pos >= this.loop[1]) this.pos -= this.loop[1] - this.loop[0];
      if (this.pos >= len) { this.pos = len - 1; if (this.play) { this.play = false; this.port.postMessage({ t: 'end' }); } }
      if (this.pos < 0) this.pos = 0;
    }
    this.n += n;
    if (this.n >= 512) { this.n = 0; this.port.postMessage({ t: 'pos', pos: this.pos / this.ssr, rate: this.cur, play: this.play }); }
    return true;
  }
}
registerProcessor('sl-deck', Deck);

// enregistreur PCM (laisse passer le son et envoie des blocs au fil principal)
class Rec extends AudioWorkletProcessor {
  constructor() {
    super(); this.on = false; this.L = new Float32Array(4096); this.R = new Float32Array(4096); this.k = 0;
    this.port.onmessage = e => {
      if (e.data.t === 'start') { this.on = true; this.k = 0; }
      else if (e.data.t === 'stop') { this.flush(); this.on = false; this.port.postMessage({ t: 'done' }); }
    };
  }
  flush() { if (this.k) { this.port.postMessage({ t: 'data', L: this.L.slice(0, this.k), R: this.R.slice(0, this.k) }); this.k = 0; } }
  process(ins, outs) {
    const inp = ins[0], out = outs[0];
    const L = inp.length ? inp[0] : null, R = inp.length > 1 ? inp[1] : L;
    for (let c = 0; c < out.length; c++) { const x = c ? R : L; if (x) out[c].set(x); else out[c].fill(0); }
    if (this.on) {
      const n = out[0].length;
      for (let i = 0; i < n; i++) { this.L[this.k] = L ? L[i] : 0; this.R[this.k] = R ? R[i] : 0; if (++this.k >= 4096) this.flush(); }
    }
    return true;
  }
}
registerProcessor('sl-rec', Rec);

/* ---------- limiteur master : anticipation 3 ms, gain lissé sans dépassement, liaison stéréo ---------- */
class Limiter extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [{ name: 'ceil', defaultValue: -1, minValue: -24, maxValue: 0, automationRate: 'k-rate' },
      { name: 'release', defaultValue: 80, minValue: 5, maxValue: 1000, automationRate: 'k-rate' }];
  }
  constructor() {
    super();
    const L = Math.max(8, Math.round(sampleRate * 0.003)), W = this.W = L + 1;
    this.dl = [new Float32Array(W), new Float32Array(W)];
    this.qv = new Float32Array(W + 1); this.qi = new Float64Array(W + 1); this.qh = 0; this.qn = 0;
    this.ring = new Float64Array(W); this.sum = 0; this.h2 = 1; this.k = 0;
    this.hist = [new Float32Array(4), new Float32Array(4)];
    this.gr = 1; this.n = 0; this.dead = false;
    this.port.onmessage = e => { if (e.data && e.data.dispose) this.dead = true; };
  }
  process(ins, outs, p) {
    if (this.dead) return false;
    const inp = ins[0], out = outs[0], N = out[0].length, W = this.W;
    const ceil = Math.pow(10, p.ceil[0] / 20), rel = 1 - Math.exp(-1 / (sampleRate * p.release[0] / 1000));
    const L0 = inp.length ? inp[0] : null, R0 = inp.length > 1 ? inp[1] : L0;
    const qv = this.qv, qi = this.qi, Q = W + 1;
    for (let s = 0; s < N; s++) {
      const k = this.k;
      const xl = L0 ? L0[s] : 0, xr = R0 ? R0[s] : 0;
      // crête : échantillon + estimation inter-échantillon (milieu, interpolation cubique)
      let pk = Math.max(Math.abs(xl), Math.abs(xr));
      for (let c = 0; c < 2; c++) {
        const hh = this.hist[c], x = c ? xr : xl;
        const mid = (-hh[1] + 9 * hh[2] + 9 * hh[3] - x) * 0.0625;
        const a = Math.abs(mid); if (a > pk) pk = a;
        hh[0] = hh[1]; hh[1] = hh[2]; hh[2] = hh[3]; hh[3] = x;
      }
      const req = pk > ceil ? ceil / pk : 1;
      // minimum glissant (file monotone circulaire)
      while (this.qn > 0 && qv[(this.qh + this.qn - 1) % Q] >= req) this.qn--;
      qv[(this.qh + this.qn) % Q] = req; qi[(this.qh + this.qn) % Q] = k; this.qn++;
      while (qi[this.qh] <= k - W) { this.qh = (this.qh + 1) % Q; this.qn--; }
      const hold = qv[this.qh];
      this.h2 = Math.min(hold, this.h2 + (1 - this.h2) * rel);
      const r = k % W;
      this.sum += this.h2 - this.ring[r]; this.ring[r] = this.h2;
      const g = Math.min(1, this.sum / W);
      // ligne à retard de W-1 échantillons
      this.dl[0][r] = xl; this.dl[1][r] = xr;
      const rd = (k + 1) % W;
      for (let c = 0; c < out.length; c++) {
        let y = this.dl[Math.min(c, 1)][rd] * g;
        y = y > ceil ? ceil : y < -ceil ? -ceil : y;
        out[c][s] = y;
      }
      if (g < this.gr) this.gr = g;
      this.k++;
    }
    if (this.k % 65536 < N) this.sum = this.ring.reduce((a, b) => a + b, 0); // évite la dérive numérique
    this.n += N;
    if (this.n >= 2048) { this.n = 0; this.port.postMessage({ gr: -20 * Math.log10(Math.max(1e-6, this.gr)) }); this.gr = 1; }
    return true;
  }
}
registerProcessor('sl-limiter', Limiter);

/* ---------- mesure : crête, RMS, sonie momentanée / court terme / intégrée, plage (LRA), crête vraie ×4 ---------- */
function kCoefs(sr) {
  let f0 = 1681.974450955533, Q = 0.7071752369554196, K = Math.tan(Math.PI * f0 / sr);
  const Vh = Math.pow(10, 3.999843853973347 / 20), Vb = Math.pow(Vh, 0.4996667741545416);
  let a0 = 1 + K / Q + K * K;
  const s1 = [(Vh + Vb * K / Q + K * K) / a0, 2 * (K * K - Vh) / a0, (Vh - Vb * K / Q + K * K) / a0, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0];
  f0 = 38.13547087602444; Q = 0.5003270373238773; K = Math.tan(Math.PI * f0 / sr); a0 = 1 + K / Q + K * K;
  return [s1, [1, -2, 1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0]];
}
function tpPhases(T) {
  const L = 4, N = T * L, c = (N - 1) / 2, h = [];
  for (let n = 0; n < N; n++) {
    const x = (n - c) / L, s = x === 0 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x);
    h.push(s * (0.35875 - 0.48829 * Math.cos(2 * Math.PI * n / (N - 1)) + 0.14128 * Math.cos(4 * Math.PI * n / (N - 1)) - 0.01168 * Math.cos(6 * Math.PI * n / (N - 1))));
  }
  const ph = [];
  for (let p = 0; p < L; p++) { const k = new Float32Array(T); let s = 0; for (let j = 0; j < T; j++) { k[j] = h[p + j * L]; s += k[j]; } for (let j = 0; j < T; j++) k[j] /= s; ph.push(k); }
  return ph;
}
const LKF = e => -0.691 + 10 * Math.log10(Math.max(1e-30, e));
const NB = 800; // cases de 0,1 LU de -70 à +10
class Meter extends AudioWorkletProcessor {
  constructor() {
    super();
    this.kc = kCoefs(sampleRate);
    this.st = [new Float64Array(6), new Float64Array(6)];
    this.H = Math.round(sampleRate * 0.1); this.acc = 0; this.cntS = 0;
    this.sub = new Float64Array(30); this.nsub = 0;
    this.ph = tpPhases(12); this.tph = [new Float32Array(12), new Float32Array(12)];
    this.pk = [0, 0]; this.tp = 0; this.tpMax = 0; this.ms = [0, 0];
    this.rmsA = 1 - Math.exp(-1 / (sampleRate * 0.3));
    this.M = -Infinity; this.S = -Infinity;
    this.reset();
    this.post = Math.round(sampleRate / 30); this.n = 0;
    this.port.onmessage = e => { if (e.data && e.data.reset) this.reset(); };
  }
  reset() {
    this.hI = new Float64Array(NB); this.cI = new Uint32Array(NB);
    this.hS = new Float64Array(NB); this.cS = new Uint32Array(NB);
    this.tpMax = 0; this.nsub = 0; this.sub.fill(0);
  }
  addHist(h, c, e) { const l = LKF(e); if (l <= -70) return; const b = Math.min(NB - 1, Math.floor((l + 70) * 10)); h[b] += e; c[b]++; }
  stats() {
    // intégrée : porte absolue -70, porte relative -10 LU
    const gate = (h, c, rel) => {
      let se = 0, n = 0; for (let b = 0; b < NB; b++) { se += h[b]; n += c[b]; }
      if (!n) return null;
      const thr = LKF(se / n) + rel, b0 = Math.max(0, Math.ceil((thr + 70) * 10));
      return b0;
    };
    let I = -Infinity, lra = 0;
    const bi = gate(this.hI, this.cI, -10);
    if (bi != null) { let se = 0, n = 0; for (let b = bi; b < NB; b++) { se += this.hI[b]; n += this.cI[b]; } if (n) I = LKF(se / n); }
    const bs = gate(this.hS, this.cS, -20);
    if (bs != null) {
      let n = 0; for (let b = bs; b < NB; b++) n += this.cS[b];
      if (n > 1) {
        const q = p => { const t = p * (n - 1); let acc = 0; for (let b = bs; b < NB; b++) { acc += this.cS[b]; if (acc > t) return b / 10 - 70 + 0.05; } return 10; };
        lra = q(0.95) - q(0.10);
      }
    }
    return { I, lra };
  }
  process(ins) {
    const inp = ins[0];
    const N = 128, nch = inp.length ? Math.min(2, inp.length) : 0;
    const [a, b] = this.kc;
    for (let s = 0; s < (nch ? inp[0].length : N); s++) {
      let e = 0;
      for (let c = 0; c < 2; c++) {
        const x = nch ? inp[Math.min(c, nch - 1)][s] : 0, st = this.st[c];
        const y = a[0] * x + a[1] * st[0] + a[2] * st[1] - a[3] * st[2] - a[4] * st[3];
        st[1] = st[0]; st[0] = x;
        const z = y - 2 * st[2] + st[3] - b[3] * st[4] - b[4] * st[5];
        st[3] = st[2]; st[2] = y; st[5] = st[4]; st[4] = z;
        e += z * z;
        const ax = x < 0 ? -x : x; if (ax > this.pk[c]) this.pk[c] = ax;
        this.ms[c] += (x * x - this.ms[c]) * this.rmsA;
        // crête vraie : 4 phases d'un FIR de 48 points
        const hb = this.tph[c]; hb.copyWithin(1, 0, 11); hb[0] = x;
        for (let p = 0; p < 4; p++) { const k = this.ph[p]; let v = 0; for (let j = 0; j < 12; j++) v += k[j] * hb[j]; if (v < 0) v = -v; if (v > this.tp) this.tp = v; }
        if (ax > this.tp) this.tp = ax;
      }
      this.acc += e;
      if (++this.cntS >= this.H) {
        this.sub.copyWithin(1, 0, 29); this.sub[0] = this.acc; this.acc = 0; this.cntS = 0; this.nsub++;
        if (this.nsub >= 4) { const eM = (this.sub[0] + this.sub[1] + this.sub[2] + this.sub[3]) / (4 * this.H); this.M = LKF(eM); this.addHist(this.hI, this.cI, eM); }
        else this.M = -Infinity;
        const k = Math.min(30, this.nsub); let sS = 0; for (let i = 0; i < k; i++) sS += this.sub[i];
        const eS = k ? sS / (k * this.H) : 0; this.S = k ? LKF(eS) : -Infinity;
        if (this.nsub >= 30) this.addHist(this.hS, this.cS, eS);
      }
    }
    if (this.tp > this.tpMax) this.tpMax = this.tp;
    this.n += N;
    if (this.n >= this.post) {
      this.n = 0;
      const st = this.stats();
      this.port.postMessage({ pk: this.pk, rms: [Math.sqrt(this.ms[0]), Math.sqrt(this.ms[1])], tp: this.tp, tpMax: this.tpMax, M: this.M, S: this.S, I: st.I, lra: st.lra });
      this.pk = [0, 0]; this.tp = 0;
    }
    return true;
  }
}
registerProcessor('sl-meter', Meter);
