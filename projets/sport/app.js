/* Forge · interface (vues, quiz, programmes, progrès, tests, chrono, réglages) */
(function () {
  'use strict';
  var F = window.FORGE, A = window.FORGE_ANIM, D = window.FORGE_DATA, EX = F.EX;
  var Q = new URLSearchParams(location.search);
  var MODE = Q.get('test') === '1' ? 'test' : Q.get('demo') === '1' ? 'demo' : 'normal';
  var KEY = 'forge-v1';
  var TODAY = F.dayKey(new Date());
  if (Q.get('t') != null) A.freeze(+Q.get('t'));

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function plural(n, s, p) { return n + ' ' + (n > 1 ? (p || s + 's') : s); }
  function fmtDur(sec) { sec = Math.round(sec); var m = Math.floor(sec / 60), s = sec % 60; return m ? m + ' min' + (s >= 30 && m < 10 ? ' ' + (s < 10 ? '0' : '') + s : '') : s + ' s'; }
  function fmtClock(sec) { sec = Math.max(0, Math.ceil(sec)); var m = Math.floor(sec / 60), s = sec % 60; return m + ':' + (s < 10 ? '0' : '') + s; }
  var MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  var JOURS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
  var JOURS_L = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
  function fmtDate(k) { var d = F.parseDay(k); return d.getDate() + ' ' + MOIS[d.getMonth()]; }
  function wd(k) { return (F.parseDay(k).getDay() + 6) % 7; }

  /* ---------- état ---------- */
  function load() {
    if (MODE === 'test') return F.defaults();
    if (MODE === 'demo') return F.demoState(TODAY);
    try { var raw = localStorage.getItem(KEY); if (raw) return F.normalize(JSON.parse(raw)); } catch (e) { /* stockage indisponible */ }
    return F.defaults();
  }
  var S = load();
  function save() { if (MODE !== 'normal') return; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Impossible de sauvegarder (stockage plein ou bloqué).'); } }

  var PLAN = null;
  function planObj() {
    if (!S.plan) return (PLAN = null);
    if (!PLAN || PLAN._src !== S.plan) { PLAN = F.generatePlan(S.plan.params, S.plan.start); PLAN._src = S.plan; }
    return PLAN;
  }
  function planInfo() {
    var p = planObj(); if (!p) return null;
    var all = F.planSessions(p), done = all.filter(function (x) { return S.faits[x.key]; }).length;
    var next = all.filter(function (x) { return !S.faits[x.key]; })[0] || null;
    var wk = Math.max(0, Math.min(p.semaines.length - 1, Math.floor(F.diffDays(p.start, TODAY) / 7)));
    if (next && next.w > wk) wk = next.w;
    return { plan: p, all: all, done: done, next: next, week: wk };
  }

  /* ---------- UI de base ---------- */
  var VIEW = 'aujourdhui', VARG = {};
  var main = $('#vue');
  function toast(msg, ms) {
    var t = $('#toast'); t.textContent = msg; t.classList.add('on');
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('on'); }, ms || 2600);
  }
  function vib(p) { if (S.reglages.vibrations && navigator.vibrate) try { navigator.vibrate(p); } catch (e) { } }
  function mountFigs(root) {
    $$('[data-fig]', root).forEach(function (el) {
      if (el._fig) return;
      el._fig = A.Figure(el, el.getAttribute('data-fig'), { speed: +(el.getAttribute('data-speed') || 1), offset: +(el.getAttribute('data-off') || 0), minW: +(el.getAttribute('data-minw') || 150), minH: +(el.getAttribute('data-minh') || 110), align: el.getAttribute('data-align') });
    });
  }
  function openModal(html, cls) {
    var m = $('#modal');
    m.className = 'modal ' + (cls || '');
    m.innerHTML = '<div class="modal-box" role="dialog" aria-modal="true"><button class="modal-x" data-act="fermer" aria-label="Fermer">✕</button>' + html + '</div>';
    m.hidden = false;
    document.body.classList.add('noscroll');
    mountFigs(m);
    requestAnimationFrame(function () { m.classList.add('on'); });
  }
  function closeModal() { var m = $('#modal'); m.classList.remove('on'); m.hidden = true; m.innerHTML = ''; document.body.classList.remove('noscroll'); }

  function go(v, arg, keepScroll) {
    VIEW = v; VARG = arg || {};
    $$('.tab').forEach(function (t) { var on = t.dataset.vue === v || (v === 'exercice' && t.dataset.vue === 'exercices') || (v === 'tests' && t.dataset.vue === 'progres'); t.classList.toggle('on', on); t.setAttribute('aria-selected', on ? 'true' : 'false'); });
    render();
    if (!keepScroll) window.scrollTo(0, 0);
  }
  function render() {
    var f = VIEWS[VIEW] || VIEWS.aujourdhui;
    main.innerHTML = '<div class="vue vue-' + VIEW + '">' + f(VARG) + '</div>';
    mountFigs(main);
    if (AFTER[VIEW]) AFTER[VIEW](VARG);
  }

  /* ---------- petits composants ---------- */
  function niveauDots(n) { return '<span class="lvl lvl' + n + '" title="Niveau ' + n + '"><i></i><i></i><i></i></span>'; }
  function exoLabel(s) {
    var e = EX[s.id];
    if (s.mode === 'reps') return '×' + s.val + (e && e.cote ? ' /côté' : '');
    return s.val + ' s' + (e && e.cote ? ' /côté' : '');
  }
  function sessionExos(sess) {
    var seen = {}, out = [];
    sess.steps.forEach(function (s) { if (s.k === 'exo' && s.bloc === 'principal' && !seen[s.id]) { seen[s.id] = 1; out.push(s); } });
    return out;
  }
  function sessionCard(sess, opts) {
    opts = opts || {};
    var ex = sessionExos(sess), first = ex[0] ? ex[0].id : 'squat';
    return '<div class="seance-card ' + (opts.cls || '') + '">' +
      '<div class="sc-fig" data-fig="' + first + '"></div>' +
      '<div class="sc-body">' +
      (opts.kicker ? '<div class="kicker">' + opts.kicker + '</div>' : '') +
      '<h2>' + esc(sess.titre) + '</h2>' +
      '<div class="meta"><span>⏱️ ~' + Math.round(sess.estim / 60) + ' min</span><span>🏋️ ' + plural(ex.length, 'exercice') + '</span>' + (sess.rounds > 1 ? '<span>🔁 ' + sess.rounds + ' tours</span>' : '') + '</div>' +
      '<div class="chips">' + ex.slice(0, 6).map(function (s) { return '<span class="chip">' + esc(EX[s.id].nom) + ' <b>' + exoLabel(s) + '</b></span>'; }).join('') + '</div>' +
      (opts.cta ? '<div class="sc-cta">' + opts.cta + '</div>' : '') +
      '</div></div>';
  }
  function sectionTitle(t, sub) { return '<div class="sec-t"><h3>' + t + '</h3>' + (sub ? '<span>' + sub + '</span>' : '') + '</div>'; }

  /* ---------- VUES ---------- */
  var VIEWS = {}, AFTER = {};

  VIEWS.aujourdhui = function () {
    var info = planInfo(), st = F.stats(S, TODAY), ser = F.serie(S.historique, TODAY);
    var h = new Date().getHours();
    var hello = h < 6 ? 'Encore debout ? 🌙' : h < 12 ? 'Bien le bonjour ☀️' : h < 18 ? 'Salut l\'athlète 👋' : 'Bonsoir 🌆';
    var d = F.parseDay(TODAY);
    var out = '<section class="hero">' +
      '<div class="hero-l"><div class="kicker">' + JOURS_L[wd(TODAY)] + ' ' + d.getDate() + ' ' + MOIS[d.getMonth()] + '</div><h1>' + hello + '</h1>' +
      '<p class="sub">' + motivLine(ser, st) + '</p></div>' +
      '<div class="hero-stats">' +
      '<div class="pill-stat ' + (ser.vivante ? 'hot' : '') + '"><b>' + ser.actuelle + '</b><span>série 🔥</span></div>' +
      '<div class="pill-stat"><b>' + st.semaines + '</b><span>sem. actives</span></div>' +
      '<div class="pill-stat"><b>' + st.seances + '</b><span>séances</span></div>' +
      '</div></section>';
    var doneToday = S.historique.some(function (x) { return x.date === TODAY; });
    if (info) {
      out += weekStrip(info);
      if (info.next) {
        var n = info.next, sess = n.s;
        var restAdvice = doneToday ? '<div class="note ok">✅ Séance faite aujourd\'hui. Repos bien mérité — tes muscles se renforcent pendant la récup.</div>' : (twoDaysInRow() && S.plan.params.jours < 5 ? '<div class="note">💤 Deux jours d\'affilée déjà : un jour de repos aujourd\'hui, c\'est malin. (Mais tu fais comme tu le sens.)</div>' : '');
        out += restAdvice + sessionCard(sess, {
          cls: 'today', kicker: esc(S.plan.emoji || '🔥') + ' ' + esc(S.plan.nom) + ' · ' + info.plan.semaines[n.w].titre + ' · séance ' + (n.s.num + 1) + '/' + info.plan.semaines[n.w].jours.filter(function (j) { return !j.repos; }).length,
          cta: '<button class="btn big go" data-act="lancer-plan" data-key="' + n.key + '">▶ ' + (doneToday ? 'Faire la suivante quand même' : 'C\'est parti !') + '</button><button class="btn ghost" data-act="voir-seance" data-key="' + n.key + '">Voir le détail</button>'
        });
      } else {
        out += '<div class="card fin-prog"><div class="big-emoji">🏆</div><h2>Programme terminé !</h2><p>Énorme. Tu peux faire un <b>test de forme</b> pour mesurer tes progrès, puis lancer un nouveau programme un cran au-dessus.</p><div class="row"><button class="btn go" data-act="vue" data-vue="tests">📋 Tests de forme</button><button class="btn" data-act="quiz">Nouveau programme</button></div></div>';
      }
    } else {
      out += '<div class="card onboard"><div class="ob-fig" data-fig="jumping-jacks"></div><div><div class="kicker">Bienvenue sur Forge</div><h2>Ton coach sportif, sans matériel</h2><p>Réponds à 6 questions et Forge te crée un programme sur mesure : échauffement, exercices animés, chrono et coach vocal. 100 % à la maison.</p><div class="row"><button class="btn big go" data-act="quiz">⚡ Créer mon programme</button><button class="btn ghost" data-act="vue" data-vue="programmes">Programmes tout prêts</button></div></div></div>';
    }
    out += sectionTitle('Séances express', 'pas de programme nécessaire');
    out += '<div class="quick">' + Object.keys(F.QUICK).map(function (k, i) {
      var q = F.QUICK[k], fig = ['jumping-jacks', 'burpee-facile', 'planche', 'chat-vache'][i];
      return '<button class="quick-t q' + i + '" data-act="lancer-quick" data-q="' + k + '"><span class="qt-fig" data-fig="' + fig + '" data-minw="170" data-minh="95"></span><span class="qt-l"><b>' + q.emoji + ' ' + esc(q.nom.replace(/ \d+ min/, '')) + '</b><small>' + q.o.duree + ' min</small></span></button>';
    }).join('') + '</div>';
    var tip = D.astuces[(F.diffDays('2026-01-01', TODAY) % D.astuces.length + D.astuces.length) % D.astuces.length];
    out += '<div class="grid2"><div class="card tip"><div class="kicker">💡 Astuce du jour</div><p>' + esc(tip) + '</p></div>' + reglesOr() + '</div>';
    out += credit();
    return out;
  };
  function motivLine(ser, st) {
    if (!st.seances) return 'Première séance aujourd\'hui ? Le plus dur, c\'est de commencer. Le reste, Forge s\'en occupe.';
    if (ser.vivante && ser.actuelle >= 3) return 'Série de ' + ser.actuelle + ' séances en cours. Tu forges l\'habitude, continue !';
    if (ser.vivante) return 'Belle régularité. Une séance de plus et la série grimpe.';
    return 'Content de te revoir ! Nouvelle série, c\'est reparti 💪';
  }
  function twoDaysInRow() {
    var y = F.addDays(TODAY, -1), y2 = F.addDays(TODAY, -2);
    return S.historique.some(function (x) { return x.date === y; }) && S.historique.some(function (x) { return x.date === y2; });
  }
  function reglesOr() {
    return '<details class="card regles"><summary><span class="kicker">🛡️ Les règles d\'or</span><b>Bouger malin, sans se blesser</b></summary><ul>' +
      '<li><b>Douleur = stop.</b> « Ça brûle » c\'est le muscle qui bosse ; une douleur vive, aux articulations ou qui dure, on arrête et on en parle à un adulte ou un médecin.</li>' +
      '<li><b>Toujours s\'échauffer</b> et finir par des étirements doux (Forge le fait pour toi).</li>' +
      '<li><b>Bois de l\'eau</b> avant, pendant et après.</li>' +
      '<li><b>Dors bien</b> : c\'est la nuit que tu progresses.</li>' +
      '<li><b>Les jours de repos comptent</b> autant que les séances.</li>' +
      '<li><b>Ton corps est unique</b> : compare-toi à toi d\'il y a un mois, pas aux autres.</li>' +
      '<li>Malade, fiévreux ou un souci de santé ? Pas de séance, et demande conseil à un adulte.</li></ul></details>';
  }
  function credit() { return '<footer class="credit">Forge · par <a href="../../">vaelkor</a></footer>'; }
  function weekStrip(info) {
    var p = info.plan, w = info.week, wk = p.semaines[w];
    var start = F.addDays(p.start, w * 7);
    var cells = wk.jours.map(function (j) {
      var k = F.addDays(start, j.d), key = w + '-' + j.d, done = !j.repos && S.faits[key];
      var trained = S.historique.some(function (x) { return x.date === k; });
      var cls = 'wd' + (k === TODAY ? ' today' : '') + (j.repos ? ' rest' : '') + (done || trained ? ' done' : '');
      return '<div class="' + cls + '"><span>' + JOURS[wd(k)] + '</span><b>' + F.parseDay(k).getDate() + '</b><i>' + (done || trained ? '✓' : j.repos ? '💤' : '•') + '</i></div>';
    }).join('');
    return '<div class="card week"><div class="week-h"><b>' + esc(wk.titre) + (wk.deload ? ' <span class="tag">récup</span>' : '') + '</b><span>' + info.done + '/' + info.all.length + ' séances</span></div><div class="week-d">' + cells + '</div><div class="bar"><i style="width:' + Math.round(info.done / info.all.length * 100) + '%"></i></div></div>';
  }

  /* ----- Programmes ----- */
  VIEWS.programmes = function () {
    var info = planInfo(), out = '<div class="page-h"><h1>Programmes</h1><p>Ton plan perso, ou un programme tout prêt.</p></div>';
    if (info) {
      var p = info.plan;
      out += '<div class="card myplan"><div class="mp-h"><div><div class="kicker">Mon programme</div><h2>' + esc(S.plan.emoji || '🔥') + ' ' + esc(S.plan.nom) + '</h2><div class="meta"><span>' + p.semaines.length + ' semaines</span><span>' + p.params.jours + ' séances/sem.</span><span>' + p.params.duree + ' min</span><span>' + esc(D.objectifs[p.params.objectif].nom) + '</span></div></div>' +
        '<div class="ring-s" style="--p:' + (info.done / info.all.length) + '"><b>' + Math.round(info.done / info.all.length * 100) + '%</b></div></div>' +
        '<div class="weeks">' + p.semaines.map(function (w, wi) {
          var start = F.addDays(p.start, wi * 7);
          return '<details class="wk' + (w.deload ? ' deload' : '') + '"' + (wi === info.week ? ' open' : '') + '><summary><b>' + esc(w.titre) + '</b><span>' + fmtDate(start) + ' → ' + fmtDate(F.addDays(start, 6)) + '</span><span class="wk-n">' + w.jours.filter(function (j) { return !j.repos && S.faits[wi + '-' + j.d]; }).length + '/' + w.jours.filter(function (j) { return !j.repos; }).length + '</span></summary>' +
            '<div class="wk-days">' + w.jours.map(function (j) {
              var k = F.addDays(start, j.d);
              if (j.repos) return '<div class="wk-day rest"><span class="dn">' + JOURS[wd(k)] + '</span><span>💤 Repos' + (wi % 2 ? '' : ' (une balade, c\'est top)') + '</span></div>';
              var key = wi + '-' + j.d, done = S.faits[key];
              return '<div class="wk-day' + (done ? ' done' : '') + '"><span class="dn">' + JOURS[wd(k)] + '</span><span class="wn">' + esc(j.seance.titre) + '<small>~' + Math.round(j.seance.estim / 60) + ' min · ' + sessionExos(j.seance).map(function (s) { return EX[s.id].nom; }).slice(0, 3).join(', ') + '…</small></span>' +
                '<button class="mini" data-act="voir-seance" data-key="' + key + '" aria-label="Détail">👁️</button><button class="mini go" data-act="lancer-plan" data-key="' + key + '" aria-label="Lancer">' + (done ? '✓' : '▶') + '</button></div>';
            }).join('') + '</div></details>';
        }).join('') + '</div>' +
        '<div class="row"><button class="btn ghost" data-act="quiz">🔄 Refaire le quiz</button><button class="btn ghost danger" data-act="stop-plan">Arrêter ce programme</button></div></div>';
    } else {
      out += '<div class="card quiz-cta"><div class="qc-fig" data-fig="squat-saute"></div><div><h2>⚡ Mon programme sur mesure</h2><p>Objectif, niveau, jours dispo, durée, matériel, sport : Forge construit un plan progressif de 8 semaines avec semaines de récup.</p><button class="btn big go" data-act="quiz">Créer mon programme</button></div></div>';
    }
    out += sectionTitle('Programmes tout prêts', D.programmes.length + ' programmes');
    out += '<div class="progs">' + D.programmes.map(function (p) {
      var pr = p.params, fig = { 'debutant-4': 'squat', 'defi-pompes': 'pompes', 'gainage-beton': 'planche', 'cardio-express': 'jumping-jacks', souplesse: 'chien-tete-en-bas', 'prepa-foot': 'patineur', 'prepa-basket': 'squat-saute', 'matin-7': 'inclinaison-laterale' }[p.id] || 'squat';
      return '<button class="prog" data-act="voir-prog" data-id="' + p.id + '" style="--c:' + p.couleur + '"><span class="pg-fig" data-fig="' + fig + '" data-minw="170"></span><span class="pg-b"><b>' + p.emoji + ' ' + esc(p.nom) + '</b><small>' + pr.semaines + ' sem. · ' + pr.jours + '×/sem. · ' + pr.duree + ' min</small><span>' + esc(p.desc) + '</span></span></button>';
    }).join('') + '</div>' + credit();
    return out;
  };

  function sessionDetailHtml(sess, title) {
    var blocs = { echauffement: '🔥 Échauffement', principal: '💪 Bloc principal', retour: '🧘 Retour au calme' };
    var last = null, out = '<div class="kicker">' + esc(title || '') + '</div><h2>' + esc(sess.titre) + '</h2><div class="meta"><span>⏱️ ~' + Math.round(sess.estim / 60) + ' min</span>' + (sess.rounds > 1 ? '<span>🔁 ' + sess.rounds + ' tours</span>' : '') + '</div><ol class="steps-list">';
    sess.steps.forEach(function (s) {
      if (s.k === 'prep') return;
      if (s.bloc !== last) { out += '</ol><h4 class="blk">' + blocs[s.bloc] + '</h4><ol class="steps-list">'; last = s.bloc; }
      if (s.k === 'repos') { out += '<li class="st-rest">Repos ' + s.sec + ' s</li>'; return; }
      if (s.cote === 2) return;
      var e = EX[s.id];
      out += '<li><span class="st-fig" data-fig="' + s.id + '" data-minw="130" data-minh="120"></span><span class="st-n"><b>' + esc(e.nom) + '</b><small>' + esc(s.info || '') + '</small></span><span class="st-v">' + (s.mode === 'reps' ? '×' + s.val : s.val + ' s') + (s.cote ? '<small>par côté</small>' : '') + '</span></li>';
    });
    return out + '</ol>';
  }

  /* ----- Exercices ----- */
  var FILT = { q: '', cat: '', niv: 0, sansMat: false };
  VIEWS.exercices = function () {
    var out = '<div class="page-h"><h1>Exercices</h1><p>' + D.exercices.length + ' mouvements animés, du plus facile au plus costaud.</p></div>' +
      '<div class="filters"><input type="search" id="fq" placeholder="🔍 Chercher (pompes, gainage, fessiers…)" value="' + esc(FILT.q) + '" aria-label="Chercher un exercice">' +
      '<div class="chips scroll">' + [['', 'Tous']].concat(Object.keys(D.categories).map(function (k) { return [k, D.categories[k].emoji + ' ' + D.categories[k].nom]; })).map(function (c) {
        return '<button class="chip-b' + (FILT.cat === c[0] ? ' on' : '') + '" data-act="fcat" data-v="' + c[0] + '">' + c[1] + '</button>';
      }).join('') + '</div>' +
      '<div class="chips"><button class="chip-b' + (!FILT.niv ? ' on' : '') + '" data-act="fniv" data-v="0">Tous niveaux</button>' + [1, 2, 3].map(function (n) { return '<button class="chip-b' + (FILT.niv === n ? ' on' : '') + '" data-act="fniv" data-v="' + n + '">' + niveauDots(n) + ' ' + ['Facile', 'Moyen', 'Costaud'][n - 1] + '</button>'; }).join('') +
      '<button class="chip-b' + (FILT.sansMat ? ' on' : '') + '" data-act="fmat">🙌 Sans matériel</button></div></div>' +
      '<div class="exo-grid" id="exo-grid">' + exoGrid() + '</div>' + credit();
    return out;
  };
  function norm(s) { return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function exoGrid() {
    var q = norm(FILT.q.trim());
    var list = D.exercices.filter(function (e) {
      if (FILT.cat && e.cat !== FILT.cat) return false;
      if (FILT.niv && e.niveau !== FILT.niv) return false;
      if (FILT.sansMat && e.mat.length) return false;
      if (q && norm(e.nom + ' ' + e.muscles.join(' ') + ' ' + D.categories[e.cat].nom).indexOf(q) < 0) return false;
      return true;
    });
    if (!list.length) return '<p class="empty">Aucun exercice ne correspond. Essaie un autre mot 🙂</p>';
    return list.map(function (e) {
      return '<button class="exo-card" data-act="exo" data-id="' + e.id + '"><span class="ec-fig" data-fig="' + e.id + '" data-off="' + ((e.id.length * 7) % 10) / 10 + '"></span><span class="ec-b"><b>' + esc(e.nom) + '</b><small>' + niveauDots(e.niveau) + ' ' + D.categories[e.cat].emoji + ' ' + esc(e.muscles.slice(0, 2).join(', ')) + (e.mat.length ? ' · ' + e.mat.map(function (m) { return D.materiel[m].emoji; }).join('') : '') + '</small></span></button>';
    }).join('');
  }
  AFTER.exercices = function () {
    var i = $('#fq');
    if (i) i.addEventListener('input', function () { FILT.q = i.value; $('#exo-grid').innerHTML = exoGrid(); mountFigs($('#exo-grid')); });
  };

  VIEWS.exercice = function (arg) {
    var e = EX[arg.id] || D.exercices[0];
    var rec = F.computeRecords(S.historique, S.tests), r1 = rec[e.id + '|reps'], r2 = rec[e.id + '|sec'];
    function vari(id, lab) {
      if (!id) return '<div class="vari none"><small>' + lab + '</small><b>' + (lab === 'Plus facile' ? 'C\'est déjà la version la plus simple 👌' : 'Tu as atteint le sommet de cette famille 🏔️') + '</b></div>';
      var v = EX[id];
      return '<button class="vari" data-act="exo" data-id="' + id + '"><span class="v-fig" data-fig="' + id + '" data-minw="140" data-minh="80"></span><span><small>' + lab + '</small><b>' + esc(v.nom) + '</b>' + niveauDots(v.niveau) + '</span></button>';
    }
    return '<button class="back" data-act="vue" data-vue="exercices">← Exercices</button>' +
      '<div class="exo-detail"><div class="ed-stage"><div class="ed-fig" id="ed-fig" data-fig="' + e.id + '" data-minw="210" data-minh="120" data-align="mid"></div>' +
      '<div class="ed-ctrl"><button class="chip-b on" data-act="vitesse" data-v="1">Vitesse normale</button><button class="chip-b" data-act="vitesse" data-v="0.4">🐢 Ralenti</button></div></div>' +
      '<div class="ed-info"><div class="kicker">' + D.categories[e.cat].emoji + ' ' + D.categories[e.cat].nom + '</div><h1>' + esc(e.nom) + '</h1>' +
      '<div class="tags">' + niveauDots(e.niveau) + '<span class="tag">' + ['Facile', 'Moyen', 'Costaud'][e.niveau - 1] + '</span>' + (e.mat.length ? e.mat.map(function (m) { return '<span class="tag">' + D.materiel[m].emoji + ' ' + D.materiel[m].nom + '</span>'; }).join('') : '<span class="tag">🙌 Sans matériel</span>') + (e.cote ? '<span class="tag">↔️ Chaque côté</span>' : '') + '<span class="tag">' + (e.mode === 'reps' ? '🔢 Répétitions' : '⏱️ Chrono') + '</span></div>' +
      '<div class="muscles">' + e.muscles.map(function (m) { return '<span class="chip">' + esc(m) + '</span>'; }).join('') + '</div>' +
      ((r1 || r2) ? '<div class="note ok">🏅 Ton record : ' + (r1 ? '<b>' + r1.val + ' reps</b> d\'affilée' : '') + (r1 && r2 ? ' · ' : '') + (r2 ? '<b>' + r2.val + ' s</b>' : '') + '</div>' : '') +
      '<button class="btn go" data-act="essayer" data-id="' + e.id + '">▶ Essayer : 3 séries de ' + (e.mode === 'reps' ? e.base[1] + ' reps' : e.base[1] + ' s') + '</button></div></div>' +
      '<div class="grid3"><div class="card"><h3>📋 Comment faire</h3><ol class="howto">' + e.etapes.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol></div>' +
      '<div class="card good"><h3>✅ Les bons réflexes</h3><ul>' + e.conseils.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul></div>' +
      '<div class="card bad"><h3>⚠️ Erreurs fréquentes</h3><ul>' + e.erreurs.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul></div></div>' +
      sectionTitle('Variantes', 'adapte la difficulté') + '<div class="varis">' + vari(e.facile, 'Plus facile') + vari(e.difficile, 'Plus dur') + '</div>' + credit();
  };

  /* ----- Progrès ----- */
  VIEWS.progres = function () {
    var st = F.stats(S, TODAY), ser = F.serie(S.historique, TODAY);
    var out = '<div class="page-h"><h1>Progrès</h1><p>Tes séances, tes records, tes badges. Compare-toi à toi-même, c\'est tout ce qui compte.</p></div>';
    out += '<div class="tiles">' +
      tile('🏋️', st.seances, 'séances') + tile('⏱️', st.minutes, 'minutes') +
      tile('🔥', ser.actuelle, 'série actuelle', 'meilleure : ' + ser.meilleure) + tile('🔢', st.reps, 'répétitions') + '</div>';
    if (!S.historique.length) out += '<div class="card empty-c"><div class="big-emoji">📈</div><p>Ta première séance remplira cette page : calendrier, records, graphiques et badges. Allez, une petite ?</p><button class="btn go" data-act="vue" data-vue="aujourdhui">Voir la séance du jour</button></div>';
    out += '<div class="card"><div class="sec-t in"><h3>📅 Calendrier</h3><span>' + plural(st.semaines, 'semaine active', 'semaines actives') + ' d\'affilée</span></div>' + heatmap() +
      '<p class="hint">Série : tant qu\'il n\'y a pas plus de 2 jours de repos d\'affilée, ta série continue. Le repos fait partie de l\'entraînement 😉</p></div>';
    out += '<div class="grid2"><div class="card"><h3>📊 Minutes par semaine</h3>' + weekBars() + '</div>' + recordsCard() + '</div>';
    out += '<div class="card"><div class="sec-t in"><h3>📈 Progression par exercice</h3>' + exoSelect() + '</div><div id="exo-chart">' + exoChart(PROG_EXO) + '</div></div>';
    out += testsResume();
    out += '<div class="card"><div class="sec-t in"><h3>🏅 Badges</h3><span>' + Object.keys(S.badges).length + '/' + F.BADGES.length + '</span></div><div class="badges">' + F.BADGES.map(function (b) {
      var got = S.badges[b.id];
      return '<div class="badge' + (got ? ' got' : '') + '" title="' + esc(b.desc) + '"><span class="be">' + b.emoji + '</span><b>' + esc(b.nom) + '</b><small>' + (got ? 'le ' + fmtDate(got) : esc(b.desc)) + '</small></div>';
    }).join('') + '</div></div>';
    out += '<div class="card"><h3>💾 Sauvegarde</h3><p class="hint">Tout reste sur ton appareil (rien n\'est envoyé sur Internet). Exporte une sauvegarde pour changer de téléphone ou par sécurité.</p><div class="row"><button class="btn" data-act="export">⬇️ Exporter</button><label class="btn">⬆️ Importer<input type="file" id="imp" accept="application/json,.json" hidden></label></div></div>';
    out += historyList() + credit();
    return out;
  };
  AFTER.progres = function () {
    var i = $('#imp'); if (i) i.addEventListener('change', importFile);
    var s = $('#exo-sel'); if (s) s.addEventListener('change', function () { PROG_EXO = s.value; $('#exo-chart').innerHTML = exoChart(PROG_EXO); });
  };
  function tile(ic, v, l, sub) { return '<div class="tile"><span class="ti-i">' + ic + '</span><b>' + v + '</b><span>' + l + '</span>' + (sub ? '<small>' + sub + '</small>' : '') + '</div>'; }
  function heatmap() {
    var weeks = 18, mins = {};
    S.historique.forEach(function (h) { mins[h.date] = (mins[h.date] || 0) + Math.round((h.duree || 0) / 60); });
    var startM = F.addDays(F.mondayOf(TODAY), -7 * (weeks - 1));
    var cols = '', months = '', lastM = -1;
    for (var w = 0; w < weeks; w++) {
      var mk = F.addDays(startM, w * 7), m = F.parseDay(mk).getMonth();
      months += '<span>' + (m !== lastM ? MOIS[m] : '') + '</span>'; lastM = m;
      cols += '<div class="hm-col">';
      for (var d = 0; d < 7; d++) {
        var k = F.addDays(mk, d), v = mins[k] || 0, lv = !v ? 0 : v < 10 ? 1 : v < 20 ? 2 : v < 30 ? 3 : 4;
        cols += '<i class="l' + lv + (k === TODAY ? ' td' : '') + (k > TODAY ? ' fut' : '') + '" title="' + fmtDate(k) + (v ? ' · ' + v + ' min' : '') + '"></i>';
      }
      cols += '</div>';
    }
    return '<div class="hm"><div class="hm-days"><span>L</span><span></span><span>M</span><span></span><span>V</span><span></span><span>D</span></div><div class="hm-main"><div class="hm-m">' + months + '</div><div class="hm-g">' + cols + '</div></div></div><div class="hm-leg">moins <i class="l0"></i><i class="l1"></i><i class="l2"></i><i class="l3"></i><i class="l4"></i> plus</div>';
  }
  function weekBars() {
    var n = 10, data = [], m0 = F.mondayOf(TODAY);
    for (var i = n - 1; i >= 0; i--) {
      var mk = F.addDays(m0, -7 * i), end = F.addDays(mk, 6), v = 0;
      S.historique.forEach(function (h) { if (h.date >= mk && h.date <= end) v += Math.round((h.duree || 0) / 60); });
      data.push({ l: fmtDate(mk).replace(/\.$/, ''), v: v, cur: i === 0 });
    }
    var mx = Math.max(30, Math.max.apply(null, data.map(function (d) { return d.v; })));
    var W = 520, H = 190, bw = W / n;
    var svg = '<svg class="chart" viewBox="0 0 ' + W + ' ' + (H + 34) + '" role="img" aria-label="Minutes d\'entraînement par semaine">';
    [0.5, 1].forEach(function (g) { var y = H - g * (H - 20); svg += '<line x1="0" x2="' + W + '" y1="' + y + '" y2="' + y + '" class="grid"/><text x="2" y="' + (y - 4) + '" class="ax">' + Math.round(mx * g) + ' min</text>'; });
    data.forEach(function (d, i) {
      var h = d.v / mx * (H - 20), x = i * bw + bw * 0.18;
      svg += '<rect x="' + x + '" y="' + (H - h) + '" width="' + bw * 0.64 + '" height="' + Math.max(h, 2) + '" rx="6" class="' + (d.cur ? 'wb-cur' : 'wb') + '"><title>' + d.v + ' min</title></rect>';
      if (d.v) svg += '<text x="' + (x + bw * 0.32) + '" y="' + (H - h - 6) + '" class="val" text-anchor="middle">' + d.v + '</text>';
      if (i % 2 === 0 || i === n - 1) svg += '<text x="' + (x + bw * 0.32) + '" y="' + (H + 20) + '" class="ax" text-anchor="middle">' + d.l + '</text>';
    });
    return svg + '</svg>';
  }
  function recordsCard() {
    var rec = F.computeRecords(S.historique, S.tests), list = Object.keys(rec).map(function (k) { return rec[k]; });
    list.sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    var lab = { reps: 'reps d\'affilée', sec: 's', min: 'en 1 min' };
    return '<div class="card"><h3>🏆 Records perso</h3>' + (list.length ? '<ul class="recs">' + list.slice(0, 8).map(function (r) {
      var e = EX[r.id];
      return '<li><span class="r-fig" data-fig="' + r.id + '" data-minw="120" data-minh="110"></span><span class="r-n"><b>' + esc(e ? e.nom : r.id) + '</b><small>' + fmtDate(r.date) + (r.src === 'test' ? ' · test de forme' : '') + '</small></span><span class="r-v">' + r.val + ' <small>' + lab[r.kind] + '</small></span></li>';
    }).join('') + '</ul>' : '<p class="hint">Tes meilleurs scores apparaîtront ici dès ta première séance.</p>') + '</div>';
  }
  var PROG_EXO = null;
  function exoWithHistory() {
    var c = {};
    S.historique.forEach(function (h) { (h.exos || []).forEach(function (x) { if (x.bestReps || (x.bestSec && EX[x.id] && EX[x.id].cat === 'gainage')) c[x.id] = (c[x.id] || 0) + 1; }); });
    return Object.keys(c).sort(function (a, b) { return c[b] - c[a]; });
  }
  function exoSelect() {
    var ids = exoWithHistory();
    if (!ids.length) return '';
    if (!PROG_EXO || ids.indexOf(PROG_EXO) < 0) PROG_EXO = ids[0];
    return '<select id="exo-sel" aria-label="Choisir un exercice">' + ids.map(function (id) { return '<option value="' + id + '"' + (id === PROG_EXO ? ' selected' : '') + '>' + esc(EX[id].nom) + '</option>'; }).join('') + '</select>';
  }
  function exoChart(id) {
    if (!id) return '<p class="hint">Le graphique se remplit au fil de tes séances.</p>';
    var kind = EX[id].mode === 'temps' || EX[id].cat === 'gainage' ? 'sec' : 'reps';
    var pts = F.recordHistory(S.historique, id, kind).slice(-24);
    if (pts.length < 2) return '<p class="hint">Encore une séance avec cet exercice et la courbe apparaît.</p>';
    return lineChart(pts.map(function (p) { return { l: fmtDate(p.date), v: p.val, b: p.best }; }), kind === 'sec' ? 's' : 'reps');
  }
  function lineChart(pts, unit) {
    var W = 640, H = 200, pl = 34, pr = 12, n = pts.length;
    var mx = Math.max.apply(null, pts.map(function (p) { return p.v; })), mn = Math.min.apply(null, pts.map(function (p) { return p.v; }));
    mn = Math.max(0, Math.floor(mn * 0.8)); mx = Math.ceil(mx * 1.08) || 1;
    function X(i) { return pl + (W - pl - pr) * (n === 1 ? 0.5 : i / (n - 1)); }
    function Y(v) { return 14 + (H - 34) * (1 - (v - mn) / (mx - mn || 1)); }
    var line = pts.map(function (p, i) { return (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(p.v).toFixed(1); }).join('');
    var area = line + 'L' + X(n - 1).toFixed(1) + ' ' + (H - 20) + 'L' + X(0).toFixed(1) + ' ' + (H - 20) + 'Z';
    var best = pts.some(function (p) { return p.b != null; }) ? pts.map(function (p, i) { return (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(p.b).toFixed(1); }).join('') : '';
    var svg = '<svg class="chart" viewBox="0 0 ' + W + ' ' + (H + 6) + '" role="img" aria-label="Courbe de progression"><defs><linearGradient id="lg-a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a3e635" stop-opacity=".35"/><stop offset="1" stop-color="#a3e635" stop-opacity="0"/></linearGradient></defs>';
    [mn, (mn + mx) / 2, mx].forEach(function (v) { svg += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" class="grid"/><text x="0" y="' + (Y(v) + 4) + '" class="ax">' + Math.round(v) + '</text>'; });
    svg += '<path d="' + area + '" fill="url(#lg-a)"/>' + (best ? '<path d="' + best + '" class="ln-best"/>' : '') + '<path d="' + line + '" class="ln"/>';
    pts.forEach(function (p, i) { svg += '<circle cx="' + X(i) + '" cy="' + Y(p.v) + '" r="4" class="dot"><title>' + p.l + ' : ' + p.v + ' ' + unit + '</title></circle>'; });
    svg += '<text x="' + pl + '" y="' + (H + 4) + '" class="ax">' + pts[0].l + '</text><text x="' + (W - pr) + '" y="' + (H + 4) + '" class="ax" text-anchor="end">' + pts[n - 1].l + '</text>';
    return svg + '</svg><div class="leg"><span class="lg1"></span> meilleure série de la séance <span class="lg2"></span> record</div>';
  }
  function historyList() {
    if (!S.historique.length) return '';
    var em = ['😴', '😐', '💪', '🔥'];
    return '<div class="card"><h3>🗒️ Dernières séances</h3><ul class="hist">' + S.historique.slice().sort(function (a, b) { return b.ts - a.ts; }).slice(0, 8).map(function (h) {
      return '<li><span class="h-d">' + fmtDate(h.date) + '</span><span class="h-t">' + esc(h.titre) + '<small>' + fmtDur(h.duree) + ' · ' + (h.reps || 0) + ' reps</small></span><span class="h-r">' + (h.ressenti != null ? em[h.ressenti] : '') + '</span></li>';
    }).join('') + '</ul></div>';
  }

  /* ----- Tests de forme ----- */
  var TESTS = [
    { id: 'pompes', nom: 'Pompes en 1 min', emoji: '💪', fig: 'pompes', unite: 'pompes', desc: 'Le max de pompes propres en 60 s. Les pompes sur les genoux comptent (note-le, et garde la même version aux tests suivants).' },
    { id: 'squats', nom: 'Squats en 1 min', emoji: '🦵', fig: 'squat', unite: 'squats', desc: 'Le max de squats complets (cuisses parallèles) en 60 s.' },
    { id: 'gainage', nom: 'Gainage max', emoji: '🧱', fig: 'planche', unite: 's', desc: 'Tiens la planche le plus longtemps possible avec une position parfaite. Dès que le dos se creuse : stop.' },
    { id: 'ruffier', nom: 'Test du cœur (Ruffier)', emoji: '❤️', fig: 'squat', unite: '', desc: 'Mesure comment ton cœur réagit à l\'effort et récupère : pouls au repos, 30 squats en 45 s, puis pouls juste après et 1 min après.' },
    { id: 'souplesse', nom: 'Souplesse assis', emoji: '🧘', fig: 'etirement-ischios', unite: 'cm', desc: 'Assis jambes tendues, penche-toi vers l\'avant : de combien tes doigts dépassent (ou n\'atteignent pas) tes orteils ?' }
  ];
  function lastTest() { return S.tests.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; })[0] || null; }
  function testsResume() {
    var lt = lastTest(), since = lt ? F.diffDays(lt.date, TODAY) : null;
    var msg = !lt ? 'Fais un premier bilan pour avoir un point de départ. Puis refais-le toutes les 4 semaines.' : since >= 28 ? 'Dernier bilan il y a ' + since + ' jours : c\'est le moment de mesurer tes progrès !' : 'Prochain bilan conseillé dans ' + (28 - since) + ' jours.';
    return '<div class="card tests-r"><div class="sec-t in"><h3>📋 Tests de forme</h3><span>' + plural(S.tests.length, 'bilan') + '</span></div><p class="hint">' + msg + '</p>' + (lt ? testTable() : '') + '<button class="btn go" data-act="vue" data-vue="tests">Ouvrir les tests</button></div>';
  }
  function testTable() {
    var list = S.tests.slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; }).slice(-5);
    function cell(t, k) { var v = k === 'ruffier' ? (t.ruffier ? t.ruffier.indice : null) : t[k]; return v == null ? '–' : v; }
    function delta(k, better) {
      if (list.length < 2) return '';
      var a = cell(list[0], k), b = cell(list[list.length - 1], k);
      if (a === '–' || b === '–') return '';
      var d = Math.round((b - a) * 10) / 10, good = better > 0 ? d > 0 : d < 0;
      return d ? '<em class="' + (good ? 'up' : 'dn') + '">' + (d > 0 ? '+' : '') + d + '</em>' : '<em>=</em>';
    }
    var rows = [['pompes', 'Pompes /1 min', 1], ['squats', 'Squats /1 min', 1], ['gainage', 'Gainage (s)', 1], ['souplesse', 'Souplesse (cm)', 1], ['ruffier', 'Indice Ruffier', -1]];
    return '<div class="tt-wrap"><table class="tt"><thead><tr><th></th>' + list.map(function (t) { return '<th>' + fmtDate(t.date) + '</th>'; }).join('') + '<th>Évol.</th></tr></thead><tbody>' + rows.map(function (r) {
      return '<tr><th>' + r[1] + '</th>' + list.map(function (t) { return '<td>' + cell(t, r[0]) + '</td>'; }).join('') + '<td>' + delta(r[0], r[2]) + '</td></tr>';
    }).join('') + '</tbody></table></div><p class="hint">Pour l\'indice Ruffier, plus c\'est bas, mieux ton cœur récupère.</p>';
  }
  VIEWS.tests = function () {
    var today = S.tests.filter(function (t) { return t.date === TODAY; })[0] || {};
    return '<button class="back" data-act="vue" data-vue="progres">← Progrès</button><div class="page-h"><h1>Tests de forme</h1><p>5 mini-tests pour voir tes progrès toutes les 4 semaines. Fais-les reposé, après un petit échauffement, et toujours dans les mêmes conditions.</p></div>' +
      '<div class="tests">' + TESTS.map(function (t) {
        var v = t.id === 'ruffier' ? (today.ruffier ? today.ruffier.indice + ' (' + today.ruffier.label + ')' : null) : today[t.id];
        return '<div class="card test"><span class="t-fig" data-fig="' + t.fig + '" data-minw="150"></span><div class="t-b"><h3>' + t.emoji + ' ' + esc(t.nom) + '</h3><p>' + esc(t.desc) + '</p>' + (v != null ? '<div class="note ok">Aujourd\'hui : <b>' + v + ' ' + t.unite + '</b></div>' : '') + '<button class="btn ' + (v != null ? '' : 'go') + '" data-act="test" data-id="' + t.id + '">' + (v != null ? 'Refaire' : 'Lancer') + '</button></div></div>';
      }).join('') + '</div>' +
      '<div class="note">❤️ Ces tests sont des repères pour toi, pas une note ni une compétition. Si tu te sens mal (vertige, douleur dans la poitrine, essoufflement anormal), arrête immédiatement et préviens un adulte.</div>' +
      (S.tests.length ? '<div class="card">' + testTable() + '</div>' : '') + credit();
  };
  function saveTest(k, v) {
    var t = S.tests.filter(function (x) { return x.date === TODAY; })[0];
    if (!t) { t = { date: TODAY }; S.tests.push(t); }
    t[k] = v;
    var nb = F.checkBadges(S, TODAY);
    save();
    nb.forEach(function (b) { toast('Badge débloqué : ' + b.emoji + ' ' + b.nom); });
  }

  /* ----- Chrono ----- */
  var CH = { mode: 'intervalles', travail: 40, repos: 20, tours: 8, series: 1, reposSeries: 60, blocs: 1, emom: 10, emomTxt: '10 squats', sw: { run: false, t0: 0, acc: 0, laps: [] } };
  try { var sv = localStorage.getItem('forge-chrono'); if (sv && MODE === 'normal') Object.assign(CH, JSON.parse(sv), { sw: CH.sw }); } catch (e) { }
  function saveCH() { if (MODE !== 'normal') return; try { var c = Object.assign({}, CH); delete c.sw; localStorage.setItem('forge-chrono', JSON.stringify(c)); } catch (e) { } }
  function stepper(k, lab, min, max, step, unit) {
    return '<div class="stp"><span>' + lab + '</span><div class="stp-c"><button data-act="stp" data-k="' + k + '" data-d="' + (-step) + '" data-min="' + min + '" data-max="' + max + '" aria-label="Moins">−</button><b>' + CH[k] + (unit || '') + '</b><button data-act="stp" data-k="' + k + '" data-d="' + step + '" data-min="' + min + '" data-max="' + max + '" aria-label="Plus">+</button></div></div>';
  }
  function chronoSteps() {
    var st = [{ k: 'prep', sec: 10, bloc: 'principal' }];
    function w(sec, label, info) { st.push({ k: 'exo', id: null, mode: 'temps', val: sec, cote: 0, bloc: 'principal', label: label, info: info }); }
    if (CH.mode === 'intervalles' || CH.mode === 'tabata') {
      var wk = CH.mode === 'tabata' ? 20 : CH.travail, rs = CH.mode === 'tabata' ? 10 : CH.repos, T = CH.mode === 'tabata' ? 8 : CH.tours, Sx = CH.mode === 'tabata' ? CH.blocs : CH.series;
      for (var s = 1; s <= Sx; s++) {
        for (var t = 1; t <= T; t++) {
          w(wk, 'Travail', (Sx > 1 ? 'Série ' + s + '/' + Sx + ' · ' : '') + 'Tour ' + t + '/' + T);
          if (t < T && rs > 0) st.push({ k: 'repos', sec: rs, bloc: 'principal' });
        }
        if (s < Sx) st.push({ k: 'repos', sec: CH.mode === 'tabata' ? 60 : CH.reposSeries, bloc: 'principal' });
      }
    } else if (CH.mode === 'emom') {
      for (var m = 1; m <= CH.emom; m++) w(60, CH.emomTxt || 'Travail', 'Minute ' + m + '/' + CH.emom);
    }
    return st;
  }
  VIEWS.chrono = function () {
    var modes = [['intervalles', '🔁 Intervalles'], ['tabata', '⚡ Tabata'], ['emom', '⏰ EMOM'], ['libre', '⏱️ Chrono libre']];
    var out = '<div class="page-h"><h1>Chrono</h1><p>Minuteurs d\'intervalles avec bips et voix, pour tes propres séances.</p></div><div class="chips seg">' + modes.map(function (m) { return '<button class="chip-b' + (CH.mode === m[0] ? ' on' : '') + '" data-act="chmode" data-v="' + m[0] + '">' + m[1] + '</button>'; }).join('') + '</div>';
    if (CH.mode === 'libre') {
      out += '<div class="card sw"><div class="sw-t" id="sw-t">' + swText(swNow()) + '</div><div class="row c"><button class="btn big go" data-act="sw-go">' + (CH.sw.run ? '⏸ Pause' : '▶ Démarrer') + '</button><button class="btn" data-act="sw-lap"' + (CH.sw.run ? '' : ' disabled') + '>🏁 Tour</button><button class="btn ghost" data-act="sw-reset">↺ Zéro</button></div><ol class="laps" id="laps">' + CH.sw.laps.map(function (l, i) { return '<li><span>Tour ' + (i + 1) + '</span><b>' + swText(l) + '</b></li>'; }).reverse().join('') + '</ol></div>';
      return out + credit();
    }
    var st = chronoSteps(), tot = F.estimate(st);
    out += '<div class="card chb">';
    if (CH.mode === 'intervalles') out += stepper('travail', 'Travail', 5, 300, 5, ' s') + stepper('repos', 'Repos', 0, 300, 5, ' s') + stepper('tours', 'Tours', 1, 30, 1) + stepper('series', 'Séries', 1, 10, 1) + (CH.series > 1 ? stepper('reposSeries', 'Repos entre séries', 10, 300, 10, ' s') : '');
    if (CH.mode === 'tabata') out += '<p class="hint">Le classique : <b>20 s à fond, 10 s de repos, 8 fois</b> (4 minutes). Choisis un exercice simple (jumping jacks, squats, montées de genoux…).</p>' + stepper('blocs', 'Blocs de 4 min', 1, 6, 1);
    if (CH.mode === 'emom') out += '<p class="hint"><b>EMOM</b> = « Every Minute On the Minute » : au début de chaque minute, fais ton exercice ; le temps qui reste, c\'est ton repos.</p>' + stepper('emom', 'Minutes', 2, 30, 1) + '<label class="fld">À faire chaque minute<input id="emom-txt" maxlength="40" value="' + esc(CH.emomTxt) + '"></label>';
    out += '<div class="ch-tot">Durée totale <b>' + fmtClock(tot) + '</b></div><button class="btn big go wide" data-act="chrono-go">▶ Démarrer</button></div>';
    out += '<div class="card"><h3>💡 Idées</h3><ul class="ideas"><li><b>Tabata cardio :</b> jumping jacks, puis montées de genoux, puis squats sautés…</li><li><b>Intervalles 40/20 × 8 :</b> alterne pompes et squats.</li><li><b>EMOM 10 min :</b> 5 burpees chaque minute (ou 8 burpees sans saut).</li></ul></div>';
    return out + credit();
  };
  AFTER.chrono = function () {
    var i = $('#emom-txt'); if (i) i.addEventListener('input', function () { CH.emomTxt = i.value; saveCH(); });
    if (CH.mode === 'libre' && CH.sw.run) swLoop();
  };
  function swNow() { return CH.sw.acc + (CH.sw.run ? (performance.now() - CH.sw.t0) / 1000 : 0); }
  function swText(t) { var m = Math.floor(t / 60), s = Math.floor(t % 60), c = Math.floor(t * 10 % 10); return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s + '<small>.' + c + '</small>'; }
  function swLoop() { var el = $('#sw-t'); if (!el || !CH.sw.run) return; el.innerHTML = swText(swNow()); requestAnimationFrame(swLoop); }

  /* ---------- Quiz ---------- */
  var QZ = null;
  var QSTEPS = ['objectif', 'niveau', 'jours', 'duree', 'mat', 'sport'];
  function quiz() { QZ = { i: 0, d: Object.assign({ objectif: 'force', niveau: 1, jours: 3, duree: 20, mat: ['chaise'], sport: 'aucun' }, S.profil || {}) }; renderQuiz(); }
  function opt(k, v, inner, multi) {
    var on = multi ? QZ.d[k].indexOf(v) >= 0 : QZ.d[k] === v;
    return '<button class="opt' + (on ? ' on' : '') + '" data-act="qz" data-k="' + k + '" data-v="' + v + '"' + (multi ? ' data-multi="1"' : '') + ' aria-pressed="' + on + '">' + inner + '</button>';
  }
  function renderQuiz() {
    var k = QSTEPS[QZ.i], body = '';
    if (k === 'objectif') body = '<h2>Ton objectif principal ?</h2><div class="opts">' + Object.keys(D.objectifs).map(function (o) { var x = D.objectifs[o]; return opt('objectif', o, '<span class="oe">' + x.emoji + '</span><b>' + x.nom + '</b><small>' + x.desc + '</small>'); }).join('') + '</div>';
    if (k === 'niveau') body = '<h2>Ton niveau actuel ?</h2><p class="hint">Sois honnête : c\'est mieux de commencer un peu trop facile. Le programme monte tout seul.</p><div class="opts">' +
      opt('niveau', 1, '<span class="oe">🌱</span><b>Je débute</b><small>Je fais peu de sport, ou 5 pompes c\'est déjà dur.</small>') +
      opt('niveau', 2, '<span class="oe">🌿</span><b>Ça va</b><small>Je fais du sport 1-2 fois par semaine, ~10 pompes ok.</small>') +
      opt('niveau', 3, '<span class="oe">🌳</span><b>Je suis à l\'aise</b><small>Sport régulier, 20 pompes propres sans souci.</small>') + '</div>';
    if (k === 'jours') body = '<h2>Combien de séances par semaine ?</h2><p class="hint">Les jours de repos sont prévus automatiquement entre les séances.</p><div class="opts row-opts">' + [2, 3, 4, 5, 6].map(function (n) { return opt('jours', n, '<b class="num">' + n + '</b><small>' + ['', '', 'tranquille', 'idéal', 'motivé', 'à fond', 'pour les accros'][n] + '</small>'); }).join('') + '</div>';
    if (k === 'duree') body = '<h2>Combien de temps par séance ?</h2><p class="hint">Échauffement et étirements compris.</p><div class="opts row-opts">' + [10, 20, 30, 45].map(function (n) { return opt('duree', n, '<b class="num">' + n + '</b><small>min</small>'); }).join('') + '</div>';
    if (k === 'mat') body = '<h2>Tu as quoi sous la main ?</h2><p class="hint">Rien du tout ? Pas de souci, tout marche au poids du corps. Coche ce que tu as.</p><div class="opts">' + Object.keys(D.materiel).map(function (m) { var x = D.materiel[m]; return opt('mat', m, '<span class="oe">' + x.emoji + '</span><b>' + x.nom + '</b>', true); }).join('') + '</div>';
    if (k === 'sport') body = '<h2>Tu pratiques un sport ?</h2><p class="hint">Si ton objectif est « en forme pour mon sport », Forge adapte les séances.</p><div class="opts grid-opts">' + Object.keys(D.sports).map(function (s) { var x = D.sports[s]; return opt('sport', s, '<span class="oe">' + x.emoji + '</span><b>' + x.nom + '</b>'); }).join('') + '</div>';
    var dots = QSTEPS.map(function (_, i) { return '<i class="' + (i <= QZ.i ? 'on' : '') + '"></i>'; }).join('');
    var last = QZ.i === QSTEPS.length - 1;
    openModal('<div class="quiz"><div class="qz-dots">' + dots + '</div><div class="qz-n">Question ' + (QZ.i + 1) + '/' + QSTEPS.length + '</div>' + body +
      '<div class="qz-nav">' + (QZ.i ? '<button class="btn ghost" data-act="qz-prev">← Retour</button>' : '<span></span>') + '<button class="btn go" data-act="' + (last ? 'qz-fin' : 'qz-next') + '">' + (last ? '⚡ Générer mon programme' : 'Suivant →') + '</button></div></div>', 'full');
  }
  function quizFinish() {
    var d = QZ.d, p = Object.assign({}, d, { semaines: 8 });
    if (d.objectif === 'sport' && d.sport === 'aucun') p.objectif = 'bienetre';
    var plan = F.generatePlan(p, TODAY);
    var first = F.planSessions(plan)[0];
    var html = '<div class="quiz done"><div class="big-emoji">🎉</div><h2>Ton programme est prêt !</h2><div class="meta center"><span>📆 8 semaines</span><span>🏋️ ' + p.jours + ' séances/sem.</span><span>⏱️ ' + p.duree + ' min</span><span>' + D.objectifs[p.objectif].emoji + ' ' + D.objectifs[p.objectif].nom + '</span></div>' +
      '<ul class="plan-how"><li><b>Semaines 1 à 3</b> : on installe les bases, ça monte un peu chaque semaine.</li><li><b>Semaine 4</b> : récup (plus léger) pour assimiler.</li><li><b>Semaines 5 à 7</b> : versions plus dures débloquées.</li><li><b>Semaine 8</b> : semaine bilan + test de forme.</li></ul>' +
      sessionCard(first.s, { kicker: 'Ta première séance' }) +
      '<button class="btn big go wide" data-act="qz-ok">C\'est parti 💪</button></div>';
    QZ.plan = p;
    openModal(html, 'full');
  }

  /* ---------- démarrage de séances ---------- */
  function startSession(sess, meta) { closeModal(); window.FORGE_PLAYER.open(sess, meta || {}); }
  function sessionByKey(key) {
    var p = planObj(); if (!p) return null;
    var f = F.planSessions(p).filter(function (x) { return x.key === key; })[0];
    return f ? f.s : null;
  }

  /* fin de séance : appelée par le lecteur */
  function onSessionDone(sum, meta, sess) {
    var prevRec = F.computeRecords(S.historique, S.tests);
    var now = new Date();
    var entry = { date: TODAY, ts: now.getTime(), heure: now.getHours(), duree: sum.duree, reps: sum.reps, secTravail: sum.secTravail, titre: sess.titre, focus: meta.focus || sess.focus, nbExos: sum.nbExos, exos: sum.exos, ressenti: null, plan: meta.key || null };
    if (meta.chrono) entry.exos = [];
    S.historique.push(entry);
    if (meta.key && S.plan) {
      S.faits[meta.key] = TODAY;
      var info = planInfo();
      if (info && !info.next && S.programmesFinis.indexOf(S.plan.nom + '|' + S.plan.start) < 0) S.programmesFinis.push(S.plan.nom + '|' + S.plan.start);
    }
    var recs = meta.chrono ? [] : F.newRecords(prevRec, sum, TODAY);
    var badges = F.checkBadges(S, TODAY);
    save();
    return { entry: entry, records: recs, badges: badges, serie: F.serie(S.historique, TODAY) };
  }
  function setRessenti(entry, v) { entry.ressenti = v; save(); }

  /* ---------- actions ---------- */
  var ACT = {
    vue: function (a) { closeModal(); go(a.dataset.vue); },
    fermer: function () { closeModal(); },
    quiz: function () { quiz(); },
    qz: function (a) {
      var k = a.dataset.k, v = a.dataset.v; if (/^\d+$/.test(v)) v = +v;
      if (a.dataset.multi) { var arr = QZ.d[k], i = arr.indexOf(v); if (i >= 0) arr.splice(i, 1); else arr.push(v); }
      else QZ.d[k] = v;
      vib(10); renderQuiz();
      if (!a.dataset.multi) setTimeout(function () { if (QZ && QSTEPS[QZ.i] === k && QZ.i < QSTEPS.length - 1) { QZ.i++; renderQuiz(); } }, 220);
    },
    'qz-next': function () { QZ.i = Math.min(QSTEPS.length - 1, QZ.i + 1); renderQuiz(); },
    'qz-prev': function () { QZ.i = Math.max(0, QZ.i - 1); renderQuiz(); },
    'qz-fin': function () { quizFinish(); },
    'qz-ok': function () {
      S.profil = Object.assign({}, QZ.d);
      S.plan = { src: 'perso', nom: 'Mon programme', emoji: D.objectifs[QZ.plan.objectif].emoji, params: QZ.plan, start: TODAY };
      S.faits = {}; PLAN = null; save(); closeModal(); go('aujourdhui'); toast('Programme créé ! 🎉'); confetti(60);
    },
    'lancer-plan': function (a) { var s = sessionByKey(a.dataset.key); if (s) startSession(s, { key: a.dataset.key }); },
    'voir-seance': function (a) {
      var s = sessionByKey(a.dataset.key); if (!s) return;
      openModal(sessionDetailHtml(s, S.plan.nom) + '<button class="btn big go wide" data-act="lancer-plan" data-key="' + a.dataset.key + '">▶ Lancer cette séance</button>');
    },
    'lancer-quick': function (a) { startSession(F.buildQuick(a.dataset.q, S.profil), { focus: a.dataset.q }); },
    essayer: function (a) { startSession(F.buildSingle(a.dataset.id, S.profil), { focus: 'essai' }); },
    'stop-plan': function () { if (confirm('Arrêter ce programme ? Ton historique et tes records sont conservés.')) { S.plan = null; S.faits = {}; PLAN = null; save(); render(); } },
    'voir-prog': function (a) {
      var p = D.programmes.filter(function (x) { return x.id === a.dataset.id; })[0]; if (!p) return;
      var lvl = (S.profil && S.profil.niveau) || p.params.niveau, mat = (S.profil && S.profil.mat) || ['chaise'];
      var params = Object.assign({}, p.params, { niveau: p.id === 'debutant-4' ? 1 : lvl, mat: mat, preset: p.id });
      var plan = F.generatePlan(params, TODAY), first = F.planSessions(plan)[0];
      openModal('<div class="kicker">Programme tout prêt</div><h2>' + p.emoji + ' ' + esc(p.nom) + '</h2><p>' + esc(p.desc) + '</p><div class="meta"><span>📆 ' + params.semaines + ' semaines</span><span>🏋️ ' + params.jours + '×/sem.</span><span>⏱️ ' + params.duree + ' min</span><span>Niveau ' + params.niveau + '</span></div>' +
        sessionCard(first.s, { kicker: 'Séance 1' }) +
        '<div class="row"><button class="btn big go" data-act="start-prog" data-id="' + p.id + '">✅ Commencer ce programme</button><button class="btn" data-act="try-prog" data-id="' + p.id + '">▶ Juste essayer une séance</button></div>');
      ACT._prog = { p: p, params: params, plan: plan };
    },
    'start-prog': function () {
      var x = ACT._prog; if (!x) return;
      if (S.plan && planInfo().done > 0 && !confirm('Remplacer ton programme actuel ? (L\'historique est conservé.)')) return;
      S.plan = { src: x.p.id, nom: x.p.nom, emoji: x.p.emoji, params: x.params, start: TODAY };
      S.faits = {}; PLAN = null; save(); closeModal(); go('aujourdhui'); toast(x.p.emoji + ' ' + x.p.nom + ' lancé !'); confetti(60);
    },
    'try-prog': function () { var x = ACT._prog; if (x) startSession(F.planSessions(x.plan)[0].s, { focus: x.p.id }); },
    exo: function (a) { closeModal(); go('exercice', { id: a.dataset.id }); },
    fcat: function (a) { FILT.cat = a.dataset.v; render(); },
    fniv: function (a) { FILT.niv = +a.dataset.v; render(); },
    fmat: function () { FILT.sansMat = !FILT.sansMat; render(); },
    vitesse: function (a) { var f = $('#ed-fig'); if (f && f._fig) f._fig.speed = +a.dataset.v; $$('[data-act=vitesse]').forEach(function (b) { b.classList.toggle('on', b === a); }); },
    export: function () {
      var blob = new Blob([F.exportData(S)], { type: 'application/json' });
      var url = URL.createObjectURL(blob), l = document.createElement('a');
      l.href = url; l.download = 'forge-sauvegarde-' + TODAY + '.json'; document.body.appendChild(l); l.click(); l.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
      toast('Sauvegarde téléchargée 💾');
    },
    test: function (a) { window.FORGE_PLAYER.test(a.dataset.id); },
    chmode: function (a) { CH.mode = a.dataset.v; saveCH(); render(); },
    stp: function (a) { var k = a.dataset.k; CH[k] = Math.max(+a.dataset.min, Math.min(+a.dataset.max, CH[k] + +a.dataset.d)); saveCH(); vib(8); render(); },
    'chrono-go': function () {
      var st = chronoSteps();
      var nom = CH.mode === 'tabata' ? 'Tabata' : CH.mode === 'emom' ? 'EMOM ' + CH.emom + ' min' : 'Intervalles ' + CH.travail + '/' + CH.repos;
      window.FORGE_PLAYER.open({ titre: nom, focus: 'chrono', steps: st, estim: F.estimate(st) }, { chrono: true, focus: 'chrono' });
    },
    'sw-go': function () { var s = CH.sw; if (s.run) { s.acc += (performance.now() - s.t0) / 1000; s.run = false; } else { s.t0 = performance.now(); s.run = true; } render(); },
    'sw-lap': function () { CH.sw.laps.push(swNow()); render(); },
    'sw-reset': function () { CH.sw = { run: false, t0: 0, acc: 0, laps: [] }; render(); },
    reglages: function () { settings(); },
    'rg': function (a) { var k = a.dataset.k; S.reglages[k] = !S.reglages[k]; save(); settings(); },
    'rg-voix': function () { window.FORGE_PLAYER.say('Salut ! Je suis ton coach. On va bien bosser ensemble.', true); },
    'reset-all': function () {
      if (!confirm('Tout effacer (programme, historique, records, badges) ? C\'est définitif.')) return;
      S = F.defaults(); PLAN = null; save(); closeModal(); go('aujourdhui'); toast('Tout est remis à zéro.');
    },
    install: function () { if (deferred) { deferred.prompt(); deferred.userChoice.then(function () { deferred = null; $('#btn-install').hidden = true; }); } }
  };
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-act]');
    if (!a || a.disabled) return;
    var f = ACT[a.dataset.act];
    if (f) { f(a, e); }
  });
  $$('.tab').forEach(function (t) { t.addEventListener('click', function () { vib(8); closeModal(); go(t.dataset.vue); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('#modal').hidden && !window.FORGE_PLAYER.isOpen()) closeModal(); });
  $('#modal').addEventListener('click', function (e) { if (e.target.id === 'modal') closeModal(); });

  function importFile(e) {
    var f = e.target.files[0]; if (!f) return;
    var r = new FileReader();
    r.onload = function () {
      try {
        var st = F.importData(r.result);
        if (!confirm('Remplacer tes données actuelles par cette sauvegarde (' + st.historique.length + ' séances) ?')) return;
        S = st; PLAN = null; save(); render(); toast('Sauvegarde importée ✅');
      } catch (err) { toast(err.message, 4000); }
    };
    r.readAsText(f);
  }

  function settings() {
    var r = S.reglages;
    function sw(k, lab, sub) { return '<button class="sw-row" data-act="rg" data-k="' + k + '" role="switch" aria-checked="' + !!r[k] + '"><span><b>' + lab + '</b><small>' + sub + '</small></span><i class="tg' + (r[k] ? ' on' : '') + '"></i></button>'; }
    openModal('<h2>⚙️ Réglages</h2>' + sw('voix', '🗣️ Coach vocal', 'Annonce les exercices et t\'encourage') + sw('sons', '🔔 Bips', '3-2-1 avant chaque changement') + sw('vibrations', '📳 Vibrations', 'Sur les téléphones compatibles') +
      '<button class="btn" data-act="rg-voix">Tester la voix</button>' +
      '<h3>💾 Mes données</h3><p class="hint">Tout est stocké uniquement sur cet appareil.</p><div class="row"><button class="btn" data-act="export">⬇️ Exporter</button><label class="btn">⬆️ Importer<input type="file" id="imp2" accept="application/json,.json" hidden></label><button class="btn ghost danger" data-act="reset-all">🗑️ Tout effacer</button></div>' +
      '<h3>ℹ️ À propos</h3><p class="hint">Forge est un coach sportif gratuit, sans pub et sans compte, conçu pour s\'entraîner à la maison au poids du corps. Il ne remplace pas l\'avis d\'un médecin ou d\'un coach : en cas de douleur ou de problème de santé, demande conseil à un adulte.</p>' +
      (MODE !== 'normal' ? '<p class="note">Mode ' + MODE + ' : rien n\'est enregistré.</p>' : ''));
    var i = $('#imp2'); if (i) i.addEventListener('change', importFile);
  }

  /* ---------- confettis ---------- */
  function confetti(n) {
    var c = $('#confetti'), ctx = c.getContext('2d'), W = c.width = innerWidth, H = c.height = innerHeight;
    var cols = ['#a855f7', '#f472b6', '#a3e635', '#facc15', '#22d3ee', '#fb923c'], ps = [];
    for (var i = 0; i < (n || 140); i++) ps.push({ x: W / 2 + (Math.random() - 0.5) * W * 0.3, y: H * 0.35, vx: (Math.random() - 0.5) * 14, vy: -Math.random() * 15 - 4, r: Math.random() * 360, vr: (Math.random() - 0.5) * 20, w: 6 + Math.random() * 7, h: 4 + Math.random() * 5, c: cols[i % cols.length] });
    var t0 = performance.now(); c.classList.add('on');
    (function fr(now) {
      ctx.clearRect(0, 0, W, H);
      var alive = now - t0 < 3200;
      ps.forEach(function (p) { p.vy += 0.4; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r * Math.PI / 180); ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore(); });
      if (alive) requestAnimationFrame(fr); else { ctx.clearRect(0, 0, W, H); c.classList.remove('on'); }
    })(t0);
  }

  /* ---------- PWA ---------- */
  var deferred = null;
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && MODE === 'normal') {
    addEventListener('load', function () { navigator.serviceWorker.register('sw.js', { scope: './' }).catch(function () { }); });
  }
  addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; $('#btn-install').hidden = false; });
  addEventListener('appinstalled', function () { $('#btn-install').hidden = true; toast('Forge est installé 🎉'); });

  /* ---------- API pour le lecteur & les tests ---------- */
  window.FORGE_APP = {
    get S() { return S; }, set S(v) { S = v; PLAN = null; },
    TODAY: TODAY, MODE: MODE, Q: Q, esc: esc, fmtClock: fmtClock, fmtDur: fmtDur, plural: plural, toast: toast, vib: vib, confetti: confetti,
    onSessionDone: onSessionDone, setRessenti: setRessenti, saveTest: saveTest, go: go, render: render, mountFigs: mountFigs, openModal: openModal, closeModal: closeModal,
    sessionByKey: sessionByKey, planInfo: planInfo, chronoSteps: chronoSteps, CH: CH, TESTS: TESTS, save: save,
    get VIEW() { return VIEW; }
  };

  /* ---------- démarrage ---------- */
  function boot() {
    if (MODE !== 'normal') document.body.classList.add('mode-' + MODE);
    if (Q.get('noanim') === '1') document.body.classList.add('noanim');
    var v = Q.get('vue');
    if (MODE === 'test') { if (window.FORGE_TESTS) window.FORGE_TESTS.run(); return; }
    if (v === 'seance') {
      go('aujourdhui');
      var prog = Q.get('prog') || 'plan', sess = null, meta = {};
      if (prog === 'plan') { var inf = planInfo(); if (inf && inf.next) { sess = inf.next.s; meta.key = inf.next.key; } }
      if (!sess && F.QUICK[prog]) { sess = F.buildQuick(prog, S.profil); meta.focus = prog; }
      if (!sess && EX[prog]) sess = F.buildSingle(prog, S.profil);
      if (!sess && prog === 'chrono') { sess = { titre: 'Tabata', focus: 'chrono', steps: (CH.mode = 'tabata', chronoSteps()) }; meta.chrono = true; }
      if (!sess) { var pp = D.programmes.filter(function (x) { return x.id === prog; })[0]; if (pp) sess = F.planSessions(F.generatePlan(Object.assign({}, pp.params, { mat: ['chaise', 'sac', 'barre'] }), TODAY))[0].s; }
      if (!sess) sess = F.buildQuick('matin', S.profil);
      window.FORGE_PLAYER.open(sess, meta, { etape: +(Q.get('etape') || 0), fin: Q.get('fin') === '1', pause: Q.get('pause') === '1' });
      return;
    }
    if (v === 'quiz') { go('aujourdhui'); quiz(); if (Q.get('q')) { QZ.i = +Q.get('q'); renderQuiz(); } return; }
    if (v === 'reglages') { go('aujourdhui'); settings(); return; }
    if (v === 'prog') { go('programmes'); ACT['voir-prog']({ dataset: { id: Q.get('id') || 'defi-pompes' } }); return; }
    if (v === 'testrun') { go('tests'); window.FORGE_PLAYER.test(Q.get('id') || 'pompes', +(Q.get('phase') || 0)); return; }
    go(VIEWS[v] ? v : 'aujourdhui', { id: Q.get('id') });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
