/* Les Allumés — bots.
 * Déplacement : à intervalles réguliers, le bot simule plusieurs plans (aller à gauche/droite/rester, sauter, double saut,
 * ruée…) avec la vraie physique du jeu, élimine ceux qui finissent dans le vide, la lave ou les pics, et garde celui qui
 * le rapproche le plus de son objectif. Combat : visée anticipée, garde/parade, prises, objets utilisés à bon escient. */
(function (root) {
  'use strict';
  var AL = root.AL = root.AL || {};
  var M = AL.M;
  var W = 1280, H = 720;
  var NIVEAUX = [
    { nom: 'Tranquille', plan: 14, horizon: 46, reac: 0.06, err: 0.38, tir: 0.07, garde: 0, parade: 0, dash: 0, prise: 0, esquive: 0, lead: 0, items: 0.5 },
    { nom: 'Bagarreur', plan: 8, horizon: 64, reac: 0.13, err: 0.17, tir: 0.2, garde: 0.25, parade: 0.15, dash: 0.25, prise: 0.15, esquive: 0.25, lead: 0.6, items: 0.8 },
    { nom: 'Terminator', plan: 4, horizon: 80, reac: 0.32, err: 0.05, tir: 0.45, garde: 0.7, parade: 0.75, dash: 0.7, prise: 0.4, esquive: 0.7, lead: 1, items: 1 }
  ];
  AL.NIVEAUX_BOTS = NIVEAUX;
  AL.NOMS_BOTS = ['Bâtonnet', 'Brindille', 'Allumette', 'Cure-dent', 'Spaghetto', 'Mikado', 'Grissini', 'Baguette', 'Brochette', 'Crayonnet', 'Tige', 'Paille'];

  function angDiff(a, b) { var d = a - b; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; }
  function vue(m, a, b) {
    var dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy), n = Math.ceil(d / 16);
    for (var i = 1; i < n; i++) if (M.pointSolide(m, a[0] + dx * i / n, a[1] + dy * i / n, false)) return false;
    return true;
  }
  function ennemi(m, p, v) { return v !== p && v.vivant && !M.amis(m, p, v); }

  /* ---------- simulation d'un plan ---------- */
  var CHAMPS = ['x', 'y', 'vx', 'vy', 'sol', 'support', 'mur', 'sauts', 'coyote', 'tampon', 'chute', 'jet', 'dashCd', 'dashAir', 'dashT', 'stun', 'gel', 'glissade', 'mini', 'geant', 'spin', 'grappin', 'face', 'aim', 'projete', 'plonge'];
  function monde2(m) {
    var f = { sol: [], grav: m.grav, vent: m.vent, mob: m.mob.map(function (s) { return { def: s.def, x: s.x, y: s.y, w: s.w, h: s.h, u: false, g: s.g, dx: 0, dy: 0, tapis: 0 }; }), stat: m.stat, bris: m.bris.filter(function (b) { return b.pv > 0; }) };
    return f;
  }
  function majMonde2(f, t) {
    f.sol.length = 0;
    var i;
    for (i = 0; i < f.stat.length; i++) f.sol.push(f.stat[i]);
    for (i = 0; i < f.mob.length; i++) { var s = f.mob[i], p = AL.posMobile(s.def, t), q = AL.posMobile(s.def, t - 1); s.x = p[0]; s.y = p[1]; s.dx = p[0] - q[0]; s.dy = p[1] - q[1]; f.sol.push(s); }
    for (i = 0; i < f.bris.length; i++) f.sol.push(f.bris[i]);
  }
  function mortel(m, q, t) {
    if (q.y > H + 60 || q.x < -60 || q.x > W + 60 || q.y < -700) return true;
    if (q.y - 8 > m.lave) return true;
    var A = m.A, i, z;
    if (A.mort) for (i = 0; i < A.mort.length; i++) { z = A.mort[i]; if (z[4] !== 'lave' && q.x + 11 > z[0] && q.x - 11 < z[0] + z[2] && q.y > z[1] + 4 && q.y - 58 < z[1] + z[3]) return true; }
    if (A.pics) for (i = 0; i < A.pics.length; i++) { z = A.pics[i]; if (q.x + 11 > z[0] && q.x - 11 < z[0] + z[2] && q.y > z[1] + 2 && q.y - 58 < z[1] + z[3]) return true; }
    if (A.pieges) for (i = 0; i < A.pieges.length; i++) { z = A.pieges[i]; if (AL.piegeActif(z, t) && q.x + 11 > z[0] && q.x - 11 < z[0] + z[2] && q.y > z[1] + 2 && q.y - 58 < z[1] + z[3]) return true; }
    return false;
  }
  function simule(m, p, plan, horizon, f) {
    var q = {}, i;
    for (i = 0; i < CHAMPS.length; i++) q[CHAMPS[i]] = p[CHAMPS[i]];
    q.garde = false; q.plonge = false;
    var inp = { g: plan.dir < 0 ? 1 : 0, d: plan.dir > 0 ? 1 : 0, h: 0, b: 0, s: 0, gd: 0, a: p.aim };
    var double = false, atterri = -1;
    for (var t = 0; t < horizon; t++) {
      majMonde2(f, m.tick + t + 1);
      inp.s = t < plan.hold ? 1 : 0;
      var e = { saut: t === plan.saut, bas: !!plan.bas && t === 0, dash: !!plan.dash && t === 0 };
      if (plan.double && !double && t > 3 && !q.sol && q.vy > -80 && q.sauts > 0) { e.saut = true; double = true; inp.s = 1; plan.hold = Math.max(plan.hold, t + 14); }
      if (plan.arret && t >= plan.arret) { inp.g = inp.d = 0; }
      M.bouge(f, q, inp, e);
      if (mortel(m, q, m.tick + t)) return { mort: true, t: t, x: q.x, y: q.y };
      if (q.sol && t > 2 && atterri < 0) atterri = t;
    }
    return { mort: false, x: q.x, y: q.y, sol: q.sol, atterri: atterri, support: q.support };
  }

  function choisitPlan(m, p, mem, N, but) {
    var f = monde2(m), plans = [], d, best = null, bestS = 1e12;
    for (d = -1; d <= 1; d++) {
      plans.push({ dir: d, saut: -1, hold: 0 });
      plans.push({ dir: d, saut: -1, hold: 0, arret: 10 });
      plans.push({ dir: d, saut: 0, hold: 24, double: true });
      plans.push({ dir: d, saut: 0, hold: 12 });
      plans.push({ dir: d, saut: 6, hold: 26, double: true });
      if (p.jet > 0) plans.push({ dir: d, saut: 0, hold: 70 });
      if (N.dash > 0 && d && p.dashCd === 0 && (p.sol || p.dashAir)) { plans.push({ dir: d, dash: true, saut: -1, hold: 0 }); plans.push({ dir: d, dash: true, saut: 4, hold: 24, double: true }); }
      if (p.sol && p.support && p.support.u && but[1] > p.y + 40) plans.push({ dir: d, bas: true, saut: -1, hold: 0 });
    }
    var fo = m.foudre;
    for (var i = 0; i < plans.length; i++) {
      var pl = plans[i], r = simule(m, p, pl, N.horizon, f), s;
      if (r.mort) s = 1e9 - r.t * 1e5;
      else {
        s = Math.abs(r.x - but[0]) + Math.abs(r.y - but[1]) * 0.9;
        if (!r.sol) s += 120;
        if (pl.saut >= 0) s += 18; if (pl.dash) s += 30; if (pl.arret) s += 6;
        if (fo && Math.abs(r.x - fo.x) < 60) s += 500;
        if (mem.plan && pl.dir === mem.plan.dir && pl.saut === mem.plan.saut) s -= 10;
      }
      if (s < bestS) { bestS = s; best = pl; }
    }
    best.sur = bestS < 1e8;
    return best;
  }

  /* ---------- objectif ---------- */
  function cibleEnnemi(m, p) {
    var best = null, bd = 1e9;
    m.joueurs.forEach(function (v) { if (ennemi(m, p, v) && v.saisiPar < 0) { var d = Math.hypot(v.x - p.x, (v.y - p.y) * 1.4) + (v.invu ? 200 : 0); if (d < bd) { bd = d; best = v; } } });
    return best;
  }
  var PORTEE = { pistolet: 520, sulfateuse: 420, minigun: 460, petoire: 170, sniper: 700, bazooka: 420, grenades: 300, collante: 260, mines: 40, laser: 520, gel: 420, boomerang: 260, grappin: 300, lasso: 260, trounoir: 320, banane: 40, teleporteur: 200, katana: 30, marteau: 30, tronconneuse: 24 };
  var PORTEE_TIR = { pistolet: 760, sulfateuse: 620, minigun: 680, petoire: 300, sniper: 1300, bazooka: 800, grenades: 520, collante: 460, mines: 150, laser: 900, gel: 700, boomerang: 420, grappin: 420, lasso: 430, trounoir: 450, banane: 260, teleporteur: 0, katana: 86, marteau: 80, tronconneuse: 64 };

  AL.botInput = function (m, p, mem, niveau) {
    var N = NIVEAUX[niveau === undefined ? 1 : niveau] || NIVEAUX[1];
    ['j', 'f', 'k', 'x', 'e'].forEach(function (c) { mem[c] = mem[c] || 0; });
    mem.t = (mem.t || 0) + 1;
    var inp = { g: 0, d: 0, h: 0, b: 0, s: 0, a: p.aim || 0, j: mem.j, f: mem.f, k: mem.k, x: mem.x, e: mem.e, ei: mem.ei || 0, fh: 0, gd: 0 };
    if (!p.vivant || m.decompte > 0) { mem.plan = null; return inp; }
    // attrapé : on se débat comme un fou
    if (p.saisiPar >= 0) { if (mem.t % 6 === 0) mem.j++; if (mem.t % 9 === 0) mem.f++; inp.j = mem.j; inp.f = mem.f; return inp; }
    // petite danse après un K.O.
    if (mem.kills === undefined) mem.kills = p.kills;
    if (p.kills > mem.kills) { mem.kills = p.kills; if (Math.random() < 0.4) mem.emoteDans = 25; }
    if (mem.emoteDans > 0 && --mem.emoteDans === 0) { mem.e++; mem.ei = [1, 2, 3, 5][Math.floor(Math.random() * 4)]; }

    // ----- objectif -----
    if (!mem.cible || mem.t % 24 === 0 || !mem.cible.vivant || M.amis(m, p, mem.cible)) mem.cible = cibleEnnemi(m, p);
    var en = mem.cible, arme = p.w ? M.ARMES[p.w] : null;
    var distEn = en ? Math.hypot(en.x - p.x, en.y - p.y) : 9999;
    var but = en ? [en.x, en.y] : [W / 2, 400];
    var mode = m.mode, ballon = m.ballon, viseBallon = null;
    if (mode === 'foot' && ballon) {
      var cage = m.A.buts[p.eq === 0 ? 1 : 0], gx = cage[0] + cage[2] / 2, sens = gx > ballon.x ? 1 : -1;
      var derriere = (ballon.x - p.x) * sens > 0;
      but = derriere ? [ballon.x, ballon.y + 10] : [ballon.x - sens * 70, ballon.y];
      if (!derriere && Math.abs(ballon.x - p.x) < 60 && p.sol) mem.sauteBallon = 10;
      viseBallon = Math.atan2(cage[1] + 40 - ballon.y, gx - ballon.x);
    } else if (mode === 'roi' && m.zone) {
      var z = m.zone, dedans = p.x > z.x && p.x < z.x + z.w && p.y > z.y && p.y <= z.y + z.h + 4;
      if (!dedans || !en || distEn > 160) but = [z.x + z.w / 2 + Math.sin(mem.t / 40) * z.w * 0.25, z.y + z.h];
    } else if (!p.w && !p.boom && mode !== 'gungame') {
      var it = null, di = 1e9;
      m.items.forEach(function (o) { var d = Math.hypot(o.x - p.x, (o.y - p.y) * 1.4); if (d < di) { di = d; it = o; } });
      if (it && (distEn > 170 || di < 90) && Math.random() < N.items + 0.5) but = [it.x, it.y];
    } else if (en && arme && !arme.melee && PORTEE[p.w] > 40) {
      var po = PORTEE[p.w], cote = p.x < en.x ? -1 : 1;
      but = [Math.max(40, Math.min(W - 40, en.x + cote * po)), en.y];
    }
    // ----- planification du déplacement -----
    mem.planT = (mem.planT || 0) + 1;
    var urgence = !p.sol && !mem.verifAir;
    if (!mem.plan || mem.planT >= N.plan || urgence) {
      mem.plan = choisitPlan(m, p, mem, N, but); mem.planT = 0; mem.doubleFait = false;
      mem.verifAir = !p.sol;
    }
    if (p.sol) mem.verifAir = false;
    var pl = mem.plan;
    if (pl.dir > 0) inp.d = 1; else if (pl.dir < 0) inp.g = 1;
    if (pl.arret && mem.planT >= pl.arret) inp.g = inp.d = 0;
    if (mem.planT === pl.saut) mem.j++;
    if (mem.planT < pl.hold) inp.s = 1;
    if (pl.double && !mem.doubleFait && mem.planT > 3 && !p.sol && p.vy > -80 && p.sauts > 0) { mem.j++; mem.doubleFait = true; pl.hold = Math.max(pl.hold, mem.planT + 14); inp.s = 1; }
    if (pl.dash && mem.planT === 0) mem.x++;
    if (pl.bas && mem.planT < 3) inp.b = 1;
    if (mem.sauteBallon > 0) { mem.sauteBallon--; if (mem.sauteBallon === 9 && p.sol) mem.j++; inp.s = 1; }
    // aucun plan sûr : sauvetage avec les objets
    if (!pl.sur && !p.sol) {
      if (p.w === 'teleporteur' && p.cd === 0) { mem.f++; inp.a = -Math.PI / 2 + (p.x < W / 2 ? 0.6 : -0.6); }
      else if (p.w === 'grappin' && p.cd === 0 && !p.grappin) {
        var cible = null, bd = 1e9;
        m.sol.forEach(function (s) { var cx = Math.max(s.x + 6, Math.min(s.x + s.w - 6, p.x)), cy = s.y + 2, d = Math.hypot(cx - p.x, cy - p.y + 40); if (d < 420 && d < bd && s.y < p.y + 40) { bd = d; cible = [cx, cy]; } });
        if (cible) { inp.a = Math.atan2(cible[1] - (p.y - 42), cible[0] - p.x); mem.f++; inp.f = mem.f; return fin(inp, mem); }
      }
      if (p.jet > 0) inp.s = 1;
    }

    // ----- combat -----
    if (!en && !viseBallon) return fin(inp, mem);
    var ex = p.x, ey = p.y - 42, ang;
    if (viseBallon !== null && ballon && Math.hypot(ballon.x - p.x, ballon.y - p.y + 30) < 140) {
      ang = viseBallon;
      if (Math.hypot(ballon.x - p.x, ballon.y - p.y + 30) < 46 && p.cd === 0 && Math.random() < 0.3 + N.tir) mem.f++;
      inp.a = ang;
      if (!en) return fin(inp, mem);
    }
    if (!en) return fin(inp, mem);
    var vitesse = { pistolet: 1900, sulfateuse: 1700, minigun: 1800, sniper: 1e5, laser: 1e5, gel: 1e5, bazooka: 900, petoire: 1300 }[p.w] || 1000;
    var tt = distEn / vitesse * N.lead;
    var cx = en.x + en.vx * tt, cy = en.y - 32 + en.vy * tt * 0.5;
    ang = Math.atan2(cy - ey, cx - ex);
    if (p.w === 'grenades' || p.w === 'collante' || p.w === 'trounoir') ang = Math.atan2(cy - ey - distEn * 0.38, cx - ex);
    if (mem.t % 30 === 0 || mem.err === undefined) mem.err = (Math.random() - 0.5) * N.err * 2;
    var cibleA = ang + mem.err;
    mem.aim = mem.aim === undefined ? cibleA : mem.aim + angDiff(cibleA, mem.aim) * (0.12 + N.reac);
    if (viseBallon === null || !ballon || Math.hypot(ballon.x - p.x, ballon.y - p.y + 30) >= 140) inp.a = mem.aim;
    if ((!arme || arme.melee) && Math.abs(en.y - p.y) < 40) inp.a = en.x > p.x ? (mem.aim > 0.5 ? mem.aim : 0) : (Math.abs(mem.aim) < 2.6 ? Math.PI : mem.aim);
    var voit = mem.t % 4 === 0 ? (mem.voit = vue(m, [ex, ey], [cx, cy])) : mem.voit;

    // garde / parade face à une attaque au corps à corps
    var menace = en && distEn < 110 && Math.abs(en.y - p.y) < 50 && (en.frappe > 11 || (en.swing > 6 && en.w) || en.scie) && (en.x - p.x) * en.face < 0;
    if (menace && Math.random() < N.garde) mem.garde = en.frappe > 13 || en.swing > 10 ? 14 : (Math.random() < N.parade ? 10 : 0);
    if (mem.garde > 0) { mem.garde--; inp.gd = 1; inp.a = en.x > p.x ? 0 : Math.PI; return fin(inp, mem); }
    // esquive des projectiles
    if (N.esquive > 0 && mem.t % 3 === 0) {
      for (var k = 0; k < m.proj.length; k++) {
        var q = m.proj[k];
        if (q.own === p.slot || ['balle', 'roquette', 'lasso', 'crochet', 'arme', 'boomerang', 'plomb'].indexOf(q.k) < 0) continue;
        var rx = p.x - q.x, ry = p.y - 30 - q.y, rd = Math.hypot(rx, ry);
        if (rd < 260 && (rx * q.vx + ry * q.vy) / ((Math.hypot(q.vx, q.vy) || 1) * rd) > 0.9 && Math.random() < N.esquive * 0.5) {
          if (p.sol) mem.j++; else if (p.dashCd === 0 && p.dashAir) { mem.x++; inp.d = q.vx < 0 ? 0 : inp.d; }
          break;
        }
      }
    }
    // attaques
    var portee = !arme ? 40 : PORTEE_TIR[p.w] || 600;
    var tirer = false;
    if (!arme) {
      if (distEn < 40 && Math.abs(en.y - p.y) < 40 && p.cd === 0) {
        if (p.saisi < 0 && Math.random() < N.prise * 0.15 && en.saisiPar < 0) { mem.k++; mem.projeter = 8 + Math.floor(Math.random() * 10); }
        else if (Math.random() < 0.25 + N.tir) tirer = true;
      } else if (N.dash > 0 && distEn > 110 && distEn < 260 && Math.abs(en.y - p.y) < 30 && p.sol && p.dashCd === 0 && Math.random() < N.dash * 0.05) mem.x++;
    } else if (arme.melee) {
      if (distEn < portee && Math.abs(en.y - p.y) < 60 && Math.random() < 0.3 + N.tir) tirer = true;
      if (p.w === 'tronconneuse' && distEn < portee + 10) inp.fh = 1;
      if (N.dash > 0 && distEn > 100 && distEn < 240 && Math.abs(en.y - p.y) < 30 && p.dashCd === 0 && Math.random() < N.dash * 0.06) mem.x++;
    } else if (p.w === 'teleporteur') {
      if (p.hp < 35 && distEn < 160 && p.cd === 0 && Math.random() < 0.05) { inp.a = en.x > p.x ? Math.PI + 0.4 : -0.4; tirer = true; }
    } else if (p.w === 'mines' || p.w === 'banane') {
      if (distEn < portee && p.sol && p.cd === 0 && Math.random() < N.tir * 0.5) tirer = true;
    } else if (voit && distEn < portee && p.cd === 0) {
      if (p.w === 'bazooka' && distEn < 130) tirer = false;
      else if (Math.random() < N.tir * (p.w === 'sniper' ? 0.5 : 1)) tirer = true;
      if (p.w === 'sulfateuse' || p.w === 'minigun') inp.fh = 1;
    }
    if (tirer) mem.f++;
    // projection dans le vide
    if (p.saisi >= 0) {
      if (mem.projeter === undefined || mem.projeter <= 0) mem.projeter = 10;
      if (--mem.projeter === 0) {
        var gauche = M.pointSolide(m, p.x - 160, p.y + 20, true) ? 1 : 0, droite = M.pointSolide(m, p.x + 160, p.y + 20, true) ? 1 : 0;
        var sensP = gauche < droite ? -1 : droite < gauche ? 1 : p.face;
        inp.a = sensP > 0 ? -0.35 : Math.PI + 0.35; mem.k++;
      }
    }
    // arme vide : on la balance dessus
    if (p.w && p.am === 0 && mode !== 'gungame' && Math.random() < 0.2) mem.k++;
    return fin(inp, mem);
  };
  function fin(inp, mem) { inp.j = mem.j; inp.f = mem.f; inp.k = mem.k; inp.x = mem.x; inp.e = mem.e; inp.ei = mem.ei || 0; return inp; }
})(typeof window !== 'undefined' ? window : this);
