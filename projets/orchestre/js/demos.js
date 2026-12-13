// Orchestre — morceaux de démonstration (originaux) pour voir le « spectacle » : les instruments jouent tout seuls
import { nouveauProjet, nouvellePiste, trier } from "./projet.js";

const LET = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export function nn(s) {
  const m = /^([A-G])(#|b)?(-?\d)$/.exec(s);
  if (!m) throw new Error("note ? " + s);
  return 12 * (+m[3] + 1) + LET[m[1]] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0);
}
// "E5:1.5 D5:.5 [A3 C4]:2 _:1" → notes à partir de t0 ; vel par défaut
function seq(txt, t0, vel, legato) {
  const out = []; let t = t0;
  txt.trim().split(/\s+/).forEach(tok => {
    const [h, d] = tok.split(":"); const dur = +d;
    if (h !== "_") {
      const ns = h.startsWith("[") ? h.slice(1, -1).split(",") : [h];
      ns.forEach(x => out.push({ t, d: dur * (legato || 0.95), midi: nn(x), vel: vel || 90 }));
    }
    t += dur;
  });
  return out;
}
function ajouter(P, inst, nom, notes) { const p = nouvellePiste(P, inst, nom); p.notes = trier(notes); return p; }
const ACC = { Am: ["A", "C", "E"], F: ["F", "A", "C"], C: ["C", "E", "G"], G: ["G", "B", "D"], E: ["E", "G#", "B"], Dm: ["D", "F", "A"],
  Cm: ["C", "Eb", "G"], Ab: ["Ab", "C", "Eb"], Eb: ["Eb", "G", "Bb"], Bb: ["Bb", "D", "F"], Em: ["E", "G", "B"], D: ["D", "F#", "A"] };

// ------------------------------------------------------------ 1. Lumière de nuit (la mineur, 92 BPM) : piano, flûte, violon, harpe, marimba, basse, batterie
function lumiere() {
  const P = nouveauProjet("Lumière de nuit"); P.bpm = 92; P.ton = { tonique: 9, mode: "mineur" };
  const grille = ["Am", "F", "C", "G", "Am", "F", "G", "E"];
  const piano = [], basse = [], marimba = [], batt = [];
  grille.forEach((a, m) => {
    const [r, tierce, q] = ACC[a], t = m * 4;
    const bas = nn(r + "2"), t3 = nn(tierce + "3"), th = t3 > bas + 12 ? t3 : t3 + 12;
    // piano : arpège en croches (main gauche ample)
    [bas, bas + 7, bas + 12, th, bas + 19, th, bas + 12, bas + 7].forEach((x, i) => piano.push({ t: t + i * 0.5, d: 0.9, midi: x, vel: i === 0 ? 92 : 64 + (i % 2) * 8 }));
    // basse : fondamentale, octave, quinte
    let rb = nn(r + "1"); if (rb < 28) rb += 12;
    basse.push({ t, d: 1.8, midi: rb, vel: 96 }, { t: t + 2, d: 0.9, midi: rb + 12, vel: 80 }, { t: t + 3, d: 0.9, midi: rb + 7, vel: 78 });
    // marimba : contretemps dans l'aigu (2e moitié)
    if (m >= 4) [0.5, 1.5, 2.5, 3.5].forEach((o, i) => marimba.push({ t: t + o, d: 0.4, midi: nn([r, tierce, q, tierce][i] + "5"), vel: 70 + (i % 2) * 14 }));
    // batterie à partir de la mesure 3
    if (m >= 2) {
      batt.push({ t, d: 0.25, midi: 36, vel: 100 }, { t: t + 2.5, d: 0.25, midi: 36, vel: 80 }, { t: t + 1, d: 0.25, midi: m < 4 ? 37 : 38, vel: 78 }, { t: t + 3, d: 0.25, midi: m < 4 ? 37 : 38, vel: 86 });
      for (let k = 0; k < 8; k++) batt.push({ t: t + k * 0.5, d: 0.25, midi: m >= 4 && k % 2 ? 46 : 42, vel: k % 2 ? 56 : 74 });
      if (m === 4) batt.push({ t, d: 0.25, midi: 49, vel: 100 });
    }
  });
  // petit roulement à la fin de la mesure 4 et de la mesure 8
  [12, 28].forEach(t0 => [[48, 3], [48, 3.25], [45, 3.5], [41, 3.75]].forEach(([m, o]) => batt.push({ t: t0 + o, d: 0.25, midi: m, vel: 88 })));
  batt.push({ t: 32, d: 0.25, midi: 49, vel: 110 }, { t: 32, d: 0.25, midi: 36, vel: 110 });
  ajouter(P, "piano", "Piano", piano.concat([{ t: 32, d: 4, midi: nn("A2"), vel: 90 }, { t: 32, d: 4, midi: nn("E3"), vel: 80 }, { t: 32, d: 4, midi: nn("A3"), vel: 80 }, { t: 32, d: 4, midi: nn("C4"), vel: 80 }]));
  ajouter(P, "flute", "Flûte", seq("E5:1.5 D5:.5 C5:1 A4:1 C5:2 F5:1 E5:1 E5:1.5 D5:.5 C5:1 G4:1 B4:3 _:1 A5:1.5 G5:.5 E5:1 C5:1 C5:2 A5:1 G5:1 D5:1 E5:1 F5:1 D5:1 E5:2 G#5:2 A5:4", 0, 88));
  ajouter(P, "violon", "Violon", seq("_:16 C5:4 A4:4 B4:2 D5:2 G#4:2 B4:2 C5:4", 0, 84));
  ajouter(P, "harpe", "Harpe", seq("A4:.25 B4:.25 C5:.25 D5:.25 E5:.25 F5:.25 G5:.25 A5:.25", 14, 82, 4).concat(seq("[A3,E4,A4,C5]:4", 32, 80)));
  ajouter(P, "marimba", "Marimba", marimba);
  ajouter(P, "basse", "Basse", basse.concat([{ t: 32, d: 4, midi: nn("A1"), vel: 100 }]));
  ajouter(P, "batterie", "Batterie", batt);
  return P;
}

// ------------------------------------------------------------ 2. Néon express (do mineur, 124 BPM) : nappe, lead, piano électrique, basse, batterie
function neon() {
  const P = nouveauProjet("Néon express"); P.bpm = 124; P.ton = { tonique: 0, mode: "mineur" };
  const grille = ["Cm", "Ab", "Eb", "Bb", "Cm", "Ab", "Eb", "Bb"];
  const nappe = [], basse = [], ep = [], batt = [];
  grille.forEach((a, m) => {
    const t = m * 4, [r, ti, q] = ACC[a];
    const v = [nn(r + "4"), nn(ti + "4"), nn(q + "4")].map(x => (x > nn("G4") ? x - 12 : x));
    v.forEach(x => nappe.push({ t, d: 3.9, midi: x, vel: 80 }));
    const b = nn(r + "2") > nn("F2") ? nn(r + "1") : nn(r + "2");
    for (let k = 0; k < 8; k++) basse.push({ t: t + k * 0.5, d: 0.42, midi: b + (k % 2 ? 12 : 0), vel: k % 2 ? 84 : 104 });
    if (m < 4) [1.5, 3.5].forEach(o => v.forEach(x => ep.push({ t: t + o, d: 0.35, midi: x + 12, vel: 78 })));
    for (let k = 0; k < 4; k++) batt.push({ t: t + k, d: 0.25, midi: 36, vel: 112 });
    [1, 3].forEach(o => batt.push({ t: t + o, d: 0.25, midi: 39, vel: 96 }));
    for (let k = 0; k < 16; k++) batt.push({ t: t + k * 0.25, d: 0.2, midi: k % 4 === 2 ? 46 : 42, vel: k % 4 === 2 ? 80 : 50 + (k % 2) * 12 });
    if (m % 4 === 0) batt.push({ t, d: 0.25, midi: 49, vel: 104 });
  });
  batt.push({ t: 32, d: 0.25, midi: 49, vel: 112 }, { t: 32, d: 0.25, midi: 36, vel: 112 });
  ajouter(P, "nappe", "Nappe", nappe.concat([{ t: 32, d: 4, midi: nn("C4"), vel: 80 }, { t: 32, d: 4, midi: nn("Eb4"), vel: 80 }, { t: 32, d: 4, midi: nn("G4"), vel: 80 }]));
  ajouter(P, "lead", "Lead", seq("_:16 G5:.75 G5:.75 Eb5:.5 F5:1 G5:1 Ab5:.75 G5:.75 F5:.5 Eb5:2 Bb4:.5 Eb5:.5 G5:.75 F5:.75 Eb5:.5 D5:1 Bb4:1 C5:.5 D5:.5 Eb5:.5 F5:.5 G5:1 Bb5:1 C6:4", 0, 100, 0.9));
  ajouter(P, "epiano", "Piano électrique", ep);
  ajouter(P, "basse", "Basse", basse.concat([{ t: 32, d: 3, midi: nn("C2"), vel: 104 }]));
  ajouter(P, "batterie", "Batterie", batt);
  return P;
}

// ------------------------------------------------------------ 3. Garage (mi mineur, 140 BPM) : guitare saturée, orgue, basse, batterie, trompette
function garage() {
  const P = nouveauProjet("Garage"); P.bpm = 140; P.ton = { tonique: 4, mode: "mineur" };
  const gt = [], basse = [], batt = [], orgue = [];
  const riff = [["E2", 0, 0.5], ["E2", 0.5, 0.5], ["G2", 1, 0.5], ["E2", 1.5, 0.5], ["A2", 2, 0.75], ["E2", 2.75, 0.25], ["B2", 3, 0.5], ["A2", 3.5, 0.5]];
  for (let m = 0; m < 8; m++) {
    const t = m * 4;
    riff.forEach(([n, o, d]) => { const r = nn(n); [r, r + 7, r + 12].forEach(x => gt.push({ t: t + o, d: d * 0.9, midi: x, vel: 108 })); basse.push({ t: t + o, d: d * 0.9, midi: r - 12, vel: 100 }); });
    batt.push({ t, d: 0.25, midi: 36, vel: 112 }, { t: t + 1.5, d: 0.25, midi: 36, vel: 100 }, { t: t + 2, d: 0.25, midi: 36, vel: 108 }, { t: t + 1, d: 0.25, midi: 38, vel: 112 }, { t: t + 3, d: 0.25, midi: 38, vel: 116 });
    for (let k = 0; k < 8; k++) batt.push({ t: t + k * 0.5, d: 0.25, midi: m >= 4 ? 51 : 42, vel: k % 2 ? 70 : 92 });
    if (m % 2 === 0) batt.push({ t, d: 0.25, midi: m === 4 ? 52 : 49, vel: 110 });
    if (m >= 4) { const ac = [["E3", "G3", "B3"], ["C3", "E3", "G3"], ["D3", "F#3", "A3"], ["B2", "D#3", "F#3"]][m - 4]; ac.forEach(x => orgue.push({ t, d: 3.9, midi: nn(x), vel: 90 })); }
  }
  [[48, 3], [48, 3.25], [45, 3.5], [41, 3.75]].forEach(([m, o]) => batt.push({ t: 28 + o, d: 0.25, midi: m, vel: 104 }));
  batt.push({ t: 32, d: 0.25, midi: 49, vel: 120 }, { t: 32, d: 0.25, midi: 36, vel: 120 });
  [40, 47, 52].forEach(x => gt.push({ t: 32, d: 3.5, midi: x, vel: 116 }));
  ajouter(P, "guitare", "Guitare", gt);
  ajouter(P, "orgue", "Orgue", orgue);
  ajouter(P, "trompette", "Trompette", seq("_:16 B4:1 G4:.5 A4:.5 B4:1 D5:1 C5:1.5 B4:.5 A4:2 A4:1 F#4:.5 G4:.5 A4:1 B4:1 F#4:4 E5:4", 0, 100, 0.9));
  ajouter(P, "basse", "Basse", basse.concat([{ t: 32, d: 3.5, midi: nn("E1"), vel: 110 }]));
  ajouter(P, "batterie", "Batterie", batt);
  return P;
}

export const DEMOS = [
  { id: "lumiere", titre: "Lumière de nuit", sous: "Piano, flûte, violon, harpe, marimba", icone: "🌙", faire: lumiere },
  { id: "neon", titre: "Néon express", sous: "Synthé lead, nappe, basse, beat électro", icone: "⚡", faire: neon },
  { id: "garage", titre: "Garage", sous: "Guitare saturée, orgue, trompette, batterie rock", icone: "🎸", faire: garage },
];
