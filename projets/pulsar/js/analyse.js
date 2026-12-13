/* Pulsar — analyse du son et fabrication automatique des niveaux.
   Module pur (pas de DOM) : tourne dans un Worker ou sur la page.

   1. on passe le son en mono ~22 kHz, on découpe en trames (1024 points, pas de 128) ;
   2. FFT écrite à la main → « flux spectral » (ce qui augmente d'une trame à l'autre) dans 3 bandes :
      grave (30-150 Hz), médium (150-2000 Hz), aigu (2-8 kHz) ;
   3. tempo par autocorrélation + peigne, puis phase (où tombe le 1er temps) ;
   4. grille (noires / croches / doubles selon la difficulté), force de chaque case de la grille,
      intensité de chaque mesure (volume + activité) → on choisit les notes mesure par mesure ;
   5. notes longues sur les sons tenus, pistes selon la hauteur et la bande, accords sur les gros coups,
      avec des règles pour que tout reste jouable. */

export const VERSION_ALGO = 8;
export const DIFFS = ["facile", "normal", "difficile", "expert"];

// réglages par difficulté
const PARAMS = {
  //           notes/s visées   écart mini  part d'accords  écart accords  note longue mini (temps)  même piste mini (s)
  facile:    { nps: 1.7,  ecart: 0.34, accords: 0,    ecartAcc: 9,    longMin: 2,   jack: 0.5 },
  normal:    { nps: 3.0,  ecart: 0.18, accords: 0.06, ecartAcc: 0.34, longMin: 2,   jack: 0.34 },
  difficile: { nps: 4.7,  ecart: 0.12, accords: 0.12, ecartAcc: 0.22, longMin: 1.5, jack: 0.24 },
  expert:    { nps: 6.9,  ecart: 0.085, accords: 0.18, ecartAcc: 0.16, longMin: 1,  jack: 0.19 },
};

const N = 1024, HOP = 128;
// une trame i est datée au milieu de sa fenêtre plus cette fraction (réglée avec un test à clics)
export let FRACTION_TRAME = 0.5;
export function reglerFraction(f) { FRACTION_TRAME = f; }

// ---------------------------------------------------------------- FFT (radix 2, en place)
function tablesFFT(n) {
  const rev = new Uint32Array(n), bits = Math.log2(n);
  for (let i = 0; i < n; i++) { let r = 0; for (let b = 0; b < bits; b++) r |= ((i >> b) & 1) << (bits - 1 - b); rev[i] = r; }
  const cos = new Float64Array(n / 2), sin = new Float64Array(n / 2);
  for (let k = 0; k < n / 2; k++) { cos[k] = Math.cos(2 * Math.PI * k / n); sin[k] = Math.sin(2 * Math.PI * k / n); }
  return { rev, cos, sin };
}
function fft(re, im, T) {
  const n = re.length;
  for (let i = 0; i < n; i++) {
    const j = T.rev[i];
    if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
  }
  for (let size = 2; size <= n; size <<= 1) {
    const half = size >> 1, step = n / size;
    for (let i = 0; i < n; i += size) {
      for (let j = 0, k = 0; j < half; j++, k += step) {
        const a = i + j, b = a + half, c = T.cos[k], s = T.sin[k];
        const tr = re[b] * c + im[b] * s, ti = im[b] * c - re[b] * s;
        re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
      }
    }
  }
}

// ---------------------------------------------------------------- petits outils
function centile(arr, p) {
  const pas = Math.max(1, Math.floor(arr.length / 4000)), t = [];
  for (let i = 0; i < arr.length; i += pas) t.push(arr[i]);
  t.sort((a, b) => a - b);
  return t.length ? t[Math.min(t.length - 1, Math.floor(p * t.length))] : 0;
}
function moyenneGlissante(a, r) {               // moyenne sur ±r trames
  const n = a.length, out = new Float32Array(n), cum = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) cum[i + 1] = cum[i] + a[i];
  for (let i = 0; i < n; i++) { const g = Math.max(0, i - r), d = Math.min(n, i + r + 1); out[i] = (cum[d] - cum[g]) / (d - g); }
  return out;
}
function interp(a, x) {
  if (x < 0 || x >= a.length - 1) return 0;
  const i = Math.floor(x), f = x - i; return a[i] * (1 - f) + a[i + 1] * f;
}
// graine → nombres pseudo-aléatoires reproductibles (mêmes niveaux à chaque fois)
function hasard(graine) {
  let s = graine >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

// ---------------------------------------------------------------- 1. analyse du son
export function analyser(mono, sr, opts = {}) {
  const avance = opts.progres || (() => {});
  // normalisation + passage à ~22 kHz (moyenne de k échantillons = petit filtre passe-bas)
  let crete = 0;
  for (let i = 0; i < mono.length; i++) { const v = Math.abs(mono[i]); if (v > crete) crete = v; }
  const g = crete > 0 ? 1 / crete : 1;
  const k = Math.max(1, Math.round(sr / 22050)), sr2 = sr / k, n2 = Math.floor(mono.length / k);
  const x = new Float32Array(Math.max(n2, N));
  for (let i = 0; i < n2; i++) { let s = 0; for (let j = 0; j < k; j++) s += mono[i * k + j]; x[i] = s * g / k; }
  const duree = mono.length / sr;
  const nF = Math.max(1, Math.floor((x.length - N) / HOP) + 1);
  const fps = sr2 / HOP;

  const fen = new Float32Array(N);
  for (let i = 0; i < N; i++) fen[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N);
  const T = tablesFFT(N);
  const bin = f => Math.max(1, Math.min(N / 2, Math.round(f * N / sr2)));
  const b0 = bin(30), b1 = bin(150), b2 = bin(2000), b3 = bin(8000), bC = bin(4000);
  const H = N / 2 + 1;
  const fluxG = new Float32Array(nF), fluxM = new Float32Array(nF), fluxA = new Float32Array(nF);
  const enG = new Float32Array(nF), enM = new Float32Array(nF), enA = new Float32Array(nF);
  const hauteur = new Float32Array(nF);
  const log2f = new Float32Array(H);
  for (let b = 1; b < H; b++) log2f[b] = Math.log2(b * sr2 / N);
  let prec = new Float32Array(H), cour = new Float32Array(H);
  const re = new Float64Array(N), im = new Float64Array(N);
  const mag1 = new Float32Array(H), mag2 = new Float32Array(H);
  const norme = 2 / N;

  const traiter = (i, mag) => {
    let fg = 0, fm = 0, fa = 0, eg = 0, em = 0, ea = 0, sc = 0, sw = 0;
    for (let b = b0; b <= b3; b++) {
      const m = mag[b], l = Math.log(1 + 1000 * m);
      cour[b] = l;
      const d = l - prec[b], p = m * m;
      if (b < b1) { if (d > 0) fg += d; eg += p; }
      else if (b < b2) { if (d > 0) fm += d; em += p; }
      else { if (d > 0) fa += d; ea += p; }
      if (b <= bC) { sc += m * log2f[b]; sw += m; }
    }
    fluxG[i] = fg / (b1 - b0); fluxM[i] = fm / (b2 - b1); fluxA[i] = fa / (b3 - b2 + 1);
    enG[i] = eg; enM[i] = em; enA[i] = ea;
    hauteur[i] = sw > 1e-6 ? sc / sw : 0;
    const t = prec; prec = cour; cour = t;
  };
  // deux trames à la fois dans une seule FFT complexe (partie réelle / imaginaire)
  for (let i = 0; i < nF; i += 2) {
    const o1 = i * HOP, o2 = (i + 1) * HOP, deux = i + 1 < nF;
    for (let j = 0; j < N; j++) { re[j] = x[o1 + j] * fen[j]; im[j] = deux ? x[o2 + j] * fen[j] : 0; }
    fft(re, im, T);
    for (let b = 0; b < H; b++) {
      const zr = re[b], zi = im[b], wr = re[(N - b) % N], wi = im[(N - b) % N];
      mag1[b] = Math.hypot((zr + wr) / 2, (zi - wi) / 2) * norme;
      mag2[b] = Math.hypot((zi + wi) / 2, (zr - wr) / 2) * norme;
    }
    traiter(i, mag1);
    if (deux) traiter(i + 1, mag2);
    if ((i & 1023) === 0) avance(0.75 * i / nF);
  }

  // normalisation des bandes (pour qu'elles se comparent)
  const normer = a => { const c = centile(a, 0.95) || 1; for (let i = 0; i < a.length; i++) a[i] /= c; };
  normer(fluxG); normer(fluxM); normer(fluxA);
  const r = Math.round(0.2 * fps);
  const passeHaut = a => { const m = moyenneGlissante(a, r), o = new Float32Array(a.length); for (let i = 0; i < a.length; i++) o[i] = Math.max(0, a[i] - m[i]); return o; };
  const hpG = passeHaut(fluxG), hpM = passeHaut(fluxM), hpA = passeHaut(fluxA);
  const env = new Float32Array(nF), envB = new Float32Array(nF);
  for (let i = 0; i < nF; i++) { env[i] = hpG[i] + 0.8 * hpM[i] + 0.6 * hpA[i]; envB[i] = 1.5 * hpG[i] + hpM[i] + 0.4 * hpA[i]; }
  const cE = centile(env, 0.98) || 1, cB = centile(envB, 0.99) || 1;
  for (let i = 0; i < nF; i++) { env[i] = Math.min(1.5, env[i] / cE); envB[i] = Math.min(1.2, envB[i] / cB); }
  avance(0.8);

  const OFF = (N * FRACTION_TRAME) / sr2;        // décalage temps ↔ trame
  const trameDe = t => (t - OFF) * fps;

  // ---- tempo
  let bpm = opts.bpm > 0 ? opts.bpm : 0, bpmDetecte = 0;
  {
    const lmin = Math.floor(60 * fps / 215), lmax = Math.ceil(60 * fps / 55) * 2 + 2;
    const acf = new Float32Array(lmax + 1);
    for (let l = lmin; l <= lmax; l++) { let s = 0; for (let i = 0; i + l < nF; i++) s += env[i] * env[i + l]; acf[l] = s / (nF - l); }
    let best = -1, bl = 0;
    const sc = new Float32Array(lmax + 1);
    for (let l = lmin; l <= Math.ceil(60 * fps / 55); l++) {
      const b = 60 * fps / l, w = Math.exp(-0.5 * Math.pow(Math.log2(b / 125) / 0.85, 2));
      sc[l] = w * (acf[l] + 0.5 * (acf[2 * l] || 0) + 0.25 * interp(acf, l / 2));
      if (sc[l] > best) { best = sc[l]; bl = l; }
    }
    // plusieurs candidats (pics de l'autocorrélation) + leurs variantes ×2, ×3/2, ×2/3…
    const pics = [];
    for (let l = lmin + 1; l < Math.ceil(60 * fps / 55); l++) if (sc[l] > sc[l - 1] && sc[l] >= sc[l + 1] && sc[l] > best * 0.3) {
      const a = sc[l - 1], b = sc[l], c = sc[l + 1], den = a - 2 * b + c;
      pics.push({ b: 60 * fps / (den < 0 ? l + 0.5 * (a - c) / den : l), s: sc[l] });
    }
    pics.sort((a, b) => b.s - a.s);
    const cands = [];
    for (const pk of pics.slice(0, 4)) for (const f of [1, 2, 0.5, 1.5, 2 / 3, 4 / 3, 0.75]) {
      let b = pk.b * f;
      if (b < 70 || b > 200) continue;
      if (!cands.some(c => Math.abs(c / b - 1) < 0.01)) cands.push(b);
    }
    // attaques nettes : on garde les pics de l'enveloppe
    const attaques = [];
    for (let i = 1; i < nF - 1; i++) if (env[i] > 0.3 && env[i] >= env[i - 1] && env[i] > env[i + 1]) {
      const t = i / fps + OFF;
      if (attaques.length && t - attaques[attaques.length - 1][0] < 0.05) { if (env[i] > attaques[attaques.length - 1][1]) attaques[attaques.length - 1] = [t, env[i]]; }
      else attaques.push([t, env[i]]);
    }
    const tot = attaques.reduce((s, a) => s + a[1], 0) || 1;
    // part des attaques qui tombent sur la grille des doubles croches (moins ce qu'on attraperait par hasard)
    const ajustement = b => {
      const g = 60 / b / 4, tolg = 0.018, h16 = Math.min(0.95, 2 * tolg / g), h8 = Math.min(0.95, tolg / g);
      let b16 = -1, b8 = -1;
      for (let phi = 0; phi < 2 * g; phi += 0.002) {
        let s16 = 0, s8 = 0;
        for (const [t, w] of attaques) {
          const k = (t - phi) / g, r = Math.round(k), d = Math.abs(k - r) * g;
          if (d < tolg) { s16 += w; if ((r & 1) === 0) s8 += w; }
        }
        if (s16 > b16) b16 = s16;
        if (s8 > b8) b8 = s8;
      }
      return 0.55 * (b16 / tot - h16) / (1 - h16) + 0.45 * (b8 / tot - h8) / (1 - h8);
    };
    let meilleur = -9;
    for (const c0 of cands) {
      let bb = c0, bs = -9;
      for (let f = 0.988; f <= 1.0121; f += 0.001) { const s = ajustement(c0 * f); if (s > bs) { bs = s; bb = c0 * f; } }
      const w = Math.exp(-0.5 * Math.pow(Math.log2(bb / 130) / 1.1, 2));
      const s = bs * (0.75 + 0.25 * w);
      if (s > meilleur) { meilleur = s; bpmDetecte = bb; }
    }
    if (!bpmDetecte) bpmDetecte = 60 * fps / bl;
    while (bpmDetecte < 70) bpmDetecte *= 2;
    while (bpmDetecte > 200) bpmDetecte /= 2;
  }
  const scorePeigne = (b, pas) => {             // meilleure somme sur la grille des temps, pour un tempo b
    const Pf = 60 * fps / b; let best = -1, bphi = 0;
    for (let phi = 0; phi < Pf; phi += pas) {
      let s = 0, n = 0;
      for (let f = phi; f < nF - 1; f += Pf) { s += interp(envB, f); n++; }
      s /= Math.max(1, n);
      if (s > best) { best = s; bphi = phi; }
    }
    return { s: best, phi: bphi };
  };
  if (!bpm) {
    let meilleur = { s: -1 }, bb = bpmDetecte;
    for (let b = bpmDetecte * 0.99; b <= bpmDetecte * 1.01; b += 0.02) {
      const r = scorePeigne(b, 1);
      if (r.s > meilleur.s) { meilleur = r; bb = b; }
    }
    for (let b = bb - 0.06; b <= bb + 0.06; b += 0.01) {
      const r = scorePeigne(b, 0.5);
      if (r.s > meilleur.s) { meilleur = r; bb = b; }
    }
    bpm = Math.abs(bb - Math.round(bb)) < 0.2 ? Math.round(bb) : Math.round(bb * 100) / 100;
  }
  avance(0.88);
  const P = 60 / bpm;
  const ph = scorePeigne(bpm, 0.1);
  let t0 = ph.phi / fps + OFF;
  t0 = ((t0 % P) + P) % P;

  // ---- temps fort de la mesure (où tombe le « 1 »)
  const nbTemps = Math.floor((duree - t0) / P) + 1;
  const sommes = [0, 0, 0, 0];
  for (let b = 0; b < nbTemps; b++) sommes[b % 4] += interp(hpG, trameDe(t0 + b * P)) * 1.5 + interp(envB, trameDe(t0 + b * P));
  const phaseMesure = sommes.indexOf(Math.max(...sommes));
  const mesure0 = t0 + phaseMesure * P - (phaseMesure > 0 ? 4 * P : 0); // début de la 1re mesure (peut être < 0)

  // ---- intensité par mesure (volume + activité)
  const D = 4 * P, nbMes = Math.ceil((duree - mesure0) / D);
  const db = new Float32Array(nF);
  for (let i = 0; i < nF; i++) db[i] = 10 * Math.log10(enG[i] + enM[i] + enA[i] + 1e-9);
  const volMes = [], actMes = [];
  for (let m = 0; m < nbMes; m++) {
    const a = Math.max(0, Math.floor(trameDe(mesure0 + m * D))), b = Math.min(nF, Math.floor(trameDe(mesure0 + (m + 1) * D)));
    let sv = 0, sa = 0, n = 0;
    for (let i = a; i < b; i++) { sv += Math.pow(10, db[i] / 10); sa += env[i]; n++; }
    volMes.push(n ? 10 * Math.log10(sv / n + 1e-9) : -90); actMes.push(n ? sa / n : 0);
  }
  const vals = volMes.filter(v => v > -60);
  const vHi = vals.length ? Math.max(...vals) : 0;
  const aHi = centile(actMes, 0.9) || 1;
  const intensite = volMes.map((v, m) => {
    const lv = Math.max(0, Math.min(1, 1 + (v - vHi) / 30));        // 0 à −30 dB sous la mesure la plus forte
    const la = Math.max(0, Math.min(1, actMes[m] / aHi));
    return Math.round(Math.max(0, Math.min(1, 0.55 * lv * lv + 0.45 * la)) * 1000) / 1000;
  });
  // ---- pulsations des basses (pour faire battre le fond)
  const pulses = [];
  for (let b = 0; b < nbTemps * 2; b++) {
    const t = t0 + b * P / 2, f = trameDe(t);
    let m = 0; for (let d = -3; d <= 3; d++) m = Math.max(m, interp(hpG, f + d));
    if (m > 0.25) pulses.push([Math.round(t * 1000), Math.round(Math.min(1, m) * 100) / 100]);
  }
  avance(0.92);
  return {
    duree, bpm, bpmDetecte: Math.round(bpmDetecte * 100) / 100, t0, phaseMesure, mesure0, intensite, pulses,
    // données lourdes (pas sauvegardées) pour fabriquer les niveaux
    _f: { fps, OFF, nF, env, envB, hpG, hpM, hpA, enG, enM, enA, hauteur },
  };
}

// ---------------------------------------------------------------- 2. fabrication d'un niveau
export function fabriquer(A, diff, L = 4, graine = 1) {
  const p = PARAMS[diff], F = A._f, P = 60 / A.bpm, D = 4 * P;
  const alea = hasard(graine * 7919 + L * 131 + DIFFS.indexOf(diff) * 17);
  const trameDe = t => (t - F.OFF) * F.fps;
  const crete = (a, t, tol) => {
    const f0 = Math.floor(trameDe(t - tol)), f1 = Math.ceil(trameDe(t + tol)); let m = 0;
    for (let f = Math.max(0, f0); f <= Math.min(F.nF - 1, f1); f++) if (a[f] > m) m = a[f];
    return m;
  };
  // subdivision : la plus fine qui respecte l'écart mini
  let sub = 1;
  for (const s of [2, 4]) if (P / s >= p.ecart * 0.98) sub = s;
  const pasG = P / sub, tol = Math.min(0.035, pasG / 3);
  const fin = A.duree - 0.15;
  // cases de la grille
  const cases = [];
  const j0 = Math.ceil((0 - A.mesure0) / pasG - 1e-6);
  for (let j = j0; ; j++) {
    const t = A.mesure0 + j * pasG;
    if (t > fin) break;
    const posTemps = ((j % sub) + sub) % sub, temps = Math.floor(j / sub), dansMesure = ((temps % 4) + 4) % 4;
    const metr = posTemps === 0 ? (dansMesure === 0 ? 1.25 : dansMesure === 2 ? 1.08 : 1) : posTemps === sub / 2 ? 0.82 : 0.62;
    const s = crete(F.env, t, tol);
    const gb = crete(F.hpG, t, tol), mb = crete(F.hpM, t, tol), ab = crete(F.hpA, t, tol);
    const m = Math.floor((t - A.mesure0) / D);
    const it = A.intensite[Math.max(0, Math.min(A.intensite.length - 1, m))];
    cases.push({ t, j, s, gb, mb, ab, metr, m, it, posTemps, score: Math.pow(s, 0.8) * metr });
  }
  // choix des notes mesure par mesure
  const choisies = [];
  const parMes = new Map();
  cases.forEach(c => { if (!parMes.has(c.m)) parMes.set(c.m, []); parMes.get(c.m).push(c); });
  for (const [m, liste] of parMes) {
    const it = liste[0].it;
    if (it < 0.05) continue;                                          // passage presque silencieux : pause
    const q = 0.17 + 0.83 * Math.pow(it, 1.4);
    let quota = Math.round(p.nps * D * q + (alea() - 0.5) * 0.6);
    quota = Math.min(quota, Math.ceil(liste.length * 0.92));
    const tri = liste.filter(c => c.s > 0.1).sort((a, b) => b.score - a.score);
    if (!tri.length) continue;
    if (quota <= 0 && tri[0].s > 0.45) quota = 1;                     // au moins le gros coup de la mesure
    if (quota <= 0) continue;
    const plancher = tri[0].score * (diff === "expert" ? 0.15 : 0.22);
    for (const c of tri) { if (quota <= 0 || c.score < plancher) break; choisies.push(c); quota--; }
  }
  choisies.sort((a, b) => a.t - b.t);
  // écart mini en secondes (en plus de la grille)
  const notes = [];
  for (const c of choisies) if (!notes.length || c.t - notes[notes.length - 1].t >= p.ecart * 0.98) notes.push(c);

  // hauteur de chaque note : centre de gravité du spectre + bande dominante
  for (const c of notes) {
    const f = trameDe(c.t);
    let h = 0, n = 0;
    for (let d = 1; d <= 6; d++) { const v = interp(F.hauteur, f + d); if (v > 0) { h += v; n++; } }
    h = n ? h / n : 9;
    const tot = c.gb + c.mb + c.ab + 1e-6;
    c.h = h + 1.6 * (c.ab - c.gb) / tot;
  }
  const triH = notes.map(c => c.h).sort((a, b) => a - b);
  const rang = h => { let lo = 0, hi = triH.length; while (lo < hi) { const mid = (lo + hi) >> 1; if (triH[mid] < h) lo = mid + 1; else hi = mid; } return triH.length > 1 ? lo / (triH.length - 1) : 0.5; };

  // notes longues : son qui reste fort sans nouvelle attaque
  const amp = (t) => { const f = trameDe(t); return Math.sqrt(interp(F.enG, f) + interp(F.enM, f) + interp(F.enA, f)); };
  for (let i = 0; i < notes.length; i++) {
    const c = notes[i], suiv = i + 1 < notes.length ? notes[i + 1].t : Math.min(A.duree, c.t + 4 * D);
    const espace = suiv - c.t;
    c.d = 0;
    if (espace < p.longMin * P - 1e-3) continue;
    let a0 = 0; for (let t = c.t; t <= c.t + 0.08; t += 0.01) a0 = Math.max(a0, amp(t));
    if (a0 <= 1e-6) continue;
    const marge = diff === "facile" || diff === "normal" ? P : P / 2;
    let dmax = Math.min(espace - marge, 8 * P);
    if (dmax < P * 0.99) continue;
    // on suit le son tant qu'il tient
    let tenu = 0, ok = true, attaques = 0;
    for (let t = c.t + 0.12; t < c.t + dmax; t += 0.02) {
      const r = amp(t) / a0;
      if (r < 0.38) break;
      if (crete(F.env, t, 0.01) > 0.85) attaques++;
      if (attaques > 2) break;
      tenu = t - c.t;
    }
    if (!ok) continue;
    const q = Math.floor((tenu + 0.06) / (P / 2)) * (P / 2);
    if (q >= P * 0.99) c.d = Math.min(q, dmax);
  }

  // pistes
  const gauche = l => l < Math.floor(L / 2), droite = l => l >= Math.ceil(L / 2);
  const finTenue = new Array(L).fill(-1);
  const res = [];
  let prec = null, sens = 1;
  // seuil des accords : les notes les plus fortes
  const forces = notes.map(c => c.s * c.metr).sort((a, b) => b - a);
  const seuilAcc = p.accords > 0 ? forces[Math.max(0, Math.floor(forces.length * p.accords) - 1)] || 99 : 99;
  for (let i = 0; i < notes.length; i++) {
    const c = notes[i];
    const q = rang(c.h);
    let voulu = Math.min(L - 1, Math.floor(q * L));
    const ecart = prec ? c.t - prec.t : 9;
    if (prec) {
      const dh = q - prec.q;
      if (ecart < 0.3) {
        if (Math.abs(dh) < 0.07) voulu = prec.l + sens;
        else voulu = prec.l + Math.sign(dh) * (Math.abs(dh) > 0.3 && L > 4 ? 2 : 1);
      } else if (Math.abs(dh) < 0.04) voulu = prec.l;
      if (voulu < 0 || voulu >= L) { sens = -sens; voulu = prec.l + sens; }
      voulu = Math.max(0, Math.min(L - 1, voulu));
      if (voulu !== prec.l) sens = voulu > prec.l ? 1 : -1;
    }
    const valide = l => {
      if (finTenue[l] > c.t - 0.06) return false;
      if (prec) {
        if (l === prec.l && ecart < p.jack) return false;
        if (prec.l2 != null && l === prec.l2 && ecart < p.jack) return false;
        if (ecart < 0.2 && Math.abs(l - prec.l) > 2) return false;
      }
      // une note tenue occupe sa main pour les petites difficultés
      if (diff === "facile" || diff === "normal") { for (let k = 0; k < L; k++) if (finTenue[k] > c.t - 0.06) return false; }
      else for (let k = 0; k < L; k++) if (finTenue[k] > c.t - 0.06 && ((gauche(k) && gauche(l)) || (droite(k) && droite(l)) || (!gauche(k) && !droite(k)))) return false;
      return true;
    };
    const ordre = [...Array(L).keys()].sort((a, b) => Math.abs(a - voulu) - Math.abs(b - voulu) || Math.abs(a - Math.floor(q * L)) - Math.abs(b - Math.floor(q * L)));
    const l = ordre.find(valide);
    if (l == null) continue;
    const n = { t: c.t, l, d: c.d };
    res.push(n);
    if (c.d > 0) finTenue[l] = c.t + c.d;
    let l2 = null;
    // accord : une 2e note sur l'autre main
    const suivT = i + 1 < notes.length ? notes[i + 1].t : 99;
    if (c.s * c.metr >= seuilAcc && ecart >= p.ecartAcc && suivT - c.t >= p.ecartAcc && c.gb > 0.3 && (c.mb > 0.3 || c.ab > 0.3)
        && (diff !== "normal" || c.posTemps === 0)) {
      const candidats = [];
      for (let k = 0; k < L; k++) {
        const autre = gauche(l) ? droite(k) : droite(l) ? gauche(k) : k !== l;
        if (autre && k !== l) candidats.push(k);
      }
      candidats.sort((a, b) => Math.abs(Math.abs(a - l) - L / 2) - Math.abs(Math.abs(b - l) - L / 2) || (alea() - 0.5));
      const k2 = candidats.find(k => finTenue[k] <= c.t - 0.06 && !(prec && (k === prec.l || k === prec.l2) && ecart < p.jack));
      if (k2 != null) {
        const d2 = (diff === "difficile" || diff === "expert") && c.d > 0 ? c.d : 0;
        if (c.d > 0 && !d2) { /* une main tient, l'autre tape : la note tenue bloque déjà sa main */ }
        res.push({ t: c.t, l: k2, d: d2 });
        if (d2 > 0) finTenue[k2] = c.t + d2;
        l2 = k2;
      }
    }
    prec = { t: c.t, l, l2, q };
  }
  res.sort((a, b) => a.t - b.t || a.l - b.l);
  return { sub, notes: res };
}

// tous les niveaux d'un morceau, sous forme compacte : [t ms, piste, durée ms]
export function fabriquerTout(A, graine = 1) {
  const niveaux = {};
  for (const d of DIFFS) niveaux[d + "4"] = compacter(fabriquer(A, d, 4, graine).notes);
  niveaux.expert5 = compacter(fabriquer(A, "expert", 5, graine).notes);
  niveaux.expert6 = compacter(fabriquer(A, "expert", 6, graine).notes);
  return niveaux;
}
function compacter(notes) {
  const o = [];
  for (const n of notes) o.push(Math.round(n.t * 1000), n.l, Math.round(n.d * 1000));
  return o;
}
export function decompacter(a) {
  const o = [];
  for (let i = 0; i < a.length; i += 3) o.push({ t: a[i] / 1000, l: a[i + 1], d: a[i + 2] / 1000 });
  return o;
}
// résumé sauvegardable de l'analyse (sans les grosses données)
export function resume(A) {
  return { duree: A.duree, bpm: A.bpm, bpmDetecte: A.bpmDetecte, t0: A.t0, phaseMesure: A.phaseMesure, mesure0: A.mesure0, intensite: A.intensite, pulses: A.pulses };
}
