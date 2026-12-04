/* Les Allumés — commandes : clavier (AZERTY/QWERTY via les codes physiques), souris, manette, tactile. */
(function (root) {
  'use strict';
  var AL = root.AL = root.AL || {};

  AL.creerControles = function (opts) {
    var C = { tactile: false, souris: false, actif: false };
    var touches = {}, cpt = { j: 0, f: 0, k: 0, x: 0, e: 0 }, emoteIdx = 0, tirTenu = false, face = 1, dernierMouv = 0;
    var mx = 0, my = 0, sourisT = -1e9;
    var pad = { prec: {} };
    var tj = { id: null, ox: 0, oy: 0, dx: 0, dy: 0, mag: 0 }, tBoutons = {};

    var SAUT = ['Space', 'KeyW', 'ArrowUp'], TIR = ['KeyJ', 'KeyF', 'KeyX', 'Enter', 'NumpadEnter'], LANCE = ['KeyK', 'KeyG', 'KeyC', 'ShiftRight'];
    var DASH = ['ShiftLeft', 'KeyL'], GARDE = ['KeyR', 'KeyI', 'KeyV'], EMOTE = ['KeyT'];
    var CHIFFRES = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6'];
    var JEU = SAUT.concat(TIR, LANCE, DASH, GARDE, EMOTE, ['KeyA', 'KeyD', 'KeyS', 'ArrowLeft', 'ArrowRight', 'ArrowDown']);
    C.vibre = function (ms) {
      if (C.vibrations === false || !navigator.vibrate || !C.tactile) return;
      if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
      try { navigator.vibrate(ms); } catch (e) { /* */ }
    };
    function k() { for (var i = 0; i < arguments.length; i++) if (touches[arguments[i]]) return true; return false; }

    root.addEventListener('keydown', function (e) {
      if (!C.actif) return;
      if (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
      if (JEU.indexOf(e.code) >= 0) e.preventDefault();
      if (e.repeat) return;
      touches[e.code] = true;
      if (SAUT.indexOf(e.code) >= 0) cpt.j++;
      if (TIR.indexOf(e.code) >= 0) cpt.f++;
      if (LANCE.indexOf(e.code) >= 0) cpt.k++;
      if (DASH.indexOf(e.code) >= 0) cpt.x++;
      if (EMOTE.indexOf(e.code) >= 0) { emoteIdx = (emoteIdx + 1) % 6; cpt.e++; }
      var ci = CHIFFRES.indexOf(e.code); if (ci >= 0) { emoteIdx = ci; cpt.e++; }
      sourisT = sourisT > Date.now() - 1500 ? sourisT : -1e9;
    });
    root.addEventListener('keyup', function (e) { touches[e.code] = false; });
    root.addEventListener('blur', function () { touches = {}; tirTenu = false; });

    var cv = opts.canvas;
    cv.addEventListener('mousemove', function (e) { mx = e.clientX; my = e.clientY; sourisT = Date.now(); C.souris = true; });
    cv.addEventListener('mousedown', function (e) {
      if (!C.actif) return;
      mx = e.clientX; my = e.clientY; sourisT = Date.now();
      if (e.button === 0) { cpt.f++; tirTenu = true; }
      else if (e.button === 2) cpt.k++;
      e.preventDefault();
    });
    root.addEventListener('mouseup', function (e) { if (e.button === 0) tirTenu = false; });
    cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    /* ---------- tactile ---------- */
    var zone = opts.zoneTactile;
    if (zone) {
      var stick = zone.querySelector('.stick'), bouton = zone.querySelector('.stick i');
      zone.querySelectorAll('[data-b]').forEach(function (b) {
        var nom = b.getAttribute('data-b');
        b.addEventListener('touchstart', function (e) {
          e.preventDefault(); C.tactile = true;
          tBoutons[nom] = (tBoutons[nom] || 0) + 1;
          if (nom === 'saut') cpt.j++; else if (nom === 'tir') { cpt.f++; tirTenu = true; } else if (nom === 'lance') cpt.k++;
          else if (nom === 'dash') cpt.x++; else if (nom === 'emote') { emoteIdx = (emoteIdx + 1) % 6; cpt.e++; }
          b.classList.add('appui');
          C.vibre(8);
        }, { passive: false });
        var fin = function (e) { e.preventDefault(); tBoutons[nom] = 0; if (nom === 'tir') tirTenu = false; b.classList.remove('appui'); };
        b.addEventListener('touchend', fin, { passive: false });
        b.addEventListener('touchcancel', fin, { passive: false });
      });
      var gauche = zone.querySelector('.zone-stick');
      gauche.addEventListener('touchstart', function (e) {
        e.preventDefault(); C.tactile = true;
        if (tj.id !== null) return;
        var t = e.changedTouches[0];
        tj.id = t.identifier; tj.ox = t.clientX; tj.oy = t.clientY; tj.dx = tj.dy = tj.mag = 0;
        stick.style.left = t.clientX + 'px'; stick.style.top = t.clientY + 'px'; stick.classList.add('actif');
        bouton.style.transform = 'translate(-50%,-50%)';
      }, { passive: false });
      gauche.addEventListener('touchmove', function (e) {
        e.preventDefault();
        for (var i = 0; i < e.changedTouches.length; i++) {
          var t = e.changedTouches[i];
          if (t.identifier !== tj.id) continue;
          var dx = t.clientX - tj.ox, dy = t.clientY - tj.oy, d = Math.hypot(dx, dy), R = 55;
          if (d > R) { tj.ox += dx / d * (d - R); tj.oy += dy / d * (d - R); dx = t.clientX - tj.ox; dy = t.clientY - tj.oy; d = R; stick.style.left = tj.ox + 'px'; stick.style.top = tj.oy + 'px'; }
          tj.dx = dx / R; tj.dy = dy / R; tj.mag = d / R;
          bouton.style.transform = 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + dy + 'px))';
        }
      }, { passive: false });
      var finStick = function (e) {
        for (var i = 0; i < e.changedTouches.length; i++) if (e.changedTouches[i].identifier === tj.id) { tj.id = null; tj.dx = tj.dy = tj.mag = 0; stick.classList.remove('actif'); }
      };
      gauche.addEventListener('touchend', finStick);
      gauche.addEventListener('touchcancel', finStick);
    }

    /* ---------- lecture (appelée à chaque tick de 1/60 s) ---------- */
    C.lire = function () {
      var g = k('KeyA', 'ArrowLeft'), d = k('KeyD', 'ArrowRight'), h = k('KeyW', 'ArrowUp'), b = k('KeyS', 'ArrowDown'), s = k('Space', 'KeyW', 'ArrowUp');
      var fh = tirTenu || k('KeyJ', 'KeyF', 'KeyX', 'Enter');
      var gd = k('KeyR', 'KeyI', 'KeyV') || !!tBoutons.garde;
      var ax = 0, ay = 0, viseeLibre = false;
      // manette
      var pads = navigator.getGamepads ? navigator.getGamepads() : [];
      for (var i = 0; pads && i < pads.length; i++) {
        var p = pads[i]; if (!p || !p.connected) continue;
        var bt = function (n) { return p.buttons[n] && p.buttons[n].pressed; };
        var lx = p.axes[0] || 0, ly = p.axes[1] || 0, rx = p.axes[2] || 0, ry = p.axes[3] || 0;
        if (lx < -0.35 || bt(14)) g = true;
        if (lx > 0.35 || bt(15)) d = true;
        if (ly > 0.6 || bt(13)) b = true;
        if (ly < -0.6 || bt(12)) h = true;
        var etat = { j: bt(0), f: bt(2) || bt(7), k: bt(1), x: bt(5), e: bt(3) };
        if (etat.j && !pad.prec.j) cpt.j++;
        if (etat.f && !pad.prec.f) cpt.f++;
        if (etat.k && !pad.prec.k) cpt.k++;
        if (etat.x && !pad.prec.x) cpt.x++;
        if (etat.e && !pad.prec.e) { emoteIdx = (emoteIdx + 1) % 6; cpt.e++; }
        pad.prec = etat;
        if (etat.j) s = true;
        if (etat.f) fh = true;
        if (bt(4) || bt(6)) gd = true;
        if (Math.hypot(rx, ry) > 0.45) { ax = rx; ay = ry; viseeLibre = true; }
        else if (Math.hypot(lx, ly) > 0.45) { ax = lx; ay = ly; viseeLibre = true; }
        break;
      }
      // tactile
      if (tj.mag > 0.3) {
        if (tj.dx < -0.3) g = true;
        if (tj.dx > 0.3) d = true;
        if (tj.dy > 0.7) b = true;
        if (tj.mag > 0.45) { ax = tj.dx; ay = tj.dy; viseeLibre = true; }
      }
      if (tBoutons.saut) s = true;
      if (g && !d) face = -1; else if (d && !g) face = 1;
      var a;
      if (viseeLibre) { a = Math.atan2(ay, ax); if (Math.abs(ax) > 0.2) face = ax > 0 ? 1 : -1; }
      else if (Date.now() - sourisT < 4000 && opts.posMoi) {
        var pm = opts.posMoi();
        if (pm) { a = Math.atan2(my - pm.y, mx - pm.x); face = Math.cos(a) >= 0 ? 1 : -1; }
      }
      if (a === undefined) {
        var hx = (d ? 1 : 0) - (g ? 1 : 0);
        if (h) a = hx ? (face > 0 ? -Math.PI / 4 : -Math.PI * 3 / 4) : -Math.PI / 2 + face * 0.02;
        else if (b) a = hx ? (face > 0 ? Math.PI / 4 : Math.PI * 3 / 4) : Math.PI / 2 - face * 0.02;
        else a = face > 0 ? 0 : Math.PI;
      }
      return { g: g ? 1 : 0, d: d ? 1 : 0, h: h ? 1 : 0, b: b ? 1 : 0, s: s ? 1 : 0, a: a, j: cpt.j, f: cpt.f, k: cpt.k, x: cpt.x, e: cpt.e, ei: emoteIdx, fh: fh ? 1 : 0, gd: gd ? 1 : 0 };
    };
    C.vider = function () { touches = {}; tirTenu = false; tBoutons = {}; };
    return C;
  };

  /* encodage compact pour le réseau */
  AL.codeInp = function (i, sq) {
    return { t: 'i', sq: sq, b: i.g | (i.d << 1) | (i.h << 2) | (i.b << 3) | (i.s << 4) | (i.fh << 5) | ((i.gd | 0) << 6), a: Math.round(i.a * 100), j: i.j & 0xffff, f: i.f & 0xffff, k: i.k & 0xffff, x: (i.x | 0) & 0xffff, e: (i.e | 0) & 0xffff, ei: i.ei | 0 };
  };
  AL.decodeInp = function (m) {
    var b = m.b | 0;
    var a = +m.a / 100; if (!isFinite(a)) a = 0;
    return { g: b & 1, d: (b >> 1) & 1, h: (b >> 2) & 1, b: (b >> 3) & 1, s: (b >> 4) & 1, fh: (b >> 5) & 1, gd: (b >> 6) & 1, a: a, j: m.j | 0, f: m.f | 0, k: m.k | 0, x: m.x | 0, e: m.e | 0, ei: Math.max(0, Math.min(5, m.ei | 0)), sq: m.sq | 0 };
  };
})(typeof window !== 'undefined' ? window : this);
