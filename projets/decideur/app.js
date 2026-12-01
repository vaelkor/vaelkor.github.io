/* Le Décideur · par vaelkor
   Tout tourne en local : pas de serveur, pas de tracker. Chaque tirage utilise crypto.getRandomValues. */
(function () {
'use strict';

/* =========================================================
   Outils
   ========================================================= */
var $ = function (s, r) { return (r || document).querySelector(s); };
var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
var params = new URLSearchParams(location.search);
var DEMO = params.get('demo') === '1';
var RESULT = params.get('resultat') === '1';
var FREEZE = params.get('fige') === '1';
var TAU = Math.PI * 2;
if (FREEZE) document.documentElement.classList.add('fige'); /* captures d'écran : pas d'animations CSS */

var store = {
  get: function (k, d) { try { var v = localStorage.getItem('decideur.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set: function (k, v) { try { localStorage.setItem('decideur.' + k, JSON.stringify(v)); } catch (e) {} }
};

/* --- hasard équitable --- */
var cryptoObj = window.crypto || window.msCrypto;
function u32() { var a = new Uint32Array(1); cryptoObj.getRandomValues(a); return a[0]; }
/* entier uniforme dans [0, n) — rejet pour éviter le biais du modulo */
function randInt(n) {
  n = Math.floor(n);
  if (n <= 1) return 0;
  var lim = Math.floor(4294967296 / n) * n, x;
  do { x = u32(); } while (x >= lim);
  return x % n;
}
/* réel uniforme dans [0, 1) sur 53 bits */
function rand() { return (u32() * 2097152 + (u32() >>> 11)) / 9007199254740992; }
function shuffle(arr) { var a = arr.slice(); for (var i = a.length - 1; i > 0; i--) { var j = randInt(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function pick(arr) { return arr[randInt(arr.length)]; }
function uid() { return Date.now().toString(36) + randInt(1e9).toString(36); }

function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function lum(hex) { var n = parseInt(hex.slice(1), 16); return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; }
function shade(hex, amt) {
  var n = parseInt(hex.slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255, t = amt < 0 ? 0 : 255, p = Math.abs(amt);
  r = Math.round((t - r) * p + r); g = Math.round((t - g) * p + g); b = Math.round((t - b) * p + b);
  return 'rgb(' + r + ',' + g + ',' + b + ')';
}
function vib(p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} }
function toast(msg) {
  var t = $('#toast'); t.textContent = msg; t.classList.add('on');
  clearTimeout(toast.h); toast.h = setTimeout(function () { t.classList.remove('on'); }, 2400);
}
function restartClass(el, c) { el.classList.remove(c); void el.offsetWidth; el.classList.add(c); }
function typing() { var a = document.activeElement; return a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT'); }

var PALETTE = ['#a855f7', '#f472b6', '#22d3ee', '#facc15', '#4ade80', '#fb923c', '#818cf8', '#fb7185', '#2dd4bf', '#e879f9', '#60a5fa', '#a3e635'];

/* =========================================================
   Sons (Web Audio, tout est synthétisé)
   ========================================================= */
var Snd = (function () {
  var ctx = null, master = null, noiseBuf = null, muted = store.get('muet', false);
  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { ctx = new AC(); } catch (e) { return null; }
    master = ctx.createGain(); master.gain.value = 0.6;
    var comp = ctx.createDynamicsCompressor();
    master.connect(comp); comp.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    var d = noiseBuf.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; /* bruit blanc : pas un tirage */
    return ctx;
  }
  function ok() { return !muted && init() && ctx.state !== 'closed'; }
  function tone(o) {
    var now = ctx.currentTime + (o.t || 0), d = o.d || 0.2;
    var osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f || 440, now);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, now + d);
    if (o.det) osc.detune.value = o.det;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(o.v || 0.2, now + (o.a || 0.005));
    g.gain.exponentialRampToValueAtTime(0.0001, now + d);
    osc.connect(g); g.connect(master); osc.start(now); osc.stop(now + d + 0.05);
  }
  function noise(o) {
    var now = ctx.currentTime + (o.t || 0), d = o.d || 0.1;
    var s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    var fl = ctx.createBiquadFilter(); fl.type = o.type || 'bandpass';
    fl.frequency.setValueAtTime(o.f || 2000, now);
    if (o.f2) fl.frequency.exponentialRampToValueAtTime(o.f2, now + d);
    fl.Q.value = o.q || 1;
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(o.v || 0.3, now + (o.a || 0.003));
    g.gain.exponentialRampToValueAtTime(0.0001, now + d);
    s.connect(fl); fl.connect(g); g.connect(master);
    s.start(now, Math.random() * 0.5); s.stop(now + d + 0.05);
  }
  var api = {
    unlock: function () { if (!muted) init(); },
    isMuted: function () { return muted; },
    setMuted: function (m) { muted = m; store.set('muet', m); if (!m) init(); },
    tick: function () { if (!ok()) return; tone({ f: 1700, f2: 900, d: 0.035, type: 'square', v: 0.06 }); noise({ d: 0.03, v: 0.35, f: 4200, q: 3 }); },
    click: function () { if (!ok()) return; tone({ f: 880, f2: 1320, d: 0.06, type: 'triangle', v: 0.12 }); },
    pop: function (p) { if (!ok()) return; p = p || 1; tone({ f: 420 * p, f2: 980 * p, d: 0.12, v: 0.22 }); },
    unpop: function () { if (!ok()) return; tone({ f: 700, f2: 260, d: 0.12, v: 0.18 }); },
    whoosh: function (d) { if (!ok()) return; noise({ d: d || 0.7, v: 0.3, f: 300, f2: 3200, q: 0.7, a: 0.15 }); },
    win: function () {
      if (!ok()) return;
      [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) {
        tone({ f: f, t: i * 0.09, d: 0.55, type: 'triangle', v: 0.22 });
        tone({ f: f * 2, t: i * 0.09, d: 0.3, v: 0.05 });
      });
      tone({ f: 1046.5, t: 0.36, d: 1.3, type: 'sawtooth', v: 0.045, a: 0.02 });
      tone({ f: 1318.5, t: 0.36, d: 1.3, type: 'triangle', v: 0.1, a: 0.02 });
      for (var i = 0; i < 7; i++) tone({ f: 2200 + Math.random() * 2600, t: 0.42 + i * 0.07, d: 0.22, v: 0.05 });
    },
    small: function () { if (!ok()) return; tone({ f: 988, d: 0.25, type: 'triangle', v: 0.2 }); tone({ f: 1480, t: 0.08, d: 0.4, type: 'triangle', v: 0.18 }); },
    fail: function () { if (!ok()) return; [392, 370, 349, 330].forEach(function (f, i) { tone({ f: f, f2: i === 3 ? 220 : f * 0.98, t: i * 0.22, d: i === 3 ? 0.8 : 0.22, type: 'sawtooth', v: 0.09 }); }); },
    coinFlick: function () { if (!ok()) return; [2350, 3520, 5050].forEach(function (f, i) { tone({ f: f, d: 0.5 - i * 0.1, v: 0.09 - i * 0.02 }); }); noise({ d: 0.04, v: 0.3, f: 5000, q: 2 }); },
    coinSpin: function (dur) { if (!ok()) return; for (var t = 0.1, k = 0; t < dur; t += 0.075 + k * 0.004, k++) tone({ f: 3000 + (k % 2) * 400, t: t, d: 0.05, v: 0.025 }); },
    coinLand: function () {
      if (!ok()) return;
      noise({ d: 0.09, v: 0.5, f: 260, type: 'lowpass' });
      [1900, 2850, 4100].forEach(function (f, i) { tone({ f: f, d: 0.35 - i * 0.07, v: 0.07 }); tone({ f: f * 1.01, t: 0.11, d: 0.2, v: 0.04 }); });
    },
    dice: function (n) {
      if (!ok()) return;
      var k = 8 + n * 3;
      for (var i = 0; i < k; i++) {
        var t = (i / k) * 0.85 + Math.random() * 0.04;
        noise({ t: t, d: 0.035, v: 0.35 * (1 - i / k * 0.6), f: 1200 + Math.random() * 2400, q: 4 });
        tone({ f: 300 + Math.random() * 400, t: t, d: 0.04, type: 'square', v: 0.025 });
      }
      noise({ t: 1.05, d: 0.06, v: 0.4, f: 900, q: 2 });
    },
    orb: function () {
      if (!ok()) return;
      [220, 277.2, 329.6, 415.3].forEach(function (f, i) { tone({ f: f, d: 1.4, v: 0.06, a: 0.35, det: (i - 1.5) * 9 }); });
      tone({ f: 600, f2: 2400, d: 1.0, v: 0.035, a: 0.4, type: 'triangle' });
      noise({ d: 1.0, v: 0.12, f: 600, f2: 4000, q: 6, a: 0.4 });
    },
    chime: function () { if (!ok()) return; [1318.5, 1661.2, 1975.5, 2637].forEach(function (f, i) { tone({ f: f, t: i * 0.06, d: 0.9, v: 0.07 }); }); },
    beep: function (f) { if (!ok()) return; tone({ f: f || 660, d: 0.12, type: 'triangle', v: 0.16 }); },
    shuffle: function () { if (!ok()) return; noise({ d: 0.06, v: 0.2, f: 2500 + Math.random() * 2000, q: 3 }); }
  };
  return api;
})();

/* =========================================================
   Confettis
   ========================================================= */
var Confetti = (function () {
  var cv = $('#confetti'), cx = cv.getContext('2d'), parts = [], running = false, W = 0, H = 0, dpr = 1, last = 0;
  var COLS = ['#a855f7', '#f472b6', '#22d3ee', '#facc15', '#4ade80', '#ffffff', '#fb923c'];
  function resize() { dpr = Math.min(2, window.devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0); if (parts.length) draw(); }
  addEventListener('resize', resize); resize();
  function mk(x, y, vx, vy, cols) {
    return { x: x, y: y, vx: vx, vy: vy, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.45, w: 6 + Math.random() * 8, h: 4 + Math.random() * 5,
      c: cols[(Math.random() * cols.length) | 0], s: Math.random() < 0.22 ? 1 : Math.random() < 0.1 ? 2 : 0, life: 0, wob: Math.random() * 6, ws: 0.05 + Math.random() * 0.1 };
  }
  function burst(x, y, n, cols, power) {
    cols = cols || COLS; power = power || 1;
    for (var i = 0; i < n; i++) {
      var a = Math.random() * TAU, sp = (3 + Math.random() * 11) * power;
      parts.push(mk(x, y, Math.cos(a) * sp, Math.sin(a) * sp - 7 * power, cols));
    }
    go();
  }
  function rain(n, cols) {
    cols = cols || COLS;
    for (var i = 0; i < n; i++) parts.push(mk(Math.random() * W, -20 - Math.random() * H * 0.6, (Math.random() - 0.5) * 3, 2 + Math.random() * 3, cols));
    go();
  }
  function cannons(cols) {
    cols = cols || COLS;
    for (var i = 0; i < 90; i++) {
      var s = 9 + Math.random() * 12, a1 = -Math.PI / 3 - Math.random() * 0.45, a2 = -Math.PI * 2 / 3 + Math.random() * 0.45;
      parts.push(mk(0, H * 0.85, Math.cos(a1) * s, Math.sin(a1) * s, cols));
      parts.push(mk(W, H * 0.85, Math.cos(a2) * s, Math.sin(a2) * s, cols));
    }
    go();
  }
  function go() { if (FREEZE) { step(0); return; } if (!running) { running = true; last = 0; requestAnimationFrame(step); } }
  function update(dt) {
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      p.vx *= Math.pow(0.985, dt); p.vy = p.vy * Math.pow(0.985, dt) + 0.3 * dt;
      if (p.vy > 6) p.vy = 6;
      p.x += (p.vx + Math.sin(p.life * p.ws + p.wob) * 0.8) * dt; p.y += p.vy * dt; p.r += p.vr * dt; p.life += dt;
    }
    parts = parts.filter(function (p) { return p.y < H + 30 && p.life < 600; });
  }
  function draw() {
    cx.clearRect(0, 0, W, H);
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r);
      cx.fillStyle = p.c;
      if (p.s === 1) { cx.beginPath(); cx.arc(0, 0, p.h * 0.6, 0, TAU); cx.fill(); }
      else if (p.s === 2) { cx.beginPath(); cx.moveTo(0, -p.w * 0.6); cx.lineTo(p.w * 0.5, p.w * 0.4); cx.lineTo(-p.w * 0.5, p.w * 0.4); cx.fill(); }
      else { cx.scale(1, Math.cos(p.life * 0.2 + p.wob)); cx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); }
      cx.restore();
    }
  }
  function step(ts) {
    var dt = last ? Math.min(2.5, (ts - last) / 16.67) : 1; last = ts;
    if (FREEZE) { for (var k = 0; k < 34; k++) update(1); draw(); running = false; return; }
    update(dt); draw();
    if (parts.length) requestAnimationFrame(step); else { running = false; cx.clearRect(0, 0, W, H); }
  }
  return { burst: burst, rain: rain, cannons: cannons };
})();

/* =========================================================
   Navigation entre les modes
   ========================================================= */
var MODES = ['roue', 'piece', 'equipes', 'doigts', 'des', 'oracle'];
var mode = null, onShow = {};
function setMode(m) {
  if (MODES.indexOf(m) < 0) m = 'roue';
  if (m === mode) return;
  mode = m;
  $$('.mode').forEach(function (s) { s.classList.toggle('on', s.id === 'm-' + m); });
  $$('.tab').forEach(function (b) { var on = b.dataset.mode === m; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
  document.body.dataset.mode = m;
  store.set('mode', m);
  if (onShow[m]) onShow[m]();
}
$$('.tab').forEach(function (b) {
  b.addEventListener('click', function () { Snd.click(); vib(8); setMode(b.dataset.mode); window.scrollTo(0, 0); });
});

/* son on/off */
var btnSon = $('#btn-son');
function refreshSon() { var m = Snd.isMuted(); btnSon.textContent = m ? '🔇' : '🔊'; btnSon.setAttribute('aria-label', m ? 'Remettre le son' : 'Couper le son'); }
btnSon.addEventListener('click', function () { Snd.setMuted(!Snd.isMuted()); refreshSon(); if (!Snd.isMuted()) Snd.small(); toast(Snd.isMuted() ? 'Son coupé 🤫' : 'Son activé 🔊'); });
refreshSon();
document.addEventListener('pointerdown', function () { Snd.unlock(); }, true);

/* secouer le téléphone */
var motionAsked = false, lastShake = 0;
function askMotion() {
  if (motionAsked) return; motionAsked = true;
  var D = window.DeviceMotionEvent;
  if (D && typeof D.requestPermission === 'function') { try { D.requestPermission().catch(function () {}); } catch (e) {} }
}
addEventListener('devicemotion', function (e) {
  var a = e.accelerationIncludingGravity || e.acceleration; if (!a) return;
  var m = Math.hypot(a.x || 0, a.y || 0, a.z || 0), now = performance.now();
  if (m > 24 && now - lastShake > 1600) {
    lastShake = now;
    if (mode === 'oracle') Oracle.ask(); else if (mode === 'des') Dice.roll(); else if (mode === 'piece') Coin.flip();
  }
});

/* =========================================================
   Révélation (overlay du gagnant de la roue)
   ========================================================= */
var Reveal = (function () {
  var el = $('#reveal'), card = $('.reveal-card', el), onClose = null, onAgain = null;
  function show(o) {
    card.style.setProperty('--wc', o.color || '#a855f7');
    $('#reveal-kicker').textContent = o.kicker || 'Le destin a choisi…';
    $('#reveal-win').textContent = o.text;
    $('#reveal-sub').textContent = o.sub || '';
    onClose = o.onClose || null; onAgain = o.onAgain || null;
    $('#reveal-again').hidden = !onAgain;
    el.hidden = false;
    restartClass(card, 'x');
    setTimeout(function () { $('#reveal-ok').focus({ preventScroll: true }); }, 50);
  }
  function close(again) {
    if (el.hidden) return;
    el.hidden = true;
    var c = onClose, a = onAgain; onClose = onAgain = null;
    if (c) c();
    if (again && a) a();
  }
  $('#reveal-ok').addEventListener('click', function () { Snd.click(); close(false); });
  $('#reveal-again').addEventListener('click', function () { close(true); });
  el.addEventListener('click', function (e) { if (e.target === el) close(false); });
  document.addEventListener('keydown', function (e) { if (!el.hidden && e.key === 'Escape') close(false); });
  return { show: show, close: close, isOpen: function () { return !el.hidden; } };
})();

/* =========================================================
   1. LA ROUE
   ========================================================= */
var PRESETS = [
  { name: 'Quel film ce soir ?', opts: ['Action', 'Comédie', 'Horreur', 'Science-fiction', 'Animation', 'Romance', 'Thriller', 'Fantastique', 'Super-héros', 'Docu'] },
  { name: 'Qui fait la vaisselle ?', opts: ['Moi 😇', 'Toi', 'Le plus jeune', 'Le plus grand', 'Celui qui a cuisiné', 'Le plus gourmand', 'Le dernier arrivé', 'Assiettes en carton'] },
  { name: 'Resto / fast-food', opts: ['Pizza 🍕', 'Burger 🍔', 'Sushi 🍣', 'Tacos 🌮', 'Kebab 🥙', 'Chinois 🥡', 'Crêpes 🥞', 'Pâtes maison 🍝'] },
  { name: 'Action ou vérité', poids: true, opts: [['Action 🔥', 3], ['Vérité 🤫', 3], ['Joker 🃏', 1], ['Le groupe choisit', 1]] },
  { name: "On fait quoi aujourd'hui ?", opts: ['Jeux vidéo 🎮', 'Balade 🚶', 'Film 🎬', 'Jeu de société 🎲', 'Sport ⚽', 'Pâtisserie 🍪', 'Musique 🎧', 'Sieste 😴'] },
  { name: 'Défi du jour', opts: ['10 pompes 💪', 'Chanter un refrain 🎤', 'Parler avec un accent', 'Imiter un animal 🐒', 'Raconter une blague', 'Danser 15 s 💃', 'Un compliment à chacun', 'Rester sérieux 30 s'] },
  { name: 'Oui ou non ?', opts: ['Oui ✅', 'Non ❌'] }
];
function mkWheel(p) {
  return { id: uid(), name: p.name, poids: !!p.poids, opts: p.opts.map(function (o) { return Array.isArray(o) ? { t: o[0], w: o[1], out: false } : { t: o, w: 1, out: false }; }) };
}
function sanitizeWheels(ws) {
  if (!Array.isArray(ws)) return null;
  var out = ws.filter(function (w) { return w && typeof w.name === 'string' && Array.isArray(w.opts); }).map(function (w) {
    return { id: String(w.id || uid()), name: w.name.slice(0, 60), poids: !!w.poids, opts: w.opts.slice(0, 40).map(function (o) {
      return { t: String(o && o.t != null ? o.t : '').slice(0, 50), w: Math.max(1, Math.min(10, (o && o.w) | 0 || 1)), out: !!(o && o.out) }; }) };
  });
  return out.length ? out : null;
}

var wheels = sanitizeWheels(store.get('roues', null)) || PRESETS.map(mkWheel);
var cur = store.get('roueCourante', wheels[0].id);
if (!wheels.some(function (w) { return w.id === cur; })) cur = wheels[0].id;
var elim = !!store.get('elim', false);

var Wheel = (function () {
  var box = $('#wheel-box'), cv = $('#wheel'), cx = cv.getContext('2d');
  var ed = $('#roue-editor'), sel = $('#roue-select'), nom = $('#roue-nom'), list = $('#roue-opts'), cnt = $('#roue-count');
  var btn = $('#btn-tourner'), hint = $('#roue-hint');
  var S = 0, dpr = 1, R = 0, RIM = 0, CX = 0, CY = 0, disk = null, segs = [];
  var rot = store.get('roueRot', 0) || 0, anim = null, pAng = 0, pVel = 0, lastSeg = -1, lastTick = 0, lastVib = 0, lastFrame = 0;
  var flash = null, raf = 0, saveT = 0, pendingElim = null;

  function W() { for (var i = 0; i < wheels.length; i++) if (wheels[i].id === cur) return wheels[i]; return wheels[0]; }
  function active() { return W().opts.filter(function (o) { return !o.out && o.t.trim(); }); }
  function weightOf(o) { return W().poids ? Math.max(1, Math.min(10, o.w | 0)) : 1; }
  function colorAt(i, n) {
    var L = PALETTE.length;
    if (n > 1 && i === n - 1 && (n - 1) % L === 0) return PALETTE[2];
    return PALETTE[i % L];
  }
  function save() {
    clearTimeout(saveT);
    saveT = setTimeout(function () { store.set('roues', wheels); store.set('roueCourante', cur); }, 250);
  }

  /* --- géométrie --- */
  function layout() {
    var s = Math.round(box.clientWidth);
    if (!s) return;
    dpr = Math.min(2.5, window.devicePixelRatio || 1);
    S = s; cv.width = Math.round(S * dpr); cv.height = Math.round(S * dpr);
    RIM = S * 0.045; R = S * 0.415; CX = S / 2; CY = S / 2 + S * 0.03;
    build();
  }
  function build() {
    var act = active(), total = 0;
    act.forEach(function (o) { total += weightOf(o); });
    var a = 0;
    segs = act.map(function (o, i) {
      var span = total ? weightOf(o) / total * TAU : 0;
      var s = { start: a, end: a + span, o: o, color: colorAt(i, act.length) };
      a += span; return s;
    });
    renderDisk();
    lastSeg = segAt(pointerAngle());
  }
  function fitText(g, txt, maxW) {
    if (g.measureText(txt).width <= maxW) return txt;
    var t = txt;
    while (t.length > 1 && g.measureText(t + '…').width > maxW) t = t.slice(0, -1);
    return t.trim() + '…';
  }
  function renderDisk() {
    if (!R) return;
    disk = document.createElement('canvas');
    var D = Math.ceil(2 * R * dpr);
    disk.width = disk.height = D;
    var g = disk.getContext('2d');
    g.scale(dpr, dpr); g.translate(R, R);
    if (!segs.length) {
      g.fillStyle = '#1b1030'; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill();
      return;
    }
    segs.forEach(function (s) {
      g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R, s.start, s.end); g.closePath();
      var grd = g.createRadialGradient(0, 0, R * 0.12, 0, 0, R);
      grd.addColorStop(0, shade(s.color, -0.45)); grd.addColorStop(0.55, shade(s.color, -0.08)); grd.addColorStop(0.92, s.color); grd.addColorStop(1, shade(s.color, 0.25));
      g.fillStyle = grd; g.fill();
    });
    if (segs.length > 1) {
      g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = Math.max(1.5, R * 0.008);
      segs.forEach(function (s) { g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(s.start) * R, Math.sin(s.start) * R); g.stroke(); });
      /* petits clous au bord */
      g.fillStyle = '#fff';
      segs.forEach(function (s) { g.beginPath(); g.arc(Math.cos(s.start) * (R - R * 0.03), Math.sin(s.start) * (R - R * 0.03), Math.max(2, R * 0.014), 0, TAU); g.fill(); });
    }
    segs.forEach(function (s) {
      var span = s.end - s.start, mid = (s.start + s.end) / 2;
      var fs = Math.max(10, Math.min(R * 0.105, span * R * 0.36));
      if (segs.length === 1) fs = R * 0.11;
      g.save(); g.rotate(mid);
      g.font = '800 ' + fs.toFixed(1) + 'px "Segoe UI", system-ui, sans-serif';
      g.textAlign = 'right'; g.textBaseline = 'middle';
      var raw = s.o.t.trim(), maxW = R * 0.68, wid = g.measureText(raw).width;
      if (wid > maxW) {
        fs = Math.max(10, fs * Math.max(0.62, maxW / wid));
        g.font = '800 ' + fs.toFixed(1) + 'px "Segoe UI", system-ui, sans-serif';
      }
      var txt = fitText(g, raw, maxW);
      var dark = lum(s.color) > 0.62;
      g.lineJoin = 'round'; g.lineWidth = Math.max(2, fs * 0.2);
      g.strokeStyle = dark ? 'rgba(255,255,255,.35)' : 'rgba(25,8,45,.55)';
      g.strokeText(txt, R - R * 0.075, 0);
      g.fillStyle = dark ? '#1a0b2e' : '#ffffff';
      g.fillText(txt, R - R * 0.075, 0);
      g.restore();
    });
  }

  function pointerAngle() { return (((-Math.PI / 2 - rot) % TAU) + TAU) % TAU; }
  function segAt(a) {
    for (var i = 0; i < segs.length; i++) if (a >= segs[i].start && a < segs[i].end) return i;
    return segs.length - 1;
  }

  /* --- dessin --- */
  function draw(now) {
    var c = cx;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, S, S);
    var spinning = !!anim;
    /* halo + jante */
    c.save();
    c.shadowColor = flash ? flash.color : 'rgba(168,85,247,.9)'; c.shadowBlur = S * (flash ? 0.09 : 0.06);
    var rg = c.createLinearGradient(CX - R, CY - R, CX + R, CY + R);
    rg.addColorStop(0, '#8b5cf6'); rg.addColorStop(0.5, '#c026d3'); rg.addColorStop(1, '#ec4899');
    c.fillStyle = rg; c.beginPath(); c.arc(CX, CY, R + RIM, 0, TAU); c.fill();
    c.restore();
    c.fillStyle = '#0b0614'; c.beginPath(); c.arc(CX, CY, R + RIM * 0.22, 0, TAU); c.fill();
    /* ampoules */
    var N = 24, br = RIM * 0.26;
    for (var i = 0; i < N; i++) {
      var a = i / N * TAU - Math.PI / 2, lit;
      if (flash) lit = Math.floor(now / 110) % 2 === i % 2;
      else if (spinning) lit = (i + Math.floor(now / 55)) % 4 === 0 || (i + Math.floor(now / 55)) % 4 === 1;
      else lit = (i + Math.floor(now / 650)) % 2 === 0;
      var x = CX + Math.cos(a) * (R + RIM * 0.6), y = CY + Math.sin(a) * (R + RIM * 0.6);
      c.save();
      if (lit) { c.shadowColor = flash ? flash.color : '#fde68a'; c.shadowBlur = br * 4; c.fillStyle = flash ? '#fff' : '#fff7d6'; }
      else c.fillStyle = 'rgba(255,255,255,.28)';
      c.beginPath(); c.arc(x, y, br, 0, TAU); c.fill();
      c.restore();
    }
    /* disque */
    if (disk) {
      c.save(); c.translate(CX, CY); c.rotate(rot);
      c.drawImage(disk, -R, -R, 2 * R, 2 * R);
      c.restore();
    }
    /* volume */
    var sh = c.createRadialGradient(CX - R * 0.35, CY - R * 0.45, R * 0.05, CX, CY, R);
    sh.addColorStop(0, 'rgba(255,255,255,.16)'); sh.addColorStop(0.45, 'rgba(255,255,255,0)'); sh.addColorStop(0.85, 'rgba(0,0,0,.06)'); sh.addColorStop(1, 'rgba(0,0,0,.3)');
    c.fillStyle = sh; c.beginPath(); c.arc(CX, CY, R, 0, TAU); c.fill();
    /* moyeu */
    var hr = R * 0.17;
    c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = hr * 0.6;
    var hg = c.createRadialGradient(CX - hr * 0.3, CY - hr * 0.35, hr * 0.1, CX, CY, hr);
    hg.addColorStop(0, '#3b1b66'); hg.addColorStop(1, '#12071f');
    c.fillStyle = hg; c.beginPath(); c.arc(CX, CY, hr, 0, TAU); c.fill(); c.restore();
    c.lineWidth = hr * 0.12; c.strokeStyle = flash ? flash.color : '#e9d5ff';
    c.save(); c.shadowColor = c.strokeStyle; c.shadowBlur = hr * 0.5;
    c.beginPath(); c.arc(CX, CY, hr * 0.94, 0, TAU); c.stroke(); c.restore();
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '900 ' + (hr * 0.62).toFixed(1) + 'px "Segoe UI", system-ui, sans-serif';
    var label = segs.length < 2 ? '?' : spinning ? '' : 'GO';
    if (spinning) {
      c.save(); c.translate(CX, CY); c.rotate(rot * 1.0);
      c.fillStyle = 'rgba(255,255,255,.85)';
      for (var k = 0; k < 3; k++) { c.rotate(TAU / 3); c.beginPath(); c.arc(hr * 0.45, 0, hr * 0.12, 0, TAU); c.fill(); }
      c.restore();
    } else c.fillText(label, CX, CY + hr * 0.04);
    /* pointeur */
    var px = CX, py = CY - R - RIM * 0.55, pl = R * 0.2, pw = R * 0.085;
    c.save(); c.translate(px, py); c.rotate(pAng);
    c.shadowColor = '#f472b6'; c.shadowBlur = S * 0.03;
    var pg = c.createLinearGradient(-pw, 0, pw, pl);
    pg.addColorStop(0, '#ffffff'); pg.addColorStop(0.55, '#fbcfe8'); pg.addColorStop(1, '#f472b6');
    c.fillStyle = pg;
    c.beginPath(); c.moveTo(-pw, 0); c.quadraticCurveTo(-pw * 0.9, pl * 0.45, 0, pl); c.quadraticCurveTo(pw * 0.9, pl * 0.45, pw, 0); c.arc(0, 0, pw, 0, Math.PI, true); c.closePath(); c.fill();
    c.shadowBlur = 0; c.lineWidth = Math.max(1.5, S * 0.004); c.strokeStyle = '#6b21a8'; c.stroke();
    c.fillStyle = '#7e22ce'; c.beginPath(); c.arc(0, 0, pw * 0.38, 0, TAU); c.fill();
    c.restore();
  }

  /* --- boucle --- */
  function frame(now) {
    raf = 0;
    var dt = lastFrame ? Math.min(0.05, (now - lastFrame) / 1000) : 0.016; lastFrame = now;
    if (anim) {
      var t = Math.min(1, (now - anim.t0) / anim.dur);
      var e = 1 - Math.pow(1 - t, 4.2);
      rot = anim.from + (anim.to - anim.from) * e;
      var idx = segAt(pointerAngle());
      if (idx !== lastSeg) {
        lastSeg = idx;
        if (now - lastTick > 30) { Snd.tick(); lastTick = now; }
        if (now - lastVib > 70) { vib(4); lastVib = now; }
        pAng = Math.max(-0.62, pAng - 0.42); if (pVel > 0) pVel = 0;
      }
      if (t >= 1) { var a = anim; anim = null; rot = a.to % TAU; finish(a.seg, now); }
    }
    /* ressort du pointeur */
    var steps = Math.ceil(dt / 0.004), h = dt / steps;
    for (var i = 0; i < steps; i++) { pVel += (-pAng * 420 - pVel * 16) * h; pAng += pVel * h; }
    if (flash && now > flash.until) flash = null;
    draw(now);
    if (mode === 'roue' || anim) raf = requestAnimationFrame(frame);
  }
  function loop() { if (!raf) { lastFrame = 0; raf = requestAnimationFrame(frame); } }

  /* --- lancer --- */
  function spin(power) {
    if (anim || Reveal.isOpen()) return;
    var act = active();
    if (act.length < 2) { toast(act.length ? 'Il faut au moins 2 options 😅' : 'Ajoute des options d’abord ✍️'); vib(30); return; }
    askMotion();
    power = Math.max(0.3, Math.min(2, power || 0.8));
    var total = 0; segs.forEach(function (s) { total += weightOf(s.o); });
    var r = randInt(total), k = 0;
    for (; k < segs.length; k++) { r -= weightOf(segs[k].o); if (r < 0) break; }
    var seg = segs[k], span = seg.end - seg.start, margin = Math.min(span * 0.18, 0.06);
    var target = seg.start + margin + rand() * (span - 2 * margin);
    var turns = 4 + randInt(3) + Math.round(power * 2);
    var delta = (((-Math.PI / 2 - target - rot) % TAU) + TAU) % TAU;
    anim = { from: rot, to: rot + turns * TAU + delta, t0: performance.now(), dur: 4800 + rand() * 1600 + power * 700, seg: seg };
    btn.disabled = true; btn.textContent = '🌀 Ça tourne…';
    ed.classList.add('locked');
    hint.textContent = pick(['Suspense…', 'Croise les doigts 🤞', 'Ça va se jouer à rien…', 'Qui va gagner ?!']);
    Snd.whoosh(0.8); vib(18);
    loop();
  }
  var SUBS = ['Le destin a parlé.', 'Pas de réclamation possible.', 'La roue ne ment jamais.', "C'est écrit dans les étoiles ✨", 'Désolé (ou pas).', 'Fallait pas jouer 😏', 'Décision officielle et irrévocable.'];
  function finish(seg, now, quiet) {
    flash = { color: seg.color, until: now + 2400 };
    btn.disabled = false; btn.textContent = '🎡 Tourner !';
    ed.classList.remove('locked');
    hint.textContent = 'Touche la roue ou balance-la d’un coup de doigt';
    store.set('roueRot', rot);
    var sub = pick(SUBS);
    pendingElim = null;
    if (elim) {
      pendingElim = seg.o;
      var left = active().length - 1;
      sub = left <= 1 ? 'Éliminé ! Il ne reste plus qu’une option.' : 'Éliminé de la roue · il en reste ' + left + '.';
    }
    if (!quiet) { Snd.win(); vib([40, 50, 120]); }
    var r = cv.getBoundingClientRect();
    Confetti.burst(r.left + CX, r.top + CY, 170, [seg.color, '#ffffff', '#f472b6', '#a855f7', '#facc15'], 1.1);
    if (!FREEZE) setTimeout(function () { Confetti.cannons([seg.color, '#fff', '#a855f7', '#f472b6', '#22d3ee']); }, 250);
    Reveal.show({
      text: seg.o.t.trim(), color: seg.color, sub: sub,
      kicker: pick(['Le destin a choisi…', 'Et le gagnant est…', 'La roue a parlé…', 'Roulement de tambour…']),
      onClose: applyElim,
      onAgain: function () { setTimeout(function () { spin(0.9); }, 120); }
    });
  }
  function applyElim() {
    if (pendingElim) { pendingElim.out = true; pendingElim = null; save(); build(); renderEditor(); }
  }

  /* --- éditeur --- */
  function renderEditor() {
    var w = W();
    sel.innerHTML = wheels.map(function (x) { return '<option value="' + esc(x.id) + '"' + (x.id === cur ? ' selected' : '') + '>' + esc(x.name || 'Sans nom') + '</option>'; }).join('');
    if (document.activeElement !== nom) nom.value = w.name;
    $('#opt-poids').checked = !!w.poids;
    $('#opt-elim').checked = elim;
    ed.classList.toggle('poids', !!w.poids);
    var colors = new Map(segs.map(function (s) { return [s.o, s.color]; }));
    list.innerHTML = w.opts.map(function (o, i) {
      var col = colors.get(o) || '#4b4060';
      return '<li class="opt' + (o.out ? ' out' : '') + '" data-i="' + i + '">' +
        '<span class="dot" style="background:' + col + ';color:' + col + '"></span>' +
        '<input class="t" value="' + esc(o.t) + '" maxlength="50" aria-label="Option ' + (i + 1) + '">' +
        '<span class="w"><button class="mini" data-a="wm" aria-label="Moins de poids">−</button><b>' + (o.w || 1) + '</b><button class="mini" data-a="wp" aria-label="Plus de poids">+</button></span>' +
        (o.out ? '<button class="mini" data-a="back" title="Remettre dans la roue" aria-label="Remettre">↩</button>' : '') +
        '<button class="mini del" data-a="del" title="Supprimer" aria-label="Supprimer">✕</button></li>';
    }).join('');
    var n = active().length, out = w.opts.filter(function (o) { return o.out; }).length;
    cnt.textContent = n + ' option' + (n > 1 ? 's' : '') + (out ? ' · ' + out + ' éliminée' + (out > 1 ? 's' : '') : '');
    $('#roue-remettre').hidden = !out;
  }
  function updateDots() {
    var colors = new Map(segs.map(function (s) { return [s.o, s.color]; })), w = W();
    $$('.opt', list).forEach(function (li) {
      var o = w.opts[+li.dataset.i]; if (!o) return;
      var col = colors.get(o) || '#4b4060', d = $('.dot', li); d.style.background = col; d.style.color = col;
    });
    var n = active().length; cnt.textContent = n + ' option' + (n > 1 ? 's' : '');
  }
  function changed(full) { save(); build(); if (full) renderEditor(); else updateDots(); }

  list.addEventListener('input', function (e) {
    if (!e.target.classList.contains('t')) return;
    var li = e.target.closest('.opt'), o = W().opts[+li.dataset.i]; if (!o) return;
    o.t = e.target.value; changed(false);
  });
  list.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target.classList.contains('t')) { e.preventDefault(); $('#roue-add-in').focus(); }
  });
  list.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || anim) return;
    var li = b.closest('.opt'), i = +li.dataset.i, w = W(), o = w.opts[i]; if (!o) return;
    var a = b.dataset.a;
    if (a === 'del') { w.opts.splice(i, 1); Snd.unpop(); vib(10); changed(true); }
    else if (a === 'back') { o.out = false; Snd.pop(); changed(true); }
    else if (a === 'wm' || a === 'wp') { o.w = Math.max(1, Math.min(10, (o.w || 1) + (a === 'wp' ? 1 : -1))); Snd.click(); changed(true); }
  });
  $('#roue-add').addEventListener('submit', function (e) {
    e.preventDefault();
    var inp = $('#roue-add-in'), w = W();
    var parts = inp.value.split(/[,;\n]+/).map(function (s) { return s.trim().slice(0, 50); }).filter(Boolean);
    if (!parts.length) { inp.focus(); return; }
    var room = 40 - w.opts.length;
    if (room <= 0) { toast('40 options max, calme-toi 😅'); return; }
    parts.slice(0, room).forEach(function (t) { w.opts.push({ t: t, w: 1, out: false }); });
    inp.value = ''; Snd.pop(1.2); vib(8); changed(true);
    list.scrollTop = list.scrollHeight;
  });
  nom.addEventListener('input', function () {
    W().name = nom.value.slice(0, 60); save();
    var o = sel.querySelector('option[value="' + cur + '"]'); if (o) o.textContent = W().name || 'Sans nom';
  });
  sel.addEventListener('change', function () { if (anim) return; cur = sel.value; Snd.whoosh(0.3); changed(true); });
  $('#opt-elim').addEventListener('change', function (e) { elim = e.target.checked; store.set('elim', elim); Snd.click(); });
  $('#opt-poids').addEventListener('change', function (e) { W().poids = e.target.checked; Snd.click(); changed(true); });
  $('#roue-new').addEventListener('click', function () {
    if (anim) return;
    var w = { id: uid(), name: 'Ma roue ' + (wheels.length + 1), poids: false, opts: [{ t: 'Option 1', w: 1, out: false }, { t: 'Option 2', w: 1, out: false }] };
    wheels.push(w); cur = w.id; Snd.pop(); changed(true);
    nom.focus(); nom.select();
    toast('Nouvelle roue ! Donne-lui un nom ✍️');
  });
  $('#roue-del').addEventListener('click', function () {
    if (anim) return;
    if (wheels.length <= 1) { toast('Impossible : c’est ta dernière roue'); return; }
    if (!confirm('Supprimer la roue « ' + (W().name || 'Sans nom') + ' » ?')) return;
    wheels = wheels.filter(function (w) { return w.id !== cur; }); cur = wheels[0].id;
    Snd.unpop(); changed(true); toast('Roue supprimée 🗑️');
  });
  $('#roue-melanger').addEventListener('click', function () {
    if (anim) return;
    var w = W(); w.opts = shuffle(w.opts); Snd.whoosh(0.35); vib(10); changed(true);
    pAng = -0.5;
  });
  $('#roue-remettre').addEventListener('click', function () {
    W().opts.forEach(function (o) { o.out = false; }); Snd.pop(); changed(true); toast('Tout le monde est de retour ♻️');
  });
  $('#roue-modeles').addEventListener('click', function () {
    var names = wheels.map(function (w) { return w.name; }), added = [];
    PRESETS.forEach(function (p) { if (names.indexOf(p.name) < 0) { var w = mkWheel(p); wheels.push(w); added.push(w); } });
    if (added.length) { cur = added[0].id; changed(true); Snd.pop(); toast(added.length + ' roue' + (added.length > 1 ? 's' : '') + ' toute' + (added.length > 1 ? 's' : '') + ' prête' + (added.length > 1 ? 's' : '') + ' ajoutée' + (added.length > 1 ? 's' : '') + ' ⭐'); }
    else { toast('Elles sont déjà toutes dans la liste ⭐'); sel.focus(); }
  });

  /* --- partage par URL --- */
  function b64e(str) { var bytes = new TextEncoder().encode(str), bin = ''; bytes.forEach(function (b) { bin += String.fromCharCode(b); }); return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function b64d(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; var bin = atob(s), bytes = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i); return new TextDecoder().decode(bytes); }
  function shareLink() {
    var w = W();
    var data = { n: w.name, o: w.opts.filter(function (o) { return o.t.trim(); }).map(function (o) { return w.poids && o.w > 1 ? [o.t, o.w] : o.t; }) };
    if (w.poids) data.p = 1;
    return location.href.split('#')[0].split('?')[0] + '#roue=' + b64e(JSON.stringify(data));
  }
  function copyText(txt) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(txt);
    return new Promise(function (res, rej) {
      var ta = document.createElement('textarea'); ta.value = txt; ta.style.cssText = 'position:fixed;opacity:0;top:0'; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy') ? res() : rej(); } catch (e) { rej(e); } ta.remove();
    });
  }
  $('#roue-share').addEventListener('click', function () {
    var link = shareLink(), w = W();
    Snd.click();
    if (navigator.share && /^https?:/.test(location.protocol)) {
      navigator.share({ title: 'Le Décideur · ' + w.name, text: 'Fais tourner ma roue « ' + w.name + ' » 🎡', url: link }).catch(function () {});
      return;
    }
    copyText(link).then(function () { toast('Lien copié ! Envoie-le à tes potes 🔗'); }, function () { prompt('Copie ce lien :', link); });
  });
  function importFromHash() {
    var m = /^#roue=([A-Za-z0-9_-]+)$/.exec(location.hash);
    if (!m) return false;
    try {
      var d = JSON.parse(b64d(m[1]));
      if (!d || !Array.isArray(d.o)) throw 0;
      var w = { id: uid(), name: String(d.n || 'Roue partagée').slice(0, 60), poids: !!d.p, opts: d.o.slice(0, 40).map(function (o) {
        return Array.isArray(o) ? { t: String(o[0]).slice(0, 50), w: Math.max(1, Math.min(10, o[1] | 0 || 1)), out: false } : { t: String(o).slice(0, 50), w: 1, out: false };
      }).filter(function (o) { return o.t.trim(); }) };
      if (!w.opts.length) throw 0;
      var sig = JSON.stringify([w.name, w.opts.map(function (o) { return [o.t, o.w]; })]);
      var same = wheels.filter(function (x) { return JSON.stringify([x.name, x.opts.map(function (o) { return [o.t, o.w]; })]) === sig; })[0];
      if (same) cur = same.id; else { wheels.push(w); cur = w.id; }
      save();
      setTimeout(function () { toast('Roue partagée chargée : « ' + w.name + ' » 🎡'); }, 400);
    } catch (e) { setTimeout(function () { toast('Lien de roue invalide 😕'); }, 400); }
    try { history.replaceState(null, '', location.href.split('#')[0]); } catch (e) {}
    return true;
  }

  /* --- interactions avec la roue --- */
  var drag = null;
  cv.addEventListener('pointerdown', function (e) {
    if (anim) return;
    drag = { x: e.clientX, y: e.clientY, t: performance.now() };
    try { cv.setPointerCapture(e.pointerId); } catch (err) {}
  });
  cv.addEventListener('pointerup', function (e) {
    if (!drag) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y, dt = performance.now() - drag.t, dist = Math.hypot(dx, dy);
    drag = null;
    spin(dist > 25 ? dist / Math.max(dt, 60) * 1.3 : 0.8);
  });
  cv.addEventListener('pointercancel', function () { drag = null; });
  cv.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); spin(1); } });
  btn.addEventListener('click', function () { spin(1); });
  document.addEventListener('keydown', function (e) {
    if (mode === 'roue' && e.key === ' ' && !typing() && !Reveal.isOpen()) { e.preventDefault(); spin(1); }
  });
  if (window.ResizeObserver) new ResizeObserver(function () { if (mode === 'roue') { layout(); } }).observe(box);
  else addEventListener('resize', function () { if (mode === 'roue') layout(); });

  onShow.roue = function () { layout(); renderEditor(); loop(); };

  /* état "résultat" pour les captures */
  function debugResult() {
    layout();
    var k = Math.min(3, segs.length - 1), seg = segs[k];
    rot = (((-Math.PI / 2 - (seg.start + seg.end) / 2) % TAU) + TAU) % TAU;
    finish(seg, performance.now(), true);
    flash.until = Infinity;
  }
  return { spin: spin, importFromHash: importFromHash, debugResult: debugResult, layout: layout };
})();

/* =========================================================
   2. PILE OU FACE
   ========================================================= */
var Coin = (function () {
  var coin = $('#coin'), toss = $('#coin-toss'), shadow = $('#coin-shadow'), res = $('#coin-result'), btn = $('#btn-piece');
  var html = '';
  for (var i = 0; i < 12; i++) html += '<i class="edge" style="transform:translateZ(' + (i - 5.5).toFixed(1) + 'px)"></i>';
  html += '<div class="side front"><div class="in"><svg viewBox="0 0 64 64" aria-hidden="true"><path fill="#8a5300" d="M32 6l7.6 15.4 17 2.5-12.3 12 2.9 16.9L32 44.8l-15.2 8 2.9-16.9-12.3-12 17-2.5z" opacity=".85"/><circle cx="26" cy="30" r="2.6" fill="#f7cf4a"/><circle cx="38" cy="30" r="2.6" fill="#f7cf4a"/><path d="M25 37q7 6 14 0" stroke="#f7cf4a" stroke-width="2.6" fill="none" stroke-linecap="round"/></svg><span class="lbl">FACE</span></div></div>';
  html += '<div class="side back"><div class="in"><span class="big">1</span><span class="lbl">PILE</span></div></div>';
  coin.innerHTML = html;

  var angle = 0, busy = false;
  var tally = store.get('piece', { p: 0, f: 0, h: [] });
  if (!tally || !Array.isArray(tally.h)) tally = { p: 0, f: 0, h: [] };
  var QUIPS_F = ['FACE !', 'C’est FACE !', 'FACE, sans hésiter'];
  var QUIPS_P = ['PILE !', 'C’est PILE !', 'PILE ! Pile poil 👌'];

  function renderTally(bump) {
    var tot = tally.p + tally.f;
    $('#t-pile').textContent = tally.p; $('#t-face').textContent = tally.f;
    $('#p-pile').textContent = tot ? Math.round(tally.p / tot * 100) + ' %' : '–';
    $('#p-face').textContent = tot ? Math.round(tally.f / tot * 100) + ' %' : '–';
    $('#bar-pile').style.width = (tot ? tally.p / tot * 100 : 50) + '%';
    $('#coin-histo').innerHTML = tally.h.slice(-24).map(function (x) { return '<i class="' + x + '">' + (x === 'p' ? 'P' : 'F') + '</i>'; }).join('');
    var h = tally.h, n = 0, last = h[h.length - 1];
    for (var i = h.length - 1; i >= 0 && h[i] === last; i--) n++;
    $('#coin-serie').textContent = n >= 2 ? 'Série : ' + n + '× ' + (last === 'p' ? 'Pile' : 'Face') + (n >= 4 ? ' 🔥' : '') : tot ? tot + ' lancer' + (tot > 1 ? 's' : '') : 'Aucun lancer';
    if (bump) restartClass(bump === 'p' ? $('#t-pile') : $('#t-face'), 'bump');
  }
  function flip() {
    if (busy) return;
    busy = true; askMotion(); btn.disabled = true;
    var isFace = randInt(2) === 0;
    var turns = 5 + randInt(3);
    var base = angle - (((angle % 360) + 360) % 360);
    var target = base + turns * 360 + (isFace ? 0 : 180);
    var dur = 1700 + randInt(500), land = 0.78;
    var wob = (rand() - 0.5) * 50;
    res.innerHTML = '&nbsp;';
    coin.animate([
      { transform: 'rotateX(' + angle + 'deg) rotateY(0deg)', easing: 'cubic-bezier(.25,.55,.45,1)' },
      { transform: 'rotateX(' + (target - 8) + 'deg) rotateY(' + wob + 'deg)', offset: land - 0.02 },
      { transform: 'rotateX(' + target + 'deg) rotateY(0deg)', offset: land },
      { transform: 'rotateX(' + (target + 9) + 'deg) rotateY(' + (-wob / 5) + 'deg)', offset: land + 0.08 },
      { transform: 'rotateX(' + target + 'deg) rotateY(0deg)' }
    ], { duration: dur, fill: 'forwards' });
    toss.animate([
      { transform: 'translateY(0) scale(1)', easing: 'cubic-bezier(.2,.75,.45,1)' },
      { transform: 'translateY(-190px) scale(1.28)', offset: 0.4, easing: 'cubic-bezier(.55,0,.85,.45)' },
      { transform: 'translateY(0) scale(1)', offset: land, easing: 'ease-out' },
      { transform: 'translateY(-22px) scale(1.03)', offset: land + 0.09, easing: 'ease-in' },
      { transform: 'translateY(0) scale(1)' }
    ], { duration: dur });
    shadow.animate([
      { transform: 'scale(1)', opacity: 1 },
      { transform: 'scale(.45)', opacity: 0.35, offset: 0.4 },
      { transform: 'scale(1)', opacity: 1, offset: land },
      { transform: 'scale(.85)', opacity: 0.8, offset: land + 0.09 },
      { transform: 'scale(1)', opacity: 1 }
    ], { duration: dur });
    Snd.coinFlick(); Snd.coinSpin(dur * land / 1000 - 0.1); vib(12);
    setTimeout(function () { Snd.coinLand(); vib(35); }, dur * land);
    setTimeout(function () {
      angle = target;
      coin.getAnimations().forEach(function (a) { a.cancel(); });
      coin.style.transform = 'rotateX(' + angle + 'deg)';
      var k = isFace ? 'f' : 'p';
      tally[k]++; tally.h.push(k); if (tally.h.length > 60) tally.h = tally.h.slice(-60);
      store.set('piece', tally);
      res.innerHTML = '<span class="' + (isFace ? 'face' : 'pile') + '">' + esc(pick(isFace ? QUIPS_F : QUIPS_P)) + '</span>';
      restartClass(res, 'pop');
      renderTally(k);
      Snd.small();
      busy = false; btn.disabled = false;
    }, dur + 30);
  }
  btn.addEventListener('click', flip);
  $('#coin-stage').addEventListener('click', flip);
  $('#coin-stage').addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } });
  document.addEventListener('keydown', function (e) { if (mode === 'piece' && e.key === ' ' && !typing()) { e.preventDefault(); flip(); } });
  $('#coin-reset').addEventListener('click', function () { tally = { p: 0, f: 0, h: [] }; store.set('piece', tally); renderTally(); Snd.unpop(); res.textContent = 'Compteur remis à zéro'; });
  renderTally();
  return { flip: flip, demo: function () { var h = 'pffpfpffpfppfpfff'.split(''); tally = { p: h.filter(function (x) { return x === 'p'; }).length, f: h.filter(function (x) { return x === 'f'; }).length, h: h }; renderTally(); } };
})();

/* =========================================================
   3. EQUIPES
   ========================================================= */
var Teams = (function () {
  var ta = $('#eq-noms'), res = $('#eq-res'), valEl = $('#eq-val');
  var tMode = store.get('eqMode', 'n'), val = store.get('eqVal', 2), busy = false, lastTeams = null;
  var NAMES = ['Les Licornes 🦄', 'Les Ninjas 🥷', 'Les Pizzas 🍕', 'Les Fantômes 👻', 'Les Dragons 🐉', 'Les Pingouins 🐧', 'Les Aliens 👽', 'Les Tacos 🌮', 'Les Requins 🦈', 'Les Robots 🤖', 'Les Cactus 🌵', 'Les Fusées 🚀', 'Les Patates 🥔', 'Les Hiboux 🦉'];
  var EX = ['Capitaine Frite', 'Lama Ninja', 'Super Patate', 'Docteur Pixel', 'Mamie Turbo', 'Agent Cornichon', 'Baron Biscuit', 'Lady Gaufre', 'Professeur Nuage', 'Kiki la Fusée'];
  ta.value = store.get('eqNoms', '');
  function names() { return ta.value.split(/[\n,;]+/).map(function (s) { return s.trim().slice(0, 40); }).filter(Boolean).slice(0, 200); }
  function refresh() {
    var n = names().length;
    $('#eq-count').textContent = '(' + n + ')';
    $$('#eq-mode button').forEach(function (b) { b.classList.toggle('on', b.dataset.v === tMode); });
    valEl.textContent = val;
  }
  ta.addEventListener('input', function () { store.set('eqNoms', ta.value); refresh(); });
  $('#eq-exemple').addEventListener('click', function () { ta.value = EX.join('\n'); store.set('eqNoms', ta.value); refresh(); Snd.pop(); });
  $('#eq-effacer').addEventListener('click', function () { ta.value = ''; store.set('eqNoms', ''); refresh(); res.innerHTML = ''; Snd.unpop(); ta.focus(); });
  $('#eq-mode').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    tMode = b.dataset.v; store.set('eqMode', tMode); Snd.click(); refresh();
  });
  $('#eq-step').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    val = Math.max(tMode === 'n' ? 2 : 1, Math.min(tMode === 'n' ? 12 : 50, val + (+b.dataset.d)));
    store.set('eqVal', val); Snd.click(); vib(5); refresh();
  });

  function go() {
    if (busy) return;
    var ns = names();
    if (ns.length < 2) { toast('Ajoute au moins 2 noms 🙂'); ta.focus(); vib(30); return; }
    var k = tMode === 'n' ? Math.min(Math.max(2, val), ns.length) : Math.max(1, Math.ceil(ns.length / Math.max(1, val)));
    if (k < 2) { toast('Avec ' + ns.length + ' joueurs, ça fait une seule équipe 😅'); return; }
    busy = true;
    var sh = shuffle(ns);
    var tnames = shuffle(NAMES).slice(0, k), cols = shuffle(PALETTE).slice(0, k);
    var teams = tnames.map(function (n, i) { return { name: n, color: cols[i % cols.length], m: [] }; });
    /* on distribue en tournant, en commençant par une équipe au hasard */
    var off = randInt(k);
    sh.forEach(function (n, i) { teams[(i + off) % k].m.push(n); });
    lastTeams = teams;

    res.innerHTML = '';
    var pool = document.createElement('div'); pool.className = 'eq-pool shuffling';
    pool.innerHTML = sh.map(function (n) { return '<span class="chip">' + esc(n) + '</span>'; }).join('');
    res.appendChild(pool);
    var grid = document.createElement('div'); grid.className = 'teams';
    grid.innerHTML = teams.map(function (t, i) {
      return '<div class="team" style="--tc:' + t.color + ';animation-delay:' + (i * 70) + 'ms"><h3><span>' + esc(t.name) + '</span><small>' + t.m.length + ' joueur' + (t.m.length > 1 ? 's' : '') + '</small></h3><div class="body"></div></div>';
    }).join('');
    res.appendChild(grid);
    var acts = document.createElement('div'); acts.className = 'eq-actions';
    acts.innerHTML = '<button class="big-btn small" data-a="again">🔀 Remélanger</button><button class="pill-btn" data-a="copy">📋 Copier</button>';
    acts.style.visibility = 'hidden';
    res.appendChild(acts);
    if (!DEMO) { try { pool.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} }

    var chips = $$('.chip', pool), shufT = 0, t0 = performance.now();
    var iv = setInterval(function () {
      chips.forEach(function (c) { c.textContent = ns[(Math.random() * ns.length) | 0]; }); /* effet visuel seulement */
      if (++shufT % 2) Snd.shuffle();
    }, 75);
    vib([10, 40, 10, 40, 10]);
    setTimeout(function () {
      clearInterval(iv);
      chips.forEach(function (c, i) { c.textContent = sh[i]; });
      pool.classList.remove('shuffling');
      var bodies = $$('.team .body', grid), step = Math.max(45, Math.min(150, 2000 / sh.length));
      sh.forEach(function (n, i) {
        setTimeout(function () {
          var ti = (i + off) % k, src = chips[i], first = src.getBoundingClientRect();
          var nc = document.createElement('span'); nc.className = 'chip'; nc.style.setProperty('--tc', teams[ti].color); nc.textContent = n;
          bodies[ti].appendChild(nc);
          var last = nc.getBoundingClientRect();
          src.style.visibility = 'hidden';
          if (nc.animate) nc.animate([{ transform: 'translate(' + (first.left - last.left) + 'px,' + (first.top - last.top) + 'px) scale(1.15)' }, { transform: 'none' }], { duration: 480, easing: 'cubic-bezier(.2,.9,.3,1.15)' });
          Snd.pop(0.8 + (i / sh.length) * 0.8); vib(6);
          if (i === sh.length - 1) setTimeout(done, 520);
        }, i * step);
      });
    }, 950);
    function done() {
      pool.style.maxHeight = pool.offsetHeight + 'px'; void pool.offsetHeight; pool.classList.add('gone');
      setTimeout(function () { pool.remove(); }, 600);
      acts.style.visibility = '';
      Snd.win(); vib([30, 40, 80]);
      var r = grid.getBoundingClientRect();
      Confetti.burst(r.left + r.width / 2, Math.max(80, r.top + 40), 110, cols.concat(['#fff']), 0.9);
      busy = false;
    }
  }
  res.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-a]'); if (!b) return;
    if (b.dataset.a === 'again') go();
    else if (b.dataset.a === 'copy' && lastTeams) {
      var txt = lastTeams.map(function (t) { return t.name + ' : ' + t.m.join(', '); }).join('\n');
      var done = function () { toast('Équipes copiées 📋'); };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(txt).then(done, function () { prompt('Copie :', txt); });
      else { var t = document.createElement('textarea'); t.value = txt; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); done(); } catch (er) { prompt('Copie :', txt); } t.remove(); }
    }
  });
  $('#btn-equipes').addEventListener('click', go);
  refresh();
  return { demo: function () { ta.value = EX.slice(0, 9).join('\n'); tMode = 'n'; val = 3; refresh(); go(); } };
})();

/* =========================================================
   4. QUI COMMENCE ? (doigts)
   ========================================================= */
var Fingers = (function () {
  var zone = $('#zone'), msg = $('#zone-msg');
  var COLS = ['#a855f7', '#f472b6', '#22d3ee', '#facc15', '#4ade80', '#fb923c', '#60a5fa', '#fb7185', '#2dd4bf', '#e879f9', '#a3e635', '#818cf8'];
  var TEAMC = ['#f472b6', '#22d3ee', '#facc15', '#4ade80', '#fb923c'];
  var pts = new Map(), timers = [], state = 'idle', isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0, flashEl = null;
  var opt = store.get('doigtsOpt', { m: '1', n: 2 });
  if (!opt || ['1', 'n', 'eq'].indexOf(opt.m) < 0) opt = { m: '1', n: 2 };
  if (params.get('dg') === 'eq') opt = { m: 'eq', n: 2 };

  function need() { return opt.m === 'n' ? opt.n + 1 : opt.m === 'eq' ? Math.max(2, opt.n) : 2; }
  function refreshBar() {
    $$('#dg-mode button').forEach(function (b) { b.classList.toggle('on', b.dataset.v === opt.m); });
    $('#dg-step').hidden = opt.m === '1';
    $('#dg-n').textContent = opt.n;
  }
  function setMsg(html, cls) { msg.className = 'zone-msg' + (cls ? ' ' + cls : ''); msg.innerHTML = html; }
  function idleMsg() {
    var n = pts.size, nd = need(), mouse = !isTouch || Array.from(pts.values()).some(function (p) { return p.mouse; });
    if (n === 0) {
      setMsg('<div class="em">👆</div><b>' + (isTouch ? 'Posez tous un doigt sur l’écran' : 'Clique pour ajouter des joueurs') + '</b><span>' +
        (opt.m === '1' ? 'Un doigt sera choisi au hasard' : opt.m === 'n' ? opt.n + ' doigts seront choisis' : 'Les doigts seront répartis en ' + opt.n + ' équipes') +
        (isTouch ? '' : ' · reclique sur un cercle pour l’enlever') + '</span>');
    } else if (n < nd) {
      setMsg('<b>Encore ' + (nd - n) + ' joueur' + (nd - n > 1 ? 's' : '') + '…</b><span>' + (mouse ? 'Clique ailleurs pour en ajouter' : 'Il en faut au moins ' + nd) + '</span>');
    } else setMsg('');
  }
  function colorFree() {
    var used = Array.from(pts.values()).map(function (p) { return p.color; });
    for (var i = 0; i < COLS.length; i++) if (used.indexOf(COLS[i]) < 0) return COLS[i];
    return COLS[randInt(COLS.length)];
  }
  function add(id, x, y, mouse) {
    var color = colorFree(), el = document.createElement('div');
    el.className = 'finger'; el.style.setProperty('--fc', color);
    el.innerHTML = '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46"/></svg>';
    zone.appendChild(el);
    var p = { x: x, y: y, el: el, color: color, mouse: mouse };
    pts.set(id, p); place(p);
    Snd.pop(0.8 + pts.size * 0.1); vib(12);
    changed();
  }
  function place(p) { p.el.style.left = p.x + 'px'; p.el.style.top = p.y + 'px'; }
  function remove(id) {
    var p = pts.get(id); if (!p) return;
    pts.delete(id);
    if (state === 'done') { p.el.classList.add('gone'); setTimeout(function () { p.el.remove(); }, 650); return; }
    p.el.classList.add('bye'); setTimeout(function () { p.el.remove(); }, 260);
    Snd.unpop();
    changed();
  }
  function clearTimers() { timers.forEach(clearTimeout); timers = []; }
  function changed() {
    if (state === 'done') return;
    clearTimers();
    pts.forEach(function (p) { p.el.classList.remove('count'); });
    if (pts.size >= need()) {
      state = 'wait';
      pts.forEach(function (p) { void p.el.offsetWidth; p.el.classList.add('count'); });
      setMsg('');
      timers.push(setTimeout(function () { Snd.beep(520); vib(15); }, 1000));
      timers.push(setTimeout(function () { Snd.beep(620); vib(15); }, 2000));
      timers.push(setTimeout(choose, 3000));
    } else { state = 'idle'; idleMsg(); }
  }
  function choose() {
    clearTimers();
    state = 'done';
    var arr = Array.from(pts.values()), zr = zone.getBoundingClientRect();
    arr.forEach(function (p) { p.el.classList.remove('count'); });
    var again = isTouch && !arr.every(function (p) { return p.mouse; }) ? 'Levez les doigts pour rejouer' : 'Clique pour rejouer';
    if (opt.m === 'eq') {
      var k = Math.min(opt.n, arr.length), sh = shuffle(arr);
      var order = shuffle(TEAMC).slice(0, k);
      sh.forEach(function (p, i) {
        var c = order[i % k];
        p.color = c; p.el.style.setProperty('--fc', c);
        p.el.innerHTML += '<span class="num">' + (i % k + 1) + '</span>';
        setTimeout(function () { p.el.classList.add('team'); }, i * 90);
      });
      setMsg('<b>Équipes formées !</b><div class="legend">' + order.map(function (c, i) { return '<i style="background:' + c + '">Équipe ' + (i + 1) + '</i>'; }).join('') + '</div><span>' + again + '</span>', 'result');
      Snd.win(); vib([40, 40, 40, 40, 100]);
      Confetti.burst(zr.left + zr.width / 2, zr.top + zr.height / 2, 120, order.concat(['#fff']), 0.9);
      return;
    }
    var n = opt.m === 'n' ? Math.min(opt.n, arr.length - 1) : 1;
    var winners = shuffle(arr).slice(0, n);
    arr.forEach(function (p) { p.el.classList.add(winners.indexOf(p) >= 0 ? 'win' : 'lose'); });
    var w0 = winners[0];
    flashEl = document.createElement('div'); flashEl.className = 'flash';
    flashEl.style.setProperty('--x', w0.x + 'px'); flashEl.style.setProperty('--y', w0.y + 'px'); flashEl.style.setProperty('--fc', w0.color);
    zone.insertBefore(flashEl, zone.firstChild);
    setMsg('<b>' + (n === 1 ? pick(['C’est toi qui commences !', 'À toi de jouer !', 'L’élu, c’est toi !']) : 'Les ' + n + ' élus sont là !') + '</b><span>' + again + '</span>', 'result');
    Snd.win(); vib([60, 40, 140]);
    winners.forEach(function (p) { Confetti.burst(zr.left + p.x, zr.top + p.y, 80, [p.color, '#fff', '#f472b6'], 0.8); });
  }
  function reset() {
    clearTimers();
    pts.forEach(function (p) { p.el.remove(); }); pts.clear();
    $$('.finger', zone).forEach(function (e) { e.remove(); });
    if (flashEl) { flashEl.remove(); flashEl = null; }
    state = 'idle'; idleMsg();
  }
  function pos(e) { var r = zone.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }

  zone.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    var p = pos(e);
    if (e.pointerType === 'mouse') {
      if (e.button !== 0) return;
      if (state === 'done') { reset(); return; }
      var hit = null;
      pts.forEach(function (q, id) { if (q.mouse && Math.hypot(q.x - p.x, q.y - p.y) < 52) hit = id; });
      if (hit != null) { remove(hit); return; }
      if (pts.size >= 12) { toast('12 joueurs max !'); return; }
      add('m' + uid(), p.x, p.y, true);
      return;
    }
    isTouch = true;
    if (state === 'done') return;
    if (pts.size >= 12) return;
    try { zone.setPointerCapture(e.pointerId); } catch (err) {}
    add(e.pointerId, p.x, p.y, false);
  });
  zone.addEventListener('pointermove', function (e) {
    var q = pts.get(e.pointerId); if (!q) return;
    var p = pos(e); q.x = p.x; q.y = p.y; place(q);
  });
  function up(e) {
    if (e.pointerType === 'mouse' || !pts.has(e.pointerId)) return;
    remove(e.pointerId);
    if (state === 'done') {
      var touchLeft = Array.from(pts.values()).some(function (p) { return !p.mouse; });
      if (!touchLeft) setTimeout(function () { if (state === 'done' && !Array.from(pts.values()).some(function (p) { return !p.mouse; })) reset(); }, 1100);
    }
  }
  zone.addEventListener('pointerup', up);
  zone.addEventListener('pointercancel', up);
  zone.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  zone.addEventListener('touchstart', function (e) { e.preventDefault(); }, { passive: false });

  $('#dg-mode').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    opt.m = b.dataset.v;
    if (opt.m === 'eq' && opt.n < 2) opt.n = 2;
    store.set('doigtsOpt', opt); Snd.click(); refreshBar(); reset();
  });
  $('#dg-step').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    opt.n = Math.max(opt.m === 'eq' ? 2 : 1, Math.min(opt.m === 'eq' ? 5 : 8, opt.n + (+b.dataset.d)));
    store.set('doigtsOpt', opt); Snd.click(); vib(5); refreshBar(); if (state !== 'done') changed();
  });
  refreshBar(); idleMsg();
  onShow.doigts = function () { if (state !== 'done') idleMsg(); };
  return {
    demo: function () {
      var r = zone.getBoundingClientRect(), W = r.width, H = r.height;
      [[0.25, 0.45], [0.62, 0.3], [0.78, 0.66], [0.4, 0.75], [0.5, 0.52]].forEach(function (c, i) { add('d' + i, c[0] * W, c[1] * H, false); });
      if (RESULT) setTimeout(choose, 300);
    }
  };
})();

/* =========================================================
   5. DÉS & NOMBRE
   ========================================================= */
var Dice = (function () {
  var area = $('#dice-area'), tot = $('#dice-total'), btn = $('#btn-des');
  var type = store.get('deType', 'd6'), n = store.get('deN', 2), rolling = false, rots = [];
  if (params.get('de') === 'd20') type = 'd20';
  if (type !== 'd6' && type !== 'd20') type = 'd6';
  n = Math.max(1, Math.min(6, n | 0 || 2));
  var PIPS = { 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  var TILT = ' rotateX(-16deg) rotateY(14deg)';
  var SHOW = { 1: [0, 0], 2: [-90, 0], 3: [0, -90], 4: [0, 90], 5: [90, 0], 6: [0, 180] };
  function face(v) { var h = ''; for (var i = 0; i < 9; i++) h += '<i' + (PIPS[v].indexOf(i) >= 0 ? ' class="p"' : '') + '></i>'; return '<div class="f f' + v + '">' + h + '</div>'; }
  var D20 = '<svg viewBox="0 0 100 100"><defs><linearGradient id="d20g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7c3aed"/><stop offset="1" stop-color="#be185d"/></linearGradient></defs>' +
    '<polygon class="o" points="50,3 91,26 91,74 50,97 9,74 9,26"/>' +
    '<path class="l" d="M50,3 L50,24 M9,26 L50,24 M91,26 L50,24 M91,26 L74,64 M91,74 L74,64 M50,97 L74,64 M50,97 L26,64 M9,74 L26,64 M9,26 L26,64"/>' +
    '<polygon class="i" points="50,24 74,64 26,64"/><text x="50" y="50">20</text></svg>';
  function build() {
    rots = [];
    var h = '';
    for (var i = 0; i < n; i++) {
      if (type === 'd6') {
        h += '<div class="die-wrap"><div class="die" style="transform:rotateX(' + (-18 - i * 7) + 'deg) rotateY(' + (24 + i * 31) + 'deg)">' + [1, 2, 3, 4, 5, 6].map(face).join('') + '</div></div>';
        rots.push({ x: -18 - i * 7, y: 24 + i * 31 });
      } else h += '<div class="die-wrap d20w"><div class="d20">' + D20 + '</div></div>';
    }
    area.innerHTML = h;
    $$('#de-type button').forEach(function (b) { b.classList.toggle('on', b.dataset.v === type); });
    $('#de-n').textContent = n;
  }
  function roll() {
    if (rolling) return;
    rolling = true; askMotion(); btn.disabled = true;
    var vals = [], wraps = $$('.die-wrap', area), maxDur = 0;
    tot.classList.remove('pop'); tot.innerHTML = '<span>…</span>';
    wraps.forEach(function (w, i) {
      var v = type === 'd6' ? 1 + randInt(6) : 1 + randInt(20);
      vals.push(v);
      var dur = 1150 + randInt(450) + i * 60;
      maxDur = Math.max(maxDur, dur);
      var hop = 60 + randInt(40), side = (rand() - 0.5) * 40;
      var tl = type === 'd6' ? TILT : '';
      w.animate([
        { transform: 'translate(0,0)' + tl, easing: 'cubic-bezier(.2,.7,.4,1)' },
        { transform: 'translate(' + side + 'px,-' + hop + 'px)' + tl, offset: 0.3, easing: 'cubic-bezier(.6,0,.9,.5)' },
        { transform: 'translate(' + side * 0.4 + 'px,0)' + tl, offset: 0.6, easing: 'ease-out' },
        { transform: 'translate(' + side * 0.15 + 'px,-14px)' + tl, offset: 0.75, easing: 'ease-in' },
        { transform: 'translate(0,0)' + tl }
      ], { duration: dur * 0.85 });
      if (type === 'd6') {
        var d = w.firstElementChild, r = rots[i], s = SHOW[v];
        var nx = Math.ceil(r.x / 360) * 360 + 360 * (2 + randInt(2)) + s[0];
        var ny = Math.ceil(r.y / 360) * 360 + 360 * (2 + randInt(2)) + s[1];
        rots[i] = { x: nx, y: ny };
        d.style.transitionDuration = (dur / 1000) + 's';
        d.style.transform = 'rotateX(' + nx + 'deg) rotateY(' + ny + 'deg)';
      } else {
        var dd = w.firstElementChild, txt = $('text', dd);
        dd.classList.remove('crit', 'fail');
        dd.animate([{ transform: 'rotate(0) scale(1)' }, { transform: 'rotate(' + (540 + randInt(360)) + 'deg) scale(.75)', offset: 0.55 }, { transform: 'rotate(720deg) scale(1.15)', offset: 0.85 }, { transform: 'rotate(720deg) scale(1)' }], { duration: dur, easing: 'cubic-bezier(.2,.6,.3,1)' });
        var t0 = performance.now();
        (function flick() {
          var el = performance.now() - t0;
          if (el < dur * 0.8) { txt.textContent = 1 + ((Math.random() * 20) | 0); setTimeout(flick, 50 + el / 18); }
          else { txt.textContent = v; if (v === 20) dd.classList.add('crit'); if (v === 1) dd.classList.add('fail'); }
        })();
      }
    });
    Snd.dice(n); vib([15, 30, 15, 30, 25]);
    setTimeout(function () { show(vals); rolling = false; btn.disabled = false; }, maxDur + 60);
  }
  function show(vals) {
    var sum = vals.reduce(function (a, b) { return a + b; }, 0), extra = '';
    if (type === 'd6' && vals.length >= 2 && vals.every(function (v) { return v === vals[0]; })) {
      extra = vals.length === 2 ? 'Double ' + vals[0] + ' ! 🔥' : vals.length === 3 ? 'Brelan de ' + vals[0] + ' ! 🤯' : 'Tous pareils ?! 🤯';
    }
    if (type === 'd20') {
      if (vals.indexOf(20) >= 0) extra = 'CRITIQUE ! 🎉';
      else if (vals.indexOf(1) >= 0) extra = 'Échec critique 💀';
    }
    tot.innerHTML = (vals.length > 1 ? '<span>Total</span><b>' + sum + '</b><span>' + vals.join(' + ') + '</span>' : '<b>' + sum + '</b>') + (extra ? '<span class="extra">' + extra + '</span>' : '');
    restartClass(tot, 'pop');
    if (extra && extra.indexOf('💀') >= 0) { Snd.fail(); vib([100, 60, 200]); }
    else if (extra) { Snd.win(); var r = area.getBoundingClientRect(); Confetti.burst(r.left + r.width / 2, r.top + r.height / 2, 130); vib([30, 40, 90]); }
    else Snd.small();
  }
  $('#de-type').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b || rolling) return; type = b.dataset.v; store.set('deType', type); Snd.click(); build(); tot.textContent = 'Touche les dés pour lancer'; });
  $('#de-step').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b || rolling) return; n = Math.max(1, Math.min(6, n + (+b.dataset.d))); store.set('deN', n); Snd.click(); vib(5); build(); });
  btn.addEventListener('click', roll);
  area.addEventListener('click', roll);
  area.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); roll(); } });
  document.addEventListener('keydown', function (e) { if (mode === 'des' && e.key === ' ' && !typing()) { e.preventDefault(); roll(); } });
  build();

  /* --- nombre au hasard --- */
  var out = $('#nb-out'), nbBusy = false, hist = [];
  $('#btn-nb').addEventListener('click', function () {
    if (nbBusy) return;
    var a = Math.round(parseFloat($('#nb-min').value)), b = Math.round(parseFloat($('#nb-max').value));
    if (!isFinite(a) || !isFinite(b)) { toast('Mets deux nombres 🙂'); return; }
    if (a > b) { var t = a; a = b; b = t; $('#nb-min').value = a; $('#nb-max').value = b; }
    if (b - a + 1 > 4294967296) { toast('Intervalle trop grand 😵'); return; }
    nbBusy = true;
    var v = a + randInt(b - a + 1), t0 = performance.now(), dur = 900;
    out.classList.remove('pop'); out.classList.add('rolling');
    vib(10);
    (function spin() {
      var el = performance.now() - t0;
      if (el < dur) {
        out.textContent = a + Math.floor(Math.random() * (b - a + 1)); /* défilement visuel */
        Snd.tick();
        setTimeout(spin, 30 + el * el / 9000);
      } else {
        out.textContent = v; out.classList.remove('rolling'); restartClass(out, 'pop');
        Snd.small(); vib(25);
        hist.unshift(v); hist = hist.slice(0, 10);
        $('#nb-histo').innerHTML = hist.slice(1).map(function (x) { return '<span>' + x + '</span>'; }).join('');
        nbBusy = false;
      }
    })();
  });
  return { roll: roll };
})();

/* =========================================================
   6. ORACLE OUI / NON
   ========================================================= */
var Oracle = (function () {
  var orb = $('#orb'), txt = $('#orb-txt'), win = $('.orb-win'), q = $('#or-q'), hist = $('#or-histo'), busy = false;
  var OUI = ['Oui. Fonce, champion.', 'Évidemment. Même mon poisson rouge le sait.', 'Oui, et c’est pas négociable.', 'Les astres disent oui (et ils ont jamais tort).', 'Carrément !', 'Oui, mais fais-le avec style.', '100 % oui. Bon… 97 %.', 'Oui ! Les étoiles applaudissent.', 'Le destin hoche la tête.', 'Oui, et tu me remercieras plus tard.', 'Grave oui.', 'Mes boules de cristal sont formelles : OUI.'];
  var NON = ['Non. Même pas en rêve.', 'Mmmh… non.', 'Les esprits ont ri. C’est non.', 'Non. Et range ta chambre.', 'Négatif, capitaine.', 'Non. Les pigeons sont contre.', 'Non, mais merci d’avoir demandé.', 'Absolument pas. Question suivante.', 'L’orbe a dit non. L’orbe a toujours raison.', 'Nope. Nada. Que dalle.', 'Non, et c’est mieux comme ça.', 'Même un caillou dirait non.'];
  var BOF = ['Repose ta question après un goûter.', 'Mes ondes sont brouillées, réessaie.', 'Peut-être… si tu fais la vaisselle.', 'Flou artistique. Retente.', 'La réponse est dans ton cœur (ou dans le frigo).', 'Pas de réseau dans l’au-delà, rappelle plus tard.', 'Joker ! Pose une autre question.', 'Hmm… demande plutôt à la roue.', 'Ça sent bon, mais rien n’est sûr.'];
  var CAT = [{ l: OUI, c: '#22c55e' }, { l: NON, c: '#f43f5e' }, { l: BOF, c: '#a855f7' }];
  function ask() {
    if (busy) return;
    busy = true; askMotion();
    var question = q.value.trim();
    txt.classList.add('hide'); win.classList.remove('has');
    restartClass(orb, 'shake');
    Snd.orb(); vib([20, 50, 20, 50, 20, 50, 60]);
    setTimeout(function () {
      /* 5 oui, 5 non, 2 peut-être sur 12 */
      var r = randInt(12), cat = r < 5 ? CAT[0] : r < 10 ? CAT[1] : CAT[2];
      var ans = pick(cat.l);
      if (/vaelkor/i.test(question) && randInt(3) === 0) ans = 'vaelkor a toujours raison. Toujours.';
      orb.style.setProperty('--oc', cat.c);
      txt.textContent = ans;
      win.classList.add('has'); txt.classList.remove('hide');
      orb.classList.remove('shake');
      Snd.chime(); vib(30);
      var li = document.createElement('li'); li.style.setProperty('--oc', cat.c);
      li.innerHTML = (question ? '<q>' + esc(question) + '</q>' : '<q>Question mystère</q>') + '<b>' + esc(ans) + '</b>';
      hist.insertBefore(li, hist.firstChild);
      while (hist.children.length > 5) hist.lastChild.remove();
      busy = false;
    }, 1150);
  }
  orb.addEventListener('click', ask);
  orb.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ask(); } });
  $('#btn-orb').addEventListener('click', ask);
  $('#or-form').addEventListener('submit', function (e) { e.preventDefault(); q.blur(); ask(); });
  return { ask: ask, demo: function () { q.value = 'Est-ce que je mérite une pizza ce soir ?'; ask(); } };
})();

/* =========================================================
   PWA (seulement en http/https, jamais en file://)
   ========================================================= */
if (/^https?:$/.test(location.protocol)) {
  var ln = document.createElement('link'); ln.rel = 'manifest'; ln.href = 'manifest.webmanifest'; document.head.appendChild(ln);
  if ('serviceWorker' in navigator) addEventListener('load', function () { navigator.serviceWorker.register('sw.js', { scope: './' }).catch(function () {}); });
  var deferred = null, bi = $('#btn-install');
  addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; bi.hidden = false; });
  bi.addEventListener('click', function () { if (!deferred) return; deferred.prompt(); deferred.userChoice.finally(function () { deferred = null; bi.hidden = true; }); });
  addEventListener('appinstalled', function () { bi.hidden = true; toast('Installé ! 🎉'); });
}

/* =========================================================
   Démarrage
   ========================================================= */
var shared = Wheel.importFromHash();
setMode(shared ? 'roue' : (params.get('mode') || store.get('mode', 'roue')));
if (DEMO || RESULT) {
  setTimeout(function () {
    if (mode === 'roue' && RESULT) Wheel.debugResult();
    else if (mode === 'equipes') Teams.demo();
    else if (mode === 'doigts') Fingers.demo();
    else if (mode === 'des') Dice.roll();
    else if (mode === 'piece') { Coin.demo(); Coin.flip(); }
    else if (mode === 'oracle') Oracle.demo();
  }, 300);
}
})();
