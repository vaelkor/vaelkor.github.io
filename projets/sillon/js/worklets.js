/* Sillon — processeurs AudioWorklet : bitcrusher, modulateurs synchronisés (trémolo, pompe, gate), platines DJ, enregistreur */
const TAU = Math.PI * 2;

class Crusher extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [{ name: 'bits', defaultValue: 8, minValue: 1, maxValue: 16, automationRate: 'k-rate' },
      { name: 'reduce', defaultValue: 4, minValue: 1, maxValue: 64, automationRate: 'k-rate' }];
  }
  constructor() { super(); this.hold = [0, 0]; this.cnt = [0, 0]; }
  process(ins, outs, p) {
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
    this.port.onmessage = e => Object.assign(this.c, e.data);
  }
  process(ins, outs) {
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
