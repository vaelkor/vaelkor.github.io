/* Les Allumés — interface, salon, hôte (simulation autoritaire) et invité (interpolation + prédiction).
 * Tout texte venant d'un joueur passe par textContent ou fillText. */
(function () {
  'use strict';
  var AL = window.AL, M = AL.M, Son = AL.Son, Net = AL.Net;
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }
  var Q = new URLSearchParams(location.search);
  var AUTO = Q.get('auto') === '1';
  var NB_COUL = M.COULEURS.length, NB_CHAP = M.CHAPEAUX.length, MAX_J = 8;

  function nettoieNom(s) { s = String(s || '').replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 14); return s; }
  function entier(v, a, b, d) { v = Number(v); return Number.isInteger(v) && v >= a && v <= b ? v : d; }

  /* ---------- profil local ---------- */
  var prof = { nom: '', c: Math.floor(Math.random() * NB_COUL), h: Math.floor(Math.random() * NB_CHAP) };
  try { var pj = JSON.parse(localStorage.getItem('allumes-profil') || 'null'); if (pj) { prof.nom = nettoieNom(pj.nom); prof.c = entier(pj.c, 0, NB_COUL - 1, prof.c); prof.h = entier(pj.h, 0, NB_CHAP - 1, prof.h); } } catch (e) { /* */ }
  if (Q.get('nom')) prof.nom = nettoieNom(Q.get('nom'));
  if (Q.get('c')) prof.c = entier(+Q.get('c'), 0, NB_COUL - 1, prof.c);
  function saveProf() { try { localStorage.setItem('allumes-profil', JSON.stringify(prof)); } catch (e) { /* */ } }

  /* ---------- état client ---------- */
  var S = { role: null, code: null, me: -1, hote: false, liste: [], reglages: { manches: 5, objets: 1, arene: -1, niveau: 1 }, phase: 'accueil', ecran: 'accueil',
    ar: -1, spect: false, fini: false, dejaConnecte: false, byeRecu: false, tentatives: 0, vu: 0, scores: {}, solo: false, dernierSnap: null, recuA: 0 };
  var link = null, net = null, H = null;
  var cv = $('cv');
  var vue = AL.creerVue(cv);
  var atelier = AL.creerVue(document.createElement('canvas'));
  var ctrl = AL.creerControles({ canvas: cv, zoneTactile: $('tactile'), posMoi: function () { return vue.posMoi ? vue.versEcran(vue.posMoi[0], vue.posMoi[1]) : null; } });
  window.__al = { S: S, H: function () { return H; }, vue: vue, P: null };

  /* ---------- utilitaires d'écran ---------- */
  var ECRANS = ['accueil', 'lobby', 'podium', 'message', 'connexion'];
  function show(n) {
    ECRANS.forEach(function (x) { $('ecr-' + x).hidden = x !== n; });
    var jeu = n === 'jeu';
    $('jeu').hidden = !jeu;
    ctrl.actif = jeu;
    if (!jeu) ctrl.vider();
    if (S.ecran !== n && !jeu) window.scrollTo(0, 0);
    S.ecran = n; document.body.setAttribute('data-ecran', n);
    if (jeu) { vue.taille(); majTactile(); }
  }
  function toast(t, type) {
    var d = el('div', 'toast' + (type ? ' ' + type : ''), t);
    $('toasts').appendChild(d);
    setTimeout(function () { d.classList.add('out'); }, 2600);
    setTimeout(function () { d.remove(); }, 3100);
  }
  var estTactile = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
  function majTactile() { $('tactile').hidden = !(estTactile || Q.get('tactile') === '1') || S.spect; }
  function joueur(slot) { for (var i = 0; i < S.liste.length; i++) if (S.liste[i].s === slot) return S.liste[i]; return null; }
  function jetonPour(code) {
    var k = 'allumes-jeton-' + code, t = null;
    try { t = sessionStorage.getItem(k); } catch (e) { /* */ }
    if (!t || !/^[a-z0-9]{8,40}$/i.test(t)) {
      t = ''; for (var i = 0; i < 20; i++) t += 'abcdefghijkmnopqrstuvwxyz23456789'[Math.floor(Math.random() * 33)];
      try { sessionStorage.setItem(k, t); } catch (e) { /* */ }
    }
    return t;
  }
  function lienSalle() { return location.origin + location.pathname + '?salle=' + S.code; }
  function send(o) { if (link) link.send(o); }

  /* ---------- portraits ---------- */
  function persoBase(x, y) { return { x: x, y: y, vx: 0, vy: 0, sol: true, vivant: true, face: 1, glisse: false, pousse: false, stun: false, sauts: 1, charge: false, invu: false, bras: 0, hp: 100, w: '', am: 0, aim: 0, frappe: 0, swing: 0, jet: 0, bou: 0, mur: 0 }; }
  function portrait(canvas, c, h, cle) {
    var g = canvas.getContext('2d'), w = canvas.width, hh = canvas.height;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, hh);
    var s = hh / 50; g.setTransform(s, 0, 0, s, w / 2 - 14 * s * 0 - 0, 0);
    g.translate(0, 0);
    var p = persoBase(0, 47); p.aim = 0.15;
    g.setTransform(s * 0.82, 0, 0, s * 0.82, w / 2, hh * 0.06);
    p.y = 58; atelier.portrait(g, p, { c: c, h: h, nom: '' }, cle);
  }
  function chapeauMini(canvas, h, c) {
    var g = canvas.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height);
    var s = canvas.width / 28; g.setTransform(s, 0, 0, s, canvas.width / 2, canvas.height * 0.62);
    g.fillStyle = M.COULEURS[c]; g.strokeStyle = '#0b0614'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 9, 0, Math.PI * 2); g.fill(); g.stroke();
    atelier.dessineChapeau(g, h, 0, 0, 1, M.COULEURS[c]);
  }

  /* ---------- accueil : personnalisation ---------- */
  function construitPerso(pal, chap, onChange) {
    pal.textContent = ''; chap.textContent = '';
    M.COULEURS.forEach(function (col, i) {
      var b = el('button'); b.style.setProperty('--c', col); b.title = M.NOMS_COUL[i]; b.setAttribute('aria-label', 'Couleur ' + M.NOMS_COUL[i]);
      b.onclick = function () { if (b.classList.contains('pris')) { toast('Couleur déjà prise 🎨', 'err'); return; } prof.c = i; saveProf(); Son.jouer('ui'); onChange(); };
      pal.appendChild(b);
    });
    M.CHAPEAUX.forEach(function (n, i) {
      var b = el('button'); b.title = M.NOMS_CHAP[i]; b.setAttribute('aria-label', 'Chapeau : ' + M.NOMS_CHAP[i]);
      var c = el('canvas'); c.width = 88; c.height = 88; b.appendChild(c);
      b.onclick = function () { prof.h = i; saveProf(); Son.jouer('ui'); onChange(); };
      chap.appendChild(b);
    });
  }
  function majPerso(pal, chap, pris) {
    Array.prototype.forEach.call(pal.children, function (b, i) { b.classList.toggle('choisi', i === prof.c); b.classList.toggle('pris', !!(pris && pris[i])); });
    Array.prototype.forEach.call(chap.children, function (b, i) { b.classList.toggle('choisi', i === prof.h); chapeauMini(b.firstChild, i, prof.c); });
  }
  function initAccueil() {
    $('in-nom').value = prof.nom;
    $('in-nom').oninput = function () { prof.nom = nettoieNom(this.value); saveProf(); };
    construitPerso($('palette'), $('chapeaux'), function () { majPerso($('palette'), $('chapeaux')); });
    majPerso($('palette'), $('chapeaux'));
    $('btn-hasard').onclick = function () { prof.c = Math.floor(Math.random() * NB_COUL); prof.h = Math.floor(Math.random() * NB_CHAP); saveProf(); majPerso($('palette'), $('chapeaux')); Son.jouer('joueur'); };
    $('btn-creer').onclick = function () { if (nomOk()) creer(); };
    $('btn-solo').onclick = function () { if (!prof.nom) { prof.nom = 'Toi'; } solo(); };
    $('in-code').oninput = function () { this.value = this.value.toUpperCase().replace(/[^A-Z]/g, '').replace(/[IO]/g, '').slice(0, 5); };
    $('in-code').onkeydown = function (e) { if (e.key === 'Enter') $('btn-rejoindre').click(); };
    $('btn-rejoindre').onclick = function () {
      var c = $('in-code').value;
      if (!Net.validCode(c)) { toast('Le code fait 5 lettres 😉', 'err'); $('in-code').focus(); return; }
      if (nomOk()) rejoindre(c);
    };
    $('btn-autre').onclick = function () { history.replaceState(null, '', location.pathname); $('bloc-rejoindre-lien').hidden = true; $('bloc-actions').hidden = false; };
    $('btn-rejoindre-lien').onclick = function () { if (nomOk()) rejoindre(S.lienCode); };
  }
  function nomOk() {
    if (!nettoieNom(prof.nom)) { toast('Choisis un pseudo d\'abord 😉', 'err'); $('in-nom').focus(); $('in-nom').classList.add('secoue'); setTimeout(function () { $('in-nom').classList.remove('secoue'); }, 500); return false; }
    return true;
  }
  /* aperçu animé de l'accueil : ton bonhomme qui fait la démo */
  var apercuT = 0, apercuArmes = ['', 'katana', 'bazooka', 'pistolet', 'marteau', 'laser', 'boomerang'];
  function dessineApercu(dt) {
    var c = $('apercu'); if (!c || S.ecran !== 'accueil') return;
    apercuT += dt;
    var g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height);
    g.fillStyle = 'rgba(255,140,66,.25)'; g.fillRect(30, 172, 300, 6);
    g.setTransform(1.5, 0, 0, 1.5, 0, 0);
    var cyc = apercuT % 2.4, w = apercuArmes[Math.floor(apercuT / 2.4) % apercuArmes.length];
    var p = persoBase(80, 115); p.w = w; p.aim = -0.1;
    if (!w && cyc > 1.2 && cyc < 1.47) { p.frappe = 16 - Math.floor((cyc - 1.2) / 0.27 * 16); }
    if ((w === 'katana' || w === 'marteau') && cyc > 1.0) { var n = w === 'katana' ? 16 : 30; p.swing = Math.max(0, n - Math.floor((cyc - 1.0) * 60)); }
    p.y = 115 - Math.max(0, Math.sin(apercuT * 3) * (w === 'boomerang' ? 18 : 0));
    p.sol = p.y >= 115;
    atelier.portrait(g, p, { c: prof.c, h: prof.h, nom: '' }, 'apA');
    var r = persoBase(160, 115); r.face = -1; r.aim = Math.PI; r.slot = 'apB';
    var choc = cyc > 1.25 && cyc < 1.6 ? 1 : 0; r.x += choc * 6; r.stun = !!choc;
    atelier.portrait(g, r, { c: (prof.c + 5) % NB_COUL, h: (prof.h + 3) % NB_CHAP, nom: '' }, 'apB');
    atelier.avance(dt);
  }

  /* ======================================================================
   *  HÔTE : salle, simulation et diffusion
   * ====================================================================== */
  function creerHote(opts) {
    var h = { joueurs: [], reglages: { manches: 5, objets: 1, arene: -1, niveau: 1 }, phase: 'lobby', monde: null, manche: 0, inputs: {}, attente: [], ordre: [], nbots: 0, finFaite: false, interT: null };
    if (Q.get('arene')) h.reglages.arene = entier(+Q.get('arene'), -1, AL.ARENES.length - 1, -1);
    if (Q.get('manches')) h.reglages.manches = entier(+Q.get('manches'), 1, 10, 5);
    if (Q.get('objets')) h.reglages.objets = entier(+Q.get('objets'), 0, 2, 1);
    if (Q.get('niveau')) h.reglages.niveau = entier(+Q.get('niveau'), 0, 2, 1);
    function parId(id) { for (var i = 0; i < h.joueurs.length; i++) if (h.joueurs[i].id === id) return h.joueurs[i]; return null; }
    function slotLibre() { for (var s = 0; s < MAX_J; s++) if (!h.joueurs.some(function (j) { return j.slot === s; })) return s; return -1; }
    function couleurLibre(voulu, sauf) {
      var prises = h.joueurs.filter(function (j) { return j !== sauf; }).map(function (j) { return j.c; });
      if (prises.indexOf(voulu) < 0) return voulu;
      for (var i = 1; i < NB_COUL; i++) { var c = (voulu + i) % NB_COUL; if (prises.indexOf(c) < 0) return c; }
      return voulu;
    }
    function envoi(j, o) {
      if (j.bot) return;
      if (j.id === 'local') { recevoir(o); return; }
      if (j.on) opts.send(j.id, JSON.stringify(o));
    }
    function diffuse(o, sansLocal) {
      var str = null;
      h.joueurs.forEach(function (j) {
        if (j.bot || !j.on) return;
        if (j.id === 'local') { if (!sansLocal) recevoir(o); return; }
        if (str === null) str = JSON.stringify(o);
        opts.send(j.id, str);
      });
    }
    function etat() {
      return { t: 'etat', ph: h.phase, r: h.reglages, man: h.manche,
        liste: h.joueurs.map(function (j) { return { s: j.slot, nom: j.nom, c: j.c, h: j.h, bot: !!j.bot, on: !!j.on, hote: j.id === 'local', spec: !!j.spec, sc: j.score, k: j.kills }; }) };
    }
    h.diffuseEtat = function () { diffuse(etat()); };
    h.onConnect = function () { /* on attend « hello » */ };
    h.onClose = function (id) {
      var j = parId(id); if (!j) return;
      j.on = false;
      if (h.phase === 'lobby') h.joueurs.splice(h.joueurs.indexOf(j), 1);
      else toastLocal(j.nom + ' a perdu la connexion 📡');
      h.diffuseEtat();
    };
    function toastLocal(t) { toast(t); }
    h.onData = function (id, str) {
      var m;
      if (typeof str === 'string') { if (str.length > 4000) return; try { m = JSON.parse(str); } catch (e) { return; } } else m = str;
      if (!m || typeof m.t !== 'string') return;
      var j = parId(id), local = id === 'local';
      switch (m.t) {
        case 'hello': return hello(id, m);
        case 'i':
          if (j && j.slot >= 0 && !j.spec) h.inputs[j.slot] = AL.decodeInp(m);
          return;
        case 'profil':
          if (!j || h.phase !== 'lobby') return;
          var n = nettoieNom(m.nom); if (n) j.nom = n;
          j.c = couleurLibre(entier(m.c, 0, NB_COUL - 1, j.c), j);
          j.h = entier(m.h, 0, NB_CHAP - 1, j.h);
          h.diffuseEtat(); return;
        case 'pong': return;
      }
      if (!local) return;
      switch (m.t) {
        case 'settings':
          var r = m.r || {};
          if (r.manches !== undefined) h.reglages.manches = entier(+r.manches, 1, 10, h.reglages.manches);
          if (r.objets !== undefined) h.reglages.objets = entier(+r.objets, 0, 2, h.reglages.objets);
          if (r.arene !== undefined) h.reglages.arene = entier(+r.arene, -1, AL.ARENES.length - 1, h.reglages.arene);
          if (r.niveau !== undefined) h.reglages.niveau = entier(+r.niveau, 0, 2, h.reglages.niveau);
          h.diffuseEtat(); break;
        case 'bot+': ajouteBot(); break;
        case 'bot-':
          for (var i = h.joueurs.length - 1; i >= 0; i--) if (h.joueurs[i].bot) { h.joueurs.splice(i, 1); break; }
          h.diffuseEtat(); break;
        case 'kick':
          var v = null; h.joueurs.forEach(function (x) { if (x.slot === m.s && x.id !== 'local') v = x; });
          if (!v) break;
          if (!v.bot) { envoi(v, { t: 'kicked' }); setTimeout(function () { opts.close(v.id); }, 200); }
          if (h.monde) { var pm = M.joueurSlot(h.monde, v.slot); if (pm && pm.vivant) M.blesse(h.monde, pm, 999, 0, -400, -1, 'kick'); }
          h.joueurs.splice(h.joueurs.indexOf(v), 1); h.diffuseEtat(); break;
        case 'start': demarre(); break;
        case 'rejouer':
          h.joueurs.forEach(function (x) { x.score = 0; x.kills = 0; x.spec = false; });
          h.joueurs = h.joueurs.filter(function (x) { return x.on || x.bot; });
          h.phase = 'lobby'; h.monde = null; h.manche = 0; h.diffuseEtat(); break;
      }
    };
    function hello(id, m) {
      var jeton = typeof m.jeton === 'string' && /^[a-z0-9]{8,40}$/i.test(m.jeton) ? m.jeton : null;
      var j = null;
      if (jeton) h.joueurs.forEach(function (x) { if (x.jeton === jeton && !x.bot) j = x; });
      if (j) {
        if (j.on && j.id !== id && j.id !== 'local') { envoi(j, { t: 'err', code: 'remplace' }); opts.close(j.id); }
        j.id = id; j.on = true;
      } else {
        var humains = h.joueurs.filter(function (x) { return !x.bot; }).length;
        var slot = slotLibre();
        if (slot < 0 && h.phase === 'lobby') {
          // on fait de la place en virant un bot
          for (var i = h.joueurs.length - 1; i >= 0; i--) if (h.joueurs[i].bot) { h.joueurs.splice(i, 1); break; }
          slot = slotLibre();
        }
        if (slot < 0 && humains >= 12) { opts.send(id, JSON.stringify({ t: 'err', code: 'pleine' })); setTimeout(function () { opts.close(id); }, 300); return; }
        j = { id: id, slot: slot, nom: nettoieNom(m.nom) || 'Bagarreur', c: 0, h: entier(m.h, 0, NB_CHAP - 1, 0), bot: false, on: true, jeton: jeton, score: 0, kills: 0, spec: h.phase !== 'lobby' };
        j.c = couleurLibre(entier(m.c, 0, NB_COUL - 1, 0), j);
        h.joueurs.push(j);
        if (h.phase !== 'lobby' && id !== 'local') diffuse({ t: 'toast', m: j.nom + ' débarque (prochaine manche) 👋' });
      }
      envoi(j, { t: 'welcome', s: j.slot, hote: id === 'local', jeton: jeton });
      h.diffuseEtat();
      if ((h.phase === 'jeu' || h.phase === 'inter') && h.monde) envoi(j, msgManche());
      if (h.phase === 'podium') envoi(j, msgPodium());
    }
    function ajouteBot() {
      var slot = slotLibre();
      if (slot < 0) { toast('Arène pleine (8 max) 🥊', 'err'); return; }
      var pris = h.joueurs.map(function (j) { return j.nom; });
      var noms = AL.NOMS_BOTS.filter(function (n) { return pris.indexOf(n) < 0; });
      h.nbots++;
      var j = { id: 'bot' + h.nbots, slot: slot, nom: (noms[Math.floor(Math.random() * noms.length)] || 'Bot ' + h.nbots), c: 0, h: Math.floor(Math.random() * NB_CHAP), bot: true, on: true, score: 0, kills: 0, spec: h.phase !== 'lobby', mem: {} };
      j.c = couleurLibre(Math.floor(Math.random() * NB_COUL), j);
      h.joueurs.push(j);
      h.diffuseEtat();
    }
    h.ajouteBot = ajouteBot;
    function participants() { return h.joueurs.filter(function (j) { return j.slot >= 0 && (j.on || j.bot); }); }
    function demarre() {
      if (h.phase !== 'lobby') return;
      if (participants().length < 2) { recevoir({ t: 'err', code: 'pasassez' }); return; }
      h.joueurs.forEach(function (j) { j.score = 0; j.kills = 0; });
      h.manche = 0; h.ordre = [];
      nouvelleManche();
    }
    function msgManche() {
      return { t: 'manche', ar: h.monde.ar, n: h.manche, slots: h.monde.joueurs.map(function (p) { return p.slot; }) };
    }
    function nouvelleManche() {
      clearTimeout(h.interT);
      h.joueurs.forEach(function (j) { if (j.slot >= 0) j.spec = false; j.mem = {}; });
      var ps = participants();
      if (ps.length < 2) { h.phase = 'lobby'; h.monde = null; h.diffuseEtat(); diffuse({ t: 'toast', m: 'Plus assez de bagarreurs, retour au salon.' }); return; }
      var ar = h.reglages.arene;
      if (ar < 0) {
        if (!h.ordre.length) { for (var i = 0; i < AL.ARENES.length; i++) h.ordre.push(i); for (i = h.ordre.length - 1; i > 0; i--) { var k = Math.floor(Math.random() * (i + 1)), t = h.ordre[i]; h.ordre[i] = h.ordre[k]; h.ordre[k] = t; } if (h.ordre[0] === h.dernierAr) h.ordre.push(h.ordre.shift()); }
        ar = h.ordre.shift();
      }
      h.dernierAr = ar;
      h.manche++;
      h.monde = M.creer(ar, ps.map(function (j) { return j.slot; }), { objets: h.reglages.objets });
      h.inputs = {}; h.attente = []; h.finFaite = false; h.compte = 0;
      h.phase = 'jeu';
      h.diffuseEtat();
      diffuse(msgManche());
    }
    function msgPodium() {
      var cl = h.joueurs.filter(function (j) { return j.slot >= 0; }).map(function (j) { return { s: j.slot, nom: j.nom, c: j.c, h: j.h, sc: j.score, k: j.kills }; });
      cl.sort(function (a, b) { return b.sc - a.sc || b.k - a.k; });
      return { t: 'podium', cl: cl };
    }
    function finManche() {
      var m = h.monde; h.finFaite = true; h.phase = 'inter';
      var g = m.gagnant, gagnant = null;
      h.joueurs.forEach(function (j) { var p = M.joueurSlot(m, j.slot); if (p) j.kills += p.kills; if (j.slot === g) gagnant = j; });
      if (gagnant) gagnant.score++;
      var finPartie = gagnant && gagnant.score >= h.reglages.manches;
      var sc = {}; h.joueurs.forEach(function (j) { if (j.slot >= 0) sc[j.slot] = j.score; });
      diffuse({ t: 'fin', g: g, sc: sc, fin: finPartie ? 1 : 0 });
      h.diffuseEtat();
      h.interT = setTimeout(function () {
        if (finPartie) { h.phase = 'podium'; h.monde = null; h.diffuseEtat(); diffuse(msgPodium()); }
        else nouvelleManche();
      }, finPartie ? 4200 : 3300);
    }
    /* un tick de simulation (1/60 s) */
    var compteSnap = 0;
    h.tick = function (inpLocal) {
      var m = h.monde; if (!m) return;
      var monSlot = -1;
      h.joueurs.forEach(function (j) {
        if (j.id === 'local') monSlot = j.slot;
        if (j.bot && j.slot >= 0) { var p = M.joueurSlot(m, j.slot); if (p) h.inputs[j.slot] = AL.botInput(m, p, j.mem || (j.mem = {}), h.reglages.niveau); }
      });
      if (monSlot >= 0) {
        if (AUTO) { var pm = M.joueurSlot(m, monSlot); if (pm) h.inputs[monSlot] = AL.botInput(m, pm, h.memAuto || (h.memAuto = {}), 1); }
        else if (inpLocal) h.inputs[monSlot] = inpLocal;
      }
      M.pas(m, h.inputs);
      var evs = m.ev; m.ev = [];
      var snap = M.snap(m);
      var loc = {}; for (var k in snap) loc[k] = snap[k];
      loc.ev = evs;
      vue.recoit(loc);
      for (var i = 0; i < evs.length; i++) h.attente.push(evs[i]);
      if (++compteSnap % 2 === 0) {
        snap.ev = h.attente; h.attente = [];
        diffuse(snap, true);
      }
      if (m.termine && !h.finFaite) finManche();
    };
    h.ts = function () { return h.monde ? M.ts(h.monde) : 1; };
    h.bye = function () { diffuse({ t: 'bye' }, true); };
    h.ping = function () { diffuse({ t: 'ping' }, true); };
    return h;
  }

  /* ---------- démarrer en hôte ---------- */
  function creer(codeForce) {
    if (!Net.dispo()) return message('📡', 'Réseau indisponible', 'La bibliothèque réseau n\'a pas pu se charger.');
    var code = codeForce || Net.genCode();
    saveProf();
    show('connexion'); $('cnx-titre').textContent = 'On ouvre ton arène…'; $('cnx-texte').textContent = 'Réservation d\'un code tout neuf.';
    net = Net.host(code, {
      onOpen: function () { demarrerHote(code, false); },
      onConn: function (id) { if (H) H.onConnect(id); },
      onData: function (id, d) { if (H) H.onData(id, d); },
      onClose: function (id) { if (H) H.onClose(id); },
      onError: function (t) {
        if (!H && t === 'unavailable-id' && !codeForce) { net.destroy(); return creer(); }
        if (!H) return message('📡', 'Impossible d\'ouvrir la salle', 'Le serveur de mise en relation ne répond pas (' + t + '). Vérifie ta connexion et réessaie.');
        if (t !== 'peer-unavailable') toast('Petit souci réseau (' + t + ')', 'err');
      }
    });
  }
  function solo() {
    saveProf();
    S.solo = true;
    demarrerHote('SOLO', true);
    var n = entier(+Q.get('bots'), 1, 7, 3);
    for (var i = 0; i < n; i++) H.ajouteBot();
    if (Q.get('go') === '1') setTimeout(function () { send({ t: 'start' }); }, 300);
  }
  function demarrerHote(code, horsLigne) {
    S.role = 'hote'; S.code = code;
    H = creerHote({
      send: function (id, str) { if (net && !horsLigne) net.send(id, str); },
      close: function (id) { if (net && !horsLigne) net.close(id); }
    });
    link = { send: function (o) { H.onData('local', o); }, close: function () {} };
    send({ t: 'hello', nom: prof.nom || 'Toi', c: prof.c, h: prof.h, jeton: jetonPour(code) });
    vue.direct = true;
    lanceTicker();
    setInterval(function () { if (H) H.ping(); }, 2000);
    window.addEventListener('beforeunload', function (e) {
      if (S.fini || S.solo) return;
      if (H && H.joueurs.some(function (j) { return !j.bot && j.id !== 'local' && j.on; })) { e.preventDefault(); e.returnValue = ''; }
    });
    window.addEventListener('pagehide', function () { if (H && !S.solo) H.bye(); });
  }
  /* minuterie de simulation dans un Worker : continue même si l'onglet de l'hôte passe en arrière-plan */
  function lanceTicker() {
    var dernier = performance.now(), acc = 0;
    function pas() {
      var now = performance.now(), dt = Math.min(0.25, (now - dernier) / 1000); dernier = now;
      if (!H || !H.monde) { acc = 0; return; }
      acc += dt * H.ts();
      var n = 0;
      while (acc >= M.DT && n < 8) {
        acc -= M.DT; n++;
        H.tick(S.phase === 'jeu' || S.phase === 'inter' ? ctrl.lire() : null);
      }
      if (n >= 8) acc = 0;
    }
    try {
      var blob = new Blob(['setInterval(function(){postMessage(0)},8)'], { type: 'application/javascript' });
      var w = new Worker(URL.createObjectURL(blob));
      w.onmessage = pas;
    } catch (e) { setInterval(pas, 8); }
  }

  /* ======================================================================
   *  INVITÉ
   * ====================================================================== */
  function rejoindre(code) {
    if (!Net.dispo()) return message('📡', 'Réseau indisponible', 'La bibliothèque réseau n\'a pas pu se charger.');
    S.role = 'invite'; S.code = code; saveProf();
    vue.direct = false;
    show('connexion'); $('cnx-titre').textContent = 'Connexion à l\'arène ' + code + '…'; $('cnx-texte').textContent = 'On frappe à la porte.';
    connecter();
    setInterval(function () {
      if (S.role === 'invite' && link && S.vu && !S.fini && Date.now() - S.vu > 10000) { S.vu = 0; try { link.close(); } catch (e) { /* */ } link = null; perdu(); }
    }, 2000);
  }
  function connecter() {
    var n = net = Net.join(S.code, {
      onOpen: function () {
        if (n !== net) return;
        link = { send: function (o) { n.send(JSON.stringify(o)); }, close: function () { n.close(); } };
        S.vu = Date.now(); S.tentatives = 0;
        send({ t: 'hello', nom: prof.nom, c: prof.c, h: prof.h, jeton: jetonPour(S.code) });
      },
      onData: function (d) { if (n === net) recevoir(d); },
      onClose: function () { if (n === net) { link = null; perdu(); } },
      onError: function (t) {
        if (n !== net || S.fini) return;
        if (t === 'peer-unavailable') {
          if (S.dejaConnecte) return hotePart();
          return message('🔍', 'Salle introuvable', 'Aucune arène « ' + S.code + ' » en ce moment. Vérifie le code… ou l\'hôte l\'a peut-être fermée.');
        }
        if (S.dejaConnecte) return perdu();
        if (S.tentatives++ < 1) return setTimeout(connecter, 1500);
        message('📡', 'Connexion impossible', 'Le réseau bloque peut-être les connexions directes entre appareils (Wi-Fi d\'école, certains réseaux mobiles…). Essayez un autre réseau, ou le partage de connexion d\'un téléphone.');
      }
    });
  }
  function perdu() {
    if (S.fini) return;
    if (S.byeRecu) return hotePart();
    if (S.tentatives++ >= 4) return hotePart();
    toast('Connexion perdue… on retente 🔄', 'err');
    setTimeout(connecter, 1200 * S.tentatives);
  }
  function hotePart() { message('😢', 'L\'hôte a quitté la partie', 'Sans l\'hôte, l\'arène s\'est éteinte. Créez-en une nouvelle pour continuer la baston !'); }
  function message(emoji, titre, texte) {
    S.fini = true;
    $('msg-emoji').textContent = emoji; $('msg-titre').textContent = titre; $('msg-texte').textContent = texte;
    show('message'); Son.jouer('mort');
  }
  $('msg-btn').onclick = function () { location.href = location.pathname; };
  $('cnx-annuler').onclick = function () { location.href = location.pathname; };

  /* ---------- prédiction du bonhomme local (invité) ---------- */
  var P = { p: null, hist: {}, seq: 0, off: [0, 0], m: null, jc: 0, bas: false, actif: Q.get('pred') !== '0', dernierInp: null };
  window.__al.P = P;
  function prepPrediction(ar) { P.m = M.creer(ar, [], { objets: 0 }); P.p = null; P.hist = {}; }
  function tickClient() {
    var inp = ctrl.lire();
    P.seq++;
    P.dernierInp = inp;
    if (link && S.role === 'invite' && (S.phase === 'jeu' || S.phase === 'inter') && !S.spect) link.send(AL.codeInp(inp, P.seq));
    var eSaut = inp.j !== P.jc, eBas = inp.b && !P.bas; P.jc = inp.j; P.bas = !!inp.b;
    if (!P.p || !P.m || !P.actif) return;
    var sn = S.dernierSnap;
    P.m.tick = Math.round(sn.k + (performance.now() - S.recuA) * 0.06) + 2;
    if (sn.b) for (var i = 0; i < P.m.bris.length; i++) P.m.bris[i].pv = sn.b[i] === '0' ? 0 : 1;
    P.m.vent = sn.vt || 0;
    M.majSolides(P.m);
    var p = P.p;
    if (p.stun > 0) p.stun--;
    M.bouge(P.m, p, inp, { saut: eSaut, bas: eBas });
    P.hist[P.seq] = { x: p.x, y: p.y, vx: p.vx, vy: p.vy };
  }
  function reconcilie(s) {
    if (S.spect || S.me < 0) { P.p = null; return; }
    var a = null; for (var i = 0; i < s.p.length; i++) if (s.p[i][0] === S.me) a = s.p[i];
    if (!a) { P.p = null; return; }
    var srv = AL.decodeP(a);
    if (!srv.vivant || s.dc) { P.p = null; return; }
    var h = P.hist[srv.ack];
    if (!P.p || !h) {
      if (P.p && P.seq - srv.ack < 90 && srv.ack > 0) return; // historique pas encore arrivé
      P.p = M.nouveauJoueur(S.me, srv.x, srv.y);
      ['x', 'y', 'vx', 'vy', 'sol', 'face', 'aim', 'mur', 'jet', 'sauts', 'chute', 'coyote'].forEach(function (k) { P.p[k] = srv[k]; });
      P.p.sol = srv.sol; P.hist = {}; P.off = [0, 0];
      return;
    }
    var ex = srv.x - h.x, ey = srv.y - h.y, evx = srv.vx - h.vx, evy = srv.vy - h.vy;
    if (Math.abs(ex) + Math.abs(ey) > 0.3 || Math.abs(evx) + Math.abs(evy) > 2) {
      P.p.x += ex; P.p.y += ey; P.p.vx += evx; P.p.vy += evy;
      for (var k in P.hist) if (+k > srv.ack) { P.hist[k].x += ex; P.hist[k].y += ey; P.hist[k].vx += evx; P.hist[k].vy += evy; }
      if (Math.abs(ex) + Math.abs(ey) < 90) { P.off[0] -= ex; P.off[1] -= ey; } else P.off = [0, 0];
    }
    P.p.jet = srv.jet; if (srv.stun) P.p.stun = Math.max(P.p.stun, 2);
    if (!srv.sauts && P.p.sauts && !srv.sol) P.p.sauts = 0;
    for (k in P.hist) if (+k <= srv.ack) delete P.hist[k];
  }
  vue.pred = function (pi) {
    if (!P.p || S.role !== 'invite') return null;
    var o = {}; for (var k in pi) o[k] = pi[k];
    P.off[0] *= 0.82; P.off[1] *= 0.82;
    o.x = P.p.x + P.off[0]; o.y = P.p.y + P.off[1]; o.vx = P.p.vx; o.vy = P.p.vy; o.sol = P.p.sol; o.glisse = P.p.glisse; o.mur = P.p.mur; o.pousse = P.p.pousse;
    if (P.dernierInp) { o.aim = P.dernierInp.a; var c = Math.cos(o.aim); if (Math.abs(c) > 0.05) o.face = c > 0 ? 1 : -1; }
    return o;
  };

  /* ---------- réception des messages de l'hôte ---------- */
  function recevoir(str) {
    var m;
    if (typeof str === 'string') { if (str.length > 400000) return; try { m = JSON.parse(str); } catch (e) { return; } } else m = str;
    if (!m || typeof m.t !== 'string') return;
    S.vu = Date.now();
    switch (m.t) {
      case 's':
        if (S.role === 'invite') {
          if (!Array.isArray(m.p) || !Array.isArray(m.q) || !Array.isArray(m.it)) return;
          S.dernierSnap = m; S.recuA = performance.now();
          vue.recoit(m);
          reconcilie(m);
        }
        break;
      case 'ping': send({ t: 'pong' }); break;
      case 'welcome':
        S.me = typeof m.s === 'number' ? m.s : -1; S.hote = !!m.hote; S.dejaConnecte = true; vue.moi = S.me;
        $('chip-salle').hidden = false; $('chip-salle').textContent = S.solo ? '🤖 Solo' : 'Salle ' + S.code;
        if (S.role === 'invite') history.replaceState(null, '', location.pathname + '?salle=' + S.code);
        break;
      case 'etat': onEtat(m); break;
      case 'manche': onManche(m); break;
      case 'fin': onFin(m); break;
      case 'podium': onPodium(m); break;
      case 'toast': if (typeof m.m === 'string') toast(m.m.slice(0, 80)); break;
      case 'kicked': S.fini = true; try { sessionStorage.removeItem('allumes-jeton-' + S.code); } catch (e) { /* */ } message('🚫', 'Tu as été exclu·e', 'L\'hôte t\'a retiré·e de l\'arène.'); break;
      case 'bye': S.byeRecu = true; if (S.role === 'invite') hotePart(); break;
      case 'err': onErr(m.code); break;
    }
  }
  function onErr(code) {
    if (code === 'pasassez') { toast('Il faut au moins 2 bagarreurs : ajoute un bot ou invite un pote ! 🤖', 'err'); return; }
    var E = { pleine: ['🚪', 'Arène pleine', 'Il n\'y a plus de place dans cette salle.'], remplace: ['👯', 'Connecté·e ailleurs', 'Ta place a été reprise depuis un autre onglet ou appareil.'] };
    var e = E[code]; if (e) message(e[0], e[1], e[2]);
  }
  function onEtat(m) {
    var avant = S.liste.length;
    S.liste = (Array.isArray(m.liste) ? m.liste : []).slice(0, 24).map(function (j) {
      return { s: entier(j.s, -1, MAX_J - 1, -1), nom: nettoieNom(j.nom) || '?', c: entier(j.c, 0, NB_COUL - 1, 0), h: entier(j.h, 0, NB_CHAP - 1, 0), bot: !!j.bot, on: !!j.on, hote: !!j.hote, spec: !!j.spec, sc: entier(j.sc, 0, 99, 0), k: entier(j.k, 0, 9999, 0) };
    });
    var r = m.r || {};
    S.reglages = { manches: entier(r.manches, 1, 10, 5), objets: entier(r.objets, 0, 2, 1), arene: entier(r.arene, -1, AL.ARENES.length - 1, -1), niveau: entier(r.niveau, 0, 2, 1) };
    S.phase = m.ph;
    vue.infos = {}; S.scores = {};
    S.liste.forEach(function (j) { if (j.s >= 0) { vue.infos[j.s] = { nom: j.nom, c: j.c, h: j.h }; S.scores[j.s] = j.sc; } });
    vue.scores = S.scores; vue.objectif = S.reglages.manches;
    var moi = joueur(S.me);
    if (moi) { S.spect = moi.spec; }
    if (m.ph === 'lobby') {
      if (S.ecran !== 'lobby') entrerLobby();
      else if (S.liste.length > avant) Son.jouer('joueur');
      renderLobby();
    }
  }
  function onManche(m) {
    var ar = entier(m.ar, 0, AL.ARENES.length - 1, 0);
    S.ar = ar; S.phase = 'jeu';
    S.spect = !(Array.isArray(m.slots) && m.slots.indexOf(S.me) >= 0);
    vue.arene(ar);
    vue.moi = S.me;
    prepPrediction(ar);
    $('spect').hidden = !S.spect;
    show('jeu');
    var A = AL.ARENES[ar];
    vue.annonces.push({ t: 'Manche ' + m.n + ' · ' + A.nom, life: 0, max: 110, col: '#fff' });
    vue.annonces.push({ t: A.twist, life: -110, max: 110, col: '#ffd23f' });
  }
  function onFin(m) {
    var g = entier(m.g, -1, MAX_J - 1, -1), j = joueur(g);
    if (m.sc && typeof m.sc === 'object') for (var k in m.sc) S.scores[k] = entier(m.sc[k], 0, 99, 0);
    vue.scores = S.scores;
    var col = j ? M.COULEURS[j.c] : '#fff';
    if (j) {
      vue.banniere = { texte: (m.fin ? '🏆 ' : '') + j.nom + (m.fin ? ' remporte la partie !' : ' gagne la manche !'), sous: m.fin ? 'Champion·ne des Allumés' : (g === S.me ? 'Bien joué, dernier debout 💪' : 'Score : ' + (S.scores[g] || 0) + ' / ' + S.reglages.manches), col: col, t: 0 };
      vue.confettis(m.fin ? 160 : 70, [col, '#ffd23f', '#fff', '#ff4d6d']);
    } else vue.banniere = { texte: 'Égalité !', sous: 'Tout le monde est K.O. 💀 personne ne marque', col: '#fff', t: 0 };
    Son.jouer(m.fin ? 'victoire' : 'manche');
  }
  function onPodium(m) {
    S.phase = 'podium';
    var cl = (Array.isArray(m.cl) ? m.cl : []).slice(0, 12).map(function (j) { return { s: entier(j.s, -1, 9, -1), nom: nettoieNom(j.nom) || '?', c: entier(j.c, 0, NB_COUL - 1, 0), h: entier(j.h, 0, NB_CHAP - 1, 0), sc: entier(j.sc, 0, 99, 0), k: entier(j.k, 0, 9999, 0) }; });
    S.podium = cl;
    show('podium');
    $('podium-titre').textContent = cl.length ? '🏆 ' + cl[0].nom + ' est champion·ne !' : '🏆 Fin de partie';
    var ol = $('classement'); ol.textContent = '';
    cl.forEach(function (j, i) {
      var li = el('li');
      li.appendChild(el('span', 'rang', ['🥇', '🥈', '🥉'][i] || String(i + 1)));
      var p = el('span', 'pastille'); p.style.background = M.COULEURS[j.c]; li.appendChild(p);
      li.appendChild(el('span', 'nom', j.nom));
      li.appendChild(el('small', '', j.sc + ' manche' + (j.sc > 1 ? 's' : '') + ' · ' + j.k + ' K.O.'));
      ol.appendChild(li);
    });
    $('btn-rejouer').hidden = !S.hote; $('attente-rejouer').hidden = S.hote;
    Son.jouer('victoire');
  }
  function dessinePodium(dt) {
    if (S.ecran !== 'podium' || !S.podium) return;
    var c = $('podium-cv'), g = c.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height);
    var places = [[260, 150, 70], [150, 175, 45], [370, 190, 30]];
    S.podium.slice(0, 3).forEach(function (j, i) {
      var pl = places[i];
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillStyle = ['#ffd23f', '#c9cbd6', '#ff8c42'][i]; g.fillRect(pl[0] - 48, pl[1], 96, 220 - pl[1]);
      g.fillStyle = '#0d0718'; g.font = '900 26px sans-serif'; g.textAlign = 'center'; g.fillText(String(i + 1), pl[0], pl[1] + 30);
      g.setTransform(1.6, 0, 0, 1.6, 0, 0);
      var p = persoBase(pl[0] / 1.6, pl[1] / 1.6); p.aim = -1.2;
      if (i === 0) { p.y -= Math.abs(Math.sin(atelier.t * 4)) * 8; p.sol = false; p.vy = -10; }
      atelier.portrait(g, p, { c: j.c, h: j.h, nom: '' }, 'po' + i);
    });
    atelier.avance(dt);
  }

  /* ---------- salon ---------- */
  function entrerLobby() {
    vue.banniere = null;
    show('lobby');
    $('lobby-code').textContent = S.solo ? 'SOLO' : S.code;
    $('lbl-code').textContent = S.solo ? 'Mode entraînement' : 'Code de la salle';
    $('btns-partage').hidden = S.solo;
    $('btn-partager').hidden = S.solo || !navigator.share;
    $('qr-boite').hidden = true;
    Son.jouer('manche');
  }
  function initLobby() {
    AL.ARENES.forEach(function (a, i) { $('r-arene').appendChild(new Option(a.nom, i)); });
    function envoieReglages() { send({ t: 'settings', r: { manches: +$('r-manches').value, objets: +$('r-objets').value, arene: +$('r-arene').value, niveau: +$('r-niveau').value } }); Son.jouer('ui'); }
    ['r-manches', 'r-objets', 'r-arene', 'r-niveau'].forEach(function (id) { $(id).onchange = envoieReglages; });
    $('btn-lancer').onclick = function () { send({ t: 'start' }); };
    $('btn-bot-plus').onclick = function () { send({ t: 'bot+' }); Son.jouer('joueur'); };
    $('btn-bot-moins').onclick = function () { send({ t: 'bot-' }); Son.jouer('ui'); };
    $('btn-copier').onclick = function () {
      var u = lienSalle();
      if (navigator.clipboard) navigator.clipboard.writeText(u).then(function () { toast('Lien copié ! Envoie-le à tes potes 📋'); }, function () { window.prompt('Copie ce lien :', u); });
      else window.prompt('Copie ce lien :', u);
    };
    $('btn-partager').onclick = function () { navigator.share({ title: 'Les Allumés', text: 'Viens te battre ! Arène ' + S.code, url: lienSalle() }).catch(function () {}); };
    $('btn-qr').onclick = function () { var b = $('qr-boite'); b.hidden = !b.hidden; if (!b.hidden) AL.drawQR($('qr'), lienSalle(), 6); };
    $('btn-quitter-lobby').onclick = quitter;
    $('btn-quitter-fin').onclick = quitter;
    $('btn-rejouer').onclick = function () { send({ t: 'rejouer' }); };
    construitPerso($('palette2'), $('chapeaux2'), function () { send({ t: 'profil', nom: prof.nom, c: prof.c, h: prof.h }); });
  }
  function quitter() {
    if (S.role === 'hote' && !S.solo && H && H.joueurs.some(function (j) { return !j.bot && j.id !== 'local'; }) && !window.confirm('Fermer l\'arène pour tout le monde ?')) return;
    S.fini = true;
    if (H && !S.solo) H.bye();
    try { sessionStorage.removeItem('allumes-jeton-' + S.code); } catch (e) { /* */ }
    setTimeout(function () { try { if (link) link.close(); if (net && net.destroy) net.destroy(); } catch (e) { /* */ } location.href = location.pathname; }, 150);
  }
  function renderLobby() {
    var ul = $('lobby-joueurs'); ul.textContent = '';
    var pris = {};
    var vus = S.liste.filter(function (j) { return j.s >= 0 || j.on; });
    vus.forEach(function (j) {
      if (j.s !== S.me) pris[j.c] = true;
      var li = el('li', 'joueur' + (j.on ? '' : ' absent') + (j.s === S.me ? ' moi' : ''));
      var c = el('canvas'); c.width = 80; c.height = 80; li.appendChild(c);
      portrait(c, j.c, j.h, 'l' + j.s);
      li.appendChild(el('span', 'nom', j.nom));
      if (j.hote) li.appendChild(el('span', 'badge', '👑 hôte'));
      if (j.bot) li.appendChild(el('span', 'badge bot', 'bot'));
      if (j.s === S.me) li.appendChild(el('span', 'badge toi', 'toi'));
      if (S.hote && j.s !== S.me && j.s >= 0) {
        var k = el('button', 'kick', '✖'); k.title = 'Retirer ' + j.nom; k.setAttribute('aria-label', 'Retirer ' + j.nom);
        k.onclick = function () { if (j.bot || window.confirm('Exclure ' + j.nom + ' de l\'arène ?')) send({ t: 'kick', s: j.s }); };
        li.appendChild(k);
      }
      ul.appendChild(li);
    });
    $('lobby-compte').textContent = vus.filter(function (j) { return j.s >= 0; }).length;
    var moi = joueur(S.me);
    if (moi) { prof.c = moi.c; prof.h = moi.h; }
    majPerso($('palette2'), $('chapeaux2'), pris);
    var r = S.reglages;
    $('r-manches').value = r.manches; $('r-objets').value = r.objets; $('r-arene').value = r.arene; $('r-niveau').value = r.niveau;
    ['r-manches', 'r-objets', 'r-arene', 'r-niveau'].forEach(function (id) { $(id).disabled = !S.hote; });
    $('reglages-qui').textContent = S.hote ? '(c\'est toi qui décides)' : '(l\'hôte décide)';
    $('bots-btns').hidden = !S.hote;
    $('btn-lancer').hidden = !S.hote; $('attente-hote').hidden = S.hote;
    $('reglages-resume').textContent = 'Premier à ' + r.manches + ' manche' + (r.manches > 1 ? 's' : '') + ' · ' + ['sans objets', 'objets normaux', 'pluie de caisses'][r.objets] + ' · ' + (r.arene < 0 ? 'arènes en rotation' : AL.ARENES[r.arene].nom) + '.';
  }

  /* ---------- jeu : boutons ---------- */
  $('jb-quitter').onclick = function () { if (window.confirm('Quitter la partie ?')) quitter(); };
  function majSon() { var t = Son.actif ? '🔊' : '🔇'; $('btn-son').textContent = t; $('jb-son').textContent = t; }
  $('btn-son').onclick = $('jb-son').onclick = function () { Son.init(); Son.basculer(); majSon(); };
  $('jb-plein').onclick = pleinEcran;
  function pleinEcran() {
    var d = document.documentElement;
    if (document.fullscreenElement) { document.exitFullscreen().catch(function () {}); return; }
    if (d.requestFullscreen) d.requestFullscreen().then(function () {
      if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(function () {});
    }).catch(function () {});
  }
  $('btn-aide').onclick = $('btn-aide2').onclick = function () { $('aide').showModal(); };
  $('aide-fermer').onclick = function () { $('aide').close(); };
  window.addEventListener('resize', function () { if (S.ecran === 'jeu') vue.taille(); });
  ['pointerdown', 'keydown', 'touchstart'].forEach(function (t) { window.addEventListener(t, function () { Son.init(); }, { passive: true }); });
  $('jeu').addEventListener('touchstart', function () { if (estTactile && !document.fullscreenElement && !S.pleinTente) { S.pleinTente = true; pleinEcran(); } }, { passive: true });

  /* ---------- boucle d'affichage ---------- */
  var dernier = performance.now(), accC = 0;
  function boucle(now) {
    var dt = Math.min(0.1, (now - dernier) / 1000); dernier = now;
    if (S.role === 'invite') {
      accC += dt; var n = 0;
      while (accC >= M.DT && n < 6) { accC -= M.DT; tickClient(); n++; }
      if (n >= 6) accC = 0;
    }
    if (S.ecran === 'jeu') vue.frame(dt);
    else if (S.ecran === 'accueil') dessineApercu(dt);
    else if (S.ecran === 'podium') dessinePodium(dt);
    requestAnimationFrame(boucle);
  }

  /* ---------- démarrage ---------- */
  initAccueil(); initLobby(); majSon();
  show('accueil');
  var salle = (Q.get('salle') || '').toUpperCase();
  if (Q.get('solo') === '1') { if (!prof.nom) prof.nom = 'Toi'; solo(); }
  else if (Net.validCode(salle)) {
    S.lienCode = salle;
    var dejaJeton = false; try { dejaJeton = !!sessionStorage.getItem('allumes-jeton-' + salle); } catch (e) { /* */ }
    if (dejaJeton && prof.nom) rejoindre(salle);
    else { $('bloc-rejoindre-lien').hidden = false; $('bloc-actions').hidden = true; $('code-invit').textContent = salle; }
  } else if (Q.get('hote') === '1' && prof.nom) creer();
  requestAnimationFrame(boucle);
})();
