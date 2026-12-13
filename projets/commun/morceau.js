/* Morceau Vaelkor (.vmus) : un morceau entier dans un seul fichier texte, écrit en code.
   Script classique : expose window.Morceau. Utilisé par Studio, BeatForge (et Partition Code a sa propre petite copie).

   Le fichier :
     ♫ VMUS 1                       ← 1re ligne (obligatoire)
     titre: Néon Rush
     bpm: 174
     tonalite: la mineur
     mesure: 4/4
     mesures: 48
     kit: metal                     ← style de batterie de BeatForge (metal, trap, house, lofi, bit8, viking, phonk, drill, afro, jersey, reggaeton)

     == partition py                ← code de Partition Code (py ou js) : toutes les parties qui ont des notes
     ...
     == batterie                    ← la batterie en grilles
     motif drop
       kick    X.........X.....     16 cases par mesure (doubles croches) ; 32 cases = un motif de 2 mesures
       caisse  ....X.......X...     X fort · x normal · o doux · 1 à 9 force au choix · . ou - rien ; espaces et | ignorés
     mesures 17-23 : drop           les mesures 17 à 23 jouent « drop »
     mesure 24 : fill
     mesures 25-32 : drop drop drop fill     plusieurs motifs : ils tournent dans l'ordre

     == orchestre                   ← les parties jouées par Orchestre (violon, trompette, harpe, flute, marimba, piano, orgue, nappe, lead…)
     partie Violons violon
     force ff                       pp p mp mf f ff fff, ou 1 à 127
     transpose 12                   en demi-tons (12 = une octave plus haut)
     motif contre = do5:4 do5:2 la4:2 mi5:4 re5:2 si4:2
     mesures 17-32 : @contre        la suite de notes tourne jusqu'à remplir les mesures
     mesure 48 : [la4 mi5 la5]:4    [ ] = accord, _ = silence, la durée en noires après « : »
*/
(function () {
  "use strict";
  const ENTETE = /^\s*(?:♫\s*)?VMUS\s+(\d+)/i;
  const FUTS = {
    kick: 36, "grosse-caisse": 36, gc: 36, bd: 36,
    caisse: 38, "caisse-claire": 38, snare: 38, sd: 38,
    rim: 37, cercle: 37, clap: 39,
    charley: 42, hh: 42, "charley-ferme": 42, pedale: 44, "charley-pied": 44, "charley-ouvert": 46, oh: 46,
    crash: 49, crash2: 57, ride: 51, "cloche-ride": 53, china: 52, splash: 55, cloche: 56, cowbell: 56,
    "tom-aigu": 50, tom: 48, "tom-moyen": 47, "tom-grave": 45, "tom-basse": 41,
  };
  const KITS = ["metal", "trap", "house", "lofi", "bit8", "viking", "phonk", "drill", "afro", "jersey", "reggaeton"];
  const sans = s => String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
  const force = c => c === "X" ? 122 : c === "x" ? 100 : c === "o" ? 62 : /[1-9]/.test(c) ? Math.round(14 * +c) : 0;

  function estVmus(texte) { return ENTETE.test(String(texte || "").split(/\r?\n/, 1)[0]); }

  // texte -> { titre, bpm, tonalite, mesure, mesures, kit, partition: {langage, texte} | null, batterie: {pistes, notes} | null, motifsBatterie, avert: [] }
  function lire(texte) {
    const lignes = String(texte || "").replace(/^﻿/, "").split(/\r?\n/);
    if (!estVmus(lignes[0])) throw new Error("ce n'est pas un morceau .vmus (la 1re ligne doit être « ♫ VMUS 1 »)");
    const m = { titre: "Sans titre", bpm: 120, tonalite: null, mesure: "4/4", mesures: 0, kit: null, partition: null, batterie: null, orchestre: null, motifsBatterie: 0, avert: [] };
    let section = "tete", code = [], bat = [], orch = [], langage = "py";
    lignes.slice(1).forEach((l, i) => {
      const n = i + 2, s = /^==\s*(\S+)\s*(\S*)/.exec(l);
      if (s) {
        const nom = sans(s[1]);
        if (nom === "partition") { section = "partition"; langage = sans(s[2]) === "js" ? "js" : "py"; }
        else if (nom === "batterie") section = "batterie";
        else if (nom === "orchestre") section = "orchestre";
        else throw new Error(`ligne ${n} : section « ${s[1]} » inconnue (== partition py, == partition js, == batterie ou == orchestre)`);
        return;
      }
      if (section === "partition") { code.push(l); return; }
      if (section === "batterie") { bat.push([n, l]); return; }
      if (section === "orchestre") { orch.push([n, l]); return; }
      const t = l.replace(/#.*/, "").trim();
      if (!t) return;
      const kv = /^([\wéè]+)\s*:\s*(.+)$/.exec(t);
      if (!kv) throw new Error(`ligne ${n} : j'attends « nom: valeur » (titre, bpm, tonalite, mesure, mesures, kit)`);
      const k = sans(kv[1]), v = kv[2].trim();
      if (k === "titre") m.titre = v.slice(0, 60);
      else if (k === "bpm" || k === "tempo") { m.bpm = Number(v); if (!(m.bpm >= 40 && m.bpm <= 300)) throw new Error(`ligne ${n} : bpm entre 40 et 300`); }
      else if (k === "tonalite") m.tonalite = v;
      else if (k === "mesure") { if (!/^\d{1,2}\/(2|4|8|16)$/.test(v.replace(/\s/g, ""))) throw new Error(`ligne ${n} : mesure comme « 4/4 »`); m.mesure = v.replace(/\s/g, ""); }
      else if (k === "mesures") { m.mesures = Math.round(Number(v)); if (!(m.mesures >= 1 && m.mesures <= 999)) throw new Error(`ligne ${n} : mesures entre 1 et 999`); }
      else if (k === "kit") { m.kit = sans(v); if (!KITS.includes(m.kit)) throw new Error(`ligne ${n} : kit « ${v} » inconnu (${KITS.join(", ")})`); }
      else m.avert.push(`ligne ${n} : « ${kv[1]} » ignoré`);
    });
    const src = code.join("\n").trim();
    if (src) m.partition = { langage, texte: src + "\n" };
    if (bat.some(([, l]) => l.replace(/#.*/, "").trim())) lireBatterie(bat, m);
    if (orch.some(([, l]) => l.replace(/#.*/, "").trim())) lireOrchestre(orch, m);
    return m;
  }

  // ---------------------------------------------------------------- section orchestre
  const DEMI = { do: 0, re: 2, mi: 4, fa: 5, sol: 7, la: 9, si: 11 };
  const NUANCES = { ppp: 28, pp: 40, p: 55, mp: 70, mf: 85, f: 100, ff: 115, fff: 125 };
  const INSTRUMENTS_O = ["piano", "epiano", "orgue", "guitare", "basse", "violon", "flute", "trompette", "lead", "nappe", "marimba", "harpe"];
  function hauteur(txt, n) {
    const r = /^(do|re|mi|fa|sol|la|si)(#|b|♯|♭)?(-?\d)$/.exec(sans(txt));
    if (!r) throw new Error(`ligne ${n} : « ${txt} » n'est pas une note (exemples : la4, do#5, sib3)`);
    return 12 * (+r[3] + 1) + DEMI[r[1]] + (r[2] ? (/#|♯/.test(r[2]) ? 1 : -1) : 0);
  }
  // « mi5:1 [la3 do4]:2 _:1 » -> [{ d, midis: [...] }]
  function suiteNotes(txt, n) {
    const out = [];
    for (const tok of txt.match(/\[[^\]]*\](?::[\d.\/]+)?|\S+/g) || []) {
      const r = /^(\[[^\]]*\]|[^:]+)(?::([\d.]+(?:\/\d+)?))?$/.exec(tok);
      if (!r) throw new Error(`ligne ${n} : « ${tok} » illisible`);
      let d = 1;
      if (r[2]) { const [a, b] = r[2].split("/"); d = b ? +a / +b : +a; }
      if (!(d > 0 && d <= 64)) throw new Error(`ligne ${n} : durée « ${r[2]} » impossible`);
      const t = r[1];
      if (t === "_" || t === "-") out.push({ d, midis: [] });
      else if (t[0] === "[") out.push({ d, midis: t.slice(1, -1).trim().split(/\s+/).filter(Boolean).map(x => hauteur(x, n)) });
      else out.push({ d, midis: [hauteur(t, n)] });
    }
    if (!out.length) throw new Error(`ligne ${n} : aucune note`);
    return out;
  }
  function lireOrchestre(lignes, m) {
    const [num, den] = m.mesure.split("/").map(Number), tpsMesure = 4 * num / den;
    const pistes = [], notes = [], motifs = {};
    let p = null, vel = 100, tr = 0;
    for (const [n, brut] of lignes) {
      const l = brut.replace(/#.*/, "").trim();
      if (!l) continue;
      let r;
      if ((r = /^partie\s+(\S+)\s+(\S+)$/i.exec(l))) {
        const inst = sans(r[2]);
        if (!INSTRUMENTS_O.includes(inst)) throw new Error(`ligne ${n} : instrument « ${r[2]} » inconnu d'Orchestre (${INSTRUMENTS_O.join(", ")})`);
        p = { id: "o" + (pistes.length + 1), nom: r[1].replace(/_/g, " ").slice(0, 30), instrument: inst };
        pistes.push(p); vel = 100; tr = 0;
      } else if ((r = /^force\s+(\S+)$/i.exec(l))) {
        const v = NUANCES[sans(r[1])] || Math.round(+r[1]);
        if (!(v >= 1 && v <= 127)) throw new Error(`ligne ${n} : force pp à fff, ou 1 à 127`);
        vel = v;
      } else if ((r = /^transpose\s+(-?\d+)$/i.exec(l))) {
        tr = +r[1];
      } else if ((r = /^motif\s+([\wéèà-]+)\s*=\s*(.+)$/i.exec(l))) {
        motifs[sans(r[1])] = suiteNotes(r[2], n);
      } else if ((r = /^mesures?\s+(\d+)\s*(?:-\s*(\d+))?\s*:\s*(.+)$/i.exec(l))) {
        if (!p) throw new Error(`ligne ${n} : écris d'abord « partie Nom instrument »`);
        const a = +r[1], b = r[2] ? +r[2] : null;
        // la suite : des notes et des @motifs mélangés
        const seq = [];
        let reste = r[3].trim();
        for (const morceau of reste.split(/\s+(?=@)|(?<=@[\wéèà-]+)\s+/)) {
          const mm = /^@([\wéèà-]+)$/.exec(morceau.trim());
          if (mm) { if (!motifs[sans(mm[1])]) throw new Error(`ligne ${n} : motif « ${mm[1]} » inconnu`); seq.push(...motifs[sans(mm[1])]); }
          else if (morceau.trim()) seq.push(...suiteNotes(morceau, n));
        }
        const debut = (a - 1) * tpsMesure, fin = b ? b * tpsMesure : Infinity;
        let t = debut, i = 0;
        do {
          const x = seq[i % seq.length];
          if (t >= fin - 1e-6) break;
          const d = Math.min(x.d, fin - t);
          x.midis.forEach(mi => notes.push({ t: +t.toFixed(4), d: +(d * 0.98).toFixed(4), midi: mi + tr, vel, piste: p.id }));
          t += x.d; i++;
        } while (b ? t < fin - 1e-6 : i < seq.length);
      } else throw new Error(`ligne ${n} : je ne comprends pas « ${l.slice(0, 40)} » (partie, force, transpose, motif, mesures)`);
    }
    notes.sort((x, y) => x.t - y.t || x.midi - y.midi);
    const vides = pistes.filter(q => !notes.some(x => x.piste === q.id));
    if (vides.length) m.avert.push("orchestre : partie sans note : " + vides.map(q => q.nom).join(", "));
    m.orchestre = notes.length ? { pistes: pistes.filter(q => !vides.includes(q)), notes } : null;
  }

  function lireBatterie(lignes, m) {
    const [num, den] = m.mesure.split("/").map(Number);
    const cases = Math.round(num * 16 / den), noire = 4 / den;           // 4/4 -> 16 cases d'une double croche
    const motifs = {}, plan = [];
    let motif = null;
    for (const [n, brut] of lignes) {
      const l = brut.replace(/#.*/, "").trim();
      if (!l) continue;
      let r;
      if ((r = /^motif\s+([\wéèà-]+)$/i.exec(l))) {
        motif = { nom: sans(r[1]), lignes: [], n };
        if (motifs[motif.nom]) throw new Error(`ligne ${n} : le motif « ${r[1]} » existe déjà`);
        motifs[motif.nom] = motif;
      } else if ((r = /^mesures?\s+(\d+)\s*(?:-\s*(\d+))?\s*:\s*(.+)$/i.exec(l))) {
        const a = +r[1], b = r[2] ? +r[2] : a;
        if (b < a) throw new Error(`ligne ${n} : mesures ${a}-${b} à l'envers`);
        plan.push({ a, b, noms: r[3].trim().split(/\s+/).map(sans), n });
        motif = null;
      } else if ((r = /^([a-z0-9éè-]+)\s+([Xxo1-9.\-|\s]+)$/i.exec(l)) && motif) {
        const fut = sans(r[1]), midi = FUTS[fut];
        if (!midi) throw new Error(`ligne ${n} : « ${r[1]} » n'est pas un fût connu (${Object.keys(FUTS).join(", ")})`);
        const g = r[2].replace(/[\s|]/g, "");
        if (g.length % cases) throw new Error(`ligne ${n} : la grille a ${g.length} cases, il en faut un multiple de ${cases}`);
        motif.lignes.push({ midi, g, n });
      } else throw new Error(`ligne ${n} : je ne comprends pas « ${l.slice(0, 40)} »` + (motif ? "" : " (une grille doit suivre « motif nom »)"));
    }
    const longueur = mo => Math.max(1, ...mo.lignes.map(x => x.g.length / cases));
    for (const mo of Object.values(motifs)) {
      const L = longueur(mo);
      mo.lignes.forEach(x => { if (x.g.length / cases !== L) x.g = x.g.repeat(L / (x.g.length / cases)); });
      mo.mesures = L;
    }
    const notes = [], parMesure = {};
    let derniere = 0;
    for (const p of plan) {
      const liste = p.noms.map(nom => {
        if (nom === "vide" || nom === "rien") return null;
        if (!motifs[nom]) throw new Error(`ligne ${p.n} : motif « ${nom} » inconnu`);
        return motifs[nom];
      });
      // les motifs de la liste tournent ; un motif de 2 mesures en prend 2
      let k = 0, dans = 0;
      for (let mes = p.a; mes <= p.b; mes++) {
        const mo = liste[k % liste.length];
        if (parMesure[mes]) m.avert.push(`batterie : la mesure ${mes} est donnée 2 fois (la 2e gagne)`);
        parMesure[mes] = mo ? mo.nom + ":" + dans : "vide";
        for (let i = notes.length - 1; i >= 0; i--) if (notes[i]._mes === mes) notes.splice(i, 1);
        if (mo) for (const x of mo.lignes) for (let c = 0; c < cases; c++) {
          const v = force(x.g[dans * cases + c]);
          if (v) notes.push({ t: (mes - 1) * num * noire + c * 0.25, d: 0.25, midi: x.midi, vel: v, piste: "batterie", _mes: mes });
        }
        derniere = Math.max(derniere, mes);
        dans++;
        if (!mo || dans >= mo.mesures) { dans = 0; k++; }
      }
    }
    notes.forEach(x => delete x._mes);
    notes.sort((x, y) => x.t - y.t || x.midi - y.midi);
    m.motifsBatterie = new Set(Object.values(parMesure)).size;
    if (m.motifsBatterie > 8) m.avert.push(`batterie : ${m.motifsBatterie} mesures différentes, BeatForge n'en garde que 8`);
    if (!m.mesures) m.mesures = derniere;
    m.batterie = notes.length ? { pistes: [{ id: "batterie", nom: "Batterie", batterie: true }], notes } : null;
  }

  // ouvre un sélecteur de fichier et rend { nom, texte } (ou null si on annule)
  function choisirFichier() {
    return new Promise(res => {
      const i = document.createElement("input");
      i.type = "file"; i.accept = ".vmus,text/plain";
      i.onchange = async () => { const f = i.files[0]; res(f ? { nom: f.name, texte: await f.text() } : null); };
      i.click();
    });
  }

  window.Morceau = { lire, estVmus, choisirFichier, FUTS, KITS, EXTENSION: ".vmus" };
})();
