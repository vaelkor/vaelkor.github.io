/* Graphix · graphe2d.js — traceur 2D (canvas) : grille adaptative, zoom/déplacement fluides,
   discontinuités, courbes implicites, inéquations, points remarquables, mode « suivre ». */
(function (G) {
'use strict';
var M = G.Moteur, UI = G.UI;
var COULEURS = ['#a855f7', '#f472b6', '#22d3ee', '#facc15', '#4ade80', '#fb923c', '#60a5fa', '#f87171'];
var DPR = function () { return Math.min(window.devicePixelRatio || 1, 2.5); };

function pasGrille(pxParUnite, cible) {
  var brut = cible / pxParUnite, p = Math.pow(10, Math.floor(Math.log10(brut))), m = brut / p;
  var k = m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10;
  return { pas: k * p, sous: k === 2 ? k * p / 4 : k * p / 5 };
}
function etiquette(v, pas) {
  if (Math.abs(v) < pas * 1e-6) return '0';
  var a = Math.abs(v);
  if (a >= 1e6 || a < 1e-4) {
    var e = Math.floor(Math.log10(a)), m = v / Math.pow(10, e);
    var ms = M.nombre(Number(m.toPrecision(3)));
    return (ms === '1' ? '' : ms === '−1' ? '−' : ms + '·') + '10' + M.exposant(e);
  }
  return M.nombre(Number(v.toPrecision(10)), { chiffres: 8 });
}
function rgba(hex, a) { var n = parseInt(hex.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; }

/* ===================== Le traceur ===================== */
function Graphe(canvas, opts) {
  var self = this;
  this.cv = canvas; this.ctx = canvas.getContext('2d'); this.o = opts || {};
  this.vue = { cx: 0, cy: 0, sx: 40, sy: 40 };
  this.courbes = []; this.implicites = []; this.pointsU = []; this.marques = []; this.speciaux = [];
  this.voirSpeciaux = true; this.suivi = false; this.trace = null; this.sel = null;
  this.version = 0; this.w = 0; this.h = 0; this.cache = {};
  this.pointeurs = new Map(); this.vel = null; this.anim = null; this.raf = 0; this.dernierT = 0;
  this.carte = document.createElement('div'); this.carte.className = 'carte-pt'; this.carte.hidden = true;
  canvas.parentElement.appendChild(this.carte);
  this.carte.addEventListener('click', function (e) { if (e.target.closest('.fermer')) { self.sel = null; self.majCarte(); self.demander(); } });
  if (this.o.interactif !== false) this.brancher();
  if (window.ResizeObserver) new ResizeObserver(function () { self.redim(); }).observe(canvas.parentElement);
  else window.addEventListener('resize', function () { self.redim(); });
  this.redim();
}
var GP = Graphe.prototype;
GP.X = function (x) { return this.w / 2 + (x - this.vue.cx) * this.vue.sx; };
GP.Y = function (y) { return this.h / 2 - (y - this.vue.cy) * this.vue.sy; };
GP.iX = function (px) { return this.vue.cx + (px - this.w / 2) / this.vue.sx; };
GP.iY = function (py) { return this.vue.cy - (py - this.h / 2) / this.vue.sy; };
GP.redim = function () {
  var r = this.cv.getBoundingClientRect(), d = DPR();
  if (!r.width || !r.height) return;
  var neuf = !this.w;
  this.w = r.width; this.h = r.height;
  this.cv.width = Math.round(r.width * d); this.cv.height = Math.round(r.height * d);
  if (neuf && this.onPret) this.onPret();
  this.analyserBientot();
  this.demander();
};
GP.demander = function () {
  var self = this;
  if (!this.raf) this.raf = requestAnimationFrame(function (t) { self.raf = 0; self.dessiner(t); });
};
GP.definir = function (d) {
  this.courbes = d.courbes || []; this.implicites = d.implicites || []; this.pointsU = d.points || [];
  if (d.marques) this.marques = d.marques;
  this.donneesChangees(true);
};
GP.donneesChangees = function (immediat) {
  this.version++;
  var now = performance.now();
  if (immediat || now - (this._derAna || 0) > 160) { this._derAna = now; this.analyser(); }
  else this.analyserBientot();
  this.demander();
};
GP.analyserBientot = function () {
  var self = this;
  clearTimeout(this._ta);
  this._ta = setTimeout(function () { self._derAna = performance.now(); self.analyser(); }, 140);
};
GP.cadrer = function (x0, x1, y0, y1, anime) {
  if (!this.w) { this._cadre = [x0, x1, y0, y1]; return; }
  var v = { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, sx: this.w / (x1 - x0), sy: this.h / (y1 - y0) };
  if (anime) this.animerVers(v); else { this.vue = v; this.analyserBientot(); this.demander(); }
};
GP.orthonorme = function (demiLargeur, anime) {
  var s = Math.min(this.w, this.h) / (2 * demiLargeur);
  var v = { cx: 0, cy: 0, sx: s, sy: s };
  if (anime) this.animerVers(v); else { this.vue = v; this.demander(); }
};
GP.animerVers = function (v) {
  this.vel = null;
  this.anim = { de: Object.assign({}, this.vue), vers: v, t0: performance.now(), dur: 380 };
  this.demander();
};
GP.zoomer = function (k, px, py, anime) {
  px = px === undefined ? this.w / 2 : px; py = py === undefined ? this.h / 2 : py;
  var wx = this.iX(px), wy = this.iY(py);
  var sx = this.vue.sx * k, sy = this.vue.sy * k;
  sx = Math.max(1e-6, Math.min(1e9, sx)); sy = Math.max(1e-6, Math.min(1e9, sy));
  var v = { sx: sx, sy: sy, cx: wx - (px - this.w / 2) / sx, cy: wy + (py - this.h / 2) / sy };
  if (anime) this.animerVers(v); else { this.vue = v; this.analyserBientot(); this.demander(); }
};

/* ---------- interactions ---------- */
GP.brancher = function () {
  var self = this, cv = this.cv;
  cv.style.touchAction = 'none';
  cv.addEventListener('pointerdown', function (e) {
    cv.setPointerCapture(e.pointerId);
    self.pointeurs.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
    self.vel = null; self.anim = null;
    if (self.pointeurs.size === 1) {
      self.debut = { x: e.offsetX, y: e.offsetY, cx: self.vue.cx, cy: self.vue.cy, t: performance.now(), type: e.pointerType };
      self.histo = [{ x: e.offsetX, y: e.offsetY, t: performance.now() }];
      self.modeSuivi = (self.suivi && e.pointerType !== 'mouse');
      if (self.modeSuivi) { self.trace = null; self.majTrace(e.offsetX, e.offsetY, true); }
    } else { self.pinch = null; self.modeSuivi = false; }
    self.demander();
  });
  cv.addEventListener('pointermove', function (e) {
    var p = self.pointeurs.get(e.pointerId);
    if (!p) {
      if (e.pointerType === 'mouse') { self.majTrace(e.offsetX, e.offsetY, false); self.demander(); }
      return;
    }
    p.x = e.offsetX; p.y = e.offsetY;
    if (self.pointeurs.size >= 2) {
      var ps = Array.from(self.pointeurs.values()).slice(0, 2);
      var d = Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y), m = { x: (ps[0].x + ps[1].x) / 2, y: (ps[0].y + ps[1].y) / 2 };
      if (self.pinch && d > 10) {
        var k = d / self.pinch.d, wx = self.iX(self.pinch.m.x), wy = self.iY(self.pinch.m.y);
        self.vue.sx = Math.max(1e-6, Math.min(1e9, self.vue.sx * k)); self.vue.sy = Math.max(1e-6, Math.min(1e9, self.vue.sy * k));
        self.vue.cx = wx - (m.x - self.w / 2) / self.vue.sx; self.vue.cy = wy + (m.y - self.h / 2) / self.vue.sy;
      }
      self.pinch = { d: d, m: m };
      self.trace = null; self.analyserBientot(); self.demander();
      return;
    }
    if (self.modeSuivi) { self.majTrace(e.offsetX, e.offsetY, true); self.demander(); return; }
    var b = self.debut; if (!b) return;
    self.vue.cx = b.cx - (e.offsetX - b.x) / self.vue.sx;
    self.vue.cy = b.cy + (e.offsetY - b.y) / self.vue.sy;
    self.histo.push({ x: e.offsetX, y: e.offsetY, t: performance.now() });
    if (self.histo.length > 8) self.histo.shift();
    if (e.pointerType === 'mouse') self.majTrace(e.offsetX, e.offsetY, false);
    self.analyserBientot(); self.demander();
  });
  function fin(e) {
    if (!self.pointeurs.has(e.pointerId)) return;
    self.pointeurs.delete(e.pointerId);
    if (self.pointeurs.size === 1) { var r = Array.from(self.pointeurs.values())[0]; self.debut = { x: r.x, y: r.y, cx: self.vue.cx, cy: self.vue.cy, t: 0 }; self.histo = []; self.pinch = null; return; }
    if (self.pointeurs.size) return;
    var b = self.debut; self.debut = null; self.pinch = null;
    if (!b) return;
    var bouge = Math.hypot(e.offsetX - b.x, e.offsetY - b.y);
    if (bouge < 7 && b.t && performance.now() - b.t < 500) { self.clic(e.offsetX, e.offsetY, e.pointerType); }
    else if (!self.modeSuivi && self.histo && self.histo.length > 1) {
      var h = self.histo, a = h[0], z = h[h.length - 1], dt = z.t - a.t;
      if (dt > 0 && performance.now() - z.t < 80) { self.vel = { x: (z.x - a.x) / dt, y: (z.y - a.y) / dt }; if (Math.hypot(self.vel.x, self.vel.y) < 0.15) self.vel = null; }
    }
    if (self.modeSuivi && e.pointerType !== 'mouse') { /* on garde le point affiché */ }
    self.modeSuivi = false;
    self.analyserBientot(); self.demander();
  }
  cv.addEventListener('pointerup', fin);
  cv.addEventListener('pointercancel', fin);
  cv.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse' && !self.pointeurs.size) { self.trace = null; self.demander(); } });
  cv.addEventListener('wheel', function (e) {
    e.preventDefault();
    var dy = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1);
    var k = Math.exp(-dy * 0.0016);
    var px = e.offsetX, py = e.offsetY, wx = self.iX(px), wy = self.iY(py);
    if (!e.altKey) self.vue.sx = Math.max(1e-6, Math.min(1e9, self.vue.sx * k));
    if (!e.shiftKey) self.vue.sy = Math.max(1e-6, Math.min(1e9, self.vue.sy * k));
    self.vue.cx = wx - (px - self.w / 2) / self.vue.sx; self.vue.cy = wy + (py - self.h / 2) / self.vue.sy;
    self.anim = null; self.vel = null;
    self.majTrace(px, py, false);
    self.analyserBientot(); self.demander();
  }, { passive: false });
  cv.addEventListener('dblclick', function (e) { self.zoomer(2, e.offsetX, e.offsetY, true); });
};
GP.clic = function (px, py) {
  var best = null, bd = 22;
  var tous = this.voirSpeciaux ? this.speciaux.concat(this.marques) : this.marques;
  for (var i = 0; i < tous.length; i++) {
    var p = tous[i], d = Math.hypot(this.X(p.x) - px, this.Y(p.y) - py);
    if (d < bd) { bd = d; best = p; }
  }
  this.sel = best;
  this.majCarte();
  this.demander();
};
GP.majTrace = function (px, py, collant) {
  if (this.o.trace === false) return;
  var x = this.iX(px), best = null, bd = collant ? Infinity : 46;
  for (var i = 0; i < this.courbes.length; i++) {
    var c = this.courbes[i]; if (c.visible === false) continue;
    if (collant && this.trace && this.trace.c !== c && this._collee) continue;
    var y = c.f(x); if (!isFinite(y)) continue;
    var d = Math.abs(this.Y(y) - py);
    if (d < bd) { bd = d; best = { c: c, x: x, y: y }; }
  }
  if (collant) { if (best) this._collee = true; } else this._collee = false;
  this.trace = best;
};

/* ---------- analyse : racines, extremums, intersections ---------- */
GP.analyser = function () {
  this.speciaux = [];
  if (!this.o.analyse || !this.w) { this.majCarte(); return; }
  var x0 = this.iX(0), x1 = this.iX(this.w), y0 = this.iY(this.h), y1 = this.iY(0), N = Math.round(Math.min(900, Math.max(320, this.w * 0.75)));
  var out = [], cs = this.courbes.filter(function (c) { return c.visible !== false && c.f; });
  var t0 = performance.now();
  cs.forEach(function (c) {
    M.racines(c.f, x0, x1, N).forEach(function (x) { out.push({ type: 'racine', x: x, y: 0, c: c }); });
    M.extremums(c.f, x0, x1, N).forEach(function (p) { out.push({ type: p.type, x: p.x, y: p.y, c: c }); });
    if (x0 < 0 && x1 > 0) { var y = c.f(0); if (isFinite(y) && Math.abs(y) > 1e-12) out.push({ type: 'oy', x: 0, y: y, c: c }); }
  });
  for (var i = 0; i < cs.length && performance.now() - t0 < 120; i++) for (var j = i + 1; j < cs.length; j++) {
    var a = cs[i], b = cs[j];
    M.racines(function (x) { return a.f(x) - b.f(x); }, x0, x1, N).forEach(function (x) { var y = a.f(x); if (isFinite(y)) out.push({ type: 'inter', x: x, y: y, c: a, c2: b }); });
  }
  var my = (y1 - y0) * 0.02;
  this.speciaux = out.filter(function (p) { return p.y >= y0 - my && p.y <= y1 + my; });
  if (this.speciaux.length > 160) this.speciaux = this.speciaux.filter(function (p) { return p.type !== 'oy' && p.type !== 'max' && p.type !== 'min'; }).slice(0, 160);
  /* on garde la sélection si le point existe encore (il peut avoir bougé avec un curseur) */
  if (this.sel && this.sel.type !== 'marque') {
    var s = this.sel, nv = null, bd = Infinity;
    this.speciaux.forEach(function (p) { if (p.type === s.type && p.c && s.c && p.c.id === s.c.id && (!s.c2 || (p.c2 && p.c2.id === s.c2.id))) { var d = Math.abs(p.x - s.x); if (d < bd) { bd = d; nv = p; } } });
    this.sel = (nv && bd < (x1 - x0) * 0.05) ? nv : null;
  }
  this.majCarte();
  this.demander();
};
function ligneVal(nom, v, tol) {
  var rec = M.reconnaitre(v, tol);
  return '<div class="cp-l"><i>' + nom + '</i> = ' + (rec ? rec.html + ' <span class="approx">≈ ' + M.nombre(v) + '</span>' : M.nombre(v, { chiffres: 10 })) + '</div>';
}
GP.majCarte = function () {
  var p = this.sel, c = this.carte;
  if (!p) { c.hidden = true; return; }
  var t = '', nm = p.c ? '<b style="color:' + p.c.couleur + '">' + UI.echap(p.c.nom) + '</b>' : '';
  var tol = (p.type === 'max' || p.type === 'min') ? 2e-8 : 1e-9;
  if (p.type === 'racine') t = 'Racine de ' + nm + ' (la courbe coupe l’axe des x)';
  else if (p.type === 'max') t = 'Maximum local de ' + nm;
  else if (p.type === 'min') t = 'Minimum local de ' + nm;
  else if (p.type === 'inter') t = 'Intersection de ' + nm + ' et <b style="color:' + p.c2.couleur + '">' + UI.echap(p.c2.nom) + '</b>';
  else if (p.type === 'oy') t = nm + ' coupe l’axe des y';
  else t = p.titre || 'Point';
  c.innerHTML = '<button class="fermer" aria-label="Fermer">×</button><div class="cp-t">' + t + '</div>' +
    (p.type === 'oy' ? '' : ligneVal('x', p.x, tol)) + (p.type === 'racine' ? '<div class="cp-l"><i>y</i> = 0</div>' : ligneVal('y', p.y, tol));
  c.hidden = false;
};

/* ---------- dessin ---------- */
GP.dessiner = function (t) {
  if (!this.w) return;
  var dt = Math.min(50, t - (this.dernierT || t)); this.dernierT = t;
  var encore = false;
  if (this.anim) {
    var a = this.anim, k = Math.min(1, (performance.now() - a.t0) / a.dur), e = 1 - Math.pow(1 - k, 3);
    var ls = function (u, v) { return Math.exp(Math.log(u) + (Math.log(v) - Math.log(u)) * e); };
    this.vue = { cx: a.de.cx + (a.vers.cx - a.de.cx) * e, cy: a.de.cy + (a.vers.cy - a.de.cy) * e, sx: ls(a.de.sx, a.vers.sx), sy: ls(a.de.sy, a.vers.sy) };
    if (k >= 1) { this.anim = null; this.analyserBientot(); } else encore = true;
  }
  if (this.vel) {
    this.vue.cx -= this.vel.x * dt / this.vue.sx; this.vue.cy += this.vel.y * dt / this.vue.sy;
    var f = Math.pow(0.93, dt / 16); this.vel.x *= f; this.vel.y *= f;
    if (Math.hypot(this.vel.x, this.vel.y) < 0.02) { this.vel = null; this.analyserBientot(); } else encore = true;
  }
  var ctx = this.ctx, d = DPR();
  ctx.setTransform(this.cv.width / this.w, 0, 0, this.cv.height / this.h, 0, 0);
  ctx.clearRect(0, 0, this.w, this.h);
  void d;
  this.dessinerInegalites(ctx);
  this.dessinerGrille(ctx);
  this.dessinerImplicites(ctx);
  if (this.dessinerCourbes(ctx)) encore = true;
  this.dessinerPoints(ctx);
  this.dessinerTrace(ctx);
  if (encore) this.demander();
};
GP.dessinerGrille = function (ctx) {
  var w = this.w, h = this.h, v = this.vue;
  var gx = pasGrille(v.sx, 86), gy = pasGrille(v.sy, 86);
  var x0 = this.iX(0), x1 = this.iX(w), y0 = this.iY(h), y1 = this.iY(0), i, x, y, px, py;
  ctx.lineWidth = 1;
  /* sous-graduations */
  ctx.strokeStyle = 'rgba(168,85,247,.07)'; ctx.beginPath();
  for (i = Math.ceil(x0 / gx.sous); i * gx.sous <= x1; i++) { px = Math.round(this.X(i * gx.sous)) + 0.5; ctx.moveTo(px, 0); ctx.lineTo(px, h); }
  for (i = Math.ceil(y0 / gy.sous); i * gy.sous <= y1; i++) { py = Math.round(this.Y(i * gy.sous)) + 0.5; ctx.moveTo(0, py); ctx.lineTo(w, py); }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(168,85,247,.18)'; ctx.beginPath();
  for (i = Math.ceil(x0 / gx.pas); i * gx.pas <= x1; i++) { px = Math.round(this.X(i * gx.pas)) + 0.5; ctx.moveTo(px, 0); ctx.lineTo(px, h); }
  for (i = Math.ceil(y0 / gy.pas); i * gy.pas <= y1; i++) { py = Math.round(this.Y(i * gy.pas)) + 0.5; ctx.moveTo(0, py); ctx.lineTo(w, py); }
  ctx.stroke();
  /* axes */
  var ax = this.X(0), ay = this.Y(0);
  ctx.strokeStyle = 'rgba(236,230,255,.62)'; ctx.lineWidth = 1.4; ctx.beginPath();
  if (ay >= 0 && ay <= h) { ctx.moveTo(0, ay); ctx.lineTo(w, ay); }
  if (ax >= 0 && ax <= w) { ctx.moveTo(ax, 0); ctx.lineTo(ax, h); }
  ctx.stroke();
  ctx.fillStyle = 'rgba(236,230,255,.62)';
  if (ay >= 0 && ay <= h) { ctx.beginPath(); ctx.moveTo(w, ay); ctx.lineTo(w - 9, ay - 4.5); ctx.lineTo(w - 9, ay + 4.5); ctx.fill(); }
  if (ax >= 0 && ax <= w) { ctx.beginPath(); ctx.moveTo(ax, 0); ctx.lineTo(ax - 4.5, 9); ctx.lineTo(ax + 4.5, 9); ctx.fill(); }
  /* étiquettes */
  var fs = this.o.petit ? 11 : 12;
  ctx.font = '500 ' + fs + 'px system-ui, "Segoe UI", sans-serif';
  ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(10,6,20,.92)'; ctx.fillStyle = 'rgba(214,204,240,.88)';
  var ly = Math.max(4, Math.min(h - fs - 6, ay + 5)), sousAxe = ay + 5 <= h - fs - 6;
  ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  for (i = Math.ceil(x0 / gx.pas); i * gx.pas <= x1; i++) {
    x = i * gx.pas; if (i === 0) continue; px = this.X(x);
    if (px < 14 || px > w - 14) continue;
    var tx = etiquette(x, gx.pas);
    ctx.strokeText(tx, px, sousAxe ? ly : ly); ctx.fillText(tx, px, ly);
  }
  var lx = Math.max(4, Math.min(w - 4, ax - 6)), droite = ax - 6 < 30;
  ctx.textAlign = droite ? 'left' : 'right'; ctx.textBaseline = 'middle';
  if (droite) lx = Math.max(ax + 6, 4);
  if (lx > w - 40) { lx = w - 6; ctx.textAlign = 'right'; }
  for (i = Math.ceil(y0 / gy.pas); i * gy.pas <= y1; i++) {
    y = i * gy.pas; if (i === 0) continue; py = this.Y(y);
    if (py < 12 || py > h - 12) continue;
    var ty = etiquette(y, gy.pas);
    ctx.strokeText(ty, lx, py); ctx.fillText(ty, lx, py);
  }
  if (ax >= 0 && ax <= w && ay >= 0 && ay <= h) { ctx.textAlign = 'right'; ctx.textBaseline = 'top'; ctx.strokeText('0', ax - 5, ay + 5); ctx.fillText('0', ax - 5, ay + 5); }
  ctx.font = 'italic 600 ' + (fs + 2) + 'px system-ui, sans-serif';
  if (ay >= 0 && ay <= h) { ctx.textAlign = 'right'; ctx.textBaseline = 'bottom'; ctx.strokeText('x', w - 6, ay - 6); ctx.fillText('x', w - 6, ay - 6); }
  if (ax >= 0 && ax <= w) { ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.strokeText('y', ax + 8, 4); ctx.fillText('y', ax + 8, 4); }
};
function continu(f, xa, ya, xb, yb, sy) {
  for (var k = 0; k < 34; k++) {
    if (Math.abs(yb - ya) * sy < 2) return true;
    var xm = (xa + xb) / 2, ym = f(xm);
    if (!isFinite(ym)) return false;
    if (Math.abs(ym - ya) > Math.abs(yb - ym)) { xb = xm; yb = ym; } else { xa = xm; ya = ym; }
    if (xb - xa <= 1e-13 * Math.max(1, Math.abs(xa))) return false;
  }
  return false;
}
GP.dessinerCourbes = function (ctx) {
  var w = this.w, h = this.h, now = performance.now(), encore = false, self = this, lim = 5 * h;
  this.courbes.forEach(function (c) {
    if (c.visible === false) return;
    var prog = 1;
    if (c.t0) { prog = Math.min(1, (now - c.t0) / 750); if (prog < 1) encore = true; else c.t0 = 0; }
    prog = 1 - Math.pow(1 - prog, 3);
    var xmaxPx = w * prog + 2, f = c.f, sy = self.vue.sy;
    ctx.beginPath();
    var debut = true, pxv = null, pyv = null, xv = null, yv = null, lab = null, pas = 1;
    for (var px = -2; px <= xmaxPx; px += pas) {
      var x = self.iX(px), y = f(x);
      if (!isFinite(y)) { debut = true; xv = null; continue; }
      var py = self.Y(y);
      if (xv !== null && Math.abs(py - pyv) > 6 && !continu(f, xv, yv, x, y, sy)) debut = true;
      var cy = Math.max(-lim, Math.min(h + lim, py));
      if (debut) { ctx.moveTo(px, cy); debut = false; } else ctx.lineTo(px, cy);
      if (py > 16 && py < h - 10 && px < w - 24 && px > 10) lab = { x: px, y: py };
      xv = x; yv = y; pxv = px; pyv = py;
    }
    var epais = (self.trace && self.trace.c === c) ? 1.35 : 1;
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.strokeStyle = rgba(c.couleur, 0.22); ctx.lineWidth = 7 * epais; ctx.stroke();
    ctx.strokeStyle = c.couleur; ctx.lineWidth = 2.6 * epais; ctx.stroke();
    if (lab && prog >= 1 && c.nom && !self.o.petit) {
      ctx.font = 'italic 700 15px system-ui, sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(10,6,20,.9)'; ctx.strokeText(c.nom, lab.x - 6, lab.y - 6);
      ctx.fillStyle = c.couleur; ctx.fillText(c.nom, lab.x - 6, lab.y - 6);
    }
    void pxv;
  });
  return encore;
};
GP.grilleImplicite = function (F, pas) {
  var nx = Math.ceil(this.w / pas) + 2, ny = Math.ceil(this.h / pas) + 2, vals = new Float64Array(nx * ny);
  for (var j = 0; j < ny; j++) { var y = this.iY(j * pas); for (var i = 0; i < nx; i++) vals[j * nx + i] = F(this.iX(i * pas), y); }
  return { nx: nx, ny: ny, v: vals, pas: pas };
};
function marching(ctx, g) {
  var nx = g.nx, ny = g.ny, v = g.v, s = g.pas;
  ctx.beginPath();
  for (var j = 0; j < ny - 1; j++) for (var i = 0; i < nx - 1; i++) {
    var a = v[j * nx + i], b = v[j * nx + i + 1], c = v[(j + 1) * nx + i + 1], d = v[(j + 1) * nx + i];
    if (!(isFinite(a) && isFinite(b) && isFinite(c) && isFinite(d))) continue;
    var idx = (a > 0 ? 8 : 0) | (b > 0 ? 4 : 0) | (c > 0 ? 2 : 0) | (d > 0 ? 1 : 0);
    if (idx === 0 || idx === 15) continue;
    var x = i * s, y = j * s;
    var T = [x + s * a / (a - b), y], Rr = [x + s, y + s * b / (b - c)], B = [x + s * d / (d - c), y + s], L = [x, y + s * a / (a - d)];
    var seg = function (p, q) { ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); };
    switch (idx) {
      case 1: case 14: seg(L, B); break;
      case 2: case 13: seg(B, Rr); break;
      case 3: case 12: seg(L, Rr); break;
      case 4: case 11: seg(T, Rr); break;
      case 6: case 9: seg(T, B); break;
      case 7: case 8: seg(L, T); break;
      case 5: seg(L, T); seg(B, Rr); break;
      case 10: seg(T, Rr); seg(L, B); break;
    }
  }
}
GP.cleVue = function () { var v = this.vue; return [this.version, v.cx, v.cy, v.sx, v.sy, this.w, this.h].join('|'); };
GP.dessinerImplicites = function (ctx) {
  var self = this, cle = this.cleVue();
  this.implicites.forEach(function (im) {
    if (im.visible === false) return;
    var ca = self.cache['i' + im.id];
    if (!ca || ca.cle !== cle) {
      var pas = Math.max(3, Math.round(Math.min(self.w, self.h) / 160));
      ca = self.cache['i' + im.id] = { cle: cle, g: self.grilleImplicite(im.F, pas) };
    }
    ctx.save();
    if (im.op === '<' || im.op === '>') ctx.setLineDash([7, 6]);
    marching(ctx, ca.g);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.strokeStyle = rgba(im.couleur, 0.22); ctx.lineWidth = 7; ctx.stroke();
    ctx.strokeStyle = im.couleur; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.restore();
  });
};
GP.dessinerInegalites = function (ctx) {
  var self = this, cle = this.cleVue();
  this.implicites.forEach(function (im) {
    if (im.visible === false || im.op === '=') return;
    var ca = self.cache['z' + im.id];
    if (!ca || ca.cle !== cle) {
      var pas = 4, nx = Math.ceil(self.w / pas), ny = Math.ceil(self.h / pas);
      var oc = ca && ca.oc && ca.oc.width === nx && ca.oc.height === ny ? ca.oc : document.createElement('canvas');
      oc.width = nx; oc.height = ny;
      var octx = oc.getContext('2d'), img = octx.createImageData(nx, ny), n = parseInt(im.couleur.slice(1), 16);
      var r = n >> 16, g = (n >> 8) & 255, b = n & 255;
      for (var j = 0; j < ny; j++) {
        var y = self.iY((j + 0.5) * pas);
        for (var i = 0; i < nx; i++) {
          var val = im.F(self.iX((i + 0.5) * pas), y);
          var ok = im.op === '<' ? val < 0 : im.op === '<=' ? val <= 0 : im.op === '>' ? val > 0 : val >= 0;
          if (ok) { var o = (j * nx + i) * 4; img.data[o] = r; img.data[o + 1] = g; img.data[o + 2] = b; img.data[o + 3] = 60; }
        }
      }
      octx.putImageData(img, 0, 0);
      ca = self.cache['z' + im.id] = { cle: cle, oc: oc, pas: pas };
    }
    ctx.save(); ctx.imageSmoothingEnabled = true;
    ctx.drawImage(ca.oc, 0, 0, ca.oc.width * ca.pas, ca.oc.height * ca.pas);
    ctx.restore();
  });
};
GP.dessinerPoints = function (ctx) {
  var self = this;
  function rond(px, py, r, rempli, trait, lw) {
    ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2);
    if (rempli) { ctx.fillStyle = rempli; ctx.fill(); }
    if (trait) { ctx.strokeStyle = trait; ctx.lineWidth = lw || 2; ctx.stroke(); }
  }
  if (this.voirSpeciaux) this.speciaux.forEach(function (p) {
    var px = self.X(p.x), py = self.Y(p.y);
    if (px < -10 || px > self.w + 10 || py < -10 || py > self.h + 10) return;
    var col = p.c.couleur;
    if (p.type === 'racine') rond(px, py, 4.2, '#0b0714', col, 2.2);
    else if (p.type === 'max' || p.type === 'min') { rond(px, py, 6, rgba(col, 0.25)); rond(px, py, 3.6, col, '#fff', 1.2); }
    else if (p.type === 'inter') { rond(px, py, 7, rgba('#ffffff', 0.12)); rond(px, py, 4.4, '#fff', col, 2); }
    else if (p.type === 'oy') rond(px, py, 3.2, '#0b0714', rgba(col, 0.8), 1.6);
  });
  this.marques.forEach(function (p) {
    var px = self.X(p.x), py = self.Y(p.y);
    rond(px, py, 9, 'rgba(244,114,182,.22)'); rond(px, py, 5, '#f472b6', '#fff', 1.6);
    if (p.label) {
      ctx.font = '600 12px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
      ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(10,6,20,.92)'; ctx.strokeText(p.label, px, py - 9); ctx.fillStyle = '#fbcfe8'; ctx.fillText(p.label, px, py - 9);
    }
  });
  this.pointsU.forEach(function (p) {
    if (p.visible === false || !isFinite(p.x) || !isFinite(p.y)) return;
    var px = self.X(p.x), py = self.Y(p.y);
    rond(px, py, 9, rgba(p.couleur, 0.25)); rond(px, py, 5, p.couleur, '#fff', 1.6);
    ctx.font = 'italic 700 13px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
    var t = (p.nom || '') + '(' + M.nombre(p.x, { chiffres: 4 }) + ' ; ' + M.nombre(p.y, { chiffres: 4 }) + ')';
    ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(10,6,20,.92)'; ctx.strokeText(t, px + 8, py - 6); ctx.fillStyle = '#fff'; ctx.fillText(t, px + 8, py - 6);
  });
  if (this.sel) {
    var px = this.X(this.sel.x), py = this.Y(this.sel.y);
    ctx.save(); ctx.setLineDash([4, 4]); ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, this.Y(0)); ctx.moveTo(px, py); ctx.lineTo(this.X(0), py); ctx.stroke(); ctx.restore();
    rond(px, py, 11, null, '#fff', 2);
  }
};
GP.dessinerTrace = function (ctx) {
  var t = this.trace; if (!t || t.c.visible === false) return;
  var y = t.c.f(t.x); if (!isFinite(y)) return;
  var px = this.X(t.x), py = this.Y(y), w = this.w, h = this.h;
  if (py < -20 || py > h + 20) return;
  ctx.save(); ctx.setLineDash([3, 4]); ctx.strokeStyle = rgba(t.c.couleur, 0.7); ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px, h); ctx.stroke(); ctx.restore();
  ctx.beginPath(); ctx.arc(px, py, 10, 0, Math.PI * 2); ctx.fillStyle = rgba(t.c.couleur, 0.25); ctx.fill();
  ctx.beginPath(); ctx.arc(px, py, 5, 0, Math.PI * 2); ctx.fillStyle = t.c.couleur; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
  var ch = Math.max(3, Math.min(8, Math.round(Math.log10(this.vue.sx * 10)) + 2));
  var l1 = (t.c.nomF || 'y') + '(' + M.nombre(Number(t.x.toFixed(Math.max(0, ch - 1))), { chiffres: ch }) + ') = ' + M.nombre(y, { chiffres: 6 });
  ctx.font = '600 13px system-ui, sans-serif';
  var tw = ctx.measureText(l1).width + 18, bh = 28;
  var bx = px + 14, by = py - bh - 12;
  if (bx + tw > w - 6) bx = px - tw - 14;
  if (by < 6) by = py + 14;
  ctx.fillStyle = 'rgba(16,9,30,.92)'; ctx.strokeStyle = rgba(t.c.couleur, 0.8); ctx.lineWidth = 1.2;
  ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(bx, by, tw, bh, 8); else ctx.rect(bx, by, tw, bh); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(l1, bx + 9, by + bh / 2 + 0.5);
};

/* ===================== Onglet « Graphe 2D » ===================== */
var NOMS_F = ['f', 'g', 'h', 'p', 'q', 'r', 'u', 'v', 'w', 'k'];
var EXEMPLES = [
  ['Parabole', '§(x)=a·x²+b·x+c'], ['Sinus', '§(x)=a·sin(b·x)'], ['Inverse', '§(x)=1/x'], ['Tangente', '§(x)=tan(x)'],
  ['Exponentielle', '§(x)=e^x'], ['Valeur absolue', '§(x)=|x−2|−1'], ['Racine', '§(x)=√x'], ['Partie entière', '§(x)=ent(x)'],
  ['Cercle', 'x²+y²=9'], ['Zone', 'y≤−x²+4'], ['Droite x = 2', 'x=2'], ['Point', 'A(2;3)'], ['Dérivée', 'f\'(x)']
];
function Onglet2D(racine) {
  var self = this;
  this.racine = racine;
  this.graphe = new Graphe(UI.$('#c2d'), { interactif: true, analyse: true });
  this.params = UI.stock.lire('params2d', null) || { a: { v: 0.5, min: -5, max: 5, dir: 1 }, b: { v: -3, min: -5, max: 5, dir: 1 } };
  this.valeurs = {};
  this.entrees = UI.stock.lire('entrees2d', null) || [
    { id: 1, texte: 'f(x)=a·x²+b', c: 0 }, { id: 2, texte: 'g(x)=2sin(x)', c: 1 }, { id: 3, texte: '', c: 2 }
  ];
  this.nid = this.entrees.reduce(function (m, e) { return Math.max(m, e.id); }, 0) + 1;
  this.curseurs = new UI.Curseurs(UI.$('#curseurs-2d'), this.params, function () { self.paramsChanges(); });
  this.curseurs.onJoue = function () { G.App && G.App.boucle(); };
  this.liste = UI.$('#liste-f');
  this.dernierChamp = null;
  var vue = UI.stock.lire('vue2d', null);
  this.graphe.onPret = function () { if (vue && vue.sx) self.graphe.vue = vue; else self.graphe.orthonorme(7); self.graphe.demander(); };
  if (this.graphe.w) this.graphe.onPret();
  this.rendreListe();
  this.reconstruire(true);
  UI.$('#ajout-f').addEventListener('click', function () { self.ajouter(''); });
  var ex = UI.$('#exemples-2d');
  EXEMPLES.forEach(function (e) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'puce'; b.textContent = e[0];
    b.addEventListener('click', function () { self.ajouter(e[1]); });
    ex.appendChild(b);
  });
  UI.barreSymboles(UI.$('#symboles-2d'), function () { return self.dernierChamp; });
  /* barre d'outils du graphe */
  UI.$('#g-plus').addEventListener('click', function () { self.graphe.zoomer(1.6, undefined, undefined, true); });
  UI.$('#g-moins').addEventListener('click', function () { self.graphe.zoomer(1 / 1.6, undefined, undefined, true); });
  UI.$('#g-centre').addEventListener('click', function () { self.graphe.orthonorme(7, true); });
  UI.$('#g-ajuster').addEventListener('click', function () { self.ajusterY(); });
  var bs = UI.$('#g-suivre');
  bs.addEventListener('click', function () { self.graphe.suivi = !self.graphe.suivi; bs.classList.toggle('actif', self.graphe.suivi); if (!self.graphe.suivi) { self.graphe.trace = null; self.graphe.demander(); } UI.toast(self.graphe.suivi ? 'Mode suivi : fais glisser ton doigt le long d’une courbe' : 'Mode déplacement'); });
  var bp = UI.$('#g-points');
  bp.classList.add('actif');
  bp.addEventListener('click', function () { self.graphe.voirSpeciaux = !self.graphe.voirSpeciaux; bp.classList.toggle('actif', self.graphe.voirSpeciaux); if (!self.graphe.voirSpeciaux) { self.graphe.sel = null; self.graphe.majCarte(); } self.graphe.demander(); });
  UI.$('#g-partager').addEventListener('click', function () { self.partager(); });
  setInterval(function () { UI.stock.ecrire('vue2d', self.graphe.vue); }, 2000);
}
var OP = Onglet2D.prototype;
OP.rendreListe = function () {
  var self = this;
  this.liste.innerHTML = '';
  this.entrees.forEach(function (e) {
    var d = document.createElement('div'); d.className = 'entree'; d.dataset.id = e.id;
    d.innerHTML = '<button class="pastille" type="button" title="Afficher / masquer (appui long : couleur)"></button>' +
      '<input class="saisie-f" type="text" spellcheck="false" autocomplete="off" autocapitalize="off" placeholder="ex. f(x)=x²−3x+1">' +
      '<button class="suppr" type="button" aria-label="Supprimer">×</button><div class="entree-msg"></div>';
    var inp = d.querySelector('input'), past = d.querySelector('.pastille');
    inp.value = e.texte;
    inp.addEventListener('input', function () { e.texte = inp.value; self.reconstruire(); });
    inp.addEventListener('focus', function () { self.dernierChamp = inp; });
    inp.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { var nx = d.nextElementSibling; if (nx) nx.querySelector('input').focus(); else self.ajouter(''); } });
    var appui = null;
    past.addEventListener('pointerdown', function () { appui = setTimeout(function () { appui = 'long'; e.c = (e.c + 1) % COULEURS.length; self.reconstruire(); self.majPastilles(); }, 450); });
    past.addEventListener('pointerup', function () { if (appui === 'long') { appui = null; return; } clearTimeout(appui); appui = null; });
    past.addEventListener('click', function (ev) { if (ev.shiftKey) { e.c = (e.c + 1) % COULEURS.length; } else e.cache = !e.cache; self.reconstruire(); self.majPastilles(); });
    past.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });
    d.querySelector('.suppr').addEventListener('click', function () {
      self.entrees = self.entrees.filter(function (x) { return x !== e; });
      if (!self.entrees.length) self.entrees.push({ id: self.nid++, texte: '', c: 0 });
      self.rendreListe(); self.reconstruire();
    });
    self.liste.appendChild(d);
  });
  this.majPastilles();
};
OP.majPastilles = function () {
  var self = this;
  UI.$$('.entree', this.liste).forEach(function (d) {
    var e = self.entrees.find(function (x) { return String(x.id) === d.dataset.id; }); if (!e) return;
    var p = d.querySelector('.pastille');
    p.style.setProperty('--c', COULEURS[e.c % COULEURS.length]);
    p.classList.toggle('eteinte', !!e.cache);
  });
};
OP.nomLibre = function () {
  var pris = {};
  this.entrees.forEach(function (e) { var m = e.texte.match(/^\s*([a-zA-Z])\s*\(/); if (m) pris[m[1].toLowerCase()] = 1; });
  for (var i = 0; i < NOMS_F.length; i++) if (!pris[NOMS_F[i]]) return NOMS_F[i];
  return 'f';
};
OP.ajouter = function (texte) {
  var used = this.entrees.map(function (e) { return e.c; }), c = 0;
  while (used.indexOf(c) >= 0 && c < COULEURS.length) c++;
  texte = texte.replace('§', this.nomLibre());
  var vide = this.entrees.find(function (e) { return !e.texte.trim(); });
  if (vide && texte) vide.texte = texte;
  else this.entrees.push({ id: this.nid++, texte: texte, c: c % COULEURS.length });
  this.rendreListe(); this.reconstruire();
  var inps = UI.$$('.saisie-f', this.liste), cible = vide && texte ? inps[this.entrees.indexOf(vide)] : inps[inps.length - 1];
  if (cible && !texte) cible.focus();
  this.dernierChamp = cible;
};
/* analyse d'une ligne saisie */
function analyserEntree(t, nomsF) {
  t = t.trim().replace(/^([a-zA-Z])\s*\(\s*x\s*\)\s*:?=/, '$1(x)=');
  if (!t) return { type: 'vide', params: [] };
  var m;
  if (!/[=<>≤≥⩽⩾]/.test(t) && (m = t.match(/^([A-Z][0-9]*'?)?\s*\((.*)\)\s*$/))) {
    var inner = m[2], prof = 0, coupe = -1;
    for (var i = 0; i < inner.length; i++) { var ch = inner[i]; if (ch === '(') prof++; else if (ch === ')') prof--; else if (ch === ';' && prof === 0) { coupe = i; break; } }
    if (coupe >= 0) {
      var ax = M.parse(inner.slice(0, coupe), { fonctions: nomsF }), ay = M.parse(inner.slice(coupe + 1), { fonctions: nomsF });
      var pv = new Set(); M.variables(ax, pv); M.variables(ay, pv);
      return { type: 'point', nom: m[1] || '', ax: ax, ay: ay, params: Array.from(pv) };
    }
  }
  if ((m = t.match(/^([a-zA-Z])\s*\(\s*([a-z])\s*\)\s*=(.*)$/)) && m[1] !== 'y') {
    var nom = m[1].toLowerCase(), v = m[2];
    if (nom === 'x' || nom === 'e') M.err('« ' + nom + ' » ne peut pas être un nom de fonction');
    if (!m[3].trim()) M.err('Il manque la formule après « = »');
    var ast = M.parse(m[3], { fonctions: nomsF });
    var vs = M.variables(ast); vs.delete(v);
    if (vs.has('y')) M.err('Une fonction de x ne peut pas contenir y');
    return { type: 'fonction', nom: nom, v: v, ast: ast, params: Array.from(vs) };
  }
  if ((m = t.match(/^y\s*=(.*)$/))) {
    var a2 = M.parse(m[1], { fonctions: nomsF }), v2 = M.variables(a2);
    if (!v2.has('y')) { v2.delete('x'); return { type: 'fonction', nom: '', v: 'x', ast: a2, params: Array.from(v2) }; }
  }
  var a = M.parse(t, { relation: true, fonctions: nomsF }), vs3 = M.variables(a);
  if (a.t === 'cmp') { vs3.delete('x'); vs3.delete('y'); return { type: 'implicite', op: a.op, ast: a, params: Array.from(vs3) }; }
  if (vs3.has('y')) M.err('Il y a un y : écris une équation (ex. x² + y² = 4) ou une inéquation (ex. y > x)');
  vs3.delete('x');
  return { type: 'fonction', nom: '', v: 'x', ast: a, params: Array.from(vs3) };
}
OP.reconstruire = function (initial) {
  var self = this, nomsF = [], registre = {}, valeurs = this.valeurs;
  this.entrees.forEach(function (e) { var m = e.texte.trim().match(/^([a-zA-Z])\s*\(\s*[a-z]\s*\)\s*:?=/); if (m && m[1] !== 'y' && m[1] !== 'x') nomsF.push(m[1].toLowerCase()); });
  var courbes = [], implicites = [], points = [], params = new Set(), anon = 0;
  var anciens = {}; (this.graphe.courbes || []).forEach(function (c) { anciens[c.id] = c; });
  var vus = {};
  this.entrees.forEach(function (e, idx) {
    var msg = '', info = null, col = COULEURS[e.c % COULEURS.length];
    try {
      info = analyserEntree(e.texte, nomsF);
      if (info.type === 'fonction' && info.nom && vus[info.nom]) M.err('La fonction ' + info.nom + ' est déjà définie plus haut');
      if (info.type === 'fonction' && info.nom) vus[info.nom] = 1;
    } catch (er) { msg = er.message || String(er); info = null; }
    e._ok = !!info && info.type !== 'vide';
    if (info) info.params.forEach(function (p) { if (p !== 'ans' && nomsF.indexOf(p) < 0) params.add(p); });
    if (info && info.type === 'fonction') {
      var F = M.compile(info.ast, { fonctions: registre }), env = Object.create(valeurs), v = info.v, prof = 0;
      var f = function (x) { if (prof > 24) return NaN; var en = prof ? Object.create(valeurs) : env; prof++; en[v] = x; var r = F(en); prof--; return r; };
      if (info.nom) registre[info.nom] = f;
      var nom = info.nom || ('y' + (anon ? M.exposant(anon + 1).replace(/./g, function (c) { return '₀₁₂₃₄₅₆₇₈₉'['⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)] || c; }) : '')); anon++;
      var ancien = anciens[e.id];
      courbes.push({ id: e.id, nom: nom, nomF: info.nom || 'y', couleur: col, f: f, visible: !e.cache, t0: (ancien && !initial) ? ancien.t0 : performance.now() + idx * 120 });
    } else if (info && info.type === 'implicite') {
      var Fi = M.compile(info.ast, { fonctions: registre }), en2 = Object.create(valeurs);
      implicites.push({ id: e.id, couleur: col, op: info.op, visible: !e.cache, F: function (x, y) { en2.x = x; en2.y = y; return Fi(en2); } });
    } else if (info && info.type === 'point') {
      var fx = M.compile(info.ax, { fonctions: registre }), fy = M.compile(info.ay, { fonctions: registre }), en3 = Object.create(valeurs);
      points.push({ id: e.id, nom: info.nom, couleur: col, visible: !e.cache, get x() { return fx(en3); }, get y() { return fy(en3); } });
    }
    var d = self.liste.querySelector('.entree[data-id="' + e.id + '"] .entree-msg');
    if (d) {
      var txt = msg ? '⚠ ' + msg : info && info.type === 'implicite' ? (info.op === '=' ? 'Courbe implicite' : 'Inéquation : la zone colorée contient les solutions') : info && info.type === 'point' ? 'Point' : '';
      d.textContent = txt; d.classList.toggle('err', !!msg);
    }
  });
  this.registre = registre;
  this.curseurs.maj(Array.from(params));
  this.majValeurs();
  this.graphe.definir({ courbes: courbes, implicites: implicites, points: points });
  this.sauver();
};
OP.majValeurs = function () {
  var self = this;
  Object.keys(this.valeurs).forEach(function (k) { delete self.valeurs[k]; });
  this.curseurs.noms.forEach(function (n) { self.valeurs[n] = self.params[n].v; });
};
OP.paramsChanges = function () { this.majValeurs(); this.graphe.donneesChangees(); this.sauver(); };
OP.tick = function (dt) { if (this.curseurs.avancer(dt)) { this.majValeurs(); this.graphe.donneesChangees(); this.sauverBientot(); return true; } return false; };
OP.anime = function () { return this.curseurs.anime(); };
OP.sauver = function () {
  UI.stock.ecrire('entrees2d', this.entrees.map(function (e) { return { id: e.id, texte: e.texte, c: e.c, cache: !!e.cache }; }));
  UI.stock.ecrire('params2d', this.params);
};
OP.sauverBientot = function () { var self = this; clearTimeout(this._ts); this._ts = setTimeout(function () { self.sauver(); }, 500); };
OP.ajusterY = function () {
  var g = this.graphe, x0 = g.iX(0), x1 = g.iX(g.w), ys = [];
  g.courbes.forEach(function (c) { if (c.visible === false) return; for (var i = 0; i <= 200; i++) { var y = c.f(x0 + (x1 - x0) * i / 200); if (isFinite(y)) ys.push(y); } });
  if (!ys.length) return;
  ys.sort(function (a, b) { return a - b; });
  var lo = ys[Math.floor(ys.length * 0.03)], hi = ys[Math.ceil(ys.length * 0.97) - 1];
  if (hi - lo < 1e-9) { lo -= 1; hi += 1; }
  var m = (hi - lo) * 0.12;
  g.animerVers({ cx: g.vue.cx, sx: g.vue.sx, cy: (lo + hi) / 2, sy: g.h / (hi - lo + 2 * m) });
};
OP.etatPartage = function () {
  var v = this.graphe.vue, p = {};
  this.curseurs.noms.forEach(function (n) { var q = this.params[n]; p[n] = [q.v, q.min, q.max]; }, this);
  return { f: this.entrees.filter(function (e) { return e.texte.trim(); }).map(function (e) { return [e.texte, e.c]; }), p: p, v: [v.cx, v.cy, v.sx, v.sy].map(function (x) { return Number(x.toPrecision(6)); }) };
};
OP.appliquerPartage = function (o) {
  var self = this;
  if (!o || !o.f) return;
  this.entrees = o.f.map(function (x, i) { return { id: i + 1, texte: String(x[0]), c: (x[1] | 0) % COULEURS.length }; });
  this.entrees.push({ id: this.entrees.length + 1, texte: '', c: this.entrees.length % COULEURS.length });
  this.nid = this.entrees.length + 1;
  Object.keys(o.p || {}).forEach(function (n) { var q = o.p[n]; self.params[n] = { v: +q[0], min: +q[1], max: +q[2], dir: 1 }; });
  if (o.v && o.v.length === 4) { var vue = { cx: +o.v[0], cy: +o.v[1], sx: +o.v[2], sy: +o.v[3] }; this.graphe.onPret = function () { self.graphe.vue = vue; }; if (this.graphe.w) this.graphe.vue = vue; }
  this.rendreListe(); this.reconstruire(true);
};
OP.partager = function () {
  var url = location.href.split('#')[0].split('?')[0] + '#2d=' + UI.b64e(JSON.stringify(this.etatPartage()));
  UI.copier(url).then(function (ok) { UI.toast(ok ? 'Lien copié ! Colle-le à qui tu veux 🔗' : 'Copie impossible, le lien est dans la barre d’adresse'); });
  history.replaceState(null, '', url);
};

G.Graphe = Graphe; G.Onglet2D = Onglet2D; G.COULEURS = COULEURS; G.analyserEntree = analyserEntree;
})(window);
