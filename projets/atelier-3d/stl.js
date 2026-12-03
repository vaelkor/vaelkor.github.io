// stl.js : lecture des fichiers STL et calculs (dimensions, volume, surface, estimation).
// Tout se passe dans le navigateur : aucun fichier n'est envoyé nulle part.
"use strict";

const STL = (() => {

  class ErreurSTL extends Error {}

  const MAX_OCTETS = 200 * 1024 * 1024;   // 200 Mo, au-delà le navigateur risque de ramer

  // ---------- lecture ----------

  // Lit un STL (binaire ou texte) et renvoie { positions: Float32Array (9 nombres par triangle), triangles, format, nom }
  function lire(buffer) {
    if (!(buffer instanceof ArrayBuffer)) throw new ErreurSTL("Impossible de lire ce fichier.");
    const taille = buffer.byteLength;
    if (taille === 0) throw new ErreurSTL("Le fichier est vide.");
    if (taille > MAX_OCTETS) throw new ErreurSTL("Fichier trop lourd (plus de 200 Mo) pour être affiché ici.");
    if (taille < 15) throw new ErreurSTL("Ce fichier est trop petit pour être un STL.");

    const dv = new DataView(buffer);
    // 1) binaire : 80 octets d'en-tête + nombre de triangles + 50 octets par triangle
    if (taille >= 84) {
      const n = dv.getUint32(80, true);
      if (n > 0 && 84 + n * 50 === taille) return lireBinaire(dv, n);
    }
    // 2) texte : commence par "solid" et contient des "facet"
    const debut = latin1(new Uint8Array(buffer, 0, Math.min(taille, 1024)));
    if (/^\s*solid\b/i.test(debut) && /facet|endsolid/i.test(latin1(new Uint8Array(buffer, 0, Math.min(taille, 4096))))) {
      return lireTexte(new TextDecoder("utf-8").decode(buffer), debut);
    }
    // 3) binaire avec quelques octets en trop à la fin (certains logiciels en ajoutent)
    if (taille >= 134) {
      const n = dv.getUint32(80, true);
      if (n > 0 && 84 + n * 50 <= taille && taille - (84 + n * 50) < 4096) return lireBinaire(dv, n);
    }
    throw new ErreurSTL("Ce fichier n'a pas l'air d'être un STL valide (ni binaire, ni texte).");
  }

  function latin1(octets) {
    let s = "";
    for (let i = 0; i < octets.length; i++) s += String.fromCharCode(octets[i]);
    return s;
  }

  function lireBinaire(dv, n) {
    const pos = new Float32Array(n * 9);
    let o = 84;
    for (let t = 0; t < n; t++) {
      o += 12;                                   // on ignore la normale du fichier, on la recalcule
      for (let k = 0; k < 9; k++) {
        const v = dv.getFloat32(o, true); o += 4;
        if (!Number.isFinite(v)) throw new ErreurSTL("Le fichier contient des coordonnées invalides (triangle " + (t + 1) + ").");
        pos[t * 9 + k] = v;
      }
      o += 2;
    }
    const entete = latin1(new Uint8Array(dv.buffer, 0, 80)).replace(/\0.*$/s, "").trim();
    return { positions: pos, triangles: n, format: "binaire", nom: entete };
  }

  function lireTexte(texte, debut) {
    const nom = ((debut.match(/^\s*solid[ \t]*([^\r\n]*)/i) || [])[1] || "").trim();
    const mots = texte.split(/\s+/);
    const vals = [];
    let facettes = 0, fermetures = 0;
    for (let i = 0; i < mots.length; i++) {
      const m = mots[i].toLowerCase();
      if (m === "facet") facettes++;
      else if (m === "endfacet") fermetures++;
      else if (m === "vertex") {
        for (let k = 1; k <= 3; k++) {
          const v = Number(mots[i + k]);
          if (mots[i + k] === undefined || mots[i + k] === "" || !Number.isFinite(v))
            throw new ErreurSTL("Ligne « vertex » illisible dans le fichier (sommet n° " + (vals.length / 3 + 1) + ").");
          vals.push(v);
        }
        i += 3;
      }
    }
    const sommets = vals.length / 3;
    if (sommets === 0) throw new ErreurSTL("Aucun triangle trouvé dans ce fichier STL.");
    if (sommets % 3 !== 0 || sommets / 3 !== facettes || facettes !== fermetures)
      throw new ErreurSTL("Le fichier STL texte est abîmé : des triangles sont incomplets.");
    return { positions: new Float32Array(vals), triangles: facettes, format: "texte", nom };
  }

  // ---------- mesures ----------

  // Boîte englobante, volume (somme des tétraèdres signés), surface, maillage fermé ou non.
  function mesurer(positions) {
    const n = positions.length / 9;
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i < positions.length; i += 3) {
      const x = positions[i], y = positions[i + 1], z = positions[i + 2];
      if (x < x0) x0 = x; if (x > x1) x1 = x;
      if (y < y0) y0 = y; if (y > y1) y1 = y;
      if (z < z0) z0 = z; if (z > z1) z1 = z;
    }
    // calcul autour du centre : plus précis pour les modèles loin de l'origine
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2;
    let vol = 0, surf = 0;
    const p = positions;
    for (let t = 0; t < n; t++) {
      const i = t * 9;
      const ax = p[i] - cx, ay = p[i + 1] - cy, az = p[i + 2] - cz;
      const bx = p[i + 3] - cx, by = p[i + 4] - cy, bz = p[i + 5] - cz;
      const qx = p[i + 6] - cx, qy = p[i + 7] - cy, qz = p[i + 8] - cz;
      // volume signé du tétraèdre (origine, a, b, c) = a · (b × c) / 6
      vol += (ax * (by * qz - bz * qy) + ay * (bz * qx - bx * qz) + az * (bx * qy - by * qx)) / 6;
      // aire = |(b - a) × (c - a)| / 2
      const ux = bx - ax, uy = by - ay, uz = bz - az, vx = qx - ax, vy = qy - ay, vz = qz - az;
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      surf += Math.sqrt(nx * nx + ny * ny + nz * nz) / 2;
    }
    return {
      triangles: n,
      min: [x0, y0, z0], max: [x1, y1, z1],
      taille: [x1 - x0, y1 - y0, z1 - z0],
      volume: Math.abs(vol),           // mm³
      volumeSigne: vol,                // négatif = triangles à l'envers
      surface: surf,                   // mm²
      ferme: n <= 400000 ? estFerme(positions) : null,
    };
  }

  // Un maillage est "fermé" (étanche) si chaque arête est partagée par exactement 2 triangles.
  function estFerme(positions) {
    const n = positions.length / 9;
    if (!n) return false;
    const ids = new Map();
    const id = i => {
      const k = Math.round(positions[i] * 1e4) + "," + Math.round(positions[i + 1] * 1e4) + "," + Math.round(positions[i + 2] * 1e4);
      let v = ids.get(k);
      if (v === undefined) { v = ids.size; ids.set(k, v); }
      return v;
    };
    const aretes = new Map();
    const ajoute = (a, b) => {
      if (a === b) return;
      const k = a < b ? a * 4294967296 + b : b * 4294967296 + a;
      aretes.set(k, (aretes.get(k) || 0) + 1);
    };
    for (let t = 0; t < n; t++) {
      const a = id(t * 9), b = id(t * 9 + 3), c = id(t * 9 + 6);
      ajoute(a, b); ajoute(b, c); ajoute(c, a);
    }
    for (const v of aretes.values()) if (v !== 2) return false;
    return true;
  }

  // Change l'échelle des mesures (s = 1 pour 100 %)
  function aLEchelle(m, s) {
    return Object.assign({}, m, {
      min: m.min.map(v => v * s), max: m.max.map(v => v * s), taille: m.taille.map(v => v * s),
      volume: m.volume * s * s * s, volumeSigne: m.volumeSigne * s * s * s, surface: m.surface * s * s,
    });
  }

  // ---------- plateau ----------

  // taille = [x, y, z] du modèle, plateau = [x, y, z] de l'imprimante (mm)
  // mode : "ok" (tel quel), "tourne" (pivoté de 90° sur le plateau), "couche" (posé sur une autre face), "non"
  function tientSurPlateau(taille, plateau) {
    const eps = 1e-6;
    const tient = d => d[0] <= plateau[0] + eps && d[1] <= plateau[1] + eps && d[2] <= plateau[2] + eps;
    const [x, y, z] = taille;
    const perms = [[x, y, z], [y, x, z], [x, z, y], [z, x, y], [y, z, x], [z, y, x]];
    let echelleMax = 0;
    for (const d of perms) echelleMax = Math.max(echelleMax, Math.min(plateau[0] / d[0], plateau[1] / d[1], plateau[2] / d[2]));
    let mode = "non";
    if (tient(perms[0])) mode = "ok";
    else if (tient(perms[1])) mode = "tourne";
    else if (perms.some(tient)) mode = "couche";
    return { mode, echelleMax };     // echelleMax : échelle max pour que ça rentre (1 = 100 %)
  }

  // ---------- estimation (indicative !) ----------

  const REGLAGES_DEFAUT = {
    remplissage: 0.15,     // 15 %
    parois: 2,             // nombre de périmètres
    largeurLigne: 0.42,    // mm (buse de 0,4)
    hauteurCouche: 0.2,    // mm
    densite: 1.24,         // g/cm³ (PLA)
    diametre: 1.75,        // mm (filament)
    debitMin: 3,           // mm³/s : imprimante prudente / petites pièces
    debitMax: 7,           // mm³/s : imprimante rapide
  };

  // Modèle simple : une "coque" (surface × épaisseur des parois) + l'intérieur rempli à x %.
  function estimer(m, reglages) {
    const r = Object.assign({}, REGLAGES_DEFAUT, reglages || {});
    const epaisseur = r.parois * r.largeurLigne;
    const coque = Math.min(m.volume, m.surface * epaisseur);
    const interieur = Math.max(0, m.volume - coque) * r.remplissage;
    const plastique = coque + interieur;                                // mm³
    const grammes = plastique / 1000 * r.densite;
    const section = Math.PI * (r.diametre / 2) ** 2;                    // mm²
    const metres = plastique / section / 1000;
    const couches = Math.max(1, Math.ceil(m.taille[2] / r.hauteurCouche));
    const tempsMin = plastique / r.debitMax + couches * 1.5;            // secondes
    const tempsMax = plastique / r.debitMin + couches * 4;
    return {
      plastique, grammes, metres, couches, tempsMin, tempsMax,
      grammesMin: grammes * 0.85, grammesMax: grammes * 1.2,
      epaisseur, coque, interieur,
    };
  }

  // ---------- affichage ----------

  const nf = (v, dec) => v.toLocaleString("fr-FR", { minimumFractionDigits: dec, maximumFractionDigits: dec });
  function mm(v) { return nf(v, v >= 100 ? 0 : 1); }
  function dims(t) { return t.map(mm).join(" × ") + " mm"; }
  function volume(v) { return v >= 1000 ? nf(v / 1000, v >= 100000 ? 0 : 1) + " cm³" : nf(v, 0) + " mm³"; }
  function surface(s) { return s >= 10000 ? nf(s / 100, 0) + " cm²" : nf(s, 0) + " mm²"; }
  function grammes(g) { return g < 10 ? nf(g, 1) + " g" : nf(Math.round(g), 0) + " g"; }
  function duree(sec) {
    const min = Math.max(1, Math.round(sec / 60 / 5) * 5 || Math.round(sec / 60));
    if (min < 60) return min + " min";
    const h = Math.floor(min / 60), r = min % 60;
    return h + " h" + (r ? " " + String(r).padStart(2, "0") : "");
  }

  return { lire, mesurer, estFerme, aLEchelle, tientSurPlateau, estimer, REGLAGES_DEFAUT, ErreurSTL, format: { nf, mm, dims, volume, surface, grammes, duree } };
})();
