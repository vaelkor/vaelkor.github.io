// Pulsar — sauvegardes : réglages et records (localStorage), morceaux importés (IndexedDB)

const CLE_REGLAGES = "pulsar-reglages", CLE_RECORDS = "pulsar-records", CLE_NIV = "pulsar-niveau:";

export const TOUCHES_DEFAUT = {
  4: [["KeyD", "D"], ["KeyF", "F"], ["KeyJ", "J"], ["KeyK", "K"]],
  5: [["KeyD", "D"], ["KeyF", "F"], ["Space", "Espace"], ["KeyJ", "J"], ["KeyK", "K"]],
  6: [["KeyS", "S"], ["KeyD", "D"], ["KeyF", "F"], ["KeyJ", "J"], ["KeyK", "K"], ["KeyL", "L"]],
};
// les flèches marchent toujours en plus pour 4 pistes
export const FLECHES = ["ArrowLeft", "ArrowDown", "ArrowUp", "ArrowRight"];

const reduit = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const DEFAUT = {
  vitesse: 1, volMusique: 0.9, volEffets: 0, decalageAudio: 0, decalageVisuel: 0,
  effetsReduits: reduit, pistesExpert: 4, sansEchec: false,
  touches: JSON.parse(JSON.stringify(TOUCHES_DEFAUT)),
};

function lire(cle, def) {
  try { const v = localStorage.getItem(cle); return v ? JSON.parse(v) : def; } catch (e) { return def; }
}
function ecrire(cle, v) {
  try { localStorage.setItem(cle, JSON.stringify(v)); return true; } catch (e) { return false; }
}

export function chargerReglages() {
  const r = Object.assign(JSON.parse(JSON.stringify(DEFAUT)), lire(CLE_REGLAGES, {}));
  for (const n of [4, 5, 6]) if (!Array.isArray(r.touches[n]) || r.touches[n].length !== n) r.touches[n] = JSON.parse(JSON.stringify(TOUCHES_DEFAUT[n]));
  return r;
}
export const sauverReglages = r => ecrire(CLE_REGLAGES, r);

// records : { idMorceau: { "facile4": { score, precision, note, combo, date, sansEchec } } }
export const chargerRecords = () => lire(CLE_RECORDS, {});
export function record(id, cle) { return (chargerRecords()[id] || {})[cle] || null; }
// renvoie true si c'est un nouveau record
export function proposerRecord(id, cle, r) {
  const tout = chargerRecords(), m = tout[id] || (tout[id] = {}), ancien = m[cle];
  if (ancien && ancien.score >= r.score) return false;
  m[cle] = r; ecrire(CLE_RECORDS, tout); return true;
}
export function effacerRecords() { try { localStorage.removeItem(CLE_RECORDS); } catch (e) { /* rien */ } }

// niveaux fabriqués des morceaux fournis (cache)
export function niveauEnCache(id, version) {
  const v = lire(CLE_NIV + id, null);
  return v && v.version === version ? v : null;
}
export function mettreNiveauEnCache(id, v) {
  if (!ecrire(CLE_NIV + id, v)) {                  // plein : on vide les vieux niveaux
    try { Object.keys(localStorage).filter(k => k.startsWith(CLE_NIV)).forEach(k => localStorage.removeItem(k)); } catch (e) { /* rien */ }
    ecrire(CLE_NIV + id, v);
  }
}

// ---------------------------------------------------------------- IndexedDB : morceaux importés
let dbP = null;
function db() {
  if (dbP) return dbP;
  dbP = new Promise((ok, ko) => {
    if (!("indexedDB" in self)) return ko(new Error("IndexedDB indisponible"));
    const r = indexedDB.open("pulsar", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("morceaux", { keyPath: "id" });
    r.onsuccess = () => ok(r.result);
    r.onerror = () => ko(r.error || new Error("IndexedDB refusée"));
  });
  dbP.catch(() => { dbP = null; });
  return dbP;
}
function tx(mode, f) {
  return db().then(d => new Promise((ok, ko) => {
    const t = d.transaction("morceaux", mode), s = t.objectStore("morceaux");
    const r = f(s);
    t.oncomplete = () => ok(r && "result" in r ? r.result : undefined);
    t.onerror = t.onabort = () => ko(t.error || new Error("Sauvegarde impossible"));
  }));
}
export const listerImports = () => tx("readonly", s => s.getAll()).then(l => (l || []).sort((a, b) => b.cree - a.cree)).catch(() => []);
export const lireImport = id => tx("readonly", s => s.get(id));
export const sauverImport = m => tx("readwrite", s => s.put(m));
export const supprimerImport = id => tx("readwrite", s => s.delete(id));
