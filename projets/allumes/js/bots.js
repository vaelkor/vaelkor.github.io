/* Les Allumés — bots : ils lisent le monde (côté hôte) et produisent des entrées comme un vrai joueur. */
(function (root) {
  'use strict';
  var AL = root.AL = root.AL || {};
  var M = AL.M;
  var NIVEAUX = [
    { reac: 0.05, err: 0.32, tir: 0.10, saute: 0.6 },   // tranquille
    { reac: 0.12, err: 0.16, tir: 0.22, saute: 0.85 },  // bagarreur
    { reac: 0.3, err: 0.06, tir: 0.45, saute: 1 }       // terminator
  ];
  AL.NOMS_BOTS = ['Bâtonnet', 'Brindille', 'Allumette', 'Cure-dent', 'Spaghetto', 'Mikado', 'Grissini', 'Baguette', 'Brochette', 'Crayonnet', 'Tige', 'Paille'];

  function solSous(m, x, y, max) {
    for (var d = 0; d < max; d += 12) { var s = M.pointSolide(m, x, y + d, true); if (s) return d; }
    return -1;
  }
  function vue(m, a, b) {
    var dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy), n = Math.ceil(d / 16);
    for (var i = 1; i < n; i++) if (M.pointSolide(m, a[0] + dx * i / n, a[1] + dy * i / n, false)) return false;
    return true;
  }

  AL.botInput = function (m, p, mem, niveau) {
    var N = NIVEAUX[niveau === undefined ? 1 : niveau] || NIVEAUX[1];
    mem.j = mem.j || 0; mem.f = mem.f || 0; mem.k = mem.k || 0; mem.t = (mem.t || 0) + 1;
    var inp = { g: 0, d: 0, h: 0, b: 0, s: 0, a: p.aim || 0, j: mem.j, f: mem.f, k: mem.k, fh: 0 };
    if (!p.vivant || m.decompte > 0) { mem.sTenu = 0; return inp; }
    // cible : l'ennemi le plus proche (réévalué de temps en temps)
    if (!mem.cible || mem.t % 50 === 0 || !mem.cible.vivant) {
      var best = null, bd = 1e9;
      m.joueurs.forEach(function (v) { if (v !== p && v.vivant) { var d = Math.hypot(v.x - p.x, (v.y - p.y) * 1.5) + (Math.random() * 120); if (d < bd) { bd = d; best = v; } } });
      mem.cible = best;
    }
    var en = mem.cible;
    var arme = p.w ? M.ARMES[p.w] : null;
    var but = en ? [en.x, en.y] : [640, 400];
    var distEn = en ? Math.hypot(en.x - p.x, en.y - p.y) : 9999;
    // pas d'arme : aller chercher une caisse / un objet si c'est raisonnable
    if (!p.w && !p.boom) {
      var it = null, di = 1e9;
      m.items.forEach(function (o) { var d = Math.hypot(o.x - p.x, (o.y - p.y) * 1.4); if (d < di && o.sol !== false || (d < di && o.k === 'caisse')) { di = d; it = o; } });
      if (it && di < 700 && (distEn > 160 || di < 80)) but = [it.x, it.y];
    }
    // distance voulue selon l'arme
    var portee = !arme ? 18 : arme.melee ? 26 : p.w === 'grenades' || p.w === 'collante' ? 260 : p.w === 'mines' ? 30 : p.w === 'boomerang' ? 220 : 300;
    var dx = but[0] - p.x, dir = 0;
    if (but === null) dir = 0;
    else if (en && but[0] === en.x && arme && !arme.melee && p.w !== 'mines') {
      // tireur : garder ses distances
      if (Math.abs(dx) > portee + 80) dir = dx > 0 ? 1 : -1;
      else if (Math.abs(dx) < portee - 140) dir = dx > 0 ? -1 : 1;
      else if (mem.t % 90 < 30) dir = (mem.t / 90 | 0) % 2 ? 1 : -1;
    } else if (Math.abs(dx) > portee) dir = dx > 0 ? 1 : -1;
    // vide devant ? ne pas sauter dans le néant… sauf pour traverser
    var auSol = p.sol;
    if (dir && auSol) {
      var devant = solSous(m, p.x + dir * 34, p.y + 2, 420);
      var danger = devant < 0 || p.y + devant > m.lave - 4;
      if (danger) {
        // y a-t-il une plateforme accessible plus loin ?
        var loin = -1;
        for (var ddx = 70; ddx <= 260; ddx += 30) { var s2 = solSous(m, p.x + dir * ddx, p.y - 140, 300); if (s2 >= 0 && p.y - 140 + s2 < m.lave - 10) { loin = ddx; break; } }
        if (loin > 0 && Math.random() < N.saute) { mem.j++; mem.sTenu = 18; }
        else if (but[1] > p.y + 40 && !danger) { /* descend */ }
        else dir = 0;
      }
    }
    // mur devant -> saut (le saut mural se fera tout seul)
    if (dir && M.pointSolide(m, p.x + dir * 20, p.y - 30, false)) { if (auSol || p.mur) { mem.j++; mem.sTenu = 14; } }
    // cible plus haut
    if (auSol && but[1] < p.y - 70 && Math.abs(dx) < 300 && Math.random() < 0.08 * N.saute + 0.02) { mem.j++; mem.sTenu = 20; }
    // descendre d'une plateforme traversable
    if (auSol && but[1] > p.y + 60 && Math.abs(dx) < 120 && p.support && p.support.u && Math.random() < 0.05) inp.b = 1;
    // en l'air : récupération si on tombe dans le vide
    if (!auSol) {
      var dessous = solSous(m, p.x, p.y + 2, 700);
      var fatal = dessous < 0 || p.y + dessous > m.lave - 4;
      if (fatal) {
        // viser la plateforme la plus proche
        var cible = null, bdd = 1e9;
        m.sol.forEach(function (s) { if (s.y > m.lave - 10 || s.w < 30) return; var cx = Math.max(s.x + 20, Math.min(s.x + s.w - 20, p.x)), d = Math.abs(cx - p.x) + Math.max(0, p.y - s.y) * 0.6; if (d < bdd) { bdd = d; cible = cx; } });
        if (cible !== null) dir = cible > p.x ? 1 : -1;
        if (p.vy > -50 && (p.sauts > 0 || p.mur || p.jet > 0)) { mem.j++; mem.sTenu = 16; }
        if (p.jet > 0) mem.sTenu = 10;
      }
    }
    if (p.jet > 0 && but[1] < p.y - 100) mem.sTenu = Math.max(mem.sTenu || 0, 6);
    // coincé ?
    if (dir && Math.abs(p.vx) < 20 && auSol) { mem.coince = (mem.coince || 0) + 1; if (mem.coince > 30) { mem.j++; mem.sTenu = 18; mem.coince = 0; } } else mem.coince = 0;
    if (dir > 0) inp.d = 1; else if (dir < 0) inp.g = 1;
    if (mem.sTenu > 0) { inp.s = 1; mem.sTenu--; }
    // visée
    if (en) {
      var cx = en.x + en.vx * 0.08, cy = en.y - 32;
      var ex = p.x, ey = p.y - 42;
      var ang = Math.atan2(cy - ey, cx - ex);
      if (p.w === 'grenades' || p.w === 'collante') ang -= 0.25 * Math.sign(Math.cos(ang)) * Math.min(1, distEn / 400) * (Math.cos(ang) > 0 ? 1 : 1);
      if (p.w === 'grenades' || p.w === 'collante') ang = Math.atan2(cy - ey - distEn * 0.35, cx - ex);
      mem.err = mem.t % 30 === 0 || mem.err === undefined ? (Math.random() - 0.5) * N.err * 2 : mem.err;
      var cibleA = ang + mem.err;
      mem.aim = mem.aim === undefined ? cibleA : mem.aim + angDiff(cibleA, mem.aim) * (0.12 + N.reac);
      inp.a = mem.aim;
      if (!arme || arme.melee) {
        if (Math.abs(Math.cos(inp.a)) < 0.3 && Math.abs(en.y - p.y) < 30) inp.a = en.x > p.x ? 0 : Math.PI;
      }
      // attaque
      var portTir = !arme ? 40 : p.w === 'katana' ? 80 : p.w === 'marteau' ? 78 : p.w === 'mines' ? 140 : 700;
      var voit = mem.t % 4 === 0 ? (mem.voit = vue(m, [ex, ey], [cx, cy])) : mem.voit;
      if (distEn < portTir && (voit || !arme || arme.melee) && p.cd === 0 && Math.random() < N.tir * (arme && !arme.melee ? 0.6 : 1.6)) {
        if (!(p.w === 'mines' && !p.sol)) mem.f++;
      }
      if (p.w === 'sulfateuse' && voit && distEn < 600) inp.fh = 1;
      // esquive
      if (auSol && en.w && !M.ARMES[en.w].melee && distEn < 450 && Math.random() < 0.012 * N.saute) { mem.j++; mem.sTenu = 10; }
    }
    // arme vide : on la balance
    if (p.w && p.am === 0 && Math.random() < 0.2) mem.k++;
    inp.j = mem.j; inp.f = mem.f; inp.k = mem.k;
    return inp;
  };
  function angDiff(a, b) { var d = a - b; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; }
})(typeof window !== 'undefined' ? window : this);
