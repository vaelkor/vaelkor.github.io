/* Les Allumés — bruitages 100 % synthétisés (WebAudio), aucun fichier son. */
(function (root) {
  'use strict';
  var AL = root.AL = root.AL || {};
  var S = AL.Son = { actif: true };
  var ctx = null, maitre = null, bruit = null, derniers = {};
  try { S.actif = localStorage.getItem('allumes-son') !== '0'; } catch (e) { /* */ }

  S.init = function () {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    var AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return;
    try { ctx = new AC(); } catch (e) { return; }
    var comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 6;
    maitre = ctx.createGain(); maitre.gain.value = 0.55;
    maitre.connect(comp); comp.connect(ctx.destination);
    var n = ctx.sampleRate * 1.2; bruit = ctx.createBuffer(1, n, ctx.sampleRate);
    var d = bruit.getChannelData(0); for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  };
  S.basculer = function () { S.actif = !S.actif; try { localStorage.setItem('allumes-son', S.actif ? '1' : '0'); } catch (e) { /* */ } return S.actif; };

  function sortie(pan, vol) {
    var g = ctx.createGain(); g.gain.value = vol;
    if (ctx.createStereoPanner && pan) { var p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(p); p.connect(maitre); }
    else g.connect(maitre);
    return g;
  }
  function ton(o, t, f, f2, dur, type, vol) {
    var osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = type || 'sine'; osc.frequency.setValueAtTime(f, t);
    if (f2) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(o); osc.start(t); osc.stop(t + dur + 0.02);
  }
  function souffle(o, t, dur, type, f, f2, q, vol, att) {
    var src = ctx.createBufferSource(); src.buffer = bruit;
    var fi = ctx.createBiquadFilter(); fi.type = type; fi.frequency.setValueAtTime(f, t); if (f2) fi.frequency.exponentialRampToValueAtTime(f2, t + dur); fi.Q.value = q || 1;
    var g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + (att || 0.004)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(fi); fi.connect(g); g.connect(o);
    src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.02);
  }

  var SONS = {
    poing: function (o, t) { souffle(o, t, 0.09, 'lowpass', 1400, 200, 1, 0.9); ton(o, t, 170, 60, 0.12, 'sine', 0.8); },
    rate: function (o, t) { souffle(o, t, 0.12, 'bandpass', 600, 2400, 2, 0.25, 0.04); },
    tir1: function (o, t) { souffle(o, t, 0.13, 'lowpass', 5000, 400, 0.8, 0.9); ton(o, t, 900, 120, 0.08, 'square', 0.25); },
    tir2: function (o, t) { souffle(o, t, 0.07, 'lowpass', 4200, 500, 0.8, 0.6); ton(o, t, 600, 150, 0.05, 'square', 0.15); },
    tir3: function (o, t) { souffle(o, t, 0.35, 'lowpass', 3000, 120, 0.7, 1.2); ton(o, t, 140, 40, 0.25, 'sine', 0.9); },
    tir4: function (o, t) { souffle(o, t, 0.5, 'highpass', 3000, 800, 0.6, 0.9); ton(o, t, 2200, 300, 0.4, 'sawtooth', 0.18); ton(o, t, 90, 40, 0.3, 'sine', 0.8); },
    tir5: function (o, t) { souffle(o, t, 0.45, 'bandpass', 500, 1800, 1, 0.8, 0.03); ton(o, t, 200, 80, 0.3, 'triangle', 0.5); },
    tir6: function (o, t) { ton(o, t, 1800, 200, 0.4, 'sawtooth', 0.3); ton(o, t, 2400, 600, 0.3, 'square', 0.12); },
    charge: function (o, t) { ton(o, t, 200, 1600, 0.42, 'sawtooth', 0.12); },
    boum: function (o, t) { souffle(o, t, 1.1, 'lowpass', 1200, 60, 0.7, 1.4, 0.01); ton(o, t, 110, 30, 0.8, 'sine', 1.2); },
    saut: function (o, t) { ton(o, t, 300, 620, 0.12, 'square', 0.12); },
    saut2: function (o, t) { ton(o, t, 420, 900, 0.14, 'square', 0.12); souffle(o, t, 0.12, 'bandpass', 900, 2000, 2, 0.2); },
    mur: function (o, t) { ton(o, t, 260, 700, 0.12, 'triangle', 0.2); },
    atterrit: function (o, t) { souffle(o, t, 0.1, 'lowpass', 600, 100, 1, 0.5); },
    coup: function (o, t) { souffle(o, t, 0.14, 'lowpass', 2400, 300, 1, 1); ton(o, t, 240, 70, 0.15, 'square', 0.3); },
    mort: function (o, t) { souffle(o, t, 0.4, 'lowpass', 1800, 120, 1, 1.2); ton(o, t, 500, 50, 0.6, 'sawtooth', 0.35); },
    prend: function (o, t) { ton(o, t, 660, 0, 0.08, 'square', 0.15); ton(o, t + 0.07, 990, 0, 0.1, 'square', 0.15); },
    bonus: function (o, t) { [523, 659, 784, 1046].forEach(function (f, i) { ton(o, t + i * 0.06, f, 0, 0.12, 'triangle', 0.25); }); },
    ouvre: function (o, t) { souffle(o, t, 0.18, 'bandpass', 900, 300, 2, 0.8); ton(o, t, 330, 0, 0.06, 'square', 0.12); },
    caisse: function (o, t) { ton(o, t, 1200, 800, 0.25, 'sine', 0.06); },
    clic: function (o, t) { ton(o, t, 1500, 1400, 0.03, 'square', 0.2); },
    lance: function (o, t) { souffle(o, t, 0.2, 'bandpass', 400, 1600, 3, 0.4, 0.05); },
    swing1: function (o, t) { souffle(o, t, 0.18, 'highpass', 2000, 6000, 1, 0.5, 0.03); ton(o, t + 0.02, 3200, 2400, 0.25, 'sine', 0.08); },
    swing2: function (o, t) { souffle(o, t, 0.4, 'bandpass', 200, 700, 1, 0.5, 0.2); },
    onde: function (o, t) { ton(o, t, 90, 30, 0.4, 'sine', 1.2); souffle(o, t, 0.3, 'lowpass', 800, 60, 1, 1); },
    renvoi: function (o, t) { ton(o, t, 2600, 0, 0.3, 'triangle', 0.35); ton(o, t, 3900, 0, 0.2, 'sine', 0.15); },
    impact: function (o, t) { souffle(o, t, 0.05, 'highpass', 2500, 0, 1, 0.25); },
    bip: function (o, t) { ton(o, t, 660, 0, 0.16, 'square', 0.25); },
    go: function (o, t) { ton(o, t, 880, 0, 0.12, 'square', 0.3); ton(o, t + 0.1, 1320, 0, 0.3, 'square', 0.3); },
    vent: function (o, t) { souffle(o, t, 2.2, 'bandpass', 300, 900, 0.8, 0.5, 0.6); },
    annonce: function (o, t) { for (var i = 0; i < 3; i++) { ton(o, t + i * 0.32, 700, 500, 0.28, 'sawtooth', 0.25); } },
    cloche: function (o, t) { ton(o, t, 180, 120, 0.7, 'triangle', 0.8); ton(o, t, 470, 0, 0.6, 'sine', 0.3); },
    pics: function (o, t) { ton(o, t, 900, 200, 0.15, 'sawtooth', 0.25); souffle(o, t, 0.12, 'highpass', 3000, 0, 1, 0.3); },
    colle: function (o, t) { souffle(o, t, 0.12, 'lowpass', 700, 150, 4, 0.6); },
    tic: function (o, t) { ton(o, t, 1100, 700, 0.04, 'square', 0.1); },
    morsure: function (o, t) { souffle(o, t, 0.35, 'highpass', 4000, 2500, 3, 0.35, 0.05); },
    bris: function (o, t) { for (var i = 0; i < 5; i++) ton(o, t + i * 0.025, 2000 + Math.random() * 2500, 0, 0.12, 'triangle', 0.12); },
    bouclier: function (o, t) { ton(o, t, 500, 1000, 0.18, 'sine', 0.25); },
    bloc: function (o, t) { souffle(o, t, 0.3, 'lowpass', 900, 100, 1, 0.8); ton(o, t, 120, 50, 0.2, 'square', 0.25); },
    arme: function (o, t) { ton(o, t, 1500, 0, 0.05, 'square', 0.1); },
    bipmine: function (o, t) { ton(o, t, 1800, 0, 0.08, 'square', 0.3); ton(o, t + 0.1, 1800, 0, 0.08, 'square', 0.3); },
    pouf: function (o, t) { souffle(o, t, 0.2, 'bandpass', 1200, 300, 1, 0.25); },
    manche: function (o, t) { [392, 523, 659, 784].forEach(function (f, i) { ton(o, t + i * 0.1, f, 0, 0.22, 'square', 0.18); }); },
    victoire: function (o, t) { [523, 659, 784, 1046, 784, 1046, 1318].forEach(function (f, i) { ton(o, t + i * 0.12, f, 0, 0.3, 'square', 0.18); ton(o, t + i * 0.12, f / 2, 0, 0.3, 'triangle', 0.18); }); },
    ui: function (o, t) { ton(o, t, 700, 900, 0.06, 'triangle', 0.2); },
    joueur: function (o, t) { ton(o, t, 520, 0, 0.08, 'triangle', 0.2); ton(o, t + 0.08, 780, 0, 0.1, 'triangle', 0.2); },
    alerte: function (o, t) { ton(o, t, 1300, 1100, 0.1, 'sine', 0.08); },
    tir7: function (o, t) { souffle(o, t, 0.05, 'lowpass', 3800, 600, 0.8, 0.45); ton(o, t, 500, 200, 0.04, 'square', 0.1); },
    tir8: function (o, t) { ton(o, t, 2400, 900, 0.35, 'sine', 0.25); ton(o, t, 3200, 1500, 0.3, 'triangle', 0.12); souffle(o, t, 0.3, 'highpass', 5000, 0, 1, 0.2); },
    dash: function (o, t) { souffle(o, t, 0.18, 'bandpass', 800, 3000, 2, 0.45, 0.02); },
    parade: function (o, t) { ton(o, t, 1800, 0, 0.4, 'triangle', 0.4); ton(o, t, 2700, 0, 0.3, 'sine', 0.25); ton(o, t + 0.05, 3600, 0, 0.2, 'sine', 0.12); },
    bloque: function (o, t) { souffle(o, t, 0.08, 'bandpass', 1500, 600, 3, 0.5); ton(o, t, 400, 300, 0.08, 'square', 0.1); },
    combo: function (o, t) { [600, 800, 1100].forEach(function (f, i) { ton(o, t + i * 0.05, f, 0, 0.1, 'square', 0.18); }); souffle(o, t, 0.2, 'lowpass', 2000, 200, 1, 0.8); },
    saisie: function (o, t) { ton(o, t, 260, 420, 0.12, 'triangle', 0.3); },
    gel: function (o, t) { for (var i = 0; i < 6; i++) ton(o, t + i * 0.03, 2500 + Math.random() * 2000, 0, 0.15, 'sine', 0.1); },
    banane: function (o, t) { ton(o, t, 900, 150, 0.45, 'sine', 0.35); ton(o, t + 0.1, 600, 1200, 0.2, 'triangle', 0.15); },
    tp: function (o, t) { ton(o, t, 300, 2000, 0.25, 'sine', 0.25); ton(o, t + 0.05, 2000, 300, 0.25, 'triangle', 0.12); },
    lasso: function (o, t) { souffle(o, t, 0.1, 'highpass', 3000, 0, 1, 0.6); ton(o, t, 1400, 400, 0.08, 'sawtooth', 0.12); },
    trounoir: function (o, t) { ton(o, t, 120, 40, 1.4, 'sawtooth', 0.25); ton(o, t, 180, 60, 1.4, 'sine', 0.35); },
    scie: function (o, t) { ton(o, t, 160 + Math.random() * 40, 0, 0.09, 'sawtooth', 0.18); souffle(o, t, 0.09, 'bandpass', 1500, 0, 2, 0.15); },
    potion: function (o, t) { for (var i = 0; i < 5; i++) ton(o, t + i * 0.05, 300 + i * 120, 0, 0.08, 'sine', 0.18); },
    ballon: function (o, t) { ton(o, t, 180, 90, 0.12, 'sine', 0.6); souffle(o, t, 0.05, 'lowpass', 900, 0, 1, 0.3); },
    but: function (o, t) { souffle(o, t, 1.6, 'bandpass', 900, 1400, 0.6, 0.6, 0.2); [523, 659, 784, 1046].forEach(function (f, i) { ton(o, t + i * 0.1, f, 0, 0.3, 'square', 0.15); }); },
    emote: function (o, t) { ton(o, t, 880, 1320, 0.1, 'triangle', 0.18); },
    tonnerre: function (o, t) { souffle(o, t, 2.2, 'lowpass', 400, 50, 0.7, 0.9, 0.15); },
    foudre: function (o, t) { souffle(o, t, 0.25, 'highpass', 3000, 0, 1, 1.2); souffle(o, t, 2, 'lowpass', 600, 50, 0.7, 1.2, 0.02); },
    klaxon: function (o, t) { ton(o, t, 330, 0, 0.5, 'sawtooth', 0.25); ton(o, t, 415, 0, 0.5, 'sawtooth', 0.2); },
    pilon: function (o, t) { ton(o, t, 70, 35, 0.4, 'square', 0.6); souffle(o, t, 0.3, 'lowpass', 700, 80, 1, 1); },
    zone: function (o, t) { ton(o, t, 660, 0, 0.12, 'triangle', 0.2); ton(o, t + 0.12, 990, 0, 0.18, 'triangle', 0.2); },
    succes: function (o, t) { [784, 988, 1175, 1568].forEach(function (f, i) { ton(o, t + i * 0.08, f, 0, 0.25, 'triangle', 0.22); }); }
  };

  /* x : position dans l'arène (0..1280) pour la stéréo */
  S.jouer = function (nom, x, vol) {
    if (!S.actif || !ctx || !SONS[nom]) return;
    var now = ctx.currentTime;
    if (derniers[nom] && now - derniers[nom] < 0.03) return;
    derniers[nom] = now;
    try { SONS[nom](sortie(x === undefined ? 0 : (x / 1280 - 0.5) * 1.2, vol === undefined ? 1 : vol), now); } catch (e) { /* */ }
  };
})(typeof window !== 'undefined' ? window : this);
