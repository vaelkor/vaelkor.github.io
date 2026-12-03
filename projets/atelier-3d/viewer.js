// viewer.js : visionneuse 3D WebGL faite maison (pas de three.js).
// Rendu « PLA imprimé » : plastique satiné + fines lignes de couches, plateau d'impression quadrillé.
"use strict";

const Visionneuse = (() => {

  // ---------- petites maths de matrices (colonnes d'abord, comme WebGL) ----------
  const M4 = {
    perspective(fov, aspect, near, far) {
      const f = 1 / Math.tan(fov / 2), nf = 1 / (near - far);
      return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
    },
    lookAt(eye, c, up) {
      let zx = eye[0] - c[0], zy = eye[1] - c[1], zz = eye[2] - c[2];
      let l = Math.hypot(zx, zy, zz); zx /= l; zy /= l; zz /= l;
      let xx = up[1] * zz - up[2] * zy, xy = up[2] * zx - up[0] * zz, xz = up[0] * zy - up[1] * zx;
      l = Math.hypot(xx, xy, xz); xx /= l; xy /= l; xz /= l;
      const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
      return new Float32Array([xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0,
        -(xx * eye[0] + xy * eye[1] + xz * eye[2]), -(yx * eye[0] + yy * eye[1] + yz * eye[2]), -(zx * eye[0] + zy * eye[1] + zz * eye[2]), 1]);
    },
    mul(a, b) {
      const r = new Float32Array(16);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
        let s = 0;
        for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k];
        r[i * 4 + j] = s;
      }
      return r;
    },
  };

  // rotation (degrés, X puis Y puis Z) + translation d'un point
  function transformeur(rot, pos) {
    const [ax, ay, az] = (rot || [0, 0, 0]).map(d => d * Math.PI / 180);
    const [tx, ty, tz] = pos || [0, 0, 0];
    const cx = Math.cos(ax), sx = Math.sin(ax), cy = Math.cos(ay), sy = Math.sin(ay), cz = Math.cos(az), sz = Math.sin(az);
    return (x, y, z) => {
      let y1 = y * cx - z * sx, z1 = y * sx + z * cx; y = y1; z = z1;
      let x1 = x * cy + z * sy; z1 = -x * sy + z * cy; x = x1; z = z1;
      x1 = x * cz - y * sz; y1 = x * sz + y * cz;
      return [x1 + tx, y1 + ty, z + tz];
    };
  }

  function hexVersRGB(h) {
    const m = /^#?([0-9a-f]{6})$/i.exec(h || "");
    const n = m ? parseInt(m[1], 16) : 0xa855f7;
    return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
  }

  // ---------- shaders ----------
  const VS_MODELE = `
attribute vec3 aPos; attribute vec3 aNor; attribute float aPiece;
uniform mat4 uVP; uniform mat4 uV;
varying vec3 vPos; varying vec3 vNor; varying vec3 vVue; varying float vPiece;
void main(){
  vPos = aPos; vNor = aNor; vPiece = aPiece;
  vVue = (uV * vec4(aPos, 1.0)).xyz;
  gl_Position = uVP * vec4(aPos, 1.0);
}`;
  const FS_MODELE = `
precision highp float;
uniform vec3 uCouleurs[8]; uniform mat4 uV; uniform float uCouche; uniform float uLignes; uniform float uSol;
varying vec3 vPos; varying vec3 vNor; varying vec3 vVue; varying float vPiece;
vec3 couleur(){
  if (vPiece < 0.5) return uCouleurs[0];
  if (vPiece < 1.5) return uCouleurs[1];
  if (vPiece < 2.5) return uCouleurs[2];
  if (vPiece < 3.5) return uCouleurs[3];
  if (vPiece < 4.5) return uCouleurs[4];
  if (vPiece < 5.5) return uCouleurs[5];
  if (vPiece < 6.5) return uCouleurs[6];
  return uCouleurs[7];
}
void main(){
  vec3 n = normalize(vNor);
  if (!gl_FrontFacing) n = -n;
  // lignes de couches : seulement sur les flancs (pas sur le dessus)
  float flanc = clamp(1.0 - abs(n.y) * 1.15, 0.0, 1.0) * uLignes;
  float ph = (vPos.y - uSol) / uCouche * 6.2831853;
  n = normalize(n + vec3(0.0, cos(ph) * 0.32 * flanc, 0.0));
  vec3 base = couleur();
  base *= 1.0 - 0.07 * flanc * (0.5 + 0.5 * sin(ph));
  vec3 nv = normalize((uV * vec4(n, 0.0)).xyz);
  vec3 v = normalize(-vVue);
  vec3 L1 = normalize(vec3(-0.45, 0.75, 0.55));
  vec3 L2 = normalize(vec3(0.75, 0.15, 0.35));
  vec3 L3 = normalize(vec3(0.1, 0.35, -1.0));
  float d1 = max(dot(nv, L1), 0.0), d2 = max(dot(nv, L2), 0.0), d3 = max(dot(nv, L3), 0.0);
  float hemi = 0.5 + 0.5 * n.y;
  vec3 amb = mix(vec3(0.16, 0.12, 0.22), vec3(0.42, 0.40, 0.48), hemi);
  vec3 col = base * (amb + d1 * vec3(1.0, 0.97, 0.94) * 0.85 + d2 * vec3(0.75, 0.70, 1.0) * 0.30);
  float s1 = pow(max(dot(nv, normalize(L1 + v)), 0.0), 36.0);
  float s2 = pow(max(dot(nv, normalize(L2 + v)), 0.0), 24.0);
  col += vec3(1.0) * (s1 * 0.22 + s2 * 0.08);
  float fres = pow(1.0 - max(dot(nv, v), 0.0), 3.0);
  col += (vec3(0.66, 0.33, 0.97) * 0.35 + base * 0.25) * fres * (0.4 + d3);
  col = col / (col + vec3(0.85)) * 1.55;          // petit tone mapping doux
  gl_FragColor = vec4(pow(clamp(col, 0.0, 1.0), vec3(0.95)), 1.0);
}`;
  const VS_PLATEAU = `
attribute vec2 aXZ; uniform mat4 uVP; uniform vec3 uCentre; uniform float uDemi;
varying vec2 vP;
void main(){ vP = aXZ * uDemi; gl_Position = uVP * vec4(uCentre.x + vP.x, uCentre.y, uCentre.z + vP.y, 1.0); }`;
  const FS_PLATEAU = `
precision highp float;
uniform float uDemi; uniform float uPas; uniform float uPx; uniform vec2 uEmpreinte; uniform vec3 uTeinte;
varying vec2 vP;
float ligne(vec2 p, float pas, float l){
  vec2 g = abs(fract(p / pas + 0.5) - 0.5) * pas;
  float d = min(g.x, g.y);
  return 1.0 - smoothstep(l * 0.5, l * 0.5 + uPx * 1.2, d);
}
void main(){
  float r = length(vP) / uDemi;
  float fond = 1.0 - smoothstep(0.55, 1.0, r);
  float fin = ligne(vP, uPas, uPx * 0.9) * 0.35;
  float gros = ligne(vP, uPas * 5.0, uPx * 1.4) * 0.75;
  float g = max(fin, gros);
  vec2 q = max(abs(vP) - uEmpreinte, 0.0);
  float ombre = exp(-length(q) / (max(uEmpreinte.x, uEmpreinte.y) * 0.22 + 0.5)) * 0.75;
  vec3 c = mix(vec3(0.05, 0.035, 0.08), uTeinte, g * 0.55);
  float a = fond * (0.55 + g * 0.35);
  c = mix(c, vec3(0.0), ombre);
  a = max(a, ombre * fond);
  gl_FragColor = vec4(c * a, a);
}`;

  function compile(gl, vs, fs) {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error("Shader : " + gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error("Programme : " + gl.getProgramInfoLog(p));
    const u = {}, a = {};
    const nu = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < nu; i++) { const inf = gl.getActiveUniform(p, i); const nom = inf.name.replace(/\[0\]$/, ""); u[nom] = gl.getUniformLocation(p, inf.name); }
    const na = gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES);
    for (let i = 0; i < na; i++) { const inf = gl.getActiveAttrib(p, i); a[inf.name] = gl.getAttribLocation(p, inf.name); }
    return { p, u, a };
  }

  // ---------- la visionneuse ----------
  class Visionneuse {
    // options : { autoRotation: true, conserverImage: false, interactive: true, couleur: "#a855f7" }
    constructor(canvas, options) {
      this.o = Object.assign({ autoRotation: true, conserverImage: false, interactive: true, couleur: "#a855f7", vitesse: 0.35 }, options || {});
      this.canvas = canvas;
      const attrs = { antialias: true, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: !!this.o.conserverImage };
      const gl = canvas.getContext("webgl", attrs) || canvas.getContext("experimental-webgl", attrs);
      if (!gl) throw new Error("WebGL indisponible");
      this.gl = gl;
      this.pm = compile(gl, VS_MODELE, FS_MODELE);
      this.pp = compile(gl, VS_PLATEAU, FS_PLATEAU);
      this.quad = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      this.vbo = null; this.nbSommets = 0;
      this.couleurs = Array.from({ length: Visionneuse.MAX_PIECES }, () => hexVersRGB(this.o.couleur));
      this.suitFil = this.couleurs.map(() => true);
      this.lacet = -0.65; this.tangage = 0.42; this.zoom = 1;
      this.lacet0 = this.lacet; this.tangage0 = this.tangage;
      this.auto = this.o.autoRotation; this.derniereAction = 0;
      this.visible = true; this.enBoucle = false; this.t = 0;
      this.pointeurs = new Map();
      this.centre = [0, 0, 0]; this.rayon = 50; this.empreinte = [20, 20];
      if (this.o.interactive) this._evenements();
      this._observer();
    }

    // pieces : [{ positions: Float32Array, couleur?: "#hex", fixe?: bool, rotation?: [x,y,z], position?: [x,y,z] }]
    // Les STL sont en mm avec Z vers le haut ; on passe en Y vers le haut pour WebGL.
    definirPieces(pieces) {
      const gl = this.gl;
      let total = 0;
      for (const p of pieces.slice(0, Visionneuse.MAX_PIECES)) total += p.positions.length / 3;
      const data = new Float32Array(total * 7);
      let o = 0;
      let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
      pieces.slice(0, Visionneuse.MAX_PIECES).forEach((p, ip) => {
        const tr = transformeur(p.rotation, p.position);
        const s = p.positions, e = p.echelle || 1;
        for (let i = 0; i < s.length; i += 9) {
          const a = tr(s[i] * e, s[i + 1] * e, s[i + 2] * e), b = tr(s[i + 3] * e, s[i + 4] * e, s[i + 5] * e), c = tr(s[i + 6] * e, s[i + 7] * e, s[i + 8] * e);
          // (x, y, z) STL -> (x, z, -y) WebGL
          const P = [[a[0], a[2], -a[1]], [b[0], b[2], -b[1]], [c[0], c[2], -c[1]]];
          const ux = P[1][0] - P[0][0], uy = P[1][1] - P[0][1], uz = P[1][2] - P[0][2];
          const vx = P[2][0] - P[0][0], vy = P[2][1] - P[0][1], vz = P[2][2] - P[0][2];
          let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
          const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
          for (const q of P) {
            data[o++] = q[0]; data[o++] = q[1]; data[o++] = q[2];
            data[o++] = nx; data[o++] = ny; data[o++] = nz; data[o++] = ip;
            if (q[0] < x0) x0 = q[0]; if (q[0] > x1) x1 = q[0];
            if (q[1] < y0) y0 = q[1]; if (q[1] > y1) y1 = q[1];
            if (q[2] < z0) z0 = q[2]; if (q[2] > z1) z1 = q[2];
          }
        }
        this.suitFil[ip] = !p.fixe;
        this.couleurs[ip] = hexVersRGB(p.fixe ? p.couleur : (p.couleur || this.o.couleur));
      });
      // posé sur le plateau (y = 0) et centré
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      for (let i = 0; i < data.length; i += 7) { data[i] -= cx; data[i + 1] -= y0; data[i + 2] -= cz; }
      const h = y1 - y0;
      this.centre = [0, h / 2, 0];
      this.rayon = Math.max(1e-3, Math.hypot(x1 - x0, h, z1 - z0) / 2);
      this.empreinte = [(x1 - x0) / 2, (z1 - z0) / 2];
      this.hauteur = h;
      if (!this.vbo) this.vbo = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      this.nbSommets = total;
      this.zoom = 1;
      this.dessiner();
      this._boucle();
    }

    // change la couleur du filament (les pièces "fixe" gardent la leur)
    couleur(hex) {
      this.o.couleur = hex;
      const c = hexVersRGB(hex);
      this.suitFil.forEach((s, i) => { if (s) this.couleurs[i] = c; });
      this.dessiner();
    }

    reinitialiser() { this.lacet = this.lacet0; this.tangage = this.tangage0; this.zoom = 1; this.derniereAction = 0; this.dessiner(); }
    autoRotation(v) { this.auto = v; this.derniereAction = 0; this._boucle(); }
    zoomer(f) { this.zoom = Math.min(4, Math.max(0.25, this.zoom * f)); this.derniereAction = performance.now(); this.dessiner(); }
    vue(lacet, tangage) { this.lacet = lacet; this.tangage = tangage; this.dessiner(); }

    // image PNG de la vue actuelle (pour les vignettes)
    photo(type, qualite) { this.dessiner(); return this.canvas.toDataURL(type || "image/png", qualite); }

    _taille() {
      const c = this.canvas, dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(c.clientWidth * dpr)), h = Math.max(1, Math.round(c.clientHeight * dpr));
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      return [w, h];
    }

    dessiner() {
      const gl = this.gl;
      const [w, h] = this.o.tailleFixe || this._taille();
      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      if (!this.nbSommets) return;
      const fov = 35 * Math.PI / 180, aspect = w / h;
      const fovMin = aspect < 1 ? 2 * Math.atan(Math.tan(fov / 2) * aspect) : fov;
      const dist = this.rayon / Math.sin(fovMin / 2) * 0.98 / this.zoom;
      const cp = Math.cos(this.tangage), c = this.centre;
      const oeil = [c[0] + dist * cp * Math.sin(this.lacet), c[1] + dist * Math.sin(this.tangage), c[2] + dist * cp * Math.cos(this.lacet)];
      const demiPlateau = Math.max(this.rayon * 2.2, 10);
      const near = Math.max(dist - this.rayon * 3, dist * 0.02), far = dist + demiPlateau * 2 + this.rayon;
      const V = M4.lookAt(oeil, c, [0, 1, 0]);
      const VP = M4.mul(M4.perspective(fov, aspect, near, far), V);
      const pxMonde = 2 * dist * Math.tan(fov / 2) / h;            // taille d'un pixel (mm) au centre
      const pxParCouche = 0.2 / pxMonde;
      const lignes = Math.min(1, Math.max(0, (pxParCouche - 1.6) / 2.5));

      gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND);
      gl.disable(gl.CULL_FACE);
      const m = this.pm;
      gl.useProgram(m.p);
      gl.uniformMatrix4fv(m.u.uVP, false, VP);
      gl.uniformMatrix4fv(m.u.uV, false, V);
      gl.uniform3fv(m.u.uCouleurs, new Float32Array(this.couleurs.flat()));
      gl.uniform1f(m.u.uCouche, 0.2);
      gl.uniform1f(m.u.uLignes, lignes);
      gl.uniform1f(m.u.uSol, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
      gl.enableVertexAttribArray(m.a.aPos); gl.vertexAttribPointer(m.a.aPos, 3, gl.FLOAT, false, 28, 0);
      gl.enableVertexAttribArray(m.a.aNor); gl.vertexAttribPointer(m.a.aNor, 3, gl.FLOAT, false, 28, 12);
      gl.enableVertexAttribArray(m.a.aPiece); gl.vertexAttribPointer(m.a.aPiece, 1, gl.FLOAT, false, 28, 24);
      gl.drawArrays(gl.TRIANGLES, 0, this.nbSommets);
      gl.disableVertexAttribArray(m.a.aNor); gl.disableVertexAttribArray(m.a.aPiece);

      // plateau quadrillé (transparent), dessiné après le modèle
      if (this.tangage > -0.02) {
        const p = this.pp;
        gl.useProgram(p.p);
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
        const pasCibles = [1, 2, 5, 10, 20, 50, 100];
        const pas = pasCibles.find(s => demiPlateau * 2 / s <= 30) || 100;
        gl.uniformMatrix4fv(p.u.uVP, false, VP);
        gl.uniform3f(p.u.uCentre, 0, -0.02 * this.rayon / 50, 0);
        gl.uniform1f(p.u.uDemi, demiPlateau);
        gl.uniform1f(p.u.uPas, pas);
        gl.uniform1f(p.u.uPx, pxMonde * 1.1);
        gl.uniform2f(p.u.uEmpreinte, this.empreinte[0], this.empreinte[1]);
        gl.uniform3f(p.u.uTeinte, 0.66, 0.40, 0.98);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
        gl.enableVertexAttribArray(p.a.aXZ); gl.vertexAttribPointer(p.a.aXZ, 2, gl.FLOAT, false, 0, 0);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        gl.depthMask(true); gl.disable(gl.BLEND);
      }
    }

    _boucle() {
      if (this.enBoucle || !this.auto || !this.visible || !this.nbSommets || this.o.tailleFixe) return;
      this.enBoucle = true;
      let avant = performance.now();
      const pas = now => {
        if (!this.auto || !this.visible) { this.enBoucle = false; return; }
        const dt = Math.min(0.05, (now - avant) / 1000); avant = now;
        if (!this.pointeurs.size && now - this.derniereAction > 2500) {
          this.lacet += dt * this.o.vitesse;
          this.dessiner();
        }
        requestAnimationFrame(pas);
      };
      requestAnimationFrame(pas);
    }

    _observer() {
      if ("IntersectionObserver" in window) {
        this.io = new IntersectionObserver(es => { this.visible = es[es.length - 1].isIntersecting; if (this.visible) { this.dessiner(); this._boucle(); } });
        this.io.observe(this.canvas);
      }
      if ("ResizeObserver" in window) {
        this.ro = new ResizeObserver(() => this.dessiner());
        this.ro.observe(this.canvas);
      } else addEventListener("resize", () => this.dessiner());
      document.addEventListener("visibilitychange", () => { this.visible = !document.hidden; if (this.visible) this._boucle(); });
    }

    _evenements() {
      const c = this.canvas;
      let precedent = null;
      const dist2 = () => { const [a, b] = [...this.pointeurs.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
      c.addEventListener("pointerdown", e => {
        c.setPointerCapture && c.setPointerCapture(e.pointerId);
        this.pointeurs.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (this.pointeurs.size === 2) precedent = dist2();
        this.derniereAction = performance.now();
        c.classList.add("tire");
      });
      c.addEventListener("pointermove", e => {
        const p = this.pointeurs.get(e.pointerId);
        if (!p) return;
        const dx = e.clientX - p.x, dy = e.clientY - p.y;
        p.x = e.clientX; p.y = e.clientY;
        if (this.pointeurs.size === 1) {
          this.lacet -= dx * 0.009;
          this.tangage = Math.min(1.45, Math.max(0.02, this.tangage + dy * 0.007));
        } else if (this.pointeurs.size === 2) {
          const d = dist2();
          if (precedent) this.zoom = Math.min(4, Math.max(0.25, this.zoom * d / precedent));
          precedent = d;
        }
        this.derniereAction = performance.now();
        this.dessiner();
      });
      const fin = e => {
        this.pointeurs.delete(e.pointerId);
        if (this.pointeurs.size < 2) precedent = null;
        if (!this.pointeurs.size) c.classList.remove("tire");
        this.derniereAction = performance.now();
      };
      c.addEventListener("pointerup", fin);
      c.addEventListener("pointercancel", fin);
      c.addEventListener("wheel", e => {
        e.preventDefault();
        this.zoomer(Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.05 : 0.0015)));
      }, { passive: false });
      c.addEventListener("dblclick", () => this.reinitialiser());
      c.addEventListener("keydown", e => {
        const k = { ArrowLeft: [0.15, 0], ArrowRight: [-0.15, 0], ArrowUp: [0, -0.1], ArrowDown: [0, 0.1] }[e.key];
        if (k) { e.preventDefault(); this.lacet += k[0]; this.tangage = Math.min(1.45, Math.max(0.02, this.tangage + k[1])); this.derniereAction = performance.now(); this.dessiner(); }
        else if (e.key === "+" || e.key === "=") this.zoomer(1.15);
        else if (e.key === "-") this.zoomer(1 / 1.15);
      });
    }

    liberer() {
      if (this.io) this.io.disconnect();
      if (this.ro) this.ro.disconnect();
      this.auto = false;
      const ext = this.gl.getExtension("WEBGL_lose_context");
      if (ext) ext.loseContext();
    }
  }

  Visionneuse.disponible = () => {
    try { const c = document.createElement("canvas"); return !!(c.getContext("webgl") || c.getContext("experimental-webgl")); }
    catch (e) { return false; }
  };
  Visionneuse.transformeur = transformeur;
  Visionneuse.MAX_PIECES = 8;   // couleurs différentes possibles dans une même vue
  return Visionneuse;
})();
