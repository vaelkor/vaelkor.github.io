/* Mytho — bots : faux joueurs (mode démo + tests automatiques).
 * Un bot ne connaît QUE ce que l'hôte lui envoie, exactement comme un vrai client. */
(function (root) {
  'use strict';
  var IM = root.IM = root.IM || {};
  var L = IM.L;
  var B = IM.Bots = {};

  /* opt : nom, av, jeton, send(obj), setT(fn, ms), rand, delai(quoi) -> ms,
   *       paresseux (ne fait rien), tricheur (tente d'abord son propre mot comme indice),
   *       choix(bot, msgVote) -> id (vote forcé), devine(bot) -> texte, pressé (prêt tout de suite au débat) */
  B.createBot = function (opt) {
    var rand = opt.rand || Math.random;
    var bot = { nom: opt.nom, av: opt.av, id: null, jeton: opt.jeton || null, connected: true, kicked: false,
      mot: undefined, role: null, cartes: [], refus: [], errs: [], etat: null, paroles: [], votes: [], reveles: [], bilans: [], podium: null,
      envoyes: {}, recus: [] };
    function pick(a) { return a[Math.floor(rand() * a.length)]; }
    function d(quoi) { return opt.delai ? opt.delai(quoi) : 10; }
    function send(o) { if (bot.connected) opt.send(o); }
    bot.indiceValide = function () {
      for (var i = 0; i < 40; i++) {
        var c = pick(IM.INDICES_BOTS);
        if (L.checkIndice(c, bot.mot).ok) return c;
      }
      return 'truc';
    };
    bot.hello = function () { send({ t: 'hello', nom: bot.nom, av: bot.av, jeton: bot.jeton }); };
    bot.receive = function (str) {
      var m;
      try { m = JSON.parse(str); } catch (e) { bot.errs.push('json'); return; }
      bot.recus.push(m);
      if (!bot.connected) return;
      switch (m.t) {
        case 'welcome': bot.id = m.id; bot.jeton = m.jeton; break;
        case 'etat': bot.etat = m; break;
        case 'ping': send({ t: 'pong' }); break;
        case 'carte':
          bot.cartes.push(m); bot.mot = m.mot; bot.role = m.role || null; bot.manche = m.manche;
          if (!opt.paresseux) { var mc = m.manche; opt.setT(function () { if (bot.manche === mc && bot.etat && bot.etat.phase === 'carte') send({ t: 'pret' }); }, d('carte')); }
          break;
        case 'parole':
          bot.paroles.push(m);
          if (m.ordre[m.cur] === bot.id && !opt.paresseux) {
            var cle = bot.manche + '.' + m.tour + '.' + m.cur;
            if (bot.envoyes[cle]) break;
            bot.envoyes[cle] = 1;
            opt.setT(function () {
              if (m.vocal) return send({ t: 'indice' });
              if (opt.tricheur && bot.mot && !bot.triche) { bot.triche = true; return send({ t: 'indice', texte: bot.mot.toUpperCase() + 'S' }); }
              send({ t: 'indice', texte: bot.indiceValide() });
            }, d('indice'));
          }
          break;
        case 'refus': bot.refus.push(m.code); opt.setT(function () { send({ t: 'indice', texte: bot.indiceValide() }); }, d('indice')); break;
        case 'debat': if (opt.presse && !opt.paresseux) opt.setT(function () { send({ t: 'pret' }); }, d('debat')); break;
        case 'vote':
          bot.votes.push(m);
          if (opt.paresseux || m.votants.indexOf(bot.id) < 0 || m.monVote) break;
          opt.setT(function () {
            var c = opt.choix ? opt.choix(bot, m) : null;
            if (c === false) return;
            if (!c) { var ok = m.candidats.filter(function (x) { return x !== bot.id; }); if (!ok.length) return; c = pick(ok); }
            send({ t: 'vote', id: c });
          }, d('vote'));
          break;
        case 'revele': bot.reveles.push(m); break;
        case 'devine':
          if (m.id === bot.id && !opt.paresseux) opt.setT(function () { send({ t: 'devine', texte: opt.devine ? opt.devine(bot) : pick(IM.INDICES_BOTS) }); }, d('devine'));
          break;
        case 'bilan': bot.bilans.push(m); break;
        case 'podium': bot.podium = m; break;
        case 'kicked': bot.kicked = true; break;
        case 'err': bot.errs.push(m.code); break;
      }
    };
    return bot;
  };
})(typeof window !== 'undefined' ? window : this);
