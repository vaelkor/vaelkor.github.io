/* On mange quoi ce soir ? · logique pure (parseur, quantités, moules, conversions, frigo, menu, courses)
   Aucune dépendance au DOM : testé par tests.js (?test=1). */
(function () {
  'use strict';
  var O = window.OMQ = window.OMQ || {};

  /* ---------- texte ---------- */
  O.norm = function (s) {
    return String(s || '').toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae')
      .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, ' ');
  };
  O.hash = function (s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  O.rng = function (seed) { var a = seed >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  O.shuffle = function (arr, rnd) { var a = arr.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; };

  /* ---------- unités ---------- */
  O.UNITES = {
    '': { s: '', p: '' },
    g: { s: 'g', p: 'g', fam: 'm', f: 1 }, kg: { s: 'kg', p: 'kg', fam: 'm', f: 1000 },
    ml: { s: 'ml', p: 'ml', fam: 'v', f: 1 }, cl: { s: 'cl', p: 'cl', fam: 'v', f: 10 }, l: { s: 'l', p: 'l', fam: 'v', f: 1000 },
    cs: { s: 'c. à soupe', p: 'c. à soupe', fam: 'c', f: 3 }, cc: { s: 'c. à café', p: 'c. à café', fam: 'c', f: 1 },
    pincee: { s: 'pincée', p: 'pincées' }, gousse: { s: 'gousse', p: 'gousses' }, tranche: { s: 'tranche', p: 'tranches' },
    botte: { s: 'botte', p: 'bottes' }, brin: { s: 'brin', p: 'brins' }, sachet: { s: 'sachet', p: 'sachets' },
    feuille: { s: 'feuille', p: 'feuilles' }, boite: { s: 'boîte', p: 'boîtes' }, pot: { s: 'pot', p: 'pots' },
    poignee: { s: 'poignée', p: 'poignées' }, cm: { s: 'cm', p: 'cm' }, boule: { s: 'boule', p: 'boules' }
  };
  var UNIT_KEYS = Object.keys(O.UNITES).filter(Boolean);

  /* ---------- dictionnaires ---------- */
  O.ING = {}; O.ING_LIST = [];
  String(O.ING_TXT || '').split('\n').forEach(function (ln) {
    ln = ln.trim(); if (!ln) return;
    var p = ln.split(';').map(function (x) { return x.trim(); });
    var fl = p[5] || '';
    var d = { id: p[0], nom: p[1], pl: p[2] || autoPluriel(p[1]), emo: p[3] || '', cat: p[4], b: fl.indexOf('b') >= 0, t: fl.indexOf('t') >= 0, v: fl.indexOf('v') >= 0, a: fl.indexOf('a') >= 0 || fl.indexOf('v') >= 0, g: fl.indexOf('g') >= 0, e: fl.indexOf('e') >= 0, n: 0 };
    d.norm = O.norm(d.nom + ' ' + d.pl);
    O.ING[d.id] = d; O.ING_LIST.push(d);
  });
  function autoPluriel(n) { return /[sxz]$/.test(n) ? n : n.replace(/^(\S+)/, function (w) { return /[sxz]$/.test(w) ? w : w + 's'; }); }
  O.UT = {};
  String(O.UT_TXT || '').split('\n').forEach(function (ln) { ln = ln.trim(); if (!ln) return; var p = ln.split(';'); O.UT[p[0].trim()] = { id: p[0].trim(), nom: p[1].trim(), emo: (p[2] || '').trim() }; });
  O.RAYON = {}; O.RAYONS.forEach(function (r, i) { O.RAYON[r[0]] = { id: r[0], nom: r[1], emo: r[2], ordre: i }; });

  /* ---------- parseur de recettes ---------- */
  O.ERREURS = [];
  var ING_RE = new RegExp('^(?:(\\d+(?:[.,]\\d+)?|\\d+/\\d+)\\s+)?(?:(' + UNIT_KEYS.join('|') + ')\\s+)?([a-z0-9-]+)(?:\\s+\\((.+)\\))?$');
  function num(s) { if (s.indexOf('/') >= 0) { var p = s.split('/'); return +p[0] / +p[1]; } return parseFloat(s.replace(',', '.')); }
  O.parseRecettes = function (txt, univ) {
    var out = [], cur = null;
    String(txt || '').split('\n').forEach(function (raw) {
      var ln = raw.trim(), m; if (!ln) return;
      if (ln.indexOf('@ ') === 0) {
        var p = ln.slice(2).split(';').map(function (x) { return x.trim(); });
        if (p.length !== 9) { O.ERREURS.push('en-tête: ' + ln); cur = null; return; }
        var mr = /^(\d+)(?: (.+))?$/.exec(p[4]) || [0, 4, null];
        cur = { id: p[0], nom: p[1], emo: p[2], cat: p[3], univ: univ, n: +mr[1], unite: mr[2] || null, prep: +p[5], cuis: +p[6], dif: +p[7], cout: +p[8], repos: 0, tags: [], ut: [], o: '', astuce: '', moule: '', ing: [], et: [] };
        out.push(cur); return;
      }
      if (!cur) return;
      if ((m = /^(tags|ut|o|repos|astuce|moule):\s*(.*)$/.exec(ln))) {
        if (m[1] === 'tags' || m[1] === 'ut') cur[m[1]] = m[2].split(/\s+/).filter(Boolean);
        else if (m[1] === 'repos') cur.repos = +m[2] || 0;
        else cur[m[1]] = m[2];
        return;
      }
      if ((m = /^-(\?)?\s+(.*)$/.exec(ln))) {
        var mm = ING_RE.exec(m[2]);
        if (!mm || !O.ING[mm[3]]) { O.ERREURS.push(cur.id + ': ' + m[2]); return; }
        cur.ing.push({ id: mm[3], q: mm[1] ? num(mm[1]) : null, u: mm[2] || '', prec: mm[4] || '', opt: !!m[1] });
        return;
      }
      if ((m = /^>\s*(.+)$/.exec(ln))) { cur.et.push(m[1]); return; }
      O.ERREURS.push(cur.id + ': ' + ln);
    });
    out.forEach(finaliser);
    return out;
  };
  function finaliser(r) {
    r.tot = r.prep + r.cuis;
    var t = {}; r.tags.forEach(function (x) { t[x] = 1; });
    var v = false, a = false, g = false;
    r.ing.forEach(function (i) { if (i.opt) return; var d = O.ING[i.id]; if (d.v) v = true; if (d.a) a = true; if (d.g) g = true; d.n++; });
    if (!v) t.vege = 1; if (!v && !a) t.vegan = 1; if (!g) t.sg = 1;
    if (r.ut.indexOf('four') < 0) t.sansfour = 1;
    if (r.tot + r.repos <= 20) t.express = 1;
    if (r.o) t.monde = 1;
    r.tagset = t;
    r.ids = []; r.ing.forEach(function (i) { if (!i.opt && !O.ING[i.id].t && r.ids.indexOf(i.id) < 0) r.ids.push(i.id); });
    r.timers = []; r.et.forEach(function (s, k) { s.replace(/\{([\d.]+)\}/g, function (_, n) { r.timers.push({ etape: k, min: +n }); }); });
    r.norm = O.norm([r.nom, r.cat, r.o, r.ing.map(function (i) { return O.ING[i.id].nom; }).join(' '), Object.keys(t).map(function (k) { return O.TAGS_LABELS[k] ? O.TAGS_LABELS[k][0] : k; }).join(' ')].join(' '));
  }

  O.RECETTES = O.parseRecettes(O.TXT_PLATS, 'plats').concat(O.parseRecettes(O.TXT_DESSERTS, 'gateaux'));
  O.R = {}; O.RECETTES.forEach(function (r) { O.R[r.id] = r; });
  O.parUnivers = function (u) { return O.RECETTES.filter(function (r) { return r.univ === u; }); };

  /* ---------- nombres et quantités ---------- */
  var FRAC = { 25: '¼', 5: '½', 50: '½', 75: '¾' };
  var METRIQUE = { g: 1, kg: 1, ml: 1, cl: 1, l: 1 };
  O.fmtNum = function (x, decimal) {
    if (x == null || isNaN(x)) return '';
    var ent = Math.floor(x + 1e-9), dec = Math.round((x - ent) * 100);
    if (dec === 100) { ent++; dec = 0; }
    if (dec === 0) return String(ent);
    if (!decimal && ent < 10 && (dec === 25 || dec === 50 || dec === 75)) return (ent ? ent : '') + FRAC[dec];
    var s = (Math.round(x * 100) / 100).toString().replace('.', ',');
    return s;
  };
  function roundTo(x, step) { return Math.round(x / step) * step; }
  function stepFor(u, x, ing) {
    switch (u) {
      case 'g': return x < 5 ? 0.5 : x < 20 ? 1 : x < 100 ? 5 : x < 500 ? 10 : 25;
      case 'kg': return x < 3 ? 0.05 : 0.1;
      case 'ml': return x < 20 ? 1 : x < 100 ? 5 : 10;
      case 'cl': return x < 10 ? 0.5 : x < 50 ? 1 : 5;
      case 'l': return 0.05;
      case 'cs': return 0.5;
      case 'cc': return x < 1 ? 0.25 : 0.5;
      case 'sachet': case 'boite': return 0.5;
      case '': return ing && ing.e ? 1 : x < 1 ? 0.25 : x < 4 ? 0.5 : 1;
      default: return x < 2 ? 0.5 : 1;
    }
  }
  function minFor(u, ing) {
    if (u === '') return ing && ing.e ? 1 : 0.25;
    if (u === 'pincee') return 1;
    if (u === 'cc') return 0.25;
    if (u === 'g') return 0.5;
    if (u === 'ml') return 1;
    return u === 'cl' ? 0.5 : u === 'kg' || u === 'l' ? 0.05 : 0.5;
  }
  /* Convertit vers une unité « parlante » en gardant la préférence de l'unité d'origine */
  O.normaliser = function (q, u, ing) {
    var U = O.UNITES[u];
    if (U && U.fam === 'm') {
      var g = q * U.f; u = g >= 1000 ? 'kg' : 'g'; q = u === 'kg' ? g / 1000 : g;
    } else if (U && U.fam === 'v') {
      var ml = q * U.f;
      if (ml >= 1000) { u = 'l'; q = ml / 1000; }
      else if (u === 'l' || u === 'cl') { if (ml >= 10) { u = 'cl'; q = ml / 10; } else { u = 'ml'; q = ml; } }
      else { u = 'ml'; q = ml; }
    } else if (U && U.fam === 'c') {
      var cc = q * U.f;
      if (u === 'cs' && cc < 1.5) { u = 'cc'; q = cc; }
      else if (u === 'cc' && cc >= 3 && Math.abs(cc / 3 - Math.round(cc / 3 * 2) / 2) < 0.01) { u = 'cs'; q = cc / 3; }
      else q = u === 'cs' ? cc / 3 : cc;
    }
    if (u === 'pincee') q = Math.round(q);
    var st = stepFor(u, q, ing);
    q = roundTo(q, st);
    var mn = minFor(u, ing);
    if (q < mn) q = mn;
    q = Math.round(q * 1000) / 1000;
    return { q: q, u: u };
  };
  O.libelleUnite = function (u, q) { var U = O.UNITES[u] || O.UNITES['']; return q >= 2 ? U.p : U.s; };
  /* Ligne d'ingrédient prête à afficher : { qte: '200 g', nom: 'Lardons' } */
  O.ligne = function (ingLine, facteur) {
    var d = O.ING[ingLine.id];
    if (ingLine.q == null) return { qte: '', nom: d.nom, q: null, u: '' };
    var n = O.normaliser(ingLine.q * (facteur || 1), ingLine.u, d);
    var qte = O.fmtNum(n.q, METRIQUE[n.u]) + (n.u ? ' ' + O.libelleUnite(n.u, n.q) : '');
    var nom = (n.u === '' && n.q >= 2) ? d.pl : d.nom;
    return { qte: qte, nom: nom, q: n.q, u: n.u };
  };

  /* ---------- moules ---------- */
  O.parseMoule = function (s) {
    var m = /^([rck])(\d{2})$/.exec(s || ''); if (m) return { t: m[1], a: +m[2] };
    m = /^x(\d{2})x(\d{2})$/.exec(s || ''); if (m) return { t: 'x', a: +m[1], b: +m[2] };
    return null;
  };
  /* Surface « équivalente » en cm² ; un moule à cake est plus haut, d'où le coefficient 14 */
  O.aireMoule = function (m) {
    if (typeof m === 'string') m = O.parseMoule(m);
    if (!m) return 0;
    if (m.t === 'r') return Math.PI * m.a * m.a / 4;
    if (m.t === 'c') return m.a * m.a;
    if (m.t === 'x') return m.a * m.b;
    if (m.t === 'k') return m.a * 14;
    return 0;
  };
  O.nomMoule = function (s) {
    var m = O.parseMoule(s); if (!m) return '';
    return m.t === 'r' ? 'Rond Ø ' + m.a + ' cm' : m.t === 'c' ? 'Carré ' + m.a + ' cm' : m.t === 'x' ? 'Rectangle ' + m.a + ' × ' + m.b + ' cm' : 'Moule à cake ' + m.a + ' cm';
  };
  O.facteurMoule = function (de, vers) { var a = O.aireMoule(de), b = O.aireMoule(vers); return a ? b / a : 1; };
  O.MOULES = ['r16', 'r18', 'r20', 'r22', 'r24', 'r26', 'r28', 'r30', 'c18', 'c20', 'c22', 'c24', 'x24x20', 'x30x20', 'x35x25', 'x40x30', 'k20', 'k26', 'k30'];
  O.mouleProche = function (aire, type) {
    var best = null, bd = 1e9;
    O.MOULES.forEach(function (m) { if (type && m[0] !== type) return; var d = Math.abs(O.aireMoule(m) - aire); if (d < bd) { bd = d; best = m; } });
    return best;
  };

  /* ---------- conversions FR ↔ US, four ---------- */
  O.CUP = { farine: 125, sucre: 200, cassonade: 210, 'sucre-glace': 120, beurre: 227, cacao: 85, 'amandes-poudre': 100, 'flocons-avoine': 90, riz: 185, pepites: 170, miel: 340, 'noix-coco': 80, maizena: 120 };
  O.US = { cup: 240, tbsp: 15, tsp: 5, floz: 29.57, oz: 28.35, lb: 453.6, stick: 113 };
  O.versMetrique = function (val, unite, ingId) {
    if (unite === 'f') return { v: Math.round((val - 32) * 5 / 9), u: '°C' };
    if (unite === 'oz' || unite === 'lb' || unite === 'stick') return { v: val * O.US[unite], u: 'g' };
    var ml = val * O.US[unite];
    if (ingId && O.CUP[ingId] && unite !== 'floz') return { v: ml / 240 * O.CUP[ingId], u: 'g' };
    return { v: ml, u: 'ml' };
  };
  O.versUS = function (grammesOuMl, ingId) {
    var cups = ingId && O.CUP[ingId] ? grammesOuMl / O.CUP[ingId] : grammesOuMl / 240;
    return { cups: cups, tbsp: cups * 16 };
  };
  O.cVersF = function (c) { return Math.round(c * 9 / 5 + 32); };
  O.fVersC = function (f) { return Math.round((f - 32) * 5 / 9); };
  O.cVersTh = function (c) { return Math.round(c / 30 * 2) / 2; };
  O.thVersC = function (th) { return Math.round(th * 30); };
  O.fmtCup = function (c) {
    var ent = Math.floor(c + 0.02), r = c - ent, fr = '';
    var opts = [[0, ''], [0.25, '¼'], [1 / 3, '⅓'], [0.5, '½'], [2 / 3, '⅔'], [0.75, '¾'], [1, '']];
    var best = opts[0], bd = 9;
    opts.forEach(function (o) { var d = Math.abs(r - o[0]); if (d < bd) { bd = d; best = o; } });
    if (best[0] === 1) { ent++; fr = ''; } else fr = best[1];
    return (ent || !fr ? ent : '') + fr + ' cup' + (c > 1.1 ? 's' : '');
  };

  /* ---------- frigo ---------- */
  O.match = function (r, have) {
    var miss = [];
    r.ids.forEach(function (id) { if (!have[id]) miss.push(id); });
    return { need: r.ids.length, have: r.ids.length - miss.length, missing: miss };
  };
  O.classer = function (list, have) {
    return list.map(function (r) { return { r: r, m: O.match(r, have) }; }).sort(function (a, b) {
      return a.m.missing.length - b.m.missing.length || (b.m.have / b.m.need) - (a.m.have / a.m.need) || a.r.nom.localeCompare(b.r.nom, 'fr');
    });
  };
  O.badgeFrigo = function (m) {
    var k = m.missing.length;
    if (k === 0) return { cls: 'ok', txt: 'Tu as tout ✓' };
    if (k === 1) return { cls: 'un', txt: 'Il te manque 1 ingrédient' };
    if (k <= 3) return { cls: 'peu', txt: 'Il te manque ' + k + ' ingrédients' };
    return { cls: 'loin', txt: k + ' ingrédients à acheter' };
  };

  /* ---------- filtres ---------- */
  O.filtrer = function (list, f) {
    f = f || {};
    var toks = O.norm(f.q || '').split(/\s+/).filter(Boolean);
    return list.filter(function (r) {
      if (f.cat && r.cat !== f.cat) return false;
      if (f.tmax && r.tot > f.tmax) return false;
      if (f.dif && f.dif.length && f.dif.indexOf(r.dif) < 0) return false;
      if (f.cout && f.cout.length && f.cout.indexOf(r.cout) < 0) return false;
      if (f.tags) for (var i = 0; i < f.tags.length; i++) if (!r.tagset[f.tags[i]]) return false;
      for (var j = 0; j < toks.length; j++) if (r.norm.indexOf(toks[j]) < 0) return false;
      return true;
    });
  };

  /* ---------- menu de la semaine ---------- */
  O.CATS_DINER = ['plat', 'pates', 'poisson', 'legumes', 'soupe', 'salade', 'tarte', 'sandwich', 'monde'];
  O.menuSemaine = function (pool, opts) {
    opts = opts || {};
    var rnd = O.rng(opts.seed == null ? Date.now() : opts.seed);
    var have = opts.have || {}, locked = opts.locked || [], n = opts.jours || 7;
    var cands = O.shuffle(pool.filter(function (r) { return r.univ === 'plats' && O.CATS_DINER.indexOf(r.cat) >= 0; }), rnd);
    if (opts.preferFrigo) {
      cands = cands.map(function (r, i) { var k = O.match(r, have).missing.length; return { r: r, k: k <= 1 ? 0 : k <= 3 ? 1 : 2, i: i }; })
        .sort(function (a, b) { return a.k - b.k || a.i - b.i; }).map(function (x) { return x.r; });
    }
    var res = new Array(n), used = {}, catN = {};
    locked.forEach(function (id, d) { if (id && O.R[id]) { res[d] = id; used[id] = 1; catN[O.R[id].cat] = (catN[O.R[id].cat] || 0) + 1; } });
    for (var pass = 0; pass < 3; pass++) {
      for (var d = 0; d < n; d++) {
        if (res[d]) continue;
        var prev = d > 0 && res[d - 1] ? O.R[res[d - 1]].cat : null, next = d < n - 1 && res[d + 1] ? O.R[res[d + 1]].cat : null;
        for (var i = 0; i < cands.length; i++) {
          var r = cands[i]; if (used[r.id]) continue;
          if (pass < 2 && (r.cat === prev || r.cat === next)) continue;
          if (pass < 1 && (catN[r.cat] || 0) >= 2) continue;
          res[d] = r.id; used[r.id] = 1; catN[r.cat] = (catN[r.cat] || 0) + 1; break;
        }
      }
    }
    return res.map(function (x) { return x || null; });
  };

  /* ---------- liste de courses ---------- */
  /* Un article : { k, id?, txt?, parts:[{q,u}], src:[noms], ok } */
  O.ajouterCourses = function (liste, items) {
    items.forEach(function (it) {
      var k = it.id ? 'i:' + it.id : 't:' + O.norm(it.txt);
      var ex = null;
      for (var i = 0; i < liste.length; i++) if (liste[i].k === k) { ex = liste[i]; break; }
      if (!ex) { ex = { k: k, id: it.id || null, txt: it.txt || null, parts: [], src: [], ok: false }; liste.push(ex); }
      else ex.ok = false;
      if (it.q != null) ex.parts.push({ q: it.q, u: it.u || '' });
      if (it.src && ex.src.indexOf(it.src) < 0) ex.src.push(it.src);
      ex.parts = O.compacter(ex.parts);
    });
    return liste;
  };
  O.compacter = function (parts) {
    var fam = { m: 0, v: 0, c: 0 }, has = {}, autres = {};
    parts.forEach(function (p) {
      var U = O.UNITES[p.u];
      if (U && U.fam) { fam[U.fam] += p.q * U.f; has[U.fam] = 1; }
      else autres[p.u] = (autres[p.u] || 0) + p.q;
    });
    if (has.c && has.v) { fam.v += fam.c * 5; has.c = 0; }
    var out = [];
    if (has.m) out.push({ q: fam.m, u: 'g' });
    if (has.v) out.push({ q: fam.v, u: 'ml' });
    if (has.c) out.push({ q: fam.c, u: 'cc' });
    Object.keys(autres).forEach(function (u) { out.push({ q: autres[u], u: u }); });
    return out;
  };
  /* Texte de quantité pour la liste (arrondi « au-dessus », lisible) */
  O.qteCourses = function (it) {
    var d = it.id ? O.ING[it.id] : null;
    return it.parts.map(function (p) {
      var q = p.q, u = p.u;
      if (u === 'g') { if (q >= 1000) { u = 'kg'; q = Math.ceil(q / 50) * 50 / 1000; } else q = q < 20 ? Math.ceil(q) : Math.ceil(q / 5) * 5; }
      else if (u === 'ml') { if (q >= 1000) { u = 'l'; q = Math.ceil(q / 50) * 50 / 1000; } else if (q >= 100) { u = 'cl'; q = Math.ceil(q / 10); } else q = Math.ceil(q / 5) * 5; }
      else if (u === 'cc') { if (q >= 3) { u = 'cs'; q = Math.ceil(q / 3 * 2) / 2; } else q = Math.ceil(q * 4) / 4; }
      else if (u === '') q = d && d.e ? Math.ceil(q - 0.01) : Math.ceil(q * 2 - 0.01) / 2;
      else q = Math.ceil(q * 2 - 0.01) / 2;
      return O.fmtNum(q, METRIQUE[u]) + (u ? ' ' + O.libelleUnite(u, q) : '');
    }).join(' + ');
  };
  O.nomCourses = function (it) {
    if (!it.id) return it.txt;
    var d = O.ING[it.id], p = it.parts;
    return (p.length === 1 && p[0].u === '' && p[0].q >= 2) ? d.pl : d.nom;
  };
  /* Ingrédients d'une recette à ajouter, avec un facteur ; sauf = dico des ids à exclure */
  O.itemsRecette = function (r, facteur, sauf) {
    var out = [];
    r.ing.forEach(function (i) {
      var d = O.ING[i.id];
      if (i.opt || d.t || (sauf && sauf[i.id])) return;
      out.push({ id: i.id, q: i.q == null ? null : i.q * facteur, u: i.u, src: r.nom });
    });
    return out;
  };
  O.texteCourses = function (liste) {
    var groupes = O.grouperCourses(liste.filter(function (x) { return !x.ok; }));
    var s = '🛒 Liste de courses\n';
    groupes.forEach(function (g) {
      s += '\n' + g.r.emo + ' ' + g.r.nom + '\n';
      g.items.forEach(function (it) { var q = O.qteCourses(it); s += '• ' + O.nomCourses(it) + (q ? ' — ' + q : '') + '\n'; });
    });
    return s + '\n(On mange quoi ce soir ?)';
  };
  O.grouperCourses = function (liste) {
    var g = {};
    liste.forEach(function (it) { var c = it.id ? O.ING[it.id].cat : 'autre'; (g[c] = g[c] || []).push(it); });
    return Object.keys(g).sort(function (a, b) { return O.RAYON[a].ordre - O.RAYON[b].ordre; }).map(function (c) {
      return { r: O.RAYON[c], items: g[c].sort(function (a, b) { return O.nomCourses(a).localeCompare(O.nomCourses(b), 'fr'); }) };
    });
  };

  /* ---------- texte des étapes ---------- */
  O.fmtDuree = function (min) {
    if (min < 1) return Math.round(min * 60) + ' s';
    if (min < 60) return O.fmtNum(min) + ' min';
    var h = Math.floor(min / 60), m = Math.round(min % 60);
    return h + ' h' + (m ? ' ' + (m < 10 ? '0' : '') + m : '');
  };
  O.etapeTexte = function (s) { return s.replace(/\{([\d.]+)\}/g, function (_, n) { return O.fmtDuree(+n); }); };
  O.etapeParole = function (s) { return s.replace(/\{([\d.]+)\}/g, function (_, n) { n = +n; return n >= 60 ? O.fmtDuree(n).replace(' h', ' heure ') : n + ' minutes'; }).replace(/°C/g, ' degrés').replace(/Ø/g, 'diamètre '); };
})();
