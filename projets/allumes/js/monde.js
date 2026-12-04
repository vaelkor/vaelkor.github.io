/* Les Allumés — simulation du monde (exécutée par l'hôte, 60 ticks/s).
 * Le déplacement d'un joueur (M.bouge) est aussi utilisé par les invités (prédiction) et par les bots (anticipation). */
(function (root) {
  'use strict';
  var AL = root.AL = root.AL || {};
  var M = AL.M = {};
  var W = M.W = 1280, H = M.H = 720, DT = M.DT = 1 / 60;
  var G = 2300, PW = 11, PH = 58, RUN = 340, JUMP = 800, JUMP2 = 690;
  M.PW = PW; M.PH = PH; M.G = G; M.RUN = RUN;
  M.DUREE_MS = 60 * 60;                     // mort subite après 60 s de combat

  /* ---------- cosmétiques ---------- */
  M.COULEURS = ['#ff4d6d', '#4cc9f0', '#ffd23f', '#7bf1a8', '#c77dff', '#ff8c42', '#f15bb5', '#f1f3f5', '#3a86ff', '#a3e635', '#00e5c7', '#ff7a5c', '#9b5de5', '#f4a261', '#90e0ef', '#8d99ae'];
  M.NOMS_COUL = ['Rouge', 'Bleu', 'Jaune', 'Menthe', 'Violet', 'Orange', 'Rose', 'Blanc', 'Azur', 'Citron', 'Turquoise', 'Corail', 'Prune', 'Sable', 'Ciel', 'Acier'];
  M.CHAPEAUX = ['rien', 'couronne', 'casquette', 'bandeau', 'cornes', 'aureole', 'haut', 'antenne', 'crete', 'chef', 'pirate', 'sorcier', 'cowboy', 'chat', 'helice', 'bonnet', 'fleur', 'casque'];
  M.NOMS_CHAP = ['Rien', 'Couronne', 'Casquette', 'Bandeau', 'Cornes', 'Auréole', 'Haut-de-forme', 'Antenne', 'Crête', 'Toque', 'Bicorne de pirate', 'Chapeau de sorcier', 'Chapeau de cowboy', 'Oreilles de chat', 'Casquette à hélice', 'Bonnet à pompon', 'Fleur', 'Casque de chantier'];
  M.VISAGES = ['normal', 'colere', 'kawaii', 'lunettes', 'masque', 'cyclope', 'sommeil', 'etoiles'];
  M.NOMS_VIS = ['Normal', 'Grrr', 'Kawaii', 'Lunettes noires', 'Masque de justicier', 'Cyclope', 'Endormi', 'Yeux étoilés'];
  M.TRAINEES = ['aucune', 'bulles', 'etincelles', 'arcenciel', 'flammes', 'etoiles', 'notes'];
  M.NOMS_TRAI = ['Aucune', 'Bulles', 'Étincelles', 'Arc-en-ciel', 'Flammes', 'Étoiles', 'Notes de musique'];
  M.EMOTES = ['👋 Salut !', '😂 MDR', '😎 Trop facile', '💪 Viens !', '😱 Oups…', '🎉 GG !'];

  /* ---------- modes ---------- */
  M.MODES = {
    classique: { nom: 'Classique', desc: 'Le dernier debout gagne la manche.' },
    equipes: { nom: 'Équipes', desc: 'Rouges contre Bleus : la dernière équipe debout gagne.', equipes: true },
    roi: { nom: 'Roi de la colline', desc: 'Reste seul dans la zone 10 secondes. On réapparaît après un K.O.', respawn: true },
    foot: { nom: 'Football', desc: 'Deux équipes, un ballon, deux cages. Un but = une manche.', equipes: true, respawn: true },
    unique: { nom: 'Arme unique', desc: 'Tout le monde a la même arme, et les caisses aussi.' },
    lune: { nom: 'Chaos lunaire', desc: 'Gravité lunaire et pluie de caisses partout.' },
    gungame: { nom: 'Gun Game', desc: 'Chaque K.O. te donne l\'arme suivante. Termine la liste pour gagner.', respawn: true }
  };
  M.LISTE_MODES = Object.keys(M.MODES);
  M.GG = ['pistolet', 'sulfateuse', 'petoire', 'minigun', 'sniper', 'bazooka', 'laser', 'gel', 'grenades', 'boomerang', 'tronconneuse', 'katana'];

  /* ---------- armes ---------- */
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
    boomerang: { nom: 'Boomerang', am: -1, cd: 20 },
    grappin: { nom: 'Grappin', am: -1, cd: 26 },
    gel: { nom: 'Rayon gelant', am: 4, cd: 42 },
    tronconneuse: { nom: 'Tronçonneuse', am: 260, cd: 0, auto: true, melee: true },
    trounoir: { nom: 'Mini trou noir', am: 1, cd: 30 },
    minigun: { nom: 'Minigun', am: 90, cd: 3, auto: true },
    lasso: { nom: 'Lasso', am: -1, cd: 40 },
    banane: { nom: 'Peaux de banane', am: 3, cd: 20 },
    teleporteur: { nom: 'Téléporteur', am: 4, cd: 24 }
  };
  M.LA = Object.keys(M.ARMES);                                  // index réseau : i + 1 (0 = mains nues)
  M.BONUS = ['jetpack', 'bouclier', 'soin', 'potion'];
  M.ITEMS = ['caisse'].concat(M.LA, M.BONUS);
  M.PROJ = ['balle', 'plomb', 'roquette', 'grenade', 'collante', 'mine', 'boomerang', 'arme', 'serpent', 'bombe', 'glacon', 'crochet', 'lasso', 'trounoir', 'banane'];
  M.NOMS_BONUS = { jetpack: 'Jetpack', bouclier: 'Bouclier', soin: 'Soin', potion: 'Potion mystère', serpent: 'Serpent surprise !' };
  M.EVENEMENTS = ['Pluie de caisses !', 'Gravité en panne !', 'Tremblement de terre !'];
  var BUTIN = [['pistolet', 10], ['sulfateuse', 6], ['petoire', 7], ['sniper', 5], ['bazooka', 5], ['grenades', 7], ['collante', 5], ['mines', 4],
    ['laser', 4], ['katana', 7], ['marteau', 5], ['boomerang', 6], ['grappin', 5], ['gel', 5], ['tronconneuse', 4], ['trounoir', 3], ['minigun', 4],
    ['lasso', 5], ['banane', 5], ['teleporteur', 4], ['jetpack', 4], ['bouclier', 4], ['soin', 3], ['potion', 4], ['serpent', 3]];

  function rnd() { return Math.random(); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  M.clamp = clamp;

  /* ---------- création ---------- */
  M.creer = function (arIdx, slots, opts) {
    var A = AL.ARENES[arIdx];
    opts = opts || {};
    var mode = M.MODES[opts.mode] ? opts.mode : 'classique';
    var m = {
      ar: arIdx, A: A, tick: 0, joueurs: [], proj: [], items: [], ev: [], nid: 1,
      stat: A.s.map(function (s) { var o = s[4] || ''; return { x: s[0], y: s[1], w: s[2], h: s[3], u: o.indexOf('u') >= 0, g: o.indexOf('g') >= 0, dx: 0, dy: 0, tapis: s[5] && s[5].tapis || 0 }; }),
      mob: (A.m || []).map(function (p) { return { def: p, x: p.x, y: p.y, w: p.l, h: p.h, u: false, g: !!A.glace, dx: 0, dy: 0, tapis: 0 }; }),
      bris: (A.b || []).map(function (b) { return { x: b[0], y: b[1], w: b[2], h: b[3], mat: b[4], pv: b[5], u: false, g: b[4] === 'glace', dx: 0, dy: 0, tapis: 0 }; }),
      sol: [], lave: A.lave ? A.lave.y : 9999, vent: A.ventFixe || 0, ventCible: 0, ventT: 420,
      objets: opts.objets === undefined ? 1 : opts.objets, prochaineCaisse: 50, ms: false, slow: 0, gel: 0, decompte: 150,
      fin: -1, termine: false, gagnant: -1, gagnantEq: -1, focus: null, kt: -1, grav0: A.grav || 1, grav: A.grav || 1,
      mode: mode, ff: !!opts.ff, eq: opts.eq || {}, respawn: !!M.MODES[mode].respawn, equipes: !!M.MODES[mode].equipes,
      armeUnique: opts.armeUnique && M.ARMES[opts.armeUnique] ? opts.armeUnique : M.LA[Math.floor(rnd() * M.LA.length)],
      evtT: 900 + Math.floor(rnd() * 600), gravEvt: 0, zone: null, zoneT: 0, ballon: null, foudre: null, foudreT: 360, eclairT: 200, dernierKO: null
    };
    if (mode === 'lune') { m.grav0 = m.grav = Math.min(m.grav, 1) * 0.45; m.objets = 2; }
    if (mode === 'gungame') m.objets = 0;
    if (mode === 'foot') m.objets = 0;
    var sp = A.spawns.slice(); melange(sp);
    var parEq = [0, 0];
    slots.forEach(function (s, i) {
      var p, e = m.eq[s] === 1 ? 1 : 0;
      if (A.spawnsEq) { var l = A.spawnsEq[e]; p = l[parEq[e]++ % l.length]; }
      else p = sp[i % sp.length];
      var j = nouveauJoueur(s, p[0] + (i >= sp.length ? 20 : 0), p[1] - 160);
      j.eq = m.equipes ? e : -1;
      equipeDepart(m, j);
      m.joueurs.push(j);
    });
    majSolides(m);
    if (mode === 'roi') nouvelleZone(m);
    if (mode === 'foot') m.ballon = { x: W / 2, y: 200, vx: 0, vy: 0, rot: 0, dernier: -1, cd: {} };
    if (m.objets) { caisse(m); if (slots.length > 3) caisse(m); }
    return m;
  };
  function equipeDepart(m, j) {
    if (m.mode === 'gungame') { j.w = M.GG[Math.min(j.niv, M.GG.length - 1)]; j.am = -1; }
    else if (m.mode === 'unique') { j.w = m.armeUnique; j.am = M.ARMES[m.armeUnique].am; }
  }
  function melange(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } }
  function nouveauJoueur(slot, x, y) {
    return {
      slot: slot, x: x, y: y, vx: 0, vy: 0, face: x < W / 2 ? 1 : -1, aim: x < W / 2 ? 0 : Math.PI, sol: false, mur: 0, glisse: false, sauts: 1, coyote: 0, tampon: 0, chute: 0,
      hp: 100, vivant: true, w: '', am: 0, cd: 0, frappe: 0, bras: 0, swing: 0, charge: 0, jet: 0, pousse: false, bou: 0, bouT: 0, stun: 0, invu: 0,
      jc: 0, fc: 0, kc: 0, xc: 0, ec: 0, bas: false, ack: 0, kills: 0, dernier: -1, dernierT: -999, touches: null, boom: 0, support: null,
      eq: -1, garde: false, gardeT: 0, endu: 100, dashT: 0, dashCd: 0, dashAir: true, saisi: -1, saisiPar: -1, saisiT: 0, projete: 0, projPar: -1,
      combo: 0, comboT: 0, gel: 0, glissade: 0, geant: 0, mini: 0, emote: 0, emoteT: 0, grappin: null, grappinT: 0, niv: 0, pts: 0, spin: 0, scie: false,
      reapT: 0, plonge: false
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
  M.chevauche = chevauche;
  function pointSolide(m, x, y, avecU) {
    for (var i = 0; i < m.sol.length; i++) { var s = m.sol[i]; if ((!s.u || avecU) && x > s.x && x < s.x + s.w && y > s.y && y < s.y + s.h) return s; }
    return null;
  }
  M.pointSolide = pointSolide;
  function boiteLibre(m, x, y) {
    for (var i = 0; i < m.sol.length; i++) { var s = m.sol[i]; if (!s.u && chevauche(x - PW, y - PH, PW * 2, PH, s)) return false; }
    return x > 10 && x < W - 10 && y > 0 && y < H + 40;
  }

  /* ---------- déplacement d'un joueur (partagé avec la prédiction et les bots) ----------
   * inp = { g, d, h, b, s (saut maintenu), gd (garde), a (visée) } ; e = { saut, bas, dash } fronts montants */
  M.bouge = function (m, p, inp, e) {
    var dir = (inp.d ? 1 : 0) - (inp.g ? 1 : 0);
    var glace = p.sol && p.support && p.support.g;
    var bloque = p.gel > 0 || p.glissade > 0;
    if (bloque) { dir = 0; e = { saut: false, bas: false, dash: false }; }
    var ctrl = p.stun > 0 ? 0.25 : 1;
    var vmax = RUN * (p.mini ? 1.25 : p.geant ? 0.92 : 1) * (p.garde ? 0.35 : 1) * (p.spin > 10 ? 0.55 : 1);
    // support mobile / tapis roulant
    if (p.sol && p.support) {
      if (p.support.dx || p.support.dy) { deplaceX(m, p, p.support.dx); p.y += p.support.dy; }
      if (p.support.tapis) deplaceX(m, p, p.support.tapis * DT);
    }
    if (p.sol) p.dashAir = true;
    // ruée (dash)
    if (p.dashCd > 0) p.dashCd--;
    p.evDash = 0;
    if (e.dash && p.dashCd === 0 && (p.sol || p.dashAir) && p.stun < 8 && !p.garde) {
      var dd = dir || p.face;
      p.vx = dd * 920; p.vy = p.sol ? p.vy : Math.min(p.vy * 0.3, -90);
      p.dashT = 10; p.dashCd = 42; if (!p.sol) p.dashAir = false; p.evDash = dd;
      p.grappin = null;
    }
    if (p.dashT > 0) p.dashT--;
    if (p.dashT > 0) { /* on garde l'élan */ }
    else if (dir) {
      var acc = (p.sol ? (glace ? 900 : 4600) : 2400) * ctrl * DT, cible = dir * vmax;
      if (dir > 0 ? p.vx < cible : p.vx > cible) p.vx = dir > 0 ? Math.min(cible, p.vx + acc) : Math.max(cible, p.vx - acc);
      else if (p.sol) p.vx *= glace ? 0.995 : 0.9;
    } else if (p.sol) p.vx *= glace || bloque ? 0.985 : (p.stun > 0 ? 0.9 : 0.68);
    else p.vx *= 0.99;
    if (!bloque) {
      p.aim = inp.a;
      var c = Math.cos(p.aim);
      if (Math.abs(c) > 0.05) p.face = c > 0 ? 1 : -1; else if (dir) p.face = dir;
    }
    p.evSaut = 0;
    // grappin : on lâche en sautant
    if (p.grappin && e.saut) { p.grappin = null; p.vy = Math.min(p.vy, -520); p.sauts = 1; e = { saut: false, bas: e.bas, dash: false }; p.evSaut = 3; }
    // saut
    if (e.saut) p.tampon = 7;
    if (p.tampon > 0) p.tampon--;
    if (p.sol) { p.coyote = 6; p.sauts = 1; } else if (p.coyote > 0) p.coyote--;
    var js = p.mini ? 1.12 : 1;
    if (p.tampon > 0 && p.stun < 12 && !bloque) {
      if (p.coyote > 0) { p.vy = -JUMP * js; p.sol = false; p.coyote = 0; p.tampon = 0; p.evSaut = 1; }
      else if (p.mur && !p.sol) { p.vy = -720 * js; p.vx = -p.mur * 470; p.face = -p.mur; p.tampon = 0; p.evSaut = 2; }
      else if (p.sauts > 0 && !p.jet) { p.vy = -JUMP2 * js; p.sauts = 0; p.tampon = 0; p.evSaut = 3; }
    }
    if (e.bas && p.sol && p.support && p.support.u) { p.chute = 14; p.sol = false; p.y += 2; }
    if (p.chute > 0) p.chute--;
    // gravité, jetpack, grappin, glissade murale
    var g = G * m.grav;
    p.pousse = false;
    if (p.jet > 0 && inp.s && !p.sol && p.vy > -500 && !p.evSaut && !bloque) {
      if (p.vy > -380) p.vy -= 3400 * DT; p.jet--; p.pousse = true;
    }
    if (p.grappin) {
      var gx = p.grappin.x - p.x, gy = p.grappin.y - (p.y - 40), gd = Math.hypot(gx, gy) || 1;
      if (gd < 40) p.grappin = null;
      else { p.vx += gx / gd * 3000 * DT; p.vy += gy / gd * 3000 * DT - g * DT * 0.85; var vg = Math.hypot(p.vx, p.vy); if (vg > 1050) { p.vx *= 1050 / vg; p.vy *= 1050 / vg; } }
    }
    if (!inp.s && p.vy < -260 && !p.pousse && !p.grappin && p.dashT === 0 && p.projete === 0) p.vy += g * DT * 1.1;   // saut court si on relâche
    if (p.dashT > 0) p.vy += g * DT * 0.25; else p.vy += g * DT;
    if (p.plonge) p.vy = Math.max(p.vy, 950);
    p.glisse = false;
    if (p.mur && !p.sol && p.vy > 0 && dir === p.mur) { if (p.vy > 150) p.vy = 150; p.glisse = true; }
    if (p.vy > 1250) p.vy = 1250;
    if (m.vent) p.vx += m.vent * DT * (p.sol ? 0.45 : 0.8) * (p.geant ? 0.5 : 1);
    // collisions
    deplaceX(m, p, p.vx * DT);
    deplaceY(m, p, p.vy * DT);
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
        p.y = s.y; p.vy = 0; p.sol = true; support = s;
      } else if (dy >= 0 && bas0 <= s.y + 12 + Math.max(0, s.dy)) {
        p.y = s.y; if (p.vy > 0) p.vy = 0; p.sol = true; support = s;
      } else if (dy < 0 && p.y - PH < s.y + s.h && bas0 - PH >= s.y + s.h - 14) {
        p.y = s.y + s.h + PH; if (p.vy < 0) p.vy = 0;
      } else {
        var gauche = (p.x + PW) - s.x, droite = (s.x + s.w) - (p.x - PW), haut = p.y - s.y;
        if (haut < 16 && haut <= gauche && haut <= droite) { p.y = s.y; p.vy = Math.min(p.vy, 0); p.sol = true; support = s; }
        else if (gauche < droite) p.x = s.x - PW; else p.x = s.x + s.w + PW;
      }
    }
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
    twists(m);
    // caisses
    if (m.objets && m.decompte === 0 && --m.prochaineCaisse <= 0) {
      if (m.items.length < 5) caisse(m);
      m.prochaineCaisse = (m.objets === 2 ? 110 : 220) + Math.floor(rnd() * (m.objets === 2 ? 110 : 200));
    }
    // joueurs
    for (i = 0; i < m.joueurs.length; i++) {
      p = m.joueurs[i];
      if (!p.vivant) { reapparition(m, p); continue; }
      var inp = inputs[p.slot] || VIDE;
      if (m.decompte > 0) inp = figeInp(inp);
      pasJoueur(m, p, inp);
    }
    for (i = 0; i < m.joueurs.length; i++) { p = m.joueurs[i]; if (p.vivant && p.saisi >= 0) tientSaisi(m, p); }
    poussees(m);
    pasProj(m);
    pasItems(m);
    if (m.ballon) pasBallon(m);
    dangers(m);
    if (m.zone) pasZone(m);
    finDeManche(m);
  };
  var VIDE = { g: 0, d: 0, h: 0, b: 0, s: 0, a: 0, j: 0, f: 0, k: 0, fh: 0, gd: 0, x: 0, e: 0, ei: 0 };
  function figeInp(inp) { return { g: 0, d: 0, h: 0, b: 0, s: 0, a: inp.a, j: inp.j, f: inp.f, k: inp.k, x: inp.x, e: inp.e, ei: inp.ei, fh: 0, gd: 0, gel: true }; }
  M.ts = function (m) { return m.slow > 0 ? 0.28 : 1; };
  function eqDe(m, slot) { var p = joueurSlot(m, slot); return p ? p.eq : -1; }
  M.amis = function (m, a, b) { return m.equipes && a && b && a !== b && a.eq >= 0 && a.eq === b.eq; };

  function twists(m) {
    var A = m.A;
    if (A.vent) {
      if (--m.ventT <= 0) {
        if (m.ventCible) { m.ventCible = 0; m.ventT = 360 + Math.floor(rnd() * 240); }
        else { m.ventCible = (rnd() < 0.5 ? -1 : 1) * (900 + rnd() * 400); m.ventT = 200 + Math.floor(rnd() * 120); ev(m, 'vent', m.ventCible > 0 ? 1 : -1); }
      }
      m.vent += (m.ventCible - m.vent) * 0.03;
      if (Math.abs(m.vent) < 5 && !m.ventCible) m.vent = 0;
    }
    if (A.lave && m.tick > A.lave.debut && m.lave > A.lave.min && !m.respawn) {
      if (m.tick === A.lave.debut + 1) ev(m, 'annonce', 1);
      m.lave -= A.lave.vitesse;
    }
    if (A.glacons && m.decompte === 0 && m.tick % 170 === 0) {
      var gx = 60 + rnd() * (W - 120);
      ev(m, 'alerte', gx);
      m.proj.push({ id: m.nid++, k: 'glacon', x: gx, y: -60, vx: 0, vy: 0, life: 0, own: -1, ret: 50 });
    }
    if (A.foudre && m.decompte === 0) {
      if (--m.eclairT <= 0) { ev(m, 'eclair'); m.eclairT = 160 + Math.floor(rnd() * 260); }
      if (m.foudre) {
        if (--m.foudre.t <= 0) { frappeFoudre(m, m.foudre.x); m.foudre = null; }
      } else if (--m.foudreT <= 0) {
        var cible = m.joueurs.filter(function (q) { return q.vivant; });
        var fx = cible.length && rnd() < 0.6 ? cible[Math.floor(rnd() * cible.length)].x : 80 + rnd() * (W - 160);
        m.foudre = { x: clamp(fx + (rnd() - 0.5) * 80, 40, W - 40), t: 70 };
        m.foudreT = 280 + Math.floor(rnd() * 240);
      }
    }
    // évènements aléatoires
    if (m.mode !== 'foot' && m.decompte === 0 && m.fin < 0 && --m.evtT <= 0) {
      var k = Math.floor(rnd() * M.EVENEMENTS.length);
      if (k === 0) { for (var c = 0; c < 5; c++) caisse(m); }
      else if (k === 1) m.gravEvt = 480;
      else {
        m.joueurs.forEach(function (q) { if (q.vivant && q.sol) { q.vy = -420 - rnd() * 200; q.sol = false; q.stun = Math.max(q.stun, 10); } });
        m.bris.forEach(function (b) { if (b.pv > 0 && rnd() < 0.5) abime(m, b, 1); });
      }
      ev(m, 'evt', k);
      m.evtT = 1200 + Math.floor(rnd() * 900);
    }
    if (m.gravEvt > 0) { m.gravEvt--; m.grav = m.grav0 * 0.42; } else m.grav = m.grav0;
    // mort subite
    if (!m.respawn && !m.ms && m.tick > M.DUREE_MS + 150 && m.fin < 0) { m.ms = true; ev(m, 'annonce', 2); }
    if (m.ms && m.fin < 0 && m.tick % 38 === 0) m.proj.push({ id: m.nid++, k: 'bombe', x: 40 + rnd() * (W - 80), y: -40, vx: 0, vy: 200, life: 0, own: -1 });
  }
  function frappeFoudre(m, x) {
    var y = 0;
    while (y < H + 40 && !pointSolide(m, x, y, false)) y += 6;
    ev(m, 'foudre', x, y);
    m.joueurs.forEach(function (q) {
      if (q.vivant && Math.abs(q.x - x) < 34 && q.y - PH < y) blesse(m, q, 45, (q.x < x ? -1 : 1) * 500, -600, -1, 'foudre');
    });
    m.items.forEach(function (it) { if (it.k === 'caisse' && Math.abs(it.x - x) < 30) ouvre(m, it, null); });
    m.bris.forEach(function (b) { if (b.pv > 0 && x > b.x - 20 && x < b.x + b.w + 20) abime(m, b, 3); });
  }

  /* ---------- fin de manche selon le mode ---------- */
  function finDeManche(m) {
    if (m.fin >= 0) { if (m.tick >= m.fin && m.slow === 0) m.termine = true; return; }
    if (m.joueurs.length < 2) return;
    var vivants = m.joueurs.filter(function (q) { return q.vivant; });
    if (m.mode === 'roi' || m.mode === 'gungame' || m.mode === 'foot') return;   // gérés ailleurs
    if (m.equipes) {
      var eqs = {}; vivants.forEach(function (q) { eqs[q.eq] = 1; });
      var n = Object.keys(eqs).length;
      if (n <= 1) { termine(m, vivants.length ? vivants[0].slot : -1, vivants.length ? vivants[0].eq : -1, m.slow > 0 ? 40 : 75); }
      return;
    }
    if (vivants.length <= 1) termine(m, vivants.length ? vivants[0].slot : -1, -1, m.slow > 0 ? 40 : 75);
  }
  function termine(m, gagnant, eq, delai) {
    m.fin = m.tick + delai; m.gagnant = gagnant; m.gagnantEq = eq;
    if (m.dernierKO && m.tick - m.dernierKO.k < 30) m.kt = m.dernierKO.k;
  }

  function reapparition(m, p) {
    if (!m.respawn || m.fin >= 0 || p.reapT <= 0) return;
    if (--p.reapT > 0) return;
    var A = m.A, sp;
    if (A.spawnsEq && p.eq >= 0) { var l = A.spawnsEq[p.eq]; sp = l[Math.floor(rnd() * l.length)]; }
    else sp = A.spawns[Math.floor(rnd() * A.spawns.length)];
    var n = nouveauJoueur(p.slot, sp[0], sp[1] - 120);
    n.eq = p.eq; n.kills = p.kills; n.niv = p.niv; n.pts = p.pts; n.invu = 90;
    n.jc = p.jc; n.fc = p.fc; n.kc = p.kc; n.xc = p.xc; n.ec = p.ec; n.ack = p.ack;
    equipeDepart(m, n);
    for (var k in n) p[k] = n[k];
    ev(m, 'reapparait', p.slot, p.x, p.y);
  }

  function pasJoueur(m, p, inp) {
    if (p.cd > 0) p.cd--;
    if (p.stun > 0) p.stun--;
    if (p.invu > 0) p.invu--;
    if (p.gel > 0) p.gel--;
    if (p.glissade > 0) p.glissade--;
    if (p.projete > 0) p.projete--;
    if (p.comboT > 0) p.comboT--; else p.combo = 0;
    if (p.emoteT > 0) p.emoteT--;
    if (p.geant > 0) p.geant--;
    if (p.mini > 0) p.mini--;
    if (p.grappin && ++p.grappinT > 110) p.grappin = null;
    if (p.bouT > 0 && --p.bouT === 0) p.bou = 0;
    var fige = !!inp.gel;
    var eSaut = (inp.j | 0) !== p.jc && !fige, eTir = (inp.f | 0) !== p.fc && !fige, eLance = (inp.k | 0) !== p.kc && !fige;
    var eDash = (inp.x | 0) !== p.xc && !fige, eEmote = (inp.e | 0) !== p.ec;
    p.jc = inp.j | 0; p.fc = inp.f | 0; p.kc = inp.k | 0; p.xc = inp.x | 0; p.ec = inp.e | 0;
    var eBas = inp.b && !p.bas; p.bas = !!inp.b;
    if (inp.sq) p.ack = inp.sq | 0;
    if (eEmote) { p.emote = clamp(inp.ei | 0, 0, M.EMOTES.length - 1); p.emoteT = 110; ev(m, 'emote', p.slot, p.emote); }
    // attrapé : on se débat
    if (p.saisiPar >= 0) {
      if (eSaut || eTir || eDash || eLance) { p.saisiT -= 14; ev(m, 'debat', p.slot); }
      return;
    }
    // garde
    var veutGarde = !!inp.gd && !fige && p.stun < 8 && p.gel === 0 && p.glissade === 0 && p.saisi < 0 && p.spin < 10;
    if (veutGarde) {
      if (!p.garde) { p.garde = true; p.gardeT = 0; } else p.gardeT++;
      p.endu -= 0.32;
      if (p.endu <= 0) { p.endu = 0; p.garde = false; p.stun = 55; ev(m, 'cassegarde', p.slot, p.x, p.y); }
    } else { p.garde = false; p.endu = Math.min(100, p.endu + 0.45); }
    var sol0 = p.sol, vy0 = p.vy;
    M.bouge(m, p, inp, { saut: eSaut, bas: eBas, dash: eDash });
    if (p.evSaut) ev(m, 'saut', p.slot, p.evSaut, p.x, p.y);
    if (p.evDash) ev(m, 'dash', p.slot, p.evDash, p.x, p.y);
    if (!sol0 && p.sol && vy0 > 500) ev(m, 'atterrit', p.x, p.y, vy0);
    if (p.plonge) {
      if (p.sol) { p.plonge = false; atterrissagePlonge(m, p); }
      else for (var i = 0; i < m.joueurs.length; i++) {
        var v = m.joueurs[i];
        if (v === p || !v.vivant || M.amis(m, p, v) && !m.ff) continue;
        if (Math.abs(v.x - p.x) < PW * 2 + 4 && p.y > v.y - PH - 4 && p.y < v.y - PH + 30) {
          blesse(m, v, 20, p.face * 150, 420, p.slot, 'plongeon'); v.stun = Math.max(v.stun, 22);
          p.plonge = false; p.vy = -620; p.sauts = 1; ev(m, 'onde', p.x, p.y); break;
        }
      }
    }
    // attaques
    if (p.frappe > 0) { p.frappe--; if (p.frappe === 11 || p.frappe === 10) coupPoing(m, p); }
    if (p.swing > 0) { p.swing--; pasSwing(m, p); }
    if (p.charge > 0) { p.charge--; if (p.charge === 0) feuLaser(m, p); }
    var arme = p.w && M.ARMES[p.w];
    p.scie = false;
    if (p.w === 'minigun') { if (inp.fh && !p.garde && p.stun < 8) p.spin = Math.min(40, p.spin + 2); else p.spin = Math.max(0, p.spin - 1); }
    else p.spin = 0;
    if (fige || p.gel > 0 || p.glissade > 0 || p.stun > 6) return;
    if (p.garde) return;
    if (eLance) {
      if (p.saisi >= 0) { projette(m, p); return; }
      if (p.w) { lancer(m, p); return; }
      saisir(m, p); return;
    }
    if (p.saisi >= 0) { if (eTir) projette(m, p); return; }
    if (eTir || (arme && arme.auto && inp.fh)) {
      if (!arme) {
        if (eTir && !p.sol && Math.sin(p.aim) > 0.75 && !p.plonge) { p.plonge = true; p.vx *= 0.3; ev(m, 'whoosh', p.slot); }
        else if (eTir && p.frappe === 0 && p.cd === 0) { p.frappe = 16; p.bras ^= 1; p.cd = 6; p.touches = []; ev(m, 'whoosh', p.slot); }
      } else if (p.w === 'tronconneuse') {
        if (p.am === 0) { if (eTir) { ev(m, 'clic', p.slot); lancer(m, p); } }
        else { p.scie = true; if (p.am > 0) p.am--; if (m.tick % 5 === 0) scie(m, p); }
      } else if (p.w === 'minigun') {
        if (p.am === 0) { if (eTir) { ev(m, 'clic', p.slot); lancer(m, p); } }
        else if (p.spin >= 24 && p.cd === 0) tirer(m, p);
      } else if (p.cd === 0 && p.swing === 0 && p.charge === 0) {
        if (p.am === 0) { if (eTir) { ev(m, 'clic', p.slot); lancer(m, p); } }
        else tirer(m, p);
      }
    }
  }

  /* ---------- prises : attraper et projeter ---------- */
  function saisir(m, p) {
    var e = epaule(p);
    for (var i = 0; i < m.joueurs.length; i++) {
      var v = m.joueurs[i];
      if (v === p || !v.vivant || v.saisiPar >= 0 || v.saisi >= 0 || v.invu > 0) continue;
      if (M.amis(m, p, v) && !m.ff) continue;
      if (Math.abs(v.x - (p.x + p.face * 22)) < 26 && Math.abs(v.y - p.y) < 40) {
        p.saisi = v.slot; v.saisiPar = p.slot; v.saisiT = 110; v.garde = false; v.grappin = null; v.plonge = false;
        if (v.saisi >= 0) lache(m, v);
        p.cd = 10; ev(m, 'saisie', p.slot, v.slot, e[0], e[1]);
        return;
      }
    }
    ev(m, 'whoosh', p.slot); p.cd = 12;
  }
  function tientSaisi(m, p) {
    var v = joueurSlot(m, p.saisi);
    if (!v || !v.vivant || v.saisiPar !== p.slot || p.stun > 10) { lache(m, p); return; }
    v.x = p.x + p.face * 4; v.y = p.y - 60; v.vx = p.vx; v.vy = p.vy; v.sol = false; v.support = null; v.face = -p.face;
    if (--v.saisiT <= 0) { lache(m, p); v.vy = -480; v.vx = -p.face * 200; ev(m, 'echappe', v.slot); }
  }
  function lache(m, p) {
    var v = joueurSlot(m, p.saisi);
    if (v && v.saisiPar === p.slot) v.saisiPar = -1;
    p.saisi = -1;
  }
  function projette(m, p) {
    var v = joueurSlot(m, p.saisi);
    lache(m, p);
    if (!v) return;
    var a = p.aim;
    v.vx = Math.cos(a) * 1150 + p.vx * 0.4; v.vy = Math.sin(a) * 1150 - 300;
    v.projete = 45; v.projPar = p.slot; v.stun = 32; p.cd = 14;
    blesse(m, v, 10, 0, 0, p.slot, 'projete');
    ev(m, 'projete', p.slot, v.slot, v.x, v.y);
  }

  /* ---------- combat ---------- */
  function epaule(p) { return [p.x, p.y - 42]; }
  function coupPoing(m, p) {
    var e = epaule(p), ca = Math.cos(p.aim), sa = Math.sin(p.aim), touche = false;
    var fort = p.dashT > 0 || p.combo >= 2, i, v;
    for (var s = 0.4; s <= 1.01; s += 0.3) {
      var hx = e[0] + ca * 34 * s, hy = e[1] + sa * 34 * s;
      for (i = 0; i < m.joueurs.length; i++) {
        v = m.joueurs[i];
        if (v === p || !v.vivant || p.touches.indexOf(v.slot) >= 0) continue;
        if (distBoite(v, hx, hy) < 15) {
          p.touches.push(v.slot); touche = true;
          if (M.amis(m, p, v) && !m.ff) continue;
          p.combo++; p.comboT = 34;
          var gm = p.geant ? 1.5 : 1;
          if (p.combo >= 3) {
            blesse(m, v, Math.round(19 * gm), ca * 380, -680, p.slot, 'combo');
            ev(m, 'combo', p.slot, p.combo, v.x, v.y - 40); p.combo = 0;
          } else if (fort) blesse(m, v, Math.round(16 * gm), ca * 640, sa * 300 - 260, p.slot, 'poing');
          else blesse(m, v, Math.round(11 * gm), ca * 420, sa * 300 - 200, p.slot, 'poing');
        }
      }
    }
    if (p.frappe === 11) {
      frappeObjets(m, p, e[0] + ca * 30, e[1] + sa * 30, 26, 1, ca, sa);
      if (m.ballon) frappeBallon(m, e[0] + ca * 30, e[1] + sa * 30, 34, ca * 950, sa * 700 - 250, p.slot);
      if (!touche) ev(m, 'rate', p.slot);
    }
  }
  function atterrissagePlonge(m, p) {
    ev(m, 'onde', p.x, p.y - 4);
    for (var i = 0; i < m.joueurs.length; i++) {
      var v = m.joueurs[i];
      if (v === p || !v.vivant || M.amis(m, p, v) && !m.ff) continue;
      var d = Math.abs(v.x - p.x);
      if (d < 70 && Math.abs(v.y - p.y) < 30) blesse(m, v, 10, (v.x > p.x ? 1 : -1) * 520, -380, p.slot, 'plongeon');
    }
    if (m.ballon) frappeBallon(m, p.x, p.y - 10, 70, 0, -700, p.slot);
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
  var NON_PARABLE = { boum: 1, pics: 1, foudre: 1, boulet: 1, portique: 1, pilon: 1, glacon: 1, trounoir: 1, chute: 1, kick: 1, projete: 1 };
  function blesse(m, v, dmg, kx, ky, par, cause) {
    if (!v.vivant || m.decompte > 0) return;
    var att = par >= 0 ? joueurSlot(m, par) : null;
    if (att && att !== v && M.amis(m, att, v) && !m.ff) return;
    // garde / parade (seulement de face)
    if (v.garde && !NON_PARABLE[cause] && (kx * v.face <= 0)) {
      if (v.gardeT <= 9) {
        ev(m, 'parade', v.slot, v.x + v.face * 16, v.y - 40);
        if (att && att !== v && Math.abs(att.x - v.x) < 140) { att.stun = Math.max(att.stun, 40); att.vx = -att.face * 300; att.frappe = 0; att.swing = 0; }
        v.endu = Math.min(100, v.endu + 25);
        return;
      }
      v.endu -= dmg * 0.9; dmg = Math.round(dmg * 0.25); kx *= 0.3; ky *= 0.3;
      ev(m, 'bloque', v.slot, v.x + v.face * 16, v.y - 40);
      if (v.endu <= 0) { v.endu = 0; v.garde = false; v.stun = 55; ev(m, 'cassegarde', v.slot, v.x, v.y); }
    }
    if (v.bou > 0) {
      var abs = Math.min(v.bou, dmg); v.bou -= abs; dmg -= abs; kx *= 0.45; ky *= 0.45;
      ev(m, 'bouclier', v.slot, v.bou > 0 ? 0 : 1);
      if (v.bou <= 0) v.bouT = 0;
    }
    if (v.gel > 0 && (cause === 'poing' || cause === 'katana' || cause === 'marteau' || cause === 'combo' || cause === 'scie')) { dmg = Math.round(dmg * 1.6); v.gel = 0; ev(m, 'brise', v.x, v.y - 30); }
    if (att && att.geant && cause !== 'poing' && cause !== 'combo') dmg = Math.round(dmg * 1.3);
    var kb = v.geant ? 0.5 : v.mini ? 1.3 : 1;
    v.hp -= dmg;
    v.vx += kx * kb; v.vy += ky * kb;
    if (ky < -100) v.sol = false;
    v.stun = Math.max(v.stun, 5 + Math.min(22, dmg / 3 | 0));
    v.plonge = false;
    if (v.grappin && dmg > 8) v.grappin = null;
    if (v.saisi >= 0 && dmg >= 12) lache(m, v);
    if (par >= 0 && par !== v.slot) { v.dernier = par; v.dernierT = m.tick; }
    if (dmg > 0) ev(m, 'coup', v.x, v.y - 32, v.slot, dmg, Math.atan2(ky, kx) * 100, par);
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
    var k = tueur >= 0 ? joueurSlot(m, tueur) : null;
    if (k && M.amis(m, k, v)) k = null;
    if (k) k.kills++;
    if (v.saisi >= 0) lache(m, v);
    if (v.saisiPar >= 0) { var h = joueurSlot(m, v.saisiPar); if (h) lache(m, h); }
    if (v.w && v.am !== 0 && m.mode !== 'gungame') lacheArme(m, v, v.vx * 0.3, -350);
    v.w = ''; v.grappin = null; v.garde = false;
    ev(m, 'mort', v.slot, v.x, v.y, v.vx, v.vy, cause === 'chute' ? 1 : cause === 'lave' ? 2 : cause === 'eau' ? 3 : cause === 'broyeur' ? 4 : 0, tueur);
    m.dernierKO = { k: m.tick, x: v.x, y: v.y - 30, s: v.slot };
    if (m.respawn) v.reapT = m.mode === 'foot' ? 100 : 150;
    // gun game : niveau suivant
    if (m.mode === 'gungame' && k && k.vivant !== undefined) {
      k.niv++;
      if (k.niv >= M.GG.length) { termine(m, k.slot, -1, 90); m.slow = 42; m.focus = [v.x, v.y - 30]; m.gel = 6; m.kt = m.tick; ev(m, 'niveau', k.slot, k.niv); return; }
      if (k.vivant) { k.w = M.GG[k.niv]; k.am = -1; k.cd = 10; k.swing = 0; k.charge = 0; k.spin = 0; }
      ev(m, 'niveau', k.slot, k.niv);
    }
    if (m.respawn) return;
    // dernier debout ?
    var reste;
    if (m.equipes) { var eqs = {}; m.joueurs.forEach(function (q) { if (q.vivant) eqs[q.eq] = 1; }); reste = Object.keys(eqs).length; }
    else { reste = 0; for (var i = 0; i < m.joueurs.length; i++) if (m.joueurs[i].vivant) reste++; }
    if (reste <= 1 && m.joueurs.length >= 2 && m.fin < 0) { m.slow = 42; m.focus = [v.x, v.y - 30]; m.gel = 6; }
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
      case 'minigun':
        balle(m, p, b, a + (rnd() - 0.5) * 0.12, 1800, 6, 100, 'balle'); recul(p, a, 26); ev(m, 'tir', 7, b[0], b[1], a * 100, p.slot); break;
      case 'petoire':
        for (i = 0; i < 7; i++) balle(m, p, b, a + (rnd() - 0.5) * 0.55, 1150 + rnd() * 500, 11, 190, 'plomb');
        recul(p, a, 520); ev(m, 'tir', 3, b[0], b[1], a * 100, p.slot); break;
      case 'sniper':
        rayon(m, p, b[0], b[1], a, { dmg: 80, kb: 760, type: 1, perce: true }); recul(p, a, 320); ev(m, 'tir', 4, b[0], b[1], a * 100, p.slot); break;
      case 'gel':
        rayon(m, p, b[0], b[1], a, { dmg: 12, kb: 120, type: 3, gel: 150 }); ev(m, 'tir', 8, b[0], b[1], a * 100, p.slot); break;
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
      case 'banane':
        m.proj.push({ id: m.nid++, k: 'banane', x: p.x - p.face * 20, y: p.y - 10, vx: -p.face * 160 + p.vx * 0.2, vy: -200, life: 0, own: p.slot });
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
        if (m.mode === 'gungame') { p.cd = 40; break; }
        p.w = ''; p.am = 0; p.boom = 1; ev(m, 'lance', p.slot); break;
      case 'grappin':
        m.proj.push({ id: m.nid++, k: 'crochet', x: b[0], y: b[1], vx: Math.cos(a) * 1500, vy: Math.sin(a) * 1500, life: 0, own: p.slot });
        p.grappin = null; ev(m, 'lance', p.slot); break;
      case 'lasso':
        m.proj.push({ id: m.nid++, k: 'lasso', x: b[0], y: b[1], vx: Math.cos(a) * 1050, vy: Math.sin(a) * 1050, life: 0, own: p.slot });
        ev(m, 'lance', p.slot); break;
      case 'trounoir':
        m.proj.push({ id: m.nid++, k: 'trounoir', x: b[0], y: b[1], vx: Math.cos(a) * 620 + p.vx * 0.3, vy: Math.sin(a) * 620, life: 0, own: p.slot, actif: 0 });
        ev(m, 'lance', p.slot); break;
      case 'teleporteur':
        teleporte(m, p); break;
    }
  }
  function teleporte(m, p) {
    var x0 = p.x, y0 = p.y, ca = Math.cos(p.aim), sa = Math.sin(p.aim);
    for (var d = 250; d >= 30; d -= 15) {
      var nx = p.x + ca * d, ny = p.y + sa * d;
      if (boiteLibre(m, nx, ny)) {
        p.x = nx; p.y = ny; p.vy = Math.min(p.vy, 0) * 0.3; p.sol = false; p.support = null; p.grappin = null;
        ev(m, 'tp', x0, y0 - 30, nx, ny - 30, p.slot);
        return;
      }
    }
    ev(m, 'clic', p.slot);
  }
  function balle(m, p, b, a, v, dmg, kb, k) {
    m.proj.push({ id: m.nid++, k: k, x: b[0], y: b[1], vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, own: p.slot, dmg: dmg, kb: kb, max: k === 'plomb' ? 22 : 90 });
  }
  function scie(m, p) {
    var e = epaule(p), ca = Math.cos(p.aim), sa = Math.sin(p.aim);
    ev(m, 'scie', p.slot);
    for (var i = 0; i < m.joueurs.length; i++) {
      var v = m.joueurs[i];
      if (v === p || !v.vivant) continue;
      for (var s = 0.35; s <= 1.01; s += 0.33) {
        if (distBoite(v, e[0] + ca * 58 * s, e[1] + sa * 58 * s) < 14) { blesse(m, v, 6, ca * 260, -120, p.slot, 'scie'); v.stun = Math.max(v.stun, 10); break; }
      }
    }
    var hx = e[0] + ca * 50, hy = e[1] + sa * 50;
    for (i = 0; i < m.bris.length; i++) { var b = m.bris[i]; if (b.pv > 0 && (b.mat === 'bois' || b.mat === 'glace') && hx > b.x - 8 && hx < b.x + b.w + 8 && hy > b.y - 8 && hy < b.y + b.h + 8 && m.tick % 15 === 0) abime(m, b, 1); }
    frappeObjets(m, p, hx, hy, 20, 0, ca, sa);
    if (m.ballon) frappeBallon(m, hx, hy, 30, ca * 600, -200, p.slot);
  }
  function pasSwing(m, p) {
    var e = epaule(p), ca = Math.cos(p.aim), sa = Math.sin(p.aim), i, v;
    if (p.w === 'katana' && p.swing >= 6 && p.swing <= 14) {
      for (i = 0; i < m.joueurs.length; i++) {
        v = m.joueurs[i];
        if (v === p || !v.vivant || p.touches.indexOf(v.slot) >= 0) continue;
        var dx = v.x - e[0], dy = v.y - 30 - e[1], d = Math.hypot(dx, dy);
        if (d < 86 && angleDiff(Math.atan2(dy, dx), p.aim) < 1.4) { p.touches.push(v.slot); blesse(m, v, 38, ca * 640, sa * 400 - 260, p.slot, 'katana'); }
      }
      for (i = 0; i < m.proj.length; i++) {
        var q = m.proj[i];
        if (q.own === p.slot || ['balle', 'plomb', 'roquette', 'grenade', 'collante', 'arme', 'boomerang', 'crochet', 'lasso'].indexOf(q.k) < 0 || q.colle) continue;
        if (Math.hypot(q.x - e[0], q.y - e[1]) < 80) {
          var sp = Math.max(700, Math.hypot(q.vx, q.vy));
          q.vx = ca * sp; q.vy = sa * sp; q.own = p.slot; q.life = 0;
          if (q.k === 'boomerang') q.retour = false;
          ev(m, 'renvoi', q.x, q.y);
        }
      }
      if (p.swing === 10) { frappeObjets(m, p, e[0] + ca * 50, e[1] + sa * 50, 36, 2, ca, sa); if (m.ballon) frappeBallon(m, e[0] + ca * 50, e[1] + sa * 50, 50, ca * 1100, sa * 700 - 300, p.slot); }
    }
    if (p.w === 'marteau' && p.swing === 14) {
      var hx = e[0] + ca * 54, hy = e[1] + sa * 54;
      for (i = 0; i < m.joueurs.length; i++) {
        v = m.joueurs[i];
        if (v === p || !v.vivant) continue;
        if (distBoite(v, hx, hy) < 50) blesse(m, v, 52, ca * 950 + p.face * 200, Math.min(-520, sa * 900), p.slot, 'marteau');
      }
      frappeObjets(m, p, hx, hy, 50, 3, ca, sa);
      if (m.ballon) frappeBallon(m, hx, hy, 60, ca * 1300, -800, p.slot);
      ev(m, 'onde', hx, hy);
    }
  }
  function angleDiff(a, b) { var d = Math.abs(a - b) % (Math.PI * 2); return d > Math.PI ? Math.PI * 2 - d : d; }

  /* rayon instantané (fusil à lunette, laser, rayon gelant) */
  function rayon(m, p, x, y, a, o) {
    var pts = [[x, y]], dx = Math.cos(a), dy = Math.sin(a), deja = [], rebonds = o.rebond ? 2 : 0, dist = 0;
    var cx = x, cy = y, stop = false;
    while (dist < 2200 && !stop) {
      var nx = cx + dx * 5, ny = cy + dy * 5; dist += 5;
      if (nx < -60 || nx > W + 60 || ny < -200 || ny > H + 60) { cx = nx; cy = ny; break; }
      var s = pointSolide(m, nx, ny, false);
      if (s) {
        if (s.pv !== undefined && s.mat) abime(m, s, o.type === 3 ? 0 : o.rebond ? 2 : 3);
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
        if (cx > v.x - PW - 2 && cx < v.x + PW + 2 && cy > v.y - PH - 2 && cy < v.y) {
          deja.push(v);
          blesse(m, v, o.dmg, dx * o.kb, dy * o.kb - 200, p.slot, o.type === 2 ? 'laser' : o.type === 3 ? 'gel' : 'sniper');
          if (o.gel && v.vivant && !(M.amis(m, p, v) && !m.ff)) { v.gel = o.gel; v.garde = false; v.grappin = null; ev(m, 'gele', v.slot, v.x, v.y); }
          if (!o.perce && !o.rebond) { stop = true; break; }
        }
      }
      for (i = 0; i < m.items.length; i++) { var it = m.items[i]; if (it.k === 'caisse' && Math.abs(it.x - cx) < 18 && Math.abs(it.y - 16 - cy) < 18) ouvre(m, it, null); }
      if (m.ballon && Math.hypot(m.ballon.x - cx, m.ballon.y - cy) < 20) { frappeBallon(m, cx, cy, 30, dx * 900, dy * 900 - 200, p.slot); }
    }
    pts.push([cx, cy]);
    var flat = []; pts.forEach(function (q) { flat.push(q[0], q[1]); });
    ev.apply(null, [m, 'rayon', o.type, p.slot].concat(flat));
  }
  function feuLaser(m, p) {
    if (!p.vivant || p.w !== 'laser') return;
    if (p.am > 0) p.am--;
    var b = bout(p, 30);
    rayon(m, p, b[0], b[1], p.aim, { dmg: 48, kb: 600, type: 2, rebond: true, perce: true });
    recul(p, p.aim, 220);
    ev(m, 'tir', 6, b[0], b[1], p.aim * 100, p.slot);
  }

  function lancer(m, p) {
    var a = p.aim, b = bout(p, 22);
    if (m.mode === 'gungame') return;
    m.proj.push({ id: m.nid++, k: 'arme', w: p.w, am: p.am, x: b[0], y: b[1], vx: Math.cos(a) * 1050 + p.vx * 0.3, vy: Math.sin(a) * 1050 - 120, life: 0, own: p.slot, rot: 0 });
    p.w = ''; p.am = 0; p.cd = 8; p.charge = 0; p.swing = 0; p.spin = 0; p.grappin = null;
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
      if ((q.k === 'mine' || q.k === 'grenade' || q.k === 'collante') && !q.mort) { q.meche = Math.min(q.meche || 99, 5); q.arme = 0; q.boum = true; }
      else if (q.k === 'serpent') q.pv = 0;
      else if (q.k === 'banane') q.mort = true;
    }
    if (m.ballon) { var db = Math.hypot(m.ballon.x - x, m.ballon.y - y); if (db < r * 1.3) frappeBallon(m, m.ballon.x, m.ballon.y, 5, (m.ballon.x - x) / (db || 1) * 1100, (m.ballon.y - y) / (db || 1) * 900 - 400, par); }
  }

  /* ---------- projectiles ---------- */
  function pasProj(m) {
    var i, q, j, v, s;
    for (i = 0; i < m.proj.length; i++) {
      q = m.proj[i];
      if (q.mort) continue;
      q.life++;
      switch (q.k) {
        case 'balle': case 'plomb':
          for (s = 0; s < 4 && !q.mort; s++) {
            q.x += q.vx * DT / 4; q.y += q.vy * DT / 4;
            var so = pointSolide(m, q.x, q.y, false);
            if (so) { q.mort = true; if (so.mat) abime(m, so, 1); ev(m, 'impact', q.x, q.y, q.k === 'plomb' ? 1 : 0); break; }
            for (j = 0; j < m.joueurs.length; j++) {
              v = m.joueurs[j];
              if (!v.vivant || (v.slot === q.own && q.life < 6)) continue;
              if (q.x > v.x - PW - 3 && q.x < v.x + PW + 3 && q.y > v.y - PH - 3 && q.y < v.y) {
                var n = Math.hypot(q.vx, q.vy) || 1;
                var tireur = joueurSlot(m, q.own);
                if (tireur && M.amis(m, tireur, v) && !m.ff) continue;
                blesse(m, v, q.dmg, q.vx / n * q.kb, q.vy / n * q.kb - 90, q.own, 'balle'); q.mort = true; break;
              }
            }
            if (!q.mort) for (j = 0; j < m.items.length; j++) { var it = m.items[j]; if (it.k === 'caisse' && Math.abs(it.x - q.x) < 18 && q.y > it.y - 34 && q.y < it.y + 2) { ouvre(m, it, null); q.mort = true; break; } }
            if (!q.mort) for (j = 0; j < m.proj.length; j++) { var se = m.proj[j]; if (se.k === 'serpent' && !se.mort && Math.abs(se.x - q.x) < 20 && Math.abs(se.y - 10 - q.y) < 14) { se.pv -= q.dmg; se.vx += q.vx * 0.2; q.mort = true; break; } }
            if (!q.mort && m.ballon && Math.hypot(m.ballon.x - q.x, m.ballon.y - q.y) < 20) { frappeBallon(m, q.x, q.y, 25, q.vx * 0.3, q.vy * 0.3 - 100, q.own); q.mort = true; }
          }
          if (q.life > q.max || q.x < -100 || q.x > W + 100 || q.y < -400 || q.y > H + 100) q.mort = true;
          break;
        case 'roquette':
          q.vx *= 1.035; q.vy *= 1.035;
          var sp = Math.hypot(q.vx, q.vy); if (sp > 1500) { q.vx *= 1500 / sp; q.vy *= 1500 / sp; }
          for (s = 0; s < 3 && !q.mort; s++) {
            q.x += q.vx * DT / 3; q.y += q.vy * DT / 3;
            if (pointSolide(m, q.x, q.y, false) || toucheJoueur(m, q, 6, 4) || toucheCaisse(m, q) || (m.ballon && Math.hypot(m.ballon.x - q.x, m.ballon.y - q.y) < 22)) { q.mort = true; boum(m, q.x, q.y, 125, 70, 1100, q.own); }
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
        case 'mine': case 'banane':
          if (!q.pose) {
            q.vy += G * m.grav * DT; rebondit(m, q, 0, 6);
            if (q.touche && Math.abs(q.vy) < 1 && q.touche.y >= q.y) { q.pose = q.touche; q.vx = 0; }
          } else {
            q.x += q.pose.dx; q.y += q.pose.dy;
            if (q.pose.tapis) q.x += q.pose.tapis * DT;
            if (q.pose.pv !== undefined && q.pose.pv <= 0) q.pose = null;
            else if (q.x < q.pose.x - 4 || q.x > q.pose.x + q.pose.w + 4) q.pose = null;
          }
          if (q.k === 'banane') {
            if (q.life > 600) { q.mort = true; ev(m, 'pouf', q.x, q.y); break; }
            for (j = 0; j < m.joueurs.length; j++) {
              v = m.joueurs[j];
              if (!v.vivant || !v.sol || (v.slot === q.own && q.life < 45) || v.glissade > 0) continue;
              if (Math.abs(v.x - q.x) < 16 && Math.abs(v.y - q.y) < 14) {
                var sens = Math.abs(v.vx) > 30 ? Math.sign(v.vx) : (rnd() < 0.5 ? -1 : 1);
                v.glissade = 55; v.stun = Math.max(v.stun, 45); v.garde = false;
                v.vx = sens * 640; v.vy = -380; v.sol = false;
                blesse(m, v, 6, 0, 0, q.own, 'banane');
                q.mort = true; ev(m, 'glisse', v.x, v.y, q.own, v.slot); break;
              }
            }
            if (q.y > H + 200) q.mort = true;
            break;
          }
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
              if (m.mode === 'gungame') break;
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
          if (m.ballon && Math.hypot(m.ballon.x - q.x, m.ballon.y - q.y) < 26) frappeBallon(m, q.x, q.y, 30, q.vx * 0.6, q.vy * 0.6 - 200, q.own);
          if (q.life > 300 || q.y > H + 150 || (!prop || !prop.vivant) && q.retour) {
            q.mort = true;
            if (prop) prop.boom = 0;
            if (q.y < H && m.mode !== 'gungame') m.items.push({ id: m.nid++, k: 'boomerang', am: -1, x: clamp(q.x, 20, W - 20), y: Math.max(q.y, 0), vx: 0, vy: 0, sol: false, life: 0 });
          }
          break;
        case 'crochet': case 'lasso':
          var lanceur = joueurSlot(m, q.own);
          if (!lanceur || !lanceur.vivant || q.life > (q.k === 'lasso' ? 24 : 40)) { q.mort = true; break; }
          for (s = 0; s < 3 && !q.mort; s++) {
            q.x += q.vx * DT / 3; q.y += q.vy * DT / 3;
            var vt = toucheJoueur(m, q, 6, 4);
            if (vt && vt !== lanceur) {
              q.mort = true;
              if (M.amis(m, lanceur, vt) && !m.ff) break;
              var dirL = lanceur.x > vt.x ? 1 : -1;
              if (q.k === 'lasso') { vt.vx = dirL * 980; vt.vy = -440; vt.stun = Math.max(vt.stun, 38); blesse(m, vt, 6, 0, 0, lanceur.slot, 'lasso'); }
              else { vt.vx = dirL * 760; vt.vy = -320; vt.stun = Math.max(vt.stun, 22); blesse(m, vt, 8, 0, 0, lanceur.slot, 'grappin'); }
              vt.sol = false;
              ev(m, 'tire', lanceur.slot, vt.slot, q.k === 'lasso' ? 1 : 0);
              break;
            }
            if (q.k === 'crochet' && pointSolide(m, q.x, q.y, true)) {
              q.mort = true; lanceur.grappin = { x: q.x, y: q.y }; lanceur.grappinT = 0; lanceur.sol = false;
              ev(m, 'accroche', q.x, q.y, lanceur.slot); break;
            }
            if (q.k === 'lasso' && pointSolide(m, q.x, q.y, false)) { q.mort = true; break; }
            if (m.ballon && Math.hypot(m.ballon.x - q.x, m.ballon.y - q.y) < 24) { q.mort = true; m.ballon.vx = (lanceur.x - m.ballon.x) * 2.2; m.ballon.vy = -500; m.ballon.dernier = lanceur.slot; break; }
          }
          break;
        case 'trounoir':
          if (!q.actif) {
            q.vy += G * 0.25 * DT; q.x += q.vx * DT; q.y += q.vy * DT; q.vx *= 0.985; q.vy *= 0.985;
            if (q.life > 38 || pointSolide(m, q.x, q.y, true)) { q.actif = 210; q.vx = q.vy = 0; ev(m, 'trounoir', q.x, q.y); }
          } else {
            q.actif--;
            var R = 330;
            for (j = 0; j < m.joueurs.length; j++) {
              v = m.joueurs[j];
              if (!v.vivant || v.saisiPar >= 0) continue;
              var tdx = q.x - v.x, tdy = q.y - (v.y - 30), td = Math.hypot(tdx, tdy) || 1;
              if (td < R) {
                var f = 2900 * (1 - td / R) + 300;
                v.vx += tdx / td * f * DT; v.vy += tdy / td * f * DT - G * m.grav * DT * 0.3; v.sol = false;
                if (td < 38 && m.tick % 4 === 0) blesse(m, v, 3, 0, 0, q.own, 'trounoir');
              }
            }
            m.items.forEach(function (it2) { var ddx = q.x - it2.x, ddy = q.y - it2.y, dq = Math.hypot(ddx, ddy) || 1; if (dq < R) { it2.vx += ddx / dq * 1500 * DT; it2.vy += ddy / dq * 1500 * DT - G * DT; it2.sol = false; } });
            m.proj.forEach(function (o) { if (o === q || o.colle || o.pose) return; var ddx = q.x - o.x, ddy = q.y - o.y, dq = Math.hypot(ddx, ddy) || 1; if (dq < R) { o.vx += ddx / dq * 2400 * DT; o.vy += ddy / dq * 2400 * DT; } });
            if (m.ballon) { var bdx = q.x - m.ballon.x, bdy = q.y - m.ballon.y, bd = Math.hypot(bdx, bdy) || 1; if (bd < R) { m.ballon.vx += bdx / bd * 1800 * DT; m.ballon.vy += bdy / bd * 1800 * DT - G * DT * 0.5; } }
            if (q.actif <= 0) { q.mort = true; boum(m, q.x, q.y, 150, 34, 900, q.own); }
          }
          if (q.y > H + 200) q.mort = true;
          break;
        case 'arme':
          q.vy += G * m.grav * DT; q.rot += q.vx > 0 ? 0.35 : -0.35;
          if (q.life > 4) {
            var vj = toucheJoueur(m, q, 12, 10, q.life < 14 ? q.own : -1);
            if (vj && Math.hypot(q.vx, q.vy) > 380 && !q.deja) { q.deja = 1; blesse(m, vj, 18, q.vx * 0.55, -300, q.own, 'lancer'); q.vx *= -0.35; q.vy = -250; }
          }
          toucheCaisse(m, q);
          if (m.ballon && Math.hypot(m.ballon.x - q.x, m.ballon.y - q.y) < 24 && !q.balle) { q.balle = 1; frappeBallon(m, q.x, q.y, 30, q.vx * 0.7, -300, q.own); }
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
          if (sous && q.vy >= 0) { q.y = sous.y; q.vy = 0; q.sol = true; q.x += sous.dx + (sous.tapis || 0) * DT; }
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

  /* ---------- ballon (football) ---------- */
  function frappeBallon(m, x, y, r, vx, vy, par) {
    var b = m.ballon; if (!b) return;
    if (Math.hypot(b.x - x, b.y - y) > r + 20) return;
    b.vx = vx; b.vy = vy; if (par >= 0) b.dernier = par;
    ev(m, 'ballon', b.x, b.y, Math.min(9, Math.hypot(vx, vy) / 150));
  }
  function pasBallon(m) {
    var b = m.ballon, R = 18, i;
    b.vy += G * m.grav * DT * 0.75;
    b.vx *= 0.996; b.vy *= 0.998;
    var sp = Math.hypot(b.vx, b.vy); if (sp > 1500) { b.vx *= 1500 / sp; b.vy *= 1500 / sp; }
    // pas de collision pendant le compte à rebours : on le laisse tomber au centre
    b.x += b.vx * DT;
    var s = pointSolide(m, b.x + (b.vx > 0 ? R : -R), b.y, false);
    if (s) { b.x -= b.vx * DT; b.vx = -b.vx * 0.75; }
    b.y += b.vy * DT;
    s = pointSolide(m, b.x, b.y + (b.vy > 0 ? R : -R), b.vy > 0);
    if (s && !(s.u && b.vy < 0)) {
      if (b.vy > 0) { b.y = s.y - R; b.vy = Math.abs(b.vy) < 120 ? 0 : -b.vy * 0.62; b.vx *= 0.97; }
      else { b.y = s.y + s.h + R; b.vy = -b.vy * 0.6; }
    }
    b.rot += b.vx * DT / R;
    // les joueurs poussent le ballon en courant dedans
    for (i = 0; i < m.joueurs.length; i++) {
      var p = m.joueurs[i];
      if (!p.vivant || m.decompte > 0) continue;
      var cx = clamp(b.x, p.x - PW, p.x + PW), cy = clamp(b.y, p.y - PH, p.y), dx = b.x - cx, dy = b.y - cy, d = Math.hypot(dx, dy);
      if (d < R + 2) {
        var n = d || 1, nx = d ? dx / n : (b.x > p.x ? 1 : -1), ny = d ? dy / n : -0.3;
        b.x = cx + nx * (R + 2); b.y = cy + ny * (R + 2);
        var rel = (p.vx - b.vx) * nx + (p.vy - b.vy) * ny;
        if (rel > -50 && (m.tick - (b.cd[p.slot] || -99)) > 6) {
          var force = 280 + Math.abs(p.vx) * 0.9;
          b.vx = nx * force + p.vx * 0.6; b.vy = ny * force * 0.6 - 220 + Math.min(0, p.vy) * 0.4;
          b.cd[p.slot] = m.tick; b.dernier = p.slot; ev(m, 'ballon', b.x, b.y, 2);
        }
      }
    }
    if (b.y > H + 80 || b.x < -60 || b.x > W + 60) { b.x = W / 2; b.y = 120; b.vx = 0; b.vy = 0; ev(m, 'pouf', W / 2, 120); }
    // but ?
    if (m.fin < 0 && m.A.buts) {
      for (i = 0; i < 2; i++) {
        var g = m.A.buts[i];
        if (b.x > g[0] && b.x < g[0] + g[2] && b.y > g[1] && b.y < g[1] + g[3]) {
          var eq = i === 0 ? 1 : 0;              // cage de gauche défendue par l'équipe 0
          var buteur = joueurSlot(m, b.dernier);
          var gs = buteur && buteur.eq === eq ? buteur.slot : (m.joueurs.filter(function (q) { return q.eq === eq; })[0] || {}).slot;
          termine(m, gs === undefined ? -1 : gs, eq, 110);
          m.kt = m.tick; m.dernierKO = { k: m.tick, x: b.x, y: b.y, s: -1 };
          m.slow = 40; m.focus = [b.x, b.y];
          ev(m, 'but', eq, b.dernier, b.x, b.y);
          break;
        }
      }
    }
  }

  /* ---------- roi de la colline ---------- */
  function nouvelleZone(m) {
    var cand = m.stat.filter(function (s) { return s.w >= 120 && s.y > 150 && s.y < 640 && (!m.zone || Math.abs(s.x + s.w / 2 - (m.zone.x + m.zone.w / 2)) > 120); });
    if (!cand.length) cand = m.stat.filter(function (s) { return s.w >= 100; });
    var s = cand[Math.floor(rnd() * cand.length)];
    var zw = Math.min(220, s.w);
    m.zone = { x: s.x + (s.w - zw) / 2, y: s.y - 110, w: zw, h: 110 };
    m.zoneT = 900;
    ev(m, 'zone', m.zone.x + zw / 2, s.y);
  }
  function pasZone(m) {
    if (m.decompte > 0 || m.fin >= 0) return;
    if (--m.zoneT <= 0) nouvelleZone(m);
    var z = m.zone, dedans = [];
    m.joueurs.forEach(function (p) { if (p.vivant && p.x > z.x && p.x < z.x + z.w && p.y > z.y && p.y <= z.y + z.h + 4) dedans.push(p); });
    if (dedans.length === 1) {
      var p = dedans[0]; p.pts++;
      if (p.pts % 60 === 0) ev(m, 'point', p.slot, p.pts / 60);
      if (p.pts >= 600) { termine(m, p.slot, -1, 90); m.slow = 30; m.focus = [p.x, p.y - 30]; }
    }
    m.zoneConteste = dedans.length > 1;
  }

  /* ---------- objets au sol et caisses ---------- */
  function caisse(m) {
    var tops = m.stat.filter(function (s) { return s.w > 60 && s.y > 120 && s.y < 680; });
    var s = tops[Math.floor(rnd() * tops.length)];
    var x = s ? s.x + 24 + rnd() * Math.max(1, s.w - 48) : 200 + rnd() * (W - 400);
    m.items.push({ id: m.nid++, k: 'caisse', x: clamp(x, 30, W - 30), y: -30, vx: 0, vy: 0, sol: false, life: 0 });
    ev(m, 'caisse', x);
  }
  function tire(m) {
    if (m.mode === 'unique') return rnd() < 0.75 ? m.armeUnique : ['jetpack', 'bouclier', 'soin', 'potion'][Math.floor(rnd() * 4)];
    var tot = 0, i; for (i = 0; i < BUTIN.length; i++) tot += BUTIN[i][1];
    var r = rnd() * tot; for (i = 0; i < BUTIN.length; i++) { r -= BUTIN[i][1]; if (r <= 0) return BUTIN[i][0]; }
    return 'pistolet';
  }
  function ouvre(m, it, p) {
    if (it.mort) return;
    it.mort = true;
    var k = tire(m);
    ev(m, 'ouvre', it.x, it.y, M.ITEMS.indexOf(k), k === 'serpent' ? 1 : 0);
    if (k === 'serpent') {
      m.proj.push({ id: m.nid++, k: 'serpent', x: it.x, y: it.y - 4, vx: 0, vy: -300, life: 0, own: p ? p.slot : -1, pv: 26, face: 1, cd: 30, sol: false });
      return;
    }
    if (p && !M.ARMES[k]) { bonus(m, p, k); return; }
    if (p && !p.w && !p.boom && p.saisi < 0) { prend(m, p, k, M.ARMES[k].am); return; }
    m.items.push({ id: m.nid++, k: k, am: M.ARMES[k] ? M.ARMES[k].am : 0, x: it.x, y: it.y - 4, vx: (rnd() - 0.5) * 120, vy: -380, sol: false, life: 0 });
  }
  function bonus(m, p, k) {
    if (k === 'jetpack') p.jet = 300;
    else if (k === 'bouclier') { p.bou = 60; p.bouT = 720; }
    else if (k === 'soin') p.hp = Math.min(100, p.hp + 50);
    else if (k === 'potion') {
      if (rnd() < 0.5) { p.geant = 660; p.mini = 0; p.hp = Math.min(130, p.hp + 30); ev(m, 'potion', p.slot, 1); }
      else { p.mini = 660; p.geant = 0; ev(m, 'potion', p.slot, 2); }
    }
    ev(m, 'prend', p.slot, M.ITEMS.indexOf(k));
  }
  function prend(m, p, k, am) { p.w = k; p.am = am; p.cd = 6; p.spin = 0; ev(m, 'prend', p.slot, M.ITEMS.indexOf(k)); }

  function pasItems(m) {
    var i, j, it;
    for (i = 0; i < m.items.length; i++) {
      it = m.items[i];
      if (it.mort) continue;
      it.life++;
      if (it.sol && it.support) { it.x += it.support.dx + (it.support.tapis || 0) * DT; it.y += it.support.dy; }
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
      for (j = 0; j < m.joueurs.length; j++) {
        var p = m.joueurs[j];
        if (!p.vivant || m.decompte > 0 || p.saisiPar >= 0) continue;
        if (Math.abs(p.x - it.x) > 26 || it.y < p.y - PH - 14 || it.y - 30 > p.y) continue;
        if (it.k === 'caisse') { ouvre(m, it, p); break; }
        if (!M.ARMES[it.k]) { it.mort = true; bonus(m, p, it.k); break; }
        if (!p.w && !p.boom && p.saisi < 0 && it.life > 12) { it.mort = true; prend(m, p, it.k, it.am); break; }
      }
    }
    for (i = m.items.length - 1; i >= 0; i--) if (m.items[i].mort) m.items.splice(i, 1);
  }

  /* ---------- dangers d'arène ---------- */
  function dangers(m) {
    var A = m.A, i, j, p;
    var bl = A.boulet ? AL.posBoulet(A.boulet, m.tick) : null, bl0 = bl ? AL.posBoulet(A.boulet, m.tick - 1) : null;
    var pq = A.portique ? AL.posPortique(A.portique, m.tick) : null;
    if (pq && pq.alerte && !AL.posPortique(A.portique, m.tick - 1)) ev(m, 'klaxon');
    var pilons = (A.pilons || []).map(function (pl) { return AL.posPilon(pl, m.tick); });
    pilons.forEach(function (pl, k) { if (pl.frappe && AL.posPilon(A.pilons[k], m.tick - 1).y < pl.y - 1 && pl.y >= A.pilons[k][3] - 1) ev(m, 'pilon', pl.x + pl.w / 2, pl.y); });
    for (i = 0; i < m.joueurs.length; i++) {
      p = m.joueurs[i];
      if (!p.vivant) continue;
      if (p.saisiPar >= 0) continue;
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
      if (pq && !pq.alerte && p.invu === 0 && p.vivant && chevauche(p.x - PW, p.y - PH, PW * 2, PH, pq)) {
        p.invu = 30; blesse(m, p, 22, -950, -320, -1, 'portique'); ev(m, 'cloche', p.x, pq.y);
      }
      for (j = 0; j < pilons.length && p.vivant; j++) {
        var pl = pilons[j];
        if (pl.frappe && p.invu === 0 && chevauche(p.x - PW, p.y - PH, PW * 2, PH, { x: pl.x, y: pl.y - 34, w: pl.w, h: 34 })) {
          p.invu = 30; blesse(m, p, 40, (p.x < pl.x + pl.w / 2 ? -1 : 1) * 380, 350, -1, 'pilon'); p.stun = Math.max(p.stun, 30);
        }
      }
      // projeté contre quelqu'un
      if (p.projete > 0 && Math.hypot(p.vx, p.vy) > 450) {
        for (j = 0; j < m.joueurs.length; j++) {
          var w = m.joueurs[j];
          if (w === p || !w.vivant || w.slot === p.projPar || w.saisiPar >= 0) continue;
          if (Math.abs(w.x - p.x) < PW * 2 + 2 && Math.abs(w.y - p.y) < PH) {
            blesse(m, w, 16, p.vx * 0.6, -320, p.projPar, 'projete'); blesse(m, p, 8, -p.vx * 0.2, -200, p.projPar, 'projete');
            p.projete = 0; ev(m, 'bonk', (p.x + w.x) / 2, p.y - 30); break;
          }
        }
      }
    }
  }
  function poussees(m) {
    for (var i = 0; i < m.joueurs.length; i++) for (var j = i + 1; j < m.joueurs.length; j++) {
      var a = m.joueurs[i], b = m.joueurs[j];
      if (!a.vivant || !b.vivant || a.saisiPar >= 0 || b.saisiPar >= 0) continue;
      var dx = b.x - a.x;
      if (Math.abs(dx) < PW * 1.6 && Math.abs(a.y - b.y) < PH * 0.8) { var f = (dx >= 0 ? 1 : -1) * 18; a.vx -= f; b.vx += f; }
    }
  }

  /* ---------- instantané réseau ---------- */
  M.snap = function (m) {
    var s = { t: 's', k: m.tick, ts: M.ts(m), p: [], q: [], it: [] };
    m.joueurs.forEach(function (p) {
      var fl = (p.sol ? 1 : 0) | (p.vivant ? 2 : 0) | (p.face > 0 ? 4 : 0) | (p.glisse ? 8 : 0) | (p.pousse ? 16 : 0) | (p.stun > 0 ? 32 : 0) | (p.sauts > 0 ? 64 : 0) | (p.charge > 0 ? 128 : 0) |
        (p.invu > 0 ? 256 : 0) | (p.bras ? 512 : 0) | (p.garde ? 1024 : 0) | (p.plonge ? 2048 : 0) | (p.scie ? 4096 : 0) | (p.dashAir ? 8192 : 0);
      s.p.push([p.slot, Math.round(p.x * 10) / 10, Math.round(p.y * 10) / 10, Math.round(p.vx), Math.round(p.vy), fl, Math.max(0, Math.round(p.hp)), p.w ? M.LA.indexOf(p.w) + 1 : 0, p.am, Math.round(p.aim * 100), p.frappe, p.swing, p.jet, p.bou, p.ack, p.mur, p.chute, p.coyote,
        p.stun, Math.round(p.endu), p.emoteT > 0 ? p.emote : -1, p.grappin ? Math.round(p.grappin.x) : -1, p.grappin ? Math.round(p.grappin.y) : -1, p.niv, p.pts, p.spin, p.dashCd, p.gel, p.glissade, p.saisiPar, p.geant > 0 ? 1 : p.mini > 0 ? 2 : 0, p.dashT, p.reapT]);
    });
    m.proj.forEach(function (q) {
      var aux = q.k === 'arme' ? M.LA.indexOf(q.w) + 1 : q.k === 'mine' ? (q.arme > 0 ? 0 : q.boum ? 2 : 1) : q.k === 'serpent' ? q.face : q.k === 'glacon' ? (q.ret > 0 ? 1 : 0) : q.k === 'trounoir' ? (q.actif > 0 ? 1 : 0) : 0;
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
    if (m.zone) s.z = [Math.round(m.zone.x), Math.round(m.zone.y), Math.round(m.zone.w), Math.round(m.zone.h), m.zoneConteste ? 1 : 0];
    if (m.ballon) s.bl = [Math.round(m.ballon.x), Math.round(m.ballon.y), Math.round(m.ballon.rot * 100)];
    if (m.foudre) s.fo = [Math.round(m.foudre.x), m.foudre.t];
    if (m.gravEvt) s.ge = 1;
    return s;
  };
})(typeof window !== 'undefined' ? window : this);
