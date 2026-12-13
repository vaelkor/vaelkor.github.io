// Studio — lecture des sons (un seul à la fois), avec analyseur pour la visualisation
let ctx = null, analyseur = null, gain = null;
let courant = null;               // { source, debut, decalage, duree, cle, fin }
const auditeurs = new Set();      // appelés quand la lecture change (cle ou null)

export function contexte() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC();
    gain = ctx.createGain();
    analyseur = ctx.createAnalyser();
    analyseur.fftSize = 2048;
    analyseur.smoothingTimeConstant = 0.78;
    gain.connect(analyseur);
    analyseur.connect(ctx.destination);
  }
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx;
}
export const analyseurAudio = () => analyseur;
export const surChangement = f => { auditeurs.add(f); return () => auditeurs.delete(f); };
const prevenir = () => auditeurs.forEach(f => { try { f(courant ? courant.cle : null); } catch (e) { /* rien */ } });

const buffers = new Map();         // cle -> AudioBuffer (cache limité)
function buffer(cle, donnees) {
  if (buffers.has(cle)) return buffers.get(cle);
  const b = window.Pont.versBuffer(contexte(), donnees);
  buffers.set(cle, b);
  if (buffers.size > 4) buffers.delete(buffers.keys().next().value);
  return b;
}
export function oublier(cle) { buffers.delete(cle); }

// joue un son à partir de `decalage` secondes ; cle = identifiant de ce qui joue
// retard (s) : départ un peu différé, pour démarrer en même temps qu'une autre appli (Orchestre)
export function jouer(cle, donnees, decalage = 0, retard = 0) {
  arreter(true);
  const c = contexte(), b = buffer(cle, donnees);
  const src = c.createBufferSource();
  src.buffer = b;
  src.connect(gain);
  decalage = Math.max(0, Math.min(b.duration - 0.01, decalage));
  const debut = c.currentTime + Math.max(0, retard || 0);
  const moi = { source: src, debut, decalage, duree: b.duration, cle };
  src.onended = () => { if (courant === moi) { courant = null; prevenir(); } };
  src.start(debut, decalage);
  courant = moi;
  prevenir();
}
export function arreter(silencieux) {
  if (courant) {
    const s = courant.source; courant = null;
    try { s.onended = null; s.stop(); } catch (e) { /* déjà arrêté */ }
    if (!silencieux) prevenir();
  }
}
export const enCours = () => (courant ? courant.cle : null);
// position (s) de ce qui joue pour cette cle, ou null
export function position(cle) {
  if (!courant || courant.cle !== cle || !ctx) return null;
  return Math.min(courant.duree, courant.decalage + Math.max(0, ctx.currentTime - courant.debut));
}
