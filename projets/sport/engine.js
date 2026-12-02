/* Forge · logique pure (générateur de programmes, séquenceur de séance, séries, records, badges, sauvegarde).
   Aucune dépendance au DOM : testable via ?test=1. */
(function () {
  'use strict';
  var D = window.FORGE_DATA;
  var EX = {};
  D.exercices.forEach(function (e) { EX[e.id] = e; });

  /* ---------- dates ---------- */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function dayKey(d) { d = d instanceof Date ? d : new Date(d); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parseDay(k) { var p = k.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function diffDays(a, b) { /* b - a en jours, a et b = 'YYYY-MM-DD' */
    var pa = a.split('-'), pb = b.split('-');
    return Math.round((Date.UTC(+pb[0], +pb[1] - 1, +pb[2]) - Date.UTC(+pa[0], +pa[1] - 1, +pa[2])) / 864e5);
  }
  function addDays(k, n) { var d = parseDay(k); d.setDate(d.getDate() + n); return dayKey(d); }
  function mondayOf(k) { var d = parseDay(k); var wd = (d.getDay() + 6) % 7; d.setDate(d.getDate() - wd); return dayKey(d); }

  /* ---------- matériel ---------- */
  function matOk(e, mat) { return e.mat.every(function (m) { return mat.indexOf(m) >= 0; }); }

  /* ---------- pools d'exercices (du plus facile au plus dur) ---------- */
  var POOLS = {
    pousser: ['pompes-murales', 'pompes-inclinees', 'pompes-genoux', 'pompes', 'pompes-diamant', 'pompes-declinees', 'pompes-explosives'],
    pousser2: ['developpe-sac', 'pompes-inclinees', 'dips-chaise', 'pompes-pike', 'pompes-declinees'],
    tirer: ['superman', 'nageur', 'tirage-elastique', 'rowing-sac', 'rowing-australien', 'tractions-negatives', 'tractions'],
    jambes: ['squat-partiel', 'squat-chaise', 'squat', 'squat-sumo', 'chaise-murale', 'squat-saute'],
    unilat: ['fentes-arriere', 'montees-chaise', 'fentes-avant', 'fentes-laterales', 'squat-bulgare', 'fentes-sautees'],
    posterieur: ['pont-fessier', 'superman', 'pont-une-jambe'],
    gainageAv: ['planche-genoux', 'planche-haute', 'planche', 'touche-epaules', 'banane'],
    gainageLat: ['planche-laterale-genoux', 'planche-laterale'],
    gainageDyn: ['bird-dog', 'dead-bug', 'crunch', 'crunch-velo', 'mountain-climbers', 'releves-jambes'],
    cardio: ['marche-sur-place', 'jumping-jacks', 'montees-genoux', 'corde-imaginaire', 'talons-fesses', 'corde-a-sauter', 'mountain-climbers', 'patineur', 'burpee-facile', 'sprint-sur-place', 'burpees'],
    explosif: ['squat-saute', 'patineur', 'fentes-sautees', 'burpees', 'pompes-explosives'],
    agilite: ['montees-genoux', 'fentes-laterales', 'patineur', 'sprint-sur-place', 'sprint'],
    mollets: ['mollets', 'corde-imaginaire', 'corde-a-sauter'],
    souplesse: ['chat-vache', 'inclinaison-laterale', 'fente-flechisseurs', 'etirement-ischios', 'papillon', 'cobra', 'chien-tete-en-bas', 'etirement-quadriceps', 'etirement-epaules', 'posture-enfant', 'etirement-mollets', 'etirement-triceps', 'balancier-jambes']
  };

  /* modèles de séance : slots du bloc principal */
  var FOCUS = {
    haut: { nom: 'Haut du corps', slots: ['pousser', 'tirer', 'gainageAv', 'pousser2', 'gainageDyn', 'tirer', 'gainageLat'] },
    bas: { nom: 'Jambes & fessiers', slots: ['jambes', 'unilat', 'posterieur', 'gainageLat', 'mollets', 'jambes', 'gainageDyn'] },
    complet: { nom: 'Corps complet', slots: ['jambes', 'pousser', 'tirer', 'unilat', 'gainageAv', 'gainageDyn', 'posterieur'] },
    cardio: { nom: 'Cardio intervalles', hiit: true, slots: ['cardio', 'jambes', 'cardio', 'pousser', 'cardio', 'gainageDyn', 'explosif'] },
    cardio2: { nom: 'Cardio & gainage', hiit: true, slots: ['cardio', 'unilat', 'gainageAv', 'cardio', 'posterieur', 'cardio', 'gainageLat'] },
    explo: { nom: 'Explosivité', hiit: true, slots: ['explosif', 'cardio', 'gainageAv', 'agilite', 'jambes', 'gainageDyn', 'explosif'] },
    souplesse: { nom: 'Souplesse & mobilité', souple: true, slots: ['souplesse', 'souplesse', 'gainageDyn', 'souplesse', 'souplesse', 'souplesse', 'souplesse'] },
    gainage: { nom: 'Gainage', hiit: true, slots: ['gainageAv', 'gainageDyn', 'gainageLat', 'posterieur', 'gainageAv', 'gainageDyn', 'gainageLat'] },
    matin: { nom: 'Réveil en douceur', hiit: true, slots: ['jambes', 'cardio', 'gainageAv', 'pousser'] }
  };
  var SPORT_FOCUS = {
    foot: [['Vitesse & appuis', ['agilite', 'explosif', 'unilat', 'gainageLat', 'agilite', 'posterieur', 'mollets'], true], ['Force & gainage', ['jambes', 'unilat', 'posterieur', 'gainageAv', 'pousser', 'gainageLat', 'tirer']], ['Endurance terrain', ['cardio', 'agilite', 'cardio', 'jambes', 'cardio', 'gainageDyn', 'unilat'], true]],
    basket: [['Détente', ['explosif', 'mollets', 'jambes', 'gainageAv', 'explosif', 'unilat', 'posterieur'], true], ['Force & gainage', ['jambes', 'pousser', 'unilat', 'tirer', 'gainageLat', 'gainageAv', 'mollets']], ['Appuis & cardio', ['agilite', 'cardio', 'explosif', 'gainageDyn', 'agilite', 'cardio', 'mollets'], true]],
    hand: [['Puissance', ['explosif', 'pousser', 'agilite', 'tirer', 'gainageAv', 'explosif', 'pousser2'], true], ['Force', ['jambes', 'pousser', 'tirer', 'unilat', 'gainageLat', 'pousser2', 'gainageAv']], ['Cardio match', ['cardio', 'agilite', 'cardio', 'gainageDyn', 'explosif', 'cardio', 'gainageLat'], true]],
    rugby: [['Force', ['jambes', 'pousser', 'tirer', 'unilat', 'gainageAv', 'pousser2', 'posterieur']], ['Puissance', ['explosif', 'pousser', 'explosif', 'gainageAv', 'cardio', 'tirer', 'gainageLat'], true], ['Résistance', ['cardio', 'jambes', 'cardio', 'pousser', 'gainageAv', 'cardio', 'unilat'], true]],
    natation: [['Dos & épaules', ['tirer', 'gainageAv', 'pousser', 'tirer', 'gainageDyn', 'posterieur', 'pousser2']], ['Gainage nageur', ['gainageAv', 'gainageDyn', 'posterieur', 'gainageLat', 'tirer', 'gainageDyn', 'gainageAv'], true], ['Cardio & mobilité', ['cardio', 'souplesse', 'cardio', 'jambes', 'souplesse', 'gainageDyn', 'cardio'], true]],
    danse: [['Gainage & équilibre', ['gainageAv', 'unilat', 'gainageLat', 'mollets', 'gainageDyn', 'posterieur', 'unilat']], ['Souplesse', ['souplesse', 'souplesse', 'gainageDyn', 'souplesse', 'souplesse', 'souplesse', 'mollets'], false, true], ['Sauts & cardio', ['explosif', 'cardio', 'mollets', 'gainageAv', 'cardio', 'unilat', 'gainageLat'], true]],
    tennis: [['Appuis', ['agilite', 'unilat', 'gainageLat', 'explosif', 'agilite', 'tirer', 'mollets'], true], ['Force', ['jambes', 'tirer', 'pousser', 'unilat', 'gainageLat', 'gainageDyn', 'posterieur']], ['Cardio', ['cardio', 'agilite', 'cardio', 'gainageLat', 'cardio', 'jambes', 'gainageDyn'], true]],
    combat: [['Explosivité', ['explosif', 'pousser', 'cardio', 'gainageAv', 'explosif', 'tirer', 'gainageDyn'], true], ['Force', ['pousser', 'jambes', 'tirer', 'unilat', 'gainageAv', 'pousser2', 'gainageLat']], ['Rounds cardio', ['cardio', 'pousser', 'cardio', 'gainageDyn', 'cardio', 'jambes', 'cardio'], true]]
  };
  var ROTATION = {
    force: ['haut', 'bas', 'complet'],
    endurance: ['cardio', 'cardio2', 'explo'],
    souplesse: ['souplesse', 'souplesse', 'gainage'],
    bienetre: ['complet', 'cardio2', 'souplesse'],
    sport: ['complet', 'cardio', 'bas']
  };
  var PATTERN = { 1: [0], 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 4, 5], 6: [0, 1, 2, 3, 4, 5], 7: [0, 1, 2, 3, 4, 5] };
  var NSLOTS = function (d) { return d <= 7 ? 3 : d <= 10 ? 4 : d <= 20 ? 5 : d <= 30 ? 6 : 7; };

  function pick(pool, level, mat, offset, used, opts) {
    opts = opts || {};
    var ids = POOLS[pool] || [pool];
    var cap = level;
    var cands = ids.filter(function (id) { var e = EX[id]; return e && matOk(e, mat) && e.niveau <= cap && (!opts.dehors && e.tags.indexOf('dehors') < 0 || opts.dehors); });
    if (!cands.length) cands = ids.filter(function (id) { return EX[id] && matOk(EX[id], mat) && EX[id].tags.indexOf('dehors') < 0; });
    if (!cands.length) return null;
    var fresh = cands.filter(function (id) { return used.indexOf(id) < 0; });
    if (fresh.length) cands = fresh;
    /* les plus durs d'abord (ordre du pool = difficulté) */
    cands.sort(function (a, b) { return (EX[b].niveau - EX[a].niveau) || (ids.indexOf(b) - ids.indexOf(a)); });
    var best = EX[cands[0]].niveau;
    var top = cands.filter(function (id) { return EX[id].niveau >= best - (opts.large ? 1 : 0); });
    var k = Math.min(top.length, opts.large ? 4 : 2);
    return top[offset % k];
  }

  function baseIdx(e, level) { return Math.max(0, Math.min(2, level - 1 - Math.max(0, e.niveau - level))); }
  function round5(x) { return Math.max(5, Math.round(x / 5) * 5); }

  /* f = multiplicateur du bloc (ou de la semaine récup), wk = semaine dans le bloc (0, 1, 2) */
  function exoVal(e, level, f, timed, hiitWork, wk) {
    if (timed) return hiitWork;
    var b = e.base[baseIdx(e, level)];
    wk = wk || 0;
    if (e.mode === 'temps') return Math.min(90, round5(b * f) + wk * Math.max(5, round5(b * 0.1)));
    return Math.max(2, Math.round(b * f) + wk * Math.max(1, Math.round(b * 0.1)));
  }
  function estStep(s) {
    if (s.k === 'repos' || s.k === 'prep') return s.sec;
    var e = EX[s.id];
    if (s.mode === 'temps') return s.val;
    return Math.round(s.val * (e ? e.tempo : 3)) + 4;
  }
  function estimate(steps) { return steps.reduce(function (a, s) { return a + estStep(s); }, 0); }

  function pushExo(steps, id, mode, val, bloc, info) {
    var e = EX[id];
    if (e.cote) {
      steps.push({ k: 'exo', id: id, mode: mode, val: val, cote: 1, bloc: bloc, info: info });
      steps.push({ k: 'exo', id: id, mode: mode, val: val, cote: 2, bloc: bloc, info: info });
    } else steps.push({ k: 'exo', id: id, mode: mode, val: val, cote: 0, bloc: bloc, info: info });
  }

  var WARM = [['cercles-bras', 'chat-vache', 'inclinaison-laterale'], ['marche-sur-place', 'jumping-jacks', 'montees-genoux'], ['balancier-jambes', 'squat-partiel', 'inclinaison-laterale'], ['talons-fesses', 'corde-imaginaire', 'jumping-jacks', 'montees-genoux'], ['chat-vache', 'cercles-bras'], ['montees-genoux', 'jumping-jacks']];
  var STRETCH_FOR = {
    pousser: ['etirement-epaules', 'etirement-triceps', 'cobra'], pousser2: ['etirement-triceps', 'etirement-epaules'],
    tirer: ['posture-enfant', 'etirement-epaules'], jambes: ['etirement-quadriceps', 'etirement-ischios'],
    unilat: ['fente-flechisseurs', 'etirement-quadriceps', 'papillon'], posterieur: ['etirement-ischios', 'fente-flechisseurs'],
    gainageAv: ['cobra', 'posture-enfant'], gainageLat: ['inclinaison-laterale', 'posture-enfant'], gainageDyn: ['cobra', 'chat-vache'],
    cardio: ['etirement-mollets', 'etirement-ischios'], explosif: ['etirement-mollets', 'etirement-quadriceps'], agilite: ['papillon', 'etirement-mollets'],
    mollets: ['etirement-mollets', 'chien-tete-en-bas'], souplesse: ['posture-enfant', 'etirement-ischios']
  };

  function warmup(sec, level, mat, offset, sport) {
    var steps = [], used = [], t = 0, i = 0;
    var dur = sec >= 240 ? 40 : 30;
    while (t + dur * 0.6 <= sec && i < 12) {
      var row = WARM[i % WARM.length];
      if (i === 2 && (sport === 'foot' || sport === 'basket' || sport === 'tennis' || sport === 'hand' || sport === 'rugby')) row = ['balancier-jambes'];
      var id = null;
      for (var j = 0; j < row.length; j++) { var c = row[(j + offset) % row.length]; if (used.indexOf(c) < 0 && EX[c].niveau <= Math.max(1, level)) { id = c; break; } }
      if (!id) id = row[0];
      used.push(id);
      var e = EX[id], v = e.cote ? Math.max(15, Math.round(dur * 0.6 / 5) * 5) : dur;
      pushExo(steps, id, 'temps', v, 'echauffement', 'Échauffement');
      t += e.cote ? v * 2 : v; i++;
    }
    return steps;
  }

  function cooldown(sec, slots, offset, mat) {
    var want = [];
    slots.forEach(function (s) { (STRETCH_FOR[s] || []).forEach(function (id) { if (want.indexOf(id) < 0) want.push(id); }); });
    ['posture-enfant', 'etirement-ischios', 'papillon', 'cobra'].forEach(function (id) { if (want.indexOf(id) < 0) want.push(id); });
    var steps = [], t = 0, k = 0;
    while (t < sec - 8 && k < want.length) {
      var id = want[(k + offset) % want.length], e = EX[id];
      var v = e.cote ? 20 : 30;
      pushExo(steps, id, 'temps', v, 'retour', 'Retour au calme');
      t += e.cote ? v * 2 : v; k++;
    }
    if (!steps.length) pushExo(steps, 'posture-enfant', 'temps', 30, 'retour', 'Retour au calme');
    return steps;
  }

  /* ---------- séance ---------- */
  function buildSession(o) {
    /* o: {focus, slots?, nom?, hiit?, souple?, niveau, duree, mat, f, bump, offset, sport, rounds?} */
    var lvl = Math.max(1, Math.min(3, o.niveau || 1)), mat = o.mat || [], D0 = o.duree * 60;
    var F = FOCUS[o.focus] || {};
    var slotsAll = o.slots || F.slots, hiit = o.hiit != null ? o.hiit : !!F.hiit, souple = o.souple != null ? o.souple : !!F.souple;
    var W = Math.round(Math.max(60, Math.min(360, D0 * 0.18)) / 10) * 10;
    var C = Math.round(Math.max(60, Math.min(300, D0 * 0.14)) / 10) * 10;
    if (o.duree <= 7) { W = 120; C = 60; }
    var Mn = D0 - W - C;
    var n = Math.min(slotsAll.length, NSLOTS(o.duree));
    var slots = slotsAll.slice(0, n);
    var f = o.f || 1, wk = o.wk || 0, cap = Math.min(3, lvl + (o.bump || 0));
    var used = [], ids = [];
    slots.forEach(function (s, i) {
      var id = pick(s, cap, mat, (o.offset || 0) + i, used, { large: s === 'cardio' || s === 'souplesse', dehors: o.dehors });
      if (id) { used.push(id); ids.push({ id: id, slot: s }); }
    });
    var work = hiit ? Math.min(50, round5([20, 30, 35][lvl - 1] * f) + 5 * wk) : 0;
    var fr = f + 0.08 * wk;
    var restEx = souple ? 10 : hiit ? Math.max(10, round5([20, 15, 15][lvl - 1] / Math.sqrt(fr))) : Math.max(15, round5([40, 30, 25][lvl - 1] / Math.sqrt(fr)));
    var restRound = souple ? 20 : hiit ? 45 : 60;
    var main = function (R) {
      var st = [];
      for (var r = 1; r <= R; r++) {
        ids.forEach(function (x, i) {
          var e = EX[x.id], timed = hiit && !souple;
          var mode = timed ? 'temps' : e.mode;
          var v = souple && e.mode === 'temps' ? Math.min(60, round5((e.cote ? 25 : 40) * f) + 5 * wk) : exoVal(e, lvl, f, timed, work, wk);
          pushExo(st, x.id, mode, v, 'principal', R > 1 ? 'Tour ' + r + '/' + R : 'Bloc principal');
          var last = r === R && i === ids.length - 1;
          if (!last) st.push({ k: 'repos', sec: i === ids.length - 1 ? restRound : restEx, bloc: 'principal' });
        });
      }
      return st;
    };
    var R = o.rounds;
    if (!R) {
      var one = estimate(main(1)) + restRound;
      R = Math.max(1, Math.min(6, Math.round((Mn + restRound) / one)));
    }
    var steps = [{ k: 'prep', sec: 10, bloc: 'echauffement' }];
    steps = steps.concat(warmup(W, lvl, mat, o.offset || 0, o.sport), main(R), cooldown(C, slots, o.offset || 0, mat));
    return { titre: o.nom || F.nom || 'Séance', focus: o.focus, duree: o.duree, rounds: R, steps: steps, estim: estimate(steps) };
  }

  /* séance spéciale « défi pompes » */
  var POMPES_SEM = [[5, 6], [6, 7], [7, 8], [5, 7], [8, 10], [10, 10]];
  function buildPompes(level, week, mat) {
    var id = level <= 1 ? 'pompes-genoux' : 'pompes';
    var t = POMPES_SEM[Math.min(week, POMPES_SEM.length - 1)];
    var steps = [{ k: 'prep', sec: 10, bloc: 'echauffement' }];
    steps = steps.concat(warmup(150, Math.max(1, level - 1), mat, week, 'aucun'));
    pushExo(steps, 'pompes-murales', 'reps', 10, 'echauffement', 'Activation');
    for (var s = 1; s <= t[0]; s++) {
      steps.push({ k: 'repos', sec: s === 1 ? 30 : 60, bloc: 'principal' });
      pushExo(steps, id, 'reps', t[1], 'principal', 'Série ' + s + '/' + t[0]);
    }
    steps.push({ k: 'repos', sec: 45, bloc: 'principal' });
    pushExo(steps, 'planche', 'temps', 30, 'principal', 'Bonus gainage');
    steps = steps.concat(cooldown(90, ['pousser'], week, mat));
    return { titre: 'Défi pompes · ' + (t[0] * t[1]) + ' pompes', focus: 'pompes', duree: 20, rounds: t[0], steps: steps, estim: estimate(steps), total: t[0] * t[1] };
  }

  /* ---------- plan multi-semaines ---------- */
  /* progression : blocs de 3 semaines + 1 semaine récup (plans de 6 semaines et plus) */
  function factors(S) {
    var out = [];
    for (var w = 0; w < S; w++) {
      if (S >= 6) {
        var block = Math.floor(w / 4), deload = w % 4 === 3;
        out.push(deload ? { f: 0.8 + 0.05 * block, wk: 0, deload: true, block: block } : { f: 1 + 0.1 * block, wk: w % 4, deload: false, block: block });
      } else {
        var b2 = S >= 4 && w >= S / 2 ? 1 : 0;
        out.push({ f: 1 + 0.05 * b2, wk: b2 ? w - S / 2 : w, deload: false, block: b2 });
      }
    }
    return out;
  }

  function focusesFor(p) {
    if (p.special === 'gainage') return [{ focus: 'gainage' }];
    if (p.special === 'matin') return [{ focus: 'matin' }];
    if (p.objectif === 'sport' && SPORT_FOCUS[p.sport]) {
      return SPORT_FOCUS[p.sport].map(function (x) { return { nom: x[0], slots: x[1], hiit: !!x[2], souple: !!x[3], focus: 'sport' }; });
    }
    return (ROTATION[p.objectif] || ROTATION.bienetre).map(function (k) { return { focus: k }; });
  }

  function generatePlan(p, start) {
    p = {
      objectif: p.objectif || 'bienetre', niveau: +p.niveau || 1, jours: Math.max(2, Math.min(6, +p.jours || 3)), duree: +p.duree || 20,
      mat: (p.mat || []).slice(), sport: p.sport || 'aucun', semaines: +p.semaines || 8, special: p.special || null, preset: p.preset || null
    };
    var S = p.semaines, fs = factors(S), foc = focusesFor(p), days = PATTERN[p.jours];
    var weeks = [], baseRounds = {};
    for (var w = 0; w < S; w++) {
      var fw = fs[w], jours = [], idx = 0;
      for (var d = 0; d < 7; d++) {
        if (days.indexOf(d) < 0) { jours.push({ d: d, repos: true }); continue; }
        var sess;
        if (p.special === 'pompes') {
          sess = buildPompes(p.niveau, w, p.mat);
        } else {
          var fc = foc[idx % foc.length];
          var key = idx % foc.length;
          var o = { focus: fc.focus, slots: fc.slots, nom: fc.nom, hiit: fc.hiit, souple: fc.souple, niveau: p.niveau, duree: p.duree, mat: p.mat, f: fw.f, wk: fw.wk, bump: fw.block >= 1 ? 1 : 0, offset: Math.floor(idx / foc.length) + w * 0, sport: p.sport };
          if (baseRounds[key + '|' + fw.block] == null) {
            var probe = buildSession(Object.assign({}, o, { f: fw.deload ? 1 + 0.1 * fw.block : fw.f, wk: 1 }));
            baseRounds[key + '|' + fw.block] = probe.rounds;
          }
          o.rounds = baseRounds[key + '|' + fw.block];
          sess = buildSession(o);
        }
        sess.semaine = w; sess.num = idx;
        jours.push({ d: d, repos: false, seance: sess });
        idx++;
      }
      weeks.push({ n: w + 1, deload: fw.deload, f: fw.f, block: fw.block, titre: fw.deload ? (w === S - 1 ? 'Semaine bilan' : 'Semaine récup') : 'Semaine ' + (w + 1), jours: jours });
    }
    return { params: p, start: start || dayKey(new Date()), semaines: weeks };
  }

  function planSessions(plan) {
    var out = [];
    plan.semaines.forEach(function (w, wi) { w.jours.forEach(function (j) { if (!j.repos) out.push({ w: wi, d: j.d, s: j.seance, key: wi + '-' + j.d }); }); });
    return out;
  }

  /* volume pondéré pour les tests de progression */
  function volume(sess) {
    return sess.steps.reduce(function (a, s) {
      if (s.k !== 'exo' || s.bloc !== 'principal') return a;
      var e = EX[s.id];
      return a + (s.mode === 'temps' ? s.val : s.val * e.tempo) * (1 + 0.35 * (e.niveau - 1));
    }, 0);
  }

  /* ---------- séances rapides ---------- */
  var QUICK = {
    matin: { nom: 'Matin réveil 7 min', emoji: '🌅', o: { focus: 'matin', duree: 7 } },
    cardio10: { nom: 'Cardio express 10 min', emoji: '⚡', o: { focus: 'cardio', duree: 10 } },
    gainage10: { nom: 'Gainage 10 min', emoji: '🧱', o: { focus: 'gainage', duree: 10 } },
    souplesse10: { nom: 'Étirements 10 min', emoji: '🧘', o: { focus: 'souplesse', duree: 10 } }
  };
  function buildQuick(k, prof) {
    var q = QUICK[k]; prof = prof || {};
    var o = Object.assign({ niveau: prof.niveau || 1, mat: prof.mat || [], f: 1, offset: (new Date()).getDate() }, q.o);
    var s = buildSession(o);
    s.titre = q.nom;
    return s;
  }
  function buildSingle(id, prof) {
    var e = EX[id], lvl = (prof && prof.niveau) || 2, steps = [{ k: 'prep', sec: 10, bloc: 'principal' }];
    var v = e.base[Math.min(2, lvl - 1)];
    for (var s = 1; s <= 3; s++) {
      pushExo(steps, id, e.mode, v, 'principal', 'Série ' + s + '/3');
      if (s < 3) steps.push({ k: 'repos', sec: 30, bloc: 'principal' });
    }
    return { titre: e.nom + ' · 3 séries', focus: 'essai', duree: 0, steps: steps, estim: estimate(steps) };
  }

  /* ---------- séquenceur ---------- */
  function Seq(steps, ev) {
    this.steps = steps.map(function (s) { return Object.assign({}, s); });
    this.ev = ev || function () {};
    this.i = 0; this.t = 0; this.paused = false; this.done = false; this.total = 0; this.res = [];
    this.count = 0; this.swaps = {};
    this.start();
  }
  Seq.prototype.cur = function () { return this.steps[this.i]; };
  Seq.prototype.dur = function (s) { s = s || this.cur(); if (!s) return 0; if (s.k === 'exo') return s.mode === 'temps' ? s.val : null; return s.sec; };
  Seq.prototype.rem = function () { var d = this.dur(); return d == null ? null : Math.max(0, d - this.t); };
  Seq.prototype.next = function (i) { for (var j = (i == null ? this.i : i) + 1; j < this.steps.length; j++) if (this.steps[j].k === 'exo') return this.steps[j]; return null; };
  Seq.prototype.start = function () { this.t = 0; this.count = 0; var s = this.cur(); if (s) this.ev('etape', s, this); };
  Seq.prototype.tick = function (dt) {
    if (this.paused || this.done) return;
    this.total += dt;
    var s = this.cur(), d = this.dur(s);
    var prev = this.t; this.t += dt;
    if (d == null) return;
    var pr = d - prev, r = d - this.t, self = this;
    if (s.k === 'exo' && d >= 20 && pr > 10 && r <= 10) this.ev('dix', s, this);
    if (s.k === 'exo' && d >= 30 && pr > d / 2 && r <= d / 2) this.ev('moitie', s, this);
    [3, 2, 1].forEach(function (k) { if (pr > k && r <= k) self.ev('bip', k, self); });
    if (r <= 0) {
      this.record(s, { sec: d });
      var over = this.t - d;
      this.advance();
      if (over > 0 && !this.done) this.tick(over);
    }
  };
  Seq.prototype.record = function (s, r) {
    if (s.k !== 'exo') return;
    this.res.push({ i: this.i, id: s.id, mode: s.mode, val: s.val, reps: r.reps || 0, sec: r.sec || 0, skip: !!r.skip, bloc: s.bloc, cote: s.cote });
  };
  Seq.prototype.advance = function () {
    this.i++;
    if (this.i >= this.steps.length) { this.done = true; this.i = this.steps.length - 1; this.ev('fin', null, this); return; }
    this.start();
  };
  Seq.prototype.finishReps = function (n) {
    var s = this.cur();
    if (!s || s.k !== 'exo' || s.mode !== 'reps') return;
    this.record(s, { reps: n == null ? s.val : n, sec: Math.round(this.t) });
    this.advance();
  };
  Seq.prototype.tap = function () { this.count++; return this.count; };
  Seq.prototype.skip = function () {
    var s = this.cur();
    if (s && s.k === 'exo') {
      if (s.mode === 'reps' && this.count > 0) this.record(s, { reps: this.count, sec: Math.round(this.t) });
      else this.record(s, { skip: true, sec: Math.round(this.t) });
    }
    this.advance();
  };
  Seq.prototype.back = function () {
    if (this.t > 3 || this.i === 0) { this.start(); return; }
    var self = this;
    this.i--;
    while (this.i > 0 && this.steps[this.i].k === 'repos') this.i--;
    this.res = this.res.filter(function (r) { return r.i < self.i; });
    this.start();
  };
  Seq.prototype.pause = function (p) { this.paused = p == null ? !this.paused : !!p; this.ev('pause', this.paused, this); };
  Seq.prototype.addRest = function (sec) { var s = this.cur(); if (s && (s.k === 'repos' || s.k === 'prep')) s.sec += sec; };
  Seq.prototype.swapEasier = function () {
    var s = this.cur();
    if (!s || s.k !== 'exo') return null;
    var e = EX[s.id];
    if (!e || !e.facile) return null;
    var from = s.id, to = e.facile, ne = EX[to];
    for (var j = this.i; j < this.steps.length; j++) {
      var x = this.steps[j];
      if (x.k === 'exo' && x.id === from) {
        x.id = to;
        if (x.mode !== ne.mode && !(x.mode === 'temps' && x.bloc !== 'principal')) {
          if (ne.mode === 'temps') { x.mode = 'temps'; x.val = Math.max(15, Math.min(45, x.val * 3)); }
        }
        if (ne.cote && !x.cote) x.cote = 1;
      }
    }
    this.swaps[from] = to;
    this.ev('swap', { from: from, to: to }, this);
    return to;
  };
  Seq.prototype.summary = function () {
    var reps = 0, sec = 0, ids = {}, exos = {};
    this.res.forEach(function (r) {
      if (r.skip) return;
      reps += r.reps; if (r.mode === 'temps') sec += r.sec;
      ids[r.id] = 1;
      var k = r.id;
      if (!exos[k]) exos[k] = { id: k, reps: 0, sec: 0, bestReps: 0, bestSec: 0, series: 0 };
      exos[k].reps += r.reps; exos[k].sec += r.mode === 'temps' ? r.sec : 0; exos[k].series++;
      if (r.reps > exos[k].bestReps) exos[k].bestReps = r.reps;
      if (r.mode === 'temps' && r.sec > exos[k].bestSec) exos[k].bestSec = r.sec;
    });
    return { duree: Math.round(this.total), reps: reps, secTravail: sec, nbExos: Object.keys(ids).length, exos: Object.keys(exos).map(function (k) { return exos[k]; }) };
  };

  /* ---------- séries (streaks) bienveillantes ---------- */
  var GAP = 3; /* jusqu'à 2 jours de repos d'affilée ne cassent pas la série */
  function uniqDays(hist) {
    var s = {}; hist.forEach(function (h) { s[h.date] = 1; });
    return Object.keys(s).sort();
  }
  function serie(hist, today) {
    var days = uniqDays(hist);
    if (!days.length) return { actuelle: 0, meilleure: 0, vivante: false, derniere: null, joursDepuis: null };
    var best = 1, cur = 1;
    for (var i = 1; i < days.length; i++) {
      if (diffDays(days[i - 1], days[i]) <= GAP) cur++; else cur = 1;
      if (cur > best) best = cur;
    }
    var last = days[days.length - 1], since = diffDays(last, today);
    var alive = since <= GAP && since >= 0;
    return { actuelle: alive ? cur : 0, meilleure: best, vivante: alive, derniere: last, joursDepuis: since, chaine: cur };
  }
  function semainesActives(hist, today) {
    var w = {}; hist.forEach(function (h) { w[mondayOf(h.date)] = 1; });
    var m = mondayOf(today), n = 0;
    if (!w[m]) m = addDays(m, -7);
    while (w[m]) { n++; m = addDays(m, -7); }
    return n;
  }

  /* ---------- records ---------- */
  function computeRecords(hist, tests) {
    var rec = {};
    function up(id, kind, val, date, src) {
      if (!val) return;
      var k = id + '|' + kind;
      if (!rec[k] || val > rec[k].val) rec[k] = { id: id, kind: kind, val: val, date: date, src: src };
    }
    hist.forEach(function (h) {
      (h.exos || []).forEach(function (x) {
        if (x.bestReps) up(x.id, 'reps', x.bestReps, h.date, 'seance');
        if (x.bestSec) up(x.id, 'sec', x.bestSec, h.date, 'seance');
      });
    });
    (tests || []).forEach(function (t) {
      if (t.pompes) up('pompes', 'min', t.pompes, t.date, 'test');
      if (t.squats) up('squat', 'min', t.squats, t.date, 'test');
      if (t.gainage) up('planche', 'sec', t.gainage, t.date, 'test');
    });
    return rec;
  }
  function newRecords(prevRec, sum, date) {
    var out = [];
    sum.exos.forEach(function (x) {
      var a = prevRec[x.id + '|reps'], b = prevRec[x.id + '|sec'];
      if (x.bestReps && (!a || x.bestReps > a.val)) out.push({ id: x.id, kind: 'reps', val: x.bestReps, avant: a ? a.val : 0 });
      if (x.bestSec && (!b || x.bestSec > b.val) && EX[x.id] && EX[x.id].cat === 'gainage') out.push({ id: x.id, kind: 'sec', val: x.bestSec, avant: b ? b.val : 0 });
    });
    return out;
  }
  function recordHistory(hist, id, kind) {
    var pts = [], best = 0;
    hist.slice().sort(function (a, b) { return a.ts - b.ts; }).forEach(function (h) {
      (h.exos || []).forEach(function (x) {
        if (x.id !== id) return;
        var v = kind === 'sec' ? x.bestSec : x.bestReps;
        if (v) pts.push({ date: h.date, val: v, best: (best = Math.max(best, v)) });
      });
    });
    return pts;
  }

  /* ---------- statistiques & badges ---------- */
  function stats(st, today) {
    var h = st.historique || [];
    var o = { seances: h.length, minutes: 0, reps: 0, pompes: 0, squats: 0, gainageSec: 0, distincts: 0, matin: 0, souple: 0, feu: 0, tests: (st.tests || []).length, programmes: (st.programmesFinis || []).length };
    var ids = {};
    h.forEach(function (x) {
      o.minutes += Math.round((x.duree || 0) / 60);
      o.reps += x.reps || 0;
      if (x.heure != null && x.heure < 9) o.matin++;
      if (x.focus === 'souplesse' || x.focus === 'souplesse10') o.souple++;
      if (x.ressenti === 3) o.feu++;
      (x.exos || []).forEach(function (e) {
        ids[e.id] = 1;
        if (/^pompes/.test(e.id)) o.pompes += e.reps || 0;
        if (/squat/.test(e.id)) o.squats += e.reps || 0;
        if (EX[e.id] && EX[e.id].cat === 'gainage') o.gainageSec += e.sec || 0;
      });
    });
    o.distincts = Object.keys(ids).length;
    var s = serie(h, today);
    o.serie = s.actuelle; o.serieMax = s.meilleure; o.semaines = semainesActives(h, today);
    return o;
  }
  var BADGES = [
    { id: 'premiere', nom: 'Première séance', emoji: '🎉', desc: 'Faire ta toute première séance.', t: function (s) { return s.seances >= 1; } },
    { id: 's5', nom: 'Lancé', emoji: '🚀', desc: '5 séances terminées.', t: function (s) { return s.seances >= 5; } },
    { id: 's10', nom: 'Habitué', emoji: '🔁', desc: '10 séances terminées.', t: function (s) { return s.seances >= 10; } },
    { id: 's25', nom: 'Machine', emoji: '⚙️', desc: '25 séances terminées.', t: function (s) { return s.seances >= 25; } },
    { id: 's50', nom: 'Forgé', emoji: '🔨', desc: '50 séances terminées.', t: function (s) { return s.seances >= 50; } },
    { id: 'serie3', nom: 'En rythme', emoji: '🎵', desc: 'Série de 3 séances (2 jours de repos max entre deux).', t: function (s) { return s.serieMax >= 3; } },
    { id: 'serie7', nom: 'Régulier', emoji: '📆', desc: 'Série de 7 séances.', t: function (s) { return s.serieMax >= 7; } },
    { id: 'serie14', nom: 'Inarrêtable', emoji: '🌋', desc: 'Série de 14 séances.', t: function (s) { return s.serieMax >= 14; } },
    { id: 'sem4', nom: '4 semaines actives', emoji: '🗓️', desc: 'Au moins une séance par semaine, 4 semaines de suite.', t: function (s) { return s.semaines >= 4; } },
    { id: 'p100', nom: '100 pompes', emoji: '💯', desc: '100 pompes cumulées (toutes versions).', t: function (s) { return s.pompes >= 100; } },
    { id: 'p500', nom: '500 pompes', emoji: '🦍', desc: '500 pompes cumulées.', t: function (s) { return s.pompes >= 500; } },
    { id: 'sq500', nom: 'Jambes de feu', emoji: '🦵', desc: '500 squats cumulés.', t: function (s) { return s.squats >= 500; } },
    { id: 'g10', nom: 'Tronc solide', emoji: '🧱', desc: '10 minutes de gainage cumulées.', t: function (s) { return s.gainageSec >= 600; } },
    { id: 'g60', nom: 'Gainage en béton', emoji: '🏗️', desc: '1 heure de gainage cumulée.', t: function (s) { return s.gainageSec >= 3600; } },
    { id: 'm300', nom: '5 heures de sport', emoji: '⏱️', desc: '300 minutes d\'entraînement.', t: function (s) { return s.minutes >= 300; } },
    { id: 'explo', nom: 'Explorateur', emoji: '🧭', desc: '20 exercices différents essayés.', t: function (s) { return s.distincts >= 20; } },
    { id: 'matin', nom: 'Lève-tôt', emoji: '🌅', desc: '3 séances avant 9 h.', t: function (s) { return s.matin >= 3; } },
    { id: 'souple', nom: 'Souple comme un chat', emoji: '🐈', desc: '5 séances de souplesse.', t: function (s) { return s.souple >= 5; } },
    { id: 'test', nom: 'Bilan de forme', emoji: '📋', desc: 'Faire un test de forme.', t: function (s) { return s.tests >= 1; } },
    { id: 'prog', nom: 'Programme bouclé', emoji: '🏆', desc: 'Terminer un programme en entier.', t: function (s) { return s.programmes >= 1; } }
  ];
  function checkBadges(st, today) {
    var s = stats(st, today), got = st.badges || {}, nouveaux = [];
    BADGES.forEach(function (b) { if (!got[b.id] && b.t(s)) { got[b.id] = today; nouveaux.push(b); } });
    st.badges = got;
    return nouveaux;
  }

  /* ---------- test Ruffier-Dickson ---------- */
  function ruffier(p0, p1, p2) {
    var i = Math.round((p0 + p1 + p2 - 200) / 10 * 10) / 10;
    var lab = i <= 0 ? 'Excellent' : i <= 5 ? 'Très bien' : i <= 10 ? 'Bien' : i <= 15 ? 'Correct' : 'À travailler tranquillement';
    return { indice: i, label: lab };
  }

  /* ---------- état & sauvegarde ---------- */
  function defaults() {
    return { v: 1, profil: null, plan: null, faits: {}, historique: [], tests: [], badges: {}, programmesFinis: [], reglages: { voix: true, sons: true, vibrations: true, vitesseVoix: 1.05 }, chronos: [] };
  }
  function normalize(st) {
    var d = defaults();
    if (!st || typeof st !== 'object') return d;
    Object.keys(d).forEach(function (k) { if (st[k] == null) st[k] = d[k]; });
    st.reglages = Object.assign(d.reglages, st.reglages || {});
    if (!Array.isArray(st.historique)) st.historique = [];
    if (!Array.isArray(st.tests)) st.tests = [];
    return st;
  }
  function exportData(st) {
    return JSON.stringify({ app: 'forge', version: 1, exporte: new Date().toISOString(), data: st }, null, 1);
  }
  function importData(txt) {
    var o;
    try { o = JSON.parse(txt); } catch (e) { throw new Error('Fichier illisible (ce n\'est pas du JSON).'); }
    if (!o || o.app !== 'forge' || !o.data) throw new Error('Ce fichier ne vient pas de Forge.');
    if (!Array.isArray(o.data.historique)) throw new Error('Sauvegarde incomplète.');
    return normalize(o.data);
  }

  /* ---------- démo ---------- */
  function demoState(today) {
    var st = defaults();
    st.profil = { objectif: 'force', niveau: 2, jours: 3, duree: 20, mat: ['chaise', 'sac'], sport: 'foot', semaines: 8 };
    var start = addDays(today, -16);
    st.plan = { src: 'perso', nom: 'Mon programme', emoji: '💪', params: st.profil, start: start };
    var seed = 7; function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
    var ps = planSessions(generatePlan(st.profil, start));
    for (var d = -84; d <= 0; d++) {
      var k = addDays(today, d);
      var wd = (parseDay(k).getDay() + 6) % 7;
      if (((wd === 0 || wd === 2 || wd === 4 || (wd === 5 && rnd() < 0.3)) && rnd() < 0.86 && d < -3) || d === -1 || d === -3) {
        var prog = (d + 84) / 84;
        var pomp = Math.round(6 + 8 * prog + rnd() * 2), sq = Math.round(14 + 10 * prog + rnd() * 3), pl = Math.round((30 + 35 * prog + rnd() * 8) / 5) * 5;
        st.historique.push({
          date: k, ts: parseDay(k).getTime() + 17 * 36e5, heure: rnd() < 0.15 ? 8 : 17, duree: 900 + Math.round(rnd() * 900), reps: pomp * 3 + sq * 3 + 30, titre: ['Haut du corps', 'Jambes & fessiers', 'Corps complet'][Math.floor(rnd() * 3)], focus: rnd() < 0.15 ? 'souplesse' : 'complet', ressenti: Math.floor(rnd() * 4), nbExos: 8,
          exos: [{ id: 'pompes', reps: pomp * 3, sec: 0, bestReps: pomp, bestSec: 0, series: 3 }, { id: 'squat', reps: sq * 3, sec: 0, bestReps: sq, bestSec: 0, series: 3 }, { id: 'planche', reps: 0, sec: pl * 2, bestReps: 0, bestSec: pl, series: 2 }, { id: 'fentes-avant', reps: 30, sec: 0, bestReps: 10, bestSec: 0, series: 3 }, { id: 'jumping-jacks', reps: 0, sec: 60, bestReps: 0, bestSec: 30, series: 2 }]
        });
      }
    }
    var done = 0;
    ps.forEach(function (x) { if (done < 6) { st.faits[x.key] = addDays(start, x.w * 7 + x.d); done++; } });
    st.tests = [
      { date: addDays(today, -80), pompes: 14, squats: 32, gainage: 45, souplesse: -4, ruffier: { p0: 76, p1: 128, p2: 96, indice: 10, label: 'Bien' } },
      { date: addDays(today, -52), pompes: 18, squats: 36, gainage: 60, souplesse: -2, ruffier: { p0: 72, p1: 120, p2: 90, indice: 8.2, label: 'Bien' } },
      { date: addDays(today, -24), pompes: 22, squats: 41, gainage: 75, souplesse: 1, ruffier: { p0: 70, p1: 116, p2: 84, indice: 7, label: 'Bien' } }
    ];
    checkBadges(st, today);
    return st;
  }

  window.FORGE = {
    EX: EX, POOLS: POOLS, FOCUS: FOCUS, QUICK: QUICK, BADGES: BADGES, PATTERN: PATTERN,
    dayKey: dayKey, parseDay: parseDay, diffDays: diffDays, addDays: addDays, mondayOf: mondayOf, matOk: matOk,
    buildSession: buildSession, buildPompes: buildPompes, buildQuick: buildQuick, buildSingle: buildSingle, generatePlan: generatePlan, planSessions: planSessions,
    estimate: estimate, estStep: estStep, volume: volume, factors: factors,
    Seq: Seq, serie: serie, semainesActives: semainesActives, computeRecords: computeRecords, newRecords: newRecords, recordHistory: recordHistory,
    stats: stats, checkBadges: checkBadges, ruffier: ruffier, defaults: defaults, normalize: normalize, exportData: exportData, importData: importData, demoState: demoState
  };
})();
