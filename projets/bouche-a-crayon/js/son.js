/* Bouche-à-Crayon — sons synthétisés (Web Audio, aucun fichier) + vibrations. */
(function (root) {
  'use strict';
  var BC = root.BC = root.BC || {};
  var S = BC.Son = {};
  var ctx = null, muet = false;
  try { muet = root.localStorage.getItem('bac-muet') === '1'; } catch (e) { /* */ }
  S.muet = function () { return muet; };
  S.basculer = function () { muet = !muet; try { root.localStorage.setItem('bac-muet', muet ? '1' : '0'); } catch (e) { /* */ } return muet; };
  function ac() {
    if (muet) return null;
    try {
      if (!ctx) { var A = root.AudioContext || root.webkitAudioContext; if (!A) return null; ctx = new A(); }
      if (ctx.state === 'suspended') ctx.resume();
    } catch (e) { return null; }
    return ctx;
  }
  function tone(f, d, type, vol, f2, delay) {
    var c = ac(); if (!c) return;
    var t = c.currentTime + (delay || 0);
    var o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.12, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + d + 0.02);
  }
  S.clic = function () { tone(660, 0.06, 'triangle', 0.08); };
  S.pop = function () { tone(420, 0.12, 'sine', 0.14, 900); };
  S.trait = function () { tone(1200 + Math.random() * 400, 0.03, 'sine', 0.025); };
  S.tic = function () { tone(1000, 0.05, 'square', 0.04); };
  S.envoi = function () { tone(523, 0.1, 'triangle', 0.12); tone(784, 0.16, 'triangle', 0.12, null, 0.08); };
  S.etape = function () { tone(392, 0.12, 'triangle', 0.1); tone(523, 0.12, 'triangle', 0.1, null, 0.1); tone(659, 0.2, 'triangle', 0.1, null, 0.2); };
  S.joueur = function () { tone(880, 0.08, 'sine', 0.08); tone(1320, 0.1, 'sine', 0.06, null, 0.06); };
  S.page = function () { tone(300, 0.18, 'sine', 0.1, 620); };
  S.reaction = function () { tone(700 + Math.random() * 500, 0.07, 'sine', 0.05); };
  S.oups = function () { tone(300, 0.25, 'sawtooth', 0.05, 140); };
  S.fanfare = function () { [523, 659, 784, 1047, 784, 1047].forEach(function (f, i) { tone(f, i === 5 ? 0.5 : 0.14, 'triangle', 0.11, null, i * 0.12); }); };
  S.vibre = function (p) { try { if (!muet && root.navigator.vibrate) root.navigator.vibrate(p); } catch (e) { /* */ } };
})(typeof window !== 'undefined' ? window : this);
