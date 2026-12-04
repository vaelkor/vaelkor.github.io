/* Sillon — traitement audio hors ligne (utilisé dans le worker et en secours sur le fil principal).
   Tout travaille sur des tableaux Float32Array (un par canal). */
(function (G) {
  'use strict';
  const D = {};
  const TAU = Math.PI * 2;

  /* ---------- FFT radix-2 ---------- */
  const plans = new Map();
  function plan(n) {
    let p = plans.get(n);
    if (p) return p;
    const bits = Math.round(Math.log2(n)), rev = new Uint32Array(n);
    for (let i = 0; i < n; i++) { let r = 0, x = i; for (let b = 0; b < bits; b++) { r = (r << 1) | (x & 1); x >>= 1; } rev[i] = r; }
    const cos = new Float64Array(n >> 1), sin = new Float64Array(n >> 1);
    for (let i = 0; i < n >> 1; i++) { cos[i] = Math.cos(TAU * i / n); sin[i] = -Math.sin(TAU * i / n); }
    p = { rev, cos, sin }; plans.set(n, p); return p;
  }
  D.fft = function (re, im, inverse) {
    const n = re.length, p = plan(n), rev = p.rev;
    for (let i = 0; i < n; i++) { const j = rev[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
    const sg = inverse ? -1 : 1;
    for (let size = 2; size <= n; size <<= 1) {
      const half = size >> 1, step = n / size;
      for (let i = 0; i < n; i += size) {
        for (let j = 0, k = 0; j < half; j++, k += step) {
          const c = p.cos[k], s = sg * p.sin[k], a = i + j, b = a + half;
          const tr = re[b] * c - im[b] * s, ti = re[b] * s + im[b] * c;
          re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
        }
      }
    }
    if (inverse) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
  };
  D.hann = function (N) { const w = new Float32Array(N); for (let i = 0; i < N; i++) w[i] = 0.5 - 0.5 * Math.cos(TAU * i / N); return w; };
  D.mono = function (chs) {
    if (chs.length === 1) return chs[0];
    const n = chs[0].length, m = new Float32Array(n), k = 1 / chs.length;
    for (const c of chs) for (let i = 0; i < n; i++) m[i] += c[i] * k;
    return m;
  };
  function decimate(x, f) {
    if (f <= 1) return x;
    const n = Math.floor(x.length / f), y = new Float32Array(n);
    for (let i = 0, j = 0; i < n; i++) { let s = 0; for (let k = 0; k < f; k++) s += x[j++]; y[i] = s / f; }
    return y;
  }
  D.decimate = decimate;

  /* ---------- filtres biquad (RBJ) ---------- */
  function coefs(type, f, q, sr, gainDb) {
    const w0 = TAU * Math.min(f, sr * 0.49) / sr, cw = Math.cos(w0), sw = Math.sin(w0), al = sw / (2 * (q || 0.707));
    const A = Math.pow(10, (gainDb || 0) / 40);
    let b0, b1, b2, a0, a1, a2;
    switch (type) {
      case 'hp': b0 = (1 + cw) / 2; b1 = -(1 + cw); b2 = b0; a0 = 1 + al; a1 = -2 * cw; a2 = 1 - al; break;
      case 'bp': b0 = al; b1 = 0; b2 = -al; a0 = 1 + al; a1 = -2 * cw; a2 = 1 - al; break;
      case 'peak': b0 = 1 + al * A; b1 = -2 * cw; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * cw; a2 = 1 - al / A; break;
      default: b0 = (1 - cw) / 2; b1 = 1 - cw; b2 = b0; a0 = 1 + al; a1 = -2 * cw; a2 = 1 - al;
    }
    return [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0];
  }
  D.biquad = function (x, type, f, q, sr, gainDb, inPlace) {
    const [b0, b1, b2, a1, a2] = coefs(type, f, q, sr, gainDb);
    const y = inPlace ? x : new Float32Array(x.length);
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < x.length; i++) {
      const xi = x[i], yi = b0 * xi + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
      x2 = x1; x1 = xi; y2 = y1; y1 = yi; y[i] = yi;
    }
    return y;
  };
  // filtre biquad à état (pour la synthèse échantillon par échantillon)
  D.Biq = class {
    constructor(type, f, q, sr, g) { this.sr = sr; this.type = type; this.q = q; this.g = g; this.x1 = this.x2 = this.y1 = this.y2 = 0; this.set(f); }
    set(f, q) { if (q) this.q = q; const c = coefs(this.type, f, this.q, this.sr, this.g); this.b0 = c[0]; this.b1 = c[1]; this.b2 = c[2]; this.a1 = c[3]; this.a2 = c[4]; }
    run(x) { const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2; this.x2 = this.x1; this.x1 = x; this.y2 = this.y1; this.y1 = y; return y; }
  };

  /* ---------- rééchantillonnage (cubique) ---------- */
  function at(x, i) { return i >= 0 && i < x.length ? x[i] : 0; }
  function cubic(x, p) {
    const i = Math.floor(p), t = p - i;
    const y0 = at(x, i - 1), y1 = at(x, i), y2 = at(x, i + 1), y3 = at(x, i + 2);
    const c1 = 0.5 * (y2 - y0), c2 = y0 - 2.5 * y1 + 2 * y2 - 0.5 * y3, c3 = 0.5 * (y3 - y0) + 1.5 * (y1 - y2);
    return ((c3 * t + c2) * t + c1) * t + y1;
  }
  D.cubic = cubic;
  // ratio > 1 : plus court et plus aigu
  D.resample = function (x, ratio, sr) {
    let src = x;
    if (ratio > 1.02 && sr) { src = D.biquad(x, 'lp', 0.45 * sr / ratio, 0.6, sr); D.biquad(src, 'lp', 0.45 * sr / ratio, 0.6, sr, 0, true); }
    const n = Math.max(1, Math.round(x.length / ratio)), y = new Float32Array(n);
    for (let i = 0; i < n; i++) y[i] = cubic(src, i * ratio);
    return y;
  };

  /* ---------- étirement temporel WSOLA (garde la hauteur) ---------- */
  // factor = longueur de sortie / longueur d'entrée
  D.stretch = function (chs, sr, factor, onProg) {
    const inLen = chs[0].length;
    if (Math.abs(factor - 1) < 1e-4) return chs.map(c => c.slice());
    const N = sr > 30000 ? 2048 : 1024, Hs = N >> 1, Ha = Hs / factor, tol = N >> 2;
    const outLen = Math.max(1, Math.round(inLen * factor));
    const win = D.hann(N);
    const out = chs.map(() => new Float32Array(outLen + N)), wsum = new Float32Array(outLen + N);
    const m = D.mono(chs), DEC = 4, md = decimate(m, DEC), L = (Hs / DEC) | 0, r = (tol / DEC) | 0;
    const frames = Math.ceil(outLen / Hs) + 1;
    let prev = 0;
    for (let k = 0; k < frames; k++) {
      const op = k * Hs;
      let pos = Math.round(k * Ha);
      if (k > 0) {
        const nat = prev + Hs, tN = Math.round(nat / DEC), c0 = Math.round(pos / DEC);
        let best = c0, bestS = -Infinity;
        for (let d = -r; d <= r; d++) {
          const c = c0 + d; if (c < 0) continue;
          let s = 0, e = 1e-9;
          for (let i = 0; i < L; i++) { const b = c + i < md.length ? md[c + i] : 0, a = tN + i < md.length ? md[tN + i] : 0; s += a * b; e += b * b; }
          s /= Math.sqrt(e);
          if (s > bestS) { bestS = s; best = c; }
        }
        let fpos = best * DEC, fs = -Infinity; const fb = fpos;
        for (let d = -DEC; d <= DEC; d++) {
          const c = fb + d; if (c < 0) continue;
          let s = 0, e = 1e-9;
          for (let i = 0; i < Hs; i += 2) { const b = c + i < inLen ? m[c + i] : 0, a = nat + i < inLen ? m[nat + i] : 0; s += a * b; e += b * b; }
          s /= Math.sqrt(e);
          if (s > fs) { fs = s; fpos = c; }
        }
        pos = fpos;
      }
      if (pos < 0) pos = 0;
      const lim = Math.min(N, inLen - pos);
      for (let ci = 0; ci < chs.length; ci++) { const x = chs[ci], o = out[ci]; for (let i = 0; i < lim; i++) o[op + i] += x[pos + i] * win[i]; }
      for (let i = 0; i < N; i++) wsum[op + i] += win[i];
      prev = pos;
      if (onProg && (k & 127) === 0) onProg(k / frames);
    }
    return out.map(o => { const y = new Float32Array(outLen); for (let i = 0; i < outLen; i++) { const w = wsum[i]; y[i] = w > 1e-3 ? o[i] / Math.max(w, 0.5) : 0; } return y; });
  };

  // vitesse (tempo) et tonalité indépendantes. linked = mode vinyle (rééchantillonnage simple)
  D.timePitch = function (chs, sr, tempo, semis, linked, onProg) {
    if (linked) return chs.map(c => D.resample(c, tempo, sr));
    const r = Math.pow(2, semis / 12);
    const f = r / tempo;
    let y = D.stretch(chs, sr, f, onProg);
    if (Math.abs(r - 1) > 1e-4) y = y.map(c => D.resample(c, r, sr));
    return y;
  };

  /* ---------- enveloppe d'attaques (flux spectral) ---------- */
  D.onsetEnv = function (m, sr, maxSec) {
    if (maxSec && m.length > maxSec * sr) m = m.subarray(0, Math.floor(maxSec * sr));
    const dec = Math.max(1, Math.round(sr / 11025)), x = decimate(m, dec), fs = sr / dec;
    const N = 512, H = 64, nF = Math.floor((x.length - N) / H) + 1;
    if (nF < 16) return { env: new Float32Array(0), fps: fs / H, t0: 0 };
    const win = D.hann(N), re = new Float64Array(N), im = new Float64Array(N);
    let prev = new Float32Array(N >> 1), cur = new Float32Array(N >> 1);
    const env = new Float32Array(nF);
    for (let f = 0; f < nF; f++) {
      const o = f * H;
      for (let i = 0; i < N; i++) { re[i] = x[o + i] * win[i]; im[i] = 0; }
      D.fft(re, im);
      let s = 0;
      for (let k = 1; k < N >> 1; k++) { const mag = Math.log(1 + 100 * Math.sqrt(re[k] * re[k] + im[k] * im[k])); const d = mag - prev[k]; if (d > 0) s += d; cur[k] = mag; }
      env[f] = f ? s : 0;
      const t = prev; prev = cur; cur = t;
    }
    return { env, fps: fs / H, t0: N * 0.5 / fs };
  };
  function prepEnv(env, fps) {
    const n = env.length, e = new Float32Array(n), w = Math.max(1, Math.round(fps * 0.2));
    let acc = 0; const pre = new Float64Array(n + 1);
    for (let i = 0; i < n; i++) { acc += env[i]; pre[i + 1] = acc; }
    for (let i = 0; i < n; i++) { const a = Math.max(0, i - w), b = Math.min(n, i + w + 1); const mean = (pre[b] - pre[a]) / (b - a); e[i] = Math.max(0, env[i] - mean); }
    return e;
  }
  const interp = (a, p) => { const i = Math.floor(p), t = p - i; return i + 1 < a.length && i >= 0 ? a[i] * (1 - t) + a[i + 1] * t : 0; };

  /* ---------- détection du tempo ---------- */
  D.detectBpm = function (m, sr) {
    const { env, fps, t0 } = D.onsetEnv(m, sr, 150);
    const n = env.length;
    if (n < fps * 3) return { bpm: 0, offset: 0, conf: 0 };
    const e = prepEnv(env, fps);
    const maxLag = Math.min(n - 1, Math.ceil(fps * 60 / 50 * 4));
    const acf = new Float32Array(maxLag + 2);
    for (let l = 1; l <= maxLag + 1 && l < n; l++) { let s = 0; for (let i = 0; i + l < n; i++) s += e[i] * e[i + l]; acf[l] = s / (n - l); }
    let e0 = 0; for (let i = 0; i < n; i++) e0 += e[i] * e[i]; e0 /= n;
    const score = bpm => {
      const lag = fps * 60 / bpm; let s = 0, k;
      for (k = 1; k <= 4; k++) { if (k * lag > maxLag) break; s += interp(acf, k * lag); }
      return k > 1 ? s / (k - 1) : 0;
    };
    const prior = bpm => Math.exp(-0.5 * Math.pow(Math.log2(bpm / 118) / 0.75, 2));
    let best = 120, bs = -1;
    for (let b = 60; b <= 200; b += 0.25) { const s = score(b) * prior(b); if (s > bs) { bs = s; best = b; } }
    // affinage : peigne avec recherche de phase sur toute la durée
    let fb = best, fbS = -1, fph = 0;
    for (let b = best - 1.5; b <= best + 1.5; b += 0.02) {
      const p = fps * 60 / b;
      for (let ph = 0; ph < p; ph += 1) {
        let s = 0, c = 0;
        for (let pos = ph; pos < n - 1; pos += p) { s += interp(e, pos); c++; }
        s /= c;
        if (s > fbS) { fbS = s; fb = b; fph = ph; }
      }
    }
    // ambiguïté de moitié : si les contretemps sont aussi forts que les temps, le vrai tempo est le double
    const comb = (b, ph) => { const p = fps * 60 / b; let s = 0, c = 0; for (let pos = ph; pos < n - 1; pos += p) { s += interp(e, pos); c++; } return s / Math.max(1, c); };
    if (fb * 2 <= 210) {
      const p = fps * 60 / fb, on = comb(fb, fph), off = comb(fb, fph + p / 2);
      if (off > on * 0.72) {
        let b2 = fb * 2, s2 = -1, ph2 = fph;
        for (let b = fb * 2 - 1; b <= fb * 2 + 1; b += 0.02) { const pp = fps * 60 / b; for (let ph = 0; ph < pp; ph += 1) { const s = comb(b, ph); if (s > s2) { s2 = s; b2 = b; ph2 = ph; } } }
        fb = b2; fph = ph2;
      }
    }
    const conf = Math.min(1, score(fb) / (e0 + 1e-9));
    const period = 60 / fb;
    let offset = fph / fps + t0 - 0.012;
    offset = ((offset % period) + period) % period;
    return { bpm: Math.round(fb * 10) / 10, offset, conf };
  };

  /* ---------- tonalité (chroma + profils de Krumhansl) ---------- */
  const MAJ = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
  const MIN = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
  function pearson(a, b) {
    let ma = 0, mb = 0; for (let i = 0; i < 12; i++) { ma += a[i]; mb += b[i]; } ma /= 12; mb /= 12;
    let s = 0, sa = 0, sb = 0; for (let i = 0; i < 12; i++) { const x = a[i] - ma, y = b[i] - mb; s += x * y; sa += x * x; sb += y * y; }
    return s / Math.sqrt(sa * sb + 1e-12);
  }
  D.detectKey = function (m, sr) {
    const dec = Math.max(1, Math.round(sr / 11025)), x = decimate(m.length > sr * 240 ? m.subarray(0, sr * 240) : m, dec), fs = sr / dec;
    const N = 8192, H = 4096, chroma = new Float64Array(12), bassC = new Float64Array(12);
    const bLo = Math.ceil(38 * N / fs), bHi = Math.floor(170 * N / fs);
    const win = D.hann(N), re = new Float64Array(N), im = new Float64Array(N);
    const kLo = Math.min(bLo, Math.ceil(70 * N / fs)), kHi = Math.min(N / 2 - 1, Math.floor(2200 * N / fs));
    const pcOf = new Int8Array(N / 2), wOf = new Float32Array(N / 2);
    for (let k = kLo; k <= kHi; k++) {
      const f = k * fs / N, midi = 69 + 12 * Math.log2(f / 440), nearest = Math.round(midi);
      pcOf[k] = ((nearest % 12) + 12) % 12;
      wOf[k] = Math.max(0, 1 - Math.abs(midi - nearest) * 2.2);
    }
    for (let o = 0; o + N <= x.length; o += H) {
      for (let i = 0; i < N; i++) { re[i] = x[o + i] * win[i]; im[i] = 0; }
      D.fft(re, im);
      const fr = new Float64Array(12); let tot = 0;
      const kMain = Math.ceil(70 * N / fs);
      for (let k = kLo; k <= kHi; k++) { const mg = Math.sqrt(re[k] * re[k] + im[k] * im[k]); const v = mg * wOf[k]; if (k >= kMain) { fr[pcOf[k]] += v; tot += v; } if (k >= bLo && k <= bHi) bassC[pcOf[k]] += v; }
      if (tot > 1e-6) for (let i = 0; i < 12; i++) chroma[i] += fr[i] / tot;
    }
    let best = { tonic: 0, mode: 'maj', r: -2 }, second = -2;
    for (let t = 0; t < 12; t++) for (const [mode, prof] of [['maj', MAJ], ['min', MIN]]) {
      const rot = new Array(12); for (let i = 0; i < 12; i++) rot[(i + t) % 12] = prof[i];
      const r = pearson(chroma, rot);
      if (r > best.r) { second = best.r; best = { tonic: t, mode, r }; } else if (r > second) second = r;
    }
    // départage majeur / mineur relatif grâce à la note la plus présente dans les basses
    const corr = (t, prof) => { const rot = new Array(12); for (let i = 0; i < 12; i++) rot[(i + t) % 12] = prof[i]; return pearson(chroma, rot); };
    if (best.mode === 'maj') { const m = (best.tonic + 9) % 12, rm = corr(m, MIN); if (bassC[m] > bassC[best.tonic] * 1.15 && rm > best.r - 0.12) best = { tonic: m, mode: 'min', r: rm }; }
    else { const M = (best.tonic + 3) % 12, rM = corr(M, MAJ); if (bassC[M] > bassC[best.tonic] * 1.15 && rM > best.r - 0.12) best = { tonic: M, mode: 'maj', r: rM }; }
    let mx = 0; for (const c of chroma) mx = Math.max(mx, c);
    return { tonic: best.tonic, mode: best.mode, conf: Math.max(0, Math.min(1, (best.r - second) * 6 + best.r * 0.4)), chroma: Array.from(chroma, c => mx ? c / mx : 0) };
  };
  D.camelot = function (k) {
    if (!k) return '';
    const majC = [8, 3, 10, 5, 12, 7, 2, 9, 4, 11, 6, 1];
    const n = k.mode === 'maj' ? majC[k.tonic] : majC[(k.tonic + 3) % 12];
    return n + (k.mode === 'maj' ? 'B' : 'A');
  };

  /* ---------- points de découpe (transitoires) ---------- */
  D.slicePoints = function (m, sr, count, sens) {
    const { env, fps, t0 } = D.onsetEnv(m, sr, 600);
    const n = env.length; if (!n) return [0];
    const e = prepEnv(env, fps);
    const minGap = Math.round(fps * 0.09);
    const peaks = [];
    let mx = 0; for (let i = 0; i < n; i++) mx = Math.max(mx, e[i]);
    const th = mx * (0.04 + 0.3 * (1 - (sens == null ? 0.5 : sens)));
    for (let i = 1; i < n - 1; i++) if (e[i] > th && e[i] >= e[i - 1] && e[i] > e[i + 1]) peaks.push({ i, v: e[i] });
    peaks.sort((a, b) => b.v - a.v);
    const chosen = [];
    for (const p of peaks) { if (chosen.every(c => Math.abs(c - p.i) >= minGap)) chosen.push(p.i); if (chosen.length >= count) break; }
    chosen.sort((a, b) => a - b);
    const times = chosen.map(i => Math.max(0, i / fps + t0 - 0.03));
    if (!times.length || times[0] > 0.05) { times.unshift(0); if (times.length > count) times.pop(); }
    return times;
  };

  /* ---------- STFT stéréo générique ---------- */
  function stft2(L, R, N, H, fn, onProg) {
    const n = L.length, win = new Float32Array(N);
    for (let i = 0; i < N; i++) win[i] = Math.sqrt(0.5 - 0.5 * Math.cos(TAU * i / N));
    const scale = 1 / (N / (2 * H));
    const oL = new Float32Array(n + 2 * N), oR = new Float32Array(n + 2 * N);
    const lr = new Float64Array(N), li = new Float64Array(N), rr = new Float64Array(N), ri = new Float64Array(N);
    const frames = Math.ceil((n + N) / H);
    for (let f = 0; f < frames; f++) {
      const s = f * H - N; // position dans le signal
      for (let i = 0; i < N; i++) { const j = s + i; const ok = j >= 0 && j < n; lr[i] = ok ? L[j] * win[i] : 0; rr[i] = ok ? R[j] * win[i] : 0; li[i] = 0; ri[i] = 0; }
      D.fft(lr, li); D.fft(rr, ri);
      fn(lr, li, rr, ri, N, f);
      // symétrie hermitienne
      for (let k = 1; k < N / 2; k++) { lr[N - k] = lr[k]; li[N - k] = -li[k]; rr[N - k] = rr[k]; ri[N - k] = -ri[k]; }
      D.fft(lr, li, true); D.fft(rr, ri, true);
      for (let i = 0; i < N; i++) { const j = s + i + N; oL[j] += lr[i] * win[i] * scale; oR[j] += rr[i] * win[i] * scale; }
      if (onProg && (f & 63) === 0) onProg(f / frames);
    }
    return [oL.slice(N, N + n), oR.slice(N, N + n)];
  }
  D.stft2 = stft2;

  /* ---------- séparation approximative ---------- */
  // mode : instru | voix | basse | aigus | perc | harmo
  D.separate = function (chs, sr, mode, force, onProg) {
    force = force == null ? 1 : force;
    const L = chs[0], R = chs[1] || chs[0];
    const N = 2048, binHz = sr / N;
    if (mode === 'instru' || mode === 'voix') {
      if (chs.length < 2) throw new Error('mono');
      let diff = 0, tot = 0; for (let i = 0; i < L.length; i += 7) { diff += Math.abs(L[i] - R[i]); tot += Math.abs(L[i]) + Math.abs(R[i]); }
      if (tot > 0 && diff / tot < 0.002) throw new Error('mono');
      const width = 0.012 + 0.06 * (1 - force);
      return stft2(L, R, N, N / 4, (lr, li, rr, ri) => {
        for (let k = 0; k <= N / 2; k++) {
          const f = k * binHz;
          const pL = lr[k] * lr[k] + li[k] * li[k], pR = rr[k] * rr[k] + ri[k] * ri[k];
          const cross = lr[k] * rr[k] + li[k] * ri[k];
          const sim = pL + pR > 1e-12 ? 2 * cross / (pL + pR) : 0;
          const c = sim > 0 ? Math.exp(-Math.pow((1 - sim) / width, 2)) : 0;
          if (mode === 'instru') {
            const band = f < 90 ? 0 : f < 180 ? (f - 90) / 90 : f > 14000 ? 0.5 : 1;
            const g = 1 - c * band * force;
            lr[k] *= g; li[k] *= g; rr[k] *= g; ri[k] *= g;
          } else {
            const band = f < 120 ? 0 : f < 220 ? (f - 120) / 100 : f > 9000 ? Math.max(0, 1 - (f - 9000) / 3000) : 1;
            const g = Math.pow(c, 1 + force) * band;
            const mr = (lr[k] + rr[k]) * 0.5 * g, mi = (li[k] + ri[k]) * 0.5 * g;
            lr[k] = rr[k] = mr; li[k] = ri[k] = mi;
          }
        }
      }, onProg);
    }
    if (mode === 'basse' || mode === 'aigus') {
      const fc = mode === 'basse' ? 160 : 2500;
      return stft2(L, R, N, N / 4, (lr, li, rr, ri) => {
        for (let k = 0; k <= N / 2; k++) {
          const f = k * binHz, lp = 1 / (1 + Math.pow(f / fc, 8));
          const g = mode === 'basse' ? lp : 1 - lp;
          lr[k] *= g; li[k] *= g; rr[k] *= g; ri[k] *= g;
        }
      }, onProg);
    }
    // HPSS : filtrage médian du spectrogramme (temps = harmonique, fréquence = percussif)
    const Hh = N / 2, nb = N / 2 + 1;
    const n = L.length, frames = Math.ceil((n + N) / Hh);
    const mag = new Float32Array(frames * nb);
    const win = new Float32Array(N); for (let i = 0; i < N; i++) win[i] = Math.sqrt(0.5 - 0.5 * Math.cos(TAU * i / N));
    const re = new Float64Array(N), im = new Float64Array(N);
    for (let f = 0; f < frames; f++) {
      const s = f * Hh - N;
      for (let i = 0; i < N; i++) { const j = s + i; re[i] = j >= 0 && j < n ? (L[j] + R[j]) * 0.5 * win[i] : 0; im[i] = 0; }
      D.fft(re, im);
      for (let k = 0; k < nb; k++) mag[f * nb + k] = Math.sqrt(re[k] * re[k] + im[k] * im[k]);
      if (onProg && (f & 127) === 0) onProg(0.3 * f / frames);
    }
    const KT = 9, KF = 13, tmp = new Float32Array(Math.max(KT, KF));
    const med = (len) => { for (let i = 1; i < len; i++) { const v = tmp[i]; let j = i - 1; while (j >= 0 && tmp[j] > v) { tmp[j + 1] = tmp[j]; j--; } tmp[j + 1] = v; } return tmp[len >> 1]; };
    const mask = new Float32Array(frames * nb);
    for (let f = 0; f < frames; f++) {
      for (let k = 0; k < nb; k++) {
        let c = 0; for (let d = -(KT >> 1); d <= KT >> 1; d++) { const ff = Math.min(frames - 1, Math.max(0, f + d)); tmp[c++] = mag[ff * nb + k]; }
        const h = med(KT);
        c = 0; for (let d = -(KF >> 1); d <= KF >> 1; d++) { const kk = Math.min(nb - 1, Math.max(0, k + d)); tmp[c++] = mag[f * nb + kk]; }
        const p = med(KF);
        const h2 = h * h, p2 = p * p, tot = h2 + p2 + 1e-12;
        mask[f * nb + k] = mode === 'perc' ? p2 / tot : h2 / tot;
      }
      if (onProg && (f & 127) === 0) onProg(0.3 + 0.4 * f / frames);
    }
    return stft2(L, R, N, Hh, (lr, li, rr, ri, NN, f) => {
      const base = Math.min(frames - 1, f) * nb;
      for (let k = 0; k < nb; k++) { let g = mask[base + k]; g = Math.pow(g, 0.5 + force); lr[k] *= g; li[k] *= g; rr[k] *= g; ri[k] *= g; }
    }, p => onProg && onProg(0.7 + 0.3 * p));
  };

  /* ---------- lecture à vitesse variable (cassette, scratch) ---------- */
  // rateAt(t) en vitesse relative ; renvoie une copie modifiée sur [a, b) en échantillons
  function varispeed(chs, a, b, startPos, rateAt) {
    const out = chs.map(c => c.slice());
    for (let c = 0; c < chs.length; c++) {
      let p = startPos;
      for (let i = a; i < b && i < chs[c].length; i++) {
        out[c][i] = cubic(chs[c], p);
        p += rateAt(i - a);
      }
    }
    return out;
  }
  function fadeEdges(chs, a, b, n) {
    for (const c of chs) for (let i = 0; i < n; i++) { const g = i / n; if (a + i < c.length) c[a + i] *= g; if (b - 1 - i >= 0 && b - 1 - i < c.length) c[b - 1 - i] *= g; }
  }
  function copySeg(src, dst, from, len, to, fade) {
    for (let c = 0; c < src.length; c++) for (let i = 0; i < len; i++) {
      const j = to + i; if (j >= dst[c].length) break;
      let g = 1; if (fade) { if (i < fade) g = i / fade; else if (len - i < fade) g = (len - i) / fade; }
      dst[c][j] = (from + i < src[c].length ? src[c][from + i] : 0) * g;
    }
  }

  D.glitch = function (chs, sr, bpm, tool, o) {
    o = o || {};
    const beat = 60 / bpm * sr, bar = beat * 4, n = chs[0].length;
    const every = Math.max(1, o.every || 4), off = Math.round((o.offset || 0) * sr);
    const blocks = [];
    if (o.zone === 'tout') blocks.push([0, n]);
    else for (let s = off; s < n; s += bar * every) { const e = Math.min(n, Math.round(s + bar * every)); if (e - s > beat) blocks.push([Math.round(s), e]); }
    let out = chs.map(c => c.slice());
    const fd = Math.round(sr * 0.003);
    switch (tool) {
      case 'stutter': { // la fin de chaque bloc répète une petite tranche
        const div = o.div || 16, slice = Math.round(bar / div), len = Math.round(beat * (o.beats || 1));
        for (const [s, e] of blocks) {
          const a = Math.max(s, e - len), from = a;
          for (let p = a, k = 0; p < e; p += slice, k++) copySeg(chs, out, from, Math.min(slice, e - p), p, fd);
          if (o.monte) for (let c = 0; c < out.length; c++) for (let i = a; i < e; i++) out[c][i] *= 0.6 + 0.4 * (i - a) / (e - a);
        }
        break;
      }
      case 'repeat': { // beat repeat : le 1er temps est répété sur la 2e moitié de la mesure
        const div = o.div || 8, slice = Math.round(bar / div);
        for (let s = off; s + bar <= n; s += bar * Math.max(1, Math.floor(every / 2) || 1)) {
          const a = Math.round(s + bar / 2), e = Math.round(s + bar);
          for (let p = a; p < e; p += slice) copySeg(chs, out, Math.round(s), Math.min(slice, e - p), p, fd);
        }
        break;
      }
      case 'tapestop': { // ralentit jusqu'à l'arrêt à la fin de chaque bloc (ou du clip)
        const len = Math.round(beat * (o.beats || 2));
        const zones = o.zone === 'tout' ? [[0, n]] : blocks;
        for (const [s, e] of zones) {
          const a = Math.max(s, e - len), L = e - a;
          out = varispeed(out, a, e, a, i => Math.max(0, Math.pow(1 - i / L, 1.6)));
        }
        break;
      }
      case 'tapestart': {
        const len = Math.round(beat * (o.beats || 2));
        for (const [s] of (o.zone === 'tout' ? [[0, n]] : blocks)) {
          const e = Math.min(n, s + len);
          out = varispeed(out, s, e, s, i => Math.min(1, Math.pow(i / (e - s), 0.8)));
          // recolle la suite à la bonne place : on a lu moins d'échantillons, on garde la fin d'origine
        }
        break;
      }
      case 'scratch': { // baby scratch sur le premier temps, joué sur la dernière mesure de chaque bloc
        const T = beat / 2;
        for (const [s, e] of blocks) {
          const a = Math.max(s, Math.round(e - bar)), src = Math.round(s);
          out = varispeed(out, a, e, src, i => 2.4 * Math.sin(TAU * i / T) * (0.75 + 0.25 * Math.sin(TAU * i / (T * 4))));
          fadeEdges(out, a, e, fd);
        }
        break;
      }
      case 'reverse': {
        for (const [s, e] of (o.zone === 'tout' ? [[0, n]] : blocks.map(([s, e]) => [Math.max(s, Math.round(e - beat * (o.beats || 2))), e]))) {
          for (let c = 0; c < out.length; c++) { const seg = chs[c].slice(s, e).reverse(); out[c].set(seg, s); }
          fadeEdges(out, s, e, fd);
        }
        break;
      }
      case 'gate': { // coupe-volume rythmique en dur
        const pat = o.pattern || 0b1011011010110110, step = bar / 16;
        for (let c = 0; c < out.length; c++) for (let i = 0; i < n; i++) {
          const k = Math.floor(i / step) % 16, ph = (i % step) / step;
          if (!((pat >> k) & 1)) out[c][i] *= ph < 0.05 ? 1 - ph / 0.05 : ph > 0.95 ? (ph - 0.95) / 0.05 : 0;
        }
        break;
      }
    }
    return out;
  };

  /* ---------- générateurs : montée (riser), impact, descente ---------- */
  D.generate = function (kind, sr, bpm, bars) {
    const rnd = (() => { let s = 12345; return () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff * 2 - 1; }; })();
    const len = Math.round((kind === 'impact' ? 4 : bars * 4 * 60 / bpm) * sr);
    const L = new Float32Array(len), R = new Float32Array(len);
    if (kind === 'riser') {
      const bL = new D.Biq('bp', 300, 2.2, sr), bR = new D.Biq('bp', 300, 2.2, sr);
      let ph1 = 0, ph2 = 0, ph3 = 0;
      for (let i = 0; i < len; i++) {
        const t = i / len, f = 250 * Math.pow(32, t);
        if ((i & 63) === 0) { bL.set(f); bR.set(f * 1.07); }
        const amp = Math.pow(t, 1.8);
        const nz = 0.55 * amp;
        L[i] = bL.run(rnd()) * nz; R[i] = bR.run(rnd()) * nz;
        const pf = 110 * Math.pow(4, t);
        ph1 += pf / sr; ph2 += pf * 1.5 / sr; ph3 += pf * 2.003 / sr;
        const saw = ((ph1 % 1) * 2 - 1) * 0.5 + ((ph2 % 1) * 2 - 1) * 0.3 + ((ph3 % 1) * 2 - 1) * 0.3;
        const trem = 0.65 + 0.35 * Math.sin(TAU * i / sr * (2 + 14 * t * t));
        L[i] += saw * 0.12 * amp * trem; R[i] += saw * 0.12 * amp * trem;
      }
      const fade = Math.round(sr * 0.01); for (let i = 0; i < fade; i++) { L[len - 1 - i] *= i / fade; R[len - 1 - i] *= i / fade; }
    } else if (kind === 'downlifter') {
      const bL = new D.Biq('bp', 6000, 1.6, sr), bR = new D.Biq('bp', 6000, 1.6, sr);
      for (let i = 0; i < len; i++) {
        const t = i / len, f = 8000 * Math.pow(1 / 60, t);
        if ((i & 63) === 0) { bL.set(f); bR.set(f * 0.93); }
        const amp = Math.pow(1 - t, 1.5) * Math.min(1, i / (sr * 0.01));
        L[i] = bL.run(rnd()) * amp * 0.8; R[i] = bR.run(rnd()) * amp * 0.8;
      }
    } else { // impact : sub qui descend + bruit + queue
      let ph = 0; const lp = new D.Biq('lp', 2500, 0.7, sr), lpR = new D.Biq('lp', 2300, 0.7, sr);
      for (let i = 0; i < len; i++) {
        const t = i / sr, f = 38 + 90 * Math.exp(-t * 9);
        ph += f / sr;
        const sub = Math.sin(TAU * ph) * Math.exp(-t * 1.1) * 0.9;
        const nzA = Math.exp(-t * 3.5) * 0.5;
        L[i] = Math.tanh(sub * 1.4) + lp.run(rnd()) * nzA; R[i] = Math.tanh(sub * 1.4) + lpR.run(rnd()) * nzA;
      }
    }
    return [L, R];
  };

  /* ---------- statistiques (tests) ---------- */
  D.peak = chs => { let p = 0; for (const c of chs) for (let i = 0; i < c.length; i++) { const a = Math.abs(c[i]); if (a > p) p = a; } return p; };
  D.rms = x => { let s = 0; for (let i = 0; i < x.length; i++) s += x[i] * x[i]; return Math.sqrt(s / Math.max(1, x.length)); };
  D.domFreq = function (x, sr) {
    const N = 65536, re = new Float64Array(N), im = new Float64Array(N), o = Math.max(0, (x.length - N) >> 1), w = D.hann(N);
    for (let i = 0; i < N; i++) re[i] = (o + i < x.length ? x[o + i] : 0) * w[i];
    D.fft(re, im);
    let bk = 1, bv = 0; for (let k = 1; k < N / 2; k++) { const v = re[k] * re[k] + im[k] * im[k]; if (v > bv) { bv = v; bk = k; } }
    const m = k => Math.sqrt(re[k] * re[k] + im[k] * im[k]);
    const a = m(bk - 1), b = m(bk), c = m(bk + 1), d = 0.5 * (a - c) / (a - 2 * b + c || 1);
    return (bk + d) * sr / N;
  };

  G.SLDSP = D;
})(typeof self !== 'undefined' ? self : window);
