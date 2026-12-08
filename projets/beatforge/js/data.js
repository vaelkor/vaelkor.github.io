/* BeatForge — données : gammes, pistes, kits, sons, démos */
(function () {
  'use strict';
  const BF = window.BF = window.BF || {};

  BF.NOTES = ['Do', 'Do#', 'Ré', 'Ré#', 'Mi', 'Fa', 'Fa#', 'Sol', 'Sol#', 'La', 'La#', 'Si'];

  BF.SCALES = {
    majeur:      { nom: 'Majeur',            n: [0, 2, 4, 5, 7, 9, 11] },
    mineur:      { nom: 'Mineur',            n: [0, 2, 3, 5, 7, 8, 10] },
    pentamaj:    { nom: 'Penta majeure',     n: [0, 2, 4, 7, 9] },
    pentamin:    { nom: 'Penta mineure',     n: [0, 3, 5, 7, 10] },
    blues:       { nom: 'Blues',             n: [0, 3, 5, 6, 7, 10] },
    dorien:      { nom: 'Dorien',            n: [0, 2, 3, 5, 7, 9, 10] },
    phrygien:    { nom: 'Phrygien',          n: [0, 1, 3, 5, 7, 8, 10] },
    harmonique:  { nom: 'Mineur harmonique', n: [0, 2, 3, 5, 7, 8, 11] }
  };

  // 10 pistes de batterie + synthé + basse (indices 10 et 11 dans le mixeur)
  BF.TRACKS = [
    { id: 'kick',  nom: 'Kick',            court: 'Kick',    col: '#a855f7' },
    { id: 'snare', nom: 'Caisse claire',   court: 'Caisse',  col: '#f472b6' },
    { id: 'clap',  nom: 'Clap',            court: 'Clap',    col: '#fb7185' },
    { id: 'ch',    nom: 'Charley fermé',   court: 'Hi-hat', col: '#22d3ee' },
    { id: 'oh',    nom: 'Charley ouvert',  court: 'Open', col: '#38bdf8' },
    { id: 'tomL',  nom: 'Tom grave',       court: 'Tom ↓',   col: '#fb923c' },
    { id: 'tomH',  nom: 'Tom aigu',        court: 'Tom ↑',   col: '#fbbf24' },
    { id: 'rim',   nom: 'Rimshot',         court: 'Rim',     col: '#a3e635' },
    { id: 'perc',  nom: 'Cloche',          court: 'Perc',    col: '#34d399' },
    { id: 'b808',  nom: '808',             court: '808',     col: '#e879f9' }
  ];
  BF.SYNTH_COL = '#818cf8';
  BF.BASS_COL = '#f43f5e';

  // Paramètres de base des voix de batterie
  BF.VOICES = {
    kick:  { f0: 160, f1: 50, pd: 0.07, hold: 0.02, dec: 0.42, click: 0.5, clickF: 3000, drive: 1.6, g: 1, skin: 0 },
    snare: { body: 190, bodyG: 0.55, bdec: 0.12, hp: 1200, lp: 9000, ndec: 0.2, nG: 0.75, g: 0.8 },
    clap:  { f: 1300, q: 1.1, dec: 0.22, g: 1.2 },
    ch:    { base: 40, hp: 7000, bpf: 10000, dec: 0.05, g: 0.7, noise: 0.35 },
    oh:    { base: 40, hp: 6500, bpf: 9500, dec: 0.38, g: 0.55, noise: 0.35 },
    tomL:  { f: 95, dec: 0.45, g: 0.85, noise: 0.18, pd: 0.12 },
    tomH:  { f: 150, dec: 0.38, g: 0.8, noise: 0.18, pd: 0.1 },
    rim:   { f1: 1700, f2: 470, dec: 0.045, g: 0.6 },
    perc:  { type: 'cowbell', f: 560, dec: 0.35, g: 0.45 },
    b808:  { dec: 1.2, drive: 2.5, g: 0.85, punch: 2.2 }
  };

  // Envois réverb / écho par piste [rev, delay] (0-9 batterie, 10 synthé, 11 basse)
  const SENDS = [[0, 0], [0.25, 0.04], [0.35, 0.08], [0.05, 0], [0.12, 0], [0.25, 0], [0.25, 0], [0.2, 0.12], [0.3, 0.18], [0.02, 0], [0.4, 0.4], [0.04, 0]];

  BF.KITS = {
    trap: {
      nom: 'Trap', bpm: 140, swing: 0, synth: 'cloche', bass: '808', gammes: ['mineur', 'harmonique', 'phrygien'],
      fx: { rev: 0.28, del: 0.3, pump: 0 }, revSize: 2.2, sends: SENDS,
      voices: {
        kick: { f0: 190, f1: 52, pd: 0.055, dec: 0.33, click: 0.7, drive: 2.6 },
        snare: { body: 215, bodyG: 0.42, hp: 1800, ndec: 0.16, nG: 0.85 },
        clap: { f: 1500, dec: 0.2 },
        ch: { dec: 0.035, g: 0.6 },
        oh: { dec: 0.3 },
        perc: { type: 'cowbell', f: 560 },
        b808: { dec: 1.6, drive: 3.2 }
      }
    },
    house: {
      nom: 'House', bpm: 124, swing: 8, synth: 'stab', bass: 'acide', gammes: ['mineur', 'dorien'],
      fx: { rev: 0.3, del: 0.25, pump: 0.45 }, revSize: 2.4, sends: SENDS,
      voices: {
        kick: { f0: 140, f1: 47, pd: 0.05, hold: 0.04, dec: 0.36, click: 0.35, drive: 1.9 },
        clap: { f: 1150, dec: 0.3, g: 1.25 },
        oh: { dec: 0.26 },
        perc: { type: 'conga', f: 310, dec: 0.25, g: 0.6 }
      }
    },
    lofi: {
      nom: 'Lo-fi', bpm: 82, swing: 32, synth: 'epiano', bass: 'rond', gammes: ['majeur', 'dorien'],
      fx: { rev: 0.35, del: 0.18, pump: 0 }, revSize: 2.6, sends: SENDS,
      color: 6500, crackle: 0.05, wobble: 9,
      voices: {
        kick: { f0: 115, f1: 47, pd: 0.06, dec: 0.32, click: 0.12, drive: 1.3 },
        snare: { body: 175, bodyG: 0.6, hp: 900, lp: 5200, ndec: 0.22, nG: 0.65 },
        ch: { hp: 4000, bpf: 6000, dec: 0.055, g: 0.8 },
        oh: { hp: 4000, bpf: 6000, dec: 0.3, g: 0.6 },
        rim: { f1: 1400, f2: 400, dec: 0.05 },
        perc: { type: 'shaker', g: 0.85 }
      }
    },
    bit8: {
      nom: '8-bit', bpm: 150, swing: 0, synth: 'chip', bass: 'triangle', gammes: ['mineur', 'majeur'],
      fx: { rev: 0.12, del: 0.22, pump: 0 }, revSize: 1.4, sends: SENDS,
      noms: { kick: 'Boum', snare: 'Bruit', perc: 'Bip', b808: 'Tri' },
      voices: {
        kick: { chip: 1, g: 0.9 }, snare: { chip: 1, nG: 0.42 }, clap: { chip: 1, g: 0.55 }, ch: { chip: 1, dec: 0.03 }, oh: { chip: 1, dec: 0.2 },
        tomL: { chip: 1, f: 110, dec: 0.25 }, tomH: { chip: 1, f: 180, dec: 0.2 }, rim: { chip: 1 },
        perc: { type: 'blip', f: 880, g: 0.3 }, b808: { chip: 1, dec: 0.6, drive: 1 }
      }
    },
    viking: {
      nom: 'Épique viking', bpm: 90, swing: 0, synth: 'cor', bass: 'drone', gammes: ['mineur', 'dorien', 'phrygien'],
      fx: { rev: 0.45, del: 0.15, pump: 0 }, revSize: 4,
      sends: [[0.3, 0], [0.4, 0.05], [0.5, 0.1], [0.08, 0], [0.15, 0], [0.5, 0], [0.5, 0], [0.35, 0.1], [0.45, 0.15], [0.2, 0], [0.45, 0.25], [0.08, 0]],
      noms: { kick: 'Tambour', snare: 'Peau', clap: 'Clameur', ch: 'Chaînes', oh: 'Cymbale', tomL: 'Fût ↓', tomH: 'Fût ↑', rim: 'Bouclier', perc: 'Enclume', b808: 'Boum' },
      voices: {
        kick: { f0: 115, f1: 44, pd: 0.12, hold: 0.04, dec: 0.85, click: 0.25, drive: 1.6, skin: 0.6 },
        snare: { body: 150, bodyG: 0.75, bdec: 0.2, hp: 500, lp: 4500, ndec: 0.32, nG: 0.6 },
        clap: { f: 900, q: 0.8, dec: 0.45, g: 1.3 },
        tomL: { f: 68, dec: 0.95, noise: 0.35, g: 0.95 },
        tomH: { f: 100, dec: 0.75, noise: 0.3 },
        rim: { f1: 900, f2: 300, dec: 0.08, g: 0.7 },
        perc: { type: 'anvil', f: 880, dec: 1, g: 0.35 },
        b808: { dec: 2, drive: 2 }
      }
    }
  };
  Object.assign(BF.KITS, {
    phonk: {
      nom: 'Phonk', bpm: 130, swing: 0, synth: 'cowbell', bass: '808sat', gammes: ['phrygien', 'mineur', 'harmonique'],
      fx: { rev: 0.22, del: 0.18, pump: 0.15 }, revSize: 2, sends: SENDS, color: 9500, crackle: 0.02,
      noms: { perc: 'Cowbell' },
      voices: {
        kick: { f0: 210, f1: 50, pd: 0.05, dec: 0.3, click: 0.8, drive: 4 },
        snare: { body: 230, bodyG: 0.5, hp: 1500, ndec: 0.14, nG: 0.9 },
        clap: { f: 1400, dec: 0.16, g: 1.35 },
        ch: { dec: 0.03, g: 0.62 }, oh: { dec: 0.22 },
        perc: { type: 'cowbell', f: 600, dec: 0.3, g: 0.5 },
        b808: { dec: 1.2, drive: 6 }
      }
    },
    drill: {
      nom: 'Drill', bpm: 142, swing: 0, synth: 'piano', bass: 'drill808', gammes: ['harmonique', 'mineur', 'phrygien'],
      fx: { rev: 0.3, del: 0.22, pump: 0 }, revSize: 2.4, sends: SENDS,
      voices: {
        kick: { f0: 170, f1: 50, pd: 0.05, dec: 0.28, click: 0.6, drive: 2.4 },
        snare: { body: 240, bodyG: 0.35, hp: 2000, ndec: 0.15, nG: 0.95 },
        clap: { f: 1600, dec: 0.18, g: 1.25 },
        ch: { dec: 0.03, g: 0.62 }, oh: { dec: 0.25 },
        rim: { f1: 1900, f2: 520 },
        perc: { type: 'conga', f: 420, dec: 0.2, g: 0.55 },
        b808: { dec: 1.5, drive: 3 }
      }
    },
    afro: {
      nom: 'Amapiano', bpm: 113, swing: 14, synth: 'epiano', bass: 'logdrum', gammes: ['dorien', 'mineur', 'majeur'],
      fx: { rev: 0.3, del: 0.25, pump: 0.1 }, revSize: 2.6, sends: SENDS,
      noms: { tomL: 'Conga ↓', tomH: 'Conga ↑', perc: 'Shaker' },
      voices: {
        kick: { f0: 120, f1: 46, pd: 0.06, dec: 0.35, click: 0.2, drive: 1.4 },
        clap: { f: 1250, dec: 0.25, g: 1.2 },
        ch: { dec: 0.04, g: 0.6 }, oh: { dec: 0.25 },
        tomL: { f: 150, dec: 0.28, noise: 0.06, pd: 0.03 }, tomH: { f: 225, dec: 0.24, noise: 0.06, pd: 0.03 },
        rim: { f1: 1500, f2: 500 },
        perc: { type: 'shaker', g: 0.9 },
        b808: { dec: 0.8 }
      }
    },
    jersey: {
      nom: 'Jersey club', bpm: 140, swing: 0, synth: 'voix', bass: 'sub', gammes: ['mineur', 'dorien', 'majeur'],
      fx: { rev: 0.25, del: 0.2, pump: 0.3 }, revSize: 2, sends: SENDS,
      noms: { perc: 'Grince' },
      voices: {
        kick: { f0: 185, f1: 50, pd: 0.05, dec: 0.3, click: 0.6, drive: 2.2 },
        clap: { f: 1300, dec: 0.22, g: 1.3 },
        ch: { dec: 0.035, g: 0.62 },
        perc: { type: 'squeak', f: 1300, g: 0.35 }
      }
    },
    reggaeton: {
      nom: 'Reggaeton', bpm: 94, swing: 0, synth: 'pluck', bass: 'sub', gammes: ['mineur', 'harmonique', 'dorien'],
      fx: { rev: 0.25, del: 0.22, pump: 0.2 }, revSize: 2.2, sends: SENDS,
      noms: { perc: 'Timbal', snare: 'Dembow' },
      voices: {
        kick: { f0: 150, f1: 48, pd: 0.06, dec: 0.32, click: 0.4, drive: 2 },
        snare: { body: 205, bodyG: 0.55, hp: 1300, ndec: 0.16, nG: 0.8 },
        rim: { f1: 1600, f2: 450, dec: 0.05 },
        tomH: { f: 210, dec: 0.3 },
        perc: { type: 'timbale', f: 520, dec: 0.35, g: 0.5 }
      }
    }
  });
  // Metal : vraie batterie acoustique synthétisée. Les pistes Clap / Rim / Perc deviennent China / Ride / Crash.
  BF.KITS.metal = {
    nom: 'Metal', bpm: 160, swing: 0, synth: 'lead', bass: 'drone', gammes: ['mineur', 'phrygien', 'harmonique'],
    fx: { rev: 0.16, del: 0, pump: 0 }, revSize: 1.5,
    sends: [[0.03, 0], [0.22, 0], [0.12, 0], [0.04, 0], [0.06, 0], [0.22, 0], [0.22, 0], [0.08, 0], [0.12, 0], [0.02, 0], [0.3, 0.2], [0.03, 0]],
    noms: { kick: 'Grosse caisse', clap: 'China', rim: 'Ride', perc: 'Crash', tomL: 'Tom basse', tomH: 'Tom' },
    gm: [36, 38, 52, 42, 46, 45, 48, 51, 49], // notes GM : china 52, ride 51, crash 49
    voices: {
      // grosse caisse sèche et claquante : corps très court (double pédale lisible en doubles croches à 160 BPM) + clic de mailloche
      kick: { f0: 165, f1: 55, pd: 0.02, hold: 0.006, dec: 0.1, click: 1.3, clickF: 3800, drive: 2.4, tick: 0.55, g: 1 },
      snare: { body: 196, bodyG: 0.85, bdec: 0.13, hp: 650, lp: 12000, ndec: 0.26, nG: 1, g: 0.95, crack: 0.6 },
      clap: { son: 'china', dec: 1.1, g: 0.42 },
      ch: { dec: 0.045, g: 0.5 }, oh: { dec: 0.5, g: 0.45 },
      tomL: { f: 80, dec: 0.42, noise: 0.35, pd: 0.05, g: 1 },
      tomH: { f: 124, dec: 0.34, noise: 0.32, pd: 0.045, g: 0.95 },
      rim: { son: 'ride', dec: 1.1, g: 0.5 },
      perc: { son: 'cymbale', dec: 2.2, g: 0.5 },
      b808: { dec: 1, drive: 2.5 }
    }
  };
  BF.KIT_ORDER = ['trap', 'drill', 'phonk', 'house', 'jersey', 'afro', 'reggaeton', 'lofi', 'bit8', 'viking', 'metal'];

  // Sons du synthé mélodique et de la basse
  BF.SYNTHS = {
    pluck:  { nom: 'Pluck', kind: 'sub', o: [{ w: 'sawtooth', d: -6, g: 0.5 }, { w: 'square', d: 6, g: 0.3 }], fb: 350, fe: 4200, fa: 0.003, fd: 0.22, fs: 0, q: 5, a: 0.002, d: 0.35, s: 0, r: 0.12, gain: 0.3 },
    lead:   { nom: 'Lead', kind: 'sub', o: [{ w: 'sawtooth', d: -9, g: 0.45 }, { w: 'sawtooth', d: 9, g: 0.45 }, { w: 'sine', oct: -1, g: 0.4 }], fb: 1400, fe: 2200, fa: 0.01, fd: 0.3, fs: 0.3, q: 3, a: 0.01, d: 0.2, s: 0.75, r: 0.15, vib: [5.5, 12, 0.25], gain: 0.2 },
    pad:    { nom: 'Nappe', kind: 'sub', oct: -1, o: [{ w: 'sawtooth', d: -14, g: 0.35 }, { w: 'sawtooth', d: 0, g: 0.35 }, { w: 'sawtooth', d: 14, g: 0.35 }, { w: 'triangle', oct: 1, g: 0.2 }], fb: 700, fe: 1300, fa: 0.5, fd: 0.8, fs: 0.5, q: 1, a: 0.3, d: 0.5, s: 0.8, r: 0.9, gain: 0.21 },
    cloche: { nom: 'Cloche', kind: 'fm', ratio: 3.5, i0: 3.5, i1: 0.25, id: 0.9, a: 0.002, d: 1.4, s: 0, r: 0.6, gain: 0.26 },
    epiano: { nom: 'Piano électrique', kind: 'fm', ratio: 1, i0: 2, i1: 0.35, id: 0.8, ratio2: 14, i2: 0.5, i2d: 0.04, a: 0.003, d: 1.8, s: 0.18, r: 0.25, gain: 0.22 },
    chip:   { nom: 'Chiptune', kind: 'sub', o: [{ w: 'pulse', g: 0.5 }], fb: 12000, fe: 0, q: 0.5, a: 0.001, d: 0.1, s: 0.7, r: 0.03, vib: [6, 15, 0.3], gain: 0.46 },
    cor:    { nom: 'Cor viking', kind: 'sub', oct: -1, o: [{ w: 'sawtooth', d: -7, g: 0.4 }, { w: 'sawtooth', d: 0, g: 0.4 }, { w: 'sawtooth', d: 7, g: 0.4 }], fb: 350, fe: 1700, fa: 0.09, fd: 0.35, fs: 0.55, q: 2.2, a: 0.07, d: 0.3, s: 0.85, r: 0.35, vib: [5, 9, 0.35], gain: 0.24 },
    piano:  { nom: 'Piano', kind: 'fm', ratio: 1, i0: 1.7, i1: 0.12, id: 0.5, ratio2: 4, i2: 0.35, i2d: 0.08, a: 0.002, d: 1.5, s: 0.06, r: 0.3, gain: 0.26 },
    cowbell: { nom: 'Cowbell (phonk)', kind: 'sub', ft: 'bandpass', fbRel: 2.3, fe: 0, q: 1.4, o: [{ w: 'square', g: 0.5 }, { w: 'square', r: 1.48, g: 0.5 }], a: 0.001, d: 0.35, s: 0, r: 0.1, gain: 0.5 },
    voix:   { nom: 'Voix (chop)', kind: 'vox', o: [{ w: 'sawtooth', d: -6, g: 0.5 }, { w: 'sawtooth', d: 6, g: 0.5 }], a: 0.006, d: 0.25, s: 0.55, r: 0.08, vib: [5.5, 18, 0.12], gain: 0.5 },
    stab:   { nom: 'Stab house', kind: 'sub', o: [{ w: 'sawtooth', d: -12, g: 0.4 }, { w: 'sawtooth', d: 12, g: 0.4 }, { w: 'square', oct: -1, g: 0.25 }], fb: 300, fe: 5200, fa: 0.002, fd: 0.14, fs: 0.05, q: 7, a: 0.002, d: 0.25, s: 0.15, r: 0.1, gain: 0.24 }
  };
  BF.SYNTH_ORDER = ['pluck', 'lead', 'pad', 'cloche', 'epiano', 'piano', 'cowbell', 'voix', 'chip', 'cor', 'stab'];

  BF.BASSES = {
    '808':    { nom: '808 glissée', kind: 'sub', o: [{ w: 'sine', g: 1 }], fb: 8000, fe: 0, q: 0.5, a: 0.003, d: 1.4, s: 0.35, r: 0.12, pe: [2.4, 0.045], drive: 3, glide: 0.07, gain: 0.5 },
    drill808: { nom: '808 drill', kind: 'sub', o: [{ w: 'sine', g: 1 }, { w: 'triangle', g: 0.15 }], fb: 6000, fe: 0, q: 0.5, a: 0.003, d: 1.8, s: 0.55, r: 0.15, pe: [2, 0.04], drive: 3.5, glide: 0.11, gain: 0.48 },
    '808sat': { nom: '808 saturée', kind: 'sub', o: [{ w: 'sine', g: 1 }], fb: 5000, fe: 0, q: 0.5, a: 0.002, d: 1.2, s: 0.4, r: 0.1, pe: [2.6, 0.04], drive: 9, glide: 0.05, gain: 0.36 },
    logdrum:  { nom: 'Log drum', kind: 'sub', o: [{ w: 'sine', g: 0.9 }, { w: 'square', g: 0.12 }], fb: 700, fe: 1500, fa: 0.002, fd: 0.08, fs: 0, q: 4, pe: [1.7, 0.06], a: 0.002, d: 0.38, s: 0, r: 0.1, drive: 2, glide: 0.05, gain: 0.55 },
    sub:      { nom: 'Sub', kind: 'sub', o: [{ w: 'sine', g: 0.8 }, { w: 'triangle', g: 0.25 }], fb: 900, fe: 300, fa: 0.005, fd: 0.1, fs: 0.2, q: 0.7, a: 0.004, d: 0.3, s: 0.85, r: 0.07, drive: 1.6, gain: 0.48 },
    acide:    { nom: 'Acide', kind: 'sub', o: [{ w: 'sawtooth', g: 0.7 }], fb: 180, fe: 2400, fa: 0.003, fd: 0.16, fs: 0.05, q: 11, a: 0.003, d: 0.2, s: 0.8, r: 0.05, drive: 2, gain: 0.3 },
    rond:     { nom: 'Ronde', kind: 'sub', o: [{ w: 'sine', g: 0.8 }, { w: 'triangle', g: 0.3 }], fb: 800, fe: 400, fa: 0.005, fd: 0.2, fs: 0.3, q: 0.8, a: 0.01, d: 0.4, s: 0.7, r: 0.12, gain: 0.5 },
    triangle: { nom: 'Triangle 8-bit', kind: 'sub', o: [{ w: 'triangle', g: 1 }], fb: 15000, fe: 0, q: 0.5, a: 0.002, d: 0.1, s: 0.9, r: 0.03, gain: 0.45 },
    drone:    { nom: 'Bourdon', kind: 'sub', o: [{ w: 'sawtooth', d: -14, g: 0.5 }, { w: 'sawtooth', d: 14, g: 0.5 }, { w: 'sine', oct: -1, g: 0.45 }], fb: 380, fe: 500, fa: 0.2, fd: 0.6, fs: 0.4, q: 1.5, a: 0.08, d: 0.5, s: 0.9, r: 0.4, gain: 0.28 }
  };
  BF.BASS_ORDER = ['808', 'drill808', '808sat', 'sub', 'acide', 'rond', 'logdrum', 'triangle', 'drone'];

  /* ---------- Démos ----------
     d : chaînes de 16 pas par piste ('.' rien, 'o' fantôme, 'x' normal, 'X' accent)
     m / b : [pas, degré, longueur, ('tri'|'7')] */
  BF.DEMOS = [
    {
      nom: 'Nuit Trap', desc: 'Cloches sombres et 808 qui cogne', kit: 'trap', bpm: 140, key: 1, scale: 'mineur', swing: 0,
      fx: { rev: 0.28, del: 0.32, pump: 0 }, chain: [0, 1, 2, 1, 2, 3, 1, 2],
      pats: [
        { d: { ch: 'x.x.x.x.x.x.x.x.', clap: '........x.......', perc: '..............o.' },
          m: [[0, 11, 1], [2, 9, 1], [4, 7, 1], [6, 9, 1], [8, 12, 1], [10, 9, 1], [12, 7, 1], [14, 5, 1]] },
        { d: { kick: 'X.....x...X..x..', snare: '........X.......', clap: '........x.......', ch: 'x.x.x.xxx.x.xxx.', oh: '..............x.' },
          m: [[0, 11, 1], [2, 9, 1], [4, 7, 1], [6, 9, 1], [8, 12, 1], [10, 9, 1], [12, 7, 1], [14, 5, 1]],
          b: [[0, 0, 6], [6, 0, 4], [10, 5, 3], [13, 5, 3]] },
        { d: { kick: 'X.....x...X..x..', snare: '........X.......', clap: '........x.......', ch: 'x.xxx.x.x.xxxoxx', oh: '......x.........', perc: '...........o....' },
          m: [[0, 10, 1], [2, 12, 1], [4, 10, 1], [6, 7, 1], [8, 13, 1], [10, 10, 1], [12, 8, 1], [14, 6, 1]],
          b: [[0, 3, 6], [6, 3, 4], [10, 6, 3], [13, 6, 3]] },
        { d: { ch: 'x...x...x...x...', clap: '............x...', snare: '............xxXX' },
          m: [[0, 11, 1], [2, 9, 1], [4, 7, 1], [6, 9, 1], [8, 12, 1], [10, 9, 1], [12, 7, 1], [14, 5, 1]],
          b: [[0, 0, 8], [8, 5, 8]] }
      ]
    },
    {
      nom: 'Club Néon', desc: 'House qui pompe, stabs et basse acide', kit: 'house', bpm: 124, key: 9, scale: 'mineur', swing: 8,
      fx: { rev: 0.3, del: 0.25, pump: 0.5 }, chain: [0, 1, 2, 1, 3, 1, 2, 1],
      pats: [
        { d: { kick: 'X...x...X...x...', ch: 'xo.oxo.oxo.oxo.o', oh: '..x...x...x...x.' },
          b: [[2, 0, 1], [3, 7, 1], [6, 0, 1], [7, 0, 1], [10, 5, 1], [11, 5, 1], [14, 5, 1], [15, 9, 1]] },
        { d: { kick: 'X...x...X...x...', clap: '....x.......x...', ch: 'xo.oxo.oxo.oxo.o', oh: '..x...x...x...x.', perc: '......x.....x.x.' },
          m: [[3, 7, 2, 'tri'], [6, 7, 1, 'tri'], [11, 5, 2, 'tri'], [14, 5, 1, 'tri']],
          b: [[2, 0, 1], [3, 7, 1], [6, 0, 1], [7, 0, 1], [10, 5, 1], [11, 5, 1], [14, 5, 1], [15, 9, 1]] },
        { d: { kick: 'X...x...X...x...', clap: '....x.......x...', ch: 'xo.oxo.oxo.oxo.o', oh: '..x...x...x...x.', rim: '.......x.......x', perc: '......x.....x...' },
          m: [[3, 10, 2, 'tri'], [6, 10, 1, 'tri'], [11, 6, 2, 'tri'], [14, 6, 1, 'tri']],
          b: [[2, 3, 1], [3, 10, 1], [6, 3, 1], [7, 3, 1], [10, 6, 1], [11, 6, 1], [14, 6, 1], [15, 10, 1]] },
        { d: { clap: '....x.......x...', ch: 'x.x.x.x.x.x.x.x.', snare: '....o...x.x.xxXX' },
          m: [[3, 7, 2, 'tri'], [6, 7, 1, 'tri'], [11, 5, 2, 'tri'], [14, 5, 1, 'tri']] }
      ]
    },
    {
      nom: 'Pluie Lo-fi', desc: 'Accords jazzy, swing et vinyle', kit: 'lofi', bpm: 82, key: 5, scale: 'majeur', swing: 32,
      fx: { rev: 0.35, del: 0.18, pump: 0 }, chain: [0, 1, 2, 1, 2, 3, 1, 2],
      pats: [
        { d: { kick: 'X......x..x.....', snare: '....x.......x...', ch: 'x.o.x.o.x.o.x.o.', perc: '..o...o...o...o.' },
          m: [[0, 1, 7, '7'], [8, 4, 7, '7']],
          b: [[0, 1, 3], [7, 1, 1], [8, 4, 3], [10, 4, 1], [14, 4, 2]] },
        { d: { kick: 'X......x..x.....', snare: '....x.......x..o', ch: 'x.o.x.o.x.o.x.o.', rim: '..........o.....', perc: '..o...o...o...o.' },
          m: [[0, 1, 3, '7'], [3, 1, 4, '7'], [8, 4, 3, '7'], [11, 4, 3, '7'], [14, 11, 1], [15, 12, 1]],
          b: [[0, 1, 3], [7, 1, 1], [8, 4, 3], [10, 4, 1], [14, 4, 2]] },
        { d: { kick: 'X......x..x...x.', snare: '....x.......x...', ch: 'x.o.x.o.x.o.x.oo', perc: '..o...o...o...o.' },
          m: [[0, 0, 7, '7'], [2, 13, 1], [3, 11, 1], [5, 9, 2], [8, 5, 7, '7'], [10, 14, 1], [11, 12, 2], [13, 13, 1]],
          b: [[0, 0, 3], [7, 0, 1], [8, 5, 3], [11, 5, 1], [14, 4, 2]] },
        { d: { ch: 'x...x...x...x...', rim: '....x.......x...', perc: '..o...o...o...o.' },
          m: [[0, 1, 7, '7'], [8, 4, 8, '7']] }
      ]
    },
    {
      nom: 'Boss 8-bit', desc: 'Arpèges rétro façon jeu vidéo', kit: 'bit8', bpm: 150, key: 4, scale: 'mineur', swing: 0,
      fx: { rev: 0.12, del: 0.22, pump: 0 }, chain: [0, 1, 2, 1, 2, 3, 1, 2],
      pats: [
        { d: { kick: 'X.......x.......', snare: '....x.......x...', ch: 'x.x.x.x.x.x.x.x.' },
          m: [[0, 7, 1], [1, 9, 1], [2, 11, 1], [3, 9, 1], [4, 7, 1], [5, 9, 1], [6, 11, 1], [7, 14, 1],
              [8, 12, 1], [9, 9, 1], [10, 7, 1], [11, 9, 1], [12, 12, 1], [13, 9, 1], [14, 7, 1], [15, 5, 1]],
          b: [[0, 0, 1], [2, 7, 1], [4, 0, 1], [6, 7, 1], [8, 5, 1], [10, 9, 1], [12, 5, 1], [14, 9, 1]] },
        { d: { kick: 'X.....x.x.......', snare: '....x.......x..x', ch: 'x.xxx.xxx.xxx.xx', perc: '..........o.....' },
          m: [[0, 7, 2], [2, 8, 1], [3, 9, 3], [6, 11, 2], [8, 12, 3], [11, 11, 1], [12, 9, 2], [14, 7, 2]],
          b: [[0, 0, 1], [2, 7, 1], [4, 0, 1], [6, 7, 1], [8, 5, 1], [10, 9, 1], [12, 5, 1], [14, 9, 1]] },
        { d: { kick: 'X.....x.x.......', snare: '....x.......x...', ch: 'x.xxx.xxx.xxx.xx', perc: '..o.......o.....' },
          m: [[0, 10, 1], [1, 12, 1], [2, 14, 1], [3, 12, 1], [4, 10, 1], [5, 7, 1], [6, 10, 1], [7, 12, 1],
              [8, 13, 1], [9, 10, 1], [10, 8, 1], [11, 10, 1], [12, 13, 1], [13, 10, 1], [14, 8, 1], [15, 6, 1]],
          b: [[0, 3, 1], [2, 7, 1], [4, 3, 1], [6, 7, 1], [8, 6, 1], [10, 10, 1], [12, 6, 1], [14, 10, 1]] },
        { d: { kick: 'X.......X.......', snare: '....x.......xxxX', tomH: '........x.x.....', tomL: '.........x.x....', ch: 'x.x.x.x.x.x.....' },
          m: [[0, 7, 4], [4, 9, 4], [8, 11, 4], [12, 14, 4]],
          b: [[0, 0, 1], [2, 7, 1], [4, 0, 1], [6, 7, 1], [8, 5, 1], [10, 9, 1], [12, 6, 2], [14, 8, 2]] }
      ]
    },
    {
      nom: 'Raid Viking', desc: 'Tambours de guerre et cors épiques', kit: 'viking', bpm: 90, key: 2, scale: 'mineur', swing: 0,
      fx: { rev: 0.45, del: 0.15, pump: 0 }, chain: [0, 0, 1, 2, 1, 2, 3, 1],
      pats: [
        { d: { kick: 'X.......X.....x.', tomL: '....x.......x...', perc: 'x...............' },
          m: [[0, 7, 6], [6, 9, 2], [8, 12, 4], [12, 9, 4]],
          b: [[0, 0, 8], [8, 5, 8]] },
        { d: { kick: 'X..x..x.X..x..x.', snare: '....X.......X...', clap: '....x.......x...', tomH: '.............xxx', perc: 'x...............', ch: '..x...x...x...x.' },
          m: [[0, 7, 8], [0, 11, 8], [8, 5, 8], [8, 9, 8]],
          b: [[0, 0, 8], [8, 5, 8]] },
        { d: { kick: 'X..x..x.X..x..x.', snare: '....X.......X...', clap: '....x.......x...', tomL: '..x.......x.....', perc: 'x.......x.......', ch: '..x...x...x...x.' },
          m: [[0, 10, 6], [6, 12, 2], [8, 13, 4], [12, 11, 4]],
          b: [[0, 3, 8], [8, 6, 8]] },
        { d: { tomL: 'o.o.x.x.xxxxXXXX', tomH: '........x.x.xxXX', kick: 'X...............', perc: 'X...............' },
          m: [[0, 7, 16]],
          b: [[0, 0, 16]] }
      ]
    },
    {
      nom: 'Drift Phonk', desc: 'Cowbell qui tourne et 808 saturée', kit: 'phonk', bpm: 130, key: 1, scale: 'phrygien', swing: 0,
      fx: { rev: 0.22, del: 0.18, pump: 0.15 }, chain: [0, 1, 1, 2, 1, 2, 3, 1],
      pats: [
        { d: { ch: 'x.x.x.x.x.x.x.x.', clap: '....X.......X...' },
          m: [[0, 7, 1], [2, 7, 1], [3, 8, 1], [4, 7, 1], [6, 5, 1], [7, 4, 1], [8, 7, 1], [10, 7, 1], [11, 8, 1], [12, 9, 1], [14, 8, 1], [15, 7, 1]] },
        { d: { kick: 'X......xX.....x.', clap: '....X.......X...', snare: '....x.......x...', ch: 'x.x.x.xxx.x.x.xx', oh: '..............x.' },
          r: { ch: '.......2.......3' },
          m: [[0, 7, 1], [2, 7, 1], [3, 8, 1], [4, 7, 1], [6, 5, 1], [7, 4, 1], [8, 7, 1], [10, 7, 1], [11, 8, 1], [12, 9, 1], [14, 8, 1], [15, 7, 1]],
          b: [[0, 0, 6], [7, 0, 1], [8, 0, 6], [14, 1, 2]] },
        { d: { kick: 'X......xX.....x.', clap: '....X.......X...', snare: '....x.......x..o', ch: 'x.x.x.xxx.x.x.xx', oh: '..............x.' },
          r: { ch: '...........2...3' },
          m: [[0, 9, 1], [2, 9, 1], [3, 10, 1], [4, 9, 1], [6, 7, 1], [7, 8, 1], [8, 9, 1], [10, 9, 1], [11, 10, 1], [12, 11, 1], [14, 10, 1], [15, 9, 1]],
          b: [[0, 2, 6], [7, 2, 1], [8, 1, 6], [14, 0, 2]] },
        { d: { ch: 'x.x.x.x.x.x.x.x.', clap: '............X...' },
          r: { ch: '..2...3...2...4.' },
          m: [[0, 7, 1], [2, 7, 1], [3, 8, 1], [4, 7, 1], [6, 5, 1], [7, 4, 1]],
          b: [[0, 0, 8]] }
      ]
    },
    {
      nom: 'Drill de minuit', desc: 'Hi-hats en rafales et 808 qui glissent', kit: 'drill', bpm: 142, key: 2, scale: 'harmonique', swing: 0,
      fx: { rev: 0.3, del: 0.22, pump: 0 }, chain: [0, 1, 2, 1, 2, 3, 1, 2],
      pats: [
        { d: { ch: 'x..x..x.x..x.xx.', rim: '........x.......' }, r: { ch: '.............3..' },
          m: [[0, 11, 1], [1, 9, 1], [2, 7, 1], [4, 11, 1], [5, 9, 1], [6, 7, 1], [8, 12, 1], [9, 9, 1], [10, 7, 1], [12, 13, 1], [13, 11, 1], [14, 9, 1]] },
        { d: { kick: 'X.........x.....', snare: '........X.......', clap: '........x.......', ch: 'x..x..x.x..x.xx.', perc: '...o.......o....' }, r: { ch: '.............3..' },
          m: [[0, 11, 1], [1, 9, 1], [2, 7, 1], [4, 11, 1], [5, 9, 1], [6, 7, 1], [8, 12, 1], [9, 9, 1], [10, 7, 1], [12, 13, 1], [13, 11, 1], [14, 9, 1]],
          b: [[0, 0, 3], [3, 0, 2], [5, 7, 2], [8, 5, 3], [11, 4, 2], [13, 3, 3]] },
        { d: { kick: 'X.....x...x.....', snare: '........X....x..', clap: '........x.......', ch: 'x..x..x.x..x.xx.', oh: '......x.........', perc: '...o.......o..o.' }, r: { ch: '...2.........4..' },
          m: [[0, 12, 1], [1, 9, 1], [2, 7, 1], [4, 12, 1], [5, 9, 1], [6, 7, 1], [8, 13, 1], [9, 11, 1], [10, 8, 1], [12, 14, 1], [13, 11, 1], [14, 8, 1]],
          b: [[0, 5, 3], [3, 5, 2], [5, 11, 2], [8, 4, 3], [11, 6, 2], [13, 7, 3]] },
        { d: { ch: 'x..x..x.x..x.xxx', snare: '........X.......' }, r: { ch: '.............234' },
          m: [[0, 11, 1], [1, 9, 1], [2, 7, 1], [4, 11, 1], [5, 9, 1], [6, 7, 1]],
          b: [[0, 0, 6], [6, 7, 2], [8, 5, 8]] }
      ]
    },
    {
      nom: 'Soleil Amapiano', desc: 'Log drum, shakers et accords doux', kit: 'afro', bpm: 113, key: 9, scale: 'dorien', swing: 14,
      fx: { rev: 0.3, del: 0.25, pump: 0.1 }, chain: [0, 1, 2, 1, 2, 3, 1, 2],
      pats: [
        { d: { kick: 'x...x...x...x...', perc: 'xoxoxoxoxoxoxoxo', rim: '..x..x....x..x..' },
          m: [[0, 0, 8, '7'], [8, 3, 8, '7']] },
        { d: { kick: 'x...x...x...x...', perc: 'xoxoxoxoxoxoxoxo', clap: '....x.......x...', rim: '..x..x....x..x..', tomH: '...x.....x...x..', tomL: '.......x.......x' },
          m: [[0, 0, 8, '7'], [8, 3, 8, '7']],
          b: [[2, 0, 2], [5, 0, 1], [7, 4, 1], [10, 3, 2], [13, 3, 1], [14, 7, 2]] },
        { d: { kick: 'x...x...x...x...', perc: 'xoxoxoxoxoxoxoxo', clap: '....x.......x...', rim: '..x..x....x..x.x', tomH: '...x.....x...x..', tomL: '.......x...x...x', oh: '..x...x...x...x.' },
          m: [[0, 5, 8, '7'], [8, 4, 8, '7']],
          b: [[2, 5, 2], [5, 5, 1], [7, 9, 1], [10, 4, 2], [13, 4, 1], [14, 8, 2]] },
        { d: { perc: 'xoxoxoxoxoxoxoxo', rim: '..x..x....x..x..', clap: '............x...' },
          m: [[0, 0, 8, '7'], [8, 3, 8, '7']],
          b: [[2, 0, 2], [10, 3, 2]] }
      ]
    },
    {
      nom: 'Jersey Bounce', desc: 'Kicks qui rebondissent et voix découpées', kit: 'jersey', bpm: 140, key: 0, scale: 'mineur', swing: 0,
      fx: { rev: 0.25, del: 0.2, pump: 0.3 }, chain: [0, 1, 2, 1, 2, 3, 1, 2],
      pats: [
        { d: { clap: '....x.......x...', ch: 'x.x.x.x.x.x.x.x.' },
          m: [[0, 7, 1], [2, 7, 1], [3, 9, 1], [6, 7, 1], [8, 12, 1], [10, 9, 1], [11, 7, 1], [14, 5, 1]] },
        { d: { kick: 'X..x..x...x.x...', clap: '....x.......x...', ch: 'x.x.x.x.x.x.x.x.', perc: '..x.......x.....' },
          m: [[0, 7, 1], [2, 7, 1], [3, 9, 1], [6, 7, 1], [8, 12, 1], [10, 9, 1], [11, 7, 1], [14, 5, 1]],
          b: [[0, 0, 3], [3, 0, 3], [6, 0, 2], [10, 5, 2], [12, 5, 3]] },
        { d: { kick: 'X..x..x...x.x.x.', clap: '....x.......x...', ch: 'x.x.x.x.x.xxx.x.', perc: '..x.......x...x.', oh: '......x.........' },
          m: [[0, 10, 1], [2, 10, 1], [3, 12, 1], [6, 10, 1], [8, 13, 1], [10, 10, 1], [11, 8, 1], [14, 6, 1]],
          b: [[0, 3, 3], [3, 3, 3], [6, 3, 2], [10, 6, 2], [12, 6, 3]] },
        { d: { kick: 'X..x..x.........', clap: '....x...x.x.xxxx', ch: 'x.x.x.x.........' },
          m: [[0, 7, 1], [2, 7, 1], [3, 9, 1], [6, 7, 1]],
          b: [[0, 0, 3], [3, 0, 3], [6, 0, 2]] }
      ]
    },
    {
      nom: 'Fuego Dembow', desc: 'Le rythme dembow qui fait danser', kit: 'reggaeton', bpm: 94, key: 9, scale: 'mineur', swing: 0,
      fx: { rev: 0.25, del: 0.22, pump: 0.2 }, chain: [0, 1, 2, 1, 2, 3, 1, 2],
      pats: [
        { d: { kick: 'X...x...X...x...', snare: '...x..x....x..x.' },
          m: [[0, 11, 1], [2, 9, 1], [3, 11, 1], [6, 7, 1], [8, 12, 1], [10, 9, 1], [11, 12, 1], [14, 7, 2]] },
        { d: { kick: 'X...x...X...x...', snare: '...x..x....x..x.', ch: 'x.x.x.x.x.x.x.x.', rim: '..........o.....' },
          m: [[0, 11, 1], [2, 9, 1], [3, 11, 1], [6, 7, 1], [8, 12, 1], [10, 9, 1], [11, 12, 1], [14, 7, 2]],
          b: [[0, 0, 3], [3, 0, 1], [4, 0, 2], [8, 5, 3], [11, 5, 1], [12, 5, 2]] },
        { d: { kick: 'X...x...X...x...', snare: '...x..x....x..x.', ch: 'x.x.x.x.x.x.x.xx', perc: '.............x.x' },
          m: [[0, 13, 1], [2, 10, 1], [3, 13, 1], [6, 8, 1], [8, 11, 1], [10, 8, 1], [11, 11, 1], [14, 6, 2]],
          b: [[0, 6, 3], [3, 6, 1], [4, 6, 2], [8, 4, 3], [11, 4, 1], [12, 4, 2]] },
        { d: { snare: '...x..x....x..x.', perc: '........x.x.xxxX', tomH: '............x.x.' },
          m: [[0, 11, 1], [2, 9, 1], [3, 11, 1], [6, 7, 1]],
          b: [[0, 0, 8]] }
      ]
    },
    /* Brise-Tempête : le morceau démo commun aux applis du site (voir projets/commun/PONT.md).
       Mi mineur, 160 BPM, 44 mesures. Motifs de 32 pas = 2 mesures ; la chaîne fait 22 motifs = 44 mesures.
       A intro/fin · B montée · C riff A · D refrain · E-F breakdown · G solo · H fin du refrain final */
    {
      id: 'brise-tempete', nom: 'Brise-Tempête (metal)', desc: 'Double pédale, china et crash : la batterie du morceau commun', kit: 'metal', bpm: 160, key: 4, scale: 'mineur', swing: 0,
      fx: { rev: 0.16, del: 0, pump: 0 }, steps: 32,
      mix: { kick: { v: 0.9 }, snare: { v: 0.85 }, clap: { v: 0.6, pan: 0.35 }, ch: { pan: -0.3 }, oh: { pan: -0.3 }, tomL: { v: 0.85, pan: 0.3 }, tomH: { v: 0.85, pan: -0.2 }, rim: { v: 0.6, pan: 0.3 }, perc: { v: 0.62, pan: -0.3 } },
      //       m.1-2 3-4  5-12 (riff A)  13-20 (refrain) 21-24  25-32 (solo)  33-38    39-40 41-42 43-44
      chain: [0, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 5, 6, 6, 6, 6, 3, 3, 3, 7, 2, 0],
      pats: [
        { d: { kick: 'X...............................', perc: 'X...............................' } }, // Intro / fin : crash + grosse caisse au 1, puis ça résonne
        { d: { kick: 'X...x...x...x...X...x...x...x...', tomH: 'x.x.x.x.........................', tomL: '........x.x.xxXX................', snare: '................ooooxxxxxxxxXXXX' } }, // Montée : toms (m.3) puis caisse claire en doubles croches (m.4)
        { d: { kick: 'XxxxXxxxXxxxXxxxXxxxXxxxXxxxXxxx', snare: '....X.......X.......X.......X...', clap: '....x...x...x...x...x...x...x...', perc: 'X...............................' } }, // Riff A : double pédale
        { d: { kick: 'X.....x.X.......X.....x.X.......', snare: '....X.......X.......X.......X...', rim: '..x.X.x.X.x.X.x...x.X.x.X.x.X.x.', perc: 'X...............X...............' } }, // Refrain
        { d: { kick: 'X.x....x.x..x...X.x....x.x..x...', snare: '........X...............X.......', clap: '....x...x...x...x...x...x...x...', perc: 'X...............................' } }, // Breakdown (demi-tempo)
        { d: { kick: 'X.x....x.x..x...X.x....x.x......', snare: '........X...............X.......', clap: 'x...x...x...x...x...x...x.......', tomH: '..........................xxXx..', tomL: '..............................XX' } }, // Breakdown, fin : break de toms
        { d: { kick: 'X.x.x.x.x.x.x.x.X.x.x.x.x.x.x.x.', snare: '....X.......X.......X.......X...', rim: '.oxoXoxoXoxoXoxoXoxoXoxoXoxoXoxo', perc: 'X...............................' } }, // Solo : ride en doubles croches
        { d: { kick: 'XxxxXxxxXxxxXxxxXxxxXxxxXxxxXxxx', snare: '....X.......X.......X.......X...', rim: '..x.X.x.X.x.X.x...x.X.x.X.x.X.x.', perc: 'X...............X...............' } }, // Refrain final, fin : double pédale
      ]
    }
  ];
})();
