// Trame — la lecture : planificateur « à l'avance » (Web Audio), boucle du pattern ou du morceau, rendu WAV hors ligne.
import { creerSon } from "./son.js?v=2";
import { notesDe, longueur, patternDe, finMorceau, canauxActifs } from "./projet.js?v=2";

export function creerLecteur(getP) {
  let ctx = null, son = null, minuterie = null;
  let L = null;                    // lecture en cours
  let cacheNotes = null;           // notes du passage joué (invalidées à chaque modification)
  const sonnantes = [];            // voix tenues (pour les couper à l'arrêt)

  function contexte() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC({ latencyHint: "interactive" });
      son = creerSon(ctx, ctx.destination, getP().bpm);
      appliquer(true);
    }
    if (ctx.state === "suspended") ctx.resume().catch(() => { });
    return ctx;
  }
  // console : volumes, mute / solo, envois, tempo de l'écho
  function appliquer(immediat) {
    if (!son) return;
    const P = getP(), actifs = canauxActifs(P);
    P.canaux.forEach(c => son.regler(c, actifs.has(c.id), immediat));
    son.volumeMaitre(P.volume ?? 0.85, immediat);
    son.tempo(P.bpm);
  }
  const dureePas = () => 60 / getP().bpm / 4;
  function decalageSwing(s) {
    const r = Math.round(s);
    return Math.abs(s - r) < 1e-6 && (r & 1) ? (getP().swing || 0) * dureePas() : 0;
  }
  function notes() {
    if (!cacheNotes) {
      const P = getP();
      cacheNotes = notesDe(P, L.mode, L.pat);
      L.boucle = L.mode === "pattern" ? longueur(patternDe(P, L.pat) || { mesures: 1 }) : finMorceau(P);
      if (L.prochain > 0 && L.mode === "morceau" && L.prochain % L.boucle !== L.prochain) { /* la boucle a raccourci : rien de spécial */ }
    }
    return cacheNotes;
  }
  function planifier() {
    if (!L) return;
    const P = getP(), dp = dureePas(), horizon = ctx.currentTime + 0.14;
    const jusqua = (horizon - L.t0) / dp;
    const liste = notes(), B = L.boucle, actifs = canauxActifs(P);
    let de = L.prochain;
    if (jusqua <= de) return;
    for (let k = Math.floor(de / B); k * B < jusqua; k++) {
      const base = k * B;
      for (const n of liste) {
        const s = base + n.s;
        if (s < de || s >= jusqua) continue;
        if (!actifs.has(n.c.id)) continue;
        const t = L.t0 + s * dp + decalageSwing(n.s);
        const voix = son.jouer(n.c, n.m, n.v, t, n.d * dp * 0.98);
        if (voix.arreter) sonnantes.push({ voix, fin: t + n.d * dp });
      }
    }
    L.prochain = jusqua;
    const maintenant = ctx.currentTime;
    for (let i = sonnantes.length - 1; i >= 0; i--) if (sonnantes[i].fin < maintenant - 1) sonnantes.splice(i, 1);
  }
  function lire(mode, pat, depuis = 0) {
    arreter();
    contexte();
    appliquer();
    L = { mode, pat, t0: ctx.currentTime + 0.06 - depuis * dureePas(), prochain: depuis, depart: depuis, boucle: 16 };
    cacheNotes = null;
    notes();
    planifier();
    minuterie = setInterval(planifier, 25);
  }
  function arreter() {
    if (minuterie) clearInterval(minuterie);
    minuterie = null;
    if (L && ctx) {
      const t = ctx.currentTime;
      sonnantes.forEach(x => { try { x.voix.arreter(t); } catch (e) { } });
    }
    sonnantes.length = 0;
    L = null;
  }
  // position de lecture en pas (dans la boucle), ou null
  function position() {
    if (!L || !ctx) return null;
    const s = (ctx.currentTime - L.t0 - (ctx.outputLatency || 0)) / dureePas();
    if (s < L.depart) return L.depart;
    return s % L.boucle;
  }
  // le tempo change pendant la lecture : on garde la position
  function majTempo(ancienBpm) {
    if (!L || !ctx) { appliquer(); return; }
    const vieux = 60 / ancienBpm / 4, pos = (ctx.currentTime - L.t0) / vieux;
    L.t0 = ctx.currentTime - pos * dureePas();
    L.prochain = Math.max(pos, L.prochain * vieux / dureePas());
    appliquer();
  }
  function invalider() { cacheNotes = null; }
  function previsualiser(c, m, v, duree = 0.35) {
    contexte();
    const t = ctx.currentTime + 0.005;
    son.regler(c, true, false);
    son.jouer(c, m, v || 100, t, duree);
    setTimeout(() => appliquer(), (duree + 0.1) * 1000);
  }
  // niveau crête (0-1) d'un canal ou du master, pour les vumètres
  const tampon = new Float32Array(2048);
  function niveau(id) {
    if (!son) return 0;
    const an = id ? son.tranche(id).an : son.analyse;
    const n = an.fftSize, b = n <= tampon.length ? tampon.subarray(0, n) : new Float32Array(n);
    an.getFloatTimeDomainData(b);
    let p = 0; for (let i = 0; i < n; i++) { const a = Math.abs(b[i]); if (a > p) p = a; }
    return p;
  }
  return { etat: () => ctx ? ctx.state : "aucun", contexte, appliquer, lire, arreter, position, majTempo, invalider, previsualiser, niveau, enLecture: () => !!L, mode: () => L && L.mode };
}

// ------------------------------------------------------------ export WAV : rendu hors ligne de tout le passage
export async function rendre(P, mode, pat, sr = 44100, prog) {
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const liste = notesDe(P, mode, pat);
  const fin = mode === "pattern" ? longueur(patternDe(P, pat)) : finMorceau(P);
  const dp = 60 / P.bpm / 4, duree = fin * dp + 3;
  const ctx = new OAC(2, Math.ceil(duree * sr), sr);
  const son = creerSon(ctx, ctx.destination, P.bpm);
  const actifs = canauxActifs(P);
  P.canaux.forEach(c => son.regler(c, actifs.has(c.id), true));
  son.volumeMaitre(P.volume ?? 0.85, true);
  // on prépare les notes par tranches de 2 s (suspend) : sinon toutes les voix existent dès le début et le rendu devient très lent
  let i = 0;
  const planifier = jusqua => {
    for (; i < liste.length; i++) {
      const n = liste[i], t = 0.05 + n.s * dp;
      if (t >= jusqua) break;
      if (!actifs.has(n.c.id)) continue;
      const r = Math.round(n.s), sw = Math.abs(n.s - r) < 1e-6 && (r & 1) ? (P.swing || 0) * dp : 0;
      son.jouer(n.c, n.m, n.v, t + sw, n.d * dp * 0.98);
    }
  };
  const TR = 2;
  let parTranches = typeof ctx.suspend === "function";
  if (parTranches) {
    try {
      for (let q = TR; q < duree; q += TR) {
        const p = ctx.suspend(q);
        if (!p || typeof p.then !== "function") throw new Error("suspend");
        p.then(() => { planifier(q + TR + 0.5); if (prog) prog(q / duree); ctx.resume(); });
      }
    } catch (e) { parTranches = false; }
  }
  planifier(parTranches ? TR + 0.5 : Infinity);
  const buf = await ctx.startRendering();
  const g = buf.getChannelData(0), d = buf.getChannelData(1);
  // coupe le silence final (garde 0,3 s)
  let der = g.length - 1;
  while (der > 0 && Math.abs(g[der]) < 1e-4 && Math.abs(d[der]) < 1e-4) der--;
  const n = Math.min(g.length, der + Math.round(sr * 0.3));
  return [g.slice(0, n), d.slice(0, n)];
}
