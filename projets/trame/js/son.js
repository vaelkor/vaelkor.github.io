// Trame — le moteur de son : sons électroniques faits maison + les 13 instruments d'Orchestre,
// une tranche de console par canal (filtre, volume, panoramique, envois réverb / écho), un master avec limiteur.
// Le même moteur sert à l'écoute (AudioContext) et à l'export WAV (OfflineAudioContext).
import { VOIX } from "../../orchestre/js/audio.js";

export const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ------------------------------------------------------------ la liste des sons
// type : "batt" (un coup, la hauteur ne fait que l'accorder) | "mel" (notes tenues)
export const SONS = [
  { id: "kick", nom: "Kick", icone: "🥁", couleur: "#f43f5e", type: "batt", note: 60, gm: 36 },
  { id: "k808", nom: "808 (basse)", icone: "💥", couleur: "#fb7185", type: "mel", note: 36, gm: 36, prog: 38 },
  { id: "snare", nom: "Caisse claire", icone: "🪘", couleur: "#f97316", type: "batt", note: 60, gm: 38 },
  { id: "clap", nom: "Clap", icone: "👏", couleur: "#f59e0b", type: "batt", note: 60, gm: 39 },
  { id: "hat", nom: "Charley fermé", icone: "🔔", couleur: "#eab308", type: "batt", note: 60, gm: 42 },
  { id: "ohat", nom: "Charley ouvert", icone: "🔕", couleur: "#facc15", type: "batt", note: 60, gm: 46 },
  { id: "rim", nom: "Rimshot", icone: "🥢", couleur: "#a3e635", type: "batt", note: 60, gm: 37 },
  { id: "perc", nom: "Percu (conga)", icone: "🪇", couleur: "#84cc16", type: "batt", note: 60, gm: 63 },
  { id: "crash", nom: "Cymbale crash", icone: "💫", couleur: "#fde047", type: "batt", note: 60, gm: 49 },
  { id: "kit", nom: "Batterie acoustique", icone: "🥁", couleur: "#e879f9", type: "batt", note: 36, gm: null, kit: true },
  { id: "supersaw", nom: "Supersaw", icone: "🌈", couleur: "#a78bfa", type: "mel", note: 60, prog: 81 },
  { id: "pluck", nom: "Pluck", icone: "💧", couleur: "#22d3ee", type: "mel", note: 72, prog: 45 },
  { id: "acid", nom: "Acid 303", icone: "🧪", couleur: "#4ade80", type: "mel", note: 48, prog: 87 },
  { id: "cloche", nom: "Cloche FM", icone: "🛎️", couleur: "#67e8f9", type: "mel", note: 72, prog: 14 },
  { id: "sub", nom: "Sub basse", icone: "🔊", couleur: "#f472b6", type: "mel", note: 36, prog: 38 },
  { id: "piano", nom: "Piano", icone: "🎹", couleur: "#38bdf8", type: "mel", note: 60, prog: 0, o: true },
  { id: "epiano", nom: "Piano électrique", icone: "🎛️", couleur: "#f472b6", type: "mel", note: 60, prog: 4, o: true },
  { id: "orgue", nom: "Orgue", icone: "⛪", couleur: "#f59e0b", type: "mel", note: 60, prog: 16, o: true },
  { id: "guitare", nom: "Guitare saturée", icone: "🎸", couleur: "#ef4444", type: "mel", note: 52, prog: 30, o: true },
  { id: "basse", nom: "Basse", icone: "🎸", couleur: "#a3e635", type: "mel", note: 40, prog: 33, o: true },
  { id: "violon", nom: "Violons", icone: "🎻", couleur: "#fb923c", type: "mel", note: 67, prog: 48, o: true },
  { id: "flute", nom: "Flûte", icone: "🪈", couleur: "#5eead4", type: "mel", note: 72, prog: 73, o: true },
  { id: "trompette", nom: "Trompette", icone: "🎺", couleur: "#facc15", type: "mel", note: 67, prog: 56, o: true },
  { id: "lead", nom: "Synthé lead", icone: "⚡", couleur: "#c084fc", type: "mel", note: 72, prog: 80, o: true },
  { id: "nappe", nom: "Nappe", icone: "🌌", couleur: "#818cf8", type: "mel", note: 60, prog: 89, o: true },
  { id: "marimba", nom: "Marimba", icone: "🪵", couleur: "#fdba74", type: "mel", note: 72, prog: 12, o: true },
  { id: "harpe", nom: "Harpe", icone: "🪕", couleur: "#86efac", type: "mel", note: 60, prog: 46, o: true },
];
export const SON = Object.fromEntries(SONS.map(s => [s.id, s]));

// ------------------------------------------------------------ petits outils Web Audio
const caches = new WeakMap();
function cache(ctx) { let c = caches.get(ctx); if (!c) { c = {}; caches.set(ctx, c); } return c; }
function bruitBuf(ctx) {
  const c = cache(ctx);
  if (c.bruit) return c.bruit;
  const n = ctx.sampleRate * 2, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
  let s = 12345;
  for (let i = 0; i < n; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; d[i] = s / 0x3fffffff - 1; }
  return (c.bruit = b);
}
function impulsion(ctx, duree, pente) {
  const n = Math.floor(ctx.sampleRate * duree), b = ctx.createBuffer(2, n, ctx.sampleRate);
  let s = 777;
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch);
    for (let i = 0; i < n; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; d[i] = (s / 0x3fffffff - 1) * Math.pow(1 - i / n, pente); }
  }
  return b;
}
function courbe(k) {
  const n = 1024, c = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = Math.tanh(k * x) / Math.tanh(k); }
  return c;
}
const G = (ctx, v) => { const g = ctx.createGain(); g.gain.value = v; return g; };
const F = (ctx, type, f, q) => { const x = ctx.createBiquadFilter(); x.type = type; x.frequency.value = f; if (q != null) x.Q.value = q; return x; };
const O = (ctx, type, f, det) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; if (det) o.detune.value = det; return o; };
function bruit(ctx) { const s = ctx.createBufferSource(); s.buffer = bruitBuf(ctx); s.loop = true; return s; }
// démarre / arrête une liste de sources ; renvoie l'heure de fin
function lancer(srcs, t, fin) { srcs.forEach(s => { s.start(t); s.stop(fin); }); return fin; }
const aucun = { arreter() { } };

// ------------------------------------------------------------ les sons électroniques (faits maison)
// chaque voix : (ctx, sortie, midi, force 0-1, t) → { arreter(t2) }
const E = {};
// accord des sons de batterie : Do4 (60) = hauteur d'origine
const accord = m => Math.pow(2, (m - 60) / 12);

E.kick = (ctx, out, m, v, t) => {
  const r = accord(m), a = 0.95 * Math.pow(v, 1.2);
  const o = O(ctx, "sine", 160 * r), g = G(ctx, 0);
  o.frequency.setValueAtTime(170 * r, t); o.frequency.exponentialRampToValueAtTime(48 * r, t + 0.09);
  g.gain.setValueAtTime(a, t); g.gain.setTargetAtTime(0, t + 0.02, 0.14);
  const sh = ctx.createWaveShaper(); sh.curve = courbe(2.2);
  o.connect(sh); sh.connect(g); g.connect(out);
  const n = bruit(ctx), hp = F(ctx, "highpass", 2500, 0.7), gn = G(ctx, 0);
  gn.gain.setValueAtTime(a * 0.4, t); gn.gain.setTargetAtTime(0, t, 0.004);
  n.connect(hp); hp.connect(gn); gn.connect(out);
  lancer([o], t, t + 0.9); lancer([n], t, t + 0.05);
  return aucun;
};
E.k808 = (ctx, out, m, v, t) => {
  const f = mtof(m), a = 0.8 * Math.pow(v, 1.1);
  const o = O(ctx, "sine", f), g = G(ctx, 0);
  o.frequency.setValueAtTime(f * 2.6, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.05);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + 0.004); g.gain.setTargetAtTime(a * 0.7, t + 0.05, 0.3);
  g.gain.setTargetAtTime(0, t + 0.4, 0.9);
  const sh = ctx.createWaveShaper(); sh.curve = courbe(2.8);
  const lp = F(ctx, "lowpass", 900, 0.5);
  o.connect(sh); sh.connect(lp); lp.connect(g); g.connect(out);
  const fin = lancer([o], t, t + 4);
  return { arreter(t2) { if (t2 >= fin) return; g.gain.cancelScheduledValues(t2); g.gain.setTargetAtTime(0, t2, 0.06); o.stop(t2 + 0.5); } };
};
E.snare = (ctx, out, m, v, t) => {
  const r = accord(m), a = 0.7 * Math.pow(v, 1.2);
  const o = O(ctx, "triangle", 200 * r), g = G(ctx, 0);
  o.frequency.setValueAtTime(240 * r, t); o.frequency.exponentialRampToValueAtTime(170 * r, t + 0.05);
  g.gain.setValueAtTime(a * 0.8, t); g.gain.setTargetAtTime(0, t, 0.05);
  o.connect(g); g.connect(out);
  const n = bruit(ctx), hp = F(ctx, "highpass", 1400 * r, 0.6), pk = F(ctx, "peaking", 5000, 1); pk.gain.value = 5;
  const gn = G(ctx, 0); gn.gain.setValueAtTime(a, t); gn.gain.setTargetAtTime(0, t, 0.09);
  n.connect(hp); hp.connect(pk); pk.connect(gn); gn.connect(out);
  lancer([o], t, t + 0.4); lancer([n], t, t + 0.6);
  return aucun;
};
E.clap = (ctx, out, m, v, t) => {
  const r = accord(m), a = 0.8 * Math.pow(v, 1.2);
  const n = bruit(ctx), bp = F(ctx, "bandpass", 1250 * r, 1.4), g = G(ctx, 0);
  [0, 0.010, 0.021].forEach(d => { g.gain.setValueAtTime(a, t + d); g.gain.setTargetAtTime(0.0001, t + d + 0.001, 0.004); });
  g.gain.setValueAtTime(a * 0.8, t + 0.031); g.gain.setTargetAtTime(0, t + 0.032, 0.11);
  n.connect(bp); bp.connect(g); g.connect(out);
  lancer([n], t, t + 0.8);
  return aucun;
};
// métal : 6 carrés inharmoniques (comme les vieilles boîtes à rythmes)
function metal(ctx, t, fin, r) {
  const m = G(ctx, 0.25);
  [205.3, 304.4, 369.6, 522.7, 540, 800].map(f => { const o = O(ctx, "square", f * 1.7 * r); o.connect(m); o.start(t); o.stop(fin); return o; });
  return m;
}
function charley(ctx, out, m, v, t, tau, etat, ouvert) {
  const r = accord(m), a = 0.32 * Math.pow(v, 1.3);
  if (etat.ohat) { try { etat.ohat.gain.cancelScheduledValues(t); etat.ohat.gain.setTargetAtTime(0, t, 0.01); } catch (e) { } etat.ohat = null; }
  const fin = t + tau * 7 + 0.05;
  const src = metal(ctx, t, fin, r), n = bruit(ctx), gn = G(ctx, 0.5);
  n.connect(gn); n.start(t); n.stop(fin);
  const hp = F(ctx, "highpass", 7000, 0.8), pk = F(ctx, "peaking", 10000, 1); pk.gain.value = 6;
  const g = G(ctx, 0); g.gain.setValueAtTime(a, t); g.gain.setTargetAtTime(0, t + 0.002, tau);
  src.connect(hp); gn.connect(hp); hp.connect(pk); pk.connect(g); g.connect(out);
  if (ouvert) etat.ohat = g;
  return aucun;
}
E.hat = (ctx, out, m, v, t, etat) => charley(ctx, out, m, v, t, 0.03, etat, false);
E.ohat = (ctx, out, m, v, t, etat) => charley(ctx, out, m, v, t, 0.22, etat, true);
E.crash = (ctx, out, m, v, t) => {
  const r = accord(m), a = 0.3 * Math.pow(v, 1.2), fin = t + 3;
  const src = metal(ctx, t, fin, r * 0.8), n = bruit(ctx), gn = G(ctx, 0.8); n.connect(gn); n.start(t); n.stop(fin);
  const hp = F(ctx, "highpass", 4500, 0.5), g = G(ctx, 0);
  g.gain.setValueAtTime(a, t); g.gain.setTargetAtTime(0, t + 0.01, 0.7);
  src.connect(hp); gn.connect(hp); hp.connect(g); g.connect(out);
  return aucun;
};
E.rim = (ctx, out, m, v, t) => {
  const r = accord(m), a = 0.5 * Math.pow(v, 1.2);
  const o = O(ctx, "triangle", 520 * r), o2 = O(ctx, "square", 1600 * r), g = G(ctx, 0), bp = F(ctx, "bandpass", 2000 * r, 2);
  g.gain.setValueAtTime(a, t); g.gain.setTargetAtTime(0, t, 0.016);
  o.connect(g); o2.connect(bp); bp.connect(g); g.connect(out);
  lancer([o, o2], t, t + 0.2);
  return aucun;
};
E.perc = (ctx, out, m, v, t) => {
  const r = accord(m), a = 0.6 * Math.pow(v, 1.2);
  const o = O(ctx, "sine", 330 * r), g = G(ctx, 0);
  o.frequency.setValueAtTime(420 * r, t); o.frequency.exponentialRampToValueAtTime(320 * r, t + 0.03);
  g.gain.setValueAtTime(a, t); g.gain.setTargetAtTime(0, t, 0.09);
  o.connect(g); g.connect(out);
  lancer([o], t, t + 0.7);
  return aucun;
};
// les synthés tenus : enveloppe ADSR, relâchement à arreter()
function adsr(ctx, g, t, a, att, dec, sus) {
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + att); g.gain.setTargetAtTime(a * sus, t + att, dec);
}
function tenu(g, srcs, t, rel, max) {
  const fin = t + max;
  srcs.forEach(s => { s.start(t); s.stop(fin); });
  return { arreter(t2) { if (t2 >= fin) return; g.gain.cancelScheduledValues(t2); g.gain.setTargetAtTime(0, t2, rel); srcs.forEach(s => { try { s.stop(t2 + rel * 8); } catch (e) { } }); } };
}
E.supersaw = (ctx, out, m, v, t) => {
  const f = mtof(m), a = 0.075 * (0.5 + v * 0.5);
  const lp = F(ctx, "lowpass", Math.min(16000, f * 9), 0.6), g = G(ctx, 0), oscs = [];
  [-22, -14, -6, 0, 6, 14, 22].forEach((d, i) => {
    const o = O(ctx, "sawtooth", f, d), p = ctx.createStereoPanner(); p.pan.value = (i - 3) / 3 * 0.7;
    o.connect(p); p.connect(lp); oscs.push(o);
  });
  const sub = O(ctx, "triangle", f / 2), gs = G(ctx, 0.6); sub.connect(gs); gs.connect(lp); oscs.push(sub);
  lp.connect(g); g.connect(out);
  adsr(ctx, g, t, a, 0.012, 0.4, 0.75);
  return tenu(g, oscs, t, 0.18, 12);
};
E.pluck = (ctx, out, m, v, t) => {
  const f = mtof(m), a = 0.22 * (0.4 + v * 0.6);
  const o1 = O(ctx, "sawtooth", f, -5), o2 = O(ctx, "square", f, 5), lp = F(ctx, "lowpass", f * 12, 2), g = G(ctx, 0);
  lp.frequency.setValueAtTime(Math.min(16000, f * 16 * (0.5 + v)), t); lp.frequency.setTargetAtTime(f * 1.5, t, 0.09);
  const g2 = G(ctx, 0.5); o2.connect(g2);
  o1.connect(lp); g2.connect(lp); lp.connect(g); g.connect(out);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + 0.003); g.gain.setTargetAtTime(0, t + 0.004, 0.25);
  return tenu(g, [o1, o2], t, 0.06, 2.5);
};
E.acid = (ctx, out, m, v, t) => {
  const f = mtof(m), a = 0.2;
  const o = O(ctx, "sawtooth", f), lp = F(ctx, "lowpass", 300, 14 + v * 6), g = G(ctx, 0);
  lp.frequency.setValueAtTime(300 + 3200 * v * v, t); lp.frequency.setTargetAtTime(260, t + 0.005, 0.12);
  const sh = ctx.createWaveShaper(); sh.curve = courbe(1.6);
  o.connect(lp); lp.connect(sh); sh.connect(g); g.connect(out);
  adsr(ctx, g, t, a, 0.004, 0.3, 0.6);
  return tenu(g, [o], t, 0.03, 6);
};
E.cloche = (ctx, out, m, v, t) => {
  const f = mtof(m), a = 0.2 * (0.4 + v * 0.6);
  const car = O(ctx, "sine", f), mod = O(ctx, "sine", f * 3.5), mg = G(ctx, 0), g = G(ctx, 0);
  mg.gain.setValueAtTime(f * 4 * v, t); mg.gain.setTargetAtTime(f * 0.3, t, 0.5);
  mod.connect(mg); mg.connect(car.frequency); car.connect(g); g.connect(out);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + 0.002); g.gain.setTargetAtTime(0, t + 0.01, 0.9);
  return tenu(g, [car, mod], t, 0.3, 6);
};
E.sub = (ctx, out, m, v, t) => {
  const f = mtof(m), a = 0.45 * (0.5 + v * 0.5);
  const o = O(ctx, "sine", f), o2 = O(ctx, "triangle", f), g = G(ctx, 0), g2 = G(ctx, 0.25);
  o2.connect(g2); g2.connect(g); o.connect(g); g.connect(out);
  adsr(ctx, g, t, a, 0.006, 0.2, 0.9);
  return tenu(g, [o, o2], t, 0.05, 12);
};

// ------------------------------------------------------------ le moteur : console + jeu des notes
const coupeHz = c => 120 * Math.pow(20000 / 120, clamp(c, 0, 1));
export function creerSon(ctx, dest, bpm) {
  const master = G(ctx, 0.8);
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14; comp.knee.value = 8; comp.ratio.value = 2.5; comp.attack.value = 0.006; comp.release.value = 0.2;
  const lim = ctx.createDynamicsCompressor();
  lim.threshold.value = -1.5; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.1;
  const analyse = ctx.createAnalyser(); analyse.fftSize = 2048;
  master.connect(comp); comp.connect(lim); lim.connect(analyse); analyse.connect(dest || ctx.destination);
  // réverb
  const rev = ctx.createConvolver(); rev.buffer = cache(ctx).ir || (cache(ctx).ir = impulsion(ctx, 2.4, 2.8));
  const revIn = F(ctx, "highpass", 250, 0.5), revOut = G(ctx, 0.8);
  revIn.connect(rev); rev.connect(revOut); revOut.connect(master);
  // écho ping-pong (3 doubles-croches)
  const dl = ctx.createDelay(3), dr = ctx.createDelay(3), fb = G(ctx, 0.38), elp = F(ctx, "lowpass", 3500, 0.5);
  const echoIn = G(ctx, 1), echoOut = G(ctx, 0.7), mg = ctx.createChannelMerger(2);
  echoIn.connect(elp); elp.connect(dl); dl.connect(dr); dr.connect(fb); fb.connect(dl);
  dl.connect(mg, 0, 0); dr.connect(mg, 0, 1); mg.connect(echoOut); echoOut.connect(master);
  function tempo(b) { const s = 60 / b / 4 * 3; dl.delayTime.setValueAtTime(s, ctx.currentTime); dr.delayTime.setValueAtTime(s, ctx.currentTime); }
  tempo(bpm || 120);

  const tranches = new Map();
  function tranche(id) {
    let s = tranches.get(id);
    if (s) return s;
    const entree = G(ctx, 1), filtre = F(ctx, "lowpass", 20000, 0.7), vol = G(ctx, 0.8), pan = ctx.createStereoPanner();
    const sRev = G(ctx, 0), sEcho = G(ctx, 0), an = ctx.createAnalyser(); an.fftSize = 256;
    entree.connect(filtre); filtre.connect(vol); vol.connect(pan); pan.connect(master); pan.connect(an);
    vol.connect(sRev); sRev.connect(revIn); vol.connect(sEcho); sEcho.connect(echoIn);
    s = { entree, filtre, vol, pan, sRev, sEcho, an, etat: {} };
    tranches.set(id, s);
    return s;
  }
  // c : un canal du projet ; actif : faux si coupé (mute / solo d'un autre)
  function regler(c, actif, immediat) {
    const s = tranche(c.id), t = ctx.currentTime, k = immediat ? 0.001 : 0.02;
    const reg = (p, v) => immediat ? p.setValueAtTime(v, t) : p.setTargetAtTime(v, t, k);
    reg(s.vol.gain, actif ? clamp(c.vol, 0, 1.25) : 0);
    reg(s.pan.pan, clamp(c.pan || 0, -1, 1));
    reg(s.sRev.gain, clamp(c.rev || 0, 0, 1));
    reg(s.sEcho.gain, clamp(c.echo || 0, 0, 1));
    reg(s.filtre.frequency, coupeHz(c.coupe ?? 1));
  }
  function volumeMaitre(v, immediat) {
    if (immediat) master.gain.setValueAtTime(v, ctx.currentTime); else master.gain.setTargetAtTime(v, ctx.currentTime, 0.02);
  }
  // joue une note ; dur en secondes (null = laisser sonner)
  function jouer(c, midi, vel, t, dur) {
    const s = tranche(c.id), def = SON[c.son] || SON.piano, v = clamp((vel || 100) / 127, 0.05, 1);
    t = Math.max(t, ctx.currentTime);
    let voix;
    try {
      if (def.kit) voix = VOIX.batterie(ctx, s.entree, midi, v, t, s.etat);
      else if (def.o) voix = VOIX[def.id](ctx, s.entree, midi, v, t, s.etat);
      else voix = E[def.id](ctx, s.entree, midi, v, t, s.etat);
    } catch (e) { console.warn("Trame : son", def.id, e); return aucun; }
    if (voix && dur != null && def.type === "mel" && voix.arreter) voix.arreter(t + Math.max(0.03, dur));
    return voix || aucun;
  }
  return { ctx, tranche, regler, jouer, tempo, volumeMaitre, analyse };
}
