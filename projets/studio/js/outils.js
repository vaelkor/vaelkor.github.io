// Studio — petits outils partagés (DOM, format, mesures audio, dessins)
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export function el(tag, cls, txt) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (txt != null) e.textContent = txt;
  return e;
}
export const P = () => window.Pont;
// les 3 applis qui fabriquent les morceaux démo (le « Réveil » n'attend qu'elles)
export const LES3 = ["partition", "beatforge", "sillon"];
// toutes les applis de la scène (Orchestre en 4e : instruments jouables, enregistrement)
export const LES4 = ["partition", "beatforge", "sillon", "orchestre"];
export const attendre = ms => new Promise(r => setTimeout(r, ms));
export const nomApp = a => (window.Pont && window.Pont.APPS[a] ? window.Pont.APPS[a].nom : a);
export const iconeApp = a => (window.Pont && window.Pont.APPS[a] ? window.Pont.APPS[a].icone : "•");
export const couleurApp = a => (window.Pont && window.Pont.APPS[a] ? window.Pont.APPS[a].couleur : "#a78bfa");

export function fmtTemps(s) {
  if (!Number.isFinite(s) || s < 0) s = 0;
  const m = Math.floor(s / 60), r = Math.floor(s % 60);
  return m + ":" + String(r).padStart(2, "0");
}
export const fmtNombre = (x, d = 1) => Number.isFinite(x) ? x.toFixed(d).replace(".", ",").replace("-", "−") : "—";
export function ilYa(t) {
  const s = Math.round((Date.now() - t) / 1000);
  if (s < 45) return "à l'instant";
  if (s < 3600) return "il y a " + Math.max(1, Math.round(s / 60)) + " min";
  if (s < 86400) return "il y a " + Math.round(s / 3600) + " h";
  return "il y a " + Math.round(s / 86400) + " j";
}
// toile nette sur écran haute densité : renvoie le contexte et la taille en px CSS
export function preparerToile(cv) {
  const r = cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  const g = cv.getContext("2d");
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { g, w, h };
}

// ------------------------------------------------------------ mesures audio
// pics (min/max) d'un son, n colonnes, tous canaux confondus
export function pics(d, n) {
  const c0 = d.canaux[0], len = c0.length, out = new Float32Array(n * 2), pas = len / n;
  for (let i = 0; i < n; i++) {
    let mn = 0, mx = 0;
    const a = Math.floor(i * pas), b = Math.min(len, Math.floor((i + 1) * pas)), saut = Math.max(1, Math.floor((b - a) / 400));
    for (const c of d.canaux) for (let j = a; j < b; j += saut) { const v = c[j]; if (v < mn) mn = v; if (v > mx) mx = v; }
    out[i * 2] = mn; out[i * 2 + 1] = mx;
  }
  return out;
}
export function creteDb(d) {
  let m = 0;
  for (const c of d.canaux) for (let i = 0; i < c.length; i++) { const v = Math.abs(c[i]); if (v > m) m = v; }
  return m > 0 ? 20 * Math.log10(m) : -Infinity;
}
// sonie intégrée (UIT-R BS.1770-4) : pondération K, blocs de 400 ms, portes −70 LUFS et relative −10 LU
export function lufsIntegre(d) {
  const fs = d.sampleRate;
  let K = Math.tan(Math.PI * 1681.974450955533 / fs), Q = 0.7071752369554196;
  const Vh = Math.pow(10, 3.999843853973347 / 20), Vb = Math.pow(Vh, 0.4996667741545416);
  let a0 = 1 + K / Q + K * K;
  const b1 = [(Vh + Vb * K / Q + K * K) / a0, 2 * (K * K - Vh) / a0, (Vh - Vb * K / Q + K * K) / a0];
  const a1 = [2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0];
  K = Math.tan(Math.PI * 38.13547087602444 / fs); Q = 0.5003270373238773; a0 = 1 + K / Q + K * K;
  const a2 = [2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0];
  const bloc = Math.round(0.4 * fs), pas = Math.round(0.1 * fs), n = d.canaux[0].length;
  if (n < bloc) return -Infinity;
  const nb = Math.floor((n - bloc) / pas) + 1, z = new Float64Array(nb);
  const canaux = d.canaux.slice(0, 2);
  for (const x of canaux) {
    const cumul = new Float64Array(Math.floor(n / pas) + 4);   // énergie par tranche de 100 ms
    // les deux filtres en cascade : plateau aigu puis passe-haut RLB (b = [1, -2, 1])
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0, u1 = 0, u2 = 0, w1 = 0, w2 = 0;
    for (let i = 0; i < n; i++) {
      const v = x[i];
      const y = b1[0] * v + b1[1] * x1 + b1[2] * x2 - a1[0] * y1 - a1[1] * y2;
      x2 = x1; x1 = v; y2 = y1; y1 = y;
      const w = y - 2 * u1 + u2 - a2[0] * w1 - a2[1] * w2;
      u2 = u1; u1 = y; w2 = w1; w1 = w;
      cumul[Math.floor(i / pas)] += w * w;
    }
    for (let k = 0; k < nb; k++) z[k] += (cumul[k] + cumul[k + 1] + cumul[k + 2] + cumul[k + 3]) / bloc;
  }
  const L = v => -0.691 + 10 * Math.log10(v);
  let s = 0, c = 0;
  for (let k = 0; k < nb; k++) if (z[k] > 0 && L(z[k]) > -70) { s += z[k]; c++; }
  if (!c) return -Infinity;
  const seuil = L(s / c) - 10;
  s = 0; c = 0;
  for (let k = 0; k < nb; k++) if (z[k] > 0 && L(z[k]) > -70 && L(z[k]) > seuil) { s += z[k]; c++; }
  return c ? L(s / c) : -Infinity;
}

// ------------------------------------------------------------ dessins
export function dessinerOnde(cv, p, avance, couleur) {
  const { g, w, h } = preparerToile(cv);
  g.clearRect(0, 0, w, h);
  if (!p) {
    g.fillStyle = "rgba(255,255,255,.06)";
    for (let x = 4; x < w; x += 6) g.fillRect(x, h / 2 - 1, 3, 2);
    return;
  }
  const n = p.length / 2, mil = h / 2, lim = avance == null ? -1 : avance * w;
  let max = 0.0001;
  for (let i = 0; i < p.length; i++) max = Math.max(max, Math.abs(p[i]));
  const ech = (h / 2 - 2) / Math.max(max, 0.25);
  for (let x = 0; x < w; x += 2) {
    const i = Math.min(n - 1, Math.floor(x / w * n));
    const a = p[i * 2] * ech, b = p[i * 2 + 1] * ech;
    g.fillStyle = x < lim ? "#fbbf24" : (couleur || "#f472b6");
    g.globalAlpha = x < lim ? 1 : 0.8;
    g.fillRect(x, mil - b, 1.5, Math.max(1, b - a));
  }
  g.globalAlpha = 1;
  if (lim >= 0) { g.fillStyle = "#fff"; g.fillRect(lim, 0, 1.5, h); }
}
const COUL_PISTES = ["#60a5fa", "#f472b6", "#34d399", "#fbbf24", "#a78bfa", "#fb7185", "#5eead4", "#f97316"];
export function dessinerRoll(cv, donnees) {
  const { g, w, h } = preparerToile(cv);
  g.fillStyle = "#08060f"; g.fillRect(0, 0, w, h);
  const notes = donnees.notes || [];
  if (!notes.length) { g.fillStyle = "#8a82a3"; g.font = "13px system-ui"; g.fillText("Aucune note", 12, 22); return; }
  let lo = 127, hi = 0, fin = 0;
  for (const n of notes) { lo = Math.min(lo, n.midi); hi = Math.max(hi, n.midi); fin = Math.max(fin, n.t + n.d); }
  lo -= 1; hi += 1;
  const rangs = hi - lo + 1, rh = h / rangs, ech = w / Math.max(fin, 1);
  // lignes de temps (une par mesure de 4 temps)
  g.fillStyle = "rgba(255,255,255,.05)";
  for (let t = 0; t <= fin; t += 4) g.fillRect(Math.round(t * ech), 0, 1, h);
  for (let m = lo; m <= hi; m++) if ([1, 3, 6, 8, 10].includes(((m % 12) + 12) % 12)) { g.fillStyle = "rgba(255,255,255,.025)"; g.fillRect(0, h - (m - lo + 1) * rh, w, rh); }
  const idx = new Map((donnees.pistes || []).map((p, i) => [p.id, i]));
  for (const n of notes) {
    const i = idx.has(n.piste) ? idx.get(n.piste) : 0;
    g.fillStyle = COUL_PISTES[i % COUL_PISTES.length];
    g.globalAlpha = 0.45 + 0.55 * ((n.vel || 100) / 127);
    g.fillRect(n.t * ech, h - (n.midi - lo + 1) * rh, Math.max(1.5, n.d * ech - 0.5), Math.max(1.5, rh - 0.5));
  }
  g.globalAlpha = 1;
}
