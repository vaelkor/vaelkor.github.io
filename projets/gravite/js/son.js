/* Gravité — effets sonores synthétisés (Web Audio) */
'use strict';
(function () {
  const GV = window.GV;
  const Son = GV.Son = { ctx: null, maitre: null, muet: false, bruit: null, dernier: {} };
  try { Son.muet = localStorage.getItem('gravite.muet') === '1'; } catch (e) { }

  Son.init = function () {
    if (Son.ctx) { if (Son.ctx.state === 'suspended') Son.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { Son.ctx = new AC(); } catch (e) { return; }
    const c = Son.ctx;
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4;
    Son.maitre = c.createGain(); Son.maitre.gain.value = Son.muet ? 0 : 0.55;
    Son.maitre.connect(comp); comp.connect(c.destination);
    const n = c.sampleRate * 2, buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    Son.bruit = buf;
  };
  Son.basculer = function () {
    Son.muet = !Son.muet;
    try { localStorage.setItem('gravite.muet', Son.muet ? '1' : '0'); } catch (e) { }
    if (Son.maitre) Son.maitre.gain.setTargetAtTime(Son.muet ? 0 : 0.55, Son.ctx.currentTime, 0.05);
    return Son.muet;
  };
  function pret(nom, delai) {
    if (!Son.ctx || Son.muet) return false;
    const t = performance.now();
    if (Son.dernier[nom] && t - Son.dernier[nom] < delai) return false;
    Son.dernier[nom] = t; return true;
  }
  function env(g, t, a, d, v) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }
  function bruit(t, dur, type, f0, f1, v, q) {
    const c = Son.ctx, s = c.createBufferSource(); s.buffer = Son.bruit;
    const f = c.createBiquadFilter(); f.type = type; f.Q.value = q || 1;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = c.createGain(); env(g, t, Math.min(0.03, dur * 0.2), dur, v);
    s.connect(f); f.connect(g); g.connect(Son.maitre);
    s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.1);
  }
  function osc(t, dur, type, f0, f1, v, att) {
    const c = Son.ctx, o = c.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    const g = c.createGain(); env(g, t, att || 0.01, dur, v);
    o.connect(g); g.connect(Son.maitre); o.start(t); o.stop(t + dur + 0.1);
  }

  Son.lancer = function (force) {
    if (!pret('lancer', 60)) return;
    const t = Son.ctx.currentTime, f = Math.min(1, force);
    bruit(t, 0.32 + f * 0.2, 'bandpass', 300, 1600 + f * 2400, 0.22 + f * 0.15, 2.5);
    osc(t, 0.18, 'sine', 260, 520 + f * 300, 0.07);
  };
  Son.impact = function (fort) {
    if (!pret('impact', 70)) return;
    const t = Son.ctx.currentTime, f = Math.min(1, Math.max(0.08, fort));
    osc(t, 0.25 + f * 0.4, 'sine', 140 + f * 40, 38, 0.18 + f * 0.45);
    bruit(t, 0.15 + f * 0.35, 'lowpass', 1200 + f * 1500, 120, 0.12 + f * 0.35);
  };
  Son.avale = function () {
    if (!pret('avale', 110)) return;
    const t = Son.ctx.currentTime;
    osc(t, 0.6, 'sine', 380, 45, 0.25, 0.03);
    bruit(t, 0.5, 'bandpass', 900, 120, 0.15, 4);
  };
  Son.supernova = function () {
    if (!pret('supernova', 500)) return;
    const t = Son.ctx.currentTime;
    bruit(t, 0.15, 'highpass', 3000, 800, 0.5);
    bruit(t, 3.2, 'lowpass', 1800, 60, 0.9, 0.7);
    osc(t, 3, 'sine', 70, 22, 0.8, 0.02);
    osc(t + 0.05, 2.4, 'triangle', 880, 660, 0.06, 0.3);
    osc(t + 0.1, 2.4, 'triangle', 1320, 990, 0.04, 0.4);
  };
  Son.naissance = function () {
    if (!pret('naissance', 300)) return;
    const t = Son.ctx.currentTime;
    [523, 659, 784, 1046, 1318].forEach((f, i) => osc(t + i * 0.08, 1.3, 'triangle', f, f * 1.003, 0.09, 0.02));
    bruit(t, 1.2, 'highpass', 4000, 9000, 0.05);
  };
  Son.succes = function () {
    if (!pret('succes', 300)) return;
    const t = Son.ctx.currentTime;
    [659, 784, 988, 1318].forEach((f, i) => osc(t + i * 0.09, 0.5, 'square', f, f, 0.045, 0.01));
    [659, 784, 988, 1318].forEach((f, i) => osc(t + i * 0.09, 0.6, 'sine', f * 2, f * 2, 0.04, 0.01));
  };
  Son.clic = function () {
    if (!pret('clic', 40)) return;
    osc(Son.ctx.currentTime, 0.06, 'sine', 900, 600, 0.06);
  };
})();
