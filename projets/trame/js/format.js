// Trame — le format de fichier .trame : un morceau écrit comme une partition, lisible et modifiable à la main.
// Quand on l'ouvre, tout est déjà rangé : les sons, les patterns et le morceau (et la lecture démarre).
//
// ♫ TRAME 1
// titre: Forge d'acier
// bpm: 176
//
// == sons
// gc      ac_kick    vol 0.9  nom "Grosse caisse"
// gtrG    guitare    vol 0.7  pan -0.7  rev 0.1
//
// == pattern riffA  mesures 2  nom "Riff A"  couleur #ef4444
// gc      x.xxx.xxx.xxx.x. x.xxx.xxx.x.x.x.          ← une case = une double-croche : X fort, x normal, o doux, . rien
// gtrG    (mi2:2 mi2:1 mi2:1)*3 sol2+re3:2! la2+mi3:2!   ← notes : hauteur:durée en cases, + = accord, _ = silence, ! fort, ? doux
//
// == morceau
// Groupe : intro@1 riffA@5x8 refrain@21x8                ← pattern@mesure, xN = dure N mesures (le pattern se répète)
import { SON } from "./son.js?v=2";
import { uid, COULEURS, normaliser } from "./projet.js?v=2";

export const ENTETE = "♫ TRAME 1";
const NOMS = ["do", "do#", "ré", "ré#", "mi", "fa", "fa#", "sol", "sol#", "la", "la#", "si"];
const BASES = { do: 0, re: 2, ré: 2, mi: 4, fa: 5, sol: 7, la: 9, si: 11, c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };

export const estTrame = txt => /^\s*♫?\s*TRAME\b/i.test(txt);

// « mi2 », « fa#3 », « sib1 », « ré♭4 », « 64 » → numéro MIDI (do4 = 60)
export function hauteur(s) {
  s = s.trim().toLowerCase();
  if (/^\d+$/.test(s)) return +s;
  const m = s.match(/^(do|ré|re|mi|fa|sol|la|si|[cdefgab])([#♯b♭]?)(-?\d+)$/);
  if (!m) throw new Error(`note inconnue « ${s} »`);
  let n = BASES[m[1]];
  if (m[2] === "#" || m[2] === "♯") n++; else if (m[2] === "b" || m[2] === "♭") n--;
  return (+m[3] + 1) * 12 + n;
}
export const nomHauteur = m => NOMS[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);

// découpe en mots en gardant les "textes entre guillemets"
function mots(ligne) {
  const r = []; const re = /"([^"]*)"|(\S+)/g; let m;
  while ((m = re.exec(ligne))) r.push(m[1] != null ? { q: m[1] } : m[2]);
  return r;
}
const sansCommentaire = l => /^\s*(#|\/\/)/.test(l) ? "" : l.replace(/\s\/\/.*$/, "").trimEnd();

// ------------------------------------------------------------ lecture
export function lireTrame(texte) {
  const lignes = texte.replace(/\r/g, "").split("\n");
  if (!estTrame(lignes[0] || "")) throw new Error("Ce fichier ne commence pas par « ♫ TRAME 1 ».");
  const P = { v: 1, titre: "Sans titre", bpm: 120, swing: 0, volume: 0.85, canaux: [], patterns: [], pistes: [], clips: [], pat: null };
  const canaux = new Map(), patterns = new Map(), aClips = [];
  let section = "tete", pat = null, num = 0;
  const err = msg => { throw new Error(`ligne ${num} : ${msg}`); };
  for (const brute of lignes.slice(1)) {
    num++;
    const l = sansCommentaire(brute);
    if (!l.trim()) continue;
    const titreSec = l.match(/^\s*==\s*(\S+)\s*(.*)$/);
    if (titreSec) {
      const quoi = titreSec[1].toLowerCase();
      if (quoi === "sons") section = "sons";
      else if (quoi === "morceau") section = "morceau";
      else if (quoi === "pattern") {
        const w = mots(titreSec[2]); if (!w.length || typeof w[0] !== "string") err("il manque le nom du pattern");
        pat = { id: uid(), cle: w[0], nom: w[0], couleur: COULEURS[patterns.size % COULEURS.length], mesures: 1, notes: {} };
        for (let i = 1; i < w.length; i++) {
          const k = typeof w[i] === "string" ? w[i].toLowerCase() : "";
          if (k === "mesures") pat.mesures = Math.max(1, Math.min(8, parseInt(w[++i], 10) || 1));
          else if (k === "nom") pat.nom = typeof w[i + 1] === "object" ? w[++i].q : w[++i];
          else if (k === "couleur") pat.couleur = w[++i];
        }
        if (patterns.has(pat.cle)) err(`le pattern « ${pat.cle} » existe déjà`);
        patterns.set(pat.cle, pat); P.patterns.push(pat); section = "pattern";
      } else err(`section inconnue « ${quoi} » (sons, pattern ou morceau)`);
      continue;
    }
    if (section === "tete") {
      const m = l.match(/^\s*([a-zé]+)\s*:\s*(.*)$/i); if (!m) continue;
      const k = m[1].toLowerCase(), v = m[2].trim();
      if (k === "titre") P.titre = v; else if (k === "bpm") P.bpm = +v; else if (k === "swing") P.swing = +v; else if (k === "volume") P.volume = +v; else if (k === "vue") P.vue = v.trim().toLowerCase();
    } else if (section === "sons") {
      const w = mots(l); if (w.length < 2) err("il faut : identifiant  son  [réglages]");
      const cle = w[0], son = w[1], d = SON[son];
      if (!d) err(`son inconnu « ${son} »`);
      const c = { id: uid(), cle, nom: d.nom, son, couleur: d.couleur, note: d.note, vol: 0.8, pan: 0, rev: d.type === "mel" ? 0.15 : 0.05, echo: 0, coupe: 1, mute: false, solo: false };
      for (let i = 2; i < w.length; i++) {
        const k = typeof w[i] === "string" ? w[i].toLowerCase() : "";
        const val = () => { const x = w[++i]; return typeof x === "object" ? x.q : x; };
        if (k === "vol") c.vol = +val(); else if (k === "pan") c.pan = +val(); else if (k === "rev") c.rev = +val(); else if (k === "echo" || k === "écho") c.echo = +val();
        else if (k === "filtre") c.coupe = +val(); else if (k === "note") c.note = hauteur(val()); else if (k === "nom") c.nom = val(); else if (k === "couleur") c.couleur = val();
        else if (k === "muet") c.mute = true; else if (k === "solo") c.solo = true;
      }
      canaux.set(cle, c); P.canaux.push(c);
    } else if (section === "pattern") {
      const m = l.match(/^\s*(\S+)\s+(.*)$/); if (!m) continue;
      const c = canaux.get(m[1]); if (!c) err(`son « ${m[1]} » pas déclaré dans == sons`);
      const arr = (pat.notes[c.id] ||= []), corps = m[2].trim();
      if (!corps.includes(":")) {
        // une grille : une case par double-croche
        let t = 0;
        for (const ch of corps) {
          if (ch === " " || ch === "|") continue;
          if (ch === "X") arr.push({ t, d: 1, m: c.note, v: 120 }); else if (ch === "x") arr.push({ t, d: 1, m: c.note, v: 100 }); else if (ch === "o") arr.push({ t, d: 1, m: c.note, v: 65 });
          else if (ch !== "." && ch !== "-" && ch !== "_") err(`caractère « ${ch} » dans une grille (X x o .)`);
          t++;
        }
      } else {
        try { lireNotes(corps, arr); } catch (e) { err(e.message); }
      }
    } else if (section === "morceau") {
      const m = l.match(/^\s*([^:]+?)\s*:\s*(.*)$/); if (!m) err("il faut : Nom de la piste : pattern@mesure …");
      let pi = P.pistes.findIndex(p => p.nom === m[1]);
      if (pi < 0) { P.pistes.push({ nom: m[1], mute: false }); pi = P.pistes.length - 1; }
      for (const tok of m[2].split(/\s+/).filter(Boolean)) {
        const x = tok.match(/^([^@]+)@(\d+(?:\.\d+)?)(?:x(\d+(?:\.\d+)?))?$/);
        if (!x) err(`« ${tok} » : écris pattern@mesure ou pattern@mesurexN`);
        aClips.push({ cle: x[1], piste: pi, mesure: +x[2], duree: x[3] ? +x[3] : null, num });
      }
    }
  }
  for (const a of aClips) {
    const p = patterns.get(a.cle); if (!p) throw new Error(`ligne ${a.num} : pattern « ${a.cle} » inconnu`);
    P.clips.push({ id: uid(), pat: p.id, piste: a.piste, debut: Math.round((a.mesure - 1) * 16), duree: Math.round((a.duree ?? p.mesures) * 16) });
  }
  if (!P.canaux.length) throw new Error("aucun son (section == sons)");
  while (P.pistes.length < 8) P.pistes.push({ nom: "Piste " + (P.pistes.length + 1), mute: false });
  P.patterns.forEach(p => { delete p.cle; }); P.canaux.forEach(c => { delete c.cle; });
  if (P.patterns.length) P.pat = (P.patterns.find(p => Object.keys(p.notes).length) || P.patterns[0]).id;
  return normaliser(P);
}

// une ligne de notes : jetons séparés par des espaces ; ( … )*N répète ; >N saute à la case N
function lireNotes(corps, arr) {
  const jetons = corps.replace(/\(/g, " ( ").replace(/\)\s*\*\s*(\d+)/g, " )*$1 ").replace(/\)(?!\*)/g, " ) ").split(/\s+/).filter(t => t && t !== "|");
  let i = 0;
  function suite(fin) {
    const res = [];
    while (i < jetons.length) {
      const j = jetons[i];
      if (j === "(") { i++; const dedans = suite(true); const f = jetons[i++] || ""; const r = f.startsWith(")*") ? Math.max(1, +f.slice(2)) : 1; for (let k = 0; k < r; k++) res.push(...dedans); continue; }
      if (j.startsWith(")")) { if (!fin) throw new Error("parenthèse fermante en trop"); return res; }
      res.push(j); i++;
    }
    if (fin) throw new Error("il manque « )*N »");
    return res;
  }
  let t = 0;
  for (const j of suite(false)) {
    if (/^>\d+(\.\d+)?$/.test(j)) { t = +j.slice(1); continue; }
    const m = j.match(/^([^:]+):(\d+(?:\.\d+)?)([!?]|@\d+)?$/);
    if (!m) throw new Error(`« ${j} » : écris hauteur:durée (ex. mi2:2)`);
    const d = +m[2], v = m[3] === "!" ? 120 : m[3] === "?" ? 70 : m[3] ? Math.max(1, Math.min(127, +m[3].slice(1))) : 100;
    if (m[1] !== "_") for (const h of m[1].split("+")) arr.push({ t, d, m: hauteur(h), v });
    t += d;
  }
}

// ------------------------------------------------------------ écriture
const nb = x => String(Math.round(x * 1000) / 1000);
function cles(liste, base) {
  const vus = new Set();
  return liste.map(o => {
    let k = base(o).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 16) || "x";
    let c = k, n = 2; while (vus.has(c)) c = k + n++; vus.add(c); return c;
  });
}
const guill = s => '"' + String(s).replace(/"/g, "'") + '"';
function marque(v) { return v >= 115 ? (v === 120 ? "!" : "@" + v) : v < 75 ? (v === 70 ? "?" : "@" + v) : v === 100 ? "" : "@" + v; }
export function ecrireTrame(P) {
  const out = [ENTETE, `titre: ${P.titre}`, `bpm: ${P.bpm}`];
  if (P.swing) out.push(`swing: ${nb(P.swing)}`);
  if (P.volume !== 0.85) out.push(`volume: ${nb(P.volume)}`);
  if (P.vue) out.push(`vue: ${P.vue}`);
  const ck = cles(P.canaux, c => c.nom), pk = cles(P.patterns, p => p.nom);
  const larg = Math.max(...ck.map(k => k.length)) + 2;
  out.push("", "== sons");
  P.canaux.forEach((c, i) => {
    const d = SON[c.son], r = [ck[i].padEnd(larg), c.son.padEnd(12)];
    r.push(`vol ${nb(c.vol)}`); if (c.pan) r.push(`pan ${nb(c.pan)}`); r.push(`rev ${nb(c.rev)}`); if (c.echo) r.push(`echo ${nb(c.echo)}`);
    if (c.coupe < 1) r.push(`filtre ${nb(c.coupe)}`); if (c.note !== d.note) r.push(`note ${nomHauteur(c.note)}`);
    if (c.nom !== d.nom) r.push(`nom ${guill(c.nom)}`); if (c.couleur !== d.couleur) r.push(`couleur ${c.couleur}`);
    if (c.mute) r.push("muet"); if (c.solo) r.push("solo");
    out.push(r.join("  "));
  });
  P.patterns.forEach((p, pi) => {
    out.push("", `== pattern ${pk[pi]}  mesures ${p.mesures}${p.nom !== pk[pi] ? "  nom " + guill(p.nom) : ""}  couleur ${p.couleur}`);
    const L = p.mesures * 16;
    P.canaux.forEach((c, i) => {
      const ns = (p.notes[c.id] || []).filter(n => n.t < L).sort((a, b) => a.t - b.t || a.m - b.m);
      if (!ns.length) return;
      if (ns.every(n => n.m === c.note && Number.isInteger(n.t) && n.d <= 1)) {
        const g = Array(L).fill(".");
        ns.forEach(n => (g[n.t] = n.v >= 115 ? "X" : n.v < 75 ? "o" : "x"));
        const blocs = []; for (let b = 0; b < L; b += 16) blocs.push(g.slice(b, b + 16).join(""));
        out.push(ck[i].padEnd(larg) + blocs.join(" "));
        return;
      }
      // des lignes de notes : accords regroupés, voix séparées quand ça se chevauche
      const groupes = [];
      for (const n of ns) {
        const g = groupes.find(x => x.t === n.t && x.d === n.d && x.v === n.v);
        if (g) g.m.push(n.m); else groupes.push({ t: n.t, d: n.d, v: n.v, m: [n.m] });
      }
      const voix = [];
      for (const g of groupes) {
        let v = voix.find(x => x.fin <= g.t + 1e-9);
        if (!v) { v = { fin: 0, jetons: [] }; voix.push(v); }
        if (g.t > v.fin + 1e-9) v.jetons.push(`_:${nb(g.t - v.fin)}`);
        v.jetons.push(`${g.m.map(nomHauteur).join("+")}:${nb(g.d)}${marque(g.v)}`);
        v.fin = g.t + g.d;
      }
      voix.forEach(v => out.push(ck[i].padEnd(larg) + v.jetons.join(" ")));
    });
  });
  if (P.clips.length) {
    out.push("", "== morceau");
    const kp = new Map(P.patterns.map((p, i) => [p.id, pk[i]]));
    P.pistes.forEach((pi, i) => {
      const cl = P.clips.filter(c => c.piste === i).sort((a, b) => a.debut - b.debut);
      if (!cl.length) return;
      const nom = (pi.nom || "Piste " + (i + 1)).replace(/:/g, " ");
      out.push(`${nom} : ` + cl.map(c => { const p = P.patterns.find(x => x.id === c.pat); return `${kp.get(c.pat)}@${nb(c.debut / 16 + 1)}${c.duree !== p.mesures * 16 ? "x" + nb(c.duree / 16) : ""}`; }).join("  "));
    });
  }
  return out.join("\n") + "\n";
}
