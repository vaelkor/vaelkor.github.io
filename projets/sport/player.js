/* Forge · lecteur de séance plein écran, coach vocal, bips, wake lock, bilan, tests de forme guidés */
(function () {
  'use strict';
  var F = window.FORGE, A = window.FORGE_ANIM, EX = F.EX;
  function APP() { return window.FORGE_APP; }
  function $(s, r) { return (r || document).querySelector(s); }
  function esc(s) { return APP().esc(s); }
  function R() { return APP().S.reglages; }
  var root = null;

  /* ---------- audio, voix, vibrations, écran ---------- */
  var actx = null;
  function audio() {
    if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { actx = null; } }
    if (actx && actx.state === 'suspended') actx.resume();
    return actx;
  }
  function beep(f, d, vol, type) {
    if (!R().sons) return;
    var c = audio(); if (!c) return;
    var o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
    o.type = type || 'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.25, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + (d || 0.12));
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + (d || 0.12) + 0.02);
  }
  var voice = null;
  function pickVoice() {
    if (!('speechSynthesis' in window)) return;
    var vs = speechSynthesis.getVoices().filter(function (v) { return /^fr/i.test(v.lang); });
    voice = vs.filter(function (v) { return /fr-FR/i.test(v.lang) && /(Google|Natural|Online|Amélie|Thomas|Denise|Henri)/i.test(v.name); })[0] || vs.filter(function (v) { return /fr-FR/i.test(v.lang); })[0] || vs[0] || null;
  }
  if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
  function say(txt, force) {
    if ((!R().voix && !force) || !('speechSynthesis' in window) || APP().MODE === 'test') return;
    try {
      speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(txt);
      u.lang = 'fr-FR'; if (voice) u.voice = voice; u.rate = R().vitesseVoix || 1.05; u.pitch = 1.05;
      speechSynthesis.speak(u);
    } catch (e) { }
  }
  function vib(p) { APP().vib(p); }
  var wake = null;
  function lockScreen() {
    if (!('wakeLock' in navigator)) return;
    navigator.wakeLock.request('screen').then(function (w) { wake = w; }).catch(function () { });
  }
  function unlockScreen() { if (wake) { try { wake.release(); } catch (e) { } wake = null; } }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && root && !root.hidden) lockScreen(); });

  /* ---------- lecteur ---------- */
  var P = null; /* { seq, sess, meta, raf, last, fig, figId } */
  var ENC = ['Lâche rien !', 'Allez, t\'es au top !', 'Respire, garde la forme !', 'Tu gères !', 'Encore un effort !'];
  function rnd(a) { return a[Math.floor(Math.random() * a.length)]; }
  function nomEx(s) { return s && s.id ? EX[s.id].nom : (s && s.label) || 'Travail'; }
  function stepVal(s) { if (s.k !== 'exo') return ''; if (s.mode === 'reps') return s.val + ' répétitions'; return s.val + ' secondes'; }

  function open(sess, meta, opts) {
    opts = opts || {};
    root = $('#player');
    if (P) stop();
    audio();
    P = { sess: sess, meta: meta || {}, last: 0, fig: null, figId: null, res: null };
    P.seq = new F.Seq(sess.steps, onEv);
    root.hidden = false; root.className = 'player on' + (meta && meta.chrono ? ' chrono' : '');
    document.body.classList.add('noscroll');
    lockScreen();
    if (opts.etape) { P.quiet = true; for (var i = 0; i < opts.etape && !P.seq.done; i++) { var c = P.seq.cur(); if (c.k === 'exo' && c.mode === 'reps') P.seq.finishReps(c.val); else P.seq.tick(P.seq.rem() + 0.001); } P.quiet = false; }
    if (opts.fin) { P.quiet = true; while (!P.seq.done) { var c2 = P.seq.cur(); if (c2.k === 'exo' && c2.mode === 'reps') P.seq.finishReps(c2.val); else P.seq.tick(P.seq.rem() + 0.001); } P.quiet = false; return; }
    renderStep(true);
    if (opts.pause) P.seq.pause(true);
    P.raf = requestAnimationFrame(loop);
  }
  function stop() {
    if (!P) return;
    cancelAnimationFrame(P.raf);
    P = null;
  }
  function close() {
    stop(); unlockScreen();
    if ('speechSynthesis' in window) try { speechSynthesis.cancel(); } catch (e) { }
    root.hidden = true; root.innerHTML = ''; document.body.classList.remove('noscroll');
    if (T) { clearInterval(T.iv); T = null; }
    APP().render();
  }
  function loop(now) {
    if (!P) return;
    if (P.last) { var dt = Math.min(5, (now - P.last) / 1000); P.seq.tick(dt); }
    P.last = now;
    if (P && !P.seq.done) updateTimer();
    if (P) P.raf = requestAnimationFrame(loop);
  }

  function onEv(type, x, seq) {
    if (!P || !P.seq) return;
    if (type === 'etape') {
      if (P.quiet) return;
      renderStep(false);
      var s = x, nx = seq.next();
      if (s.k === 'prep') say('Prépare-toi ! On commence par : ' + nomEx(nx) + '.');
      else if (s.k === 'repos') { say('Repos' + (s.sec >= 30 ? ', ' + s.sec + ' secondes' : '') + '. Ensuite : ' + nomEx(nx) + '.'); beep(440, 0.35, 0.2); vib([40, 40, 40]); }
      else {
        var t = s.cote === 2 ? 'Change de côté ! ' : '';
        if (!s.id) t += (s.info && /Minute/.test(s.info) ? s.info.replace(/\/.*/, '') + '. ' : '') + (s.label || 'Travail') + ' !';
        else t += nomEx(s) + '. ' + stepVal(s) + (s.cote === 1 ? ', premier côté' : '') + '.';
        say(t); beep(990, 0.4, 0.28, 'triangle'); vib(120);
      }
    } else if (type === 'dix') { if (!P.quiet) say('Encore 10 secondes !'); }
    else if (type === 'moitie') { if (!P.quiet && x.id) say('Moitié ! ' + rnd(ENC)); }
    else if (type === 'bip') { if (!P.quiet) { beep(x === 1 ? 760 : 660, 0.12, 0.25); vib(30); } }
    else if (type === 'fin') finish();
    else if (type === 'swap') { renderStep(false); say('Version plus facile : ' + EX[x.to].nom + '.'); vib(40); }
    else if (type === 'pause') renderCtrl();
  }

  var BLOCS = { echauffement: '🔥 Échauffement', principal: '💪 Bloc principal', retour: '🧘 Retour au calme' };
  function renderStep(first) {
    var seq = P.seq, s = seq.cur(), nx = seq.next(), n = seq.steps.length;
    var isRest = s.k === 'repos' || s.k === 'prep', chrono = !!P.meta.chrono;
    var figId = isRest ? (nx && nx.id) : s.id;
    var e = s.id ? EX[s.id] : null;
    var phase = s.k === 'prep' ? '⏳ Prépare-toi' : s.k === 'repos' ? '😮‍💨 Repos' : chrono ? (s.info || 'Travail') : (BLOCS[s.bloc] || '') + (s.info && s.info.indexOf('Tour') === 0 || s.info && s.info.indexOf('Série') === 0 ? ' · ' + s.info : '');
    var title = s.k === 'prep' ? 'C\'est bientôt parti' : s.k === 'repos' ? 'Repos' : (e ? e.nom : (s.label || 'Travail'));
    var sub = s.k === 'exo' && s.cote ? (s.cote === 1 ? 'Côté 1 / 2' : 'Autre côté 2 / 2') : '';
    var cue = e ? e.conseils[(seq.i + (s.cote || 0)) % e.conseils.length] : (isRest && nx && nx.id ? 'Ensuite : ' + EX[nx.id].nom + ' ' + (nx.mode === 'reps' ? '×' + nx.val : nx.val + ' s') : '');
    var pct = Math.round(seq.i / Math.max(1, n - 1) * 100);
    var exoCount = seq.steps.filter(function (x) { return x.k === 'exo'; }).length, exoIdx = seq.steps.slice(0, seq.i + 1).filter(function (x) { return x.k === 'exo'; }).length;
    var html = '<div class="pl-top"><button class="pl-ic" data-pl="quit" aria-label="Quitter">✕</button><div class="pl-title"><small>' + esc(P.sess.titre) + '</small><b>' + phase + '</b></div><span class="pl-count">' + exoIdx + '/' + exoCount + '</span><button class="pl-ic" data-pl="son" aria-label="Son">' + (R().voix || R().sons ? '🔊' : '🔇') + '</button></div>' +
      '<div class="pl-prog"><i style="width:' + pct + '%"></i></div>' +
      '<div class="pl-main ' + (isRest ? 'is-rest' : s.mode === 'reps' ? 'is-reps' : 'is-time') + (s.k === 'prep' ? ' is-prep' : '') + '">' +
      '<div class="pl-stage">' + (figId ? '<div class="pl-fig" id="pl-fig"></div>' : '<div class="pl-bigic">' + (isRest ? '😮‍💨' : '🔥') + '</div>') + (isRest && nx ? '<div class="pl-next-lab">Ensuite</div>' : '') + '</div>' +
      '<div class="pl-side"><div class="pl-name"><h2>' + esc(isRest && nx ? (s.k === 'prep' ? 'Prépare-toi' : 'Repos') : title) + '</h2>' + (sub ? '<span class="pl-sub">' + sub + '</span>' : '') + '</div>' +
      (isRest && nx ? '<div class="pl-upnext">' + esc(nomEx(nx)) + ' <b>' + (nx.mode === 'reps' ? '×' + nx.val : nx.val + ' s') + '</b>' + (nx.cote ? ' <small>par côté</small>' : '') + '</div>' : '') +
      (s.k === 'exo' && s.mode === 'reps' ? repsHtml(s) : timerHtml()) +
      (cue && !isRest ? '<div class="pl-cue">💡 ' + esc(cue) + '</div>' : '') +
      '<div class="pl-ctrl" id="pl-ctrl"></div>' +
      '<div class="pl-extra">' + (s.k === 'exo' && e && e.facile ? '<button class="btn soft" data-pl="facile">😮‍💨 Trop dur → version facile</button>' : '') + (isRest ? '<button class="btn soft" data-pl="plus">+20 s</button><button class="btn soft" data-pl="skip">Je suis prêt ⏭</button>' : '') + '</div>' +
      (!isRest && nx ? '<div class="pl-nx">Ensuite : <b>' + esc(nomEx(nx)) + '</b></div>' : '') +
      '</div></div>';
    root.innerHTML = html;
    if (figId) {
      var host = $('#pl-fig');
      P.fig = A.Figure(host, figId, { minW: 210, minH: 150, pad: 10, align: 'mid' });
      P.figId = figId;
    }
    renderCtrl();
    updateTimer();
  }
  function timerHtml() {
    return '<div class="pl-timer"><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="88" class="tr-bg"/><circle cx="100" cy="100" r="88" class="tr-fg" id="tr-fg" pathLength="1000" stroke-dasharray="1000" stroke-dashoffset="0" transform="rotate(-90 100 100)"/></svg><div class="tr-n" id="tr-n">0</div><div class="tr-l" id="tr-l"></div></div>';
  }
  function repsHtml(s) {
    return '<div class="pl-reps"><button class="tap" data-pl="tap" aria-label="Compter une répétition"><b id="rp-n">' + P.seq.count + '</b><span>/ ' + s.val + (EX[s.id] && EX[s.id].cote ? ' <small>ce côté</small>' : '') + '</span><small>tape pour compter</small></button><div class="rp-side"><div class="rp-t" id="rp-t">0:00</div><button class="btn big go" data-pl="fini">✓ Fini</button></div></div>';
  }
  function renderCtrl() {
    var c = $('#pl-ctrl'); if (!c || !P) return;
    var paused = P.seq.paused;
    c.innerHTML = '<button class="pc" data-pl="back" aria-label="Précédent">⏮</button><button class="pc main" data-pl="pause" aria-label="' + (paused ? 'Reprendre' : 'Pause') + '">' + (paused ? '▶' : '⏸') + '</button><button class="pc" data-pl="skip" aria-label="Passer">⏭</button>';
    root.classList.toggle('paused', paused);
    if (P.fig) P.fig.paused = paused;
  }
  function updateTimer() {
    var seq = P.seq, s = seq.cur(), d = seq.dur(s);
    var n = $('#tr-n');
    if (n && d != null) {
      var rem = seq.rem();
      n.textContent = rem >= 60 ? APP().fmtClock(rem) : Math.ceil(rem);
      var fg = $('#tr-fg'); if (fg) fg.setAttribute('stroke-dashoffset', String(Math.round(1000 * (1 - rem / d))));
      var l = $('#tr-l'); if (l) l.textContent = s.k === 'repos' ? 'repos' : s.k === 'prep' ? 'prépare-toi' : 'secondes';
      root.classList.toggle('last3', rem <= 3.05 && rem > 0);
    }
    var t = $('#rp-t'); if (t) t.textContent = APP().fmtClock(seq.t);
  }

  /* ---------- fin de séance ---------- */
  function finish() {
    var sum = P.seq.summary();
    var res = APP().onSessionDone(sum, P.meta, P.sess);
    P.res = res;
    cancelAnimationFrame(P.raf);
    unlockScreen();
    var em = [['😴', 'Crevé'], ['😐', 'Bof'], ['💪', 'Bien'], ['🔥', 'À fond']];
    var recs = res.records.slice(0, 4), badges = res.badges;
    root.className = 'player on fin';
    root.innerHTML = '<div class="pl-top"><span></span><div class="pl-title"><small>' + esc(P.sess.titre) + '</small><b>Séance terminée</b></div><span></span><button class="pl-ic" data-pl="close" aria-label="Fermer">✕</button></div>' +
      '<div class="fin-w"><div class="fin-h"><div class="fin-trophy">🏆</div><h1>Bravo, t\'as tout donné !</h1><p>' + (res.serie.actuelle > 1 ? 'Série en cours : <b>' + res.serie.actuelle + ' séances</b> 🔥' : 'Une séance de plus dans la boîte. Le corps se forge comme ça.') + '</p></div>' +
      '<div class="tiles fin-t"><div class="tile"><span class="ti-i">⏱️</span><b>' + APP().fmtDur(sum.duree) + '</b><span>durée</span></div><div class="tile"><span class="ti-i">🏋️</span><b>' + sum.nbExos + '</b><span>exercices</span></div><div class="tile"><span class="ti-i">🔢</span><b>' + sum.reps + '</b><span>répétitions</span></div><div class="tile"><span class="ti-i">⚡</span><b>' + APP().fmtDur(sum.secTravail) + '</b><span>d\'effort chrono</span></div></div>' +
      (recs.length ? '<div class="card fin-rec"><h3>🏅 Nouveaux records</h3><ul>' + recs.map(function (r) { return '<li><b>' + esc(EX[r.id].nom) + '</b> : ' + r.val + (r.kind === 'sec' ? ' s' : ' reps') + (r.avant ? ' <small>(avant : ' + r.avant + ')</small>' : '') + '</li>'; }).join('') + '</ul></div>' : '') +
      (badges.length ? '<div class="card fin-badges"><h3>✨ Badge' + (badges.length > 1 ? 's' : '') + ' débloqué' + (badges.length > 1 ? 's' : '') + '</h3><div class="badges">' + badges.map(function (b) { return '<div class="badge got pop"><span class="be">' + b.emoji + '</span><b>' + esc(b.nom) + '</b><small>' + esc(b.desc) + '</small></div>'; }).join('') + '</div></div>' : '') +
      '<div class="card ressenti"><h3>Comment tu te sens ?</h3><div class="em-row">' + em.map(function (x, i) { return '<button class="em" data-pl="ressenti" data-v="' + i + '" aria-label="' + x[1] + '"><span>' + x[0] + '</span><small>' + x[1] + '</small></button>'; }).join('') + '</div><p class="hint" id="res-msg">Ça aide à ajuster : si c\'est souvent « crevé », prends plus de repos ou passe aux versions faciles.</p></div>' +
      '<div class="note">💧 Bois un grand verre d\'eau. Et pense à bien dormir ce soir, c\'est là que tu progresses.</div>' +
      '<button class="btn big go wide" data-pl="close">Terminer</button></div>';
    say('Séance terminée ! Bravo, t\'as tout donné.');
    beep(523, 0.15, 0.2); setTimeout(function () { beep(659, 0.15, 0.2); }, 160); setTimeout(function () { beep(784, 0.35, 0.25); }, 320);
    vib([100, 60, 100, 60, 200]);
    APP().confetti(170);
  }

  function quitDialog() {
    P.seq.pause(true);
    var has = P.seq.res.some(function (r) { return !r.skip; });
    var d = document.createElement('div');
    d.className = 'pl-dlg';
    d.innerHTML = '<div class="pl-dlg-b"><h3>Tu veux arrêter ?</h3><p>Pas de souci, ça arrive. Une séance courte vaut mieux que rien.</p>' +
      '<button class="btn go wide" data-pl="reprendre">▶ Je continue</button>' + (has ? '<button class="btn wide" data-pl="finir">✅ Terminer et enregistrer ce que j\'ai fait</button>' : '') + '<button class="btn ghost wide" data-pl="close">Quitter sans enregistrer</button></div>';
    root.appendChild(d);
  }

  root = document.getElementById('player');
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-pl]');
    if (!b || !root || !root.contains(b)) return;
    var a = b.dataset.pl;
    audio();
    if (a === 'close') { close(); return; }
    if (T) { testAct(a, b); return; }
    if (!P) return;
    var seq = P.seq;
    if (a === 'tap') { var c = seq.tap(); var n = $('#rp-n'); if (n) { n.textContent = c; n.parentNode.classList.remove('bump'); void n.offsetWidth; n.parentNode.classList.add('bump'); } vib(15); beep(1200, 0.04, 0.12); if (c === seq.cur().val) { say('Bien joué !'); vib([40, 30, 80]); } }
    else if (a === 'fini') { seq.finishReps(seq.count || seq.cur().val); }
    else if (a === 'pause') { seq.pause(); say(seq.paused ? 'Pause.' : 'On reprend !'); }
    else if (a === 'skip') seq.skip();
    else if (a === 'back') seq.back();
    else if (a === 'plus') { seq.addRest(20); updateTimer(); }
    else if (a === 'facile') seq.swapEasier();
    else if (a === 'son') { var on = !(R().voix || R().sons); R().voix = on; R().sons = on; APP().save(); b.textContent = on ? '🔊' : '🔇'; if (!on && 'speechSynthesis' in window) speechSynthesis.cancel(); }
    else if (a === 'quit') quitDialog();
    else if (a === 'reprendre') { var dl = root.querySelector('.pl-dlg'); if (dl) dl.remove(); seq.pause(false); }
    else if (a === 'finir') { var dl2 = root.querySelector('.pl-dlg'); if (dl2) dl2.remove(); seq.done = true; finish(); }
    else if (a === 'ressenti') {
      if (!P.res) return;
      APP().setRessenti(P.res.entry, +b.dataset.v);
      root.querySelectorAll('.em').forEach(function (x) { x.classList.toggle('on', x === b); });
      var m = ['Normal d\'être crevé parfois. Dors bien, et n\'hésite pas à prendre les versions faciles.', 'Ok ! Certains jours sont moins fun, l\'important c\'est d\'être venu.', 'Top ! C\'est exactement le bon niveau d\'effort.', 'Énorme ! Garde cette énergie, mais n\'oublie pas les jours de repos.'][+b.dataset.v];
      $('#res-msg').textContent = m; vib(20);
    }
  });
  document.addEventListener('keydown', function (e) {
    if (!P || !root || root.hidden || P.seq.done) return;
    if (e.key === ' ') { e.preventDefault(); P.seq.pause(); }
    else if (e.key === 'ArrowRight') P.seq.skip();
    else if (e.key === 'ArrowLeft') P.seq.back();
    else if (e.key === 'Enter' && P.seq.cur().mode === 'reps') P.seq.finishReps(P.seq.count || P.seq.cur().val);
  });

  /* ---------- tests de forme guidés ---------- */
  var T = null;
  function test(id, phase) {
    root = $('#player');
    if (P) stop();
    audio();
    var def = APP().TESTS.filter(function (t) { return t.id === id; })[0];
    T = { id: id, def: def, phase: phase || 0, n: 0, t: 0, iv: null, vals: {} };
    root.hidden = false; root.className = 'player on test';
    document.body.classList.add('noscroll');
    lockScreen();
    renderTest();
  }
  var RUF = [
    { t: 'Comment prendre ton pouls', x: 'Pose 2 doigts (index + majeur, <b>pas le pouce</b>) sur l\'intérieur du poignet, côté pouce, ou sur le côté du cou. Tu sens les battements ? Parfait. Tu vas compter pendant 15 secondes, Forge multiplie par 4.' },
    { t: '1. Pouls au repos', x: 'Assieds-toi ou allonge-toi au calme pendant au moins 1 minute. Puis lance le chrono et compte tes battements pendant 15 s.', timer: 15, input: 'p0' },
    { t: '2. 30 squats en 45 s', x: 'Suis le bip : un squat complet à chaque bip (toutes les 1,5 s). Pas plus vite !', timer: 45, metro: 1.5, fig: 'squat' },
    { t: '3. Pouls juste après', x: 'Tout de suite, assis : lance le chrono et compte pendant 15 s.', timer: 15, input: 'p1' },
    { t: '4. Pouls de récupération', x: 'Reste assis. Le chrono attend 45 s, puis te fait compter 15 s (ça fait 1 minute après l\'effort).', timer: 60, wait: 45, input: 'p2' },
    { t: 'Résultat', result: true }
  ];
  function renderTest() {
    var d = T.def, h = '<div class="pl-top"><button class="pl-ic" data-pl="close" aria-label="Fermer">✕</button><div class="pl-title"><small>Test de forme</small><b>' + d.emoji + ' ' + esc(d.nom) + '</b></div><span></span><span></span></div><div class="test-w">';
    if (T.id === 'pompes' || T.id === 'squats') {
      if (T.phase === 0) h += '<div class="t-fig2" id="t-fig"></div><p>' + esc(d.desc) + '</p><ul class="t-rules"><li>Échauffe-toi 2-3 min avant.</li><li>Seules les répétitions <b>complètes et propres</b> comptent.</li><li>Tu peux faire des pauses dans la minute.</li></ul><button class="btn big go wide" data-pl="t-go">▶ Lancer la minute</button>';
      else if (T.phase === 1) h += '<div class="t-run"><div class="t-clock" id="t-clock">60</div><button class="tap huge" data-pl="t-tap"><b id="t-n">' + T.n + '</b><small>tape à chaque ' + (T.id === 'pompes' ? 'pompe' : 'squat') + '</small></button><button class="btn ghost" data-pl="t-stop">Arrêter</button></div>';
      else h += resultEdit(T.n, d.unite);
    } else if (T.id === 'gainage') {
      if (T.phase === 0) h += '<div class="t-fig2" id="t-fig"></div><p>' + esc(d.desc) + '</p><ul class="t-rules"><li>Avant-bras au sol, corps bien droit.</li><li>Dos qui se creuse ou fesses qui montent = fin du test.</li><li>Arrête-toi si ça fait mal au dos.</li></ul><button class="btn big go wide" data-pl="t-go">▶ Lancer le chrono</button>';
      else if (T.phase === 1) h += '<div class="t-run"><div class="t-clock big" id="t-clock">0</div><button class="btn big go wide stop" data-pl="t-stop">⏹ STOP</button></div>';
      else h += resultEdit(Math.round(T.t), 's');
    } else if (T.id === 'souplesse') {
      h += '<div class="t-fig2" id="t-fig"></div><p>Assis par terre, jambes tendues, pieds contre un mur ou une boîte. Penche-toi doucement vers l\'avant, bras tendus, <b>sans à-coups</b>, et tiens 2 secondes.</p><ul class="t-rules"><li><b>0</b> = tes doigts touchent tes orteils.</li><li><b>Négatif</b> (ex : −5) si tu n\'y arrives pas : il manque 5 cm.</li><li><b>Positif</b> (ex : +6) si tu dépasses.</li></ul>' + resultEdit(T.n, 'cm', true);
    } else if (T.id === 'ruffier') {
      var st = RUF[Math.min(T.phase, RUF.length - 1)];
      h += '<div class="ruf-dots">' + RUF.map(function (_, i) { return '<i class="' + (i <= T.phase ? 'on' : '') + '"></i>'; }).join('') + '</div><h2>' + st.t + '</h2>';
      if (st.result) {
        var v = T.vals, r = F.ruffier(v.p0 * 4, v.p1 * 4, v.p2 * 4);
        T.ruf = { p0: v.p0 * 4, p1: v.p1 * 4, p2: v.p2 * 4, indice: r.indice, label: r.label };
        h += '<div class="ruf-res"><div class="ruf-i">' + r.indice + '</div><b>' + r.label + '</b></div><div class="ruf-p"><span>Repos <b>' + T.ruf.p0 + '</b> bpm</span><span>Après <b>' + T.ruf.p1 + '</b></span><span>+1 min <b>' + T.ruf.p2 + '</b></span></div><p class="hint">Plus l\'indice est bas, plus ton cœur récupère vite. Il baisse avec l\'entraînement régulier (surtout le cardio). C\'est un repère, pas un diagnostic : si tu as la moindre inquiétude, parles-en à un médecin.</p><button class="btn big go wide" data-pl="t-save">💾 Enregistrer</button>';
      } else {
        h += '<p>' + st.x + '</p>';
        if (st.fig) h += '<div class="t-fig2 sm" id="t-fig"></div>';
        if (st.timer) h += '<div class="t-clock" id="t-clock">' + (st.wait ? st.timer : st.timer) + '</div><div class="t-sub" id="t-sub">' + (st.metro ? '0 / 30 squats' : st.wait ? 'attends le signal…' : '') + '</div>';
        if (st.timer && !T.running && !T.ran) h += '<button class="btn big go wide" data-pl="t-run">▶ Lancer le chrono</button>';
        if (st.input && (T.ran || T.vals[st.input] != null)) h += '<label class="fld big">Battements comptés en 15 s<input type="number" inputmode="numeric" min="5" max="60" id="t-in" value="' + (T.vals[st.input] || '') + '"></label>';
        var canNext = !st.timer || T.ran;
        h += '<div class="row c">' + (T.phase ? '<button class="btn ghost" data-pl="t-prev">← Retour</button>' : '') + (canNext ? '<button class="btn go" data-pl="t-next">Suivant →</button>' : '') + '</div>';
      }
    }
    h += '</div>';
    root.innerHTML = h;
    var fh = $('#t-fig');
    if (fh) A.Figure(fh, T.id === 'ruffier' ? 'squat' : d.fig, { minW: 200, minH: 180 });
  }
  function resultEdit(v, unit, signed) {
    T.n = v;
    return '<div class="t-res"><p>' + (signed ? 'Ta mesure' : 'Ton score') + '</p><div class="t-edit"><button class="pc" data-pl="t-m" aria-label="Moins">−</button><b id="t-v">' + (signed && v > 0 ? '+' : '') + v + '</b><span>' + unit + '</span><button class="pc" data-pl="t-p" aria-label="Plus">+</button></div><p class="hint">Corrige si le compte n\'est pas juste.</p><button class="btn big go wide" data-pl="t-save">💾 Enregistrer</button></div>';
  }
  function countdown(sec, onTick, onEnd, opt) {
    opt = opt || {};
    var t0 = performance.now(), lastS = null, lastM = -1;
    clearInterval(T.iv);
    T.iv = setInterval(function () {
      var el = (performance.now() - t0) / 1000, rem = sec - el, s = Math.ceil(rem);
      if (opt.up) { onTick(el); return; }
      if (s !== lastS) { lastS = s; if (s <= 3 && s > 0) { beep(660, 0.12, 0.25); vib(30); } if (s === 10) say('Encore 10 secondes !'); if (s === 30 && sec >= 60) say('Plus que 30 secondes !'); }
      if (opt.metro) { var m = Math.floor(el / opt.metro); if (m !== lastM && m < 30) { lastM = m; beep(880, 0.08, 0.3, 'square'); var sub = $('#t-sub'); if (sub) sub.textContent = (m + 1) + ' / 30 squats'; } }
      onTick(Math.max(0, rem));
      if (rem <= 0) { clearInterval(T.iv); onEnd(); }
    }, 100);
  }
  function testAct(a) {
    var d = T.def;
    if (a === 't-go') {
      T.phase = 1; T.n = 0; T.t = 0; renderTest();
      beep(990, 0.4, 0.28, 'triangle'); say(T.id === 'gainage' ? 'Tiens bon ! Je chronomètre.' : 'Go ! Une minute.');
      if (T.id === 'gainage') countdown(0, function (el) { T.t = el; var c = $('#t-clock'); if (c) c.textContent = Math.floor(el); if (Math.floor(el) % 30 === 0 && Math.floor(el) > 0 && Math.floor(el) !== T.lastSay) { T.lastSay = Math.floor(el); say(Math.floor(el) + ' secondes !'); } }, null, { up: true });
      else countdown(60, function (r) { var c = $('#t-clock'); if (c) c.textContent = Math.ceil(r); }, function () { T.phase = 2; beep(523, 0.5, 0.3); say('Stop ! ' + T.n + ' ' + d.unite + '.'); renderTest(); });
    } else if (a === 't-tap') { T.n++; var n = $('#t-n'); if (n) { n.textContent = T.n; n.parentNode.classList.remove('bump'); void n.offsetWidth; n.parentNode.classList.add('bump'); } vib(15); beep(1200, 0.04, 0.12); }
    else if (a === 't-stop') { clearInterval(T.iv); T.phase = 2; say(T.id === 'gainage' ? 'Bravo ! ' + Math.round(T.t) + ' secondes.' : 'Stop.'); renderTest(); }
    else if (a === 't-m' || a === 't-p') { T.n += a === 't-p' ? 1 : -1; if (T.id !== 'souplesse') T.n = Math.max(0, T.n); $('#t-v').textContent = (T.id === 'souplesse' && T.n > 0 ? '+' : '') + T.n; if (T.id === 'gainage') T.t = T.n; vib(8); }
    else if (a === 't-save') {
      var key = T.id, val = T.id === 'gainage' ? T.n : T.id === 'ruffier' ? T.ruf : T.n;
      APP().saveTest(key, val); APP().toast('Test enregistré ✅'); APP().confetti(60);
      close(); APP().go('tests');
    }
    else if (a === 't-run') {
      var st = RUF[T.phase]; T.running = true; renderTest();
      if (st.wait) {
        say('Reste assis. Je te préviens.');
        countdown(st.wait, function (r) { var c = $('#t-clock'); if (c) c.textContent = Math.ceil(r); }, function () {
          var sub = $('#t-sub'); if (sub) sub.textContent = 'Compte maintenant !'; say('Compte ton pouls maintenant !'); beep(990, 0.3, 0.3);
          countdown(15, function (r) { var c = $('#t-clock'); if (c) c.textContent = Math.ceil(r); }, function () { T.running = false; T.ran = true; beep(523, 0.5, 0.3); say('Stop ! Note le nombre.'); renderTest(); });
        });
      } else {
        say(st.metro ? 'Go ! Un squat à chaque bip.' : 'Compte ton pouls !'); beep(990, 0.3, 0.3);
        countdown(st.timer, function (r) { var c = $('#t-clock'); if (c) c.textContent = Math.ceil(r); }, function () { T.running = false; T.ran = true; beep(523, 0.5, 0.3); say(st.metro ? 'Stop ! Assieds-toi et compte ton pouls tout de suite.' : 'Stop ! Note le nombre.'); renderTest(); if (st.metro) { T.phase++; T.ran = false; renderTest(); } }, { metro: st.metro });
      }
    }
    else if (a === 't-next') {
      var s2 = RUF[T.phase];
      if (s2.input) { var inp = $('#t-in'), v = inp ? parseInt(inp.value, 10) : NaN; if (!(v >= 5 && v <= 60)) { APP().toast('Entre le nombre de battements (entre 5 et 60).'); return; } T.vals[s2.input] = v; }
      clearInterval(T.iv); T.phase++; T.ran = false; T.running = false; renderTest();
    }
    else if (a === 't-prev') { clearInterval(T.iv); T.phase = Math.max(0, T.phase - 1); T.ran = false; T.running = false; renderTest(); }
  }

  window.FORGE_PLAYER = {
    open: open, close: close, test: test, say: say, beep: beep,
    isOpen: function () { return !!(root && !root.hidden); },
    get P() { return P; }, get T() { return T; },
    _testSetVals: function (v) { if (T) { T.vals = v; renderTest(); } }
  };
})();
