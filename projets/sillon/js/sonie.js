/* Sillon — mesure de sonie (ITU-R BS.1770-4 / EBU R128), crête vraie (true peak), limiteur à anticipation,
   encodage WAV 16/24/32 bits avec dither TPDF. Chargé dans la page ET dans le worker (aucun accès au DOM). */
(function (G) {
  'use strict';
  const D = G.SLDSP || (G.SLDSP = {});

  /* ---------- filtre de pondération K (coefficients exacts pour toute fréquence, d'après libebur128) ---------- */
  D.kCoefs = function (sr) {
    let f0 = 1681.974450955533, Q = 0.7071752369554196, K = Math.tan(Math.PI * f0 / sr);
    const Vh = Math.pow(10, 3.999843853973347 / 20), Vb = Math.pow(Vh, 0.4996667741545416);
    let a0 = 1 + K / Q + K * K;
    const s1 = [(Vh + Vb * K / Q + K * K) / a0, 2 * (K * K - Vh) / a0, (Vh - Vb * K / Q + K * K) / a0, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0];
    f0 = 38.13547087602444; Q = 0.5003270373238773; K = Math.tan(Math.PI * f0 / sr);
    a0 = 1 + K / Q + K * K;
    const s2 = [1, -2, 1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0];
    return [s1, s2];
  };
  const LK = e => -0.691 + 10 * Math.log10(Math.max(1e-30, e));
  const ABS_GATE = Math.pow(10, (-70 + 0.691) / 10);

  /* ---------- filtre d'interpolation ×4 pour la crête vraie ---------- */
  function tpFir(taps) {
    const L = 4, N = taps * L, h = new Float64Array(N), c = (N - 1) / 2;
    for (let n = 0; n < N; n++) {
      const x = (n - c) / L, s = x === 0 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x);
      const w = 0.35875 - 0.48829 * Math.cos(2 * Math.PI * n / (N - 1)) + 0.14128 * Math.cos(4 * Math.PI * n / (N - 1)) - 0.01168 * Math.cos(6 * Math.PI * n / (N - 1));
      h[n] = s * w;
    }
    // chaque phase : gain unité au continu
    const ph = [];
    let sumAbs = 0;
    for (let p = 0; p < L; p++) {
      const k = new Float64Array(taps); let s = 0;
      for (let j = 0; j < taps; j++) { k[j] = h[p + j * L]; s += k[j]; }
      let a = 0; for (let j = 0; j < taps; j++) { k[j] /= s; a += Math.abs(k[j]); }
      sumAbs = Math.max(sumAbs, a); ph.push(k);
    }
    return { ph, taps, sumAbs };
  }
  D.tpFir = tpFir;
  const FIR = tpFir(12);
  const PH = FIR.ph.map(k => Float32Array.from(k));
  // valeur absolue maximale des 4 phases sur-échantillonnées autour de l'échantillon i
  function osMax(x, i, n) {
    const T = 12, o = i + 6;
    let best = 0;
    if (o - (T - 1) >= 0 && o < n) {
      for (let p = 0; p < 4; p++) {
        const k = PH[p];
        const s = k[0] * x[o] + k[1] * x[o - 1] + k[2] * x[o - 2] + k[3] * x[o - 3] + k[4] * x[o - 4] + k[5] * x[o - 5] +
          k[6] * x[o - 6] + k[7] * x[o - 7] + k[8] * x[o - 8] + k[9] * x[o - 9] + k[10] * x[o - 10] + k[11] * x[o - 11];
        const a = s < 0 ? -s : s; if (a > best) best = a;
      }
    } else {
      for (let p = 0; p < 4; p++) {
        const k = PH[p]; let s = 0;
        for (let j = 0; j < T; j++) { const idx = o - j; if (idx >= 0 && idx < n) s += k[j] * x[idx]; }
        const a = Math.abs(s); if (a > best) best = a;
      }
    }
    return best;
  }
  D.osMax = osMax;
  // maximum des 4 phases sur-échantillonnées pour chaque échantillon de [b0, b1) ; écrit dans out (facultatif)
  function osBlock(x, b0, b1, n, out) {
    const c0_0 = PH[0][0], c0_1 = PH[0][1], c0_2 = PH[0][2], c0_3 = PH[0][3], c0_4 = PH[0][4], c0_5 = PH[0][5], c0_6 = PH[0][6], c0_7 = PH[0][7], c0_8 = PH[0][8], c0_9 = PH[0][9], c0_10 = PH[0][10], c0_11 = PH[0][11],
      c1_0 = PH[1][0], c1_1 = PH[1][1], c1_2 = PH[1][2], c1_3 = PH[1][3], c1_4 = PH[1][4], c1_5 = PH[1][5], c1_6 = PH[1][6], c1_7 = PH[1][7], c1_8 = PH[1][8], c1_9 = PH[1][9], c1_10 = PH[1][10], c1_11 = PH[1][11],
      c2_0 = PH[2][0], c2_1 = PH[2][1], c2_2 = PH[2][2], c2_3 = PH[2][3], c2_4 = PH[2][4], c2_5 = PH[2][5], c2_6 = PH[2][6], c2_7 = PH[2][7], c2_8 = PH[2][8], c2_9 = PH[2][9], c2_10 = PH[2][10], c2_11 = PH[2][11],
      c3_0 = PH[3][0], c3_1 = PH[3][1], c3_2 = PH[3][2], c3_3 = PH[3][3], c3_4 = PH[3][4], c3_5 = PH[3][5], c3_6 = PH[3][6], c3_7 = PH[3][7], c3_8 = PH[3][8], c3_9 = PH[3][9], c3_10 = PH[3][10], c3_11 = PH[3][11];
    let top = 0;
    for (let i = b0; i < b1; i++) {
      const o = i + 6;
      if (o - 11 < 0 || o >= n) { const v = osMax(x, i, n); if (out) out[i - b0] = v; if (v > top) top = v; continue; }
      const x0 = x[o], x1 = x[o - 1], x2 = x[o - 2], x3 = x[o - 3], x4 = x[o - 4], x5 = x[o - 5], x6 = x[o - 6], x7 = x[o - 7], x8 = x[o - 8], x9 = x[o - 9], x10 = x[o - 10], x11 = x[o - 11];
      let best = 0, s;
        s = c0_0 * x0 + c0_1 * x1 + c0_2 * x2 + c0_3 * x3 + c0_4 * x4 + c0_5 * x5 + c0_6 * x6 + c0_7 * x7 + c0_8 * x8 + c0_9 * x9 + c0_10 * x10 + c0_11 * x11; if (s < 0) s = -s; if (s > best) best = s;
        s = c1_0 * x0 + c1_1 * x1 + c1_2 * x2 + c1_3 * x3 + c1_4 * x4 + c1_5 * x5 + c1_6 * x6 + c1_7 * x7 + c1_8 * x8 + c1_9 * x9 + c1_10 * x10 + c1_11 * x11; if (s < 0) s = -s; if (s > best) best = s;
        s = c2_0 * x0 + c2_1 * x1 + c2_2 * x2 + c2_3 * x3 + c2_4 * x4 + c2_5 * x5 + c2_6 * x6 + c2_7 * x7 + c2_8 * x8 + c2_9 * x9 + c2_10 * x10 + c2_11 * x11; if (s < 0) s = -s; if (s > best) best = s;
        s = c3_0 * x0 + c3_1 * x1 + c3_2 * x2 + c3_3 * x3 + c3_4 * x4 + c3_5 * x5 + c3_6 * x6 + c3_7 * x7 + c3_8 * x8 + c3_9 * x9 + c3_10 * x10 + c3_11 * x11; if (s < 0) s = -s; if (s > best) best = s;
      if (out) out[i - b0] = best;
      if (best > top) top = best;
    }
    return top;
  }

  // crête vraie d'un ensemble de canaux (linéaire). Saute les blocs qui ne peuvent pas dépasser le maximum courant.
  D.truePeak = function (chs) {
    const B = 64, T = 12;
    let tp = 0;
    for (const x of chs) tp = Math.max(tp, blockMaxAbs(x, 0, x.length));
    for (const x of chs) {
      const n = x.length;
      for (let b0 = 0; b0 < n; b0 += B) {
        const b1 = Math.min(n, b0 + B);
        const m = blockMaxAbs(x, Math.max(0, b0 - T), Math.min(n, b1 + T));
        if (m * FIR.sumAbs <= tp) continue;
        const a = osBlock(x, b0, b1, n, null); if (a > tp) tp = a;
      }
    }
    return tp;
  };
  function blockMaxAbs(x, a, b) { let m = 0; for (let i = a; i < b; i++) { const v = Math.abs(x[i]); if (v > m) m = v; } return m; }

  /* ---------- mesure complète ---------- */
  // énergies K-pondérées par tranches de 100 ms (canaux additionnés, poids 1 pour gauche/droite)
  function kSub(chs, sr) {
    const H = Math.max(1, Math.round(sr * 0.1)), n = chs[0].length, nb = Math.floor(n / H);
    const sub = new Float64Array(nb);
    const [a, b] = D.kCoefs(sr);
    for (let c = 0; c < Math.min(2, chs.length); c++) {
      const x = chs[c];
      let x1 = 0, x2 = 0, y1 = 0, y2 = 0, z1 = 0, z2 = 0;
      let i = 0;
      for (let k = 0; k < nb; k++) {
        let s = 0;
        for (const e = (k + 1) * H; i < e; i++) {
          const x0 = x[i];
          const y0 = a[0] * x0 + a[1] * x1 + a[2] * x2 - a[3] * y1 - a[4] * y2;
          x2 = x1; x1 = x0;
          const z0 = y0 - 2 * y1 + y2 - b[3] * z1 - b[4] * z2;
          y2 = y1; y1 = y0; z2 = z1; z1 = z0;
          s += z0 * z0;
        }
        sub[k] += s;
      }
    }
    return { sub, H, nb };
  }
  function windows(sub, H, len) {
    const out = [];
    let s = 0;
    for (let j = 0; j < sub.length; j++) {
      s += sub[j]; if (j >= len) s -= sub[j - len];
      if (j >= len - 1) out.push(Math.max(0, s) / (len * H));
    }
    return out;
  }
  function gated(en, rel) {
    const a = en.filter(e => e > ABS_GATE);
    if (!a.length) return { v: -Infinity, list: [] };
    const thr = LK(a.reduce((x, y) => x + y, 0) / a.length) + rel;
    const b = a.filter(e => LK(e) > thr);
    return { v: b.length ? LK(b.reduce((x, y) => x + y, 0) / b.length) : -Infinity, list: b };
  }
  D.loudness = function (chs, sr) {
    const { sub, H } = kSub(chs, sr);
    const M = windows(sub, H, 4), S = windows(sub, H, 30);
    const I = gated(M, -10).v;
    let lra = 0;
    const sg = gated(S, -20).list.map(LK).sort((x, y) => x - y);
    if (sg.length > 1) { const q = p => sg[Math.min(sg.length - 1, Math.max(0, Math.round(p * (sg.length - 1))))]; lra = q(0.95) - q(0.10); }
    const mx = a => a.length ? LK(Math.max(...a)) : -Infinity;
    return { I, lra, mMax: mx(M), sMax: mx(S) };
  };
  D.measure = function (chs, sr) {
    const L = D.loudness(chs, sr);
    let sp = 0; for (const c of chs) { const m = blockMaxAbs(c, 0, c.length); if (m > sp) sp = m; }
    let sum = 0, n = 0; for (const c of chs) { for (let i = 0; i < c.length; i++) sum += c[i] * c[i]; n += c.length; }
    const tp = Math.max(sp, D.truePeak(chs));
    const db = v => v > 0 ? 20 * Math.log10(v) : -Infinity;
    return { I: L.I, lra: L.lra, mMax: L.mMax, sMax: L.sMax, tp: db(tp), sp: db(sp), rms: db(Math.sqrt(sum / Math.max(1, n))), dur: chs[0].length / sr };
  };

  /* ---------- limiteur à anticipation (gain lissé, sans dépassement, détection sur-échantillonnée) ---------- */
  D.limit = function (chs, sr, ceilDb, o) {
    o = o || {};
    const n = chs[0].length, ceil = Math.pow(10, ceilDb / 20);
    const L = Math.max(4, Math.round(sr * (o.la || 3) / 1000)), rel = 1 - Math.exp(-1 / (sr * (o.rel || 80) / 1000));
    // besoin de gain par échantillon (crêtes inter-échantillons comprises)
    const req = new Float32Array(n).fill(1);
    const T = 12, tmp = new Float32Array(32);
    for (const x of chs) {
      for (let b0 = 0; b0 < n; b0 += 32) {
        const b1 = Math.min(n, b0 + 32);
        const m = blockMaxAbs(x, Math.max(0, b0 - T), Math.min(n, b1 + T));
        const os = m * FIR.sumAbs > ceil;
        if (m <= ceil && !os) continue;
        if (os) osBlock(x, b0, b1, n, tmp);
        for (let i = b0; i < b1; i++) {
          let pk = Math.abs(x[i]);
          if (os && tmp[i - b0] > pk) pk = tmp[i - b0];
          if (pk > ceil) { const g = ceil / pk; if (g < req[i]) req[i] = g; }
        }
      }
    }
    // élargit d'un échantillon de chaque côté (la crête inter-échantillon est entre deux échantillons)
    for (let i = n - 1; i > 0; i--) if (req[i - 1] < req[i]) req[i] = req[i - 1];
    // maintien du minimum sur L (file monotone), relâchement, puis moyenne glissante sur L
    const W = L + 1, dq = new Int32Array(n + W + 2);
    let qh = 0, qt = 0, h2 = 1, sum = 0;
    const ring = new Float64Array(W), gain = new Float32Array(n);
    for (let k = 0; k < n + W; k++) {
      const r = k < n ? req[k] : 1;
      while (qt > qh && (dq[qt - 1] >= n ? 1 : req[dq[qt - 1]]) >= r) qt--;
      dq[qt++] = k;
      while (dq[qh] <= k - W) qh++;
      const hold = dq[qh] >= n ? 1 : req[dq[qh]];
      h2 = Math.min(hold, h2 + (1 - h2) * rel);
      sum += h2 - ring[k % W]; ring[k % W] = h2;
      const m = k - W + 1;
      // gain[m] = moyenne de h2 sur [m, m+W-1] : chaque valeur y est ≤ req[m] (fenêtre de maintien), donc aucun dépassement
      if (m >= 0 && m < n) gain[m] = Math.min(1, sum / W);
    }
    let red = 0;
    for (const x of chs) for (let i = 0; i < n; i++) { const v = x[i] * gain[i]; x[i] = v > ceil ? ceil : v < -ceil ? -ceil : v; }
    for (let i = 0; i < n; i++) if (gain[i] < 1) red = Math.max(red, -20 * Math.log10(gain[i]));
    return { maxGR: red };
  };

  /* ---------- WAV ---------- */
  D.encodeWav = function (chs, sr, bits, dither) {
    bits = bits || 16;
    const nc = chs.length, n = chs[0].length, bps = bits / 8, dataLen = n * nc * bps;
    const buf = new ArrayBuffer(44 + dataLen), v = new DataView(buf);
    const ws = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    ws(0, 'RIFF'); v.setUint32(4, 36 + dataLen, true); ws(8, 'WAVE'); ws(12, 'fmt ');
    v.setUint32(16, 16, true); v.setUint16(20, bits === 32 ? 3 : 1, true); v.setUint16(22, nc, true); v.setUint32(24, sr, true);
    v.setUint32(28, sr * nc * bps, true); v.setUint16(32, nc * bps, true); v.setUint16(34, bits, true); ws(36, 'data'); v.setUint32(40, dataLen, true);
    if (bits === 32) {
      const f = new Float32Array(buf, 44, n * nc); let k = 0;
      for (let i = 0; i < n; i++) for (let c = 0; c < nc; c++) f[k++] = chs[c][i];
      return buf;
    }
    let seed = 0x9E3779B9 >>> 0;
    const rnd = () => { seed ^= seed << 13; seed >>>= 0; seed ^= seed >>> 17; seed ^= seed << 5; seed >>>= 0; return seed / 4294967296; };
    const useD = dither !== false;
    if (bits === 16) {
      const i16 = new Int16Array(buf, 44, n * nc); let k = 0;
      for (let i = 0; i < n; i++) for (let c = 0; c < nc; c++) {
        let s = chs[c][i] * 32767 + (useD ? rnd() - rnd() : 0);
        s = Math.round(s); i16[k++] = s > 32767 ? 32767 : s < -32768 ? -32768 : s;
      }
    } else if (bits === 24) {
      const u8 = new Uint8Array(buf, 44); let k = 0;
      for (let i = 0; i < n; i++) for (let c = 0; c < nc; c++) {
        let s = chs[c][i] * 8388607 + (useD ? rnd() - rnd() : 0);
        s = Math.round(s); s = s > 8388607 ? 8388607 : s < -8388608 ? -8388608 : s;
        if (s < 0) s += 16777216;
        u8[k++] = s & 255; u8[k++] = (s >> 8) & 255; u8[k++] = (s >> 16) & 255;
      }
    }
    return buf;
  };

  /* ---------- chaîne de mastering de l'export ---------- */
  // o : { target (LUFS ou null), ceil (dBTP), bits, dither, encode }
  D.master = function (chs, sr, o, prog) {
    prog = prog || (() => { });
    const before = o.target != null ? D.loudness(chs, sr) : D.measure(chs, sr); prog(0.35);
    let gainDb = 0, gr = 0;
    const ceil = o.ceil != null ? o.ceil : -1;
    if (o.target != null && isFinite(before.I)) {
      // gain vers la cible, puis limiteur ; si le limiteur a beaucoup travaillé, on recorrige (2 passes de plus au maximum)
      let I = before.I;
      for (let it = 0; it < 3; it++) {
        const g = Math.max(-40, Math.min(40 - gainDb, o.target - I));
        if (it > 0 && Math.abs(g) < 0.15) break;
        const k = Math.pow(10, g / 20);
        for (const c of chs) for (let i = 0; i < c.length; i++) c[i] *= k;
        gainDb += g;
        const l = D.limit(chs, sr, ceil - 0.05);
        gr = Math.max(gr, l.maxGR);
        prog(0.45 + it * 0.12);
        if (!l.maxGR) break;
        I = D.loudness(chs, sr).I;
        if (!isFinite(I)) break;
      }
    }
    prog(0.8);
    const after = (o.target != null) ? D.measure(chs, sr) : before;
    prog(0.9);
    const r = { before, after, gainDb, limited: gr };
    if (o.encode !== false) r.wav = D.encodeWav(chs, sr, o.bits || 16, o.dither);
    prog(1);
    return r;
  };
})(typeof self !== 'undefined' ? self : window);
