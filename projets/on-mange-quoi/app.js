/* On mange quoi ce soir ? · interface — par vaelkor */
(function () {
  'use strict';
  var O = window.OMQ;
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var Q = new URLSearchParams(location.search);
  var NOSAVE = Q.has('demo') || Q.has('frigo') || Q.has('test');
  var KEY = 'omq-v1';
  var JOURS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
  var DIF = ['', 'Facile', 'Moyen', 'Défi'];
  var COUT = ['', '€', '€€', '€€€'];

  /* ================= état ================= */
  function defaults() {
    return { u: 'plats', frigo: {}, favs: {}, notes: {}, faits: {}, etoiles: {}, courses: [], semaine: { ids: [], locks: [] }, pers: 4, voix: false, frigoTri: true, semSauf: true, timers: [], f: { plats: {}, gateaux: {} } };
  }
  var S = (function () {
    var d = defaults();
    if (NOSAVE) return d;
    try { var s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s) Object.keys(d).forEach(function (k) { if (s[k] != null) d[k] = s[k]; }); } catch (e) {}
    return d;
  })();
  var saveT = 0;
  function save() { if (NOSAVE) return; clearTimeout(saveT); saveT = setTimeout(function () { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }, 120); }
  function F() { return S.f[S.u] || (S.f[S.u] = {}); }

  /* ================= utilitaires ================= */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function vib(p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} }
  var toastT = 0;
  function toast(msg) { var t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('on'); }, 2300); }
  function catInfo(r) { var c = O.CATS[r.univ].filter(function (x) { return x[0] === r.cat; })[0]; return c || ['', '', '🍽️']; }
  function duree(min) { return O.fmtDuree(min); }
  function difDots(d) { var s = '<span class="dots" aria-label="' + DIF[d] + '">'; for (var i = 1; i <= 3; i++) s += '<i class="' + (i <= d ? 'on' : '') + '"></i>'; return s + '</span>'; }
  function haveSet() { return S.frigo; }
  function frigoActif() { return S.frigoTri && Object.keys(S.frigo).length > 0; }

  /* ================= illustrations générées ================= */
  var PAL = {
    plats: { plat: ['#7c2d12', '#ea580c'], pates: ['#78350f', '#f59e0b'], poisson: ['#0c4a6e', '#38bdf8'], legumes: ['#14532d', '#4ade80'], soupe: ['#7c2d12', '#fb923c'], salade: ['#3f6212', '#a3e635'], entree: ['#713f12', '#facc15'], tarte: ['#7c2d12', '#fdba74'], sandwich: ['#7f1d1d', '#f87171'], monde: ['#581c87', '#f472b6'] },
    gateaux: { gateau: ['#831843', '#f472b6'], tarte: ['#7c2d12', '#fdba74'], biscuit: ['#78350f', '#fcd34d'], crepe: ['#92400e', '#fde68a'], creme: ['#4c1d95', '#c4b5fd'], fruit: ['#9f1239', '#fb7185'], anniv: ['#6b21a8', '#f0abfc'], gouter: ['#9a3412', '#fdba74'] }
  };
  var SLOTS = [[13, 20], [84, 18], [11, 76], [86, 74], [50, 9], [30, 88], [70, 90]];
  var SKIP_MINI = { sel: 1, poivre: 1, huile: 1, eau: 1, farine: 1, sucre: 1, 'huile-olive': 1, levure: 1, bicarbonate: 1, 'sucre-vanille': 1 };
  function art(r, sizePx, extra) {
    var h = O.hash(r.id), pal = PAL[r.univ][r.cat] || ['#3b0764', '#a855f7'];
    var ang = 110 + (h % 90), hue = (h >> 3) % 40 - 20;
    var minis = [], seen = {}; seen[r.emo] = 1;
    r.ing.forEach(function (i) { var d = O.ING[i.id]; if (minis.length >= 3 || SKIP_MINI[i.id] || !d.emo || seen[d.emo]) return; seen[d.emo] = 1; minis.push(d.emo); });
    var slots = O.shuffle(SLOTS, O.rng(h)).slice(0, minis.length);
    var s = '<div class="art ' + (extra || '') + '" style="--s:' + sizePx + 'px;background:linear-gradient(' + ang + 'deg,' + pal[0] + ',' + pal[1] + ');filter:hue-rotate(' + hue + 'deg)" aria-hidden="true">';
    for (var k = 0; k < 5; k++) { var hh = O.hash(r.id + k); s += '<i class="sp" style="left:' + (hh % 96) + '%;top:' + ((hh >> 8) % 96) + '%;opacity:' + (0.2 + (hh % 50) / 100) + '"></i>'; }
    s += '<span class="plate"></span><span class="main emo" style="filter:hue-rotate(' + (-hue) + 'deg) drop-shadow(0 8px 10px rgba(0,0,0,.3))">' + r.emo + '</span>';
    minis.forEach(function (e, i) { var sl = slots[i], rot = ((h >> (i * 4)) % 50) - 25; s += '<span class="mini emo" style="left:' + sl[0] + '%;top:' + sl[1] + '%;transform:translate(-50%,-50%) rotate(' + rot + 'deg);filter:hue-rotate(' + (-hue) + 'deg) drop-shadow(0 3px 4px rgba(0,0,0,.35))">' + e + '</span>'; });
    return s + '</div>';
  }

  /* ================= navigation ================= */
  var TABS = ['idees', 'frigo', 'semaine', 'atelier', 'courses', 'favoris'];
  var tab = 'idees', inApp = 0, scrollMem = 0;
  function go(h) { if (location.hash === '#' + h) route(); else { inApp++; location.hash = h; } }
  function route() {
    var h = (location.hash || '#idees').slice(1), p = h.split('/');
    if (p[0] === 'r' && O.R[p[1]]) { closeCook(true); openRecette(p[1]); return; }
    if (p[0] === 'c' && O.R[p[1]]) { openRecette(p[1], true); openCook(p[1], +p[2] || 0); return; }
    var etaitOuvert = $('#recette').classList.contains('on');
    closeCook(true); closeRecette();
    if (TABS.indexOf(p[0]) < 0) p[0] = 'idees';
    if (p[0] === 'semaine' && S.u === 'gateaux') p[0] = 'atelier';
    if (p[0] === 'atelier' && S.u === 'plats') p[0] = 'semaine';
    var meme = p[0] === tab;
    showTab(p[0]);
    if (etaitOuvert && meme) window.scrollTo(0, scrollMem);
  }
  function showTab(t) {
    var changed = t !== tab; tab = t;
    $$('.vue').forEach(function (v) { v.classList.toggle('on', v.id === 'v-' + t); });
    $$('.tabs button').forEach(function (b) { var bt = b.getAttribute('data-tab'); var on = bt === t || (bt === 'semaine' && t === 'atelier'); if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    render(t);
    if (changed) window.scrollTo(0, 0);
  }
  function render(t) {
    ({ idees: renderIdees, frigo: renderFrigo, semaine: renderSemaine, atelier: renderAtelier, courses: renderCourses, favoris: renderFavoris })[t || tab]();
  }
  function setUnivers(u, silent) {
    if (u !== 'plats' && u !== 'gateaux') return;
    S.u = u; save();
    document.body.classList.toggle('u-gateaux', u === 'gateaux');
    document.body.classList.toggle('u-plats', u === 'plats');
    $$('.univers button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-u') === u)); });
    $('#brand-emo').textContent = u === 'plats' ? '🍝' : '🎂';
    $('#tab3-emo').textContent = u === 'plats' ? '📅' : '🧁';
    $('#tab3-txt').textContent = u === 'plats' ? 'Semaine' : 'Atelier';
    $('#tab-3').setAttribute('data-tab', u === 'plats' ? 'semaine' : 'atelier');
    if (!silent) {
      vib(12);
      if (tab === 'semaine' || tab === 'atelier') go(u === 'plats' ? 'semaine' : 'atelier'); else render();
    }
  }
  function majDots() {
    var n = S.courses.filter(function (x) { return !x.ok; }).length, d = $('#dot-courses');
    d.hidden = !n; if (n && d.textContent !== String(n)) { d.textContent = n; d.classList.remove('pop'); void d.offsetWidth; d.classList.add('pop'); }
    var f = Object.keys(S.frigo).length, df = $('#dot-frigo'); df.hidden = !f; df.textContent = f;
  }

  /* ================= IDÉES ================= */
  var QUICK = { plats: ['express', 'vege', 'enfants', 'sansfour', 'batch', 'leger', 'reconfort', 'vegan', 'sg', 'fete', 'piquenique', 'monde'], gateaux: ['sansfour', 'enfants', 'fete', 'express', 'sg', 'vegan', 'leger', 'reconfort', 'monde'] };
  function listeFiltree() {
    var f = F();
    return O.filtrer(O.parUnivers(S.u), { q: f.q, cat: f.cat, tmax: f.tmax, dif: f.dif, cout: f.cout, tags: f.tags });
  }
  function salut() {
    var h = new Date().getHours();
    if (S.u === 'gateaux') return h < 11 ? 'Un petit-déj tout doux ?' : h < 18 ? "C'est l'heure du goûter ?" : 'Une envie de sucré ?';
    return h < 11 ? "On prépare quoi aujourd'hui ?" : h < 15 ? 'On mange quoi ce midi ?' : 'On mange quoi ce soir ?';
  }
  function renderIdees() {
    var f = F(), el = $('#v-idees'), u = S.u, n = O.parUnivers(u).length;
    var nf = (f.tmax ? 1 : 0) + (f.dif || []).length + (f.cout || []).length;
    var h = '<div class="hero"><span class="deco emo">' + (u === 'plats' ? '🍳' : '🧁') + '</span>' +
      '<h1>' + salut() + '</h1><p>' + (u === 'plats' ? n + ' recettes maison, du plat express au mijoté du dimanche.' : n + " gâteaux, tartes et goûters, plus l'atelier pâtissier.") + '</p>' +
      '<div class="hero-row"><button class="btn main big" data-act="surprise"><span class="emo">🎲</span> Surprends-moi !</button>' +
      (u === 'plats' ? '<div class="stepper" aria-label="Nombre de personnes"><button data-act="pers" data-d="-1" aria-label="Moins">−</button><span>🍽️ On est ' + S.pers + '</span><button data-act="pers" data-d="1" aria-label="Plus">+</button></div>' : '') +
      '</div></div>' +
      '<div class="search"><span class="ico emo">🔎</span><input id="q" type="search" placeholder="' + (u === 'plats' ? 'Cherche : poulet, pâtes, sans four…' : 'Cherche : chocolat, fraises, crêpes…') + '" value="' + esc(f.q || '') + '" autocomplete="off" aria-label="Rechercher une recette"><button class="clear" data-act="clearq" aria-label="Effacer"' + (f.q ? '' : ' hidden') + '>✕</button></div>' +
      '<div class="chips" role="group" aria-label="Filtres rapides">' +
      '<button class="chip n" data-act="filtres" aria-pressed="' + (!!f.open) + '"><span class="emo">⚙️</span>Filtres' + (nf ? ' <span class="cnt">' + nf + '</span>' : '') + '</button>' +
      QUICK[u].map(function (t) { var L = O.TAGS_LABELS[t]; return '<button class="chip" data-act="tag" data-t="' + t + '" aria-pressed="' + ((f.tags || []).indexOf(t) >= 0) + '"><span class="emo">' + L[1] + '</span>' + L[0] + '</button>'; }).join('') + '</div>' +
      (f.open ? panneauFiltres(f) : '') +
      '<div class="chips" role="group" aria-label="Catégories"><button class="chip" data-act="cat" data-c="" aria-pressed="' + !f.cat + '">Tout</button>' +
      O.CATS[u].map(function (c) { return '<button class="chip" data-act="cat" data-c="' + c[0] + '" aria-pressed="' + (f.cat === c[0]) + '"><span class="emo">' + c[2] + '</span>' + c[1] + '</button>'; }).join('') + '</div>' +
      '<div class="bar"><span class="count" id="count"></span>' +
      '<label class="switch"><input type="checkbox" id="sw-frigo"' + (S.frigoTri ? ' checked' : '') + '><i></i>🧊 Selon mon frigo</label></div>' +
      '<div class="grid" id="grid"></div>';
    el.innerHTML = h;
    renderGrid();
  }
  function panneauFiltres(f) {
    var tm = [[0, 'Peu importe'], [15, '≤ 15 min'], [30, '≤ 30 min'], [45, '≤ 45 min'], [60, '≤ 1 h']];
    return '<div class="panel"><div><h4>⏱ Temps total</h4><div class="chips wrap">' + tm.map(function (t) { return '<button class="chip" data-act="tmax" data-v="' + t[0] + '" aria-pressed="' + ((f.tmax || 0) === t[0]) + '">' + t[1] + '</button>'; }).join('') + '</div></div>' +
      '<div><h4>💪 Difficulté</h4><div class="chips wrap">' + [1, 2, 3].map(function (d) { return '<button class="chip" data-act="dif" data-v="' + d + '" aria-pressed="' + ((f.dif || []).indexOf(d) >= 0) + '">' + DIF[d] + '</button>'; }).join('') + '</div></div>' +
      '<div><h4>💶 Budget</h4><div class="chips wrap">' + [1, 2, 3].map(function (d) { return '<button class="chip" data-act="cout" data-v="' + d + '" aria-pressed="' + ((f.cout || []).indexOf(d) >= 0) + '">' + COUT[d] + (d === 1 ? ' petit budget' : d === 3 ? ' on se fait plaisir' : '') + '</button>'; }).join('') + '</div></div>' +
      '<div><button class="btn small" data-act="reset">↺ Tout réinitialiser</button></div></div>';
  }
  function carte(r, i, m, opts) {
    opts = opts || {};
    var fav = !!S.favs[r.id], b = m ? O.badgeFrigo(m) : null;
    var miss = m && m.missing.length > 0 && m.missing.length <= 3 ? '<div class="manque">Manque : ' + m.missing.map(function (id) { return esc(O.ING[id].nom.toLowerCase()); }).join(', ') + '</div>' : '';
    return '<article class="card" data-act="open" data-id="' + r.id + '" style="animation-delay:' + Math.min(i, 14) * 28 + 'ms" tabindex="0">' + art(r, 150) +
      (opts.univ ? '<span class="univ-tag emo">' + (r.univ === 'plats' ? '🍝' : '🎂') + '</span>' : '') +
      '<button class="fav emo" data-act="fav" data-id="' + r.id + '" aria-label="' + (fav ? 'Retirer des favoris' : 'Ajouter aux favoris') + '">' + (fav ? '❤️' : '🤍') + '</button>' +
      (b ? '<span class="badge ' + b.cls + '">' + b.txt + '</span>' : '') +
      '<div class="body"><h3>' + esc(r.nom) + '</h3>' + miss +
      '<div class="meta"><span>⏱ ' + duree(r.tot) + (r.repos ? ' +repos' : '') + '</span><span>' + DIF[r.dif] + '</span><span>' + COUT[r.cout] + '</span>' + (S.faits[r.id] ? '<span>✅ ' + S.faits[r.id] + '×</span>' : '') + '</div></div></article>';
  }
  function renderGrid() {
    var g = $('#grid'); if (!g) return;
    var list = listeFiltree(), html = '';
    if (frigoActif()) html = O.classer(list, haveSet()).map(function (x, i) { return carte(x.r, i, x.m); }).join('');
    else html = list.slice().sort(function (a, b) { return a.nom.localeCompare(b.nom, 'fr'); }).map(function (r, i) { return carte(r, i); }).join('');
    $('#count').textContent = list.length ? list.length + ' idée' + (list.length > 1 ? 's' : '') + (frigoActif() ? ', triées selon ton frigo' : '') : '';
    g.innerHTML = html || '<div class="empty" style="grid-column:1/-1"><span class="emo">🤷</span>Aucune recette ne colle à ces filtres.<br><br><button class="btn" data-act="reset">↺ Enlever les filtres</button></div>';
  }
  function toggleIn(arr, v) { arr = arr || []; var i = arr.indexOf(v); if (i >= 0) arr.splice(i, 1); else arr.push(v); return arr; }

  /* ================= TIRAGE AU SORT ================= */
  var tirageBusy = false;
  function surprise() {
    if (tirageBusy) return;
    var list = listeFiltree();
    if (!list.length) { toast('Aucune recette avec ces filtres 😅'); return; }
    var cands = list;
    if (frigoActif()) { var proches = list.filter(function (r) { return O.match(r, haveSet()).missing.length <= 1; }); if (proches.length) cands = proches; }
    var win = cands[Math.floor(Math.random() * cands.length)];
    var el = $('#tirage');
    el.innerHTML = '<div class="slot spin" id="slot"><div id="slot-art"></div><div class="body"><h2 id="slot-nom">…</h2><div class="meta" id="slot-meta">Ça tourne…</div><div class="acts" id="slot-acts" style="visibility:hidden"><button class="btn main big" data-act="slot-go">C\'est parti ! 👩‍🍳</button><button class="btn" data-act="surprise">🎲 Encore</button><button class="btn" data-act="slot-close">Fermer</button></div></div></div>';
    el.classList.add('on'); tirageBusy = true;
    var pool = O.shuffle(list, Math.random).slice(0, 24), k = 0, steps = 22;
    if (pool.length < 2) steps = 1;
    function tick() {
      var r = k >= steps - 1 ? win : pool[k % pool.length];
      $('#slot-art').innerHTML = art(r, 300); $('#slot-nom').textContent = r.nom;
      if (k < steps - 1) { vib(6); k++; setTimeout(tick, 40 + Math.pow(k / steps, 3) * 380); }
      else {
        var s = $('#slot'); s.classList.remove('spin'); s.classList.add('win');
        $('#slot-meta').textContent = '⏱ ' + duree(win.tot) + ' · ' + DIF[win.dif] + ' · ' + COUT[win.cout];
        $('#slot-acts').style.visibility = 'visible'; s.setAttribute('data-id', win.id);
        vib([30, 40, 80]); confettis(win.univ === 'plats' ? ['🎉', '✨', '🍽️', win.emo] : ['🎉', '✨', '💖', win.emo]);
        tirageBusy = false;
      }
    }
    tick();
  }
  function confettis(set) {
    for (var i = 0; i < 18; i++) {
      var c = document.createElement('span'); c.className = 'confetti emo'; c.textContent = set[i % set.length];
      var a = Math.random() * Math.PI * 2, d = 140 + Math.random() * 220;
      c.style.setProperty('--x', Math.cos(a) * d + 'px'); c.style.setProperty('--y', Math.sin(a) * d + 'px'); c.style.setProperty('--rot', (Math.random() * 720 - 360) + 'deg');
      c.style.animationDelay = (Math.random() * 120) + 'ms';
      document.body.appendChild(c); setTimeout(function (n) { n.remove(); }.bind(null, c), 1600);
    }
  }

  /* ================= FICHE RECETTE ================= */
  var RC = null; /* { id, f, pers, moule, coches:{} } */
  function facteurDe(r, st) {
    if (r.moule && st.moule) return O.facteurMoule(r.moule, st.moule) * (st.mult || 1);
    return st.pers / r.n;
  }
  function openRecette(id, behind) {
    var r = O.R[id]; if (!r) return;
    if (r.univ !== S.u) setUnivers(r.univ, true);
    if (!RC || RC.id !== id) RC = { id: id, pers: r.univ === 'plats' ? S.pers : r.n, moule: r.moule || '', mult: 1, coches: {} };
    var el = $('#recette');
    renderRecette();
    if (!el.classList.contains('on')) { scrollMem = window.scrollY; el.classList.add('on'); el.scrollTop = 0; document.body.style.overflow = 'hidden'; }
    document.title = r.nom + ' · On mange quoi ce soir ?';
  }
  function closeRecette() {
    var el = $('#recette'); if (!el.classList.contains('on')) return;
    el.classList.remove('on'); document.body.style.overflow = ''; RC = null; document.title = 'On mange quoi ce soir ? · vaelkor';
  }
  function scalerHTML(r) {
    if (r.moule) {
      var area = O.aireMoule(RC.moule) * RC.mult, parts = Math.max(1, Math.round(r.n * area / O.aireMoule(r.moule)));
      var opts = O.MOULES.slice(); if (opts.indexOf(r.moule) < 0) opts.unshift(r.moule);
      return '<div class="scaler"><div class="field" style="margin:0;flex:1;min-width:190px"><label for="sel-moule">📐 Ton moule</label><select id="sel-moule">' +
        opts.map(function (m) { return '<option value="' + m + '"' + (m === RC.moule ? ' selected' : '') + '>' + O.nomMoule(m) + (m === r.moule ? ' (recette)' : '') + '</option>'; }).join('') + '</select></div>' +
        '<div class="stepper"><button data-act="mult" data-d="-1" aria-label="Moins">−</button><span>× ' + O.fmtNum(RC.mult) + ' fournée' + (RC.mult >= 2 ? 's' : '') + '</span><button data-act="mult" data-d="1" aria-label="Plus">+</button></div>' +
        '<div class="note">≈ ' + parts + ' parts · quantités × ' + O.fmtNum(Math.round(facteurDe(r, RC) * 100) / 100) + (RC.moule !== r.moule ? ' (calculé selon la surface du moule)' : '') + '</div></div>';
    }
    var noun = r.unite || (RC.pers > 1 ? 'personnes' : 'personne');
    return '<div class="scaler"><span style="font-weight:700">Pour</span><div class="stepper"><button data-act="rpers" data-d="-1" aria-label="Moins">−</button><span>' + RC.pers + ' ' + esc(noun) + '</span><button data-act="rpers" data-d="1" aria-label="Plus">+</button></div>' +
      (RC.pers !== r.n ? '<div class="note">Recette d\'origine pour ' + r.n + ' ' + esc(r.unite || 'personnes') + ' : les quantités sont recalculées et arrondies.</div>' : '') + '</div>';
  }
  function pasRecette(r) { if (!r.unite) return 1; return Math.max(1, Math.round(r.n / 8)); }
  function renderRecette() {
    var r = O.R[RC.id], fac = facteurDe(r, RC), m = O.match(r, haveSet()), ci = catInfo(r), fav = !!S.favs[r.id];
    var nf = Object.keys(S.frigo).length;
    var st = '';
    if (nf) {
      st = m.missing.length === 0 ? '<div class="status ok"><span class="emo">✅</span><div><b>Tu as tout ce qu\'il faut !</b><br>Plus qu\'à t\'y mettre.</div></div>'
        : '<div class="status warn"><span class="emo">🛒</span><div><b>Il te manque ' + m.missing.length + ' ingrédient' + (m.missing.length > 1 ? 's' : '') + ' :</b> ' + m.missing.map(function (id) { return esc(O.ING[id].nom.toLowerCase()); }).join(', ') + '</div></div>';
    }
    var ings = r.ing.map(function (i, k) {
      var L = O.ligne(i, fac), d = O.ING[i.id];
      if (d.t) return '';
      return '<li class="' + (RC.coches[k] ? 'done' : '') + '" data-act="coche" data-k="' + k + '"><span class="ck">✓</span><span class="ie emo">' + (d.emo || '•') + '</span><span class="q">' + (L.qte || 'au goût') + '</span><span class="nm">' + esc(L.nom) + (i.prec ? ' <small>(' + esc(i.prec) + ')</small>' : '') + (i.opt ? ' <span class="opt">facultatif</span>' : '') + (S.frigo[i.id] ? '<span class="have">✓ frigo</span>' : '') + '</span></li>';
    }).join('');
    var etapes = r.et.map(function (s) { return '<li>' + etapeHTML(s, r) + '</li>'; }).join('');
    var etoiles = S.etoiles[r.id] || 0, faits = S.faits[r.id] || 0;
    var h = '<div class="sheet-in"><div class="r-hero">' + art(r, 330) +
      '<div class="r-tools"><button class="rb" data-act="close-r" aria-label="Retour">←</button><span class="sp1"></span>' +
      '<button class="rb emo" data-act="share-r" aria-label="Partager">📤</button><button class="rb emo" data-act="fav" data-id="' + r.id + '" aria-label="Favori">' + (fav ? '❤️' : '🤍') + '</button></div></div>' +
      '<div class="r-head"><div class="kicker">' + ci[2] + ' ' + ci[1] + (r.o ? ' · ' + esc(r.o) : '') + '</div><h1>' + esc(r.nom) + '</h1>' +
      '<div class="pills"><span class="pill">🔪 Prépa <b>' + duree(r.prep) + '</b></span>' + (r.cuis ? '<span class="pill">🔥 Cuisson <b>' + duree(r.cuis) + '</b></span>' : '<span class="pill">❄️ Sans cuisson</span>') +
      (r.repos ? '<span class="pill">⏳ Repos <b>' + duree(r.repos) + '</b></span>' : '') + '<span class="pill">' + difDots(r.dif) + ' ' + DIF[r.dif] + '</span><span class="pill">' + COUT[r.cout] + '</span></div>' +
      '<div class="chips wrap" style="margin-top:10px">' + Object.keys(r.tagset).filter(function (t) { return O.TAGS_LABELS[t]; }).map(function (t) { return '<span class="chip"><span class="emo">' + O.TAGS_LABELS[t][1] + '</span>' + O.TAGS_LABELS[t][0] + '</span>'; }).join('') + '</div></div>' +
      '<div class="r-body"><div class="r-side">' +
      '<div class="cta" style="margin-bottom:14px"><button class="btn main big" data-act="cook"><span class="emo">👩‍🍳</span> Mode cuisine</button>' +
      (nf && m.missing.length ? '<button class="btn big" data-act="add-miss"><span class="emo">🛒</span> Ajouter les ' + m.missing.length + ' manquant' + (m.missing.length > 1 ? 's' : '') + '</button>' : '<button class="btn big" data-act="add-all"><span class="emo">🛒</span> Tout aux courses</button>') + '</div>' +
      '<div class="box"><h2><span class="emo">🧺</span> Ingrédients</h2>' + st + scalerHTML(r) + '<ul class="ings">' + ings + '</ul>' +
      '<div class="note-fl">Touche un ingrédient pour le cocher quand il est sorti.' + (r.tagset.sg ? ' Sans gluten : vérifie quand même les étiquettes.' : '') + '</div></div>' +
      '<div class="box" style="margin-top:14px"><h2><span class="emo">🍳</span> Ustensiles</h2><div class="uts">' + r.ut.map(function (u) { var U = O.UT[u]; return '<span class="chip"><span class="emo">' + U.emo + '</span>' + esc(U.nom) + (u === 'moule' && r.moule ? ' · ' + O.nomMoule(RC.moule || r.moule) : '') + '</span>'; }).join('') + (r.ut.length ? '' : '<span class="chip">Juste un couteau et une planche 🙂</span>') + '</div></div>' +
      '</div><div class="r-main">' +
      '<div class="box"><h2><span class="emo">📋</span> Étapes</h2><ol class="etapes">' + etapes + '</ol>' +
      (r.astuce ? '<div class="astuce" style="margin-top:16px"><span class="emo">💡</span><div><b>L\'astuce :</b> ' + esc(r.astuce) + '</div></div>' : '') + '</div>' +
      '<div class="box" style="margin-top:14px"><h2><span class="emo">⭐</span> Mon avis</h2><div class="fait"><button class="btn main" data-act="fait"><span class="emo">✅</span> Je l\'ai fait !</button><span>' + (faits ? 'Fait <b>' + faits + '</b> fois' : 'Pas encore testée') + '</span>' +
      (faits ? '<button class="btn small ghost" data-act="defait" aria-label="Retirer une fois">−1</button>' : '') + '</div>' +
      '<div class="stars" style="margin-top:10px" role="group" aria-label="Note">' + [1, 2, 3, 4, 5].map(function (n) { return '<button class="emo' + (n <= etoiles ? ' on' : '') + '" data-act="etoile" data-n="' + n + '" aria-label="' + n + ' étoile' + (n > 1 ? 's' : '') + '">⭐</button>'; }).join('') + '</div>' +
      '<div class="field" style="margin-top:12px"><label for="notes">📝 Mes notes (moins de sel, cuisson plus longue…)</label><textarea id="notes" placeholder="Tes petites modifs pour la prochaine fois…">' + esc(S.notes[r.id] || '') + '</textarea></div></div>' +
      '</div></div></div>';
    $('#recette').innerHTML = h;
  }
  function etapeHTML(s, r) {
    return esc(s).replace(/\{([\d.]+)\}/g, function (_, n) { return '<button class="tchip" data-act="timer" data-min="' + n + '" data-label="' + esc(r.nom) + '">⏱ ' + O.fmtDuree(+n) + '</button>'; });
  }
  function ajouterAuxCourses(items, msg) {
    O.ajouterCourses(S.courses, items); save(); majDots(); vib(15);
    toast(msg || '🛒 Ajouté à la liste de courses');
  }

  /* ================= MODE CUISINE ================= */
  var CK = null, wakeLock = null;
  function openCook(id, i) {
    var r = O.R[id]; if (!r) return;
    if (!RC || RC.id !== id) RC = { id: id, pers: r.univ === 'plats' ? S.pers : r.n, moule: r.moule || '', mult: 1, coches: {} };
    var first = !CK || CK.id !== id;
    CK = { id: id, i: Math.max(0, Math.min(i, r.et.length)), dir: 0 };
    var el = $('#cuisine');
    if (first || !el.classList.contains('on')) {
      el.innerHTML = '<div class="ck-top"><button class="rb" data-act="ck-close" aria-label="Quitter le mode cuisine">✕</button><div class="ck-title"><b>' + esc(r.nom) + '</b><small id="ck-sub"></small></div>' +
        '<button class="rb emo" data-act="ck-ings" aria-label="Ingrédients">🧺</button><button class="rb emo" data-act="ck-voix" aria-pressed="' + S.voix + '" aria-label="Lecture à voix haute">' + (S.voix ? '🔊' : '🔈') + '</button></div>' +
        '<div class="ck-prog"><i id="ck-bar"></i></div><div class="ck-stage" id="ck-stage"></div><div class="ck-hint" id="ck-hint">Touche à droite pour avancer, à gauche pour revenir · <span class="wl" id="wl"></span></div>' +
        '<div class="ck-nav"><button class="btn" data-act="ck-prev">← Retour</button><button class="btn main" data-act="ck-next" id="ck-next">Suivant →</button></div>';
      el.classList.add('on'); document.body.classList.add('cooking');
      prendreWakeLock();
    }
    renderCookStep();
  }
  function motsIng(d) { return O.norm(d.nom).split(/[\s(),]+/).filter(function (w) { return w.length >= 4 && ['huile', 'neutre', 'fraiche', 'poudre', 'entier', 'entiere', 'boite', 'frais', 'sachet'].indexOf(w) < 0; }).slice(0, 2); }
  function renderCookStep() {
    var r = O.R[CK.id], n = r.et.length, i = CK.i, fac = facteurDe(r, RC), stage = $('#ck-stage');
    $('#ck-bar').style.width = (i / n * 100) + '%';
    $('#ck-sub').textContent = i < n ? 'Étape ' + (i + 1) + ' sur ' + n : 'Terminé !';
    var h;
    if (i < n) {
      var s = r.et[i], sn = O.norm(s), chips = [];
      r.ing.forEach(function (ing) { var d = O.ING[ing.id]; if (d.t) return; var w = motsIng(d); if (w.some(function (x) { return sn.indexOf(x) >= 0; })) { var L = O.ligne(ing, fac); chips.push('<span>' + (d.emo ? d.emo + ' ' : '') + (L.qte ? L.qte + ' · ' : '') + esc(L.nom.toLowerCase()) + '</span>'); } });
      var tms = [];
      s.replace(/\{([\d.]+)\}/g, function (_, m) { tms.push(+m); });
      h = '<div class="ck-step ' + (CK.dir > 0 ? 'in-r' : CK.dir < 0 ? 'in-l' : '') + '"><div class="ck-num">Étape ' + (i + 1) + ' / ' + n + '</div><div class="ck-txt">' + etapeHTML(s, r) + '</div>' +
        (chips.length ? '<div class="ck-ings">' + chips.slice(0, 6).join('') + '</div>' : '') +
        (tms.length ? '<div class="ck-timers">' + tms.map(function (m) { return '<button class="btn main" data-act="timer" data-min="' + m + '" data-label="' + esc(r.nom) + ' · étape ' + (i + 1) + '">⏱ Lancer ' + O.fmtDuree(m) + '</button>'; }).join('') + '</div>' : '') + '</div>';
      $('#ck-next').textContent = i === n - 1 ? 'Terminer 🎉' : 'Suivant →';
    } else {
      h = '<div class="ck-step ck-fin in-r"><div class="big-emo emo">' + (r.univ === 'plats' ? '🍽️' : '🎂') + '</div><div class="ck-txt" style="text-align:center">Bravo, c\'est prêt !<br><span style="font-size:.6em;color:var(--mut)">Bon appétit 😋</span></div>' +
        '<div class="ck-timers" style="justify-content:center"><button class="btn main" data-act="fait">✅ Je l\'ai fait (' + ((S.faits[r.id] || 0) + 1) + 'ᵉ fois)</button><button class="btn" data-act="ck-close">Revenir à la recette</button></div></div>';
      $('#ck-next').textContent = 'Fermer ✓';
    }
    stage.innerHTML = h + '<div class="ck-ingdrawer" id="ck-drawer"><h2 style="margin-bottom:8px">🧺 Ingrédients</h2><ul class="ings">' + r.ing.map(function (ing) { var d = O.ING[ing.id]; if (d.t) return ''; var L = O.ligne(ing, fac); return '<li><span class="ck" style="visibility:hidden"></span><span class="ie emo">' + (d.emo || '•') + '</span><span class="q">' + (L.qte || 'au goût') + '</span><span class="nm">' + esc(L.nom) + '</span></li>'; }).join('') + '</ul></div>';
    if (i < n && S.voix) parler(r.et[i]); else if (i >= n && S.voix) parler('Bravo, c\'est prêt ! Bon appétit.');
  }
  function cookNav(d) {
    if (!CK) return;
    var r = O.R[CK.id], ni = CK.i + d;
    if (ni < 0) { vib(30); return; }
    if (ni > r.et.length) { closeCook(); return; }
    CK.i = ni; CK.dir = d; vib(10);
    try { history.replaceState(null, '', '#c/' + CK.id + '/' + ni); } catch (e) {}
    renderCookStep();
  }
  function closeCook(fromRoute) {
    var el = $('#cuisine'); if (!el.classList.contains('on')) return;
    el.classList.remove('on'); document.body.classList.remove('cooking');
    var id = CK && CK.id; CK = null;
    relacherWakeLock(); try { speechSynthesis.cancel(); } catch (e) {}
    if (!fromRoute && id) { try { history.replaceState(null, '', '#r/' + id); } catch (e) {} openRecette(id); }
  }
  function prendreWakeLock() {
    var wl = $('#wl');
    if (!('wakeLock' in navigator)) { if (wl) wl.textContent = ''; return; }
    navigator.wakeLock.request('screen').then(function (l) { wakeLock = l; if ($('#wl')) $('#wl').textContent = '📱 écran toujours allumé'; l.addEventListener('release', function () { wakeLock = null; }); }).catch(function () {});
  }
  function relacherWakeLock() { if (wakeLock) { try { wakeLock.release(); } catch (e) {} wakeLock = null; } }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && CK && !wakeLock) prendreWakeLock(); });
  var voixFr = null;
  function choisirVoix() { try { var v = speechSynthesis.getVoices(); voixFr = v.filter(function (x) { return /^fr(-|_|$)/i.test(x.lang); }).sort(function (a, b) { return (b.lang === 'fr-FR') - (a.lang === 'fr-FR') || (b.localService) - (a.localService); })[0] || null; } catch (e) {} }
  if ('speechSynthesis' in window) { choisirVoix(); try { speechSynthesis.onvoiceschanged = choisirVoix; } catch (e) {} }
  function parler(txt) {
    if (!('speechSynthesis' in window)) return;
    try { speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(O.etapeParole(txt)); u.lang = 'fr-FR'; if (voixFr) u.voice = voixFr; u.rate = 1; speechSynthesis.speak(u); } catch (e) {}
  }
  (function swipe() {
    var x0 = 0, y0 = 0, t0 = 0, moved = false;
    var el = $('#cuisine');
    el.addEventListener('touchstart', function (e) { var t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; t0 = Date.now(); moved = false; }, { passive: true });
    el.addEventListener('touchend', function (e) {
      var t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.4 && Date.now() - t0 < 700) { moved = true; cookNav(dx < 0 ? 1 : -1); e.preventDefault(); }
    });
    el.addEventListener('click', function (e) {
      if (moved) { moved = false; return; }
      if (e.target.closest('button, a, .ck-ingdrawer, .ck-top, .ck-nav')) return;
      var stage = e.target.closest('#ck-stage'); if (!stage) return;
      var dr = $('#ck-drawer'); if (dr && dr.classList.contains('on')) { dr.classList.remove('on'); return; }
      var rc = stage.getBoundingClientRect();
      cookNav(e.clientX - rc.left < rc.width / 3 ? -1 : 1);
    });
  })();

  /* ================= MINUTEURS ================= */
  var actx = null, alarmT = 0, titleT = 0, titreBase = document.title;
  function audio() { try { if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (e) {} return actx; }
  function bip() {
    var a = audio(); if (!a) return;
    [0, 0.18, 0.36, 0.7].forEach(function (dt, k) {
      var o = a.createOscillator(), g = a.createGain(), t = a.currentTime + dt;
      o.type = 'triangle'; o.frequency.value = k === 3 ? 1320 : 880;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + 0.18);
    });
  }
  function lancerTimer(min, label) {
    audio();
    S.timers.push({ id: Date.now() + '-' + Math.floor(Math.random() * 1e4), label: label || 'Minuteur', end: Date.now() + min * 60000, dur: min * 60000, fini: false, debutAlarme: 0 });
    save(); renderDock(); vib(20); toast('⏱ Minuteur lancé : ' + O.fmtDuree(min));
    if ('Notification' in window && Notification.permission === 'default') { try { Notification.requestPermission(); } catch (e) {} }
  }
  function fmtRest(ms) { var s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), ss = s % 60; return (h ? h + ':' + (m < 10 ? '0' : '') : '') + m + ':' + (ss < 10 ? '0' : '') + ss; }
  function renderDock() {
    var d = $('#dock');
    d.innerHTML = S.timers.map(function (t) {
      return '<div class="tmr' + (t.fini ? ' fini' : '') + '" data-tid="' + t.id + '"><span class="ring"><b class="emo">' + (t.fini ? '⏰' : '⏱') + '</b></span><span class="tt"><b>' + (t.fini ? "C'est prêt !" : fmtRest(t.end - Date.now())) + '</b><small>' + esc(t.label) + '</small></span>' +
        (t.fini ? '<button class="okb" data-act="t-ok" data-tid="' + t.id + '">OK</button>' : '<button data-act="t-plus" data-tid="' + t.id + '" aria-label="Ajouter une minute">+1</button><button data-act="t-ok" data-tid="' + t.id + '" aria-label="Annuler">✕</button>') + '</div>';
    }).join('');
    tickTimers();
  }
  function tickTimers() {
    var now = Date.now(), sonne = false, chg = false;
    S.timers.forEach(function (t) {
      var rest = t.end - now;
      if (!t.fini && rest <= 0) { t.fini = true; t.debutAlarme = now; chg = true; notifier(t); }
      if (t.fini && now - t.debutAlarme < 180000) sonne = true;
      var el = document.querySelector('.tmr[data-tid="' + t.id + '"]');
      if (el && !t.fini) { el.querySelector('.tt b').textContent = fmtRest(rest); el.querySelector('.ring').style.setProperty('--p', Math.min(1, 1 - rest / t.dur)); }
    });
    if (chg) { save(); renderDock(); return; }
    if (sonne && !alarmT) { alarme(); alarmT = setInterval(alarme, 1400); titleT = setInterval(function () { document.title = document.title.indexOf('⏰') === 0 ? titreBase : "⏰ C'est prêt !"; }, 800); }
    if (!sonne && alarmT) { clearInterval(alarmT); clearInterval(titleT); alarmT = titleT = 0; document.title = titreBase; }
  }
  function alarme() { bip(); vib([300, 120, 300, 120, 500]); }
  function notifier(t) {
    titreBase = document.title.indexOf('⏰') === 0 ? titreBase : document.title;
    try { if ('Notification' in window && Notification.permission === 'granted' && document.visibilityState !== 'visible') new Notification("⏰ C'est prêt !", { body: t.label, tag: t.id }); } catch (e) {}
  }
  setInterval(tickTimers, 250);

  /* ================= FRIGO ================= */
  var PRESETS = {
    basiques: ['sel', 'poivre', 'huile', 'huile-olive', 'farine', 'sucre', 'oeuf', 'beurre', 'lait', 'ail', 'oignon'],
    placard: ['pates', 'spaghetti', 'riz', 'tomates-pelees', 'coulis-tomate', 'concentre-tomate', 'thon', 'bouillon-legumes', 'moutarde', 'vinaigre', 'herbes-provence', 'lentilles', 'semoule', 'maizena', 'chapelure', 'curry', 'cumin', 'paprika', 'laurier', 'thym', 'sauce-soja'],
    patisserie: ['farine', 'sucre', 'cassonade', 'sucre-glace', 'sucre-vanille', 'levure', 'chocolat-noir', 'cacao', 'beurre', 'oeuf', 'lait', 'extrait-vanille', 'maizena', 'amandes-poudre', 'pepites', 'cannelle', 'sel']
  };
  O.FRIGO_DEMO = PRESETS.basiques.concat(['spaghetti', 'pates', 'lardons', 'parmesan', 'creme-liquide', 'champignon', 'tomate-cerise', 'emmental', 'jambon', 'coquillettes', 'creme', 'pomme-de-terre', 'carotte', 'poulet-blanc', 'riz', 'chocolat-noir', 'levure', 'yaourt', 'sucre-vanille', 'pomme', 'cannelle', 'cassonade', 'echalote', 'moutarde', 'moutarde-ancienne', 'muscade', 'pesto', 'basilic', 'tomate', 'courgette', 'fromage-frais', 'citron', 'herbes-provence', 'coulis-tomate', 'thon', 'origan']);
  var frigoQ = '';
  function renderFrigo() {
    var el = $('#v-frigo'), have = haveSet(), nb = Object.keys(have).length;
    var list = O.parUnivers(S.u), cl = O.classer(list, have);
    var tout = cl.filter(function (x) { return x.m.missing.length === 0; }).length, un = cl.filter(function (x) { return x.m.missing.length === 1; }).length;
    el.innerHTML = '<div class="section-h"><h2>🧊 Mon frigo</h2><span style="color:var(--mut);font-size:14px">Coche ce que tu as à la maison</span></div>' +
      '<div class="f-sum"><div><b>' + nb + '</b><small>ingrédients cochés</small></div><div><b>' + tout + '</b><small>recettes faisables</small></div><div><b>' + un + '</b><small>à 1 ingrédient près</small></div></div>' +
      '<div class="hero-row" style="margin-bottom:10px"><button class="btn main" data-act="voir-faisable"' + (nb ? '' : ' disabled') + '>👀 Voir ce que je peux cuisiner</button></div>' +
      '<div class="chips"><button class="chip" data-act="preset" data-p="basiques"><span class="emo">🧂</span>+ Basiques</button><button class="chip" data-act="preset" data-p="placard"><span class="emo">🥫</span>+ Placard de base</button><button class="chip" data-act="preset" data-p="patisserie"><span class="emo">🧁</span>+ Pâtisserie</button><button class="chip" data-act="frigo-vider"><span class="emo">🗑️</span>Tout décocher</button></div>' +
      '<div class="search"><span class="ico emo">🔎</span><input id="fq" type="search" placeholder="Cherche un ingrédient : crème, courgette…" value="' + esc(frigoQ) + '" autocomplete="off" aria-label="Chercher un ingrédient"></div>' +
      '<div id="f-list"></div>';
    renderFrigoList();
  }
  function renderFrigoList() {
    var box = $('#f-list'); if (!box) return;
    var toks = O.norm(frigoQ).split(/\s+/).filter(Boolean), h = '';
    O.RAYONS.forEach(function (ry) {
      var items = O.ING_LIST.filter(function (d) { return d.cat === ry[0] && !d.t && toks.every(function (t) { return d.norm.indexOf(t) >= 0; }); })
        .sort(function (a, b) { return b.n - a.n || a.nom.localeCompare(b.nom, 'fr'); });
      if (!items.length) return;
      var c = items.filter(function (d) { return S.frigo[d.id]; }).length;
      h += '<div class="f-cat"><span class="emo">' + ry[2] + '</span>' + ry[1] + ' <small>' + (c ? c + ' / ' : '') + items.length + '</small></div><div class="f-grid">' +
        items.map(function (d) { return '<button class="ing-t" data-act="ing" data-id="' + d.id + '" aria-pressed="' + !!S.frigo[d.id] + '"><span class="emo">' + (d.emo || ry[2]) + '</span>' + esc(d.nom.replace(/\s*\(.*\)$/, '')) + '</button>'; }).join('') + '</div>';
    });
    box.innerHTML = h || '<div class="empty"><span class="emo">🔍</span>Aucun ingrédient ne correspond.</div>';
  }
  function majFrigoSum() {
    var have = haveSet(), nb = Object.keys(have).length, cl = O.classer(O.parUnivers(S.u), have);
    var b = $$('#v-frigo .f-sum b');
    if (b.length === 3) { b[0].textContent = nb; b[1].textContent = cl.filter(function (x) { return !x.m.missing.length; }).length; b[2].textContent = cl.filter(function (x) { return x.m.missing.length === 1; }).length; }
    var v = $('[data-act="voir-faisable"]'); if (v) v.disabled = !nb;
    majDots();
  }

  /* ================= SEMAINE ================= */
  function poolSemaine() { var f = S.f.plats || {}; return O.filtrer(O.parUnivers('plats'), { tags: f.tags, tmax: f.tmax, dif: f.dif, cout: f.cout }); }
  function genererSemaine(seed) {
    var locks = S.semaine.locks || [], locked = (S.semaine.ids || []).map(function (id, i) { return locks[i] ? id : null; });
    S.semaine.ids = O.menuSemaine(poolSemaine(), { seed: seed == null ? Date.now() : seed, have: haveSet(), preferFrigo: Object.keys(S.frigo).length > 0, locked: locked });
    save();
  }
  function rerollJour(d) {
    var ids = S.semaine.ids.slice(), old = ids[d]; ids[d] = null;
    var pool = poolSemaine().filter(function (r) { return r.id !== old; });
    var res = O.menuSemaine(pool, { seed: Date.now(), have: haveSet(), preferFrigo: false, locked: ids });
    if (res[d]) { S.semaine.ids[d] = res[d]; save(); renderSemaine(d); } else toast('Pas d\'autre idée avec ces filtres 😅');
  }
  function itemsSemaine() {
    var items = [];
    S.semaine.ids.forEach(function (id) { if (!id) return; var r = O.R[id]; items = items.concat(O.itemsRecette(r, S.pers / r.n, S.semSauf ? haveSet() : null)); });
    return items;
  }
  function renderSemaine(spinDay) {
    var el = $('#v-semaine');
    if (!S.semaine.ids || S.semaine.ids.length !== 7 || S.semaine.ids.some(function (id) { return id && !O.R[id]; })) { S.semaine.locks = []; genererSemaine(); }
    var f = S.f.plats || {}, actifs = (f.tags || []).map(function (t) { return O.TAGS_LABELS[t][1] + ' ' + O.TAGS_LABELS[t][0]; });
    if (f.tmax) actifs.push('⏱ ≤ ' + f.tmax + ' min');
    var have = haveSet(), nf = Object.keys(have).length;
    var jours = S.semaine.ids.map(function (id, d) {
      if (!id) return '<div class="jour"><div class="art" style="background:var(--card2)"></div><div><div class="j">' + JOURS[d] + '</div><h3>Pas assez de recettes avec ces filtres</h3></div><div class="acts"></div></div>';
      var r = O.R[id], m = O.match(r, have), lock = !!(S.semaine.locks || [])[d];
      return '<div class="jour' + (spinDay === d ? ' spin' : '') + '" style="animation-delay:' + d * 45 + 'ms"><div data-act="open" data-id="' + id + '">' + art(r, 86) + '</div><div style="min-width:0"><div class="j">' + JOURS[d] + '</div><h3 data-act="open" data-id="' + id + '">' + esc(r.nom) + '</h3>' +
        '<div class="meta">⏱ ' + duree(r.tot) + ' · ' + DIF[r.dif] + ' · ' + COUT[r.cout] + (nf ? ' · ' + (m.missing.length ? '<span style="color:var(--warn)">manque ' + m.missing.length + '</span>' : '<span style="color:var(--ok)">tout ✓</span>') : '') + '</div></div>' +
        '<div class="acts"><button class="emo" data-act="j-lock" data-d="' + d + '" aria-pressed="' + lock + '" aria-label="' + (lock ? 'Déverrouiller' : 'Garder ce plat') + '">' + (lock ? '🔒' : '🔓') + '</button><button class="emo" data-act="j-roll" data-d="' + d + '" aria-label="Changer ce plat">🎲</button></div></div>';
    }).join('');
    var tmp = O.ajouterCourses([], itemsSemaine()), groupes = O.grouperCourses(tmp);
    el.innerHTML = '<div class="section-h"><h2>📅 Menu de la semaine</h2><div class="stepper"><button data-act="pers" data-d="-1" aria-label="Moins">−</button><span>🍽️ ' + S.pers + ' pers.</span><button data-act="pers" data-d="1" aria-label="Plus">+</button></div></div>' +
      '<p style="color:var(--mut);margin:0 0 10px;font-size:14px">7 dîners variés' + (actifs.length ? ', avec tes filtres : <b>' + actifs.join(', ') + '</b>' : '') + '. 🔒 garde un plat, 🎲 le change.' + (nf ? ' Les recettes faisables avec ton frigo passent en premier.' : '') + '</p>' +
      '<div class="hero-row" style="margin-bottom:12px"><button class="btn main" data-act="sem-new"><span class="emo">🎲</span> Nouveau menu</button><button class="btn" data-act="tab" data-t="idees">⚙️ Filtres</button></div>' +
      '<div class="jours">' + jours + '</div>' +
      '<div class="box" style="margin-top:16px"><h2><span class="emo">🛒</span> Les courses de la semaine</h2>' +
      '<label class="switch" style="margin-bottom:10px"><input type="checkbox" id="sw-sauf"' + (S.semSauf ? ' checked' : '') + '><i></i>Sans ce que j\'ai déjà dans mon frigo</label>' +
      '<p style="color:var(--mut);font-size:14px;margin:4px 0 10px"><b>' + tmp.length + ' articles</b> pour ' + S.pers + ' personne' + (S.pers > 1 ? 's' : '') + ', quantités additionnées.</p>' +
      '<button class="btn main" data-act="sem-courses"' + (tmp.length ? '' : ' disabled') + '>🛒 Tout ajouter à ma liste</button>' +
      '<details style="margin-top:12px"><summary style="cursor:pointer;color:var(--mut)">Voir la liste</summary>' + groupes.map(function (g) { return '<div class="c-group"><h3><span class="emo">' + g.r.emo + '</span>' + g.r.nom + '</h3>' + g.items.map(function (it) { return '<div style="display:flex;justify-content:space-between;gap:10px;padding:4px 0;border-bottom:1px dashed var(--line);font-size:14px"><span>' + esc(O.nomCourses(it)) + '</span><b style="white-space:nowrap">' + O.qteCourses(it) + '</b></div>'; }).join('') + '</div>'; }).join('') + '</details></div>';
  }

  /* ================= ATELIER (gâteaux) ================= */
  var SUBS = [
    ['1 œuf', '½ banane écrasée, ou 60 g de compote', 'Gâteaux moelleux. Ou 1 c. à soupe de graines de lin moulues + 3 c. à soupe d\'eau (attendre 10 min).'],
    ['100 g de beurre', '80 ml d\'huile neutre', 'Parfait dans les gâteaux et muffins. Ou 120 g de compote pour alléger (texture plus dense).'],
    ['Lait', 'Même quantité de boisson végétale', 'Ou moitié eau, moitié crème liquide.'],
    ['20 cl de crème liquide', '20 cl de crème végétale ou de lait de coco', 'Ne monte pas en chantilly sauf crème « spéciale fouet ».'],
    ['Crème fraîche', 'Yaourt à la grecque ou fromage blanc', 'Hors cuisson à feu vif (ça tranche).'],
    ['25 cl de babeurre', '25 cl de lait + 1 c. à soupe de jus de citron', 'Laisse reposer 10 minutes.'],
    ['1 sachet de levure chimique', '½ c. à café de bicarbonate + 1 c. à soupe de jus de citron', 'Enfourne vite après le mélange.'],
    ['100 g de sucre', '75 g de miel ou de sirop d\'érable', 'Retire 2 c. à soupe de liquide, baisse le four de 10 °C.'],
    ['Sucre glace', 'Sucre en poudre mixé très finement', 'Ajoute une pincée de maïzena pour éviter les grumeaux.'],
    ['Cassonade', 'Sucre blanc + ½ c. à café de miel', 'Pour garder le côté caramel.'],
    ['Farine de blé (sans gluten)', '60 % farine de riz + 40 % fécule de maïs', 'Ou poudre d\'amande dans les gâteaux denses (brownie, fondant).'],
    ['100 g de chocolat noir', '35 g de cacao + 30 g de beurre + 40 g de sucre', 'Version dépannage, un peu moins fondante.'],
    ['Maïzena', 'Le double de farine', 'La farine épaissit deux fois moins.'],
    ['2 feuilles de gélatine', '2 g d\'agar-agar', 'L\'agar-agar doit bouillir 1 minute. Version végétarienne !'],
    ['Mascarpone', 'Ricotta + un peu de crème, ou fromage frais', 'Un peu moins riche, très bien dans le tiramisu.'],
    ['Poudre d\'amande', 'Noisettes mixées, ou même poids de farine', 'La farine rend le gâteau moins moelleux.'],
    ['1 gousse de vanille', '1 c. à café d\'extrait ou 1 sachet de sucre vanillé', ''],
    ['Pas de moule à la bonne taille', 'Le convertisseur de moule juste au-dessus', 'Multiplie les quantités par le coefficient.'],
    ['Blancs qui ne montent pas', 'Une pincée de sel, quelques gouttes de citron', 'Bol bien propre et sec, sans une trace de jaune.']
  ];
  var BASES = [
    { id: 'choco', nom: 'Moelleux au chocolat', emo: '🍫', cuis: '30 min à 180 °C', ing: [['chocolat-noir', 200, 'g'], ['beurre', 150, 'g'], ['sucre', 150, 'g'], ['oeuf', 4, ''], ['farine', 80, 'g']] },
    { id: 'vanille', nom: 'Molly cake vanille (bien ferme, idéal à étages)', emo: '🍰', cuis: '40 min à 160 °C', ing: [['oeuf', 4, ''], ['sucre', 250, 'g'], ['farine', 250, 'g'], ['levure', 1, 'sachet'], ['creme-liquide', 20, 'cl'], ['beurre', 100, 'g'], ['extrait-vanille', 1, 'cs']] },
    { id: 'genoise', nom: 'Génoise légère', emo: '☁️', cuis: '25 min à 180 °C', ing: [['oeuf', 5, ''], ['sucre', 150, 'g'], ['farine', 150, 'g'], ['sucre-vanille', 1, 'sachet']] },
    { id: 'yaourt', nom: 'Gâteau au yaourt (le plus simple)', emo: '🥛', cuis: '35 min à 180 °C', ing: [['yaourt', 1, ''], ['sucre', 250, 'g'], ['farine', 180, 'g'], ['oeuf', 3, ''], ['huile', 6, 'cl'], ['levure', 1, 'sachet']] }
  ];
  var GARNIS = [
    { id: 'ganache', nom: 'Ganache chocolat', emo: '🍫', ing: [['chocolat-noir', 150, 'g'], ['creme-liquide', 15, 'cl']] },
    { id: 'fruits', nom: 'Crème mascarpone & fruits rouges', emo: '🍓', ing: [['mascarpone', 125, 'g'], ['creme-liquide', 20, 'cl'], ['sucre-glace', 40, 'g'], ['fruits-rouges', 200, 'g']] },
    { id: 'confiture', nom: 'Confiture de framboises', emo: '🍯', ing: [['confiture', 150, 'g']] },
    { id: 'citron', nom: 'Crème au citron (lemon curd)', emo: '🍋', ing: [['citron', 2, ''], ['oeuf', 2, ''], ['sucre', 80, 'g'], ['beurre', 50, 'g']] },
    { id: 'tartiner', nom: 'Pâte à tartiner', emo: '🌰', ing: [['pate-tartiner', 200, 'g']] }
  ];
  var NAPPES = [
    { id: 'montee', nom: 'Ganache montée chocolat blanc', emo: '🤍', ing: [['chocolat-blanc', 150, 'g'], ['creme-liquide', 30, 'cl']] },
    { id: 'miroir', nom: 'Glaçage chocolat brillant', emo: '✨', ing: [['chocolat-noir', 150, 'g'], ['creme-liquide', 15, 'cl'], ['beurre', 20, 'g']] },
    { id: 'mascarpone', nom: 'Crème mascarpone vanille', emo: '🍦', ing: [['mascarpone', 250, 'g'], ['creme-liquide', 25, 'cl'], ['sucre-glace', 60, 'g']] },
    { id: 'cheese', nom: 'Glaçage fromage frais (façon carrot cake)', emo: '🧀', ing: [['fromage-frais', 200, 'g'], ['beurre', 50, 'g'], ['sucre-glace', 120, 'g']] },
    { id: 'simple', nom: 'Sucre glace & fruits frais', emo: '🍓', ing: [['sucre-glace', 30, 'g'], ['fraise', 250, 'g']] }
  ];
  var DECOS = ['Bougies chiffres et couronne de fruits rouges', 'Pluie de Smarties sur le glaçage encore mou', 'Drip cake : de la ganache qui coule sur les bords', 'Prénom écrit au chocolat fondu avec un cornet en papier', 'Copeaux de chocolat faits à l\'économe', 'Petites meringues maison posées sur le dessus', 'Vermicelles colorés collés tout autour à la main', 'Fruits frais coupés en éventail', 'Sucre glace au pochoir (napperon en papier)', 'Figurines propres emballées dans du film alimentaire', 'Guimauves et bonbons en arc-en-ciel', 'Biscuits sablés découpés en forme de chiffre', 'Fleurs comestibles et feuilles de menthe', 'Paillettes alimentaires dorées pour l\'effet waouh'];
  var AT = { de: 'r24', vers: 'r28', rec: '', base: 'choco', garni: 'ganache', nappe: 'montee', inv: 12, decoSeed: 1, usV: 1, usU: 'cup', usI: 'farine', gV: 250, gI: 'farine', four: 180, sq: '' };
  function anniv() {
    var fac = Math.max(0.5, AT.inv / 10), aire = O.aireMoule('r22') * fac, moules;
    if (aire <= O.aireMoule('r30') * 1.05) moules = [O.mouleProche(aire, 'r')];
    else if (AT.inv <= 30) moules = [O.mouleProche(aire, 'x')];
    else moules = [O.mouleProche(aire * 0.6, 'r'), O.mouleProche(aire * 0.4, 'r')];
    return { fac: fac, moules: moules };
  }
  function lignesAT(list, fac) { return list.map(function (x) { var d = O.ING[x[0]], L = O.ligne({ id: x[0], q: x[1], u: x[2] }, fac); return '<li><span class="ck" style="visibility:hidden"></span><span class="ie emo">' + (d.emo || '•') + '</span><span class="q">' + L.qte + '</span><span class="nm">' + esc(L.nom) + '</span></li>'; }).join(''); }
  function renderAtelier() {
    var el = $('#v-atelier'), fm = O.facteurMoule(AT.de, AT.vers);
    var desserts = O.parUnivers('gateaux').filter(function (r) { return r.moule; });
    var optM = function (sel) { return O.MOULES.map(function (m) { return '<option value="' + m + '"' + (m === sel ? ' selected' : '') + '>' + O.nomMoule(m) + '</option>'; }).join(''); };
    var recM = AT.rec && O.R[AT.rec];
    var an = anniv(), B = BASES.filter(function (b) { return b.id === AT.base; })[0], G = GARNIS.filter(function (b) { return b.id === AT.garni; })[0], N = NAPPES.filter(function (b) { return b.id === AT.nappe; })[0];
    var decos = O.shuffle(DECOS, O.rng(AT.decoSeed)).slice(0, 4);
    var usRes = O.versMetrique(AT.usV, AT.usU, AT.usI), us2 = O.versUS(AT.gV, AT.gI);
    var cupIng = Object.keys(O.CUP);
    var th = O.cVersTh(AT.four);
    var subs = SUBS.filter(function (s) { return !AT.sq || O.norm(s.join(' ')).indexOf(O.norm(AT.sq)) >= 0; });
    el.innerHTML = '<div class="section-h"><h2>🧁 L\'atelier pâtissier</h2><span style="color:var(--mut);font-size:14px">Les outils qui sauvent un gâteau</span></div><div class="atelier">' +
      /* moule */
      '<div class="box tool" id="t-moule"><h2><span class="emo">📐</span> Convertisseur de moule</h2><p class="sub">Ta recette est prévue pour un autre moule ? On recalcule tout selon la surface.</p>' +
      '<div class="row2"><div class="field"><label for="at-de">Moule de la recette</label><select id="at-de" data-at="de">' + optM(AT.de) + '</select></div><div class="field"><label for="at-vers">Ton moule</label><select id="at-vers" data-at="vers">' + optM(AT.vers) + '</select></div></div>' +
      '<div class="result"><div class="big">× ' + O.fmtNum(Math.round(fm * 100) / 100) + '</div><div style="font-size:14px;margin-top:4px">' + (Math.abs(fm - 1) < 0.04 ? 'Même surface : garde la recette telle quelle.' : 'Multiplie <b>toutes</b> les quantités par ' + O.fmtNum(Math.round(fm * 100) / 100) + ' pour garder la même épaisseur. ' + (fm > 1 ? 'Sinon le gâteau sera plus fin : retire 5 à 10 min de cuisson.' : 'Sinon il sera plus épais : ajoute 5 à 10 min de cuisson et vérifie au couteau.')) + '</div></div>' +
      '<div class="field" style="margin-top:12px"><label for="at-rec">Appliquer à une recette</label><select id="at-rec" data-at="rec"><option value="">— choisis un gâteau —</option>' + desserts.map(function (r) { return '<option value="' + r.id + '"' + (r.id === AT.rec ? ' selected' : '') + '>' + esc(r.nom) + ' (' + O.nomMoule(r.moule) + ')</option>'; }).join('') + '</select></div>' +
      (recM ? '<ul class="ings">' + recM.ing.map(function (i) { var d = O.ING[i.id], L = O.ligne(i, O.facteurMoule(recM.moule, AT.vers)); return '<li><span class="ck" style="visibility:hidden"></span><span class="ie emo">' + (d.emo || '•') + '</span><span class="q">' + (L.qte || 'au goût') + '</span><span class="nm">' + esc(L.nom) + '</span></li>'; }).join('') + '</ul><button class="btn small" data-act="open" data-id="' + recM.id + '">Ouvrir la recette →</button>' : '') + '</div>' +
      /* anniversaire */
      '<div class="box tool" id="t-anniv"><h2><span class="emo">🎂</span> Gâteau d\'anniversaire</h2><p class="sub">Choisis, on calcule les quantités pour tout le monde.</p>' +
      '<div class="field"><label>Combien d\'invités ?</label><div class="stepper"><button data-act="inv" data-d="-2" aria-label="Moins">−</button><span>🎉 ' + AT.inv + ' parts</span><button data-act="inv" data-d="2" aria-label="Plus">+</button></div></div>' +
      '<div class="field"><label for="at-base">La base</label><select id="at-base" data-at="base">' + BASES.map(function (b) { return '<option value="' + b.id + '"' + (b.id === AT.base ? ' selected' : '') + '>' + b.emo + ' ' + b.nom + '</option>'; }).join('') + '</select></div>' +
      '<div class="row2"><div class="field"><label for="at-garni">La garniture</label><select id="at-garni" data-at="garni">' + GARNIS.map(function (b) { return '<option value="' + b.id + '"' + (b.id === AT.garni ? ' selected' : '') + '>' + b.emo + ' ' + b.nom + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label for="at-nappe">Le dessus</label><select id="at-nappe" data-at="nappe">' + NAPPES.map(function (b) { return '<option value="' + b.id + '"' + (b.id === AT.nappe ? ' selected' : '') + '>' + b.emo + ' ' + b.nom + '</option>'; }).join('') + '</select></div></div>' +
      '<div class="result" style="margin-bottom:12px"><b>📐 Moule conseillé :</b> ' + an.moules.map(O.nomMoule).join(' + ') + (an.moules.length > 1 ? ' (2 étages, à empiler)' : '') + '<br><b>🔥 Cuisson :</b> ' + B.cuis + (an.fac > 1.3 ? ', un peu plus long pour un grand moule (vérifie au couteau)' : '') + '<br><span style="font-size:13px;color:var(--mut)">Coupe la base en 2 disques pour la garnir.</span></div>' +
      '<h3 style="font-size:16px;margin:8px 0 2px">' + B.emo + ' ' + B.nom + '</h3><ul class="ings">' + lignesAT(B.ing, an.fac) + '</ul>' +
      '<h3 style="font-size:16px;margin:10px 0 2px">' + G.emo + ' ' + G.nom + '</h3><ul class="ings">' + lignesAT(G.ing, an.fac) + '</ul>' +
      '<h3 style="font-size:16px;margin:10px 0 2px">' + N.emo + ' ' + N.nom + '</h3><ul class="ings">' + lignesAT(N.ing, an.fac) + '</ul>' +
      '<h3 style="font-size:16px;margin:12px 0 2px">✨ Idées de déco <button class="btn small ghost" data-act="deco" aria-label="Autres idées">🎲</button></h3><ul class="deco-list">' + decos.map(function (d) { return '<li>' + esc(d) + '</li>'; }).join('') + '</ul>' +
      '<p style="font-size:13px;color:var(--mut)">⏰ Le plan : la veille, cuis la base et prépare la ganache montée (elle doit reposer une nuit). Le jour J, garnis, nappe et décore 2 h avant.</p>' +
      '<button class="btn main" data-act="anniv-courses">🛒 Tout ajouter aux courses</button></div>' +
      /* US */
      '<div class="box tool"><h2><span class="emo">🇺🇸</span> Unités US ↔ françaises</h2><p class="sub">Pour les recettes américaines en cups, sticks et °F.</p>' +
      '<div class="row2"><div class="field"><label for="at-usv">Quantité</label><input id="at-usv" data-at="usV" type="number" step="0.25" min="0" value="' + AT.usV + '" inputmode="decimal"></div><div class="field"><label for="at-usu">Unité</label><select id="at-usu" data-at="usU">' + [['cup', 'cup'], ['tbsp', 'tbsp (c. à soupe)'], ['tsp', 'tsp (c. à café)'], ['stick', 'stick de beurre'], ['oz', 'oz (once)'], ['lb', 'lb (livre)'], ['floz', 'fl oz (liquide)'], ['f', '°F']].map(function (u) { return '<option value="' + u[0] + '"' + (u[0] === AT.usU ? ' selected' : '') + '>' + u[1] + '</option>'; }).join('') + '</select></div></div>' +
      '<div class="field"><label for="at-usi">Ingrédient (pour les cups et cuillères)</label><select id="at-usi" data-at="usI"><option value="">Liquide (eau, lait…)</option>' + cupIng.map(function (i) { return '<option value="' + i + '"' + (i === AT.usI ? ' selected' : '') + '>' + esc(O.ING[i].nom) + '</option>'; }).join('') + '</select></div>' +
      '<div class="result"><div class="big">' + (usRes.u === '°C' ? usRes.v + ' °C <span style="font-size:.55em">(th. ' + O.fmtNum(O.cVersTh(usRes.v)) + ')</span>' : O.fmtNum(Math.round(usRes.v)) + ' ' + usRes.u) + '</div></div>' +
      '<div class="row2" style="margin-top:12px"><div class="field"><label for="at-gv">Et dans l\'autre sens (g ou ml)</label><input id="at-gv" data-at="gV" type="number" min="0" step="5" value="' + AT.gV + '" inputmode="decimal"></div><div class="field"><label for="at-gi">de…</label><select id="at-gi" data-at="gI"><option value="">Liquide (ml)</option>' + cupIng.map(function (i) { return '<option value="' + i + '"' + (i === AT.gI ? ' selected' : '') + '>' + esc(O.ING[i].nom) + '</option>'; }).join('') + '</select></div></div>' +
      '<div class="result"><div class="big" style="font-size:24px">≈ ' + O.fmtCup(us2.cups) + '</div><div style="font-size:13px;color:var(--mut)">soit ' + O.fmtNum(Math.round(us2.tbsp * 2) / 2) + ' tbsp · 1 cup = 240 ml · 1 tbsp = 15 ml · 1 stick = 113 g de beurre</div></div></div>' +
      /* four */
      '<div class="box tool"><h2><span class="emo">🌡️</span> Four : °C, thermostat, °F</h2><p class="sub">Th. 6 = 180 °C : on multiplie par 30.</p>' +
      '<input type="range" id="at-four" data-at="four" min="30" max="300" step="5" value="' + AT.four + '" aria-label="Température en degrés Celsius">' +
      '<div class="result" style="margin-top:8px;display:flex;gap:18px;flex-wrap:wrap;align-items:baseline"><div class="big">' + AT.four + ' °C</div><div><b>Th. ' + O.fmtNum(th) + '</b> · ' + O.cVersF(AT.four) + ' °F</div><div style="font-size:13px;color:var(--mut);width:100%">' + usageFour(AT.four) + '</div></div>' +
      '<div class="th-table">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (t) { return '<button data-act="th" data-v="' + t + '" class="' + (Math.abs(th - t) < 0.3 ? 'on' : '') + '"><b>th. ' + t + '</b>' + O.thVersC(t) + ' °C</button>'; }).join('') + '</div></div>' +
      /* substitutions */
      '<div class="box tool" style="grid-column:1/-1"><h2><span class="emo">🔄</span> Il me manque… je remplace par</h2>' +
      '<div class="search"><span class="ico emo">🔎</span><input id="at-sq" type="search" placeholder="œuf, beurre, levure…" value="' + esc(AT.sq) + '" aria-label="Chercher une substitution"></div>' +
      '<table class="subs"><tbody>' + subs.map(function (s) { return '<tr><td>' + esc(s[0]) + '</td><td>→ <b>' + esc(s[1]) + '</b>' + (s[2] ? '<br><small style="color:var(--mut)">' + esc(s[2]) + '</small>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div>' +
      '</div>';
  }
  function usageFour(c) {
    if (c <= 100) return 'Séchage : meringues, fruits secs.';
    if (c <= 140) return 'Très doux : crèmes brûlées, cuissons lentes.';
    if (c <= 165) return 'Doux : cheesecake, flans, crèmes au bain-marie.';
    if (c <= 185) return 'La température reine : la plupart des gâteaux, cakes et tartes.';
    if (c <= 210) return 'Chaud : choux, pâte feuilletée, gratins.';
    if (c <= 240) return 'Très chaud : pains, pizzas, gratiner.';
    return 'Maximum : pizzas et grillades sous le gril.';
  }

  /* ================= COURSES ================= */
  function renderCourses() {
    var el = $('#v-courses'), L = S.courses, actifs = L.filter(function (x) { return !x.ok; }), faits = L.filter(function (x) { return x.ok; });
    var h = '<div class="section-h"><h2>🛒 Liste de courses</h2><div class="hero-row"><button class="btn small" data-act="c-share"' + (actifs.length ? '' : ' disabled') + '>📤 Partager</button></div></div>' +
      '<form class="c-add" id="c-add"><input id="c-txt" placeholder="Ajouter : papier toilette, pain…" autocomplete="off" aria-label="Ajouter un article"><button class="btn main" type="submit">＋</button></form>';
    if (!L.length) h += '<div class="empty"><span class="emo">📝</span>Ta liste est vide.<br>Ajoute les ingrédients d\'une recette ou du menu de la semaine en un clic.<br><br><button class="btn" data-act="tab" data-t="idees">💡 Trouver une idée</button></div>';
    O.grouperCourses(actifs).forEach(function (g) { h += '<div class="c-group"><h3><span class="emo">' + g.r.emo + '</span>' + g.r.nom + ' <small style="font:600 12px var(--sans);color:var(--dim)">' + g.items.length + '</small></h3>' + g.items.map(itemHTML).join('') + '</div>'; });
    if (faits.length) h += '<div class="c-group"><h3><span class="emo">✅</span>Dans le caddie <small style="font:600 12px var(--sans);color:var(--dim)">' + faits.length + '</small></h3>' + faits.map(itemHTML).join('') + '</div>';
    if (L.length) h += '<div class="hero-row" style="margin-top:16px">' + (faits.length ? '<button class="btn small" data-act="c-clean">🧹 Retirer les cochés</button>' : '') + '<button class="btn small ghost" data-act="c-vider">🗑️ Tout vider</button></div>';
    el.innerHTML = h;
  }
  function itemHTML(it) {
    var d = it.id ? O.ING[it.id] : null, q = O.qteCourses(it);
    return '<div class="c-item' + (it.ok ? ' ok' : '') + '" data-act="c-toggle" data-k="' + esc(it.k) + '"><span class="ck">✓</span><span class="n">' + (d && d.emo ? '<span class="emo">' + d.emo + '</span> ' : '') + esc(O.nomCourses(it)) + (it.src.length ? '<small>pour ' + esc(it.src.join(', ')) + '</small>' : '') + '</span><span class="q">' + q + '</span><button class="x" data-act="c-del" data-k="' + esc(it.k) + '" aria-label="Supprimer">✕</button></div>';
  }
  function partager(txt) {
    if (navigator.share) { navigator.share({ title: 'Liste de courses', text: txt }).catch(function () {}); return; }
    copier(txt);
  }
  function copier(txt) {
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(function () { toast('📋 Copié ! Colle-le dans un message.'); }, function () { fallbackCopy(txt); });
    else fallbackCopy(txt);
  }
  function fallbackCopy(txt) { var t = document.createElement('textarea'); t.value = txt; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); toast('📋 Copié !'); } catch (e) { toast('Impossible de copier'); } t.remove(); }

  /* ================= FAVORIS ================= */
  var favTab = 'favs';
  function renderFavoris() {
    var el = $('#v-favoris');
    var favs = O.RECETTES.filter(function (r) { return S.favs[r.id]; }), faits = O.RECETTES.filter(function (r) { return S.faits[r.id]; }).sort(function (a, b) { return (S.etoiles[b.id] || 0) - (S.etoiles[a.id] || 0) || S.faits[b.id] - S.faits[a.id]; });
    var list = favTab === 'favs' ? favs : faits;
    el.innerHTML = '<div class="section-h"><h2>❤️ Mes recettes</h2><div class="sub-tabs"><button data-act="favtab" data-t="favs" aria-pressed="' + (favTab === 'favs') + '">❤️ Favoris (' + favs.length + ')</button><button data-act="favtab" data-t="faits" aria-pressed="' + (favTab === 'faits') + '">✅ Déjà faites (' + faits.length + ')</button></div></div>' +
      (list.length ? '<div class="grid">' + list.map(function (r, i) {
        var c = carte(r, i, Object.keys(S.frigo).length ? O.match(r, haveSet()) : null, { univ: true });
        if (favTab === 'faits' && S.etoiles[r.id]) c = c.replace('<div class="meta">', '<div class="meta"><span>' + new Array(S.etoiles[r.id] + 1).join('⭐') + '</span>');
        return c;
      }).join('') + '</div>' : '<div class="empty"><span class="emo">' + (favTab === 'favs' ? '🤍' : '👩‍🍳') + '</span>' + (favTab === 'favs' ? 'Pas encore de favoris.<br>Touche le 🤍 sur une recette pour la garder ici.' : 'Quand tu fais une recette, appuie sur « Je l\'ai fait ! » : elle apparaîtra ici avec ta note.') + '</div>');
  }

  /* ================= événements ================= */
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-act], [data-tab]'); if (!t) return;
    if (t.hasAttribute('data-tab') && !t.hasAttribute('data-act')) { vib(8); go(t.getAttribute('data-tab')); return; }
    var a = t.getAttribute('data-act'), id = t.getAttribute('data-id'), f = F(), r;
    switch (a) {
      case 'univers': setUnivers(t.getAttribute('data-u')); break;
      case 'tab': go(t.getAttribute('data-t')); break;
      case 'open': e.preventDefault(); closeTirage(); go('r/' + id); break;
      case 'fav':
        e.stopPropagation();
        if (S.favs[id]) delete S.favs[id]; else { S.favs[id] = Date.now(); vib(15); toast('❤️ Ajouté aux favoris'); }
        save(); $$('[data-act="fav"][data-id="' + id + '"]').forEach(function (b) { b.textContent = S.favs[id] ? '❤️' : '🤍'; b.animate && b.animate([{ transform: 'scale(1.5)' }, { transform: 'scale(1)' }], { duration: 350, easing: 'cubic-bezier(.3,1.8,.5,1)' }); });
        if (tab === 'favoris' && !$('#recette').classList.contains('on')) renderFavoris();
        break;
      case 'surprise': vib(10); surprise(); break;
      case 'slot-go': r = $('#slot').getAttribute('data-id'); closeTirage(); go('r/' + r); break;
      case 'slot-close': closeTirage(); break;
      case 'pers': S.pers = Math.max(1, Math.min(16, S.pers + +t.getAttribute('data-d'))); save(); vib(6); render(); break;
      case 'filtres': f.open = !f.open; save(); renderIdees(); break;
      case 'tag': f.tags = toggleIn(f.tags, t.getAttribute('data-t')); save(); t.setAttribute('aria-pressed', String(f.tags.indexOf(t.getAttribute('data-t')) >= 0)); vib(6); renderGrid(); break;
      case 'cat': f.cat = t.getAttribute('data-c'); save(); $$('[data-act="cat"]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === t)); }); renderGrid(); break;
      case 'tmax': f.tmax = +t.getAttribute('data-v'); save(); renderIdees(); break;
      case 'dif': f.dif = toggleIn(f.dif, +t.getAttribute('data-v')); save(); renderIdees(); break;
      case 'cout': f.cout = toggleIn(f.cout, +t.getAttribute('data-v')); save(); renderIdees(); break;
      case 'reset': S.f[S.u] = {}; save(); renderIdees(); break;
      case 'clearq': f.q = ''; save(); renderIdees(); $('#q').focus(); break;
      case 'close-r': if (inApp > 0) history.back(); else go(tab); break;
      case 'share-r': r = O.R[RC.id]; partager('🍽️ ' + r.nom + '\n\n' + r.ing.filter(function (i) { return !O.ING[i.id].t; }).map(function (i) { var L = O.ligne(i, facteurDe(r, RC)); return '• ' + (L.qte ? L.qte + ' ' : '') + L.nom; }).join('\n') + '\n\n' + r.et.map(function (s, k) { return (k + 1) + '. ' + O.etapeTexte(s); }).join('\n') + '\n\n' + location.href.split('#')[0].split('?')[0] + '#r/' + r.id); break;
      case 'rpers': r = O.R[RC.id]; RC.pers = Math.max(1, Math.min(r.unite ? 200 : 30, RC.pers + (+t.getAttribute('data-d')) * pasRecette(r))); vib(6); renderRecette(); break;
      case 'mult': RC.mult = Math.max(0.5, Math.min(4, RC.mult + (+t.getAttribute('data-d')) * 0.5)); vib(6); renderRecette(); break;
      case 'coche': RC.coches[t.getAttribute('data-k')] = !RC.coches[t.getAttribute('data-k')]; t.classList.toggle('done'); vib(8); break;
      case 'cook': go('c/' + RC.id + '/0'); break;
      case 'add-miss': case 'add-all':
        r = O.R[RC.id];
        var sauf = null; if (a === 'add-miss') { sauf = haveSet(); }
        var items = O.itemsRecette(r, facteurDe(r, RC), sauf);
        ajouterAuxCourses(items, '🛒 ' + items.length + ' article' + (items.length > 1 ? 's' : '') + ' ajouté' + (items.length > 1 ? 's' : '') + ' aux courses');
        break;
      case 'timer': lancerTimer(+t.getAttribute('data-min'), t.getAttribute('data-label')); break;
      case 't-ok': S.timers = S.timers.filter(function (x) { return x.id !== t.getAttribute('data-tid'); }); save(); renderDock(); break;
      case 't-plus': S.timers.forEach(function (x) { if (x.id === t.getAttribute('data-tid')) { x.end += 60000; x.dur += 60000; } }); save(); renderDock(); break;
      case 'fait': r = O.R[(CK && CK.id) || RC.id]; S.faits[r.id] = (S.faits[r.id] || 0) + 1; save(); vib([20, 30, 60]); confettis(['🎉', '⭐', '😋', r.emo]); toast('Bravo ! ' + S.faits[r.id] + (S.faits[r.id] > 1 ? ' fois' : 'ʳᵉ fois') + ' 🎉'); if (CK) closeCook(); else renderRecette(); break;
      case 'defait': r = O.R[RC.id]; S.faits[r.id] = Math.max(0, (S.faits[r.id] || 0) - 1); if (!S.faits[r.id]) delete S.faits[r.id]; save(); renderRecette(); break;
      case 'etoile': r = O.R[RC.id]; var n = +t.getAttribute('data-n'); S.etoiles[r.id] = S.etoiles[r.id] === n ? 0 : n; save(); vib(10); renderRecette(); break;
      case 'ck-next': cookNav(1); break;
      case 'ck-prev': cookNav(-1); break;
      case 'ck-close': closeCook(); break;
      case 'ck-ings': $('#ck-drawer').classList.toggle('on'); break;
      case 'ck-voix': S.voix = !S.voix; save(); t.setAttribute('aria-pressed', String(S.voix)); t.textContent = S.voix ? '🔊' : '🔈'; if (S.voix && CK) { var rr = O.R[CK.id]; parler(CK.i < rr.et.length ? rr.et[CK.i] : 'Bon appétit !'); } else { try { speechSynthesis.cancel(); } catch (x) {} } break;
      case 'ing': id = t.getAttribute('data-id'); if (S.frigo[id]) delete S.frigo[id]; else S.frigo[id] = 1; t.setAttribute('aria-pressed', String(!!S.frigo[id])); vib(8); save(); majFrigoSum(); break;
      case 'preset': PRESETS[t.getAttribute('data-p')].forEach(function (x) { S.frigo[x] = 1; }); save(); vib(15); toast('✓ Ajouté à ton frigo'); renderFrigo(); majDots(); break;
      case 'frigo-vider': S.frigo = {}; save(); renderFrigo(); majDots(); break;
      case 'voir-faisable': S.frigoTri = true; F().cat = ''; save(); go('idees'); break;
      case 'sem-new': S.semaine.locks = S.semaine.locks || []; genererSemaine(); vib(15); renderSemaine(); $$('.jour').forEach(function (j) { j.classList.add('spin'); }); break;
      case 'j-lock': n = +t.getAttribute('data-d'); S.semaine.locks = S.semaine.locks || []; S.semaine.locks[n] = !S.semaine.locks[n]; save(); vib(8); renderSemaine(); break;
      case 'j-roll': vib(10); rerollJour(+t.getAttribute('data-d')); break;
      case 'sem-courses': var it = itemsSemaine(); ajouterAuxCourses(it, '🛒 Les courses de la semaine sont dans ta liste !'); break;
      case 'inv': AT.inv = Math.max(4, Math.min(60, AT.inv + +t.getAttribute('data-d'))); vib(6); renderAtelier(); break;
      case 'deco': AT.decoSeed++; renderAtelier(); break;
      case 'th': AT.four = O.thVersC(+t.getAttribute('data-v')); renderAtelier(); break;
      case 'anniv-courses':
        var an = anniv(), all = [];
        [BASES, GARNIS, NAPPES].forEach(function (L, k) { var sel = [AT.base, AT.garni, AT.nappe][k]; L.filter(function (b) { return b.id === sel; })[0].ing.forEach(function (x) { all.push({ id: x[0], q: x[1] * an.fac, u: x[2], src: "Gâteau d'anniversaire" }); }); });
        ajouterAuxCourses(all, '🎂 Les courses du gâteau sont dans ta liste !'); break;
      case 'c-toggle': S.courses.forEach(function (x) { if (x.k === t.getAttribute('data-k')) x.ok = !x.ok; }); save(); vib(8); renderCourses(); majDots(); break;
      case 'c-del': e.stopPropagation(); S.courses = S.courses.filter(function (x) { return x.k !== t.getAttribute('data-k'); }); save(); renderCourses(); majDots(); break;
      case 'c-clean': S.courses = S.courses.filter(function (x) { return !x.ok; }); save(); renderCourses(); majDots(); break;
      case 'c-vider': if (confirm('Vider toute la liste de courses ?')) { S.courses = []; save(); renderCourses(); majDots(); } break;
      case 'c-share': partager(O.texteCourses(S.courses)); break;
      case 'favtab': favTab = t.getAttribute('data-t'); renderFavoris(); break;
    }
  });
  function closeTirage() { $('#tirage').classList.remove('on'); }
  $('#tirage').addEventListener('click', function (e) { if (e.target.id === 'tirage') closeTirage(); });
  document.addEventListener('keydown', function (e) {
    if (e.target.matches && e.target.matches('input, textarea, select')) return;
    if (e.key === 'Enter' && e.target.classList && e.target.classList.contains('card')) { go('r/' + e.target.getAttribute('data-id')); return; }
    if (CK) {
      if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') { e.preventDefault(); cookNav(1); }
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); cookNav(-1); }
      else if (e.key === 'Escape') closeCook();
    } else if (e.key === 'Escape') {
      if ($('#tirage').classList.contains('on')) closeTirage();
      else if ($('#recette').classList.contains('on')) { if (inApp > 0) history.back(); else go(tab); }
    }
  });
  var qT = 0;
  document.addEventListener('input', function (e) {
    var t = e.target;
    if (t.id === 'q') { F().q = t.value; save(); var c = $('.search .clear'); if (c) c.hidden = !t.value; clearTimeout(qT); qT = setTimeout(renderGrid, 110); }
    else if (t.id === 'fq') { frigoQ = t.value; clearTimeout(qT); qT = setTimeout(renderFrigoList, 90); }
    else if (t.id === 'notes' && RC) { S.notes[RC.id] = t.value; if (!t.value) delete S.notes[RC.id]; save(); }
    else if (t.id === 'at-sq') { AT.sq = t.value; clearTimeout(qT); qT = setTimeout(function () { renderAtelier(); var i = $('#at-sq'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 200); }
    else if (t.id === 'at-four') { AT.four = +t.value; clearTimeout(qT); qT = setTimeout(function () { renderAtelier(); }, 60); }
  });
  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.id === 'sw-frigo') { S.frigoTri = t.checked; save(); if (t.checked && !Object.keys(S.frigo).length) toast('Coche d\'abord tes ingrédients dans « Mon frigo » 🧊'); renderGrid(); }
    else if (t.id === 'sw-sauf') { S.semSauf = t.checked; save(); renderSemaine(); }
    else if (t.id === 'sel-moule' && RC) { RC.moule = t.value; RC.mult = 1; renderRecette(); }
    else if (t.hasAttribute('data-at')) { var k = t.getAttribute('data-at'); AT[k] = t.type === 'number' ? (+t.value || 0) : t.value; if (k === 'rec' && O.R[t.value]) AT.de = O.R[t.value].moule; renderAtelier(); var n = document.getElementById(t.id); if (n && t.type !== 'number') n.focus(); }
  });
  document.addEventListener('submit', function (e) {
    if (e.target.id === 'c-add') { e.preventDefault(); var v = $('#c-txt').value.trim(); if (!v) return; var hit = O.ING_LIST.filter(function (d) { return O.norm(d.nom) === O.norm(v) || O.norm(d.pl) === O.norm(v); })[0]; O.ajouterCourses(S.courses, [hit ? { id: hit.id, q: null } : { txt: v }]); save(); renderCourses(); majDots(); vib(10); $('#c-txt').focus(); }
  });
  window.addEventListener('hashchange', route);

  /* ================= PWA ================= */
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) addEventListener('load', function () { navigator.serviceWorker.register('sw.js', { scope: './' }).catch(function () {}); });
  var deferred = null, bi = $('#btn-install');
  addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; bi.hidden = false; });
  bi.addEventListener('click', function () { if (!deferred) return; deferred.prompt(); deferred.userChoice.finally(function () { deferred = null; bi.hidden = true; }); });
  addEventListener('appinstalled', function () { bi.hidden = true; toast('Installé ! 🎉'); });

  /* ================= démarrage (+ paramètres de debug) ================= */
  O.app = { S: S, setUnivers: setUnivers, render: render, go: go, route: route };
  if (Q.get('univers') === 'gateaux' || Q.get('univers') === 'plats') S.u = Q.get('univers');
  if (Q.get('frigo') === 'demo') { S.frigo = {}; O.FRIGO_DEMO.forEach(function (x) { S.frigo[x] = 1; }); S.frigoTri = true; }
  if (Q.get('demo') === '1') {
    S.semaine = { ids: O.menuSemaine(O.parUnivers('plats'), { seed: 42 }), locks: [true, false, false, false, true, false, false] };
    S.semaine.ids.slice(0, 3).forEach(function (id) { var r = O.R[id]; O.ajouterCourses(S.courses, O.itemsRecette(r, S.pers / r.n)); });
    O.ajouterCourses(S.courses, [{ txt: 'Papier cuisson' }]);
    if (S.courses[2]) S.courses[2].ok = true;
    ['pates-carbonara', 'lasagnes', 'fondant-chocolat', 'crepes', 'poulet-curry-coco', 'tiramisu'].forEach(function (id) { S.favs[id] = 1; });
    S.faits = { 'pates-carbonara': 3, crepes: 5, 'fondant-chocolat': 2 }; S.etoiles = { crepes: 5, 'pates-carbonara': 4 };
    S.timers = [{ id: 'demo1', label: 'Spaghetti carbonara · étape 1', end: Date.now() + 7 * 60000 + 12000, dur: 10 * 60000, fini: false }];
  }
  if (Q.get('fav') === 'faits') favTab = 'faits';
  if (Q.has('shot')) document.body.classList.add('noanim');
  setUnivers(S.u, true);
  var vue = Q.get('vue'), qid = Q.get('id');
  if (vue === 'recette' && O.R[qid]) history.replaceState(null, '', location.pathname + location.search + '#r/' + qid);
  else if (vue === 'cuisine' && O.R[qid]) history.replaceState(null, '', location.pathname + location.search + '#c/' + qid + '/' + (Math.max(1, +Q.get('etape') || 1) - 1));
  else if (vue && TABS.indexOf(vue) >= 0) history.replaceState(null, '', location.pathname + location.search + '#' + vue);
  majDots();
  route();
  renderDock();
  requestAnimationFrame(function () { requestAnimationFrame(function () { document.body.classList.remove('preload'); }); });
  if (Q.get('tirage') === '1') surprise();
  if (Q.get('test') === '1') { var sc = document.createElement('script'); sc.src = 'tests.js'; document.body.appendChild(sc); }
  if (O.ERREURS.length && Q.has('dbg')) console.warn('Erreurs de données', O.ERREURS);
})();
