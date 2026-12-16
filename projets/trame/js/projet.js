// Trame — le projet : canaux, patterns, morceau (playlist), démo, sauvegarde, export MIDI / WAV.
// Unité de temps : le pas = une double-croche (16 pas par mesure de 4 temps).
import { SON } from "./son.js?v=2";

export const PAS_MESURE = 16;
export const uid = () => Math.random().toString(36).slice(2, 9);
export const COULEURS = ["#a78bfa", "#38bdf8", "#f472b6", "#4ade80", "#fb923c", "#facc15", "#22d3ee", "#f43f5e", "#c084fc", "#84cc16"];

export function nouveauCanal(son, nom) {
  const d = SON[son] || SON.piano;
  return { id: uid(), nom: nom || d.nom, son: d.id, couleur: d.couleur, note: d.note, vol: 0.8, pan: 0, rev: d.type === "mel" ? 0.15 : 0.05, echo: 0, coupe: 1, mute: false, solo: false };
}
export function nouveauPattern(P, nom) {
  const n = P ? P.patterns.length : 0;
  return { id: uid(), nom: nom || "Pattern " + (n + 1), couleur: COULEURS[n % COULEURS.length], mesures: 1, notes: {} };
}
const pistesVides = () => Array.from({ length: 8 }, (_, i) => ({ nom: "Piste " + (i + 1), mute: false }));

export function nouveauProjet() {
  const P = { v: 1, titre: "Mon morceau", bpm: 130, swing: 0, volume: 0.85, canaux: [], patterns: [], pistes: pistesVides(), clips: [], pat: null };
  ["kick", "clap", "hat", "ohat", "k808", "pluck"].forEach(s => P.canaux.push(nouveauCanal(s)));
  const p = nouveauPattern(P); P.patterns.push(p); P.pat = p.id;
  return P;
}

// répare / complète un projet chargé (fichier, sauvegarde)
export function normaliser(P) {
  if (!P || typeof P !== "object" || !Array.isArray(P.canaux) || !Array.isArray(P.patterns)) throw new Error("Ce fichier n'est pas un projet Trame.");
  P.v = 1; P.titre = String(P.titre || "Mon morceau"); P.bpm = Math.min(300, Math.max(40, +P.bpm || 130));
  P.swing = Math.min(0.6, Math.max(0, +P.swing || 0)); P.volume = P.volume ?? 0.85;
  P.canaux.forEach(c => { const d = SON[c.son] || SON.piano; c.son = d.id; c.id ||= uid(); c.nom ||= d.nom; c.couleur ||= d.couleur; c.note ??= d.note; c.vol ??= 0.8; c.pan ??= 0; c.rev ??= 0.1; c.echo ??= 0; c.coupe ??= 1; c.mute = !!c.mute; c.solo = !!c.solo; });
  if (!P.patterns.length) P.patterns.push(nouveauPattern(P));
  P.patterns.forEach((p, i) => { p.id ||= uid(); p.nom ||= "Pattern " + (i + 1); p.couleur ||= COULEURS[i % COULEURS.length]; p.mesures = Math.min(8, Math.max(1, +p.mesures || 1)); p.notes ||= {}; });
  if (!Array.isArray(P.pistes) || !P.pistes.length) P.pistes = pistesVides();
  P.clips = (P.clips || []).filter(c => P.patterns.some(p => p.id === c.pat)).map(c => ({ id: c.id || uid(), pat: c.pat, piste: Math.max(0, c.piste | 0), debut: Math.max(0, +c.debut || 0), duree: Math.max(1, +c.duree || 16) }));
  while (P.pistes.length <= Math.max(-1, ...P.clips.map(c => c.piste))) P.pistes.push({ nom: "Piste " + (P.pistes.length + 1), mute: false });
  if (!P.patterns.some(p => p.id === P.pat)) P.pat = P.patterns[0].id;
  return P;
}

export const longueur = pat => pat.mesures * PAS_MESURE;
export const patternDe = (P, id) => P.patterns.find(p => p.id === id);
// fin du morceau, arrondie à la mesure (au moins 1 mesure)
export function finMorceau(P) {
  let f = 0;
  P.clips.forEach(c => { if (!P.pistes[c.piste]?.mute) f = Math.max(f, c.debut + c.duree); });
  return Math.max(PAS_MESURE, Math.ceil(f / PAS_MESURE) * PAS_MESURE);
}
export function canauxActifs(P) {
  const solo = P.canaux.some(c => c.solo);
  return new Set(P.canaux.filter(c => solo ? c.solo : !c.mute).map(c => c.id));
}

// toutes les notes d'un passage (sans boucle), en pas absolus : { c, m, v, s, d }
export function notesDe(P, mode, patId) {
  const res = [], parId = new Map(P.canaux.map(c => [c.id, c]));
  const pousser = (pat, base, borne) => {
    for (const cid in pat.notes) {
      const c = parId.get(cid); if (!c) continue;
      for (const n of pat.notes[cid]) {
        if (n.t >= borne) continue;
        res.push({ c, m: n.m, v: n.v, s: base + n.t, d: Math.min(n.d, borne - n.t) });
      }
    }
  };
  if (mode === "pattern") {
    const pat = patternDe(P, patId); if (pat) pousser(pat, 0, longueur(pat));
  } else {
    for (const cl of P.clips) {
      if (P.pistes[cl.piste]?.mute) continue;
      const pat = patternDe(P, cl.pat); if (!pat) continue;
      const L = longueur(pat);
      for (let r = 0; r * L < cl.duree; r++) {
        const avant = res.length;
        pousser(pat, cl.debut + r * L, Math.min(L, cl.duree - r * L));
        void avant;
      }
    }
  }
  res.sort((a, b) => a.s - b.s);
  return res;
}

// ------------------------------------------------------------ la démo : « Néon » (trap / électro, fa mineur, 140 BPM)
export function demo() {
  const P = { v: 1, titre: "Néon (démo)", bpm: 140, swing: 0.08, volume: 0.85, canaux: [], patterns: [], pistes: pistesVides(), clips: [], pat: null };
  const C = {};
  [["kick"], ["clap"], ["hat"], ["ohat"], ["k808"], ["pluck"], ["supersaw"], ["nappe"], ["piano"], ["crash"]].forEach(([s]) => { const c = nouveauCanal(s); P.canaux.push(c); C[s] = c; });
  Object.assign(C.kick, { vol: 0.95 }); Object.assign(C.clap, { rev: 0.18 }); Object.assign(C.hat, { vol: 0.55, pan: 0.2 });
  Object.assign(C.ohat, { vol: 0.5, pan: -0.2 }); Object.assign(C.k808, { vol: 0.85 }); Object.assign(C.pluck, { echo: 0.32, rev: 0.25, vol: 0.6 });
  Object.assign(C.supersaw, { vol: 0.5, rev: 0.3, coupe: 0.85 }); Object.assign(C.nappe, { vol: 0.55, rev: 0.4 }); Object.assign(C.piano, { vol: 0.6, rev: 0.3 }); Object.assign(C.crash, { vol: 0.5 });
  const pat = (nom, mesures) => { const p = nouveauPattern(P, nom); p.mesures = mesures; P.patterns.push(p); return p; };
  const n = (p, c, t, m, d = 1, v = 100) => (p.notes[c.id] ||= []).push({ t, d, m, v });
  // la grille : fa m – ré♭ – la♭ – mi♭ (une mesure chacun)
  const ACC = [[53, 56, 60], [49, 53, 56], [56, 60, 63], [51, 55, 58]];
  const BASSES = [29, 37, 32, 39];

  const accords = pat("Accords", 4);
  ACC.forEach((a, i) => {
    a.forEach(m => n(accords, C.nappe, i * 16, m, 16, 80));
    [0, 3, 6, 8, 11, 14].forEach((s, j) => n(accords, C.piano, i * 16 + s, a[j % 3] + 12, 2, j === 0 ? 96 : 78));
  });

  const beat = pat("Beat", 4);
  for (let b = 0; b < 4; b++) {
    const o = b * 16;
    (b % 2 ? [0, 7, 10] : [0, 10, 13]).forEach(s => n(beat, C.kick, o + s, 60, 1, 118));
    n(beat, C.clap, o + 8, 60, 1, 110);
    for (let s = 0; s < 16; s += 2) n(beat, C.hat, o + s, 60, 1, s % 4 ? 80 : 104);
    if (b === 1 || b === 3) n(beat, C.ohat, o + 6, 60, 1, 90);
  }
  // roulement de charley (triples croches) à la fin
  [12, 12.5, 13, 13.5, 14, 14.33, 14.67, 15, 15.33, 15.67].forEach((s, i) => n(beat, C.hat, 48 + s, 60 + (i > 5 ? 3 : 0), 0.5, 70 + i * 3));
  beat.notes[C.hat.id] = beat.notes[C.hat.id].filter(x => !(x.t >= 60 && x.t < 61 && x.d === 1) && !(x.t === 62 && x.d === 1));

  const b808 = pat("808", 4);
  BASSES.forEach((m, b) => {
    const o = b * 16;
    if (b % 2) { n(b808, C.k808, o, m, 7, 120); n(b808, C.k808, o + 7, m, 3, 110); n(b808, C.k808, o + 10, m + 12, 6, 105); }
    else { n(b808, C.k808, o, m, 10, 120); n(b808, C.k808, o + 10, m, 3, 110); n(b808, C.k808, o + 13, m + 3, 3, 100); }
  });

  const melo = pat("Mélodie", 4);
  const M = [[77, 0, 2], [80, 3, 2], [84, 6, 2], [82, 8, 3], [80, 11, 2], [77, 14, 2],
  [77, 16, 2], [80, 19, 2], [85, 22, 2], [84, 24, 4], [80, 30, 2],
  [84, 32, 2], [87, 35, 2], [84, 38, 2], [82, 40, 3], [80, 43, 2], [79, 46, 2],
  [82, 48, 2], [80, 51, 2], [79, 54, 2], [75, 56, 4], [77, 62, 2]];
  M.forEach(([m, t, d]) => n(melo, C.pluck, t, m, d, 100));

  const drop = pat("Drop", 4);
  ACC.forEach((a, i) => {
    [0, 3, 6, 10, 12, 14].forEach(s => a.forEach(m => n(drop, C.supersaw, i * 16 + s, m + 12, s === 0 ? 3 : 2, 100)));
    n(drop, C.supersaw, i * 16, BASSES[i] + 24, 16, 90);
  });
  n(drop, C.crash, 0, 60, 1, 110);

  const clip = (p, piste, mDebut, mesures) => P.clips.push({ id: uid(), pat: p.id, piste, debut: mDebut * 16, duree: mesures * 16 });
  clip(accords, 0, 0, 32);
  clip(melo, 1, 8, 8); clip(melo, 1, 24, 8);
  clip(beat, 2, 8, 24);
  clip(b808, 3, 8, 24);
  clip(drop, 4, 16, 8);
  P.pistes[0].nom = "Accords"; P.pistes[1].nom = "Mélodie"; P.pistes[2].nom = "Batterie"; P.pistes[3].nom = "808"; P.pistes[4].nom = "Drop";
  P.pat = beat.id;
  return P;
}

// ------------------------------------------------------------ export MIDI (format 1, 480 tics par noire)
const DRUM_GM = { kick: 36, snare: 38, clap: 39, hat: 42, ohat: 46, rim: 37, perc: 63, crash: 49 };
export function exporterMidi(P, mode, patId) {
  const TPQ = 480, TPP = TPQ / 4;
  const vlq = n => { const b = [n & 0x7f]; while ((n >>= 7)) b.unshift((n & 0x7f) | 0x80); return b; };
  const piste = evts => {
    evts.sort((a, b) => a.t - b.t || a.o - b.o);
    const out = []; let der = 0;
    for (const e of evts) { out.push(...vlq(Math.max(0, e.t - der)), ...e.b); der = e.t; }
    out.push(0, 0xff, 0x2f, 0);
    return [0x4d, 0x54, 0x72, 0x6b, (out.length >>> 24) & 255, (out.length >>> 16) & 255, (out.length >>> 8) & 255, out.length & 255, ...out];
  };
  const txt = s => [...new TextEncoder().encode(s)].slice(0, 120);
  const us = Math.round(60000000 / P.bpm);
  const pistes = [piste([{ t: 0, o: 0, b: [0xff, 0x03, ...vlq(txt(P.titre).length), ...txt(P.titre)] }, { t: 0, o: 0, b: [0xff, 0x51, 3, (us >> 16) & 255, (us >> 8) & 255, us & 255] }, { t: 0, o: 0, b: [0xff, 0x58, 4, 4, 2, 24, 8] }])];
  const notes = notesDe(P, mode, patId);
  let canalMidi = 0;
  P.canaux.forEach(c => {
    const d = SON[c.son], mes = notes.filter(x => x.c === c);
    if (!mes.length) return;
    const batt = d.type === "batt";
    let ch = batt ? 9 : canalMidi++;
    if (ch === 9 && !batt) ch = canalMidi++;
    if (ch > 15) ch = 15;
    const ev = [{ t: 0, o: 0, b: [0xff, 0x03, ...vlq(txt(c.nom).length), ...txt(c.nom)] }];
    if (!batt) ev.push({ t: 0, o: 0, b: [0xc0 | ch, d.prog || 0] });
    for (const x of mes) {
      const m = batt ? (d.kit === true ? x.m : d.gm || DRUM_GM[d.id] || 36) : x.m, t = Math.round(x.s * TPP), f = t + Math.max(1, Math.round((batt ? Math.min(x.d, 1) : x.d) * TPP));
      ev.push({ t, o: 2, b: [0x90 | ch, m & 127, Math.max(1, x.v & 127)] }, { t: f, o: 1, b: [0x80 | ch, m & 127, 0] });
    }
    pistes.push(piste(ev));
  });
  const tete = [0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 1, 0, pistes.length, (TPQ >> 8) & 255, TPQ & 255];
  return new Uint8Array([...tete, ...pistes.flat()]);
}

// ------------------------------------------------------------ WAV 16 bits stéréo
export function wav(canaux, sr) {
  const n = canaux[0].length, buf = new ArrayBuffer(44 + n * 4), v = new DataView(buf);
  const s = (o, t) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  s(0, "RIFF"); v.setUint32(4, 36 + n * 4, true); s(8, "WAVE"); s(12, "fmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true);
  v.setUint16(22, 2, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true);
  s(36, "data"); v.setUint32(40, n * 4, true);
  let o = 44;
  for (let i = 0; i < n; i++) for (let ch = 0; ch < 2; ch++) { const x = Math.max(-1, Math.min(1, canaux[ch][i])); v.setInt16(o, x < 0 ? x * 32768 : x * 32767, true); o += 2; }
  return new Blob([buf], { type: "audio/wav" });
}
