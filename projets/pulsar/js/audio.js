// Pulsar — le son : un seul AudioContext, son horloge sert de référence pour tout le jeu
let ctx = null, maitre = null, busMusique = null, busEffets = null, bruit = null;
let ancreC = -1, ancreP = 0, dernier = 0;

export function contexte() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC({ latencyHint: "interactive" });
    maitre = ctx.createGain(); maitre.connect(ctx.destination);
    busMusique = ctx.createGain(); busMusique.connect(maitre);
    busEffets = ctx.createGain(); busEffets.connect(maitre);
    const n = ctx.sampleRate * 0.05; bruit = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = bruit.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (n / 6));
  }
  return ctx;
}
export async function reveiller() {
  const c = contexte();
  if (c.state !== "running") { try { await c.resume(); } catch (e) { /* pas de geste : tant pis */ } }
  return c;
}
export function volumes(musique, effets) {
  contexte();
  busMusique.gain.value = musique; busEffets.gain.value = effets;
}
// latence de sortie (le temps que le son met à sortir des haut-parleurs)
export function latenceSortie() {
  const c = contexte();
  const o = Number(c.outputLatency) || 0, b = Number(c.baseLatency) || 0;
  return Math.max(0, Math.min(0.5, o > 0 ? o : b));
}
// horloge lissée : ctx.currentTime avance par paquets, on interpole avec performance.now()
export function horloge() {
  const c = contexte(), t = c.currentTime, p = performance.now();
  if (c.state !== "running") { ancreC = t; ancreP = p; dernier = t; return t; }
  if (t !== ancreC) { ancreC = t; ancreP = p; }
  let e = t + Math.min(0.04, (p - ancreP) / 1000);
  if (e < dernier && dernier - e < 0.05) e = dernier;          // jamais en arrière
  dernier = e;
  return e;
}
export function remettreHorloge() { ancreC = -1; dernier = 0; }
// heure de l'horloge audio correspondant à un instant performance.now() (ex. event.timeStamp)
export function horlogeA(perf) {
  const h = horloge();
  return h - Math.max(0, (performance.now() - perf) / 1000);
}

export async function decoder(arrayBuffer) {
  const c = contexte();
  return await new Promise((ok, ko) => {
    const r = c.decodeAudioData(arrayBuffer, ok, e => ko(e || new Error("Ce fichier audio n'est pas lisible")));
    if (r && r.then) r.then(ok, ko);
  });
}
export function mono(buf) {
  const n = buf.length, m = new Float32Array(n), k = buf.numberOfChannels;
  for (let c = 0; c < k; c++) { const d = buf.getChannelData(c); for (let i = 0; i < n; i++) m[i] += d[i] / k; }
  return m;
}
export function jouer(buffer, quand, depuis = 0) {
  const c = contexte(), s = c.createBufferSource();
  s.buffer = buffer;
  const g = c.createGain(); s.connect(g); g.connect(busMusique);
  s.start(quand, depuis);
  return { source: s, gain: g, arreter(fondu = 0.15) {
    const t = c.currentTime;
    try { g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + fondu); s.stop(t + fondu + 0.02); } catch (e) { /* déjà fini */ }
  } };
}
// petit « tic » de frappe (volume des effets réglable, 0 par défaut)
export function frappe(force = 1, aigu = 0) {
  if (!ctx || busEffets.gain.value <= 0.001 || ctx.state !== "running") return;
  const s = ctx.createBufferSource(); s.buffer = bruit;
  const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 2200 + aigu * 600; f.Q.value = 1.4;
  const g = ctx.createGain(); g.gain.value = 0.5 * force;
  s.connect(f); f.connect(g); g.connect(busEffets); s.start();
}
// clic de métronome programmé à l'heure exacte (calibrage)
export function clic(quand, fort) {
  const c = contexte(), o = c.createOscillator(), g = c.createGain();
  o.frequency.value = fort ? 1760 : 1320;
  g.gain.setValueAtTime(0, quand); g.gain.linearRampToValueAtTime(0.6, quand + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, quand + 0.06);
  o.connect(g); g.connect(maitre); o.start(quand); o.stop(quand + 0.08);
  return o;
}
export const suspendre = () => ctx && ctx.state === "running" ? ctx.suspend() : Promise.resolve();
export const reprendre = () => { remettreHorloge(); return ctx ? ctx.resume() : Promise.resolve(); };
