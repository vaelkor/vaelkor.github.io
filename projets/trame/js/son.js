// Trame — le moteur de son : sons électroniques faits maison + les 13 instruments d'Orchestre,
// une tranche de console par canal (filtre, volume, panoramique, envois réverb / écho), un master avec limiteur.
// Le même moteur sert à l'écoute (AudioContext) et à l'export WAV (OfflineAudioContext).
import { VOIX } from "../../orchestre/js/audio.js?v=2";

export const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ------------------------------------------------------------ la liste des sons (par famille)
// type : "batt" (un coup, la hauteur ne fait que l'accorder) | "mel" (notes tenues)
// o : instrument d'Orchestre (voix = son nom dans Orchestre) ; kit + gm : un élément de la batterie acoustique d'Orchestre
export const FAMILLES = ["Batterie électro", "Batterie acoustique", "Percussions", "Basses", "Synthés", "Nappes", "Claviers", "Guitares", "Orchestre", "Vents", "Effets"];
export const SONS = [
  // Batterie électro
  { id: "kick", nom: "Kick", icone: "🥁", couleur: "#f43f5e", type: "batt", note: 60, gm: 36, f: 0 },
  { id: "kickdur", nom: "Kick dur", icone: "🔨", couleur: "#e11d48", type: "batt", note: 60, gm: 36, f: 0 },
  { id: "kickdoux", nom: "Kick lo-fi", icone: "🧸", couleur: "#fb7185", type: "batt", note: 60, gm: 36, f: 0 },
  { id: "snare", nom: "Caisse claire", icone: "🪘", couleur: "#f97316", type: "batt", note: 60, gm: 38, f: 0 },
  { id: "snaretrap", nom: "Snare trap", icone: "⚡", couleur: "#fb923c", type: "batt", note: 60, gm: 40, f: 0 },
  { id: "clap", nom: "Clap", icone: "👏", couleur: "#f59e0b", type: "batt", note: 60, gm: 39, f: 0 },
  { id: "snap", nom: "Claquement de doigts", icone: "🫰", couleur: "#fbbf24", type: "batt", note: 60, gm: 39, f: 0 },
  { id: "hat", nom: "Charley fermé", icone: "🔔", couleur: "#eab308", type: "batt", note: 60, gm: 42, f: 0 },
  { id: "ohat", nom: "Charley ouvert", icone: "🔕", couleur: "#facc15", type: "batt", note: 60, gm: 46, f: 0 },
  { id: "rim", nom: "Rimshot", icone: "🥢", couleur: "#a3e635", type: "batt", note: 60, gm: 37, f: 0 },
  { id: "tome", nom: "Tom électro", icone: "🛢️", couleur: "#f472b6", type: "batt", note: 60, gm: 45, f: 0 },
  { id: "crash", nom: "Cymbale électro", icone: "💫", couleur: "#fde047", type: "batt", note: 60, gm: 49, f: 0 },
  // Batterie acoustique (celle d'Orchestre)
  { id: "ac_kick", nom: "Grosse caisse", icone: "🥁", couleur: "#ef4444", type: "batt", note: 60, gm: 36, kit: 36, f: 1 },
  { id: "ac_snare", nom: "Caisse claire (acoustique)", icone: "🪘", couleur: "#f97316", type: "batt", note: 60, gm: 38, kit: 38, f: 1 },
  { id: "ac_cercle", nom: "Coup de cercle", icone: "🥢", couleur: "#fdba74", type: "batt", note: 60, gm: 37, kit: 37, f: 1 },
  { id: "ac_hat", nom: "Charley (acoustique)", icone: "🔔", couleur: "#eab308", type: "batt", note: 60, gm: 42, kit: 42, f: 1 },
  { id: "ac_hatpied", nom: "Charley au pied", icone: "🦶", couleur: "#ca8a04", type: "batt", note: 60, gm: 44, kit: 44, f: 1 },
  { id: "ac_ohat", nom: "Charley ouvert (acoustique)", icone: "🔕", couleur: "#facc15", type: "batt", note: 60, gm: 46, kit: 46, f: 1 },
  { id: "ac_tom1", nom: "Tom aigu", icone: "🛢️", couleur: "#f472b6", type: "batt", note: 60, gm: 48, kit: 48, f: 1 },
  { id: "ac_tom2", nom: "Tom médium", icone: "🛢️", couleur: "#e879f9", type: "batt", note: 60, gm: 45, kit: 45, f: 1 },
  { id: "ac_tom3", nom: "Tom basse", icone: "🛢️", couleur: "#c084fc", type: "batt", note: 60, gm: 41, kit: 41, f: 1 },
  { id: "ac_crash", nom: "Crash", icone: "💥", couleur: "#fde047", type: "batt", note: 60, gm: 49, kit: 49, f: 1 },
  { id: "ac_china", nom: "China", icone: "🀄", couleur: "#fef08a", type: "batt", note: 60, gm: 52, kit: 52, f: 1 },
  { id: "ac_splash", nom: "Splash", icone: "💦", couleur: "#fef9c3", type: "batt", note: 60, gm: 55, kit: 55, f: 1 },
  { id: "ac_ride", nom: "Ride", icone: "🛎️", couleur: "#d9f99d", type: "batt", note: 60, gm: 51, kit: 51, f: 1 },
  { id: "kit", nom: "Batterie complète (au clavier)", icone: "🥁", couleur: "#e879f9", type: "batt", note: 36, gm: null, kit: true, f: 1 },
  // Percussions
  { id: "perc", nom: "Conga", icone: "🪇", couleur: "#84cc16", type: "batt", note: 60, gm: 63, f: 2 },
  { id: "bongo", nom: "Bongo", icone: "🪘", couleur: "#65a30d", type: "batt", note: 60, gm: 60, f: 2 },
  { id: "cowbell", nom: "Cloche à vache", icone: "🐄", couleur: "#bef264", type: "batt", note: 60, gm: 56, f: 2 },
  { id: "shaker", nom: "Shaker", icone: "🧂", couleur: "#d9f99d", type: "batt", note: 60, gm: 70, f: 2 },
  { id: "tamb", nom: "Tambourin", icone: "🪇", couleur: "#fde68a", type: "batt", note: 60, gm: 54, f: 2 },
  { id: "triangle", nom: "Triangle", icone: "🔺", couleur: "#e0f2fe", type: "batt", note: 60, gm: 81, f: 2 },
  { id: "woodblock", nom: "Wood-block", icone: "🪵", couleur: "#d6a26b", type: "batt", note: 60, gm: 76, f: 2 },
  { id: "timbales", nom: "Timbales d'orchestre", icone: "🥁", couleur: "#b45309", type: "mel", note: 40, prog: 47, f: 2 },
  // Basses
  { id: "k808", nom: "808", icone: "💥", couleur: "#fb7185", type: "mel", note: 36, prog: 38, f: 3 },
  { id: "sub", nom: "Sub basse", icone: "🔊", couleur: "#f472b6", type: "mel", note: 36, prog: 38, f: 3 },
  { id: "reese", nom: "Basse Reese", icone: "🌊", couleur: "#818cf8", type: "mel", note: 36, prog: 38, f: 3 },
  { id: "wobble", nom: "Wobble (dubstep)", icone: "〰️", couleur: "#a855f7", type: "mel", note: 36, prog: 38, f: 3 },
  { id: "moog", nom: "Basse analogique", icone: "🎛️", couleur: "#f59e0b", type: "mel", note: 36, prog: 39, f: 3 },
  { id: "slap", nom: "Basse slap", icone: "👊", couleur: "#fb923c", type: "mel", note: 40, prog: 36, f: 3 },
  { id: "acid", nom: "Acid 303", icone: "🧪", couleur: "#4ade80", type: "mel", note: 48, prog: 87, f: 3 },
  { id: "basse", nom: "Basse électrique", icone: "🎸", couleur: "#a3e635", type: "mel", note: 40, prog: 33, o: "basse", f: 3 },
  // Synthés
  { id: "supersaw", nom: "Supersaw", icone: "🌈", couleur: "#a78bfa", type: "mel", note: 60, prog: 81, f: 4 },
  { id: "pluck", nom: "Pluck", icone: "💧", couleur: "#22d3ee", type: "mel", note: 72, prog: 45, f: 4 },
  { id: "leadsaw", nom: "Lead scie", icone: "🗡️", couleur: "#c084fc", type: "mel", note: 72, prog: 81, f: 4 },
  { id: "lead", nom: "Lead doux", icone: "⚡", couleur: "#d8b4fe", type: "mel", note: 72, prog: 80, o: "lead", f: 4 },
  { id: "chip", nom: "Chiptune (8 bits)", icone: "👾", couleur: "#34d399", type: "mel", note: 72, prog: 80, f: 4 },
  { id: "brass", nom: "Brass synthé", icone: "📯", couleur: "#fbbf24", type: "mel", note: 60, prog: 62, f: 4 },
  { id: "cloche", nom: "Cloche FM", icone: "🛎️", couleur: "#67e8f9", type: "mel", note: 72, prog: 14, f: 4 },
  { id: "vox", nom: "Chœur « ah »", icone: "🗣️", couleur: "#f0abfc", type: "mel", note: 60, prog: 52, f: 4 },
  // Nappes
  { id: "nappe", nom: "Nappe", icone: "🌌", couleur: "#818cf8", type: "mel", note: 60, prog: 89, o: "nappe", f: 5 },
  { id: "padchaud", nom: "Pad chaud", icone: "🔥", couleur: "#fb923c", type: "mel", note: 60, prog: 89, f: 5 },
  { id: "padverre", nom: "Pad de verre", icone: "🔮", couleur: "#a5f3fc", type: "mel", note: 60, prog: 92, f: 5 },
  { id: "cordesynth", nom: "Cordes synthé", icone: "🎞️", couleur: "#fcd34d", type: "mel", note: 60, prog: 50, f: 5 },
  // Claviers
  { id: "piano", nom: "Piano", icone: "🎹", couleur: "#38bdf8", type: "mel", note: 60, prog: 0, o: "piano", f: 6 },
  { id: "epiano", nom: "Piano électrique", icone: "🎛️", couleur: "#f472b6", type: "mel", note: 60, prog: 4, o: "epiano", f: 6 },
  { id: "orgue", nom: "Orgue", icone: "⛪", couleur: "#f59e0b", type: "mel", note: 60, prog: 16, o: "orgue", f: 6 },
  { id: "clavecin", nom: "Clavecin", icone: "🏰", couleur: "#fde68a", type: "mel", note: 60, prog: 6, f: 6 },
  { id: "boite", nom: "Boîte à musique", icone: "🎁", couleur: "#fbcfe8", type: "mel", note: 76, prog: 10, f: 6 },
  { id: "vibra", nom: "Vibraphone", icone: "🌀", couleur: "#93c5fd", type: "mel", note: 67, prog: 11, f: 6 },
  { id: "marimba", nom: "Marimba", icone: "🪵", couleur: "#fdba74", type: "mel", note: 72, prog: 12, o: "marimba", f: 6 },
  { id: "kalimba", nom: "Kalimba", icone: "🎐", couleur: "#fcd9b6", type: "mel", note: 72, prog: 108, f: 6 },
  { id: "steel", nom: "Steel drum", icone: "🏝️", couleur: "#5eead4", type: "mel", note: 67, prog: 114, f: 6 },
  // Guitares
  { id: "guitare", nom: "Guitare saturée", icone: "🎸", couleur: "#ef4444", type: "mel", note: 40, prog: 30, o: "guitare", f: 7 },
  { id: "guitare_d", nom: "Guitare saturée (doublage)", icone: "🎸", couleur: "#dc2626", type: "mel", note: 40, prog: 30, f: 7 },
  { id: "palm", nom: "Guitare palm mute", icone: "✋", couleur: "#b91c1c", type: "mel", note: 40, prog: 29, f: 7 },
  { id: "glead", nom: "Guitare lead (solo)", icone: "🔥", couleur: "#f87171", type: "mel", note: 64, prog: 30, f: 7 },
  { id: "gacous", nom: "Guitare acoustique", icone: "🪕", couleur: "#d6a26b", type: "mel", note: 52, prog: 25, f: 7 },
  { id: "harpe", nom: "Harpe", icone: "🪕", couleur: "#86efac", type: "mel", note: 60, prog: 46, o: "harpe", f: 7 },
  // Orchestre
  { id: "violon", nom: "Violons", icone: "🎻", couleur: "#fb923c", type: "mel", note: 67, prog: 48, o: "violon", f: 8 },
  { id: "violoncelle", nom: "Violoncelles", icone: "🎻", couleur: "#c2410c", type: "mel", note: 48, prog: 42, o: "violon", f: 8 },
  { id: "pizz", nom: "Pizzicato", icone: "🤏", couleur: "#fdba74", type: "mel", note: 60, prog: 45, f: 8 },
  { id: "cuivres", nom: "Cuivres (section)", icone: "📯", couleur: "#eab308", type: "mel", note: 55, prog: 61, f: 8 },
  { id: "trompette", nom: "Trompette", icone: "🎺", couleur: "#facc15", type: "mel", note: 67, prog: 56, o: "trompette", f: 8 },
  // Vents
  { id: "flute", nom: "Flûte", icone: "🪈", couleur: "#5eead4", type: "mel", note: 72, prog: 73, o: "flute", f: 9 },
  { id: "ocarina", nom: "Ocarina", icone: "🥚", couleur: "#99f6e4", type: "mel", note: 72, prog: 79, f: 9 },
  // Effets
  { id: "riser", nom: "Montée (riser)", icone: "🚀", couleur: "#38bdf8", type: "mel", note: 60, prog: 122, f: 10 },
  { id: "impact", nom: "Impact", icone: "☄️", couleur: "#64748b", type: "batt", note: 60, gm: 49, f: 10 },
  { id: "zap", nom: "Laser", icone: "🔫", couleur: "#22d3ee", type: "batt", note: 60, gm: 81, f: 10 },
  { id: "whoosh", nom: "Souffle (whoosh)", icone: "🌬️", couleur: "#cbd5e1", type: "mel", note: 60, prog: 122, f: 10 },
];
// anciens noms de sons (projets du 16/12)
export const ALIAS = { violons: "violon" };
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

// ------------------------------------------------------------ encore des sons (16/12) : batterie, percussions, basses, synthés, nappes, claviers, guitares, orchestre, effets
function coupSimple(ctx, out, t, { f0, f1, tauF = 0.04, tau, a, type = "sine", fin = 1 }) {
  const o = O(ctx, type, f0), g = G(ctx, 0);
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + tauF);
  g.gain.setValueAtTime(a, t); g.gain.setTargetAtTime(0, t + 0.002, tau);
  o.connect(g); g.connect(out); o.start(t); o.stop(t + fin);
}
function bruitFiltre(ctx, out, t, { filtres, a, att = 0.001, tau, fin = 1 }) {
  const n = bruit(ctx), g = G(ctx, 0);
  let x = n; for (const [ty, f, q] of filtres) { const fl = F(ctx, ty, f, q); x.connect(fl); x = fl; }
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + att); g.gain.setTargetAtTime(0, t + att, tau);
  x.connect(g); g.connect(out); n.start(t); n.stop(t + fin);
  return g;
}
E.kickdur = (ctx, out, m, v, t) => {
  const r = accord(m), a = 0.9 * Math.pow(v, 1.1);
  const o = O(ctx, "sine", 200 * r), g = G(ctx, 0), sh = ctx.createWaveShaper(); sh.curve = courbe(6);
  o.frequency.setValueAtTime(260 * r, t); o.frequency.exponentialRampToValueAtTime(52 * r, t + 0.07);
  g.gain.setValueAtTime(a, t); g.gain.setTargetAtTime(0, t + 0.08, 0.2);
  const lp = F(ctx, "lowpass", 3000, 0.7);
  o.connect(sh); sh.connect(lp); lp.connect(g); g.connect(out); o.start(t); o.stop(t + 1.2);
  bruitFiltre(ctx, out, t, { filtres: [["highpass", 3000, 0.7]], a: a * 0.5, tau: 0.006, fin: 0.06 });
  return aucun;
};
E.kickdoux = (ctx, out, m, v, t) => {
  const r = accord(m), a = 0.8 * Math.pow(v, 1.2), lp = F(ctx, "lowpass", 900, 0.5); lp.connect(out);
  coupSimple(ctx, lp, t, { f0: 120 * r, f1: 50 * r, tauF: 0.06, tau: 0.12, a, fin: 0.8 });
  bruitFiltre(ctx, lp, t, { filtres: [["lowpass", 2000, 0.5]], a: a * 0.15, tau: 0.01, fin: 0.1 });
  return aucun;
};
E.snaretrap = (ctx, out, m, v, t) => {
  const r = accord(m), a = 0.75 * Math.pow(v, 1.2);
  coupSimple(ctx, out, t, { f0: 330 * r, f1: 220 * r, tauF: 0.02, tau: 0.03, a: a * 0.6, type: "triangle", fin: 0.3 });
  bruitFiltre(ctx, out, t, { filtres: [["highpass", 2600 * r, 0.8], ["peaking", 6000, 1]], a, tau: 0.055, fin: 0.4 });
  return aucun;
};
E.snap = (ctx, out, m, v, t) => {
  const r = accord(m), a = 0.8 * Math.pow(v, 1.2);
  bruitFiltre(ctx, out, t, { filtres: [["bandpass", 2400 * r, 3]], a, tau: 0.018, fin: 0.15 });
  coupSimple(ctx, out, t, { f0: 1800 * r, f1: 1200 * r, tauF: 0.01, tau: 0.008, a: a * 0.4, fin: 0.05 });
  return aucun;
};
E.tome = (ctx, out, m, v, t) => {
  const r = accord(m), a = 0.8 * Math.pow(v, 1.2);
  coupSimple(ctx, out, t, { f0: 220 * r, f1: 110 * r, tauF: 0.12, tau: 0.22, a, fin: 1.2 });
  bruitFiltre(ctx, out, t, { filtres: [["bandpass", 900 * r, 1]], a: a * 0.15, tau: 0.02, fin: 0.1 });
  return aucun;
};
E.bongo = (ctx, out, m, v, t) => {
  const r = accord(m), a = 0.6 * Math.pow(v, 1.2);
  coupSimple(ctx, out, t, { f0: 560 * r, f1: 430 * r, tauF: 0.02, tau: 0.07, a, fin: 0.5 });
  return aucun;
};
E.cowbell = (ctx, out, m, v, t) => {
  const r = accord(m), a = 0.25 * Math.pow(v, 1.2), bp = F(ctx, "bandpass", 800 * r, 1.2), g = G(ctx, 0);
  const o1 = O(ctx, "square", 587 * r), o2 = O(ctx, "square", 845 * r);
  g.gain.setValueAtTime(a, t); g.gain.setTargetAtTime(a * 0.3, t + 0.005, 0.02); g.gain.setTargetAtTime(0, t + 0.03, 0.18);
  o1.connect(bp); o2.connect(bp); bp.connect(g); g.connect(out); lancer([o1, o2], t, t + 1);
  return aucun;
};
E.shaker = (ctx, out, m, v, t) => {
  const r = accord(m);
  bruitFiltre(ctx, out, t, { filtres: [["highpass", 5500 * r, 0.8]], a: 0.35 * Math.pow(v, 1.3), att: 0.012, tau: 0.035, fin: 0.25 });
  return aucun;
};
E.tamb = (ctx, out, m, v, t) => {
  const r = accord(m), a = 0.3 * Math.pow(v, 1.3), fin = t + 0.6;
  const src = metal(ctx, t, fin, r * 2.3), hp = F(ctx, "highpass", 7000, 0.6), g = G(ctx, 0);
  [0, 0.008, 0.017].forEach(d => { g.gain.setValueAtTime(a, t + d); g.gain.setTargetAtTime(a * 0.3, t + d + 0.002, 0.006); });
  g.gain.setTargetAtTime(0, t + 0.03, 0.09);
  src.connect(hp); hp.connect(g); g.connect(out);
  bruitFiltre(ctx, out, t, { filtres: [["highpass", 8000, 0.7]], a: a * 0.6, att: 0.004, tau: 0.08, fin: 0.5 });
  return aucun;
};
E.triangle = (ctx, out, m, v, t) => {
  const r = accord(m), a = 0.12 * Math.pow(v, 1.1);
  [[1, 1], [2.76, 0.5], [5.4, 0.35], [8.9, 0.2]].forEach(([k, b]) => coupSimple(ctx, out, t, { f0: 1300 * r * k, f1: 1300 * r * k, tauF: 1, tau: 0.9 / Math.sqrt(k), a: a * b, fin: 3 }));
  return aucun;
};
E.woodblock = (ctx, out, m, v, t) => {
  const r = accord(m), a = 0.6 * Math.pow(v, 1.2);
  coupSimple(ctx, out, t, { f0: 1050 * r, f1: 1000 * r, tauF: 0.02, tau: 0.035, a, fin: 0.3 });
  bruitFiltre(ctx, out, t, { filtres: [["bandpass", 2200 * r, 4]], a: a * 0.3, tau: 0.01, fin: 0.06 });
  return aucun;
};
E.timbales = (ctx, out, m, v, t) => {
  const f = mtof(m), a = 0.5 * Math.pow(v, 1.1);
  [[1, 1, 1.4], [1.5, 0.45, 0.9], [1.99, 0.3, 0.7], [2.44, 0.15, 0.5]].forEach(([k, b, tau]) => coupSimple(ctx, out, t, { f0: f * k * 1.02, f1: f * k, tauF: 0.08, tau, a: a * b, fin: 4 }));
  bruitFiltre(ctx, out, t, { filtres: [["lowpass", 600, 0.7]], a: a * 0.5, tau: 0.04, fin: 0.3 });
  return aucun;
};
E.impact = (ctx, out, m, v, t) => {
  const r = accord(m), a = 0.9 * Math.pow(v, 1.1);
  coupSimple(ctx, out, t, { f0: 110 * r, f1: 28 * r, tauF: 0.6, tau: 0.7, a, fin: 3 });
  const g = bruitFiltre(ctx, out, t, { filtres: [["lowpass", 5000, 0.7]], a: a * 0.6, tau: 0.5, fin: 3 }); void g;
  return aucun;
};
E.zap = (ctx, out, m, v, t) => {
  const r = accord(m), a = 0.25 * Math.pow(v, 1.1);
  coupSimple(ctx, out, t, { f0: 3200 * r, f1: 90 * r, tauF: 0.25, tau: 0.12, a, type: "square", fin: 0.5 });
  return aucun;
};
// basses
E.reese = (ctx, out, m, v, t) => {
  const f = mtof(m), a = 0.16 * (0.6 + v * 0.4), lp = F(ctx, "lowpass", 520, 1.5), g = G(ctx, 0);
  const os = [O(ctx, "sawtooth", f, -14), O(ctx, "sawtooth", f, 14), O(ctx, "sine", f / 2)];
  os.forEach(o => o.connect(lp)); lp.connect(g); g.connect(out);
  adsr(ctx, g, t, a, 0.01, 0.3, 0.9);
  return tenu(g, os, t, 0.08, 12);
};
E.wobble = (ctx, out, m, v, t, etat) => {
  const f = mtof(m), a = 0.17, bpm = etat.bpm || 140;
  const os = [O(ctx, "sawtooth", f, -6), O(ctx, "square", f, 6), O(ctx, "sine", f / 2)];
  const lp = F(ctx, "lowpass", 400, 9), lfo = O(ctx, "sine", bpm / 60 * 2), lg = G(ctx, 900), g = G(ctx, 0);
  lp.frequency.value = 1100; lfo.connect(lg); lg.connect(lp.frequency);
  const sh = ctx.createWaveShaper(); sh.curve = courbe(2.5);
  os.forEach(o => o.connect(lp)); lp.connect(sh); sh.connect(g); g.connect(out);
  adsr(ctx, g, t, a, 0.01, 0.2, 1);
  return tenu(g, [...os, lfo], t, 0.05, 12);
};
E.moog = (ctx, out, m, v, t) => {
  const f = mtof(m), a = 0.22, lp = F(ctx, "lowpass", 200, 6), g = G(ctx, 0);
  lp.frequency.setValueAtTime(f * (4 + 14 * v), t); lp.frequency.setTargetAtTime(f * 2.5, t + 0.005, 0.15);
  const os = [O(ctx, "sawtooth", f), O(ctx, "square", f / 2, 4)];
  os.forEach(o => o.connect(lp)); lp.connect(g); g.connect(out);
  adsr(ctx, g, t, a, 0.004, 0.25, 0.75);
  return tenu(g, os, t, 0.05, 12);
};
E.slap = (ctx, out, m, v, t) => {
  const f = mtof(m), a = 0.3 * (0.5 + v * 0.5), lp = F(ctx, "lowpass", 200, 3), g = G(ctx, 0);
  lp.frequency.setValueAtTime(f * 22, t); lp.frequency.setTargetAtTime(f * 3, t + 0.004, 0.06);
  const os = [O(ctx, "sawtooth", f), O(ctx, "sine", f)];
  os.forEach(o => o.connect(lp)); lp.connect(g); g.connect(out);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + 0.002); g.gain.setTargetAtTime(a * 0.5, t + 0.01, 0.1); g.gain.setTargetAtTime(0, t + 0.2, 0.6);
  return tenu(g, os, t, 0.05, 4);
};
// synthés
function pulse(ctx, duty) {
  const c = cache(ctx), k = "pulse" + duty;
  if (c[k]) return c[k];
  const n = 48, re = new Float32Array(n), im = new Float32Array(n);
  for (let i = 1; i < n; i++) im[i] = 2 / (i * Math.PI) * Math.sin(i * Math.PI * duty);
  return (c[k] = ctx.createPeriodicWave(re, im));
}
E.chip = (ctx, out, m, v, t) => {
  const f = mtof(m), a = 0.11 * (0.6 + v * 0.4), o = ctx.createOscillator(), g = G(ctx, 0);
  o.setPeriodicWave(pulse(ctx, 0.25)); o.frequency.value = f;
  o.connect(g); g.connect(out);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + 0.002); g.gain.setTargetAtTime(a * 0.8, t + 0.01, 0.2);
  return tenu(g, [o], t, 0.015, 12);
};
function vibrato(ctx, oscs, t, vit = 5.5, cents = 14, retard = 0.25) {
  const l = O(ctx, "sine", vit), lg = G(ctx, 0);
  lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(cents, t + retard + 0.3);
  l.connect(lg); oscs.forEach(o => lg.connect(o.detune));
  return l;
}
E.leadsaw = (ctx, out, m, v, t) => {
  const f = mtof(m), a = 0.11 * (0.6 + v * 0.4), lp = F(ctx, "lowpass", Math.min(14000, f * 10), 0.8), g = G(ctx, 0);
  const os = [O(ctx, "sawtooth", f, -8), O(ctx, "sawtooth", f, 8), O(ctx, "square", f / 2)];
  const gs = G(ctx, 0.3); os[2].connect(gs); gs.connect(lp); os[0].connect(lp); os[1].connect(lp);
  const vib = vibrato(ctx, os, t);
  lp.connect(g); g.connect(out);
  adsr(ctx, g, t, a, 0.006, 0.3, 0.85);
  return tenu(g, [...os, vib], t, 0.08, 12);
};
function cuivre(ctx, out, m, v, t, voix, sombre) {
  const f = mtof(m), a = (sombre ? 0.07 : 0.085) * (0.5 + v * 0.5), lp = F(ctx, "lowpass", f * 2, 1.2), g = G(ctx, 0);
  lp.frequency.setValueAtTime(f * 1.5, t); lp.frequency.linearRampToValueAtTime(f * (sombre ? 4.5 : 7) * (0.6 + v * 0.5), t + 0.07); lp.frequency.setTargetAtTime(f * (sombre ? 3 : 4.5), t + 0.08, 0.3);
  const os = voix.map((d, i) => { const o = O(ctx, "sawtooth", f, d); const p = ctx.createStereoPanner(); p.pan.value = voix.length > 1 ? (i / (voix.length - 1) - 0.5) * 0.6 : 0; o.connect(p); p.connect(lp); return o; });
  const vib = vibrato(ctx, os, t, 5, 8, 0.4);
  lp.connect(g); g.connect(out);
  adsr(ctx, g, t, a, 0.05, 0.4, 0.8);
  return tenu(g, [...os, vib], t, 0.12, 12);
}
E.brass = (ctx, out, m, v, t) => cuivre(ctx, out, m, v, t, [-7, 0, 7], false);
E.cuivres = (ctx, out, m, v, t) => cuivre(ctx, out, m, v, t, [-12, -4, 4, 12], true);
function formants(ctx, out, f, a, t, att, voix, freqs) {
  const g = G(ctx, 0), somme = G(ctx, 1);
  const os = voix.map(d => { const o = O(ctx, "sawtooth", f, d); o.connect(somme); return o; });
  freqs.forEach(([ff, q, gain]) => { const b = F(ctx, "bandpass", ff, q), gg = G(ctx, gain); somme.connect(b); b.connect(gg); gg.connect(g); });
  g.connect(out);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + att);
  return { g, os };
}
E.vox = (ctx, out, m, v, t) => {
  const f = mtof(m), { g, os } = formants(ctx, out, f, 0.32 * (0.5 + v * 0.5), t, 0.18, [-10, 0, 9], [[800, 6, 1], [1150, 7, 0.6], [2900, 9, 0.25], [400, 3, 0.4]]);
  const vib = vibrato(ctx, os, t, 5, 12, 0.3);
  return tenu(g, [...os, vib], t, 0.3, 12);
};
// nappes
function nappeSaw(ctx, out, m, v, t, { voix, coupe, att, rel, a, lfo }) {
  const f = mtof(m), lp = F(ctx, "lowpass", Math.min(16000, f * coupe), 0.6), g = G(ctx, 0);
  const os = voix.map((d, i) => { const o = O(ctx, "sawtooth", f * (i === voix.length - 1 && voix.length > 3 ? 0.5 : 1), d); const p = ctx.createStereoPanner(); p.pan.value = (i / Math.max(1, voix.length - 1) - 0.5) * 1.2; o.connect(p); p.connect(lp); return o; });
  const extra = [];
  if (lfo) { const l = O(ctx, "sine", lfo), lg = G(ctx, f * coupe * 0.25); l.connect(lg); lg.connect(lp.frequency); extra.push(l); }
  lp.connect(g); g.connect(out);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a * (0.6 + v * 0.4), t + att);
  return tenu(g, [...os, ...extra], t, rel, 14);
}
E.padchaud = (ctx, out, m, v, t) => nappeSaw(ctx, out, m, v, t, { voix: [-12, -5, 3, 11], coupe: 3, att: 0.6, rel: 0.6, a: 0.06, lfo: 0.3 });
E.cordesynth = (ctx, out, m, v, t) => nappeSaw(ctx, out, m, v, t, { voix: [-9, 0, 9], coupe: 6, att: 0.25, rel: 0.3, a: 0.07 });
E.padverre = (ctx, out, m, v, t) => {
  const f = mtof(m), a = 0.12 * (0.5 + v * 0.5);
  const car = O(ctx, "sine", f), car2 = O(ctx, "sine", f * 2, 6), mod = O(ctx, "sine", f * 2), mg = G(ctx, f * 1.2), g = G(ctx, 0), g2 = G(ctx, 0.3);
  mod.connect(mg); mg.connect(car.frequency); car.connect(g); car2.connect(g2); g2.connect(g); g.connect(out);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + 0.4);
  return tenu(g, [car, car2, mod], t, 0.8, 14);
};
// claviers
E.clavecin = (ctx, out, m, v, t) => {
  const f = mtof(m), a = 0.13 * (0.6 + v * 0.4), hp = F(ctx, "highpass", f * 0.8, 0.5), lp = F(ctx, "lowpass", Math.min(16000, f * 14), 0.7), g = G(ctx, 0);
  const os = [O(ctx, "sawtooth", f, -3), ctx.createOscillator()]; os[1].setPeriodicWave(pulse(ctx, 0.15)); os[1].frequency.value = f * 2;
  os.forEach(o => o.connect(hp)); hp.connect(lp); lp.connect(g); g.connect(out);
  g.gain.setValueAtTime(a, t); g.gain.setTargetAtTime(0, t + 0.004, 0.6 + (90 - m) * 0.01);
  return tenu(g, os, t, 0.05, 5);
};
function cloches(ctx, out, f, a, t, partiels, fin = 5) {
  const g = G(ctx, 1); g.connect(out);
  const os = partiels.map(([k, b, tau]) => { const o = O(ctx, "sine", f * k), gg = G(ctx, 0); gg.gain.setValueAtTime(a * b, t); gg.gain.setTargetAtTime(0, t + 0.002, tau); o.connect(gg); gg.connect(g); return o; });
  return tenu(g, os, t, 0.25, fin);
}
E.boite = (ctx, out, m, v, t) => cloches(ctx, out, mtof(m), 0.16 * (0.5 + v * 0.5), t, [[1, 1, 0.9], [3.01, 0.35, 0.4], [5.98, 0.15, 0.2], [2, 0.2, 0.6]]);
E.kalimba = (ctx, out, m, v, t) => cloches(ctx, out, mtof(m), 0.2 * (0.5 + v * 0.5), t, [[1, 1, 0.55], [5.4, 0.25, 0.06], [2.01, 0.12, 0.3]], 3);
E.steel = (ctx, out, m, v, t) => cloches(ctx, out, mtof(m), 0.15 * (0.5 + v * 0.5), t, [[1, 1, 0.5], [2, 0.6, 0.35], [3.01, 0.3, 0.25], [4.2, 0.12, 0.15]], 3);
E.vibra = (ctx, out, m, v, t) => {
  const f = mtof(m), a = 0.16 * (0.5 + v * 0.5), trem = G(ctx, 1), l = O(ctx, "sine", 5.2), lg = G(ctx, 0.35);
  l.connect(lg); lg.connect(trem.gain); trem.connect(out);
  const voix = cloches(ctx, trem, f, a, t, [[1, 1, 1.4], [4, 0.25, 0.3], [10, 0.05, 0.08]], 6);
  l.start(t); l.stop(t + 6);
  return voix;
};
// guitares (la guitare saturée d'Orchestre, passée dans d'autres « amplis »)
E.guitare_d = (ctx, out, m, v, t, etat) => {
  const d = ctx.createDelay(0.05); d.delayTime.value = 0.013;
  const p1 = F(ctx, "peaking", 1700, 1); p1.gain.value = -3; const p2 = F(ctx, "peaking", 3300, 1); p2.gain.value = 3;
  d.connect(p1); p1.connect(p2); p2.connect(out);
  return VOIX.guitare(ctx, d, m - 0.0, v, t, etat);
};
E.palm = (ctx, out, m, v, t, etat) => {
  const lp = F(ctx, "lowpass", 1000, 0.9), g = G(ctx, 1.5); lp.connect(g); g.connect(out);
  const voix = VOIX.guitare(ctx, lp, m, v, t, etat);
  voix.arreter(t + 0.22);
  return voix;
};
E.glead = (ctx, out, m, v, t, etat) => {
  const pk = F(ctx, "peaking", 1600, 0.8); pk.gain.value = 6; const lp = F(ctx, "lowpass", 5500, 0.6); const g = G(ctx, 0.8);
  pk.connect(lp); lp.connect(g); g.connect(out);
  return VOIX.guitare(ctx, pk, m, v, t, etat);
};
E.gacous = (ctx, out, m, v, t) => {
  const f = mtof(m), a = 0.2 * (0.5 + v * 0.5), lp = F(ctx, "lowpass", f * 14, 0.8), g = G(ctx, 0);
  lp.frequency.setValueAtTime(Math.min(15000, f * 16), t); lp.frequency.setTargetAtTime(f * 3, t + 0.005, 0.25);
  const os = [O(ctx, "sawtooth", f, -2), O(ctx, "triangle", f, 3), O(ctx, "sine", f * 2)];
  os.forEach(o => o.connect(lp)); lp.connect(g); g.connect(out);
  g.gain.setValueAtTime(a, t); g.gain.setTargetAtTime(0, t + 0.003, 0.9);
  bruitFiltre(ctx, out, t, { filtres: [["bandpass", 3000, 1]], a: a * 0.4, tau: 0.006, fin: 0.05 });
  return tenu(g, os, t, 0.08, 5);
};
E.pizz = (ctx, out, m, v, t) => {
  const f = mtof(m), a = 0.22 * (0.5 + v * 0.5), lp = F(ctx, "lowpass", f * 5, 0.7), g = G(ctx, 0);
  const os = [O(ctx, "triangle", f), O(ctx, "sawtooth", f, 5)];
  os.forEach(o => o.connect(lp)); lp.connect(g); g.connect(out);
  g.gain.setValueAtTime(a, t); g.gain.setTargetAtTime(0, t + 0.003, 0.18);
  return tenu(g, os, t, 0.05, 2);
};
E.ocarina = (ctx, out, m, v, t) => {
  const f = mtof(m), a = 0.2 * (0.5 + v * 0.5), g = G(ctx, 0), os = [O(ctx, "sine", f), O(ctx, "sine", f * 2)];
  const g2 = G(ctx, 0.08); os[1].connect(g2); g2.connect(g); os[0].connect(g); g.connect(out);
  const vib = vibrato(ctx, os, t, 5, 10, 0.3);
  adsr(ctx, g, t, a, 0.05, 0.3, 0.9);
  const souffle = bruitFiltre(ctx, out, t, { filtres: [["bandpass", f * 2, 2]], a: a * 0.08, att: 0.03, tau: 0.3, fin: 0.6 }); void souffle;
  return tenu(g, [...os, vib], t, 0.08, 12);
};
// effets (ils utilisent la durée de la note)
E.riser = (ctx, out, m, v, t, etat, dur) => {
  const D = Math.max(0.3, dur || 2), r = accord(m), a = 0.25 * (0.5 + v * 0.5);
  const n = bruit(ctx), bp = F(ctx, "bandpass", 300 * r, 2), g = G(ctx, 0), o = O(ctx, "sawtooth", 110 * r), go = G(ctx, 0.05);
  bp.frequency.setValueAtTime(300 * r, t); bp.frequency.exponentialRampToValueAtTime(9000 * r, t + D);
  o.frequency.setValueAtTime(110 * r, t); o.frequency.exponentialRampToValueAtTime(880 * r, t + D);
  g.gain.setValueAtTime(0.001, t); g.gain.exponentialRampToValueAtTime(a, t + D); g.gain.setTargetAtTime(0, t + D, 0.05);
  n.connect(bp); o.connect(go); go.connect(bp); bp.connect(g); g.connect(out);
  lancer([n, o], t, t + D + 0.5);
  return aucun;
};
E.whoosh = (ctx, out, m, v, t, etat, dur) => {
  const D = Math.max(0.3, dur || 1), r = accord(m), a = 0.3 * (0.5 + v * 0.5);
  const n = bruit(ctx), bp = F(ctx, "bandpass", 400 * r, 1.5), g = G(ctx, 0);
  bp.frequency.setValueAtTime(400 * r, t); bp.frequency.exponentialRampToValueAtTime(5000 * r, t + D * 0.6); bp.frequency.exponentialRampToValueAtTime(600 * r, t + D);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + D * 0.6); g.gain.linearRampToValueAtTime(0, t + D);
  n.connect(bp); bp.connect(g); g.connect(out); lancer([n], t, t + D + 0.1);
  return aucun;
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
  let bpmCourant = bpm || 120;
  function tempo(b) { bpmCourant = b; const s = 60 / b / 4 * 3; dl.delayTime.setValueAtTime(s, ctx.currentTime); dr.delayTime.setValueAtTime(s, ctx.currentTime); }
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
      s.etat.bpm = bpmCourant;
      if (def.kit) voix = VOIX.batterie(ctx, s.entree, typeof def.kit === "number" ? def.kit : midi, v, t, s.etat);
      else if (def.o) voix = VOIX[def.o](ctx, s.entree, midi, v, t, s.etat);
      else voix = E[def.id](ctx, s.entree, midi, v, t, s.etat, dur);
    } catch (e) { console.warn("Trame : son", def.id, e); return aucun; }
    if (voix && dur != null && def.type === "mel" && voix.arreter) voix.arreter(t + Math.max(0.03, dur));
    return voix || aucun;
  }
  return { ctx, tranche, regler, jouer, tempo, volumeMaitre, analyse };
}
