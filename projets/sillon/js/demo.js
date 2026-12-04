/* Sillon — morceaux de démo synthétisés (aucun son enregistré, tout est calculé) */
(function (G) {
  'use strict';
  const D = G.SLDSP, TAU = Math.PI * 2;
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

  function rand(seed) { let s = seed >>> 0 || 7; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296 * 2 - 1; }; }
  function polyblep(t, dt) { if (t < dt) { t /= dt; return t + t - t * t - 1; } if (t > 1 - dt) { t = (t - 1) / dt; return t * t + t + t + 1; } return 0; }
  function stereo(n) { return [new Float32Array(n), new Float32Array(n)]; }
  function add(dst, i, l, r) { if (i >= 0 && i < dst[0].length) { dst[0][i] += l; dst[1][i] += r; } }

  /* ---------- batterie ---------- */
  function kick(out, t0, sr, amp, tune) {
    const s = Math.round(t0 * sr), len = Math.round(0.45 * sr); let ph = 0;
    for (let i = 0; i < len; i++) {
      const t = i / sr, f = (tune || 48) + 110 * Math.exp(-t * 32);
      ph += f / sr;
      let v = Math.sin(TAU * ph) * Math.exp(-t * 6.5) * (i < 40 ? i / 40 : 1);
      v += (i < 0.004 * sr ? (1 - i / (0.004 * sr)) * 0.35 : 0);
      v = Math.tanh(v * 1.6) * amp;
      add(out, s + i, v, v);
    }
  }
  function snare(out, t0, sr, amp, r, tone, pan) {
    const s = Math.round(t0 * sr), len = Math.round(0.28 * sr), bp = new D.Biq('bp', tone || 1800, 0.8, sr), hp = new D.Biq('hp', 900, 0.7, sr);
    let ph = 0; pan = pan || 0;
    for (let i = 0; i < len; i++) {
      const t = i / sr; ph += (190 - 30 * Math.min(1, t * 20)) / sr;
      const body = Math.sin(TAU * ph) * Math.exp(-t * 30) * 0.5;
      const nz = hp.run(bp.run(r())) * Math.exp(-t * 16) * 1.6;
      const v = (body + nz) * amp;
      add(out, s + i, v * (1 - pan * 0.5), v * (1 + pan * 0.5));
    }
  }
  function clap(out, t0, sr, amp, r) {
    const s = Math.round(t0 * sr), len = Math.round(0.3 * sr), bp = new D.Biq('bp', 1300, 1.4, sr);
    for (let i = 0; i < len; i++) {
      const t = i / sr; let env = Math.exp(-t * 18);
      for (const d of [0, 0.011, 0.022]) if (t >= d && t < d + 0.01) env = Math.max(env, Math.exp(-(t - d) * 120));
      const v = bp.run(r()) * env * amp * 2.2;
      add(out, s + i, v, v * 0.92);
    }
  }
  function hat(out, t0, sr, amp, r, open, pan) {
    const s = Math.round(t0 * sr), len = Math.round((open ? 0.32 : 0.06) * sr), hp = new D.Biq('hp', 7500, 0.8, sr), hp2 = new D.Biq('hp', 9000, 0.6, sr);
    const dec = open ? 9 : 70;
    for (let i = 0; i < len; i++) {
      const t = i / sr, v = hp2.run(hp.run(r())) * Math.exp(-t * dec) * amp;
      add(out, s + i, v * (1 - pan), v * (1 + pan));
    }
  }
  function crackle(out, sr, r, amt) {
    const lp = new D.Biq('lp', 3500, 0.7, sr);
    for (let i = 0; i < out[0].length; i++) {
      let v = lp.run(r()) * 0.006 * amt;
      if (Math.abs(r()) > 0.99985) v += r() * 0.25 * amt;
      out[0][i] += v; out[1][i] += v * 0.9;
    }
  }

  /* ---------- instruments mélodiques ---------- */
  function sawVoice(out, t0, dur, sr, midi, o) {
    const s = Math.round(t0 * sr), rel = o.rel || 0.08, len = Math.round((dur + rel) * sr);
    const det = o.detune || [0], f0 = mtof(midi);
    const phs = det.map((_, k) => (k * 0.37) % 1);
    const lpL = new D.Biq('lp', o.cut || 2000, o.q || 0.9, sr), lpR = new D.Biq('lp', o.cut || 2000, o.q || 0.9, sr);
    const att = o.att || 0.005;
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      let env = t < att ? t / att : 1;
      if (o.dec) env *= o.sus + (1 - o.sus) * Math.exp(-(t - att) / o.dec);
      if (t > dur) env *= Math.max(0, 1 - (t - dur) / rel);
      if ((i & 31) === 0 && o.fenv) { const c = (o.cut || 2000) * (1 + o.fenv * Math.exp(-t * (o.fdec || 12))); lpL.set(c); lpR.set(c * 1.02); }
      let l = 0, r = 0;
      for (let k = 0; k < det.length; k++) {
        const f = f0 * Math.pow(2, det[k] / 1200), dt = f / sr;
        phs[k] += dt; if (phs[k] >= 1) phs[k] -= 1;
        let v = o.square ? (phs[k] < 0.5 ? 1 : -1) + polyblep(phs[k], dt) - polyblep((phs[k] + 0.5) % 1, dt) : 2 * phs[k] - 1 - polyblep(phs[k], dt);
        const pan = det.length > 1 ? (k / (det.length - 1)) * 2 - 1 : 0;
        l += v * (1 - pan * 0.6); r += v * (1 + pan * 0.6);
      }
      const a = env * o.amp / det.length, p = o.pan || 0;
      add(out, s + i, lpL.run(l) * a * (1 - p), lpR.run(r) * a * (1 + p));
    }
  }
  function sineBass(out, t0, dur, sr, midi, amp) {
    const s = Math.round(t0 * sr), len = Math.round((dur + 0.05) * sr), f = mtof(midi); let ph = 0;
    for (let i = 0; i < len; i++) {
      const t = i / sr; ph += f / sr;
      let env = Math.min(1, t / 0.01) * (t > dur ? Math.max(0, 1 - (t - dur) / 0.05) : 1) * (0.75 + 0.25 * Math.exp(-t * 4));
      const v = Math.tanh((Math.sin(TAU * ph) + 0.25 * Math.sin(2 * TAU * ph)) * 1.3) * amp * env;
      add(out, s + i, v, v);
    }
  }
  function epiano(out, t0, dur, sr, midi, amp, pan) {
    const s = Math.round(t0 * sr), len = Math.round((dur + 0.4) * sr), f = mtof(midi); let pc = 0, pm = 0;
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      pm += f * 14 / sr; pc += f / sr;
      const idx = 1.8 * Math.exp(-t * 6);
      let env = Math.exp(-t * 1.2) * Math.min(1, t / 0.003);
      if (t > dur) env *= Math.max(0, 1 - (t - dur) / 0.4);
      const trem = 1 + 0.12 * Math.sin(TAU * 4.5 * t);
      const v = (Math.sin(TAU * pc + idx * Math.sin(TAU * pm)) + 0.3 * Math.sin(TAU * pc * 2)) * env * amp;
      add(out, s + i, v * trem * (1 - pan), v * (2 - trem) * (1 + pan));
    }
  }
  const VOWELS = { a: [800, 1150, 2900], o: [450, 800, 2830], e: [400, 1700, 2600], ou: [325, 700, 2530], i: [300, 2200, 3000] };
  function voice(out, t0, dur, sr, midi, vowel, amp, r, glide) {
    const s = Math.round(t0 * sr), len = Math.round((dur + 0.06) * sr), fm = VOWELS[vowel] || VOWELS.a;
    const bp = fm.map((f, k) => new D.Biq('bp', f, [6, 8, 10][k], sr)), gains = [1, 0.55, 0.25];
    let ph = 0; const f0 = mtof(midi);
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const vib = 1 + 0.012 * Math.sin(TAU * 5.4 * t) * Math.min(1, t / 0.25);
      const g = glide ? Math.pow(2, glide * Math.max(0, 0.08 - t) / 0.08 / 12) : 1;
      const f = f0 * vib / g;
      ph += f / sr; if (ph >= 1) ph -= 1;
      const src = (2 * ph - 1 - polyblep(ph, f / sr)) * 0.7 + r() * 0.06;
      let v = 0; for (let k = 0; k < 3; k++) v += bp[k].run(src) * gains[k];
      let env = Math.min(1, t / 0.025);
      if (t > dur) env *= Math.max(0, 1 - (t - dur) / 0.06);
      v *= env * amp * 3;
      add(out, s + i, v, v);
    }
  }
  function normalize(chs, target) {
    const p = D.peak(chs); if (p > 0) { const k = target / p; for (const c of chs) for (let i = 0; i < c.length; i++) c[i] *= k; }
    return chs;
  }

  /* ---------- morceau A : Néon Nocturne (124 BPM, La mineur) ---------- */
  function songA(sr) {
    const bpm = 124, b = 60 / bpm, bars = 8, n = Math.round(bars * 4 * b * sr), s16 = b / 4;
    const r = rand(99);
    const dr = stereo(n), bs = stereo(n), ch = stereo(n), me = stereo(n), vx = stereo(n);
    const prog = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]; // Am F C G
    const roots = [33, 29, 36, 31];
    for (let bar = 0; bar < bars; bar++) {
      const T = bar * 4 * b;
      for (let q = 0; q < 4; q++) kick(dr, T + q * b, sr, 0.95);
      for (const q of [1, 3]) { snare(dr, T + q * b, sr, 0.55, r, 1900); clap(dr, T + q * b + 0.005, sr, 0.35, r); }
      for (let e = 0; e < 8; e++) hat(dr, T + e * b / 2, sr, e % 2 ? 0.32 : 0.18, r, e === 7 && bar % 2 === 1, 0.25);
      if (bar % 4 === 3) for (let k = 12; k < 16; k++) hat(dr, T + k * s16, sr, 0.16 + 0.04 * (k - 12), r, false, -0.2);
      // basse : croches décalées style disco
      const root = roots[bar % 4];
      const pat = [[0, 0, 2], [2, 12, 1], [4, 0, 1], [6, 0, 2], [8, 0, 2], [10, 12, 1], [12, 0, 1], [14, 7, 2]];
      for (const [st, oc, len] of pat) sawVoice(bs, T + st * s16, len * s16 * 0.85, sr, root + oc, { amp: 0.5, cut: 380, fenv: 3, fdec: 18, q: 1.4, detune: [0, -7], rel: 0.02 });
      // accords : stabs supersaw
      const chord = prog[bar % 4];
      for (const st of [0, 3, 6, 10, 12]) for (const m of chord) sawVoice(ch, T + st * s16, s16 * 1.6, sr, m + 12, { amp: 0.11, cut: 1800, fenv: 1.5, fdec: 10, detune: [-14, -5, 5, 14], att: 0.004, dec: 0.18, sus: 0.35, rel: 0.12 });
    }
    // mélodie : pluck pentatonique
    const mel = [[0, 76, 2], [2, 74, 1], [3, 72, 1], [4, 69, 2], [6, 72, 2], [8, 74, 3], [11, 72, 1], [12, 69, 4],
      [16, 72, 2], [18, 74, 1], [19, 76, 1], [20, 79, 2], [22, 76, 2], [24, 74, 3], [27, 72, 1], [28, 74, 4]];
    for (let rep = 0; rep < bars / 2; rep++) for (const [st, m, len] of mel) {
      if (rep === 1 && st >= 24) continue;
      sawVoice(me, rep * 8 * b + st * s16, len * s16 * 0.7, sr, m, { amp: 0.32, square: true, cut: 2600, fenv: 2.5, fdec: 14, att: 0.002, dec: 0.12, sus: 0.25, rel: 0.1, pan: -0.25 });
    }
    // voix : chops formantiques au centre
    const vox = [[0, 69, 'a', 3], [4, 72, 'o', 2], [6, 69, 'a', 2], [10, 67, 'e', 2], [12, 64, 'ou', 4]];
    for (let bar = 0; bar < bars; bar += 2) {
      const T = bar * 4 * b, tr = [0, -4, -9, -2][(bar / 2) % 4];
      for (const [st, m, v, len] of vox) voice(vx, T + st * s16 + b * 2, len * s16 * 0.9, sr, m + tr + (tr < -5 ? 12 : 0), v, 0.25, r, st === 0 ? 2 : 0);
    }
    normalize(dr, 0.9); normalize(bs, 0.7); normalize(ch, 0.5); normalize(me, 0.45); normalize(vx, 0.6);
    return { nom: 'Néon Nocturne', bpm, key: { tonic: 9, mode: 'min' }, stems: [
      { nom: 'Batterie', chs: dr, couleur: 0 }, { nom: 'Basse', chs: bs, couleur: 1 }, { nom: 'Accords', chs: ch, couleur: 2 },
      { nom: 'Mélodie', chs: me, couleur: 3 }, { nom: 'Voix (chops)', chs: vx, couleur: 4 }] };
  }

  /* ---------- morceau B : Brume Lo-fi (88 BPM, Ré mineur) ---------- */
  function songB(sr) {
    const bpm = 88, b = 60 / bpm, bars = 8, n = Math.round(bars * 4 * b * sr), s16 = b / 4, sw = s16 * 0.18;
    const r = rand(4242);
    const dr = stereo(n), bs = stereo(n), pi = stereo(n), vx = stereo(n);
    const prog = [[50, 53, 57, 60], [46, 50, 53, 57], [43, 46, 50, 53], [45, 49, 52, 55]]; // Dm7 Bbmaj7 Gm7 A7
    const roots = [38, 34, 31, 33];
    for (let bar = 0; bar < bars; bar++) {
      const T = bar * 4 * b;
      for (const st of [0, 7, 10]) kick(dr, T + st * s16 + (st % 2 ? sw : 0), sr, st ? 0.75 : 0.95, 52);
      for (const q of [1, 3]) snare(dr, T + q * b + 0.012, sr, 0.6, r, 1500, 0.1);
      for (let e = 0; e < 8; e++) hat(dr, T + e * b / 2 + (e % 2 ? sw * 2 : 0), sr, e % 2 ? 0.14 : 0.24, r, false, -0.15);
      const root = roots[bar % 4];
      sineBass(bs, T, b * 1.5, sr, root, 0.6); sineBass(bs, T + b * 1.75, b * 0.5, sr, root, 0.5); sineBass(bs, T + b * 2.5, b * 1.4, sr, root + (bar % 4 === 3 ? 4 : 7), 0.55);
      const chord = prog[bar % 4];
      chord.forEach((m, k) => epiano(pi, T + k * 0.012, b * 3.6, sr, m + 12, 0.16, 0.15));
      if (bar % 2) chord.slice(1).forEach((m, k) => epiano(pi, T + 3.5 * b + k * 0.01, b * 0.45, sr, m + 12, 0.1, -0.1));
    }
    crackle(pi, sr, r, 1);
    const hum = [[0, 69, 'ou', 6], [6, 67, 'ou', 2], [8, 65, 'o', 6], [14, 62, 'ou', 2], [16, 65, 'a', 4], [20, 64, 'o', 4], [24, 61, 'ou', 8]];
    for (let rep = 0; rep < 2; rep++) for (const [st, m, v, len] of hum) voice(vx, rep * 16 * b + st * b / 2, len * b / 2 * 0.95, sr, m, v, 0.22, r);
    normalize(dr, 0.85); normalize(bs, 0.75); normalize(pi, 0.55); normalize(vx, 0.55);
    return { nom: 'Brume Lo-fi', bpm, key: { tonic: 2, mode: 'min' }, stems: [
      { nom: 'Batterie', chs: dr, couleur: 5 }, { nom: 'Basse', chs: bs, couleur: 6 }, { nom: 'Piano', chs: pi, couleur: 7 }, { nom: 'Voix (fredonnée)', chs: vx, couleur: 8 }] };
  }

  function mixdown(song) {
    const n = song.stems[0].chs[0].length, m = stereo(n);
    const g = { 'Batterie': 0.8, 'Basse': 0.7, 'Accords': 0.55, 'Mélodie': 0.5, 'Voix (chops)': 0.7, 'Piano': 0.7, 'Voix (fredonnée)': 0.75 };
    for (const s of song.stems) { const k = g[s.nom] || 0.6; for (let c = 0; c < 2; c++) for (let i = 0; i < n; i++) m[c][i] += s.chs[c][i] * k; }
    return normalize(m, 0.89);
  }

  D.demo = function (which, sr) {
    const song = which === 'B' ? songB(sr) : songA(sr);
    song.mix = mixdown(song);
    return song;
  };
})(typeof self !== 'undefined' ? self : window);
