// Pulsar — l'analyse tourne ici pour ne pas figer l'écran
import { analyser, fabriquerTout, resume, VERSION_ALGO } from "./analyse.js";

self.onmessage = e => {
  const { id, mono, sr, bpm, graine } = e.data;
  try {
    const t = performance.now();
    const A = analyser(mono, sr, { bpm, progres: p => self.postMessage({ id, progres: p }) });
    const niveaux = fabriquerTout(A, graine || 1);
    self.postMessage({ id, fini: { version: VERSION_ALGO, analyse: resume(A), niveaux, ms: Math.round(performance.now() - t) } });
  } catch (err) {
    self.postMessage({ id, erreur: String((err && err.message) || err) });
  }
};
