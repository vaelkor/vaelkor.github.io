/* Les Allumés — interface, salon, hôte (simulation autoritaire) et invité (interpolation + prédiction),
 * cosmétiques, statistiques et succès locaux. Tout texte venant d'un joueur passe par textContent ou fillText. */
(function () {
  'use strict';
  var AL = window.AL, M = AL.M, Son = AL.Son, Net = AL.Net;
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }
  var Q = new URLSearchParams(location.search);
  var AUTO = Q.get('auto') === '1';
  var NB_COUL = M.COULEURS.length, NB_CHAP = M.CHAPEAUX.length, NB_VIS = M.VISAGES.length, NB_TRAI = M.TRAINEES.length, MAX_J = 8;

  function nettoieNom(s) { return String(s || '').replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 14); }
  function entier(v, a, b, d) { v = Number(v); return Number.isInteger(v) && v >= a && v <= b ? v : d; }
  function lit(cle, def) { try { var v = JSON.parse(localStorage.getItem(cle) || 'null'); return v && typeof v === 'object' ? v : def; } catch (e) { return def; } }
  function ecrit(cle, v) { try { localStorage.setItem(cle, JSON.stringify(v)); } catch (e) { /* */ } }

  /* ======================================================================
   *  STATISTIQUES, SUCCÈS ET DÉBLOCAGES (stockés sur cet appareil)
   * ====================================================================== */
  var ST = lit('allumes-stats', {});
  ['parties', 'victoires', 'manches', 'ko', 'morts', 'chutes', 'parades', 'projections', 'combos', 'buts', 'glissades', 'roi', 'gungame', 'survie', 'emotes', 'temps'].forEach(function (k) { ST[k] = entier(ST[k], 0, 1e9, 0); });
  ST.arenes = Array.isArray(ST.arenes) ? ST.arenes.filter(function (a) { return typeof a === 'string'; }).slice(0, 30) : [];
  ST.armes = ST.armes && typeof ST.armes === 'object' ? ST.armes : {};
  ST.succes = Array.isArray(ST.succes) ? ST.succes.filter(function (a) { return typeof a === 'string'; }) : [];
  var SUCCES = [
    { id: 'premier_ko', nom: 'Premier K.O.', desc: 'Mettre quelqu\'un K.O.', ok: function () { return ST.ko >= 1; }, gain: ['h', 10] },
    { id: 'emote', nom: 'Frimeur', desc: 'Faire une emote en pleine baston', ok: function () { return ST.emotes >= 1; }, gain: ['h', 15] },
    { id: 'parade', nom: 'Parade parfaite', desc: 'Parer un coup au bon moment', ok: function () { return ST.parades >= 1; }, gain: ['f', 3] },
    { id: 'projection', nom: 'Voltige !', desc: 'Attraper quelqu\'un et le projeter', ok: function () { return ST.projections >= 1; }, gain: ['h', 12] },
    { id: 'combo', nom: 'Combo x3', desc: 'Enchaîner trois coups de poing', ok: function () { return ST.combos >= 1; }, gain: ['t', 4] },
    { id: 'banane', nom: 'Peau de banane', desc: 'Faire glisser un adversaire', ok: function () { return ST.glissades >= 1; }, gain: ['h', 13] },
    { id: 'victoire', nom: 'Champion·ne', desc: 'Gagner une partie', ok: function () { return ST.victoires >= 1; }, gain: ['t', 2] },
    { id: 'but', nom: 'Buteur', desc: 'Marquer un but en mode football', ok: function () { return ST.buts >= 1; }, gain: ['f', 7] },
    { id: 'roi', nom: 'Roi de la colline', desc: 'Gagner une manche du Roi de la colline', ok: function () { return ST.roi >= 1; }, gain: ['h', 14] },
    { id: 'gungame', nom: 'Arsenal complet', desc: 'Finir un Gun Game en premier', ok: function () { return ST.gungame >= 1; }, gain: ['t', 5] },
    { id: 'survie', nom: 'Sur le fil', desc: 'Gagner une manche avec 10 PV ou moins', ok: function () { return ST.survie >= 1; }, gain: ['f', 5] },
    { id: 'chute', nom: 'Maladroit·e', desc: 'Tomber 10 fois dans le vide', ok: function () { return ST.chutes >= 10; }, gain: ['f', 6] },
    { id: 'parades_20', nom: 'Mur vivant', desc: 'Réussir 20 parades', ok: function () { return ST.parades >= 20; }, gain: ['f', 4] },
    { id: 'ko_50', nom: 'Bagarreur confirmé', desc: '50 K.O.', ok: function () { return ST.ko >= 50; }, gain: ['h', 11] },
    { id: 'arenes', nom: 'Globe-trotteur', desc: 'Jouer dans toutes les arènes de combat', ok: function () { return ST.arenes.length >= AL.ARENES_JEU.length; }, gain: ['t', 6] },
    { id: 'victoires_10', nom: 'Légende des Allumés', desc: 'Gagner 10 parties', ok: function () { return ST.victoires >= 10; }, gain: ['t', 3] },
    { id: 'parties_20', nom: 'Habitué·e', desc: 'Jouer 20 parties', ok: function () { return ST.parties >= 20; }, gain: ['h', 16] },
    { id: 'manches_25', nom: 'Increvable', desc: 'Gagner 25 manches', ok: function () { return ST.manches >= 25; }, gain: ['h', 17] }
  ];
  function debloque(type, idx) {
    if (Q.get('tout') === '1') return true;
    if (type === 'h' && idx < 10) return true;
    if (type === 'f' && idx < 3) return true;
    if (type === 't' && idx < 2) return true;
    if (type === 'c') return true;
    for (var i = 0; i < SUCCES.length; i++) { var s = SUCCES[i]; if (s.gain[0] === type && s.gain[1] === idx) return ST.succes.indexOf(s.id) >= 0; }
    return true;
  }
  function succesPour(type, idx) { for (var i = 0; i < SUCCES.length; i++) if (SUCCES[i].gain[0] === type && SUCCES[i].gain[1] === idx) return SUCCES[i]; return null; }
  var sauveT = 0;
  function majStats() {
    SUCCES.forEach(function (s) {
      if (ST.succes.indexOf(s.id) < 0 && s.ok()) {
        ST.succes.push(s.id);
        var g = s.gain, nomG = g[0] === 'h' ? 'chapeau « ' + M.NOMS_CHAP[g[1]] + ' »' : g[0] === 'f' ? 'visage « ' + M.NOMS_VIS[g[1]] + ' »' : 'traînée « ' + M.NOMS_TRAI[g[1]] + ' »';
        toast('🏆 Succès : ' + s.nom + ' — ' + nomG + ' débloqué !', 'or');
        Son.jouer('succes');
      }
    });
    clearTimeout(sauveT); sauveT = setTimeout(function () { ecrit('allumes-stats', ST); }, 400);
  }

  /* ---------- profil local ---------- */
  var prof = { nom: '', c: Math.floor(Math.random() * 12), h: Math.floor(Math.random() * 10), f: 0, t: 0 };
  (function () {
    var pj = lit('allumes-profil', null);
    if (pj) { prof.nom = nettoieNom(pj.nom); prof.c = entier(pj.c, 0, NB_COUL - 1, prof.c); prof.h = entier(pj.h, 0, NB_CHAP - 1, prof.h); prof.f = entier(pj.f, 0, NB_VIS - 1, 0); prof.t = entier(pj.t, 0, NB_TRAI - 1, 0); }
    if (!debloque('h', prof.h)) prof.h = 0; if (!debloque('f', prof.f)) prof.f = 0; if (!debloque('t', prof.t)) prof.t = 0;
  })();
  if (Q.get('nom')) prof.nom = nettoieNom(Q.get('nom'));
  if (Q.get('c')) prof.c = entier(+Q.get('c'), 0, NB_COUL - 1, prof.c);
  function saveProf() { ecrit('allumes-profil', prof); }

  /* ---------- réglages tactiles ---------- */
  var TAC = lit('allumes-tactile', {});
  TAC = { taille: Math.max(0.7, Math.min(1.5, +TAC.taille || 1)), opacite: Math.max(0.3, Math.min(1, +TAC.opacite || 0.85)), gaucher: !!TAC.gaucher, vibrations: TAC.vibrations !== false };

  /* ---------- état client ---------- */
  var S = { role: null, code: null, me: -1, hote: false, liste: [], reglages: { manches: 5, objets: 1, arene: -1, niveau: 1, mode: 'classique', ff: false, armeU: '' }, phase: 'accueil', ecran: 'accueil',
    ar: -1, spect: false, fini: false, dejaConnecte: false, byeRecu: false, tentatives: 0, vu: 0, scores: {}, solo: false, dernierSnap: null, recuA: 0, mancheN: 0 };
  var link = null, net = null, H = null;
  var cv = $('cv');
  var vue = AL.creerVue(cv);
  var atelier = AL.creerVue(document.createElement('canvas'));
  var ctrl = AL.creerControles({ canvas: cv, zoneTactile: $('tactile'), posMoi: function () { return vue.posMoi ? vue.versEcran(vue.posMoi[0], vue.posMoi[1]) : null; } });
  ctrl.vibrations = TAC.vibrations;
  window.__al = { S: S, H: function () { return H; }, vue: vue, P: null, ST: ST };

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
    setTimeout(function () { d.classList.add('out'); }, type === 'or' ? 3800 : 2600);
    setTimeout(function () { d.remove(); }, type === 'or' ? 4300 : 3100);
  }
  var estTactile = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
  function majTactile() {
    var t = $('tactile');
    t.hidden = !(estTactile || Q.get('tactile') === '1') || S.spect;
    t.style.setProperty('--tb', TAC.taille); t.style.setProperty('--op', TAC.opacite);
    t.classList.toggle('gaucher', TAC.gaucher);
    $('jb-reglages').hidden = !(estTactile || Q.get('tactile') === '1');
  }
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
  function infoProf() { return { nom: prof.nom, c: prof.c, h: prof.h, f: prof.f, t: prof.t }; }

  /* ---------- portraits ---------- */
  function persoBase(x, y) { return { x: x, y: y, vx: 0, vy: 0, sol: true, vivant: true, face: 1, glisse: false, pousse: false, stun: 0, sauts: 1, charge: false, invu: false, bras: 0, hp: 100, w: '', am: 0, aim: 0, frappe: 0, swing: 0, jet: 0, bou: 0, mur: 0, emote: -1, saisiPar: -1, taille: 0, gel: 0, glissade: 0 }; }
  function portrait(canvas, j, cle) {
    var g = canvas.getContext('2d'), w = canvas.width, hh = canvas.height;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, hh);
    var s = hh / 50;
    var p = persoBase(0, 58); p.aim = 0.15;
    g.setTransform(s * 0.82, 0, 0, s * 0.82, w / 2, hh * 0.06);
    atelier.portrait(g, p, { c: j.c, h: j.h, f: j.f || 0, t: 0, nom: '' }, cle);
  }
  function teteMini(canvas, type, idx) {
    var g = canvas.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height);
    var s = canvas.width / 28, col = M.COULEURS[prof.c];
    if (type === 't') {
      g.setTransform(s, 0, 0, s, canvas.width / 2, canvas.height / 2);
      var t = M.TRAINEES[idx];
      g.font = '900 13px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = '#fff'; g.fillText({ aucune: '∅', bulles: '○', etincelles: '✦', arcenciel: '🌈', flammes: '🔥', etoiles: '★', notes: '♪' }[t] || '?', 0, 1);
      return;
    }
    g.setTransform(s, 0, 0, s, canvas.width / 2, canvas.height * 0.62);
    g.fillStyle = col; g.strokeStyle = '#0b0614'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 9, 0, Math.PI * 2); g.fill(); g.stroke();
    atelier.dessineVisage(g, type === 'f' ? idx : prof.f, 0, 0, 1, 0.1, false, false);
    atelier.dessineChapeau(g, type === 'h' ? idx : 0, 0, 0, 1, col);
  }

  /* ---------- personnalisation (accueil + salon) ---------- */
  function construitPerso(conteneur, onChange) {
    conteneur.textContent = '';
    var pal = el('div', 'palette'); conteneur.appendChild(pal);
    M.COULEURS.forEach(function (col, i) {
      var b = el('button'); b.style.setProperty('--c', col); b.title = M.NOMS_COUL[i]; b.setAttribute('aria-label', 'Couleur ' + M.NOMS_COUL[i]);
      b.onclick = function () { if (b.classList.contains('pris')) { toast('Couleur déjà prise 🎨', 'err'); return; } prof.c = i; saveProf(); Son.jouer('ui'); onChange(); };
      pal.appendChild(b);
    });
    [['h', NB_CHAP, M.NOMS_CHAP, 'Chapeau'], ['f', NB_VIS, M.NOMS_VIS, 'Visage'], ['t', NB_TRAI, M.NOMS_TRAI, 'Traînée']].forEach(function (d) {
      conteneur.appendChild(el('span', 'lbl-mini', d[3] + 's'));
      var l = el('div', 'chapeaux'); l.setAttribute('data-type', d[0]); conteneur.appendChild(l);
      for (var i = 0; i < d[1]; i++) (function (i) {
        var b = el('button'); b.title = d[2][i]; b.setAttribute('aria-label', d[3] + ' : ' + d[2][i]);
        var c = el('canvas'); c.width = 88; c.height = 88; b.appendChild(c);
        b.onclick = function () {
          if (!debloque(d[0], i)) { var s = succesPour(d[0], i); toast('🔒 À débloquer : ' + (s ? s.nom + ' — ' + s.desc : '?'), 'err'); return; }
          prof[d[0]] = i; saveProf(); Son.jouer('ui'); onChange();
        };
        l.appendChild(b);
      })(i);
    });
  }
  function majPerso(conteneur, pris) {
    var pal = conteneur.querySelector('.palette');
    Array.prototype.forEach.call(pal.children, function (b, i) { b.classList.toggle('choisi', i === prof.c); b.classList.toggle('pris', !!(pris && pris[i])); });
    Array.prototype.forEach.call(conteneur.querySelectorAll('.chapeaux'), function (l) {
      var type = l.getAttribute('data-type');
      Array.prototype.forEach.call(l.children, function (b, i) {
        b.classList.toggle('choisi', i === prof[type]);
        var lock = !debloque(type, i); b.classList.toggle('verrou', lock);
        teteMini(b.firstChild, type, i);
      });
    });
  }
  function initAccueil() {
    $('in-nom').value = prof.nom;
    $('in-nom').oninput = function () { prof.nom = nettoieNom(this.value); saveProf(); };
    construitPerso($('perso'), function () { majPerso($('perso')); });
    majPerso($('perso'));
    $('btn-hasard').onclick = function () {
      prof.c = Math.floor(Math.random() * NB_COUL);
      do { prof.h = Math.floor(Math.random() * NB_CHAP); } while (!debloque('h', prof.h));
      do { prof.f = Math.floor(Math.random() * NB_VIS); } while (!debloque('f', prof.f));
      saveProf(); majPerso($('perso')); Son.jouer('joueur');
    };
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
    $('btn-succes').onclick = ouvreSucces;
    $('succes-fermer').onclick = function () { $('dlg-succes').close(); };
  }
  function ouvreSucces() {
    var ul = $('liste-succes'); ul.textContent = '';
    SUCCES.forEach(function (s) {
      var ok = ST.succes.indexOf(s.id) >= 0, li = el('li', ok ? 'ok' : '');
      li.appendChild(el('span', 'ico', ok ? '🏆' : '🔒'));
      var t = el('span', 'txt'); t.appendChild(el('b', '', s.nom)); t.appendChild(el('small', '', s.desc));
      var g = s.gain; t.appendChild(el('small', 'gain', 'Récompense : ' + (g[0] === 'h' ? M.NOMS_CHAP[g[1]] : g[0] === 'f' ? 'visage ' + M.NOMS_VIS[g[1]] : 'traînée ' + M.NOMS_TRAI[g[1]])));
      li.appendChild(t); ul.appendChild(li);
    });
    var st = $('liste-stats'); st.textContent = '';
    var fav = Object.keys(ST.armes).sort(function (a, b) { return ST.armes[b] - ST.armes[a]; })[0];
    [['Parties jouées', ST.parties], ['Parties gagnées', ST.victoires], ['Manches gagnées', ST.manches], ['K.O.', ST.ko], ['Fois K.O.', ST.morts], ['Chutes dans le vide', ST.chutes], ['Parades', ST.parades], ['Projections', ST.projections], ['Combos', ST.combos], ['Buts', ST.buts],
      ['Arme préférée', fav && M.ARMES[fav] ? M.ARMES[fav].nom : '—'], ['Temps de baston', Math.floor(ST.temps / 60) + ' min']].forEach(function (r) {
      var li = el('li'); li.appendChild(el('span', '', r[0])); li.appendChild(el('b', '', String(r[1]))); st.appendChild(li);
    });
    $('succes-compte').textContent = ST.succes.length + ' / ' + SUCCES.length;
    $('dlg-succes').showModal();
  }
  function nomOk() {
    if (!nettoieNom(prof.nom)) { toast('Choisis un pseudo d\'abord 😉', 'err'); $('in-nom').focus(); $('in-nom').classList.add('secoue'); setTimeout(function () { $('in-nom').classList.remove('secoue'); }, 500); return false; }
    return true;
  }
  var apercuT = 0, apercuArmes = ['', 'katana', 'minigun', 'tronconneuse', 'bazooka', 'grappin', 'marteau', 'gel', 'lasso', 'teleporteur'];
  function dessineApercu(dt) {
    var c = $('apercu'); if (!c || S.ecran !== 'accueil') return;
    apercuT += dt;
    var g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height);
    g.fillStyle = 'rgba(255,140,66,.25)'; g.fillRect(30, 172, 300, 6);
    g.setTransform(1.5, 0, 0, 1.5, 0, 0);
    var cyc = apercuT % 2.4, w = apercuArmes[Math.floor(apercuT / 2.4) % apercuArmes.length];
    var p = persoBase(80, 115); p.w = w; p.aim = -0.1; p.scie = w === 'tronconneuse' && cyc > 1;
    if (!w && cyc > 1.2 && cyc < 1.47) { p.frappe = 16 - Math.floor((cyc - 1.2) / 0.27 * 16); }
    if ((w === 'katana' || w === 'marteau') && cyc > 1.0) { var n = w === 'katana' ? 16 : 30; p.swing = Math.max(0, n - Math.floor((cyc - 1.0) * 60)); }
    if (cyc > 2.0) p.emote = 5;
    atelier.portrait(g, p, { c: prof.c, h: prof.h, f: prof.f, t: 0, nom: '' }, 'apA');
    var r = persoBase(160, 115); r.face = -1; r.aim = Math.PI;
    var choc = cyc > 1.25 && cyc < 1.6 ? 1 : 0; r.x += choc * 6; r.stun = choc ? 20 : 0; r.garde = cyc > 0.9 && cyc < 1.2;
    atelier.portrait(g, r, { c: (prof.c + 5) % NB_COUL, h: (prof.h + 3) % 10, f: 1, t: 0, nom: '' }, 'apB');
    atelier.avance(dt);
  }

  /* ======================================================================
   *  HÔTE : salle, simulation et diffusion
   * ====================================================================== */
  function nettoieReglages(r, base) {
    r = r || {};
    var o = {};
    for (var k in base) o[k] = base[k];
    if (r.manches !== undefined) o.manches = entier(+r.manches, 1, 10, o.manches);
    if (r.objets !== undefined) o.objets = entier(+r.objets, 0, 2, o.objets);
    if (r.arene !== undefined) o.arene = entier(+r.arene, -1, AL.ARENES.length - 1, o.arene);
    if (r.niveau !== undefined) o.niveau = entier(+r.niveau, 0, 2, o.niveau);
    if (r.mode !== undefined && M.MODES[r.mode]) o.mode = r.mode;
    if (r.ff !== undefined) o.ff = !!r.ff;
    if (r.armeU !== undefined) o.armeU = M.ARMES[r.armeU] ? r.armeU : '';
    if (o.arene >= 0 && AL.ARENES[o.arene].foot) o.arene = -1;
    return o;
  }
  function creerHote(opts) {
    var h = { joueurs: [], reglages: { manches: 5, objets: 1, arene: -1, niveau: 1, mode: 'classique', ff: false, armeU: '' }, phase: 'lobby', monde: null, manche: 0, inputs: {}, attente: [], ordre: [], nbots: 0, finFaite: false, interT: null };
    var qr = {};
    ['arene', 'manches', 'objets', 'niveau', 'mode', 'ff', 'armeU'].forEach(function (k) { if (Q.get(k) !== null) qr[k] = k === 'mode' || k === 'armeU' ? Q.get(k) : k === 'ff' ? Q.get(k) === '1' : +Q.get(k); });
    h.reglages = nettoieReglages(qr, h.reglages);
    function parId(id) { for (var i = 0; i < h.joueurs.length; i++) if (h.joueurs[i].id === id) return h.joueurs[i]; return null; }
    function slotLibre() { for (var s = 0; s < MAX_J; s++) if (!h.joueurs.some(function (j) { return j.slot === s; })) return s; return -1; }
    function couleurLibre(voulu, sauf) {
      var prises = h.joueurs.filter(function (j) { return j !== sauf; }).map(function (j) { return j.c; });
      if (prises.indexOf(voulu) < 0) return voulu;
      for (var i = 1; i < NB_COUL; i++) { var c = (voulu + i) % NB_COUL; if (prises.indexOf(c) < 0) return c; }
      return voulu;
    }
    function equipeLibre() {
      var n = [0, 0]; h.joueurs.forEach(function (j) { if (j.slot >= 0) n[j.eq === 1 ? 1 : 0]++; });
      return n[1] < n[0] ? 1 : 0;
    }
    function envoi(j, o) {
      if (j.bot) return;
      if (j.id === 'local') { recevoir(o); return; }
      if (j.on) opts.send(j.id, JSON.stringify(o));
    }
    function diffuse(o, sansLocal, rapide) {
      var str = null;
      h.joueurs.forEach(function (j) {
        if (j.bot || !j.on) return;
        if (j.id === 'local') { if (!sansLocal) recevoir(o); return; }
        if (str === null) str = JSON.stringify(o);
        if (rapide) opts.sendU(j.id, str); else opts.send(j.id, str);
      });
    }
    function etat() {
      return { t: 'etat', ph: h.phase, r: h.reglages, man: h.manche,
        liste: h.joueurs.map(function (j) { return { s: j.slot, nom: j.nom, c: j.c, h: j.h, f: j.f, tr: j.t, eq: j.eq, bot: !!j.bot, on: !!j.on, hote: j.id === 'local', spec: !!j.spec, sc: j.score, k: j.kills }; }) };
    }
    h.diffuseEtat = function () { diffuse(etat()); };
    h.onConnect = function () { /* on attend « hello » */ };
    h.onClose = function (id) {
      var j = parId(id); if (!j) return;
      j.on = false;
      if (h.phase === 'lobby') h.joueurs.splice(h.joueurs.indexOf(j), 1);
      else toast(j.nom + ' a perdu la connexion 📡');
      h.diffuseEtat();
    };
    h.onData = function (id, str) {
      var m;
      if (typeof str === 'string') { if (str.length > 4000) return; try { m = JSON.parse(str); } catch (e) { return; } } else m = str;
      if (!m || typeof m.t !== 'string') return;
      var j = parId(id), local = id === 'local';
      switch (m.t) {
        case 'hello': return hello(id, m);
        case 'i':
          if (j && j.slot >= 0 && !j.spec) {
            var sq = m.sq | 0;
            if (sq && j.dernierSq && sq <= j.dernierSq && j.dernierSq - sq < 30000) return;   // paquet en retard (canal non ordonné)
            j.dernierSq = sq;
            h.inputs[j.slot] = AL.decodeInp(m);
          }
          return;
        case 'profil':
          if (!j || h.phase !== 'lobby') return;
          var n = nettoieNom(m.nom); if (n) j.nom = n;
          j.c = couleurLibre(entier(m.c, 0, NB_COUL - 1, j.c), j);
          j.h = entier(m.h, 0, NB_CHAP - 1, j.h); j.f = entier(m.f, 0, NB_VIS - 1, j.f || 0); j.t = entier(m.tr, 0, NB_TRAI - 1, j.t || 0);
          h.diffuseEtat(); return;
        case 'pong': return;
      }
      if (!local) return;
      switch (m.t) {
        case 'settings':
          h.reglages = nettoieReglages(m.r, h.reglages);
          h.diffuseEtat(); break;
        case 'bot+': ajouteBot(); break;
        case 'bot-':
          for (var i = h.joueurs.length - 1; i >= 0; i--) if (h.joueurs[i].bot) { h.joueurs.splice(i, 1); break; }
          h.diffuseEtat(); break;
        case 'equipe':
          h.joueurs.forEach(function (x) { if (x.slot === m.s) x.eq = x.eq === 1 ? 0 : 1; });
          h.diffuseEtat(); break;
        case 'melange':
          var ps = h.joueurs.filter(function (x) { return x.slot >= 0; });
          for (i = ps.length - 1; i > 0; i--) { var k = Math.floor(Math.random() * (i + 1)), t = ps[i]; ps[i] = ps[k]; ps[k] = t; }
          ps.forEach(function (x, i2) { x.eq = i2 % 2; });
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
        j.id = id; j.on = true; j.dernierSq = 0;
      } else {
        var humains = h.joueurs.filter(function (x) { return !x.bot; }).length;
        var slot = slotLibre();
        if (slot < 0 && h.phase === 'lobby') {
          for (var i = h.joueurs.length - 1; i >= 0; i--) if (h.joueurs[i].bot) { h.joueurs.splice(i, 1); break; }
          slot = slotLibre();
        }
        if (slot < 0 && humains >= 12) { opts.send(id, JSON.stringify({ t: 'err', code: 'pleine' })); setTimeout(function () { opts.close(id); }, 300); return; }
        j = { id: id, slot: slot, nom: nettoieNom(m.nom) || 'Bagarreur', c: 0, h: entier(m.h, 0, NB_CHAP - 1, 0), f: entier(m.f, 0, NB_VIS - 1, 0), t: entier(m.tr, 0, NB_TRAI - 1, 0),
          bot: false, on: true, jeton: jeton, score: 0, kills: 0, spec: h.phase !== 'lobby', eq: equipeLibre() };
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
      var j = { id: 'bot' + h.nbots, slot: slot, nom: noms[Math.floor(Math.random() * noms.length)] || 'Bot ' + h.nbots, c: 0, h: Math.floor(Math.random() * NB_CHAP), f: Math.floor(Math.random() * NB_VIS), t: Math.floor(Math.random() * NB_TRAI),
        bot: true, on: true, score: 0, kills: 0, spec: h.phase !== 'lobby', mem: {}, eq: equipeLibre() };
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
      return { t: 'manche', ar: h.monde.ar, n: h.manche, mode: h.monde.mode, au: h.monde.armeUnique, slots: h.monde.joueurs.map(function (p) { return p.slot; }) };
    }
    function nouvelleManche() {
      clearTimeout(h.interT);
      h.joueurs.forEach(function (j) { if (j.slot >= 0) j.spec = false; j.mem = {}; j.dernierSq = 0; });
      var ps = participants();
      if (ps.length < 2) { h.phase = 'lobby'; h.monde = null; h.diffuseEtat(); diffuse({ t: 'toast', m: 'Plus assez de bagarreurs, retour au salon.' }); return; }
      var r = h.reglages, mode = r.mode;
      // équipes : on s'assure que les deux camps existent
      if (M.MODES[mode].equipes) {
        var n = [0, 0]; ps.forEach(function (j) { n[j.eq === 1 ? 1 : 0]++; });
        if (!n[0] || !n[1]) ps.forEach(function (j, i) { j.eq = i % 2; });
      }
      var ar = r.arene;
      if (mode === 'foot') ar = AL.ARENE_STADE;
      else if (ar < 0) {
        if (!h.ordre.length) { h.ordre = AL.ARENES_JEU.slice(); for (var i = h.ordre.length - 1; i > 0; i--) { var k = Math.floor(Math.random() * (i + 1)), t = h.ordre[i]; h.ordre[i] = h.ordre[k]; h.ordre[k] = t; } if (h.ordre[0] === h.dernierAr) h.ordre.push(h.ordre.shift()); }
        ar = h.ordre.shift();
      }
      h.dernierAr = ar;
      h.manche++;
      var eqs = {}; ps.forEach(function (j) { eqs[j.slot] = j.eq === 1 ? 1 : 0; });
      h.monde = M.creer(ar, ps.map(function (j) { return j.slot; }), { objets: r.objets, mode: mode, ff: r.ff, eq: eqs, armeUnique: r.armeU || undefined });
      h.inputs = {}; h.attente = []; h.finFaite = false;
      h.phase = 'jeu';
      h.diffuseEtat();
      diffuse(msgManche());
    }
    function msgPodium() {
      var eqMode = M.MODES[h.reglages.mode].equipes;
      var cl = h.joueurs.filter(function (j) { return j.slot >= 0; }).map(function (j) { return { s: j.slot, nom: j.nom, c: j.c, h: j.h, f: j.f, sc: j.score, k: j.kills, eq: eqMode ? j.eq : -1 }; });
      cl.sort(function (a, b) { return b.sc - a.sc || b.k - a.k; });
      return { t: 'podium', cl: cl, eq: eqMode ? 1 : 0 };
    }
    function finManche() {
      var m = h.monde; h.finFaite = true; h.phase = 'inter';
      var g = m.gagnant, ge = m.gagnantEq, gagnants = [];
      h.joueurs.forEach(function (j) {
        var p = M.joueurSlot(m, j.slot); if (p) j.kills += p.kills;
        if (ge >= 0 ? (p && j.eq === ge) : j.slot === g) { j.score++; gagnants.push(j); }
      });
      var finPartie = gagnants.some(function (j) { return j.score >= h.reglages.manches; });
      var sc = {}; h.joueurs.forEach(function (j) { if (j.slot >= 0) sc[j.slot] = j.score; });
      var replay = m.kt >= 0;
      diffuse({ t: 'fin', g: g, ge: ge, sc: sc, fin: finPartie ? 1 : 0, kt: m.kt, fo: m.dernierKO ? [Math.round(m.dernierKO.x), Math.round(m.dernierKO.y)] : null, mode: m.mode });
      h.diffuseEtat();
      h.interT = setTimeout(function () {
        if (finPartie) { h.phase = 'podium'; h.monde = null; h.diffuseEtat(); diffuse(msgPodium()); }
        else nouvelleManche();
      }, (finPartie ? 4200 : 3300) + (replay ? 4600 : 0));
    }
    var compteSnap = 0;
    h.tick = function (inpLocal) {
      var m = h.monde; if (!m) return;
      var monSlot = -1;
      h.joueurs.forEach(function (j) {
        if (j.id === 'local') monSlot = j.slot;
        if (j.bot && j.slot >= 0) { var p = M.joueurSlot(m, j.slot); if (p) h.inputs[j.slot] = AL.botInput(m, p, j.mem || (j.mem = {}), h.reglages.niveau); }
      });
      if (monSlot >= 0) {
        if (AUTO) { var pm = M.joueurSlot(m, monSlot); if (pm) h.inputs[monSlot] = AL.botInput(m, pm, h.memAuto || (h.memAuto = {}), entier(+Q.get('autoniv'), 0, 2, 1)); }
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
        if (h.attente.length) { diffuse({ t: 'ev', k: m.tick, n: h.manche, ev: h.attente }, true); h.attente = []; }
        snap.n = h.manche;
        diffuse(snap, true, true);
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
      sendU: function (id, str) { if (net && !horsLigne) net.sendU(id, str); },
      close: function (id) { if (net && !horsLigne) net.close(id); }
    });
    link = { send: function (o) { H.onData('local', o); }, close: function () {} };
    send({ t: 'hello', nom: prof.nom || 'Toi', c: prof.c, h: prof.h, f: prof.f, tr: prof.t, jeton: jetonPour(code) });
    vue.direct = true;
    lanceTicker();
    setInterval(function () { if (H) H.ping(); }, 2000);
    window.addEventListener('beforeunload', function (e) {
      if (S.fini || S.solo) return;
      if (H && H.joueurs.some(function (j) { return !j.bot && j.id !== 'local' && j.on; })) { e.preventDefault(); e.returnValue = ''; }
    });
    window.addEventListener('pagehide', function () { if (H && !S.solo) H.bye(); });
  }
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
        link = { send: function (o) { n.send(JSON.stringify(o)); }, sendU: function (o) { n.sendU(JSON.stringify(o)); }, close: function () { n.close(); } };
        S.vu = Date.now(); S.tentatives = 0;
        send({ t: 'hello', nom: prof.nom, c: prof.c, h: prof.h, f: prof.f, tr: prof.t, jeton: jetonPour(S.code) });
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
  window.__al.rapide = function () { return net && net.rapide ? net.rapide() : null; };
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
  var P = { p: null, hist: {}, seq: 0, off: [0, 0], m: null, jc: 0, xc: 0, bas: false, actif: Q.get('pred') !== '0', dernierInp: null };
  window.__al.P = P;
  function prepPrediction(ar, mode) { P.m = M.creer(ar, [], { objets: 0, mode: mode }); P.m.decompte = 0; P.p = null; P.hist = {}; }
  function tickClient() {
    var inp = ctrl.lire();
    P.seq++;
    P.dernierInp = inp;
    if (link && S.role === 'invite' && (S.phase === 'jeu' || S.phase === 'inter') && !S.spect) link.sendU(AL.codeInp(inp, P.seq));
    var eSaut = inp.j !== P.jc, eBas = inp.b && !P.bas, eDash = inp.x !== P.xc; P.jc = inp.j; P.bas = !!inp.b; P.xc = inp.x;
    if (!P.p || !P.m || !P.actif) return;
    var sn = S.dernierSnap;
    P.m.tick = Math.round(sn.k + (performance.now() - S.recuA) * 0.06) + 2;
    if (sn.b) for (var i = 0; i < P.m.bris.length; i++) P.m.bris[i].pv = sn.b[i] === '0' ? 0 : 1;
    P.m.vent = sn.vt || 0; P.m.grav = P.m.grav0 * (sn.ge ? 0.42 : 1);
    M.majSolides(P.m);
    var p = P.p;
    if (p.stun > 0) p.stun--;
    if (p.gel > 0) p.gel--;
    if (p.glissade > 0) p.glissade--;
    p.garde = !!inp.gd && p.stun < 8 && !p.gel;
    M.bouge(P.m, p, inp, { saut: eSaut, bas: eBas, dash: eDash });
    P.hist[P.seq] = { x: p.x, y: p.y, vx: p.vx, vy: p.vy };
  }
  function reconcilie(s) {
    if (S.spect || S.me < 0) { P.p = null; return; }
    var a = null; for (var i = 0; i < s.p.length; i++) if (s.p[i][0] === S.me) a = s.p[i];
    if (!a) { P.p = null; return; }
    var srv = AL.decodeP(a);
    if (!srv.vivant || s.dc || srv.saisiPar >= 0) { P.p = null; return; }
    var h = P.hist[srv.ack];
    function copie() {
      P.p.gel = srv.gel; P.p.glissade = srv.glissade; P.p.jet = srv.jet; P.p.spin = srv.spin;
      P.p.mini = srv.taille === 2 ? 1 : 0; P.p.geant = srv.taille === 1 ? 1 : 0;
      P.p.grappin = srv.gx >= 0 ? { x: srv.gx, y: srv.gy } : null;
      if (srv.stun > P.p.stun) P.p.stun = srv.stun;
    }
    if (!P.p || !h) {
      if (P.p && P.seq - srv.ack < 90 && srv.ack > 0) { copie(); return; }
      P.p = M.nouveauJoueur(S.me, srv.x, srv.y);
      ['x', 'y', 'vx', 'vy', 'sol', 'face', 'aim', 'mur', 'jet', 'sauts', 'chute', 'coyote', 'dashCd', 'dashAir', 'dashT'].forEach(function (k) { P.p[k] = srv[k]; });
      P.p.stun = srv.stun; P.hist = {}; P.off = [0, 0];
      copie();
      return;
    }
    copie();
    var ex = srv.x - h.x, ey = srv.y - h.y, evx = srv.vx - h.vx, evy = srv.vy - h.vy;
    if (Math.abs(ex) + Math.abs(ey) > 0.3 || Math.abs(evx) + Math.abs(evy) > 2) {
      P.p.x += ex; P.p.y += ey; P.p.vx += evx; P.p.vy += evy;
      for (var k in P.hist) if (+k > srv.ack) { P.hist[k].x += ex; P.hist[k].y += ey; P.hist[k].vx += evx; P.hist[k].vy += evy; }
      // coup reçu : on lisse la correction au lieu de téléporter le bonhomme
      if (Math.abs(ex) + Math.abs(ey) < 180) { P.off[0] -= ex; P.off[1] -= ey; } else P.off = [0, 0];
    }
    if (!srv.sauts && P.p.sauts && !srv.sol) P.p.sauts = 0;
    for (k in P.hist) if (+k <= srv.ack) delete P.hist[k];
  }
  vue.pred = function (pi) {
    if (!P.p || S.role !== 'invite') return null;
    var o = {}; for (var k in pi) o[k] = pi[k];
    P.off[0] *= 0.8; P.off[1] *= 0.8;
    o.x = P.p.x + P.off[0]; o.y = P.p.y + P.off[1]; o.vx = P.p.vx; o.vy = P.p.vy; o.sol = P.p.sol; o.glisse = P.p.glisse; o.mur = P.p.mur; o.pousse = P.p.pousse;
    o.garde = P.p.garde; o.dashT = P.p.dashT;
    if (P.dernierInp && !P.p.gel && !P.p.glissade) { o.aim = P.dernierInp.a; var c = Math.cos(o.aim); if (Math.abs(c) > 0.05) o.face = c > 0 ? 1 : -1; }
    return o;
  };

  /* ---------- évènements : stats, succès, vibrations ---------- */
  vue.surEvent = function (e) {
    var me = S.me, k = e[0];
    if (me < 0) return;
    switch (k) {
      case 'mort':
        if (e[7] === me && e[1] !== me) { ST.ko++; ctrl.vibre([20, 30, 20]); majStats(); }
        if (e[1] === me) { ST.morts++; if (e[6] === 1) ST.chutes++; ctrl.vibre([70, 40, 90]); majStats(); }
        break;
      case 'coup': if (e[3] === me) ctrl.vibre(Math.min(60, 12 + e[4])); break;
      case 'parade': if (e[1] === me) { ST.parades++; ctrl.vibre(15); majStats(); } break;
      case 'projete': if (e[1] === me) { ST.projections++; majStats(); } break;
      case 'combo': if (e[1] === me) { ST.combos++; majStats(); } break;
      case 'but': var j = joueur(me); if (e[2] === me && j && j.eq === e[1]) { ST.buts++; majStats(); } break;
      case 'glisse': if (e[3] === me && e[4] !== me) { ST.glissades++; majStats(); } break;
      case 'emote': if (e[1] === me) { ST.emotes++; majStats(); } break;
      case 'prend': if (e[1] === me) { var it = M.ITEMS[e[2]]; if (M.ARMES[it]) ST.armes[it] = (ST.armes[it] || 0) + 1; ctrl.vibre(10); } break;
      case 'saut': if (e[1] === me && e[2] === 3) ctrl.vibre(5); break;
    }
  };
  setInterval(function () { if (S.ecran === 'jeu') { ST.temps += 5; majStats(); } }, 5000);

  /* ---------- réception des messages de l'hôte ---------- */
  function recevoir(str) {
    var m;
    if (typeof str === 'string') { if (str.length > 400000) return; try { m = JSON.parse(str); } catch (e) { return; } } else m = str;
    if (!m || typeof m.t !== 'string') return;
    S.vu = Date.now();
    switch (m.t) {
      case 's':
        if (S.role === 'invite') {
          if (!Array.isArray(m.p) || !Array.isArray(m.q) || !Array.isArray(m.it) || typeof m.k !== 'number') return;
          if (m.n !== S.mancheN) return;
          if (S.dernierSnap && m.k <= S.dernierSnap.k) return;
          S.dernierSnap = m; S.recuA = performance.now();
          vue.recoit(m);
          reconcilie(m);
        }
        break;
      case 'ev': if (S.role === 'invite' && typeof m.k === 'number' && Array.isArray(m.ev) && m.n === S.mancheN) vue.recoitEv(m.k, m.ev.slice(0, 400)); break;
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
      return { s: entier(j.s, -1, MAX_J - 1, -1), nom: nettoieNom(j.nom) || '?', c: entier(j.c, 0, NB_COUL - 1, 0), h: entier(j.h, 0, NB_CHAP - 1, 0), f: entier(j.f, 0, NB_VIS - 1, 0), t: entier(j.tr, 0, NB_TRAI - 1, 0),
        eq: entier(j.eq, 0, 1, 0), bot: !!j.bot, on: !!j.on, hote: !!j.hote, spec: !!j.spec, sc: entier(j.sc, 0, 99, 0), k: entier(j.k, 0, 9999, 0) };
    });
    S.reglages = nettoieReglages(m.r, { manches: 5, objets: 1, arene: -1, niveau: 1, mode: 'classique', ff: false, armeU: '' });
    S.phase = m.ph;
    vue.infos = {}; S.scores = {};
    var eqMode = M.MODES[S.reglages.mode].equipes;
    vue.equipes = eqMode ? {} : null;
    S.liste.forEach(function (j) { if (j.s >= 0) { vue.infos[j.s] = { nom: j.nom, c: j.c, h: j.h, f: j.f, t: j.t }; S.scores[j.s] = j.sc; if (eqMode) vue.equipes[j.s] = j.eq; } });
    vue.scores = S.scores; vue.objectif = S.reglages.manches; vue.mode = S.reglages.mode;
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
    S.ar = ar; S.phase = 'jeu'; S.dernierSnap = null; S.mancheN = m.n;
    S.spect = !(Array.isArray(m.slots) && m.slots.indexOf(S.me) >= 0);
    vue.arene(ar);
    vue.moi = S.me; vue.mode = M.MODES[m.mode] ? m.mode : 'classique';
    prepPrediction(ar, vue.mode);
    $('spect').hidden = !S.spect;
    show('jeu');
    var A = AL.ARENES[ar];
    if (ST.arenes.indexOf(A.cle) < 0 && !A.foot) { ST.arenes.push(A.cle); majStats(); }
    if (m.n === 1 && !S.spect) { ST.parties++; majStats(); }
    var modeTxt = vue.mode !== 'classique' ? M.MODES[vue.mode].nom + (vue.mode === 'unique' && M.ARMES[m.au] ? ' : ' + M.ARMES[m.au].nom : '') : A.twist;
    vue.annonces.push({ t: 'Manche ' + m.n + ' · ' + A.nom, life: 0, max: 110, col: '#fff' });
    vue.annonces.push({ t: modeTxt, life: -110, max: 110, col: '#ffd23f' });
  }
  function onFin(m) {
    var g = entier(m.g, -1, MAX_J - 1, -1), ge = entier(m.ge, -1, 1, -1), j = joueur(g);
    if (m.sc && typeof m.sc === 'object') for (var k in m.sc) S.scores[k] = entier(m.sc[k], 0, 99, 0);
    vue.scores = S.scores;
    var moi = joueur(S.me);
    var gagne = ge >= 0 ? (moi && moi.eq === ge) : g === S.me;
    if (gagne && !S.spect) {
      ST.manches++;
      if (m.mode === 'roi') ST.roi++;
      if (m.mode === 'gungame') ST.gungame++;
      var sn = S.role === 'hote' ? vue.buf[vue.buf.length - 1] : S.dernierSnap;
      if (sn) sn.p.forEach(function (a) { if (a[0] === S.me && a[6] > 0 && a[6] <= 10 && (a[5] & 2)) ST.survie++; });
      majStats();
    }
    var banniere;
    if (ge >= 0) {
      var col = AL.COUL_EQ[ge];
      banniere = { texte: (m.fin ? '🏆 Les ' : 'Les ') + AL.NOMS_EQ[ge] + (m.fin ? ' remportent la partie !' : ' gagnent la manche !'), sous: m.mode === 'foot' ? 'BUT de ' + (j ? j.nom : '?') + ' ⚽' : (gagne ? 'Bien joué, l\'équipe !' : 'Revanche à la prochaine !'), col: col, t: 0 };
    } else if (j) {
      col = M.COULEURS[j.c];
      banniere = { texte: (m.fin ? '🏆 ' : '') + j.nom + (m.fin ? ' remporte la partie !' : ' gagne la manche !'), sous: m.fin ? 'Champion·ne des Allumés' : (g === S.me ? 'Bien joué, dernier debout 💪' : 'Score : ' + (S.scores[g] || 0) + ' / ' + S.reglages.manches), col: col, t: 0 };
    } else banniere = { texte: 'Égalité !', sous: 'Tout le monde est K.O. 💀 personne ne marque', col: '#fff', t: 0 };
    function montre() {
      vue.banniere = banniere;
      if (banniere.col !== '#fff') vue.confettis(m.fin ? 160 : 70, [banniere.col, '#ffd23f', '#fff', '#ff4d6d']);
      Son.jouer(m.fin ? 'victoire' : 'manche');
    }
    var fo = Array.isArray(m.fo) ? m.fo : null;
    if (typeof m.kt === 'number' && m.kt >= 0 && Q.get('replay') !== '0') {
      setTimeout(function () {
        if (S.ecran !== 'jeu') return;
        vue.onReplayFin = function () { vue.onReplayFin = null; montre(); };
        if (!vue.lanceReplay(m.kt, fo)) { vue.onReplayFin = null; montre(); }
      }, 900);
    } else montre();
  }
  function onPodium(m) {
    S.phase = 'podium';
    var cl = (Array.isArray(m.cl) ? m.cl : []).slice(0, 12).map(function (j) { return { s: entier(j.s, -1, 9, -1), nom: nettoieNom(j.nom) || '?', c: entier(j.c, 0, NB_COUL - 1, 0), h: entier(j.h, 0, NB_CHAP - 1, 0), f: entier(j.f, 0, NB_VIS - 1, 0), sc: entier(j.sc, 0, 99, 0), k: entier(j.k, 0, 9999, 0), eq: entier(j.eq, -1, 1, -1) }; });
    S.podium = cl;
    show('podium');
    var titre = cl.length ? (m.eq && cl[0].eq >= 0 ? '🏆 Les ' + AL.NOMS_EQ[cl[0].eq] + ' sont champions !' : '🏆 ' + cl[0].nom + ' est champion·ne !') : '🏆 Fin de partie';
    $('podium-titre').textContent = titre;
    var moi = cl.filter(function (j) { return j.s === S.me; })[0];
    if (moi && cl.length && (m.eq ? moi.eq === cl[0].eq : cl[0].s === S.me) && cl[0].sc > 0) { ST.victoires++; majStats(); }
    var ol = $('classement'); ol.textContent = '';
    cl.forEach(function (j, i) {
      var li = el('li');
      li.appendChild(el('span', 'rang', ['🥇', '🥈', '🥉'][i] || String(i + 1)));
      var p = el('span', 'pastille'); p.style.background = M.COULEURS[j.c]; li.appendChild(p);
      li.appendChild(el('span', 'nom', j.nom));
      if (j.eq >= 0) { var b = el('span', 'badge eq', AL.NOMS_EQ[j.eq]); b.style.color = AL.COUL_EQ[j.eq]; li.appendChild(b); }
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
      if (i === 0) { p.y -= Math.abs(Math.sin(atelier.t * 4)) * 8; p.sol = false; p.vy = -10; p.emote = 5; }
      atelier.portrait(g, p, { c: j.c, h: j.h, f: j.f, t: 0, nom: '' }, 'po' + i);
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
    AL.ARENES.forEach(function (a, i) { if (!a.foot) $('r-arene').appendChild(new Option(a.nom, i)); });
    $('r-armeU').appendChild(new Option('🎲 Au hasard à chaque manche', ''));
    M.LA.forEach(function (k) { $('r-armeU').appendChild(new Option(M.ARMES[k].nom, k)); });
    var modes = $('modes');
    var ICONES = { classique: '🥊', equipes: '🤝', roi: '👑', foot: '⚽', unique: '🎯', lune: '🪐', gungame: '🔫' };
    M.LISTE_MODES.forEach(function (k) {
      var b = el('button', 'mode'); b.setAttribute('data-mode', k); b.setAttribute('role', 'radio');
      b.appendChild(el('span', 'me', ICONES[k])); b.appendChild(el('b', '', M.MODES[k].nom)); b.appendChild(el('small', '', M.MODES[k].desc));
      b.onclick = function () { if (S.hote) { send({ t: 'settings', r: { mode: k } }); Son.jouer('ui'); } };
      modes.appendChild(b);
    });
    function envoieReglages() {
      send({ t: 'settings', r: { manches: +$('r-manches').value, objets: +$('r-objets').value, arene: +$('r-arene').value, niveau: +$('r-niveau').value, ff: $('r-ff').checked, armeU: $('r-armeU').value } });
      Son.jouer('ui');
    }
    ['r-manches', 'r-objets', 'r-arene', 'r-niveau', 'r-ff', 'r-armeU'].forEach(function (id) { $(id).onchange = envoieReglages; });
    $('btn-lancer').onclick = function () { send({ t: 'start' }); };
    $('btn-bot-plus').onclick = function () { send({ t: 'bot+' }); Son.jouer('joueur'); };
    $('btn-bot-moins').onclick = function () { send({ t: 'bot-' }); Son.jouer('ui'); };
    $('btn-melange').onclick = function () { send({ t: 'melange' }); Son.jouer('ui'); };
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
    construitPerso($('perso2'), function () { send({ t: 'profil', nom: prof.nom, c: prof.c, h: prof.h, f: prof.f, tr: prof.t }); majPerso($('perso2')); });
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
    var eqMode = M.MODES[S.reglages.mode].equipes;
    var vus = S.liste.filter(function (j) { return j.s >= 0 || j.on; });
    vus.forEach(function (j) {
      if (j.s !== S.me) pris[j.c] = true;
      var li = el('li', 'joueur' + (j.on ? '' : ' absent') + (j.s === S.me ? ' moi' : ''));
      if (eqMode && j.s >= 0) li.style.boxShadow = 'inset 4px 0 0 ' + AL.COUL_EQ[j.eq];
      var c = el('canvas'); c.width = 80; c.height = 80; li.appendChild(c);
      portrait(c, j, 'l' + j.s);
      li.appendChild(el('span', 'nom', j.nom));
      if (eqMode && j.s >= 0) {
        var be = el('button', 'badge eq', AL.NOMS_EQ[j.eq]); be.style.color = AL.COUL_EQ[j.eq]; be.title = S.hote ? 'Changer d\'équipe' : 'Équipe';
        be.disabled = !S.hote; be.onclick = function () { send({ t: 'equipe', s: j.s }); Son.jouer('ui'); };
        li.appendChild(be);
      }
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
    if (moi) { prof.c = moi.c; prof.h = moi.h; prof.f = moi.f; prof.t = moi.t; }
    majPerso($('perso2'), pris);
    var r = S.reglages;
    Array.prototype.forEach.call(document.querySelectorAll('#modes .mode'), function (b) { var on = b.getAttribute('data-mode') === r.mode; b.classList.toggle('choisi', on); b.setAttribute('aria-checked', on); b.disabled = !S.hote && !on; });
    $('r-manches').value = r.manches; $('r-objets').value = r.objets; $('r-arene').value = r.arene; $('r-niveau').value = r.niveau; $('r-ff').checked = r.ff; $('r-armeU').value = r.armeU;
    ['r-manches', 'r-objets', 'r-arene', 'r-niveau', 'r-ff', 'r-armeU'].forEach(function (id) { $(id).disabled = !S.hote; });
    $('lbl-ff').hidden = !eqMode; $('lbl-armeU').hidden = r.mode !== 'unique';
    $('lbl-arene').hidden = r.mode === 'foot'; $('lbl-objets').hidden = r.mode === 'foot' || r.mode === 'gungame';
    $('btn-melange').hidden = !S.hote || !eqMode;
    $('reglages-qui').textContent = S.hote ? '(c\'est toi qui décides)' : '(l\'hôte décide)';
    $('bots-btns').hidden = !S.hote;
    $('btn-lancer').hidden = !S.hote; $('attente-hote').hidden = S.hote;
    var md = M.MODES[r.mode];
    $('reglages-resume').textContent = md.nom + ' · premier à ' + r.manches + ' manche' + (r.manches > 1 ? 's' : '') + (r.mode === 'foot' ? ' · au Stade' : ' · ' + (r.arene < 0 ? 'arènes en rotation' : AL.ARENES[r.arene].nom)) + (eqMode ? (r.ff ? ' · tirs alliés ON' : ' · tirs alliés OFF') : '') + ' · bots ' + AL.NIVEAUX_BOTS[r.niveau].nom.toLowerCase() + '.';
  }

  /* ---------- jeu : boutons et réglages tactiles ---------- */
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
  $('jb-reglages').onclick = function () {
    $('t-taille').value = TAC.taille; $('t-opacite').value = TAC.opacite; $('t-gaucher').checked = TAC.gaucher; $('t-vibre').checked = TAC.vibrations;
    $('dlg-tactile').showModal();
  };
  function majTac() {
    TAC.taille = +$('t-taille').value; TAC.opacite = +$('t-opacite').value; TAC.gaucher = $('t-gaucher').checked; TAC.vibrations = $('t-vibre').checked;
    ctrl.vibrations = TAC.vibrations; ecrit('allumes-tactile', TAC); majTactile();
  }
  ['t-taille', 't-opacite', 't-gaucher', 't-vibre'].forEach(function (id) { $(id).oninput = majTac; $(id).onchange = majTac; });
  $('t-fermer').onclick = function () { $('dlg-tactile').close(); };
  $('t-defaut').onclick = function () { $('t-taille').value = 1; $('t-opacite').value = 0.85; $('t-gaucher').checked = false; $('t-vibre').checked = true; majTac(); };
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
