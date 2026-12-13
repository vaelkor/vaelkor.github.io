// Orchestre — le projet (pistes, notes, accompagnement), la sauvegarde locale (IndexedDB) et les conversions en colis du Pont
import { uid, lireTon, nomTon, clamp } from "./util.js";
import { INSTR, deviner } from "./instruments.js";

export function nouveauProjet(titre) {
  return { id: uid(), titre: titre || "Mon morceau", bpm: 110, ton: { tonique: 0, mode: "majeur" }, pistes: [], accomp: null, cree: Date.now(), modifie: Date.now() };
}
export function nouvellePiste(P, instrument, nom) {
  const inst = INSTR[instrument] || INSTR.piano;
  const memes = P.pistes.filter(p => p.instrument === inst.id).length;
  const p = { id: uid(), nom: nom || inst.nom + (memes ? " " + (memes + 1) : ""), instrument: inst.id, couleur: inst.couleur, muet: false, volume: 0.9, notes: [] };
  P.pistes.push(p);
  return p;
}
export const pisteDe = (P, instrument) => P.pistes.find(p => p.instrument === instrument);
export const trier = notes => notes.sort((a, b) => a.t - b.t || a.midi - b.midi);
// fin du morceau, en temps (noires)
export function finTemps(P, avecAccomp) {
  let f = 0;
  P.pistes.forEach(p => p.notes.forEach(n => { f = Math.max(f, n.t + n.d); }));
  if (avecAccomp && P.accomp) f = Math.max(f, P.accomp.canaux[0].length / P.accomp.sampleRate * P.bpm / 60);
  return f;
}
export const nbNotes = P => P.pistes.reduce((s, p) => s + p.notes.length, 0);
export const mesures = P => Math.ceil(finTemps(P, true) / 4);

// quantification : grille en noires (1 = noire, 0.5 = croche, 0.25 = double croche)
export function quantifier(notes, q, batterie) {
  if (!q) return notes;
  return notes.map(n => {
    const t = Math.max(0, Math.round(n.t / q) * q);
    let fin = Math.round((n.t + n.d) / q) * q;
    if (batterie) fin = t + Math.min(n.d, q);
    if (fin <= t) fin = t + q;
    return Object.assign({}, n, { t, d: fin - t });
  });
}

// ------------------------------------------------------------ IndexedDB : les projets sauvegardés
const DB = "orchestre", STORE = "projets";
let dbP = null;
function base() {
  if (dbP) return dbP;
  dbP = new Promise((ok, ko) => {
    if (!("indexedDB" in window)) return ko(new Error("IndexedDB indisponible"));
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: "id" });
    r.onsuccess = () => ok(r.result);
    r.onerror = () => ko(r.error || new Error("IndexedDB refusée"));
  });
  dbP.catch(() => { dbP = null; });
  return dbP;
}
function tx(mode, f) {
  return base().then(d => new Promise((ok, ko) => {
    const t = d.transaction(STORE, mode), s = t.objectStore(STORE);
    let res; const r = f(s);
    if (r) r.onsuccess = () => { res = r.result; };
    t.oncomplete = () => ok(res);
    t.onerror = t.onabort = () => ko(t.error || new Error("sauvegarde impossible"));
  }));
}
export const stock = {
  sauver(P) { P.modifie = Date.now(); return tx("readwrite", s => s.put(copie(P))); },
  lire: id => tx("readonly", s => s.get(id)),
  async liste() {
    const l = (await tx("readonly", s => s.getAll())) || [];
    return l.filter(p => p.id !== "__dernier").map(p => ({ id: p.id, titre: p.titre, bpm: p.bpm, modifie: p.modifie, pistes: p.pistes.length, notes: nbNotes(p), accomp: !!p.accomp }))
      .sort((a, b) => b.modifie - a.modifie);
  },
  supprimer: id => tx("readwrite", s => s.delete(id)),
  dernier: () => tx("readonly", s => s.get("__dernier")).then(r => r && r.ref),
  noterDernier: id => tx("readwrite", s => s.put({ id: "__dernier", ref: id, pistes: [] })),
};
// copie propre (les Float32Array de l'accompagnement passent tels quels)
function copie(P) {
  return {
    id: P.id, titre: P.titre, bpm: P.bpm, ton: Object.assign({}, P.ton), cree: P.cree, modifie: P.modifie,
    pistes: P.pistes.map(p => Object.assign({}, p, { notes: p.notes.map(n => ({ t: n.t, d: n.d, midi: n.midi, vel: n.vel })) })),
    accomp: P.accomp ? Object.assign({}, P.accomp) : null,
  };
}
export function reparer(P) {
  if (!P || !Array.isArray(P.pistes)) return nouveauProjet();
  P.bpm = clamp(+P.bpm || 110, 30, 300);
  if (!P.ton || P.ton.tonique == null) P.ton = { tonique: 0, mode: "majeur" };
  P.pistes.forEach(p => { if (!INSTR[p.instrument]) p.instrument = "piano"; p.couleur = p.couleur || INSTR[p.instrument].couleur; if (p.volume == null) p.volume = 0.9; trier(p.notes); });
  return P;
}

// ------------------------------------------------------------ colis du Pont
export function versColisNotes(P) {
  const pistes = P.pistes.filter(p => p.notes.length && !p.muet);
  if (!pistes.length) throw new Error("Aucune note enregistrée : joue quelque chose avec le bouton ⏺ d'abord");
  const notes = [];
  pistes.forEach(p => p.notes.forEach(n => notes.push({ t: +n.t.toFixed(4), d: +Math.max(0.01, n.d).toFixed(4), midi: n.midi, vel: n.vel || 100, piste: p.id })));
  notes.sort((a, b) => a.t - b.t);
  return {
    titre: P.titre, bpm: P.bpm, tonalite: nomTon(P.ton).toLowerCase(), mesure: "4/4",
    donnees: { pistes: pistes.map(p => ({ id: p.id, nom: p.nom, instrument: nomPont(p.instrument), batterie: p.instrument === "batterie" })), notes },
  };
}
const NOMS_PONT = { piano: "piano", epiano: "piano electrique", orgue: "orgue", guitare: "guitare saturee", basse: "basse", violon: "violon", flute: "flute",
  trompette: "trompette", lead: "synthe lead", nappe: "synthe pad", batterie: "batterie", marimba: "marimba", harpe: "harpe" };
const nomPont = id => NOMS_PONT[id] || id;

// un colis « notes » devient un projet : une piste par piste reçue, l'instrument deviné d'après son nom
export function depuisColisNotes(c) {
  const d = c.donnees || {};
  const P = nouveauProjet((c.titre || "Notes reçues").slice(0, 60));
  if (c.bpm) P.bpm = clamp(+c.bpm, 30, 300);
  const ton = lireTon(c.tonalite); if (ton) P.ton = ton;
  const recues = Array.isArray(d.pistes) && d.pistes.length ? d.pistes : [{ id: null, nom: c.titre || "Notes" }];
  const groupes = new Map();
  (d.notes || []).forEach(n => {
    let i = recues.findIndex(p => p.id != null && p.id === n.piste);
    if (i < 0 && Number.isInteger(n.piste) && recues[n.piste]) i = n.piste;
    if (i < 0) i = 0;
    if (!groupes.has(i)) groupes.set(i, []);
    groupes.get(i).push({ t: Math.max(0, +n.t), d: Math.max(0.02, +n.d), midi: Math.round(clamp(+n.midi, 0, 127)), vel: Math.round(clamp(+n.vel || 100, 1, 127)) });
  });
  [...groupes.keys()].sort((a, b) => a - b).forEach(i => {
    const r = recues[i] || {}, notes = groupes.get(i);
    const inst = deviner(r, notes);
    const p = nouvellePiste(P, inst, (r.nom || INSTR[inst].nom).slice(0, 30));
    p.notes = trier(notes);
  });
  if (!P.pistes.length) throw new Error("ce colis ne contient aucune note");
  return P;
}
