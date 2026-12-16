// Orchestre — moteur audio : tous les instruments synthétisés en Web Audio (aucun échantillon).
// Le même moteur sert au jeu en direct (AudioContext) et au rendu hors ligne (OfflineAudioContext).
import { mtof, clamp } from "./util.js";

// ------------------------------------------------------------ tampons partagés par contexte (bruits, réverb, formes d'onde)
const caches = new WeakMap();
function cache(ctx) {
  let c = caches.get(ctx);
  if (!c) { c = {}; caches.set(ctx, c); }
  return c;
}
function hasard(graine) {
  let s = graine >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
function bruitBlanc(ctx) {
  const c = cache(ctx);
  if (!c.blanc) {
    const n = Math.floor(ctx.sampleRate * 2), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0), r = hasard(77);
    for (let i = 0; i < n; i++) d[i] = r() * 2 - 1;
    c.blanc = b;
  }
  return c.blanc;
}
// bruit « métallique » pour les cymbales : ondes carrées inharmoniques + bruit, comme les boîtes à rythmes analogiques
function bruitMetal(ctx) {
  const c = cache(ctx);
  if (!c.metal) {
    const sr = ctx.sampleRate, n = Math.floor(sr * 2), b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0), r = hasard(1234);
    const f = [205.3, 304.4, 369.6, 522.7, 540, 800].map(x => x * 1.7), ph = f.map(() => 0);
    for (let i = 0; i < n; i++) {
      let s = 0;
      for (let k = 0; k < f.length; k++) { ph[k] += f[k] / sr; if (ph[k] >= 1) ph[k] -= 1; s += ph[k] < 0.5 ? 1 : -1; }
      d[i] = s / f.length * 0.7 + (r() * 2 - 1) * 0.45;
    }
    c.metal = b;
  }
  return c.metal;
}
// réponse impulsionnelle générée : premières réflexions + queue diffuse qui s'assombrit
function impulsion(ctx, duree, pente) {
  const sr = ctx.sampleRate, n = Math.floor(sr * duree), b = ctx.createBuffer(2, n, sr);
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch), r = hasard(99 + ch * 31);
    let lp = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr, x = r() * 2 - 1;
      const coef = 0.85 * Math.exp(-t * 1.6) + 0.08;              // le son s'assombrit en s'éteignant
      lp += coef * (x - lp);
      const montee = Math.min(1, t / 0.012);
      d[i] = lp * montee * Math.pow(1 - i / n, pente) * 0.55;
    }
    // quelques réflexions précoces
    for (let k = 0; k < 9; k++) {
      const i = Math.floor(sr * (0.007 + r() * 0.06));
      if (i < n) d[i] += (r() < 0.5 ? -1 : 1) * (0.5 - k * 0.04);
    }
  }
  return b;
}
function vague(ctx, nom, harm) {
  const c = cache(ctx);
  c.vagues = c.vagues || {};
  if (!c.vagues[nom]) {
    const re = new Float32Array(harm.length + 1), im = new Float32Array(harm.length + 1);
    harm.forEach((a, i) => { im[i + 1] = a; });
    c.vagues[nom] = ctx.createPeriodicWave(re, im);
  }
  return c.vagues[nom];
}
function courbeDisto(k) {
  const n = 2048, c = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = Math.tanh(k * x) / Math.tanh(k); }
  return c;
}

// ------------------------------------------------------------ petits outils de voix
function relacher(p, t, tau) {
  if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(t); else { const v = p.value; p.cancelScheduledValues(t); p.setValueAtTime(v, t); }
  p.setTargetAtTime(0, t, tau);
}
function osc(ctx, type, f, t, detune) {
  const o = ctx.createOscillator();
  if (typeof type === "string") o.type = type; else o.setPeriodicWave(type);
  o.frequency.setValueAtTime(f, t);
  if (detune) o.detune.setValueAtTime(detune, t);
  return o;
}
function filtre(ctx, type, f, q, gain) {
  const b = ctx.createBiquadFilter();
  b.type = type; b.frequency.value = f;
  if (q != null) b.Q.value = q;
  if (gain != null) b.gain.value = gain;
  return b;
}
function gain(ctx, v) { const g = ctx.createGain(); g.gain.value = v; return g; }
function bruit(ctx, t, metal) {
  const s = ctx.createBufferSource();
  s.buffer = metal ? bruitMetal(ctx) : bruitBlanc(ctx);
  s.loop = true;
  s.loopStart = 0; s.loopEnd = s.buffer.duration;
  return s;
}
// démarre des sources, les arrête à tFin, et débranche la sortie quand tout est fini
function lancer(sources, sortie, t, tFin) {
  sources.forEach(s => s.start(t, s.buffer ? Math.random() * 1.5 : undefined));
  let fin = tFin;
  const arret = tt => { fin = tt; sources.forEach(s => { try { s.stop(tt); } catch (e) { } }); };
  arret(tFin);
  sources[0].onended = () => { try { sortie.disconnect(); } catch (e) { } };
  return { arret, fin: () => fin };
}
// vibrato qui arrive doucement (cordes, flûte, trompette, lead)
function vibrato(ctx, cibles, t, vitesse, cents, retard) {
  const l = osc(ctx, "sine", vitesse, t), g = gain(ctx, 0);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(cents, t + retard + 0.35);
  l.connect(g);
  cibles.forEach(o => g.connect(o.detune));
  return l;
}

// ------------------------------------------------------------ les voix de chaque instrument
// chaque fonction reçoit (ctx, entrée du canal, midi, v = vélocité 0..1, t) et renvoie { arreter(t2) }
const V = {};

V.piano = (ctx, out, m, v, t) => {
  const f = mtof(m), a = Math.pow(v, 1.5) * 0.42;
  const w = vague(ctx, "piano", [1, 0.62, 0.38, 0.22, 0.2, 0.11, 0.09, 0.06, 0.05, 0.035, 0.03, 0.02]);
  const o1 = osc(ctx, w, f, t, -2.5), o2 = osc(ctx, w, f, t, 3), o3 = osc(ctx, "sine", f, t);
  const lp = filtre(ctx, "lowpass", Math.min(16000, f * (3 + 10 * v) + 800), 0.4);
  lp.frequency.setTargetAtTime(Math.min(9000, f * 2.4 + 350), t + 0.01, 0.25 + (108 - m) / 88 * 0.6);
  const g = gain(ctx, 0), g3 = gain(ctx, 0.5);
  const dt = 0.7 + 5.5 * clamp(1 - (m - 21) / 88, 0, 1);                 // les graves résonnent plus longtemps
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(a, t + 0.003);
  g.gain.setTargetAtTime(a * 0.42, t + 0.004, 0.08);
  g.gain.setTargetAtTime(0, t + 0.2, dt / 3.2);
  o1.connect(lp); o2.connect(lp); o3.connect(g3); g3.connect(lp); lp.connect(g); g.connect(out);
  // le marteau
  const n = bruit(ctx, t), bp = filtre(ctx, "bandpass", clamp(f * 5, 1800, 7000), 0.9), gn = gain(ctx, 0);
  gn.gain.setValueAtTime(a * 0.35, t); gn.gain.setTargetAtTime(0, t, 0.006);
  n.connect(bp); bp.connect(gn); gn.connect(out);
  const L = lancer([o1, o2, o3], g, t, t + dt * 1.7 + 0.3);
  n.start(t); n.stop(t + 0.08);
  return { arreter(t2) { if (t2 >= L.fin()) return; relacher(g.gain, t2, 0.07 + (m < 48 ? 0.08 : 0)); L.arret(t2 + 0.7); } };
};

V.epiano = (ctx, out, m, v, t) => {
  const f = mtof(m), a = Math.pow(v, 1.3) * 0.36;
  const car = osc(ctx, "sine", f, t), mod = osc(ctx, "sine", f, t), mg = gain(ctx, 0);
  const idx = f * (0.6 + 2.6 * v);
  mg.gain.setValueAtTime(idx, t); mg.gain.setTargetAtTime(idx * 0.18, t, 0.35);
  mod.connect(mg); mg.connect(car.frequency);
  // la « lame » : une petite cloche aiguë au début
  const tine = osc(ctx, "sine", f * 14, t), tg = gain(ctx, 0), tm = gain(ctx, 0);
  tg.gain.setValueAtTime(f * 3 * v, t); tg.gain.setTargetAtTime(0, t, 0.03);
  tine.connect(tg); tg.connect(car.frequency);
  const o2 = osc(ctx, "sine", f * 2, t, 4); tm.gain.setValueAtTime(a * 0.12, t); tm.gain.setTargetAtTime(0, t, 0.4);
  o2.connect(tm);
  const g = gain(ctx, 0), dt = 1.2 + 3 * clamp(1 - (m - 28) / 70, 0, 1);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + 0.004);
  g.gain.setTargetAtTime(a * 0.5, t + 0.005, 0.25); g.gain.setTargetAtTime(0, t + 0.3, dt / 3);
  car.connect(g); tm.connect(g);
  const lp = filtre(ctx, "lowpass", 5200, 0.3); g.connect(lp); lp.connect(out);
  const L = lancer([car, mod, tine, o2], lp, t, t + dt * 1.6 + 0.3);
  return { arreter(t2) { if (t2 >= L.fin()) return; relacher(g.gain, t2, 0.08); L.arret(t2 + 0.6); } };
};

V.orgue = (ctx, out, m, v, t) => {
  const f = mtof(m), a = 0.12 + v * 0.05;
  // tirettes 16' 8' 5⅓' 4' 2⅔' 2' 1⅗' 1' : harmoniques de la sous-octave
  const w = vague(ctx, "orgue", [0.75, 1, 0.65, 0.55, 0, 0.35, 0, 0.3, 0, 0.12, 0, 0, 0, 0, 0, 0.14]);
  const o1 = osc(ctx, w, f / 2, t, -3), o2 = osc(ctx, w, f / 2, t, 3);
  const g = gain(ctx, 0), lp = filtre(ctx, "lowpass", 7000, 0.3);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + 0.008);
  const lfo = vibrato(ctx, [o1, o2], t, 6.1, 7, -0.3);
  const trem = osc(ctx, "sine", 5.8, t), tg = gain(ctx, a * 0.12);
  trem.connect(tg); tg.connect(g.gain);
  o1.connect(lp); o2.connect(lp); lp.connect(g); g.connect(out);
  // le « clic » de la touche
  const n = bruit(ctx, t), gn = gain(ctx, 0), bp = filtre(ctx, "bandpass", 3200, 1.2);
  gn.gain.setValueAtTime(a * 0.5, t); gn.gain.setTargetAtTime(0, t, 0.004);
  n.connect(bp); bp.connect(gn); gn.connect(out); n.start(t); n.stop(t + 0.05);
  const L = lancer([o1, o2, lfo, trem], g, t, t + 60);
  return { arreter(t2) { relacher(g.gain, t2, 0.025); L.arret(t2 + 0.2); } };
};

V.guitare = (ctx, out, m, v, t) => {
  const f = mtof(m), a = 0.2 + v * 0.06;
  const o1 = osc(ctx, "sawtooth", f, t, -7), o2 = osc(ctx, "sawtooth", f, t, 8), o3 = osc(ctx, "square", f / 2, t);
  const g3 = gain(ctx, 0.25), pre = gain(ctx, 0);
  pre.gain.setValueAtTime(0, t); pre.gain.linearRampToValueAtTime(1.2 + v, t + 0.004);
  pre.gain.setTargetAtTime(0.75 + v * 0.5, t + 0.01, 1.4);
  const hp = filtre(ctx, "highpass", 110, 0.6), ws = ctx.createWaveShaper();
  ws.curve = cache(ctx).disto || (cache(ctx).disto = courbeDisto(7)); ws.oversample = "2x";
  // l'ampli et le baffle
  const p1 = filtre(ctx, "peaking", 720, 1, -5), p2 = filtre(ctx, "peaking", 2300, 1.1, 4), lp = filtre(ctx, "lowpass", 4600, 0.9), lp2 = filtre(ctx, "lowpass", 6500, 0.5);
  const g = gain(ctx, 0);
  g.gain.setValueAtTime(a, t);
  o1.connect(pre); o2.connect(pre); o3.connect(g3); g3.connect(pre);
  pre.connect(hp); hp.connect(ws); ws.connect(p1); p1.connect(p2); p2.connect(lp); lp.connect(lp2); lp2.connect(g); g.connect(out);
  // le médiator
  const n = bruit(ctx, t), gn = gain(ctx, 0), bp = filtre(ctx, "bandpass", 2500, 1);
  gn.gain.setValueAtTime(0.6 * v, t); gn.gain.setTargetAtTime(0, t, 0.005);
  n.connect(bp); bp.connect(gn); gn.connect(pre); n.start(t); n.stop(t + 0.04);
  const L = lancer([o1, o2, o3], g, t, t + 12);
  return { arreter(t2) { relacher(g.gain, t2, 0.04); L.arret(t2 + 0.3); } };
};

V.basse = (ctx, out, m, v, t) => {
  const f = mtof(m), a = Math.pow(v, 1.2) * 0.5;
  const o1 = osc(ctx, "sawtooth", f, t), o2 = osc(ctx, "sine", f, t), o3 = osc(ctx, "triangle", f / 2, t);
  const g2 = gain(ctx, 0.8), g3 = gain(ctx, 0.25);
  const lp = filtre(ctx, "lowpass", f * (5 + 9 * v) + 300, 2.2);
  lp.frequency.setTargetAtTime(f * 2.2 + 120, t + 0.005, 0.12);
  const ws = ctx.createWaveShaper(); ws.curve = cache(ctx).dBasse || (cache(ctx).dBasse = courbeDisto(1.6));
  const g = gain(ctx, 0), dt = 2.5;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + 0.004);
  g.gain.setTargetAtTime(a * 0.62, t + 0.005, 0.18); g.gain.setTargetAtTime(0, t + 0.6, dt);
  o1.connect(lp); o2.connect(g2); g2.connect(lp); o3.connect(g3); g3.connect(lp);
  lp.connect(ws); ws.connect(g); g.connect(out);
  const n = bruit(ctx, t), gn = gain(ctx, 0), bp = filtre(ctx, "bandpass", 1400, 1.4);
  gn.gain.setValueAtTime(a * 0.25, t); gn.gain.setTargetAtTime(0, t, 0.006);
  n.connect(bp); bp.connect(gn); gn.connect(out); n.start(t); n.stop(t + 0.04);
  const L = lancer([o1, o2, o3], g, t, t + 14);
  return { arreter(t2) { if (t2 >= L.fin()) return; relacher(g.gain, t2, 0.035); L.arret(t2 + 0.3); } };
};

V.violon = (ctx, out, m, v, t) => {
  const f = mtof(m), a = 0.075 + v * 0.06;
  const os = [osc(ctx, "sawtooth", f, t, -6), osc(ctx, "sawtooth", f, t, 5), osc(ctx, "sawtooth", f, t, 0)];
  const lfo = vibrato(ctx, os, t, 5.6, 14, 0.22);
  const lp = filtre(ctx, "lowpass", 2400 + v * 2600, 0.6), p1 = filtre(ctx, "peaking", 3000, 1.2, 4), p2 = filtre(ctx, "peaking", 300, 1, 3), hp = filtre(ctx, "highpass", 180, 0.5);
  const g = gain(ctx, 0), att = 0.11 - v * 0.06;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a * 1.15, t + att);
  g.gain.setTargetAtTime(a, t + att, 0.2);
  os.forEach(o => o.connect(lp)); lp.connect(p1); p1.connect(p2); p2.connect(hp); hp.connect(g); g.connect(out);
  // le frottement de l'archet
  const n = bruit(ctx, t), gn = gain(ctx, 0), bp = filtre(ctx, "bandpass", f * 3, 2);
  gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(a * 0.35, t + 0.03); gn.gain.setTargetAtTime(a * 0.12, t + 0.05, 0.1);
  n.connect(bp); bp.connect(gn); gn.connect(g);
  const L = lancer([...os, lfo, n], g, t, t + 60);
  return { arreter(t2) { relacher(g.gain, t2, 0.11); L.arret(t2 + 0.8); } };
};

V.flute = (ctx, out, m, v, t) => {
  const f = mtof(m), a = 0.14 + v * 0.08;
  const o1 = osc(ctx, "sine", f, t), o2 = osc(ctx, "triangle", f, t, 3), o3 = osc(ctx, "sine", f * 2, t, -2);
  const g2 = gain(ctx, 0.14), g3 = gain(ctx, 0.07);
  const lfo = vibrato(ctx, [o1, o2, o3], t, 5, 10, 0.3);
  const g = gain(ctx, 0);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a * 1.2, t + 0.05); g.gain.setTargetAtTime(a, t + 0.05, 0.12);
  o1.connect(g); o2.connect(g2); g2.connect(g); o3.connect(g3); g3.connect(g);
  // le souffle
  const n = bruit(ctx, t), bp = filtre(ctx, "bandpass", Math.min(9000, f * 2.2), 1.8), gn = gain(ctx, 0);
  gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(a * 0.9, t + 0.02); gn.gain.setTargetAtTime(a * 0.22, t + 0.03, 0.08);
  n.connect(bp); bp.connect(gn); gn.connect(g);
  const lp = filtre(ctx, "lowpass", 7500, 0.3); g.connect(lp); lp.connect(out);
  const L = lancer([o1, o2, o3, lfo, n], lp, t, t + 60);
  return { arreter(t2) { relacher(g.gain, t2, 0.06); L.arret(t2 + 0.5); } };
};

V.trompette = (ctx, out, m, v, t) => {
  const f = mtof(m), a = 0.1 + v * 0.07;
  const o1 = osc(ctx, "sawtooth", f, t, -40), o2 = osc(ctx, "sawtooth", f, t, -36);
  o1.detune.setTargetAtTime(-2, t, 0.025); o2.detune.setTargetAtTime(4, t, 0.025);    // l'attaque qui « monte » dans la note
  const lfo = vibrato(ctx, [o1, o2], t, 5.4, 9, 0.35);
  const lp = filtre(ctx, "lowpass", f * 1.2, 1.4);
  lp.frequency.setValueAtTime(f * 1.2, t);
  lp.frequency.linearRampToValueAtTime(Math.min(12000, f * (4 + 6 * v)), t + 0.05);
  lp.frequency.setTargetAtTime(Math.min(9000, f * (3 + 2.5 * v)), t + 0.06, 0.2);
  const p = filtre(ctx, "peaking", 1400, 1.2, 5), hp = filtre(ctx, "highpass", 200, 0.5);
  const g = gain(ctx, 0);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a * 1.25, t + 0.03); g.gain.setTargetAtTime(a, t + 0.035, 0.12);
  o1.connect(lp); o2.connect(lp); lp.connect(p); p.connect(hp); hp.connect(g); g.connect(out);
  const L = lancer([o1, o2, lfo], g, t, t + 60);
  return { arreter(t2) { relacher(g.gain, t2, 0.05); L.arret(t2 + 0.4); } };
};

V.lead = (ctx, out, m, v, t) => {
  const f = mtof(m), a = 0.075 + v * 0.05;
  const o1 = osc(ctx, "sawtooth", f, t, -9), o2 = osc(ctx, "sawtooth", f, t, 10), o3 = osc(ctx, "square", f / 2, t);
  const g3 = gain(ctx, 0.35);
  const lfo = vibrato(ctx, [o1, o2, o3], t, 5.8, 16, 0.3);
  const lp = filtre(ctx, "lowpass", Math.min(15000, f * 12 * (0.5 + v)), 5);
  lp.frequency.setTargetAtTime(Math.min(9000, f * 4 + 600), t + 0.01, 0.18);
  const g = gain(ctx, 0);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + 0.006); g.gain.setTargetAtTime(a * 0.85, t + 0.01, 0.3);
  o1.connect(lp); o2.connect(lp); o3.connect(g3); g3.connect(lp); lp.connect(g); g.connect(out);
  const L = lancer([o1, o2, o3, lfo], g, t, t + 60);
  return { arreter(t2) { relacher(g.gain, t2, 0.08); L.arret(t2 + 0.6); } };
};

V.nappe = (ctx, out, m, v, t) => {
  const f = mtof(m), a = 0.03 + v * 0.025;
  const os = [-14, -5, 6, 15].map(d => osc(ctx, "sawtooth", f, t, d));
  const sub = osc(ctx, "triangle", f / 2, t), gs = gain(ctx, 0.6);
  const lp = filtre(ctx, "lowpass", 500 + v * 700, 1.2);
  lp.frequency.setValueAtTime(400, t); lp.frequency.linearRampToValueAtTime(900 + v * 1600, t + 1.2);
  const l = osc(ctx, "sine", 0.18 + (m % 5) * 0.03, t), lg = gain(ctx, 380);
  l.connect(lg); lg.connect(lp.frequency);
  const g = gain(ctx, 0);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + 0.55);
  os.forEach(o => o.connect(lp)); sub.connect(gs); gs.connect(lp); lp.connect(g); g.connect(out);
  const L = lancer([...os, sub, l], g, t, t + 90);
  return { arreter(t2) { relacher(g.gain, t2, 0.45); L.arret(t2 + 3); } };
};

V.marimba = (ctx, out, m, v, t) => {
  const f = mtof(m), a = Math.pow(v, 1.3) * 0.5;
  const o1 = osc(ctx, "sine", f, t), o2 = osc(ctx, "sine", f * 3.93, t), o3 = osc(ctx, "sine", f * 9.2, t);
  const g1 = gain(ctx, 0), g2 = gain(ctx, 0), g3 = gain(ctx, 0);
  const dt = 0.25 + 0.9 * clamp(1 - (m - 45) / 50, 0, 1);
  g1.gain.setValueAtTime(0, t); g1.gain.linearRampToValueAtTime(a, t + 0.002); g1.gain.setTargetAtTime(0, t + 0.003, dt / 2.5);
  g2.gain.setValueAtTime(a * 0.32 * v, t); g2.gain.setTargetAtTime(0, t, 0.04);
  g3.gain.setValueAtTime(a * 0.08 * v, t); g3.gain.setTargetAtTime(0, t, 0.012);
  o1.connect(g1); o2.connect(g2); o3.connect(g3);
  const s = gain(ctx, 1); g1.connect(s); g2.connect(s); g3.connect(s); s.connect(out);
  const n = bruit(ctx, t), gn = gain(ctx, 0), bp = filtre(ctx, "bandpass", clamp(f * 3, 800, 5000), 1.5);
  gn.gain.setValueAtTime(a * 0.25, t); gn.gain.setTargetAtTime(0, t, 0.004);
  n.connect(bp); bp.connect(gn); gn.connect(s); n.start(t); n.stop(t + 0.03);
  lancer([o1, o2, o3], s, t, t + dt * 2.2 + 0.1);
  return { arreter() { } };
};

V.harpe = (ctx, out, m, v, t) => {
  const f = mtof(m), a = Math.pow(v, 1.3) * 0.36;
  const o1 = osc(ctx, "triangle", f, t), o2 = osc(ctx, "sine", f, t, 1.5), o3 = osc(ctx, "sine", f * 2, t, -2), o4 = osc(ctx, "sine", f * 3, t);
  const g3 = gain(ctx, 0.25), g4 = gain(ctx, 0.1);
  const lp = filtre(ctx, "lowpass", Math.min(14000, f * (6 + 6 * v)), 0.7);
  lp.frequency.setTargetAtTime(f * 1.8 + 200, t + 0.005, 0.25);
  const g = gain(ctx, 0), dt = 0.9 + 2.2 * clamp(1 - (m - 36) / 60, 0, 1);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + 0.002); g.gain.setTargetAtTime(0, t + 0.004, dt / 3);
  o1.connect(lp); o2.connect(lp); o3.connect(g3); g3.connect(lp); o4.connect(g4); g4.connect(lp); lp.connect(g); g.connect(out);
  const L = lancer([o1, o2, o3, o4], g, t, t + dt * 2 + 0.2);
  return { arreter(t2) { if (t2 >= L.fin() - 0.1) return; relacher(g.gain, t2, 0.35); L.arret(t2 + 2); } };
};

// ------------------------------------------------------------ la batterie (notes GM)
function coup(ctx, out, t, { f0, f1, tauF, tau, a, type = "sine", fin }) {
  const o = osc(ctx, type, f0, t), g = gain(ctx, 0);
  o.frequency.setTargetAtTime(f1, t, tauF);
  g.gain.setValueAtTime(a, t); g.gain.setTargetAtTime(0, t + 0.002, tau);
  o.connect(g); g.connect(out);
  o.start(t); o.stop(t + (fin || tau * 7));
  o.onended = () => g.disconnect();
}
function souffle(ctx, out, t, { metal, filtres, a, tau, att = 0.001, fin }) {
  const n = bruit(ctx, t, metal), g = gain(ctx, 0);
  let x = n;
  filtres.forEach(([ty, f, q, gn]) => { const b = filtre(ctx, ty, f, q, gn); x.connect(b); x = b; });
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + att); g.gain.setTargetAtTime(0, t + att, tau);
  x.connect(g); g.connect(out);
  n.start(t, Math.random()); n.stop(t + (fin || tau * 7));
  n.onended = () => g.disconnect();
  return g;
}
const TOMS = { 41: 82, 43: 98, 45: 116, 47: 135, 48: 158, 50: 185 };
V.batterie = (ctx, out, m, v, t, canal) => {
  const a = Math.pow(v, 1.2);
  const k = canal.kit || (canal.kit = {});
  // chaque élément a sa place dans la stéréo
  const pan = p => { const c = canal.pans || (canal.pans = {}); if (!c[p]) { c[p] = ctx.createStereoPanner(); c[p].pan.value = p; c[p].connect(out); } return c[p]; };
  if (m === 35 || m === 36) {
    coup(ctx, out, t, { f0: 160, f1: 46, tauF: 0.03, tau: 0.13, a: a * 1.0, fin: 0.7 });
    coup(ctx, out, t, { f0: 90, f1: 40, tauF: 0.05, tau: 0.2, a: a * 0.35, type: "triangle", fin: 0.8 });
    souffle(ctx, out, t, { filtres: [["highpass", 1500, 0.7]], a: a * 0.3, tau: 0.005, fin: 0.05 });
  } else if (m === 38 || m === 40) {
    coup(ctx, out, t, { f0: 245, f1: 175, tauF: 0.03, tau: 0.06, a: a * 0.5, type: "triangle", fin: 0.4 });
    coup(ctx, out, t, { f0: 330, f1: 290, tauF: 0.02, tau: 0.04, a: a * 0.2, fin: 0.3 });
    souffle(ctx, out, t, { filtres: [["highpass", 1200, 0.5], ["peaking", 4200, 1]], a: a * 0.48, tau: 0.075, fin: 0.6 });
  } else if (m === 37) {
    coup(ctx, out, t, { f0: 520, f1: 480, tauF: 0.01, tau: 0.018, a: a * 0.45, type: "triangle", fin: 0.15 });
    souffle(ctx, out, t, { filtres: [["bandpass", 2200, 2]], a: a * 0.45, tau: 0.012, fin: 0.12 });
  } else if (m === 39) {
    [0, 0.011, 0.022].forEach(d => souffle(ctx, out, t + d, { filtres: [["bandpass", 1300, 1.3]], a: a * 0.6, tau: 0.008, fin: 0.06 }));
    souffle(ctx, out, t + 0.03, { filtres: [["bandpass", 1200, 1]], a: a * 0.45, tau: 0.1, fin: 0.8 });
  } else if (TOMS[m]) {
    const f = TOMS[m], p = pan((m - 45) / 14 * -0.5);
    coup(ctx, p, t, { f0: f * 1.6, f1: f, tauF: 0.05, tau: 0.22 + (60 - m) * 0.006, a: a * 0.75, fin: 1.4 });
    souffle(ctx, p, t, { filtres: [["bandpass", f * 4, 1]], a: a * 0.12, tau: 0.02, fin: 0.15 });
  } else if (m === 42 || m === 44 || m === 46) {
    const p = pan(0.35);
    if (k.ouvert) { relacher(k.ouvert.gain, t, 0.012); k.ouvert = null; }      // le charley se referme
    const tau = m === 46 ? 0.28 : m === 44 ? 0.04 : 0.028;
    const g = souffle(ctx, p, t, { metal: true, filtres: [["highpass", 7200, 0.7], ["peaking", 10500, 1, 6]], a: a * (m === 46 ? 0.32 : 0.36), tau, fin: m === 46 ? 2 : 0.3 });
    if (m === 46) k.ouvert = g;
  } else if (m === 49 || m === 57 || m === 55 || m === 52) {
    const china = m === 52, splash = m === 55;
    const p = pan(m === 57 ? 0.45 : china ? 0.6 : -0.4);
    souffle(ctx, p, t, { metal: true, filtres: [["highpass", china ? 2600 : 4200, 0.6], ["peaking", china ? 3500 : 7500, 0.8]], a: a * (china ? 0.38 : 0.34), tau: splash ? 0.3 : china ? 0.55 : 0.85, att: 0.003, fin: splash ? 2 : 4.5 });
    souffle(ctx, p, t, { filtres: [["highpass", 5000, 0.5]], a: a * 0.15, tau: 0.04, fin: 0.3 });
  } else if (m === 51 || m === 59 || m === 53) {
    const p = pan(0.5), cloche = m === 53;
    souffle(ctx, p, t, { metal: true, filtres: [["bandpass", 6800, 0.9], ["highpass", 3000, 0.5]], a: a * 0.22, tau: 0.45, fin: 3 });
    coup(ctx, p, t, { f0: cloche ? 980 : 1650, f1: cloche ? 975 : 1640, tauF: 1, tau: cloche ? 0.5 : 0.25, a: a * (cloche ? 0.12 : 0.05), fin: 2.5 });
  } else {
    souffle(ctx, out, t, { filtres: [["bandpass", 2000, 1]], a: a * 0.3, tau: 0.05, fin: 0.4 });
  }
  return { arreter() { } };
};

// ------------------------------------------------------------ le moteur
// reglages de chaque instrument : niveau, réverb, écho, panoramique
const REGLAGES = {
  piano: { niv: 1, rev: 0.2, pan: 0 }, epiano: { niv: 0.94, rev: 0.16, echo: 0.12, pan: -0.1 }, orgue: { niv: 1.34, rev: 0.18, pan: 0.1 },
  guitare: { niv: 0.71, rev: 0.1, pan: -0.25 }, basse: { niv: 0.8, rev: 0.02, pan: 0 }, violon: { niv: 1.38, rev: 0.32, pan: 0.2 },
  flute: { niv: 1.03, rev: 0.3, echo: 0.08, pan: 0.15 }, trompette: { niv: 1.05, rev: 0.22, pan: -0.15 }, lead: { niv: 1.79, rev: 0.15, echo: 0.24, pan: 0 },
  nappe: { niv: 2.29, rev: 0.4, pan: 0 }, batterie: { niv: 1.46, rev: 0.08, pan: 0 }, marimba: { niv: 0.81, rev: 0.22, pan: -0.2 }, harpe: { niv: 0.69, rev: 0.3, pan: 0.2 },
};

export function creerMoteur(ctx, sortie, bpm) {
  const dest = sortie || ctx.destination;
  const master = gain(ctx, 0.5);
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -16; comp.knee.value = 8; comp.ratio.value = 2.5; comp.attack.value = 0.008; comp.release.value = 0.22;
  const lim = ctx.createDynamicsCompressor();
  lim.threshold.value = -2.5; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.002; lim.release.value = 0.12;
  master.connect(comp); comp.connect(lim); lim.connect(dest);
  // réverb à convolution générée
  const rev = ctx.createConvolver();
  rev.buffer = cache(ctx).ir || (cache(ctx).ir = impulsion(ctx, 2.6, 2.6));
  const revHp = filtre(ctx, "highpass", 220, 0.5), revRet = gain(ctx, 0.9);
  revHp.connect(rev); rev.connect(revRet); revRet.connect(master);
  // écho ping-pong (lead, piano électrique, flûte)
  const spb = 60 / (bpm || 110);
  const dl = ctx.createDelay(2), dr = ctx.createDelay(2), fb = gain(ctx, 0.32), elp = filtre(ctx, "lowpass", 3200, 0.5);
  dl.delayTime.value = spb * 0.75; dr.delayTime.value = spb * 0.75;
  const merge = ctx.createChannelMerger(2), echoIn = gain(ctx, 1), echoRet = gain(ctx, 0.8);
  echoIn.connect(elp); elp.connect(dl); dl.connect(dr); dr.connect(fb); fb.connect(dl);
  dl.connect(merge, 0, 0); dr.connect(merge, 0, 1); merge.connect(echoRet); echoRet.connect(master);

  const canaux = new Map();
  function canal(id) {
    let c = canaux.get(id);
    if (c) return c;
    const r = REGLAGES[id] || { niv: 1, rev: 0.2, pan: 0 };
    const entree = gain(ctx, r.niv), vol = gain(ctx, 1), pan = ctx.createStereoPanner();
    pan.pan.value = r.pan || 0;
    entree.connect(vol); vol.connect(pan); pan.connect(master);
    const sr = gain(ctx, r.rev || 0); vol.connect(sr); sr.connect(revHp);
    if (r.echo) { const se = gain(ctx, r.echo); vol.connect(se); se.connect(echoIn); }
    c = { id, entree, vol };
    canaux.set(id, c);
    return c;
  }
  function note(id, midi, vel, t) {
    const f = V[id] || V.piano;
    const c = canal(id);
    return f(ctx, c.entree, midi, clamp((vel || 100) / 127, 0.05, 1), Math.max(t, ctx.currentTime), c);
  }
  function volume(id, v) {
    const c = canal(id);
    c.vol.gain.setTargetAtTime(clamp(v, 0, 1.5), ctx.currentTime, 0.02);
  }
  function tempo(b) { const s = 60 / b * 0.75; dl.delayTime.setValueAtTime(s, ctx.currentTime); dr.delayTime.setValueAtTime(s, ctx.currentTime); }
  // clic de métronome (accent sur le premier temps)
  function clic(t, fort) {
    const o = osc(ctx, "sine", fort ? 1760 : 1175, t), g = gain(ctx, 0);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(fort ? 0.32 : 0.2, t + 0.001); g.gain.setTargetAtTime(0, t + 0.002, 0.018);
    o.connect(g); g.connect(lim); o.start(t); o.stop(t + 0.15); o.onended = () => g.disconnect();
  }
  return { ctx, master, canal, note, volume, tempo, clic, sortie: lim };
}
export const INSTRUMENTS_AUDIO = Object.keys(V);
// les voix brutes, pour les autres applis (Trame) : V[id](ctx, sortie, midi, force 0-1, t, étatDuCanal)
export const VOIX = V;
