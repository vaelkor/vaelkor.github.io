/* Gravité — moteur physique (N corps, leapfrog, fusions, effets) */
'use strict';
(function () {
  const GV = window.GV = window.GV || {};
  const G = GV.G = 500;           // constante gravitationnelle du jeu
  const TRL = GV.TRL = 90;        // longueur max des traînées
  const SRC_MIN = 8;              // masse mini pour attirer les autres
  const SEUIL = GV.SEUIL = { planete: 3, geante: 40, etoile: 900, supernova: 12000 };
  const MAX_CORPS = GV.MAX_CORPS = 700;
  const PCAP = GV.PCAP = 9000;    // particules de galaxie / disque
  const FXCAP = GV.FXCAP = 3000;  // débris visuels

  GV.TYPES = {
    asteroide: { nom: 'Astéroïde', tailles: [0.2, 0.5, 1.2], rang: 0 },
    comete:    { nom: 'Comète', tailles: [0.5, 1, 2], rang: 1 },
    planete:   { nom: 'Planète', tailles: [4, 12, 30], rang: 2 },
    geante:    { nom: 'Géante gazeuse', tailles: [80, 150, 320], rang: 3 },
    etoile:    { nom: 'Étoile', tailles: [1500, 4000, 8000], rang: 4 },
    trounoir:  { nom: 'Trou noir', tailles: [8000, 20000, 50000], rang: 5 },
    repulseur: { nom: 'Répulseur', tailles: [3000, 8000, 20000], rang: 6 }
  };

  // ---------- apparence ----------
  GV.LOOKS = {
    terre:   { c: '#4f9dff', b: '#2b6cb0', atm: '#8fd0ff' },
    desert:  { c: '#e0995a', b: '#b8652e', atm: '#ffc89a' },
    glace:   { c: '#bfe6ff', b: '#86bfe6', atm: '#e0f6ff' },
    lave:    { c: '#ff6a2a', b: '#3a1a14', atm: '#ff9a6a' },
    alien:   { c: '#b57cff', b: '#6d28d9', atm: '#f0abfc' },
    roche:   { c: '#a99a8c', b: '#6f645b', atm: '#d8cfc6' },
    jupiter: { c: '#e0b98e', b: '#b5835a', atm: '#ffe2c0' },
    saturne: { c: '#eedc9e', b: '#c9ad6a', atm: '#fff2c8' },
    neptune: { c: '#4f86f0', b: '#2f5cc8', atm: '#9fc0ff' },
    urane:   { c: '#8fe6ee', b: '#5fc0cc', atm: '#d0fbff' },
    violette:{ c: '#c084fc', b: '#7c3aed', atm: '#f9a8d4' },
    asteroide:{ c: '#9c8f84', b: '#5d544d', atm: '#cfc3b8' },
    comete:  { c: '#bff4ff', b: '#7dd3fc', atm: '#e0fbff' },
    repulseur:{ c: '#f472b6', b: '#a855f7', atm: '#fbcfe8' },
    trounoir:{ c: '#ffb070', b: '#000000', atm: '#f472b6' }
  };
  const LOOKS_ROCHE = ['terre', 'desert', 'glace', 'lave', 'alien', 'roche', 'terre', 'desert'];
  const LOOKS_GAZ = ['jupiter', 'saturne', 'neptune', 'urane', 'violette', 'jupiter'];
  function pick(a) { return a[(Math.random() * a.length) | 0]; }
  GV.pick = pick;

  function couleurEtoile(m) {
    if (m < 2200) return '#ff9a5c';
    if (m < 3200) return '#ffc56b';
    if (m < 6000) return '#fff0c8';
    if (m < 10000) return '#d6e4ff';
    return '#a9c8ff';
  }
  GV.couleurEtoile = couleurEtoile;

  // ---------- noms ----------
  const PRE = ['Ys', 'Val', 'Skal', 'Fen', 'Bry', 'Hel', 'Nor', 'Ask', 'Ul', 'Thra', 'Vor', 'Ei', 'Mjo', 'Gri', 'Sva', 'Ky', 'Ae', 'Run', 'Hrim', 'Frey', 'Ing', 'Sig', 'Tyr', 'Ost', 'Lun', 'Zeph', 'Ori', 'Vel', 'Kael', 'Myr', 'Bal', 'Jor', 'Sol', 'Hœ', 'Ra', 'Dag'];
  const MID = ['', '', 'a', 'e', 'i', 'o', 'y', 'ar', 'or', 'ir', 'en', 'un', 'al'];
  const SUF = ['heim', 'dur', 'gard', 'mir', 'ra', 'nis', 'vik', 'dal', 'thor', 'ka', 'lyn', 'rok', 'sil', 'fjall', 'ion', 'ara', 'ex', 'is', 'ur', 'ona', 'grim', 'vald', 'ris', 'ta'];
  function nomBase() {
    let s = pick(PRE) + pick(MID) + pick(SUF);
    s = s.replace(/([aeiouy])\1+/g, '$1');
    return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
  }
  function nomAleatoire(type) {
    const n = nomBase();
    switch (type) {
      case 'asteroide': return n + '-' + (10 + ((Math.random() * 990) | 0));
      case 'comete': return 'Comète ' + n;
      case 'trounoir': return pick(['Gouffre de ', 'Abysse ', 'Œil de ']) + n;
      case 'repulseur': return 'Répulseur ' + n;
      case 'etoile': return Math.random() < 0.25 ? n + ' ' + pick(['Prime', 'Major', 'Minor', 'Nova']) : n;
      default: return Math.random() < 0.2 ? n + ' ' + pick(['b', 'c', 'II', 'IV', 'Prime']) : n;
    }
  }
  GV.nomBase = nomBase; GV.nomAleatoire = nomAleatoire;

  // ---------- état ----------
  const S = GV.S = {
    corps: [], t: 0, nextId: 1,
    pN: 0,
    px: new Float32Array(PCAP), py: new Float32Array(PCAP),
    pvx: new Float32Array(PCAP), pvy: new Float32Array(PCAP),
    pax: new Float32Array(PCAP), pay: new Float32Array(PCAP),
    pc: new Uint8Array(PCAP),
    fN: 0,
    fx: new Float32Array(FXCAP), fy: new Float32Array(FXCAP),
    fvx: new Float32Array(FXCAP), fvy: new Float32Array(FXCAP),
    fl: new Float32Array(FXCAP), fm: new Float32Array(FXCAP), fs: new Float32Array(FXCAP),
    fc: new Uint8Array(FXCAP),
    flashs: [], ondes: [], fantomes: [],
    orbAcc: 0, nsrc: 0, morts: 0
  };
  GV.fxCap = FXCAP;

  // palette dynamique des débris
  const PAL = GV.PAL = [];
  const PALIDX = {};
  function coulIdx(c) {
    let i = PALIDX[c];
    if (i === undefined) { if (PAL.length >= 250) return 0; i = PAL.length; PAL.push(c); PALIDX[c] = i; }
    return i;
  }
  GV.coulIdx = coulIdx;

  GV.ecouteurs = {};
  function evt(nom, a, b, c) { const h = GV.ecouteurs[nom]; if (h) h(a, b, c); }
  GV.evt = evt;

  // ---------- corps ----------
  function rayon(type, m) {
    switch (type) {
      case 'asteroide': return 1.5 * Math.cbrt(m) + 0.4;
      case 'comete': return 1.3 * Math.cbrt(m) + 0.5;
      case 'planete': return 1.6 * Math.cbrt(m);
      case 'geante': return 1.9 * Math.cbrt(m);
      case 'etoile': return 1.15 * Math.cbrt(m);
      case 'trounoir': return 0.4 * Math.cbrt(m);
      case 'repulseur': return 5 + 0.25 * Math.cbrt(m);
    }
    return 2;
  }
  function rCol(b) { return b.type === 'trounoir' ? b.r * 2.4 : b.r; }
  GV.rCol = rCol;

  function majCorps(b) {
    b.r = rayon(b.type, b.m);
    b.eps = b.type === 'trounoir' ? b.r * 0.6 : b.type === 'etoile' ? b.r * 0.3 : Math.max(0.5, b.r * 0.35);
    b.src = b.type === 'repulseur' || (b.m >= SRC_MIN && b.type !== 'comete');
    b.fixe = b.type === 'repulseur';
    if (b.type === 'etoile') b.couleur = couleurEtoile(b.m);
    else b.couleur = GV.LOOKS[b.look].c;
  }
  GV.majCorps = majCorps;

  function lookPour(type) {
    if (type === 'planete') return pick(LOOKS_ROCHE);
    if (type === 'geante') return pick(LOOKS_GAZ);
    if (type === 'asteroide' || type === 'comete' || type === 'repulseur' || type === 'trounoir') return type;
    return 'roche';
  }

  function ajouter(type, x, y, vx, vy, m, o) {
    o = o || {};
    if (S.corps.length >= MAX_CORPS) { evt('plein'); return null; }
    const b = {
      id: S.nextId++, type, x, y, vx, vy, ax: 0, ay: 0, m,
      nom: o.nom || nomAleatoire(type), user: !!o.user, ne: S.t,
      look: o.look || lookPour(type),
      trail: new Float32Array(TRL * 2), tn: 0, ti: 0, tAcc: 0, tInt: 0.05,
      prim: null, boundT: 0, seed: Math.random() * 1000, mange: 0, mangeUser: 0,
      anneaux: o.anneaux !== undefined ? o.anneaux : (type === 'geante' && Math.random() < 0.45),
      tilt: (Math.random() - 0.5) * 0.9, vivant: true, nocol: o.nocol || 0,
      vLance: o.vLance || 0, dLance: o.dLance || 0, tex: null, texLook: ''
    };
    if (type === 'etoile' && o.look === undefined) b.look = 'roche';
    majCorps(b);
    S.corps.push(b);
    accSur(b);
    return b;
  }
  GV.ajouter = ajouter;

  function tuer(b, sansFantome) {
    if (!b.vivant) return;
    b.vivant = false; S.morts++;
    if (!sansFantome && b.tn > 2) {
      const n = b.tn, pts = new Float32Array(n * 2);
      for (let k = 0; k < n; k++) {
        const i = ((b.ti - n + k) % TRL + TRL) % TRL;
        pts[k * 2] = b.trail[i * 2]; pts[k * 2 + 1] = b.trail[i * 2 + 1];
      }
      S.fantomes.push({ pts, n, c: b.couleur, vie: 1.2, max: 1.2, l: b.src ? 1.4 : 1 });
      if (S.fantomes.length > 60) S.fantomes.shift();
    }
  }
  GV.tuer = tuer;

  function compacter() {
    if (S.morts > 0) {
      S.corps = S.corps.filter(b => b.vivant);
      S.morts = 0;
    }
  }
  GV.compacter = compacter;

  GV.vider = function () {
    S.corps = []; S.pN = 0; S.fN = 0; S.flashs.length = 0; S.ondes.length = 0; S.fantomes.length = 0;
    S.t = 0; S.morts = 0;
  };

  // ---------- particules (galaxies, disques) ----------
  GV.ajouterParticule = function (x, y, vx, vy, c) {
    if (S.pN >= PCAP) return;
    const k = S.pN++;
    S.px[k] = x; S.py[k] = y; S.pvx[k] = vx; S.pvy[k] = vy; S.pax[k] = 0; S.pay[k] = 0; S.pc[k] = c;
  };

  // ---------- débris visuels ----------
  function debris(x, y, vx, vy, vie, taille, coul) {
    if (S.fN >= GV.fxCap) return;
    const k = S.fN++;
    S.fx[k] = x; S.fy[k] = y; S.fvx[k] = vx; S.fvy[k] = vy; S.fl[k] = vie; S.fm[k] = vie; S.fs[k] = taille; S.fc[k] = coulIdx(coul);
  }
  GV.debris = debris;
  function flash(x, y, r, vie, c) { S.flashs.push({ x, y, r, vie, max: vie, c }); if (S.flashs.length > 40) S.flashs.shift(); }
  function onde(x, y, vitesse, vie, c, l) { S.ondes.push({ x, y, r: 0, v: vitesse, vie, max: vie, c, l: l || 3 }); if (S.ondes.length > 30) S.ondes.shift(); }
  GV.flash = flash; GV.onde = onde;

  function gerbe(x, y, vx, vy, n, vmin, vmax, couls, vie, taille) {
    n = Math.min(n, GV.fxCap - S.fN);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.2832, v = vmin + Math.random() * (vmax - vmin);
      debris(x, y, vx + Math.cos(a) * v, vy + Math.sin(a) * v, vie * (0.5 + Math.random()), taille * (0.5 + Math.random()), pick(couls));
    }
  }
  GV.gerbe = gerbe;

  // ---------- gravité ----------
  let cap = 0, sx, sy, sgm, se2, scap, sIdx;
  function assurer(n) {
    if (n <= cap) return;
    cap = Math.max(64, n * 2);
    sx = new Float64Array(cap); sy = new Float64Array(cap); sgm = new Float64Array(cap);
    se2 = new Float64Array(cap); scap = new Float64Array(cap); sIdx = new Int32Array(cap);
  }
  assurer(64);
  const lourds = []; // indices de sources massives (pour les débris)

  function construireSources() {
    const C = S.corps; assurer(C.length + 1);
    let ns = 0; lourds.length = 0;
    for (let i = 0; i < C.length; i++) {
      const b = C[i];
      if (!b.src || !b.vivant) continue;
      sIdx[ns] = i; sx[ns] = b.x; sy[ns] = b.y;
      sgm[ns] = b.type === 'repulseur' ? -G * b.m : G * b.m;
      se2[ns] = b.eps * b.eps;
      scap[ns] = b.type === 'trounoir' ? (b.r * 1.3) * (b.r * 1.3) : b.type === 'etoile' ? b.r * b.r : 0;
      if (b.m >= 60 || b.type === 'repulseur') lourds.push(ns);
      ns++;
    }
    S.nsrc = ns;
    return ns;
  }

  function accSur(b) {
    const ns = construireSources(); const C = S.corps;
    let ax = 0, ay = 0; const e = b.eps * b.eps;
    for (let s = 0; s < ns; s++) {
      if (C[sIdx[s]] === b) continue;
      const dx = sx[s] - b.x, dy = sy[s] - b.y;
      const d2 = dx * dx + dy * dy + se2[s] + e, inv = 1 / (d2 * Math.sqrt(d2));
      ax += sgm[s] * dx * inv; ay += sgm[s] * dy * inv;
    }
    b.ax = ax; b.ay = ay;
  }
  GV.accSur = accSur;

  function accel() {
    const C = S.corps, n = C.length;
    const ns = construireSources();
    for (let i = 0; i < n; i++) { C[i].ax = 0; C[i].ay = 0; }
    // paires source-source (symétrique)
    for (let a = 0; a < ns; a++) {
      const A = C[sIdx[a]]; let ax = 0, ay = 0;
      const xa = sx[a], ya = sy[a], ea = se2[a], ga = sgm[a];
      for (let c = a + 1; c < ns; c++) {
        const dx = sx[c] - xa, dy = sy[c] - ya;
        const d2 = dx * dx + dy * dy + ea + se2[c], inv = 1 / (d2 * Math.sqrt(d2));
        ax += sgm[c] * dx * inv; ay += sgm[c] * dy * inv;
        const B = C[sIdx[c]]; B.ax -= ga * dx * inv; B.ay -= ga * dy * inv;
      }
      A.ax += ax; A.ay += ay;
    }
    // corps légers
    for (let i = 0; i < n; i++) {
      const b = C[i]; if (b.src) continue;
      const e = b.eps * b.eps, x = b.x, y = b.y; let ax = 0, ay = 0;
      for (let s = 0; s < ns; s++) {
        const dx = sx[s] - x, dy = sy[s] - y;
        const d2 = dx * dx + dy * dy + se2[s] + e, inv = 1 / (d2 * Math.sqrt(d2));
        ax += sgm[s] * dx * inv; ay += sgm[s] * dy * inv;
      }
      b.ax = ax; b.ay = ay;
    }
    // particules
    const pN = S.pN, px = S.px, py = S.py, pax = S.pax, pay = S.pay, pc = S.pc;
    let morts = 0;
    for (let k = 0; k < pN; k++) {
      const x = px[k], y = py[k]; let ax = 0, ay = 0;
      for (let s = 0; s < ns; s++) {
        const dx = sx[s] - x, dy = sy[s] - y, r2 = dx * dx + dy * dy;
        if (r2 < scap[s]) { pc[k] = 255; morts++; }
        const d2 = r2 + se2[s] + 1, inv = 1 / (d2 * Math.sqrt(d2));
        ax += sgm[s] * dx * inv; ay += sgm[s] * dy * inv;
      }
      pax[k] = ax; pay[k] = ay;
    }
    if (morts) compacterParticules();
  }
  GV.accel = accel;

  function compacterParticules() {
    let j = 0; const pc = S.pc;
    for (let k = 0; k < S.pN; k++) {
      if (pc[k] === 255) continue;
      if (j !== k) {
        S.px[j] = S.px[k]; S.py[j] = S.py[k]; S.pvx[j] = S.pvx[k]; S.pvy[j] = S.pvy[k];
        S.pax[j] = S.pax[k]; S.pay[j] = S.pay[k]; pc[j] = pc[k];
      }
      j++;
    }
    S.pN = j;
  }

  // ---------- collisions ----------
  const ordre = [];
  function collisions() {
    const C = S.corps, n = C.length; if (n < 2) return;
    ordre.length = 0;
    for (let i = 0; i < n; i++) { const b = C[i]; b._g = b.x - rCol(b); ordre.push(b); }
    ordre.sort((a, b) => a._g - b._g);
    const t = S.t;
    for (let i = 0; i < n; i++) {
      const a = ordre[i]; if (!a.vivant) continue;
      for (let j = i + 1; j < n; j++) {
        if (!a.vivant) break;
        const b = ordre[j];
        const ra = rCol(a);
        if (b._g > a.x + ra) break;
        if (!b.vivant) continue;
        if (a.nocol > t || b.nocol > t) continue;
        if (a.type === 'asteroide' && b.type === 'asteroide' && !a.user && !b.user) continue;
        const dx = b.x - a.x, dy = b.y - a.y, rr = ra + rCol(b);
        if (dx * dx + dy * dy < rr * rr * (a.type === 'trounoir' || b.type === 'trounoir' ? 1 : 0.81)) {
          // deux trous noirs: utiliser l'horizon, pas la zone de capture
          if (a.type === 'trounoir' && b.type === 'trounoir') {
            const rh = (a.r + b.r) * 1.6; if (dx * dx + dy * dy > rh * rh) continue;
          }
          fusion(a, b);
        }
      }
    }
  }

  function dominant(a, b) {
    const ra = GV.TYPES[a.type].rang, rb = GV.TYPES[b.type].rang;
    if (ra !== rb) return ra > rb ? [a, b] : [b, a];
    return a.m >= b.m ? [a, b] : [b, a];
  }

  function fusion(a, b) {
    if (a.type === 'repulseur' || b.type === 'repulseur') {
      if (a.type === 'repulseur' && b.type === 'repulseur') return;
      const v = a.type === 'repulseur' ? b : a;
      gerbe(v.x, v.y, v.vx * 0.3, v.vy * 0.3, 14 + v.r * 3, 30, 160, [v.couleur, '#f472b6', '#ffffff'], 0.9, 1.6);
      flash(v.x, v.y, v.r * 6 + 10, 0.4, '#f472b6');
      tuer(v); evt('impact', v, 0.4);
      return;
    }
    const [s, l] = dominant(a, b);
    const M = s.m + l.m;
    const dvx = l.vx - s.vx, dvy = l.vy - s.vy, vrel = Math.hypot(dvx, dvy);
    const mu = s.m * l.m / M, E = 0.5 * mu * vrel * vrel;
    const cx = l.x + (s.x - l.x) * (l.r / (s.r + l.r + 1e-6)), cy = l.y + (s.y - l.y) * (l.r / (s.r + l.r + 1e-6));
    const vcx = (s.m * s.vx + l.m * l.vx) / M, vcy = (s.m * s.vy + l.m * l.vy) / M;

    if (s.type === 'trounoir') {
      s.mange++; if (l.user) s.mangeUser++;
      gerbe(l.x, l.y, (l.vx + s.vx) / 2, (l.vy + s.vy) / 2, Math.min(60, 8 + l.r * 4), 20, 90, [l.couleur, '#ffb070', '#f472b6'], 0.8, 1.4);
      flash(s.x, s.y, s.r * 5 + l.r * 3, 0.5, '#ffb070');
      onde(s.x, s.y, 60 + l.r * 6, 0.7, '#f472b6', 2);
      if (l.type === 'trounoir') {
        flash(s.x, s.y, 500, 2, '#f0abfc'); onde(s.x, s.y, 420, 2.4, '#a855f7', 6); onde(s.x, s.y, 300, 2.8, '#f472b6', 4);
        s.noyau = s.noyau && l.noyau ? false : s.noyau;
        evt('fusionTN', s, l);
      } else evt('avale', s, l);
    } else {
      const n = Math.max(3, Math.min(90, Math.sqrt(E) / 14));
      const fort = Math.min(1, Math.sqrt(E) / 1500);
      flash(cx, cy, l.r * 4 + s.r * 1.2 + Math.sqrt(E) * 0.05, 0.35 + fort * 0.5, s.type === 'etoile' ? s.couleur : '#ffd9a8');
      gerbe(cx, cy, vcx, vcy, n, vrel * 0.1 + 10, vrel * 0.6 + 40, [s.couleur, l.couleur, '#ffe3b0', '#ffffff'], 1.2, 1.5);
      if (fort > 0.25) onde(cx, cy, 120 + 300 * fort, 0.6, '#ffd9a8', 2);
      evt('impact', s, fort, l);
    }

    s.x = (s.m * s.x + l.m * l.x) / M; s.y = (s.m * s.y + l.m * l.y) / M;
    s.vx = vcx; s.vy = vcy; s.m = M;
    s.ax = (s.ax * (M - l.m) + l.ax * l.m) / M; s.ay = (s.ay * (M - l.m) + l.ay * l.m) / M;
    l.dans = s;
    tuer(l);

    // fragments lors des chocs violents entre planètes
    if ((s.type === 'planete' || s.type === 'geante') && (l.type === 'planete' || l.type === 'geante') && S.corps.length < MAX_CORPS - 10) {
      const vesc = Math.sqrt(2 * G * M / (s.r + l.r));
      if (vrel > vesc * 1.15) {
        const nf = 3 + ((Math.random() * 3) | 0);
        const fm = Math.max(0.3, M * 0.035);
        if (fm < 3) {
          for (let i = 0; i < nf; i++) {
            s.m -= fm;
            const ang = Math.random() * 6.2832, rr = (s.r + 2) * 1.7;
            const v = vesc * (0.7 + Math.random() * 0.6);
            ajouter('asteroide', s.x + Math.cos(ang) * rr, s.y + Math.sin(ang) * rr,
              s.vx + Math.cos(ang) * v, s.vy + Math.sin(ang) * v, fm, { nocol: S.t + 0.6, look: 'roche' });
          }
        }
      }
    }
    evoluer(s);
    majCorps(s);
  }

  function evoluer(s) {
    const old = s.type;
    if (s.type === 'asteroide' && s.m >= SEUIL.planete) { s.type = 'planete'; s.look = pick(LOOKS_ROCHE); }
    if (s.type === 'comete' && s.m >= SEUIL.planete) { s.type = 'planete'; s.look = 'glace'; }
    if (s.type === 'planete' && s.m >= SEUIL.geante) { s.type = 'geante'; s.look = pick(LOOKS_GAZ); }
    if (s.type === 'geante' && s.m >= SEUIL.etoile) {
      s.type = 'etoile';
      majCorps(s);
      flash(s.x, s.y, 220, 1.2, '#fff0c8');
      onde(s.x, s.y, 260, 1.4, '#ffd27a', 4);
      gerbe(s.x, s.y, s.vx, s.vy, 120, 40, 260, ['#fff0c8', '#ffd27a', '#ffb070'], 1.4, 2);
      evt('naissance', s);
    }
    if (s.type === 'etoile' && s.m >= SEUIL.supernova) supernova(s);
    if (old !== s.type) { s.tex = null; evt('evolution', s, old); }
  }

  function supernova(s) {
    const C = S.corps;
    flash(s.x, s.y, 900, 2.2, '#ffffff');
    flash(s.x, s.y, 450, 1.4, '#a9c8ff');
    onde(s.x, s.y, 520, 2.6, '#f472b6', 8);
    onde(s.x, s.y, 340, 3.0, '#a855f7', 5);
    onde(s.x, s.y, 700, 1.6, '#ffffff', 3);
    gerbe(s.x, s.y, s.vx, s.vy, 700, 60, 520, ['#ffffff', '#a9c8ff', '#f472b6', '#c084fc', '#ffb070', '#fff0c8'], 2.6, 2.4);
    const R = 900;
    for (const b of C) {
      if (b === s || !b.vivant || b.fixe) continue;
      const dx = b.x - s.x, dy = b.y - s.y, d = Math.hypot(dx, dy) + 1e-6;
      if (d < R) {
        const k = 320 * (1 - d / R) / (1 + b.m / 3000);
        b.vx += dx / d * k; b.vy += dy / d * k;
      }
    }
    for (let k = 0; k < S.pN; k++) {
      const dx = S.px[k] - s.x, dy = S.py[k] - s.y, d = Math.hypot(dx, dy) + 1e-6;
      if (d < R) { const f = 320 * (1 - d / R); S.pvx[k] += dx / d * f; S.pvy[k] += dy / d * f; }
    }
    s.type = 'trounoir'; s.look = 'trounoir'; s.m *= 0.5; s.tex = null;
    s.nom = 'Gouffre de ' + s.nom.split(' ').pop();
    majCorps(s);
    evt('supernova', s);
  }
  GV.supernova = supernova;

  // ---------- orbites (qui tourne autour de qui) ----------
  function majOrbites(dt) {
    const C = S.corps;
    for (const b of C) {
      if (b.fixe) continue;
      let best = null, bestA = 0;
      const ratio = (b.type === 'etoile' || b.type === 'trounoir') ? 0.2 : 2;
      for (const s of C) {
        if (s === b || !s.src || s.type === 'repulseur' || s.m < b.m * ratio) continue;
        const dx = s.x - b.x, dy = s.y - b.y, d2 = dx * dx + dy * dy + 1;
        const a = s.m / d2;
        if (a > bestA) { bestA = a; best = s; }
      }
      if (!best) { b.prim = null; b.boundT = 0; b.tInt = 0.05; continue; }
      const dx = best.x - b.x, dy = best.y - b.y, d = Math.sqrt(dx * dx + dy * dy) + 1e-6;
      const vx = b.vx - best.vx, vy = b.vy - best.vy;
      const mu = G * (best.m + b.m);
      const e = 0.5 * (vx * vx + vy * vy) - mu / d;
      if (e < 0) {
        const a = -mu / (2 * e);
        const T = 2 * Math.PI * Math.sqrt(a * a * a / mu);
        b.periode = T;
        b.tInt = Math.min(0.3, Math.max(0.016, T * 0.8 / TRL));
        if (b.prim === best) b.boundT += dt; else { b.prim = best; b.boundT = 0; }
      } else {
        b.prim = null; b.boundT = 0; b.periode = 0; b.tInt = 0.05;
        b.primLibre = best;
      }
      b.primProche = best;
    }
  }
  GV.majOrbites = majOrbites;

  // ---------- un pas de simulation ----------
  function pas(dt) {
    const C = S.corps, h = dt * 0.5;
    for (let i = 0; i < C.length; i++) {
      const b = C[i]; if (b.fixe) { b.vx = b.vy = 0; continue; }
      b.vx += b.ax * h; b.vy += b.ay * h; b.x += b.vx * dt; b.y += b.vy * dt;
    }
    const pN = S.pN, px = S.px, py = S.py, pvx = S.pvx, pvy = S.pvy, pax = S.pax, pay = S.pay;
    for (let k = 0; k < pN; k++) {
      pvx[k] += pax[k] * h; pvy[k] += pay[k] * h; px[k] += pvx[k] * dt; py[k] += pvy[k] * dt;
    }
    collisions();
    compacter();
    accel();
    const C2 = S.corps;
    for (let i = 0; i < C2.length; i++) {
      const b = C2[i]; if (b.fixe) continue;
      b.vx += b.ax * h; b.vy += b.ay * h;
    }
    for (let k = 0; k < S.pN; k++) { pvx[k] += pax[k] * h; pvy[k] += pay[k] * h; }
    frictionNoyaux(dt);
    S.t += dt;

    // traînées
    for (let i = 0; i < C2.length; i++) {
      const b = C2[i];
      b.tAcc += dt;
      if (b.tAcc >= b.tInt) {
        b.tAcc = 0;
        b.trail[b.ti * 2] = b.x; b.trail[b.ti * 2 + 1] = b.y;
        b.ti = (b.ti + 1) % TRL; if (b.tn < TRL) b.tn++;
      }
    }
    // débris
    majDebris(dt);
    S.orbAcc += dt;
    if (S.orbAcc >= 0.2) { majOrbites(S.orbAcc); S.orbAcc = 0; evt('orbites'); }
  }
  GV.pas = pas;

  // friction dynamique (simplifiée) entre noyaux de galaxies : ils finissent par fusionner
  function frictionNoyaux(dt) {
    const C = S.corps; let A = null, B = null;
    for (const b of C) if (b.noyau) { if (!A) A = b; else if (!B) { B = b; break; } }
    if (!B) return;
    const dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy);
    if (d > 520) return;
    const k = 0.07 * (1 - d / 520) * dt, M = A.m + B.m;
    const dvx = B.vx - A.vx, dvy = B.vy - A.vy;
    A.vx += k * dvx * B.m / M; A.vy += k * dvy * B.m / M;
    B.vx -= k * dvx * A.m / M; B.vy -= k * dvy * A.m / M;
  }

  function majDebris(dt) {
    let j = 0;
    const nl = lourds.length;
    const amort = Math.max(0, 1 - 0.25 * dt);
    for (let k = 0; k < S.fN; k++) {
      let l = S.fl[k] - dt; if (l <= 0) continue;
      let x = S.fx[k], y = S.fy[k], vx = S.fvx[k], vy = S.fvy[k];
      for (let q = 0; q < nl; q++) {
        const s = lourds[q]; const dx = sx[s] - x, dy = sy[s] - y;
        const d2 = dx * dx + dy * dy + se2[s] + 4, inv = 1 / (d2 * Math.sqrt(d2));
        vx += sgm[s] * dx * inv * dt; vy += sgm[s] * dy * inv * dt;
      }
      vx *= amort; vy *= amort; x += vx * dt; y += vy * dt;
      S.fx[j] = x; S.fy[j] = y; S.fvx[j] = vx; S.fvy[j] = vy; S.fl[j] = l;
      S.fm[j] = S.fm[k]; S.fs[j] = S.fs[k]; S.fc[j] = S.fc[k];
      j++;
    }
    S.fN = j;
    // queues de comètes
    for (const b of S.corps) {
      if (b.type !== 'comete') continue;
      const L = GV.lumiere(b.x, b.y);
      if (L.I > 0.08 && Math.random() < Math.min(1, L.I) * 0.6) {
        const v = 40 + 60 * Math.random();
        debris(b.x, b.y, b.vx * 0.6 - L.lx * v + (Math.random() - 0.5) * 20, b.vy * 0.6 - L.ly * v + (Math.random() - 0.5) * 20,
          0.8 + Math.random(), 1 + Math.random(), Math.random() < 0.5 ? '#bff4ff' : '#7dd3fc');
      }
    }
  }

  // lumière reçue en (x, y) : intensité + direction vers la source principale
  GV.lumiere = function (x, y) {
    let I = 0, lx = 0, ly = 0, best = 0;
    const C = S.corps;
    for (let i = 0; i < C.length; i++) {
      const s = C[i]; if (s.type !== 'etoile') continue;
      const dx = s.x - x, dy = s.y - y, d2 = dx * dx + dy * dy;
      const L = Math.pow(s.m / 4000, 1.4) * 22500 / (d2 + s.r * s.r * 4);
      I += L;
      if (L > best) { best = L; const d = Math.sqrt(d2) + 1e-6; lx = dx / d; ly = dy / d; }
    }
    return { I, lx, ly };
  };

  // ---------- prédiction de trajectoire ----------
  const pq = { x: new Float64Array(64), y: new Float64Array(64), vx: new Float64Array(64), vy: new Float64Array(64), gm: new Float64Array(64), e2: new Float64Array(64), rc: new Float64Array(64), ax: new Float64Array(64), ay: new Float64Array(64), fx: new Uint8Array(64) };
  GV.predire = function (x, y, vx, vy, duree, out, maxPts) {
    const C = S.corps;
    const srcs = C.filter(b => b.src);
    srcs.sort((a, b) => b.m - a.m);
    const n = Math.min(srcs.length, 60);
    const dyn = n <= 30;
    for (let i = 0; i < n; i++) {
      const s = srcs[i];
      pq.x[i] = s.x; pq.y[i] = s.y; pq.vx[i] = s.vx; pq.vy[i] = s.vy;
      pq.gm[i] = s.type === 'repulseur' ? -G * s.m : G * s.m; pq.e2[i] = s.eps * s.eps;
      pq.rc[i] = rCol(s) + 1; pq.fx[i] = s.fixe ? 1 : 0;
    }
    const steps = 900, dt = duree / steps, every = Math.max(1, Math.round(steps / maxPts));
    let np = 0; out[np++] = x; out[np++] = y;
    let hit = -1;
    for (let st = 0; st < steps; st++) {
      // sources
      if (dyn) {
        for (let i = 0; i < n; i++) { pq.ax[i] = 0; pq.ay[i] = 0; }
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
          const dx = pq.x[j] - pq.x[i], dy = pq.y[j] - pq.y[i];
          const d2 = dx * dx + dy * dy + pq.e2[i] + pq.e2[j], inv = 1 / (d2 * Math.sqrt(d2));
          pq.ax[i] += pq.gm[j] * dx * inv; pq.ay[i] += pq.gm[j] * dy * inv;
          pq.ax[j] -= pq.gm[i] * dx * inv; pq.ay[j] -= pq.gm[i] * dy * inv;
        }
      }
      let ax = 0, ay = 0;
      for (let i = 0; i < n; i++) {
        const dx = pq.x[i] - x, dy = pq.y[i] - y, r2 = dx * dx + dy * dy;
        if (r2 < pq.rc[i] * pq.rc[i]) { hit = i; break; }
        const d2 = r2 + pq.e2[i] + 0.25, inv = 1 / (d2 * Math.sqrt(d2));
        ax += pq.gm[i] * dx * inv; ay += pq.gm[i] * dy * inv;
      }
      if (hit >= 0) break;
      vx += ax * dt; vy += ay * dt; x += vx * dt; y += vy * dt;
      if (dyn) for (let i = 0; i < n; i++) {
        if (pq.fx[i]) continue;
        pq.vx[i] += pq.ax[i] * dt; pq.vy[i] += pq.ay[i] * dt; pq.x[i] += pq.vx[i] * dt; pq.y[i] += pq.vy[i] * dt;
      }
      if (st % every === 0 && np < out.length - 2) { out[np++] = x; out[np++] = y; }
    }
    if (np < out.length - 2) { out[np++] = x; out[np++] = y; }
    return { n: np / 2, hit: hit >= 0 ? srcs[hit] : null };
  };

  // astre dominant à une position (pour l'orbite auto)
  GV.dominantEn = function (x, y, mMin) {
    let best = null, bestA = 0;
    for (const s of S.corps) {
      if (!s.src || s.type === 'repulseur' || s.m < mMin) continue;
      const dx = s.x - x, dy = s.y - y, a = s.m / (dx * dx + dy * dy + 1);
      if (a > bestA) { bestA = a; best = s; }
    }
    return best;
  };

  // énergie (corps sources uniquement, pour les tests)
  GV.energie = function () {
    const C = S.corps.filter(b => b.src && !b.fixe);
    let K = 0, U = 0;
    for (const b of C) K += 0.5 * b.m * (b.vx * b.vx + b.vy * b.vy);
    for (let i = 0; i < C.length; i++) for (let j = i + 1; j < C.length; j++) {
      const a = C[i], b = C[j], dx = a.x - b.x, dy = a.y - b.y;
      U -= G * a.m * b.m / Math.sqrt(dx * dx + dy * dy + a.eps * a.eps + b.eps * b.eps);
    }
    return K + U;
  };
})();
