/* Les Allumés — simulation du monde (exécutée par l'hôte, 60 ticks/s).
 * Le déplacement d'un joueur (M.bouge) est aussi utilisé par les invités pour prédire leur propre bonhomme. */
(function (root) {
  'use strict';
  var AL = root.AL = root.AL || {};
  var M = AL.M = {};
  var W = M.W = 1280, H = M.H = 720, DT = M.DT = 1 / 60;
  var G = 2300, PW = 11, PH = 58, RUN = 340, JUMP = 800, JUMP2 = 690;
  M.PW = PW; M.PH = PH; M.G = G;
  M.DUREE_MS = 60 * 60;                     // mort subite après 60 s de combat

  M.COULEURS = ['#ff4d6d', '#4cc9f0', '#ffd23f', '#7bf1a8', '#c77dff', '#ff8c42', '#f15bb5', '#f1f3f5', '#3a86ff', '#a3e635', '#00e5c7', '#ff7a5c'];
  M.NOMS_COUL = ['Rouge', 'Bleu', 'Jaune', 'Menthe', 'Violet', 'Orange', 'Rose', 'Blanc', 'Azur', 'Citron', 'Turquoise', 'Corail'];
  M.CHAPEAUX = ['rien', 'couronne', 'casquette', 'bandeau', 'cornes', 'aureole', 'haut', 'antenne', 'crete', 'chef'];
  M.NOMS_CHAP = ['Rien', 'Couronne', 'Casquette', 'Bandeau', 'Cornes', 'Auréole', 'Haut-de-forme', 'Antenne', 'Crête', 'Toque'];

  M.ARMES = {
    pistolet: { nom: 'Pistolet', am: 10, cd: 13 },
    sulfateuse: { nom: 'Sulfateuse', am: 36, cd: 5, auto: true },
    petoire: { nom: 'Pétoire', am: 5, cd: 44 },
    sniper: { nom: 'Fusil à lunette', am: 3, cd: 70 },
    bazooka: { nom: 'Bazooka', am: 3, cd: 55 },
    grenades: { nom: 'Grenades', am: 3, cd: 32 },
    collante: { nom: 'Bombe collante', am: 2, cd: 40 },
    mines: { nom: 'Mines', am: 3, cd: 30 },
    laser: { nom: 'Laser', am: 3, cd: 64 },
    katana: { nom: 'Katana', am: -1, cd: 22, melee: true },
    marteau: { nom: 'Marteau', am: -1, cd: 48, melee: true },
    boomerang: { nom: 'Boomerang', am: -1, cd: 20 }
  };
  M.LA = Object.keys(M.ARMES);                                  // index réseau : i + 1 (0 = mains nues)
  M.ITEMS = ['caisse'].concat(M.LA, ['jetpack', 'bouclier', 'soin']);
  M.PROJ = ['balle', 'plomb', 'roquette', 'grenade', 'collante', 'mine', 'boomerang', 'arme', 'serpent', 'bombe', 'glacon'];
  M.NOMS_BONUS = { jetpack: 'Jetpack', bouclier: 'Bouclier', soin: 'Soin', serpent: 'Serpent surprise !' };
  var BUTIN = [['pistolet', 10], ['sulfateuse', 7], ['petoire', 8], ['sniper', 6], ['bazooka', 6], ['grenades', 8], ['collante', 6], ['mines', 5],
    ['laser', 5], ['katana', 8], ['marteau', 6], ['boomerang', 7], ['jetpack', 5], ['bouclier', 5], ['serpent', 4], ['soin', 3]];

  function rnd() { return Math.random(); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  M.clamp = clamp;

  /* ---------- création ---------- */
  M.creer = function (arIdx, slots, opts) {
    var A = AL.ARENES[arIdx];
    opts = opts || {};
    var m = {
      ar: arIdx, A: A, tick: 0, joueurs: [], proj: [], items: [], ev: [], nid: 1,
      stat: A.s.map(function (s) { var o = s[4] || ''; return { x: s[0], y: s[1], w: s[2], h: s[3], u: o.indexOf('u') >= 0, g: o.indexOf('g') >= 0, dx: 0, dy: 0 }; }),
      mob: (A.m || []).map(function (p) { return { def: p, x: p.x, y: p.y, w: p.l, h: p.h, u: false, g: !!A.glace, dx: 0, dy: 0 }; }),
      bris: (A.b || []).map(function (b) { return { x: b[0], y: b[1], w: b[2], h: b[3], mat: b[4], pv: b[5], u: false, g: b[4] === 'glace', dx: 0, dy: 0 }; }),
      sol: [], lave: A.lave ? A.lave.y : 9999, vent: 0, ventCible: 0, ventT: 420,
      objets: opts.objets === undefined ? 1 : opts.objets, prochaineCaisse: 50, ms: false, slow: 0, gel: 0, decompte: 150,
      fin: -1, termine: false, gagnant: -1, focus: null, grav: A.grav || 1
    };
    var sp = A.spawns.slice(); melange(sp);
    slots.forEach(function (s, i) {
      var p = sp[i % sp.length];
      m.joueurs.push(nouveauJoueur(s, p[0] + (i >= sp.length ? 20 : 0), p[1] - 160));
    });
    majSolides(m);
    if (m.objets) { caisse(m); if (slots.length > 3) caisse(m); }
    return m;
  };
  function melange(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } }
  function nouveauJoueur(slot, x, y) {
    return {
      slot: slot, x: x, y: y, vx: 0, vy: 0, face: x < W / 2 ? 1 : -1, aim: x < W / 2 ? 0 : Math.PI, sol: false, mur: 0, glisse: false, sauts: 1, coyote: 0, tampon: 0, chute: 0,
      hp: 100, vivant: true, w: '', am: 0, cd: 0, frappe: 0, bras: 0, swing: 0, charge: 0, jet: 0, pousse: false, bou: 0, bouT: 0, stun: 0, invu: 0,
      jc: 0, fc: 0, kc: 0, bas: false, ack: 0, kills: 0, dernier: -1, dernierT: -999, touches: null, boom: 0, support: null
    };
  }
  M.nouveauJoueur = nouveauJoueur;

  /* ---------- solides du tick ---------- */
  function majSolides(m) {
    var t = m.tick, i, s;
    m.sol.length = 0;
    for (i = 0; i < m.stat.length; i++) m.sol.push(m.stat[i]);
    for (i = 0; i < m.mob.length; i++) {
      s = m.mob[i];
      var p = AL.posMobile(s.def, t), q = AL.posMobile(s.def, t - 1);
      s.x = p[0]; s.y = p[1]; s.dx = p[0] - q[0]; s.dy = p[1] - q[1];
      m.sol.push(s);
    }
    for (i = 0; i < m.bris.length; i++) if (m.bris[i].pv > 0) m.sol.push(m.bris[i]);
  }
  M.majSolides = majSolides;

  function chevauche(ax, ay, aw, ah, s) { return ax + aw > s.x && ax < s.x + s.w && ay + ah > s.y && ay < s.y + s.h; }
  function pointSolide(m, x, y, avecU) {
    for (var i = 0; i < m.sol.length; i++) { var s = m.sol[i]; if ((!s.u || avecU) && x > s.x && x < s.x + s.w && y > s.y && y < s.y + s.h) return s; }
    return null;
  }
  M.pointSolide = pointSolide;

  /* ---------- déplacement d'un joueur (partagé avec la prédiction) ----------
   * inp = { g, d, h, b, s (saut maintenu), a (angle de visée) } ; e = { saut: bool, bas: bool } fronts montants */
  M.bouge = function (m, p, inp, e) {
    var dir = (inp.d ? 1 : 0) - (inp.g ? 1 : 0);
    var glace = p.sol && p.support && p.support.g;
    var ctrl = p.stun > 0 ? 0.25 : 1;
    // support mobile : on suit la plateforme
    if (p.sol && p.support && (p.support.dx || p.support.dy)) { deplaceX(m, p, p.support.dx); p.y += p.support.dy; }
    if (dir) {
      var acc = (p.sol ? (glace ? 900 : 4600) : 2400) * ctrl * DT, cible = dir * RUN;
      if (dir > 0 ? p.vx < cible : p.vx > cible) p.vx = dir > 0 ? Math.min(cible, p.vx + acc) : Math.max(cible, p.vx - acc);
      else if (p.sol) p.vx *= glace ? 0.995 : 0.9;
    } else if (p.sol) p.vx *= glace ? 0.985 : (p.stun > 0 ? 0.9 : 0.68);
    else p.vx *= 0.99;
    p.aim = inp.a;
    var c = Math.cos(p.aim);
    if (Math.abs(c) > 0.05) p.face = c > 0 ? 1 : -1; else if (dir) p.face = dir;
    // saut
    if (e.saut) p.tampon = 7;
    if (p.tampon > 0) p.tampon--;
    if (p.sol) { p.coyote = 6; p.sauts = 1; } else if (p.coyote > 0) p.coyote--;
    p.evSaut = 0;
    if (p.tampon > 0 && p.stun < 12) {
      if (p.coyote > 0) { p.vy = -JUMP; p.sol = false; p.coyote = 0; p.tampon = 0; p.evSaut = 1; }
      else if (p.mur && !p.sol) { p.vy = -720; p.vx = -p.mur * 470; p.face = -p.mur; p.tampon = 0; p.evSaut = 2; }
      else if (p.sauts > 0 && !p.jet) { p.vy = -JUMP2; p.sauts = 0; p.tampon = 0; p.evSaut = 3; }
    }
    if (e.bas && p.sol && p.support && p.support.u) { p.chute = 14; p.sol = false; p.y += 2; }
    if (p.chute > 0) p.chute--;
    // gravité, jetpack, glissade murale
    var g = G * m.grav;
    p.pousse = false;
    if (p.jet > 0 && inp.s && !p.sol && p.vy > -200 - 300 && !p.evSaut) {
      if (p.vy > -380) p.vy -= 3400 * DT; p.jet--; p.pousse = true;
    }
    if (!inp.s && p.vy < -260 && !p.pousse) p.vy += g * DT * 1.1;   // saut court si on relâche
    p.vy += g * DT;
    p.glisse = false;
    if (p.mur && !p.sol && p.vy > 0 && dir === p.mur) { if (p.vy > 150) p.vy = 150; p.glisse = true; p.sauts = Math.max(p.sauts, 0); }
    if (p.vy > 1250) p.vy = 1250;
    if (m.vent) p.vx += m.vent * DT * (p.sol ? 0.45 : 0.8);
    // collisions
    deplaceX(m, p, p.vx * DT);
    deplaceY(m, p, p.vy * DT);
    // murs touchés ?
    p.mur = 0;
    if (!p.sol) {
      for (var i = 0; i < m.sol.length; i++) {
        var s = m.sol[i]; if (s.u) continue;
        if (chevauche(p.x - PW - 2, p.y - PH + 8, 2, PH - 16, s)) p.mur = -1;
        else if (chevauche(p.x + PW, p.y - PH + 8, 2, PH - 16, s)) p.mur = 1;
      }
    }
  };
  function deplaceX(m, p, dx) {
    p.x += dx;
    for (var i = 0; i < m.sol.length; i++) {
      var s = m.sol[i]; if (s.u) continue;
      if (!chevauche(p.x - PW, p.y - PH, PW * 2, PH, s)) continue;
      // marche : petite marche franchie automatiquement
      if (p.sol && p.y - s.y <= 10 && p.y - s.y > 0) { p.y = s.y; continue; }
      if (dx > 0 || (dx === 0 && p.x < s.x + s.w / 2)) { p.x = s.x - PW; if (p.vx > 0) p.vx = 0; }
      else { p.x = s.x + s.w + PW; if (p.vx < 0) p.vx = 0; }
    }
  }
  function deplaceY(m, p, dy) {
    var bas0 = p.y;
    p.y += dy;
    p.sol = false;
    var support = null;
    for (var i = 0; i < m.sol.length; i++) {
      var s = m.sol[i];
      if (!chevauche(p.x - PW, p.y - PH, PW * 2, PH, s)) continue;
      if (s.u) {
        if (p.chute > 0 || dy < 0 || bas0 > s.y + 1 + Math.max(0, s.dy)) continue;
        p.y = s.y; p.vy = Math.min(p.vy, 0) === p.vy && p.vy < 0 ? p.vy : 0; p.sol = true; support = s;
      } else if (dy >= 0 && bas0 <= s.y + 12 + Math.max(0, s.dy)) {
        p.y = s.y; if (p.vy > 0) p.vy = 0; p.sol = true; support = s;
      } else if (dy < 0 && p.y - PH < s.y + s.h && bas0 - PH >= s.y + s.h - 14) {
        p.y = s.y + s.h + PH; if (p.vy < 0) p.vy = 0;
      } else {
        // coincé (plateforme mobile) : on sort par le côté le plus proche
        var gauche = (p.x + PW) - s.x, droite = (s.x + s.w) - (p.x - PW), haut = p.y - s.y;
        if (haut < 16 && haut <= gauche && haut <= droite) { p.y = s.y; p.vy = Math.min(p.vy, 0); p.sol = true; support = s; }
        else if (gauche < droite) p.x = s.x - PW; else p.x = s.x + s.w + PW;
      }
    }
    // sol juste dessous (pour rester collé sur les plateformes qui descendent)
    if (!p.sol && p.vy >= 0) {
      for (i = 0; i < m.sol.length; i++) {
        s = m.sol[i];
        if (s.u && p.chute > 0) continue;
        if (p.x + PW > s.x && p.x - PW < s.x + s.w && p.y <= s.y && s.y - p.y < 3 + Math.max(0, s.dy)) { p.y = s.y; p.sol = true; support = s; p.vy = 0; break; }
      }
    }
    p.support = support;
  }

  /* ---------- évènements (sons, effets) ---------- */
  function ev(m) { var a = Array.prototype.slice.call(arguments, 1); for (var i = 1; i < a.length; i++) if (typeof a[i] === 'number') a[i] = Math.round(a[i]); m.ev.push(a); }

  /* ---------- un tick ---------- */
  M.pas = function (m, inputs) {
    if (m.gel > 0) { m.gel--; return; }
    m.tick++;
    if (m.slow > 0) m.slow--;
    majSolides(m);
    var A = m.A, i, p;
    if (m.decompte > 0) {
      m.decompte--;
      if (m.decompte % 50 === 0 && m.decompte > 0) ev(m, 'bip', m.decompte / 50);
      if (m.decompte === 0) ev(m, 'go');
    }
    // twists d'arène
    if (A.vent) {
      if (--m.ventT <= 0) {
        if (m.ventCible) { m.ventCible = 0; m.ventT = 360 + Math.floor(rnd() * 240); }
        else { m.ventCible = (rnd() < 0.5 ? -1 : 1) * (900 + rnd() * 400); m.ventT = 200 + Math.floor(rnd() * 120); ev(m, 'vent', m.ventCible > 0 ? 1 : -1); }
      }
      m.vent += (m.ventCible - m.vent) * 0.03;
      if (Math.abs(m.vent) < 5 && !m.ventCible) m.vent = 0;
    }
    if (A.lave && m.tick > A.lave.debut && m.lave > A.lave.min) {
      if (m.tick === A.lave.debut + 1) ev(m, 'annonce', 1);
      m.lave -= A.lave.vitesse;
    }
    if (A.glacons && m.decompte === 0 && m.tick % 170 === 0) {
      var gx = 60 + rnd() * (W - 120);
      ev(m, 'alerte', gx);
      m.proj.push({ id: m.nid++, k: 'glacon', x: gx, y: -60, vx: 0, vy: 0, life: 0, own: -1, ret: 50 });
    }
    if (!m.ms && m.tick > M.DUREE_MS + 150 && m.fin < 0) { m.ms = true; ev(m, 'annonce', 2); }
    if (m.ms && m.fin < 0 && m.tick % 38 === 0) m.proj.push({ id: m.nid++, k: 'bombe', x: 40 + rnd() * (W - 80), y: -40, vx: 0, vy: 200, life: 0, own: -1 });
    // caisses
    if (m.objets && m.decompte === 0 && --m.prochaineCaisse <= 0) {
      var n = 0; for (i = 0; i < m.items.length; i++) n++;
      if (n < 5) caisse(m);
      m.prochaineCaisse = (m.objets === 2 ? 110 : 220) + Math.floor(rnd() * (m.objets === 2 ? 110 : 200));
    }
    // joueurs
    for (i = 0; i < m.joueurs.length; i++) {
      p = m.joueurs[i];
      if (!p.vivant) continue;
      var inp = inputs[p.slot] || VIDE;
      if (m.decompte > 0) inp = figeInp(p, inp);
      pasJoueur(m, p, inp);
    }
    poussees(m);
    pasProj(m);
    pasItems(m);
    dangers(m);
    // fin de manche
    if (m.fin < 0) {
      var vivants = m.joueurs.filter(function (q) { return q.vivant; });
      if (m.joueurs.length >= 2 && vivants.length <= 1) {
        m.fin = m.tick + (m.slow > 0 ? 40 : 75);
        m.gagnant = vivants.length ? vivants[0].slot : -1;
      }
    } else if (m.tick >= m.fin && m.slow === 0) m.termine = true;
  };
  var VIDE = { g: 0, d: 0, h: 0, b: 0, s: 0, a: 0, j: 0, f: 0, k: 0, fh: 0 };
  function figeInp(p, inp) { return { g: 0, d: 0, h: 0, b: 0, s: 0, a: inp.a, j: inp.j, f: inp.f, k: inp.k, fh: 0, gel: true }; }
  M.ts = function (m) { return m.slow > 0 ? 0.28 : 1; };

  function pasJoueur(m, p, inp) {
    if (p.cd > 0) p.cd--;
    if (p.stun > 0) p.stun--;
    if (p.invu > 0) p.invu--;
    if (p.bouT > 0 && --p.bouT === 0) p.bou = 0;
    var fige = !!inp.gel;
    var eSaut = (inp.j | 0) !== p.jc && !fige, eTir = (inp.f | 0) !== p.fc && !fige, eLance = (inp.k | 0) !== p.kc && !fige;
    p.jc = inp.j | 0; p.fc = inp.f | 0; p.kc = inp.k | 0;
    var eBas = inp.b && !p.bas; p.bas = !!inp.b;
    p.ack = inp.sq | 0;
    var sol0 = p.sol, vy0 = p.vy;
    M.bouge(m, p, inp, { saut: eSaut, bas: eBas });
    if (p.evSaut) ev(m, 'saut', p.slot, p.evSaut, p.x, p.y);
    if (!sol0 && p.sol && vy0 > 500) ev(m, 'atterrit', p.x, p.y, vy0);
    // attaques
    if (p.frappe > 0) { p.frappe--; if (p.frappe === 11) coupPoing(m, p); }
    if (p.swing > 0) { p.swing--; pasSwing(m, p); }
    if (p.charge > 0) { p.charge--; if (p.charge === 0) feuLaser(m, p); }
    var arme = p.w && M.ARMES[p.w];
    if (fige) return;
    if (eLance && p.w) { lancer(m, p); return; }
    if (eTir || (arme && arme.auto && inp.fh)) {
      if (!arme) { if (p.frappe === 0 && p.cd === 0) { p.frappe = 16; p.bras ^= 1; p.cd = 6; ev(m, 'whoosh', p.slot); } }
      else if (p.cd === 0 && p.swing === 0 && p.charge === 0) {
        if (p.am === 0) { if (eTir) { ev(m, 'clic', p.slot); lancer(m, p); } }
        else tirer(m, p);
      }
    }
  }

  /* ---------- combat ---------- */
  function epaule(p) { return [p.x, p.y - 42]; }
  function coupPoing(m, p) {
    var e = epaule(p), ca = Math.cos(p.aim), sa = Math.sin(p.aim);
    var hx = e[0] + ca * 30, hy = e[1] + sa * 30, touche = false;
    for (var i = 0; i < m.joueurs.length; i++) {
      var v = m.joueurs[i];
      if (v === p || !v.vivant) continue;
      if (distBoite(v, hx, hy) < 22) { blesse(m, v, 12, ca * 460, sa * 300 - 220, p.slot, 'poing'); touche = true; }
    }
    frappeObjets(m, p, hx, hy, 26, 1, ca, sa);
    if (!touche) ev(m, 'rate', p.slot);
  }
  function distBoite(v, x, y) {
    var cx = clamp(x, v.x - PW, v.x + PW), cy = clamp(y, v.y - PH, v.y);
    return Math.hypot(x - cx, y - cy);
  }
  function frappeObjets(m, p, x, y, r, dmgBloc, ca, sa) {
    var i;
    for (i = 0; i < m.items.length; i++) { var it = m.items[i]; if (Math.hypot(it.x - x, it.y - 12 - y) < r + 16) { if (it.k === 'caisse') ouvre(m, it, null); else { it.vx += ca * 400; it.vy -= 250; } } }
    for (i = 0; i < m.bris.length; i++) { var b = m.bris[i]; if (b.pv > 0 && x + r > b.x && x - r < b.x + b.w && y + r > b.y && y - r < b.y + b.h) abime(m, b, dmgBloc); }
    for (i = 0; i < m.proj.length; i++) { var q = m.proj[i]; if (q.k === 'serpent' && Math.hypot(q.x - x, q.y - 10 - y) < r + 14) { q.pv -= 3; q.vx += ca * 500; q.vy = -300; } }
  }
  function abime(m, b, n) {
    if (b.pv <= 0) return;
    b.pv -= n;
    ev(m, 'bloc', m.bris.indexOf(b), b.pv <= 0 ? 1 : 0);
  }
  function blesse(m, v, dmg, kx, ky, par, cause) {
    if (!v.vivant || m.decompte > 0) return;
    if (v.bou > 0) {
      var abs = Math.min(v.bou, dmg); v.bou -= abs; dmg -= abs; kx *= 0.45; ky *= 0.45;
      ev(m, 'bouclier', v.slot, v.bou > 0 ? 0 : 1);
      if (v.bou <= 0) v.bouT = 0;
    }
    v.hp -= dmg;
    v.vx += kx; v.vy += ky;
    if (ky < -100) v.sol = false;
    v.stun = Math.max(v.stun, 5 + Math.min(20, dmg / 3 | 0));
    if (par >= 0 && par !== v.slot) { v.dernier = par; v.dernierT = m.tick; }
    if (dmg > 0) ev(m, 'coup', v.x, v.y - 32, v.slot, dmg, Math.atan2(ky, kx) * 100);
    if (dmg >= 40 && m.gel < 3) m.gel = 3;
    if (v.hp <= 0) meurt(m, v, cause, par);
  }
  M.blesse = blesse;
  function meurt(m, v, cause, par) {
    if (!v.vivant) return;
    v.vivant = false; v.hp = 0;
    var tueur = par;
    if ((tueur < 0 || tueur === v.slot) && v.dernier >= 0 && m.tick - v.dernierT < 300) tueur = v.dernier;
    if (tueur === v.slot) tueur = -1;
    if (tueur >= 0) { var k = joueurSlot(m, tueur); if (k) k.kills++; }
    if (v.w && v.am !== 0) lacheArme(m, v, v.vx * 0.3, -350);
    v.w = '';
    if (v.boom) { /* le boomerang retombera tout seul */ }
    ev(m, 'mort', v.slot, v.x, v.y, v.vx, v.vy, cause === 'chute' ? 1 : cause === 'lave' ? 2 : cause === 'eau' ? 3 : 0, tueur);
    var vivants = 0; for (var i = 0; i < m.joueurs.length; i++) if (m.joueurs[i].vivant) vivants++;
    if (vivants <= 1 && m.joueurs.length >= 2 && m.fin < 0) { m.slow = 42; m.focus = [v.x, v.y - 30]; m.gel = 6; }
  }
  function joueurSlot(m, s) { for (var i = 0; i < m.joueurs.length; i++) if (m.joueurs[i].slot === s) return m.joueurs[i]; return null; }
  M.joueurSlot = joueurSlot;

  function recul(p, a, f) { p.vx -= Math.cos(a) * f; p.vy -= Math.sin(a) * f * (p.sol ? 0.4 : 1); }
  function bout(p, d) { return [p.x + Math.cos(p.aim) * d, p.y - 42 + Math.sin(p.aim) * d]; }

  function tirer(m, p) {
    var A = M.ARMES[p.w], a = p.aim, b = bout(p, 30), i;
    p.cd = A.cd;
    if (p.am > 0) p.am--;
    switch (p.w) {
      case 'pistolet':
        balle(m, p, b, a + (rnd() - 0.5) * 0.03, 1900, 24, 300, 'balle'); recul(p, a, 70); ev(m, 'tir', 1, b[0], b[1], a * 100, p.slot); break;
      case 'sulfateuse':
        balle(m, p, b, a + (rnd() - 0.5) * 0.16, 1700, 9, 140, 'balle'); recul(p, a, 34); ev(m, 'tir', 2, b[0], b[1], a * 100, p.slot); break;
      case 'petoire':
        for (i = 0; i < 7; i++) balle(m, p, b, a + (rnd() - 0.5) * 0.55, 1150 + rnd() * 500, 11, 190, 'plomb');
        recul(p, a, 520); ev(m, 'tir', 3, b[0], b[1], a * 100, p.slot); break;
      case 'sniper':
        rayon(m, p, b[0], b[1], a, 80, 760, false); recul(p, a, 320); ev(m, 'tir', 4, b[0], b[1], a * 100, p.slot); break;
      case 'bazooka':
        m.proj.push({ id: m.nid++, k: 'roquette', x: b[0], y: b[1], vx: Math.cos(a) * 620, vy: Math.sin(a) * 620, life: 0, own: p.slot });
        recul(p, a, 300); ev(m, 'tir', 5, b[0], b[1], a * 100, p.slot); break;
      case 'grenades':
        m.proj.push({ id: m.nid++, k: 'grenade', x: b[0], y: b[1], vx: Math.cos(a) * 760 + p.vx * 0.4, vy: Math.sin(a) * 760 - 160 + p.vy * 0.3, life: 0, own: p.slot, meche: 100 });
        ev(m, 'lance', p.slot); break;
      case 'collante':
        m.proj.push({ id: m.nid++, k: 'collante', x: b[0], y: b[1], vx: Math.cos(a) * 880 + p.vx * 0.3, vy: Math.sin(a) * 880 - 120, life: 0, own: p.slot, meche: 150, colle: null });
        ev(m, 'lance', p.slot); break;
      case 'mines':
        m.proj.push({ id: m.nid++, k: 'mine', x: p.x + p.face * 18, y: p.y - 10, vx: p.face * 120 + p.vx * 0.2, vy: -60, life: 0, own: p.slot, arme: 60 });
        ev(m, 'pose', p.slot); break;
      case 'laser':
        p.charge = 26; p.cd = A.cd; ev(m, 'charge', p.slot); break;
      case 'katana':
        p.swing = 16; p.touches = []; ev(m, 'swing', p.slot, 1);
        if (!p.sol) { p.vx += Math.cos(a) * 260; p.vy = Math.min(p.vy, -120); }
        break;
      case 'marteau':
        p.swing = 30; p.touches = []; ev(m, 'swing', p.slot, 2); break;
      case 'boomerang':
        m.proj.push({ id: m.nid++, k: 'boomerang', x: b[0], y: b[1], vx: Math.cos(a) * 980, vy: Math.sin(a) * 980, life: 0, own: p.slot, retour: false, deja: [] });
        p.w = ''; p.am = 0; p.boom = 1; ev(m, 'lance', p.slot); break;
    }
  }
  function balle(m, p, b, a, v, dmg, kb, k) {
    m.proj.push({ id: m.nid++, k: k, x: b[0], y: b[1], vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, own: p.slot, dmg: dmg, kb: kb, max: k === 'plomb' ? 22 : 90 });
  }
  function pasSwing(m, p) {
    var e = epaule(p), ca = Math.cos(p.aim), sa = Math.sin(p.aim), i, v;
    if (p.w === 'katana' && p.swing >= 6 && p.swing <= 14) {
      for (i = 0; i < m.joueurs.length; i++) {
        v = m.joueurs[i];
        if (v === p || !v.vivant || p.touches.indexOf(v.slot) >= 0) continue;
        var dx = v.x - e[0], dy = v.y - 30 - e[1], d = Math.hypot(dx, dy);
        if (d < 82 && angleDiff(Math.atan2(dy, dx), p.aim) < 1.35) { p.touches.push(v.slot); blesse(m, v, 38, ca * 640, sa * 400 - 260, p.slot, 'katana'); }
      }
      // renvoie les projectiles
      for (i = 0; i < m.proj.length; i++) {
        var q = m.proj[i];
        if (q.own === p.slot || ['balle', 'plomb', 'roquette', 'grenade', 'collante', 'arme', 'boomerang'].indexOf(q.k) < 0 || q.colle) continue;
        if (Math.hypot(q.x - e[0], q.y - e[1]) < 80) {
          var sp = Math.max(700, Math.hypot(q.vx, q.vy));
          q.vx = ca * sp; q.vy = sa * sp; q.own = p.slot; q.life = 0;
          if (q.k === 'boomerang') q.retour = false;
          ev(m, 'renvoi', q.x, q.y);
        }
      }
      if (p.swing === 10) frappeObjets(m, p, e[0] + ca * 50, e[1] + sa * 50, 36, 2, ca, sa);
    }
    if (p.w === 'marteau' && p.swing === 14) {
      var hx = e[0] + ca * 54, hy = e[1] + sa * 54;
      for (i = 0; i < m.joueurs.length; i++) {
        v = m.joueurs[i];
        if (v === p || !v.vivant) continue;
        if (distBoite(v, hx, hy) < 50) blesse(m, v, 52, ca * 950 + p.face * 200, Math.min(-520, sa * 900), p.slot, 'marteau');
      }
      frappeObjets(m, p, hx, hy, 50, 3, ca, sa);
      ev(m, 'onde', hx, hy);
    }
  }
  function angleDiff(a, b) { var d = Math.abs(a - b) % (Math.PI * 2); return d > Math.PI ? Math.PI * 2 - d : d; }

  /* rayon instantané (fusil à lunette, laser) : renvoie les points du trajet */
  function rayon(m, p, x, y, a, dmg, kb, rebond) {
    var pts = [[x, y]], dx = Math.cos(a), dy = Math.sin(a), deja = [], rebonds = rebond ? 2 : 0, dist = 0;
    var cx = x, cy = y;
    while (dist < 2200) {
      var nx = cx + dx * 5, ny = cy + dy * 5; dist += 5;
      if (nx < -60 || nx > W + 60 || ny < -200 || ny > H + 60) { cx = nx; cy = ny; break; }
      var s = pointSolide(m, nx, ny, false);
      if (s) {
        if (s.pv !== undefined && s.mat) abime(m, s, rebond ? 2 : 3);
        if (rebonds > 0) {
          rebonds--;
          var dansX = pointSolide(m, nx, cy, false), dansY = pointSolide(m, cx, ny, false);
          if (dansX && !dansY) dx = -dx; else if (dansY && !dansX) dy = -dy; else { dx = -dx; dy = -dy; }
          pts.push([cx, cy]); ev(m, 'etincelle', cx, cy);
          continue;
        }
        cx = nx; cy = ny; ev(m, 'etincelle', cx, cy); break;
      }
      cx = nx; cy = ny;
      for (var i = 0; i < m.joueurs.length; i++) {
        var v = m.joueurs[i];
        if (!v.vivant || deja.indexOf(v) >= 0 || (v === p && dist < 300)) continue;
        if (cx > v.x - PW - 2 && cx < v.x + PW + 2 && cy > v.y - PH - 2 && cy < v.y) { deja.push(v); blesse(m, v, dmg, dx * kb, dy * kb - 200, p.slot, rebond ? 'laser' : 'sniper'); }
      }
      for (i = 0; i < m.items.length; i++) { var it = m.items[i]; if (it.k === 'caisse' && Math.abs(it.x - cx) < 18 && Math.abs(it.y - 16 - cy) < 18) ouvre(m, it, null); }
    }
    pts.push([cx, cy]);
    var flat = []; pts.forEach(function (q) { flat.push(q[0], q[1]); });
    ev.apply(null, [m, 'rayon', rebond ? 2 : 1, p.slot].concat(flat));
  }
  function feuLaser(m, p) {
    if (!p.vivant || p.w !== 'laser') return;
    if (p.am > 0) p.am--;
    var b = bout(p, 30);
    rayon(m, p, b[0], b[1], p.aim, 48, 600, true);
    recul(p, p.aim, 220);
    ev(m, 'tir', 6, b[0], b[1], p.aim * 100, p.slot);
  }

  function lancer(m, p) {
    var a = p.aim, b = bout(p, 22);
    m.proj.push({ id: m.nid++, k: 'arme', w: p.w, am: p.am, x: b[0], y: b[1], vx: Math.cos(a) * 1050 + p.vx * 0.3, vy: Math.sin(a) * 1050 - 120, life: 0, own: p.slot, rot: 0 });
    p.w = ''; p.am = 0; p.cd = 8; p.charge = 0; p.swing = 0;
    ev(m, 'lance', p.slot);
  }
  function lacheArme(m, p, vx, vy) {
    m.items.push({ id: m.nid++, k: p.w, am: p.am, x: p.x, y: p.y - 30, vx: vx, vy: vy, sol: false, life: 0 });
  }

  /* ---------- explosions ---------- */
  function boum(m, x, y, r, dmg, kb, par) {
    ev(m, 'boum', x, y, r);
    var i;
    for (i = 0; i < m.joueurs.length; i++) {
      var v = m.joueurs[i];
      if (!v.vivant) continue;
      var dx = v.x - x, dy = v.y - 30 - y, d = Math.hypot(dx, dy);
      if (d < r) {
        var f = 1 - d / r, n = d || 1;
        blesse(m, v, Math.round(dmg * (0.35 + 0.65 * f)), dx / n * (kb * f + 260), dy / n * (kb * f + 260) - 300 * f - 120, par, 'boum');
      }
    }
    for (i = 0; i < m.items.length; i++) {
      var it = m.items[i], di = Math.hypot(it.x - x, it.y - y);
      if (di < r) { if (it.k === 'caisse') ouvre(m, it, null); else { it.vx += (it.x - x) / (di || 1) * 500; it.vy -= 400; it.sol = false; } }
    }
    for (i = 0; i < m.bris.length; i++) { var b = m.bris[i]; if (b.pv > 0 && x + r * 0.7 > b.x && x - r * 0.7 < b.x + b.w && y + r * 0.7 > b.y && y - r * 0.7 < b.y + b.h) abime(m, b, 4); }
    for (i = 0; i < m.proj.length; i++) {
      var q = m.proj[i], dq = Math.hypot(q.x - x, q.y - y);
      if (dq > r || dq < 1) continue;
      if ((q.k === 'mine' || q.k === 'grenade' || q.k === 'collante') && !q.mort) q.meche = Math.min(q.meche || 99, 5), q.arme = 0, q.boum = true;
      else if (q.k === 'serpent') q.pv = 0;
    }
  }

  /* ---------- projectiles ---------- */
  function pasProj(m) {
    var i, q, j, v;
    for (i = 0; i < m.proj.length; i++) {
      q = m.proj[i];
      if (q.mort) continue;
      q.life++;
      switch (q.k) {
        case 'balle': case 'plomb':
          for (var s = 0; s < 4 && !q.mort; s++) {
            q.x += q.vx * DT / 4; q.y += q.vy * DT / 4;
            var so = pointSolide(m, q.x, q.y, false);
            if (so) { q.mort = true; if (so.mat) abime(m, so, q.k === 'plomb' ? 1 : 1); ev(m, 'impact', q.x, q.y, q.k === 'plomb' ? 1 : 0); break; }
            for (j = 0; j < m.joueurs.length; j++) {
              v = m.joueurs[j];
              if (!v.vivant || (v.slot === q.own && q.life < 6)) continue;
              if (q.x > v.x - PW - 3 && q.x < v.x + PW + 3 && q.y > v.y - PH - 3 && q.y < v.y) {
                var n = Math.hypot(q.vx, q.vy) || 1;
                blesse(m, v, q.dmg, q.vx / n * q.kb, q.vy / n * q.kb - 90, q.own, 'balle'); q.mort = true; break;
              }
            }
            if (!q.mort) for (j = 0; j < m.items.length; j++) { var it = m.items[j]; if (it.k === 'caisse' && Math.abs(it.x - q.x) < 18 && q.y > it.y - 34 && q.y < it.y + 2) { ouvre(m, it, null); q.mort = true; break; } }
            if (!q.mort) for (j = 0; j < m.proj.length; j++) { var se = m.proj[j]; if (se.k === 'serpent' && !se.mort && Math.abs(se.x - q.x) < 20 && Math.abs(se.y - 10 - q.y) < 14) { se.pv -= q.dmg; se.vx += q.vx * 0.2; q.mort = true; break; } }
          }
          if (q.life > q.max || q.x < -100 || q.x > W + 100 || q.y < -400 || q.y > H + 100) q.mort = true;
          break;
        case 'roquette':
          q.vx *= 1.035; q.vy *= 1.035;
          var sp = Math.hypot(q.vx, q.vy); if (sp > 1500) { q.vx *= 1500 / sp; q.vy *= 1500 / sp; }
          for (s = 0; s < 3 && !q.mort; s++) {
            q.x += q.vx * DT / 3; q.y += q.vy * DT / 3;
            if (pointSolide(m, q.x, q.y, false) || toucheJoueur(m, q, 6, 4) || toucheCaisse(m, q)) { q.mort = true; boum(m, q.x, q.y, 125, 70, 1100, q.own); }
          }
          if (q.life % 2 === 0) ev(m, 'fumee', q.x, q.y);
          if (q.x < -200 || q.x > W + 200 || q.y < -500 || q.y > H + 200) q.mort = true;
          break;
        case 'grenade': case 'collante':
          if (q.colle) {
            if (q.colle.slot !== undefined) {
              var cible = joueurSlot(m, q.colle.slot);
              if (cible && cible.vivant) { q.x = cible.x + q.colle.ox; q.y = cible.y + q.colle.oy; }
              else { q.colle = null; }
            } else if (q.colle.s) { q.x += q.colle.s.dx; q.y += q.colle.s.dy; if (q.colle.s.pv !== undefined && q.colle.s.pv <= 0) q.colle = null; }
          } else {
            q.vy += G * m.grav * DT; q.vx += m.vent * DT * 0.5;
            rebondit(m, q, q.k === 'grenade' ? 0.5 : 0, 7);
            if (q.k === 'collante') {
              if (q.touche) { q.colle = { s: q.touche }; q.vx = q.vy = 0; ev(m, 'colle', q.x, q.y); }
              else {
                var jv = toucheJoueur(m, q, 10, 6);
                if (jv) { q.colle = { slot: jv.slot, ox: q.x - jv.x, oy: q.y - jv.y }; ev(m, 'colle', q.x, q.y); }
              }
            } else if (q.touche && Math.abs(q.vy) > 120) ev(m, 'tic', q.x, q.y);
          }
          if (--q.meche <= 0) { q.mort = true; boum(m, q.x, q.y, q.k === 'grenade' ? 115 : 105, q.k === 'grenade' ? 62 : 75, 1050, q.own); }
          if (q.y > H + 200) q.mort = true;
          break;
        case 'mine':
          if (!q.pose) {
            q.vy += G * m.grav * DT; rebondit(m, q, 0, 6);
            if (q.touche && Math.abs(q.vy) < 1 && q.touche.y >= q.y) { q.pose = q.touche; q.vx = 0; }
          } else { q.x += q.pose.dx; q.y += q.pose.dy; if (q.pose.pv !== undefined && q.pose.pv <= 0) q.pose = null; }
          if (q.arme > 0) { q.arme--; if (q.arme === 0 && !q.boum) ev(m, 'arme', q.x, q.y); }
          else if (!q.boum) { if (toucheJoueur(m, q, 30, 30, true)) { q.boum = true; q.meche = 12; ev(m, 'bipmine', q.x, q.y); } }
          if (q.boum && --q.meche <= 0) { q.mort = true; boum(m, q.x, q.y, 115, 72, 1100, q.own); }
          if (q.y > H + 200) q.mort = true;
          break;
        case 'boomerang':
          var prop = joueurSlot(m, q.own);
          if (!q.retour && (q.life > 26 || q.touche)) { q.retour = true; q.deja = []; }
          if (q.retour && prop && prop.vivant) {
            var tx = prop.x - q.x, ty = prop.y - 40 - q.y, dd = Math.hypot(tx, ty) || 1;
            q.vx += tx / dd * 2600 * DT; q.vy += ty / dd * 2600 * DT;
            var vb = Math.hypot(q.vx, q.vy); if (vb > 1000) { q.vx *= 1000 / vb; q.vy *= 1000 / vb; }
            if (dd < 34) {
              q.mort = true; prop.boom = 0;
              if (!prop.w) { prop.w = 'boomerang'; prop.am = -1; ev(m, 'attrape', prop.slot); }
              else m.items.push({ id: m.nid++, k: 'boomerang', am: -1, x: q.x, y: q.y, vx: 0, vy: 0, sol: false, life: 0 });
            }
          } else if (!q.retour) { q.vx *= 0.985; q.vy *= 0.985; }
          else { q.vy += G * DT * 0.6; }
          q.touche = null;
          q.x += q.vx * DT; q.y += q.vy * DT;
          if (pointSolide(m, q.x, q.y, false)) { q.x -= q.vx * DT; q.y -= q.vy * DT; q.vx *= -0.6; q.vy *= -0.6; q.touche = true; ev(m, 'tic', q.x, q.y); }
          for (j = 0; j < m.joueurs.length; j++) {
            v = m.joueurs[j];
            if (!v.vivant || v.slot === q.own || q.deja.indexOf(v.slot) >= 0) continue;
            if (distBoite(v, q.x, q.y) < 16) { q.deja.push(v.slot); blesse(m, v, 28, q.vx * 0.5, q.vy * 0.4 - 250, q.own, 'boomerang'); }
          }
          toucheCaisse(m, q);
          if (q.life > 300 || q.y > H + 150 || (!prop || !prop.vivant) && q.retour) {
            q.mort = true;
            if (prop) prop.boom = 0;
            if (q.y < H) m.items.push({ id: m.nid++, k: 'boomerang', am: -1, x: clamp(q.x, 20, W - 20), y: Math.max(q.y, 0), vx: 0, vy: 0, sol: false, life: 0 });
          }
          break;
        case 'arme':
          q.vy += G * m.grav * DT; q.rot += q.vx > 0 ? 0.35 : -0.35;
          if (q.life > 4) {
            var vj = toucheJoueur(m, q, 12, 10, q.life < 14 ? q.own : -1);
            if (vj && Math.hypot(q.vx, q.vy) > 380 && !q.deja) { q.deja = 1; blesse(m, vj, 18, q.vx * 0.55, -300, q.own, 'lancer'); q.vx *= -0.35; q.vy = -250; }
          }
          toucheCaisse(m, q);
          rebondit(m, q, 0.35, 8);
          if (q.touche) { q.vx *= 0.8; if (Math.abs(q.vy) < 60 && Math.abs(q.vx) < 80) q.posee = (q.posee || 0) + 1; }
          if (q.posee > 4 || q.life > 240) {
            q.mort = true;
            if (q.am !== 0 && q.y < H + 50) m.items.push({ id: m.nid++, k: q.w, am: q.am, x: q.x, y: q.y + 6, vx: 0, vy: 0, sol: false, life: 0 });
            else ev(m, 'pouf', q.x, q.y);
          }
          if (q.y > H + 150) q.mort = true;
          break;
        case 'serpent':
          q.vy += G * m.grav * DT;
          var cib = null, best = 1e9;
          for (j = 0; j < m.joueurs.length; j++) {
            v = m.joueurs[j];
            if (!v.vivant || (v.slot === q.own && q.life < 90)) continue;
            var dsv = Math.abs(v.x - q.x) + Math.abs(v.y - q.y) * 2;
            if (dsv < best) { best = dsv; cib = v; }
          }
          if (cib) {
            var sd = cib.x > q.x ? 1 : -1;
            q.vx += (sd * 250 - q.vx) * 0.12; q.face = sd;
            if (q.sol && (q.bloque || cib.y < q.y - 80) && rnd() < 0.08) { q.vy = -720; q.sol = false; }
          }
          q.bloque = false;
          var ox = q.x; q.x += q.vx * DT;
          if (pointSolide(m, q.x + (q.vx > 0 ? 14 : -14), q.y - 8, false)) { q.x = ox; q.bloque = true; }
          q.y += q.vy * DT; q.sol = false;
          var sous = pointSolide(m, q.x, q.y, true);
          if (sous && q.vy >= 0) { q.y = sous.y; q.vy = 0; q.sol = true; q.x += sous.dx; }
          else if (pointSolide(m, q.x, q.y - 16, false) && q.vy < 0) q.vy = 0;
          if (q.cd > 0) q.cd--;
          for (j = 0; j < m.joueurs.length && !q.cd; j++) {
            v = m.joueurs[j];
            if (!v.vivant || (v.slot === q.own && q.life < 90)) continue;
            if (Math.abs(v.x - q.x) < 22 && q.y > v.y - PH && q.y - 14 < v.y) { blesse(m, v, 15, q.face * 420, -380, -1, 'serpent'); q.cd = 40; ev(m, 'morsure', q.x, q.y); }
          }
          if (q.pv <= 0 || q.life > 760 || q.y > H + 100 || q.y > m.lave) { q.mort = true; ev(m, 'pouf', q.x, q.y - 10); }
          break;
        case 'bombe':
          q.vy += G * 0.5 * DT; q.x += q.vx * DT; q.y += q.vy * DT;
          if (pointSolide(m, q.x, q.y, true) || toucheJoueur(m, q, 8, 8) || q.y > m.lave) { q.mort = true; boum(m, q.x, q.y, 100, 55, 950, -1); }
          if (q.y > H + 100) q.mort = true;
          break;
        case 'glacon':
          if (q.ret > 0) { q.ret--; break; }
          q.vy += G * DT; q.y += q.vy * DT;
          var vg = toucheJoueur(m, q, 10, 10);
          if (vg) { blesse(m, vg, 34, 0, 300, -1, 'glacon'); q.mort = true; ev(m, 'bris', q.x, q.y); }
          else if (pointSolide(m, q.x, q.y + 20, true)) { q.mort = true; ev(m, 'bris', q.x, q.y + 20); }
          if (q.y > H + 100) q.mort = true;
          break;
      }
    }
    for (i = m.proj.length - 1; i >= 0; i--) if (m.proj[i].mort) m.proj.splice(i, 1);
  }
  function toucheJoueur(m, q, rx, ry, saufOuTous) {
    for (var j = 0; j < m.joueurs.length; j++) {
      var v = m.joueurs[j];
      if (!v.vivant) continue;
      if (saufOuTous !== true && (v.slot === q.own && (q.life < 12 || saufOuTous === v.slot))) continue;
      if (q.x > v.x - PW - rx && q.x < v.x + PW + rx && q.y > v.y - PH - ry && q.y < v.y + ry) return v;
    }
    return null;
  }
  function toucheCaisse(m, q) {
    for (var j = 0; j < m.items.length; j++) { var it = m.items[j]; if (it.k === 'caisse' && Math.abs(it.x - q.x) < 20 && q.y > it.y - 36 && q.y < it.y + 4) { ouvre(m, it, null); return true; } }
    return false;
  }
  /* déplacement d'un petit objet avec rebonds (q.touche = solide touché ce tick) */
  function rebondit(m, q, amorti, r) {
    q.touche = null;
    q.x += q.vx * DT;
    var s = pointSolide(m, q.x + (q.vx > 0 ? r : -r), q.y, false);
    if (s) { q.x -= q.vx * DT; q.vx = -q.vx * amorti; q.touche = s; }
    q.y += q.vy * DT;
    s = pointSolide(m, q.x, q.y + (q.vy > 0 ? r : -r), q.vy > 0);
    if (s && !(s.u && q.vy <= 0)) {
      if (q.vy > 0) { q.y = s.y - r; q.vy = Math.abs(q.vy) < 90 ? 0 : -q.vy * amorti; q.vx *= 0.85; q.x += s.dx; }
      else { q.y = s.y + s.h + r; q.vy = -q.vy * amorti; }
      q.touche = s;
    }
  }

  /* ---------- objets au sol et caisses ---------- */
  function caisse(m) {
    var tops = m.stat.filter(function (s) { return s.w > 60 && s.y > 120; });
    var s = tops[Math.floor(rnd() * tops.length)];
    var x = s ? s.x + 24 + rnd() * Math.max(1, s.w - 48) : 200 + rnd() * (W - 400);
    m.items.push({ id: m.nid++, k: 'caisse', x: x, y: -30, vx: 0, vy: 0, sol: false, life: 0 });
    ev(m, 'caisse', x);
  }
  function tire() {
    var tot = 0, i; for (i = 0; i < BUTIN.length; i++) tot += BUTIN[i][1];
    var r = rnd() * tot; for (i = 0; i < BUTIN.length; i++) { r -= BUTIN[i][1]; if (r <= 0) return BUTIN[i][0]; }
    return 'pistolet';
  }
  function ouvre(m, it, p) {
    if (it.mort) return;
    it.mort = true;
    var k = tire();
    ev(m, 'ouvre', it.x, it.y, M.ITEMS.indexOf(k), k === 'serpent' ? 1 : 0);
    if (k === 'serpent') {
      m.proj.push({ id: m.nid++, k: 'serpent', x: it.x, y: it.y - 4, vx: 0, vy: -300, life: 0, own: p ? p.slot : -1, pv: 26, face: 1, cd: 30, sol: false });
      return;
    }
    if (p && !M.ARMES[k]) { bonus(m, p, k); return; }
    if (p && !p.w && !p.boom) { prend(m, p, k, M.ARMES[k].am); return; }
    m.items.push({ id: m.nid++, k: k, am: M.ARMES[k] ? M.ARMES[k].am : 0, x: it.x, y: it.y - 4, vx: (rnd() - 0.5) * 120, vy: -380, sol: false, life: 0 });
  }
  function bonus(m, p, k) {
    if (k === 'jetpack') p.jet = 300;
    else if (k === 'bouclier') { p.bou = 60; p.bouT = 720; }
    else if (k === 'soin') p.hp = Math.min(100, p.hp + 50);
    ev(m, 'prend', p.slot, M.ITEMS.indexOf(k));
  }
  function prend(m, p, k, am) { p.w = k; p.am = am; p.cd = 6; ev(m, 'prend', p.slot, M.ITEMS.indexOf(k)); }

  function pasItems(m) {
    var i, j, it;
    for (i = 0; i < m.items.length; i++) {
      it = m.items[i];
      if (it.mort) continue;
      it.life++;
      if (it.sol && it.support) { it.x += it.support.dx; it.y += it.support.dy; }
      it.vy += G * m.grav * DT; it.vx *= it.sol ? 0.8 : 0.99; it.vx += m.vent * DT * 0.3;
      if (it.vy > 1000) it.vy = 1000;
      it.x += it.vx * DT;
      var sx = pointSolide(m, it.x + (it.vx > 0 ? 14 : -14), it.y - 8, false);
      if (sx) { it.x -= it.vx * DT; it.vx = -it.vx * 0.3; }
      var y0 = it.y; it.y += it.vy * DT; it.sol = false; it.support = null;
      for (j = 0; j < m.sol.length; j++) {
        var s = m.sol[j];
        if (it.x > s.x - 4 && it.x < s.x + s.w + 4 && it.y >= s.y && y0 <= s.y + 2 + Math.max(0, s.dy) && it.vy >= 0) { it.y = s.y; it.vy = 0; it.sol = true; it.support = s; break; }
      }
      if (it.y > m.lave + 6) { it.mort = true; ev(m, 'pouf', it.x, m.lave); continue; }
      if (it.y > H + 80 || it.x < -80 || it.x > W + 80) { it.mort = true; continue; }
      // ramassage / ouverture
      for (j = 0; j < m.joueurs.length; j++) {
        var p = m.joueurs[j];
        if (!p.vivant || m.decompte > 0) continue;
        if (Math.abs(p.x - it.x) > 26 || it.y < p.y - PH - 14 || it.y - 30 > p.y) continue;
        if (it.k === 'caisse') { ouvre(m, it, p); break; }
        if (!M.ARMES[it.k]) { it.mort = true; bonus(m, p, it.k); break; }
        if (!p.w && !p.boom && it.life > 12) { it.mort = true; prend(m, p, it.k, it.am); break; }
      }
    }
    for (i = m.items.length - 1; i >= 0; i--) if (m.items[i].mort) m.items.splice(i, 1);
  }

  /* ---------- dangers d'arène ---------- */
  function dangers(m) {
    var A = m.A, i, j, p;
    var bl = A.boulet ? AL.posBoulet(A.boulet, m.tick) : null, bl0 = bl ? AL.posBoulet(A.boulet, m.tick - 1) : null;
    for (i = 0; i < m.joueurs.length; i++) {
      p = m.joueurs[i];
      if (!p.vivant) continue;
      if (p.y > H + 140 || p.x < -260 || p.x > W + 260 || p.y < -900) { meurt(m, p, 'chute', -1); continue; }
      if (p.y - 8 > m.lave) { meurt(m, p, 'lave', -1); continue; }
      if (A.mort) for (j = 0; j < A.mort.length; j++) {
        var z = A.mort[j];
        if (z[4] === 'lave') continue;
        if (chevauche(p.x - PW, p.y - PH, PW * 2, PH - 10, { x: z[0], y: z[1], w: z[2], h: z[3] })) { meurt(m, p, z[4], -1); break; }
      }
      if (!p.vivant) continue;
      var pics = (A.pics || []).slice();
      (A.pieges || []).forEach(function (pg) { if (AL.piegeActif(pg, m.tick)) pics.push(pg); });
      for (j = 0; j < pics.length; j++) {
        var k = pics[j];
        if (p.invu === 0 && chevauche(p.x - PW, p.y - PH, PW * 2, PH, { x: k[0], y: k[1] + 4, w: k[2], h: k[3] - 4 })) {
          p.invu = 40;
          var haut = k[1] < 100;
          blesse(m, p, 34, (p.x < k[0] + k[2] / 2 ? -1 : 1) * 200, haut ? 500 : -850, -1, 'pics');
          ev(m, 'pics', p.x, haut ? k[1] + k[3] : k[1]);
          break;
        }
      }
      if (bl && p.invu === 0 && p.vivant) {
        var d = Math.hypot(p.x - bl[0], p.y - 30 - bl[1]);
        if (d < A.boulet.r + 20) {
          var bvx = (bl[0] - bl0[0]) * 60, bvy = (bl[1] - bl0[1]) * 60;
          p.invu = 30;
          blesse(m, p, 28, bvx * 1.4 + (p.x > bl[0] ? 300 : -300), Math.min(-450, bvy - 300), -1, 'boulet');
          ev(m, 'cloche', bl[0], bl[1]);
        }
      }
    }
  }
  function poussees(m) {
    for (var i = 0; i < m.joueurs.length; i++) for (var j = i + 1; j < m.joueurs.length; j++) {
      var a = m.joueurs[i], b = m.joueurs[j];
      if (!a.vivant || !b.vivant) continue;
      var dx = b.x - a.x;
      if (Math.abs(dx) < PW * 1.6 && Math.abs(a.y - b.y) < PH * 0.8) { var f = (dx >= 0 ? 1 : -1) * 18; a.vx -= f; b.vx += f; }
    }
  }

  /* ---------- instantané réseau ---------- */
  M.snap = function (m) {
    var s = { t: 's', k: m.tick, ts: M.ts(m), p: [], q: [], it: [] };
    m.joueurs.forEach(function (p) {
      var fl = (p.sol ? 1 : 0) | (p.vivant ? 2 : 0) | (p.face > 0 ? 4 : 0) | (p.glisse ? 8 : 0) | (p.pousse ? 16 : 0) | (p.stun > 0 ? 32 : 0) | (p.sauts > 0 ? 64 : 0) | (p.charge > 0 ? 128 : 0) | (p.invu > 0 ? 256 : 0) | (p.bras ? 512 : 0);
      s.p.push([p.slot, Math.round(p.x * 10) / 10, Math.round(p.y * 10) / 10, Math.round(p.vx), Math.round(p.vy), fl, Math.max(0, Math.round(p.hp)), p.w ? M.LA.indexOf(p.w) + 1 : 0, p.am, Math.round(p.aim * 100), p.frappe, p.swing, p.jet, p.bou, p.ack, p.mur, p.chute, p.coyote]);
    });
    m.proj.forEach(function (q) {
      var aux = q.k === 'arme' ? M.LA.indexOf(q.w) + 1 : q.k === 'mine' ? (q.arme > 0 ? 0 : q.boum ? 2 : 1) : q.k === 'serpent' ? q.face : q.k === 'glacon' ? (q.ret > 0 ? 1 : 0) : 0;
      var rot = q.k === 'arme' ? q.rot : Math.atan2(q.vy, q.vx);
      s.q.push([q.id, M.PROJ.indexOf(q.k), Math.round(q.x), Math.round(q.y), Math.round(rot * 100), q.own, aux]);
    });
    m.items.forEach(function (it) { s.it.push([it.id, M.ITEMS.indexOf(it.k), Math.round(it.x), Math.round(it.y)]); });
    s.b = m.bris.map(function (b) { return b.pv > 0 ? 1 : 0; }).join('');
    if (m.lave < 9000) s.lv = Math.round(m.lave);
    if (m.vent) s.vt = Math.round(m.vent);
    if (m.ms) s.ms = 1;
    if (m.decompte) s.dc = m.decompte;
    if (m.slow) { s.sl = m.slow; s.f = m.focus; }
    return s;
  };
})(typeof window !== 'undefined' ? window : this);
