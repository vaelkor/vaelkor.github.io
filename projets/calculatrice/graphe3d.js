/* Graphix · graphe3d.js — surfaces z = f(x, y) en WebGL « fait maison » (aucune bibliothèque) :
   dégradé selon la hauteur, éclairage, lignes de niveau, maillage, rotation / zoom / auto-rotation. */
(function (G) {
'use strict';
var M = G.Moteur, UI = G.UI;

/* ---------- petites matrices 4×4 (colonnes d'abord, comme WebGL) ---------- */
function perspective(fy, asp, n, f) { var t = 1 / Math.tan(fy / 2); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]; }
function norm(v) { var l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function lookAt(e, c, up) {
  var z = norm([e[0] - c[0], e[1] - c[1], e[2] - c[2]]), x = norm(cross(up, z)), y = cross(z, x);
  return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1];
}
function mul(a, b) { var o = new Array(16); for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) { var s = 0; for (var k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; }

var VS = 'attribute vec3 aP;attribute vec3 aN;attribute float aH;attribute float aOk;uniform mat4 uM;uniform float uG;varying vec3 vN;varying float vH;varying float vOk;varying vec3 vP;' +
  'void main(){vec3 p=vec3(aP.xy,aP.z*uG);vN=aN;vH=aH;vOk=aOk;vP=p;gl_Position=uM*vec4(p,1.0);}';
function FS(derivees) {
  return (derivees ? '#extension GL_OES_standard_derivatives : enable\n' : '') +
  'precision mediump float;varying vec3 vN;varying float vH;varying float vOk;varying vec3 vP;uniform vec3 uE;uniform float uMode;uniform float uLig;uniform vec4 uCol;' +
  'vec3 rampe(float t){vec3 c0=vec3(.13,.07,.42),c1=vec3(.42,.2,.92),c2=vec3(.66,.33,.97),c3=vec3(.96,.45,.71),c4=vec3(1.,.86,.55);' +
  'if(t<.25)return mix(c0,c1,t/.25);if(t<.5)return mix(c1,c2,(t-.25)/.25);if(t<.75)return mix(c2,c3,(t-.5)/.25);return mix(c3,c4,(t-.75)/.25);}' +
  'void main(){if(vOk<.999)discard;if(uMode>.5){gl_FragColor=uCol;return;}' +
  'vec3 n=normalize(vN);vec3 v=normalize(uE-vP);if(!gl_FrontFacing)n=-n;if(dot(n,v)<0.)n=-n;' +
  'vec3 L=normalize(vec3(.45,.35,.9));float d=max(dot(n,L),0.);vec3 h=normalize(L+v);float sp=pow(max(dot(n,h),0.),42.);' +
  'float rim=pow(1.-max(dot(n,v),0.),2.5);vec3 b=rampe(clamp(vH,0.,1.));' +
  'vec3 col=b*(.3+.78*d)+vec3(1.)*sp*.35+vec3(.66,.33,.97)*rim*.4;' +
  (derivees ? 'if(uLig>.5){float k=vH*14.;float f=fract(k);float w=fwidth(k);float l=1.-smoothstep(0.,w*1.3,min(f,1.-f));col=mix(col,vec3(1.),l*.33);}' : '') +
  'gl_FragColor=vec4(col,1.);}';
}
var VSL = 'attribute vec3 aP;attribute vec4 aC;uniform mat4 uM;varying vec4 vC;void main(){vC=aC;gl_Position=uM*vec4(aP,1.0);}';
var FSL = 'precision mediump float;varying vec4 vC;void main(){gl_FragColor=vC;}';

function shader(gl, type, src) {
  var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
  return s;
}
function programme(gl, vs, fs) {
  var p = gl.createProgram(); gl.attachShader(p, shader(gl, gl.VERTEX_SHADER, vs)); gl.attachShader(p, shader(gl, gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  return p;
}

function Surface(canvas, overlay) {
  var self = this;
  this.cv = canvas; this.ov = overlay; this.oc = overlay.getContext('2d');
  var gl = canvas.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: false, preserveDrawingBuffer: false });
  this.gl = gl;
  this.yaw = -0.75; this.pitch = 0.55; this.dist = 4.1; this.auto = false; this.vel = null;
  this.mode = 'surface'; this.lignes = true; this.grow = 1; this.t0 = 0; this.N = 0;
  this.info = { lo: -1, hi: 1, R: 3 };
  if (!gl) { this.ko = true; return; }
  var der = !!gl.getExtension('OES_standard_derivatives');
  this.p = programme(gl, VS, FS(der)); this.pl = programme(gl, VSL, FSL);
  this.loc = {}; ['aP', 'aN', 'aH', 'aOk'].forEach(function (n) { self.loc[n] = gl.getAttribLocation(self.p, n); });
  ['uM', 'uE', 'uMode', 'uLig', 'uCol', 'uG'].forEach(function (n) { self.loc[n] = gl.getUniformLocation(self.p, n); });
  this.locL = { aP: gl.getAttribLocation(this.pl, 'aP'), aC: gl.getAttribLocation(this.pl, 'aC'), uM: gl.getUniformLocation(this.pl, 'uM') };
  this.vbo = gl.createBuffer(); this.ibo = gl.createBuffer(); this.wbo = gl.createBuffer(); this.lbo = gl.createBuffer();
  this.brancher();
  if (window.ResizeObserver) new ResizeObserver(function () { self.redim(); }).observe(canvas.parentElement);
  else window.addEventListener('resize', function () { self.redim(); });
  this.redim();
}
var SP = Surface.prototype;
SP.redim = function () {
  var r = this.cv.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2);
  if (!r.width) return;
  this.w = r.width; this.h = r.height;
  this.cv.width = Math.round(r.width * d); this.cv.height = Math.round(r.height * d);
  this.ov.width = this.cv.width; this.ov.height = this.cv.height;
  this.demander();
};
SP.demander = function () { var self = this; if (!this.raf) this.raf = requestAnimationFrame(function (t) { self.raf = 0; self.dessiner(t); }); };
SP.brancher = function () {
  var self = this, cv = this.ov, pts = new Map(), pinch = null, der = null;
  cv.style.touchAction = 'none';
  cv.addEventListener('pointerdown', function (e) { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); self.vel = null; der = { t: performance.now() }; pinch = null; });
  cv.addEventListener('pointermove', function (e) {
    var p = pts.get(e.pointerId); if (!p) return;
    var dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (pts.size >= 2) {
      var a = Array.from(pts.values()), d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y);
      if (pinch) self.dist = Math.max(1.6, Math.min(10, self.dist * pinch / d));
      pinch = d; self.demander(); return;
    }
    self.yaw -= dx * 0.0085; self.pitch = Math.max(-1.5, Math.min(1.5, self.pitch + dy * 0.0085));
    var now = performance.now(), dt = Math.max(1, now - der.t); der.t = now;
    self.vel = { x: -dx * 0.0085 / dt, y: dy * 0.0085 / dt };
    self.demander();
  });
  function fin(e) { pts.delete(e.pointerId); pinch = null; if (self.vel && performance.now() - der.t > 80) self.vel = null; self.demander(); }
  cv.addEventListener('pointerup', fin); cv.addEventListener('pointercancel', fin);
  cv.addEventListener('wheel', function (e) { e.preventDefault(); self.dist = Math.max(1.6, Math.min(10, self.dist * Math.exp(e.deltaY * (e.deltaMode ? 0.03 : 0.0012)))); self.demander(); }, { passive: false });
  cv.addEventListener('dblclick', function () { self.yaw = -0.75; self.pitch = 0.55; self.dist = 4.1; self.demander(); });
};
/* calcule le maillage de z = F(x, y) sur [-R ; R]² */
SP.definir = function (F, R, N, anime) {
  if (this.ko) return;
  var gl = this.gl, n1 = N + 1, nv = n1 * n1, zs = new Float64Array(nv), fin = [], i, j, k;
  for (j = 0; j < n1; j++) for (i = 0; i < n1; i++) {
    var z = F(-R + 2 * R * i / N, -R + 2 * R * j / N);
    zs[j * n1 + i] = z; if (isFinite(z)) fin.push(z);
  }
  var lo = -1, hi = 1;
  if (fin.length) {
    fin.sort(function (a, b) { return a - b; });
    lo = fin[Math.floor(fin.length * 0.01)]; hi = fin[Math.max(0, Math.ceil(fin.length * 0.99) - 1)];
    var vmin = fin[0], vmax = fin[fin.length - 1];
    if (vmax - vmin < (hi - lo) * 1.6) { lo = vmin; hi = vmax; }
  }
  var plat = hi - lo < 1e-9;
  if (plat) { lo -= 1; hi += 1; }
  var span = hi - lo, ech = 1.25 / span, zc = (lo + hi) / 2;
  this.info = { lo: lo, hi: hi, R: R, zc: zc, ech: ech, plat: plat };
  var data = new Float32Array(nv * 8), wz = new Float32Array(nv), ok = new Uint8Array(nv);
  for (k = 0; k < nv; k++) {
    var v = zs[k];
    if (isFinite(v) && v >= lo - 0.4 * span && v <= hi + 0.4 * span) { ok[k] = 1; wz[k] = Math.max(-0.95, Math.min(0.95, (v - zc) * ech)); }
  }
  var dx = 2 / N;
  for (j = 0; j < n1; j++) for (i = 0; i < n1; i++) {
    k = j * n1 + i;
    var o = k * 8, zl = wz[j * n1 + Math.max(0, i - 1)], zr = wz[j * n1 + Math.min(N, i + 1)], zb = wz[Math.max(0, j - 1) * n1 + i], zt = wz[Math.min(N, j + 1) * n1 + i];
    var nx = -(zr - zl) / (dx * ((i > 0 && i < N) ? 2 : 1)), ny = -(zt - zb) / (dx * ((j > 0 && j < N) ? 2 : 1)), l = Math.hypot(nx, ny, 1);
    data[o] = -1 + 2 * i / N; data[o + 1] = -1 + 2 * j / N; data[o + 2] = wz[k];
    data[o + 3] = nx / l; data[o + 4] = ny / l; data[o + 5] = 1 / l;
    data[o + 6] = isFinite(zs[k]) ? (zs[k] - lo) / span : 0; data[o + 7] = ok[k];
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
  if (this.N !== N) {
    var tri = new Uint16Array(N * N * 6), t = 0;
    for (j = 0; j < N; j++) for (i = 0; i < N; i++) { var a = j * n1 + i, b = a + 1, c = a + n1, d = c + 1; tri[t++] = a; tri[t++] = b; tri[t++] = d; tri[t++] = a; tri[t++] = d; tri[t++] = c; }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ibo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, tri, gl.STATIC_DRAW);
    var pas = Math.max(1, Math.round(N / 40)), lw = [];
    for (j = 0; j <= N; j += pas) for (i = 0; i < N; i++) lw.push(j * n1 + i, j * n1 + i + 1);
    for (i = 0; i <= N; i += pas) for (j = 0; j < N; j++) lw.push(j * n1 + i, (j + 1) * n1 + i);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.wbo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(lw), gl.STATIC_DRAW);
    this.nTri = tri.length; this.nLig = lw.length; this.N = N;
  }
  /* repère : sol quadrillé + axes */
  var L = [], z0 = -0.95, zOrig = Math.max(-0.95, Math.min(0.95, (0 - zc) * ech));
  function seg(p, q, c) { L.push(p[0], p[1], p[2], c[0], c[1], c[2], c[3], q[0], q[1], q[2], c[0], c[1], c[2], c[3]); }
  var cg = [0.66, 0.33, 0.97, 0.22];
  for (k = -4; k <= 4; k++) { seg([k / 4, -1, z0], [k / 4, 1, z0], cg); seg([-1, k / 4, z0], [1, k / 4, z0], cg); }
  var cb = [0.66, 0.33, 0.97, 0.16];
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (p) { seg([p[0], p[1], z0], [p[0], p[1], 0.95], cb); });
  seg([-1.18, 0, zOrig], [1.18, 0, zOrig], [0.96, 0.45, 0.71, 0.95]);
  seg([0, -1.18, zOrig], [0, 1.18, zOrig], [0.13, 0.83, 0.93, 0.95]);
  seg([0, 0, z0], [0, 0, 1.12], [0.98, 0.8, 0.08, 0.95]);
  this.zOrig = zOrig;
  gl.bindBuffer(gl.ARRAY_BUFFER, this.lbo); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(L), gl.DYNAMIC_DRAW);
  this.nL = L.length / 7;
  if (anime) { this.grow = 0; this.t0 = performance.now(); }
  this.demander();
};
SP.matrice = function () {
  var e = [this.dist * Math.cos(this.pitch) * Math.cos(this.yaw), this.dist * Math.cos(this.pitch) * Math.sin(this.yaw), this.dist * Math.sin(this.pitch)];
  this.eye = e;
  var up = Math.cos(this.pitch) >= 0 ? [0, 0, 1] : [0, 0, -1];
  return mul(perspective(0.78, this.w / this.h, 0.1, 50), lookAt(e, [0, 0, -0.05], up));
};
SP.projeter = function (m, p) {
  var x = m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], y = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15];
  if (w <= 0) return null;
  return [(x / w + 1) / 2 * this.w, (1 - y / w) / 2 * this.h];
};
SP.dessiner = function (t) {
  if (this.ko || !this.w) return;
  var gl = this.gl, dt = Math.min(0.05, (t - (this.tp || t)) / 1000); this.tp = t;
  var encore = false;
  if (this.auto) { this.yaw += dt * 0.38; encore = true; }
  if (this.vel) { this.yaw += this.vel.x * dt * 1000; this.pitch = Math.max(-1.5, Math.min(1.5, this.pitch + this.vel.y * dt * 1000)); this.vel.x *= Math.pow(0.9, dt * 60); this.vel.y *= Math.pow(0.9, dt * 60); if (Math.hypot(this.vel.x, this.vel.y) < 1e-5) this.vel = null; else encore = true; }
  if (this.grow < 1) { var k = Math.min(1, (performance.now() - this.t0) / 900); this.grow = 1 - Math.pow(1 - k, 3); if (k < 1) encore = true; }
  if (this.onFrame && this.onFrame(dt)) encore = true;
  var m = this.matrice();
  gl.viewport(0, 0, this.cv.width, this.cv.height);
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  /* surface */
  if (this.N) {
    gl.useProgram(this.p);
    gl.uniformMatrix4fv(this.loc.uM, false, new Float32Array(m));
    gl.uniform3fv(this.loc.uE, new Float32Array(this.eye));
    gl.uniform1f(this.loc.uLig, this.lignes ? 1 : 0);
    gl.uniform1f(this.loc.uG, this.grow);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
    var L = this.loc;
    gl.enableVertexAttribArray(L.aP); gl.vertexAttribPointer(L.aP, 3, gl.FLOAT, false, 32, 0);
    gl.enableVertexAttribArray(L.aN); gl.vertexAttribPointer(L.aN, 3, gl.FLOAT, false, 32, 12);
    gl.enableVertexAttribArray(L.aH); gl.vertexAttribPointer(L.aH, 1, gl.FLOAT, false, 32, 24);
    gl.enableVertexAttribArray(L.aOk); gl.vertexAttribPointer(L.aOk, 1, gl.FLOAT, false, 32, 28);
    if (this.mode !== 'maillage') {
      gl.uniform1f(L.uMode, 0);
      gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1, 1);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ibo); gl.drawElements(gl.TRIANGLES, this.nTri, gl.UNSIGNED_SHORT, 0);
      gl.disable(gl.POLYGON_OFFSET_FILL);
    }
    if (this.mode !== 'surface') {
      gl.uniform1f(L.uMode, 1);
      gl.uniform4fv(L.uCol, this.mode === 'maillage' ? new Float32Array([0.85, 0.62, 1, 0.9]) : new Float32Array([1, 1, 1, 0.3]));
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.wbo); gl.drawElements(gl.LINES, this.nLig, gl.UNSIGNED_SHORT, 0);
    }
    gl.disableVertexAttribArray(L.aN); gl.disableVertexAttribArray(L.aH); gl.disableVertexAttribArray(L.aOk);
  }
  /* lignes du repère (après la surface, sans écrire la profondeur : les parties cachées restent cachées) */
  gl.useProgram(this.pl);
  gl.uniformMatrix4fv(this.locL.uM, false, new Float32Array(m));
  gl.bindBuffer(gl.ARRAY_BUFFER, this.lbo);
  gl.enableVertexAttribArray(this.locL.aP); gl.vertexAttribPointer(this.locL.aP, 3, gl.FLOAT, false, 28, 0);
  gl.enableVertexAttribArray(this.locL.aC); gl.vertexAttribPointer(this.locL.aC, 4, gl.FLOAT, false, 28, 12);
  gl.depthMask(false);
  if (this.nL) gl.drawArrays(gl.LINES, 0, this.nL);
  gl.depthMask(true);
  gl.disableVertexAttribArray(this.locL.aC);
  this.etiquettes(m);
  if (encore) this.demander();
};
SP.etiquettes = function (m) {
  var c = this.oc, d = this.ov.width / this.w, i = this.info, self = this;
  c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, this.w, this.h);
  c.font = '600 12px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 3.5; c.strokeStyle = 'rgba(8,5,14,.9)';
  function txt(p, s, col, f) {
    var q = self.projeter(m, p); if (!q) return; if (f) c.font = f;
    var w = c.measureText(s).width, x = q[0], y = Math.max(10, Math.min(self.h - 10, q[1]));
    if (c.textAlign === 'right') x = Math.max(w + 4, Math.min(self.w - 4, x));
    else x = Math.max(w / 2 + 4, Math.min(self.w - w / 2 - 4, x));
    c.strokeText(s, x, y); c.fillStyle = col; c.fillText(s, x, y);
  }
  var zo = this.zOrig || 0, R = UI.nb(i.R, 4), Rm = UI.nb(-i.R, 4);
  txt([1.3, 0, zo], 'x', '#f472b6', 'italic 700 16px system-ui, sans-serif');
  txt([0, 1.3, zo], 'y', '#22d3ee', 'italic 700 16px system-ui, sans-serif');
  txt([0, 0, 1.22], 'z', '#facc15', 'italic 700 16px system-ui, sans-serif');
  c.font = '600 11px system-ui, sans-serif';
  txt([1, -1.12, -0.95], R, '#d6ccf0'); txt([-1, -1.12, -0.95], Rm, '#d6ccf0');
  txt([1.12, 1, -0.95], R, '#d6ccf0'); txt([1.12, -1, -0.95], Rm, '#d6ccf0');
  if (!i.plat) {
    var zh = (i.hi - i.zc) * i.ech * this.grow, zl = (i.lo - i.zc) * i.ech * this.grow;
    /* graduations de z sur l'arête verticale la plus à gauche de l'écran */
    var best = null, bx = Infinity;
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (k) { var q = self.projeter(m, [k[0], k[1], 0]); if (q && q[0] < bx) { bx = q[0]; best = k; } });
    if (best) { c.textAlign = 'right'; txt([best[0] * 1.06, best[1] * 1.06, zh], 'z = ' + UI.nb(i.hi, 4) + ' ', '#fde68a'); txt([best[0] * 1.06, best[1] * 1.06, zl], 'z = ' + UI.nb(i.lo, 4) + ' ', '#a78bfa'); }
  }
};

/* ===================== Onglet « 3D » ===================== */
var PRESETS = [
  ['Selle', 'x²−y²', 2], ['Paraboloïde', 'x²+y²', 2], ['Vagues', 'sin(x)·cos(y)', 6], ['Ondes', 'cos(√(x²+y²)−t)·e^(−0,03(x²+y²))', 10],
  ['Cloche', 'e^(−(x²+y²))', 2.5], ['Selle de singe', 'x³−3x·y²', 1.5], ['Volcan', '(x²+y²)·e^(−(x²+y²)/2)', 4], ['Cône', '√(x²+y²)', 3],
  ['Pyramide', '1−max(|x|;|y|)', 1.5], ['Tôle', 'sin(a·x)+0,5y', 5]
];
function Onglet3D() {
  var self = this;
  this.surf = new Surface(UI.$('#c3d'), UI.$('#o3d'));
  if (this.surf.ko) { UI.$('#cadre-3d').classList.add('sans-webgl'); }
  this.inp = UI.$('#expr-3d');
  this.params = UI.stock.lire('params3d', null) || { t: { v: 0, min: 0, max: 6.28, joue: true, dir: 1 } };
  this.valeurs = {};
  this.curseurs = new UI.Curseurs(UI.$('#curseurs-3d'), this.params, function () { self.recalcul(false); });
  this.curseurs.onJoue = function () { self.surf.demander(); };
  var e = UI.stock.lire('etat3d', null) || { f: PRESETS[3][1], R: 10 };
  this.inp.value = e.f; this.R = e.R || 3;
  if (e.mode) this.surf.mode = e.mode;
  if (e.lignes === false) this.surf.lignes = false;
  var r = UI.$('#etendue-3d');
  r.value = String(this.R);
  r.addEventListener('input', function () { self.R = +r.value; self.majEtendue(); self.recalcul(false); });
  this.majEtendue();
  this.inp.addEventListener('input', function () { self.compiler(true); });
  var pr = UI.$('#presets-3d');
  PRESETS.forEach(function (p) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'puce'; b.textContent = p[0];
    b.addEventListener('click', function () { self.inp.value = p[1]; self.R = p[2]; r.value = String(p[2]); self.majEtendue(); self.compiler(true); });
    pr.appendChild(b);
  });
  UI.barreSymboles(UI.$('#symboles-3d'), function () { return self.inp; });
  var ba = UI.$('#rot-3d');
  ba.addEventListener('click', function () { self.surf.auto = !self.surf.auto; ba.classList.toggle('actif', self.surf.auto); self.surf.demander(); });
  UI.$$('[name="mode3d"]').forEach(function (x) {
    x.checked = x.value === self.surf.mode;
    x.addEventListener('change', function () { self.surf.mode = x.value; self.surf.demander(); self.sauver(); });
  });
  var bl = UI.$('#lignes-3d'); bl.checked = this.surf.lignes;
  bl.addEventListener('change', function () { self.surf.lignes = bl.checked; self.surf.demander(); self.sauver(); });
  UI.$('#vue-3d').addEventListener('click', function () { self.surf.yaw = -0.75; self.surf.pitch = 0.55; self.surf.dist = 4.1; self.surf.demander(); });
  UI.$('#partager-3d').addEventListener('click', function () { self.partager(); });
  this.surf.onFrame = function (dt) {
    if (!G.App || G.App.onglet !== '3d') return false;
    if (self.curseurs.avancer(dt)) { self.recalcul(false); return true; }
    return false;
  };
  this.compiler(true);
}
var O3 = Onglet3D.prototype;
O3.majEtendue = function () { UI.$('#etendue-v').textContent = '−' + UI.nb(this.R) + ' à ' + UI.nb(this.R); };
O3.compiler = function (anime) {
  var msg = UI.$('#msg-3d'), t = this.inp.value.trim().replace(/^z\s*=/, '').replace(/^f\s*\(\s*x\s*[;,]\s*y\s*\)\s*=/, '');
  try {
    if (!t) M.err('Tape une formule avec x et y, par exemple x² − y²');
    var ast = M.parse(t, {}), vs = M.variables(ast); vs.delete('x'); vs.delete('y');
    var F = M.compile(ast, {}), env = Object.create(this.valeurs);
    this.F = function (x, y) { env.x = x; env.y = y; return F(env); };
    this.curseurs.maj(Array.from(vs));
    msg.textContent = ''; msg.classList.remove('err');
    this.recalcul(anime);
  } catch (er) { msg.textContent = '⚠ ' + er.message; msg.classList.add('err'); }
  this.sauver();
};
O3.recalcul = function (anime) {
  var self = this;
  Object.keys(this.valeurs).forEach(function (k) { delete self.valeurs[k]; });
  this.curseurs.noms.forEach(function (n) { self.valeurs[n] = self.params[n].v; });
  if (!this.F) return;
  var N = matchMedia('(max-width: 700px)').matches ? 110 : 150;
  this.surf.definir(this.F, this.R, N, anime);
  var i = this.surf.info;
  UI.$('#info-3d').textContent = i.plat ? 'Surface plate (z constant)' : 'z varie d’environ ' + UI.nb(i.lo, 4) + ' à ' + UI.nb(i.hi, 4) + ' sur ce domaine';
  clearTimeout(this._ts); this._ts = setTimeout(function () { self.sauver(); }, 600);
};
O3.sauver = function () {
  UI.stock.ecrire('etat3d', { f: this.inp.value, R: this.R, mode: this.surf.mode, lignes: this.surf.lignes });
  UI.stock.ecrire('params3d', this.params);
};
O3.partager = function () {
  var p = {}; this.curseurs.noms.forEach(function (n) { var q = this.params[n]; p[n] = [q.v, q.min, q.max, q.joue ? 1 : 0]; }, this);
  var url = location.href.split('#')[0].split('?')[0] + '#3d=' + UI.b64e(JSON.stringify({ f: this.inp.value, R: this.R, p: p }));
  UI.copier(url).then(function (ok) { UI.toast(ok ? 'Lien copié ! 🔗' : 'Le lien est dans la barre d’adresse'); });
  history.replaceState(null, '', url);
};
O3.appliquerPartage = function (o) {
  var self = this;
  if (!o || !o.f) return;
  Object.keys(o.p || {}).forEach(function (n) { var q = o.p[n]; self.params[n] = { v: +q[0], min: +q[1], max: +q[2], joue: !!q[3], dir: 1 }; });
  this.inp.value = String(o.f); this.R = Math.max(0.5, Math.min(50, +o.R || 3));
  UI.$('#etendue-3d').value = String(this.R); this.majEtendue();
  this.compiler(true);
};
O3.reveiller = function () { this.surf.redim(); this.surf.demander(); };

G.Onglet3D = Onglet3D; G.Surface = Surface; G.PRESETS3D = PRESETS;
})(window);
