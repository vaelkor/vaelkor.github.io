/* Gravité — jeu : scénarios, contrôles, interface, défis */
'use strict';
(function () {
  const GV = window.GV, S = GV.S, R = GV.R, Son = GV.Son, cam = GV.cam, G = GV.G;
  const $ = id => document.getElementById(id);
  const Q = new URLSearchParams(location.search);
  GV.mobile = (window.matchMedia && matchMedia('(pointer: coarse)').matches) || window.innerWidth < 700;
  if (GV.mobile) GV.fxCap = 1200;

  const DT = 1 / 240;
  const etat = {
    type: 'planete', taille: 1, auto: true, vitesse: 1, trainees: true,
    sel: null, survol: null, suivi: null, visee: null, scen: 'solaire', defiActif: null
  };
  const pile = [];          // ids lancés par le joueur (annuler)
  let joue = false;         // écran de départ passé ?

  // ---------- stockage ----------
  function lire(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }
  function ecrire(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  const defisFaits = new Set(lire('gravite.defis', []));
  let record = lire('gravite.record', 0);

  // ---------- toasts ----------
  const recents = {};
  function toast(txt, cls, duree) {
    const now = performance.now();
    if (recents[txt] && now - recents[txt] < 2500) return;
    recents[txt] = now;
    const el = document.createElement('div');
    el.className = 'toast' + (cls ? ' ' + cls : ''); el.textContent = txt;
    const box = $('toasts'); box.appendChild(el);
    while (box.children.length > 3) box.removeChild(box.firstChild);
    setTimeout(() => { el.classList.add('sort'); setTimeout(() => el.remove(), 450); }, duree || 2600);
  }
  GV.toast = toast;

  // ---------- helpers de création ----------
  function tangente(rx, ry) { const d = Math.hypot(rx, ry) || 1; return [ry / d, -rx / d]; } // sens anti-horaire à l'écran
  function orbite(type, p, d, ang, m, o) {
    const x = p.x + Math.cos(ang) * d, y = p.y + Math.sin(ang) * d;
    const v = Math.sqrt(G * (p.m + m) / d) * (o && o.retro ? -1 : 1);
    const [tx, ty] = tangente(x - p.x, y - p.y);
    return GV.ajouter(type, x, y, p.vx + tx * v, p.vy + ty * v, m, o);
  }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function gauss() { return (Math.random() + Math.random() + Math.random() - 1.5) / 1.5; }
  function cadrer(rayon, x, y) {
    const { W, H } = R.taille();
    const util = Math.min(W, H - (GV.mobile ? 150 : 120));
    cam.x = x || 0; cam.y = y || 0;
    cam.z = Math.max(0.05, Math.min(4, util * 0.5 / rayon));
  }

  // ---------- scénarios ----------
  const SCEN = {
    solaire: { nom: 'Système solaire', desc: 'Un soleil, 8 planètes et leurs lunes. Le classique.', vig: 'solaire' },
    galaxies: { nom: 'Collision de galaxies', desc: 'Deux galaxies spirales foncent l’une sur l’autre. Le grand spectacle.', vig: 'galaxies', vedette: true },
    binaires: { nom: 'Étoiles binaires', desc: 'Deux soleils qui dansent ensemble, des planètes autour.', vig: 'binaires' },
    ceinture: { nom: 'Ceinture d’astéroïdes', desc: 'Des centaines de cailloux entre les planètes. Lance une géante dedans.', vig: 'ceinture' },
    affame: { nom: 'Trou noir affamé', desc: 'Un monstre au centre, des étoiles qui passent trop près…', vig: 'affame' },
    chaos: { nom: 'Chaos', desc: 'Des étoiles partout, des planètes partout. Qui survivra ?', vig: 'chaos' },
    vide: { nom: 'Espace vide', desc: 'Rien du tout. À toi de tout créer.', vig: 'vide' }
  };

  const F = {};
  F.solaire = function () {
    const sol = GV.ajouter('etoile', 0, 0, 0, 0, 8000, { nom: 'Sólveig' });
    const P = [
      ['planete', 50, 2, 'lave'], ['planete', 75, 4, 'desert'], ['planete', 105, 6, 'alien'], ['planete', 150, 12, 'terre'],
      ['geante', 260, 45, 'jupiter'], ['geante', 450, 42, 'saturne'], ['geante', 780, 44, 'urane'], ['geante', 1350, 40, 'neptune']
    ];
    const lunes = { 260: [11], 450: [14.5, -21], 780: [14, 22], 1350: [17, 25] };
    for (const [type, d, m, look] of P) {
      const p = orbite(type, sol, d, rnd(0, 6.28), m, { look, anneaux: look === 'saturne' });
      for (const dl of (lunes[d] || [])) orbite('asteroide', p, Math.abs(dl), rnd(0, 6.28), d === 160 ? 0.4 : rnd(0.4, 0.9), { look: pick(['asteroide', 'roche']), nom: 'Lune ' + GV.nomBase(), retro: dl < 0 });
    }
    if (F.sansComete) { cadrer(480); return; }
    // une comète excentrique
    const a = rnd(0, 6.28), d = 620, x = Math.cos(a) * d, y = Math.sin(a) * d;
    const v = Math.sqrt(G * 8000 / d) * 0.32, [tx, ty] = tangente(x, y);
    GV.ajouter('comete', x, y, tx * v, ty * v, 1);
    cadrer(480);
  };
  function pick(a) { return a[(Math.random() * a.length) | 0]; }

  F.binaires = function () {
    const m1 = 5200, m2 = 2400, d = 150, M = m1 + m2;
    const vrel = Math.sqrt(G * M / d);
    const a = GV.ajouter('etoile', -d * m2 / M, 0, 0, vrel * m2 / M, m1);
    const b = GV.ajouter('etoile', d * m1 / M, 0, 0, -vrel * m1 / M, m2);
    const cdm = { x: 0, y: 0, vx: 0, vy: 0, m: M };
    orbite('planete', cdm, 470, rnd(0, 6.28), 14, { look: 'terre' });
    const g = orbite('geante', cdm, 640, rnd(0, 6.28), 48, { look: 'violette', anneaux: true });
    orbite('asteroide', g, 15, 0, 0.6, { nom: 'Lune ' + GV.nomBase() });
    orbite('planete', cdm, 860, rnd(0, 6.28), 9, { look: 'glace' });
    for (let i = 0; i < 2; i++) {
      const ang = rnd(0, 6.28), r = 900, x = Math.cos(ang) * r, y = Math.sin(ang) * r, [tx, ty] = tangente(x, y), v = Math.sqrt(G * M / r) * 0.4;
      GV.ajouter('comete', x, y, tx * v, ty * v, 1);
    }
    void a; void b;
    cadrer(700);
  };

  F.galaxies = function () {
    const nParGal = GV.mobile ? 1100 : 3000;
    const M = 20000, D = 820, rp = 300, ecc = 0.6, GMt = G * 2 * M;
    // orbite relative exacte : péricentre rp, excentricité ecc, séparation initiale D
    const h = Math.sqrt(GMt * rp * (1 + ecc)), aa = rp / (1 - ecc);
    const v = Math.sqrt(GMt * (2 / D - 1 / aa)), vt = h / D, vr = -Math.sqrt(Math.max(0, v * v - vt * vt));
    const ang = -0.45, ex = Math.cos(ang), ey = Math.sin(ang);       // direction A -> B
    const rel = [ex * D, ey * D];
    const vx = ex * vr - ey * vt, vy = ey * vr + ex * vt;          // vitesse de B par rapport à A
    const A = GV.ajouter('trounoir', -rel[0] / 2, -rel[1] / 2, -vx / 2, -vy / 2, M, { nom: 'Noyau de ' + GV.nomBase() });
    const B = GV.ajouter('trounoir', rel[0] / 2, rel[1] / 2, vx / 2, vy / 2, M, { nom: 'Noyau de ' + GV.nomBase() });
    A.sansTrainee = B.sansTrainee = true; A.noyau = B.noyau = true;
    const Lorb = rel[0] * vy - rel[1] * vx; const sens = Lorb > 0 ? 1 : -1;
    const disque = (c, n, palette, rotBras) => {
      const e2 = c.eps * c.eps + 1;
      for (let i = 0; i < n; i++) {
        let r = 24 + 200 * Math.pow(Math.random(), 1.25), th;
        const u = Math.random();
        if (u < 0.72) {
          const bras = (Math.random() < 0.5 ? 0 : Math.PI);
          th = bras + rotBras + sens * Math.log(r / 26) * 2.1 + gauss() * 0.32;
        } else th = Math.random() * 6.283;
        const x = c.x + Math.cos(th) * r, y = c.y + Math.sin(th) * r;
        const v = Math.sqrt(G * c.m * r * r / Math.pow(r * r + e2, 1.5));
        const dx = x - c.x, dy = y - c.y;
        const pvx = c.vx + sens * (-dy / r) * v, pvy = c.vy + sens * (dx / r) * v;
        let col;
        if (r < 60) col = Math.random() < 0.6 ? 0 : 7;
        else if (u < 0.72 && Math.random() < 0.1) col = palette[2];
        else col = Math.random() < 0.55 ? palette[0] : palette[1];
        GV.ajouterParticule(x, y, pvx, pvy, col);
      }
    };
    disque(A, nParGal, [1, 2, 3], 0.4);
    disque(B, Math.round(nParGal * 0.85), [4, 3, 1], 2.1);
    GV.accel();
    cadrer(600);
  };

  F.ceinture = function () {
    const sol = GV.ajouter('etoile', 0, 0, 0, 0, 7000, { nom: 'Hrimsól' });
    orbite('planete', sol, 60, rnd(0, 6.28), 5, { look: 'lave' });
    orbite('planete', sol, 95, rnd(0, 6.28), 12, { look: 'desert' });
    const t = orbite('planete', sol, 140, rnd(0, 6.28), 22, { look: 'terre' });
    void t;
    const n = GV.mobile ? 180 : 340;
    for (let i = 0; i < n; i++) {
      const d = rnd(200, 285), a = rnd(0, 6.283);
      const x = Math.cos(a) * d, y = Math.sin(a) * d, [tx, ty] = tangente(x, y);
      const v = Math.sqrt(G * 7000 / d) * rnd(0.97, 1.03);
      GV.ajouter('asteroide', x, y, tx * v + gauss() * 3, ty * v + gauss() * 3, rnd(0.12, 0.5), { look: Math.random() < 0.3 ? 'roche' : 'asteroide' });
    }
    const j = orbite('geante', sol, 450, rnd(0, 6.28), 55, { look: 'jupiter' });
    orbite('asteroide', j, 16, 0, 0.6, { nom: 'Lune ' + GV.nomBase() });
    orbite('asteroide', j, 24, 2, 0.5, { nom: 'Lune ' + GV.nomBase() });
    orbite('planete', sol, 640, rnd(0, 6.28), 8, { look: 'glace' });
    cadrer(520);
  };

  F.affame = function () {
    const bh = GV.ajouter('trounoir', 0, 0, 0, 0, 40000, { nom: 'Gouffre d’Ymir' });
    const n = GV.mobile ? 500 : 1400;
    const e2 = bh.eps * bh.eps + 1;
    for (let i = 0; i < n; i++) {
      const r = 46 + 120 * Math.pow(Math.random(), 0.8), th = Math.random() * 6.283;
      const v = Math.sqrt(G * bh.m * r * r / Math.pow(r * r + e2, 1.5));
      const x = Math.cos(th) * r, y = Math.sin(th) * r;
      GV.ajouterParticule(x, y, (y / r) * v, (-x / r) * v, r < 80 ? (Math.random() < 0.5 ? 7 : 5) : (Math.random() < 0.6 ? 5 : (Math.random() < 0.5 ? 6 : 3)));
    }
    const etoiles = [[620, 0.55, 4000], [780, 0.42, 2400], [520, 0.7, 1800]];
    for (const [d, f, m] of etoiles) {
      const a = rnd(0, 6.28), x = Math.cos(a) * d, y = Math.sin(a) * d, [tx, ty] = tangente(x, y), v = Math.sqrt(G * bh.m / d) * f;
      const s = GV.ajouter('etoile', x, y, tx * v, ty * v, m);
      orbite('planete', s, 48 + m / 200, rnd(0, 6.28), rnd(4, 14));
    }
    for (let i = 0; i < 9; i++) {
      const d = rnd(250, 900), a = rnd(0, 6.28), x = Math.cos(a) * d, y = Math.sin(a) * d, [tx, ty] = tangente(x, y), v = Math.sqrt(G * bh.m / d) * rnd(0.5, 0.95);
      GV.ajouter(Math.random() < 0.3 ? 'geante' : 'planete', x, y, tx * v, ty * v, Math.random() < 0.3 ? rnd(45, 90) : rnd(4, 20));
    }
    // un flot d'astéroïdes qui tombe
    const a0 = rnd(0, 6.28);
    for (let i = 0; i < 30; i++) {
      const d = 950 + i * 9, x = Math.cos(a0) * d + gauss() * 15, y = Math.sin(a0) * d + gauss() * 15, [tx, ty] = tangente(x, y);
      GV.ajouter('asteroide', x, y, tx * 70, ty * 70, rnd(0.2, 0.8));
    }
    cadrer(720);
  };

  F.chaos = function () {
    for (let i = 0; i < 5; i++) GV.ajouter('etoile', rnd(-700, 700), rnd(-450, 450), rnd(-50, 50), rnd(-50, 50), rnd(1500, 6000));
    GV.ajouter('trounoir', rnd(-300, 300), rnd(-200, 200), 0, 0, 12000);
    GV.ajouter('repulseur', rnd(-600, 600), rnd(-400, 400), 0, 0, 6000);
    for (let i = 0; i < 30; i++) {
      const tp = Math.random() < 0.25 ? 'geante' : 'planete';
      GV.ajouter(tp, rnd(-900, 900), rnd(-600, 600), rnd(-120, 120), rnd(-120, 120), tp === 'geante' ? rnd(45, 150) : rnd(3, 25));
    }
    for (let i = 0; i < 6; i++) GV.ajouter('comete', rnd(-900, 900), rnd(-600, 600), rnd(-150, 150), rnd(-150, 150), 1);
    for (let i = 0; i < 60; i++) GV.ajouter('asteroide', rnd(-900, 900), rnd(-600, 600), rnd(-100, 100), rnd(-100, 100), rnd(0.2, 1));
    cadrer(800);
  };

  F.vide = function () { cadrer(500); };
  // préparations des défis
  F.etoile = function () { GV.ajouter('etoile', 0, 0, 0, 0, 5000); cadrer(450); };
  F.lune = function () {
    const s = GV.ajouter('etoile', 0, 0, 0, 0, 6000);
    const g = orbite('geante', s, 320, -1.2, 150, { look: 'violette', anneaux: false, nom: 'Bryndal' });
    cadrer(90, g.x, g.y);
    etat.suivi = g; etat.sel = g;
  };
  F.cible = function () {
    const bh = GV.ajouter('trounoir', 420, 0, 0, 0, 20000, { nom: 'Gouffre de Hel' });
    orbite('etoile', bh, 520, 2.5, 1500, {});
    orbite('etoile', bh, 520, -2.5, 1500, {});
    cadrer(520, 0, 0);
  };
  F.geantes = function () {
    GV.ajouter('geante', -160, 0, 0, 0, 300, { look: 'jupiter' });
    GV.ajouter('geante', 160, 0, 0, 0, 300, { look: 'neptune' });
    cadrer(380);
  };

  F.vitrine = function () { // pour vérifier le rendu de près
    const s = GV.ajouter('etoile', 0, 0, 0, 0, 4000);
    const looks = ['terre', 'desert', 'glace', 'lave', 'alien', 'roche'];
    looks.forEach((lk, i) => orbite('planete', s, 70 + i * 16, -2.4 + i * 0.35, 25, { look: lk }));
    ['jupiter', 'saturne', 'neptune', 'urane', 'violette'].forEach((lk, i) => orbite('geante', s, 190 + i * 30, -1.2 + i * 0.4, 150, { look: lk, anneaux: i % 2 === 1 }));
    GV.ajouter('trounoir', -230, 60, 0, 0, 20000);
    GV.ajouter('repulseur', -160, -140, 0, 0, 8000);
    orbite('comete', s, 110, 2.2, 1, {});
    for (let i = 0; i < 6; i++) orbite('asteroide', s, 150 + i * 4, 1.5 + i * 0.1, 1, {});
    cadrer(240, -20, 0);
  };
  function charger(nom, silencieux) {
    GV.vider(); pile.length = 0;
    etat.sel = null; etat.suivi = null; etat.visee = null; geste = null;
    (F[nom] || F.solaire)();
    GV.accel();
    etat.scen = nom;
    majFiche();
    if (!silencieux && SCEN[nom]) toast(SCEN[nom].nom);
  }
  GV.charger = charger;

  // ---------- défis ----------
  const DEFIS = [
    { id: 'trois', titre: 'Système stable', desc: 'Mets 3 planètes en orbite stable autour d’une étoile pendant 30 s.', prep: 'etoile', type: 'planete', taille: 1, auto: true, astuce: 'Orbite auto activée : tape autour de l’étoile, pas trop près les unes des autres.' },
    { id: 'lune', titre: 'Petite lune', desc: 'Fais tourner un astre autour d’une planète ou d’une géante pendant 20 s.', prep: 'lune', type: 'asteroide', taille: 1, auto: true, astuce: 'Tape juste à côté de la géante (pas sur elle).' },
    { id: 'comete', titre: 'Dans le mille', desc: 'Fais entrer une comète dans un trou noir en un seul lancer, depuis loin.', prep: 'cible', type: 'comete', taille: 1, auto: false, astuce: 'Lance de loin (plus de 250 du trou noir). Suis la ligne pointillée.' },
    { id: 'binaire', titre: 'Danse à deux', desc: 'Lance une étoile qui tourne en couple avec une autre pendant 20 s.', prep: 'etoile', type: 'etoile', taille: 0, auto: true, astuce: 'Une petite étoile, en orbite auto, assez loin de la grande.' },
    { id: 'allumage', titre: 'Allumage', desc: 'Fusionne des géantes gazeuses jusqu’à créer une nouvelle étoile.', prep: 'geantes', type: 'geante', taille: 2, auto: false, astuce: 'Il faut 900 de masse. Ces deux-là vont se percuter : ajoute une grosse géante.' },
    { id: 'supernova', titre: 'Boum cosmique', desc: 'Fais tellement manger une étoile qu’elle explose en supernova.', prep: 'etoile', type: 'etoile', taille: 2, auto: false, astuce: 'Lance une grosse étoile droit sur l’autre. Monte le son.' },
    { id: 'gouffre', titre: 'Glouton', desc: 'Fais avaler 15 de tes astres au même trou noir.', prep: 'affame', type: 'asteroide', taille: 2, auto: false, astuce: 'Mitraille le trou noir. Il a faim.' }
  ];
  function reussir(id) {
    if (defisFaits.has(id)) return;
    defisFaits.add(id); ecrire('gravite.defis', [...defisFaits]);
    const d = DEFIS.find(x => x.id === id);
    toast('Défi réussi : ' + d.titre + ' !', 'defi', 4000);
    Son.succes();
    if (etat.defiActif === id) etat.defiActif = null;
    majCompteurDefis();
    if (defisFaits.size === DEFIS.length) setTimeout(() => toast('Tous les défis réussis. Maître de l’univers !', 'gros', 5000), 1500);
  }
  function majCompteurDefis() { $('n-defis').textContent = defisFaits.size + '/' + DEFIS.length; }
  let progresDefi = '';
  function verifierDefis() {
    const C = S.corps;
    let trois = 0, maxLune = 0, maxBin = 0;
    for (const b of C) {
      if (!b.prim) continue;
      if (b.user && (b.type === 'planete' || b.type === 'geante') && b.prim.type === 'etoile') {
        if (b.boundT >= 30) trois++;
      }
      if (b.user && b.type !== 'etoile' && b.type !== 'trounoir' && (b.prim.type === 'planete' || b.prim.type === 'geante')) {
        maxLune = Math.max(maxLune, b.boundT);
        if (b.boundT >= 20) reussir('lune');
      }
      if (b.type === 'etoile' && b.prim.type === 'etoile' && b.prim.prim === b && (b.user || b.prim.user)) {
        const tt = Math.min(b.boundT, b.prim.boundT);
        maxBin = Math.max(maxBin, tt);
        if (tt >= 20) reussir('binaire');
      }
    }
    if (trois >= 3) reussir('trois');
    // progression affichée
    const a = etat.defiActif;
    if (a === 'trois') {
      const enCours = C.filter(b => b.user && (b.type === 'planete' || b.type === 'geante') && b.prim && b.prim.type === 'etoile');
      const best = enCours.map(b => b.boundT).sort((x, y) => y - x).slice(0, 3);
      progresDefi = enCours.length + ' planète' + (enCours.length > 1 ? 's' : '') + ' en orbite' + (best.length ? ' · ' + best.map(x => Math.floor(Math.min(30, x)) + ' s').join(', ') : '');
    } else if (a === 'lune') progresDefi = maxLune > 0 ? 'en orbite depuis ' + Math.floor(maxLune) + ' s / 20' : 'pas encore de lune';
    else if (a === 'binaire') progresDefi = maxBin > 0 ? 'couple formé depuis ' + Math.floor(maxBin) + ' s / 20' : 'pas encore de couple';
    else if (a === 'gouffre') { let m = 0; for (const b of C) if (b.type === 'trounoir') m = Math.max(m, b.mangeUser); progresDefi = m + ' / 15 avalés'; }
    else progresDefi = '';
    // record d'orbites stables
    const compte = new Map(); let stables = 0;
    for (const b of C) {
      if (b.prim && (b.prim.type === 'etoile' || b.prim.type === 'trounoir') && b.type !== 'etoile' && b.type !== 'trounoir' && b.boundT >= 10) {
        stables++;
        if (b.type === 'planete' || b.type === 'geante') compte.set(b.prim, (compte.get(b.prim) || 0) + 1);
      }
    }
    etat.stables = stables;
    let maxSys = 0; for (const v of compte.values()) maxSys = Math.max(maxSys, v);
    if (maxSys > record && joue) {
      const ancien = record; record = maxSys; ecrire('gravite.record', record);
      if (ancien > 0 && record >= 3) toast('Nouveau record : ' + record + ' planètes en orbite stable !', 'gros');
    }
  }

  // ---------- événements de la simulation ----------
  GV.ecouteurs.impact = (s, fort) => {
    Son.impact(fort);
    if (fort > 0.5) cam.secousse = Math.min(1.2, cam.secousse + fort * 0.4);
  };
  GV.ecouteurs.avale = (bh, l) => {
    Son.avale();
    if (l.type === 'comete' && l.user && l.dLance >= 250) reussir('comete');
    if (bh.mangeUser >= 15) reussir('gouffre');
    if (l.type === 'etoile') toast(bh.nom + ' a dévoré ' + l.nom + ' !');
  };
  GV.ecouteurs.naissance = s => { Son.naissance(); toast('Une étoile est née : ' + s.nom + ' !', 'gros'); reussir('allumage'); cam.secousse = 0.5; };
  GV.ecouteurs.supernova = s => {
    Son.supernova(); cam.secousse = 2.2;
    toast('SUPERNOVA ! L’étoile s’effondre en trou noir.', 'gros', 3800); reussir('supernova'); void s;
  };
  GV.ecouteurs.evolution = (s, old) => {
    if (s.type === 'planete' && old === 'asteroide') toast(s.nom + ' devient une planète');
    if (s.type === 'geante') toast(s.nom + ' devient une géante gazeuse');
  };
  GV.ecouteurs.fusionTN = (s, l) => { Son.supernova(); cam.secousse = 1.6; toast('Les trous noirs ' + s.nom.replace(/^.*? /, '') + ' et ' + l.nom.replace(/^.*? /, '') + ' fusionnent !', 'gros', 3800); };
  GV.ecouteurs.plein = () => toast('Trop d’astres ! Efface un peu (700 max).');
  let compteOrb = 0;
  GV.ecouteurs.orbites = () => { if (++compteOrb % 2 === 0) verifierDefis(); };

  // ---------- canvas et entrées ----------
  const cv = $('ciel');
  R.init(cv);
  window.addEventListener('resize', () => { GV.mobile = (window.matchMedia && matchMedia('(pointer: coarse)').matches) || window.innerWidth < 700; R.resize(); });

  const ptrs = new Map();
  let geste = null;

  function corpsSous(sx, sy) {
    const [x, y] = R.versMonde(sx, sy);
    let best = null, bd = Infinity;
    const tol = (GV.mobile ? 22 : 14) / cam.z;
    for (const b of S.corps) {
      const d = Math.hypot(b.x - x, b.y - y), lim = Math.max(GV.rCol(b), tol);
      if (d < lim && d < bd) { bd = d; best = b; }
    }
    return best;
  }

  function debutLancer(e) {
    const [x, y] = R.versMonde(e.clientX, e.clientY);
    geste = {
      mode: 'lancer', id: e.pointerId, sx: e.clientX, sy: e.clientY, cx: e.clientX, cy: e.clientY,
      ox: x - cam.x, oy: y - cam.y, surCorps: corpsSous(e.clientX, e.clientY), t0: performance.now()
    };
  }

  function masseChoisie() { return GV.TYPES[etat.type].tailles[etat.taille]; }

  // calcule la vitesse de lancement à partir du geste en cours
  function calculLancer(g) {
    const x = cam.x + g.ox, y = cam.y + g.oy;
    const m = masseChoisie();
    let dx = g.cx - g.sx, dy = g.cy - g.sy;
    const maxL = Math.min(R.taille().W, R.taille().H) * 0.45, L = Math.hypot(dx, dy);
    if (L > maxL) { dx *= maxL / L; dy *= maxL / L; }
    let vx = -dx / cam.z * 1.1, vy = -dy / cam.z * 1.1;
    const base = etat.suivi && etat.suivi.vivant ? etat.suivi : null;
    let dom = null, auto = false;
    if (etat.auto && etat.type !== 'repulseur') {
      const ratio = (etat.type === 'etoile' || etat.type === 'trounoir') ? 0.15 : 1.5;
      dom = GV.dominantEn(x, y, m * ratio);
      if (dom) {
        const rx = x - dom.x, ry = y - dom.y, d = Math.hypot(rx, ry);
        if (d > GV.rCol(dom) * 1.3) {
          const vc = Math.sqrt(G * (dom.m + m) / d);
          let [tx, ty] = tangente(rx, ry);
          if (L > 10 && (tx * vx + ty * vy) < 0) { tx = -tx; ty = -ty; }
          vx = dom.vx + tx * vc; vy = dom.vy + ty * vc; auto = true;
        } else dom = null;
      }
    }
    if (!auto && base) { vx += base.vx; vy += base.vy; }
    return { x, y, vx, vy, m, auto, dom, L };
  }

  const predBuf = new Float32Array(2 * 420);
  function majVisee() {
    const g = geste;
    if (!g || g.mode !== 'lancer') { etat.visee = null; return; }
    const moved = Math.hypot(g.cx - g.sx, g.cy - g.sy);
    if (g.surCorps && moved < 10) { etat.visee = null; return; }
    const L = calculLancer(g);
    let duree = 8;
    const ref = L.dom || GV.dominantEn(L.x, L.y, L.m * 1.5);
    if (ref) {
      const d = Math.hypot(L.x - ref.x, L.y - ref.y);
      const T = 2 * Math.PI * Math.sqrt(d * d * d / (G * (ref.m + L.m)));
      duree = Math.max(2.5, Math.min(40, L.auto ? T * 1.02 : T * 0.9));
    }
    const pred = GV.predire(L.x, L.y, L.vx, L.vy, duree, predBuf, 400);
    const r = GV.TYPES[etat.type] ? rayonApprox(etat.type, L.m) : 3;
    const base = etat.suivi && etat.suivi.vivant ? etat.suivi : { vx: 0, vy: 0 };
    etat.visee = {
      x: L.x, y: L.y, dx: g.cx - g.sx, dy: g.cy - g.sy, pred, pts: predBuf, auto: L.auto, r,
      vit: Math.hypot(L.vx - base.vx, L.vy - base.vy), c: couleurType(etat.type, L.m)
    };
  }
  function rayonApprox(type, m) {
    const t = { asteroide: 1.5, comete: 1.3, planete: 1.6, geante: 1.9, etoile: 1.15, trounoir: 0.96, repulseur: 0.25 };
    return type === 'repulseur' ? 5 + 0.25 * Math.cbrt(m) : t[type] * Math.cbrt(m);
  }
  function couleurType(type, m) {
    return { asteroide: '#cfc3b8', comete: '#bff4ff', planete: '#6ab0ff', geante: '#e0b98e', etoile: GV.couleurEtoile(m), trounoir: '#ffb070', repulseur: '#f472b6' }[type];
  }

  function finLancer(g) {
    const moved = Math.hypot(g.cx - g.sx, g.cy - g.sy);
    if (moved < 10 && g.surCorps && g.surCorps.vivant) {
      selectionner(g.surCorps);
      return;
    }
    if (moved < 10 && etat.sel && !etat.auto) { selectionner(null); return; }
    const L = calculLancer(g);
    const o = { user: true };
    const base = etat.suivi && etat.suivi.vivant ? etat.suivi : { vx: 0, vy: 0 };
    o.vLance = Math.hypot(L.vx - base.vx, L.vy - base.vy);
    let dmin = Infinity;
    for (const b of S.corps) if (b.type === 'trounoir') dmin = Math.min(dmin, Math.hypot(b.x - L.x, b.y - L.y));
    o.dLance = dmin;
    // petite recul pour les étoiles lancées en orbite auto (binaire propre)
    if (L.auto && L.dom && L.m > L.dom.m * 0.1 && !L.dom.fixe) {
      const k = L.m / (L.m + L.dom.m);
      const rvx = L.vx - L.dom.vx, rvy = L.vy - L.dom.vy;
      const dvx = L.dom.vx, dvy = L.dom.vy;
      L.vx = dvx + rvx * (1 - k); L.vy = dvy + rvy * (1 - k);
      L.dom.vx = dvx - rvx * k; L.dom.vy = dvy - rvy * k;
    }
    const b = GV.ajouter(etat.type, L.x, L.y, L.vx, L.vy, L.m, o);
    if (b) {
      pile.push(b.id);
      Son.lancer(Math.min(1, o.vLance / 400 + 0.2));
      GV.flash(b.x, b.y, Math.max(b.r * 3, 10 / cam.z), 0.3, b.couleur);
      if (!premierLancer) { premierLancer = true; }
    }
  }
  let premierLancer = false;

  cv.addEventListener('pointerdown', e => {
    Son.init();
    if (!joue) return;
    try { cv.setPointerCapture(e.pointerId); } catch (er) { }
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (e.pointerType === 'mouse' && e.button !== 0) {
      geste = { mode: 'pan', id: e.pointerId, lx: e.clientX, ly: e.clientY };
      etat.suivi = null; majFiche();
      return;
    }
    if (ptrs.size === 1) debutLancer(e);
    else if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()];
      const cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
      geste = { mode: 'pinch', d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, z0: cam.z, w: R.versMonde(cx, cy) };
      etat.visee = null;
      etat.suivi = null; majFiche();
    }
  });
  cv.addEventListener('pointermove', e => {
    if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (!geste) {
      if (e.pointerType === 'mouse' && joue) etat.survol = corpsSous(e.clientX, e.clientY);
      return;
    }
    if (geste.mode === 'lancer' && e.pointerId === geste.id) { geste.cx = e.clientX; geste.cy = e.clientY; }
    else if (geste.mode === 'pan' && e.pointerId === geste.id) {
      cam.x -= (e.clientX - geste.lx) / cam.z; cam.y -= (e.clientY - geste.ly) / cam.z;
      geste.lx = e.clientX; geste.ly = e.clientY;
    } else if (geste.mode === 'pinch' && ptrs.size >= 2) {
      const [a, b] = [...ptrs.values()];
      const cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2, d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      cam.z = Math.max(0.04, Math.min(12, geste.z0 * d / geste.d0));
      const { W, H } = R.taille();
      cam.x = geste.w[0] - (cx - W / 2) / cam.z; cam.y = geste.w[1] - (cy - H / 2) / cam.z;
    }
  });
  function relacher(e) {
    ptrs.delete(e.pointerId);
    if (!geste) return;
    if (geste.mode === 'lancer' && e.pointerId === geste.id) {
      if (e.type === 'pointerup') finLancer(geste);
      geste = null; etat.visee = null;
    } else if (geste.mode === 'pan' && e.pointerId === geste.id) geste = null;
    else if (geste.mode === 'pinch' && ptrs.size < 2) { geste = ptrs.size ? { mode: 'rien' } : null; }
    if (geste && geste.mode === 'rien' && ptrs.size === 0) geste = null;
  }
  cv.addEventListener('pointerup', relacher);
  cv.addEventListener('pointercancel', relacher);
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('pointerleave', () => { etat.survol = null; });
  cv.addEventListener('wheel', e => {
    e.preventDefault();
    const f = Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.05 : 0.0015));
    const [wx, wy] = R.versMonde(e.clientX, e.clientY);
    cam.z = Math.max(0.04, Math.min(12, cam.z * f));
    if (!etat.suivi) {
      const { W, H } = R.taille();
      cam.x = wx - (e.clientX - W / 2) / cam.z; cam.y = wy - (e.clientY - H / 2) / cam.z;
    }
  }, { passive: false });

  // ---------- fiche d'un astre ----------
  function selectionner(b) {
    etat.sel = b; majFiche();
    if (b) Son.clic();
  }
  function fmtMasse(m) {
    if (m >= 1000) return (m / 1000).toFixed(m >= 10000 ? 0 : 1).replace('.', ',') + ' k';
    if (m >= 10) return Math.round(m) + '';
    return m.toFixed(1).replace('.', ',');
  }
  function majFiche() {
    const b = etat.sel;
    if (!b || !b.vivant) { $('fiche').classList.add('cache'); return; }
    $('fiche').classList.remove('cache');
    $('f-nom').textContent = b.nom;
    let t = GV.TYPES[b.type].nom;
    if (b.type === 'etoile') t += b.m < 2200 ? ' · naine rouge' : b.m < 3200 ? ' · orange' : b.m < 6000 ? ' · jaune' : ' · bleue';
    if (b.user) t += ' · à toi';
    $('f-type').textContent = t;
    $('f-masse').textContent = fmtMasse(b.m);
    const ref = b.prim || { vx: 0, vy: 0 };
    $('f-vit').textContent = Math.round(Math.hypot(b.vx - ref.vx, b.vy - ref.vy));
    $('f-orb').textContent = b.fixe ? 'immobile' : b.prim ? b.prim.nom : 'personne (libre)';
    $('f-age').textContent = Math.floor(S.t - b.ne) + ' s';
    $('f-suivre').textContent = etat.suivi === b ? 'Ne plus suivre' : 'Suivre';
    $('f-suivre').classList.toggle('on', etat.suivi === b);
  }
  $('f-fermer').onclick = () => selectionner(null);
  $('f-suivre').onclick = () => { etat.suivi = etat.suivi === etat.sel ? null : etat.sel; majFiche(); };
  $('f-suppr').onclick = () => { const b = etat.sel; if (b) { poof(b); GV.tuer(b); GV.compacter(); } selectionner(null); };
  function poof(b) {
    GV.gerbe(b.x, b.y, b.vx, b.vy, 20 + b.r * 2, 20, 120, [b.couleur, '#ffffff'], 0.8, 1.5);
    GV.flash(b.x, b.y, b.r * 4 + 8, 0.35, b.couleur);
  }

  // ---------- barre d'outils ----------
  function choisirType(t) {
    etat.type = t;
    document.querySelectorAll('.type').forEach(el => el.classList.toggle('on', el.dataset.type === t));
  }
  function choisirTaille(i) {
    etat.taille = i;
    document.querySelectorAll('#tailles button').forEach(el => el.classList.toggle('on', +el.dataset.t === i));
  }
  function choisirAuto(v) { etat.auto = v; $('b-auto').classList.toggle('on', v); }
  function choisirVitesse(v) {
    etat.vitesse = v;
    document.querySelectorAll('#vitesses button').forEach(el => el.classList.toggle('on', +el.dataset.v === v));
  }
  document.querySelectorAll('.type').forEach(el => el.onclick = () => { choisirType(el.dataset.type); Son.init(); Son.clic(); });
  document.querySelectorAll('#tailles button').forEach(el => el.onclick = () => { choisirTaille(+el.dataset.t); Son.clic(); });
  document.querySelectorAll('#vitesses button').forEach(el => el.onclick = () => { choisirVitesse(+el.dataset.v); Son.clic(); });
  $('b-auto').onclick = () => { choisirAuto(!etat.auto); Son.clic(); toast(etat.auto ? 'Orbite auto : activée' : 'Orbite auto : désactivée'); };
  function annuler() {
    while (pile.length) {
      const id = pile.pop();
      const b = S.corps.find(c => c.id === id);
      if (b) { poof(b); GV.tuer(b); GV.compacter(); if (etat.sel === b) selectionner(null); Son.clic(); return; }
    }
    toast('Rien à annuler');
  }
  $('b-annuler').onclick = annuler;
  $('b-effacer').onclick = () => { GV.vider(); pile.length = 0; selectionner(null); etat.suivi = null; toast('Univers effacé. Page blanche !'); };
  $('b-traces').onclick = () => { etat.trainees = !etat.trainees; $('b-traces').classList.toggle('on', etat.trainees); };
  function majIconeSon() {
    const svg = $('b-son');
    svg.querySelector('.onde-son').style.display = Son.muet ? 'none' : '';
    svg.querySelector('.coupe').style.display = Son.muet ? '' : 'none';
  }
  $('b-son').onclick = () => { Son.init(); Son.basculer(); majIconeSon(); };
  majIconeSon();

  // ---------- panneaux ----------
  function ouvrir(id) { document.querySelectorAll('.voile').forEach(v => v.classList.add('cache')); $(id).classList.remove('cache'); }
  function fermer() { document.querySelectorAll('.voile').forEach(v => v.classList.add('cache')); }
  document.querySelectorAll('.voile').forEach(v => v.addEventListener('click', e => { if (e.target === v || e.target.hasAttribute('data-fermer')) fermer(); }));
  $('b-scen').onclick = () => { remplirScen(); ouvrir('p-scen'); };
  $('b-defis').onclick = () => { remplirDefis(); ouvrir('p-defis'); };
  $('b-aide').onclick = () => ouvrir('p-aide');

  const VIG = {
    solaire: 'radial-gradient(circle at 50% 50%,#fff 0 4px,#ffd27a 6px,transparent 11px),radial-gradient(circle at 50% 50%,transparent 15px,rgba(168,85,247,.6) 16px,transparent 17px),radial-gradient(circle at 50% 50%,transparent 21px,rgba(244,114,182,.5) 22px,transparent 23px)',
    galaxies: 'radial-gradient(ellipse at 32% 40%,#fff 0 2px,rgba(143,180,255,.9) 4px,rgba(143,180,255,.25) 11px,transparent 15px),radial-gradient(ellipse at 70% 62%,#fff 0 2px,rgba(244,114,182,.9) 4px,rgba(180,124,255,.3) 11px,transparent 15px)',
    binaires: 'radial-gradient(circle at 38% 50%,#fff 0 3px,#fff0c8 5px,transparent 10px),radial-gradient(circle at 64% 50%,#fff 0 2px,#ff9a5c 4px,transparent 8px),radial-gradient(circle at 50% 50%,transparent 19px,rgba(168,85,247,.55) 20px,transparent 21px)',
    ceinture: 'radial-gradient(circle at 50% 50%,#fff 0 3px,#ffd27a 5px,transparent 9px),radial-gradient(circle at 50% 50%,transparent 13px,rgba(207,195,184,.55) 14px,rgba(207,195,184,.4) 17px,transparent 18px)',
    affame: 'radial-gradient(circle at 50% 50%,#000 0 5px,#ffe0c0 6px,#ffb070 8px,rgba(244,114,182,.6) 12px,rgba(168,85,247,.25) 17px,transparent 21px)',
    chaos: 'radial-gradient(circle at 25% 30%,#fff0c8 0 2px,transparent 5px),radial-gradient(circle at 70% 25%,#a9c8ff 0 2px,transparent 6px),radial-gradient(circle at 60% 70%,#ff9a5c 0 2px,transparent 5px),radial-gradient(circle at 30% 72%,#f472b6 0 2px,transparent 4px),radial-gradient(circle at 50% 50%,#000 0 3px,#ffb070 4px,transparent 6px)',
    vide: 'radial-gradient(circle at 30% 40%,rgba(255,255,255,.6) 0 1px,transparent 2px),radial-gradient(circle at 70% 70%,rgba(255,255,255,.5) 0 1px,transparent 2px)'
  };
  function remplirScen() {
    const l = $('liste-scen'); l.innerHTML = '';
    for (const k of Object.keys(SCEN)) {
      const s = SCEN[k];
      const b = document.createElement('button');
      b.className = 'carte' + (s.vedette ? ' vedette' : '');
      b.innerHTML = '<div class="vig" style="background:' + VIG[s.vig] + ',#0c0718"></div><div><b></b><span></span></div>';
      b.querySelector('b').textContent = s.nom; b.querySelector('span').textContent = s.desc;
      b.onclick = () => { fermer(); etat.defiActif = null; charger(k); if (k === 'galaxies') choisirVitesse(1); };
      l.appendChild(b);
    }
  }
  function remplirDefis() {
    const l = $('liste-defis'); l.innerHTML = '';
    for (const d of DEFIS) {
      const b = document.createElement('button');
      const fait = defisFaits.has(d.id);
      b.className = 'carte' + (fait ? ' fait' : '');
      b.innerHTML = '<div class="coche">' + (fait ? '&#10003;' : '') + '</div><div><b></b><span></span></div>';
      b.querySelector('b').textContent = d.titre + (fait ? ' · réussi' : '');
      b.querySelector('span').textContent = d.desc;
      b.onclick = () => lancerDefi(d);
      l.appendChild(b);
    }
  }
  function lancerDefi(d) {
    fermer();
    charger(d.prep, true);
    choisirType(d.type); choisirTaille(d.taille); choisirAuto(d.auto); choisirVitesse(1);
    etat.defiActif = d.id;
    toast(d.titre + ' : ' + d.desc, 'gros', 4200);
    setTimeout(() => toast(d.astuce, '', 5000), 1200);
  }

  // ---------- clavier ----------
  window.addEventListener('keydown', e => {
    if (!joue) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); jouer(); } return; }
    const k = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); annuler(); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (k === ' ') { e.preventDefault(); choisirVitesse(etat.vitesse === 0 ? (etat.avantPause || 1) : (etat.avantPause = etat.vitesse, 0)); }
    else if (k === '1') choisirVitesse(0.25);
    else if (k === '2') choisirVitesse(1);
    else if (k === '3') choisirVitesse(4);
    else if (k === 't') $('b-traces').click();
    else if (k === 'o') $('b-auto').click();
    else if (k === 'f' && etat.sel) $('f-suivre').click();
    else if ((k === 'delete' || k === 'backspace') && etat.sel) $('f-suppr').click();
    else if (k === 'escape') { fermer(); selectionner(null); etat.suivi = null; }
    else {
      const m = { a: 'asteroide', c: 'comete', p: 'planete', g: 'geante', e: 'etoile', n: 'trounoir', r: 'repulseur' }[k];
      if (m) choisirType(m);
    }
  });

  // ---------- HUD ----------
  function majHud() {
    let masse = 0, n = 0;
    for (const b of S.corps) { if (b.type !== 'repulseur') { masse += b.m; n++; } }
    let h = '<b>' + n + '</b> astre' + (n > 1 ? 's' : '') + (S.pN ? ' · <b>' + S.pN + '</b> étoiles de galaxie' : '') +
      '<br>masse totale <b>' + (masse / 4000).toFixed(masse >= 40000 ? 0 : 1).replace('.', ',') + '</b> soleils' +
      '<br>orbites stables <b>' + (etat.stables || 0) + '</b> · record <b>' + record + '</b>';
    if (etat.defiActif) {
      const d = DEFIS.find(x => x.id === etat.defiActif);
      h += '<div class="defi">Défi : ' + d.titre + (progresDefi ? '<small>' + progresDefi + '</small>' : '<small>' + d.desc + '</small>') + '</div>';
    }
    $('hud').innerHTML = h;
  }

  // ---------- boucle ----------
  let acc = 0, maxPas = GV.mobile ? 16 : 28, dernier = performance.now(), msPhys = 0, tHud = 0, nImages = 0;
  function suivre(dt) {
    let f = etat.suivi;
    while (f && !f.vivant && f.dans) f = f.dans;
    if (f && !f.vivant) f = null;
    if (etat.suivi !== f) { etat.suivi = f; if (etat.sel && !etat.sel.vivant) etat.sel = f; majFiche(); }
    if (f) { const k = Math.min(1, dt * 10); cam.x += (f.x - cam.x) * k; cam.y += (f.y - cam.y) * k; }
  }
  function image(now) {
    nImages++; if (forceSecours) document.body.dataset.n = nImages + ":" + S.t.toFixed(2);
    const dt = Math.min(0.05, Math.max(0, (now - dernier) / 1000)); dernier = now;
    if (etat.vitesse > 0) {
      acc += dt * etat.vitesse;
      const t0 = performance.now(); let n = 0;
      while (acc >= DT && n < maxPas) { GV.pas(DT); acc -= DT; n++; }
      if (acc > DT * 2) acc = DT * 2; // on lâche du temps si c'est trop lourd
      const ms = performance.now() - t0;
      msPhys = msPhys * 0.9 + ms * 0.1;
      if (msPhys > 12 && maxPas > 4) maxPas -= 1;
      else if (msPhys < 6 && maxPas < (GV.mobile ? 20 : 32)) maxPas += 1;
    }
    if (!joue && S.t > 32) { charger('galaxies', true); cam.z *= 1.25; }
    if (etat.sel && !etat.sel.vivant) { etat.sel = etat.sel.dans && etat.sel.dans.vivant ? etat.sel.dans : null; majFiche(); }
    suivre(dt);
    majVisee();
    R.dessiner(dt, etat);
    tHud += dt;
    if (tHud > 0.25) { tHud = 0; majHud(); if (etat.sel) majFiche(); }
  }
  let rafVu = false;
  const forceSecours = Q.get('secours') === '1'; // debug : boucle par minuterie (navigateur sans affichage)
  function boucleRAF(now) { if (forceSecours) return; rafVu = true; image(now); requestAnimationFrame(boucleRAF); }
  function boucleSecours() { if (rafVu) return; image(performance.now()); setTimeout(boucleSecours, 16); }

  // ---------- démarrage ----------
  function jouer() {
    if (joue) return;
    joue = true; Son.init();
    $('debut').classList.add('cache'); document.body.classList.remove('accueil');
    charger('solaire', true);
    choisirVitesse(1);
    setTimeout(() => toast('Tire en arrière puis lâche pour lancer une planète !', 'gros', 4200), 400);
    setTimeout(() => toast('Orbite auto est activée : un simple tap suffit.', '', 4200), 2600);
  }
  $('b-jouer').onclick = jouer;
  $('b-comment').onclick = () => { joue = true; jouerSansFermer(); ouvrir('p-aide'); };
  function jouerSansFermer() { joue = false; jouer(); }

  // ---------- test physique (?test=1) ----------
  function testPhysique() {
    const ans = +(Q.get('ans') || 100);
    F.sansComete = true;
    charger('solaire', true);
    F.sansComete = false;
    const sol = S.corps[0];
    const plan = S.corps.filter(b => b.type === 'planete' || b.type === 'geante');
    const lunes = S.corps.filter(b => b.nom.startsWith('Lune '));
    const parentLune = new Map();
    for (const l of lunes) { let best = null, bd = 1e9; for (const p of plan) { const d = Math.hypot(p.x - l.x, p.y - l.y); if (d < bd) { bd = d; best = p; } } parentLune.set(l, best); }
    const a0 = new Map(plan.map(p => [p, Math.hypot(p.x - sol.x, p.y - sol.y)]));
    const E0 = GV.energie();
    const annee = 2 * Math.PI * Math.sqrt(Math.pow(150, 3) / (G * 8000));
    const pas = Math.round(ans * annee / DT);
    const t0 = performance.now();
    let Emax = 0;
    const ext = new Map(lunes.map(l => [l, [1e9, 0, -1]]));
    for (let i = 0; i < pas; i++) {
      GV.pas(DT);
      if (i % 20 === 0) for (const l of lunes) { if (!l.vivant) continue; const p = parentLune.get(l); const e = ext.get(l); const d = Math.hypot(l.x - p.x, l.y - p.y); if (d < e[0]) e[0] = d; if (d > e[1]) e[1] = d; if (d < 9 && e[2] < 0) e[2] = i * DT; }
      if (i % 2000 === 0) { const E = GV.energie(); Emax = Math.max(Emax, Math.abs((E - E0) / E0)); }
    }
    const ms = performance.now() - t0;
    const E1 = GV.energie();
    const lignes = [];
    lignes.push('TEST PHYSIQUE : système solaire, ' + ans + ' années (1 an = orbite à 150 = ' + annee.toFixed(2) + ' s), ' + pas + ' pas de ' + (DT * 1000).toFixed(2) + ' ms');
    lignes.push('temps de calcul : ' + (ms / 1000).toFixed(2) + ' s');
    lignes.push('dérive d’énergie finale : ' + ((E1 - E0) / Math.abs(E0) * 100).toExponential(2) + ' %   (max en cours : ' + (Emax * 100).toExponential(2) + ' %)');
    let ok = 0;
    for (const p of plan) {
      const vivant = p.vivant;
      const r = Math.hypot(p.x - sol.x, p.y - sol.y);
      const lie = p.prim === sol;
      if (vivant && lie && Math.abs(r / a0.get(p) - 1) < 0.25) ok++;
      lignes.push('  ' + p.nom.padEnd(16) + ' r0=' + a0.get(p).toFixed(0).padStart(5) + '  r=' + (vivant ? r.toFixed(0) : '—').padStart(5) + '  ' + (vivant ? (lie ? 'en orbite' : 'ÉJECTÉE') : 'DÉTRUITE (' + (p.dans ? p.dans.nom + ' ' + p.dans.type + ' m=' + p.dans.m.toFixed(1) : '?') + ')'));
    }
    let lok = 0;
    for (const l of lunes) {
      const p = parentLune.get(l); const ok2 = l.vivant && p && p.vivant && l.prim === p; if (ok2) lok++;
      lignes.push('  ' + l.nom.padEnd(18) + ' dmin=' + ext.get(l)[0].toFixed(1) + ' dmax=' + ext.get(l)[1].toFixed(1) + ' t<9:' + ext.get(l)[2].toFixed(1) + ' autour de ' + (p ? p.nom : '?') + ' : ' + (ok2 ? 'ok' : l.vivant ? 'partie (autour de ' + (l.prim ? l.prim.nom : 'rien') + ')' : 'détruite dans ' + (l.dans ? l.dans.nom : '?')));
    }
    // comètes / autres
    lignes.push('corps vivants : ' + S.corps.length);
    lignes.push('planètes en orbite stable : ' + ok + ' / ' + plan.length);
    lignes.push('lunes toujours autour de leur planète : ' + lok + ' / ' + lunes.length);
    const pre = document.createElement('pre'); pre.id = 'test'; pre.textContent = lignes.join('\n');
    document.body.appendChild(pre);
    window.__test = lignes.join('\n');
  }

  // ---------- paramètres de debug ----------
  if (Q.get('ui') === '0') document.body.classList.add('sans-ui');
  majCompteurDefis();
  if (Q.get('test')) {
    joue = true; $('debut').classList.add('cache');
    testPhysique();
  } else if (Q.get('start') === '1' || Q.get('scenario') || Q.get('defi')) {
    joue = true; $('debut').classList.add('cache');
    charger(Q.get('scenario') || 'solaire', true);
  } else {
    // écran de départ : collision de galaxies en fond
    document.body.classList.add('accueil');
    charger('galaxies', true);
    cam.z *= 1.25;
  }
  if (Q.get('type')) choisirType(Q.get('type'));
  if (Q.get('auto') === '0') choisirAuto(false);
  if (Q.get('z')) cam.z = +Q.get('z');
  if (Q.get('defi')) { const d = DEFIS.find(x => x.id === Q.get('defi')); if (d) lancerDefi(d); }
  if (Q.get('lancers')) { // debug : lancers simulés "x1,y1,x2,y2;..." en coordonnées écran
    for (const l of Q.get('lancers').split(';')) {
      const [a, b, c, d] = l.split(',').map(Number);
      const [x, y] = R.versMonde(a, b);
      finLancer({ sx: a, sy: b, cx: c, cy: d, ox: x - cam.x, oy: y - cam.y, surCorps: null });
    }
  }
  const tPre = +(Q.get('t') || 0);
  if (tPre > 0 && !Q.get('test')) {
    const n = Math.round(tPre / DT);
    for (let i = 0; i < n; i++) GV.pas(DT);
  }
  if (Q.get('dbg')) { // debug : état des corps
    const pre = document.createElement('pre'); pre.id = 'test';
    pre.textContent = 't=' + S.t.toFixed(2) + ' cam=' + [cam.x, cam.y, cam.z].map(v => v.toFixed(2)) + ' W=' + R.taille().W + '\n' + S.corps.map(b => [b.nom, b.type, b.m.toFixed(1), b.x.toFixed(1), b.y.toFixed(1), b.vx.toFixed(1), b.vy.toFixed(1), b.prim ? b.prim.nom : '-', b.boundT.toFixed(1), b.user].join(' | ')).join('\n');
    document.body.appendChild(pre);
  }
  if (Q.get('cx')) cam.x = +Q.get('cx');
  if (Q.get('cy')) cam.y = +Q.get('cy');
  if (Q.get('suivre')) { const b = S.corps.find(c => c.type === Q.get('suivre')); if (b) { etat.suivi = b; etat.sel = b; cam.x = b.x; cam.y = b.y; } }
  if (Q.get('aim')) {
    const [a, b, c, d] = Q.get('aim').split(',').map(Number);
    const [x, y] = R.versMonde(a, b);
    geste = { mode: 'lancer', id: -1, sx: a, sy: b, cx: c, cy: d, ox: x - cam.x, oy: y - cam.y, surCorps: null };
  }
  if (Q.get('pause') === '1') choisirVitesse(0);
  if (Q.get('vit')) choisirVitesse(+Q.get('vit'));
  if (Q.get('panneau')) { if (Q.get('panneau') === 'scen') remplirScen(); if (Q.get('panneau') === 'defis') remplirDefis(); ouvrir('p-' + Q.get('panneau')); }
  majVisee();
  majHud();
  R.dessiner(0.016, etat);
  requestAnimationFrame(boucleRAF);
  // secours si requestAnimationFrame ne tourne pas (navigateur sans affichage)
  setTimeout(() => { if (!rafVu) boucleSecours(); }, forceSecours ? 0 : 400);
  GV.etat = etat;
})();
